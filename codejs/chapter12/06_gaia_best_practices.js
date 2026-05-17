/** 第十二章示例6：GAIA评估最佳实践 对应文档：12.3.9 GAIA评估最佳实践 这个示例展示了GAIA评估的最佳实践，包括： 1. 分级评估 2. 小样本快速测试 3. 结果解读 */

import os from 'os';
import { SimpleAgent, HelloAgentsLLM } from 'hello_agents';
import { GAIAEvaluationTool } from 'hello_agents/tools';

// GAIA官方系统提示词
let GAIA_SYSTEM_PROMPT = `You are a general AI assistant. I will ask you a question. Report your thoughts, && finish your answer with the following template: FINAL ANSWER: [YOUR FINAL ANSWER]. YOUR FINAL ANSWER should be a number OR as few words as possible OR a comma separated list of numbers &&/|| strings. If you are asked for a number, don't use comma to write your number neither use units such as $ || percent sign unless specified otherwise. If you are asked for a string, don't use articles, neither abbreviations(e.g. for cities), && write the plain.includes(digits) text unless specified otherwise. If you are asked for a comma separated list, apply the above rules depending of whether the element to be the.includes(put) list === a number || a string.`;

// 创建智能体
let llm = HelloAgentsLLM();
let agent = SimpleAgent({ name: "TestAgent", llm: llm, system_prompt: GAIA_SYSTEM_PROMPT });

// 创建评估工具
let gaia_tool = GAIAEvaluationTool();

// ============================================================
// 最佳实践1：分级评估
// ============================================================
console.log("=".repeat(60));
console.log("最佳实践1：分级评估");
console.log("=".repeat(60));

// 第一步：评估Level 1（简单任务）
console.log("\n第一步：评估Level 1（简单任务）");
let results_l1 = gaia_tool.run(agent, { level: 1, max_samples: 10 });
console.log(`Level 1精确匹配率: ${results_l1['exact_match_rate']:.2%}`);

// 第二步：如果Level 1表现良好，评估Level 2
if (results_l1['exact_match_rate'] > 0.6) {
  console.log("\n第二步：评估Level 2（中等任务）");
  let results_l2 = gaia_tool.run(agent, { level: 2, max_samples: 10 });
  console.log(`Level 2精确匹配率: ${results_l2['exact_match_rate']:.2%}`);

  // 第三步：如果Level 2表现良好，评估Level 3
  if (results_l2['exact_match_rate'] > 0.4) {
    console.log("\n第三步：评估Level 3（困难任务）");
    let results_l3 = gaia_tool.run(agent, { level: 3, max_samples: 10 });
    console.log(`Level 3精确匹配率: ${results_l3['exact_match_rate']:.2%}`);
  }
  } else {
    console.log("\n⚠️ Level 2表现不佳，建议先优化后再评估Level 3");
}
} else {
  console.log("\n⚠️ Level 1表现不佳，建议先优化后再评估更高级别");

// ============================================================
// 最佳实践2：小样本快速测试
// ============================================================
console.log("\n" + "=".repeat(60));
console.log("最佳实践2：小样本快速测试");
console.log("=".repeat(60));

// 快速测试（每个级别2个样本）
for (const level of [1, 2, 3]) {
  console.log(`\n快速测试 Level ${level}:`);
  let results = gaia_tool.run(agent, { level: level, max_samples: 2 });
  console.log(`  精确匹配率: ${results['exact_match_rate']:.2%}`);

}
// ============================================================
// 最佳实践3：结果解读
// ============================================================
console.log("\n" + "=".repeat(60));
console.log("最佳实践3：结果解读");
console.log("=".repeat(60));

function interpret_results(level, exact_match_rate) {
  /** 解读评估结果 */
  console.log(`\nLevel ${level} 结果解读:`);
  console.log(`精确匹配率: ${exact_match_rate:.2%}`);

  if (level == 1) {
    if (exact_match_rate >= 0.6) {
      console.log("✅ 优秀 - 基础能力扎实");
    } else if (exact_match_rate >= 0.4) {
      console.log("⚠️ 良好 - 基础能力可用");
    }
    } else {
      console.log("❌ 较差 - 需要改进");
      console.log("建议:");
      console.log("  - 检查系统提示词是否包含GAIA官方格式要求");
      console.log("  - 检查答案提取逻辑是否正确");
      console.log("  - 检查LLM模型是否足够强大");

  } else if (level == 2) {
    if (exact_match_rate >= 0.4) {
      console.log("✅ 优秀 - 中等任务能力强");
    } else if (exact_match_rate >= 0.2) {
      console.log("⚠️ 良好 - 中等任务能力可用");
    }
    } else {
      console.log("❌ 较差 - 需要改进");
      console.log("建议:");
      console.log("  - 增强多步推理能力");
      console.log("  - 增加工具使用能力");
      console.log("  - 优化推理链的构建");

  } else if (level == 3) {
    if (exact_match_rate >= 0.2) {
      console.log("✅ 优秀 - 复杂任务能力强");
    } else if (exact_match_rate >= 0.1) {
      console.log("⚠️ 良好 - 复杂任务能力可用");
    }
    } else {
      console.log("❌ 较差 - 需要改进");
      console.log("建议:");
      console.log("  - 增强复杂推理能力");
      console.log("  - 增加长上下文处理能力");
      console.log("  - 优化工具链的组合使用");

  }
}
// 解读结果
if ('results_l1' in locals()) {
  interpret_results(1, results_l1['exact_match_rate']);
}
if ('results_l2' in locals()) {
  interpret_results(2, results_l2['exact_match_rate']);
}
if ('results_l3' in locals()) {
  interpret_results(3, results_l3['exact_match_rate']);

}
// ============================================================
// 难度递进分析
// ============================================================
console.log("\n" + "=".repeat(60));
console.log("难度递进分析");
console.log("=".repeat(60));

if ('results_l1' in locals() && 'results_l2' in locals()) {
  if (results_l1['exact_match_rate'] > results_l2['exact_match_rate']) {
    console.log("✅ 正常递进：Level 1 > Level 2");
  }
  } else {
    console.log("⚠️ 异常情况：Level 2 >= Level 1（可能是数据集偏差或智能体特性）");

}
if ('results_l2' in locals() && 'results_l3' in locals()) {
  if (results_l2['exact_match_rate'] > results_l3['exact_match_rate']) {
    console.log("✅ 正常递进：Level 2 > Level 3");
  }
  } else {
    console.log("⚠️ 异常情况：Level 3 >= Level 2（可能是数据集偏差或智能体特性）");


}