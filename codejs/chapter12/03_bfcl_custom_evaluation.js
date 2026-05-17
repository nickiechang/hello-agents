/** 第十二章示例3：BFCL自定义评估 对应文档：12.2.5 在HelloAgents中实现BFCL评估 - 方式3 这个示例展示如何使用底层组件进行自定义评估流程。 适合需要自定义评估流程的场景。 */

import { SimpleAgent, HelloAgentsLLM } from 'hello_agents';
import { BFCLDataset, BFCLEvaluator } from 'hello_agents/evaluation';

// 1. 创建智能体
let llm = HelloAgentsLLM();
let agent = SimpleAgent({ name: "TestAgent", llm: llm });

// 2. 加载数据集
let dataset = BFCLDataset({ bfcl_data_dir: "./temp_gorilla/berkeley-function-call-leaderboard/bfcl_eval/data", category: "simple_python" });
let data = dataset.load();

console.log(`✅ 加载了 ${data.length} 个测试样本`);

// 3. 创建评估器
let evaluator = BFCLEvaluator({ dataset: dataset, category: "simple_python" });

// 4. 运行评估
let results = evaluator.evaluate({ agent: agent, max_samples: 5 });

// 5. 查看详细结果
console.log(`\n评估结果:`);
console.log(`总样本数: ${results['total_samples']}`);
console.log(`正确样本数: ${results['correct_samples']}`);
console.log(`准确率: ${results['overall_accuracy']:.2%}`);

// 6. 查看每个样本的详细结果
console.log(`\n详细结果:`);
for (const detail of results['detailed_results']) {
  console.log(`样本 ${detail['sample_id']}:`);
  console.log(`  问题: ${detail['question'][:50]}...`);
  console.log(`  预测: ${detail['predicted']}`);
  console.log(`  正确答案: ${detail['expected']}`);
  console.log(`  结果: ${'✅ 正确' if detail['success'] else '❌ 错误'}`);
  console.log();

}
// 7. 导出结果
evaluator.export_results(results, { output_file: "./evaluation_results/bfcl_custom_result.json" });

console.log("✅ 结果已导出到 ./evaluation_results/bfcl_custom_result.json");

