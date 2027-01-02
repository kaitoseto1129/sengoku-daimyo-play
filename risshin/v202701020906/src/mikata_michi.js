// 12/29 K1756-36（文句表「敵が近いのに味方が棒立ち」39戦）：寄せる下知（attack・yari）の味方の組が、塀・崖・谷を挟んだ敵を目当てにして、その手前で立ったままになる
//   （比叡山 廻廊の弓 15m・長島 葦の鉄砲 26m・大河内 夜番 39m。どれも「近い敵は居るが真っ直ぐは歩けない」）。
//   そういう組だけに、本人の▼と同じ道引き（michi_auto.js marchWay）で敵へ回る道を引いて歩かせる。着くか敵に触れたら元の下知へ戻す。
//   道が無い時（閉じた門の前など）は何もしない＝門の前の組はその場に居る。兵の数・強さ・湧きは触らない。一度に一組、三秒に一度しか見ない。試しの旗 ?k1756m=1 の時だけ
import { marchWay } from './michi_auto.js';
const ON = typeof location !== 'undefined' && /[?&]k1756m=1(&|$)/.test(location.search);   // 既定は切：前後 18／23 本で「20秒動かない兵」の出る本が減らず、長島の本人の討ちが減った
const EVERY = 3, STILL = 9, SEE = 55, NEAR = 9, LIM = 45, AGAIN = 30;
const hyp = (x, z) => Math.sqrt(x * x + z * z);
const born = () => ({ at: 0, k: 0, seen: new WeakMap(), run: null });
const MEM = new WeakMap();
export const idleAsk = (g, team) => g.team === team && g.count > 0 && !g.civ && !g.routed && !g.noAI && !g.stay && !g.path && !g._k712Walk && !g._k781Hold && (g.order === 'attack' || g.order === 'yari');
// 一番近い敵（人）と、その遠さ
export function nearFoe(units, team, c, see) {
  let foe = null, d = see;
  for (const u of units) if (u.alive && !u.gone && !u.fleeing && !u.civ && !u.isStruct && u.team !== team) { const q = hyp(u.pos.x - c.x, u.pos.z - c.z); if (q < d) { d = q; foe = u; } }
  return foe && { u: foe, d };
}
function touched(g, units) {   // 組の誰かが敵と触れているか
  for (const u of units) if (u.alive && !u.gone && u.team !== g.team && !u.fleeing) for (const v of g.units) if (v.alive && hyp(u.pos.x - v.pos.x, u.pos.z - v.pos.z) < NEAR) return true;
  return false;
}
function walk(rt, S) {
  const R = S.run, g = R.g, now = rt.t || 0, c = g.center();
  if (!g.count || g.routed || g.order !== 'move' || g.dest !== R.leg) { S.run = null; return; }   // 戦の側が下知を替えたら、それに任せる
  if (R.i < R.way.length && hyp(c.x - R.leg.x, c.z - R.leg.z) < 5) R.i++;
  const end = R.i >= R.way.length;
  if (end || now - R.t0 > LIM || touched(g, rt.army.units)) { g.order = R.ord; g.dest = null; g.anchor = { x: c.x, z: c.z }; S.run = null; return; }
  const q = R.way[R.i]; if (R.leg.x !== q[0] || R.leg.z !== q[1]) { R.leg = { x: q[0], z: q[1] }; g.dest = R.leg; }
}
export function mikataMichiTick(rt) {
  const now = rt.t || 0, team = rt.player?.u?.team, A = rt.army;
  if (!ON || rt.over || now < 6 || !A?.groups || rt.def?.town || rt.def?.dojo || rt.def?.mikataMichi === false) return;
  let S = MEM.get(rt); if (!S) MEM.set(rt, S = born());
  if (now < S.at) { if (S.at - now > 5) S.at = now; return; }
  S.at = now + (S.run ? 0.5 : EVERY);
  if (S.run) { walk(rt, S); return; }
  if (S.ask && now - S.ask < 12) return;
  const L = A.groups;
  let pick = null;
  for (let k = 0; k < L.length; k++) {
    const g = L[(S.k + k) % L.length];
    if (!idleAsk(g, team)) { S.seen.delete(g); continue; }
    const c = g.center(), m = S.seen.get(g);
    if (!m || hyp(c.x - m.x, c.z - m.z) > 2) { S.seen.set(g, { x: c.x, z: c.z, t: now, no: m?.no || 0 }); continue; }
    if (!pick && now - m.t > STILL && now > m.no) { pick = { g, c, m }; S.k = (S.k + k + 1) % L.length; }
  }
  if (!pick) return;
  const { g, c, m } = pick, f = nearFoe(A.units, team, c, SEE); m.no = now + AGAIN;
  if (!f || f.d < NEAR || touched(g, A.units)) return;
  // 本人の段の相手（段の敵の組・本人から 45m 内の敵）は取らない。長島の試しで、味方が堤の敵を回り込んで片付け、本人の討ちが 20 → 1 に減った（K1497「本人がやらないと進まない」）
  const P = rt.player.u.pos, D = rt.flags?.dp?.cur?.groups;
  if (hyp(f.u.pos.x - P.x, f.u.pos.z - P.z) < 45 || D?.some((q) => q.units?.includes(f.u))) return;
  S.ask = now;
  const ok = marchWay(rt, { x: c.x, z: c.z }, { x: f.u.pos.x, z: f.u.pos.z }, (way, reach) => {
    S.ask = 0;
    if (!way || !reach || S.run || !idleAsk(g, team)) return;
    let len = 0; for (let k = 1; k < way.length; k++) len += hyp(way[k][0] - way[k - 1][0], way[k][1] - way[k - 1][1]);
    if (len > 130) return;   // 遠回りすぎる敵は追わない（持ち場を空けない）
    S.run = { g, way, i: 0, ord: g.order, t0: rt.t || 0, leg: { x: way[0][0], z: way[0][1] } };
    g.order = 'move'; g.dest = S.run.leg; S.n = (S.n || 0) + 1; (rt.flags || (rt.flags = {})).k1756mN = S.n;
  });
  if (!ok) S.ask = 0;
}
