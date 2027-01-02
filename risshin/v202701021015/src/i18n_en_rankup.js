// K516 英語：昇進の場面（rankup.js）と戦の後の身分の札（screens.js の出世の道・累計戦功・できること）の字の訳。
//   戦ごとの表が読まれる前後どちらでも出るので i18n.js がいつも読む。i18n.js の表に同じ字があればそちらが先
//   （クラウド 手取川の持ち主 11/21：手取川の ?lang=en の通しの終わり444秒に、昇進の場面の字が日本語のまま残った）
export const EN_RANKUP = [
  // 新しくできる事・役目
  ['使者を務める', 'Serve as envoy'], ['贈り物を届ける', 'Deliver gifts'], ['同盟の話', 'Alliance talks'], ['婚姻の仲立ち', 'Arrange marriages'],
  ['合印の旗を預かる', 'Carry the unit banner'], ['弓の兵を組に迎える', 'Take archers into your squad'], ['組の陣形を決める', 'Choose your squad formation'],
  ['打刀と頭形兜を使える', 'Use the uchigatana and zunari helmet'], ['前立付き兜を使える', 'Use a crested helmet'], ['馬屋はこの先で開く', 'The stable opens later'],
  ['一手の備を率いる', 'Lead a whole unit'], ['城と領地を預かる', 'Hold a castle and lands'], ['家臣団を率いる', 'Lead your retainers'],
  ['組を鍛え、足軽大将を目指す。', 'Train your squad and aim for ashigaru captain.'],
  ['組を率いて手柄を重ね、侍大将を目指す。', 'Lead your squad, earn merit, and aim for samurai commander.'],
  ['備の先手を務め、武将を目指す。', 'Lead the vanguard and aim for warlord.'],
  ['五人の組を率いる。', 'Lead a squad of five.'], ['弓の兵を交えた組を率いる。', 'Lead a squad with archers.'],
  ['二十人の組を率いる。', 'Lead a squad of twenty.'], ['三十人の組を率いる。', 'Lead a squad of thirty.'],
  ['五人の組、お下知を待っております。', 'Your squad of five awaits your orders.'],
  ['十五人、弓の兵も迎えて組を支えます。', 'Fifteen of us, archers too. We stand with you.'],
  ['二十人、力を合わせて働きます。', 'Twenty of us will work together.'],
  ['三十人、新しい旗のもとで働きます。', 'Thirty of us, under the new banner.'],
  ['お館様、家中一同お仕えいたします。', 'My lord, the whole house will serve you.'],
  ['殿の備、一丸となってお支えします。', 'We will all back your unit together.'],
  ['これからは足軽同士、肩を並べて戦おうぞ。', 'From now on we fight side by side as ashigaru.'],
  ['新しい役目、お支えします。', 'We will support you in your new post.'],
  ['一手の備を率い、大名を目指す。', 'Lead a whole unit and aim for daimyo.'],
  ['城と領地を治め、家臣を率いて戦に出る。', 'Rule a castle and lands, and lead your retainers to war.'],
  ['手柄を重ね、組を預かる身を目指す。', 'Earn more merit and aim to lead a squad.'],
  // 変わること
  ['組の人数', 'Squad size'], ['戦で率いる組の人数', 'Squad size in battle'], ['戦で率いる組の最大の人数', 'Largest squad you can lead in battle'], ['家臣の上限', 'Retainer limit'], ['支度金と毎戦の俸禄が要る', 'Costs a fee and pay each battle'],
  ['内政の回数', 'Domain actions'], ['次の出陣までの仕事', 'Work before the next march'], ['知行（預かる土地）', 'Fief (lands you hold)'],
  ['預かる土地を育てる', 'Develop your lands'], ['足軽から三十石を賜る', 'Granted 30 koku as ashigaru'],
  ['扶持（もらう米）', 'Stipend (rice you receive)'], ['侍になると土地を預かる', 'As a samurai you will hold land'], ['組頭', 'Squad leader'],   // K1977 ?mibun=1
  ['首を取り、生きて戻る。足軽を目指す。', 'Take heads and come back alive. Aim to become ashigaru.'], ['首を取り、組を守り抜く。組頭を目指す。', 'Take heads and keep your squad alive. Aim to become squad leader.'],
  ['組の手柄を重ねる。侍に取り立てられるのを目指す。', 'Win honors with your squad. Aim to be made a samurai.'], ['一番槍と首で感状を集める。侍大将を目指す。', 'Earn letters of praise for first spear and heads. Aim to become samurai commander.'],
  ['備の先手を務める。軍議に加わる武将を目指す。', 'Lead the vanguard. Aim to become a general who joins the war council.'],
  ['新しくできる事', 'Now unlocked'], ['新しい役目', 'New duty'], ['これから：', 'From now:'], ['主君の言葉と次の役目を見る', "See your lord’s words and your next duty"],
  ['候補は正式な役目の前段階。', 'A candidate is one step before the post.'], ['昇進できる戦で任務を果たす', 'Complete the mission in a promotion battle'],
  ['上官の評価五十以上', 'Superior rating 50 or more'], ['命令違反二回以内', 'Two or fewer disobeyed orders'],
  ['残った家中の者', 'Remaining members of the house'], ['織田信長', 'Oda Nobunaga'], ['京を離れた後', 'After leaving Kyoto'], ['主君の前で', 'Before your lord'], ['上役の前で', 'Before your superior'],
  ['家臣', 'Retainer'], ['朋輩', 'Comrade'], ['組の者', 'Squad member'],
  // 戦の後の身分の札（screens.js）
  ['累計戦功', 'Total merit so far'], ['率いる兵', 'Troops led'], ['できること', 'What you can do'], ['加増', 'Fief increase'], ['下賜の装備', 'Granted gear'],
  ['戦功の評価を見る', 'See your merit rating'], ['兵を集める', 'Raise troops'], ['田を開く', 'Open rice fields'],
  ['城下の「組」で名簿を見る', 'See the roster at "Squad" in town'], ['城下へ戻る前に定める', 'Decide before returning to town'],
  ['城下の「組」で割合を選ぶ', 'Choose the mix at "Squad" in town'], ['戦で号令の輪を開く', 'Open the order ring in battle'],
  ['戦の後の褒美に入る', 'Added to your post-battle reward'], ['城下の「問屋」で雇う', 'Hire at the town wholesaler'],
  ['下賜され、所持している。城下の「武具屋」で着ける', 'Granted and owned. Equip it at the town armory'],
  ['下賜され、いま着けている', 'Granted and now equipped'],
  // 数の入る札
  [/^(最大)?(\d+)人の組を率いる$/, (m) => `Lead a squad of ${m[1] ? 'up to ' : ''}${m[2]}`], [/^（最大(\d+)人の組頭）$/, (m) => `(Leader of up to ${m[1]} men)`], [/^・組 (最大)?(\d+)人を預かる$/, (m) => ` · commands a squad of ${m[1] ? 'up to ' : ''}${m[2]}`], [/^城と家中（旗本 ?(最大)?(\d+)人）$/, (m) => `A castle and household (${m[1] ? 'up to ' : ''}${m[2]} bodyguards)`], [/^最大(\d+)人$/, (m) => `Up to ${m[1]} men`], [/^最大(\d+)人（＋(\d+)）$/, (m) => `Up to ${m[1]} men (+${m[2]})`], [/^最大(\d+)人の組$/, (m) => `Squad of up to ${m[1]}`], ['組の士気が高く、崩れにくい', 'Your squad has high morale and holds firm'], ['この戦だけ、組の士気が高く、崩れにくい', 'This battle only: your squad has high morale and holds firm'], [/^(\d+)人の組を率いられる。$/, (m) => `You can lead a squad of ${m[1]}.`],
  [/^累計戦功(\d+)以上$/, (m) => `Total merit ${m[1]} or more`], [/^(\d+)石 →$/, (m) => `${m[1]} koku →`],
  // 11/21 手取川の持ち主：?lang=en の通しの終わり（昇進の場面の畳み）に残った城下の家訓の札（oda_town.js の KAKUN）
  ['北条家『早雲寺殿廿一箇条』の教え。\n朝早く起き、用事に備える。', "A lesson from the Hojo \"Sounji-dono’s 21 Articles\".\nRise early and be ready for your duties."],
  ['武田家『武田信繁家訓』の教え。\n主君への務めを、大切にする。', "From the Takeda house code of Takeda Nobushige.\nHold your service to your lord dear."],
  ['北条家『早雲寺殿廿一箇条』の教え。\n派手にせず、身なりを整える。', "A lesson from the Hojo \"Sounji-dono’s 21 Articles\".\nDress neatly, not showily."],
  ['北条家『早雲寺殿廿一箇条』の教え。\nうその報告をしない。', "A lesson from the Hojo \"Sounji-dono’s 21 Articles\".\nNever give a false report."],
  ['武田家『武田信繁家訓』の教え。\n学問を怠らず、学びをよく考える。', "From the Takeda house code of Takeda Nobushige.\nNever neglect study, and think hard on what you learn."],
  ['後の前田家『国祖遺言』の逸話。\n利家は算盤で、兵の数を見積もった。', "A tale from the later Maeda house records.\nToshiie counted his troops with an abacus."],
  [/^出世の道　(.)の段 ／ (.)段$/, (m) => `Path of rank: step ${'一二三四五六七八九十'.indexOf(m[1]) + 1} of ${'一二三四五六七八九十'.indexOf(m[2]) + 1}`],
  // 昇進の場面の数と言葉（道明寺 ?lang=en の通しの終わり382秒に日本語のまま残った。K516 クラウド 道明寺の持ち主 11/21）
  ['上官', 'Superior'], ['梅津憲忠', 'Umezu Noritada'],
  [/^組：(最大)?(\d+)人→(\d+)人$/, (m) => `Squad${m[1] ? ' (max)' : ''}: ${m[2]} → ${m[3]}`], [/^家臣：(\d+)人→(\d+)人$/, (m) => `Retainers: ${m[1]} → ${m[2]}`],
  [/^知行：(\d+)石→(\d+)石$/, (m) => `Fief: ${m[1]} → ${m[2]} koku`],
  [/^扶持：(\d+)石→(\d+)石$/, (m) => `Stipend: ${m[1]} → ${m[2]} koku`],   // K1977 ?mibun=1
  [/^知行：(\d+)貫→(\d+)貫$/, (m) => `Fief: ${m[1]} → ${m[2]} kan`], [/^(\d+)貫$/, (m) => `${m[1]} kan`],   // 12/31 太閤検地より前の知行（?mibun=1）
  // 11/21 雑賀の持ち主 K516：昇進の表の知行の今の値（rankup.js の now『35石』）が一つの札で残った（k516_gate 雑賀の勝ちの後1）
  [/^([\d,]+)石$/, (m) => `${m[1]} koku`],
  [/^(\d+)人 →$/, (m) => `${m[1]} men →`], [/^(\d+)人（＋(\d+)）$/, (m) => `${m[1]} men (+${m[2]})`],
  [/^(上役の前で|主君の前で|京を離れた後)・(.+)$/, (m, tr) => `${tr ? tr(m[1]) : m[1]} · ${tr ? tr(m[2]) : m[2]}`],
  [/^「(.+?)、今日より(.+?)を命じる。(組|備|家中|槍働き)を頼むぞ。」$/, (m, tr) => `"${m[1]}, from today you serve as ${tr ? tr(m[2]) : m[2]}. ${{ 組: 'I leave the squad to you.', 備: 'I leave the division to you.', 家中: 'I leave the house to you.', 槍働き: 'Fight well with your spear.' }[m[3]]}"`],
  [/^「(.+?)、生きて戻ったか。これからは(.+?)として、残った者をまとめてくれ。」$/, (m, tr) => `"${m[1]}, you came back alive. From now on, as ${tr ? tr(m[2]) : m[2]}, gather those who remain."`],
  // K1977（?mibun=1・mibun.js の promoLine）
  [/^「(.+?)、よう生き残った。今日から足軽じゃ。五人を預ける」$/, (m) => `"${m[1]}, you survived. From today you are ashigaru. I give you five men."`],
  [/^「(.+?)、組頭に取り立てる。十五人を死なせるな」$/, (m) => `"${m[1]}, I make you squad leader. Do not lose your fifteen men."`],
  [/^「(.+?)、今日より侍に取り立てる。足軽の組を率いよ」$/, (m) => `"${m[1]}, from today you are a samurai. Lead the ashigaru."`],
  [/^「(.+?)、侍大将を申し付ける。一手を任せる」$/, (m) => `"${m[1]}, I name you samurai commander. The unit is yours."`],
  [/^「(.+?)、一手の備を任せる。軍議にも加われ」$/, (m) => `"${m[1]}, I give you a division. Join the war council too."`],
  [/^「此度の働き、見事。(.+?)、(一|二|三|四|五|六|七|八|九|十)人の者を預ける。」$/, (m) => `"Fine work this time, ${m[1]}. I give you ${'一二三四五六七八九十'.indexOf(m[2]) + 1} men."`],
];
