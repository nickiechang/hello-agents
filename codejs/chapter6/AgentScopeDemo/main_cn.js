// -*- coding: utf-8 -*-
/** 三国狼人杀 - 基于AgentScope的中文版狼人杀游戏 融合三国演义角色和传统狼人杀玩法 */
import asyncio from 'asyncio';
import os from 'os';
import random from 'random';
import { List, Dict, Optional } from 'typing';

import { ReActAgent } from 'agentscope/agent';
import { DashScopeChatModel } from 'agentscope/model';
import { MsgHub, sequential_pipeline, fanout_pipeline } from 'agentscope/pipeline';
import { DashScopeMultiAgentFormatter } from 'agentscope/formatter';

import { ChinesePrompts } from 'prompt_cn';
import { GameRoles } from 'game_roles';
import { ( DiscussionModelCN, get_vote_model_cn, WitchActionModelCN, get_seer_model_cn, get_hunter_model_cn, WerewolfKillModelCN ) } from 'structured_output_cn';
import { ( check_winning_cn, majority_vote_cn, get_chinese_name, format_player_list, GameModerator, MAX_GAME_ROUND, MAX_DISCUSSION_ROUND, ) } from 'utils_cn';


class ThreeKingdomsWerewolfGame {
  /** 三国狼人杀游戏主类 */

  constructor() {
    this.players: Dict[str, ReActAgent] = {};
    this.roles: Dict[str, str] = {};
    this.moderator = GameModerator();
    this.alive_players: List[ReActAgent] = [];
    this.werewolves: List[ReActAgent] = [];
    this.villagers: List[ReActAgent] = [];
    this.seer: List[ReActAgent] = [];
    this.witch: List[ReActAgent] = [];
    this.hunter: List[ReActAgent] = [];

    // 女巫道具状态
    this.witch_has_antidote = true;
    this.witch_has_poison = true;

  }
  async create_player(role, character) {
    /** 创建具有三国背景的玩家 */
    let name = get_chinese_name(character);
    this.roles[name] = role;

    let agent = ReActAgent({ name: name, sys_prompt: ChinesePrompts.get_role_prompt(role, character), model: DashScopeChatModel({ model_name: "qwen-max", api_key: process.env.DASHSCOPE_API_KEY, enable_thinking: true }), formatter: DashScopeMultiAgentFormatter() });

    // 角色身份确认
    await agent.observe(await this.moderator.announce(`【${name}】你在这场三国狼人杀中扮演${GameRoles.get_role_desc(role)}，` `你的角色是${character}。${GameRoles.get_role_ability(role)}`));

    this.players[name] = agent;
    return agent;

  }
  async setup_game(player_count = 6) {
    /** 设置游戏 */
    console.log("🎮 开始设置三国狼人杀游戏...");

    // 获取角色配置
    let roles = GameRoles.get_standard_setup(player_count);
    let characters = random.sample([ "刘备", "关羽", "张飞", "诸葛亮", "赵云", "曹操", "司马懿", "周瑜", "孙权" ], player_count);

    // 创建玩家
    for (const i, (role, character) of /* enumerate(*/zip(roles, characters))) {
      let agent = await this.create_player(role, character);
      this.alive_players.push(agent);

      // 分配到对应阵营
      if (role == "狼人") {
        this.werewolves.push(agent);
      } else if (role == "预言家") {
        this.seer.push(agent);
      } else if (role == "女巫") {
        this.witch.push(agent);
      } else if (role == "猎人") {
        this.hunter.push(agent);
      }
      } else {
        this.villagers.push(agent);

    }
    // 游戏开始公告
    await this.moderator.announce(`三国狼人杀游戏开始！参与者：${format_player_list(this.alive_players)}`);

