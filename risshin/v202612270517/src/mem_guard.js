// ======================================================================
// 全戦共通の記憶の見張り（mem_guard.js。12/01 K564 設楽原 515秒・長久手二 529秒・本能寺・金ヶ崎・山崎の実機の落ち）
// iPhone の WebView は WebContent が約 1.4GB で落とされる。戦ごとに持ち主を一つずつ探して直すのでなく、
// 戦の中で伸び続ける物（JS の山・場面の Object3D・形の CPU 配列・GPU へ送った形・絵）を一秒ごとに同じ物差しで測り、
// 天井の手前（開戦の値からの伸び）で、大きい持ち主から順に返す。画質の設定には触らない（返すのは描いていない物だけ）。
//   測った値：window.__memGuard（last・hist・acts）。道具（botrun・snap）と実機の記録が同じ物を読む
//   持ち主を足す：memRelief(name, size(rt) => bytes, free(rt, level) => 返した bytes)
// ======================================================================
import { MEM_TIGHT } from './settings.js';
import { uploadedGeometries, GPU_GC } from './gpu_gc.js';
import { shapeCacheBytes, shrinkShapeCache } from './units_model.js';
import { glMemMB, glTexTop } from './gl_mem.js';

const apx = () => (typeof window !== 'undefined' && window.__apx) || {};
export const MEM_GUARD = {
  // 12/11 改修03（docs/specs/perf_audit_1211.md 7章）：戦の中では測るだけ（返さない）。返して作り直す行き来が記憶を伸ばしていた（関ヶ原 実機 毎分25MB→返し無しで9MB）。
  //   測りは5秒に一度の軽い数（renderer の形の数・JS の山・GL の持ち物の和）。形の全部の走査・場面の木の数えは ?apx の memaudit の時だけ。
  //   前の「天井の手前で返す」は ?apx の memguard で戻す（確かめ用）
  on: false, at: 0, every: 5, objAt: 0, stamp: 1,
  // 開戦から 20 秒の値を物差しの元にする（支度の山を伸びに数えない）
  base: null, last: null, hist: [], acts: {}, level: 0, peak: 0,
  // 伸びの枠（MB）。CPU の形の配列は 48MB・GPU へ送った形は 96MB・形の数は 400・場面の物は 3000 個・JS の山（測れる所だけ）は 160MB を超えたら返し始め、倍で強く返す
  //   （実機の設楽原は形の数が 503→1251・形の量が 170→240MB で落ちた。Chrome の iPhone 見なしでも形の数は 357→1230 と同じ伸び）
  lim: { cpu: 48, obj: 3000, heap: 160, gpu: 96, geoN: 400 },
};
const RELIEF = [];
// 兵の部品の形の置き場（units_model の geoCache・48MB の枠）：天井の手前で枠を狭め、古い形から外す
RELIEF.push({ name: '形の置き場', size: () => shapeCacheBytes(), free: (rt, level) => shrinkShapeCache(level) });
export function memRelief(name, size, free) { const i = RELIEF.findIndex((r) => r.name === name); if (i >= 0) RELIEF.splice(i, 1); RELIEF.push({ name, size, free }); }
export function memGuardReset() { MEM_GUARD.base = null; MEM_GUARD.last = null; MEM_GUARD.hist.length = 0; MEM_GUARD.acts = {}; MEM_GUARD.level = 0; MEM_GUARD.peak = 0; MEM_GUARD.at = 0; MEM_GUARD.rt = null; MEM_GUARD.endShed = false; }

