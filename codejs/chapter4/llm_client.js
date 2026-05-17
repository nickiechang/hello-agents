import os from 'os';
import { OpenAI } from 'openai';
import { load_dotenv } from 'dotenv';
import { List, Dict } from 'typing';

// 加载 .env 文件中的环境变量
load_dotenv();

class HelloAgentsLLM {
  /** 为本书 "Hello Agents" 定制的LLM客户端。 它用于调用任何兼容OpenAI接口的服务，并默认使用流式响应。 */
  constructor(model = null, apiKey = null, baseUrl = null, timeout = null) {
    /** 初始化客户端。优先使用传入参数，如果未提供，则从环境变量加载。 */
    this.model = model || os.getenv("LLM_MODEL_ID");
    let apiKey = apiKey || os.getenv("LLM_API_KEY");
    let baseUrl = baseUrl || os.getenv("LLM_BASE_URL");
    let timeout = timeout || parseInt(os.getenv("LLM_TIMEOUT", 60, 10));

    if (!all([this.model, apiKey, baseUrl])) {
      throw new Error("模型ID、API密钥和服务地址必须被提供或在.env文件中定义。");  // ValueError

    }
    this.client = OpenAI({ api_key: apiKey, base_url: baseUrl, timeout: timeout });

  }
  think(messages, temperature = 0) {
    /** 调用大语言模型进行思考，并返回其响应。 */
    console.log(`🧠 正在调用 ${this.model} 模型...`);
    try {
      let response = this.client.chat.completions.create({ model: this.model, messages: messages, temperature: temperature, stream: true });

      // 处理流式响应
      console.log("✅ 大语言模型响应成功:");
      let collected_content = [];
      for (const chunk of response) {
        if (!chunk.choices) {
          continue;
        }
        let content = chunk.choices[0].delta.content || "";
        console.log(content, { end: "", flush: true });
        collected_content.push(content);
      }
      console.log();  // 在流式输出结束后换行
      return collected_content.join("");

    } catch (e) {
      console.log(`❌ 调用LLM API时发生错误: ${e}`);
      return null;

    }
  }
}
// --- 客户端使用示例 ---
// Entry point
  try {
    let llmClient = HelloAgentsLLM();

    let exampleMessages = [ {"role": "system", "content": "You are a helpful assistant that writes Python code."}, {"role": "user", "content": "写一个快速排序算法"} ];

    console.log("--- 调用LLM ---");
    let responseText = llmClient.think(exampleMessages);
    if (responseText) {
      console.log("\n\n--- 完整模型响应 ---");
      console.log(responseText);

    }
  } catch (e) {
    console.log(e);
  }