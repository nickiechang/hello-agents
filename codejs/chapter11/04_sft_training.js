/** 示例4: SFT训练完整流程 演示如何使用RLTrainingTool进行SFT监督微调 */

import sys from 'sys';
import { Path } from 'pathlib';
import json from 'json';

// 添加项目路径
let project_root = Path(__file__).parent.parent / "HelloAgents";
sys.path.unshift(String(project_root));

import { RLTrainingTool } from 'hello_agents/tools';


// ============================================================================
// 示例1: 最简单的SFT训练
// ============================================================================

function minimal_sft_training() {
  /** 最简单的SFT训练示例 只需要调用RLTrainingTool即可 */
  let tool = RLTrainingTool();

  let config = { "action": "train", "algorithm": "sft", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/sft_minimal", "max_samples": 10, "num_epochs": 1, };

  console.log("最简单的SFT训练:");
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
// 示例2: 标准SFT训练配置
// ============================================================================

function standard_sft_training() {
  /** 标准的SFT训练配置 包含: - LoRA参数高效微调 - 合理的训练参数 - 使用部分数据集 */
  let tool = RLTrainingTool();

  let config = { "action": "train", "algorithm": "sft", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/sft_standard", "max_samples": 1000, "num_epochs": 3, "batch_size": 4, "learning_rate": 5e-5, "use_lora": true, "lora_r": 16, "lora_alpha": 32, };

  console.log("标准SFT训练配置:");
  console.log(`  模型: ${config['model_name']}`);
  console.log(`  样本数: ${config['max_samples']}`);
  console.log(`  训练轮数: ${config['num_epochs']}`);
  console.log(`  batch_size: ${config['batch_size']}`);
  console.log(`  learning_rate: ${config['learning_rate']}`);
  console.log(`  LoRA秩: ${config['lora_r']}`);

  // 实际训练时取消注释
  // result = tool.run(config)
  // result_dict = json.loads(result)
  // print(f"\n✅ 训练完成!")
  // print(f"📁 模型保存在: {result_dict['output_dir']}")

  return config;


}
// ============================================================================
// 示例3: 完整数据集训练
// ============================================================================

function full_dataset_training() {
  /** 使用完整数据集进行训练 max_samples=None 表示使用全部数据 */
  let tool = RLTrainingTool();

  let config = { "action": "train", "algorithm": "sft", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/sft_full", "max_samples": null, "num_epochs": 3, "batch_size": 4, "learning_rate": 5e-5, "use_lora": true, "lora_r": 16, "lora_alpha": 32, };

  console.log("完整数据集训练:");
  console.log(`  模型: ${config['model_name']}`);
  console.log(`  样本数: 全部 (max_samples=null)`);
  console.log(`  训练轮数: ${config['num_epochs']}`);
  console.log(`  预计样本数: ~7500 (GSM8K训练集)`);

  // 实际训练时取消注释
  // result = tool.run(config)
  // result_dict = json.loads(result)
  // print(f"\n✅ 训练完成!")

  return config;


}
// ============================================================================
// 示例4: 不同学习率的对比
// ============================================================================

function compare_learning_rates() {
  /** 对比不同学习率的训练效果 常用学习率: - 1e-5: 保守,适合微调已经很好的模型 - 5e-5: 推荐,平衡学习速度和稳定性 - 1e-4: 激进,适合快速实验 */
  let learning_rates = { "保守 (1e-5)": 1e-5, "推荐 (5e-5)": 5e-5, "激进 (1e-4)": 1e-4, };

  console.log("不同学习率的对比:");
  for (const name, lr of Object.entries(learning_rates)) {
    console.log(`\n${name}:`);
    console.log(`  learning_rate: ${lr}`);
    console.log(`  适用场景: `, { end: "" });
    if (lr == 1e-5) {
      console.log("模型已经很好,只需微调");
    } else if (lr == 5e-5) {
      console.log("标准训练,推荐使用");
    }
    } else {
      console.log("快速实验(可能不稳定)");

  }
  // 训练示例
  console.log("\n训练示例(推荐学习率):");
  let tool = RLTrainingTool();
  let config = { "action": "train", "algorithm": "sft", "model_name": "Qwen/Qwen3-0.6B", "max_samples": 1000, "num_epochs": 3, "learning_rate": 5e-5, "use_lora": true, };
  console.log(`  learning_rate: ${config['learning_rate']}`);

  // result = tool.run(config)

  return learning_rates;


}
// ============================================================================
// 示例5: 显存优化配置
// ============================================================================

function memory_optimized_training() {
  /** 显存优化配置 适用于显存受限的情况: - 使用LoRA - 减小batch size - 使用较小的LoRA秩 */
  let tool = RLTrainingTool();

  let config = { "action": "train", "algorithm": "sft", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/sft_memory_opt", "max_samples": 1000, "num_epochs": 3, "batch_size": 1, "learning_rate": 5e-5, "use_lora": true, "lora_r": 8, "lora_alpha": 16, };

  console.log("显存优化配置:");
  console.log(`  batch_size: ${config['batch_size']} (最小)`);
  console.log(`  lora_r: ${config['lora_r']} (较小)`);
  console.log(`  use_lora: ${config['use_lora']}`);
  console.log(`  预计显存占用: ~3-4GB`);

  // 实际训练时取消注释
  // result = tool.run(config)

  return config;


}
// ============================================================================
// 示例6: 实际训练示例
// ============================================================================

function practical_training_example() {
  /** 实际训练示例 - 可以直接运行 */
  let tool = RLTrainingTool();

  let config = { "action": "train", "algorithm": "sft", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/sft_practical", "max_samples": 100, "num_epochs": 1, "batch_size": 4, "learning_rate": 5e-5, "use_lora": true, "lora_r": 16, "lora_alpha": 32, };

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
  console.log("示例1: 最简单的SFT训练");
  console.log("=".repeat(80));
  minimal_sft_training();

  console.log("\n" + "=".repeat(80));
  console.log("示例2: 标准SFT训练配置");
  console.log("=".repeat(80));
  standard_sft_training();

  console.log("\n" + "=".repeat(80));
  console.log("示例3: 完整数据集训练");
  console.log("=".repeat(80));
  full_dataset_training();

  console.log("\n" + "=".repeat(80));
  console.log("示例4: 不同学习率的对比");
  console.log("=".repeat(80));
  compare_learning_rates();

  console.log("\n" + "=".repeat(80));
  console.log("示例5: 显存优化配置");
  console.log("=".repeat(80));
  memory_optimized_training();

  console.log("\n" + "=".repeat(80));
  console.log("示例6: 实际训练示例");
  console.log("=".repeat(80));
  practical_training_example();

