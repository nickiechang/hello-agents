/** Orchestrator coordinating the deep research workflow. */

import { annotations } from '__future__';

import logging from 'logging';
import re from 're';
import { Path } from 'pathlib';
import { Empty, Queue } from 'queue';
import { Lock, Thread } from 'threading';
import { Any, Callable, Iterator } from 'typing';

import { HelloAgentsLLM, ToolAwareSimpleAgent } from 'hello_agents';
import { ToolRegistry } from 'hello_agents/tools';
import { NoteTool } from 'hello_agents/tools/builtin/note_tool';

import { Configuration } from 'config';
import { ( report_writer_instructions, task_summarizer_instructions, todo_planner_system_prompt, ) } from 'prompts';
import { SummaryState, SummaryStateOutput, TodoItem } from 'models';
import { PlanningService } from 'services/planner';
import { ReportingService } from 'services/reporter';
import { dispatch_search, prepare_research_context } from 'services/search';
import { SummarizationService } from 'services/summarizer';
import { ToolCallTracker } from 'services/tool_events';

let logger = logging.getLogger(__name__);


class DeepResearchAgent {
  /** Coordinator orchestrating TODO-based research workflow using HelloAgents. */

  constructor(config = null) {
    /** Initialise the coordinator with configuration and shared tools. */
    this.config = config || Configuration.from_env();
    this.llm = this._init_llm();

    this.note_tool = ( NoteTool({ workspace: this.config.notes_workspace }) if this.config.enable_notes else null );
    this.tools_registry: ToolRegistry | null = null;
    if (this.note_tool) {
      let registry = ToolRegistry();
      registry.register_tool(this.note_tool);
      this.tools_registry = registry;

    }
    this._tool_tracker = ToolCallTracker(this.config.notes_workspace if this.config.enable_notes else null);
    this._tool_event_sink_enabled = false;
    this._state_lock = Lock();

    this.todo_agent = this._create_tool_aware_agent({ name: "研究规划专家", system_prompt: todo_planner_system_prompt.trim() });
    this.report_agent = this._create_tool_aware_agent({ name: "报告撰写专家", system_prompt: report_writer_instructions.trim() });

    this._summarizer_factory: Callable[[], ToolAwareSimpleAgent] = lambda: this._create_tool_aware_agent(# noqa: E501 name="任务总结专家", { system_prompt: task_summarizer_instructions.trim() });

    this.planner = PlanningService(this.todo_agent, this.config);
    this.summarizer = SummarizationService(this._summarizer_factory, this.config);
    this.reporting = ReportingService(this.report_agent, this.config);
    this._last_search_notices: list[str] = [];

  }
  // ------------------------------------------------------------------
  // Public API
  // ------------------------------------------------------------------
  _init_llm() {
    /** Instantiate HelloAgentsLLM following configuration preferences. */
    llm_kwargs: dict[str, Any] = {"temperature": 0.0};

    let model_id = this.config.llm_model_id || this.config.local_llm;
    if (model_id) {
      llm_kwargs["model"] = model_id;

    }
    let provider = (this.config.llm_provider || "").trim();
    if (provider) {
      llm_kwargs["provider"] = provider;

    }
    if (provider == "ollama") {
      llm_kwargs["base_url"] = this.config.sanitized_ollama_url();
      if (this.config.llm_api_key) {
        llm_kwargs["api_key"] = this.config.llm_api_key;
      }
      } else {
        llm_kwargs["api_key"] = "ollama";
    } else if (provider == "lmstudio") {
      llm_kwargs["base_url"] = this.config.lmstudio_base_url;
      if (this.config.llm_api_key) {
        llm_kwargs["api_key"] = this.config.llm_api_key;
      }
    }
    } else {
      if (this.config.llm_base_url) {
        llm_kwargs["base_url"] = this.config.llm_base_url;
      }
      if (this.config.llm_api_key) {
        llm_kwargs["api_key"] = this.config.llm_api_key;

      }
    return HelloAgentsLLM({ ...llm_kwargs });

  }
  _create_tool_aware_agent(..., name, system_prompt) {
    /** Instantiate a ToolAwareSimpleAgent sharing tool registry and tracker. */
    return ToolAwareSimpleAgent({ name: name, llm: this.llm, system_prompt: system_prompt, enable_tool_calling: this.tools_registry !== null, tool_registry: this.tools_registry, tool_call_listener: this._tool_tracker.record });

  }
  _set_tool_event_sink(sink) {
    /** Enable or disable immediate tool event callbacks. */
    this._tool_event_sink_enabled = sink !== null;
    this._tool_tracker.set_event_sink(sink);

  }
  run(topic) {
    /** Execute the research workflow and return the final report. */
    let state = SummaryState({ research_topic: topic });
    state.todo_items = this.planner.plan_todo_list(state);
    this._drain_tool_events(state);

    if (!state.todo_items) {
      logger.info("No TODO items generated; falling back to single task");
      state.todo_items = [this.planner.create_fallback_task(state)];

    }
    for (const task of state.todo_items) {
      this._execute_task(state, task, { emit_stream: false });

    }
    let report = this.reporting.generate_report(state);
    this._drain_tool_events(state);
    state.structured_report = report;
    state.running_summary = report;
    this._persist_final_report(state, report);

    return SummaryStateOutput({ running_summary: report, report_markdown: report, todo_items: state.todo_items });

  }
  run_stream(topic) {
    /** Execute the workflow yielding incremental progress events. */
    let state = SummaryState({ research_topic: topic });
    logger.debug("Starting streaming research: topic=%s", topic);
    yield {"type": "status", "message": "初始化研究流程"};

    state.todo_items = this.planner.plan_todo_list(state);
    for (const event of this._drain_tool_events(state, { step: 0 })) {
      yield event;
    }
    if (!state.todo_items) {
      state.todo_items = [this.planner.create_fallback_task(state)];

    }
    channel_map: dict[int, dict[str, Any]] = {};
    for (const index, task of /* enumerate(.../state.todo_items, { start: 1 })) {
      let token = `task_${task.id}`;
      task.stream_token = token;
      channel_map[task.id] = {"step": index, "token": token};

    }
    yield { "type": "todo_list", "tasks": [this._serialize_task(t) for state.todo_items.includes(t)], "step": 0, };

    event_queue: Queue[dict[str, Any]] = Queue();

    function enqueue(event, ..., task = null, step_override = null) {
      let payload = dict(event);
      let target_task_id = payload.get("task_id");
      if (task !== null) {
        target_task_id = task.id;
        payload["task_id"] = task.id;

      }
      let channel = channel_map.get(target_task_id) if target_task_id !== null else null;
      if (channel) {
        payload.setdefault("step", channel["step"]);
        payload["stream_token"] = channel["token"];
      }
      if (step_override !== null) {
        payload["step"] = step_override;
      }
      event_queue.put(payload);

    }
    function tool_event_sink(event) {
      enqueue(event);

    }
    this._set_tool_event_sink(tool_event_sink);

    threads: list[Thread] = [];

    function worker(task, step) {
      try {
        enqueue({ "type": "task_status", "task_id": task.id, "status": "in_progress", "title": task.title, "intent": task.intent, "note_id": task.note_id, "note_path": task.note_path, }, { task: task });

        for (const event of this._execute_task(state, task, { emit_stream: true, step: step })) {
          enqueue(event, { task: task });
        }
      } catch (exc) {
        logger.exception("Task execution failed", { exc_info: exc });
        enqueue({ "type": "task_status", "task_id": task.id, "status": "failed", "detail": String(exc), "title": task.title, "intent": task.intent, "note_id": task.note_id, "note_path": task.note_path, }, { task: task });
      }
      } finally {
        enqueue({"type": "__task_done__", "task_id": task.id});

    }
    for (const task of state.todo_items) {
      let step = (channel_map[task.id] ?? {}).get("step", 0);
      let thread = Thread({ target: worker, args: (task, step), daemon: true });
      threads.push(thread);
      thread.start();

    }
    let active_workers = state.todo_items.length;
    let finished_workers = 0;

    try {
      while (finished_workers < active_workers) {
        let event = event_queue.get();
        if (event.get("type") == "__task_done__") {
          finished_workers += 1;
          continue;
        }
        yield event;

      }
      while (true) {
        try {
          event = event_queue.get_nowait();
        } catch (e) {
          break;
        }
        if (event.get("type") != "__task_done__") {
          yield event;
        }
      }
    }
    } finally {
      this._set_tool_event_sink(null);
      for (const thread of threads) {
        thread.join();

      }
    let report = this.reporting.generate_report(state);
    let final_step = state.todo_items.length + 1;
    for (const event of this._drain_tool_events(state, { step: final_step })) {
      yield event;
    }
    state.structured_report = report;
    state.running_summary = report;

    let note_event = this._persist_final_report(state, report);
    if (note_event) {
      yield note_event;

    }
    yield { "type": "final_report", "report": report, "note_id": state.report_note_id, "note_path": state.report_note_path, };
    yield {"type": "done"};

  }
  // ------------------------------------------------------------------
  // Execution helpers
  // ------------------------------------------------------------------
  _execute_task(state, task, ..., emit_stream, step = null) {
    /** Run search + summarization for a single task. */
    task.status = "in_progress";

    let [search_result, notices, answer_text, backend] = dispatch_search(task.query, this.config, state.research_loop_count);
    this._last_search_notices = notices;
    task.notices = notices;

    if (emit_stream) {
      for (const event of this._drain_tool_events(state, { step: step })) {
        yield event;
      }
    }
    } else {
      this._drain_tool_events(state);

    if (notices && emit_stream) {
      for (const notice of notices) {
        if (notice) {
          yield { "type": "status", "message": notice, "task_id": task.id, "step": step, };

        }
      }
    }
    if (!search_result || !search_result.get("results")) {
      task.status = "skipped";
      if (emit_stream) {
        for (const event of this._drain_tool_events(state, { step: step })) {
          yield event;
        }
        yield { "type": "task_status", "task_id": task.id, "status": "skipped", "title": task.title, "intent": task.intent, "note_id": task.note_id, "note_path": task.note_path, "step": step, };
      }
      } else {
        this._drain_tool_events(state);
      return;
    }
    } else {
      if (!emit_stream) {
        this._drain_tool_events(state);

      }
    let [sources_summary, context] = prepare_research_context(search_result, answer_text, this.config);

    task.sources_summary = sources_summary;

    // with this._state_lock
    {
      state.web_research_results.push(context);
      state.sources_gathered.push(sources_summary);
      state.research_loop_count += 1;

    }
    summary_text: str | null = null;

    if (emit_stream) {
      for (const event of this._drain_tool_events(state, { step: step })) {
        yield event;
      }
      yield { "type": "sources", "task_id": task.id, "latest_sources": sources_summary, "raw_context": context, "step": step, "backend": backend, "note_id": task.note_id, "note_path": task.note_path, };

      let [summary_stream, summary_getter] = this.summarizer.stream_task_summary(state, task, context);
      try {
        for (const event of this._drain_tool_events(state, { step: step })) {
          yield event;
        }
        for (const chunk of summary_stream) {
          if (chunk) {
            yield { "type": "task_summary_chunk", "task_id": task.id, "content": chunk, "note_id": task.note_id, "step": step, };
          }
          for (const event of this._drain_tool_events(state, { step: step })) {
            yield event;
          }
        }
      }
      } finally {
        let summary_text = summary_getter();
    }
    } else {
      summary_text = this.summarizer.summarize_task(state, task, context);
      this._drain_tool_events(state);

    task.summary = summary_text.trim() if summary_text else "暂无可用信息";
    task.status = "completed";

    if (emit_stream) {
      for (const event of this._drain_tool_events(state, { step: step })) {
        yield event;
      }
      yield { "type": "task_status", "task_id": task.id, "status": "completed", "summary": task.summary, "sources_summary": task.sources_summary, "note_id": task.note_id, "note_path": task.note_path, "step": step, };
    }
    } else {
      this._drain_tool_events(state);

  }
  _drain_tool_events(state, ..., step = null) {
    /** Proxy to the shared tool call tracker. */
    let events = this._tool_tracker.drain(state, { step: step });
    if (this._tool_event_sink_enabled) {
      return [];
    }
    return events;

  }
  get _tool_call_events() {
    /** Expose recorded tool events for legacy integrations. */
    return this._tool_tracker.as_dicts();

  }
  _serialize_task(task) {
    /** Convert task dataclass to serializable dict for frontend. */
    return { "id": task.id, "title": task.title, "intent": task.intent, "query": task.query, "status": task.status, "summary": task.summary, "sources_summary": task.sources_summary, "note_id": task.note_id, "note_path": task.note_path, "stream_token": task.stream_token, };

  }
  _persist_final_report(state, report) {
    if (!this.note_tool || !report || !report.trim()) {
      return null;

    }
    let note_title = `研究报告：${state.research_topic}`.trim() || "研究报告";
    let tags = ["deep_research", "report"];
    let content = report.trim();

    let note_id = this._find_existing_report_note_id(state);
    let response = "";

    if (note_id) {
      response = this.note_tool.run({ "action": "update", "note_id": note_id, "title": note_title, "note_type": "conclusion", "tags": tags, "content": content, });
      if (response.startsWith("❌")) {
        note_id = null;

      }
    }
    if (!note_id) {
      response = this.note_tool.run({ "action": "create", "title": note_title, "note_type": "conclusion", "tags": tags, "content": content, });
      note_id = this._extract_note_id_from_text(response);

    }
    if (!note_id) {
      return null;

    }
    state.report_note_id = note_id;
    if (this.config.notes_workspace) {
      let note_path = Path(this.config.notes_workspace) / `${note_id}.md`;
      state.report_note_path = String(note_path);
    }
    } else {
      note_path = null;

    let payload = { "type": "report_note", "note_id": note_id, "title": note_title, "content": content, };
    if (note_path) {
      payload["note_path"] = String(note_path);

    }
    return payload;

  }
  _find_existing_report_note_id(state) {
    if (state.report_note_id) {
      return state.report_note_id;

    }
    for (const event of reversed(this._tool_tracker.as_dicts())) {
      if (event.get("tool") != "note") {
        continue;

      }
      let parameters = event.get("parsed_parameters") || {};
      if (!parameters instanceof dict) {
        continue;

      }
      let action = parameters.get("action");
      if (action !in {"create", "update"}) {
        continue;

      }
      let note_type = parameters.get("note_type");
      if (note_type != "conclusion") {
        let title = parameters.get("title");
        if (!(title instanceof str && title.startsWith("研究报告"))) {
          continue;

        }
      }
      let note_id = parameters.get("note_id");
      if (!note_id) {
        note_id = this._tool_tracker._extract_note_id((event["result"] ?? ""));  // type: ignore[attr-defined]

      }
      if (note_id) {
        return note_id;

      }
    }
    return null;

  }
  static _extract_note_id_from_text(response) {
    if (!response) {
      return null;

    }
    let match = re.search(r"ID:\s*([^\n]+)", response);
    if (!match) {
      return null;

    }
    return match.group(1).trim();


  }
}
function run_deep_research(topic, config = null) {
  /** Convenience function mirroring the class-based API. */
  let agent = DeepResearchAgent({ config: config });
  return agent.run(topic);

}