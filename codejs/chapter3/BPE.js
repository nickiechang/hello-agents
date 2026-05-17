import re, collections;

function get_stats(vocab) {
  /** 统计词元对频率 */
  let pairs = collections.defaultdict(int);
  for (const word, freq of Object.entries(vocab)) {
    let symbols = word.split();
    for (const i of range(symbols.length-1)) {
      pairs[symbols[i],symbols[i+1]] += freq;
    }
  }
  return pairs;

}
function merge_vocab(pair, v_in) {
  /** 合并词元对 */
  let v_out = {};
  let bigram = re.escape(pair.join(' '));
  let p = re.compile(r'(?<!\S)' + bigram + r'(?!\S)');
  for (const word of v_in) {
    let w_out = p.sub(pair.join(''), word);
    v_out[w_out] = v_in[word];
  }
  return v_out;

}
// 准备语料库，每个词末尾加上</w>表示结束，并切分好字符
let vocab = {'h u g </w>': 1, 'p u g </w>': 1, 'p u n </w>': 1, 'b u n </w>': 1};
let num_merges = 4;  // 设置合并次数

for (const i of range(num_merges)) {
  let pairs = get_stats(vocab);
  if (!pairs) {
    break;
  }
  let best = Math.max(pairs, { key: pairs.get });
  vocab = merge_vocab(best, vocab);
  console.log(`第${i+1}次合并: ${best} -> ${best.join('')}`);
  console.log(`新词表（部分）: ${Array.from(Object.keys(vocab))}`);
  console.log("-".repeat(20));

}