// K674（11/26 Sanae）：徳川編の続きの段をさらに足し、一戦10任務にそろえる。tokugawa_more.js の MORE の終わりで rows と en に足される。
//   一行 = [休む人, 休む台詞, 休むEN, 段の名, 名EN, 副題, 副題EN, 任務, 任務EN, 台詞の人, 敵の台詞, 台詞EN, 敵[[名, 名EN, 'S2A10G3', 向き]]]
const K1219TM = typeof location !== 'undefined' && /[?&]k1219tm=0\b/.test(location.search);   // 12/19 クラウド八尾の持ち主：?k1219tm=0 で八尾の締めの続きの段を前の人数に戻す
const K1225KW2_OFF = typeof location !== 'undefined' && /[?&]k1225kw2=0\b/.test(location.search);   // 12/25 クラウド 河田の持ち主：?k1225kw2=0 で竹藪の段の脇の鉄砲を出さない（前）
const K1225KW3_OFF = typeof location !== 'undefined' && /[?&]k1225kw3=0\b/.test(location.search);   // 12/25 クラウド 河田の持ち主：?k1225kw3=0 で渡し場の段の舟戻りの槍組を出さない（前）
const K1225KW4_OFF = typeof location !== 'undefined' && /[?&]k1225kw4=0\b/.test(location.search);   // 12/25 クラウド 河田の持ち主：?k1225kw4=0 で竹藪の段の奥の伏兵を出さない（前）
const K1225KW5_OFF = typeof location !== 'undefined' && /[?&]k1225kw5=0\b/.test(location.search);   // 12/25 クラウド 河田の持ち主：?k1225kw5=0 で旗奉行の段の馬廻を出さない（前）
const K1226KW6_OFF = typeof location !== 'undefined' && /[?&]k1226kw6=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226kw6=0 で町口の段の町の奥の侍組を出さない
const K1226KW7_OFF = typeof location !== 'undefined' && /[?&]k1226kw7=0\b/.test(location.search);   // 12/26 クラウド 河田の持ち主：?k1226kw7=0 で渡し場の段の刻限を六十秒に戻す（前）
const T = { S: 'samurai', A: 'ashigaru', G: 'gun', B: 'bow', C: 'cavalry' };
const parse = (s) => [...s.matchAll(/([SAGBC])(\d+)/g)].map((m) => ({ type: T[m[1]], n: +m[2] }));
// 12/25 09:55 UTC クラウド 佐和山の持ち主（K1497 kaito 12/25「達成の印が頻繁に出ると簡単すぎる」）：act bot --mobile 0926 で本丸の後の続きの三段が〔済〕を三度（搦手は二十秒で済）。
//   搦手の段と麓の侍屋敷の段を一つに束ね、屋敷の籠もりは搦手の組を崩した時（遅くとも四十秒目）に打って出る後の組に（敵の数と強さは同じ・刻限は二つ分の八十秒）。印は一戦八→七。?k1225k07m2=0 で前
const K1225K07M2_OFF = typeof location !== 'undefined' && /[?&]k1225k07m2=0\b/.test(location.search);
function k07m2(tbl) {
  if (K1225K07M2_OFF || tbl.length !== 3) return tbl;
  const [a, b, c] = tbl, m = a.slice();
  m[7] = '搦手から逃れる兵と、麓の屋敷から打って出る兵を止めよ'; m[8] = 'Stop the troops fleeing by the rear path and those sallying from the foot-hill houses';
  m[13] = 80; m[14] = [[40, b[0], '麓の侍屋敷から、籠もった兵が打って出たぞ！', 'The garrison of the foot-hill houses is sallying out!', b[12], 'whenClear']];   // 搦手の組を崩した時か四十秒目（二組に同時に囲ませない・0948 で二組に囲まれ倒れた）
  return [m, c];
}
// 12/25 18:30 UTC クラウド 佐和山の持ち主（K1497「何もしなくても段が進む」）：o.foeKeep（人）を書いた戦は、続きの段の寄せに capKeep を付け、本物の兵の上限（150）で
//   二人に削られず書いた人数（の見積り）まで立てる。K1489（?try=1 の裏）の既定 capKeep 10 が無い既定の版では、佐和山の湖の舟入りが二人だけ立ち、本人の周りの味方二十七人が八秒で討って段が済んでいた。
//   書いた戦だけ・?k1225fk=0 で前
const K1225FK_OFF = typeof location !== 'undefined' && /[?&]k1225fk=0\b/.test(location.search);
function rows(tbl, o = {}) {
  const out = { ...o, rows: [], en: [] };
  const fk = !K1225FK_OFF && o.foeKeep ? { capKeep: o.foeKeep } : null;
  for (const r of tbl) {
    const [rs, rl, rle, t, te, s, se, o, oe, sn, sl, sle, foes, lim, lat] = r;   // 十四番目 lim：この段だけの刻限（秒・無ければ戦の既定）／十五番目 lat：後から来る組 [[秒, 人, 台詞, 台詞EN, 敵[[…]]]]（11/29 杭瀬川）
    out.rows.push({ rest: [[rs, rl]] });
    out.rows.push({ fight: { ...(lim ? { limit: lim, max: lim } : {}), title: t, sub: s, obj: o, say: [[sn, sl]], foes: foes.map((f) => ({ name: f[0], list: parse(f[2]), ...(f[3] ? { dir: f[3] } : {}), ...(f[4] === 'hunt' ? { hunt: true } : {}), ...(f[5] ? { faction: f[5] } : {}), ...fk })), ...(lat ? { later: lat.map((l) => ({ t: l[0], say: [l[1], l[2]], ...(l[5] ? { whenClear: true } : {}), foes: l[4].map((f) => ({ name: f[0], list: parse(f[2]), ...(f[3] ? { dir: f[3] } : {}), ...(f[4] === 'hunt' ? { hunt: true } : {}), ...(f[5] ? { faction: f[5] } : {}), ...fk })) })) } : {}) } });   // 五つ目 'hunt'：本人を狙って来る組（木津川口の火薬の蔵 11/28：表から hunt を渡す口が無かった）
    out.en.push([rl, rle], [t, te], [s, se], [o, oe], [sl, sle]);
    for (const f of foes) out.en.push([f[0], f[1]]);
    for (const l of lat || []) { out.en.push([l[2], l[3]]); for (const f of l[4]) out.en.push([f[0], f[1]]); }
  }
  return out;
}
export const MORE2 = {
  // 12/23 06:15 UTC クラウド（持ち主 k02・act bot --mobile 0602 の 606秒〔失〕『持ち場の務めを果たせず』＝川手の町口の鉄砲組が離れて撃ち、本人は矢と弾を受けながら七十五秒で寄れず討0）：
  //   後詰の鉄砲組（tokugawa_more.js 11/28）と同じく、町口の鉄砲組と旗奉行の備・鉄砲も本人へ向ける hunt。旗奉行の段も七十五秒（数・強さは同じ）
  k02_kawada: rows([
    ['池田照政', '渡し場に岐阜へ逃げ遅れた者が溜まっておる', 'Stragglers bound for Gifu are bunched at the ferry.', '木曽川の渡し場', 'Kiso River ferry', '渡しを守って時を稼ぐ織田の組', 'Oda squads holding the ferry to buy time', '渡し場に残る織田の槍組を追い払え', 'Drive the Oda spearmen off the ferry landing', '織田の侍', '舟が出るまで持ちこたえよ！', 'Hold until the boats are away!', [['渡し場の槍組', 'Ferry spearmen', 'S2A10', 0, 'hunt'], ['渡し場の鉄砲組', 'Ferry gunners', 'S1A3G4', 0.5, 'hunt']], ...(K1225KW3_OFF ? [] : [K1226KW7_OFF ? 60 : 75, [[15, '織田の侍', '舟から槍組が戻って来たぞ！', 'Spearmen are coming back off the boats!', [['舟戻りの槍組', 'Spearmen back from the boats', 'S2A8', -0.6, 'hunt']], 'whenClear']]])],   // 12/25 15:40 UTC クラウド 河田の持ち主（K1497「易しい段を続けない」・act bot --mobile 1517 で渡し場の段が二十五秒で明けた）：岸の二組を崩した後、舟から戻る槍組十人を一組（先の組が尽きた時か十五秒目・上限の外 capKeep で書いた人数のまま）。刻限は二組分の六十秒（?k1225kw3=0 で前）。12/26 11:30 UTC 同：act bot --mobile 1109 で舟戻りの槍組が K153（画面の外で出す）で渡しの六十〜八十m 北に出て、本人が岸の組を崩した後に北へ追う間に六十秒を越え〔失〕（1115 は五十六秒で際どく済）→ 刻限を町口・旗奉行と同じ七十五秒に（数・強さ・出る所は同じ・?k1226kw7=0 で前）   // 11/28 20:40 UTC クラウド 河田の持ち主（K582）：act bot で渡し場・竹藪の段が一本に一度〔失〕（組が渡しの岸に留まり本人へ来ない）→ 閻魔堂の殿と同じく本人へ向ける（数と強さは同じ）
    ['浅野幸長', '川手の町の口から、まだ鉄砲の音がする', 'Guns are still firing from the mouth of Kawate town.', '川手の町口', 'Kawate town gate', '町口の家の陰から撃つ織田の鉄砲', 'Oda guns firing from behind the houses at the gate', '川手の町口の鉄砲組を討て', 'Cut down the gunners at the Kawate gate', '織田の足軽', '家の陰から撃て。東の者を町へ入れるな！', "Fire from behind the houses. Don't let the Easterners into town!", [['町口の鉄砲組', 'Town-gate gunners', 'S1A4G7', -0.4, 'hunt'], ['町口の槍組', 'Town-gate spearmen', 'S2A8', 0.5, 'hunt']], 75, ...(K1226KW6_OFF ? [] : [[[15, '織田の侍', '町の奥から侍組が加勢に出て来たぞ！', 'Samurai are coming out of the town to help!', [['町の奥の侍組', 'Samurai from inside the town', 'S3A6', 0, 'hunt']], 'whenClear']]])],   // 12/26 09:55 UTC クラウド 河田の持ち主（K1497「易しい段を続けない」・act bot --mobile 0939 で町口の段が三十二秒と続きの段で一番短い）：町口の二組を崩した時か十五秒目に、町の奥から侍組九人（侍三・足軽六）が本人へ寄せる。刻限は七十五秒のまま（?k1226kw6=0 で前）
    ['一柳直盛', '竹藪が不自然に静かじゃ。伏せておるぞ', 'The bamboo grove is too quiet. They are lying in wait.', '竹藪の伏兵', 'Ambush in the bamboo', '閻魔堂の裏の竹藪に伏せた織田の兵', 'Oda troops lying in the bamboo behind Enmado', '竹藪に伏せた織田の伏兵を払え', 'Clear the Oda ambush from the bamboo grove', '織田の侍', '引き付けてから突け。まだ動くな！', 'Let them close, then thrust. Hold still!', [['竹藪の伏兵', 'Bamboo ambushers', 'S2A9', 0.3, 'hunt'], ...(K1225KW2_OFF ? [] : [['竹藪の脇の鉄砲', 'Bamboo flank gunners', 'S1A3G4', -0.5, 'hunt']])], ...(K1225KW4_OFF ? [] : [60, [[12, '一柳の侍', '竹藪の奥にまだ伏せておるぞ！', 'More of them are hiding deeper in the bamboo!', [['竹藪の奥の伏兵', 'Deep-bamboo ambushers', 'S2A8', 0.8, 'hunt']], 'whenClear']]])],   // 12/25 15:50 UTC クラウド 河田の持ち主（K1497・act bot --mobile 1533〜1539 五本で竹藪の段が二十七〜五十二秒と続きの段で一番短い）：伏せは二重に。先の二組が尽きた時か十二秒目に奥の伏兵十人（capKeep で書いた人数のまま）。刻限は六十秒（?k1225kw4=0 で前）   // 12/25 08:00 UTC クラウド 河田の持ち主（K1497「易しい段を続けない」・act bot --mobile 0748 で竹藪の段が二十二秒で明けた）：伏せは両の脇から。竹藪の反対の脇にも鉄砲を伏せる（?k1225kw2=0 で前）
    ['池田照政', '岐阜へ向かう道の辻に、秀信の旗奉行がおる', "Hidenobu's banner officer is at the crossroads on the Gifu road.", '岐阜への辻', 'Gifu crossroads', '本陣の旗を守って退く旗奉行の備', "The banner officer's unit retreating with the colors", '岐阜への辻で秀信の旗奉行の備を討て', "Defeat the banner officer's unit at the Gifu crossroads", '旗奉行', '旗を倒すな。殿様の旗は城まで持ち帰る！', 'Do not let the banner fall. We take it home to the castle!', [['旗奉行の備', 'Banner officers', 'S3A10', 0, 'hunt'], ['旗奉行の鉄砲', 'Banner gunners', 'S1A3G5', -0.6, 'hunt']], 75, ...(K1225KW5_OFF ? [] : [[[15, '旗奉行', '旗を守れ。馬廻の者は辻へ戻れ！', 'Guard the banner! Bodyguards, back to the crossroads!', [['旗を守る馬廻', 'Banner bodyguards', 'S3A6', 0.6, 'hunt']], 'whenClear']]])],   // 12/25 15:55 UTC クラウド 河田の持ち主（K1497・act bot --mobile 1533〜1545 で終いの旗奉行の段が二十六〜四十秒で明ける回が多い）：旗の周りの二組を崩した時か十五秒目に、旗を守りに戻る馬廻九人（capKeep）。刻限は七十五秒のまま（?k1225kw5=0 で前）
  ]),
  k03_gifu: rows([
    ['池田輝政', '七曲りの坂から城兵が石を落とすぞ', 'The garrison is dropping stones from the winding slope.', '七曲りの坂', 'Winding slope', '坂の上から迎え撃つ岐阜の城兵', 'Gifu defenders striking down from the slope', '七曲りの坂を守る城兵を押し上げて討て', 'Push up the slope and cut down its defenders', '城兵', '坂を登らせるな。石を落とせ！', "Don't let them climb. Drop the stones!", [['坂の城兵', 'Slope defenders', 'S2A10G2'], ['坂の槍組', 'Slope spearmen', 'S2A8', 0.5]]],
    ['福島正則', '水の手の門が空いておる。討って出るぞ', 'The water-gate is open. They are sallying out.', '水の手の門', 'Water gate', '水の手から討って出た城兵', 'Defenders sallying out of the water gate', '水の手の門から出た城兵を押し返せ', 'Push back the defenders who came out of the water gate', '城兵', '水の手を守れ。水を断たれれば終わりじゃ！', 'Hold the water gate. If the water is cut, we are finished!', [['水の手の城兵', 'Water-gate defenders', 'S2A10', -0.5]]],
    ['池田輝政', '二の丸の門が見えた。ここを破れば天守じゃ', 'The Ninomaru gate is in sight. Break it and the keep is ours.', '二の丸の門', 'Ninomaru gate', '本丸への退き口を塞ぐ城兵', 'Defenders blocking the way back to the main bailey', '二の丸の門で退き口を塞ぐ城兵を討て', 'Cut down the defenders blocking the Ninomaru gate', '城兵', '門を閉ざせ。殿様が本丸にお入りになるまで！', 'Bar the gate until our lord is inside the keep!', [['二の丸の門兵', 'Ninomaru gate guards', 'S3A10G3', 0, 'hunt'], ['門脇の槍組', 'Gate-side spearmen', 'S2A8', 0.6, 'hunt']]],   // 11/28 18:45 UTC クラウド岐阜城：門兵を崩すと新手が尾根の反対の端に湧き、本人が七十五歩を行き来して刻限（act bot 8本とも〔済〕無し）→ 本人へ寄せて来る組に（新手も同じ印を継ぐ）
  ]),
  k04_kuisegawa: rows([
    ['井伊直政', '川の向こうから宇喜多の殿がまた出て来た。浅瀬で受けよ', 'The Ukita rearguard is out across the river again. Meet them in the shallows.', '浅瀬の殿', 'Shallows rearguard', '杭瀬川の浅瀬で追う者を止める殿', 'A rearguard checking pursuers in the Kuise shallows', '杭瀬川の浅瀬で追手を止める殿を討て', 'Cut down the rearguard in the Kuise shallows', '殿の侍', '浅瀬で止めよ。本陣まで追わせるな！', "Stop them in the shallows. Don't let them reach the camp!", [['浅瀬の殿', 'Shallows rearguard', 'S2A9G2'], ['浅瀬の鉄砲', 'Shallows gunners', 'S1A3G5', 0.5]]],
    // 11/29 09:50 UTC クラウド 杭瀬川の持ち主（K658「全部15分・出来事ごとに達成」）：08:10・09:05 の黙る間の直しで act bot が 430〜550秒に縮んだ→史実の続きを二段（討たれた野一色頼母の旗を取り返す・大垣城の外の福原長堯の物見を払う）。待つ秒は延ばさず、字とボタンは足さず、英語つき
    ['中村の侍', '頼母殿の旗が宇喜多の手に渡った。取り返さねば中村の名折れじゃ', "Lord Tanomo's banner is in Ukita hands. We must take it back, or the Nakamura name is shamed.", '頼母の旗', "Tanomo's banner", '討たれた野一色頼母の旗を持ち帰る宇喜多の組', "An Ukita squad carrying off the fallen Noishiki Tanomo's banner", '頼母の旗を持ち帰る宇喜多の組を討て', "Cut down the Ukita squad carrying off Tanomo's banner", '宇喜多の侍', '中村の家老の旗じゃ。大垣まで持ち帰れ！', "The Nakamura elder's banner! Carry it back to Ogaki!", [['旗を持つ組', 'Banner carriers', 'S2A8', 0, 'hunt'], ['旗の脇の鉄砲', 'Gunners by the banner', 'S1A3G3', 0.5, 'hunt']], 0,
      [[10, '中村の侍', '旗を受け取りに、川の向こうから宇喜多の新手が来るぞ！', 'Fresh Ukita men are crossing to take the banner!', [['旗の迎えの槍組', 'Banner escort spearmen', 'S2A9', -0.6, 'hunt']]]]],
    ['井伊直政', '大垣の城の外に、福原の物見が残っておる。こちらの数を数えておるぞ', "Fukuhara's scouts are still outside Ogaki Castle, counting our numbers.", '大垣の物見', 'Ogaki scouts', '城の外の堤に残った福原長堯の物見の組', "Fukuhara Nagataka's scouts left on the embankment outside the castle", '大垣の城の外に残る福原の物見を払え', "Drive off Fukuhara's scouts outside Ogaki Castle", '福原の侍', '東の数を見届けて城へ戻る。それまで退くな！', "We see their numbers, then return to the castle. Don't fall back until then!", [['福原の物見', "Fukuhara's scouts", 'S2A8G2', -0.4, 'hunt'], ['堤の槍組', 'Embankment spearmen', 'S1A8', 0.6, 'hunt']], 0,
      [[10, '井伊の侍', '城の門が開いた。物見を迎えに城兵が出て来るぞ！', 'The castle gate is open. Troops are coming out to bring the scouts in!', [['大垣の城兵', 'Ogaki garrison', 'S2A8G3', 0.3, 'hunt']]]]],
    // 11/29 10:15 UTC 同（K658）：史実で刈田の囮を率いた蒲生郷舎（備中）の手は、左近と共に大垣へ最後に退いた。その殿を一段（旗は石田）
    ['有馬豊氏', '刈田の囮を率いた蒲生備中が、まだ堤の上で兵をまとめておる', 'Gamo Bitchu, who led the rice-field decoys, is still gathering his men on the embankment.', '蒲生備中の殿', "Gamo Bitchu's rearguard", '刈田の囮を率いて最後に大垣へ退く蒲生郷舎の手', 'Gamo Satoie, leader of the decoys, last to fall back to Ogaki', '堤の上で退く蒲生備中の手を崩せ', "Break Gamo Bitchu's men on the embankment", '蒲生の侍', '左近殿は城へ入られた。我らが最後じゃ、背を見せるな！', 'Lord Sakon is inside the castle. We are the last. Do not show your backs!', [['蒲生の殿', 'Gamo rearguard', 'S2A9G2', 0, 'hunt', 'ishida'], ['蒲生の槍組', 'Gamo spearmen', 'S1A6', -0.5, 'hunt', 'ishida']], 0,
      [[10, '有馬の侍', '堤の陰から蒲生の鉄砲が来るぞ。間を詰めよ！', 'Gamo guns from behind the embankment. Close in!', [['堤の陰の鉄砲', 'Embankment gunners', 'S1A3G4', 0.6, 'hunt', 'ishida']]]]],
  ]),
  k05_ueda: rows([
    // 12/24 06 UTC クラウド 上田の持ち主（act bot --mobile 0605：段「神川の伏兵」の川際の伏兵が hunt 無し＝構えたまま、西岸の (-48,10)・本人の百八十九m 先に立ち七十秒来ず、
    //   366〜506秒の百四十秒 本人の討ち0）→ 川際の伏兵も本人へ寄せる hunt（数・強さ・向きは同じ・k02 の町口の鉄砲組と同じ直し）
    ['榊原康政', '神川の際の草むらが揺れる。真田の伏せじゃ', 'The grass by the Kami river is moving. A Sanada ambush.', '神川の伏兵', 'Kami river ambush', '神川の草むらに伏せた真田の手', 'Sanada men hidden in the reeds by the Kami river', '神川の草むらに伏せた真田勢を払え', 'Clear the Sanada troops hiding in the reeds', '真田の侍', '川を渡らせてから挟め。まだ撃つな！', "Let them cross, then pinch them. Don't fire yet!", [['川際の伏兵', 'Riverbank ambushers', 'S2A8G4', 0.4, 'hunt'], ['草むらの槍組', 'Reed spearmen', 'S2A8', -0.5, 'hunt']], 45],
  ]),
  k08_osaka_kizu: rows([
    // 櫓の鉄砲は持ち場から撃ち、槍組が迎え撃つ。鉄砲まで本人を追うと至近距離に固まり連続で撃たれる。
    ['蜂須賀至鎮', '堤の櫓から砲が来る。まず櫓の下を取れ', 'Cannon fire from the embankment tower. Take the foot of it first.', '堤の櫓', 'Embankment tower', '川の岸の櫓に籠もる豊臣の守兵', 'Toyotomi defenders in the tower on the bank', '岸の櫓に籠もる守兵を追い落とせ', 'Drive the defenders out of the bank tower', '守兵', '櫓を渡すな。上から撃ち下ろせ！', 'Do not give up the tower. Fire down from above!', [['櫓の守兵', 'Tower defenders', 'S1A4G7', 0], ['櫓の槍組', 'Tower spearmen', 'S2A8', 0.5, 'hunt']], 20],
    // 11/28 22:20 UTC 同（K582）：hunt の後も 22:13 の act bot --mobile 3本に一本〔失〕（二十二人を26秒で六割崩せず）→ 博労淵と同じくこの段だけ32秒（数・強さは同じ）
    // 11/28 21:20 UTC クラウド 木津川口（徳川編）の持ち主（K582）：岸の櫓が 20:00・21:04 の act bot に一度ずつ〔失〕（櫓の守兵・槍組が hunt 無しで離れて撃ち、26秒で六割崩せず）→ 火薬の蔵と同じく両組を本人へ向ける（数・強さは同じ）
    // 11/28 10:55 UTC クラウド 木津川口（徳川編）の持ち主（K582）：蔵の脇の鉄砲（向き0.5・hunt 無し）が離れて撃ち続け、26秒で六割崩せず〔失〕2/3（1043 の act bot 3本）→ 脇の鉄砲も本人へ向ける（数・強さは同じ）
    ['浅野長晟', '砦の内に火薬の蔵がある。人を出して守っておる', 'There is a powder store in the fort. They are guarding it.', '火薬の蔵', 'Powder store', '蔵を守る砦の兵', 'Fort troops guarding the store', '火薬の蔵を守る砦の兵を討て', 'Cut down the fort troops guarding the powder store', '砦の侍', '蔵だけは守れ。燃えれば砦も終わりじゃ！', 'Guard the store at all costs. If it burns, the fort is done!', [['蔵の守り', 'Store guards', 'S1A6', 0, 'hunt'], ['蔵の脇の鉄砲', 'Gunners beside the store', 'S1A4G2', 0.5, 'hunt']], 20],   // 11/28 22:25 UTC 同（K582）：22:17 の act bot 3本に一本〔失〕→ 堤の櫓と同じくこの段だけ32秒
    ['蜂須賀至鎮', '川口の船が戻って来る。岸で受けよ', 'Boats are coming back to the river mouth. Meet them on the bank.', '川口の船手', 'River-mouth boatmen', '船で戻って岸へ上がる豊臣の兵', 'Toyotomi troops landing from boats', '岸へ上がる豊臣の船手を水際で討て', 'Cut down the landing boat troops at the water line', '船手の侍', '岸へ上げよ。砦を取り返す！', 'Land them. We take the fort back!', [['船手の槍組', 'Boat-borne spearmen', 'S2A10', -0.4], ['船手の鉄砲', 'Boat gunners', 'S1A3G5', 0.5]]],
  ]),
  // 11/28 21:05 UTC クラウド k13_domyoji の持ち主：hunt の後も act bot 3本に1本〔失〕（二十三人の六割を45秒で崩せない・鉄砲組は竹の陰から撃って寄り切らない）→ この段だけ刻限60秒（数と強さは同じ・煙の中の殿の70秒と同じ型）
  // 11/28 18:20 UTC クラウド k13_domyoji の持ち主：act bot 5本に2本、竹林の段が〔失〕＝竹林の槍組（十人・hunt 無し）が一人も寄らず六割崩せず → 槍組も本人へ向ける（数と強さは同じ）
  // 11/28 17:00 UTC クラウド k13_domyoji の持ち主：刻限45秒（tokugawa_more.js）の後、裾の槍組・竹林の鉄砲組が離れて〔失〕（act bot 3本に一度ずつ）→ 本人へ向ける（hunt・数と強さは同じ）
  k13_domyoji: rows([
    // 裾の槍組は寄せても四十五秒で崩し切れないことがある。敵を討つ時間を確保する。
    ['水野勝成', '小松山の下の道に、薄田の兵が残っておる', "Susukida's men remain on the road below Mount Komatsu.", '小松山の裾', 'Foot of Mount Komatsu', '山の下の道を塞ぐ豊臣の槍', 'Toyotomi spears blocking the road below the hill', '小松山の裾の道を塞ぐ槍組を討て', 'Cut down the spearmen blocking the road at the foot of the hill', '豊臣の侍', '山の上の者を孤立させるな。道を開けておけ！', "Don't let the men on the hill be cut off. Keep the road open!", [['裾の槍組', 'Foothill spearmen', 'S2A10', 0.3, 'hunt']], 45],
    ['伊達政宗', '後藤の組の鉄砲がまだ残っておる。竹の陰じゃ', "Some of Goto's gunners remain, behind the bamboo.", '竹の陰の鉄砲', 'Gunners in the bamboo', '竹林から撃つ後藤の鉄砲組', "Goto's gunners firing from a bamboo thicket", '竹林から撃つ鉄砲組を討て', 'Cut down the gunners firing from the bamboo', '後藤の足軽', '竹の陰から狙え。又兵衛様の仇を！', 'Aim from the bamboo. For Lord Matabei!', [['竹林の鉄砲組', 'Bamboo gunners', 'S1A4G8', -0.4, 'hunt'], ['竹林の槍組', 'Bamboo spearmen', 'S2A8', 0.5, 'hunt']], 60],
    ['本多忠政', '薄田の旗本が討ち死にを覚悟で向かって来る', "Susukida's guards are charging, resolved to die.", '薄田の旗本', "Susukida's guards", '討ち死にを覚悟で返す薄田隼人の旗本', 'Guards of Susukida Hayato turning back to die fighting', '返して来た薄田隼人の旗本を討て', 'Cut down Susukida Hayato\'s guards as they turn back', '薄田の侍', '主の前で死ぬ。者ども続け！', 'We die before our lord. Follow me!', [['薄田の旗本', "Susukida's guards", 'S3A10', 0, 'hunt'], ['薄田の手槍', "Susukida's spears", 'S2A8', 0.6, 'hunt']], 45],
    ['水野勝成', '日が傾く。道明寺の村へ退く者を追え', 'The sun is sinking. Chase those withdrawing to Domyoji village.', '道明寺の村口', 'Domyoji village gate', '村へ退く豊臣の殿', 'Toyotomi rearguard falling back into the village', '道明寺の村口で豊臣の殿を討て', 'Cut down the Toyotomi rearguard at the village entrance', '豊臣の殿', '村へ入れ。小松山の仇は明日じゃ！', 'Into the village. Revenge for Mount Komatsu is tomorrow!', [['村口の殿', 'Village rearguard', 'S2A10G2', 0.2, 'hunt']]],
  ]),
  // 11/28 20:55 UTC クラウド八尾の持ち主（K582）：act bot --mobile 907秒で続きの五段が五つとも〔失〕（寄せた組が遠くで味方と組み合い本人へ来ず45秒で六割崩せない）→ 道明寺・今福と同じく本人へ向ける（hunt・数と強さは同じ）
  // 12/19 16:40 UTC クラウド八尾の持ち主（天王寺の関所 段4：木村の討死の後の続きの三段が二十一〜二十五人ずつで本人の百m 内の敵 8〜24）：三段とも三十人ほどのまとまりに（刻限・強さは同じ・?k1219tm=0 で前）
  k14_yao_wakae: rows([
    ['藤堂高虎', '堤の上に長宗我部の兵が残っておる', "Chosokabe men remain on the embankment.", '八尾の堤', 'Yao embankment', '堤から鉄砲を撃つ長宗我部勢', 'Chosokabe troops firing from the embankment', '堤から撃つ長宗我部の組を追い落とせ', 'Drive the Chosokabe squads off the embankment', '長宗我部の侍', '堤を取らせるな。土佐者の意地を見せよ！', "Don't let them take the bank. Show Tosa pride!", [['堤の鉄砲組', 'Embankment gunners', K1219TM ? 'S1A4G7' : 'S1A8G7', 0, 'hunt'], ['堤の槍組', 'Embankment spearmen', K1219TM ? 'S2A10' : 'S2A14', 0.5, 'hunt']]],
    // 11/28 クラウド八尾の持ち主（K658・本物らしさ）：木村重成の討死の後に「重成様に続け」「木村の旗本の最後の突き」が来ていた（死んだ将の手が討って出る＝史実と逆）→
    //   『大坂御陣覚書』『難波戦記』の討死の後の出来事に替えた＝木村主計宗明が若江の残兵をまとめて大坂へ退く殿／八尾で長宗我部の陣にいた増田盛次（長盛の子）が退かずに斬り込み、藤堂勢に討たれた
    ['井伊直孝', '木村主計が残る兵をまとめて大坂へ退くぞ。殿を崩せ', 'Kimura Muneaki is gathering the survivors and falling back to Osaka. Break his rearguard.', '木村主計の退き口', "Kimura Muneaki's withdrawal", '重成の討死の後、残兵をまとめて退く木村宗明の殿', "Kimura Muneaki's rearguard covering the survivors after Shigenari's death", '大坂へ退く木村主計の殿を押し崩せ', "Break Kimura Muneaki's rearguard as it falls back to Osaka", '木村の侍', '長門守様の兵を一人でも多く城へ帰せ！', "Get as many of our lord's men back to the castle as we can!", [['木村主計の殿', "Muneaki's rearguard", K1219TM ? 'S2A12' : 'S2A16', 0, 'hunt'], ['殿の鉄砲', 'Rearguard gunners', K1219TM ? 'S1A3G5' : 'S1A6G5', -0.5, 'hunt']]],
    ['藤堂高虎', '長宗我部の陣にいた増田盛次が、退かずに斬り込んで来る。腰を据えよ', 'Mashita Moritsugu, with the Chosokabe, is charging in instead of retreating. Stand firm.', '増田盛次の斬り込み', "Mashita Moritsugu's charge", '父の長盛と分かれて大坂に入り、八尾で退かずに返す増田盛次の組', 'Mashita Moritsugu, who broke with his father to join Osaka, turning back at Yao', '斬り込んで来る増田盛次の組を討て', "Cut down Mashita Moritsugu's charging band", '増田の侍', '退くは恥。ここで討ち死にじゃ！', 'Retreat is shame. We die here!', [['増田盛次の組', "Masuda's band", K1219TM ? 'S3A10' : 'S3A14', 0, 'hunt'], ['増田の鉄砲', "Masuda's gunners", K1219TM ? 'S1A3G4' : 'S1A6G4', 0.6, 'hunt']]],
  ]),
  // 佐和山（1600/9/18）：本丸の自害の後、搦手と湖の口へ逃れる者・残る侍屋敷の兵を追う（ほかの係の手本 k04 と同じ型）
  k07_sawayama: rows(k07m2([
    ['小早川の侍', '天守が燃えるぞ。搦手の道へ逃れる者がおる', 'The keep is burning. Some are slipping out by the rear path.', '搦手の道', 'Rear path', '搦手から山を下りて逃れる石田の兵', 'Ishida troops fleeing down the mountain by the rear path', '搦手から逃れる石田の兵を止めよ', 'Stop the Ishida troops fleeing by the rear path', '石田の侍', '殿に続け、搦手から落ちよ！', 'Follow our lord, out by the rear path!', [['搦手の落ち手', 'Rear-path fugitives', 'S2A10', 0, 'hunt']], 55],   // 11/28 23:05 UTC クラウド佐和山の持ち主（K582）：act bot --mobile --q=mem=4 3本に一本〔失〕（42秒で崩しきれず）→ 湖岸と同じくこの段だけ55秒
    ['田中吉政', '山の麓の侍屋敷に、まだ兵が籠もっておる', 'Men are still holed up in the samurai houses at the foot of the hill.', '麓の侍屋敷', 'Samurai houses at the foot', '屋敷の塀の内から撃つ城下の兵', 'Troops firing from inside the house walls', '麓の侍屋敷に籠もる兵を討ち払え', 'Clear out the troops holed up in the foot-hill houses', '城下の侍', '屋敷を枕に討ち死にじゃ！', 'We die in these houses!', [['屋敷の籠もり', 'House garrison', 'S1A6G5', 0.6, 'hunt']], 55],   // 同：塀の内の鉄砲組まで42秒で届かず〔失〕→ 55秒
    ['小早川の侍', '湖の口に舟が着いておる。乗せるな', 'Boats are at the lakeside. Do not let them embark.', '湖の舟入り', 'Lakeside boat landing', '舟で湖を渡ろうとする残兵', 'Remnants trying to cross the lake by boat', '舟に乗ろうとする残兵を湖の岸で止めよ', 'Stop the remnants trying to board boats on the shore', '石田の侍', '舟を出せ、琵琶湖を渡れ！', 'Push off the boats, cross the lake!', [['湖岸の残兵', 'Lakeshore remnants', 'S2A8G2', 0.4, 'hunt']], 55],   // 11/28 22:55 UTC クラウド佐和山の持ち主（K582 act bot --mobile --q=mem=4 833秒）：残兵が向き0.9（本人の横の湖の側）から出て42秒で着かず〔失〕→ 向き0.4・この段だけ55秒
  ]), { faction: 'ishida', flag: 'ishida', dmg: 0.14, limit: 42, noRefill: true, ownTick: true, foeKeep: 14 }),   // 佐和山は戦の更新で段を進めるため、続きの段も二重に進めない。
  //   12/05 20:55 UTC クラウド佐和山の持ち主（K582 act bot --mobile 937秒＝目安の倍・続きの五段で百八十五秒）：五段→三段（搦手・麓の侍屋敷・湖の舟入り）。長浜への殿と最後の手は佐和山の外の話で、筋に要らない
  //   // 11/26 佐和山は元の段が長く（811秒）、続きの段は一つ42秒まで（act bot の1080秒に収める）
  //   11/28 09:55 UTC クラウド佐和山の持ち主（K582 act bot --mobile 足跡）：続きの五段で敵が新手の湧きのまま本人から二十五〜七十m 先で逃げ、五段で本人の討ち取り1・二百四十秒（全886〜913秒）
  //   → 樫井・今福と同じく湧きを止め（noRefill）、寄せる組を本人へ向ける（hunt）
  // 樫井（1615/4/29）：塙・淡輪を討った後、大野治房の本隊は貝塚から退いた。残る手（先手の落ち武者・樫井の村の鉄砲・浜の道の殿）を、敵を軽く・段ごとに休みを入れて払う
  // 11/26 クラウドさ：樫井は自分で depthTick を呼ばない（真田丸の写しの ownTick が付いて続きの段が進まず、act bot が千八十秒で時切れ）＝ownTick を外した
  k12_kashii: rows([
    ['浅野の侍', '塙は討たれた。だが八丁畷の脇の田に、散った先手がまだおる', 'Hanawa is dead. But scattered vanguard men remain in the paddies beside Hachichonawate.', '田に散った先手', 'Scattered vanguard', '八丁畷の脇の田に散った塙の兵', "Hanawa's men scattered in the paddies by the road", '田に散った塙の先手を払え', "Clear Hanawa's scattered vanguard from the paddies", '塙の足軽', 'まだ終わらぬ。田の畦から突け！', 'It is not over. Strike from the paddy banks!', [['田の先手', 'Paddy vanguard', 'S2A8', 0, 'hunt'], ['畦の槍組', 'Paddy-bank spearmen', 'A6', 0.5, 'hunt']]],
    ['上田宗箇', '村の家の陰から鉄砲じゃ。伏せて詰めよ', 'Guns from behind the village houses. Keep low and close in.', '村の家の鉄砲', 'Village-house guns', '樫井の家の陰から撃つ豊臣の鉄砲', 'Toyotomi guns firing from behind Kashii houses', '家の陰から撃つ豊臣の鉄砲を払え', 'Drive off the Toyotomi guns behind the houses', '豊臣の鉄砲頭', '近づけるな、撃て！', 'Keep them off. Fire!', [['家の陰の鉄砲', 'Guns behind the houses', 'A4G5', 0, 'hunt'], ['家の陰の槍組', 'Spearmen behind the houses', 'S1A6', -0.5, 'hunt']]],
    ['浅野長晟', '浜へ抜ける道に、淡輪の手の殿が残っておる', "Awa's rearguard remains on the road to the shore.", '浜の道の殿', 'Shore-road rearguard', '浜の道を退く淡輪の手の殿', "Awa's rearguard withdrawing along the shore road", '浜の道を退く淡輪の殿を追え', "Chase Awa's rearguard on the shore road", '淡輪の兵', '殿は我らが務める。通すな！', 'We hold the rear. Let none pass!', [['浜の殿', 'Shore rearguard', 'S1A5', -0.5, 'hunt'], ['浜の道の槍組', 'Shore-road spearmen', 'S1A5', 0.5, 'hunt']]],
    ['上田宗箇', '貝塚の方で土煙じゃ。治房の物見が来ておる', "Dust toward Kaizuka. Haruhusa's scouts have come.", '貝塚の物見', 'Kaizuka scouts', '貝塚から様子を見に来た大野の物見', "Ono scouts come from Kaizuka to look", '貝塚から来た大野の物見を追い返せ', 'Turn back the Ono scouts from Kaizuka', '大野の物見', '塙が討たれたと。退け、退け！', 'Hanawa is dead. Fall back!', [['大野の物見', 'Ono scouts', 'C3A6', 0, 'hunt']]],
    ['浅野長晟', '日が高い。樫井の村を固めて、紀州の道を開けよ', 'The sun is high. Secure Kashii village and open the Kii road.', '村の北の残党', 'Northern stragglers', '村の北の口に残った豊臣の兵', 'Toyotomi men left at the north gate', '村の北の口に残った兵を払え', 'Clear the men left at the north gate', '豊臣の足軽', 'ここを抜かれては国へ帰れぬ！', 'If we lose this we cannot get home!', [['北口の残党', 'North gate stragglers', 'S2A8', 0, 'hunt'], ['北口の鉄砲', 'North gate gunners', 'A2G4', 0.5, 'hunt']], 60], // 北口の残兵を払う時間を確保する。
  // 前の敵を追って移動した後は、次の敵もその時の本人の近くへ寄せる。
  ], { faction: 'toyotomi', flag: 'toyotomi', dmg: 0.1, limit: 45, restDur: 3, noRefill: true, followPlayer: true, timeoutWin: true, timeoutFlee: true }),   // 12/05 12:20 UTC クラウド 樫井の持ち主（K582）：続きの五段が八十〜九十五秒（休み六秒×五）→ 八尾と同じく休み三秒   // 12/05 08:05 UTC クラウド 樫井の持ち主（K582 一戦4〜7分）：act bot --mobile 741秒で倒れた＝刻限75秒で〔失〕になった家の陰の鉄砲・浜の殿が残って撃ち続け、次の段の大野の物見と重なった（723〜728秒の傷が三つの組から）。続きの五段で三百七十秒 → 上田・八尾・道明寺と同じく、刻が来たら残りは崩れて退いて済み（史実でも塙の討死の後、治房の手は貝塚から大坂へ引いた）・一つ45秒（北口は60秒）。数と強さは変えない
   // 11/28 K582：続きの五段が一つ百秒の刻限まで続き全894秒（act bot）→ 一つ18秒まで（4〜7分に収める）
  //   11/28 05時 K652（十分ほど）：18秒では倒しきれず三段が〔失〕。百秒まで延びた元は b_depth の新手の湧き（一段で四十人倒すまで足す）→ 湧きを止め（noRefill）、寄せる組を少し厚くし、刻限75秒（60秒では act bot 四本に一本、浜の殿で〔失〕）。浜の殿は一つの組が75秒でも崩れきらない回があり、左右二つの組に分けた
  // 真田丸（1614/12/4〜）：竹束の陣へ戻った後の冬の陣の続き。①城の内の火薬の爆ぜ（石川康勝の陣）を内応と見た井伊・越前の衆が八丁目口へ寄せ、
  //   打って出た真田の槍に追われる ②力攻めを止めて仕寄せ（竹束と塹壕）を掘る人足を、丸から出た鉄砲から守る ③城方の夜討ち（12/16 本町橋の塙団右衛門）。
  //   win は毎コマ位置の条件で呼ばれるので、条件の後の締め（winEnd）に足す。丸の内の兵（ほめられた塀の撃ち手）は退かせない（onStart）。
  //   敵は丸から遠い東・西の野から寄せる（丸の内の兵の足元から出すと塀の内に閉じこもる）。前田編（b_osaka.js の写し）には足さない
  k11_sanadamaru: rows([
    ['山崎長徳', '城の内で火薬が爆ぜた！　井伊と越前の衆が内応の合図と見て、八丁目口へ押し寄せたぞ', 'Powder exploded inside the castle! The Ii and Echizen men took it for a signal of betrayal and rushed the Hatchome gate.', '八丁目口の退き', 'Hatchome gate retreat', '退く井伊・越前の衆を追って出た真田の槍', 'Sanada spearmen chasing the retreating Ii and Echizen troops', '東から退く味方を追う真田の槍を払え', 'Beat back the Sanada spears chasing our men from the east', '真田の侍', '退く者を追え。一人も帰すな！', 'Chase them down. Let none get away!', [['追い討ちの槍組', 'Pursuing spearmen', 'S2A10', 0], ['追い討ちの鉄砲', 'Pursuing gunners', 'S1A3G4', 0.4]]],
    ['使番', '大御所様の下知：力攻めは止めよ。竹束を並べ、仕寄せを掘って寄せる。人足を守れ', 'Orders from the retired shogun: no more frontal assaults. Line up bamboo shields and dig siege trenches. Guard the laborers.', '仕寄せの人足', 'Trench diggers', '仕寄せを掘る人足を狙って丸から出た鉄砲組', 'Gunners sent out from the fort to pick off the trench diggers', '仕寄せを掘る人足を狙う鉄砲組を討て', 'Cut down the gunners shooting at the trench diggers', '真田の足軽', '掘らせるな。竹束の陰の人足を撃て！', "Don't let them dig. Shoot the laborers behind the shields!", [['人足狙いの鉄砲組', 'Gunners hunting diggers', 'S1A4G7', 0], ['鉄砲組の槍', 'Gunners\' spearmen', 'S2A6', -0.5, 'hunt']]],
    ['山崎長徳', '本町橋で塙団右衛門が蜂須賀の陣へ夜討ちをかけたと。こちらの陣にも来るぞ。篝火を絶やすな', "Ban Dan'emon has raided the Hachisuka camp at Honmachi bridge by night. They will come for us too. Keep the fires lit.", '城方の夜討ち', 'Night raid', '竹束の陣に火をかけに来た城方の組', 'Castle troops coming to set our camp on fire', '竹束の陣へ夜討ちに来た城方の組を討て', 'Cut down the castle troops raiding our camp by night', '城方の侍', '夜討ちじゃ。陣に火をかけよ！', 'A night raid! Set their camp ablaze!', [['夜討ちの組', 'Night raiders', 'S3A10', 0], ['夜討ちの火付け', 'Fire raiders', 'S1A6', 0.5]]],
  ], { faction: 'toyotomi', flag: 'toyotomi', ownTick: true, dmg: 0.18, key: 'winEnd', limit: /[?&]k11more24=0/.test(globalThis.location?.search || '') ? 32 : 24, restDur: 3, timeoutWin: true, timeoutFlee: true, noRefill: true, followPlayer: true,
    // 12/05 21:20 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 2048・2055 六本・戦 494〜640秒）：続きの三段と休みがまだ百〜百三十秒 → 天王寺・岡山（二十二秒）と同じく一段 三十二→二十四秒（数・強さは同じ・?k11more24=0 で前）
    // 12/05 20:15 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 1959 三本・戦 497〜616秒）：竹束の陣に着いてから続きの三段と間の休みで百十〜百四十秒
    //   （一段 10〜46秒・休み 6〜8秒）→ 樫井・天王寺と同じく、刻限 四十五→三十二秒・休み三秒・刻が来たら残りは崩れて退き済み（敵の数・強さは同じ）
    // 11/28 06時 K582：続きの三段が新手の湧きで一つ百秒の刻限まで続き全804秒（act bot --mobile）→ 樫井と同じく湧きを止め刻限75秒
    // 11/28 07:50 UTC 真田丸の一時間の持ち主：湧き止めの後も act bot --mobile 626秒（続きの三段で150秒・二段目が64秒）→ 刻限 七十五→五十五秒
    // 11/29 06:30 UTC 真田丸の一時間の持ち主：act bot --mobile 三本の一本が622秒（③が170秒の回・続きの三段で148秒）→ 刻限 五十五→四十五秒（敵は弱めない・段は残す）
    only: (rt) => rt.def?.key === 'k11_sanadamaru',
    // 12/23 12:40 UTC クラウド 真田丸の一時間の持ち主（_k11_edge.mjs・act bot --mobile 描かず 511〜515秒）：刻切れの「崩れて退く」が本人から離れる向きで、
    //   本人の北に居た「人足狙いの鉄砲組」が南の寄せ手の後ろへ逃げ、戦場の端 240 の外 (51,240) へ出た → 真田の兵は丸の近い方の口（東・西）へ逃げ帰る（?k11tdir=0 で前）
    ...(/[?&]k11tdir=0\b/.test(globalThis.location?.search || '') ? {} : { timeoutDir: (rt, c) => ({ x: (c.x < 0 ? -40 : 40) - c.x, z: -10 - c.z }) }),
    // 竹束の陣に着いた＝⑦は済み（右上の⑦に印）。段を 8 にして、⑦の退きの仕組み（追いの槍・柵から遠くの組を丸へ引く）を止める
    onStart: (rt) => { const F = rt.flags; F.step = 8; F.returned = true; },
    // 東（八丁目口）→ 北西（丸の西の口）→ 西（本町橋）の野から。丸の柵の外 20 より内へは出さない
    dirs: [Math.PI / 2, -Math.PI * 0.75, -Math.PI / 2],
    // 戦場の端で迎えても、隊列ごと場外に出て戻れなくならないよう余白を残す。
    fromAt: (rt, P, d) => {
      const lim = (rt.world?.def?.moveLim || 240) - 40;
      const x = Math.max(-lim, Math.min(lim, P.x + Math.sin(d) * 44));
      const z = Math.max(40, Math.min(lim, P.z + Math.cos(d) * 44));
      return { x, z };
    } }),
  // K674（11/26 クラウドす）：天王寺・岡山を10任務に。毛利の殿を破った後・茶臼山の旗の前に二段（勝永が城へ退く道で、四天王寺へ逃げ込んだ者と惣構えの口の殿）。
  //   史実：信繁の討死の後、天王寺口の豊臣方は総崩れで城へ退き、越前の松平忠直勢が一番に城へ乗り込んだ。物見の段（11/13 kaito「やめる」）は戻さない
  k15_tennoji_okayama: rows([
    ['使番', '毛利の殿は崩れた。四天王寺の境内へ、豊臣の兵が逃げ込んだぞ', "Mori's rearguard has broken. Toyotomi men have fled into the Shitennoji grounds.", '四天王寺の境内', 'Shitennoji grounds', '石の鳥居の陰で返す豊臣の兵', 'Toyotomi men turning to fight by the stone torii', '四天王寺の石の鳥居で、逃げ込んだ豊臣の兵を討て', 'Cut down the Toyotomi men who fled to the stone torii of Shitennoji', '豊臣の侍', '寺を背に、ここで死ぬぞ！', 'Backs to the temple. We die here!', [['鳥居の豊臣の兵', 'Torii holdouts', 'S2A8', Math.PI], ['境内の鉄砲', 'Temple-ground gunners', 'S1A2G4', 2.6]]],
    ['松平忠直', '越前の者ども、城へ一番に乗り込むぞ。遅れるな', "Men of Echizen, we will be first into the castle. Don't fall behind!", '惣構えの口', 'Outer-wall gate', '城の惣構えへ退く豊臣の殿', 'Toyotomi rearguard falling back to the outer walls', '惣構えの口で、城へ退く豊臣の殿を討て', 'Cut down the Toyotomi rearguard at the outer-wall gate', '豊臣の侍', '門を閉めるまで、ここを通すな！', 'Hold them until the gate is shut!', [['惣構えの殿', 'Outer-wall rearguard', 'S2A9', Math.PI], ['惣構えの鉄砲', 'Outer-wall gunners', 'S1A2G3', -2.6]]],
  ], { faction: 'toyotomi', flag: 'toyotomi', dmg: 0.18, key: 'stage7', limit: 22, noRefill: true, restDur: 3, timeoutWin: true, timeoutFlee: true,   // 12/05 16:20 UTC クラウド k15持ち主（K582 一戦 4〜7分）：act bot 1552・1600 で一戦 489〜556秒・殿と続きの二段が百秒前後 → 一つ45→32秒・刻が来たら残りは崩れて退いて済み（樫井と同じ。数と強さは同じ）
        // 12/05 15:30 UTC クラウド k15持ち主（K582 一戦 4〜7分）：描かずの通しで殿の後の二段が四十一秒・間の休み六秒→三秒（樫井と同じ）
      // 11/29 クラウド k15持ち主（K582）：刻限も新手の止めも無く、携帯の通しで四天王寺・惣構えの二段が450秒から600秒を越えても続いた→道明寺と同じ四十五秒・新手なし
      // 12/05 19:10 UTC クラウド k15持ち主（一戦 4〜7分）：act bot 1901 三本で一戦439〜460秒・続きの二段が41〜53秒→一つ32→26秒
      // 12/05 20:20 UTC クラウド k15持ち主（一戦 4〜7分）：act bot 2012 で殿＋続きの二段が七十三秒・一戦438秒→一つ26→22秒
    only: (rt) => rt.def?.key === 'k15_tennoji_okayama',
    // 殿の段（6）の確かめ（tick6s）が毎コマ stage7 を呼ぶので、段を 6.5 にして止める。続きの段が尽きたら元の stage7（茶臼山の旗）へ
    onStart: (rt) => { const F = rt.flags; F.step = 6.5; rt.unmark?.('k15'); } }),
};
// 11/28 18:50 UTC クラウド岐阜城（K582）：「二の丸の門」は寄せた門兵と槍組（二十六人）を崩せば済む段に。新手を湧かせると決めの数（四十二人）に百秒で届かず、act bot が毎回刻限まで続いた（寄せる印 hunt だけでは届かなかった・1839 の3本）
for (const r of MORE2.k03_gifu.rows) if (r.fight?.title === '二の丸の門') r.fight.noRefill = true;
// 12/25 20:10 UTC クラウド 真田丸の一時間の持ち主（K1497「達成の印が頻繁に出ると簡単すぎる」）：act bot --mobile 2000 で竹束の陣の後の続きの三段が
//   二十四・十・十八秒ごとに〔済〕を三度（侍大将の段の前）。岩石城・千石堀・河田と同じ共通の quietWin で続きの段の〔済〕は終いの段だけ、
//   信貴山・雑賀と同じ killFirst で本人が一人討つまで刻切れを延ばし、刻切れで討0 の段は印を出さない（timeoutNoMark）。敵の数と強さは同じ・?k11qw=0 で前
if (!(typeof location !== 'undefined' && /[?&]k11qw=0\b/.test(location.search || ''))) Object.assign(MORE2.k11_sanadamaru, { quietWin: true, killFirst: 50, timeoutNoMark: true });
// 12/26 06:05 UTC クラウド 真田丸の一時間の持ち主（K1497・act bot --mobile 0547：『追う真田の槍』十秒・『人足狙いの鉄砲組』十三秒で味方が崩して次へ）：
//   続きの段の敵の組は本人でない刃を三割五分に（共通の spec.npcTake）、（設楽原の nearKill は組の出る前の clearT で段が零秒で飛ぶので付けない）。敵の数・強さは同じ・?k11nt=0 で前
if (!(typeof location !== 'undefined' && /[?&]k11nt=0\b/.test(location.search || ''))) Object.assign(MORE2.k11_sanadamaru, { npcTake: 0.35 });
// 12/26 11:30 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 1113-2：『追う真田の槍』が百二十m 東に立って届く前に刻切れで崩れ、本人の足元の「持ち場」の待ちで 628→1080秒の打ち切り負け）：
//   追う槍組は本人へ寄せる hunt に（史実：退く者を追って出た槍）・待ちの間に敵が皆六十m より遠いのが八秒続けば黙って次へ（spec.heldFar・tokugawa_more.js）。数・強さは同じ・?k11hf=0 で前
if (!(typeof location !== 'undefined' && /[?&]k11hf=0\b/.test(location.search || ''))) { Object.assign(MORE2.k11_sanadamaru, { heldFar: true }); for (const r of MORE2.k11_sanadamaru.rows) for (const q of r.fight?.foes || []) if (q.name === '追い討ちの槍組') q.hunt = true; }

