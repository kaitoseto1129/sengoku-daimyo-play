// 12/28 あいみ「赤い矢印あるのに攻撃してもダメージなし、敵なのに逃げていく」（稲生⑤）
//   数：退く柴田勢・林勢（retireG＝noTarget）へ槍と刀で 144 回打って、減った命は 0。頭の上の赤い▼は 15m の内で出たまま（field_signs.js K1212MK）。
//   根：筋書きが「兵どうしの的から外す」ために付ける noTarget が、本人の刃まで外していた。戦ごとに 86 のファイルが付けるので、皆が通るここ一か所で直す。
//   直し：名の無いふつうの敵が本人の 18m の内に居る間は、本人だけが当てられる印（aimOk・設楽原の控えと同じ物）を付ける。兵どうしの的・筋書き・任務の数は変えない。
//         赤い▼は当たる敵だけ（field_signs.js）。退く列は本人が五m の内へ来たら向き直る（army_think.js retreatPlayerReach の既定）。
//   外す者：名のある者・討たれない者・降った者・町の人・使番・荷駄・一騎打ちの見守り・倒れた者・和睦の組（calm）。?k1228ataru=0 で前
export const ATARU = typeof location === 'undefined' || !/[?&]k1228ataru=0(&|$)/.test(location.search);
export const ATARU_REACH = 5;
const R2 = 18 * 18, OUT2 = 24 * 24;
let mine = new WeakSet();

function plain(u) {
  const g = u.group;
  return !u.name && !u.invuln && !u.mustLive && !u.onWound && !u.civ && !u.surrender && !u.yielded && !u.duelW && !u.duelOpponent && !u.isCourier && !u.isTaisho &&
    !u.downed && !u.dying && !u.woundOut && !u.rearWound && !u.climb && !u.perch && !u.isStruct &&
    u.type !== 'busho' && u.type !== 'porter' && u.type !== 'dummy' && !!g && !g.calm && !g.civ && !g.people && !g.hidden;
}
export function ataruTick(rt) {
  if (!ATARU) return;
  const A = rt.army, P = rt.player?.u;
  if (!A || !P || A._ataruAt > A.time) return;
  A._ataruAt = A.time + 0.2;
  const off = rt.over || rt.flags?.ending || A.aftermath || rt.def?.town;
  for (let i = 0, U = A.units; i < U.length; i++) {
    const u = U[i], had = u.aimOk && mine.has(u);
    if (!had && (!u.noTarget || u.aimOk || !u.alive || u.team === P.team)) continue;
    const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, ok = !off && u.alive && u.noTarget && dx * dx + dz * dz < (had ? OUT2 : R2) && plain(u);
    if (ok === !!had) continue;
    u.aimOk = ok;
    if (ok) mine.add(u); else mine.delete(u);
  }
}
