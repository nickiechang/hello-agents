/** 第十二章：BFCL一键评估脚本 本脚本提供完整的BFCL评估流程： 1. 自动检查和准备BFCL数据 2. 运行HelloAgents评估 3. 导出BFCL格式结果 4. 调用BFCL官方评估工具 5. 展示评估结果 使用方法： python examples/04_run_bfcl_evaluation.py 可选参数： --category: 评估类别（默认：simple_python） --samples: 样本数量（默认：5，设为0表示全部） --model-name: 模型名称（默认：HelloAgents） */

import sys from 'sys';
import subprocess from 'subprocess';
import { Path } from 'pathlib';
import argparse from 'argparse';
import json from 'json';

// 添加项目路径
let project_root = Path(__file__).parent.parent;
sys.path.unshift(String(project_root));

import { SimpleAgent, HelloAgentsLLM } from 'hello_agents';
import { BFCLDataset, BFCLEvaluator } from 'hello_agents/evaluation';


// 函数调用系统提示词
let FUNCTION_CALLING_SYSTEM_PROMPT = `你是一个专业的函数调用助手。 你的任务是：根据用户的问题和提供的函数定义，生成正确的函数调用。 输出格式要求： 1. 必须是纯JSON格式，不要添加任何解释文字 2. 使用JSON数组格式：[{"name": "函数名", "arguments": {"参数名": "参数值"}}] 3. 如果需要调用多个函数，在数组中添加多个对象 4. 如果不需要调用函数，返回空数组：[] 示例： 用户问题：查询北京的天气 可用函数：get_weather(city: str) 正确输出：[{"name": "get_weather", "arguments": {"city": "北京"}}] 注意： - 只输出JSON，不要添加"好的"、"我来帮你"等额外文字 - 参数值必须与函数定义的类型匹配 - 参数名必须与函数定义完全一致 `;


