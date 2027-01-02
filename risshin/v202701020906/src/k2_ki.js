// 01/01 kaito2 T5（JP106 上位5 木と下草・紙 docs/specs/k2_ki_0102.md）：全戦の木を、外の木の形（ez-tree・MIT）の骨組みから作った数種へ。既定は切・?k2ki=1 で入。
//   形＝src/bin/k2_ki.bin（tools/k2_ki.mjs）・近くの葉の絵＝assets/tex/k2_leaf_*.webp（tools/k2_ki_leaf.py）・遠くの一枚絵＝assets/tex/k2_far_*.webp（tools/k2_ki_bake.mjs。同じ木を焼いた物）。
//   置き場・本数・乱数・当たりの並びは前と同じ。幹は近く（TREE_DETAIL_R まで）だけ描き、遠くは幹も一枚絵に入っている。
//   戦ごとに自分で組んでいた幹と円すいの木は、k2Plant（足もとと丈の表）か k2Swap（前の幹の束から足もとと丈を読む）で同じ木を呼ぶ。
import * as THREE from 'three';
import { assetBytes } from './bin_assets.js';
import { leafSwap } from './nature.js';

const QS = globalThis.location?.search || '';
export const K2KI = /[?&]k2ki=1(&|$)/.test(QS) || !!globalThis.__apx?.k2ki;
let GEO = null; const TEX = {};
// 遠くの一枚絵の半幅と丈（m。k2_ki_bake.mjs の出した数）
const FAR = { sugi: [2.77, 15.25], matsu: [5.07, 10.14], broad: [4.52, 8.52], bare: [2.78, 8.28], take: [3.19, 13.04] };
const KINDS = { sugi: ['sugi_a', 'sugi_b', 'sugi_c'], matsu: ['matsu_a', 'matsu_b', 'matsu_c'], broad: ['broad_a', 'broad_b', 'broad_c'], bare: ['bare_a', 'bare_b', 'bare_c'], take: ['take_a', 'take_b'] };
if (K2KI) {
  const pic = (n) => new THREE.TextureLoader().loadAsync(new URL(`../assets/tex/${n}.webp`, import.meta.url).href).then((t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX[n] = t; });
  const names = ['k2_leaf_sugi', 'k2_leaf_matsu', 'k2_leaf_broad', 'k2_leaf_take', 'k2_far_sugi', 'k2_far_matsu', 'k2_far_broad', 'k2_far_bare', 'k2_far_take', 'k2_far_all'];
  Promise.all([assetBytes('k2_ki'), ...names.map(pic)]).then(([u8]) => {
    const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), td = new TextDecoder(), out = {};
    if (td.decode(u8.subarray(0, 4)) !== 'K169') return;
    let o = 8;
    for (let n = dv.getUint32(4, true); n > 0; n--) {
      const ln = dv.getUint32(o, true); o += 4; const name = td.decode(u8.subarray(o, o + ln)); o += (ln + 3) & ~3;
      const nv = dv.getUint32(o, true), ni = dv.getUint32(o + 4, true); o += 8;
      const f = (k) => { const a = new Float32Array(u8.buffer.slice(u8.byteOffset + o, u8.byteOffset + o + k * 4)); o += k * 4; return a; };
      out[name] = { pos: f(nv * 3), nrm: f(nv * 3), uv: f(nv * 2), col: f(nv * 3), idx: new Uint16Array(u8.buffer.slice(u8.byteOffset + o, u8.byteOffset + o + ni * 2)) }; o += (ni * 2 + 3) & ~3;
    }
    for (const [k, n] of [['treeCedar', 'sugi'], ['treePine', 'matsu'], ['treeBroad', 'broad'], ['treeBamboo', 'take'], ['treeBare', 'bare']]) leafSwap.set(k, TEX['k2_far_' + n]);
    leafSwap.set('treeAll', TEX.k2_far_all);   // 四種を横一列に並べた一枚（材質が一つになり、遠くの木が一回で描ける）
    GEO = out;
  }).catch((e) => console.warn('k2_ki：読めないので前の木のまま', e));   // 読めない時は前の形
}
export const k2Ready = () => !!GEO;
export function k2Geo(name) {
  const d = GEO && GEO[name];
  if (!d) return null;
  const g = new THREE.BufferGeometry();
  for (const [k, a, s] of [['position', d.pos, 3], ['normal', d.nrm, 3], ['uv', d.uv, 2], ['color', d.col, 3]]) g.setAttribute(k, new THREE.BufferAttribute(a, s));
  g.setIndex(new THREE.BufferAttribute(d.idx, 1));
  return g;
}
// 一本ぶんの部品：幹・葉・遠くの板の大きさ・幹の当たりの箱
export function k2Variant(kind, v) {
  if (!GEO) return null;
  const L = KINDS[kind], n = L[v % L.length], bark = k2Geo(n + '.bark'), leaves = k2Geo(n + '.leaves');
  const top = (() => { let y = 0; for (const q of [bark, leaves]) if (q) { q.computeBoundingBox(); y = Math.max(y, q.boundingBox.max.y); } return y * 1.01; })(), F = FAR[kind], wood = [];
  const w = GEO[n + '.wood']?.pos;
  if (w) for (let i = 0; i < w.length; i += 6) wood.push(new THREE.Box3(new THREE.Vector3(w[i], w[i + 1], w[i + 2]), new THREE.Vector3(w[i + 3], w[i + 4], w[i + 5])));
  return { name: n, bark, leaves, wood, top, width: F[0] * 2 * (top / F[1]) };
}
export const K2_CELL = { sugi: 0, matsu: 1, broad: 2, take: 3 };   // k2_far_all.webp の何番目か
export const k2FarSize = (kind) => ({ width: FAR[kind][0] * 2, top: FAR[kind][1] });
export const K2_NEAR = { cedar: 'k2_leaf_sugi', needle: 'k2_leaf_matsu', broad: 'k2_leaf_broad', bamboo: 'k2_leaf_take' };
export const k2Leaf = (kind) => TEX[K2_NEAR[kind]];
// 近くの葉の板：真横から見た板は細い棒に見えるので薄く抜く（v2LeafAfter と同じ手。絵は枝房ごとの一枚なので丸くは抜かない）
export function k2LeafAfter(after) {
  return (sh) => { after(sh);
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `if (vMapUv.x >= 0.0) { vec3 k2f = cross(dFdx(vViewPosition), dFdy(vViewPosition)); diffuseColor.a *= smoothstep(0.1, 0.36, abs(dot(normalize(k2f), normalize(vViewPosition)))); }
    #include <alphatest_fragment>`); };
}

