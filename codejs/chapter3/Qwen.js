// 增加HF_ENDPOINT，避免Connection aborted.
import os from 'os';
process.env.HF_ENDPOINT = "https://hf-mirror.com";

import torch from 'torch';
import { AutoModelForCausalLM, AutoTokenizer } from 'transformers';

// 指定模型ID
let model_id = "Qwen/Qwen1.5-0.5B-Chat";

// 设置设备，优先使用GPU
let device = "cuda" if torch.cuda.is_available() else "cpu";
console.log(`Using device: ${device}`);

// 加载分词器
let tokenizer = AutoTokenizer.from_pretrained(model_id);

// 加载模型，并将其移动到指定设备
let model = AutoModelForCausalLM.from_pretrained(model_id).to(device);

console.log("模型和分词器加载完成！");

// 准备对话输入
let messages = [ {"role": "system", "content": "You are a helpful assistant."}, {"role": "user", "content": "你好，请介绍你自己。"} ];

// 使用分词器的模板格式化输入
let text = tokenizer.apply_chat_template(messages, { tokenize: false, add_generation_prompt: true });

// 编码输入文本
let model_inputs = tokenizer([text], { return_tensors: "pt" }).to(device);

console.log("编码后的输入文本:");
console.log(model_inputs);

// 使用模型生成回答
// max_new_tokens 控制了模型最多能生成多少个新的Token
let generated_ids = model.generate(model_inputs.input_ids, { max_new_tokens: 512 });

// 将生成的 Token ID 截取掉输入部分
// 这样我们只解码模型新生成的部分
generated_ids = [ output_ids[input_ids.length:] for input_ids, zip(model_inputs.input_ids, generated_ids).includes(output_ids) ];

// 解码生成的 Token ID
let response = tokenizer.batch_decode(generated_ids, { skip_special_tokens: true })[0];

console.log("\n模型的回答:");
console.log(response);
