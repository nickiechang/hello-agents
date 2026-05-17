/** CodebaseMaintainer - 代码库维护助手 完整的长程智能体实现，整合: 1. ContextBuilder - 上下文管理 2. NoteTool - 结构化笔记 3. TerminalTool - 即时文件访问 4. MemoryTool - 对话记忆 关键改进：使用 Agentic 方式，让 agent 自主决定使用哪些工具 */

import { Dict, Any, List, Optional } from 'typing';
import { datetime } from 'datetime';
import json from 'json';

import { HelloAgentsLLM } from 'hello_agents';
import { FunctionCallAgent } from 'hello_agents/agents';
import { ContextBuilder, ContextConfig, ContextPacket } from 'hello_agents/context';
import { MemoryTool, NoteTool, TerminalTool } from 'hello_agents/tools';
import { ToolRegistry } from 'hello_agents/tools/registry';
import { Message } from 'hello_agents/core/message';


class CodebaseMaintainer {
  /** 代码库维护助手 - 长程智能体示例 整合 ContextBuilder + NoteTool + TerminalTool + MemoryTool 实现跨会话的代码库维护任务管理 核心特性： - Agent 自主使用工具探索代码库 - 不预定义工作流，完全基于 agent 决策 - 跨会话记忆和上下文管理 */