// ---- 戦ごとの木 ----
// reach：前の木が地の果てまで見えていた所は、その距離（m）まで送る
// spots：[x, y（足もと）, z, h（丈）, 向き?, 幅の倍?]。戦場の木と同じ形・材質・遠くの絵で立てる。戻り＝束の並び（無ければ null＝呼ぶ側は前の木のまま）
export function k2Plant(W, kind, spots, reach = 0) {
  const kit = K2KI && GEO && spots.length ? W.k2Kit?.(kind) : null;
  if (!kit) return null;
  const V = Math.min(2, Math.ceil(spots.length / 6)), out = [], D = new THREE.Object3D();
  for (let v = 0; v < V; v++) {
    const mine = spots.filter((_, i) => i % V === v), g = k2Variant(kind, v + (W.def?.seed || 11));   // 戦場の林と同じ二種
    const set = W.k2Meshes(kind, g, mine.length);
    mine.forEach(([x, y, z, h, ry = (x * 1.7 + z * 2.3) % 6.28, wide = 1], i) => { const s = h / g.top, w = Math.pow(s, 0.8) * wide; D.position.set(x, y - 0.1, z); D.rotation.set(0, ry, 0); D.scale.set(w, s, w); D.updateMatrix(); for (const m of set.near) m.setMatrixAt(i, D.matrix); if (set.leaves) set.leaves.setColorAt(i, kit.tint()); });
    W.k2Show(set, reach); out.push(...set.near);
  }
  return out;
}
export const k2Can = (W) => !!(K2KI && GEO && W.k2Kit);   // この戦場で本物の木を呼べるか（木の所を組んだ後）
// 前の幹の束（InstancedMesh）と冠の束から足もとと丈を読み、同じ所へ戦場の木を立てて前の束を隠す
export function k2Swap(W, kind, trunks, crowns, reach = 0) {
  const n = trunks.count;
  if (!K2KI || !GEO || !n) return null;
  const M = new THREE.Matrix4(), B = new THREE.Box3(), T = new THREE.Box3(), spots = [];
  const box = (m, i) => { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); m.getMatrixAt(i, M); return B.copy(m.geometry.boundingBox).applyMatrix4(M); };
  for (let i = 0; i < n; i++) { T.copy(box(trunks, i)); const x = (T.min.x + T.max.x) / 2, z = (T.min.z + T.max.z) / 2, y = T.min.y; let top = T.max.y; for (const c of crowns) if (i < c.count) top = Math.max(top, box(c, i).max.y); const gy = Math.max(y, W.heightAt(x, z)); if (top - gy > 1) spots.push([x, gy, z, top - gy]); }
  const r = k2Plant(W, kind, spots, reach);
  if (r) for (const m of [trunks, ...crowns]) m.visible = false;
  return r;
}
// 一本ずつ呼ばれる庭の木：同じ設営の区切りの分をまとめて一度に立てる（一本ずつ束を作ると描く回数が増える）
export function k2Later(W, kind, spot) {
  const Q = W._k2later || (W._k2later = {});
  if (!Q[kind]) { Q[kind] = []; setTimeout(() => { const l = Q[kind]; Q[kind] = null; k2Plant(W, kind, l); }, 0); }
  Q[kind].push(spot);
}
