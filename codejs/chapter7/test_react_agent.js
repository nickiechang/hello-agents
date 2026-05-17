// test_react_agent.py
import { load_dotenv } from 'dotenv';
import { HelloAgentsLLM, ToolRegistry } from 'hello_agents';
import { MyReActAgent } from 'my_react_agent';

// 加载环境变量
load_dotenv();

function test_react_agent() {
  /** 测试MyReActAgent的功能 */

  // 创建LLM实例
  let llm = HelloAgentsLLM();

  // 创建工具注册表
  let tool_registry = ToolRegistry();

  // 注册一些基础工具用于测试
  console.log("🔧 注册测试工具...");

  // 注册计算器工具
  try {
    import { calculate } from 'hello_agents';
    tool_registry.register_function("calculate", "执行数学计算，支持基本的四则运算", calculate);
    console.log("✅ 计算器工具注册成功");
  } catch (e) {
    console.log("⚠️ 计算器工具未找到，跳过注册");

  }
  // 注册搜索工具（如果可用）
  try {
    import { search } from 'hello_agents';
    tool_registry.register_function("search", "搜索互联网信息", search);
    console.log("✅ 搜索工具注册成功");
  } catch (e) {
    console.log("⚠️ 搜索工具未找到，跳过注册");

  }
  // 创建自定义ReActAgent
  let agent = MyReActAgent({ name: "我的推理行动助手", llm: llm, tool_registry: tool_registry, max_steps: 5 });

  console.log("\n" + "=".repeat(60));
  console.log("开始测试 MyReActAgent");
  console.log("=".repeat(60));

  // 测试1：数学计算问题
  console.log("\n📊 测试1：数学计算问题");
  let math_question = "请帮我计算：(25 + 15) * 3 - 8 的结果是多少？";

  try {
    let result1 = agent.run(math_question);
    console.log(`\n🎯 测试1结果: ${result1}`);
  } catch (e) {
    console.log(`❌ 测试1失败: ${e}`);

  }
  // 测试2：需要搜索的问题
  console.log("\n🔍 测试2：信息搜索问题");
  let search_question = "Python编程语言是什么时候发布的？请告诉我具体的年份。";

  try {
    let result2 = agent.run(search_question);
    console.log(`\n🎯 测试2结果: ${result2}`);
  } catch (e) {
    console.log(`❌ 测试2失败: ${e}`);

  }
  // 测试3：复合问题（需要多步推理）
  console.log("\n🧠 测试3：复合推理问题");
  let complex_question = "如果一个班级有30个学生，其中60%是女生，那么男生有多少人？请先计算女生人数，再计算男生人数。";

  try {
    let result3 = agent.run(complex_question);
    console.log(`\n🎯 测试3结果: ${result3}`);
  } catch (e) {
    console.log(`❌ 测试3失败: ${e}`);

  }
  // 查看对话历史
  console.log(`\n📝 对话历史记录: ${len(agent.get_history())} 条消息`);

  // 显示工具使用统计
  console.log(`\n🛠️ 可用工具数量: ${tool_registry._tools.length}`);
  console.log("已注册的工具:");
  for (const tool_name of tool_registry.Object.keys(_tools)) {
    console.log(`  - ${tool_name}`);

  }
  console.log("\n🎉 测试完成！");

}
function test_custom_prompt() {
  /** 测试自定义提示词的ReActAgent */

  console.log("\n" + "=".repeat(60));
  console.log("测试自定义提示词的 MyReActAgent");
  console.log("=".repeat(60));

  // 创建LLM和工具注册表
  let llm = HelloAgentsLLM();
  let tool_registry = ToolRegistry();

  // 注册计算器工具
  try {
    import { calculate } from 'hello_agents';
    tool_registry.register_function("calculate", calculate, "数学计算工具");
  } catch (e) {
    // pass

  }
  // 自定义提示词（更简洁的版本）
  let custom_prompt = `你是一个数学专家AI助手。 可用工具：{tools} 请按以下格式回应： Thought: [你的思考] Action: [tool_name[input] 或 Finish[答案]] 问题：{question} 历史：{history} 开始：`;

  // 创建使用自定义提示词的Agent
  let custom_agent = MyReActAgent({ name: "数学专家助手", llm: llm, tool_registry: tool_registry, max_steps: 3, custom_prompt: custom_prompt });

  // 测试数学问题
  let math_question = "计算 15 × 8 + 32 ÷ 4 的结果";

  try {
    let result = custom_agent.run(math_question);
    console.log(`\n🎯 自定义提示词测试结果: ${result}`);
  } catch (e) {
    console.log(`❌ 自定义提示词测试失败: ${e}`);

  }
}
// Entry point
  // 运行基础测试
  test_react_agent();

  // 运行自定义提示词测试
  test_custom_prompt();

  console.log("\n✨ 所有测试完成！");
