/** 步骤1：仅生成AIME题目 运行方法： python data_generation/step1_generate_only.py 30 3.0 参数： - 30: 生成题目数量 - 3.0: 每次生成之间的延迟（秒） */

import sys from 'sys';
import { AIMEGenerator } from 'aime_generator';


function main() {
  // 解析命令行参数
  let num_problems = parseInt(sys.argv[1], 10) if sys.argv.length > 1 else 30;
  let delay_seconds = parseFloat(sys.argv[2]) if sys.argv.length > 2 else 3.0;

  console.log("\n" + "=".repeat(80));
  console.log("📝 步骤1: 生成AIME题目");
  console.log("=".repeat(80));
  console.log(`\n配置信息:`);
  console.log(`  - 生成题目数量: ${num_problems}`);
  console.log(`  - API延迟: ${delay_seconds}秒/题`);
  console.log(`  - 生成参考数据: TianHongZXY/aime-1983-2025（900+道题）`);

  // 创建生成器
  let generator = AIMEGenerator({ delay_seconds: delay_seconds });

  // 生成并保存
  let generated_data_path = generator.generate_and_save({ num_problems: num_problems, output_dir: "data_generation/generated_data" });

  console.log(`\n✅ 步骤1完成！生成数据保存在: ${generated_data_path}`);
  console.log(`\n下一步：运行评估`);
  console.log(`python data_generation/step2_evaluate_only.py ${generated_data_path} 2024`);


}
// Entry point
  main();

