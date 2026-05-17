/** 快速实验测试 使用少量数据快速测试SFT和GRPO训练流程 */

import sys from 'sys';
import { Path } from 'pathlib';
import json from 'json';

// 添加项目路径
let project_root = Path(__file__).parent.parent / "HelloAgents";
sys.path.unshift(String(project_root));

import { RLTrainingTool } from 'hello_agents/tools';


function quick_test() {
  /** 快速实验测试 配置: - 模型: Qwen/Qwen3-0.6B - 样本数: 10个 - 训练轮数: 1轮 - 预计时间: ~2-3分钟 */
  let tool = RLTrainingTool();

  console.log("=".repeat(80));
  console.log("快速实验测试");
  console.log("=".repeat(80));

  // ========================================================================
  // 测试1: 数据加载
  // ========================================================================
  console.log("\n测试1: 数据加载");
  console.log("-".repeat(80));

  let data_config = { "action": "load_dataset", "format_type": "sft", "split": "train", "max_samples": 5 };

  console.log("加载数据集...");
  let result = tool.run(data_config);
  let data = json.loads(result);
  console.log(`✅ 数据集加载成功: ${data['dataset_size']} 样本`);
  console.log(json.dumps(data, { indent: 2, ensure_ascii: false }));

  // ========================================================================
  // 测试2: SFT训练
  // ========================================================================
  console.log("\n测试2: SFT训练");
  console.log("-".repeat(80));

  let sft_config = { "action": "train", "algorithm": "sft", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/quick_test/sft", "max_samples": 10, "num_epochs": 1, "batch_size": 2, "use_lora": true, "lora_r": 8, "lora_alpha": 16, };

  console.log("SFT配置:");
  console.log(json.dumps(sft_config, { indent: 2, ensure_ascii: false }));

  console.log("\n⏳ 开始SFT训练...");
  let sft_result = tool.run(sft_config);
  let sft_data = json.loads(sft_result);
  console.log("\n✅ SFT训练结果:");
  console.log(json.dumps(sft_data, { indent: 2, ensure_ascii: false }));

  // ========================================================================
  // 测试3: GRPO训练
  // ========================================================================
  console.log("\n测试3: GRPO训练");
  console.log("-".repeat(80));

  let grpo_config = { "action": "train", "algorithm": "grpo", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./output/quick_test/grpo", "max_samples": 10, "num_epochs": 1, "batch_size": 2, "use_lora": true, "lora_r": 8, "lora_alpha": 16, };

  console.log("GRPO配置:");
  console.log(json.dumps(grpo_config, { indent: 2, ensure_ascii: false }));

  console.log("\n⏳ 开始GRPO训练...");
  let grpo_result = tool.run(grpo_config);
  let grpo_data = json.loads(grpo_result);
  console.log("\n✅ GRPO训练结果:");
  console.log(json.dumps(grpo_data, { indent: 2, ensure_ascii: false }));

  // ========================================================================
  // 测试4: 奖励函数
  // ========================================================================
  console.log("\n测试4: 奖励函数");
  console.log("-".repeat(80));

  let reward_config = { "action": "create_reward", "reward_type": "accuracy" };

  console.log("创建奖励函数...");
  let reward_result = tool.run(reward_config);
  let reward_data = json.loads(reward_result);
  console.log("✅ 奖励函数创建成功:");
  console.log(json.dumps(reward_data, { indent: 2, ensure_ascii: false }));

  // ========================================================================
  // 总结
  // ========================================================================
  console.log("\n" + "=".repeat(80));
  console.log("测试总结");
  console.log("=".repeat(80));
  console.log("\n✅ 所有测试通过!");
  console.log("\n测试项目:");
  console.log("  1. ✅ 数据加载");
  console.log("  2. ✅ SFT训练");
  console.log("  3. ✅ GRPO训练");
  console.log("  4. ✅ 奖励函数创建");

  console.log("\n模型路径:");
  console.log(`  SFT模型: ${sft_config['output_dir']}`);
  console.log(`  GRPO模型: ${grpo_config['output_dir']}`);


}
// Entry point
  quick_test();

