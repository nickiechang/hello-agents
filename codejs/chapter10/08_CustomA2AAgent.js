import { A2AServer, A2A_AVAILABLE } from 'hello_agents/protocols/a2a/implementation';

function create_custom_agent() {
  /** 创建自定义智能体 */
  if (!A2A_AVAILABLE) {
    console.log("请先安装 A2A SDK: pip install a2a-sdk");
    return null;

  }
  // 创建智能体
  let agent = A2AServer({ name: "my-custom-agent", description: "我的自定义智能体", capabilities: {"custom": ["skill1", "skill2"]} });

  // 添加技能
  // @agent.skill("greet")
  function greet_user(name) {
    /** 问候用户 */
    return `你好，${name}！我是自定义智能体。`;

  }
  // @agent.skill("calculate")
  function simple_calculate(expression) {
    /** 简单计算 */
    try {
      // 安全的计算（仅支持基本运算）
      let allowed_chars = new Set('0123456789+-*/(). ');
      if (all(allowed_chars.includes(c) for expression.includes(c))) {
        let result = eval(expression);
        return `计算结果: ${expression} = ${result}`;
      }
      } else {
        return "错误: 只支持基本数学运算";
    } catch (e) {
      return `计算错误: ${e}`;

    }
  }
  return agent;

}
// 创建并测试自定义智能体
let custom_agent = create_custom_agent();
if (custom_agent) {
  // 测试技能
  console.log("测试问候技能:");
  let result1 = custom_agent.skills["greet"]("张三");
  console.log(result1);

  console.log("\n测试计算技能:");
  let result2 = custom_agent.skills["calculate"]("10 + 5 * 2");
  console.log(result2);
}