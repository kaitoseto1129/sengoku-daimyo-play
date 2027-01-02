// 戦の跡：歩いた地面と、倒れた兵・旗・得物。形と材質は全て使い回す。
import * as THREE from 'three';
import { k1819Tick } from './k1819_cap.js';
import { f94yOn, F94Y_STAT } from './f94_yari.js';   // 12/27 F94（?f94yari=1・既定は切）
import { F12O } from './f12_opaque.js';
import { F10GEODUP, GEO_DUP_STAT } from './f10_geodup.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { S, MEM_TIGHT } from './settings.js';
import { DEATH_END } from './units.js';
import { cloneWaterMaterial } from './water_body.js';
import { muddyFlag, lodSwap, lodSwapLazy, K758, MUD_LIFT_GLSL, HI_MADE } from './units_flags.js';
import { groundAt } from './floors.js';
import { dropLazyGeo } from './units_model.js';
import { shedModel, SHED_CAP } from './unit_shed.js';
import { k786Tick, k786Heap, k786HeapReset } from './gore_k786.js';
// 12/31 b11・iMac JPjoy：使番の騎馬は使い回す（denrei.js freeReal）ので、形を手放さない（units.js pruneGone と同じ除き方）。
//   手放すと兵の表から外れ、次の使番が走っていても何も描かれなかった。討たれた使番（体力 0）は使い回さないので今まで通り片付ける。?k1756rs=0 で前
const K1756RS = !/[?&]k1756rs=0(&|$)/.test(globalThis.location?.search || '');
const F91CR = typeof location !== 'undefined' && /[?&]f91crumple=1(&|$)/.test(location.search);   // 12/28 F91 K1698（既定切）

// 落下時だけ使う作業場所。形ごとの外周を共有し、頂点全部で地面を調べない。
let _uttaSph = null;   // K1889：読み込みの時に THREE の形を作らない（描かずの試しの THREE の代わりに Sphere が無い・使う時に一度だけ作る）
export const REAP = { n: 0 };   // 確かめ用：army.units から外した消えた兵の数
const K1459C = !(typeof location !== 'undefined' && /[?&]k1459c=0(&|$)/.test(location.search));
const K153_SINK = typeof location === 'undefined' || !/[?&]k153s=0(&|$)/.test(location.search);   // F15：亡骸の数合わせで見ている亡骸を一度に沈めない
// 12/11 クラウド F17（1.11「持ち手の無い旗と竿」の残り）：討たれた兵の指物は地に寝かせて百二十秒残すが、亡骸は見ていない間に二十二秒で片付く。
//   亡骸の消えた野に、寝た旗と竿だけが百秒ほど残っていた（持ち主のいない旗）。寝た旗は亡骸と一緒に片付ける（亡骸のある間はそのまま）。?f17flag=0 で前
const K1265 = typeof location === 'undefined' || !/[?&]k1265=0(&|$)/.test(location.search);
// 12/27 立身 自動の目（docs/specs/me_gate_1227.md・kaito 12/27「槍が体から離れて地面に一本の黒い棒で横たわる」）：地に落ちた長い槍は、持ち主の体が
//   3m の内に無い（持ち主が生きて去った・担がれた・亡骸が片付いた・持ち主の分からない槍）と分かった所で薄れ始める（前は二十秒まで槍だけが野に残った）。?k1227yari=0 で前
const K1227YARI = typeof location === 'undefined' || !/[?&]k1227yari=0(&|$)/.test(location.search);   // 12/25 K1265：亡骸を片付ける時に、その兵の落とした得物と笠も片付ける
const F17_FLAG = typeof location === 'undefined' || !/[?&]f17flag=0(&|$)/.test(location.search);
const NO_MARKS = true;   // 10/24 kaito：足跡・踏み荒らし・土煙を作らない
const litterSupports = new WeakMap();
const litterPoint = new THREE.Vector3(), litterNormal = new THREE.Vector3();
const litterUp = new THREE.Vector3(0, 1, 0), litterTurn = new THREE.Quaternion();
export function slopeLitter(o, world, y) {
  const { x, z } = o.position, e = 0.4;
  litterNormal.set(groundAt(world, x - e, z, y) - groundAt(world, x + e, z, y), 2 * e,
    groundAt(world, x, z - e, y) - groundAt(world, x, z + e, y)).normalize();
  o.quaternion.premultiply(litterTurn.setFromUnitVectors(litterUp, litterNormal));
}
// 11/6 共通：落ちた槍・刀が地面に突き立つ・宙へ斜めに立つ（桶狭間・本能寺・長久手・稲生）。
// 足元の床・橋・塀の高さを拾って法線が立つと、長柄が地へ刺さった棒になる。柄の向き（局所 z）の傾きを 12° までに寝かせる。
const flatAxis = new THREE.Vector3(), flatTo = new THREE.Vector3(), flatTurn = new THREE.Quaternion();
export function flattenLitter(o, max = 0.2) {
  flatAxis.set(0, 0, 1).applyQuaternion(o.quaternion);
  if (Math.abs(flatAxis.y) <= max) return false;
  const h = Math.hypot(flatAxis.x, flatAxis.z);
  if (h < 1e-4) flatTo.set(Math.sin(o.rotation.y), 0, Math.cos(o.rotation.y));
  else flatTo.set(flatAxis.x / h, 0, flatAxis.z / h);
  flatTo.y = Math.sign(flatAxis.y) * max; flatTo.normalize();
  o.quaternion.premultiply(flatTurn.setFromUnitVectors(flatAxis, flatTo));
  return true;
}
// 11/22 K639 ⑮（kaito「地面にまだ刀や槍が浮いている」）：長柄は真ん中の坂（slopeLitter）に合わせて傾け、flattenLitter が 12° までを残すので、
//   柄の下の地面が真ん中と違う向きだと片方の端が宙へ上がった（桶狭間で 3.9m の槍の端が 0.77m 浮いた）。柄の両端（局所 z の z0・z1）の下の地面の高さを測り、
//   その二点を結ぶ傾きへ柄を回す（水平の向きは変えない）。この後の contactLitter が高さを合わせる
const seatA = new THREE.Vector3(), seatB = new THREE.Vector3(), seatDir = new THREE.Vector3(), seatWant = new THREE.Vector3(), seatTurn = new THREE.Quaternion();
//   もう一つ：柄の両端が地に着いても、間の地面が窪んでいると（桶狭間の窪地）真ん中が宙に 0.4〜0.7m 浮いた。
//   柄の握り（o の原点）を軸に水平の向きを少しずつ回して、柄の下の窪みが一番浅い向きへ寝かせる
const SEAT_YAW = [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.57];
const seatQ = new THREE.Quaternion(), seatY = new THREE.Vector3(0, 1, 0);
function seatGap(world, y, ax, az, bx, bz) {
  const ga = groundAt(world, ax, az, y), gb = groundAt(world, bx, bz, y);
  let gap = 0;
  for (let i = 1; i < 8; i++) { const t = i / 8; gap = Math.max(gap, ga + (gb - ga) * t - groundAt(world, ax + (bx - ax) * t, az + (bz - az) * t, y)); }
  return gap;
}
// 12/24 戸次川の持ち主：axis='y' は幟（竿が局所 y）。倒れた幟の竿も両端の下の地面へ沿わせる（坂で片端が宙に浮いた）
export function seatLitterAxis(o, world, y, z0, z1, axis = 'z') {
  const at = (v, q) => axis === 'y' ? v.set(0, q, 0) : v.set(0, 0, q);
  o.updateMatrixWorld(true);
  at(seatA, z0).applyMatrix4(o.matrixWorld); at(seatB, z1).applyMatrix4(o.matrixWorld);
  {
    const px = o.position.x, pz = o.position.z;
    const rx = (v, a) => px + (v.x - px) * Math.cos(a) + (v.z - pz) * Math.sin(a), rz = (v, a) => pz - (v.x - px) * Math.sin(a) + (v.z - pz) * Math.cos(a);
    let best = 0, bestGap = Infinity;
    for (const a of SEAT_YAW) {
      const g = seatGap(world, y, rx(seatA, a), rz(seatA, a), rx(seatB, a), rz(seatB, a));
      if (g < bestGap - 0.02) { bestGap = g; best = a; }
      if (bestGap < 0.06) break;
    }
    if (best) { o.quaternion.premultiply(seatQ.setFromAxisAngle(seatY, best)); o.updateMatrixWorld(true); at(seatA, z0).applyMatrix4(o.matrixWorld); at(seatB, z1).applyMatrix4(o.matrixWorld); }
  }
  seatDir.subVectors(seatB, seatA);
  const h = Math.hypot(seatDir.x, seatDir.z);
  if (h < 0.3) return false;
  const ga = groundAt(world, seatA.x, seatA.z, y), gb = groundAt(world, seatB.x, seatB.z, y);
  if (!Number.isFinite(ga) || !Number.isFinite(gb) || Math.abs(gb - ga) > h) return false;   // 崖・塀の上下をまたぐ時は今まで通り
  seatWant.set(seatDir.x, gb - ga, seatDir.z).normalize(); seatDir.normalize();
  if (o.parent) { const pq = o.parent.getWorldQuaternion(new THREE.Quaternion()); if (pq.lengthSq() && (pq.x || pq.y || pq.z)) return false; }   // 場（scene）に直に置いた物だけ
  o.quaternion.premultiply(seatTurn.setFromUnitVectors(seatDir, seatWant));
  return true;
}
function supportPoints(g) {
  let points = litterSupports.get(g);
  if (points) return points;
  points = [];
  const p = g.attributes.position;
  // 軸と斜めの計26方向の端。箱の空いた隅ではなく、実際の形の点で支える。
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    if (!x && !y && !z) continue;
    let best = -Infinity, index = -1;
    for (let i = 0; i < p.count; i++) {
      const d = p.getX(i) * x + p.getY(i) * y + p.getZ(i) * z;
      if (d > best) { best = d; index = i; }
    }
    if (index >= 0 && !points.includes(index)) points.push(index);
  }
  litterSupports.set(g, points);
  return points;
}
export function contactLitter(o, world, y, gap = 0.015) {
  // 地面へ移す直前の物を対象に、見える子部品（穂先・弦など）も一緒に支える。
  o.updateMatrixWorld(true);
  let lift = -Infinity;
  o.traverseVisible((m) => {
    const p = m.geometry?.attributes.position;
    if (!p) return;
    for (const i of supportPoints(m.geometry)) {
      litterPoint.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      lift = Math.max(lift, groundAt(world, litterPoint.x, litterPoint.z, y) + gap - litterPoint.y);
    }
  });
  if (Number.isFinite(lift)) o.position.y += lift;
}

