/** ContextBuilder 基础使用示例 展示如何使用 ContextBuilder 构建优化的上下文，包括： 1. 初始化 ContextBuilder 2. 准备对话历史 3. 添加记忆 4. 构建结构化上下文 */
import { load_dotenv } from 'dotenv';
load_dotenv();
import { ContextBuilder, ContextConfig } from 'hello_agents/context';
import { MemoryTool, RAGTool } from 'hello_agents/tools';
import { Message } from 'hello_agents/core/message';
import { datetime } from 'datetime';


function main() {
  console.log("=".repeat(80));
  console.log("ContextBuilder 基础使用示例");
  console.log("=".repeat(80) + "\n");

  // 1. 初始化工具（Optional）
  console.log("1. 初始化工具...");
  // memory_tool = MemoryTool(user_id="user123")
  // rag_tool = RAGTool(knowledge_base_path="./knowledge_base")

  // 2. 创建 ContextBuilder
  console.log("2. 创建 ContextBuilder...");
  let config = ContextConfig({ max_tokens: 3000, reserve_ratio: 0.2, min_relevance: 0, enable_compression: true });

  let builder = ContextBuilder({ config: config });

  // 3. 准备对话历史
  console.log("3. 准备对话历史...");
  let conversation_history = [ Message({ content: "我正在开发一个数据分析工具", role: "user", timestamp: datetime.now() }), Message({ content: "很好!数据分析工具通常需要处理大量数据。您计划使用什么技术栈?", role: "assistant", timestamp: datetime.now() }), Message({ content: "我打算使用Python和Pandas,已经完成了CSV读取模块", role: "user", timestamp: datetime.now() }), Message({ content: "不错的选择!Pandas在数据处理方面非常强大。接下来您可能需要考虑数据清洗和转换。", role: "assistant", timestamp: datetime.now() }), ];

  // 4. 添加一些记忆
  console.log("4. 添加记忆...");
  // memory_tool.run({
  //     "action": "add",
  //     "content": "用户正在开发数据分析工具,使用Python和Pandas",
  //     "memory_type": "semantic",
  //     "importance": 0.8
  // })

  // memory_tool.run({
  //     "action": "add",
  //     "content": "已完成CSV读取模块的开发",
  //     "memory_type": "episodic",
  //     "importance": 0.7
  // })

  // 5. 构建上下文
  console.log("5. 构建上下文...\n");
  let context_str = builder.build({ user_query: "如何优化Pandas的内存占用?", conversation_history: conversation_history, system_instructions: "你是一位资深的Python数据工程顾问。你的回答需要:1) 提供具体可行的建议 2) 解释技术原理 3) 给出代码示例" });

  console.log("=".repeat(80));
  console.log("构建的上下文 (结构化字符串):");
  console.log("=".repeat(80));
  console.log(context_str);
  console.log("=".repeat(80));
  console.log();

  // 6. 将上下文字符串转换为消息格式供 LLM 使用
  console.log("6. 将上下文传给 LLM...");
  let messages = [ {"role": "system", "content": context_str}, {"role": "user", "content": "请回答"} ];

  import { HelloAgentsLLM } from 'hello_agents/core/llm';
  let llm = HelloAgentsLLM();
  // 注意: 实际使用时需要配置 LLM
  let response = llm.invoke(messages);
  console.log(`LLM 回答: ${response}`);

  console.log("✅ ContextBuilder 演示完成!");
  console.log("\n提示: ContextBuilder 返回的是结构化的上下文字符串,");
  console.log("      可以直接作为 system message 传给 LLM。");


}
// Entry point
  main();
