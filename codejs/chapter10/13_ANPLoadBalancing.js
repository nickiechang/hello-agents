import { ANPDiscovery, register_service } from 'hello_agents/protocols';
import random from 'random';

// 创建服务发现中心
let discovery = ANPDiscovery();

// 注册多个相同类型的服务
for (let i = 0; i < 5; i++) {
  register_service({ discovery: discovery, service_id: `api_server_${i}`, service_name: `API服务器${i}`, service_type: "api", capabilities: ["rest_api"], endpoint: `http://api${i}:8000`, metadata: {"load": random.uniform(0.1, 0.9)} });

}
// 负载均衡函数
function get_best_server() {
  /** 选择负载最低的服务器 */
  let servers = discovery.discover_services({ service_type: "api" });
  if (!servers) {
    return null;

  }
  let best = Math.min(servers, { key: (s) => s.(metadata["load"] ?? 1.0) });
  return best;

}
// 模拟请求分配
for (let i = 0; i < 10; i++) {
  let server = get_best_server();
  console.log(`请求 ${i+1} -> ${server.service_name} (负载: ${server.metadata['load']:.2f})`);

  // 更新负载（模拟）
  server.metadata["load"] += 0.1;
}