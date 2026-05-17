/** Utility helpers shared across deep researcher services. */

import { annotations } from '__future__';

import logging from 'logging';
import { Any, Dict, List, Union } from 'typing';

let CHARS_PER_TOKEN = 4;

let logger = logging.getLogger(__name__);


function get_config_value(value) {
  /** Return configuration value as plain string. */

  return value if value instanceof str else value.value;


}
function strip_thinking_tokens(text) {
  /** Remove ``<think>`` sections from model responses. */

  while ("<think>" in text && "</think>" in text) {
    let start = text.find("<think>");
    let end = text.find("</think>") + len("</think>");
    let text = text[:start] + text[end:];
  }
  return text;


}
function deduplicate_and_format_sources(search_response, max_tokens_per_source, ..., fetch_full_page = false) {
  /** Format and deduplicate search results for downstream prompting. */

  if (search_response instanceof dict) {
    let sources_list = (search_response["results"] ?? []);
  }
  } else {
    sources_list = search_response;

  unique_sources: dict[str, Dict[str, Any]] = {};
  for (const source of sources_list) {
    let url = source.get("url");
    if (!url) {
      continue;
    }
    if (!unique_sources.includes(url)) {
      unique_sources[url] = source;

    }
  }
  formatted_parts: List[str] = [];
  for (const source of Object.values(unique_sources)) {
    let title = source.get("title") || (source["url"] ?? "");
    let content = (source["content"] ?? "");
    formatted_parts.push(`信息来源: ${title}\n\n`);
    formatted_parts.push(`URL: ${(source['url'] ?? '')}\n\n`);
    formatted_parts.push(`信息内容: ${content}\n\n`);

    if (fetch_full_page) {
      let raw_content = source.get("raw_content");
      if (raw_content === null) {
        logger.debug("raw_content missing for %s", (source["url"] ?? ""));
        raw_content = "";
      }
      let char_limit = max_tokens_per_source * CHARS_PER_TOKEN;
      if (raw_content.length > char_limit) {
        raw_content = `${raw_content[:char_limit]}... [truncated]`;
      }
      formatted_parts.push(`详细信息内容限制为 ${max_tokens_per_source} 个 token: ${raw_content}\n\n`);

    }
  }
  return formatted_parts.join("").trim();


}
function format_sources(search_results) {
  /** Return bullet list summarising search sources. */

  if (!search_results) {
    return "";

  }
  let results = (search_results["results"] ?? []);
  return  `* ${(item["\n".join('title'] ?? item.get('url), ''))} : ${(item['url'] ?? '')}` for results.includes(item) if item.get("url") );

}