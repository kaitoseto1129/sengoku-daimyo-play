// K516 英語版：紀州征伐の千石堀城（t04a_sengokubori）と太田城（t04b_ota）の画面に出る字
//   （任務の一行・ピンの名・武将と勢の名・幕・道のりと残りの数・結果の札・戦の説明）。
//   英語の時だけ b_t04_kishu.js から読む（日本語の時は読まない・重さ0）。
//   台詞は戦では字幕を出さないので入れない。人の名はローマ字（姓・名の順）。クラウド 紀州の持ち主 11/21。
const T = [
  // 勢・武将
  ['羽柴勢', 'Hashiba forces'], ['羽柴', 'Hashiba'], ['根来衆', 'Negoro warrior monks'], ['雑賀衆', 'Saika gunners'],
  ['羽柴秀吉', 'Hashiba Hideyoshi'], ['羽柴秀次', 'Hashiba Hidetsugu'], ['羽柴秀長', 'Hashiba Hidenaga'],
  ['筒井定次', 'Tsutsui Sadatsugu'], ['堀秀政', 'Hori Hidemasa'], ['長谷川秀一', 'Hasegawa Hidekazu'],
  ['大谷左大仁', 'Otani Sadaijin'], ['杉坊の頭', 'Head of the Suginobo'], ['雑賀の侍大将', 'Saika captain'],

  // 千石堀城：時・場・説明
  ['天正十三年三月二十一日　春・夕', 'April 1585. Evening, spring'],
  ['和泉国 千石堀城　三月二十一日', 'Sengokubori Castle, Izumi. 21st day of the 3rd month'],
  ['根来寺へ向かう二日前。十万の羽柴勢が紀州へ入った。根来衆の主力が千石堀城で待つ。北の土橋から寄せ、本丸まで攻め入れ。',
    'Two days before the march on Negoro Temple. A Hashiba army of 100,000 has entered Kishu. The main Negoro force waits at Sengokubori Castle. Attack from the earth bridge in the north and fight your way into the keep.'],
  ['天正十三年（1585）三月、羽柴秀吉はおよそ十万で紀州へ向かい、和泉の根来・雑賀方の城を同じ日に攻めた。三月二十一日、千石堀城では羽柴秀次・筒井定次らが寄せ、城の鉄砲で寄せ手にも大きな損害が出た。火矢の火が煙硝蔵に入って城は焼け落ち、城の者はほとんど討たれたと伝わる。積善寺城・畠中城もこの前後に開け渡しや自焼で落ちた。担ぎ手を守る手順や段の分け方は遊びの補い。',
    'In the 3rd month of Tensho 13 (1585), Hashiba Hideyoshi marched on Kishu with about 100,000 men and attacked the Negoro and Saika castles in Izumi on the same day. On the 21st, Hashiba Hidetsugu, Tsutsui Sadatsugu and others stormed Sengokubori Castle, and the castle’s guns cost the attackers dearly. A fire arrow reached the powder store, the castle burned down, and it is said almost everyone inside was killed. Shakuzenji and Hatanaka castles also fell around this time, by surrender or by being burned by their own men. Guarding the carriers and the way the battle is split into stages are added for the game.'],

  // 千石堀城：任務・ピン
  ['先手の竹束まで進み、根来の前衛を退けよ', 'Reach the bamboo shields at the front and drive back the Negoro vanguard'],
  ['外の木柵で、丸太と梯子の組を守れ', 'At the outer fence, guard the log and ladder teams'],
  ['土橋を渡り、虎口の門を破れ', 'Cross the earth bridge and break the gate'],
  ['二の丸で根来衆と戦え。燃える小屋に寄るな', 'Fight the Negoro monks in the second bailey. Stay away from burning huts'],
  ['本丸へ渡り、最後の根来衆を討て', 'Cross into the keep and defeat the last Negoro monks'],
  ['先手の竹束', 'Bamboo shields'], ['土橋の木戸', 'Bridge gate'], ['虎口の門', 'Castle gate'],
  ['二の丸', 'Second bailey'], ['本丸', 'Main bailey (honmaru)'],
  ['煙硝蔵、炎上', 'The powder store is on fire'], ['千石堀城の本丸が崩れる', 'The keep of Sengokubori Castle collapses'],
  ['千石堀城の本丸まで攻め入った', 'You fought your way into the keep of Sengokubori Castle'],

  // 太田城：時・場・説明
  ['天正十三年四月　春・晴', 'May 1585. Clear, spring'],
  ['紀伊国 太田城　三月末〜四月', 'Ota Castle, Kii. Late 3rd to 4th month'],
  ['根来寺の後、雑賀衆は太田城へ籠もった。羽柴勢は城を力で攻めず、堤で囲んで水を入れる。築堤を守り、水で囲み、開城の使者を迎えよ。',
    'After Negoro Temple, the Saika gunners shut themselves in Ota Castle. The Hashiba army will not storm it. It will ring the castle with a dike and flood it. Guard the dike builders, surround the castle with water, and receive the envoy of surrender.'],
  ['根来寺の後、雑賀の衆は太田城に籠もった。秀吉は城を囲む堤を築かせ、紀の川の水を引き入れて水攻めにした。堤は全長およそ五〜七キロメートルと復元される。城方の打ち出しや、堤の一部が崩れた伝えもある。四月二十二日に城は開け渡され、紀州の戦は収まった。築堤の護衛や堰の守り、崩れ目の守りの段は遊びの補い。',
    'After Negoro Temple, the Saika men shut themselves in Ota Castle. Hideyoshi had a dike built around the castle and let in water from the Kino River to flood it. The dike is thought to have been about 5 to 7 km long. There are also accounts of sorties from the castle and of part of the dike giving way. On the 22nd day of the 4th month the castle surrendered, and the fighting in Kishu ended. Guarding the dike builders, the sluice and the breach are stages added for the game.'],

  // 太田城：任務・ピン・幕
  ['築堤の場へ行き、土を運ぶ人夫を守れ', 'Go to the dike works and guard the laborers carrying earth'],
  ['出水の堤で、打って出る雑賀衆から人夫を守れ', 'At the Demizu dike, guard the laborers from the Saika sortie'],
  ['出水の堰を開き、小舟の雑賀衆から守れ', 'Open the Demizu sluice and hold it against the Saika boats'],
  ['崩れた東の堤を、人夫が塞ぐまで守れ', 'Hold the broken east dike until the laborers seal it'],
  ['北の土橋で、開城の使者を迎えよ', 'Receive the envoy of surrender at the north earth bridge'],
  ['出水の堤', 'Demizu dike'], ['出水の堰', 'Demizu sluice'], ['東の堤', 'East dike'], ['北の土橋', 'North earth bridge'],
  ['堤が崩れた', 'The dike has broken'], ['東の堤から水があふれる', 'Water pours out of the east dike'],
  ['太田城、開城', 'Ota Castle surrenders'], ['水に囲まれた城が門を開く', 'The flooded castle opens its gates'],
  ['太田城の開城を迎えた', 'You received the surrender of Ota Castle'],

  // 11/21 07:40 英の描かずの拾いで残っていた字（幕の全角の間・討死の札・ピン・段の番号つきの任務）
  ['千石堀城　炎上', 'Sengokubori Castle burns'], ['太田城　開城', 'Ota Castle surrenders'],
  ['根来の前衛', 'Negoro vanguard'], ['開城の使者', 'Envoy of surrender'],
  // 行き先の▼の名（goals5.js goalNoun が『崩れた東の堤を、人夫が塞ぐまで守れ』から切り出す字。11/21 10:30 英の描かずの拾い 太田 310秒）
  ['人夫が塞ぐ', 'East dike'],
  ['大谷左大仁 討ち取ったり', 'Otani Sadaijin is slain'], ['大谷左大仁 討ち死に', 'Otani Sadaijin has fallen'], ['大谷左大仁　討死', 'Otani Sadaijin has fallen'],

  // 右上の道のりと残り（数を含む）
  [/^竹束まで あと(\d+)m$/, (m) => `Bamboo shields: ${m[1]}m`],
  [/^打って出た雑賀衆 あと(\d+)人$/, (m) => `Saika sortie left: ${m[1]}`],
  [/^寄せる雑賀衆 あと(\d+)人$/, (m) => `Saika attackers left: ${m[1]}`],
  [/^崩れ目の塞ぎ (\d+)割$/, (m) => `Breach repaired: ${m[1] * 10}%`],
  [/^様子見の雑賀衆 あと(\d+)人$/, (m) => `Saika scouts left: ${m[1]}`],
  [/^人夫を守り切るまで あと(\d+)秒$/, (m) => `Guard the laborers: ${m[1]}s`],
  [/^堤が積み上がるまで あと(\d+)秒$/, (m) => `Dike raised in: ${m[1]}s`],
  [/^小舟の雑賀衆 あと(\d+)人$/, (m) => `Saika boatmen left: ${m[1]}`],
  [/^水が満ちるまで あと(\d+)秒$/, (m) => `Water fills in: ${m[1]}s`],
  [/^根来の前衛 あと(\d+)人$/, (m) => `Negoro vanguard left: ${m[1]}`],
  [/^堀端の根来衆 あと(\d+)人$/, (m) => `Negoro at the moat left: ${m[1]}`],
  [/^木戸まで あと(\d+)m$/, (m) => `Wooden gate: ${m[1]}m`],
  [/^木戸の打ち破り (\d+)割$/, (m) => `Wooden gate broken: ${m[1] * 10}%`],
  [/^虎口の門まで あと(\d+)m$/, (m) => `Fortified gate: ${m[1]}m`],
  [/^虎口の門の打ち破り (\d+)割$/, (m) => `Fortified gate broken: ${m[1] * 10}%`],
  [/^虎口の根来衆 あと(\d+)人$/, (m) => `Negoro at the gate left: ${m[1]}`],
  [/^二の丸まで あと(\d+)m$/, (m) => `Second bailey: ${m[1]}m`],
  [/^二の丸の根来衆 あと(\d+)人$/, (m) => `Negoro monks in the bailey: ${m[1]}`],
  [/^本丸まで あと(\d+)m$/, (m) => `Keep: ${m[1]}m`],
  [/^本丸の根来衆 あと(\d+)人$/, (m) => `Negoro monks in the keep: ${m[1]}`],
  // 行き先の▼の字の札（.gs-tag・任務の一行の「〜を」の前）。en_left_probe 340秒で残っていた（11/21 21時 クラウド 紀州の持ち主）
  ["丸太と梯子の組", "Log and ladder teams"], ["最後の根来衆", "The last Negoro monks"],
  // K652②（11/25 Sanae）：千石堀の⑥⑦
  ['燃える蔵の裏で、籠った根来の鉄砲衆を討て', 'Behind the burning storehouse, defeat the Negoro gunners holding out'],
  ['本丸の門で、駆け付けた根来の後詰を迎え撃て', 'At the keep gate, meet the Negoro relief force'],
  ['本丸の奥', 'Back of the main bailey'], ['本丸の門', 'Keep gate'],
  ['本丸の奥の根来衆', 'Negoro monks at the back of the keep'], ['積善寺から駆け付けた根来衆', 'Negoro relief from Shakuzenji'],
  ['蔵の陰の根来衆', 'Negoro monks in the storehouse shadow'], ['後詰の二の手', 'Second wave of the relief'],
  [/^根来の後詰 あと(\d+)人$/, (m) => `Negoro relief: ${m[1]}`],
  ['籠った根来の鉄砲衆', 'The Negoro gunners holding out'], ['駆け付けた根来の後詰', 'The Negoro relief force'],
  // 布陣の備の名札（fujin_layout.js t04a・t04b の blk 名・下中央の味方の札 battle_cards.js に出る・末の一〜三は i18n.js の形が数字に）。
  //   11/28 クラウド 紀州の持ち主：?lang=en の通しで太田の『秀吉の旗本の西の備 一』『小荷駄の守り 一』ほかが日本語で残った（K516）
  ['羽柴の先手の西の備', 'Hashiba vanguard (west)'], ['羽柴の先手の東の備', 'Hashiba vanguard (east)'], ['筒井の後ろの備', 'Tsutsui rear unit'],
  ['堀の後ろの備', 'Hori rear unit'], ['仙石の西の備', 'Sengoku unit (west)'], ['中村の東の備', 'Nakamura unit (east)'], ['小西の後ろの備', 'Konishi rear unit'],
  ['蜂須賀の後ろの備', 'Hachisuka rear unit'], ['秀吉の旗本の西の備', "Hideyoshi’s guards (west)"], ['秀吉の旗本の東の備', "Hideyoshi’s guards (east)"],
  ['秀吉の旗本の奥の備', "Hideyoshi’s guards (rear)"], ['秀長の予備の東の備', "Hidenaga’s reserve (east)"], ['秀長の予備の奥の備', "Hidenaga’s reserve (rear)"],
  ['秀長の築堤の北の備', "Hidenaga’s dike unit (north)"], ['小荷駄の守り', 'Supply train guard'], ['蜂須賀の西北の備', 'Hachisuka unit (northwest)'],
  ['仙石の西南の備', 'Sengoku unit (southwest)'], ['浅野の南の備', 'Asano unit (south)'], ['小西の東南の備', 'Konishi unit (southeast)'],
  ['中村の東北の備', 'Nakamura unit (northeast)'], ['中村の後ろの備', 'Nakamura rear unit'],
  ['根来の西の外の備', 'Negoro outer unit (west)'], ['根来の東の外の備', 'Negoro outer unit (east)'], ['根来の本丸の南の備', 'Negoro keep unit (south)'],
  ['積善寺の手', 'Shakuzenji unit'], ['畠中の手', 'Hatanaka unit'], ['太田の城の西の備', 'Ota Castle unit (west)'], ['太田の城の東の備', 'Ota Castle unit (east)'],
];
// 段の番号つきの任務（始まりの札『1　先手の竹束まで…』）。段の順に番号を付けて足す（正規表現にすると共通の形を塞ぐので字で）
const E = new Map(T.filter(([j]) => typeof j === 'string'));
[['先手の竹束まで進み、根来の前衛を退けよ', '外の木柵で、丸太と梯子の組を守れ', '土橋を渡り、虎口の門を破れ', '二の丸で根来衆と戦え。燃える小屋に寄るな', '本丸へ渡り、最後の根来衆を討て', '燃える蔵の裏で、籠った根来の鉄砲衆を討て', '本丸の門で、駆け付けた根来の後詰を迎え撃て'],
 ['築堤の場へ行き、土を運ぶ人夫を守れ', '出水の堤で、打って出る雑賀衆から人夫を守れ', '出水の堰を開き、小舟の雑賀衆から守れ', '崩れた東の堤を、人夫が塞ぐまで守れ', '北の土橋で、開城の使者を迎えよ']]
  .forEach((list) => list.forEach((g, i) => { if (E.has(g)) T.push([`${i + 1}\u3000${g}`, `${i + 1}  ${E.get(g)}`]); }));
export default T;
