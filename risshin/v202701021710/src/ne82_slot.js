// 根の帳 N7（1/1 雲JP82・12/26 刀根坂の根を皆が通る一か所で）：戦の側が g.slotPos を (i, n) の二つだけで包むと、
//   「席を三つ目の入れ物に書かせて返りを見ない」呼び方（bhelp の城の内の数え・有岡・佐和山・稲葉山・高遠・設楽原の寄せ ほか九か所）は
//   入れ物に何も書かれず、空（NaN）や前の兵の席を読む。包みを一度だけ巻き直し、返った席を入れ物へ写す。
//   ?ne82sp=1 の時だけ（既定は前のまま）。包みは隊ごとに一度だけ作る（毎コマ new しない）。
export const NE82SP = typeof location !== 'undefined' && /[?&]ne82sp=1(&|$)/.test(location.search);
export function ne82Wrap(g) {
  const f = g.slotPos;
  if (typeof f !== 'function' || f.length !== 2 || f._ne82) return false;
  const w = function (i, n, out) { const r = f.call(this, i, n, out); if (out && r && r !== out) { out.x = r.x; out.z = r.z; } return r; };
  w._ne82 = 1; g.slotPos = w; return true;
}