  constructor(project_name, codebase_path, llm = null) {
    this.project_name = project_name;
    this.codebase_path = codebase_path;
    this.session_id = `session_${datetime.now().strftime('%Y%m%d_%H%M%S')}`;

    // 初始化 LLM
    this.llm = llm || HelloAgentsLLM();

    // 初始化工具
    this.memory_tool = MemoryTool({ user_id: project_name, memory_types: ["working"] });
    this.note_tool = NoteTool({ workspace: `./${project_name}_notes` });
    this.terminal_tool = TerminalTool({ workspace: codebase_path, timeout: 60 });

    // 初始化上下文构建器
    this.context_builder = ContextBuilder({ memory_tool: this.memory_tool, rag_tool: null, config: ContextConfig({ max_tokens: 4000, reserve_ratio: 0.15, min_relevance: 0.2, enable_compression: true }) });

    // 创建工具注册表并注册工具
    this.tool_registry = ToolRegistry();
    this.tool_registry.register_tool(this.terminal_tool);
    this.tool_registry.register_tool(this.note_tool);
    this.tool_registry.register_tool(this.memory_tool);

    // 创建 Agent
    this.agent = FunctionCallAgent({ name: "CodebaseMaintainer", llm: this.llm, system_prompt: this._build_base_system_prompt(), tool_registry: this.tool_registry, enable_tool_calling: true, max_tool_iterations: 30 });

    // 对话历史
    this.conversation_history: List[Message] = [];

    // 统计信息
    this.stats = { "session_start": datetime.now(), "commands_executed": 0, "notes_created": 0, "issues_found": 0, "tool_calls": 0 };

    console.log(`✅ 代码库维护助手已初始化: ${project_name} (Agentic Mode)`);
    console.log(`📁 工作目录: ${codebase_path}`);
    console.log(`🆔 会话ID: ${this.session_id}`);
    console.log(`🔧 可用工具: ${this.tool_registry.list_tools(.join(', '))}`);

  }
  run(user_input, mode = "auto") {
    /** 运行助手（Agentic 方式） Args: user_input: 用户输入 mode: 运行模式提示（给 agent 提供方向性建议） - "auto": 自动决策是否使用工具 - "explore": 建议 agent 侧重代码探索 - "analyze": 建议 agent 侧重问题分析 - "plan": 建议 agent 侧重任务规划 Returns: str: 助手的回答 */
    console.log(`\n${'='.repeat(80)}`);
    console.log(`👤 用户: ${user_input}`);
    console.log(`${'='.repeat(80)}\n`);

    // 第一步: 检索相关笔记（为 agent 提供上下文）
    let relevant_notes = this._retrieve_relevant_notes(user_input);
    let note_packets = this._notes_to_packets(relevant_notes);

    // 第二步: 构建优化的上下文
    let context = this.context_builder.build({ user_query: user_input, conversation_history: this.conversation_history, system_instructions: this._build_system_instructions(mode), additional_packets: note_packets });

    // 第三步: 让 Agent 自主决策和使用工具
    console.log("🤖 Agent 正在思考并决定使用哪些工具...\n");

    // 更新 agent 的系统提示（包含上下文）
    this.agent.system_prompt = context;

    // 调用 agent（agent 会自主决定是否使用工具）
    let response = this.agent.run(user_input);

    // 第四步: 统计工具使用情况
    this._track_tool_usage();

    // 第五步: 更新对话历史
    this._update_history(user_input, response);

    console.log(`\n🤖 助手: ${response}\n`);
    console.log(`${'='.repeat(80)}\n`);

    return response;

  }
  _build_base_system_prompt() {
    /** 构建基础系统提示 */
    return `你是 ${this.project_name} 项目的代码库维护助手。 你的核心能力: 1. 使用 TerminalTool 探索代码库 - 你可以执行任何 shell 命令: ls, cat, grep, find, git 等 - 工作目录: ${this.codebase_path} 2. 使用 NoteTool 记录发现和任务 - 创建笔记记录重要发现 - 笔记类型: blocker(阻塞问题)、action(行动计划)、task_state(任务状态)、conclusion(结论) 3. 使用 MemoryTool 存储关键信息 - 记住重要的上下文信息 - 跨会话保持连贯性 当前会话ID: ${this.session_id} 重要原则: - 你要自主决定使用哪些工具、执行什么命令 - 探索代码库时，先了解整体结构，再深入细节 - 发现重要信息时，主动使用 NoteTool 记录 - 保持回答的专业性和实用性 `;

  }
  _track_tool_usage() {
    /** 统计工具使用情况 */
    // 从 agent 的执行历史中统计
    if (hasattr(this.agent, 'message_history')) {
      for (const msg of this.agent.message_history[-10:]) {
        if (msg.role == "tool") {
          this.stats["tool_calls"] += 1;
          // 根据工具名统计
          if ("terminal" in String(msg.content).toLowerCase() || "command" in String(msg.content).toLowerCase()) {
            this.stats["commands_executed"] += 1;
          } else if ("note" in String(msg.content).toLowerCase()) {
            if ("create" in String(msg.content).toLowerCase()) {
              this.stats["notes_created"] += 1;

            }
          }
        }
      }
    }
  }
  _retrieve_relevant_notes(query, limit = 3) {
    /** 检索相关笔记 */
    try {
      // 优先检索 blocker
      let blockers_raw = this.note_tool.run({ "action": "list", "note_type": "blocker", "limit": 2 });
      let blockers = this._normalize_note_results(blockers_raw);

      // 搜索相关笔记
      let search_results_raw = this.note_tool.run({ "action": "search", "query": query, "limit": limit });
      let search_results = this._normalize_note_results(search_results_raw);

      // 合并去重
      let all_notes = {};
      for (const note of blockers + search_results) {
        if (!note instanceof dict) {
          continue;
        }
        let note_id = note.get('note_id') || note.get('id');
        if (!note_id) {
          continue;
        }
        if (!all_notes.includes(note_id)) {
          all_notes[note_id] = note;

        }
      }
      return Array.from(Object.values(all_notes))[:limit];

    } catch (e) {
      console.log(`[WARNING] 笔记检索失败: ${e}`);
      return [];

    }
  }
  _normalize_note_results(result) {
    /** 将笔记工具的返回值转换为笔记字典列表 */
    if (!result) {
      return [];

    }
    if (result instanceof dict) {
      return [result];

    }
    if (result instanceof list) {
      return [item for result.includes(item) if item instanceof dict];

    }
    if (result instanceof str) {
      let text = result.trim();
      if (!text) {
        return [];
      }
      if (text.startsWith("{") || text.startsWith("[")) {
        try {
          let parsed = json.loads(text);
          return this._normalize_note_results(parsed);
        } catch (e) {
          return [];
        }
      }
      return [];

    }
    return [];

  }
  _notes_to_packets(notes) {
    /** 将笔记转换为上下文包 */
    let packets = [];

    for (const note of notes) {
      if (!note instanceof dict) {
        continue;
      }
      // 根据笔记类型设置不同的相关性分数
      let relevance_map = { "blocker": 0.9, "action": 0.8, "task_state": 0.75, "conclusion": 0.7 };

      let note_type = (note['type'] ?? 'general');
      let relevance = (relevance_map[note_type] ?? 0.6);

      let content = `[笔记:${(note['title'] ?? 'Untitled')}]\n类型: ${note_type}\n\n${(note['content'] ?? '')}`;
      let updated_at = note.get('updated_at');
      try {
        let note_timestamp = datetime.fromisoformat(updated_at) if updated_at else datetime.now();
      } catch (e) {
        note_timestamp = datetime.now();

      }
      packets.push(ContextPacket({ content: content, timestamp: note_timestamp, token_count: content.Math.floor(length / 4), relevance_score: relevance, metadata: { "type": "note", "note_type": note_type, "note_id": note.get('note_id') || note.get('id') } }));

    }
    return packets;

  }
  _build_system_instructions(mode) {
    /** 构建系统指令（Agentic 方式） */
    let base_instructions = this._build_base_system_prompt();

    let mode_hints = { "explore": ` 用户当前关注: 探索代码库 建议策略: - 考虑使用 TerminalTool 了解代码结构（如 find, ls, tree） - 查看关键文件（如 README, 主要模块） - 将架构信息记录到笔记方便后续查阅 `, "analyze": ` 用户当前关注: 分析代码质量 建议策略: - 考虑使用 grep 查找潜在问题（TODO, FIXME, BUG） - 分析代码复杂度和结构 - 将发现的问题记录为 blocker 或 action 笔记 `, "plan": ` 用户当前关注: 任务规划 建议策略: - 回顾历史笔记了解当前进度 - 基于已有信息制定行动计划 - 创建或更新 task_state 类型的笔记 `, "auto": ` 用户当前关注: 自由对话 建议策略: - 根据用户需求灵活决策 - 在需要时主动使用工具获取信息 - 不需要时可以直接回答 ` };

    return base_instructions + "\n" + (mode_hints[mode] ?? mode_hints["auto"]);


  }
  _update_history(user_input, response) {
    /** 更新对话历史 */
    this.conversation_history.push(Message({ content: user_input, role: "user", timestamp: datetime.now() }));
    this.conversation_history.push(Message({ content: response, role: "assistant", timestamp: datetime.now() }));

    // 限制历史长度(保留最近10轮对话)
    if (this.conversation_history.length > 20) {
      this.conversation_history = this.conversation_history[-20:];

    }
  }
  // === 便捷方法 ===

