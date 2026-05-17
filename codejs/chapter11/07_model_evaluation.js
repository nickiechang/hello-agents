/** 示例7: 模型评估 演示如何使用RLTrainingTool评估训练后的模型 */

import sys from 'sys';
import { Path } from 'pathlib';
import json from 'json';

// 添加项目路径
let project_root = Path(__file__).parent.parent / "HelloAgents";
sys.path.unshift(String(project_root));

import { RLTrainingTool } from 'hello_agents/tools';


// ============================================================================
// 示例1: 评估SFT模型
// ============================================================================

function evaluate_sft_model() {
  /** 评估SFT训练后的模型 使用测试集评估模型的准确率 */
  let tool = RLTrainingTool();

  let config = { "action": "evaluate", "model_path": "./output/quick_test/sft", "max_samples": 50 };

  console.log("评估SFT模型:");
  console.log(`  模型路径: ${config['model_path']}`);
  console.log(`  测试样本数: ${config['max_samples']}`);

  // 实际评估时取消注释
  // result = tool.run(config)
  // result_dict = json.loads(result)
  // print(f"\n✅ 评估完成!")
  // print(f"  准确率: {result_dict['accuracy']}")
  // print(f"  平均奖励: {result_dict['average_reward']}")

  console.log("\n💡 提示: 取消注释以运行评估");

  return config;


}
// ============================================================================
// 示例2: 评估GRPO模型
// ============================================================================

function evaluate_grpo_model() {
  /** 评估GRPO训练后的模型 对比GRPO模型和SFT模型的性能 */
  let tool = RLTrainingTool();

  let config = { "action": "evaluate", "model_path": "./output/quick_test/grpo", "max_samples": 50 };

  console.log("评估GRPO模型:");
  console.log(`  模型路径: ${config['model_path']}`);
  console.log(`  测试样本数: ${config['max_samples']}`);

  // 实际评估时取消注释
  // result = tool.run(config)
  // result_dict = json.loads(result)
  // print(f"\n✅ 评估完成!")
  // print(f"  准确率: {result_dict['accuracy']}")
  // print(f"  平均奖励: {result_dict['average_reward']}")

  console.log("\n💡 提示: 取消注释以运行评估");

  return config;


}
// ============================================================================
// 示例3: 对比SFT和GRPO模型
// ============================================================================

function compare_sft_grpo() {
  /** 对比SFT和GRPO模型的性能 在相同的测试集上评估两个模型 */
  let tool = RLTrainingTool();

  console.log("=".repeat(80));
  console.log("SFT vs GRPO 模型对比");
  console.log("=".repeat(80));

  // 评估SFT模型
  console.log("\n1. 评估SFT模型...");
  let sft_config = { "action": "evaluate", "model_path": "./output/quick_test/sft", "max_samples": 100 };

  // 实际评估时取消注释
  // sft_result = tool.run(sft_config)
  // sft_data = json.loads(sft_result)
  // print(f"   SFT准确率: {sft_data['accuracy']}")

  // 评估GRPO模型
  console.log("\n2. 评估GRPO模型...");
  let grpo_config = { "action": "evaluate", "model_path": "./output/quick_test/grpo", "max_samples": 100 };

  // 实际评估时取消注释
  // grpo_result = tool.run(grpo_config)
  // grpo_data = json.loads(grpo_result)
  // print(f"   GRPO准确率: {grpo_data['accuracy']}")

  // 对比结果
  console.log("\n对比结果:");
  console.log("  SFT模型: 学习基本格式和推理步骤");
  console.log("  GRPO模型: 通过强化学习优化推理能力");
  console.log("  预期: GRPO模型准确率 > SFT模型准确率");

  console.log("\n💡 提示: 取消注释以运行实际评估");

  return sft_config, grpo_config;


}
// ============================================================================
// 示例4: 评估基线模型
// ============================================================================

function evaluate_baseline() {
  /** 评估基线模型(未训练的原始模型) 用于对比训练效果 */
  let tool = RLTrainingTool();

  let config = { "action": "evaluate", "model_path": "Qwen/Qwen3-0.6B", "max_samples": 50 };

  console.log("评估基线模型:");
  console.log(`  模型: ${config['model_path']}`);
  console.log(`  测试样本数: ${config['max_samples']}`);

  // 实际评估时取消注释
  // result = tool.run(config)
  // result_dict = json.loads(result)
  // print(f"\n✅ 评估完成!")
  // print(f"  基线准确率: {result_dict['accuracy']}")

  console.log("\n💡 提示: 基线模型通常准确率较低");
  console.log("   训练后的模型应该显著优于基线");

  return config;


}
// ============================================================================
// 示例5: 完整评估流程
// ============================================================================

