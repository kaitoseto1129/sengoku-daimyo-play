// K516 F77（12/19）：iPad の大きさで英語の戦の中を流して見つかった日本語の残りの訳（足すだけ）
//   ① 城攻めの進みの帯（siege_path.js）の「●区画名」「区画名✓」が、印の付いた形だと表に当たらず日本語のまま
//   ② 昇進の場面の題の札「昇　進」（全角の空き）
const SEG = { 山麓: 'Foothills', 鹿垣: 'Stake fence', 七曲り: 'Nanamagari path', 木戸: 'Gate', 本丸: 'Main bailey (honmaru)' };
export default [
  [/^(●)?(山麓|鹿垣|七曲り|木戸|本丸)(✓)?$/, (m) => `${m[1] || ''}${SEG[m[2]]}${m[3] || ''}`],
  ['昇　進', 'Promotion'],
  ['着ている', 'Wearing'], ['外す', 'Take off'], ['この端末では買えない', 'Not available on this device'],   // ④ 武具屋の見た目の品（cosmetics.js）：買った後の「着ている」・外す釦・買えない端末の字が英語の画面で日本語のまま
  ['平田の井楼へ上がれ。荷駄と城兵を探せ', 'Climb the Hirata watchtower. Find the supply train and the castle troops.'],   // ③ 三木の組頭の台詞（b_miki.js）
  ["木津川口で兵糧船を止めた目じゃ。平田の井楼へ上がり、荷駄と城兵を探せ", "Your eyes stopped the supply ships at Kizugawaguchi. Climb the Hirata watchtower. Find the supply train and the castle troops."],   // 01/01 K1832 ④ 前の戦に勝った人の字
];