function countObjects(o) { let n = 1; const ch = o.children; for (let i = 0; i < ch.length; i++) n += countObjects(ch[i]); return n; }
// 形の配列の量：同じ配列を共有する形は一度だけ数える。CPU に持つ配列と、GPU だけに置いた配列（_gpuRef）を分ける
function geometryBytes() {
  const s = ++MEM_GUARD.stamp;
  let cpu = 0, gpu = 0, n = 0;
  const one = (a) => {
    if (!a || a._mgS === s) return; a._mgS = s;
    if (a._gpuRef) { gpu += a._gpuRef.len * a._gpuRef.ctor.BYTES_PER_ELEMENT; return; }
    // 12/04 F20（d07 が重い）：束へ移して手放した配列（units.js の soloDropArrays＝_poolRef・static_batch の _sbLean）は、array に触ると束から写し戻す（束が GPU だけなら読み戻しで GPU を待つ）。
    //   一秒ごとの測りが手放した兵の形を毎回作り直させ、次の描きでまた手放す行き来になっていた（三方ヶ原 73秒で写し戻し 495 回）。CPU の写しは無いので数えずに飛ばす（量は束の側で数わる）。?apx の mgtouch で前の通り
    if ((a._poolRef || a._sbLean) && !apx().mgtouch) return;
    if (a._f21lean) { gpu += a._f21bytes || 0; return; }   // 12/05 F21：城の束の番号を当たり用の 16bit へ写して手放した物（player.js camIdxLean）。触ると組み直すので数えずに GPU の分だけ足す
    if (a._lazyDropped && Object.getOwnPropertyDescriptor(a, 'array')?.get) return;   // 手放した配列（作り直し待ち）
    const b = a.array?.byteLength || 0; cpu += b; gpu += b;
  };
  for (const g of uploadedGeometries()) { n++; const at = g.attributes; for (const k in at) one(at[k]); one(g.index); }
  return { n, cpu: cpu / 1048576, gpu: gpu / 1048576 };
}
const audit = () => !!(apx().memaudit || apx().memguard);
function measure(rt, renderer) {
  const full = audit(), G = full ? geometryBytes() : { n: renderer?.info?.memory?.geometries ?? 0, cpu: MEM_GUARD.last?.cpu ?? 0, gpu: MEM_GUARD.last?.gpu ?? 0 }, pm = typeof performance !== 'undefined' && performance.memory;
  const m = { t: Math.round(rt.t), geoN: G.n, cpu: +G.cpu.toFixed(1), gpu: +G.gpu.toFixed(1),
    heap: pm ? Math.round(pm.usedJSHeapSize / 1048576) : null, obj: MEM_GUARD.last?.obj ?? 0,
    tex: renderer?.info?.memory?.textures ?? null, units: rt.army?.units.length ?? 0 };
  const GL = glMemMB(); m.glTex = GL.tex; m.glBuf = GL.buf; m.glRb = GL.rb; m.glTexN = GL.texN; m.ctx = GL.ctx;   // 12/01 K564：WebGL の本当の持ち物（gl_mem.js）
  if (full && rt.t >= MEM_GUARD.objAt) { MEM_GUARD.objAt = rt.t + 4; m.obj = countObjects(rt.scene); MEM_GUARD.texTop = glTexTop(8); }
  for (const r of RELIEF) { try { m[r.name] = +((r.size(rt) || 0) / 1048576).toFixed(1); } catch (e) { /* 持ち主の測り違いで見張りを止めない */ } }
  return m;
}
// 伸び ÷ 枠 の一番大きい値が 1 を超えたら返す（2 を超えたら強く）
//   戦ごとの枠：def.memGuardLim（例 { cpu: 24 }）で狭める（実機で早く落ちる戦だけ、強く返す段を早める）
function pressure(m, def) {
  const B = MEM_GUARD.base, L = def?.memGuardLim ? { ...MEM_GUARD.lim, ...def.memGuardLim } : MEM_GUARD.lim;
  if (!B) return 0;
  let p = Math.max((m.cpu - B.cpu) / L.cpu, (m.obj - B.obj) / L.obj, (m.gpu - B.gpu) / L.gpu, (m.geoN - B.geoN) / L.geoN);
  if (m.heap != null && B.heap != null) p = Math.max(p, (m.heap - B.heap) / L.heap);
  return p;
}
function act(name, bytes) { const A = MEM_GUARD.acts; const e = A[name] || (A[name] = { n: 0, mb: 0 }); e.n++; e.mb = +(e.mb + bytes / 1048576).toFixed(1); }