// 12/27 00:10 UTC クラウド 真田丸の一時間の持ち主（12/26 23:40 の探り③：act bot 2330 二本で終いの『夜討ちに来た城方の組を討て』の『夜討ちの火付け』七人が
//   段の間ずっと本人から七十〜百六十m 先に立ち、寄せずに段が締まって崩れた＝夜討ちが本人の前に来ない）：火付けの組も本人の陣へ向ける hunt（数・強さ・刻限は同じ・?k11yhunt=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k11yhunt=0\b/.test(location.search || ''))) for (const r of MORE2.k11_sanadamaru.rows) for (const f of r.fight?.foes || []) if (f.name === '夜討ちの火付け') f.hunt = true;
//   同じ回：火付けも寄せて来ると、夜討ちの組は百二十m を歩いて二十五〜三十秒目に着き、刻限二十四秒を過ぎているので本人の初めの一人で段が締まった（act bot 0014 二本・着いて二〜五秒）。
//   終いの夜討ちの段だけ刻限を四十五秒に（着いてから十五秒ほど斬り合える・killFirst の五十秒より短く K780 の六十秒の負けに掛からない・数と強さは同じ・?k11yhunt=0 で前）
if (!(typeof location !== 'undefined' && /[?&]k11yhunt=0\b/.test(location.search || ''))) for (const r of MORE2.k11_sanadamaru.rows) if (r.fight?.title === '城方の夜討ち') { r.fight.limit = 45; r.fight.max = 45; }
// 12/26 12:10 UTC クラウド 真田丸の一時間の持ち主（act bot --mobile 描かず 1201 三本の一本が 737秒〔失〕：『人足狙いの鉄砲組を討て』で本人は持ち場の印 (7,132) の上に
//   695→737秒 命100 のまま立ち、四十m 内に敵が来ず＝鉄砲組は湧いた四十余m 先に立ったまま撃たず寄らず、付きの槍（hunt）は味方に崩され、六十一秒で「持ち場の務めを果たせず」の負け）：
//   鉄砲組も本人へ寄せる hunt に（史実：人足を撃ちに丸から出た組＝竹束の陣へ寄って来る）。数・強さは同じ・?k11hg=0 で前
if (!(typeof location !== 'undefined' && /[?&]k11hg=0\b/.test(location.search || ''))) { for (const r of MORE2.k11_sanadamaru.rows) for (const q of r.fight?.foes || []) if (q.name === '人足狙いの鉄砲組') q.hunt = true; }
