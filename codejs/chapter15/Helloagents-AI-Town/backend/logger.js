/** 对话日志系统 */

import logging from 'logging';
import os from 'os';
import { datetime } from 'datetime';
import { Path } from 'pathlib';

// 创建logs目录
let LOGS_DIR = Path(__file__).parent / "logs";
LOGS_DIR.mkdir({ exist_ok: true });

// 创建日志文件名 (按日期)
let today = datetime.now().strftime("%Y-%m-%d");
let LOG_FILE = LOGS_DIR / `dialogue_${today}.log`;

// 配置日志格式
let LOG_FORMAT = "%(asctime)s - %(message)s";
let DATE_FORMAT = "%H:%M:%S";

// 创建logger
let dialogue_logger = logging.getLogger("dialogue");
dialogue_logger.setLevel(logging.INFO);

// 移除已有的handlers (避免重复)
dialogue_logger.handlers.clear();

// 创建文件handler
let file_handler = logging.FileHandler(LOG_FILE, { encoding: "utf-8" });
file_handler.setLevel(logging.INFO);
file_handler.setFormatter(logging.Formatter(LOG_FORMAT, DATE_FORMAT));

// 创建控制台handler
let console_handler = logging.StreamHandler();
console_handler.setLevel(logging.INFO);
console_handler.setFormatter(logging.Formatter(LOG_FORMAT, DATE_FORMAT));

// 添加handlers
dialogue_logger.addHandler(file_handler);
dialogue_logger.addHandler(console_handler);

// 防止日志传播到root logger
dialogue_logger.propagate = false;

function log_dialogue_start(npc_name, player_message) {
  /** 记录对话开始 */
  dialogue_logger.info("=".repeat(60));
  dialogue_logger.info(`💬 对话开始: ${npc_name} <-> 玩家`);
  dialogue_logger.info("=".repeat(60));
  dialogue_logger.info(`📝 玩家消息: ${player_message}`);

}
function log_affinity(npc_name, affinity, level) {
  /** 记录当前好感度 */
  dialogue_logger.info(`💖 当前好感度: ${affinity:.1f}/100 (${level})`);

}
function log_memory_retrieval(npc_name, count, memories = null) {
  /** 记录记忆检索 */
  dialogue_logger.info(`🧠 检索到${count}条相关记忆`);
  if (memories) {
    dialogue_logger.info("  📚 相关记忆:");
    for (const i, mem of /* enumerate(*/memories[:3], 1)) {
      let content = mem.content[:50] + "..." if mem.content.length > 50 else mem.content;
      dialogue_logger.info(`    ${i}. ${content}`);

    }
  }
}
function log_generating_response() {
  /** 记录正在生成回复 */
  dialogue_logger.info("🤖 正在生成回复...");

}
function log_npc_response(npc_name, response) {
  /** 记录NPC回复 */
  dialogue_logger.info(`💬 ${npc_name}回复: ${response}`);

}
function log_analyzing_affinity() {
  /** 记录正在分析好感度 */
  dialogue_logger.info("📊 正在分析好感度变化...");

}
function log_affinity_change(affinity_result) {
  /** 记录好感度变化 */
  if (affinity_result.get("changed")) {
    let change_symbol = "📈" if affinity_result["change_amount"] > 0 else "📉";
    dialogue_logger.info(`${change_symbol} 好感度变化: ${affinity_result['old_affinity']:.1f} -> ` `${affinity_result['new_affinity']:.1f} (${affinity_result['change_amount']:+.1f})`);
    dialogue_logger.info(`  原因: ${affinity_result['reason']}`);
    dialogue_logger.info(`  情感: ${affinity_result['sentiment']}`);

    if (affinity_result['old_level'] != affinity_result['new_level']) {
      dialogue_logger.info(`  🎉 关系等级变化: ${affinity_result['old_level']} -> ${affinity_result['new_level']}`);
    }
  }
  } else {
    dialogue_logger.info(`  ➡️ 好感度未变化 (当前: ${(affinity_result['affinity'] ?? 50.0):.1f})`);
    dialogue_logger.info(`  原因: ${(affinity_result['reason'] ?? '无')}`);

}
function log_memory_saved(npc_name) {
  /** 记录记忆保存 */
  dialogue_logger.info(`  💾 对话已保存到${npc_name}的记忆中`);

}
function log_dialogue_end() {
  /** 记录对话结束 */
  dialogue_logger.info("=".repeat(60));
  dialogue_logger.info("✅ 对话完成\n");

}
function log_info(message) {
  /** 记录普通信息 */
  dialogue_logger.info(message);

}
function log_error(message) {
  /** 记录错误信息 */
  dialogue_logger.error(message);

}
// 启动时记录日志文件位置
console.log(`\n📝 对话日志文件: ${LOG_FILE}`);
console.log(`📂 日志目录: ${LOGS_DIR}\n`);

