// ======================================================================
// 12/23 kaito2 落ちる戦①（K564 伏見・岐阜の「勝った直後の落ち」・全戦共通）
// 実機（iPhone 16 Pro・1.14 Build 2612220034）は、勝ちの締めが終わって結果へ移る 0.04〜0.36 秒後に WebContent が落ちた。
// 測り（prototype/tools/k1223_winmem_probe.mjs・docs/review/k1223_winmem/）：その時、戦をまるごと持ったまま（一番記憶の高い所で）
//   ① 振り返りの地図（replay_map.js）が画面いっぱいの絵の入れ物を二枚（倍率 2 で 5.6MB×2）作り、
//   ② 続く 3D の見返し（replay_3d.js）が影の的 2048² を作り直し（絵 16MB＋深さ 8〜16MB）・外した兵の形を送り直し（7MB）、
//   ③ その後の片付けで、手放した形の配列を GPU から読み戻していた（伏見の開戦 6 秒でも 24.5MB・124 回。読み戻した物は誰も使わない）。
// 直し：記憶の細い端末（iPhone・iPad・iOS のアプリ＝戦の後に頁を読み直す端末）は
//   ・勝ったら先に戦を片付け、その後で振り返りの地図を見せる（地図に要る地の高さ・水・塀・道だけ、片付ける前に小さく写す）
//   ・3D の見返しは見せない（生きた戦が要るので、片付けた後には出せない。記録の輪 2.5MB と一秒八度の拾いも止まる）
//   ・戦の片付けの間は、形を返す前の GPU からの読み戻しをしない（この端末は次の重い場面の前に頁を読み直すので、返した形をもう一度送る事は無い）
// パソコンは前のまま（地図→3D の見返し→結果）。?k1223win=0 で全部前の通り・?k1223win=1 でどの端末でも入れる（確かめ用）
// ======================================================================
import { MEM_TIGHT } from './settings.js';

const Q = typeof location !== 'undefined' ? location.search : '';
const OFF = /[?&]k1223win=0(&|$)/.test(Q), FORCE = /[?&]k1223win=1(&|$)/.test(Q);
const IOS = typeof window !== 'undefined' && typeof navigator !== 'undefined'
  && (!!window.webkit?.messageHandlers?.native || !!window.__iosRecreate || /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const norender = () => typeof window !== 'undefined' && (window.__norender === true || /[?&]norender/.test(Q));

export const WINMEM = { on: !OFF && (FORCE || IOS || MEM_TIGHT), snaps: 0, maps: 0, skipRb: 0, skipRbMB: 0, dead: 0, last: null };
if (typeof window !== 'undefined') window.__k1223 = WINMEM;

// 1/1 1.16 長い戦の勝った直後の落ち（金ヶ崎・長島・岩村・小谷・実機 clear32_2026-12-30_116）：
//   勝ちの場面の 0.1〜0.4 秒後（戦をまるごと持ったまま）と、戦を片付けた 0.1〜0.3 秒後（形 2〜6 まで返した直後）に WebContent が 2GB で落ちた。
//   ① 勝ちの場面で勝ちの曲（taiga_victory 49.7 秒・48k 二声＝解いて約 19MB）を戦を持ったまま読み始めていた（audio.js の afterBattle）
//   ② 片付けた同じコマの中で、地図の絵の入れ物・会話の場面・首実検の札・勝ちの曲を一度に作っていた。WebKit は返した GL の記憶をすぐには戻さない
//   直し：記憶の細い端末は、勝ちの場面では戦の曲を引くだけにし、片付けた後に一息（WAIT ms）置いてから、勝ちの曲と地図・結果を出す。?k0101win=0 で前の通り
export const K0101 = { on: WINMEM.on && !/[?&]k0101win=0(&|$)/.test(Q), wait: 700, held: 0, ran: 0 };
if (typeof window !== 'undefined') window.__k0101 = K0101;
export function k0101On() { return K0101.on && !norender(); }
// 片付けた後の仕事を一息置いてから走らせる（前の通りの時はその場で）
export function afterTeardown(fn) {
  if (!k0101On()) return fn();
  K0101.held++;
  setTimeout(() => requestAnimationFrame(() => { K0101.ran++; fn(); }), K0101.wait);
}

// 先に片付ける端末か（描かずの確かめは前のまま）
export function winFirstOn() { return WINMEM.on && !norender(); }
// 3D の見返しの記録を取らない戦か（replay_3d.js の skip から）
export function noReplay3d() { return winFirstOn(); }

// 勝った戦か（main.js の replayFirst と同じ決まり）
const mapWanted = (game, b) => !(b.def.dojo || b.def.mapCastle || b.def.town || b.def.onlineMatch || game.G?.lord || b.tracker.main !== true || b.result?.down);

// 地の高さ・水の格子から、地図が引く二つの関数を作る（K1231LV：頁を作り直した後もこの格子から作り直す）
function gridFns(half, step, n, H, wetG) {
  const G1 = n - 1;
  const heightAt = (x, z) => {
    const u = Math.max(0, Math.min(G1 - 1e-6, (x + half) / step)), v = Math.max(0, Math.min(G1 - 1e-6, (z + half) / step));
    const i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * n + i;
    return (H[k] * (1 - fu) + H[k + 1] * fu) * (1 - fv) + (H[k + n] * (1 - fu) + H[k + n + 1] * fu) * fv;
  };
  const inWaterAt = (x, z) => {
    if (!wetG) return false;
    const i = Math.max(0, Math.min(G1, Math.round((x + half) / step))), j = Math.max(0, Math.min(G1, Math.round((z + half) / step)));
    return wetG[j * n + i] === 1;
  };
  return { heightAt, inWaterAt };
}
// 12/31 K1231LV：写しを頁の作り直しの印（JSON）に入れる形にする・戻す。型付きの配列は普通の配列に、関数は格子から作り直す
const arr = (a) => (a && ArrayBuffer.isView(a) ? Array.from(a) : a);
export function winSnapPack(s) {
  if (!s || !s.grid) return null;
  const g = s.grid;
  return { replayLog: { ...s.replayLog, samples: (s.replayLog.samples || []).map((x) => ({ ...x, b: arr(x.b) })) }, def: s.def, army: s.army,
    grid: { half: g.half, step: g.step, n: g.n, H: arr(g.H), wetG: arr(g.wetG) },
    world: { half: s.world.half, step: s.world.step, waterW: arr(s.world.waterW), def: s.world.def } };
}
export function winSnapRevive(p) {
  try {
    if (!p || !p.grid || !p.world) return null;
    const g = p.grid, H = Float32Array.from(g.H || []), wetG = g.wetG ? Uint8Array.from(g.wetG) : null;
    if (H.length !== g.n * g.n) return null;
    const { heightAt, inWaterAt } = gridFns(g.half, g.step, g.n, H, wetG);
    const samples = (p.replayLog?.samples || []).map((x) => ({ ...x, b: Float32Array.from(x.b || []) }));
    return { replayLog: { ...p.replayLog, samples }, def: p.def, army: p.army, grid: { ...g, H, wetG },
      world: { half: p.world.half, step: p.world.step, waterW: p.world.waterW ? Float32Array.from(p.world.waterW) : null, heightAt, inWaterAt, def: p.world.def } };
  } catch (e) { return null; }
}

// 振り返りの地図に要る物だけの小さい写し。戦（Battle）・場面・兵は掴まない
const GRID = 160;
export function winMapSnap(game, b) {
  if (!winFirstOn() || !mapWanted(game, b)) return null;
  const W = b.world, log = b.replayLog;
  if (!W || !log || !log.samples || log.samples.length < 4) return null;
  try {
    const half = W.half || 200, n = GRID + 1, H = new Float32Array(n * n), step = half * 2 / GRID;
    const streams = !!(W.def?.streams?.length && typeof W.inWaterAt === 'function'), wetG = streams ? new Uint8Array(n * n) : null;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = -half + i * step, z = -half + j * step;
      H[j * n + i] = W.heightAt(x, z) || 0;
      if (wetG && W.inWaterAt(x, z)) wetG[j * n + i] = 1;
    }
    const { heightAt, inWaterAt } = gridFns(half, step, n, H, wetG);
    const d = b.def, wd = W.def || {};
    const snap = {
      replayLog: { team: log.team, samples: log.samples, force: log.force, hud: log.hud },
      def: { key: d.key, id: d.id, mapSwap: d.mapSwap, introMapLines: d.introMapLines, introMapPlaces: d.introMapPlaces },
      grid: { half, step, n, H, wetG },
      world: { half, step: W.step, waterW: W.waterW ? W.waterW.slice() : null, heightAt, inWaterAt, def: { paths: wd.paths, streams: streams ? wd.streams : null } },
      army: { structs: (b.army?.structs || []).filter((s) => s.seg).map((s) => ({ seg: [s.seg[0], s.seg[1], s.seg[2], s.seg[3]] })) },
    };
    WINMEM.snaps++;
    return snap;
  } catch (e) { console.warn('振り返りの地図の写しを作れない', e); return null; }
}

