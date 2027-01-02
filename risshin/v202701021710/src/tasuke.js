// ======================================================================
// 救う段の共通の部品（1/02 競4-2・docs/specs/k0102_yao_ihara.md）
//  深手で膝をついた名のある味方に本人が寄り、寄る敵を払いながら数秒かばうと立つ。描く物・人は足さない（今いる人と、今ある膝をつく姿）
//  const S = tasukeStart(rt, { u, key, label, near, hold, clear, down, come, up });   段の始めに一度
//  tasukeTick(rt, S, dt) → 救えたら true（以後ずっと true）。tasukeEnd(rt, S) は段が先に終わった時の片付け
//  run＝敵の隊（渡すと、その人は一人で隊の中へ突き進み、14m 内に敵が三人寄った所で膝をつく。敵はその人も狙う＝本当に囲む・本人は討たれない）
//  solo＝その場で膝をつくが、元の組から一人だけ抜ける（後で連れて歩く時・tsurekaeri.js）
//  down＝倒れた時の声・come＝本人が着いた時の声・up＝立った時の声（それぞれ [誰, 字, 秒]）・ready(rt) が真になるまで倒れない
// ======================================================================
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const foe = (u) => u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.woundOut && !u.isStruct;

export function tasukeStart(rt, o) {
  const u = o.u;
  if (!u?.alive || u.gone || u.isPlayer) return null;
  if (o.run || o.solo) {   // 元の組から一人だけ抜けて走る
    const from = u.group, g = rt.army.addGroup({ team: u.team, faction: from?.faction, name: u.name, order: o.run ? 'move' : 'hold', anchor: { x: u.pos.x, z: u.pos.z }, formation: 'column', width: 1, morale: 100, aggro: 0, noRout: true });
    if (from) { from.units.splice(from.units.indexOf(u), 1); for (let i = 0; i < from.units.length; i++) from.units[i].slot = i; if (from.leader === u) from.leader = from.units.find((q) => q.alive) || null; }
    g.historicalOrders = true; u.group = g; u.slot = 0; g.units.push(u); g.leader = u; g.initial = 1; g.speed = 5.4; u.invuln = true;
  }
  return { ...o, near: o.near || 4.6, hold: o.hold || 5, clear: o.clear || 3.2, ph: 0, t0: rt.t, held: 0, chkT: 0, free: true, inv0: !!u.invuln, nt0: !!u.noTarget };
}
export function tasukeTick(rt, S, dt) {
  if (!S || S.ph === 2) return true;
  const u = S.u, P = rt.player.u;
  if (!u.alive || u.gone) { tasukeEnd(rt, S); return true; }   // 居なくなった人を待って段を止めない
  if (S.ph === 0) {
    if (S.run) {
      if (rt.t < S.chkT) return false; S.chkT = rt.t + 0.25;
      let n = 0, to = null, bd = 1e9;
      for (const v of S.run.units) if (foe(v)) { const d = dist(v.pos, u.pos); if (d < 14) n++; if (d < bd) { bd = d; to = v; } }
      if (n < 3 && to && rt.t - S.t0 < 45) { const g = u.group; g.order = 'move'; (g.dest = g.dest || {}).x = to.pos.x; g.dest.z = to.pos.z; u.target = null; return false; }
      u.group.order = 'hold'; u.group.anchor.x = u.pos.x; u.group.anchor.z = u.pos.z;
    } else if (S.ready && !S.ready(rt, rt.t - S.t0)) return false;
    S.ph = 1; S.downT = rt.t; u.noTarget = !S.run && !S.solo; u.invuln = true;
    rt.marker(S.key, () => u.pos, S.label, { person: true });
    if (S.down) rt.say(...S.down);
  }
  if (S.run && !u.noTarget && rt.t - S.downT > 15) u.noTarget = true;   // 囲みが際限なく増えないよう、十五秒で新しく狙わせない
  u._crouch = true; u.target = null; u.atk = null; u.swing = null; u.pinT = rt.army.time + 0.5;   // 相手を持つと立って歩き出すので毎コマ外す
  if (rt.t >= S.chkT) {   // 四分の一秒ごと：傍に寄る敵
    S.chkT = rt.t + 0.25; S.free = true;
    for (const g of rt.army.groups) { if (g.team === P.team || !g.count || g.routed || g.hidden) continue;
      for (let i = 0; i < g.units.length; i++) { const v = g.units[i]; if (foe(v) && dist(v.pos, u.pos) < S.clear) { S.free = false; break; } }
      if (!S.free) break; }
  }
  // 一分たっても立てない時（傍が兵で塞がる）は、届く範囲を九m に緩める
  if (P.alive && S.free && dist(u.pos, P.pos) < (rt.t - S.downT > 60 ? 9 : S.near) && Math.abs(u.pos.y - P.pos.y) < 3) {
    if (!S.held && S.come) rt.say(...S.come);
    S.held += dt;
  }
  if (S.held < S.hold) return false;
  if (S.up) rt.say(...S.up);
  tasukeEnd(rt, S);
  return true;
}
export function tasukeEnd(rt, S) {
  if (!S || S.ph === 2) return;
  const u = S.u;
  if (S.ph === 1) { rt.unmark(S.key); u._crouch = false; u.pinT = 0; u.noTarget = S.nt0; u.invuln = S.inv0; u.aiT = 0; }
  if (S.run) { const g = u.group; g.order = 'attack'; g.aggro = 12; g.seekRange = 30; u.invuln = S.inv0; }   // 立った後は傍の敵へ掛かる
  S.ph = 2;
}
// 今、膝をついて待っている人（印・試しの遊び手の行き先）
export const tasukeAt = (S) => (S?.ph === 1 ? S.u : null);
