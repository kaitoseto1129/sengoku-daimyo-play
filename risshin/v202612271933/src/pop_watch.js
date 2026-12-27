// 12/16 Kaito（kaito「兵が近づいたら消えたり、急激にループしたり、突然湧いたり、急激な移動はやめてほしい」「目の前にスポーンは多分全ての戦においてそう」）：
//   四つを描かずの通しで数える見張り。本人から見える所（60m 内か、120m 内で画面に入る所）だけを見る。
//   湧き＝前の見回りに居なかった兵が見える所に現れた・消え＝見える所に居た兵が死なずに居なくなった（列から外れた・gone・隠れた）・
//   飛び＝一コマに 1m 超かつ 15m/秒 超の移り（本人・櫓や梯子・高さ 2.5m 超の上り下りは外す）・回り＝十秒に 25m 以上歩いたのに、居る所が 3m の輪の内から出ない兵。
//   描く遊び（人が遊ぶ時）は走らせない：bot（?bot）・描かず（?norender）・?popw=1 の時だけ。battle.js の update の終わり（warpGuard の前）から呼ぶ
import { seenSpot } from './spawn_sight.js';
import { onF44Exit } from './f44_leak.js';
// 12/20 F41（?f41ff=1 と F44 の ?f44leak=1・?f18leak=1 の時だけ）：戦の終わりの札のために残す最後の見張りの数（window.__popLast）が、前の見回りの兵の表（prev・lp）ごと残り、
//   兵→組→_atFoT から前の戦（Battle）を戦を出た後も掴んでいた（軽い戦 inou・okehazama の出入りで、漏れの旗の束を入れても Battle が一つずつ生き残った唯一の道。
//   _f44_chainleak.mjs ＋ _f44_snappath.py）。数（湧き・消え・飛び・回り・例）は残し、兵の表だけを空にする
if (typeof location !== 'undefined' && /[?&]f41ff=1(&|$)/.test(location.search)) onF44Exit(() => { const W = typeof window !== 'undefined' && window.__popLast; if (W) { W.prev = new Map(); W.lp = new Map(); } });

const ON = typeof location !== 'undefined' && /[?&](bot|norender|popw=1)\b/.test(location.search) && !/[?&]popw=0\b/.test(location.search);
const NEAR = 60, VIEW = 120, STEP = 0.2;
const POPST = typeof location !== 'undefined' && /[?&]popst=1\b/.test(location.search);

// 描くか（mesh.visible）は見ない：霧・地形の陰・遠目の板（imp）・カメラの前の味方の透かしで隠すのは描き替えで、兵が居なくなったのではない
function shown(u) { return u.alive && !u.gone && !u.isStruct && !u.civ && !(u.group && u.group.hidden); }
function inSight(rt, P, u) {
  const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
  if (d < NEAR) return true;
  if (d > Math.min(VIEW, (rt.scene?.fog?.far ?? 150) * 0.85)) return false;   // 霧の奥は見えない
  try { return seenSpot(rt, u.pos.x, u.pos.z, 1); } catch (e) { return false; }
}
function note(W, kind, rt, u, P, extra) {
  W[kind]++;
  if (W.ex.length < 40) W.ex.push({ k: kind, t: Math.round(rt.t || 0), n: (u.group?.name || u.name || '').slice(0, 16), tm: u.team, d: Math.round(Math.hypot(u.pos.x - P.x, u.pos.z - P.z)), why: u.group?._shWhy || '', ...extra });
}

