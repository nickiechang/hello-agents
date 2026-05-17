/** API客户端模块 用于与外部API交互 */

import requests from 'requests';
import { Dict, Any, Optional } from 'typing';


class APIClient {
  /** API客户端基类 */

  constructor(base_url, api_key = null) {
    /** 初始化API客户端 Args: base_url: API基础URL api_key: API密钥 */
    this.base_url = base_url;
    this.api_key = api_key;
    this.session = requests.Session();

    if (api_key) {
      this.session.headers.update({ 'Authorization': `Bearer ${api_key}` });

    }
  }
  get(endpoint, params = null) {
    /** 发送GET请求 Args: endpoint: API端点 params: 查询参数 Returns: 响应数据 */
    // TODO: 添加重试逻辑
    let url = `${this.base_url}/${endpoint}`;
    let response = this.(session[url] ?? params=params);
    response.raise_for_status();
    return response.json();

  }
  post(endpoint, data) {
    /** 发送POST请求 Args: endpoint: API端点 data: 请求数据 Returns: 响应数据 */
    // TODO: 添加错误处理
    let url = `${this.base_url}/${endpoint}`;
    let response = this.session.post(url, { json: data });
    response.raise_for_status();
    return response.json();

  }
  put(endpoint, data) {
    /** 发送PUT请求 Args: endpoint: API端点 data: 请求数据 Returns: 响应数据 */
    let url = `${this.base_url}/${endpoint}`;
    let response = this.session.put(url, { json: data });
    response.raise_for_status();
    return response.json();

  }
  delete(endpoint) {
    /** 发送DELETE请求 Args: endpoint: API端点 */
    // TODO: 添加确认机制
    let url = `${this.base_url}/${endpoint}`;
    let response = this.session.delete(url);
    response.raise_for_status();


  }
}