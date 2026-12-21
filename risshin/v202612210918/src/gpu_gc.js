// GPU に送った形（BufferGeometry）の片付け：three は geometry.dispose() を呼ばない限り GL の buffer を返さない
//   （WebGLGeometries は id → true しか持たないので、JS 側の参照が切れても GPU の buffer と info.memory.geometries は残る）。
//   兵の着せ替え（傷・落ちた笠・束の形）で形が入れ替わるたびに古い形が GPU に残り、桶狭間で 2 分半に 490 → 1766 個に増えて
//   iPhone の WebContent（WebGL の buffer も乗る）を 2GB まで押していた（10/19 実機）。
//   12 秒ごとに候補を調べ、読み戻しと返却は数コマへ分ける。
//   CPU の配列を手放した形（gpuOnly）は dispose の前に GPU から読み戻す（後でまた要る時に送り直せるように）
import * as THREE from 'three';
import { MEM_TIGHT } from './settings.js';
const MAP_GET = Map.prototype.get;   // K675：Map を keys で回す時の読み（上書きした get を通らない）

const UPLOADED = new Set();   // GPU へ送った形（three が dispose の聞き手を付けた物）
let hooked = false;
const F15GC = typeof location === 'undefined' || !/[?&]f15gc=0(&|$)/.test(location.search);   // 12/05 F15：返す物の無い見回りを飛ばす
export function hookGpuGeometries() {
  if (hooked) return; hooked = true;
  const P = THREE.BufferGeometry.prototype;
  const ael = P.addEventListener, disp = P.dispose;
  P.addEventListener = function (type, fn) { if (type === 'dispose' && !UPLOADED.has(this)) { UPLOADED.add(this); const k = this._own = GPU_GC.rt ? 'battle' : 'shared'; OWN[k]++; } return ael.call(this, type, fn); };
  P.dispose = function () { if (UPLOADED.delete(this)) OWN[this._own || 'shared']--; return disp.call(this); };
  // 12/04 F16：たどりを数コマに分ける間（mk）に場面へ足された物は、たどり終えた枝の下でも拾えるよう控えておく（下の markStep）
  const OP = THREE.Object3D && THREE.Object3D.prototype;
  if (OP && OP.add) { const add = OP.add; OP.add = function () { if (mk) for (let i = 0; i < arguments.length; i++) BARRIER.push(arguments[i]); return add.apply(this, arguments); }; }
}
export function uploadedGeometryCount() { return UPLOADED.size; }
// 12/11 改修04（docs/specs/perf_audit_1211.md 8 章）：GPU の形の持ち主の数（送った時に戦の中なら battle、外なら shared）。場面をたどらずに生きている数が読める
export const OWN = { shared: 0, battle: 0 };

