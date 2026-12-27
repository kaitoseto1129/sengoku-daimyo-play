// 一括描画の拡張が無い機種でも、馬防柵を近い区画ごとに一つの形へ。
import * as THREE from 'three';
import { S, MEM_TIGHT } from './settings.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FGW, fgWorkerSend, fgWorkerDrop } from './fg_worker.js';   // K733：面の束を別の芯で作る（?fgw=0 で前）
import { drainSteps } from './setup_steps.js';
// 12/25 fps-c（重さ・実機 12/23 夜の流しで小谷だけ描きが式より約 12ms 重い＝62 戦で一つだけ外れる。設楽原が次で +2.8ms）：
//   材質の束（小谷の城は約百万頂点・設楽原の柵）は、視点が動いて選ぶ面が変わるたびに、索引の入れ物を上限ぶん（全部の面）丸ごと GPU へ送り直していた
//   （mini の Chrome で測ると小谷は一コマ約 1.8MB・設楽原は約 1.2MB。ほかの戦は 0.03MB）。変わった所（最初に違った所〜最後に違った所）だけを送る。
//   まだ送っていない範囲は足し合わせて持ち、送られたら（onUpload）空に戻す。携帯は遠近の替えで位置の中身を変えないので、位置は送り直さない。
//   送るたびに GPU の入れ物を読み戻して手元と照らし、食い違い 0（小谷 325 回・設楽原 425 回）。画は同じ。?k1225ixr=0 で前
const K1225IXR = typeof location === 'undefined' || !/[?&]k1225ixr=0/.test(location.search);
export const IXR_STAT = { on: K1225IXR, part: 0, sent: 0, cap: 0, posSkip: 0 };
function spanSender(attr) {
  if (!K1225IXR || !attr || !attr.addUpdateRange || attr.isInterleavedBufferAttribute) return null;
  let lo = -1, hi = -1;
  const up0 = attr.onUploadCallback;
  attr.onUpload(function () { lo = hi = -1; if (typeof up0 === 'function') up0.call(this); });
  return (a, b) => {   // 要素の番号 a〜b（両端を含む）が変わった
    lo = lo < 0 ? a : Math.min(lo, a); hi = Math.max(hi, b);
    attr.clearUpdateRanges(); attr.addUpdateRange(lo, hi - lo + 1); attr.needsUpdate = true;
    IXR_STAT.part++; IXR_STAT.sent += hi - lo + 1; IXR_STAT.cap += attr.array.length;
  };
}
const partBox = new THREE.Box3(), partSphere = new THREE.Sphere();
function packColor8(g) {
  const a = g && g.attributes.color;
  if (!a || a.normalized || a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array)) return;
  const src = a.array;
  for (let i = 0; i < src.length; i++) if (!(src[i] >= 0 && src[i] <= 1)) return;
  const out = new Uint8Array(src.length);
  for (let i = 0; i < src.length; i++) out[i] = Math.round(src[i] * 255);
  g.setAttribute('color', new THREE.BufferAttribute(out, a.itemSize, true));
}

export function mergeFenceBatch(...a) { return drainSteps(mergeFenceBatchK(...a)); }
export function* mergeFenceBatchK(scene, list, mat, cam = true, near = false, world = null) {
  const meshes = [];
  const materialBatch = world?.def?.distantMaterialBatch || false && world?.def?.lowMaterialBatch;
  const cells = new Map();
  for (const entry of list) {
    yield 1; entry.geo.computeBoundingBox();
    const b = entry.geo.boundingBox;
    // 小谷と設楽原は、材質の束自身が部品・面の区画を選別する。
    // さらに三十二メートルごとに描画を分けず、同じ材質を一回で送る。
    const key = materialBatch ? '' : Math.floor((b.min.x + b.max.x) / 64) + ',' + Math.floor((b.min.z + b.max.z) / 64);
    let cell = cells.get(key);
    if (!cell) { yield 1; cell = []; cells.set(key, cell); }
    cell.push(entry);
  }
  // K662（11/28 クラウド kaito2・武田編 d11 設楽原の記憶の山 595MB の一番＝三重の柵の束 82万頂点）：部品の形は面ごとにばらした写し（toNonIndexed）で、
  //   同じ位置・法線・色・木目の頂点が平均二つ余り重なっていた。携帯（MEM_TIGHT）で材質の束にする時だけ、部品ごとに全く同じ頂点を一つにまとめて索引を付ける
  //   （82万→38万頂点・見た目は同じ＝値が一ビットも違わない頂点だけをまとめる。壊れ・傾きは部品の頂点の範囲のままなので前と同じに動く）
  // 12/05 F02（K564 支度の山・小谷 55MB・雑賀）：部品ごとにまとめた写しを作ってから束へ写す二度手間をやめ、まとめた頂点を束の入れ物へ直に書く（weldMerge）。
  //   出来る束・部品ごとの索引は前と一ビットも同じ。?apx の fenceold で前の通り、fencecheck で前の作りと照らす（window.__fenceChk）
  const apx = typeof window !== 'undefined' ? window.__apx : null;
  const direct = materialBatch && MEM_TIGHT && !apx?.fenceold;
  yield 1; if (materialBatch && MEM_TIGHT && !direct) for (const e of list) e.geo = weldExact(e.geo);
  for (const cell of cells.values()) {
    yield 1; let geo = null;
    if (direct) {
      yield 1; const chk = apx?.fencecheck ? cell.map((e) => weldExact(e.geo.clone())) : null;
      geo = weldMerge(cell);
      if (!geo) for (const e of cell) e.geo = weldExact(e.geo);
      if (chk) fenceCheck(chk, geo, cell);
    }
    // 索引のある形と無い形が混じると mergeGeometries が null を返すので、混じった区画は索引を外してそろえる
    if (!geo && cell.some((e) => e.geo.index) && cell.some((e) => !e.geo.index)) for (const e of cell) if (e.geo.index) { const q = e.geo.toNonIndexed(); e.geo.dispose(); e.geo = q; }
    if (!geo) geo = mergeGeometries(cell.map((e) => e.geo));
    // K455（11/30 クラウド kaito2 毎時・携帯で一番重い小谷の城の束＝頂点色が Float32 で約百万頂点）：iPhone（MEM_TIGHT）は頂点の色を 8 ビットで持つ
    //   （城の kit の束 props.js packAttr と同じ決まり。色は 0〜1 の時だけ。位置・法線は壊れの書き換えが配列を直に読むので触らない）
    if (MEM_TIGHT) packColor8(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true; mesh.receiveShadow = true; mesh.userData.camBlock = cam; mesh.userData.camNear = near;
    mesh.userData.noFreeze = true;   // 静止物の再結合で、壊れる区画の窓口を失わない。
    const parts = [], v = new THREE.Vector3(), normal = new THREE.Matrix3();
    let offset = 0, visible = cell.length;
    // 元の位置と法線は一度だけ保存。壊れて傾く時だけ、該当区画を書き換える。
    for (const { geo: src } of cell) {
      // 元の位置と法線は、初めて書き換える時に束の形から写す（区画の範囲は書き換えるまで元のまま）。前は全部の部品の写しを持ち続け、小谷で 25MB あった（10/30）
      parts.push({ offset, count: src.attributes.position.count, pos: null, norm: null, matrix: new THREE.Matrix4(), visible: true });
      offset += src.attributes.position.count;
    }
    const write = (p, id) => {
      // 開閉・破壊の後は元の形で受ける。古い遠景の形を見せない。
      mesh.userData.detailChanged = true; mesh.geometry = geo;
      const P = geo.attributes.position, N = geo.attributes.normal;
      if (!p.pos) { p.pos = P.array.slice(p.offset * 3, (p.offset + p.count) * 3); p.norm = N.array.slice(p.offset * 3, (p.offset + p.count) * 3); }
      normal.getNormalMatrix(p.matrix);
      v.fromArray(p.pos).applyMatrix4(p.matrix);
      const hx = v.x, hy = v.y, hz = v.z;
      partBox.makeEmpty();
      for (let i = 0; i < p.pos.length / 3; i++) {
        if (p.visible) v.fromArray(p.pos, i * 3).applyMatrix4(p.matrix);
        else v.set(hx, hy, hz);   // 区画の場所で面を潰し、描く範囲が原点まで広がるのを防ぐ。
        P.setXYZ(p.offset + i, v.x, v.y, v.z);
        partBox.expandByPoint(v);
        v.fromArray(p.norm, i * 3).applyNormalMatrix(normal);
        N.setXYZ(p.offset + i, v.x, v.y, v.z);
      }
      P.needsUpdate = true; N.needsUpdate = true;
      // 束の範囲は書き換えた区画だけ広げる（小谷は束が三十万頂点あり、戸の開閉ごとに全部を測り直して一コマ百ミリ秒止まった。11/1）。
      // 範囲は縮めない（見切りの判定が少し甘くなるだけで、消える事はない）。
      if (!geo.boundingBox) geo.computeBoundingBox(); else geo.boundingBox.union(partBox);
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      else if (!partBox.isEmpty()) { partBox.getBoundingSphere(partSphere); geo.boundingSphere.union(partSphere); }
      geo.userData.boundsVersion = P.version;   // 視点の当たり（player_view.js）が同じ範囲を測り直さない
      if (mesh.userData.refreshMaterialPart) mesh.userData.refreshMaterialPart(id);
      mesh.visible = visible > 0;
    };
    // BatchedPart と同じ窓口で、壊れ方・素材への差し替えを受ける。
    const adapter = {
      setMatrixAt(id, matrix) { const p = parts[id]; p.matrix.copy(matrix); if (p.visible) write(p, id); },
      setVisibleAt(id, value) {
        const p = parts[id];
        if (p.visible === value) return;
        p.visible = value; visible += value ? 1 : -1; write(p, id);
      },
    };
    cell.forEach((e, id) => { e.part._addInst(adapter, id); });
    if (materialBatch) materialShape(mesh, world, cell, parts);
    else if (world && false) distantShape(mesh, world);
    cell.forEach((e) => e.geo.dispose());
    scene.add(mesh); meshes.push(mesh);
  }
  return meshes;
}

// 区画の部品を weldExact と同じ決まりでまとめ、mergeGeometries と同じ形の束を一度で作る（部品ごとのまとめた写しを作らない）。
// 部品の形は束の配列の中を指す形に替える（索引は部品ごと・前と同じ）。まとめられない部品が混じれば null（前の作りへ）
function weldMerge(cell) {
  if (!cell.length) return null;
  const g0 = cell[0].geo, names = Object.keys(g0.attributes);
  if (!names.length) return null;
  for (const { geo: g } of cell) {
    if (!g || (g.index && g.index.isInterleavedBufferAttribute) || Object.keys(g.morphAttributes || {}).length || g.morphTargetsRelative !== g0.morphTargetsRelative) return null;
    const ks = Object.keys(g.attributes);
    if (ks.length !== names.length) return null;
    for (const k of names) {
      const a = g.attributes[k], b = g0.attributes[k];
      if (!a || a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array) || a.itemSize !== b.itemSize || a.normalized !== b.normalized || a.gpuType !== b.gpuType) return null;
    }
  }
  const S = names.map((k) => g0.attributes[k].itemSize);
  let tot = 0; for (const { geo: g } of cell) tot += g.attributes[names[0]].count;
  const repAll = new Int32Array(tot), ms = [], idx = [];
  let off = 0, M = 0, I = 0;
  for (const { geo: g } of cell) {
    // 索引のある部品は weldExact がそのまま返すので、頂点も索引もそのまま入れる
    if (g.index) { const n = g.attributes[names[0]].count; for (let j = 0; j < n; j++) repAll[off + j] = j; idx.push(g.index.array); ms.push(n); off += n; M += n; I += g.index.array.length; continue; }
    const r = weldScan(g, names, true);
    repAll.set(r.rep.subarray(0, r.m), off);
    idx.push(r.m < 65536 ? Uint16Array.from(r.remap) : r.remap.slice());
    ms.push(r.m); off += r.m; M += r.m; I += r.remap.length;
  }
  const out = new THREE.BufferGeometry(), arrs = [];
  names.forEach((k, a) => {
    const s = S[a], dst = new Float32Array(M * s);
    let base = 0, o = 0;
    cell.forEach(({ geo: g }, p) => {
      const src = g.attributes[k].array, m = ms[p];
      for (let j = 0; j < m; j++) { const i = repAll[base + j] * s, d = (o + j) * s; for (let c = 0; c < s; c++) dst[d + c] = src[i + c]; }
      base += m; o += m;
    });
    const at = new THREE.BufferAttribute(dst, s, g0.attributes[k].normalized);
    if (g0.attributes[k].gpuType !== undefined) at.gpuType = g0.attributes[k].gpuType;
    out.setAttribute(k, at); arrs.push(dst);
  });
  // 束の索引の型は mergeGeometries（setIndex の配列）と同じ決め方：一番大きい値が 65535 以上なら 32 ビット
  let big = false, vo = 0;
  cell.forEach((e, p) => { const ix = idx[p]; for (let j = 0; j < ix.length && !big; j++) if (ix[j] + vo >= 65535) big = true; vo += ms[p]; });
  const mi = big ? new Uint32Array(I) : new Uint16Array(I);
  let io = 0; vo = 0;
  cell.forEach((e, p) => {
    const ix = idx[p];
    for (let j = 0; j < ix.length; j++) mi[io + j] = ix[j] + vo;
    // 部品の形：束の配列の中を指すだけ（写さない）。数え・囲み・索引は前のまとめた形と同じ
    const v = new THREE.BufferGeometry();
    names.forEach((k, a) => v.setAttribute(k, new THREE.BufferAttribute(arrs[a].subarray(vo * S[a], (vo + ms[p]) * S[a]), S[a], g0.attributes[k].normalized)));
    v.setIndex(new THREE.BufferAttribute(ix, 1));
    v.userData = e.geo.userData;
    e.geo.dispose(); e.geo = v;
    io += ix.length; vo += ms[p];
  });
  out.setIndex(new THREE.BufferAttribute(mi, 1));
  return out;
}
// 照らし（?apx の fencecheck）：前の作り（部品ごとにまとめて mergeGeometries）と、束・部品の索引が全部同じか
function fenceCheck(chk, geo, cell) {
  const R = (window.__fenceChk ||= { cells: 0, same: 0, diff: [] });
  R.cells++;
  const old = geo ? mergeGeometries(chk) : null;
  let ok = !!old && !!geo;
  const eq = (x, y) => x && y && x.constructor === y.constructor && x.length === y.length && x.every((v, i) => Object.is(v, y[i]));
  if (ok) {
    const ka = Object.keys(old.attributes), kb = Object.keys(geo.attributes);
    ok = ka.join() === kb.join() && ka.every((k) => eq(old.attributes[k].array, geo.attributes[k].array) && old.attributes[k].itemSize === geo.attributes[k].itemSize && old.attributes[k].normalized === geo.attributes[k].normalized)
      && eq(old.index.array, geo.index.array)
      && chk.every((g, p) => eq(g.index.array, cell[p].geo.index.array) && g.attributes.position.count === cell[p].geo.attributes.position.count);
  }
  if (ok) R.same++; else if (!geo) { R.old = (R.old || 0) + 1; R.why = cell.map((e) => !e.geo ? 'none' : (e.geo.index ? 'idx' : '') + Object.keys(e.geo.attributes).map((k) => k + ':' + e.geo.attributes[k].array.constructor.name + e.geo.attributes[k].itemSize).join(',')).filter((v, i, a) => a.indexOf(v) === i).slice(0, 6); } else R.diff.push({ parts: cell.length });
  if (old) old.dispose(); chk.forEach((g) => g.dispose());
}

