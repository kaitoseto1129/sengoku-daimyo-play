// 1.11 平たい顔（12/23 F78）：近い兵の顔の明るさの大半は units_model.js unitFill の補光（場の日・空と無関係の決まった向きの光）と、その照り返しの足し（下の 0.55）で、
//   日の向きの光は二割ほど＝形には鼻・目のくぼみ・頬の起伏があるのに（法線の色で見た・docs/status/f78_kao/）日の陰が出ず、前から照らした平たい面に見えた。
//   顔の肌の所だけ、形の向きと日の向き（場の一つ目の向きの光）で明るい側・陰の側を付け直す（光・形・絵・材質の数は増やさない。足すのは描き方の数行）。
//   既定は切（?f78kao=1 で入れる）。setF78Kao(false) で同じコマの前を撮る
export const F78KAO = typeof location !== 'undefined' && /[?&]f78kao=1(&|$)/.test(location.search);
// 12/24 司令塔：同じコマの前後の道具だけが立てる実行時の口（globalThis.__apx.f78kao）。URL と OR・既定は切。描き方を組む時に読む（道具は戦を開く前に立てる）。乱数は使わない
export const f78On = () => F78KAO || !!(globalThis.__apx && globalThis.__apx.f78kao);
export const F78U = { value: 1 };
export function setF78Kao(on) { F78U.value = on ? 1 : 0; }
// uF78 の宣言：k705 の顔と k1204 の顔の両方が付く材質（小袖姿の本人・名のある人）では、二度書くと描き方の組み立てが落ちて体が丸ごと消えた
//   （12/23 本能寺：'uF78' : redefinition）。もう宣言があれば足さない
export const f78Decl = (src) => (/uniform float [^;]*\buF78\b/.test(src) ? '' : 'uniform float uF78;\n');
// mask：顔の肌の所なら 1 になる式（それぞれの描き方の中の名）。opaque_fragment の前に置く
export function f78Sun(mask) {
  if (!f78On()) return '';
  return `
  #if NUM_DIR_LIGHTS > 0
  if (uF78 > 0.5 && (${mask})) {
    vec3 f8d = directionalLights[0].direction;
    float f8s = dot(directionalLights[0].color, vec3(0.2126, 0.7152, 0.0722));
    float f8n = dot(normal, f8d);
    float f8w = smoothstep(-0.45, 0.8, f8n);
    float f8a = 0.6 + 0.3 * smoothstep(0.08, 0.6, f8s);   // 霧・曇り・夜（日が弱い）は少し控えめに
    // 陰の側は 0.48 倍まで・日の側は 1.3 倍まで（顔の平均の明るさはほぼ同じ。陰の側は青と緑を多めに落とし、灰でなく赤茶の陰に）
    outgoingLight *= mix(vec3(1.0), mix(vec3(0.5, 0.44, 0.42), vec3(1.3, 1.28, 1.26), f8w), f8a);
  }
  #endif`;
}
