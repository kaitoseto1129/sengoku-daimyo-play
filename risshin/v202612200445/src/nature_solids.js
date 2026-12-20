// 12/18 kaito「岩とかすり抜けちゃうのよくない」：野の岩と木の幹（world_vegetation.js が置いた物）を、建物と同じ当たりの表（props.js の SOLIDS）へ入れる。
//   押し戻し・回り道・升の表（army.solidCollision）は建物と同じ物を使うので、主人公・兵・馬の全部に効き、毎コマは近い升の物だけを見る。
//   nat: true の印の物は、歩きの当たり・回り道だけに使い、遠景の軍勢の置き場・床の矢印・物陰の案内・槍の傾きでは見ない（前と同じ）。
//   岩は戦ごとの間引き・据え直しの後の本当の形（InstancedMesh の行列）から、地面より 0.45m 以上出ている物だけ（低い石・平たい岩は踏み越える）。
//   木は杉・松・広葉の幹（竹は細い林なので入れない）。?k1218solid=0 で前の通り（岩も木も素通り）
// 読み込みの順を変えない（props.js を読むと VAT の初めの前に触れて落ちた）ので、three のほかは import しない。円の形は props.js の solidCircle と同じ
import * as THREE from 'three';
const circ = (S, x, z, r) => { const o = { k: 'c', nat: true, x, z, r, x0: x - r, x1: x + r, z0: z - r, z1: z + r }; if (S) S.push(o); return o; };
export const K1218SOLID = typeof location === 'undefined' || !/[?&]k1218solid=0\b/.test(location.search);
const K1218SOLID_ON = typeof location !== 'undefined' && /[?&]k1218solid=1\b/.test(location.search);
// 交互の測り（reports/rec/ab1218solid）で中央値が +5% を超えた戦は、既定では入れない（?k1218solid=1 の時だけ）
export const K1218SOLID_OFF = new Set([]);
// 戦の組み立ての終わり（battle.js・升の表を作る前）に一度だけ呼ぶ。足した物は world.natureSolids に覚える
export function addNatureSolids(world, SOLIDS, id = '') {
  if (!K1218SOLID || !world || !SOLIDS || (K1218SOLID_OFF.has(id) && !K1218SOLID_ON)) return 0;
  const out = world.natureSolids = natureCandidates(world, SOLIDS);
  return out.length;
}
// 束（InstancedMesh）の一本ずつの行列を f(M) へ渡す。見切り（world_visibility.js viewCull）に入った束は、画面に見える分だけ詰め直されるので、
//   元の表（cullList の orig.mat）から読む。戦が描かない事にした株（pts を 1e7 へ）は渡さない
function eachInstance(world, m, f, M, I) {
  const C = world._natCull?.get(m);
  if (C) {
    const o = C.orig.find((q) => q.m === m), A = o.mat, P = C.pts;
    for (let i = 0; i < C.N; i++) {
      if (!(Math.abs(P[i * 3]) < 1e6)) continue;
      I.fromArray(A, i * 16); M.multiplyMatrices(m.matrixWorld, I); f(M);
    }
    return;
  }
  for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, I); M.multiplyMatrices(m.matrixWorld, I); f(M); }
}
// 当たりにする岩と幹の円を作る（SOLIDS を渡せばそこへも足す。確かめの道具は渡さずに同じ物を数える）
export function natureCandidates(world, SOLIDS = null) {
  const out = [], sc = world.scene, M = new THREE.Matrix4(), I = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), seen = new Set();
  const cull = world._natCull = new Map();
  for (const C of world.cullList || []) for (const o of C.orig || []) if (o.m && o.mat && C.pts) cull.set(o.m, C);
  if (!sc) return out;
  sc.updateMatrixWorld();
  // 岩：rock_shape.js の形（userData.rock）で描いた置いたままの岩の全部（野の岩・戦ごとに置いた岩）。一つずつの Mesh は投げ落とす石・転がす岩なので入れない
  sc.traverse((m) => {
    const g = m.geometry;
    if (!m.isInstancedMesh || !g?.userData?.rock) return;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox, hr = Math.max(bb.max.x, -bb.min.x, bb.max.z, -bb.min.z);
    eachInstance(world, m, (M) => {
      M.decompose(P, Q, S);
      if (S.x < 1e-3 || S.y < 1e-3 || S.z < 1e-3) return;   // 間引いた岩（大きさ 0）
      const e = M.elements, x = P.x, z = P.z;
      // 一番上の高さ：形の箱の八つの角を回した中の最大（傾けた岩も）
      let top = -Infinity;
      for (let k = 0; k < 8; k++) { const cx = k & 1 ? bb.max.x : bb.min.x, cy = k & 2 ? bb.max.y : bb.min.y, cz = k & 4 ? bb.max.z : bb.min.z; top = Math.max(top, e[1] * cx + e[5] * cy + e[9] * cz + e[13]); }
      const up = top - world.heightAt(x, z), r = Math.min(S.x, S.z) * hr * 0.75;
      const key = Math.round(x * 4) + ',' + Math.round(z * 4);   // 近景と遠景の二重の束は一つに
      if (up >= 0.45 && r >= 0.3 && !seen.has(key)) { seen.add(key); const o = circ(SOLIDS, x, z, r); o.m = m; out.push(o); }
    }, M, I);
  });
  // 木：world_vegetation.js の幹の束（userData.trunk）から（戦ごとに消した・描かない事にした木は入れない）
  sc.traverse((m) => {
    if (!m.isInstancedMesh || !m.userData?.trunk) return;
    eachInstance(world, m, (M) => {
      M.decompose(P, Q, S);
      if (S.x < 1e-3 || S.y < 1e-3 || S.z < 1e-3) return;   // 消した木（大きさ 0）
      const o = circ(SOLIDS, P.x, P.z, Math.min(0.4, 0.22 * Math.min(S.x, S.z))); o.tree = true; o.m = m; out.push(o);
    }, M, I);
  });
  world._natCull = null;
  if (!SOLIDS) for (const o of out) if (!drawn(world, o.m)) o.r = -9;
  return out;
}
// 描かれない束（layers が空で、まとめ描き k809c の中にも無い）の岩と幹は当たりにしない（見えない壁を作らない）
function drawn(world, m) {
  if (!m || m.layers.mask !== 0) return true;
  for (const B of world.k809c?.list || []) if (!B.dead && B.mem.some((s) => s.m === m)) return true;
  return false;
}
// 二秒ごと（battle.js）：描かない事にされた束（戦の途中で隠す・まとめ描きへ移す）の当たりを外し、また描かれれば戻す。千本ほどを数えるだけ
const _seen = new Map();
export function natureRecheck(world) {
  _seen.clear();
  for (const o of world?.natureSolids || []) {
    if (o.cut) continue;
    if (o.r0 === undefined) o.r0 = o.r;
    let d = _seen.get(o.m); if (d === undefined) _seen.set(o.m, d = drawn(world, o.m));
    o.r = d ? o.r0 : -9;
  }
  _seen.clear();
}
// 木を払った所（clearTreesAround）の幹の当たりも消す（組み立ての前に払った木は幹の行列が 0 になるので、足す時に入らない）
export function clearNatureSolids(world, x, z, r) {
  const L = world?.natureSolids;
  if (L) for (const o of L) if (o.tree && Math.hypot(o.x - x, o.z - z) < r) { o.r = -9; o.cut = true; }
}
