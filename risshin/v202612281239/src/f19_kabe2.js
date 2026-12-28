// 12/27 F19 ?f19kabe=2（既定は切・docs/specs/f19_kabe2_1227.md）：板（形一つ・並べた形の一本・束ねた形の一部品）ごとに、
//   カメラ→兵の線分が板の箱を通るかを CPU で 3 コマに一度だけ決め、通る板は丸ごと残す。印は 256×256 の 1 バイトの絵の一つの値で、
//   シェーダ（player.js）は camF19Base＋番号（batchId・gl_InstanceID・0）の所を読むだけ（画素一つずつでは決めない）。
//   形ごとの camF19Base は材質の onBeforeRender（形の描きの直前に毎回呼ばれる）で置き、値が替わった時だけ setRenderTarget(今の的) で
//   材質の uniform を送り直させる（three r160 の標準の材質は形ごとに送らないので。形の onBeforeRender は戦の作りが上書きするので使わない）。
import * as THREE from 'three';
const SIZE = 256, CAP = SIZE * SIZE;
const data = new Uint8Array(CAP);
export const F19K2_TEX = { value: new THREE.DataTexture(data, SIZE, SIZE, THREE.RedFormat, THREE.UnsignedByteType) };
F19K2_TEX.value.needsUpdate = true;
export const F19K2_BASE = { value: -1 };
const reg = new Map();   // 形 → 番号の置き場・板の箱の控え・残す番号
let next = 0, frame = 0, lastOff = false, REGA = [], rot = 0;
const STATS = globalThis.__f19kabe2Stats = { ms: 0, objs: 0, items: 0, kept: 0, ticks: 0, drawn: 0, calls: 0, who: [] };
const HOOKED = new WeakSet();
const PART = typeof location !== 'undefined' ? (location.search.match(/[?&]f19k2part=(\w+)/) || [])[1] || '' : '';   // 調べ用（重さの名指し）：notick＝決めをしない（シェーダだけ）・noup＝決めるが印の絵と番号を送らない
const LOOSE = typeof location !== 'undefined' && /[?&]f19k2loose=[12]/.test(location.search), LOOSE2 = LOOSE && /[?&]f19k2loose=2/.test(location.search);   // 調べ用：長い形・浮いた形も残す
function matHook(renderer, scene, camera, geometry, object) {
  const r = reg.get(object), v = r && r.keepN ? r.base : -1;
  STATS.calls++; if (v >= 0) STATS.drawn++;
  if (F19K2_BASE.value === v) return;
  F19K2_BASE.value = v;
  renderer.setRenderTarget(renderer.getRenderTarget(), renderer.getActiveCubeFace(), renderer.getActiveMipmapLevel());   // 材質の uniform を、この形の描きで送り直させる
}
// 見通しの材質（player.js camNearMaterial）に一度だけ掛ける（印のある形も無い形も、描く前に値を合わせる）
export function f19k2Hook(m) {
  if (!m || HOOKED.has(m)) return; HOOKED.add(m);
  const prev = m.onBeforeRender;
  m.onBeforeRender = function (r, s, c, g, o, gr) { prev.call(this, r, s, c, g, o, gr); matHook(r, s, c, g, o); };
}
export function f19k2Register(o) {
  if (!o || reg.has(o) || !o.isMesh) return;
  const n = o.isBatchedMesh ? o._maxGeometryCount : o.isInstancedMesh ? o.instanceMatrix.count : 1;
  if (!(n > 0) || next + n > CAP) return;
  reg.set(o, { base: next, n, keep: new Uint8Array(n), keepN: 0, box: new Float32Array(n * 6), ok: new Uint8Array(n), mw: new Float32Array(16), ver: -1 });
  next += n;
}
const FR = new THREE.Frustum(), _pv = new THREE.Matrix4(), _v = new THREE.Vector3();
const _b = new THREE.Box3(), _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _s = new THREE.Sphere(), C = new THREE.Vector3();
const PS = new Float32Array(9), SS = new Float32Array(64 * 4); let SN = 0, CX = 0, CY = 0, CZ = 0, FX = 0, FY = 0, FZ = -1, FAR2 = 0;
// 線分 C→(x,y,z) が箱 B[o..o+5]（e だけ太らせる）を通るか
function segHit(x, y, z, B, o, e) {
  let t0 = 0, t1 = 1, d, u0, u1, t;
  d = x - CX; if (Math.abs(d) < 1e-6) { if (CX < B[o] - e || CX > B[o + 3] + e) return false; } else { u0 = (B[o] - e - CX) / d; u1 = (B[o + 3] + e - CX) / d; if (u0 > u1) { t = u0; u0 = u1; u1 = t; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) return false; }
  d = y - CY; if (Math.abs(d) < 1e-6) { if (CY < B[o + 1] - e || CY > B[o + 4] + e) return false; } else { u0 = (B[o + 1] - e - CY) / d; u1 = (B[o + 4] + e - CY) / d; if (u0 > u1) { t = u0; u0 = u1; u1 = t; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) return false; }
  d = z - CZ; if (Math.abs(d) < 1e-6) { if (CZ < B[o + 2] - e || CZ > B[o + 5] + e) return false; } else { u0 = (B[o + 2] - e - CZ) / d; u1 = (B[o + 5] + e - CZ) / d; if (u0 > u1) { t = u0; u0 = u1; u1 = t; } if (u0 > t0) t0 = u0; if (u1 < t1) t1 = u1; if (t0 > t1) return false; }
  return true;
}
const WHY = STATS.why = [0, 0, 0, 0, 0];   // 兵の線が通ったが残さなかった訳：長い・カメラの近く・浮いた・本人を隠す／残した
function decide(B, o) {
  // 早い外し：カメラの後ろの板・一番遠い兵より遠い板は、兵の線が通らない（一つずつ線を引かない）
  const ex = (B[o + 3] - B[o]) * 0.5, ey = (B[o + 4] - B[o + 1]) * 0.5, ez = (B[o + 5] - B[o + 2]) * 0.5, mx = B[o] + ex - CX, my = B[o + 1] + ey - CY, mz = B[o + 2] + ez - CZ;
  if (mx * FX + my * FY + mz * FZ + Math.abs(ex * FX) + Math.abs(ey * FY) + Math.abs(ez * FZ) < 0) return false;
  const rq = Math.max(Math.abs(mx) - ex, 0) ** 2 + Math.max(Math.abs(my) - ey, 0) ** 2 + Math.max(Math.abs(mz) - ez, 0) ** 2; if (rq > FAR2) return false;
  let hit = false, hitHigh = false;
  for (let i = 0; i < SN; i++) { const k = i * 4; if (segHit(SS[k], SS[k + 1], SS[k + 2], B, o, 0)) { if (LOOSE || B[o + 1] < SS[k + 3] + 0.8) { hit = true; break; } hitHigh = true; } }   // 地に立つ板（屋根・梁は外す）
  if (!hit) { if (hitHigh) WHY[2]++; return false; }
  const dx = B[o + 3] - B[o], dy = B[o + 4] - B[o + 1], dz = B[o + 5] - B[o + 2];
  if (!LOOSE && dx * dx + dy * dy + dz * dz > 25 * 25) { WHY[0]++; return false; }   // 長い一続きの形は今の通り抜く
  const qx = Math.max(B[o] - CX, 0, CX - B[o + 3]), qy = Math.max(B[o + 1] - CY, 0, CY - B[o + 4]), qz = Math.max(B[o + 2] - CZ, 0, CZ - B[o + 5]);
  if (LOOSE2) { WHY[4]++; return true; }
  if (qx * qx + qy * qy + qz * qz < 1.2 * 1.2) { WHY[1]++; return false; }   // カメラの中・すぐ前は塞ぐので残さない
  for (let i = 0; i < 9; i += 3) if (segHit(PS[i], PS[i + 1], PS[i + 2], B, o, 0.4)) { WHY[3]++; return false; }   // 本人を隠す板は残さない
  WHY[4]++; return true;
}
function boxInto(r, i) { const o = i * 6, B = r.box; B[o] = _b.min.x; B[o + 1] = _b.min.y; B[o + 2] = _b.min.z; B[o + 3] = _b.max.x; B[o + 4] = _b.max.y; B[o + 5] = _b.max.z; r.ok[i] = 1; }
const GROUPS = new Map(), GPOOL = []; let GN = 0;
function setOne(r, k) { r.keepN = k; if (k === r.keep[0]) return false; r.keep[0] = k; data[r.base] = k ? 255 : 0; return true; }
function clear(r) { if (!r.keepN) return false; for (let i = 0; i < r.n; i++) if (r.keep[i]) { r.keep[i] = 0; data[r.base + i] = 0; } r.keepN = 0; return true; }
function tick(cam, units, self) {
  if (PART === 'notick') return;
  const off = !!globalThis.__f19kabeOff;
  if (++frame % 6 && off === lastOff) return;   // 12/28 F19：3→6 コマに一度（旗入の一コマ95% が +8.7%＝決めの重さを半分に）。入・切を替えた時（道具の同じコマの比べ）はその場で決める
  const toggled = off !== lastOff; lastOff = off;   // 入・切を替えた時＝道具の同じコマの比べ（遊ぶ間は通らない）
  if (!self || !self.pos) return;
  const t0 = performance.now();
  C.setFromMatrixPosition(cam.matrixWorld); CX = C.x; CY = C.y; CZ = C.z;
  const y0 = self.pos.y; PS[0] = PS[3] = PS[6] = self.pos.x; PS[2] = PS[5] = PS[8] = self.pos.z; PS[1] = y0 + 0.2; PS[4] = y0 + 1.1; PS[7] = y0 + 1.7;
  SN = 0; FAR2 = 0; { const e = cam.matrixWorld.elements; FX = -e[8]; FY = -e[9]; FZ = -e[10]; }
  FR.setFromProjectionMatrix(_pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  if (!off) for (const u of units) {
    if (SN >= 64) break; if (!u || u === self || !u.pos || !u.alive) continue;
    const ddx = u.pos.x - CX, ddz = u.pos.z - CZ; if (ddx * ddx + ddz * ddz > 40 * 40) continue;
    if (!FR.containsPoint(_v.set(u.pos.x, u.pos.y + 1.0, u.pos.z))) continue;   // 画面の外の兵（カメラの後ろ）の線では残さない
    const k = SN++ * 4; const fd = (u.pos.x - CX) ** 2 + (u.pos.y + 1.0 - CY) ** 2 + (u.pos.z - CZ) ** 2; if (fd > FAR2) FAR2 = fd; SS[k] = u.pos.x; SS[k + 1] = u.pos.y + 1.0; SS[k + 2] = u.pos.z; SS[k + 3] = u.pos.y;
  }
  let changed = false, objs = 0, items = 0, kept = 0, rebuilt = 0; STATS.who = []; WHY.fill(0);
  if (REGA.length !== reg.size) REGA = [...reg];
  const LEN = REGA.length; let budget = toggled ? Infinity : 400;   // 12/28 F19：一回の決めで線を引く並べた・束ねた板は 400 まで（残す板を持つ形は毎回全部見る。残りは次の回へ回す＝稲葉山で旗入の 95% +7.8%）
  rot = LEN ? (rot + 1) % LEN : 0;
  for (let t = 0; t < LEN; t++) {
    const [o, r] = REGA[(rot + t) % LEN];
    let near = !!o.parent && SN > 0;
    for (let q = o; near && q; q = q.parent) near = q.visible;
    if (near) {
      if (o.isInstancedMesh || o.isBatchedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); _s.copy(o.boundingSphere); }
      else { const g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); _s.copy(g.boundingSphere); }
      near = _s.applyMatrix4(o.matrixWorld).distanceToPoint(C) < 45 && FR.intersectsSphere(_s);   // 画面の外の形は見ない
    }
    if (!near) { if (clear(r)) changed = true; continue; }
    objs++;
    if ((o.isInstancedMesh || o.isBatchedMesh) && !r.keepN && budget <= 0) continue;   // 板の箱の作り直しも次の回へ
    // 板の箱の控え：形の置き場（matrixWorld）が替わった時だけ作り直す
    //   （並べた形は instanceMatrix・束ねた形は置き場の絵の版が替わった時も。作り直しは一回に 3 つの形まで＝一コマの引っかかりを作らない）
    const e = o.matrixWorld.elements, ver = o.isInstancedMesh ? o.instanceMatrix.version : o.isBatchedMesh ? (o._matricesTexture ? o._matricesTexture.version : 0) + o._geometryCount * 1e6 : 0;
    let same = r.ver === ver; for (let k = 0; same && k < 16; k++) same = r.mw[k] === Math.fround(e[k]);
    if (!same && rebuilt >= 3) { if (clear(r)) changed = true; continue; }
    if (!same) {
      rebuilt++; r.ver = ver;
      r.mw.set(e); r.ok.fill(0);
      if (o.isBatchedMesh) { for (let i = 0; i < o._geometryCount; i++) if (o._active[i] && o._visibility[i] && o.getBoundingBoxAt(i, _b)) { o.getMatrixAt(i, _m); _b.applyMatrix4(_m2.multiplyMatrices(o.matrixWorld, _m)); boxInto(r, i); } }
      else if (o.isInstancedMesh) { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); _b.copy(g.boundingBox).applyMatrix4(_m2.multiplyMatrices(o.matrixWorld, _m)); boxInto(r, i); } }
      else { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); _b.copy(g.boundingBox).applyMatrix4(o.matrixWorld); boxInto(r, 0); }
    }
    if (!o.isInstancedMesh && !o.isBatchedMesh) {   // ただの形は、戦の作りの一まとまり（門の柱・冠木・屋根など、場の直下の親の下）ごとに丸ごと決める（一部だけ残すと宙に浮く）
      if (!r.ok[0]) { if (setOne(r, 0)) changed = true; continue; }
      let q = o; while (q.parent && !q.parent.isScene) q = q.parent;
      let g = GROUPS.get(q); if (!g) { g = GPOOL[GN] || (GPOOL[GN] = { b: new Float32Array(6), list: [] }); GN++; g.list.length = 0; g.b.set(r.box.subarray(0, 6)); GROUPS.set(q, g); }
      else { const b = g.b, x = r.box; for (let k = 0; k < 3; k++) { if (x[k] < b[k]) b[k] = x[k]; if (x[k + 3] > b[k + 3]) b[k + 3] = x[k + 3]; } }
      g.list.push(r); continue;
    }
    if (!r.keepN && budget <= 0) continue;
    budget -= r.n;
    let kn = 0;
    for (let i = 0; i < r.n; i++) {
      let k = 0; if (r.ok[i]) { items++; k = decide(r.box, i * 6) ? 1 : 0; }
      if (k !== r.keep[i]) { r.keep[i] = k; data[r.base + i] = k ? 255 : 0; changed = true; }
      kn += k;
    }
    r.keepN = kn; kept += kn;
  }
  for (const g of GROUPS.values()) {
    const b = g.b, dx = b[3] - b[0], dy = b[4] - b[1], dz = b[5] - b[2], whole = g.list.length > 1 && dx * dx + dy * dy + dz * dz <= 25 * 25;
    const k = whole ? (items++, decide(b, 0) ? 1 : 0) : -1;
    for (const r of g.list) { const kk = k >= 0 ? k : (items++, decide(r.box, 0) ? 1 : 0); if (setOne(r, kk)) changed = true; kept += kk; }   // 大きすぎるまとまり（町一つ）は一つずつ
  }
  GROUPS.clear(); GN = 0;
  if (PART === 'noup') { for (const r of reg.values()) r.keepN = 0; changed = false; }
  if (changed) F19K2_TEX.value.needsUpdate = true;
  STATS.ms = performance.now() - t0; STATS.rb = rebuilt; if (rebuilt) STATS.rbN = (STATS.rbN || 0) + 1; STATS.hist = STATS.hist || [0, 0, 0, 0]; STATS.hist[STATS.ms < 1 ? 0 : STATS.ms < 4 ? 1 : STATS.ms < 16 ? 2 : 3]++; STATS.objs = objs; STATS.items = items; STATS.kept = kept; STATS.ticks++;
}
globalThis.__f19kabe2Tick = tick;
