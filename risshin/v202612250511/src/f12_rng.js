// 12/24 F12（?f12rng=1・?f12kiba=1 で入る・既定は切）：戦の乱数と見た目の乱数を分ける。
//   描き方・カメラで回数が替わる見た目の乱数（three.js の generateUUID・待つ間の仕草 idleFx・土ぼこり・水しぶき・骨の人の動き）が、
//   戦と同じ Math.random を引くと、カメラや描き方の旗（?f54kabe・?f66uma・?f12kiba）で戦の答え（兵の動き）まで変わった（F59・F63 の照らし）。
//   旗の中では、一コマの戦の更新（Battle.update）の間だけ Math.random を戦の乱数にし、その中の見た目の所は見た目の乱数へ戻す。
//   描く・読み込み・タイマーなど戦の更新の外で引く乱数は、元の Math.random のまま（戦の乱数を減らさない）。
export const F12RNG = typeof location !== 'undefined' && /[?&]f12(rng|kiba)=1(&|$)/.test(location.search);
let visS = 0x2f6b1d, simS = 0, simSeeded = false, depth = 0;
const visR = () => ((visS = (Math.imul(visS, 1103515245) + 12345) >>> 0) >>> 4) / 268435456;
const simR = () => ((simS = (Math.imul(simS, 1103515245) + 12345) >>> 0) >>> 4) / 268435456;
// 見た目の乱数を一つ（旗が切の時は Math.random）
export const visRnd = () => (F12RNG ? visR() : Math.random());
// fn を見た目の乱数で回す（旗が切の時はそのまま）
export function visRun(fn, self, args) {
  if (!F12RNG) return fn.apply(self, args);
  const M = Math.random; Math.random = visR;
  try { return fn.apply(self, args); } finally { Math.random = M; }
}
// 戦の更新を戦の乱数で回す（種は最初の一度だけ元の Math.random から取る＝確かめの道具の種で決まる）
export function simRun(fn, self, args) {
  if (!F12RNG || depth) return fn.apply(self, args);
  if (!simSeeded) { simS = (Math.random() * 4294967296) >>> 0; simSeeded = true; }
  const M = Math.random; Math.random = simR; depth++;
  try { return fn.apply(self, args); } finally { depth--; Math.random = M; }
}
// 戦の中の見た目の所（インスタンスの関数）を見た目の乱数で包む。一度だけ
export function visWrap(obj, name) {
  if (!F12RNG || !obj || typeof obj[name] !== 'function') return;
  const key = '__f12v_' + name; if (obj[key]) return;
  const f = obj[name]; obj[key] = f;
  obj[name] = function (...a) { return visRun(f, this, a); };
}
// 戦が変わったら戦の乱数の種を取り直す
export function simReseed() { simSeeded = false; }
