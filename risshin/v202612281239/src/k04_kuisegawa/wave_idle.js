// 12/28 クラウド 杭瀬川の持ち主（台帳 18212 の【未】★★「630秒 まわり35mの13人のうち10人が止まったまま｜取って返す新手[attack]8」）：
//   着いた逆寄せの波（k780_jikan）の兵は、本人へ寄せる枠（army_think の playerPullMax）が埋まると相手を持たず、寄せの所で立っていた（POSLOG：十三人 平均十六m・相手持ち三人・足0.6）。
//   12/27 の枝 claude/k04-kuise-1227-nw は共通の k780_jikan.js に書いたので重さの帳が代表八戦を測る「共通」になり、時切れで main に入らなかった。
//   同じ中身を杭瀬川の物としてここから回す（共通の部品は触らない）：着いた後、本人の二十五m 内で相手も手も無く止まった波の兵は、
//   半秒ごとに近い味方（十八m 内）を持つか本人へ寄せる（波から本人へは七人まで・名のある将・馬・弓鉄砲は外す・同時に打つ数 playerAtkMax は同じ）。?k1227nw=0 で前
const OFF = typeof location !== 'undefined' && /[?&]k1227nw=0\b/.test(location.search);
const okFoe = (o) => !o.isPlayer && !o.isStruct && !o.fleeing && !o.noTarget && !o.civ && (o._tgtN || 0) < 3;

export function waveIdleTick(rt, dt) {
  if (OFF) return;
  const S = rt._k780j, W = S?.wave;
  if (!W || S.done || W.arr == null || !W.g?.units || W.g.order === 'flee') return;
  if ((W.idT = (W.idT || 0) - dt) > 0) return;
  W.idT = 0.5;
  const pu = rt.player?.u, A = rt.army;
  if (!pu?.alive || pu.noTarget || !A) return;
  let onMe = 0;
  const us = W.g.units;
  for (let i = 0; i < us.length; i++) if (us[i].alive && us[i].target === pu) onMe++;
  for (let i = 0; i < us.length; i++) {
    const u = us[i];
    if (!u.alive || u.fleeing || u.target?.alive || u.atk || u.swing || u.name || u.mounted || u.type === 'bow' || u.type === 'gun') continue;
    const vx = u.vel?.x || 0, vz = u.vel?.z || 0;
    if (vx * vx + vz * vz > 0.09) continue;
    const dx = u.pos.x - pu.pos.x, dz = u.pos.z - pu.pos.z;
    if (dx * dx + dz * dz > 625) continue;
    const e = A.nearestEnemy?.(u, 18, okFoe);
    if (e) { u.target = e; u.aiT = 0; }
    else if (onMe < 7) { u.target = pu; u.pullUntil = (A.time || 0) + 2.5; u.moveTo = null; u.aiT = 0; onMe++; }
  }
}
