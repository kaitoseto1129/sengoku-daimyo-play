// K1377（12/24 関ヶ原の三角・?k1377b）：カメラを囲む遠山の輪は、画面の外（横と後ろ）の面まで毎コマ全部送っていた。
//   面を角度の順の升に分け、画面に掛かる弧だけを描く。形・色・材質は同じ。番号の並びを二周分持つので、どの向きでも一続きで描ける（毎コマの送り直しは無い）
import * as THREE from 'three';
import { K1377B, k1377bOn } from './mopt_lod.js';

const _m = new THREE.Matrix4(), _f = new THREE.Frustum(), _v = new THREE.Vector3();
export function arcCull(mesh, bins = 48) {
  if (!K1377B) return;
  let geo = null, cells = null, total = 0, src = null, ver = -1, wait = false;   // src：分ける前の番号・ver：支度で山の高さを直した戦は囲みを作り直す
  const prepare = () => {
    const G = mesh.geometry, P = G.attributes.position, ix = G.index;
    if (geo !== G) src = null;
    geo = G; ver = P ? P.version : -1; if (P?._gpuRef && cells) return; cells = null;
    if (!ix || !P || geo.groups.length || ix._gpuRef || P._gpuRef) return;
    const tri = Array.from({ length: bins }, () => []);
    const a = src || (src = ix.array);
    for (let i = 0; i < a.length; i += 3) {
      const x = P.getX(a[i]) + P.getX(a[i + 1]) + P.getX(a[i + 2]), z = P.getZ(a[i]) + P.getZ(a[i + 1]) + P.getZ(a[i + 2]);
      tri[Math.min(bins - 1, Math.floor((Math.atan2(x, z) / (Math.PI * 2) + 0.5) * bins))].push(a[i], a[i + 1], a[i + 2]);
    }
    const out = new a.constructor(a.length * 2); let at = 0; cells = [];
    for (const t of tri) {
      const box = new THREE.Box3(); for (const v of t) box.expandByPoint(_v.fromBufferAttribute(P, v));
      const s = new THREE.Sphere(); if (t.length) { box.getCenter(s.center); for (const v of t) s.radius = Math.max(s.radius, s.center.distanceTo(_v.fromBufferAttribute(P, v))); } else s.radius = -1;
      cells.push({ at, s }); out.set(t, at); at += t.length;
    }
    out.copyWithin(a.length, 0, a.length); total = a.length;
    geo.setIndex(new THREE.BufferAttribute(out, 1)); geo.setDrawRange(0, total);
  };
  mesh.onBeforeRender = function (r, scene, cam) {
    // 番号の並びは描く途中で替えない（送りが済んでいない番号で描かないよう、このコマを描き終えてから替える）
    if (geo !== mesh.geometry || ver !== geo.attributes.position?.version) { if (!wait) { wait = true; queueMicrotask(() => { wait = false; try { prepare(); } catch (e) { cells = null; console.warn(e); } }); } if (geo !== mesh.geometry) return; }
    if (!cells) return;
    if (!cam.isPerspectiveCamera || !k1377bOn()) { geo.setDrawRange(0, total); return; }
    _f.setFromProjectionMatrix(_m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(mesh.matrixWorld));
    // 左右上下の四面だけで見る（遠山は描く距離の外でも一番奥に置いて見せる）
    const vis = (c) => { if (c.s.radius < 0) return false; for (let k = 0; k < 4; k++) if (_f.planes[k].distanceToPoint(c.s.center) < -c.s.radius) return false; return true; };
    // 描かない升の一番長い続き（輪）を探し、残りの弧を一続きで描く
    let best = 0, end = 0, run = 0;
    for (let i = 0; i < bins * 2; i++) { if (vis(cells[i % bins])) run = 0; else if (++run > best) { best = Math.min(run, bins); end = i; } }
    if (!best) { geo.setDrawRange(0, total); return; }
    if (best >= bins) { geo.setDrawRange(0, 0); return; }
    const from = (end + 1) % bins, to = from + bins - best, off = (i) => i < bins ? cells[i].at : i === bins ? total : cells[i - bins].at + total;
    geo.setDrawRange(off(from), off(to) - off(from));
  };
}
