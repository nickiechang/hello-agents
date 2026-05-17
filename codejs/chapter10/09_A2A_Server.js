/** 10.3.3 使用 HelloAgents A2A 工具 （1）创建A2A Agent服务端 */

import { A2AServer } from 'hello_agents/protocols';
import threading from 'threading';
import time from 'time';

// 创建研究员Agent服务
let researcher = A2AServer({ name: "researcher", description: "负责搜索和分析资料的Agent", version: "1.0.0" });

// 定义技能
// @researcher.skill("research")
function handle_research(text) {
  /** 处理研究请求 */
  import re from 're';
  let match = re.search(r'research\s+(.+)', text, re.IGNORECASE);
  let topic = match.group(1).trim() if match else text;

  // 实际的研究逻辑（这里简化）
  let result = { "topic": topic, "findings": `关于${topic}的研究结果...`, "sources": ["来源1", "来源2", "来源3"] };
  return String(result);

}
// 在后台启动服务
function start_server() {
  researcher.run({ host: "localhost", port: 5000 });

}
// Entry point
  let server_thread = threading.Thread({ target: start_server, daemon: true });
  server_thread.start();

  console.log("✅ 研究员Agent服务已启动在 http://localhost:5000");

  // 保持程序运行
  try {
    while (true) {
      time.sleep(1);
    }
  } catch (e) {
    console.log("\n服务已停止");


  }