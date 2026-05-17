/** Unsplash图片服务 */

import requests from 'requests';
import { List, Optional } from 'typing';
import { get_settings } from '//config';

class UnsplashService {
  /** Unsplash图片服务类 */

  constructor() {
    /** 初始化服务 */
    let settings = get_settings();
    this.access_key = settings.unsplash_access_key;
    this.base_url = "https://api.unsplash.com";

  }
  search_photos(query, per_page = 5) {
    /** 搜索图片 Args: query: 搜索关键词 per_page: 每页数量 Returns: 图片列表 */
    try {
      let url = `${this.base_url}/search/photos`;
      let params = { "query": query, "per_page": per_page, "client_id": this.access_key };

      let response = (requests[url] ?? params=params, timeout=10);
      response.raise_for_status();

      let data = response.json();
      let results = (data["results"] ?? []);

      // 提取图片URL
      let photos = [];
      for (const photo of results) {
        photos.push({ "id": photo.get("id"), "url": (photo["urls"] ?? {}).get("regular"), "thumb": (photo["urls"] ?? {}).get("thumb"), "description": photo.get("description") || photo.get("alt_description"), "photographer": (photo["user"] ?? {}).get("name") });

      }
      return photos;

    } catch (e) {
      console.log(`❌ Unsplash搜索失败: ${String(e)}`);
      return [];

    }
  }
  get_photo_url(query) {
    /** 获取单张图片URL Args: query: 搜索关键词 Returns: 图片URL */
    let photos = this.search_photos(query, { per_page: 1 });
    if (photos) {
      return photos[0].get("url");
    }
    return null;


  }
}
// 全局服务实例
let _unsplash_service = null;


function get_unsplash_service() {
  /** 获取Unsplash服务实例(单例模式) */
  global _unsplash_service;

  if (_unsplash_service === null) {
    let _unsplash_service = UnsplashService();

  }
  return _unsplash_service;


}