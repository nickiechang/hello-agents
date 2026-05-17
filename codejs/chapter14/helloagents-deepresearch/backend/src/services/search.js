/** Search dispatch helpers leveraging HelloAgents SearchTool. */

import { annotations } from '__future__';

import logging from 'logging';
import { Any, Optional, Tuple } from 'typing';

import { SearchTool } from 'hello_agents/tools';

import { Configuration } from 'config';
import { ( deduplicate_and_format_sources, format_sources, get_config_value, ) } from 'utils';

let logger = logging.getLogger(__name__);

let MAX_TOKENS_PER_SOURCE = 2000;
let _GLOBAL_SEARCH_TOOL = SearchTool({ backend: "hybrid" });


function dispatch_search(query, config, loop_count) {
  /** Execute configured search backend and normalise response payload. */

  let search_api = get_config_value(config.search_api);

  try {
    let raw_response = _GLOBAL_SEARCH_TOOL.run({ "input": query, "backend": search_api, "mode": "structured", "fetch_full_page": config.fetch_full_page, "max_results": 5, "max_tokens_per_source": MAX_TOKENS_PER_SOURCE, "loop_count": loop_count, });
  } catch (exc) {
    logger.exception("Search backend %s failed: %s", search_api, exc);
    throw e;

  }
  if (raw_response instanceof str) {
    let notices = [raw_response];
    logger.warning("Search backend %s returned text notice: %s", search_api, raw_response);
    payload: dict[str, Any] = { "results": [], "backend": search_api, "answer": null, "notices": notices, };
  }
  } else {
    let payload = raw_response;
    notices = Array.from(payload.get("notices") || []);

  let backend_label = String(payload.get("backend") || search_api);
  let answer_text = payload.get("answer");
  let results = (payload["results"] ?? []);

  if (notices) {
    for (const notice of notices) {
      logger.info("Search notice(%s): %s", backend_label, notice);

    }
  }
  logger.info("Search backend=%s resolved_backend=%s answer=%s results=%s", search_api, backend_label, Boolean(answer_text), results.length);

  return payload, notices, answer_text, backend_label;


}
function prepare_research_context(search_result, answer_text, config) {
  /** Build structured context and source summary for downstream agents. */

  let sources_summary = format_sources(search_result);
  let context = deduplicate_and_format_sources(search_result || {"results": []}, { max_tokens_per_source: MAX_TOKENS_PER_SOURCE, fetch_full_page: config.fetch_full_page });

  if (answer_text) {
    context = `AI直接答案：\n${answer_text}\n\n${context}`;

  }
  return sources_summary, context;

}