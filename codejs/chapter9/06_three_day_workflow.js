/** CodebaseMaintainer 三天工作流演示 完整展示长程智能体在三天内的工作流程: - 第一天: 探索代码库（Agent 自主探索） - 第二天: 分析代码质量（Agent 自主分析） - 第三天: 规划重构任务（Agent 自主规划） - 一周后: 检查进度 */

import os from 'os';
// 配置嵌入模型（三选一）
// 方案一：TF-IDF（最简单，无需额外依赖）
process.env.EMBED_MODEL_TYPE = 'tfidf';
process.env.EMBED_MODEL_NAME = '';  // 重要：必须清空，否则会传递不兼容的参数
import { load_dotenv } from 'dotenv';
load_dotenv();
// 方案二：本地Transformer（需要: pip install sentence-transformers 和 HF token）
// os.environ['EMBED_MODEL_TYPE'] = 'local'
// os.environ['EMBED_MODEL_NAME'] = 'sentence-transformers/all-MiniLM-L6-v2'
// os.environ['HF_TOKEN'] = 'your_hf_token_here'  # 或使用 huggingface-cli login
// 方案三：通义千问（需要API key）
// os.environ['EMBED_MODEL_TYPE'] = 'dashscope'
// os.environ['EMBED_MODEL_NAME'] = 'text-embedding-v3'
// os.environ['EMBED_API_KEY'] = 'your_api_key_here'

import { HelloAgentsLLM } from 'hello_agents';
import { datetime } from 'datetime';
import json from 'json';
import time from 'time';

// 导入 CodebaseMaintainer
import sys from 'sys';
sys.path.push('.');
import { CodebaseMaintainer } from 'codebase_maintainer';


