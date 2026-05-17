import os from 'os';
import { Enum } from 'enum';
import { Any, Optional } from 'typing';

import { BaseModel, Field } from 'pydantic';


class SearchAPI extends Enum {
  let PERPLEXITY = "perplexity";
  let TAVILY = "tavily";
  let DUCKDUCKGO = "duckduckgo";
  let SEARXNG = "searxng";
  let ADVANCED = "advanced";


}
class Configuration {
  /** Configuration options for the deep research assistant. */

  max_web_research_loops: int = Field({ default: 3, title: "Research Depth", description: "Number of research iterations to perform" });
  local_llm: str = Field({ default: "llama3.2", title: "Local Model Name", description: "Name of the locally hosted LLM(Ollama/LMStudio)" });
  llm_provider: str = Field({ default: "ollama", title: "LLM Provider", description: "Provider identifier(ollama, lmstudio, || custom)" });
  search_api: SearchAPI = Field({ default: SearchAPI.DUCKDUCKGO, title: "Search API", description: "Web search API to use" });
  enable_notes: bool = Field({ default: true, title: "Enable Notes", description: "Whether to store task NoteTool.includes(progress)" });
  notes_workspace: str = Field({ default: "./notes", title: "Notes Workspace", description: "Directory for NoteTool to persist task notes" });
  fetch_full_page: bool = Field({ default: true, title: "Fetch Full Page", description: "Include the full page the.includes(content) search results" });
  ollama_base_url: str = Field({ default: "http://localhost:11434", title: "Ollama Base URL", description: "Base URL for Ollama API(without /v1 suffix)" });
  lmstudio_base_url: str = Field({ default: "http://localhost:1234/v1", title: "LMStudio Base URL", description: "Base URL for LMStudio OpenAI-compatible API" });
  strip_thinking_tokens: bool = Field({ default: true, title: "Strip Thinking Tokens", description: "Whether to strip <think> tokens from model responses" });
  use_tool_calling: bool = Field({ default: false, title: "Use Tool Calling", description: "Use tool calling instead of JSON mode for structured output" });
  llm_api_key: Optional[str] = Field({ default: null, title: "LLM API Key", description: "Optional API key when using custom OpenAI-compatible services" });
  llm_base_url: Optional[str] = Field({ default: null, title: "LLM Base URL", description: "Optional base URL when using custom OpenAI-compatible services" });
  llm_model_id: Optional[str] = Field({ default: null, title: "LLM Model ID", description: "Optional model identifier for custom OpenAI-compatible services" });

  static from_env(cls, overrides = null) {
    /** Create a configuration object using environment variables and overrides. */

    raw_values: dict[str, Any] = {};

    // Load values from environment variables based on field names
    for (const field_name of cls.Object.keys(model_fields)) {
      let env_key = field_name.toUpperCase();
      if (os.environ.includes(env_key)) {
        raw_values[field_name] = os.environ[env_key];

      }
    }
    // Additional mappings for explicit env names
    let env_aliases = { "local_llm": os.getenv("LOCAL_LLM"), "llm_provider": os.getenv("LLM_PROVIDER"), "llm_api_key": os.getenv("LLM_API_KEY"), "llm_model_id": os.getenv("LLM_MODEL_ID"), "llm_base_url": os.getenv("LLM_BASE_URL"), "lmstudio_base_url": os.getenv("LMSTUDIO_BASE_URL"), "ollama_base_url": os.getenv("OLLAMA_BASE_URL"), "max_web_research_loops": os.getenv("MAX_WEB_RESEARCH_LOOPS"), "fetch_full_page": os.getenv("FETCH_FULL_PAGE"), "strip_thinking_tokens": os.getenv("STRIP_THINKING_TOKENS"), "use_tool_calling": os.getenv("USE_TOOL_CALLING"), "search_api": os.getenv("SEARCH_API"), "enable_notes": os.getenv("ENABLE_NOTES"), "notes_workspace": os.getenv("NOTES_WORKSPACE"), };

    for (const key, value of Object.entries(env_aliases)) {
      if (value !== null) {
        raw_values.setdefault(key, value);

      }
    }
    if (overrides) {
      for (const key, value of Object.entries(overrides)) {
        if (value !== null) {
          raw_values[key] = value;

        }
      }
    }
    return cls({ ...raw_values });

  }
  sanitized_ollama_url() {
    /** Ensure Ollama base URL includes the /v1 suffix required by OpenAI clients. */

    let base = this.ollama_base_url.rstrip("/");
    if (!base.endsWith("/v1")) {
      base = `${base}/v1`;
    }
    return base;

  }
  resolved_model() {
    /** Best-effort resolution of the model identifier to use. */

    return this.llm_model_id || this.local_llm;


  }
}