// K516 英語の見張り（12/11 クラウド）：12/05 以後に main へ入った字で、?lang=en のまま日本語が残った所（織田・豊臣・徳川の全戦の描かずの通し k516_gate.mjs で拾った物）。
//   英語の時だけ i18n.js が読む。用語は docs/status/en_terms_1205.md（Ii・matchlock）。
export default [
  ['途中保存', 'Save'], ['上書きした', 'Saved'],
  ['今の段を保存する（何度でも上書き。次の出陣でこの段から続けられる）', 'Save this stage (overwrite as often as you like; your next sortie can resume from here)'],
  ['楡俣川の南岸の柳の陰へ集まる', 'Gather under the willows on the south bank of the Niremata River'],
  ['阿坂の城兵を止めよ', 'Stop the Asaka garrison'],
  ['門を閉める', 'Close the gate'], ['門を開ける', 'Open the gate'],
  ['霧の中、井伊の鉄砲衆の脇で槍を構える', "In the mist, ready your spear beside Ii's matchlock troops"],
  ['霧の中を駆け、両陣の間へ出る', 'Dash through the mist into the gap between the two armies'],
  // 開戦前の地図（intro_map.js のキャンバス）の名・旗の名（k516_intro_map_untr.mjs で拾った）
  ['三好宗渭', 'Miyoshi Soi'], ['青地茂綱', 'Aochi Shigetsuna'], ['有馬豊氏', 'Arima Toyouji'], ['蒲生郷舎', 'Gamo Satoie'],
  ['脇坂・朽木・小川・赤座', 'Wakisaka, Kutsuki, Ogawa & Akaza'], ['勝竜寺城の留守', 'Shoryuji Castle garrison'],
  // もしも編（moshimo）：賤ヶ岳の題と場所・大坂の目標・信玄の地図の名
  ['賤ヶ岳、退かない利家', 'Shizugatake: Toshiie Does Not Retreat'], ['近江国 賤ヶ岳（もしも）', 'Shizugatake, Omi (What if)'], ['賤ヶ岳（もしも）', 'Shizugatake (What if)'],
  ['毛利勝永と呼応し、天王寺口へ寄せよ', 'Together with Mori Katsunaga, advance on the Tennoji gate'], ['木下秀吉', 'Kinoshita Hideyoshi'],
  // 戦の外の画面（12/12 見張り）：戦の後の主の釦（K1211_28）・出世の道の「いまの身分」
  ['ホームに戻る', 'Return home'], ['いまの身分', 'Your rank now'],
  // 戦の中の持ち替えの釦（touch.js・12/12 見張り）
  ['槍へ', 'To spear'], ['刀へ', 'To sword'], ['鉄砲へ', 'To gun'], ['弓へ', 'To bow'], ['持替', 'Switch'],
  // 戦の中の任務の一行（12/12 見張り・k516_mission_fit.mjs）：日本語が残った任務 22 と、PAT で作られて長かった 3 つ
  ['土手の上から対岸の一条勢を確かめ、渡れる浅瀬を探す', 'From the bank, scout the Ichijo force across the river; find a ford'],
  ['茶臼山へ退く道で、本多忠勝・大久保の手から信長の馬廻を守れ', 'On the Chausuyama road, guard Nobunaga\'s horse guard from Honda and Okubo'],
  ['毛利の総攻めを受け止めよ：小早川隆景・穂井田元清の手', 'Withstand the Mori all-out attack: Kobayakawa Takakage and Hoida Motokiyo'],
  ['北岸の畦を守れ', 'Hold the paddy ridges on the north bank'],
  ['和睦の使者を守れ', 'Protect the envoy sent to make peace'],
  ['北の湖の道の辻へ出て、下って来る浅井・朝倉の旗を見よ', 'At the north lake road crossing, watch the Asai and Asakura banners come down'],
  ['町口へ寄せる先手を槍で討て', 'Cut down the vanguard pressing the town gate with spears'],
  ['森可成の退き口を、町口で最後まで守れ', 'Hold Mori Yoshinari\'s retreat route at the town gate to the end'],
  ['坂道を上り、宇佐山城の大手木戸へ退け', 'Climb the slope and fall back to Usayama Castle\'s main gate'],
  ['三の丸の大手木戸で寄せ手を防げ', 'Stop the attackers at the third enclosure\'s main gate'],
  ['本丸で信長の後詰を迎えよ', 'Welcome Nobunaga\'s reinforcements in the main enclosure'],
  ['日吉社の鳥居へ進む', 'Advance to the torii of the Hiyoshi Shrine'],
  ['本坂の僧兵を退ける', 'Drive back the warrior monks on the main slope'],
  ['本坂の石段の下の僧兵を退ける', 'Drive back the warrior monks below the main slope\'s stone steps'],
  ['根本中堂の前で合流する', 'Join up before the Konponchudo'],
  ['坂本へ下がる', 'Fall back to Sakamoto'],
  ['崩れる平手隊の退き口を支えよ', 'Cover the retreat of Hirate\'s collapsing unit'],
  ['青山から城の大手へ戻り、隊列を整えよ', 'Return from Aoyama to the castle\'s main gate and re-form your line'],
  ['夜討ちから退き、追って来る羽柴の手を払え', 'Withdraw from the night attack and fend off Hashiba\'s pursuers'],
  ['早川口の土橋の脇で、松田の鉄砲を崩せ', 'Break Matsuda\'s guns beside the earthen bridge at Hayakawa Gate'],
  ['成実の本隊の二度目の渡河を、土手で止めよ', 'Stop Shigezane\'s main force\'s second crossing at the bank'],
  ['本陣の幕へ斬り込む伊達の侍を討て', 'Cut down the Date samurai charging the headquarters curtain'],
  ['本多忠朝の旗本を崩せ', 'Break Honda Tadatomo\'s hatamoto'],
  ['越前勢の押し返しを受け止めよ', 'Hold off the Echizen troops\' counterattack'],
  ['金扇の馬印の前へ寄れ。秀頼公の横を固める', 'Move up before the golden-fan standard and guard Lord Hideyori\'s flank'],
];
