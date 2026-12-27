// 12/15 kaito「城も」：kaito 所蔵の本の頁（竹束・掻楯／楯櫓・櫓のいろいろ・門の寸法）を手本にした、城と砦の小さな部品。
//   出所と寸法は docs/forts_1215.md の「本の頁」。絵そのものはゲームに入れない。
//   形は一度だけ作って使い回す（毎コマ new しない・同じ形の写しは geometry を共有）。楯櫓に当たりは付けない（門の前の道を塞がない）。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hiraTateGeo, paintGeo, WOOD_MAT, solidRect } from './props.js';
import { tabaGeo, tabaMat } from './taketaba.js';

// 門の寸法（本の頁）：入り口の幅は七〜九尺（約 2.1〜2.7m）。大手は九尺、ほかは八尺
export const MON_W = { ote: 2.7, other: 2.4 };

// 楯櫓（掻楯櫓）：門の脇・塀の内に立てる、四本柱の低い台。台の前の縁に板の楯をかき並べ、射手が楯の陰から射る（一遍上人絵伝・後三年合戦絵詞の櫓）
let TATE_YAGURA = null;
function tateYaguraGeo() {
  if (TATE_YAGURA) return TATE_YAGURA;
  const P = [], H = 3.0, W = 1.6, D = 1.3, wood = 0x5e5040, deck = 0x6e5f4a;
  const box = (w, h, d, x, y, z, hex) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); P.push(paintGeo(g, hex)); };
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const g = new THREE.CylinderGeometry(0.09, 0.11, H, 6); g.translate(sx * W, H / 2, sz * D); P.push(paintGeo(g, wood)); }
  box(W * 2 + 0.4, 0.14, D * 2 + 0.4, 0, H, 0, deck);                              // 床
  box(W * 2, 0.1, 0.1, 0, H * 0.45, D, wood); box(W * 2, 0.1, 0.1, 0, H * 0.45, -D, wood);   // 貫
  box(0.1, 0.1, D * 2, W, H * 0.45, 0, wood); box(0.1, 0.1, D * 2, -W, H * 0.45, 0, wood);
  // 前（+z）の縁に板楯を七枚かき並べる（狭間の付いた楯を一つおき）
  for (let i = 0; i < 7; i++) {
    const g = hiraTateGeo(i % 2 ? 'sama' : 'mon').clone(); g.rotateY(Math.PI); g.translate(-W + i * (W * 2 / 6), H + 0.07, D + 0.15); P.push(g);
  }
  // 梯子
  { const L = H + 0.4; for (const sx of [-0.22, 0.22]) { const g = new THREE.CylinderGeometry(0.035, 0.035, L, 4); g.rotateX(-0.32); g.translate(sx, L / 2 - 0.1, -D - 0.6); P.push(paintGeo(g, wood)); }
    for (let k = 1; k < 8; k++) { const y = k * 0.42; box(0.48, 0.05, 0.05, 0, y, -D - 1.15 + y * 0.33, wood); } }
  const same = P.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); return g; });
  TATE_YAGURA = mergeGeometries(same) || null;
  return TATE_YAGURA;
}
// x,z：置き場。face：楯の向く方（ラジアン・atan2(dx,dz)）
export function tateYagura(world, x, z, face = 0) {
  const geo = tateYaguraGeo(); if (!geo) return new THREE.Group();
  const m = new THREE.Mesh(geo, WOOD_MAT()); m.position.set(x, world.heightAt(x, z), z); m.rotation.y = face;
  m.castShadow = false; m.receiveShadow = true; m.name = '楯櫓';   // 重さの帳（12/20）：影は落とさない
  return m;
}

// 攻め手の竹束：竹を束ねた俵を斜めの支え木で立て並べる。a→b の線に n 個、target の方を向く。
//   重さの帳（12/20）：細かい束の形は三角が多いので、支え木つきの並の形（近）と軽い形（遠）の二段だけ。InstancedMesh で一つの描画
export function takeTabaLine(world, ax, az, bx, bz, n, target) {
  const list = [];
  for (let i = 0; i < n; i++) { const t = n === 1 ? .5 : i / (n - 1), x = ax + (bx - ax) * t, z = az + (bz - az) * t; list.push({ x, z, rot: Math.atan2(target.x - x, target.z - z) }); }
  const cx = (ax + bx) / 2, cz = (az + bz) / 2, cy = world.heightAt(cx, cz);
  const lod = new THREE.LOD(); lod.position.set(cx, cy, cz); lod.name = '竹束';
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3(), ay = new THREE.Vector3(0, 1, 0);
  const level = (geo, shadow) => {
    const im = new THREE.InstancedMesh(geo, tabaMat(), list.length);
    list.forEach((p, i) => { q.setFromAxisAngle(ay, p.rot + Math.PI); at.set(p.x - cx, world.heightAt(p.x, p.z) - cy, p.z - cz); im.setMatrixAt(i, m4.compose(at, q, one)); });
    im.instanceMatrix.needsUpdate = true; im.castShadow = shadow; im.receiveShadow = false; im.computeBoundingSphere();
    return im;
  };
  lod.addLevel(level(tabaGeo(false, false, false, false, true), true), 0);
  lod.addLevel(level(tabaGeo(false, false, false, false, false, true), false), 35);
  for (const p of list) Object.assign(solidRect(p.x, p.z, 1.9, 0.6, p.rot), { missileH: 1.7, missileType: 'wood' });
  return lod;
}
