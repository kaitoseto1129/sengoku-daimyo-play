// 遊んだ人の声①（kaito 12/23・K1352・docs/status/player_fb_1220.md の P21・N1・N2）：戦の中の兵の動きの「寄せの網」。全戦共通。
//   声：「敵に近づいても寄って来ない・遠ざかる」「戦わず突っ立つ人が多い」「味方も戦わない」「馬場が動かない」。
//   根（描かずの数え tools/hei_ugoki_probe.mjs）：
//     ① 本人へ寄せる枠（army_think の playerPullMax）から漏れた敵は、本人を相手に数えない（!o.isPlayer）。本人が一人で備へ寄ると、数人だけ来て残りは立つ
//     ② 向かい合った列が六〜八m の睨み合いのまま、相手を持って四秒より長く動かない（敵も味方も）
//     ③ 相手も行き先も無い兵（移りの号令・持ち場・行軍）が、十歩先の本人を前に立つ・背を向けて歩き去る
//     ④ 筋書きが「狙えない印」（noTarget）で控えさせた備は、本人が目の前に来ても像のように立つ（設楽原の馬場は K1275 が戦ごとに直した。同じ形が全戦にある）
//   手：本人の四十m の内だけを半秒ごとに見て、二秒より長く「動かず・打たず」の兵、本人のそばで背を向けて歩く敵に、いちばん近い相手（敵方なら本人も）を持たせて寄せる。
//     寄せた兵は相手が離れる・隠れる・崩れるまで追い、済めば元の考え（持ち場・号令）へ戻る。組の号令や筋書きの印は書き換えない（任務の印が指す組の居場所を動かさない）。
//     本人へ同時に寄せるのは HU_PMAX 人まで。持ち場の備の残りは七m 半の輪まで詰めて構える（HU_RMAX 人まで）（打つ数の絞り playerAtkMax と順番待ちは player_pressure.js のまま）。
//     控えの備（④）は、名の無い兵だけ・本人が十m の内に来た時だけ起こす。印は兵ごとに覚え、本人が離れれば元へ戻す。和睦・勝鬨・隠れ・退きの組は起こさない。伏せの組は、立った姿が見えたまま本人が八m の内へ来た者だけ飛び出す。
//   あわせて本人の組の間を広げる（P20）。
//   ?hu1223=0 で前。?hu1223c=0 で④だけ前・?hu1223k=0 で組の間だけ前。
import { UX } from './unit_x.js';
import { localPoint } from './army_local_way.js';

const QS = typeof location !== 'undefined' ? location.search : '';
export const HU = !/[?&]hu1223=0(&|$)/.test(QS);
const HU_C = !/[?&]hu1223c=0(&|$)/.test(QS);
const HU_NE = !/[?&]hu0102ne=0(&|$)/.test(QS);   // 斬り合わない組（noEngage）の控えは起こさない
const HU_K = !/[?&]hu1223k=0(&|$)/.test(QS);   // 本人の組の間を広げる（P20「8人で固まって動く」）
const HU_PMAX = 4, HU_RMAX = 4;   // 網が本人へ同時に寄せる人数・六m 半の輪で構えて待つ人数（多すぎると人垣で斬り手が本人へ届かない）
const R_FREE = 22, R_HELD = 12, R_STAGE = 14;   // 寄せる間合い：号令の無い兵・持ち場の兵・控えの備
const hyp = (x, z) => Math.sqrt(x * x + z * z);
const ranged = (u) => (u.type === 'gun' || u.type === 'bow') && !u.sidearm;

// 網に掛けてよい兵・組か（筋書きの止め・倒れ・退きは外す）
function fitU(army, u) {
  return u.alive && !u.isPlayer && !u.isStruct && !u.civ && !u.isCourier && u.type !== 'dummy' && u.type !== 'porter' && !u.fleeing && !u.downed && !u.dying &&
    !(u.pinT > army.time) && !u.climb && !u.perch && !u.woundOut && !u.rearWound && !u.duelW && !u.kumi789 && !u.surrender && !u.yielded && !u.stdPickup && !u.stdHeld &&
    !u.isUma && !u.marchDeco && !u.netRing && !u.escort && !u.cover && !u.lastStand && !u.officerHold && !(u.coopUntil > army.time);
}
function fitG(g) {
  return g && !g.routed && !g.hidden && !g.peaceful && !g.people && !g.civ && !g.retreatOnly && !g.isPlayerSquad && !g.isTomo &&
    g.order !== 'retreat' && g.order !== 'flee' && g.order !== 'path' && !g.victory && !g.interiorHold && !g.arriveNoncombat;
}

