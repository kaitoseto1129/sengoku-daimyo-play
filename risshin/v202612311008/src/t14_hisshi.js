// T14（K1226p「戦に必死感が無い・後ろの隊も休まない」）：持ち場で立つだけの槍と刀の兵を、戦いの段の間だけ、持ち場の綱（18m）の内で走らせる。
//   根＝筋書きの据えた持ち場（hold・fixed）の兵は、二十 m 先で味方が斬り合っていても動かない（描かずの数え・志賀：本人の 60m 内の味方 42 人のうち 27 人が立つだけ）。
//   一か所＝兵の考えの出口（army_think.js thinkNow）と一秒の帳（units.js・f93Tick の次）。下知・持ち場・兵の出し入れには触らない。紙 docs/specs/t14_sonota_1228.md
//   旗 ?f93=1&t14=1（既定は切＝今までと全く同じ）
import { F93 } from './f93_hisshi.js';
export const T14 = F93 && /[?&]t14=1(&|$)/.test(location.search);
const hyp = Math.hypot;
const LEASH = 18, REACH = 22, PRESS = 30, HOLD_S = 3, PER = 4;
const ST = new WeakMap();
const Q = { x: 0, z: 0 };
const N = { go: 0, press: 0, cheer: 0, haste: 0 };   // 数え（道具 _t14_hisshi.js が読む）
if (T14 && typeof window !== 'undefined') window.__t14 = N;

// 一秒に一度：斬り合う兵の一覧（隊ごとでなく軍ごと）と、寄せる敵の後ろの隊の足
export function t14Tick(A) {
  if (A.time < (A._t14T || 0)) return;
  A._t14T = A.time + 1;
  const F = A._t14F || (A._t14F = [[], []]); F[0].length = F[1].length = 0;
  const live = A._f93On > A.time, me = A.playerUnit?.team ?? 0;
  let lead = 1e9;
  for (let i = 0, GA = A.groups; i < GA.length; i++) {
    const g = GA[i], R = g._f93;
    if (g.count && R && R.on && g.team !== me && R.d < lead && !g.routed && (g.order === 'move' || g.order === 'path' || g.order === 'attack')) lead = R.d;
    if (!live || !g.count || g.routed || g.hidden || g.civ) continue;
    for (let j = 0, UA = g.units; j < UA.length; j++) {
      const u = UA[j], t = u.target;
      if (u.alive && !u.gone && !u.fleeing && !u.downed && !u.perch && t && t.alive && !t.isStruct && t.pos && t.team !== u.team && Math.abs(t.pos.x - u.pos.x) + Math.abs(t.pos.z - u.pos.z) < 5) F[u.team ? 1 : 0].push({ u, n: 0 });
    }
  }
  // 敵の後ろの隊は先頭へ追い付く（固まって当たる）。筋書きが途中で速さを書き替えたら、その値を残す
  for (let i = 0, GA = A.groups; i < GA.length; i++) {
    const g = GA[i], R = g._f93, h = ST.get(g);
    const run = live && g.count && R && R.on && g.team !== me && !g.routed && !g.noRun && !g.march && !g.retreatOnly && !g.siegeAI &&
      (g.order === 'move' || g.order === 'path') && R.d > 30 && R.d > lead + 12;
    if (run) { if (!h && g.speed < 4.6) { ST.set(g, { was: g.speed }); g.speed = 4.6; N.haste++; } }
    else if (h) { if (g.speed === 4.6) g.speed = h.was; ST.delete(g); }
  }
}

const ORDER = { hold: 1, yari: 1, attack: 1 };
// 考えの出口：相手の無い持ち場の兵だけ
export function t14Rush(A, u, g) {
  const R = g._f93;
  if (!R || !R.on || !(A._f93On > A.time) || u.isPlayer || u.name || g.isPlayerSquad || !ORDER[g.order] || g.routed || g.siegeAI || g.interiorHold || g.garrison || g.ambush || g.hidden || g.peaceful || g.holdFire && g.isGun ||
      u.target || u.atk || u.swing || u.bind || u.fleeing || u.type === 'busho' || !u.sidearm && (u.type === 'gun' || u.type === 'bow') || u.woundOut || u.rearWound || u.downed || u.dropped || u.noTarget || u.civ || u.isStruct || u.escort || u.cover ||
      u.perch || u.tower || u.climb || u._crouch || u.dragging || u.officerHold || u.taishoFront || u.oGuardG || u.pinT > A.time || u.stagger > 0 || u.confused > 0 || u.hp < u.maxHp * 0.35 || A.duel) return;
  const keep = u.id % 3 === 0 || g.guard || g.guardOn;   // 三人に一人と、守りの隊（本陣・城の番）は持ち場に残って声だけ
  if (!keep && R.d < 70) {
    const s = g.slotPos(u.slot, g.initial, Q), hx = s.x, hz = s.z;
    let S = ST.get(u); if (!S) ST.set(u, S = { t: -1, m: null, p: { x: 0, y: 0, z: 0 }, side: 0, back: 1.4 });
    const foe = A.nearestEnemy(u, REACH, (o) => !o.fleeing && !o.isStruct && !o.downed && !o.noTarget && !o.civ && !o.perch && Math.abs(o.pos.y - u.pos.y) < 2.5 &&
      hyp(o.pos.x - hx, o.pos.z - hz) < LEASH && A.crowdOk(u, o) && !A.wallBetween(u.pos, -1, o.pos));   // もう三人が掛かっている敵は選ばない（選んでも次の考えで外され、その場に立つだけだった）→ 押す側へ
    if (foe) { u.target = foe; u.watch = null; u.moveTo = null; N.go++; return; }
    if (!(S.t > A.time) || !S.m || !S.m.alive || S.m.fleeing || !(S.m.target && S.m.target.alive)) {   // 押す味方は三秒替えない
      S.m = null; let bd = PRESS, b = null;
      const L = A._t14F?.[u.team ? 1 : 0] || [];
      for (let k = 0; k < L.length; k++) { const e = L[k], o = e.u; if (o === u || e.n >= PER || !o.alive || Math.abs(o.pos.y - u.pos.y) > 2.5) continue; const d = hyp(o.pos.x - u.pos.x, o.pos.z - u.pos.z); if (d < bd && hyp(o.pos.x - hx, o.pos.z - hz) < LEASH) { bd = d; b = e; } }
      if (b && !A.wallBetween(u.pos, -1, b.u.pos)) { S.side = (b.n % 2 ? 0.5 : -0.5) * (b.n ? 1 : 0.4); S.back = 1.3 + 1.1 * (b.n >> 1); b.n++; S.m = b.u; S.t = A.time + HOLD_S; N.press++; }
    }
    const m = S.m, t = m && m.target;
    if (m && t && t.pos) {
      const dx = m.pos.x - t.pos.x, dz = m.pos.z - t.pos.z, l = hyp(dx, dz) || 1;
      S.p.x = m.pos.x + dx / l * S.back + dz / l * S.side; S.p.z = m.pos.z + dz / l * S.back - dx / l * S.side; S.p.y = u.pos.y;
      u.moveTo = S.p; u.watch = t; return;
    }
  }
  if (R.d < 90 && !(u.cheerT > A.time) && !(u.moving > 0.4)) { u.cheerT = A.time + 6 + (u.id % 5) + Math.random(); u.cheer = 1; N.cheer++; }
}
