import torch from 'torch';
import nn from 'torch/nn';
import math from 'math';
import copy from 'copy';

class MultiHeadAttention extends nn.Module {
  /** 多头注意力机制模块 */
  constructor(d_model, num_heads) {
    super(MultiHeadAttention, self).__init__();
    console.assert(d_model % num_heads == 0, "d_model 必须能被 num_heads 整除");

    this.d_model = d_model;
    this.num_heads = num_heads;
    this.d_k = Math.floor(d_model / num_heads);

    // 定义 Q, K, V 和输出的线性变换层
    this.W_q = nn.Linear(d_model, d_model);
    this.W_k = nn.Linear(d_model, d_model);
    this.W_v = nn.Linear(d_model, d_model);
    this.W_o = nn.Linear(d_model, d_model);

  }
  scaled_dot_product_attention(Q, K, V, mask = null) {
    // 1. 计算注意力得分 (QK^T)
    let attn_scores = torch.matmul(Q, K.transpose(-2, -1)) / Math.sqrt(this.d_k);

    // 2. 应用掩码 (如果提供)
    if (mask !== null) {
      // 将掩码中为 0 的位置设置为一个非常小的负数，这样 softmax 后会接近 0
      attn_scores = attn_scores.masked_fill(mask == 0, -1e9);

    }
    // 3. 计算注意力权重 (Softmax)
    let attn_probs = torch.softmax(attn_scores, { dim: -1 });

    // 4. 加权求和 (权重 * V)
    let output = torch.matmul(attn_probs, V);
    return output;

  }
  split_heads(x) {
    // 将输入 x 的形状从 (batch_size, seq_length, d_model)
    // 变换为 (batch_size, num_heads, seq_length, d_k)
    let [batch_size, seq_length, d_model] = x.size();
    return x.view(batch_size, seq_length, this.num_heads, this.d_k).transpose(1, 2);

  }
  combine_heads(x) {
    // 将输入 x 的形状从 (batch_size, num_heads, seq_length, d_k)
    // 变回 (batch_size, seq_length, d_model)
    let [batch_size, num_heads, seq_length, d_k] = x.size();
    return x.transpose(1, 2).contiguous().view(batch_size, seq_length, this.d_model);

  }
  forward(Q, K, V, mask = null) {
    // 1. 对 Q, K, V 进行线性变换
    let Q = this.split_heads(this.W_q(Q));
    let K = this.split_heads(this.W_k(K));
    let V = this.split_heads(this.W_v(V));

    // 2. 计算缩放点积注意力
    let attn_output = this.scaled_dot_product_attention(Q, K, V, mask);

    // 3. 合并多头输出并进行最终的线性变换
    let output = this.W_o(this.combine_heads(attn_output));
    return output;

  }
}
class PositionWiseFeedForward extends nn.Module {
  /** 位置前馈网络模块 */
  constructor(d_model, d_ff, dropout = 0.1) {
    super(PositionWiseFeedForward, self).__init__();
    this.linear1 = nn.Linear(d_model, d_ff);
    this.dropout = nn.Dropout(dropout);
    this.linear2 = nn.Linear(d_ff, d_model);
    this.relu = nn.ReLU();

  }
  forward(x) {
    // x 形状: (batch_size, seq_len, d_model)
    let x = this.linear1(x);
    x = this.relu(x);
    x = this.dropout(x);
    x = this.linear2(x);
    // 最终输出形状: (batch_size, seq_len, d_model)
    return x;

  }
}
class PositionalEncoding extends nn.Module {
  /** 为输入序列的词嵌入向量添加位置编码。 */
  constructor(d_model, dropout = 0.1, max_len = 5000) {
    super();
    this.dropout = nn.Dropout({ p: dropout });

    // 创建一个足够长的位置编码矩阵
    let position = torch.arange(max_len).unsqueeze(1);
    let div_term = torch.exp(torch.arange(0, d_model, 2) * (-Math.log(10000.0) / d_model));

    // pe (positional encoding) 的大小为 (max_len, d_model)
    let pe = torch.zeros(max_len, d_model);

    // 偶数维度使用 sin, 奇数维度使用 cos
    pe[:, 0::2] = torch.sin(position * div_term);
    pe[:, 1::2] = torch.cos(position * div_term);

    // 将 pe 注册为 buffer，这样它就不会被视为模型参数，但会随模型移动（例如 to(device)）
    this.register_buffer('pe', pe.unsqueeze(0));

  }
  forward(x) {
    // x.size(1) 是当前输入的序列长度
    // 将位置编码加到输入向量上
    let x = x + this.pe[:, :x.size(1)];
    return this.dropout(x);

  }
}
class EncoderLayer extends nn.Module {
  /** 编码器核心层 */
  constructor(d_model, num_heads, d_ff, dropout) {
    super(EncoderLayer, self).__init__();
    this.self_attn = MultiHeadAttention(d_model, num_heads);
    this.feed_forward = PositionWiseFeedForward(d_model, d_ff, dropout);
    this.norm1 = nn.LayerNorm(d_model);
    this.norm2 = nn.LayerNorm(d_model);
    this.dropout = nn.Dropout(dropout);

  }
  forward(x, mask) {
    // 1. 多头自注意力
    let attn_output = this.self_attn(x, x, x, mask);
    let x = this.norm1(x + this.dropout(attn_output));

    // 2. 前馈网络
    let ff_output = this.feed_forward(x);
    x = this.norm2(x + this.dropout(ff_output));

    return x;

  }
}
class DecoderLayer extends nn.Module {
  /** 解码器核心层 */
  constructor(d_model, num_heads, d_ff, dropout) {
    super(DecoderLayer, self).__init__();
    this.self_attn = MultiHeadAttention(d_model, num_heads);
    this.cross_attn = MultiHeadAttention(d_model, num_heads);
    this.feed_forward = PositionWiseFeedForward(d_model, d_ff, dropout);
    this.norm1 = nn.LayerNorm(d_model);
    this.norm2 = nn.LayerNorm(d_model);
    this.norm3 = nn.LayerNorm(d_model);
    this.dropout = nn.Dropout(dropout);

  }
  forward(x, encoder_output, src_mask, tgt_mask) {
    // 1. 掩码多头自注意力 (对自己)
    let attn_output = this.self_attn(x, x, x, tgt_mask);
    let x = this.norm1(x + this.dropout(attn_output));

    // 2. 交叉注意力 (对编码器输出)
    let cross_attn_output = this.cross_attn(x, encoder_output, encoder_output, src_mask);
    x = this.norm2(x + this.dropout(cross_attn_output));

    // 3. 前馈网络
    let ff_output = this.feed_forward(x);
    x = this.norm3(x + this.dropout(ff_output));

    return x;

  }
}
class Encoder extends nn.Module {
  constructor(vocab_size, d_model, num_layers, num_heads, d_ff, dropout, max_len) {
    super(Encoder, self).__init__();
    this.embedding = nn.Embedding(vocab_size, d_model);
    this.pos_encoder = PositionalEncoding(d_model, dropout, max_len);
    this.layers = nn.ModuleList([EncoderLayer(d_model, num_heads, d_ff, dropout) for range(num_layers).includes(_)]);
    this.norm = nn.LayerNorm(d_model);

  }
  forward(x, mask) {
    let x = this.embedding(x);
    x = this.pos_encoder(x);
    for (const layer of this.layers) {
      x = layer(x, mask);
    }
    return this.norm(x);

  }
}
class Decoder extends nn.Module {
  constructor(vocab_size, d_model, num_layers, num_heads, d_ff, dropout, max_len) {
    super(Decoder, self).__init__();
    this.embedding = nn.Embedding(vocab_size, d_model);
    this.pos_encoder = PositionalEncoding(d_model, dropout, max_len);
    this.layers = nn.ModuleList([DecoderLayer(d_model, num_heads, d_ff, dropout) for range(num_layers).includes(_)]);
    this.norm = nn.LayerNorm(d_model);

  }
  forward(x, encoder_output, src_mask, tgt_mask) {
    let x = this.embedding(x);
    x = this.pos_encoder(x);
    for (const layer of this.layers) {
      x = layer(x, encoder_output, src_mask, tgt_mask);
    }
    return this.norm(x);

  }
}
class Transformer extends nn.Module {
  constructor(src_vocab_size, tgt_vocab_size, d_model, num_layers, num_heads, d_ff, dropout, max_len = 5000) {
    super(Transformer, self).__init__();
    this.encoder = Encoder(src_vocab_size, d_model, num_layers, num_heads, d_ff, dropout, max_len);
    this.decoder = Decoder(tgt_vocab_size, d_model, num_layers, num_heads, d_ff, dropout, max_len);
    this.final_linear = nn.Linear(d_model, tgt_vocab_size);

  }
  generate_mask(src, tgt) {
    // src_mask: (batch_size, 1, 1, src_len)
    let src_mask = (src != 0).unsqueeze(1).unsqueeze(2);

    // tgt_mask: (batch_size, 1, tgt_len, tgt_len)
    let tgt_pad_mask = (tgt != 0).unsqueeze(1).unsqueeze(2);  // (batch_size, 1, 1, tgt_len)
    let tgt_len = tgt.size(1);
    // 下三角矩阵，用于防止看到未来的 token
    let tgt_sub_mask = torch.tril(torch.ones((tgt_len, tgt_len), { device: src.device })).Boolean();  // (tgt_len, tgt_len)
    let tgt_mask = tgt_pad_mask & tgt_sub_mask;

    return src_mask, tgt_mask;

  }
  forward(src, tgt) {
    let [src_mask, tgt_mask] = this.generate_mask(src, tgt);

    let encoder_output = this.encoder(src, src_mask);
    let decoder_output = this.decoder(tgt, encoder_output, src_mask, tgt_mask);

    let output = this.final_linear(decoder_output);
    return output;

  }
}
// --- 演示如何使用模型 ---
// Entry point
  // 1. 定义超参数
  let src_vocab_size = 5000;
  let tgt_vocab_size = 5000;
  let d_model = 512;
  let num_layers = 6;
  let num_heads = 8;
  let d_ff = 2048;
  let dropout = 0.1;
  let max_len = 100;

  // 2. 实例化模型
  let model = Transformer(src_vocab_size, tgt_vocab_size, d_model, num_layers, num_heads, d_ff, dropout, max_len);

  // 3. 创建模拟输入数据
  // 假设 batch_size=2, src_seq_len=10, tgt_seq_len=12
  let src = torch.randint(1, src_vocab_size, (2, 10));  // (batch_size, seq_length)
  let tgt = torch.randint(1, tgt_vocab_size, (2, 12));  // (batch_size, seq_length)

  // 4. 模型前向传播
  output = model(src, tgt);

  // 5. 打印输出形状
  console.log("模型输出的形状:", output.shape);
  // 预期输出: torch.Size([2, 12, 5000]) -> (batch_size, tgt_seq_len, tgt_vocab_size)