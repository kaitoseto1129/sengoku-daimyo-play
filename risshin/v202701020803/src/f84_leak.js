// 12/23 F84（K564 続けて遊ぶと前の戦が残る・?f84leak=1 の時だけ・既定は切）：F44・F51・F72・F18 の旗を全部入れても、iPhone の見なしの五戦続け（d11 設楽原・小谷）で
//   題へ戻した後に前の戦（Battle）が丸ごと残った道を、戦の片付け（battle.js dispose）で断つ口。放す物は次のコマで必ず作り直される控えだけ（絵・遊びは変わらない）
//   道の名指し：prototype/tools/_f84_chain.mjs（TRIM・SNAP）＋ _f84_eph_path.mjs（WeakMap の表が生きているかも見る）。記録 docs/status/f84_k564/
import { K0101TE } from './f63_leak.js';
export const F84LEAK = typeof location !== 'undefined' && !/[?&]f84leak=0(&|$)/.test(location.search);
const HANDS = [];
export function onF84Exit(fn) { HANDS.push(fn); }
export function runF84Exit() { for (const fn of HANDS) { try { fn(); } catch (e) { /* 一つ落ちても残りを放す */ } } }
// 12/25 F84（K564 文脈を失う落ち口・?f84ctx=1 の時だけ・既定は切）：戦の途中で描く力（WebGL）を失い、頁を読み直して段の記録から続けると、
//   進軍の序（march_prologue.js）が初めからもう一度始まり、序の間は戦の時と兵が止まる（設楽原：記録 t=5 から序の上限 101 秒まで戦が動かない）。
//   記録の時が 0 より先なら（序を終えた後に書いた記録）、記録を当てる前に序を飛ばす。記録 docs/status/f84_k564/ctx.md
// 12/26 F84 ?f84kokoroe=1：開戦の時に、まだ開いている出陣の心得・名の札（.k51.kk）を畳む（札を閉じずに下から出陣された時に、心得が戦と結果の札に重なって残らないように）
export const F84KOKOROE = typeof location !== 'undefined' && /[?&]f84kokoroe=1(&|$)/.test(location.search);
// 12/26 F84 ?f84free=1（?f10tfheld=1 と組でだけ効く）：?f10tfheld が GL に残した絵のうち、抜けた戦で一度も使わなかった物（旗の布＝userData.mon は除く）を、戦を抜ける時に本当に放す
export const F84FREE = typeof location !== 'undefined' && /[?&]f84free=1(&|$)/.test(location.search);
// 12/26 F84 ?f84naka2=1：naka.js の屋内の作り（buildInside0K・8,250 行の generator）を、構文木で大きな塊を閉じ包みの関数へ分けた写し（buildInside0K_f84・道具 f84_naka_split.mjs が作る）で組む。作る物・順・乱数は同じ
export const F84NAKA2 = typeof location !== 'undefined' && /[?&]f84naka2=1(&|$)/.test(location.search);
// 12/27 F84 ?f84dom=1：gl_mem.js（GL の持ち物の数え）が、文脈を捨てた（forceContextLoss）後も WebGLTexture・Buffer・Renderbuffer を Map で強く持ち続け、絵→文脈→canvas→会話の札まるごとが戦ごとに一つずつ残っていた。文脈を失った時にその文脈の物を数えから外す（描き方は変えない）
export const F84DOM = typeof location !== 'undefined' && /[?&]f84dom=1(&|$)/.test(location.search);
// 01/01 雲JP37（?k0101te=0 で前）：F84DOM の中身のうち「戦を出る時に部品の変数を外すだけ」の手（任務の帯 #k1491 の _C・戦の定義に掛けた rt・切れた部位の残り・K1606 の覚え・
//   描き方の材料 ARMED・ピン PIN・真田丸の k11s6F・選び直しの相手・軍勢の控え offL）は、?f84dom=1 を付けた端末でしか動かず、皆の端末では題へ出ても前の戦が丸ごと残っていた
//   （14 戦続けて 9 戦・小谷で 194MB）。この出口の手だけを既定に入れる。GL の数え（gl_mem.js）と支度の絵（preview.js）の F84DOM は触らない＝?f84dom=1 のまま。紙 docs/specs/k0101_te_hanashi.md
export const F84EXIT = F84DOM || K0101TE;
export const F84CTX = typeof location !== 'undefined' && /[?&]f84ctx=1(&|$)/.test(location.search);
