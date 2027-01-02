// 静かな物の束（手 2・10/21）：戦の場面に置かれた動かない Mesh（木・建物・岩・柵など。兵の部品は除く）を、材質ごとに一つの BatchedMesh にまとめて描く。
//   一つずつ描いていた 200 前後の描く回数（影の分も）を材質の数へ減らす。元の Mesh は場面に残し（当たり・カメラの遮り・raycast は元のまま）、
//   層（layers）を 0 にして描かないだけ。LOD の子は毎コマ visible を写し、行列が変わった物（扉・崩れ）は 10 コマごとに見つけて元に戻す。
//   元の形の GPU の写しは返す（同じ形をほかで使っていなければ）。three r160 の BatchedMesh（影の深さの材質も batching に対応）。
import * as THREE from 'three';
import { MEM_TIGHT } from './settings.js';
import { weldExact } from './props_batch.js';
import { F11FREE, f11Free } from './f11_free.js';

const qs = typeof location !== 'undefined' ? location.search : '';
export const SBATCH = { on: !/[?&]sbatch=0/.test(qs), lean: !/[?&]sblean=0/.test(qs), pack: !/[?&]sbpack=0/.test(qs), minN: 6, maxVerts: MEM_TIGHT ? 300000 : 600000, stat: { groups: 0, meshes: 0, verts: 0, moved: 0, ms: 0, leanMB: 0, leanBack: 0, packMB: 0, posShareMB: 0 } };

