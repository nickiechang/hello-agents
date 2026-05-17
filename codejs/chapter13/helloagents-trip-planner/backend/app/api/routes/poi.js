/** POI相关API路由 */

import { APIRouter, HTTPException } from 'fastapi';
import { BaseModel, Field } from 'pydantic';
import { List, Optional } from 'typing';
import { get_amap_service } from '///services/amap_service';
import { get_unsplash_service } from '///services/unsplash_service';

let router = APIRouter({ prefix: "/poi", tags: ["POI"] });


class POIDetailResponse {
  /** POI详情响应 */
  success: bool;
  message: str;
  data: Optional[dict] = null;


}
// @router.get( "/detail/{poi_id}", response_model=POIDetailResponse, summary="获取POI详情", description="根据POI ID获取详细信息,包括图片" )
async function get_poi_detail(poi_id) {
  /** 获取POI详情 Args: poi_id: POI ID Returns: POI详情响应 */
  try {
    let amap_service = get_amap_service();

    // 调用高德地图POI详情API
    let result = amap_service.get_poi_detail(poi_id);

    return POIDetailResponse({ success: true, message: "获取POI详情成功", data: result });

  } catch (e) {
    console.log(`❌ 获取POI详情失败: ${String(e)}`);
    throw new Error(status_code=500, detail=f"获取POI详情失败: {String());  // HTTPException


  }
}
// @router.get( "/search", summary="搜索POI", description="根据关键词搜索POI" )
async function search_poi(keywords, city = "北京") {
  /** 搜索POI Args: keywords: 搜索关键词 city: 城市名称 Returns: 搜索结果 */
  try {
    let amap_service = get_amap_service();
    let result = amap_service.search_poi(keywords, city);

    return { "success": true, "message": "搜索成功", "data": result };

  } catch (e) {
    console.log(`❌ 搜索POI失败: ${String(e)}`);
    throw new Error(status_code=500, detail=f"搜索POI失败: {String());  // HTTPException


  }
}
// @router.get( "/photo", summary="获取景点图片", description="根据景点名称从Unsplash获取图片" )
async function get_attraction_photo(name) {
  /** 获取景点图片 Args: name: 景点名称 Returns: 图片URL */
  try {
    let unsplash_service = get_unsplash_service();

    // 搜索景点图片
    let photo_url = unsplash_service.get_photo_url(`${name} China landmark`);

    if (!photo_url) {
      // 如果没找到,尝试只用景点名称搜索
      photo_url = unsplash_service.get_photo_url(name);

    }
    return { "success": true, "message": "获取图片成功", "data": { "name": name, "photo_url": photo_url } };

  } catch (e) {
    console.log(`❌ 获取景点图片失败: ${String(e)}`);
    throw new Error(status_code=500, detail=f"获取景点图片失败: {String());  // HTTPException


  }
}