// K675 Sanae：残す形の印。前は見回り（iPhone は6秒ごと）のたびに Set を clear して場面の形を全部入れ直していた。
//   JSC（iPhone の WebKit）は clear した Set・Map へ入れ直すたびに入れ物を作り直す（一つ約150〜200バイト）ので、見回りだけで
//   一秒に約2.5万回の作り捨てになっていた。形と属性に「何回目の見回りで残すと決めたか」の印（_kGen）を押し、並びは使い回しの配列に置く（答えは同じ）
let GEN = 1, PREV = 0;   // PREV：一つ前に終えた見回りの印（12/04 F16・分けたたどりの見落としの備え。0 は無し）
const _keep = [];   // この見回りで残すと決めた形（重なりなし）
const kept = (g) => g._kGen === GEN;
function keepGeo(g) { if (g && g.isBufferGeometry && g._kGen !== GEN) { g._kGen = GEN; _keep.push(g); } }
function keepReset() { GEN++; _keep.length = 0; }
// 残す形が使う属性（交互に詰めた属性は元の詰め物）と index の数。返す形がこれを他と共有していたら返さない：
//   three の dispose は共有の GL buffer ごと消し、生きている形の描き方（VAO）は消えた buffer を指したまま描けなくなる
//   （11/14 金ヶ崎：本人の胴の法線を共有した写しを返し、本人の体が毎コマ INVALID_OPERATION で消えていた）
const refKey = (a) => a && (a.isInterleavedBufferAttribute ? a.data : a);
// 属性ごとの「残す形からの数」も印（_kRefGen）と数（_kRefN）で持つ（前は Map を clear して入れ直していた）
//   12/04 F16：分けたたどりの時は、一つ前の見回りで残す形が使っていた数も見る（多い方）。今回たどり損ねた生きた形と分け合う属性を返さない
const refN = (r) => {
  const cur = r._kRefGen === GEN ? r._kRefN : 0;
  if (!PREV) return cur;
  const prev = r._kRefGen === PREV ? r._kRefN : r._kRefPG === PREV ? r._kRefPN : 0;
  return prev > cur ? prev : cur;
};
const refAdd = (r) => { if (r._kRefGen === GEN) r._kRefN++; else { r._kRefPG = r._kRefGen; r._kRefPN = r._kRefN; r._kRefGen = GEN; r._kRefN = 1; } };
function countKeepRefs() {
  for (let i = 0; i < _keep.length; i++) {
    const g = _keep[i];
    for (const k in g.attributes) { const r = refKey(g.attributes[k]); if (r) refAdd(r); }
    if (g.index) refAdd(g.index);
  }
}
function sharedWithLive(g, isKept) {
  const own = isKept ? 1 : 0;
  for (const k in g.attributes) { const r = refKey(g.attributes[k]); if (r && refN(r) > own) return true; }
  return !!g.index && refN(g.index) > own;
}
function keepObject(o) {
  if (!o || !o.isObject3D) return;
  o.traverse(keepOne);
}
// traverse に渡す手は作り置き（前は keepObject のたびに閉包を作っていた・K675）
function keepOne(c) {
  {
    keepGeo(c.geometry);
    const L = c.userData && c.userData.lod;
    // 11/18 クラウド 山崎の持ち主：lodSwapLazy の [0] は読むと細かい形を作る。for…of で読むと、巡回の初め（戦の12秒）に遠くの将の細かい甲冑まで
    //   全部作って一コマ0.9〜1秒止まっていた（山崎の大返しの本陣）。作った物だけを peekHi で覗いて守る
    if (L) { if (Array.isArray(L)) { if (L.peekHi) { keepGeo(L.peekHi()); for (let i = 1; i < L.length; i++) keepGeo(L[i]); } else for (const g of L) keepGeo(g); } else keepFrom(L, 2); }
    if (c.isBatchedMesh && c.geometry) keepGeo(c.geometry);
    // 影を焼く時だけ描く元の形（props_batch の小谷・設楽原の柵）。描かれない間に返すと CPU へ読み戻して 17MB ずつ残っていた（10/30 夜 設楽原 82MB）
    if (c.userData && c.userData.staticShadowGeometry) keepGeo(c.userData.staticShadowGeometry);
  }
}
// 表（Map・Set・配列・物）の中の形を 3 段まで拾う
function keepFrom(v, depth = 0) {
  if (!v || typeof v !== 'object' || depth > 3) return;
  if (v.isBufferGeometry) { keepGeo(v); return; }
  // 12/09 F21：世界の表（armyBatch.scene）から場面そのものを二度目に辿らない（第一段で辿り済み・後で足された物は BARRIER が拾う。k06 で一回 7〜11ms の山だった）
  if (v.isObject3D) { if (F21_MARK && mk && mk.ph >= 1 && v === mk.rt.scene && !window.__apx?.f21markOff) return; keepObject(v); return; }
  if (v.isMaterial || v.isTexture || v.isBufferAttribute || v.isInterleavedBuffer || v.isInterleavedBufferAttribute || ArrayBuffer.isView(v)) return;   // 属性の array を触ると手放した写しを読み戻す
  // Map は [k, v] の対で回すと JSC が一つごとに入れ物を作るので、keys と get で読む（K675）
  if (v instanceof Map) { for (const k of v.keys()) { keepFrom(k, depth + 1); keepFrom(MAP_GET.call(v, k), depth + 1); } return; }
  if (v instanceof Set) { for (const e of v) { if (Array.isArray(e)) { keepFrom(e[0], depth + 1); keepFrom(e[1], depth + 1); } else keepFrom(e, depth + 1); } return; }
  if (Array.isArray(v)) { for (const e of v) keepFrom(e, depth + 1); return; }
  for (const k in v) { const e = v[k]; if (e && typeof e === 'object') keepFrom(e, depth + 1); }
}

