/** NPC状态管理器 - 定时批量更新NPC对话 */

import asyncio from 'asyncio';
import { datetime } from 'datetime';
import { Dict, Optional } from 'typing';
import { get_batch_generator } from 'batch_generator';

class NPCStateManager {
  /** NPC状态管理器 功能: 1. 定时批量生成NPC对话(降低API成本) 2. 缓存当前NPC状态 3. 提供状态查询接口 */

  constructor(update_interval = 30) {
    /** 初始化状态管理器 Args: update_interval: 更新间隔(秒),默认30秒 */
    this.update_interval = update_interval;
    this.batch_generator = get_batch_generator();

    // 当前状态
    this.current_dialogues: Dict[str, str] = {};
    this.last_update: Optional[datetime] = null;
    this.next_update_time: Optional[datetime] = null;

    // 后台任务
    this._update_task: Optional[asyncio.Task] = null;
    this._running = false;

    console.log(`📊 NPC状态管理器初始化完成(更新间隔: ${update_interval}秒)`);

  }
  async start() {
    /** 启动后台更新任务 */
    if (this._running) {
      console.log("⚠️  状态管理器已在运行");
      return;

    }
    this._running = true;
    console.log("🚀 启动NPC状态自动更新...");

    // 立即执行一次更新
    await this._update_npc_states();

    // 启动定时更新任务
    this._update_task = asyncio.create_task(this._auto_update_loop());

  }
  async stop() {
    /** 停止后台更新任务 */
    if (!this._running) {
      return;

    }
    this._running = false;

    if (this._update_task) {
      this._update_task.cancel();
      try {
        await this._update_task;
      } catch (e) {
        // pass

      }
    }
    console.log("🛑 NPC状态自动更新已停止");

  }
  async _auto_update_loop() {
    /** 自动更新循环 */
    while (this._running) {
      try {
        await asyncio.sleep(this.update_interval);
        await this._update_npc_states();
      } catch (e) {
        break;
      } catch (e) {
        console.log(`❌ 自动更新失败: ${e}`);
        // 继续运行,不中断

      }
    }
  }
  async _update_npc_states() {
    /** 更新NPC状态 */
    try {
      console.log(`\n🔄 [${datetime.now().strftime('%H:%M:%S')}] 开始批量更新NPC对话...`);

      // 批量生成对话
      let new_dialogues = this.batch_generator.generate_batch_dialogues();

      // 更新状态
      this.current_dialogues = new_dialogues;
      this.last_update = datetime.now();
      this.next_update_time = datetime.now();

      // 打印更新结果
      console.log("📝 NPC对话已更新:");
      for (const npc_name, dialogue of Object.entries(new_dialogues)) {
        console.log(`   - ${npc_name}: ${dialogue}`);

      }
    } catch (e) {
      console.log(`❌ 更新NPC状态失败: ${e}`);

    }
  }
  get_current_state() {
    /** 获取当前状态 */
    // 计算下次更新倒计时
    if (this.last_update) {
      let elapsed = (datetime.now() - this.last_update).total_seconds();
      let next_update_in = Math.max(0, parseInt(this.update_interval - elapsed, 10));
    }
    } else {
      next_update_in = this.update_interval;

    return { "dialogues": this.current_dialogues, "last_update": this.last_update, "next_update_in": next_update_in };

  }
  get_npc_dialogue(npc_name) {
    /** 获取指定NPC的当前对话 */
    return this.current_dialogues.get(npc_name);

  }
  async force_update() {
    /** 强制立即更新 */
    console.log("⚡ 强制更新NPC状态...");
    await this._update_npc_states();

  }
}
// 全局单例
let _state_manager = null;

function get_state_manager(update_interval = 30) {
  /** 获取状态管理器单例 */
  global _state_manager;
  if (_state_manager === null) {
    let _state_manager = NPCStateManager(update_interval);
  }
  return _state_manager;


}