// 12/19 F44（K564 戦をまたいで溜まる記憶・?f44leak=1 の時だけ・既定は切）：戦を出た後も前の戦を掴み続ける、模様の中の控えを戦の片付け（battle.js dispose）で放す口。
//   F56（?f56leak）・F57（?f57leak）・F63（?f63leak）の放す手と重ならない物だけを足す（同じ頁の五戦続けの写しで、根から辿って名指した道・prototype/tools/_f44_chainleak.mjs ＋ _f44_snappath.py）。
//   放す物は次のコマで必ず作り直される控えだけ（絵・遊びは変わらない）
export const F44LEAK = typeof location !== 'undefined' && !/[?&]f(44|18)leak=0(&|$)/.test(location.search);   // 12/19 F18：?f18leak=1 でも入る
const HANDS = [];
export function onF44Exit(fn) { HANDS.push(fn); }
export function runF44Exit() { for (const fn of HANDS) { try { fn(); } catch (e) { /* 一つ落ちても残りを放す */ } } }
