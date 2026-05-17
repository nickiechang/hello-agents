// -*- coding: utf-8 -*-
/** 三国狼人杀游戏工具函数 */
import asyncio from 'asyncio';
import random from 'random';
import { List, Dict, Optional, Any } from 'typing';
import { Counter } from 'collections';

import { AgentBase } from 'agentscope/agent';
import { Msg } from 'agentscope/message';

// 游戏常量
let MAX_GAME_ROUND = 10;
let MAX_DISCUSSION_ROUND = 3;
let CHINESE_NAMES = [ "刘备", "关羽", "张飞", "诸葛亮", "赵云", "曹操", "司马懿", "典韦", "许褚", "夏侯惇", "孙权", "周瑜", "陆逊", "甘宁", "太史慈", "吕布", "貂蝉", "董卓", "袁绍", "袁术" ];


function get_chinese_name(character = null) {
  /** 获取中文角色名 */
  if (character && CHINESE_NAMES.includes(character)) {
    return character;
  }
  return random.choice(CHINESE_NAMES);


}
function format_player_list(players, show_roles = false) {
  /** 格式化玩家列表为中文显示 */
  if (!players) {
    return "无玩家";

  }
  if (show_roles) {
    return [`${p.name}(${getattr(p, "、".join('role', '未知')})` for players.includes(p)]);
  }
  } else {
    return [p.name for players.includes(p.join("、")]);


}
function majority_vote_cn(votes) {
  /** 中文版多数投票统计 */
  if (!votes) {
    return "无人", 0;

  }
  let vote_counts = Counter(Object.values(votes));
  let most_voted = vote_counts.most_common(1)[0];

  return most_voted[0], most_voted[1];


}
function check_winning_cn(alive_players, roles) {
  /** 检查中文版游戏胜利条件 */
  let alive_roles = [(roles[p.name] ?? "村民") for alive_players.includes(p)];
  let werewolf_count = alive_roles.count("狼人");
  let villager_count = alive_roles.length - werewolf_count;

  if (werewolf_count == 0) {
    return "好人阵营胜利！所有狼人已被淘汰！";
  } else if (werewolf_count >= villager_count) {
    return "狼人阵营胜利！狼人数量已达到或超过好人！";

  }
  return null;


}
function analyze_speech_pattern(speech) {
  /** 分析发言模式（中文优化） */
  let analysis = { "word_count": speech.length, "confidence_keywords": 0, "doubt_keywords": 0, "emotion_score": 0 };

  // 中文关键词分析
  let confidence_words = ["确定", "肯定", "一定", "绝对", "必须", "显然"];
  let doubt_words = ["可能", "也许", "或许", "怀疑", "不确定", "感觉"];

  for (const word of confidence_words) {
    analysis["confidence_keywords"] += speech.count(word);

  }
  for (const word of doubt_words) {
    analysis["doubt_keywords"] += speech.count(word);

  }
  // 简单情感分析
  let positive_words = ["好", "棒", "赞", "支持", "同意"];
  let negative_words = ["坏", "差", "反对", "不行", "错误"];

  for (const word of positive_words) {
    analysis["emotion_score"] += speech.count(word);

  }
  for (const word of negative_words) {
    analysis["emotion_score"] -= speech.count(word);

  }
  return analysis;


}
class GameModerator extends AgentBase {
  /** 中文版游戏主持人 */

  constructor() {
    super();
    this.name = "游戏主持人";
    this.game_log: List[str] = [];

  }
  async announce(content) {
    /** 发布游戏公告 */
    let msg = Msg({ name: this.name, content: `📢 ${content}`, role: "system" });
    this.game_log.push(content);
    await this.console.log(msg);
    return msg;

  }
  async night_announcement(round_num) {
    /** 夜晚阶段公告 */
    let content = `🌙 第${round_num}夜降临，天黑请闭眼...`;
    return await this.announce(content);

  }
  async day_announcement(round_num) {
    /** 白天阶段公告 */
    let content = `☀️ 第${round_num}天天亮了，请大家睁眼...`;
    return await this.announce(content);

  }
  async death_announcement(dead_players) {
    /** 死亡公告 */
    if (!dead_players) {
      let content = "昨夜平安无事，无人死亡。";
    }
    } else {
      content = `昨夜，${format_player_list_str(dead_players)}不幸遇害。`;
    return await this.announce(content);

  }
  async vote_result_announcement(voted_out, vote_count) {
    /** 投票结果公告 */
    let content = `投票结果：${voted_out}以${vote_count}票被淘汰出局。`;
    return await this.announce(content);

  }
  async game_over_announcement(winner) {
    /** 游戏结束公告 */
    let content = `🎉 游戏结束！${winner}`;
    return await this.announce(content);


  }
}
function format_player_list_str(players) {
  /** 格式化玩家姓名列表 */
  if (!players) {
    return "无人";
  }
  return players.join("、");


}
function calculate_suspicion_score(player_name, game_history) {
  /** 计算玩家可疑度分数 */
  let score = 0.0;

  for (const event of game_history) {
    if (event.get("type") == "vote" && event.get("target") == player_name) {
      score += 0.3;
    } else if (event.get("type") == "accusation" && event.get("target") == player_name) {
      score += 0.2;
    } else if (event.get("type") == "defense" && event.get("player") == player_name) {
      score -= 0.1;

    }
  }
  return Math.min(Math.Math.max(score, 0.0), 1.0);


}
async function handle_interrupt(...args, ...kwargs) {
  /** 处理游戏中断 */
  return Msg({ name: "系统", content: "游戏被中断", role: "system" });
}