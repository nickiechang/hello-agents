//!/usr/bin/env python3
// -*- coding: utf-8 -*-
/** 代码示例 10: RAG完整处理管道 展示从文档处理到智能问答的完整RAG流程 */

import os from 'os';
import time from 'time';
import json from 'json';
import { datetime } from 'datetime';
import { List, Dict, Any, Optional } from 'typing';
import { RAGTool } from 'hello_agents/tools';
import { load_dotenv } from 'dotenv';
load_dotenv();

class RAGPipelineComplete {
  /** RAG完整处理管道演示类 */

  constructor() {
    this.setup_rag_system();

  }
  setup_rag_system() {
    /** 设置RAG系统 */
    console.log("📚 RAG完整处理管道演示");
    console.log("=".repeat(60));

    // 初始化RAG工具
    this.rag_tool = RAGTool({ knowledge_base_path: "./rag_pipeline_kb", rag_namespace: "complete_pipeline" });

    console.log("✅ RAG系统初始化完成");

    // 显示系统配置
    console.log(`\n📊 系统配置:`);
    console.log(`  知识库路径: ./rag_pipeline_kb`);
    console.log(`  命名空间: complete_pipeline`);
    console.log(`  支持格式: PDF, DOCX, TXT, MD, HTML, JSON`);

  }
  demonstrate_document_ingestion() {
    /** 演示文档摄取过程 */
    console.log("\n📥 文档摄取过程演示");
    console.log("-".repeat(60));

    console.log("🔍 文档摄取特点:");
    console.log("• 📄 多格式文档支持");
    console.log("• 🔄 MarkItDown格式转换");
    console.log("• ✂️ 智能文档分块");
    console.log("• 🎯 元数据提取");

    // 演示不同类型文档的处理
    console.log(`\n1. 多格式文档处理:`);

    // 模拟不同格式的文档
    let documents = [ { "content": ` 机器学习是人工智能的一个重要分支，它使计算机能够在没有明确编程的情况下学习和改进。 机器学习是一种数据分析方法，它自动化分析模型的构建。它是人工智能的一个分支，基于系统可以从数据中学习、识别模式并在最少人工干预的情况下做出决策的想法。 1. **监督学习**：使用标记的训练数据来学习映射函数 2. **无监督学习**：从未标记的数据中发现隐藏的模式 3. **强化学习**：通过与环境交互来学习最优行为 - 线性回归 - 逻辑回归 - 决策树 - 随机森林 - 支持向量机 - 神经网络 数据预处理是机器学习流程中的关键步骤... `, "document_id": "ml_tutorial_chapter1", "format": "markdown", "metadata": { "title": "机器学习基础教程", "chapter": 1, "author": "AI教学团队", "difficulty": "beginner", "estimated_reading_time": 15 } }, { "content": `深度学习技术报告 执行摘要： 本报告分析了深度学习在计算机视觉领域的最新进展。通过对比不同架构的性能，我们发现Transformer架构在多个任务上都表现出色。 主要发现： 1. Vision Transformer(ViT) 在图像分类任务上超越了传统CNN 2. CLIP模型实现了图像和文本的统一表示 3. 自监督学习方法显著减少了对标注数据的依赖 技术细节： - 数据集：ImageNet-1K, COCO, OpenImages - 评估指标：Top-1准确率, mAP, FID分数 - 计算资源：8x V100 GPU, 训练时间72小时 结论： 深度学习技术在计算机视觉领域持续快速发展，Transformer架构的引入为该领域带来了新的突破。建议在实际项目中优先考虑基于Transformer的模型。 附录： 详细的实验数据和代码实现请参考GitHub仓库。 `, "document_id": "deep_learning_report", "format": "text", "metadata": { "title": "深度学习技术报告", "type": "technical_report", "date": "2024-01-15", "department": "AI研究部", "confidentiality": "internal" } }, { "content": `{ "api_documentation": { "title": "机器学习API文档", "version": "v2.1", "base_url": "https://api.ml-platform.com/v2", "endpoints": [ { "path": "/models", "method": "GET", "description": "获取可用模型列表", "parameters": { "category": "模型类别 (classification, regression, clustering)", "limit": "返回结果数量限制" }, "response": { "models": [ { "id": "model_123", "name": "RandomForest分类器", "category": "classification", "accuracy": 0.95, "training_data_size": 10000 } ] } }, { "path": "/predict", "method": "POST", "description": "使用指定模型进行预测", "parameters": { "model_id": "模型ID", "data": "输入数据" }, "response": { "prediction": "预测结果", "confidence": "置信度", "processing_time": "处理时间(ms)" } } ], "authentication": { "type": "API Key", "header": "X-API-Key", "description": "在请求头中包含API密钥" }, "rate_limits": { "requests_per_minute": 100, "requests_per_day": 10000 } } }`, "document_id": "ml_api_docs", "format": "json", "metadata": { "title": "机器学习API文档", "version": "v2.1", "type": "api_documentation", "last_updated": "2024-01-20" } } ];

    // 处理每个文档
    for (const doc of documents) {
      console.log(`\n处理文档: ${doc['document_id']} (${doc['format']})`);

      let result = this.rag_tool.run({"action":"add_text", "text":doc["content"], "document_id":doc["document_id"], **doc["metadata"]});
      console.log(`  摄取结果: ${result}`);

      // 显示文档统计
      let doc_stats = { "字符数": len(doc["content"]), "行数": doc["content"].count('\n') + 1, "格式": doc["format"], "元数据字段": len(doc["metadata"]) };
      console.log(`  文档统计: ${doc_stats}`);

    }
    // 演示批量文档处理
    console.log(`\n2. 批量文档处理:`);

    let batch_documents = [];
    for (let i = 0; i < 3; i++) {
      let batch_doc = { "content": ` 这是第 ${i+1} 个批量处理的文档。它包含了关于人工智能发展的重要信息。 - AI技术趋势分析 - 行业应用案例 - 未来发展预测 人工智能技术在过去几年中取得了显著进展，特别是在深度学习、自然语言处理和计算机视觉领域。 1. 大语言模型的涌现 2. 多模态AI的发展 3. 自动化机器学习的普及 - 医疗诊断 - 金融风控 - 智能制造 - 自动驾驶 这些技术的发展为各行各业带来了新的机遇和挑战。 `, "document_id": `batch_doc_${i+1}`, "metadata": { "batch_id": "batch_001", "sequence": i+1, "topic": "artificial_intelligence", "processing_date": datetime.now().isoformat() } };
      batch_documents.push(batch_doc);

    }
    // 批量处理
    let start_time = time.time();
    for (const doc of batch_documents) {
      result = this.rag_tool.run({"action":"add_text", "text":doc["content"], "document_id":doc["document_id"], **doc["metadata"]});
      console.log(`  批量处理 ${doc['document_id']}: ${result}`);

    }
    let batch_time = time.time() - start_time;
    console.log(`  批量处理耗时: ${batch_time:.3f}秒`);

    // 获取摄取统计
    let stats = this.rag_tool.run({"action":"stats"});
    console.log(`\n📊 文档摄取统计: ${stats}`);

  }
  demonstrate_chunking_strategies() {
    /** 演示文档分块策略 */
    console.log("\n✂️ 文档分块策略演示");
    console.log("-".repeat(60));

    console.log("🔍 分块策略特点:");
    console.log("• 📏 基于语义的智能分块");
    console.log("• 🔗 保持上下文连贯性");
    console.log("• ⚖️ 平衡块大小和信息完整性");
    console.log("• 🎯 优化检索效果");

    // 演示不同分块策略
    console.log(`\n1. 分块策略对比:`);

    // 长文档示例
    let long_document = `# 人工智能发展史 人工智能（Artificial Intelligence, AI）的发展历程可以追溯到20世纪50年代。从最初的符号主义方法到现代的深度学习，AI经历了多次重要的发展阶段。 1950年，阿兰·图灵发表了著名的论文《计算机器与智能》，提出了"图灵测试"的概念。这标志着人工智能研究的正式开始。 - 1956年达特茅斯会议，正式提出"人工智能"概念 - 专家系统的发展，如MYCIN医疗诊断系统 - 逻辑推理和知识表示方法的建立 符号主义方法虽然在某些领域取得了成功，但面临着知识获取瓶颈和常识推理困难等问题。 1986年，Rumelhart等人重新发现了反向传播算法，使得多层神经网络的训练成为可能。 - 多层感知机的成功应用 - 卷积神经网络在图像识别中的应用 - 循环神经网络处理序列数据 由于计算能力和数据量的限制，神经网络在这一时期的应用仍然有限。 2006年，Geoffrey Hinton等人提出了深度信念网络，开启了深度学习的新时代。 - GPU并行计算的应用 - 大数据的可获得性 - 改进的训练算法和正则化技术 - 2012年AlexNet在ImageNet竞赛中的突破性表现 - 2016年AlphaGo击败世界围棋冠军 - 2017年Transformer架构的提出 - 2020年GPT-3等大语言模型的出现 - 多模态AI的发展 - 自监督学习方法的普及 - 神经符号结合的新方法 人工智能正朝着更加通用、可解释和安全的方向发展。通用人工智能（AGI）的实现仍然是一个长期目标。 人工智能的发展是一个螺旋上升的过程，每个阶段都有其独特的贡献和局限性。理解这一发展历程有助于我们更好地把握AI技术的未来方向。 1. Turing, A. M. (1950). Computing machinery && intelligence. 2. Russell, S., & Norvig, P. (2020). Artificial Intelligence: A Modern Approach. 3. Goodfellow, I., Bengio, Y., & Courville, A. (2016). Deep Learning. `;

    // 添加长文档并观察分块效果
    let chunking_result = this.rag_tool.run({"action":"add_text", "text":long_document, "document_id":"ai_history_long", "title":"人工智能发展史", "type":"historical_overview", "chunking_strategy":"semantic"});
    console.log(`长文档分块结果: ${chunking_result}`);

    // 演示不同分块大小的影响
    console.log(`\n2. 分块大小影响分析:`);

    // 搜索测试，观察分块对检索的影响
    let test_queries = [ "图灵测试是什么？", "深度学习的关键技术突破", "AlphaGo的意义", "通用人工智能的未来" ];

    for (const query of test_queries) {
      let start_time = time.time();
      let results = this.rag_tool.run({"action":"search", "query":query, "limit":3});
      let search_time = time.time() - start_time;
      console.log(`  查询: '${query}' (${search_time:.4f}秒)`);
      console.log(`    结果: ${results[:120]}...`);

    }
    // 演示结构化文档的分块
    console.log(`\n3. 结构化文档分块:`);

    let structured_doc = `# Math.pow(机器学习算法手册, 定义)**: 线性回归是一种用于预测连续数值的算法。 **公式**: y = wx + Math.pow(b, 优点)**: 简单易懂，Math.pow(计算效率高, 缺点)**: Math.pow(只能处理线性关系, 应用场景)**: 房价预测、Math.pow(销售预测, 定义)**: 逻辑回归用于二分类问题。 **公式**: p = 1/(1+e^(-wx+b)) **优点**: 输出概率值，Math.pow(可解释性强, 缺点)**: Math.pow(对特征工程要求高, 应用场景)**: 邮件分类、Math.pow(医疗诊断, 定义)**: 基于特征进行分层决策的树形结构。 **算法**: ID3, C4.5, Math.pow(CART, 优点)**: 可解释性强，Math.pow(处理非线性关系, 缺点)**: Math.pow(容易过拟合, 应用场景)**: 信用评估、Math.pow(医疗诊断, 定义)**: 将数据分为K个簇的聚类算法。 **步骤**: 初始化中心点 → 分配样本 → 更新中心点 → Math.pow(重复, 优点)**: Math.pow(简单高效, 缺点)**: Math.pow(需要预设簇数, 应用场景)**: 客户分群、Math.pow(图像分割, 定义)**: 降维算法，保留主要信息。 **原理**: Math.pow(找到数据的主要变化方向, 优点)**: 降低维度，Math.pow(去除噪声, 缺点)**: Math.pow(损失部分信息, 应用场景)**: 数据可视化、特征提取 `;

    let structured_result = this.rag_tool.run({"action":"add_text", "text":structured_doc, "document_id":"ml_algorithms_handbook", "title":"机器学习算法手册", "type":"reference_manual", "structure":"hierarchical"});
    console.log(`结构化文档分块: ${structured_result}`);

    // 测试结构化检索
    let structured_queries = [ "线性回归的优缺点", "K-means聚类算法", "PCA降维原理" ];

    for (const query of structured_queries) {
      results = this.rag_tool.run({"action":"search", "query":query, "limit":2});
      console.log(`  结构化查询 '${query}': ${results[:100]}...`);

    }
  }
  demonstrate_advanced_retrieval() {
    /** 演示高级检索策略 */
    console.log("\n🔍 高级检索策略演示");
    console.log("-".repeat(60));

    console.log("🔍 高级检索特点:");
    console.log("• 🎯 多查询扩展（MQE）");
    console.log("• 💭 假设文档嵌入（HyDE）");
    console.log("• 🔄 混合检索策略");
    console.log("• 📊 相关性重排序");

    // 演示多查询扩展
    console.log(`\n1. 多查询扩展（MQE）演示:`);

    let base_query = "如何提高机器学习模型的性能？";
    console.log(`原始查询: ${base_query}`);

    // 模拟查询扩展
    let expanded_queries = [ "机器学习模型性能优化方法", "提升ML模型准确率的技巧", "模型调优和超参数优化", "机器学习模型评估指标" ];

    console.log(`扩展查询:`);
    for (const i, query of /* enumerate(*/expanded_queries, 1)) {
      console.log(`  ${i}. ${query}`);

    }
    // 执行多查询检索
    let all_results = [];
    for (const query of [base_query] + expanded_queries) {
      let results = this.rag_tool.run({"action":"search", "query":query, "limit":3});
      all_results.push((query, results));
      console.log(`  查询结果 '${query[:20]}...': ${results[:80]}...`);

    }
    // 演示假设文档嵌入（HyDE）
    console.log(`\n2. 假设文档嵌入（HyDE）演示:`);

