// 12/29 K1801（kaito「コスパの悪い所は削れる」・上位十の 5）：形をほどく道具（meshopt の decoder・simplifier）の作業場は wasm の記憶で、一度広がると縮まない。
//   本能寺の開戦 10 秒で decoder 11.1MB・simplifier 3.6MB が、使い終えた後も残っていた（名の付いた物は使う時の一番大きい形の分）。
//   最後に使ってから 2 秒あいたら、同じ道具（組み終えた module）から新しい小さな作業場を作って入れ替える。道具は同期でしか使わないので、入れ替えは使っていない時にしか起きない。
//   ほどいた形・減らした面は同じ。量り：window.__k1801.wasm。?k1801e=0 で前
const ON = typeof location === 'undefined' || !/[?&]k1801e=0(&|$)/.test(location.search);
const IDLE = 2000, MIN = 1048576;
const ST = { on: ON, n: 0, mb: 0, now: {}, fail: 0 };
if (typeof window !== 'undefined') (window.__k1801 ||= {}).wasm = ST;
// 返す関数を、道具を使い終わるたびに呼ぶ
export function k1801Slim(name, mod, get, set) {
  if (!ON || !mod) return () => {};
  let timer = 0, at = 0;
  const size = () => get().exports.memory.buffer.byteLength;
  const look = () => {
    timer = 0;
    const left = at + IDLE - performance.now();
    if (left > 0) { timer = setTimeout(look, left + 20); return; }
    const was = size(); ST.now[name] = +(was / 1048576).toFixed(1);
    if (was < MIN) return;
    const seen = at;
    WebAssembly.instantiate(mod, {}).then((i) => {
      if (at !== seen) { if (!timer) timer = setTimeout(look, IDLE); return; }   // 作っている間にまた使われた：次の空きで
      i.exports.__wasm_call_ctors(); set(i);
      ST.n++; ST.mb = +(ST.mb + (was - size()) / 1048576).toFixed(1); ST.now[name] = +(size() / 1048576).toFixed(1);
    }).catch(() => { ST.fail++; });
  };
  return () => { at = performance.now(); if (!timer) timer = setTimeout(look, IDLE); };
}
