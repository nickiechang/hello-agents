/** NoteTool 与 ContextBuilder 集成示例 展示如何将 NoteTool 与 ContextBuilder 集成，实现： 1. 长期项目追踪 2. 笔记检索与上下文注入 3. 基于历史笔记的连贯建议 */
import { load_dotenv } from 'dotenv';
load_dotenv();
import { SimpleAgent, HelloAgentsLLM } from 'hello_agents';
import { ContextBuilder, ContextConfig, ContextPacket } from 'hello_agents/context';
import { MemoryTool, RAGTool, NoteTool } from 'hello_agents/tools';
import { Message } from 'hello_agents/core/message';
import { datetime } from 'datetime';
import { List, Dict } from 'typing';


class ProjectAssistant extends SimpleAgent {
  /** 长期项目助手,集成 NoteTool 和 ContextBuilder */

  constructor(name, project_name, ...kwargs) {
    // 配置 LLM
    import { HelloAgentsLLM } from 'hello_agents/core/llm';
    let llm = HelloAgentsLLM();

    super({ name: name, llm: llm, ...kwargs });

    this.project_name = project_name;

    // 初始化工具
    // self.memory_tool = MemoryTool(user_id=project_name)
    // self.rag_tool = RAGTool(knowledge_base_path=f"./{project_name}_kb")
    this.note_tool = NoteTool({ workspace: `./${project_name}_notes` });

    // 初始化上下文构建器
    this.context_builder = ContextBuilder({ config: ContextConfig({ max_tokens: 4000 }) });

    this.conversation_history = [];

  }
  run(user_input, note_as_action = false) {
    /** 运行助手,自动集成笔记 */

    // 1. 从 NoteTool 检索相关笔记
    let relevant_notes = this._retrieve_relevant_notes(user_input);

    // 2. 将笔记转换为 ContextPacket
    let note_packets = this._notes_to_packets(relevant_notes);

    // 3. 构建优化的上下文
    let optimized_context = this.context_builder.build({ user_query: user_input, conversation_history: this.conversation_history, system_instructions: this._build_system_instructions(), additional_packets: note_packets });

    // 4. 调用 LLM (以 messages 数组形式传入)
    let messages = [ {"role": "system", "content": optimized_context}, {"role": "user", "content": user_input} ];
    let response = this.llm.invoke(messages);

    // 5. 如果需要,将交互记录为笔记
    if (note_as_action) {
      this._save_as_note(user_input, response);

    }
    // 6. 更新对话历史
    this._update_history(user_input, response);

    return response;

  }
  _retrieve_relevant_notes(query, limit = 3) {
    /** 检索相关笔记 */
    try {
      // 优先检索 blocker 和 action 类型的笔记
      let blockers_raw = this.note_tool.run({ "action": "list", "note_type": "blocker", "limit": 2 });

      // 通用搜索
      let search_results_raw = this.note_tool.run({ "action": "search", "query": query, "limit": limit });

      let blockers = this._ensure_list_of_dicts(blockers_raw);
      let search_results = this._ensure_list_of_dicts(search_results_raw);

      // 合并并去重
      let all_notes = {};
      for (const note of blockers + search_results) {
        if (!note instanceof dict) {
          continue;
        }
        let note_id = ( note.get("note_id") || note.get("id") || note.get("uuid") || note.get("title") || String(hash(String(note))) );
        all_notes[note_id] = note;
      }
      return Array.from(Object.values(all_notes))[:limit];

    } catch (e) {
      console.log(`[WARNING] 笔记检索失败: ${e}`);
      return [];

    }
  }
  _ensure_list_of_dicts(data) {
    /** 将 NoteTool 返回规范化为字典列表 */
    import json from 'json';
    if (data === null) {
      return [];
    }
    if (data instanceof str) {
      try {
        let data = json.loads(data);
      } catch (e) {
        return [];
      }
    }
    if (data instanceof dict) {
      // 兼容 {"items": [...]} 或单条记录
      if ("items" in data && data["items"] instanceof list) {
        return [item for data["items"].includes(item) if item instanceof dict];
      }
      return [data];
    }
    if (data instanceof list) {
      return [item for data.includes(item) if item instanceof dict];
    }
    return [];

  }
  _notes_to_packets(notes) {
    /** 将笔记转换为上下文包 */
    let packets = [];

    for (const note of notes) {
      let title = (note["title"] ?? "");
      let body = (note["content"] ?? "");
      let content = `[笔记:${title}]\n${body}`;

      // 安全解析时间戳
      let ts = null;
      for (const key of ("updated_at", "updatedAt", "time", "timestamp")) {
        if (note.includes(key)) {
          ts = note.get(key);
          break;
        }
      }
      let parsed_ts = null;
      if (ts instanceof(int, float)) {
        try {
          parsed_ts = datetime.fromtimestamp(ts);
        } catch (e) {
          parsed_ts = null;
        }
      } else if (ts instanceof str) {
        try {
          parsed_ts = datetime.fromisoformat(ts);
        } catch (e) {
          parsed_ts = null;
        }
      }
      if (parsed_ts === null) {
        parsed_ts = datetime.now();

      }
      let note_type = note.get("type") || note.get("note_type") || "note";
      let note_id = ( note.get("note_id") || note.get("id") || note.get("uuid") || title || String(hash(String(note))) );

      packets.push(ContextPacket({ content: content, timestamp: parsed_ts, token_count: content.Math.floor(length / 4), relevance_score: 0.75, metadata: { "type": "note", "note_type": note_type, "note_id": note_id } }));

    }
    return packets;

  }
  _save_as_note(user_input, response) {
    /** 将交互保存为笔记 */
    try {
      // 判断应该保存为什么类型的笔记
      if ("问题" in user_input || "阻塞" in user_input) {
        let note_type = "blocker";
      } else if ("计划" in user_input || "下一步" in user_input) {
        note_type = "action";
      }
      } else {
        note_type = "conclusion";

      this.note_tool.run({ "action": "create", "title": `${user_input[:30]}...`, "content": ` `note_type": note_type, "tags": [this.project_name, "auto_generated"] });

    } catch (e) {
      console.log(`[WARNING] 保存笔记失败: ${e}`);

    }
  }
  _build_system_instructions() {
    /** 构建系统指令 */
    return `你是 ${this.project_name} 项目的长期助手。 你的职责: 1. 基于历史笔记提供连贯的建议 2. 追踪项目进展和待解决问题 3. 在回答时引用相关的历史笔记 4. 提供具体、可操作的下一步建议 注意: - 优先关注标记为 blocker 的问题 - 在建议中说明依据来源(笔记、记忆或知识库) - 保持对项目整体进度的认识`;

  }
  _update_history(user_input, response) {
    /** 更新对话历史 */
    this.conversation_history.push(Message({ content: user_input, role: "user", timestamp: datetime.now() }));
    this.conversation_history.push(Message({ content: response, role: "assistant", timestamp: datetime.now() }));

    // 限制历史长度
    if (this.conversation_history.length > 10) {
      this.conversation_history = this.conversation_history[-10:];


    }
  }
}
function main() {
  console.log("=".repeat(80));
  console.log("NoteTool 与 ContextBuilder 集成示例");
  console.log("=".repeat(80) + "\n");

  // 使用示例
  let assistant = ProjectAssistant({ name: "项目助手", project_name: "data_pipeline_refactoring" });

  // 第一次交互:记录项目状态
  console.log("第一次交互:记录项目状态");
  let response = assistant.run("我们已经完成了数据模型层的重构,测试覆盖率达到85%。下一步计划重构业务逻辑层。", { note_as_action: true });
  console.log(`助手回答: ${response}\n`);

  // 第二次交互:提出问题
  console.log("第二次交互:提出问题");
  response = assistant.run("在重构业务逻辑层时,我遇到了依赖版本冲突的问题,该如何解决?");
  console.log(`助手回答: ${response}\n`);

  // 查看笔记摘要
  console.log("查看笔记摘要:");
  let summary = assistant.note_tool.run({"action": "summary"});
  import json from 'json';
  console.log(json.dumps(summary, { indent: 2, ensure_ascii: false }).replace("\\n", "\n"));

  console.log("\n" + "=".repeat(80));
  console.log("演示完成!");
  console.log("=".repeat(80));


}
// Entry point
  main();
