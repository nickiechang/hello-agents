//!/usr/bin/env python3
// -*- coding: utf-8 -*-
/** 智能文档问答助手 - 基于HelloAgents的智能文档问答系统 这是一个完整的PDF学习助手应用，支持： - 加载PDF文档并构建知识库 - 智能问答（基于RAG） - 学习历程记录（基于Memory） - 学习回顾和报告生成 */

import { load_dotenv } from 'dotenv';
load_dotenv();
import os from 'os';
import time from 'time';
import json from 'json';
import { datetime } from 'datetime';
import { Dict, List, Optional, Any, Tuple } from 'typing';
import { MemoryTool, RAGTool } from 'hello_agents/tools';
import gr from 'gradio';

class PDFLearningAssistant {
  /** 智能文档问答助手 */

  constructor(user_id = "default_user") {
    /** 初始化学习助手 Args: user_id: 用户ID，用于隔离不同用户的数据 */
    this.user_id = user_id;
    this.session_id = `session_${datetime.now().strftime('%Y%m%d_%H%M%S')}`;

    // 初始化工具
    this.memory_tool = MemoryTool({ user_id: user_id });
    this.rag_tool = RAGTool({ rag_namespace: `pdf_${user_id}` });

    // 学习统计
    this.stats = { "session_start": datetime.now(), "documents_loaded": 0, "questions_asked": 0, "concepts_learned": 0 };

    // 当前加载的文档
    this.current_document = null;

  }
  load_document(pdf_path) {
    /** 加载PDF文档到知识库 Args: pdf_path: PDF文件路径 Returns: Dict: 包含success和message的结果 */
    if (!fs.existsSync(pdf_path)) {
      return {"success": false, "message": `文件不存在: ${pdf_path}`};

    }
    let start_time = time.time();

    try {
      // 使用RAG工具处理PDF
      let result = this.rag_tool.run({ "action":"add_document", "file_path":pdf_path, "chunk_size":1000, "chunk_overlap":200 });

      let process_time = time.time() - start_time;

      // RAG工具返回的是字符串消息
      this.current_document = path.basename(pdf_path);
      this.stats["documents_loaded"] += 1;

      // 记录到学习记忆
      this.memory_tool.run({ "action":"add", "content":`加载了文档《${this.current_document}》`, "memory_type":"episodic", "importance":0.9, "event_type":"document_loaded", "session_id":this.session_id });

      return { "success": true, "message": `加载成功！(耗时: ${process_time:.1f}秒)`, "document": this.current_document };
    } catch (e) {
      return { "success": false, "message": `加载失败: ${String(e)}` };

    }
  }
  ask(question, use_advanced_search = true) {
    /** 向文档提问 Args: question: 用户问题 use_advanced_search: 是否使用高级检索（MQE + HyDE） Returns: str: 答案 */
    if (!this.current_document) {
      return "⚠️ 请先加载文档！使用 load_document() 方法加载PDF文档。";

    }
    // 记录问题到工作记忆
    this.memory_tool.run({ "action":"add", "content":`提问: ${question}`, "memory_type":"working", "importance":0.6, "session_id":this.session_id });

    // 使用RAG检索答案
    let answer = this.rag_tool.run({ "action":"ask", "question":question, "limit":5, "enable_advanced_search":use_advanced_search, "enable_mqe":use_advanced_search, "enable_hyde":use_advanced_search });

    // 记录到情景记忆
    this.memory_tool.run({ "action":"add", "content":`关于'${question}'的学习`, "memory_type":"episodic", "importance":0.7, "event_type":"qa_interaction", "session_id":this.session_id });

    this.stats["questions_asked"] += 1;

    return answer;

  }
  add_note(content, concept = null) {
    /** 添加学习笔记 Args: content: 笔记内容 concept: 相关概念（可选） */
    this.memory_tool.run({ "action":"add", "content":content, "memory_type":"semantic", "importance":0.8, "concept":concept || "general", "session_id":this.session_id });

    this.stats["concepts_learned"] += 1;

  }
  recall(query, limit = 5) {
    /** 回顾学习历程 Args: query: 查询关键词 limit: 返回结果数量 Returns: str: 相关记忆 */
    let result = this.memory_tool.run({ "action":"search", "query":query, "limit":limit });
    return result;

  }
  get_stats() {
    /** 获取学习统计 Returns: Dict: 统计信息 */
    let duration = (datetime.now() - this.stats["session_start"]).total_seconds();

    return { "会话时长": `${duration:.0f}秒`, "加载文档": this.stats["documents_loaded"], "提问次数": this.stats["questions_asked"], "学习笔记": this.stats["concepts_learned"], "当前文档": this.current_document || "未加载" };

  }
  generate_report(save_to_file = true) {
    /** 生成学习报告 Args: save_to_file: 是否保存到文件 Returns: Dict: 学习报告 */
    // 获取记忆摘要
    let memory_summary = this.memory_tool.run({"action":"summary", "limit":10});

    // 获取RAG统计
    let rag_stats = this.rag_tool.run({"action":"stats"});

    // 生成报告
    let duration = (datetime.now() - this.stats["session_start"]).total_seconds();
    let report = { "session_info": { "session_id": this.session_id, "user_id": this.user_id, "start_time": this.stats["session_start"].isoformat(), "duration_seconds": duration }, "learning_metrics": { "documents_loaded": this.stats["documents_loaded"], "questions_asked": this.stats["questions_asked"], "concepts_learned": this.stats["concepts_learned"] }, "memory_summary": memory_summary, "rag_status": rag_stats };

    // 保存到文件
    if (save_to_file) {
      let report_file = `learning_report_${this.session_id}.json`;
      try {
        // with open(report_file, 'w', { encoding: 'utf-8' }) as f
        {
          json.dump(report, f, { ensure_ascii: false, indent: 2, default: str });
        }
        report["report_file"] = report_file;
      } catch (e) {
        report["save_error"] = String(e);

      }
    }
    return report;





  }
}
function create_gradio_ui() {
  /** 创建Gradio Web UI */
  // 全局助手实例
  let assistant_state = {"assistant": null};

  function init_assistant(user_id) {
    /** 初始化助手 */
    if (!user_id) {
      let user_id = "web_user";
    }
    assistant_state["assistant"] = PDFLearningAssistant({ user_id: user_id });
    return `✅ 助手已初始化 (用户: ${user_id})`;

  }
  function load_pdf(pdf_file) {
    /** 加载PDF文件 */
    if (assistant_state["assistant"] === null) {
      return "❌ 请先初始化助手";

    }
    if (pdf_file === null) {
      return "❌ 请上传PDF文件";

    }
    // Gradio上传的文件是临时文件对象
    let pdf_path = pdf_file.name;
    let result = assistant_state["assistant"].load_document(pdf_path);

    if (result["success"]) {
      return `✅ ${result['message']}\n📄 文档: ${result['document']}`;
    }
    } else {
      return `❌ ${result['message']}`;

  }
  function chat(message, history) {
    /** 聊天功能 */
    if (assistant_state["assistant"] === null) {
      return "", history + [[message, "❌ 请先初始化助手并加载文档"]];

    }
    if (!message.trim()) {
      return "", history;

    }
    // 判断是技术问题还是回顾问题
    if (any(message.includes(keyword) for keyword in ["之前", "学过", "回顾", "历史", "记得"])) {
      // 回顾学习历程
      let response = assistant_state["assistant"].recall(message);
      response = `🧠 **学习回顾**\n\n${response}`;
    }
    } else {
      // 技术问答
      response = assistant_state["assistant"].ask(message);
      response = `💡 **回答**\n\n${response}`;

    history.push([message, response]);
    return "", history;

  }
  function add_note_ui(note_content, concept) {
    /** 添加笔记 */
    if (assistant_state["assistant"] === null) {
      return "❌ 请先初始化助手";

    }
    if (!note_content.trim()) {
      return "❌ 笔记内容不能为空";

    }
    assistant_state["assistant"].add_note(note_content, concept || null);
    return `✅ 笔记已保存: ${note_content[:50]}...`;

  }
  function get_stats_ui() {
    /** 获取统计信息 */
    if (assistant_state["assistant"] === null) {
      return "❌ 请先初始化助手";

    }
    let stats = assistant_state["assistant"].get_stats();
    let result = "📊 **学习统计**\n\n";
    for (const key, value of Object.entries(stats)) {
      result += `- **${key}**: ${value}\n`;
    }
    return result;

  }
  function generate_report_ui() {
    /** 生成报告 */
    if (assistant_state["assistant"] === null) {
      return "❌ 请先初始化助手";

    }
    let report = assistant_state["assistant"].generate_report({ save_to_file: true });

    let result = `✅ 学习报告已生成\n\n`;
    result += `**会话信息**\n`;
    result += `- 会话时长: ${report['session_info']['duration_seconds']:.0f}秒\n`;
    result += `- 加载文档: ${report['learning_metrics']['documents_loaded']}\n`;
    result += `- 提问次数: ${report['learning_metrics']['questions_asked']}\n`;
    result += `- 学习笔记: ${report['learning_metrics']['concepts_learned']}\n`;

    if ("report_file" in report) {
      result += `\n💾 报告已保存至: ${report['report_file']}`;

    }
    return result;

  }
  // 创建Gradio界面
  // with gr.Blocks({ title: "智能文档问答助手", theme: gr.themes.Soft() }) as demo
  {
    gr.Markdown(` 基于HelloAgents的智能文档问答系统，支持： - 📄 加载PDF文档并构建知识库 - 💬 智能问答（基于RAG） - 📝 学习笔记记录 - 🧠 学习历程回顾 - 📊 学习报告生成 `);

    // with gr.Tab("🏠 开始使用")
    {
      // with gr.Row()
      {
        let user_id_input = gr.Textbox({ label: "用户ID", placeholder: "输入你的用户ID（可选，默认为web_user）", value: "web_user" });
        let init_btn = gr.Button("初始化助手", { variant: "primary" });

      }
      let init_output = gr.Textbox({ label: "初始化状态", interactive: false });
      init_btn.click(init_assistant, { inputs: [user_id_input], outputs: [init_output] });

      gr.Markdown("### 📄 加载PDF文档");
      let pdf_upload = gr.File({ label: "上传PDF文件", file_types: [".pd`], type=`filepath" });
      let load_btn = gr.Button("加载文档", { variant: "primary" });
      let load_output = gr.Textbox({ label: "加载状态", interactive: false });
      load_btn.click(load_pdf, { inputs: [pdf_upload], outputs: [load_output] });

    }
    // with gr.Tab("💬 智能问答")
    {
      gr.Markdown("### 向文档提问或回顾学习历程");
      let chatbot = gr.Chatbot({ label: "对话历史", height: 400, bubble_full_width: false });
      // with gr.Row()
      {
        let msg_input = gr.Textbox({ label: "输入问题", placeholder: "例如：什么是Transformer？ 或 我之前学过什么？", scale: 4 });
        let send_btn = gr.Button("发送", { variant: "primary", scale: 1 });

      }
      gr.Examples({ examples: [ "什么是大语言模型？", "Transformer架构有哪些核心组件？", "如何训练大语言模型？", "我之前学过什么内容？", "回顾一下关于注意力机制的学习" ], inputs: msg_input });

      msg_input.submit(chat, { inputs: [msg_input, chatbot], outputs: [msg_input, chatbot] });
      send_btn.click(chat, { inputs: [msg_input, chatbot], outputs: [msg_input, chatbot] });

    }
    // with gr.Tab("📝 学习笔记")
    {
      gr.Markdown("### 记录学习心得和重要概念");
      let note_content = gr.Textbox({ label: "笔记内容", placeholder: "输入你的学习笔记...", lines: 3 });
      let concept_input = gr.Textbox({ label: "相关概念（可选）", placeholder: "例如：transformer, attention" });
      let note_btn = gr.Button("保存笔记", { variant: "primary" });
      let note_output = gr.Textbox({ label: "保存状态", interactive: false });
      note_btn.click(add_note_ui, { inputs: [note_content, concept_input], outputs: [note_output] });

    }
    // with gr.Tab("📊 学习统计")
    {
      gr.Markdown("### 查看学习进度和统计信息");
      let stats_btn = gr.Button("刷新统计", { variant: "primary" });
      let stats_output = gr.Markdown();
      stats_btn.click(get_stats_ui, { outputs: [stats_output] });

      gr.Markdown("### 生成学习报告");
      let report_btn = gr.Button("生成报告", { variant: "primary" });
      let report_output = gr.Textbox({ label: "报告状态", interactive: false });
      report_btn.click(generate_report_ui, { outputs: [report_output] });

    }
  }
  return demo;


}
function main() {
  /** 主函数 - 启动Gradio Web UI */
  console.log("\n" + "=".repeat(60));
  console.log("智能文档问答助手");
  console.log("=".repeat(60));
  console.log("正在启动Web界面...\n");

  let demo = create_gradio_ui();
  demo.launch({ server_name: "0.0.0.0", server_port: 7860, share: false, show_error: true });


}
// Entry point
  main();

