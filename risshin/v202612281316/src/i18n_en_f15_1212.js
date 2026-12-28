// K516×K728（12/12 クラウド F15・英語の八編の通し docs/status/k728/f15_en_edition_1212.md）：英語の時だけ i18n.js が読む。日本語の画面は変えない。
//   ①織田編の戦の間の「出陣の支度」（hyojo.js shitakuScreen・kumi.js shitaHtml）が全部日本語のまま（27 戦）
//   ②城下（ホーム）の組の者の名（state.js GIVEN の名だけの字の節。結果の札では i18n_screens.js の GIVEN_EN で訳されていたが、名だけの節は引けなかった）
//   F11 の i18n_en_k1212_f11.js（稲生の新しい流れ・城下の案内の二枚目）とは重ねない。
const JA = /[぀-ヿ一-鿿]/;
const GIVEN_EN = { 太郎左: 'Taroza', 与作: 'Yosaku', 権六: 'Gonroku', 源太: 'Genta', 孫七: 'Magoshichi', 又八: 'Matahachi', 甚兵衛: 'Jinbei', 勘助: 'Kansuke', 彦三: 'Hikoza', 小平次: 'Koheiji', 久蔵: 'Kyuzo', 藤八: 'Tohachi', 平助: 'Heisuke', 吉蔵: 'Kichizo', 伝七: 'Denshichi', 新六: 'Shinroku', 市兵衛: 'Ichibei', 長吉: 'Chokichi', 佐吉: 'Sakichi', 茂助: 'Mosuke', 半蔵: 'Hanzo', 喜三郎: 'Kisaburo', 惣次: 'Soji', 留吉: 'Tomekichi', 善六: 'Zenroku', 兵太: 'Heita', 弥助: 'Yasuke', 六郎: 'Rokuro', 清蔵: 'Seizo', 亀吉: 'Kamekichi', 藤次: 'Toji', 五平: 'Gohei', 嘉兵衛: 'Kahei', 庄八: 'Shohachi', 伊助: 'Isuke', 万吉: 'Mankichi', 次郎作: 'Jirosaku', 猪之助: 'Inosuke', 鶴松: 'Tsurumatsu', 七蔵: 'Shichizo', 角兵衛: 'Kakubei', 与次: 'Yoji', 文七: 'Bunshichi', 熊蔵: 'Kumazo', 源七: 'Genshichi', 千吉: 'Senkichi', 由蔵: 'Yoshizo', 左平次: 'Saheiji', 金六: 'Kinroku', 太兵衛: 'Tahei' };
const ok = (s) => (s && !JA.test(s) ? s : undefined);
const KUMI = { 槍: 'spears', 鉄砲: 'guns', 弓: 'bows' };
export default [
  ...Object.entries(GIVEN_EN),
  // 出陣の支度（hyojo.js）
  ['出陣の支度', 'Prepare to march'],
  ['摂津・天王寺砦', 'Tennoji Fort, Settsu'],   /* 12/12 F15：話の札の年の行（1576: …） */
  ['因幡・鳥取城と千代川', 'Tottori Castle and the Sendai River, Inaba'],
  ['装備', 'Gear'],
  ['次の戦：', 'Next battle: '],
  [/^（(.+)）。夜明けまでに、一つだけ整えられる。$/, (m, t) => { const p = ok(t(m[1])); return p ? `(${p}). Before dawn, you can prepare one thing.` : undefined; }],
  ['。夜明けまでに、一つだけ整えられる。', '. Before dawn, you can prepare one thing.'],
  ['支度を一つ選ぶ', 'Choose one preparation'],
  ['● 選んでいる', '● Selected'],
  ['○ 選ぶ', '○ Choose'],
  ['選んでいる', 'Selected'],
  ['選ぶ', 'to choose'],
  [/^(.+)の穂を研ぐ$/, (m, t) => { const w = ok(t(m[1])); return w ? `Hone the point of your ${w.toLowerCase()}` : undefined; }],
  ['この戦だけ、突きが一割ほど重い', 'This battle only: your thrusts hit about 10% harder'],
  ['砥石で一晩かけて研ぐ', 'Spend the night at the whetstone'],
  ['腰兵糧を多めに持つ', 'Carry extra rations'],
  ['この戦だけ、息が長く続く（気力 +20%）', 'This battle only: your breath lasts longer (stamina +20%)'],
  ['干飯と味噌玉を腰に下げる', 'Hang dried rice and miso balls at your waist'],
  ['組の者と申し合わせる', 'Make a pact with your squad'],
  ['同じ組の足軽と申し合わせる', 'Make a pact with the foot soldiers beside you'],
  [/^供の(.+)と申し合わせる$/, (m) => { const n = m[1].split('・').map((x) => GIVEN_EN[x] || x); return n.every((x) => !JA.test(x)) ? `Make a pact with your attendant${n.length > 1 ? 's' : ''} ${n.join(' and ')}` : undefined; }],
  [/^この戦だけ、組(\d+)人の士気が高く、崩れにくい$/, (m) => `This battle only: your ${m[1]}-man squad has high morale and holds firm`],
  ['この戦だけ、供が打たれ強く、よく突く', 'This battle only: your attendants take hits better and strike well'],
  ['この戦だけ、近くの味方の士気が上がり、崩れにくい', 'This battle only: nearby allies gain morale and hold firm'],
  ['互いの背を守る約束をする', "Promise to guard each other’s backs"],
  ['この支度で出陣する', 'March with this preparation'],
  ['いまの支度で、次の戦へ進む。', 'Go on to the next battle with this preparation.'],
  // 城下の「次の戦」の汎用の文（oda_town.js MIS の既定・下知の文の無い戦＝越前一向一揆ほか）
  [/^(.+)へ向かう。(.+)の手に入り、下知を待て。$/, (m, t) => { const p = ok(t(m[1])), b = ok(t(m[2] === '上役' ? '上役' : m[2])); return p && b ? `Head for ${p}. Join ${b}’s unit and await orders.` : undefined; }],
  // 城下の話の答えの効き目（screens.js fxHtml の『銭 +${zeni(kan)}』。払う答え〔kan が負〕は『+−』と出ていた）
  [/^銭 \+(−?)(\d+)貫$/, (m) => `Coin ${m[1] ? '−' : '+'}${m[2]} kan`],
  // 配下の武器と組の並べ方（kumi.js shitaHtml）
  ['配下の武器と組の並べ方を決める', "Set your men’s weapons and formation"],
  ['三人まで名指しする。武器の人数と並べ方は次の戦の組に効く。', 'Name up to three men. Weapons and formation apply to your squad in the next battle.'],
  [/^(● )?(槍|鉄砲|弓)を持たせる$/, (m) => `${m[1] || ''}Give ${KUMI[m[2]]}`],
  ['組の並べ方', 'Squad formation'],
  [/^(● )?横に並べる$/, (m) => `${m[1] || ''}Line abreast`],
  [/^(● )?縦に並べる$/, (m) => `${m[1] || ''}Column`],
  ['横は槍を揃えて戦う。縦は狭い道を進みやすく、進む速さが少し上がる。', 'Line abreast keeps the spears together for the fight. Column moves easily on narrow paths and marches a little faster.'],
];
