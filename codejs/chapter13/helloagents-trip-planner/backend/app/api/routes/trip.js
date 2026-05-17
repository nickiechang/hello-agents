/** 旅行规划API路由 */

import { APIRouter, HTTPException } from 'fastapi';
import { ( TripRequest, TripPlanResponse, ErrorResponse ) } from '///models/schemas';
import { get_trip_planner_agent } from '///agents/trip_planner_agent';

let router = APIRouter({ prefix: "/trip", tags: ["旅行规划"] });


// @router.post( "/plan", response_model=TripPlanResponse, summary="生成旅行计划", description="根据用户输入的旅行需求,生成详细的旅行计划" )
async function plan_trip(request) {
  /** 生成旅行计划 Args: request: 旅行请求参数 Returns: 旅行计划响应 */
  try {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`📥 收到旅行规划请求:`);
    console.log(`   城市: ${request.city}`);
    console.log(`   日期: ${request.start_date} - ${request.end_date}`);
    console.log(`   天数: ${request.travel_days}`);
    console.log(`${'='.repeat(60)}\n`);

    // 获取Agent实例
    console.log("🔄 获取多智能体系统实例...");
    let agent = get_trip_planner_agent();

    // 生成旅行计划
    console.log("🚀 开始生成旅行计划...");
    let trip_plan = agent.plan_trip(request);

    console.log("✅ 旅行计划生成成功,准备返回响应\n");

    return TripPlanResponse({ success: true, message: "旅行计划生成成功", data: trip_plan });

  } catch (e) {
    console.log(`❌ 生成旅行计划失败: ${String(e)}`);
    import traceback from 'traceback';
    traceback.print_exc();
    throw new Error(status_code=500, detail=f"生成旅行计划失败: {String());  // HTTPException


  }
}
// @router.get( "/health", summary="健康检查", description="检查旅行规划服务是否正常" )
async function health_check() {
  /** 健康检查 */
  try {
    // 检查Agent是否可用
    let agent = get_trip_planner_agent();

    return { "status": "healthy", "service": "trip-planner", "agent_name": agent.agent.name, "tools_count": len(agent.agent.list_tools()) };
  } catch (e) {
    throw new Error(status_code=503, detail=f"服务不可用: {String());  // HTTPException


  }
}