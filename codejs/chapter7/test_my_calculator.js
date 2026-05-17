// test_my_calculator.py
import { load_dotenv } from 'dotenv';
import { create_calculator_registry } from 'my_calculator_tool';

// 加载环境变量
load_dotenv();

function test_calculator_tool() {
  /** 测试自定义计算器工具 */

  // 创建包含计算器的注册表
  let registry = create_calculator_registry();

  console.log("🧪 测试自定义计算器工具\n");

  // 简单测试用例
  let test_cases = [ "2 + 3", "10 - 4", "5 * 6", "15 / 3", "sqrt(16)", ];

  for (const i, expression of /* enumerate(*/test_cases, 1)) {
    console.log(`测试 ${i}: ${expression}`);
    let result = registry.execute_tool("my_calculator", expression);
    console.log(`结果: ${result}\n`);

  }
}
function test_with_simple_agent() {
  /** 测试与SimpleAgent的集成 */
  import { HelloAgentsLLM } from 'hello_agents';

  // 创建LLM客户端
  let llm = HelloAgentsLLM();

  // 创建包含计算器的注册表
  let registry = create_calculator_registry();

  console.log("🤖 与SimpleAgent集成测试:");

  // 模拟SimpleAgent使用工具的场景
  let user_question = "请帮我计算 sqrt(16) + 2 * 3";

  console.log(`用户问题: ${user_question}`);

  // 使用工具计算
  let calc_result = registry.execute_tool("my_calculator", "sqrt(16) + 2 * 3");
  console.log(`计算结果: ${calc_result}`);

  // 构建最终回答
  let final_messages = [ {"role": "user", "content": `计算结果是 ${calc_result}，请用自然语言回答用户的问题：${user_question}`} ];

  console.log("\n🎯 SimpleAgent的回答:");
  let response = llm.think(final_messages);
  for (const chunk of response) {
    console.log(chunk, { end: "", flush: true });
  }
  console.log("\n");

}
// Entry point
  test_calculator_tool();
  test_with_simple_agent();