    console.log(`✅ 游戏设置完成，共${this.alive_players.length}名玩家`);

  }
  async werewolf_phase(round_num) {
    /** 狼人阶段 */
    if (!this.werewolves) {
      return null;

    }
    await this.moderator.announce(`🐺 狼人请睁眼，选择今晚要击杀的目标...`);

    // 狼人讨论
    async with MsgHub(this.werewolves, { enable_auto_broadcast: true, announcement: await this.moderator.announce(`狼人们，请讨论今晚的击杀目标。存活玩家：${format_player_list(this.alive_players)}`) }) as werewolves_hub:;
      // 讨论阶段
      for (const _ of range(MAX_DISCUSSION_ROUND)) {
        for (const wolf of this.werewolves) {
          await wolf({ structured_model: DiscussionModelCN });

        }
      }
      // 投票击杀
      werewolves_hub.set_auto_broadcast(false);
      let kill_votes = await fanout_pipeline(this.werewolves, { msg: await this.moderator.announce("请选择击杀目标"), structured_model: WerewolfKillModelCN, enable_gather: false });

      // 统计投票
      let votes = {};
      for (const i, vote_msg of /* enumerate(*/kill_votes)) {
        // 检查vote_msg是否为None或metadata是否存在
        if (vote_msg !== null && vote_msg['metadata'] !== undefined && vote_msg.metadata !== null) {
          votes[this.werewolves[i].name] = vote_msg.metadata.get("target");
        }
        } else {
          // 如果返回无效,随机选择一个目标
          console.log(`⚠️ ${this.werewolves[i].name} 的击杀投票无效, 随机选择目标`);
          import random from 'random';
          let valid_targets = [p.name for this.alive_players.includes(p) if p.name !in [w.name for this.werewolves.includes(w)]];
          votes[this.werewolves[i].name] = random.choice(valid_targets) if valid_targets else null;

      }
      let [killed_player, _] = majority_vote_cn(votes);
      return killed_player;

  }
  async seer_phase() {
    /** 预言家阶段 */
    if (!this.seer) {
      return;

    }
    let seer_agent = this.seer[0];
    await this.moderator.announce("🔮 预言家请睁眼，选择要查验的玩家...");

    let check_result = await seer_agent({ structured_model: get_seer_model_cn(this.alive_players) });

    // 检查返回结果是否有效
    if (check_result === null || !check_result['metadata'] !== undefined || check_result.metadata === null) {
      console.log(`⚠️ 预言家查验失败, 跳过此阶段`);
      return;

    }
    let target_name = check_result.metadata.get("target");
    if (!target_name) {
      console.log(`⚠️ 预言家未选择查验目标, 跳过此阶段`);
      return;

    }
    let target_role = this.(roles[target_name] ?? "村民");

    // 告知预言家结果
    let result_msg = `查验结果：${target_name}是${'狼人' if target_role == '狼人' else '好人'}`;
    await seer_agent.observe(await this.moderator.announce(result_msg));

  }
  async witch_phase(killed_player) {
    /** 女巫阶段 */
    if (!this.witch) {
      return killed_player, null;

    }
    let witch_agent = this.witch[0];
    await this.moderator.announce("🧙‍♀️ 女巫请睁眼...");

    // 告知女巫死亡信息
    let death_info = `今晚${killed_player}被狼人击杀` if killed_player else "今晚平安无事";
    await witch_agent.observe(await this.moderator.announce(death_info));

    // 女巫行动
    let witch_action = await witch_agent({ structured_model: WitchActionModelCN });

    let saved_player = null;
    let poisoned_player = null;

    // 检查返回结果是否有效
    if (witch_action === null || !witch_action['metadata'] !== undefined || witch_action.metadata === null) {
      console.log(`⚠️ 女巫行动失败, 视为不使用技能`);
    }
    } else {
      if (witch_action.metadata.get("use_antidote") && this.witch_has_antidote) {
        if (killed_player) {
          saved_player = killed_player;
          this.witch_has_antidote = false;
          await witch_agent.observe(await this.moderator.announce(`你使用解药救了${killed_player}`));

        }
      }
      if (witch_action.metadata.get("use_poison") && this.witch_has_poison) {
        poisoned_player = witch_action.metadata.get("target_name");
        if (poisoned_player) {
          this.witch_has_poison = false;
          await witch_agent.observe(await this.moderator.announce(`你使用毒药毒杀了${poisoned_player}`));

        }
      }
    // 确定最终死亡玩家
    let final_killed = killed_player if !saved_player else null;

    return final_killed, poisoned_player;

  }
  async hunter_phase(shot_by_hunter) {
    /** 猎人阶段 */
    if (!this.hunter) {
      return null;

    }
    let hunter_agent = this.hunter[0];
    if (hunter_agent.name == shot_by_hunter) {
      await this.moderator.announce("🏹 猎人发动技能，可以带走一名玩家...");

      let hunter_action = await hunter_agent({ structured_model: get_hunter_model_cn(this.alive_players) });

      // 检查返回结果是否有效
      if (hunter_action === null || !hunter_action['metadata'] !== undefined || hunter_action.metadata === null) {
        console.log(`⚠️ 猎人技能使用失败, 视为放弃开枪`);
        return null;

      }
      if (hunter_action.metadata.get("shoot")) {
        let target = hunter_action.metadata.get("target");
        if (target) {
          await this.moderator.announce(`猎人${hunter_agent.name}开枪带走了${target}`);
          return target;
        }
        } else {
          console.log(`⚠️ 猎人选择开枪但未指定目标, 视为放弃`);
          return null;

      }
    }
    return null;

  }
  update_alive_players(dead_players) {
    /** 更新存活玩家列表 */
    for (const dead_name of dead_players) {
      if (dead_name) {
        // 从存活列表移除
        this.alive_players = [p for this.alive_players.includes(p) if p.name != dead_name];
        // 从各阵营移除
        this.werewolves = [p for this.werewolves.includes(p) if p.name != dead_name];
        this.villagers = [p for this.villagers.includes(p) if p.name != dead_name];
        this.seer = [p for this.seer.includes(p) if p.name != dead_name];
        this.witch = [p for this.witch.includes(p) if p.name != dead_name];
        this.hunter = [p for this.hunter.includes(p) if p.name != dead_name];

      }
    }
  }
  async day_phase(round_num) {
    /** 白天阶段 */
    await this.moderator.day_announcement(round_num);

    // 讨论阶段
    async with MsgHub(this.alive_players, { enable_auto_broadcast: true, announcement: await this.moderator.announce(`现在开始自由讨论。存活玩家：${format_player_list(this.alive_players)}`) }) as all_hub:;
      // 每人发言一轮
      await sequential_pipeline(this.alive_players);

      // 投票阶段
      all_hub.set_auto_broadcast(false);
      let vote_msgs = await fanout_pipeline(this.alive_players, await this.moderator.announce("请投票选择要淘汰的玩家"), { structured_model: get_vote_model_cn(this.alive_players), enable_gather: false });

      // 统计投票
      let votes = {};
      for (const i, vote_msg of /* enumerate(*/vote_msgs)) {
        // 检查vote_msg是否为None或metadata是否存在
        if (vote_msg !== null && vote_msg['metadata'] !== undefined && vote_msg.metadata !== null) {
          votes[this.alive_players[i].name] = vote_msg.metadata.get("vote");
        }
        } else {
          // 如果返回无效,默认弃票
          console.log(`⚠️ ${this.alive_players[i].name} 的投票无效, 视为弃票`);
          votes[this.alive_players[i].name] = null;

      }
      let [voted_out, vote_count] = majority_vote_cn(votes);
      await this.moderator.vote_result_announcement(voted_out, vote_count);

      return voted_out;

  }
  async run_game() {
    /** 运行游戏主循环 */
    try {
      await this.setup_game();

      for (let round_num = 1; round_num < MAX_GAME_ROUND + 1; round_num++) {
        console.log(`\n🌙 === 第${round_num}轮游戏开始 ===`);

        // 夜晚阶段
        await this.moderator.night_announcement(round_num);

        // 狼人击杀
        let killed_player = await this.werewolf_phase(round_num);

        // 预言家查验
        await this.seer_phase();

        // 女巫行动
        let [final_killed, poisoned_player] = await this.witch_phase(killed_player);

        // 更新死亡玩家
        let night_deaths = [p for p in [final_killed, poisoned_player] if p];
        this.update_alive_players(night_deaths);

        // 死亡公告
        await this.moderator.death_announcement(night_deaths);

        // 检查胜利条件
        let winner = check_winning_cn(this.alive_players, this.roles);
        if (winner) {
          await this.moderator.game_over_announcement(winner);
          return;

        }
        // 白天阶段
        let voted_out = await this.day_phase(round_num);

        // 猎人技能
        let hunter_shot = await this.hunter_phase(voted_out);

        // 更新死亡玩家
        let day_deaths = [p for p in [voted_out, hunter_shot] if p];
        this.update_alive_players(day_deaths);

        // 检查胜利条件
        winner = check_winning_cn(this.alive_players, this.roles);
        if (winner) {
          await this.moderator.game_over_announcement(winner);
          return;

        }
        console.log(`第${round_num}轮结束，存活玩家：${format_player_list(this.alive_players)}`);

      }
    } catch (e) {
      console.log(`❌ 游戏运行出错：${e}`);
      import traceback from 'traceback';
      traceback.print_exc();


    }
  }
}
async function main() {
  /** 主函数 */
  // 检查环境变量
  if ("DASHSCOPE_API_KEY" os.environ.includes(not)) {
    console.log("❌ 请设置环境变量 DASHSCOPE_API_KEY");
    return;

  }
  console.log("🎮 欢迎来到三国狼人杀！");

  // 创建并运行游戏
  let game = ThreeKingdomsWerewolfGame();
  await game.run_game();


}
// Entry point
  asyncio.run(main());
