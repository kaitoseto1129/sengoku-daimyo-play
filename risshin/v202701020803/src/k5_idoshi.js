// 12/30（K1756-36「敵が近いのに味方が棒立ち」・docs/specs/kyou5_hata_hei_1230.md の二つ目の束）：届かない敵の前の威し。
//   根＝塀・水・筋書きの待て（aggro 0・noEngage）で打てない兵は、打つ相手が無いか、進めない行き先を持ったまま army_think act() の出口まで来て、十五m 先に敵が居ても立ち続ける
//       （420 秒の数え：根白坂 21%・岐阜の福島の手 23%・木津川口 5〜21%）。
//   一か所＝act() の出口（steer の直前・皆が通る）。三秒立ち続けた者だけ、一歩詰めて、次の拍で戻る。四拍に一度は得物を上げて喚く。
//   相手・下知・持ち場・傷・兵の数には触らない（持ち場から 1.2m より出ない）。乱数は使わない（戦の答えの乱れを足さない）。?k5idoshi=0 で前
export const K5IDOSHI = typeof location !== 'undefined' && !/[?&]k5idoshi=0(&|$)/.test(location.search);
import { onBattleExit, K0101TE } from './f63_leak.js';
const ST = new WeakMap(), R = 15, STEP = 1.1, WAIT = 2.7;
// 塀や水の向こうの敵も数える（nearestEnemy は見通しの通る者だけを返すので使わない）。三秒に一度・入れ物は使い回す
let qu = null, qb = null, qd = 0;
onBattleExit(() => { if (K0101TE) { qu = null; qb = null; } });   // 01/01 雲JP37：最後に相手を探した兵が戦を出た後も組→Battle を掴んでいた（探すたびに入れ直す・?k0101te=0 で前）
const see = (o) => { if (!o.alive || o.gone || o.team === qu.team || o.fleeing || o.isStruct || o.downed || o.noTarget || o.civ || o.type === 'dummy' || o.group?.hidden || o.group?.ambush || o.group?.scriptWatch || Math.abs(o.pos.y - qu.pos.y) > 2.5) return;
  const d = (o.pos.x - qu.pos.x) ** 2 + (o.pos.z - qu.pos.z) ** 2; if (d < qd) { qd = d; qb = o; } };
const foeNear = (A, u) => { qu = u; qb = null; qd = R * R; A.forNear(u.pos.x, u.pos.z, R, see); return qb; };
const N = { step: 0, cheer: 0, stay: 0 };   // 数え（道具が読む）
if (K5IDOSHI && typeof window !== 'undefined') { window.__k5Idoshi = N; N.st = ST; }
const free = (A, u, p) => A.world.walkable(p.x, p.z) && Math.abs(A.world.heightAt(p.x, p.z) - A.world.heightAt(u.pos.x, u.pos.z)) < 0.4 &&
  !(A.solids?.length && A.solidBlocked(u, p.x, p.z)) && !A.wallBetween(u.pos, -1, p);

