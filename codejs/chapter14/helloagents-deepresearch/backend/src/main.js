/** FastAPI entrypoint exposing the DeepResearchAgent via HTTP. */

import { annotations } from '__future__';

import json from 'json';
import sys from 'sys';
import { Any, Dict, Iterator, Optional } from 'typing';

import { FastAPI, HTTPException } from 'fastapi';
import { CORSMiddleware } from 'fastapi/middleware/cors';
import { StreamingResponse } from 'fastapi/responses';
import { logger } from 'loguru';
import { BaseModel, Field } from 'pydantic';

import { Configuration, SearchAPI } from 'config';
import { DeepResearchAgent } from 'agent';

// 添加控制台日志处理程序
logger.add(sys.stderr, { level: "INFO", format: "<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <4}</level> | <cyan>using_function:{function}</cyan> | <cyan>{file}:{line}</cyan> | <level>{message}</level>", colorize: true });


// 添加错误日志文件处理程序
logger.add({ sink: sys.stderr, level: "ERROR", format: "<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <4}</level> | <cyan>using_function:{function}</cyan> | <cyan>{file}:{line}</cyan> | <level>{message}</level>", colorize: true });


class ResearchRequest {
  /** Payload for triggering a research run. */

  topic: str = Field(..., { description: "Research topic supplied by the user" });
  search_api: SearchAPI | null = Field({ default: null, description: "Override the default search backend configured via env" });


}
class ResearchResponse {
  /** HTTP response containing the generated report and structured tasks. */

  report_markdown: str = Field(..., { description: "Markdown-formatted research report including sections" });
  todo_items: list[dict[str, Any]] = Field({ default_factory: list, description: "Structured TODO items with summaries && sources" });


}
function _mask_secret(value, visible = 4) {
  /** Mask sensitive tokens while keeping leading and trailing characters. */
  if (!value) {
    return "unset";

  }
  if (value.length <= visible * 2) {
    return "*".repeat(len)(value);

  }
  return `${value[:visible]}...${value[-visible:]}`;


}
function _build_config(payload) {
  overrides: Dict[str, Any] = {};

  if (payload.search_api !== null) {
    overrides["search_api"] = payload.search_api;

  }
  return Configuration.from_env({ overrides: overrides });


}
function create_app() {
  let app = FastAPI({ title: "HelloAgents Deep Researcher" });

  app.add_middleware(CORSMiddleware, { allow_origins: ["*"], allow_credentials: true, allow_methods: ["*"], allow_headers: ["*"] });

  // @app.on_event("startup")
  function log_startup_configuration() {
    let config = Configuration.from_env();

    if (config.llm_provider == "ollama") {
      let base_url = config.sanitized_ollama_url();
    } else if (config.llm_provider == "lmstudio") {
      base_url = config.lmstudio_base_url;
    }
    } else {
      base_url = config.llm_base_url || "unset";

    logger.info("DeepResearch configuration loaded: provider=%s model=%s base_url=%s search_api=%s " "max_loops=%s fetch_full_page=%s tool_calling=%s strip_thinking=%s api_key=%s", config.llm_provider, config.resolved_model() || "unset", base_url, (config.search_api.value if config.search_api instanceof SearchAPI else config.search_api), config.max_web_research_loops, config.fetch_full_page, config.use_tool_calling, config.strip_thinking_tokens, _mask_secret(config.llm_api_key));

  }
  // @app.get("/healthz")
  function health_check() {
    return {"status": "ok"};

  }
  // @app.post("/research", response_model=ResearchResponse)
  function run_research(payload) {
    try {
      let config = _build_config(payload);
      let agent = DeepResearchAgent({ config: config });
      let result = agent.run(payload.topic);
    } catch (exc) {
      throw new Error(status_code=400, detail=String(ex));  // HTTPException
    } catch (exc) {
      throw new Error(status_code=500, detail="Research failed");  // HTTPException

    }
    let todo_payload = [ { "id": item.id, "title": item.title, "intent": item.intent, "query": item.query, "status": item.status, "summary": item.summary, "sources_summary": item.sources_summary, "note_id": item.note_id, "note_path": item.note_path, } for result.todo_items.includes(item) ];

    return ResearchResponse({ report_markdown: (result.report_markdown || result.running_summary || ""), todo_items: todo_payload });

  }
  // @app.post("/research/stream")
  function stream_research(payload) {
    try {
      let config = _build_config(payload);
      let agent = DeepResearchAgent({ config: config });
    } catch (exc) {
      throw new Error(status_code=400, detail=String(ex));  // HTTPException

    }
    function event_iterator() {
      try {
        for (const event of agent.run_stream(payload.topic)) {
          yield `data: ${json.dumps(event, { ensure_ascii: false })}\n\n`;
        }
      } catch (exc) {
        logger.exception("Streaming research failed");
        let error_payload = {"type": "error", "detail": String(exc)};
        yield `data: ${json.dumps(error_payload, { ensure_ascii: false })}\n\n`;

      }
    }
    return StreamingResponse(event_iterator(), { media_type: "text/event-stream", headers: { "Cache-Control": "no-cache", "Connection": "keep-alive", } });

  }
  return app;


}
let app = create_app();


// Entry point
  import uvicorn from 'uvicorn';

  uvicorn.run("main:app", { host: "0.0.0.0", port: 8000, reload: true, log_level: "info" });