  explore(target = ".") {
    /** 探索代码库（Agentic 方式） Agent 会自主决定使用哪些命令来探索代码库 */
    return this.run(`请探索 ${target} 的代码结构，了解项目组织方式`, { mode: "explore" });

  }
  analyze(focus = "") {
    /** 分析代码质量（Agentic 方式） Agent 会自主决定如何分析代码质量 */
    let query = `请分析代码质量` + (`，重点关注${focus}` if focus else "");
    return this.run(query, { mode: "analyze" });

  }
  plan_next_steps() {
    /** 规划下一步任务（Agentic 方式） Agent 会查看历史笔记并规划下一步 */
    return this.run("根据我们之前的分析和当前进度，规划下一步任务", { mode: "plan" });

  }
  execute_command(command) {
    /** 执行终端命令 */
    let result = this.terminal_tool.run({"command": command});
    this.stats["commands_executed"] += 1;
    return result;

  }
  create_note(title, content, note_type = "general", tags = null) {
    /** 创建笔记 */
    let result = this.note_tool.run({ "action": "create", "title": title, "content": content, "note_type": note_type, "tags": tags || [this.project_name] });
    this.stats["notes_created"] += 1;
    return result;

  }
  get_stats() {
    /** 获取统计信息 */
    let duration = (datetime.now() - this.stats["session_start"]).total_seconds();

    // 获取笔记摘要
    try {
      let note_summary = this.note_tool.run({"action": "summary"});
    }
    } catch (e) {
      note_summary = {};

    return { "session_info": { "session_id": this.session_id, "project": this.project_name, "duration_seconds": duration }, "activity": { "commands_executed": this.stats["commands_executed"], "notes_created": this.stats["notes_created"], "issues_found": this.stats["issues_found"] }, "notes": note_summary };

  }
  generate_report(save_to_file = true) {
    /** 生成会话报告 */
    let report = this.get_stats();

    if (save_to_file) {
      let report_file = `maintainer_report_${this.session_id}.json`;
      // with open(report_file, 'w', { encoding: 'utf-8' }) as f
      {
        json.dump(report, f, { ensure_ascii: false, indent: 2, default: str });
      }
      report["report_file"] = report_file;
      console.log(`📄 报告已保存: ${report_file}`);

    }
    return report;


  }
}
function main() {
  /** 主函数 - 演示 CodebaseMaintainer 的使用（Agentic 版本） 在这个版本中： - Agent 自主决定使用哪些工具 - 不预定义工作流 - Agent 根据需求灵活探索代码库 */
  console.log("=".repeat(80));
  console.log("CodebaseMaintainer 演示（Agentic 版本）");
  console.log("=".repeat(80) + "\n");

  // 初始化助手
  let maintainer = CodebaseMaintainer({ project_name: "my_flask_app", codebase_path: "./my_flask_app", llm: HelloAgentsLLM() });

  // 探索代码库（Agent 自主决定如何探索）
  console.log("\n### 探索代码库（Agent 自主探索）###");
  let response = maintainer.explore();

  // 分析代码质量（Agent 自主决定分析方法）
  console.log("\n### 分析代码质量（Agent 自主分析）###");
  response = maintainer.analyze();

  // 规划下一步（Agent 基于历史信息规划）
  console.log("\n### 规划下一步任务（Agent 自主规划）###");
  response = maintainer.plan_next_steps();

  // 生成报告
  console.log("\n### 生成会话报告 ###");
  let report = maintainer.generate_report();
  console.log(json.dumps(report, { indent: 2, ensure_ascii: false }));

  console.log("\n" + "=".repeat(80));
  console.log("演示完成!");
  console.log("=".repeat(80));


}
// Entry point
  main();
