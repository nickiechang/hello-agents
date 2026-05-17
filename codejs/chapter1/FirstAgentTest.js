let AGENT_SYSTEM_PROMPT = ` 你是一个智能旅行助手。你的任务是分析用户的请求，并使用可用工具一步步地解决问题。 - \`get_weather(city: str)\`: 查询指定城市的实时天气。 - \`get_attraction(city: str, weather: str)\`: 根据城市和天气搜索推荐的旅游景点。 你的每次回复必须严格遵循以下格式，包含一对Thought和Action： Thought: [你的思考过程和下一步计划] Action: [你要执行的具体行动] Action的格式必须是以下之一： 1. 调用工具：function_name({ arg_name: "arg_value" }) 2. 结束任务：Finish[最终答案] - 每次只输出一对Thought-Action - Action必须在同一行，不要换行 - 当收集到足够信息可以回答用户问题时，必须使用 Action: Finish[最终答案] 格式结束 请开始吧！ `;


import requests from 'requests';

function get_weather(city) {
  /** 通过调用 wttr.in API 查询真实的天气信息。 */
  // API端点，我们请求JSON格式的数据
  let url = `https://wttr.in/${city}?format=j1`;

  try {
    // 发起网络请求
    let response = requests.get(url);
    // 检查响应状态码是否为200 (成功)
    response.raise_for_status();
    // 解析返回的JSON数据
    let data = response.json();

    // 提取当前天气状况
    let current_condition = data['current_condition'][0];
    let weather_desc = current_condition['weatherDesc'][0]['value'];
    let temp_c = current_condition['temp_C'];

    // 格式化成自然语言返回
    return `${city}当前天气：${weather_desc}，气温${temp_c}摄氏度`;

  } catch (e) {
    // 处理网络错误
    return `错误：查询天气时遇到网络问题 - ${e}`;
  } catch (e) {
    // 处理数据解析错误
    return `错误：解析天气数据失败，可能是城市名称无效 - ${e}`;



  }
}
import os from 'os';
import { TavilyClient } from 'tavily';

function get_attraction(city, weather) {
  /** 根据城市和天气，使用Tavily Search API搜索并返回优化后的景点推荐。 */

  // 从环境变量或主程序配置中获取API密钥
  let api_key = process.env.TAVILY_API_KEY;  // 推荐方式
  // 或者，我们可以在主循环中传入，如此处代码所示

  if (!api_key) {
    return "错误：未配置TAVILY_API_KEY。";

  }
  // 2. 初始化Tavily客户端
  let tavily = TavilyClient({ api_key: api_key });

  // 3. 构造一个精确的查询
  let query = `'${city}' 在'${weather}'天气下最值得去的旅游景点推荐及理由`;

  try {
    // 4. 调用API，include_answer=True会返回一个综合性的回答
    let response = tavily.search({ query: query, search_depth: "basic", include_answer: true });

    // 5. Tavily返回的结果已经非常干净，可以直接使用
    // response['answer'] 是一个基于所有搜索结果的总结性回答
    if (response.get("answer")) {
      return response["answer"];

    }
    // 如果没有综合性回答，则格式化原始结果
    let formatted_results = [];
    for (const result of (response["results"] ?? [])) {
      formatted_results.push(`- ${result['title']}: ${result['content']}`);

    }
    if (!formatted_results) {
       return "抱歉，没有找到相关的旅游景点推荐。";

    }
    return formatted_results.join("根据搜索，为您找到以下信息：\n" + "\n");

  } catch (e) {
    return `错误：执行Tavily搜索时出现问题 - ${e}`;


  }
}
// 将所有工具函数放入一个字典，方便后续调用
let available_tools = { "get_weather": get_weather, "get_attraction": get_attraction, };

import { OpenAI } from 'openai';

class OpenAICompatibleClient {
  /** 一个用于调用任何兼容OpenAI接口的LLM服务的客户端。 */
  constructor(model, api_key, base_url) {
    this.model = model;
    this.client = OpenAI({ api_key: api_key, base_url: base_url });

  }
  generate(prompt, system_prompt) {
    /** 调用LLM API来生成回应。 */
    console.log("正在调用大语言模型...");
    try {
      let messages = [ {'role': 'system', 'content': system_prompt}, {'role': 'user', 'content': prompt} ];
      let response = this.client.chat.completions.create({ model: this.model, messages: messages, stream: false });
      let answer = response.choices[0].message.content;
      console.log("大语言模型响应成功。");
      return answer;
    } catch (e) {
      console.log(`调用LLM API时发生错误: ${e}`);
      return "错误：调用语言模型服务时出错。";

    }
  }
}
import re from 're';

// --- 1. 配置LLM客户端 ---
// 请根据您使用的服务，将这里替换成对应的凭证和地址
let API_KEY = "YOUR_API_KEY";
let BASE_URL = "YOUR_BASE_URL";
let MODEL_ID = "YOUR_MODEL_ID";
process.env.TAVILY_API_KEY = "YOUR_TAVILY_API_KEY";

let llm = OpenAICompatibleClient({ model: MODEL_ID, api_key: API_KEY, base_url: BASE_URL });

// --- 2. 初始化 ---
let user_prompt = "你好，请帮我查询一下今天北京的天气，然后根据天气推荐一个合适的旅游景点。";
let prompt_history = [`用户请求: ${user_prompt}`];

console.log(`用户输入: ${user_prompt}\n` + "=".repeat(40));

// --- 3. 运行主循环 ---
for (let i = 0; i < 5; i++) {
  console.log(`--- 循环 ${i+1} ---\n`);

  // 3.1. 构建Prompt
  let full_prompt = prompt_history.join("\n");

  // 3.2. 调用LLM进行思考
  let llm_output = llm.generate(full_prompt, { system_prompt: AGENT_SYSTEM_PROMPT });
  // 模型可能会输出多余的Thought-Action，需要截断
  let match = re.search(r'(Thought:.*?Action:.*?)(?=\n\s*(?:Thought:|Action:|Observation:)|\Z)', llm_output, re.DOTALL);
  if (match) {
    let truncated = match.group(1).trim();
    if (truncated != llm_output.trim()) {
      llm_output = truncated;
      console.log("已截断多余的 Thought-Action 对");
    }
  }
  console.log(`模型输出:\n${llm_output}\n`);
  prompt_history.push(llm_output);

  // 3.3. 解析并执行行动
  let action_match = re.search(r"Action: (.*)", llm_output, re.DOTALL);
  if (!action_match) {
    let observation = "错误: 未能解析到 Action 字段。请确保你的回复严格遵循 'Thought: ... Action: ...' 的格式。";
    let observation_str = `Observation: ${observation}`;
    console.log(`${observation_str}\n` + "=".repeat(40));
    prompt_history.push(observation_str);
    continue;
  }
  let action_str = action_match.group(1).trim();

  if (action_str.startsWith("Finish")) {
    let final_answer = re.match(r"Finish\[(.*)\]", action_str).group(1);
    console.log(`任务完成，最终答案: ${final_answer}`);
    break;

  }
  let tool_name = re.search(r"(\w+)\(", action_str).group(1);
  let args_str = re.search(r"\((.*)\)", action_str).group(1);
  let kwargs = dict(re.findall(r'(\w+)="([^"]*)"', args_str));

  if (available_tools.includes(tool_name)) {
    observation = available_tools[tool_name](**kwargs);
  }
  } else {
    observation = `错误：未定义的工具 '${tool_name}'`;

  // 3.4. 记录观察结果
  observation_str = `Observation: ${observation}`;
  console.log(`${observation_str}\n` + "=".repeat(40));
  prompt_history.push(observation_str);

}