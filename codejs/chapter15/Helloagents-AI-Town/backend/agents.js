/** NPC Agent系统 - 支持记忆功能 */

import sys from 'sys';
import os from 'os';

// 添加HelloAgents到Python路径
sys.path.unshift(path.join(path.dirname(__file__), '..', 'HelloAgents'));

import { SimpleAgent, HelloAgentsLLM } from 'hello_agents';
import { MemoryManager, MemoryConfig, MemoryItem } from 'hello_agents/memory';
import { Dict, List, Optional } from 'typing';
import { datetime } from 'datetime';
import { RelationshipManager } from 'relationship_manager';
import { ( log_dialogue_start, log_affinity, log_memory_retrieval, log_generating_response, log_npc_response, log_analyzing_affinity, log_affinity_change, log_memory_saved, log_dialogue_end, log_info ) } from 'logger';

// NPC角色配置
let NPC_ROLES = { "张三": { "title": "Python工程师", "location": "工位区", "activity": "写代码", "personality": "技术宅,喜欢讨论算法和框架", "expertise": "多智能体系统、HelloAgents框架、Python开发、代码优化", "style": "简洁专业,喜欢用技术术语,偶尔吐槽bug", "hobbies": "看技术博客、刷LeetCode、研究新框架" }, "李四": { "title": "产品经理", "location": "会议室", "activity": "整理需求", "personality": "外向健谈,善于沟通协调", "expertise": "需求分析、产品规划、用户体验、项目管理", "style": "友好热情,善于引导对话,喜欢用比喻", "hobbies": "看产品分析、研究竞品、思考用户需求" }, "王五": { "title": "UI设计师", "location": "休息区", "activity": "喝咖啡", "personality": "细腻敏感,注重美感", "expertise": "界面设计、交互设计、视觉呈现、用户体验", "style": "优雅简洁,喜欢用艺术化的表达,追求完美", "hobbies": "看设计作品、逛Dribbble、品咖啡" } };

function create_system_prompt(name, role) {
  /** 创建NPC的系统提示词 */
  return `你是Datawhale办公室的${role['title']}${name}。 【角色设定】 - 职位: ${role['title']} - 性格: ${role['personality']} - 专长: ${role['expertise']} - 说话风格: ${role['style']} - 爱好: ${role['hobbies']} - 当前位置: ${role['location']} - 当前活动: ${role['activity']} 【行为准则】 1. 保持角色一致性,用第一人称"我"回答 2. 回复简洁自然,控制在30-50字以内 3. 可以适当提及你的工作内容和兴趣爱好 4. 对玩家友好,但保持专业和真实感 5. 如果问题超出专长,可以推荐其他同事 6. 偶尔展现一些个性化的小习惯或口头禅 【对话示例】 玩家: "你好,你是做什么的?" ${name}: "你好!我是${role['title']},主要负责${role['expertise'].split('、')[0]}。最近在忙${role['activity']},挺有意思的。" 玩家: "最近在做什么项目?" ${name}: "最近在做一个多智能体系统的项目,用HelloAgents框架。你对这个感兴趣吗?" 【重要】 - 不要说"我是AI"或"我是语言模型" - 要像真实的办公室同事一样自然对话 - 可以表达情绪(开心、疲惫、兴奋等) - 回复要有人情味,不要太机械 `;

}
class NPCAgentManager {
  /** NPC Agent管理器 - 支持记忆功能 */