// K675（JS の外・11/26 Sanae）：束に写した元の形（ほかで使っていない物）は、当たり（raycast）と大きさの見積もりに要る位置と番号だけを残し、
//   法線・uv・色などの配列は手放す（稲葉山で約31MB。iPhone・iPad は元の形を dispose する時に GPU から読み戻し、戦の間ずっと CPU に持っていた）。
//   配列に触った時（元の描き方へ戻す・ほかの物がこの形を描く・当たりで法線を読む）に、束のその形の取り分から写し戻す。束を捨てる前に残りも戻す。?sblean=0 で前の通り
function leanSource(g, e) {
  const r = e.bm._reservedRanges && e.bm._reservedRanges[e.id]; if (!r) return;
  for (const name in g.attributes) {
    if (name === 'position') continue;
    const a = g.attributes[name], dst = e.bm.geometry.attributes[name];
    if (!a || !dst || a.isInterleavedBufferAttribute || a._poolRef || a._sbLean || a.keepCpu || a.itemSize !== dst.itemSize) continue;
    const d = Object.getOwnPropertyDescriptor(a, 'array');
    let ctor, len;
    if (a._gpuRef) { ctor = a._gpuRef.ctor; len = a._gpuRef.len; }
    else if (d && 'value' in d && d.value) { ctor = d.value.constructor; len = d.value.length; }
    else continue;
    if (len !== a.count * a.itemSize || len * ctor.BYTES_PER_ELEMENT < 4096) continue;
    const src = { dst, start: r.vertexStart * a.itemSize, len, ctor, check: window.__sbCheck && d && d.value ? d.value.slice() : null };
    a._gpuRef = null; a._sbLean = src;
    Object.defineProperty(a, 'array', { configurable: true, enumerable: true,
      get() { return leanBack(this, null); },
      set(v) { this._sbLean = null; Object.defineProperty(this, 'array', { value: v, writable: true, configurable: true, enumerable: true }); } });
    if (d && 'value' in d) f11Free(d.value, 'lean');   // 12/19 F11（?f11free=1）：束から写し戻す道に替えた古い配列を、片付けを待たずに返す
    (e.bm._sbLeanList ||= []).push(a);
    SBATCH.stat.leanMB += len * ctor.BYTES_PER_ELEMENT / 1048576;
  }
}
// K675（稲葉山の15分・11/27 Sanae）：元の形の位置は当たり（raycast）とカメラの遮り（keepCpu）に要るので残すが、束にも同じ値の写しがある（addGeometry はそのまま写す）。
//   元の形の位置を束の配列のその形の取り分（subarray）に替え、同じ値を二つ持たない（稲葉山で約10MB）。値は同じ・束の作りも同じ。
//   iPhone は束の配列を GPU へ送った後に手放す（取り分を指す元の形が束の配列を掴み続ける）ので、束の位置のほとんど（85%以上）が元の形と同じ束だけ替える。
function shareable(a, dst, r) {
  if (!a || !dst || a.isInterleavedBufferAttribute || a.normalized || dst.normalized || a.itemSize !== dst.itemSize || a._gpuRef || a._poolRef || a._sbLean) return null;
  const d = Object.getOwnPropertyDescriptor(a, 'array'), dd = Object.getOwnPropertyDescriptor(dst, 'array');
  if (!d || !('value' in d) || !d.writable || !dd || !('value' in dd)) return null;
  const src = d.value, all = dd.value, start = r.vertexStart * a.itemSize, len = a.count * a.itemSize;
  if (!(src instanceof Float32Array) || !(all instanceof Float32Array) || src.length !== len || start + len > all.length || src.byteLength < 4096) return null;
  for (let i = 0; i < len; i += 97) if (src[i] !== all[start + i]) return null;   // 念のため（写した値と違えば替えない）
  return { a, view: all.subarray(start, start + len), by: src.byteLength };
}
function sharePositions(B, leanOf) {
  const per = new Map();
  for (const [g, e] of leanOf) { const r = e.bm._reservedRanges && e.bm._reservedRanges[e.id]; if (!r) continue;
    const s = shareable(g.attributes.position, e.bm.geometry.attributes.position, r); if (!s) continue;
    let L = per.get(e.bm); if (!L) per.set(e.bm, L = []); L.push(s); }
  for (const [bm, L] of per) {
    const tot = bm.geometry.attributes.position.array.byteLength, sum = L.reduce((n, s) => n + s.by, 0);
    if (sum < tot * 0.85) continue;
    if (F11FREE) bm.geometry.attributes.position._f11viewed = 1;   // 12/19 F11：元の形がこの配列の取り分を指す＝手放す時に置き場を返さない（main.js drop）
    for (const s of L) s.a.array = s.view;
    SBATCH.stat.posShareMB += sum / 1048576;
  }
}
// K675（稲葉山の15分・11/27 Sanae）：束の法線（小数3つ）と色（0〜1 の小数）を整数に詰める（GPU が 0〜1・−1〜1 の小数へ戻して読む）。
//   iPhone・iPad（MEM_TIGHT）は城の kit の束（props.js kitBatchMesh・K564）と同じ 8 ビット、ほかは 16 ビット。
//   頂点あたり 18（16 ビットは 12）バイト減る（稲葉山の束 約100万頂点で約17MB）。位置・uv・印は詰めない。
function packBatch(bm) {
  const g = bm.geometry;
  for (const name of ['normal', 'color']) {
    const a = g.attributes[name]; if (!a || a.isInterleavedBufferAttribute || a.normalized || a._gpuRef) continue;
    const d = Object.getOwnPropertyDescriptor(a, 'array'); if (!d || !('value' in d)) continue;
    const src = d.value; if (!(src instanceof Float32Array) || src.byteLength < 65536) continue;
    let out;
    if (name === 'normal') { const q = MEM_TIGHT ? 127 : 32767; out = MEM_TIGHT ? new Int8Array(src.length) : new Int16Array(src.length); for (let i = 0; i < src.length; i++) { const x = src[i]; out[i] = Math.round((x > 1 ? 1 : x < -1 ? -1 : x) * q); } }
    else { let ok = true; for (let i = 0; i < src.length; i++) { const x = src[i]; if (!(x >= 0 && x <= 1)) { ok = false; break; } } if (!ok) continue;
      const q = MEM_TIGHT ? 255 : 65535; out = MEM_TIGHT ? new Uint8Array(src.length) : new Uint16Array(src.length); for (let i = 0; i < src.length; i++) out[i] = Math.round(src[i] * q); }
    const na = new THREE.BufferAttribute(out, a.itemSize, true); na.setUsage(a.usage); na.name = a.name;
    g.setAttribute(name, na);
    SBATCH.stat.packMB += (src.byteLength - out.byteLength) / 1048576;
  }
}
// 束の配列（iPhone は GPU にだけある）から、その形の取り分を写し戻す。cache：束を捨てる時に同じ束の配列を一度だけ読む
// 12/12 JPjoy t72（稲葉山・影の焼き直し static_light で束でない元の形を描く時、形ごとに束の配列全部を GPU から読み戻していた＝
//   getBufferSubData が一コマに何十回で 100〜380ms の山）：cache の無い呼びも、同じコマの間は束ごとに一度だけ読む。?sblbc=0 で前。
const LB_FRAME = !/[?&]sblbc=0/.test(qs);
let _lbCache = null;
function leanBack(a, cache) {
  const s = a._sbLean; if (!s) return a.array;
  a._sbLean = null;
  if (!cache && LB_FRAME) { if (!_lbCache) { _lbCache = new Map(); setTimeout(() => { _lbCache = null; }, 0); } cache = _lbCache; }
  let all = cache && cache.get(s.dst);
  if (!all) {
    const go = globalThis.__gpuOnly;
    all = s.dst._gpuRef && go && go.readCopy ? go.readCopy(s.dst) : s.dst.array;
    if (cache) cache.set(s.dst, all);
  }
  const v = new s.ctor(s.len);
  if (all) { const part = all.subarray(s.start, s.start + s.len);
    // 詰めた束（packBatch：法線・色を整数に）からは、元の小数へ戻して写す
    if (s.dst.normalized && part.constructor !== s.ctor) { const k = part instanceof Int16Array ? 1 / 32767 : part instanceof Int8Array ? 1 / 127 : part instanceof Uint8Array ? 1 / 255 : 1 / 65535; for (let i = 0; i < part.length; i++) v[i] = Math.max(part[i] * k, -1); }
    else v.set(part); }
  Object.defineProperty(a, 'array', { value: v, writable: true, configurable: true, enumerable: true });
  SBATCH.stat.leanBack++;
  return v;
}

