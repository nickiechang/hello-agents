//!/usr/bin/env python3
// -*- coding: utf-8 -*-
/** 代码示例 03: WorkingMemory实现详解 展示工作记忆的混合检索策略和TTL机制 */

import time from 'time';
import { datetime, timedelta } from 'datetime';
import { List, Dict, Any } from 'typing';
import { MemoryTool } from 'hello_agents/tools';
import { MemoryItem } from 'hello_agents/memory';
import { load_dotenv } from 'dotenv';
load_dotenv();

class WorkingMemoryDemo {
  /** 工作记忆演示类 */

  constructor() {
    this.memory_tool = MemoryTool({ user_id: "working_memory_demo", memory_types: ["working"] });

  }
  demonstrate_capacity_management() {
    /** 演示容量管理和TTL机制 */
    console.log("🧠 工作记忆容量管理演示");
    console.log("=".repeat(50));

    console.log("工作记忆特点:");
    console.log("• 容量有限（默认50条）");
    console.log("• TTL机制（默认60分钟）");
    console.log("• 自动清理过期记忆");
    console.log("• 优先级管理（重要性排序）");

    // 添加多条记忆来演示容量管理
    console.log(`\n📝 添加测试记忆...`);
    for (let i = 0; i < 10; i++) {
      let importance = 0.3 + (i * 0.07);  // 递增重要性
      this.memory_tool.run({ "action":"add", "content":`工作记忆测试项目 ${i+1} - 重要性 ${importance:.2f}`, "memory_type":"working", "importance":importance, "test_id":i+1, "category":"capacity_test" });

    }
    // 查看当前状态
    let stats = this.memory_tool.run({"action":"stats"});
    console.log(`当前状态: ${stats}`);

    // 演示重要性排序
    console.log(`\n🔍 按重要性搜索:`);
    let result = this.memory_tool.run({ "action":"search", "query":"测试项目", "memory_type":"working", "limit":5 });
    console.log(result);

  }
  demonstrate_mixed_retrieval_strategy() {
    /** 演示混合检索策略 */
    console.log("\n🔍 混合检索策略演示");
    console.log("-".repeat(40));

    console.log("混合检索策略包括:");
    console.log("• TF-IDF向量化语义检索");
    console.log("• 关键词匹配检索");
    console.log("• 时间衰减因子");
    console.log("• 重要性权重调整");

    // 添加不同类型的记忆用于检索测试
    let test_memories = [ { "content": "Python是一种高级编程语言，语法简洁清晰", "importance": 0.8, "topic": "programming", "language": "python" }, { "content": "机器学习是人工智能的重要分支，包括监督学习和无监督学习", "importance": 0.9, "topic": "ai", "domain": "machine_learning" }, { "content": "数据结构包括数组、链表、栈、队列等基本结构", "importance": 0.7, "topic": "computer_science", "category": "data_structures" }, { "content": "算法复杂度分析使用大O记号来描述时间和空间复杂度", "importance": 0.8, "topic": "algorithms", "analysis": "complexity" } ];

    console.log(`\n📝 添加测试记忆...`);
    for (const i, memory of /* enumerate(*/test_memories)) {
      let content = memory.pop("content");
      let importance = memory.pop("importance");
      this.memory_tool.run({ "action":"add", "content":content, "memory_type":"working", "importance":importance, **memory });

    }
    // 测试不同类型的检索
    let search_tests = [ ("Python编程", "测试语义匹配"), ("学习", "测试关键词匹配"), ("复杂度", "测试部分匹配"), ("人工智能机器学习", "测试多词匹配") ];

