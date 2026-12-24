// K745（kaito 12/05「鉄砲隊がいないのに鉄砲の音と煙だけ出て味方が死ぬ。実際の兵がいるかに関わらず自動で死ぬのはダメ」）：
//   筋書きの斉射・矢・大筒で兵を倒す所は、撃つ本物の兵（生きて逃げていない鉄砲・弓・大筒の兵）が近くにいる時だけ倒す共通の決まり。
//   いなければ音・煙も鳴らさない（呼ぶ側で shooterNear が偽なら飛ばす）。?kteppo0=0 で前の作り（設楽原の teppo_wall.js と同じ切り替え）
export const K745 = !(typeof location !== 'undefined' && /[?&]kteppo0=0/.test(location.search || ''));
const KINDS = new Set(['gun', 'bow', 'cannon']);
// team の撃つ兵が (x,z) から r m 内に何人いるか（max まで数えて止める）。K745 が切れていれば大きな数を返す（前の作り）
export function shootersNear(rt, x, z, team, r = 60, max = 99) {
  if (!K745) return 99;
  let n = 0;
  const A = rt?.army; if (!A) return 0;
  const ok = (u) => u && u.alive && !u.gone && !u.fleeing && !u.isStruct && u.team === team && (KINDS.has(u.type) || u.look?.weapon === 'gun' || u.look?.weapon === 'bow');
  if (A.forNear) A.forNear(x, z, r, (u) => { if (n < max && ok(u)) n++; });
  else for (const u of A.units) { if (n >= max) break; if (ok(u) && Math.hypot(u.pos.x - x, u.pos.z - z) < r) n++; }
  return n;
}
export const shooterNear = (rt, x, z, team, r = 60) => shootersNear(rt, x, z, team, r, 1) > 0;
