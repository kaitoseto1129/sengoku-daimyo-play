// 資料本第三組の全57枚を見て選んだ当世具足。写真のない人の組み合わせは復元案。
// 名簿・史実の参戦表・城攻めの城主を網羅。別名は同じ具足を使う。
// [名、鉢、立物、胴の色、威、胴の作り、陣羽織、面頬、家紋、写真の番号]。
// 10/28：同じ見た目の武将を二人作らない。鉢・立物・白熊が同じなら、威・陣羽織・胴の色のどれかを大きく（色の差55以上）変える。
// 写真と出典のある人を先に決め、裏付けの無い人は名の重い順に、威と陣羽織を伝統の色（紺・縹・萌黄・紫・緋・朽葉など）から選んだ復元案。
import { MAEDATE } from "./kabuto_maedate.js";
import { ROSTER, HOUSE, nameHash, rosterKacchu } from "./bushou_roster.js";
import { REQUIRED_KACCHU, REQUIRED_ALIAS } from "./kacchu_required.js";
const K1991MON = typeof location !== 'undefined' && /[?&]k1991mon=1(&|$)/.test(location.search);   // 既定は切る：箱の iPhone の真似で小田原の描画が平均 +2.5ms（8回）。実機の測りで決めるまで ?k1991mon=1 の時だけ
export const KACCHU = {};
// 12/05 21:10 UTC クラウド 杭瀬川の持ち主：同じ名が二度ある時は後の行が勝つ。後の「名のある武将の見た目の無かった人」の束に中村一栄・野一色頼母・蒲生備中の筋兜の行が重なり、
//   ここの出所つきの具足（縹威・緋威・浅葱威）を消していた（頼母の馬の厚総が威の縹 0x2a6f79 から明るい水色に光った）。重なった後の三行を外した。
//   同じ根で、先に出所つきの具足がある十五人（上田宗箇の仏胴・上林竹庵・渡辺糺ほか）も後の筋兜の行に消されていた→後の行を外した（後に足した出所つきの行が勝つ所はそのまま）
for (const [name, bowl, crest, armor, lace, doStyle, haori, menpo, mon, ref] of [
  // 杭瀬川（慶長五年）：本人所用は未確認。兵庫県立歴史博物館の当世具足解説を型とする縹威・紺羽織の伝統色の復元案。https://rekihaku.pref.hyogo.lg.jp/digital_museum/bugu-kacchuu/kc_touseigusoku/
  ["中村一栄", "suji", "none", 0x1c1a1a, 0x3c5a8a, "okegawa", 0x232c40, 0, "none", ""],
  // 杭瀬川（慶長五年）：本人所用は未確認。彦根城博物館の桃山期頭形兜・桶側胴を型とする緋威・白羽織の伝統色の復元案（朱漆・大天衝は借りない）。https://hikone-castle-museum.jp/cms/wp-content/uploads/2016/07/40c5390fa0ad5e4dc200fe80826a40c2.pdf
  ["野一色頼母", "zunari", "none", 0x1c1a1a, 0x9a2e20, "okegawa", 0xd8d0bc, 0, "none", ""],
  // 杭瀬川（慶長五年）：本人所用は未確認。米子市指定文化財「桃形兜」（桃山末～江戸初期）の鉢を型とし、浅葱威・紫羽織・桶側胴を補う伝統色の復元案。https://www.city.yonago.lg.jp/32764.htm
  ["蒲生備中", "momonari", "none", 0x1c1a1a, 0x4a7a86, "okegawa", 0x5a3a6a, 0, "none", ""],
  // 稲生の参戦者。所用具足・立物・個人紋は未確認。筋兜と毛引威の復元で補う。
  // 佐久間大学は信盛と、佐々孫介は成政と、黒田半平は官兵衛と取り違えない。
  ["佐久間大学", "suji", "none", 0x22241e, 0x4a7a86, "kebiki", 0, 0, "none", ""],
  ["佐々孫介", "suji", "none", 0x22241e, 0x6a7a2c, "kebiki", 0, 0, "none", ""],
  ["黒田半平", "suji", "none", 0x22241e, 0x9a2e20, "kebiki", 0, 0, "none", ""],
  ["林美作守", "suji", "none", 0x834031, 0x8b503b, "kebiki", 0, 0, "none", ""],
  ["宮井勘兵衛", "suji", "none", 0x88432f, 0x2e3a52, "kebiki", 0, 0, "none", ""],
  // 織田造酒丞：弘治二年の所用品は未確認。京博「紺糸威胴丸」の筋兜・毛引威を型に、浅葱の伝統色による復元案。https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
  ["織田造酒丞", "suji", "none", 0x22241e, 0x78b4b2, "kebiki", 0, 0, "none", ""],
  // 口中杉若：弘治二年の所用品は未確認。京博「紺糸威胴丸」を型に、溜塗と白糸の伝統色による復元案。後の杉左衛門の姿は遡らせない。https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
  ["口中杉若", "suji", "none", 0x6a3c24, 0xd8d0bc, "kebiki", 0, 0, "none", ""],
  // 津々木蔵人：弘治二年の所用品は未確認。京博「紺糸威胴丸」を型に、藤色の伝統色による復元案。控えの配置は戦の演出。https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
  ["津々木蔵人", "suji", "none", 0x22241e, 0xb09ac8, "kebiki", 0, 0, "none", ""],
  // 織田勝左衛門：弘治二年の所用品は未確認。京博「紺糸威胴丸」を型に、縹の伝統色による復元案。注記に出る旗本で、人物は増やさない。https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
  ["織田勝左衛門", "suji", "none", 0x22241e, 0x5682cc, "kebiki", 0, 0, "none", ""],
  // 建勲神社伝来の伝信長所用・紺糸威胴丸を参考にした復元案。刀根坂での着用は未確認。
  // 京都国立博物館「紺糸威胴丸 兜・大袖付」：https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
  // 伝来の兜の鍬形と、黒漆地に金の織田木瓜を置いた前立を組み合わせる。長島当日の着用は未確認。
  ["織田信長", "suji", "oda_kuwa", 0x1c1a1a, 0x2e4468, "kebiki", 0, 0, "oda", ""],
  // 田野での立物の着用は未確認。甲冑と威の色は復元案とし、立物は創作しない。
  // 勝頼の所用具足は未確認。武田の紅の威の復元案。肖像は高野山持明院の勝頼像。白熊は信玄だけに付けて二人を見分ける。
  ["武田勝頼", "momonari", "none", 0x1c1a1a, 0x9a2e20, "sugake", 0x1f2a44, 0, "takeda", ""],
  ["上杉謙信", "suji", "kenshin_nichirin", 0x1c1a1a, 0x703d78, "sugake", 0, 0x151312, "uesugi", "2be2dd91"],
  ["北条氏政", "suji", "kuwa", 0x1c1a1a, 0x66513a, "okegawa", 0, 0, "hojo", ""],
  ["三好長治", "suji", "kuwa", 0x1c1a1a, 0x466270, "okegawa", 0, 0, "miyoshi", ""],
  ["毛利輝元", "suji", "kuwa", 0x1c1a1a, 0x2e3a52, "okegawa", 0, 0, "mori", ""],
  ["大友宗麟", "suji", "kuwa", 0x1c1a1a, 0x9a2e20, "okegawa", 0, 0, "otomo", ""],
  ["島津義久", "suji", "kuwa", 0x1c1a1a, 0xd8d0bc, "okegawa", 0, 0, "shimazu", ""],
  ["龍造寺隆信", "suji", "kuwa", 0x1c1a1a, 0xa88a3a, "okegawa", 0, 0, "none", ""],
  ["長宗我部元親", "suji", "kuwa", 0x1c1a1a, 0xb0a890, "okegawa", 0, 0, "chosokabe", ""],
  ["伊達輝宗", "zunari", "kuwa", 0x1c1a1a, 0x2e3a52, "okegawa", 0, 0, "date", ""],
  ["蘆名盛氏", "zunari", "moon", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["南部晴政", "momonari", "sun", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["正木時忠", "eboshi", "kuwa_wide", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["佐竹義重", "zunari", "kuwa", 0x1c1a1a, 0x3c5a8a, "okegawa", 0, 0, "satake", ""],
  // 本の写真（伝家康所用・水牛の脇立の兜）。三方ヶ原・設楽原の姿。歯朶具足（久能山東照宮・伊予札黒糸威胴丸具足）は関ヶ原の頃の物なので使わない。
  ["徳川家康", "namban", "bull", 0x292820, 0x7a5036, "hotoke", 0, 0x9c2e21, "tokugawa", "7f564693"],
  ["本願寺顕如", "suji", "kuwa", 0x2a2420, 0x6a2a5a, "okegawa", 0x4a2a4a, 0, "none", ""],
  ["鈴木佐大夫", "namban", "horn", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["河野通宣", "suji", "cross", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["宇都宮広綱", "zunari", "shida", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["宗義調", "momonari", "bellflower", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["大崎義直", "eboshi", "kuwa", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["葛西晴信", "namban", "moon", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["長続連", "suji", "sun", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["土持親成", "zunari", "kuwa_wide", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  // 信貴山の将。立物の伝来は未確認で、具足・威・羽織は復元案。
  ["松永久秀", "suji", "none", 0x1c1a1a, 0x6a3a1a, "okegawa", 0x7a1a12, 0, "none", ""],
  ["宇喜多直家", "momonari", "horn", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["波多野秀治", "eboshi", "cross", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  ["山名祐豊", "namban", "shida", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  // 三木での立物の裏付けは未確認。具足の色と陣羽織は復元案。
  ["別所長治", "suji", "none", 0x24221f, 0x5a2a1c, "okegawa", 0x1f2a44, 0, "none", ""],
  // 岩村の諸将：所用具足・立物の裏付けは未確認。色と胴・鉢は当世具足の復元で、固有の立物を作らない。
  ["織田信忠", "suji", "none", 0x1c1a1a, 0x3c5a8a, "okegawa", 0x6a1a14, 0x1c1a1a, "oda", ""],
  ["織田信雄", "suji", "sun", 0x1c1a1a, 0x3c5a8a, "okegawa", 0x5a1a14, 0x1c1a1a, "oda", ""],
  // 勝家の長島当日の具足・立物は未確認。大鍬形を固有の姿とせず、立物なしの復元案にする。
  // 胴・威・陣羽織の色も復元。雁の紋と伝来の金幣馬印で隊を見分ける。
  ["柴田勝家", "momonari", "none", 0x2c241c, 0x704126, "okegawa", 0x4a3020, 0x2c241c, "kari", ""],
  // 長島での所用具足・立物は未確認。角を固有の印にせず、筋兜と立物なしで復元する。
  // 胴・威・陣羽織の色は復元案。違い筋は丹羽の所属を示し、当日の旗の意匠までは断定しない。
  ["丹羽長秀", "suji", "none", 0x22241e, 0x3a5a3a, "sugake", 0x2e3a2a, 0x22241e, "sujikai", ""],
  // 信盛の立物・具足の細部は未確認。十字を固有の姿にせず、立物なしの復元とする。
  ["佐久間信盛", "suji", "none", 0x2a2420, 0x5a4630, "sugake", 0xcfc8b4, 0, "sakuma", ""],
  // 一益の具足は復元案。羊歯の立物の裏付けは未確認なので、筋兜に立物を付けない。
  ["滝川一益", "suji", "none", 0x1c1a1a, 0x6a6a6a, "kebiki", 0x2a2a32, 0x1c1a1a, "takigawa", ""],
  ["羽柴秀吉", "suji", "toyotomi_horns", 0xa2a19a, 0xe4dfcc, "sugake", 0, 0xa62b1d, "toyotomi", "deb38af9"],
  // 光秀の当日の着用具足は未確認。黒漆の具足は復元案とし、家紋から創作した桔梗の立物は付けない。
  // 兎耳の兜は伝・明智秀満のものなので、光秀へ流用しない。
  ["明智光秀", "suji", "none", 0x1c1a1a, 0x2e3a52, "okegawa", 0x7a1a12, 0x1c1a1a, "akechi", ""],
  // 長島の池田勝三郎。所用具足・立物は未確認で、月を本人固有の姿にしない。
  // 頭形兜・黒漆具足・威と陣羽織の色は復元。揚羽蝶は所属を示す。
  ["池田恒興", "zunari", "none", 0x24221f, 0x2e3a52, "okegawa", 0x7a1a12, 0x24221f, "ageha", ""],
  ["森長可", "zunari", "sun", 0x1c1a1a, 0x2a2a2a, "okegawa", 0x1a1a1a, 0, "tsuru", ""],
  ["前田利家", "namazu", "none", 0xaa914f, 0x554732, "kebiki", 0, 0x302b25, "maeda", "82f4105d"],
  // 長島の佐々蔵介。所用具足・立物は未確認で、角を本人固有の姿として付けない。
  // 頭形兜・黒漆具足・威と陣羽織の色は復元。棕櫚は所属の紋として用いる。
  // 手取川の寄せ手。当日の立物は未確認なので、無立物の復元とする。
  ["佐々成政", "zunari", "none", 0x1c1a1a, 0x9a2e20, "sugake", 0x2a2a2a, 0x1c1a1a, "shuro", ""],
  ["蜂須賀正勝", "zunari", "none", 0x2a1c18, 0x7a2a1c, "sugake", 0x7a1a12, 0x2a1c18, "hachisuka", ""],
  ["黒田官兵衛", "zunari", "none", 0x151312, 0x454347, "hotoke", 0x1a1a1a, 0x151312, "kuroda", ""],
  // 長島の稲葉伊予守。当日の所用具足・立物は未詳。桔梗の立物を固有の姿にしない。
  // 清水神社伝来の素懸威最上胴丸を参考にする。頭形鉢と威の色は復元。細部は必須表で指定。
  ["稲葉一鉄", "zunari", "none", 0x1c1a1a, 0x5a4a2a, "sugake", 0, 0, "none", ""],
  // 11/11 クラウドせ：藤孝本人の所用具足は未確認。同じ細川家・桃山期の永青文庫「黒糸威横矧二枚胴具足」（忠興所用）を型に、頭形・黒糸・桶側（横矧）胴へ（docs/generals_look_1108/細川藤孝.md）
  ["細川藤孝", "zunari", "none", 0x1c1a1a, 0x1c1a1a, "okegawa", 0x3a3a52, 0x24221f, "oda", "eisei4084"],
  // 伊賀では当時の通称も登録。日野町の解説では忠三郎賦秀。具足の細部は復元案。
  // https://www.town.shiga-hino.lg.jp/0000003695.html
  ["蒲生忠三郎", "suji", "none", 0x242222, 0xd8d0bc, "okegawa", 0, 0, "none", ""],
  ["蒲生氏郷", "namazu", "bull", 0x242222, 0x493746, "hotoke", 0x3a2a4a, 0x242222, K1991MON ? "tsuru" : "oda", ""],   // K1991（12/31）蒲生家の紋は対い鶴（頭の上の紋が織田の木瓜だった）。?k1991mon=1 で入る（既定は前）
  ["河尻秀隆", "momonari", "none", 0x1c1a1a, 0x2a2a2a, "okegawa", 0x2a2622, 0x1c1a1a, "none", ""],
  ["佐久間盛政", "momonari", "kuwa_wide", 0x24221f, 0x3c5a8a, "okegawa", 0x302b32, 0x24221f, "oda", ""],
  // 家紋は三つ盛亀甲に花菱。具足・陣羽織の色と当日の着用は復元案。
  ["堀秀政", "momonari", "none", 0x1c1a1a, 0x2e3a4a, "okegawa", 0x7a1a12, 0, "hori", ""],
  ["荒木村重", "momonari", "cross", 0x24221f, 0x2e3a52, "sugake", 0x2a2a3a, 0x24221f, "oda", ""],
  ["高山右近", "momonari", "shida", 0x24221f, 0x3c5a8a, "sugake", 0, 0x24221f, "oda", ""],
  ["中川清秀", "momonari", "bellflower", 0x24221f, 0x3c5a8a, "sugake", 0, 0x24221f, "oda", ""],
  // 福岡市博物館の大水牛兜の系統による復元。具足一領の所用は未確認（docs/generals_look_1108/福島正則.md）。
  ["福島正則", "momonari", "bull", 0x1c1a1a, 0x3c5a8a, "kebiki", 0, 0x1c1a1a, "mizuno", ""],
  // 赤備え：『甲陽軍鑑』に兄飯富虎昌の赤備えを継いだとある。具足と三日月の立物の実物は未確認（復元案）。
  ["山県昌景", "suji", "moon", 0x8e1f16, 0xb8342a, "okegawa", 0x7a1a12, 0x8e1f16, "takeda", ""],
  // 馬場・内藤・高坂の所用具足は未確認。武田の家紋は保ち、立物と威の色は見分けるための復元案。
  ["馬場信春", "suji", "sun", 0x1c1a1a, 0x2a3a5a, "okegawa", 0x2e3a52, 0x1c1a1a, "takeda", ""],
  // 本人所用品は未確認。建勲神社の十六世紀の胴丸を型だけ借りる（本人の調べ書き参照）。
  ["内藤昌豊", "suji", "kuwa", 0x1c1a1a, 0x2e4468, "kebiki", 0, 0, "none", ""],
  ["高坂昌信", "suji", "horn", 0x1c1a1a, 0x9a2e20, "sugake", 0, 0x1c1a1a, "takeda", ""],
  // 真田兄弟の十字・月の立物は未確認。六文銭を使い、主家の武田菱を個人紋にしない復元。
  // 上田市： https://www.city.ueda.nagano.jp/uploaded/attachment/12750.pdf
  // 信綱寺伝来の鉄製胴を中心にした復元。形式と補完範囲：docs/generals_look_1108/真田信綱.md。
  ["真田信綱", "suji", "none", 0x1c1a1a, 0x9a2e20, "hotoke", 0, 0, "none", ""],
  ["真田昌幸", "suji", "shida", 0x1c1a1a, 0x9a2e20, "kebiki", 0x2e3a42, 0x1c1a1a, "sanada", ""],   // 独り立ちの後（天正十年より後）の戦だけに出るので六文銭（11/6 忍城）
  ["穴山信君", "suji", "bellflower", 0x1c1a1a, 0x9a2e20, "kebiki", 0x2e3a42, 0x1c1a1a, "takeda", ""],
  ["小山田信茂", "zunari", "kuwa", 0x3a2622, 0x9a2e20, "kebiki", 0x3a2a22, 0x3a2622, "takeda", ""],
  // 個人の現存具足を断定せず、参戦する侍大将の復元案。立物は足さない。
  ["小幡信貞", "suji", "none", 0x24221f, 0xa88a3a, "sugake", 0, 0, "takeda", ""],
  ["小笠原長忠", "suji", "none", 0x24221f, 0x5a2a1c, "sugake", 0, 0, "tokugawa", ""],
  ["武田信廉", "zunari", "moon", 0x29251f, 0x9a2e20, "okegawa", 0x2e3a42, 0x29251f, "takeda", ""],
  ["秋山虎繁", "zunari", "none", 0x2a2420, 0x9a2e20, "okegawa", 0x4a5a22, 0, "takeda", ""],
  // 高遠の守将。固有の立物は未確認。武田方の色を保つ推定復元。
  ["仁科盛信", "zunari", "none", 0x3a2622, 0x9a2e20, "okegawa", 0x4a2a5a, 0x3a2622, "takeda", ""],
  ["木曽義昌", "zunari", "horn", 0x29251f, 0x9a2e20, "sugake", 0x4a3a22, 0x29251f, "takeda", ""],
  // 昌恒の立物・具足の確実な記録は未確認。十字を固有の印とせず、立物なしの復元案にする。
  ["土屋昌恒", "zunari", "none", 0x3a2622, 0x9a2e20, "sugake", 0xcfc8b4, 0x3a2622, "takeda", ""],
  // K730 11/27（kaito「前立て変えてるだけ」）：上杉の家臣11人が同じ紫（0x703d78）の威・同じ鉢で、前立てだけが違った。本人所用は確かめられない人ばかりなので、
  //   上杉神社 稽照殿の上杉家伝来の具足（紺糸・浅葱糸・萌黄・色々威）と当世の伝統色の幅から、一人ずつ鉢・胴の塗り・威を替えた復元案。紫は景虎（北条の出）と景勝だけに残す。
  ["直江景綱", "suji", "moon", 0x1c1a1a, 0x2a4a86, "okegawa", 0, 0x1c1a1a, "uesugi", ""],
  ["本庄繁長", "momonari", "sun", 0x3a1e16, 0x9a2e20, "okegawa", 0, 0x3a1e16, "uesugi", ""],
  ["上杉景勝", "zunari", "kagekatsu_nichirin", 0x1c1a1a, 0x5a2e6a, "sugake", 0, 0x1c1a1a, "toyotomi", ""],
  ["上杉景虎", "suji", "horn", 0x1c1a1a, 0x703d78, "sugake", 0, 0x1c1a1a, "uesugi", ""],
  // 上杉神社伝来の金小札浅葱糸威二枚胴具足による復元。細部は必須表と出所の文書へ。
  ["直江兼続", "suji", "naoe_ai", 0xb08a3a, 0x5a9aa0, "sugake", 0, 0, "none", ""],
  ["北条氏照", "suji", "moon", 0x1c1a1a, 0x66513a, "okegawa", 0, 0x1c1a1a, "hojo", ""],
  ["北条氏規", "suji", "sun", 0x1c1a1a, 0x2e3a52, "okegawa", 0, 0x1c1a1a, "hojo", ""],
  ["北条氏邦", "suji", "kuwa_wide", 0x1c1a1a, 0x66513a, "sugake", 0, 0x1c1a1a, "hojo", ""],
  ["十河存保", "suji", "moon", 0x1c1a1a, 0x466270, "okegawa", 0, 0x1c1a1a, "miyoshi", ""],
  ["三好康長", "suji", "sun", 0x1c1a1a, 0x466270, "okegawa", 0, 0x1c1a1a, "miyoshi", ""],
  ["小早川隆景", "suji", "moon", 0x1c1a1a, 0x2e3a52, "okegawa", 0, 0x1c1a1a, "mori", ""],
  ["吉川元春", "suji", "sun", 0x1c1a1a, 0x9a2e20, "okegawa", 0, 0x1c1a1a, "mori", ""],
  ["吉川広家", "suji", "kuwa_wide", 0x1c1a1a, 0x2e3a52, "sugake", 0, 0x1c1a1a, "mori", ""],
  ["立花道雪", "suji", "moon", 0x1c1a1a, 0x9a2e20, "okegawa", 0, 0x1c1a1a, "otomo", ""],
  ["大友義統", "suji", "sun", 0x1c1a1a, 0xd8d0bc, "okegawa", 0, 0x1c1a1a, "otomo", ""],
  ["香宗我部親泰", "suji", "moon", 0x1c1a1a, 0xd8d0bc, "okegawa", 0, 0x1c1a1a, "chosokabe", ""],
  ["吉良親貞", "suji", "sun", 0x1c1a1a, 0xa88a3a, "okegawa", 0, 0x1c1a1a, "chosokabe", ""],
  ["谷忠澄", "suji", "kuwa_wide", 0x1c1a1a, 0x3c5a8a, "sugake", 0, 0x1c1a1a, "chosokabe", ""],
  ["福留親政", "suji", "horn", 0x1c1a1a, 0x485448, "sugake", 0, 0x1c1a1a, "chosokabe", ""],
  ["久武親信", "suji", "cross", 0x1c1a1a, 0x485448, "sugake", 0x2e3a42, 0, "chosokabe", ""],
  // 本の写真：黒糸威二枚胴具足（本多家伝来）。鹿角の脇立と肩の大数珠。
  ["本多忠勝", "suji", "honda_shika", 0x151312, 0x24211e, "kebiki", 0, 0x25221f, "honda", "1b6415c3"],
  ["榊原康政", "momonari", "none", 0x474239, 0x384d5d, "hotoke", 0, 0x3a3027, "none", "559d6146"],
  // 本の写真（伝酒井忠次所用の具足）。
  ["酒井忠次", "suji", "none", 0x24221f, 0x33445e, "okegawa", 0, 0x3a3430, "katabami", "ef24e26c"],
  ["石川数正", "suji", "horn", 0x1c1a1a, 0x3c5a8a, "sugake", 0, 0x1c1a1a, "tokugawa", ""],
  ["大久保忠世", "suji", "cross", 0x24221f, 0x2e3a52, "sugake", 0x7a1a12, 0, "okubo", ""],
  ["鳥居元忠", "suji", "shida", 0x1c1a1a, 0x413e32, "kebiki", 0x2e3a42, 0x1c1a1a, "tokugawa", ""],
  ["服部半蔵", "suji", "bellflower", 0x1c1a1a, 0x413e32, "kebiki", 0x2e3a42, 0x1c1a1a, "tokugawa", ""],
  ["松平家忠", "zunari", "kuwa", 0x29251f, 0x413e32, "kebiki", 0x2e3a42, 0x29251f, "tokugawa", ""],
  ["内藤信成", "zunari", "moon", 0x29251f, 0x413e32, "okegawa", 0x7a1a12, 0x29251f, "tokugawa", ""],
  ["松平信康", "zunari", "sun", 0x29251f, 0x413e32, "okegawa", 0x4a3a22, 0, "tokugawa", ""],
  // 本人所用は未確認。室町末の現存胴丸による復元。詳しい型と出所は必須表。
  ["下間頼廉", "suji", "none", 0x1c1a1a, 0x2e4468, "kebiki", 0, 0, "none", ""],
  // 地域の雑賀鉢と桃山期の桶側二枚胴による復元案。詳細は必須表と docs/generals_look_1108/鈴木孫一.md。
  ["鈴木孫一", "suji", "none", 0x1c1a1a, 0x1c1a1a, "okegawa", 0, 0x1c1a1a, "孫一の八咫烏", ""],
  // 信貴山の将。立物の伝来は未確認で、具足・威・羽織は復元案。
  ["松永久通", "suji", "none", 0x24221f, 0x6a3a1a, "okegawa", 0x8a6a2a, 0x24221f, "none", ""],
  // 長島で囲船を率いた林佐渡守。所用の兜・立物は未詳で、烏帽子形と月を固有の姿にしない。
  // 筋兜・黒漆具足、威と陣羽織の色は復元。木瓜は織田方の所属を示す。
  ["林秀貞", "suji", "none", 0x1c1a1a, 0x3c5a8a, "kebiki", 0x2e3a42, 0, "oda", ""],
  // 公記巻七の囲船の将・島田所之助。所用具足・立物・陣羽織の細部は未詳。
  // 林と同じ筋兜・黒漆具足を共用する復元。木瓜は織田方の所属で、固有の立物は付けない。
  ["島田所之助", "suji", "none", 0x1c1a1a, 0x3c5a8a, "kebiki", 0xcfc8b4, 0, "oda", ""],
  ["村井貞勝", "eboshi", "sun", 0x24221f, 0x4a4a4a, "kebiki", 0x7a1a12, 0x24221f, "oda", ""],
  // 長島の蜂屋兵庫頭。所用具足・立物は未詳。烏帽子形と大鍬形を本人固有の姿にしない。
  // 筋兜・黒漆具足、威と陣羽織の色は復元。木瓜は織田方の所属を示す。
  ["蜂屋頼隆", "suji", "none", 0x1c1a1a, 0x3c5a8a, "okegawa", 0x8a6a2a, 0x1c1a1a, "oda", ""],
  // 長近の所用兜の形と角は未確認。筋兜で補い、個人の具足へ織田木瓜を刻まない。
  ["金森長近", "suji", "none", 0x1c1a1a, 0x3c5a8a, "okegawa", 0x5a5a5a, 0x1c1a1a, "none", ""],
  ["塙直政", "eboshi", "cross", 0x1c1a1a, 0x3c5a8a, "okegawa", 0x2e3a42, 0x1c1a1a, "oda", ""],
  // 長島の上野守。本人所用の鉢・立物は未確認。烏帽子形と羊歯を固有の姿にしない。
  // 筋兜・黒漆具足、威と陣羽織の色は復元。織田木瓜は所属を示す。
  ["織田信包", "suji", "none", 0x1c1a1a, 0x8a6a2a, "sugake", 0x4a3a22, 0, "oda", ""],
  ["前田利久", "eboshi", "bellflower", 0x1c1a1a, 0x3c5a8a, "sugake", 0x4a3a22, 0x1c1a1a, "oda", ""],
  ["生駒家長", "namban", "kuwa", 0x29251f, 0x3c5a8a, "sugake", 0x4a3a22, 0x29251f, "oda", ""],
  ["山内一豊", "zunari", "yamauchi_biwa", 0x29251f, 0x3c5a8a, "kebiki", 0x4a3a22, 0x29251f, "kashiwa", ""],   // 枇杷耳形脇立（docs/generals_look_1108/山内一豊.md）。南蛮鉢・三日月は根拠が無いので頭形に   // 丸に三つ柏（山内家の紋。11/6 共通の係）
  ["中川重政", "namban", "sun", 0x29251f, 0x3c5a8a, "kebiki", 0x4a3a22, 0x29251f, "oda", ""],
  ["織田長益", "namban", "kuwa_wide", 0x29251f, 0x3c5a8a, "kebiki", 0x302b32, 0, "oda", ""],
  // 墨俣の伝承枠。所用品は未確認。十六世紀の紺糸威胴丸による復元案（詳しくは必須人物の表）。
  ["前野長康", "suji", "none", 0x1c1a1a, 0x232c40, "kebiki", 0, 0, "none", ""],
  ["菅屋長頼", "namban", "cross", 0x29251f, 0x3c5a8a, "okegawa", 0x302b32, 0x29251f, "oda", ""],
  ["福富秀勝", "namban", "shida", 0x29251f, 0x3c5a8a, "okegawa", 0x302b32, 0x29251f, "oda", ""],
  ["野々村正成", "namban", "bellflower", 0x29251f, 0x3c5a8a, "sugake", 0x302b32, 0x29251f, "oda", ""],
  ["水野信元", "zunari", "kuwa", 0x24221f, 0x6a7a2c, "sugake", 0, 0, "oda", ""],
  // 出所：京都国立博物館「紺糸威胴丸 兜・大袖付」https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/ の黒漆・筋兜・毛引威を参考。本人所用品は未確認で、天正十年の藤色の威・紺の陣羽織は伝統色の復元案。月の立物は付けない。木瓜は所属表示。
  ["毛利長秀", "suji", "none", 0x24221f, 0x9676b5, "kebiki", 0x233b52, 0x24221f, "oda", ""],
  ["曽根昌世", "zunari", "shida", 0x29251f, 0x9a2e20, "sugake", 0x4a3a22, 0x29251f, "takeda", ""],
  ["土屋昌続", "zunari", "bellflower", 0x3a2622, 0x9a2e20, "kebiki", 0x3a2622, 0, "takeda", ""],
  ["跡部勝資", "momonari", "kuwa", 0x24221f, 0x9a2e20, "kebiki", 0x302b32, 0x24221f, "takeda", ""],
  ["一条信龍", "momonari", "moon", 0x24221f, 0x9a2e20, "kebiki", 0x302b32, 0x24221f, "takeda", ""],
  ["保科正俊", "momonari", "sun", 0x24221f, 0x9a2e20, "okegawa", 0x302b32, 0x24221f, "takeda", ""],
  ["原昌胤", "momonari", "kuwa_wide", 0x24221f, 0x9a2e20, "okegawa", 0x302b32, 0x24221f, "takeda", ""],
  ["長坂光堅", "momonari", "horn", 0x24221f, 0x9a2e20, "okegawa", 0, 0, "takeda", ""],
  ["横田康景", "momonari", "cross", 0x24221f, 0x9a2e20, "sugake", 0, 0x24221f, "takeda", ""],
  ["今福虎孝", "momonari", "shida", 0x24221f, 0x9a2e20, "sugake", 0, 0x24221f, "takeda", ""],
  ["武田信実", "momonari", "bellflower", 0x24221f, 0x9a2e20, "sugake", 0, 0x24221f, "takeda", ""],
  ["小宮山昌友", "eboshi", "kuwa", 0x1c1a1a, 0x9a2e20, "kebiki", 0, 0x1c1a1a, "takeda", ""],
  ["斎藤朝信", "suji", "shida", 0x1c1a1a, 0x703d78, "kebiki", 0x2e3a42, 0x1c1a1a, "uesugi", ""],
  ["甘粕景持", "suji", "bellflower", 0x1c1a1a, 0x703d78, "kebiki", 0x2e3a42, 0x1c1a1a, "uesugi", ""],
  ["北条高広", "zunari", "kuwa", 0x4a3222, 0x6a7a2c, "kebiki", 0x2e3a42, 0x4a3222, "uesugi", ""],
  ["新発田長敦", "suji", "moon", 0x1c1a1a, 0x3c5a8a, "okegawa", 0x2e3a42, 0x1c1a1a, "uesugi", ""],
  ["山吉豊守", "eboshi", "sun", 0x29251f, 0xd8d0bc, "okegawa", 0x4a3a22, 0, "uesugi", ""],
  ["鬼小島弥太郎", "zunari", "kuwa_wide", 0x5e2418, 0x1c1a1a, "okegawa", 0x4a3a22, 0x5e2418, "uesugi", ""],
  ["吉江景資", "zunari", "horn", 0x4a3222, 0x6a4026, "sugake", 0x4a3a22, 0x4a3222, "uesugi", ""],
  ["竹俣慶綱", "momonari", "cross", 0x29251f, 0x3a6a9a, "sugake", 0x4a3a22, 0x29251f, "uesugi", ""],
  ["安田長秀", "zunari", "shida", 0x29251f, 0xa8281c, "sugake", 0x4a3a22, 0x29251f, "uesugi", ""],
  ["大熊朝秀", "zunari", "bellflower", 0x24221f, 0xa88a3a, "kebiki", 0x302b32, 0, "uesugi", ""],
  ["千坂景親", "momonari", "kuwa", 0x24221f, 0x5a643c, "kebiki", 0x302b32, 0x24221f, "uesugi", ""],
  ["北条綱成", "suji", "horn", 0x1c1a1a, 0x6a7a2c, "sugake", 0, 0x1c1a1a, "hojo", ""],
  ["松田憲秀", "suji", "cross", 0x1c1a1a, 0x66513a, "sugake", 0x7a1a12, 0, "hojo", ""],
  ["大道寺政繁", "suji", "shida", 0x1c1a1a, 0x66513a, "kebiki", 0x7a1a12, 0x1c1a1a, "hojo", ""],
  ["北条幻庵", "suji", "bellflower", 0x1c1a1a, 0x66513a, "kebiki", 0x7a1a12, 0x1c1a1a, "hojo", ""],
  ["清水康英", "zunari", "kuwa", 0x29251f, 0x66513a, "kebiki", 0x7a1a12, 0x29251f, "hojo", ""],
  ["笠原康勝", "zunari", "moon", 0x29251f, 0x66513a, "okegawa", 0x2e3a42, 0x29251f, "hojo", ""],
  ["石巻家貞", "zunari", "sun", 0x29251f, 0x66513a, "okegawa", 0x7a1a12, 0, "hojo", ""],
  ["多目元忠", "zunari", "kuwa_wide", 0x29251f, 0x66513a, "okegawa", 0x4a3a22, 0x29251f, "hojo", ""],
  ["内藤綱秀", "zunari", "horn", 0x29251f, 0x66513a, "sugake", 0x4a3a22, 0x29251f, "hojo", ""],
  ["大藤秀信", "zunari", "cross", 0x29251f, 0x66513a, "sugake", 0x4a3a22, 0x29251f, "hojo", ""],
  ["垪和氏続", "zunari", "shida", 0x29251f, 0x66513a, "sugake", 0x4a3a22, 0x29251f, "hojo", ""],
  ["北条氏忠", "zunari", "bellflower", 0x29251f, 0x66513a, "kebiki", 0x302b32, 0, "hojo", ""],
  ["三好政康", "suji", "kuwa_wide", 0x1c1a1a, 0x9a2e20, "sugake", 0, 0x1c1a1a, "miyoshi", ""],
  ["篠原自遁", "suji", "horn", 0x1c1a1a, 0xd8d0bc, "sugake", 0, 0x1c1a1a, "miyoshi", ""],
  ["福原貞俊", "suji", "horn", 0x1c1a1a, 0xa88a3a, "sugake", 0, 0x1c1a1a, "mori", ""],
  ["口羽通良", "suji", "cross", 0x1c1a1a, 0x5a643c, "sugake", 0xcfc8b4, 0, "mori", ""],
  ["児玉就方", "suji", "shida", 0x1c1a1a, 0x5a643c, "kebiki", 0xcfc8b4, 0x1c1a1a, "mori", ""],
  ["熊谷信直", "suji", "bellflower", 0x1c1a1a, 0x5a643c, "kebiki", 0xcfc8b4, 0x1c1a1a, "mori", ""],
  ["天野隆重", "zunari", "kuwa", 0x29251f, 0x5a643c, "kebiki", 0xcfc8b4, 0x29251f, "mori", ""],
  ["乃美宗勝", "zunari", "moon", 0x24221f, 0x4a3a2a, "okegawa", 0xcfc8b4, 0x24221f, "mori", ""],
  ["井上就在", "zunari", "sun", 0x29251f, 0x5a643c, "okegawa", 0x1f2a44, 0, "mori", ""],
  ["渡辺長", "zunari", "kuwa_wide", 0x29251f, 0x5a643c, "okegawa", 0x7a1a12, 0x29251f, "mori", ""],
  ["宍戸隆家", "zunari", "horn", 0x29251f, 0x5a643c, "sugake", 0x7a1a12, 0x29251f, "mori", ""],
  ["益田藤兼", "zunari", "cross", 0x29251f, 0x5a643c, "sugake", 0x7a1a12, 0x29251f, "mori", ""],
  ["平賀広相", "zunari", "shida", 0x29251f, 0x5a643c, "sugake", 0x7a1a12, 0x29251f, "mori", ""],
  ["三吉隆亮", "zunari", "bellflower", 0x29251f, 0x5a643c, "kebiki", 0x7a1a12, 0, "mori", ""],
  ["香川光景", "momonari", "kuwa", 0x24221f, 0x5a643c, "kebiki", 0x302b32, 0x24221f, "mori", ""],
  ["児玉就英", "momonari", "moon", 0x24221f, 0x3a4a3a, "kebiki", 0x2e3a2a, 0x24221f, "mori", ""],
  ["臼杵鑑速", "suji", "kuwa_wide", 0x1c1a1a, 0xd8d0bc, "sugake", 0, 0x1c1a1a, "otomo", ""],
  ["角隈石宗", "suji", "horn", 0x1c1a1a, 0x5a2a1c, "sugake", 0, 0x1c1a1a, "otomo", ""],
  ["佐伯惟教", "suji", "cross", 0x1c1a1a, 0x65597a, "sugake", 0x7a1a12, 0, "otomo", ""],
  ["田原親賢", "suji", "shida", 0x1c1a1a, 0x65597a, "kebiki", 0x7a1a12, 0x1c1a1a, "otomo", ""],
  ["朽網鑑康", "suji", "bellflower", 0x1c1a1a, 0x65597a, "kebiki", 0x7a1a12, 0x1c1a1a, "otomo", ""],
  ["志賀親守", "zunari", "kuwa", 0x29251f, 0x65597a, "kebiki", 0x7a1a12, 0x29251f, "otomo", ""],
  ["田北鑑重", "zunari", "moon", 0x29251f, 0x65597a, "okegawa", 0x7a1a12, 0x29251f, "otomo", ""],
  ["斎藤鎮実", "zunari", "sun", 0x29251f, 0x65597a, "okegawa", 0x7a1a12, 0, "otomo", ""],
  ["田原親宏", "zunari", "kuwa_wide", 0x29251f, 0x65597a, "okegawa", 0x7a1a12, 0x29251f, "otomo", ""],
  ["島津義弘", "suji", "kuwa_ken", 0x1c1a1a, 0x703d78, "kebiki", 0, 0, "shimazu", ""],
  ["島津歳久", "suji", "sun", 0x1c1a1a, 0xb0a890, "okegawa", 0, 0x1c1a1a, "shimazu", ""],
  // 家久所用品は未確認。豊久に伝わる紺糸威腹巻大袖付を手本にした復元案（docs/generals_look_1108/島津家久.md）。 K586 11/21（クラウドさ）：登用で一目で分かるよう丸に十字の前立（named_kacchu.js shimazu_juji・復元案）。
  ["島津家久", "suji", "shimazu_juji", 0x1c1a1a, 0x232c40, "kebiki", 0, 0, "shimazu", ""],
  ["新納忠元", "suji", "horn", 0x1c1a1a, 0xb0a890, "sugake", 0, 0x1c1a1a, "shimazu", ""],
  ["樺山善久", "suji", "cross", 0x1c1a1a, 0x493f34, "sugake", 0x8a6a2a, 0, "shimazu", ""],
  ["種子島時堯", "suji", "shida", 0x1c1a1a, 0x493f34, "kebiki", 0x8a6a2a, 0x1c1a1a, "shimazu", ""],
  ["北郷時久", "suji", "bellflower", 0x1c1a1a, 0x493f34, "kebiki", 0x8a6a2a, 0x1c1a1a, "shimazu", ""],
  ["鎌田政年", "zunari", "kuwa", 0x29251f, 0x493f34, "kebiki", 0x8a6a2a, 0x29251f, "shimazu", ""],
  ["鍋島直茂", "suji", "moon", 0x1c1a1a, 0xa88a3a, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["成松信勝", "suji", "bellflower", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["百武賢兼", "suji", "kuwa_wide", 0x1c1a1a, 0xb0a890, "sugake", 0, 0x1c1a1a, "none", ""],
  ["木下昌直", "zunari", "horn", 0x1c1a1a, 0x2e3a52, "sugake", 0, 0x1c1a1a, "none", ""],
  ["納富信景", "suji", "cross", 0x1c1a1a, 0x66513b, "sugake", 0x5a5a5a, 0, "none", ""],
  ["龍造寺長信", "suji", "shida", 0x1c1a1a, 0x66513b, "kebiki", 0x5a5a5a, 0x1c1a1a, "none", ""],
  ["江里口信常", "suji", "bellflower", 0x1c1a1a, 0x66513b, "kebiki", 0x5a5a5a, 0x1c1a1a, "none", ""],
  ["鍋島信房", "zunari", "kuwa", 0x29251f, 0x66513b, "kebiki", 0x5a5a5a, 0x29251f, "none", ""],
  ["桑名親光", "suji", "shida", 0x1c1a1a, 0x3c5a8a, "kebiki", 0x2e3a42, 0x1c1a1a, "chosokabe", ""],
  ["江村親家", "suji", "bellflower", 0x1c1a1a, 0x3c5a8a, "kebiki", 0x2e3a42, 0x1c1a1a, "chosokabe", ""],
  ["伊達晴宗", "suji", "moon", 0x1c1a1a, 0xb0a890, "okegawa", 0, 0x1c1a1a, "date", ""],
  ["遠藤基信", "zunari", "sun", 0x1c1a1a, 0x3c5a8a, "okegawa", 0, 0x1c1a1a, "date", ""],
  ["鬼庭良直", "zunari", "kuwa_wide", 0x1c1a1a, 0x2e3a52, "sugake", 0, 0x1c1a1a, "date", ""],
  ["留守政景", "zunari", "horn", 0x1c1a1a, 0x3c5a8a, "sugake", 0, 0x1c1a1a, "date", ""],
  ["石川昭光", "suji", "cross", 0x1c1a1a, 0x2d4058, "sugake", 0xcfc8b4, 0, "date", ""],
  ["白石宗実", "suji", "shida", 0x1c1a1a, 0x2d4058, "kebiki", 0x7a1a12, 0x1c1a1a, "date", ""],
  ["亘理元宗", "suji", "bellflower", 0x1c1a1a, 0x2d4058, "kebiki", 0x7a1a12, 0x1c1a1a, "date", ""],
  ["小梁川盛宗", "zunari", "kuwa", 0x29251f, 0x2d4058, "kebiki", 0x7a1a12, 0x29251f, "date", ""],
  ["金上盛備", "zunari", "sun", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["富田隆実", "zunari", "kuwa", 0x1c1a1a, 0x9a2e20, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["佐瀬種常", "zunari", "horn", 0x1c1a1a, 0x66513b, "sugake", 0, 0x1c1a1a, "none", ""],
  ["松本氏輔", "zunari", "cross", 0x1c1a1a, 0x66513b, "sugake", 0, 0x1c1a1a, "none", ""],
  ["針生盛幸", "zunari", "shida", 0x1c1a1a, 0x66513b, "sugake", 0x1f2a44, 0, "none", ""],
  ["新国貞通", "zunari", "bellflower", 0x1c1a1a, 0x66513b, "kebiki", 0x4a5a22, 0x1c1a1a, "none", ""],
  ["北信愛", "momonari", "kuwa_wide", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["九戸政実", "momonari", "moon", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["南部信直", "momonari", "cross", 0x1c1a1a, 0x66513b, "sugake", 0, 0x1c1a1a, "none", ""],
  ["桜庭直綱", "momonari", "shida", 0x1c1a1a, 0x66513b, "sugake", 0, 0x1c1a1a, "none", ""],
  ["八戸政栄", "momonari", "bellflower", 0x1c1a1a, 0x66513b, "sugake", 0x2e3a42, 0, "none", ""],
  ["東政勝", "momonari", "kuwa", 0x1c1a1a, 0x66513b, "kebiki", 0x7a1a12, 0x1c1a1a, "none", ""],
  ["里見義弘", "eboshi", "horn", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["加藤信景", "eboshi", "sun", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["正木頼忠", "eboshi", "shida", 0x1c1a1a, 0x66513b, "sugake", 0, 0x1c1a1a, "none", ""],
  ["和田昭為", "zunari", "moon", 0x1c1a1a, 0x2e3a52, "okegawa", 0, 0x1c1a1a, "satake", ""],
  ["小野崎義昌", "zunari", "sun", 0x1c1a1a, 0x9a2e20, "okegawa", 0, 0x1c1a1a, "satake", ""],
  ["車斯忠", "zunari", "kuwa_wide", 0x1c1a1a, 0x3c5a8a, "sugake", 0, 0x1c1a1a, "satake", ""],
  ["真壁氏幹", "zunari", "horn", 0x1c1a1a, 0x9a2e20, "sugake", 0, 0x1c1a1a, "satake", ""],
  ["東義久", "suji", "cross", 0x1c1a1a, 0x3e5474, "sugake", 0x8a6a2a, 0, "satake", ""],
  ["平岩親吉", "zunari", "kuwa_wide", 0x29251f, 0x413e32, "okegawa", 0x1f2a44, 0x29251f, "tokugawa", ""],
  ["高力清長", "zunari", "horn", 0x29251f, 0x413e32, "sugake", 0x1f2a44, 0x29251f, "tokugawa", ""],
  ["天野康景", "zunari", "cross", 0x29251f, 0x413e32, "sugake", 0x1f2a44, 0x29251f, "tokugawa", ""],
  ["渡辺守綱", "zunari", "shida", 0x29251f, 0x413e32, "sugake", 0xcfc8b4, 0x29251f, "tokugawa", ""],
  ["大久保忠佐", "zunari", "bellflower", 0x29251f, 0x413e32, "kebiki", 0xcfc8b4, 0, "tokugawa", ""],
  ["松井忠次", "momonari", "kuwa", 0x24221f, 0x413e32, "kebiki", 0x4a5a22, 0x24221f, "tokugawa", ""],
  ["松平信一", "momonari", "moon", 0x24221f, 0x413e32, "kebiki", 0x7a1a12, 0x24221f, "tokugawa", ""],
  ["本多広孝", "momonari", "sun", 0x24221f, 0x413e32, "okegawa", 0x7a1a12, 0x24221f, "tokugawa", ""],
  ["菅沼定盈", "momonari", "kuwa_wide", 0x24221f, 0x413e32, "okegawa", 0x302b32, 0x24221f, "tokugawa", ""],
  ["奥平貞能", "momonari", "horn", 0x24221f, 0x2e3a52, "okegawa", 0, 0, "tokugawa", ""],
  ["内藤家長", "momonari", "cross", 0x24221f, 0x2e3a52, "sugake", 0, 0x24221f, "tokugawa", ""],
  // 宇和島市蔵・土居家伝来の桃山〜江戸初期「黒糸威二枚胴具足」を型の手本に、慶長五年の内藤元長を黒漆・紫威・生成り陣羽織で復元（本人所用未確認）：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["内藤元長", "momonari", "none", 0x1c1a1a, 0x703d78, "sugake", 0xcfc8b4, 0, "none", ""],
  // 宇和島市蔵・土居家伝来の桃山〜江戸初期「黒糸威二枚胴具足」を型の手本に、慶長五年の松平近正を黒漆・萌黄威・生成り陣羽織で復元（本人所用未確認）：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["松平近正", "momonari", "none", 0x1c1a1a, 0x6a7a2c, "sugake", 0xcfc8b4, 0, "none", ""],
  // 宇和島市蔵・土居家伝来の桃山〜江戸初期「黒糸威二枚胴具足」を型の手本に、慶長五年の上林竹庵を黒漆・朽葉威・生成り陣羽織で復元（本人所用未確認）：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["上林竹庵", "momonari", "none", 0x1c1a1a, 0xa88a3a, "sugake", 0xcfc8b4, 0, "none", ""],
  // 宇和島市蔵・土居家伝来の桃山〜江戸初期「黒糸威二枚胴具足」を型の手本に、慶長五年の深尾清十郎を黒漆・浅葱威・生成り陣羽織で復元（本人所用未確認）：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["深尾清十郎", "momonari", "none", 0x1c1a1a, 0x4a7a86, "sugake", 0xcfc8b4, 0, "none", ""],
  ["大須賀康高", "momonari", "shida", 0x24221f, 0x2e3a52, "sugake", 0, 0x24221f, "tokugawa", ""],
  ["阿部正勝", "momonari", "bellflower", 0x24221f, 0x2e3a52, "sugake", 0, 0x24221f, "tokugawa", ""],
  ["植村家存", "eboshi", "kuwa", 0x1c1a1a, 0x2e3a52, "kebiki", 0, 0x1c1a1a, "tokugawa", ""],
  ["七里頼周", "namban", "bellflower", 0x1c1a1a, 0x66513b, "sugake", 0, 0x1c1a1a, "none", ""],
  ["下間頼照", "suji", "horn", 0x2a2420, 0x4a3a2a, "sugake", 0x3a3430, 0x2a2420, "none", ""],
  // 鉢伏の守将は『信長公記』巻八の専修寺・阿波賀三郎兄弟による。
  // https://www.library-archives.pref.fukui.lg.jp/fukui/07/kenshi/T2/T2-4-01-05-04-03.htm
  // 本人の具足は未確認。筋兜・黒漆の胴丸を復元案とし、立物・陣羽織・家紋は足さない。
  ["阿波賀三郎", "suji", "none", 0x1c1a1a, 0x6a2a5a, "kebiki", 0, 0, "none", ""],
  // 出所：京都国立博物館「紺糸威胴丸 兜・大袖付」（室町・十六世紀、建勲神社蔵） https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
  // 天正三年の西光寺真敬。本人所用の具足・肖像は未確認。筋兜・黒漆胴丸を型の手本に、伝統色の水浅葱の毛引威で復元する案。立物・陣羽織・面頬・家紋は補わず、写真番号も空欄。
  ["西光寺真敬", "suji", "none", 0x1c1a1a, 0x80aba9, "kebiki", 0, 0, "none", ""],
  ["杉浦玄任", "suji", "cross", 0x2a2420, 0x3c5a8a, "sugake", 0x3a2a1a, 0, "none", ""],
  ["下間仲之", "eboshi", "moon", 0x1c1a1a, 0x66513b, "kebiki", 0x2e3a42, 0x1c1a1a, "none", ""],
  ["土橋守重", "suji", "moon", 0x151312, 0x3a3a3a, "okegawa", 0xcfc8b4, 0x151312, "none", ""],
  ["太田宗正", "namban", "kuwa_wide", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  // 村上水軍の将。所用具足は未確認。南蛮兜は復元案。
  ["村上武吉", "namban", "cross", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["村上吉充", "zunari", "horn", 0x1c1a1a, 0xd8d0bc, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["平岡房実", "zunari", "kuwa", 0x1c1a1a, 0xd8d0bc, "sugake", 0, 0x1c1a1a, "none", ""],
  ["壬生綱雄", "suji", "shida", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["武田信豊", "eboshi", "moon", 0x1c1a1a, 0x9a2e20, "kebiki", 0x2e3a42, 0, "takeda", ""],
  // 山梨県立博物館の軍陣影解説にある、日輪の前立と白熊の諏訪法性兜にちなむ姿。
  // https://www.museum.pref.yamanashi.jp/pdfdata/nenpou/nenpouh17.pdf
  ["武田信玄", "suji", "sun", 0x221c18, 0xa8281c, "kebiki", 0x7a1a12, 0x221c18, "takeda", ""],
  ["北条氏康", "momonari", "kuwa", 0x24221f, 0x66513a, "kebiki", 0xcfc8b4, 0x24221f, "hojo", ""],
  // 長政の所用具足は未確認。肖像は高野山持明院の浅井長政像。萌黄の威は復元案。
  ["浅井長政", "suji", "moon", 0x1c1a1a, 0x3c5a48, "sugake", 0x2a3a30, 0, "azai", ""],
  // 義景の所用具足は未確認。肖像は心月寺の朝倉義景像。烏帽子形の兜と萌黄の威は復元案。
  ["朝倉義景", "eboshi", "sun", 0x24221f, 0x3a5a3a, "kebiki", 0x3a4a2a, 0, "asakura", ""],
  // 野田・福島：長逸の十字前立は裏付け未確認のため外す。具足・衣の色は復元案。
  ["三好長逸", "suji", "none", 0x24221f, 0xd8d0bc, "sugake", 0x2a3a4a, 0, "miyoshi", ""],
  // 公記の籠城衆・三好山城守。本人の具足・立物・陣羽織は未確認。黒漆の筋兜と素懸威で補い、固有の飾りは付けない。
  ["三好山城守", "suji", "none", 0x1c1a1a, 0x466270, "sugake", 0, 0, "miyoshi", ""],
  // 宗渭本人の具足・立物・陣羽織は未確認。黒漆の筋兜と素懸威で補い、固有の飾りは付けない。
  ["三好宗渭", "suji", "none", 0x1c1a1a, 0xb0a890, "sugake", 0, 0, "miyoshi", ""],
  // 元就の具足は下の ARMOR_RESEARCH_3 で毛利博物館の色々威腹巻（伝元就所用・重文）に重ねる（K348 11/19）。肖像は毛利博物館の毛利元就像。
  ["毛利元就", "momonari", "sun", 0x24221f, 0x5a643c, "okegawa", 0x302b32, 0x24221f, "mori", ""],
  ["島津貴久", "zunari", "moon", 0x29251f, 0x493f34, "okegawa", 0x8a6a2a, 0x29251f, "shimazu", ""],
  ["神保長職", "zunari", "cross", 0x1c1a1a, 0x2e3a52, "okegawa", 0, 0, "none", ""],
  ["畠山義綱", "momonari", "shida", 0x1c1a1a, 0xd8d0bc, "okegawa", 0, 0, "none", ""],
  ["藤林長門守", "eboshi", "bellflower", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  // 父子の当日の具足は未詳。南蛮鉢や固有の立物を断定せず、筋兜・黒漆の復元案。
  ["北畠具房", "suji", "none", 0x1c1a1a, 0x2e3a52, "okegawa", 0x4a2a5a, 0, "kitabatake", ""],
  ["森可成", "suji", "kuwa_sun", 0x24221f, 0x2e3a52, "kebiki", 0x4a5a22, 0x24221f, "tsuru", ""],  // K157：森可成の兜は伝わらないので、同じ永禄の織田家の筋兜に多い鍬形に日輪の前立を手本に推した（平たい金の円盤一枚にしない）
  // 長島の伊賀伊賀守。所用具足・立物は未詳。大鍬形を本人固有の姿にしない。
  // 筋兜・黒漆の具足・威の色は復元。木瓜は織田方の所属を示す。
  ["安藤守就", "suji", "none", 0x24221f, 0x2e3a52, "kebiki", 0xcfc8b4, 0x24221f, "oda", ""],
  ["氏家直元", "zunari", "none", 0x24221f, 0x9a2e20, "kebiki", 0, 0x24221f, "none", ""],
  // 公記巻七の氏家左京亮（直昌）。元亀二年に討死した父・直元の姿を流用しない。
  // 所用具足・立物・陣羽織は未詳。筋兜と黒漆具足は既存部品による復元で、立物なし。
  // 木瓜は織田方の所属を示す。本人の家紋や当日の旗印と断定しない。
  ["氏家直昌", "suji", "none", 0x1c1a1a, 0xb0a890, "kebiki", 0x2e3a42, 0, "oda", ""],
  ["真田幸隆", "eboshi", "kuwa_wide", 0x1c1a1a, 0x9a2e20, "okegawa", 0x2e3a42, 0x1c1a1a, "takeda", ""],
  ["柿崎景家", "momonari", "moon", 0x1c1a1a, 0x2a3a5a, "kebiki", 0x4a2a5a, 0x1c1a1a, "uesugi", ""],
  // 久政所用は未確認。室町末の黒漆・紺糸毛引威胴丸による復元。家紋は持明院の寿像の交差した櫂。
  ["浅井久政", "suji", "none", 0x1c1a1a, 0x232c40, "kebiki", 0, 0, "hisamasa_kai", ""],
  ["磯野員昌", "suji", "none", 0x2a1c18, 0x7a5a2a, "okegawa", 0x1f2a44, 0x2a1c18, "azai", ""],
  // 本人所用は未確認。室町末の紺糸威胴丸を型とする復元案。細部は必須表、出所は本人の調べ書き。
  ["遠藤直経", "suji", "kuwa", 0x1c1a1a, 0x232c40, "kebiki", 0, 0, "none", "https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/"],
  ["海北綱親", "zunari", "horn", 0x1c1a1a, 0xa88a3a, "sugake", 0, 0x1c1a1a, "azai", ""],
  // 景健本人所用は未確認。室町末の現存胴丸を型とする復元案。細部と出所は docs/generals_look_1108/朝倉景健.md。
  ["朝倉景健", "suji", "none", 0x1c1a1a, 0x232c40, "kebiki", 0, 0, "asakura", "https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/"],
  ["朝倉景鏡", "suji", "none", 0x24221f, 0x3a5a3a, "okegawa", 0x8a6a2a, 0x24221f, "asakura", ""],
  ["山崎吉家", "suji", "none", 0x24221f, 0x2e3a52, "sugake", 0x3a6a72, 0x24221f, "asakura", ""],
  ["三好義継", "suji", "shida", 0x1c1a1a, 0x466270, "kebiki", 0xcfc8b4, 0x1c1a1a, "miyoshi", ""],
  ["篠原長房", "suji", "bellflower", 0x1c1a1a, 0x466270, "kebiki", 0xcfc8b4, 0x1c1a1a, "miyoshi", ""],
  ["平手汎秀", "suji", "none", 0x24221f, 0x9a7a3a, "okegawa", 0x7a1a12, 0, "oda", ""],
  // 長島での所用具足・立物は未確認。羊歯を固有の印にせず、筋兜と黒漆の具足で復元する。
  // 威と陣羽織の色も復元。織田木瓜は所属を示し、個人の馬印は補わない。
  ["織田信広", "suji", "none", 0x1c1a1a, 0x6a6a6a, "okegawa", 0x6a1a14, 0x1c1a1a, "oda", ""],
  // 公記巻七の津田孫十郎（信次）。所用具足・立物・陣羽織は未詳。
  // 筋兜と黒漆具足は復元。信広と同じ部品を共用し、織田木瓜は所属だけを示す。
  ["織田信次", "suji", "none", 0x1c1a1a, 0xb0a890, "okegawa", 0x6a1a14, 0x1c1a1a, "oda", ""],
  // 公記巻七の早尾口先陣・不破河内守。所用具足・立物・陣羽織は未詳。
  // 筋兜・黒漆具足は共通部品による復元。固有の立物や陣羽織を創作せず、木瓜は織田方の所属だけを示す。
  ["不破光治", "suji", "none", 0x1c1a1a, 0xd8d0bc, "okegawa", 0, 0, "oda", ""],
  // 長島の浅井新八。所用具足は未詳。筋兜・黒漆具足と威の色は復元。
  // 個人の立物・陣羽織は補わず、木瓜は織田方の所属だけを示す。
  ["浅井新八", "suji", "none", 0x1c1a1a, 0xa88a3a, "sugake", 0, 0, "oda", ""],
  // 公記巻七の一江口御伴衆・梶原平次。諱と所用具足は未詳。
  // https://ja.wikisource.org/wiki/信長公記
  // 筋兜・黒漆具足は共通部品で復元。固有の立物・陣羽織・個人紋は補わない。
  ["梶原平次", "suji", "none", 0x1c1a1a, 0x6a6a6a, "sugake", 0, 0, "none", ""],
  // 公記巻七の早尾口先陣・篠橋攻め衆、飯沼勘平。所用具足は未詳。
  // 筋兜・黒漆の素懸威は共通部品による復元。立物・陣羽織は補わず、木瓜は所属のみを示す。
  ["飯沼勘平", "suji", "none", 0x1c1a1a, 0x2e3a52, "sugake", 0, 0, "oda", ""],
  // 志賀での所用具足と立物は未確認。鉢・威・陣羽織は復元とし、個人の印と誤認する桔梗を付けない。
  ["織田信治", "suji", "none", 0x1c1a1a, 0xd8d0bc, "okegawa", 0x5a1a14, 0x1c1a1a, "oda", ""],
  ["小山田虎満", "eboshi", "horn", 0x1c1a1a, 0x9a2e20, "okegawa", 0x2e3a42, 0x1c1a1a, "takeda", ""],
  ["赤尾清綱", "suji", "cross", 0x2a2420, 0x7a2a1c, "sugake", 0x3a2a22, 0, "azai", ""],
  ["阿閉貞征", "suji", "shida", 0x1c1a1a, 0x6a7a2c, "kebiki", 0x2e3a42, 0x1c1a1a, "azai", ""],
  ["大野木秀俊", "suji", "bellflower", 0x1c1a1a, 0x6a7a2c, "kebiki", 0x2e3a42, 0x1c1a1a, "azai", ""],
  ["真柄直隆", "zunari", "horn", 0x1c1a1a, 0xb0a890, "sugake", 0, 0x1c1a1a, "asakura", ""],
  ["魚住景固", "suji", "cross", 0x1c1a1a, 0x6a7a2c, "sugake", 0x2e3a42, 0, "asakura", ""],
  ["前波吉継", "suji", "shida", 0x1c1a1a, 0xd8d0bc, "kebiki", 0x2e3a42, 0x1c1a1a, "asakura", ""],
  ["印牧能信", "suji", "bellflower", 0x1c1a1a, 0xd8d0bc, "kebiki", 0x2e3a42, 0x1c1a1a, "asakura", ""],
  ["朝倉景隆", "zunari", "kuwa", 0x29251f, 0x735535, "kebiki", 0x2e3a42, 0x29251f, "asakura", ""],
  ["堀江景忠", "zunari", "moon", 0x29251f, 0x735535, "okegawa", 0x7a1a12, 0x29251f, "asakura", ""],
  ["岩成友通", "zunari", "none", 0x24221f, 0x2a4a5a, "kebiki", 0x4a5a22, 0x24221f, "miyoshi", ""],
  ["香西長信", "zunari", "moon", 0x29251f, 0x466270, "okegawa", 0x2e3a42, 0x29251f, "miyoshi", ""],
  ["吉弘鑑理", "zunari", "horn", 0x29251f, 0x65597a, "sugake", 0x7a1a12, 0x29251f, "otomo", ""],
  ["吉岡長増", "zunari", "cross", 0x29251f, 0x65597a, "sugake", 0x7a1a12, 0x29251f, "otomo", ""],
  ["中野宗時", "zunari", "moon", 0x29251f, 0x2d4058, "okegawa", 0x5a5a5a, 0x29251f, "date", ""],
  ["石川高信", "zunari", "kuwa", 0x1c1a1a, 0x3c5a8a, "kebiki", 0x2e3a42, 0x1c1a1a, "none", ""],
  ["里見義堯", "eboshi", "bellflower", 0x1c1a1a, 0x2e3a52, "sugake", 0, 0x1c1a1a, "none", ""],
  ["寺島職定", "zunari", "bellflower", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["小島職鎮", "momonari", "kuwa", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["芳賀高定", "eboshi", "moon", 0x1c1a1a, 0x66513b, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["織田秀信", "zunari", "kuwa", 0x1c1a1a, 0x3c5a8a, "sugake", 0xcfc8b4, 0x1c1a1a, "oda", ""],
  // 本人所用の一領は未確認。室町末の現存最上胴を型とする復元案（詳しくは必須表と出所の紙）。
  ["長宗我部盛親", "suji", "none", 0x1c1a1a, 0x3c5a8a, "sugake", 0, 0, "chosokabe", ""],
  ["伊達政宗", "suji", "date_moon", 0x16191b, 0x232c40, "hotoke", 0, 0x16191b, "date", ""],
  ["最上義光", "namban", "sun", 0x1c1a1a, 0x66513b, "okegawa", 0, 0, "none", ""],
  // 佐竹史料館の伝義宣所用・人色皮包仏胴黒糸威具足。細部は必須表、出所は佐竹義宣の調べ書き。
  ["佐竹義宣", "suji", "satake_kemushi", 0x1c1a1a, 0x1c1a1a, "hotoke", 0, 0x1c1a1a, "satake", ""],
  ["石田三成", "suji", "sun", 0x1c1a1a, 0xa8281c, "sugake", 0, 0, "none", ""],
  // 大坂城内の復元案。本人の初着甲冑と成人の具足を混同しない（出所は docs/generals_look_1108/豊臣秀頼.md）。
  ["豊臣秀頼", "momonari", "none", 0x1c1a1a, 0xd8d0bc, "sugake", 0, 0, "toyotomi", ""],
  // 当日所用は未確認。宇喜多家臣・伝花房正成所用の桃山期紺糸威二枚胴を手本とする復元案。
  ["宇喜多秀家", "zunari", "none", 0x1c1a1a, 0x232c40, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["小早川秀秋", "suji", "hideaki_ushiro", 0x1c1a1a, 0x6a3a62, "kebiki", 0xa8281c, 0, "none", ""],
  ["前田利長", "zunari", "kuwa", 0x1c1a1a, 0x5a2a1c, "okegawa", 0, 0, "maeda", ""],
  ["加藤清正", "zunari", "none", 0xae945d, 0xb38a60, "katahada", 0, 0x875749, "none", "a5a1c499"],
  ["黒田長政", "zunari", "kuwa", 0x1c1a1a, 0x6a2a5a, "okegawa", 0, 0, "kuroda", ""],
  ["立花宗茂", "momonari", "cross", 0x1c1a1a, 0x3c5a8a, "okegawa", 0, 0, "none", ""],
  // 林原美術館の伝池田輝政所用「黒漆塗黒糸威菱綴桶側二枚胴具足」（光政が先祖顕彰で仕立てた見込み）。黒漆の桶側胴に黒糸威。
  //   兜の形は確かめられず、前からの烏帽子形を復元案として残す（頭形・筋・桃形は同じ見た目の将と重なる）。根拠の無い羊歯の前立は外した（docs/generals_look_1108/池田輝政.md）
  ["池田輝政", "eboshi", "none", 0x1c1a1a, 0x2a2622, "okegawa", 0, 0, "ageha", ""],
  ["細川忠興", "zunari", "feather", 0x181717, 0x2c2b29, "kebiki", 0, 0x28201e, "none", "48e4b5c5"],
  ["藤堂高虎", "tokan", "todo_tokan", 0x1c1a1a, 0x232c40, "okegawa", 0, 0, "todo", ""],
  ["大谷吉継", "zunari", "moon", 0x1c1a1a, 0x66513b, "okegawa", 0x5a5a5a, 0, "none", ""],
  ["島津忠恒", "zunari", "sun", 0x29251f, 0x493f34, "okegawa", 0xcfc8b4, 0, "shimazu", ""],
  // 久能山東照宮の秀忠所用「茶糸威具足」に威の色を寄せる。鉢・胴・面頬は復元、立物は未確認のため付けない（docs/generals_look_1108/徳川秀忠.md）。
  ["徳川秀忠", "suji", "none", 0x1c1a1a, 0x6a4026, "kebiki", 0, 0x1c1a1a, "tokugawa", "久能山東照宮・茶糸威具足"],
  // 彦根城博物館の伝直政所用・朱漆塗仏二枚胴具足。角元なし・元は黒糸威。天衝付きの別具足と混同しない。
  ["井伊直政", "zunari", "none", 0xa52b1c, 0x1c1a1a, "hotoke", 0, 0x96291e, "ii", "https://hikone-castle-museum.jp/collection/237.html"],
  ["結城秀康", "eboshi", "kuwa_wide", 0x1c1a1a, 0x413e32, "okegawa", 0x2e3a42, 0x1c1a1a, "tokugawa", ""],
  ["大久保忠隣", "eboshi", "horn", 0x1c1a1a, 0x413e32, "okegawa", 0x2e3a42, 0x1c1a1a, "tokugawa", ""],
  ["酒井家次", "eboshi", "cross", 0x1c1a1a, 0x413e32, "okegawa", 0x2e3a42, 0x1c1a1a, "tokugawa", ""],
  // 久能山東照宮の伝所用・五十二間筋兜と紺絲威。三鈷剣は既存形で補う（胴以下は復元案）。
  ["島左近", "suji", "sankoken", 0x1c1a1a, 0x232c40, "okegawa", 0, 0x1c1a1a, "none", ""],
  ["片桐且元", "zunari", "moon", 0x1c1a1a, 0x9a2e20, "okegawa", 0, 0x1c1a1a, "toyotomi", ""],
  ["大野治長", "zunari", "sun", 0x1c1a1a, 0xd8d0bc, "okegawa", 0, 0x1c1a1a, "toyotomi", ""],
  ["加藤嘉明", "zunari", "kuwa_wide", 0x1c1a1a, 0xd8d0bc, "sugake", 0, 0x1c1a1a, "toyotomi", ""],
  ["蜂須賀家政", "momonari", "horn", 0x1c1a1a, 0xd8d0bc, "sugake", 0, 0x1c1a1a, "toyotomi", ""],
  // 本人所用は未確認。宇和島市の桃山〜江戸初期の具足を型の手本とする復元案（docs/generals_look_1108/明石全登.md）。
  ["明石全登", "momonari", "none", 0x1c1a1a, 0xd8d0bc, "sugake", 0, 0x1c1a1a, "none", ""],
  // 出所：宇和島市「黒糸威二枚胴具足」（https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html）。慶長十九年の型の手本で本人所用は未確認、紅梅の威は伝統の色の復元案（docs/generals_look_1108/明石全延.md）。
  ["明石全延", "momonari", "none", 0x1c1a1a, 0xa85a5a, "sugake", 0, 0, "none", ""],
  ["黒田如水", "zunari", "moon", 0x1c1a1a, 0xd8d0bc, "okegawa", 0, 0x1c1a1a, "kuroda", ""],
  ["鍋島勝茂", "momonari", "sun", 0x1c1a1a, 0x66513b, "okegawa", 0xab784b, 0, "none", ""],
  ["真田幸村", "suji", "honda_shika", 0x8e1f16, 0xb8342a, "okegawa", 0, 0, "sanada", ""],  // K293 11/14：鹿角の脇立（真田幸村の絵姿）。本多の鹿角と同じ形を使い回す
  ["津野親忠", "zunari", "moon", 0x29251f, 0xd8d0bc, "okegawa", 0x2e3a42, 0x29251f, "chosokabe", ""],
  ["楯岡満茂", "zunari", "sun", 0x1c1a1a, 0x66513b, "okegawa", 0xa8764a, 0x1c1a1a, "none", ""],
  ["松平忠吉", "eboshi", "shida", 0x1c1a1a, 0x413e32, "sugake", 0x4a3a22, 0, "tokugawa", ""],
  // 本多忠朝：本多家の黒具足。黒漆の六十二間筋兜に剣形の鍬形（父忠勝の鹿角は付けない）、黒糸の毛引威、立葵（復元案。docs/kacchu_k15_tokugawa.md）
  ["本多忠朝", "suji", "kuwa_ken", 0x1c1a1a, 0x1c1a1a, "kebiki", 0x2a2a2a, 0x1c1a1a, "honda", ""],
  // 賢忠寺蔵・革包茶糸威二枚胴具足による復元。大坂当日の着用は未確認（出所は docs/generals_look_1108/水野勝成.md）。
  ["水野勝成", "zunari", "mizuno_shikami", 0x4a3222, 0x6a4026, "okegawa", 0, 0x3a2a20, "mizuno", ""],
  ["本多忠政", "namban", "moon", 0x151312, 0x2a2a2a, "kebiki", 0x2a2a2a, 0x151312, "honda", ""],
  // 11/10：東軍に付いた外様の四人（京極・田中・可児・真田信之）が徳川葵の紋になっていたのを、家の紋（田中・可児は確かな紋の形が無いので無し）に。
  ["京極高知", "namban", "sun", 0x29251f, 0x413e32, "kebiki", 0x4a3a22, 0x29251f, "kyogoku", ""],
  ["田中吉政", "namban", "kuwa_wide", 0x29251f, 0x413e32, "kebiki", 0x302b32, 0, "none", ""],
  ["浅野長政", "namban", "horn", 0x29251f, 0x413e32, "okegawa", 0x302b32, 0x29251f, "tokugawa", ""],
  ["浅野長晟", "momonari", "none", 0x1c1a1a, 0x6a4026, "okegawa", 0, 0, "asano", ""],
  // 樫井・1615年。所用品は未確認。東京国立博物館の桃山期黒糸威二枚胴具足を時代の手本に、頭形・縹威・紺羽織の伝統色の復元案：https://online.bunka.go.jp/heritages/detail/132537
  ["亀田高綱", "zunari", "none", 0x1c1a1a, 0x3c5a8a, "okegawa", 0x232c40, 0, "none", ""],
  // 上田流和風堂「武具」①④の伝樫井所用・風折烏帽子形兜付仏胴と緋地陣羽織を既存形で近似。紺威は復元案：https://www.ueda-soukoryu.com/武具/
  ["上田宗箇", "eboshi", "none", 0x1c1a1a, 0x232c40, "hotoke", 0x9a2e20, 0x3a2a20, "none", ""],
  // 樫井・1615年。所用品は未確認。東京国立博物館の桃山期黒糸威二枚胴具足を時代の手本に、桃形・萌黄威・生成羽織の伝統色の復元案：https://online.bunka.go.jp/heritages/detail/132537
  ["浅野知近", "momonari", "none", 0x1c1a1a, 0x6a7a2c, "okegawa", 0xcfc8b4, 0, "none", ""],
  // 樫井・1615年。所用品は未確認。東京国立博物館の桃山期黒糸威二枚胴具足を時代の手本に、筋兜・紫威・緋羽織の伝統色の復元案：https://online.bunka.go.jp/heritages/detail/132537
  ["岡部則綱", "suji", "none", 0x1c1a1a, 0x703d78, "okegawa", 0x9a2e20, 0, "none", ""],
  ["仙石秀久", "sengoku_kasa", "sengoku_shida", 0x1c1a1a, 0x232c40, "kebiki", 0, 0x1c1a1a, "eiraku", "https://museum.umic.jp/hakubutsukan/collection/item/0009-2.html"],
  ["可児才蔵", "namban", "bellflower", 0x29251f, 0x413e32, "sugake", 0x302b32, 0x29251f, "none", ""],
  ["平野長泰", "zunari", "kuwa", 0x24221f, 0xb0a890, "sugake", 0, 0, "tokugawa", ""],
  ["糟屋武則", "zunari", "moon", 0x24221f, 0xa88a3a, "sugake", 0, 0x24221f, "tokugawa", ""],
  ["真田信之", "zunari", "sun", 0x24221f, 0xa88a3a, "kebiki", 0, 0x24221f, "sanada", ""],
  // 12/05 F24（古い人形の残り：第二次上田の真田信繁・戸次川の伊集院久宣は武将表の顔があるのに具足の定めが無く、古い部品の人形のままだった）。
  // 真田左衛門佐信繁（慶長五年・第二次上田）：本人所用は未確認。大坂の陣の赤備え（真田幸村の行）は十四年後の姿なので遡らせない。
  //   父昌幸・伯父信綱の家の型（筋兜・桶側胴・六文銭）を手本に推し、威は二人と色を分けて縹（docs/status/k697esc/README.md）。
  ["真田左衛門佐信繁", "suji", "none", 0x1c1a1a, 0x2e4a6a, "okegawa", 0, 0, "sanada", ""],
  // 伊集院久宣（天正十四年・戸次川）：本人所用は未確認。主家島津の貴久・忠恒の頭形・桶側胴の型を手本に推し、
  //   units_data.js の伊集院久宣（胴 0x2a2622・威 0x4a3a2a・黒の陣羽織・島津の紋）の色のまま
  ["伊集院久宣", "zunari", "none", 0x2a2622, 0x4a3a2a, "okegawa", 0x2a2a2a, 0, "shimazu", ""],
  // 伝所用・皺革包胴丸具足を参考にした略復元。革包は既存の平滑な胴で近似し、未確認の日輪は付けない。
  // 黒と威の色・頭形の鉢は復元案。出所：docs/generals_look_1108/小西行長.md
  ["小西行長", "zunari", "none", 0x1c1a1a, 0xb0a890, "hotoke", 0, 0, "konishi", ""],
  ["相良頼房", "zunari", "kuwa_wide", 0x1c1a1a, 0xa88a3a, "sugake", 0, 0x1c1a1a, "umebachi", ""],
  ["脇坂安治", "momonari", "kuwa_wide", 0x1c1a1a, 0x66513b, "okegawa", 0xab784b, 0x1c1a1a, "none", ""],
  ["長束正家", "suji", "cross", 0x1c1a1a, 0xb39a61, "sugake", 0x2e3a42, 0, "toyotomi", ""],
  // 同時代の黒糸威二枚胴具足を型の手本とする復元案。本人所用ではない（docs/generals_look_1108/大野治房.md）。
  ["大野治房", "suji", "none", 0x1c1a1a, 0x1c1a1a, "okegawa", 0, 0x1c1a1a, "none", "https://online.bunka.go.jp/heritages/detail/132537"],
  ["薄田兼相", "suji", "bellflower", 0x2a1c18, 0x7a5a2a, "kebiki", 0x8a6a2a, 0x2a1c18, "toyotomi", ""],
  // 木津川口の九鬼。後年の豊臣紋は付けない。所用具足・立物は未確認で、黒漆の無立物として復元。
  ["九鬼嘉隆", "zunari", "none", 0x1c1a1a, 0x2a3a5a, "kebiki", 0xcfc8b4, 0x1c1a1a, "none", ""],
  ["毛利秀元", "momonari", "kuwa_wide", 0x24221f, 0x5a643c, "okegawa", 0x7a1a12, 0x24221f, "mori", ""],
  ["安国寺恵瓊", "momonari", "horn", 0x24221f, 0xa88a3a, "okegawa", 0, 0, "mori", ""],
  ["久武親直", "zunari", "sun", 0x29251f, 0x485448, "okegawa", 0x5a5a5a, 0, "chosokabe", ""],
  ["桑名吉成", "zunari", "kuwa_wide", 0x29251f, 0x485448, "okegawa", 0xcfc8b4, 0x29251f, "chosokabe", ""],
  ["天童頼澄", "momonari", "horn", 0x1c1a1a, 0x66513b, "okegawa", 0xab784b, 0x1c1a1a, "none", ""],
  ["龍造寺政家", "eboshi", "horn", 0x1c1a1a, 0x66513b, "okegawa", 0xae7a4c, 0x1c1a1a, "none", ""],
  ["最上義俊", "zunari", "moon", 0x1c1a1a, 0xb0a890, "sugake", 0, 0x1c1a1a, "none", ""],
  // 前田育徳会蔵の本人所用・黒漆塗本小札紫糸桜紋柄威二枚胴具足による復元案。当日着用は未確認（docs/generals_look_1108/前田利常.md）。
  ["前田利常", "suji", "kuwa_ken", 0x1c1a1a, 0x5a3a6a, "kebiki", 0, 0x1c1a1a, "maeda", "前田育徳会・黒漆塗本小札紫糸桜紋柄威二枚胴具足"],
  ["山内忠義", "eboshi", "kuwa_wide", 0x1c1a1a, 0x66513b, "okegawa", 0xae7a4c, 0, "none", ""],
  ["池田忠雄", "namban", "cross", 0x1c1a1a, 0x66513b, "okegawa", 0xb17c4d, 0x1c1a1a, "none", ""],
  // 井伊直孝：井伊の赤備え。朱漆の頭形兜に金の天衝、朱漆の桶側胴に紺糸威（直政の仏胴・赤糸とは分ける。彦根城博物館の井伊家伝来の朱具足の型。復元案）
  ["井伊直孝", "zunari", "ii_tentsuki", 0xa52b1c, 0x6b5a40, "okegawa", 0, 0xa52b1c, "ii", "https://hikone-castle-museum.jp/collection/238.html"],   // 伝直孝所用・朱漆塗燻韋威縫延腰取二枚胴具足（頭形・金の大天衝脇立）。燻韋の威、縫延は桶側で近似
  // 松平忠直：伝大坂陣所用の緋威鉄五枚胴具足。鹿角と五枚胴は既存形で略復元（細部は必須表、出所は docs/generals_look_1108/松平忠直.md）。
  ["松平忠直", "suji", "honda_shika", 0x1c1a1a, 0x9a2e20, "sugake", 0, 0x1c1a1a, "none", ""],
  // 小笠原秀政：信濃守護の家（三階菱）。頭形兜に大鍬形、萌黄糸の桶側胴、鼠の陣羽織。葵は付けない（復元案）
  ["小笠原秀政", "zunari", "kuwa_wide", 0x24221f, 0x6a7a2c, "okegawa", 0x5a5a5a, 0x24221f, "none", ""],
  // 12/05 クラウド k15持ち主（歴史好き bot「名のある武将なのに並の侍と同じ」）：天王寺口の徳川方の列の将。本人所用は未確認。桃山〜江戸初期の当世具足の型と伝統色による復元案。
  ["秋田実季", "suji", "kuwa_wide", 0x1c1a1a, 0xd8d0bc, "okegawa", 0x6a2a3a, 0x1c1a1a, "none", ""],
  ["内藤忠興", "zunari", "moon", 0x6a3c24, 0xb09ac8, "okegawa", 0xa88a3a, 0x24221f, "none", ""],
  ["諏訪忠澄", "momonari", "sun", 0x22241e, 0x2e5a46, "kebiki", 0x2e3e30, 0, "none", ""],
  ["後藤又兵衛", "zunari", "moon", 0x2a2624, 0xa88a3a, "okegawa", 0x2a2a2a, 0x2a2624, "toyotomi", ""],
  // 毛利勝永：伝所用の白糸威水牛形兜を既存の水牛脇立で略復元。錣と伝来品の注意は必須表で重ねる（docs/generals_look_1108/毛利勝永.md）。
  ["毛利勝永", "momonari", "bull", 0x1c1a1a, 0x2e3a52, "sugake", 0x9a2418, 0x1c1a1a, "none", ""],
  // 鴫野（慶長十九年・1614）の不足七将。本人所用は未確認。桃山〜江戸初期の型と伝統色による復元案。
  // 須田長義：宇和島市蔵・土居家伝来「黒糸威二枚胴具足」を型の手本にした復元案（https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html）。紺の威・縹の陣羽織は伝統色の補完。
  ["須田長義", "momonari", "none", 0x1c1a1a, 0x232c40, "sugake", 0x3c5a8a, 0, "none", ""],
  // 安田能元：宇和島市蔵・土居家伝来「黒糸威二枚胴具足」を型の手本にした復元案（https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html）。縹の威・縹の陣羽織は伝統色の補完。
  ["安田能元", "momonari", "none", 0x1c1a1a, 0x3c5a8a, "sugake", 0x3c5a8a, 0, "none", ""],
  // 水原親憲：宇和島市蔵・土居家伝来「黒糸威二枚胴具足」を型の手本にした復元案（https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html）。萌黄の威・縹の陣羽織は伝統色の補完。
  ["水原親憲", "momonari", "none", 0x1c1a1a, 0x6a7a2c, "sugake", 0x3c5a8a, 0, "none", ""],
  // 井上頼次：宇和島市蔵・土居家伝来「黒糸威二枚胴具足」を型の手本にした復元案（https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html）。紫の威・萌黄の陣羽織は伝統色の補完。
  ["井上頼次", "momonari", "none", 0x1c1a1a, 0x5a3a6a, "sugake", 0x6a7a2c, 0, "none", ""],
  // 渡辺糺：宇和島市蔵・土居家伝来「黒糸威二枚胴具足」を型の手本にした復元案（https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html）。緋の威・縹の陣羽織は伝統色の補完。
  ["渡辺糺", "momonari", "none", 0x1c1a1a, 0x9a2e20, "sugake", 0x3c5a8a, 0, "none", ""],
  // 穴澤盛秀：宇和島市蔵・土居家伝来「黒糸威二枚胴具足」を型の手本にした復元案（https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html）。朽葉の威・緋の陣羽織は伝統色の補完。
  ["穴澤盛秀", "momonari", "none", 0x1c1a1a, 0x8a6a3a, "sugake", 0x9a2e20, 0, "none", ""],
  // 竹田永翁：宇和島市蔵・土居家伝来「黒糸威二枚胴具足」を型の手本にした復元案（https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html）。白の威・紺の陣羽織は伝統色の補完。
  ["竹田永翁", "momonari", "none", 0x1c1a1a, 0xd8d0bc, "sugake", 0x232c40, 0, "none", ""],
  // 木村宗明：重成の一族。頭形兜に小鍬形、木村家の萌黄糸を桶側胴に（復元案）
  ["木村宗明", "zunari", "kuwa", 0x2a2420, 0x5a7a3a, "okegawa", 0, 0x2a2420, "toyotomi", ""],
  // 真田大助（幸昌）：十五歳。赤備えの朱漆の頭形兜に大鍬形と六文銭、白糸の毛引威。父の鹿角・陣羽織は付けない（復元案）
  ["真田大助", "zunari", "kuwa_wide", 0x8e1f16, 0xe0d8c4, "kebiki", 0, 0, "sanada", ""],
  // 所用品は未確認。同時代の土居家伝来具足を型の手本とする復元案（詳しくは必須表と出所の紙）。
  ["木村重成", "momonari", "none", 0x1c1a1a, 0xd8d0bc, "sugake", 0, 0, "none", "同時代の型による復元案"],
  ["榊原康勝", "suji", "cross", 0x24221f, 0xb8342a, "okegawa", 0x2e3a42, 0, "tokugawa", ""],
  ["松井宗信", "suji", "kuwa", 0x221816, 0x9a2e20, "okegawa", 0x6a2418, 0, "imagawa", ""],
  ["服部小平太", "suji", "moon", 0x24221f, 0x3c5a8a, "okegawa", 0x3a2a22, 0x24221f, "none", ""],
  ["各務元正", "suji", "none", 0x24221f, 0x9a2e20, "okegawa", 0x4a2a5a, 0x24221f, "none", ""],
  ["栗山善助", "suji", "kuwa_wide", 0x24221f, 0x2a2a2a, "sugake", 0x2a2a2a, 0x24221f, "kuroda", ""],
  ["谷衛好", "suji", "horn", 0x24221f, 0x4a4a2a, "sugake", 0x7a1a12, 0x24221f, "none", ""],
  ["藤掛永勝", "suji", "cross", 0x2a2420, 0xd8d0bc, "sugake", 0x3a2e24, 0, "azai", ""],
  ["団忠正", "suji", "shida", 0x24221f, 0x3c5a8a, "kebiki", 0x5a5a5a, 0x24221f, "none", ""],
  // 龍興の所用具足は未確認。斎藤の紋と紫の威は復元案。
  ["斎藤龍興", "zunari", "sun", 0x22241e, 0x6a5a8a, "okegawa", 0x4a3a5a, 0x22241e, "saito", ""],
  // 信貴山の将。立物の伝来は未確認で、具足・威・羽織は復元案。
  ["筒井順慶", "zunari", "none", 0x24221f, 0x2a3346, "kebiki", 0x8a6a2a, 0x24221f, "umebachi", ""],
  // 本能寺の先手。月の立物は未確認で、黒漆の具足は復元案。
  ["斎藤利三", "zunari", "none", 0x1c1a1a, 0x2e3a52, "okegawa", 0x3a6a72, 0x1c1a1a, "akechi", ""],
  // 小姓三兄弟の立物は未確認。具足は復元案、本能寺では戦の小袖指定を優先する。
  ["森蘭丸", "zunari", "none", 0x24221f, 0x3c5a8a, "okegawa", 0x2a2622, 0, "oda", ""],
  ["森坊丸", "zunari", "none", 0x24221f, 0x3c5a8a, "okegawa", 0x7a1a12, 0x24221f, "oda", ""],
  ["森力丸", "zunari", "none", 0x24221f, 0x3c5a8a, "sugake", 0x4a2a5a, 0x24221f, "oda", ""],
  ["奥平信昌", "zunari", "cross", 0x24221f, 0x4a3a2a, "sugake", 0xcfc8b4, 0x24221f, "okudaira", ""],
  ["鳥居強右衛門", "zunari", "shida", 0x2a2622, 0x4a3a2a, "sugake", 0x8a6a2a, 0x2a2622, "none", ""],
  // 伝：江戸の軍記に、赤地の錦の直垂・胸白の具足・八龍を打った五枚兜とある。実物は未確認。八龍は鉢の前の龍（humans.js の KB_DRAGON）で示す。
  ["今川義元", "suji", "none", 0x221816, 0xd8d0bc, "kebiki", 0x9e241b, 0, "imagawa", ""],
  ["大沢勘兵衛", "momonari", "kuwa", 0x2a2420, 0x3c5a8a, "kebiki", 0x4a3a22, 0x2a2420, "none", ""],
  ["日比野下野守", "momonari", "moon", 0x22241e, 0x6b6a4a, "kebiki", 0x3a4632, 0x22241e, "none", ""],
  ["長井甲斐守", "momonari", "sun", 0x22241e, 0x5a5a3a, "okegawa", 0x4a5a22, 0x22241e, "none", ""],
  ["戸田勝成", "momonari", "kuwa_wide", 0x24221f, 0x4a4a2a, "okegawa", 0x4a5a22, 0x24221f, "none", ""],
  // 大坂夏の陣図屏風の鹿角・赤備えと同時代の桶側二枚胴による復元案。出所：docs/generals_look_1108/真田信繁.md。
  ["真田信繁", "zunari", "sanada_rokumon", 0x8e1f16, 0x232c40, "okegawa", 0, 0x8e1f16, "sanada", ""],   // K292 11/14：鹿角の脇立＋六連銭の前立
  ["今福浄閑", "momonari", "cross", 0x2a2420, 0x7a2a1c, "sugake", 0x3a2a1a, 0x2a2420, "takeda", ""],
  ["河窪信実", "momonari", "shida", 0x2a2420, 0x9a2e20, "sugake", 0x3a2a22, 0x2a2420, "takeda", ""],
  ["島津豊久", "momonari", "bellflower", 0x1c1a1a, 0x2a2a2a, "sugake", 0x2a2a2a, 0x1c1a1a, "shimazu", ""],
  ["平塚為広", "eboshi", "kuwa", 0x24221f, 0x5a5a3a, "kebiki", 0x3a3a2a, 0x24221f, "none", ""],
  ["今川方の侍大将", "eboshi", "moon", 0x221816, 0x9a2e20, "kebiki", 0x7a2418, 0, "imagawa", ""],
  ["稲田弾正", "eboshi", "sun", 0x22241e, 0x6a5a8a, "kebiki", 0x3a3048, 0x22241e, "saito", ""],
  ["浅井の殿の侍大将", "eboshi", "kuwa_wide", 0x2e2a26, 0x3c5a48, "okegawa", 0x7a1a12, 0x2e2a26, "azai", ""],
  ["朝倉の侍大将", "eboshi", "horn", 0x33291f, 0x7a5a2a, "okegawa", 0x4a3a1a, 0x33291f, "asakura", ""],
  ["吉田出雲守", "eboshi", "cross", 0x24221f, 0x5a4630, "okegawa", 0x7a1a12, 0x24221f, "none", ""],
  ["毛利新介", "eboshi", "shida", 0x2a2420, 0x7a2a1c, "sugake", 0x2a2622, 0, "none", ""],
  // 桶狭間（永禄三年）の直盛は、井伊の赤備え（天正十年以後の直政）より前。黒漆に紺糸の復元案で、所用品は未確認。
  ["井伊直盛", "eboshi", "none", 0x1c1a1a, 0x2e3a52, "sugake", 0x22405a, 0x1c1a1a, "ii", ""],
  ["由比正信", "namban", "kuwa", 0x221816, 0x9a2e20, "sugake", 0x6a2418, 0x221816, "imagawa", ""],
  ["足立六兵衛", "namban", "moon", 0x22241e, 0x6a5a8a, "kebiki", 0x7a1a12, 0x22241e, "saito", ""],
  ["日根野弘就", "suji", "none", 0x22241e, 0x9a2e20, "kebiki", 0x3a6a72, 0x22241e, "saito", ""],
  ["長井道利", "suji", "none", 0x22241e, 0x9a2e20, "kebiki", 0xcfc8b4, 0, "saito", ""],
  ["建部秀明", "namban", "horn", 0x24221f, 0x3a5a3a, "okegawa", 0x7a1a12, 0x24221f, "none", ""],
  ["北畠具教", "suji", "none", 0x1c1a1a, 0x7a2a5a, "okegawa", 0x4a2a4a, 0x1c1a1a, "kitabatake", ""],
  ["日置大膳", "namban", "shida", 0x2a2420, 0x6a4a2a, "okegawa", 0x7a1a12, 0x2a2420, "none", ""],
  ["池田勝正", "suji", "none", 0x24221f, 0x6a7a2c, "sugake", 0x8a6a2a, 0x24221f, "none", ""],
  ["坂井政尚", "suji", "kuwa", 0x2a2420, 0x5a2a1c, "sugake", 0x3a2a1a, 0, "none", ""],
  ["正覚院豪盛", "suji", "none", 0x2a2420, 0x8a6a2a, "sugake", 0xcfc8b4, 0x2a2420, "none", ""],
  ["河合吉統", "suji", "none", 0x24221f, 0xa88a3a, "kebiki", 0x22405a, 0x24221f, "asakura", ""],
  // 刀根坂の討死名にある詫美越後守。所用具足・個人紋は未確認のため、筋兜と黒漆の具足で補う。
  // 朝倉紋は所属の目印。固有の立物・陣羽織・馬印は創作しない。
  ["詫美越後守", "suji", "none", 0x24221f, 0x2e3a52, "kebiki", 0, 0x24221f, "asakura", ""],
  ["竹中重治", "suji", "kuwa_wide", 0x1c1a1a, 0x3a3a3a, "kebiki", 0x7a1a12, 0x1c1a1a, "none", ""],
  ["下間頼旦", "suji", "horn", 0x2a2420, 0x5a4a3a, "kebiki", 0xcfc8b4, 0x2a2420, "none", ""],
  ["座光寺為清", "suji", "cross", 0x3a2622, 0x7a2a1c, "okegawa", 0xcfc8b4, 0, "takeda", ""],
  ["河田長親", "suji", "shida", 0x1c1a1a, 0x2a3a5a, "okegawa", 0x5a5a5a, 0x1c1a1a, "none", ""],
  ["海老名友清", "suji", "bellflower", 0x24221f, 0xa88a3a, "okegawa", 0x3a2a1a, 0x24221f, "none", ""],
  ["村上元吉", "zunari", "kuwa", 0x24221f, 0x6a2a1a, "sugake", 0xcfc8b4, 0x24221f, "none", ""],
  ["別所吉親", "zunari", "moon", 0x2a2420, 0xb0a890, "sugake", 0x3a2a1a, 0x2a2420, "none", ""],
  ["生石治家", "zunari", "sun", 0x24221f, 0x3a4a3a, "sugake", 0x8a4a28, 0, "none", ""],
  ["池田知正", "zunari", "kuwa_wide", 0x24221f, 0x2e3a52, "kebiki", 0x7a1a12, 0x24221f, "none", ""],
  // 有岡の岸の砦の将。立物の裏付けは未確認なので、無立物の復元案とする。
  ["渡辺勘大夫", "zunari", "none", 0x2a2420, 0x5a4630, "kebiki", 0x5a5a5a, 0x2a2420, "none", ""],
  ["百地丹波", "zunari", "cross", 0x2a2622, 0x3a3a3a, "kebiki", 0x8a6a2a, 0x2a2622, "none", ""],
  // 天正九年の百田藤兵衛。所用具足は未確認。京博紹介の室町末の筋兜・黒漆毛引威を型とし、萌黄糸と紫の陣羽織は伝統色の復元案。出所：https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/ （人物と補完範囲：docs/generals_look_1108/百田藤兵衛.md）。
  ["百田藤兵衛", "suji", "none", 0x1c1a1a, 0x9ca86a, "kebiki", 0x703d78, 0, "none", ""],
  ["滝野吉政", "zunari", "shida", 0x2a2622, 0x4a3a2a, "okegawa", 0x5a5a5a, 0x2a2622, "none", ""],
  // 鳥取の守将。月・桔梗の立物は未確認。具足の色と羽織は復元案。
  ["奈佐日本之介", "zunari", "none", 0x24221f, 0x8a6a2a, "okegawa", 0x1f2a44, 0, "none", ""],
  // 鳥取の山名旧臣。所用の具足・個人紋は未確認で、筋兜・桶側胴を共用する復元案。
  // 参戦と所属：https://www.cgr.mlit.go.jp/tottori/tono/25shisanmeguri/fudoki_h19/totorijyou/shiro3.html
  ["中村春続", "suji", "none", 0x24221f, 0xb8342a, "okegawa", 0x7a1a12, 0, "none", ""],
  ["森下道誉", "momonari", "kuwa", 0x24221f, 0x4a3a2a, "okegawa", 0x8a6a2a, 0x24221f, "none", ""],
  // 出所：長野市立博物館『博物館だより』79号 https://www.city.nagano.nagano.jp/museum/pdf/dayori/79.pdf の小山田備中守（昌成）。本人所用品は未確認で、天正十年の黒漆・桃形兜・朽葉の威・白茶の陣羽織は伝統色の復元案。立物は付けず、武田菱は所属表示。
  ["小山田昌行", "momonari", "none", 0x24221f, 0x8a6a3a, "sugake", 0xcfc8b4, 0x24221f, "takeda", ""],
  // 高遠の守将。固有の立物は未確認。武田方の色を保つ推定復元。
  ["諏訪勝右衛門", "momonari", "none", 0x2a2420, 0x7a2a1c, "sugake", 0x8a6a2a, 0x2a2420, "takeda", ""],
  // 田野での立物の着用は未確認。甲冑と威の色は復元案とし、立物は創作しない。
  ["武田信勝", "momonari", "none", 0x1c1a1a, 0xa8281c, "sugake", 0x7a1a12, 0x1c1a1a, "takeda", ""],
  ["小宮山友晴", "momonari", "horn", 0x3a2622, 0x7a2a1c, "kebiki", 0x2a2622, 0, "takeda", ""],
  ["明智秀満", "namban", "akechi_ears", 0x20201b, 0x5b483c, "hotoke", 0, 0x352822, "akechi", "23582d96"],
  ["安田国継", "momonari", "shida", 0x24221f, 0x4a4a5a, "kebiki", 0x2a2a32, 0x24221f, "akechi", ""],
  // 出所：文化遺産データベース「鉄錆地桃形四枚矧二段眉庇南蛮兜」https://online.bunka.go.jp/db/heritages/detail/175334 （室町後期以降の桃形の型だけを参考）。
  // 天正七年の有岡の城将。本人所用品は未確認。黒漆桶側胴・浅葱威は伝統の色の復元案で、手本の蛇目・花菱・萌黄威は借りず、立物・陣羽織・面頬・個人紋は補わない。
  ["荒木久左衛門", "momonari", "none", 0x24221f, 0x4a8a9a, "okegawa", 0, 0, "none", ""],
  // 上ろう塚で内応した将。具足・陣羽織・紋は未確認。既存の筋兜・桶側胴を使い、立物と紋は付けない。
  ["中西新八郎", "suji", "none", 0x24221f, 0x6a7a2c, "okegawa", 0, 0, "none", ""],
  // 承禎の所用品ではなく、近江の垣見家伝来品による同時代の型の復元案。詳しくは必須人物の表と調査記録。
  ["六角義賢", "zunari", "none", 0x1c1a1a, 0x232c40, "kebiki", 0, 0, "none", ""],
  // 鳥取の守将。月・桔梗の立物は未確認。具足の色と羽織は復元案。
  ["吉川経家", "eboshi", "none", 0x24221f, 0x3a4a3a, "okegawa", 0x7a1a12, 0, "none", ""],
  ["羽柴秀長", "eboshi", "sun", 0x2a2420, 0x9a7a3a, "sugake", 0x6a4a1c, 0x2a2420, "toyotomi", ""],
  // 千石堀・根来寺の寄せ手。定次の所用具足・立物・陣羽織は未確認（docs/generals_look_1108/筒井定次.md）。筋兜・桶側胴と縹糸の威の復元案、紋は筒井の梅鉢。
  ["筒井定次", "suji", "none", 0x1c1a1a, 0x4a6a8a, "okegawa", 0, 0, "umebachi", ""],
  // 11/9 豊臣B：戦に名で出るのに具足の無かった武将。所用具足・立物・紋は未確認のため、筋兜と威の色だけの復元案（同じ見た目を作らないよう威の色を分けた）
  ["並河易家", "suji", "none", 0x1c1a1a, 0x485931, "sugake", 0, 0, "none", ""],
  ["中山勘解由", "suji", "none", 0x1c1a1a, 0x591f52, "kebiki", 0, 0, "none", ""],
  ["伊木遠雄", "suji", "none", 0x1c1a1a, 0x447942, "okegawa", 0, 0, "none", ""],
  ["加藤光泰", "suji", "none", 0x1c1a1a, 0x2a5b79, "kebiki", 0, 0, "none", ""],
  ["大島杢之助", "suji", "none", 0x1c1a1a, 0x72792a, "okegawa", 0, 0, "none", ""],
  ["大石信濃守", "suji", "none", 0x1c1a1a, 0x682a79, "sugake", 0, 0, "none", ""],
  ["奥田忠次", "suji", "none", 0x1c1a1a, 0x42795d, "kebiki", 0, 0, "none", ""],
  ["宇多頼忠", "suji", "none", 0x1c1a1a, 0x794d42, "okegawa", 0, 0, "none", ""],
  ["小川祐忠", "suji", "none", 0x1c1a1a, 0x5b9935, "kebiki", 0, 0, "none", ""],
  ["山角康定", "suji", "none", 0x1c1a1a, 0x993578, "okegawa", 0, 0, "none", ""],
  ["御牧兼顕", "suji", "none", 0x1c1a1a, 0x998754, "kebiki", 0, 0, "none", ""],
  ["戸次統常", "suji", "none", 0x1c1a1a, 0x735499, "okegawa", 0, 0, "none", ""],
  ["木造長政", "suji", "none", 0x1c1a1a, 0x54995f, "sugake", 0, 0, "none", ""],
  ["本多政重", "suji", "none", 0x1c1a1a, 0x591f26, "kebiki", 0, 0, "none", ""],
  ["松倉重政", "suji", "none", 0x1c1a1a, 0x1f3759, "okegawa", 0, 0, "none", ""],
  ["松平康頼", "suji", "none", 0x1c1a1a, 0x48591f, "sugake", 0, 0, "none", ""],
  ["松田康郷", "suji", "none", 0x1c1a1a, 0x31594d, "okegawa", 0, 0, "none", ""],
  ["松田政近", "suji", "none", 0x1c1a1a, 0x594131, "sugake", 0, 0, "none", ""],
  ["正木丹波守", "suji", "none", 0x1c1a1a, 0x261f59, "kebiki", 0, 0, "none", ""],
  ["池田長吉", "suji", "none", 0x1c1a1a, 0x792a4e, "sugake", 0, 0, "none", ""],
  ["津田信春", "suji", "none", 0x1c1a1a, 0x426b79, "kebiki", 0, 0, "none", ""],
  ["津田掃部", "suji", "none", 0x1c1a1a, 0x797642, "okegawa", 0, 0, "none", ""],
  ["浅井政澄", "suji", "none", 0x1c1a1a, 0x664279, "sugake", 0, 0, "none", ""],
  ["溝尾茂朝", "suji", "none", 0x1c1a1a, 0x769954, "kebiki", 0, 0, "none", ""],
  ["熊井越中守", "suji", "none", 0x1c1a1a, 0x99548a, "okegawa", 0, 0, "none", ""],
  ["片倉重綱", "suji", "none", 0x1c1a1a, 0x549992, "sugake", 0, 0, "none", ""],
  ["狩野一庵", "suji", "none", 0x1c1a1a, 0x997335, "kebiki", 0, 0, "none", ""],
  ["猿渡信光", "suji", "none", 0x1c1a1a, 0x563599, "okegawa", 0, 0, "none", ""],
  ["神保相茂", "suji", "none", 0x1c1a1a, 0x359939, "sugake", 0, 0, "none", ""],
  ["羽柴秀勝", "suji", "none", 0x1c1a1a, 0x525931, "sugake", 0, 0, "none", ""],
  ["芥田悪六兵衛", "suji", "none", 0x1c1a1a, 0x511f59, "kebiki", 0, 0, "none", ""],
  ["蒲生郷舎", "suji", "none", 0x1c1a1a, 0x592f1f, "sugake", 0, 0, "none", ""],
  ["藤田信吉", "suji", "none", 0x1c1a1a, 0x313159, "kebiki", 0, 0, "none", ""],
  ["西光寺真敬", "suji", "none", 0x1c1a1a, 0x527942, "okegawa", 0, 0, "none", ""],
  ["近藤出羽守", "suji", "none", 0x1c1a1a, 0x794262, "sugake", 0, 0, "none", ""],
  ["金子家重", "suji", "none", 0x1c1a1a, 0x796b2a, "okegawa", 0, 0, "none", ""],
  ["鈴木大膳", "suji", "none", 0x1c1a1a, 0x542a79, "sugake", 0, 0, "none", ""],
  ["長谷川守知", "suji", "none", 0x1c1a1a, 0x42794f, "kebiki", 0, 0, "none", ""],
  ["長谷川秀一", "suji", "none", 0x1c1a1a, 0x794245, "okegawa", 0, 0, "none", ""],
  // 阿波一宮城の城将（長宗我部方）。所用の具足・紋は未確認（docs/generals_look_1108/江村親俊.md）。筋兜・毛引威の朽葉糸の復元案、立物と紋は付けない。
  ["江村親俊", "suji", "none", 0x1c1a1a, 0x8a5a2a, "kebiki", 0, 0, "none", ""],
  // 11/9 豊臣B：豊臣編の戦に名のある武将として出るのに見た目の無かった人。所用の具足は見つからず（docs/generals_look_1108/豊臣編_復元案_1109.md）。
  //   筋兜・立物なしの復元案。威の色は同じ鉢の人と重ならない色、紋は家の旗が既にある時だけ。
  ["一柳直末", "suji", "none", 0x1c1a1a, 0x6a2a4a, "okegawa", 0, 0, "none", ""],
  // 一柳直盛（河田・米野で池田と渡る）。所用の具足は確かめられず、兄の直末と分けた復元案。紋は一柳の釘抜（docs/generals_look_1108/一柳直盛.md）
  ["一柳直盛", "zunari", "none", 0x1c1a1a, 0x6a7a2c, "okegawa", 0, 0, "kuginuki", ""],
  ["間宮康俊", "suji", "none", 0x1c1a1a, 0x3a6a5a, "kebiki", 0, 0, "hojo", ""],
  ["北条氏勝", "suji", "none", 0x1c1a1a, 0x8a7a3a, "okegawa", 0, 0, "hojo", ""],
  ["池田元助", "suji", "none", 0x1c1a1a, 0x2a4a6a, "okegawa", 0, 0, "none", ""],
  ["島津忠隣", "suji", "none", 0x1c1a1a, 0x7a3a2a, "kebiki", 0, 0, "shimazu", ""],
  ["戸川達安", "suji", "none", 0x1c1a1a, 0x5a5a7a, "okegawa", 0, 0, "none", ""],
  ["柴田勝政", "suji", "none", 0x1c1a1a, 0x4a5a2a, "kebiki", 0, 0, "none", ""],
  ["桑山重晴", "suji", "none", 0x1c1a1a, 0x9a6a5a, "okegawa", 0, 0, "none", ""],
  ["伊勢貞興", "suji", "none", 0x1c1a1a, 0x3a3a6a, "kebiki", 0, 0, "akechi", ""],
  // 11/9 豊臣B：徳川編の戦に名のある武将として出るのに見た目の無かった七人。所用の具足は見つからず、筋兜・立物なしの復元案（docs/generals_look_1108/徳川編_復元案_1109.md）。
  ["有馬豊氏", "suji", "none", 0x1c1a1a, 0x5a7a4a, "okegawa", 0, 0, "none", ""],
  ["浅野幸長", "suji", "none", 0x1c1a1a, 0x8a4a6a, "okegawa", 0, 0, "asano", ""],
  ["淡輪重政", "suji", "none", 0x1c1a1a, 0x4a3a2a, "kebiki", 0, 0, "none", ""],
  ["百々綱家", "suji", "none", 0x1c1a1a, 0x6a6a3a, "kebiki", 0, 0, "none", ""],
  // 河田・米野（慶長五年）。宇和島市蔵・土居家伝来の桃山～江戸初期の二枚胴具足を型の手本に、浅葱威・紺の陣羽織とした伝統色の復元案。本人所用品は未確認：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["池田長吉", "momonari", "none", 0x1c1a1a, 0x4a7a86, "sugake", 0x232c40, 0, "ageha", ""],
  // 河田・米野（慶長五年）。宇和島市蔵・土居家伝来の桃山～江戸初期の二枚胴具足を型の手本に、朽葉威・紫の陣羽織とした伝統色の復元案。本人所用品・個人紋は未確認：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["木造長政", "momonari", "none", 0x1c1a1a, 0x8a6a3a, "sugake", 0x703d78, 0, "none", ""],
  // 米野（慶長五年）。宇和島市蔵・土居家伝来の桃山～江戸初期の二枚胴具足を型の手本に、緋威・生成の陣羽織とした伝統色の復元案。本人所用品・個人紋は未確認：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["飯沼長資", "momonari", "none", 0x1c1a1a, 0x9a2e20, "sugake", 0xd8d0bc, 0, "none", ""],
  ["石田正澄", "suji", "none", 0x1c1a1a, 0x2a5a5a, "okegawa", 0, 0, "ishida", ""],
  ["石田正継", "suji", "none", 0x1c1a1a, 0x7a5a7a, "kebiki", 0, 0, "ishida", ""],
  ["蜂須賀至鎮", "suji", "none", 0x1c1a1a, 0x9a4a3a, "okegawa", 0, 0, "hachisuka", ""],
  // 第二次上田（慶長五年）の刈田の将。宇和島市の桃山期・二枚胴を型に、朽葉の威・萌黄の羽織で補う伝統色の復元案（所用品未確認）：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["牧野康成", "momonari", "none", 0x1c1a1a, 0xa88a3a, "sugake", 0x769442, 0, "kashiwa", ""],
  // 井伊美術館「菱綴佛胴具足（伝・森忠政所用）」の頭形・仏胴を略す。紫の威は伝統色の復元案、上田での着用は未確認：https://www.ii-museum.jp/複製-蜂須賀正勝
  ["森忠政", "zunari", "none", 0x1c1a1a, 0x785482, "hotoke", 0, 0, "tsuru", ""],
  // 奥平家昌所用は未確認。父・信昌の品は移さず、宇和島市の桃山期・二枚胴と白糸・縹の羽織による伝統色の復元案：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["奥平家昌", "momonari", "none", 0x1c1a1a, 0xd8d0bc, "sugake", 0x4a7a9a, 0, "okudaira", ""],
  // 本多康重の成人時の所用品は未確認。宇和島市の桃山期・二枚胴に縹の威・生成りの羽織を合わせる伝統色の復元案（童具足は使わない）：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["本多康重", "momonari", "none", 0x1c1a1a, 0x4a7a9a, "sugake", 0xd8d0bc, 0, "honda", ""],
  // 菅沼忠政所用・個人紋は未確認。宇和島市の桃山期・二枚胴を型に、萌黄の威・紫の羽織で補う伝統色の復元案：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["菅沼忠政", "momonari", "none", 0x1c1a1a, 0x769442, "sugake", 0x785482, 0, "none", ""],
  // 戸田一西所用・個人紋は未確認。宇和島市の桃山期・二枚胴を型に、緋の威・朽葉の羽織で補う伝統色の復元案：https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html
  ["戸田一西", "momonari", "none", 0x1c1a1a, 0xb8342a, "sugake", 0xa88a3a, 0, "none", ""],
  ["木下雅楽助", "eboshi", "kuwa_wide", 0x24221f, 0x66513b, "sugake", 0xcfc8b4, 0x24221f, "none", ""],
  ["中川金右衛門", "eboshi", "horn", 0x24221f, 0x3c5a8a, "sugake", 0x4a3a22, 0, "none", ""],
  ["山田新右衛門", "eboshi", "cross", 0x24221f, 0x66513b, "kebiki", 0xcfc8b4, 0x24221f, "none", ""],
  ["氏家卜全", "eboshi", "shida", 0x24221f, 0x66513b, "kebiki", 0x7a1a12, 0, "none", ""],
  ["真柄十郎左衛門", "eboshi", "bellflower", 0x24221f, 0x66513b, "kebiki", 0x7a1a12, 0x24221f, "none", ""],
  ["前波新八", "namban", "kuwa", 0x1c1a1a, 0x66513b, "okegawa", 0x7a1a12, 0x1c1a1a, "none", ""],
  ["長谷川橋介", "suji", "none", 0x1c1a1a, 0x8a6a2a, "okegawa", 0x5a5a5a, 0x1c1a1a, "none", ""],
  ["佐脇藤八", "suji", "none", 0x1c1a1a, 0xb8342a, "okegawa", 0x8a6a2a, 0x1c1a1a, "none", ""],
  ["野々村三十郎", "namban", "kuwa_wide", 0x1c1a1a, 0x66513b, "sugake", 0x7a1a12, 0, "none", ""],
  ["福富平左衛門", "namban", "horn", 0x1c1a1a, 0x66513b, "sugake", 0x4a5a22, 0x1c1a1a, "none", ""],
  // 利治の南蛮兜・十字の立物は未確認。色と陣羽織は復元案、兜は立物のない筋兜にする。
  ["斎藤利治", "suji", "none", 0x1c1a1a, 0xd8d0bc, "sugake", 0x8a6a2a, 0x1c1a1a, "none", ""],
  // 北国出陣の不破光治。所用具足は未確認。黒漆の筋兜と素懸威で補い、固有の立物・家紋は創作しない。
  ["不破光治", "suji", "none", 0x1c1a1a, 0xd8d0bc, "sugake", 0x4a5a22, 0x1c1a1a, "none", ""],
  // 公記巻十の氏家左京亮・原彦二郎。所用具足は未確認なので、黒漆の筋兜・素懸威で補う。
  // 父の氏家卜全の姿を流用せず、立物・陣羽織・個人紋・馬印は足さない。
  // https://ja.wikisource.org/wiki/信長公記
  ["氏家直昌", "suji", "none", 0x1c1a1a, 0x9a2e20, "sugake", 0, 0x1c1a1a, "none", ""],
  ["原彦二郎", "momonari", "none", 0x1c1a1a, 0xd8d0bc, "sugake", 0, 0x1c1a1a, "none", ""],
  ["高橋虎松", "namban", "shida", 0x1c1a1a, 0x66513b, "kebiki", 0x4a5a22, 0x1c1a1a, "none", ""],
  ["菅屋角蔵", "namban", "bellflower", 0x1c1a1a, 0x66513b, "kebiki", 0x7a1a12, 0x1c1a1a, "none", ""],
  // 出所：兵庫県立歴史博物館「甲冑の種類と変遷・当世具足」https://rekihaku.pref.hyogo.lg.jp/digital_museum/bugu-kacchuu/kc_touseigusoku/ 。所用品は未確認、天正十年の筋兜・溜色の胴・白糸威は伝統の色の復元案。本能寺では小袖指定を優先（個人資料に範囲）。
  ["矢代勝介", "suji", "none", 0x5e4a2c, 0xd8d0bc, "kebiki", 0, 0, "none", ""],
  ["松平忠明", "momonari", "kuwa", 0x29251f, 0x2e3a52, "kebiki", 0, 0, "none", ""],
  ["片倉重長", "momonari", "moon", 0x29251f, 0x3c5a8a, "okegawa", 0, 0x29251f, "none", ""],
  // 三木の出撃将。所用具足・立物・個人紋は未確認。共通の筋兜・桶側胴で復元。
  ["別所甚太夫", "suji", "none", 0x29251f, 0xd8d0bc, "okegawa", 0xcfc8b4, 0x29251f, "none", ""],
  ["別所三太夫", "momonari", "none", 0x29251f, 0x6a6a6a, "okegawa", 0, 0x29251f, "none", ""],
  ["山崎長徳", "momonari", "kuwa_wide", 0x29251f, 0x2e3a52, "okegawa", 0, 0x29251f, "none", ""],
  // 加賀本多博物館蔵・政重所用の黒糸威頭形兜・黒糸威両引合胴（西岡甲房の修復記録：https://armor-braid.sakura.ne.jp/prof.html）。慶長十九年の着用は未確認。黒漆・桶側の近似・紫の羽織は復元案。
  ["本多政重", "zunari", "none", 0x1c1a1a, 0x1c1a1a, "okegawa", 0x8a4282, 0, "honda", ""],
  // 宇和島市蔵・土居家伝来の桃山～江戸初期「黒糸威二枚胴具足」（https://www.city.uwajima.ehime.jp/site/sizen-bunka/61gusoku.html）の型。遠雄の所用品は未確認。慶長十九年の黒漆・縹糸威は伝統の色の復元案。
  ["伊木遠雄", "momonari", "none", 0x1c1a1a, 0x467f9c, "sugake", 0, 0, "none", ""],
  ["寺沢広高", "eboshi", "horn", 0x29251f, 0x2e3a52, "sugake", 0, 0x29251f, "none", ""],
  ["平岡頼勝", "suji", "cross", 0x29251f, 0x2a2a2a, "sugake", 0x2e3a42, 0, "none", ""],
  // 所用の立物・旗印・馬印は未確認。具足の色と作りは復元、立物と個人の紋は無印に留める。
  ["青地茂綱", "suji", "none", 0x29251f, 0x6a6a6a, "sugake", 0xcfc8b4, 0x29251f, "none", ""],
  ["武藤五郎右衛門", "suji", "none", 0x29251f, 0xd8d0bc, "kebiki", 0x5a5a5a, 0x29251f, "none", ""],
  ["肥田彦左衛門", "zunari", "none", 0x24221f, 0x3c5a8a, "kebiki", 0xcfc8b4, 0x24221f, "none", ""],
  ["真田昌輝", "zunari", "none", 0x24221f, 0x3c5a8a, "kebiki", 0x3a6a72, 0x24221f, "sanada", ""],
  ["佐久間信栄", "zunari", "none", 0x24221f, 0x8a6a2a, "okegawa", 0x4a3a22, 0, "none", ""],
  ["氏家直通", "zunari", "none", 0x24221f, 0xd8d0bc, "okegawa", 0x4a3a22, 0x24221f, "none", ""],
  ["伊賀伊賀守", "zunari", "none", 0x24221f, 0x6a6a6a, "okegawa", 0x4a3a22, 0x24221f, "none", ""],
  ["本多重次", "zunari", "cross", 0x24221f, 0x66513b, "sugake", 0x5a5a5a, 0x24221f, "none", ""],
  ["毛利秀頼", "zunari", "shida", 0x24221f, 0x2e3a52, "sugake", 0x4a3a22, 0x24221f, "none", ""],
  // 銀白の具足は桃山期（仙台市博物館所蔵）。永禄期の藤吉郎は黒漆の筋兜・胴丸で補う復元案。
  // https://www.city.sendai.jp/museum/shuzohin/shuzohin/shuzohin-05.html
  // 若い頃の秀吉。所用品は伝わらず、頭形の兜に朽葉の威の軽い具足の復元案。後年の馬藺の兜や桐紋は使わない。
  ["木下藤吉郎", "zunari", "none", 0x2a2420, 0x8a6a2a, "kebiki", 0x7a1a12, 0, "none", ""],
  ["豊臣秀吉", "suji", "toyotomi_horns", 0xa2a19a, 0xe4dfcc, "sugake", 0, 0xa62b1d, "toyotomi", "deb38af9"],
  ["明智光春", "namban", "akechi_ears", 0x20201b, 0x5b483c, "hotoke", 0, 0x352822, "akechi", "23582d96"],
  ["蜂須賀小六", "zunari", "cross", 0x2a1c18, 0x7a2a1c, "sugake", 0x7a1a12, 0x2a1c18, "hachisuka", ""],
  // 一鉄と同じ人物。通称によって立物を変えない。
  ["稲葉良通", "zunari", "none", 0x1c1a1a, 0x5a4a2a, "sugake", 0, 0, "none", ""],
  ["竹中半兵衛", "suji", "kuwa_wide", 0x1c1a1a, 0x3a3a3a, "kebiki", 0x7a1a12, 0x1c1a1a, "none", ""],
  ["本多作左", "zunari", "cross", 0x24221f, 0x66513b, "sugake", 0x5a5a5a, 0x24221f, "none", ""],
  // 信長公記巻八の呼称を使う。浅野長政や毛利輝元の装備・家紋を流用しない。
  ["毛利河内", "zunari", "none", 0x24221f, 0x6a2a5a, "sugake", 0x7a1a12, 0x24221f, "none", ""],
  ["浅野左近", "suji", "none", 0x24221f, 0xa88a3a, "okegawa", 0x8a6a2a, 0, "none", ""],
  ["猿荻甚太郎", "zunari", "none", 0x2a2420, 0xb0a890, "sugake", 0x4a3a22, 0, "none", ""],
  // 岩村（天正三年）。京都国立博物館「紺糸威胴丸 兜・大袖付」の黒漆・筋兜・毛引威を手本に、萌黄の威・藤の陣羽織は伝統色の復元案（本人所用・立物・紋は未確認）：https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
  ["大島杢之助", "suji", "none", 0x1c1a1a, 0x6a7a2c, "kebiki", 0x7a6a9a, 0, "none", ""],
  ["土屋昌次", "zunari", "bellflower", 0x3a2622, 0x9a2e20, "kebiki", 0x3a2622, 0, "takeda", ""],
  // 箕作を攻める浅井新八。長政と同一視せず、個人紋・立物・羽織は未確認として補う。
  ["浅井新八", "zunari", "none", 0x24221f, 0x3c5a8a, "kebiki", 0, 0, "none", ""],
  // 10/28 戦・台詞に出て決まりの無かった人。所用品の確かな記録の無い人は、立物を付けない復元案。
  // 金陀美具足（久能山東照宮・重要文化財）：大高城の兵糧入れで若い元康が着たと伝わる金溜塗の具足。
  ["松平元康", "suji", "none", 0xb08a3a, 0x8a6a2a, "okegawa", 0, 0, "tokugawa", ""],
  ["宮部継潤", "zunari", "none", 0x2a2420, 0x3c5a8a, "okegawa", 0x8a6a2a, 0, "none", ""],
  ["朽木元綱", "momonari", "none", 0x1c1a1a, 0x5a2a1c, "okegawa", 0, 0, "none", ""],
  // 佐和山・慶長五年。出所：埼玉県立歴史と民俗の博物館「縹糸威最上胴丸具足」。本人所用は未確認、黒漆・紺威・錆朱の陣羽織は伝統色の復元案（docs/generals_look_1108/赤座直保.md）。
  ["赤座直保", "suji", "none", 0x1c1a1a, 0x232c40, "sugake", 0x7a1a12, 0, "none", ""],
  // 佐和山・慶長五年。出所：埼玉県立歴史と民俗の博物館「縹糸威最上胴丸具足」。本人所用は未確認、黒漆・紺威・老竹色の陣羽織は伝統色の復元案（docs/generals_look_1108/小川祐忠.md）。
  ["小川祐忠", "suji", "none", 0x1c1a1a, 0x232c40, "sugake", 0x969a6c, 0, "none", ""],
  // 佐和山・慶長五年。出所：埼玉県立歴史と民俗の博物館「縹糸威最上胴丸具足」。本人所用は未確認、黒漆・縹威・錆朱の陣羽織は伝統色の復元案（docs/generals_look_1108/長谷川守知.md）。
  ["長谷川守知", "suji", "none", 0x1c1a1a, 0x3c5a8a, "sugake", 0x7a1a12, 0, "none", ""],
  // 佐和山・慶長五年。出所：埼玉県立歴史と民俗の博物館「縹糸威最上胴丸具足」。本人所用は未確認、黒漆・紺威・紫の陣羽織は伝統色の復元案（docs/generals_look_1108/宇多頼忠.md）。
  ["宇多頼忠", "suji", "none", 0x1c1a1a, 0x232c40, "sugake", 0x7a5a86, 0, "none", ""],
  // 佐和山・慶長五年。出所：埼玉県立歴史と民俗の博物館「縹糸威最上胴丸具足」。本人所用は未確認、黒漆・縹威・老竹色の陣羽織は伝統色の復元案（docs/generals_look_1108/石田朝成.md）。
  ["石田朝成", "suji", "none", 0x1c1a1a, 0x3c5a8a, "sugake", 0x969a6c, 0, "none", ""],
  ["斎藤義龍", "momonari", "none", 0x22241e, 0x4a3a5a, "kebiki", 0x2a2a3a, 0x22241e, "saito", ""],
  ["松平忠輝", "suji", "none", 0x1c1a1a, 0xb0a890, "kebiki", 0xcfc8b4, 0x1c1a1a, "tokugawa", ""],
]) {
  KACCHU[name] = { bowl, crest, armor, helm: armor, lace, odo: lace, doStyle, haori, menpo, menpoStyle: "hanbo", mon, ref, hat: "kabuto", hatFix: 1, lac: armor === 0xa52b1c || armor === 0x8e1f16 ? "shu" : "kuro", fuki: "kuro" };
}
// 宗箇の仏胴は既存の平滑な胴を使う。銀の月輪・羽織の立浪文・風折の細部は新造しない（出所と省略：docs/generals_look_1108/上田宗箇.md）。
KACCHU["上田宗箇"].plateDo = "hotoke";
// 武将の名簿（bushou_roster.js）にいて、上の表に無い人：名簿の値か家の色の範囲から一人ずつ組む（復元案。立物は鍬形の類だけ）。
for (const name of Object.keys(ROSTER)) {
  if (KACCHU[name]) continue;
  const { bowl, crest, armor, lace, doStyle, haori, menpo, mon } = rosterKacchu(name);
  KACCHU[name] = { bowl, crest, armor, helm: armor, lace, odo: lace, doStyle, haori, menpo, menpoStyle: "hanbo", mon, ref: "", hat: "kabuto", hatFix: 1, lac: "kuro", fuki: "kuro", roster: 1 };
}
// 姉川の頃の秀吉は木下の名で出る。若い頃の具足（木下藤吉郎）を使う。
if (!KACCHU["木下秀吉"]) KACCHU["木下秀吉"] = KACCHU["木下藤吉郎"];
// 同じ人物の別名に別の兜や威を割り当てない。
KACCHU["氏家卜全"] = KACCHU["氏家直元"];
// 同じ人物の別名に別の兜や威を割り当てない。
KACCHU["蜂須賀小六"] = KACCHU["蜂須賀正勝"];
// 忠勝の数珠、康政の白熊、秀吉の馬毛、信玄の白熊、清正の片肌脱ぎは共通形へ結合する。
KACCHU["佐久間信盛"].flag = "sakuma";
KACCHU["本多忠勝"].juzu = true;
KACCHU["榊原康政"].fur = 0xe4dfcc;
for (const name of ["羽柴秀吉", "豊臣秀吉"]) KACCHU[name].fur = 0x6d5440;
// 名簿の武将で、出典の無い黒い胴の人（10/31 bushou_1_16）：並ぶと九人とも黒く似て見えたので、胴の塗りを当時の漆の幅（黒漆・溜塗・茶漆・錆地・朱溜・金溜）から名で一つ選び、
//   暗すぎる威は家の威の幅から選び直す。大将（lord）と出典のある人はそのまま。鮮やかすぎる色は使わない。
{
  const DO_TINT = [0x1c1a1a, 0x3a1e16, 0x3a1e16, 0x4a3222, 0x4a3222, 0x4a3a2e, 0x5e2418, 0x5e4a2c];
  const luma = (c) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
  const done = new Set();
  for (const name of Object.keys(ROSTER)) {
    const k = KACCHU[name], p = ROSTER[name];
    if (!k || done.has(k) || k.ref || p.lord || name === '毛利長秀' || name === '小山田昌行') continue;
    done.add(k);
    if (luma(k.armor) < 48) {
      const a = DO_TINT[Math.floor(nameHash(name, 31) * DO_TINT.length) % DO_TINT.length];
      Object.assign(k, { armor: a, helm: a, lac: a === 0x5e2418 ? "shu" : a === 0x4a3a2e ? "sabi" : "kuro" });
    }
    if (luma(k.lace) < 44) {
      const H = HOUSE[p.house] || HOUSE.oda, l = H.laces[Math.floor(nameHash(name, 32) * H.laces.length) % H.laces.length];
      if (luma(l) >= 44) Object.assign(k, { lace: l, odo: l });
    }
  }
}
// 有岡の久左衛門は上の一行で決めた黒漆を保ち、名による塗り分けを戻す。浅葱の復元威も共通の黒寄せで消さない。
Object.assign(KACCHU["荒木久左衛門"], { armor: 0x24221f, helm: 0x24221f, lac: "kuro", preserveLace: true });
// 調べの表（reports/ref/generals/armor_research.md、10/27 夜）の詳しい50人を上から入れる（一つ目の十人）。
//   確かさが「推し量り」の人は家と立場からの復元案。立物は伝わらない人には付けない（創作しない）
const ARMOR_RESEARCH_1 = {
  "武田勝頼": { crest: "takeda_bishi", bowl: "momonari", fuki: "kin", lace: 0xa8281c, odo: 0xa8281c, kusazuriColor: 0x8e1f16, suneateColor: 0x8e1f16 },
  "徳川家康": { lace: 0x1c1a1a, odo: 0x1c1a1a, suneateColor: 0x151312 },
  "柴田勝家": { lace: 0x6a4026, odo: 0x6a4026, suneateColor: 0x2c241c },
  "羽柴秀吉": { lace: 0xe4dfcc, odo: 0xe4dfcc, doStyle: "sugake", haidateGold: true },
  "明智光秀": { crest: "none", lace: 0xa2271c, odo: 0xa2271c },   // 11/9 井伊美術館の伝光秀所用・紅糸縅本小札二枚胴具足に色を揃える（docs/generals_look_1108/明智光秀.md）
  "前田利家": { goldKozane: true, lace: 0xe4dfcc, odo: 0xe4dfcc, doStyle: "sugake", suneateColor: 0xc9a24a, suneateGold: true },
  "黒田官兵衛": { lace: 0x1a1a1a, odo: 0x1a1a1a, suneateColor: 0x151312 },
  "山県昌景": { crest: "none", lace: 0xb02a1c, odo: 0xb02a1c, kusazuriColor: 0x8e1f16, suneateColor: 0x8e1f16, suneateCloth: 0x8e1f16 },
  "馬場信春": { crest: "none", lace: 0x3a2a1e, odo: 0x3a2a1e },
  "内藤昌豊": { crest: "kuwa", lace: 0x2e4468, odo: 0x2e4468 }, // 同時代の型による復元。必須表と揃える。
};
for (const [n, v] of Object.entries(ARMOR_RESEARCH_1)) if (KACCHU[n]) Object.assign(KACCHU[n], v);
// 二つ目の十人
const ARMOR_RESEARCH_2 = {
  "本多忠勝": { lace: 0x1c1a1a, odo: 0x1c1a1a, doStyle: "sugake" },
  "榊原康政": { lace: 0x232c40, odo: 0x232c40 },
  "酒井忠次": { crest: "none", lace: 0x3a2a1e, odo: 0x3a2a1e },
  // 鹿児島神宮蔵・貴久寄進の色々威胴丸を手本にした復元案。義弘所用品ではない。
  // 白・紅の段威と肩紫。中央の鉾は既存の剣付き鍬形で近似する（出所は docs/generals_look_1108/島津義弘.md）。
  "島津義弘": { crest: "kuwa_ken", doStyle: "kebiki", lace: 0x703d78, odo: 0x703d78,
    doLaceBands: [[1.05, 0xe6e0d0], [1.13, 0xb02a1c], [1.2, 0xe6e0d0], [1.28, 0xb02a1c], [1.36, 0xe6e0d0], [Infinity, 0x703d78]],
    kusazuriBands: [0xe6e0d0, 0xb02a1c, 0xe6e0d0, 0xb02a1c, 0xe6e0d0] },
  "浅井長政": { crest: "none", lace: 0x232c40, odo: 0x232c40 },
  "朝倉義景": { crest: "none", doStyle: "kebiki", lace: 0x1f2638, odo: 0x1f2638 },
  // 黒漆五枚胴：縦五枚矧ぎの平滑な胴、紺糸素懸威、萌黄の耳糸。出所は docs/generals_look_1108/伊達政宗.md。
  "伊達政宗": { lace: 0x232c40, odo: 0x232c40, sujiPlates: 62, shinodare: false,
    shikoroLace: 0x232c40, shikoroStyle: "sugake", shikoroRows: 4,
    // K657③ 11/25 さ：現存の黒漆五枚胴具足には黒漆の板物の袖（紺糸素懸）が付く。袖を外していたので、紺の素懸の袖へ戻す（政宗だけ）
    sode: true, sodeStyle: "sugake", sodeLaceBands: [[Infinity, 0x232c40]],
    menpoStyle: "full", haori: 0, flag: "date_hinomaru", kusazuriLaceRows: 6,
    kusazuriMimiito: 0x6a7a2c, kusazuriColor: 0x16191b, suneateColor: 0x16191b },
  // 宇治田家伝来・伝三成所用の紅糸素懸威二枚胴具足（長浜城歴史博物館収蔵）。出所と補完は docs/generals_look_1108/石田三成.md。
  "石田三成": { crest: "sun", lace: 0xa8281c, odo: 0xa8281c },
  "藤堂高虎": { bowl: "tokan", crest: "todo_tokan", lace: 0x232c40, odo: 0x232c40 },
  "大谷吉継": { crest: "none", lace: 0x1c1a1a, odo: 0x1c1a1a },
  "今川義元": { lace: 0x9e241b, odo: 0x9e241b },
};
for (const [n, v] of Object.entries(ARMOR_RESEARCH_2)) if (KACCHU[n]) Object.assign(KACCHU[n], v);
// 三つ目から五つ目の十人（詳しい50人の残り）
const ARMOR_RESEARCH_3 = {
  "真田信繁": { kusazuriColor: 0x8e1f16, suneateColor: 0x8e1f16, kusazuriBands: Array(5).fill(0x232c40), fuki: "lac",
    doOpening: "nimai", plateDo: null, flag: "sashi:無地:#9a2a20:#9a2a20", uma: null },
  "木下藤吉郎": { crest: "none", lace: 0x4a3020, odo: 0x4a3020 },
  "豊臣秀吉": { lace: 0xe4dfcc, odo: 0xe4dfcc, doStyle: "sugake", haidateGold: true },
  "北条氏政": { bowl: "zunari", crest: "none", lace: 0x1c1a1a, odo: 0x1c1a1a },
  // K348 11/19：輝元の所用具足は伝わらない。主家の手本＝元就の色々威腹巻（毛利博物館）の三鍬形を筋兜に推した（威は紺のまま・元就と見分ける）
  "毛利輝元": { crest: "kuwa_ken", lace: 0x232c40, odo: 0x232c40 },
  // K586 11/21（クラウドし）：義久の兜は伝わらない。都城に伝わる重要文化財「紺糸威紫白肩裾胴丸〈大袖付〉」（島津義久から拝領の伝え・室町）を
  //   手本に、紺の糸の胴丸の肩と裾だけを紫と白に替える（肩裾取威）。兜は主家島津の三つ鍬形（鍬形の中に剣）を推した。docs/k586_armor_roster.md
  "島津義久": { crest: "shimazu_kuwa_ken", doStyle: "kebiki", lace: 0x1f2a48, odo: 0x1f2a48, armor: 0x1c1a1a, helm: 0x1c1a1a, lac: "kuro",
    domaru: true, backOpening: false, honkozane: true, doKebiki: true, doSugake: false, plateDo: null, doOpening: null, menpo: 0, preserveLace: true,
    doLaceBands: [[1.07, 0x5a2e6a], [1.13, 0xe6e0d0], [1.28, 0x1f2a48], [1.34, 0xe6e0d0], [Infinity, 0x5a2e6a]],
    sodeStyle: "kebiki", sodeLaceBands: [[1.22, 0x5a2e6a], [1.26, 0xe6e0d0], [1.33, 0x1f2a48], [1.365, 0xe6e0d0], [Infinity, 0x5a2e6a]],
    shikoroStyle: "kebiki", shikoroLace: 0x1f2a48,
    kusazuriBands: [0x5a2e6a, 0xe6e0d0, 0x1f2a48, 0x1f2a48, 0x1f2a48] },
  // K586 11/21（cloud-20）：登用の SS。三鍬形の台に長宗我部の酢漿草（named_kacchu.js chosokabe_katabami・復元案）
  "長宗我部元親": { crest: "chosokabe_katabami", lace: 0x4a3020, odo: 0x4a3020 },
  // K657③ 11/25（う）：宗麟は剃髪の入道。所用の兜は伝わらないので、法体に合う頭形（頭巾形）の鉢＋素懸威に推した（早雲・長政の筋兜と鉢の形で見分ける）。出所 docs/generals_look_1108
  "大友宗麟": { bowl: "zunari", doStyle: "sugake", fuki: "kawa" },
  "佐竹義重": { crest: "moon", lace: 0x1c1a1a, odo: 0x1c1a1a },
  "蒲生氏郷": { lace: 0x1c1a1a, odo: 0x1c1a1a },
  "福島正則": { crest: "bull" },
  "真田昌幸": { crest: "none", lace: 0x1c1a1a, odo: 0x1c1a1a },
  "上杉景勝": { crest: "kagekatsu_nichirin", lace: 0x5a2e6a, odo: 0x5a2e6a },
  "直江兼続": { crest: "naoe_ai", lace: 0x5a9aa0, odo: 0x5a9aa0, goldKozane: true },
  // K586 11/21（クラウドし）：登用で一目で分かるよう小早川の左三つ巴の前立（named_kacchu.js kobayakawa_tomoe・復元案）
  "小早川隆景": { crest: "kobayakawa_tomoe", lace: 0x232c40, odo: 0x232c40 },
  // K586 11/21（クラウドし）：登用で一目で分かるよう吉川の丸に三つ引両の前立（named_kacchu.js kikkawa_hiki・復元案）
  "吉川元春": { crest: "kikkawa_hiki", lace: 0x1c1a1a, odo: 0x1c1a1a },
  "立花道雪": { crest: "none", lace: 0x1c1a1a, odo: 0x1c1a1a },
  // K586 11/21（クラウドか）：登用の SS で一目で分かるよう北条鱗の前立（named_kacchu.js hojo_uroko）と、一門伝来の紫糸素懸威（北条氏政.md）に揃えた復元案
  "北条氏康": { bowl: "zunari", crest: "hojo_uroko", lace: 0x4a2a5a, odo: 0x4a2a5a, doStyle: "sugake" },
  // K348 11/19：毛利博物館蔵・重要文化財「色々威腹巻」（伝毛利元就所用・室町末。兜と大袖が完存）。黒漆塗阿古陀形二十八間総覆輪筋兜に
  //   三鍬形（鍬形台の中に三鈷柄の利剣）・胴と草摺と大袖は小札の段ごとに紅・白・紫を替える色々威・背で引き合わせる腹巻。
  //   阿古陀形の鉢は無いので筋兜で、三鍬形は今ある kuwa_ken で。面頬は付けない（室町末の腹巻の出で立ち）。docs/armor_study.md の毛利の節
  "毛利元就": { bowl: "suji", crest: "mori_kuwa_ken", armor: 0x1c1a1a, helm: 0x1c1a1a, lac: "kuro", lace: 0xb02a1c, odo: 0xb02a1c, doStyle: "kebiki",
    domaru: false, backOpening: true, honkozane: true, doKebiki: true, doSugake: false, plateDo: null, doOpening: null,
    doLaceBands: [[1.08, 0x5a2e6a], [1.16, 0xe6e0d0], [1.24, 0xb02a1c], [1.32, 0x5a2e6a], [Infinity, 0xb02a1c]],
    sodeStyle: "kebiki", sodeLaceBands: [[1.24, 0x5a2e6a], [1.29, 0xe6e0d0], [1.34, 0xb02a1c], [Infinity, 0xe6e0d0]],
    shikoroStyle: "kebiki", shikoroLace: 0xb02a1c, kusazuriBands: [0xb02a1c, 0xe6e0d0, 0x5a2e6a, 0xb02a1c, 0xe6e0d0],
    menpo: 0, preserveLace: true },
  // K657③ 11/25（クラウドり）：義光は最上胴（横に板を重ねた堅い胴）の出で立ち＝仏胴に寄せ、鉢は筋兜・前立は三日月（月）。
  //   肥満で駕籠に乗った隆信は胴の張った仏胴＋頭形兜（体に合う丸み）。手本は最上義光歴史館の具足・「肥前の熊」の肖像（推し・現存品は未確認）。
  "最上義光": { bowl: "suji", crest: "moon", lace: 0x2a2a2c, odo: 0x2a2a2c, doStyle: "hotoke" },
  "龍造寺隆信": { bowl: "zunari", crest: "none", lace: 0x3a2a1c, odo: 0x3a2a1c, doStyle: "hotoke" },
  "加藤清正": { bowl: "eboshi" },
  // 関ヶ原で着た黒糸威胴丸具足〈一の谷兜〉（重文・福岡市博物館）。大水牛脇立兜は正則と取り替えた（docs/generals_look_1108/黒田長政.md）
  "黒田長政": { crest: "ichinotani", lace: 0x1c1a1a, odo: 0x1c1a1a, doStyle: "okegawa" },
  "細川忠興": { lace: 0x1c1a1a, odo: 0x1c1a1a },
  "黒田如水": { crest: "none", lace: 0x1c1a1a, odo: 0x1c1a1a },
  "真田幸村": { crest: "sanada_rokumon", kusazuriColor: 0x8e1f16, suneateColor: 0x8e1f16 },
};
for (const [n, v] of Object.entries(ARMOR_RESEARCH_3)) if (KACCHU[n]) Object.assign(KACCHU[n], v);
// 黒漆・黒糸の武将を色を変えずに見分ける（10/28）：伝わる変わり兜の形（藤堂の唐冠形・官兵衛の合子形に近い桃形）と、
//   伝わらない人は鉢の地（黒漆・錆地・地鉄）・吹返の仕上げ（漆・革・金）・面頬の形の差で。形と材質は既存の物を使い回す
const SABI = 0x5a3c28, JIGANE = 0x4a4a48;
const BLACK_SPLIT = {
  "明智光秀": { bowl: "suji", fuki: "kin", menpoStyle: "full", kusazuriBands: [0xa2271c, 0x1c1a1a, 0xa2271c, 0x1c1a1a, 0xa2271c] },
  "黒田官兵衛": { bowl: "momonari", lac: "sabi", helm: SABI, fuki: "kawa" },
  "黒田如水": { bowl: "momonari", lac: "sabi", helm: SABI, fuki: "kawa" },
  "馬場信春": { bowl: "momonari", lac: "natural", helm: JIGANE, fuki: "lac", shikoroRows: 3 },
  "酒井忠次": { bowl: "zunari", fuki: "kawa", menpoStyle: "full", kusazuriBands: Array(5).fill(0x6a4428) },
  "浅井長政": { bowl: "suji", fuki: "kin", sujiPlates: 62, kusazuriBands: Array(5).fill(0x34466e) },
  "藤堂高虎": { bowl: "tokan", fuki: "kuro" },
  // 白い頭巾（関ヶ原の吉継）：白い布で包んだ丸い頭
  "大谷吉継": { bowl: "zunari", lac: "natural", helm: 0xd8d2c4, fuki: "lac", menpoStyle: "full" },
  "吉川元春": { bowl: "zunari", lac: "sabi", helm: SABI, fuki: "kin" },
  "立花道雪": { bowl: "momonari", fuki: "kawa", shikoroRows: 3 },
  "北条氏政": { bowl: "zunari", fuki: "kin" },
  "真田昌幸": { bowl: "suji", lac: "sabi", helm: SABI, fuki: "kawa" },
  "小早川隆景": { fuki: "kin", shikoroRows: 3 },
  "毛利輝元": { lac: "natural", helm: JIGANE, fuki: "lac" },
};
for (const [n, v] of Object.entries(BLACK_SPLIT)) if (KACCHU[n]) Object.assign(KACCHU[n], v);
// 草摺の威：汎用の色々の段（紺・茶・白）だと誰も同じに見えるので、その人の威の色で五段を威す（黒糸の人も黒の糸目が出る）
for (const R of [ARMOR_RESEARCH_1, ARMOR_RESEARCH_2, ARMOR_RESEARCH_3]) for (const n of Object.keys(R)) {
  const k = KACCHU[n]; if (!k || k.kusazuriBands || k.kusazuriColor != null || k.goldKozane) continue;
  k.kusazuriBands = Array(5).fill(k.lace);
}
// 信玄（kaito の手本 reports/ref/generals/takeda_shingen.webp を物差しに。絵は貼らない）：諏訪法性の兜（白熊・金の鍬形と獅子）、
//   朱の威の袖と草摺、金の瓦佩楯、朱の家地に金の篠の脛当。手本は後の世の写しの具足で、伝来品そのものではない（復元案）
Object.assign(KACCHU["武田信玄"], { hat: "kabuto_suwa", crest: "none", lace: 0xb02a1c, odo: 0xb02a1c, kusazuriColor: 0xb02a1c,
  haidateGold: true, suneateColor: 0x9c7a36, suneateGold: true, suneateCloth: 0x9a241a, doNishiki: 0x40584f });
// 具足の作り分け（10/28 gusoku_real）：信玄は朱漆の小札（kozaneColor は胴・袖の小札だけ。兜の色は変えない）。
//   信長は黒漆に銀の覆輪・鋲・鎬の南蛮胴（plateDo・silver）。政宗は黒漆五枚胴（仙台胴）。家康は伝来の南蛮胴具足の一枚胴（鎬・漆の縁）
KACCHU["武田信玄"].kozaneColor = 0xa8361c;
Object.assign(KACCHU["織田信長"], { plateDo: "nanban", silver: true, lac: "gin", fuki: "lac", lace: 0x26282c, odo: 0x26282c });
KACCHU["伊達政宗"].plateDo = "sendai";
// 11/2 bushou_real2：家康の歯朶の前立は伊予札黒糸威胴丸具足（久能山東照宮・重文）の物。その具足は南蛮胴ではなく、
//   黒漆の伊予札を黒糸で威した胴丸に、黒漆の角頭巾形の兜（文化遺産オンライン 210209）。南蛮兜・南蛮胴と混ぜない（頭巾形は頭形の鉢で近づける）
// 国指定文化財等データベースの品質・形状に合わせ、黒糸素懸威と黒漆の頬当にする。
// https://kunishitei.bunka.go.jp/heritage/detail/201/6926 （若年期は kacchu_era.js で従来の姿を保つ）
Object.assign(KACCHU["徳川家康"], { bowl: "zunari", plateDo: null, doStyle: "sugake", armor: 0x161412, helm: 0x161412, lace: 0x1a1816, odo: 0x1a1816,
  menpo: 0x161412, sodeStyle: "sugake", shikoroStyle: "sugake", shikoroRows: 3 });
// 謙信（手本 uesugi_kenshin.png を物差しに）：紺の糸の威に朱と白の段、金の小さな前立（飯綱）、黒漆の脛当。復元案
Object.assign(KACCHU["上杉謙信"], { crest: "kenshin_izuna", lace: 0x1a2238, odo: 0x1a2238, doStyle: "kebiki",
  doLaceBands: [[1.02, 0x1a2238], [1.1, 0xb02a1c], [1.15, 0xe6e0d0], [1.22, 0xb02a1c], [1.32, 0x1a2238], [Infinity, 0xb02a1c]],
  sodeLaceBands: [[1.2, 0x1a2238], [1.27, 0xb02a1c], [1.31, 0xe6e0d0], [1.35, 0xb02a1c], [Infinity, 0x1a2238]],
  kusazuriBands: [0xb02a1c, 0xe6e0d0, 0xb02a1c, 0x1a2238, 0x1a2238],
  suneateColor: 0x111012, suneateCloth: 0x1a2238 });
// 名のある武将の前立は本物の形（kabuto_maedate.js：政宗の弦月・真田の鹿角と六文銭・信玄の諏訪法性・謙信の飯綱・家康の歯朶・
//   秀吉の馬藺・如水の合子・高虎の唐冠・忠勝の鹿角）。上の調べで "none" にした人もここで本物の立物に戻す
for (const [n, k] of Object.entries(MAEDATE)) if (KACCHU[n]) KACCHU[n].crest = k;
// 全44戦の必須人物の表（kacchu_required.js、kaito 11/1）。null の欄は上の表の値を残し、書いた欄だけ一人ずつ重ねる。
// 別名は同じ具足を指す（同じ人に別の兜や威を割り当てない）。
for (const [a, n] of Object.entries(REQUIRED_ALIAS)) if (!KACCHU[n] && KACCHU[a]) KACCHU[n] = KACCHU[a];
for (const [name, bowl, crest, armor, lace, doStyle, haori, mon, flag, extra] of REQUIRED_KACCHU) {
  const k = KACCHU[name] || (KACCHU[name] = { bowl: "suji", crest: "none", armor: 0x1c1a1a, helm: 0x1c1a1a, lace: 0x232c40, odo: 0x232c40, doStyle: "kebiki",
    haori: 0, menpo: 0, menpoStyle: "hanbo", mon: "none", ref: "", hat: "kabuto", hatFix: 1, lac: "kuro", fuki: "kuro" });
  if (bowl != null) k.bowl = bowl;
  if (crest != null) k.crest = crest;
  if (armor != null) { k.armor = k.helm = armor; if (k.lac === "shu" && armor !== 0x8e1f16) k.lac = "kuro"; }
  if (lace != null) {
    // 草摺の段が前の威の一色なら、新しい威で威し直す
    if (Array.isArray(k.kusazuriBands) && k.kusazuriBands.every((c) => c === k.lace)) k.kusazuriBands = Array(5).fill(lace);
    k.lace = k.odo = lace;
  }
  if (doStyle != null) k.doStyle = doStyle;
  if (haori != null) k.haori = haori;
  if (mon != null) k.mon = mon;
  if (flag != null) k.flag = flag;
  if (extra) Object.assign(k, extra);
  k.required = 1;
}
for (const [a, n] of Object.entries(REQUIRED_ALIAS)) KACCHU[a] = KACCHU[n];
// 高遠の二将は上の表の復元色を保ち、共通の黒寄せで威の違いを消さない。形・材質は既存の物を共用する。
for (const name of ['毛利長秀', '小山田昌行']) KACCHU[name].preserveLace = true;
// 明石全登の復元案。配色の散らしより後で黒漆と白糸へ戻し、二枚胴の既存形を使う。
// 旗は各戦の所属指定に従う。本人固有の立物・家紋・馬印は未確認なので補わない。
Object.assign(KACCHU["明石全登"], { bowl: "momonari", crest: "none",
  armor: 0x1c1a1a, helm: 0x1c1a1a, lac: "kuro", fuki: "kuro",
  lace: 0xd8d0bc, odo: 0xd8d0bc, shikoroLace: 0xd8d0bc,
  doStyle: "sugake", doOpening: "nimai", plateDo: null,
  sodeStyle: "sugake", shikoroStyle: "sugake", kusazuriBands: Array(5).fill(0xd8d0bc),
  haori: 0, menpo: 0x1c1a1a, menpoStyle: "hanbo", mon: "none", uma: null });
// 利常所用の六十二間筋兜と本小札二枚胴。三鍬形は既存の剣付鍬形で略し、紋柄威・面頬の細部は復元案。
// 名前による配色の散らしより後で指定し、真田丸の利光も同じ姿を参照する。出所：docs/generals_look_1108/前田利常.md。
// 11/10：紫糸威は紫根染めの赤みの紫（0x5e3a66）。青が赤より 14 以上濃いと味方の青み消し（units.js unBlue）で灰褐に、
//   preserveLace が無いと色そろえ（armor_uniform.js）で黒褐に塗り替わっていた。赤みを足した紫と preserveLace で両方を抜ける。
Object.assign(KACCHU["前田利常"], { sujiPlates: 62, doOpening: "nimai", honkozane: true,
  sodeStyle: "osode", shikoroStyle: "kebiki", flag: "maeda", uma: null,
  lace: 0x5e3a66, odo: 0x5e3a66, preserveLace: true });
// 大阪城天守閣の伝又兵衛所用・日月竜文蒔絵仏胴具足。出所と補完範囲は docs/generals_look_1108/後藤又兵衛.md。
// 配色の散らし・必須表より後で戻す。獅噛と毛植は既存の共有形を使う（脇立は付けない）。
Object.assign(KACCHU["後藤又兵衛"], { bowl: "zunari", crest: "niwa_shikami",
  armor: 0x1c1a1a, helm: 0x1c1a1a, lac: "kuro", fuki: "kuro",
  lace: 0x34302a, odo: 0x34302a, doStyle: "hotoke", plateDo: "hotoke",
  fur: 0x171512, kumage: true, menpo: 0x1c1a1a, menpoStyle: "hanbo",
  haori: 0, mon: "none", flag: "toyotomi", uma: null, fukigaeshiBadge: false });
// 杭瀬川・関ヶ原の左近。名前による配色の散らしの後で、伝来兜の鉄色・紺絲へ戻す。
// 脇立・家紋・個人の馬印は未確認。旗は石田方の所属表示として残す。
// 出所と復元範囲：docs/generals_look_1108/島左近.md
Object.assign(KACCHU["島左近"], { bowl: "suji", sujiPlates: 52, crest: "sankoken",
  armor: 0x1c1a1a, helm: 0x3b322b, lace: 0x232c40, odo: 0x232c40,
  lac: "kuro", helmLac: "sabi", fuki: "kuro", shinodare: false, fukigaeshiBadge: false,
  doStyle: "okegawa", haori: 0, menpo: 0x1c1a1a, menpoStyle: "hanbo", mon: "kashiwa", flag: "ishida" });   // 11/21 K586：家紋「丸に三つ柏」（ja.wikipedia「島清興」の「左近が用いたという丸に三つ柏紋」）を胴の紋に
// 長晟の所用品は未確認。父の伝来具足を参考にした桃形鉢・茶糸威桶側胴の復元案。
// 配色の散らしと必須表の後で揃える。父の水牛脇立は継承を断定せず、面頬・羽織・馬印も補わない。
// 出所と補完範囲：docs/generals_look_1108/浅野長晟.md
Object.assign(KACCHU["浅野長晟"], { bowl: "momonari", crest: "none",
  armor: 0x1c1a1a, helm: 0x1c1a1a, lac: "kuro", fuki: "kuro", lace: 0x6a4026, odo: 0x6a4026,
  doStyle: "okegawa", menpo: 0, haori: 0, mon: "asano", flag: "asano", uma: null, fukigaeshiBadge: false });
// 11/10 浅野長政（長吉）：大阪城天守閣蔵「茶糸威桶側五枚胴具足（伝浅野長政所用）」の桃形鉢・大水牛脇立・茶糸威・桶側胴・違い鷹の羽。
//   前の南蛮鉢・徳川葵は根拠が無いので改める。正則の大水牛とは威（茶と縹）と紋で分かれる。出所：docs/generals_look_1108/浅野長政.md
Object.assign(KACCHU["浅野長政"], { bowl: "momonari", crest: "bull",
  armor: 0x1c1a1a, helm: 0x1c1a1a, lac: "kuro", fuki: "kuro", lace: 0x6a4026, odo: 0x6a4026,
  doStyle: "okegawa", menpo: 0, haori: 0, mon: "asano", flag: "asano", uma: null, fukigaeshiBadge: false });
// 11/9 徳川C：蜂須賀至鎮。本人所用と確定できる具足は未確認。徳島城博物館の「萌葱糸威二枚胴具足 唐冠形兜付」は、
//   至鎮が大坂の陣で同じ形の兜で武功を挙げたのにちなむ蜂須賀家の吉例の形とされる。唐冠形の鉢・萌葱糸威・二枚胴をその型から借りる（色は復元）。
//   紋は家の旗に合わせ卍（至鎮の代の定紋は抱き柏とする説もある）。面頬・陣羽織・馬印は補わない。出所：docs/generals_look_1108/蜂須賀至鎮.md
KACCHU["蜂須賀至鎮"] = { ...KACCHU["蜂須賀正勝"], bowl: "tokan", crest: "none",
  armor: 0x1c1a1a, helm: 0x1c1a1a, lac: "kuro", fuki: "kuro", lace: 0x5a7a34, odo: 0x5a7a34,
  doStyle: "okegawa", doOpening: "nimai", menpo: 0, haori: 0, mon: "hachisuka", flag: "hachisuka", uma: null, fukigaeshiBadge: false };
// 治房の所用品は未確認。東博の同時代具足から筋鉢・二枚胴・黒糸威だけを借りる。
// 康政固有の立物や紋は移さず、豊臣旗は所属表示。出所：docs/generals_look_1108/大野治房.md。
Object.assign(KACCHU["大野治房"], { sujiPlates: 62, doOpening: "nimai", plateDo: null,
  kusazuriCount: 7, kusazuriLaceRows: 5, shinodare: false, fukigaeshiBadge: false,
  flag: "toyotomi", uma: null });
// 三方ヶ原の備の表示名でも同じ具足を使う。
KACCHU["武田信豊（典厩）"] = KACCHU["武田信豊"];
KACCHU["武田信廉（逍遥軒）"] = KACCHU["武田信廉"];
// 清正の片肌脱ぎは採用せず、本妙寺の仏胴による指定を保つ。
KACCHU["加藤清正"].skinDo = 0;
KACCHU["前田利家"].fur = 0x9c9584;
// 11/2 bushou_real2：鉢の色を伝来品・本物の鉄の色へ（docs/bushou_look_1102.md）。
//   秀吉：銀伊予札白糸威胴丸具足（重文・仙台市博物館）の兜は黒い熊毛、一の谷馬藺の兜も黒漆。胴の銀を鉢に移さない
//   勝家：所用品の伝来は確認できない。溜塗の赤い桃形は頭巾に見えたので、当時の桃形兜に多い鉄錆地へ（復元案）
for (const n of ["羽柴秀吉", "豊臣秀吉"]) if (KACCHU[n]) KACCHU[n].helm = 0x16120f;
Object.assign(KACCHU["柴田勝家"], { helm: 0x3b322b, lac: "sabi" });
// 手取川専用。利家の金小札に、伝来具足の白糸素懸威と金箔押熨斗烏帽子形兜を合わせる。
// 石川県立美術館「前田家 武の装い2」：
// https://www.pref.ishikawa.lg.jp/ishibi/events/20170601_1.html
// 手取川当日の着用を示すものではなく、よく知られた姿による復元案。
// 成政の角の立物は裏付けを確認できないため付けない。具足・陣羽織の配色は従来の復元を使う。
// 戦の読み込み時にだけ作り、近景・遠景で同じ部品と材質を使い回す。
export const TEDORIGAWA_KACCHU = {
  // 謙信の伝所用筋兜は飯綱明神像の前立。日輪と瑞雲から伝来品に基づく姿へ。
  // 山形県「色々威腹巻 兜、壺袖付」：
  // https://www.pref.yamagata.jp/cgi-bin/yamagata-takara/?id=1072&m=detail
  // 閲兵にも用いられた伝来品を参考とする復元案で、手取川での着用は未確認。
  // 稽照殿の所蔵品解説では、胴・袖は上から紫・紅・紫、以下は草摺まで藍韋。
  // https://uesugi-keishoden.jp/
  // 山形県は主体の韋を黒韋と記すため、藍は黒に近い色で補う。色の境と染色は復元案。
  '上杉謙信': { ...KACCHU['上杉謙信'], crest: 'kenshin_izuna', doStyle: 'kebiki',
    // 姫鶴一文字の附属拵は、鐔なし・藍韋平巻で、目貫は表裏同じ位置。
    // 米沢市上杉博物館の解説を参考に拵えだけ補う。当日の刀銘・所用は断定しない。
    // https://www.denkoku-no-mori.yonezawa.yamagata.jp/togodb/capt.php?ID=17039
    // 刃の長さ・反り・攻撃の型・間合いは従来どおり。
    swordMount: 'kenshin_aikuchi',
    // 本人の指物も本陣脇と同じ「毘」にそろえる。竹に雀は家紋として保つ。
    // 米沢市上杉博物館の伝来軍旗を参考にした復元で、当日の指物の所用は未確認。
    // https://www.denkoku-no-mori.yonezawa.yamagata.jp/012tatakau.htm
    flag: 'uesugi_bi',
    // 同資料の六十一間総覆輪。汎用の筋模様ではなく、鉢の各間の縁を金で覆う。
    sujiPlates: 61,
    // 同資料の錣は三枚。近景でも汎用の四段へ戻さず、上二枚に吹返しを添える。
    shikoroRows: 3, fukigaeshiRows: 2,
    // 稽照殿の所蔵品解説にある二重錣を補う。外の三枚錣とは別に首沿いの内錣を置く。
    // 内側の段数・寸法・威色は復元案。手取川当日の着用は断定しない。
    doubleShikoro: true,
    // 同資料は腹巻。毛引威の模様だけでなく、背で引き合わせる作りも示す。
    // 引合緒の位置と寸法は復元案。当日の着用は断定しない。
    backOpening: true,
    // 山形県の上記解説は六段下りの壺袖。汎用の平たい袖でなく、裾を内へ絞る。
    // 湾曲の寸法は復元案。六段の色々威と共通の形・材質の共有は保つ。
    // 冠板は壺袖の折冠を参考に上端を外へ折る。細部と当日の着用は復元案。
    sodeShape: 'tsubo',
    // 高さの低い方から指定する。胴・袖とも最上段の紫を落とさず、同じ順に威す。
    // 共通の色分け処理を使い、袖の表と重ねる糸、草摺の色もそろえる。
    lace: 0x1c2029, odo: 0x1c2029,
    doLaceBands: [[1.05, 0x1c2029], [1.17, 0x703d78], [1.30, 0x9a302d], [Infinity, 0x703d78]],
    // 六段の袖板（一・三九から一・一五）の境へ色を合わせる。
    // 上から紫・紅・紫を各一段、下三段を藍韋とする復元案。
    // 紅が二段を占め、紫と藍の境が一段下へずれていた指定を直す。
    // 板表と重ねる糸は同じ表を参照し、形・材質は既存の共有物を使う。
    sodeLaceBands: [[1.27, 0x1c2029], [1.31, 0x703d78], [1.35, 0x9a302d], [Infinity, 0x703d78]] },
  // 勝家の大鍬形を所用とする根拠は未確認。手取川では立物なしの桃形兜で補う。
  // 具足・陣羽織の色は復元案。雁金の旗と大身槍は従来の指定を使う。
  // 福井市立郷土歴史博物館の展示目録も、伝所用の金箔馬印を江戸時代としているため流用しない。
  // https://www.history.museum.city.fukui.fukui.jp/tenji/kaisetsusheets/18.pdf
  // 徒歩では大身槍を頭上で回さず、後ろ足で踏ん張り、腰を返す突きで剛勇を示す。
  // 当日の槍術を示す史料ではなく復元演出。利家と同じ既存の型を使い回す。
  // 馬上の鐙を踏む動きと、攻撃の間合い・威力・間隔は保つ。
  '柴田勝家': { ...KACCHU['柴田勝家'], crest: 'none', spearThrust: true },
  // 二本松市「広報にほんまつ」平成三十年六月号九頁の、伝長秀・長重着用
  // 「金花猫塗唐冠兜」を参考に、汎用の筋兜から冠形の鉢・左右の纓・獅子頭の前立へ。
  // https://www.city.nihonmatsu.lg.jp/data/doc/1527481349_doc_18_0.pdf
  // 手取川当日の着用は未確認。寸法・塗り・細かな表情は復元案。
  // 胴・陣羽織・筋違の旗・素槍は従来の指定を使い、豪傑の型や馬印は足さない。
  // 胴の素懸威に袖・錣もそろえる。身分の既定値で、この二部位だけ毛引威に戻さない。
  // 上記資料は兜の参考であり、威し方は当日の所用を断定しない復元案。
  // 近景・遠景とも既存の素懸威の形と材質を共有する。
  // 草摺も既存の五段の板に威糸を五段合わせる。汎用の四段分では板の継ぎ目からずれる。
  // 板の段数は伝来兜の資料からの断定ではなく、従来の具足の復元形を保つ。
  '丹羽長秀': { ...KACCHU['丹羽長秀'], bowl: 'tokan', crest: 'niwa_shikami',
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  // 岐阜関ケ原古戦場記念館の利家所用兜の複製展示を形の参考にする。
  // https://sekigahara.pref.gifu.lg.jp/news/p4363/
  // 文化遺産データベースの兜高は錣を含め六十八・五センチ。鉢だけをその高さにしない。
  // https://online.bunka.go.jp/db/heritages/detail/184472
  // 同具足の由緒は天正十二年。手取川での着用を断定せず、よく知られた姿の復元とする。
  '前田利家': { ...KACCHU['前田利家'], bowl: 'noshi_eboshi',
    // 上記の金小札具足に合わせ、胴・袖・草摺の札を金箔の材質にする。
    // 黄土色の漆の反射へ戻さず、白糸は布のまま保つ。当日の着用は未確認。
    kozaneFinish: 'gold',
    // 天正三年には府中三人衆。若年の赤母衣衆の装いを、この戦にも自動で引き継がない。
    // 越前市「企画展 府中三人衆と越前」：
    // https://www.city.echizen.lg.jp/office/010/0501/futyu3.html
    // 当日の母衣の所用は未確認なので付けない復元案。共通の母衣指定は指物を隠すため、
    // ここで外し、既存の梅鉢の指物を見せる。旗の筆形・当日の所用も断定しない。
    horo: 0, flag: 'maeda',
    // 胴丸は右脇で引き合わせる。色だけの筒にせず、脇の合わせと引合緒を示す。
    // 兵庫県立歴史博物館「胴丸」。緒の位置と寸法は復元案。
    // https://rekihaku.pref.hyogo.lg.jp/digital_museum/bugu-kacchuu/kc_doumaru/
    rightOpening: true,
    // 草摺の五段の板に、白糸の模様も五段を合わせる。汎用の四段分へ戻さない。
    // 板の形は既存の復元を保ち、近景・遠景とも同じ威糸の間隔にする。
    kusazuriLaceRows: 5,
    // 長い朱柄の槍は頭上で回さず、腰と後ろ足を使う突きで剛勇を示す。
    // 当日の槍術を示す史料はなく復元演出。間合い・威力・攻撃間隔は変えない。
    spearThrust: true,
    // 鯰尾兜の共通指定から毛飾りを引き継がない。上記の熨斗烏帽子形兜を参考とし、
    // この兜で所用を確認できない毛飾りは足さず、金箔押の鉢の輪郭を見せる。
    fur: 0,
    // 胴・袖に加え、錣も白糸素懸威として補う。身分による汎用の毛引威へ戻さない。
    // 上記の伝来具足を参考とする復元案で、当日の錣の威し方は断定しない。
    lace: 0xe4dfcc, odo: 0xe4dfcc, doStyle: 'sugake', sodeStyle: 'sugake', shikoroStyle: 'sugake' },
  // 成政も天正三年から府中三人衆。若年の黒母衣衆の姿を自動で引き継がない。
  // 越前市「越前市の歴史年表」：
  // https://www.city.echizen.lg.jp/office/090/030/echizenshinorekisi.html
  // 当日の母衣の所用は未確認なので外す復元案。母衣で隠れていた棕櫚の指物を見せる。
  // 指物の当日の所用・筆形も断定せず、既存の紋と形を使う。得物と動きは従来どおり。
  // 胴の素懸威に袖・錣もそろえる。名将の身分による既定の毛引威へ戻さない。
  // 所用具足の伝来を確認できないため、当日の着用を断定しない復元案。
  // 近景・遠景とも既存の素懸威の形と材質を共有し、得物・動き・強さは保つ。
  // 草摺は従来の五段の板へ威糸の五段を合わせる。当日の所用具足を新たに断定しない。
  // 灰色の陣羽織も所用の裏付けがないため、この戦では外して素懸威の具足を見せる。
  // 着用しなかったと断定するものではなく、利治・稲葉と同じ方針の復元案。
  // 棕櫚の指物・素槍・動きは保ち、既存の具足の形と材質を使う。
  '佐々成政': { ...KACCHU['佐々成政'], crest: 'none', horo: 0, haori: 0, flag: 'shuro',
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  // 利治も所用の陣羽織は未確認。殿の稲葉と同じく、この戦では具足を表に出す復元案。
  // 汎用の紫灰色の陣羽織を固有の装いとして引き継がず、黒漆の筋兜・素懸威と素槍を保つ。
  // 個人の旗印・馬印も補わない。隊の織田旗と兵数、攻撃の型・威力は従来どおり。
  // 胴に合わせ、袖・錣も素懸威で補う。身分の既定値による毛引威を混ぜない。
  // 当日の所用を示す指定ではなく、既存の形と材質を使う復元案。
  // 草摺も既存の五段の板へ威糸を五段合わせ、素懸威の既定の四段によるずれを除く。
  // 12/12 クラウド 手取川の持ち主（天王寺の関所 指物無し・ikusa_rules 九・K483）：個人の旗印は補わず、隊と同じ家の指物（織田）を背に差す。
  '斎藤利治': { ...KACCHU['斎藤利治'], haori: 0, flag: 'oda', pole: true,
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  // 稲葉の清水神社伝来具足は伊予小札の素懸威・最上胴丸。汎用の毛引威から替える。
  // 岐阜県「素懸威鎧兜（稲葉一鉄着領）附鎧櫃」：
  // https://www.pref.gifu.lg.jp/page/6052.html
  // 胴丸の右脇の引き合わせも既存の共有部品で補う。細部の形・配色と当日の着用は復元案。
  // 袖と錣も素懸威で補う。胴だけの指定では、侍大将の汎用の毛引威が両部位に残る。
  // 上記の素懸威具足を参考に威し方をそろえる復元案。錣の威し方は同解説に明記されていない。
  // 近景・遠景とも既存の素懸威の形と材質を共有し、当日の所用は断定しない。
  // 兜の立物・陣羽織は未確認のまま足さず、得物・動き・兵数・威力は保つ。
  // 草摺の素懸威も既存の五段の板へ五段合わせ、汎用の四段分による継ぎ目のずれを除く。
  // 同資料に草摺の段数の明記はなく、形・寸法と当日の着用は従来どおり復元案。
  '稲葉良通': { ...KACCHU['稲葉良通'], crest: 'none', haori: 0,
    doStyle: 'sugake', sodeStyle: 'sugake', shikoroStyle: 'sugake', rightOpening: true, kusazuriLaceRows: 5 },
  // 安藤は室町末の黒漆・紺糸威胴丸の型による復元案。本人の立物・個人紋は未確認。
  '安藤守就': { ...KACCHU['安藤守就'], crest: 'none', mon: 'none' },
  // 伊賀伊賀守は安藤守就の別名。別人の角付き兜を割り当てず、同じ復元を使う。
  '伊賀伊賀守': { ...KACCHU['安藤守就'], crest: 'none', mon: 'none' },
  // 三将の胴は素懸威で補っているが、袖・錣は身分の既定値で毛引威になっていた。
  // この戦の復元案として袖・錣も素懸威にそろえる。当日の所用具足は未確認。
  // 既存の形・材質を共有し、固有の立物・旗印・馬印や豪傑の型は補わない。
  // 草摺は五段の板へ威糸も五段合わせる。四段の絵を引き伸ばして継ぎ目からずらさない。
  // 段数は既存の復元形に合わせる指定であり、当日の所用を示すものではない。
  '不破光治': { ...KACCHU['不破光治'], sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  '氏家直昌': { ...KACCHU['氏家直昌'], sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  '原彦二郎': { ...KACCHU['原彦二郎'], sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  // 長近は伝着用の緋羅紗陣羽織（日枝神社蔵）を参考に、汎用の青灰色から緋色へ。
  // 高山市の展示資料による伝来品で、手取川当日の着用や正確な染色は確定しない。
  // 鶴毛陣羽織は秀吉拝領の伝承なので、この戦の姿には混ぜない。
  // https://www.city.takayama.lg.jp/_res/projects/default_project/_page_/001/001/021/sumitake.pdf
  // https://www.city.takayama.lg.jp/_res/projects/default_project/_page_/001/008/306/akitirasi.pdf
  // 金森家は裏梅鉢。隊の既定値で織田の木瓜を本人の指物にしない。
  // 高山市の公式観光資料は家紋・白旗の馬印を紹介するが、手取川当日の所用は未確認。
  // https://www.hidatakayama.or.jp/special/detail_345.html
  // 裏梅鉢を緋の陣羽織に補う。紋の位置・白い染めは復元案で、当日の所用は断定しない。
  // 既存の紋の絵の空き枠と共通の陣羽織の形・材質を使い回す。
  // この戦では指物・受筒を付けず、陣羽織と素槍で姿を示す。隊の旗と戦う人数は保つ。
  // 岐阜県博物館報第一号「美濃・飛騨の甲冑」二十七頁の伝長近所用具足を参考にする。
  // https://www.gifu-kenpaku.jp/wp-content/uploads/2022/09/岐阜県博物館_館報第1号_昭和52年度（1978）.pdf
  // 越中頭形兜、紫糸素懸威の胴、紺糸素懸威の錣。筋兜・青い胴の威から替える。
  // 袖は欠失し、同書は陣羽織着用のためと推定する。袖を足さない復元案とする。
  // 同資料の金箔塗七間五段の草摺を補う。胴・兜は金にせず、威糸も紫の布のまま保つ。
  // 同資料の裾板の熊毛植毛も補う。手取川当日の着用は未確認。
  // 毛の長さ・黒褐色と胴の形は復元案。毛の絵と草摺の共有部品へ結合し、更新処理は足さない。
  // 錣の紺と胴の紫を分け、近景・遠景とも共有の形と材質へ組み込む。
  '金森長近': { ...KACCHU['金森長近'], bowl: 'zunari', doStyle: 'sugake',
    kusazuriColor: 0xc9a24a, kusazuriFinish: 'gold', kusazuriLaceRows: 5, kusazuriFur: 0x211b17,
    lace: 0x604269, odo: 0x604269, shikoroLace: 0x28334f, shikoroStyle: 'sugake', sode: false, haori: 0xa62b1d,
    haoriMon: 'kanamori', haoriMonCol: 0xe6dfcf, flag: 'oda', pole: true },   // 12/12 手取川の持ち主：家の指物（織田）を戻す（関所 指物無し）
};
// 稲葉一鉄と良通は同一人。伝来の素懸威具足を別名でも共用し、桔梗の立物へ戻さない。
// 参考資料は上記の岐阜県の解説。当日の着用は断定しない。
TEDORIGAWA_KACCHU['稲葉一鉄'] = TEDORIGAWA_KACCHU['稲葉良通'];
// 森部（永禄四年）専用の復元。南蛮兜・金鯰尾の後年の姿を流用しない。
// 利家所用の金小札具足は安土桃山時代：東京国立博物館の展示解説。
// https://www.tnm.jp/modules/r_free_page/index.php?id=2740&lang=ja
// この戦の具足・立物・陣羽織の実物は確認できないため、黒漆の筋兜と毛引威で補う。
export const MORIBE_KACCHU = {};
for (const name of ["織田信長", "前田利家", "日比野下野守", "長井甲斐守", "足立六兵衛"]) {
  const base = KACCHU[name];
  MORIBE_KACCHU[name] = { ...base, bowl: "suji", crest: "none", doStyle: "kebiki", haori: 0,
    armor: 0x22241e, helm: 0x22241e, lac: "kuro", fur: 0, ref: "" };
}
// 勘当中の私的な参戦。赤母衣衆の役目の姿を固定しない（装いは復元）。
MORIBE_KACCHU["前田利家"].horo = 0;
// 12/25 K1433：kaito 12/04「旗を持っていない兵は無しに」（ikusa_rules 九）で、勘当中の又左衛門にも指物を残す（母衣は着けないまま・?try=1 の裏、?k1433flag=0 で前）
// 12/27 K483：既定で指物あり（全員に家の指物）。?k483=0 で前（その時だけ上の k1433flag の陰が効く）
if (/[?&]k483=0(&|$)/.test(globalThis.location?.search || '') && (globalThis.__k71off ? globalThis.__k71off('k1433flag') : true)) {
  MORIBE_KACCHU["前田利家"].flag = null;
  MORIBE_KACCHU["前田利家"].pole = false;
}
// 斎藤方の三人の個人紋は未確認。隊の斎藤の旗は保ち、具足に主家の紋を刻まない。
MORIBE_KACCHU["足立六兵衛"].mon = "none";
// 桶狭間の所用具足は確定していないため、永禄期の和式具足による復元案。
// 南蛮胴の伝来だけでは信長の当日着用を裏付けられない。後年の姿と分ける。
// 参考：https://emuseum.nich.go.jp/detail?content_base_id=100509&content_part_id=001
export const OKEHAZAMA_KACCHU = {
  "織田信長": { ...KACCHU["織田信長"], bowl: "suji", crest: "kuwa", doStyle: "kebiki", haori: 0 },
  // 山田は今川の旗本。個人の立物・家紋は不明なので立物を外し、所属の紋で補う。
  "山田新右衛門": { ...KACCHU["山田新右衛門"], bowl: "suji", crest: "none", mon: "imagawa", haori: 0 },
  // 永禄三年の前田又左衛門は二十三歳、笄斬りで出仕を止められた身（公記：許しなく加わり首を取る）。
  // 鯰尾の兜・金小札・金の臑当・赤母衣は後年の加賀の大名の姿なので着せない。黒漆の筋兜と毛引威の復元。
  "前田利家": { ...KACCHU["前田利家"], bowl: "suji", crest: "none", armor: 0x1c1a1a, helm: 0x1c1a1a, lace: 0x3a3a46, odo: 0x3a3a46,
    doStyle: "kebiki", goldKozane: false, suneateGold: false, suneateColor: 0x24221f, haori: 0, horo: 0, mon: "none" },
  // 毛利新介の立物は伝わらない。歯朶の前立は家康の伝来品の形なので外す。
  // 烏帽子形の変わり兜が広まるのは天正の頃から。永禄三年の馬廻・遠江の国衆は筋兜にする（11/6）。
  "毛利新介": { ...KACCHU["毛利新介"], bowl: "suji", crest: "none" },
  // 服部小平太の三日月の前立も伝わらない（公記は膝を斬られた事だけ）。立物なしに。
  "服部小平太": { ...KACCHU["服部小平太"], crest: "none" },
  "井伊直盛": { ...KACCHU["井伊直盛"], bowl: "suji" },
};
// 熱田神宮の解説では真柄十郎左衛門直隆。同じ人の具足を通称でも使う。
// https://atsutajingu.or.jp/houmotukan_kusanagi/kusanagi/
// 甲冑の細部は復元案。通称だけに別の烏帽子兜・桔梗紋を割り当てない。
KACCHU["真柄十郎左衛門"] = KACCHU["真柄直隆"];
// 同じ人の別の呼び名（原田直政は天正三年からの塙直政、藤吉郎は木下藤吉郎）。
KACCHU["原田直政"] = KACCHU["塙直政"];
KACCHU["藤吉郎"] = KACCHU["木下藤吉郎"];
// 走る足軽の強右衛門と、名のない役目名は武将の甲冑へ替えない。
for (const name of ["鳥居強右衛門", "今川方の侍大将", "浅井の殿の侍大将", "朝倉の侍大将"]) delete KACCHU[name];

// 小谷の夜攻め専用。所用具足の確証はないため、当時の筋兜・黒漆の具足で復元する。
// 後年の秀吉の具足写真や桐紋を、天正元年の姿の根拠にはしない。
// 長浜城歴史博物館の小谷籠城期の頭形兜：https://nagahama-rekihaku.jp/digital-museum/15
export const ODANI_KACCHU = {
  '羽柴秀吉': { ...KACCHU['羽柴秀吉'], crest: 'none', armor: 0x2a2420, helm: 0x2a2420,
    lace: 0x7a5a2a, odo: 0x7a5a2a, haori: 0x6a4a1c, menpo: 0, mon: 'none', fur: 0, ref: '' },
};
// 元亀二年の比叡山専用。勝家の当日の具足・立物・陣羽織は未確認。
// 桃形鉢と大鍬形を本人固有の姿として固定せず、筋兜・立物なしの復元とする。
// 色と威は既存の物を共用し、鬼柴田の豪傑の型は既存の強い突きで示す。
export const HIEIZAN_KACCHU = {
  // 京都国立博物館の伝信長所用・紺糸威胴丸を参考にする。当日の着用は未確認。
  // https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
  // 四十間筋兜の鍬形に、黒漆地・金の織田木瓜の前立を添える。陣羽織は補わない。
  // 胴丸の右脇の引き合わせも復元。締め紐の位置と結び方は描画上の補い。
  // 伝来品に付属する大袖（長さ三十六・四センチ）と十二間の草摺も補う。幅や吊るす位置は復元。
  // 同館が小形とする錣も補う。段数は既存のまま、広がりと垂れの寸法は復元。
  // 草摺長二十八・八センチも同館の解説に合わせる。吊るす高さと裾の広がりは復元。
  // 鉢高十・八センチ。頭へ合わせる縮小後も、同館の実測高になるよう指定する。
  // 顎下で留める兜の緒も補う。色・結び方・通し位置は当日の装束を確定しない復元。
  // 兜の緒の役目：https://www.touken-world.jp/tips/11037/
  // 本小札の重なりも胴の形に補う。札の枚数・厚みは実測ではなく復元。
  '織田信長': { ...KACCHU['織田信長'], sujiPlates: 40, bowlHeight: 0.108, shinodare: false, crest: 'oda_kuwa', shikoroStyle: 'compact', helmetCord: true, doOpening: 'right', honkozane: true, sodeStyle: 'osode', kusazuriCount: 12, kusazuriLength: 0.288, haori: 0, ref: '' },
  // 共通の侍大将に付く金の三本篠垂も、本人の装飾として確認できないため補わない。
  // 三将の緒も信長と同じ共有形で補う。色・結び方は本人所用の再現ではなく復元。
  // 密集した山道では頭上で槍を回さず、後ろ足で踏ん張って腰を返す既存の型を使う。
  // 本人の槍術を断定しない演出。豪傑の指定・馬上の動き・攻撃の強さは保つ。
  // 桶側胴に付く袖・錣は素懸威で補い、侍大将の既定の毛引威へ戻さない。
  // 本人所用の具足は未確認。既存の板・威糸を使い、配色と剛勇の動きは保つ。
  // 錣は近景の四段を遠景でも保つ。段数は既存の復元形で、本人所用の断定ではない。
  '柴田勝家': { ...KACCHU['柴田勝家'], bowl: 'suji', crest: 'none', shinodare: false, helmetCord: true, haori: 0, ref: '', flag: 'kari', spearThrust: true,
    sodeStyle: 'sugake', sodeCrownFit: true, shikoroStyle: 'sugake', shikoroRows: 4, kusazuriLaceRows: 5, kusazuriStepped: true },
  // 信盛の当日の装束は未確認。筋兜・立物なしの既存具足で補い、陣羽織は足さない。
  // 丸の内に三引両は家紋による復元で、比叡山での旗色や使用を断定しない。
  // 信盛も立物だけでなく、根拠未確認の金の三本篠垂を補わない。
  // 胴の素懸威に袖・錣もそろえ、草摺は五段の板と威糸の段を合わせる。
  // 当日の所用具足は未確認。配色と形は既存の共有部品による復元案。
  // 信盛も近景の四段の錣を遠景で保ち、最下段が消えて首元が開くのを防ぐ。
  '佐久間信盛': { ...KACCHU['佐久間信盛'], shinodare: false, helmetCord: true, haori: 0, ref: '',
    sodeStyle: 'sugake', sodeCrownFit: true, shikoroStyle: 'sugake', shikoroRows: 4, kusazuriLaceRows: 5, kusazuriStepped: true },
  // 井伊美術館の伝光秀所用・紅糸縅本小札二枚胴具足を参考にした復元案。
  // https://www.ii-museum.jp/blank-27
  // 黒漆・紅糸の毛引威と六十二間筋兜の三鈷剣前立。当日の着用・陣羽織は未確認。
  // 桔梗は既存の家紋と指物に保ち、後代の具足櫃の紋から立物を作らない。
  // 二枚胴の前後の分割と左脇の蝶番も補う。構造の参考：兵庫県立歴史博物館。
  // https://rekihaku.pref.hyogo.lg.jp/digital_museum/bugu-kacchuu/kc_touseigusoku/
  // 黒漆の筋鉢と三鈷剣を保ち、同館の解説で確認できない金の三本篠垂は補わない。
  // 胴・草摺以外は切付小札という同館の解説に合わせ、袖と錣は一枚の板に札頭の刻みを付ける。
  '明智光秀': { ...KACCHU['明智光秀'], sujiPlates: 62, shinodare: false, helmetCord: true, crest: 'sankoken', doStyle: 'kebiki', doOpening: 'nimai', honkozane: true, sodeStyle: 'kiritsuke', shikoroStyle: 'kiritsuke',
    lace: 0x9a2e20, odo: 0x9a2e20, haori: 0, menpo: 0, ref: '' },
};
// 四将の吹返しに共通処理の丸い金具を補わない。本人所用の紋金具としては未確認。
// 金具が無かったとの断定ではなく、根拠のない固有装飾を足さない復元案。
for (const armor of Object.values(HIEIZAN_KACCHU)) armor.fukigaeshiBadge = false;
// 既存の八幡座の下に天辺の穴を補う。一般的な筋兜の構造による復元で、本人所用の穴径は未確認。
// https://www.kazo-dmuseum.jp/04visit/02castle/05-05-01.htm
// 勝家・信盛の筋兜にも同じ構造を補う。八幡座の下を鉢で塞がず、近遠で保つ。
for (const name of ['織田信長', '明智光秀', '柴田勝家', '佐久間信盛']) HIEIZAN_KACCHU[name].tehenHole = true;
// 肩上と胸板を高紐と留め具でつなぐ。寸法・通し方は本人所用の実測ではなく復元。
// 名古屋刀剣博物館の構造解説：https://www.meihaku.jp/armor-basic/yoroitoha/
for (const name of ['織田信長', '明智光秀']) HIEIZAN_KACCHU[name].takahimo = true;
// 勝家・信盛も肩上から胸板への結着を補う。本人所用の形ではなく一般的な構造の復元。
// 小学館『デジタル大辞泉』「高紐」：https://kotobank.jp/word/高紐-559420
// 信長・光秀と同じ共有形を使い、遠くで肩と胸の緒が途切れないようにする。
for (const name of ['柴田勝家', '佐久間信盛']) HIEIZAN_KACCHU[name].takahimo = true;
// 長島の木下小一郎（秀長）専用。日輪前立・烏帽子形の所用は未確認。
// 筋兜と黒漆の素懸威、威の色は共通部品による復元。
// 後年の豊臣の桐紋を遡らせず、木瓜は織田方の所属だけを示す。
export const NAGASHIMA_KACCHU = {
  // 信長は伝所用の紺糸威胴丸を参考にする。長島当日の着用を断定するものではない。
  // 京都国立博物館：https://www.kyohaku.go.jp/jp/collection/meihin/kin/item07/
  // 共通設定の鍬形と木瓜前立の組み合わせを遡らせず、立物なしの筋兜で復元する。
  // 黒漆・紺の毛引威を保ち、木瓜は所属の紋、永楽通宝は本陣の旗で示す。
  // 胴丸は右脇で引き合わせる。伝来品を参考にした毛引威の胴へ、既存の開きと引合緒を指定する。
  // 兵庫県立歴史博物館：https://rekihaku.pref.hyogo.lg.jp/digital_museum/bugu-kacchuu/kc_doumaru/
  // 開きと緒の寸法は復元。共有する胴の形へ結合し、毎コマの処理は増やさない。
  '織田信長': { ...KACCHU['織田信長'], crest: 'none', haori: 0, menpo: 0, horo: 0,
    rightOpening: true, ref: '' },
  // 一江口の信忠と、包囲に加わる信広・信次にも長島専用の復元を指定する。
  // 参戦・一門の討死：信長公記巻七、東京大学史料編纂所「大日本史料第十編之二十四」。
  // https://www.hi.u-tokyo.ac.jp/publication/syoho/38/pub_shiryo-10-24/
  // 三人の当日の陣羽織・面頬・母衣は未詳。共通名簿の赤い陣羽織と面頬を引き継がず、
  // 筋兜・無立物・黒漆具足と威の復元色を保つ。木瓜は織田方の所属だけを示す。
  // 既存の指揮像と腰の刀を使い、固有の名刀・馬印・豪傑の型は補わない。
  '織田信忠': { ...KACCHU['織田信忠'], haori: 0, menpo: 0, horo: 0, ref: '' },
  '織田信広': { ...KACCHU['織田信広'], haori: 0, menpo: 0, horo: 0, ref: '' },
  '織田信次': { ...KACCHU['織田信次'], haori: 0, menpo: 0, horo: 0, ref: '' },
  // 勝家の当日の具足・陣羽織・面頬は未詳。既存の黒漆具足と威の復元色を保ち、
  // 共通設定の茶の陣羽織・面頬を固有の姿として引き継がない。雁の旗と金幣馬印は保つ。
  // 「鬼柴田」の武勇は既存の腰の溜めと踏み込みで表し、槍を頭上で回す技は使わない。
  // 福井県立歴史博物館：https://www.pref.fukui.lg.jp/muse/Cul-Hist/kikaku/kako/2023/20230729_onishibata.html
  '柴田勝家': { ...KACCHU['柴田勝家'], haori: 0, menpo: 0, horo: 0, spearThrust: true, ref: '' },
  // 坂手の郷を押さえる佐久間父子は同じ方針で復元。父だけに共通設定の陣羽織を残さない。
  // 当日の所用は未詳。筋兜・素懸威と三引両の所属紋を保ち、個人の馬印は補わない。
  // 胴の素懸威に袖・錣もそろえ、草摺は既存の五段の板と威糸の段を合わせる。
  // 当日の所用を断定せず、既存の形・材質を共有する復元案。
  '佐久間信盛': { ...KACCHU['佐久間信盛'], haori: 0, menpo: 0, horo: 0, ref: '',
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  // 押付郷の丹羽五郎左衛門。当日の所用具足は未詳。
  // 筋兜・無立物と違い筋の所属紋を保ち、共通設定の陣羽織・面頬は引き継がない。
  // 袖・錣が身分の既定値の毛引威へ戻らないよう、胴と同じ素懸威で復元する。
  // 草摺の五段は既存の板に威糸を合わせる指定で、当日の段数を示すものではない。
  '丹羽長秀': { ...KACCHU['丹羽長秀'], haori: 0, menpo: 0, horo: 0, ref: '',
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  // 稲葉伊予守の清水神社伝来具足を参考に、毛引威から素懸威・右脇引き合わせへ替える。
  // 岐阜県：https://www.pref.gifu.lg.jp/page/6052.html
  // 長島当日の着用は未詳。袖・錣・草摺の五段の威と配色は既存部品による復元。
  // 無立物と所属旗を保ち、甲冑の個人紋・陣羽織・面頬・母衣は補わない。
  '稲葉一鉄': { ...KACCHU['稲葉一鉄'], doStyle: 'sugake', rightOpening: true,
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5,
    haori: 0, menpo: 0, horo: 0, ref: '' },
  // 船上四将の当日の陣羽織は未確認。色付きの陣羽織を固有の姿として固定しない。
  // 九鬼の参戦： https://www.bunka.pref.mie.lg.jp/rekishi/kenshi/asp/arekore/detail8.html
  // 林佐渡守・島田所助の囲船：信長公記巻七「河内長島」。
  // 兜・黒漆具足と威は既存部品による復元。旗は所属を示し、個人の馬印は補わない。
  '九鬼嘉隆': { ...KACCHU['九鬼嘉隆'], haori: 0, mon: 'kuki', ref: '' },
  // 滝川も船上の指揮像。長島当日の陣羽織は未詳のため、他の船将と同じ復元方針にする。
  // 三つ団子の馬印と旗は戦の定義で示し、具足に個人の立物を補わない。
  '滝川一益': { ...KACCHU['滝川一益'], haori: 0, ref: '' },
  '林秀貞': { ...KACCHU['林秀貞'], haori: 0, ref: '' },
  '島田所之助': { ...KACCHU['島田所之助'], haori: 0, ref: '' },
  // 公記巻七「河内長島」の捶水。北畠茶筅に従い大船で参陣。諱・読み・所用具足は断定しない。
  // https://kininaruart.com/artist/shincho/n7.html
  // 筋兜・黒漆具足は共通部品による復元。固有の立物・陣羽織・個人紋・母衣は補わない。
  '捶水': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の鳥屋野尾。北畠茶筅に従い大船で参陣。諱と当日の所用具足は断定しない。
  // https://kininaruart.com/artist/shincho/n7.html （河内長島、十五日の船勢）
  // 筋兜・黒漆具足は共通部品による復元。立物・陣羽織・個人紋・母衣は補わない。
  '鳥屋野尾': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七で北畠茶筅に従い大船で参陣する田丸。諱・所用具足は断定しない。
  // https://kininaruart.com/artist/shincho/n7.html
  // 筋兜・黒漆具足は共通部品で復元。立物・陣羽織・個人紋・母衣は補わない。
  '田丸': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七「河内長島」で北畠茶筅に従い大船で参陣する大東・小作・坂奈井。
  // https://kininaruart.com/artist/shincho/n7.html
  // 所用具足は未詳。共通の筋兜・黒漆具足で復元し、固有の立物・陣羽織・個人紋・母衣は補わない。
  '大東': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  '小作': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  '坂奈井': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の安宅船で参陣した水野監物。諱と当日の所用具足は断定しない。
  // https://ja.wikisource.org/wiki/信長公記 （巻七・河内長島）
  // 筋兜・黒漆具足は共通部品による復元。立物・陣羽織・個人紋・母衣は補わない。
  '水野監物': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の安宅船で参陣した伊藤三丞。諱と当日の所用具足は未詳。
  // https://kininaruart.com/artist/shincho/n7.html
  // 筋兜・黒漆具足を共用する復元。立物・陣羽織・個人紋・母衣は補わない。
  '伊藤三丞': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の一江口御伴衆。所用具足は未詳で、既存の筋兜・黒漆具足による復元。
  // https://ja.wikisource.org/wiki/信長公記
  // 諱や固有の立物・陣羽織・個人紋・母衣は補わず、所属は傍らの織田の旗で示す。
  '津田半左衛門': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  '津田又十郎': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  '津田市介': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の一江口御伴衆、のち篠橋攻め衆。所用具足・立物・陣羽織は未詳。
  // https://ja.wikisource.org/wiki/信長公記 （巻七・河内長島）
  // 筋兜・黒漆具足は共通部品による復元。個人紋・母衣・固有の立物は補わない。
  '津田孫十郎': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の一江口御伴衆・市橋伝左衛門、塚本小大膳。諱と所用具足は未詳。
  // https://kininaruart.com/artist/shincho/n7.html
  // 筋兜・黒漆具足は既存部品による復元。立物・陣羽織・個人紋・母衣は補わない。
  '市橋伝左衛門': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  '塚本小大膳': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の一江口御伴衆・佐藤六左衛門。諱と所用具足は断定しない。
  // https://ja.wikisource.org/wiki/信長公記
  // 筋兜・黒漆具足は共通部品による復元。立物・陣羽織・個人紋・母衣は補わない。
  '佐藤六左衛門': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七「河内長島」の一江口御伴衆・関小十郎衛門。史料の通称で示す。
  // https://kininaruart.com/artist/shincho/n7.html
  // 所用具足は未詳。共通の筋兜・黒漆具足による復元で、固有の飾り・個人紋は補わない。
  '関小十郎衛門': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七「河内長島」の一江口御伴衆・坂井越中守。諱は断定しない。
  // https://kininaruart.com/artist/shincho/n7.html
  // 所用具足は未詳。筋兜・黒漆具足は共通部品による復元で、顔も肖像とはしない。
  // 坂井政尚とは分け、固有の立物・陣羽織・個人紋・母衣・馬印は補わない。
  '坂井越中守': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 一江口の梶原平次。顔も共通部品による復元で、肖像や年齢の考証とはしない。
  // 所属は傍らの織田の旗で示し、個人の母衣・馬印は補わない。
  '梶原平次': { ...KACCHU['梶原平次'], menpo: 0, horo: 0, ref: '' },
  // 公記巻七「河内長島」の一江口御伴衆・長谷川與次。史料の通称で示す。
  // https://kininaruart.com/artist/shincho/n7.html
  // 所用具足は未詳。筋兜・黒漆具足と威の色は共通部品による復元。
  // 立物・陣羽織・面頬・個人紋・母衣は補わず、所属は傍らの織田の旗で示す。
  '長谷川與次': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七「河内長島」の一江口御伴衆。諱や個人の装備は断定しない。
  // https://kininaruart.com/artist/shincho/n7.html
  // 筋兜・黒漆具足・威の色は共通部品による復元。所属は傍らの織田の旗で示す。
  // 固有の立物・陣羽織・面頬・個人紋・母衣は補わない。
  '山田三左衛門': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  '和田新介': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の一江口御伴衆・中島豊後守。諱と所用具足は断定しない。
  // https://kininaruart.com/artist/shincho/n7.html
  // 筋兜・黒漆具足は共通部品による復元。所属は傍らの旗だけで示す。
  // 固有の立物・陣羽織・面頬・個人紋・母衣は補わない。
  '中島豊後守': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の篠橋攻め衆・津田大隅守と横井雅楽助。津田は早尾口の先陣にも見える。
  // https://kininaruart.com/artist/shincho/n7.html
  // 諱と所用具足は断定しない。筋兜・黒漆具足の共通部品で復元し、所属は傍らの旗で示す。
  // 固有の立物・陣羽織・面頬・個人紋・母衣・馬印は補わない。
  '津田大隅守': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  '横井雅楽助': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七「河内長島」の西・賀鳥口の稲葉右京助。諱は補わず記録の通称で示す。
  // https://kininaruart.com/artist/shincho/n7.html
  // 所用具足・立物・陣羽織は未詳。既存の筋兜・黒漆具足の形と材質で復元する。
  // 一鉄の個人装備を流用せず、立物・陣羽織・個人紋・母衣は付けない。
  '稲葉右京助': { ...KACCHU['浅井新八'], mon: 'none', ref: '' },
  // 公記巻七の大鳥居攻め衆「稲葉伊予守、同喜六」。諱・所用具足は断定しない。
  // https://ja.wikisource.org/wiki/信長公記
  // 筋兜・黒漆具足を共用する復元。固有の立物・陣羽織・個人紋・母衣は補わない。
  '稲葉喜六': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の早尾口先陣・押付郷の市橋九郎左衛門。諱は断定しない。
  // https://kininaruart.com/artist/shincho/n7.html
  // 所用具足・立物・陣羽織は未詳。既存の筋兜・黒漆具足を共用する復元。
  // 個人紋・馬印を作らず、織田方の所属は傍らの旗だけで示す。
  '市橋九郎左衛門': { ...KACCHU['浅井新八'], mon: 'none', ref: '' },
  // 公記巻七「河内長島」の早尾口先陣・丸毛兵庫、同三郎兵衛。
  // https://ja.wikisource.org/wiki/信長公記
  // 所用具足・立物・陣羽織は未詳。浅井新八の筋兜・黒漆具足の形と材質で復元。
  // 個人紋を付けず、織田方の所属は傍らの旗だけで示す。
  '丸毛兵庫': { ...KACCHU['浅井新八'], mon: 'none', ref: '' },
  '丸毛三郎兵衛': { ...KACCHU['浅井新八'], mon: 'none', ref: '' },
  // 公記巻七「河内長島」の早尾口先陣・中条将監、飯尾隠岐守。諱は断定しない。
  // https://ja.wikisource.org/wiki/信長公記
  // 所用具足・立物・陣羽織は未詳。既存の筋兜・黒漆具足を共用する復元。
  // 固有の立物・陣羽織・個人紋は補わず、所属は傍らの織田の旗で示す。
  '中条将監': { ...KACCHU['浅井新八'], crest: 'none', haori: 0, mon: 'none', ref: '' },
  '飯尾隠岐守': { ...KACCHU['浅井新八'], crest: 'none', haori: 0, mon: 'none', ref: '' },
  // 公記巻七の一江口御伴衆・簗田左衛門太郎。諱は断定せず、記録の通称で示す。
  // https://kininaruart.com/artist/shincho/n7.html
  // 所用具足は未詳。筋兜・黒漆具足の共通部品で復元し、立物・陣羽織・個人紋・母衣は補わない。
  '簗田左衛門太郎': { ...KACCHU['浅井新八'], crest: 'none', haori: 0,
    menpo: 0, mon: 'none', horo: 0, ref: '' },
  // 公記巻七の一江口御伴衆・斎藤新五（利治）。当日の所用具足・立物は未詳。
  // https://kininaruart.com/artist/shincho/n7.html
  // 南蛮兜・十字前立を固有の姿にせず、既存の筋兜・黒漆具足で復元。
  // 威の色は復元案。陣羽織・個人紋・馬印は補わない。
  '斎藤利治': { ...KACCHU['斎藤利治'], bowl: 'suji', crest: 'none',
    haori: 0, menpo: 0, horo: 0, mon: 'none', ref: '' },
  // 公記巻七の北畠茶筅（信雄）は船で参陣し、神戸三七らと南大島口を担当。
  // https://kininaruart.com/artist/shincho/n7.html
  // 当日の所用具足・立物・陣羽織は未詳。日輪前立を遡らせず、筋兜・黒漆具足で復元。
  // 威の色は復元案。木瓜は織田方の所属のみを示し、固有の馬印は補わない。
  '織田信雄': { ...KACCHU['織田信雄'], crest: 'none', haori: 0, menpo: 0, horo: 0, ref: '' },
  // 公記巻七の一江口御伴衆・加路戸島口攻め衆の上野守（信包）。当日の所用具足は未詳。
  // 共通名簿の茶の陣羽織を固定せず、黒漆の筋兜・無立物と素懸威の復元を保つ。
  // 袖・錣も胴の素懸威にそろえ、草摺の既存の五段の板に威糸を合わせる。
  // 素懸威の仕立ての参考：https://www.pref.gifu.lg.jp/page/6052.html
  // 信包本人の着用の根拠ではない。木瓜は所属のみを示し、形と材質は既存品を共用する。
  '織田信包': { ...KACCHU['織田信包'], haori: 0, menpo: 0, horo: 0, ref: '',
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  // 公記巻七の南大島口攻め衆・神部三七（信孝）。所用具足・立物・陣羽織は未詳。
  // https://kininaruart.com/artist/shincho/n7.html
  // 信包の筋兜・黒漆具足を共用する復元。木瓜は織田方の所属のみを示す。
  // 胴・袖・錣を素懸威にそろえ、草摺は既存の五段の板に威糸を合わせる復元。
  // 素懸威の仕立ての参考：https://www.pref.gifu.lg.jp/page/6052.html
  // 本人の着用を示す資料ではなく、形と材質は既存部品を共用する。
  '織田信孝': { ...KACCHU['織田信孝'], haori: 0, menpo: 0, horo: 0, ref: '',
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  // 公記巻七の早尾口先陣・押付郷の不破彦三。諱は断定せず通称で示す。
  // 所用具足・立物・陣羽織は未詳。不破光治の筋兜・黒漆具足の形と材質で復元する。
  // 木瓜は織田方の所属のみを示し、本人固有の紋・馬印とはしない。
  '不破彦三': { ...KACCHU['不破光治'], ref: '' },
  // 公記巻七の坂手の郷の押さえ・佐久間父子。子の信栄の所用具足・立物は未詳。
  // https://ja.wikisource.org/wiki/信長公記
  // 父の筋兜・黒漆具足の共通形で復元し、固有の立物・陣羽織・馬印は補わない。
  // 父と同じ素懸威を袖・錣にも指定し、草摺の五段と威糸の段を合わせる復元。
  // 身分の既定値で袖・錣だけ毛引威になるのを防ぐ。当日の所用の断定ではない。
  '佐久間信栄': { ...KACCHU['佐久間信盛'], haori: 0, menpo: 0, horo: 0, ref: '',
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  // 公記巻七の一江口御伴衆・森勝蔵（長可）。当日の所用具足・立物は未詳。
  // https://ja.wikisource.org/wiki/信長公記
  // 日輪前立を固有の姿とせず、頭形兜と黒漆具足で復元。陣羽織・個人の馬印は補わない。
  // 木瓜は織田方の所属のみを示す。後年の武勇や名槍をこの日の装いの根拠にしない。
  '森長可': { ...KACCHU['森長可'], crest: 'none', haori: 0, mon: 'oda', horo: 0, ref: '' },
  // 公記巻七の篠橋攻め衆・水野下野守。当日の所用具足・立物は未詳。
  // 筋兜・立物なし・黒漆の素懸威で復元。木瓜は織田方の所属だけを示す。
  // 袖・錣も胴と同じ素懸威にし、草摺の五段の板に威糸を合わせる復元。
  // 当日の段数は断定せず、既存の形・材質を共用する。
  '水野信元': { ...KACCHU['水野信元'], crest: 'none', horo: 0, ref: '',
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  // 公記巻七の早尾口先陣・佐々蔵介、一江口御伴衆・池田勝三郎。
  // https://kininaruart.com/artist/shincho/n7.html （河内長島）
  // 頭形兜・立物なし・黒漆具足と威の色は共通部品による復元。
  // 当日の陣羽織・面頬は未確認。所属紋は保ち、共通設定の装いを固定しない。
  // 成政の黒母衣衆の経歴と、長島当日の母衣の着用は分ける。
  // 富山市郷土博物館：https://www.city.toyama.toyama.jp/etc/muse/kikakuhaku/list/h25/2503/2503.html
  // 胴・袖・錣を素懸威にそろえ、草摺の五段の板へ威糸も五段合わせる。
  // 所用具足は未詳のまま、共通の形・材質で復元し、得物と動きは保つ。
  '佐々成政': { ...KACCHU['佐々成政'], haori: 0, menpo: 0, horo: 0, ref: '',
    sodeStyle: 'sugake', shikoroStyle: 'sugake', kusazuriLaceRows: 5 },
  '池田恒興': { ...KACCHU['池田恒興'], haori: 0, menpo: 0, horo: 0, ref: '' },
  // 公記巻七の早尾口先陣・河尻與兵衛。長島当日の具足・陣羽織・面頬・母衣は未詳。
  // 筋兜・立物なし・黒漆具足と威の色は復元。共通名簿の陣羽織・面頬・母衣は引き継がない。
  '河尻秀隆': { ...KACCHU['河尻秀隆'], bowl: 'suji', crest: 'none', haori: 0, menpo: 0, horo: 0, ref: '' },
  // 木下小一郎の陣羽織・面頬・母衣も当日の裏付けは未確認。黒漆の具足を見せる復元とする。
  '羽柴秀長': { ...KACCHU['羽柴秀長'], bowl: 'suji', crest: 'none',
    armor: 0x1c1a1a, helm: 0x1c1a1a, haori: 0, menpo: 0, horo: 0, mon: 'oda', ref: '' },
  // 利家所用の金小札具足は安土桃山時代の品。天正二年の着用を裏付ける物ではない。
  // https://www.tnm.jp/modules/r_free_page/index.php?id=2740&lang=ja
  // 長島当日の具足・立物・陣羽織は未詳。筋兜・黒漆・毛引威で復元する。
  // 金鯰尾・毛・赤母衣を当日の姿として固定せず、梅鉢は所属の紋として使う。
  '前田利家': { ...KACCHU['前田利家'], bowl: 'suji', crest: 'none',
    armor: 0x22241e, helm: 0x22241e, lace: 0x554732, odo: 0x554732,
    lac: 'kuro', haori: 0, menpo: 0, fur: 0, horo: 0, ref: '' },
};
// 月や十字の立物を史実として付けない。威・羽織の色は見分けるための復元案。
for (const name of ['浅井長政', '浅井久政', '赤尾清綱']) {
  ODANI_KACCHU[name] = { ...KACCHU[name], crest: 'none', ref: '' };
}

// 大滝寺専用の復元。当日の所用具足・陣羽織・面頬の細部は未確認。
// 筋兜・黒漆の具足を共用し、面頬を省いた姿で補う。非着用を史実と断定する指定ではない。
// 時代祭の一益像に見られる銀水牛脇立・黒糸威・赤地の陣羽織を復元の参考にする。
// 陣羽織は外丸のない立四窠紋で補い、隊旗の丸に竪木瓜と分ける。展示品の細部まで再現したとはしない。
// この戦だけの復元案とし、ほかの戦の姿は共通表に残す。形と材質は既存の陣羽織を使い回す。
// 展示の紹介：https://muraka1950.seesaa.net/article/202010article_17.html
// 時代祭の復元装束は天正三年の所用品を示す史料ではない。威の二つの色指定を揃え、近景と遠景で共用する。
export const ECHIZEN_IKKO_KACCHU = {
  // 刀を抜いている間は長い鞘を空にする。脇差は腰に残す。刀銘・拵えは特定せず既存の形を共用。
  '滝川一益': { ...KACCHU['滝川一益'], crest: 'takigawa_buffalo', lace: 0x24242a, odo: 0x24242a, haori: 0x8a241c, haoriMon: 'takigawa_haori', menpo: 0, shinTies: true, emptySaya: true, sayaCord: true, sayaSori: .07, sayaOval: .65, tsukaOval: .75, uwaobi: 0x43382c, ref: '' },
};
// 黒漆の筋兜・板札の素懸威の手本：埼玉県立歴史と民俗の博物館「縹糸威最上胴丸具足」（室町時代、伝足利政氏所用）。不破の所用品ではない。
// https://saitama-rekimin.spec.ed.jp/収蔵資料/ベストコレクション/縹糸威最上胴丸具足
// 天正三年の所用具足・立物・紋は未確認。縹の威・萌黄の陣羽織は伝統の色の復元案。立物・個人紋は付けず、五枚胴の細部は既存の素懸威で略す。
// [名、鉢、立物、胴の色、威、胴の作り、陣羽織、面頬、家紋、写真の番号]。他の戦の不破と作成済みの三将は変えない。
for (const [name, bowl, crest, armor, lace, doStyle, haori, menpo, mon, ref] of [
  ["不破光治", "suji", "none", 0x1c1a1a, 0x4a7a86, "sugake", 0xa6ae52, 0x1c1a1a, "none", ""],
]) {
  ECHIZEN_IKKO_KACCHU[name] = { ...KACCHU[name], bowl, crest, armor, helm: armor, lace, odo: lace,
    doStyle, haori, menpo, mon, ref, lac: 'kuro', fur: 0, horo: 0,
    sodeStyle: 'sugake', shikoroStyle: 'sugake', shikoroLace: lace };
}

// 野田・福島（元亀元年）の利家。後年の金鯰尾具足をそのまま着せない復元案。
// 東京国立博物館の利家所用具足は安土桃山時代： https://www.tnm.jp/modules/r_free_page/index.php?id=2740&lang=ja
export const NODAFUKUSHIMA_KACCHU = {
  "前田利家": { ...KACCHU["前田利家"], bowl: "suji", crest: "none", doStyle: "kebiki",
    armor: 0x22241e, helm: 0x22241e, haori: 0, menpo: 0, fur: 0, lac: "kuro", ref: "" },
};

// 稲生（弘治二年）の専用復元。利家の金鯰尾・金具足を若年期へ遡らせない。
// 東京国立博物館の利家所用具足は安土桃山時代：
// https://www.tnm.jp/uploads/r_press/FAX_336.pdf
// 当日の具足・立物・陣羽織は未確認。共通の筋兜・毛引威を使い、豪傑の得物と動きは保つ。
export const INOU_KACCHU = {};
// 敵味方で朱と藍に塗り分けない（kaito 10/28）。黒漆・溜塗の胴に、人ごとの茶の威。
const INOU_LACE = [0x5a4630, 0x6e4a2c, 0x4a3a2a, 0x7a5a3a, 0x5c3a26, 0x66503a, 0x503826, 0x74502e, 0x5a4a36];
for (const [i, name] of ["織田信長", "柴田勝家", "森可成", "前田利家",
  "佐久間大学", "佐々孫介", "黒田半平", "林美作守", "宮井勘兵衛"].entries()) {
  const base = KACCHU[name], tame = i % 3 === 1;
  INOU_KACCHU[name] = { ...base, bowl: "suji", crest: "none", doStyle: "kebiki",
    armor: tame ? 0x2e2620 : 0x22241e, helm: tame ? 0x2e2620 : 0x22241e,
    lace: INOU_LACE[i], odo: INOU_LACE[i],
    haori: 0, menpo: 0, fur: 0, horo: 0, lac: "kuro", ref: "" };
}
// 11/2 armor_bushou：今川義元の「胸白の具足」（『信長記』ほかの軍記が伝える桶狭間の姿。docs/bushou_look_1102.md）。
//   胴の胸から上の段だけ白糸、下は紅の威のまま。草摺は紅。八竜の五枚兜の立物は形が伝わらないので付けない
Object.assign(KACCHU["今川義元"], { doLaceBands: [[1.1, 0x9e241b], [Infinity, 0xe6e0d0]], kusazuriBands: Array(5).fill(0x9e241b), shikoroRows: 5, preserveShu: true });
// 11/9 Wikipedia「今川義元」の『信長公記』引き：「胸白の鎧に金にて八龍を打ちたる五枚兜を被り、赤地の錦の陣羽織」。錣を五段に（恒興の五段錣の形を使い回す）。
//   紅の威と赤地の陣羽織は史料のある本人の朱なので、甲冑の色そろえ（armor_uniform.js）で黒へ寄せない（preserveShu）。
// 11/19 K365 クラウド38：長久手の秀次を寄って撮ると、伝来の朱漆の胴が黒く写った（色そろえが本人の朱まで黒へ寄せていた）。
//   出所のある本人の朱漆・紅糸だけ保つ。秀次＝サントリー美術館・朱漆塗矢筈札紺糸素懸威具足、光秀＝井伊美術館・紅糸縅本小札二枚胴具足、
//   三成＝長浜城歴史博物館・紅糸素懸威二枚胴具足（docs/generals_look_1108/ の各紙）。家の兵へは広げない（kaito 11/3 AV1）
for (const n of ["羽柴秀次", "明智光秀", "石田三成"]) if (KACCHU[n]) KACCHU[n].preserveShu = true;
//   紅以外の威も、伝来品のある本人は保つ（前田利常と同じ preserveLace）：利家＝前田育徳会・金小札白糸素懸威胴丸具足、
//   兼続＝上杉神社・金小札薄浅葱糸威二枚胴具足、景勝＝上杉神社・紫糸威五枚胴具足（docs/generals_look_1108/ の各紙）
for (const n of ["前田利家", "直江兼続", "上杉景勝"]) if (KACCHU[n]) KACCHU[n].preserveLace = true;
//   同じく本人の伝来品の威：秀秋＝遊就館・紫糸威、忠吉＝徳川美術館・銀箔置白糸威、秀忠＝久能山東照宮・茶糸威、勝成＝賢忠寺・革包茶糸威、
//   浅野長政＝大阪城天守閣・茶糸威桶側五枚胴、信之＝真田宝物館・萌黄糸威、至鎮＝徳島城博物館・萌葱糸威（docs/generals_look_1108/ の各紙）
for (const n of ["小早川秀秋", "松平忠吉", "徳川秀忠", "水野勝成", "浅野長政", "真田信之", "蜂須賀至鎮"]) if (KACCHU[n]) KACCHU[n].preserveLace = true;
//   H3 11/24 Sanae：島津義弘は、オンラインの登用・編成の3D（具足の表の紫の威をそのまま描く）と合戦の中で同じ威にする。前は合戦の中だけ黒へ寄せられ別人に見えた
//   （家久・政宗の紺は、どちらの画面も描く時に紺を黒褐へ寄せる＝同じ見た目なので触らない。出所は docs/generals_look_1108/島津義弘.md・docs/house_gear_1124.md）
if (KACCHU["島津義弘"]) KACCHU["島津義弘"].preserveLace = true;
// 天王寺・岡山の戦い（1615）の家康：歯朶具足（伊予札黒糸威胴丸具足・久能山東照宮）。黒漆の伊予札を黒糸で威した胴丸、
//   黒漆の大黒頭巾形の兜（頭形の鉢を低く丸めて近づける）に歯朶の前立、黒漆の面頬。陣羽織は着けない（docs/kacchu_k15_tokugawa.md）
export const K15_KACCHU = {
  "徳川家康": { ...KACCHU["徳川家康"], bowl: "zunari", crest: "ieyasu_shida", armor: 0x141210, helm: 0x141210, lace: 0x161412, odo: 0x161412,
    doStyle: "sugake", plateDo: null, menpo: 0x141210, haori: 0, kusazuriColor: 0x141210, suneateColor: 0x141210 },
};
// 天正十八年の利家。前田育徳会の金小札白糸素懸威胴丸具足による復元案。
// 当日の着用は未確認。織田編・賤ヶ岳の指定には混ぜない（docs/generals_look_1108/前田利家.md）。
export const TOYO_MAEDA_KACCHU = {
  '前田利家': { ...KACCHU['前田利家'], bowl: 'noshi_eboshi', crest: 'none',
    hat: 'kabuto', lac: 'kin', fuki: 'kin', helm: 0xaa914f,
    kozaneFinish: 'gold', goldKozane: true, rightOpening: true,
    lace: 0xe4dfcc, odo: 0xe4dfcc, doStyle: 'sugake', sodeStyle: 'sugake', shikoroStyle: 'sugake',
    kusazuriLaceRows: 5, haori: 0, menpo: 0, fur: 0, horo: 0, flag: 'maeda', uma: null },
};

// 根白坂の宮部継潤のみ。宇和島市の桃山期・二枚胴具足を型の手本とする復元案。
// 本人所用ではない。織田編の共通表は保つ。出所・未詳の箇所は docs/generals_look_1108/宮部継潤.md。
export const NEJIROZAKA_MIYABE_KACCHU = {
  '宮部継潤': { ...KACCHU['宮部継潤'], bowl: 'momonari', crest: 'none',
    hat: 'kabuto', armor: 0x1c1a1a, helm: 0x1c1a1a, lac: 'kuro', fuki: 'lac',
    doStyle: 'sugake', doOpening: 'nimai', plateDo: null,
    lace: 0xd8d0bc, odo: 0xd8d0bc, sodeStyle: 'sugake', shikoroStyle: 'sugake', shikoroLace: 0xd8d0bc,
    kusazuriColor: 0x1c1a1a, kusazuriBands: Array(5).fill(0xd8d0bc),
    haori: 0, menpo: 0, mon: 'none', flag: 'toyotomi', uma: null, fur: 0, horo: 0,
    shinodare: false, fukigaeshiBadge: false },
};

// 岩石城・小田原の氏郷だけ。南部家伝来の黒漆燕尾形兜を手本に、胴は桃山期の型で補う。
// 織田編の共通表は保つ。出所・復元箇所は docs/generals_look_1108/蒲生氏郷.md。
export const TOYO_GAMO_KACCHU = {
  '蒲生氏郷': { ...KACCHU['蒲生氏郷'], bowl: 'zunari', crest: 'tsubame',
    hat: 'kabuto', hatFix: 1, armor: 0x1c1a1a, helm: 0x1c1a1a, lac: 'kuro', fuki: 'lac',
    doStyle: 'okegawa', doOpening: 'nimai', plateDo: null,
    lace: 0x1c1a1a, odo: 0x1c1a1a, sodeStyle: 'sugake', shikoroLace: 0x1c1a1a,
    kusazuriCount: 7, kusazuriLaceRows: 5, kusazuriColor: 0x1c1a1a,
    kusazuriBands: Array(5).fill(0x1c1a1a),
    haori: 0, noHaori: true, menpo: 0x242222, menpoStyle: 'hanbo', fur: 0, horo: 0,
    // 左三つ巴の既存描画を共用する。九鬼家への所属を意味しない。
    mon: 'kuki', flag: 'sashi:kuki:#ece6d6:#201f1c', uma: null,
    shinodare: false, fukigaeshiBadge: false, ref: '' },
};

// 一宮城の正勝。徳島城博物館が正勝所用として紹介する朱漆塗萌葱素懸威胴丸を手本にする。
// 兜・面頬・旗の当日使用は未確認。織田編の共通表は保つ（docs/generals_look_1108/蜂須賀正勝.md）。
export const TOYO_HACHISUKA_KACCHU = {
  '蜂須賀正勝': { ...KACCHU['蜂須賀正勝'], bowl: 'suji', crest: 'none',
    hat: 'kabuto', hatFix: 1, armor: 0xa52b1c, helm: 0x1c1a1a, lac: 'kuro', fuki: 'kuro',
    domaru: true, doOpening: 'right', plateDo: null, doStyle: 'sugake', doSugake: true,
    lace: 0x4e6335, odo: 0x4e6335, sodeStyle: 'sugake', shikoroStyle: 'sugake', shikoroLace: 0x4e6335,
    kusazuriColor: 0xa52b1c, kusazuriBands: Array(5).fill(0x4e6335),
    haori: 0, noHaori: true, menpo: 0, fur: 0, horo: 0, uma: null,
    mon: 'manji', flag: 'manji', shinodare: false, fukigaeshiBadge: false },
};

// 12/16 kaito「青色の甲冑よくない」：出所の無い青・水色の縅をやめる。威（lace・odo・錣・草摺の段・臑当の布）が
//   青から水色（色相165〜260度・彩度0.2超）の人は、本人か同じ家の現存品にその青が本当にある時だけ残す（下の表）。
//   ほかは、手本が黒糸威ならその黒、無ければ現存の具足に本当にある色（黒・緋・萌黄・白・紫・茶）から名で一つ選ぶ。
//   残す人と出所：織田家＝建勲神社伝来「紺糸威胴丸」（京博・伝信長所用）／島左近＝久能山東照宮「紺絲威」伝所用／
//   島津家＝国立歴史民俗博物館の島津豊久所用「紺糸威腹巻」／上杉家＝上杉神社「色々威腹巻」（謙信）・「金小札浅葱糸威二枚胴具足」（兼続）／
//   六角家＝長浜城歴史博物館「黒漆塗紺糸威胴丸」／宇喜多家＝伝花房正成所用「紺糸威二枚胴」／仙石秀久＝上田市立博物館「仙石秀久着用具足」紺糸威／
//   伊達政宗＝仙台市博物館「黒漆五枚胴具足」／細川忠興＝kaito の手本の写真（紺の家地）／井伊家＝彦根城博物館「朱漆塗紺糸威桶側二枚胴具足」。
//   福島正則は kaito の手本の写真（12/16）どおり黒漆に萌黄の威。一覧は docs/status/k705/blue_lace_1216.md。
const BLUE_OK = new Set(['島左近', '島津家久', '島津豊久', '島津義弘', '上杉謙信', '上杉景勝', '直江兼続', '直江景綱', '六角義治', '六角承禎', '六角義賢',
  '宇喜多秀家', '仙石秀久', '伊達政宗', '細川忠興', '井伊直政']);
const BLUE_TO = { '福島正則': 0x6e7f2a, '毛利勝永': 0xd8d0bc, '榊原康政': 0x2a2622, '松平家忠': 0x2a2622, '内藤家長': 0x2a2622, '中川清秀': 0x2a2622, '真田信繁': 0x9a2e20, '真田左衛門佐信繁': 0x9a2e20,
  '高山右近': 0x2a2622, '高山重友': 0x2a2622, '藤堂高虎': 0x2a2622, '浅井長政': 0x2a2622 };   // b3_hito の絵（黒糸）と合わせる
const REAL_COL = [0x2a2622, 0x9a2e20, 0x6e7f2a, 0xd8d0bc, 0x5a3a6a, 0x8b503b];
const isBlue = (c) => {
  if (typeof c !== 'number' || c < 256) return false;
  const r = (c >> 16 & 255) / 255, g = (c >> 8 & 255) / 255, b = (c & 255) / 255, mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (!d || d / mx <= 0.2) return false;
  const h = ((mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360;
  return h >= 165 && h <= 260;
};
export const BLUE_FIXED = [];
for (const T of [KACCHU, TEDORIGAWA_KACCHU, MORIBE_KACCHU, OKEHAZAMA_KACCHU, ODANI_KACCHU, HIEIZAN_KACCHU, NAGASHIMA_KACCHU, ECHIZEN_IKKO_KACCHU,
  NODAFUKUSHIMA_KACCHU, INOU_KACCHU, K15_KACCHU, TOYO_MAEDA_KACCHU, NEJIROZAKA_MIYABE_KACCHU, TOYO_GAMO_KACCHU, TOYO_HACHISUKA_KACCHU]) {
  for (const [nm, k] of Object.entries(T)) {
    if (!k || /^(織田|島津|上杉|六角|井伊)/.test(nm) || BLUE_OK.has(nm)) continue;
    const to = BLUE_TO[nm] ?? REAL_COL[Math.floor(nameHash(nm, 41) * REAL_COL.length) % REAL_COL.length];
    let hit = 0;
    for (const f of ['lace', 'odo', 'shikoroLace', 'suneateCloth', 'kusazuriColor', 'sodeColor']) if (isBlue(k[f])) { k[f] = to; hit = 1; }
    if (Array.isArray(k.kusazuriBands) && k.kusazuriBands.some(isBlue)) { k.kusazuriBands = k.kusazuriBands.map((c) => isBlue(c) ? to : c); hit = 1; }
    if (hit && T === KACCHU) BLUE_FIXED.push(nm);
  }
}
// 福島正則：kaito の手本の写真（12/16）は陣羽織を着ない黒漆の具足。K739 の「威の色の陣羽織」（青は萌黄の羽織）を着せない。
for (const nm of ['福島正則', '黒田長政', '細川忠興']) if (KACCHU[nm]) KACCHU[nm].noHaori = true;   // 12/16 夕：三人とも手本の写真は陣羽織なし（羽織が割れて見えた）
// 12/31 三編の武将の具足（reports/busho_kacchu_1231.md の C 11人・D 35人。司令塔 12/31）：武将の表（GENERALS）に顔があるのに具足の表に無い人（C＝古いコードの人形のまま）と、
//   戦の定義の字にだけ名がある人（D＝名の無い侍大将と同じ共通の姿）を、この表に載せる。載ると units_data.js が顔を作り、k705_bushou.js の k705Want が通って、
//   形は busho3d.js b3IeKata（隊の家の主の Rodin・Blender の 3D 具足）を借りる。ここで決めるのは色と紋だけ（コードで形を組まない・12/06 の決まり）。
//   色は名簿の人（rosterKacchu）と同じく、家の威の色の範囲から名で選ぶ復元案。本人所用の具足は確かめていない。
//   別名は同じ人の具足を指す（一人にまとめる）。北条夫人は戦の定義（b_tano.js）で小袖のまま＝具足を着せない。朝倉の侍大将は上で外した役目名だが、
//   外すと人形のまま出るので家の具足を着せ直す。?bcd=0 で前
const BCD = typeof location === 'undefined' || !/[?&]bcd=0(&|$)/.test(location.search);
if (BCD) {
  for (const [a, n] of Object.entries({ 新納大膳亮: '新納忠元', 安田作兵衛: '安田国継', 黒田孝高: '黒田官兵衛', 蒲生賦秀: '蒲生氏郷', 前田利光: '前田利常' })) if (!KACCHU[a] && KACCHU[n]) KACCHU[a] = KACCHU[n];
  const ETC = { mon: 'none', laces: [0x232c40, 0x6a4026, 0x1c1a1a, 0x8a6a3a, 0x4a7a86, 0x5a5650] };   // 家の表に無い家（大坂方・島津ほか）
  const pk = (arr, nm, s) => arr[Math.floor(nameHash(nm, s) * arr.length) % arr.length];
  for (const [ie, mon0, names] of [
    ['oda', null, ['金森長則', '小倉松寿', '湯浅直宗', '河村久五郎', '道家清十郎', '尾藤源内', '坂井越中守', '中条将監', '飯尾隠岐守', '伊藤三丞', '猪子兵介', '大津伝十郎', '石川兵助', '丹羽長重', '丹羽氏重', '尾藤知宣']],
    ['oda', 'none', ['拝郷家嘉']],
    ['mino', null, ['氏家左京助']],
    ['akechi', null, ['藤田伝五', '明智光忠']],
    ['asakura', null, ['朝倉の侍大将']],
    ['ikko', 'none', ['衆徒の大将', '岩室坊']],
    ['saika', null, ['杉坊の頭', '大谷左大仁']],
    ['takeda', null, ['広瀬景房', '三科形幸', '米倉重継', '小山田大学', '安倍宗貞']],
    ['araki', null, ['野村丹後守']],
    ['tokugawa', null, ['保科正光', '松平康長', '徳川頼宣', '本多康紀', '徳川義直']],
    ['tokugawa', 'none', ['堀尾忠晴']],
    ['etc', null, ['御宿政友', '新宮行朝', '木下頼継']],
  ]) for (const nm of names) {
    if (KACCHU[nm]) continue;
    const p = NAGASHIMA_KACCHU[nm]; if (p) { KACCHU[nm] = p; continue; }   // 長島の一江口の衆は戦の表の復元をそのまま
    const H = HOUSE[ie] || ETC, lace = pk(H.laces, nm, 3), armor = pk([0x1c1a1a, 0x24221f, 0x3a1e16, 0x4a3222, 0x4a3a2e, 0x5e2418, 0x5e4a2c], nm, 5);
    KACCHU[nm] = { bowl: pk(['suji', 'suji', 'zunari', 'momonari', 'eboshi'], nm, 1), crest: pk(['none', 'none', 'kuwa', 'kuwa_wide', 'kuwa_ken'], nm, 2), armor, helm: armor, lace, odo: lace,
      doStyle: pk(['kebiki', 'okegawa', 'okegawa'], nm, 4), haori: 0, noHaori: true, menpo: 0, menpoStyle: 'hanbo', mon: mon0 || H.mon || 'none', ref: '', hat: 'kabuto', hatFix: 1, lac: 'kuro', fuki: 'kuro', bcd: 1 };
  }
}
