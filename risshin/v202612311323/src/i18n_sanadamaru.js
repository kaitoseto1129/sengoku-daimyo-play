// K516 英語版：真田丸の戦い（前田編 sanadamaru・徳川編 k11_sanadamaru）の画面に出る字（任務の一行・ピンの名・武将と組の名・結果の札）。
//   英語の時だけ b_osaka.js から読む（日本語の時は読まない・重さ0）。台詞は戦では字幕を出さないので入れない。
//   名は人の名をローマ字で、組は短い英語で。クラウド kaito2 11/21。
export default [
  // 戦の名・結果
  ['真田丸の戦い', 'Battle of Sanada-maru'],
  ['真田丸 攻略失敗・徳川軍 撤収', 'Sanada-maru holds. The Tokugawa army pulls back'],
  ['味方部隊撤収', 'Pull back our troops'],
  ['真田丸の前で殿を務めた', 'Guarded the retreat at the Sanada-maru'],
  // 任務（右上の一行）
  // K1497 ①の後の取り返し
  ['篠山を取り返しに来た真田の槍を討て', 'Cut down the Sanada spears retaking Sasayama'],
  ['篠山を取り返す真田の槍', 'Sanada spears retaking Sasayama'], ['真田の槍', 'Sanada spears'],
  ['真田の槍が篠山を取り返しに来た！　迎え討て！', 'Sanada spears are coming to retake Sasayama! Meet them!'],
  ['槍を合わせよ！　この丘を渡すな！', 'Cross spears with them! Do not give up this hill!'],
  ['篠山の頂まで登れ', 'Climb to the top of Sasayama'],
  ['竹束で寄せ、正面の柵を引き倒せ', 'Advance behind bamboo shields. Pull down the front fence'],
  // 任務の札は「、」で行を折るので、折った前後も引けるように
  ['竹束で寄せ、', 'Advance behind bamboo shields,'], ['正面の柵を引き倒せ', 'pull down the front fence'],
  ['真田丸の西へ回り込め', 'Go around to the west of the Sanada-maru'],
  ['真田丸の柵前で前線を整理せよ', 'Sort out the front line at the fence'],
  ['真田丸を突破せよ', 'Break through the Sanada-maru'],
  ['篠山の北の麓へ味方を退かせろ', 'Pull our troops back to the north foot of Sasayama'],
  ['味方を竹束の陣へ退かせろ', 'Pull our troops back to the bamboo shield camp'],
  ['篠山の北の麓で組を立て直せ', 'Regroup your squad at the north foot of Sasayama'],
  ['真田丸の正面へ。竹束の陰に入って柵へ寄れ', 'To the front of the Sanada-maru. Stay behind the bamboo shields and reach the fence'],
  ['篠山の北の麓まで退け', 'Fall back to the north foot of Sasayama'], ['竹束の陣まで退け', 'Fall back to the bamboo shield camp'],
  ['西の脇の窪地まで退け', 'Fall back to the hollow on the west side'],
  ['寄せの下知まで待つ', 'Wait for the order to attack'],
  ['慶長十九年（1614）十二月四日　冬・夜明けの靄', '12th month of Keicho 19 (1614). Winter, morning mist'],
  ['慶長十九年（1614）十二月四日　冬・朝', '12th month of Keicho 19 (1614). Winter morning'],
  ['竹束の陰に入って柵へ寄れ', 'Stay behind the bamboo shields and reach the fence'],
  ['横の鉄砲衆を抑えよ', 'Stop the gunners on the flank'],
  ['西の柵の前まで寄せよ', 'Advance to the west fence'],
  ['西の柵を打ち倒せ', 'Knock down the west fence'],
  ['柵を引き倒せ', 'Pull down the fence'],
  ['これほど笑われて戻れるか！　仰せは後じゃ、正面の柵へかかれ！', 'We cannot go back after being laughed at! Orders can wait. Pull down the front fence!'],
  ['倒した柵の前で踏みとどまれ', 'Hold at the broken fence'],
  ['押し返してくる真田の槍を受けよ', 'Take the Sanada spears pushing back'],
  ['持ちこたえろ', 'Hold on'],
  ['柵の内から出た真田の槍を討て', 'Cut down the Sanada spears coming out of the fence'],
  ['打って出た大助の隊を押し返せ', "Drive back Daisuke’s sally"],
  // 所の名（ピン）
  ['篠山', 'Sasayama'], ['篠山の北の麓', 'North foot of Sasayama'],
  ['竹束の陣', 'Bamboo shield camp'], ['西の脇', 'West side'], ['西の脇の窪地', 'Hollow on the west side'],
  ['真田丸の正面', 'Front of the Sanada-maru'], ['真田丸の柵', 'Sanada-maru fence'],
  ['真田丸の正面の柵', 'Front fence'], ['真田丸の西の柵', 'West fence'],
  ['篠山の頂', 'Top of Sasayama'], ['竹束の陰', 'Behind the bamboo shields'], ['真田丸の西', 'West of the Sanada-maru'],
  ['篠山の北の麓で組', 'Regroup at the north foot of Sasayama'],
  ['詰まった味方', 'Jammed allies'], ['柵', 'Fence'], ['塀', 'Wall'], ['櫓', 'Tower'],
  // 数を含む字（任務の札の進み）
  [/^味方の寄せを待つ あと(\d+)秒$/, (m) => `Wait for allies: ${m[1]}s`],
  ['竹束の陰で槍を構えよ', 'Ready your spear behind the shields'], ['組が着いたぞ！　身を低うして、次の竹束へ移れ！', 'The squad is here! Stay low and move to the next shields!'],
  [/^柵 残り(\d+)%$/, (m) => `Fence ${m[1]}% left`],
  [/^後続の撤収 あと(\d+)秒$/, (m) => `Rear troops pulling back: ${m[1]}s`],
  [/^あと (\d+)m$/, (m) => `${m[1]}m to go`],
  [/^残り (\d+)人$/, (m) => `${m[1]} left`],
  [/^整理した組 (\d+)\/(\d+)$/, (m) => `Squads sorted ${m[1]}/${m[2]}`],
  ['あと少し……', 'Almost there...'], ['真田丸の柵前へ進め', 'Advance to the fence of the Sanada-maru'],
  // 武将
  ['真田信繁', 'Sanada Nobushige'], ['真田大助', 'Sanada Daisuke'], ['伊木遠雄', 'Iki Tokatsu'],
  ['山崎長徳', 'Yamazaki Naganori'], ['前田利光', 'Maeda Toshimitsu'], ['本多政重', 'Honda Masashige'],
  // 組
  ['徳川方', 'Tokugawa side'], ['豊臣方 真田丸', 'Toyotomi, Sanada-maru'],
  ['真田信繁の旗本', 'Sanada Nobushige’s guard'], ['真田大助の隊', 'Sanada Daisuke’s unit'], ['伊木遠雄の隊', 'Iki Tokatsu’s unit'],
  ['山崎長徳の組', 'Yamazaki’s squad'], ['本多政重の二の手', 'Honda’s second line'],
  ['前田の手の新手', 'Fresh Maeda troops'], ['前田の新手', 'Fresh Maeda troops'], ['竹束の陣の前田の備', 'Maeda troops at the camp'],
  ['柵を破る組', 'Fence breakers'],
  ['丸の内から出た真田の槍', 'Sanada spears from the fort'], ['丸の内の真田の予備', 'Sanada reserve in the fort'],
  ['二の構えの鉄砲衆', 'Second-line gunners'], ['塀の内の鉄砲', 'Guns behind the wall'], ['小櫓の鉄砲', 'Guns in the small tower'],
  ['横の鉄砲衆', 'Flank gunners'], ['東の口の真田の兵', 'Sanada troops at the east gate'], ['西の口の真田の予備', 'Sanada reserve at the west gate'],
  ['西の土塁の槍の守り', 'Spears on the west rampart'], ['西の土塁の鉄砲衆', 'Gunners on the west rampart'],
  ['真田の新手', 'Fresh Sanada troops'], ['真田の槍の二番手', 'Second Sanada spears'],
  ['篠山の真田の殿', 'Sanada rear guard on Sasayama'], ['篠山の真田の鉄砲', 'Sanada guns on Sasayama'],
  ['追い討ちの真田の槍', 'Pursuing Sanada spears'], ['追い討ちの真田の鉄砲', 'Pursuing Sanada guns'],
  // 行き先の▼の札の名（goal_sign が任務の一行から切り出す名。en_left_probe 11/21 で残っていた）
  ['西の柵の前', 'West fence'], ['真田丸の柵前で前線', 'Front line at the fence'], ['味方', 'Ally'],
  // 徳川編（k11_sanadamaru）の英語で残っていた字（en_left_probe 11/28 クラウド 真田丸の持ち主）：布陣の塊の名・藤堂の新手・⑦の任務
  ['徳川の寄せ手の後備え', 'Tokugawa rear reserve'], ['前田の寄せ手', 'Maeda attackers'], ['越前勢の寄せ手', 'Echizen attackers'],
  ['正面の左', 'front left'], ['正面の左奥', 'front left, rear'], ['正面の右', 'front right'], ['正面の右奥', 'front right, rear'], ['西の野', 'west field'],
  ['藤堂の二の手', "Todo’s second wave"],
  ['仕寄せを掘る運ぶ人を狙う鉄砲組を討て', 'Defeat the gunners shooting at the trench diggers'],
  ['仕寄せを掘る人足を狙う鉄砲組を討て', 'Defeat the gunners shooting at the trench diggers'],
  // 前田編（sanadamaru）の英語で残っていた名（en_left_probe 11/28 クラウド b_osaka 持ち主）：布陣の大名の名札・寄せ手の組
  ['桑山一直', 'Kuwayama Kazunao'], ['井伊直孝の赤備え', "Ii Naotaka’s Red Devils"], ['松平忠直の越前勢', "Matsudaira Tadanao’s Echizen army"],
  // 11/28 23:50 UTC クラウド b_osaka 持ち主：330秒に布陣の名札「脇坂安元」が残っていた
  ['脇坂安元', 'Wakisaka Yasumoto'],
  // 11/29 08:45 UTC クラウド b_osaka 持ち主：410秒に布陣の名札「古田重治」が残っていた。同じ布陣（k11/depth.js）で訳の無い名も足す
  ['古田重治', 'Furuta Shigeharu'], ['仙石忠政', 'Sengoku Tadamasa'], ['南部利直', 'Nanbu Toshinao'], ['秋田実季', 'Akita Sanesue'], ['酒井家次', 'Sakai Ietsugu'],
  // K494 名場面（12/04 クラウドせ）：退きの段の台詞
  ['西の火は内応ではなかったそうじゃ。城の中で火薬が誤って爆ぜただけと……', 'They say that fire in the west was no betrayal. Just powder that blew up by mistake inside the castle...'],
  ['内通を約した南条は、とうに城方に知れて腹を切らされておったと聞く。わしらは空の合図に乗せられたのよ', 'I hear Nanjo, who promised to turn, was found out long ago and made to take his life. We charged on an empty signal.'],
  ['新手は崩れた。竹束の陣へ戻れ！　皆も退いておる', 'The fresh troops have broken. Back to the bamboo-shield camp! The others are pulling back too.'],
];
