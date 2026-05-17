/** GitHub MCP 服务示例 注意：需要设置环境变量 Windows: $env:GITHUB_PERSONAL_ACCESS_TOKEN="your_token_here" Linux/macOS: export GITHUB_PERSONAL_ACCESS_TOKEN="your_token_here" */

import { MCPTool } from 'hello_agents/tools';

// 创建 GitHub MCP 工具
let github_tool = MCPTool({ server_command: ["npx", "-y", "@modelcontextprotocol/server-github"] });

// 1. 列出可用工具
console.log("📋 可用工具：");
let result = github_tool.run({"action": "list_tools"});
console.log(result);

// 2. 搜索仓库
console.log("\n🔍 搜索仓库：");
result = github_tool.run({ "action": "call_tool", "tool_name": "search_repositories", "arguments": { "query": "AI agents language:python", "page": 1, "perPage": 3 } });
console.log(result);