    console.log(`\n🔍 混合检索测试:`);
    for (const query, description of search_tests) {
      console.log(`\n查询: '${query}' (${description})`);
      let result = this.memory_tool.run({ "action":"search", "query":query, "memory_type":"working", "limit":2 });
      console.log(`结果: ${result}`);

    }
  }
  demonstrate_time_decay_mechanism() {
    /** 演示时间衰减机制 */
    console.log("\n⏰ 时间衰减机制演示");
    console.log("-".repeat(40));

    console.log("时间衰减机制:");
    console.log("• 新记忆权重更高");
    console.log("• 旧记忆权重衰减");
    console.log("• 模拟人类记忆特点");
    console.log("• 平衡新旧信息重要性");

    // 添加不同时间的记忆（模拟）
    let time_test_memories = [ ("最新的重要信息 - 刚刚学习的概念", 0.7, "newest"), ("较新的信息 - 昨天学习的内容", 0.7, "recent"), ("较旧的信息 - 上周学习的内容", 0.7, "older"), ("最旧的信息 - 很久以前的内容", 0.7, "oldest") ];

    console.log(`\n📝 添加不同时期的记忆...`);
    for (const content, importance, age_category of time_test_memories) {
      this.memory_tool.run({ "action":"add", "content":content, "memory_type":"working", "importance":importance, "age_category":age_category, "timestamp_category":age_category });

    }
    // 搜索测试时间衰减效果
    console.log(`\n🔍 时间衰减效果测试:`);
    let result = this.memory_tool.run({ "action":"search", "query":"学习的内容", "memory_type":"working", "limit":4 });
    console.log("搜索结果（注意时间因素对排序的影响）:");
    console.log(result);

  }
  demonstrate_automatic_cleanup() {
    /** 演示自动清理机制 */
    console.log("\n🧹 自动清理机制演示");
    console.log("-".repeat(40));

    console.log("自动清理机制:");
    console.log("• 过期记忆自动清理");
    console.log("• 容量超限时清理低优先级记忆");
    console.log("• 保持系统性能和响应速度");
    console.log("• 模拟工作记忆的有限容量");

    // 获取清理前的状态
    let stats_before = this.memory_tool.run({"action":"stats"});
    console.log(`\n清理前状态: ${stats_before}`);

    // 添加一些低重要性的记忆
    console.log(`\n📝 添加低重要性记忆...`);
    for (let i = 0; i < 5; i++) {
      this.memory_tool.run({ "action":"add", "content":`低重要性临时记忆 ${i+1}`, "memory_type":"working", "importance":0.1 + i * 0.05, "temporary":true, "cleanup_test":true });

    }
    // 触发基于重要性的清理
    console.log(`\n🧹 执行基于重要性的清理...`);
    let cleanup_result = this.memory_tool.run({ "action":"forget", "strategy":"importance_based", "threshold":0.3 });
    console.log(`清理结果: ${cleanup_result}`);

    // 获取清理后的状态
    let stats_after = this.memory_tool.run({"action":"stats"});
    console.log(`\n清理后状态: ${stats_after}`);

  }
  demonstrate_performance_characteristics() {
    /** 演示性能特征 */
    console.log("\n⚡ 性能特征演示");
    console.log("-".repeat(40));

    console.log("工作记忆性能特点:");
    console.log("• 纯内存存储，访问速度极快");
    console.log("• 无需磁盘I/O，响应时间短");
    console.log("• 适合频繁访问的临时数据");
    console.log("• 系统重启后数据丢失（符合设计）");

    // 性能测试
    console.log(`\n⏱️ 性能测试:`);

    // 批量添加测试
    let start_time = time.time();
    for (let i = 0; i < 20; i++) {
      this.memory_tool.run({ "action":"add", "content":`性能测试记忆 ${i+1}`, "memory_type":"working", "importance":0.5, "performance_test":true });
    }
    let add_time = time.time() - start_time;
    console.log(`批量添加20条记忆耗时: ${add_time:.3f}秒`);

    // 批量搜索测试
    start_time = time.time();
    for (let i = 0; i < 10; i++) {
      this.memory_tool.run({ "action":"search", "query":`性能测试`, "memory_type":"working", "limit":3 });
    }
    let search_time = time.time() - start_time;
    console.log(`批量搜索10次耗时: ${search_time:.3f}秒`);

    // 获取最终统计
    let final_stats = this.memory_tool.run("stats");
    console.log(`\n📊 最终统计: ${final_stats}`);

  }
}
function main() {
  /** 主函数 */
  console.log("🧠 WorkingMemory实现详解");
  console.log("展示工作记忆的核心特性和实现机制");
  console.log("=".repeat(60));

  try {
    let demo = WorkingMemoryDemo();

    // 1. 容量管理演示
    demo.demonstrate_capacity_management();

    // 2. 混合检索策略演示
    demo.demonstrate_mixed_retrieval_strategy();

    // 3. 时间衰减机制演示
    demo.demonstrate_time_decay_mechanism();

    // 4. 自动清理机制演示
    demo.demonstrate_automatic_cleanup();

    // 5. 性能特征演示
    demo.demonstrate_performance_characteristics();

    console.log("\n" + "=".repeat(60));
    console.log("🎉 WorkingMemory实现演示完成！");
    console.log("=".repeat(60));

    console.log("\n✨ 工作记忆核心特性:");
    console.log("1. 🧠 有限容量 - 模拟人类工作记忆限制");
    console.log("2. ⚡ 高速访问 - 纯内存存储，响应迅速");
    console.log("3. 🔍 混合检索 - 语义+关键词+时间+重要性");
    console.log("4. ⏰ 时间衰减 - 新信息优先，旧信息衰减");
    console.log("5. 🧹 自动清理 - TTL机制+优先级管理");

    console.log("\n🎯 设计理念:");
    console.log("• 临时性 - 存储当前会话的临时信息");
    console.log("• 高效性 - 快速访问和处理能力");
    console.log("• 智能性 - 自动管理和优化策略");
    console.log("• 仿生性 - 模拟人类工作记忆特点");

  } catch (e) {
    console.log(`\n❌ 演示过程中发生错误: ${e}`);
    import traceback from 'traceback';
    traceback.print_exc();

  }
}
// Entry point
  main();