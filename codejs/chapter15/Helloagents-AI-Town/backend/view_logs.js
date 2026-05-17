/** 实时查看对话日志 */

import os from 'os';
import time from 'time';
import { Path } from 'pathlib';
import { datetime } from 'datetime';

// 日志目录
let LOGS_DIR = Path(__file__).parent / "logs";
let today = datetime.now().strftime("%Y-%m-%d");
let LOG_FILE = LOGS_DIR / `dialogue_${today}.log`;

function tail_log_file(filename, interval = 1) {
  /** 实时查看日志文件 (类似tail -f) */

  console.log("\n" + "=".repeat(60));
  console.log(`📝 实时查看对话日志`);
  console.log(`📂 日志文件: ${filename}`);
  console.log("=".repeat(60));
  console.log("\n按 Ctrl+C 停止查看\n");

  // 如果文件不存在,等待创建
  while (!filename.exists()) {
    console.log(`⏳ 等待日志文件创建: ${filename}`);
    time.sleep(interval);

  }
  // 打开文件
  // with open(filename, 'r', { encoding: 'utf-8' }) as f
  {
    // 移动到文件末尾
    f.seek(0, 2);

    try {
      while (true) {
        let line = f.readline();
        if (line) {
          console.log(line, { end: '' });
        }
        } else {
          time.sleep(interval);
      }
    } catch (e) {
      console.log("\n\n✅ 停止查看日志");

    }
  }
}
function view_full_log(filename) {
  /** 查看完整日志 */

  console.log("\n" + "=".repeat(60));
  console.log(`📝 查看完整对话日志`);
  console.log(`📂 日志文件: ${filename}`);
  console.log("=".repeat(60) + "\n");

  if (!filename.exists()) {
    console.log(`❌ 日志文件不存在: ${filename}`);
    return;

  }
  // with open(filename, 'r', { encoding: 'utf-8' }) as f
  {
    let content = f.read();
    console.log(content);

  }
  console.log("\n" + "=".repeat(60));
  console.log("✅ 日志查看完成");
  console.log("=".repeat(60) + "\n");

}
function list_log_files() {
  /** 列出所有日志文件 */

  console.log("\n" + "=".repeat(60));
  console.log(`📂 日志文件列表`);
  console.log(`📁 目录: ${LOGS_DIR}`);
  console.log("=".repeat(60) + "\n");

  if (!LOGS_DIR.exists()) {
    console.log("❌ 日志目录不存在");
    return;

  }
  let log_files = sorted(LOGS_DIR.glob("dialogue_*.log"), { reverse: true });

  if (!log_files) {
    console.log("📭 暂无日志文件");
    return;

  }
  for (const i, log_file of /* enumerate(*/log_files, 1)) {
    let size = log_file.stat().st_size;
    let size_kb = size / 1024;
    let mtime = datetime.fromtimestamp(log_file.stat().st_mtime);
    console.log(`${i}. ${log_file.name}`);
    console.log(`   大小: ${size_kb:.2f} KB`);
    console.log(`   修改时间: ${mtime.strftime('%Y-%m-%d %H:%M:%S')}`);
    console.log();

  }
}
// Entry point
  import sys from 'sys';

  if (sys.argv.length > 1) {
    let command = sys.argv[1];

    if (command == "tail") {
      // 实时查看
      tail_log_file(LOG_FILE);
    } else if (command == "view") {
      // 查看完整日志
      view_full_log(LOG_FILE);
    } else if (command == "list") {
      // 列出所有日志
      list_log_files();
    }
    } else {
      console.log(`❌ 未知命令: ${command}`);
      console.log("\n使用方法:");
      console.log("  python view_logs.py tail   # 实时查看日志");
      console.log("  python view_logs.py view   # 查看完整日志");
      console.log("  python view_logs.py list   # 列出所有日志文件");
  }
  } else {
    // 默认实时查看
    tail_log_file(LOG_FILE);

