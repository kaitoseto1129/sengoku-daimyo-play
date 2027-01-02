// 水を張った田の水面と早苗（12/30 クラウド v1・K1756-125・-127。元は樫井 b_k12_kashii.js の paddyWater）。
//   根：地面の格子は広げた戦で一目 5〜8m あり、14×12m の升と畦を拾えない（八尾は田に入った足元の 42% に水の絵が無く、乾いた土に水の輪が出た）。
//   戦の def.paddy の升をそのまま読み、水面・畦・早苗をそれぞれ一つの形にまとめる（描く回数は三つ・設営の時だけ作る）。
//   o：{ paddy, x0, x1, z0, z1, cw, cd（升）, grid（水面の刻み）, clip(x)（升の幅を縮める・0 で升いっぱい）, rice(cx, cz, 縮めた升か)（株の列 [横, 縦]・null で苗無し） }
import * as THREE from 'three';
import { dirtTex } from './nature.js';
let tex = null;
function waterTex() {
  if (tex) return tex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  // 空の映る濁り水の明るさ（暗い色では遠くから黒い板に見えた。11/7・11/19）
  g.fillStyle = '#9ca291'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${130 + (i * 37) % 30},${134 + (i * 17) % 22},${116 + (i * 11) % 16},0.22)`; g.beginPath(); g.arc((i * 97) % 256, (i * 61) % 256, 8 + (i * 13) % 22, 0, 7); g.fill(); }
  tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
export function tanboWater(W, o) {
  const pos = [], uv = [], col = [], idx = [], leaves = [], bp = [], bc = [], bu = [], bi = [], G = o.grid || 4;
  for (let z = o.z0; z < o.z1 - 0.01; z += o.cd) for (let x = o.x0; x < o.x1 - 0.01; x += o.cw) {
    const w = o.clip?.(x) || 0, cx = x + (w || o.cw) / 2, cz = z + o.cd / 2;
    if (o.paddy(cx, cz) < 0.8) continue;
    const a0 = x + 1.1, a1 = w ? x + w : x + o.cw - 1.1, b0 = z + 1.1, b1 = z + o.cd - 1.1;
    // 水面は小さく区切って地表に沿わせる。縁の一間は畦の泥の色へ寄せる（一直線に切れた板に見せない）
    const n = pos.length / 3;
    for (let iz = 0; iz <= G; iz++) for (let ix = 0; ix <= G; ix++) {
      const px = a0 + (a1 - a0) * ix / G, pz = b0 + (b1 - b0) * iz / G, e = Math.min(1, Math.min(px - a0, a1 - px, pz - b0, b1 - pz) / 1.4);
      pos.push(px, W.heightAt(px, pz) + 0.06, pz); uv.push(px / 7.2, pz / 7.2); col.push(1.18 - 0.18 * e, 1.06 - 0.06 * e, 0.84 + 0.16 * e);
      if (ix < G && iz < G) { const k = n + iz * (G + 1) + ix; idx.push(k, k + G + 1, k + 1, k + 1, k + G + 1, k + G + 2); }
    }
    // 畦：升の縁をぐるりと囲む細い土の盛り（高さ約 14cm・裾で地面に消える）。水と地面を一直線に切らない
    const SG = G > 3 ? 5 : 3, n0 = bp.length / 3, N = SG * 4;
    for (let k = 0; k < N; k++) {
      const side = (k / SG) | 0, t = (k % SG) / SG, wob = Math.sin((x + k * 5.3) * 1.7 + z * 2.3) * 0.16;
      for (const [d, up, c] of [[-0.25 + wob, 0.05, 0.6], [0.15 + wob * 0.8, 0.14, 1], [0.62 + wob, 0, 0.94]]) {
        const p0 = a0 - d, p1 = a1 + d, q0 = b0 - d, q1 = b1 + d;
        const px = side === 0 ? p0 + (p1 - p0) * t : side === 1 ? p1 : side === 2 ? p1 - (p1 - p0) * t : p0, pz = side === 0 ? q0 : side === 1 ? q0 + (q1 - q0) * t : side === 2 ? q1 : q1 - (q1 - q0) * t;
        const g = c * (0.92 + 0.08 * Math.sin(px * 1.9 + pz * 2.7)), k2 = 0.5 + 0.5 * Math.sin(px * 0.53 + pz * 0.71);   // k2：草の付いた所
        bp.push(px, W.heightAt(px, pz) + up, pz); bu.push(px / 2.6, pz / 2.6); bc.push((0.95 - 0.25 * k2) * g, 0.93 * g, (0.78 - 0.3 * k2) * g);
      }
      for (let r = 0; r < 2; r++) { const a = n0 + k * 3 + r, b = n0 + ((k + 1) % N) * 3 + r; bi.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const R = o.rice(cx, cz, !!w); if (!R) continue;
    // 一株は交差した二枚の細い葉（底辺 6cm・高さ 26〜36cm）。手植えの列を残し、株ごとに少しずらす
    for (let iz = 0; iz < R[1]; iz++) for (let ix = 0; ix < R[0]; ix++) {
      const seed = Math.sin(x * 12.9898 + z * 78.233 + ix * 39.346 + iz * 11.135) * 43758.5453, jit = seed - Math.floor(seed);
      const px = a0 + (ix + 0.5 + (jit - 0.5) * 0.4) * (a1 - a0) / R[0], pz = b0 + (iz + 0.5 + Math.sin(seed) * 0.2) * (b1 - b0) / R[1];
      const y = W.heightAt(px, pz) + 0.065, h = 0.26 + jit * 0.1, an = jit * Math.PI, dx = Math.cos(an) * 0.03, dz = Math.sin(an) * 0.03;
      leaves.push(px - dx, y, pz - dz, px + dx * 0.44, y + h, pz + dz * 0.44, px + dx, y, pz + dz, px + dz, y, pz - dx, px - dz * 0.44, y + h, pz + dx * 0.44, px - dz, y, pz + dx);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  // 地面と同じ光の受け方（MeshStandard は空の映りの元が無い戦で黒い板に見えた。11/19）。波・空の映り・雨の輪は共通の上塗り（water_body.js の waterSurfaceReady）
  const m = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ map: waterTex(), color: 0xf2f2e6, vertexColors: true, specular: 0x30342e, shininess: 24 }));
  m.receiveShadow = true; m.userData.noMerge = true; m.userData.waterSurfaceReady = true;
  const field = new THREE.Group(); field.name = 'v1Tanbo'; field.add(m);
  if (bi.length) {
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); bg.computeVertexNormals();
    const b = new THREE.Mesh(bg, new THREE.MeshLambertMaterial({ map: dirtTex(), vertexColors: true, side: THREE.DoubleSide })); b.receiveShadow = true; b.userData.noMerge = true; field.add(b);
  }
  if (leaves.length) {
    // 上向きの法線＝地面と同じ明るさ（横向きだと黒い三角になる）。表だけの材質にして面の並びを表裏の二つ持つ
    const sg = new THREE.BufferGeometry(), nv = leaves.length / 3, up = new Float32Array(leaves.length), ix = new Uint32Array(nv * 2);
    for (let i = 1; i < up.length; i += 3) up[i] = 1;
    for (let i = 0; i < nv; i += 3) { ix[i] = i; ix[i + 1] = i + 1; ix[i + 2] = i + 2; ix[nv + i] = i; ix[nv + i + 1] = i + 2; ix[nv + i + 2] = i + 1; }
    sg.setAttribute('position', new THREE.Float32BufferAttribute(leaves, 3)); sg.setAttribute('normal', new THREE.BufferAttribute(up, 3)); sg.setIndex(new THREE.BufferAttribute(ix, 1));
    const p = new THREE.Mesh(sg, new THREE.MeshLambertMaterial({ color: 0x86a04c })); p.userData.noMerge = true; field.add(p);
  }
  return field;
}
