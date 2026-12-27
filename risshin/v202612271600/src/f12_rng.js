// 12/24 F12（?f12rng=1・?f12kiba=1 で入る・既定は切）：戦の乱数と見た目の乱数を分ける。
//   描き方・カメラで回数が替わる見た目の乱数（three.js の generateUUID・待つ間の仕草 idleFx・土ぼこり・水しぶき・骨の人の動き）が、
//   戦と同じ Math.random を引くと、カメラや描き方の旗（?f54kabe・?f66uma・?f12kiba）で戦の答え（兵の動き）まで変わった（F59・F63 の照らし）。
//   旗の中では、一コマの戦の更新（Battle.update）の間だけ Math.random を戦の乱数にし、その中の見た目の所は見た目の乱数へ戻す。
//   描く・読み込み・タイマーなど戦の更新の外で引く乱数は、元の Math.random のまま（戦の乱数を減らさない）。
export const F12RNG = typeof location !== 'undefined' && /[?&]f12(rng|kiba)=1(&|$)/.test(location.search);
let visS = 0x2f6b1d, simS = 0, simSeeded = false, depth = 0;
let visKeyed = null;   // 12/25 F73：道具だけ（visReseed の keyed）。見た目の乱数を、引いた所（呼び手の行）ごとの別の並びにする
const visR = () => {
  if (visKeyed) {
    const o = Error.stackTraceLimit; Error.stackTraceLimit = 3; const L = new Error().stack.split('\n'); Error.stackTraceLimit = o;
    const k = (L[2] || '').replace(/https?:\/\/[^/]+/, '').replace(/\?[^:)]*/, '');
    let x = visKeyed.get(k); if (x === undefined) { x = 2166136261; for (let i = 0; i < k.length; i++) x = Math.imul(x ^ k.charCodeAt(i), 16777619); x = (x ^ visS) >>> 0; }
    x = (Math.imul(x, 1103515245) + 12345) >>> 0; visKeyed.set(k, x); return (x >>> 4) / 268435456;
  }
  return ((visS = (Math.imul(visS, 1103515245) + 12345) >>> 0) >>> 4) / 268435456;
};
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
// 12/25 F73（道具だけが呼ぶ・遊ぶ時は呼ばない）：見た目の乱数の種を取り直す。確かめの道具（gaso_ab.mjs・journey_trace.js の __det）が歩を握る時に、
//   読み込みの間の更新（実時間で回数が替わる）で進んだ分を消す（d11 の二つの筋の元＝待つ間の仕草の札 u.idl が戦の考えに漏れる。f73_d15_1219.md 四十六）
//   keyed＝引いた所ごとの並び（12/25 F73 四十九の続き：crowd_vat.js wpnOf は得物の見える部品だけ形を作るので、見え方で three の名（uuid）の引きが増減し、
//   同じ見た目の乱数を引く待つ間の仕草の札（u.idl）がずれて戦に漏れた。所ごとに分ければ、名の引きが増えても札の引きはずれない）
export function visReseed(v = 0x2f6b1d, keyed = false) { visS = v >>> 0; visKeyed = keyed ? new Map() : null; }
// 12/27 F12（?f12rng・?f12kiba の中だけ）：戦の更新の中で三の物（槍の輪・煙の絵・粒の束・遠くの軍勢の布など）を作ると、
//   three の名（generateUUID）が戦の乱数を四つ引き、?f24prog の先作り（札の裏で先に作る）で作る数が変わると戦の並びがずれた
//   （F41 の __det の照らし：志賀 32 秒・桶狭間 43 秒で分かれる。所は spear_ring.js ensure・army_ranged.js prepareSmokeTexture・particleBatchOf ほか）。
//   所ごとに包まず、三の型の名を入れる所（constructor の this.uuid = …）で、戦の乱数を四つ巻き戻し、名は見た目の乱数で作る（皆が通る一か所）
const SIM_AINV = (() => { let x = 1103515245; for (let i = 0; i < 5; i++) x = Math.imul(x, 2 - Math.imul(1103515245, x)); return x >>> 0; })();
const simBack = (n) => { for (let i = 0; i < n; i++) simS = Math.imul((simS - 12345) | 0, SIM_AINV) >>> 0; };
const visHex = () => ((visR() * 4294967296) >>> 0).toString(16).padStart(8, '0');
export function f12UuidGuard(THREE) {
  if (!F12RNG || !THREE) return;
  for (const C of [THREE.Object3D, THREE.Material, THREE.BufferGeometry, THREE.Texture, THREE.Source, THREE.Skeleton, THREE.InterleavedBuffer, THREE.AnimationClip, THREE.Shape]) {
    const P = C && C.prototype; if (!P || Object.prototype.hasOwnProperty.call(P, 'uuid')) continue;
    Object.defineProperty(P, 'uuid', { configurable: true, get() { return undefined; }, set(v) {
      if (Math.random === simR) { simBack(4); v = visHex() + '-' + visHex() + '-' + visHex() + '-' + visHex(); }
      Object.defineProperty(this, 'uuid', { value: v, writable: true, enumerable: true, configurable: true });
    } });
  }
}
