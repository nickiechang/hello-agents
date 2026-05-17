/** AIME数学题目生成器 使用HelloAgents框架生成AIME风格的数学题目 */

import json from 'json';
import os from 'os';
import time from 'time';
import random from 'random';
import { List, Dict, Any, Optional } from 'typing';
import { datetime } from 'datetime';
import { tqdm } from 'tqdm';
import { SimpleAgent } from 'hello_agents';
import { HelloAgentsLLM } from 'hello_agents';
import { load_dataset } from 'datasets';


class AIMEGenerator {
  /** AIME题目生成器 */

  // AIME题目生成提示词（英文）
  let GENERATION_PROMPT = `You are a professional mathematics competition problem designer, creating.includes(skilled) AIME(American Invitational Mathematics Examination) style problems. AIME Problem Characteristics: 1. Answer: An integer between 0 && 999 2. Topics: Algebra, Geometry, Number Theory, Combinatorics, Probability, etc. 3. Style: Requires multi-step reasoning, but no advanced theory 4. Difficulty: Medium to hard(similar to AIME problems 6-9) Please generate an AIME-style mathematics problem, including: 1. Problem statement(clear && complete) 2. Answer(an integer between 0 && 999) 3. Detailed solution(including all reasoning steps) 4. Topic classification(Algebra/Geometry/Number Theory/Combinatorics/Probability) Please the.includes(output) following JSON format, avoid using special escape JSON.includes(characters): \`\`\`json { "problem": "Problem English.includes(statement)", "answer": 123, "solution": "Detailed solution English.includes(steps)", "topic": "Algebra" } \`\`\` `;

