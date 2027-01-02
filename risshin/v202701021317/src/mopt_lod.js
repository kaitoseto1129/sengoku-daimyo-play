// K737（12/04 iMac 重さ）：骨の入った形の「中と遠の間」の段を、meshoptimizer（MIT・vendor/meshopt_simplifier.js）でその場で一度だけ作る。
//   頂点（位置・骨の重み・絵の座標）はそのまま、面の並びだけを減らした形（属性は元と共有＝記憶は面の並びの分だけ）。
//   骨の主が違う面の頂点は留める（腕と胴の間に伸びる面を作らない）。誤差の上限（m）で止める。作れない形・道具が無い時は元の形を返す。?k737lod=0 で使わない
import { BufferAttribute } from 'three';
import { MeshoptSimplifier as MOPT } from './vendor/meshopt_simplifier.js';
import { MEM_TIGHT } from './settings.js';

const qs = typeof location !== 'undefined' ? location.search : '';
export const MOPT_LOD = { on: false, stat: { n: 0, tri0: 0, tri1: 0, ms: 0, fail: 0 } };
// 12/25 mi-b：一番上の await をやめる（訳は crowd_vat.js の同じ日の行）。用意が出来た時に旗を立て、戦の支度は globalThis.__moptLodReady を待つ
if (!/[?&]k737lod=0(&|$)/.test(qs)) (globalThis.__moptLodReady = Promise.resolve(MOPT.ready).then(() => { MOPT_LOD.on = MOPT.supported !== false; }, () => { MOPT_LOD.on = false; }));
const cache = new WeakMap();

export function moptLite(geo, err = 0.012) {
  if (!MOPT_LOD.on || !geo) return geo;
  let r = cache.get(geo);
  // 12/04 F20：元の形が GPU だけに手放してある時、軽い形を作ると頂点を丸ごと読み戻して GPU を待つ。読み戻しを許すコマ（main.js の may）まで元の形で描いて待つ
  if (r === undefined && typeof window !== 'undefined' && window.__gpuOnly?.may && !window.__gpuOnly.may() && !window.__apx?.moptnow) { for (const k in geo.attributes) if (geo.attributes[k]?._gpuRef) return geo; if (geo.index?._gpuRef) return geo; }
  if (r === undefined) { r = null; try { r = build(geo, err); } catch (e) { MOPT_LOD.stat.fail++; } cache.set(geo, r); }
  return r || geo;
}

// K1377（12/24 関ヶ原の三角・携帯だけ・?try=1 の裏・?k1377b=0 で前）：近い武将・本人・馬・鞍も、画面の一画素に満たない誤差の軽い形で描く。
//   844×390 の画面で一画素は距離の約 0.2%（4m で 8mm・7m で 14mm）。許す誤差はどの段もその半分ほど（下の表）。3m の内は元の形のまま。
//   形そのもの（頂点・絵・骨の重み）は変えず、面の並びだけを減らす。unit：形の座標の一つが何 m か（馬は 0.0076）
//   window.__apx.k1377b0＝測り（道具）：同じ一コマの中で前の形に戻す
// 12/27 軽くする案25（細かい作りは近い数人だけ・docs/specs/gouri_light_1227.md・二の組）：?root1227=1 の時は ?try=1 が無くても同じ仕組みを入れる（新しく作らない）。
//   この案だけ切るのは ?gouri25=0（?k1377b=0 でも切れる）
const GOURI25 = /[?&]root1227=1(&|$)/.test(qs) && !/[?&](gouri25|k1377b)=0(&|$)/.test(qs);
export const K1377B = MEM_TIGHT && (typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1377b') || GOURI25);
export const k1377bOn = () => K1377B && !globalThis.__apx?.k1377b0;
const STEP = [[18, 0.025], [9, 0.012], [5.5, 0.008], [3, 0.004]];
const tiers = new WeakMap();
let lateAt = -1e9;
const onGpu = (geo) => { if (geo.index?._gpuRef) return true; for (const k in geo.attributes) if (geo.attributes[k]?._gpuRef) return true; return false; };
export function moptAt(geo, err, unit = 1, warm = false) {
  if (!MOPT_LOD.on || !geo || !k1377bOn()) return geo;
  let T = tiers.get(geo); if (!T) tiers.set(geo, T = {});
  let r = T[err];
  if (r === undefined) {
    // 遊ぶ間に初めて要る形は、一つずつ間を空けて作る（重ねて一コマを止めない）。GPU だけに手放した形は読み戻しを許すコマまで待つ
    if (!warm) { const t = performance.now(); if (t - lateAt < 400 || onGpu(geo) && globalThis.__gpuOnly?.may && !globalThis.__gpuOnly.may()) return geo; lateAt = t; }
    else if (onGpu(geo)) return geo;
    r = null; try { r = build(geo, err / unit); } catch (e) { MOPT_LOD.stat.fail++; }
    T[err] = r;
  }
  return r || geo;
}
export function moptTier(geo, d2, unit = 1) { for (const [d, e] of STEP) if (d2 >= d * d) return moptAt(geo, e, unit); return geo; }
// 馬のたてがみは首の皮のすぐ上（数 mm）に載る薄い形で、面をまとめると皮の下へ沈んで消える。毛の頂点と、毛から 5cm の内の皮の頂点を留める。
//   hair＝別の皮で描く毛の形（細かい段）。無い時は、体と毛をまとめた形の印（hoffm.w＝1 が毛）で見分け、皮から 3cm より離れた尾の毛は留めない
export function moptHairLock(geo, unit, hair = null) {
  if (!K1377B || !MOPT_LOD.on || !geo || geo.userData.moptLock || onGpu(geo) || hair && onGpu(hair)) return;
  const P = geo.attributes.position, H = geo.attributes.hoffm, n = P.count, lock = new Uint8Array(n), A = [], B = [];   // A：毛・B：皮（番号・場所）
  for (let i = 0; i < n; i++) (!hair && H && H.getW(i) > 0.5 ? A : B).push(i, P.getX(i), P.getY(i), P.getZ(i));
  const Q = hair ? hair.attributes.position : null; if (Q) for (let i = 0; i < Q.count; i++) A.push(-1, Q.getX(i), Q.getY(i), Q.getZ(i));
  const near = (0.05 / unit) ** 2, tight = (0.03 / unit) ** 2;
  // K1360（12/26）：総当たり（毛×皮・一度に約 160ms）をやめ、皮の点を 5cm の升に入れて隣の升だけ比べる（印の付く点は同じ）
  const cs = Math.sqrt(near) || 1, G = new Map(), gk = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  for (let j = 0; j < B.length; j += 4) { const k = gk(Math.floor(B[j + 1] / cs), Math.floor(B[j + 2] / cs), Math.floor(B[j + 3] / cs)), q = G.get(k); if (q) q.push(j); else G.set(k, [j]); }
  for (let i = 0; i < A.length; i += 4) { const cx = Math.floor(A[i + 1] / cs), cy = Math.floor(A[i + 2] / cs), cz = Math.floor(A[i + 3] / cs);
   for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const j of G.get(gk(cx + x, cy + y, cz + z)) || []) {
    const d = (A[i + 1] - B[j + 1]) ** 2 + (A[i + 2] - B[j + 2]) ** 2 + (A[i + 3] - B[j + 3]) ** 2;
    if (d < near) { lock[B[j]] = 1; if (d < tight && A[i] >= 0) lock[A[i]] = 1; }
   }
  }
  geo.userData.moptLock = lock;
}
export function moptWarm(geo, errs, unit = 1) { if (K1377B) for (const e of errs) moptAt(geo, e, unit, true); }

