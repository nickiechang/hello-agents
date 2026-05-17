/** A2A 协议 + HelloAgents SimpleAgent 集成案例 展示如何将 A2A 协议的 Agent 作为工具集成到 SimpleAgent 中 */

import { A2AServer, A2AClient } from 'hello_agents/protocols';
import { SimpleAgent, HelloAgentsLLM } from 'hello_agents';
import { ToolRegistry, Tool, ToolParameter } from 'hello_agents/tools';
import threading from 'threading';
import time from 'time';
import { Dict, Any } from 'typing';

// ============================================================
// 1. 创建专业 A2A Agent 服务
// ============================================================

// 技术专家 Agent
let tech_expert = A2AServer({ name: "tech_expert", description: "技术专家，回答技术相关问题", version: "1.0.0" });

// @tech_expert.skill("answer")
function answer_tech_question(text) {
  /** 回答技术问题 */
  import re from 're';
  let match = re.search(r'answer\s+(.+)', text, re.IGNORECASE);
  let question = match.group(1).trim() if match else text;

  console.log(`  [技术专家] 回答问题: ${question}`);
  return `技术回答：关于'${question}'，这是一个技术问题的专业解答...`;

}
// 销售顾问 Agent
let sales_advisor = A2AServer({ name: "sales_advisor", description: "销售顾问，回答销售问题", version: "1.0.0" });

// @sales_advisor.skill("answer")
function answer_sales_question(text) {
  /** 回答销售问题 */
  import re from 're';
  let match = re.search(r'answer\s+(.+)', text, re.IGNORECASE);
  let question = match.group(1).trim() if match else text;

  console.log(`  [销售顾问] 回答问题: ${question}`);
  return `销售回答：关于'${question}'，我们有特别优惠...`;

}
// ============================================================
// 2. 启动 A2A Agent 服务
// ============================================================

console.log("=".repeat(60));
console.log("🚀 启动专业 Agent 服务");
console.log("=".repeat(60));

threading.Thread({ target: lambda: tech_expert.run({ port: 6000 }), daemon: true }).start();
threading.Thread({ target: lambda: sales_advisor.run({ port: 6001 }), daemon: true }).start();

console.log("✓ 技术专家 Agent 启动在 http://localhost:6000");
console.log("✓ 销售顾问 Agent 启动在 http://localhost:6001");

console.log("\n⏳ 等待服务启动...");
time.sleep(3);

// ============================================================
// 3. 创建 A2A 工具（封装 A2A Agent 为 Tool）
// ============================================================

class A2ATool extends Tool {
  /** 将 A2A Agent 封装为 HelloAgents Tool */

  constructor(name, description, agent_url, skill_name = "answer") {
    this.agent_url = agent_url;
    this.skill_name = skill_name;
    this.client = A2AClient(agent_url);
    this._name = name;
    this._description = description;
    this._parameters = [ ToolParameter({ name: "question", type: "string", description: "要问的问题", required: true }) ];

  }
  get name() {
    return this._name;

  }
  get description() {
    return this._description;

  }
  get_parameters() {
    /** 获取工具参数 */
    return this._parameters;

  }
  run(...kwargs) {
    /** 执行工具 */
    let question = (kwargs['question'] ?? '');
    let result = this.client.execute_skill(this.skill_name, `answer ${question}`);
    if (result.get('status') == 'success') {
      return (result['result'] ?? 'No response');
    }
    } else {
      return `Error: ${(result['error'] ?? 'Unknown error')}`;

  }
}
// 创建工具
let tech_tool = A2ATool({ name: "tech_expert", description: "技术专家，回答技术相关问题", agent_url: "http://localhost:6000" });

let sales_tool = A2ATool({ name: "sales_advisor", description: "销售顾问，回答销售相关问题", agent_url: "http://localhost:6001" });

// ============================================================
// 4. 创建 SimpleAgent（使用 A2A 工具）
// ============================================================

console.log("\n" + "=".repeat(60));
console.log("🤖 创建接待员 SimpleAgent");
console.log("=".repeat(60));

// 初始化 LLM
let llm = HelloAgentsLLM();

// 创建接待员 Agent
let receptionist = SimpleAgent({ name: "接待员", llm: llm, system_prompt: `你是客服接待员，负责： 1. 分析客户问题类型（技术问题 || 销售问题） 2. 使用合适的工具（tech_expert 或 sales_advisor）获取答案 3. 整理答案并返回给客户 可用工具： - tech_expert: 回答技术问题 - sales_advisor: 回答销售问题 请保持礼貌和专业。` });

// 添加 A2A 工具
receptionist.add_tool(tech_tool);
receptionist.add_tool(sales_tool);

console.log("✓ 接待员 Agent 创建完成");
console.log("✓ 已集成 A2A 工具: tech_expert, sales_advisor");

// ============================================================
// 5. 测试集成系统
// ============================================================

console.log("\n" + "=".repeat(60));
console.log("🧪 测试 A2A + SimpleAgent 集成");
console.log("=".repeat(60));

// 测试问题
let test_questions = [ "你们的产品有什么优惠活动吗？", "如何配置服务器的SSL证书？", "我想了解一下价格方案" ];

for (const i, question of /* enumerate(*/test_questions, 1)) {
  console.log(`\n问题 ${i}: ${question}`);
  console.log("-".repeat(60));

  try {
    // 使用 SimpleAgent 的 run 方法
    let response = receptionist.run(question);
    console.log(`回答: ${response}`);
  } catch (e) {
    console.log(`错误: ${String(e)}`);
    import traceback from 'traceback';
    traceback.print_exc();

  }
  console.log();

}
// ============================================================
// 6. 保持服务运行
// ============================================================

console.log("=".repeat(60));
console.log("💡 系统仍在运行");
console.log("=".repeat(60));
console.log("你可以继续测试或按 Ctrl+C 停止\n");

try {
  while (true) {
    time.sleep(1);
  }
} catch (e) {
  console.log("\n\n✅ 系统已停止");


}