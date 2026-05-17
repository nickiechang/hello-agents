/** ContextBuilder 与 Agent 集成示例 展示如何将 ContextBuilder 集成到 Agent 中，实现： 1. 上下文感知的 Agent 2. 自动构建优化的上下文 3. 记忆管理与上下文构建的协同 */
import { load_dotenv } from 'dotenv';
load_dotenv();
import { SimpleAgent, HelloAgentsLLM, ToolRegistry } from 'hello_agents';
import { ContextBuilder, ContextConfig } from 'hello_agents/context';
import { MemoryTool, RAGTool } from 'hello_agents/tools';
import { Message } from 'hello_agents/core/message';
import { datetime } from 'datetime';


class ContextAwareAgent extends SimpleAgent {
  /** 具有上下文感知能力的 Agent */

  constructor(name, llm, ...kwargs) {
    super({ name: name, llm: llm, ...kwargs });


    //（Optional）
    // self.memory_tool = MemoryTool(user_id=kwargs.get("user_id", "default"))
    // self.rag_tool = RAGTool(knowledge_base_path=kwargs.get("knowledge_base_path", "./kb"))

    // 初始化上下文构建器
    this.context_builder = ContextBuilder({ config: ContextConfig({ max_tokens: 4000 }) });

    this.conversation_history = [];

  }
  run(user_input) {
    /** 运行 Agent,自动构建优化的上下文 */

    // 1. 使用 ContextBuilder 构建优化的上下文
    let optimized_context = this.context_builder.build({ user_query: user_input, conversation_history: this.conversation_history, system_instructions: this.system_prompt });

    // 2. 使用优化后的上下文调用 LLM
    let messages = [ {"role": "system", "content": optimized_context}, {"role": "user", "content": user_input} ];
    let response = this.llm.invoke(messages);

    // 3. 更新对话历史
    this.conversation_history.push(Message({ content: user_input, role: "user", timestamp: datetime.now() }));
    this.conversation_history.push(Message({ content: response, role: "assistant", timestamp: datetime.now() }));

    // 4. 将重要交互记录到记忆系统
    // self.memory_tool.run({
    //     "action": "add",
    //     "content": f"Q: {user_input}\nA: {response[:200]}...",  # 摘要
    //     "memory_type": "episodic",
    //     "importance": 0.6
    // })

    return response;


  }
}
function main() {
  console.log("=".repeat(80));
  console.log("ContextBuilder 与 Agent 集成示例");
  console.log("=".repeat(80) + "\n");

  // 配置 LLM
  import { HelloAgentsLLM } from 'hello_agents/core/llm';
  let llm = HelloAgentsLLM();

  // 使用示例
  let agent = ContextAwareAgent({ name: "数据分析顾问", llm: llm, system_prompt: "你是一位资深的Python数据工程顾问。" });

  // 进行对话
  let response = agent.run("如何优化Pandas的内存占用?");
  console.log(`助手回答:\n${response}\n`);

  // 继续对话
  response = agent.run("能给出具体的代码示例吗?");
  console.log(`助手回答:\n${response}\n`);

  console.log("=".repeat(80));


}
// Entry point
  main();