function build(src, err) {
  const P = src.attributes.position, N = src.attributes.normal, UV = src.attributes.uv, SI = src.attributes.skinIndex, SW = src.attributes.skinWeight, ix = src.index;
  if (!P || !N || !ix || ix.count < 3000 || src.groups.length > 1 || Object.keys(src.morphAttributes || {}).length) return null;
  const n = P.count, pos = new Float32Array(n * 3), att = new Float32Array(n * 5), bone = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i);
    att[i * 5] = N.getX(i); att[i * 5 + 1] = N.getY(i); att[i * 5 + 2] = N.getZ(i);
    if (UV) { att[i * 5 + 3] = UV.getX(i); att[i * 5 + 4] = UV.getY(i); }
    if (SI && SW) { let b = SI.getX(i), w = SW.getX(i); for (let k = 1; k < 4; k++) { const wk = SW.getComponent(i, k); if (wk > w) { w = wk; b = SI.getComponent(i, k); } } bone[i] = b; }
  }
  const I = Uint32Array.from(ix.array), lock = src.userData.moptLock ? src.userData.moptLock.slice() : new Uint8Array(n);
  if (SI && SW) for (let t = 0; t + 2 < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (bone[a] !== bone[b] || bone[b] !== bone[c]) lock[a] = lock[b] = lock[c] = 1; }
  const t0 = performance.now();
  const simp = (ids) => MOPT.simplifyWithAttributes(ids, pos, 3, att, 5, [0.5, 0.5, 0.5, 0.25, 0.25], lock, 0, err, ['ErrorAbsolute'])[0];
  let J;
  const parts = src.userData.moptParts;
  if (parts) {   // 馬の体と毛：表と裏が同じ頂点の毛の板は、一緒にまとめると打ち消し合って消える。皮と毛の表だけをまとめ、裏は表を返して作る
    const a = simp(I.slice(0, parts[0])), h = simp(I.slice(parts[0], parts[0] + parts[1])); J = new Uint32Array(a.length + h.length * 2); J.set(a); J.set(h, a.length);
    for (let i = 0, o = a.length + h.length; i < h.length; i += 3) { J[o + i] = h[i]; J[o + i + 1] = h[i + 2]; J[o + i + 2] = h[i + 1]; }
  } else J = simp(I);
  MOPT_LOD.stat.ms += performance.now() - t0;
  if (!J || J.length < 3 || J.length > I.length * 0.85) return null;
  const g = new src.constructor();
  for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
  const Arr = n > 65535 ? Uint32Array : Uint16Array;
  g.setIndex(new BufferAttribute(Arr.from(J), 1));
  g.boundingSphere = src.boundingSphere; g.boundingBox = src.boundingBox;
  g.userData = { ...src.userData, moptOf: src.uuid }; delete g.userData.moptLock;
  MOPT_LOD.stat.n++; MOPT_LOD.stat.tri0 += I.length / 3; MOPT_LOD.stat.tri1 += J.length / 3;
  return g;
}
