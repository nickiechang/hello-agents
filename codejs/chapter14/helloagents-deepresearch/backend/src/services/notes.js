/** Helpers for coordinating note tool usage instructions. */

import { annotations } from '__future__';

import json from 'json';

import { TodoItem } from 'models';


function build_note_guidance(task) {
  /** Generate note tool usage guidance for a specific task. */

  let tags_list = ["deep_research", `task_${task.id}`];
  let tags_literal = json.dumps(tags_list, { ensure_ascii: false });

  if (task.note_id) {
    let read_payload = json.dumps({"action": "read", "note_id": task.note_id}, { ensure_ascii: false });
    let update_payload = json.dumps({ "action": "update", "note_id": task.note_id, "task_id": task.id, "title": `任务 ${task.id}: ${task.title}`, "note_type": "task_state", "tags": tags_list, "content": "请将本轮新增信息补充到任务概览中", }, { ensure_ascii: false });

    return ( "笔记协作指引：\n" `- 当前任务笔记 ID：${task.note_id}。\n` `- 在书写总结前必须调用：[TOOL_CALL:note:${read_payload}] 获取最新内容。\n` `- 完成分析后调用：[TOOL_CALL:note:${update_payload}] 同步增量信息。\n` "- 更新时保持原有段落结构，新增内容请在对应段落中补充。\n" `- 建议 tags 保持为 ${tags_literal}，保证其他 Agent 可快速定位。\n` "- 成功同步到笔记后，再输出面向用户的总结。\n" );

  }
  let create_payload = json.dumps({ "action": "create", "task_id": task.id, "title": `任务 ${task.id}: ${task.title}`, "note_type": "task_state", "tags": tags_list, "content": "请记录任务概览、来源概览", }, { ensure_ascii: false });

  return ( "笔记协作指引：\n" `- 当前任务尚未建立笔记，请先调用：[TOOL_CALL:note:${create_payload}]。\n` "- 创建成功后记录返回的 note_id，并在后续所有更新中复用。\n" "- 同步笔记后，再输出面向用户的总结。\n" );


}