// まとめの数え：位置・法線などの全部の属性が一ビットも違わない頂点を探し、代表（rep）と行き先（remap）を返す。表は使い回し
function weldScan(g, names, reuse) {
  const A = names.map((k) => g.attributes[k]);
  const n = A[0].count, U = A.map((a) => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)), S = A.map((a) => a.itemSize);
  let size = 1; while (size < n * 2) size <<= 1;
  if (reuse && (!WELD_S.t || WELD_S.t.length < size)) WELD_S.t = new Int32Array(size);
  if (reuse && (!WELD_S.r || WELD_S.r.length < n)) { WELD_S.r = new Int32Array(Math.max(n, (WELD_S.r ? WELD_S.r.length : 0) * 1.5 | 0)); WELD_S.m = new Uint32Array(WELD_S.r.length); }
  const table = reuse ? WELD_S.t.subarray(0, size).fill(-1) : new Int32Array(size).fill(-1), rep = reuse ? WELD_S.r : new Int32Array(n), remap = reuse ? WELD_S.m.subarray(0, n) : new Uint32Array(n);
  let m = 0;
  const same = (i, j) => { for (let k = 0; k < U.length; k++) { const u = U[k], s = S[k]; for (let c = 0; c < s; c++) if (u[i * s + c] !== u[j * s + c]) return false; } return true; };
  for (let i = 0; i < n; i++) {
    let h = 2166136261;
    for (let k = 0; k < U.length; k++) { const u = U[k], s = S[k]; for (let c = 0; c < s; c++) h = Math.imul(h ^ u[i * s + c], 16777619); }
    let slot = (h >>> 0) & (size - 1);
    for (;;) {
      const t = table[slot];
      if (t < 0) { table[slot] = m; rep[m] = i; remap[i] = m++; break; }
      if (same(rep[t], i)) { remap[i] = t; break; }
      slot = (slot + 1) & (size - 1);
    }
  }
  return { m, rep, remap };
}

// 索引の無い形の、全部の属性が一ビットも違わない頂点を一つにまとめ、索引を付けた形を返す（K662）。まとめられない形（索引あり・属性の型が違う・変形あり）はそのまま
const WELD_S = { t: null, r: null, m: null };   // weldExact の使い回しの表
export function weldExact(g) {
  if (!g || g.index || Object.keys(g.morphAttributes || {}).length) return g;
  const names = Object.keys(g.attributes), A = names.map((k) => g.attributes[k]);
  if (!A.length || A.some((a) => a.isInterleavedBufferAttribute || !(a.array instanceof Float32Array))) return g;
  const n = A[0].count, U = A.map((a) => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)), S = A.map((a) => a.itemSize);
  let size = 1; while (size < n * 2) size <<= 1;
  // 12/05 F02（K564 支度の山）：ハッシュの表と写しの番は、形ごとに作らず使い回す（設楽原の柵で一時の配列が約 13MB）。?apx の weldnew で前の通り
  const reuse = !(typeof window !== 'undefined' && window.__apx?.weldnew);
  if (reuse && (!WELD_S.t || WELD_S.t.length < size)) WELD_S.t = new Int32Array(size);
  if (reuse && (!WELD_S.r || WELD_S.r.length < n)) { WELD_S.r = new Int32Array(Math.max(n, (WELD_S.r ? WELD_S.r.length : 0) * 1.5 | 0)); WELD_S.m = new Uint32Array(WELD_S.r.length); }
  const table = reuse ? WELD_S.t.subarray(0, size).fill(-1) : new Int32Array(size).fill(-1), rep = reuse ? WELD_S.r : new Int32Array(n), remap = reuse ? WELD_S.m.subarray(0, n) : new Uint32Array(n);
  let m = 0;
  const same = (i, j) => { for (let k = 0; k < U.length; k++) { const u = U[k], s = S[k]; for (let c = 0; c < s; c++) if (u[i * s + c] !== u[j * s + c]) return false; } return true; };
  for (let i = 0; i < n; i++) {
    let h = 2166136261;
    for (let k = 0; k < U.length; k++) { const u = U[k], s = S[k]; for (let c = 0; c < s; c++) h = Math.imul(h ^ u[i * s + c], 16777619); }
    let slot = (h >>> 0) & (size - 1);
    for (;;) {
      const t = table[slot];
      if (t < 0) { table[slot] = m; rep[m] = i; remap[i] = m++; break; }
      if (same(rep[t], i)) { remap[i] = t; break; }
      slot = (slot + 1) & (size - 1);
    }
  }
  const out = new THREE.BufferGeometry();
  names.forEach((k, a) => {
    const s = S[a], src = A[a].array, dst = new Float32Array(m * s);
    for (let j = 0; j < m; j++) { const i = rep[j]; for (let c = 0; c < s; c++) dst[j * s + c] = src[i * s + c]; }
    out.setAttribute(k, new THREE.BufferAttribute(dst, s, A[a].normalized));
  });
  out.setIndex(new THREE.BufferAttribute(m < 65536 ? Uint16Array.from(remap) : reuse ? remap.slice() : remap, 1));
  out.userData = g.userData;
  g.dispose();
  return out;
}

