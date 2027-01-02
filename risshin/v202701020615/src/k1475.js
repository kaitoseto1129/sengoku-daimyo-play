// K1475（kaito 12/25「矢印が二個あるから一つにまとめて」「矢印一つにして、下に行き先が見える矢印だけにして」）：
//   行き先を示す矢印は、地面の金の丸の矢印（k1268_arrow.js）だけ。足元の細い白い矢印・印の下の▼・画面の端の矢印は全戦で描かない。
//   K1680 で皆の既定（index.html の DEF）・?k1475=0 で前のまま
export const K1475 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1475') : /[?&]k1475=0/.test(location.search));
// K1475 歩き方・走り方（本人だけ）：ふだんの歩き（秒 3.4m）は速いのに、歩きと走りの形を半分ずつ混ぜ、腰と両膝を落としたまま足だけ速く回していた。
//   小走りの速さからは走りの形だけにし、脚は録った素の走りに寄せ、膝を伸ばす。拍子は地面の進みに合わせる（測りの道具＝tools/_k1475_gait.mjs）
// K1680（あいみ 12/27「矢印が三つある時ある」）：矢印の直し（K1475）は皆の既定に出した。歩き方の直しは同じ旗に乗っていたので別の旗に分け、?try=1 の裏に置いた。12/29 kaito2：二日半 旗の陰に残り、既定の走りの足の滑りが毎秒 4.52m のままだったので皆の既定（index.html の DEF）へ（測り 4.52m→-0.49m・枝 bold-hawking-2a0det。?k1475g=0 で前）
const K1475G = K1475 && !(globalThis.__k71off ? globalThis.__k71off('k1475g') : /[?&]k1475g=0/.test(location.search));
export const GAIT = { on: K1475G, run0: 2.3, runW: 0.8, legs: 3, vRun: 1.35, cap: 1.5, knee: 1.75, thigh: 1.02, ext: 0.27, unb: 0.3, dy: 0.075, lean: 0.1 };
