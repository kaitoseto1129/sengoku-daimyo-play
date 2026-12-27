// 12/26 クラウド F72（重さ k06 関ヶ原・作り捨て・?f72bs=1・既定は切・答えは同じ）：遠景の分け（world_lod.js lodSplit・lodCompact）が写しの束ごとに呼ぶ
//   InstancedMesh.computeBoundingSphere は、兵一人ごとに行列を Matrix4 に写し、Sphere と Vector3 の手で囲みを広げる。形の違う物を同じ所で読むため数の箱を作り、
//   k06 30〜120 秒（4 倍落とし）で作り捨ての上位（1.3MB／戦の秒）だった。three r160 と同じ式・同じ順の計算を、数だけで一つの輪に畳む（囲みの値は一ビットも変わらない）。
//   ?f72bschk=1：three の物も求めて中心と半径を比べ、違えば __f72bs.bad を数える（値は three の物を使う）
import * as THREE from 'three';
const Q = typeof location !== 'undefined' ? location.search : '';
export const F72BS = /[?&]f72bs=1(&|$)/.test(Q);
const CHK = /[?&]f72bschk=1(&|$)/.test(Q);
export const F72BS_STAT = { n: 0, chk: 0, bad: 0 };
if (typeof window !== 'undefined') window.__f72bs = F72BS_STAT;
export function f72InstSphere(t) {
  if (!t.isInstancedMesh) { t.computeBoundingSphere(); return; }
  const geometry = t.geometry, count = t.count;
  if (t.boundingSphere === null) t.boundingSphere = new THREE.Sphere();
  if (geometry.boundingSphere === null) geometry.computeBoundingSphere();
  const gs = geometry.boundingSphere, gx = gs.center.x, gy = gs.center.y, gz = gs.center.z, gr = gs.radius, A = t.instanceMatrix.array;
  let cx = 0, cy = 0, cz = 0, r = -1;   // makeEmpty
  for (let i = 0; i < count; i++) {
    const o = i * 16;
    const e0 = A[o], e1 = A[o + 1], e2 = A[o + 2], e3 = A[o + 3], e4 = A[o + 4], e5 = A[o + 5], e6 = A[o + 6], e7 = A[o + 7];
    const e8 = A[o + 8], e9 = A[o + 9], e10 = A[o + 10], e11 = A[o + 11], e12 = A[o + 12], e13 = A[o + 13], e14 = A[o + 14], e15 = A[o + 15];
    // _sphere.copy(geometry.boundingSphere).applyMatrix4(m)（Vector3.applyMatrix4・Matrix4.getMaxScaleOnAxis）
    const w = 1 / (e3 * gx + e7 * gy + e11 * gz + e15);
    const sx = (e0 * gx + e4 * gy + e8 * gz + e12) * w, sy = (e1 * gx + e5 * gy + e9 * gz + e13) * w, sz = (e2 * gx + e6 * gy + e10 * gz + e14) * w;
    const sr = gr * Math.sqrt(Math.max(e0 * e0 + e1 * e1 + e2 * e2, e4 * e4 + e5 * e5 + e6 * e6, e8 * e8 + e9 * e9 + e10 * e10));
    // this.boundingSphere.union(_sphere)
    if (sr < 0) continue;
    if (r < 0) { cx = sx; cy = sy; cz = sz; r = sr; continue; }
    if (sx === cx && sy === cy && sz === cz) { r = Math.max(r, sr); continue; }
    let vx = sx - cx, vy = sy - cy, vz = sz - cz;   // _v2.subVectors(s.center, this.center).setLength(sr)
    const inv = 1 / (Math.sqrt(vx * vx + vy * vy + vz * vz) || 1);
    vx *= inv; vy *= inv; vz *= inv; vx *= sr; vy *= sr; vz *= sr;
    for (let k = 0; k < 2; k++) {   // expandByPoint(s.center + v2)・expandByPoint(s.center − v2)
      const px = k === 0 ? sx + vx : sx - vx, py = k === 0 ? sy + vy : sy - vy, pz = k === 0 ? sz + vz : sz - vz;
      const dx = px - cx, dy = py - cy, dz = pz - cz, lsq = dx * dx + dy * dy + dz * dz;
      if (lsq > r * r) { const len = Math.sqrt(lsq), delta = (len - r) * 0.5, s = delta / len; cx += dx * s; cy += dy * s; cz += dz * s; r += delta; }
    }
  }
  F72BS_STAT.n++;
  if (CHK) {
    F72BS_STAT.chk++; t.computeBoundingSphere(); const S = t.boundingSphere;
    if (!Object.is(S.center.x, cx) || !Object.is(S.center.y, cy) || !Object.is(S.center.z, cz) || !Object.is(S.radius, r)) F72BS_STAT.bad++;
    return;
  }
  t.boundingSphere.center.set(cx, cy, cz); t.boundingSphere.radius = r;
}
