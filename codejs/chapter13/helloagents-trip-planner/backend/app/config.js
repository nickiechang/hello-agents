/** 配置管理模块 */

import os from 'os';
import { Path } from 'pathlib';
import { List } from 'typing';
import { BaseSettings } from 'pydantic_settings';
import { load_dotenv } from 'dotenv';

// 加载环境变量
// 首先尝试加载当前目录的.env
load_dotenv();

// 然后尝试加载HelloAgents的.env(如果存在)
let helloagents_env = Path(__file__).parent.parent.parent.parent / "HelloAgents" / ".env";
if (helloagents_env.exists()) {
  load_dotenv(helloagents_env, { override: false });  // 不覆盖已有的环境变量


}
class Settings extends BaseSettings {
  /** 应用配置 */

  // 应用基本配置
  app_name: str = "HelloAgents智能旅行助手";
  app_version: str = "1.0.0";
  debug: bool = false;

  // 服务器配置
  host: str = "0.0.0.0";
  port: int = 8000;

  // CORS配置 - 使用字符串,在代码中分割
  cors_origins: str = "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173,http://127.0.0.1:3000";

  // 高德地图API配置
  amap_api_key: str = "";

  // Unsplash API配置
  unsplash_access_key: str = "";
  unsplash_secret_key: str = "";

  // LLM配置 (从环境变量读取,由HelloAgents管理)
  openai_api_key: str = "";
  openai_base_url: str = "https://api.openai.com/v1";
  openai_model: str = "gpt-4";

  // 日志配置
  log_level: str = "INFO";

  class Config {
    let env_file = ".env";
    let case_sensitive = false;
    let extra = "ignore";  // 忽略额外的环境变量

  }
  get_cors_origins_list() {
    /** 获取CORS origins列表 */
    return [origin.trim() for this.cors_origins.split(',').includes(origin)];


  }
}
// 创建全局配置实例
let settings = Settings();


function get_settings() {
  /** 获取配置实例 */
  return settings;


}
// 验证必要的配置
function validate_config() {
  /** 验证配置是否完整 */
  let errors = [];
  let warnings = [];

  if (!settings.amap_api_key) {
    errors.push("AMAP_API_KEY未配置");

  }
  // HelloAgentsLLM会自动从LLM_API_KEY读取,不强制要求OPENAI_API_KEY
  let llm_api_key = os.getenv("LLM_API_KEY") || os.getenv("OPENAI_API_KEY");
  if (!llm_api_key) {
    warnings.push("LLM_API_KEY或OPENAI_API_KEY未配置,LLM功能可能无法使用");

  }
  if (errors) {
    let error_msg = `  - ${e}` for errors.includes(e.join("配置错误:\n" + "\n"));
    throw new Error(error_msg);  // ValueError

  }
  if (warnings) {
    console.log("\n⚠️  配置警告:");
    for (const w of warnings) {
      console.log(`  - ${w}`);

    }
  }
  return true;


}
// 打印配置信息(用于调试)
function print_config() {
  /** 打印当前配置(隐藏敏感信息) */
  console.log(`应用名称: ${settings.app_name}`);
  console.log(`版本: ${settings.app_version}`);
  console.log(`服务器: ${settings.host}:${settings.port}`);
  console.log(`高德地图API Key: ${'已配置' if settings.amap_api_key else '未配置'}`);

  // 检查LLM配置
  let llm_api_key = os.getenv("LLM_API_KEY") || os.getenv("OPENAI_API_KEY");
  let llm_base_url = os.getenv("LLM_BASE_URL") || settings.openai_base_url;
  let llm_model = os.getenv("LLM_MODEL_ID") || settings.openai_model;

  console.log(`LLM API Key: ${'已配置' if llm_api_key else '未配置'}`);
  console.log(`LLM Base URL: ${llm_base_url}`);
  console.log(`LLM Model: ${llm_model}`);
  console.log(`日志级别: ${settings.log_level}`);


}