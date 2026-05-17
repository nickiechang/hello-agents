/** 高德地图MCP服务封装 */

import { List, Dict, Any, Optional } from 'typing';
import { MCPTool } from 'hello_agents/tools';
import { get_settings } from '//config';
import { Location, POIInfo, WeatherInfo } from '//models/schemas';

// 全局MCP工具实例
let _amap_mcp_tool = null;


function get_amap_mcp_tool() {
  /** 获取高德地图MCP工具实例(单例模式) Returns: MCPTool实例 */
  global _amap_mcp_tool;

  if (_amap_mcp_tool === null) {
    let settings = get_settings();

    if (!settings.amap_api_key) {
      throw new Error("高德地图API Key未配置,请在.env文件中设置AMAP_API_KEY");  // ValueError

    }
    // 创建MCP工具
    let _amap_mcp_tool = MCPTool({ name: "amap", description: "高德地图服务,支持POI搜索、路线规划、天气查询等功能", server_command: ["uvx", "amap-mcp-server"], env: {"AMAP_MAPS_API_KEY": settings.amap_api_key}, auto_expand: true });

    console.log(`✅ 高德地图MCP工具初始化成功`);
    console.log(`   工具数量: ${_amap_mcp_tool._available_tools.length}`);

    // 打印可用工具列表
    if (_amap_mcp_tool._available_tools) {
      console.log("   可用工具:");
      for (const tool of _amap_mcp_tool._available_tools[:5]) {
        console.log(`     - ${(tool['name'] ?? 'unknown')}`);
      }
      if (_amap_mcp_tool._available_tools.length > 5) {
        console.log(`     ... 还有 ${_amap_mcp_tool._available_tools.length - 5} 个工具`);

      }
    }
  }
  return _amap_mcp_tool;


}
class AmapService {
  /** 高德地图服务封装类 */

  constructor() {
    /** 初始化服务 */
    this.mcp_tool = get_amap_mcp_tool();

  }
  search_poi(keywords, city, citylimit = true) {
    /** 搜索POI Args: keywords: 搜索关键词 city: 城市 citylimit: 是否限制在城市范围内 Returns: POI信息列表 */
    try {
      // 调用MCP工具
      let result = this.mcp_tool.run({ "action": "call_tool", "tool_name": "maps_text_search", "arguments": { "keywords": keywords, "city": city, "citylimit": String(citylimit).toLowerCase() } });

      // 解析结果
      // 注意: MCP工具返回的是字符串,需要解析
      // 这里简化处理,实际应该解析JSON
      console.log(`POI搜索结果: ${result[:200]}...`);  // 打印前200字符

      // TODO: 解析实际的POI数据
      return [];

    } catch (e) {
      console.log(`❌ POI搜索失败: ${String(e)}`);
      return [];

    }
  }
  get_weather(city) {
    /** 查询天气 Args: city: 城市名称 Returns: 天气信息列表 */
    try {
      // 调用MCP工具
      let result = this.mcp_tool.run({ "action": "call_tool", "tool_name": "maps_weather", "arguments": { "city": city } });

      console.log(`天气查询结果: ${result[:200]}...`);

      // TODO: 解析实际的天气数据
      return [];

    } catch (e) {
      console.log(`❌ 天气查询失败: ${String(e)}`);
      return [];

    }
  }
  plan_route(origin_address, destination_address, origin_city = null, destination_city = null, route_type = "walking") {
    /** 规划路线 Args: origin_address: 起点地址 destination_address: 终点地址 origin_city: 起点城市 destination_city: 终点城市 route_type: 路线类型 (walking/driving/transit) Returns: 路线信息 */
    try {
      // 根据路线类型选择工具
      let tool_map = { "walking": "maps_direction_walking_by_address", "driving": "maps_direction_driving_by_address", "transit": "maps_direction_transit_integrated_by_address" };

      let tool_name = (tool_map[route_type] ?? "maps_direction_walking_by_address");

      // 构建参数
      let arguments = { "origin_address": origin_address, "destination_address": destination_address };

      // 公共交通需要城市参数
      if (route_type == "transit") {
        if (origin_city) {
          arguments["origin_city"] = origin_city;
        }
        if (destination_city) {
          arguments["destination_city"] = destination_city;
        }
      }
      } else {
        // 其他路线类型也可以提供城市参数提高准确性
        if (origin_city) {
          arguments["origin_city"] = origin_city;
        }
        if (destination_city) {
          arguments["destination_city"] = destination_city;

        }
      // 调用MCP工具
      let result = this.mcp_tool.run({ "action": "call_tool", "tool_name": tool_name, "arguments": arguments });

      console.log(`路线规划结果: ${result[:200]}...`);

      // TODO: 解析实际的路线数据
      return {};

    } catch (e) {
      console.log(`❌ 路线规划失败: ${String(e)}`);
      return {};

    }
  }
  geocode(address, city = null) {
    /** 地理编码(地址转坐标) Args: address: 地址 city: 城市 Returns: 经纬度坐标 */
    try {
      let arguments = {"address": address};
      if (city) {
        arguments["city"] = city;

      }
      let result = this.mcp_tool.run({ "action": "call_tool", "tool_name": "maps_geo", "arguments": arguments });

      console.log(`地理编码结果: ${result[:200]}...`);

      // TODO: 解析实际的坐标数据
      return null;

    } catch (e) {
      console.log(`❌ 地理编码失败: ${String(e)}`);
      return null;

    }
  }
  get_poi_detail(poi_id) {
    /** 获取POI详情 Args: poi_id: POI ID Returns: POI详情信息 */
    try {
      let result = this.mcp_tool.run({ "action": "call_tool", "tool_name": "maps_search_detail", "arguments": { "id": poi_id } });

      console.log(`POI详情结果: ${result[:200]}...`);

      // 解析结果并提取图片
      import json from 'json';
      import re from 're';

      // 尝试从结果中提取JSON
      let json_match = re.search(r'\{.*\}', result, re.DOTALL);
      if (json_match) {
        let data = json.loads(json_match.group());
        return data;

      }
      return {"raw": result};

    } catch (e) {
      console.log(`❌ 获取POI详情失败: ${String(e)}`);
      return {};


    }
  }
}
// 创建全局服务实例
let _amap_service = null;


function get_amap_service() {
  /** 获取高德地图服务实例(单例模式) */
  global _amap_service;

  if (_amap_service === null) {
    let _amap_service = AmapService();

  }
  return _amap_service;


}