// 12/27 kaito2（K1226m「著名な武将が右上の地図のどこにいるか印と名前で出す」全戦共通・docs/specs/k2_2_1227.md）：既定で入・?k1226m=0 で前。
//   右上の地図（hud_jk.js drawMap）が読む小さな口。何も読み込まない（輪にならない）。数えは prototype/tools/k1226m_shot.mjs
export const K1226M = !(typeof location !== 'undefined' && /[?&]k1226m=0(&|$)/.test(location.search));   // 12/29 K1794：既定で入・=0 で前
export const K1226M_STAT = { marks: 0, names: 0, rim: 0, draws: 0 };
// 近い順に六人まで選ぶ入れ物（使い回し。描いたら空に戻して兵を持ち続けない）
export const K1226M_U = [null, null, null, null, null, null], K1226M_D = new Float64Array(6), K1226M_R = new Float32Array(24);
// 名のある武将か（本人・討たれ・退き・伏せた組は除く）
export const k1226mIs = (u) => !!u.name && u.alive && !u.isPlayer && !u.gone && !u.dying && !u.woundOut && u.type !== 'dummy' && !(u.group && u.group.hidden) && (u.type === 'busho' || u.isLord || u.isTaisho);
// 近い順に入れる。返すのは今の数
export function k1226mPush(n, u, d2) {
  const U = K1226M_U, D = K1226M_D;
  let j = n; if (n === 6) { if (d2 >= D[5]) return n; j = 5; } else n++;
  while (j > 0 && D[j - 1] > d2) { D[j] = D[j - 1]; U[j] = U[j - 1]; j--; }
  D[j] = d2; U[j] = u; return n;
}
