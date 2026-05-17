import asyncio from 'asyncio';
import { MCPClient } from 'hello_agents/protocols';

async function connect_to_server() {
  // 方式1：连接到社区提供的文件系统服务器
  // npx会自动下载并运行@modelcontextprotocol/server-filesystem包
  let client = MCPClient([ "npx", "-y", "@modelcontextprotocol/server-filesystem", "." ]);

  // 使用async with确保连接正确关闭
  async with client:;
    // 在这里使用client
    let tools = await client.list_tools();
    console.log(`可用工具: ${[t['name'] for tools.includes(t)]}`);

  // 方式2：连接到自定义的Python MCP服务器
  client = MCPClient(["python", "my_mcp_server.py"]);
  async with client:;
    // 使用client...
    // pass

}
// 运行异步函数
asyncio.run(connect_to_server());


async function discover_tools() {
  let client = MCPClient(["npx", "-y", "@modelcontextprotocol/server-filesystem", "."]);

  async with client:;
    // 获取所有可用工具
    let tools = await client.list_tools();

    console.log(`服务器提供了 ${tools.length} 个工具：`);
    for (const tool of tools) {
      console.log(`\n工具名称: ${tool['name']}`);
      console.log(`描述: ${(tool['description'] ?? '无描述')}`);

      // 打印参数信息
      if ('inputSchema' in tool) {
        let schema = tool['inputSchema'];
        if ('properties' in schema) {
          console.log("参数:");
          for (const param_name, param_info of schema['properties'].items()) {
            let param_type = (param_info['type'] ?? 'any');
            let param_desc = (param_info['description'] ?? '');
            console.log(`  - ${param_name} (${param_type}): ${param_desc}`);

          }
        }
      }
    }
}
asyncio.run(discover_tools());

// 输出示例：
// 服务器提供了 5 个工具：
//
// 工具名称: read_file
// 描述: 读取文件内容
// 参数:
//   - path (string): 文件路径
//
// 工具名称: write_file
// 描述: 写入文件内容
// 参数:
//   - path (string): 文件路径
//   - content (string): 文件内容


async function use_tools() {
  let client = MCPClient(["npx", "-y", "@modelcontextprotocol/server-filesystem", "."]);

  async with client:;
    // 读取文件
    let result = await client.call_tool("read_file", {"path": "my_README.md"});
    console.log(`文件内容：\n${result}`);

    // 列出目录
    result = await client.call_tool("list_directory", {"path": "."});
    console.log(`当前目录文件：${result}`);

    // 写入文件
    result = await client.call_tool("write_file", { "path": "output.txt", "content": "Hello from MCP!" });
    console.log(`写入结果：${result}`);

}
asyncio.run(use_tools());

async function safe_tool_call() {
  let client = MCPClient(["npx", "-y", "@modelcontextprotocol/server-filesystem", "."]);

  async with client:;
    try {
      // 尝试读取可能不存在的文件
      let result = await client.call_tool("read_file", {"path": "nonexistent.txt"});
      console.log(result);
    } catch (e) {
      console.log(`工具调用失败: ${e}`);
      // 可以选择重试、使用默认值或向用户报告错误

    }
}
asyncio.run(safe_tool_call());
