/** 示例5: GRPO训练完整流程 演示如何使用RLTrainingTool进行GRPO强化学习训练 */

import sys from 'sys';
import { Path } from 'pathlib';
import json from 'json';

// 添加项目路径
let project_root = Path(__file__).parent.parent / "HelloAgents";
sys.path.unshift(String(project_root));

import { RLTrainingTool } from 'hello_agents/tools';


// ============================================================================
// 示例1: 最简单的GRPO训练
// ============================================================================

function minimal_grpo_training() {
  /** 最简单的GRPO训练示例 只需要调用RLTrainingTool即可 */
  let tool = RLTrainingTool();

  let config = { "action": "train", "algorithm": "grpo", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/grpo_minimal", "max_samples": 10, "num_epochs": 1, };

  console.log("最简单的GRPO训练:");
  console.log(`  模型: ${config['model_name']}`);
  console.log(`  样本数: ${config['max_samples']}`);
  console.log(`  训练轮数: ${config['num_epochs']}`);

  // 实际训练时取消注释
  // result = tool.run(config)
  // result_dict = json.loads(result)
  // print(f"\n✅ 训练完成! 模型保存在: {result_dict['output_dir']}")

  return config;


}
// ============================================================================
// 示例2: 标准GRPO训练配置
// ============================================================================

function standard_grpo_training() {
  /** 标准的GRPO训练配置 通常在SFT模型基础上进行GRPO训练 */
  let tool = RLTrainingTool();

  let config = { "action": "train", "algorithm": "grpo", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/grpo_standard", "max_samples": 500, "num_epochs": 3, "batch_size": 2, "learning_rate": 1e-5, "use_lora": true, "lora_r": 16, "lora_alpha": 32, };

  console.log("标准GRPO训练配置:");
  console.log(`  模型: ${config['model_name']}`);
  console.log(`  样本数: ${config['max_samples']}`);
  console.log(`  训练轮数: ${config['num_epochs']}`);
  console.log(`  batch_size: ${config['batch_size']}`);
  console.log(`  learning_rate: ${config['learning_rate']} (比SFT小)`);

  // 实际训练时取消注释
  // result = tool.run(config)
  // result_dict = json.loads(result)
  // print(f"\n✅ GRPO训练完成!")

  return config;


}
// ============================================================================
// 示例3: 完整数据集训练
// ============================================================================

function full_dataset_training() {
  /** 使用完整数据集进行GRPO训练 */
  let tool = RLTrainingTool();

  let config = { "action": "train", "algorithm": "grpo", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/grpo_full", "max_samples": null, "num_epochs": 3, "batch_size": 2, "learning_rate": 1e-5, "use_lora": true, "lora_r": 16, "lora_alpha": 32, };

  console.log("完整数据集GRPO训练:");
  console.log(`  模型: ${config['model_name']}`);
  console.log(`  样本数: 全部 (max_samples=null)`);
  console.log(`  训练轮数: ${config['num_epochs']}`);
  console.log(`  预计样本数: ~7500 (GSM8K训练集)`);

  // 实际训练时取消注释
  // result = tool.run(config)

  return config;


}
// ============================================================================
// 示例4: SFT + GRPO完整流程
// ============================================================================

function complete_sft_grpo_pipeline() {
  /** 完整的SFT + GRPO训练流程 步骤: 1. SFT训练 - 学习基本格式 2. GRPO训练 - 优化推理能力 */
  let tool = RLTrainingTool();

  // 步骤1: SFT训练
  console.log("步骤1: SFT训练");
  let sft_config = { "action": "train", "algorithm": "sft", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/pipeline_sft", "max_samples": 1000, "num_epochs": 3, "batch_size": 4, "use_lora": true, };

  console.log(`  模型: ${sft_config['model_name']}`);
  console.log(`  样本数: ${sft_config['max_samples']}`);

  // 实际训练时取消注释
  // sft_result = tool.run(sft_config)
  // print(f"✅ SFT训练完成: {sft_config['output_dir']}")

  // 步骤2: GRPO训练
  console.log("\n步骤2: GRPO训练");
  let grpo_config = { "action": "train", "algorithm": "grpo", "model_name": "./output/pipeline_sft", "output_dir": "./output/pipeline_grpo", "max_samples": 500, "num_epochs": 3, "batch_size": 2, "learning_rate": 1e-5, "use_lora": true, };

  console.log(`  基础模型: ${grpo_config['model_name']}`);
  console.log(`  样本数: ${grpo_config['max_samples']}`);

  // 实际训练时取消注释
  // grpo_result = tool.run(grpo_config)
  // print(f"✅ GRPO训练完成: {grpo_config['output_dir']}")

  console.log("\n💡 推荐使用GRPO模型进行推理");

  return sft_config, grpo_config;


}
// ============================================================================
// 示例5: 不同奖励函数的使用
// ============================================================================

function using_different_rewards() {
  /** GRPO默认使用准确性奖励函数 可以通过创建自定义奖励函数来改变行为 */
  console.log("GRPO奖励函数:");
  console.log("\n默认奖励函数: 准确性奖励");
  console.log("  - 答案正确: 1.0");
  console.log("  - 答案错误: 0.0");

  console.log("\n其他可用奖励函数:");
  console.log("  1. 长度惩罚奖励: 鼓励简洁答案");
  console.log("  2. 步骤奖励: 鼓励详细推理");
  console.log("  3. 自定义奖励: 根据需求定制");

  console.log("\n创建奖励函数示例:");
  let tool = RLTrainingTool();

  // 创建准确性奖励函数
  let accuracy_config = { "action": "create_reward", "reward_type": "accuracy" };
  console.log("\n1. 准确性奖励:");
  console.log(`   配置: ${accuracy_config}`);

  // 创建长度惩罚奖励函数
  let length_config = { "action": "create_reward", "reward_type": "length_penalty", "penalty_weight": 0.001 };
  console.log("\n2. 长度惩罚奖励:");
  console.log(`   配置: ${length_config}`);

  // 创建步骤奖励函数
  let step_config = { "action": "create_reward", "reward_type": "step", "step_bonus": 0.1 };
  console.log("\n3. 步骤奖励:");
  console.log(`   配置: ${step_config}`);

  return accuracy_config, length_config, step_config;


}
// ============================================================================
// 示例6: 实际训练示例
// ============================================================================

function practical_training_example() {
  /** 实际训练示例 - 可以直接运行 */
  let tool = RLTrainingTool();

  let config = { "action": "train", "algorithm": "grpo", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/grpo_practical", "max_samples": 50, "num_epochs": 1, "batch_size": 2, "learning_rate": 1e-5, "use_lora": true, "lora_r": 16, "lora_alpha": 32, };

  console.log("实际训练示例:");
  console.log(`  模型: ${config['model_name']}`);
  console.log(`  样本数: ${config['max_samples']}`);
  console.log(`  训练轮数: ${config['num_epochs']}`);
  console.log(`  输出目录: ${config['output_dir']}`);

  console.log("\n💡 提示: 取消下面的注释以开始训练");
  console.log("# result = tool.run(config)");
  console.log("# result_dict = json.loads(result)");
  console.log("# console.log(`✅ 训练完成! 模型保存在: ${result_dict[\"output_dir\"]}`)");

  // 实际训练时取消注释
  // result = tool.run(config)
  // result_dict = json.loads(result)
  // print(f"\n✅ 训练完成!")
  // print(f"📁 模型保存在: {result_dict['output_dir']}")

  return config;


}
// ============================================================================
// 主函数
// ============================================================================

// Entry point
  console.log("=".repeat(80));
  console.log("示例1: 最简单的GRPO训练");
  console.log("=".repeat(80));
  minimal_grpo_training();

  console.log("\n" + "=".repeat(80));
  console.log("示例2: 标准GRPO训练配置");
  console.log("=".repeat(80));
  standard_grpo_training();

  console.log("\n" + "=".repeat(80));
  console.log("示例3: 完整数据集训练");
  console.log("=".repeat(80));
  full_dataset_training();

  console.log("\n" + "=".repeat(80));
  console.log("示例4: SFT + GRPO完整流程");
  console.log("=".repeat(80));
  complete_sft_grpo_pipeline();

  console.log("\n" + "=".repeat(80));
  console.log("示例5: 不同奖励函数的使用");
  console.log("=".repeat(80));
  using_different_rewards();

  console.log("\n" + "=".repeat(80));
  console.log("示例6: 实际训练示例");
  console.log("=".repeat(80));
  practical_training_example();