// 遠景の細かな凹凸を格子へ寄せ、潰れた面を外す。設営時に一度だけ作る。
function distantShape(mesh, world) {
  const hi = mesh.geometry, lo = hi.clone(), P = lo.attributes.position;
  const grid = world.def?.distantDetailGrid || 0.25;
  for (let i = 0; i < P.count; i++) P.setXYZ(i,
    Math.round(P.getX(i) / grid) * grid, Math.round(P.getY(i) / grid) * grid, Math.round(P.getZ(i) / grid) * grid);
  const indices = [], I = hi.index, count = I ? I.count : P.count;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < count; i += 3) {
    const ia = I ? I.getX(i) : i, ib = I ? I.getX(i + 1) : i + 1, ic = I ? I.getX(i + 2) : i + 2;
    a.fromBufferAttribute(P, ia); b.fromBufferAttribute(P, ib); c.fromBufferAttribute(P, ic);
    if (b.sub(a).cross(c.sub(a)).lengthSq() > 1e-10) indices.push(ia, ib, ic);
  }
  // 減らせない区画や、細い柵ばかりで大半が消える区画は元の形を使う。
  if (indices.length >= count * 0.95 || indices.length < count * 0.2) { lo.dispose(); return; }
  lo.setIndex(indices); lo.computeBoundingBox(); lo.computeBoundingSphere();
  hi.computeBoundingBox();
  const bounds = hi.boundingBox.clone().union(lo.boundingBox), cameraPos = new THREE.Vector3(), nearest = new THREE.Vector3();
  const detail = { hi, lo, far: false, before: count / 3, after: indices.length / 3 };
  mesh.userData.distantDetail = detail;
  (world.buildingDetails || (world.buildingDetails = [])).push(detail);
  mesh.onBeforeRender = (renderer, scene, camera) => {
    camera.getWorldPosition(cameraPos); bounds.clampPoint(cameraPos, nearest);
    const d2 = cameraPos.distanceToSquared(nearest);
    detail.far = false && !mesh.userData.detailChanged && d2 > (detail.far ? 55 * 55 : 60 * 60);
    mesh.geometry = detail.far ? lo : hi;
  };
}

// 面の向きを六方向と斜面の四象限で分ける。石垣と屋根が混じっても裏の面を省ける。
// 設営時だけ作り、視点を動かすたびに全三角の頂点を調べ直さない。
function staticFaceGroups(indices, position, grid, cellSize = 0, normalStep = 0) {
  // 11/15 小谷 K112：面ごとに字の鍵を作ると支度が一秒近く固まった。区画（数）→向き（数）の二段の表で引き、並びは初めて出た順のまま。
  const cells = new Map(), order = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), unit = new THREE.Vector3();
  // 素の配列なら直に読む（getX を通さない。丸めも three と同じ式（割る代わりに 1/grid を掛ける）。答えは同じ）
  const pa = !position.isInterleavedBufferAttribute && !position.normalized && position.itemSize === 3 ? position.array : null, ig = grid ? 1 / grid : 0;
  const read = pa ? (v, i) => {
    const o = i * 3;
    if (grid) v.set(Math.round(pa[o] * ig) * grid, Math.round(pa[o + 1] * ig) * grid, Math.round(pa[o + 2] * ig) * grid);
    else v.set(pa[o], pa[o + 1], pa[o + 2]);
  } : (v, i) => {
    v.fromBufferAttribute(position, i);
    if (grid) v.divideScalar(grid).round().multiplyScalar(grid);
  };
  for (let i = 0; i < indices.length; i += 3) {
    read(a, indices[i]); read(b, indices[i + 1]); read(c, indices[i + 2]);
    const cell = cellSize ? (Math.floor((a.x + b.x + c.x) / (3 * cellSize)) * 65536 +
      Math.floor((a.y + b.y + c.y) / (3 * cellSize))) * 65536 + Math.floor((a.z + b.z + c.z) / (3 * cellSize)) : 0;
    b.sub(a).cross(c.sub(a));
    const length = b.length();
    if (!length) continue; // 面積のない面は、影にも画面にも現れない。
    unit.copy(b).divideScalar(length);
    const axis = Math.abs(b.x) >= Math.abs(b.y) && Math.abs(b.x) >= Math.abs(b.z) ? 0 : Math.abs(b.y) >= Math.abs(b.z) ? 1 : 2;
    const value = b.getComponent(axis), sign = value < 0 ? -1 : 1;
    const u = (axis + 1) % 3, v = (axis + 2) % 3;
    const us = b.getComponent(u) < 0 ? -1 : 1, vs = b.getComponent(v) < 0 ? -1 : 1;
    // 同じ象限でも屋根・石・丸太の面の向きが混じると、法線の余裕が
    // 広がって裏側まで残る。設営時に向きを分け、毎コマは囲みだけ調べる。
    const orientation = normalStep > 0 ? ((Math.round(unit.x / normalStep) + 512) * 1024 +
      Math.round(unit.y / normalStep) + 512) * 1024 + Math.round(unit.z / normalStep) + 512 : 0;
    const key = orientation * 24 + ((axis * 2 + (value < 0 ? 1 : 0)) * 4 + (us < 0 ? 2 : 0) + (vs < 0 ? 1 : 0));
    let groups = cells.get(cell);
    if (!groups) { groups = new Map(); cells.set(cell, groups); }
    let group = groups.get(key);
    if (!group) {
      // 実際の最初の面を基準にする。屋根や柵の平行な面は、角度の余裕を付けずに裏を判定できる。
      const normal = unit.clone();
      group = { indices: [], box: new THREE.Box3(), axis, sign, cosine: 1, sine: 0, normal, coneCosine: 1, coneSine: 0, spread: 0, planeMin: Infinity, drawPass: -1,
        origin: a.clone(), normalMin: [Infinity, Infinity, Infinity], normalMax: [-Infinity, -Infinity, -Infinity], faceOffset: -Infinity };
      groups.set(key, group); order.push(group);
    }
    group.cosine = Math.min(group.cosine, length ? Math.abs(value) / length : 0);
    group.coneCosine = Math.min(group.coneCosine, length ? group.normal.dot(b) / length : 0);
    group.spread = Math.max(group.spread, group.normal.distanceTo(unit));
    // 各面の平面を原点から測る。囲みの半径を余裕に足す方式では、
    // 細い柵のすぐ裏や斜めの石垣まで表として残る。
    // 法線の各成分と平面の上限を保存し、全ての面が裏の束だけを外す。
    for (let axis = 0; axis < 3; axis++) {
      const n = unit.getComponent(axis);
      group.normalMin[axis] = Math.min(group.normalMin[axis], n);
      group.normalMax[axis] = Math.max(group.normalMax[axis], n);
    }
    group.faceOffset = Math.max(group.faceOffset, unit.x * (group.origin.x - a.x)
      + unit.y * (group.origin.y - a.y) + unit.z * (group.origin.z - a.z));
    for (let k = 0; k < 3; k++) {
      read(c, indices[i + k]);
      group.box.expandByPoint(c);
      group.planeMin = Math.min(group.planeMin, group.normal.dot(c));
    }
    group.indices.push(indices[i], indices[i + 1], indices[i + 2]);
  }
  for (const group of order) {
    // 小区画は格子へ寄せた後の頂点を囲み、視点の行列が変わるたびに選び直す。
    // 移動・格子の余裕を重ねると、画面外の城壁や柵まで残る。丸め誤差だけ残す。
    group.box.expandByScalar(cellSize ? 0.002 : grid * 1.74 + 0.6);
    // 材質全体の囲みでは、長い城壁の裏面まで近景として残る。
    // 面の束自身の囲みを一度だけ作り、柵と城の見えない面を判定する。
    group.sphere = group.box.getBoundingSphere(new THREE.Sphere());
    group.sine = Math.sqrt(Math.max(0, 1 - group.cosine * group.cosine));
    group.coneSine = Math.sqrt(Math.max(0, 1 - group.coneCosine * group.coneCosine));
  }
  return compactFaceGroups(order);
}

