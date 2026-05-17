import { MCPTool, A2ATool, ANPTool } from 'hello_agents/tools';

// 1. MCP：访问工具
let mcp_tool = MCPTool();
let result = mcp_tool.run({ "action": "call_tool", "tool_name": "add", "arguments": {"a": 10, "b": 20} });
console.log(`MCP计算结果: ${result}`);  // 输出: 30.0

// 2. ANP：服务发现
let anp_tool = ANPTool();
anp_tool.run({ "action": "register_service", "service_id": "calculator", "service_type": "math", "endpoint": "http://localhost:8080" });
let services = anp_tool.run({"action": "discover_services"});
console.log(`发现的服务: ${services}`);

// 3. A2A：智能体通信
let a2a_tool = A2ATool("http://localhost:5000");
console.log("A2A工具创建成功");