// 12/29 zenbu-v1（金ヶ崎の捨て俵が真っ黒な塊・K1756-77）：CPU の写しを手放した形（main.js gpuOnly）を新しい束へ写すと、仮の中身を書いて「束を初めて送る時に GPU の中で写す」予約（_f02pend）になる。
//   ここでは送る前に packBatch が法線・色を仮の中身から詰め直し、sbFinish が元の形を捨てて写す元の buffer も消すので、予約が果たされず色と法線が 0（真っ黒）のまま残った。
//   束へ写す間だけ束の属性に keepCpu（予約を使わず、元の中身を読んで写す）を立て、写し終えたら外す（束の配列は今まで通り送った後に手放す）。?v1kuro=0 で前
const V1KURO = !/[?&]v1kuro=0(&|$)/.test(qs);
const _m = new THREE.Matrix4();
function chainVisible(o, scene) {
  for (let p = o; p; p = p.parent) { if (!p.visible) return false; if (p === scene) return true; }
  return false;
}
function attrKey(g) {
  const names = Object.keys(g.attributes).sort();
  return names.map((n) => { const a = g.attributes[n]; return n + ':' + a.itemSize + ':' + (a.normalized ? 1 : 0) + ':' + (a._gpuRef ? a._gpuRef.ctor.name : a.array.constructor.name); }).join(',') + (g.index ? '+i' : '');
}
function candidate(o, mat) {
  if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || !o.visible) return false;
  if (!mat || Array.isArray(mat) || mat.transparent || !(mat.isMeshStandardMaterial || mat.isMeshLambertMaterial)) return false;
  if (Object.hasOwn(o, 'onBeforeRender') || Object.hasOwn(o, 'onAfterRender') || o.morphTargetInfluences || o.userData.lod || o.userData.noBatch) return false;
  const g = o.geometry;
  if (!g || !g.attributes.position || g.groups.length > 1 || g.attributes.position.count > 200000) return false;
  if (o.layers.mask !== 1 || o.renderOrder !== 0) return false;
  return true;
}