// 片付けた後に地図を見せる。戦の毎コマはもう無いので、自分の rAF で進める。見終えたら・触ったら done
// 12/23 F51（?f51leak=1 の時だけ）：地図の間に題へ戻ると、地図の 12.1 秒の待ち（replay_map.js の guard）が done＝showResult を掴み、
//   その閉じ包みから前の戦（Battle）が残り、12 秒後に結果の札が題の上に出て、押されるまで戦を持ち続けた（稲葉山を勝ちで締めた十戦続けで 459MB のまま）。題へ戻る時に地図を done を呼ばずに閉じる
const F51LEAK = !/[?&]f51leak=0(&|$)/.test(Q);
let f51Cancel = null;
export function cancelWinMap() { if (F51LEAK && f51Cancel) { const f = f51Cancel; f51Cancel = null; f(); } }
export function playWinMap(snap, title, replayMap, done) {
  let view = null, raf = 0, last = 0, ended = false;
  const end = () => { if (ended) return; ended = true; f51Cancel = null; cancelAnimationFrame(raf); done(); };
  if (F51LEAK) f51Cancel = () => { if (ended) return; ended = true; cancelAnimationFrame(raf); try { view?.dispose?.(); } catch (e) { /* 閉じられなくても題へ */ } view = null; done = null; };
  try { view = replayMap(snap, title, () => end()); } catch (e) { console.warn('振り返りの地図を作れない', e); }
  if (!view) { end(); return null; }
  WINMEM.maps++;
  const tick = (now) => {
    if (ended) return;
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    try { view.update(dt); } catch (e) { try { view.dispose(); } catch (e2) { /* 閉じられなくても結果へ */ } end(); return; }
    if (!ended) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return view;
}

// 戦の片付けの間、形を返す前の GPU からの読み戻しをしない印（main.js の stopBattle が立てて下ろす・形の dispose の口が見る）
export function teardownNoReadback(b, on) {
  if (typeof window === 'undefined') return;
  if (!on) { window.__k1223NoRb = false; return; }
  window.__k1223NoRb = winFirstOn() && !!b && !b.def?.dojo && !b.def?.town && !b.def?.mapCastle && !b.def?.onlineMatch && !/[?&]bot\b/.test(Q) && !window.__noMemReload;
}
