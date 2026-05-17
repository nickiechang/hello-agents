/** Utility for collecting and exposing tool call events. */

import { annotations } from '__future__';

import logging from 'logging';
import re from 're';
import { dataclass } from 'dataclasses';
import { Path } from 'pathlib';
import { Lock } from 'threading';
import { Any, Callable, Optional } from 'typing';

import { SummaryState, TodoItem } from 'models';

let logger = logging.getLogger(__name__);


// @dataclass
class ToolCallEvent {
  /** Internal representation of a tool call event. */

  id: int;
  agent: str;
  tool: str;
  raw_parameters: str;
  parsed_parameters: dict[str, Any];
  result: str;
  task_id: Optional[int];
  note_id: Optional[str];


}
class ToolCallTracker {
  /** Collects tool call events and converts them to SSE payloads. */

  constructor(notes_workspace) {
    this._notes_workspace = notes_workspace;
    this._events: list[ToolCallEvent] = [];
    this._cursor = 0;
    this._lock = Lock();
    this._event_sink: Optional[Callable[[dict[str, Any]], null]] = null;

  }
  record(payload) {
    /** 记录模型工具调用情况，便于日志与前端展示。 */

    let agent_name = String(payload.get("agent_name") || "unknown");
    let tool_name = String(payload.get("tool_name") || "unknown");
    let raw_parameters = String(payload.get("raw_parameters") || "");
    let parsed_parameters = payload.get("parsed_parameters") || {};
    let result_text = String(payload.get("result") || "");

    if (!parsed_parameters instanceof dict) {
      parsed_parameters = {};

    }
    let task_id = this._infer_task_id(parsed_parameters);
    note_id: Optional[str] = null;

    if (tool_name == "note") {
      let note_id = parsed_parameters.get("note_id");
      if (note_id === null) {
        note_id = this._extract_note_id(result_text);

      }
    }
    let event = ToolCallEvent({ id: this._events.length + 1, agent: agent_name, tool: tool_name, raw_parameters: raw_parameters, parsed_parameters: parsed_parameters, result: result_text, task_id: task_id, note_id: note_id });

    // with this._lock
    {
      this._events.push(event);

    }
    logger.info("Tool call recorded: agent=%s tool=%s task_id=%s note_id=%s parsed_parameters=%s", agent_name, tool_name, task_id, note_id, parsed_parameters);

    let sink = this._event_sink;
    if (sink) {
      sink(this._build_payload(event, { step: null }));

    }
  }
  // ------------------------------------------------------------------
  // Draining helpers
  // ------------------------------------------------------------------
  drain(state, ..., step = null) {
    /** 提取尚未消费的工具调用事件，并同步任务的 note_id。 */

    // with this._lock
    {
      if (this._cursor >= this._events.length) {
        return [];
      }
      let new_events = this._events[this._cursor :];
      this._cursor = this._events.length;

    }
    if (state.todo_items) {
      for (const event of new_events) {
        let task_id = event.task_id;
        let note_id = event.note_id;
        if (task_id === null || !note_id) {
          continue;
        }
        this._attach_note_to_task(state.todo_items, task_id, note_id);

      }
    }
    payloads: list[dict[str, Any]] = [];
    for (const event of new_events) {
      let payload = this._build_payload(event, { step: step });
      payloads.push(payload);

    }
    return payloads;

  }
  reset() {
    /** Clear recorded events. */

    // with this._lock
    {
      this._events.clear();
      this._cursor = 0;

    }
  }
  as_dicts() {
    /** Expose a snapshot of raw events for backwards compatibility. */

    // with this._lock
    {
      return [ { "id": event.id, "agent": event.agent, "tool": event.tool, "raw_parameters": event.raw_parameters, "parsed_parameters": event.parsed_parameters, "result": event.result, "task_id": event.task_id, "note_id": event.note_id, } for this._events.includes(event) ];

    }
  }
  set_event_sink(sink) {
    /** Register a callback for immediate tool event notifications. */

    this._event_sink = sink;

  }
  _build_payload(event, step) {
    let payload = { "type": "tool_call", "event_id": event.id, "agent": event.agent, "tool": event.tool, "parameters": event.parsed_parameters, "result": event.result, "task_id": event.task_id, "note_id": event.note_id, };
    if (event.note_id && this._notes_workspace) {
      let note_path = Path(this._notes_workspace) / `${event.note_id}.md`;
      payload["note_path"] = String(note_path);
    }
    if (step !== null) {
      payload["step"] = step;
    }
    return payload;

  }
  // ------------------------------------------------------------------
  // Internal helpers
  // ------------------------------------------------------------------
  _attach_note_to_task(tasks, task_id, note_id) {
    /** Update matching TODO item with note metadata. */

    for (const task of tasks) {
      if (task.id != task_id) {
        continue;

      }
      if (task.note_id != note_id) {
        task.note_id = note_id;
        if (this._notes_workspace) {
          task.note_path = String(Path(this._notes_workspace) / `${note_id}.md`);
        }
      } else if (task.note_path === null && this._notes_workspace) {
        task.note_path = String(Path(this._notes_workspace) / `${note_id}.md`);
      }
      break;

    }
  }
  _infer_task_id(parameters) {
    /** 尝试从工具参数推断 task_id。 */

    if (!parameters) {
      return null;

    }
    if ("task_id" in parameters) {
      try {
        return parseInt(parameters["task_id"], 10);
      } catch (e) {
        // pass

      }
    }
    let tags = parameters.get("tags");
    if (tags instanceof list) {
      for (const tag of tags) {
        let match = re.search(r"task_(\d+)", String(tag));
        if (match) {
          return parseInt(match.group(1, 10));

        }
      }
    }
    let title = parameters.get("title");
    if (title instanceof str) {
      match = re.search(r"任务\s*(\d+)", title);
      if (match) {
        return parseInt(match.group(1, 10));

      }
    }
    return null;

  }
  _extract_note_id(response) {
    if (!response) {
      return null;

    }
    let match = re.search(r"ID:\s*([^\n]+)", response);
    if (match) {
      return match.group(1).trim();
    }
    return null;

  }
}