// 12/30（K1756-96「騎馬の組み合いで人が馬の首に埋まる」・紙 docs/specs/kyou5_tennoji_iwamura_1230.md「馬の首」）
//   根＝人の側の押し（army_move.js steerVisit）は、押し合いを通らない軽い兵には掛からず、間 0.8m の縦隊では隣の肩の押しと釣り合って負ける。
//   一か所＝全員が動き終えた後（units.js update の終わりの rebuildGrid の直後）。画面に映る本人 45m 内の騎馬だけ、首の下に居る徒歩を横へ歩く速さで外へ出す。
//   馬・兵の数・相手・下知・持ち場は触らない。画面の外は何もしない。?k5kubi=0 で前
export const K5KUBI = typeof location === 'undefined' || !/[?&]k5kubi=0(&|$)/.test(location.search);
const FRONT = 1.7, BACK = 0.2, HALF = 0.5, SPEED = 2.8;
const np = { x: 0, z: 0 };
let A = null, O = null, F = 0, C = 0, MAX = 0;
function visit(u) {
  // 敵の馬と斬り合う兵・打っている兵は動かさない（動かすと打ち合いが切れ、設楽原の達成が 808→937 秒と延びた）
  if (u.team !== O.team || u.atk || u.swing) return;
  if (u === O || !u.alive || u.mounted || u.isPlayer || u.downed || u.dying || u.gone || u.perch || u.climb || u.bind || u.tower) return;
  const dx = u.pos.x - O.pos.x, dz = u.pos.z - O.pos.z, al = dx * F + dz * C;
  if (al < BACK || al > FRONT) return;
  const sd = dx * C - dz * F, w = Math.abs(sd);
  if (w >= HALF || Math.abs(u.pos.y - O.pos.y) > 1.5) return;
  const s = w > 0.04 ? Math.sign(sd) : u.id % 2 ? 1 : -1, k = Math.min(MAX, HALF - w) * s;
  np.x = u.pos.x + C * k; np.z = u.pos.z - F * k;
  if (!A.world.walkable(np.x, np.z) || A.solids?.length && A.solidBlocked(u, np.x, np.z) || A.structs?.length && A.structNear(u, np.x, np.z) || A.wallBetween(u.pos, -1, np)) return;
  u.pos.x = np.x; u.pos.z = np.z;
}
export function clearNeck(army, dt) {
  const L = army.mountedList; A = army; MAX = SPEED * dt;
  for (let i = 0; i < L.length; i++) {
    const o = L[i];
    if (!o.alive || !o.mounted || o.offscreen || (o.focusD ?? 1e9) > 45) continue;
    O = o; F = Math.sin(o.heading); C = Math.cos(o.heading);
    army.forNearIn(o.pos.x + F * 0.95, o.pos.z + C * 0.95, 0.95, 0.2, visit);
  }
  A = O = null;
}
