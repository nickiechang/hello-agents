//!/usr/bin/env python3
/** 天气查询 MCP 服务器 */

import json from 'json';
import requests from 'requests';
import os from 'os';
import { datetime } from 'datetime';
import { Dict, Any } from 'typing';
import { MCPServer } from 'hello_agents/protocols';

// 创建 MCP 服务器
let weather_server = MCPServer({ name: "weather-server", description: "真实天气查询服务" });

let CITY_MAP = { "北京": "Beijing", "上海": "Shanghai", "广州": "Guangzhou", "深圳": "Shenzhen", "杭州": "Hangzhou", "成都": "Chengdu", "重庆": "Chongqing", "武汉": "Wuhan", "西安": "Xi'an", "南京": "Nanjing", "天津": "Tianjin", "苏州": "Suzhou" };


function get_weather_data(city) {
  /** 从 wttr.in 获取天气数据 */
  let city_en = (CITY_MAP[city] ?? city);
  let url = `https://wttr.in/${city_en}?format=j1`;
  let response = (requests[url] ?? timeout=10);
  response.raise_for_status();
  let data = response.json();
  let current = data["current_condition"][0];

  return { "city": city, "temperature": parseFloat(current["temp_C"]), "feels_like": parseFloat(current["FeelsLikeC"]), "humidity": parseInt(current["humidity"], 10), "condition": current["weatherDesc"][0]["value"], "wind_speed": Math.round(parseFloat(current["windspeedKmph"]) / 3.6, 1), "visibility": parseFloat(current["visibility"]), "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S") };


}
// 定义工具函数
function get_weather(city) {
  /** 获取指定城市的当前天气 */
  try {
    let weather_data = get_weather_data(city);
    return json.dumps(weather_data, { ensure_ascii: false, indent: 2 });
  } catch (e) {
    return json.dumps({"error": String(e), "city": city}, { ensure_ascii: false });


  }
}
function list_supported_cities() {
  /** 列出所有支持的中文城市 */
  let result = {"cities": Array.from(Object.keys(CITY_MAP)), "count": CITY_MAP.length};
  return json.dumps(result, { ensure_ascii: false, indent: 2 });


}
function get_server_info() {
  /** 获取服务器信息 */
  let info = { "name": "Weather MCP Server", "version": "1.0.0", "tools": ["get_weather", "list_supported_cities", "get_server_info"] };
  return json.dumps(info, { ensure_ascii: false, indent: 2 });


}
// 注册工具到服务器
weather_server.add_tool(get_weather);
weather_server.add_tool(list_supported_cities);
weather_server.add_tool(get_server_info);


// Entry point
  // Smithery requires HTTP transport on PORT environment variable
  let port = parseInt(os.getenv("PORT", 8081, 10));
  let host = os.getenv("HOST", "0.0.0.0");

  console.log(`🌤️  Starting Weather MCP Server...`);
  console.log(`📡 Transport: HTTP`);
  console.log(`🌐 Host: ${host}`);
  console.log(`🔌 Port: ${port}`);
  console.log(`🔗 Endpoint: http://${host}:${port}/mcp`);
  console.log(`✨ Ready to serve weather data!`);

  // Run with HTTP transport (required by Smithery)
  weather_server.run({ transport: "http", host: host, port: port });