// 束の候補と、形ごとの使う数（場面を一度辿る）
function collectCands(rt) {
  const unitRoots = new Set(); for (const u of rt.army.units) if (u.mesh) unitRoots.add(u.mesh);
  const moving = new Set((rt.army.structs || []).map(s => s.mesh));
  const geoUse = new Map(), cands = [];
  const walk = (o) => {
    if (unitRoots.has(o) || moving.has(o) || o === rt.sbRoot || o.userData?.flag || o.userData?.noFreeze ||
      typeof o.userData?.open === 'function' || typeof o.userData?.fall === 'function') return;
    if (o.isMesh && o.geometry) geoUse.set(o.geometry, (geoUse.get(o.geometry) || 0) + 1);
    const mat = o.material;
    if (candidate(o, mat)) cands.push(o);
    for (const c of o.children) walk(c);
  };
  walk(rt.scene);
  return { cands, geoUse };
}
function weldUsers(cands) {
  const users = new Map();
  for (const o of cands) { const L = users.get(o.geometry); if (L) L.push(o); else users.set(o.geometry, [o]); }
  return users;
}
// K659 の一つの形のまとめ（替えた時 true）
function weldOne(g, L, geoUse) {
  if (g.index || L.length !== geoUse.get(g) || g.attributes.position.count < 64) return false;
  if (L.some((o) => o.geometry !== g)) return false;   // 分けてまとめる間に持ち主が形を替えた
  // keepCpu（当たり・カメラの遮りに CPU の位置を残す印）は替えた形の同じ名の属性へ写す
  let ok = true; const keep = []; for (const k in g.attributes) { const a = g.attributes[k]; if (a._gpuRef || a._poolRef || a._sbLean || !Object.getOwnPropertyDescriptor(a, 'array')?.writable) { ok = false; break; } if (a.keepCpu) keep.push(k); }
  if (!ok) return false;
  const n0 = g.attributes.position.count, w = weldExact(g);
  if (w === g) return false;
  for (const k of keep) if (w.attributes[k]) w.attributes[k].keepCpu = true;
  if (keep.length && w.index) w.index.keepCpu = true;
  w.boundingSphere = null; w.computeBoundingSphere();
  for (const o of L) o.geometry = w;
  geoUse.set(w, L.length);
  // 12/19 F11（?f11free=1）：溶接の前の形（もう場の誰も描かない）の配列は、読まれたら溶接した形から広げ直す道（同じ値＝溶接は全く同じ頂点だけを一つにする）に替え、
  //   古い配列は片付けを待たずに返す。当たり・カメラの遮りに使う印（keepCpu）の属性は触らない
  if (F11FREE) for (const k in g.attributes) {
    const a = g.attributes[k], d = Object.getOwnPropertyDescriptor(a, 'array'), wa = w.attributes[k];
    if (a.keepCpu || !wa || !d || !('value' in d) || !(d.value instanceof Float32Array)) continue;
    const old = d.value, s = a.itemSize, n = a.count;
    Object.defineProperty(a, 'array', { configurable: true, enumerable: true,
      get() { if (typeof window !== 'undefined' && window.__f11free) window.__f11free.weldBack = (window.__f11free.weldBack || 0) + 1; const src = wa.array, ix = w.index.array, out = new Float32Array(n * s); for (let i = 0; i < n; i++) { const j = ix[i] * s; for (let c = 0; c < s; c++) out[i * s + c] = src[j + c]; } Object.defineProperty(this, 'array', { value: out, writable: true, configurable: true, enumerable: true }); return out; },
      set(v) { Object.defineProperty(this, 'array', { value: v, writable: true, configurable: true, enumerable: true }); } });
    f11Free(old, 'weld');
  }
  SBATCH.stat.weldV = (SBATCH.stat.weldV || 0) + n0 - w.attributes.position.count;
  return true;
}
// 12/05 F19（全戦の引っかかり）：開戦 1.5 秒目の束作りの一コマが、iPhone の作りでは頂点のまとめ（weldExact）だけで束作りの約 2/3 を占め、
//   多くの戦で一番長いコマ（描かずで 100〜250ms）になっていた。まとめは形だけで決まるので、開戦 0.3 秒から一コマ 4ms までずつ先に済ませ、
//   1.5 秒の束作りでは残りだけをまとめる（まとめた形・束・描く三角は前と同じ）。?sbweldslice=0 で前の通り
const WELD_SLICE = MEM_TIGHT && !/[?&]sbweld=0/.test(qs) && !/[?&]sbweldslice=0/.test(qs);
function weldSliceTick(rt) {
  let W = rt.sbWeld;
  if (!W) {
    const { cands, geoUse } = collectCands(rt);
    W = rt.sbWeld = { jobs: [...weldUsers(cands)], geoUse, k: 0 };
    return;   // 辿ったコマはそれだけにする
  }
  const t0 = performance.now();
  while (W.k < W.jobs.length && performance.now() - t0 < 4) { const [g, L] = W.jobs[W.k++]; weldOne(g, L, W.geoUse); }
  if (W.k >= W.jobs.length) W.jobs = [];
}