// 面の束を数の並び（型付きの配列）へ詰める。設楽原の柵は束が三十七万ほどあり、束ごとの物（囲み・球・向き・索引の配列）で
//   JS の記憶を 300MB 近く使い、iPhone の WebContent が戦の途中で落ちていた（10/28）。判定の値と索引は同じ
const F18FG = typeof location === 'undefined' || !/[?&]f18fg=0(&|$)/.test(location.search);   // 12/12 司令塔の認めで既定入り（?f18fg=0 で前）   // 12/12 F18：面の組の形をそろえる（下の fgWorkerSend の答え）
// 12/25 K1225CB（Kaito perf22・小谷の描きが他の戦より +10ms 重い元）：面を二メートルの区画で選ぶ城（staticFaceCell。小谷・設楽原）は、視点の行列が少しでも変わると
//   毎コマ、画面に入る区画の全部の面の束（小谷で一コマ 0.8〜1.4 万）の 裏向き・山陰（terrainHidden＝地面の高さを 3〜27 回読む）・視野 を選び直していた
//   （mini のシミュレータの Safari＝JSC で一コマ 2.1〜5.1ms。実機はその 2.7 倍ほど）。
//   裏向きと山陰は視点の「位置」だけで決まる。区画ごとに、その時の視点の位置（当て所）から CB_RHO m 動いても答えが外れない余裕を付けて一度だけ選び、
//   視点が当て所からそれより動くまで使い回す。視野（首振りで毎コマ変わる）は前と同じ式・同じ順で毎コマ見る（cbIn＝three の Frustum.intersectsBox と同じ答え）。
//   余裕は「描く」側にだけ倒す：前の式が描くと言う面は必ず描く（?k1225cb=check が毎コマ前の式と照らして数える）。余分に送るのは裏向きの面と山の陰の面だけで、絵は変わらない。
//   区画ごとに動いてよい距離を少しずつ変え、選び直しが一コマに固まらないようにする。?k1225cb=0 で前（毎コマ全部を選び直す）
const K1225CB = typeof location === 'undefined' ? 1 : /[?&]k1225cb=0(&|$)/.test(location.search) ? 0 : /[?&]k1225cb=check(&|$)/.test(location.search) ? 2 : 1;
const CB_RHO = 2;
const CBK = K1225CB === 2 ? (globalThis.__k1225cb = { groups: 0, front: 0, terr: 0, badM: 0, badF: 0, badT: 0, badI: 0, badS: 0, extraM: 0, extraS: 0, idxNew: 0, idxOld: 0, ranges: 0, rterr: 0, badR: 0, extraR: 0 }) : null;
const _cbBox = new THREE.Box3(), _cbSphere = new THREE.Sphere();
let cbSeed = 0;
function cbPlanes(frustum, P) { const pl = frustum.planes; for (let i = 0; i < 6; i++) { const q = pl[i], n = q.normal, a = i * 4; P[a] = n.x; P[a + 1] = n.y; P[a + 2] = n.z; P[a + 3] = q.constant; } }
function cbIn(P, F, o) {
  for (let i = 0; i < 24; i += 4) {
    const nx = P[i], ny = P[i + 1], nz = P[i + 2];
    if (nx * (nx > 0 ? F[o + 3] : F[o]) + ny * (ny > 0 ? F[o + 4] : F[o + 1]) + nz * (nz > 0 ? F[o + 5] : F[o + 2]) + P[i + 3] < 0) return false;
  }
  return true;
}
const FG = { min: 0, max: 3, c: 6, r: 9, sign: 10, sine: 11, cone: 12, n: 13, plane: 16, spread: 17, o: 18, off: 21, nmin: 22, nmax: 25, K: 28 };
function compactFaceGroups(list) {
  const n = list.length, F = new Float32Array(n * FG.K), start = new Uint32Array(n + 1), axis = new Uint8Array(n);
  let total = 0; for (const g of list) total += g.indices.length;
  const idx = new Uint32Array(total);
  for (let i = 0, at = 0; i < n; i++) {
    const g = list[i], o = i * FG.K;
    F[o] = g.box.min.x; F[o + 1] = g.box.min.y; F[o + 2] = g.box.min.z; F[o + 3] = g.box.max.x; F[o + 4] = g.box.max.y; F[o + 5] = g.box.max.z;
    F[o + 6] = g.sphere.center.x; F[o + 7] = g.sphere.center.y; F[o + 8] = g.sphere.center.z; F[o + 9] = g.sphere.radius;
    F[o + 10] = g.sign; F[o + 11] = g.sine; F[o + 12] = g.coneSine; F[o + 13] = g.normal.x; F[o + 14] = g.normal.y; F[o + 15] = g.normal.z;
    F[o + 16] = g.planeMin; F[o + 17] = g.spread; F[o + 18] = g.origin.x; F[o + 19] = g.origin.y; F[o + 20] = g.origin.z; F[o + 21] = g.faceOffset;
    for (let k = 0; k < 3; k++) { F[o + 22 + k] = g.normalMin[k]; F[o + 25 + k] = g.normalMax[k]; }
    axis[i] = g.axis; start[i] = at; idx.set(g.indices, at); at += g.indices.length;
  }
  start[n] = total;
  return { n, F, start, idx, axis, pass: new Int8Array(n).fill(-1), hid: new Uint8Array(n), kc: K1225CB ? new Uint8Array(n) : null };
}
const _fgBox = new THREE.Box3(), _fgSphere = new THREE.Sphere();
function fgBox(G, i) { const F = G.F, o = i * FG.K; _fgBox.min.set(F[o], F[o + 1], F[o + 2]); _fgBox.max.set(F[o + 3], F[o + 4], F[o + 5]); return _fgBox; }
function fgSphere(G, i) { const F = G.F, o = i * FG.K; _fgSphere.center.set(F[o + 6], F[o + 7], F[o + 8]); _fgSphere.radius = F[o + 9]; return _fgSphere; }

