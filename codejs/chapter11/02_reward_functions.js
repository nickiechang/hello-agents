/** 示例2: 奖励函数设计和使用 演示如何使用RLTrainingTool创建和测试奖励函数 */

import sys from 'sys';
import { Path } from 'pathlib';
import json from 'json';

// 添加项目路径
let project_root = Path(__file__).parent.parent / "HelloAgents";
sys.path.unshift(String(project_root));

import { RLTrainingTool } from 'hello_agents/tools';


// ============================================================================
// 示例1: 创建准确性奖励函数
// ============================================================================

function create_accuracy_reward() {
  /** 创建准确性奖励函数 奖励规则: - 答案正确: 1.0 - 答案错误: 0.0 */
  let tool = RLTrainingTool();

  let config = { "action": "create_reward", "reward_type": "accuracy" };

  console.log("创建准确性奖励函数...");
  let result = tool.run(config);
  let result_dict = json.loads(result);

  console.log(`✅ 奖励函数类型: ${result_dict['reward_type']}`);
  console.log(`📋 描述: ${result_dict['description']}`);

  return result_dict;


}
// ============================================================================
// 示例2: 创建长度惩罚奖励函数
// ============================================================================

function create_length_penalty_reward() {
  /** 创建长度惩罚奖励函数 奖励规则: - 基础奖励 (准确性) - 减去长度惩罚 (鼓励简洁) */
  let tool = RLTrainingTool();

  let config = { "action": "create_reward", "reward_type": "length_penalty", "penalty_weight": 0.001, "max_length": 512 };

  console.log("创建长度惩罚奖励函数...");
  let result = tool.run(config);
  let result_dict = json.loads(result);

  console.log(`✅ 奖励函数类型: ${result_dict['reward_type']}`);
  console.log(`📋 惩罚权重: ${(result_dict['penalty_weight'] ?? 0.001)}`);
  console.log(`📋 最大长度: ${(result_dict['max_length'] ?? 512)}`);

  return result_dict;


}
// ============================================================================
// 示例3: 创建步骤奖励函数
// ============================================================================

function create_step_reward() {
  /** 创建步骤奖励函数 奖励规则: - 基础奖励 (准确性) - 加上步骤奖励 (鼓励详细推理) */
  let tool = RLTrainingTool();

  let config = { "action": "create_reward", "reward_type": "step", "step_bonus": 0.1, "max_steps": 10 };

  console.log("创建步骤奖励函数...");
  let result = tool.run(config);
  let result_dict = json.loads(result);

  console.log(`✅ 奖励函数类型: ${result_dict['reward_type']}`);
  console.log(`📋 步骤奖励: ${(result_dict['step_bonus'] ?? 0.1)}`);
  console.log(`📋 最大步骤: ${(result_dict['max_steps'] ?? 10)}`);

  return result_dict;


}
// ============================================================================
// 示例4: 测试奖励函数
// ============================================================================

