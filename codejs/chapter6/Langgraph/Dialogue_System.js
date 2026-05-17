/** 智能搜索助手 - 基于 LangGraph + Tavily API 的真实搜索系统 1. 理解用户需求 2. 使用Tavily API真实搜索信息 3. 生成基于搜索结果的回答 */

import asyncio from 'asyncio';
import { TypedDict, Annotated } from 'typing';
import { HumanMessage, AIMessage, SystemMessage } from 'langchain_core/messages';
import { ChatOpenAI } from 'langchain_openai';
import { StateGraph, START, END } from 'langgraph/graph';
import { add_messages } from 'langgraph/graph/message';
import { InMemorySaver } from 'langgraph/checkpoint/memory';
import os from 'os';
import { load_dotenv } from 'dotenv';
import { TavilyClient } from 'tavily';

// 加载环境变量
load_dotenv();

// 定义状态结构
class SearchState extends TypedDict {
  messages: Annotated[list, add_messages];
  user_query: str;  // 用户查询
  search_query: str;  // 优化后的搜索查询
  search_results: str;  // Tavily搜索结果
  final_answer: str;  // 最终答案
  step: str;  // 当前步骤

}
// 初始化模型和Tavily客户端
let llm = ChatOpenAI({ model: os.getenv("LLM_MODEL_ID", "gpt-4o-mini"), api_key: os.getenv("LLM_API_KEY"), base_url: os.getenv("LLM_BASE_URL", "https://api.openai.com/v1"), temperature: 0.7 });

// 初始化Tavily客户端
let tavily_client = TavilyClient({ api_key: os.getenv("TAVILY_API_KEY") });

