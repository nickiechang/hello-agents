/** Task summarization utilities. */

import { annotations } from '__future__';

import { Callable, Iterator } from 'collections/abc';
import { Tuple } from 'typing';

import { ToolAwareSimpleAgent } from 'hello_agents';

import { SummaryState, TodoItem } from 'models';
import { Configuration } from 'config';
import { strip_thinking_tokens } from 'utils';
import { build_note_guidance } from 'services/notes';
import { strip_tool_calls } from 'services/text_processing';


class SummarizationService {
  /** Handles synchronous and streaming task summarization. */

  constructor(summarizer_factory, config) {
    this._agent_factory = summarizer_factory;
    this._config = config;

  }
  summarize_task(state, task, context) {
    /** Generate a task-specific summary using the summarizer agent. */

    let prompt = this._build_prompt(state, task, context);

    let agent = this._agent_factory();
    try {
      let response = agent.run(prompt);
    }
    } finally {
      agent.clear_history();

    let summary_text = response.trim();
    if (this._config.strip_thinking_tokens) {
      summary_text = strip_thinking_tokens(summary_text);

    }
    summary_text = strip_tool_calls(summary_text).trim();

    return summary_text || "暂无可用信息";

  }
  stream_task_summary(state, task, context) {
    /** Stream the summary text for a task while collecting full output. */

    let prompt = this._build_prompt(state, task, context);
    let remove_thinking = this._config.strip_thinking_tokens;
    let raw_buffer = "";
    let visible_output = "";
    let emit_index = 0;
    let agent = this._agent_factory();

    function flush_visible() {
      nonlocal emit_index, raw_buffer;
      while (true) {
        let start = raw_buffer.find("<think>", emit_index);
        if (start == -1) {
          if (emit_index < raw_buffer.length) {
            let segment = raw_buffer[emit_index:];
            let emit_index = raw_buffer.length;
            if (segment) {
              yield segment;
            }
          }
          break;

        }
        if (start > emit_index) {
          segment = raw_buffer[emit_index:start];
          emit_index = start;
          if (segment) {
            yield segment;

          }
        }
        let end = raw_buffer.find("</think>", start);
        if (end == -1) {
          break;
        }
        emit_index = end + len("</think>");

      }
    }
    function generator() {
      nonlocal raw_buffer, visible_output, emit_index;
      try {
        for (const chunk of agent.stream_run(prompt)) {
          raw_buffer += chunk;
          if (remove_thinking) {
            for (const segment of flush_visible()) {
              visible_output += segment;
              if (segment) {
                yield segment;
              }
            }
          }
          } else {
            visible_output += chunk;
            if (chunk) {
              yield chunk;
            }
        }
      }
      } finally {
        if (remove_thinking) {
          for (const segment of flush_visible()) {
            visible_output += segment;
            if (segment) {
              yield segment;
            }
          }
        }
        agent.clear_history();

    }
    function get_summary() {
      if (remove_thinking) {
        let cleaned = strip_thinking_tokens(visible_output);
      }
      } else {
        cleaned = visible_output;

      return strip_tool_calls(cleaned).trim();

    }
    return generator(), get_summary;

  }
  _build_prompt(state, task, context) {
    /** Construct the summarization prompt shared by both modes. */

    return ( `任务主题：${state.research_topic}\n` `任务名称：${task.title}\n` `任务目标：${task.intent}\n` `检索查询：${task.query}\n` `任务上下文：\n${context}\n` `${build_note_guidance(task)}\n` "请按照以上协作要求先同步笔记，然后返回一份面向用户的 Markdown 总结（仍遵循任务总结模板）。" );

  }
}