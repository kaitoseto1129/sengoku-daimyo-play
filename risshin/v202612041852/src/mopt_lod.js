// K737（12/04 iMac 重さ）：骨の入った形の「中と遠の間」の段を、meshoptimizer（MIT・vendor/meshopt_simplifier.js）でその場で一度だけ作る。
//   頂点（位置・骨の重み・絵の座標）はそのまま、面の並びだけを減らした形（属性は元と共有＝記憶は面の並びの分だけ）。
//   骨の主が違う面の頂点は留める（腕と胴の間に伸びる面を作らない）。誤差の上限（m）で止める。作れない形・道具が無い時は元の形を返す。?k737lod=0 で使わない
import { BufferAttribute } from 'three';
import { MeshoptSimplifier as MOPT } from './vendor/meshopt_simplifier.js';

const qs = typeof location !== 'undefined' ? location.search : '';
let ok = false;
if (!/[?&]k737lod=0(&|$)/.test(qs)) { try { await MOPT.ready; ok = MOPT.supported !== false; } catch (e) { ok = false; } }
export const MOPT_LOD = { on: ok, stat: { n: 0, tri0: 0, tri1: 0, ms: 0, fail: 0 } };
const cache = new WeakMap();

export function moptLite(geo, err = 0.012) {
  if (!MOPT_LOD.on || !geo) return geo;
  let r = cache.get(geo);
  // 12/04 F20：元の形が GPU だけに手放してある時、軽い形を作ると頂点を丸ごと読み戻して GPU を待つ。読み戻しを許すコマ（main.js の may）まで元の形で描いて待つ
  if (r === undefined && typeof window !== 'undefined' && window.__gpuOnly?.may && !window.__gpuOnly.may() && !window.__apx?.moptnow) { for (const k in geo.attributes) if (geo.attributes[k]?._gpuRef) return geo; if (geo.index?._gpuRef) return geo; }
  if (r === undefined) { r = null; try { r = build(geo, err); } catch (e) { MOPT_LOD.stat.fail++; } cache.set(geo, r); }
  return r || geo;
}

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
  const I = Uint32Array.from(ix.array), lock = new Uint8Array(n);
  if (SI && SW) for (let t = 0; t + 2 < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]; if (bone[a] !== bone[b] || bone[b] !== bone[c]) lock[a] = lock[b] = lock[c] = 1; }
  const t0 = performance.now();
  const [J] = MOPT.simplifyWithAttributes(I, pos, 3, att, 5, [0.5, 0.5, 0.5, 0.25, 0.25], lock, 0, err, ['ErrorAbsolute']);
  MOPT_LOD.stat.ms += performance.now() - t0;
  if (!J || J.length < 3 || J.length > I.length * 0.85) return null;
  const g = new src.constructor();
  for (const k in src.attributes) g.setAttribute(k, src.attributes[k]);
  const Arr = n > 65535 ? Uint32Array : Uint16Array;
  g.setIndex(new BufferAttribute(Arr.from(J), 1));
  g.boundingSphere = src.boundingSphere; g.boundingBox = src.boundingBox;
  g.userData = { ...src.userData, moptOf: src.uuid };
  MOPT_LOD.stat.n++; MOPT_LOD.stat.tri0 += I.length / 3; MOPT_LOD.stat.tri1 += J.length / 3;
  return g;
}