function complete_evaluation() {
  /** 完整的评估流程 评估基线、SFT和GRPO三个模型 */
  let tool = RLTrainingTool();

  let models = { "基线模型": "Qwen/Qwen3-0.6B", "SFT模型": "./output/quick_test/sft", "GRPO模型": "./output/quick_test/grpo" };

  console.log("=".repeat(80));
  console.log("完整评估流程");
  console.log("=".repeat(80));

  let results = {};

  for (const name, model_path of Object.entries(models)) {
    console.log(`\n评估 ${name}...`);
    console.log(`  路径: ${model_path}`);

    let config = { "action": "evaluate", "model_path": model_path, "max_samples": 100 };

    // 实际评估时取消注释
    // result = tool.run(config)
    // result_dict = json.loads(result)
    // results[name] = result_dict
    // print(f"  准确率: {result_dict['accuracy']}")

  }
  console.log("\n" + "=".repeat(80));
  console.log("评估总结");
  console.log("=".repeat(80));

  // 实际评估时取消注释
  // for name, result in results.items():
  //     print(f"{name}: {result['accuracy']}")

  console.log("\n预期结果:");
  console.log("  基线模型 < SFT模型 < GRPO模型");
  console.log("  说明强化学习训练有效提升了模型性能");

  console.log("\n💡 提示: 取消注释以运行完整评估");

  return models;


}
// ============================================================================
// 示例6: 实际评估示例
// ============================================================================

function practical_evaluation() {
  /** 实际评估示例 - 可以直接运行 评估quick_test训练的模型 */
  let tool = RLTrainingTool();

  console.log("=".repeat(80));
  console.log("实际评估示例");
  console.log("=".repeat(80));

  // 检查模型是否存在
  import os from 'os';
  let sft_path = "./output/quick_test/sft";
  let grpo_path = "./output/quick_test/grpo";

  if (!fs.existsSync(sft_path)) {
    console.log(`\n❌ SFT模型不存在: ${sft_path}`);
    console.log("   请先运行 00_quick_test.py 训练模型");
    return null;

  }
  if (!fs.existsSync(grpo_path)) {
    console.log(`\n❌ GRPO模型不存在: ${grpo_path}`);
    console.log("   请先运行 00_quick_test.py 训练模型");
    return null;

  }
  console.log("\n✅ 模型文件存在,开始评估...");

  // 评估SFT模型
  console.log("\n1. 评估SFT模型...");
  let sft_config = { "action": "evaluate", "model_path": sft_path, "max_samples": 20 };

  console.log("💡 提示: 取消下面的注释以开始评估");
  console.log("# sft_result = tool.run(sft_config)");
  console.log("# sft_data = json.loads(sft_result)");
  console.log("# console.log(`SFT准确率: ${sft_data[\"accuracy\"]}`)");

  // 评估GRPO模型
  console.log("\n2. 评估GRPO模型...");
  let grpo_config = { "action": "evaluate", "model_path": grpo_path, "max_samples": 20 };

  console.log("💡 提示: 取消下面的注释以开始评估");
  console.log("# grpo_result = tool.run(grpo_config)");
  console.log("# grpo_data = json.loads(grpo_result)");
  console.log("# console.log(`GRPO准确率: ${grpo_data[\"accuracy\"]}`)");

  // 实际评估时取消注释
  // sft_result = tool.run(sft_config)
  // sft_data = json.loads(sft_result)
  // print(f"\n✅ SFT评估完成: {sft_data['accuracy']}")

  // grpo_result = tool.run(grpo_config)
  // grpo_data = json.loads(grpo_result)
  // print(f"✅ GRPO评估完成: {grpo_data['accuracy']}")

  return sft_config, grpo_config;


}
// ============================================================================
// 主函数
// ============================================================================

// Entry point
  console.log("=".repeat(80));
  console.log("示例1: 评估SFT模型");
  console.log("=".repeat(80));
  evaluate_sft_model();

  console.log("\n" + "=".repeat(80));
  console.log("示例2: 评估GRPO模型");
  console.log("=".repeat(80));
  evaluate_grpo_model();

  console.log("\n" + "=".repeat(80));
  console.log("示例3: 对比SFT和GRPO模型");
  console.log("=".repeat(80));
  compare_sft_grpo();

  console.log("\n" + "=".repeat(80));
  console.log("示例4: 评估基线模型");
  console.log("=".repeat(80));
  evaluate_baseline();

  console.log("\n" + "=".repeat(80));
  console.log("示例5: 完整评估流程");
  console.log("=".repeat(80));
  complete_evaluation();

  console.log("\n" + "=".repeat(80));
  console.log("示例6: 实际评估示例");
  console.log("=".repeat(80));
  practical_evaluation();

