/** 完整的Agentic RL训练流程(更新版) 从数据准备到模型部署的端到端示例 更新内容: 1. 修复了JSON解析问题 2. 添加了训练监控配置(wandb/tensorboard) 3. 支持详细日志输出 */

import sys from 'sys';
import os from 'os';

// 添加HelloAgents到路径
sys.path.unshift(path.join(path.dirname(__file__), "..", "HelloAgents"));

import { RLTrainingTool } from 'hello_agents/tools';
import json from 'json';
import { datetime } from 'datetime';

class AgenticRLPipeline {
  /** Agentic RL训练流水线 */

  constructor(config_path = "config.json") {
    /** 初始化训练流水线 Args: config_path: 配置文件路径 */
    this.rl_tool = RLTrainingTool();
    this.config = this.load_config(config_path);
    this.results = {};

  }
  load_config(config_path) {
    /** 加载配置文件 */
    // with open(config_path, 'r') as f
    {
      return json.load(f);

    }
  }
  log(message) {
    /** 记录日志 */
    let timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S");
    console.log(`[${timestamp}] ${message}`);

  }
  stage1_prepare_data() {
    /** 阶段1: 数据准备 */
    this.log("=".repeat(50));
    this.log("阶段1: 数据准备");
    this.log("=".repeat(50));

    // 加载并检查数据集
    let result = this.rl_tool.run({ "action": "load_dataset", "format": "sft", "max_samples": this.config["data"]["max_samples"], });

    // 解析JSON结果
    let dataset_info = json.loads(result);

    this.log(`✓ 数据集加载完成`);
    this.log(`  - 样本数: ${dataset_info['dataset_size']}`);
    this.log(`  - 格式: ${dataset_info['format']}`);
    this.log(`  - 数据列: ${dataset_info['sample_keys'].join(', ')}`);

    this.results["data"] = dataset_info;

    return dataset_info;

  }
  stage2_sft_training() {
    /** 阶段2: SFT训练 */
    this.log("\n" + "=".repeat(50));
    this.log("阶段2: SFT训练");
    this.log("=".repeat(50));

    let sft_config = this.config["sft"];

    let result = this.rl_tool.run({ "action": "train", "algorithm": "sft", "model_name": this.config["model"]["base_model"], "output_dir": sft_config["output_dir"], "max_samples": this.config["data"]["max_samples"], "num_epochs": sft_config["num_epochs"], "batch_size": sft_config["batch_size"], "use_lora": true, "use_wandb": this.(config["monitoring"] ?? {}).get("use_wandb", false), "use_tensorboard": this.(config["monitoring"] ?? {}).get("use_tensorboard", true), "wandb_project": this.(config["monitoring"] ?? {}).get("wandb_project", null), });

    // 解析JSON结果
    let result_data = json.loads(result);

    this.log(`✓ SFT训练完成`);
    this.log(`  - 模型路径: ${result_data['output_dir']}`);
    this.log(`  - 状态: ${result_data['status']}`);

    this.results["sft_training"] = result_data;

    return result_data["output_dir"];

  }
  stage3_sft_evaluation(model_path) {
    /** 阶段3: SFT评估 */
    this.log("\n" + "=".repeat(50));
    this.log("阶段3: SFT评估");
    this.log("=".repeat(50));

    let result = this.rl_tool.run({ "action": "evaluate", "model_path": model_path, "max_samples": this.config["eval"]["max_samples"], "use_lora": true, });
    let eval_data = json.loads(result);

    this.log(`✓ SFT评估完成`);
    this.log(`  - 准确率: ${eval_data['accuracy']}`);
    this.log(`  - 平均奖励: ${eval_data['average_reward']}`);

    this.results["sft_evaluation"] = eval_data;

    return eval_data;

  }
  stage4_grpo_training(sft_model_path) {
    /** 阶段4: GRPO训练 */
    this.log("\n" + "=".repeat(50));
    this.log("阶段4: GRPO训练");
    this.log("=".repeat(50));

    let grpo_config = this.config["grpo"];

    let result = this.rl_tool.run({ "action": "train", "algorithm": "grpo", "model_name": sft_model_path, "output_dir": grpo_config["output_dir"], "max_samples": this.config["data"]["max_samples"], "num_epochs": grpo_config["num_epochs"], "batch_size": grpo_config["batch_size"], "use_lora": true, "use_wandb": this.(config["monitoring"] ?? {}).get("use_wandb", false), "use_tensorboard": this.(config["monitoring"] ?? {}).get("use_tensorboard", true), "wandb_project": this.(config["monitoring"] ?? {}).get("wandb_project", null), });

    // 解析JSON结果
    let result_data = json.loads(result);

    this.log(`✓ GRPO训练完成`);
    this.log(`  - 模型路径: ${result_data['output_dir']}`);
    this.log(`  - 状态: ${result_data['status']}`);

    this.results["grpo_training"] = result_data;

    return result_data["output_dir"];

  }
  stage5_grpo_evaluation(model_path) {
    /** 阶段5: GRPO评估 */
    this.log("\n" + "=".repeat(50));
    this.log("阶段5: GRPO评估");
    this.log("=".repeat(50));

    let result = this.rl_tool.run({ "action": "evaluate", "model_path": model_path, "max_samples": this.config["eval"]["max_samples"], "use_lora": true, });
    let eval_data = json.loads(result);

    this.log(`✓ GRPO评估完成`);
    this.log(`  - 准确率: ${eval_data['accuracy']}`);
    this.log(`  - 平均奖励: ${eval_data['average_reward']}`);

    this.results["grpo_evaluation"] = eval_data;

    return eval_data;

  }
  stage6_save_results() {
    /** 阶段6: 保存结果 */
    this.log("\n" + "=".repeat(50));
    this.log("阶段6: 保存结果");
    this.log("=".repeat(50));

    // 保存训练结果
    let results_path = "training_results.json";
    // with open(results_path, 'w') as f
    {
      json.dump(this.results, f, { indent: 2 });

    }
    this.log(`✓ 结果已保存到: ${results_path}`);

  }
  run() {
    /** 运行完整流程 */
    try {
      // 阶段1: 数据准备
      this.stage1_prepare_data();

      // 阶段2: SFT训练
      let sft_model_path = this.stage2_sft_training();

      // 阶段3: SFT评估
      this.stage3_sft_evaluation(sft_model_path);

      // 阶段4: GRPO训练
      let grpo_model_path = this.stage4_grpo_training(sft_model_path);

      // 阶段5: GRPO评估
      this.stage5_grpo_evaluation(grpo_model_path);

      // 阶段6: 保存结果
      this.stage6_save_results();

      this.log("\n" + "=".repeat(50));
      this.log("✓ 训练流程完成!");
      this.log("=".repeat(50));

    } catch (e) {
      this.log(`\n✗ 训练失败: ${String(e)}`);
      throw e;

    }
  }
}
// 使用示例
// Entry point
  // 创建配置文件
  let config = { "model": { "base_model": "Qwen/Qwen3-0.6B" }, "data": { "max_samples": 100 }, "sft": { "output_dir": "./models/sft_model", "num_epochs": 2, "batch_size": 4, }, "grpo": { "output_dir": "./models/grpo_model", "num_epochs": 2, "batch_size": 2, }, "eval": { "max_samples": 20, "sft_accuracy_threshold": 0.40 }, "monitoring": { "use_wandb": false, "use_tensorboard": true, "wandb_project": "agentic-rl-pipeline" } };

  // 保存配置
  // with open("config.json", 'w') as f
  {
    json.dump(config, f, { indent: 2 });

  }
  // 运行训练流程
  let pipeline = AgenticRLPipeline("config.json");
  pipeline.run();

