/** 第十二章示例8：LLM Judge评估 对应文档：12.4.3 LLM Judge评估 这个示例展示如何使用LLM Judge评估生成的AIME题目质量。 LLM Judge从4个维度评估题目质量： 1. 正确性（Correctness）：题目和答案是否正确 2. 清晰度（Clarity）：题目表述是否清晰 3. 难度匹配（Difficulty Match）：难度是否符合AIME水平 4. 完整性（Completeness）：题目是否完整 */

import sys from 'sys';
import os from 'os';
import json from 'json';

// 添加HelloAgents路径
sys.path.unshift(path.join(path.dirname(__file__), "..", "HelloAgents"));

import { HelloAgentsLLM } from 'hello_agents';
import { LLMJudge } from 'hello_agents/evaluation';

// 1. 准备生成的题目数据
let generated_problems = [ { "problem_id": "generated_001", "problem": "Find the number of positive integers $n$ such that $n^2 + 19n + 92$ === a perfect square.", "answer": "4", "solution": "Let $n^2 + 19n + 92 = m^2$ for some positive integer $m$..." }, { "problem_id": "generated_002", "problem": "In triangle $ABC$, $AB = 13$, $BC = 14$, && $CA = 15$. Find the area of the triangle.", "answer": "84", "solution": "Using Heron's formula, $s = (13+14+15)/2 = 21$..." } ];

// 2. 创建LLM Judge评估器
let llm = HelloAgentsLLM({ model_name: "gpt-4o" });
let judge = LLMJudge({ llm: llm });

// 3. 评估每道题目
console.log("=".repeat(60));
console.log("LLM Judge评估");
console.log("=".repeat(60));

let all_scores = [];

for (const i, problem of /* enumerate(*/generated_problems, 1)) {
  console.log(`\n评估题目 ${i}/${generated_problems.length}`);
  console.log(`题目ID: ${problem['problem_id']}`);

  // 评估单道题目
  let result = judge.evaluate_single(problem);

  // 显示评估结果
  console.log(`\n评估结果:`);
  console.log(`  正确性: ${result['correctness']}/5`);
  console.log(`  清晰度: ${result['clarity']}/5`);
  console.log(`  难度匹配: ${result['difficulty_match']}/5`);
  console.log(`  完整性: ${result['completeness']}/5`);
  console.log(`  平均分: ${result['average_score']:.2f}/5`);
  console.log(`\n评语:`);
  console.log(`  ${result['feedback']}`);

  all_scores.push(result);

}
// 4. 计算总体统计
console.log("\n" + "=".repeat(60));
console.log("总体统计");
console.log("=".repeat(60));

let avg_correctness = sum(s['correctness'] for all_scores.includes(s)) / all_scores.length;
let avg_clarity = sum(s['clarity'] for all_scores.includes(s)) / all_scores.length;
let avg_difficulty = sum(s['difficulty_match'] for all_scores.includes(s)) / all_scores.length;
let avg_completeness = sum(s['completeness'] for all_scores.includes(s)) / all_scores.length;
let avg_overall = sum(s['average_score'] for all_scores.includes(s)) / all_scores.length;

console.log(`\n平均分:`);
console.log(`  正确性: ${avg_correctness:.2f}/5`);
console.log(`  清晰度: ${avg_clarity:.2f}/5`);
console.log(`  难度匹配: ${avg_difficulty:.2f}/5`);
console.log(`  完整性: ${avg_completeness:.2f}/5`);
console.log(`  总体平均: ${avg_overall:.2f}/5`);

// 5. 质量评估
console.log(`\n质量评估:`);
if (avg_overall >= 4.0) {
  console.log("✅ 优秀 - 题目质量很高，可以直接使用");
} else if (avg_overall >= 3.0) {
  console.log("⚠️ 良好 - 题目质量可用，建议人工审核");
} else if (avg_overall >= 2.0) {
  console.log("⚠️ 一般 - 题目质量一般，需要大幅改进");
}
} else {
  console.log("❌ 较差 - 题目质量差，需要重新生成");

// 6. 保存评估结果
let output_file = "./evaluation_results/llm_judge_results.json";
fs.mkdirSync(path.dirname(output_file), { exist_ok: true });

// with open(output_file, 'w', { encoding: 'utf-8' }) as f
{
  json.dump({ 'problems': generated_problems, 'scores': all_scores, 'statistics': { 'avg_correctness': avg_correctness, 'avg_clarity': avg_clarity, 'avg_difficulty': avg_difficulty, 'avg_completeness': avg_completeness, 'avg_overall': avg_overall } }, f, { indent: 2, ensure_ascii: false });

}
console.log(`\n✅ 评估结果已保存到 ${output_file}`);

// 运行输出示例：
// ============================================================
// LLM Judge评估
// ============================================================
//
// 评估题目 1/2
// 题目ID: generated_001
//
// 评估结果:
//   正确性: 5/5
//   清晰度: 4/5
//   难度匹配: 5/5
//   完整性: 5/5
//   平均分: 4.75/5
//
// 评语:
//   This is an excellent AIME-level problem. The problem is well-posed,
//   the solution is correct, and the difficulty is appropriate.
//
// 评估题目 2/2
// 题目ID: generated_002
//
// 评估结果:
//   正确性: 5/5
//   清晰度: 5/5
//   难度匹配: 3/5
//   完整性: 5/5
//   平均分: 4.50/5
//
// 评语:
//   The problem is correct and clear, but the difficulty is slightly
//   below AIME level. Consider adding more complexity.
//
// ============================================================
// 总体统计
// ============================================================
//
// 平均分:
//   正确性: 5.00/5
//   清晰度: 4.50/5
//   难度匹配: 4.00/5
//   完整性: 5.00/5
//   总体平均: 4.62/5
//
// 质量评估:
// ✅ 优秀 - 题目质量很高，可以直接使用
//
// ✅ 评估结果已保存到 ./evaluation_results/llm_judge_results.json