function check_bfcl_data(bfcl_data_dir) {
  /** 检查BFCL数据是否存在 */
  if (!bfcl_data_dir.exists()) {
    console.log(`\n❌ BFCL数据目录不存在: ${bfcl_data_dir}`);
    console.log(`\n请先克隆BFCL仓库：`);
    console.log(`   git clone --depth 1 https://github.com/ShishirPatil/gorilla.git temp_gorilla`);
    return false;
  }
  return true;


}
function run_evaluation(category, max_samples, model_name) {
  /** 运行HelloAgents评估 */
  console.log("\n" + "=".repeat(60));
  console.log("步骤1: 运行HelloAgents评估");
  console.log("=".repeat(60));

  // BFCL数据目录
  let bfcl_data_dir = project_root / "temp_gorilla" / "berkeley-function-call-leaderboard" / "bfcl_eval" / "data";

  // 检查数据
  if (!check_bfcl_data(bfcl_data_dir)) {
    return null;

  }
  // 加载数据集
  console.log(`\n📚 加载BFCL数据集...`);
  let dataset = BFCLDataset({ bfcl_data_dir: String(bfcl_data_dir), category: category });

  // 创建智能体
  console.log(`\n🤖 创建智能体...`);
  let llm = HelloAgentsLLM();
  let agent = SimpleAgent({ name: model_name, llm: llm, system_prompt: FUNCTION_CALLING_SYSTEM_PROMPT, enable_tool_calling: false });
  console.log(`   智能体: ${model_name}`);
  console.log(`   LLM: ${llm.provider}`);

  // 创建评估器
  let evaluator = BFCLEvaluator({ dataset: dataset, category: category });

  // 运行评估（传递max_samples参数）
  console.log(`\n🔄 开始评估...`);
  if (max_samples > 0) {
    console.log(`   样本数量: ${max_samples}`);
    let results = evaluator.evaluate(agent, { max_samples: max_samples });
  }
  } else {
    console.log(`   样本数量: 全部`);
    results = evaluator.evaluate(agent, { max_samples: null });

  // 显示结果
  console.log(`\n📊 评估结果:`);
  console.log(`   准确率: ${results['overall_accuracy']:.2%}`);
  console.log(`   正确数: ${results['correct_samples']}/${results['total_samples']}`);

  return results;


}
function export_bfcl_format(results, category, model_name) {
  /** 导出BFCL格式结果 */
  console.log("\n" + "=".repeat(60));
  console.log("步骤2: 导出BFCL格式结果");
  console.log("=".repeat(60));

  // 输出目录
  let output_dir = project_root / "evaluation_results" / "bfcl_official";
  output_dir.mkdir({ parents: true, exist_ok: true });

  // 输出文件
  let output_file = output_dir / `BFCL_v4_${category}_result.json`;

  // 创建评估器（用于导出）
  let bfcl_data_dir = project_root / "temp_gorilla" / "berkeley-function-call-leaderboard" / "bfcl_eval" / "data";
  let dataset = BFCLDataset({ bfcl_data_dir: String(bfcl_data_dir), category: category });
  let evaluator = BFCLEvaluator({ dataset: dataset, category: category });

  // 导出
  evaluator.export_to_bfcl_format(results, output_file);

  return output_file;


}
function copy_to_bfcl_result_dir(source_file, model_name, category) {
  /** 复制结果文件到BFCL结果目录 */
  console.log("\n" + "=".repeat(60));
  console.log("步骤3: 准备BFCL官方评估");
  console.log("=".repeat(60));

  // BFCL结果目录
  // 注意：BFCL会将模型名中的"/"替换为"_"
  let safe_model_name = model_name.replace("/", "_");
  let result_dir = project_root / "result" / safe_model_name;
  result_dir.mkdir({ parents: true, exist_ok: true });

  // 目标文件
  let target_file = result_dir / `BFCL_v4_${category}_result.json`;

  // 复制文件
  import shutil from 'shutil';
  shutil.copy(source_file, target_file);

  console.log(`\n✅ 结果文件已复制到:`);
  console.log(`   ${target_file}`);

  return target_file;


}
function run_bfcl_official_eval(model_name, category) {
  /** 运行BFCL官方评估 */
  console.log("\n" + "=".repeat(60));
  console.log("步骤4: 运行BFCL官方评估");
  console.log("=".repeat(60));

  try {
    // 设置环境变量
    import os from 'os';
    process.env.PYTHONUTF8 = '1';

    // 运行BFCL评估
    let cmd = [ "bfcl", "evaluate", "--model", model_name, "--test-category", category, "--partial-eval" ];

    console.log(`\n🔄 运行命令: ${cmd.join(' ')}`);

    let result = subprocess.run(cmd, { cwd: String(project_root), capture_output: true, text: true, encoding: 'utf-8' });

    // 显示输出
    if (result.stdout) {
      console.log(result.stdout);

    }
    if (result.returncode != 0) {
      console.log(`\n❌ BFCL评估失败:`);
      if (result.stderr) {
        console.log(result.stderr);
      }
      return false;

    }
    return true;

  } catch (e) {
    console.log("\n❌ 未找到bfcl命令");
    console.log("   请先安装: pip install bfcl-eval");
    return false;
  } catch (e) {
    console.log(`\n❌ 运行BFCL评估时出错: ${e}`);
    return false;


  }
}
function show_results(model_name, category) {
  /** 展示评估结果 */
  console.log("\n" + "=".repeat(60));
  console.log("步骤5: 展示评估结果");
  console.log("=".repeat(60));

  // CSV文件
  let csv_file = project_root / "score" / "data_non_live.csv";

  if (csv_file.exists()) {
    console.log(`\n📊 评估结果汇总:`);
    // with open(csv_file, 'r', { encoding: 'utf-8' }) as f
    {
      let content = f.read();
      console.log(content);
    }
  }
  } else {
    console.log(`\n⚠️ 未找到评估结果文件: ${csv_file}`);

  // 详细评分文件
  let safe_model_name = model_name.replace("/", "_");
  let score_file = project_root / "score" / safe_model_name / "non_live" / `BFCL_v4_${category}_score.json`;

  if (score_file.exists()) {
    console.log(`\n📝 详细评分文件:`);
    console.log(`   ${score_file}`);

    // 读取并显示准确率
    // with open(score_file, 'r', { encoding: 'utf-8' }) as f
    {
      let first_line = f.readline();
      let summary = json.loads(first_line);
      console.log(`\n🎯 最终结果:`);
      console.log(`   准确率: ${summary['accuracy']:.2%}`);
      console.log(`   正确数: ${summary['correct_count']}/${summary['total_count']}`);


    }
  }
}
function main() {
  /** 主函数 */
  let parser = argparse.ArgumentParser({ description: "BFCL一键评估脚本" });
  parser.add_argument("--category", { default: "simple_python", help: "评估类别" });
  parser.add_argument("--samples", { type: int, default: 5, help: "样本数量（0表示全部）" });
  parser.add_argument("--model-name", { default: "Qwen/Qwen3-8B", help: "模型名称（必须是BFCL支持的模型，运行'bfcl models'查看）" });

  let args = parser.parse_args();

  console.log("=".repeat(60));
  console.log("BFCL一键评估脚本");
  console.log("=".repeat(60));
  console.log(`\n配置:`);
  console.log(`   评估类别: ${args.category}`);
  console.log(`   样本数量: ${args.samples if args.samples > 0 else '全部'}`);
  console.log(`   模型名称: ${args.model_name}`);

  // 步骤1: 运行评估
  let results = run_evaluation(args.category, args.samples, args.model_name);
  if (!results) {
    return;

  }
  // 步骤2: 导出BFCL格式
  let output_file = export_bfcl_format(results, args.category, args.model_name);

  // 步骤3: 复制到BFCL结果目录
  copy_to_bfcl_result_dir(output_file, args.model_name, args.category);

  // 步骤4: 运行BFCL官方评估
  if (!run_bfcl_official_eval(args.model_name, args.category)) {
    console.log("\n⚠️ BFCL官方评估失败，但HelloAgents评估已完成");
    return;

  }
  // 步骤5: 展示结果
  show_results(args.model_name, args.category);

  console.log("\n" + "=".repeat(60));
  console.log("✅ 评估完成！");
  console.log("=".repeat(60));


}
// Entry point
  main();

