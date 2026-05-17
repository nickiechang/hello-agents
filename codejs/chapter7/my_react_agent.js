let MY_REACT_PROMPT = `你是一个具备推理和行动能力的AI助手。你可以通过思考分析问题，然后调用合适的工具来获取信息，最终给出准确的答案。 {tools} 请严格按照以下格式进行回应，每次只能执行一个步骤： Thought: 你的思考过程，用于分析问题、拆解任务和规划下一步行动。 Action: 你决定采取的行动，必须是以下格式之一： - \`{{tool_name}}[{{tool_input}}]\` - 调用指定工具 - \`Finish[最终答案]\` - 当你有足够信息给出最终答案时 1. 每次回应必须包含Thought和Action两部分 2. 工具调用的格式必须严格遵循：工具名[参数] 3. 只有当你确信有足够信息回答问题时，才使用Finish 4. 如果工具返回的信息不够，Math.pow(继续使用其他工具或相同工具的不同参数, Question):** {question} {history} 现在开始你的推理和行动： `;

import re from 're';
import { Optional, List, Tuple } from 'typing';
import { ReActAgent, HelloAgentsLLM, Config, Message, ToolRegistry } from 'hello_agents';

class MyReActAgent extends ReActAgent {
  /** 重写的ReAct Agent - 推理与行动结合的智能体 */

  constructor(name, llm, tool_registry, system_prompt = null, config = null, max_steps = 5, custom_prompt = null) {
    super(name, llm, system_prompt, config);
    this.tool_registry = tool_registry;
    this.max_steps = max_steps;
    this.current_history: List[str] = [];
    this.prompt_template = custom_prompt if custom_prompt else MY_REACT_PROMPT;
    console.log(`✅ ${name} 初始化完成，最大步数: ${max_steps}`);

  }
  run(input_text, ...kwargs) {
    /** 运行ReAct Agent */
    this.current_history = [];
    let current_step = 0;

    console.log(`\n🤖 ${this.name} 开始处理问题: ${input_text}`);

    while (current_step < this.max_steps) {
      current_step += 1;
      console.log(`\n--- 第 ${current_step} 步 ---`);

      // 1. 构建提示词
      let tools_desc = this.tool_registry.get_tools_description();
      let history_str = this.current_history.join("\n");
      let prompt = this.prompt_template.format({ tools: tools_desc, question: input_text, history: history_str });

      // 2. 调用LLM
      let messages = [{"role": "user", "content": prompt}];
      let response_text = this.llm.invoke(messages, { ...kwargs });

      // 3. 解析输出
      let [thought, action] = this._parse_output(response_text);

      // 4. 检查完成条件
      if (action && action.startsWith("Finish")) {
        let final_answer = this._parse_action_input(action);
        this.add_message(Message(input_text, "user"));
        this.add_message(Message(final_answer, "assistant"));
        return final_answer;

      }
      // 5. 执行工具调用
      if (action) {
        let [tool_name, tool_input] = this._parse_action(action);
        let observation = this.tool_registry.execute_tool(tool_name, tool_input);
        this.current_history.push(`Action: ${action}`);
        this.current_history.push(`Observation: ${observation}`);

      }
    }
    // 达到最大步数
    final_answer = "抱歉，我无法在限定步数内完成这个任务。";
    this.add_message(Message(input_text, "user"));
    this.add_message(Message(final_answer, "assistant"));
    return final_answer;
  }
}