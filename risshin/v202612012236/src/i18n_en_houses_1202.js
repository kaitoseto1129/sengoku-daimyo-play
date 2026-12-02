// K516（12/02 kaito2 毎時）：家の編の六つ（北条・島津・毛利・伊達・今川・長宗我部）を英語の関所（k516_gate）に足して流した時に残った字と、
//   戦の任務・札の字で表に無かった物の訳。英語の時だけ i18n.js が読む。
//   任務の一覧の行は『1 〜』の形で来て、字の方（数の後）を表で引く。i18n_en_clans_rest_1127.js は『1　〜』の形でしか持っていなかったので、数を外した形も足す。
import REST from './i18n_en_clans_rest_1127.js';

const BARE = REST.filter(([j]) => /^\d+　/.test(j)).map(([j, e]) => [j.replace(/^\d+　/, ''), e.replace(/^\d+\s+/, '')]);

export default [
  ...BARE,
  // 島津家編 s02 耳川
  ['高城・耳川', 'Takajo and the Mimi River'], ['耳川', 'Mimi River'], ['大友の軍', 'Otomo army'],
  ['川を渡る大友の先手', 'The Otomo vanguard crosses the river'], ['退いて、大友勢を丘の間まで引く', 'Fall back and draw the Otomo force between the hills'],
  ['向き直って待ち、追ってきた大友勢を挟む', 'Turn and wait, then trap the pursuing Otomo force'], ['丘の間で向き直る', 'Turn between the hills'],
  ['大友の本陣が踏みとどまる', 'The Otomo HQ stands firm'], ['四万の大友勢を丘で挟んだ', 'Forty thousand Otomo men trapped between the hills'],
  ['大友の先陣（田北鎮周）', 'Otomo front line (Takita Shigekane)'], ['大友の二陣（田原紹忍）', 'Otomo second line (Tawara Jonin)'],
  ['大友の三陣', 'Otomo third line'], ['大友の四陣', 'Otomo fourth line'], ['大友の後陣', 'Otomo rear line'], ['大友の旗本', 'Otomo guard'],
  ['田原親賢の備', "Tawara Chikakata's line"], ['高橋鎮種の二の手', "Takahashi Shigetane's second line"],
  // 島津家編 s08 関ヶ原（捨て奸）・s09
  ['捨て奸 三の手', 'Rear guard, third line'], ['捨て奸 四の手', 'Rear guard, fourth line'], ['島津 義弘', 'Shimazu Yoshihiro'],
  // 長宗我部家編
  ['長宗我部の軍（四国の衆）', 'Chosokabe army (Shikoku forces)'],
  ['野に現れた本山の大軍に押されながら、持ちこたえる', 'Hold out against the great Motoyama host that appears on the plain'],
  ['野の向こうから本山の大軍が現れる', 'The great Motoyama host appears across the plain'], ['本山の大軍', 'Great Motoyama host'],
  ['槍を持って自分より前へ走った元親に合流し、横を守る', 'Catch up with Motochika, who ran ahead spear in hand, and guard his flank'],
  ['崩れ始めた本山勢を、戸の本の方まで押し返す', 'Push the wavering Motoyama force back toward Tonomoto'], ['側面へ回る一領具足', 'Ichiryo gusoku circling the flank'],
  ['浅瀬を渡り、川の中で一条の横の備と槍を交える', 'Cross the ford and cross spears with the Ichijo flank line in the river'],
  ['本隊が一気に渡り、一条兼定の本陣を崩す', 'The main force crosses at once. Break Ichijo Kanesada\'s HQ'], ['別の浅瀬を渡る別働隊', 'Detachment crossing another ford'],
  ['山の上から、麓の平地を埋める羽柴の旗を見渡す', 'From the mountain, look over the Hashiba banners filling the plain below'],
  ['坂を上がる羽柴の先手と水の手を切りに来た兵を、山の上から払う', 'From above, drive off the Hashiba vanguard climbing the slope and the men sent to cut the water supply'],
  ['別尾根を登る羽柴の別手', 'Hashiba detachment climbing another ridge'],
  // 今川家編
  ['恵探、普門寺で自害', 'Gentan takes his life at Fumonji'], ['恵探の近習', "Gentan's attendants"], ['七本槍、坂を下る', 'The Seven Spears charge down the slope'],
  ['小豆坂の七本槍', 'Seven Spears of Azukizaka'], ['戸田康光、本丸に立つ', 'Toda Yasumitsu stands in the main keep'], ['信光の殿', "Nobumitsu's rear guard"],
  ['織田信光の手', "Oda Nobumitsu's troops"], ['織田信広、城門に立つ', 'Oda Nobuhiro stands at the castle gate'], ['福谷城の門', 'Fukaya Castle gate'],
  ['柴田勝家、門に寄せる', 'Shibata Katsuie presses on the gate'], ['寺部城の城下', 'Terabe castle town'], ['鈴木重辰、打って出る', 'Suzuki Shigetoki sallies out'],
  ['大高城の外', 'Outside Odaka Castle'], ['織田の鷲津の兵', 'Oda troops of Washizu'],
  ['丸根砦の大将・佐久間盛重と最後の斬り合いをする', 'Fight the last duel with Sakuma Morishige, commander of Marune Fort'], ['佐久間盛重、討死', 'Sakuma Morishige has fallen'],
  ['井伊直盛の本陣左の備え', "Ii Naomori's camp left unit"], ['刈谷城の前', 'Before Kariya Castle'], ['水野信近、城を出る', 'Mizuno Nobuchika leaves the castle'],
  ['牛久保の城門', 'Ushikubo castle gate'], ['飯尾連龍、打って出る', 'Iio Tsurayuki sallies out'], ['重臣の寝返り', 'A senior retainer turns traitor'],
  ['寝返った家臣', 'Turncoat retainers'], ['掛川城の外', 'Outside Kakegawa Castle'], ['酒井忠次の夜討ち', "Sakai Tadatsugu's night raid"], ['武田の本隊', 'Takeda main force'],
  // 毛利家編
  ['大友の攻めを押し返し、毛利は陣を保った', 'The Otomo attack was thrown back. The Mori held their camp.'], ['九鬼の大筒の脇の鉄砲', 'Gunners beside the Kuki cannon'],
  ['宮川房長の最後の旗本', "Miyagawa Fusanaga's last guard"], ['救えなかった。後に経家の降伏の知らせが届いた', 'They could not be saved. Later came word of Tsuneie\'s surrender.'],
  ['弁当を広げて動かぬ陣を、麓から押し寄せる手から守る', 'Guard the idle camp, eating its lunch, from the troops pressing up from below'],
  ['空弁当', 'The empty lunch'], ['広家は「兵に弁当を使わせている」と動かない', 'Hiroie will not move: "My men are eating their lunch."'],
  ['東軍の弁当狙い', 'Eastern troops after the lunch'], ['荷駄の足軽', 'Supply ashigaru'],
  // 伊達家編
  ['鬼庭左月の手勢が橋に残る。政宗を生きて退かせよ', "Oniniwa Sagetsu's men stay at the bridge. Get Masamune out alive."],
  ['追う佐竹の手', 'Pursuing Satake troops'], ['追う蘆名の手', 'Pursuing Ashina troops'],
  ['政宗は生きて退いた。佐竹の陣に急な報せがあり、連合は兵を引いた', 'Masamune escaped alive. Urgent news reached the Satake camp, and the alliance withdrew.'],
  ['川を越えて、黒川（会津）への街道を進む', 'Cross the river and take the road to Kurokawa (Aizu)'],
  ['一揆は静まった。だが秀吉の使者は、米沢を離れて岩出山へ移れと命じた', "The uprising was quelled. But Hideyoshi's envoy ordered a move from Yonezawa to Iwadeyama."],
  ['金と朱の列は、一人も乱れず名護屋の浜に着いた。戦わずに、伊達の名が伝わった', 'The gold and vermilion column reached Nagoya beach without a man out of step. Without a fight, the Date name spread.'],
  ['福島城', 'Fukushima Castle'], ['白石城', 'Shiroishi Castle'],
  ['隊を立て直して退いた。政宗は旧領奪還を諦め、もう戦国ではないと知った', 'The column re-formed and withdrew. Masamune gave up his old lands, knowing the age of war was over.'],
  ['小手森城', 'Otemori Castle'], ['須賀川城', 'Sukagawa Castle'],
  ['城は静まった。焼けた家と倒れた者の上に、伊達の旗が立つ。この戦の噂は、東北に恐れとなって広まる', 'The castle falls silent. The Date banner rises over burned houses and the fallen. Word of this battle spreads fear across the north.'],
  ['関ヶ原の知らせが届いた。馬印を押し出して、退く上杉勢の側面を突く', 'News from Sekigahara has come. Push the standard forward and strike the flank of the retreating Uesugi.'],
  ['関ヶ原の一通の知らせが、東北の戦を終わらせた。上杉は山形から退いた', 'One letter from Sekigahara ended the war in the north. The Uesugi withdrew from Yamagata.'],
  ['最上義光の後詰', "Mogami Yoshiaki's reserve"],
  // 北条家編
  ['交渉', 'Negotiation'], ['寄せる上杉の先手', 'Uesugi vanguard closing in'], ['武田の先手が城下', 'Takeda vanguard at the town'],
];
