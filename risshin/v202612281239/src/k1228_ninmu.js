// 12/28 任務の見直し（kaito 12/27「筋が通っているか・時系列か・貢献度が反映されるか・具体性があるか」・docs/specs/ninmu_review_1228.md）
//   皆が通る一か所：①任務の行の字の直し（戦の中の右上＝goals5.js ensure と、戦の前の一枚＝pre_info.js が、同じこの表を通る）
//   ②始めの段の除けを締める秒（k780_guard.js）。既定切・?k1228ninmu=1 で入（12/28 F72）
export const K1228 = typeof location !== 'undefined' && /[?&]k1228ninmu=1(&|$)/.test(location.search);   // 12/28 F72：既定切に（K576：新しい直しは既定切。?k1228ninmu=1 で入）
// 始めの段（開戦から続く段）で本人の落ち度を数えないのは、この秒まで（関ヶ原の霧 49 秒などの前置きは除けたまま。姉川 135 秒・設楽原 94 秒は立つだけで次の段へ進んでいた）
export const FIRST_FREE_SEC = 90;
// 行の字の直し（戦の id → 前の字 → 新しい字）。具体性：誰を・どこで が字に無い行（「敵」「次の敵」「最後の敵」）
const FIX = {
  sunomata: {
    '北の門で敵を止める': '北の門で斎藤の先手を止める',
    '西の柵で次の敵を止める': '西の柵で林から来る二の手を止める',
    '北の柵で最後の敵を止める': '北の柵で寄せ大将の本隊を止める',
    '西の柵の外で敵を退ける': '西の柵の外で、退く斎藤勢を追い払う',
  },
  // 12/28 F72：ninmu_review_1228.md の残り 4（点の低い行の「直し案」のうち、字だけで済む物。行を一つにする・分ける・順を替える案は済みの決めに触るので入れない）
  //   動きの言葉（防げ・退ける…）は替えず、誰を・どこで・いつ だけを足す（済みの決め・印の数は同じ＝K1497 を崩さない）
  mitsukuri: {
    '三の郭へ攻め上る': '三の郭へ攻め上り、六角の番兵を退ける',
    '三の郭の松明を灯す': '日が暮れた。三の郭の松明を灯す',
    '木戸を掛矢で打つ': '二の丸の木戸を掛矢で打つ',
  },
  okawachi: {
    '阿坂の城兵を止めよ': '阿坂への道で、逃げ下る城兵を止めよ',
    '鹿垣を結え': '南の鹿垣を結い終えよ',
    '坂で城兵を止めよ': '雨で鉄砲が撃てぬ。坂で打って出た城兵を止めよ',
  },
  hieizan: {
    '西塔・横川の堂前で僧兵を退ける': '西塔・横川の堂前で、鉄砲の僧兵を退ける',
    '山の谷々に残る僧兵を退ける': '無動寺谷に残る僧兵を退ける',
  },
  tonezaka: {
    '峠の先で義景の旗を追え': '峠の先で義景の旗を、敦賀の口まで追え',
  },
  odani: {
    '小丸の守りを退ける': '小丸の浅井久政の守りを退ける',
  },
};
const EN = [
  ['北の門で斎藤の先手を止める', 'Stop the Saito vanguard at the north gate'],
  ['西の柵で林から来る二の手を止める', 'Stop the 2nd wave from the woods at the west fence'],
  ['北の柵で寄せ大将の本隊を止める', 'Stop the attack general’s main force at the north fence'],
  ['西の柵の外で、退く斎藤勢を追い払う', 'Drive off the retreating Saito outside the west fence'],
  ['三の郭へ攻め上り、六角の番兵を退ける', 'Climb to the third bailey and drive off the Rokkaku guards'],
  ['日が暮れた。三の郭の松明を灯す', 'Night has fallen. Light the torches in the third bailey'],
  ['二の丸の木戸を掛矢で打つ', 'Batter the second bailey gate with the mallet'],
  ['阿坂への道で、逃げ下る城兵を止めよ', 'Stop the garrison fleeing down the road to Asaka'],
  ['南の鹿垣を結い終えよ', 'Finish the deer fence on the south side'],
  ['雨で鉄砲が撃てぬ。坂で打って出た城兵を止めよ', 'Rain has soaked the guns. Stop the sortie on the slope'],
  ['西塔・横川の堂前で、鉄砲の僧兵を退ける', 'Drive off the warrior monks with guns at the Saito and Yokawa halls'],
  ['無動寺谷に残る僧兵を退ける', 'Drive off the warrior monks left in the Mudoji valley'],
  ['峠の先で義景の旗を、敦賀の口まで追え', 'Chase Yoshikage’s banner past the pass to the Tsuruga road'],
  ['小丸の浅井久政の守りを退ける', 'Drive off Azai Hisamasa’s guard at the Komaru'],
];
// 英語の字は頁の中だけ・後から足す（この部品を node の道具から読んでも字の表を引きずらない）
if (K1228 && typeof document !== 'undefined') import('./i18n.js').then((m) => { if (m.isEn()) m.addEn(EN); }).catch(() => {});
export function ninmuText(id, text) {
  if (!K1228 || typeof text !== 'string') return text;
  const M = FIX[id];
  return (M && M[text]) || text;
}
// 行の並び（goals5.js の goals）の字を直す。字だけ替え、済みの決め・呼び名（noun）・数えは触らない
export function ninmuRows(id, goals) {
  if (!K1228 || !FIX[id] || !Array.isArray(goals)) return goals;
  for (const g of goals) if (g && typeof g.text === 'string' && FIX[id][g.text]) g.text = FIX[id][g.text];
  return goals;
}
