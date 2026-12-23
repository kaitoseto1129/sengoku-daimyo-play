// 12/23 F84（K564 続けて遊ぶと前の戦が残る・?f84leak=1 の時だけ・既定は切）：F44・F51・F72・F18 の旗を全部入れても、iPhone の見なしの五戦続け（d11 設楽原・小谷）で
//   題へ戻した後に前の戦（Battle）が丸ごと残った道を、戦の片付け（battle.js dispose）で断つ口。放す物は次のコマで必ず作り直される控えだけ（絵・遊びは変わらない）
//   道の名指し：prototype/tools/_f84_chain.mjs（TRIM・SNAP）＋ _f84_eph_path.mjs（WeakMap の表が生きているかも見る）。記録 docs/status/f84_k564/
export const F84LEAK = typeof location !== 'undefined' && /[?&]f84leak=1(&|$)/.test(location.search);
const HANDS = [];
export function onF84Exit(fn) { HANDS.push(fn); }
export function runF84Exit() { for (const fn of HANDS) { try { fn(); } catch (e) { /* 一つ落ちても残りを放す */ } } }