function test_reward_function() {
  /** 测试奖励函数的计算 使用MathRewardFunction直接测试 */
  import { MathRewardFunction } from 'hello_agents/rl';

  let reward_fn = MathRewardFunction({ tolerance: 1e-4 });

  // 测试样本
  let test_cases = [ { "completion": "Let me calculate: 2+2=4. Final Answer: 4", "ground_truth": "4", "expected": 1.0 }, { "completion": "I think 2+2=5. Final Answer: 5", "ground_truth": "4", "expected": 0.0 }, { "completion": "The answer === 4", "ground_truth": "4", "expected": 1.0 }, { "completion": "2+2 equals four. "ground_truth": "4", "expected": 1.0 } ];

  console.log("测试奖励函数:");
  console.log("-".repeat(80));

  for (const i, case of /* enumerate(*/test_cases, 1)) {
    // 计算奖励
    let rewards = reward_fn({ completions: [case["completion"]], ground_truth: [case["ground_truth"]] });
    let reward = rewards[0];

    console.log(`\n测试 ${i}:`);
    console.log(`  生成: ${case['completion'][:50]}...`);
    console.log(`  真值: ${case['ground_truth']}`);
    console.log(`  奖励: ${reward:.2f} (期望: ${case['expected']:.2f})`);
    console.log(`  ${'✅ 正确' if Math.Math.abs(reward - case['expected']) < 0.01 else '❌ 错误'}`);

  }
  return test_cases;


}
// ============================================================================
// 示例5: 答案提取测试
// ============================================================================

function test_answer_extraction() {
  /** 测试答案提取功能 */
  import { MathRewardFunction } from 'hello_agents/rl';

  let reward_fn = MathRewardFunction();

  let test_texts = [ "Final Answer: 42", "The answer === 3.14", " "So the result === 2.5", "Let me think... the answer should be 7", "42" ];

  console.log("答案提取测试:");
  console.log("-".repeat(80));

  for (const text of test_texts) {
    let answer = reward_fn.extract_answer(text);
    console.log(`\n文本: ${text}`);
    console.log(`提取: ${answer if answer else '(未找到)'}`);

  }
  return test_texts;


}
// ============================================================================
// 示例6: 答案比较测试
// ============================================================================

function test_answer_comparison() {
  /** 测试答案比较功能 */
  import { MathRewardFunction } from 'hello_agents/rl';

  let reward_fn = MathRewardFunction({ tolerance: 0.01 });

  let test_pairs = [ ("42", "42", true), ("3.14", "3.14159", false), ("3.14", "3.141", true), ("100", "100.0", true), ("2.5", "3.0", false), ("7", "7.00", true) ];

  console.log("答案比较测试:");
  console.log("-".repeat(80));

  for (const pred, truth, expected of test_pairs) {
    let is_correct = reward_fn.compare_answers(pred, truth);
    console.log(`\n预测: ${pred}, 真值: ${truth}`);
    console.log(`结果: ${'正确' if is_correct else '错误'} (期望: ${'正确' if expected else '错误'})`);
    console.log(`${'✅ 通过' if is_correct == expected else '❌ 失败'}`);

  }
  return test_pairs;


}
// ============================================================================
// 示例7: 不同奖励函数的对比
// ============================================================================

function compare_reward_functions() {
  /** 对比不同奖励函数的效果 */
  import { ( create_accuracy_reward, create_length_penalty_reward, create_step_reward ) } from 'hello_agents/rl';

  // 创建不同的奖励函数
  let accuracy_fn = create_accuracy_reward();
  let base_fn = create_accuracy_reward();  // 基础奖励函数
  let length_fn = create_length_penalty_reward(base_fn, { penalty_weight: 0.001 });
  let step_fn = create_step_reward(base_fn, { step_bonus: 0.1 });

  // 测试样本
  let test_cases = [ { "completion": "4", "ground_truth": "4", "desc": "简洁正确答案" }, { "completion": "Step 1: 2+2=4\nFinal Answer: 4", "ground_truth": "4", "desc": "带步骤的正确答案" }, { "completion": "Let me think... ".repeat(20) + "Final Answer: 4", "ground_truth": "4", "desc": "冗长的正确答案" } ];

  console.log("奖励函数对比:");
  console.log("=".repeat(80));

  for (const i, case of /* enumerate(*/test_cases, 1)) {
    console.log(`\n测试 ${i}: ${case['desc']}`);
    console.log(`长度: ${len(case['completion'])} 字符`);

    // 计算不同奖励
    let acc_reward = accuracy_fn([case["completion"]], { ground_truth: [case["ground_truth"]] })[0];
    let len_reward = length_fn([case["completion"]], { ground_truth: [case["ground_truth"]] })[0];
    let step_reward = step_fn([case["completion"]], { ground_truth: [case["ground_truth"]] })[0];

    console.log(`  准确性奖励: ${acc_reward:.4f}`);
    console.log(`  长度惩罚奖励: ${len_reward:.4f}`);
    console.log(`  步骤奖励: ${step_reward:.4f}`);

  }
  console.log("\n结论:");
  console.log("  - 准确性奖励: 只关注答案正确性");
  console.log("  - 长度惩罚: 鼓励简洁答案");
  console.log("  - 步骤奖励: 鼓励详细推理");

  return test_cases;


}
// ============================================================================
// 主函数
// ============================================================================

// Entry point
  console.log("=".repeat(80));
  console.log("示例1: 创建准确性奖励函数");
  console.log("=".repeat(80));
  create_accuracy_reward();

  console.log("\n" + "=".repeat(80));
  console.log("示例2: 创建长度惩罚奖励函数");
  console.log("=".repeat(80));
  create_length_penalty_reward();

  console.log("\n" + "=".repeat(80));
  console.log("示例3: 创建步骤奖励函数");
  console.log("=".repeat(80));
  create_step_reward();

  console.log("\n" + "=".repeat(80));
  console.log("示例4: 测试奖励函数");
  console.log("=".repeat(80));
  test_reward_function();

  console.log("\n" + "=".repeat(80));
  console.log("示例5: 答案提取测试");
  console.log("=".repeat(80));
  test_answer_extraction();

  console.log("\n" + "=".repeat(80));
  console.log("示例6: 答案比较测试");
  console.log("=".repeat(80));
  test_answer_comparison();

  console.log("\n" + "=".repeat(80));
  console.log("示例7: 不同奖励函数的对比");
  console.log("=".repeat(80));
  compare_reward_functions();

