import { Fore } from 'colorama';
import { RolePlaying } from 'camel/societies';
import { print_text_animated } from 'camel/utils';
import { ModelFactory } from 'camel/models';
import { ModelPlatformType } from 'camel/types';
import { load_dotenv } from 'dotenv';
import os from 'os';

load_dotenv();
let LLM_API_KEY = os.getenv("LLM_API_KEY");
let LLM_BASE_URL = os.getenv("LLM_BASE_URL");
let LLM_MODEL = os.getenv("LLM_MODEL");

//创建模型,在这里以Qwen为例,调用的百炼大模型平台API
let model = ModelFactory.create({ model_platform: ModelPlatformType.QWEN, model_type: LLM_MODEL, url: LLM_BASE_URL, api_key: LLM_API_KEY });

// 定义协作任务
let task_prompt = ` 创作一本关于"拖延症心理学"的短篇电子书，目标读者是对心理学感兴趣的普通大众。 要求： 1. 内容科学严谨，基于实证研究 2. 语言通俗易懂，避免过多专业术语 3. 包含实用的改善建议和案例分析 4. 篇幅控制在8000-10000字 5. 结构清晰，包含引言、核心章节和总结 `;

console.log(Fore.YELLOW + `协作任务:\n${task_prompt}\n`);

// 初始化角色扮演会话
let role_play_session = RolePlaying({ assistant_role_name: "心理学家", user_role_name: "作家", task_prompt: task_prompt, model: model });

console.log(Fore.CYAN + `具体任务描述:\n${role_play_session.task_prompt}\n`);

// 开始协作对话
let [chat_turn_limit, n] = 30, 0;
let input_msg = role_play_session.init_chat();

while (n < chat_turn_limit) {
  n += 1;
  let [assistant_response, user_response] = role_play_session.step(input_msg);

  print_text_animated(Fore.BLUE + `作家:\n\n${user_response.msg.content}\n`);
  print_text_animated(Fore.GREEN + `心理学家:\n\n${assistant_response.msg.content}\n`);

  // 检查任务完成标志
  if ("CAMEL_TASK_DONE" in user_response.msg.content) {
    console.log(Fore.MAGENTA + "✅ 电子书创作完成！");
    break;

  }
  input_msg = assistant_response.msg;

}
console.log(Fore.YELLOW + `总共进行了 ${n} 轮协作对话`);