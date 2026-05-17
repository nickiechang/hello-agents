/** Service responsible for converting the research topic into actionable tasks. */

import { annotations } from '__future__';

import json from 'json';
import logging from 'logging';
import re from 're';
import { Any, List, Optional } from 'typing';

import { ToolAwareSimpleAgent } from 'hello_agents';

import { SummaryState, TodoItem } from 'models';
import { Configuration } from 'config';
import { get_current_date, todo_planner_instructions } from 'prompts';
import { strip_thinking_tokens } from 'utils';

let logger = logging.getLogger(__name__);

let TOOL_CALL_PATTERN = re.compile(r"\[TOOL_CALL:(?P<tool>[^:]+):(?P<body>[^\]]+)\]", re.IGNORECASE);

class PlanningService {
  /** Wraps the planner agent to produce structured TODO items. */

  constructor(planner_agent, config) {
    this._agent = planner_agent;
    this._config = config;

  }
  plan_todo_list(state) {
    /** Ask the planner agent to break the topic into actionable tasks. */

    let prompt = todo_planner_instructions.format({ current_date: get_current_date(), research_topic: state.research_topic });

    let response = this._agent.run(prompt);
    this._agent.clear_history();

    logger.info("Planner raw output(truncated): %s", response[:500]);

    let tasks_payload = this._extract_tasks(response);
    todo_items: List[TodoItem] = [];

    for (const idx, item of /* enumerate(.../tasks_payload, { start: 1 })) {
      let title = String(item.get("title") || `任务${idx}`).trim();
      let intent = String(item.get("intent") || "聚焦主题的关键问题").trim();
      let query = String(item.get("query") || state.research_topic).trim();

      if (!query) {
        query = state.research_topic;

      }
      let task = TodoItem({ id: idx, title: title, intent: intent, query: query });
      todo_items.push(task);

    }
    state.todo_items = todo_items;

    let titles = [task.title for todo_items.includes(task)];
    logger.info("Planner produced %d tasks: %s", todo_items.length, titles);
    return todo_items;

  }
  static create_fallback_task(state) {
    /** Create a minimal fallback task when planning failed. */

    return TodoItem({ id: 1, title: "基础背景梳理", intent: "收集主题的核心背景与最新动态", query: `${state.research_topic} 最新进展` if state.research_topic else "基础背景梳理" });

  }
  // ------------------------------------------------------------------
  // Parsing helpers
  // ------------------------------------------------------------------
  _extract_tasks(raw_response) {
    /** Parse planner output into a list of task dictionaries. */

    let text = raw_response.trim();
    if (this._config.strip_thinking_tokens) {
      text = strip_thinking_tokens(text);

    }
    let json_payload = this._extract_json_payload(text);
    tasks: List[dict[str, Any]] = [];

    if (json_payload instanceof dict) {
      let candidate = json_payload.get("tasks");
      if (candidate instanceof list) {
        for (const item of candidate) {
          if (item instanceof dict) {
            tasks.push(item);
          }
        }
      }
    } else if (json_payload instanceof list) {
      for (const item of json_payload) {
        if (item instanceof dict) {
          tasks.push(item);

        }
      }
    }
    if (!tasks) {
      let tool_payload = this._extract_tool_payload(text);
      if (tool_payload && tool_payload.get("tasks") instanceof list) {
        for (const item of tool_payload["tasks"]) {
          if (item instanceof dict) {
            tasks.push(item);

          }
        }
      }
    }
    return tasks;

  }
  _extract_json_payload(text) {
    /** Try to locate and parse a JSON object or array from the text. */

    let start = text.find("{");
    let end = text.rfind("}");
    if (start != -1 && end != -1 && end > start) {
      let candidate = text[start : end + 1];
      try {
        return json.loads(candidate);
      } catch (e) {
        // pass

      }
    }
    start = text.find("[");
    end = text.rfind("]");
    if (start != -1 && end != -1 && end > start) {
      candidate = text[start : end + 1];
      try {
        return json.loads(candidate);
      } catch (e) {
        return null;

      }
    }
    return null;

  }
  _extract_tool_payload(text) {
    /** Parse the first TOOL_CALL expression in the output. */

    let match = TOOL_CALL_PATTERN.search(text);
    if (!match) {
      return null;

    }
    let body = match.group("body");

    try {
      let payload = json.loads(body);
      if (payload instanceof dict) {
        return payload;
      }
    } catch (e) {
      // pass

    }
    let parts = [segment.trim() for body.split(",").includes(segment) if segment.trim()];
    payload: dict[str, Any] = {};
    for (const part of parts) {
      if ("=" part.includes(not)) {
        continue;
      }
      let [key, value] = part.split("=", 1);
      payload[key.trim()] = value.trim().strip('"').strip("'");

    }
    return payload || null;

  }
}