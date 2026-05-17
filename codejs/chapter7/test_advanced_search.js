// test_advanced_search.py
import { load_dotenv } from 'dotenv';
import { create_advanced_search_registry, MyAdvancedSearchTool } from 'my_advanced_search';

// 加载环境变量
load_dotenv();

function test_advanced_search() {
  /** 测试高级搜索工具 */

  // 创建包含高级搜索工具的注册表
  let registry = create_advanced_search_registry();

  console.log("🔍 测试高级搜索工具\n");

  // 测试查询
  let test_queries = [ "Python编程语言的历史", "人工智能的最新发展", "2024年科技趋势" ];

  for (const i, query of /* enumerate(*/test_queries, 1)) {
    console.log(`测试 ${i}: ${query}`);
    let result = registry.execute_tool("advanced_search", query);
    console.log(`结果: ${result}\n`);
    console.log("-".repeat(60) + "\n");

  }
}
function test_api_configuration() {
  /** 测试API配置检查 */
  console.log("🔧 测试API配置检查:");

  // 直接创建搜索工具实例
  let search_tool = MyAdvancedSearchTool();

  // 如果没有配置API，会显示配置提示
  let result = search_tool.search("机器学习算法");
  console.log(`搜索结果: ${result}`);

}
function test_with_agent() {
  /** 测试与Agent的集成 */
  console.log("\n🤖 与Agent集成测试:");
  console.log("高级搜索工具已准备就绪，可以与Agent集成使用");

  // 显示工具描述
  let registry = create_advanced_search_registry();
  let tools_desc = registry.get_tools_description();
  console.log(`工具描述:\n${tools_desc}`);

}
// Entry point
  test_advanced_search();
  test_api_configuration();
  test_with_agent();