/** 在 Agent 中使用天气 MCP 服务器 */

import os from 'os';
import { load_dotenv } from 'dotenv';
import { SimpleAgent, HelloAgentsLLM } from 'hello_agents';
import { MCPTool } from 'hello_agents/tools';

load_dotenv();


function create_weather_assistant() {
  /** 创建天气助手 */
  let llm = HelloAgentsLLM();

  let assistant = SimpleAgent({ name: "天气助手", llm: llm, system_prompt: `你是天气助手，可以查询城市天气。 使用 get_weather 工具查询天气，支持中文城市名。 ` });

  // 添加天气 MCP 工具
  let server_script = path.join(path.dirname(__file__), "14_weather_mcp_server.py");
  let weather_tool = MCPTool({ server_command: ["python", server_script] });
  assistant.add_tool(weather_tool);

  return assistant;


}
function demo() {
  /** 演示 */
  let assistant = create_weather_assistant();

  console.log("\n查询北京天气：");
  let response = assistant.run("北京今天天气怎么样？");
  console.log(`回答: ${response}\n`);


}
function interactive() {
  /** 交互模式 */
  let assistant = create_weather_assistant();

  while (true) {
    let user_input = input("\n你: ").trim();
    if (user_input.toLowerCase() in ['quit', 'exit']) {
      break;
    }
    let response = assistant.run(user_input);
    console.log(`助手: ${response}`);


  }
}
// Entry point
  import sys from 'sys';
  if (sys.argv.length > 1 && sys.argv[1] == "demo") {
    demo();
  }
  } else {
    interactive();

