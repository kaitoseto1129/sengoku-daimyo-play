// K1255（kaito 12/20「全部直して」・docs/review/zensen_ux_1220.md 根5）：全65戦の遊びで、はじめての人が二戦目から先（桶狭間・金ヶ崎・本能寺）ですぐ倒れ、
//   同じ所で何度も倒れて閉じていた（二戦目から受ける傷の重みが 0.95 → 1.65 に跳ねる・player_hurt.js）。同じ戦で倒れるたびに、その戦の間だけ受ける傷を
//   二割ずつ軽くする（二度まで＝0.64 倍）。別の戦へ移れば元に戻る。倒れない人（アクション好き）の強さは変えない。対戦（rt.net）と稽古は外す。?k1255=0 で前
const ON = typeof location === 'undefined' || !/[?&]k1255=0\b/.test(location.search);
const D = { id: null, n: 0 };
const keyOf = (rt) => rt?.def?.key || rt?.def?.id || null;
export function k1255Down(rt) {
  if (!ON || !rt || rt.net || rt.def?.dojo) return;
  const id = keyOf(rt); if (!id) return;
  if (D.id !== id) { D.id = id; D.n = 0; }
  D.n = Math.min(2, D.n + 1);
}
export function k1255Help(rt) {
  if (!ON || !rt || rt.net || rt.def?.dojo) return 1;
  return D.id && D.id === keyOf(rt) ? 0.8 ** D.n : 1;
}
