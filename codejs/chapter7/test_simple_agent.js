// test_simple_agent.py
import { load_dotenv } from 'dotenv';
import { HelloAgentsLLM, ToolRegistry } from 'hello_agents';
import { CalculatorTool } from 'hello_agents/tools';
import { MySimpleAgent } from 'my_simple_agent';

// 加载环境变量
load_dotenv();

// 创建LLM实例
let llm = HelloAgentsLLM();

// 测试1：基础对话Agent（无工具）
console.log("=== 测试1：基础对话 ===");
let basic_agent = MySimpleAgent({ name: "基础助手", llm: llm, system_prompt: "你是一个友好的AI助手，请用简洁明了的方式回答问题。" });

let response1 = basic_agent.run("你好，请介绍一下自己");
console.log(`基础对话响应: ${response1}\n`);

// 测试2：带工具的Agent
console.log("=== 测试2：工具增强对话 ===");
let tool_registry = ToolRegistry();
let calculator = CalculatorTool();
tool_registry.register_tool(calculator);

let enhanced_agent = MySimpleAgent({ name: "增强助手", llm: llm, system_prompt: "你是一个智能助手，可以使用工具来帮助用户。", tool_registry: tool_registry, enable_tool_calling: true });

let response2 = enhanced_agent.run("请帮我计算 15 * 8 + 32");
console.log(`工具增强响应: ${response2}\n`);

// 测试3：流式响应
console.log("=== 测试3：流式响应 ===");
console.log("流式响应: ", { end: "" });
for (const chunk of basic_agent.stream_run("请解释什么是人工智能")) {
  pass;  // 内容已在stream_run中实时打印

}
// 测试4：动态添加工具
console.log("\n=== 测试4：动态工具管理 ===");
console.log(`添加工具前: ${basic_agent.has_tools()}`);
basic_agent.add_tool(calculator);
console.log(`添加工具后: ${basic_agent.has_tools()}`);
console.log(`可用工具: ${basic_agent.list_tools()}`);

// 查看对话历史
console.log(`\n对话历史: ${len(basic_agent.get_history())} 条消息`);