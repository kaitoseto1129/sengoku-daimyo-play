// 12/24 F81（1.11 平たい顔）：?f81kao の旗。URL の ?f81kao=1 か、同じコマの前後を撮る道具だけが立てる口 globalThis.__apx.f81kao（戦を開く前に立てる）。
//   既定は切。乱数は引かない（乱数の順は変わらない）。形と材質は一度作ると覚えるので、口は最初の戦を開く前に立てる。
//   旗切の手間は前と同じ（f81On は覚えた真偽を返すだけ）。__apx は材質・形を作る所（f81Tick）と一コマに一度（crowd_vat.js vatDraw）だけ読む
export const F81URL = typeof location !== 'undefined' && /[?&]f81kao=1(&|$)/.test(location.search);
let APX = false;
export function f81Tick() { APX = !F81URL && !!(globalThis.__apx && globalThis.__apx.f81kao); return F81URL || APX; }
f81Tick();
export const f81On = () => F81URL || APX;