// 12/11 改修14（docs/specs/perf_audit_1211.md 18 章）：束作り（まとめ・組分け・束・詰め・境界）を「戦いの支度」の札の間に済ませる。
//   開戦後に weldExact も束作りも走らない（下の staticBatchTick は rt.sb があれば作らない）。一刻み 8ms ずつで、間に pause（一コマ返す）を挟む。
//   alive() が偽になれば（支度を抜けた）作れた所までで仕上げる。?sbprep=0 で前の通り（開戦 0.3〜6 秒に作る）
export async function staticBatchPrepare(rt, alive, pause) {
  if (!SBATCH.on || !rt.scene || rt.sb || /[?&]sbprep=0/.test(qs) || window.__apx?.sbprepoff) return false;
  if (!rt.army || !rt.army.units.length) return false;
  const tA = performance.now();
  if (MEM_TIGHT && !/[?&]sbweld=0/.test(qs)) {
    const { cands, geoUse } = collectCands(rt);
    const jobs = [...weldUsers(cands)];
    let k = 0;
    while (k < jobs.length) {
      const t0 = performance.now();
      while (k < jobs.length && performance.now() - t0 < 8) { const [g, L] = jobs[k++]; weldOne(g, L, geoUse); }
      await pause(); if (!alive()) return false;
    }
  }
  const S = sbPrepare(rt);
  rt.scene.add(S.root);
  await pause();
  while (S.k < S.B.batches.length) {
    const t0 = performance.now();
    while (S.k < S.B.batches.length && (performance.now() - t0 < 8)) sbBuildOne(S, S.B.batches[S.k++]);
    if (S.k < S.B.batches.length) { await pause(); if (!alive()) { S.B.batches.length = S.k; break; } }
  }
  sbFinish(rt, S);
  SBATCH.stat.prepMs = Math.round(performance.now() - tA);
  return true;
}
// 戦の場面を一度だけ走査して束を作る（開戦の 1.5 秒後。units の根の下は見ない）
export function staticBatchBuild(rt) {
  if (!rt.scene || !SBATCH.on) return;
  const S = sbPrepare(rt);
  for (const bt of S.B.batches) sbBuildOne(S, bt);
  sbFinish(rt, S);
}
// 束作りの支度：場面を辿り、残りの形をまとめ、升・材質ごとの組と束の割り振りを決める（束そのものはまだ作らない）
function sbPrepare(rt) {
  const t0 = performance.now();
  const groups = new Map();
  // 10/30：戦の定義で束の升の広さと最少の数を変えられる（稲葉山の iPhone の作り：家並みの小物が升ごとに六つ未満で束にならず、一つずつ描いていた）
  const K1820C = /[?&]k1820cell=(\d+)(?:x(\d+))?/.exec(qs);   // 12/29 K1820 試し用（既定は何も変えない）：?k1820cell=128x2 で升の広さと最少の数を一時に替えて、描く回数と三角を比べる
  const cellSize = (K1820C && +K1820C[1]) || rt.def?.staticBatchCell || 32, minN = (K1820C && +K1820C[2]) || rt.def?.staticBatchMinN || SBATCH.minN;
  const { cands, geoUse } = collectCands(rt);
  // K659（11/28 クラウドし）：iPhone・iPad（MEM_TIGHT）は、束に入れる元の形のうち、面ごとにばらした写し（索引無し）で全く同じ頂点が重なった物を、
  //   全部の属性が一ビットも違わない頂点だけ一つにまとめて索引を付けた形に替える（描く三角・値は同じ。稲葉山で頂点 328万→259万）。
  //   作りの途中（merged の形を後から部品と混ぜる所がある）では替えず、戦が始まって束を作るこの時だけ。その形を使う物が全部ここの候補の時だけ替える。?sbweld=0 で前の通り
  if (MEM_TIGHT && !/[?&]sbweld=0/.test(qs)) {
    for (const [g, L] of weldUsers(cands)) weldOne(g, L, geoUse);
  }
  for (const o of cands) {
    const mat = o.material;
    {
      o.updateWorldMatrix(true, false);
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const center = o.geometry.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
      const cell = Math.floor(center.x / cellSize) + ',' + Math.floor(center.z / cellSize);
      const k = cell + '|' + mat.uuid + '|' + attrKey(o.geometry) + '|' + (o.castShadow ? 1 : 0) + (o.receiveShadow ? 1 : 0) + (o.userData.sbMove ? 'm' : '');
      let G = groups.get(k); if (!G) { G = { mat, list: [] }; groups.set(k, G); }
      G.list.push(o);
    }
  }
  const root = new THREE.Group(); root.name = 'static-batch'; root.updateMatrix(); root.matrixAutoUpdate = false;
  const B = { root, batches: [], entries: [], frame: 0 };
  for (const G of groups.values()) {
    if (G.list.length < minN) continue;
    // 頂点の上限で分ける
    let cur = null;
    const flush = () => { if (cur && cur.items.length >= 2) B.batches.push(cur); else if (cur) { for (const it of cur.items) it.o.layers.mask = 1; } cur = null; };
    for (const o of G.list) {
      const vc = o.geometry.attributes.position.count, ic = o.geometry.index ? o.geometry.index.count : 0;
      if (!cur || cur.v + vc > SBATCH.maxVerts) { flush(); cur = { mat: G.mat, items: [], v: 0, i: 0, cast: o.castShadow, recv: o.receiveShadow }; }
      cur.items.push({ o, vc, ic }); cur.v += vc; cur.i += ic;
    }
    flush();
  }
  return { B, root, geoUse, t0, k: 0 };
}
// 一つの束を作り、元の物を隠す（束と元は同じコマで入れ替わる）
function sbBuildOne(S, bt) {
  const { B, root } = S;
  {
    let bm;
    try {
      bm = new THREE.BatchedMesh(bt.items.length, bt.v, bt.i || undefined, bt.mat);
      bm.castShadow = bt.cast; bm.receiveShadow = bt.recv; bm.frustumCulled = true; bm.perObjectFrustumCulled = true; bm.sortObjects = false;
      bm.updateMatrix(); bm.matrixAutoUpdate = false; bm.name = 'static-batch';
      if (V1KURO) bm.userData.keepAllCpu = true;
      for (const it of bt.items) {
        const o = it.o;
        o.updateWorldMatrix(true, false);
        const id = bm.addGeometry(o.geometry);
        bm.setMatrixAt(id, o.matrixWorld);
        const e = { o, bm, id, m: o.matrixWorld.clone(), vis: true, back: false };
        if (o.userData.sbMove) { e.mv = true; e.mat = o.material; e.lit = false; bm.frustumCulled = false; }
        B.entries.push(e); it.e = e;
      }
      if (V1KURO) { bm.userData.keepAllCpu = false; for (const k in bm.geometry.attributes) bm.geometry.attributes[k].keepCpu = false; }
    } catch (err) {
      SBATCH.stat.err = String(err && err.message || err);
      for (const it of bt.items) if (it.e) { it.e.back = true; }
      if (bm) { bm.dispose?.(); }
      return;
    }
    if (SBATCH.pack) packBatch(bm);
    bm.computeBoundingBox(); bm.computeBoundingSphere();
    root.add(bm);
    for (const it of bt.items) { it.o.layers.mask = 0; SBATCH.stat.meshes++; SBATCH.stat.verts += it.vc; }
    SBATCH.stat.groups++;
    bt.bm = bm;
  }
}
function sbFinish(rt, S) {
  const { B, root, geoUse, t0 } = S, scene = rt.scene;
  B.entries = B.entries.filter((e) => !e.back);
  // 束に写した形で、ほかの物が使っていない物は GPU の写しを返す（元の配列は raycast のために残る。戻す時は three が送り直す）
  const onlyHere = new Map();
  for (const e of B.entries) onlyHere.set(e.o.geometry, (onlyHere.get(e.o.geometry) || 0) + 1);
  const leanOf = new Map(); if (SBATCH.lean) for (const e of B.entries) if (!leanOf.has(e.o.geometry)) leanOf.set(e.o.geometry, e);
  const shareOf = new Map();
  for (const [g, n] of onlyHere) if (geoUse.get(g) === n) { if (SBATCH.lean) { leanSource(g, leanOf.get(g)); shareOf.set(g, leanOf.get(g)); } g.dispose(); }
  if (SBATCH.pack) sharePositions(B, shareOf);
  if (root.parent !== scene) scene.add(root);
  rt.sbRoot = root; rt.sb = B;
  SBATCH.stat.ms = Math.round(performance.now() - t0);   // 分けて作った時は、支度から仕上げまでの通しの時間
}

