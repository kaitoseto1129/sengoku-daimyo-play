// K1501（kaito 12/25「すぐに敗北するのはよくわからない」）・K1491：負けの条件と負けの訳。右上の帯と数は k1489_task.js（taskNow）が見せる。
//   ・段の務めの負けは、段が始まって四分より前には決めない（OWARI_MIN。k1489_task.js taskOf）
//   ・「この任務からやり直す」で戻した所からは、負けの刻を始めから数え直す（retryFresh。battle_retry.js）
//   ・何もしないまま段が替わった時（k780_guard.js）は、その場で負けにせず四十秒の前触れを右上に出してから
//   ・負けた訳は、足りなかった事をそのまま一行と小さな絵で（結果の札・やり直しの札）
//   ?try=1 の裏・?k1501=0 で前
export const K1501 = globalThis.__k71off?.('k1501') === false;
export const OWARI_MIN = 240;
export const WARN_SEC = 40;

const WHY = {
  fight: '討つべき敵を討てないまま、時が尽きた',
  hold: '持ち場を離れ、守りの時が足りなかった',
  move: '行き先へ着く前に、時が尽きた',
};
export const whyLost = (C) => WHY[C?.s?.kind] || '';   // 段の務めで負けた訳
const PIC = {
  fight: '<path d="M21 3 10 14M6 12l6 6M9 15 3 21"/>',
  hold: '<path d="M12 2 20 5v7c0 5-4 8-8 10-4-2-8-5-8-10V5z"/>',
  move: '<path d="M5 3h14M5 21h14M7 3c0 7 10 11 10 18M17 3c0 7-10 11-10 18"/>',
};
export function whyIcon(text) {
  const k = K1501 && Object.keys(WHY).find((q) => WHY[q] === String(text || '').split('｜')[0]);
  return k ? `<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" style="vertical-align:-3px;margin-right:7px;fill:none;stroke:#ff6a4d;stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round">${PIC[k]}</svg>` : '';
}
// 時切れの負けから戻した所：段の負けの刻と、始めの三分の猶予を始めから
export function retryFresh(rt) {
  if (!K1501) return;
  rt.flags.k89T0 = rt.t;
  const T = rt.flags.dp?.cur?.k89;
  if (T) { T.t = 0; T.wait = 0; }
  if (rt._k780) rt._k780.warn = null;
}
