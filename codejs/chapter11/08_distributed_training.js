/** 分布式训练示例 本脚本演示如何使用Accelerate进行分布式训练。 训练代码本身无需修改,只需通过accelerate launch启动即可。 使用方法: 1. 单GPU训练: python 07_distributed_training.py 2. 多GPU DDP训练: accelerate launch --config_file accelerate_configs/multi_gpu_ddp.yaml 07_distributed_training.py 3. DeepSpeed ZeRO-2训练: accelerate launch --config_file accelerate_configs/deepspeed_zero2.yaml 07_distributed_training.py 4. DeepSpeed ZeRO-3训练: accelerate launch --config_file accelerate_configs/deepspeed_zero3.yaml 07_distributed_training.py */

import sys from 'sys';
import os from 'os';

// 添加HelloAgents到路径
sys.path.unshift(path.join(path.dirname(__file__), "..", "HelloAgents"));

import { RLTrainingTool } from 'hello_agents/tools';
import json from 'json';

function main() {
  console.log("=".repeat(80));
  console.log("分布式训练示例");
  console.log("=".repeat(80));

  // 检测分布式环境
  let world_size = parseInt(os.(environ["WORLD_SIZE"] ?? 1, 10));
  let local_rank = parseInt(os.(environ["LOCAL_RANK"] ?? 0, 10));

  if (world_size > 1) {
    console.log(`\n🚀 分布式训练模式`);
    console.log(`   - 总进程数: ${world_size}`);
    console.log(`   - 当前进程: ${local_rank}`);
    console.log(`   - 分布式后端: ${os.(environ['ACCELERATE_DISTRIBUTED_TYPE'] ?? 'MULTI_GPU')}`);
  }
  } else {
    console.log(`\n💻 单GPU训练模式`);

  console.log("=".repeat(80));

  // 创建训练工具
  let rl_tool = RLTrainingTool();

  // 训练配置
  // 注意: batch_size是每个GPU的batch size
  // 总batch size = batch_size × num_gpus × gradient_accumulation_steps
  let config = { "action": "train", "algorithm": "grpo", "model_name": "Qwen/Qwen3-0.6B", "output_dir": "./models/grpo_distributed", "max_samples": 200, "num_epochs": 2, "batch_size": 2, "use_lora": true, "use_wandb": false, "use_tensorboard": true, };

  // 只在主进程打印配置
  if (local_rank == 0) {
    console.log("\n训练配置:");
    console.log(`  - 模型: ${config['model_name']}`);
    console.log(`  - 样本数: ${config['max_samples']}`);
    console.log(`  - Epoch数: ${config['num_epochs']}`);
    console.log(`  - 每GPU batch size: ${config['batch_size']}`);
    if (world_size > 1) {
      let total_batch = config['batch_size'] * world_size;
      console.log(`  - 总batch size: ${total_batch}`);
    }
    console.log("=".repeat(80));

  }
  // 开始训练
  // 训练代码完全不需要修改!
  // Accelerate会自动处理分布式训练的所有细节
  let result = rl_tool.run(config);

  // 只在主进程打印结果
  if (local_rank == 0) {
    let result_data = json.loads(result);
    console.log("\n" + "=".repeat(80));
    console.log("训练完成!");
    console.log("=".repeat(80));
    console.log(`状态: ${result_data['status']}`);
    console.log(`模型路径: ${result_data['output_dir']}`);
    console.log("=".repeat(80));

    // 打印性能提示
    if (world_size > 1) {
      console.log(`\n💡 性能提示:`);
      console.log(`   使用了 ${world_size} 个GPU进行训练`);
      console.log(`   理论加速比: ~${world_size * 0.85:.1f}x`);
      console.log(`   (实际加速比取决于通信开销和数据加载)`);

    }
  }
}
// Entry point
  main();

