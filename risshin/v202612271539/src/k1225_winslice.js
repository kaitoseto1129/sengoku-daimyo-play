// ======================================================================
// 12/25 有岡・姉川・設楽原・天王寺の「勝った直後（約0.6秒後・戦を片付けている最中）の落ち」（司令塔の頼み・K564 の続き）
// 実機の記録（clear32_2026-12-23_r112aa）：有岡は勝ちの場面の +618ms・「戦を片付けた」の印の前に WebContent が落ちた（形636・絵308）。
//   片付け（main.js の stopBattle）は戦の形・絵・控えの形を同じ一コマの中で一度に返す。GL の delete・VAO の片付けが数百まとめて走る。
// この紙はまず測る：片付けの間に返した形・絵の数・控え（held）の量・一コマに一度に捨てた最大数を数え、アプリでは [片付けの数] で記録に残す（既定で入・軽い）。
// 直し（?k1225ws=1 の時だけ・既定は切）：片付けの間は形・絵を捨てずに列に積み、片付けが済んだ後に一コマ 24 個（4ms まで）ずつ返す。
//   返す時は GPU からの読み戻しを止めたまま（k1223_winmem.js の NoRb と同じ）。次の戦・読み直しの前には残りを全部返す（flushWinSlice）。
// ======================================================================
import * as THREE from "three";

const Q = typeof location !== "undefined" ? location.search : "";
const QUEUED = new WeakSet();   // 積んである形・絵（目印の字を足さない）
export const WS = { on: /[?&]k1225ws=1(&|$)/.test(Q), q: [], draining: false, geo: 0, tex: 0, heldN: 0, heldMB: 0, flushAll: 0, peakQ: 0, frames: 0, ms: 0, peakMs: 0, last: null };
if (typeof window !== "undefined") window.__k1225 = WS;

const SLICE_N = 24, SLICE_MS = 4;
const inTeardown = () => typeof window !== "undefined" && window.__k1223NoRb === true;

// 片付けの間に捨てる物を、数えて（切の時）／積んで（入の時）返す。true なら呼び元は何もしない
export function winSliceTake(o) {
  if (WS.draining || !inTeardown()) return false;
  if (QUEUED.has(o)) return true;   // もう積んである（二度目の dispose）
  if (o.isTexture) WS.tex++; else WS.geo++;
  if (!WS.on) return false;
  QUEUED.add(o); WS.q.push(o); if (WS.q.length > WS.peakQ) WS.peakQ = WS.q.length;
  return true;
}
export function winSliceHeld(n, mb) { if (inTeardown()) { WS.heldN += n; WS.heldMB += mb; } }

const origTex = THREE.Texture.prototype.dispose;
THREE.Texture.prototype.dispose = function () { if (winSliceTake(this)) return; return origTex.call(this); };

function one(o) {
  QUEUED.delete(o);
  try { if (o.isTexture) origTex.call(o); else THREE.BufferGeometry.prototype.dispose.call(o); } catch (e) { /* 返し損ねても続ける */ }
}
// 残りを全部返す（次の戦の前・頁の読み直しの前）
export function flushWinSlice() {
  if (!WS.q.length) return;
  WS.draining = true; const prev = window.__k1223NoRb; window.__k1223NoRb = true;
  try { while (WS.q.length) one(WS.q.shift()); } finally { WS.draining = false; window.__k1223NoRb = prev; }
}
let raf = 0;
// 片付けが済んだ後に、数コマに分けて返す。完了時に [片付けの数] を記録へ
export function startWinSlice(tag) {
  const L = { tag, geo: WS.geo, tex: WS.tex, heldN: WS.heldN, heldMB: +WS.heldMB.toFixed(1), flushAll: WS.flushAll, peakQ: WS.peakQ, on: WS.on };
  WS.last = L;
  const done = () => { L.frames = WS.frames; L.ms = +WS.ms.toFixed(1); L.peakMs = +WS.peakMs.toFixed(1);
    if (window.webkit?.messageHandlers) console.warn("[片付けの数] " + JSON.stringify(L));
    WS.geo = WS.tex = WS.heldN = WS.heldMB = WS.flushAll = WS.peakQ = WS.frames = WS.ms = WS.peakMs = 0; };
  if (!WS.on || !WS.q.length) { done(); return; }
  const step = () => {
    const t0 = performance.now(); let n = 0;
    WS.draining = true; const prev = window.__k1223NoRb; window.__k1223NoRb = true;
    try { while (WS.q.length && n < SLICE_N && performance.now() - t0 < SLICE_MS) { one(WS.q.shift()); n++; } } finally { WS.draining = false; window.__k1223NoRb = prev; }
    const ms = performance.now() - t0; WS.frames++; WS.ms += ms; if (ms > WS.peakMs) WS.peakMs = ms;
    if (WS.q.length) raf = requestAnimationFrame(step); else { raf = 0; done(); }
  };
  cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
}
