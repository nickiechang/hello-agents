// test_plan_solve_agent.py
import { load_dotenv } from 'dotenv';
import { HelloAgentsLLM } from 'hello_agents/core/llm';
import { MyPlanAndSolveAgent } from 'my_plan_solve_agent';

// 加载环境变量
load_dotenv();

// 创建LLM实例
let llm = HelloAgentsLLM();

// 创建自定义PlanAndSolveAgent
let agent = MyPlanAndSolveAgent({ name: "我的规划执行助手", llm: llm });

// 测试复杂问题
let question = "一个水果店周一卖出了15个苹果。周二卖出的苹果数量是周一的两倍。周三卖出的数量比周二少了5个。请问这三天总共卖出了多少个苹果？";

let result = agent.run(question);
console.log(`\n最终结果: ${result}`);

// 查看对话历史
console.log(`对话历史: ${len(agent.get_history())} 条消息`);