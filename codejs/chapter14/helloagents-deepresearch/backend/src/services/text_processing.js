/** Utility helpers for normalizing agent generated text. */

import { annotations } from '__future__';

import re from 're';


function strip_tool_calls(text) {
  /** 移除文本中的工具调用标记。 */

  if (!text) {
    return text;

  }
  let pattern = re.compile(r"\[TOOL_CALL:[^\]]+\]");
  return pattern.sub("", text);


}