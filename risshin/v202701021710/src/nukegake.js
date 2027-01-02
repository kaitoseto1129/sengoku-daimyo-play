// ======================================================================
// 逆寄せの一波目「味方の大将へ走る敵を斬り止めよ」（1/02 客12・docs/specs/k0102_nukegake.md・天王寺岡山は既定・ほかは ?k0102nk=1 の時だけ）
//  新手が本人の前まで来ると、その中の三〜五人が脇を抜けて、後ろの味方の将へ走る。本人は目の前の敵を置いて追い、斬り止める
//  兵は足さない・消さない（今いる新手から分ける）。将は討たれない（着かれても手傷で済み、戦は進む）
// ======================================================================
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const out = (u) => !u.alive || u.gone || u.fleeing || u.downed || u.dying || u.woundOut || u.surrender || u.group?.routed;
const NEAR = 20, FAR = 95, RUN0 = 35, RUN1 = 130, TOUCH_D = 7, HURT = 22, MAX_T = 75;

// 守る将：本人から 20〜95m・新手から 35〜130m・同じ高さで塀の向こうでなく、今歩いていない味方の将（大将を先に選ぶ）。無ければ null＝前の波のまま
export function nkPick(rt, from) {
  const pu = rt.player.u, P = pu.pos;
  let best = null, bs = 1e9;
  for (const g of rt.army.groups || []) {
    if (g.team !== pu.team || g.civ || g.people || g.hidden || g.routed || g.isPlayerSquad) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.isPlayer || !u.name || u.type !== 'busho' || u.civ || u.noWpn || u.fleeing || u.perch) continue;
      const d = d2(u.pos, P); if (d < NEAR || d > FAR || Math.abs(u.pos.y - P.y) > 6) continue;
      const e = d2(u.pos, from); if (e < RUN0 || e > RUN1 || Math.hypot(u.vel?.x || 0, u.vel?.z || 0) > 1) continue;   // 動いている将は追い付けず離れるだけ（関ヶ原の井伊：101→149m）
      if (rt.army.wallBetween?.(from, -1, u.pos, false)) continue;
      const s = d - (u.isTaisho || u.isLord ? 60 : 0);
      if (s < bs) { bs = s; best = u; }
    }
  }
  return best;
}
// 新手の組 g の us（兵の並び）を一人ずつの組に分け、L へ駆けさせる（hitsuke.js の守りの兵も使う）。分けた組の並びを返す
export function nkRun(rt, g, us, L, P) {
  const gs = [];
  // 一人ずつの組にして走らせる（五人で一つの組だと、散った者が揃うまで「最後尾を待つ」で要が止まったままになった）
  for (const u of us) {
    const q = rt.army.addGroup({ team: g.team, faction: g.faction, name: '抜けた敵', order: 'path', anchor: { x: u.pos.x, z: u.pos.z }, formation: 'line', width: 1, morale: 100, aggro: 0, seekRange: 0, noRout: true });
    g.units.splice(g.units.indexOf(u), 1);
    u.group = q; u.slot = 0; q.units.push(u); q.leader = u; q.initial = 1;
    u.target = null; u.atk = null; u.swing = null; u.moveTo = null; u.charging = false; u.settled = false; u.aiT = 0; u._catchRun = 5;
    // 本人が道の上（12m 内）に居る時だけ脇 14m を回る（今いる側へ）。居ない時は真っ直ぐ
    const ex = L.x - u.pos.x, ez = L.z - u.pos.z, el = Math.hypot(ex, ez) || 1, px = P.x - u.pos.x, pz = P.z - u.pos.z, k = (px * ex + pz * ez) / el, off = (px * ez - pz * ex) / el, sd = off >= 0 ? -1 : 1;
    q.path = k > 0 && k < el && Math.abs(off) < 12 ? [[P.x + ez / el * 14 * sd, P.z - ex / el * 14 * sd], [L.x, L.z]] : [[L.x, L.z]];
    q.pathIdx = 0; q.speed = q.footRunCap = 4.4; q.facing = Math.atan2(q.path[0][0] - u.pos.x, q.path[0][1] - u.pos.z);
    q.noAI = q.noAIFirm = q.noEngage = q.retreatOnly = true; q.retreatReach = 0; q.retreatPlayerReach = 1.6; q.noRelief = true; q._k780w = true; q.k781solo = true;
    gs.push(q);
  }
  for (let i = 0; i < g.units.length; i++) g.units[i].slot = i;
  if (us.includes(g.leader)) g.leader = g.units.find((u) => u.alive) || null;
  return gs;
}
// 走るのをやめ、ふだんの斬り合いに戻す
export function nkFree(u, q) { u._catchRun = 0; q.noAI = q.noAIFirm = q.noEngage = q.retreatOnly = false; q.noRout = false; q.footRunCap = 0; q.path = null; q.order = 'attack'; q.seekRange = 60; q.aggro = 20; }
// 新手の組 g から、将に近い側の三〜五人を分けて走らせる。五人に足りなければ null
export function nkStart(rt, g, lord, lead) {
  const P = rt.player.u.pos, L = lord.pos;
  const us = g.units.filter((u) => !out(u) && u !== lead && !u.name && !u.mounted && !u.isStandard && u.type !== 'bow' && u.type !== 'gun' && !u.noTarget);
  const N = us.length >= 8 ? 5 : us.length >= 6 ? 4 : us.length >= 5 ? 3 : 0;   // 目の前にも敵を残す
  if (!N) return null;
  us.sort((a, b) => d2(a.pos, L) - d2(b.pos, L)); us.length = N;
  const first = us[0].pos, d0 = Math.round(d2(L, first)), gs = nkRun(rt, g, us, L, P);
  const T = { gs, us: us.slice(), lord, t: 0, chk: 0, hurt: 0, best: 1e9, stall: 0, rx: first.x, rz: first.z, rt: 0, at: false, done: false, ok: false, inv0: !!lord.invuln, d0 };
  lord.invuln = true;
  return T;
}
export const nkLeft = (T) => { let n = 0; for (let i = 0; i < T.us.length; i++) if (!out(T.us[i])) n++; return n; };
// 毎コマ。終われば true
export function nkTick(rt, T, dt) {
  if (T.done) return true;
  T.t += dt;
  if ((T.chk -= dt) > 0) return false; T.chk = 0.25;
  const P = rt.player.u.pos, L = T.lord.pos;
  let left = 0, by = 0, near1 = 1e9;
  for (let i = 0; i < T.us.length; i++) {
    const u = T.us[i]; if (out(u)) continue;
    left++;
    const dl = d2(u.pos, L), near = dl < TOUCH_D; if (near) by++; if (dl < near1) near1 = dl;
    u.invuln = !T.at && d2(u.pos, P) > 7;   // 走る間は、止めるのは本人（味方の列の刃では止まらない）。将に着いたら旗本とも斬り合う
  }
  if (!T.at && (by && by >= Math.min(2, left) || left && near1 < 22 && T.rt > 2.5)) {
    T.at = true; for (const q of T.gs) { q.order = 'attack'; q.path = null; q.retreatOnly = q.noEngage = false; q.focus = T.lord; q.seekRange = 12; q.aggro = 10; }
    for (let i = 0; i < T.us.length; i++) T.us[i].invuln = false;
    rt.say(T.lord.name, '慌てるな！　旗本、槍を揃えよ！', 2.6);
  } else if (!T.at) for (let i = 0; i < T.gs.length; i++) { const p = T.gs[i].path; if (p && p.length) { const w = p[p.length - 1]; w[0] = L.x; w[1] = L.z; } }
  if (by || T.at && near1 < 22) T.hurt += 0.25;
  // 塞がれた（川・堀・塀）：八秒で六 m も動けない・二十五秒で二 m も将へ近づけない・将の方が離れて行く時はやめて、元の寄せに戻る
  if (near1 < T.best - 2) { T.best = near1; T.stall = 0; } else if (!T.at) T.stall += 0.25;
  const f = nkFoe(T, L);
  if (f && !T.at) { if (Math.hypot(f.pos.x - T.rx, f.pos.z - T.rz) > 6) { T.rx = f.pos.x; T.rz = f.pos.z; T.rt = 0; } else T.rt += 0.25; }
  const hurt = T.hurt >= HURT, stuck = !T.at && (T.rt > 8 || T.stall > 25 || near1 > T.d0 + 30);
  T.stuck = stuck;
  if (left && !hurt && !stuck && T.t < MAX_T && T.lord.alive) return false;
  T.ok = !left; nkEnd(rt, T, hurt);
  return true;
}
export function nkEnd(rt, T, hurt) {
  if (T.done) return;
  T.done = true; T.hurtOut = !!hurt; T.lord.invuln = T.inv0;
  for (let i = 0; i < T.us.length; i++) {
    const u = T.us[i], q = T.gs[i]; u.invuln = false; u._catchRun = 0;
    q.noAI = q.noAIFirm = q.noEngage = q.retreatOnly = false; q.noRout = false; q.focus = null; q.footRunCap = 0;
    if (out(u)) continue;
    if (T.stuck) { q.order = 'attack'; q.path = null; q.seekRange = 60; q.aggro = 20; } else q.order = 'flee';   // 塞がれて走れない時は本人の方へ寄せ直す。着いた後の残りは退く（消さない）
  }
}
// 印：本人に一番近い、抜けた敵
export function nkFoe(T, P) {
  let b = null, bd = 1e9;
  for (let i = 0; i < T.us.length; i++) { const u = T.us[i]; if (out(u)) continue; const d = d2(u.pos, P); if (d < bd) { bd = d; b = u; } }
  return b;
}
