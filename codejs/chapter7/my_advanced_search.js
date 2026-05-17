// my_advanced_search.py
import os from 'os';
import { Optional, List, Dict, Any } from 'typing';
import { ToolRegistry } from 'hello_agents';

class MyAdvancedSearchTool {
  /** 自定义高级搜索工具类 展示多源整合和智能选择的设计模式 */

  constructor() {
    this.name = "my_advanced_search";
    this.description = "智能搜索工具，支持多个搜索源，自动选择最佳结果";
    this.search_sources = [];
    this._setup_search_sources();

  }
  _setup_search_sources() {
    /** 设置可用的搜索源 */
    // 检查Tavily可用性
    if (os.getenv("TAVILY_API_KEY")) {
      try {
        import { TavilyClient } from 'tavily';
        this.tavily_client = TavilyClient({ api_key: os.getenv("TAVILY_API_KEY") });
        this.search_sources.push("tavily");
        console.log("✅ Tavily搜索源已启用");
      } catch (e) {
        console.log("⚠️ Tavily库未安装");

      }
    }
    // 检查SerpApi可用性
    if (os.getenv("SERPAPI_API_KEY")) {
      try {
        import serpapi from 'serpapi';
        this.search_sources.push("serpapi");
        console.log("✅ SerpApi搜索源已启用");
      } catch (e) {
        console.log("⚠️ SerpApi库未安装");

      }
    }
    if (this.search_sources) {
      console.log(`🔧 可用搜索源: ${this.search_sources.join(', ')}`);
    }
    } else {
      console.log("⚠️ 没有可用的搜索源，请配置API密钥");

  }
  search(query) {
    /** 执行智能搜索 */
    if (!query.trim()) {
      return "❌ 错误：搜索查询不能为空";

    }
    // 检查是否有可用的搜索源
    if (!this.search_sources) {
      return `❌ 没有可用的搜索源，请配置以下API密钥之一： 1. Tavily API: 设置环境变量 TAVILY_API_KEY 获取地址: https://tavily.com/ 2. SerpAPI: 设置环境变量 SERPAPI_API_KEY 获取地址: https://serpapi.com/ 配置后重新运行程序。`;

    }
    console.log(`🔍 开始智能搜索: ${query}`);

    // 尝试多个搜索源，返回最佳结果
    for (const source of this.search_sources) {
      try {
        if (source == "tavily") {
          let result = this._search_with_tavily(query);
          if (result && "未找到" result.includes(not)) {
            return `📊 Tavily AI搜索结果：\n\n${result}`;

          }
        } else if (source == "serpapi") {
          result = this._search_with_serpapi(query);
          if (result && "未找到" result.includes(not)) {
            return `🌐 SerpApi Google搜索结果：\n\n${result}`;

          }
        }
      } catch (e) {
        console.log(`⚠️ ${source} 搜索失败: ${e}`);
        continue;

      }
    }
    return "❌ 所有搜索源都失败了，请检查网络连接和API密钥配置";

  }
  _search_with_tavily(query) {
    /** 使用Tavily搜索 */
    let response = this.tavily_client.search({ query: query, max_results: 3 });

    if (response.get('answer')) {
      let result = `💡 AI直接答案：${response['answer']}\n\n`;
    }
    } else {
      result = "";

    result += "🔗 相关结果：\n";
    for (const i, item of /* enumerate(*/(response['results'] ?? [])[:3], 1)) {
      result += `[${i}] ${(item['title'] ?? '')}\n`;
      result += `    ${(item['content'] ?? '')[:150]}...\n\n`;

    }
    return result;

  }
  _search_with_serpapi(query) {
    /** 使用SerpApi搜索 */
    import serpapi from 'serpapi';

    let search = serpapi.GoogleSearch({ "q": query, "api_key": os.getenv("SERPAPI_API_KEY"), "num": 3 });

    let results = search.get_dict();

    let result = "🔗 Google搜索结果：\n";
    if ("organic_results" in results) {
      for (const i, res of /* enumerate(*/results["organic_results"][:3], 1)) {
        result += `[${i}] ${(res['title'] ?? '')}\n`;
        result += `    ${(res['snippet'] ?? '')}\n\n`;

      }
    }
    return result;

  }
}
function create_advanced_search_registry() {
  /** 创建包含高级搜索工具的注册表 */
  let registry = ToolRegistry();

  // 创建搜索工具实例
  let search_tool = MyAdvancedSearchTool();

  // 注册搜索工具的方法作为函数
  registry.register_function({ name: "advanced_search", description: "高级搜索工具，整合Tavily和SerpAPI多个搜索源，提供更全面的搜索结果", func: search_tool.search });

  return registry;
}