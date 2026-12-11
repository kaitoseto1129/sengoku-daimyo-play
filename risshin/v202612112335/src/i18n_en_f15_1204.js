// K516（12/04 クラウド F15・F30 の受け持ち）：題の画面（家選び・難易度）・武将図鑑・城下の場面・知行で、?lang=en にしても日本語のまま残っていた字の訳。
//   英語の時だけ i18n.js が読む。日本語の画面は変えない。数えた道具：en_screens_probe・en_realm_probe・k516_town_probe・k516_eve_probe（前後は docs/status/k516_f15_1204.md）
const ERA = { 天文: 'Tenbun', 弘治: 'Koji', 永禄: 'Eiroku', 元亀: 'Genki', 天正: 'Tensho', 文禄: 'Bunroku', 慶長: 'Keicho', 元和: 'Genna' };
const NUM = { 元: 1, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
const MONTH = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth'];
function kan(s) {
  if (s === '元' || s === '正') return 1;
  let n = 0;
  const i = s.indexOf('十');
  if (i < 0) { for (const ch of s) n = n * 10 + (NUM[ch] || 0); return n; }
  n = (i > 0 ? NUM[s[0]] : 1) * 10;
  if (i + 1 < s.length) n += NUM[s[i + 1]] || 0;
  return n;
}
export default [
  // 城下の場面の時（『天正十二年　十月』の形。表に無い年月もここで英語に）
  [/^(天文|弘治|永禄|元亀|天正|文禄|慶長|元和)([元一二三四五六七八九十]+)年　(閏)?([正一二三四五六七八九十]+)月$/, (m) => `${m[3] ? 'Intercalary ' + MONTH[kan(m[4])].toLowerCase() : MONTH[kan(m[4])]} month, ${ERA[m[1]]} ${kan(m[2])}`],
  [/^(天文|弘治|永禄|元亀|天正|文禄|慶長|元和)([元一二三四五六七八九十]+)年　頃$/, (m) => `Around ${ERA[m[1]]} ${kan(m[2])}`],
  ['黒川', 'Kurokawa'], ['大坂', 'Osaka'],
  // 島津編 耳川の城下の場面
  ['新左衛門「囲みは破らぬ。引いて、待って、挟め」', 'Shinzaemon: "We do not break the siege. Fall back, wait, then close the trap."'],
  ['豊後の大友が、四万の兵で日向へ攻め入った。高城が囲まれておる', 'The Otomo of Bungo have marched into Hyuga with forty thousand men. Taka Castle is surrounded.'],
  ['高城の山田様は、三千で持ちこたえておられる', 'Lord Yamada is holding Taka Castle with three thousand men.'],
  ['わしらは高城の囮。敵を引いて、丘の間で挟むのじゃ', 'We are the bait for Taka Castle. Draw the enemy in, then trap them between the hills.'],
  // 知行（位0の宿）
  ['宿の主の話を聞く', 'Listen to the innkeeper'],
  // 武将図鑑：手柄の札
  ['横槍', 'Flank Attack'], ['足軽へ', 'To Ashigaru'], ['侍大将へ', 'To Samurai General'], ['金ヶ崎の殿', 'Rear Guard at Kanegasaki'], ['竹束の陰', 'Behind the Bamboo Shields'],
  // 武将図鑑：登用の札の読み上げ（SSR・SR が前の決まりから漏れていた）
  [/^(.+)・(SSR|SR)・(.+?)(・未登用)?$/, (m, tr) => `${tr(m[1])}, ${m[2]}, ${tr(m[3])}${m[4] ? ', not recruited' : ''}`],
  ['浅井', 'Azai'], ['真田', 'Sanada'],
  // 武将図鑑：登用の武将の名
  ['織田信孝', 'Oda Nobutaka'], ['小幡信貞', 'Obata Nobusada'], ['大須賀康高', 'Osuga Yasutaka'], ['本多正純', 'Honda Masazumi'], ['酒井家次', 'Sakai Ietsugu'],
  ['吉川経家', 'Kikkawa Tsuneie'], ['片倉重長', 'Katakura Shigenaga'], ['北条氏規', 'Hojo Ujinori'], ['片桐且元', 'Katagiri Katsumoto'], ['加藤光泰', 'Kato Mitsuyasu'],
  ['大野治長', 'Ono Harunaga'], ['塙団右衛門', 'Ban Dan\'emon'], ['平野長泰', 'Hirano Nagayasu'], ['糟屋武則', 'Kasuya Takenori'], ['桑名吉成', 'Kuwana Yoshinari'],
  ['浅井長政', 'Azai Nagamasa'], ['遠藤直経', 'Endo Naotsune'], ['朝倉景健', 'Asakura Kagetake'], ['真柄直隆', 'Magara Naotaka'], ['斎藤龍興', 'Saito Tatsuoki'], ['真田信之', 'Sanada Nobuyuki'],
  // 題の画面：編選びの札（家の編の名・一行の説明・戦の並びの釦）
  ['伊達編', 'Date Chapter'], ['武田編', 'Takeda Chapter'], ['上杉編', 'Uesugi Chapter'],
  ['若い伊達政宗の馬印に付き、奥州の戦を駆ける', "Follow young Date Masamune's standard through the battles of Oshu"],
  ['薩摩の島津の足軽として、木崎原から関ヶ原の退き口まで戦う', 'Fight as a Shimazu ashigaru of Satsuma, from Kizakibaru to the retreat at Sekigahara'],
  ['毛利家編の戦の並びを見る', 'See the battle list of the Mori Chapter'], ['島津家編の戦の並びを見る', 'See the battle list of the Shimazu Chapter'],
  ['伊達編の戦の並びを見る', 'See the battle list of the Date Chapter'], ['今川家編の戦の並びを見る', 'See the battle list of the Imagawa Chapter'],
  ['長宗我部家編の戦の並びを見る', 'See the battle list of the Chosokabe Chapter'], ['北条家編の戦の並びを見る', 'See the battle list of the Hojo Chapter'],
  ['武田編の戦の並びを見る', 'See the battle list of the Takeda Chapter'], ['上杉編の戦の並びを見る', 'See the battle list of the Uesugi Chapter'],
  // 題の画面：諸大名戦の家選び・難易度
  ['初級', 'Easy'], ['中級', 'Normal'], ['上級', 'Hard'], ['修羅', 'Shura'],
  ['鉄砲と柔軟な采配で攻める。', 'Attacks with matchlocks and flexible command.'],
  ['騎馬と高い士気で波状攻撃を仕掛ける。', 'Strikes in waves with cavalry and high morale.'],
  ['高い士気と機動力で敵陣を突く。', 'Pierces the enemy line with high morale and speed.'],
  ['堅い守りと後詰で反撃する。', 'Counterattacks with a firm defense and reserves.'],
  ['情報と伏兵を生かして包み込む。', 'Envelops the enemy using scouts and ambushes.'],
  ['伏兵と鉄砲で誘い込み反撃する。', 'Lures the enemy in with ambushes and matchlocks, then strikes back.'],
  ['鉄砲と機動力を合わせて攻める。', 'Attacks by combining matchlocks and speed.'],
  ['堅い陣と予備で敵の攻めを受け止める。', 'Absorbs attacks with a firm line and reserves.'],
  ['多彩な武将と情報で機を見て攻める。', 'Picks the moment to attack with varied generals and good scouting.'],
  ['桶狭間期', 'Okehazama era'], ['天下布武期', 'Tenka Fubu era'], ['長篠期', 'Nagashino era'], ['本能寺期', 'Honnoji era'],
  ['信玄の軍勢', "Shingen's army"], ['勝頼の軍勢', "Katsuyori's army"], ['謙信の軍勢', "Kenshin's army"], ['景勝の軍勢', "Kagekatsu's army"],
  ['三河の軍勢', 'Army of Mikawa'], ['徳川四天王', 'Four Guardians of the Tokugawa'], ['元就の軍勢', "Motonari's army"], ['輝元の軍勢', "Terumoto's army"],
  ['島津四兄弟', 'Four Shimazu Brothers'], ['政宗の軍勢', "Masamune's army"], ['政宗の別働隊', "Masamune's detachment"], ['氏康の軍勢', "Ujiyasu's army"], ['氏康の別働隊', "Ujiyasu's detachment"],
  ['秀吉の軍勢', "Hideyoshi's army"], ['豊臣の別働隊', 'Toyotomi detachment'],
  ['織田撃破の証', 'Proof of defeating the Oda'], ['武田撃破の証', 'Proof of defeating the Takeda'], ['上杉撃破の証', 'Proof of defeating the Uesugi'],
  ['徳川撃破の証', 'Proof of defeating the Tokugawa'], ['毛利撃破の証', 'Proof of defeating the Mori'], ['島津撃破の証', 'Proof of defeating the Shimazu'],
  ['伊達撃破の証', 'Proof of defeating the Date'], ['北条撃破の証', 'Proof of defeating the Hojo'], ['豊臣撃破の証', 'Proof of defeating the Toyotomi'],
  ['織田を鉄砲隊5割以上残して倒す', 'Defeat the Oda with at least half your matchlock troops left'],
  ['武田を本陣陥落で倒す', 'Defeat the Takeda by taking their main camp'], ['上杉を本陣陥落で倒す', 'Defeat the Uesugi by taking their main camp'],
  ['徳川を本陣陥落で倒す', 'Defeat the Tokugawa by taking their main camp'], ['毛利を本陣陥落で倒す', 'Defeat the Mori by taking their main camp'],
  ['島津を釣り野伏を受けずに倒す', 'Defeat the Shimazu without falling for their feigned retreat'],
  ['伊達を本陣陥落で倒す', 'Defeat the Date by taking their main camp'], ['北条を本陣陥落で倒す', 'Defeat the Hojo by taking their main camp'], ['豊臣を本陣陥落で倒す', 'Defeat the Toyotomi by taking their main camp'],
];
