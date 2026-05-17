/** 批量NPC对话生成器 */

import sys from 'sys';
import os from 'os';
import json from 'json';
import { datetime } from 'datetime';
import { Dict, Optional } from 'typing';

// 添加HelloAgents到Python路径
sys.path.unshift(path.join(path.dirname(__file__), '..', 'HelloAgents'));

import { HelloAgentsLLM } from 'hello_agents';
import { NPC_ROLES } from 'agents';

class NPCBatchGenerator {
  /** 批量生成NPC对话的生成器 核心思路: 一次LLM调用生成所有NPC的对话,降低API成本和延迟 */

  constructor() {
    /** 初始化批量生成器 */
    console.log("🎨 正在初始化批量对话生成器...");

    try {
      this.llm = HelloAgentsLLM();
      this.enabled = true;
      console.log("✅ 批量生成器初始化成功");
    } catch (e) {
      console.log(`❌ 批量生成器初始化失败: ${e}`);
      console.log("⚠️  将使用预设对话模式");
      this.llm = null;
      this.enabled = false;

    }
    this.npc_configs = NPC_ROLES;

    // 预设对话库(当LLM不可用时使用)
    this.preset_dialogues = { "morning": { "张三": "早上好!今天要继续优化那个多智能体系统的性能。", "李四": "新的一天开始了,先整理一下今天的会议安排。", "王五": "早!先来杯咖啡提提神,然后开始设计新界面。" }, "noon": { "张三": "写了一上午代码,终于把那个bug修复了!", "李四": "上午的需求评审会很顺利,下午继续推进。", "王五": "这个配色方案看起来不错,再调整一下细节。" }, "afternoon": { "张三": "下午继续写代码,这个算法还需要优化一下。", "李四": "正在准备下周的产品规划会,需求文档快完成了。", "王五": "设计稿基本完成了,等会儿发给大家看看。" }, "evening": { "张三": "今天的代码提交完成,明天继续!", "李四": "今天的工作差不多了,整理一下明天的待办事项。", "王五": "设计工作告一段落,明天再继续优化。" } };

  }
  generate_batch_dialogues(context = null) {
    /** 批量生成所有NPC的对话 Args: context: 场景上下文(如"上午工作时间"、"午餐时间"等) Returns: Dict[str, str]: NPC名称到对话内容的映射 */
    if (!this.enabled || this.llm === null) {
      // 使用预设对话
      return this._get_preset_dialogues();

    }
    try {
      // 构建批量生成提示词
      let prompt = this._build_batch_prompt(context);

      // 一次LLM调用生成所有对话
      // 使用invoke方法而不是chat方法
      let response = this.llm.invoke([ {"role": "system", "content": "你是一个游戏NPC对话生成器,擅长创作自然真实的办公室对话。"}, {"role": "user", "content": prompt} ]);

      // 解析JSON响应
      let dialogues = this._parse_response(response);

      if (dialogues) {
        console.log(`✅ 批量生成成功: ${dialogues.length}个NPC对话`);
        return dialogues;
      }
      } else {
        console.log("⚠️  解析失败,使用预设对话");
        return this._get_preset_dialogues();

    } catch (e) {
      console.log(`❌ 批量生成失败: ${e}`);
      return this._get_preset_dialogues();

    }
  }
  _build_batch_prompt(context = null) {
    /** 构建批量生成提示词 */
    // 根据时间自动推断场景
    if (context === null) {
      let context = this._get_current_context();

    }
    // 构建NPC描述
    let npc_descriptions = [];
    for (const name, cfg of this.Object.entries(npc_configs)) {
      let desc = `- ${name}(${cfg['title']}): 在${cfg['location']}${cfg['activity']},性格${cfg['personality']}`;
      npc_descriptions.push(desc);

    }
    let npc_desc_text = npc_descriptions.join("\n");

    let prompt = `请为Datawhale办公室的3个NPC生成当前的对话或行为描述。 【场景】${context} 【NPC信息】 ${npc_desc_text} 【生成要求】 1. 每个NPC生成1句话(20-40字) 2. 内容要符合角色设定、当前活动和场景氛围 3. 可以是自言自语、工作状态描述、或简单的思考 4. 要自然真实,像真实的办公室同事 5. 可以体现一些个性化特点和情绪 6. **必须严格按照JSON格式返回** 【输出格式】(严格遵守) {${"张三": "...", "李四": "...", "王五": "..."}} 【示例输出】 {${"张三": "这个bug真是见鬼了,已经调试两小时了...", "李四": "嗯,这个功能的优先级需要重新评估一下。", "王五": "这杯咖啡的拉花真不错,灵感来了!"}} 请生成(只返回JSON,不要其他内容): `;
    return prompt;

  }
  _parse_response(response) {
    /** 解析LLM响应 */
    try {
      // 尝试直接解析JSON
      let dialogues = json.loads(response);

      // 验证格式
      if (dialogues instanceof dict && all(dialogues.includes(name) for this.Object.keys(npc_configs).includes(name))) {
        return dialogues;
      }
      } else {
        console.log(`⚠️  JSON格式不正确: ${dialogues}`);
        return null;

    } catch (e) {
      // 尝试提取JSON部分
      try {
        // 查找第一个{和最后一个}
        let start = response.find('{');
        let end = response.rfind('}') + 1;

        if (start != -1 && end > start) {
          let json_str = response[start:end];
          dialogues = json.loads(json_str);

          if (dialogues instanceof dict) {
            return dialogues;
          }
        }
      }
      } catch (e) {
        // pass

      console.log(`⚠️  无法解析响应: ${response[:100]}...`);
      return null;

    }
  }
  _get_current_context() {
    /** 根据当前时间推断场景上下文 */
    let hour = datetime.now().hour;

    if (6 <= hour < 9) {
      return "清晨时分,大家陆续到达办公室,准备开始新的一天";
    } else if (9 <= hour < 12) {
      return "上午工作时间,大家都在专注工作,办公室氛围专注而忙碌";
    } else if (12 <= hour < 14) {
      return "午餐时间,大家在休息放松,聊聊天或者看看手机";
    } else if (14 <= hour < 17) {
      return "下午工作时间,继续推进项目,偶尔需要喝杯咖啡提神";
    } else if (17 <= hour < 19) {
      return "傍晚时分,准备收尾今天的工作,整理明天的计划";
    }
    } else {
      return "夜晚时分,办公室安静下来,偶尔还有人在加班";

  }
  _get_preset_dialogues() {
    /** 获取预设对话(根据时间) */
    let hour = datetime.now().hour;

    if (6 <= hour < 12) {
      let period = "morning";
    } else if (12 <= hour < 14) {
      period = "noon";
    } else if (14 <= hour < 18) {
      period = "afternoon";
    }
    } else {
      period = "evening";

    return this.(preset_dialogues[period] ?? this.preset_dialogues["morning"]);

  }
}
// 全局单例
let _batch_generator = null;

function get_batch_generator() {
  /** 获取批量生成器单例 */
  global _batch_generator;
  if (_batch_generator === null) {
    let _batch_generator = NPCBatchGenerator();
  }
  return _batch_generator;


}