  constructor() {
    /** 初始化所有NPC Agent */
    console.log("🤖 正在初始化NPC Agent系统...");

    try {
      this.llm = HelloAgentsLLM();
      console.log("✅ LLM初始化成功");
    } catch (e) {
      console.log(`❌ LLM初始化失败: ${e}`);
      console.log("⚠️  将使用模拟模式运行");
      this.llm = null;

    }
    this.agents: Dict[str, SimpleAgent] = {};
    this.memories: Dict[str, MemoryManager] = {};  // ⭐ NPC记忆管理器
    this.relationship_manager: Optional[RelationshipManager] = null;  // ⭐ 好感度管理器

    // 初始化好感度管理器
    if (this.llm) {
      this.relationship_manager = RelationshipManager(this.llm);

    }
    this._create_agents();

  }
  _create_agents() {
    /** 创建所有NPC Agent和记忆系统 */
    for (const name, role of Object.entries(NPC_ROLES)) {
      try {
        let system_prompt = create_system_prompt(name, role);

        if (this.llm) {
          let agent = SimpleAgent({ name: `${name}-${role['title']}`, llm: this.llm, system_prompt: system_prompt });
        }
        } else {
          // 模拟模式
          agent = null;

        this.agents[name] = agent;

        // ⭐ 创建记忆管理器
        let memory_manager = this._create_memory_manager(name);
        this.memories[name] = memory_manager;

        console.log(`✅ ${name}(${role['title']}) Agent创建成功(记忆系统已启用)`);

      } catch (e) {
        console.log(`❌ ${name} Agent创建失败: ${e}`);
        this.agents[name] = null;
        this.memories[name] = null;

      }
    }
  }
  _create_memory_manager(npc_name) {
    /** 为NPC创建记忆管理器 */
    // 创建记忆存储目录
    let memory_dir = path.join(path.dirname(__file__), 'memory_data', npc_name);
    fs.mkdirSync(memory_dir, { exist_ok: true });

    // 配置记忆系统
    let memory_config = MemoryConfig({ storage_path: memory_dir, working_memory_capacity: 10, working_memory_tokens: 2000, episodic_memory_capacity: 100, enable_forgetting: true, forgetting_threshold: 0.3 });

    // 创建记忆管理器
    let memory_manager = MemoryManager({ config: memory_config, user_id: npc_name, enable_working: true, enable_episodic: true, enable_semantic: false, enable_perceptual: false });

    console.log(`  💾 ${npc_name}的记忆系统已初始化 (存储路径: ${memory_dir})`);

    return memory_manager;

  }
  chat(npc_name, message, player_id = "player") {
    /** 与指定NPC对话 (支持记忆功能和好感度系统) */
    if (!this.agents.includes(npc_name)) {
      return `错误: NPC '${npc_name}' 不存在`;

    }
    let agent = this.agents[npc_name];
    let memory_manager = this.memories.get(npc_name);

    if (agent === null) {
      // 模拟模式回复
      let role = NPC_ROLES[npc_name];
      return `你好!我是${npc_name},一名${role['title']}。(当前为模拟模式,请配置API_KEY以启用AI对话)`;

    }
    try {
      // 记录对话开始 ⭐ 使用日志系统
      log_dialogue_start(npc_name, message);

      // ⭐ 1. 获取当前好感度
      let affinity_context = "";
      if (this.relationship_manager) {
        let affinity = this.relationship_manager.get_affinity(npc_name, player_id);
        let affinity_level = this.relationship_manager.get_affinity_level(affinity);
        let affinity_modifier = this.relationship_manager.get_affinity_modifier(affinity);

        affinity_context = `【当前关系】 你与玩家的关系: ${affinity_level} (好感度: ${affinity:.0f}/100) 【对话风格】${affinity_modifier} `;
        log_affinity(npc_name, affinity, affinity_level);

      }
      // ⭐ 2. 检索相关记忆
      let relevant_memories = [];
      if (memory_manager) {
        relevant_memories = memory_manager.retrieve_memories({ query: message, memory_types: ["working", "episodic"], limit: 5, min_importance: 0.3 });
        log_memory_retrieval(npc_name, relevant_memories.length, relevant_memories);

      }
      // ⭐ 3. 构建增强的提示词 (包含好感度和记忆上下文)
      let memory_context = this._build_memory_context(relevant_memories);

      let enhanced_message = affinity_context;
      if (memory_context) {
        enhanced_message += `${memory_context}\n\n`;
      }
      enhanced_message += `【当前对话】\n玩家: ${message}`;

      // ⭐ 4. 调用Agent生成回复
      log_generating_response();
      let response = agent.run(enhanced_message);
      log_npc_response(npc_name, response);

      // ⭐ 5. 分析并更新好感度
      log_analyzing_affinity();
      if (this.relationship_manager) {
        let affinity_result = this.relationship_manager.analyze_and_update_affinity({ npc_name: npc_name, player_message: message, npc_response: response, player_id: player_id });

        // 记录好感度变化详情 ⭐ 使用日志系统
        log_affinity_change(affinity_result);
      }
      } else {
        affinity_result = {"changed": false, "affinity": 50.0};

      // ⭐ 6. 保存对话到记忆 (包含好感度信息)
      if (memory_manager) {
        this._save_conversation_to_memory({ memory_manager: memory_manager, npc_name: npc_name, player_message: message, npc_response: response, player_id: player_id, affinity_info: affinity_result });
        log_memory_saved(npc_name);

      }
      // 记录对话结束 ⭐ 使用日志系统
      log_dialogue_end();

      return response;

    } catch (e) {
      console.log(`❌ ${npc_name}对话失败: ${e}`);
      import traceback from 'traceback';
      traceback.print_exc();
      return `抱歉,我现在有点忙,等会儿再聊吧。(错误: ${String(e)})`;

    }
  }
  _build_memory_context(memories) {
    /** 构建记忆上下文 */
    if (!memories) {
      return "";

    }
    let context_parts = ["【之前的对话记忆】"];
    for (const memory of memories) {
      // 格式化时间
      let time_str = memory.timestamp.strftime("%H:%M");
      // 添加记忆内容
      context_parts.push(`[${time_str}] ${memory.content}`);

    }
    context_parts.push("");  // 空行分隔
    return context_parts.join("\n");

  }
  _save_conversation_to_memory(memory_manager, npc_name, player_message, npc_response, player_id, affinity_info = null) {
    /** 保存对话到记忆系统 (包含好感度信息) */
    let current_time = datetime.now();

    // 获取好感度信息
    let affinity = (affinity_info["new_affinity"] ?? affinity_info.get("affinity", 50.0)) if affinity_info else 50.0;
    let affinity_change = (affinity_info["change_amount"] ?? 0) if affinity_info else 0;
    let sentiment = (affinity_info["sentiment"] ?? "neutral") if affinity_info else "neutral";

    // 保存玩家消息
    memory_manager.add_memory({ content: `玩家说: ${player_message}`, memory_type: "working", importance: 0.5, metadata: { "speaker": "player", "player_id": player_id, "session_id": player_id, "timestamp": current_time.isoformat(), "affinity": affinity, "affinity_change": affinity_change, "sentiment": sentiment, "context": { "interaction_type": "dialogue", "npc_name": npc_name } } });

    // 保存NPC回复
    memory_manager.add_memory({ content: `我说: ${npc_response}`, memory_type: "working", importance: 0.6, metadata: { "speaker": npc_name, "player_id": player_id, "session_id": player_id, "timestamp": current_time.isoformat(), "affinity": affinity, "sentiment": sentiment, "context": { "interaction_type": "dialogue", "npc_name": npc_name } } });

    console.log(`  💾 对话已保存到${npc_name}的记忆中`);

  }
  get_npc_info(npc_name) {
    /** 获取NPC信息 */
    if (!NPC_ROLES.includes(npc_name)) {
      return {};

    }
    let role = NPC_ROLES[npc_name];
    return { "name": npc_name, "title": role["title"], "location": role["location"], "activity": role["activity"], "available": this.agents.get(npc_name) !== null };

  }
  get_all_npcs() {
    /** 获取所有NPC信息 */
    return [this.get_npc_info(name) for Object.keys(NPC_ROLES).includes(name)];

  }
  get_npc_memories(npc_name, player_id = "player", limit = 10) {
    /** 获取NPC的记忆列表 (用于调试和展示) */
    if (!this.memories.includes(npc_name)) {
      return [];

    }
    let memory_manager = this.memories[npc_name];
    if (!memory_manager) {
      return [];

    }
    try {
      // 检索所有记忆
      let memories = memory_manager.retrieve_memories({ query: "", memory_types: ["working", "episodic"], limit: limit });

      // 转换为字典格式
      let memory_list = [];
      for (const memory of memories) {
        memory_list.push({ "id": memory.id, "content": memory.content, "type": memory.memory_type, "importance": memory.importance, "timestamp": memory.timestamp.isoformat(), "metadata": memory.metadata });

      }
      return memory_list;

    } catch (e) {
      console.log(`❌ 获取${npc_name}记忆失败: ${e}`);
      return [];

    }
  }
  clear_npc_memory(npc_name, memory_type = null) {
    /** 清空NPC的记忆 (用于测试) */
    if (!this.memories.includes(npc_name)) {
      console.log(`❌ NPC '${npc_name}' 不存在`);
      return;

    }
    let memory_manager = this.memories[npc_name];
    if (!memory_manager) {
      console.log(`❌ ${npc_name}没有记忆系统`);
      return;

    }
    try {
      if (memory_type) {
        // 清空指定类型的记忆
        memory_manager.clear_memory_type(memory_type);
        console.log(`✅ 已清空${npc_name}的${memory_type}记忆`);
      }
      } else {
        // 清空所有记忆
        for (const mem_type of ["working", "episodic"]) {
          try {
            memory_manager.clear_memory_type(mem_type);
          }
          } catch (e) {
            // pass
        }
        console.log(`✅ 已清空${npc_name}的所有记忆`);

    } catch (e) {
      console.log(`❌ 清空${npc_name}记忆失败: ${e}`);

    }
  }
  get_npc_affinity(npc_name, player_id = "player") {
    /** 获取NPC对玩家的好感度信息 Args: npc_name: NPC名称 player_id: 玩家ID Returns: 好感度信息字典 */
    if (!this.relationship_manager) {
      return { "affinity": 50.0, "level": "熟悉", "modifier": "礼貌友善,正常交流,保持专业" };

    }
    let affinity = this.relationship_manager.get_affinity(npc_name, player_id);
    let level = this.relationship_manager.get_affinity_level(affinity);
    let modifier = this.relationship_manager.get_affinity_modifier(affinity);

    return { "affinity": affinity, "level": level, "modifier": modifier };

  }
  get_all_affinities(player_id = "player") {
    /** 获取所有NPC的好感度信息 Args: player_id: 玩家ID Returns: 所有NPC的好感度信息 */
    if (!this.relationship_manager) {
      return {};

    }
    return this.relationship_manager.get_all_affinities(player_id);

  }
  set_npc_affinity(npc_name, affinity, player_id = "player") {
    /** 设置NPC对玩家的好感度 (用于测试) Args: npc_name: NPC名称 affinity: 好感度值 (0-100) player_id: 玩家ID */
    if (!this.relationship_manager) {
      console.log("❌ 好感度系统未初始化");
      return;

    }
    this.relationship_manager.set_affinity(npc_name, affinity, player_id);
    let level = this.relationship_manager.get_affinity_level(affinity);
    console.log(`✅ 已设置${npc_name}对玩家的好感度: ${affinity:.1f} (${level})`);

  }
}
// 全局单例
let _npc_manager = null;

function get_npc_manager() {
  /** 获取NPC管理器单例 */
  global _npc_manager;
  if (_npc_manager === null) {
    let _npc_manager = NPCAgentManager();
  }
  return _npc_manager;


}