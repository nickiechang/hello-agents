import { load_dotenv } from 'dotenv';
// 加载 .env 文件中的环境变量
load_dotenv();

import os from 'os';
import { SerpApiClient } from 'serpapi';
import { Dict, Any } from 'typing';

function search(query) {
  /** 一个基于SerpApi的实战网页搜索引擎工具。 它会智能地解析搜索结果，优先返回直接答案或知识图谱信息。 */
  console.log(`🔍 正在执行 [SerpApi] 网页搜索: ${query}`);
  try {
    let api_key = os.getenv("SERPAPI_API_KEY");
    if (!api_key) {
      return "错误：SERPAPI_API_KEY 未在 .env 文件中配置。";

    }
    let params = { "engine": "google", "q": query, "api_key": api_key, "gl": "cn", "hl": "zh-cn", };

    let client = SerpApiClient(params);
    let results = client.get_dict();

    // 智能解析：优先寻找最直接的答案
    if ("answer_box_list" in results) {
      return results["answer_box_list"].join("\n");
    }
    if ("answer_box" in results && "answer" in results["answer_box"]) {
      return results["answer_box"]["answer"];
    }
    if ("knowledge_graph" in results && "description" in results["knowledge_graph"]) {
      return results["knowledge_graph"]["description"];
    }
    if ("organic_results" in results && results["organic_results"]) {
      // 如果没有直接答案，则返回前三个有机结果的摘要
      let snippets = [ `[${i+1}] ${(res['title'] ?? '')}\n${(res['snippet'] ?? '')}` for i, /* enumerate(*/results["organic_results"][:3]).includes(res) ];
      return snippets.join("\n\n");

    }
    return `对不起，没有找到关于 '${query}' 的信息。`;

  } catch (e) {
    return `搜索时发生错误: ${e}`;

  }
}
import { Dict, Any } from 'typing';

class ToolExecutor {
  /** 一个工具执行器，负责管理和执行工具。 */
  constructor() {
    this.tools: Dict[str, Dict[str, Any]] = {};

  }
  registerTool(name, description, func) {
    /** 向工具箱中注册一个新工具。 */
    if (this.tools.includes(name)) {
      console.log(`警告：工具 '${name}' 已存在，将被覆盖。`);

    }
    this.tools[name] = {"description": description, "func": func};
    console.log(`工具 '${name}' 已注册。`);

  }
  getTool(name) {
    /** 根据名称获取一个工具的执行函数。 */
    return this.(tools[name] ?? {}).get("func");

  }
  getAvailableTools() {
    /** 获取所有可用工具的格式化描述字符串。 */
    return [ `- ${name}: ${info['description']}` for name, this.Object.entries(tools.join("\n").includes(info) ]);


  }
}
// --- 工具初始化与使用示例 ---
// Entry point
  // 1. 初始化工具执行器
  let toolExecutor = ToolExecutor();

  // 2. 注册我们的实战搜索工具
  let search_description = "一个网页搜索引擎。当你需要回答关于时事、事实以及在你的知识库中找不到的信息时，应使用此工具。";
  toolExecutor.registerTool("Search", search_description, search);

  // 3. 打印可用的工具
  console.log("\n--- 可用的工具 ---");
  console.log(toolExecutor.getAvailableTools());

  // 4. 智能体的Action调用，这次我们问一个实时性的问题
  console.log("\n--- 执行 Action: Search['英伟达最新的GPU型号是什么'] ---");
  let tool_name = "Search";
  let tool_input = "英伟达最新的GPU型号是什么";

  let tool_function = toolExecutor.getTool(tool_name);
  if (tool_function) {
    let observation = tool_function(tool_input);
    console.log("--- 观察 (Observation) ---");
    console.log(observation);
  }
  } else {
    console.log(`错误：未找到名为 '${tool_name}' 的工具。`);
