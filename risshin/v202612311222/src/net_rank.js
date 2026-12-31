// 待合の「強さを揃える」で主の身分を借りる（net_lobby.js が coop.rank に載せ、main.js が戦の間だけ掛ける）。
//   本人の記録は書き換えない：借りている間も、保存（JSON.stringify）には本人の身分が出る。途中でやめても、頁を閉じても残る。
import { RANKS } from './state.js';

export const borrowableRank = (r) => (Number.isInteger(r) && r >= 0 && r < RANKS.length ? r : null);
let lent = null;
// 本人の身分（借りていなければ G.rank のまま）
export const ownRank = (G) => (lent && lent.G === G ? lent.own : G?.rank);
export function lendRank(G, rank) {
  returnRank();
  if (!G || borrowableRank(rank) == null) return;
  const own = G.rank;
  Object.defineProperty(G, 'toJSON', { configurable: true, value() { return { ...this, rank: own }; } });
  G.rank = rank; lent = { G, own };
}
export function returnRank() {
  if (!lent) return;
  lent.G.rank = lent.own; delete lent.G.toJSON; lent = null;
}
