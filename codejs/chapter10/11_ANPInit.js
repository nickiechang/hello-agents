import { ANPDiscovery, register_service } from 'hello_agents/protocols';

// 创建服务发现中心
let discovery = ANPDiscovery();

// 注册Agent服务
register_service({ discovery: discovery, service_id: "nlp_agent_1", service_name: "NLP处理专家A", service_type: "nlp", capabilities: ["text_analysis", "sentiment_analysis", "ner"], endpoint: "http://localhost:8001", metadata: {"load": 0.3, "price": 0.01, "version": "1.0.0"} });

register_service({ discovery: discovery, service_id: "nlp_agent_2", service_name: "NLP处理专家B", service_type: "nlp", capabilities: ["text_analysis", "translation"], endpoint: "http://localhost:8002", metadata: {"load": 0.7, "price": 0.02, "version": "1.1.0"} });

console.log("✅ 服务注册完成");

import { discover_service } from 'hello_agents/protocols';

// 按类型查找
let nlp_services = discover_service(discovery, { service_type: "nlp" });
console.log(`找到 ${nlp_services.length} 个NLP服务`);

// 选择负载最低的服务
let best_service = Math.min(nlp_services, { key: (s) => s.(metadata["load"] ?? 1.0) });
console.log(`最佳服务：${best_service.service_name} (负载: ${best_service.metadata['load']})`);

import { ANPNetwork } from 'hello_agents/protocols';

// 创建网络
let network = ANPNetwork({ network_id: "ai_cluster" });

// 添加节点
for (const service of discovery.list_all_services()) {
  network.add_node(service.service_id, service.endpoint);

}
// 建立连接（根据能力匹配）
network.connect_nodes("nlp_agent_1", "nlp_agent_2");

let stats = network.get_network_stats();
console.log(`✅ 网络构建完成，共 ${stats['total_nodes']} 个节点`);