// 戦の毎コマ（battle.js）。測るのは一秒に一度、返すのは天井の手前だけ
export function memGuardTick(rt, dt, renderer) {
  const M = MEM_GUARD;
  if (!rt?.scene || rt.def?.town || rt.def?.dojo) return;
  if (M.rt !== rt) { memGuardReset(); M.rt = rt; }
  M.at += dt;
  if (M.at < (audit() ? 1 : M.every)) return;
  M.at = 0;
  const m = measure(rt, renderer);
  if (!M.base && rt.t >= 20) M.base = { ...m };
  const p = pressure(m, rt.def);
  m.p = +p.toFixed(2);
  M.last = m; M.peak = Math.max(M.peak, p);
  if (M.hist.length >= 900) M.hist.splice(0, 300);
  if (!(m.t % 10)) M.hist.push(m);
  if (typeof window !== 'undefined') window.__memGuard = M;
  // 12/03 戦ごとに見張りの返しを止める（def.memGuardOff）：実機の関ヶ原は、返した形の配列をまた作り直す繰り返しで WebContent が毎分約25MB 伸びて
  //   落ちた（xctrace：1.58→1.93GB で落ち）。返しを止めた流し（x_nomemguard）は毎分約9MB・1505秒 落ち0で勝った（rerun_1203b）。測るのは続ける
  const guardOn = (M.on || apx().memguard) && !apx().nomemguard && !rt.def?.memGuardOff;
  // 12/03 締めの入り口（勝ち・負けが決まった所）で一度だけ強く返す（実機 clear32 12/02：道明寺は勝ちの曲を頼んだ0.15秒後、
  //   秘の戦は家康の降伏の締めの間に落ちた。締めは勝鬨・筆の字・札・曲の替わりが一度に重なり、記憶の一番高い所に山を足す）。
  //   返すのは描いていない形の配列と古い形の置き場だけ（見た目・画質は変えない。馬の細かい形の数も絞らない）。?apx の noendshed で前の通り
  if (guardOn && (rt.over || rt.phase === 'end' || rt.flags?.ending || rt._closing)) memShedEnd(rt);
  if (!guardOn || p < 1) { M.level = 0; return; }
  M.level = p >= 2 ? 2 : 1;
  shed(rt, M.level, true);
}
// 締めの入り口（battle.js の finish・setPhase('end') からも、勝ちの演出より先に呼ぶ）。戦ごとに一度だけ
export function memShedEnd(rt) {
  const M = MEM_GUARD;
  if (!rt?.army || rt.def?.town || rt.def?.dojo || rt.def?.memGuardOff || !(M.on || apx().memguard) || apx().nomemguard || apx().noendshed) return;
  if (M.rt !== rt) { memGuardReset(); M.rt = rt; }
  if (M.endShed) return;
  M.endShed = true;
  try { shed(rt, 2, false); act('締めの入り口', 0); } catch (e) { /* 返せなくても締めは進む */ }
}
// 大きい持ち主から返す。描いていない形の CPU 配列（作り直せる物）→ GPU の掃除を早める → 戦ごとの持ち主（大きい順）
function shed(rt, level, horses) {
  const A = rt.army;
  if (A?.memShed) { const b = A.memShed(level === 2 ? 4000 : 10000); if (b) act('形の配列', b); }
  GPU_GC.at = Math.max(GPU_GC.at, GPU_GC.every);
  if (A && horses) A._memCapHorses = level === 2 ? 4 : 8;
  const list = [];
  for (const r of RELIEF) { try { list.push([r, r.size(rt) || 0]); } catch (e) { /* 測れない持ち主は飛ばす */ } }
  list.sort((a, b) => b[1] - a[1]);
  for (const [r, size] of list) { if (size <= 0) continue; try { const b = r.free(rt, level) || 0; if (b) act(r.name, b); } catch (e) { /* 返し損ねても戦は止めない */ } if (level < 2) break; }
}