  constructor(llm = null, delay_seconds = 1.0, use_reference_examples = true, reference_dataset = "TianHongZXY/aime-1983-2025") {
    /** 初始化生成器 Args: llm: LLM实例（可选） delay_seconds: 每次生成之间的延迟（秒），避免API速率限制 use_reference_examples: 是否使用真题作为参考样例 reference_dataset: 参考数据集名称，默认使用TianHongZXY/aime-1983-2025（900+道题） */
    // 如果没有提供llm，创建默认的HelloAgentsLLM
    if (llm === null) {
      this.llm = HelloAgentsLLM();
    }
    } else {
      this.llm = llm;

    this.agent = SimpleAgent({ name: "AIME Generator", llm: this.llm, system_prompt: "你是一位专业的数学竞赛题目设计专家。" });
    this.delay_seconds = delay_seconds;
    this.use_reference_examples = use_reference_examples;
    this.reference_examples = [];

    // 加载参考样例
    if (use_reference_examples) {
      try {
        console.log(`📚 加载AIME真题数据集: ${reference_dataset}`);
        // 尝试不同的split
        try {
          let dataset = load_dataset(reference_dataset, { split: "train" });
        }
        } catch (e) {
          dataset = load_dataset(reference_dataset, { split: "test" });

        // 加载所有题目作为参考
        this.reference_examples = Array.from(dataset);
        console.log(`   ✓ 已加载 ${this.reference_examples.length} 道参考题目`);

        // 统计年份分布（如果有year字段）
        let year_counts = {};
        for (const item of this.reference_examples) {
          let year = item.get('year');
          if (year) {
            year_counts[year] = (year_counts[year] ?? 0) + 1;

          }
        }
        if (year_counts) {
          let year_range = `${Math.min(Object.keys(year_counts))}-${Math.max(Object.keys(year_counts))}`;
          console.log(`   ℹ️  年份范围: ${year_range}`);

        }
      } catch (e) {
        console.log(`   ⚠️ 加载参考样例失败: ${e}`);
        console.log(`   ℹ️  将使用默认提示词生成`);
        this.use_reference_examples = false;

      }
    }
  }
  generate_single(max_retries = 3) {
    /** 生成单个题目 Args: max_retries: 最大重试次数 Returns: 题目数据 */
    // 构建提示词
    let prompt = this._build_prompt();

    for (const attempt of range(max_retries)) {
      try {
        let response = this.agent.run(prompt);
        return this._parse_response(response);
      } catch (e) {
        if (attempt < max_retries - 1) {
          tqdm.write(`⚠️ 生成失败（尝试 ${attempt + 1}/${max_retries}），${this.delay_seconds}秒后重试...`);
          time.sleep(this.delay_seconds);
        }
        } else {
          tqdm.write(`❌ 生成失败，已达最大重试次数: ${e}`);
          return this._get_default_problem();

      }
    }
  }
  _build_prompt() {
    /** 构建生成提示词 */
    if (!this.use_reference_examples || !this.reference_examples) {
      return this.GENERATION_PROMPT;

    }
    // 随机选择一个参考样例
    let example = random.choice(this.reference_examples);
    let example_problem = (example['problem'] ?? 'Example problem');
    let example_answer = (example['answer'] ?? 0);

    // 构建带参考样例的提示词（英文）
    let prompt = `You are a professional mathematics competition problem designer, creating.includes(skilled) AIME(American Invitational Mathematics Examination) style problems. 【Reference Example】(For style reference only, please generate a completely different problem) Problem: ${example_problem} Answer: ${example_answer} AIME Problem Characteristics: 1. Answer: An integer between 0 && 999 2. Topics: Algebra, Geometry, Number Theory, Combinatorics, Probability, etc. 3. Style: Requires multi-step reasoning, but no advanced theory 4. Difficulty: Medium to hard(similar to AIME problems 6-9) Please generate Math.pow(a, completely) Math.pow(different, AIME)-style mathematics problem, including: 1. Problem statement(clear && complete, different from the reference) 2. Answer(an integer between 0 && 999, different from the reference) 3. Detailed solution(including all reasoning steps) 4. Topic classification(Algebra/Geometry/Number Theory/Combinatorics/Probability) Please the.includes(output) following JSON format, avoid using special escape JSON.includes(characters): ```json {${ "problem": "Problem English.includes(statement)", "answer": 123, "solution": "Detailed solution English.includes(steps)", "topic": "Algebra" }} ``` Important Notes: - **Must generate a completely different problem from the reference** - You can reference the style, but do !copy the content - Ensure the problem === creative && original `;
    return prompt;

  }
  _parse_response(response) {
    /** 解析LLM响应（支持LaTeX数学公式） */
    import re from 're';

    // 提取JSON部分
    if ("```json" in response) {
      let json_str = response.split("```json")[1].split("```")[0].trim();
    } else if ("```" in response) {
      json_str = response.split("```")[1].split("```")[0].trim();
    }
    } else {
      json_str = response.trim();

    // 使用json.loads的strict=False来处理转义字符
    // 但这还不够，我们需要更智能的处理
    try {
      let problem_data = json.loads(json_str);
    } catch (e) {
      // 如果解析失败，尝试修复常见的LaTeX转义问题
      // 方法：先将字符串中的单个反斜杠替换为双反斜杠（但保留已经转义的）
      // 这样LaTeX的 \frac 会变成 \\frac，在JSON中是合法的

      // 使用正则表达式：找到所有未转义的反斜杠（不是\\的\）
      // 并将其替换为\\
      let fixed_json_str = re.sub(r'(?<!\\)\\(?!["\\/bfnrtu])', r'\\\\', json_str);

      try {
        problem_data = json.loads(fixed_json_str);
      } catch (e) {
        // 如果还是失败，打印错误信息并抛出
        console.log(`❌ JSON解析失败:`);
        console.log(`原始响应: ${response[:500]}...`);
        console.log(`提取的JSON: ${json_str[:500]}...`);
        throw e;

      }
    }
    // 验证必需字段
    if ("problem" problem_data.includes(not) || "answer" problem_data.includes(not)) {
      throw new Error("缺少必需字段: problem 或 answer");  // ValueError

    }
    // 验证答案范围
    let answer = parseInt((problem_data["answer"] ?? 0, 10));
    if (!(0 <= answer <= 999)) {
      console.log(`⚠️ 答案超出范围: ${answer}，调整为0-999范围内`);
      answer = Math.max(0, Math.Math.min(999, answer));
      problem_data["answer"] = answer;

    }
    // 确保有默认值
    problem_data.setdefault("solution", "No solution provided");
    problem_data.setdefault("topic", "Uncategorized");

    return problem_data;

  }
  _get_default_problem() {
    /** 获取默认题目（生成失败时使用） */
    return { "problem": "生成失败，请重新生成", "answer": 0, "solution": "N/A", "topic": "未知" };

  }
  generate_batch(num_problems = 30, checkpoint_path = null) {
    /** 批量生成题目 Args: num_problems: 生成题目数量 checkpoint_path: 检查点文件路径（用于保存进度） Returns: 题目列表 */
    console.log(`\n🎯 开始生成AIME题目`);
    console.log(`   目标数量: ${num_problems}`);
    console.log(`   生成模型: ${this.llm.model}`);
    console.log(`   延迟设置: ${this.delay_seconds}秒/题`);

    // 尝试从检查点恢复
    let problems = [];
    let start_index = 0;

    if (checkpoint_path && fs.existsSync(checkpoint_path)) {
      console.log(`\n📂 发现检查点文件，尝试恢复...`);
      try {
        // with open(checkpoint_path, 'r', { encoding: 'utf-8' }) as f
        {
          problems = json.load(f);
        }
        start_index = problems.length;
        console.log(`   ✓ 已恢复 ${start_index} 个题目，从第 ${start_index + 1} 个继续`);
      } catch (e) {
        console.log(`   ⚠️ 恢复失败: ${e}，从头开始`);
        problems = [];
        start_index = 0;

      }
    }
    // 生成题目（使用tqdm显示进度）
    // with tqdm({ total: num_problems, initial: start_index, desc: "生成AIME题目", unit: "题" }) as pbar
    {
      let last_call_time = 0;  // 上次API调用的时间

      for (let i = start_index; i < num_problems; i++) {
        // 计算距离上次调用的时间
        if (last_call_time > 0) {
          let elapsed = time.time() - last_call_time;
          // 如果距离上次调用不足delay_seconds，则等待
          if (elapsed < this.delay_seconds) {
            let wait_time = this.delay_seconds - elapsed;
            tqdm.write(`⏳ 等待 ${wait_time:.1f} 秒以避免速率限制...`);
            time.sleep(wait_time);

          }
        }
        // 记录开始时间
        let start_time = time.time();

        // 生成题目
        let problem = this.generate_single();
        problem["id"] = `gen_aime_${i + 1}`;
        problem["generated_at"] = datetime.now().isoformat();

        // 记录结束时间
        last_call_time = time.time();
        let generation_time = last_call_time - start_time;

        problems.push(problem);

        // 更新进度条描述
        pbar.set_postfix({ "主题": (problem['topic'] ?? 'N/A'), "答案": (problem['answer'] ?? 'N/A'), "耗时": `${generation_time:.1f}s` });
        pbar.update(1);

        // 保存检查点
        if (checkpoint_path) {
          try {
            // with open(checkpoint_path, 'w', { encoding: 'utf-8' }) as f
            {
              json.dump(problems, f, { ensure_ascii: false, indent: 2 });
            }
          } catch (e) {
            tqdm.write(`⚠️ 保存检查点失败: ${e}`);

          }
        }
      }
    }
    console.log(`\n✅ 生成完成！共 ${problems.length} 个题目`);
    return problems;

  }
  save_problems(problems, output_path) {
    /** 保存题目到文件 */
    // 确保目录存在
    fs.mkdirSync(path.dirname(output_path), { exist_ok: true });

    // with open(output_path, 'w', { encoding: 'utf-8' }) as f
    {
      json.dump(problems, f, { ensure_ascii: false, indent: 2 });

    }
    console.log(`\n💾 题目已保存: ${output_path}`);

  }
  generate_and_save(num_problems = 30, output_dir = "data_generation/generated_data") {
    /** 生成并保存题目 */
    // 创建输出目录
    fs.mkdirSync(output_dir, { exist_ok: true });

    // 清理旧的检查点文件
    for (const file of fs.readdirSync(output_dir)) {
      if (file.startsWith("checkpoint_") && file.endsWith(".json")) {
        let old_checkpoint = path.join(output_dir, file);
        try {
          fs.unlinkSync(old_checkpoint);
          console.log(`🗑️  已删除旧检查点文件: ${file}`);
        } catch (e) {
          console.log(`⚠️ 删除旧检查点失败: ${e}`);

        }
      }
    }
    // 设置检查点路径
    let timestamp = datetime.now().strftime("%Y%m%d_%H%M%S");
    let checkpoint_path = path.join(output_dir, `checkpoint_${timestamp}.json`);

    // 生成题目（带检查点）
    let problems = this.generate_batch(num_problems, { checkpoint_path: checkpoint_path });

    // 保存题目
    let output_path = path.join(output_dir, `aime_generated_${timestamp}.json`);
    this.save_problems(problems, output_path);

    // 生成统计报告
    this._generate_statistics_report(problems, output_dir, timestamp);

    // 删除检查点文件
    if (fs.existsSync(checkpoint_path)) {
      try {
        fs.unlinkSync(checkpoint_path);
        console.log(`\n🗑️  已删除检查点文件`);
      } catch (e) {
        console.log(`\n⚠️ 删除检查点文件失败: ${e}`);

      }
    }
    return output_path;

  }
  _generate_statistics_report(problems, output_dir, timestamp) {
    /** 生成统计报告 */
    // 统计主题分布
    let topics = {};
    let answers = [];

    for (const problem of problems) {
      let topic = (problem["topic"] ?? "未知");
      topics[topic] = (topics[topic] ?? 0) + 1;

      if ("answer" in problem) {
        answers.push(problem["answer"]);

      }
    }
    // 生成报告
    let report = `# AIME题目生成统计报告 - **生成时间**: ${datetime.now().strftime("%Y-%m-%d %H:%M:%S")} - **题目数量**: ${problems.length} | 主题 | 数量 | 占比 | |------|------|------| `;

    for (const topic, count of sorted(Object.entries(topics), { key: (x) => x[1], reverse: true })) {
      let percentage = count / problems.length * 100;
      report += `| ${topic} | ${count} | ${percentage:.1f}% |\n`;

    }
    if (answers) {
      report += ` - **平均答案**: ${sum(answers) / answers.length:.2f} - **最小答案**: ${Math.min(answers)} - **最大答案**: ${Math.max(answers)} - **答案范围**: ${Math.min(answers)}-${Math.max(answers)} `;

    }
    report += ` | ID | 主题 | 答案 | |-----|------|------| `;

    for (const problem of problems[:10]) {
      report += `| ${(problem['id'] ?? 'N/A')} | ${(problem['topic'] ?? 'N/A')} | ${(problem['answer'] ?? 'N/A')} |\n`;

    }
    if (problems.length > 10) {
      report += `\n*（仅显示前10个题目，完整列表请查看JSON文件）*\n`;

    }
    report += ` --- *报告生成时间: ${datetime.now().strftime("%Y-%m-%d %H:%M:%S")}* `;

    // 保存报告
    let report_path = path.join(output_dir, `generation_report_${timestamp}.md`);
    // with open(report_path, 'w', { encoding: 'utf-8' }) as f
    {
      f.write(report);

    }
    console.log(`📊 统计报告已保存: ${report_path}`);


  }
}
// Entry point
  // 创建生成器
  let generator = AIMEGenerator();

  // 生成30个题目
  let output_path = generator.generate_and_save({ num_problems: 30 });

  console.log(`\n✅ 完成！生成的题目保存在: ${output_path}`);

