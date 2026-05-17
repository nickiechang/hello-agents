/** 10.3.3 使用 HelloAgents A2A 工具 （3）创建Agent网络 */

import { A2AServer, A2AClient } from 'hello_agents/protocols';
import threading from 'threading';
import time from 'time';

// 1. 创建多个Agent服务
let researcher = A2AServer({ name: "researcher", description: "研究员" });

// @researcher.skill("research")
function do_research(text) {
  import re from 're';
  let match = re.search(r'research\s+(.+)', text, re.IGNORECASE);
  let topic = match.group(1).trim() if match else text;
  return String({"topic": topic, "findings": `${topic}的研究结果`});

}
let writer = A2AServer({ name: "writer", description: "撰写员" });

// @writer.skill("write")
function write_article(text) {
  import re from 're';
  let match = re.search(r'write\s+(.+)', text, re.IGNORECASE);
  let content = match.group(1).trim() if match else text;

  // 尝试解析研究数据
  try {
    let data = eval(content);
    let topic = (data["topic"] ?? "未知主题");
    let findings = (data["findings"] ?? "无研究结果");
  }
  } catch (e) {
    topic = "未知主题";
    findings = content;

  return `# ${topic}\n\n基于研究：${findings}\n\n文章内容...`;

}
let editor = A2AServer({ name: "editor", description: "编辑" });

// @editor.skill("edit")
function edit_article(text) {
  import re from 're';
  let match = re.search(r'edit\s+(.+)', text, re.IGNORECASE);
  let article = match.group(1).trim() if match else text;

  let result = { "article": article + "\n\n[已编辑优化]", "feedback": "文章质量良好", "approved": true };
  return String(result);

}
// 2. 启动所有服务
threading.Thread({ target: lambda: researcher.run({ port: 5000 }), daemon: true }).start();
threading.Thread({ target: lambda: writer.run({ port: 5001 }), daemon: true }).start();
threading.Thread({ target: lambda: editor.run({ port: 5002 }), daemon: true }).start();
time.sleep(2);  // 等待服务启动

// 3. 创建客户端连接到各个Agent
let researcher_client = A2AClient("http://localhost:5000");
let writer_client = A2AClient("http://localhost:5001");
let editor_client = A2AClient("http://localhost:5002");

// 4. 协作流程
function create_content(topic) {
  // 步骤1：研究
  let research = researcher_client.execute_skill("research", `research ${topic}`);
  let research_data = (research['result'] ?? '');

  // 步骤2：撰写
  let article = writer_client.execute_skill("write", `write ${research_data}`);
  let article_content = (article['result'] ?? '');

  // 步骤3：编辑
  let final = editor_client.execute_skill("edit", `edit ${article_content}`);
  return (final['result'] ?? '');

}
// 使用
// Entry point
  let result = create_content("AI在医疗领域的应用");
  console.log(`\n最终结果：\n${result}`);

