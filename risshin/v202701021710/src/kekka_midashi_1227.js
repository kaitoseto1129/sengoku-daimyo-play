// 12/27 文句表の共通メニュー 束2（docs/status/monku_menu_1227.md）：結果の札の見出し。
// 根：screens.js の結果の札は並び（state.js SCENARIOS の戦の行）の winWord・victoryCaption だけを読み、無い戦はみな「合戦に勝利／敵を退けた」になる。
//   織田家編 26 戦のどれにも書かれておらず、城が落ちた戦・開城・滅亡・追い討ち・囲みを解いて退いた戦でも「敵を退けた」と出た（文句表 11 戦 14 件）。
// 一か所：戦ごとの b_*.js に書かず、終わり方の表をここ一つに置き、並びの行へ足す（e12_osaki と同じ口）。史実は各戦の docs/journey・docs/fujin の終わり方に当てた。
// ?try=1 の陰（?mk1227a=0 で前）。戦の定義に victoryTitle がある戦（田野）は同じ言葉にそろえる。
import { SCENARIOS } from './state.js';
import { addEn } from './i18n.js';
import { K1756C4 } from './k1756c4.js';

const ON = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('mk1227a') || K1756C4;

// [見出し, 下の一行, 英語の見出し, 英語の一行]
const ODA = {
  odani: ['小谷城、落城', '浅井長政、本丸に果つ', 'Odani Castle falls', 'Azai Nagamasa died in the main keep'],
  tottori: ['鳥取城、開城', '吉川経家、城兵に代わり腹を切る', 'Tottori Castle opens its gates', 'Kikkawa Tsuneie gave his life for the garrison'],
  takato: ['高遠城、落城', '仁科盛信、城を枕に果つ', 'Takato Castle falls', 'Nishina Morinobu died with his castle'],
  tano: ['武田家 滅亡', '勝頼父子の最期を見届けた', 'The fall of the Takeda', 'You saw the end of Katsuyori and his son'],
  iga: ['比自山城、落つ', '伊賀衆は夜のうちに城を捨てた', 'Hijiyama Castle falls', 'The Iga men abandoned the castle in the night'],
  arioka: ['惣構え、破る', '牢の官兵衛を救い出した', 'The outer works are broken', 'Kanbei was rescued from his cell'],
  hieizan: ['延暦寺、焼き討ち', '山上の堂塔が焼け落ちた', 'Enryakuji is burned', 'The halls on the mountain burned down'],
  nagashima: ['長島一向一揆、平定', '中江・屋長島の砦を焼き払った', 'The Nagashima uprising is crushed', 'The forts of Nakae and Yanagashima were burned'],
  nodafukushima: ['務めを果たした', '囲みを解き、京へ退いた', 'Duty done', 'The siege was lifted and the army fell back to Kyoto'],
  tonezaka: ['刀根坂、追い崩す', '朝倉勢を一乗谷へ追い崩した', 'Rout at Tonezaka', 'The Asakura were chased back toward Ichijodani'],
  shiga: ['務めを果たした', '宇佐山城を守り抜いた', 'Duty done', 'Usayama Castle held'],
};

if (ON) {
  const list = SCENARIOS.oda?.battles || [];
  for (const [id, [w, c]] of Object.entries(ODA)) {
    const b = list.find((x) => x.id === id);
    if (b && !b.winWord) Object.assign(b, { winWord: w, victoryCaption: c });
  }
  addEn(Object.values(ODA).flatMap(([w, c, we, ce]) => [[w, we], [c, ce]]));
}
export const MIDASHI_1227 = ODA;
