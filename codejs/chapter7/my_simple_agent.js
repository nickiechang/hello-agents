// my_simple_agent.py
import { Optional, Iterator } from 'typing';
import { SimpleAgent, HelloAgentsLLM, Config, Message } from 'hello_agents';
import re from 're';

class MySimpleAgent extends SimpleAgent {
  /** 重写的简单对话Agent 展示如何基于框架基类构建自定义Agent */

  constructor(name, llm, system_prompt = null, config = null, tool_registry = null, enable_tool_calling = true) {
    super(name, llm, system_prompt, config);
    this.tool_registry = tool_registry;
    this.enable_tool_calling = enable_tool_calling && tool_registry !== null;
    console.log(`✅ ${name} 初始化完成，工具调用: ${'启用' if this.enable_tool_calling else '禁用'}`);

  }
  run(input_text, max_tool_iterations = 3, ...kwargs) {
    /** 重写的运行方法 - 实现简单对话逻辑，支持可选工具调用 */
    console.log(`🤖 ${this.name} 正在处理: ${input_text}`);

    // 构建消息列表
    let messages = [];

    // 添加系统消息（可能包含工具信息）
    let enhanced_system_prompt = this._get_enhanced_system_prompt();
    messages.push({"role": "system", "content": enhanced_system_prompt});

    // 添加历史消息
    for (const msg of this._history) {
      messages.push({"role": msg.role, "content": msg.content});

    }
    // 添加当前用户消息
    messages.push({"role": "user", "content": input_text});

    // 如果没有启用工具调用，使用简单对话逻辑
    if (!this.enable_tool_calling) {
      let response = this.llm.invoke(messages, { ...kwargs });
      this.add_message(Message(input_text, "user"));
      this.add_message(Message(response, "assistant"));
      console.log(`✅ ${this.name} 响应完成`);
      return response;

    }
    // 支持多轮工具调用的逻辑
    return this._run_with_tools(messages, input_text, max_tool_iterations, { ...kwargs });

  }
  _get_enhanced_system_prompt() {
    /** 构建增强的系统提示词，包含工具信息 */
    let base_prompt = this.system_prompt || "你是一个有用的AI助手。";

    if (!this.enable_tool_calling || !this.tool_registry) {
      return base_prompt;

    }
    // 获取工具描述
    let tools_description = this.tool_registry.get_tools_description();
    if (!tools_description || tools_description == "暂无可用工具") {
      return base_prompt;

    }
    let tools_section = "\n\n## 可用工具\n";
    tools_section += "你可以使用以下工具来帮助回答问题：\n";
    tools_section += tools_description + "\n";

    tools_section += "\n## 工具调用格式\n";
    tools_section += "当需要使用工具时，请使用以下格式：\n";
    tools_section += "`[TOOL_CALL:{tool_name}:{parameters}]`\n";
    tools_section += "例如：`[TOOL_CALL:search:Python编程]` 或 `[TOOL_CALL:memory:recall=用户信息]`\n\n";
    tools_section += "工具调用结果会自动插入到对话中，然后你可以基于结果继续回答。\n";

    return base_prompt + tools_section;

  }
  _run_with_tools(messages, input_text, max_tool_iterations, ...kwargs) {
    /** 支持工具调用的运行逻辑 */
    let current_iteration = 0;
    let final_response = "";

    while (current_iteration < max_tool_iterations) {
      // 调用LLM
      let response = this.llm.invoke(messages, { ...kwargs });

      // 检查是否有工具调用
      let tool_calls = this._parse_tool_calls(response);

      if (tool_calls) {
        console.log(`🔧 检测到 ${tool_calls.length} 个工具调用`);
        // 执行所有工具调用并收集结果
        let tool_results = [];
        let clean_response = response;

        for (const call of tool_calls) {
          let result = this._execute_tool_call(call['tool_name'], call['parameters']);
          tool_results.push(result);
          // 从响应中移除工具调用标记
          clean_response = clean_response.replace(call['original'], "");

        }
        // 构建包含工具结果的消息
        messages.push({"role": "assistant", "content": clean_response});

        // 添加工具结果
        let tool_results_text = tool_results.join("\n\n");
        messages.push({"role": "user", "content": `工具执行结果：\n${tool_results_text}\n\n请基于这些结果给出完整的回答。`});

        current_iteration += 1;
        continue;

      }
      // 没有工具调用，这是最终回答
      final_response = response;
      break;

    }
    // 如果超过最大迭代次数，获取最后一次回答
    if (current_iteration >= max_tool_iterations && !final_response) {
      final_response = this.llm.invoke(messages, { ...kwargs });

    }
    // 保存到历史记录
    this.add_message(Message(input_text, "user"));
    this.add_message(Message(final_response, "assistant"));
    console.log(`✅ ${this.name} 响应完成`);

    return final_response;

  }
  _parse_tool_calls(text) {
    /** 解析文本中的工具调用 */
    let pattern = r'\[TOOL_CALL:([^:]+):([^\]]+)\]';
    let matches = re.findall(pattern, text);

    let tool_calls = [];
    for (const tool_name, parameters of matches) {
      tool_calls.push({ 'tool_name': tool_name.trim(), 'parameters': parameters.trim(), 'original': `[TOOL_CALL:${tool_name}:${parameters}]` });

    }
    return tool_calls;

  }
  _execute_tool_call(tool_name, parameters) {
    /** 执行工具调用 */
    if (!this.tool_registry) {
      return `❌ 错误：未配置工具注册表`;

    }
    try {
      // 智能参数解析
      if (tool_name == 'calculator') {
        // 计算器工具直接传入表达式
        let result = this.tool_registry.execute_tool(tool_name, parameters);
      }
      } else {
        // 其他工具使用智能参数解析
        let param_dict = this._parse_tool_parameters(tool_name, parameters);
        let tool = this.tool_registry.get_tool(tool_name);
        if (!tool) {
          return `❌ 错误：未找到工具 '${tool_name}'`;
        }
        result = tool.run(param_dict);

      return `🔧 工具 ${tool_name} 执行结果：\n${result}`;

    } catch (e) {
      return `❌ 工具调用失败：${String(e)}`;

    }
  }
  _parse_tool_parameters(tool_name, parameters) {
    /** 智能解析工具参数 */
    let param_dict = {};

    if ('=' in parameters) {
      // 格式: key=value 或 action=search,query=Python
      if (',' in parameters) {
        // 多个参数：action=search,query=Python,limit=3
        let pairs = parameters.split(',');
        for (const pair of pairs) {
          if ('=' in pair) {
            let [key, value] = pair.split('=', 1);
            param_dict[key.trim()] = value.trim();
          }
        }
      }
      } else {
        // 单个参数：key=value
        let [key, value] = parameters.split('=', 1);
        param_dict[key.trim()] = value.trim();
    }
    } else {
      // 直接传入参数，根据工具类型智能推断
      if (tool_name == 'search') {
        param_dict = {'query': parameters};
      } else if (tool_name == 'memory') {
        param_dict = {'action': 'search', 'query': parameters};
      }
      } else {
        param_dict = {'input': parameters};

    return param_dict;

  }
  stream_run(input_text, ...kwargs) {
    /** 自定义的流式运行方法 */
    console.log(`🌊 ${this.name} 开始流式处理: ${input_text}`);

    let messages = [];

    if (this.system_prompt) {
      messages.push({"role": "system", "content": this.system_prompt});

    }
    for (const msg of this._history) {
      messages.push({"role": msg.role, "content": msg.content});

    }
    messages.push({"role": "user", "content": input_text});

    // 流式调用LLM
    let full_response = "";
    console.log("📝 实时响应: ", { end: "" });
    for (const chunk of this.llm.stream_invoke(messages, { ...kwargs })) {
      full_response += chunk;
      console.log(chunk, { end: "", flush: true });
      yield chunk;

    }
    console.log();  // 换行

    // 保存完整对话到历史记录
    this.add_message(Message(input_text, "user"));
    this.add_message(Message(full_response, "assistant"));
    console.log(`✅ ${this.name} 流式响应完成`);

  }
  add_tool(tool) {
    /** 添加工具到Agent（便利方法） */
    if (!this.tool_registry) {
      import { ToolRegistry } from 'hello_agents';
      this.tool_registry = ToolRegistry();
      this.enable_tool_calling = true;

    }
    this.tool_registry.register_tool(tool);
    console.log(`🔧 工具 '${tool.name}' 已添加`);

  }
  has_tools() {
    /** 检查是否有可用工具 */
    return this.enable_tool_calling && this.tool_registry !== null;

  }
  remove_tool(tool_name) {
    /** 移除工具（便利方法） */
    if (this.tool_registry) {
      this.tool_registry.unregister(tool_name);
      return true;
    }
    return false;

  }
  list_tools() {
    /** 列出所有可用工具 */
    if (this.tool_registry) {
      return this.tool_registry.list_tools();
    }
    return [];
  }
}