    let user_question = "什么是深度学习？";
    console.log(`用户问题: ${user_question}`);

    // 生成假设答案
    let hypothetical_answer = `深度学习是机器学习的一个子领域，它使用多层神经网络来学习数据的复杂模式。深度学习模型通过多个隐藏层来提取数据的层次化特征表示。常见的深度学习架构包括卷积神经网络（CNN）、循环神经网络（RNN）和Transformer。深度学习在图像识别、自然语言处理、语音识别等领域取得了突破性进展。`;

    console.log(`假设答案: ${hypothetical_answer[:100]}...`);

    // 使用假设答案进行检索
    let hyde_results = this.rag_tool.run({"action":"search", "query":hypothetical_answer, "limit":5});
    console.log(`HyDE检索结果: ${hyde_results[:120]}...`);

    // 对比直接查询结果
    let direct_results = this.rag_tool.run({"action":"search", "query":user_question, "limit":5});
    console.log(`直接查询结果: ${direct_results[:120]}...`);

    // 演示混合检索策略
    console.log(`\n3. 混合检索策略演示:`);

    let complex_query = "比较监督学习和无监督学习的区别，并给出具体应用例子";
    console.log(`复杂查询: ${complex_query}`);

    // 分解查询
    let sub_queries = [ "监督学习的定义和特点", "无监督学习的定义和特点", "监督学习的应用例子", "无监督学习的应用例子", "监督学习和无监督学习的区别" ];

