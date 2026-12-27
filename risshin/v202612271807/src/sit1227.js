// 12/27 kaito「兵の椅子の座り方の骨も買ったらいいんじゃない」（K413 の床几の座り）：床几（props.js の shogi）に腰掛ける人を、
//   前の「右の膝を地に着ける膝つき」（床几の座面 0.5m の横で膝をついていた）から、CMU の録った「腰掛けて待つ」（src/bin/mocap_sit.bin・tools/mocap.mjs --sit）にする。
//   座面の高さへ腰を置き、足首は地面へ二つの骨の IK、膝はやや外へ開く。待つ間の小さな揺れは録った動きのまま。?sit1227=1 の時だけ（既定は前のまま）。
//   床几の置き場は shogi() が world.shogiSeats へ入れる（皆が通る一か所）。座の印（u.jinchu・立っていない・正座でも胡坐でもない）があって、0.8m 内に床几がある人だけ
import { WORLD } from './humans_context.js';

export const SIT1227 = typeof location !== 'undefined' && /[?&]sit1227=1(&|$)/.test(location.search);

// その人の下の床几（無ければ null）。動かない間は前の答えを使う
export function stoolOf(h, u) {
  const L = WORLD && WORLD.shogiSeats;
  if (!L || !L.length) return null;
  if (h.stoolK === L.length && Math.abs(u.pos.x - h.stoolX) < 0.05 && Math.abs(u.pos.z - h.stoolZ) < 0.05) return h.stool;
  h.stoolK = L.length; h.stoolX = u.pos.x; h.stoolZ = u.pos.z;
  let best = null, bd = 0.64;
  for (const s of L) { const dx = s.x - u.pos.x, dz = s.z - u.pos.z, d = dx * dx + dz * dz; if (d < bd) { bd = d; best = s; } }
  return (h.stool = best);
}
// 床几に腰掛ける重み（0〜1）
export function stoolWeight(h, u) {
  if (!SIT1227) return 0;
  const j = u.jinchu;
  if (!j || j.standing || j.seiza || j.agura || !u.alive || u.mounted) return 0;
  const s = u.idl ? u.idl.sit : 0;
  if (!(s > 0.02)) return 0;
  return stoolOf(h, u) ? Math.min(1, s) : 0;
}
