/** State models used by the deep research workflow. */

import operator from 'operator';
import { dataclass, field } from 'dataclasses';
import { List, Optional } from 'typing';

import { Annotated } from 'typing_extensions';


// @dataclass(kw_only=True)
class TodoItem {
  /** 单个待办任务项。 */

  id: int;
  title: str;
  intent: str;
  query: str;
  status: str = field({ default: "pending" });
  summary: Optional[str] = field({ default: null });
  sources_summary: Optional[str] = field({ default: null });
  notices: list[str] = field({ default_factory: list });
  note_id: Optional[str] = field({ default: null });
  note_path: Optional[str] = field({ default: null });
  stream_token: Optional[str] = field({ default: null });


}
// @dataclass(kw_only=True)
class SummaryState {
  research_topic: str = field({ default: null });  // Report topic
  search_query: str = field({ default: null });  // Deprecated placeholder
  web_research_results: Annotated[list, operator.add] = field({ default_factory: list });
  sources_gathered: Annotated[list, operator.add] = field({ default_factory: list });
  research_loop_count: int = field({ default: 0 });  // Research loop count
  running_summary: str = field({ default: null });  // Legacy summary field
  todo_items: Annotated[list, operator.add] = field({ default_factory: list });
  structured_report: Optional[str] = field({ default: null });
  report_note_id: Optional[str] = field({ default: null });
  report_note_path: Optional[str] = field({ default: null });


}
// @dataclass(kw_only=True)
class SummaryStateInput {
  research_topic: str = field({ default: null });  // Report topic


}
// @dataclass(kw_only=True)
class SummaryStateOutput {
  running_summary: str = field({ default: null });  // Backward-compatible文本
  report_markdown: Optional[str] = field({ default: null });
  todo_items: List[TodoItem] = field({ default_factory: list });


}