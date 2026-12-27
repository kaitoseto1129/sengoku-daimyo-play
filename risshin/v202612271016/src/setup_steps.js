// 戦の setup は、段に分けたい戦だけ function* にして間に yield を置ける（K112・battle.js finishBuild）。
// setup を包む手（陣立て・軍勢の厚み・信長で出陣）が「setup の後に足す仕事」を持つ時は、ここを通して、
// 段に分けた setup の最後の段の後に足す（関数の setup は今までどおりその場で足す）。
export function afterSetup(r, fn) {
  if (r && typeof r.next === 'function') return (function* () { const v = yield* r; fn(); return v; })();
  fn();
  return r;
}
// K1360（12/26）：札・会話を読む間の前倒しで、重い組み立てを途中で区切るための道具。作る物・順は同じ。
//   区切れる形（名の終わりが K の function*）は「yield 1」で軽い区切りを知らせ、battle.js finishBuild の run が 45ms を超えた時だけコマを返す。
//   ほかの呼び手は今までの名のまま呼び、その場で一度に組む（drainSteps）
export function drainSteps(it) { let s = it.next(); while (!s.done) s = it.next(); return s.value; }
// 物の持つ関数（戦の定義の this.camps など）を区切れる形にする：ふつうに呼べば一度に、kCall なら区切りながら
export function kStep(gen) { const f = function (...a) { return drainSteps(gen.apply(this, a)); }; f.k = gen; return f; }
export function* kCall(o, name, ...a) { const f = o[name]; return f.k ? yield* f.k.apply(o, a) : f.apply(o, a); }
// 並びを一つずつ（map・forEach の代わり）
export function* kMap(list, f) { const out = []; for (let i = 0; i < list.length; i++) { out.push(f(list[i], i, list)); yield 1; } return out; }
// ふつうの yield（必ず一コマ）を軽い区切りに変えて回す
export function* softSteps(it) { let s = it.next(); while (!s.done) { yield 1; s = it.next(); } return s.value; }
// async の読み込み（馬・具足）の途中の区切り：札・会話を読む間（main.js の earlyHush）だけ一コマ返す
let kpLast = 0;   // 続けて 40ms 進めてから返す（返しすぎると支度そのものが延びる）
export const kPause = () => (globalThis.__k1360H?.() && performance.now() - kpLast > 40 ? new Promise((r) => { const go = () => { clearTimeout(t); kpLast = performance.now(); r(); }, t = setTimeout(go, 120); requestAnimationFrame(() => setTimeout(go, 0)); }) : null);
