/** NPC好感度管理系统 */

import sys from 'sys';
import os from 'os';

// 添加HelloAgents到Python路径
sys.path.unshift(path.join(path.dirname(__file__), '..', 'HelloAgents'));

import { SimpleAgent, HelloAgentsLLM } from 'hello_agents';
import { Dict, Optional, Tuple } from 'typing';
import json from 'json';
import re from 're';

class RelationshipManager {
  /** NPC好感度管理器 功能: - 管理NPC与玩家的好感度 (0-100) - 使用LLM分析对话情感 - 自动更新好感度 - 提供好感度等级和修饰词 */

  constructor(llm) {
    /** 初始化好感度管理器 Args: llm: HelloAgentsLLM实例 */
    this.llm = llm;

    // 存储每个NPC与玩家的好感度
    // 格式: {npc_name: {player_id: affinity_score}}
    this.affinity_scores: Dict[str, Dict[str, float]] = {};

    // 创建好感度分析Agent
    this.analyzer_agent = SimpleAgent({ name: "AffinityAnalyzer", llm: llm, system_prompt: this._create_analyzer_prompt() });

    console.log("💖 好感度管理系统已初始化");

  }
  _create_analyzer_prompt() {
    /** 创建情感分析Agent的系统提示词 */
    return `你是一个情感分析专家,负责分析对话中的情感倾向,判断是否应该改变NPC对玩家的好感度。 【任务】 分析玩家与NPC的对话,判断是否应该改变好感度,以及改变的幅度。 【分析维度】 1. **玩家态度**: 友好/中立/不友好 2. **对话内容**: 积极/中立/消极 3. **互动质量**: 深入/一般/敷衍 4. **情感倾向**: 赞美/批评/中性 【好感度变化规则】 - 赞美、感谢、请教: +3 到 +8 - 友好问候、正常交流: +1 到 +3 - 普通闲聊、中性话题: 0 - 批评、质疑、不耐烦: -3 到 -8 - 侮辱、攻击、恶意: -8 到 -15 【输出格式】(严格遵守JSON格式,不要添加任何其他文字) { "should_change": true/false, "change_amount": -15到+10之间的整数, "reason": "简短说明原因(10字以内)", "sentiment": "positive/neutral/negative" } 【示例1】 玩家: "你好,很高兴认识你!" NPC: "你好!我也很高兴认识你。" 输出: {"should_change": true, "change_amount": 5, "reason": "友好问候", "sentiment": "positive"} 【示例2】 玩家: "你这个设计太丑了!" NPC: "抱歉,我会改进的..." 输出: {"should_change": true, "change_amount": -8, "reason": "批评工作", "sentiment": "negative"} 【示例3】 玩家: "今天天气不错" NPC: "是啊,挺好的。" 输出: {"should_change": false, "change_amount": 0, "reason": "普通闲聊", "sentiment": "neutral"} 【示例4】 玩家: "你的代码写得真棒!" NPC: "谢谢!我最近在研究新技术。" 输出: {"should_change": true, "change_amount": 8, "reason": "赞美工作", "sentiment": "positive"} 【示例5】 玩家: "能教教我吗?" NPC: "当然可以!我很乐意分享。" 输出: {"should_change": true, "change_amount": 6, "reason": "请教学习", "sentiment": "positive"} 【重要】 - 只输出JSON,不要添加任何解释或其他文字 - change_amount必须是整数 - reason必须简短(10字以内) - sentiment必须是positive/neutral/negative之一 `;

  }
  get_affinity(npc_name, player_id = "player") {
    /** 获取好感度 (0-100) Args: npc_name: NPC名称 player_id: 玩家ID Returns: 好感度值 (0-100) */
    if (!this.affinity_scores.includes(npc_name)) {
      this.affinity_scores[npc_name] = {};

    }
    if (!this.affinity_scores[npc_name].includes(player_id)) {
      this.affinity_scores[npc_name][player_id] = 50.0;  // 初始好感度50

    }
    return this.affinity_scores[npc_name][player_id];

  }
  set_affinity(npc_name, affinity, player_id = "player") {
    /** 设置好感度 Args: npc_name: NPC名称 affinity: 好感度值 (0-100) player_id: 玩家ID */
    if (!this.affinity_scores.includes(npc_name)) {
      this.affinity_scores[npc_name] = {};

    }
    // 限制在0-100范围内
    let affinity = Math.max(0.0, Math.Math.min(100.0, affinity));
    this.affinity_scores[npc_name][player_id] = affinity;

  }
  analyze_and_update_affinity(npc_name, player_message, npc_response, player_id = "player") {
    /** 分析对话并更新好感度 Args: npc_name: NPC名称 player_message: 玩家消息 npc_response: NPC回复 player_id: 玩家ID Returns: 分析结果字典 */
    // 构建分析提示
    let prompt = `请分析以下对话: 玩家: ${player_message} ${npc_name}: ${npc_response} 请判断是否应该改变好感度,并给出变化量。 `;

    try {
      // 调用分析Agent
      let response = this.analyzer_agent.run(prompt);

      // 解析JSON响应
      let analysis = this._parse_analysis(response);

      if (analysis["should_change"]) {
        // 更新好感度
        let current_affinity = this.get_affinity(npc_name, player_id);
        let new_affinity = current_affinity + analysis["change_amount"];
        new_affinity = Math.max(0.0, Math.Math.min(100.0, new_affinity));  // 限制在0-100

        this.set_affinity(npc_name, new_affinity, player_id);

        // 获取好感度等级
        let old_level = this.get_affinity_level(current_affinity);
        let new_level = this.get_affinity_level(new_affinity);

        // 注意: 打印日志已移到agents.py中,避免重复输出

        return { "changed": true, "old_affinity": current_affinity, "new_affinity": new_affinity, "change_amount": analysis["change_amount"], "reason": analysis["reason"], "sentiment": (analysis["sentiment"] ?? "neutral"), "old_level": old_level, "new_level": new_level };
      }
      } else {
        return { "changed": false, "affinity": this.get_affinity(npc_name, player_id), "reason": analysis["reason"], "sentiment": (analysis["sentiment"] ?? "neutral") };

    } catch (e) {
      console.log(`❌ 好感度分析失败: ${e}`);
      import traceback from 'traceback';
      traceback.print_exc();
      return { "changed": false, "affinity": this.get_affinity(npc_name, player_id), "reason": "分析失败", "sentiment": "neutral" };

    }
  }
  _parse_analysis(response) {
    /** 解析分析结果 Args: response: LLM响应 Returns: 解析后的字典 */
    try {
      // 尝试直接解析JSON
      let analysis = json.loads(response);
      return analysis;
    } catch (e) {
      // 尝试提取JSON部分
      // 查找第一个 { 和最后一个 }
      let start = response.find('{');
      let end = response.rfind('}') + 1;

      if (start != -1 && end > start) {
        let json_str = response[start:end];
        try {
          analysis = json.loads(json_str);
          return analysis;
        } catch (e) {
          // pass

        }
      }
      // 尝试使用正则表达式提取
      // 匹配 "should_change": true/false
      let should_change_match = re.search(r'"should_change"\s*:\s*(true|false)', response, re.IGNORECASE);
      let change_amount_match = re.search(r'"change_amount"\s*:\s*(-?\d+)', response);
      let reason_match = re.search(r'"reason"\s*:\"([^".repeat(s)]+)"', response);
      let sentiment_match = re.search(r'"sentiment"\s*:\"([^".repeat(s)]+)"', response);

      if (should_change_match && change_amount_match) {
        return { "should_change": should_change_match.group(1).toLowerCase() == "true", "change_amount": parseInt(change_amount_match.group(1, 10)), "reason": reason_match.group(1) if reason_match else "未知", "sentiment": sentiment_match.group(1) if sentiment_match else "neutral" };

      }
      // 解析失败,返回默认值
      console.log(`⚠️  JSON解析失败, 使用默认值。原始响应: ${response[:100]}...`);
      return { "should_change": false, "change_amount": 0, "reason": "解析失败", "sentiment": "neutral" };

    }
  }
  get_affinity_level(affinity) {
    /** 获取好感度等级 Args: affinity: 好感度值 (0-100) Returns: 好感度等级名称 */
    if (affinity >= 80) {
      return "挚友";
    } else if (affinity >= 60) {
      return "亲密";
    } else if (affinity >= 40) {
      return "友好";
    } else if (affinity >= 20) {
      return "熟悉";
    }
    } else {
      return "陌生";

  }
  get_affinity_modifier(affinity) {
    /** 获取好感度修饰词 (用于调整对话风格) Args: affinity: 好感度值 (0-100) Returns: 对话风格修饰词 */
    if (affinity >= 80) {
      return "非常热情友好,像老朋友一样亲切,愿意分享私人话题";
    } else if (affinity >= 60) {
      return "友好热情,愿意多聊,会主动关心对方";
    } else if (affinity >= 40) {
      return "礼貌友善,正常交流,保持专业";
    } else if (affinity >= 20) {
      return "礼貌但略显生疏,回答简洁";
    }
    } else {
      return "冷淡疏离,不太愿意多说,回答简短";

  }
  get_all_affinities(player_id = "player") {
    /** 获取所有NPC的好感度信息 Args: player_id: 玩家ID Returns: 所有NPC的好感度信息 */
    let result = {};
    for (const npc_name of this.affinity_scores) {
      let affinity = this.get_affinity(npc_name, player_id);
      result[npc_name] = { "affinity": affinity, "level": this.get_affinity_level(affinity), "modifier": this.get_affinity_modifier(affinity) };
    }
    return result;


  }
}