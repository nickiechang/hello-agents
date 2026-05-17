/** Service that consolidates task results into the final report. */

import { annotations } from '__future__';

import json from 'json';

import { ToolAwareSimpleAgent } from 'hello_agents';

import { SummaryState } from 'models';
import { Configuration } from 'config';
import { strip_thinking_tokens } from 'utils';
import { strip_tool_calls } from 'services/text_processing';


class ReportingService {
  /** Generates the final structured report. */

  constructor(report_agent, config) {
    this._agent = report_agent;
    this._config = config;

  }
  generate_report(state) {
    /** Generate a structured report based on completed tasks. */

    let tasks_block = [];
    for (const task of state.todo_items) {
      let summary_block = task.summary || "暂无可用信息";
      let sources_block = task.sources_summary || "暂无来源";
      tasks_block.push(` f`- 任务目标：{task.intent}\n" `- 检索查询：${task.query}\n` `- 执行状态：${task.status}\n` `- 任务总结：\n${summary_block}\n` `- 来源概览：\n${sources_block}\n`);

    }
    let note_references = [];
    for (const task of state.todo_items) {
      if (task.note_id) {
        note_references.push(`- 任务 ${task.id}《${task.title}》：note_id=${task.note_id}`);

      }
    }
    let notes_section = note_references.join("\n") if note_references else "- 暂无可用任务笔记";

    let read_template = json.dumps({"action": "read", "note_id": "<note_id>"}, { ensure_ascii: false });
    let create_conclusion_template = json.dumps({ "action": "create", "title": `研究报告：${state.research_topic}`, "note_type": "conclusion", "tags": ["deep_research", "report"], "content": "请在此沉淀最终报告要点", }, { ensure_ascii: false });

    let prompt = ( `研究主题：${state.research_topic}\n` `任务概览：\n${tasks_block.join('')}\n` `可用任务笔记：\n${notes_section}\n` `请针对每条任务笔记使用格式：[TOOL_CALL:note:${read_template}] 读取内容，整合所有信息后撰写报告。\n` `如需输出汇总结论，可追加调用：[TOOL_CALL:note:${create_conclusion_template}] 保存报告要点。` );

    let response = this._agent.run(prompt);
    this._agent.clear_history();

    let report_text = response.trim();
    if (this._config.strip_thinking_tokens) {
      report_text = strip_thinking_tokens(report_text);

    }
    report_text = strip_tool_calls(report_text).trim();

    return report_text || "报告生成失败，请检查输入。";


  }
}