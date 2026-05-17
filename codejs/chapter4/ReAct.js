import re from 're';
import { HelloAgentsLLM } from 'llm_client';
import { ToolExecutor, search } from 'tools';

// (此处省略 REACT_PROMPT_TEMPLATE 的定义)
let REACT_PROMPT_TEMPLATE = ` 请注意，你是一个有能力调用外部工具的智能助手。 可用工具如下： {tools} 请严格按照以下格式进行回应： Thought: 你的思考过程，用于分析问题、拆解任务和规划下一步行动。 Action: 你决定采取的行动，必须是以下格式之一： - \`{{tool_name}}[{{tool_input}}]\`：调用一个可用工具。 - \`Finish[最终答案]\`：当你认为已经获得最终答案时。 - 当你收集到足够的信息，能够回答用户的最终问题时，你必须在\`Action:\`字段后使用 \`Finish[最终答案]\` 来输出最终答案。 现在，请开始解决以下问题： Question: {question} History: {history} `;

class ReActAgent {
  constructor(llm_client, tool_executor, max_steps = 5) {
    this.llm_client = llm_client;
    this.tool_executor = tool_executor;
    this.max_steps = max_steps;
    this.history = [];

  }
  run(question) {
    this.history = [];
    let current_step = 0;

    while (current_step < this.max_steps) {
      current_step += 1;
      console.log(`\n--- 第 ${current_step} 步 ---`);

      let tools_desc = this.tool_executor.getAvailableTools();
      let history_str = this.history.join("\n");
      let prompt = REACT_PROMPT_TEMPLATE.format({ tools: tools_desc, question: question, history: history_str });

      let messages = [{"role": "user", "content": prompt}];
      let response_text = this.llm_client.think({ messages: messages });
      if (!response_text) {
        console.log("错误：LLM未能返回有效响应。"); break;

      }
      let [thought, action] = this._parse_output(response_text);
      if (thought) { console.log(`🤔 思考: ${thought}`); }
      if (!action) { console.log("警告：未能解析出有效的Action，流程终止。"); break; }

      if (action.startsWith("Finish")) {
        // 如果是Finish指令，提取最终答案并结束
        let final_answer = this._parse_action_input(action);
        console.log(`🎉 最终答案: ${final_answer}`);
        return final_answer;

      }
      let [tool_name, tool_input] = this._parse_action(action);
      if (!tool_name || !tool_input) {
        this.history.push("Observation: 无效的Action格式，请检查。"); continue;

      }
      console.log(`🎬 行动: ${tool_name}[${tool_input}]`);
      let tool_function = this.tool_executor.getTool(tool_name);
      let observation = tool_function(tool_input) if tool_function else `错误：未找到名为 '${tool_name}' 的工具。`;

      console.log(`👀 观察: ${observation}`);
      this.history.push(`Action: ${action}`);
      this.history.push(`Observation: ${observation}`);

    }
    console.log("已达到最大步数，流程终止。");
    return null;

  }
  _parse_output(text) {
    // Thought: 匹配到 Action: 或文本末尾
    let thought_match = re.search(r"Thought:\s*(.*?)(?=\nAction:|$)", text, re.DOTALL);
    // Action: 匹配到文本末尾
    let action_match = re.search(r"Action:\s*(.*?)$", text, re.DOTALL);
    let thought = thought_match.group(1).trim() if thought_match else null;
    let action = action_match.group(1).trim() if action_match else null;
    return thought, action;

  }
  _parse_action(action_text) {
    let match = re.match(r"(\w+)\[(.*)\]", action_text, re.DOTALL);
    return (match.group(1), match.group(2)) if match else(null, null);

  }
  _parse_action_input(action_text) {
    let match = re.match(r"\w+\[(.*)\]", action_text, re.DOTALL);
    return match.group(1) if match else "";

  }
}
// Entry point
  let llm = HelloAgentsLLM();
  let tool_executor = ToolExecutor();
  let search_desc = "一个网页搜索引擎。当你需要回答关于时事、事实以及在你的知识库中找不到的信息时，应使用此工具。";
  tool_executor.registerTool("Search", search_desc, search);
  let agent = ReActAgent({ llm_client: llm, tool_executor: tool_executor });
  let question = "华为最新的手机是哪一款？它的主要卖点是什么？";
  agent.run(question);
