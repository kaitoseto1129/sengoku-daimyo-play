// ======================================================================
// K815（kaito 12/07「左右の敵味方が真ん中へ集まり全部が戦う・重い。遠くで味方と敵が戦ってるのがあるはず」）：布陣の表（fujin_layout.js の FUJIN）を持つ全戦の共通の部品。
//   関ヶ原（b_k06_sekigahara.js）だけにあった二つを、ここへ移して全戦で使う（戦ごとに直さない）。
//   ① farHold(rt, g)：本人から 75m より遠くに持ち場のある表の塊は、持ち場の 60m 内に相手の隊が来ていなければ起こさない・前へ出さない
//      （fujin_wake.js の起こし・fujin_place.js の武将に付ける／前へ出すの口。戦の def.fujinWakeHold と同じ所で見る）。
//   ② leashTick(rt, dt)：本人から 75m より遠くに持ち場のある塊は、持ち場から 35m より先へ追わない（その時は持ち場から近い相手の方へ 35m までの所で構える）。
//      持ち場の前で相手とぶつかって戦い続け、真ん中（本人のまわり）へ集まらない。本人が 75m 内に来れば元の号令へ戻す（本人の近くの戦い K794 は変えない）。
//   兵の数・画質は変えない。止める：?k815all=0（全戦の前）・表の noLeash: true・戦の def.ownLeash（関ヶ原は ?k06leash=0 が今まで通り）
// ======================================================================
import { fujinFor } from './fujin_place.js';

export const K815 = typeof location === 'undefined' || !/[?&]k815all=0(&|$)/.test(location.search);
const FAR = 75, LEASH = 35, FOE_R = 60;

// 持ち場：表の行（段の行き先・marchTo で動く）。武将に付けた行（_gu）は武将の今の所からのずれ（fujin_place.js slotRow と同じ）＝武将に付いて動く
const homeOf = (g) => {
  const r = g._fjR; if (!r || !Number.isFinite(r.x)) return g._home || null;
  const u = r._gu; if (!u || !u.alive || u.gone) return r;
  const f = r.facing || 0, L = (r._sl || 0) + (r._off || 0);
  return { x: u.pos.x + Math.sin(f) * (r._sf || 0) + Math.cos(f) * L, z: u.pos.z + Math.cos(f) * (r._sf || 0) - Math.sin(f) * L };
};
function onFor(rt) {
  if (!K815 || !rt.player?.u || rt.def?.ownLeash) return false;
  const T = fujinFor(rt); return !!(T && !T.noLeash);
}
// 持ち場の近くの相手の隊（生きた兵が二人より多い組の真ん中）。一秒ごとに組の真ん中を作り直す
function centers(rt) {
  const F = rt.flags;
  if (F._lsC && F._lsCt > rt.t) return F._lsC;
  const C = [];
  for (const g of rt.army.groups) {
    if (!g || !g.units || g.routed || g.civ || g.team > 1 || !(g.count > 0)) continue;
    let x = 0, z = 0, n = 0; for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) { x += u.pos.x; z += u.pos.z; n++; }
    if (n > 2) C.push({ team: g.team, x: x / n, z: z / n, g });
  }
  F._lsC = C; F._lsCt = rt.t + 1;
  return C;
}
function nearFoe(rt, team, h, R) {
  let best = null, bd = R;
  for (const c of centers(rt)) { if (c.team === team) continue; const d = Math.hypot(c.x - h.x, c.z - h.z); if (d < bd) { bd = d; best = c; } }
  return best ? { c: best, d: bd } : null;
}

// ① 起こさない・前へ出さない（fujin_wake.js・fujin_place.js の口で def.fujinWakeHold と並べて見る）
export function farHold(rt, g) {
  if (!g || !onFor(rt)) return false;
  const h = homeOf(g); if (!h) return false;
  const P = rt.player.u.pos;
  if (Math.hypot(h.x - P.x, h.z - P.z) <= FAR) return false;
  return !nearFoe(rt, g.team, h, FOE_R);
}
export const wakeHold = (rt, g) => !!(rt.def?.fujinWakeHold?.(rt, g) || farHold(rt, g));

// ② 持ち場から離れすぎない。opt.all：表の塊だけでなく戦の全部の組（筋書きの組 skip は除く。関ヶ原の前の作り）
export function leashFar(rt, dt, opt = {}) {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (!P || (F._lsT = (F._lsT || 0) - dt) > 0) return;
  F._lsT = 1;
  const list = opt.all ? rt.army.groups : (F._fj || []);
  for (const g of list) {
    if (!g || g.routed || g.isPlayerSquad || g.team === undefined || g.team > 1 || opt.skip?.has(g) || g._fjMoving || g.order === 'path' || g.order === 'flee') continue;
    const c = g.center?.(); if (!c) continue;
    const h = homeOf(g) || (g._home = g.anchor ? { x: g.anchor.x, z: g.anchor.z } : { x: c.x, z: c.z });
    if (Math.hypot(h.x - P.x, h.z - P.z) < FAR) {
      // 本人が来たら、留めていた号令へ戻す（本人のまわりの戦いは前の通り）
      if (g._lsh) { const L = g._lsh; g._lsh = null; g.stay = L.stay; g.order = L.order; g.seekRange = L.seek; g.aggro = L.aggro; if (L.order !== 'hold') g.anchor = { x: c.x, z: c.z }; }
      continue;
    }
    if (g.seekRange > 30) g.seekRange = 30;
    if (g.aggro > 18) g.aggro = 18;
    const out = Math.hypot(c.x - h.x, c.z - h.z) > LEASH && g.order !== 'hold';
    if (!out && !g._lsh) continue;
    // 構える所：持ち場から近い相手の隊（90m 内）の方へ 35m まで。相手がいなければ持ち場
    const f = nearFoe(rt, g.team, h, 90);
    let a = { x: h.x, z: h.z };
    if (f) { const k = Math.min(LEASH, Math.max(0, f.d - 4)); a = { x: h.x + (f.c.x - h.x) / f.d * k, z: h.z + (f.c.z - h.z) / f.d * k }; }
    if (rt.world?.walkable?.(a.x, a.z) === false) a = { x: h.x, z: h.z };
    if (out) {
      if (!g._lsh && !opt.all) g._lsh = { stay: g.stay, order: g.order, seek: Math.max(g.seekRange || 0, 40), aggro: Math.max(g.aggro || 0, 22) };
      g.order = 'hold'; g.anchor = a; g.dest = null; g.onArrive = null; g.stay = true;
    } else if (g.order === 'hold' && (!g.anchor || Math.hypot(g.anchor.x - a.x, g.anchor.z - a.z) > 4)) g.anchor = a;   // 相手が動けば構える所も付いて動く（持ち場の 35m 内）
  }
}

export function fujinLeashTick(rt, dt) {
  if (!onFor(rt)) return;
  leashFar(rt, dt);
}