// 返す物＝一歩の行き先（無ければ null）
export function idoshiTick(A, u, g) {
  const T = A.time; let S = ST.get(u); if (S) S.at = T;
  if (u.isPlayer || u.mounted || g.scriptWatch || T < 8) { if (S) S.w = 1; return null; }      // 筋書きの見張り（忍びの戦）と布陣の間は出さない
  if (u.atk || u.swing || u.reload || u.fleeing || u.stagger > 0 || u.confused > 0 || u.lastHitT < 1) { if (S) { S.w = 3; S.t = T; S.go = 0; } return null; }
  if (!S) { ST.set(u, S = { x: u.pos.x, z: u.pos.z, t: T, go: 0, w: 0, at: T, why: '', n: u.id % 4, ng: 0, sx: 0, sz: 0, home: false, hx: 0, hz: 0, p: { x: 0, y: 0, z: 0 }, foe: null }); return null; }
  if (S.go > T) {     // 一歩の途中
    if ((S.p.x - u.pos.x) ** 2 + (S.p.z - u.pos.z) ** 2 > 0.02) return S.p;
    S.go = 0; S.t = T; S.x = u.pos.x; S.z = u.pos.z; return null;
  }
  if (S.go) { S.go = 0; S.t = T - 1.4; S.ng = (S.sx - u.pos.x) ** 2 + (S.sz - u.pos.z) ** 2 < 0.06 ? S.ng + 1 : 0; S.x = u.pos.x; S.z = u.pos.z; }   // 時が切れた一歩：足が出なかったら、次は別の向きへ（舟の縁・人垣）
  // 行き先（want）が在っても、三秒で三十cm も進めない者（塀・人垣に突かえて足踏み）は立っているのと同じ
  if ((S.x - u.pos.x) ** 2 + (S.z - u.pos.z) ** 2 > 0.09) { S.x = u.pos.x; S.z = u.pos.z; S.t = T; return null; }
  if (T - S.t < WAIT + (u.id % 5) * 0.16) return null;
  if (u.perch || u.tower || u.climb || u.bind || u.cover || u.escort || u.dragging || u._crouch || u.jinchu || u.woundOut || u.rearWound || u.downed || u.civ || u.isStruct || u.isTaisho || u.isLord ||
      u.pinT > T || g.hidden || g.ambush || g.routed || g.civ || g.people || A.duel && (u.duelW || u === A.duel.foe)) { S.t = T; S.w = 4; S.why = u.perch ? 'perch' : u._crouch ? 'crouch' : u.duelW ? 'duel' : 'ほか'; return null; }
  const t = u.target, near = (o) => o && o.pos && o.alive && !o.gone && (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2 < R * R;
  const foe = near(t) ? t : foeNear(A, u);
  S.t = T; S.x = u.pos.x; S.z = u.pos.z;
  if (!foe) { S.w = 5; return null; }
  if (!S.home || (S.hx - u.pos.x) ** 2 + (S.hz - u.pos.z) ** 2 > 4) { S.home = true; S.hx = u.pos.x; S.hz = u.pos.z; }
  S.foe = foe; S.n++;
  S.sx = u.pos.x; S.sz = u.pos.z;
  if ((S.ng || !(S.n & 3)) && !(u.cheerT > T)) { u.cheerT = T + 5; u.cheer = 1; N.cheer++; }
  const p = S.p, out = (S.hx - u.pos.x) ** 2 + (S.hz - u.pos.z) ** 2 > 0.25;
  p.y = u.pos.y;
  if (out && !(S.ng & 1)) { p.x = S.hx; p.z = S.hz; if (free(A, u, p)) { S.go = T + 1.6; N.step++; return p; } }
  const dx = foe.pos.x - u.pos.x, dz = foe.pos.z - u.pos.z, d = Math.hypot(dx, dz) || 1, gun = (u.type === 'gun' || u.type === 'bow') && !u.sidearm;
  // 槍・刀は前へ、筒と弓は横へ（筒先が前の味方に当たらない）。塞がっていれば残りの向きを順に
  for (let j = gun ? 1 : 0, e = j + 4; j < e; j++) {
    const k = (j + S.ng) & 3;
    const s = k === 0 ? 0 : k === 3 ? 2 : (k === 1) === !!(u.id & 1) ? 1 : -1;
    if (s === 0) { p.x = u.pos.x + dx / d * STEP; p.z = u.pos.z + dz / d * STEP; }
    else if (s === 2) { p.x = u.pos.x - dx / d * STEP * 0.8; p.z = u.pos.z - dz / d * STEP * 0.8; }
    else { p.x = u.pos.x + dz / d * STEP * s; p.z = u.pos.z - dx / d * STEP * s; }
    if (free(A, u, p)) { S.go = T + 1.6; N.step++; return p; }
  }
  N.stay++; S.w = 6; return null;
}
export const idoshiFoe = (u) => ST.get(u)?.foe;
