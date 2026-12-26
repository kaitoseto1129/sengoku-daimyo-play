// 12/19 クラウド F63（K564 戦ごとの記憶の増え・?f63leak=1 の時だけ・既定は切）：戦を出た後も前の戦を掴み続ける、場の外の控え（部品の中に閉じた入れ物）を戦の片付けで放す口。
//   部品は onBattleExit で「放す手」を足し、battle.js の dispose が runBattleExit を呼ぶ。放す物は次のコマで必ず作り直される控えだけ（絵は変わらない）
export const F63LEAK = typeof location !== 'undefined' && !/[?&]f(63|18)leak=0(&|$)/.test(location.search);   // 12/19 F18：?f18leak=1 でも入る
const HANDS = [];
export function onBattleExit(fn) { HANDS.push(fn); }
export function runBattleExit() { for (const fn of HANDS) { try { fn(); } catch (e) { /* 一つ落ちても残りを放す */ } } }
