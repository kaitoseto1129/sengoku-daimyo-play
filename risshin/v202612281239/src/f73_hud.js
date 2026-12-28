// 12/27 クラウド F73（?f73hud=1・既定は切）：戦の「敵の印を出してよいか」（def.enemySignVisible・カメラから胴が見えるかの見通し）を、
//   敵の三角（hud_cards.js enemyTriangleSigns）と場の印（field_signs.js）が同じ hud.update の中で同じ敵ごとに二度ずつ計っていた
//   （三方ヶ原 iPhone 874 CPU 4 倍遅く：30 秒で 130ms・b_mikatagahara.js mikataEnemySignVisible → battle_sight sightPoint）。
//   同じコマ（戦の時刻と描きのコマの番が同じ）の同じ兵の答えは一度だけ計って使い回す（同じ入力＝同じ答え＝画面は同じ）
// 12/27 夜 F73：布陣の図を閉じて撮る照らし（gaso_ab NOINTRO）で、設楽原の本人のあたりが 4,344 画素替わった（hash は同じ）。呼ぶ回数で替わる物が見通しの先にあるので、
//   ?f73hud から外し、?f73hudmemo=1 の時だけにした（?f73hud は 12/25 の▼の囲みの測りだけ＝設楽原で差 0）
export const F73HUD = typeof location !== 'undefined' && /[?&]f73hudmemo=1(&|$)/.test(location.search);
let stampT = NaN, stampF = -1, stampRt = null, memo = new WeakMap();
export function f73SignVis(rt, u) {
  const f = rt.def && rt.def.enemySignVisible; if (!f) return undefined;
  if (!F73HUD) return f(rt, u);   // hud_cards.js は自分の ?f73hud（12/25）で呼ぶので、使い回しの旗が無ければ元のまま
  const fn = globalThis.__frameNo | 0;
  if (rt !== stampRt || rt.t !== stampT || fn !== stampF) { stampRt = rt; stampT = rt.t; stampF = fn; memo = new WeakMap(); }
  if (memo.has(u)) return memo.get(u);
  const v = f(rt, u); memo.set(u, v); return v;
}
