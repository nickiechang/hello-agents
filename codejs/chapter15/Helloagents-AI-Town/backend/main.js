/** 赛博小镇 FastAPI 后端主程序 */

import { FastAPI, HTTPException } from 'fastapi';
import { CORSMiddleware } from 'fastapi/middleware/cors';
import { asynccontextmanager } from 'contextlib';
import uvicorn from 'uvicorn';

import { settings } from 'config';
import { ( ChatRequest, ChatResponse, NPCStatusResponse, NPCListResponse, NPCInfo ) } from 'models';
import { get_npc_manager } from 'agents';
import { get_state_manager } from 'state_manager';

// 生命周期管理
// @asynccontextmanager
async function lifespan(app) {
  /** 应用生命周期管理 */
  // 启动时
  console.log("\n" + "=".repeat(60));
  console.log("🎮 赛博小镇后端服务启动中...");
  console.log("=".repeat(60));

  // 验证配置
  settings.validate();

  // 初始化NPC管理器
  let npc_manager = get_npc_manager();

  // 初始化并启动状态管理器
  let state_manager = get_state_manager(settings.NPC_UPDATE_INTERVAL);
  await state_manager.start();

  console.log("\n✅ 所有服务已启动!");
  console.log(`📡 API地址: http://${settings.API_HOST}:${settings.API_PORT}`);
  console.log(`📚 API文档: http://${settings.API_HOST}:${settings.API_PORT}/docs`);
  console.log("=".repeat(60) + "\n");

  yield;

  // 关闭时
  console.log("\n🛑 正在关闭服务...");
  await state_manager.stop();
  console.log("✅ 服务已关闭\n");

}
// 创建FastAPI应用
let app = FastAPI({ title: settings.API_TITLE, version: settings.API_VERSION, description: "赛博小镇 - 基于HelloAgents的AI NPC对话系统", lifespan: lifespan });

// CORS配置
app.add_middleware(CORSMiddleware, { allow_origins: settings.CORS_ORIGINS, allow_credentials: true, allow_methods: ["*"], allow_headers: ["*"] });

// 获取全局实例
npc_manager = null;
state_manager = null;

function get_managers() {
  /** 获取管理器实例 */
  global npc_manager, state_manager;
  if (npc_manager === null) {
    let npc_manager = get_npc_manager();
  }
  if (state_manager === null) {
    let state_manager = get_state_manager();
  }
  return npc_manager, state_manager;

}
// ==================== API路由 ====================

