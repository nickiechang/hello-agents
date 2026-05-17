/** 示例1: 数据集加载和格式化 演示如何使用RLTrainingTool加载和查看GSM8K数据集 */

import sys from 'sys';
import { Path } from 'pathlib';
import json from 'json';

// 添加项目路径
let project_root = Path(__file__).parent.parent / "HelloAgents";
sys.path.unshift(String(project_root));

import { RLTrainingTool } from 'hello_agents/tools';


// ============================================================================
// 示例1: 加载SFT格式数据集
// ============================================================================

function load_sft_dataset() {
  /** 使用RLTrainingTool加载SFT格式的GSM8K数据集 SFT数据格式: { "prompt": "Question: ...\n\nLet's solve this step by step:\n", "completion": "Step 1: ...\nFinal Answer: 42", "text": "Question: ...\n\nLet's solve this step by step:\nStep 1: ...\nFinal Answer: 42" } */
  let tool = RLTrainingTool();

  let config = { "action": "load_dataset", "format": "sft", "split": "train", "max_samples": 5 };

  console.log("加载SFT格式数据集...");
  let result = tool.run(config);
  let result_dict = json.loads(result);

  console.log(`✅ 数据集大小: ${result_dict['dataset_size']}`);
  console.log(`📋 数据集列: ${result_dict['sample_keys']}`);
  console.log(`\n💡 提示: 数据集已加载, 可以用于训练`);
  console.log(`   使用 action='train' 开始训练`);

  return result_dict;


}
// ============================================================================
// 示例2: 加载RL格式数据集
// ============================================================================

function load_rl_dataset() {
  /** 使用RLTrainingTool加载RL格式的GSM8K数据集 RL数据格式: { "prompt": "<|im_start|>user\nQuestion: ...\n<|im_end|>\n<|im_start|>assistant\n", "ground_truth": "42", "question": "...", "full_answer": "..." } */
  let tool = RLTrainingTool();

  let config = { "action": "load_dataset", "format": "rl", "split": "train", "max_samples": 5, "model_name": "Qwen/Qwen3-0.6B" };

  console.log("加载RL格式数据集...");
  let result = tool.run(config);
  let result_dict = json.loads(result);

  console.log(`✅ 数据集大小: ${result_dict['dataset_size']}`);
  console.log(`📋 数据集列: ${result_dict['sample_keys']}`);
  console.log(`\n💡 提示: RL数据集已加载, 包含prompt和ground_truth`);
  console.log(`   可用于GRPO训练`);

  return result_dict;


}
// ============================================================================
// 示例3: 加载不同split的数据集
// ============================================================================

function load_different_splits() {
  /** 加载训练集和测试集 */
  let tool = RLTrainingTool();

  // 加载训练集
  let train_config = { "action": "load_dataset", "format": "sft", "split": "train", "max_samples": 100 };

  console.log("加载训练集...");
  let train_result = tool.run(train_config);
  let train_data = json.loads(train_result);
  console.log(`✅ 训练集: ${train_data['dataset_size']} 样本`);

  // 加载测试集
  let test_config = { "action": "load_dataset", "format": "sft", "split": "test", "max_samples": 50 };

  console.log("\n加载测试集...");
  let test_result = tool.run(test_config);
  let test_data = json.loads(test_result);
  console.log(`✅ 测试集: ${test_data['dataset_size']} 样本`);

  return train_data, test_data;


}
// ============================================================================
// 示例4: 加载完整数据集
// ============================================================================

function load_full_dataset() {
  /** 加载完整数据集 (max_samples=None) GSM8K数据集: - 训练集: ~7500 样本 - 测试集: ~1300 样本 */
  let tool = RLTrainingTool();

  let config = { "action": "load_dataset", "format": "sft", "split": "train", "max_samples": null };

  console.log("加载完整训练集...");
  console.log("⚠️  这可能需要一些时间...");

  // 实际加载时取消注释
  // result = tool.run(config)
  // result_dict = json.loads(result)
  // print(f"✅ 完整训练集: {result_dict['dataset_size']} 样本")

  console.log("💡 提示: 设置 max_samples=null 可以加载全部数据");
  console.log("   GSM8K训练集约有 7500 个样本");

  return config;


}
// ============================================================================
// 示例5: 对比SFT和RL格式
// ============================================================================

function compare_sft_rl_formats() {
  /** 对比SFT和RL数据格式的区别 */
  let tool = RLTrainingTool();

  console.log("=".repeat(80));
  console.log("SFT vs RL 数据格式对比");
  console.log("=".repeat(80));

  // SFT格式
  let sft_config = { "action": "load_dataset", "format": "sft", "split": "train", "max_samples": 1 };

  console.log("\n1. SFT格式:");
  let sft_result = tool.run(sft_config);
  let sft_data = json.loads(sft_result);
  console.log(`   列: ${sft_data['sample_keys']}`);
  console.log(`   用途: 监督微调 (Supervised Fine-Tuning)`);
  console.log(`   特点: 包含完整的prompt和completion`);

  // RL格式
  let rl_config = { "action": "load_dataset", "format": "rl", "split": "train", "max_samples": 1, "model_name": "Qwen/Qwen3-0.6B" };

  console.log("\n2. RL格式:");
  let rl_result = tool.run(rl_config);
  let rl_data = json.loads(rl_result);
  console.log(`   列: ${rl_data['sample_keys']}`);
  console.log(`   用途: 强化学习训练 (Reinforcement Learning)`);
  console.log(`   特点: 包含prompt和ground_truth, 用于奖励计算`);

  console.log("\n主要区别:");
  console.log("  - SFT: 直接学习正确答案");
  console.log("  - RL: 通过奖励信号学习,更灵活");

  return sft_data, rl_data;


}
// ============================================================================
// 示例6: 数据集统计信息
// ============================================================================

function dataset_statistics() {
  /** 查看数据集的统计信息 */
  let tool = RLTrainingTool();

  let config = { "action": "load_dataset", "format": "sft", "split": "train", "max_samples": 100 };

  console.log("加载数据集...");
  let result = tool.run(config);
  let result_dict = json.loads(result);

  console.log("\n数据集统计:");
  console.log(`  总样本数: ${result_dict['dataset_size']}`);
  console.log(`  数据列: ${result_dict['sample_keys'].join(', ')}`);
  console.log(`  数据集: GSM8K(Grade School Math 8K)`);
  console.log(`  任务类型: 数学推理`);

  console.log(`\n💡 提示: 数据集包含以下字段:`);
  for (const key of result_dict['sample_keys']) {
    console.log(`  - ${key}`);

  }
  return result_dict;


}
// ============================================================================
// 主函数
// ============================================================================

// Entry point
  console.log("=".repeat(80));
  console.log("示例1: 加载SFT格式数据集");
  console.log("=".repeat(80));
  load_sft_dataset();

  console.log("\n" + "=".repeat(80));
  console.log("示例2: 加载RL格式数据集");
  console.log("=".repeat(80));
  load_rl_dataset();

  console.log("\n" + "=".repeat(80));
  console.log("示例3: 加载不同split的数据集");
  console.log("=".repeat(80));
  load_different_splits();

  console.log("\n" + "=".repeat(80));
  console.log("示例4: 加载完整数据集");
  console.log("=".repeat(80));
  load_full_dataset();

  console.log("\n" + "=".repeat(80));
  console.log("示例5: 对比SFT和RL格式");
  console.log("=".repeat(80));
  compare_sft_rl_formats();

  console.log("\n" + "=".repeat(80));
  console.log("示例6: 数据集统计信息");
  console.log("=".repeat(80));
  dataset_statistics();

