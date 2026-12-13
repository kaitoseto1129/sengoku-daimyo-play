// 12/08 kaito「戦場を広くするのは、全ての合戦場で共通でできるんじゃない？」（K824 の共通化）
//   広げる倍（WIDE）を一か所で持つ。戦ごとの持ち場の座標・広さ（groundHalf・moveLim）・寄りの半径はこの倍で掛ける。
//   布陣表（fujin_layout.js の FUJIN）は WIDE_IDS に入れた戦の分を共通で掛ける。戦のファイルの手書きの座標は
//   各戦で wideXZ(id) を通す（関ヶ原が手本。b_k06_sekigahara.js）。入れたら bot で流し、近づいて撮ってから WIDE_IDS に足す。
//   ?k824=0 で全部前の広さ。?k824=<id> でその戦だけ前の広さ。
const Q = typeof location !== 'undefined' ? location.search : '';
const OFF = /[?&]k824=0\b/.test(Q);
const OFF_ID = (/[?&]k824=([a-z0-9_]+)/.exec(Q) || [])[1];
export const WIDE_K = 1.6;
// 広げ終えた戦（座標を全部 wideXZ に通し、bot と撮りで確かめた物だけ）
export const WIDE_IDS = new Set(['h03_kokufudai', 'k14_yao_wakae', 'c15_yao', 'm11_arita', 'm12_gassan1', 'k06_sekigahara', 'i02_azukizaka1', 'i04_azukizaka2', 'i06_fukaya', 'i14_satta', 'i01_hanakura', 'i03_tahara', 'i05_anjo', 'i07_terabe', 'i08_otaka', 'i09_marune', 'i11_kariya', 'i12_ushikubo', 'i13_hikuma', 'i15_kakegawa', 'd02_minowa', 'd05_hanazawa', 'd03_mimasetoge', 'd04_kanbara', 'd08_noda', 'c13_hiketa', 'c12_okamoto', 'd06_futamata', 'm02_oshikibata', 'm04_susuma', 'm13_fube', 'm03_itsukushima', 'm06_tachibana', 'm09_kozuki', 'm15_nangu', 's14_minamata', 's13_hyuga']);
// 豊臣編・徳川編（クラウド K834 係）：一戦ずつ bot で確かめて足す（別の行にして、ほかの編の行とぶつからないように）
for (const id of ['u05_hachimanbara', 'e02_kobama', 'e01_soma', 'e04_koriyama', 'd01_kawanakajima', 'c11_yanagare', 't01_yamazaki', 't02_shizugatake', 'k12_kashii', 'k13_domyoji', 'k09_imafuku', 'k10_shigino', 'c05_sogo', 'c04_nakatomi', 'd13_toriitoge', 'm01_koriyama', 'c02_asakura', 'c01_nagahama', 'c03_shimanto', 'd09_takatenjin1', 'c10_sekigahara', 'c14_takao', 'e05_suriagehara', 'e03_hitotoribashi', 'e07_kasai']) WIDE_IDS.add(id);
WIDE_IDS.add('c08_shimoda');   // 12/08 クラウドあ K834 下田
WIDE_IDS.add('h09_hachigata');   // 12/08 クラウドホ三 K834 鉢形城
WIDE_IDS.add('s14_minamata'); WIDE_IDS.add('c09_koseki');   // 12/08 クラウドら K834 黄石山城
WIDE_IDS.add('u15_hasedo');   // 12/08 クラウドし K834 長谷堂城（e15 は前のまま）
WIDE_IDS.add('u01_fuse');   // 12/08 クラウドぬ K834 布施
WIDE_IDS.add('s08_sekigahara');   // 12/09 クラウドへ K834 島津の退き口（持ち場は k06 の倍 WK で通し済み）
for (const id of ['e13_sukagawa', 'e12_osaki', 's15_satsuma', 'm05_gassan', 'e02_kobama', 'e01_soma', 'e04_koriyama', 'd01_kawanakajima', 'c11_yanagare', 't01_yamazaki', 't02_shizugatake', 'k12_kashii', 'k13_domyoji', 'k09_imafuku', 'k10_shigino', 'c05_sogo', 'c04_nakatomi', 'd13_toriitoge', 'm01_koriyama', 'c02_asakura', 'c01_nagahama', 'c03_shimanto', 'd09_takatenjin1', 'c10_sekigahara', 'c14_takao', 'e05_suriagehara', 'e03_hitotoribashi', 'e07_kasai']) WIDE_IDS.add(id);
WIDE_IDS.add('h07_wakamiko');   // 12/08 クラウドニ三 K834 若御子
WIDE_IDS.add('m10_takamatsu');   // 12/08 クラウドリ三 K834 備中高松（if07 は前のまま）
WIDE_IDS.add('t06_hetsugi');   // 12/09 クラウドリ三 K834 戸次川（豊臣編・長宗我部編 c07 も同じ段を使う）
WIDE_IDS.add('h13_usui');   // 12/09 クラウドわ K834 臼井城（北条編・u08 と同じ倍の地面）
WIDE_IDS.add('k05_ueda');   // 12/09 クラウドす K834 上田城（城と町屋は絵図のまま・町屋より東と城の西を東西に倍）
WIDE_IDS.add('k07_sawayama');   // 12/09 クラウドさ K834 佐和山城（城と大手の外の田の寄せ口・本陣は絵図のまま・その外の野だけ wideBox で倍：k07/wide.js）
export function wideOf(id) { return OFF || id === OFF_ID || !WIDE_IDS.has(id) ? 1 : WIDE_K; }
export function wideXZ(id) { const k = wideOf(id); return (x, z) => ({ x: x * k, z: z * k }); }
// 軽い型の戦（light_battle の cfg）の座標（x と z を持つ物）を全部 k 倍に広げる。関数と land はそのまま（land は各戦で通す）。
//   12/08 クラウドせ：i02・i04 で各戦に書いていた wd を共通に（K834）
export function wideCfg(k, o) {
  if (k === 1) return o;
  const wd = (v) => Array.isArray(v) ? v.map(wd)
    : (v instanceof RegExp) ? v   // 12/08 クラウドせ：sayu の first などの正規表現を {} にしない
    : (v && typeof v === 'object' && typeof v.x === 'number' && typeof v.z === 'number') ? { ...v, x: v.x * k, z: v.z * k }
    : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([n, w]) => [n, (typeof w === 'function' || n === 'land') ? w : wd(w)]))
    : v;
  return { ...wd(o), land: o.land };
}
WIDE_IDS.add('e11_kogamori');   // 12/08 クラウドえ K834 小手森
WIDE_IDS.add('s09_iwatsurugi');   // 12/08 クラウドち K834 岩剣城
WIDE_IDS.add('h11_kokufudai1');   // 12/08 クラウドえ K834 国府台（第1次）
WIDE_IDS.add('e14_shiroishi');   // 12/08 クラウドね K834 白石
WIDE_IDS.add('h14_numajiri');   // 12/08 クラウドヨ三 K834 沼尻
WIDE_IDS.add('s10_kamou');   // 12/08 クラウドヤ三 K834 蒲生
WIDE_IDS.add('s11_hishikari');   // 12/08 クラウドけ K834 菱刈
WIDE_IDS.add('h06_kanna');   // 12/08 クラウドヌ三 K834 神流川
WIDE_IDS.add('h12_matsuyama');   // 12/08 クラウドム三 K834 松山城