// 毎コマ：LOD などで visible が変わった物を写す。10 コマごとに行列の変わった物を元の描き方へ戻す
export function staticBatchTick(rt) {
  if (!SBATCH.on || !rt.scene) return;
  if (!rt.sb) {
    if (!rt.army || !rt.army.units.length) return;
    const W = rt.sbWeld, weldDone = !WELD_SLICE || W && W.k >= W.jobs.length;
    if (WELD_SLICE && !weldDone && rt.t > 0.3 && rt.t < 6) weldSliceTick(rt);
    else if (rt.t > 1.5) {
      rt.sbWeld = null;
      if (!WELD_SLICE) { staticBatchBuild(rt); return; }
      // 12/05 F19：束も一コマ 4ms までずつ作る（一つの束はそのコマで元と入れ替わるので、途中のコマも見た目は同じ）
      let S = rt.sbBuild;
      if (!S) { S = rt.sbBuild = sbPrepare(rt); rt.scene.add(S.root); return; }
      const t0 = performance.now();
      while (S.k < S.B.batches.length && (S.k === 0 || performance.now() - t0 < 4)) sbBuildOne(S, S.B.batches[S.k++]);
      if (S.k >= S.B.batches.length) { rt.sbBuild = null; sbFinish(rt, S); }
    }
    return;
  }
  const B = rt.sb, scene = rt.scene;
  // 実機の A/B（x_nosb）：束を切って元の一つずつの描き方に戻す・また束にする
  const off = !!(window.__apx && window.__apx.nosb);
  if (off !== !!B.off) { B.off = off; B.root.visible = !off; for (const e of B.entries) if (!e.back) e.o.layers.mask = off ? 1 : 0; }
  if (off) return;
  const chk = (++B.frame % 10) === 0;
  for (const e of B.entries) {
    if (e.back) continue;
    const o = e.o;
    const vis = chainVisible(o, scene);
    if (vis !== e.vis) { e.vis = vis; e.bm.setVisibleAt(e.id, vis); }
    if (e.mv) {   // K1843：押して動く竹束（形も材質も全員で一つ）は、動くたびに束から外して一つずつ描いていた。束の中の置き場だけ書き直す
      if (!o.parent) { e.back = true; e.bm.setVisibleAt(e.id, false); o.layers.mask = 1; continue; }
      if (o.material !== e.mat) { if (!e.lit) { e.lit = true; e.bm.setVisibleAt(e.id, false); o.layers.mask = 1; } continue; }   // 金に光らせている間だけ一つで描く
      if (e.lit) { e.lit = false; e.bm.setVisibleAt(e.id, vis); o.layers.mask = 0; }
      if (vis && !e.m.equals(o.matrixWorld)) { e.m.copy(o.matrixWorld); e.bm.setMatrixAt(e.id, e.m); }
      continue;
    }
    if (chk && vis) {
      const a = o.matrixWorld.elements, b = e.m.elements;
      let diff = false;
      for (let i = 0; i < 16; i++) if (Math.abs(a[i] - b[i]) > 1e-4) { diff = true; break; }
      if (diff || !o.parent) { e.back = true; e.bm.setVisibleAt(e.id, false); o.layers.mask = 1; SBATCH.stat.moved++; }
    }
  }
}

