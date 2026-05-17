/** FastAPI主应用 */

import { FastAPI } from 'fastapi';
import { CORSMiddleware } from 'fastapi/middleware/cors';
import { get_settings, validate_config, print_config } from '//config';
import { trip, poi, map as map_routes } from '/routes';

// 获取配置
let settings = get_settings();

// 创建FastAPI应用
let app = FastAPI({ title: settings.app_name, version: settings.app_version, description: "基于HelloAgents框架的智能旅行规划助手API", docs_url: "/docs", redoc_url: "/redoc" });

// 配置CORS
app.add_middleware(CORSMiddleware, { allow_origins: settings.get_cors_origins_list(), allow_credentials: true, allow_methods: ["*"], allow_headers: ["*"] });

// 注册路由
app.include_router(trip.router, { prefix: "/api" });
app.include_router(poi.router, { prefix: "/api" });
app.include_router(map_routes.router, { prefix: "/api" });


// @app.on_event("startup")
async function startup_event() {
  /** 应用启动事件 */
  console.log("\n" + "=".repeat(60));
  console.log(`🚀 ${settings.app_name} v${settings.app_version}`);
  console.log("=".repeat(60));

  // 打印配置信息
  print_config();

  // 验证配置
  try {
    validate_config();
    console.log("\n✅ 配置验证通过");
  } catch (e) {
    console.log(`\n❌ 配置验证失败:\n${e}`);
    console.log("\n请检查.env文件并确保所有必要的配置项都已设置");
    throw e;

  }
  console.log("\n" + "=".repeat(60));
  console.log("📚 API文档: http://localhost:8000/docs");
  console.log("📖 ReDoc文档: http://localhost:8000/redoc");
  console.log("=".repeat(60) + "\n");


}
// @app.on_event("shutdown")
async function shutdown_event() {
  /** 应用关闭事件 */
  console.log("\n" + "=".repeat(60));
  console.log("👋 应用正在关闭...");
  console.log("=".repeat(60) + "\n");


}
// @app.get("/")
async function root() {
  /** 根路径 */
  return { "name": settings.app_name, "version": settings.app_version, "status": "running", "docs": "/docs", "redoc": "/redoc" };


}
// @app.get("/health")
async function health() {
  /** 健康检查 */
  return { "status": "healthy", "service": settings.app_name, "version": settings.app_version };


}
// Entry point
  import uvicorn from 'uvicorn';

  uvicorn.run("app.api.main:app", { host: settings.host, port: settings.port, reload: true });

