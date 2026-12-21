// 景色の束（InstancedMesh）を地面の升目ごとの小さい束に分ける（12/04 クラウド F22・K736 天目山の重さ）。
// 一つの束は、どれか一本でも画面に入ると全部の本数が描かれる（iPhone では霧で約百 m より先は見えないのに、二百 m 先の山の杉まで毎コマ描いていた）。
// 升目に分けた束は scenery_cull.js（霧の先の動かない物は描かない・iPhone だけ）が升目ごとに切る（userData.scCell の印・遠さは霧の倍 scMul）。
// 形・材質は元の束の物を使い回す（置き場所・色・影は一つも変えない）。設営の時に一度だけ呼ぶ。
// iPhone・iPad の作り（MEM_TIGHT）でだけ分ける。パソコンは霧が遠く切れないので、今まで通り一つの束（描く回数を増やさない）。
import * as THREE from 'three';
import { MEM_TIGHT } from './settings.js';

export function splitCells(mesh, cell = 56, min = 4) {
  const n = mesh.count, M = mesh.instanceMatrix.array, bins = new Map();
  if (!MEM_TIGHT || !(n > min * 2) || (typeof window !== 'undefined' && window.__apx?.oldcells)) return [mesh];   // 測り用：__apx.oldcells で前の通り（一つの束）
  for (let i = 0; i < n; i++) {
    const k = Math.floor(M[i * 16 + 12] / cell) + ',' + Math.floor(M[i * 16 + 14] / cell);
    let b = bins.get(k); if (!b) bins.set(k, b = []); b.push(i);
  }
  if (bins.size < 2) return [mesh];
  const C = mesh.instanceColor?.array, out = [];
  for (const b of bins.values()) {
    const m = new THREE.InstancedMesh(mesh.geometry, mesh.material, b.length);
    for (let j = 0; j < b.length; j++) m.instanceMatrix.array.set(M.subarray(b[j] * 16, b[j] * 16 + 16), j * 16);
    if (C) { m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(b.length * 3), 3); for (let j = 0; j < b.length; j++) m.instanceColor.array.set(C.subarray(b[j] * 3, b[j] * 3 + 3), j * 3); }
    m.name = mesh.name; m.userData = { ...mesh.userData, scCell: true, scMul: 2 }; m.castShadow = mesh.castShadow; m.receiveShadow = mesh.receiveShadow;
    m.renderOrder = mesh.renderOrder; m.layers.mask = mesh.layers.mask;
    if (mesh.customDepthMaterial) m.customDepthMaterial = mesh.customDepthMaterial;
    m.computeBoundingSphere(); m.computeBoundingBox();
    out.push(m);
  }
  mesh.dispose();
  return out;
}
