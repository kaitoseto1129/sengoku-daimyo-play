// 12/27 クラウド F73（?f73hud=1・既定は切）：戦の「敵の印を出してよいか」（def.enemySignVisible・カメラから胴が見えるかの見通し）を、
//   敵の三角（hud_cards.js enemyTriangleSigns）と場の印（field_signs.js）が同じ hud.update の中で同じ敵ごとに二度ずつ計っていた
//   （三方ヶ原 iPhone 874 CPU 4 倍遅く：30 秒で 130ms・b_mikatagahara.js mikataEnemySignVisible → battle_sight sightPoint）。
//   同じコマ（戦の時刻と描きのコマの番が同じ）の同じ兵の答えは一度だけ計って使い回す（同じ入力＝同じ答え＝画面は同じ）
export const F73HUD = typeof location !== 'undefined' && /[?&]f73hud=1(&|$)/.test(location.search);
let stampT = NaN, stampF = -1, stampRt = null, memo = new WeakMap();
export function f73SignVis(rt, u) {
  const f = rt.def && rt.def.enemySignVisible; if (!f) return undefined;
  const fn = globalThis.__frameNo | 0;
  if (rt !== stampRt || rt.t !== stampT || fn !== stampF) { stampRt = rt; stampT = rt.t; stampF = fn; memo = new WeakMap(); }
  if (memo.has(u)) return memo.get(u);
  const v = f(rt, u); memo.set(u, v); return v;
}
