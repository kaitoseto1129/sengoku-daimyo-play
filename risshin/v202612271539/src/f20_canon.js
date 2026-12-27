// 12/19 クラウド F20（K365 重さ・d07 三方ヶ原の描く回数）：兵の束（units.js batchWalk の put）は形の物（BufferGeometry）ごとに一つの InstancedMesh を作る。
//   d07 30秒では束 108 本のうち 33 本が「中身の同じ別の形の物」（同じ頂点・同じ並び・同じ材質）で、一人だけの束が 75 本に割れていた。
//   形の中身（属性の名・数の並びの全部・index・drawRange・groups）が同じ物を、初めに見た形の物へそろえて同じ束に入れる（中身が同じ＝描く絵は同じ）。
//   比べは一つの形の物に一度だけ（中身の印を作り、印が同じ物とは数の並びを全部比べてから同じとみなす）。数の並びを手放した形（iPhone の掃除の後）はそろえない。
//   ?f20ub=1 で入（既定は切）
export const F20UB = typeof location !== 'undefined' && /[?&]f20ub=1(&|$)/.test(location.search);
const CANON = new WeakMap();      // 形の物 → そろえ先の形の物
const BYKEY = new Map();          // 中身の印 → [WeakRef(形の物)…]
let canonHits = 0;
const arrs = (g) => {
  const out = [];
  for (const k of Object.keys(g.attributes).sort()) { const a = g.attributes[k]; if (!a || a.isInterleavedBufferAttribute || !a.array || a.array.length < a.count * a.itemSize) return null; out.push([k, a]); }
  return out;
};
function keyOf(g, A) {
  let h = 0x811c9dc5;
  const mix = (v) => { h ^= v; h = Math.imul(h, 16777619) >>> 0; };
  for (const [k, a] of A) {
    for (let i = 0; i < k.length; i++) mix(k.charCodeAt(i));
    mix(a.itemSize); mix(a.count); mix(a.normalized ? 1 : 0);
    const arr = a.array, u = new Uint32Array(arr.buffer, arr.byteOffset, arr.byteLength >> 2);
    for (let i = 0; i < u.length; i++) mix(u[i]);
  }
  const ix = g.index; if (ix) { mix(ix.count); const arr = ix.array; for (let i = 0; i < arr.length; i++) mix(arr[i]); }
  const dr = g.drawRange; mix(dr.start); mix(dr.count === Infinity ? -1 : dr.count);
  for (const gr of g.groups) { mix(gr.start); mix(gr.count); mix(gr.materialIndex | 0); }
  return h + ':' + A.length + ':' + (ix ? ix.count : -1);
}
function same(a, b) {
  const A = arrs(a), B = arrs(b);
  if (!A || !B || A.length !== B.length) return false;
  for (let i = 0; i < A.length; i++) {
    const [ka, x] = A[i], [kb, y] = B[i];
    if (ka !== kb || x.itemSize !== y.itemSize || x.count !== y.count || x.normalized !== y.normalized || x.array.constructor !== y.array.constructor || x.array.length !== y.array.length) return false;
    const p = x.array, q = y.array; for (let j = 0; j < p.length; j++) if (p[j] !== q[j] && !(p[j] !== p[j] && q[j] !== q[j])) return false;
  }
  const ia = a.index, ib = b.index;
  if (!!ia !== !!ib) return false;
  if (ia) { if (ia.count !== ib.count || ia.array.length !== ib.array.length) return false; const p = ia.array, q = ib.array; for (let j = 0; j < p.length; j++) if (p[j] !== q[j]) return false; }
  if (a.drawRange.start !== b.drawRange.start || a.drawRange.count !== b.drawRange.count || a.groups.length !== b.groups.length) return false;
  for (let i = 0; i < a.groups.length; i++) { const s = a.groups[i], t = b.groups[i]; if (s.start !== t.start || s.count !== t.count || (s.materialIndex | 0) !== (t.materialIndex | 0)) return false; }
  return true;
}
// 形の物を、中身の同じ「そろえ先」へ。そろえ先が数の並びを手放していたら、今の形の物を新しいそろえ先にする
export function canonGeo(g) {
  if (!g || !g.isBufferGeometry || g.morphAttributes && Object.keys(g.morphAttributes).length) return g;
  const c = CANON.get(g);
  if (c) { if (c === g || arrs(c)) return c; CANON.delete(g); }
  const A = arrs(g); if (!A) return g;
  const k = keyOf(g, A);
  const L = BYKEY.get(k) || [];
  let pick = null;
  for (let i = L.length - 1; i >= 0; i--) { const o = L[i].deref(); if (!o || !arrs(o)) { L.splice(i, 1); continue; } if (o === g || same(o, g)) { pick = o; break; } }
  if (!pick) { pick = g; L.push(new WeakRef(g)); BYKEY.set(k, L); }
  else if (pick !== g) canonHits++;
  CANON.set(g, pick);
  return pick;
}
export const canonStat = () => ({ hits: canonHits, keys: BYKEY.size });
if (typeof window !== 'undefined') window.__f20canon = canonStat;