// まだ使っていない面の束を、支度の後に一度に数ミリ秒ずつ作っておく（城へ近づいた時に一度に作って止まらないように）
const FG_IDLE = [];
let fgIdleOn = false;
function fgIdleKick() {
  if (fgIdleOn || !FG_IDLE.length) return;
  fgIdleOn = true;
  const step = () => {
    const t = performance.now();
    while (FG_IDLE.length && performance.now() - t < 3) { const [f, list] = FG_IDLE.shift(); f(list); }
    if (FG_IDLE.length) setTimeout(step, 60); else fgIdleOn = false;
  };
  setTimeout(step, 1500);
}
// K626（11/23 クラウドわ）：戦を出た時に、まだ作っていない面の束を捨てる。待ち行列の fg が前の戦の world（場面ごと）を掴み、
//   次の戦の支度の間も前の戦の束を作り続けていた（設楽原の後に Scene 2・mem-retain）
export function dropFgIdle(world) {
  for (let k = FG_IDLE.length - 1; k >= 0; k--) if (!world || FG_IDLE[k][2] === world) FG_IDLE.splice(k, 1);
  fgWorkerDrop();   // K733：別の芯の待ちも捨てる（答えの来ない束は、使う時に主の糸で作る）
}
// 小谷の城：区画を消しても、同じ材質は一回で描く。破壊後は既存の窓口で元の形へ戻す。
function materialShape(mesh, world, entries, parts) {
  // K564（11/21・長篠の形 116MB の一番＝三重の柵の束）：遠さで頂点を格子へ寄せる写し（位置と法線の clone）が柵の頂点を二倍にしていた。
  //   携帯（MEM_TIGHT）は写しを持たず元の形をそのまま描く（記憶は一本 2MB ほど減る）
  //   遠くの面の間引き（格子へ寄せると潰れる小さな面を描かない）は前のまま：寄せた位置は支度の間だけの写し（SNAP）で測り、捨てる
  const hi = mesh.geometry, lo = new THREE.BufferGeometry();
  const HP0 = hi.attributes.position;
  const SHARE_POS = MEM_TIGHT && !HP0.isInterleavedBufferAttribute && !HP0.normalized && HP0.itemSize === 3;
  // 焼き直す影には画面の区画選別を持ち込まない。破壊後も元の形の更新を共有する。
  mesh.userData.staticShadowGeometry = hi;
  // 書き換える位置と法線だけ複製する。色・木目などは近景と共有し、
  // 直後に置き換える索引も複製しない。城全体の支度で写しを重ねない。
  for (const [name, attribute] of Object.entries(hi.attributes))
    lo.setAttribute(name, !SHARE_POS && (name === 'position' || name === 'normal') ? attribute.clone() : attribute);
  const P = lo.attributes.position;
  const grid = world.def.distantDetailGrid || 0.25;
  const farGrid = world.def.distantDetailFarGrid || grid;
  const farDetail = farGrid > grid;
  const beforeDraw = !!world.def.staticBatchBeforeDraw;
  // 両面の布・半透明の物は対象外。画面と影で、それぞれ映る向きの面を残す。
  const faceCull = world.def.staticBackfaceCull && mesh.material.side === THREE.FrontSide && !mesh.material.transparent;
  const faceCache = new WeakMap(), faceArgs = new WeakMap();
  const fg = (list) => {
    let G = faceCache.get(list);
    if (!G) { const t = performance.now(); G = staticFaceGroups(list, hi.attributes.position, faceArgs.get(list), faceCell, normalStep); faceCache.set(list, G); FGW.mainMs += performance.now() - t; FGW.mainN++; }
    return G;
  };
  const fgJobs = [];
  const faceCell = world.def.staticFaceCell || 0;
  const normalStep = world.def.staticFaceNormalStep || 0;
  let SNAP = null;
  if (SHARE_POS) { const src0 = HP0.array; SNAP = new Float32Array(src0.length); for (let k = 0; k < src0.length; k++) SNAP[k] = Math.round(src0[k] / grid) * grid; } else if (!P.isInterleavedBufferAttribute && !P.normalized && P.itemSize === 3) {
    // 素の配列なら直に丸める（getX・setXYZ を通さない。答えは同じ。K112 小谷の組み立て）
    const pa = P.array;
    for (let k = 0, n = P.count * 3; k < n; k++) pa[k] = Math.round(pa[k] / grid) * grid;
  } else for (let i = 0; i < P.count; i++) P.setXYZ(i,
    Math.round(P.getX(i) / grid) * grid, Math.round(P.getY(i) / grid) * grid, Math.round(P.getZ(i) / grid) * grid);
  const ranges = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let vertex = 0;
  for (const entry of entries) {
    const src = entry.geo, I = src.index, count = I ? I.count : src.attributes.position.count;
    const full = new Uint32Array(count), light = [], distant = [];
    // 速い道（K112 小谷の組み立て 11/18 クラウド24）：位置と索引が素の配列なら、Vector3 を通さず同じ計算を配列で行う（答えは同じ）
    const HP = hi.attributes.position;
    const fast = !P.isInterleavedBufferAttribute && !HP.isInterleavedBufferAttribute && !P.normalized && !HP.normalized && P.itemSize === 3 && HP.itemSize === 3 && (!I || !I.isInterleavedBufferAttribute);
    if (fast) {
      const pa = SNAP || P.array, ha = HP.array, ia0 = I ? I.array : null;
      const area = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
        const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
        return x * x + y * y + z * z;
      };
      const r = (v) => Math.round(v / farGrid) * farGrid;
      for (let i = 0; i < count; i += 3) {
        const ia = vertex + (ia0 ? ia0[i] : i), ib = vertex + (ia0 ? ia0[i + 1] : i + 1), ic = vertex + (ia0 ? ia0[i + 2] : i + 2);
        full[i] = ia; full[i + 1] = ib; full[i + 2] = ic;
        const A = ia * 3, B = ib * 3, C = ic * 3;
        if (area(pa[A], pa[A + 1], pa[A + 2], pa[B], pa[B + 1], pa[B + 2], pa[C], pa[C + 1], pa[C + 2]) > 1e-10) light.push(ia, ib, ic);
        if (farDetail && area(r(ha[A]), r(ha[A + 1]), r(ha[A + 2]), r(ha[B]), r(ha[B + 1]), r(ha[B + 2]), r(ha[C]), r(ha[C + 1]), r(ha[C + 2])) > 1e-10) distant.push(ia, ib, ic);
      }
    } else for (let i = 0; i < count; i += 3) {
      const ia = vertex + (I ? I.getX(i) : i), ib = vertex + (I ? I.getX(i + 1) : i + 1), ic = vertex + (I ? I.getX(i + 2) : i + 2);
      full[i] = ia; full[i + 1] = ib; full[i + 2] = ic;
      a.fromBufferAttribute(P, ia); b.fromBufferAttribute(P, ib); c.fromBufferAttribute(P, ic);
      if (b.sub(a).cross(c.sub(a)).lengthSq() > 1e-10) light.push(ia, ib, ic);
      if (farDetail) {
        a.fromBufferAttribute(hi.attributes.position, ia).divideScalar(farGrid).round().multiplyScalar(farGrid);
        b.fromBufferAttribute(hi.attributes.position, ib).divideScalar(farGrid).round().multiplyScalar(farGrid);
        c.fromBufferAttribute(hi.attributes.position, ic).divideScalar(farGrid).round().multiplyScalar(farGrid);
        if (b.sub(a).cross(c.sub(a)).lengthSq() > 1e-10) distant.push(ia, ib, ic);
      }
    }
    // 細い柵が格子へ潰れすぎる場合は、輪郭を保つ元の面を選ぶ。
    const usable = light.length >= count * 0.2 && light.length < count * 0.95;
    src.computeBoundingBox(); src.computeBoundingSphere();
    const middle = usable ? Uint32Array.from(light) : full;
    // 細い杭や横木を失う区画は、遠くでも元の輪郭を残す。
    const farUsable = farDetail && distant.length >= count * 0.2 && distant.length < middle.length;
    const farIndices = farUsable ? Uint32Array.from(distant) : middle;
    if (faceCull) {
      // K214：面の束は初めて使う時に作る（支度で全部の区画の近・中・遠の三組を作ると小谷で 0.7 秒）。使わない組は支度の後に少しずつ作る
      faceArgs.set(full, 0); fgJobs.push({ list: full, grid: 0 });
      if (middle !== full) { faceArgs.set(middle, grid); fgJobs.push({ list: middle, grid }); }
      if (farIndices !== middle) { faceArgs.set(farIndices, farGrid); fgJobs.push({ list: farIndices, grid: farGrid }); }
    }
    ranges.push({ full, light: middle, distant: farIndices,
      box: src.boundingBox.clone().expandByScalar(farGrid + 3), sphere: src.boundingSphere.clone(),
      vertex, vertices: src.attributes.position.count, far: null });
    vertex += src.attributes.position.count;
  }
  // K733（kaito 11/27「負荷を分散」）：まだ使っていない面の束は別の芯（fg_worker.js）で作り、答えを待ちの表へ入れる。
  //   前は主の糸で 3ms ずつ作り、設楽原では戦の一分過ぎまで一コマ 0.65ms ほどを取っていた。答えは同じ数。Worker が無い・落ちた時は前のまま
  const HPA = hi.attributes.position;
  const sent = fgJobs.length && !HPA.isInterleavedBufferAttribute && !HPA.normalized && HPA.itemSize === 3 && HPA.array instanceof Float32Array &&
    fgWorkerSend(HPA.array, faceCell, normalStep, fgJobs, (list, G) => {
      if (G && FGW.check) { const M = staticFaceGroups(list, hi.attributes.position, faceArgs.get(list), faceCell, normalStep); FGW.checked++;   // ?fgw=check：主の糸の答えと一つずつ照らす
        const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i] || (x !== x && b[i] !== b[i]));
        if (M.n !== G.n || !same(M.F, G.F) || !same(M.start, G.start) || !same(M.idx, G.idx) || !same(M.axis, G.axis)) FGW.bad++; }
      // 12/12 F18（重さ d11）：別の芯の答えは { ...G } で広げて作り、主の糸の compactFaceGroups の答えと物の形（隠れた型）が違った。
      //   毎コマの put が二つの形を見て最適化が外れ（wrong map）、数の箱（Math.hypot の答えなど）を作っていた。同じ鍵を同じ順で並べて同じ形にする（中身は同じ）。既定入り（?f18fg=0 で前）
      if (G) { if (!faceCache.has(list)) faceCache.set(list, F18FG ? { n: G.n, F: G.F, start: G.start, idx: G.idx, axis: G.axis, pass: new Int8Array(G.n).fill(-1), hid: new Uint8Array(G.n), kc: K1225CB ? new Uint8Array(G.n) : null } : { ...G, pass: new Int8Array(G.n).fill(-1), hid: new Uint8Array(G.n), kc: K1225CB ? new Uint8Array(G.n) : null }); }
      else if (!faceCache.has(list)) { FG_IDLE.push([fg, list, world]); fgIdleKick(); }
    });
  if (!sent) for (const j of fgJobs) FG_IDLE.push([fg, j.list, world]);
  fgIdleKick();
  // 頂点は区画の遠さが変わる時だけ写す。二組を並べず、携帯の素材の容量を抑える。
  const packed = lo;
  const indices = new Uint32Array(ranges.reduce((n, r) => n + r.full.length, 0));
  packed.setIndex(new THREE.BufferAttribute(indices, 1).setUsage(THREE.DynamicDrawUsage));
  const sendIx = spanSender(packed.index);   // 変わった所だけを送る口（?k1225ixr=0 では無し＝前の通り丸ごと）
  packed.computeBoundingSphere(); mesh.geometry = packed;
  // 遠近の形の入れ替え（setFar）は元の範囲の中で頂点を動かすだけ。視点の当たりが三十万頂点の範囲を毎回測り直さない（小谷で一コマ二百ミリ秒。11/1）
  packed.userData.boundsFixed = true;
  (world.buildingDetails || (world.buildingDetails = [])).push({ hi, lo: packed });
  const cameraPos = new THREE.Vector3(), nearest = new THREE.Vector3(), frustum = new THREE.Frustum(), pm = new THREE.Matrix4();
  const lastPos = new THREE.Vector3(Infinity, Infinity, Infinity), lastDir = new THREE.Vector3(), direction = new THREE.Vector3();
  const detailNear = world.def.distantDetailNear ?? 50;
  const detailFar = world.def.distantDetailFar ?? Infinity;
  // 束にする前の部品の囲みで測る。近い柵と門は残し、遠くの小部品だけを省く。
  const smallPart = (r, shadow = false) => {
    if (!world.def.distantPartCull) return false;
    const d2 = r.sphere.center.distanceToSquared(cameraPos);
    return d2 > 28 * 28 && r.sphere.radius ** 2 < d2 * (shadow ? 0.02 ** 2 : 0.008 ** 2);
  };
  let lastCamera = null, lastProjection = 0;
  // 画面の描き込み（m）と影の描き込み（s）で入る区画が違う。影は本人の回りの影の箱に入る区画だけを描く
  //   （前は画面に入る城の全部を影でも描いていた）。索引を「画面だけ・両方・影だけ」の順に並べ、描く範囲だけを替える
  const onM = new Uint8Array(ranges.length), onS = new Uint8Array(ranges.length), lastSh = new THREE.Matrix4();
  const shadowDirection = new THREE.Vector3();
  const mainFrustum = new THREE.Frustum(), shadowFrustum = new THREE.Frustum();
  const lastMainMatrix = new THREE.Matrix4();
  let shadowSide = THREE.DoubleSide, parallelShadow = false;
  let mainN = 0, shStart = 0, shN = 0, dirty = true, shFirst = true;
  // K1225CB：区画ごとの当て所（選んだ時の視点の位置）・動いてよい距離・使い回す答え。kc の印＝1 表向き（余裕つき）・2 山陰を見た・4 山陰に隠れる・8 影の向きに合う
  const cbOn = !!K1225CB && !!faceCull && faceCell > 0;
  const cbA = cbOn ? new Float64Array(ranges.length * 3).fill(NaN) : null;
  const cbR2 = cbOn ? new Float64Array(ranges.length) : null, cbRe = cbOn ? new Float64Array(ranges.length) : null;
  const cbRT = cbOn ? new Uint8Array(ranges.length) : null;       // 区画まるごとの山陰：0 まだ・1 見える・2 隠れる
  const cbG = cbOn ? new Array(ranges.length).fill(null) : null;  // kc を作った面の組（遠近で組が替われば作り直す）
  const cbSh = cbOn ? new Int32Array(ranges.length).fill(-1) : null;
  const cbPM = cbOn ? new Float64Array(24) : null, cbPS = cbOn ? new Float64Array(24) : null;
  const cbEx = cbOn && CBK ? new Uint8Array(ranges.length) : null;   // 照らし（?k1225cb=check）：前の式での区画の入り
  // 答えの寿命（選び直しの回数で 24〜47 回）：視点が当て所の近くで揺れ続けても、古い答えを持ち続けない。視点が止まったら（同じ行列が続いたら）今の位置で一度だけ選び直し、前の式と同じ答えにそろえる
  const cbAt = cbOn ? new Int32Array(ranges.length) : null, cbLife = cbOn ? new Uint8Array(ranges.length) : null;
  let cbShEpoch = 0, cbTick = 0, cbRest = 0, cbSettled = false, cbRestN = 3;
  if (cbOn) { const k = cbSeed++, seed = k * 0.37; cbRestN = 3 + (k % 6) * 2; for (let j = 0; j < ranges.length; j++) { const u = (seed + j * 0.6180339887) % 1, rho = CB_RHO * (0.55 + 0.45 * u); cbR2[j] = rho * rho; cbRe[j] = rho * 1.01 + 0.001; cbLife[j] = 24 + ((u * 977) % 24 | 0); } }
  // 当て所から e m 動いた視点でも「隠れる」と言える時だけ隠す：視線の途中の点は視点の動きの (1-t) 倍だけずれるので、物の幅と上端を 3e 広げて同じ九点で見る（t は 1/4 から）。
  //   近い物を隠さない決め（半径+37m）は、半径を e 足して同じ向きに倒す
  const cbHid = (j, cx, cy, cz, rad, x0, y0, z0, x1, y1, z1) => {
    const e = cbRe[j], a = j * 3;
    _cbSphere.center.set(cx, cy, cz); _cbSphere.radius = rad + e;
    _cbBox.min.set(x0 - 3 * e, y0, z0 - 3 * e); _cbBox.max.set(x1 + 3 * e, y1 + 3 * e, z1 + 3 * e);
    if (!world.terrainHidden(cbA[a], cbA[a + 1], cbA[a + 2], _cbSphere, _cbBox)) return false;
    // 広げた九点が全部塞がっていても、元の九点が地面の切れ目に当たる時がある。当て所そのものでは前の式（同じ球・同じ囲み）でも隠れる時だけ隠す
    _cbSphere.radius = rad; _cbBox.min.set(x0, y0, z0); _cbBox.max.set(x1, y1, z1);
    return world.terrainHidden(cbA[a], cbA[a + 1], cbA[a + 2], _cbSphere, _cbBox);
  };
  // 小谷と設楽原は場面の転送前に全束を準備するため、隠した束も次の視点で戻せる。
  // 面数ゼロの描画も一回に数えられるので、画面にも影にも不要な束は送らない。
  const drawVisibility = () => {
    // 影の範囲はこの後に決まるため、影を落とす束は空でも残す。
    if (beforeDraw) {
      mesh.visible = mainN > 0 || mesh.castShadow;
      mesh.userData.materialViewHidden = !mesh.visible;
    }
  };
  // 壊れた一区画だけ元の形へ戻す。残る城の区画の省略と遠景の形は保つ。
  mesh.userData.refreshMaterialPart = (id) => {
    const r = ranges[id], first = r.vertex * 3, end = first + r.vertices * 3;
    r.changed = true; r.far = 0;
    if (cbOn) { cbRT[id] = 0; cbG[id] = null; }
    r.box.makeEmpty();
    for (let k = first; k < end; k += 3) {
      a.fromArray(hi.attributes.position.array, k); r.box.expandByPoint(a);
      for (let axis = 0; axis < 3; axis++) {
        P.array[k + axis] = hi.attributes.position.array[k + axis];
        packed.attributes.normal.array[k + axis] = hi.attributes.normal.array[k + axis];
      }
    }
    r.box.expandByScalar(farGrid + 3); r.box.getBoundingSphere(r.sphere);
    P.needsUpdate = true; packed.attributes.normal.needsUpdate = true;
    // 11/28 K564（cloud-12・設楽原の写しで 4倍遅く 2.3ms）：柵が傾く・壊れるたびに束の全部の頂点で囲みを測り直していた。
    //   区画の囲み（r.box・r.sphere）を足すだけにする（範囲は縮めない＝見切りが少し甘くなるだけで消えない。write と同じ決め）
    if (packed.boundingBox) packed.boundingBox.union(r.box); else packed.computeBoundingBox();
    if (packed.boundingSphere) packed.boundingSphere.union(r.sphere); else packed.computeBoundingSphere();
    mesh.geometry = packed; lastCamera = null; shFirst = true; dirty = true;
  };
  const setFar = (r) => {
    if (r.changed) return false;
    r.box.clampPoint(cameraPos, nearest);
    const d2 = cameraPos.distanceToSquared(nearest);
    const near = r.far ? Math.max(0, detailNear - 5) : detailNear;
    const farNear = r.far === 2 ? Math.max(0, detailFar - 5) : detailFar;
    const far = farDetail && d2 > farNear * farNear ? 2 : d2 > near * near ? 1 : 0;
    if (far === r.far) return false;
    const distant = far === 2 && r.distant !== r.light;
    // 格子へ寄せた座標の全城分の写しは持たず、遠さを切り替える区画だけ計算する。
    const source = hi.attributes.position.array;
    const snapGrid = SHARE_POS ? 0 : distant ? farGrid : far && r.light !== r.full ? grid : 0;   // 携帯は元の形を共にするので寄せない（間引いた面の組だけ替える）
    const first = r.vertex * 3, end = first + r.vertices * 3;
    if (!SHARE_POS) for (let k = first; k < end; k++) P.array[k] = snapGrid ? Math.round(source[k] / snapGrid) * snapGrid : source[k];
    r.far = far;
    return true;
  };
  const pack = () => {
    dirty = false;
    if (cbOn) { cbPlanes(mainFrustum, cbPM); cbPlanes(shadowFrustum, cbPS); }
    let n = 0, changed = false, cLo = -1, cHi = -1;   // cLo〜cHi：この詰め直しで変わった索引の範囲（n は増える一方なので、最初と最後を覚えるだけ）
    const write = (list) => { for (let k = 0; k < list.length; k++, n++) if (indices[n] !== list[k]) { indices[n] = list[k]; changed = true; if (cLo < 0) cLo = n; cHi = n; } };
    const writeRange = (list, from, to) => { for (let k = from; k < to; k++, n++) if (indices[n] !== list[k]) { indices[n] = list[k]; changed = true; if (cLo < 0) cLo = n; cHi = n; } };
    const cbCheck = !CBK ? null : (j, G, gi, main, shadow) => {
      const F = G.F, o = gi * FG.K, ax = G.axis[gi];
      const dx = lastPos.x - F[o + 6], dy = lastPos.y - F[o + 7], dz = lastPos.z - F[o + 8];
      const distance = Math.hypot(dx, dy, dz), margin = F[o + 9];
      const nx = F[o + 13], ny = F[o + 14], nz = F[o + 15];
      const component = ax === 0 ? dx : ax === 1 ? dy : dz, cone = nx * dx + ny * dy + nz * dz;
      const plane = nx * lastPos.x + ny * lastPos.y + nz * lastPos.z - F[o + 16];
      const allowance = F[o + 17] * (distance + margin) + 0.002;
      const fx = lastPos.x - F[o + 18], fy = lastPos.y - F[o + 19], fz = lastPos.z - F[o + 20];
      const faceUpper = F[o + 21] + fx * (fx >= 0 ? F[o + 25] : F[o + 22]) + fy * (fy >= 0 ? F[o + 26] : F[o + 23]) + fz * (fz >= 0 ? F[o + 27] : F[o + 24]);
      const sine = F[o + 11], coneSine = F[o + 12];
      const inM = mainFrustum.intersectsBox(fgBox(G, gi));
      const hid = !!world.def.staticTerrainCull && inM && world.terrainHidden(lastPos.x, lastPos.y, lastPos.z, fgSphere(G, gi), fgBox(G, gi));
      const oldMain = !!cbEx[j] && !hid && inM && component * F[o + 10] >= -sine * distance - margin && cone >= -coneSine * distance - margin && plane >= -allowance && faceUpper >= -0.002;
      const facing = -(nx * shadowDirection.x + ny * shadowDirection.y + nz * shadowDirection.z);
      const sx = -shadowDirection.x, sy = -shadowDirection.y, sz = -shadowDirection.z;
      const shadowMin = sx * (sx >= 0 ? F[o + 22] : F[o + 25]) + sy * (sy >= 0 ? F[o + 23] : F[o + 26]) + sz * (sz >= 0 ? F[o + 24] : F[o + 27]);
      const shadowMax = sx * (sx >= 0 ? F[o + 25] : F[o + 22]) + sy * (sy >= 0 ? F[o + 26] : F[o + 23]) + sz * (sz >= 0 ? F[o + 27] : F[o + 24]);
      const oldShadow = !!onS[j] && shadowFrustum.intersectsBox(fgBox(G, gi)) && (!parallelShadow || shadowSide === THREE.DoubleSide ||
        (shadowSide === THREE.BackSide ? facing <= coneSine + 0.02 && shadowMin <= 0.02 : facing >= -coneSine - 0.02 && shadowMax >= -0.02));
      const c = G.start[gi + 1] - G.start[gi];
      CBK.groups++; if (main) CBK.idxNew += c; if (oldMain) CBK.idxOld += c;
      if (oldMain && !main) { CBK.badM++; if (!(G.kc[gi] & 1)) CBK.badF++; else if (G.kc[gi] & 4) CBK.badT++; }
      if (cbIn(cbPM, F, o) !== inM) CBK.badI++;
      if (main && !oldMain) CBK.extraM++;
      if (oldShadow && !shadow) CBK.badS++; if (shadow && !oldShadow) CBK.extraS++;
    };
    const put = (j, pass) => {
      const r = ranges[j], chosen = r.far === 2 ? r.distant : r.far ? r.light : r.full;
      if (!faceCull || r.changed) {
        if ((onM[j] ? (onS[j] ? 1 : 0) : 2) === pass) write(chosen);
        return;
      }
      const G = fg(chosen), F = G.F;
      const perspective = lastCamera?.isPerspectiveCamera;
      if (cbOn && perspective) {
        const kc = G.kc, gn = G.n, K = FG.K, P = G.pass, mOn = onM[j], sOn = onS[j];
        if (pass === 0 || !mOn) {
          if (cbG[j] !== G) {
            // 裏向きの四つの判定（前の式と同じ量）を、当て所で、視点が e m 動いた時の上限まで緩めて一度だけ
            const a3 = j * 3, px = cbA[a3], py = cbA[a3 + 1], pz = cbA[a3 + 2], e = cbRe[j], AX = G.axis;
            for (let gi = 0, o = 0; gi < gn; gi++, o += K) {
              const dx = px - F[o + 6], dy = py - F[o + 7], dz = pz - F[o + 8];
              const distance = Math.sqrt(dx * dx + dy * dy + dz * dz), margin = F[o + 9];
              const nx = F[o + 13], ny = F[o + 14], nz = F[o + 15], sine = F[o + 11], coneSine = F[o + 12], spread = F[o + 17];
              const ax = AX[gi], component = ax === 0 ? dx : ax === 1 ? dy : dz;
              const fx = px - F[o + 18], fy = py - F[o + 19], fz = pz - F[o + 20];
              const lx = Math.max(Math.abs(F[o + 22]), Math.abs(F[o + 25])), ly = Math.max(Math.abs(F[o + 23]), Math.abs(F[o + 26])), lz = Math.max(Math.abs(F[o + 24]), Math.abs(F[o + 27]));
              kc[gi] = component * F[o + 10] >= -sine * distance - margin - e * (1 + sine)
                && nx * dx + ny * dy + nz * dz >= -coneSine * distance - margin - e * (1 + coneSine)
                && nx * px + ny * py + nz * pz - F[o + 16] >= -(spread * (distance + margin) + 0.002) - e * (1 + spread)
                && F[o + 21] + fx * (fx >= 0 ? F[o + 25] : F[o + 22]) + fy * (fy >= 0 ? F[o + 26] : F[o + 23]) + fz * (fz >= 0 ? F[o + 27] : F[o + 24]) >= -0.002 - e * Math.sqrt(lx * lx + ly * ly + lz * lz) ? 1 : 0;
            }
            cbG[j] = G; cbSh[j] = -1; if (CBK) CBK.front += gn;
          }
          if (sOn && cbSh[j] !== cbShEpoch) {
            // 影の向き（平行光）は光の向きが変わるまで同じ。前の式のまま一度だけ
            const any = !parallelShadow || shadowSide === THREE.DoubleSide, back = shadowSide === THREE.BackSide;
            const sx = -shadowDirection.x, sy = -shadowDirection.y, sz = -shadowDirection.z;
            for (let gi = 0, o = 0; gi < gn; gi++, o += K) {
              let ok = any;
              if (!ok) {
                const facing = -(F[o + 13] * shadowDirection.x + F[o + 14] * shadowDirection.y + F[o + 15] * shadowDirection.z);
                if (back) ok = facing <= F[o + 12] + 0.02 && sx * (sx >= 0 ? F[o + 22] : F[o + 25]) + sy * (sy >= 0 ? F[o + 23] : F[o + 26]) + sz * (sz >= 0 ? F[o + 24] : F[o + 27]) <= 0.02;
                else ok = facing >= -F[o + 12] - 0.02 && sx * (sx >= 0 ? F[o + 25] : F[o + 22]) + sy * (sy >= 0 ? F[o + 26] : F[o + 23]) + sz * (sz >= 0 ? F[o + 27] : F[o + 24]) >= -0.02;
              }
              kc[gi] = ok ? kc[gi] | 8 : kc[gi] & 247;
            }
            cbSh[j] = cbShEpoch;
          }
          const terr = !!world.def.staticTerrainCull;
          for (let gi = 0, o = 0; gi < gn; gi++, o += K) {
            let k = kc[gi], main = false;
            if (mOn && (k & 1) && cbIn(cbPM, F, o)) {
              if (terr) {
                // 山陰は、表向きで視野に入った束だけ、当て所ごとに一度だけ見る
                if (!(k & 2)) { k |= cbHid(j, F[o + 6], F[o + 7], F[o + 8], F[o + 9], F[o], F[o + 1], F[o + 2], F[o + 3], F[o + 4], F[o + 5]) ? 6 : 2; kc[gi] = k; if (CBK) CBK.terr++; }
                main = !(k & 4);
              } else main = true;
            }
            const shadow = !!sOn && (k & 8) !== 0 && cbIn(cbPS, F, o);
            P[gi] = main ? (shadow ? 1 : 0) : shadow ? 2 : -1;
            if (CBK) cbCheck(j, G, gi, main, shadow);
          }
        }
        for (let gi = 0; gi < gn; gi++) if (P[gi] === pass) writeRange(G.idx, G.start[gi], G.start[gi + 1]);
        return;
      }
      for (let gi = 0; gi < G.n; gi++) {
        // 画面だけ・両方・影だけの三巡で、同じ面の判定を繰り返さない。
        // 画面の区画は最初の巡回、影だけの区画は最後の巡回で一度だけ選ぶ。
        if (pass === 0 || !onM[j]) {
          const o = gi * FG.K, ax = G.axis[gi];
          const dx = lastPos.x - F[o + 6], dy = lastPos.y - F[o + 7], dz = lastPos.z - F[o + 8];
          const distance = perspective ? Math.hypot(dx, dy, dz) : 1;
          // 囲みは格子への寄せと半メートルの視点移動を含む。
          const margin = perspective ? F[o + 9] : 0.02;
          const nx = F[o + 13], ny = F[o + 14], nz = F[o + 15];
          const component = perspective ? (ax === 0 ? dx : ax === 1 ? dy : dz) : -lastDir.getComponent(ax);
          const cone = perspective ? nx * dx + ny * dy + nz * dz : -(nx * lastDir.x + ny * lastDir.y + nz * lastDir.z);
          // 基準面からの位置と法線の差の上限で、全三角が確実に裏になる束だけを外す（薄い柵や壁の裏まで送らない）。
          const plane = nx * lastPos.x + ny * lastPos.y + nz * lastPos.z - F[o + 16];
          const allowance = F[o + 17] * (distance + margin) + (faceCell ? 0.002 : 0.6);
          const fx = lastPos.x - F[o + 18], fy = lastPos.y - F[o + 19], fz = lastPos.z - F[o + 20];
          const faceUpper = F[o + 21] + fx * (fx >= 0 ? F[o + 25] : F[o + 22])
            + fy * (fy >= 0 ? F[o + 26] : F[o + 23])
            + fz * (fz >= 0 ? F[o + 27] : F[o + 24]);
          const sine = F[o + 11], coneSine = F[o + 12];
          const main = onM[j] && !G.hid[gi] && (!faceCell || mainFrustum.intersectsBox(fgBox(G, gi))) && component * F[o + 10] >= -sine * distance - margin && cone >= -coneSine * distance - margin && (!perspective || plane >= -allowance && faceUpper >= -(faceCell ? 0.002 : 0.6));
          // 平行光の影だけ、深度材質が元々描かない向きの面を送らない。影でも実際の法線の上下限を使う。
          const facing = -(nx * shadowDirection.x + ny * shadowDirection.y + nz * shadowDirection.z);
          const sx = -shadowDirection.x, sy = -shadowDirection.y, sz = -shadowDirection.z;
          const shadowMin = sx * (sx >= 0 ? F[o + 22] : F[o + 25])
            + sy * (sy >= 0 ? F[o + 23] : F[o + 26])
            + sz * (sz >= 0 ? F[o + 24] : F[o + 27]);
          const shadowMax = sx * (sx >= 0 ? F[o + 25] : F[o + 22])
            + sy * (sy >= 0 ? F[o + 26] : F[o + 23])
            + sz * (sz >= 0 ? F[o + 27] : F[o + 24]);
          const shadow = onS[j] && (!faceCell || shadowFrustum.intersectsBox(fgBox(G, gi))) && (!parallelShadow || shadowSide === THREE.DoubleSide ||
            (shadowSide === THREE.BackSide ? facing <= coneSine + 0.02 && shadowMin <= 0.02 : facing >= -coneSine - 0.02 && shadowMax >= -0.02));
          G.pass[gi] = main ? (shadow ? 1 : 0) : shadow ? 2 : -1;
        }
        if (G.pass[gi] === pass) writeRange(G.idx, G.start[gi], G.start[gi + 1]);
      }
    };
    for (let j = 0; j < ranges.length; j++) if (onM[j]) put(j, 0);
    shStart = n;
    for (let j = 0; j < ranges.length; j++) if (onM[j] && onS[j]) put(j, 1);
    mainN = n;
    for (let j = 0; j < ranges.length; j++) if (onS[j]) put(j, 2);
    shN = n - shStart;
    if (changed) { if (sendIx) sendIx(cLo, cHi); else packed.index.needsUpdate = true; }
  };
  mesh.onBeforeShadow = (renderer, object, camera, shadowCamera) => {
    if (!world.def.distantMaterialBatch) return;
    // 専用の深度材質は独自の面指定を持てるので、元の面を全て渡す。
    const parallel = shadowCamera.isOrthographicCamera && !mesh.customDepthMaterial && !mesh.customDistanceMaterial;
    const side = mesh.material.shadowSide ?? (renderer.shadowMap.type === THREE.VSMShadowMap ? mesh.material.side :
      mesh.material.side === THREE.FrontSide ? THREE.BackSide : mesh.material.side === THREE.BackSide ? THREE.FrontSide : THREE.DoubleSide);
    shadowCamera.getWorldDirection(direction);
    if (parallel !== parallelShadow || side !== shadowSide || direction.distanceToSquared(shadowDirection) > 1e-12) {
      parallelShadow = parallel; shadowSide = side; shadowDirection.copy(direction); dirty = true; cbShEpoch++;
    }
    pm.multiplyMatrices(shadowCamera.projectionMatrix, shadowCamera.matrixWorldInverse);
    if (shFirst || !pm.equals(lastSh)) {
      shFirst = false; lastSh.copy(pm); frustum.setFromProjectionMatrix(pm);
      shadowFrustum.setFromProjectionMatrix(pm); if (faceCell) dirty = true;
      camera.getWorldPosition(cameraPos);
      let moved = false;
      for (let j = 0; j < ranges.length; j++) {
        const on = parts[j].visible && !smallPart(ranges[j], true) && frustum.intersectsBox(ranges[j].box) ? 1 : 0;
        if (on !== onS[j]) { onS[j] = on; dirty = true; }
        if (!beforeDraw && on && !onM[j] && setFar(ranges[j])) { moved = true; dirty = true; }
      }
      if (moved) { if (K1225IXR && SHARE_POS) IXR_STAT.posSkip++; else P.needsUpdate = true; }
    }
    // 転送前に準備する戦は、影の向きと範囲の変更も次の転送へまとめる。
    // ここで詰め直すと、転送済みの索引と描く範囲が食い違う。
    if (dirty && !beforeDraw) pack();
    packed.setDrawRange(shStart, shN);
  };
  const prepareDraw = (renderer, scene, camera) => {
    if (!world.def.distantMaterialBatch) { mesh.geometry = hi; return; }
    mesh.geometry = packed;
    camera.getWorldPosition(cameraPos); camera.getWorldDirection(direction);
    const projection = camera.projectionMatrix.elements[0];
    pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const sameView = faceCell ? pm.equals(lastMainMatrix) : cameraPos.distanceToSquared(lastPos) < 0.25
      && direction.dot(lastDir) > 0.99995 && projection === lastProjection;
    if (lastCamera === camera && sameView) {
      if (!(cbOn && !cbSettled && ++cbRest >= cbRestN)) { if (dirty) pack(); packed.setDrawRange(0, mainN); drawVisibility(); return; }
      cbSettled = true; cbA.fill(NaN);   // K1225CB：視点が止まった。当て所を今の位置へ移して選び直す（下へ続く）
    } else cbSettled = false;
    cbRest = 0; cbTick++;
    lastCamera = camera; lastPos.copy(cameraPos); lastDir.copy(direction); lastProjection = projection;
    lastMainMatrix.copy(pm);
    if (faceCull) dirty = true;
    pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm);
    mainFrustum.setFromProjectionMatrix(pm);
    let moved = false;
    const cb = cbOn && camera.isPerspectiveCamera;
    for (let j = 0; j < ranges.length; j++) {
      const r = ranges[j];
      // 横に長い塀の半径を高さに足さず、実際の上端まで山陰の部品だけを外す。
      let on;
      if (cb) {
        on = parts[j].visible && !smallPart(r) && frustum.intersectsBox(r.box) ? 1 : 0;
        if (on) {
          // K1225CB：視点が当て所から離れたら、この区画の答え（山陰・裏向き）を捨てて当て所を今の位置へ
          const a = j * 3, ex = cameraPos.x - cbA[a], ey = cameraPos.y - cbA[a + 1], ez = cameraPos.z - cbA[a + 2];
          if (!(ex * ex + ey * ey + ez * ez <= cbR2[j]) || cbTick - cbAt[j] > cbLife[j]) { cbA[a] = cameraPos.x; cbA[a + 1] = cameraPos.y; cbA[a + 2] = cameraPos.z; cbAt[j] = cbTick; cbRT[j] = 0; cbG[j] = null; }
          if (!cbRT[j]) { const b = r.box, c = r.sphere.center; cbRT[j] = cbHid(j, c.x, c.y, c.z, r.sphere.radius, b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z) ? 2 : 1; if (CBK) CBK.rterr++; }
          if (cbRT[j] === 2) on = 0;
        }
        if (cbEx) {
          const was = parts[j].visible && !smallPart(r) && frustum.intersectsBox(r.box) && !world.terrainHidden(cameraPos.x, cameraPos.y, cameraPos.z, r.sphere, r.box) ? 1 : 0;
          cbEx[j] = was; CBK.ranges++; if (was && !on) CBK.badR++; if (on && !was) CBK.extraR++;
        }
      } else on = parts[j].visible && !smallPart(r) && frustum.intersectsBox(r.box) && !(camera.isPerspectiveCamera && world.terrainHidden(cameraPos.x, cameraPos.y, cameraPos.z, r.sphere, r.box)) ? 1 : 0;
      if (on !== onM[j]) { onM[j] = on; dirty = true; }
      if (on && setFar(r)) { moved = true; dirty = true; }
      // 長い塀の一端が見えていても、山腹の裏の区画は画面へ送らない。
      // 影の範囲は別に保つ。視点を替えた時だけ調べ、詰め直しの三巡で使い回す。
      if (!cb && on && faceCull && !r.changed && world.def.staticTerrainCull) {
        const chosen = r.far === 2 ? r.distant : r.far ? r.light : r.full;
        const G = fg(chosen);
        for (let gi = 0; gi < G.n; gi++) G.hid[gi] = camera.isPerspectiveCamera
          && mainFrustum.intersectsBox(fgBox(G, gi)) && world.terrainHidden(cameraPos.x, cameraPos.y, cameraPos.z, fgSphere(G, gi), fgBox(G, gi)) ? 1 : 0;
      }
    }
    if (dirty) pack();
    packed.setDrawRange(0, mainN);
    drawVisibility();
    if (moved) { if (K1225IXR && SHARE_POS) IXR_STAT.posSkip++; else P.needsUpdate = true; }
  };
  if (beforeDraw) {
    (world.materialDrawPreparers || (world.materialDrawPreparers = [])).push(prepareDraw);
    // 画面と影を描く時は、同じ転送で確定した範囲だけを切り替える。
    mesh.onBeforeRender = () => { packed.setDrawRange(0, mainN); };
  } else mesh.onBeforeRender = prepareDraw;
}

