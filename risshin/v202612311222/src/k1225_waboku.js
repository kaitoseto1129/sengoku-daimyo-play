// K1325（12/25 JPjoy 試し遊び・沼尻）：和睦・退き・開城・負けで終わる史実の戦の締め。一覧は docs/status/jpjoy/waboku_shime.md。?k1225nw=0 で前
//   noEnd：共通の終の逆寄せ（k780_jikan.js の jikanHold）を出さない（兵を引いた・城が開いた後に「侍大将を討て」と言わない）
//   card：勝ちの大きな札（victory_card.js）の字 [題, 下の一行]。共通の「合戦に勝利／敵を退けた」が史実と逆の戦だけ。字は各戦の締めの見出しと同じ（英語は前からある表）
export const K1225NW_OFF = typeof location !== 'undefined' && /[?&]k1225nw=0\b/.test(location.search);
export function waboku(def, { noEnd, card } = {}) {
  if (K1225NW_OFF) return def;
  if (noEnd) def.k780NoEndWave = () => true;
  if (card) [def.victoryTitle, def.victoryCaption] = card;
  return def;
}
