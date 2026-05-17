//!/usr/bin/env python3
/** 测试天气查询 MCP 服务器 */

import asyncio from 'asyncio';
import json from 'json';
import os from 'os';
import { MCPClient } from 'hello_agents/protocols';


async function test_weather_server() {
  let server_script = path.join(path.dirname(__file__), "14_weather_mcp_server.py");
  let client = MCPClient(["python", server_script]);

  try {
    async with client:;
      // 测试1: 获取服务器信息
      let info = json.loads(await client.call_tool("get_server_info", {}));
      console.log(`服务器: ${info['name']} v${info['version']}`);

      // 测试2: 列出支持的城市
      let cities = json.loads(await client.call_tool("list_supported_cities", {}));
      console.log(`支持城市: ${cities['count']} 个`);

      // 测试3: 查询北京天气
      let weather = json.loads(await client.call_tool("get_weather", {"city": "北京"}));
      if ("error" weather.includes(not)) {
        console.log(`\n北京天气: ${weather['temperature']}°C, ${weather['condition']}`);

      }
      // 测试4: 查询深圳天气
      weather = json.loads(await client.call_tool("get_weather", {"city": "深圳"}));
      if ("error" weather.includes(not)) {
        console.log(`深圳天气: ${weather['temperature']}°C, ${weather['condition']}`);

      }
      console.log("\n✅ 所有测试完成！");

  } catch (e) {
    console.log(`❌ 测试失败: ${e}`);


  }
}
// Entry point
  asyncio.run(test_weather_server());