/** 人工验证界面 使用Gradio创建Web界面，用于人工验证生成的AIME题目 */

import json from 'json';
import os from 'os';
import { List, Dict, Any, Tuple } from 'typing';
import { datetime } from 'datetime';
import gr from 'gradio';


class HumanVerificationUI {
  /** 人工验证界面 */

  constructor(data_path) {
    /** 初始化验证界面 Args: data_path: 生成数据的JSON文件路径 */
    this.data_path = data_path;
    this.problems = this._load_problems();
    this.current_index = 0;
    this.verifications = this._load_verifications();

  }
  _load_problems() {
    /** 加载题目数据 */
    if (!fs.existsSync(this.data_path)) {
      throw new Error(`数据文件不存在: ${this.data_path}`);  // FileNotFoundError

    }
    // with open(this.data_path, 'r', { encoding: 'utf-8' }) as f
    {
      return json.load(f);

    }
  }
  _load_verifications() {
    /** 加载已有的验证结果 */
    let verification_path = this.data_path.replace(".json", "_verifications.json");

    if (fs.existsSync(verification_path)) {
      // with open(verification_path, 'r', { encoding: 'utf-8' }) as f
      {
        return json.load(f);

      }
    }
    return {};

  }
  _save_verifications() {
    /** 保存验证结果 */
    let verification_path = this.data_path.replace(".json", "_verifications.json");

    // with open(verification_path, 'w', { encoding: 'utf-8' }) as f
    {
      json.dump(this.verifications, f, { ensure_ascii: false, indent: 2 });

    }
  }
  get_current_problem() {
    /** 获取当前题目信息 */
    if (!this.problems) {
      return "无题目", "", "", "", "", "0/0";

    }
    let problem = this.problems[this.current_index];
    let problem_id = (problem["id"] ?? "unknown");

    // 获取已有的验证信息
    let verification = this.(verifications[problem_id] ?? {});

    return ( `题目 ${this.current_index + 1}/${this.problems.length}`, (problem["problem"] ?? ""), `答案: ${(problem['answer'] ?? 'N/A')}`, (problem["solution"] ?? ""), `主题: ${(problem['topic'] ?? 'N/A')}`, (verification["comments"] ?? "") );

  }
  verify_problem(correctness, clarity, difficulty_match, completeness, status, comments) {
    /** 验证当前题目 Args: correctness: 正确性评分 (1-5) clarity: 清晰度评分 (1-5) difficulty_match: 难度匹配评分 (1-5) completeness: 完整性评分 (1-5) status: 验证状态 (approved/rejected/needs_revision) comments: 评论 Returns: 验证结果消息 */
    if (!this.problems) {
      return "❌ 无题目可验证";

    }
    let problem = this.problems[this.current_index];
    let problem_id = (problem["id"] ?? "unknown");

    // 保存验证结果
    this.verifications[problem_id] = { "problem_id": problem_id, "scores": { "correctness": correctness, "clarity": clarity, "difficulty_match": difficulty_match, "completeness": completeness }, "total_score": (correctness + clarity + difficulty_match + completeness) / 4, "status": status, "comments": comments, "verified_at": datetime.now().isoformat() };

    this._save_verifications();

    return `✅ 题目 ${problem_id} 验证完成！\n总分: ${this.verifications[problem_id]['total_score']:.2f}/5.0`;

  }
  next_problem() {
    /** 下一个题目 */
    if (this.current_index < this.problems.length - 1) {
      this.current_index += 1;
    }
    return this.get_current_problem();

  }
  prev_problem() {
    /** 上一个题目 */
    if (this.current_index > 0) {
      this.current_index -= 1;
    }
    return this.get_current_problem();

  }
  get_statistics() {
    /** 获取验证统计信息 */
    if (!this.verifications) {
      return "暂无验证数据";

    }
    let total = this.problems.length;
    let verified = this.verifications.length;

    let approved = sum(1 for this.Object.values(verifications).includes(v) if v["status"] == "approved");
    let rejected = sum(1 for this.Object.values(verifications).includes(v) if v["status"] == "rejected");
    let needs_revision = sum(1 for this.Object.values(verifications).includes(v) if v["status"] == "needs_revision");

    let avg_score = sum(v["total_score"] for this.Object.values(verifications).includes(v)) / verified if verified > 0 else 0;

    return ` 📊 验证统计 总题目数: ${total} 已验证: ${verified} (${verified/total*100:.1f}%) 未验证: ${total - verified} 验证结果: - ✅ 通过: ${approved} - ❌ 拒绝: ${rejected} - 🔄 需修改: ${needs_revision} 平均评分: ${avg_score:.2f}/5.0 `;

  }
  launch(share = false) {
    /** 启动Gradio界面 */
    // with gr.Blocks({ title: "AIME题目人工验证" }) as demo
    {
      gr.Markdown("# 🎯 AIME题目人工验证系统");
      gr.Markdown(`数据文件: `${this.data_path}``);

      // with gr.Row()
      {
        // with gr.Column({ scale: 2 })
        {
          // 题目显示区域
          let title = gr.Textbox({ label: "当前题目", interactive: false });
          let problem_text = gr.Textbox({ label: "问题描述", lines: 5, interactive: false });
          let answer_text = gr.Textbox({ label: "答案", interactive: false });
          let solution_text = gr.Textbox({ label: "解答过程", lines: 10, interactive: false });
          let metadata_text = gr.Textbox({ label: "元数据", interactive: false });

        }
        // with gr.Column({ scale: 1 })
        {
          // 评分区域
          gr.Markdown("### 📝 评分 (1-5分)");
          let correctness_slider = gr.Slider(1, 5, { value: 3, step: 1, label: "正确性" });
          let clarity_slider = gr.Slider(1, 5, { value: 3, step: 1, label: "清晰度" });
          let difficulty_slider = gr.Slider(1, 5, { value: 3, step: 1, label: "难度匹配" });
          let completeness_slider = gr.Slider(1, 5, { value: 3, step: 1, label: "完整性" });

          // 状态选择
          gr.Markdown("### ✅ 验证状态");
          let status_radio = gr.Radio({ choices: ["approved", "rejected", "needs_revision"], value: "approved", label: "状态" });

          // 评论
          let comments_text = gr.Textbox({ label: "评论", lines: 3, placeholder: "请输入评论..." });

          // 验证按钮
          let verify_btn = gr.Button("✅ 提交验证", { variant: "primary" });
          let verify_result = gr.Textbox({ label: "验证结果", interactive: false });

        }
      }
      // 导航按钮
      // with gr.Row()
      {
        let prev_btn = gr.Button("⬅️ 上一题");
        let next_btn = gr.Button("下一题 ➡️");

      }
      // 统计信息
      // with gr.Row()
      {
        let stats_text = gr.Textbox({ label: "验证统计", lines: 10, interactive: false });
        let refresh_stats_btn = gr.Button("🔄 刷新统计");

      }
      // 加载初始题目
      demo.load({ fn: this.get_current_problem, outputs: [title, problem_text, answer_text, solution_text, metadata_text, comments_text] });

      // 绑定事件
      verify_btn.click({ fn: this.verify_problem, inputs: [correctness_slider, clarity_slider, difficulty_slider, completeness_slider, status_radio, comments_text], outputs: verify_result });

      next_btn.click({ fn: this.next_problem, outputs: [title, problem_text, answer_text, solution_text, metadata_text, comments_text] });

      prev_btn.click({ fn: this.prev_problem, outputs: [title, problem_text, answer_text, solution_text, metadata_text, comments_text] });

      refresh_stats_btn.click({ fn: this.get_statistics, outputs: stats_text });

    }
    demo.launch({ share: share, server_name: "127.0.0.1", server_port: 7860 });


  }
}
// Entry point
  import sys from 'sys';

  if (sys.argv.length < 2) {
    console.log("用法: python human_verification_ui.py <data_path>");
    console.log("示例: python human_verification_ui.py generated_data/aime_generated_20250110_120000.json");
    sys.exit(1);

  }
  let data_path = sys.argv[1];

  let ui = HumanVerificationUI(data_path);
  ui.launch({ share: false });

