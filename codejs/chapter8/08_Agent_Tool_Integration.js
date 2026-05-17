//!/usr/bin/env python3
// -*- coding: utf-8 -*-
/** 代码示例 08: Agent工具集成 展示如何在HelloAgents框架中集成MemoryTool和RAGTool */

import { load_dotenv } from 'dotenv';
load_dotenv();
import time from 'time';
import { SimpleAgent, HelloAgentsLLM, ToolRegistry } from 'hello_agents';
import { MemoryTool, RAGTool } from 'hello_agents/tools';

class AgentIntegrationDemo {
  /** Agent工具集成演示类 */

  constructor() {
    this.setup_agent();

  }
  setup_agent() {
    /** 设置Agent和工具 */
    console.log("🤖 Agent工具集成设置");
    console.log("=".repeat(50));

    // 初始化工具
    console.log("1. 初始化工具...");
    this.memory_tool = MemoryTool({ user_id: "agent_integration_user", memory_types: ["working", "episodic", "semantic", "perceptual"] });

    this.rag_tool = RAGTool({ knowledge_base_path: "./agent_integration_kb", rag_namespace: "agent_demo" });

    console.log("✅ MemoryTool和RAGTool初始化完成");

    // 创建Agent
    console.log("\n2. 创建Agent...");
    this.llm = HelloAgentsLLM();
    this.agent = SimpleAgent({ name: "智能学习助手", llm: this.llm, system_prompt: "集成记忆和RAG功能的智能助手" });

    console.log("✅ Agent创建完成");

    // 注册工具
    console.log("\n3. 注册工具...");
    this.tool_registry = ToolRegistry();
    this.tool_registry.register_tool(this.memory_tool);
    this.tool_registry.register_tool(this.rag_tool);
    this.agent.tool_registry = this.tool_registry;

    console.log("✅ 工具注册完成");

    // 显示Agent状态
    console.log(`\n📊 Agent状态:`);
    console.log(`  名称: ${this.agent.name}`);
    console.log(`  描述: ${this.agent.system_prompt}`);
    console.log(`  可用工具: ${Array.from(this.tool_registry.Object.keys(_tools))}`);

  }
  demonstrate_tool_registry_pattern() {
    /** 演示工具注册模式 */
    console.log("\n🔧 工具注册模式演示");
    console.log("-".repeat(50));

    console.log("工具注册模式特点:");
    console.log("• 🔌 统一的工具接口");
    console.log("• 📋 集中的工具管理");
    console.log("• 🔄 动态工具加载");
    console.log("• 🎯 工具能力发现");

    // 演示工具注册过程
    console.log(`\n🔧 工具注册详情:`);

    for (const tool_name, tool_instance of this.tool_registry.Object.entries(_tools)) {
      console.log(`\n工具: ${tool_name}`);
      console.log(`  类型: ${typeof tool_instance.__name__}`);
      console.log(`  描述: ${tool_instance.description}`);

      // 显示工具的主要功能
      if (tool_name == "memory") {
        console.log(`  主要功能: 记忆管理、搜索、整合、遗忘`);
        console.log(`  记忆类型: ${tool_instance.memory_types}`);
      } else if (tool_name == "rag") {
        console.log(`  主要功能: 文档处理、智能问答、知识检索`);
        console.log(`  命名空间: ${tool_instance.rag_namespace}`);

      }
    }
    // 演示工具发现机制
    console.log(`\n🔍 工具能力发现:`);
    let available_tools = this.tool_registry.list_tools();
    console.log(`可用工具列表: ${available_tools}`);

    // 演示工具获取
    let memory_tool = this.tool_registry.get_tool("memory");
    let rag_tool = this.tool_registry.get_tool("rag");

    console.log(`\n✅ 工具获取成功:`);
    console.log(`  Memory工具: ${typeof memory_tool.__name__}`);
    console.log(`  RAG工具: ${typeof rag_tool.__name__}`);

  }
  demonstrate_unified_interface() {
    /** 演示统一接口模式 */
    console.log("\n🔗 统一接口模式演示");
    console.log("-".repeat(50));

    console.log("统一接口优势:");
    console.log("• 🎯 一致的调用方式");
    console.log("• 📝 标准化的参数传递");
    console.log("• 🛡️ 统一的错误处理");
    console.log("• 🔄 简化的工具切换");

    // 演示统一的run接口
    console.log(`\n🔗 统一run接口演示:`);

    // Memory工具操作
    console.log(`\n1. Memory工具操作:`);
    let memory_operations = [ ("add", { "content": "学习了Agent工具集成模式", "memory_type": "episodic", "importance": 0.8, "topic": "agent_integration" }), ("search", { "query": "Agent集成", "limit": 2 }), ("stats", {}) ];

    for (const operation, params of memory_operations) {
      console.log(`  操作: memory.run('${operation}', ${params})`);
      let result = this.memory_tool.run({"action":operation, **params});
      console.log(`  结果: ${String(result)[:100]}...`);

    }
    // RAG工具操作
    console.log(`\n2. RAG工具操作:`);

    // 先添加一些内容
    this.rag_tool.run({"action":"add_text", "text":"Agent工具集成是HelloAgents框架的核心特性，允许Agent使用多种工具来完成复杂任务。", "document_id":"agent_integration_guide"});

    let rag_operations = [ ("search", { "query": "Agent工具集成", "limit": 2 }), ("ask", { "question": "什么是Agent工具集成？", "limit": 2 }), ("stats", {}) ];

    for (const operation, params of rag_operations) {
      console.log(`  操作: rag.run('${operation}', ${params})`);
      result = this.rag_tool.run({"action":operation, **params});
      console.log(`  结果: ${String(result)[:100]}...`);

    }
  }
  demonstrate_collaborative_workflow() {
    /** 演示协同工作流程 */
    console.log("\n🤝 协同工作流程演示");
    console.log("-".repeat(50));

    console.log("协同工作场景:");
    console.log("• 📚 学习新知识 → RAG存储 + Memory记录");
    console.log("• 🔍 回顾学习历程 → Memory检索 + RAG补充");
    console.log("• 💡 知识应用 → RAG查询 + Memory更新");
    console.log("• 📊 学习分析 → 两工具统计整合");

    // 场景1：学习新知识
    console.log(`\n📚 场景1：学习新知识`);

    // 向RAG添加学习资料
    let learning_content = `# 设计模式：观察者模式 观察者模式定义了对象间的一对多依赖关系，当一个对象的状态发生改变时，所有依赖它的对象都会得到通知并自动更新。 - Subject（主题）：维护观察者列表，提供注册和删除观察者的方法 - Observer（观察者）：定义更新接口 - ConcreteSubject（具体主题）：实现主题接口 - ConcreteObserver（具体观察者）：实现观察者接口 - GUI事件处理 - 模型-视图架构 - 发布-订阅系统 `;

    let rag_result = this.rag_tool.run({"action":"add_text", "text":learning_content, "document_id":"observer_pattern"});
    console.log(`RAG添加结果: ${rag_result}`);

    // 记录学习活动到记忆系统
    let memory_result = this.memory_tool.run({"action":"add", "content":"学习了观察者设计模式的定义、结构和应用场景", "memory_type":"episodic", "importance":0.8, "topic":"design_patterns", "pattern_type":"observer"});
    console.log(`Memory记录结果: ${memory_result}`);

    // 场景2：回顾学习历程
    console.log(`\n🔍 场景2：回顾学习历程`);

    // 从记忆系统检索学习历史
    let memory_search = this.memory_tool.run({"action":"search", "query":"设计模式学习", "limit":3});
    console.log(`学习历史回顾: ${memory_search}`);

    // 从RAG获取相关知识补充
    let rag_search = this.rag_tool.run({"action":"search", "query":"观察者模式", "limit":2});
    console.log(`知识内容补充: ${rag_search}`);

    // 场景3：知识应用
    console.log(`\n💡 场景3：知识应用`);

    // 通过RAG查询应用方法
    let application_query = this.rag_tool.run({"action":"ask", "question":"观察者模式适用于什么场景？", "limit":2});
    console.log(`应用场景查询: ${application_query}`);

    // 记录应用实践到记忆
    let application_memory = this.memory_tool.run({"action":"add", "content":"查询了观察者模式的应用场景，准备在GUI项目中使用", "memory_type":"working", "importance":0.7, "application_context":"gui_project"});
    console.log(`应用记录: ${application_memory}`);

    // 场景4：学习分析
    console.log(`\n📊 场景4：学习分析`);

    // 获取记忆系统统计
    let memory_stats = this.memory_tool.run({"action":"stats"});
    console.log(`记忆统计: ${memory_stats}`);

    // 获取RAG系统统计
    let rag_stats = this.rag_tool.run({"action":"stats"});
    console.log(`知识库统计: ${rag_stats}`);

    // 生成学习摘要
    let learning_summary = this.memory_tool.run({"action":"summary", "limit":5});
    console.log(`学习摘要: ${learning_summary}`);

  }
  demonstrate_agent_orchestration() {
    /** 演示Agent编排能力 */
    console.log("\n🎭 Agent编排能力演示");
    console.log("-".repeat(50));

    console.log("Agent编排特点:");
    console.log("• 🧠 智能工具选择");
    console.log("• 🔄 工具链式调用");
    console.log("• 📊 结果整合分析");
    console.log("• 🎯 目标导向执行");

    // 模拟复杂任务的工具编排
    console.log(`\n🎭 复杂任务编排示例:`);
    console.log(`任务: 创建一个关于机器学习的学习计划`);

    // 步骤1：从RAG获取机器学习知识结构
    console.log(`\n步骤1: 获取知识结构`);

    // 添加机器学习知识
    let ml_content = `# 机器学习学习路径 1. 数学基础：线性代数、概率统计、微积分 2. 编程基础：Python、NumPy、Pandas 3. 机器学习概念：监督学习、无监督学习、强化学习 1. 算法实现：从零实现经典算法 2. 深度学习：神经网络、CNN、RNN、Transformer 3. 实践项目：端到端机器学习项目 1. 模型优化：超参数调优、模型压缩 2. 部署运维：模型部署、监控、更新 3. 前沿技术：最新论文、开源项目 `;

    this.rag_tool.run({"action":"add_text", "text":ml_content, "document_id":"ml_learning_path"});

    let knowledge_structure = this.rag_tool.run({"action":"ask", "question":"机器学习的学习路径是什么？", "limit":3});
    console.log(`知识结构: ${knowledge_structure[:200]}...`);

    // 步骤2：记录学习计划到记忆系统
    console.log(`\n步骤2: 记录学习计划`);

    let plan_memory = this.memory_tool.run({"action":"add", "content":"制定了机器学习学习计划，包括基础、进阶、高级三个阶段", "memory_type":"episodic", "importance":0.9, "plan_type":"learning", "subject":"machine_learning"});
    console.log(`计划记录: ${plan_memory}`);

    // 步骤3：检索相关学习经验
    console.log(`\n步骤3: 检索学习经验`);

    let experience_search = this.memory_tool.run({"action":"search", "query":"学习计划 学习经验", "limit":3});
    console.log(`相关经验: ${experience_search}`);

    // 步骤4：整合生成最终建议
    console.log(`\n步骤4: 生成最终建议`);

    let final_advice = this.rag_tool.run({"action":"ask", "question":"如何制定有效的机器学习学习计划？", "limit":4});
    console.log(`最终建议: ${final_advice[:300]}...`);

    // 记录编排过程
    let orchestration_memory = this.memory_tool.run({"action":"add", "content":"完成了复杂的学习计划制定任务，使用了RAG和Memory的协同编排", "memory_type":"working", "importance":0.8, "task_type":"orchestration"});
    console.log(`\n编排记录: ${orchestration_memory}`);

  }
  demonstrate_performance_analysis() {
    /** 演示性能分析 */
    console.log("\n📊 性能分析演示");
    console.log("-".repeat(50));

    console.log("性能分析指标:");
    console.log("• ⏱️ 工具响应时间");
    console.log("• 🔄 工具切换开销");
    console.log("• 💾 内存使用情况");
    console.log("• 🎯 任务完成效率");

    // 性能测试
    console.log(`\n📊 性能测试:`);

    // 单工具性能测试
    console.log(`\n1. 单工具性能:`);

    // Memory工具性能
    let start_time = time.time();
    for (let i = 0; i < 5; i++) {
      this.memory_tool.run({"action":"add", "content":`性能测试记忆 ${i+1}`, "memory_type":"working", "importance":0.5});
    }
    let memory_time = time.time() - start_time;
    console.log(`Memory工具 - 5次添加操作: ${memory_time:.3f}秒`);

    // RAG工具性能
    start_time = time.time();
    for (let i = 0; i < 3; i++) {
      this.rag_tool.run({"action":"search", "query":`测试查询 ${i+1}`, "limit":2});
    }
    let rag_time = time.time() - start_time;
    console.log(`RAG工具 - 3次搜索操作: ${rag_time:.3f}秒`);

    // 协同工作性能测试
    console.log(`\n2. 协同工作性能:`);

    start_time = time.time();

    // 模拟协同工作流程
    this.rag_tool.run({"action":"add_text", "text":"这是一个性能测试文档", "document_id":"perf_test"});

    this.memory_tool.run({"action":"add", "content":"执行了性能测试", "memory_type":"working", "importance":0.6});

    let rag_result = this.rag_tool.run({"action":"search", "query":"性能测试", "limit":1});

    let memory_result = this.memory_tool.run({"action":"search", "query":"性能测试", "limit":1});

    let collaborative_time = time.time() - start_time;
    console.log(`协同工作流程: ${collaborative_time:.3f}秒`);

    // 性能分析总结
    console.log(`\n📈 性能分析总结:`);
    console.log(`Memory工具平均响应: ${memory_time/5:.3f}秒/操作`);
    console.log(`RAG工具平均响应: ${rag_time/3:.3f}秒/操作`);
    console.log(`协同工作效率: ${collaborative_time:.3f}秒/流程`);

    // 获取最终统计
    let final_memory_stats = this.memory_tool.run({"action":"stats"});
    let final_rag_stats = this.rag_tool.run({"action":"stats"});

    console.log(`\n📊 最终系统状态:`);
    console.log(`Memory系统: ${final_memory_stats}`);
    console.log(`RAG系统: ${final_rag_stats}`);

  }
}
function main() {
  /** 主函数 */
  console.log("🤖 Agent工具集成演示");
  console.log("展示如何在HelloAgents框架中集成MemoryTool和RAGTool");
  console.log("=".repeat(70));

  try {
    let demo = AgentIntegrationDemo();

    // 1. 工具注册模式演示
    demo.demonstrate_tool_registry_pattern();

    // 2. 统一接口模式演示
    demo.demonstrate_unified_interface();

    // 3. 协同工作流程演示
    demo.demonstrate_collaborative_workflow();

    // 4. Agent编排能力演示
    demo.demonstrate_agent_orchestration();

    // 5. 性能分析演示
    demo.demonstrate_performance_analysis();

    console.log("\n" + "=".repeat(70));
    console.log("🎉 Agent工具集成演示完成！");
    console.log("=".repeat(70));

    console.log("\n✨ Agent集成核心特性:");
    console.log("1. 🔧 工具注册模式 - 统一的工具管理和发现");
    console.log("2. 🔗 统一接口设计 - 一致的工具调用方式");
    console.log("3. 🤝 协同工作流程 - 工具间的智能协作");
    console.log("4. 🎭 智能编排能力 - 复杂任务的自动分解");
    console.log("5. 📊 性能监控分析 - 全面的性能评估");

    console.log("\n🎯 设计优势:");
    console.log("• 模块化 - 工具独立开发，灵活组合");
    console.log("• 可扩展 - 支持动态添加新工具");
    console.log("• 高内聚 - 每个工具专注特定功能");
    console.log("• 低耦合 - 工具间依赖关系最小");

    console.log("\n💡 应用价值:");
    console.log("• 智能助手 - 构建多功能智能助手");
    console.log("• 知识管理 - 企业级知识管理系统");
    console.log("• 学习平台 - 个性化学习支持系统");
    console.log("• 决策支持 - 基于知识和经验的决策");

  } catch (e) {
    console.log(`\n❌ 演示过程中发生错误: ${e}`);
    import traceback from 'traceback';
    traceback.print_exc();

  }
}
// Entry point
  main();