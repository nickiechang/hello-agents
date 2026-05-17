//!/usr/bin/env python3
// -*- coding: utf-8 -*-
/** 代码示例 09: 四种记忆类型深度解析 详细展示WorkingMemory、EpisodicMemory、SemanticMemory、PerceptualMemory的实现特点 */

import { load_dotenv } from 'dotenv';
load_dotenv();
import os from 'os';
import time from 'time';
import hashlib from 'hashlib';
import { datetime, timedelta } from 'datetime';
import { List, Dict, Any, Optional } from 'typing';
import { MemoryTool } from 'hello_agents/tools';

class MemoryTypesDeepDive {
  /** 四种记忆类型深度解析演示类 */

  constructor() {
    this.setup_memory_systems();

  }
  setup_memory_systems() {
    /** 设置不同的记忆系统 */
    console.log("🧠 四种记忆类型深度解析");
    console.log("=".repeat(60));

    // 创建专门的记忆工具实例
    this.working_memory_tool = MemoryTool({ user_id: "working_memory_user", memory_types: ["working"] });

    this.episodic_memory_tool = MemoryTool({ user_id: "episodic_memory_user", memory_types: ["episodic"] });

    this.semantic_memory_tool = MemoryTool({ user_id: "semantic_memory_user", memory_types: ["semantic"] });

    this.perceptual_memory_tool = MemoryTool({ user_id: "perceptual_memory_user", memory_types: ["perceptual"] });

    console.log("✅ 四种记忆系统初始化完成");

  }
  demonstrate_working_memory() {
    /** 演示工作记忆的特点 */
    console.log("\n💭 工作记忆 (Working Memory) 深度解析");
    console.log("-".repeat(60));

    console.log("🔍 工作记忆特点:");
    console.log("• ⚡ 访问速度极快（纯内存存储）");
    console.log("• 📏 容量有限（默认50条记忆）");
    console.log("• ⏰ 自动过期（TTL机制）");
    console.log("• 🔄 适合临时信息存储");

    // 演示容量限制
    console.log(`\n1. 容量限制演示:`);
    console.log("添加大量临时记忆，观察容量管理...");

    for (let i = 0; i < 8; i++) {
      let content = `临时工作记忆 ${i+1}: 当前正在处理任务步骤 ${i+1}`;
      let result = this.working_memory_tool.run({"action":"add", "content":content, "memory_type":"working", "importance":0.3 + (i * 0.1), "task_step":i+1});
      console.log(`  添加记忆 ${i+1}: ${result}`);

    }
    // 检查当前状态
    let stats = this.working_memory_tool.run({"action":"stats"});
    console.log(`\n当前工作记忆状态: ${stats}`);

    // 演示TTL机制
    console.log(`\n2. TTL（生存时间）机制演示:`);

    // 添加一些带时间戳的记忆
    let current_time = datetime.now();

    // 模拟不同时间的记忆
    let time_memories = [ ("刚刚的想法", 0, 0.8), ("5分钟前的任务", 5, 0.6), ("10分钟前的提醒", 10, 0.4), ("很久以前的笔记", 30, 0.2) ];

    for (const content, minutes_ago, importance of time_memories) {
      // 这里我们模拟时间差异
      result = this.working_memory_tool.run({"action":"add", "content":content, "memory_type":"working", "importance":importance, "simulated_age_minutes":minutes_ago});
      console.log(`  添加记忆: ${content} (模拟 ${minutes_ago} 分钟前)`);

    }
    // 演示快速检索
    console.log(`\n3. 快速检索演示:`);

    let search_queries = ["任务", "想法", "提醒"];

    for (const query of search_queries) {
      let start_time = time.time();
      let results = this.working_memory_tool.run({"action":"search", "query":query, "memory_type":"working", "limit":3});
      let search_time = time.time() - start_time;
      console.log(`  查询 '${query}': ${search_time:.4f}秒`);
      console.log(`    结果: ${results[:100]}...`);

    }
    // 演示自动清理
    console.log(`\n4. 自动清理机制:`);

    // 获取清理前的统计
    let before_stats = this.working_memory_tool.run({"action":"stats"});
    console.log(`清理前: ${before_stats}`);

    // 触发清理（通过遗忘低重要性记忆）
    let forget_result = this.working_memory_tool.run({"action":"forget", "strategy":"importance_based", "threshold":0.4});
    console.log(`清理结果: ${forget_result}`);

    // 获取清理后的统计
    let after_stats = this.working_memory_tool.run({"action":"stats"});
    console.log(`清理后: ${after_stats}`);

  }
  demonstrate_episodic_memory() {
    /** 演示情景记忆的特点 */
    console.log("\n📖 情景记忆 (Episodic Memory) 深度解析");
    console.log("-".repeat(60));

    console.log("🔍 情景记忆特点:");
    console.log("• 📅 完整的时间序列记录");
    console.log("• 🎭 丰富的上下文信息");
    console.log("• 🔗 支持记忆链条构建");
    console.log("• 💾 持久化存储");

    // 演示完整事件记录
    console.log(`\n1. 完整事件记录演示:`);

    // 模拟一个完整的学习会话
    let learning_session = [ { "content": "开始学习Python机器学习", "context": "学习开始", "location": "家里书房", "mood": "专注", "importance": 0.7 }, { "content": "学习了线性回归的数学原理", "context": "理论学习", "chapter": "第3章", "difficulty": "中等", "importance": 0.8 }, { "content": "实现了第一个线性回归模型", "context": "实践编程", "code_lines": 45, "bugs_fixed": 2, "importance": 0.9 }, { "content": "完成了课后练习题", "context": "练习巩固", "exercises_completed": 5, "accuracy": 0.8, "importance": 0.6 }, { "content": "总结今天的学习收获", "context": "学习总结", "key_concepts": ["线性回归", "梯度下降", "损失函数"], "importance": 0.8 } ];

    let session_id = `learning_session_${datetime.now().strftime('%Y%m%d_%H%M%S')}`;

    for (const i, event of /* enumerate(*/learning_session)) {
      let result = this.episodic_memory_tool.run({"action":"add", "content":event["content"], "memory_type":"episodic", "importance":event["importance"], "session_id":session_id, "sequence_number":i+1, **{k: v for k, Object.entries(event).includes(v) if k !in ["content", "importance"]}});
      console.log(`  事件 ${i+1}: ${result}`);

    }
    // 演示时间序列检索
    console.log(`\n2. 时间序列检索演示:`);

