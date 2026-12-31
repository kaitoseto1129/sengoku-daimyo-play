// 12/29 kaito2 T2（記憶・既定で入・?t2ama=0 で前）：束（BatchedMesh）の CPU の写しのうち、まだ形の入っていない余りを持たない（docs/specs/t2ama_1229.md）。
//   束は後から来る形のために初めから大きく取り、CPU に残す印（keepCpu）の付いた写しは余りまで丸ごと残っていた（300 秒で本能寺 8.8MB・有岡 8.1MB）。
//   GPU の入れ物は元の大きさのまま。十秒書き足しの無い束の写しを、入っている所＋一割に縮め、次に形を足す時に要る分だけ伸ばす（GPU からは読まない）。
//   three は写しの byteLength が初めと同じかを見るので、縮めた写しにも元の大きさを名乗らせる。片付け・描く力を失った時は元の大きさへ戻す。
import { MEM_TIGHT } from './settings.js';
export const T2AMA = MEM_TIGHT && !(typeof location !== 'undefined' && /[?&]t2ama=0(&|$)/.test(location.search));
export const T2AMA_STAT = { trim: 0, mb: 0, grow: 0, growMax: 0, back: 0, err: 0 };
const BMS = new Map();   // 弱い札 → 最後に足した時刻は bm._t2at
const own = (a) => { const d = a && Object.getOwnPropertyDescriptor(a, 'array'); return d && d.value; };   // 手放した写しの口（GPU からの読み戻し）は踏まない
const put = (a, v) => Object.defineProperty(a, 'array', { value: v, writable: true, configurable: true, enumerable: true });
// 写し v の先頭 n 個だけの写し（名乗る大きさは full 個分のまま）
function sized(v, n, full) {
  const o = new v.constructor(n), m = Math.min(n, v.length); o.set(m === v.length ? v : v.subarray(0, m));
  if (n < full) Object.defineProperty(o, 'byteLength', { value: full * v.BYTES_PER_ELEMENT });
  return o;
}
const attrsOf = (bm) => { const g = bm.geometry, L = []; if (!g) return L; for (const k in g.attributes) L.push([g.attributes[k], 0]); if (g.index) L.push([g.index, 1]); return L; };
function endOf(bm) { const R = bm._reservedRanges, r = R && R[R.length - 1]; return r ? [r.vertexStart + r.vertexCount, r.indexStart >= 0 ? r.indexStart + r.indexCount : 0] : [0, 0]; }
// 元の大きさは覚えず、属性の count から毎回求める（K1801 k1801_grow.js が入れ物を広げて count を替えても食い違わない）
const fullOf = (a) => a.count * a.itemSize;
function full(a) { const v = own(a), F = fullOf(a); if (!v || v.length >= F) return; put(a, sized(v, F, F)); T2AMA_STAT.back++; }
function trim(bm) {
  const e = endOf(bm);
  for (const [a, ix] of attrsOf(bm)) {
    const v = own(a); if (!v || !a._up || a._t2gone || !a.keepCpu || a._gpuRef || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) continue;
    const F = fullOf(a), n = Math.min(F, Math.ceil(e[ix] * a.itemSize * 1.1) + 256);
    if ((v.length - n) * v.BYTES_PER_ELEMENT < 16384) continue;
    put(a, sized(v, n, F)); T2AMA_STAT.trim++; T2AMA_STAT.mb = +(T2AMA_STAT.mb + (v.length - n) * v.BYTES_PER_ELEMENT / 1048576).toFixed(2);
  }
}
// 形を足す前：縮めた写しが足りなければ伸ばす
function room(bm, nv, ni) {
  const e = endOf(bm), t0 = performance.now(); let any = false;
  for (const [a, ix] of attrsOf(bm)) {
    if (a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) continue;
    const v = own(a), F = fullOf(a); if (!v || v.length >= F) continue;
    const need = (e[ix] + (ix ? ni : nv)) * a.itemSize; if (need <= v.length) continue;
    put(a, sized(v, Math.min(F, Math.ceil(need * 1.25) + 1024), F)); any = true;
  }
  if (any) { T2AMA_STAT.grow++; const ms = performance.now() - t0; if (ms > T2AMA_STAT.growMax) T2AMA_STAT.growMax = ms; }
}
// main.js が束の手当て（BatchedMesh の差し替え）を済ませた後に一度呼ぶ
export function installT2ama(THREE, canvas) {
  const P = THREE.BatchedMesh && THREE.BatchedMesh.prototype; if (!T2AMA || !P || P.__t2ama) return;
  P.__t2ama = true; if (typeof window !== 'undefined') window.__t2ama = T2AMA_STAT;
  const add = P.addGeometry; let off = false;
  P.addGeometry = function (g, nv = -1, ni = -1) {
    if (this._t2at === undefined) {
      BMS.set(new WeakRef(this), 1); const me = this;
      this.geometry.addEventListener('dispose', () => { for (const [a] of attrsOf(me)) { a._t2gone = 1; if (a.isInterleavedBufferAttribute) continue; const F = fullOf(a), v = own(a); if (v && v.length < F) Object.defineProperty(a, 'array', { configurable: true, enumerable: true, get() { put(a, v); full(a); return own(a); }, set(x) { put(a, x); } }); } });   // 片付けた後にまた使う時だけ元の大きさに。GPU へ送り直すまで（_t2gone。main.js の onUploadCallback が消す）は縮めない＝GPU の入れ物を小さく作らない
    } else { const ix = g.index || (g.getIndex && g.getIndex()); room(this, nv >= 0 ? nv : g.attributes.position.count, ix ? (ni >= 0 ? ni : ix.count) : 0); }
    this._t2at = performance.now();
    return add.call(this, g, nv, ni);
  };
  if (canvas) canvas.addEventListener('webglcontextlost', () => { off = true; for (const w of BMS.keys()) { const bm = w.deref(); if (bm) for (const [a] of attrsOf(bm)) full(a); } });
  let it = null;
  setInterval(() => {
    if (off || document.getElementById('loading')?.hidden === false) return;
    if (!it) it = BMS.keys();
    const now = performance.now();
    for (let k = 0; k < 40; k++) {
      const s = it.next(); if (s.done) { it = null; return; }
      const bm = s.value.deref(); if (!bm || !bm.geometry) { BMS.delete(s.value); continue; }
      if (now - bm._t2at < 10000) continue;
      const n = T2AMA_STAT.trim; try { trim(bm); } catch (e) { T2AMA_STAT.err++; BMS.delete(s.value); }
      if (T2AMA_STAT.trim !== n) return;   // 一度に一つの束だけ
    }
  }, 500);
}
