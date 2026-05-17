/** TerminalTool 使用示例 展示 TerminalTool 的典型使用模式： 1. 探索式导航 2. 数据文件分析 3. 日志文件分析 4. 代码库分析 */

import os from 'os';
import { Path } from 'pathlib';
import { TerminalTool } from 'hello_agents/tools';

// 获取脚本所在目录
let SCRIPT_DIR = Path(__file__).parent.absolute();


function demo_exploratory_navigation() {
  /** 演示探索式导航 */
  console.log("\n" + "=".repeat(80));
  console.log("场景1: 探索式导航");
  console.log("=".repeat(80) + "\n");

  let terminal = TerminalTool({ workspace: String(SCRIPT_DIR) });

  // 第一步:查看当前目录
  console.log("1. 查看当前目录:");
  let result = terminal.run({"command": "ls -la"});
  console.log(result);

  // 第二步:查看Python文件
  console.log("\n2. 查看Python文件:");
  result = terminal.run({"command": "ls -la *.py"});
  console.log(result);

  // 第三步:查找特定文件
  console.log("\n3. 查找特定模式的文件:");
  result = terminal.run({"command": "find . -name '*codebase_maintainer.py'"});
  console.log(result);

  // 第四步:查看文件内容
  console.log("\n4. 查看文件内容:");
  result = terminal.run({"command": "head -n 20 codebase_maintainer.py"});
  console.log(result);


}
function demo_data_file_analysis() {
  /** 演示数据文件分析 */
  console.log("\n" + "=".repeat(80));
  console.log("场景2: 数据文件分析");
  console.log("=".repeat(80) + "\n");

  let terminal = TerminalTool({ workspace: String(SCRIPT_DIR / "data") });

  // 查看 CSV 文件的前几行
  console.log("1. 查看 CSV 文件前5行:");
  let result = terminal.run({"command": "head -n 5 sales_2024.csv"});
  console.log(result);

  // 统计总行数
  console.log("\n2. 统计文件行数:");
  result = terminal.run({"command": "wc -l *.csv"});
  console.log(result);

  // 提取和统计产品类别
  console.log("\n3. 统计产品类别分布:");
  result = terminal.run({"command": "tail -n +2 sales_2024.csv | cut -d',' -f3 | sort | uniq -c"});
  console.log(result);


}
function demo_log_analysis() {
  /** 演示日志文件分析 */
  console.log("\n" + "=".repeat(80));
  console.log("场景3: 日志文件分析");
  console.log("=".repeat(80) + "\n");

  let terminal = TerminalTool({ workspace: String(SCRIPT_DIR / "logs") });

  // 查看最新的错误日志
  console.log("1. 查看最新的错误日志:");
  let result = terminal.run({"command": "tail -n 50 app.log | grep ERROR"});
  console.log(result);

  // 统计错误类型分布
  console.log("\n2. 统计错误类型分布:");
  result = terminal.run({"command": "grep ERROR app.log | awk '{print $4}' | sort | uniq -c | sort -rn"});
  console.log(result);

  // 查找特定时间段的日志
  console.log("\n3. 查找特定时间段的日志:");
  result = terminal.run({"command": "grep '2024-01-19 15:' app.log | tail -n 20"});
  console.log(result);


}
function demo_codebase_analysis() {
  /** 演示代码库分析 */
  console.log("\n" + "=".repeat(80));
  console.log("场景4: 代码库分析");
  console.log("=".repeat(80) + "\n");

  let terminal = TerminalTool({ workspace: String(SCRIPT_DIR / "codebase") });

  // 统计代码行数
  console.log("1. 统计代码行数:");
  let result = terminal.run({"command": "find . -name '*.py' -exec wc -l {} + | tail -n 1"});
  console.log(result);

  // 查找所有 TODO 注释
  console.log("\n2. 查找所有 TODO 注释:");
  result = terminal.run({"command": "grep -rn 'TODO' --include='*.py'"});
  console.log(result);

  // 查找特定函数的定义
  console.log("\n3. 查找特定函数的定义:");
  result = terminal.run({"command": "grep -rn 'def process_data' --include='*.py'"});
  console.log(result);


}
function demo_security_features() {
  /** 演示安全特性 */
  console.log("\n" + "=".repeat(80));
  console.log("安全特性演示");
  console.log("=".repeat(80) + "\n");

  let terminal = TerminalTool({ workspace: String(SCRIPT_DIR / "project") });

  // 尝试执行不允许的命令
  console.log("1. 尝试执行危险命令 (rm):");
  let result = terminal.run({"command": "rm -rf /"});
  console.log(result);

  // 尝试访问工作目录外的文件
  console.log("\n2. 尝试访问工作目录外的文件:");
  result = terminal.run({"command": "cat /etc/passwd"});
  console.log(result);

  // 尝试逃逸工作目录
  console.log("\n3. 尝试通过 .. 逃逸工作目录:");
  result = terminal.run({"command": "cd ../../../etc"});
  console.log(result);


}
function main() {
  console.log("=".repeat(80));
  console.log("TerminalTool 使用示例");
  console.log("=".repeat(80));

  // 演示各种使用场景
  demo_exploratory_navigation();
  demo_data_file_analysis();
  demo_log_analysis();
  demo_codebase_analysis();
  demo_security_features();

  console.log("\n" + "=".repeat(80));
  console.log("演示完成!");
  console.log("=".repeat(80));


}
// Entry point
  main();