export function popWatch(rt) {
  if (!ON) return;
  const A = rt && rt.army, P = rt && rt.player && rt.player.u && rt.player.u.pos;
  if (!A || !P || !A.units || rt.disposed || rt.def?.town || rt.def?.dojo) return;
  const W = rt._popW || (rt._popW = { id: rt.def?.key || rt.def?.id || '', spawn: 0, vanish: 0, jump: 0, loop: 0, ex: [], prev: new Map(), tS: -1, lp: new Map() });
  // 12/26 K1342（?popst=1 の時だけ・確かめの道具）：兵を下げた所（despawn の呼び手）と生んだ所（units.js の __birthTrace）を例に残す
  if (POPST && !A._pwSt) { A._pwSt = 1; window.__birthTrace = 1; const d0 = A.despawn; A.despawn = function (u) { if (u && u.alive && !u.gone && !u._pwBy) u._pwBy = String(new Error().stack).split('\n').slice(2, 5).map((l) => (l.match(/src\/([\w.]+\.js):(\d+)/) || []).slice(1).join(':')).filter(Boolean).join('<') + (this._despawnNow ? ' now' : ''); return d0.apply(this, arguments); }; }
  if (typeof window !== 'undefined') window.__popLast = W;   // 戦の終わりの札（bot の報告）は戦が片付いた後に読むので、最後の戦の数を残す
  const t = rt.t || 0, free = rt.scene?.visible === false || (rt.cutT != null && t - rt.cutT < 1.5) || rt.over;
  // 飛び：毎コマ（本人の見える所だけ）
  const dt = Math.max(1e-3, t - (W.tF ?? t)); W.tF = t;
  for (let i = 0, U = A.units; i < U.length; i++) {
    const u = U[i];
    if (!u.alive || u.isPlayer || u.isStruct) { u._pwx = undefined; continue; }
    const x0 = u._pwx, z0 = u._pwz, y0 = u._pwy;
    u._pwx = u.pos.x; u._pwz = u.pos.z; u._pwy = u.pos.y;
    if (x0 === undefined || free || t < 3) continue;
    const m = Math.hypot(u.pos.x - x0, u.pos.z - z0);
    if (m > 1 && m > 15 * dt && !u.perch && !u.climb && !u.onLadder && Math.abs(u.pos.y - y0) < 2.5 && inSight(rt, P, u)) note(W, 'jump', rt, u, P, { m: +m.toFixed(1) });
  }
  if (t - W.tS < STEP) return;
  W.tS = t;
  // 湧き・消え：0.2 秒ごとに、見える所の兵の顔ぶれを比べる
  const now = new Map();
  for (let i = 0, U = A.units; i < U.length; i++) { const u = U[i]; if (!u.isPlayer && shown(u) && inSight(rt, P, u)) now.set(u, 1); }
  if (!free && t > 20 && W.prev.size) {
    for (const u of now.keys()) if (!W.prev.has(u) && !W.seen?.has(u)) {
      // 前の見回りで見える所の外に居た兵が歩いて入ったのは湧きでない（_pwSeenT：一度でも見回りの列に載った兵）
      if (u._pwKnown && !u.wkFrom) continue;
      const g = u.group || {}, f = [g._swapIn && 'swap:' + g._swapIn, g.popOk && 'popOk', g.ambush && 'amb', g.fixed && 'fixed', g.noAI && 'noAI', g.garrison && 'gar', g.interiorHold && 'inner', g._shEarly != null && 'early', u.wkFrom && 'wk', u._btIn && 'bt', u.keep && 'keep', u._crouch && 'crouch', u.perch && 'perch', g.isPlayerSquad && 'mine', u._hidMoved && 'moved', g._rfAwake && 'rf'].filter(Boolean).join(',');
      // 軽い描き（遠くの軍勢の絵・布陣の塊）が立っていた所で同じ兵が本物に替わるのは、見た目が続くので湧きでない（数は swap に別に数える）
      if (g._swapIn === true || u.wkFrom || u._btIn) { W.swap = (W.swap || 0) + 1; continue; }
      note(W, 'spawn', rt, u, P, { f, os: u.offscreen ? 1 : 0, cd: Math.round(u.camD ?? -1), src: u._src || '' });
    }
    for (const u of W.prev.keys()) if (!now.has(u)) {
      if (!u.alive || u.hp <= 0) continue;   // 討たれた
      if (inSight(rt, P, u) || !shown(u)) note(W, 'vanish', rt, u, P, { g: u.gone ? 1 : 0, os: u.offscreen ? 1 : 0, cd: Math.round(u.camD ?? -1), by: u._pwBy || (u._k153Leave != null ? 'leave' : '') });   // 12/26 K1342：画面の外（os）・カメラからの遠さ（cd）も残す（後ろで外したのか、映っていて消えたのかを分ける）
    }
  }
  for (let i = 0, U = A.units; i < U.length; i++) U[i]._pwKnown = true;
  W.prev = now;
  // 回り：見える所の兵の十秒の歩いた長さと、居る所の広がり
  if (!free && t > 20) for (const u of now.keys()) {
    let L = W.lp.get(u);
    if (!L) { W.lp.set(u, L = { t0: t, x0: u.pos.x, z0: u.pos.z, px: u.pos.x, pz: u.pos.z, len: 0, r: 0, hit: false }); continue; }
    L.len += Math.hypot(u.pos.x - L.px, u.pos.z - L.pz); L.px = u.pos.x; L.pz = u.pos.z;
    L.r = Math.max(L.r, Math.hypot(u.pos.x - L.x0, u.pos.z - L.z0));
    if (t - L.t0 >= 10) {
      if (L.len >= 25 && L.r < 3 && !u.target && !L.hit) { L.hit = true; note(W, 'loop', rt, u, P, { len: Math.round(L.len) }); }
      L.t0 = t; L.x0 = u.pos.x; L.z0 = u.pos.z; L.len = 0; L.r = 0;
    }
  }
  if (W.lp.size > 2000) W.lp.clear();
}
export function popStats(rt, id) {
  let W = rt && rt._popW;
  if (!W && typeof window !== 'undefined' && window.__popLast && (!id || window.__popLast.id === id)) W = window.__popLast;
  return W ? { spawn: W.spawn, vanish: W.vanish, jump: W.jump, loop: W.loop, swap: W.swap || 0, ex: W.ex } : null;
}