WIDE_IDS.add('u03_uenohara');   // 12/08 クラウドら K834 上野原
WIDE_IDS.add('u02_saigawa');   // 12/08 クラウドハ三 K834 犀川
WIDE_IDS.add('h05_mimase');   // 12/08 クラウドれ K834 三増峠（北条）
WIDE_IDS.add('u06_ikunoyama');   // 12/08 クラウドせ K834 生野山
WIDE_IDS.add('u07_shiozaki');   // 12/08 クラウドと K834 塩崎の対陣
WIDE_IDS.add('h12_matsuyama');   // 12/08 クラウドそ K834 松山
WIDE_IDS.add('u09_honjo');   // 12/08 クラウドう K834 本庄
WIDE_IDS.add('s01_kizakibaru');   // 12/08 クラウドち K834 木崎原
WIDE_IDS.add('e09_matsukawa');   // 12/08 クラウドた K834 松川
WIDE_IDS.add('u10_shiritarezaka');   // 12/08 クラウドえ K834 尻垂坂
WIDE_IDS.add('h01_kawagoe');   // 12/08 クラウドニ三 K834 河越
WIDE_IDS.add('s12_takahara');   // 12/08 クラウドな K834 高原
WIDE_IDS.add('s04_iwaya');   // 12/08 クラウドけ K834 岩屋城
WIDE_IDS.add('s02_mimikawa');   // 12/08 クラウドせ K834 耳川
WIDE_IDS.add('h04_odawara_t');   // 12/08 クラウドム三 K834 小田原（武田）
WIDE_IDS.add('u14_shibata');   // 12/08 クラウドち K834 新発田
WIDE_IDS.add('u11_nanao');   // 12/08 クラウドし K834 七尾城（城の置き所と縄張りも倍）
WIDE_IDS.add('u13_otate');   // 12/08 クラウドネ三 K834 御館
WIDE_IDS.add('s03_okitanawate');   // 12/08 クラウドこ K834 沖田畷
WIDE_IDS.add('u08_usui');   // 12/09 クラウドし K834 臼井城（h13 は前のまま）
WIDE_IDS.add('m07_kizugawa1');   // 12/08 クラウドら K834 第一次木津川口
WIDE_IDS.add('d12_takatenjin2');   // 12/09 クラウドす K834 第二次高天神城（城の中は絵図のまま・囲みの輪と砦と野を倍）
// 12/14：m08 第二次木津川口は織田家編 b_kizugawa.js と同じ湾（実寸）に移したので倍から外した（docs/same_battle_templates_1214.md）
WIDE_IDS.add('s07_sacheon');   // 12/09 クラウドし K834 泗川（新城の置き所と塀の長さも倍・ナ三と同時の直しを一つに）
WIDE_IDS.add('s05_hetsugi');   // 12/09 クラウドさ K834 島津編 戸次川（戦場と布陣は t06 の倍・手書きの持ち場も t06 の倍で通す）
WIDE_IDS.add('e15_hasedo');   // 12/09 クラウドす K834 長谷堂（伊達編・u15 と同じ地面の倍）
WIDE_IDS.add('t03_komaki');   // 12/09 クラウドし K834 小牧（座標は WD で通し済みだった）
WIDE_IDS.add('k02_kawada');   // 12/09 クラウドし K834 河田・米野（布陣の厚みの表 tosen.js と中洲への道も倍）
WIDE_IDS.add('k04_kuisegawa');   // 12/09 クラウドせ K834 杭瀬川（座標は T の WD・地形は DEM の XY・FUJIN は kqT を共通の倍で通し済みだった）
WIDE_IDS.add('e10_domyoji');   // 12/09 クラウドし K834 伊達編 道明寺（k13 の地面・DOMYOJI_AT・FUJIN は k13 と同じ物で広がり済み・段は AT からの間合いで書かれていて倍の口が要らなかった）
WIDE_IDS.add('if07_takamatsu');   // 12/09 クラウドわ K834 もしも編 備中高松（m10 と同じ倍の地面・湖と城と堤も倍）
WIDE_IDS.add('h02_odawara_k');   // 12/09 クラウドせ K834 小田原（上杉）＝門と城は絵図のまま・野と狼煙台と酒匂川を倍（u04 はまだ前の広さ）
WIDE_IDS.add('u04_odawara');   // 12/09 クラウドし K834 上杉編 小田原（h02 と同じ地面の広げ方）
WIDE_IDS.add('t05_ichinomiya'); WIDE_IDS.add('c06_ichinomiya');   // 12/09 クラウドか K834 一宮城（城山の斜面の備は noWide で絵図のまま）
WIDE_IDS.add('e08_korea');   // 12/09 クラウドせ K834 伊達編 朝鮮出兵（行列）＝海と浜の線・町・人垣・舟・幟ごと倍
WIDE_IDS.add('t03b_nagakute');   // 12/09 クラウドさ K834 長久手（座標は WD で通し済みだった）
WIDE_IDS.add('if08_kawanakajima');   // 12/09 クラウドし K834 もしも編 川中島（u05 と同じ倍の地面）
// 12/09 クラウドわ K834：城・砦を絵図のまま残し、その外の野だけを伸ばす口（箱の外へ出た分だけ k 倍。箱の内は前の座標のまま・境で途切れない）。
//   box＝{ x0, x1, z0, z1 }（絵図のままの箱）。fw は前の座標→広げた座標、fu はその逆（地面の高さ・色・田などの関数は前の座標で引く）。
//   wx・wz は片方の軸だけ（前の物差しで書いた閾の数を広げる時）。k が 1 なら何もしない。根白坂 t08・s06 が手本
export function wideBox(k, box) {
  const f = (v, a, b, m) => (v < a ? a + (v - a) * m : v > b ? b + (v - b) * m : v);
  const wx = (x) => f(x, box.x0, box.x1, k), wz = (z) => f(z, box.z0, box.z1, k);
  const ux = (x) => f(x, box.x0, box.x1, 1 / k), uz = (z) => f(z, box.z0, box.z1, 1 / k);
  return { k, box, wx, wz, ux, uz, fw: (x, z) => ({ x: wx(x), z: wz(z) }), fp: ([x, z]) => [wx(x), wz(z)], fu: (x, z) => ({ x: ux(x), z: uz(z) }) };
}
// wideCfg の写し版：倍でなく fw（wideBox の写し）で、軽い型の cfg の座標（x と z を持つ物）を置き直す。関数・正規表現・land はそのまま
export function wideCfgMap(B, o) {
  if (B.k === 1) return o;
  const wd = (v) => Array.isArray(v) ? v.map(wd)
    : (v instanceof RegExp) ? v
    : (v && typeof v === 'object' && typeof v.x === 'number' && typeof v.z === 'number') ? { ...v, ...B.fw(v.x, v.z) }
    : (v && typeof v === 'object') ? Object.fromEntries(Object.entries(v).map(([n, w]) => [n, (typeof w === 'function' || n === 'land') ? w : wd(w)]))
    : v;
  return { ...wd(o), land: o.land };
}
WIDE_IDS.add('t08_nejirozaka');   // 12/09 クラウドわ K834 根白坂（砦と坂の上は絵図のまま・外の野だけ wideBox で倍。s06 も同じ戦場・布陣の表は写しで）
WIDE_IDS.add('t10_oshi');   // 12/09 クラウドせ K834 忍城（城・沼・堤・堰・陣・丸墓山は絵図のまま、囲みの備と野と壁を倍）
WIDE_IDS.add('k08_osaka_kizu');   // 12/09 クラウドさ K834 木津川口（砦は実寸・砦の外だけ倍：k08/wide.js）
WIDE_IDS.add('t04b_ota');   // 12/09 クラウドわ K834 太田城（城・水・堤の輪・土橋・堰・崩れ目は絵図のまま・外の本陣と囲みの野だけ wideBox で倍：t04b_ota/wide.js）
WIDE_IDS.add('t04a_sengokubori');   // 12/09 クラウドす K834 千石堀（城と竹束の寄せ口は絵図のまま・外の羽柴の野と根来の外の備だけ wideBox で倍）
for (const id of ['t12_odawara', 'e06_odawara', 'h10_odawara_h', 'if12_odawara']) WIDE_IDS.add(id);   // 12/09 クラウドか K834 小田原（四つは同じ戦場・城と総構え・東の陣は絵図のまま・西と石垣山の野だけ 1.36 で伸ばす：t12_odawara/wide.js）
WIDE_IDS.add('t11_hachioji');   // 12/09 クラウドわ K834 八王子城（h08 も同じ戦場・山の城は絵図のまま、東の谷の下だけ 1.3 で伸ばす：t11_hachioji/wide.js）
WIDE_IDS.add('t07_ganjaku');   // 12/09 クラウドす K834 岩石城（山の上と大手の坂は絵図のまま・麓の本陣と大軍の野だけ wideBox で 1.36 倍：t07_ganjaku/wide.js）
WIDE_IDS.add('k03_gifu');   // 12/09 クラウドし K834 岐阜城（金華山の曲輪・百曲り・城下の総門と町家は絵図のまま・外の本陣と野・長良川・瑞龍寺山だけ wideBox で倍：k03_gifu/wide.js）
WIDE_IDS.add('k11_sanadamaru');   // 12/09 クラウドか K834 真田丸（丸・段々の空堀・柵・惣構は絵図のまま、丸の前の寄せ手の野を 1.6 倍に伸ばし縁の大名の陣は 260 の内へ詰める：k11/wide.js）
WIDE_IDS.add('if02_shingen');   // 12/09 クラウドせ K834 もしも編 信玄上洛（丘・川・道・林・遠景・横の合戦も倍）
WIDE_IDS.add('if04_okehazama');   // 12/09 クラウドす K834 もしも編 桶狭間・義元の生還（城の門と塀・柵の一本は実寸、置く所・丘・川・道・林・遠景・横の合戦は倍）
WIDE_IDS.add('takato'); WIDE_IDS.add('d14_takato');   // 12/09 クラウドす K834 高遠城（織田編・武田編 d14 は同じ戦場）：台地の城と切岸・川は絵図のまま、大手の東の寄せ道と陣・西の尾根だけ 1.36 倍（takato/wide.js）
WIDE_IDS.add('kanegasaki');   // 12/09 クラウドか K834 金ヶ崎（地面の格子は変えず、動ける端 218 と布陣の表の外の備だけ東と南の野へ：kanegasaki/wide.js）
WIDE_IDS.add('t04_negoro');   // 12/09 クラウドす K834 根来寺（谷と寺・参道・子院は絵図のまま・地面 252 と動ける端 248・谷の口の外の羽柴の後ろの備だけ 1.4 倍：t04_negoro/wide.js）
WIDE_IDS.add('k01_fushimi');   // 12/09 クラウドわ K834 伏見城（城と大手の前の土橋は絵図のまま・外の城下と寄せ手の野だけ wideBox で 1.3 倍：k01_fushimi/wide.js）
WIDE_IDS.add('tottori'); WIDE_IDS.add('m14_tottori');   // 12/09 クラウドす：幕の口の止まり（携帯の act bot で再現）は口の内の点が幕の線の手前半歩で「着いた」と止まっていた訳→tottori/taiko.js で点を幕の外へ。act bot tottori 422秒・携帯 408秒・m14 744秒 任務達成・release_gate 120秒 二戦 通。12/09 クラウドさ K834 鳥取城（織田編・毛利編 m14 は同じ戦場）：城・千代川の岸・柵・雁金山・丸山は絵図のまま、太閤ヶ平と東の囲みだけ東へ 1.36 倍（tottori/wide.js）
WIDE_IDS.add('suwahara');   // 12/09 クラウドか K834 諏訪原城（城と寄せの坂の持ち場は絵図のまま・外の台地と坂の下・本陣だけ wideBox で 1.4 倍。格子の数も 188 に増やし一目 2.5m のまま：suwahara/wide.js）
WIDE_IDS.add('t09_yamanaka');   // 12/09 クラウドし K834 山中城（城と坂は実寸のまま・格子 216 で地面 ±360〔3.33m を保つ〕・動ける端 280・豊臣の備だけ外へ：t09_yamanaka/wide.js）
WIDE_IDS.add('sunomata');   // 12/09 クラウドせ K834 墨俣（砦・川・寄せの道・南の控えは絵図のまま・地面の端だけ 230 へ・外の備だけ外へ：sunomata/wide.js）
WIDE_IDS.add('inabayama');   // 12/09 クラウドし K834 稲葉山（金華山と井口の町は絵図のまま・地面の端だけ 230 へ・織田の外の備だけ外へ：inabayama/wide.js）
WIDE_IDS.add('odani');   // 12/09 クラウドわ K834 小谷（尾根の曲輪と清水谷は絵図のまま・地面の端だけ 230 へ：odani/wide.js）
WIDE_IDS.add('nodafukushima');   // 12/09 クラウドわ K834 野田・福島（砦・堤・川筋・村は絵図のまま・地面の端だけ 230 へ・布陣の外の備だけ外へ：nodafukushima/wide.js）
WIDE_IDS.add('nagashima');   // 12/09 クラウドか K834 長島（城・寺・中江・屋長島・川と堤・岸の柵は絵図のまま・地面の端だけ 230 へ・織田の岸の後ろの備だけ外へ：nagashima/wide.js）
WIDE_IDS.add('tedorigawa');   // 12/09 クラウドし K834 手取川（川・浅瀬・持ち場・本陣は絵図のまま・地面の端だけ東西と南へ 230・北の奥は前から倍・布陣の外の備だけ東西へ：tedorigawa/wide.js。上杉編 u12 は同じ戦場と表を写すので一緒に広がる）
WIDE_IDS.add('saika');   // 12/09 クラウドわ K834 雑賀（川・高岸・柵・家並み・陣・田は絵図のまま・地面の端だけ 230 へ・布陣の外の備だけ外へ：saika/wide.js）
WIDE_IDS.add('if05_kenshin');   // 12/09 クラウドす K834 もしも編 謙信、上洛（手取川の地面は織田編と共有で広がり済み・布陣の表の東西の外の備だけ tdWideMap で外へ）
WIDE_IDS.add('mitsukuri');   // 12/09 クラウドさ K834 箕作（城山・道・柵・麓の陣と田は絵図のまま・地面の端だけ 230 へ・布陣の外の備だけ外へ：mitsukuri/wide.js）
WIDE_IDS.add('tobinosu');   // 12/09 クラウドか K834 鳶ヶ巣山砦（五つの砦・尾根・寄せの道・布陣の表は絵図のまま・地面の端だけ 230 へ・南の後続と尾根の向こうの武田だけ外へ：tobinosu/wide.js）
WIDE_IDS.add('nagashinojo');   // 12/09 クラウドし K834 長篠城（d10 も同じ戦場と表を写す・城と北の坂・川筋は絵図のまま、外の陣と原だけ wideBox で 1.4 倍・格子 188：nagashinojo/wide.js）
WIDE_IDS.add('tano');   // 12/09 クラウドわ K834 田野（谷道・崖道・日川・平屋敷・柵・滝川の後備えは絵図のまま・地面の端だけ 180→240：tano/wide.js。d15 天目山も同じ world を写す）
