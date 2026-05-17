//!/usr/bin/env python3
// -*- coding: utf-8 -*-
/** 代码示例 04: RAGTool的MarkItDown处理管道 展示Any格式→Markdown→分块→向量化的完整流程 */

import os from 'os';
import time from 'time';
import tempfile from 'tempfile';
import { RAGTool } from 'hello_agents/tools';
import { load_dotenv } from 'dotenv';
load_dotenv();

class MarkItDownPipelineDemo {
  /** MarkItDown处理管道演示类 */

  constructor() {
    this.rag_tool = RAGTool({ knowledge_base_path: "./demo_rag_kb", rag_namespace: "markitdown_demo" });
    this.temp_dir = tempfile.mkdtemp();

  }
  create_sample_documents() {
    /** 创建多格式示例文档 */
    console.log("📄 创建多格式示例文档");
    console.log("=".repeat(50));

    // 创建Markdown文档
    let markdown_content = `# Python编程指南 Python是一种解释型、高级编程语言。 - 整数：\`42\` - 字符串：\`"Hello World"\` - 列表：\`[1, 2, 3]\` \`\`\`python def greet(name): return \`Hello, ${name}!\` \`\`\` Python支持面向对象编程范式。 \`\`\`python class Person: def __init__(self, name): this.name = name def say_hello(self): return \`Hello, I'm ${this.name}\` \`\`\` `;

    // 创建HTML文档
    let html_content = `<!DOCTYPE html> <html> <head> <title>Web开发基础</title> </head> <body> <h1>HTML基础</h1> <p>HTML是超文本标记语言，用于创建网页结构。</p> <h2>常用标签</h2> <ul> <li>h1-h6: 标题标签</li> <li>p: 段落标签</li> <li>div: 容器标签</li> <li>span: 行内标签</li> </ul> <h2>CSS样式</h2> <p>CSS用于控制网页的样式和布局。</p> <code> body { font-family: Arial, sans-serif; } .container { max-width: 1200px; margin: 0 auto; } </code> </body> </html>`;

    // 创建JSON文档
    let json_content = `{ "project": "HelloAgents", "version": "1.0.0", "description": "AI Agent开发框架", "features": [ "记忆系统", "RAG检索", "工具集成", "多模态支持" ], "components": { "memory": { "types": ["working", "episodic", "semantic", "perceptual"], "storage": ["SQLite", "Qdrant", "Neo4j"] }, "rag": { "formats": ["PDF", "Word", "Excel", "HTML", "Markdown"], "pipeline": ["MarkItDown", "Chunking", "Embedding", "Storage"] } } }`;

    // 创建CSV文档
    let csv_content = `名称,类型,重要性,描述 工作记忆,临时存储,0.7,存储当前会话的临时信息 情景记忆,事件记录,0.8,记录具体的事件和经历 语义记忆,知识存储,0.9,存储概念性知识和规则 感知记忆,多模态,0.6,处理图像音频等感知数据 向量检索,技术组件,0.8,基于语义相似度的检索 知识图谱,技术组件,0.9,实体关系的结构化表示`;

    // 保存文档到临时目录
    let documents = { "python_guide.md": markdown_content, "web_basics.html": html_content, "project_info.json": json_content, "memory_types.csv": csv_content };

    let file_paths = {};
    for (const filename, content of Object.entries(documents)) {
      let file_path = path.join(this.temp_dir, filename);
      // with open(file_path, 'w', { encoding: 'utf-8' }) as f
      {
        f.write(content);
      }
      file_paths[filename] = file_path;
      console.log(`✅ 创建文档: ${filename}`);

    }
    return file_paths;

  }
  demonstrate_markitdown_conversion(file_paths) {
    /** 演示MarkItDown转换过程 */
    console.log("\n🔄 MarkItDown转换过程演示");
    console.log("-".repeat(50));

    console.log("MarkItDown处理流程:");
    console.log("1. 📄 检测文档格式");
    console.log("2. 🔄 转换为Markdown");
    console.log("3. 📝 保持结构信息");
    console.log("4. ✨ 统一格式输出");

    let conversion_results = {};

    for (const filename, file_path of Object.entries(file_paths)) {
      console.log(`\n处理文档: ${filename}`);
      console.log(`原始格式: ${os.path.splitext(filename)[1]}`);

      let start_time = time.time();

      // 使用RAGTool添加文档，内部会调用MarkItDown
      let result = this.rag_tool.run({"action":"add_document", "file_path":file_path});

      let process_time = time.time() - start_time;

      console.log(`处理结果: ${result}`);
      console.log(`处理时间: ${process_time:.3f}秒`);
      console.log(`✅ ${filename} → Markdown → 分块 → 向量化`);

      conversion_results[filename] = { "result": result, "time": process_time };

    }
    return conversion_results;

  }
  demonstrate_markdown_chunking() {
    /** 演示基于Markdown的智能分块 */
    console.log("\n📊 基于Markdown的智能分块演示");
    console.log("-".repeat(50));

    console.log("Markdown分块策略:");
    console.log("• 🏷️ 标题层次感知 - 利用#、##、###结构");
    console.log("• 📝 段落语义保持 - 保持内容完整性");
    console.log("• 🔢 Token精确控制 - 适配嵌入模型");
    console.log("• 🔗 智能重叠策略 - 避免信息丢失");

    // 添加一个复杂的Markdown文档来演示分块
    let complex_markdown = `# 人工智能技术栈 监督学习使用标注数据训练模型，包括分类和回归任务。 - 逻辑回归：用于二分类和多分类问题 - 决策树：基于特征分割的树形结构 - 随机森林：多个决策树的集成方法 - 支持向量机：寻找最优分离超平面 - 线性回归：建立特征与目标的线性关系 - 多项式回归：处理非线性关系 - 岭回归：添加L2正则化的线性回归 无监督学习从无标注数据中发现模式和结构。 - K-means：基于距离的聚类方法 - 层次聚类：构建聚类树状结构 - DBSCAN：基于密度的聚类算法 - PCA：主成分分析，线性降维 - t-SNE：非线性降维，适合可视化 - UMAP：保持局部和全局结构的降维 神经网络是深度学习的基础，模拟人脑神经元结构。 - 神经元：基本计算单元 - 激活函数：引入非线性 - 损失函数：衡量预测误差 - 优化器：更新网络参数 - CNN：卷积神经网络，适合图像处理 - RNN：循环神经网络，处理序列数据 - LSTM：长短期记忆网络，解决梯度消失 - Transformer：注意力机制，处理长序列 - 分词：将文本分割为词汇单元 - 词性标注：识别词汇的语法角色 - 命名实体识别：提取人名、地名等实体 - 情感分析：判断文本的情感倾向 - N-gram：基于统计的语言模型 - Word2Vec：词向量表示学习 - BERT：双向编码器表示 - GPT：生成式预训练模型 `;

    console.log(`\n📝 添加复杂Markdown文档进行分块测试...`);
    let result = this.rag_tool.run({"action":"add_text", "text":complex_markdown, "document_id":"ai_tech_stack", "chunk_size":800, "chunk_overlap":100});

    console.log(`分块结果: ${result}`);

    // 测试基于结构的检索
    console.log(`\n🔍 测试基于Markdown结构的检索:`);

    let search_queries = [ ("监督学习算法", "测试二级标题内容检索"), ("神经网络基础", "测试跨层级内容检索"), ("BERT GPT", "测试具体技术检索"), ("聚类降维", "测试相关概念检索") ];

    for (const query, description of search_queries) {
      console.log(`\n查询: '${query}' (${description})`);
      let search_result = this.rag_tool.run({"action":"search", "query":query, "limit":2});
      console.log(`检索结果: ${search_result[:200]}...`);

    }
  }
  demonstrate_embedding_optimization() {
    /** 演示面向嵌入的Markdown预处理 */
    console.log("\n🎯 面向嵌入的Markdown预处理演示");
    console.log("-".repeat(50));

    console.log("Markdown预处理优化:");
    console.log("• 🏷️ 移除格式标记，保留语义内容");
    console.log("• 🔗 处理链接格式，保留链接文本");
    console.log("• 💻 清理代码块，保留代码内容");
    console.log("• 🧹 清理多余空白，优化向量表示");

    // 演示预处理前后的对比
    let raw_markdown = `## 代码示例 Math.pow(这是一个, 重要的)**Python函数： \`\`\`python def process_data(data): \"\"\"处理数据的函数\"\"\" return [item.trim() for data.includes(item) if item] \`\`\` 更多信息请参考[官方文档](https://docs.python.org)。 *注意*：这个函数会\`自动过滤\`空值。 `;

    console.log(`\n📝 原始Markdown内容:`);
    console.log(raw_markdown);

    // 添加到RAG系统，内部会进行预处理
    let result = this.rag_tool.run({"action":"add_text", "text":raw_markdown, "document_id":"preprocessing_demo"});

    console.log(`\n✅ 预处理并添加完成: ${result}`);

    // 测试预处理后的检索效果
    console.log(`\n🔍 测试预处理后的检索效果:`);
    let search_result = this.rag_tool.run({"action":"search", "query":"Python函数处理数据", "limit":1});
    console.log(`检索结果: ${search_result}`);

  }
  demonstrate_pipeline_performance() {
    /** 演示处理管道性能 */
    console.log("\n⚡ 处理管道性能演示");
    console.log("-".repeat(50));

    console.log("性能测试指标:");
    console.log("• 📄 文档转换速度");
    console.log("• 📊 分块处理效率");
    console.log("• 🎯 向量化时间");
    console.log("• 💾 存储操作耗时");

    // 批量处理性能测试
    let batch_texts = [ `批量处理测试文档 ${i+1}：这是一个用于测试MarkItDown处理管道性能的示例文档。` `文档包含了多种格式的内容，包括标题、段落、列表等结构化信息。` `通过批量处理可以评估系统的整体性能表现。` for Array.from({length: 10}, (_, i) => i).includes(i) ];

    console.log(`\n⏱️ 批量处理性能测试 (10个文档):`);
    let start_time = time.time();

    let batch_result = this.rag_tool.batch_add_texts(batch_texts, { document_ids: [`perf_test_${i+1}` for Array.from({length: 10}, (_, i) => i).includes(i)] });

    let batch_time = time.time() - start_time;

    console.log(`批量处理结果: ${batch_result}`);
    console.log(`总耗时: ${batch_time:.3f}秒`);
    console.log(`平均每文档: ${batch_time/10:.3f}秒`);

    // 获取最终统计
    let stats = this.rag_tool.run({"action":"stats"});
    console.log(`\n📊 最终统计: ${stats}`);

  }
}
function main() {
  /** 主函数 */
  console.log("🔄 RAGTool的MarkItDown处理管道演示");
  console.log("展示Any格式→Markdown→分块→向量化的完整流程");
  console.log("=".repeat(70));

  try {
    let demo = MarkItDownPipelineDemo();

    // 1. 创建多格式示例文档
    let file_paths = demo.create_sample_documents();

    // 2. 演示MarkItDown转换过程
    let conversion_results = demo.demonstrate_markitdown_conversion(file_paths);

    // 3. 演示基于Markdown的智能分块
    demo.demonstrate_markdown_chunking();

    // 4. 演示面向嵌入的预处理优化
    demo.demonstrate_embedding_optimization();

    // 5. 演示处理管道性能
    demo.demonstrate_pipeline_performance();

    console.log("\n" + "=".repeat(70));
    console.log("🎉 MarkItDown处理管道演示完成！");
    console.log("=".repeat(70));

    console.log("\n✨ 处理管道核心特性:");
    console.log("1. 🔄 格式统一 - Any格式→Markdown标准化");
    console.log("2. 🏗️ 结构保持 - 保留文档逻辑结构");
    console.log("3. 📊 智能分块 - 基于Markdown结构的语义分割");
    console.log("4. 🎯 嵌入优化 - 针对向量化的预处理");
    console.log("5. ⚡ 高效处理 - 批量处理和性能优化");

    console.log("\n🎯 技术优势:");
    console.log("• 统一处理 - 一套流程处理所有格式");
    console.log("• 结构感知 - 充分利用Markdown结构信息");
    console.log("• 语义保持 - 在格式转换中保持语义完整性");
    console.log("• 检索优化 - 为向量检索优化的文本表示");

    // 清理临时文件
    import shutil from 'shutil';
    shutil.rmtree(demo.temp_dir);
    console.log(`\n🧹 清理临时文件: ${demo.temp_dir}`);

  } catch (e) {
    console.log(`\n❌ 演示过程中发生错误: ${e}`);
    import traceback from 'traceback';
    traceback.print_exc();

  }
}
// Entry point
  main();