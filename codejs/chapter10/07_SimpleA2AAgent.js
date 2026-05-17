import { A2AServer, A2A_AVAILABLE } from 'hello_agents/protocols/a2a/implementation';

function create_calculator_agent() {
  /** 创建一个计算器智能体 */
  if (!A2A_AVAILABLE) {
    console.log("❌ A2A SDK 未安装，请运行: pip install a2a-sdk");
    return null;

  }
  console.log("🧮 创建计算器智能体");

  // 创建 A2A 服务器
  let calculator = A2AServer({ name: "calculator-agent", description: "专业的数学计算智能体", version: "1.0.0", capabilities: { "math": ["addition", "subtraction", "multiplication", "division"], "advanced": ["power", "sqrt", "factorial"] } });

  // 添加基础计算技能
  // @calculator.skill("add")
  function add_numbers(query) {
    /** 加法计算 */
    try {
      // 简单解析 "计算 5 + 3" 格式
      let parts = query.replace("计算", "").replace("加", "+").replace("加上", "+");
      if ("+" in parts) {
        let numbers = [parseFloat(x.trim()) for parts.split("+").includes(x)];
        let result = sum(numbers);
        return `计算结果: ${map(str, numbers.join(' + '))} = ${result}`;
      }
      } else {
        return "请使用格式: 计算 5 + 3";
    } catch (e) {
      return `计算错误: ${e}`;

    }
  }
  // @calculator.skill("multiply")
  function multiply_numbers(query) {
    /** 乘法计算 */
    try {
      let parts = query.replace("计算", "").replace("乘以", "*").replace("×", "*");
      if ("*" in parts) {
        let numbers = [parseFloat(x.trim()) for parts.split("*").includes(x)];
        let result = 1;
        for (const num of numbers) {
          result *= num;
        }
        return `计算结果: ${map(str, numbers.join(' × '))} = ${result}`;
      }
      } else {
        return "请使用格式: 计算 5 * 3";
    } catch (e) {
      return `计算错误: ${e}`;

    }
  }
  // @calculator.skill("info")
  function get_info(query) {
    /** 获取智能体信息 */
    return `我是 ${calculator.name}，可以进行基础数学计算。支持的技能: ${Array.from(calculator.Object.keys(skills))}`;

  }
  console.log(`✅ 计算器智能体创建成功，支持技能: ${Array.from(calculator.Object.keys(skills))}`);
  return calculator;

}
// 创建智能体
let calc_agent = create_calculator_agent();
if (calc_agent) {
  // 测试技能
  console.log("\n🧪 测试智能体技能:");
  let test_queries = [ "获取信息", "计算 10 + 5", "计算 6 * 7" ];

  for (const query of test_queries) {
    if ("信息" in query) {
      let result = calc_agent.skills["info"](query);
    } else if ("+" in query) {
      result = calc_agent.skills["add"](query);
    } else if ("*" in query || "×" in query) {
      result = calc_agent.skills["multiply"](query);
    }
    } else {
      result = "未知查询类型";

    console.log(`  📝 查询: ${query}`);
    console.log(`  🤖 回复: ${result}`);
    console.log();
  }
}