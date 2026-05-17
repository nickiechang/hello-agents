/** 10.3.4 在智能体中使用A2A工具 （3）高级用法：Agent间协商 */

import { A2AServer, A2AClient } from 'hello_agents/protocols';
import threading from 'threading';
import time from 'time';

// 创建两个需要协商的Agent
let agent1 = A2AServer({ name: "agent1", description: "Agent 1" });

// @agent1.skill("propose")
function handle_proposal(text) {
  /** 处理协商提案 */
  import re from 're';
  import json from 'json';

  // 解析提案
  let match = re.search(r'propose\s+(.+)', text, re.IGNORECASE);
  let proposal_str = match.group(1).trim() if match else text;

  try {
    let proposal = eval(proposal_str);
    let task = proposal.get("task");
    let deadline = proposal.get("deadline");

    // 评估提案
    if (deadline >= 7) { ; }
      let result = {"accepted": true, "message": "接受提案"};
    } else {
      result = { "accepted": false, "message": "时间太紧", "counter_proposal": {"deadline": 7} };
    return String(result);
  }
  } catch (e) {
    return String({"accepted": false, "message": "无效的提案格式"});

}
let agent2 = A2AServer({ name: "agent2", description: "Agent 2" });

// @agent2.skill("negotiate")
function negotiate_task(text) {
  /** 发起协商 */
  import re from 're';

  // 解析任务和截止日期
  let match = re.search(r'negotiate\s+task:(.+?)\s+deadline:(\d+)', text, re.IGNORECASE);
  if (match) {
    let task = match.group(1).trim();
    let deadline = parseInt(match.group(2, 10));

    // 向agent1发送提案
    let proposal = {"task": task, "deadline": deadline};
    return String({"status": "negotiating", "proposal": proposal});
  }
  } else {
    return String({"status": "error", "message": "无效的协商请求"});

}
// 启动服务
// Entry point
  threading.Thread({ target: lambda: agent1.run({ port: 7000 }), daemon: true }).start();
  threading.Thread({ target: lambda: agent2.run({ port: 7001 }), daemon: true }).start();
  time.sleep(2);

  // 测试协商流程
  let client1 = A2AClient("http://localhost:7000");
  let client2 = A2AClient("http://localhost:7001");

  // Agent2发起协商
  let negotiation = client2.execute_skill("negotiate", "negotiate task:开发新功能 deadline:5");
  console.log(`协商请求：${negotiation.get('result')}`);

  // Agent1评估提案
  proposal = client1.execute_skill("propose", "propose {'task': '开发新功能', 'deadline': 5}");
  console.log(`提案评估：${proposal.get('result')}`);

  // 保持服务运行
  try {
    while (true) {
      time.sleep(1);
    }
  } catch (e) {
    console.log("\n服务已停止");


  }