// 寝た軽い体：胴の厚みと裾の垂れ。倒れる四方向・元の形ごとに一度だけ作る。
// 倒れた体の形：元の形を弱い鍵にする（強い表だと、倒れた兵の元の形（写す時に GPU から読み戻した配列ごと）を戦の終わりまで抱え、
//   森部で死体 200 で 90MB まで伸びていた。10/20）。作った写しは戦の片付けのために別に覚える
// 元の形の配列を GPU にだけ置いている（main.js の gpuOnly）か
// 12/05 F20（全64戦の読み戻し・箕作）：片付け（数合わせ・沈み終わり）で倒れた形を写す時も、GPU からの読み戻しが要るなら許しのコマ（may）まで一コマずつ延ばす。?apx の bendnow で前の通り
const bendWait = (u) => !u.groundKit && !globalThis.__apx?.bendnow && needsReadback(u) && !(globalThis.__gpuOnly?.may?.() ?? true);
function needsReadback(u) {
  // 11/24 K643 クラウドか：まだ作っていない細かい形（lodSwapLazy）は読まない（読むと作ってしまう）。その時に今曲げるのは遠い形だけ
  const b = u.body, lod = b && b.userData.lod, g = lod ? (lod.peekHi && !lod.peekHi() ? lod[1] : lod[0]) : b && b.geometry;
  if (!g || !g.attributes) return false;
  if (fallenBodies.get(g)) return false;
  for (const k in g.attributes) if (g.attributes[k]._gpuRef) return true;
  return !!(g.index && g.index._gpuRef);
}
let fallenBodies = new WeakMap();
// 12/24 F73（?f73fall=1・既定は切）：d15 天目山・d14 高遠の一番重い一歩（200〜280ms）は、K697 の体（k1345_buhin.js の写し・兵どうしで同じ形を使うが共有の曲げの表 bentKey に入らない）の
//   兵が初めてその向きで倒れた・片付いた時に、形を丸ごと写して曲げ、法線を計り直す所（bendFallen の clone と全頂点の書き換え・一体 50〜170ms）。
//   読み込みの札の裏（battle.js warmStep）で、今使っている K697 の形（近い形・遠い形）の四方向の曲げを同じ関数で先に作る。作る間は別の乱数で回して引いた回数を覚え、
//   戦の中で初めてその形を使う時に同じ回数だけ空引きする（three の名札が Math.random を引くので、戦の乱数の並びを前と同じに保つ）。作る形は同じ（同じ関数・同じ元）
const F73FALL = typeof location !== 'undefined' && /[?&]f73fall=1(&|$)/.test(location.search);
const F73_FALL_PRE = new WeakMap();
export const F73_FALL_STAT = { made: 0, used: 0, ms: 0 };
// 12/25 クラウド F73（?f73fallcp=1・?f73fall と一緒に・既定は切）：戦の中の作り置き（f73FallTick）の一つ 52〜100ms（--no-opt）の半分は、
//   K697 の写しの配列が GPU へ手放された後（main.js weakDrop・送って 4 秒の後）に src.clone() が読み戻す時間だった（F63 三十一回目）。
//   読み込みの札の裏（battle.js warmStep）で、その写しの配列を控える（まだ手元にある物はそのまま掴む・もう手放した物は札の裏で写しを読む＝readCopy で元へは付け直さない）。
//   戦の中で曲げる間だけ、控えた配列を元の入れ物に戻して読ませ、曲げたら手放した形へ戻す。中身は GPU にある物と同じなので形・乱数・番号は前と同じ。四方向を作り終えたら控えを捨てる
const F73FALLCP = F73FALL && typeof location !== 'undefined' && /[?&]f73fallcp=1(&|$)/.test(location.search);
const F73_HOLD = new WeakMap();
export function f73FallHold(geos) {
  if (!F73FALLCP) return 0;
  const G = typeof window !== 'undefined' ? window.__gpuOnly : null; let n = 0;
  for (const src of geos || []) {
    if (!src?.attributes?.position || F73_HOLD.has(src)) continue;
    const list = [];
    for (const a of [src.index, ...Object.values(src.attributes)]) {
      if (!a) continue;
      const d = Object.getOwnPropertyDescriptor(a, 'array');
      if (d && d.get) { const c = a._gpuRef && G?.readCopy ? G.readCopy(a) : null; if (c) list.push([a, c]); }
      else if (d && d.value) list.push([a, d.value]);
    }
    if (list.length) { F73_HOLD.set(src, list); n++; }
  }
  F73_FALL_STAT.hold = (F73_FALL_STAT.hold || 0) + n;
  return n;
}
function f73WithHeld(src, fn) {
  const list = F73_HOLD.get(src);
  if (!list) return fn();
  const back = [];
  for (const [a, arr] of list) { const d = Object.getOwnPropertyDescriptor(a, 'array'); if (d && d.get && a._gpuRef) { Object.defineProperty(a, 'array', { value: arr, writable: true, configurable: true, enumerable: true }); back.push([a, d]); } }
  F73_FALL_STAT.heldUse = (F73_FALL_STAT.heldUse || 0) + back.length;
  try { return fn(); } finally { for (const [a, d] of back) Object.defineProperty(a, 'array', d); }
}
if (typeof window !== 'undefined') window.__f73fall = F73_FALL_STAT;
// 12/24 F73：?f73fall の作り置きを、戦の中で一歩に一つずつ（読み込みは延ばさない）。K697 の写しの全部（k1345Geos）の四方向を順に作る。
//   その一歩の更新が既に 12ms を越えていれば次の歩へ送る（30 歩待って空かなければ作る）。作る間は別の乱数で回し、引いた回数を覚える（上の f73FallPrewarm と同じ）
let _f73Geos = null, _f73Wait = 0, _f73Seen = 0, _f73Part = null;
export function f73FallTick(rt) {
  if (!F73FALL) return;
  // ?f73fallcp：その歩にまだ余り（8ms まで）があれば、次の段も同じ歩で続ける（速い端末は前と同じく一歩で作り終える）
  if (F73FALLCP) { for (let k = 0; k < 4; k++) { const had = _f73Part, m0 = F73_FALL_STAT.made; f73FallTick1(rt); if (!(_f73Part || F73_FALL_STAT.made > m0 || had) || !rt || !rt._f41u0 || performance.now() - rt._f41u0 > 8) break; if (!_f73Part && F73_FALL_STAT.made > m0) break; } return; }
  f73FallTick1(rt);
}
function f73FallTick1(rt) {
  if (!_f73Geos || (++_f73Seen % 40 === 0)) { _f73Geos = k1345GeosRef ? k1345GeosRef() : []; }
  // 12/25 F73 ?f73fallcp：一つの作り置きを三つの歩に分ける（写して曲げる → 法線 → 囲み）。手順と順は bendFallen と同じなので形は同じ。乱数は写す所だけで引く
  if (F73FALLCP && _f73Part) {
    const J = _f73Part, done = fallenBodies.get(J.src);
    if (done && done[J.d]) { _f73Part = null; F73_FALL_PRE.get(J.src)[J.d] = undefined; return; }   // その間に倒れて元の道で曲げた：作りかけは捨てる
    if (rt && rt._f41u0 && performance.now() - rt._f41u0 > 12 && ++_f73Wait <= 3) return;   // 作りかけの続きは三歩まで待つ（三十歩待つと作り置きが三倍遅れ、間に合わずに倒れる兵が増える）
    _f73Wait = 0; const t0 = performance.now(), orig = Math.random;
    Math.random = () => { J.n++; J.x ^= J.x << 13; J.x ^= J.x >>> 17; J.x ^= J.x << 5; return (J.x >>> 0) / 4294967296; };
    try {
      if (J.phase === 1) { J.g.computeVertexNormals(); J.phase = 2; }
      else { J.g.computeBoundingBox(); J.g.computeBoundingSphere(); F73_FALL_PRE.get(J.src)[J.d] = { g: J.g, n: J.n }; F73_FALL_STAT.made++; _f73Part = null;
        if (F73_HOLD.has(J.src)) { const pre = F73_FALL_PRE.get(J.src); if (pre[0] && pre[1] && pre[2] && pre[3]) F73_HOLD.delete(J.src); } }
    } catch (e) { F73_FALL_PRE.get(J.src)[J.d] = null; _f73Part = null; F73_FALL_STAT.err = String(e).slice(0, 120); } finally { Math.random = orig; }
    const dt = performance.now() - t0; F73_FALL_STAT.ms += dt; F73_FALL_STAT.tickMax = Math.max(F73_FALL_STAT.tickMax || 0, dt);
    return;
  }
  let job = null;
  for (const src of _f73Geos) { if (!src?.attributes?.position) continue; const done = fallenBodies.get(src), pre = F73_FALL_PRE.get(src);
    for (let d = 0; d < 4 && !job; d++) if (!(done && done[d]) && !(pre && pre[d] !== undefined)) job = [src, d];
    if (job) break; }
  if (!job) return;
  if (rt && rt._f41u0 && performance.now() - rt._f41u0 > 12 && ++_f73Wait <= 30) return;
  _f73Wait = 0;
  if (F73FALLCP) {
    const [src, d] = job, orig = Math.random, J = { src, d, phase: 1, g: null, n: 0, x: 0x6d2b79f5 ^ (F73_FALL_STAT.made * 2654435761) }; const t0 = performance.now();
    let pre = F73_FALL_PRE.get(src); if (!pre) F73_FALL_PRE.set(src, pre = []);
    pre[d] = false;   // 作りかけ（fallenBody は false を「無い」と見て元の道で曲げる）
    Math.random = () => { J.n++; J.x ^= J.x << 13; J.x ^= J.x >>> 17; J.x ^= J.x << 5; return (J.x >>> 0) / 4294967296; };
    try { J.g = f73WithHeld(src, () => bendFallen(src, d, false, true)); _f73Part = J; } catch (e) { pre[d] = null; F73_FALL_STAT.err = String(e).slice(0, 120); } finally { Math.random = orig; }
    const dt = performance.now() - t0; F73_FALL_STAT.ms += dt; F73_FALL_STAT.tickMax = Math.max(F73_FALL_STAT.tickMax || 0, dt);
    return;
  }
  const [src, d] = job, orig = Math.random; let x = 0x6d2b79f5 ^ (F73_FALL_STAT.made * 2654435761), n = 0; const t0 = performance.now();
  let pre = F73_FALL_PRE.get(src); if (!pre) F73_FALL_PRE.set(src, pre = []);
  Math.random = () => { n++; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
  try { pre[d] = { g: f73WithHeld(src, () => bendFallen(src, d)), n }; F73_FALL_STAT.made++; } catch (e) { pre[d] = null; } finally { Math.random = orig; }
  if (F73FALLCP && F73_HOLD.has(src) && pre.length >= 4 && pre[0] !== undefined && pre[1] !== undefined && pre[2] !== undefined && pre[3] !== undefined) F73_HOLD.delete(src);
  const dt = performance.now() - t0; F73_FALL_STAT.ms += dt; F73_FALL_STAT.tickMax = Math.max(F73_FALL_STAT.tickMax || 0, dt);
}
let k1345GeosRef = null;
export function f73FallSetGeos(fn) { k1345GeosRef = fn; }
export function f73FallPrewarm(geos) {
  if (!F73FALL) return 0;
  const orig = Math.random; let x = 0x6d2b79f5, made = 0; const t0 = performance.now();
  for (const src of geos) {
    if (!src?.attributes?.position || fallenBodies.get(src)) continue;
    let pre = F73_FALL_PRE.get(src); if (!pre) F73_FALL_PRE.set(src, pre = []);
    for (let d = 0; d < 4; d++) { if (pre[d]) continue; let n = 0;
      Math.random = () => { n++; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
      try { pre[d] = { g: bendFallen(src, d), n }; made++; } catch (e) { /* 戦の中で作る */ } finally { Math.random = orig; } }
  }
  F73_FALL_STAT.made += made; F73_FALL_STAT.ms += performance.now() - t0;
  return made;
}
const fallenMade = new Set();
function fallenBody(src, direction) {
  let variants = fallenBodies.get(src);
  if (!variants) { variants = []; fallenBodies.set(src, variants); }
  if (variants[direction]) return variants[direction];
  // 12/24 F73 ?f73fall：札の裏で先に作った曲げ（同じ関数・別の乱数で作り、引いた回数を覚えた物）があれば、同じ回数だけ空引きして使う（乱数の並びと形は前と同じ）
  const pre = F73FALL && F73_FALL_PRE.get(src)?.[direction];
  if (pre) { F73_FALL_PRE.get(src)[direction] = null; for (let i = 0; i < pre.n; i++) Math.random(); const g = pre.g; F73_FALL_STAT.used++;
    if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere();
    for (const k in g.attributes) g.attributes[k].gpuOnly = true; if (g.index) g.index.gpuOnly = true;
    g._make = () => bendFallen(src, direction);
    variants[direction] = g; fallenMade.add(g);
    if (MEM_TIGHT) dropLazyGeo(src);
    return g; }
  // 11/18 クラウド小田原の持ち主（act bot 482秒で例外 bendFallen の p.count）：位置の配列が無い形（手放し済み・作り直せない）は曲げずにそのまま使う
  if (!src?.attributes?.position) return src;
  const _m0 = typeof window !== 'undefined' && window.__f73fallMeasure ? performance.now() : 0;   // 12/24 F73：量りの時だけ、戦の中でその場で曲げた ms を数える（働きは変えない）
  const g = bendFallen(src, direction);
  if (_m0) { const d = performance.now() - _m0; F73_FALL_STAT.liveN = (F73_FALL_STAT.liveN || 0) + 1; F73_FALL_STAT.liveMs = (F73_FALL_STAT.liveMs || 0) + d; F73_FALL_STAT.liveMax = Math.max(F73_FALL_STAT.liveMax || 0, d); }
  // 写しは GPU へ送った後に CPU の配列を手放す（main.js の gpuOnly）。描かれないまま残る写しは、iPhone では units.js の
  //   掃除（dropLazyGeo）が配列を手放し、要る時にここで作り直す（_make）。clone は印を写さない
  // 囲み（箱と球）は配列があるうちに作る。手放した後に視野の判定や影の箱で求めると、GPU から読み戻して待たせる（10/23）
  if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere();
  for (const k in g.attributes) g.attributes[k].gpuOnly = true; if (g.index) g.index.gpuOnly = true;
  g._make = () => bendFallen(src, direction);
  variants[direction] = g; fallenMade.add(g);
  // 写すために元の形の配列を作り直した（lazyGeo）。元はもう倒れた兵の形ではないので、配列はまた手放す（要れば作り直す）
  if (MEM_TIGHT) dropLazyGeo(src);
  return g;
}
// 11/30 K662 stall_kick 係 Mac（手取川 14分で倒れた兵の写し 491・80MB）：兵の体は形（位置・法線・uv・index）を同じ形の兵どうしで共有し
//   （units_model.js shareShape の _unitShape）、色だけが兵ごと。倒れた写しは形ごと丸写ししていたので、曲げた位置と法線は
//   「元の共有の位置・倒れた向き・布の印の並び」が同じなら一つを共用し、uv・index も元の共有の物を使う。兵ごとの色などだけ写す（見た目は同じ）
const bentShapes = new Map();
const mtlHash = new WeakMap();
let bentSets = 0;
export const BENT_STAT = { made: 0, shared: 0 };
if (typeof window !== 'undefined') window.__bentStat = BENT_STAT;
const BENT_CID = new Map();   // 位置と番号の中身の印 → 目印（?f10geodup）
function bentContentId(sp, ix) {
  const pa = Object.getOwnPropertyDescriptor(sp, 'array'), ia = ix ? Object.getOwnPropertyDescriptor(ix, 'array') : null;
  if (!pa || pa.get || !pa.value || ix && (!ia || ia.get || !ia.value)) return 0;
  const P = pa.value, I = ia ? ia.value : null;
  let h = 2166136261;
  const mix = (a) => { const u = a.byteOffset & 3 || a.byteLength & 3 ? new Uint8Array(a.buffer, a.byteOffset, a.byteLength) : new Uint32Array(a.buffer, a.byteOffset, a.byteLength >> 2); h = Math.imul(h ^ a.length ^ (a.BYTES_PER_ELEMENT << 24), 16777619); for (let j = 0; j < u.length; j++) h = Math.imul(h ^ u[j], 16777619); };
  mix(P); if (I) mix(I);
  const k = (h >>> 0) + ':' + P.length + ':' + (I ? I.length + I.constructor.name : '-') + ':' + sp.itemSize;
  const e = BENT_CID.get(k);
  if (e) { const Q = e.p.deref(), J = e.i ? e.i.deref() : null; let same = !!Q && Q.length === P.length && (!I ? !e.i : !!J && J.length === I.length && J.constructor === I.constructor);
    for (let j = 0; same && j < P.length; j++) if (P[j] !== Q[j] && !(P[j] !== P[j] && Q[j] !== Q[j])) same = false;
    for (let j = 0; same && I && j < I.length; j++) if (I[j] !== J[j]) same = false;
    if (same) { GEO_DUP_STAT.bentHit = (GEO_DUP_STAT.bentHit || 0) + 1; return e.id; } }
  const id = ++bentSets; BENT_CID.set(k, { id, p: new WeakRef(P), i: I ? new WeakRef(I) : null }); return id;
}
// 共有の曲げた形の表の鍵（共有の形でなければ null）
function bentKey(src, direction) {
  const sp = src.attributes.position, shape = sp && sp._unitShape;
  if (!shape || shape.position !== sp || shape.index !== src.index) return null;
  // 12/19 F10（?f10geodup=1）：曲げた形は位置・番号・布の印（mtl）だけで決まる。中身が同じ位置と番号の形（同じ部品の別の写し）は同じ目印にして、作り置きを分け合う
  //   （設楽原で同じ中身の作り置き 2.2MB）。配列が GPU の取り出し口（読むと読み戻す）の時は読まず、今まで通り入れ物ごとの目印
  if (!sp._bentId && F10GEODUP) sp._bentId = bentContentId(sp, src.index);
  if (!sp._bentId && !(sp._bentId = ++bentSets)) return null;
  const m = src.attributes.mtl;
  // 12/11 改修01：布の印の並びの目印は mtl の属性ごとに覚える（手放した配列を倒れるたびに GPU から読み戻さない）
  let h = m ? mtlHash.get(m) : 2166136261;
  if (h === undefined) { h = 2166136261; for (let i = 0; i < sp.count; i++) h = Math.imul(h ^ (Math.floor(m.getX(i)) % 8 === 0 ? 1 : 2), 16777619); mtlHash.set(m, h); }
  return sp._bentId + ':' + direction + ':' + (h >>> 0).toString(36);
}
// 曲げた形（g）を共有の表に入れる
function bentStore(key, g) {
  const e = { position: g.attributes.position, normal: g.attributes.normal, box: g.boundingBox, sphere: g.boundingSphere };
  e.position._unitShared = e.normal._unitShared = true;
  e.position._bentEntry = e;   // 写しが生きている間は表の弱い参照も生きる
  bentShapes.set(key, new WeakRef(e));
  if (bentShapes.size % 256 === 0) for (const [k, r] of bentShapes) if (!r.deref()) bentShapes.delete(k);
  BENT_STAT.made++;
  return e;
}
function bentShared(src, direction, entryOnly = false) {
  const key = bentKey(src, direction);
  if (key === null) return null;
  let e = bentShapes.get(key)?.deref();
  if (!e) {
    const tb = performance.now(), g = bendFallen(src, direction, true), db = performance.now() - tb;
    BENT_STAT.ms = (BENT_STAT.ms || 0) + db; if (db > (BENT_STAT.max || 0)) BENT_STAT.max = db;   // 量り用：曲げを作った時間
    e = bentStore(key, g);
  } else BENT_STAT.shared++;
  if (entryOnly) return e;
  const g = new THREE.BufferGeometry();
  for (const k in src.attributes) {
    const a = src.attributes[k];
    // 12/11 改修01 t44 四巡目：CPU の写しを手放した兵ごとの色などは丸写し（GPU から読み戻し）せず、同じ属性を借りる（GL の buffer も同じ）。
    //   元の形・倒れた形のどちらを返しても、借りが残る間は buffer を消さない（この下の dispose の見張り）。?apx の borrowrb で前の通り
    const lend = a._gpuRef && !a._unitShared && !globalThis.__apx?.borrowrb;
    if (lend) { a._borrowN = (a._borrowN || 0) + 1; (g._borrows || (g._borrows = new Set())).add(a); BENT_STAT.borrowed = (BENT_STAT.borrowed || 0) + 1; }
    g.setAttribute(k, k === 'position' ? e.position : k === 'normal' ? e.normal : (a._unitShared || lend) ? a : a.clone());
  }
  if (!g.attributes.normal) g.setAttribute('normal', e.normal);
  g.setIndex(src.index);
  for (const gr of src.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  g.userData = { ...src.userData }; delete g.userData.ck; delete g.userData.cpuUse; delete g.userData.gpuUse;
  g.boundingBox = e.box.clone(); g.boundingSphere = e.sphere.clone();
  return g;
}
// 12/11 改修01 t44：借りた属性（_borrowN）は、返す形（dispose）から一時に外して three に buffer を消させない。
//   倒れた形を返す時は借りを一つ減らし、元の形がまだ持つ（または他の倒れた形が借りる）間は外す。元の形を返す時は借りが残れば外し、
//   最後の倒れた形を返す時に消す。返した後は属性を戻す（形をまた描いても同じ buffer を使う）
{
  const GPd = THREE.BufferGeometry.prototype, d0 = GPd.dispose;
  GPd.dispose = function () {
    let out = null;
    for (const k in this.attributes) {
      const a = this.attributes[k];
      if (!a || a._borrowN === undefined) continue;
      let keep;
      if (this._borrows && this._borrows.has(a)) { this._borrows.delete(a); a._borrowN--; (this._borrowsDone || (this._borrowsDone = new Set())).add(a); keep = a._borrowN > 0 || !a._srcGone; }
      else if (this._borrowsDone && this._borrowsDone.has(a)) keep = a._borrowN > 0 || !a._srcGone;   // 倒れた形の二度目
      else { keep = a._borrowN > 0; if (keep) a._srcGone = true; }   // 元の形
      if (keep) (out || (out = [])).push(k, a);
    }
    if (!out) return d0.call(this);
    for (let i = 0; i < out.length; i += 2) delete this.attributes[out[i]];
    try { return d0.call(this); } finally { for (let i = 0; i < out.length; i += 2) this.attributes[out[i]] = out[i + 1]; }
  };
}
// 12/11 改修13（docs/specs/perf_audit_1211.md 17-3）：倒れた体の曲げた形（四方向・共有の形ごと）を「戦いの支度」の間に作っておく。
//   開戦後に一斉に倒れても、曲げ（全頂点の書き換え・法線の計り直し）と GPU からの読み戻しを戦の中でしない（写すのは兵ごとの色の組だけ）。
//   作った形は army._fallenPre が戦の間だけ持つ（戦の片付けで army ごと放す）。一刻み 8ms で pause（一コマ返す）を挟む。?apx の fallenpreoff で前の通り
const _gpuHeld = (g) => { for (const k in g.attributes) if (g.attributes[k]._gpuRef) return true; return !!(g.index && g.index._gpuRef); };
// 12/12 F10（重さ d14・?f10fallq=1・既定は切）：戦の途中で近くの細かい形（lodSwapLazy）が初めて作られた兵の体は、その形の四方向の曲げを
//   列に積み、一コマに 1.5ms まで（少なくとも一つ）作り置きに足す。?f10lodlazy=1 で遠い兵の細かい形を作らなくなった分、支度の作り置きは遠い形だけになり、
//   近くで倒れた兵の曲げを倒れたコマで作らないための足し。作り置きは支度と同じ army._fallenPre（戦の片付けで army ごと放す）
// 12/12 F10 既定入り（関所 --all 通・GC 後の heap 増えず）：f10lodlazy・f10fallq は既定で入り、=0 で前。30m の先作りは ?f10pre=1 の時だけ（既定は切）。
const F10_LODLAZY_PRE = typeof location !== 'undefined' && !/[?&]f10lodlazy=0(&|$)/.test(location.search) && /[?&]f10pre=1(&|$)/.test(location.search);
const F10_FALLQ = typeof location !== 'undefined' && !/[?&]f10fallq=0(&|$)/.test(location.search);
export const FALLQ_STAT = { q: 0, made: 0, skip: 0, maxMs: 0 };
if (typeof window !== 'undefined' && F10_FALLQ) {
  window.__fallq = FALLQ_STAT;
  // 確かめ用：刻んで作った曲げと、今までの一度に作る曲げ（bendFallen）の数が一つ残らず同じかを比べる（位置・法線・囲み）
  window.__fallqCmp = (src, d) => {
    const a = bendFallen(src, d, true), it = bendFallenSliced(src, d); let r; do r = it.next(); while (!r.done); const b = r.value;
    if (!b) return null;
    const same = (x, y) => x.length === y.length && x.every((v, i) => Object.is(v, y[i]));
    return { pos: same(a.attributes.position.array, b.attributes.position.array), nrm: same(a.attributes.normal.array, b.attributes.normal.array), box: a.boundingBox.equals(b.boundingBox), sph: a.boundingSphere.equals(b.boundingSphere), n: a.attributes.position.count };
  };
}
function fallenQueueOn(army) {
  const ref = new WeakRef(army);
  HI_MADE.cb = (mesh, g) => {
    const A = ref.deref(), u = mesh.parent?._unit;
    if (!A || !u || u.body !== mesh || !u.alive || u.isPlayer || u.mounted || u.type === 'dummy' || !A.units.includes(u)) return;
    const sp = g?.attributes?.position;
    if (!sp || !sp._unitShape) return;
    (A._fallenQ || (A._fallenQ = [])).push(g, 0, g, 1, g, 2, g, 3); FALLQ_STAT.q += 4;
  };
}
export function fallenQueueTick(army) {
  const q = army._fallenQ;
  if (!q || !q.length && !army._fallenJob) return;
  const keep = army._fallenPre || (army._fallenPre = []), t0 = performance.now();
  while (performance.now() - t0 < 1.5) {
    let J = army._fallenJob;
    if (!J) {
      if (!q.length) break;
      const g = q.shift(), d = q.shift();
      if (_gpuHeld(g)) { FALLQ_STAT.skip++; continue; }   // 写しを手放した後の形は読み戻さない（倒れた時に今までの道で曲げる）
      const key = bentKey(g, d);
      if (key === null) continue;
      const had = bentShapes.get(key)?.deref();
      if (had) { if (!keep.includes(had)) keep.push(had); continue; }
      J = army._fallenJob = { key, it: bendFallenSliced(g, d) };
    }
    const r = J.it.next();   // 一刻み（千頂点・千面ほど）
    if (r.done) { army._fallenJob = null; if (r.value && !bentShapes.get(J.key)?.deref()) { keep.push(bentStore(J.key, r.value)); FALLQ_STAT.made++; } }
  }
  FALLQ_STAT.maxMs = Math.max(FALLQ_STAT.maxMs, performance.now() - t0);
}
// bendFallen(src, direction, true) と同じ形を、刻みごとに一コマ返しながら作る（three r160 の computeVertexNormals・normalizeNormals と同じ順の計算＝同じ数）。
//   元の配列（位置・布の印・番号）は始めに掴む（途中で gpuOnly が手放しても読み戻さない）。番号の無い形・組の属性は返さない（null＝倒れた時に今までの道）
const _sA = new THREE.Vector3(), _sB = new THREE.Vector3(), _sC = new THREE.Vector3(), _nA = new THREE.Vector3(), _nB = new THREE.Vector3(), _nC = new THREE.Vector3(), _cb = new THREE.Vector3(), _ab = new THREE.Vector3();
// 12/24 F24（重さ・?f24sink=1・既定は切）：沈み終えた亡骸の片付け（clearCorpse → fallenKit → fallenBody → bendFallen）は、曲げた形の作り置きが無いと
//   その場で曲げ・囲みを作り、同じコマに何体も片付くと一歩が 60〜120ms に跳ねた（d15 90 秒・d07 120 秒）。沈み始め（片付けの 2.5 秒前）に、作り置きの無い形を
//   刻みの列（fallenQueueTick・同じ数を作る bendFallenSliced）の先頭へ入れておく。片付けの時刻・亡骸の列・乱数は旗なしと同じ
//   （12/24 夜 F63 の照らし：前の版は片付けを一コマ一体・一秒まで待たせ、e09 の 96.7 秒から戦の答えを変えた。待たせるのはやめた）
// 12/29 K1792（kaito「この死体書かなくてよくね…ちょっとしたら消える」→「上限なしで普通に一人目からそうやっていいよ」・既定で入・?k1792mukuro=0 で前）：
//   どの亡骸も倒れて約 20 秒（?k1792s=）で地面へ 4 秒かけて沈めて消す。画面の内外で分けない。一コマで消さない（clearCorpse も見えていれば沈めてから）。
//   残すのは名のある者（K440）・任務の印（keep）・手当て中・本人・的（dummy）だけ。
const K1792 = typeof location === 'undefined' || !/[?&]k1792mukuro=0(&|$)/.test(location.search);
const K1792S = +((typeof location !== 'undefined' && /[?&]k1792s=(\d+)/.exec(location.search)?.[1]) || 20), K1792_DUR = 4, K1792_DEPTH = 1.0, K1792_DEPTH_UMA = 1.6;   // 体の高さ＋笠ぶん沈めてから片付ける
// 12/29 T8（K1792 の残り「長柄の棒が一本地面に残る」）：残った棒は全部、折れた槍の先（fallenKit の七人に一人）だった（_k1792_nokori.mjs：桶狭間 5／5・姉川 3／3）。
//   もう一つは兵の得物でなく、倒れた所に十人に三人の割で置く飾りの棒（lethal_story.js addSpear・3.2m・最大 90 本・戦の終わりまで残る）。
//   沈める物を今の得物と笠だけで決めていたので、持ち主の印（userData.owner）のある地の長柄の全部・地に伏せた旗・飾りの棒（u.lsBou）も体と一緒に下げる。?k1792kit=0 で前
const K1792KIT = typeof location === 'undefined' || !/[?&]k1792kit=0(&|$)/.test(location.search);
const F24SINK = typeof location !== 'undefined' && /[?&]f24sink=1(&|$)/.test(location.search);
function sinkPrebend(army, u) {
  if (!u.body || u.mounted || u.groundKit || u.death?.aid) return false;
  const side = Math.abs(u.mesh.rotation.z) > Math.abs(u.mesh.rotation.x);
  const d = side ? (u.mesh.rotation.z > 0 ? 3 : 2) : (u.mesh.rotation.x > 0 ? 0 : 1);
  const lod = u.body.userData.lod, gs = lod ? (lod.peekHi && !lod.peekHi() ? [lod[1]] : [lod[0], lod[1]]) : [u.body.geometry];
  let wait = false;
  for (const g of gs) {
    if (!g?.attributes?.position || _gpuHeld(g)) continue;
    const key = bentKey(g, d);
    if (key === null || bentShapes.get(key)?.deref()) continue;
    (army._fallenQ || (army._fallenQ = [])).unshift(g, d);
    wait = true;
  }
  return wait;
}
function* bendFallenSliced(src, direction) {
  const sp = src.attributes.position, m = src.attributes.mtl, ix = src.index;
  if (!ix || sp.isInterleavedBufferAttribute || m && m.isInterleavedBufferAttribute || ix.isInterleavedBufferAttribute || globalThis.__apx?.bendrb) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', sp.clone()); if (m) g.setAttribute('mtl', m); g.setIndex(ix); g.userData = {};
  const mArr = m && m.array, mSz = m && m.itemSize, mNorm = m && m.normalized, iArr = ix.array;
  const mX = (i) => { const v = mArr[i * mSz]; return mNorm ? THREE.MathUtils.denormalize(v, mArr) : v; };
  yield;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const chest = Math.max(0, 1 - Math.abs(y - 1.16) / 0.3);
    let xx = x, zz = z * (1 + chest * 0.12);
    if (m && Math.floor(mX(i)) % 8 === 0 && y > 0.65 && y < 1.35 && (Math.abs(x) > 0.22 || Math.abs(z) > 0.22)) {
      const sag = Math.min(0.07, (1.35 - y) * 0.12);
      if (direction < 2) zz += (direction === 0 ? 1 : -1) * sag;
      else xx += (direction === 2 ? 1 : -1) * sag;
    }
    p.setXYZ(i, xx, y, zz);
    if ((i & 1023) === 1023) yield;
  }
  const nrm = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
  g.setAttribute('normal', nrm);
  for (let i = 0, il = ix.count; i < il; i += 3) {
    const vA = iArr[i], vB = iArr[i + 1], vC = iArr[i + 2];
    _sA.fromBufferAttribute(p, vA); _sB.fromBufferAttribute(p, vB); _sC.fromBufferAttribute(p, vC);
    _cb.subVectors(_sC, _sB); _ab.subVectors(_sA, _sB); _cb.cross(_ab);
    _nA.fromBufferAttribute(nrm, vA); _nB.fromBufferAttribute(nrm, vB); _nC.fromBufferAttribute(nrm, vC);
    _nA.add(_cb); _nB.add(_cb); _nC.add(_cb);
    nrm.setXYZ(vA, _nA.x, _nA.y, _nA.z); nrm.setXYZ(vB, _nB.x, _nB.y, _nB.z); nrm.setXYZ(vC, _nC.x, _nC.y, _nC.z);
    if ((i % 3072) === 3069) yield;
  }
  for (let i = 0, il = nrm.count; i < il; i++) {
    _nA.fromBufferAttribute(nrm, i); _nA.normalize(); nrm.setXYZ(i, _nA.x, _nA.y, _nA.z);
    if ((i & 2047) === 2047) yield;
  }
  nrm.needsUpdate = true;
  // 最後の囲みも刻む。ここだけ全頂点を三巡すると、法線を刻んでも一コマに山が残る。
  // 保存済みの位置を読むため、浮動小数点への丸めも従来の囲み計算と同じになる。
  const box = g.boundingBox = new THREE.Box3();
  for (let i = 0; i < p.count; i++) {
    _sA.fromBufferAttribute(p, i); box.expandByPoint(_sA);
    if ((i & 1023) === 1023) yield;
  }
  const sphere = g.boundingSphere = new THREE.Sphere();
  box.getCenter(sphere.center);
  let radiusSq = 0;
  for (let i = 0; i < p.count; i++) {
    _sA.fromBufferAttribute(p, i);
    radiusSq = Math.max(radiusSq, sphere.center.distanceToSquared(_sA));
    if ((i & 1023) === 1023) yield;
  }
  sphere.radius = Math.sqrt(radiusSq);
  return g;
}
export async function fallenPrebake(army, alive, pause) {
  if (army && F10_FALLQ && typeof WeakRef === 'function') fallenQueueOn(army);
  if (!army || !army.units?.length || globalThis.__apx?.fallenpreoff || typeof WeakRef !== 'function') return 0;
  // 12/12 F10（?f10lodlazy=1）：細かい形を遠い兵の分まで作らなくなったので、開戦の一コマ目に本人の近くの兵の分を一度に作らないよう、
  //   本人から 30m（近さの境 16m＋先作りの 14m）の内の兵の細かい形だけ、ここ（支度の間）で一刻み 8ms ずつ先に作る。作った形は下の作り置きにも入る
  if (F10_LODLAZY_PRE) {
    const P = army.units.find((u) => u.isPlayer)?.pos;
    let t1 = performance.now();
    if (P) for (const u of army.units) {
      if (!u.pos || (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 > 900) continue;
      for (const m of [u.body, u.head]) { const L = m && m.userData.lod; if (L && L.peekHi && !L.peekHi()) void L[0]; }
      if (performance.now() - t1 > 8) { await pause(); if (!alive()) return 0; t1 = performance.now(); }
    }
  }
  const keep = army._fallenPre || (army._fallenPre = []), seen = new Set(), srcs = [];
  for (const u of army.units) {
    if (u.isPlayer || u.mounted || u.type === 'dummy' || !u.body) continue;
    const lod = u.body.userData.lod;
    const gs = lod ? (lod.peekHi && !lod.peekHi() ? [lod[1]] : [lod[0], lod[1]]) : [u.body.geometry];
    for (const g of gs) {
      const sp = g?.attributes?.position, m = g?.attributes?.mtl;
      if (!sp || !sp._unitShape || _gpuHeld(g)) continue;
      // 同じ共有の形・同じ布の印の並びは一度だけ（mtl の属性ごとに一つ選ぶ。中身の同じ並びは bentShared の鍵がまとめる）
      const key = m || sp;
      if (!seen.has(key)) { seen.add(key); srcs.push(g); }
    }
  }
  let n = 0, t0 = performance.now();
  const had = new Set(keep);
  for (const g of srcs) {
    if (_gpuHeld(g) && !globalThis.__apx?.fallenprerb) continue;   // 12/12 t44 改修01：一コマ返す間に手放された形は飛ばす（読み戻すと GPU の描き終わりを待つ。倒れた時に今までの道で曲げる）
    for (let d = 0; d < 4; d++) { const e = bentShared(g, d, true); if (e && !had.has(e)) { had.add(e); keep.push(e); n++; } }
    if (performance.now() - t0 > 8) { await pause(); if (!alive()) break; t0 = performance.now(); }
  }
  BENT_STAT.pre = (BENT_STAT.pre || 0) + n;
  return n;
}
function bendFallen(src, direction, plain = false, noFinish = false) {
  if (!plain && typeof WeakRef === 'function') { const s = bentShared(src, direction); if (s) return s; }
  // 12/11 改修01 t44：共有の曲げた形（plain）は位置と法線しか使わない。丸写し（clone）すると兵ごとの色・uv なども GPU から読み戻していた（天王寺 1.4MB）。
  //   位置だけ写し、布の印（mtl）と index は元を借りる。?apx の bendrb で前の通り
  const lean = plain && !globalThis.__apx?.bendrb;
  let g;
  if (lean) { g = new THREE.BufferGeometry(); g.setAttribute('position', src.attributes.position.clone()); if (src.attributes.mtl) g.setAttribute('mtl', src.attributes.mtl); if (src.index) g.setIndex(src.index); g.userData = {}; }
  else g = src.clone();
  const p = g.attributes.position, m = g.attributes.mtl;
  // 元の形の表の鍵（ck）を写さない（作り直した時に元の鍵の表へ倒れた形を入れてしまう）
  delete g.userData.ck; delete g.userData.cpuUse; delete g.userData.gpuUse;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const chest = Math.max(0, 1 - Math.abs(y - 1.16) / 0.3);
    let xx = x, zz = z * (1 + chest * 0.12);
    // 布だけを地面側へ垂らす。肩・帯と、鉄の草摺は形を保つ。
    if (m && Math.floor(m.getX(i)) % 8 === 0 && y > 0.65 && y < 1.35 && (Math.abs(x) > 0.22 || Math.abs(z) > 0.22)) {
      const sag = Math.min(0.07, (1.35 - y) * 0.12);
      if (direction < 2) zz += (direction === 0 ? 1 : -1) * sag;
      else xx += (direction === 2 ? 1 : -1) * sag;
    }
    p.setXYZ(i, xx, y, zz);
  }
  if (noFinish) return g;   // 12/25 F73 ?f73fallcp：法線と囲みは次の歩で（f73FallTick）
  g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

// 元の材質を変えず、薄さ四段の材質を敵味方で共用する。
const fadeMats = new Map();
let groundObjects = new WeakMap();
const groundFlagMats = new Map();
// 倒れた体の元の色と濡れ方を保ち、顔・縅・籠手・脛当を弱い散乱光で拾う。
// 同じ材質の兵は補光用も共有する。部品や光源は増やさない。
const fallenMats = new Map();
export function fallenMaterial(src) {
  if (!src || src.userData?.fallenContour || src.userData?.faded) return src;
  // iPhone（MEM_TIGHT）は補光の変種を作らない：兵の材質ごとに描き方が倍（単体・束の二つずつ）になり、桶狭間の支度で 247 の描き方のうち約五十がこれだった。
  //   初めて遊ぶ時（描き方の貯えが無い）の支度で GPU の記憶と時間が跳ね、iPhone12 が始まってすぐ落ちた報告（docs/experts_1111/perf.md）
  if (MEM_TIGHT) return src;
  let mat = fallenMats.get(src);
  if (mat) return mat;
  if (Array.isArray(src)) mat = src.map(fallenMaterial);
  else {
    if (!src.isMeshStandardMaterial && !src.isMeshLambertMaterial && !src.isMeshPhongMaterial) return src;
    mat = cloneWaterMaterial(src);
    mat.userData.fallenContour = true;
    // 兵の束（units.js batchDraw）が、倒れた兵も同じ補光の束で描けるよう元の材質を覚える
    Object.defineProperty(mat.userData, 'fallenSrc', { value: src, configurable: true });
    mat.customProgramCacheKey = () => src.customProgramCacheKey() + '|fallenContour';
    mat.onBeforeCompile = (sh, renderer) => {
      src.onBeforeCompile(sh, renderer);
      sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // 色の付いた面の明るさを底上げし、見る角度の浅い縁だけ少し強くする。
        float fallenRim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
        reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.12 + fallenRim * 0.1)
          + vec3(0.012, 0.014, 0.017) * fallenRim;`);
    };
  }
  fallenMats.set(src, mat);
  // 材質の配列も次の半秒に作り直さない。
  fallenMats.set(mat, mat);
  return mat;
}
// 倒れた体の材質を前もって作る（main.js が支度の間に絵の仕組みを作るため）
export function fallenVariant(src) { return fallenMaterial(src); }
function groundFlagMaterial(src) {
  let mat = groundFlagMats.get(src);
  if (!mat) {
    // 地に伏せた布ははためかせない。汚れた色だけを共有し、低画質でも束ねられる。
    mat = cloneWaterMaterial(muddyFlag(src));
    mat.transparent = false; mat.opacity = 1; mat.forceSinglePass = true;
    // 12/10 クラウドさ（おかしい所 758・759 高遠の黒い板・黒い楔）：写しは旗の式を持たず、絵の黒地が泥の色を掛けても黒いまま地に伏せた。
    //   暗い所だけ泥の濃い茶へ（units_flags.js MUD_LIFT_GLSL・?k758=0 で前）
    if (K758) {
      mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', MUD_LIFT_GLSL + '\n#include <alphamap_fragment>'); };
      mat.customProgramCacheKey = () => '地に伏せた布k758';
    }
    groundFlagMats.set(src, mat);
  }
  return mat;
}
// 支度と本番で、地に伏せた旗も同じ材質を使う。
export function groundFlagVariant(src) { return groundFlagMaterial(src); }
// 12/10 おかしい所 815 山崎・954 巌石城（759 高遠も）「黒い大きな板が地面に浮く・刺さる」：寝かせた幟（隊旗）は布の真ん中の
//   ±0.5m の坂（heightAt）だけで傾けていた。長い幟（数 m）は曲輪の床・段・塀の際（groundAt）や坂の曲がりをまたぐと、片端が宙へ
//   上がり片端が地へ刺さった黒い板になる。布の両端と竿の先の下の地面を groundAt で測り、端と端を結ぶ傾きへ寝かせ直し、
//   それでも 0.3m より離れる所（段・塀をまたぐ）には残さない（背の旗のまま）。?k954=0 で前（台帳の K815 とは別）
const K954 = !(typeof location !== 'undefined' && /[?&]k954=0/.test(location.search));
const gfA = new THREE.Vector3(), gfB = new THREE.Vector3(), gfP = new THREE.Vector3(), gfDir = new THREE.Vector3(), gfWant = new THREE.Vector3(), gfTurn = new THREE.Quaternion();
const GF_PTS = [[-0.5, 0.36], [0.5, 0.36], [-0.5, -0.36], [0.5, -0.36], [0, -1.04], [0, 0]];
function seatGroundFlag(m, g, world, y) {
  if (!g.boundingBox) g.computeBoundingBox();
  const bb = g.boundingBox, top = bb.max.y, bot = Math.min(bb.min.y, -1.04), cx = (bb.min.x + bb.max.x) / 2;
  m.updateMatrixWorld(true);
  // 長い向き（局所 y）の両端の下の地面へ合わせる
  gfA.set(cx, top, 0).applyMatrix4(m.matrixWorld); gfB.set(cx, bot, 0).applyMatrix4(m.matrixWorld);
  const ga = groundAt(world, gfA.x, gfA.z, y), gb = groundAt(world, gfB.x, gfB.z, y);
  if (!Number.isFinite(ga) || !Number.isFinite(gb)) return false;
  gfDir.subVectors(gfA, gfB);
  const h = Math.hypot(gfDir.x, gfDir.z);
  if (h > 0.3) {
    gfWant.set(gfDir.x, ga - gb, gfDir.z).normalize(); gfDir.normalize();
    m.quaternion.premultiply(gfTurn.setFromUnitVectors(gfDir, gfWant));
  }
  // 竿の根と布の先の真ん中の高さへ置き直す
  m.updateMatrixWorld(true);
  gfA.set(cx, top, 0).applyMatrix4(m.matrixWorld); gfB.set(cx, bot, 0).applyMatrix4(m.matrixWorld);
  m.position.y += ((groundAt(world, gfA.x, gfA.z, y) - gfA.y) + (groundAt(world, gfB.x, gfB.z, y) - gfB.y)) / 2 + 0.03;
  m.updateMatrixWorld(true);
  // 布の四隅・竿の先・真ん中が地面から 0.3m より離れれば（段・塀・窪みをまたぐ）地に残さない
  const sx = bb.max.x - bb.min.x;
  for (const [px, py] of GF_PTS) {
    gfP.set(cx + px * sx, py < -1 ? bot : py >= 0.36 ? top : py <= -0.36 ? Math.max(bb.min.y, bot) : (top + bot) / 2, 0).applyMatrix4(m.matrixWorld);
    if (Math.abs(gfP.y - groundAt(world, gfP.x, gfP.z, y)) > 0.3) return false;
  }
  return true;
}
// 落ちた指物も竿と横木を残す。形と材質は一つだけ作り、布と同じ向きに寝かせる。
let groundFlagPoleGeo = null, groundFlagPoleMat = null;
function groundFlagPole() {
  if (!groundFlagPoleGeo) {
    const pole = new THREE.CylinderGeometry(0.012, 0.015, 1.4, 4);
    pole.translate(0, -0.34, 0.012);
    const bar = new THREE.CylinderGeometry(0.009, 0.009, 0.38, 4);
    bar.rotateZ(Math.PI / 2); bar.translate(0.18, 0.375, 0.012);
    groundFlagPoleGeo = mergeGeometries([pole, bar]);
    pole.dispose(); bar.dispose();
    groundFlagPoleMat = new THREE.MeshStandardMaterial({ color: 0x493723, roughness: 1 });
  }
  return new THREE.Mesh(groundFlagPoleGeo, groundFlagPoleMat);
}
const groundFlagGeos = new Map(), crumpledFlagGeos = new Map();
function groundFlagGeometry(src, crumpled = false) {
  // 戦ごとの作り替えで形が無くなった旗は、地に残さない（null を写せず落ちた）。
  if (!src?.attributes?.position) return null;
  const cache = crumpled ? crumpledFlagGeos : groundFlagGeos;
  if (cache.has(src)) return cache.get(src);
  const g = src.clone(), pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const x = pa.getX(i), y = pa.getY(i);
    if (crumpled) {
      // 横木の辺は保ち、下の布は縮んで皺になる。寝かせた後は地上二〜六センチ。
      const loose = Math.max(0, Math.min(1, (.36 - y) / .72));
      pa.setXY(i, x * (1 - loose * .18), y + loose * .08);
      pa.setZ(i, -.008 - Math.abs(Math.sin(x * 27 + y * 19)) * .035 * loose);
    } else pa.setZ(i, -Math.abs(Math.sin(x * 27 + y * 19)) * 0.018);
  }
  g.computeVertexNormals(); cache.set(src, g);
  return g;
}
function fadedMaterial(mat, step) {
  // 材質でない部品は複製しない。
  if (!mat?.isMaterial || typeof mat.clone !== 'function') return mat;
  let levels = fadeMats.get(mat);
  if (!levels) { levels = []; fadeMats.set(mat, levels); }
  if (!levels[step]) {
    // 濡れた材質の元への参照を保つ。通常の複製では参照が失われ、
    // 乾く時に薄れた材質を元と取り違えて、複製を重ねてしまう。
    const m = cloneWaterMaterial(mat);
    // 背の旗を遠い形へ戻す処理が、薄れた材質を上書きしないようにする。
    m.userData.faded = true;
    m.onBeforeCompile = mat.onBeforeCompile;
    m.customProgramCacheKey = mat.customProgramCacheKey;
    m.transparent = true; m.depthWrite = false; m.forceSinglePass = true;
    // 薄れる時も、布の外の透明な余白を板に戻さない。
    m.alphaTest = mat.alphaTest * (1 - step / 5);
    m.forceSinglePass = true;
    m.opacity = mat.opacity * (1 - step / 5);
    levels[step] = m;
  }
  return levels[step];
}
// 通常の上限百二十個と薄れ待ち四個は、読み込み時に入れ物を用意する。
// 一時的に増えた分も次から再利用し、戦や場面への参照は処理後に外す。
const litterPool = Array.from({ length: 128 }, () => ({ o: null, d: 0, i: 0, gone: false }));
const litterOrder = [];
const litterByFar = (a, b) => b.d - a.d || a.i - b.i;
export function fadedVariant(src) { return fadedMaterial(src, 1); }
// 12/12 F44：やり直しで生き返った兵の得物を手へ戻す時（battle_retry.js）、地で薄れかけた材質を元へ戻す
export function unfadeGround(o) { const st = groundObjects.get(o); if (st) { if (o.isMesh) o.material = st.material; groundObjects.delete(o); } for (const c of o.children) unfadeGround(c); }
// 12/19 F12（kaito K159「どんな時も透けさせない」・姉川 38〜44 秒：地に落ちた得物が五段で薄れて〔不透明度 0.8→0.2〕向こうの地面が透け、一コマ最大 3,752 画素）：
//   ?f12opaque=1 の時は薄れさせず濃いまま置き、寿命の終わりに今まで通り片付ける（透けの段を飛ばすだけ・数と寿命は同じ）。既定は切
function fadeObject(o, step) {
  if (!step || F12O.on) return;
  let state = groundObjects.get(o);
  if (state?.step === step) return;
  if (!state) {
    state = { step: 0, material: o.material, levels: [] };
    groundObjects.set(o, state);
  }
  state.step = step;
  if (o.isMesh) {
    const src = state.material;
    if (Array.isArray(src)) {
      // 複数材質の配列も一度作って使い回す。
      const levels = state.levels;
      if (!levels[step]) levels[step] = src.map(m => fadedMaterial(m, step));
      o.material = levels[step];
    } else o.material = fadedMaterial(src, step);
    o.castShadow = false;
  }
  for (const c of o.children) fadeObject(c, step);
}
let F75_MESH = true; try { F75_MESH = new URLSearchParams(location.search).get('f75mesh') !== '0'; } catch (e) {}
// 束ねる前の部品数で見積もるので、束ねられない顔・薄れた物も上限に入る。
function drawCost(o, fallen = false) {
  if (fallen && o.isMesh) o.material = fallenMaterial(o.material);
  let n = o.isMesh ? (Array.isArray(o.material) ? (o.geometry?.groups.length || o.material.length) : 1) * (o.castShadow ? 2 : 1) : 0;
  const ch = o.children;
  for (let i = 0; i < ch.length; i++) if (ch[i].visible) n += drawCost(ch[i], fallen);
  return n;
}

// 開戦時の落とし物も、実際に落ちた物と同じ寿命・距離・総数の枠で扱う。
let clashHat, clashArrow, clashHatMat, clashArrowMat;
// 元の共有素材が残ると弱参照の写しも残る。場面から外れた薄さの途中段階まで返す。
export function disposeBattleGround(resources) {
  k786HeapReset();   // K786 11：遠くの亡骸の群れ
  fallenBodies = new WeakMap();
  bentShapes.clear();
  for (const cache of [fallenMade, fadeMats, groundFlagMats, fallenMats, groundFlagGeos, crumpledFlagGeos]) {
    for (const value of cache.values()) resources.add(value);
    cache.clear();
  }
  resources.add([groundFlagPoleGeo, groundFlagPoleMat, clashHat, clashArrow, clashHatMat, clashArrowMat]);
  groundFlagPoleGeo = groundFlagPoleMat = null;
  clashHat = clashArrow = clashHatMat = clashArrowMat = null;
  groundObjects = new WeakMap();
}
function clashGroundKit() {
  if (clashHat) return;
  clashHat = new THREE.ConeGeometry(0.29, 0.12, 8, 1, true);
  clashHat.translate(0, 0.06, 0);
  const shaft = new THREE.CylinderGeometry(0.008, 0.008, 0.85, 4, 1, true);
  shaft.rotateZ(Math.PI / 2);
  const head = new THREE.ConeGeometry(0.025, 0.09, 4, 1, true);
  head.rotateZ(-Math.PI / 2); head.translate(0.47, 0, 0);
  const feather = new THREE.PlaneGeometry(0.12, 0.045); feather.translate(-0.32, 0, 0);
  const feather2 = feather.clone(); feather2.rotateX(Math.PI / 2);
  clashArrow = mergeGeometries([shaft, head, feather, feather2]);
  for (const g of [shaft, head, feather, feather2]) g.dispose();
  clashHatMat = new THREE.MeshLambertMaterial({ color: 0x514433, side: THREE.DoubleSide });
  clashArrowMat = new THREE.MeshLambertMaterial({ color: 0x66523a, side: THREE.DoubleSide });
}

export const ArmyGround = {
  seedClashGround(x, z, outer = false) {
    clashGroundKit();
    // 11/19 クラウドさ（本能寺 ⑥写真の残り）：hatDropRate 0 の戦（本能寺・一宮・小田原・杭瀬川…）でも、ここで斬り合いの跡に笠を二枚置いていて、夜の表庭で黒い円盤に見えた。笠を落とさない戦では置かない
    // 12/18 kaito 姉川：コードで組んだ笠が地面に黒い欠けに見えた。斬り合いの跡にも笠を置かない（army_combat.js K1218HAT と同じ・?k1218hat=1 で前）
    const hats = this.world.def.hatDropRate === 0 || !(typeof location !== 'undefined' && /[?&]k1218hat=1(&|$)/.test(location.search)) ? 0 : outer ? 1 : 2, arrows = outer ? 3 : 5, marks = outer ? 3 : 5;
    for (let i = 0; i < hats + arrows; i++) {
      const hat = i < hats, a = i * 2.399 + (outer ? 0.7 : 0);
      const r = 1.2 + (i % 4) * 0.75;
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r * (outer ? 2 : 1.2);
      if ((this.world.waterDepthAt?.(px, pz) || 0) > 0.1) continue;   // 11/25 K522：水の上に笠・矢を浮かせない
      const o = new THREE.Mesh(hat ? clashHat : clashArrow, hat ? clashHatMat : clashArrowMat);
      o.position.set(px, groundAt(this.world, px, pz, this.world.heightAt(px, pz)), pz);
      o.rotation.set(hat ? 0.15 : 0, a, hat ? 0.2 : 0);
      slopeLitter(o, this.world, o.position.y); contactLitter(o, this.world, o.position.y);
      this.scene.add(o); this.keepLitter(o);
    }
    for (let i = 0; i < marks; i++) {
      const a = i * 2.4 + 0.4, r = 0.6 + i * 0.62;
      // 血を控える設定と、既存の三十二枚の上限はそのまま使う。
      this.stain(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.85 + (i % 3) * 0.28, 120);
    }
  },
  foldGroundFlag(flag) {
    const g = groundFlagGeometry(flag.geometry, true);
    if (!g) return;
    flag.geometry = g;
    flag.material = groundFlagMaterial(flag.material);
    // 柄への留め位置と布の長さは保つ。縮小すると乳が竿から離れてしまう。
  },
  fadeGround(o, step) { fadeObject(o, step); },
  keepLitter(o) {
    // 11/17 K364：町・陣中・道場では、地面に落ちた笠・得物・矢を残さない（平野の本陣で、開いて一秒の内に落ちた笠と棒が道の脇に転がったまま見えた）
    if (this.noLitter && o) { o.visible = false; if (o.parent === this.scene) this.scene.remove(o); return; }
    if (!o || o.parent !== this.scene || o.userData.groundKept) return;
    o.userData.groundKept = true;
    const list = this.litter || (this.litter = []);
    list.push(o);
    o.userData.groundAt = this.time;
    // 同じ足元へ槍・矢・落ちた具足を積み上げない。落ちた時だけ近い跡を数える。
    let nearby = 0, oldest = null;
    for (const a of list) {
      if (a === o || a.userData.groundFadeAt != null || Math.abs(a.position.y - o.position.y) > 0.6) continue;
      if ((a.position.x - o.position.x) ** 2 + (a.position.z - o.position.z) ** 2 > 4) continue;
      nearby++;
      if (!oldest || a.userData.groundAt < oldest.userData.groundAt) oldest = a;
    }
    // 12/27 F94（?f94yari=1・既定は切）：同じ足元に積もった時に古い物を薄めて消すのは、落ちた長柄では行わない（映っている所で長柄が消える。長柄の片付けは下の groundTick の視野の判じ一か所で）
    if (nearby >= (this.world.def.spreadFalls ? 2 : 4) && oldest && !(oldest.userData.groundSpear && f94yOn())) { oldest.userData.groundFadeAt = this.time; fadeObject(oldest, 1); }
    const cap = 120;
    this.trimLitter(cap);
  },

  trimLitter(cap = 120) {
    const list = this.litter;
    if (!list) return;
    let active = 0;
    for (let i = 0; i < list.length; i++) if (list[i].userData.groundFadeAt == null) active++;
    if (active <= cap && list.length <= cap + 4) return;
    const view = this._groundView || this.playerUnit?.pos;
    // 遠さは一個につき一度だけ。遠い順、同距離なら元の配列順を保つ。
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      const entry = litterPool[i] || (litterPool[i] = { o: null, d: 0, i: 0, gone: false });
      entry.o = o; entry.i = i; entry.gone = false;
      entry.d = view ? (o.position.x - view.x) ** 2 + (o.position.z - view.z) ** 2 : this.time - o.userData.groundAt;
      litterOrder.push(entry);
    }
    litterOrder.sort(litterByFar);
    for (let i = 0; active > cap && i < litterOrder.length; i++) {
      const entry = litterOrder[i], o = entry.o;
      if (o.userData.groundFadeAt != null || !(entry.d > -1)) continue;
      o.userData.groundFadeAt = this.time; fadeObject(o, 1); active--;
    }
    // 薄れ待ちは四つまで。外す順も元と同じで、配列は最後に一度だけ詰める。
    let over = list.length - (cap + 4), removed = 0;
    for (let i = 0; over > 0 && i < litterOrder.length; i++) {
      const entry = litterOrder[i], o = entry.o;
      if (o.userData.groundFadeAt == null || !(entry.d > -1)) continue;
      this.scene.remove(o); entry.gone = true; over--; removed++;
    }
    if (removed) {
      let w = 0;
      for (let i = 0; i < list.length; i++) if (!litterPool[i].gone) list[w++] = list[i];
      list.length = w;
    }
    for (let i = 0; i < litterOrder.length; i++) litterOrder[i].o = null;
    litterOrder.length = 0;
  },

  fallenKit(u) {
    if (u.groundKit || u.isPlayer || u.type === 'dummy') return;
    u.groundKit = true;
    // 11/22 K639 ⑮（kaito「地面にまだ刀や槍が浮いている」）：倒れる動きが回らなかった亡骸（遠くで倒れた・動きを間引かれた）は、
    //   体だけ寝かせて手の得物が立った姿の高さに残っていた。寝かせる前に手から地へ落とす（落とせば dropWeapon が地面に着ける）
    if (u.wpn && u.wpn.parent && u.dropped !== u.wpn) { this.dropWeapon(u); u.wpnKind = 'none'; }
    if (u.body && !u.mounted && !u.death?.aid) {
      const side = Math.abs(u.mesh.rotation.z) > Math.abs(u.mesh.rotation.x);
      const direction = side ? (u.mesh.rotation.z > 0 ? 3 : 2) : (u.mesh.rotation.x > 0 ? 0 : 1);
      const lod = u.body.userData.lod;
      // 画質「低」の遠い形（9m より先）は布の垂れ（数cm）を作り分けない。倒れた向きごとに束が四つに分かれていた
      // 11/24 K643 クラウドか（桶狭間の戦の中で残る記憶）：倒れた兵ごとに近くの細かい形まで作って曲げ、その写しを戦の終わりまで抱えていた
      //   （描かずの桶狭間 6分で曲げた写し 1533・66MB＝戦の中で増える ArrayBuffer の半分。細かい形の作りも +15MB）。
      //   細かい形をまだ作っていない亡骸（遠くで倒れた兵）は、遠い形だけ今曲げ、細かい形はカメラが近づいた時に作って曲げる（見た目は同じ）
      if (lod && lod.peekHi && !lod.peekHi()) lodSwapLazy(u.body, () => fallenBody(lod[0], direction), fallenBody(lod[1], direction), lod[2]);
      else if (lod) lodSwap(u.body, fallenBody(lod[0], direction), fallenBody(lod[1], direction), lod[2]);
      else u.body.geometry = fallenBody(u.body.geometry, direction);
    }
    this.keepLitter(u.dropped); this.keepLitter(u.hatOff);
    // 折れるのは一部の槍だけ。既存の柄と穂の形を二つに分ける。
    const w = u.dropped, F = w?.userData.flex;
    if (F && w.parent === this.scene && u.id % 7 === 0 && !f94yOn()) {   // 12/27 F94（?f94yari=1）：折れた先の一片（持ち主の無い黒い棒）を作らない
      w.geometry = F.G.s0;
      const a = F.a;
      a.userData.groundSpear = true; a.userData.owner = u;   // K1227YARI：折れた先も持ち主の体と一緒に見る
      w.remove(a); a.visible = F.b.visible = true;
      a.position.set(0, 0, F.G.j1).applyQuaternion(w.quaternion).add(w.position);
      a.quaternion.copy(w.quaternion); a.rotateY(0.28);
      a.position.x += Math.cos(u.heading) * 0.18;
      a.position.z -= Math.sin(u.heading) * 0.18;
      a.position.y = this.world.heightAt(a.position.x, a.position.z) + 0.035;
      if (true) {
        a.rotation.set(0, w.rotation.y + 0.28, 0, 'YXZ');
        slopeLitter(a, this.world, u.pos.y);
        flattenLitter(a);
        contactLitter(a, this.world, u.pos.y, 0.025);
        // 折れた後の元の柄も、残った長さで接地し直す。
        contactLitter(w, this.world, u.pos.y, 0.025);
      }
      this.scene.add(a); this.keepLitter(a);
    }
    // 弾よけを持っていた兵だけ、その竹束を残す。体が消えても盾まで消さない。
    const shield = u.tatake;
    if (shield?.parent === u.mesh) {
      const a = u.heading, sx = Math.sin(a), sz = Math.cos(a);
      const x = u.pos.x + sx * 0.65, z = u.pos.z + sz * 0.65;
      if (!this.world.inWaterAt(x, z)) {
        const y0 = this.world.heightAt(x, z), y1 = this.world.heightAt(x + sx * 1.8, z + sz * 1.8);
        shield.position.set(x, y0 + 0.09, z);
        shield.rotation.set(Math.PI / 2 + Math.atan2(y0 - y1, 1.8), a, 0, 'YXZ');
        shield.castShadow = false;
        this.scene.add(shield); this.keepLitter(shield);
      }
    }
    // 身に付けていた旗だけを残す。持っていない盾は増やさない。
    // 11/8 critic60（九5・山崎 31）：兵のいない所に倒れた指物の板が何枚も並んだ。地に残すのは旗持ちと十六人に一人だけ
    if (!u.flag || !(u.tag === 'flag' || u.id % 16 === 0)) return;
    const crumpled = !!this.world.def.crumpledFlags || F91CR;   // 12/28 F91 K1698：地に伏せる旗の既定を皺の布に（?f91crumple=1・既定切）
    const a = u.heading + u.id * 0.73, x = u.pos.x + (crumpled ? u.death?.sx || 0 : 0) + Math.sin(a) * 0.8, z = u.pos.z + (crumpled ? u.death?.sz || 0 : 0) + Math.cos(a) * 0.8;
    if (this.world.inWaterAt(x, z)) return;
    const fg = groundFlagGeometry(u.flag.geometry, crumpled);
    if (!fg) return;
    const m = new THREE.Mesh(fg, groundFlagMaterial(u.flagMat || u.flag.material));
    m.scale.copy(u.flag.scale);
    if (crumpled) m.scale.multiplyScalar(Math.min(1, 1.15 / Math.max(m.scale.x, m.scale.y)));
    m.add(groundFlagPole());
    m.position.set(x, this.world.heightAt(x, z) + 0.025, z);
    const gx = this.world.heightAt(x + 0.5, z) - this.world.heightAt(x - 0.5, z);
    const gz = this.world.heightAt(x, z + 0.5) - this.world.heightAt(x, z - 0.5);
    m.rotation.set(Math.PI / 2 - Math.atan(gx * Math.sin(a) + gz * Math.cos(a)), a, Math.atan(gx * Math.cos(a) - gz * Math.sin(a)), 'YXZ');
    if (K954 && !seatGroundFlag(m, fg, this.world, u.pos.y)) return;
    this.scene.add(m); this.keepLitter(m);
    if (m.userData.groundKept) { u.groundFlag = m; m.userData.f17flag = 1; }
    u.flag.visible = false;
  },

  // 12/25 K1265：体だけ先に連れ去られた者（手当てで運ばれた・捕虜）の得物と笠は、落ち物の見回りに入れてすぐ薄れさせる
  //   （前は見回りに入らず、亡骸の無い所に槍だけがずっと残った。?k1265=0 で前）
  retireKit(u) {
    if (!K1265) return;
    for (const o of [u.dropped, u.hatOff]) {
      if (!o || o.parent !== this.scene) continue;
      this.keepLitter(o);
      if (o.userData.groundKept && o.userData.groundFadeAt == null) { o.userData.groundFadeAt = this.time; fadeObject(o, 1); }
    }
  },

  clearCorpse(index) {
    // K1792：上限・霧・戦ごとの片付けが、見えている亡骸を一コマで消さない。沈め始めて、沈み終えてから片付ける
    const w = K1792 ? this.dead[index] : null;
    if (w && !(w.sinkT >= K1792_DUR) && !w.death?.aid && this.corpseInView(w)) { if (!w.k1792) this.k1792Start(w); return; }
    const u = this.dead.splice(index, 1)[0];
    if (u.death?.aid) this.endAid(u);
    // 上限による片付けも、倒れる姿勢と床への接地を先に完了する。
    if (u.death && !u.mounted && u.death.t < DEATH_END)
      this.animDeath(u, DEATH_END - u.death.t, false);
    this.dropWeapon(u);
    this.fallenKit(u);
    this.corpseAt(u, -1);
    if (!u.k1792) k786Heap(this, u);   // K786 11：遠く（30m 先）の片付けは亡骸の群れの形へまとめる（gore_k786.js）
    u.gone = true;
    this.scene.remove(u.mesh);
    // 上限に達して倒れる途中で片付けた時も、手の槍は地面に残す。
    this.keepLitter(u.dropped); this.keepLitter(u.hatOff);
    // 12/25 K1265（討たれた所に得物だけ残り、亡骸が無い）：短い得物（刀・鉄砲・弓）と笠は 95〜120 秒残るのに、亡骸は見ていない間に 22 秒で片付くので、
    //   野に得物と笠だけが転がって見えた。亡骸を片付ける時に、その兵の落とした得物と笠も一緒に薄れさせて片付ける（物は減る方向・重さは増えない）。?k1265=0 で前
    if (K1265) for (const o of [u.dropped, u.hatOff]) if (o && o.parent === this.scene && o.userData.groundKept && o.userData.groundFadeAt == null) { o.userData.groundFadeAt = this.time; fadeObject(o, 1); }
    const gf = F17_FLAG && u.groundFlag;
    if (gf && gf.parent === this.scene && gf.userData.groundFadeAt == null) { gf.userData.groundFadeAt = this.time; fadeObject(gf, 1); }
    for (const a of this.arrows) if (a.host === u) a.life = 0;
  },

  // 討たれた兵は倒れ切ってしばらく後、地へ沈んで消える（10/27 tarapon「倒れた兵が邪魔」）。
  //   骨の人・VAT・軽い形は u.mesh の高さ、絵札は u.pos の高さで描くので、両方を下げる。名のある者・馬上・運ばれる者は残す
  //   沈みは胴の厚みほど（0.25m）で止めて片付ける。深く沈めると、斜面や座った亡骸で頭だけが土から出て見える（10/28）
  sinkCorpses(dt) {
    const SINK_AT = 22, SINK_DUR = 2.5, DEPTH = 0.25;
    // 12/05 クラウド F15（1.11「近づくと消える兵」）：亡骸が 48 を超えると、画面の中・18〜32m の亡骸まで 22 体が一度に沈んで消えた（摺上原 act bot 93秒）。
    //   超えた数（沈み始めた分を引く）だけを片付け、見ていない亡骸を先に回す（数の上限 48 と重さは今のまま）。?k153s=0 で前
    let over = K153_SINK ? this.dead.length - 48 : 0;
    if (over > 0) for (const u of this.dead) if (u.sinkY !== undefined) over--;
    if (over > 0) for (let i = this.dead.length - 1; i >= 0 && over > 0; i--) {
      const u = this.dead[i];
      if (u.sinkY !== undefined || u.isPlayer || u.name || u.keep || u.mounted || u.type === 'dummy' || u.type === 'busho' || !u.death || u.death.aid) continue;
      if (u.death.t < DEATH_END || u.death.throe > u.death.th || this.time - (u.killedAt ?? this.time) < SINK_AT || this.corpseInView(u)) continue;
      u.sinkY = u.pos.y; over--;
    }
    for (let i = this.dead.length - 1; i >= 0; i--) {
      const u = this.dead[i];
      if (u.isPlayer || u.name || u.keep || u.mounted || u.type === 'dummy' || u.type === 'busho' || !u.death || u.death.aid) continue;
      if (u.death.t < DEATH_END || u.death.throe > u.death.th || this.time - (u.killedAt ?? this.time) < SINK_AT) continue;
      // 11/17 K365 cloud-40：見ている前で亡骸が土へ溶けるように沈むと作り物に見える。画面の内・60m 内の亡骸は、
      //   数が多すぎる（48 超）か九十秒たつまで残し、目を離した間に片付ける（片付けの重さと「邪魔」の訳は今のまま）
      // 11/19 K365 cloud-40（物差し Total War）：振り向いた間に 22 秒で消えるので、戦った跡の野に亡骸が残らなかった。本人の周り 35m の亡骸は見ていなくても九十秒残す（数 48 の上限は今のまま）
      if (u.sinkY === undefined && this.dead.length <= 48 && this.time - (u.killedAt ?? this.time) < 90 && (this.corpseInView(u) || this.dead.length <= 30 && this.corpseNear(u, 35))) continue;   // 見ていない所に残すのは亡骸 30 まで（一体で描く回数 約 20・三角 約 2 万。重さの上限を見ている時の 48 より低く）
      // F15：見ている亡骸は九十秒を過ぎても目の前で沈めない（摺上原 91秒・開戦の斬り合いの亡骸 15 体が 6〜16m で一度に沈んだ）。数が 48 を超えた分だけ沈める
      //   超えた分でも、見ている亡骸を沈め始めるのは 0.4 秒に一体まで（摺上原 94秒：超えた 13 体が画面の中で同時に沈んだ。一度に消えて見えないように）
      if (K153_SINK && u.sinkY === undefined && this.corpseInView(u) && (this.dead.length <= 48 || over-- <= 0 || this.time < (this._sinkViewAt || 0))) continue;
      if (K153_SINK && u.sinkY === undefined && this.corpseInView(u)) this._sinkViewAt = this.time + 0.4;
      // F15：見ていない間に沈め始めた亡骸へカメラが向いたら、数が 48 内なら沈みを止めて待つ（摺上原 88秒：振り向いた先で 16〜25m の 17 体が消えた）
      if (K153_SINK && u.sinkY !== undefined && this.dead.length <= 48 && this.corpseInView(u)) continue;
      if (u.sinkY === undefined) u.sinkY = u.pos.y;
      if (F24SINK && u.sinkT === undefined) sinkPrebend(this, u);
      u.sinkT = (u.sinkT || 0) + dt;   // 12/24 F24：沈み始めに曲げた形を作り置きの列へ（片付けの時刻・兵の列・乱数は旗なしと同じ）
      if (u.sinkT >= SINK_DUR) { if (bendWait(u)) continue; this.clearCorpse(i); continue; }
      const k = u.sinkT / SINK_DUR, y = u.sinkY - DEPTH * k;
      // K1459（テスター 12/25 b18・岩村の段7 の宙の茶色い塊）：坂でずり落ちた亡骸の絵は、位置より横の低い地面に寝ている。
      //   沈める時に絵の高さを位置の地面に置き直すと 2〜3m 跳ね上がり、向いた所で沈みが止まると宙に浮いたままになる。絵は今の高さから下げる。12/27 既定・?k1459c=0 で前
      if (K1459C && u.sinkM0 === undefined) u.sinkM0 = u.mesh.position.y;
      u.pos.y = y; u.mesh.position.y = K1459C ? u.sinkM0 - DEPTH * k : y; u.mesh.updateMatrix(); u.mesh.matrixWorldNeedsUpdate = true;
    }
  },

  k1792Stay(u) {
    return u.isPlayer || u.keep || u.type === 'dummy' || !!u.death?.aid || !!(u.name && !u.isSub);
  },

  k1792Start(u) {
    u.k1792 = true; u.sinkT = 0; u.sinkY = u.pos.y; u.sinkM0 = undefined;
    if (F24SINK) sinkPrebend(this, u);
  },

  k1792Sink(dt) {
    let one = false;   // 沈み終えた亡骸（もう土の下で見えない）の片付けは一コマ一体まで。続けて倒れた隊が同じコマにまとめて片付かない
    for (let i = this.dead.length - 1; i >= 0; i--) {
      const u = this.dead[i];
      if (!u.k1792) {
        if (this.k1792Stay(u) || this.time - (u.killedAt ?? this.time) < K1792S) continue;
        if (u.death && !u.mounted && (u.death.t < DEATH_END || u.death.throe > u.death.th)) continue;
        this.k1792Start(u);
      }
      u.sinkT += dt;
      if (u.sinkT >= K1792_DUR) { if (!one && !bendWait(u)) { this.clearCorpse(i); one = true; } continue; }
      if (!u.mesh) continue;
      if (u.sinkM0 === undefined) u.sinkM0 = u.mesh.position.y;
      const d = (u.mounted ? K1792_DEPTH_UMA : K1792_DEPTH) * u.sinkT / K1792_DUR;
      u.pos.y = u.sinkY - d; u.mesh.position.y = u.sinkM0 - d; u.mesh.updateMatrix(); u.mesh.matrixWorldNeedsUpdate = true;
      // 落ちた得物（長槍）と笠も体と一緒に沈める（体だけ沈むと黒い棒が地面に残って見える）
      if (K1792KIT && !u.k1792kit) { u.k1792kit = [u.dropped, u.hatOff, F17_FLAG && u.groundFlag].filter(Boolean); for (const o of this.litter || []) if (o.userData.owner === u && !u.k1792kit.includes(o)) u.k1792kit.push(o); }
      const bou = K1792KIT && u.lsBou;
      if (bou && bou.m.userData.own?.[bou.i] === u) { bou.m.instanceMatrix.array[bou.i * 16 + 13] = bou.y - d; bou.m.instanceMatrix.needsUpdate = true; }
      for (const o of K1792KIT ? u.k1792kit : [u.dropped, u.hatOff]) if (o && o.parent === this.scene) { if (o.userData.k1792y == null) o.userData.k1792y = o.position.y; o.position.y = o.userData.k1792y - d; o.updateMatrix(); o.matrixWorldNeedsUpdate = true; }
    }
    return one;
  },

  corpseNear(u, r) {
    const view = this._groundView;
    return !!view && (u.pos.x - view.x) ** 2 + (u.pos.z - view.z) ** 2 <= r * r;
  },

  corpseInView(u) {
    const view = this._groundView, frustum = this._viewFrustum;
    if (!view || !frustum || (u.pos.x - view.x) ** 2 + (u.pos.z - view.z) ** 2 > (this.k89deck ? 130 * 130 : 60 * 60)) return false;   // K1889：甲板から撃つ戦は、寄せて見る遠い舟の亡骸も映っている間は残す
    const sphere = this._corpseSphere || (this._corpseSphere = new THREE.Sphere(new THREE.Vector3(), 3));
    sphere.center.copy(u.pos); sphere.center.y += 0.5;
    return frustum.intersectsSphere(sphere);
  },

  // 沈み終えて消えた亡骸・退いて消えた者を army.units から外す（10/31 iPhone 三木・設楽原が開戦2〜3分で落ちた元の一つ。
  //   援軍が出るたびに units が増え続け、毎コマの全員の巡りと、やり直しの写しが消えた兵まで抱えていた）。
  //   外すのは消えて2秒たった名の無い兵だけ（骨の人は humans_runtime が先に使い回しへ返す）。隊（g.units）には残す（隊の損耗の割合を変えない）
  reapGone(dt) {
    this._reapT = (this._reapT || 0) - dt;
    if (this._reapT > 0) return;
    this._reapT = 1;
    const U = this.units; let w = 0;
    // 12/12 クラウド 山崎の持ち主：一度に手放すのは SHED_CAP 人まで（units.js pruneGone と同じ訳）。残りは 0.25 秒後に続ける。?apx の shedall で前
    let cap = (typeof window !== 'undefined' && window.__apx?.shedall) ? Infinity : SHED_CAP;
    for (let i = 0; i < U.length; i++) {
      const u = U[i];
      if (u.gone && !u.alive && !u.isPlayer && !u.name && !u.keep && u.type !== 'busho' && u.type !== 'dummy' && !(K1756RS && u.group?.isRunner && u.hp > 0)) {
        if (u.goneAt === undefined) u.goneAt = this.time;
        else if (cap > 0 && this.time - u.goneAt >= 2 && !u.human && !u._humanBuild && !u.humanPending && !u.loopP && !this.dead.includes(u)) {
          cap--;
          if (u.mesh?.parent) u.mesh.parent.remove(u.mesh);
          shedModel(u);
          REAP.n++;
          continue;
        }
      }
      U[w++] = u;
    }
    U.length = w;
    if (cap <= 0) this._reapT = 0.25;
  },

  trimCorpses() {
    const cap = 40, view = this._groundView || this.playerUnit?.pos;
    const frustum = this._viewFrustum;
    // 見える体は数合わせで消さない。視野が分からない間も残す。
    if (!this.dead.length || !view || !frustum) return false;
    const sphere = this._corpseSphere || (this._corpseSphere = new THREE.Sphere(new THREE.Vector3(), 3));
    const player = this.playerUnit?.pos || view;
    let index = -1, oldest = Infinity, namedKept = 0;
    for (let i = this.dead.length - 1; i >= 0; i--) {
      const u = this.dead[i];
      if (u.isPlayer || u.death?.aid) continue;
      // 11/17 K353④ kaito：名のある将（武将）の討死の亡骸は片付けない（名と「討死」の札が上に出る。field_signs.js）。数人なので重さは増えない
      if (u.type === 'busho' && u.name && !u.isSub) continue;
      // 11/20 K440 クラウドせ（kaito「名のある武将が死んだら、名前の知らせだけでなく遺体を残す」）：busho の型でない名のある者
      //   （本能寺の森力丸・小姓衆・安田作兵衛、侍の型で置く敵将など）も、討死の知らせを出した亡骸は数合わせで片付けない。
      //   名のある亡骸が十二を超えた分だけ、古い順に今まで通り片付ける（重さの上限）。
      if (u.name && !u.isSub && ++namedKept <= 12) continue;
      if (u.mounted ? u.deadT < 4 : u.death ? u.death.t < DEATH_END : u.deadT < 1) continue;
      if ((u.pos.x - view.x) ** 2 + (u.pos.z - view.z) ** 2 < 225 ||   // 10/24：画面の外なら 15m より先から片付ける
          (u.pos.x - player.x) ** 2 + (u.pos.z - player.z) ** 2 < 225) continue;
      const far = this.time - u.killedAt >= 12 &&
        (u.pos.x - view.x) ** 2 + (u.pos.z - view.z) ** 2 > 85 ** 2 &&
        (u.pos.x - player.x) ** 2 + (u.pos.z - player.z) ** 2 > 85 ** 2;
      if (this.dead.length <= cap && !far) continue;
      // 頭や足、馬まで含む余白を取り、画面の外の古い体から片付ける。
      sphere.center.copy(u.pos); sphere.center.y += 0.5;
      if (!far && frustum.intersectsSphere(sphere)) continue;
      if (u.killedAt < oldest) { oldest = u.killedAt; index = i; }
    }
    if (index < 0 || bendWait(this.dead[index])) return false;
    this.clearCorpse(index);
    return true;
  },

  groundTick(dt, focus, cam) {
    if (this._fallenQ) fallenQueueTick(this);   // 12/12 F10（?f10fallq=1）：近くで作られた細かい形の倒れた形を少しずつ作り置く
    this.hatWarmTick?.();   // 12/12 クラウドし：倒れ始めた兵の笠の形を一コマ一つ先に作る（army_combat.js）
    // 足元は十組に分け、半秒で全員を巡る。兵数・足跡の頻度・踏み倒す量は保つ。
    // 長い停止の後も過去の足運びをまとめて再生しない。配列や待ち行列は作らない。
    this.groundStepT = (this.groundStepT || 0) + dt;
    const phases = Math.min(10, Math.floor((this.groundStepT + 1e-9) / 0.05));
    const phase = this.groundPhase || 0;
    if (phases) {
      this.groundStepT %= 0.05;
      // 丸め誤差で半秒の境目を次のコマへ持ち越さない。
      if (this.groundStepT > 0.05 - 1e-9) this.groundStepT = 0;
      this.groundPhase = (phase + phases) % 10;
    }
    const w = this.world, wet = w.rainLevel > 0.4 || w.wetness > 0.5;
    // 12/01 K738（6章の手3）：毎コマの巡りは番号で読む（for…of の入れ物を作らない）。前の足の位置は兵ごとの
    //   Float64Array(2) に置き、書くたびに小数の箱を作らない（初めて見た兵は今まで通り動き0）。同じ順・同じ値
    const U = this.units;
    if (phases) for (let k = 0; k < U.length; k++) {
      const u = U[k];
      if (!u.alive || u.isPlayer || u.type === 'dummy' || u.gone) continue;
      if ((u.id % 10 - phase + 10) % 10 >= phases) continue;
      const x = u.pos.x, z = u.pos.z;
      let gxz = u._groundXZ;
      if (!gxz) { gxz = u._groundXZ = new Float64Array(2); gxz[0] = x; gxz[1] = z; }
      const dx = x - gxz[0], dz = z - gxz[1];
      const moved2 = dx * dx + dz * dz;
      gxz[0] = x; gxz[1] = z;
      if ((moved2 < 0.0625 && !u.atk && !u.target) || moved2 > 100) continue;
      if (w.inWaterAt(x, z, u.pos.y)) {
        // 半秒ごとの足運びから確実に水を跳ねる。橋の上と遠い兵には出さない。
        const view = focus || this.playerUnit?.pos;
        // 雑賀の高画質の徒歩は、体の動き側で一歩ごとに跳ねる。二重に出さない。
        if (!(w.def.groundedMeleeMotion && !u.mounted) && moved2 >= 0.0625 && view && (x - view.x) ** 2 + (z - view.z) ** 2 < 30 ** 2) w.spray(x, z, u.mounted ? 5 : 3);
        continue;
      }
      if (NO_MARKS) continue;   // 10/24 kaito：足跡・踏み荒らし・土煙は作らない（全戦）
      if (w.inWaterAt(x, z) || Math.abs(u.pos.y - w.heightAt(x, z)) > 0.7) continue;
      // 土煙の描画距離によらず足跡を貯める。立ち合い中の足踏みも少しずつ草を倒す。
      const radius = u.mounted ? 1.5 : 0.9;
      const steps = Math.min(4, Math.max(1, Math.ceil(Math.sqrt(moved2) / (radius * 1.5))));
      const amount = (wet ? 8 : 5) * (u.mounted ? 1.6 : 1);
      // 走った区間にも跡を補う。半秒に最大四点、形や配列は作らない。
      for (let i = 1; i <= steps; i++) {
        const px = x - dx * (1 - i / steps), pz = z - dz * (1 - i / steps);
        if (!w.inWaterAt(px, pz)) w.stampWear(px, pz, radius, amount);
      }
      // 近い敵味方だけ、既存の四百枠に実際の足運びの向きで跡を残す。
      const view = focus || this.playerUnit?.pos;
      // 雨の踏み込みにも既存の土粒枠を使う。二秒に一度の兵だけ、足の後ろへ低く跳ねる。
      if (!S.reduceMotion && wet && w.def.wetEarthBursts && moved2 >= 0.0625 && view &&
          (x - view.x) ** 2 + (z - view.z) ** 2 < 18 ** 2 &&
          (u.id + Math.floor(this.time * 2)) % 4 === 0) {
        const stepLength = Math.sqrt(moved2);
        this.burst(x, u.pos.y + .035, z, u.mounted ? 4 : 2, 'dust',
          -dx / stepLength * .35, -dz / stepLength * .35, u.pos.y);
      }
      // 既存の煙の枠を使い、近い兵の踏み込みにだけ低い土煙を添える。
      // 半秒ごとの足運びを間引き、湿った岸や水面では乾いた煙を増やさない。
      if (!S.reduceMotion && !wet && moved2 >= 0.0625 && view &&
          (x - view.x) ** 2 + (z - view.z) ** 2 < 22 ** 2 &&
          (u.id + Math.floor(this.time * 2)) % 4 === 0 && w.dustVeil?.list.length < 18) {
        const dust = w.dustCloud(x, z, false, true);
        if (dust) { dust.s0 = 0.35; dust.s1 = u.mounted ? 2.1 : 1.2; dust.life = 1.4;
          dust.a *= 1.5; dust.rise = 0.035; dust.fin = 5; }
      }
      if (moved2 >= 0.0625 && view && (x - view.x) ** 2 + (z - view.z) ** 2 < 24 ** 2)
        w.footprint(x, z, u.mounted, Math.atan2(dx, dz));
    }
    // 布の垂れの形づくり・落とし物の接地は一コマ一人まで。
    // 一斉射撃で倒れた兵の四秒後に、全員分の複製と法線計算を重ねない。
    // 生きた兵の動きと当たりは待たせず、亡骸の元の姿も作業中は残す。
    // 上限超過と霧の外の片付けも一コマ一人。片付けは fallenKit を呼ぶので、形づくりと同じ枠を使う。
    this._groundView = cam || focus || this.playerUnit?.pos;
    let sunk = false; if (K1792) sunk = this.k1792Sink(dt); else this.sinkCorpses(dt);
    k786Tick(this, dt);   // K786：切れた部位の落ち・片付け
    this.reapGone(dt);
    const retired = sunk || this.trimCorpses();
    const deadCount = this.dead.length;
    for (let checked = 0; !retired && checked < deadCount; checked++) {
      const i = (this.groundKitNext || 0) % deadCount;
      this.groundKitNext = i + 1;
      const u = this.dead[i];
      if (u.groundKit || u.isPlayer || u.type === 'dummy' || this.time - u.killedAt < 4) continue;
      // 倒れた体の形を写す時、元の形が GPU にだけある時は読み戻す（GPU を待つ）。読み戻しを許すコマ（main.js の may）だけ
      if (needsReadback(u) && !(globalThis.__gpuOnly?.may?.() ?? true)) break;
      this.fallenKit(u);
      break;
    }
    // 半秒ごとの部品巡回を十コマへ分散する。表示の切替は数え終えてから一度で行い、描画予算を保つ。
    // 配列の写しを作らず、長い停止の後にも全件を一コマへ寄せない。
    this.groundT = (this.groundT || 0) - dt;
    if (!this.groundScanActive) {
      if (this.groundT > 0) return;
      this.groundT = 0.5;
      this.trimLitter(); k1819Tick(this);
      this.groundScanDead = this.dead.length - 1;
      this.groundScanLitter = (this.litter?.length || 0) - 1;
      this.groundScanQuota = Math.max(1, Math.ceil((this.dead.length + (this.litter?.length || 0)) / 10));
      this.groundScanActive = true;
    }
    let work = this.groundScanQuota;
    // 途中で画面外の古い亡骸が片付いた時も、配列の外を読まない。
    this.groundScanDead = Math.min(this.groundScanDead, this.dead.length - 1);
    while (this.groundScanDead >= 0 && work > 0) {
      const i = this.groundScanDead--;
      work--;
      const u = this.dead[i];
      if (u.isPlayer) continue;
      if (F75_MESH && !u.mesh) continue;   // 12/19 F75（上と同じ）
      u.groundDrawCost = drawCost(u.mesh, true);
    }
    const list = this.litter;
    this.groundScanLitter = Math.min(this.groundScanLitter, (list?.length || 0) - 1);
    while (this.groundScanDead < 0 && this.groundScanLitter >= 0 && work > 0) {
      const i = this.groundScanLitter--;
      work--;
      const o = list[i], age = this.time - o.userData.groundAt;
      if (K1227YARI && o.userData.groundSpear && o.userData.groundFadeAt == null && age > 0.5) {
        const w = o.userData.owner, q = w && (w.mesh?.position || w.pos);
        if (!w || w.gone || !q || (q.x - o.position.x) ** 2 + (q.z - o.position.z) ** 2 > 9) { o.userData.groundFadeAt = this.time; fadeObject(o, 1); }
      }
      const retiring = o.userData.groundFadeAt == null ? 0 : this.time - o.userData.groundFadeAt + 0.5;
      // 長い槍は八秒後から薄れ、二十秒で片付ける。短い得物と旗は元の時間を保つ。
      // 12/27 F94（K1226g kaito「地面に黒い棒が落ちている…こういうのほんとにやめて」・?f94yari=1・既定は切）：落ちた長柄（3〜5m の黒い棒）を時間で薄めて消すのをやめる
      //   （前は八秒で薄れ二十秒で消えた＝映っている所で物が消える）。映っている長柄は倒れた体と一緒に残し、体が片付く時（画面の外・K1265）に一緒に片付ける。
      //   映っていない長柄（画面の外・60m より先）は落ちて半秒で片付け、振り向いた時に体の無い棒だけが野に残らないようにする。視野が分からない間は前のまま
      const fs = o.userData.groundSpear && f94yOn() && this._viewFrustum && this._groundView;
      if (fs && o.userData.groundFadeAt == null) {
        const view = this._groundView, sp = this._f94Sphere || (this._f94Sphere = new THREE.Sphere(new THREE.Vector3(), 6));   // 長柄は握りから穂先まで 4m ほどある＝余りを 6m 取る
        sp.center.copy(o.position);
        const seen = (o.position.x - view.x) ** 2 + (o.position.z - view.z) ** 2 <= 60 * 60 && this._viewFrustum.intersectsSphere(sp);
        // 視野の外が二秒続いた物だけ片付ける（カメラを一瞬振っただけで、戻した時に無くなっていない）
        if (seen) o.userData.f94Out = undefined; else if (o.userData.f94Out == null) o.userData.f94Out = this.time;
        if (!seen && age >= 0.5 && this.time - o.userData.f94Out >= 2) { this.scene.remove(o); list.splice(i, 1); F94Y_STAT.bo++; continue; }
        // 体の無い長柄（持ち主が去った・亡骸が片付いた）の薄れは、上の K1227YARI（main・既定で入）がここより前で始める
        o.userData.groundDrawCost = drawCost(o);
        continue;
      }
      const fadeAt = o.userData.groundSpear ? 8 : 95, endAt = o.userData.groundSpear ? 20 : 120;
      if (retiring >= 2.5 || age >= endAt) { this.scene.remove(o); list.splice(i, 1); continue; }
      if (retiring > 0 || age > fadeAt) fadeObject(o, Math.min(4, Math.max(Math.ceil(retiring * 2), Math.ceil((age - fadeAt) / (o.userData.groundSpear ? 3 : 5)))));
      o.userData.groundDrawCost = drawCost(o);
    }
    if (this.groundScanDead >= 0 || this.groundScanLitter >= 0) return;
    this.groundScanActive = false;
    // 部品の木をたどる仕事だけを分散し、安い距離・予算の判定は同じ視点でまとめる。
    // 巡回の途中で増えた物にはここで数を付け、予算から漏らさない。
    let budget = 300;
    const view = this._groundView;
    for (let i = this.dead.length - 1; i >= 0; i--) {
      const u = this.dead[i];
      if (u.isPlayer) continue;
      if (F75_MESH && !u.mesh) continue;   // 12/19 F75：亡骸に形が無い時（長宗我部 c15 で数回に一度 drawCost が isMesh で落ちた）。12/24 全戦の通しで今も落ちたので既定を入に（?f75mesh=0 で前）
      const d = view ? (u.pos.x - view.x) ** 2 + (u.pos.z - view.z) ** 2 : 0;
      const cost = u.groundDrawCost ?? (u.groundDrawCost = drawCost(u.mesh, true));
      // 近い亡骸（35m）は予算に関わらず描く。元の距離と優先順を保つ。
      //   K1889：甲板から撃つ戦では、撃った先を寄せて見る遠い舟の亡骸を、画に映っている間は消さない（撃たれて倒れた兵が七十m の線で目の前から消えていた）
      const keep = this.k89deck && u.mesh.visible && d <= 130 ** 2 && this._viewFrustum?.intersectsSphere((_uttaSph || (_uttaSph = new THREE.Sphere())).set(u.pos, 2.6));
      u.mesh.visible = keep || d <= 70 ** 2 && (cost <= budget || d < 35 ** 2);
      if (u.mesh.visible) budget -= cost;
    }
    if (list) for (let i = list.length - 1; i >= 0; i--) {
      const o = list[i];
      const d = view ? (o.position.x - view.x) ** 2 + (o.position.z - view.z) ** 2 : 0;
      const cost = o.userData.groundDrawCost ?? (o.userData.groundDrawCost = drawCost(o));
      o.visible = d <= 65 ** 2 && cost <= budget;
      if (o.visible) budget -= cost;
    }
  },
};
