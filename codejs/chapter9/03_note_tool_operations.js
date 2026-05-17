/** NoteTool 基本操作示例 展示 NoteTool 的核心操作： 1. 创建笔记 (create) 2. 读取笔记 (read) 3. 更新笔记 (update) 4. 搜索笔记 (search) 5. 列出笔记 (list) 6. 笔记摘要 (summary) 7. 删除笔记 (delete) */

import { NoteTool } from 'hello_agents/tools';
import re from 're';


function extract_note_id(output) {
  /** 从 NoteTool 的输出文本中提取 note_id */
  let match = re.search(r"ID:\s*(note_[0-9_]+)", output);
  if (!match) {
    throw new Error(`无法从输出解析 note_id:\n${output}`);  // ValueError
  }
  return match.group(1);


}
function main() {
  console.log("=".repeat(80));
  console.log("NoteTool 基本操作示例");
  console.log("=".repeat(80) + "\n");

  // 初始化 NoteTool
  let notes = NoteTool({ workspace: "./project_notes" });

  // 1. 创建笔记
  console.log("1. 创建笔记...");
  let create_output_1 = notes.run({ "action": "create", "title": "重构项目 - 第一阶段", "content": ` 已完成数据模型层的重构,测试覆盖率达到85%。 重构业务逻辑层`, "note_type": "task_state", "tags": ["refactoring", "phase1"] });
  console.log(create_output_1 + "\n");
  let note_id_1 = extract_note_id(create_output_1);

  // 创建第二个笔记
  let create_output_2 = notes.run({ "action": "create", "title": "依赖冲突问题", "content": ` 发现某些第三方库版本不兼容,需要解决。 业务逻辑层的3个模块 1. 使用虚拟环境隔离 2. 锁定版本 3. 使用 pipdeptree 分析依赖树`, "note_type": "blocker", "tags": ["dependency", "urgent"] });
  console.log(create_output_2 + "\n");
  let note_id_2 = extract_note_id(create_output_2);

  // 2. 读取笔记
  console.log("2. 读取笔记...");
  let note_detail = notes.run({ "action": "read", "note_id": note_id_1 });
  console.log(note_detail + "\n");

  // 3. 更新笔记
  console.log("3. 更新笔记...");
  let update_result = notes.run({ "action": "update", "note_id": note_id_1, "content": ` 已完成数据模型层的重构,测试覆盖率达到85%。 遇到依赖版本冲突,已记录到单独笔记。 先解决依赖冲突,再继续重构业务逻辑层` });
  console.log(update_result + "\n");

  // 4. 搜索笔记
  console.log("4. 搜索笔记...");
  let search_results = notes.run({ "action": "search", "query": "依赖", "limit": 5 });
  console.log(search_results + "\n");

  // 5. 列出笔记
  console.log("5. 列出所有 blocker 类型的笔记...");
  let blockers = notes.run({ "action": "list", "note_type": "blocker", "limit": 10 });
  console.log(blockers + "\n");

  // 6. 笔记摘要
  console.log("6. 生成笔记摘要...");
  let summary_output = notes.run({ "action": "summary" });
  console.log(summary_output + "\n");

  // 7. 删除笔记 (演示，实际使用时谨慎)
  console.log("7. 删除笔记 (演示)...");
  // delete_result = notes.run({
  //     "action": "delete",
  //     "note_id": note_id_2
  // })
  // print(delete_result + "\n")
  console.log(`(已跳过实际删除操作, 笔记ID: ${note_id_2})\n`);

  console.log("=".repeat(80));
  console.log("NoteTool 操作演示完成!");
  console.log("=".repeat(80));


}
// Entry point
  main();
