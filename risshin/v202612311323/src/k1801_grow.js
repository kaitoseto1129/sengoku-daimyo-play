// 12/29 K1801（kaito「コスパの悪い所は削れる」・上位十の 4「兵の束の空き枠」）：束（BatchedMesh）の入れ物を、使う分だけの大きさで始めて、足りなくなったら広げる。
//   前は後から来る形を見込んで始めから大きく取っていた（桶狭間 10 秒で一人描きの入れ物 14 個 16.6MB のうち、詰まっているのは 5.9MB）。GPU と CPU の写しの両方が空のまま乗る。
//   入る形の数・頂点の上限（満ちの判じ・枠の合わせた上限 UB_BUDGET／HB_BUDGET）は前と同じ値のまま＝束に入る兵も描く回数も同じ。広げるのは形を足す時だけで、一コマに一つの入れ物まで。
//   ・CPU の配列を持つ属性：同じ属性の物のまま長い配列に替える（束へ預けた形 _poolRef・_sbLean が属性の物を指しているため、別の物に替えない）
//   ・GPU だけに手放した属性：読み戻さず、新しい属性を初めて送った直後に GPU の中で古い buffer から写す（main.js の _f02pend。写したら古い buffer を返す）
//   量り：window.__k1801.grow（start 始めの MB・cap 前の作りなら取った MB・n 広げた回数）。?k1801d=0 で前
import * as THREE from 'three';
export const GROW = { on: typeof location === 'undefined' || !/[?&]k1801d=0(&|$)/.test(location.search), made: 0, n: 0, gpu: 0, start: 0, cap: 0, ms: 0, peakMs: 0 };
if (typeof window !== 'undefined') (window.__k1801 ||= {}).grow = GROW;
const GI = typeof location === 'undefined' || !/[?&]k1820gi=0(&|$)/.test(location.search);
const mb = (v) => v / 1048576;
const bytesPerV = (g) => { let n = 0; for (const k in g.attributes) { const a = g.attributes[k]; n += a.itemSize * (a._gpuRef ? a._gpuRef.ctor : a.array.constructor).BYTES_PER_ELEMENT; } return n; };
// 始めの大きさ（need：今すぐ要る分・cap：前の作りの大きさ）。四分の一か、今要る分の大きい方
export const startSize = (need, cap) => (GROW.on ? Math.min(cap, Math.max(Math.ceil(need), Math.ceil(cap / 4))) : cap);
// 作った直後に一度：後で 65536 頂点を越えて広がる入れ物は、番号を始めから 32bit で持つ（途中で型を替えない）
export function growInit(bm, capV, capI) {
  if (!GROW.on) return;
  const g = bm.geometry, ix = g.index;
  if (ix && capV > 65536 && ix.array instanceof Uint16Array) ix.array = Uint32Array.from(ix.array);
  GROW.made++; const v = bytesPerV(g), b = ix ? ix.array.BYTES_PER_ELEMENT : 0;
  GROW.start = +(GROW.start + mb(bm._maxVertexCount * v + (ix ? bm._maxIndexCount * b : 0))).toFixed(2); GROW.cap = +(GROW.cap + mb(capV * v + (ix ? capI * b : 0))).toFixed(2);
}
// 広げた後、まだ GPU の中の写しが済んでいない（描かれていない）入れ物：古い場所への上書きは待つ（写しで消える）
export function growPending(bm) { if (!bm._k1801p) return false; for (const k in bm.geometry.attributes) if (bm.geometry.attributes[k]._f02pend) return true; bm._k1801p = false; return false; }
// 頂点 needV・番号 needI が入る大きさまで広げる（capV・capI まで）。広げられたら true
export function growTo(bm, needV, needI, capV, capI) {
  const v0 = bm._maxVertexCount, i0 = bm._maxIndexCount;
  if (needV <= v0 && needI <= i0) return true;
  if (!GROW.on || needV > capV || needI > capI) return false;
  const t0 = performance.now(), g = bm.geometry, ix = g.index;
  const v1 = needV > v0 ? Math.min(capV, Math.max(needV, Math.ceil(v0 * 1.6))) : v0, i1 = needI > i0 ? Math.min(capI, Math.max(needI, Math.ceil(i0 * 1.6 / 3) * 3)) : i0;
  const R = bm._reservedRanges, last = R[R.length - 1], used = last ? last.vertexStart + last.vertexCount : 0;
  const longer = (a, n) => { const o = a.array, w = new o.constructor(n * a.itemSize); w.set(o); a.array = w; a.count = n; a.clearUpdateRanges(); a._upN = 0; a._up = 0; a._t2full = 0; };   // 印（送った数）は始めから：広げた後も今まで通り送った四秒後に手放す。_t2full＝T2 が縮めた写しの元の大きさ（t2_ama.js）は古くなるので忘れさせる（残すと次に縮めた時に GPU の入れ物と大きさが食い違う）
  // 12/29 K1820：番号だけを広げる時（頂点は足りている）も、下の dispose は頂点の buffer まで消す。GPU だけに手放した並び（番号札 batchId など）は中身が無くなり、前に入れた形が皆 0 番の置き場所で描かれていた。
  //   頂点を広げる時と同じ道（新しい属性へ GPU の中で写す）を通す。?k1820gi=0 で前
  if (v1 !== v0 || GI) for (const k of Object.keys(g.attributes)) {
    const a = g.attributes[k], e = a._gpuRef;
    if (!e) { if (v1 !== v0) longer(a, v1); continue; }
    const B = e.ctor.BYTES_PER_ELEMENT, b = new THREE.BufferAttribute(new e.ctor(v1 * a.itemSize), a.itemSize, a.normalized);
    b.setUsage(a.usage); b.gpuOnly = a.gpuOnly;
    if (used) { b._f02pend = [{ buf: e.buf, off: 0, dst: 0, bytes: used * a.itemSize * B, own: true }]; bm._k1801p = true; }
    g.setAttribute(k, b); GROW.gpu++;
  }
  if (ix && i1 !== i0) longer(ix, i1);
  bm._maxVertexCount = v1; bm._maxIndexCount = i1; bm._k365drawn = false;   // まだ描いていない入れ物と同じ（main.js の keepAll が CPU に残し続けない）
  // 今までの GL の入れ物を返す（大きさが違うので作り直す。次に描く時に三が送る）
  const nr = g.userData.noRestore; g.userData.noRestore = true; try { g.dispose(); } finally { g.userData.noRestore = nr; }
  const ms = performance.now() - t0; GROW.n++; GROW.ms = +(GROW.ms + ms).toFixed(1); if (ms > GROW.peakMs) GROW.peakMs = +ms.toFixed(1);
  return true;
}
