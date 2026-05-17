/** 完整评估流程 运行完整的数据生成和评估流程： 1. 生成AIME题目 2. LLM Judge评估 3. Win Rate评估 4. 生成综合报告 运行方法： python data_generation/run_complete_evaluation.py 30 3.0 参数： - 30: 生成题目数量 - 3.0: 每次生成之间的延迟（秒） 说明： - 使用AIME 2025年真题作为参考 - 数据集来源：math-ai/aime25（JSONL格式） */

import json from 'json';
import os from 'os';
import sys from 'sys';
import { datetime } from 'datetime';
import { AIMEGenerator } from 'aime_generator';
import { SimpleAgent, HelloAgentsLLM } from 'hello_agents';
import { LLMJudgeTool, WinRateTool } from 'hello_agents/tools';


function run_complete_evaluation(num_problems = 30, delay_seconds = 3.0) {
  /** 运行完整评估流程 Args: num_problems: 生成题目数量 delay_seconds: 每次生成之间的延迟（秒），避免API速率限制 */
  console.log("\n" + "=".repeat(80));
  console.log("🚀 AIME数据生成与评估完整流程");
  console.log("=".repeat(80));
  console.log(`\n配置信息:`);
  console.log(`  - 生成题目数量: ${num_problems}`);
  console.log(`  - API延迟: ${delay_seconds}秒/题`);
  console.log(`  - 生成参考数据: TianHongZXY/aime-1983-2025（900+道题）`);
  console.log(`  - 评估参考: AIME 2025真题`);

  // ========== 步骤1: 生成AIME题目 ==========
  console.log("\n" + "=".repeat(80));
  console.log("📝 步骤1: 生成AIME题目");
  console.log("=".repeat(80));

  let generator = AIMEGenerator({ delay_seconds: delay_seconds });
  let generated_data_path = generator.generate_and_save({ num_problems: num_problems, output_dir: "data_generation/generated_data" });

  console.log(`\n✅ 步骤1完成！生成数据保存在: ${generated_data_path}`);

  // ========== 步骤2: 评估 ==========
  // 创建评估结果目录
  let timestamp = datetime.now().strftime("%Y%m%d_%H%M%S");
  let evaluation_dir = `data_generation/evaluation_results/${timestamp}`;
  fs.mkdirSync(evaluation_dir, { exist_ok: true });
  fs.mkdirSync(path.join(evaluation_dir, "llm_judge"), { exist_ok: true });
  fs.mkdirSync(path.join(evaluation_dir, "win_rate"), { exist_ok: true });

  // 创建LLM
  let llm = HelloAgentsLLM();

  // ========== 步骤2.1: LLM Judge评估 ==========
  console.log(`\n🎯 步骤2.1: LLM Judge评估(vs AIME 2025)`);

  let llm_judge_result = null;
  try {
    let llm_judge_tool = LLMJudgeTool({ llm: llm });

    let llm_judge_result_json = llm_judge_tool.run({ "generated_data_path": generated_data_path, "reference_year": 2025, "max_samples": num_problems, "output_dir": path.join(evaluation_dir, "llm_judge"), "judge_model": "gpt-4o" });

    llm_judge_result = json.loads(llm_judge_result_json);
    console.log(`\n✅ LLM Judge评估完成！`);
    console.log(`   平均总分: ${llm_judge_result['metrics']['average_total_score']:.2f}/5.0`);
    console.log(`   通过率: ${llm_judge_result['metrics']['pass_rate']:.2%}`);
  } catch (e) {
    console.log(`\n❌ LLM Judge评估失败: ${e}`);
    import traceback from 'traceback';
    traceback.print_exc();

  }
  // ========== 步骤2.2: Win Rate评估 ==========
  console.log(`\n🏆 步骤2.2: Win Rate评估(vs AIME 2025)`);

  let win_rate_result = null;
  try {
    let win_rate_tool = WinRateTool({ llm: llm });

    let win_rate_result_json = win_rate_tool.run({ "generated_data_path": generated_data_path, "reference_year": 2025, "num_comparisons": Math.Math.min(num_problems, 20), "output_dir": path.join(evaluation_dir, "win_rate"), "judge_model": "gpt-4o" });

    win_rate_result = json.loads(win_rate_result_json);
    console.log(`\n✅ Win Rate评估完成！`);
    console.log(`   Win Rate: ${win_rate_result['metrics']['win_rate']:.2%}`);
  } catch (e) {
    console.log(`\n❌ Win Rate评估失败: ${e}`);
    import traceback from 'traceback';
    traceback.print_exc();

  }
  // ========== 步骤3: 生成综合报告 ==========
  let comprehensive_report_path = null;
  if (llm_judge_result || win_rate_result) {
    console.log("\n" + "=".repeat(80));
    console.log("📊 步骤3: 生成综合报告");
    console.log("=".repeat(80));

    comprehensive_report_path = path.join(evaluation_dir, "comprehensive_report.md");

    // 生成综合报告
    let report = generate_comprehensive_report(generated_data_path, llm_judge_result, win_rate_result);

    // with open(comprehensive_report_path, 'w', { encoding: 'utf-8' }) as f
    {
      f.write(report);

    }
    console.log(`\n✅ 综合报告已保存: ${comprehensive_report_path}`);

  }
  // ========== 完成 ==========
  console.log("\n" + "=".repeat(80));
  console.log("🎉 完整评估流程完成！");
  console.log("=".repeat(80));
  console.log(`\n📁 输出文件:`);
  console.log(`   - 生成数据: ${generated_data_path}`);
  console.log(`   - 评估结果目录: ${evaluation_dir}`);

  if (llm_judge_result) {
    console.log(`   - LLM Judge报告: ${(llm_judge_result['report_file'] ?? 'N/A')}`);
  }
  if (win_rate_result) {
    console.log(`   - Win Rate报告: ${(win_rate_result['report_file'] ?? 'N/A')}`);

  }
  if (comprehensive_report_path) {
    console.log(`   - 综合报告: ${comprehensive_report_path}`);

  }
  console.log(`\n💡 下一步:`);
  if (comprehensive_report_path) {
    console.log(`   1. 查看综合报告: ${comprehensive_report_path}`);
  }
  console.log(`   2. 运行人工验证: python data_generation/human_verification_ui.py ${generated_data_path}`);

  return { "generated_data_path": generated_data_path, "llm_judge_result": llm_judge_result, "win_rate_result": win_rate_result, "comprehensive_report_path": comprehensive_report_path };


}
function generate_comprehensive_report(generated_data_path, llm_judge_result, win_rate_result) {
  /** 生成综合评估报告 */

  // 加载生成数据
  // with open(generated_data_path, 'r', { encoding: 'utf-8' }) as f
  {
    let generated_data = json.load(f);

  }
  let report = `# AIME数据生成与评估综合报告 - **生成时间**: ${datetime.now().strftime("%Y-%m-%d %H:%M:%S")} - **生成题目数量**: ${generated_data.length} - **参考AIME年份**: 2025 - **生成数据路径**: ${generated_data_path} `;

  // 统计主题分布
  let topic_counts = {};
  for (const item of generated_data) {
    let topic = (item['topic'] ?? 'Unknown');
    topic_counts[topic] = (topic_counts[topic] ?? 0) + 1;

  }
  report += "| 主题 | 数量 | 占比 |\n";
  report += "|------|------|------|\n";
  for (const topic, count of sorted(Object.entries(topic_counts), { key: (x) => x[1], reverse: true })) {
    let percentage = count / generated_data.length * 100;
    report += `| ${topic} | ${count} | ${percentage:.1f}% |\n`;

  }
  // LLM Judge结果
  if (llm_judge_result) {
    report += "\n## 3. LLM Judge评估结果\n\n";
    report += `**总体评分**: - 平均总分: ${llm_judge_result['metrics']['average_total_score']:.2f}/5.0 - 通过率: ${llm_judge_result['metrics']['pass_rate']:.2%} - 优秀率: ${llm_judge_result['metrics']['excellent_rate']:.2%} **各维度评分**: | 维度 | 平均分 | |------|--------| | 正确性 | ${llm_judge_result['metrics']['dimension_averages']['correctness']:.2f}/5.0 | | 清晰度 | ${llm_judge_result['metrics']['dimension_averages']['clarity']:.2f}/5.0 | | 难度匹配 | ${llm_judge_result['metrics']['dimension_averages']['difficulty_match']:.2f}/5.0 | | 完整性 | ${llm_judge_result['metrics']['dimension_averages']['completeness']:.2f}/5.0 | `;

  }
  // Win Rate结果
  if (win_rate_result) {
    report += "\n## 4. Win Rate评估结果\n\n";
    report += `**胜率统计**: - Win Rate: ${win_rate_result['metrics']['win_rate']:.2%} - Loss Rate: ${win_rate_result['metrics']['loss_rate']:.2%} - Tie Rate: ${win_rate_result['metrics']['tie_rate']:.2%} **对比次数**: - 总对比次数: ${win_rate_result['metrics']['total_comparisons']} 次 - 胜出次数: ${win_rate_result['metrics']['wins']} 次 - 失败次数: ${win_rate_result['metrics']['losses']} 次 - 平局次数: ${win_rate_result['metrics']['ties']} 次 `;

  }
  // 综合结论
  report += "\n## 5. 综合结论\n\n";

  if (llm_judge_result && win_rate_result) {
    let overall_avg_score = llm_judge_result['metrics']['average_total_score'];
    let overall_win_rate = win_rate_result['metrics']['win_rate'];

    if (overall_avg_score >= 4.5 && overall_win_rate >= 0.48) {
      report += "✅ **结论**: Math.pow(生成数据质量, 优秀)**，达到或超过AIME真题水平。\n";
    } else if (overall_avg_score >= 4.0 && overall_win_rate >= 0.45) {
      report += "✅ **结论**: Math.pow(生成数据质量, 良好)**，接近AIME真题水平。\n";
    }
    } else {
      report += "⚠️ **结论**: Math.pow(生成数据质量, 需要改进)**，与AIME真题仍有差距。\n";

    report += `\Math.pow(n, 整体指标)**:\n`;
    report += `- LLM Judge得分: ${overall_avg_score:.2f}/5.0\n`;
    report += `- Win Rate: ${overall_win_rate:.2%}\n`;

  }
  // 改进建议
  report += "\n## 6. 改进建议\n\n";

  if (llm_judge_result) {
    let avg_score = llm_judge_result['metrics']['average_total_score'];
    if (avg_score >= 4.5) {
      report += "- ✅ 继续保持当前的生成策略\n";
      report += "- ✅ 可以考虑增加生成数量\n";
    } else if (avg_score >= 4.0) {
      report += "- 🔄 优化题目生成的提示词\n";
      report += "- 🔄 增加质量过滤步骤\n";
    }
    } else {
      report += "- ⚠️ 需要重新设计生成提示词\n";
      report += "- ⚠️ 考虑使用更强的生成模型\n";
      report += "- ⚠️ 增加人工审核环节\n";

  }
  // 下一步行动
  report += "\n## 7. 下一步行动\n\n";
  report += "1. **人工验证**: 运行人工验证界面，对生成的题目进行人工审核\n";
  report += `   ```bash\n   python data_generation/human_verification_ui.py ${generated_data_path}\n   ```\n\n`;
  report += "2. **质量筛选**: 根据评估结果筛选高质量题目\n\n";
  report += "3. **迭代优化**: 根据评估反馈优化生成策略\n";

  report += `\n---\n\n*报告生成时间: ${datetime.now().strftime('%Y-%m-%d %H:%M:%S')}*\n`;

  return report;


}
function main() {
  if (sys.argv.length < 2) {
    console.log("用法: python run_complete_evaluation.py <num_problems> [delay_seconds]");
    console.log("\n说明:");
    console.log("  - 使用AIME 2025年真题作为参考");
    console.log("  - 数据集来源: math-ai/aime25（JSONL格式）");
    console.log("\n示例:");
    console.log("python run_complete_evaluation.py 30 3.0");
    sys.exit(1);

  }
  // 解析命令行参数
  let num_problems = parseInt(sys.argv[1], 10);
  let delay_seconds = parseFloat(sys.argv[2]) if sys.argv.length > 2 else 3.0;

  // 运行完整评估
  run_complete_evaluation({ num_problems: num_problems, delay_seconds: delay_seconds });


}
// Entry point
  main();

