// ======================================================================
// 逆寄せの三波目「深手の味方を陣まで連れ帰れ」（1/02 客10・docs/specs/k0102_tsure.md・?k0102tr=1 の時だけ）
//  今いる味方の兵一人が新手の前で膝をつく → 本人が傍で二秒かばう → 立って味方の備へ歩く（本人が 9m 内に居る間だけ。離れると膝をつく）→ 備の居た所に着けば済み
//  兵は足さない・消さない。連れる兵は討たれない（本人の骨折りは、追って来る新手を払いながら離れない事）
// ======================================================================
import { tasukeStart, tasukeTick, tasukeEnd } from './tasuke.js';

const FROM = 10, TO = 55, WALK0 = 22, WALK1 = 90, LED = 9, HOME = 9;
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const live = (g) => !!g && !g.routed && !g.hidden && (g.count || 0) >= 5;

// 連れる兵と帰る備：本人から 10〜55m の名の無い徒の味方と、その兵から 22〜90m の五人以上の別の備（本人に近い兵を選ぶ）。無ければ null＝前の波のまま
export function trPick(rt) {
  const pu = rt.player.u, P = pu.pos, homes = [];
  for (const g of rt.army.groups || []) if (g.team === pu.team && !g.civ && !g.people && g.center && live(g)) { const c = g.center(); if (c) homes.push({ g, x: c.x, z: c.z }); }
  let best = null, bd = TO;
  for (const g of rt.army.groups || []) {
    if (g.team !== pu.team || g.civ || g.people || g.hidden || g.noAI || g.routed || g.isPlayerSquad) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.isPlayer || u.name || u.mounted || u.fleeing || u.downed || u.noTarget || u.isStandard || u.perch || (u.type !== 'ashigaru' && u.type !== 'samurai')) continue;
      const d = d2(u.pos, P); if (d < FROM || d >= bd || Math.abs(u.pos.y - P.y) > 2.5 || rt.army.wallBetween?.(P, -1, u.pos, false)) continue;   // 塀の向こう・段の上下の人は選ばない
      let h = null, hd = WALK1;
      for (const q of homes) { if (q.g === g) continue; const k = d2(q, u.pos); if (k >= WALK0 && k < hd && !rt.army.wallBetween?.(u.pos, -1, { x: q.x, y: u.pos.y, z: q.z }, false)) { hd = k; h = q; } }
      if (h) { best = { u, x: h.x, z: h.z }; bd = d; }
    }
  }
  return best;
}
export function trStart(rt, pick) {
  const S = tasukeStart(rt, { u: pick.u, key: 'k780tr', label: '深手の味方', hold: 2, clear: 2.6, solo: true,
    down: ['味方の兵', '足が……動かぬ。置いて行け！', 3], up: ['味方の兵', 'すまぬ。肩を借りるぞ', 2.6] });
  // 退き道の列の口（retreatOnly・army_think.js）で歩かせる：全力の寄せ（all_out.js）や索敵に下知を書き換えられない（前の move は一秒に何度も attack へ替えられ、逆へ歩いた）
  if (S) { const g = pick.u.group; g.noAI = g.noAIFirm = g.noEngage = g.retreatOnly = true; g.retreatReach = 0; }
  return S && { S, u: pick.u, ph: 0, walk: 0, t: 0, wait: 0, best: 1e9, stall: 0, led: false, done: false, dest: { x: pick.x, z: pick.z } };   // 帰る所は始めの備の位置に留める（備ごと前へ出ると、いつまでも着かない）
}
// 毎コマ。着いたら true
export function trTick(rt, T, dt) {
  if (T.done) return true;
  const u = T.u;
  if (!u.alive || u.gone) { trEnd(rt, T); return true; }
  if (T.ph === 0) { if (!tasukeTick(rt, T.S, dt)) { if ((T.wait += dt) < 50) return false; trEnd(rt, T); return true; } T.ph = 1; u.invuln = true; rt.marker('k780tr', () => u.pos, '深手の味方', { person: true }); }
  const led = rt.player.u.alive && d2(u.pos, rt.player.u.pos) < LED, g = u.group;
  u.target = null; u.atk = null; u.swing = null;
  if (led) T.walk += dt;
  if (led !== T.led || rt.t >= T.t) {
    T.led = led; T.t = rt.t + 0.5;
    u._crouch = !led;
    if (led) { g.order = 'path'; if (!T.path) { T.path = [[T.dest.x, T.dest.z]]; g.pathIdx = 0; } g.path = T.path; g.speed = 2.4; u.pinT = 0; }
    else { g.order = 'hold'; g.anchor.x = u.pos.x; g.anchor.z = u.pos.z; u.pinT = rt.army.time + 0.8; }
  }
  const left = d2(u.pos, T.dest);
  if (left < T.best - 1.5) { T.best = left; T.stall = 0; } else if (led) T.stall += dt;
  const stuck = T.stall > 10;   // 連れて十秒で一歩半も近づけない（水・段・人垣で塞がる）時は、そこまでで礼を言って済む
  if (left > HOME && !stuck) return false;
  T.ok = true; rt.say('味方の兵', stuck ? 'ここまででよい。あとは歩ける。恩に着る' : 'かたじけない。この恩は忘れぬ', 3);
  trEnd(rt, T);
  return true;
}
export function trEnd(rt, T) {
  if (T.done) return;
  T.done = true; tasukeEnd(rt, T.S); rt.unmark('k780tr');
  const u = T.u, g = u.group; u._crouch = false; u.pinT = 0; u.invuln = T.S.inv0; u.aiT = 0;
  if (g) { g.noAI = g.noAIFirm = g.noEngage = g.retreatOnly = false; g.retreatReach = null; g.path = null; g.order = 'hold'; g.anchor.x = u.pos.x; g.anchor.z = u.pos.z; g.aggro = 10; }
}
// 行き先の印：膝をついた兵 → 連れている間は帰る備
export const trPin = (T, P) => (T.ph === 1 && d2(T.u.pos, P) < LED ? T.dest : T.u.pos);
