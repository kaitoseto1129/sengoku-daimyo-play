// K1226AR（12/26・docs/status/jpjoy/arukudake.md）：共通の知らせ（need_cue.js）に渡す敵の組。
//   段の組に戦える者が居ればその組。尽きた場では、戦場に残る敵の組を渡し、知らせは一番近い生きた敵を指す（そこへ行って振る・当てると済む）。
//   ただし戦でもう一人でも討った本人には渡さない：城の内の備（三十人）を指して味方から離れた所へ斬り込ませ、一宮⑥⑦で倒れた（act 524秒）。
//   その時は今まで通り持ち場の印へ歩けば済む（k1211_jibun.js の gone・saigo9 と同じ「一人でも討った本人は歩けば済む」）。
//   一人も討っていない本人が「印まで歩けば済む」（ncWalked）のは、戦場に敵が一人も居ない時だけになる。戦場の組の一覧は二秒に一度作り直して使い回す
const fit = (u) => u.alive && !u.gone && !u.fleeing && !u.dying && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && !u.invuln;
const able = (g) => !!g && !g.routed && !g.hidden && g.units.some(fit);
export function nokoriTeki(rt, gs) {
  if ((rt.stats?.kills || 0) > 0 || gs.some(able)) return gs;
  const c = rt._k1226f || (rt._k1226f = { at: -1, list: [] });
  if (rt.t >= c.at) {
    c.at = rt.t + 2; c.list.length = 0;
    const team = rt.player.u.team;
    for (const g of rt.army.groups || []) if (g.team !== team && !g.civ && !g.people && !g._lurk && !(g.ambush && !g._ai?.ambushDone) && able(g)) c.list.push(g);
  }
  return c.list;
}