function day_1_exploration(maintainer) {
  /** 第一天: 探索代码库（Agentic 方式） 在这个阶段，我们只给 Agent 高层次的目标， Agent 会自主决定： - 使用哪些 shell 命令探索代码库 - 查看哪些文件 - 是否记录笔记 */
  console.log("\n" + "=".repeat(80));
  console.log("第一天: 探索代码库（Agent 自主探索）");
  console.log("=".repeat(80) + "\n");

  // 1. 初步探索 - Agent 自主决定如何探索
  console.log("### 1. 初步探索项目结构 ###");
  console.log("💡 提示：Agent 会自主决定使用哪些命令（如 find, ls, cat）\n");
  let response = maintainer.explore();
  console.log(`\n助手总结:\n${response[:500]}...\n`);

  // 2. 深入分析某个模块 - Agent 自主决定分析方法
  console.log("### 2. 分析数据处理模块 ###");
  console.log("💡 提示：Agent 会自主决定如何分析这个文件\n");
  response = maintainer.run("请查看 data_processor.py 文件，分析其代码设计");
  console.log(`\n助手总结:\n${response[:500]}...\n`);

  // 模拟时间流逝
  time.sleep(1);


}
function day_2_analysis(maintainer) {
  /** 第二天: 分析代码质量（Agentic 方式） Agent 会自主决定： - 使用什么方法分析代码质量（grep TODO? 统计行数? 检查复杂度?） - 是否需要创建笔记记录问题 - 如何组织分析结果 */
  console.log("\n" + "=".repeat(80));
  console.log("第二天: 分析代码质量（Agent 自主分析）");
  console.log("=".repeat(80) + "\n");

  // 1. 整体质量分析 - Agent 自主决定分析方法
  console.log("### 1. 分析代码质量 ###");
  console.log("💡 提示：Agent 会自主决定如何分析（如 grep TODO, wc -l, 复杂度分析）\n");
  let response = maintainer.analyze();
  console.log(`\n助手总结:\n${response[:500]}...\n`);

  // 2. 查看具体问题 - Agent 自主深入分析
  console.log("### 2. 分析 API 客户端代码 ###");
  console.log("💡 提示：Agent 会自主决定如何分析这个文件的质量\n");
  response = maintainer.run("请分析 api_client.py 的代码质量，特别是错误处理部分，给出改进建议");
  console.log(`\n助手总结:\n${response[:500]}...\n`);

  // 模拟时间流逝
  time.sleep(1);


}
function day_3_planning(maintainer) {
  /** 第三天: 规划重构任务（Agentic 方式） Agent 会自主决定： - 回顾哪些历史笔记 - 如何组织任务规划 - 是否需要创建新的笔记 - 如何安排优先级 */
  console.log("\n" + "=".repeat(80));
  console.log("第三天: 规划重构任务（Agent 自主规划）");
  console.log("=".repeat(80) + "\n");

  // 1. 回顾进度 - Agent 自主查看历史笔记并规划
  console.log("### 1. 回顾当前进度并规划下一步 ###");
  console.log("💡 提示：Agent 会自主查看历史笔记，分析当前进度，并制定计划\n");
  let response = maintainer.plan_next_steps();
  console.log(`\n助手总结:\n${response[:500]}...\n`);

  // 2. 询问 Agent 创建详细计划（Agent 会自主决定是否使用 NoteTool）
  console.log("### 2. 让 Agent 创建详细的重构计划 ###");
  console.log("💡 提示：Agent 会自主决定如何创建和组织重构计划\n");
  response = maintainer.run("请基于我们的分析，创建一个详细的本周重构计划。" "计划应该包括：目标、具体任务清单、时间安排和风险。" "请使用 NoteTool 创建一个 task_state 类型的笔记来记录这个计划。");
  console.log(`\n助手总结:\n${response[:500]}...\n`);

  // 模拟时间流逝
  time.sleep(1);


}
function week_later_review(maintainer) {
  /** 一周后: 检查进度 */
  console.log("\n" + "=".repeat(80));
  console.log("一周后: 检查进度");
  console.log("=".repeat(80) + "\n");

  // 1. 查看笔记摘要
  console.log("### 1. 笔记摘要 ###");
  let summary = maintainer.note_tool.run({"action": "summary"});
  console.log("📊 笔记摘要:");
  console.log(json.dumps(summary, { indent: 2, ensure_ascii: false }));
  console.log();

  // 2. 生成完整报告
  console.log("### 2. 会话报告 ###");
  let report = maintainer.generate_report();
  console.log("\n📄 会话报告:");
  console.log(json.dumps(report, { indent: 2, ensure_ascii: false }));


}
function demonstrate_cross_session_continuity() {
  /** 演示跨会话的连贯性 */
  console.log("\n" + "=".repeat(80));
  console.log("演示跨会话的连贯性");
  console.log("=".repeat(80) + "\n");

  // 第一次会话
  console.log("### 第一次会话 (session_1) ###");
  let maintainer_1 = CodebaseMaintainer({ project_name: "demo_codebase", codebase_path: "/Users/suntao/Documents/GitHub/hello-agents/code/chapter9/codebase", llm: HelloAgentsLLM() });

  // 创建一些笔记
  maintainer_1.create_note({ title: "代码质量问题", content: "发现多处 TODO 注释需要实现，特别是数据验证和错误处理部分", note_type: "blocker", tags: ["quality", "urgent"] });

  let stats_1 = maintainer_1.get_stats();
  console.log(`会话1统计: ${stats_1['activity']}\n`);

  // 模拟会话结束
  time.sleep(1);

  // 第二次会话 (新的会话ID,但笔记被保留)
  console.log("### 第二次会话 (session_2) ###");
  let maintainer_2 = CodebaseMaintainer({ project_name: "demo_codebase", codebase_path: "/Users/suntao/Documents/GitHub/hello-agents/code/chapter9/codebase", llm: HelloAgentsLLM() });

  // 检索之前的笔记
  let response = maintainer_2.run("我们之前发现了什么代码质量问题？现在应该优先处理哪些？");
  console.log(`\n助手回答:\n${response[:300]}...\n`);

  let stats_2 = maintainer_2.get_stats();
  console.log(`会话2统计: ${stats_2['activity']}\n`);

  // 展示笔记摘要
  let summary = maintainer_2.note_tool.run({"action": "summary"});
  console.log("📊 跨会话笔记摘要:");
  console.log(json.dumps(summary, { indent: 2, ensure_ascii: false }));


}
function demonstrate_tool_synergy() {
  /** 演示三大工具的协同（Agentic 方式） 在这个演示中： - 我们不再手动调用工具 - 而是让 Agent 自主决定使用哪些工具 - Agent 会根据任务自动协同使用多个工具 */
  console.log("\n" + "=".repeat(80));
  console.log("演示三大工具的协同（Agent 自主协调）");
  console.log("=".repeat(80) + "\n");

  let maintainer = CodebaseMaintainer({ project_name: "synergy_demo", codebase_path: "/Users/suntao/Documents/GitHub/hello-agents/code/chapter9/codebase", llm: HelloAgentsLLM() });

  // Agent 自主分析并记录
  console.log("### Agent 自主分析代码库中的 TODO 项 ###");
  console.log("💡 提示：Agent 会自主决定：\n");
  console.log("   1. 使用 TerminalTool 查找 TODO");
  console.log("   2. 使用 NoteTool 记录发现");
  console.log("   3. 使用 MemoryTool 记住关键信息\n");

  let response = maintainer.run("请分析代码库中的所有 TODO 项，并将发现记录到笔记中。" "然后告诉我应该优先实现哪些功能。");
  console.log(`助手回答:\n${response[:500]}...\n`);

  // 展示统计信息
  let stats = maintainer.get_stats();
  console.log("📊 工具使用统计:");
  console.log(`  - 工具调用次数: ${stats['activity']['tool_calls']}`);
  console.log(`  - 执行的命令: ${stats['activity']['commands_executed']}`);
  console.log(`  - 创建的笔记: ${stats['activity']['notes_created']}`);


}
function main() {
  /** 主函数 */
  console.log("=".repeat(80));
  console.log("CodebaseMaintainer 三天工作流演示（Agentic 版本）");
  console.log("=".repeat(80));

  console.log("\n✨ 核心特性：Agent 自主决策");
  console.log("💡 使用我们在 chapter9 创建的示例代码库");
  console.log("📁 代码库路径: ./codebase");
  console.log("📦 包含文件: data_processor.py, api_client.py, utils.py, models.py");
  console.log("\n🔧 Agent 可用工具：");
  console.log("   - TerminalTool: 执行 shell 命令");
  console.log("   - NoteTool: 创建和管理笔记");
  console.log("   - MemoryTool: 记忆管理");
  console.log("\n⚡ Agent 会自主决定：");
  console.log("   - 使用哪些工具");
  console.log("   - 执行什么命令");
  console.log("   - 如何组织信息\n");

  // 初始化助手
  let maintainer = CodebaseMaintainer({ project_name: "demo_codebase", codebase_path: "/Users/suntao/Documents/GitHub/hello-agents/code/chapter9/codebase", llm: HelloAgentsLLM() });

  // 执行三天工作流
  day_1_exploration(maintainer);
  day_2_analysis(maintainer);
  day_3_planning(maintainer);
  week_later_review(maintainer);

  // 额外演示
  console.log("\n\n" + "=".repeat(80));
  console.log("额外演示");
  console.log("=".repeat(80));

  demonstrate_cross_session_continuity();
  demonstrate_tool_synergy();

  console.log("\n" + "=".repeat(80));
  console.log("完整演示结束!");
  console.log("=".repeat(80));


}
// Entry point
  main();
