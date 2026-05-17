/** LLM服务模块 */

import { HelloAgentsLLM } from 'hello_agents';
import { get_settings } from '//config';

// 全局LLM实例
let _llm_instance = null;


function get_llm() {
  /** 获取LLM实例(单例模式) Returns: HelloAgentsLLM实例 */
  global _llm_instance;

  if (_llm_instance === null) {
    let settings = get_settings();

    // HelloAgentsLLM会自动从环境变量读取配置
    // 包括OPENAI_API_KEY, OPENAI_BASE_URL, OPENAI_MODEL等
    let _llm_instance = HelloAgentsLLM();

    console.log(`✅ LLM服务初始化成功`);
    console.log(`   提供商: ${_llm_instance.provider}`);
    console.log(`   模型: ${_llm_instance.model}`);

  }
  return _llm_instance;


}
function reset_llm() {
  /** 重置LLM实例(用于测试或重新配置) */
  global _llm_instance;
  let _llm_instance = null;


}