function understand_query_node(state) {
  /** 步骤1：理解用户查询并生成搜索关键词 */

  // 获取最新的用户消息
  let user_message = "";
  for (const msg of reversed(state["messages"])) {
    if (msg instanceof HumanMessage) {
      user_message = msg.content;
      break;

    }
  }
  let understand_prompt = `分析用户的查询："${user_message}" 请完成两个任务： 1. 简洁总结用户想要了解什么 2. 生成最适合搜索的关键词（中英文均可，要精准） 格式： 理解：[用户需求总结] 搜索词：[最佳搜索关键词]`;

  let response = llm.invoke([SystemMessage({ content: understand_prompt })]);

  // 提取搜索关键词
  let response_text = response.content;
  let search_query = user_message;  // 默认使用原始查询

  if ("搜索词：" in response_text) {
    search_query = response_text.split("搜索词：")[1].trim();
  } else if ("搜索关键词：" in response_text) {
    search_query = response_text.split("搜索关键词：")[1].trim();

  }
  return { "user_query": response.content, "search_query": search_query, "step": "understood", "messages": [AIMessage({ content: `我理解您的需求：${response.content}` })] };

}
function tavily_search_node(state) {
  /** 步骤2：使用Tavily API进行真实搜索 */

  let search_query = state["search_query"];

  try {
    console.log(`🔍 正在搜索: ${search_query}`);

    // 调用Tavily搜索API
    let response = tavily_client.search({ query: search_query, search_depth: "basic", include_answer: true, include_raw_content: false, max_results: 5 });

    // 处理搜索结果
    let search_results = "";

    // 优先使用Tavily的综合答案
    if (response.get("answer")) {
      search_results = `综合答案：\n${response['answer']}\n\n`;

    }
    // 添加具体的搜索结果
    if (response.get("results")) {
      search_results += "相关信息：\n";
      for (const i, result of /* enumerate(*/response["results"][:3], 1)) {
        let title = (result["title"] ?? "");
        let content = (result["content"] ?? "");
        let url = (result["url"] ?? "");
        search_results += `${i}. ${title}\n${content}\n来源：${url}\n\n`;

      }
    }
    if (!search_results) {
      search_results = "抱歉，没有找到相关信息。";

    }
    return { "search_results": search_results, "step": "searched", "messages": [AIMessage({ content: `✅ 搜索完成！找到了相关信息，正在为您整理答案...` })] };

  } catch (e) {
    let error_msg = `搜索时发生错误: ${String(e)}`;
    console.log(`❌ ${error_msg}`);

    return { "search_results": `搜索失败：${error_msg}`, "step": "search_failed", "messages": [AIMessage({ content: "❌ 搜索遇到问题，我将基于已有知识为您回答" })] };

  }
}
function generate_answer_node(state) {
  /** 步骤3：基于搜索结果生成最终答案 */

  // 检查是否有搜索结果
  if (state["step"] == "search_failed") {
    // 如果搜索失败，基于LLM知识回答
    let fallback_prompt = `搜索API暂时不可用，请基于您的知识回答用户的问题： 用户问题：${state['user_query']} 请提供一个有用的回答，并说明这是基于已有知识的回答。`;

    let response = llm.invoke([SystemMessage({ content: fallback_prompt })]);

    return { "final_answer": response.content, "step": "completed", "messages": [AIMessage({ content: response.content })] };

  }
  // 基于搜索结果生成答案
  let answer_prompt = `基于以下搜索结果为用户提供完整、准确的答案： 用户问题：${state['user_query']} 搜索结果： ${state['search_results']} 请要求： 1. 综合搜索结果，提供准确、有用的回答 2. 如果是技术问题，提供具体的解决方案或代码 3. 引用重要信息的来源 4. 回答要结构清晰、易于理解 5. 如果搜索结果不够完整，请说明并提供补充建议`;

  response = llm.invoke([SystemMessage({ content: answer_prompt })]);

  return { "final_answer": response.content, "step": "completed", "messages": [AIMessage({ content: response.content })] };

}
// 构建搜索工作流
function create_search_assistant() {
  let workflow = StateGraph(SearchState);

  // 添加三个节点
  workflow.add_node("understand", understand_query_node);
  workflow.add_node("search", tavily_search_node);
  workflow.add_node("answer", generate_answer_node);

  // 设置线性流程
  workflow.add_edge(START, "understand");
  workflow.add_edge("understand", "search");
  workflow.add_edge("search", "answer");
  workflow.add_edge("answer", END);

  // 编译图
  let memory = InMemorySaver();
  let app = workflow.compile({ checkpointer: memory });

  return app;

}
async function main() {
  /** 主函数：运行智能搜索助手 */

  // 检查API密钥
  if (!os.getenv("TAVILY_API_KEY")) {
    console.log("❌ 错误：请在.env文件中配置TAVILY_API_KEY");
    return;

  }
  let app = create_search_assistant();

  console.log("🔍 智能搜索助手启动！");
  console.log("我会使用Tavily API为您搜索最新、最准确的信息");
  console.log("支持各种问题：新闻、技术、知识问答等");
  console.log("(输入 'quit' 退出)\n");

  let session_count = 0;

  while (true) {
    let user_input = input("🤔 您想了解什么: ").trim();

    if (user_input.toLowerCase() in ['quit', 'q', '退出', 'exit']) {
      console.log("感谢使用！再见！👋");
      break;

    }
    if (!user_input) {
      continue;

    }
    session_count += 1;
    let config = {"configurable": {"thread_id": `search-session-${session_count}`}};

    // 初始状态
    let initial_state = { "messages": [HumanMessage({ content: user_input })], "user_query": "", "search_query": "", "search_results": "", "final_answer": "", "step": "start" };

    try {
      console.log("\n" + "=".repeat(60));

      // 执行工作流
      async for app.astream(initial_state, { config: config }).includes(output):;
        for (const node_name, node_output of Object.entries(output)) {
          if ("messages" in node_output && node_output["messages"]) {
            let latest_message = node_output["messages"][-1];
            if (latest_message instanceof AIMessage) {
              if (node_name == "understand") {
                console.log(`🧠 理解阶段: ${latest_message.content}`);
              } else if (node_name == "search") {
                console.log(`🔍 搜索阶段: ${latest_message.content}`);
              } else if (node_name == "answer") {
                console.log(`\n💡 最终回答:\n${latest_message.content}`);

              }
            }
          }
        }
      console.log("\n" + "=".repeat(60) + "\n");

    } catch (e) {
      console.log(`❌ 发生错误: ${e}`);
      console.log("请重新输入您的问题。\n");

    }
  }
}
// Entry point
  asyncio.run(main());