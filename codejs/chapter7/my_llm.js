// my_llm.py
import os from 'os';
import { Optional } from 'typing';
import { OpenAI } from 'openai';
import { HelloAgentsLLM } from 'hello_agents';

class MyLLM extends HelloAgentsLLM {
  constructor(model = null, api_key = null, base_url = null, provider = "auto", ...kwargs) {
    // 检查provider是否为我们想处理的'modelscope'
    if (provider == "modelscope") {
      console.log("正在使用自定义的 ModelScope Provider");
      this.provider = "modelscope";

      // 解析 ModelScope 的凭证
      this.api_key = api_key || os.getenv("MODELSCOPE_API_KEY");
      this.base_url = base_url || "https://api-inference.modelscope.cn/v1/";

      // 验证凭证是否存在
      if (!this.api_key) {
        throw new Error("ModelScope API key !found. Please set MODELSCOPE_API_KEY environment variable.");  // ValueError

      }
      // 设置默认模型和其他参数
      this.model = model || os.getenv("LLM_MODEL_ID") || "Qwen/Qwen2.5-VL-72B-Instruct";
      this.temperature = (kwargs['temperature'] ?? 0.7);
      this.max_tokens = kwargs.get('max_tokens');
      this.timeout = (kwargs['timeout'] ?? 60);

      // 使用获取的参数创建OpenAI客户端实例
      this._client = OpenAI({ api_key: this.api_key, base_url: this.base_url, timeout: this.timeout });

    }
    } else {
      // 如果不是 modelscope, 则完全使用父类的原始逻辑来处理
      super({ model: model, api_key: api_key, base_url: base_url, provider: provider, ...kwargs });

  }
}