    // 按时间顺序检索
    let timeline_search = this.episodic_memory_tool.run({"action":"search", "query":"学习", "memory_type":"episodic", "limit":10});
    console.log(`学习时间线: ${timeline_search}`);

    // 按会话检索
    let session_search = this.episodic_memory_tool.run({"action":"search", "query":"线性回归", "memory_type":"episodic", "limit":5});
    console.log(`会话内容: ${session_search}`);

    // 演示上下文丰富性
    console.log(`\n3. 上下文信息演示:`);

    // 添加带有丰富上下文的记忆
    let rich_context_memory = { "content": "参加了AI技术分享会", "event_type": "conference", "location": "北京国际会议中心", "speakers": ["张教授", "李博士", "王工程师"], "topics": ["深度学习", "自然语言处理", "计算机视觉"], "attendees_count": 200, "duration_hours": 6, "weather": "晴朗", "transportation": "地铁", "networking_contacts": 3, "key_insights": ["Transformer架构的演进", "多模态学习的前景"], "follow_up_actions": ["阅读推荐论文", "尝试新框架"], "satisfaction_rating": 9 };

    let context_result = this.episodic_memory_tool.run({"action":"add", "content":rich_context_memory["content"], "memory_type":"episodic", "importance":0.9, **{k: v for k, Object.entries(rich_context_memory).includes(v) if k != "content"}});
    console.log(`丰富上下文记忆: ${context_result}`);

    // 演示记忆链条
    console.log(`\n4. 记忆链条构建:`);

    // 创建相关联的记忆序列
    let memory_chain = [ ("看到一篇关于GPT的论文", "trigger", null), ("决定深入研究Transformer架构", "decision", "trigger"), ("下载并阅读Attention === All You Need论文", "action", "decision"), ("实现了简化版的自注意力机制", "implementation", "action"), ("在项目中应用了学到的知识", "application", "implementation") ];