// clock：戦の中の時計（秒。描く時に形へ gpuUse の印を押す：main.js の renderBufferDirect）。idle：iPhone でこの秒数描かれない送り済みの形は GPU から返す（次に描く時に送り直す）
export const GPU_GC = { at: 0, every: MEM_TIGHT ? 6 : 12, last: { kept: 0, freed: 0, readback: 0, ms: 0 }, total: 0, clock: 0, idle: MEM_TIGHT ? 5 : 10, idleAgain: MEM_TIGHT ? 12 : Infinity, idleFreed: 0, idleMB: 0 };
let gcWork = null;
// 同期の読み戻しは一コマ一配列、返却は四つまで。候補の走査も六十四個・約半ミリ秒で区切る。
function readOneGeometryArray(g) {
  for (const k in g.attributes) if (g.attributes[k]?._gpuRef) { void g.attributes[k].array; return true; }
  if (g.index?._gpuRef) { void g.index.array; return true; }
  return false;
}
function needsRead(g) {
  for (const k in g.attributes) if (g.attributes[k]?._gpuRef) return true;
  return !!g.index?._gpuRef;
}
function gcStep() {
  const w = gcWork, t0 = performance.now();
  let scanned = 0, freed = 0, reads = 0;
  w.frames++;
  // 読み戻しは GPU の仕事が済むまで待つ。一つ目で待てば、同じコマの二つ目からはほとんど待たない。
  //   一コマ一つずつ分けると、読み戻しのたびに別のコマが固まる（10/27 tarapon「乱戦でカクつく」）。読み戻したコマは 3ms・八つまで続ける
  while (scanned < 64 && freed < (reads ? 12 : 4)) {
    // 返却や属性の調べが遅い端末では、個数の上限まで詰めず次のコマへ渡す。
    // 単発の処理は中断できないので、毎回少なくとも一つは進める。
    if ((scanned || freed) && performance.now() - t0 >= (reads ? 3 : 0.5)) break;
    if (w.pending) {
      const g = w.pending;
      // 巡回を始めてから再び描いた物は保つ。別の片付けで返した物も触らない。
      if (!UPLOADED.has(g) || g.userData.humanPooled || g.userData.gpuUse >= w.clock) { w.pending = null; continue; }
      // 読み戻しは許されたコマ（既に読み戻したコマか、十五コマに一度）だけ。ほかのコマは次へ回す
      if (needsRead(g) && !(globalThis.__gpuOnly?.may?.() ?? true)) break;
      if (readOneGeometryArray(g)) {
        w.readback++; if (w.pendingIdle) w.idleReadback++;
        if (++reads >= 8) break;
        continue;
      }
      g.userData.gpuUse = undefined;
      if (w.pendingIdle) g.userData.idleFreed = 1;
      g.dispose(); freed++;
      if (w.pendingIdle) { w.idle++; w.idleBytes += w.pendingBytes; }
      else w.freed++;
      w.pending = null;
      continue;
    }
    if (w.left-- <= 0) break;
    const next = w.iterator.next();
    if (next.done) { w.left = 0; break; }
    scanned++;
    const g = next.value, idle = kept(g);
    if (g.userData.humanPooled || g.userData.gpuUse >= w.clock) continue;
    // 12/04 F16：分けたたどりの見回りでは、一つ前の見回りで残した形は今回たどれなくても返さない（二度続けて要らない形だけ返す）
    if (!idle && w.sliced && g._kGen === PREV) continue;
    // 一度返して、また描かれて送り直した形は、もう返さない（idleAgain。10/31 iPhone 三木が開戦150秒に落ちた。
    //   向きを変えるたびに景色や兵の形を返しては送り直し、形の数が 450〜816 と揺れ続けていた）
    if (idle && (!MEM_TIGHT || g.userData.gpuUse === undefined || g.userData.gpuUse > w.clock - (g.userData.idleFreed ? GPU_GC.idleAgain : GPU_GC.idle))) continue;
    if (sharedWithLive(g, idle)) continue;
    let bytes = 0, need = 0, big = false;
    for (const k in g.attributes) {
      const a = g.attributes[k]; if (!a) continue;
      if (a._gpuRef) { need++; const n = a._gpuRef.len * a._gpuRef.ctor.BYTES_PER_ELEMENT; bytes += n; if (n > 8388608) big = true; }
      else if (idle && a._poolRef) bytes += a._poolRef.len * a._poolRef.ctor.BYTES_PER_ELEMENT;   // 量は前と同じに数える（配列には触らない）
      else if (idle && !a._sbLean && a.array) bytes += a.array.byteLength;   // 12/04 F20：束へ預けた配列（_poolRef・_sbLean）は量を数えるだけのために写し戻さない（三方ヶ原 46秒で写し戻し 121回・GPU 待ち7回）
    }
    if (g.index) {
      const a = g.index;
      if (a._gpuRef) { need++; const n = a._gpuRef.len * a._gpuRef.ctor.BYTES_PER_ELEMENT; bytes += n; if (n > 8388608) big = true; }
      else if (idle && a._poolRef) bytes += a._poolRef.len * a._poolRef.ctor.BYTES_PER_ELEMENT;   // 量は前と同じに数える（配列には触らない）
      else if (idle && a._f21lean) bytes += a._f21bytes || 0;   // 12/05 F21：当たり用の 16bit へ写して手放した城の束の番号（player.js camIdxLean）は、数えるだけのために組み直さない
      else if (idle && !a._sbLean && a.array) bytes += a.array.byteLength;   // 12/04 F20：束へ預けた配列（_poolRef・_sbLean）は量を数えるだけのために写し戻さない（三方ヶ原 46秒で写し戻し 121回・GPU 待ち7回）
    }
    // 描かれていない形を返す時、CPU の写しを手放した形は読み戻さない（読み戻すと WebContent の記憶が増える。10/30 実機の落ち）
    if (big || idle && (need || w.idleReadback + need > 32 || w.idleBytes + bytes > 6291456)) continue;
    // 12/11 改修01・04（docs/specs/perf_audit_1211.md 5・8 章）：戦の中では、CPU の写しを手放した形を返すための読み戻し（GPU 待ち）をしない。
    //   二度の見回りで誰も使っていない形でも、戦の間は GPU に置いたまま控え、戦を出る時（gpuGcRelease）にまとめて返す。
    //   控えが 48MB を越えた時だけ今までどおり読み戻して返す（記憶の上限の備え）。?apx の gcrb で前の通り
    if (need && !idle && !(typeof window !== 'undefined' && window.__apx?.gcrb) && DEFER.bytes + bytes <= 50331648) {
      if (!DEFER.set.has(g)) { DEFER.set.add(g); DEFER.bytes += bytes; DEFER.n++; }
      continue;
    }
    w.pending = g; w.pendingIdle = idle; w.pendingBytes = bytes;
  }
  const ms = performance.now() - t0;
  w.ms += ms; w.peakMs = Math.max(w.peakMs, ms);
  if (w.left > 0 || w.pending) return;
  const last = GPU_GC.last;
  last.kept = _keep.length; last.freed = w.freed; last.readback = w.readback;
  last.idle = w.idle; last.idleMB = +(w.idleBytes / 1048576).toFixed(1);
  last.ms = +w.ms.toFixed(1); last.peakMs = +w.peakMs.toFixed(1); last.frames = w.frames;
  last.markFrames = w.markFrames || 1; last.markMs = +(w.markMs || 0).toFixed(1); last.markPeakMs = +(w.markPeak || 0).toFixed(1); last.markPeakPh = w.markPeakPh; last.markPeakOne = w.markPeakOne;
  if (last.peakMs > (GPU_GC.worstMs || 0)) GPU_GC.worstMs = last.peakMs;
  GPU_GC.total += w.freed; GPU_GC.idleFreed += w.idle; GPU_GC.idleMB += w.idleBytes / 1048576;
  PREV = GEN; keepReset(); gcWork = null;
}
// 戦を出た時に、終えた戦（rt）と途中の仕事を手放す（11/8 docs/crash_1108.md：GPU_GC.rt が戦をまるごと残していた）
export const DEFER = { set: new Set(), bytes: 0, n: 0, released: 0 };
function releaseDeferred() {
  if (typeof window !== 'undefined') window.__gpuOnly?.flushHeld?.();   // main.js の dispose の控え（改修01）
  for (const g of DEFER.set) if (UPLOADED.has(g)) { g.dispose(); DEFER.released++; }
  DEFER.set.clear(); DEFER.bytes = 0;
}
export function gpuGcRelease() { releaseDeferred(); GPU_GC.rt = null; gcWork = null; ex = null; mk = null; BARRIER.length = 0; PREV = 0; keepReset(); }
// 12/04 クラウド F16（1.11 重さ・kaito「カクカク」）：見回りのたどり（場面・兵・表から残す形を拾う）は一コマで全部やっていた。
//   携帯は 6 秒ごとで、松川の 724 秒で一回 19.7〜30.3ms（docs/status/k111_e09_f16.md）＝6 秒ごとの固まり。返す方（gcStep）と同じく数コマに分ける。
//   戦の一回目の見回りは今まで通り一コマ（前の戦の形をすぐ返す・比べる前の見回りが無い）。二回目からは一コマ約 1.2ms ずつ：
//   場面の子・兵一人・表の一行ごとに区切る。分けた間の見落としの備えは三つ：
//   ① 見回りの始めより後に描いた形は残す（返す側の時計を始めに取り、返す前に送り済みの形を一巡して印を押す）
//   ② たどりの間に場面へ足された物（Object3D.add）は控えて、終わりにたどる
//   ③ 一つ前の見回りで残した形は今回たどれなくても返さず、分け合う属性の数も前の見回りの分を見る（二度続けて要らない形だけ返す）
//   ?apx の gcold で前の通り（毎回一コマ）
let mk = null;
const BARRIER = [];
const MARK_MS = 1.2;
const F21_MARK = typeof location === 'undefined' || !/[?&]f21mark=0/.test(location.search);
const A_KEYS = ['arrowPool', 'smokePool', 'flashBatchPool', 'litter', 'looseHorses', 'fallenHorses', 'extraBodies', 'arrows', 'smokes', 'impostors', 'imp'];
const W_KEYS = ['armyBatch', 'cullList', 'buildingDetails'];
function keepUnit(u) { keepObject(u.mesh); keepObject(u.hatOff); keepObject(u.dropped); keepObject(u.flag); keepObject(u.wpn); if (u.human) keepObject(u.human.root); }
function keepArmyBatch(A) {
  if (A.batch) for (const bm of A.batch.maps || []) for (const e of bm.values()) keepGeo(e.im && e.im.geometry);
  if (A.solo) for (const p of A.solo.pools.values()) { keepGeo(p.bm && p.bm.geometry); for (const g of p.geos) keepGeo(g); }
}
// 表の一番上の段だけ、一行ずつ区切ってたどる（Map・Set・配列。ほかは一度に）。済んだら true
function walkTop(m, v) {
  if (!m.sub) {
    if (v instanceof Map) m.sub = { it: v.keys(), map: v };
    else if (v instanceof Set) m.sub = { it: v.values() };
    else if (Array.isArray(v)) m.sub = { arr: v, i: 0 };
    else { keepFrom(v); return true; }
  }
  const S = m.sub;
  if (S.arr) { if (S.i < S.arr.length) { keepFrom(S.arr[S.i++], 1); return false; } }
  else { const x = S.it.next(); if (!x.done) { const e = x.value;
    if (S.map) { keepFrom(e, 1); keepFrom(MAP_GET.call(S.map, e), 1); }
    else if (Array.isArray(e)) { keepFrom(e[0], 1); keepFrom(e[1], 1); } else keepFrom(e, 1);
    return false; } }
  m.sub = null; return true;
}
function markStep() {
  const m = mk, rt = m.rt, A = rt.army, t0 = performance.now();
  m.frames++;
  let lastPh = m.ph, lastT = t0, worst = 0, worstPh = -1;   // 確かめ用：一つの仕事で一番長くかかった段（GPU_GC.last.markWorstPh）
  for (;;) {
    { const tn = performance.now(); if (tn - lastT > worst) { worst = tn - lastT; worstPh = lastPh; } lastT = tn; lastPh = m.ph; }
    if (m.ph === 0 && F21_MARK && !window.__apx?.f21markOff) {
      // 12/09 F21（k06 関ヶ原：見回りの一回が枠 1.2ms に対し本当は 7〜13ms）：場面の子一つの木を丸ごと一度に辿っていて（keepObject → traverse）、
      //   兵や景色の大きな組に当たると一歩に山が乗った。自分で持つ積みで一つずつ辿り、六十四ごとに時を見て区切る（辿る順・拾う形は traverse と同じ。
      //   途中で足された物は今まで通り BARRIER が拾う）。?f21mark=0 で前の通り
      if (!m.stk) { m.stk = []; keepOne(rt.scene); const C = rt.scene.children || []; for (let i = C.length - 1; i >= 0; i--) m.stk.push(C[i]); }
      const S = m.stk; let n = 0;
      while (S.length) {
        const o = S.pop(); if (!o || !o.isObject3D) continue;
        keepOne(o); const ch = o.children; for (let i = ch.length - 1; i >= 0; i--) S.push(ch[i]);
        if ((++n & 63) === 0 && performance.now() - t0 >= MARK_MS) break;
      }
      if (!S.length) { m.stk = null; m.ph = 1; m.i = 0; }
    } else if (m.ph === 0) {   // 場面：子を番号で（途中で足された子も番号の先に来る）
      const C = rt.scene.children;
      if (!C) { keepObject(rt.scene); m.ph = 1; m.i = 0; }
      else if (m.i < C.length) { if (m.i === 0) keepOne(rt.scene); keepObject(C[m.i++]); }
      else { if (!C.length) keepOne(rt.scene); m.ph = 1; m.i = 0; }
    } else if (m.ph === 1) {   // 兵：一人ずつ（一人の持ち物は一度に）
      //   後ろから読む（途中で兵が並びから外れても読み飛ばさない）。途中で足された兵は終わりに前から読む
      const U = A && A.units;
      if (!U) { m.ph = 2; m.i = 0; }
      else if (m.un == null) { m.un = U.length; m.uj = U.length - 1; }
      else if (m.uj >= 0) { if (m.uj >= U.length) m.uj = U.length - 1; else keepUnit(U[m.uj--]); }
      else if (m.un < U.length) keepUnit(U[m.un++]);
      else { m.ph = 2; m.i = 0; }
    } else if (m.ph === 2) {   // 軍の表
      if (!A || m.i >= A_KEYS.length) { if (A) keepArmyBatch(A); m.ph = 3; m.i = 0; }
      else if (walkTop(m, A[A_KEYS[m.i]])) m.i++;
    } else if (m.ph === 3) {   // 世界の表
      if (!rt.world || m.i >= W_KEYS.length) { m.ph = 4; m.i = 0; m.caches = (typeof m.cachesIn === 'function' ? m.cachesIn() : m.cachesIn) || []; }
      else if (walkTop(m, rt.world[W_KEYS[m.i]])) m.i++;
    } else if (m.ph === 4) {   // 手放してはいけない表（共有の形）
      if (m.i >= m.caches.length) { m.ph = 5; m.it = UPLOADED.values(); }
      else if (walkTop(m, m.caches[m.i])) m.i++;
    } else if (m.ph === 5) {   // ① 見回りの始めより後に描いた形
      let done = false;
      for (let n = 0; n < 128; n++) { const x = m.it.next(); if (x.done) { done = true; break; } const g = x.value; if (g.userData.gpuUse >= m.clock) keepGeo(g); }
      if (done) { m.ph = 6; m.i = 0; }
    } else {   // ② 足された物をたどり、残す形の属性を数える（足された分も続けて数える）
      while (BARRIER.length) keepObject(BARRIER.pop());
      let n = 0;
      for (; n < 128 && m.i < _keep.length; n++) { const g = _keep[m.i++]; for (const k in g.attributes) { const r = refKey(g.attributes[k]); if (r) refAdd(r); } if (g.index) refAdd(g.index); }
      if (m.i >= _keep.length && !BARRIER.length) { m.ph = 7; break; }
    }
    if (performance.now() - t0 >= MARK_MS) break;
  }
  const ms = performance.now() - t0;
  { const tn = performance.now(); if (tn - lastT > worst) { worst = tn - lastT; worstPh = lastPh; } }
  m.ms += ms; if (ms > m.peakMs) { m.peakMs = ms; m.peakPh = worstPh; m.peakOne = +worst.toFixed(1); }
  if (m.ph < 7) return;
  mk = null; BARRIER.length = 0;
  gcWork = { iterator: UPLOADED.values(), left: UPLOADED.size, clock: m.clock, pending: null, sliced: true,
    freed: 0, readback: 0, idle: 0, idleReadback: 0, idleBytes: 0, frames: m.frames, ms: m.ms, peakMs: m.peakMs, markFrames: m.frames, markMs: m.ms, markPeak: m.peakMs, markPeakPh: m.peakPh, markPeakOne: m.peakOne };
}
// rt：戦（scene・army）。caches：手放してはいけない表の並び（units_model の sharedUnitResources・humans の humanCaches）
// 12/16 測り：?gpugc=0 で戦の中の見回りを丸ごと止める（返して送り直す繰り返しが WebKit の WebContent を太らせるかの切り分け）
const GC_OFF = typeof location !== 'undefined' && /[?&]gpugc=0(&|$)/.test(location.search);
export function gpuGcTick(rt, dt, caches) {
  if (GC_OFF || !hooked || !rt || !rt.scene) return;
  // 新しい戦の最初の 12 秒は走らない（前の戦から持ち越した時計で、支度の途中の形を返さない）
  if (GPU_GC.rt !== rt) { releaseDeferred(); GPU_GC.rt = rt; GPU_GC.at = 0; gcWork = null; ex = null; mk = null; BARRIER.length = 0; PREV = 0; keepReset(); return; }
  GPU_GC.at += dt; GPU_GC.clock += dt;
  if (ex) { expStep(); return; }
  if (mk) { markStep(); return; }
  if (gcWork) { gcStep(); return; }
  if (GPU_GC.at < GPU_GC.every) return;
  GPU_GC.at = 0;
  // 12/05 クラウド F15（桶狭間の描かずの通しが五倍遅くなり時切れ：10 秒の抜き取りの 3.5 秒が見回りのたどり keepFrom・keepOne・traverse）：
  //   ① GPU へ送った形が一つも無い時（描かずの流し・?norender）は、返す物が無いのでたどらない。
  //   ② 送った形が全部この 3 秒の内に描かれていれば、今回は返せる物が無い（描かれた形は返さない決まり）のでたどらない。入れ替えた直後の形は次の見回りで返す。
  //   返す物と返す決まりは前と同じ（数えが一回遅れるだけ）。?f15gc=0 で前
  if (F15GC) {
    if (!UPLOADED.size) { GPU_GC.skipped = (GPU_GC.skipped || 0) + 1; return; }
    let stale = false;
    for (const g of UPLOADED) { const u = g.userData.gpuUse; if (u === undefined || u < GPU_GC.clock - 3) { stale = true; break; } }
    if (!stale) { GPU_GC.skipped = (GPU_GC.skipped || 0) + 1; return; }
  }
  keepReset();
  // 12/11 改修04：既定は使用期限型。場面・兵・表をたどらず、送った形の並び（UPLOADED）だけを見る：
  //   ・最近描いた形の属性を数え、それと分け合う形は返さない（生きた形の共有の buffer を消さない）
  //   ・期限（PC 30 秒・iPhone は今までの idle 秒）描かれていない形で、CPU の写しを持つ物だけ返す（読み戻しなし）
  //   ・CPU の写しを手放した形は戦の間は控え、戦を出る時に返す（DEFER）。一度返して送り直した形は二度と返さない（往復しない）
  //   ?gcmark=1（または __apx.gcmark）で前の場面たどり
  if (!GC_MARK && !(typeof window !== 'undefined' && window.__apx?.gcmark)) {
    ex = { it: UPLOADED.values(), ph: 0, clock: GPU_GC.clock, exp: MEM_TIGHT ? GPU_GC.idle : 30, list: [], freed: 0, held: 0, frames: 0, ms: 0, peakMs: 0 };
    expStep();
    return;
  }
  if (PREV && !(typeof window !== 'undefined' && window.__apx && window.__apx.gcold)) {
    mk = { rt, cachesIn: caches, clock: GPU_GC.clock, ph: 0, i: 0, sub: null, it: null, caches: null, frames: 0, ms: 0, peakMs: 0 };
    markStep();
    return;
  }
  const t0 = performance.now();
  keepObject(rt.scene);
  const A = rt.army;
  if (A) {
    for (const u of A.units) keepUnit(u);
    for (const k of A_KEYS) keepFrom(A[k]);
    keepArmyBatch(A);
  }
  if (rt.world) for (const k of W_KEYS) keepFrom(rt.world[k]);
  for (const c of (typeof caches === 'function' ? caches() : caches) || []) keepFrom(c);
  countKeepRefs();
  const ms = performance.now() - t0;
  gcWork = { iterator: UPLOADED.values(), left: UPLOADED.size, clock: GPU_GC.clock, pending: null,
    freed: 0, readback: 0, idle: 0, idleReadback: 0, idleBytes: 0, frames: 1, ms, peakMs: ms, markFrames: 1, markMs: ms, markPeak: ms };
  // 場面の走査と同期の読み戻しを同じコマへ重ねない。
}
let ex = null;
const AGAIN = !(typeof location !== 'undefined' && /[?&]k1216again=0(&|$)/.test(location.search));
const GC_MARK = typeof location !== 'undefined' && /[?&]gcmark=1(&|$)/.test(location.search);
function expStep() {
  const w = ex, t0 = performance.now(), lim = w.clock - w.exp;
  w.frames++;
  if (w.ph === 0) {   // 最近描いた形の属性を数える
    for (let n = 0; ; n++) {
      if ((n & 127) === 127 && performance.now() - t0 >= 0.8) break;
      const x = w.it.next(); if (x.done) { w.ph = 1; w.it = UPLOADED.values(); break; }
      const g = x.value, u = g.userData.gpuUse;
      if (u === undefined || u >= lim || g.userData.humanPooled) { for (const k in g.attributes) { const r = refKey(g.attributes[k]); if (r) refAdd(r); } if (g.index) refAdd(g.index); }
      else w.list.push(g);
    }
  } else if (w.ph === 1) {   // 期限切れの候補を調べる
    while (w.list.length) {
      if (performance.now() - t0 >= 0.8) break;
      const g = w.list.pop();
      if (!UPLOADED.has(g) || g.userData.humanPooled || !(g.userData.gpuUse < lim)) continue;
      // 12/16 MacBook Kaito（桶狭間が実機で 500〜1222 秒に毎回落ちる・形 428→1312）：「一度返して送り直した形は二度と返さない」ため、
      //   今川の陣を通り抜けて離れた兵の細かい形（一度返した後にまた描いた物）が戦の間ずっと GPU に残っていた（Mac の iPhone 見なし 301 秒で 15 秒以上描かれない形 495 個がこの理由だけで残る）。
      //   iPhone では、送り直した後に長く描かれない形はもう一度返す（返すたびに待ちを 60→120→240 秒と倍に・カメラを振るたびの往復は起きない）。描く物は同じ（要る時に送り直す）。?k1216again=0 で前
      if (g.userData.idleFreed && !(AGAIN && MEM_TIGHT && g.userData.gpuUse < w.clock - 60 * Math.min(8, g.userData.idleFreed))) continue;
      if (sharedWithLive(g, false)) continue;
      let need = 0, bytes = 0;
      for (const k in g.attributes) { const a = g.attributes[k]; if (a && a._gpuRef) { need++; bytes += a._gpuRef.len * a._gpuRef.ctor.BYTES_PER_ELEMENT; } }
      if (g.index && g.index._gpuRef) { need++; bytes += g.index._gpuRef.len * g.index._gpuRef.ctor.BYTES_PER_ELEMENT; }
      if (need) { if (!DEFER.set.has(g) && DEFER.bytes + bytes <= 50331648) { DEFER.set.add(g); DEFER.bytes += bytes; DEFER.n++; w.held++; } continue; }
      if (DEFER.set.has(g)) continue;
      if (g.userData.idleFreed) { GPU_GC.again = (GPU_GC.again || 0) + 1; g.userData.idleFreed *= 2; } else g.userData.idleFreed = 1;
      g.userData.gpuUse = undefined;
      g.dispose(); w.freed++;
      if (w.freed % 8 === 0) break;
    }
    if (!w.list.length) w.ph = 2;
  }
  const ms = performance.now() - t0;
  w.ms += ms; if (ms > w.peakMs) w.peakMs = ms;
  if (w.ph < 2) return;
  const last = GPU_GC.last;
  last.mode = 'exp'; last.kept = UPLOADED.size; last.freed = w.freed; last.held = w.held; last.readback = 0; last.idle = 0;
  last.ms = +w.ms.toFixed(1); last.peakMs = +w.peakMs.toFixed(1); last.frames = w.frames;
  if (last.peakMs > (GPU_GC.worstMs || 0)) GPU_GC.worstMs = last.peakMs;
  GPU_GC.total += w.freed; GPU_GC.owners = { shared: OWN.shared, battle: OWN.battle };
  PREV = 0; keepReset(); ex = null;
}
export function uploadedGeometries() { return [...UPLOADED]; }
// 12/19 K365 F56（K564 続けて遊ぶ記憶・?f56leak=1 の時だけ battle.js の片付けから呼ばれる・既定は切）：上の見回りは戦の中でしか回らないので、
//   戦の中で送った形（_own＝battle）の GL の入れ物が戦を出ても残り、同じ頁で戦を続けると GL のバッファが一戦ごとに増えていた（F57：十戦で 275→2104）。
//   戦を出る時に、CPU の写しを全部持つ形を GPU から返す（次に使えば three が同じ写しから送り直す＝画素は同じ）。
//   CPU の写しを手放した形（lean・gpuOnly・溜めの印）と、戦の外の形と属性を分け合う形は返さない（分け合った GL buffer を消すと生きた形が描けなくなる）
export function f56ReleaseBattleGeos() {
  if (!hooked) return 0;
  const full = (a) => !!a && !a._gpuRef && !a._poolRef && !a._sbLean && (() => { const arr = a.isInterleavedBufferAttribute ? a.data && a.data.array : a.array; return !!arr && arr.length > 0; })();
  const cand = [];
  for (const g of UPLOADED) {
    if (g.userData?.gpuOnly) continue;   // 持ち主の印（_own）は支度の間に送った戦の形も shared になるので使わない。題・城下の形も返るが、次に描けば同じ写しから送り直す
    let ok = !g.index || full(g.index);
    for (const k in g.attributes) if (ok && !full(g.attributes[k])) ok = false;
    if (ok) cand.push(g);
  }
  const all = new Map(), mine = new Map(), inc = (M, r) => M.set(r, (M.get(r) || 0) + 1);
  for (const g of UPLOADED) { for (const k in g.attributes) inc(all, refKey(g.attributes[k])); if (g.index) inc(all, g.index); }
  for (const g of cand) { for (const k in g.attributes) inc(mine, refKey(g.attributes[k])); if (g.index) inc(mine, g.index); }
  let n = 0;
  for (const g of cand) {
    let solo = true;
    for (const k in g.attributes) { const r = refKey(g.attributes[k]); if (all.get(r) !== mine.get(r)) { solo = false; break; } }
    if (solo && g.index && all.get(g.index) !== mine.get(g.index)) solo = false;
    if (solo) { g.dispose(); n++; }
  }
  F56REL.n += n; F56REL.last = n;
  return n;
}
export const F56REL = { n: 0, last: 0 };
(globalThis.__f56leakHooks ||= []).push(() => { try { f56ReleaseBattleGeos(); } catch (e) { /* 返せなくても片付けは進む */ } });
