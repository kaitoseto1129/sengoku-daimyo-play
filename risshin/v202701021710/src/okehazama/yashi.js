// ======================================================================
// 桶狭間 任務「矢の坂で倒れた弥七を救え」（1/02 競4-2・docs/specs/k0102_oke_yashi.md。?k0102oy=0 で前の「弓組を討て」）
//  ・幕の下の坂で、先に駆け上がった組の仲間の弥七が脚に矢を受けて膝をつく。本人が矢をくぐって寄り、四秒かばうと立って組へ戻る
//  ・兵は足さない・消さない。弥七が死んでいれば、同じ組の足軽の一人が代わる。弓組は前と同じく組と馬廻が攻める
//  ・本人が行くまで段は済まない（時切れで済みにしない）
// ======================================================================
import { SH } from './side.js';

export const OY = !globalThis.process?.versions?.node && !/[?&]k0102oy=0(&|$)/.test(globalThis.location?.search || '');
const NEAR = 4.5, HOLD = 4;
const ready = (u) => !!u && u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function start(rt) {
  if (!OY || SH.flip || rt.G?.lord) return;
  const Y = rt.flags.o15.oy = { u: null, t0: rt.t, chkT: 0, ph: 0, held: 0, sayT: 0 };
  const u = rt.flags.yashichi, S = rt.flags.o15.C.fieldPoint(10, -96);
  if (!ready(u) || u.isPlayer) return;
  // 弥七だけを一人の組へ移し、先に坂へ駆け上がらせる（組に付いたままだと本人から離れた柵の向こうに居る事が多く、傍に倒れる仲間がいない流しが 3 本中 2 本あった）
  const from = u.group, g = rt.army.addGroup({ team: u.team, faction: from?.faction || 'oda', name: '弥七', order: 'hold', anchor: { x: u.pos.x, z: u.pos.z }, formation: 'column', width: 1, morale: 100, aggro: 0, noRout: true });
  if (from) { from.units.splice(from.units.indexOf(u), 1); for (let i = 0; i < from.units.length; i++) from.units[i].slot = i; if (from.leader === u) from.leader = from.units.find(ready) || null; }
  g.historicalOrders = true; u.group = g; u.slot = 0; g.units.push(u); g.leader = u; g.initial = 1;
  u.target = null; u.moveTo = null; u.aiT = 0; u.noTarget = true; u.invuln = true;
  g.speed = 4.4; g.order = 'move'; g.dest = { x: S.x, z: S.z };
  Y.run = u;
}
// 倒れる人：本人の傍に居る弥七。居なければ傍の組の足軽（弥七が坂と逆の柵の向こう 50m で倒れ、本人が寄れず七分止まった事がある）
function choose(rt, r, S) {
  const F = rt.flags, P = rt.player.u.pos;
  const ok = (u) => { if (!ready(u) || u.isPlayer || u.mounted || u.type !== 'ashigaru' || u.name && u !== F.yashichi) return false; const d = dist(u.pos, P); return d > 5 && d < r && dist(u.pos, S) < 28; };   // 坂の上で（印から 28m 内）
  if (ok(F.yashichi)) return F.yashichi;
  let b = null, bd = r;
  for (const g of rt.army.groups) { if (g.team !== rt.player.u.team || g.civ || g.people || g.hidden || g.routed) continue;
    for (const u of g.units) if (ok(u)) { const d = dist(u.pos, P) + (g === rt.hostGroup ? -10 : 0); if (d < bd) { bd = d; b = u; } } }
  return b;
}
export const on = (rt) => !!rt.flags.o15?.oy;
export const saved = (rt) => rt.flags.o15.oy.ph === 2;
export const target = (rt) => { const Y = rt.flags.o15?.oy; return Y?.ph === 1 ? Y.u : null; };

// 弥七は坂まで倒れない（組は坂までに十人から0人まで減る事が多く、四本とも坂に着く前に弥七が死んでいたのに、声だけが後から流れていた）
export function keep(rt) { const u = rt.flags.yashichi; if (OY && !SH.flip && u?.alive) u.invuln = true; }
function free(rt, u) { u.noTarget = false; u.invuln = u === rt.flags.yashichi; u._crouch = false; u.pinT = 0; if (rt.flags.o15.oy.run === u) { const g = u.group; g.order = 'follow'; g.aggro = 10; } }

export function tick(rt, dt) {
  const Y = rt.flags.o15.oy, P = rt.player.u;
  if (Y.ph === 2) return;
  let u = Y.u;
  if (Y.ph === 0) {
    // 弥七が先に坂へ駆け上がり、着いた所で矢を受ける。本人は印を追って助けに行く
    if (rt.t < Y.chkT) return;
    Y.chkT = rt.t + 0.5;
    const S = rt.flags.o15.C.fieldPoint(10, -96);   // 任務の印の所（幕の下の坂）
    const w = rt.t - Y.t0, run = Y.run;
    if (run?.alive) {   // 坂へ着いた時か、着けないまま四十秒たち本人の傍に居る時に矢を受ける
      if (dist(run.pos, S) < 12 && w > 3 || w > 40 && dist(run.pos, P.pos) < 25 || w > 90) u = Y.u = run;
      else { const g = run.group; if (g.order !== 'move') { g.order = 'move'; g.dest = { x: S.x, z: S.z }; } return; }
    } else {
      if (dist(S, P.pos) > 28) return;
      u = Y.u = choose(rt, 40, S);
      if (!u) { if (w > 60) rt.flags.o15.oy = null; return; }   // 弥七も仲間もいない時は前の任務（弓組を討つ）のまま
    }
    Y.ph = 1; u.noTarget = true; u.invuln = true;
    rt.marker('oke-yashi', () => u.pos, '弥七', { person: true });
    rt.say('弥七', 'ぐっ……脚に矢が！　動けぬ！', 3);
    rt.after(3, () => { if (Y.ph === 1) rt.say('組頭 源八', '弥七が坂で倒れた！　矢をくぐって駆け寄れ！', 3.4); });
    Y.sayT = rt.t + 26;
  }
  // 膝をついて待つ（相手を持つと立って歩き出すので毎コマ外す）
  u._crouch = true; u.target = null; u.atk = null; u.swing = null; u.pinT = rt.army.time + 0.5;
  if (P.alive && dist(u.pos, P.pos) < NEAR && Math.abs(u.pos.y - P.pos.y) < 3) {
    if (!Y.held) rt.say('弥七', `${rt.G?.name || '弥五郎'}……来てくれたか！`, 2.4);
    Y.held += dt;
  }
  if (Y.held >= HOLD) {
    Y.ph = 2; Y.okT = rt.t; free(rt, u); rt.unmark('oke-yashi');
    rt.say('弥七', '矢は抜けた。歩ける！　この恩は忘れぬぞ！', 3);
    rt.award((tr) => tr.side.push('矢の坂で弥七を救った'), '矢の坂で弥七を救った');
  } else if (rt.t > Y.sayT && dist(u.pos, P.pos) > 8) { Y.sayT = rt.t + 30; rt.say('組頭 源八', '弥七を見捨てるな！　坂へ走れ！', 3); }
}