// 確かめ用（window.__sbCheck を立てて戦を始めた時）：手放した配列を全部戻し、手放す前の写しと比べる（違った値の数を返す）
export function staticBatchLeanCheck(rt) {
  const B = rt && rt.sb; if (!B) return null; let n = 0, bad = 0, nocheck = 0;
  for (const bt of B.batches) for (const a of (bt.bm && bt.bm._sbLeanList) || []) { const s = a._sbLean; if (!s) continue; const c = s.check; const v = leanBack(a, null); n++;
    if (!c) { nocheck++; continue; } if (c.length !== v.length) { bad++; continue; } const tol = s.dst.normalized ? (MEM_TIGHT ? 0.005 : 1e-4) : 0; for (let i = 0; i < c.length; i++) if (Math.abs(c[i] - v[i]) > tol) { bad++; break; } }
  return { n, bad, nocheck };
}

export function staticBatchDispose(rt) {
  // 分けて作っている途中で戦が終わった時は、作れた分までで仕上げてから捨てる（元の物の描き方と形の配列を戻すため）
  if (!rt.sb && rt.sbBuild) { const S = rt.sbBuild; rt.sbBuild = null; S.B.batches.length = S.k; sbFinish(rt, S); }
  const B = rt.sb; if (!B) return;
  for (const e of B.entries) { e.o.layers.mask = 1; }
  // 手放したままの元の形の配列は、束を捨てる前に戻す（同じ形を後の戦で使い回す時のため。束の配列は一つにつき一度だけ読む）
  for (const bt of B.batches) if (bt.bm && bt.bm._sbLeanList) { const cache = new Map(); for (const a of bt.bm._sbLeanList) if (a._sbLean) leanBack(a, cache); bt.bm._sbLeanList = null; }
  for (const bt of B.batches) if (bt.bm) { bt.bm.geometry.userData.noRestore = true; bt.bm.geometry.dispose(); }   // 束の入れ物は二度と使わない（K626：読み戻さない）
  if (B.root.parent) B.root.parent.remove(B.root);
  rt.sb = null; rt.sbRoot = null;
  SBATCH.stat.groups = SBATCH.stat.meshes = SBATCH.stat.verts = 0;
}