    let chain_memories = {};
    for (const content, chain_type, parent_type of memory_chain) {
      let parent_id = chain_memories.get(parent_type) if parent_type else null;

      result = this.episodic_memory_tool.run({"action":"add", "content":content, "memory_type":"episodic", "importance":0.7, "chain_type":chain_type, "parent_memory":parent_id, "chain_id":"gpt_learning_chain"});

      // 提取记忆ID（简化处理）
      let memory_id = `${chain_type}_memory`;
      chain_memories[chain_type] = memory_id;
      console.log(`  链条记忆: ${content} (类型: ${chain_type})`);

    }
    // 检索整个链条
    let chain_search = this.episodic_memory_tool.run({"action":"search", "query":"GPT Transformer", "memory_type":"episodic", "limit":8});
    console.log(`记忆链条检索: ${chain_search}`);

  }
  demonstrate_semantic_memory() {
    /** 演示语义记忆的特点 */
    console.log("\n🧠 语义记忆 (Semantic Memory) 深度解析");
    console.log("-".repeat(60));

    console.log("🔍 语义记忆特点:");
    console.log("• 🔗 知识图谱结构化存储");
    console.log("• 🎯 概念和关系的抽象表示");
    console.log("• 🔍 语义相似度检索");
    console.log("• 🧮 支持推理和关联");

    // 演示概念存储
    console.log(`\n1. 概念知识存储演示:`);

    // 添加不同类型的概念知识
    let concepts = [ { "content": "机器学习是人工智能的一个分支，通过算法让计算机从数据中学习模式", "concept_type": "definition", "domain": "artificial_intelligence", "keywords": ["机器学习", "人工智能", "算法", "数据", "模式"], "importance": 0.9 }, { "content": "监督学习使用标记数据训练模型，包括分类和回归两大类任务", "concept_type": "category", "domain": "machine_learning", "parent_concept": "机器学习", "subcategories": ["分类", "回归"], "importance": 0.8 }, { "content": "梯度下降是一种优化算法，通过迭代更新参数来最小化损失函数", "concept_type": "algorithm", "domain": "optimization", "mathematical_basis": "微积分", "applications": ["神经网络训练", "线性回归"], "importance": 0.8 }, { "content": "过拟合是指模型在训练数据上表现很好，但在新数据上泛化能力差", "concept_type": "problem", "domain": "machine_learning", "causes": ["模型复杂度过高", "训练数据不足"], "solutions": ["正则化", "交叉验证", "早停"], "importance": 0.7 } ];

    for (const concept of concepts) {
      let result = this.semantic_memory_tool.run({"action":"add", "content":concept["content"], "memory_type":"semantic", "importance":concept["importance"], **{k: v for k, Object.entries(concept).includes(v) if k !in ["content", "importance"]}});
      console.log(`  概念存储: ${concept['concept_type']} - ${result}`);

    }
    // 演示关系推理
    console.log(`\n2. 关系推理演示:`);

    // 添加关系知识
    let relationships = [ { "content": "深度学习是机器学习的子集，使用多层神经网络", "relation_type": "is_subset_o`, `subject": "深度学习", "object": "机器学习", "strength": 0.9 }, { "content": "卷积神经网络特别适合处理图像数据", "relation_type": "suitable_for", "subject": "卷积神经网络", "object": "图像处理", "strength": 0.8 }, { "content": "反向传播算法用于训练神经网络", "relation_type": "used_for", "subject": "反向传播", "object": "神经网络训练", "strength": 0.9 } ];

    for (const relation of relationships) {
      result = this.semantic_memory_tool.run({"action":"add", "content":relation["content"], "memory_type":"semantic", "importance":0.8, **{k: v for k, Object.entries(relation).includes(v) if k != "content"}});
      console.log(`  关系存储: ${relation['relation_type']} - ${result}`);

    }
    // 演示语义检索
    console.log(`\n3. 语义相似度检索:`);

    let semantic_queries = [ "什么是人工智能？", "如何防止模型过拟合？", "神经网络的训练方法", "图像识别技术" ];

    for (const query of semantic_queries) {
      let start_time = time.time();
      let results = this.semantic_memory_tool.run({"action":"search", "query":query, "memory_type":"semantic", "limit":3});
      let search_time = time.time() - start_time;
      console.log(`  查询: '${query}' (${search_time:.4f}秒)`);
      console.log(`    结果: ${results[:150]}...`);

    }
    // 演示知识图谱构建
    console.log(`\n4. 知识图谱构建:`);

    // 添加实体和关系
    let entities_and_relations = [ { "content": "TensorFlow是Google开发的深度学习框架", "entity_type": "framework", "developer": "Google", "domain": "deep_learning", "language": "Python", "year": 2015 }, { "content": "PyTorch是Facebook开发的深度学习框架，以动态图著称", "entity_type": "framework", "developer": "Facebook", "domain": "deep_learning", "feature": "dynamic_graph", "language": "Python" }, { "content": "BERT是基于Transformer的预训练语言模型", "entity_type": "model", "architecture": "Transformer", "task": "natural_language_processing", "training_method": "pre_training" } ];

    for (const item of entities_and_relations) {
      result = this.semantic_memory_tool.run({"action":"add", "content":item["content"], "memory_type":"semantic", "importance":0.8, **{k: v for k, Object.entries(item).includes(v) if k != "content"}});
      console.log(`  实体关系: ${item['entity_type']} - ${result}`);

    }
    // 获取语义记忆统计
    let semantic_stats = this.semantic_memory_tool.run({"action":"stats"});
    console.log(`\n语义记忆统计: ${semantic_stats}`);

  }
  demonstrate_perceptual_memory() {
    /** 演示感知记忆的特点 */
    console.log("\n👁️ 感知记忆 (Perceptual Memory) 深度解析");
    console.log("-".repeat(60));

    console.log("🔍 感知记忆特点:");
    console.log("• 🎨 多模态数据支持");
    console.log("• 🔄 跨模态相似性搜索");
    console.log("• 📊 感知数据的语义理解");
    console.log("• 🎯 内容生成和检索");

    // 演示文本感知记忆
    console.log(`\n1. 文本感知记忆:`);

    let text_perceptions = [ { "content": "这是一段优美的诗歌：春江潮水连海平，海上明月共潮生", "modality": "text", "genre": "poetry", "emotion": "peaceful", "language": "chinese", "aesthetic_value": 0.9 }, { "content": "技术文档：API接口返回JSON格式数据，包含状态码和响应体", "modality": "text", "genre": "technical", "complexity": "medium", "language": "chinese", "practical_value": 0.8 } ];

    for (const perception of text_perceptions) {
      let result = this.perceptual_memory_tool.run({"action":"add", "content":perception["content"], "memory_type":"perceptual", "importance":0.7, **{k: v for k, Object.entries(perception).includes(v) if k != "content"}});
      console.log(`  文本感知: ${perception['genre']} - ${result}`);

    }
    // 演示图像感知记忆（模拟）
    console.log(`\n2. 图像感知记忆（模拟）:`);

    // 模拟图像数据
    let image_perceptions = [ { "content": "一张美丽的日落风景照片", "modality": "image", "file_path": "/simulated/sunset.jpg", "scene_type": "landscape", "colors": ["orange", "red", "purple"], "objects": ["sun", "clouds", "horizon"], "mood": "serene", "quality": "high" }, { "content": "技术架构图展示了微服务系统设计", "modality": "image", "file_path": "/simulated/architecture.png", "diagram_type": "technical", "components": ["API Gateway", "Services", "Database"], "complexity": "high", "purpose": "documentation" } ];

    for (const perception of image_perceptions) {
      result = this.perceptual_memory_tool.run({"action":"add", "content":perception["content"], "memory_type":"perceptual", "importance":0.8, **{k: v for k, Object.entries(perception).includes(v) if k != "content"}});
      console.log(`  图像感知: ${perception['content']} - ${result}`);

    }
    // 演示音频感知记忆（模拟）
    console.log(`\n3. 音频感知记忆（模拟）:`);

    let audio_perceptions = [ { "content": "一段优美的古典音乐演奏", "modality": "audio", "file_path": "/simulated/classical.mp3", "genre": "classical", "instruments": ["piano", "violin", "cello"], "tempo": "andante", "emotion": "elegant", "duration_seconds": 240 }, { "content": "技术会议的录音，讨论AI发展趋势", "modality": "audio", "file_path": "/simulated/conference.wav", "content_type": "speech", "topic": "artificial_intelligence", "speakers": 3, "language": "chinese", "duration_seconds": 1800 } ];

    for (const perception of audio_perceptions) {
      result = this.perceptual_memory_tool.run({"action":"add", "content":perception["content"], "memory_type":"perceptual", "importance":0.7, **{k: v for k, Object.entries(perception).includes(v) if k != "content"}});
      console.log(`  音频感知: ${perception['content']} - ${result}`);

    }
    // 演示跨模态检索
    console.log(`\n4. 跨模态检索演示:`);

    let cross_modal_queries = [ ("美丽的风景", "寻找视觉美感相关内容"), ("技术文档", "查找技术相关的多模态内容"), ("音乐和艺术", "检索艺术相关的感知记忆"), ("会议和讨论", "查找交流相关的内容") ];

    for (const query, description of cross_modal_queries) {
      let results = this.perceptual_memory_tool.run({"action":"search", "query":query, "memory_type":"perceptual", "limit":3});
      console.log(`  跨模态查询: '${query}' (${description})`);
      console.log(`    结果: ${results[:120]}...`);

    }
    // 演示感知特征分析
    console.log(`\n5. 感知特征分析:`);

    // 获取感知记忆统计
    let perceptual_stats = this.perceptual_memory_tool.run({"action":"stats"});
    console.log(`感知记忆统计: ${perceptual_stats}`);

    // 分析不同模态的分布
    let modality_analysis = this.perceptual_memory_tool.run({"action":"search", "query":"模态分析", "memory_type":"perceptual", "limit":10});
    console.log(`模态分布分析: ${modality_analysis}`);

  }
  demonstrate_memory_interactions() {
    /** 演示四种记忆类型的交互 */
    console.log("\n🔄 四种记忆类型交互演示");
    console.log("-".repeat(60));

    console.log("🔍 记忆交互模式:");
    console.log("• 🔄 工作记忆 → 情景记忆（重要事件固化）");
    console.log("• 📚 情景记忆 → 语义记忆（经验抽象化）");
    console.log("• 👁️ 感知记忆 → 其他记忆（多模态信息整合）");
    console.log("• 🧠 语义记忆 → 工作记忆（知识激活）");

    // 模拟一个完整的学习过程
    console.log(`\n完整学习过程模拟:`);

    // 1. 感知阶段：接收多模态信息
    console.log(`\n1. 感知阶段 - 接收信息:`);

    let perceptual_input = this.perceptual_memory_tool.run({"action":"add", "content":"观看了一个关于深度学习的视频教程", "memory_type":"perceptual", "importance":0.8, "modality":"video", "topic":"deep_learning", "duration_minutes":45, "quality":"high"});
    console.log(`感知记忆: ${perceptual_input}`);

    // 2. 工作记忆阶段：临时处理和思考
    console.log(`\n2. 工作记忆阶段 - 临时处理:`);

    let working_thoughts = [ "理解了卷积神经网络的基本原理", "需要记住反向传播的计算步骤", "想到了之前学过的线性代数知识", "计划实现一个简单的CNN模型" ];

    for (const thought of working_thoughts) {
      let result = this.working_memory_tool.run({"action":"add", "content":thought, "memory_type":"working", "importance":0.6, "processing_stage":"active_thinking"});
      console.log(`  工作记忆: ${thought[:30]}... - ${result}`);

    }
    // 3. 情景记忆阶段：记录完整学习事件
    console.log(`\n3. 情景记忆阶段 - 事件记录:`);

    let episodic_event = this.episodic_memory_tool.run({"action":"add", "content":"完成了深度学习视频教程的学习，理解了CNN的核心概念", "memory_type":"episodic", "importance":0.9, "event_type":"learning_session", "duration_minutes":45, "location":"家里", "learning_outcome":"理解CNN原理", "next_action":"实践编程"});
    console.log(`情景记忆: ${episodic_event}`);

    // 4. 语义记忆阶段：抽象知识存储
    console.log(`\n4. 语义记忆阶段 - 知识抽象:`);

    let semantic_knowledge = [ { "content": "卷积神经网络通过卷积层提取图像特征，适合计算机视觉任务", "concept": "CNN", "domain": "deep_learning", "application": "computer_vision" }, { "content": "反向传播算法通过链式法则计算梯度，用于更新网络参数", "concept": "backpropagation", "domain": "optimization", "mathematical_basis": "chain_rule" } ];

    for (const knowledge of semantic_knowledge) {
      result = this.semantic_memory_tool.run({"action":"add", "content":knowledge["content"], "memory_type":"semantic", "importance":0.8, **{k: v for k, Object.entries(knowledge).includes(v) if k != "content"}});
      console.log(`  语义记忆: ${knowledge['concept']} - ${result}`);

    }
    // 5. 记忆整合演示
    console.log(`\n5. 记忆整合演示:`);

    // 从工作记忆整合到情景记忆
    let consolidation_result = this.working_memory_tool.run({"action":"consolidate", "from_type":"working", "to_type":"episodic", "importance_threshold":0.6});
    console.log(`工作记忆整合: ${consolidation_result}`);

    // 跨记忆类型检索
    console.log(`\n6. 跨记忆类型检索:`);

    let query = "深度学习CNN";

    // 在所有记忆类型中搜索
    let memory_tools = [ ("工作记忆", this.working_memory_tool), ("情景记忆", this.episodic_memory_tool), ("语义记忆", this.semantic_memory_tool), ("感知记忆", this.perceptual_memory_tool) ];

    for (const memory_name, tool of memory_tools) {
      let results = tool.run({"action":"search", "query":query, "limit":2});
      console.log(`  ${memory_name}检索: ${results[:80]}...`);

    }
    // 获取所有记忆系统的统计
    console.log(`\n7. 系统整体状态:`);

    for (const memory_name, tool of memory_tools) {
      let stats = tool.run({"action":"stats"});
      console.log(`  ${memory_name}: ${stats}`);

    }
  }
}
function main() {
  /** 主函数 */
  console.log("🧠 四种记忆类型深度解析演示");
  console.log("详细展示WorkingMemory、EpisodicMemory、SemanticMemory、PerceptualMemory");
  console.log("=".repeat(80));

  try {
    let demo = MemoryTypesDeepDive();

    // 1. 工作记忆演示
    demo.demonstrate_working_memory();

    // 2. 情景记忆演示
    demo.demonstrate_episodic_memory();

    // 3. 语义记忆演示
    demo.demonstrate_semantic_memory();

    // 4. 感知记忆演示
    demo.demonstrate_perceptual_memory();

    // 5. 记忆交互演示
    demo.demonstrate_memory_interactions();

    console.log("\n" + "=".repeat(80));
    console.log("🎉 四种记忆类型深度解析完成！");
    console.log("=".repeat(80));

    console.log("\n✨ 记忆类型特性总结:");
    console.log("1. 💭 工作记忆 - 快速临时存储，容量有限，自动过期");
    console.log("2. 📖 情景记忆 - 完整事件记录，时间序列，丰富上下文");
    console.log("3. 🧠 语义记忆 - 抽象知识存储，概念关系，语义推理");
    console.log("4. 👁️ 感知记忆 - 多模态支持，跨模态检索，感知理解");

    console.log("\n🔄 记忆交互模式:");
    console.log("• 感知 → 工作 → 情景 → 语义（信息处理流程）");
    console.log("• 语义 → 工作（知识激活和应用）");
    console.log("• 跨类型检索和整合（智能记忆管理）");

    console.log("\n💡 设计价值:");
    console.log("• 模拟人类认知过程");
    console.log("• 支持多层次信息处理");
    console.log("• 实现智能记忆管理");
    console.log("• 提供丰富的检索能力");

  } catch (e) {
    console.log(`\n❌ 演示过程中发生错误: ${e}`);
    import traceback from 'traceback';
    traceback.print_exc();

  }
}
// Entry point
  main();