// iPhone の静止物。同じ形と材質をそのまま共有し、増やすのは配置の行列だけ。
// 当たりは描画と別の箱に控える。戸口を塞がないよう、箱は元の部品ごとに持つ。
export function* staticPropInstances(items, material) {
  const geometry = items[0].geometry;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const mesh = new THREE.InstancedMesh(geometry, material, items.length);
  const boxes = [];
  let ready = false;
  try {
    for (let i = 0; i < items.length; i++) {
      const o = items[i];
      mesh.setMatrixAt(i, o.matrixWorld);
      boxes.push(geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
      yield;
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox(); mesh.computeBoundingSphere();
    mesh.userData.staticCollisionBoxes = boxes;
    // 箱で絞ってから元の面で判定する。屋根の斜面・戸口・柵の隙間を保つ。
    mesh.raycast = function (raycaster, hits) {
      for (let i = 0; i < items.length; i++) {
        if (!raycaster.ray.intersectsBox(boxes[i])) continue;
        const first = hits.length;
        THREE.Mesh.prototype.raycast.call(items[i], raycaster, hits);
        for (let j = first; j < hits.length; j++) { hits[j].object = this; hits[j].instanceId = i; }
      }
    };
    // 影の距離処理が共有の形へ足した補助属性だけを返す。元の形と材質は捨てない。
    const dispose = mesh.dispose;
    mesh.dispose = function () {
      const state = this._nearShadow;
      if (state && geometry.attributes[state.key] === state.attribute) geometry.deleteAttribute(state.key);
      dispose.call(this);
    };
    ready = true;
    return mesh;
  } finally {
    if (!ready) mesh.dispose();
  }
}

// 静止した小道具も材質ごとの束へ。元の形と行列を保ち、壊れた時は呼び手が元へ戻す。
// 作成を小分けにし、大量の幟の竿や床几でも一コマへ転送を集中させない。
export function* staticPropBatch(items, material) {
  let vertices = 0, indices = 0;
  for (const o of items) {
    vertices += o.geometry.attributes.position.count;
    indices += o.geometry.index?.count || o.geometry.attributes.position.count;
  }
  const mesh = new THREE.BatchedMesh(items.length, vertices, indices, material);
  let ready = false;
  try {
    // 影の初回に全ての囲みを new・計算しない。形を転送する小分けの枠で支度する。
    // この束は場面の直下へ単位行列で置くので、部品の行列がそのまま世界の行列になる。
    const shadowParts = [];
    for (const o of items) {
      const id = mesh.addGeometry(o.geometry);
      mesh.setMatrixAt(id, o.matrixWorld);
      const sphere = new THREE.Sphere();
      mesh.getBoundingSphereAt(id, sphere).applyMatrix4(o.matrixWorld);
      shadowParts.push({ sphere, near: true });
      yield;
    }
    mesh.userData.staticShadowParts = shadowParts;
    // 画面と影はそれぞれのカメラで部品ごとに判定する。面や細部は削らない。
    mesh.userData.staticPartCount = items.length;
    mesh.perObjectFrustumCulled = true;
    mesh.sortObjects = false;
    mesh.computeBoundingBox(); mesh.computeBoundingSphere();
    mesh.frustumCulled = true;
    const hidden = [];
    mesh.onBeforeShadow = function (renderer, object, camera, shadowCamera, geometry, mat, group) {
      hidden.length = 0;
      const parts = this.userData.staticShadowParts;
      if (parts) for (let i = 0; i < parts.length; i++) {
        if (!parts[i].near && this.getVisibleAt(i)) { this.setVisibleAt(i, false); hidden.push(i); }
      }
      THREE.BatchedMesh.prototype.onBeforeRender.call(this, renderer, null, shadowCamera, geometry, mat, group);
    };
    mesh.onAfterShadow = function () {
      for (const id of hidden) this.setVisibleAt(id, true);
      hidden.length = 0;
    };
    // カメラの壁判定は元の形で受ける。場面から外した部品も行列は保持している。
    mesh.raycast = function (raycaster, hits) {
      for (const o of items) {
        const material = o.material, first = hits.length;
        o.material = this.material;
        try { THREE.Mesh.prototype.raycast.call(o, raycaster, hits); }
        finally { o.material = material; }
        for (let i = first; i < hits.length; i++) hits[i].object = this;
      }
    };
    ready = true;
    return mesh;
  } finally {
    if (!ready) { mesh.dispose(); }
  }
}
