// 12/24 F81（1.11 平たい顔）：?f81kao の旗。URL の ?f81kao=1 か、同じコマの前後を撮る道具だけが立てる口 globalThis.__apx.f81kao（戦を開く前に立てる）。
//   既定は切。読むのは材質・形を作る時だけ（乱数は引かない＝乱数の順は変わらない）。形と材質は一度作ると覚えるので、口は最初の戦を開く前に立てる
export const F81URL = typeof location !== 'undefined' && /[?&]f81kao=1(&|$)/.test(location.search);
export const f81On = () => F81URL || !!(globalThis.__apx && globalThis.__apx.f81kao);