// 半秒ごと：本人のまわりの立つ兵・歩き去る敵を見つけて相手を持たせる
export function huTick(army) {
  if (!HU || army._huAt > army.time) return;
  army._huAt = army.time + 0.5;
  const P = army.playerUnit;
  if (!P || !P.alive || army.duel || army.aftermath) return;
  // P20「8人ぐらいで固まって動く」（友達の旗本は K1287 が一人にした）：本人の組（isPlayerSquad）の持ち場の間を 1.6→2.3m に広げ、付いて歩く時に一塊に見えないように
  if (HU_K) for (const g of army.groups) if (g.isPlayerSquad && !g._huSp && g.spacing > 0 && g.spacing < 2.3) { g._huSp = g.spacing; g.spacing = 2.3; }
  const now = army.time, pOk = !P.noTarget && (!P.invuln || P.allyOk) && !P.perch && !P.climb;
  let pn = 0, rn = 0;
  const U = army.units;
  for (let i = 0; i < U.length; i++) { const G = UX(U[i])._huGo; if (G && G.e === P && U[i].alive) { if (G.ring) rn++; else pn++; } }
  // 持ち場でない兵は、元の寄せの枠（playerPullMax）が本人へ送る。網が足すのは、本人を狙う者が少ない時だけ
  const thin = (army.playerPullN || 0) < 3;
  for (let i = 0; i < U.length; i++) {
    const u = U[i];
    if (!u.alive || u.isPlayer || u.isStruct) continue;
    const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z;
    if (dx > 40 || dx < -40 || dz > 40 || dz < -40) { if (UX(u)._huI) UX(u)._huI = 0; continue; }
    const dP = hyp(dx, dz), foe = u.team !== P.team;
    // 立つ・歩き去るを数える
    const mx = u.pos.x - (UX(u)._huX ?? u.pos.x), mz = u.pos.z - (UX(u)._huZ ?? u.pos.z), mv = hyp(mx, mz);
    UX(u)._huX = u.pos.x; UX(u)._huZ = u.pos.z;
    const busy = u.atk || u.swing || u.bind || u.stagger > 0 || u.hit || ranged(u) && (u.reload > 0 || u.target);
    UX(u)._huI = mv < 0.3 && !busy ? (UX(u)._huI || 0) + 0.5 : 0;
    UX(u)._huA = foe && pOk && dP < 16 && dP > 3 && mv > 0.3 && !busy && !u.target && (mx * dx + mz * dz) / (mv * dP) > 0.6 ? (UX(u)._huA || 0) + 0.5 : 0;
    const G = UX(u)._huGo;
    if (G) {   // 輪で待つ者：枠が空けば本人へ
      if (G.ring && G.e === P && pn < HU_PMAX) { G.ring = false; pn++; rn--; u.aiT = 0; }
      continue;
    }
    if (UX(u)._huNo > now || !(UX(u)._huI >= 2 || UX(u)._huA >= 1.5)) continue;
    const g = u.group;
    if (!fitU(army, u) || !fitG(g)) { UX(u)._huNo = now + 2; continue; }
    // 伏せの組（ambush）：姿が見えたまま本人が八m の内へ来た者だけ飛び出す（遠い伏せは筋書きの合図を待つ）
    const amb = !!(g.ambush || g._ai?.ambushWait);
    if (amb && (!foe || !pOk || dP >= 8 || u._crouch || u.mesh && u.mesh.visible === false && !u.camHidden)) { UX(u)._huNo = now + 1; continue; }
    const staged = !!u.noTarget;
    // 01/02 kaito2 フル（?hu0102ne=0 で前・紙 docs/specs/hu0102ne_kirenu.md）：筋書きが「斬り合わない」（組の noEngage）と決めて控えさせた備は起こさない。
    //   起こすと狙えない印だけが外れ、不死（invuln）のまま本人を打つ＝斬り返せない相手に斬られる（田野の柵の組：本人が横に四十秒立つと傷 94〜345・描かず三本）
    if (staged && (!HU_C || !foe || !pOk || u.name || u.mustLive || u.type === 'busho' || u.mounted || HU_NE && g.noEngage)) { UX(u)._huNo = now + 2; continue; }
    const held = staged || amb || g.stay || g.guardOn || g.noEngage || g.order === 'hold' || g.march || g.marching || u.name || u.type === 'busho' || u.mounted;
    const R = amb ? 8 : staged ? R_STAGE : ranged(u) ? Math.min(40, (u.range || 40) * 0.9) : held ? R_HELD : R_FREE;
    let e = null, ed = Infinity;
    // 今の相手（睨み合いの相手）が間合いの内なら、その相手へ
    const t = !staged && u.target;
    if (t && t.alive && !t.isStruct && !t.fleeing && !t.noTarget && t.team !== u.team) { const d = hyp(t.pos.x - u.pos.x, t.pos.z - u.pos.z); if (d < R && Math.abs(t.pos.y - u.pos.y) < 2.5) { e = t; ed = d; } }
    if (!e && !staged) {
      e = army.nearestEnemy(u, R, (o) => !o.isPlayer && !o.isStruct && !o.fleeing && !o.civ && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 2 && (o._tgtN || 0) < 4 && !army.wallBetween(u.pos, u.team, o.pos));
      if (e) ed = hyp(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    }
    // 敵方：本人が間合いの内で、ほかの相手より近い（三m のひいき）なら本人へ
    let ring = false;
    if (foe && pOk && dP < R && dP - 3 < ed && Math.abs(P.pos.y - u.pos.y) < 2.5 && !army.wallBetween(u.pos, u.team, P.pos)) {
      if (ranged(u)) { e = P; ed = dP; }
      else if ((held || thin) && pn < HU_PMAX) { e = P; ed = dP; pn++; }
      else if (held && rn < HU_RMAX) { e = P; ed = dP; ring = true; rn++; }
    }
    if (!e) { UX(u)._huNo = now + 1.5; continue; }
    if (staged) { UX(u)._huSt = [u.noTarget, u.aimOk]; u.noTarget = false; if (u.invuln) u.aimOk = true; }
    UX(u)._huGo = { e, t: now + 6, ring, st: staged };
    UX(u)._huI = 0; UX(u)._huA = 0; u.aiT = 0;
  }
}

function drop(army, u, cool) {
  const G = UX(u)._huGo;
  if (G && G.st && UX(u)._huSt) { if (u.noTarget === false && u.alive) { u.noTarget = UX(u)._huSt[0]; u.aimOk = UX(u)._huSt[1]; u.target = null; u.atk = null; } UX(u)._huSt = null; }
  UX(u)._huGo = null; UX(u)._huNo = army.time + cool; UX(u)._hu = 0;
  return false;
}

// 兵の考え（army_think の thinkBody）の頭で：網に掛かった兵は相手へ寄せる。true なら元の考えを飛ばす
export function huThink(army, u) {
  const G = UX(u)._huGo;
  if (!G) return false;
  if (!HU) return drop(army, u, 0);
  const e = G.e, g = u.group, now = army.time;
  if (!e.alive || e.gone || e.fleeing || e.noTarget || e.team === u.team || e.perch || e.climb) return drop(army, u, 0.5);
  if (G.st && u.noTarget) { UX(u)._huSt = null; return drop(army, u, 8); }   // 筋書きが控えの印を付け直した：筋書きに従う
  if (u.fleeing || army.duel || army.aftermath || !fitU(army, u) || !fitG(g)) return drop(army, u, 3);
  if (e.isPlayer && e.invuln && !e.allyOk) return drop(army, u, 3);
  const d = hyp(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
  if (d < 12) G.t = now + 4;
  if (now > G.t || d > 32 || Math.abs(e.pos.y - u.pos.y) > 4 || army.wallBetween(u.pos, u.team, e.pos)) return drop(army, u, 3);
  u.watch = null; UX(u)._hu = 1;
  if (ranged(u)) {
    if (d < (u.range || 40) * 0.95) { u.target = e; u.moveTo = null; }
    else { u.target = null; u.moveTo = localPoint(army, u, u.moralePoint, e.pos.x, e.pos.z); }
  } else if (G.ring) {
    // 輪：本人から六m 半の、自分の側の所まで詰めて構える（兵ごとに少し振る）
    const a = Math.atan2(u.pos.x - e.pos.x, u.pos.z - e.pos.z) + ((u.id * 0.618) % 1 - 0.5) * 0.5, r = 7.5;
    u.target = null; u.atk = null;
    u.moveTo = localPoint(army, u, u.moralePoint, e.pos.x + Math.sin(a) * r, e.pos.z + Math.cos(a) * r); u.watch = e;
  } else if (d < (u.mounted ? 9 : 6)) { u.target = e; u.moveTo = null; if (e.isPlayer) u.pullUntil = now + 1; }   // 本人へ寄せた者は元の寄せの枠にも数える（合わせた数が増えすぎない）
  else { u.target = null; u.atk = null; u.moveTo = localPoint(army, u, u.moralePoint, e.pos.x, e.pos.z); }
  return true;
}