    console.log(`查询分解:`);
    let mixed_results = {};
    for (const sub_query of sub_queries) {
      results = this.rag_tool.run({"action":"search", "query":sub_query, "limit":2});
      mixed_results[sub_query] = results;
      console.log(`  子查询: ${sub_query}`);
      console.log(`    结果: ${results[:80]}...`);

    }
    // 演示相关性重排序
    console.log(`\n4. 相关性重排序演示:`);

    let ranking_query = "神经网络训练过程";
    console.log(`排序查询: ${ranking_query}`);

    // 获取初始结果
    let initial_results = this.rag_tool.run({"action":"search", "query":ranking_query, "limit":8});
    console.log(`初始检索结果: ${initial_results[:150]}...`);

    // 模拟重排序过程（基于多个因素）
    console.log(`重排序因素:`);
    console.log(`  • 语义相似度权重: 0.6`);
    console.log(`  • 文档新鲜度权重: 0.2`);
    console.log(`  • 文档权威性权重: 0.2`);

    // 最终排序结果
    let final_results = this.rag_tool.run({"action":"search", "query":ranking_query, "limit":5});
    console.log(`重排序后结果: ${final_results[:150]}...`);

  }
  demonstrate_intelligent_qa() {
    /** 演示智能问答生成 */
    console.log("\n🤖 智能问答生成演示");
    console.log("-".repeat(60));

    console.log("🔍 智能问答特点:");
    console.log("• 🎯 问题理解和分类");
    console.log("• 📚 上下文构建");
    console.log("• 💡 答案生成和优化");
    console.log("• 🔗 引用和溯源");

    // 演示不同类型问题的处理
    console.log(`\n1. 不同类型问题处理:`);

    let qa_examples = [ { "question": "什么是机器学习？", "type": "定义类问题", "expected_approach": "提供清晰定义和基本概念" }, { "question": "如何选择合适的机器学习算法？", "type": "方法类问题", "expected_approach": "提供步骤和决策框架" }, { "question": "深度学习和传统机器学习有什么区别？", "type": "比较类问题", "expected_approach": "对比分析优缺点" }, { "question": "为什么神经网络需要激活函数？", "type": "原理类问题", "expected_approach": "解释技术原理和必要性" }, { "question": "在图像分类项目中应该使用哪种算法？", "type": "应用类问题", "expected_approach": "结合场景给出具体建议" } ];

    for (const example of qa_examples) {
      console.log(`\n问题类型: ${example['type']}`);
      console.log(`问题: ${example['question']}`);
      console.log(`处理策略: ${example['expected_approach']}`);

      // 执行问答
      let start_time = time.time();
      let answer = this.rag_tool.run({"action":"ask", "question":example["question"], "limit":4});
      let qa_time = time.time() - start_time;

      console.log(`回答 (${qa_time:.3f}秒): ${answer[:200]}...`);

    }
    // 演示上下文构建过程
    console.log(`\n2. 上下文构建过程演示:`);

    let context_question = "如何防止神经网络过拟合？";
    console.log(`问题: ${context_question}`);

    // 模拟上下文构建步骤
    console.log(`上下文构建步骤:`);
    console.log(`  1. 问题分析 - 识别关键概念：过拟合、神经网络、防止方法`);
    console.log(`  2. 相关文档检索 - 搜索相关技术文档`);
    console.log(`  3. 上下文筛选 - 选择最相关的信息片段`);
    console.log(`  4. 上下文排序 - 按相关性和重要性排序`);

    // 执行上下文构建
    let context_search = this.rag_tool.run({"action":"search", "query":"神经网络过拟合防止方法", "limit":6});
    console.log(`  检索到的上下文: ${context_search[:180]}...`);

    // 生成最终答案
    let final_answer = this.rag_tool.run({"action":"ask", "question":context_question, "limit":5});
    console.log(`  最终答案: ${final_answer[:250]}...`);

    // 演示多轮对话支持
    console.log(`\n3. 多轮对话支持:`);

    let conversation = [ "什么是卷积神经网络？", "它主要用于什么任务？", "相比传统方法有什么优势？", "在实际项目中如何使用？" ];

    console.log(`模拟对话场景:`);
    for (const i, question of /* enumerate(*/conversation, 1)) {
      console.log(`\n  轮次 ${i}: ${question}`);

      // 在多轮对话中，后续问题可能需要前面的上下文
      if (i > 1) {
        let context_query = `卷积神经网络 ${question}`;
      }
      } else {
        context_query = question;

      answer = this.rag_tool.run({"action":"ask", "question":context_query, "limit":3});
      console.log(`  回答: ${answer[:150]}...`);

    }
    // 演示答案质量评估
    console.log(`\n4. 答案质量评估:`);

    let quality_question = "解释反向传播算法的工作原理";
    console.log(`评估问题: ${quality_question}`);

    answer = this.rag_tool.run({"action":"ask", "question":quality_question, "limit":5});

    console.log(`生成答案: ${answer[:300]}...`);

    // 模拟质量评估指标
    let quality_metrics = { "相关性": "高 - 答案直接回应了问题", "准确性": "高 - 技术描述准确", "完整性": "中 - 涵盖了主要概念", "可读性": "高 - 结构清晰易懂", "引用质量": "中 - 基于可靠来源" };

    console.log(`质量评估:`);
    for (const metric, score of Object.entries(quality_metrics)) {
      console.log(`  ${metric}: ${score}`);

    }
  }
  demonstrate_performance_optimization() {
    /** 演示性能优化 */
    console.log("\n⚡ 性能优化演示");
    console.log("-".repeat(60));

    console.log("🔍 性能优化特点:");
    console.log("• 🚀 检索速度优化");
    console.log("• 💾 内存使用优化");
    console.log("• 🎯 结果质量提升");
    console.log("• 📊 系统监控");

    // 演示检索性能测试
    console.log(`\n1. 检索性能测试:`);

    let performance_queries = [ "机器学习基础概念", "深度学习应用场景", "神经网络训练技巧", "数据预处理方法", "模型评估指标" ];

    let total_time = 0;
    let total_queries = performance_queries.length;

    console.log(`执行 ${total_queries} 个查询的性能测试:`);

    for (const i, query of /* enumerate(*/performance_queries, 1)) {
      let start_time = time.time();
      let results = this.rag_tool.run({"action":"search", "query":query, "limit":5});
      let query_time = time.time() - start_time;
      total_time += query_time;

      console.log(`  查询 ${i}: '${query}' - ${query_time:.4f}秒`);

    }
    let avg_time = total_time / total_queries;
    console.log(`\n性能统计:`);
    console.log(`  总耗时: ${total_time:.4f}秒`);
    console.log(`  平均查询时间: ${avg_time:.4f}秒`);
    console.log(`  查询吞吐量: ${1/avg_time:.2f} 查询/秒`);

    // 演示批量处理优化
    console.log(`\n2. 批量处理优化:`);

    let batch_queries = [ "什么是监督学习？", "什么是无监督学习？", "什么是强化学习？", "什么是深度学习？", "什么是神经网络？" ];

    // 单个处理
    start_time = time.time();
    let individual_results = [];
    for (const query of batch_queries) {
      let result = this.rag_tool.run({"action":"search", "query":query, "limit":2});
      individual_results.push(result);
    }
    let individual_time = time.time() - start_time;

    console.log(`  单个处理耗时: ${individual_time:.4f}秒`);

    // 模拟批量处理（实际实现中可能有优化）
    start_time = time.time();
    let batch_results = [];
    for (const query of batch_queries) {
      result = this.rag_tool.run({"action":"search", "query":query, "limit":2});
      batch_results.push(result);
    }
    let batch_time = time.time() - start_time;

    console.log(`  批量处理耗时: ${batch_time:.4f}秒`);
    console.log(`  性能提升: ${((individual_time - batch_time) / individual_time * 100):.1f}%`);

    // 演示缓存机制
    console.log(`\n3. 缓存机制演示:`);

    let cache_query = "机器学习算法分类";

    // 第一次查询（无缓存）
    start_time = time.time();
    let first_result = this.rag_tool.run({"action":"search", "query":cache_query, "limit":3});
    let first_time = time.time() - start_time;
    console.log(`  首次查询: ${first_time:.4f}秒`);

    // 第二次查询（可能有缓存）
    start_time = time.time();
    let second_result = this.rag_tool.run({"action":"search", "query":cache_query, "limit":3});
    let second_time = time.time() - start_time;
    console.log(`  重复查询: ${second_time:.4f}秒`);

    if (second_time < first_time) {
      let speedup = (first_time - second_time) / first_time * 100;
      console.log(`  缓存加速: ${speedup:.1f}%`);

    }
    // 演示系统监控
    console.log(`\n4. 系统监控:`);

    // 获取系统统计
    let system_stats = this.rag_tool.run({"action":"stats"});
    console.log(`  系统统计: ${system_stats}`);

    // 模拟资源使用监控
    let resource_usage = { "文档数量": "15个", "索引大小": "约2.5MB", "内存使用": "约128MB", "平均响应时间": `${avg_time:.4f}秒`, "成功率": "100%" };

    console.log(`  资源使用情况:`);
    for (const metric, value of Object.entries(resource_usage)) {
      console.log(`    ${metric}: ${value}`);

    }
  }
}
function main() {
  /** 主函数 */
  console.log("📚 RAG完整处理管道演示");
  console.log("展示从文档处理到智能问答的完整RAG流程");
  console.log("=".repeat(80));

  try {
    let demo = RAGPipelineComplete();

    // 1. 文档摄取演示
    demo.demonstrate_document_ingestion();

    // 2. 分块策略演示
    demo.demonstrate_chunking_strategies();

    // 3. 高级检索演示
    demo.demonstrate_advanced_retrieval();

    // 4. 智能问答演示
    demo.demonstrate_intelligent_qa();

    // 5. 性能优化演示
    demo.demonstrate_performance_optimization();

    console.log("\n" + "=".repeat(80));
    console.log("🎉 RAG完整处理管道演示完成！");
    console.log("=".repeat(80));

    console.log("\n✨ RAG管道核心特性:");
    console.log("1. 📥 多格式文档摄取 - 支持PDF、DOCX、TXT、MD等");
    console.log("2. ✂️ 智能文档分块 - 基于语义的分块策略");
    console.log("3. 🔍 高级检索策略 - MQE、HyDE、混合检索");
    console.log("4. 🤖 智能问答生成 - 上下文构建和答案优化");
    console.log("5. ⚡ 性能优化 - 缓存、批量处理、监控");

    console.log("\n🎯 技术优势:");
    console.log("• 端到端处理流程");
    console.log("• 多策略检索优化");
    console.log("• 智能上下文构建");
    console.log("• 高质量答案生成");
    console.log("• 全面性能监控");

    console.log("\n💡 应用场景:");
    console.log("• 企业知识库问答");
    console.log("• 技术文档助手");
    console.log("• 学习辅导系统");
    console.log("• 智能客服系统");

  } catch (e) {
    console.log(`\n❌ 演示过程中发生错误: ${e}`);
    import traceback from 'traceback';
    traceback.print_exc();

  }
}
// Entry point
  main();