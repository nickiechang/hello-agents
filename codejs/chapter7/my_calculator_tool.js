// my_calculator_tool.py
import ast from 'ast';
import operator from 'operator';
import math from 'math';
import { ToolRegistry } from 'hello_agents';

function my_calculate(expression) {
  /** 简单的数学计算函数 */
  if (!expression.trim()) {
    return "计算表达式不能为空";

  }
  // 支持的基本运算
  let operators = { ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv, };

  // 支持的基本函数
  let functions = { 'sqrt': Math.sqrt, 'pi': Math.pi, };

  try {
    let node = ast.parse(expression, { mode: 'eval' });
    let result = _eval_node(node.body, operators, functions);
    return String(result);
  }
  } catch (e) {
    return "计算失败，请检查表达式格式";

}
function _eval_node(node, operators, functions) {
  /** 简化的表达式求值 */
  if (node instanceof ast.Constant) {
    return node.value;
  } else if (node instanceof ast.BinOp) {
    let left = _eval_node(node.left, operators, functions);
    let right = _eval_node(node.right, operators, functions);
    let op = operators.get(typeof node.op);
    return op(left, right);
  } else if (node instanceof ast.Call) {
    let func_name = node.func.id;
    if (functions.includes(func_name)) {
      let args = [_eval_node(arg, operators, functions) for node.args.includes(arg)];
      return functions[func_name](*args);
    }
  } else if (node instanceof ast.Name) {
    if (functions.includes(node.id)) {
      return functions[node.id];

    }
  }
}
function create_calculator_registry() {
  /** 创建包含计算器的工具注册表 */
  let registry = ToolRegistry();

  // 注册计算器函数
  registry.register_function({ name: "my_calculator", description: "简单的数学计算工具，支持基本运算(+,-,*,/)和sqrt函数", func: my_calculate });

  return registry;
}