// 12/14 kaito「自分が持つ刀を、本物の 3D に」：本人の打刀（units_model.js の本物の形＝Bermu「Katana Japanese sword」CC BY 4.0）に、
//   本物の刀の写真の絵を貼る。刃（刃文・鎬・地鉄）はメトロポリタン美術館の打刀の刃（2007.478.2・寛永・CC0）を反りに沿って真っ直ぐに起こした帯、
//   柄巻（黒の柄糸と白い鮫皮・目貫）は同館の打刀拵（36.25.1569 系の 24617・CC0）の柄。出所は docs/CREDITS.md。
//   形は今のまま（三角を増やさない）。頂点ごとに絵の座標を付け、本人の刀だけ一枚の絵の材質で描く（兵の刀は今のまま）。?k1214kt=0 で前
import * as THREE from 'three';
import { loadWeapons, makeWeapon } from './units_model.js';
import { compressedTex } from './bin_assets.js';
const ON = typeof location === 'undefined' || !/[?&]k1214kt=0(&|$)/.test(location.search);
let GEO = null, MAT = null, LOADING = null;
// 12/19 クラウド F11（司令塔の許し・K727 実機の記憶）：ほかの具足（kacchu4.js・busho3d.js）と同じく、ASTC の絵（src/bin/tex/<名>.astc.bin）があれば先に読む。
//   無い時・ASTC の読めない機械は今まで通り jpg を解く＝.astc.bin を置くまで見た目は同じ。携帯では刀の絵 2048×512 の生（約 5.3MB）が約 1MB に
async function tex(name, srgb) {
  const c = await compressedTex(name, { srgb, anisotropy: 8 }).catch(() => null);
  if (c) return c;
  const r = await fetch(new URL('./bin/tex/' + name + '.jpg.bin', import.meta.url));
  if (!r.ok) throw new Error('絵が無い ' + name);
  const bmp = await createImageBitmap(new Blob([await r.arrayBuffer()], { type: 'image/jpeg' }));
  const t = new THREE.Texture(bmp); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
// 絵の並び（2048×512）：0〜160 行＝刃（左が切先・下が刃先）、176〜336 行＝柄（左が柄頭）、352〜448 行＝鍔の鉄（左半分）
function uvGeo(src) {
  const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal']) g.setAttribute(k, src.attributes[k].clone());
  g.setIndex(src.index.clone());
  const P = g.attributes.position, n = P.count, uv = new Float32Array(n * 2);
  // 刃の幅（棟〜刃先）を長さの区切りごとに測る
  const BZ = 40, z0 = 0.062, z1 = 0.803, lo = new Float32Array(BZ).fill(1e9), hi = new Float32Array(BZ).fill(-1e9);
  const bin = (z) => Math.max(0, Math.min(BZ - 1, Math.floor((z - z0) / (z1 - z0) * BZ)));
  const isBlade = (i) => P.getZ(i) > z0 && Math.abs(P.getX(i)) < 0.014;
  for (let i = 0; i < n; i++) if (isBlade(i)) { const b = bin(P.getZ(i)), y = P.getY(i); lo[b] = Math.min(lo[b], y); hi[b] = Math.max(hi[b], y); }
  for (let b = 1; b < BZ; b++) if (lo[b] > hi[b]) { lo[b] = lo[b - 1]; hi[b] = hi[b - 1]; }
  // 柄の軸（区切りごとの真ん中）
  const tz0 = -0.236, tz1 = -0.004, TC = 24, cx = new Float32Array(TC), cy = new Float32Array(TC), cn = new Float32Array(TC);
  const tb = (z) => Math.max(0, Math.min(TC - 1, Math.floor((z - tz0) / (tz1 - tz0) * TC)));
  const isTsuka = (i) => P.getZ(i) < tz1;
  for (let i = 0; i < n; i++) if (isTsuka(i)) { const b = tb(P.getZ(i)); cx[b] += P.getX(i); cy[b] += P.getY(i); cn[b]++; }
  for (let b = 0; b < TC; b++) if (cn[b]) { cx[b] /= cn[b]; cy[b] /= cn[b]; }
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    let u, v;
    if (isBlade(i)) { const b = bin(z), w = Math.max(1e-4, hi[b] - lo[b]); u = (z1 - z) / (z1 - z0); v = (2 + 156 * Math.min(1, Math.max(0, (hi[b] - y) / w))) / 512; }
    else if (isTsuka(i)) { const b = tb(z); u = (z - tz0) / (tz1 - tz0); v = (178 + 156 * (0.5 - 0.5 * Math.cos(Math.atan2(x - cx[b], y - cy[b])))) / 512; }
    else { u = 0.25; v = 400 / 512; }
    uv[i * 2] = Math.min(0.999, Math.max(0.001, u)); uv[i * 2 + 1] = v;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
export function katanaReal(mesh) {
  if (!ON || !mesh) return;
  const apply = () => { if (!GEO || !MAT) return; mesh.geometry = GEO; mesh.material = MAT; mesh.userData.lod = null; mesh.onBeforeRender = () => {}; };
  if (GEO) return apply();
  // 12/15 kaito「馬上の刀がリアルの方じゃない」：本物の形（asset_weapons）が読めていない内に刀を作ると、刀は自前の形（灰の板・金の円盤の鍔・青い筒の柄）のままで、
  //   その形に絵を貼ろうとしていた。本物の形を読み終えてから、本物の形（寄りの形）で絵の座標を作る。読めない時も自前の形には貼らない
  LOADING ||= Promise.all([tex('k1214_katana_col', true), tex('k1214_katana_orm', false), loadWeapons()]).then(([col, orm, ok]) => {
    const real = makeWeapon('sword'), src = real.userData.lod?.[0] || null;
    if (!ok || !src) throw new Error('本物の刀の形が無い');
    GEO = uvGeo(src);
    MAT = new THREE.MeshStandardMaterial({ map: col, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, envMapIntensity: 0.9 });
    MAT.name = 'k1214_katana';
  }).catch(() => null);
  LOADING.then(apply);
}
