/** 配置文件 */

import os from 'os';
import { Optional } from 'typing';

class Settings {
  /** 应用配置 */

  // API配置
  let API_TITLE = "赛博小镇 API";
  let API_VERSION = "1.0.0";
  let API_HOST = "0.0.0.0";
  let API_PORT = 8000;

  // NPC配置
  let NPC_UPDATE_INTERVAL = 30;  // NPC状态更新间隔(秒)

  // LLM配置 (从环境变量读取)
  // HelloAgents框架使用自定义LLM配置,不需要OPENAI_API_KEY
  LLM_MODEL_ID: str = os.getenv("LLM_MODEL_ID", "Qwen/Qwen2.5-72B-Instruct");
  LLM_API_KEY: Optional[str] = os.getenv("LLM_API_KEY");
  LLM_BASE_URL: str = os.getenv("LLM_BASE_URL", "https://api-inference.modelscope.cn/v1/");

  // CORS配置
  let CORS_ORIGINS = ["*"];  // 生产环境应限制具体域名

  static validate(cls) {
    /** 验证配置 */
    if (!cls.LLM_API_KEY) {
      console.log("⚠️  警告: 未设置LLM_API_KEY环境变量");
      console.log("   请在.env文件中配置LLM_API_KEY");
      console.log("   示例: LLM_API_KEY=\"your-api-key\"");
      return false;

    }
    console.log(`✅ LLM配置:`);
    console.log(`   模型: ${cls.LLM_MODEL_ID}`);
    console.log(`   服务地址: ${cls.LLM_BASE_URL}`);
    return true;

  }
}
let settings = Settings();