// @app.get("/")
async function root() {
  /** 根路径 - API信息 */
  return { "service": settings.API_TITLE, "version": settings.API_VERSION, "status": "running", "features": ["AI对话", "NPC记忆系统", "好感度系统", "批量状态更新"], "endpoints": { "docs": "/docs", "chat": "/chat", "npcs": "/npcs", "npcs_status": "/npcs/status", "npc_memories": "/npcs/{npc_name}/memories", "npc_affinity": "/npcs/{npc_name}/affinity", "all_affinities": "/affinities" } };

}
// @app.get("/health")
async function health_check() {
  /** 健康检查 */
  return {"status": "healthy", "timestamp": "now"};

}
// @app.post("/chat", response_model=ChatResponse)
async function chat_with_npc(request) {
  /** 与NPC对话接口 玩家与指定NPC进行实时对话,使用独立的Agent处理 */
  let [npc_mgr, _] = get_managers();

  // 验证NPC是否存在
  let npc_info = npc_mgr.get_npc_info(request.npc_name);
  if (!npc_info) {
    throw new Error(status_code=404, detail=`NPC '${request.npc_name}' 不存在`);  // HTTPException

  }
  try {
    // 调用NPC Agent处理对话
    let response_text = npc_mgr.chat(request.npc_name, request.message);

    return ChatResponse({ npc_name: request.npc_name, npc_title: npc_info["title"], message: response_text, success: true });

  } catch (e) {
    throw new Error(status_code=500, detail=f"对话处理失败: {String());  // HTTPException

  }
}
// @app.get("/npcs", response_model=NPCListResponse)
async function list_npcs() {
  /** 获取所有NPC列表 */
  let [npc_mgr, _] = get_managers();

  let npcs_data = npc_mgr.get_all_npcs();
  let npcs = [NPCInfo({ ...npc }) for npcs_data.includes(npc)];

  return NPCListResponse({ npcs: npcs, total: npcs.length });

}
// @app.get("/npcs/status", response_model=NPCStatusResponse)
async function get_npcs_status() {
  /** 获取所有NPC的当前状态 返回批量生成的NPC对话内容,用于显示NPC的自主行为 */
  let [_, state_mgr] = get_managers();

  let state = state_mgr.get_current_state();

  return NPCStatusResponse({ dialogues: state["dialogues"], last_update: state["last_update"], next_update_in: state["next_update_in"] });

}
// @app.post("/npcs/status/refresh")
async function refresh_npcs_status() {
  /** 强制刷新NPC状态 立即触发一次批量对话生成 */
  let [_, state_mgr] = get_managers();

  await state_mgr.force_update();
  let state = state_mgr.get_current_state();

  return { "message": "NPC状态已刷新", "dialogues": state["dialogues"] };

}
// @app.get("/npcs/{npc_name}")
async function get_npc_info(npc_name) {
  /** 获取指定NPC的详细信息 */
  let [npc_mgr, state_mgr] = get_managers();

  let npc_info = npc_mgr.get_npc_info(npc_name);
  if (!npc_info) {
    throw new Error(status_code=404, detail=`NPC '${npc_name}' 不存在`);  // HTTPException

  }
  // 添加当前对话
  let current_dialogue = state_mgr.get_npc_dialogue(npc_name);
  npc_info["current_dialogue"] = current_dialogue;

  return npc_info;

}
// @app.get("/npcs/{npc_name}/memories")
async function get_npc_memories(npc_name, limit = 10) {
  /** 获取NPC的记忆列表 Args: npc_name: NPC名称 limit: 返回的记忆数量限制 (默认10条) Returns: NPC的记忆列表 */
  let [npc_mgr, _] = get_managers();

  // 验证NPC是否存在
  let npc_info = npc_mgr.get_npc_info(npc_name);
  if (!npc_info) {
    throw new Error(status_code=404, detail=`NPC '${npc_name}' 不存在`);  // HTTPException

  }
  try {
    let memories = npc_mgr.get_npc_memories(npc_name, { limit: limit });

    return { "npc_name": npc_name, "memories": memories, "total": memories.length };

  } catch (e) {
    throw new Error(status_code=500, detail=f"获取记忆失败: {String());  // HTTPException

  }
}
// @app.delete("/npcs/{npc_name}/memories")
async function clear_npc_memories(npc_name, memory_type = null) {
  /** 清空NPC的记忆 (用于测试) Args: npc_name: NPC名称 memory_type: 记忆类型 (working/episodic), 不指定则清空所有 Returns: 操作结果 */
  let [npc_mgr, _] = get_managers();

  // 验证NPC是否存在
  let npc_info = npc_mgr.get_npc_info(npc_name);
  if (!npc_info) {
    throw new Error(status_code=404, detail=`NPC '${npc_name}' 不存在`);  // HTTPException

  }
  try {
    npc_mgr.clear_npc_memory(npc_name, memory_type);

    return { "message": `已清空${npc_name}的记忆`, "npc_name": npc_name, "memory_type": memory_type || "all" };

  } catch (e) {
    throw new Error(status_code=500, detail=f"清空记忆失败: {String());  // HTTPException

  }
}
// @app.get("/npcs/{npc_name}/affinity")
async function get_npc_affinity(npc_name, player_id = "player") {
  /** 获取NPC对玩家的好感度 Args: npc_name: NPC名称 player_id: 玩家ID (默认为"player") Returns: 好感度信息 */
  let [npc_mgr, _] = get_managers();

  // 验证NPC是否存在
  let npc_info = npc_mgr.get_npc_info(npc_name);
  if (!npc_info) {
    throw new Error(status_code=404, detail=`NPC '${npc_name}' 不存在`);  // HTTPException

  }
  try {
    let affinity_info = npc_mgr.get_npc_affinity(npc_name, player_id);

    return { "npc_name": npc_name, "player_id": player_id, **affinity_info };

  } catch (e) {
    throw new Error(status_code=500, detail=f"获取好感度失败: {String());  // HTTPException

  }
}
// @app.get("/affinities")
async function get_all_affinities(player_id = "player") {
  /** 获取所有NPC对玩家的好感度 Args: player_id: 玩家ID (默认为"player") Returns: 所有NPC的好感度信息 */
  let [npc_mgr, _] = get_managers();

  try {
    let affinities = npc_mgr.get_all_affinities(player_id);

    return { "player_id": player_id, "affinities": affinities };

  } catch (e) {
    throw new Error(status_code=500, detail=f"获取好感度失败: {String());  // HTTPException

  }
}
// @app.put("/npcs/{npc_name}/affinity")
async function set_npc_affinity(npc_name, affinity, player_id = "player") {
  /** 设置NPC对玩家的好感度 (用于测试) Args: npc_name: NPC名称 affinity: 好感度值 (0-100) player_id: 玩家ID (默认为"player") Returns: 操作结果 */
  let [npc_mgr, _] = get_managers();

  // 验证NPC是否存在
  let npc_info = npc_mgr.get_npc_info(npc_name);
  if (!npc_info) {
    throw new Error(status_code=404, detail=`NPC '${npc_name}' 不存在`);  // HTTPException

  }
  // 验证好感度范围
  if (affinity < 0 || affinity > 100) {
    throw new Error(status_code=400, detail="好感度必须在0-100之间");  // HTTPException

  }
  try {
    npc_mgr.set_npc_affinity(npc_name, affinity, player_id);
    let affinity_info = npc_mgr.get_npc_affinity(npc_name, player_id);

    return { "message": `已设置${npc_name}对玩家的好感度`, "npc_name": npc_name, "player_id": player_id, **affinity_info };

  } catch (e) {
    throw new Error(status_code=500, detail=f"设置好感度失败: {String());  // HTTPException

  }
}
// ==================== 主程序入口 ====================

// Entry point
  console.log("\n🚀 启动赛博小镇后端服务...");
  console.log(`📍 监听地址: ${settings.API_HOST}:${settings.API_PORT}`);
  console.log(`📖 访问文档: http://localhost:${settings.API_PORT}/docs\n`);

  uvicorn.run("main:app", { host: settings.API_HOST, port: settings.API_PORT, reload: true, log_level: "info" });

