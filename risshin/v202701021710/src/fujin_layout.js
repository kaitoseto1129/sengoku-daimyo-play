import { WIDE_IDS, wideOf } from './field_wide.js';
import { deepHouses } from './house_deep.js';   // 12/14 四家の編の名のある備
import { tdWideMap } from './tedorigawa/wide.js';   // 12/09 クラウドし K834 手取川   // 12/08 K824 共通
import { KGW } from './kanegasaki/wide.js';
import { IB as IB_INABA } from './inabayama/wide.js';   // 12/09 クラウドし K834 稲葉山
import { NB as NB_NODA } from './nodafukushima/wide.js';   // 12/09 クラウドわ K834 野田・福島
import { SB as SB_SAIKA } from './saika/wide.js';
import { MB as MB_MITSU } from './mitsukuri/wide.js';   // 12/09 クラウドさ K834 箕作   // 12/09 クラウドわ K834 雑賀
import { SB as SB_SUNO } from './sunomata/wide.js';
import { NB as NB_NAGA } from './nagashima/wide.js';   // 12/09 クラウドか K834 長島   // 12/09 クラウドせ K834 墨俣
import { TB as TB_TOBI } from './tobinosu/wide.js';   // 12/09 クラウドか K834 鳶ヶ巣
import { SWB as SWB_SW } from './suwahara/wide.js';   // 12/09 クラウドか K834 諏訪原：城の箱の外の囲みだけ広げた戦場の所へ   // 12/09 クラウドか K834 金ヶ崎
import { ttx } from './tottori/wide.js';   // 12/09 クラウドさ K834 鳥取
import { NW } from './t08_nejirozaka/wide.js';   // 12/09 K834 根白坂の野だけ伸ばす写し
import { kzMap } from './k08/wide.js';   // 12/09 クラウドさ K834 木津川口
import { SW as SW4A } from './t04a_sengokubori/wide.js';   // 12/09 K834 千石堀の野だけ伸ばす写し
import { gwRow as GW07 } from './t07_ganjaku/wide.js';
import { swRow as SW07K } from './k07/wide.js';   // 12/09 クラウドさ K834 佐和山の城の外の野だけ伸ばす写し   // 12/09 クラウドす K834 岩石城の麓の野だけ伸ばす写し
import { ngWideRow } from './t04_negoro/wide.js';   // 12/09 クラウドす K834 根来寺（谷と寺は絵図のまま・谷の口の外と奥の院の裏だけ伸ばす）
import { OB } from './t04b_ota/wide.js';   // 12/09 クラウドわ K834 太田城（城と堤の輪は絵図のまま・外の野だけ倍）
import { OB as OB12 } from './t12_odawara/wide.js';   // 12/09 クラウドか K834 小田原（城と総構え・東の陣は絵図のまま・西と石垣山の野だけ伸ばす）
import { HB as HB11 } from './t11_hachioji/wide.js';   // 12/09 クラウドわ K834 八王子（山の城は絵図のまま・東の谷の下だけ伸ばす）
import { TW as TW_TK } from './takato/wide.js';   // 12/09 クラウドす K834 高遠（台地の城と川は絵図のまま・大手の東と西の尾根の外だけ倍）
import { KW as KW11 } from './k11/wide.js';   // 12/09 クラウドか K834 真田丸（丸と惣構は絵図のまま・丸の前の野を伸ばし縁へ詰める）
import { fbRow as FB01 } from './k01_fushimi/wide.js';   // 12/09 クラウドわ K834 伏見（城と大手の前は絵図のまま・外の寄せ手の野だけ伸ばす）   // 12/09 クラウドか K834 真田丸（丸と惣構は絵図のまま・丸の前の野を伸ばし縁へ詰める）
import { GB as GB03 } from './k03_gifu/wide.js';   // 12/09 クラウドし K834 岐阜城（城山と城下は絵図のまま・外の野だけ倍）   // 12/09 クラウドか K834 小田原（城と総構え・東の陣は絵図のまま・西と石垣山の野だけ伸ばす）
import { NB as NB_NAGASHINO } from './nagashinojo/wide.js';   // 12/09 クラウドし K834 長篠城（城と北の坂・川筋は絵図のまま・外の囲みだけ伸ばす）
import { YW as YW09 } from './t09_yamanaka/wide.js';   // 12/09 クラウドし K834 山中城（城と坂は実寸のまま・地面の格子を増やして ±360・豊臣の備だけ外へ）
// 全戦の布陣の表（司令塔 11/14 束A：軍勢の数・陣形・旗。docs/ledger_plan_1114.md）。
//   備ごとに 一行：家・大将・兵の数（史料の概数）・置き場（ゲームの座標）・幅と奥行き・向き・旗（家の旗の鍵）・具足の色・列の名・将の名。
//   並べる仕組みは fujin_place.js（全戦に共通・battle.js が毎コマ呼ぶ）。戦ごとの直しは この表の数字だけ。
//   見せかけの兵は作らず、同じ置き場に「本物の備」を置く（人数は 元の数の 12%・最大 36。携帯は 4%・最大 14）。
// 一行の形：
//   { key, name, side (0=味方・1=敵), x, z, w, d, count, facing, flag, armor, row, leaders: [名のある将の名…] }
//   facing：0 は +z（南）向き・Math.PI は -z（北）向き。flag：textures の家の鍵（'tokugawa' 'toyotomi' 'sanada' 'honda' …）。
//   row：列の名（真上の写真・名札の読み取り用）。leaders：その列の大名・将（名のある武将として一人ずつ付く。同じ名は一つ）。
// 出所：docs/fujin/<戦>.md・docs/fujin_all_1109.md・docs/books/*_zukan_1114.md。係三は 他の戦の行を足す（key は戦の def.key）。
const K1210KITA = (x0, z0, x1, z1) => (typeof location !== 'undefined' && /[?&]k1210kita=0(&|$)/.test(location.search) ? { x: x0, z: z0 } : { x: x1, z: z1 });   // 12/10 クラウドか：関ヶ原の北の前列の後備え
// 12/10 クラウドか（renraku 12/09 kaito 関ヶ原の地図「これだけみても中央にしかない」の続き）：「南宮山の押さえ」の浅野・池田・山内と有馬の三行が、
//   11/14 の K127「始めの右が空」で本人の陣の東 100〜200m（戦場の真ん中）に置かれたままで、地図で南宮山の押さえが真ん中に並んでいた。
//   布陣図（docs/fujin/k06_sekigahara.md・k06/depth_plan.js の南宮山）どおり、桃配山の家康より東の南宮山の麓（毛利・吉川に向く）へ移す。?k1210nangu=0 で前
const K1219IE = typeof location !== 'undefined' && /[?&]k1219ie=0(&|$)/.test(location.search) ? {} : { stayPut: true, histStay: true };   // 12/19 クラウド今福：今福村の備は鯰江川の向こうの持ち場で待つ（histStay＝all_out の既定の前進から外す）
const NANGU_OFF = () => typeof location !== 'undefined' && /[?&]k1210nangu=0(&|$)/.test(location.search);
const K1210NANGU = (x0, z0, x1, z1) => (NANGU_OFF() ? [x0, z0] : [x1, z1]);
const K1210NANGU_O = (x0, z0, x1, z1) => (NANGU_OFF() ? { x: x0, z: z0 } : { x: x1, z: z1, far: true, tLazy: true });
const K1210NANGU_F = (f) => (NANGU_OFF() ? f : Math.PI / 2);
const MATSU_OFF = () => typeof location !== 'undefined' && /[?&]k1210matsu=0(&|$)/.test(location.search);   // 12/10 クラウドか：関ヶ原の小早川の二備を松尾山の麓へ
const K1210MATSU = (x0, z0, x1, z1) => (MATSU_OFF() ? [x0, z0] : [x1, z1]);
const K1210MATSU_F = (f) => (MATSU_OFF() ? f : Math.PI);
const K1210KURO = (x0, z0, x1, z1) => (typeof location !== 'undefined' && /[?&]k1210kuro=0(&|$)/.test(location.search) ? [x0, z0] : [x1, z1]);   // 12/10 クラウドか：関ヶ原の黒田・細川の二の備を本隊の後ろへ
const K1210CHI = (x0, z0, x1, z1) => (typeof location !== 'undefined' && /[?&]k1210chi=0(&|$)/.test(location.search) ? [x0, z0] : [x1, z1]);   // 12/10 クラウドか：関ヶ原の真ん中に残った古田・大谷吉治・小西の三の備を各家の陣の後ろへ
const S = Math.PI;
// 11/19 係（kaito 11/19 戸次川「増えた兵は動かず、川すら渡らなかった」）：戸次川の段ごとの行き先（moves の when。fujin_place.js の fujinMoves が歩かせる）
//   march＝軍議の後の進軍の下知で浅瀬を渡って対岸に陣を敷く・chase＝先手が退いたら追い打ちに前へ・back＝退きの段で浅瀬を渡って元の岸へ
//   ambush＝釣り野伏せ：島津の奥の備が左右と後ろ（川の側）から一気に囲む
const hMarch = (rt) => (rt.flags.s1?.st || 0) >= 1 || (rt.flags.step || 0) >= 2;
const hChase = (rt) => !!rt.flags.feigned;
// 11/21 cloud-41（戸次川の主・司令塔「段3の味方が尽きる」）：描かずの通しで包み（220秒）の後、四国の衆の後備えの塊が持ち場で島津の本隊に囲まれ 620→26（380秒）。
//   史実は仙石勢から崩れ、多くは川を渡って退いた（討たれたのは信親の手と十河）。後備えの塊は信親の救援の下知（s3.st≥1・仙石の「退け」の頃）から元の岸へ退く。
//   ただし本人の 70m 内の塊は残って一緒に戦う（全部退くと本人の周りが空き、act bot が救援の段で倒れた）
const hBack = (rt, r) => {
  if ((rt.flags.step || 0) >= 4) return true;
  if ((rt.flags.step || 0) !== 3 || !((rt.flags.s3?.st || 0) >= 1)) return false;
  const P = rt.player?.u?.pos; return !r || !P || Math.hypot(P.x - r.x, P.z - r.z) > 70;
};
const hAmbush = (rt) => (rt.flags.step || 0) >= 3;
//   a（浅瀬の口の手前の溜まり）は今は使わない：溜まりで待つと渡りの下知から三十秒で半分が元の岸に残った（描かずの数え 247/572）。進軍の下知で溜まらずに浅瀬を渡り、本人と並んで対岸の陣へ
const hMv = (a, b, c, d) => [{ when: hMarch, x: b[0], z: b[1], facing: S, speed: 4.6 },
  { when: hChase, x: c[0], z: c[1], facing: S, speed: 3.8 }, { when: hBack, x: d[0], z: d[1], facing: S, speed: 4.2 }];
const hAm = (x, z, f = 0) => [{ when: hAmbush, x, z, facing: f, speed: 4.6 }];
// 11/19 係（kaito「天王寺レベルの軍勢」・桶狭間・森部・墨俣・稲葉山）：nb 塊（一塊 44 人・幅 13m）の行を一つ書く。持ち場で待つだけ（noEngage）
const K781DM = typeof location === 'undefined' || !/[?&]k781dm=0(&|$)/.test(location.search);   // 12/07 クラウドわ：道明寺の豊臣の後詰を布陣図の家に（?k781dm=0 で前）
const NUM = '一二三四五';
const EC_1211 = typeof location === 'undefined' || !/[?&]k1211ec=0(&|$)/.test(location.search);   // 12/11 越前：一揆の塊を織田の進軍の道の上から観音丸の北へ
const EC1212F = typeof location === 'undefined' || !/[?&]k1212ecf=0(&|$)/.test(location.search);   // 12/12 越前：東尾根の伏せ勢 二・三の持ち場を塀の南へ
// 12/11 kaito_play_1211 の30（味方が少なくかわいそう）：山崎で明智の備18が起きて寄せるのに、羽柴の後備え14は川の南の遠くで軽い形のまま戦わず、味方161対敵450で中川・高山が崩れて負けた（act bot 589秒）。
//   羽柴の後備えも遠くから本物で立てて起こし、明智の後ろの備（11〜18・御坊塚の後ろの溝尾・御牧・勝竜寺の衆）は持ち場で待たせる（羽柴四万に明智一万六千）。?k1211ym=0 で前
const K1211YM = typeof location === 'undefined' || !/[?&]k1211ym=0(&|$)/.test(location.search);
// 12/11 kaito_play_1211 の15・30（act bot 一宮 120〜450秒：西の谷の段で城山の長宗我部の備〔1・2・9・10・12〕が起きて谷へ下り、味方18対敵250で囲まれた・羽柴六万に城兵五千）：
//   城山の備は城の持ち場で待ち、寄った者とだけ斬り合う（_neHold）。千石堀城の根来の外の備も同じ（act bot 584秒：二の丸の段で本人の四十m 内に敵191で倒れた）。?k1211ic=0 で前
const K1211IC = typeof location === 'undefined' || !/[?&]k1211ic=0(&|$)/.test(location.search) ? { noEngage: true } : {};
//   一宮の河原の羽柴の備（ic1〜19）は既定の「待つ」（noEngage）で本人に付いて来ず、谷・城山の段で味方が十八人まで減った→待ちを解き、本人の五十五m 後ろへ付いて来させる（fujin_place の付き従い）
const K1211ICA = typeof location === 'undefined' || !/[?&]k1211ic=0(&|$)/.test(location.search) ? { noEngage: false, fixedPos: true, _icA: true } : {};
//   12/12 クラウド一宮の持ち主：待ちを解いても、河原の備は二十秒から秀長（本陣・河原の北）の横へ付け直され（fujin_place の武将に付ける行）北へ戻り、本人から百二十m 離れて片付けられた→付け直さない（fixedPos）。付き従いはそのまま
const F17NEAR = typeof location !== 'undefined' && /[?&]f17near=1(&|$)/.test(location.search);
const K1212UK = typeof location === 'undefined' || !/[?&]k1212uk=0(&|$)/.test(location.search);   // 12/12 JPjoy t58：関ヶ原の宇喜多を八つの備に（下の k06_sekigahara）
const K845W = typeof location === 'undefined' || !/[?&]k845w=0(&|$)/.test(location.search) ? { noEngage: true } : {};
const blk = (key, name, side, x, z, nb, facing, flag, row, o = {}) => ({ key, name, side, x, z, w: 13 * nb, d: 12, count: 200 * nb, facing, flag, armor: side ? 0x2a2622 : 0x2e2a26, row, leaders: [],
  blocks: Array.from({ length: nb }, (_, i) => ({ name: `${name} ${NUM[i]}` })), ranks: 4, noEngage: true, ...o, _neHold: o.noEngage === true });   // _neHold：わざわざ待たせると書いた行だけ（K457 fujin_wake.js はそれ以外の待ちを段で起こす）
// 11/20 夜（kaito）：桶狭間・森部・墨俣・稲葉山の増やした備は持ち場で待たず、寄る敵と戦う（noEngage を外す。army_think の「近い敵とは打ち合う」）
const agLead = (name, lead) => ({ blocks: [{ name: `${name} 一`, lead, leadOnce: true }, { name: `${name} 二`, lead, leadOnce: true }, { name: `${name} 三`, lead, leadOnce: true }] });   // 姉川 K456：三つの塊のうち先に立った一つの頭に将（fujin_place の leadOnce）
const dmTB = (sh) => ({ blocks: ['一', '二', '三'].map((k) => ({ name: `${sh} ${k}の寄せ手の後備え` })) });   // 道明寺 dmT：組の札で切れても見分けられる名
// 12/28 K1749（kaito「10こえるように」）：備の名はそのままに、その備を率いた将を塊の頭に付ける（将は { 名, 旗 }）。一人なら先に立った塊の一つだけ（leadOnce）、二人なら塊ごとに一人ずつ。
//   leadAttach：置き場（近くの将の備への付け直し）とパソコンの塊の増やしは、将の無い備だった時と同じ（fujin_place.js）＝兵の数も並びも変わらない
//   soft：頭の将も侍の兵種・徒歩で兵の束に載せる（vatNameOk。depth_reserve.js）。馬上の将は一人で描く回数 4〜8・三角 1.5 万（太田城は三人が始めの陣の脇に立つ）
const k1749 = (name, gen, soft = false) => ({ leadAttach: true, ...(soft ? { leadSoft: true } : {}), blocks: Array.from({ length: 3 }, (_, i) => { const g = gen.length > 1 ? gen[i] : gen[0]; return { name: `${name} ${NUM[i]}`, ...(g ? { lead: g[0], ...(g[1] ? { flag: g[1] } : {}), ...(gen.length > 1 ? {} : { leadOnce: true }) } : {}) }; }) });
const blkF = (key, name, side, x, z, nb, facing, flag, row, o = {}) => blk(key, name, side, x, z, nb, facing, flag, row, { noEngage: false, ...o });
// 11/20 K458（kaito「1800人いるのに一分歩けば敵の本陣に着く」）：三方ヶ原の武田の魚鱗は b_mikatagahara.js の TK_W で原点（徳川の本陣）から 2.5倍の間に広げた。
//   ここで足した武田の備（side 1）も同じ倍率で置き直し、備と本陣の比を保つ（徳川の側はそのまま）
// 11/20 K458 続き：手取川の上杉の奥（side 1）を柴田の本陣（0,−66）から 1.6倍の奥へ（b_tedorigawa.js の uw と同じ）。横は野の幅（±170）の内に収める
const mkUesugiWide = (rows) => rows.map((r) => (r.side === 1 ? { ...r, x: Math.max(-170, Math.min(170, r.x * 1.6)), z: -66 + (r.z + 66) * 1.6 } : r));
// 11/20 K467 の騎馬（cloud-32・司令塔「武田騎馬の突撃を天王寺の出来へ」）：足した武田の備（mkT…・後備えと脇の備え）は二割を騎馬武者に
//   （天王寺の真田の騎馬と同じ cav・depth_reserve.js）。cavKeep：馬に乗せた足軽・侍の命と一撃は元のまま（馬に乗せて強くしない・act 11/21）。平手の列へ走り込む三つの塊（b_mikatagahara.js takedaMove）にも騎馬が混ざり、駆け・馬上の槍・倒れる馬が出る。数は変えない
const mkTakedaWide = (rows) => rows.map((r) => (r.side === 1 ? { ...r, x: r.x * 2.5, z: r.z * 2.5, ...(/^mkT/.test(r.key) ? { cav: 0.2, cavKeep: true } : {}) } : r));
// 11/20 K458 続き：森部の斎藤の備は b_moribe.js の SW2 で（x −20・z 47 を軸に）2倍の間へ広げた。足した斎藤の備（side 1）も同じ式で置き直す
const mkSaitoWide = (rows) => rows.map((r) => (r.side === 1 ? { ...r, x: -20 + (r.x + 20) * 2, z: 47 + (r.z - 47) * 2 } : r));
// 11/20 K458 八尾・若江：大坂方の長瀬川の西（x<−40）の奥の備を、x −40 を軸に西へ2.5倍（盛親の本陣 −84→−150・b_k14_yao_wakae.js の YAO と k14/depth.js も同じ）。立てる遠さも同じ倍率（行の reachK）
const mkOsakaWide = (rows) => rows.map((r) => (r.side === 1 && r.x < -40 ? { ...r, x: Math.max(-300, -40 + (r.x + 40) * 2.5), reachK: 2.5 } : r));
// 11/20 K458 元和天下返し：徳川の家康の本陣（z −150）より奥の備を、z −150 を軸に北へ2.5倍（秀忠の陣 −195→−262・b_k16_secret.js の HIDE も同じ）
const mkTokugawaDeep = (rows) => rows.map((r) => (r.side === 1 && r.z < -150 ? { ...r, z: Math.max(-300, -150 + (r.z + 150) * 2.5), reachK: 2.5 } : r));
// 11/20 K458 桶狭間：今川の本陣（戦場の座標 110,33）の周りの休む備（side 1）を本陣から 1.6倍の間に（本陣・突撃の道・幕の周りはそのまま。台本の座標を動かさず、周りの六千を広く）
const mkImagawaWide = (rows) => rows.map((r) => (r.side === 1 ? { ...r, x: 110 + (r.x - 110) * 1.6, z: 33 + (r.z - 33) * 1.6, reachK: 1.6 } : r));
// 11/19 iMac 係 army-08：根来寺の谷の座標（lx 左・lz 奥）→ 戦場の座標（b_t04_negoro.js の P と同じ）。NGR＝奥（+lz）へ向く角
const NG_ROT = Math.atan2(0.849, -0.529), NG_CR = Math.cos(NG_ROT), NG_SR = Math.sin(NG_ROT);
const NGP = (x, z) => [Math.round(x * NG_CR + z * NG_SR), Math.round(-x * NG_SR + z * NG_CR)];
const NGR = NG_ROT;
// 11/19 係 army-11：杭瀬川は戦の座標が川の向きに回してある（b_k04_kuisegawa.js の T・O_L）。局所の (x,z)・向き（0＝局所 +z）を同じ式でゲームの座標へ
const GAP1208 = !/[?&]gap1208=0\b/.test(globalThis.location?.search || '');   // 12/08 杭瀬川の後ろの備を岸に留める
const kqT = (x, z) => { const a = x - 70, b = z + 20; return { x: -0.81395 * a + 0.58093 * b, z: -0.58093 * a - 0.81395 * b }; };
const kqY = (a) => { const v = kqT(70 + Math.sin(a), -20 + Math.cos(a)), o = kqT(70, -20); return Math.atan2(v.x - o.x, v.z - o.z); };
const KQ1211 = !/[?&]k1211kq=0\b/.test(globalThis.location?.search || ''), KQ_RING = kqT(-18, 2), KQ_BANK = (r) => (r.key === 'kuE1' || r.key === 'kuE2') && !/[?&]k1211kq2=0\b/.test(globalThis.location?.search || '');   // 12/11 クラウドか：杭瀬川の包みの所（b_k04_kuisegawa.js の RING と同じ局所）
const kq = (key, name, side, lx, lz, nb, lf, flag, row, o = {}) => { const p = kqT(lx, lz); return blk(key, name, side, Math.round(p.x), Math.round(p.z), nb, kqY(lf), flag, row, o); };
// 11/20 クラウド：稲生・金ヶ崎（kaito「天王寺レベルの軍勢」）。座標の列 xs と段 zs の格子に blk を並べる（skip は置かない場所の判定）
const grid = (pre, name, side, xs, zs, nb, facing, flag, row, o = {}, skip = () => false) => { const r = []; let n = 0; for (const z of zs) for (const x of xs) { if (skip(x, z)) continue; n++; r.push(blk(pre + n, `${name} ${n}`, side, x, z, nb, facing, flag, row, o)); } return r; };
export const FUJIN = {   // 置き場の行（本物の備を並べる）。docs から自動で作った数の表は fujin_layout.js（FUJIN_TABLE）
  // 大坂夏の陣 天王寺・岡山口（kaito 11/13 の布陣図）。北が大坂城・南が徳川。天王寺口は四重・岡山口は二重
  // 11/14 クラウドわ（K287①司令塔「各陣を幅より奥行きのある厚い塊に」）：deep で塊を奥行きの深い密な四角に（fujin_place の blockLook）
  k15_tennoji_okayama: { tRoom: -30, tRoomPC: 0, deep: true, lazy: true, tQueue: true, rows: [   // 11/28 22:00 クラウド k15持ち主（K564・_k15_memcount MOBILE 45秒 291：表の小さい備（秋田・浅野・諏訪・保科・内藤・松平康長・毛利の二陣 左右ほか十余り）が上限250＋12 まで立ち、毛利の出と重なって越えた）→ 携帯は上限の三十手前で表の備を待たせる（空けば後で立つ・パソコンは今まで通り）
    // 11/14 MB係三（K297 司令塔）：塊の無かった岡山口・本陣の後ろ・西の端・左翼・後詰も家ごとの塊と幟に（前田＝梅鉢・本多・井伊＝赤・細川＝九曜・藤堂・伊達・黒田＝黒・明石＝宇喜多の紺）。豊臣の毛利・真田の旗本は大きく（塊の幅16・最大30人・五段）
    // 徳川 天王寺口（一の列→四の列→本陣）
    // 11/14 クラウドさ（K287②・K292）：四重の列は blocks で大名・将ごとの塊（四段）に分け、塊ごとに家の旗（内藤＝下がり藤・仙石＝永楽銭・浅野＝違い鷹の羽・紋の無い家は葵）と後ろの幟の林
    { key: 'sen', name: '秋田実季・浅野長重・真田信吉（一の列）', side: 0, x: -44, z: 54, w: 64, d: 14, count: 180, facing: S, flag: 'honda', armor: 0x2c2824, row: '天王寺口 一の列', tLeaders: ['秋田実季'], leaders: ['秋田実季', '浅野長重', '真田信吉'], blocks: [{ lead: '秋田実季', flag: 'tokugawa' }, { lead: '浅野長重', flag: 'asano' }, { lead: '真田信吉', flag: 'tokugawa' }], ranks: 4, nobori: true },
    { key: 'echi', name: '松平忠直（二の列）', side: 0, x: -98, z: 68, w: 40, d: 10, count: 220, facing: S, flag: 'tokugawa', armor: 0x2e2a26, row: '天王寺口 二の列', leaders: [], blocks: [{ name: '松平忠直の越前勢', lead: '松平忠直', onField: true }, { name: '越前勢の二の手' }], ranks: 4, nobori: true },
    { key: 'senB', name: '諏訪忠澄・保科正光（三の列）', side: 0, x: -52, z: 72, w: 86, d: 14, count: 300, facing: S, flag: 'honda', armor: 0x2c2824, row: '天王寺口 三の列', tLeaders: ['諏訪忠澄'], leaders: ['諏訪忠澄', '保科正光'], blocks: [{ lead: '諏訪忠澄', flag: 'tokugawa' }, { lead: '保科正光', flag: 'tokugawa' }], ranks: 4, nobori: true },
    { key: 'ni', name: '榊原康勝（三の列）', side: 0, x: -40, z: 88, w: 74, d: 10, count: 220, facing: S, flag: 'sakakibara', armor: 0x2e2a26, row: '天王寺口 三の列', leaders: [], blocks: [{ name: '榊原康勝の備', lead: '榊原康勝', onField: true }, { name: '榊原の二の手' }], ranks: 4, nobori: true },
    { key: 'senC', name: '内藤忠興・松平康長・酒井家次・松平忠良・仙石忠政（四の列）', side: 0, x: -38, z: 106, w: 96, d: 14, count: 300, facing: S, flag: 'sakakibara', armor: 0x2e2a26, row: '天王寺口 四の列', tLeaders: ['内藤忠興'], leaders: ['内藤忠興', '松平康長', '松平忠良', '仙石忠政', '酒井家次'], blocks: [{ lead: '内藤忠興', flag: 'sagarifuji' }, { lead: '松平康長', flag: 'tokugawa' }, { lead: '松平忠良', flag: 'tokugawa' }, { lead: '仙石忠政', flag: 'eiraku' }, { lead: '酒井家次', flag: 'tokugawa' }], ranks: 4, nobori: true },
    { key: 'hata', name: '徳川頼宣の備え', side: 0, x: -38, z: 196, w: 84, d: 14, count: 300, facing: S, flag: 'tokugawa', armor: 0x2e2a26, row: '本陣の後ろ', leaders: ['徳川頼宣'], blocks: [{ name: '徳川頼宣の旗本', lead: '徳川頼宣', onField: true }, { name: '紀州勢の二の手' }], ranks: 4, nobori: true },
    { key: 'waki', name: '本陣の脇備え', side: 0, x: 2, z: 159, w: 18, d: 22, count: 110, facing: S, flag: 'tokugawa', armor: 0x2e2a26, row: '本陣の脇', leaders: [], ranks: 4, nobori: true },
    // 徳川 岡山口（二重）・西の端・後詰
    { key: 'okaA', name: '前田利常・本多康紀・片桐且元（岡山口・一の列）', side: 0, x: 96, z: 40, w: 46, d: 15, count: 300, facing: S, flag: 'tokugawa', armor: 0x2e2a26, row: '岡山口 一の列', leaders: ['前田利常', '本多康紀', '片桐且元'], blocks: [{ lead: '前田利常', flag: 'maeda' }, { lead: '本多康紀', flag: 'honda' }, { lead: '片桐且元', flag: 'tokugawa' }], ranks: 4, nobori: true },
    { key: 'okaB', name: '井伊直孝・細川忠興・藤堂高虎（岡山口・二の列）', side: 0, x: 100, z: 66, w: 50, d: 15, count: 300, facing: S, flag: 'tokugawa', armor: 0x2e2a26, row: '岡山口 二の列', leaders: ['井伊直孝', '細川忠興', '藤堂高虎'], blocks: [{ lead: '井伊直孝', flag: 'ii' }, { lead: '細川忠興', flag: 'kuyo' }, { lead: '藤堂高虎', flag: 'todo' }], ranks: 4, nobori: true },
    { key: 'okaC', name: '徳川秀忠の本陣（岡山口・後ろ）', side: 0, x: 90, z: 118, w: 36, d: 10, count: 300, facing: S, flag: 'tokugawa', armor: 0x2e2a26, row: '岡山口 後ろ', leaders: ['徳川秀忠'], blocks: [{ name: '徳川秀忠の旗本', lead: '徳川秀忠', onField: true }, { name: '秀忠の馬廻り' }], ranks: 4, nobori: true },
    { key: 'todo', name: '藤堂高虎（岡山口・脇）', side: 0, x: 56, z: 80, w: 36, d: 12, count: 200, facing: S, flag: 'todo', armor: 0x2e2a26, row: '岡山口 脇', leaders: [], ranks: 4, nobori: true },
    // 11/15 クラウドわ（K315 kaito「戦場が小さすぎて全軍が一か所に詰まっている。布陣の図はこのままで、各軍勢を本当の距離に散らす・大坂城の近くへ歩いても兵がいない」）：
    //   兵の歩ける枠を 260 へ広げ（b_k15 の world.moveLim）、戦の筋に関わらない塊を布陣図（introFujin・army_depth_plans）の本当の向きと距離へ離す。
    //   伊達は名のとおり西の端（元は東の (24,120) にいた）・松平忠輝はその後ろ・後詰は本陣の後ろの奥・明石は茶臼山の西。豊臣は七手組・秀頼の旗本を城の前、治房の本隊を岡山口の北に。
    //   塊は本人から 190m（携帯 140m）の内に入った時に出る＝遠くは数に入らず、行けばいる
    { key: 'date', name: '伊達政宗・片倉重長（西の端）', side: 0, x: -182, z: 60, w: 40, d: 14, count: 240, facing: S, flag: 'date', armor: 0x1a1a22, row: '西の端', leaders: ['伊達政宗', '片倉重長'], blocks: [{ lead: '伊達政宗', flag: 'date' }, { lead: '片倉重長', flag: 'date' }], ranks: 4, nobori: true },
    { key: 'tadateru', name: '松平忠輝（西の端・二の列）', side: 0, x: -178, z: 150, w: 40, d: 12, count: 220, facing: S, flag: 'tokugawa', armor: 0x2e2a26, row: '西の端 二の列', leaders: [], blocks: [{ name: '松平忠輝の備', lead: '松平忠輝', flag: 'tokugawa' }, { name: '越後勢の二の手', flag: 'tokugawa' }], ranks: 4, nobori: true },
    { key: 'sakai', name: '水野勝成・本多忠政', side: 0, x: -140, z: 164, w: 30, d: 12, count: 160, facing: S + 0.5, flag: 'tokugawa', armor: 0x2e2a26, row: '左翼', leaders: [], blocks: [{ name: '水野勝成の備', lead: '水野勝成', flag: 'mizuno' /* 水野の沢瀉（K365 11/19） */ }, { name: '本多忠政の備', lead: '本多忠政', flag: 'honda' }], ranks: 4, nobori: true },
    // 11/14 クラウドさ（K280・act bot「黒田長政の備が一点に重なって止まる」）：後詰の二行が兵の歩ける枠（z≒174）の外（z196・200）で、兵が枠の縁へ押し戻されて一点に重なっていた→枠の内（z166）へ
    { key: 'asano', name: '浅野長晟（後詰）', side: 0, x: 22, z: 240, w: 36, d: 12, count: 180, facing: S, flag: 'asano', armor: 0x2e2a26, row: '後詰', leaders: ['浅野長晟'], ranks: 4, nobori: true },
    { key: 'kuroda', name: '黒田長政・細川忠興（後詰）', side: 0, x: -110, z: 240, w: 34, d: 12, count: 160, facing: S, flag: 'kuroda', armor: 0x2e2a26, row: '後詰', leaders: [], blocks: [{ name: '黒田長政の備', lead: '黒田長政', flag: 'kuroda' }, { name: '細川忠興の後詰', flag: 'kuyo' }], ranks: 4, nobori: true },
    // 11/16 MacBook天王寺-厚み（K315「名のある武将は全員馬に」）：名の無かった塊に布陣図の将を付けた（松平忠輝・水野勝成・本多忠政・黒田長政・明石全登・大野治長・御宿政友・大野治房・新宮行朝・速水守久・青木一重）。
    //   将は units.js が馬に乗せる。左翼の酒井家次は四の列にもいて名が二つになるので、後詰の水野勝成に替えた（布陣表 docs/fujin の後詰）。治房は岡山口で本物が出るまでの代わり（okayamaguchi.js が外す）
    // 豊臣（11/14 クラウドか K287③司令塔「豊臣方の塊が小さく少ない」：毛利・真田・大谷を家ごとの塊に分け、塊を広く（blockW）厚く（blockMax）し、家の幟の林を立てる）
    // 11/15 K292 クラウドす：毛利勝永の手の旗を赤地（毛利輝元の一文字三星の家の旗）から黒地に白の桐へ。赤は真田の赤備えと同じで、引きの写真で毛利と真田の塊が一つの赤に見えた。
    //   勝永は秀吉から毛利の名を賜った豊臣の直臣の家なので主家の桐を抜き、豊臣の白地に金の桐・真田の赤と遠目に分かれる配色にした（屏風の図柄は確かめられず、配色は復元案）
    { key: 'mori', name: '毛利勝永の後備え', side: 1, x: -20, z: -10, w: 40, d: 12, count: 300, facing: 0, flag: 'toyotomi', armor: 0x3a3028, row: '毛利', leaders: [], blocks: [{ name: '毛利勝永の旗本', flag: 'sashi:toyotomi:#221f1b:#ece6d6' }, { name: '毛利の後備え 二の手', flag: 'sashi:toyotomi:#221f1b:#ece6d6' }], blockW: 16, blockMax: 30, ranks: 5, nobori: true },
    { key: 'moriB', name: '毛利の二陣', side: 1, x: -36, z: -20, w: 58, d: 12, count: 300, facing: 0, flag: 'toyotomi', armor: 0x3a3028, row: '毛利 二陣', leaders: [], blocks: [{ name: '毛利の二陣 左', flag: 'sashi:toyotomi:#221f1b:#ece6d6' }, { name: '毛利の二陣 右', flag: 'sashi:toyotomi:#221f1b:#ece6d6' }, { name: '浅井井頼の備', flag: 'toyotomi' }], blockW: 14, blockMax: 20, ranks: 4, nobori: true },
    { key: 'moriC', name: '毛利の三陣', side: 1, x: -52, z: -38, w: 60, d: 14, count: 300, facing: 0, flag: 'toyotomi', armor: 0x352c25, row: '毛利 三陣', leaders: [], blocks: [{ name: '竹田永翁の備', flag: 'toyotomi' }, { name: '毛利の三陣 中', flag: 'sashi:toyotomi:#221f1b:#ece6d6' }], blockW: 14, blockMax: 20, ranks: 4, nobori: true },
    { key: 'sana', name: '真田の赤備え', side: 1, x: -108, z: -10, w: 46, d: 14, count: 300, facing: 0.6, flag: 'sanada', armor: 0x8e1f16, row: '真田', leaders: [], blocks: [{ name: '真田信繁の赤備え', flag: 'sanada' }, { name: '大谷吉治の備', flag: 'otani' }, { name: '真田の赤備え 二の手', flag: 'sanada' }], blockW: 16, blockMax: 30, ranks: 4, nobori: true, cav: 0.35 },
    { key: 'sanaK', name: '真田の騎馬', side: 1, x: -94, z: -12, w: 26, d: 12, count: 140, facing: 0.6, flag: 'sanada', armor: 0x8e1f16, row: '真田 騎馬', leaders: [], nobori: true, cav: 1 },   // 11/16 MacBook天王寺-厚み：騎馬の塊は全員馬に（cav。depth_reserve.js）
    { key: 'akashi', name: '明石全登', side: 1, x: -168, z: -60, w: 32, d: 12, count: 200, facing: 0, flag: 'toyotomi', armor: 0x352c25, row: '明石', leaders: [], blocks: [{ name: '明石全登の左', lead: '明石全登', flag: 'ukita' }, { name: '明石全登の右', flag: 'ukita' }], blockW: 14, blockMax: 22, ranks: 4, nobori: true },
    { key: 'ono', name: '大野治長', side: 1, x: -6, z: -104, w: 40, d: 14, count: 220, facing: 0, flag: 'toyotomi', armor: 0x352c25, row: '大野', leaders: [], blocks: [{ name: '大野治長の先手' }, { name: '大野治長の本隊', lead: '大野治長' }, { name: '御宿政友の備', lead: '御宿政友' }], blockW: 14, blockMax: 22, ranks: 4, nobori: true },
    { key: 'haru', name: '大野治房の本隊（岡山口の北）', side: 1, x: 108, z: -42, w: 46, d: 14, count: 240, facing: 0, flag: 'toyotomi', armor: 0x352c25, row: '大野治房', leaders: [], blocks: [{ name: '大野治房の本隊', lead: '大野治房', onField: true }, { name: '新宮行朝の備', lead: '新宮行朝' }], blockW: 14, blockMax: 22, ranks: 4, nobori: true },
    { key: 'nanate', name: '七手組（城の前）', side: 1, x: 14, z: -168, w: 70, d: 14, count: 240, facing: 0, flag: 'toyotomi', armor: 0x352c25, row: '七手組', leaders: [], blocks: [{ name: '七手組 速水守久の備', lead: '速水守久' }, { name: '七手組 青木一重の備', lead: '青木一重' }], blockW: 14, blockMax: 22, ranks: 4, nobori: true },
    { key: 'hideyori', name: '豊臣秀頼の旗本（城の前）', side: 1, x: 32, z: -214, w: 80, d: 16, count: 300, facing: 0, flag: 'toyotomi', armor: 0x221f1c, row: '城の前', leaders: [], blocks: [{ name: '秀頼の旗本' }, { name: '秀頼の馬廻り' }, { name: '城の前の後備え' }], blockW: 15, blockMax: 24, ranks: 5, nobori: true },
  ] },
  // 真田丸（11/14 MB係三 K286 司令塔「四方を囲む徳川方の陣が写らない」）：noFake で k11/depth.js の軽い備は旗一本と名札だけになり、野に疎らな旗の列しか無かった。
  //   kaito 11/13 の包囲図（docs/fujin/k11_sanadamaru.md 末尾）の南の大名を、本物の塊と家の幟の林で置く。前田は本人（始め 16,112・北西向き）の左前 40m（始めの目に入る所。本人の道 x≈20 は空く）・井伊と松平忠直は西に城を背に一列・藤堂と伊達はその後ろ・秀忠は岡山。
  //   名札は depth.js の大名の名札（sonaeNames）が出すので、ここでは名のある武将を足さず、塊の名も戦の本物の組（井伊直孝の赤備え・松平忠直の越前勢・前田利光の旗本）と重ねない。本人の道（篠山 22,50・丸の正面 0,54・西の脇）は空ける
  // 11/29 09:55 UTC 真田丸の持ち主（K564）：携帯は本人の八十m 内の備が上限＋十二まで立ち、開戦〜①が 273（決めの 270 越え）→ 携帯だけ上乗せを −6（パソコンは tRoomPC 0 で今まで通り）
  k11_sanadamaru: { wideMap: (r) => KW11.fw(r.x, r.z), tRoom: -6, tRoomPC: 0, stayPut: true, keep: true, idleFar: true, rows: [
    { key: 'maeda', name: '前田利常の本隊', side: 0, x: -24, z: 78, w: 40, d: 14, count: 300, facing: S, flag: 'maeda', armor: 0x2e2a26, row: '前田 本隊', leaders: [], blocks: [{ name: '前田の旗本 一の手', flag: 'maeda' }, { name: '前田の二の手', flag: 'maeda' }, { name: '前田の三の手', flag: 'maeda' }], blockW: 14, blockMax: 28, ranks: 4, nobori: true },
    { key: 'ii', name: '井伊直孝の備', side: 0, x: -100, z: 48, w: 34, d: 14, count: 240, facing: S, flag: 'ii', armor: 0x8e1f16, row: '井伊', leaders: [], blocks: [{ name: '井伊の赤備え 一の手', flag: 'ii' }, { name: '井伊の二の手', flag: 'ii' }], blockW: 14, blockMax: 28, ranks: 4, nobori: true },
    { key: 'echizen', name: '松平忠直の越前勢', side: 0, x: -150, z: 42, w: 46, d: 14, count: 300, facing: S, flag: 'tokugawa', armor: 0x2e2a26, row: '松平忠直', leaders: [], blocks: [{ name: '越前勢の一の手', flag: 'tokugawa' }, { name: '越前勢の二の手', flag: 'tokugawa' }, { name: '越前勢の三の手', flag: 'tokugawa' }], blockW: 14, blockMax: 28, ranks: 4, nobori: true },
    { key: 'todo', name: '藤堂高虎の備', side: 0, x: -150, z: 104, w: 34, d: 12, count: 220, facing: S, flag: 'todo', armor: 0x2e2a26, row: '藤堂', leaders: [], blocks: [{ name: '藤堂高虎の旗本', flag: 'todo' }, { name: '藤堂の二の手', flag: 'todo' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true },
    { key: 'date', name: '伊達政宗の備', side: 0, x: -196, z: 122, w: 40, d: 14, count: 300, facing: S, flag: 'date', armor: 0x1a1a22, row: '伊達', leaders: [], blocks: [{ name: '伊達政宗の旗本', flag: 'date' }, { name: '片倉重長の備', flag: 'date' }, { name: '伊達の三の手', flag: 'date' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true },
    { key: 'asano', name: '浅野長晟の備', side: 0, x: -200, z: 62, w: 30, d: 12, count: 200, facing: S, flag: 'asano', armor: 0x2e2a26, row: '浅野', leaders: [], blocks: [{ name: '浅野長晟の備', flag: 'asano' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true },
    { key: 'sakakibara', name: '榊原康勝・松倉重政の備', side: 0, x: -34, z: 134, w: 40, d: 12, count: 220, facing: S, flag: 'sakakibara', armor: 0x2e2a26, row: '榊原・松倉', leaders: [], blocks: [{ name: '榊原康勝の備', flag: 'sakakibara' }, { name: '松倉重政の備', flag: 'tokugawa' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true },
    { key: 'sakai', name: '酒井家次・南部利直の備（東）', side: 0, x: 120, z: 140, w: 40, d: 12, count: 220, facing: S, flag: 'tokugawa', armor: 0x2e2a26, row: '東', leaders: [], blocks: [{ name: '酒井家次の備', flag: 'tokugawa' }, { name: '南部利直の備', flag: 'tokugawa' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true },
    { key: 'hidetada', name: '徳川秀忠の本陣（岡山）', side: 0, x: 186, z: 226, w: 50, d: 16, count: 300, facing: S, flag: 'tokugawa', armor: 0x2e2a26, row: '岡山', leaders: [], blocks: [{ name: '徳川秀忠の旗本', flag: 'tokugawa' }, { name: '秀忠の馬廻り', flag: 'tokugawa' }, { name: '秀忠の後備え', flag: 'tokugawa' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true },
    // 11/19 iMac army-13（kaito「天王寺レベルの軍勢」・真田丸）：兵の比（徳川 数万・真田方 惣構の内 数千）。丸の塀・撃ってくる所は前のまま。篠山の東の徳川の後備えと、惣構の堀（z−92）の北の豊臣の備。持ち場で待つだけ
    blk('smT1', '徳川の寄せ手の後備え 1', 0, 70, 70, 3, S, 'tokugawa', '徳川 篠山の東', { noEngage: true }),
    blk('smT2', '徳川の寄せ手の後備え 2', 0, 70, 90, 3, S, 'tokugawa', '徳川 篠山の東', { noEngage: true }),
    blk('smT3', '徳川の寄せ手の後備え 3', 0, 110, 70, 3, S, 'tokugawa', '徳川 篠山の東', { noEngage: true }),
    blk('smT4', '徳川の寄せ手の後備え 4', 0, 110, 90, 3, S, 'tokugawa', '徳川 篠山の東', { noEngage: true }),
    // K442（kaito 11/20「真田丸これくらいを考えてる」・目標の画 docs/kaito_refs_all/20261120/sanadamaru_goal.jpg：堀の前の野に寄せ手が何千と詰める）：
    //   丸の正面の左右の野（外の柵から二十m 余り外）に、前田・越前の寄せの塊を肩の触れる厚さで。本人の道（篠山 22,50 → 正面の柵 0,6・西へ回る柵の外の帯）は空ける。
    //   始めは前田の本陣の左右（z 140〜170・本人の道と段の外）で待ち、城内の爆発（blast）で空堀へ駆け込む（丸の前の野に始めから立てると act bot が正面・西の脇で三度失敗した）。丸を向いて持ち場で待つ（noEngage）・名のある武将の横へ付け直さない（fixedPos。付け直すと篠山の南 z130〜156 へ寄せられ、丸の前が空いた）。携帯は idleFar（idle_far.js）で本人から遠い間は休ませる
    blk('smF1', '前田の寄せ手 正面の左', 0, -60, 150, 3, S, 'maeda', '前田 丸の前', { deep: true, fixedPos: true, stay: true }),
    blk('smF2', '前田の寄せ手 正面の左奥', 0, -60, 168, 3, S, 'maeda', '前田 丸の前', { deep: true, fixedPos: true, stay: true }),
    blk('smF3', '越前勢の寄せ手 西の野', 0, -104, 140, 3, S, 'tokugawa', '越前 丸の西の前', { deep: true, fixedPos: true, stay: true }),
    blk('smF4', '前田の寄せ手 正面の右', 0, 64, 150, 3, S, 'maeda', '前田 丸の前', { deep: true, fixedPos: true, stay: true }),
    blk('smF5', '前田の寄せ手 正面の右奥', 0, 64, 168, 3, S, 'maeda', '前田 丸の前', { deep: true, fixedPos: true, stay: true }),
    blk('smO1', '真田丸 惣構の備 1', 1, -110, -116, 3, 0, 'sanada', '豊臣 惣構の内', { far: true }),
    // K485（kaito 11/20「兵が出丸の後ろ（大坂城の側）に詰まっていて、出丸の中の兵が攻撃に出ていない」）：丸の真後ろの二つの備を丸の内の後ろの平場（塀の内）へ入れ、
    //   丸の内で構えて待つ（11/21 act bot：寄る敵と戦わせると口から外の帯へ出て③の本人を斬った）。真後ろの奥の二つ（6・7）は惣構の西の端へ寄せ、丸の後ろに兵の塊を残さない
    blk('smO2', '真田丸 惣構の備 2', 1, -14, -62, 1, 0, 'sanada', '豊臣 真田丸の内'),
    blk('smO3', '真田丸 惣構の備 3', 1, 14, -62, 1, 0, 'sanada', '豊臣 真田丸の内'),
    blk('smO4', '真田丸 惣構の備 4', 1, 110, -116, 3, 0, 'sanada', '豊臣 惣構の内', { far: true }),
    blk('smO5', '真田丸 惣構の備 5', 1, -110, -136, 3, 0, 'sanada', '豊臣 惣構の内', { far: true }),
    blk('smO6', '真田丸 惣構の備 6', 1, -170, -116, 3, 0, 'sanada', '豊臣 惣構の内', { far: true }),
    blk('smO7', '真田丸 惣構の備 7', 1, -170, -136, 3, 0, 'sanada', '豊臣 惣構の内', { far: true }),
    blk('smO8', '真田丸 惣構の備 8', 1, 110, -136, 3, 0, 'sanada', '豊臣 惣構の内', { far: true }),
  ] },
  // 第二次上田（11/14 MB係三 K297 司令塔「前半の戦の布陣を厚い塊に」）：noFake で b_k05_ueda.js の染屋台の尾根の諸隊と神川の向こうの後詰（addDistantArmy・計八つ）が空になり、
  //   徳川三万八千の輪が旗と陣幕だけだった。同じ所に本物の塊と家の幟の林（本多・有馬の酢漿草・大久保の上り藤・榊原の源氏車・山内の柏）。西向き（城へ）。本人の始め 92,-52 と退く先の本陣の前 80m は空く
  //   11/17 クラウド kaito2：携帯で塊が五〜九人と薄く、神川の向こうが白い幟の格子に見えた（220秒・n-allgate の検品）→ deep で肩の触れる厚い塊に（天王寺と同じ）
  // 11/19 係（army-11・kaito「天王寺レベルの軍勢」・60秒の本物 743→千八百以上）：秀忠軍三万八千のうち、城を囲む手（北の田の奥・北の林の東・神川の東の岸・城の南の野）に家ごとの塊（blk）を足す。
  //   真田（二千五百）は城の北と西の外に塊。大手門・城下の道（x 22〜92）・誘いの退き道と林（x 20〜75, z −66〜−120）・尼ヶ淵（z 22〜48）・神川の浅瀬（112,0）と中山道の道（132〜150, 4〜92）は空ける
  // 11/30 stall_kick 係 Mac（K659）：携帯は上限の二十人手前で表の備を立て止める（room 0 だと神川の東・後詰の備が十二人ずつ上限まで立ち、b_k05_ueda.js の外しが追いつかず 45・215秒に 270〜276）。パソコンは今まで通り
  k05_ueda: { wideMap: (r, k) => ({ x: r.x > 100 ? 100 + (r.x - 100) * k : r.x < -40 ? -40 + (r.x + 40) * k : r.x, z: r.z }),   // 12/09 クラウドす K834：b_k05_ueda.js の wx と同じ
    tRoom: -20, tRoomPC: 0, keep: true, deep: true, lazy: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
  // 11/28 クラウド 上田の持ち主（歴史好き bot 135秒「棒立ち」本多の後詰 二の手[attack]3）：神川の向こうの後詰三つは K456 の付け直し（attachRows）で同じ家の
  //   本多忠政・大久保の先手に付き、北の田 (41,-61) に五〜六人で立って大手門前まで連れられ立った。史実も後詰は神川の東に控えた＝fixedPos で表の持ち場のまま（段7の行軍は b_k05_ueda.js が名で起こす）
    { key: 'okuboB', name: '大久保忠隣の後詰', side: 0, x: 124, z: -64, w: 20, d: 10, count: 150, facing: -S / 2, flag: 'okubo', armor: 0x2e2a26, row: '神川の向こう', leaders: [], blocks: [{ name: '大久保の後詰 一の手', flag: 'okubo' }, { name: '大久保の後詰 二の手', flag: 'okubo' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, fixedPos: true },
    { key: 'hondaB', name: '本多忠政の後詰', side: 0, x: 126, z: -22, w: 20, d: 10, count: 170, facing: -S / 2, flag: 'honda', armor: 0x2e2a26, row: '神川の向こう', leaders: [], blocks: [{ name: '本多の後詰 一の手', flag: 'honda' }, { name: '本多の後詰 二の手', flag: 'honda' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, fixedPos: true },
    { key: 'yamauchiB', name: '山内一豊の後詰', side: 0, x: 128, z: 22, w: 20, d: 10, count: 130, facing: -S / 2, flag: 'kashiwa', armor: 0x2e2a26, row: '神川の向こう', leaders: [], blocks: [{ name: '山内の後詰', flag: 'kashiwa' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, fixedPos: true },
  // 11/28 19:15 クラウド 上田の持ち主（歴史好き --mobile 120秒「棒立ち」染屋台の大久保 一の手・二の手[attack]）：染屋台の五つも付け直しで先手の武将に付き、北の田へ連れられ立った。秀忠の本陣の染屋台に控えたまま（fixedPos・stay。行軍の段に遠くの抜き書きで一点に重ならない）
    // 11/29 00:55 クラウド 上田の持ち主（歴史好き --mobile 481秒「一点に重なる」染屋台の榊原 一の手[move]・act 436秒 染屋台の旗本 二の手 (223,10)）：fixedPos・stay でも、本人が百二十歩より離れると共通のついて来る手（fujin_place.js の②）が本人の五十五歩後ろへ歩かせ、尾根を下りて一点に重なった。控えの備は stayPut で持ち場に留める
    { key: 'someHonda', name: '染屋台の本多康重', side: 0, x: 244, z: -40, w: 24, d: 12, count: 220, facing: -S / 2, flag: 'honda', armor: 0x2e2a26, row: '染屋台', leaders: [], blocks: [{ name: '染屋台の本多 一の手', flag: 'honda' }, { name: '染屋台の本多 二の手', flag: 'honda' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, fixedPos: true, stay: true, stayPut: true },
    { key: 'someArima', name: '染屋台の有馬豊氏', side: 0, x: 250, z: 34, w: 24, d: 12, count: 200, facing: -S / 2, flag: 'katabami', armor: 0x2e2a26, row: '染屋台', leaders: [], blocks: [{ name: '染屋台の有馬 一の手', flag: 'katabami' }, { name: '染屋台の有馬 二の手', flag: 'katabami' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, fixedPos: true, stay: true, stayPut: true },
    { key: 'someHidetada', name: '染屋台の秀忠の旗本', side: 0, x: 256, z: -4, w: 24, d: 12, count: 240, facing: -S / 2, flag: 'tokugawa', armor: 0x2e2a26, row: '染屋台', leaders: [], blocks: [{ name: '染屋台の旗本 一の手', flag: 'tokugawa' }, { name: '染屋台の旗本 二の手', flag: 'tokugawa' }, { name: '染屋台の旗本 三の手', flag: 'tokugawa' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, fixedPos: true, stay: true, stayPut: true },
    { key: 'someOkubo', name: '染屋台の大久保', side: 0, x: 236, z: -74, w: 24, d: 12, count: 160, facing: -S / 2, flag: 'okubo', armor: 0x2e2a26, row: '染屋台', leaders: [], blocks: [{ name: '染屋台の大久保 一の手', flag: 'okubo' }, { name: '染屋台の大久保 二の手', flag: 'okubo' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, fixedPos: true, stay: true, stayPut: true },
    { key: 'someSakakibara', name: '染屋台の榊原康政', side: 0, x: 240, z: 70, w: 24, d: 12, count: 160, facing: -S / 2, flag: 'sakakibara', armor: 0x2e2a26, row: '染屋台', leaders: [], blocks: [{ name: '染屋台の榊原 一の手', flag: 'sakakibara' }, { name: '染屋台の榊原 二の手', flag: 'sakakibara' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, fixedPos: true, stay: true, stayPut: true },
    // 11/28 19:40 クラウド 上田の持ち主（歴史好き --mobile 215秒「棒立ち」北の田の奥の徳川勢 西 一[move]4）：北の奥の二つも付け直しで門前へ連れられ立った。北の奥に控えたまま（fixedPos・stay）
    blk('ueA', '北の田の奥の徳川勢 西', 0, 95, -135, 3, 0, 'tokugawa', '徳川 北の奥', { fixedPos: true, stay: true, stayPut: true }),
    blk('ueB', '北の田の奥の徳川勢 東', 0, 145, -140, 3, 0, 'tokugawa', '徳川 北の奥', { fixedPos: true, stay: true, stayPut: true }),
    // 11/28 19:25 クラウド 上田の持ち主（歴史好き --mobile 125・145秒「棒立ち」神川の東の北の備[attack/move]）：神川の東の三つも付け直しで門前へ連れられ立った。川の東に控えたまま（fixedPos・stay）
    blk('ueC', '神川の東の北の備', 0, 150, -100, 3, -S / 2, 'honda', '徳川 神川の東', { fixedPos: true, stay: true, stayPut: true }),
    blk('ueD', '神川の東の旗本の北', 0, 175, -72, 3, -S / 2, 'tokugawa', '徳川 神川の東', { fixedPos: true, stay: true, stayPut: true }),
    blk('ueE', '染屋台の南の備', 0, 192, 52, 3, -S / 2, 'sakakibara', '徳川 神川の東', { fixedPos: true, stay: true, stayPut: true }),
    // 11/28 20:08 クラウド 上田の持ち主（歴史好き --mobile 195秒「棒立ち」城の北を囲む備 二[move]4）：城を囲む四つも付け直しで門前へ連れられ立った。囲みの持ち場に控えたまま（fixedPos・stay）
    blk('ueF', '城の南の野の備 西', 0, 30, 85, 3, S, 'tokugawa', '徳川 城の南', { fixedPos: true, stay: true, stayPut: true }),
    blk('ueG', '城の南の野の備 東', 0, 85, 98, 3, S, 'honda', '徳川 城の南', { fixedPos: true, stay: true, stayPut: true }),
    blk('ueH', '城の北を囲む備', 0, -5, -100, 3, 0, 'okubo', '徳川 城の北', { fixedPos: true, stay: true, stayPut: true }),
    blk('ueI', '城の北西を囲む備', 0, -65, -85, 3, 0, 'tokugawa', '徳川 城の北', { fixedPos: true, stay: true, stayPut: true }),
    // 11/28 22:00 クラウド 上田の持ち主（歴史好き --mobile 191秒「一点に重なる」真田の城の西の備 一[attack]6 が城の西の塀の外 (-25,-33) で止まった）：城の外の真田の三つの備も持ち場に留める（昌幸は城から出ない・AT3）
    blk('ueS1', '真田の城の北の備', 1, -40, -95, 2, 0, 'sanada1600', '真田 城の北', { fixedPos: true, stay: true }),
    blk('ueS2', '真田の城の西の備', 1, -95, -40, 2, -S / 2, 'sanada1600', '真田 城の西', { fixedPos: true, stay: true }),
    blk('ueS3', '真田の尼ヶ淵の上の備', 1, -45, 10, 2, S, 'sanada1600', '真田 尼ヶ淵の上', { fixedPos: true, stay: true }),
  ] },
  // 河田・米野（docs/fujin/k02_kawada.md：河田の手およそ一万八千・岐阜方 米野と奥の後詰）11/19 係 army-11（天王寺レベルの軍勢・60秒の本物 233→千八百以上）：
  //   木曽川は z −16〜26（x −60 で）・中洲 (−56,4)。南岸（東軍）は進む道（x −80〜−40）・池田の本陣（−24,135）・山内（80,46）を空けて東西に家ごとの塊、
  //   北岸（岐阜方）は柵の口（−60,−48）・米野の道（−84,−60〜−140,−68）・新加納の道（−84,−166）を空けて東と奥に塊。持ち場で待つだけ・勝ち負けの組に入らない
  //   11/21 クラウド k365-cloud-09（act bot 3本に2本が新加納の砦で「岐阜方の旗本の後ろ」の侍に倒れた＝表の備が fujin_wake で起きて砦の段へ寄せた）：岐阜方の表の備は noEngage を書いて持ち場で待たせる（伏見と同じ）
  // 12/05 クラウド k02 持ち主（K659）：mem_budget 300 --mobile 描かずで本物の兵の山 266（35〜80秒に 252〜266＞上限250・表の備の keepReal が百二十人余り）→携帯だけ表の空きを二十引く（パソコンは tRoomPC 0＝今まで通り）
  k02_kawada: { tRoom: -20, tRoomPC: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('kaS1', '浅野幸長の後ろの備', 0, -150, 70, 3, S, 'asano', '東軍 南岸 西'),
    blk('kaS2', '池田長吉の後ろの備', 0, -120, 112, 3, S, 'ageha', '東軍 南岸 西'),
    blk('kaS3', '一柳直盛の後ろの備', 0, -175, 140, 3, S, 'kuginuki', '東軍 南岸 西', { far: true, tLazy: true }),
    blk('kaS4', '山内一豊の二陣', 0, 20, 90, 3, S, 'kashiwa', '東軍 南岸 東'),
    blk('kaS5', '池田の二陣', 0, 62, 122, 3, S, 'ageha', '東軍 南岸 東'),
    blk('kaS6', '池田の三陣 西', 0, -100, 160, 3, S, 'ageha', '東軍 南岸 奥'),
    blk('kaS7', '池田の三陣 東', 0, 10, 165, 3, S, 'ageha', '東軍 南岸 奥'),
    blk('kaS8', '浅野の二の備', 0, 115, 100, 3, S, 'asano', '東軍 南岸 東', { far: true, tLazy: true }),
    blk('kaN1', '織田秀信方の北岸の備 東', 1, 0, -70, 3, 0, 'oda', '岐阜方 北岸', { noEngage: true }),
    blk('kaN2', '織田秀信方の北岸の備 東奥', 1, 30, -112, 3, 0, 'oda', '岐阜方 北岸', { noEngage: true }),
    blk('kaN3', '岐阜方の後詰', 1, -20, -142, 3, 0, 'oda', '岐阜方 後詰', { far: true, tLazy: true, noEngage: true }),
    blk('kaN4', '百々綱家の後ろの備', 1, -172, -108, 3, 0, 'oda', '岐阜方 米野', { far: true, tLazy: true, noEngage: true }),
    blk('kaN5', '米野の西の備', 1, -205, -58, 3, 0, 'oda', '岐阜方 米野', { far: true, tLazy: true, noEngage: true }),
    blk('kaN6', '東の浅瀬の後ろの備', 1, 45, -38, 3, 0, 'oda', '岐阜方 北岸', { noEngage: true }),
    blk('kaN7', '岐阜方の旗本の後ろ', 1, -55, -125, 3, 0, 'oda', '岐阜方 後詰', { noEngage: true }),
  ] },
  // 岐阜城（docs/fujin/k03_gifu.md：東軍およそ三万四千・城方六千五百）11/19 係 army-11（天王寺レベルの軍勢・60秒の本物 257→千八百以上）：
  //   金華山は東（本丸 (2,0)）・西の麓に城下と居館。東軍は城下の西の田（本陣 −214,10・先手 −184,3）の北・南・奥に家ごとの塊（東＝S/2 を向く）、
  //   城方は城下の北と南の外れ・居館の北と南・二の丸と上台所の脇に塊。寄せの道（x −210〜−132, z −8〜10）・百曲り・七曲り・長良川（z −146 より北）は空ける。持ち場で待つだけ・勝ち負けの組に入らない
  // 11/28 クラウド 岐阜城の持ち主（K582 携帯の act bot 6本に2本：百々綱家の居館の北・南の備の分かれ「一」「二」が本丸の東 (12,0) で一点に重なり20秒・段5で本人が百々の北の備に囲まれ倒れた）：
  //   城方の行が K456 で名の合う百々綱家・木造長政に付け直され、崩れた将が本丸の裏門の外 (40,6) へ退くのに付いて本丸の東の口の塀に詰まり、段5の本丸の門前へも来ていた。
  //   noAttach [1]＝城方は布陣図の持ち場（城下・居館・二の丸・上台所の脇）のまま。advSides [1]＝斬り合いへは前へ出す（今まで通り）
  // 11/30 クラウドす（K659）：携帯の描かずの一秒ごとの数え（_k659_d11_sec 300 --scn=tokugawa --mobile）で開戦1〜2秒 256・17秒 253＞上限250（本人の八十m 内の池田・浅野・細川の備が上限＋12 まで立ち、行軍の列と供が重なる）→ 携帯だけ表の空きを十四引く（パソコンは tRoomPC 0＝今まで通り・見た目は変えない）
  // 12/12 17 UTC クラウドさ（重さ・spawn_scan 描かず iPhone 見なし）：開戦0〜2秒に布陣の備 24人・10人×4・6〜9人を一コマで組む（10〜49ms・0秒の一コマ 544ms）→ 携帯は開戦から一コマ二人ずつ（?apx k1212tqf0 で前）
  k03_gifu: { tQueueFrom: 0, wideMap: (r) => GB03.fw(r.x, r.z), tRoom: -14, tRoomPC: 0, noAttach: [1], advSides: [1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('giE1', '池田の二の備', 0, -255, -70, 3, S / 2, 'ageha', '東軍 城下の西'),
    blk('giE2', '井伊直政の備', 0, -300, -20, 3, S / 2, 'tokugawa', '東軍 城下の西', { far: true, tLazy: true }),
    blk('giE3', '本多忠勝の備', 0, -292, 60, 3, S / 2, 'honda', '東軍 城下の西', { far: true, tLazy: true }),
    blk('giE4', '池田の三の備', 0, -255, 100, 3, S / 2, 'ageha', '東軍 城下の西'),
    blk('giE5', '加藤嘉明の備', 0, -215, -85, 3, S / 2, 'tokugawa', '東軍 城下の北'),
    blk('giE6', '細川忠興の備', 0, -215, 72, 3, S / 2, 'kuyo', '東軍 城下の南'),
    blk('giE7', '京極高知の備', 0, -172, -72, 3, S / 2, 'kyogoku', '東軍 城下の北'),
    blk('giE8', '浅野幸長の備', 0, -172, 85, 3, S / 2, 'asano', '東軍 城下の南'),
    // 11/28 クラウド 岐阜城の持ち主（携帯の act bot 3本に1本：K456 の付け直しで浅野幸長に付いた「浅野の二の備 一」が城下の道 (-189,9) で行き先 (-180,6) の九歩手前に二十秒止まった）：
    //   布陣図どおり瑞龍寺山の麓の持ち場に置いたまま付け直さない（fixedPos）
    blk('giE9', '浅野の二の備', 0, -242, 140, 3, S / 2, 'asano', '東軍 瑞龍寺山の麓', { far: true, tLazy: true, fixedPos: true }),
    blk('giW1', '津田藤三郎の城下の備 北', 1, -158, -52, 3, -S / 2, 'nobukatsu', '城方 城下'),
    blk('giW2', '津田藤三郎の城下の備 南', 1, -158, 52, 3, -S / 2, 'nobukatsu', '城方 城下'),
    blk('giW3', '百々綱家の居館の北の備', 1, -122, -50, 3, -S / 2, 'nobukatsu', '城方 居館'),
    blk('giW4', '百々綱家の居館の南の備', 1, -122, 48, 3, -S / 2, 'nobukatsu', '城方 居館'),
    blk('giW5', '木造長政の二の丸の北の備', 1, -64, -42, 3, -S / 2, 'nobukatsu', '城方 二の丸'),
    blk('giW6', '木造長政の二の丸の南の備', 1, -64, 42, 3, -S / 2, 'nobukatsu', '城方 二の丸'),
    blk('giW7', '織田秀信の上台所の備', 1, -26, 40, 3, -S / 2, 'nobukatsu', '城方 上台所'),
  ] },
  // 11/22 クラウド 木津川口（徳川編）の持ち主（_k08_s3probe：豊臣の外の備が K456 で砦の内の将の脇＝大手門の前へ付け直され、③で竹束の陰の本人の十五歩内に三十〜百人）：
  //   noAttach [1]＝豊臣の砦の外・北の後詰・博労淵の備は布陣図の持ち場（塀の外の東西・北の奥）のまま
  // 11/28 21:55 UTC クラウド 木津川口（徳川編）の持ち主（K564）：携帯の描かずの数えで始めの四十秒が 259〜266（近い備は上限＋12 まで立つ）→ 携帯だけ上乗せを −12（近い備も上限の内）。パソコンは今まで通り
  // 12/09 クラウドさ K834：WIDE_IDS で広げる時は砦（実寸）の外だけを倍に（k08/wide.js の kzMap）
  // 12/12 09:00 UTC クラウド 木津川口（徳川編）の持ち主（重さ・_f19 描かず iPhone 見なし）：16〜19秒に立つ池田の遊撃・家康の本陣・森の西の衆（10〜11人）を一コマで組み 66〜103ms → 携帯は5秒から一コマ二人ずつ（tQueueFrom・数と並びは同じ）
  k08_osaka_kizu: { tQueueFrom: 5, wideMap: (r, k) => kzMap(k, r.x, r.z), tRoom: -12, tRoomPC: 0, noAttach: [1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, rows: [
    blk('kzA1', '蜂須賀の先手の備 西', 0, -60, 150, 3, S, 'hachisuka', '徳川 入り江の南'),
    blk('kzA2', '蜂須賀の先手の備 東', 0, 60, 150, 3, S, 'hachisuka', '徳川 入り江の南'),
    blk('kzA3', '蜂須賀の二陣の備', 0, -4, 170, 3, S, 'hachisuka', '徳川 本陣の前'),
    blk('kzA4', '浅野長晟の搦手の備 一', 0, 110, 120, 3, S, 'asano', '徳川 東'),
    blk('kzA5', '浅野長晟の搦手の備 二', 0, 150, 90, 3, S, 'asano', '徳川 東'),
    blk('kzA6', '池田忠雄の遊撃の備 一', 0, -110, 120, 3, S, 'tokugawa', '徳川 西'),
    blk('kzA7', '池田忠雄の遊撃の備 二', 0, -150, 90, 3, S, 'tokugawa', '徳川 西'),
    blk('kzA8', '蜂須賀の本陣の脇備', 0, -4, 205, 3, S, 'hachisuka', '徳川 本陣の後ろ', { far: true }),
    blk('kzE1', '明石全延の砦の外の備 西', 1, -70, -40, 3, 0, 'toyotomi', '豊臣 砦の西'),
    blk('kzE2', '明石全延の砦の外の備 東', 1, 70, -40, 3, 0, 'toyotomi', '豊臣 砦の東'),
    blk('kzE3', '薄田兼相の博労淵の備 一', 1, -40, -110, 3, 0, 'toyotomi', '豊臣 博労淵'),
    blk('kzE4', '薄田兼相の博労淵の備 二', 1, 40, -110, 3, 0, 'toyotomi', '豊臣 博労淵'),
    blk('kzE5', '砦の北の後詰 一', 1, -90, -90, 3, 0, 'toyotomi', '豊臣 砦の北'),
    blk('kzE6', '砦の北の後詰 二', 1, 90, -90, 3, 0, 'toyotomi', '豊臣 砦の北'),
  ] },
  // 11/28 クラウド 岩石城の持ち主（K564）：携帯の描かずの数えで本物の兵の山 288〜290（上限 250）。始めの筋書きの兵（蒲生・前田・城兵）だけで二百八十を越えるので、布陣の後ろの備は上限より四十手前で置くのを止める
  // 12/09 クラウドす K834：WIDE_IDS で広げる時は山と大手の坂の外（麓）だけ倍（t07_ganjaku/wide.js の GW）
  t07_ganjaku: { wideMap: (r) => GW07(r), tRoom: -40, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, rows: [
    // 11/20 K457 cloud-08（上からの図 200秒：本人が門 (-56,67) で戦う間、蒲生の塊が全部出だしの坂の下に残った）：
    //   蒲生の先手の二つは段に合わせて大手の坂を上り（段1 坂の中ほど・段3 坂の木戸の下・段4 門の前）、寄る敵と斬り合う（blkF）。fixedPos：K456 の武将への付け直し（attachRows は付けた行の moves を消す）から外す
    blkF('gjA1', '蒲生氏郷の大手の先手 一', 0, -196, 190, 3, S + 0.6, 'gamo', '豊臣 大手の坂の下', { fixedPos: true, moves: [
      { when: (rt) => (rt.flags.stage || 0) >= 1, x: -140, z: 130, facing: S + 0.6, speed: 3.2 },
      { when: (rt) => (rt.flags.stage || 0) >= 3, x: -104, z: 104, facing: S + 0.6, speed: 3.2 },
      { when: (rt) => (rt.flags.stage || 0) >= 4, x: -74, z: 76, facing: S + 0.6, speed: 3.2 }] }),   // 段5で二の丸へ入れた回に act bot が1080秒で時切れ（熊井が本人へ来ない。この直しの無い今の main でも act は2勝2倒れなので元は別かも）。用心で門の前まで
    blkF('gjA2', '蒲生氏郷の大手の先手 二', 0, -240, 140, 3, S + 0.6, 'gamo', '豊臣 大手の坂の下', { fixedPos: true, moves: [
      { when: (rt) => (rt.flags.stage || 0) >= 2, x: -170, z: 150, facing: S + 0.6, speed: 3.2 },
      { when: (rt) => (rt.flags.stage || 0) >= 4, x: -122, z: 118, facing: S + 0.6, speed: 3.2 }] }),
    blk('gjA3', '蒲生の手の後ろ', 0, -236, 100, 3, S + 0.6, 'gamo', '豊臣 大手の後ろ'),
    blk('gjA4', '前田利勝の搦手の備 一', 0, -170, 228, 3, S, 'maeda', '豊臣 搦手'),
    blk('gjA5', '前田利勝の搦手の備 二', 0, -130, 210, 3, S, 'maeda', '豊臣 搦手'),
    blk('gjA6', '羽柴秀勝の本陣の備', 0, -214, 214, 3, S, 'toyotomi', '豊臣 本陣'),
    // 11/21 K582 クラウド持ち主（act bot 2回とも「豊臣の後ろの備 二 一」が蒲生の陣幕の脇 (-185,170) で十六〜二十八組重なって止まった・「一 三」は (-259,211) へ歩き続けた）：
    //   付け直しで秀勝の本陣と蒲生の陣幕の間（本人の進軍の道の脇）へ寄せられていた→付け直さず布陣図の後ろの備の場所に立て、後詰として持ち場で待つ（fixedPos・noEngage。坂へ二百六十人が寄せると門の段の釣り合いが崩れる）
    blk('gjA7', '豊臣の後ろの備 一', 0, -118, 206, 3, S, 'toyotomi', '豊臣 後ろの備', { fixedPos: true, noEngage: true }),
    blk('gjA8', '豊臣の後ろの備 二', 0, -92, 228, 3, S, 'toyotomi', '豊臣 後ろの備', { far: true, fixedPos: true, noEngage: true }),
    blk('gjA9', '東の尾根の羽柴勢', 0, 54, 80, 3, S, 'toyotomi', '豊臣 東の尾根'),
    blk('gjE1', '芥田悪六兵衛の坂の守り', 1, -110, 110, 3, -S / 2, 'akizuki', '秋月 坂'),
    blk('gjE2', '二の丸の城兵 一', 1, -40, 30, 3, -S / 2, 'akizuki', '秋月 二の丸'),
    blk('gjE3', '二の丸の城兵 二', 1, -10, 50, 3, -S / 2, 'akizuki', '秋月 二の丸'),
    blk('gjE4', '熊井越中守の本丸の備', 1, 20, -20, 3, -S / 2, 'akizuki', '秋月 本丸'),
    // 11/21 K582 クラウド：尾根の塀の守りは持ち場の塀で待つ（_neHold）。段で起こすと東の尾根から百十m 下りて二の丸の本人へ寄り、一太刀38で倒した（act bot 254秒）
    // 11/21 10:20 K582 クラウド持ち主（act bot 携帯の見なし 272秒 倒れ・段3で二の丸の門 (-58,68) の本人を西の尾根の塀の守り 二 が四太刀）：
    //   塊の行は近くの武将の横へ付け直され（fujin_place の付け直し）、尾根の塀の守りが門の前・本丸の脇に立ってから綱で百m の持ち場へ戦の中を歩いていた→付け直さず尾根の塀に立てる（fixedPos）
    blk('gjE5', '東の尾根の塀の守り', 1, 80, 30, 3, -S / 2, 'akizuki', '秋月 東の尾根', { noEngage: true, fixedPos: true }),
    blk('gjE6', '西の尾根の塀の守り', 1, -90, -30, 3, -S / 2, 'akizuki', '秋月 西の尾根', { noEngage: true, fixedPos: true }),
  ] },
  // 一宮城（docs/fujin/t05_ichinomiya.md）11/20 クラウド：北の河原（z −255〜−130・川は z −100 より南）に羽柴勢の塊・東の大手の前と城山の斜面に長宗我部の塊。本丸・小倉丸・明神丸・水の手・坑道（x −110〜−60）は空ける。持ち場で待つだけ
  t05_ichinomiya: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, followR: 70, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('ic1', '蜂須賀正勝の備', 0, -80, -130, 3, 0, 'hachisuka', '羽柴勢 河原', K1211ICA),
    blk('ic2', '黒田官兵衛の備', 0, -35, -130, 3, 0, 'kuroda', '羽柴勢 河原', K1211ICA),
    blk('ic3', '蜂須賀家政の備', 0, 110, -130, 3, 0, 'hachisuka', '羽柴勢 河原', K1211ICA),
    blk('ic4', '羽柴の備 一', 0, 155, -130, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic5', '藤堂高虎の備', 0, -80, -215, 3, 0, 'todo', '羽柴勢 河原', K1211ICA),
    blk('ic6', '羽柴の備 二', 0, -35, -215, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic7', '増田長盛の備', 0, 10, -215, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic8', '羽柴の備 三', 0, 55, -215, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic9', '羽柴の備 四', 0, 100, -215, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic10', '羽柴の備 五', 0, 145, -215, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic11', '羽柴秀長の旗本の後備え 一', 0, -60, -255, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic12', '羽柴の備 六', 0, -15, -255, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic13', '羽柴の備 七', 0, 30, -255, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic14', '羽柴の備 八', 0, 75, -255, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic15', '羽柴の備 九', 0, 120, -255, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic16', '羽柴の備 十', 0, -80, -175, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic17', '羽柴の備 十一', 0, -35, -175, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic18', '羽柴の備 十二', 0, 110, -175, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic19', '羽柴の備 十三', 0, 155, -175, 3, 0, 'toyotomi', '羽柴勢 河原', K1211ICA),
    blk('ic20', '東の大手の備 一', 0, 150, -55, 3, 0, 'toyotomi', '羽柴勢 河原', { far: true, tLazy: true }),
    blk('ic21', '東の大手の備 二', 0, 195, -60, 3, 0, 'toyotomi', '羽柴勢 河原', { far: true, tLazy: true }),
    blk('ic22', '東の大手の備 三', 0, 240, -60, 3, 0, 'todo', '羽柴勢 河原', { far: true, tLazy: true }),
    blk('ie1', '長宗我部の城山の備 1', 1, 0, 45, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie2', '長宗我部の城山の備 2', 1, 45, 40, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie3', '長宗我部の城山の備 3', 1, 95, 75, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie4', '長宗我部の城山の備 4', 1, 100, 115, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie5', '長宗我部の城山の備 5', 1, 150, 95, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie6', '長宗我部の城山の備 6', 1, 160, 55, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie7', '長宗我部の城山の備 7', 1, -20, 150, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie8', '長宗我部の城山の備 8', 1, 30, 150, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie9', '長宗我部の城山の備 9', 1, -70, 130, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie10', '長宗我部の城山の備 10', 1, -120, 110, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie11', '長宗我部の城山の備 11', 1, 120, 140, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    // 11/28 18時 K582 クラウド一宮（act bot 1721 の 191秒：この備が城の武将の横へ付け直され、小倉丸の門の西の塀際 (-10,91) で五人一点に重なり止まった）：搦手の山道の脇の持ち場のまま（fixedPos）
    blk('ie12', '長宗我部の城山の備 12', 1, -30, 70, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, fixedPos: true, ...K1211IC }),
    blk('ie13', '長宗我部の城山の備 13', 1, 75, 20, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
    blk('ie14', '長宗我部の城山の備 14', 1, 125, 20, 3, S, 'chosokabe', '長宗我部 城山', { far: true, tLazy: true, noWide: true, ...K1211IC }),
  ] },
  // 今福（docs/fujin/k09_imafuku.md）11/20 クラウド：堤（z ±7）と二つの川（z ±25）は空け、堤の東の奥（x 190〜）に佐竹の後備え・大和川の南に上杉の鉄砲・鯰江川の北の今福村に豊臣の塊。持ち場で待つだけ
  k09_imafuku: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    // 11/21 K582 クラウド11（今福 act bot 221秒：佐竹の後備え 3 二が K466 の付き従いで佐竹の武将を追い、堤の脇の湿地 (-92,40) で重なり止まる）：布陣図の『後ろの厚み』どおり東の奥で待つ（stayPut）
    blk('if1', '佐竹の後備え 1', 0, 205, -14, 4, -S / 2, 'satake', '佐竹勢 堤の東', { fixedPos: true, stayPut: true }),
    blk('if2', '佐竹の後備え 2', 0, 205, 0, 4, -S / 2, 'satake', '佐竹勢 堤の東', { fixedPos: true, stayPut: true }),
    blk('if3', '佐竹の後備え 3', 0, 205, 14, 4, -S / 2, 'satake', '佐竹勢 堤の東', { fixedPos: true, stayPut: true }),
    blk('if4', '佐竹の後備え 4', 0, 260, -14, 4, -S / 2, 'satake', '佐竹勢 堤の東', { fixedPos: true, stayPut: true }),
    blk('if5', '佐竹の後備え 5', 0, 260, 0, 4, -S / 2, 'satake', '佐竹勢 堤の東', { fixedPos: true, stayPut: true }),
    blk('if6', '佐竹の後備え 6', 0, 260, 14, 4, -S / 2, 'satake', '佐竹勢 堤の東', { fixedPos: true, stayPut: true }),
    blk('if7', '佐竹の後備え 7', 0, 315, -14, 4, -S / 2, 'satake', '佐竹勢 堤の東', { far: true, tLazy: true, fixedPos: true, stayPut: true }),
    blk('if8', '佐竹の後備え 8', 0, 315, 0, 4, -S / 2, 'satake', '佐竹勢 堤の東', { far: true, tLazy: true, fixedPos: true, stayPut: true }),
    blk('if9', '佐竹の後備え 9', 0, 315, 14, 4, -S / 2, 'satake', '佐竹勢 堤の東', { far: true, tLazy: true, fixedPos: true, stayPut: true }),
    // 11/21 K582 クラウド11（今福 act bot 156・196・211秒：『上杉の鉄砲の備 1 二』が K466 の付き従い（fujin_place.js fujinMoves）で武将を追って川の北へ出て重なり止まる）：史実の上杉は川を渡らず中州から横撃。起こさず（noEngage）付いて行かず（stayPut）持ち場で待つ
    blk('iu1', '上杉の鉄砲の備 1', 0, 20, 62, 3, S, 'uesugi', '上杉勢 大和川の南', { far: true, tLazy: true, fixedPos: true, noEngage: true, stayPut: true }),
    blk('iu2', '上杉の鉄砲の備 2', 0, 65, 62, 3, S, 'uesugi', '上杉勢 大和川の南', { fixedPos: true, noEngage: true, stayPut: true }),
    blk('iu3', '上杉の鉄砲の備 3', 0, 110, 62, 3, S, 'uesugi', '上杉勢 大和川の南', { fixedPos: true, noEngage: true, stayPut: true }),
    blk('iu4', '上杉の鉄砲の備 4', 0, 155, 62, 3, S, 'uesugi', '上杉勢 大和川の南', { fixedPos: true, noEngage: true, stayPut: true }),
    blk('iu5', '上杉の鉄砲の備 5', 0, 200, 62, 3, S, 'uesugi', '上杉勢 大和川の南', { fixedPos: true, noEngage: true, stayPut: true }),
    // 12/19 10:50 UTC クラウド今福の持ち主（act bot --mobile 1042 の★★「豊臣の今福村の備 4 二 10人が (-97,-45) で一点に重なる」・0802 の備 3 一 (-69,-45) と同じ根）：
    //   POSLOG で、今福村の六つが 126 秒から堤の上 (-78,-1)〜(-109,0) へ寄せる下知（fixedPos でも共通の寄せが起こす）を受け、鯰江川（z −26）を渡れずに北の岸 z −45 で
    //   三百秒近く押し合って止まった（寄せの下知は all_out.js の既定の前進＝描かずの足跡で dest の書き手を取った）。今福村の備は川向こうで待つ＝上杉と同じく持ち場に留める（stayPut・histStay。?k1219ie=0 で前）
    blk('ie1', '豊臣の今福村の備 1', 1, -160, -62, 3, S, 'toyotomi', '豊臣方 今福村', { far: true, tLazy: true, fixedPos: true, ...K1219IE }),
    blk('ie2', '豊臣の今福村の備 2', 1, -115, -62, 3, S, 'toyotomi', '豊臣方 今福村', { far: true, tLazy: true, fixedPos: true, ...K1219IE }),
    blk('ie3', '豊臣の今福村の備 3', 1, -70, -62, 3, S, 'toyotomi', '豊臣方 今福村', { far: true, tLazy: true, fixedPos: true, ...K1219IE }),
    blk('ie4', '豊臣の今福村の備 4', 1, -25, -62, 3, S, 'toyotomi', '豊臣方 今福村', { far: true, tLazy: true, fixedPos: true, ...K1219IE }),
    blk('ie5', '豊臣の今福村の備 5', 1, 20, -62, 3, S, 'toyotomi', '豊臣方 今福村', { far: true, tLazy: true, fixedPos: true, ...K1219IE }),
    blk('ie6', '豊臣の今福村の備 6', 1, 65, -62, 3, S, 'toyotomi', '豊臣方 今福村', { far: true, tLazy: true, fixedPos: true, ...K1219IE }),
  ] },
  // 杭瀬川（docs/fujin/k04_kuisegawa.md：東軍の中村・有馬・福島・池田・家康の旗本／西軍の石田・宇喜多）11/19 係 army-11（天王寺レベルの軍勢・60秒の本物 239→千八百以上）：
  //   川の向きに回した座標（kq＝局所 x が赤坂の側）。東軍は渡る所・刈田・有馬の陣・福島と池田の軽い備（132,10・170,−50・165,100）の脇に、西軍は葦の原（−74〜−18, 22〜72）・左近の林（−60,−52）・包みの所（−18,2）から外れた西の奥に塊。
  //   局所の z −15〜15（x 0〜130）の刈田の道は空ける。持ち場で待つだけ・勝ち負けの組に入らない
  // 12/05 13:20 クラウド 杭瀬川の持ち主（K564：mem_budget --mobile の始まりの5〜15秒に 251〜256＝池田輝政の手の前 二が本人の近くで立って上限越え）：携帯は上限を越える近い行を立てずに待つ（tHard・三木・八尾若江と同じ）
  // 12/11 クラウドか（kaito_play_1211 30・天王寺の関所 12/08 点91→12/11 点25〜32）：12/09 K834 で表ごと 1.6倍に広げ、西軍の石田・宇喜多の備（局所 x −105〜−215）が
  //   伏兵の包み（RING＝局所 −18,2）から二百m の外へ遠のき、③の伏兵の間に本人の百m 内の敵 211→46・二百m 内 535→165 に痩せた（描かずの数え・?k824=k04_kuisegawa と比べ）。
  //   広げた野はそのまま、西軍の行だけは包みからの間を広げる前のまま（包みの所を倍に動かし、その周りに前と同じ間で置く）。東軍は共通の倍のまま。?k1211kq=0 で前
  // 12/11 クラウドか 二（上の残り「③で本人の百m 内の味方 37・斬り合い 4〜5」）：描かずの探り _k1211kq_probe.mjs で、③の間に本物の東軍は百m 内 32〜57・全部で 71〜95。
  //   岸に留める中村・有馬の後ろの備（kuE1・kuE2）は 1.6倍で包みから二百二十m・川から百m 東へ遠のき、本人が渡ると片付けられ（releaseFar）③に一人も居なかった
  //   →この二つも包みからの間を広げる前のまま（川の赤坂の側の岸・川から二十m 東。stayPut のまま刈田へは寄らない）。?k1211kq2=0 で前
  k04_kuisegawa: { ...(KQ1211 ? { wideMap: (r, k) => (r.side === 1 || KQ_BANK(r) ? { x: KQ_RING.x * k + (r.x - KQ_RING.x), z: KQ_RING.z * k + (r.z - KQ_RING.z) } : { x: r.x * k, z: r.z * k }) } : {}), gap: 1.5, pcCap: 2100, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], tHard: true, rows: [
    // 12/08 kaito「ギチギチしすぎ・もっと開かせていい・兵も少なくなる」：①の刈田で中村・有馬の後ろの備まで囮の十五人へ寄り、本人の二十m 内に味方五十八人がすし詰めになった。
    //   布陣図（docs/fujin/k04_kuisegawa.md）どおり後ろの備は赤坂の側の岸に留める（福島・池田と同じ stayPut）。?gap1208=0 で前
    kq('kuE1', '中村勢の後ろの備', 0, 108, -52, 3, -S / 2, 'toyotomi', '東軍 赤坂の側', GAP1208 ? { fixedPos: true, stay: true, stayPut: true } : {}),
    kq('kuE2', '有馬の後ろの備', 0, 108, 48, 3, -S / 2, 'kuki', '東軍 赤坂の側', GAP1208 ? { fixedPos: true, stay: true, stayPut: true } : {}),
    // 12/05 クラウド 杭瀬川の持ち主（act bot --mobile 1059 の止まり：176秒『福島正則の二の備 一』[attack] が持ち場から九十m 離れ有馬の陣の脇 (-16,0) で斬り合う）：
    //   布陣図で福島・池田・家康の旗本はこの日は動かない。K466 の付き従いで先手の武将に付け直されないよう、今福の佐竹の後備えと同じく持ち場に留める（fixedPos・stayPut）
    kq('kuE3', '福島正則の手の前', 0, 150, -30, 3, -S / 2, 'mizuno', '東軍 赤坂の側', { fixedPos: true, stay: true, stayPut: true }),
    kq('kuE4', '池田輝政の手の前', 0, 148, 62, 3, -S / 2, 'ageha', '東軍 赤坂の側', { fixedPos: true, stay: true, stayPut: true }),
    kq('kuE5', '福島正則の二の備', 0, 150, -95, 3, -S / 2, 'mizuno', '東軍 赤坂の側', { far: true, tLazy: true, fixedPos: true, stay: true, stayPut: true }),
    kq('kuE6', '徳川の旗本の前', 0, 185, -112, 3, -S / 2, 'tokugawa', '東軍 岡山のふもと', { far: true, tLazy: true, fixedPos: true, stay: true, stayPut: true }),
    kq('kuW1', '石田の備 北', 1, -125, -28, 3, S / 2, 'ishida', '西軍 大垣の側'),
    kq('kuW2', '石田の備 南', 1, -125, 28, 3, S / 2, 'ishida', '西軍 大垣の側'),
    kq('kuW3', '宇喜多の備', 1, -160, 75, 3, S / 2, 'ukita', '西軍 大垣の側', { far: true, tLazy: true }),
    kq('kuW4', '石田の後ろの備', 1, -165, -60, 3, S / 2, 'ishida', '西軍 大垣の側', { far: true, tLazy: true }),
    kq('kuW5', '宇喜多の二の備', 1, -205, 25, 3, S / 2, 'ukita', '西軍 大垣の側', { far: true, tLazy: true }),
    kq('kuW6', '石田三成の本陣の備', 1, -215, -45, 3, S / 2, 'ishida', '西軍 大垣の側', { far: true, tLazy: true }),
    kq('kuW7', '宇喜多の三の備', 1, -105, 105, 3, S / 2, 'ukita', '西軍 大垣の側', { far: true, tLazy: true }),
  ] },
  // 小田原征伐（11/14 MB係三 K297）：noFake で t12_odawara/hojin.js の全国の大名の陣（addDistantArmy・六つ）が空になり、陣幕と幟二本だけだった。
  //   同じ所に本物の塊と家の幟の林（秀吉の桐・堀・小早川・宇喜多の紺・信雄・秀次）。向きは城（51,-131）へ。本人（井伊の陣 164,-90）から 190m 内に入った時に置かれる
  t12_odawara: { wideMap: (r) => OB12.fw(r.x, r.z), tRoom: 0, keep: true, idleFar: true, nbTouch: [4, 2], rows: [
    // 11/21 クラウド小田原の持ち主：act bot 617秒、秀吉の旗本 二の手 六人が堀の陣の前 (-46,76) で重なって止まった（★★ 三度）。
    //   持ち場に立てても (-48,80) で同じ（562秒）＝普請場へ忍び寄る北条の物見に十八m 内で待ちを解き（engageNear）、林の縁で寄り合って止まっていた。
    //   石垣山の三つの陣（秀吉・堀・小早川）は持ち場で待つだけ（noEngage。物見は本人と普請の番・手勢が受け持つ）
    { key: 'hideyoshi', name: '豊臣秀吉の本陣（石垣山）', side: 0, x: -54, z: 104, w: 46, d: 18, count: 260, facing: 2.72, flag: 'toyotomi', armor: 0x23211e, row: '石垣山', leaders: [], blocks: [{ name: '秀吉の旗本 一の手', flag: 'toyotomi' }, { name: '秀吉の旗本 二の手', flag: 'toyotomi' }, { name: '秀吉の旗本 三の手', flag: 'toyotomi' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, noEngage: true },
    { key: 'hori', name: '堀秀政の陣', side: 0, x: -46, z: 72, w: 24, d: 12, count: 80, facing: 2.69, flag: 'hori', armor: 0x23211e, row: '海蔵寺', leaders: [], blocks: [{ name: '堀秀政の備', flag: 'hori' }, { name: '堀の二の手', flag: 'hori' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, noEngage: true },
    { key: 'kobayakawa', name: '小早川隆景の陣', side: 0, x: -96, z: 70, w: 24, d: 12, count: 80, facing: 2.51, flag: 'kobayakawa', armor: 0x23211e, row: '堀の西', leaders: [], blocks: [{ name: '小早川隆景の備', flag: 'kobayakawa' }, { name: '小早川の二の手', flag: 'kobayakawa' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, noEngage: true },
    // 11/21 06:30 UTC クラウド小田原の持ち主：act bot 683秒、宇喜多の二つの塊が西の早川口の外を離れ、本人の55m 後ろ（総構えの中 (-5,-3)・(9,25)）へついて行こうとして
    //   画面の外の立て場 (-65,-17) で五人ずつ一点に重なって止まった（★★ 三度）。囲みの諸将は秀吉の命で総攻めをせず持ち場に居た（history）。西・北西・北の陣も石垣山の三陣と同じく持ち場で待つだけ（noEngage）
    { key: 'ukita', name: '宇喜多秀家の陣', side: 0, x: -72, z: -22, w: 24, d: 12, count: 80, facing: 2.30, flag: 'ukita', armor: 0x23211e, row: '早川口の外', leaders: [], blocks: [{ name: '宇喜多秀家の備', flag: 'ukita' }, { name: '宇喜多の二の手', flag: 'ukita' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, noEngage: true },
    { key: 'nobukatsu', name: '織田信雄の陣', side: 0, x: -76, z: -110, w: 30, d: 14, count: 150, facing: 1.73, flag: 'nobukatsu', armor: 0x23211e, row: '北西の口の外', leaders: [], blocks: [{ name: '織田信雄の備', flag: 'nobukatsu' }, { name: '信雄の二の手', flag: 'nobukatsu' }, { name: '信雄の三の手', flag: 'nobukatsu' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, noEngage: true },
    { key: 'hidetsugu', name: '羽柴秀次の陣', side: 0, x: -72, z: -166, w: 30, d: 14, count: 170, facing: 1.29, flag: 'toyotomi', armor: 0x23211e, row: '北の口', leaders: [], blocks: [{ name: '羽柴秀次の備', flag: 'toyotomi' }, { name: '秀次の二の手', flag: 'toyotomi' }, { name: '秀次の三の手', flag: 'toyotomi' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true, noEngage: true },
    // 11/19 iMac army-10（kaito「天王寺レベルの軍勢」）：徳川の本隊を東の岸（山王川の東 x≧140）に家ごとの塊で。篠曲輪への道（z−100〜−50）・井伊（164,−90）・康頼・家康の陣の周りは空ける
    blk('odT1', '徳川の先手 北', 0, 152, -34, 3, S * 1.5, 'tokugawa', '徳川 東岸', { deep: true, nobori: true }),
    blk('odT2', '本多忠勝の備', 0, 168, -8, 3, S * 1.5, 'honda', '徳川 東岸', { deep: true, nobori: true }),
    blk('odT3', '榊原康政の備', 0, 150, 18, 3, S * 1.5, 'sakakibara', '徳川 東岸', { deep: true, nobori: true }),
    blk('odT4', '徳川の二の備 北', 0, 168, 44, 3, S * 1.5, 'tokugawa', '徳川 東岸', { deep: true, nobori: true }),
    blk('odT5', '大久保忠世の備', 0, 148, 70, 3, S * 1.5, 'okubo', '徳川 東岸', { deep: true, nobori: true }),
    blk('odT6', '井伊の後ろの備', 0, 170, -66, 2, S * 1.5, 'ii', '徳川 東岸', { deep: true, nobori: true }),
    blk('odT7', '松平康頼の後ろの備', 0, 172, -120, 2, S * 1.5, 'tokugawa', '徳川 東岸', { deep: true, nobori: true }),
    blk('odT8', '徳川の旗本の後ろ 東', 0, 172, -190, 3, S * 1.5, 'tokugawa', '徳川 本陣', { deep: true, nobori: true }),
    blk('odT9', '徳川の旗本の後ろ 西', 0, 146, -208, 3, S * 1.5, 'tokugawa', '徳川 本陣', { deep: true, nobori: true }),
    blk('odT10', '徳川の後詰 一', 0, 170, -226, 3, S * 1.5, 'tokugawa', '徳川 本陣', { deep: true, nobori: true }),
    blk('odT11', '徳川の後詰 二', 0, 150, 98, 3, S * 1.5, 'tokugawa', '徳川 後詰', { deep: true, nobori: true }),
    blk('odT12', '徳川の後詰 三', 0, 168, 124, 3, S * 1.5, 'tokugawa', '徳川 後詰', { deep: true, nobori: true, far: true }),
    blk('odT13', '徳川の後詰 四', 0, 140, 140, 3, S * 1.5, 'tokugawa', '徳川 後詰', { deep: true, nobori: true, far: true }),
    blk('odT14', '徳川の後詰 五', 0, 112, -186, 3, S * 1.5, 'tokugawa', '徳川 本陣', { deep: true, nobori: true }),
    blk('odT15', '徳川の後詰 六', 0, 144, -234, 3, S * 1.5, 'tokugawa', '徳川 本陣', { deep: true, nobori: true }),
  ] },
  // 関ヶ原（11/14 クラウドせ K127「戦場が狭い・振り返ると何も無い」）：noFake で遠くの軽い兵が空になり、始めの右・左・後ろが草原だけだった（reports/gate4/k06_sekigahara.jpg）。
  //   始まりの井伊の陣（-170,100）から 140m 内の、本物の隊の無い所に二陣・後備えを置く。西が西軍・東が東軍。出所 docs/fujin/k06_sekigahara.md
  //   本人の道（井伊の陣→宇喜多の先手前 -284,36・春日神社 -212,52）と島津の退き口（-112,-36→-60,40→-10,170）を空ける。
  //   西（福島の二陣 -196,14・筒井 -150,-4・宇喜多の二陣 -300,104）にも置くと宇喜多の先手が引き寄せられ段4が五百秒延びた（act bot 失敗）ので、東と南だけ
  //   11/14 クラウドす：keep＝本人が井伊の陣から宇喜多の前へ80m出ると、後ろの備が本物の上限の刈り込み（depth_reserve frontFill）で45秒までに消え、振り返ると草原だけだった
  //   11/18 クラウド kaito2（K358・K365「天王寺の出来に」）：携帯では始めの井伊の陣から 140m 外の備（宇喜多・小西・大谷の二の備ほか）が一度も立たず、
  //   874×402 の写真で宇喜多の前・藤堂の陣前が草原だけだった。天王寺と同じ deep（携帯で塊を肩の触れる厚い四角に）。lazy は本物の上限で近い備まで取っておきになり、立つ備が17→13に減ったので入れない
  //   11/17 クラウド kaito2（司令塔「遠い軍勢を本人150m外に厚く見せる」・K285 で絵の兵は足せない）：全部の行に幟の林（noboriAll）、携帯の本数を三＋二→六＋四に（nbTouch）
  //   11/19 クラウドさ（kaito_now 3「関ヶ原を天王寺の出来に・主人公が一人にならない」）：携帯で始まりの本人の60m内の本物が 47人（天王寺 179）。本人の道の脇の後備え五つを携帯でも塊 5〜6→12〜14人（tN）、
  //   始めに 183〜260m 先で霧に隠れる西の二の備（宇喜多・平塚・小西・大谷）は携帯だけ本人の 140m 内に来た時に立てる（tLazy）。始めの本物の合計はほぼ同じ
  // 11/28 19:10 クラウド k06 持ち主（K564）：一コマずつ数えると携帯で 240秒のうち四割が上限250 越え（最大264）。外しても八十m 内の備が『上限＋12』まで立ち直していた→携帯は上乗せ -12（八十m 内も250まで）。パソコンは今のまま
  // 11/30 クラウドわ（K659：mem_budget 240 --mobile 描かずで山 257・一コマずつの数えで越えは全部、上限の一つ手前（249）で八十m 内の後備え・二の備が 6〜14人一度に立つ所）。
  //   上乗せ -12 では八十m 内の行が 249 から一組まるごと立っていた→ -26（八十m 内は 236 まで＝一番大きい塊14人を足しても250）。パソコンは今のまま
  // 12/07 kaito「重い」：パソコンでも本人の60m より遠くで待つだけの行は計算を休ませる（idleFarPc。形はその場に残る）
  // 12/10 クラウドか（renraku 12/09 kaito 関ヶ原の地図「これだけみても中央にしかない」の続き）：北の前列（黒田・細川・加藤・田中＝笹尾山の石田に当たる・docs/fujin/k06_sekigahara.md の表と当たり）の
  //   後備え二行（細川・加藤の後備え・田中の後備え）が、11/14 の K127「始めの右が空」で福島の後ろ＝本人の脇に置かれたままで、地図で本人の周りに北の家の札が寄り集まっていた。
  //   広げた戦（K824）で本人の周りは井伊・福島・藤堂・寺沢の備で埋まったので、二行を布陣図どおり笹尾山の前の北（加藤・竹中の後ろ＝東）へ戻す（?k1210kita=0 で前）
  k06_sekigahara: { gap: 1.5, attachFam: true, tRoom: -26, tRoomPC: 0, keep: true, deep: true, noboriAll: true, idleFar: true, idleFarPc: true, nbTouch: [6, 4], rows: [
    // 11/20 クラウド（kaito 11/19「天王寺レベルの軍勢」・戦の数え 722→）：家ごとの塊（blk）。東軍は井伊・藤堂の後ろと南（徳川の本陣の前）、西軍は宇喜多・大谷の後ろ。
    //   本人の道（井伊の陣→-284,36・春日神社 -212,52）と島津の退き口（-112,-36→-60,40→-10,170）は避ける。持ち場で待つだけ。出所 docs/fujin/k06_sekigahara.md
    // 12/19 クラウド F17（K781・kaito 12/12 C4「横目の味方の陣がまばら」・12/15「戦場が広い分、兵がいない」・?f17near=1・既定は切）：段1 の始め（桃配山の裾から井伊の陣まで）、
    //   本人の周り 80m に供の十数騎のほか誰もおらず、この旗本の備は 160m 先でやっと出ていた。布陣図（docs/fujin/k06_sekigahara.md「本陣＝桃配山・徳川の旗本＝一番大きい塊」）の通り
    //   桃配山の前の野・本人の道の北の脇へ寄せる（兵の数・形・向きは同じ・置き場だけ）
    //   12/19 三度目（司令塔）：分けると生きた兵が 222→249 に増え携帯の真似で 11% 重くなった。分けずに、塊をそのまま道の北の脇（表 0,97）へ動かす（兵の数は切と同じ）
    blk('skE1', '徳川の旗本の前 1', 0, ...(F17NEAR ? [0, 97] : [-60, 100]), 3, -S / 2, 'tokugawa', '徳川 桃配山の前'),
    blk('skE2', '浅野幸長の備', 0, ...K1210NANGU(-60, 135, 400, 225), 3, K1210NANGU_F(-S / 2), 'asano', '東軍 南宮山の押さえ', { histStay: true, far: true, tLazy: true, ...{ blocks: [{ name: '浅野幸長の備 一', lead: '浅野幸長' }, { name: '浅野幸長の備 二' }, { name: '浅野幸長の備 三' }] } }),   // 12/07 要件定義書 v2 A-23：布陣図の名の将を塊の頭に
    blk('skE3', '池田輝政の備', 0, ...K1210NANGU(-100, 215, 462, 262), 3, K1210NANGU_F(-S / 2), 'ikeda', '東軍 南宮山の押さえ', { histStay: true, far: true, tLazy: true, ...{ blocks: [{ name: '池田輝政の備 一', lead: '池田輝政' }, { name: '池田輝政の備 二' }, { name: '池田輝政の備 三' }] } }),   // A-22
    blk('skE4', '本多忠勝の備', 0, -105, 150, 3, -S / 2, 'honda', '東軍 本多の手'),
    blk('skE5', '寺沢広高の備', 0, -150, 150, 3, -S / 2, 'sashi:字寺沢:#ece6d6:#201f1c', '東軍 福島の後ろ', { blocks: [{ name: '寺沢広高の備 一', lead: '寺沢広高' }, { name: '寺沢広高の備 二' }, { name: '寺沢広高の備 三' }] }),   // A-14   // 11/21 K365：寺沢の家紋は出所が見つからず（ja.wikipedia「寺沢広高」に家紋の記載なし）。葵の旗をやめ、字の指物（塙・馬場と同じ形）で推した。陣笠は東軍の御貸の葵
    blk('skE6', '福島正則の二陣', 0, -235, 90, 3, -S / 2, 'fukushima', '東軍 福島の後ろ'),
    // 12/10 クラウドか（renraku 12/09 kaito 関ヶ原の地図「中央にしかない」の続き・北の前列）：黒田・細川の二の備が天満山の前の真ん中（表 −230〜−190,−20〜−40）に
    //   立ち、本隊（陣立て表 depth_plan の黒田 P(−84,−88)・細川 P(−100,−76)＝表 −210,−220・−250,−190）から二百m 余り南に離れていた。
    //   布陣図（docs/fujin/k06_sekigahara.md「北の前列＝笹尾山の前」）どおり各本隊の後ろ（東）へ寄せ、笹尾山を向ける。?k1210kuro=0 で前
    blk('skE7', '黒田長政の二の備', 0, ...K1210KURO(-230, -20, -150, -228), 3, -S / 2, 'kuroda', '東軍 北の前列', { far: true, tLazy: true }),
    // 11/20 K365 クラウド38（kaito_now ③）：細川・古田と長益・金森と生駒の備が徳川の葵で、家の見分けが付かなかった。陣立ての表の家の旗に（細川＝九曜・古田＝三引両・金森＝梅鉢）
    blk('skE8', '細川忠興の二の備', 0, ...K1210KURO(-190, -40, -205, -172), 3, -S / 2, 'kuyo', '東軍 北の前列', { far: true, tLazy: true }),
    // 12/10 クラウドか（renraku 12/09 kaito 関ヶ原の地図「中央にしかない」の続き・ほかの備）：古田・織田長益の備が北天満山の前の真ん中（表 −150,−60）に立ち、
    //   陣立て表の古田 W(−150,−214)・長益 W(−136,−176) から百五十m 余り南に離れていた→北の後ろ（黒田・田中の東）へ。?k1210chi=0 で前
    blk('skE9', '古田・織田長益の備', 0, ...K1210CHI(-150, -60, -125, -190), 3, -S / 2, 'furuta', '東軍 北の後ろ', { far: true, tLazy: true, ...{ blocks: [{ name: '古田・織田長益の備 一', lead: '古田重然' }, { name: '古田・織田長益の備 二', lead: '織田長益' }, { name: '古田・織田長益の備 三' }] } }),   // A-17・A-18
    blk('skE10', '金森・生駒の備', 0, -110, -90, 3, -S / 2, 'kanamori', '東軍 北の後ろ', { far: true, tLazy: true, ...{ blocks: [{ name: '金森・生駒の備 一', lead: '生駒一正' }, { name: '金森・生駒の備 二' }, { name: '金森・生駒の備 三' }] } }),   // A-19（金森長近は本物の隊 A-06）
    // 11/21 クラウド k06（K491「抜け駆け→福島が怒る→開戦」）：武将の横へ付け直すと三の備が宇喜多の先手の前 (-310,43〜67) に立ち、①の抜け駆けの行き先 (-284,36) の二十六 m で井伊の手と斬り合い、開戦前に東西が百人余り打ち合った。後備えの持ち場のまま（fixedPos）
    ...(K1212UK ? [] : [blk('skW1', '宇喜多の三の備', 1, -320, 100, 3, S / 2, 'ukita', '宇喜多 後備え', { far: true, tLazy: true, fixedPos: true })]),
    ...(K1212UK ? [] : [blk('skW2', '宇喜多の四の備', 1, -330, 135, 3, S / 2, 'ukita', '宇喜多 後備え', { far: true, tLazy: true, fixedPos: true })]),   // 11/21 k06：四の備も同じ（付け直すと①で寺沢の備と打ち合った）
    // 12/10 クラウドか（同じ続き）：大谷吉治の備が藤堂・京極・寺沢の前の野（表 −300,175）に立ち、大谷吉継（A −470,202）から二百七十m 東・東軍の中だった→
    //   大谷吉継の陣の後ろ（西・陣立て表の大谷吉治 W(−500,168) の脇）へ。小西の三の備は小西（北天満山）の百m 前の野→小西の二の備の後ろへ。どちらも fixedPos（付け直しで前へ出さない）。?k1210chi=0 で前
    blk('skW3', '大谷吉治の備', 1, ...K1210CHI(-300, 175, -500, 230), 3, S / 2, 'otani', '大谷 後備え', { far: true, tLazy: true , fixedPos: K1210CHI(0, 0, 1, 1)[0] === 1 }),
    blk('skW4', '小西の三の備', 1, ...K1210CHI(-330, -40, -430, -60), 3, S / 2, 'konishi', '小西 後備え', { far: true, tLazy: true , fixedPos: K1210CHI(0, 0, 1, 1)[0] === 1 }),
    // 11/21 クラウド k06（K492「敵が少なく見える」）：石田の後備え二つが柵の東 100m の野（-300,-70・-260,-60）に立ち、①〜②で黒田・細川の二の備に
    //   削られ（描かずの数え：141秒で 6塊 264→218、166秒で 197）⑩の打って出に残らなかった。布陣図の通り笹尾山の柵（x −354）の後ろ・石田の本陣の前へ
    blk('skW5', '石田の後ろの備', 1, -392, -140, 3, S / 2, 'ishida', '石田 後備え', { far: true, tLazy: true, fixedPos: true }),
    blk('skW6', '島左近の後備え', 1, -392, -212, 3, S / 2, 'ishida', '石田 後備え', { far: true, tLazy: true, fixedPos: true }),
    // 12/09 クラウドし（おかしい所 9）：織田信高（五百）は布陣図で笹尾山のそば（docs/fujin/k06_sekigahara.md）。照らしの足し（fujin_fill.js）が本人の組の 25m 北に立て、口火の前から弓で組を討っていたので、ここに置く（b_k06 の fillSkip・?k830fill=0 で前）
    blk('skW9', '織田信高の備', 1, -430, -176, 2, S / 2, 'eiraku', '石田 後備え', { far: true, tLazy: true, fixedPos: true, leaders: ['織田信高'] }),
    // 12/10 クラウドか（renraku 12/09 kaito 関ヶ原の地図「中央にしかない」の続き・松尾山）：小早川の二備が松尾山（A −400,515）の麓でなく
    //   家康の陣の前の野（−150〜−90,250）に立ち、寝返りでも西軍のまま残っていた。布陣図（docs/fujin/k06_sekigahara.md「松尾山の上・北の麓」）どおり
    //   脇坂ら四将の列（A −440〜−335,380〜405）の後ろ・小早川の大軍（jindate koba）の前の松尾山の北の裾へ移し、大谷の方（北）を向ける。
    //   寝返りで小早川と一緒に東軍へ（b_k06_sekigahara.js flip）。?k1210matsu=0 で前
    blk('skW7', '松尾山の麓の備', 1, ...K1210MATSU(-150, 250, -300, 425), 3, K1210MATSU_F(S / 2), 'kobayakawa', '松尾山の麓', { histStay: true, far: true, tLazy: true }),
    blk('skW8', '小早川の前の備', 1, ...K1210MATSU(-90, 250, -350, 452), 3, K1210MATSU_F(S / 2), 'kobayakawa', '松尾山の麓', { histStay: true, far: true, tLazy: true }),
    { key: 'iiB', tN: 14, name: '井伊の後備え', side: 0, x: -118, z: 118, w: 26, d: 8, count: 150, facing: -S / 2, flag: 'ii', armor: 0x8e1f16, row: '井伊 後備え', leaders: [] },
    { key: 'tadayoshi', tN: 14, name: '松平忠吉の後備え', side: 0, x: -126, z: 70, w: 24, d: 8, count: 150, facing: -S / 2, flag: 'tokugawa', armor: 0x2e2a26, row: '松平 後備え', leaders: [] },
    { key: 'kyogoku', name: '京極高知の二陣', side: 0, x: -176, z: 196, w: 28, d: 8, count: 150, facing: -S * 0.7, flag: 'kyogoku', armor: 0x2e2a26, row: '藤堂・京極 二陣', leaders: [] },
    // 11/14 クラウドせ K127 残り「始め（霧の晴れる前）の右・左が空」：本人（始め -172,99→8秒で -206,80 へ馬で出る）の右＝北と左＝南の 40m 内に備を置く（60m より先の兵は写真で点にもならなかった）。
    //   北は福島の後ろの筒井・田中の後備え（春日神社 -212,52 と本人の道より東）、南は藤堂の後備え（大谷の前の平塚 -380,155 から二百m離す）
    //   11/14 クラウドす：筒井・田中を -188→-228 へ（宇喜多の前で斬り合う本人 -275,40 の真後ろ 47m。前は 90m 後ろで振り返ると草原だけ）
    // 11/21 K365（司令塔：旗と陣笠を史料の紋に）：筒井と田中を二つの行に分ける（人数は同じ・一行 75）。筒井＝梅鉢（ja.wikipedia「筒井氏」家紋）、
    //   田中＝左三つ巴（ja.wikipedia「田中吉政」家紋の節：関ヶ原の旗に用いた）。前は二家とも葵の旗だった
    { key: 'tsutsui', tN: 7, name: '筒井定次の後備え', side: 0, x: -228, z: 49, w: 13, d: 8, count: 75, facing: -S / 2, flag: 'umebachi', armor: 0x2e2a26, row: '福島の後ろ', leaders: ['筒井定次'] },
    { key: 'tanakaS', tN: 7, name: '田中吉政の後備え', side: 0, ...K1210KITA(-228, 63, -170, -185), w: 13, d: 8, count: 75, facing: -S / 2, flag: 'sashi:tanaka:#ece6d6:#201f1c', armor: 0x2e2a26, row: '福島の後ろ', leaders: ['田中吉政'] },
    //   11/14 クラウドす（K127 残り「始めの右」）：筒井を前へ移すと始め（-206,80）の右＝北が草原に戻ったので、元の筒井の所（本人の道より東・春日神社 -212,52 を空ける）に細川・加藤の後備えを百人
    //   11/14 クラウドし（K127 クラウドA の写真「始めの右に細川・加藤が写らない」）：一列の備は PC で12人・携帯で5人に削られ、31m 先で点にしかならなかった。
    //   家ごとの塊（細川＝九曜・加藤＝下がり藤）に分け、段の厚みと幟の林で立てる（PC 30人×2・携帯6人×2＋幟）
    { key: 'hosokawaB', tN: 12, name: '細川忠興・加藤嘉明の後備え', side: 0, ...K1210KITA(-186, 56, -180, -140), w: 26, d: 9, count: 100, facing: -S / 2, flag: 'tokugawa', armor: 0x2e2a26, row: '細川・加藤 後備え', leaders: [], blocks: [{ name: '細川忠興の後備え', flag: 'kuyo' }, { name: '加藤嘉明の後備え', flag: 'sagarifuji' }], blockW: 11, blockMax: 30, ranks: 4, nobori: true },
    { key: 'todoB', tN: 14, name: '藤堂高虎の後備え', side: 0, x: -200, z: 110, w: 26, d: 8, count: 150, facing: -S / 2, flag: 'todo', armor: 0x2e2a26, row: '藤堂・京極 後備え', leaders: [] },
    // 11/14 クラウドし（K127 司令塔「終わりの段＝福島と宇喜多の槍合わせの四方は野原がほぼ空で七万同士に見えない」）：描かずの数で④の本人の80m内は
    //   味方287に敵は明石・二番手の40ほど（敵の全部で78）。布陣図の「宇喜多 一万七千・軽い二の備五千（-372,72）」は K285 の noFake で消えていた。
    //   明石の先手（-320,55）の後ろ30mに宇喜多の二の備を本物の塊三つ（児の字の旗・幟の林）で立てる。持ち場で待ち、寄れば斬り合う。寝返りで崩れる（westFall）。
    //   始めの本人（-172,99）から183mなので far（携帯でも置く・携帯は二塊×6人）
    ...(K1212UK ? [] : [{ key: 'ukitaB', tLazy: true, name: '宇喜多の二の備', side: 1, x: -352, z: 70, w: 44, d: 12, count: 300, facing: S / 2, flag: 'ukita', armor: 0x2c2a2a, row: '宇喜多 二の備', leaders: [], far: true,
      blocks: [{ name: '宇喜多の二の備 右の手' }, { name: '宇喜多の二の備 中の手' }, { name: '宇喜多の二の備 左の手' }], blockW: 13, blockMax: 28, ranks: 5, nobori: true }]),
    // 11/16 K292 クラウドせ（上空の引き 60秒＝本人の後ろから西を見ると、塊は宇喜多の二の備の三つと先手だけ・小西と大谷の後ろは野だけ）：
    //   布陣図（army_depth_plans の konishi2・otani2）の小西の二の備・大谷の二の備を、家の旗の塊二つずつ・幟の林で立てる。始めの本人（-172,99）から 260m の内（far）。
    //   持ち場で待つだけ（本人の道は宇喜多の先手の前と平塚の前まで＝ここから70m 以上離れる）。寝返りの後の崩れ（otaniFall・westFall）で退く。PC 一塊20人・携帯6人
    //   11/16 クラウドせ（K292 続き「一枚に塊は八つ」）：小西の左の手（z-19）が始めの本人から 261m で far の 260m を越え立っていなかった→x -405→-400。
    //   宇喜多の二の備と大谷の二の備の間（平塚・戸田の山中の前）と、宇喜多の二の備と小西の間（秀家の旗本の後ろ）が野だったので、布陣図の「大谷・平塚・戸田」「宇喜多 一万七千」から塊を足す
    { key: 'hiratsukaB', tLazy: true, name: '平塚・戸田の備', side: 1, x: -392, z: 112, w: 30, d: 12, count: 200, facing: S / 2, flag: 'otani', armor: 0x2c2a2a, row: '平塚・戸田', leaders: [], far: true,
      blocks: [{ name: '平塚為広の備' }, { name: '戸田重政の備' }], blockW: 12, blockMax: 20, ranks: 5, nobori: true },
    // 11/28 クラウド k06 持ち主（11/22 15:30 の［未］act bot 451秒★★：携帯の tLazy で途中に立つと K470 の『画面の外に立てて歩かせる』で西の奥に立ち、秀家の本陣の幕・柵と木立（UKITA_H）に阻まれ (-412,54) で五人一点に重なった）：持ち場にそのまま立てる（fixedPos・旗本の林の奥）
    ...(K1212UK ? [] : [{ key: 'ukitaH', tLazy: true, name: '宇喜多の旗本の後備え', side: 1, x: -388, z: 28, w: 16, d: 12, count: 100, facing: S / 2, flag: 'ukita', armor: 0x2c2a2a, row: '宇喜多 旗本', leaders: [], far: true, fixedPos: true,
      blocks: [{ name: '宇喜多の旗本の後備え' }], blockW: 12, blockMax: 20, ranks: 5, nobori: true }]),
    // 12/12 JPjoy t58（kaito 12/12 B1・B2・B4「宇喜多一万余が見えない。先手だけが前で後ろに誰もいない。敵も〇〇隊の塊で並べる」）：
    //   上の宇喜多の三・四の備（南の -320,100・-330,135＝明石の横でなく南の脇に離れていた）・二の備・旗本の後備えを、先手（明石全登・本物）の後ろへ
    //   先鋒・二の手・三の手・旗本の四つの列で八つの備に並べ直す（塊の数は前と同じ十。重さは増やさない）。秀家の本陣は先手の百六十奥（b_k06 UKITA_H）。
    //   将の名は宇喜多家の関ヶ原の侍大将の伝え（本多政重・延原土佐・長船吉兵衛・岡越前・宍甘太郎兵衛・浮田太郎左衛門）から推した。出所 docs/fujin/k06_sekigahara.md。?k1212uk=0 で前
    ...(K1212UK ? [
      { key: 'ukS1', tLazy: true, name: '本多政重の備', side: 1, x: -348, z: 28, w: 26, d: 12, count: 200, facing: S / 2, flag: 'ukita', armor: 0x2c2a2a, row: '宇喜多 先鋒', leaders: [], far: true,
        blocks: [{ name: '本多政重の備 一' }, { name: '本多政重の備 二' }], blockW: 12, blockMax: 24, ranks: 5, nobori: true },
      { key: 'ukS2', tLazy: true, name: '延原土佐の備', side: 1, x: -348, z: 84, w: 26, d: 12, count: 200, facing: S / 2, flag: 'ukita', armor: 0x2c2a2a, row: '宇喜多 先鋒', leaders: [], far: true,
        blocks: [{ name: '延原土佐の備 一' }, { name: '延原土佐の備 二' }], blockW: 12, blockMax: 24, ranks: 5, nobori: true },
      { key: 'ukN1', tLazy: true, name: '長船吉兵衛の備', side: 1, x: -380, z: 40, w: 14, d: 12, count: 100, facing: S / 2, flag: 'ukita', armor: 0x2c2a2a, row: '宇喜多 二の手', leaders: [], far: true, fixedPos: true,
        blocks: [{ name: '長船吉兵衛の備' }], blockW: 12, blockMax: 24, ranks: 5, nobori: true },
      { key: 'ukN2', tLazy: true, name: '岡越前の備', side: 1, x: -380, z: 72, w: 14, d: 12, count: 100, facing: S / 2, flag: 'ukita', armor: 0x2c2a2a, row: '宇喜多 二の手', leaders: [], far: true, fixedPos: true,
        blocks: [{ name: '岡越前の備' }], blockW: 12, blockMax: 24, ranks: 5, nobori: true },
      { key: 'ukT1', tLazy: true, name: '宍甘太郎兵衛の備', side: 1, x: -414, z: 26, w: 14, d: 12, count: 100, facing: S / 2, flag: 'ukita', armor: 0x2c2a2a, row: '宇喜多 三の手', leaders: [], far: true, fixedPos: true,
        blocks: [{ name: '宍甘太郎兵衛の備' }], blockW: 12, blockMax: 24, ranks: 5, nobori: true },
      { key: 'ukT2', tLazy: true, name: '浮田太郎左衛門の備', side: 1, x: -414, z: 86, w: 14, d: 12, count: 100, facing: S / 2, flag: 'ukita', armor: 0x2c2a2a, row: '宇喜多 三の手', leaders: [], far: true, fixedPos: true,
        blocks: [{ name: '浮田太郎左衛門の備' }], blockW: 12, blockMax: 24, ranks: 5, nobori: true },
      { key: 'ukH', tLazy: true, name: '宇喜多の旗本の備', side: 1, x: -448, z: 50, w: 26, d: 12, count: 200, facing: S / 2, flag: 'ukita', armor: 0x2c2a2a, row: '宇喜多 旗本', leaders: [], far: true, fixedPos: true,
        blocks: [{ name: '宇喜多の旗本の備 右' }, { name: '宇喜多の旗本の備 左' }], blockW: 12, blockMax: 24, ranks: 5, nobori: true },
    ] : []),
    { key: 'konishiB', tLazy: true, name: '小西の二の備', side: 1, x: -400, z: -12, w: 30, d: 12, count: 200, facing: S / 2, flag: 'konishi', armor: 0x2c2a2a, row: '小西 二の備', leaders: [], far: true,
      blocks: [{ name: '小西の二の備 右の手' }, { name: '小西の二の備 左の手' }], blockW: 12, blockMax: 20, ranks: 5, nobori: true },
    { key: 'otaniB', tLazy: true, name: '大谷の二の備', side: 1, x: -420, z: 150, w: 30, d: 12, count: 200, facing: S / 2, flag: 'otani', armor: 0x2c2a2a, row: '大谷 二の備', leaders: [], far: true,
      blocks: [{ name: '大谷の二の備 右の手' }, { name: '大谷の二の備 左の手' }], blockW: 12, blockMax: 20, ranks: 5, nobori: true },
    { key: 'yamauchi', name: '山内一豊・有馬豊氏（南宮山の押さえ）', side: 0, ...K1210NANGU_O(-84, 176, 580, 292), w: 30, d: 8, count: 150, facing: S / 2, flag: 'tokugawa', armor: 0x2e2a26, row: '南宮山の押さえ', leaders: ['山内一豊', '有馬豊氏'] },
  ] },
  // 三方ヶ原（11/14 クラウド束A前半・K125「武田が少なすぎ・武田は魚鱗」）：b_mikatagahara.js の魚鱗（TAKEDA_JIN・本陣 z=-106、先鋒 z=-68）の
  //   両の鱗（第二陣・第三陣の外）と本陣の後ろに、武田の備を足して魚鱗の三角を厚くする（noFake の戦なので本物の備）。出所 docs/fujin/mikatagahara.md
  // 11/14 iMac十一：keep＝本人が先へ出ても上限の刈り込みで魚鱗の外の鱗・本陣の後ろを外さない（56秒で小幡・馬場・信玄の後備えが消えていた）
  // 11/14 iMac十一：本物の合計を約290以下に収めるため人数は半分（形と置き場はそのまま）
  // 11/15 iMac三十四（K210）：名の無い後備え・寄騎の五行は人数を約七割に（パソコンで一行 12〜16→8〜11人。150秒の最大 314→290 の内。携帯は最小の5人のまま）
  // 佐和山（11/18 クラウド kaito2 K358・K365「天王寺の出来に」）：寄せ手一万五千が、本丸の頂から見下ろしても大手の外の田に小早川の本陣と先手（本物）しか無く、
  //   尾根の上の写真で裾野が空だった。出所 b_k07_sawayama.js の頭（小早川・脇坂は東の大手・田中は西の搦手）と docs/journey/k07_sawayama.md。
  //   東の田（本人の寄せ口 152,0 と本陣 172,0・朽木と赤座の陣 164,±40 を空ける）の奥に小早川の二陣・後備えを、西の湖の側に田中の後備えを、家の幟の林で置く。城（西）を向く
  // 12/09 クラウドさ K834：WIDE_IDS で広げる時は城と大手の外の田（x≦180）の外だけ倍（k07/wide.js の SW）
  // 12/12 クラウド 佐和山の持ち主：携帯で 3.1秒『小早川の後備え 二の手』・10.3秒『小早川の旗本 後ろ北 二』の十人ずつを一コマで組み 16〜34ms→二秒より後の塊は一コマ二人ずつ（設楽原の tQueueFrom・?apx の k1212tqf0 で前）
  //   12/12 14:35 同じ持ち主：advNoWall＝塀・土塁の向こうの斬り合いへ塊を寄せない（南の野の備が侍屋敷の塀の外で止まった）
  k07_sawayama: { tQueueFrom: 2, advNoWall: true, wideMap: (r) => SW07K(r), keep: true, deep: true, withEmpty: true, lazy: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('swA1', '小早川の備 北の野', 0, 150, -60, 3, -S / 2, 'kuki', '大手の外 北の野'),
    blk('swA2', '小早川の備 南の野', 0, 150, 60, 3, -S / 2, 'kuki', '大手の外 南の野'),
    blk('swA3', '脇坂の手 北', 0, 176, -92, 3, -S / 2, 'kuki', '大手の外 北の野'),
    blk('swA4', '赤座の後備え 南', 0, 176, 92, 3, -S / 2, 'kuki', '大手の外 南の野'),
    blk('swA5', '小早川の旗本 後ろ北', 0, 218, -66, 3, -S / 2, 'kuki', '大手の外 奥', { far: true, tLazy: true }),
    blk('swA6', '小早川の旗本 後ろ南', 0, 218, 66, 3, -S / 2, 'kuki', '大手の外 奥', { far: true, tLazy: true }),
    blk('swA7', '松野の備', 0, 232, 0, 3, -S / 2, 'kuki', '大手の外 奥', { far: true, tLazy: true }),
    blk('swA8', '朽木の後備え', 0, 140, -100, 3, -S / 2, 'ii', '大手の外 北の野'),
    blk('swA9', '井伊の手 南の尾根', 0, 120, 100, 3, -S / 2, 'ii', '南の尾根'),
    blk('swA10', '井伊の後備え', 0, 150, 120, 3, -S / 2, 'ii', '南の尾根'),
    blk('swA11', '小川の備', 0, 100, 128, 3, -S / 2, 'ii', '南の尾根', { far: true, tLazy: true }),
    blk('swA12', '脇坂の後備え 北の尾根', 0, 110, -130, 3, -S / 2, 'kuki', '北の尾根', { far: true, tLazy: true }),
    blk('swA13', '田中の手 搦手北', 0, -150, -70, 3, S / 2, 'kuki', '搦手の外'),
    blk('swA14', '田中の手 搦手南', 0, -150, 40, 3, S / 2, 'kuki', '搦手の外'),
    blk('swA15', '田中の後備え 湖', 0, -186, -14, 3, S / 2, 'kuki', '搦手の外', { far: true, tLazy: true }),
    blk('swA16', '小早川の後備え 北', 0, 196, -110, 3, -S / 2, 'kuki', '大手の外 奥', { far: true, tLazy: true }),
    blk('swA17', '小早川の後備え 南', 0, 196, 112, 3, -S / 2, 'kuki', '大手の外 奥', { far: true, tLazy: true }),
    { key: 'kobaB', name: '小早川の二陣', side: 0, x: 194, z: -30, w: 30, d: 12, count: 300, facing: -S / 2, flag: 'sashi:kobayakawa:#ece6d6:#16140f', armor: 0x2e2a26, row: '大手の外 二陣', leaders: [], blocks: [{ name: '小早川の二陣 一の手', flag: 'sashi:kobayakawa:#ece6d6:#16140f' }, { name: '小早川の二陣 二の手', flag: 'sashi:kobayakawa:#ece6d6:#16140f' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true },
    { key: 'kobaC', name: '小早川の後備え', side: 0, x: 194, z: 30, w: 30, d: 12, count: 300, facing: -S / 2, flag: 'sashi:kobayakawa:#ece6d6:#16140f', armor: 0x2e2a26, row: '大手の外 後備え', leaders: [], blocks: [{ name: '小早川の後備え 一の手', flag: 'sashi:kobayakawa:#ece6d6:#16140f' }, { name: '小早川の後備え 二の手', flag: 'sashi:kobayakawa:#ece6d6:#16140f' }], blockW: 14, blockMax: 24, ranks: 4, nobori: true },
    { key: 'tanakaB', name: '田中吉政の後備え', side: 0, x: -140, z: -26, w: 28, d: 10, count: 200, facing: S / 2, flag: 'kuki', armor: 0x2e2a26, row: '搦手の外', leaders: [], blocks: [{ name: '田中の後備え 一の手', flag: 'kuki' }, { name: '田中の後備え 二の手', flag: 'kuki' }], blockW: 14, blockMax: 22, ranks: 4, nobori: true },
  ] },
  // 11/18 クラウド k365-cloud-37（一枚表③△「200秒 柵の向こうに鉄砲衆の小さな塊・手前の野は空き」・布陣表 docs/fujin/k16_secret.md「大軍の厚みは未実装」）：
  //   創作の総勢（連合 8万7千・徳川 14万3千）の見え方を、京街道（x≒0）と陣幕の口・柵の口を避けた所に本物の備で足す（深い塊と家の幟の林）。
  //   徳川：二重の柵の奥の東西と、秀忠の陣の西。連合：主人公の組の後ろの東西。どれも持ち場で待つだけ（hold）・段の勝ち負けの組には入らない
  k16_secret: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: mkTokugawaDeep([
    // 11/19 係（kaito「天王寺レベルの軍勢」・元和天下返し）：両軍の本物の兵を千八百以上に（創作の総勢 連合 8万7千・徳川 14万3千の見え方を家ごとの塊で厚く）。
    //   連合は主人公の組の後ろと東西の野（南＝＋z・北向き＝S）、徳川は二重の柵の奥の東西と秀忠の陣の周り（北＝−z・南向き＝0）。
    //   京街道（x≈0）・柵の口・陣幕の口（0,−156）・家康の陣幕（0,−166）の周り・東の林の伏せ（96,−50）・西の堤（x≈−122）は空ける。持ち場で待つだけ（noEngage）
    blk('rsA1', '連合 西の備 一', 0, -92, 70, 3, S, 'mori', '連合 西の野'),
    blk('rsA2', '連合 西の備 二', 0, -92, 118, 3, S, 'mori', '連合 西の野'),
    blk('rsA3', '連合 西の備 三', 0, -52, 148, 3, S, 'mori', '連合 後ろ'),
    blk('rsA4', '連合 中の後備え', 0, -34, 128, 3, S, 'shimazu', '連合 後ろ'),
    blk('rsA5', '連合 東の後備え', 0, 38, 136, 3, S, 'shimazu', '連合 後ろ'),
    blk('rsA6', '連合 東の備 一', 0, 90, 108, 3, S, 'shimazu', '連合 東の野'),
    blk('rsA7', '連合 東の備 二', 0, 108, 66, 3, S, 'shimazu', '連合 東の野'),
    blk('rsA8', '連合 東の備 三', 0, 132, 122, 3, S, 'shimazu', '連合 東の野'),
    blk('rsA9', '連合 西の後ろ', 0, -100, 170, 3, S, 'mori', '連合 後ろ'),
    blk('rsA10', '連合 東の後ろ', 0, 64, 176, 3, S, 'shimazu', '連合 後ろ'),
    blk('rsA11', '連合 西の脇', 0, -86, 28, 3, S, 'mori', '連合 西の野'),
    blk('rsA12', '連合 東の脇', 0, 92, 30, 3, S, 'shimazu', '連合 東の野'),
    blk('rsT1', '徳川の後備え 西の奥', 1, -100, -154, 3, 0, 'tokugawa', '徳川 柵の奥 西', { far: true, tLazy: true }),
    blk('rsT2', '徳川の後備え 西の奥二', 1, -100, -206, 3, 0, 'tokugawa', '徳川 柵の奥 西', { far: true, tLazy: true }),
    blk('rsT3', '徳川の後備え 西の後ろ', 1, -70, -172, 3, 0, 'tokugawa', '徳川 柵の奥 西', { far: true, tLazy: true }),
    blk('rsT4', '徳川の後備え 東の後ろ', 1, 62, -176, 3, 0, 'honda', '徳川 柵の奥 東', { far: true, tLazy: true }),
    blk('rsT5', '徳川の後備え 東の奥', 1, 108, -150, 3, 0, 'honda', '徳川 柵の奥 東', { far: true, tLazy: true }),
    blk('rsT6', '徳川の後備え 東の奥二', 1, 108, -206, 3, 0, 'tokugawa', '徳川 柵の奥 東', { far: true, tLazy: true }),
    blk('rsT7', '徳川の後備え 東の端', 1, 148, -176, 3, 0, 'honda', '徳川 柵の奥 東', { far: true, tLazy: true }),
    { key: 'tkW', name: '徳川の後備え 西', side: 1, x: -62, z: -142, w: 22, d: 10, count: 150, facing: 0, flag: 'tokugawa', armor: 0x2a2622, row: '柵の奥 西', leaders: [], ranks: 4 },
    { key: 'tkE', name: '徳川の後備え 東', side: 1, x: 66, z: -142, w: 22, d: 10, count: 150, facing: 0, flag: 'honda', armor: 0x2a2622, row: '柵の奥 東', leaders: [], ranks: 4 },
    { key: 'tkR', name: '秀忠の手', side: 1, x: -58, z: -198, w: 24, d: 10, count: 150, facing: 0, flag: 'tokugawa', armor: 0x2a2622, row: '本陣の後ろ 西', leaders: [], ranks: 4 },
    { key: 'alW', name: '毛利の後備え', side: 0, x: -44, z: 96, w: 22, d: 10, count: 150, facing: S, flag: 'mori', armor: 0x2e2a26, row: '連合 後備え 西', leaders: [], ranks: 4 },
    { key: 'alE', name: '島津の後備え', side: 0, x: 50, z: 96, w: 22, d: 10, count: 150, facing: S, flag: 'shimazu', armor: 0x2e2a26, row: '連合 後備え 東', leaders: [], ranks: 4 },
  ]) },
  // 11/19 クラウド k365-cloud-37（一枚表③△「中津留の河原の包囲の段で味方も島津もまばら」・docs/fujin/t06_hetsugi.md）：
  //   島津家久の本隊（尾根の陰 0,−182）のさらに奥・東西に、本隊の後ろの備（島津は一万〜一万三千）を本物の塊と幟で足す。
  //   伏せ（西の林 −60,−88・東の林 108,−100）には置かない。本人が河原へ寄るまで立たない（lazy・携帯 140m）。持ち場で待つだけ・勝ち負けの組に入らない
  // 11/19 係（kaito 11/19「天王寺レベルの軍勢」：60秒の両軍の本物の兵を天王寺の八割＝千八百以上に。前は 313）：
  //   豊臣方（六千）は北の岸の渡る前の陣（長宗我部元親の残り・十河・仙石・大友の手）に、島津方（一万二千）は家久の本隊（0,−182）の奥の二列と、
  //   尾根の東西に、家ごとの塊（blocks・一塊 44 人）と幟の林で置く。伏せの林（−60,−88・108,−100）と鶴賀城（70,−150）・鏡城の丘（−186,134）・
  //   浅瀬の道には置かない。島津の奥は far（本人の 260m 内で立つ・携帯は tLazy で 140m）。持ち場で待つだけ・勝ち負けの組に入らない（keep で枠の外しにも消えない）。
  //   idleFar：携帯で本人から遠く待つだけの表の備を休ませる（idle_far.js・k15 と同じ手）
  // 11/19 係（kaito 11/19「戸次川を渡ってもついて来なかった・地形を広く」）：各行に moves（段ごとの行き先）。浅瀬（主 x20・西 x−70）を通って渡る（cross）
  // 11/20 cloud-41（戸次川の主・cloud-50 の「445秒の味方 592→43」）：noAttach [1]＝島津の本隊の奥・尾根の塊は布陣図の持ち場のまま（K456 の並べ直しで
  //   一番近い島津の将＝先手の伊集院の横へ寄せられ、追い討ちの段から四国の衆と斬り合い、包みの前に味方が 547→171 に減っていた）
  // 12/12 12:45 UTC クラウド 戸次川の持ち主（重さ・spawn_scan 描かず iPhone 見なし）：開戦すぐ（0秒）に布陣の備 24人ずつを一コマで組み 44〜61ms＋→ 携帯は開戦から一コマ二人ずつ（tQueueFrom・数と並びは同じ。?apx の k1212tqf0 で前）
  t06_hetsugi: { tQueueFrom: 0, noAttach: [1], deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], cross: { at: 0, mouth: 28, fords: [{ x: 20, w: 22 }, { x: -70, w: 12 }] }, rows: [
    // 豊臣方（北の岸・南＝−z を向く）
    { key: 'motoR', name: '長宗我部元親の本隊', side: 0, x: -150, z: 128, w: 39, d: 12, count: 600, facing: S, flag: 'chosokabe', armor: 0x2a2622, row: '北の岸 元親の残り', leaders: [], blocks: [{ name: '元親の旗本の残り' }, { name: '元親の馬廻り' }, { name: '元親の後備え' }], ranks: 4, moves: hMv([-30, 82], [-20, -24], [-24, -62], [-140, 112]) },
    { key: 'chosoB', name: '長宗我部の二の手', side: 0, x: -95, z: 136, w: 39, d: 12, count: 600, facing: S, flag: 'chosokabe', armor: 0x2a2622, row: '北の岸 二の手', leaders: [], blocks: [{ name: '土佐の一領具足 一の手' }, { name: '土佐の一領具足 二の手' }, { name: '土佐の一領具足 三の手' }], ranks: 4, moves: hMv([-24, 48], [-12, -44], [-6, -84], [-96, 92]) },
    { key: 'sogoB', name: '十河の後備え', side: 0, x: -40, z: 112, w: 26, d: 12, count: 400, facing: S, flag: 'miyoshi', armor: 0x2c2826, row: '北の岸 十河', leaders: [], blocks: [{ name: '讃岐勢の後備え' }, { name: '讃岐勢の荷駄の守り' }], ranks: 4, moves: hMv([52, 70], [64, -28], [66, -74], [-50, 74]) },
    { key: 'senB', name: '仙石の後備え', side: 0, x: 8, z: 94, w: 39, d: 12, count: 600, facing: S, flag: 'sashi:字無:#ece6d6:#16140f',   /* 11/21 K365：仙石の旗印（白地に黒の無）。桐だった */ armor: 0x2a2420, row: '北の岸 仙石', leaders: [], blocks: [{ name: '仙石の後備え 左' }, { name: '仙石の後備え 中' }, { name: '仙石の後備え 右' }], ranks: 4, moves: hMv([62, 40], [88, -44], [88, -84], [-10, 82]) },
    { key: 'otomoB', name: '大友の手', side: 0, x: -214, z: 58, w: 26, d: 12, count: 400, facing: S, flag: 'otomo', armor: 0x2a2622, row: '北の岸 大友', leaders: [], blocks: [{ name: '大友の手 戸次の衆' }, { name: '大友の手 鏡城の衆' }], ranks: 4, moves: hMv([-66, 44], [-56, -34], [-44, -76], [-170, 60]) },
    // 島津方（南の岸の奥・北＝+z を向く）
    { key: 'shzB1', name: '島津の後備え 西の端', side: 1, x: -150, z: -218, w: 39, d: 12, count: 600, facing: 0, flag: 'shimazu', armor: 0x1c1a1a, row: '本隊の奥', leaders: [], blocks: [{ name: '島津の後備え 西一' }, { name: '島津の後備え 西二' }, { name: '島津の後備え 西三' }], ranks: 4, far: true, tLazy: true, moves: hAm(-36, -40, S * 0.75) },
    { key: 'shzB2', name: '島津の後備え 西', side: 1, x: -100, z: -218, w: 39, d: 12, count: 600, facing: 0, flag: 'shimazu', armor: 0x1c1a1a, row: '本隊の奥', leaders: [], blocks: [{ name: '島津の後備え 西四' }, { name: '島津の後備え 西五' }, { name: '島津の後備え 西六' }], ranks: 4, far: true, tLazy: true, moves: hAm(-64, -150, S / 4) },
    { key: 'shzB3', name: '島津の後備え 西寄り', side: 1, x: -50, z: -218, w: 39, d: 12, count: 600, facing: 0, flag: 'shimazu', armor: 0x1c1a1a, row: '本隊の奥', leaders: [], blocks: [{ name: '薩摩勢 一番' }, { name: '薩摩勢 二番' }, { name: '薩摩勢 三番' }], ranks: 4, far: true, tLazy: true, moves: hAm(-22, -146) },
    { key: 'shzB4', name: '家久の旗本の奥', side: 1, x: 0, z: -220, w: 39, d: 12, count: 600, facing: 0, flag: 'shimazu', armor: 0x1c1a1a, row: '本隊の奥', leaders: [], blocks: [{ name: '家久の旗本 後ろの一' }, { name: '家久の旗本 後ろの二' }, { name: '家久の旗本 後ろの三' }], ranks: 4, far: true, tLazy: true, moves: hAm(22, -156) },
    { key: 'shzB5', name: '島津の後備え 東寄り', side: 1, x: 50, z: -218, w: 39, d: 12, count: 600, facing: 0, flag: 'shimazu', armor: 0x1c1a1a, row: '本隊の奥', leaders: [], blocks: [{ name: '大隅勢 一番' }, { name: '大隅勢 二番' }, { name: '大隅勢 三番' }], ranks: 4, far: true, tLazy: true, moves: hAm(64, -146) },
    { key: 'shzB6', name: '島津の後備え 東', side: 1, x: 100, z: -218, w: 39, d: 12, count: 600, facing: 0, flag: 'shimazu', armor: 0x1c1a1a, row: '本隊の奥', leaders: [], blocks: [{ name: '日向勢 一番' }, { name: '日向勢 二番' }, { name: '日向勢 三番' }], ranks: 4, far: true, tLazy: true, moves: hAm(78, -36, -S * 0.75) },
    { key: 'shzB7', name: '島津の後備え 東の端', side: 1, x: 150, z: -218, w: 39, d: 12, count: 600, facing: 0, flag: 'shimazu', armor: 0x1c1a1a, row: '本隊の奥', leaders: [], blocks: [{ name: '島津の後備え 東一' }, { name: '島津の後備え 東二' }, { name: '島津の後備え 東三' }], ranks: 4, far: true, tLazy: true, moves: hAm(124, -132, -S / 4) },
    { key: 'shzM1', name: '島津の尾根の備 西の端', side: 1, x: -150, z: -180, w: 26, d: 12, count: 400, facing: 0, flag: 'shimazu', armor: 0x1c1a1a, row: '尾根の西', leaders: [], blocks: [{ name: '尾根の西の備 一' }, { name: '尾根の西の備 二' }], ranks: 4, far: true, tLazy: true, moves: hAm(-92, -72, S / 2) },
    { key: 'shzM2', name: '島津の尾根の備 西', side: 1, x: -100, z: -180, w: 26, d: 12, count: 400, facing: 0, flag: 'shimazu', armor: 0x1c1a1a, row: '尾根の西', leaders: [], blocks: [{ name: '尾根の西の備 三' }, { name: '尾根の西の備 四' }], ranks: 4, far: true, tLazy: true, moves: hAm(-80, -112, S / 3) },
    { key: 'shzM3', name: '島津の尾根の備 東', side: 1, x: 122, z: -182, w: 26, d: 12, count: 400, facing: -Math.PI / 6, flag: 'shimazu', armor: 0x1c1a1a, row: '尾根の東', leaders: [], blocks: [{ name: '尾根の東の備 一' }, { name: '尾根の東の備 二' }], ranks: 4, far: true, tLazy: true, moves: hAm(136, -76, -S / 2) },
    { key: 'shzM4', name: '島津の尾根の備 東の端', side: 1, x: 168, z: -180, w: 26, d: 12, count: 400, facing: -Math.PI / 6, flag: 'shimazu', armor: 0x1c1a1a, row: '尾根の東', leaders: [], blocks: [{ name: '尾根の東の備 三' }, { name: '尾根の東の備 四' }], ranks: 4, far: true, tLazy: true, moves: hAm(136, -108, -S / 3) },
  ] },
  // 11/19 係（kaito「天王寺レベルの軍勢」・「追撃するまで兵は一切柵の外に出ない」・docs/fujin/shitaragahara.md）：前は 60秒で 819。
  //   柵（x＝14・7・0）の内（x≦−20）だけに、織田（大宮前の後ろ・佐久間と滝川の間・野々村の後ろ）を家ごとの塊（一塊 44 人）と幟の林で置く。東（+x）を向き、持ち場で待つだけ。
  //   柵の口（大宮前 z−280）の前と、本物の将の陣（ALLIED_POSTS・REAR_POSTS）には重ねない。始めの本人（−16,−261）の 190m 内なので始めに立つ。
  //   上限（realCap）はパソコンだけ この表の分（fujinRealN）を足す＝筋書きの寄せ・新手の空きは前と同じ
  //   withEmpty：表は足すだけなので、陣立ての入れ物の本物（depth_real.js）も前のとおり立てる（本能寺も同じ）
  // 11/20 kaito（K443）「柵の後ろに後方の主力を多く置き、前へ出す」：北だけだった備を南（前田・福富・塙・池田・水野・榊原・家康・本多の後ろ）まで柵の全長へ12塊足した
  // 11/19 kaito「後詰めの備ももっとちゃんと前に」：一の列 x−38→−24・二の列 x−95〜−100→−50（柵の後ろの将 x−10 のすぐ後ろに二重に厚く）
  // 11/28 クラウド設楽原（K732⑥ パソコンの重さ・150秒で兵2275人・休む兵0）：パソコンでも遠くで待つ備の計算を休ませ（idleFarPc・根白坂と同じ）、
  //   柵から六十m 後ろの二の列（x−50）だけ、相手の近さの線を二十m に縮める（idleFarFoe。柵の外の敵では起きない・柵を越えて来れば〇・五秒で起きる。
  //   柵のすぐ後ろの一の列は前のとおり五十m＝柵の外の敵を撃ち・突く。狙いのある兵は兵ごとに起きたまま）
  shitaragahara: { tQueueFrom: 0.5, stayPut: true, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, idleFarPc: true, idleFarFoe: { row: '柵の内 二の列', r: 20 }, noboriAll: true, nbTouch: [4, 2], rows: [
    { key: 'oL2a', name: '佐久間の後備え', side: 0, x: -50, z: -420, w: 39, d: 12, count: 600, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '佐久間の後備え 一' }, { name: '佐久間の後備え 二' }, { name: '佐久間の後備え 三' }], ranks: 4 },
    { key: 'oL2b', name: '滝川の後備え', side: 0, x: -50, z: -370, w: 39, d: 12, count: 600, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '滝川の後備え 一' }, { name: '滝川の後備え 二' }, { name: '滝川の後備え 三' }], ranks: 4 },
    { key: 'oL2c', name: '大宮前の後備え', side: 0, x: -50, z: -310, w: 39, d: 12, count: 600, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '大宮前の後備え 一' }, { name: '大宮前の後備え 二' }, { name: '大宮前の後備え 三' }], ranks: 4 },
    { key: 'oL2d', name: '羽柴の先手', side: 0, x: -50, z: -250, w: 39, d: 12, count: 600, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '羽柴の先手 一' }, { name: '羽柴の先手 二' }, { name: '羽柴の先手 三' }], ranks: 4 },
    { key: 'oL2e', name: '丹羽の先手', side: 0, x: -50, z: -190, w: 39, d: 12, count: 600, facing: S / 2, flag: 'sujikai', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '丹羽の先手 一' }, { name: '丹羽の先手 二' }, { name: '丹羽の先手 三' }], ranks: 4 },
    { key: 'oL2f', name: '野々村の後備え', side: 0, x: -50, z: -130, w: 39, d: 12, count: 600, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '野々村の後備え 一' }, { name: '野々村の後備え 二' }, { name: '野々村の後備え 三' }], ranks: 4 },
    { key: 'oL1a', name: '佐久間の脇備え', side: 0, x: -12, z: -400, w: 26, d: 12, count: 400, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 一の列', leaders: [], blocks: [{ name: '佐久間の脇備え 一' }, { name: '佐久間の脇備え 二' }], ranks: 4 },
    { key: 'oL1b', name: '野々村の脇備え', side: 0, x: -12, z: -228, w: 26, d: 12, count: 400, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 一の列', leaders: [], blocks: [{ name: '野々村の脇備え 一' }, { name: '野々村の脇備え 二' }], ranks: 4 },
    { key: 'oL1c', name: '柴田の先手', side: 0, x: -12, z: -165, w: 26, d: 12, count: 400, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 一の列', leaders: [], blocks: [{ name: '柴田の先手 一' }, { name: '柴田の先手 二' }], ranks: 4 },
    { key: 'oL1d', name: '佐々の後備え', side: 0, x: -12, z: -118, w: 26, d: 12, count: 400, facing: S / 2, flag: 'shuro', armor: 0x2e2a26, row: '柵の内 一の列', leaders: [], blocks: [{ name: '佐々の後備え 一' }, { name: '佐々の後備え 二' }], ranks: 4 },
    { key: 'oL2s0', name: '前田の後備え', side: 0, x: -50, z: -65, w: 39, d: 12, count: 600, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '前田の後備え 一' }, { name: '前田の後備え 二' }, { name: '前田の後備え 三' }], ranks: 4 },
    { key: 'oL2s1', name: '福富の後備え', side: 0, x: -50, z: -5, w: 39, d: 12, count: 600, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '福富の後備え 一' }, { name: '福富の後備え 二' }, { name: '福富の後備え 三' }], ranks: 4 },
    { key: 'oL2s2', name: '塙の後備え', side: 0, x: -50, z: 55, w: 39, d: 12, count: 600, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '塙の後備え 一' }, { name: '塙の後備え 二' }, { name: '塙の後備え 三' }], ranks: 4 },
    { key: 'oL2s3', name: '池田の後備え', side: 0, x: -50, z: 115, w: 39, d: 12, count: 600, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '池田の後備え 一' }, { name: '池田の後備え 二' }, { name: '池田の後備え 三' }], ranks: 4 },
    { key: 'oL2s4', name: '水野の後備え', side: 0, x: -50, z: 175, w: 39, d: 12, count: 600, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '水野の後備え 一' }, { name: '水野の後備え 二' }, { name: '水野の後備え 三' }], ranks: 4 },
    { key: 'oL2s5', name: '榊原の後備え', side: 0, x: -50, z: 235, w: 39, d: 12, count: 600, facing: S / 2, flag: 'tokugawa', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '榊原の後備え 一' }, { name: '榊原の後備え 二' }, { name: '榊原の後備え 三' }], ranks: 4 },
    { key: 'oL2s6', name: '家康旗本の後備え', side: 0, x: -50, z: 295, w: 39, d: 12, count: 600, facing: S / 2, flag: 'tokugawa', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '家康旗本の後備え 一' }, { name: '家康旗本の後備え 二' }, { name: '家康旗本の後備え 三' }], ranks: 4 },
    { key: 'oL2s7', name: '本多の後備え', side: 0, x: -50, z: 405, w: 39, d: 12, count: 600, facing: S / 2, flag: 'tokugawa', armor: 0x2e2a26, row: '柵の内 二の列', leaders: [], blocks: [{ name: '本多の後備え 一' }, { name: '本多の後備え 二' }, { name: '本多の後備え 三' }], ranks: 4 },
    { key: 'oL1s0', name: '前田の脇備え', side: 0, x: -12, z: -55, w: 26, d: 12, count: 400, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 一の列', leaders: [], blocks: [{ name: '前田の脇備え 一' }, { name: '前田の脇備え 二' }], ranks: 4 },
    { key: 'oL1s1', name: '塙の脇備え', side: 0, x: -12, z: 90, w: 26, d: 12, count: 400, facing: S / 2, flag: 'oda', armor: 0x2e2a26, row: '柵の内 一の列', leaders: [], blocks: [{ name: '塙の脇備え 一' }, { name: '塙の脇備え 二' }], ranks: 4 },
    { key: 'oL1s2', name: '榊原の脇備え', side: 0, x: -12, z: 200, w: 26, d: 12, count: 400, facing: S / 2, flag: 'tokugawa', armor: 0x2e2a26, row: '柵の内 一の列', leaders: [], blocks: [{ name: '榊原の脇備え 一' }, { name: '榊原の脇備え 二' }], ranks: 4 },
    { key: 'oL1s3', name: '家康の脇備え', side: 0, x: -12, z: 300, w: 26, d: 12, count: 400, facing: S / 2, flag: 'tokugawa', armor: 0x2e2a26, row: '柵の内 一の列', leaders: [], blocks: [{ name: '家康の脇備え 一' }, { name: '家康の脇備え 二' }], ranks: 4 },
  ] },
  // 11/19 係（kaito「天王寺レベルの軍勢」・本能寺の物差し＝明智勢 約一万三千が寺の四方の通りを埋める・docs/fujin/honnoji.md）：前は 60秒で 247。
  //   寺（築地 x −151〜−31・z −16〜104）の外の四方の通り（西＝油小路 x−164 とその西・北＝六角 z−30・南＝蛸薬師 z119・東＝西洞院の外 x−10 と町の通り x27）に、
  //   明智の塊（一塊 44 人・桔梗の幟）を寺へ向けて置く。門（表門 −31,50・北の脇門 −48・裏門 z76・勝手口 −47）の口と、北の築地を越える所（−66）は空ける。
  //   寺と家の中には置かない。持ち場で待つだけ（noEngage：塀の内の織田に寄せない。寄せは台本の波が出す）。信長方（百ほど）は足さない
  //   幟の林は後ろの空いた行だけ（nobori）。油小路と西洞院の通りの行は、塊の後ろがすぐ町家なので幟を立てない（屋根を突き抜けた）
  honnoji: { withEmpty: true, deep: true, keep: true, idleFar: true, nbTouch: [4, 2], rows: [
    // 西（油小路）
    { key: 'akW1', name: '明智秀満の手 油小路の北', side: 1, x: -164, z: 10, w: 39, d: 8, count: 600, facing: S / 2, flag: 'akechi', armor: 0x2a2622, row: '油小路', leaders: [], blocks: [{ name: '油小路の備 一' }, { name: '油小路の備 二' }, { name: '油小路の備 三' }], ranks: 4, noEngage: true },
    { key: 'akW2', name: '明智秀満の手 油小路の中', side: 1, x: -164, z: 46, w: 39, d: 8, count: 600, facing: S / 2, flag: 'akechi', armor: 0x2a2622, row: '油小路', leaders: [], blocks: [{ name: '油小路の備 四' }, { name: '油小路の備 五' }, { name: '油小路の備 六' }], ranks: 4, noEngage: true },
    { key: 'akW3', name: '明智秀満の手 油小路の南', side: 1, x: -164, z: 96, w: 26, d: 8, count: 400, facing: S / 2, flag: 'akechi', armor: 0x2a2622, row: '油小路', leaders: [], blocks: [{ name: '油小路の備 七' }, { name: '油小路の備 八' }], ranks: 4, noEngage: true },
    { key: 'akWo1', name: '明智の後備え 油小路の西 北', side: 1, x: -196, z: 0, w: 39, d: 8, count: 600, facing: S / 2, flag: 'akechi', armor: 0x2a2622, row: '油小路の西', leaders: [], blocks: [{ name: '油小路の西の備 一' }, { name: '油小路の西の備 二' }, { name: '油小路の西の備 三' }], tN: 3, ranks: 4, noEngage: true, nobori: true },
    { key: 'akWo2', name: '明智の後備え 油小路の西 中', side: 1, x: -196, z: 44, w: 39, d: 8, count: 600, facing: S / 2, flag: 'akechi', armor: 0x2a2622, row: '油小路の西', leaders: [], blocks: [{ name: '油小路の西の備 四' }, { name: '油小路の西の備 五' }, { name: '油小路の西の備 六' }], tN: 3, ranks: 4, noEngage: true, nobori: true },
    { key: 'akWo3', name: '明智の後備え 油小路の西 南', side: 1, x: -196, z: 88, w: 39, d: 8, count: 600, facing: S / 2, flag: 'akechi', armor: 0x2a2622, row: '油小路の西', leaders: [], blocks: [{ name: '油小路の西の備 七' }, { name: '油小路の西の備 八' }, { name: '油小路の西の備 九' }], tN: 3, ranks: 4, noEngage: true, nobori: true },
    // 北（六角）
    // 11/20 cloud-05（kaito_now ② 司令塔の判断・数え docs/status/honnoji_street_count_1120.md：215秒で北の通り19人・東53・南74）：
    //   ①六角の備（akN1・akN2）は寄せの波（fujin_wake.js）で起こさない（_neHold）。前は門の段で寺の塀ぎわと表門へ引かれて北が空いた
    //   ②携帯の本物の数（上限二百五十）の内訳：六角の塊は一つ十人（tN 10・前は五人）。その分、通りの奥の後備え（油小路の西 akWo1〜3・町の通りの南 akE4・E5）と
    //   一番厚い蛸薬師の西（akS1）を一つ三人に（携帯で北 +25／ほか −34。総数は前より減る）
    { key: 'akWo4', name: '明智の後備え 油小路の西 六角の辻', side: 1, x: -196, z: -40, w: 39, d: 8, count: 600, facing: S / 4, flag: 'akechi', armor: 0x2a2622, row: '油小路の西', leaders: [], blocks: [{ name: '六角の辻の備 一' }, { name: '六角の辻の備 二' }, { name: '六角の辻の備 三' }], ranks: 4, noEngage: true, nobori: true },
    { key: 'akN1', name: '斎藤利三の手 六角の西', side: 1, x: -135, z: -30, w: 39, d: 8, count: 600, facing: 0, flag: 'akechi', armor: 0x2a2622, row: '六角', leaders: [], blocks: [{ name: '六角の備 一' }, { name: '六角の備 二' }, { name: '六角の備 三' }], _neHold: true, tN: 10, ranks: 4, noEngage: true, nobori: true },
    { key: 'akN2', name: '斎藤利三の手 六角の中', side: 1, x: -96, z: -30, w: 26, d: 8, count: 400, facing: 0, flag: 'akechi', armor: 0x2a2622, row: '六角', leaders: [], blocks: [{ name: '六角の備 四' }, { name: '六角の備 五' }], _neHold: true, tN: 10, ranks: 4, noEngage: true, nobori: true },
    // 南（蛸薬師）
    { key: 'akS1', name: '明智光秀の手 蛸薬師の西', side: 1, x: -133, z: 119, w: 39, d: 8, count: 600, facing: S, flag: 'akechi', armor: 0x2a2622, row: '蛸薬師', leaders: [], blocks: [{ name: '蛸薬師の備 一' }, { name: '蛸薬師の備 二' }, { name: '蛸薬師の備 三' }], tN: 3, ranks: 4, noEngage: true, nobori: true },
    { key: 'akS2', name: '明智光秀の手 蛸薬師の中', side: 1, x: -109, z: 119, w: 13, d: 8, count: 200, facing: S, flag: 'akechi', armor: 0x2a2622, row: '蛸薬師', leaders: [], blocks: [{ name: '蛸薬師の備 四' }], ranks: 4, noEngage: true, nobori: true },
    // 蛸薬師の木戸（柱 x−98・−84）の口は空ける
    { key: 'akS3', name: '明智光秀の手 蛸薬師の東', side: 1, x: -76, z: 119, w: 13, d: 8, count: 200, facing: S, flag: 'akechi', armor: 0x2a2622, row: '蛸薬師', leaders: [], blocks: [{ name: '蛸薬師の備 五' }], ranks: 4, noEngage: true, nobori: true },
    // 東（西洞院の外・町の通り x27）
    { key: 'akE1', name: '明智光忠の手 西洞院の北', side: 1, x: -10, z: 4, w: 26, d: 8, count: 400, facing: -S / 2, flag: 'akechi', armor: 0x2a2622, row: '西洞院', leaders: [], blocks: [{ name: '西洞院の備 一' }, { name: '西洞院の備 二' }], ranks: 4, noEngage: true },
    { key: 'akE2', name: '明智光忠の手 西洞院の南', side: 1, x: -10, z: 98, w: 26, d: 8, count: 400, facing: -S / 2, flag: 'akechi', armor: 0x2a2622, row: '西洞院', leaders: [], blocks: [{ name: '西洞院の備 三' }, { name: '西洞院の備 四' }], ranks: 4, noEngage: true },
    { key: 'akE3', name: '明智の後備え 町の通りの北', side: 1, x: 27, z: 10, w: 39, d: 8, count: 600, facing: -S / 2, flag: 'akechi', armor: 0x2a2622, row: '町の通り', leaders: [], blocks: [{ name: '町の通りの備 一' }, { name: '町の通りの備 二' }, { name: '町の通りの備 三' }], ranks: 4, noEngage: true },
    { key: 'akE4', name: '明智の後備え 町の通りの南', side: 1, x: 27, z: 60, w: 39, d: 8, count: 600, facing: -S / 2, flag: 'akechi', armor: 0x2a2622, row: '町の通り', leaders: [], blocks: [{ name: '町の通りの備 四' }, { name: '町の通りの備 五' }, { name: '町の通りの備 六' }], tN: 3, ranks: 4, noEngage: true },
    { key: 'akE5', name: '明智の後備え 町の通りの南の辻', side: 1, x: 27, z: 110, w: 26, d: 8, count: 400, facing: -S / 2, flag: 'akechi', armor: 0x2a2622, row: '町の通り', leaders: [], blocks: [{ name: '町の通りの備 七' }, { name: '町の通りの備 八' }], tN: 3, ranks: 4, noEngage: true },
  ] },
  // 11/19 係 army-07（kaito「天王寺レベルの軍勢」・田野 docs/fujin/tano.md）：日川の谷は道（z≈0）の両脇の細い平地だけが歩ける（傾き 0.7 超の山が両側）。
  //   滝川勢（約四千）を道の脇（z±14・±28）に、本人の後ろ（西 x−215〜−95）へ東向きの家ごとの塊で置く。道（z±6）と武田方の東には置かない。武田は史実どおり少数
  // 11/21 クラウド（田野の持ち主）：K456 の付け直しが滝川の塊を武将の横（谷の外の斜面 z±45）へ移し、act bot 50秒に「滝川の後備え 4 一」が斜面で重なり止まった。谷道の両脇の持ち場のままにする
  // 11/28 21:45 クラウド 田野の持ち主（K564）：mem=4 の携帯（予算205）で15〜105秒が 217〜222＝本人の八十m 内の後備えは上限＋12 まで立った。記憶の予算のある携帯だけ上乗せを −12（近くも上限で止める・パソコンと記憶の多い端末は今まで通り）
  // 12/09 クラウドわ K834：田野は地面の端だけ広げ、谷道の脇の後備えは動かさない（倍を掛けると z±14・±28 が谷の外の斜面へ出る）
  tano: { wideMap: (r) => ({ x: r.x, z: r.z }), withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, noAttach: [0], nbTouch: [4, 2], tRoomMem: -12, rows: [
    // 12/25 13:00 UTC クラウド 田野の持ち主（描かずの試しで地面を測った：x−195〜−85 の谷の歩ける幅は谷の芯±十一m ほど（谷の芯 z−4〜+4）。
    //   前の並び（四列 z±14・+24・−28・幅三十）は小組の持ち場の半分余りが歩けない斜面（z＋15〜＋44・−19〜−43）に掛かり、『12 一』は (−103,42) の斜面に立ったまま、
    //   『12 一』『16 二』『11 一』『14 一』が斜面で二十秒止まる★を何度も出した）→ 十六の塊を谷の芯の両側（芯±六m・幅八m）に八つの間（x−191〜−114・十一m おき・奥行き九m）で縦に並べる
    //   （長蛇の陣・人数と名は同じ。本人の始めの所 −110 より後ろに置き、前の画面に映る兵を増やさない（−90 まで並べた時は重さの帳で描く回数 155→248）。−147 の下は陣幕と重なるので西の端の窪みへ）
    blk('tnO00', '滝川の後備え 1', 0, -191, 10, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO01', '滝川の後備え 2', 0, -191, -2, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO02', '滝川の後備え 3', 0, -180, 8, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO03', '滝川の後備え 4', 0, -180, -4, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO10', '滝川の後備え 5', 0, -169, 7, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO11', '滝川の後備え 6', 0, -169, -5, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO12', '滝川の後備え 7', 0, -158, 4, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO13', '滝川の後備え 8', 0, -158, -8, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO20', '滝川の後備え 9', 0, -147, 3, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO21', '滝川の後備え 10', 0, -205, -14, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO22', '滝川の後備え 11', 0, -136, 4, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO23', '滝川の後備え 12', 0, -136, -8, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO30', '滝川の後備え 13', 0, -125, 2, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO31', '滝川の後備え 14', 0, -125, -10, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO32', '滝川の後備え 15', 0, -114, 3, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
    blk('tnO33', '滝川の後備え 16', 0, -114, -9, 3, S / 2, 'oda', '織田 谷の道の脇', { w: 8, d: 9 }),
  ] },
  // 11/21 kaito（山崎「敵が全員奥で当たらない・少ない」）：明智の備は十八塊（約二千四百人）を川の北 z−58〜−124 に前へ出し、noEngage を外して共通の寄せ（fujinAdvance）で斬り合いへ出る。far＝260m で立つ。
  // 11/19 係 army-07（kaito「天王寺レベルの軍勢」・山崎 docs/fujin/t01_yamazaki.md）：南（+z）の羽柴勢（四万）を街道（x−22 の前）と川の南の野に、北の明智勢（一万六千）を川の北の野に、家ごとの塊（一塊 44 人）と幟で置く。西の天王山の斜面（x≦−130）・街道（x−35〜−10）には置かない。持ち場で待つだけ
  // 11/21 cloud-05（司令塔・山崎 act bot「兵が戦場の外に出た」(-60,211)）：羽柴の後備えの三列（z 185・210・235）を場の端（moveLim 210）の内の z 172・185・198 へ寄せた（塊の奥行き十二m も端の内）
  // 11/28 15:05 UTC クラウド 山崎の持ち主（K564・act bot --mobile 592秒『明智の備 4 二』5人が (111,13) で重なり止まり・前にも 14 一 (117,-86)・4 二 (113,-59)）：
  //   東の列（x105・幅39＝x85〜125）が淀川（x98〜120・深さ2.6）の中に立っていた。東の列を x86・幅24（x74〜98）へ、隣の列を x60→54 へ（兵の数は同じ）
  // 12/12 06:30 UTC クラウド 山崎の持ち主（K564）：携帯の一秒ごとの数えで、上限の手前（230〜250）で後備えの行（24人）が立ち 260〜308 に越えた→tHard（立てた後に上限の内の時だけ立てる・三木と同じ）
  t01_yamazaki: { leashAll: true, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], tHard: true, rows: [
    blk('ymH1', '羽柴の後備え 1', 0, -100, 172, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH2', '羽柴の後備え 2', 0, -58, 172, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH3', '羽柴の後備え 3', 0, 26, 172, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH4', '羽柴の後備え 4', 0, 68, 172, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    // 12/05 クラウド 山崎の持ち主：後備え 5・10（x110・幅39＝x90〜130）が淀川（芯 x≈99・幅22）の中と向こう岸に立ち、持ち場へ戻る兵が川の中 (108,209) に詰まった→川の西の野の前の列へ
    blk('ymH5', '羽柴の後備え 5', 0, 47, 159, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH6', '羽柴の後備え 6', 0, -100, 185, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH7', '羽柴の後備え 7', 0, -58, 185, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH8', '羽柴の後備え 8', 0, 26, 185, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH9', '羽柴の後備え 9', 0, 68, 185, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH10', '羽柴の後備え 10', 0, -79, 159, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH11', '羽柴の後備え 11', 0, -100, 198, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH12', '羽柴の後備え 12', 0, -58, 198, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH13', '羽柴の後備え 13', 0, 26, 198, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymH14', '羽柴の後備え 14', 0, 68, 198, 3, S, 'toyotomi', '羽柴 川の南の野', K1211YM ? { noEngage: false, far: true } : {}),
    blk('ymA1', '明智の備 1', 1, -70, -62, 3, 0, 'akechi', '明智 川の北の野', { noEngage: false, far: true }),
    blk('ymA2', '明智の備 2', 1, -30, -50, 3, 0, 'akechi', '明智 川の北の野', { noEngage: false, far: true }),
    blk('ymA3', '明智の備 3', 1, 15, -50, 3, 0, 'akechi', '明智 川の北の野', { noEngage: false, far: true }),
    blk('ymA4', '明智の備 4', 1, 54, -50, 3, 0, 'akechi', '明智 川の北の野', { noEngage: false, far: true }),
    blk('ymA5', '明智の備 5', 1, 86, -50, 3, 0, 'akechi', '明智 川の北の野', { w: 24, noEngage: false, far: true }),
    blk('ymA6', '明智の備 6', 1, -75, -80, 3, 0, 'akechi', '明智 川の北の野', { noEngage: false, far: true }),
    blk('ymA7', '明智の備 7', 1, -30, -80, 3, 0, 'akechi', '明智 川の北の野', { noEngage: false, far: true }),
    blk('ymA8', '明智の備 8', 1, 15, -80, 3, 0, 'akechi', '明智 川の北の野', { noEngage: false, far: true }),
    blk('ymA9', '明智の備 9', 1, 54, -80, 3, 0, 'akechi', '明智 川の北の野', { noEngage: false, far: true }),
    blk('ymA10', '明智の備 10', 1, 86, -80, 3, 0, 'akechi', '明智 川の北の野', { w: 24, noEngage: false, far: true }),
    blk('ymA11', '明智の備 11', 1, -75, -102, 3, 0, 'akechi', '明智 川の北の野', K1211YM ? { noEngage: true, far: true } : { noEngage: false, far: true }),
    blk('ymA12', '明智の備 12', 1, -30, -102, 3, 0, 'akechi', '明智 川の北の野', K1211YM ? { noEngage: true, far: true } : { noEngage: false, far: true }),
    blk('ymA13', '明智の備 13', 1, 15, -102, 3, 0, 'akechi', '明智 川の北の野', K1211YM ? { noEngage: true, far: true } : { noEngage: false, far: true }),
    blk('ymA14', '明智の備 14', 1, 54, -102, 3, 0, 'akechi', '明智 川の北の野', K1211YM ? { noEngage: true, far: true } : { noEngage: false, far: true }),
    blk('ymA15', '明智の備 15', 1, 86, -102, 3, 0, 'akechi', '明智 川の北の野', K1211YM ? { w: 24, noEngage: true, far: true } : { w: 24, noEngage: false, far: true }),
    blk('ymA16', '明智の備 16', 1, -75, -124, 3, 0, 'akechi', '明智 川の北の野', K1211YM ? { noEngage: true, far: true } : { noEngage: false, far: true }),
    blk('ymA17', '明智の備 17', 1, -30, -124, 3, 0, 'akechi', '明智 川の北の野', K1211YM ? { noEngage: true, far: true } : { noEngage: false, far: true }),
    blk('ymA18', '明智の備 18', 1, 86, -124, 3, 0, 'akechi', '明智 川の北の野', K1211YM ? { w: 24, noEngage: true, far: true } : { w: 24, noEngage: false, far: true }),
  ] },
  // 11/19 係 army-07（賤ヶ岳 docs/fujin/t02_shizugatake.md）：余呉湖（楕円 −41,70・80×145）の水と砦の道には置かない。羽柴は砦の東と西の野、柴田は湖の西の岸の野（佐久間の下り）に塊で置く
  // 11/30 stall_kick 係 Mac（K659）：携帯は上限の十二人手前で立て止める（room 0 だと 250 で羽柴の後備え・柴田の備が六〜十二人ずつ立ち、45・60・80秒に 252〜256）。パソコンは今まで通り
  t02_shizugatake: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, tRoom: -12, tRoomPC: 0, nbTouch: [4, 2], rows: [
    blk('szH1', '羽柴の後備え 1', 0, 100, 160, 3, S, 'toyotomi', '羽柴 砦の脇'),
    blk('szH2', '羽柴の後備え 2', 0, 100, 200, 3, S, 'toyotomi', '羽柴 砦の脇'),
    blk('szH3', '羽柴の後備え 3', 0, 100, 240, 3, S, 'toyotomi', '羽柴 砦の脇'),
    blk('szH4', '羽柴の後備え 4', 0, 100, 280, 3, S, 'toyotomi', '羽柴 砦の脇'),
    blk('szH5', '羽柴の後備え 5', 0, -130, 300, 3, S, 'toyotomi', '羽柴 砦の脇'),
    blk('szH6', '羽柴の後備え 6', 0, -130, 335, 3, S, 'toyotomi', '羽柴 砦の脇'),
    blk('szH7', '羽柴の後備え 7', 0, 110, 300, 3, S, 'toyotomi', '羽柴 砦の脇'),
    blk('szH8', '羽柴の後備え 8', 0, 110, 340, 3, S, 'toyotomi', '羽柴 砦の脇'),
    blk('szS1', '柴田の備 1', 1, -150, 150, 3, 0, 'oda', '柴田 湖の西'),
    blk('szS2', '柴田の備 2', 1, -150, 185, 3, 0, 'oda', '柴田 湖の西'),
    blk('szS3', '柴田の備 3', 1, -150, 220, 3, 0, 'oda', '柴田 湖の西'),
    blk('szS4', '柴田の備 4', 1, -190, 150, 3, 0, 'oda', '柴田 湖の西'),
    blk('szS5', '柴田の備 5', 1, -190, 185, 3, 0, 'oda', '柴田 湖の西'),
    blk('szS6', '柴田の備 6', 1, -190, 220, 3, 0, 'oda', '柴田 湖の西'),
  ] },
  // 11/19 係 army-07（小牧 docs/fujin/t03_komaki.md）：北の楽田の前の野に羽柴勢（七万）、南の小牧山の東の野に徳川・信雄勢（三万）。兵の歩ける枠は z±112 ほどなので、その内（砦と秀吉の本陣の左右の野）に置く。小牧山の丘（x−140〜−60・z100〜160）と二重堀の砦（−75,−4）の前には置かない
  t03_komaki: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('kmH1', '羽柴の後備え 1', 0, -125, -100, 3, 0, 'toyotomi', '羽柴 楽田の前'),
    blk('kmH2', '羽柴の後備え 2', 0, -125, -70, 3, 0, 'toyotomi', '羽柴 楽田の前'),
    blk('kmH3', '羽柴の後備え 3', 0, -125, -40, 3, 0, 'toyotomi', '羽柴 楽田の前'),
    blk('kmH4', '羽柴の後備え 4', 0, -125, -10, 3, 0, 'toyotomi', '羽柴 楽田の前'),
    blk('kmH5', '羽柴の後備え 5', 0, 50, -100, 3, 0, 'toyotomi', '羽柴 楽田の前'),
    blk('kmH6', '羽柴の後備え 6', 0, 50, -70, 3, 0, 'toyotomi', '羽柴 楽田の前'),
    blk('kmH7', '羽柴の後備え 7', 0, 50, -40, 3, 0, 'toyotomi', '羽柴 楽田の前'),
    blk('kmH8', '羽柴の後備え 8', 0, 95, -100, 3, 0, 'toyotomi', '羽柴 楽田の前'),
    blk('kmH9', '羽柴の後備え 9', 0, 95, -70, 3, 0, 'toyotomi', '羽柴 楽田の前'),
    blk('kmH10', '羽柴の後備え 10', 0, 95, -40, 3, 0, 'toyotomi', '羽柴 楽田の前'),
    blk('kmT1', '徳川の備 1', 1, 30, 110, 3, S, 'tokugawa', '徳川 小牧山の東', K845W),
    blk('kmT2', '徳川の備 2', 1, 70, 110, 3, S, 'tokugawa', '徳川 小牧山の東', K845W),
    blk('kmT3', '徳川の備 3', 1, K845W.noEngage ? 88 : 110, 110, 3, S, 'tokugawa', '徳川 小牧山の東', K845W),
    blk('kmT4', '徳川の備 4', 1, 30, 85, 3, S, 'tokugawa', '徳川 小牧山の東', K845W),
    blk('kmT5', '徳川の備 5', 1, 70, 85, 3, S, 'tokugawa', '徳川 小牧山の東', K845W),
    blk('kmT6', '徳川の備 6', 1, K845W.noEngage ? 88 : 110, 85, 3, S, 'tokugawa', '徳川 小牧山の東', K845W),
    // 11/20 クラウド（K386「何千対何千」・敵の徳川勢が薄い 725）：小牧山の東の野の南側・東側に徳川・信雄勢の塊を足す
    blk('kmT7', '織田信雄の備 1', 1, -10, 110, 3, S, 'tokugawa', '信雄 小牧山の東', K845W),
    blk('kmT8', '織田信雄の備 2', 1, -10, 85, 3, S, 'tokugawa', '信雄 小牧山の東', K845W),
    // 11/21 クラウド 小牧の持ち主：二の備（x140）が中入りの夜明けの道（SROAD (141,76)→(146,96)→(151,124)）の上に立ち、⑦の行き先 (146,96) の五 m 先が徳川の塊だった。
    //   密かに抜ける道の脇に徳川が並ぶのは筋書きに反する→二の備を小牧山の東の野の z60 の列へ移し、z60 の列を道から十七 m 以上離す
    // 12/10 JPjoy（act bot --mobile 小牧 355秒 倒れ：⑥ 五条川の渡しの手前 (168,53) で、段で起こされた（K457）z60 の列の『井伊の赤備えの後備え』に囲まれた）：
    //   中入りは密かに抜ける筋書き。小牧山の東の徳川・信雄の備は全部持ち場で待たせる（史実も小牧山から動かず、追ったのは別の手）。⑧ 岩崎城への夜明けの道 (190,134) の脇に居た x110 の列は x88 へ寄せる（act bot 451秒 倒れ）（?k845w=0 で前）
    blk('kmT9', '徳川の二の備 1', 1, -20, 60, 3, S, 'tokugawa', '徳川 小牧山の東', K845W),
    blk('kmT10', '徳川の二の備 2', 1, 20, 60, 3, S, 'tokugawa', '徳川 小牧山の東', K845W),
    blk('kmT11', '徳川の旗本の後備え', 1, 60, 60, 3, S, 'tokugawa', '徳川 小牧山の東', K845W),
    blk('kmT12', '井伊の赤備えの後備え', 1, 100, 60, 3, S, 'tokugawa', '徳川 小牧山の東', K845W),
  ] },
  // 11/19 クラウド k365-cloud-37（遠景の大軍・120秒の並べ見で一番薄い：千代川の岸の夜に柵の内の幟だけ・司令塔の許し）：
  //   秀吉の囲みの付城（b_tottori.js の TOTTORI_ATTACK＝円護寺・雁金山・太閤ヶ平。軽い兵は 11/4 kaito AP9・AV4 で置かない）に本物の備を立てる。
  //   本人の岸から 200m 先なので far（260m の内で立てる）。持ち場で待つだけ・味方・勝ち負けの組に入らない（敵味方の強さは変えない）
  // 11/19 係（kaito 11/19「天王寺レベルの軍勢」：課金の入口の四戦の 60秒の両軍の本物を千八百以上に。前は 桶狭間 284・森部 318・墨俣 291・稲葉山 231）：
  //   家ごとの塊（blk・一塊 44 人）と幟の林。持ち場で待つだけ（noEngage）・勝ち負けの組に入らない（keep で枠の外しにも消えない）。
  //   主人公の道・任務の場所・建物・柵・川には置かない。遠い行は lazy（近づけば立つ）・far は 260m の内で立つ（携帯は tLazy で 140m）。
  //   withEmpty：表は足すだけ（陣立ての入れ物の本物も前のとおり）。idleFar：携帯で遠く待つだけの塊を休ませる（idle_far.js）
  // 桶狭間（docs/fujin/okehazama.md：今川の本陣の周り六千・信長二千足らず）。座標は戦場の座標（b_okehazama.js の fieldPoint をかけた後）。
  //   織田は雨の谷（P1 の道 z−20〜−35）の南に信長の本隊の残り、今川は義元の本陣（110,33）の南・東・北の坂に休む備（地形の細かい所 x≦165 の内）。
  //   突撃の道（46,−2→76,28→112,33）と本陣の幕の内の周り二十五 m は空ける
  // 11/30 クラウドす（K659・mem_budget 300 --mobile 描かず 5秒刻み：始め 286・待ちの段 295・本陣の段 293＝上限250越え。越えはこの表の後から立つ塊の波）：
  //   tRoom −60＝携帯だけ、本物の兵が 190 を越える間は表の塊を立てず取っておく（パソコンは変えない）
  okehazama: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], tRoom: -60, rows: mkImagawaWide([
    blkF('okO1', '信長の馬廻りの後ろ', 0, -20, -72, 3, S / 2, 'eiraku', '織田 谷の南'),
    blkF('okO2', '信長の本隊の徒', 0, -62, -66, 3, S / 2, 'oda', '織田 谷の南'),
    blkF('okO3', '信長の本隊の後ろ', 0, -100, -58, 2, S / 2, 'oda', '織田 谷の南'),
    blkF('okI1', '今川の本陣南の坂の備', 1, 96, -52, 3, -S / 2, 'imagawa', '今川 本陣の南'),
    // 11/20 K365 クラウド38：井伊直盛の手＝彦根橘・松井宗信の手＝竹輪に九枚笹（b_okehazama.js の II_FLAG・MATSUI_FLAG と同じ。出所 docs/evidence_now/kamon_1120）
    blkF('okI2', '井伊の後備え', 1, 142, -44, 3, -S / 2, 'sashi:tachibana:#ece6d6:#201f1c', '今川 本陣の南'),
    blkF('okI3', '今川の旗本の東の備', 1, 150, 0, 3, -S / 2, 'imagawa', '今川 本陣の東'),
    blkF('okI4', '今川の旗本の東の二の手', 1, 148, 62, 3, -S / 2, 'imagawa', '今川 本陣の東'),
    blkF('okI5', '今川の後備え 南', 1, 112, -96, 3, -S / 2, 'imagawa', '今川 本陣の奥'),
    blkF('okI6', '今川の後備え 中', 1, 152, -86, 3, -S / 2, 'imagawa', '今川 本陣の奥'),
    blkF('okI7', '今川の後備え 北', 1, 150, 116, 3, -S / 2, 'imagawa', '今川 本陣の奥'),
    blkF('okI8', '今川の本陣北の坂の備', 1, 130, 100, 3, -S * 0.75, 'imagawa', '今川 本陣の北'),
    blkF('okI9', '今川の北の休む備', 1, 82, 108, 3, -S * 0.75, 'imagawa', '今川 本陣の北'),
    blkF('okI10', '松井の後備え', 1, 60, -66, 3, -S / 2, 'sashi:takewa_sasa:#ece6d6:#201f1c', '今川 本陣の南'),
  ]) },
  // 高遠城（docs/fujin/takato.md：織田 三万・武田 三千）。大手の東（+x）と西の搦手に織田、曲輪の南北の脇に武田。主人公の道（z±20）は空ける
  // 11/28 20:55 クラウド 高遠の持ち主（K582 act bot --mobile 261秒★★『武田の曲輪の備え a3 一』5人が (172,-91) に重なる）：曲輪の脇の武田の行が K456 の付け直しで
  //   城の外の寄せ道 (110,-5) の武将の横へ持ち場を移され、画面の外から北の崖下 z=-91 を東西に滑り続けた。布陣図（docs/fujin/takato.md）の通り城方は付け直さない（岐阜城・木津と同じ noAttach）
  //   11/28 22:00 クラウド 高遠の持ち主（K582 act bot★★『大手の寄せ手の脇 北 二』が北の崖下 (161,-91) で重なる）：heightAt・walkable を測ると台地は z −60〜82、
  //   北の切岸 z −90〜−66・南の切岸 z 88〜112 は歩けず、その外は三峰川・藤沢川の川原。持ち場（横幅 ±20）が切岸に掛かる行を台地の内か川原の真ん中へ移す
  // 大手の後ろの備えも将の近くへ付け直すと、北の塀の外から城内の敵を追って止まる。布陣の持ち場を保つ。
  // 12/09 クラウドす K834：WIDE_IDS で広げる時は台地の城と切岸・川の外だけ倍（takato/wide.js の TW。d14 は flipT で同じ形を写す）
  takato: { wideMap: (r) => TW_TK.fw(r.x, r.z), noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('tkOa0', '大手の寄せ手の後ろ a0', 0, 175, -120, 3, -S / 2, 'eiraku', '織田 大手の脇と後ろ'),
    blk('tkOa1', '大手の寄せ手の後ろ a1', 0, 150, -145, 3, -S / 2, 'oda', '織田 大手の脇と後ろ'),
    blk('tkOa2', '大手の寄せ手の後ろ a2', 0, 175, -40, 3, -S / 2, 'eiraku', '織田 大手の脇と後ろ'),
    blk('tkOa3', '大手の寄せ手の後ろ a3', 0, 175, 40, 3, -S / 2, 'oda', '織田 大手の脇と後ろ'),
    blk('tkOa4', '大手の寄せ手の後ろ a4', 0, 150, 145, 3, -S / 2, 'eiraku', '織田 大手の脇と後ろ'),
    blk('tkOa5', '大手の寄せ手の後ろ a5', 0, 175, 140, 3, -S / 2, 'oda', '織田 大手の脇と後ろ'),
    blk('tkOb0', '大手の寄せ手の後ろ b0', 0, 215, -120, 3, -S / 2, 'eiraku', '織田 大手の脇と後ろ', { far: true, tLazy: true }),
    blk('tkOb1', '大手の寄せ手の後ろ b1', 0, 215, -80, 3, -S / 2, 'oda', '織田 大手の脇と後ろ', { far: true, tLazy: true }),
    blk('tkOb2', '大手の寄せ手の後ろ b2', 0, 215, -40, 3, -S / 2, 'eiraku', '織田 大手の脇と後ろ', { far: true, tLazy: true }),
    blk('tkOb3', '大手の寄せ手の後ろ b3', 0, 215, 40, 3, -S / 2, 'oda', '織田 大手の脇と後ろ', { far: true, tLazy: true }),
    blk('tkOb4', '大手の寄せ手の後ろ b4', 0, 215, 80, 3, -S / 2, 'eiraku', '織田 大手の脇と後ろ', { far: true, tLazy: true }),
    blk('tkOb5', '大手の寄せ手の後ろ b5', 0, 215, 120, 3, -S / 2, 'oda', '織田 大手の脇と後ろ', { far: true, tLazy: true }),
    blk('tkOw0', '信忠の搦手の後ろ 0', 0, -200, -50, 3, S / 2, 'oda', '織田 搦手の本陣', { far: true, tLazy: true }),
    blk('tkOw1', '信忠の搦手の後ろ 1', 0, -160, -40, 3, S / 2, 'oda', '織田 搦手の本陣', { far: true, tLazy: true }),
    blk('tkOw2', '信忠の搦手の後ろ 2', 0, -200, 40, 3, S / 2, 'oda', '織田 搦手の本陣', { far: true, tLazy: true }),
    blk('tkOw3', '信忠の搦手の後ろ 3', 0, -160, 60, 3, S / 2, 'oda', '織田 搦手の本陣', { far: true, tLazy: true }),
    blk('tkTa0', '武田の曲輪の備え a0', 1, -20, -118, 3, S / 2, 'takeda', '武田 曲輪の脇', { far: true, tLazy: true }),
    blk('tkTa1', '武田の曲輪の備え a1', 1, -20, -55, 3, S / 2, 'takeda', '武田 曲輪の脇'),
    blk('tkTa2', '武田の曲輪の備え a2', 1, -20, 55, 3, S / 2, 'takeda', '武田 曲輪の脇'),
    blk('tkTa3', '武田の曲輪の備え a3', 1, -20, 145, 3, S / 2, 'takeda', '武田 曲輪の脇', { far: true, tLazy: true }),
    blk('tkTb0', '武田の曲輪の備え b0', 1, 30, -118, 3, S / 2, 'takeda', '武田 曲輪の脇', { far: true, tLazy: true }),
    // 12/12 14:10 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1357 の 261秒★★ b1 一 19人が持ち場 (31,−55) で hold のまま重なり、散らしの一秒後に重なり直す）：
    //   台地の北の縁（z −60 より外は切岸で歩けない）に三列の後ろが掛かり、列の持ち場が縁へ寄って重なる → 持ち場を五m 台地の内へ（布陣の並びと向きは同じ）
    // 12/26 03:05 UTC 同じ持ち主（act bot --mobile 0247-2 の 421秒★★ b1 一 19人が hold・行き先無のまま (26,−52) で十二組重なる・散らし無）：
    //   三の丸の北の段（z −55〜−43 の十二m の帯）の北の塀に列の後ろがまだ掛かる → 持ち場を帯の真ん中 z −49 へ一m 内へ（人の数・組・向きは同じ）
    blk('tkTb1', '武田の曲輪の備え b1', 1, 30, -49, 3, S / 2, 'takeda', '武田 曲輪の脇'),
    blk('tkTb2', '武田の曲輪の備え b2', 1, 30, 55, 3, S / 2, 'takeda', '武田 曲輪の脇'),
    blk('tkTb3', '武田の曲輪の備え b3', 1, 30, 145, 3, S / 2, 'takeda', '武田 曲輪の脇', { far: true, tLazy: true }),
    blk('tkTc0', '武田の曲輪の備え c0', 1, 80, -118, 3, S / 2, 'takeda', '武田 曲輪の脇', { far: true, tLazy: true }),
    // 12/26 01 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 0046 の 121秒★★ c1 二 8人が move・行き先無のまま台地の北の縁 (78,−55) で十四組重なる・散らし無）：
    //   b1 と同じく列の後ろが北の縁の切岸に掛かり、持ち場が縁へ寄って重なる → 持ち場を五m 台地の内へ（人の数・組は同じ）
    blk('tkTc1', '武田の曲輪の備え c1', 1, 80, -50, 3, S / 2, 'takeda', '武田 曲輪の脇'),
    blk('tkTc2', '武田の曲輪の備え c2', 1, 80, 55, 3, S / 2, 'takeda', '武田 曲輪の脇'),
    blk('tkTc3', '武田の曲輪の備え c3', 1, 80, 145, 3, S / 2, 'takeda', '武田 曲輪の脇', { far: true, tLazy: true }),
    blk('tkOc0', '大手の寄せ手の脇 北', 0, 130, -45, 3, -S / 2, 'oda', '織田 大手の脇と後ろ'),
    blk('tkOc1', '大手の寄せ手の脇 南', 0, 130, 45, 3, -S / 2, 'oda', '織田 大手の脇と後ろ'),
    blk('tkTd0', '武田の曲輪の備え 北の奥', 1, 55, -150, 3, S / 2, 'takeda', '武田 曲輪の脇', { far: true, tLazy: true }),
    blk('tkTd1', '武田の曲輪の備え 南の奥', 1, -70, 145, 3, S / 2, 'takeda', '武田 曲輪の脇', { far: true, tLazy: true }),
    blk('tkTw0', '武田の搦手の備え 0', 1, -120, -60, 3, -S / 2, 'takeda', '武田 搦手'),
    // 12/12 15:40 UTC クラウド 高遠の一時間の持ち主（act bot --mobile 1514 の 421秒★★『武田の搦手の備え 1 二』5人が搦手の切岸の帯の縁 (-121,−13) で重なる）：
    //   携帯の二つの塊は列の中心から ±9m（二＝z −21・幅十m で −16 まで）に立ち、搦手の道の脇の切岸の帯（z −10〜−5／5〜10）の縁に掛かっていた
    //   → 搦手の備え 1・2 の持ち場を道から六m 離す（z ∓30→∓36。0・3 の塊とは重ならない・並びと向きは同じ）
    blk('tkTw1', '武田の搦手の備え 1', 1, -120, -36, 3, -S / 2, 'takeda', '武田 搦手'),
    blk('tkTw2', '武田の搦手の備え 2', 1, -120, 36, 3, -S / 2, 'takeda', '武田 搦手'),
    blk('tkTw3', '武田の搦手の備え 3', 1, -120, 60, 3, -S / 2, 'takeda', '武田 搦手'),
  ] },
  // 根白坂（docs/fujin/t08_nejirozaka.md：豊臣 砦の北・島津 南の坂の下）。砦の塀 z=0・本人 (0,−5)。豊臣は砦（z>−40）と本陣（14,−96）、島津は本陣（−30,158）（38,156）の手前を空ける
  // 12/09 クラウドわ K834：根白坂は砦と坂の上を絵図のまま、外の野だけ倍（t08_nejirozaka/wide.js の NW）。行の moves の行き先も同じ写しで
  t08_nejirozaka: { wideMap: (r) => ({ ...NW.fw(r.x, r.z), ...(r.moves ? { moves: r.moves.map((v) => (typeof v.x === 'number' && typeof v.z === 'number' ? { ...v, ...NW.fw(v.x, v.z) } : v)) } : {}) }), withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, idleFarPc: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('nzT00', '羽柴の後詰 00', 0, -135, -55, 3, 0, 'oda', '豊臣 砦の後ろ', { far: true, tLazy: true }),
    blkF('nzT01', '羽柴の後詰 01', 0, -90, -55, 3, 0, 'toyotomi', '豊臣 砦の後ろ'),
    blkF('nzT02', '羽柴の後詰 02', 0, -45, -55, 3, 0, 'oda', '豊臣 砦の後ろ'),
    blkF('nzT03', '羽柴の後詰 03', 0, 45, -55, 3, 0, 'toyotomi', '豊臣 砦の後ろ'),
    blkF('nzT04', '羽柴の後詰 04', 0, 90, -55, 3, 0, 'oda', '豊臣 砦の後ろ'),
    blkF('nzT05', '羽柴の後詰 05', 0, 135, -55, 3, 0, 'toyotomi', '豊臣 砦の後ろ', { far: true, tLazy: true }),
    blkF('nzT10', '羽柴の後詰 10', 0, -135, -80, 3, 0, 'oda', '豊臣 砦の後ろ', { far: true, tLazy: true }),
    blkF('nzT11', '羽柴の後詰 11', 0, -90, -80, 3, 0, 'toyotomi', '豊臣 砦の後ろ'),
    blkF('nzT14', '羽柴の後詰 14', 0, 90, -80, 3, 0, 'oda', '豊臣 砦の後ろ'),
    blkF('nzT15', '羽柴の後詰 15', 0, 135, -80, 3, 0, 'toyotomi', '豊臣 砦の後ろ', { far: true, tLazy: true }),
    blkF('nzT20', '羽柴の後詰 20', 0, -135, -125, 3, 0, 'oda', '豊臣 砦の後ろ', { far: true, tLazy: true }),
    blkF('nzT21', '羽柴の後詰 21', 0, -90, -125, 3, 0, 'toyotomi', '豊臣 砦の後ろ', { far: true, tLazy: true }),
    blkF('nzT24', '羽柴の後詰 24', 0, 90, -125, 3, 0, 'oda', '豊臣 砦の後ろ', { far: true, tLazy: true }),
    blkF('nzT25', '羽柴の後詰 25', 0, 135, -125, 3, 0, 'toyotomi', '豊臣 砦の後ろ', { far: true, tLazy: true }),
    // 11/20 K457・K467・K469 cloud-08（司令塔の判断）：島津の寄せの塊は、土橋の塀の段（dp.i 4）から前の列が堀の外（z 30）へ、破れ口の段（6）から二列目が坂の中ほど（z 52）へ上って寄せ、
    //   寄る味方と斬り合う。それより前は陣を構えて動かない（K469）。夜明けの退き（retreating）で坂の下へ戻る。fixedPos：K456 の付け直し（moves が消える）から外す
    blkF('nzS00', '島津の寄せの後ろ 00', 1, -135, 55, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS01', '島津の寄せの後ろ 01', 1, -90, 55, 3, S, 'shimazu', '島津 坂の下', { fixedPos: true, moves: [{ when: (rt) => (rt.flags.dp?.i ?? -1) >= 4 && !rt.flags.retreating, x: -90, z: 30, facing: S, speed: 2.8 }, { when: (rt) => !!rt.flags.retreating, x: -90, z: 120, facing: S, speed: 3.4 }] }),
    blkF('nzS02', '島津の寄せの後ろ 02', 1, -45, 55, 3, S, 'shimazu', '島津 坂の下', { fixedPos: true, moves: [{ when: (rt) => (rt.flags.dp?.i ?? -1) >= 4 && !rt.flags.retreating, x: -45, z: 30, facing: S, speed: 2.8 }, { when: (rt) => !!rt.flags.retreating, x: -45, z: 120, facing: S, speed: 3.4 }] }),
    blkF('nzS03', '島津の寄せの後ろ 03', 1, 45, 55, 3, S, 'shimazu', '島津 坂の下', { fixedPos: true, moves: [{ when: (rt) => (rt.flags.dp?.i ?? -1) >= 4 && !rt.flags.retreating, x: 45, z: 30, facing: S, speed: 2.8 }, { when: (rt) => !!rt.flags.retreating, x: 45, z: 120, facing: S, speed: 3.4 }] }),
    blkF('nzS04', '島津の寄せの後ろ 04', 1, 90, 55, 3, S, 'shimazu', '島津 坂の下', { fixedPos: true, moves: [{ when: (rt) => (rt.flags.dp?.i ?? -1) >= 4 && !rt.flags.retreating, x: 90, z: 30, facing: S, speed: 2.8 }, { when: (rt) => !!rt.flags.retreating, x: 90, z: 120, facing: S, speed: 3.4 }] }),
    blkF('nzS05', '島津の寄せの後ろ 05', 1, 135, 55, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS10', '島津の寄せの後ろ 10', 1, -135, 80, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS11', '島津の寄せの後ろ 11', 1, -90, 80, 3, S, 'shimazu', '島津 坂の下', { fixedPos: true, moves: [{ when: (rt) => (rt.flags.dp?.i ?? -1) >= 6 && !rt.flags.retreating, x: -90, z: 52, facing: S, speed: 2.8 }, { when: (rt) => !!rt.flags.retreating, x: -90, z: 140, facing: S, speed: 3.4 }] }),
    blkF('nzS12', '島津の寄せの後ろ 12', 1, -45, 80, 3, S, 'shimazu', '島津 坂の下', { fixedPos: true, moves: [{ when: (rt) => (rt.flags.dp?.i ?? -1) >= 6 && !rt.flags.retreating, x: -45, z: 52, facing: S, speed: 2.8 }, { when: (rt) => !!rt.flags.retreating, x: -45, z: 140, facing: S, speed: 3.4 }] }),
    blkF('nzS13', '島津の寄せの後ろ 13', 1, 45, 80, 3, S, 'shimazu', '島津 坂の下', { fixedPos: true, moves: [{ when: (rt) => (rt.flags.dp?.i ?? -1) >= 6 && !rt.flags.retreating, x: 45, z: 52, facing: S, speed: 2.8 }, { when: (rt) => !!rt.flags.retreating, x: 45, z: 140, facing: S, speed: 3.4 }] }),
    blkF('nzS14', '島津の寄せの後ろ 14', 1, 90, 80, 3, S, 'shimazu', '島津 坂の下', { fixedPos: true, moves: [{ when: (rt) => (rt.flags.dp?.i ?? -1) >= 6 && !rt.flags.retreating, x: 90, z: 52, facing: S, speed: 2.8 }, { when: (rt) => !!rt.flags.retreating, x: 90, z: 140, facing: S, speed: 3.4 }] }),
    blkF('nzS15', '島津の寄せの後ろ 15', 1, 135, 80, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS20', '島津の寄せの後ろ 20', 1, -135, 105, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS21', '島津の寄せの後ろ 21', 1, -90, 105, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS22', '島津の寄せの後ろ 22', 1, -45, 105, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS23', '島津の寄せの後ろ 23', 1, 45, 105, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS24', '島津の寄せの後ろ 24', 1, 90, 105, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS25', '島津の寄せの後ろ 25', 1, 135, 105, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS30', '島津の寄せの後ろ 30', 1, -135, 130, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS31', '島津の寄せの後ろ 31', 1, -90, 130, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS32', '島津の寄せの後ろ 32', 1, -45, 130, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS33', '島津の寄せの後ろ 33', 1, 45, 130, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS34', '島津の寄せの後ろ 34', 1, 90, 130, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
    blkF('nzS35', '島津の寄せの後ろ 35', 1, 135, 130, 3, S, 'shimazu', '島津 坂の下', { far: true, tLazy: true }),
  ] },
  // 天正伊賀（11/20 クラウド：docs/fujin/iga.md・織田 約一万二千・伊賀衆 三千五百）。麓の丹羽の陣（z40〜150）に織田、比自山の曲輪（z−60〜−240）に伊賀衆の塊。
  iga: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('igO1', '織田の備 1', 0, -70, 70, 3, S, 'oda', '織田 比自山の麓'),
    blk('igO2', '織田の備 2', 0, 0, 78, 3, S, 'oda', '織田 比自山の麓'),
    blk('igO3', '織田の備 3', 0, 70, 70, 3, S, 'oda', '織田 比自山の麓'),
    blk('igO4', '織田の備 4', 0, -100, 110, 3, S, 'oda', '織田 比自山の麓'),
    blk('igO5', '織田の備 5', 0, -35, 112, 3, S, 'oda', '織田 比自山の麓'),
    blk('igO6', '織田の備 6', 0, 35, 112, 3, S, 'oda', '織田 比自山の麓'),
    blk('igO7', '織田の備 7', 0, 100, 110, 3, S, 'oda', '織田 比自山の麓'),
    blk('igO8', '織田の備 8', 0, -70, 150, 3, S, 'oda', '織田 比自山の麓'),
    blk('igO9', '織田の備 9', 0, 0, 150, 3, S, 'oda', '織田 比自山の麓'),
    blk('igO10', '織田の備 10', 0, 70, 150, 3, S, 'oda', '織田 比自山の麓'),
    blk('igE1', '伊賀衆の備 1', 1, -30, -60, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE2', '伊賀衆の備 2', 1, 30, -62, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE3', '伊賀衆の備 3', 1, -36, -90, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE4', '伊賀衆の備 4', 1, 36, -92, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE5', '伊賀衆の備 5', 1, -30, -120, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE6', '伊賀衆の備 6', 1, 30, -122, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE7', '伊賀衆の備 7', 1, 0, -150, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE8', '伊賀衆の備 8', 1, 0, -180, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE9', '伊賀衆の備 9', 1, 0, -205, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE10', '伊賀衆の備 10', 1, -40, -235, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE11', '伊賀衆の備 11', 1, 40, -235, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE12', '伊賀衆の備 12', 1, 60, -75, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE13', '伊賀衆の備 13', 1, 60, -105, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE14', '伊賀衆の備 14', 1, -62, -80, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE15', '伊賀衆の備 15', 1, -62, -110, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE16', '伊賀衆の備 16', 1, 62, -135, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE17', '伊賀衆の備 17', 1, -60, -140, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE18', '伊賀衆の備 18', 1, 30, -165, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE19', '伊賀衆の備 19', 1, -30, -165, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE20', '伊賀衆の備 20', 1, 0, -265, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE21', '伊賀衆の備 21', 1, -35, -290, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE22', '伊賀衆の備 22', 1, 35, -290, 2, 0, 'iga', '伊賀衆 比自山城'),
    blk('igE23', '伊賀衆の備 23', 1, 0, -330, 2, 0, 'iga', '伊賀衆 比自山城'),
  ] },
  // 森部（docs/fujin/moribe.md：織田 千五百・斎藤 六千）。北（−z）が斎藤、南が織田。楡俣川 z≈88・あふれた流れ z≈47（x−26〜58）。
  //   斎藤は横に並ぶ備え（z−56〜−78）の東西の外と奥の二列に、織田は川の南の後詰（丹羽・佐久間）。真ん中の戦場（x−60〜50）・道（ROAD2）・薬師堂（66,46）は空ける
  moribe: { pcCap: 2100, pcReach: 480, reachK: 2, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: mkSaitoWide([
    blkF('mbO1', '丹羽長秀の後詰', 0, -78, 140, 3, S, 'oda', '織田 川の南の後詰'),
    blkF('mbO2', '佐久間信盛の後詰', 0, 36, 166, 3, S, 'oda', '織田 川の南の後詰'),
    blkF('mbO3', '織田の旗本の後ろ', 0, 98, 136, 3, S, 'eiraku', '織田 川の南の後詰'),
    blkF('mbS1', '日比野の手 東の外', 1, 78, -70, 3, 0, 'saito', '斎藤 一の備えの外'),
    blkF('mbS2', '斎藤の先手の東の備', 1, 104, -22, 3, -S / 6, 'saito', '斎藤 一の備えの外'),
    blkF('mbS3', '長井の手 西の外', 1, -112, -76, 3, 0, 'saito', '斎藤 一の備えの外', { far: true, tLazy: true }),
    blkF('mbS4', '斎藤の控え 東', 1, 128, -66, 3, 0, 'saito', '斎藤 一の備えの外', { far: true, tLazy: true }),
    blkF('mbS5', '斎藤の後ろ 西', 1, -92, -122, 3, 0, 'saito', '斎藤 後ろ', { far: true, tLazy: true }),
    blkF('mbS6', '斎藤の後ろ 東', 1, 62, -122, 3, 0, 'saito', '斎藤 後ろ', { far: true, tLazy: true }),
    blkF('mbS7', '斎藤の後ろ 東の端', 1, 116, -114, 3, 0, 'saito', '斎藤 後ろ', { far: true, tLazy: true }),
    blkF('mbS8', '斎藤の後ろの奥 西', 1, -30, -166, 3, 0, 'saito', '斎藤 後ろの奥', { far: true, tLazy: true }),
    blkF('mbS9', '斎藤の後ろの奥 東', 1, 50, -170, 3, 0, 'saito', '斎藤 後ろの奥', { far: true, tLazy: true }),
  ]) },
  // 墨俣（docs/fujin/sunomata.md：砦の内百八十・寄せ手の斎藤は一の手〜三の手と寄せ大将で千六百・本陣三千）。砦は ±18、長良川は x62〜112。
  //   斎藤は北と西の陣の空き地（SUNO_CAMP_CLEAR）と東岸（x146〜150）に砦へ向けて、織田は南の空き地に後詰（信長の先手）。
  //   北の道（x≈0）・砦の門・運びの道（SUPPLY_GUIDE）・岸を進退する六隊（x122）・川の中は空ける
  // 長篠城籠城（11/20 クラウド17・kaito_now ③「天王寺の出来に・軍勢が見て大軍」・docs/fujin/nagashinojo.md：武田 一万五千が三方から囲む）。
  //   前は60秒の本物 二百余り（城兵と大手の寄せだけ）で、塀の外の囲みの備は遠景だけだった。布陣図の置き場に家ごとの塊を並べる（持ち場で待つ・寄せの筋の組に入らない）。
  //   城の北の寄せの通り道（|x+4|<40・z −24〜−105＝竹束・井楼・梯子の寄せ）と城の中・西の村には置かない。武田は城（+z）へ向く
  // 11/21 クラウド17（司令塔：天王寺の出来に・K285 の内）：鳶ヶ巣は表が無く、携帯の120秒で尾根の寄せの本人の脇が空いていた（docs/fujin/tobinosu.md の「後続」）。
  //   酒井の別働隊の後続（徳川の諸手・金森長近）を尾根の下の東西と、本人の後ろの坂に家ごとの塊で置く。近づくまで立てない（lazy）
  // 11/21 クラウド17（司令塔：天王寺の出来に・K285 の内）：鳶ヶ巣は表が無く、携帯の120秒で尾根の寄せの本人の脇が空いていた（docs/fujin/tobinosu.md の「後続」）。
  //   酒井の別働隊の後続（徳川の諸手・金森長近）を尾根の下の東西と、本人の後ろの坂に家ごとの塊で置く。近づくまで立てない（lazy）
  // 12/09 クラウドか K834：広げても尾根の下の四つの手は砦の前の持ち場のまま（tobinosu/wide.js の箱の中＝倍を掛けない）
  tobinosu: { wideMap: (r) => TB_TOBI.fw(r.x, r.z), tRoom: -20, noAttach: [0], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('tbA1', '松平伊忠の手', 0, -36, -18, 2, S, 'tokugawa', '徳川 尾根の下の西', { tN: 12 }),
    blk('tbA2', '本多広孝の手', 0, 36, -18, 2, S, 'tokugawa', '徳川 尾根の下の東', { tN: 12 }),
    blk('tbA3', '金森長近の鉄砲衆', 0, -6, 14, 2, S, 'oda', '織田 後ろの坂', { tN: 12 }),
    blk('tbA4', '奥平の後続', 0, 26, 18, 2, S, 'tokugawa', '徳川 後ろの坂の東', { tN: 12 }),
  ] },
  // 11/21 クラウド17（司令塔：天王寺の出来に・K285 の内）：諏訪原は表が無く、携帯の120秒で本物113・堀の外も城の奥も空だった（docs/fujin/suwahara.md）。
  //   徳川の東西の囲み（大久保・酒井）を三日月堀の外の東西に、武田の本曲輪の守りを城の奥に、家ごとの塊で置く。近づくまで立てない（lazy）・持ち場で待つ（noEngage）
  // 11/28 23時 クラウド suwahara の持ち主（K564）：携帯の信長で出陣 42〜44秒に本物 260（本曲輪の守り四組が上限＋12 まで一組十人ずつ立ち、外すまでの半秒越えた）→携帯だけ表の空きを十五引く（パソコンは tRoomPC 0＝今まで通り）。22:45 なお46〜48秒に 255（馬出の出撃三十二と重なる）ので二十五に
  // 12/12 13:55 UTC クラウド suwahara の持ち主（重さ・spawn_scan 描かず iPhone 見なし）：開戦すぐ（0秒）に布陣の備 12人ずつを一コマで組み 43〜460ms → 携帯は開戦から一コマ二人ずつ（tQueueFrom・数と並びは同じ。?apx の k1212tqf0 で前）
  // 12/12 17:35 UTC クラウド suwahara の持ち主：tQueueFrom: 0 は「戦の時が 0 より後」なので開戦の一コマ目（t=0）だけは一コマで組んでいた（描かず iPhone 見なし 0秒 12人 37〜69ms）。-1 で一コマ目から二人ずつ（?apx の k1212tqf0 で前）
  suwahara: { tQueueFrom: -1, wideMap: (r) => SWB_SW.fw(r.x, r.z), tRoom: -25, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('swE0', '酒井忠次の囲み', 0, 28, 26, 3, S, 'tokugawa', '徳川 三日月堀の東の外', { tN: 12 }),
    blk('swW0', '大久保忠佐の囲み', 0, -28, 26, 3, S, 'tokugawa', '徳川 三日月堀の西の外', { tN: 12 }),
    blk('swE1', '徳川の東の囲み', 0, 56, -12, 2, -S / 2, 'tokugawa', '徳川 東の台地', { tN: 12 }),
    blk('swW1', '徳川の西の囲み', 0, -56, -12, 2, S / 2, 'tokugawa', '徳川 西の台地', { tN: 12 }),
    // 11/28 クラウド suwahara：(∓18,-58) は館（-12,-64・14.6×8.6）と蔵（18,-57）の当たりの中で、持ち場に着けない兵が館の北の縁 (-16,-68) に十人重なり止まった
    //   （携帯の act bot 信長で出陣 sortie 76秒・08:00・10:40・11:33 の三度）。館と蔵の南の空き地（本曲輪の内・大手より奥）へ
    // 11/28 21:50 クラウド suwahara：持ち場を移した後も、戦の途中に立つ時（K470）は画面の外＝城の奥 (∓15,-69〜-88) に立って持ち場へ歩き、館の北の縁 (-14,-69)・蔵の南の際 (19,-60) に掛かって
    //   重なり止まり、半分は城の北の端 (±10,-88) から動けなかった（携帯の act bot 信長で出陣 sortie 76秒 (19,-61)・描かずの試し）。塀の内の持ち場なので、その場に立てる（stayPut）
    blk('swT1', '今福浄閑の本曲輪の守り', 1, -16, -49, 2, 0, 'takeda', '武田 本曲輪の西', { tN: 12, stayPut: true }),
    blk('swT2', '本曲輪の守り 二', 1, 16, -49, 2, 0, 'takeda', '武田 本曲輪の東', { tN: 12, stayPut: true }),
  ] },
  // 11/21 クラウド17（司令塔・K285 を守って携帯を大軍に）：携帯は北の坂の備（N0〜N4）を厚く（tN 14）、本人から遠い勝頼の旗本と有海原の備は近づくまで立てない（tLazy）。上限の250は同じ
  nagashinojo: { wideMap: (r) => NB_NAGASHINO.fw(r.x, r.z), noAttach: [1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    //   北の坂（城から見下ろす開けた野）の寄せの通り道の両脇とその奥に寄せて置く（百m より奥は森と朝霧で、塀の外から見えなかった。塀から三十〜九十m に）
    blk('ngN0', '小山田昌行の総がかりの後ろ', 1, -4, -110, 3, 0, 'takeda', '武田 大手の坂の奥', { tN: 14 }),
    blk('ngN1', '武田信豊の備', 1, 44, -84, 3, -0.4, 'takeda', '武田 大通寺山の裾', { tN: 14 }),
    blk('ngN2', '馬場信春の備', 1, 46, -52, 2, -0.7, 'takeda', '武田 大手の東の坂', { tN: 14 }),
    blk('ngN3', '一条信龍の備', 1, -52, -84, 3, 0.4, 'takeda', '武田 北西の坂', { tN: 14 }),
    blk('ngN4', '真田信綱の備', 1, -54, -52, 2, 0.7, 'takeda', '武田 大手の西の坂', { tN: 14 }),
    // 11/28 19:55 クラウド 長篠城の持ち主（act bot --mobile sune 161秒：「武田勝頼の旗本 二」が (-37,-158) で一点に重なり止まる★★三度）：真ん中の塊が勝頼の本陣の陣幕の囲い（b_nagashinojo.js camp (-30,-162)・x-38〜-22・z-168〜-156）の中に生まれていた。陣幕の後ろ（z-178）へ
    blk('ngK1', '武田勝頼の旗本', 1, -30, -178, 3, 0, 'takeda', '武田 医王寺山', { tLazy: true }),
    blk('ngW1', '山県昌景の備', 1, -150, -40, 3, S / 2, 'takeda', '武田 有海原', { tLazy: true }),
    blk('ngW2', '内藤昌豊の備', 1, -168, 8, 2, S / 2, 'takeda', '武田 有海原', { tLazy: true }),
  ] },
  // 12/09 クラウドせ K834：WIDE_IDS で広げる時は砦と川と南の控えの箱（sunomata/wide.js）の外の備だけ外へ。東岸の備は岸のまま
  // 12/09 クラウド kaito2 毎時二 K456：南の後詰は布陣図（docs/fujin/sunomata.md「後詰 織田信長 2000」）の通り信長の備。西の一に信長を頭に立て（leadOnce）、ほかの塊は lateLead で信長の備の外側へ付ける
  sunomata: { lateLead: true, lateMax: 8, wideMap: (r) => SB_SUNO.fw(r.x, r.z), withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('suO1', '織田の後詰 西', 0, -36, 102, 3, S, 'oda', '織田 南の後詰', agLead('織田の後詰 西', '織田信長')),
    blkF('suO2', '織田の後詰 東', 0, 34, 106, 3, S, 'oda', '織田 南の後詰'),
    blkF('suO3', '織田の後詰 荷の守り', 0, -128, 88, 3, S * 0.8, 'oda', '織田 南の後詰'),
    blkF('suN1', '斎藤の北の寄せの備', 1, -30, -150, 3, 0.1, 'saito', '斎藤 北'),
    blkF('suN2', '斎藤の北東の備', 1, 34, -120, 3, 0, 'saito', '斎藤 北'),
    blkF('suN3', '斎藤の北西の備', 1, -120, -106, 2, 0.85, 'saito', '斎藤 北西'),
    blkF('suN4', '斎藤の北の後ろの備', 1, -80, -132, 3, 0.4, 'saito', '斎藤 北'),
    blkF('suW1', '斎藤の西の寄せの備', 1, -150, -12, 2, S / 2, 'saito', '斎藤 西'),
    blkF('suE1', '斎藤の東岸の備 一', 1, 150, -62, 3, -S / 2, 'saito', '斎藤 東岸'),
    blkF('suE2', '斎藤の東岸の備 二', 1, 150, -8, 3, -S / 2, 'saito', '斎藤 東岸'),
    blkF('suE3', '斎藤の東岸の備 三', 1, 150, 50, 3, -S / 2, 'saito', '斎藤 東岸'),
    blkF('suE4', '斎藤の東岸の備 四', 1, 150, 110, 3, -S / 2, 'saito', '斎藤 東岸'),
    blkF('suE5', '斎藤の東岸の備 五', 1, 150, -118, 3, -S / 2, 'saito', '斎藤 東岸'),
  ] },
  // 稲生（docs/fujin/inou.md：信長方 七百・信勝方 千七百）。街道（x≈0・幅±8）・北の村（−90〜−50）・本人の始め（4,57）・信長（0,52）・佐久間と後詰の持ち場（104,112）（6,196）は空ける。
  //   信長方は南（+z）の田に北向き・信勝方（柴田・林）は北（−z）の田に南向き。西の川（x−148）の手前まで。持ち場で待つだけ
  inou: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    ...grid('inF', '信長方の備', 0, [-100, -52, 52, 100], [104, 146, 188], 3, S, 'oda', '織田 南の田', {}, (x, z) => (z === 188 && x === 52) || (z === 104 && Math.abs(x) < 60)),
    ...grid('inE', '信勝方の備', 1, [-100, -52, 52, 100], [-120, -160, -200], 3, 0, 'kari', '信勝 北の田', { far: true, tLazy: true }, (x, z) => (z === -200 && Math.abs(x) < 60)),
  ] },
  // 金ヶ崎（docs/fujin/kanegasaki.md：殿の織田・徳川と追手の朝倉）。本人の始め（-3,-26）・三つの備（8,-34）（2,32）（-22,102）・笙の川（z≈10）・退き道（x≈-30〜-50,z80〜170）は空ける。
  //   朝倉は北（−z）と東の疋田の道（78,-24）から南向き・織田と徳川は南の退き道の脇に北向き。持ち場で待つだけ
  kanegasaki: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    ...grid('kgA', '織田・徳川の備', 0, [-110, -76, 76, 112], [112, 156, 200], 3, S, 'oda', '織田 退き道の脇', {}),
    ...grid('kgB', '朝倉の追手', 1, [-110, -72, 72, 110], [-120, -150, -180], 3, 0, 'asakura', '朝倉 北の追手', { far: true, tLazy: true }, (x, z) => (z === -120 && Math.abs(x) < 50)),
  ] },
  // 稲葉山（docs/fujin/inabayama.md：織田 一万二千〜一万五千・斎藤の城兵 四千）。北（−z）が金華山、南が井口の町、西を長良川（x−127〜−165）が流れる。
  //   織田は町の南の野（瑞龍寺山の道 ROAD と本陣・佐久間・滝川の備の間を空けて）・東の野（佐久間・坂井・池田の寄せの後ろ）・西の川と町の間に、山へ向けて。
  //   斎藤は山の東と西の斜面（七曲り・百曲り・水手道の道から三十 m 外）に町へ向けて。町の家・鹿垣・寺（−58,50）・町の人の逃げ道（x−105〜−120・x124）は空ける
  // 12/09 クラウドし K834：WIDE_IDS で広げる時は山と町の箱（inabayama/wide.js）の外の織田の備だけ外へ。斎藤の山の備は箱の内で動かない
  inabayama: { wideMap: (r) => IB_INABA.fw(r.x, r.z), tRoom: 0, stayPut: true, noAttach: [1], followMinZ: 58, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    // 11/20 クラウド kaito2（稲葉山の 1コマ：表あり 24.7ms・表を止めて 18.3ms＝表で約6ms）：本人が北へ上ると背中になる町の南の四つ（z 128〜155）は、携帯の塊の本物を 4 人に（遠目の大軍の絵と幟は同じ）
    blkF('inO1', '織田の本陣の西の備', 0, -80, 132, 2, S, 'eiraku', '織田 町の南', { tN: 4 }),
    // 12/05 クラウドわ（act bot --mobile 789秒★★：この備の一が attack で本丸の段の麓 (-17,-10) に5人重なって止まり、二も 391〜592秒 (-8,13) で相手無く立つ＝inO3・inO4 と同じ型）。町の南の持ち場で待つ
    blkF('inO2', '丹羽長秀の後ろの備', 0, 55, 128, 3, S, 'oda', '織田 町の南', { tN: 4, noEngage: true }),
    // 12/05 クラウドす（act bot --mobile 336秒★★：この備の二が attack で七曲りの下 (27,25) に5人重なって止まる＝inO4 と同じ型）。町の南の持ち場で待つ
    blkF('inO3', '佐久間信盛の後ろの備', 0, 95, 145, 3, S, 'oda', '織田 町の南', { tN: 4, noEngage: true }),
    // 11/29 15:20 クラウドか（act bot --mobile 597秒★★・05:35 の 587秒にも同じ：この後詰の5人が attack で本丸の段 (-40,0) に重なって止まる）。後詰は町の南の持ち場で待つだけ（inS1・inS3 と同じ型）
    blkF('inO4', '織田の後詰 南', 0, 55, 155, 3, S, 'oda', '織田 町の南', { tN: 4, noEngage: true }),
    blkF('inO5', '池田恒興の後ろの備', 0, 135, 85, 3, S * 1.25, 'oda', '織田 東の野'),
    blkF('inO6', '池田恒興の東の備', 0, 140, 40, 3, S * 1.25, 'oda', '織田 東の野'),
    blkF('inO7', '坂井政尚の後ろの備', 0, 100, 85, 3, S * 1.25, 'oda', '織田 東の野'),
    blkF('inO8', '織田の東の山裾の備', 0, 145, -5, 2, S * 1.25, 'oda', '織田 東の野'),
    blkF('inO9', '森可成の後ろの備', 0, -95, 70, 2, S * 0.75, 'tsuru', '織田 西の川べり'),
    blkF('inO10', '森可成の西の備', 0, -92, 15, 2, S * 0.75, 'tsuru', '織田 西の川べり'),
    blkF('inO11', '織田の東の尾根の備', 0, 148, -45, 2, S * 1.25, 'oda', '織田 東の野'),
    // 11/29 クラウドか（act bot --mobile 471秒★★：この備の5人が attack で東の斜面の (66,-61) に重なって止まる＝inS3 と同じ型）。持ち場で待つだけの備にする
    blkF('inS1', '長井道利の手 東の斜面', 1, 92, -58, 3, -S / 4, 'saito', '斎藤 山の東', { far: true, tLazy: true, noEngage: true }),
    blkF('inS2', '斎藤の西の斜面の備', 1, -96, -58, 3, S / 4, 'saito', '斎藤 山の西', { far: true, tLazy: true }),
    // 11/29 クラウドせ（act bot --mobile 516秒★★：この備の5人＝遠い兵が attack で尾根の山道の折れ (76,-103) に重なって止まる＝11/28・11/29 にも同じ所。farSpread・farDetour でも解けず）：
    //   尾根の持ち場で待つだけの備にする（noEngage＝遠くの印を外し、十八m 内へ寄せない。寄せは台本の波）
    blkF('inS3', '斎藤の東の尾根の備', 1, 88, -100, 2, -S / 4, 'saito', '斎藤 山の東', { far: true, tLazy: true, noEngage: true }),
    blkF('inS4', '斎藤の西の裏手の備', 1, -90, -110, 2, S / 4, 'saito', '斎藤 山の西', { far: true, tLazy: true }),
  ] },
  // 11/19 iMac army-01（kaito「天王寺レベルの軍勢」・姉川・docs/fujin/anegawa.md：織田 二万三千＋徳川 五千・浅井 五千＋朝倉 八千＝約二：一）：
  //   前は 60秒で 232。川（z≈0）の南に織田・徳川の備を本陣から前の段の左右（x±62・±108。縦の道 x−6〜10 と東の稲葉・氏家の備 x125 は空ける）に、
  //   川の北に浅井・朝倉を岸の野（z−48・−80）に。持ち場で待つだけ・川の中と三田村の館（−172,−44）には置かない。南向き＝北を向く（S）・北の敵は南を向く（0）
  anegawa: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('anO1', '坂井政尚の左の備', 0, -62, 62, 3, S, 'oda', '織田 一の段の左右'),
    blk('anO2', '坂井政尚の左の後ろ', 0, -108, 62, 3, S, 'oda', '織田 一の段の左右'),
    blk('anO3', '池田恒興の右の備', 0, 62, 62, 3, S, 'oda', '織田 一の段の左右'),
    blk('anO4', '柴田勝家の左の備', 0, -62, 90, 3, S, 'oda', '織田 中の段の左右'),
    blk('anO5', '森可成の左の備', 0, -108, 90, 3, S, 'tsuru', '織田 中の段の左右'),
    blk('anO6', '柴田勝家の右の備', 0, 62, 90, 3, S, 'oda', '織田 中の段の左右'),
    blk('anO7', '森可成の右の備', 0, 108, 90, 3, S, 'tsuru', '織田 中の段の左右'),
    blk('anO8', '佐久間信盛の左の備', 0, -62, 118, 3, S, 'oda', '織田 後ろの段の左右'),
    blk('anO9', '佐久間信盛の右の備', 0, 62, 118, 3, S, 'oda', '織田 後ろの段の左右'),
    blk('anO10', '織田の後備え 東', 0, 108, 118, 3, S, 'eiraku', '織田 後ろの段の左右'),
    blk('anA1', '浅井の先手の西の備', 1, -62, -48, 3, 0, 'azai', '浅井 川の北'),
    blk('anA2', '朝倉の先手の西の備', 1, -108, -48, 3, 0, 'asakura', '朝倉 川の北'),
    blk('anA3', '浅井の先手の東の備', 1, 62, -48, 3, 0, 'azai', '浅井 川の北'),
    blk('anA4', '浅井の二の手の東の備', 1, 108, -48, 3, 0, 'azai', '浅井 川の北'),
    blk('anA5', '朝倉の二の手の備', 1, -62, -80, 2, 0, 'asakura', '朝倉 川の北の二列'),
  ] },
  // 11/19 iMac army-01（kaito「天王寺レベルの軍勢」・箕作・docs/fujin/mitsukuri.md：織田 一万超・六角の城兵 三千）：前は 60秒で 234。
  //   南の麓（z60〜116）の大手の道（x±45）と陣（4,56）の左右に織田の備を、城の北の控えの平場（z−150〜−190）に六角の備を。持ち場で待つだけ
  mitsukuri: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('msk1', '織田の仕寄り 西の外', 0, -108, 60, 3, S, 'oda', '織田 麓の左右'),
    blk('msk2', '織田の仕寄り 西', 0, -62, 60, 3, S, 'oda', '織田 麓の左右'),
    blk('msk3', '織田の仕寄り 東', 0, 62, 60, 3, S, 'oda', '織田 麓の左右'),
    blk('msk4', '織田の仕寄り 東の外', 0, 108, 60, 3, S, 'oda', '織田 麓の左右'),
    blk('msk5', '佐久間信盛の控え 西', 0, -62, 88, 3, S, 'eiraku', '織田 後ろの左右'),
    blk('msk6', '佐久間信盛の控え 東', 0, 62, 88, 3, S, 'eiraku', '織田 後ろの左右'),
    blk('msk7', '浅井新八の後ろ', 0, -108, 88, 3, S, 'oda', '織田 後ろの左右'),
    blk('msk8', '丹羽長秀の後ろ', 0, 108, 88, 3, S, 'oda', '織田 後ろの左右'),
    blk('msk9', '織田の後詰 西', 0, -62, 116, 3, S, 'oda', '織田 後詰'),
    blk('msk10', '織田の後詰 東', 0, 62, 116, 3, S, 'oda', '織田 後詰'),
    blk('msk11', '六角の城兵の控え 西', 1, -110, -150, 3, 0, 'rokkaku', '六角 後ろの曲輪'),
    blk('msk12', '六角の城兵の控え 東', 1, 50, -150, 3, 0, 'rokkaku', '六角 後ろの曲輪'),
    blk('msk13', '六角の城兵の控え 奥 西', 1, -60, -190, 3, 0, 'rokkaku', '六角 後ろの曲輪'),
    blk('msk14', '六角の城兵の控え 奥 東', 1, 95, -150, 2, 0, 'rokkaku', '六角 後ろの曲輪'),
  ] },
  // 11/19 iMac army-01（kaito「天王寺レベルの軍勢」・大河内城・docs/fujin/okawachi.md：織田 約五万・北畠 七〜八千）：前は 60秒で 263。
  //   南の山の陣（z62〜122・陣の道 x−12〜34 と南東の控え x84 は空ける）に織田の備を、城の北（大手の曲輪の後ろ z−165）と西の谷に北畠の備を。持ち場で待つだけ
  okawachi: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('okw1', '織田の南の陣 西', 0, -62, 62, 3, S, 'oda', '織田 南の山の左右'),
    blk('okw2', '織田の南の陣 西の外', 0, -108, 62, 3, S, 'oda', '織田 南の山の左右'),
    blk('okw3', '織田の南の陣 西の端', 0, -154, 62, 3, S, 'oda', '織田 南の山の左右'),
    blk('okw4', '織田の南の陣 東', 0, 140, 62, 3, S, 'oda', '織田 南の山の左右'),
    blk('okw5', '丹羽長秀の後ろ', 0, -62, 92, 3, S, 'oda', '織田 南の後ろ'),
    blk('okw6', '池田恒興の後ろ', 0, -108, 92, 3, S, 'oda', '織田 南の後ろ'),
    blk('okw7', '稲葉良通の後ろ', 0, -154, 92, 3, S, 'oda', '織田 南の後ろ'),
    blk('okw8', '滝川一益の後ろ', 0, 140, 92, 3, S, 'oda', '織田 南の後ろ'),
    blk('okw9', '織田の後詰 西', 0, -62, 122, 3, S, 'oda', '織田 後詰'),
    blk('okw10', '織田の後詰 東', 0, 140, 122, 3, S, 'oda', '織田 後詰'),
    blk('okw11', '北畠の城兵の控え 西', 1, -85, -100, 2, 0, 'kitabatake', '北畠 西の谷'),
    blk('okw12', '北畠の城兵の控え 北西', 1, -50, -165, 3, 0, 'kitabatake', '北畠 大手の後ろ'),
    blk('okw13', '北畠の城兵の控え 北東', 1, 60, -165, 3, 0, 'kitabatake', '北畠 大手の後ろ'),
  ] },
  // 11/19 iMac army-01（kaito「天王寺レベルの軍勢」・金ヶ崎・docs/fujin/kanegasaki.md：織田・徳川 三万・朝倉 二万）：前は 60秒で 206。
  //   南の退き道（x−34）の東西（z45〜110）に織田・徳川の備を、北の峠（一の備の北 z−60〜−200）の西の谷と東の尾根に朝倉の備を。道（x−8〜90・z−50〜−14）は空ける
  //   12/09 クラウドか K834：WIDE_IDS で広げる時は城と退き道の箱の外だけ東と南の野へ倍（kanegasaki/wide.js の KGW）。天筒山の上の二備は noWide
  kanegasaki: { wideMap: (r) => KGW.fw(r.x, r.z), withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('kgs1', '織田の殿の後ろ 西', 0, -100, 45, 3, S, 'oda', '織田 退き道の左右'),
    blk('kgs2', '徳川の備え', 0, 70, 45, 3, S, 'tokugawa', '織田 退き道の左右'),
    blk('kgs3', '徳川の後備え', 0, 115, 45, 3, S, 'tokugawa', '織田 退き道の左右'),
    blk('kgs4', '織田の後備え 西', 0, -100, 78, 3, S, 'oda', '織田 退き道の後ろ'),
    blk('kgs5', '徳川の二の備', 0, 70, 78, 3, S, 'tokugawa', '織田 退き道の後ろ'),
    blk('kgs6', '徳川の後ろ', 0, 115, 78, 3, S, 'tokugawa', '織田 退き道の後ろ'),
    blk('kgs7', '荷駄の守り', 0, 130, 110, 1, S, 'oda', '織田 退き道の後ろ'),
    blk('kgs8', '朝倉の追手 西の谷 1', 1, -92, -60, 3, 0, 'asakura', '朝倉 西の谷'),
    blk('kgs9', '朝倉の追手 東の尾根 1', 1, 125, -60, 3, 0, 'asakura', '朝倉 東の尾根'),
    blk('kgs10', '朝倉の追手 西の谷 2', 1, -92, -100, 3, 0, 'asakura', '朝倉 西の谷'),
    blk('kgs11', '朝倉の追手 東の尾根 2', 1, 125, -100, 3, 0, 'asakura', '朝倉 東の尾根', { noWide: true }),
    blk('kgs12', '朝倉の追手 西の谷 3', 1, -92, -140, 3, 0, 'asakura', '朝倉 西の谷'),
    blk('kgs13', '朝倉の追手 東の尾根 3', 1, 125, -140, 3, 0, 'asakura', '朝倉 東の尾根', { noWide: true }),
    blk('kgs14', '朝倉の後ろの備', 1, -60, -200, 3, 0, 'asakura', '朝倉 北'),
  ] },
  // 11/19 iMac army-10（kaito「天王寺レベルの軍勢」：伏見・忍・八王子・小田原）。家ごとの塊（blk・一塊 44 人）と幟の林。持ち場で待つだけ（noEngage）。
  //   伏見（docs/fujin/k01_fushimi.md：寄せ手四万の備を南・南東・南西・西・東・北東に）。本人の道（x≈0 の大手筋 z160→−46）・城下の屋敷（−30,104）・築山（22,126）は空ける
  //   11/20 クラウド k365-cloud-09（伏見の act bot が今の main で倒れ・足跡：毛利・吉川・小西の表の備が fujin_wake で起きて城の内まで寄せ、本人の一〜五歩で斬り合っていた）：
  //   伏見の表の備は城を囲んで持ち場で待つ（noEngage を書いて _neHold。城へ寄せるのは台本の波だけ＝表を足す前と同じ寄せ）
  //   11/28 クラウド 伏見の一時間の持ち主（K564・mem_budget 240 --mobile：本物 295〜310・山 344＝表が上限まで埋め、その上に台本の寄せと城の外の陣が乗る。
  //   上限を越えた分を外すと表が空きにまた備を立て、四分で百四十七人を作っては外していた）：忍・八王子と同じく携帯だけ表の空きを五十人引く（台本の寄せの分。パソコンは tRoomPC 0＝今まで通り）
  // 12/12 16 UTC クラウドか（重さ・spawn_scan 描かず iPhone 見なし）：開戦0秒 722ms・5秒 508ms（布陣の備を一コマで組む）→ 携帯は開戦から一コマ二人ずつ（tQueueFrom・数と並びは同じ。?apx の k1212tqf0 で前）
  k01_fushimi: { tQueueFrom: 0, wideMap: (r) => FB01(r), tRoom: -50, tRoomPC: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('fsU1', '宇喜多秀家の先手 西', 1, -44, 150, 3, S, 'ukita', '宇喜多 先手', { noEngage: true }),
    blk('fsU2', '宇喜多秀家の先手 東', 1, 46, 152, 3, S, 'ukita', '宇喜多 先手', { noEngage: true }),
    blk('fsU3', '宇喜多の二の手 西', 1, -36, 196, 3, S, 'ukita', '宇喜多 二の手', { noEngage: true }),
    blk('fsU4', '宇喜多の二の手 東', 1, 36, 200, 3, S, 'ukita', '宇喜多 二の手', { noEngage: true }),
    blk('fsU5', '宇喜多の旗本', 1, -4, 232, 3, S, 'ukita', '宇喜多 本陣', { noEngage: true }),
    blk('fsN1', '鍋島勝茂の手', 1, 74, 172, 3, S * 0.85, 'nabeshima', '鍋島', { noEngage: true }),
    blk('fsN2', '鍋島の二の手', 1, 98, 196, 3, S * 0.85, 'nabeshima', '鍋島', { noEngage: true }),
    blk('fsC1', '長宗我部盛親の手', 1, 46, 236, 3, S, 'chosokabe', '長宗我部', { noEngage: true }),
    blk('fsM1', '長束正家の手', 1, -64, 214, 3, S, 'natsuka', '長束', { noEngage: true }),
    blk('fsK1', '小西行長の手', 1, -112, 132, 3, S * 0.7, 'konishi', '小西', { noEngage: true }),
    blk('fsK2', '小西の二の手', 1, -126, 168, 3, S * 0.7, 'konishi', '小西', { noEngage: true }),
    blk('fsB1', '小早川秀秋の先手', 1, -118, 24, 3, S / 2, 'kobayakawa', '小早川 西', { noEngage: true }),
    blk('fsB2', '小早川の本隊', 1, -150, 62, 3, S / 2, 'kobayakawa', '小早川 西', { noEngage: true }),
    blk('fsB3', '小早川の後ろ', 1, -150, -10, 2, S / 2, 'kobayakawa', '小早川 西', { noEngage: true }),
    blk('fsR1', '毛利秀元の手', 1, 136, 14, 3, -S / 2, 'mori', '毛利 東', { noEngage: true }),
    blk('fsR2', '毛利の二の手', 1, 142, 56, 3, -S / 2, 'mori', '毛利 東', { noEngage: true }),
    blk('fsQ1', '吉川広家の手', 1, 156, -36, 3, -S * 0.65, 'kikkawa', '吉川 北東', { noEngage: true }),
    blk('fsQ2', '吉川の後ろ', 1, 150, -80, 2, -S * 0.65, 'kikkawa', '吉川 北東', { noEngage: true }),
    blk('fsS1', '島津義弘の手', 1, 112, 114, 3, -S * 0.75, 'shimazu', '島津', { noEngage: true }),
  ] },
  //   忍（docs/fujin/t10_oshi.md：寄せ手二万四千）。沼と城は北西・堤は (−200,12)→(−30,20)→(30,−20)→(56,−90)・川は z36〜64 の西・陣は堤の外（南東）。丸墓山（120,74）。堤の上・堰・陣（26,34）の近くは空ける
  //   12/09 クラウドせ K834：WIDE_IDS で倍。丸墓山の三備（osI8・13・14）は丸墓山（120,74・絵図のまま）の上に残すので noWide
  t10_oshi: { tRoom: -50, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('osI1', '石田の先手 一', 0, -22, 78, 3, -S * 0.75, 'ishida', '石田 堤の外'),
    blk('osI2', '石田の先手 二', 0, 30, 90, 3, -S * 0.75, 'ishida', '石田 堤の外'),
    blk('osI4', '真田昌幸の備', 0, 70, 104, 3, -S * 0.75, 'sanada_kuro', '石田 堤の外', { ...k1749('真田昌幸の備', [['真田昌幸'], ['真田信繁']]) }),
    blk('osI5', '大谷吉継の備', 0, 104, 22, 3, -S * 0.75, 'otani', '石田 堤の外'),
    blk('osI6', '石田の二の備', 0, -62, 104, 3, -S * 0.75, 'ishida', '石田 堤の外', { ...k1749('石田の二の備', [['宇都宮国綱', 'tomoe3']]) }),
    blk('osI7', '石田の後備え', 0, 8, 128, 3, -S * 0.75, 'ishida', '石田 後ろ'),
    blk('osI8', '丸墓山の旗本の前', 0, 116, 116, 3, -S * 0.75, 'ishida', '石田 丸墓山', { noWide: true }),
    blk('osI9', '佐竹義宣の二の手', 0, -112, 92, 3, -S * 0.75, 'satake', '石田 西の外'),
    blk('osI10', '長束正家の備', 0, -156, 84, 3, -S * 0.75, 'ishida', '石田 西の外', { far: true, tLazy: true }),
    blk('osI11', '石田の控え', 0, -40, 150, 3, -S * 0.75, 'ishida', '石田 後ろ'),
    blk('osI12', '浅野の控え', 0, 62, 150, 3, -S * 0.75, 'asano', '石田 後ろ', { ...k1749('浅野の控え', [['浅野長政']]) }),
    blk('osI13', '丸墓山の旗本の東', 0, 154, 70, 3, -S * 0.75, 'ishida', '石田 丸墓山', { far: true, tLazy: true, noWide: true }),
    blk('osI14', '東の後詰', 0, 150, 124, 3, -S * 0.75, 'ishida', '石田 丸墓山', { far: true, tLazy: true, noWide: true }),
    blk('osI15', '堤の東の備', 0, 118, -26, 3, -S * 0.75, 'ishida', '石田 堤の東', { far: true, tLazy: true }),
    blk('osI16', '石田の先手 三', 0, -8, 56, 3, -S * 0.75, 'ishida', '石田 堤の外'),
    blk('osI17', '石田の先手 四', 0, 52, 66, 3, -S * 0.75, 'ishida', '石田 堤の外'),
    blk('osI19', '石田の後備え 西', 0, -80, 132, 3, -S * 0.75, 'ishida', '石田 後ろ', { ...k1749('石田の後備え 西', [['多賀谷重経', 'toyotomi']]) }),
    blk('osI20', '石田の後備え 東', 0, 36, 118, 3, -S * 0.75, 'ishida', '石田 後ろ'),
  ] },
  //   八王子（docs/fujin/t11_hachioji.md：寄せ手三万五千）。本人の始め（182,55）は谷の下。南（z>65）は急な斜面なので、寄せ手の備は始めの北と東の平らな野（x≧150・z−80〜40）に
  t11_hachioji: { wideMap: (r) => HB11.fw(r.x, r.z), tRoom: -45, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('hcM1', '前田の二陣 一', 0, 206, 36, 3, -S / 2, 'maeda', '前田 二陣'),
    blk('hcM2', '前田の二陣 二', 0, 254, 36, 3, -S / 2, 'maeda', '前田 二陣'),
    blk('hcM3', '前田の三陣 三', 0, 302, 36, 3, -S / 2, 'maeda', '前田 三陣', { far: true, tLazy: true }),
    blk('hcM4', '前田の二陣 四', 0, 170, 0, 3, -S / 2, 'maeda', '前田 二陣'),
    blk('hcM5', '前田の二陣 五', 0, 218, 0, 3, -S / 2, 'maeda', '前田 二陣'),
    blk('hcM6', '前田の三陣 六', 0, 266, 0, 3, -S / 2, 'maeda', '前田 三陣'),
    blk('hcM7', '前田の三陣 七', 0, 314, 0, 3, -S / 2, 'maeda', '前田 三陣', { far: true, tLazy: true }),
    blk('hcM8', '前田利長の予備 八', 0, 170, -40, 3, -S / 2, 'maeda', '前田 予備'),
    blk('hcM9', '前田利長の予備 九', 0, 218, -40, 3, -S / 2, 'maeda', '前田 予備'),
    blk('hcM10', '前田の三陣 十', 0, 266, -40, 3, -S / 2, 'maeda', '前田 三陣'),
    blk('hcM11', '前田の後備え 十一', 0, 314, -40, 3, -S / 2, 'maeda', '前田 後備え', { far: true, tLazy: true }),
    blk('hcM12', '前田の後備え 十二', 0, 200, -74, 3, -S / 2, 'maeda', '前田 後備え'),
    blk('hcM13', '前田利家の本陣の旗本 十三', 0, 250, -74, 3, -S / 2, 'maeda', '前田 本陣'),
    blk('hcM14', '前田利家の本陣の旗本 十四', 0, 300, -74, 3, -S / 2, 'maeda', '前田 本陣', { far: true, tLazy: true }),
  ] },
  // 11/19 iMac army-13（kaito「天王寺レベルの軍勢」・鴫野）：docs/fujin/k10_shigino.md の上杉（先手〜後詰 約五千）と豊臣の救援（約一万一千）の比。
  //   堤（鴫野の道 z=0 の ±17）と三重の柵・本陣（192,-8）は空け、堤の南北の田（|z| 22〜62）に東西の列で塊を置く。上杉は東（西向き）・豊臣は西（東向き）。持ち場で待つだけ
  // 12/12 15時 クラウドさ（重さ・spawn_scan 描かず iPhone 見なし）：開戦0秒に布陣の備 24人ずつを一コマで組み 195＋55ms → 携帯は開戦から一コマ二人ずつ（tQueueFrom・数と並びは同じ。?apx の k1212tqf0 で前）
  k10_shigino: { tQueueFrom: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    // 12/12 22:40 UTC クラウド 鴫野の一時間の持ち主（天王寺の関所 ✕ 点57〜72・段①の本人の百m 内の味方 60〜97 対 天王寺 240〜290）：後備えの前の二組を
    //   須田の先手の二線（x150→118・堤の肩の田 |z| 42→28）に控えさせる。史実の上杉は堤一本の縦の列で、先手が柵へ懸かる間は後ろの組が詰めて続いた。
    //   hold のまま（fujinWakeHold で段⑤まで起こさない）・兵は足さない。?k10ub=old で前の置き場
    ...(() => { const o = /[?&]k10ub=old\b/.test(globalThis.location?.search || ''); const x = o ? 150 : 118, z = o ? 42 : 28;
      return [blk('shU1', '上杉の後備え 北一', 0, x, -z, 3, -S / 2, 'uesugi', '上杉 堤の北'), blk('shU2', '上杉の後備え 南一', 0, x, z, 3, -S / 2, 'uesugi', '上杉 堤の南')]; })(),
    blk('shU3', '上杉の後備え 北二', 0, 168, -42, 3, -S / 2, 'uesugi', '上杉 堤の北'),
    blk('shU4', '上杉の後備え 南二', 0, 168, 42, 3, -S / 2, 'uesugi', '上杉 堤の南'),
    blk('shU5', '榊原康勝の後詰 北', 0, 186, -46, 3, -S / 2, 'sakakibara', '上杉 後詰'),
    blk('shU6', '榊原康勝の後詰 南', 0, 186, 42, 3, -S / 2, 'sakakibara', '上杉 後詰'),
    blk('shU7', '堀尾忠晴の後詰 北', 0, 204, -44, 3, -S / 2, 'uesugi', '上杉 後詰'),
    blk('shU8', '丹羽長重の後詰 南', 0, 204, 42, 3, -S / 2, 'uesugi', '上杉 後詰'),
    blk('shT1', '豊臣の救援 北一', 1, -8, -42, 3, S / 2, 'toyotomi', '豊臣 堤の北'),
    blk('shT2', '豊臣の救援 南一', 1, -8, 42, 3, S / 2, 'toyotomi', '豊臣 堤の南'),
    blk('shT3', '渡辺糺の救援 北', 1, -26, -42, 3, S / 2, 'toyotomi', '豊臣 堤の北', { far: true, tLazy: true }),
    blk('shT4', '木村宗明の救援 南', 1, -26, 42, 3, S / 2, 'toyotomi', '豊臣 堤の南', { far: true, tLazy: true }),
    blk('shT5', '大野治長の救援 北', 1, -46, -42, 3, S / 2, 'toyotomi', '豊臣 堤の北', { far: true, tLazy: true }),
    blk('shT6', '大野治長の救援 南', 1, -46, 42, 3, S / 2, 'toyotomi', '豊臣 堤の南', { far: true, tLazy: true }),
    blk('shT7', '豊臣の救援 北二', 1, -66, -42, 3, S / 2, 'toyotomi', '豊臣 後ろ', { far: true, tLazy: true }),
    blk('shT8', '豊臣の救援 南二', 1, -66, 42, 3, S / 2, 'toyotomi', '豊臣 後ろ', { far: true, tLazy: true }),
    blk('shT9', '大野治房の奥の備 北', 1, -88, -42, 3, S / 2, 'toyotomi', '豊臣 奥', { far: true, tLazy: true }),
    blk('shT10', '大野治房の奥の備 南', 1, -88, 42, 3, S / 2, 'toyotomi', '豊臣 奥', { far: true, tLazy: true }),
    blk('shT11', '豊臣の奥 北', 1, -110, -42, 3, S / 2, 'toyotomi', '豊臣 奥', { far: true, tLazy: true }),
    blk('shT12', '豊臣の奥 南', 1, -110, 42, 3, S / 2, 'toyotomi', '豊臣 奥', { far: true, tLazy: true }),
  ] },
  // 11/19 iMac army-13（kaito「天王寺レベルの軍勢」・樫井）：docs/fujin/k12_kashii.md。北（−z）が貝塚の豊臣（塙・岡部・淡輪・大野治房の本隊）、南が浅野（五千）。
  //   熊野街道（x≈−4）の両側 20m・樫井の村と家・溜め池・安松の家・浅瀬は空け、街道の東西の畑に南北の列で塊を置く。持ち場で待つだけ
  k12_kashii: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    // 12/05 15:20 UTC クラウド 樫井の持ち主（布陣図 docs/fujin/k12_kashii.md「後備え さらに南」）：前は八丁畷の北（z −122・−106「先手の脇」）に置き、
    //   開戦から豊臣の先手と斬り合って北へ出て、③で塙・淡輪46人のうち39人を討ち本人は0人（_k12_s3kill.mjs）。浅野は樫井まで退いて受けた（史実）ので、川の南の本陣の後ろへ
    blk('ksA1', '浅野の後備え 1西', 0, -44, 122, 3, S, 'asano', '浅野 本陣の後ろ', { far: true, tLazy: true }),
    blk('ksA2', '浅野の後備え 1東', 0, 36, 122, 3, S, 'asano', '浅野 本陣の後ろ', { far: true, tLazy: true }),
    blk('ksA3', '浅野の後備え 2西', 0, -44, 140, 3, S, 'asano', '浅野 本陣の後ろ', { far: true, tLazy: true }),
    blk('ksA4', '浅野の後備え 2東', 0, 36, 140, 3, S, 'asano', '浅野 本陣の後ろ', { far: true, tLazy: true }),
    blk('ksB1', '浅野の二陣 1西', 0, -44, 26, 3, S, 'asano', '浅野 川の南'),
    blk('ksB2', '浅野の二陣 1東', 0, 36, 26, 3, S, 'asano', '浅野 川の南', { ...k1749('浅野の二陣 1東', [['浅野氏重']]) }),
    blk('ksB3', '浅野の二陣 2西', 0, -44, 44, 3, S, 'asano', '浅野 川の南'),
    blk('ksB4', '浅野の二陣 2東', 0, 36, 44, 3, S, 'asano', '浅野 川の南'),
    blk('ksB5', '浅野の二陣 3西', 0, -44, 62, 3, S, 'asano', '浅野 川の南'),
    blk('ksB6', '浅野の二陣 3東', 0, 36, 62, 3, S, 'asano', '浅野 川の南'),
    blk('ksC1', '浅野の旗本・後備え 1西', 0, -44, 82, 3, S, 'asano', '浅野 本陣の前', { far: true, tLazy: true }),
    blk('ksC2', '浅野の旗本・後備え 1東', 0, 36, 82, 3, S, 'asano', '浅野 本陣の前', { far: true, tLazy: true }),
    blk('ksC3', '浅野の旗本・後備え 2西', 0, -44, 100, 3, S, 'asano', '浅野 本陣の前', { far: true, tLazy: true }),
    blk('ksC4', '浅野の旗本・後備え 2東', 0, 36, 100, 3, S, 'asano', '浅野 本陣の前', { far: true, tLazy: true }),
    blk('ksT1', '豊臣の先手 1西', 1, -44, -150, 3, 0, 'toyotomi', '豊臣 北の畑'),
    blk('ksT2', '豊臣の先手 1東', 1, 36, -150, 3, 0, 'toyotomi', '豊臣 北の畑'),
    blk('ksT3', '豊臣の先手 2西', 1, -44, -168, 3, 0, 'toyotomi', '豊臣 北の畑'),
    blk('ksT4', '豊臣の先手 2東', 1, 36, -168, 3, 0, 'toyotomi', '豊臣 北の畑'),
    blk('ksT5', '豊臣の先手 3西', 1, -44, -186, 3, 0, 'toyotomi', '豊臣 北の畑'),
    blk('ksT6', '豊臣の先手 3東', 1, 36, -186, 3, 0, 'toyotomi', '豊臣 北の畑'),
    blk('ksT7', '豊臣の先手 4西', 1, -44, -204, 3, 0, 'toyotomi', '豊臣 北の畑'),
    blk('ksT8', '豊臣の先手 4東', 1, 36, -204, 3, 0, 'toyotomi', '豊臣 北の畑'),
    blk('ksT9', '豊臣の先手 5西', 1, -44, -222, 3, 0, 'toyotomi', '豊臣 北の畑'),
    blk('ksT10', '豊臣の先手 5東', 1, 36, -222, 3, 0, 'toyotomi', '豊臣 北の畑'),
    // 12/05 06時 クラウド 樫井の持ち主：史実では治房の本隊は貝塚から動かず樫井へ来なかった。段で起こされて④⑤の村の北で本人を囲み（act bot --mobile で命72→20・⑤が百四十秒）＝持ち場で待たせる（noEngage）
    blk('ksU1', '大野治房の本隊の脇 1西', 1, -88, -170, 3, 0, 'toyotomi', '豊臣 貝塚', { far: true, tLazy: true, noEngage: true }),
    blk('ksU2', '大野治房の本隊の脇 1東', 1, 80, -170, 3, 0, 'toyotomi', '豊臣 貝塚', { far: true, tLazy: true, noEngage: true }),
    blk('ksU3', '大野治房の本隊の脇 2西', 1, -88, -190, 3, 0, 'toyotomi', '豊臣 貝塚', { far: true, tLazy: true, noEngage: true }),
    blk('ksU4', '大野治房の本隊の脇 2東', 1, 80, -190, 3, 0, 'toyotomi', '豊臣 貝塚', { far: true, tLazy: true, noEngage: true }),
  ] },
  // 11/19 iMac 係 army-08（kaito「全戦を天王寺レベルの軍勢に」：長久手・千石堀・根来・太田）。家ごとの塊（blk・一塊 44 人）。持ち場で待つだけ・勝ち負けの組に入らない。
  //   主人公の道・任務の場所（番所・仏ヶ根・陣・門・橋・堰）・建物・川・堤には置かない。遠い行は lazy／far。向き：0＝南へ・S/2＝東へ
  // 長久手（docs/fujin/t03b_nagakute.md）：西（−x）が退く道（z≈−12）・東が白山林の陣（112,−26）・番所（146,10）・南が仏ヶ根（34,76）。
  //   羽柴は長蛇の列の北と南の野（堀の檜ヶ根・池田森の仏ヶ根の周り）、徳川は東と南東と北東の野に備える
  t03b_nagakute: { tRoom: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('ngH1', '堀秀政の後ろの備', 0, -30, -70, 3, S / 2, 'hori', '羽柴 檜ヶ根の北'),
    blk('ngH2', '堀の北の二の手', 0, 24, -78, 3, S / 2, 'hori', '羽柴 檜ヶ根の北'),
    blk('ngH3', '羽柴の殿の北の備', 0, -90, -64, 3, S / 2, 'toyotomi', '羽柴 道の北'),
    blk('ngH4', '羽柴の殿の南の備', 0, -70, 40, 3, S / 2, 'toyotomi', '羽柴 道の南'),
    blk('ngH5', '羽柴の中ほどの南の備', 0, -20, 52, 3, S / 2, 'toyotomi', '羽柴 道の南'),
    blk('ngH6', '森長可の後ろの備', 0, 10, 108, 3, 0, 'tsuru', '羽柴 仏ヶ根の周り', { far: true, tLazy: true }),
    blk('ngH7', '池田元助の後ろの備', 0, 70, 108, 3, 0, 'ageha', '羽柴 仏ヶ根の周り', { far: true, tLazy: true }),
    blk('ngH8', '池田恒興の東の備', 0, 95, 70, 3, -S / 2, 'ageha', '羽柴 仏ヶ根の周り'),
    blk('ngH9', '秀次の陣の北の備', 0, 100, -80, 3, S / 2, 'toyotomi', '羽柴 白山林'),
    blk('ngT1', '徳川の北東の備', 1, 150, -50, 3, -S / 2, 'tokugawa', '徳川 東の野'),
    blk('ngT2', '大須賀の後ろの備', 1, 140, -98, 3, -S / 2, 'tokugawa', '徳川 東の野'),
    blk('ngT3', '徳川の東南の備', 1, 150, 45, 3, -S / 2, 'tokugawa', '徳川 東の野'),
    blk('ngT4', '榊原の備', 1, 60, -98, 3, -S / 2, 'sakakibara', '徳川 北の野', { far: true, tLazy: true }),
    blk('ngT5', '水野の後ろの備', 1, 110, 98, 3, -S / 2, 'tokugawa', '徳川 南東の野', { far: true, tLazy: true }),
    blk('ngT6', '信雄の南の備', 1, 150, 95, 3, -S / 2, 'nobukatsu', '徳川 南東の野', { far: true, tLazy: true }),
    blk('ngT7', '徳川の南の備', 1, 126, -50, 3, -S / 2, 'tokugawa', '徳川 南の野', { far: true, tLazy: true }),
    // 11/21 23時 クラウド 長久手の持ち主（act bot 216秒「本多忠勝の駆けつけの備 二 が (86,−148)→(86,−120) へ一息に 28m 飛ぶ」15回）：
    //   b_t03b_nagakute.js の見えない壁（x±158・z±120）の外に置いた行（T2・T4・T5・T7〜T10・H6・H7）は立った時に壁で引き戻されていた。
    //   備の幅（横向きは z に±19.5）が壁の内に収まる所へ置き直し、東の二の列（x=126）に並べて重ならないように
    // 11/20 夜：一六一〇人→一八〇〇人以上へ。布陣図の本多忠勝（小牧山から駆けつけ）・信雄の本陣・水野の一の備を南北の野へ
    blk('ngT8', '本多忠勝の駆けつけの備', 1, 80, -98, 3, -S / 2, 'tokugawa', '徳川 北の野', { far: true, tLazy: true }),
    blk('ngT9', '信雄の本陣の備', 1, 126, -8, 3, -S / 2, 'nobukatsu', '徳川 南東の野', { far: true, tLazy: true }),
    blk('ngT10', '水野の一の備', 1, 126, 34, 3, -S / 2, 'tokugawa', '徳川 南の野', { far: true, tLazy: true }),
  ] },
  // 千石堀（docs/fujin/t04a_sengokubori.md）：北（−z）が羽柴の野（始め (0,−168)・本陣 (−18,−142)）・南が城（北の土橋・二の丸 (4,−16)・本丸 (0,41)）。
  //   羽柴は参道（x±30）の東西の野に、根来衆は城の東西の外と南に。参道・土橋・本陣・城の建物・中村と仙石の持ち場 (92,−44)・(−88,−52) は空ける
  // 11/21 クラウド 紀州の持ち主（act bot 91秒「仙石の西の備 二 が一点に重なって止まる」(-21,-124)）：K456 の付け直しで羽柴の十行が全部、参道沿いの秀吉・秀次・長谷川らの横へ寄せられ、
  //   「中村の東の備」が参道の西 (-29,-84)・「仙石の西の備」が本陣の前 (-21,-124) に立ち、参道に三十塊が重なっていた。noAttach [0]＝羽柴は布陣図の持ち場（東西の野）のまま（根来の側まで外すと積善寺の手が城の前 (-24,-7) で重なった）。advSides [0]＝持ち場からでも斬り合いへは前へ出す（fujinAdvance）
  // 12/09 クラウドす K834：WIDE_IDS で広げる時は城と寄せ口の外の野だけ倍（t04a_sengokubori/wide.js の SW）
  // 12/12 08:35 UTC クラウド 紀州の持ち主（天王寺の関所 点67・描かずの探り）：根来の側（side 1）は付け直し（attachRows）で城の内の根来の将の『前・横』へ寄せられ、
  //   西・東・南の外の備と積善寺・畠中の手（布陣図は城の東西の野と南）が十五塊とも城の内 (−45〜46, 10〜46) に詰まって構えのまま立っていた（120秒）。
  //   根来の側も付け直さず表の持ち場（布陣図の野）のまま。?k1212sg=0 で前
  t04a_sengokubori: { wideMap: (r) => SW4A.fw(r.x, r.z), noAttach: (typeof location !== 'undefined' && /[?&]k1212sg=0\b/.test(location.search)) ? [0] : [0, 1], advSides: [0], tRoom: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('sgH1', '羽柴の先手の西の備', 0, -62, -100, 3, 0, 'toyotomi', '羽柴 参道の西'),
    blk('sgH2', '羽柴の先手の東の備', 0, 62, -100, 3, 0, 'toyotomi', '羽柴 参道の東'),
    blk('sgH3', '筒井の後ろの備', 0, -56, -132, 3, 0, 'umebachi', '羽柴 参道の西'),
    blk('sgH4', '堀の後ろの備', 0, 56, -128, 3, 0, 'hori', '羽柴 参道の東'),
    blk('sgH5', '仙石の西の備', 0, -125, -70, 3, 0, 'toyotomi', '羽柴 西の野'),
    blk('sgH6', '中村の東の備', 0, 125, -66, 3, 0, 'toyotomi', '羽柴 東の野'),
    blk('sgH7', '小西の後ろの備', 0, -120, -120, 3, 0, 'konishi', '羽柴 西の奥'),
    blk('sgH8', '蜂須賀の後ろの備', 0, 122, -122, 3, 0, 'hachisuka', '羽柴 東の奥'),
    blk('sgH9', '秀吉の旗本の西の備', 0, -70, -160, 3, 0, 'toyotomi', '羽柴 本陣の周り'),
    blk('sgH10', '秀長の予備の東の備', 0, 76, -156, 3, 0, 'toyotomi', '羽柴 本陣の周り'),
    blk('sgN1', '根来の西の外の備', 1, -70, 10, 3, S, 'maru', '根来 城の西', { far: true, tLazy: true, ...K1211IC }),
    blk('sgN2', '根来の東の外の備', 1, 70, 16, 3, S, 'maru', '根来 城の東', { far: true, tLazy: true, ...K1211IC }),
    blk('sgN3', '根来の本丸の南の備', 1, 0, 96, 3, S, 'maru', '根来 城の南', { far: true, tLazy: true, ...K1211IC }),
    blk('sgN4', '積善寺の手', 1, -110, 30, 3, S, 'maru', '根来 城の西', { far: true, tLazy: true, ...K1211IC }),
    blk('sgN5', '畠中の手', 1, 112, 36, 3, S, 'maru', '根来 城の東', { far: true, tLazy: true, ...K1211IC }),
  ] },
  // 根来寺（docs/fujin/t04_negoro.md）：谷の向きの座標（lx 左・lz 奥へ）。始め P(0,−140)・大門 lz≈−86・菩提川の橋 (0,40)・大塔 lz≈86。
  //   羽柴は谷の口（lz−230〜−120）の左右の山裾に、根来衆は大門の外の左右と寺の奥の山裾に。参道（lx±28）・坊舎・大門池 (46,−26) は空ける
  t04_negoro: { wideMap: (r) => ngWideRow(r), pcCap: 2100, pcReach: 480, tRoom: -25, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('ngoH1', '秀次の左の備', 0, ...NGP(-60, -170), 3, NGR, 'toyotomi', '羽柴 谷の口'),
    blk('ngoH2', '秀次の右の備', 0, ...NGP(60, -170), 3, NGR, 'toyotomi', '羽柴 谷の口'),
    blk('ngoH3', '筒井の後ろの備', 0, ...NGP(-62, -215), 3, NGR, 'umebachi', '羽柴 谷の口'),
    blk('ngoH4', '堀の後ろの備', 0, ...NGP(62, -215), 3, NGR, 'hori', '羽柴 谷の口'),
    blk('ngoH5', '仙石の左の備', 0, ...NGP(-62, -125), 3, NGR, 'toyotomi', '羽柴 左の山裾'),
    blk('ngoH6', '中村の備', 0, ...NGP(62, -125), 3, NGR, 'toyotomi', '羽柴 右の山裾'),
    blk('ngoH7', '蜂須賀の備', 0, ...NGP(-100, -200), 3, NGR, 'hachisuka', '羽柴 左の山裾', { far: true, tLazy: true }),
    blk('ngoH8', '秀長の備', 0, ...NGP(100, -200), 3, NGR, 'toyotomi', '羽柴 右の山裾', { far: true, tLazy: true }),
    blk('ngoN1', '根来の大門の左の外', 1, ...NGP(-62, -70), 3, NGR + S, 'maru', '根来 大門の外', { far: true, tLazy: true }),
    blk('ngoN2', '根来の大門の右の外', 1, ...NGP(62, -70), 3, NGR + S, 'maru', '根来 大門の外', { far: true, tLazy: true }),
    blk('ngoN3', '雑賀の鉄砲の後ろ', 1, ...NGP(-85, -30), 3, NGR + S, 'maru', '根来 門前の左', { far: true, tLazy: true }),
    blk('ngoN4', '行人方の寺の右の備', 1, ...NGP(88, 20), 3, NGR + S, 'maru', '根来 寺の右', { far: true, tLazy: true }),
    blk('ngoN5', '奥の院の左の備', 1, ...NGP(-90, 100), 3, NGR + S, 'maru', '根来 奥の院', { far: true, tLazy: true }),
    // 11/22 iMac k592（長の決め・PC だけ千八百）：羽柴の谷の口の奥にもう一塊（携帯は 140m の内だけ・上限は変えない）
    blk('ngoH9', '羽柴の谷の口の後詰', 0, ...NGP(0, -250), 3, NGR, 'toyotomi', '羽柴 谷の口', { far: true, tLazy: true }),
  ] },
  // 太田城（docs/fujin/t04b_ota.md）：城は中心 (0,0)・半径 24。堤の輪（半径およそ 65）・北の土橋 (0,−58)・始め (−34,−112)・陣 (−18,−104)・堰 (−46,−46)・土俵 (−34,−80)・東の堤 (60,−18)。
  //   羽柴は輪の外の四方（布陣図の五手）に。雑賀衆は城の内（空きが狭いので少し）。堤の輪の中の水と土橋・陣・堰・土俵には置かない
  // 12/05 クラウド 紀州の持ち主（act bot ★★ 341・476秒「秀吉の旗本の西の備 二」9〜11人が城の塀の内 (-21,-22)・(-19,-14) で一点に重なり止まった）：
  //   K457 の起こし（fujin_wake）で本陣の旗本・小荷駄が②から斬り合いへ出て、攻めのまま水の城の塀の内まで歩いた。太田城は水攻めで開城し、寄せ手は城に入っていない（A）。
  //   秀吉の旗本と小荷駄の守りは北の本陣で待つ（noEngage を書いて _neHold・fixedPos で斬り合いへ出る武将に付け直さない）。秀長・蜂須賀・中村らの備は今まで通り段に合わせて出る
  t04b_ota: { wideMap: (r) => OB.fw(r.x, r.z), tRoom: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('otH1', '蜂須賀の西北の備', 0, -126, -82, 3, S / 2, 'hachisuka', '羽柴 西北'),
    blk('otH2', '蜂須賀の後ろの備', 0, -150, -30, 3, S / 2, 'hachisuka', '羽柴 西北'),
    blk('otH3', '仙石の西南の備', 0, -140, 62, 3, S / 2, 'toyotomi', '羽柴 西南', { far: true, tLazy: true, ...k1749('仙石の西南の備', [['仙石秀久']]) }),
    blk('otH4', '浅野の南の備', 0, -10, 135, 3, S, 'toyotomi', '羽柴 南', { far: true, tLazy: true, ...k1749('浅野の南の備', [['浅野長政', 'asano'], ['宇喜多秀家', 'ukita']]) }),
    blk('otH5', '小西の東南の備', 0, 120, 95, 3, -S / 2, 'konishi', '羽柴 東南', { far: true, tLazy: true, ...k1749('小西の東南の備', [['小西行長']]) }),
    blk('otH6', '中村の東北の備', 0, 130, -50, 3, -S / 2, 'toyotomi', '羽柴 東北', { far: true, tLazy: true, ...k1749('中村の東北の備', [['中村一氏']]) }),
    blk('otH7', '中村の後ろの備', 0, 150, -100, 3, -S / 2, 'toyotomi', '羽柴 東北', { far: true, tLazy: true }),
    blk('otH8', '秀吉の旗本の西の備', 0, -70, -150, 3, 0, 'toyotomi', '羽柴 北の本陣', { noEngage: true, fixedPos: true }),
    blk('otH9', '秀吉の旗本の東の備', 0, 40, -145, 3, 0, 'toyotomi', '羽柴 北の本陣', { noEngage: true, fixedPos: true }),
    blk('otH10', '秀長の築堤の北の備', 0, 85, -120, 3, 0, 'toyotomi', '羽柴 北の本陣', { ...k1749('秀長の築堤の北の備', [['羽柴秀次']], true) }),
    blk('otH11', '小荷駄の守り', 0, -100, -135, 3, 0, 'toyotomi', '羽柴 北の本陣', { noEngage: true, fixedPos: true }),
    blk('otH12', '秀吉の旗本の奥の備', 0, -40, -182, 3, 0, 'toyotomi', '羽柴 北の本陣', { noEngage: true, fixedPos: true }),
    blk('otH13', '秀長の予備の奥の備', 0, 20, -178, 3, 0, 'toyotomi', '羽柴 北の本陣', { ...k1749('秀長の予備の奥の備', [['細川忠興', 'kuyo'], ['蒲生氏郷', 'tsuru']], true) }),
    // 12/05 07:35 UTC クラウド 紀州の持ち主（act・中学生 bot --mobile 136・316秒「太田の城の西の備 一」5人が南の塀ぎわ (-10〜-13,26) で一点に重なり止まった）：
    //   城の内の雑賀は水に囲まれて打って出られない（出るのは段の筋書きの組だけ）。上田の城の備と同じく持ち場に留める
    // 12/05 13:30 UTC クラウド 紀州の持ち主（関所の気になる所「敵の山 29（物差し50）」・描かずの数え --mobile で城方の本物 1〜25人）：
    //   五千が籠もる城の内に二備六人ずつしか居ず、寄せ手二百に対し城が空に見えた。城の内の備を四つにし、携帯でも一備十〜十四人に（tN）。
    //   置き場は塀の内の小屋（(0,9)・(-12,-6)）と北の門の道（x≒0）を外す。持ち場に留めるのは今まで通り（castleHome に南・北東も足す）。
    //   reachK 1.6＝城の島は始めの陣から百十七m（近い備の扱い・八十m の内に数える）で、空き待ちにせず始めに立てる。
    //   noEngage を書いて _neHold（K457 の起こしで水の城から堤の寄せ手へ歩き出て、九十秒までに討たれ尽くした＝描かずの数え）
    blk('otS1', '太田の城の西の備', 1, -12, 8, 1, 0, 'maru', '雑賀 城の内', { fixedPos: true, stay: true, noEngage: true, tN: 14, reachK: 1.6 }),
    blk('otS2', '太田の城の東の備', 1, 12, 6, 1, 0, 'maru', '雑賀 城の内', { fixedPos: true, stay: true, noEngage: true, tN: 14, reachK: 1.6 }),
    blk('otS3', '太田の城の南の備', 1, 0, 18, 1, 0, 'maru', '雑賀 城の内', { fixedPos: true, stay: true, noEngage: true, tN: 10, reachK: 1.6 }),
    blk('otS4', '太田の城の北東の備', 1, 13, -12, 1, 0, 'maru', '雑賀 城の内', { fixedPos: true, stay: true, noEngage: true, tN: 10, reachK: 1.6 }),
  ] },
  // 野田・福島（11/19 iMac army-02・kaito「天王寺レベルの軍勢」・docs/fujin/nodafukushima.md：織田 三万二千・三人衆 八千）。前は60秒で 244。
  //   織田は堤（z−8）の南の野（本人の持ち場 |x|<60・織田の本陣 (40,44)・村の家・民の道の外）に、敵は中洲の砦の奥（z−114〜−128・福島砦 (0,−46〜−100)・野田砦 x−142〜−102 の外）に、
  //   家ごとの塊（一塊 44 人）で置く。持ち場で待つだけ・勝ち負けの組に入らない（keep）。川（z−30・z−142）・浅瀬の道・砦の門の前には置かない。
  // 11/30 05:34 UTC stall_kick 係 Mac（K659・mem_budget 240 --mobile 描かず＝本物の兵の山 269・240秒 255＞上限250）：携帯だけ布陣の表の空きを二十引く（パソコンは tRoomPC 0＝今まで通り・見た目は変えない）
  // 12/09 クラウドわ K834：WIDE_IDS で広げた時は砦と寄せ口の箱（x ±110・z −110〜60）の外だけ 1.6 倍（nodafukushima/wide.js）
  nodafukushima: { wideMap: (r) => NB_NODA.fw(r.x, r.z), tRoom: -20, tRoomPC: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('ndO1', '織田の後備え 西の端', 0, -150, 72, 3, S, 'oda', '織田 南の野', { far: true, tLazy: true }),
    blk('ndO2', '柴田の後ろの備え', 0, -108, 72, 3, S, 'oda', '織田 南の野'),
    blk('ndO3', '織田の後備え 西', 0, -66, 72, 3, S, 'oda', '織田 南の野'),
    blk('ndO4', '佐久間の後ろの備え', 0, -24, 72, 3, S, 'oda', '織田 南の野'),
    blk('ndO5', '織田の旗本の後ろ', 0, 62, 72, 3, S, 'eiraku', '織田 南の野'),
    blk('ndO6', '織田の後備え 東', 0, 104, 72, 3, S, 'oda', '織田 南の野'),
    blk('ndO7', '織田の後詰', 0, 20, 90, 2, S, 'oda', '織田 南の野'),
    blk('ndI1', '三好の後備え 野田砦の東', 1, -86, -114, 3, 0, 'miyoshi', '三人衆 中洲の奥'),
    blk('ndI2', '三好の後備え 福島砦の西', 1, -44, -114, 3, 0, 'miyoshi', '三人衆 中洲の奥'),
    blk('ndI3', '三好長逸の後備え', 1, -2, -116, 3, 0, 'miyoshi', '三人衆 中洲の奥'),
    blk('ndI4', '三好の後備え 福島砦の東', 1, 40, -114, 3, 0, 'miyoshi', '三人衆 中洲の奥'),
    blk('ndI5', '岩成の後備え', 1, 82, -112, 3, 0, 'miyoshi', '三人衆 中洲の奥'),
    blk('ndI6', '三好宗渭の後備え', 1, -128, -116, 3, 0, 'miyoshi', '三人衆 中洲の奥'),
    blk('ndI7', '三人衆の控え 西', 1, -86, -128, 3, 0, 'miyoshi', '三人衆 中洲の奥の奥'),
    blk('ndI8', '三人衆の控え 東', 1, -2, -130, 3, 0, 'miyoshi', '三人衆 中洲の奥の奥'),
  ] },
  // 志賀（11/19 iMac army-02・kaito「天王寺レベルの軍勢」・docs/fujin/shiga.md：織田 九百五十・浅井朝倉 三万）。前は60秒で 288。
  //   坂本の谷は狭い（x−40〜90・西は宇佐山の斜面・東は湖）。敵は谷の北（z−112〜−160・街道の先手 (28,−96)・浅井の先手 (−22,−92)・畑 (66,−108) の奥）に、
  //   織田は町の南の野（x44・湖の道 x60〜80 と宇佐山の曲輪の外）に、家ごとの塊（一塊 44 人）で置く。持ち場で待つだけ・勝ち負けの組に入らない（keep）。
  shiga: { pcCap: 2100, pcCapMax: 1000, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('sgO1', '織田の守りの後詰 1', 0, 44, 58, 2, S, 'oda', '織田 坂本の南の野'),
    blk('sgO2', '織田の守りの後詰 2', 0, 44, 74, 2, S, 'oda', '織田 坂本の南の野'),
    blk('sgO3', '織田の守りの後詰 3', 0, 44, 90, 2, S, 'oda', '織田 坂本の南の野'),
    blk('sgO4', '織田の守りの後詰 4', 0, 44, 106, 2, S, 'oda', '織田 坂本の南の野'),
    blk('sgO5', '織田の守りの後詰 5', 0, 44, 122, 2, S, 'oda', '織田 坂本の南の野'),
    blk('sgO6', '織田の守りの後詰 6', 0, 44, 138, 2, S, 'oda', '織田 坂本の南の野'),
    blk('sgO7', '織田の守りの後詰 7', 0, 44, 154, 2, S, 'oda', '織田 坂本の南の野'),
    blk('sgE1', '浅井の後備え 1', 1, -12, -112, 3, 0, 'azai', '浅井・朝倉 街道の奥'),
    blk('sgE2', '朝倉の後備え 2', 1, 30, -112, 3, 0, 'asakura', '浅井・朝倉 街道の奥'),
    blk('sgE3', '浅井の後備え 3', 1, -12, -128, 3, 0, 'azai', '浅井・朝倉 街道の奥'),
    blk('sgE4', '朝倉の後備え 4', 1, 30, -128, 3, 0, 'asakura', '浅井・朝倉 街道の奥'),
    blk('sgE5', '朝倉の後備え 5', 1, 72, -128, 3, 0, 'asakura', '浅井・朝倉 街道の奥'),
    blk('sgE6', '浅井の後備え 6', 1, -12, -144, 3, 0, 'azai', '浅井・朝倉 街道の奥', { far: true, tLazy: true }),
    blk('sgE7', '朝倉の後備え 7', 1, 30, -144, 3, 0, 'asakura', '浅井・朝倉 街道の奥', { far: true, tLazy: true }),
    blk('sgE8', '浅井の後備え 8', 1, -12, -160, 3, 0, 'azai', '浅井・朝倉 街道の奥', { far: true, tLazy: true }),
    blk('sgE9', '朝倉の後備え 9', 1, 30, -160, 3, 0, 'asakura', '浅井・朝倉 街道の奥', { far: true, tLazy: true }),
  ] },
  // 比叡山攻め（11/19 iMac army-02・kaito「天王寺レベルの軍勢」・docs/fujin/hieizan.md：織田 およそ三万・延暦寺方 およそ四千）。前は60秒で 217。
  //   山は急（西の x<140 は高さ 18m 超）なので、織田は東の麓の平（x208・250・坂本 (96,6) の寄せ口と z−30〜30 の道は空ける）に山へ向けて、
  //   僧兵は麓の石段（x160）に東（織田）へ向けて、家ごとの塊（一塊 44 人）。史実の比（七対一）を守って僧兵は五塊。持ち場で待つだけ（keep）。
  hieizan: { pcCap: 2100, pcReach: 480, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('hiO1', '織田の囲み 1', 0, 208, -96, 3, -S / 2, 'oda', '織田 麓の囲み（坂本・堅田）'),
    blk('hiO2', '織田の囲み 2', 0, 208, -64, 3, -S / 2, 'oda', '織田 麓の囲み（坂本・堅田）'),
    blk('hiO3', '織田の囲み 3', 0, 208, -32, 3, -S / 2, 'eiraku', '織田 麓の囲み（坂本・堅田）'),
    blk('hiO4', '織田の囲み 4', 0, 208, 36, 3, -S / 2, 'oda', '織田 麓の囲み（坂本・堅田）'),
    blk('hiO5', '織田の囲み 5', 0, 208, 68, 3, -S / 2, 'oda', '織田 麓の囲み（坂本・堅田）'),
    blk('hiO6', '織田の囲み 6', 0, 208, 100, 3, -S / 2, 'eiraku', '織田 麓の囲み（坂本・堅田）'),
    blk('hiO7', '織田の囲み 7', 0, 208, 132, 3, -S / 2, 'oda', '織田 麓の囲み（坂本・堅田）'),
    blk('hiO8', '織田の囲み 8', 0, 250, -64, 3, -S / 2, 'oda', '織田 麓の囲み（坂本・堅田）', { far: true, tLazy: true }),
    blk('hiO9', '織田の囲み 9', 0, 250, -32, 3, -S / 2, 'eiraku', '織田 麓の囲み（坂本・堅田）', { far: true, tLazy: true }),
    blk('hiO10', '織田の囲み 10', 0, 250, 36, 3, -S / 2, 'oda', '織田 麓の囲み（坂本・堅田）', { far: true, tLazy: true }),
    blk('hiO11', '織田の囲み 11', 0, 250, 68, 3, -S / 2, 'oda', '織田 麓の囲み（坂本・堅田）', { far: true, tLazy: true }),
    // 11/22 iMac k592（長の決め・PC だけ千八百）：麓の囲みの外の列をもう三つ（遠い列＝携帯は 140m の内に来た時だけ・上限は変えない）
    blk('hiO12', '織田の囲み 12', 0, 250, 100, 3, -S / 2, 'oda', '織田 麓の囲み（坂本・堅田）', { far: true, tLazy: true }),
    blk('hiO13', '織田の囲み 13', 0, 250, 132, 3, -S / 2, 'eiraku', '織田 麓の囲み（坂本・堅田）', { far: true, tLazy: true }),
    blk('hiO14', '織田の囲み 14', 0, 250, -96, 3, -S / 2, 'oda', '織田 麓の囲み（坂本・堅田）', { far: true, tLazy: true }),
    blk('hiM1', '山門の僧兵 北の石段', 1, 160, -52, 3, S / 2, 'shuro', '延暦寺 山門の麓'),
    blk('hiM2', '山門の僧兵 南の石段', 1, 160, 52, 2, S / 2, 'shuro', '延暦寺 山門の麓'),
  ] },
  // 11/19 係（kaito「天王寺レベルの軍勢」・八尾若江）：両軍の本物の兵を千八百以上に。家ごとの塊（blk・一塊 44 人）と幟の林。持ち場で待つだけ（noEngage）・keep・idleFar。
  //   座標は b_k14_yao_wakae.js のとおり：北（−z）が若江、南が八尾。徳川は東（＋x・西向き＝−S/2）、大坂は西（−x・東向き＝S/2）。
  //   玉串川（x≈40〜48）・長瀬川（x≈−52〜−64）・若江の堤（x≈−8）・東西の道（z≈0〜10）・主人公の寄せ口（96,6）・二つの本陣の道は空ける。史実の比（藤堂 5000・井伊 3200：木村 4700・長宗我部 5300）で徳川が東に厚い
  // 11/30 stall_kick 係 Mac（K659 八尾・若江：携帯の一秒ごとの数えで 45〜110秒 251〜266。途中で立つ遠い備（山口の後ろの備・長宗我部の予備・後備え）が上限 250 ぎりぎりで六人ずつ立った）：三木と同じ tHard
  k14_yao_wakae: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], tHard: true, rows: mkOsakaWide([
    blk('ywI1', '井伊の後備え 一', 0, 150, -24, 3, -S / 2, 'ii', '徳川 東の田'),
    blk('ywI2', '井伊の後備え 二', 0, 152, -76, 3, -S / 2, 'ii', '徳川 東の田'),
    blk('ywI3', '井伊の後備え 三', 0, 150, -126, 3, -S / 2, 'ii', '徳川 東の田'),
    blk('ywI4', '井伊の旗本の後ろ', 0, 186, -92, 3, -S / 2, 'ii', '徳川 東の田'),
    blk('ywT1', '藤堂の後備え 一', 0, 150, 40, 3, -S / 2, 'todo', '徳川 東の田'),
    blk('ywT2', '藤堂の後備え 二', 0, 156, 92, 3, -S / 2, 'todo', '徳川 東の田'),
    blk('ywT3', '藤堂の旗本の後ろ', 0, 172, 140, 3, -S / 2, 'todo', '徳川 東の田'),
    blk('ywT4', '藤堂の予備', 0, 190, 20, 3, -S / 2, 'todo', '徳川 東の田'),
    blk('ywT5', '藤堂の二陣の後ろ', 0, 190, 70, 3, -S / 2, 'todo', '徳川 東の田'),
    blk('ywC1', '長宗我部の後備え 一', 1, -96, 40, 3, S / 2, 'chosokabe', '大坂 長瀬川の西'),
    blk('ywC2', '長宗我部の後備え 二', 1, -100, 160, 3, S / 2, 'chosokabe', '大坂 長瀬川の西'),
    blk('ywC3', '長宗我部の旗本の後ろ', 1, -140, 60, 3, S / 2, 'chosokabe', '大坂 長瀬川の西'),
    blk('ywC4', '長宗我部の予備', 1, -144, 140, 3, S / 2, 'chosokabe', '大坂 長瀬川の西'),
    blk('ywC5', '長宗我部の八尾の南の備', 1, -30, 164, 3, S / 2, 'chosokabe', '大坂 八尾の南', { far: true, tLazy: true }),
    blk('ywK1', '木村の後備え 一', 1, -96, -96, 3, S / 2, 'toyotomi', '大坂 若江の西'),
    blk('ywK2', '木村の後備え 二', 1, -100, -150, 3, S / 2, 'toyotomi', '大坂 若江の西'),
    blk('ywK3', '木村の旗本の後ろ', 1, -142, -100, 3, S / 2, 'toyotomi', '大坂 若江の西', { far: true, tLazy: true }),
    blk('ywK4', '木村の若江の北の備', 1, -30, -176, 3, S / 2, 'toyotomi', '大坂 若江の北', { far: true, tLazy: true }),
    blk('ywK5', '山口弘定の後ろの備', 1, 12, -184, 3, S / 2, 'toyotomi', '大坂 若江の北', { far: true, tLazy: true }),
    blk('ywK6', '内藤長秋の後ろの備', 1, -30, -30, 3, S / 2, 'toyotomi', '大坂 若江の南の田', { far: true, tLazy: true }),
  ]) },
  // 11/19 係（army-05・kaito「天王寺レベルの軍勢」・docs/fujin/tedorigawa.md）：手取川の北岸（−z）。前は 60秒で本物 273。
  //   織田（柴田・丹羽・前田の本陣の左右）の後備えと、上杉（先手・後備えの奥）を家ごとの塊（一塊 44 人）と幟で足す。
  //   主人公の道（x −20〜20・殿の持ち場 0,−38 から渡り口）と渡河列（x ±8）は空け、川（z −26〜20）・南岸には置かない。持ち場で待つだけ（noEngage）。
  //   idleFar：携帯で本人から遠く待つだけの備を休ませる（idle_far.js）。上杉の奥は本人が来るまで立たない（lazy）
  // 12/09 クラウドし K834：WIDE_IDS で広げる時は東西の外（|x|≧100）の備だけ外へ（tedorigawa/wide.js の tdWideMap）。川と持ち場の備はそのまま。u12 は下で広げた表を写す
  tedorigawa: { wideMap: tdWideMap, reachK: 1.6, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: mkUesugiWide([
    blk('tdO1', '丹羽長秀の後備え 西', 0, -75, -52, 3, S, 'sujikai', '織田 北岸の西'),
    blk('tdO2', '稲葉・氏家の後備え', 0, -118, -52, 3, S, 'oda', '織田 北岸の西'),
    blk('tdO3', '前田利家の後備え 東', 0, 75, -52, 3, S, 'maeda', '織田 北岸の東'),
    blk('tdO4', '佐々・不破の後備え', 0, 118, -52, 3, S, 'oda', '織田 北岸の東'),
    blk('tdO5', '柴田の旗本の後ろ 西', 0, -75, -92, 3, S, 'oda', '織田 北岸の奥'),
    blk('tdO6', '安藤・金森の備', 0, -118, -92, 3, S, 'oda', '織田 北岸の奥'),
    blk('tdO7', '柴田の旗本の後ろ 東', 0, 75, -92, 3, S, 'oda', '織田 北岸の奥'),
    blk('tdO8', '滝川の後詰', 0, 118, -92, 3, S, 'takigawa', '織田 北岸の奥'),
    blk('tdU1', '上杉の後備え 西の端', 1, -150, -236, 3, 0, 'uesugi', '上杉 奥', { far: true, tLazy: true }),
    blk('tdU2', '上杉の後備え 西', 1, -105, -236, 3, 0, 'uesugi', '上杉 奥', { far: true, tLazy: true }),
    blk('tdU3', '上杉の後備え 西寄り', 1, -60, -236, 3, 0, 'uesugi', '上杉 奥', { far: true, tLazy: true }),
    blk('tdU4', '上杉の後備え 中', 1, -15, -238, 3, 0, 'uesugi', '上杉 奥', { far: true, tLazy: true }),
    blk('tdU5', '上杉の後備え 東', 1, 110, -234, 3, 0, 'uesugi', '上杉 奥', { far: true, tLazy: true }),
    blk('tdU6', '上杉の後備え 東の端', 1, 152, -232, 3, 0, 'uesugi', '上杉 奥', { far: true, tLazy: true }),
  ]) },
  // 11/19 係（army-05・kaito「天王寺レベルの軍勢」・docs/fujin/shigisan.md）：前は 60秒で本物 275。
  //   織田（信忠の本陣・筒井・細川・羽柴の囲みの後ろと両脇の麓の野）に後備えを、松永（山の西と東の斜面）に二の曲輪の守りを、家ごとの塊（一塊 44 人）と幟で足す。
  //   登城道（x −6〜6）・九十九折り・寺（58,14）・雄嶽の曲輪の尾根（x −36〜36）・目の前の備の置き場には置かない。持ち場で待つだけ（noEngage）。携帯は idleFar で遠い備を休ませる
  shigisan: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('sgO1', '信忠の旗本の後備え 西', 0, -75, 172, 3, S, 'oda', '織田 麓の後備え'),
    blk('sgO2', '織田の後備え 西の端', 0, -120, 172, 3, S, 'oda', '織田 麓の後備え'),
    blk('sgO3', '信忠の旗本の後備え 東', 0, 75, 172, 3, S, 'oda', '織田 麓の後備え'),
    blk('sgO4', '織田の後備え 東の端', 0, 120, 172, 3, S, 'oda', '織田 麓の後備え'),
    blk('sgO5', '佐久間の後詰', 0, -75, 196, 3, S, 'sakuma', '織田 麓の奥'),
    blk('sgO6', '丹羽の後詰', 0, 75, 196, 3, S, 'sujikai', '織田 麓の奥'),
    blk('sgO7', '細川の後詰', 0, 120, 196, 3, S, 'oda', '織田 麓の奥'),
    blk('sgO8', '羽柴の後詰', 0, -120, 196, 3, S, 'oda', '織田 麓の奥'),
    blk('sgO9', '筒井の後詰', 0, 120, 70, 3, S, 'umebachi', '織田 東の野'),
    blk('sgO10', '明智の後詰', 0, 120, 42, 3, S, 'akechi', '織田 東の野'),
    blk('sgO11', '羽柴の囲みの西', 0, -125, 70, 3, S, 'oda', '織田 西の野'),
    blk('sgO12', '佐久間の囲みの西', 0, -135, 42, 3, S, 'sakuma', '織田 西の野'),
    blk('sgO13', '織田の西の野の後詰', 0, -130, 100, 3, S, 'oda', '織田 西の野'),
    blk('sgO14', '織田の東の野の後詰', 0, 130, 100, 3, S, 'oda', '織田 東の野'),
    blk('sgO15', '織田の後備え 西の奥', 0, -120, 220, 3, S, 'oda', '織田 麓の奥'),
    blk('sgO16', '織田の後備え 東の奥', 0, 120, 220, 3, S, 'oda', '織田 麓の奥'),
    blk('sgM1', '松永の西の斜面の備 一', 1, -100, -100, 3, 0, 'todo', '松永 西の斜面', { far: true, tLazy: true }),
    blk('sgM2', '松永の西の斜面の備 二', 1, -100, -150, 3, 0, 'todo', '松永 西の斜面', { far: true, tLazy: true }),
    blk('sgM3', '松永の西の斜面の備 三', 1, -100, -200, 3, 0, 'todo', '松永 西の斜面', { far: true, tLazy: true }),
    // 11/21 09:40 クラウド 信貴山の持ち主（K582）：一番奥（z−250・本丸の裏）の四の備は持ち場で待つだけ（noEngage）。本丸の段で本人へ寄せようとして崖に阻まれ、十人が一点に重なった★★（せっかち 501秒 西四 (-45,-185)・act 743秒 東四 (79,-222)）
    blk('sgM4', '松永の西の斜面の備 四', 1, -100, -250, 3, 0, 'todo', '松永 西の斜面', { far: true, tLazy: true, noEngage: true }),
    // 11/21 クラウド 信貴山の持ち主：東の斜面の備は持ち場で待つ（stayPut）。松永の武将に付いて城の中へ歩こうとし、行き先へ届かず小組5人が (-76,-88)・(76,-243) に一点に重なった（act bot 04:28〜04:41 116〜156秒 ★★×2〜4）
    blk('sgM5', '松永の東の斜面の備 一', 1, 100, -100, 3, 0, 'todo', '松永 東の斜面', { far: true, tLazy: true, stayPut: true }),
    blk('sgM6', '松永の東の斜面の備 二', 1, 100, -150, 3, 0, 'todo', '松永 東の斜面', { far: true, tLazy: true, stayPut: true }),
    blk('sgM7', '松永の東の斜面の備 三', 1, 100, -200, 3, 0, 'todo', '松永 東の斜面', { far: true, tLazy: true, stayPut: true }),
    blk('sgM8', '松永の東の斜面の備 四', 1, 100, -250, 3, 0, 'todo', '松永 東の斜面', { far: true, tLazy: true, stayPut: true, noEngage: true }),
  ] },
  // 11/19 係（army-05・kaito「天王寺レベルの軍勢」・docs/fujin/miki.md）：三木の戦場は城（70,30）の西の平野（x −240〜12・平ら）。前は 60秒で本物 238。
  //   羽柴（二万）は平野の西の端（x −210・−168）と北（z −205）に後備えを、別所と毛利の搬入（七千五百）は城の西の麓（x 12）と搬入の護衛の後ろ（x −190）に、
  //   家ごとの塊（一塊 44 人）と幟で置く。主人公の始め（−80,−47）・大村（−64,−118）・平田（−80,−64）・大村道と搬入の道（x −155〜35・z −160〜10）の筋には置かない。持ち場で待つだけ（noEngage）
  // 11/30 クラウドか（K659）：tHard＝携帯は近い備も上限 250 を越えては立てない（fujin_place.js）
  miki: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], tHard: true, rows: [
    blk('mkH1', '羽柴の備 平野の西 1', 0, -210, -150, 3, S / 2, 'toyotomi', '羽柴 西の平野', { far: true, tLazy: true }),
    blk('mkH2', '羽柴の備 平野の西 2', 0, -210, -110, 3, S / 2, 'toyotomi', '羽柴 西の平野', { far: true, tLazy: true }),
    blk('mkH3', '羽柴の備 平野の西 3', 0, -210, -70, 3, S / 2, 'toyotomi', '羽柴 西の平野', { far: true, tLazy: true }),
    blk('mkH4', '羽柴の備 平野の西 4', 0, -210, -30, 3, S / 2, 'toyotomi', '羽柴 西の平野', { far: true, tLazy: true }),
    blk('mkH5', '羽柴の備 平野の西 5', 0, -210, 10, 3, S / 2, 'toyotomi', '羽柴 西の平野', { far: true, tLazy: true }),
    blk('mkH6', '羽柴の備 平野の西 6', 0, -210, 50, 3, S / 2, 'toyotomi', '羽柴 西の平野', { far: true, tLazy: true }),
    blk('mkH7', '羽柴の備 平野の西 7', 0, -210, 90, 3, S / 2, 'toyotomi', '羽柴 西の平野', { far: true, tLazy: true }),
    blk('mkH8', '羽柴の備 平野の西 8', 0, -210, 130, 3, S / 2, 'toyotomi', '羽柴 西の平野', { far: true, tLazy: true }),
    blk('mkB1', '別所の城下の備 1', 1, 12, -70, 3, -S / 2, 'mori', '別所 城の西の麓'),
    blk('mkB2', '別所の城下の備 2', 1, 12, -30, 3, -S / 2, 'mori', '別所 城の西の麓'),
    blk('mkB3', '別所の城下の備 3', 1, 12, 10, 3, -S / 2, 'mori', '別所 城の西の麓'),
    blk('mkB4', '別所の城下の備 4', 1, 12, 50, 3, -S / 2, 'mori', '別所 城の西の麓'),
    blk('mkB5', '別所の城下の備 5', 1, 12, 90, 3, -S / 2, 'mori', '別所 城の西の麓'),
    blk('mkB6', '別所の城下の備 6', 1, 12, 130, 3, -S / 2, 'mori', '別所 城の西の麓'),
    // 11/21 クラウド 三木の持ち主（K582 携帯の act bot 101秒・★★：『毛利の搬入の護衛 1 二』5人が fujin_wake で起きて東へ出、行き先無しの攻めのまま (-153,-109) で重なり止まる）：
    //   搬入の護衛の後ろの塊は史実どおり搬入の道の西で荷を守って待つ（noEngage・stayPut。前で戦うのは本物の荷駄の護衛 F.escort）
    blk('mkM1', '毛利の搬入の護衛 1', 1, -190, -110, 3, S / 2, 'mori', '毛利 搬入の護衛', { far: true, tLazy: true, noEngage: true, stayPut: true }),
    blk('mkM2', '毛利の搬入の護衛 2', 1, -190, -70, 3, S / 2, 'mori', '毛利 搬入の護衛', { far: true, tLazy: true, noEngage: true, stayPut: true }),
    blk('mkM3', '毛利の搬入の護衛 3', 1, -190, -30, 3, S / 2, 'mori', '毛利 搬入の護衛', { far: true, tLazy: true, noEngage: true, stayPut: true }),
  ] },
  // 11/19 iMac army-13（kaito「天王寺レベルの軍勢」・道明寺）：docs/fujin/k13_domyoji.md（大和口 徳川 三万四千・豊臣 一万八千）の比。道明寺の兵の多さ（ほめた物）は前のまま足すだけ。
  //   本人の道（z≈0・小松山〜石川〜野）・誉田・誉田陵・民家は空け、徳川は国分の東（x130〜190 の道の南北）、豊臣は石川の西の北寄り（z−48〜−86）に置く。持ち場で待つだけ
  // 12/12 16時 クラウドさ（重さ・spawn_scan 描かず iPhone 見なし）：開戦0秒に布陣の備 24人ずつを一コマで組み（27・11・11ms）→ 携帯は開戦から一コマ二人ずつ（tQueueFrom・数と並びは同じ。?apx の k1212tqf0 で前）
  k13_domyoji: { tQueueFrom: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    // 12/05 05:10 UTC 同：130秒の写真で札が『松倉重政の…』三つ（一・二・三の字が切れる）→塊の名は短い姓と番を頭に（『松倉 一の寄せ手の後備え』。照合の字は残す）
    // 12/05 クラウド k13_domyoji の持ち主：写真の下の組の札が四つとも『大和口の寄…』で見分けられなかった→布陣図（docs/fujin/k13_domyoji.md）の大和口の将の名を頭に（照合の字『寄せ手の後備え』は残す）
    blk('dmT1', '松倉重政の寄せ手の後備え', 0, 130, -42, 3, -S / 2, 'tokugawa', '徳川 国分の東', dmTB('松倉')),
    blk('dmT2', '堀直寄の寄せ手の後備え', 0, 130, 42, 3, -S / 2, 'tokugawa', '徳川 国分の東', dmTB('堀')),
    blk('dmT3', '丹羽氏信の寄せ手の後備え', 0, 150, -42, 3, -S / 2, 'tokugawa', '徳川 国分の東', dmTB('丹羽')),
    blk('dmT4', '本多忠政の寄せ手の後備え', 0, 150, 42, 3, -S / 2, 'tokugawa', '徳川 国分の東', dmTB('本多')),
    blk('dmT5', '松平忠明の寄せ手の後備え', 0, 170, -42, 3, -S / 2, 'tokugawa', '徳川 国分の東', dmTB('忠明')),
    blk('dmT6', '桑山元晴の寄せ手の後備え', 0, 170, 42, 3, -S / 2, 'tokugawa', '徳川 国分の東', dmTB('桑山')),
    blk('dmT7', '伊達政宗の寄せ手の後備え', 0, 190, -42, 3, -S / 2, 'tokugawa', '徳川 国分の東', dmTB('伊達')),
    blk('dmT8', '松平忠輝の寄せ手の後備え', 0, 190, 42, 3, -S / 2, 'tokugawa', '徳川 国分の東', dmTB('忠輝')),
    // 12/07 クラウドわ K781（kaito「布陣図どおりの軍勢が左右・奥に見え、戦っている事」）：豊臣の後詰の六備が全部同じ桐の旗で、布陣図（docs/fujin/k13_domyoji.md）の
    //   薄田・明石（宇喜多の旗）・後藤（下がり藤）・真田（六文銭）・毛利勝永の家が見分けられなかった→旗だけ布陣図の家に。名は前のまま（b_k13_domyoji.js が『豊臣の後詰』の名で
    //   ④⑤の据え置き・退きを掛け、『後藤』『薄田』の名は又兵衛の崩れ・名のある武将の付け先に拾われる）。人数・置き場・動きも前のまま（道明寺の兵の多さはほめた物）。?k781dm=0 で前
    ...(K781DM ? [
      blk('dmO1', '豊臣の後詰 1', 1, -90, -48, 3, S / 2, 'toyotomi', '豊臣 道明寺の北（薄田）', { far: true, tLazy: true }),
      blk('dmO2', '豊臣の後詰 2', 1, -130, -48, 3, S / 2, 'ukita', '豊臣 道明寺の北（明石）', { far: true, tLazy: true }),
      blk('dmO3', '豊臣の後詰 3', 1, -170, -48, 3, S / 2, 'sagarifuji', '豊臣 藤井寺の奥（後藤の後備え）', { far: true, tLazy: true }),
      blk('dmO4', '豊臣の後詰 4', 1, -90, -86, 3, S / 2, 'sanada', '豊臣 藤井寺〜誉田（真田）', { far: true, tLazy: true }),
      blk('dmO5', '豊臣の後詰 5', 1, -130, -86, 3, S / 2, 'toyotomi', '豊臣 藤井寺〜誉田（毛利勝永）', { far: true, tLazy: true }),
      blk('dmO6', '豊臣の後詰 6', 1, -170, -86, 3, S / 2, 'sanada', '豊臣 藤井寺〜誉田（真田の後備え）', { far: true, tLazy: true }),
    ] : [
      blk('dmO1', '豊臣の後詰 1', 1, -90, -48, 3, S / 2, 'toyotomi', '豊臣 道明寺の北', { far: true, tLazy: true }),
      blk('dmO2', '豊臣の後詰 2', 1, -130, -48, 3, S / 2, 'toyotomi', '豊臣 道明寺の北', { far: true, tLazy: true }),
      blk('dmO3', '豊臣の後詰 3', 1, -170, -48, 3, S / 2, 'toyotomi', '豊臣 道明寺の北', { far: true, tLazy: true }),
      blk('dmO4', '豊臣の後詰 4', 1, -90, -86, 3, S / 2, 'toyotomi', '豊臣 道明寺の北', { far: true, tLazy: true }),
      blk('dmO5', '豊臣の後詰 5', 1, -130, -86, 3, S / 2, 'toyotomi', '豊臣 道明寺の北', { far: true, tLazy: true }),
      blk('dmO6', '豊臣の後詰 6', 1, -170, -86, 3, S / 2, 'toyotomi', '豊臣 道明寺の北', { far: true, tLazy: true }),
    ]),
  ] },
  // 11/29 クラウド 鳥取の持ち主（K564）：携帯で開けの本陣に立つと、八十m 内の囲みの備が上限＋12 まで立ち 262 のまま九十秒。携帯だけ空きを −12（八十m 内でも 250 まで・パソコンは 0 のまま）
  // 12/09 クラウドさ K834：WIDE_IDS で広げる時は x≦70（城・岸・柵・雁金山）は絵図のまま、太閤ヶ平の周り（x≧120）は太閤ヶ平と同じだけ動かし、間は tottori/wide.js の倍
  // 12/12 15:05 UTC クラウド 鳥取の持ち主（重さ・_f19 描かず iPhone 見なし）：開戦 1.1〜1.2秒に布陣の備（太閤ヶ平の秀吉の旗本 十人ほか）を一コマで組み 76〜83ms
  //   → 携帯は開戦から一コマ二人ずつ（tQueueFrom: 0・戸次川・諏訪原と同じ道。?apx k1212tqf0 で前）
  tottori: { tQueueFrom: 0, wideMap: (r) => ({ x: r.x >= 120 ? r.x + ttx(152) - 152 : ttx(r.x), z: r.z }), tRoom: -12, tRoomPC: 0, stayPut: true, withEmpty: true, deep: true, lazy: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('toA1', '羽柴の囲み 備 1', 0, 100, -120, 3, -S / 2, 'kiri53', '太閤ヶ平の周り', { far: true, tLazy: true }),
    blk('toA2', '羽柴の囲み 備 2', 0, 100, -175, 3, -S / 2, 'kiri53', '太閤ヶ平の周り', { far: true, tLazy: true }),
    blk('toA3', '羽柴の囲み 備 3', 0, 60, -130, 3, -S / 2, 'kiri53', '太閤ヶ平の周り', { far: true, tLazy: true }),
    blk('toA4', '羽柴の囲み 備 4', 0, 60, -180, 3, -S / 2, 'kiri53', '太閤ヶ平の周り', { far: true, tLazy: true }),
    blk('toA5', '羽柴の囲み 備 5', 0, 150, -100, 3, -S / 2, 'kiri53', '太閤ヶ平の周り', { far: true, tLazy: true }),
    blk('toA6', '羽柴の囲み 備 6', 0, 185, -130, 3, -S / 2, 'kiri53', '太閤ヶ平の周り', { far: true, tLazy: true }),
    blk('toA7', '羽柴の囲み 備 7', 0, 185, -180, 3, -S / 2, 'kiri53', '太閤ヶ平の周り', { far: true, tLazy: true }),
    blk('toA8', '羽柴の囲み 備 8', 0, 150, -190, 3, -S / 2, 'kiri53', '太閤ヶ平の周り', { far: true, tLazy: true }),
    blk('toB1', '羽柴秀長・宮部の囲み 備 1', 0, -60, -196, 3, S / 2, 'kiri53', '雁金山・丸山の囲み', { far: true, tLazy: true }),
    blk('toB2', '羽柴秀長・宮部の囲み 備 2', 0, -100, -190, 3, S / 2, 'kiri53', '雁金山・丸山の囲み', { far: true, tLazy: true }),
    blk('toB3', '羽柴秀長・宮部の囲み 備 3', 0, -100, -240, 3, S / 2, 'kiri53', '雁金山・丸山の囲み', { far: true, tLazy: true }),
    blk('toB4', '羽柴秀長・宮部の囲み 備 4', 0, -40, -240, 3, S / 2, 'kiri53', '雁金山・丸山の囲み', { far: true, tLazy: true }),
    blk('toB5', '羽柴秀長・宮部の囲み 備 5', 0, 0, -230, 3, S / 2, 'kiri53', '雁金山・丸山の囲み', { far: true, tLazy: true }),
    blk('toB6', '羽柴秀長・宮部の囲み 備 6', 0, 40, -240, 3, S / 2, 'kiri53', '雁金山・丸山の囲み', { far: true, tLazy: true }),
    blk('toC1', '羽柴の栗谷の囲み 備 1', 0, -30, -40, 3, S, 'kiri53', '栗谷・千代川の岸'),
    blk('toC2', '羽柴の栗谷の囲み 備 2', 0, 30, -40, 3, S, 'kiri53', '栗谷・千代川の岸'),
    blk('toC3', '羽柴の栗谷の囲み 備 3', 0, -60, 20, 3, S, 'kiri53', '栗谷・千代川の岸'),
    blk('toC4', '羽柴の栗谷の囲み 備 4', 0, 60, 20, 3, S, 'kiri53', '栗谷・千代川の岸'),
    // 11/20 夜：敵（吉川・毛利の城兵と籠った民、約四千）が百人だけだった→布陣図の「麓の木戸・山上の本陣」の周りに城兵の塊（flag 'mori'）
    blk('toD1', '吉川の城兵 木戸の内', 1, -10, -100, 3, S, 'mori', '麓の木戸の内', { far: true, tLazy: true }),
    blk('toD2', '吉川の城兵 木戸の内 東', 1, 30, -100, 3, S, 'mori', '麓の木戸の内', { far: true, tLazy: true }),
    blk('toD3', '吉川の城兵 二の丸', 1, -10, -128, 3, S, 'mori', '久松山の中腹', { far: true, tLazy: true }),
    blk('toD4', '吉川の城兵 二の丸 東', 1, 30, -128, 3, S, 'mori', '久松山の中腹', { far: true, tLazy: true }),
    blk('toD6', '吉川の城兵 西の曲輪', 1, -38, -115, 3, S, 'mori', '久松山の中腹', { far: true, tLazy: true }),
    blk('toD7', '吉川の城兵 東の曲輪', 1, 58, -115, 3, S, 'mori', '久松山の中腹', { far: true, tLazy: true }),
    blk('toD8', '籠った民と城兵 西', 1, -30, -150, 3, S, 'mori', '久松山の山上', { far: true, tLazy: true }),
    // 山上の籠城兵は画面外への置き直しで崖を越えず、持ち場に留まる。
    blk('toD9', '籠った民と城兵 東', 1, 50, -150, 3, S, 'mori', '久松山の山上', { far: true, tLazy: true, fixedPos: true, stayPut: true, noEngage: true }),
    blk('toD5', '吉川経家の本陣の備', 1, 10, -165, 3, S, 'mori', '久松山の山上', { far: true, tLazy: true }),
    { key: 'engoji', name: '円護寺側の付城', side: 0, x: 28, z: -200, w: 24, d: 12, count: 300, facing: Math.PI, flag: 'kiri53', armor: 0x292520, row: '円護寺の付城', leaders: [], ranks: 4, far: true },
    { key: 'karigane', name: '雁金山の宮部の備', side: 0, x: -20, z: -196, w: 20, d: 10, count: 300, facing: Math.PI / 2, flag: 'kiri53', armor: 0x292520, row: '雁金山の付城', leaders: [], ranks: 4, far: true },
    { key: 'taiko', name: '太閤ヶ平の秀吉の旗本', side: 0, x: 128, z: -150, w: 24, d: 12, count: 400, facing: -Math.PI / 2, flag: 'kiri53', armor: 0x292520, row: '太閤ヶ平', leaders: [], ranks: 4, far: true },
  ] },
  // 11/19 iMac army-04（kaito「天王寺レベルの軍勢」・雑賀攻め・docs/fujin/saika.md）：前は 60秒で 284。
  //   織田の山手勢（東岸・西を向く）は後陣（72,0）・堀の先手（26,0）の南北に、川上・川下の控え（50,±70）の外へ、羽柴・荒木・別所・佐久間の手を家ごとの塊（一塊 44 人）で置く。
  //   雑賀方（西岸・東を向く）は柵（x −47）の後ろに鈴木・土橋の手の塊を置く。川の水（x −24〜−18）・主人公の道（z 0）・使者の道・柵の鉄砲の小組・焼け家（x 78）には置かない。持ち場で待つだけ
  // 11/30 stall_kick 係 Mac（K659）：今の main の mem_budget 240 --mobile で本物の兵の山 271（上限250）→携帯だけ表の空きを二十引く（越前・天王寺と同じ。パソコンは tRoomPC 0＝今まで通り）
  // 12/09 クラウドわ K834：WIDE_IDS で広げた時は川と両岸の持ち場の箱（x ±100・z ±90）の外だけ 1.6 倍（saika/wide.js）
  saika: { wideMap: (r) => SB_SAIKA.fw(r.x, r.z), tRoom: -20, tRoomPC: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('saO1', '羽柴の手 川上の寄り', 0, 54, -34, 3, -S / 2, 'oda', '織田 東岸の南北'),
    blk('saO2', '荒木の手 川下の寄り', 0, 54, 34, 3, -S / 2, 'oda', '織田 東岸の南北'),
    blk('saO3', '佐久間の手 後陣の北', 0, 86, -34, 3, -S / 2, 'sakuma', '織田 後陣の脇'),
    blk('saO4', '佐久間の手 後陣の南', 0, 86, 34, 3, -S / 2, 'sakuma', '織田 後陣の脇'),
    blk('saO5', '羽柴の後備え 川上', 0, 62, -112, 3, -S / 2, 'oda', '織田 川上の控え', { far: true, tLazy: true }),
    blk('saO6', '荒木の後備え 川下', 0, 62, 112, 3, -S / 2, 'oda', '織田 川下の控え', { far: true, tLazy: true }),
    blk('saS1', '鈴木孫一の手 柵の北', 1, -68, -34, 3, S / 2, 'yatagarasu', '雑賀 柵の後ろ'),
    blk('saS2', '土橋の手 柵の南', 1, -68, 34, 3, S / 2, 'yatagarasu', '雑賀 柵の後ろ'),
    blk('saS3', '鈴木の後備え 北', 1, -96, -34, 3, S / 2, 'yatagarasu', '雑賀 西岸の後備え'),
    // 12/05 20:40 UTC クラウド 雑賀の持ち主（act bot 2003 の201秒★★「土橋の後備え 南 一」の重なり）：(-96,34) は西岸の段々の丘の東の麓（急さ 0.89＞歩ける 0.70）で、
    //   持ち場の並びが一つも歩けず、止まりの見張りの置き直しが効かずに丘の西で重なっていた。丘の麓の外の平ら (-86,34)（土橋の手の二十m 後ろ）へ
    blk('saS4', '土橋の後備え 南', 1, -86, 34, 3, S / 2, 'yatagarasu', '雑賀 西岸の後備え'),
    blk('saS5', '雑賀の川上の備', 1, -84, -108, 3, S / 2, 'yatagarasu', '雑賀 川上', { far: true, tLazy: true }),
    blk('saS6', '雑賀の川下の備', 1, -84, 108, 3, S / 2, 'yatagarasu', '雑賀 川下', { far: true, tLazy: true }),
  ] },
  // 11/20 クラウド（kaito「天王寺レベルの軍勢」・姉川・docs/fujin/anegawa.md）：織田（南＝+z・北を向く）は各段の脇と後ろ、浅井・朝倉（北岸・南を向く）は各手の脇と後ろに家ごとの塊（一塊 44 人）を置く。持ち場で待つだけ
  // 11/30 K456 クラウド kaito2 毎時（描かずの数え：240秒で浅井方の名のある武将は一人も立たず、浅井の塊は付ける先が無かった）：浅井の塊の頭に、その手の将を一人ずつ立てる
  //   （240秒で将の無い浅井の兵 57人のうち 54人が「磯野の脇備え」＝段で立つ磯野が来る前に立った。政澄・阿閉・新庄・長政を頭に。新庄は殿の段で本物が出たら bhelp dedupeNamed が
  //   代わりの名を外す。名は anegawa.bushou の正規表現（/磯野/・/浅井長政の旗本/）に掛からない名にした＝名簿の将が重ねて入らない）
  anegawa: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('agX1', '坂井の脇備え 西', 0, -60, 60, 3, S, 'oda', '織田 一の段の脇'),
    blk('agX2', '池田の脇備え 東', 0, 60, 70, 3, S, 'oda', '織田 二の段の脇'),
    blk('agX3', '稲葉の後備え', 0, 100, 40, 3, S, 'inaba', '織田 東の備えの脇'),
    blk('agX4', '氏家の手', 0, 90, 100, 3, S, 'inaba', '織田 東の備えの後ろ'),
    blk('agX5', '柴田の後備え 西', 0, -70, 110, 3, S, 'oda', '織田 中の段の脇'),
    blk('agX6', '森の後備え 東', 0, 50, 120, 3, S, 'mori', '織田 中の段の脇'),
    blk('agX7', '佐久間の後備え 西', 0, -50, 150, 3, S, 'oda', '織田 後ろの段', { far: true, tLazy: true }),
    blk('agX8', '信長の馬廻 東', 0, 50, 170, 3, S, 'eiraku', '織田 本陣の脇', { far: true, tLazy: true }),
    blk('agX9', '浅井政澄の備え 西', 1, -20, -50, 3, 0, 'azai', '浅井 先手の脇', agLead('浅井政澄の備え 西', '浅井政澄')),
    blk('agX10', '阿閉の脇備え 東', 1, 70, -70, 3, 0, 'azai', '浅井 二の手の脇', agLead('阿閉の脇備え 東', '阿閉貞征')),
    blk('agX11', '新庄の後備え', 1, -20, -100, 3, 0, 'azai', '浅井 三の手の脇', agLead('新庄の後備え', '新庄直頼')),
    blk('agX12', '長政の旗本の前備え', 1, 80, -120, 3, 0, 'azai', '浅井 本陣の前', { far: true, tLazy: true, ...agLead('長政の旗本の前備え', '浅井長政') }),
    // 12/05 クラウド K456 残り（kaito「武将の居ない所の塊は無くす」）：本陣の脇の agX13『浅井政澄の脇備え』（-50,-150）は 480秒に将の無いまま42人が立った。
    //   頭に立てられる名が史料に無く（遠藤直経は追撃の段で出す将・長政に付けると長政の組が二十秒止まった＝act bot 2回）、塊ごと外す
    blk('agX14', '朝倉の先手の脇 東', 1, -130, -50, 3, 0, 'asakura', '朝倉 先手の脇'),
    blk('agX15', '朝倉の先手の脇 西', 1, -190, -70, 3, 0, 'asakura', '朝倉 先手の脇'),
    blk('agX16', '前波の脇備え', 1, -120, -110, 3, 0, 'asakura', '朝倉 二の手の脇', { far: true, tLazy: true }),
    blk('agX17', '朝倉景健の後備え', 1, -200, -130, 3, 0, 'asakura', '朝倉 本陣の脇', { far: true, tLazy: true }),
  ] },
  // 11/20 クラウド（kaito「天王寺レベルの軍勢」・箕作城・docs/fujin/mitsukuri.md）：織田は麓の陣の脇と後ろ、六角は三の郭・二の丸・東曲輪の脇に塊を置く。持ち場で待つだけ
  // 12/09 クラウドさ K834：WIDE_IDS で広げた時は城と麓の陣の箱（x ±100・z −150〜90）の外だけ 1.6 倍（mitsukuri/wide.js）
  mitsukuri: { wideMap: (r) => MB_MITSU.fw(r.x, r.z), withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('miX1', '木下の脇備え 西', 0, -40, 40, 3, S, 'oda', '織田 大手の脇'),
    blk('miX2', '佐久間の脇備え 東', 0, 50, 40, 3, S, 'oda', '織田 控えの脇'),
    blk('miX3', '織田の本陣の脇 西', 0, -50, 80, 3, S, 'oda', '織田 本陣の脇'),
    blk('miX4', '織田の本陣の脇 東', 0, 56, 84, 3, S, 'eiraku', '織田 本陣の脇'),
    blk('miX5', '浅井新八の脇備え', 0, -80, 50, 3, S, 'oda', '織田 西の谷の脇', { far: true, tLazy: true }),
    blk('miX6', '丹羽の後備え', 0, 90, 60, 3, S, 'oda', '織田 東の口の脇', { far: true, tLazy: true }),
    blk('miX7', '六角の外曲輪の脇 西', 1, -30, -62, 3, 0, 'rokkaku', '六角 三の郭の脇'),
    blk('miX8', '六角の外曲輪の脇 東', 1, 30, -62, 3, 0, 'rokkaku', '六角 三の郭の脇'),
    blk('miX9', '六角の二の丸の脇 西', 1, -34, -88, 3, 0, 'rokkaku', '六角 二の丸の脇'),
    blk('miX10', '六角の二の丸の脇 東', 1, 34, -88, 3, 0, 'rokkaku', '六角 二の丸の脇'),
    blk('miX11', '六角の東曲輪の脇', 1, 48, -120, 3, 0, 'rokkaku', '六角 東の曲輪の脇', { far: true, tLazy: true }),
    blk('miX12', '六角の本陣の脇', 1, -70, -120, 3, 0, 'rokkaku', '六角 本陣の脇', { far: true, tLazy: true }),
    blk('miX13', '木下の後備え', 0, -20, 110, 3, S, 'oda', '織田 大手の後ろ', { far: true, tLazy: true }),
    blk('miX14', '六角の後備え 北', 1, 0, -140, 3, 0, 'rokkaku', '六角 本陣の後ろ', { far: true, tLazy: true }),
  ] },
  // 11/19 iMac army-04（kaito「天王寺レベルの軍勢」・織田家編の天王寺の戦い・docs/fujin/tennoji.md）：前は 60秒で 283。ほめた物（天王寺の毛利と真田＝k15_tennoji_okayama）には触らない（別の戦の表）。
  //   織田（南から北＝−z を向く）は一段目（−8,72）・二段目（16,98）・三段目（8,126）の両脇と後ろに、信長の馬廻・諸将の後備えを家ごとの塊（一塊 44 人）で置く。主人公の道（x −25〜25）は空ける。
  //   本願寺方（砦の北の囲み・南を向く）は砦のきわ（半径 40m）の外、城戸口へ向かう道の両脇に塊で置く。持ち場で待つだけ
  tennoji: { withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('toO1', '佐久間の後備え 西', 0, -56, 70, 3, S, 'oda', '織田 一段目の脇'),
    blk('toO2', '松永の備え 東', 0, 60, 70, 3, S, 'oda', '織田 一段目の脇'),
    blk('toO3', '羽柴の備え 西', 0, -64, 110, 3, S, 'oda', '織田 二段目の脇'),
    blk('toO4', '丹羽の備え 東', 0, 68, 112, 3, S, 'oda', '織田 二段目の脇'),
    blk('toO5', '信長の馬廻の後ろ 西', 0, -40, 152, 3, S, 'eiraku', '織田 三段目の後ろ', { far: true, tLazy: true }),
    blk('toO6', '信長の馬廻の後ろ 東', 0, 44, 154, 3, S, 'eiraku', '織田 三段目の後ろ', { far: true, tLazy: true }),
    blk('toH1', '本願寺の北の囲み 西', 1, -52, -122, 3, 0, 'namu', '本願寺 砦の北'),
    blk('toH2', '本願寺の北の囲み 東', 1, 52, -122, 3, 0, 'namu', '本願寺 砦の北'),
    blk('toH3', '本願寺の二の手 西', 1, -92, -160, 3, 0, 'namu', '本願寺 城戸口の道', { far: true, tLazy: true }),
    blk('toH4', '本願寺の二の手 西寄り', 1, -34, -164, 3, 0, 'namu', '本願寺 城戸口の道', { far: true, tLazy: true }),
    blk('toH5', '本願寺の二の手 東寄り', 1, 34, -164, 3, 0, 'namu', '本願寺 城戸口の道', { far: true, tLazy: true }),
    blk('toH6', '本願寺の二の手 東', 1, 92, -160, 3, 0, 'namu', '本願寺 城戸口の道', { far: true, tLazy: true }),
  ] },
  // 11/19 iMac army-04（kaito「天王寺レベルの軍勢」・越前・大滝寺の山狩り・docs/fujin/echizen_ikko.md）：前は 60秒で 259。
  //   織田（滝川一益・北＝+z を向く）は麓の陣所（−16,−200）の東西と前に、越前へ入った諸将の手（府中・前田・不破など）を家ごとの塊（一塊 44 人）で置く。
  //   一向一揆（寺・南＝−z を向く）は参道（x 0）の両脇の山の斜面（外堂・本堂・奥の院の東西）に衆徒の塊を置く。参道・石段・谷道・森の小道・堂の内には置かない。持ち場で待つだけ
  // 11/21 越前一向の持ち主 クラウド（act bot 0344：304秒 山門の段で、持ち場 (−60,40) の「衆徒 山の西 上 一」が外堂の戸口 (−13,−62) で本人を討った）：
  //   一揆の塊（side 1）は寺の将に付け直さず布陣図の斜面の持ち場のまま（戸次川の noAttach と同じ）
  // 11/28 19:30 UTC クラウド 越前一向の持ち主（K564）：携帯の mem_budget --mobile で 5〜20秒に本物 273〜294＞上限250（麓の陣の周り八十m 内の塊が上限＋12 まで立ち、台本の組と合わさった）→携帯だけ表の空きを二十引く（天王寺と同じ。パソコンは tRoomPC 0＝今まで通り）
  // 12/19 16 UTC クラウド 越前一向の持ち主（K564・14:10 の［未］）：描かずの一秒ごとの数え（MOBILE）で 27〜31秒に 211→370。麓の陣の周り（本人の二十〜三十五m）へ寄せた織田の行（滝川・前田・金森・府中三人衆・不破の手 十余り）が、
  //   開戦の台本の兵がまだ一コマ二人ずつの待ち（数えに入らない）の間に一度に通り、待ちが捌けた 27〜31秒にまとめて立っていた。携帯だけ tPend（待ちの兵も数える）と tHard（立てた後が上限の内の時だけ立てる）。
  //   陣の周りは台本の織田（滝川一益の手・谷筋へ回る手・府中の三人の手 ほか約百三十人）が立つ。取っておいた行は本人が山へ上がれば麓の軍勢として軽い描きで見える（K781 の見えは同じ）。パソコンは今まで通り。?k1219ikh=0 で前
  echizen_ikko: { ...(typeof location !== 'undefined' && /[?&]k1219ikh=0\b/.test(location.search) ? {} : { tHard: true, tPend: true }), tRoom: -20, tRoomPC: 0, noAttach: [1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('ecO1', '滝川の手 麓の西', 0, -64, -212, 3, 0, 'takigawa', '織田 麓'),
    blk('ecO2', '滝川の手 麓の東', 0, 64, -212, 3, 0, 'takigawa', '織田 麓'),
    blk('ecO3', '府中三人衆の手', 0, -108, -178, 3, 0, 'oda', '織田 麓の西の端'),
    blk('ecO4', '前田の手', 0, 108, -178, 3, 0, 'oda', '織田 麓の東の端'),
    blk('ecO5', '不破の手', 0, -72, -148, 3, 0, 'oda', '織田 麓の前', { far: true, tLazy: true }),
    blk('ecO6', '金森の手', 0, 72, -148, 3, 0, 'oda', '織田 麓の前', { far: true, tLazy: true }),
    blk('ecI1', '衆徒 山の西 下', 1, -70, -90, 3, S, 'namu', '一揆 山の斜面'),
    blk('ecI2', '衆徒 山の東 下', 1, 70, -90, 3, S, 'namu', '一揆 山の斜面'),
    blk('ecI3', '衆徒 山の西 中', 1, -80, -30, 3, S, 'namu', '一揆 山の斜面'),
    blk('ecI4', '衆徒 山の東 中', 1, 80, -30, 3, S, 'namu', '一揆 山の斜面'),
    blk('ecI5', '衆徒 山の西 上', 1, -60, 40, 3, S, 'namu', '一揆 山の斜面', { far: true, tLazy: true }),
    blk('ecI6', '衆徒 山の東 上', 1, 60, 40, 3, S, 'namu', '一揆 山の斜面', { far: true, tLazy: true }),
  ] },
  // 11/19 iMac army-04（kaito「天王寺レベルの軍勢」・岩村城・水晶山・docs/fujin/iwamura.md）：前は 60秒で 238。
  //   織田（水晶山・南＝−z を向く）は本陣（0,44）・河尻（−14,16）・毛利（20,16）・柵（z −6）の東西と後ろに、信忠の旗本・森・団・浅野・猿荻の手を家ごとの塊（一塊 44 人）で置く。
  //   武田（岩村城・北＝+z を向く・約三千）は登城道（x 0）の両脇の曲輪・尾根に秋山の配下の塊を置く。柵の口・登城道・曲輪の建物には置かない。持ち場で待つだけ
  //   11/22 持ち主 クラウド（岩村・K582 の関所 T=600 で時切れ・止まり12）：織田の塊は近い武将（河尻・毛利）に付け直され、浅野・猿荻の六塊 264人が柵の外（z −15・口の前）に立ち、
  //   夜討ちの寄せ手を口の三十歩手前で討ち尽くして、本人は口で八十〜二百秒立つだけだった。織田（側 0）は付け直さず表の持ち場（陣の内）のまま（noAttach）
  iwamura: { noAttach: [0], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    // 12/05 クラウド岩村の持ち主（描かずの見取り：x ±60〜66 に南北へ走る段の崖〔高さ 66.6→58.6〕と x ±84 より外の斜面に挟まれ、
    //   幅三十九m の三塊の内の一塊（±64）が崖の上に立ち、四十四人の半分が歩けない所で追い討ちの段に一点に重なった）：段の下の平ら（x ±68〜88・z 44〜56）に幅二十で置く
    blk('iwO1', '森長可の手', 0, -79, 50, 3, S, 'mori', '織田 本陣の西', { w: 20, d: 12 }),
    blk('iwO2', '団忠正の手', 0, 79, 50, 3, S, 'oda', '織田 本陣の東', { w: 20, d: 12 }),
    blk('iwO3', '浅野左近の手', 0, -76, 78, 3, S, 'oda', '織田 本陣の後ろ 西'),
    blk('iwO4', '猿荻甚太郎の手', 0, 76, 78, 3, S, 'oda', '織田 本陣の後ろ 東'),
    blk('iwO5', '信忠の旗本の後ろ 西', 0, -30, 112, 3, S, 'oda', '織田 本陣の奥', { far: true, tLazy: true }),
    blk('iwO6', '信忠の旗本の後ろ 東', 0, 30, 112, 3, S, 'oda', '織田 本陣の奥', { far: true, tLazy: true }),
    blk('iwT1', '秋山の配下 三の丸の西', 1, -70, -125, 4, 0, 'takeda', '武田 登城道の脇'),
    blk('iwT2', '秋山の配下 三の丸の東', 1, 70, -125, 4, 0, 'takeda', '武田 登城道の脇'),
    blk('iwT3', '大島杢之助の手', 1, -82, -168, 3, 0, 'takeda', '武田 曲輪', { far: true, tLazy: true }),
    blk('iwT4', '座光寺為清の手', 1, 82, -168, 3, 0, 'takeda', '武田 曲輪', { far: true, tLazy: true }),
    blk('iwT5', '秋山の配下 二の丸の西', 1, -52, -208, 3, 0, 'takeda', '武田 二の丸', { far: true, tLazy: true }),
    blk('iwT6', '秋山の配下 二の丸の東', 1, 52, -208, 3, 0, 'takeda', '武田 二の丸', { far: true, tLazy: true }),
  ] },
  // 11/19 iMac army-02（kaito「天王寺レベルの軍勢」・docs/fujin/mikatagahara.md：武田 二万七千・徳川織田 一万一千）。前は60秒で 290。
  //   台地（x±200・z−220〜75・南は犀ヶ崖）の上に、武田は本陣の後ろ（z−146・−162）と脇に、徳川は鶴翼の後ろの両脇（x±90〜130）に、家ごとの塊（一塊 44 人）。持ち場で待つだけ（keep）。
  mikatagahara: { foeFirst: true, reachK: 2.5, withEmpty: true, deep: true, lazy: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], keep: true, rows: mkTakedaWide([
    blk('mkT1', '武田の後備え 1', 1, -80, -146, 3, 0, 'takeda', '武田 本陣の後ろ', { far: true }),
    blk('mkT2', '武田の後備え 2', 1, -40, -146, 3, 0, 'takeda', '武田 本陣の後ろ', { far: true }),
    blk('mkT3', '武田の後備え 3', 1, 0, -146, 3, 0, 'takeda', '武田 本陣の後ろ', { far: true }),
    blk('mkT4', '武田の後備え 4', 1, 40, -146, 3, 0, 'takeda', '武田 本陣の後ろ', { far: true }),
    blk('mkT5', '武田の後備え 5', 1, 80, -146, 3, 0, 'akazonae', '武田 本陣の後ろ', { far: true }),
    blk('mkT6', '武田の後備え 6', 1, -40, -162, 3, 0, 'takeda', '武田 本陣の後ろ', { far: true }),
    blk('mkT7', '武田の後備え 7', 1, 0, -162, 3, 0, 'takeda', '武田 本陣の後ろ', { far: true }),
    blk('mkT8', '武田の後備え 8', 1, 40, -162, 3, 0, 'takeda', '武田 本陣の後ろ', { far: true }),
    blk('mkT9', '武田の脇の備え 西', 1, -104, -112, 3, 0, 'takeda', '武田 魚鱗の脇', { far: true }),
    blk('mkT10', '武田の脇の備え 東', 1, 104, -112, 3, 0, 'akazonae', '武田 魚鱗の脇', { far: true }),
    blk('mkO1', '徳川の後備え 1', 0, -130, 30, 3, S, 'tokugawa', '徳川 鶴翼の後ろ'),
    blk('mkO2', '徳川の後備え 2', 0, -90, 30, 3, S, 'tokugawa', '徳川 鶴翼の後ろ'),
    blk('mkO3', '徳川の後備え 3', 0, 90, 30, 3, S, 'tokugawa', '徳川 鶴翼の後ろ'),
    blk('mkO4', '徳川の後備え 4', 0, 130, 30, 3, S, 'tokugawa', '徳川 鶴翼の後ろ'),

    { key: 'tkR2', name: '山県の寄騎（第二陣の外）', side: 1, x: 44, z: -84, w: 26, d: 10, count: 70, facing: 0, flag: 'akazonae', armor: 0x8e1f16, row: '武田 第二陣 右', leaders: [], ranks: 4, nobori: true },
    { key: 'tkL2', name: '小幡の寄騎（第二陣の外）', side: 1, x: -52, z: -84, w: 26, d: 10, count: 70, facing: 0, flag: 'takeda', armor: 0x3a2622, row: '武田 第二陣 左', leaders: [], ranks: 4, nobori: true },
    { key: 'tkR3', name: '勝頼の後備え（第三陣の外）', side: 1, x: 58, z: -100, w: 28, d: 10, count: 75, facing: 0, flag: 'takeda', armor: 0x3a2622, row: '武田 第三陣 右', leaders: [], ranks: 4, nobori: true },
    { key: 'tkL3', name: '馬場の後備え（第三陣の外）', side: 1, x: -64, z: -100, w: 28, d: 10, count: 75, facing: 0, flag: 'takeda', armor: 0x3a2622, row: '武田 第三陣 左', leaders: [], ranks: 4, nobori: true },
    { key: 'tkHQ', name: '信玄の後備え（本陣の後ろ）', side: 1, x: 0, z: -126, w: 40, d: 12, count: 90, facing: 0, flag: 'takeda', armor: 0x3a2622, row: '武田 本陣の後ろ', leaders: [], ranks: 4, nobori: true },
  ]) },
  // 11/19 iMac army-03（kaito「天王寺レベルの軍勢」・docs/fujin/tonezaka.md）：織田の後続（佐久間・丹羽・羽柴・滝川の先手＝遅れて追い付く）を本人の南の野（z 118〜162・峠道の南）に家ごとの塊で、
  //   朝倉の本隊の後備え・荷駄の守りを東北の空き地（z −110〜−146・道から離れた野）に置く。坂（傾き 0.7 超）・道（x 北西へ z≒0.27x 付近）・川には置かない。持ち場で待つだけ（noEngage）
  // 11/30 クラウドせ（K659）：携帯は兵を外して空いた分へ本人の八十m 内の後続の備が上限＋12 まで立ち、開戦 266 になった→携帯の上乗せを −22 に（近い備も 240 まで。パソコンは pcCap のまま）
  tonezaka: { tRoom: -22, pcCap: 2100, pcReach: 480, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('toO1', '佐久間信盛の後続の先手', 0, -10, 118, 3, -S / 2, 'oda', '織田 後続の先手'),
    blk('toO2', '丹羽長秀の後続の先手', 0, 36, 118, 3, -S / 2, 'oda', '織田 後続の先手'),
    blk('toO3', '羽柴秀吉の後続の先手', 0, 82, 118, 3, -S / 2, 'oda', '織田 後続の先手'),
    blk('toO4', '滝川一益の後続の先手', 0, 128, 118, 3, -S / 2, 'oda', '織田 後続の先手'),
    blk('toO5', '前田利家の後続', 0, 174, 118, 3, -S / 2, 'oda', '織田 後続の先手'),
    blk('toO6', '織田の後詰 一', 0, 12, 140, 3, -S / 2, 'oda', '織田 後詰'),
    blk('toO7', '織田の後詰 二', 0, 58, 140, 3, -S / 2, 'oda', '織田 後詰'),
    blk('toO8', '織田の後詰 三', 0, 104, 140, 3, -S / 2, 'oda', '織田 後詰'),
    blk('toO9', '織田の後詰 四', 0, 150, 140, 3, -S / 2, 'oda', '織田 後詰'),
    blk('toA1', '朝倉の後備え 一', 1, 75, -110, 3, -S / 2, 'asakura', '朝倉 後備え'),
    blk('toA2', '朝倉の後備え 二', 1, 121, -110, 3, -S / 2, 'asakura', '朝倉 後備え'),
    blk('toA3', '朝倉の荷駄の守り 一', 1, 30, -128, 3, -S / 2, 'asakura', '朝倉 荷駄の守り'),
    blk('toA4', '朝倉の荷駄の守り 二', 1, 76, -128, 3, -S / 2, 'asakura', '朝倉 荷駄の守り'),
    blk('toA5', '朝倉の荷駄の守り 三', 1, 122, -128, 3, -S / 2, 'asakura', '朝倉 荷駄の守り'),
    blk('toA6', '朝倉の荷駄の守り 四', 1, 168, -128, 3, -S / 2, 'asakura', '朝倉 荷駄の守り'),
  ] },
  // 11/19 iMac army-03（kaito「天王寺レベルの軍勢」・docs/fujin/echizen.md）：峠口（本人 13,−583・観音丸の木戸の前）の南の谷の西の野（x −62〜−94）に織田の仕寄りの後続（明智・羽柴・丹羽の手）を、
  //   東の尾根の野（x 100〜164・z −640〜−588）に西光寺丸と東尾根の一向一揆を、家ごとの塊（一塊 44 人）で置く。本道（x≒0）と観音丸の木戸の前（z −567）・坂（傾き 0.7 超）には置かない。持ち場で待つだけ
  echizen: { pcCap: 2100, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('ecO1', '明智の配下の仕寄り 一', 0, -62, -650, 2, 0, 'oda', '織田 峠口の仕寄り'),
    blk('ecO2', '明智の配下の仕寄り 二', 0, -94, -650, 2, 0, 'oda', '織田 峠口の仕寄り'),
    blk('ecO3', '織田の将の手 一', 0, -62, -622, 2, 0, 'oda', '織田 峠口の仕寄り'),   // 12/18 束04（K205・K456）：布陣図 docs/fujin/echizen.md の「峠口の仕寄り＝織田の将」「西尾根の仕寄り＝明智の配下」の名に。明智光秀・羽柴秀吉は海の側（杉津口）で峠に居ない（b_echizen.js の台詞と同じ）
    blk('ecO4', '織田の将の手 二', 0, -94, -622, 2, 0, 'oda', '織田 峠口の仕寄り'),
    blk('ecO5', '丹羽長秀の後詰 一', 0, -62, -594, 2, 0, 'oda', '織田 後詰'),
    blk('ecO6', '丹羽長秀の後詰 二', 0, -94, -594, 2, 0, 'oda', '織田 後詰'),
    blk('ecO7', '前田利家の手', 0, -62, -566, 2, 0, 'oda', '織田 後詰'),
    blk('ecO8', '佐々成政の手', 0, -94, -566, 2, 0, 'oda', '織田 後詰'),
    blk('ecO9', '不破光治の手', 0, -62, -538, 2, 0, 'oda', '織田 後詰'),
    blk('ecO10', '柴田勝家の手', 0, -94, -538, 2, 0, 'oda', '織田 後詰'),
    blk('ecO11', '織田の後備え 一', 0, -62, -510, 2, 0, 'oda', '織田 後備え'),
    blk('ecO12', '織田の後備え 二', 0, -94, -510, 2, 0, 'oda', '織田 後備え'),
    // 12/11 クラウド（kaito_play_1211 の5・15「始まる前の敵」「目の前に敵が急に湧く」）：一揆の八行（七百人）は東の野（x 100〜164・z −640〜−588）＝織田が登って来る本道の東の折れ
    //   （(-143,-666)→(143,-627)→木戸前）の上で、進軍の始め（92,−611）の真上に『東尾根の伏せ勢 一』が 0〜8m で立ち、手放しの本人が十三秒で討たれた（描かずの記録）。
    //   敵は織田の来た道の上・背には置かない。布陣図（docs/fujin/echizen.md「東の尾根に西光寺丸、西の尾根に鉢伏城」）どおり、木ノ芽峠城の東の尾根の野（x 142〜172・z −70〜20・本道を向く）と
    //   西の鉢伏の尾根（−205,−50）へ移す＝木ノ芽峠城を攻める段で左右の尾根に一揆の軍勢が見える。観音丸の北（峠道の殿の場 −1,−419）は殿の段で本人が百六十八人に囲まれたので置かない。?k1211ec=0 で前
    blk('ecI1', '西光寺丸の一向一揆 一', 1, ...(EC_1211 ? [142, 20] : [100, -640]), 2, EC_1211 ? -S / 2 : S, 'ikko', '東尾根の一揆'),
    blk('ecI2', '西光寺丸の一向一揆 二', 1, ...(EC_1211 ? [172, 20] : [132, -640]), 2, EC_1211 ? -S / 2 : S, 'ikko', '東尾根の一揆'),
    blk('ecI3', '西光寺丸の一向一揆 三', 1, ...(EC_1211 ? [142, -10] : [164, -640]), 2, EC_1211 ? -S / 2 : S, 'ikko', '東尾根の一揆'),
    blk('ecI4', '東尾根の伏せ勢 一', 1, ...(EC_1211 ? [172, -10] : [100, -614]), 2, EC_1211 ? -S / 2 : S, 'ikko', '東尾根の一揆'),
    // 12/12 15時 クラウド 越前の持ち主（act bot --mobile 1532・1533・1539 三本中三本：191〜221秒 木戸内の段で『東尾根の伏せ勢 三 一』十三〜十五人が (21〜22,-82〜-85) に六十六〜七十八組重なる★★・
    //   12:30 の 1222 でも『東尾根の伏せ勢 二』が (-21,-87) で。記録＝持ち場 (23,-75) と兵の間に郭の塀（wallBetween 真）があり、塀の南へ出た兵が持ち場へ押し続けて重なった）：
    //   二つの伏せ勢の持ち場を塀の南の木戸内の郭（z −92）へ下ろす。?k1212ecf=0 で前
    blk('ecI5', '東尾根の伏せ勢 二', 1, ...(EC_1211 ? [-20, EC1212F ? -92 : -75] : [132, -614]), 2, S, 'ikko', '東尾根の一揆'),
    blk('ecI6', '東尾根の伏せ勢 三', 1, ...(EC_1211 ? [20, EC1212F ? -92 : -75] : [164, -614]), 2, S, 'ikko', '東尾根の一揆'),
    blk('ecI7', '本覚寺の衆徒', 1, ...(EC_1211 ? [157, -70] : [118, -588]), 2, EC_1211 ? -S / 2 : S, 'ikko', '東尾根の一揆'),
    blk('ecI8', '鉢伏城の衆徒', 1, ...(EC_1211 ? [-205, -50] : [160, -588]), 2, EC_1211 ? S / 2 : S, 'ikko', '東尾根の一揆'),
  ] },
  // 11/19 iMac army-03（kaito「天王寺レベルの軍勢」・docs/fujin/odani.md）：小谷山は坂ばかりで、歩ける枠は x ±170・z ±170（外へ置くと枠の縁に重なる）。傾きの緩い所だけに置く。
  //   織田は清水谷の奥の平（x −108〜−76・z 14〜46）と谷の南の口（z 158）に羽柴の手の後続を、浅井は本丸の東の下の平（x 0・z 54〜150）に備えを家ごとの塊で置く。
  //   本人（−97,90）の行く谷道（x −120〜−72・z 60〜160）と屋敷・櫓・京極丸の口には置かない。持ち場で待つだけ（noEngage）
  // 12/09 クラウドわ K834：WIDE_IDS で広げても備は清水谷と尾根の下の谷道に付くので今の座標のまま（odani/wide.js）
  odani: { wideMap: () => ({}), withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('odO1', '羽柴秀吉の谷の後続', 0, -108, 14, 2, S, 'oda', '織田 清水谷の後続'),
    blk('odO2', '蜂須賀正勝の後続', 0, -76, 14, 2, S, 'oda', '織田 清水谷の後続'),
    blk('odO3', '浅野長吉の後続', 0, -108, 30, 2, S, 'oda', '織田 清水谷の後続'),
    blk('odO4', '羽柴小一郎の後続', 0, -76, 30, 2, S, 'oda', '織田 清水谷の後続'),
    blk('odO5', '堀秀政の後続', 0, -108, 46, 2, S, 'oda', '織田 清水谷の後続'),
    blk('odO6', '中川清秀の後続', 0, -76, 46, 2, S, 'oda', '織田 清水谷の後続'),
    blk('odO7', '高山右近の後続', 0, -132, 158, 2, S, 'oda', '織田 清水谷の後続'),
    blk('odO8', '木下勝俊の後続', 0, -100, 158, 2, S, 'oda', '織田 清水谷の後続'),
    blk('odA1', '赤尾屋敷の下の守り', 1, 0, 54, 3, 0, 'azai', '浅井 本丸の東下'),
    blk('odA2', '本丸の東下の備え 一', 1, 0, 70, 3, 0, 'azai', '浅井 本丸の東下'),
    blk('odA3', '本丸の東下の備え 二', 1, 0, 86, 3, 0, 'azai', '浅井 本丸の東下'),
    blk('odA4', '大広間の下の備え', 1, 0, 102, 3, 0, 'azai', '浅井 本丸の東下'),
    blk('odA5', '御馬屋の下の備え', 1, 0, 118, 3, 0, 'azai', '浅井 本丸の東下'),
    blk('odA6', '番所の下の備え', 1, 0, 134, 3, 0, 'azai', '浅井 本丸の東下'),
    blk('odA7', '大手の下の備え', 1, 0, 150, 3, 0, 'azai', '浅井 本丸の東下'),
  ] },
  // 11/19 iMac army-03（kaito「天王寺レベルの軍勢」・docs/fujin/nagashima.md）：地は平らで、川（z −132 と z −36 の東西の帯）・堤（x −46・z −6〜−48）・長島城の前（x ±20・z −70〜−30）・本人の岸の柵（z −30〜10）には置かない。
  //   織田は岸の後ろ（z 96・120）に家ごとの塊を五つずつ二列、一揆は城の西と東の野（z −92・−70・川より南）に門徒の塊を置く。持ち場で待つだけ（noEngage）
  // 12/09 クラウドか K834：WIDE_IDS で広げる時は織田の岸の後ろの二列だけ箱（nagashima/wide.js）の外へ。一揆の門徒は島の在所のそばのまま
  nagashima: { wideMap: (r) => (r.side === 1 ? r : NB_NAGA.fw(r.x, r.z)), withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('naO1', '柴田勝家の後備え', 0, -92, 96, 3, S, 'oda', '織田 岸の後ろ'),
    blk('naO2', '前田利家の手', 0, -46, 96, 3, S, 'oda', '織田 岸の後ろ'),
    blk('naO3', '佐久間信盛の手', 0, 0, 96, 3, S, 'oda', '織田 岸の後ろ'),
    blk('naO4', '滝川一益の手', 0, 46, 96, 3, S, 'oda', '織田 岸の後ろ'),
    blk('naO5', '丹羽長秀の手', 0, 92, 96, 3, S, 'oda', '織田 岸の後ろ'),
    blk('naO6', '蜂屋頼隆の手', 0, -92, 120, 3, S, 'oda', '織田 岸の後ろ'),
    blk('naO7', '稲葉一鉄の後備え', 0, -46, 120, 3, S, 'oda', '織田 岸の後ろ'),
    blk('naO8', '織田信忠の二陣', 0, 0, 120, 3, S, 'oda', '織田 岸の後ろ'),
    blk('naO9', '織田の予備 一', 0, 46, 120, 3, S, 'oda', '織田 岸の後ろ'),
    blk('naO10', '織田の予備 二', 0, 92, 120, 3, S, 'oda', '織田 岸の後ろ'),
    blk('naI1', '下間頼旦の門徒 一', 1, -150, -92, 3, 0, 'ikko', '一揆 長島の北'),
    blk('naI2', '下間頼旦の門徒 二', 1, -104, -92, 3, 0, 'ikko', '一揆 長島の北'),
    // 11/21 k365-cloud-23（K582 act bot 二回倒れ：本人が (-60,-79) で願証寺・大鳥居の門徒の塊に囲まれ十秒で倒れた）：x −58 の二塊は本人の道の上だったので西の二列の奥（z −114）へ
    blk('naI3', '願証寺の門徒', 1, -150, -114, 3, 0, 'ikko', '一揆 長島の北'),
    blk('naI4', '屋長島の門徒', 1, 58, -92, 3, 0, 'ikko', '一揆 長島の北'),
    blk('naI5', '中江の門徒 一', 1, -150, -70, 3, 0, 'ikko', '一揆 長島の北'),
    blk('naI6', '中江の門徒 二', 1, -104, -70, 3, 0, 'ikko', '一揆 長島の北'),
    blk('naI7', '大鳥居の門徒', 1, -104, -114, 3, 0, 'ikko', '一揆 長島の北'),
  ] },
  // 11/20 cloud（kaito「天王寺レベルの軍勢」・山中城・docs/fujin/t09_yamanaka.md）：前は 60秒で 244。豊臣（南の坂・北＝−z を向く）は坂の両脇と本陣の後ろに堀・諸将の手を家ごとの塊（一塊 44 人）で。
  //   北条は障子堀・三の丸・二の丸の脇の斜面に城兵の塊。本人の道（x −20〜70）・障子堀（x −40〜60）には置かない。持ち場で待つだけ
  // 11/29 08:50 UTC クラウド 山中城の持ち主（K564）：携帯の描かずの数えで始めの十五〜四十五秒が 262〜266（上限250越え）。b_t09_yamanaka.js の上限で後ろの兵を外しても、
  //   この表がまた埋めて数が戻った（有岡と同じ）。携帯だけ表の空きを十五（記憶の予算のある携帯は二十五）引く。パソコンは今まで通り
  // 12/12 13時半 クラウド 山中城の持ち主（重さ・spawn_scan 描かず iPhone 見なし）：開戦0秒に布陣の備 24人を一コマで組み 630ms → 携帯は開戦から一コマ二人ずつ（tQueueFrom・数と並びは同じ。?apx の k1212tqf0 で前）
  t09_yamanaka: { tQueueFrom: 0, wideMap: (r) => (r.side === 1 ? r : YW09.fw(r.x, r.z)), tRoomMem: -25, tRoom: -15, tRoomPC: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('ym1', '堀秀政の手 西', 0, -150, 206, 3, S, 'toyotomi', '豊臣 坂の西'),
    blk('ym2', '堀秀政の手 西寄り', 0, -104, 206, 3, S, 'toyotomi', '豊臣 坂の西'),
    blk('ym3', '田中吉政の手', 0, -58, 206, 3, S, 'toyotomi', '豊臣 坂の西'),
    blk('ym4', '堀尾の手', 0, 104, 206, 3, S, 'toyotomi', '豊臣 坂の東'),
    blk('ym5', '蜂須賀の手', 0, 150, 206, 3, S, 'toyotomi', '豊臣 坂の東'),
    blk('ym6', '木村の手', 0, 196, 206, 3, S, 'toyotomi', '豊臣 坂の東'),
    blk('ym7', '秀次の後備え 西', 0, -130, 232, 3, S, 'toyotomi', '豊臣 本陣の後ろ'),
    blk('ym8', '秀次の後備え 西寄り', 0, -84, 232, 3, S, 'toyotomi', '豊臣 本陣の後ろ'),
    blk('ym9', '秀次の後備え 東', 0, 120, 232, 3, S, 'toyotomi', '豊臣 本陣の後ろ'),
    blk('ym10', '秀次の後備え 東寄り', 0, 166, 232, 3, S, 'toyotomi', '豊臣 本陣の後ろ'),
    blk('ym11', '北条の城兵 堀の西', 1, -110, 96, 3, 0, 'hojo', '北条 障子堀の脇'),
    blk('ym12', '北条の城兵 堀の東', 1, 120, 96, 3, 0, 'hojo', '北条 障子堀の脇'),
    blk('ym13', '北条の城兵 西の斜面', 1, -120, 60, 3, 0, 'hojo', '北条 三の丸の脇', { far: true, tLazy: true }),
    blk('ym14', '北条の城兵 東の斜面', 1, 130, 60, 3, 0, 'hojo', '北条 三の丸の脇', { far: true, tLazy: true }),
    blk('ym15', '北条の城兵 二の丸の脇', 1, -90, 10, 3, 0, 'hojo', '北条 二の丸の脇', { far: true, tLazy: true }),
  ] },
  // 11/20 cloud（kaito「天王寺レベルの軍勢」・有岡城・docs/fujin/arioka.md）：前は 60秒で 266。織田（東＝+x を向く）は木戸の手前（x −500）と陣の後ろ（x −590・−650）に丹羽・蜂屋・滝川の後備え・信忠の旗本を家ごとの塊で。
  //   荒木は侍町（x −310・−260）の通りの両脇の空き地に城兵の塊。木戸口・町の通り（z −107）には置かない。持ち場で待つだけ
  // 11/28 20:30 クラウド有岡の持ち主（K564・mem=4）：記憶の予算のある携帯だけ表の空きを二十五引く（筋書きの組で予算205 を越え、外した分を表がまた埋めていた）
  //   予算なしの携帯も上限250 で外すので、表の空きを十五引く（近くの備の＋12 が上限を越えて作っては外すのを防ぐ。パソコンは tRoomPC 0＝今まで通り）
  arioka: { tRoomMem: -25, tRoom: -15, tRoomPC: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('ar1', '丹羽の後備え 北', 0, -500, -240, 3, S/2, 'oda', '織田 木戸の手前'),
    blk('ar2', '丹羽の後備え 北寄り', 0, -500, -196, 3, S/2, 'oda', '織田 木戸の手前'),
    blk('ar3', '蜂屋の後備え 南寄り', 0, -500, -20, 3, S/2, 'oda', '織田 木戸の手前'),
    blk('ar4', '蜂屋の後備え 南', 0, -500, 24, 3, S/2, 'oda', '織田 木戸の手前'),
    blk('ar5', '滝川の後詰 北', 0, -590, -215, 3, S/2, 'takigawa', '織田 陣の後ろ'),
    blk('ar6', '滝川の後詰 北寄り', 0, -590, -165, 3, S/2, 'takigawa', '織田 陣の後ろ'),
    blk('ar7', '信忠の旗本 南寄り', 0, -590, -50, 3, S/2, 'oda', '織田 陣の後ろ'),
    blk('ar8', '信忠の旗本 南', 0, -590, 0, 3, S/2, 'oda', '織田 陣の後ろ'),
    blk('ar9', '織田の後詰 北', 0, -650, -150, 3, S/2, 'oda', '織田 後詰', { far: true, tLazy: true }),
    blk('ar10', '織田の後詰 南', 0, -650, -60, 3, S/2, 'oda', '織田 後詰', { far: true, tLazy: true }),
    blk('ar11', '荒木の城兵 侍町の北', 1, -310, -230, 3, -S/2, 'maru', '荒木 侍町'),
    blk('ar12', '荒木の城兵 侍町の北寄り', 1, -310, -190, 3, -S/2, 'maru', '荒木 侍町'),
    blk('ar13', '荒木の城兵 侍町の南寄り', 1, -310, -30, 3, -S/2, 'maru', '荒木 侍町'),
    blk('ar14', '荒木の城兵 侍町の南', 1, -310, 10, 3, -S/2, 'maru', '荒木 侍町'),
    blk('ar15', '荒木の城兵 辻の奥 北', 1, -260, -240, 3, -S/2, 'maru', '荒木 辻の奥', { far: true, tLazy: true }),
    blk('ar16', '荒木の城兵 辻の奥 南', 1, -260, -20, 3, -S/2, 'maru', '荒木 辻の奥', { far: true, tLazy: true }),
  ] },
};
// 12/07 kaito K824「戦場をもっと大きく広く」：関ヶ原の持ち場を b_k06_sekigahara.js と同じ WIDE 倍に（?k824=0 で前）
// 12/08 共通化：WIDE_IDS の戦の布陣表を全部その倍に（field_wide.js）
// 12/09 クラウドす K834：表に wideMap(r, k) を書いた戦は、その形で倍を掛ける（上田 k05 は町屋より東と城の西だけを東西に伸ばす）
// 12/09 クラウドか K834：行に noWide を書いた備は倍を掛けない（城山を絵図のまま残した戦で、城山の斜面の備が倍で曲輪の中や搦手の門の前へ動かないように。一宮城 t05）
function wideFujin() { for (const id of WIDE_IDS) { const k = wideOf(id), T = FUJIN[id]; if (T && k !== 1 && !T.__wide) { T.rows = T.rows.map((r) => (r.noWide ? r : T.wideMap ? { ...r, ...T.wideMap(r, k) } : { ...r, x: r.x * k, z: r.z * k })); T.__wide = true; } } }
wideFujin();
// 11/19 係（天王寺レベルの軍勢・番外 天王寺）：番外の真田は天王寺を丸ごと写した戦（側だけ入れ替え）なので、同じ表を使う（表の side は豊臣方＝0・徳川方＝1 のまま）
// 豊臣方（味方・side 1・南向き＝0）は毛利の三陣の北に七手組・大野の備の塊を足す（徳川方は天王寺の表のまま千以上ある）。茶臼山（−106,4）・毛利の三陣（−52,−38）・城への道は空ける
FUJIN.d07_mikatagahara_lord = { ...FUJIN.mikatagahara, pcCap: 220 };   // 信長で出陣の回は前の表のまま（入れ替えると act bot が 100〜140秒で四度とも倒れた・元は今も探り中）
FUJIN.d07_mikatagahara = { ...FUJIN.mikatagahara, pcCap: 220, lordAlt: 'd07_mikatagahara_lord', rows: FUJIN.mikatagahara.rows.map((r) => (r.side === 1 ? { ...r, side: 0 } : r.side === 0 ? { ...r, side: 1, tN: r.tN || 5 } : r)) };   // 11/27 クラウド17（司令塔）：武田編の三方ヶ原はパソコンで本物526・1コマ約43ms（全軍が斬り合う）。パソコンだけ表の備を立てる上限を220に（筋書きの組を足すと本物約300・1コマ約30.8ms。190 でも30.5ms で下がらない＝残りは筋書きの組）（携帯は変えない・遠景の軽い作りはそのまま）   // 武田編 三方ヶ原（b_d07_mikatagahara.js が側を入れ替える・行は同じ）
// 11/29 クラウドか（K582）：d07 は行の side も入れ替える。前は表の side のまま、塊を『同じ側の武将』へ付け直す所（fujin_place.js attach の u.team !== r.side）で
//   武田の後備え（side 1）が徳川の将（入れ替えで team 1）の横＝鶴翼の前へ、徳川の後備え（side 0）が武田の本陣の奥（z −160〜−270）へ付き、
//   信玄の旗本の脇に徳川の塊が湧いて武田の本陣・後備えと向き合って止まっていた（act bot の『敵を前に20秒動かない』・後備え 6 二）。
//   入れ替えると徳川の塊が鶴翼の前で立って携帯の本物が 75〜135秒 250〜258 に増えたので、徳川の塊は携帯で一塊 5 人まで（tN）
// 12/07 クラウドわ（K781・K794「布陣は本物の隊で見せる」）：武田編の d10 長篠城・d11 設楽原・d14 高遠は元の戦の setup を丸ごと呼び側を入れ替える（sideFlip）のに、
//   この表は def.key で引くので元の戦の本物の備（設楽原なら柵の内の織田・徳川の後備え二十二備）が一つも立たず、柵の内も奥も空だった。行の side を入れ替えて同じ備を立てる
//   （戦の上限 realCap は元の戦の物を写していて、表の分 fujinRealN が始めから足してある）。noAttach の側も入れ替える
const flipT = (T) => ({ ...T, noAttach: T.noAttach && T.noAttach.map((s) => 1 - s), rows: T.rows.map((r) => ({ ...r, side: 1 - (r.side || 0) })) });
FUJIN.d11_shitaragahara = flipT(FUJIN.shitaragahara);
FUJIN.d10_nagashinojo = flipT(FUJIN.nagashinojo);
FUJIN.d14_takato = flipT(FUJIN.takato);
// 12/09 クラウドせ（Opus・K781 もしも編 if14 関ヶ原、立花宗茂の到着「関ヶ原なら大谷・小西・島津などが左右に見える」）：if14 は k06 の戦場（sekiField）と
//   陣立て（def.depth を側入れ替え）を使うのに、この表は def.key で引くので k06 の布陣の表の備（宇喜多・小西・大谷の二の備・平塚・戸田・東軍の後備え四十余塊）が一つも立たず、
//   release_gate 120秒で本物の兵の山 121・敵の山 0 だった。行の side を入れ替えて同じ備を立てる（本人は西軍＝side 0）。小早川の麓の二備はこの戦では寝返るので東軍（side 1）のまま。
//   本人の道（笹尾山の裏→立花の持ち場→大谷の陣の前→宇喜多の先手の前→藤古川の東）へ将ごと付け直さない（noAttach）。?k781if14=0 で前
if (typeof location === 'undefined' || !/[?&]k781if14=0(&|$)/.test(location.search)) {
  FUJIN.if14_sekigahara = { ...FUJIN.k06_sekigahara, attachFam: false, noAttach: [0, 1], rows: FUJIN.k06_sekigahara.rows
    .filter((r) => r.key !== 'skW9')   // 12/09 クラウドし：k06 だけの織田信高の備（側を入れ替えるもしもには要らない）
    .map((r) => ({ ...r, side: r.flag === 'kobayakawa' ? 1 : 1 - (r.side || 0) })) };
}
// 12/14 kaito（「if のこういうのも、ちゃんと複製でやってるよね」）：if13 寝返らぬ秀秋も k06 の戦場・陣立てを写す形にした（b_if13_sekigahara.js）。
//   布陣の表も k06 の表を側を入れ替えずに写し（東軍＝side 0）、小早川の備だけ西軍（side 1）のままにし、南宮山の吉川・毛利・長宗我部（動き出す西軍）を遠くに足す。?k1214if13=0 で外す
if (typeof location === 'undefined' || !/[?&]k1214if13=0(&|$)/.test(location.search)) {
  const far13 = { far: true, tLazy: true };
  FUJIN.if13_sekigahara = { ...FUJIN.k06_sekigahara, attachFam: false, noAttach: [0, 1], rows: FUJIN.k06_sekigahara.rows
    .map((r) => (r.flag === 'kobayakawa' ? { ...r, side: 1 } : r))
    .concat([
      blk('i13M1', '吉川広家の手（南宮山）', 1, 700, 520, 3, -Math.PI * 0.75, 'mori', '西軍 南宮山', far13),
      blk('i13M2', '毛利秀元の本陣（南宮山）', 1, 800, 560, 3, -Math.PI * 0.75, 'mori', '西軍 南宮山', far13),
      blk('i13M3', '長宗我部盛親の手（栗原山）', 1, 880, 520, 2, -Math.PI * 0.75, 'chosokabe', '西軍 南宮山の南', far13),
    ]) };
}
// 12/09 クラウドせ（Opus・K781 もしも編 if11 小牧、和睦なき決戦「左右と奥にも布陣図どおりの軍勢」）：if11 は豊臣編 t03 の地面と陣立て（側を入れ替え）を使うのに、
//   この表は def.key で引くので t03 の布陣の表（楽田の前の羽柴の後備え十・小牧山の東の徳川・信雄の備十二）が一つも立たず、左右は既定で切った翼（sayu）頼みで静かだった。
//   t03 の表を側を入れ替えて写す（本人は徳川＝side 0・羽柴は side 1）。t03 は WIDE_IDS で上の wideFujin() が倍を掛け済み（if11 の持ち場も同じ倍）。
//   本人の段の場（土塁・竹束の田・打って出る野・信雄の持ち場・楽田の陣の東・田の道・五条川の岸）から敵の備は 70m 以上。将を本人の道へ付け直さない（noAttach）。?k781if11=0 で前
if (typeof location === 'undefined' || !/[?&]k781if11=0(&|$)/.test(location.search)) FUJIN.if11_komaki = { ...flipT(FUJIN.t03_komaki), attachFam: false, noAttach: [0, 1] };
// 12/08 クラウドす（Opus・K781/K798 もしも編 if01 長篠 家康の裏切り「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：if01 は織田家編の設楽原の
//   setup を側を入れ替えずに丸ごと呼ぶのに、この表は def.key で引くので設楽原の本物の後備え（柵の内の一の列・二の列の二十二備）が一つも立たず、柵の内も奥も空だった。
//   設楽原の表をそのまま写す（側も同じ＝織田・徳川の味方）。上限 realCap は元の戦の物を写していて、表の分 fujinRealN が始めから足してある。
//   狼煙で徳川の旗の備（榊原・家康旗本・本多の後備えと脇備え）も旗を返し、柵の内の南で隣の水野・塙・池田の備と打ち合う（b_if01_nagashino.js ifTokuRows）。?k781if01=0 で前
if (typeof location === 'undefined' || !/[?&]k781if01=0(&|$)/.test(location.search)) FUJIN.if01_nagashino = { ...FUJIN.shitaragahara };
// 12/11 JPjoy（kaito「もうちょい自軍減らそう、長篠」）：パソコンの設楽原は味方の本物が約千三百五十・武田が約三百二十（四倍強）。布陣図の後備え・脇備えの塊（一塊 44 人）を
//   一塊 26 人に（塊の数・置き場・向き・幟は同じ。史実の約三万八千：一万二千＝三・二倍に寄せる）。武田編 d11・もしも編 if01 は前の表のまま。?k1211nk=0 で前
if (typeof location === 'undefined' || !/[?&]k1211nk=0(&|$)/.test(location.search)) FUJIN.shitaragahara = { ...FUJIN.shitaragahara, rows: FUJIN.shitaragahara.rows.map((r) => ({ ...r, blockMax: 26 })) };
// 12/07 クラウドわ（K781 上杉編 u12 手取川）：u12 は織田編の手取川の戦場と両軍（TEDO_ARMY）を側を入れ替えて丸ごと建てるのに、
//   この表は def.key で引くので織田編の本物の後備え（北岸の織田八備・奥の上杉六備）が一つも立たず、前田・丹羽の手の左右と奥が空だった。
//   d11 と同じく行の side を入れ替えて同じ備を立てる（織田の八備は敵・上杉の奥の六備は味方の後詰）。渡る段で織田の備も浅瀬へ退く（b_u12_tedorigawa.js）。?k781u12=0 で前
//   北岸の織田の八備は、本隊が浅瀬を南へ渡る段（b_u12_tedorigawa.js の u12Cross）で同じ浅瀬（x 2・川の z 2 前後）を通って南岸へ退き、北を向いて構える
//   （残ると「本隊は渡りきった」の後も北岸に織田の塊が立ち尽くす）。南岸の着く先は渡り口の左右へ散らし、逃げ去る線（z 60）の手前に
if (typeof location === 'undefined' || !/[?&]k781u12=0(&|$)/.test(location.search)) {
  const T = flipT(FUJIN.tedorigawa), SB = [[-64, 50], [-36, 56], [36, 56], [64, 50], [-78, 40], [-48, 42], [48, 42], [78, 40]];
  let k = 0;
  FUJIN.u12_tedorigawa = { ...T, cross: { at: 2, mouth: 30, fords: [{ x: 2, w: 8 }] }, rows: T.rows.map((r) => {
    if (r.side !== 1) return r;
    const [x, z] = SB[k++ % SB.length];
    return { ...r, moves: [{ when: (rt) => !!rt.flags?.u12Cross, x, z, facing: r.facing, speed: 2.6 }] };
  }) };
}
// 12/07 クラウドわ（K781 関ヶ原「大谷・小西・島津・宇喜多・小早川が見渡して見える事を先に」・島津編 s08 退き口）：s08 は k06 の戦場（sekiField）を使うのに、
//   この表は def.key で引くので k06 の本物の備が一つも立たず、「東軍が四方から囲んで参りまする」の台詞なのに陣から陣場野まで東軍は段の寄せ手だけだった。
//   西軍の備（宇喜多・小西・大谷・石田）は崩れて消えた後なので入れず、東軍と寝返った小早川の備を島津の敵（side 1）で立てる。
//   退き道（島津の陣 -372,-88 → -214,-50 → -82,6 → 捨て奸 → -10,170 → 20,340）から 45m 内の五つ（旗本の前・浅野・黒田・細川・古田の二の備）は入れない。
//   本人の道で斬り合いにならないよう全部持ち場で待つ（_neHold）・将へ付け直さない（noAttach）。?k781s8=0 で前
if (typeof location === 'undefined' || !/[?&]k781s8=0(&|$)/.test(location.search)) {
  const S8_OUT = ['skE1', 'skE2', 'skE7', 'skE8', 'skE9'];
  FUJIN.s08_sekigahara = { ...FUJIN.k06_sekigahara, noAttach: [0, 1], rows: FUJIN.k06_sekigahara.rows
    .filter((r) => (r.side || 0) === 0 ? !S8_OUT.includes(r.key) : r.flag === 'kobayakawa')
    .map((r) => ({ ...r, side: 1, noEngage: true, _neHold: true, fixedPos: true })) };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d01 川中島「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d01 は軽い型で、表が無く本人の周りの備五つと
//   段の寄せ手しかいなかった（八幡原の鶴翼の両翼も、車懸りの上杉の左右の備も野に無い）。布陣図（prototype/tools/fujin_sat_takeda.py の d01・『甲陽軍鑑』）の
//   武田の鶴翼（諸角・義信・内藤・穴山・原・跡部・今福・信廉）と、上杉の先手の並び（本庄・村上・高梨・色部・中条・斎藤）・奥の宇佐美と直江の小荷駄を本物の備で置く。
//   座標は d01 の置き場（北＝−z が上杉・信繁 30,30・勘助 −26,34・本陣 10,90・別働隊の所 −10,−50・雨宮の渡し 4,−80）にそろえ、本人の道（x ±40）は空ける。
//   両翼の先手どうし（翼の外 x ±60〜105）は寄れば打ち合う（blkF）＝見渡した左右で斬り合いが続く。奥の旗本・小荷駄は持ち場で待つ。名の無い将へ付け直さない（noAttach）。?k781d01=0 で前
if (typeof location === 'undefined' || !/[?&]k781d01=0(&|$)/.test(location.search)) {
  // 12/12 クラウドか（重さ・spawn_scan 描かず iPhone 見なし）：16〜17秒に布陣の備 12人ずつを一コマで組み 62〜107ms → 携帯は開戦から一コマ二人ずつ（tQueueFrom・数と並びは同じ。?apx の k1212tqf0 で前）
  FUJIN.d01_kawanakajima = { tQueueFrom: 0, tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('kwT1', '諸角虎定の備', 0, 64, 44, 2, S, 'takeda', '武田 鶴翼 左'),
    blkF('kwT2', '武田義信の備', 0, 92, 66, 2, S, 'takeda', '武田 鶴翼 左'),
    blkF('kwT3', '内藤昌豊の備', 0, -62, 48, 2, S, 'takeda', '武田 鶴翼 右'),
    blkF('kwT4', '穴山信君の備', 0, -90, 70, 2, S, 'takeda', '武田 鶴翼 右'),
    blk('kwT5', '原昌胤の備', 0, 62, 96, 2, S, 'takeda', '武田 本陣の脇'),
    blk('kwT6', '武田信廉の備', 0, -52, 100, 2, S, 'takeda', '武田 本陣の脇'),
    blk('kwT7', '跡部勝資の旗本', 0, -22, 118, 2, S, 'takeda', '武田 旗本', { far: true, tLazy: true }),
    blk('kwT8', '今福虎孝の旗本', 0, 44, 120, 2, S, 'takeda', '武田 旗本', { far: true, tLazy: true }),
    blkF('kwU1', '本庄実乃の備', 1, 78, 4, 2, 0, 'uesugi', '上杉 先手 東'),
    blkF('kwU2', '高梨政頼の備', 1, 108, -16, 2, 0, 'uesugi', '上杉 先手 東'),
    blkF('kwU3', '村上義清の備', 1, -76, 6, 2, 0, 'uesugi', '上杉 先手 西'),
    blkF('kwU4', '色部勝長の備', 1, -106, -14, 2, 0, 'uesugi', '上杉 先手 西'),
    blk('kwU5', '中条藤資の備', 1, 62, -38, 2, 0, 'uesugi', '上杉 二の手'),
    blk('kwU6', '斎藤朝信の備', 1, -60, -36, 2, 0, 'uesugi', '上杉 二の手'),
    blk('kwU7', '宇佐美定満の備', 1, 96, -64, 2, 0, 'uesugi', '上杉 奥', { far: true, tLazy: true }),
    blk('kwU8', '直江景綱の小荷駄', 1, -84, -78, 2, 0, 'uesugi', '上杉 奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（Opus・K781 長宗我部編 c10 関ヶ原〔南宮山〕「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c10 は軽い型で、表が無く
//   盛親の旗本・吉田・先手の三つと段の寄せ手しかいなかった（前を塞ぐ吉川も、山上の毛利秀元も、押さえの東軍も野に無い）。
//   布陣図（fujin_sat_more.py の DERIVE＝k06 の南宮山の側・docs/kaito_refs_all/20261126/chosokabe15_spec.md 14）どおりに：
//   ・前（北）を塞ぐ吉川広家の二備・南宮山の上の毛利秀元・脇の安国寺恵瓊と長束正家＝動かず持ち場で待つ（史実どおり戦わない。それが見せ場）
//   ・東（＋x）に南宮山の押さえ＝浅野幸長・池田輝政・山内一豊・有馬豊氏（西向き・持ち場で待つ）
//   ・北西の奥に関ヶ原の本戦＝宇喜多と福島がぶつかる（寄れば打ち合う blkF＝霧の向こうで戦が続くのが見える。流れ②「遠くで戦闘開始」）
//   ・長宗我部の残り（桑名一孝・久武親直の手〔推〕）は陣の左右で待ち、西軍崩れ（段7）から伊勢路の奥へ退く
//   本人の道（陣→吉川の口 −26,34→霧 −12,6→麓の口 20,24→退き口 −12,−50→伊勢路 −40,−96 から南西）の 45m 内に敵の備は置かない。?k781c10=0 で前
//   12/14：c10 を毛利家編 m15 と同じ山（nangu_land.js）へ移した。表の置き場も同じ山の上へ（吉川は山腹 20,−40 の前・秀元は山上 80,−90・東軍の押さえは南の麓）。
if (typeof location === 'undefined' || !/[?&]k781c10=0(&|$)/.test(location.search)) {
  const cRet = (rt) => (rt.flags.step || 0) >= 7;
  const cMv = (x, z) => [{ when: cRet, x, z, facing: S, speed: 3.8 }];
  FUJIN.c10_sekigahara = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('c10W1', '吉川広家の備', 0, 58, -45, 3, 0, 'kikkawa', '西軍 南宮山の前'),
    blk('c10W2', '吉川の二の備', 0, 30, -66, 2, 0, 'kikkawa', '西軍 南宮山の前'),
    blk('c10W3', '毛利秀元の備', 0, 80, -96, 3, 0, 'mori', '西軍 南宮山の上', { far: true, tLazy: true }),
    blk('c10W4', '毛利の後備え', 0, 100, -122, 2, 0, 'mori', '西軍 南宮山の上', { far: true, tLazy: true }),
    blk('c10W5', '安国寺恵瓊の備', 0, 110, -86, 2, S / 2, 'mori', '西軍 南宮山の麓'),
    blk('c10W6', '長束正家の備', 0, 143, -106, 2, S / 2, 'natsuka', '西軍 栗原の脇'),
    blk('c10C1', '桑名一孝の手', 0, 216, -7, 2, 0, 'chosokabe', '長宗我部 陣の右', { moves: cMv(275, -91) }),
    blk('c10C2', '久武親直の手', 0, 180, -79, 2, 0, 'chosokabe', '長宗我部 陣の左', { moves: cMv(276, -144) }),
    blk('c10E1', '浅野幸長の備', 1, 117, 87, 3, -S / 2, 'asano', '東軍 南宮山の押さえ'),
    blk('c10E2', '池田輝政の備', 1, 171, 94, 3, -S / 2, 'ikeda', '東軍 南宮山の押さえ', { far: true, tLazy: true }),
    blk('c10E3', '山内一豊の備', 1, 79, 117, 2, -S / 2, 'kashiwa', '東軍 南宮山の押さえ', { far: true, tLazy: true }),
    blk('c10E4', '有馬豊氏の備', 1, 133, 139, 2, -S / 2, 'katabami', '東軍 南宮山の押さえ', { far: true, tLazy: true }),
    blkF('c10H1', '宇喜多秀家の備', 0, -150, 158, 3, S / 2, 'ukita', '関ヶ原の本戦 西軍', { far: true, tLazy: true }),
    blkF('c10H2', '福島正則の備', 1, -112, 158, 3, -S / 2, 'fukushima', '関ヶ原の本戦 東軍', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d03 三増峠「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d03 は軽い型で表が無く、
//   峠道の上の本人の周りの組と段の寄せ手しかいなかった（翼の def.sayu は K794 で既定は切ってある）。布陣図（prototype/tools/fujin_sat_takeda.py の d03・『甲陽軍鑑』）の
//   武田の先陣（馬場・勝頼・真田昌輝）と北条の迎え手（氏邦・綱成・原胤栄）を峠道の左右の尾根の裾で打ち合わせ、小荷駄（内藤・小幡）・旗立の松の信玄・
//   志田峠から回る山県と原昌胤・峠の上の氏照の本隊・間に合わない氏政は持ち場で待つ。座標は d03 の置き場（南＝＋z が武田・荷駄 4,96・坂 −10,36・峠 0,−24・
//   林の鉄砲 34,66・下り口 4,−72）にそろえ、本人の道（x ±25）と林の鉄砲の段の所は空ける。北条編 h05 は同じ戦場なので側だけ入れ替えて使う。?k781d03=0 で前
if (typeof location === 'undefined' || !/[?&]k781d03=0(&|$)/.test(location.search)) {
  FUJIN.d03_mimasetoge = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('mmT1', '馬場信春の先陣', 0, -62, 52, 2, S, 'takeda', '武田 先陣 西'),
    blkF('mmT2', '武田勝頼の備', 0, -92, 30, 2, S, 'takeda', '武田 先陣 西'),
    blkF('mmT3', '真田昌輝の備', 0, 84, 46, 2, S, 'takeda', '武田 先陣 東'),
    blk('mmT4', '内藤昌豊の小荷駄', 0, -44, 124, 2, S, 'takeda', '武田 小荷駄', { noEngage: true }),
    blk('mmT5', '小幡信貞の備', 0, 46, 128, 2, S, 'takeda', '武田 小荷駄', { noEngage: true }),
    blk('mmT6', '武田信玄の旗本', 0, -30, 166, 2, S, 'takeda', '武田 旗立の松', { far: true, tLazy: true, noEngage: true }),
    blkF('mmT7', '山県昌景の別働隊', 0, -108, -58, 2, S / 2, 'takeda', '武田 志田峠', { far: true, tLazy: true }),
    blkF('mmT8', '原昌胤の備', 0, -96, -30, 2, S / 2, 'takeda', '武田 志田峠', { far: true, tLazy: true }),
    blkF('mmH1', '北条氏邦の備', 1, -58, 18, 2, 0, 'hojo', '北条 迎え手 西'),
    blkF('mmH2', '北条綱成の備', 1, -88, 0, 2, 0, 'hojo', '北条 迎え手 西'),
    blkF('mmH3', '原胤栄の備', 1, 90, 16, 2, 0, 'hojo', '北条 迎え手 東'),
    blk('mmH4', '北条氏照の本隊', 1, 42, -52, 2, 0, 'hojo', '北条 峠の上', { far: true, tLazy: true, noEngage: true }),
    blk('mmH5', '北条氏照の二の備', 1, -40, -58, 2, 0, 'hojo', '北条 峠の上', { far: true, tLazy: true, noEngage: true }),
    blk('mmH6', '北条氏政の先手', 1, 64, -116, 2, 0, 'hojo', '北条 氏政 間に合わず', { far: true, tLazy: true, noEngage: true }),
  ] };
  FUJIN.h05_mimase = { ...FUJIN.d03_mimasetoge, rows: FUJIN.d03_mimasetoge.rows.map((r) => ({ ...r, side: 1 - (r.side || 0) })) };   // K661：北条編 h05 は d03 の戦場をそのまま使い側だけ入れ替える
}
// 12/08 クラウドか（Opus・K781 北条編 h06 神流川「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：表が無く、本人の周りの氏邦の手・金窪の足軽・狼煙番と
//   段の滝川の手しかいなかった。北条およそ5万・滝川およそ1万8千（prototype/tools/fujin_sat_hojo.py の h06・docs/fujin/h06_kanna.md・『北条五代記』『関八州古戦録』）どおりに：
//   金窪の野の西では松田憲秀の手が上野の国衆（小幡信貞）と、東では大道寺政繁の手が内藤昌月の手と、川の南の野で戦の初めから打ち合う（寄れば打ち合う blkF。誰が西・東かは推）。
//   滝川の後備え（滝川益重・倉賀野の兵）は川の北の西と東の奥、北条氏照・氏規の後備えは本人の南の奥で待つ（far/tLazy）。
//   本人の道（x≈0・z190→−60）・狼煙台への道と丘 (70,116)・河原（z≈0 の幅46m）・林 (−80,60)(90,−40)・北の丘 (−90,−80)・本隊の来る道 (−60,150)→(0,70) の上には置かない。?k781h06=0 で前
if (typeof location === 'undefined' || !/[?&]k781h06=0(&|$)/.test(location.search)) {
  FUJIN.h06_kanna = { withEmpty: true, keep: true, idleFar: true, rows: [
    blkF('knH1', '松田憲秀の手', 0, -134, 74, 2, S, 'hojo', '北条 金窪の西の野'),
    blkF('knT1', '上野の国衆 小幡の手', 1, -134, 46, 2, 0, 'takigawa', '滝川 金窪の西の野'),
    blkF('knH2', '大道寺政繁の手', 0, 146, 62, 2, S, 'hojo', '北条 金窪の東の野'),
    blkF('knT2', '内藤昌月の手', 1, 146, 36, 2, 0, 'takigawa', '滝川 金窪の東の野'),
    blk('knT3', '滝川益重の後備え', 1, -168, -46, 2, 0, 'takigawa', '滝川 川の北の西の奥', { far: true, tLazy: true }),
    blk('knT4', '倉賀野の兵', 1, 136, -92, 2, 0, 'takigawa', '滝川 川の北の東の奥', { far: true, tLazy: true }),
    blk('knH3', '北条氏照の後備え', 0, -118, 176, 2, S, 'hojo', '北条 南の奥', { far: true, tLazy: true }),
    blk('knH4', '北条氏規の後備え', 0, 118, 180, 2, S, 'hojo', '北条 南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781 北条編 h07 若御子の対陣「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：表が無く、本人の周りの氏忠・氏勝の手と鉄砲衆、
//   段ごとの徳川の物見・乱破しかいなかった（北条三万・徳川八千の対陣が見えない）。布陣図（prototype/tools/fujin_sat_hojo.py の h07・docs/fujin/h07_wakamiko.md・
//   docs/kaito_refs_all/20261126/hojo15_spec.md の 10「対陣・物見・小競り合い」・『家忠日記』『北条五代記』）どおりに：
//   本陣の西の野では北条氏照の手が大久保忠世の手と、東の野では北条氏邦の手が酒井忠次の手と、睨み合いの小競り合いを戦の初めから続ける（寄れば打ち合う blkF。誰が西・東かは推）。
//   北条氏直の旗本と松田憲秀の後備えは本陣の後ろ（南）の西と東の奥、徳川家康の本隊（新府の側）と本多忠勝の手は北の奥で待つ（far/tLazy）。
//   本人の道（x≈0・z190→−40）・物見の丘と柵の前（x−40〜40・z60〜160）・西と東の杉林 (−60,90)(60,70)・黒駒の村 (22,34)・幟の並び・西と東の丘 (−100,40)(100,20) の上には置かない。?k781h07=0 で前
if (typeof location === 'undefined' || !/[?&]k781h07=0(&|$)/.test(location.search)) {
  FUJIN.h07_wakamiko = { withEmpty: true, keep: true, idleFar: true, rows: [
    blkF('wkH1', '北条氏照の手', 0, -138, 118, 2, S, 'hojo', '北条 本陣の西の野'),
    blkF('wkT1', '大久保忠世の手', 1, -138, 90, 2, 0, 'tokugawa', '徳川 本陣の西の野'),
    blkF('wkH2', '北条氏邦の手', 0, 136, 112, 2, S, 'hojo', '北条 本陣の東の野'),
    blkF('wkT2', '酒井忠次の手', 1, 136, 84, 2, 0, 'tokugawa', '徳川 本陣の東の野'),
    blk('wkH3', '北条氏直の旗本', 0, -104, 186, 2, S, 'hojo', '北条 南の西の奥', { far: true, tLazy: true }),
    blk('wkH4', '松田憲秀の後備え', 0, 108, 188, 2, S, 'hojo', '北条 南の東の奥', { far: true, tLazy: true }),
    blk('wkT3', '徳川家康の本隊', 1, -92, -44, 2, 0, 'tokugawa', '徳川 北の西の奥（新府の側）', { far: true, tLazy: true }),
    blk('wkT4', '本多忠勝の手', 1, 96, -66, 2, 0, 'tokugawa', '徳川 北の東の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781 北条編 h09 鉢形城「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：表が無く、城の中の氏邦の旗本・大手の足軽と鉄砲・狼煙番と
//   段の前田・上杉・真田の寄せ手しかいなかった（三万五千の北国勢が城を囲むのが見えない）。布陣図（prototype/tools/fujin_sat_hojo.py の h09＝寄せ手 前田利家・上杉景勝・
//   本多忠勝・鳥居元忠・浅野長吉・真田昌幸・平岩親吉、城方 本丸・三の曲輪・外曲輪の城兵・docs/fujin/h09_hachigata.md・『北条五代記』・寄居町の解説）どおりに：
//   城の西の野では搦手から打って出た城兵が真田昌幸の手と、東の丘の向こうでは外曲輪の城兵が浅野長吉の手と、戦の初めから押し合う（寄れば打ち合う blkF。誰が西・東かは推）。
//   前田利家の本陣と本多・鳥居・平岩の徳川の手は南の攻め手の陣の奥、秩父衆の後詰と荒川の北岸の北条の兵は川の向こう（北）の奥で待つ（far/tLazy）。
//   寄せ手は南（+z）から北へ（facing S）、城方は北から南へ向く。座標は h09 の置き場（城 x−26〜26・z−28〜42・本人 0,30・大手 0,50・狼煙台 −80,−10・仕寄り 30,110・
//   荒川 z≈−40 の幅20・杉林 (−90,60)・東の林 (100,20)・後詰の来る道 (−140,120)→(10,80)・段の敵の出所 x−116〜54）にそろえ、本人の道・城・林・丘の上と段の敵の出所の 45m 内には置かない（本物を立てる 190m の内）。?k781h09=0 で前
if (typeof location === 'undefined' || !/[?&]k781h09=0(&|$)/.test(location.search)) {
  FUJIN.h09_hachigata = { withEmpty: true, keep: true, idleFar: true, rows: [
    blkF('hgH1', '搦手から打って出た城兵', 0, -160, 20, 2, 0, 'hojo', '城方 城の西の野'),
    blkF('hgT1', '真田昌幸の手', 1, -160, 44, 2, S, 'sanada', '寄せ手 城の西の野'),
    blkF('hgH2', '外曲輪の城兵', 0, 150, 30, 2, 0, 'hojo', '城方 東の丘の向こうの野'),
    blkF('hgT2', '浅野長吉の手', 1, 150, 54, 2, S, 'asano', '寄せ手 東の丘の向こうの野'),
    blk('hgT3', '前田利家の本陣', 1, -110, 186, 2, S, 'maeda', '寄せ手 南の攻め手の陣の西の奥', { far: true, tLazy: true }),
    blk('hgT4', '本多・鳥居・平岩の徳川の手', 1, 120, 180, 2, S, 'tokugawa', '寄せ手 南の攻め手の陣の東の奥', { far: true, tLazy: true }),
    blk('hgH3', '秩父衆の後詰', 0, -150, -96, 2, 0, 'hojo', '城方 荒川の北岸の西の奥', { far: true, tLazy: true }),
    blk('hgH4', '荒川の北岸の北条の兵', 0, 120, -96, 2, 0, 'hojo', '城方 荒川の北岸の東の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781 北条編 h11 第一次国府台「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：表が無く、本人の周りの氏康の手・先手・弓衆と
//   段の小弓方しかいなかった（二万と一万がぶつかる台地の左右が空）。布陣図（prototype/tools/fujin_sat_hojo.py の h11＝北条 氏綱・氏康・長綱・綱成・大道寺盛昌・
//   遠山綱景・多目元忠、小弓方 足利義明・基頼・里見義堯・逸見八郎・真里谷の兵・docs/fujin/h11_kokufudai1.md・hojo15_spec.md 1・『快元僧都記』）どおりに：
//   相模台の西の野では大道寺盛昌の手が真里谷の兵と、東の野では遠山綱景の手が逸見八郎の手と、戦の初めから押し合う（寄れば打ち合う blkF。誰が西・東かは推）。
//   北条氏綱の旗本と長綱・多目の後備えは江戸川の南（渡しの手前）の奥、里見義堯の陣（戦わずに退く）と小弓御所の残りの兵は国府台の向こう（北）の奥で待つ（far/tLazy）。
//   北条は南（+z）から北へ（facing S）、小弓方は北から南へ向く。座標は h11 の置き場（本人 0,150・渡し −6,96・川 z≈114〜120・相模台 10,40・旗本 −8,−14・国府台 24,−70・
//   台 (10,30)(30,−70)(−80,−20)・林 (−70,40)(80,−30)・段の敵の出所 x−90〜48）にそろえ、本人の道・台・林と段の敵の出所の 45m 内には置かない（本物を立てる 190m の内）。?k781h11=0 で前
if (typeof location === 'undefined' || !/[?&]k781h11=0(&|$)/.test(location.search)) {
  FUJIN.h11_kokufudai1 = { withEmpty: true, keep: true, idleFar: true, rows: [
    blkF('kfH1', '大道寺盛昌の手', 0, -156, 72, 2, S, 'hojo', '北条 相模台の西の野'),
    blkF('kfK1', '真里谷の兵', 1, -156, 48, 2, 0, 'maru', '小弓方 相模台の西の野'),
    blkF('kfH2', '遠山綱景の手', 0, 150, 52, 2, S, 'hojo', '北条 相模台の東の野'),
    blkF('kfK2', '逸見八郎の手', 1, 150, 28, 2, 0, 'maru', '小弓方 相模台の東の野'),
    blk('kfH3', '北条氏綱の旗本', 0, -112, 178, 2, S, 'hojo', '北条 江戸川の南の西の奥', { far: true, tLazy: true }),
    blk('kfH4', '北条長綱・多目元忠の後備え', 0, 118, 174, 2, S, 'hojo', '北条 江戸川の南の東の奥', { far: true, tLazy: true }),
    blk('kfK3', '里見義堯の陣', 1, 128, -116, 2, 0, 'maru', '里見 国府台の向こうの東の奥（戦わずに退く）', { far: true, tLazy: true }),
    blk('kfK4', '小弓御所の残りの兵', 1, -146, -104, 2, 0, 'maru', '小弓方 国府台の向こうの西の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781 北条編 h12 武蔵松山城攻め「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：表が無く、本人の周りの氏康の旗本・先手・
//   金掘衆・鉄砲衆と段の上杉方・太田の後詰しかいなかった（五万で城を囲む左右が空）。布陣図（prototype/tools/fujin_sat_hojo.py の h12＝北条 氏康・氏政・綱成・松田憲秀・
//   武田信玄の加勢、上杉方 上杉憲勝・太田資正・城兵・docs/fujin/h12_matsuyama.md・hojo15_spec.md 4・『関八州古戦録』）どおりに：
//   城の西の野では武田信玄の手が西の曲輪から打って出た城兵と、東の野では北条綱成の手が東の曲輪の城兵と、戦の初めから押し合う（寄れば打ち合う blkF。誰が西・東かは推）。
//   北条氏政の手と松田憲秀の手は南の攻め手の陣の奥、武田の後備えは市野川の北で城の裏を囲み、太田資正の本隊（後詰・間に合わず）は東の奥で待つ（far/tLazy）。
//   寄せ手は南（+z）から北へ（facing S）、城方は北から南へ向く。座標は h12 の置き場（本人 0,150・外の曲輪の口 6,80・金掘の穴 −30,40・本曲輪の門 0,−20・川 z≈−90・
//   丘 (0,−10)(−60,20)(70,−40)・林 (−90,60)(90,40)・段の敵の出所 x−74〜56）にそろえ、本人の道・城・丘・林と段の敵の出所の 45m 内には置かない（本物を立てる 190m の内）。?k781h12=0 で前
if (typeof location === 'undefined' || !/[?&]k781h12=0(&|$)/.test(location.search)) {
  FUJIN.h12_matsuyama = { withEmpty: true, keep: true, idleFar: true, rows: [
    blkF('myH1', '武田信玄の手', 0, -160, 28, 2, S, 'takeda', '寄せ手 城の西の野'),
    blkF('myU1', '西の曲輪から打って出た城兵', 1, -160, 4, 2, 0, 'uesugi', '城方 城の西の野'),
    blkF('myH2', '北条綱成の手', 0, 158, 44, 2, S, 'hojo', '寄せ手 城の東の野'),
    blkF('myU2', '東の曲輪の城兵', 1, 158, 20, 2, 0, 'uesugi', '城方 城の東の野'),
    blk('myH3', '北条氏政の手', 0, -112, 186, 2, S, 'hojo', '寄せ手 南の攻め手の陣の西の奥', { far: true, tLazy: true }),
    blk('myH4', '松田憲秀の手', 0, 118, 182, 2, S, 'hojo', '寄せ手 南の攻め手の陣の東の奥', { far: true, tLazy: true }),
    blk('myH5', '武田の後備え', 0, -120, -124, 2, 0, 'takeda', '寄せ手 市野川の北で城の裏を囲む', { far: true, tLazy: true }),
    blk('myU3', '太田資正の本隊（後詰）', 1, 196, 112, 2, -S / 2, 'uesugi', '上杉方 岩付から来る東の奥（間に合わず）', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d02 箕輪城「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d02 は軽い型で表が無く、
//   本人の周りの先手三組と段の寄せ手しかいなかった（城を囲む二万が見えない。翼の def.sayu は K794 で既定は切ってある）。布陣図（prototype/tools/fujin_sat_takeda.py の d02・
//   docs/kaito_refs_all/20261126/takeda15_spec.md 2）どおりに：大手の東で勝頼（初陣）・馬場が三の丸の東と東の曲輪の城兵と打ち合い、城の裏（北）では真田幸隆の搦手と
//   甘利が北の曲輪の城兵と打ち合う（寄れば打ち合う blkF）。浅利・小幡は搦手の奥、原昌胤・小山田は榛名白川の西岸で落ちる道を塞ぎ、信玄の旗本と山県は南東の奥で待つ。
//   座標は d02 の置き場（南＝＋z が寄せ手・若田原 −40,90・搦手 −26,62・大手 6,46・二の丸 4,6・本丸 0,−34・川 x −96〜−118）にそろえ、本人の道の 45m 内に城兵の備は置かない。?k781d02=0 で前
if (typeof location === 'undefined' || !/[?&]k781d02=0(&|$)/.test(location.search)) {
  FUJIN.d02_minowa = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('mwT1', '武田勝頼の備', 0, 64, 66, 2, S, 'takeda', '武田 大手の東'),
    blkF('mwT2', '馬場信春の備', 0, 104, 44, 2, S, 'takeda', '武田 大手の東'),
    blkF('mwT3', '真田幸隆の搦手', 0, -46, -124, 2, 0, 'takeda', '武田 城の裏の搦手'),
    blkF('mwT4', '甘利昌忠の備', 0, 30, -126, 2, 0, 'takeda', '武田 城の裏の搦手'),
    blk('mwT5', '浅利信種の備', 0, -100, -134, 2, 0, 'takeda', '武田 搦手の奥', { far: true, tLazy: true }),
    blk('mwT6', '小幡信貞の備', 0, 88, -132, 2, 0, 'takeda', '武田 搦手の奥', { far: true, tLazy: true }),
    blk('mwT7', '原昌胤の備', 0, -142, 20, 2, S / 2, 'takeda', '武田 白川の西岸', { far: true, tLazy: true }),
    blk('mwT8', '小山田信茂の備', 0, -148, -30, 2, S / 2, 'takeda', '武田 白川の西岸', { far: true, tLazy: true }),
    blk('mwT9', '山県昌景の備', 0, 124, 94, 2, S, 'takeda', '武田 南東の奥'),
    blk('mwT10', '武田信玄の旗本', 0, 96, 170, 2, S, 'takeda', '武田 本陣', { far: true, tLazy: true }),
    blkF('mwN1', '長野の三の丸の東の守り', 1, 62, 26, 2, 0, 'maru', '長野 三の丸の東'),
    blkF('mwN2', '長野の東の曲輪の兵', 1, 96, 4, 2, 0, 'maru', '長野 東の曲輪'),
    blkF('mwN3', '長野の搦手の守り', 1, -40, -86, 2, S, 'maru', '長野 城の裏'),
    blkF('mwN4', '長野の北の曲輪の兵', 1, 34, -88, 2, S, 'maru', '長野 城の裏'),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d04 蒲原城「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d04 は軽い型で表が無く、
//   本人の周りの勝頼・信豊・鉄砲の三組と段の寄せ手しかいなかった（二万で囲んだ城の左右が空。翼の def.sayu は K794 で既定は切ってある）。布陣図（prototype/tools/fujin_sat_takeda.py の d04・
//   docs/kaito_refs_all/20261126/takeda15_spec.md 4）どおりに：先手の山県が城の西の裾で、馬場が東の裾で、城から打って出た北条の兵（長順の手・西の手）と打ち合い、
//   城の裏（北東・善福寺曲輪の外）では清水新七郎の搦手の守りが打って出て、持ち場の内藤と打ち合う（寄れば打ち合う blkF）。小山田は北東の奥、信玄の旗本は富士川の手前の奥で待つ。
//   座標は d04 の置き場（南＝＋z が寄せ手と町・番所 40,84・町 −8,86・野 6,50・大手 0,10・本曲輪 −2,−32・善福寺曲輪 24〜44,−62〜−40・富士川 x 166〜178）にそろえ、
//   本人の道の 45m 内に城兵の備は置かない。?k781d04=0 で前
if (typeof location === 'undefined' || !/[?&]k781d04=0(&|$)/.test(location.search)) {
  FUJIN.d04_kanbara = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('kbT1', '山県昌景の備', 0, -86, 52, 2, S, 'takeda', '武田 城の西の裾'),
    blkF('kbT2', '馬場信春の備', 0, 108, 36, 2, S, 'takeda', '武田 城の東の裾'),
    blk('kbT3', '内藤昌豊の備', 0, 70, -110, 2, 0, 'takeda', '武田 城の裏'),   // 持ち場で受ける（blkF で起こすと搦手の守りを崩した後に善福寺曲輪の柵 39,−37 へ詰めて重なり止まった・act bot 386秒）
    blk('kbT4', '小山田信茂の備', 0, 116, -124, 2, 0, 'takeda', '武田 北東の奥', { far: true, tLazy: true }),
    blk('kbT5', '武田信玄の旗本', 0, 140, -60, 2, -S / 2, 'takeda', '武田 本陣', { far: true, tLazy: true }),
    blkF('kbH1', '北条の城兵 西の手', 1, -84, 26, 2, 0, 'hojo', '北条 打って出 西'),
    blkF('kbH2', '北条長順の手', 1, 104, 10, 2, 0, 'hojo', '北条 打って出 東'),
    blkF('kbH3', '清水新七郎の搦手の守り', 1, 62, -86, 2, S, 'hojo', '北条 城の裏'),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d05 花沢城「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d05 は軽い型で表が無く、
//   本人の周りの山県・勝頼・鉄砲の三組と段の寄せ手しかいなかった（一万二千で囲んだ山の城の左右が空。翼の def.sayu は K794 で既定は切ってある）。
//   布陣図（prototype/tools/fujin_sat_takeda.py の d05・『甲陽軍鑑』）どおりに：馬場が城の西の尾根を、内藤が谷川の向こうの東の尾根を攻め上り、
//   尾根に出た今川の城兵と打ち合う（寄れば打ち合う blkF）。穴山・小山田は麓を囲んで持ち場で待ち、信玄の旗本は高草山の側（南東の奥）で待つ。
//   座標は d05 の置き場（南＝＋z が寄せ手・出陣 0,140・麓の口 4,84・七曲り −6,34・虎口 2,−6・本曲輪 0,−40・東の谷の水の手 46,40・谷川 x 40〜52）にそろえ、
//   本人の道と谷の水の手の 55m 内に備は置かない。?k781d05=0 で前
if (typeof location === 'undefined' || !/[?&]k781d05=0(&|$)/.test(location.search)) {
  FUJIN.d05_hanazawa = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('hzT1', '馬場信春の備', 0, -98, 34, 2, S, 'takeda', '武田 西の尾根'),
    blkF('hzT2', '内藤昌豊の備', 0, 108, 56, 2, S, 'takeda', '武田 谷川の東の尾根'),
    blk('hzT3', '穴山信君の備', 0, -76, 112, 2, S, 'takeda', '武田 麓の囲み', { far: true, tLazy: true }),
    blk('hzT4', '小山田信茂の備', 0, 84, 124, 2, S, 'takeda', '武田 麓の囲み', { far: true, tLazy: true }),
    blk('hzT5', '武田信玄の旗本', 0, 132, 170, 2, S, 'takeda', '武田 本陣（高草山の側）', { far: true, tLazy: true }),
    blkF('hzI1', '今川の西の尾根の兵', 1, -94, 4, 2, 0, 'imagawa', '今川 西の尾根'),
    blkF('hzI2', '今川の東の尾根の兵', 1, 104, 22, 2, 0, 'imagawa', '今川 東の尾根'),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d06 二俣城「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d06 は軽い型で表が無く、
//   本人の周りの勝頼・信豊・鉄砲の三組と段の寄せ手しかいなかった（二万七千で囲んだ城の左右が空。翼の def.sayu は K794 で既定は切ってある）。
//   布陣図（prototype/tools/fujin_sat_takeda.py の d06・『三河物語』『甲陽軍鑑』）どおりに：城の南の寄せ手の列（勝頼・信豊・穴山）の西で穴山が
//   打って出た松平康安の手と、二俣川の側（東）で山県が青木貞治の手と打ち合う（寄れば打ち合う blkF）。馬場・内藤・小山田は天竜川の向こうの岸で
//   城の北を囲んで待ち、信玄の旗本は合代島の本陣（南東の奥）で待つ。座標は d06 の置き場（南＝＋z が寄せ手・出陣 0,140・一言坂 70,110・
//   大手 8,60・城 0,−40・天竜川 z −115・上流の岸 −60,−96・井楼 10,−96・河原 40,−80・開城の口 4,20）にそろえ、本人の道の 55m 内に備は置かない。?k781d06=0 で前
if (typeof location === 'undefined' || !/[?&]k781d06=0(&|$)/.test(location.search)) {
  FUJIN.d06_futamata = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('fmT1', '穴山信君の備', 0, -110, 50, 2, S, 'takeda', '武田 南の寄せ手 西'),
    blkF('fmT2', '山県昌景の備', 0, 112, 40, 2, S, 'takeda', '武田 二俣川の側'),
    blk('fmT3', '馬場信春の備', 0, -130, -162, 2, S, 'takeda', '武田 天竜川の向こう岸 西', { far: true, tLazy: true }),
    blk('fmT4', '内藤昌豊の備', 0, 10, -168, 2, S, 'takeda', '武田 天竜川の向こう岸', { far: true, tLazy: true }),
    blk('fmT5', '小山田信茂の備', 0, 140, -160, 2, S, 'takeda', '武田 天竜川の向こう岸 東', { far: true, tLazy: true }),
    blk('fmT6', '武田信玄の旗本', 0, 150, 192, 2, S, 'takeda', '武田 本陣（合代島）', { far: true, tLazy: true }),
    blkF('fmK1', '松平康安の手', 1, -110, 10, 2, 0, 'tokugawa', '徳川 打って出 西'),
    blkF('fmK2', '青木貞治の手', 1, 108, 4, 2, 0, 'tokugawa', '徳川 打って出 東（二俣川の側）'),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d08 野田城「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d08 は軽い型で表が無く、
//   本人の周りの信玄の旗本・山県・金掘りの守り・鉄砲・槍衆と段の寄せ手しかいなかった（二万五千で囲んだ城の左右・奥が空。翼の def.sayu は K794 で既定は切ってある）。
//   布陣図（prototype/tools/fujin_sat_takeda.py の d08・『三河物語』『松平記』）どおりに：城の東の曲輪の下で馬場が打って出た松平忠正の手と、
//   城の北の搦手で内藤が城兵と打ち合い（寄れば打ち合う blkF）、囲みの南西で勝頼が家康の後詰の先手を押さえる（後詰は城へ寄れなかった）。
//   小山田・穴山は城の東と北西を囲んで待ち、家康の本隊は豊川の向こうの奥で寄れずに待つ。座標は d08 の置き場（南＝−z が武田・出陣 0,−120・
//   囲みの陣 4,−70・坑口 −20,4・西の野 −46,−30・外郭 18,30・堀の外 22,12・大手 10,52・城 10,70・豊川 x −104〜−120）にそろえ、本人の道の 55m 内に備は置かない。?k781d08=0 で前
if (typeof location === 'undefined' || !/[?&]k781d08=0(&|$)/.test(location.search)) {
  FUJIN.d08_noda = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('ndT1', '馬場信春の備', 0, 96, 24, 2, 0, 'takeda', '武田 城の東の囲み'),
    blkF('ndT2', '内藤昌豊の備', 0, 72, 156, 2, S, 'takeda', '武田 城の北の囲み（搦手）'),
    blkF('ndT3', '武田勝頼の備', 0, -62, -118, 2, S, 'takeda', '武田 囲みの南西（後詰の押さえ）'),
    blk('ndT4', '小山田信茂の備', 0, 150, -40, 2, 0, 'takeda', '武田 城の東の奥', { far: true, tLazy: true }),
    blk('ndT5', '穴山信君の備', 0, -70, 150, 2, 0, 'takeda', '武田 城の北西の囲み', { far: true, tLazy: true }),
    blkF('ndK1', '松平忠正の手', 1, 96, 66, 2, S, 'tokugawa', '野田 東の曲輪から打って出'),
    blkF('ndK2', '野田の搦手の城兵', 1, 60, 116, 2, 0, 'tokugawa', '野田 北の搦手'),
    blkF('ndK3', '徳川の後詰の先手', 1, -84, -162, 2, 0, 'tokugawa', '徳川 後詰（城へ寄れず）'),
    blk('ndK4', '徳川家康の本隊', 1, -170, -210, 2, 0, 'tokugawa', '徳川 後詰の本隊（豊川の向こう）', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d09 高天神城（一）「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d09 は軽い型で表が無く、
//   本人の周りの勝頼の旗本・穴山・寄せ手の組・鉄砲の四組と段の寄せ手しかいなかった（二万で囲んだ山の城の左右・奥が空。翼の def.sayu は K794 で既定は切ってある）。
//   布陣図（prototype/tools/fujin_sat_takeda.py の d09・『三河物語』『甲陽軍鑑』）どおりに：城の東の峰（本丸）の裾で山県が、西の峰（西の丸）の裾で馬場が
//   尾根に出た城兵と打ち合い、城の南の搦手で内藤が搦手の城兵と打ち合う（寄れば打ち合う blkF）。信豊・小山田・真田信綱は北の二線（寄せ手の陣の左右の奥）で待ち、
//   家康の後詰は南西の奥で寄れずに待つ（間に合わず）。座標は d09 の置き場（北＝＋z が寄せ手・出陣 0,150・大手 6,96・井楼 −26,58・坑道 −22,38・
//   西の丸 −14,18・本丸 18,−18・城は x −36〜42 z −48〜92）にそろえ、本人の道の 55m 内に備は置かない。?k781d09=0 で前
if (typeof location === 'undefined' || !/[?&]k781d09=0(&|$)/.test(location.search)) {
  FUJIN.d09_takatenjin1 = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('ttT1', '山県昌景の備', 0, 112, 10, 2, S * 1.5, 'takeda', '武田 東の峰の裾'),
    blkF('ttT2', '馬場信春の備', 0, -116, 52, 2, S * 0.5, 'takeda', '武田 西の峰の裾'),
    blkF('ttT3', '内藤昌豊の備', 0, 24, -134, 2, 0, 'takeda', '武田 南の搦手'),
    blk('ttT4', '武田信豊の備', 0, -120, 190, 2, S, 'takeda', '武田 北の二線 西', { far: true, tLazy: true }),
    blk('ttT5', '小山田信茂の備', 0, 120, 186, 2, S, 'takeda', '武田 北の二線 東', { far: true, tLazy: true }),
    blk('ttT6', '真田信綱の備', 0, 70, 230, 2, S, 'takeda', '武田 北の二線 奥', { far: true, tLazy: true }),
    blkF('ttK1', '本丸の東の城兵', 1, 84, -4, 2, S * 0.5, 'tokugawa', '高天神 東の峰'),
    blkF('ttK2', '西の丸の西の城兵', 1, -88, 30, 2, S * 1.5, 'tokugawa', '高天神 西の峰'),
    blkF('ttK3', '搦手の城兵', 1, 22, -98, 2, S, 'tokugawa', '高天神 南の搦手'),
    blk('ttK4', '徳川家康の後詰', 1, -190, -220, 2, S * 0.25, 'tokugawa', '徳川 後詰（間に合わず）', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d12 高天神城（二）「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d12 は軽い型で表が無く、
//   本人の周りの岡部元信の手・城兵・槍衆と段の囲みの組しかいなかった（翼の def.sayu は K794 で既定は切ってある）。城を取り巻く柵と六つの砦はあるのに、囲む九千の徳川が見えなかった。
//   布陣図（prototype/tools/fujin_sat_takeda.py の d12・『三河物語』『家忠日記』）どおりに：三月二十二日の夜、城兵は幾手にも分かれて打って出て、
//   西の三井山砦の下で江馬直盛の手が酒井重忠の備と、東の火ヶ峰砦の下で栗田寛久の手が大須賀康高の備と、城の南の能ヶ坂砦の下で城兵の別手が本多康重の備と斬り合う（寄れば打ち合う blkF。
//   どの手がどの砦へ出たかは推）。鳥居元忠・榊原康政は囲みの北の外、松平家忠は中村砦の西、石川康道は小笠山砦、家康の本陣は南西の奥で待つ（far/tLazy）。
//   座標は d12 の置き場（城 x −86〜28 z −70〜6・出陣 0,−40・木戸 4,10・柵の口 −24,64・大坂砦 30,104・抜け 0,150・柵の輪 中心 −25,−25 半径 89）にそろえ、本人の道の 55m 内に備は置かない。?k781d12=0 で前
if (typeof location === 'undefined' || !/[?&]k781d12=0(&|$)/.test(location.search)) {
  FUJIN.d12_takatenjin2 = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('t2T1', '江馬直盛の手', 0, -96, 8, 1, S * 1.5, 'takeda', '武田 城兵 西へ打って出'),
    blkF('t2T2', '栗田寛久の手', 0, 86, 18, 1, S * 0.25, 'takeda', '武田 城兵 東へ打って出'),
    blkF('t2T3', '城兵の別手', 0, 48, -96, 1, S * 0.75, 'takeda', '武田 城兵 南へ打って出'),
    blkF('t2K1', '酒井重忠の備', 1, -120, 30, 2, S * 0.5, 'tokugawa', '徳川 三井山砦の下'),
    blkF('t2K2', '大須賀康高の備', 1, 110, 44, 2, S * 1.25, 'tokugawa', '徳川 火ヶ峰砦の下'),
    blkF('t2K3', '本多康重の備', 1, 78, -120, 2, S * 1.75, 'tokugawa', '徳川 能ヶ坂砦の下'),
    blk('t2K4', '鳥居元忠の備', 1, -120, 150, 2, S * 0.75, 'tokugawa', '徳川 囲みの北の外 西', { far: true, tLazy: true }),
    blk('t2K5', '榊原康政の備', 1, 120, 152, 2, S * 1.25, 'tokugawa', '徳川 囲みの北の外 東', { far: true, tLazy: true }),
    blk('t2K6', '松平家忠の備', 1, -172, -64, 2, S * 0.5, 'tokugawa', '徳川 中村砦の西', { far: true, tLazy: true }),
    blk('t2K7', '石川康道の備', 1, -30, -196, 2, 0, 'tokugawa', '徳川 小笠山砦', { far: true, tLazy: true }),
    blk('t2K8', '徳川家康の本陣', 1, -140, -196, 2, S * 0.25, 'tokugawa', '徳川 本陣（南西の奥）', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d13 鳥居峠「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d13 は軽い型で表が無く、
//   本人の周りの今福の手・鉄砲衆・槍衆・後の備と段の木曽勢しかいなかった（翼の def.sayu は K794 で既定は切ってある）。峠の左右の尾根にも、奥にも、誰も見えなかった。
//   布陣図（prototype/tools/fujin_sat_takeda.py の d13・『信長公記』巻十五）どおりに：二月十六日、雪の峠では、西の杉の尾根で今福の別手が木曽の兵と、
//   東の尾根で武田の兵の別手が苗木の遠山久兵衛の手（木曽の援け）と斬り合う（寄れば打ち合う blkF。どの手が西・東へ回ったかは推）。
//   武田信豊の本陣は南の麓の奥、木曾義昌の本陣は峠の北の奥、織田長益の加勢は北東の奥で待つ（far/tLazy）。
//   座標は d13 の置き場（出陣 0,160・上り口 4,96・杉の間 −18,62・頂 −6,20・脇の尾根 46,40・退き口 0,140・宿の口 16,156・逃げ道 −60,170）にそろえ、本人の道の 55m 内に備は置かない。?k781d13=0 で前
if (typeof location === 'undefined' || !/[?&]k781d13=0(&|$)/.test(location.search)) {
  FUJIN.d13_toriitoge = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('trT1', '今福の別手', 0, -96, 74, 1, S * 1.25, 'takeda', '武田 西の杉の尾根'),
    blkF('trK1', '木曽の兵', 1, -112, 50, 1, S * 0.25, 'kiso', '木曽 西の杉の尾根'),
    blkF('trT2', '武田の兵の別手', 0, 112, 96, 1, S * 0.75, 'takeda', '武田 東の尾根'),
    blkF('trK2', '遠山久兵衛の手', 1, 124, 72, 1, S * 1.75, 'kiso', '苗木の遠山 東の尾根'),
    blk('trT3', '武田信豊の本陣', 0, -116, 150, 2, S, 'takeda', '武田 南の麓の奥', { far: true, tLazy: true }),
    blk('trK3', '木曾義昌の本陣', 1, -10, -110, 2, 0, 'kiso', '木曽 峠の北の奥', { far: true, tLazy: true }),
    blk('trK4', '織田長益の加勢', 1, 90, -96, 2, S * 1.75, 'oda', '織田 北東の奥の加勢', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 武田編 d15 天目山「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：d15 は軽い型で表が無く、
//   本人の周りの土屋・小宮山の手と勝頼の旗本、段の追手しかいなかった（翼の def.sayu は K794 で既定は切ってある）。谷の奥に滝川の四千が一人も見えなかった。
//   布陣図（織田編 田野 FUJIN.tano・docs/fujin/tano.md・fujin_sat_more.py の DERIVE）と『信長公記』巻十五・『甲乱記』どおりに：滝川一益の後備えは西の谷（初鹿野の方）の
//   道の脇に家ごとの塊で東を向いて詰める（田野の表の十六塊を側を入れ替えて、奥の物は far/tLazy。織田編では本人の後ろの味方だったので段で起こされても害が無かったが、
//   入れ替えると十六塊が段ごとに起きて本人へ押し寄せ act bot が 230秒で倒れた→待たせると書いた行 _neHold にして持ち場で待たせる）。谷の奥では、遅れて追い付かれた安倍宗貞・小原継忠の手（武田・数えるほど）が
//   滝川益重の先手と斬り合う（寄れば打ち合う blkF。討死の場所は鳥居畑とも伝わり、谷の奥に置いたのは推）。武田は史実どおり少数のまま（要件書「数えるほどの人数」）。
//   座標は d15 の置き場（出口 74,−3・狭い道 40,0・四郎作 2,−1・道の口 24,1・鳥居畑 94,−1・田野 120,3・谷は z±24 まで）。本人の道の 55m 内に備は置かない。?k781d15=0 で前
if (typeof location === 'undefined' || !/[?&]k781d15=0(&|$)/.test(location.search)) {
  const T = flipT(FUJIN.tano);
  FUJIN.d15_tenmokuzan = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], tRoomMem: -12, rows: [
    blkF('tmT1', '安倍宗貞の手', 0, -62, 12, 1, -S / 2, 'takeda', '武田 谷の奥の遅れた手', { count: 24, tN: 4 }),
    blkF('tmT2', '小原継忠の手', 0, -62, -12, 1, -S / 2, 'takeda', '武田 谷の奥の遅れた手', { count: 24, tN: 4 }),
    blkF('tmO1', '滝川益重の先手', 1, -76, 0, 1, S / 2, 'oda', '織田 谷の奥の先手'),
    ...T.rows.map((r) => ({ ...r, noEngage: true, _neHold: true, ...(r.x < -120 ? { far: true, tLazy: true } : {}) })),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m03 厳島）：表が無く、元就の旗本・隆元・元春・弓衆と段の寄せ手だけで、塔の岡の左右・奥に陶の二万も毛利の別手も見えなかった。
//   布陣図（fujin_sat_mori.py m03・docs/fujin/m03_itsukushima.md）と『陰徳太平記』どおり、宮尾城（塔の岡の西の浜・段の宮尾の旗と同じ側）では
//   己斐直之の城兵と囲む三浦房清の手が戦の初めから打ち合い（陶は渡ってから毎日城を攻めていた）、塔の岡を突く段から熊谷信直の手が南の野で
//   大和興武の手にかかる（熊谷の別手は推）。陶の後陣（有ノ浦）と舟手（大元浦）は西の奥、宍戸隆家・福原貞俊の後備えは博奕尾の東の奥で待つ。
//   座標は m03 の置き場（包ヶ浦 150,−66・博奕尾 86,−4・国人 44,−14・塔の岡 −40,−34・浜 −80,−58・大江浦 −96,96・駒ヶ林 −124,34・北が海）。本人の道の 55m 内に備は置かない。?k781m03=0 で前
if (typeof location === 'undefined' || !/[?&]k781m03=0(&|$)/.test(location.search)) {
  const m03Dawn = (rt) => (rt.flags.step || 0) >= 4;
  FUJIN.m03_itsukushima = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('imM1', '己斐直之の城兵', 0, -150, -54, 2, 0, 'mori', '毛利 宮尾城の城兵'),
    blkF('imS1', '三浦房清の手', 1, -150, -28, 2, S, 'sue', '陶 宮尾城の囲み'),
    blkF('imM2', '熊谷信直の手', 0, 40, 84, 2, S * 1.5, 'mori', '毛利 南の野の別手', { moves: [{ when: m03Dawn, x: -8, z: 76, facing: 0, speed: 4.2 }] }),
    blkF('imS2', '大和興武の手', 1, -10, 98, 2, S, 'sue', '陶 塔の岡の南の野'),
    blk('imS3', '陶の後陣', 1, -185, 0, 2, S * 0.5, 'sue', '陶 有ノ浦の後陣', { far: true, tLazy: true }),
    blk('imS4', '陶の舟手', 1, -185, -56, 2, S * 0.5, 'sue', '陶 大元浦の舟手', { far: true, tLazy: true }),
    blk('imM3', '宍戸隆家の後備え', 0, 150, 40, 2, S * 1.5, 'mori', '毛利 博奕尾の東の後備え', { far: true, tLazy: true }),
    blk('imM4', '福原貞俊の備', 0, 185, -30, 2, S * 1.5, 'mori', '毛利 包ヶ浦の後備え', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m01 吉田郡山城）：表が無く、元就の旗本・宍戸・弓衆と段の寄せ手だけで、城の左右の尾根にも麓の奥にも尼子の三万・大内の後詰が見えなかった。
//   布陣図（fujin_sat_mori.py m01・docs/fujin/m01_koriyama.md）と『毛利元就卿伝』・『陰徳太平記』どおり、城の東の尾根では福原貞俊の手が高尾久友の手と、
//   西の尾根では桂元澄の手が黒正久澄の手と戦の初めから打ち合う（尼子は城下と出丸を毎日攻めた。尾根の割り振りは推）。尼子詮久の本陣（青山・光井山）は
//   青山の土取場の西の奥、尼子誠久（新宮党）は宮崎長尾の南西の奥。城の裏の曲輪に毛利隆元・志道広良の備。夜が明ける段（青山の後）から、陶隆房の大内の後詰が
//   南東の天神尾から下りて湯原宗綱の手にかかり（湯原は討死）、杉隆相・内藤興盛の備は南の奥に並ぶ。座標は m01 の置き場（曲輪 0,−40・大手 0,−4・青山 −96,22・
//   宮崎長尾 −40,72・多治比川 z≈120・浅瀬 70,100・南が＋）。本人の道の 55m 内に備は置かない。?k781m01=0 で前
if (typeof location === 'undefined' || !/[?&]k781m01=0(&|$)/.test(location.search)) {
  const m01Dawn = (rt) => (rt.flags.step || 0) >= 5;
  FUJIN.m01_koriyama = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('kmM1', '福原貞俊の手', 0, 112, -42, 2, 0, 'mori', '毛利 城の東の尾根'),
    blkF('kmA1', '高尾久友の手', 1, 112, -16, 2, S, 'kyogoku', '尼子 東の尾根の寄せ手'),
    blkF('kmM2', '桂元澄の手', 0, -160, -48, 2, 0, 'mori', '毛利 城の西の尾根'),
    blkF('kmA2', '黒正久澄の手', 1, -160, -22, 2, S, 'kyogoku', '尼子 西の尾根の寄せ手'),
    blkF('kmA5', '湯原宗綱の手', 1, 150, 66, 2, S, 'kyogoku', '尼子 天神尾の下の備'),
    blkF('kmO1', '陶隆房の手', 0, 176, 176, 2, S, 'sue', '大内 天神尾の後詰', { moves: [{ when: m01Dawn, x: 150, z: 94, facing: S, speed: 4.2 }] }),
    blk('kmA3', '尼子詮久の本陣', 1, -186, 70, 2, S * 0.75, 'kyogoku', '尼子 青山・光井山の本陣', { far: true, tLazy: true }),
    blk('kmA4', '尼子誠久の手', 1, -130, 152, 2, S, 'kyogoku', '尼子 新宮党', { far: true, tLazy: true }),
    blk('kmO2', '杉隆相の手', 0, 110, 186, 2, S, 'sue', '大内 南の奥の後詰', { far: true, tLazy: true }),
    blk('kmO3', '内藤興盛の手', 0, 188, 136, 2, S, 'sue', '大内 南東の奥の後詰', { far: true, tLazy: true }),
    blk('kmM3', '毛利隆元の備', 0, 50, -120, 2, 0, 'mori', '毛利 城の裏の曲輪', { far: true, tLazy: true }),
    blk('kmM4', '志道広良の備', 0, -60, -116, 2, 0, 'mori', '毛利 城の裏の曲輪', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m05 月山富田城）：表が無く、元就の旗本・吉川・弓衆と段の寄せ手だけで、月山の三つの口のうち本人の御子守口・塩谷口しか
//   戦が無く、山の左右・奥に毛利の三万も尼子の一万も見えなかった。布陣図（fujin_sat_mori.py m05・docs/fujin/m05_gassan.md）と『雲陽軍実記』・『陰徳太平記』どおり、
//   菅谷口（山の東）では小早川隆景の手が尼子倫久の手と、山の西の尾根では宍戸隆家の手が立原久綱の手と戦の初めから打ち合う（毛利は三つの口を同時に攻めた。
//   西の尾根の割り振りは推）。本丸の段（段13）から小早川は菅谷口を上る。宇山久兼の備は山の北の奥（後に義久に討たれる）、毛利輝元（初陣）と毛利元秋の備は
//   洗合の本陣の南東・南の奥で囲みを締める。座標は m05 の置き場（月山 0,−60・洗合 90,80・御子守口 30,20・塩谷口 −50,−6・兵糧の道 −80,56・河原 30,70・南が＋）。
//   本人の道の 55m 内に備は置かない。?k781m05=0 で前
if (typeof location === 'undefined' || !/[?&]k781m05=0(&|$)/.test(location.search)) {
  const m05Up = (rt) => (rt.flags.step || 0) >= 13;
  FUJIN.m05_gassan = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('gsM1', '小早川隆景の手', 0, 132, -40, 2, S * 1.5, 'mori', '毛利 菅谷口', { moves: [{ when: m05Up, x: 92, z: -62, facing: S * 1.5, speed: 4.2 }] }),
    blkF('gsA1', '尼子倫久の手', 1, 106, -44, 2, S * 0.5, 'kyogoku', '尼子 菅谷口の守り'),
    blkF('gsM2', '宍戸隆家の手', 0, -156, -42, 2, S * 0.5, 'mori', '毛利 西の尾根'),
    blkF('gsA2', '立原久綱の手', 1, -130, -46, 2, S * 1.5, 'kyogoku', '尼子 西の尾根の守り'),
    blk('gsA3', '宇山久兼の備', 1, 40, -170, 2, 0, 'kyogoku', '尼子 山の北の奥', { far: true, tLazy: true }),
    blk('gsA4', '尼子の後備え', 1, -60, -176, 2, 0, 'kyogoku', '尼子 山の北の奥', { far: true, tLazy: true }),
    blk('gsM3', '毛利輝元の備', 0, 180, 150, 2, S, 'mori', '毛利 洗合の南東の奥（初陣）', { far: true, tLazy: true }),
    blk('gsM4', '毛利元秋の備', 0, -30, 170, 2, S, 'mori', '毛利 兵糧の道の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m02 折敷畑）：表が無く、元就の旗本・隆元・弓衆と段の寄せ手だけで、峰と坂の一本道の外（左右の林・坂の下の奥）に
//   毛利の三千も宮川の三千も見えなかった。布陣図（fujin_sat_mori.py m02「四方から囲んで討つ」・docs/fujin/m02_oshikibata.md）と『陰徳太平記』どおり、
//   元就は手を分けて宮川の陣を囲んだ：坂の西の林では宍戸隆家の手が宮川の西の手と、東の林では福原貞俊の手が宮川の東の手と戦の初めから打ち合う
//   （どの将がどの口かは推）。吉川元春・小早川隆景の手は宮川の後ろ（南）の左右の奥へ回り（挟み討ちの段の前触れ）、宮川の後備えは坂の下の南の奥。
//   座標は m02 の置き場（峰 70,−70・坂 30,−20・側面の備 −46,4・坂の下 −10,56・後詰 30,84・南が＋）。本人の道の 55m 内に備は置かない。?k781m02=0 で前
if (typeof location === 'undefined' || !/[?&]k781m02=0(&|$)/.test(location.search)) {
  FUJIN.m02_oshikibata = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('okM1', '宍戸隆家の手', 0, -126, 28, 2, S * 0.5, 'mori', '毛利 坂の西の林'),
    blkF('okA1', '宮川の西の手', 1, -102, 34, 2, S * 1.5, 'kyogoku', '宮川 坂の西の林'),
    blkF('okM2', '福原貞俊の手', 0, 128, 30, 2, S * 1.5, 'mori', '毛利 坂の東の林'),
    blkF('okA2', '宮川の東の手', 1, 104, 36, 2, S * 0.5, 'kyogoku', '宮川 坂の東の林'),
    blk('okM3', '吉川元春の手', 0, -120, 150, 2, S, 'mori', '毛利 宮川の後ろの西の奥', { far: true, tLazy: true }),
    blk('okM4', '小早川隆景の手', 0, 120, 150, 2, S, 'mori', '毛利 宮川の後ろの東の奥', { far: true, tLazy: true }),
    blk('okA3', '宮川の後備え', 1, 40, 146, 2, S, 'kyogoku', '宮川 坂の下の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m04 須々万城）：表が無く、元就の旗本・隆元・弓衆と段の寄せ手だけで、沼と山城の左右にも麓の奥にも
//   毛利の一万も城方の二千も見えなかった。布陣図（fujin_sat_mori.py m04・docs/fujin/m04_susuma.md）と『陰徳太平記』どおり、毛利は沼城を
//   手を分けて囲んだ：沼の東の野では吉川元春の手が江良賢宣の手と、城の西の尾根の裾では小早川隆景の手が沼城の兵と戦の初めから打ち合う
//   （どの将がどの口かは推）。毛利の鉄砲は麓の陣の南の奥、城の後ろ（北）の尾根には城方の後備え。
//   座標は m04 の置き場（陣 90,60・沼 40,22・水の手 −70,34・出丸 40,−40・大手 −20,−70・本丸 −30,−110・南が＋）。本人の道の 55m 内に備は置かない。?k781m04=0 で前
if (typeof location === 'undefined' || !/[?&]k781m04=0(&|$)/.test(location.search)) {
  FUJIN.m04_susuma = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('ssM1', '吉川元春の手', 0, 152, -38, 2, S * 1.5, 'mori', '毛利 沼の東の野'),
    blkF('ssA1', '江良賢宣の手', 1, 128, -44, 2, S * 0.5, 'sue', '城方 沼の東の野'),
    blkF('ssM2', '小早川隆景の手', 0, -152, -62, 2, S * 0.5, 'mori', '毛利 城の西の尾根の裾'),
    blkF('ssA2', '沼城の兵', 1, -128, -68, 2, S * 1.5, 'sue', '城方 城の西の尾根の裾'),
    blk('ssM3', '毛利の鉄砲', 0, 40, 150, 2, S, 'mori', '毛利 麓の陣の南の奥', { far: true, tLazy: true }),
    blk('ssA3', '城方の後備え', 1, -40, -190, 2, 0, 'sue', '城方 城の後ろの尾根', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m06 立花山・多々良浜）：表が無く、吉川の旗本・小早川・弓衆と段の寄せ手だけで、浜と立花山の左右にも
//   奥にも毛利の四万も大友の四万も見えなかった。布陣図（fujin_sat_mori.py m06・docs/fujin/m06_tachibana.md）と『大友興廃記』どおり、
//   両軍は多々良川をはさんで何度も打ち合った：川の東の野では毛利元清の手が臼杵鑑速の手と、立花山の西の尾根では立花城を守る乃美宗勝の手が
//   吉弘鑑理の手と戦の初めから打ち合う（どの将がどの口かは推）。大友の鉄砲・田北鑑重は城の後ろ（北）の奥、毛利の兵は浜の東の奥で待つ。
//   座標は m06 の置き場（陣 90,60・陣の前 62,24・麓 −10,−60・背後 −80,10・浜 100,100・南が＋）。本人の道の 55m 内に備は置かない。?k781m06=0 で前
if (typeof location === 'undefined' || !/[?&]k781m06=0(&|$)/.test(location.search)) {
  FUJIN.m06_tachibana = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('tcM1', '毛利元清の手', 0, 176, -22, 2, S * 1.5, 'mori', '毛利 多々良川の東の野'),
    blkF('tcA1', '臼杵鑑速の手', 1, 152, -28, 2, S * 0.5, 'otomo', '大友 多々良川の東の野'),
    blkF('tcM2', '乃美宗勝の手', 0, -176, -104, 2, S * 0.5, 'mori', '毛利 立花山の西の尾根'),
    blkF('tcA2', '吉弘鑑理の手', 1, -152, -110, 2, S * 1.5, 'otomo', '大友 立花山の西の尾根'),
    blk('tcA3', '田北鑑重と大友の鉄砲', 1, -10, -210, 2, 0, 'otomo', '大友 城の後ろの奥', { far: true, tLazy: true }),
    blk('tcM3', '毛利の兵', 0, 200, 110, 2, S * 1.5, 'mori', '毛利 浜の東の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m09 上月城）：表が無く、吉川の旗本・小早川・弓衆と段の寄せ手だけで、城山の左右にも奥にも
//   毛利の三万も城兵も見えなかった。布陣図（fujin_sat_mori.py m09・docs/fujin/m09_kozuki.md）と『陰徳太平記』どおり、毛利は上月城を
//   手を分けて囲んだ：城山の西の麓では宇喜多の兵が尼子の西の曲輪の兵と、城山の南東の麓では小早川隆景の別手が尼子の打って出の手と
//   戦の初めから打ち合う（どの将がどの口かは推）。毛利の鉄砲は本陣の東の奥、城の後ろ（南）の尾根には尼子の後備え。
//   羽柴の後詰は段の遠い旗（update の m09Far）が退くので表には置かない。
//   座標は m09 の置き場（本陣 80,−84・囲み 34,−30・山道 66,−6・高倉山 100,10・出丸 30,6・曲輪 −20,22・大手 −34,52・本丸 −50,96・南が＋）。本人の道の 55m 内に備は置かない。?k781m09=0 で前
if (typeof location === 'undefined' || !/[?&]k781m09=0(&|$)/.test(location.search)) {
  FUJIN.m09_kozuki = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('kzM1', '宇喜多の兵', 0, -146, 30, 2, S * 0.5, 'ukita', '毛利方 城山の西の麓'),
    blkF('kzA1', '尼子の西の曲輪の兵', 1, -122, 36, 2, S * 1.5, 'kyogoku', '尼子 城山の西の麓'),
    blkF('kzM2', '小早川隆景の別手', 0, 64, 124, 2, S * 1.5, 'mori', '毛利 城山の南東の麓'),
    blkF('kzA2', '尼子の打って出の手', 1, 40, 118, 2, S * 0.5, 'kyogoku', '尼子 城山の南東の麓'),
    blk('kzM3', '毛利の鉄砲', 0, 176, -70, 2, S * 1.5, 'mori', '毛利 本陣の東の奥', { far: true, tLazy: true }),
    blk('kzA3', '尼子の後備え', 1, -60, 176, 2, S, 'kyogoku', '尼子 城の後ろの尾根', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m10 備中高松城）：表が無く、吉川の旗本・小早川・弓衆と段の寄せ手、羽柴の本陣と堤の番だけで、
//   毛利の五万の左右にも水の向こうにも戦う備が見えなかった。布陣図（fujin_sat_mori.py m10・docs/fujin/m10_takamatsu.md）と『太閤記』どおり、
//   囲みの間は境目の城の口で両軍の手が小競り合いを続けた：毛利の陣の東の野では吉川元長の手が日幡口の羽柴の手と、水の西の丘では
//   小早川の別手（乃美宗勝）が宇喜多の手と、戦の初めから打ち合う（どの将がどの口かは推）。輝元の旗本は猿掛の側の北の奥、
//   羽柴の本隊は石井山の西の奥。座標は m10 の置き場（本陣 90,−80・堤の外 30,−26・使い −10,24・湿地 −24,40・城 −50,88・宇喜多 70,−10・
//   加茂 64,34・舟 4,−2・蛙ヶ鼻 −84,52・南が＋）。本人の道の 55m 内に備は置かない。?k781m10=0 で前
if (typeof location === 'undefined' || !/[?&]k781m10=0(&|$)/.test(location.search)) {
  FUJIN.m10_takamatsu = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('tmM1', '吉川元長の手', 0, 172, 6, 2, S * 1.5, 'mori', '毛利 陣の東の野'),
    blkF('tmA1', '日幡口の羽柴の手', 1, 148, 12, 2, S * 0.5, 'oda', '羽柴 陣の東の野'),
    blkF('tmM2', '乃美宗勝の手', 0, -112, -44, 2, S * 0.5, 'kobayakawa', '毛利 水の西の丘'),
    blkF('tmA2', '宇喜多の手', 1, -136, -38, 2, S * 1.5, 'ukita', '羽柴方 水の西の丘'),
    blk('tmM3', '毛利輝元の旗本', 0, 30, -196, 2, 0, 'mori', '毛利 猿掛の側の北の奥', { far: true, tLazy: true }),
    blk('tmA3', '羽柴の本隊', 1, -156, 28, 2, S * 0.5, 'oda', '羽柴 石井山の西の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドへ（K781/K798 毛利編 m07 第一次木津川口）：表が無く、村上・乃美・焙烙衆と段の織田勢だけで、浜の左右にも河口の奥にも
//   戦う備が見えなかった。布陣図（fujin_sat_mori.py m07・docs/fujin/m07_kizugawa1.md）と『信長公記』どおり、毛利の舟は河口を広く
//   囲み、浜の北でも南でも岸に寄せた手が織田の小舟の兵と戦の初めから打ち合う（どの口かは推）。毛利の後ろ手は沖の東の奥、
//   織田水軍の殿は河口の内の西の奥。座標は m07 の置き場（本人 120,−62・村上 134,−61・織田の小舟 36,−46・真鍋 −26,−10・殿 −84,−38・南が＋）。
//   本人の道の 55m 内に備は置かない。?k781m07=0 で前
if (typeof location === 'undefined' || !/[?&]k781m07=0(&|$)/.test(location.search)) {
  FUJIN.m07_kizugawa1 = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('kuM1', '毛利水軍の北の手', 0, -20, -120, 2, S * 1.5, 'mori', '毛利 浜の北の岸'),
    blkF('kuA1', '織田の北岸の小舟の兵', 1, -44, -116, 2, S * 0.5, 'oda', '織田 浜の北の岸'),
    blkF('kuM2', '毛利水軍の南の手', 0, -10, 76, 2, S * 1.5, 'mori', '毛利 浜の南の岸'),
    blkF('kuA2', '織田の南岸の小舟の兵', 1, -34, 72, 2, S * 0.5, 'oda', '織田 浜の南の岸'),
    blk('kuM3', '毛利水軍の後ろ手', 0, 196, -150, 2, S * 1.5, 'mori', '毛利 沖の東の奥', { far: true, tLazy: true }),
    blk('kuA3', '織田水軍の殿', 1, -150, -40, 2, S * 0.5, 'oda', '織田 河口の内の西の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m08 第二次木津川口）：表が無く、村上武吉・乃美宗勝・焙烙衆と段の九鬼・織田の兵だけで、浜の左右にも
//   陸の奥にも戦う備が見えなかった。布陣図（docs/fujin/m08_kizugawa2.md）と『信長公記』どおり、毛利の舟は河口の浜に広く寄せ、
//   九鬼の小船と織田の陸の兵が浜の左右で受けた：西の浜では児玉就英の舟手が九鬼の小船の兵と、東の陸では上がった毛利の舟手が
//   織田の岸の手と、戦の初めから打ち合う（誰がどちらかは推）。本願寺へ兵糧を運ぶ毛利の荷の手は西の奥、大坂を囲む織田の付城の備は南の奥（far/tLazy）。
//   座標は m08 の置き場（本人 70,−60・浜の道 −30,−42〜150,−64・海は z<−74・南が＋）。本人の道の 55m 内に備は置かない。?k781m08=0 で前
//   12/14：m08 を織田家編と同じ湾へ移した（西が沖・東 x>180 が砂州・本人の道は x≈232〜276・z≈−100〜−300）。備も砂州の上へ置き直した
if (typeof location === 'undefined' || !/[?&]k781m08=0(&|$)/.test(location.search)) {
  FUJIN.m08_kizugawa2 = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('k2M1', '児玉就英の舟手', 0, 242, -66, 2, S * 1.5, 'mori', '毛利 西の浜'),
    blkF('k2A1', '九鬼の西の小船の兵', 1, 246, -50, 2, S * 0.5, 'oda', '織田 西の浜'),
    blkF('k2M2', '上がった毛利の舟手', 0, 276, -352, 2, 0, 'mori', '毛利 東の陸'),
    blkF('k2A2', '織田の岸の手', 1, 300, -354, 2, S, 'oda', '織田 東の陸'),
    blk('k2M3', '本願寺へ兵糧を運ぶ荷の手', 0, 336, -110, 2, S * 0.5, 'mori', '毛利 西の奥', { far: true, tLazy: true }),
    blk('k2A3', '大坂を囲む織田の付城の備', 1, 360, -232, 2, S, 'oda', '織田 南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m11 有田中井手）：表が無く、元就の旗本・福原・弓衆と段の寄せ手だけで、五千の武田の左右にも
//   毛利の加勢にも戦う備が見えなかった。布陣図（fujin_sat_mori.py m11・docs/fujin/m11_arita.md）と『陰徳太平記』どおり、
//   武田勢は又打川を広く渡って押し、吉川元経の加勢と毛利の手が岸の左右で受けた：西の岸では吉川元経の手が渡り切った己斐宗瑞の手と、
//   東の岸では井上光兼の手が武田の東の手と、戦の初めから打ち合う（どの将がどの岸かは推）。相合元綱の後備えは北の高みの奥、
//   有田城を囲む武田の陣は川の南の奥。座標は m11 の置き場（本陣 60,−70・北岸 0,−20・熊谷 −50,10・中井手 −30,40・元繁 −60,70・
//   有田 −20,112・川は z≈−3・南が＋）。本人の道の 55m 内に備は置かない。?k781m11=0 で前
if (typeof location === 'undefined' || !/[?&]k781m11=0(&|$)/.test(location.search)) {
  FUJIN.m11_arita = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('arM1', '吉川元経の手', 0, -150, -34, 2, 0, 'mori', '吉川 川の西の北岸'),
    blkF('arA1', '己斐宗瑞の手', 1, -148, -10, 2, S, 'takeda', '武田 川の西の北岸'),
    blkF('arM2', '井上光兼の手', 0, 152, -38, 2, 0, 'mori', '毛利 川の東の北岸'),
    blkF('arA2', '武田の東の手', 1, 150, -14, 2, S, 'takeda', '武田 川の東の北岸'),
    blk('arM3', '相合元綱の後備え', 0, 110, -172, 2, 0, 'mori', '毛利 北の高みの奥', { far: true, tLazy: true }),
    blk('arA3', '有田城を囲む武田の陣', 1, 70, 162, 2, S, 'takeda', '武田 川の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドぬ（K781/K798 毛利編 m12 第一次月山富田城）：表が無く、元就の旗本・渡辺通・弓衆と段の尼子勢だけで、囲みの左右にも
//   城の奥にも戦う備が見えなかった。布陣図（fujin_sat_mori.py m12・docs/fujin/m12_gassan1.md）と『陰徳太平記』どおり、大内・毛利の囲みは月山の南に広く、
//   西では陶隆房の手が城から出る尼子の西の手と、東では内藤興盛の手が尼子の東の手と、戦の初めから打ち合う（誰がどちらかは推）。
//   京羅木山の大内義隆の本陣は南東の奥、月山の尼子晴久の本丸の備は北の奥（far/tLazy）。座標は m12 の置き場（本人 80,70・出城 52,−10・塩谷口 24,−2・
//   寝返りの備 −24,46）にそろえ、本人の道の 55m 内に備は置かない。?k781m12=0 で前
if (typeof location === 'undefined' || !/[?&]k781m12=0(&|$)/.test(location.search)) {
  FUJIN.m12_gassan1 = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('gsM1', '陶隆房の手', 0, -170, 20, 2, S, 'sue', '大内 月山の西の囲み'),
    blkF('gsA1', '尼子の西の手', 1, -168, -6, 2, 0, 'kyogoku', '尼子 月山の西の裾'),
    blkF('gsM2', '内藤興盛の手', 0, 176, 8, 2, S, 'sue', '大内 月山の東の囲み'),
    blkF('gsA2', '尼子の東の手', 1, 174, -18, 2, 0, 'kyogoku', '尼子 月山の東の裾'),
    blk('gsM3', '大内義隆の本陣', 0, 120, 190, 2, S, 'sue', '大内 京羅木山の奥', { far: true, tLazy: true }),
    blk('gsA3', '尼子晴久の本丸の備', 1, 10, -190, 2, 0, 'kyogoku', '尼子 月山の頂の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドる（K781/K798 毛利編 m13 布部山）：表が無く、吉川元春の旗本・小早川・弓衆と段の尼子勢だけで、山の左右にも奥にも戦う備が見えなかった。
//   布陣図（fujin_sat_mori.py m13・docs/fujin/m13_fube.md）と『陰徳太平記』どおり、毛利は正面の谷から押し上げる間に、山の西の裾では毛利の西の手が
//   尼子の西の手と、東の裾では毛利の東の手が尼子の東の手と、戦の初めから打ち合う（誰がどちらかは推）。輝元の後詰は南の谷の奥、尼子の本丸の備は
//   山の北西の奥（far/tLazy）。座標は m13 の置き場（本陣 90,90・山腹 −50,−60・間道 −96,−16・落ち口 −110,−96）にそろえ、本人の道の 55m 内に備は置かない。?k781m13=0 で前
if (typeof location === 'undefined' || !/[?&]k781m13=0(&|$)/.test(location.search)) {
  FUJIN.m13_fube = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('fbM1', '毛利の西の手', 0, -156, 62, 2, S, 'kikkawa', '毛利 山の西の裾'),
    blkF('fbA1', '尼子の西の手', 1, -154, 36, 2, 0, 'kyogoku', '尼子 山の西の裾'),
    blkF('fbM2', '毛利の東の手', 0, 160, 34, 2, S, 'kobayakawa', '毛利 山の東の裾'),
    blkF('fbA2', '尼子の東の手', 1, 158, 8, 2, 0, 'kyogoku', '尼子 山の東の裾'),
    blk('fbM3', '毛利輝元の後詰', 0, 150, 168, 2, S, 'mori', '毛利 南の谷の奥', { far: true, tLazy: true }),
    blk('fbA3', '尼子勝久の本丸の備', 1, -140, -172, 2, 0, 'kyogoku', '尼子 山の北西の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドわ（K781/K798 毛利編 m15 関ヶ原・南宮山）：表が無く、秀元の旗本・広家の手・弓衆と段の東軍だけで、一万数千の毛利の陣の
//   左右にも、南宮山を押さえる東軍にも戦う備が見えなかった。布陣図（fujin_sat_more.py の m15←k06・docs/fujin/m15_nangu.md）と
//   『関原軍記大成』どおり、南宮山の麓には長束正家・長宗我部盛親・安国寺恵瓊が並び、池田輝政・浅野幸長が押さえに付いた。毛利本隊は
//   動かぬが、山の西の裾では長束正家の手が浅野幸長の手と、東の裾では長宗我部盛親の手が池田輝政の手と、戦の初めから打ち合う
//   （史実は西軍が崩れた後の退きの小競り合い・初めからの打ち合いは推）。安国寺恵瓊の陣は北東の奥、山内一豊・有馬豊氏の押さえは南の奥
//   （far/tLazy）。座標は m15 の置き場（本陣 80,−90・広家の陣 20,−40・麓 −10,50・尾根 −36,−24・退き口 160,−110・道の口 128,−66）に
//   そろえ、本人の道の 55m 内に備は置かない。広家は動かぬ陣のまま（表は広家の手に触らない）。?k781m15=0 で前
if (typeof location === 'undefined' || !/[?&]k781m15=0(&|$)/.test(location.search)) {
  FUJIN.m15_nangu = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('ngM1', '長束正家の手', 0, -152, -70, 2, 0, 'toyotomi', '西軍 南宮山の西の裾'),
    blkF('ngE1', '浅野幸長の手', 1, -150, -44, 2, S, 'asano', '東軍 南宮山の西の裾'),
    blkF('ngM2', '長宗我部盛親の手', 0, 178, -36, 2, 0, 'chosokabe', '西軍 南宮山の東の裾'),
    blkF('ngE2', '池田輝政の手', 1, 176, -10, 2, S, 'tokugawa', '東軍 南宮山の東の裾'),
    blk('ngM3', '安国寺恵瓊の陣', 0, 150, -176, 2, 0, 'mori', '西軍 南宮山の北東の奥', { far: true, tLazy: true }),
    blk('ngE3', '山内一豊・有馬豊氏の押さえ', 1, -70, 172, 2, S, 'tokugawa', '東軍 南の野の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドへ（K781/K798 島津編 s01 木崎原）：表が無く、義弘の旗本・囮・伏兵と段の伊東勢だけで、三千の伊東の左右にも島津の加勢にも戦う備が見えなかった。
//   布陣図（fujin_sat_shimazu.py の s01・docs/fujin/s01_kizakibaru.md）どおり、少ない島津（約300）を多い伊東（約3,000）が道の両側の野からも押し包む形：
//   道の西では島津の別手（鎌田政年・川上忠智の推）が伊東の西の手と、東では村尾重侯の手が伊東の東の手と、戦の初めから打ち合う（誰がどちらかは推。島津は小勢＝1塊・伊東は3塊）。
//   伊東の後備えは道の北の奥の左右（far/tLazy）。座標は b_s01 の置き場（出陣 0,−24・伏せの林 ±38,−46・先手 0,34・大将の備 6,18）にそろえ、本人の道（x≈0）の 55m 内に備は置かない。?k781s01=0 で前
if (typeof location === 'undefined' || !/[?&]k781s01=0(&|$)/.test(location.search)) {
  FUJIN.s01_kizakibaru = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('kzS1', '島津の別手 西の野', 0, -112, 8, 1, 0, 'shimazu', '島津 道の西の野'),
    blkF('kzI1', '伊東の西の手', 1, -110, 40, 3, S, 'ito', '伊東 道の西の野'),
    blkF('kzS2', '村尾重侯の手', 0, 114, 4, 1, 0, 'shimazu', '島津 道の東の野'),
    blkF('kzI2', '伊東の東の手', 1, 112, 36, 3, S, 'ito', '伊東 道の東の野'),
    blk('kzI3', '伊東の後備え 西', 1, -96, 150, 3, S, 'ito', '伊東 北の奥', { far: true, tLazy: true }),
    blk('kzI4', '伊東の後備え 東', 1, 100, 156, 3, S, 'ito', '伊東 北の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドち（K781/K798 島津編 s02 耳川）：表が無く、家久の旗本・囮・丘の伏兵と段の大友勢だけで、見渡した左右に両軍の備が見えなかった。
//   布陣図（docs/fujin/s02_mimikawa.md）どおり、島津3万・大友4万が高城の野の左右にも広がる形：道の西では義久の外の手が大友の西の手と、東では義弘の外の手が大友の東の手と戦の初めから打ち合う（誰がどちらかは推）。
//   大友の後備えは川（z≈135）の北の奥の左右（far/tLazy）。本人の道（x≈0）・丘の伏せ（±46,−50）・高城（−62,46）の 55m 内には置かない。?k781s02=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s02=0(&|$)/.test(location.search)) {
  FUJIN.s02_mimikawa = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('miS1', '島津義久の外の手', 0, -122, -8, 2, 0, 'shimazu', '島津 西の野'),
    blkF('miO1', '大友の西の手', 1, -120, 30, 2, S, 'otomo', '大友 西の野'),
    blkF('miS2', '島津義弘の外の手', 0, 124, -10, 2, 0, 'shimazu', '島津 東の野'),
    blkF('miO2', '大友の東の手', 1, 122, 28, 2, S, 'otomo', '大友 東の野'),
    blk('miO3', '大友の後備え 西', 1, -100, 150, 2, S, 'otomo', '大友 川の北の奥', { far: true, tLazy: true }),
    blk('miO4', '大友の後備え 東', 1, 104, 154, 2, S, 'otomo', '大友 川の北の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドろ（K781/K798 島津編 s03 沖田畷）：表が無く、家久の旗本・囮・沼の際の伏兵と段の龍造寺勢だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/s03_okitanawate.md）どおり：畷の左右の沼の向こうの野で、有馬・島津の外の手が龍造寺の西・東の手と初めから打ち合う（誰がどちらかは推）。龍造寺の大軍は畷の南の奥の左右にも長く伸びる（far/tLazy）。
//   沼（x=±9〜27）・本人の道（x≈0）・沼の際の伏せ（±46,−50）の上には置かない。?k781s03=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s03=0(&|$)/.test(location.search)) {
  FUJIN.s03_okitanawate = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('okS1', '有馬晴信の外の手', 0, -96, -8, 2, 0, 'shimazu', '島津 西の野'),
    blkF('okR1', '龍造寺の西の手', 1, -94, 30, 2, S, 'ryuzoji', '龍造寺 西の野'),
    blkF('okS2', '島津の外の手', 0, 98, -10, 2, 0, 'shimazu', '島津 東の野'),
    blkF('okR2', '龍造寺の東の手', 1, 96, 28, 2, S, 'ryuzoji', '龍造寺 東の野'),
    blk('okR3', '龍造寺の後備え 西', 1, -84, 170, 2, S, 'ryuzoji', '龍造寺 畷の南の奥', { far: true, tLazy: true }),
    blk('okR4', '龍造寺の後備え 東', 1, 88, 174, 2, S, 'ryuzoji', '龍造寺 畷の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 島津編 s04 岩屋城）：表が無く、忠長の攻め手・槍衆・鉄砲衆と段の城兵だけで、二万で囲んだはずの城の左右・奥に島津の備が見えなかった。
//   布陣図（docs/fujin/s04_iwaya.md・fujin_sat_shimazu.py の s04）どおり：四王寺山の西の裾で伊集院忠棟、東の裾で新納忠元の手が、西・東の曲輪の城兵と初めから打ち合う
//   （城兵は七百六十なので城の側は一備ずつ）。谷から登る島津の兵は山の北の奥、秋月種実と島津の後詰は大宰府の側（南）の奥（far/tLazy）。
//   本人の道（x≈0・z −110→52）・下と二の曲輪・本丸・東の曲輪（34〜46,26〜34）・水の手（−36〜−40,40〜54）の段の湧き所の上には置かない。?k781s04=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s04=0(&|$)/.test(location.search)) {
  FUJIN.s04_iwaya = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('iwS1', '伊集院忠棟の手', 0, -86, -16, 2, 0, 'shimazu', '島津 西の裾'),
    blkF('iwT1', '岩屋の城兵 西の曲輪', 1, -84, 20, 1, S, 'takahashi', '高橋 西の曲輪'),
    blkF('iwS2', '新納忠元の手', 0, 88, -14, 2, 0, 'shimazu', '島津 東の裾'),
    blkF('iwT2', '岩屋の城兵 東の外曲輪', 1, 86, 22, 1, S, 'takahashi', '高橋 東の外曲輪'),
    blk('iwS3', '谷から登る島津の兵 西', 0, -70, 128, 2, S, 'shimazu', '島津 山の北の谷', { far: true, tLazy: true }),
    blk('iwS4', '谷から登る島津の兵 東', 0, 74, 132, 2, S, 'shimazu', '島津 山の北の谷', { far: true, tLazy: true }),
    blk('iwS5', '秋月種実の隊', 0, 120, -120, 2, 0, 'shimazu', '秋月 大宰府の側の奥', { far: true, tLazy: true }),
    blk('iwS6', '島津の後詰', 0, -116, -124, 2, 0, 'shimazu', '島津 観世音寺の側の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 島津編 s09 岩剣城）：表が無く、義弘の旗本・鉄砲衆・槍衆と段の城兵だけで、三千で囲んだ城の左右・奥に島津の備が見えなかった。
//   布陣図（docs/fujin/s09_iwatsurugi.md・fujin_sat_shimazu.py の s09）どおり：山の西の尾根の下で伊集院忠朗、東の尾根の下で島津歳久の手が、
//   西（蒲生の加勢）・東（菱刈の手）の城兵と初めから打ち合う（誰がどちらかは推）。島津貴久の本陣と義久の手は重富の側（北＝+z）の奥、
//   祁答院の後詰は城の向こう（−z）の奥（far/tLazy）。本人の道（x≈0・z 150→−110）・段の湧き所（−40〜36, 24〜−96）・林（±80,40）の上には置かない。?k781s09=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s09=0(&|$)/.test(location.search)) {
  FUJIN.s09_iwatsurugi = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('ijS1', '伊集院忠朗の手', 0, -98, 4, 2, S, 'shimazu', '島津 西の尾根の下'),
    blkF('ijK1', '蒲生の加勢 西の尾根', 1, -96, -32, 2, 0, 'kamou', '蒲生 西の尾根'),
    blkF('ijS2', '島津歳久の手', 0, 100, 2, 2, S, 'shimazu', '島津 東の尾根の下'),
    blkF('ijK2', '菱刈の手 東の尾根', 1, 98, -34, 1, 0, 'hishikari', '菱刈 東の尾根'),
    blk('ijS3', '島津貴久の本陣', 0, -64, 140, 2, S, 'shimazu', '島津 重富の側の奥', { far: true, tLazy: true }),
    blk('ijS4', '島津義久の手', 0, 70, 136, 2, S, 'shimazu', '島津 重富の側の奥', { far: true, tLazy: true }),
    blk('ijK3', '祁答院の後詰 西', 1, -78, -150, 2, 0, 'kamou', '祁答院 城の向こうの奥', { far: true, tLazy: true }),
    blk('ijK4', '祁答院の後詰 東', 1, 84, -154, 2, 0, 'kamou', '祁答院 城の向こうの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 島津編 s11 菱刈合戦）：表が無く、義久の旗本・鉄砲衆・槍衆と段の菱刈・相良の兵だけで、川の左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/s11_hishikari.md・shimazu15_spec の「3 菱刈合戦」）どおり「川を挟んで旗が近い・渡って入り乱れる」：西では渡ってきた菱刈の手と島津の外の手が
//   手前（+z）の岸で、東では渡った島津の外の手と相良の加勢が向こう（−z）の岸で、初めから打ち合う（どの家がどちらの岸かは推）。島津の後備えは北（+z）の奥、
//   菱刈の後詰と相良の本隊は大口の側（−z）の奥（far/tLazy）。本人の道（x≈0・z 150→−80）・林（±80,50 半径24）・乱杭の柵（|x|≤70・z −22/−58）・
//   段の湧き所（−56〜70, 12〜−150）の上には置かない。?k781s11=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s11=0(&|$)/.test(location.search)) {
  FUJIN.s11_hishikari = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('hkS1', '島津の外の手 西の岸', 0, -112, 44, 2, S, 'shimazu', '島津 手前の岸の西'),
    blkF('hkK1', '渡ってきた菱刈の手', 1, -110, 16, 2, 0, 'hishikari', '菱刈 手前の岸の西'),
    blkF('hkS2', '渡った島津の外の手', 0, 108, -14, 2, S, 'shimazu', '島津 向こうの岸の東'),
    blkF('hkK2', '相良の加勢 東の岸', 1, 106, -44, 2, 0, 'sagara', '相良 向こうの岸の東'),
    blk('hkS3', '島津の後備え 西', 0, -62, 128, 2, S, 'shimazu', '島津 北の奥', { far: true, tLazy: true }),
    blk('hkS4', '島津の後備え 東', 0, 68, 124, 2, S, 'shimazu', '島津 北の奥', { far: true, tLazy: true }),
    blk('hkK3', '菱刈の後詰', 1, -84, -152, 2, 0, 'hishikari', '菱刈 大口の側の奥', { far: true, tLazy: true }),
    blk('hkK4', '相良の本隊', 1, 88, -160, 2, 0, 'sagara', '相良 大口の側の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 島津編 s12 高原城）：表が無く、義弘の旗本・鉄砲衆・槍衆と段の城兵だけで、八千で囲んだ山城の左右・奥に島津の備が見えなかった。
//   布陣図（docs/fujin/s12_takahara.md・fujin_sat_shimazu.py の s12：義久・家久・歳久・新納忠元）どおり：城の西の丘の外で島津家久の手、東の丘の外で新納忠元の手が、
//   打って出た伊東の城兵と初めから打ち合う（誰がどちらかは推）。島津義久の本陣と歳久の手は北（+z）の奥、伊東の後詰は城の向こう（−z）の奥（far/tLazy）。
//   本人の道（x≈0・z 150→−60）・林（±70,40 半径26）・段の湧き所（−60〜76, 30〜−76）の上には置かない。?k781s12=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s12=0(&|$)/.test(location.search)) {
  FUJIN.s12_takahara = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('thS1', '島津家久の手', 0, -126, 12, 2, S, 'shimazu', '島津 西の丘の外'),
    blkF('thI1', '打って出た城兵 西', 1, -124, -18, 2, 0, 'ito', '伊東 西の丘の外'),
    blkF('thS2', '新納忠元の手', 0, 128, 8, 2, S, 'shimazu', '島津 東の丘の外'),
    blkF('thI2', '打って出た城兵 東', 1, 126, -22, 2, 0, 'ito', '伊東 東の丘の外'),
    blk('thS3', '島津義久の本陣', 0, -62, 140, 2, S, 'shimazu', '島津 北の奥', { far: true, tLazy: true }),
    blk('thS4', '島津歳久の手', 0, 66, 136, 2, S, 'shimazu', '島津 北の奥', { far: true, tLazy: true }),
    blk('thI3', '伊東の後詰 西', 1, -90, -140, 2, 0, 'ito', '伊東 城の向こうの奥', { far: true, tLazy: true }),
    blk('thI4', '伊東の後詰 東', 1, 94, -146, 2, 0, 'ito', '伊東 城の向こうの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 島津編 s13 日向の追撃）：表が無く、義久の旗本・鉄砲衆・槍衆・騎馬と段の伊東の殿だけで、縣への道の左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/s13_hyuga.md・fujin_sat_shimazu.py の s13：義久・義弘・家久・上井覚兼・山田有信×伊東義祐・祐兵・家臣・米良の衆）どおり：
//   道の西の野で島津義弘の手が伊東の家臣の殿と、東の野で島津家久の手が米良の衆と初めから打ち合う（逃げる軍を道の外でも追う・誰がどちらかは推）。
//   上井覚兼・山田有信の手は南（+z）の奥、豊後へ落ちる伊東義祐の本隊と荷駄は縣の向こう（−z）の奥（far/tLazy）。
//   本人の道（x≈0・z 150→−110）・林（±80,40 半径26）・段の湧き所（−50〜40, 24〜−130）・終わりの丘の旗の上には置かない。?k781s13=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s13=0(&|$)/.test(location.search)) {
  FUJIN.s13_hyuga = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('hyS1', '島津義弘の手', 0, -128, 0, 2, S, 'shimazu', '島津 道の西の野'),
    blkF('hyI1', '伊東の家臣の殿', 1, -126, -30, 2, 0, 'ito', '伊東 道の西の野'),
    blkF('hyS2', '島津家久の手', 0, 130, -4, 2, S, 'shimazu', '島津 道の東の野'),
    blkF('hyI2', '米良の衆', 1, 128, -34, 2, 0, 'ito', '伊東 道の東の野'),
    blk('hyS3', '上井覚兼の手', 0, -64, 140, 2, S, 'shimazu', '島津 南の奥', { far: true, tLazy: true }),
    blk('hyS4', '山田有信の手', 0, 68, 136, 2, S, 'shimazu', '島津 南の奥', { far: true, tLazy: true }),
    blk('hyI3', '伊東義祐の本隊', 1, -100, -176, 2, 0, 'ito', '伊東 縣の向こうの奥', { far: true, tLazy: true }),
    blk('hyI4', '伊東の荷駄の護り', 1, 100, -180, 2, 0, 'ito', '伊東 縣の向こうの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 島津編 s14 水俣城）：表が無く、義弘の旗本・鉄砲・槍衆と段の相良の兵だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/s14_minamata.md・fujin_sat_shimazu.py の s14：義弘・歳久・家久・新納忠元・川上忠堅×犬童頼安と相良の兵）・kaito の手本（shimazu15_spec 8「城外の守備隊・救援を遮断・攻囲継続」）どおり：
//   西の浜（海 x≲−90 の岸）で新納忠元の手が舟で上がる相良の兵と、東の山の裾で島津歳久の手が山から降る相良勢と初めから打ち合う（誰がどちらかは推）。
//   島津家久・川上忠堅の手は北（+z）の奥、犬童頼安の本丸の兵と相良の後詰は城の向こう（−z）の奥（far/tLazy）。
//   本人の道（x≈−20〜8・z 150→−110）・林（70,50・40,−70）・段の湧き所（−70〜26, 24〜−104）・終わりの城門の上には置かない。?k781s14=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s14=0(&|$)/.test(location.search)) {
  FUJIN.s14_minamata = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('mnS1', '新納忠元の手', 0, -80, 70, 2, S, 'shimazu', '島津 西の浜'),
    blkF('mnG1', '舟で上がる相良の兵', 1, -82, 42, 2, 0, 'sagara', '相良 西の浜'),
    blkF('mnS2', '島津歳久の手', 0, 112, 26, 2, S, 'shimazu', '島津 東の山の裾'),
    blkF('mnG2', '山から降る相良勢', 1, 110, -4, 2, 0, 'sagara', '相良 東の山の裾'),
    blk('mnS3', '島津家久の手', 0, -60, 150, 2, S, 'shimazu', '島津 北の奥', { far: true, tLazy: true }),
    blk('mnS4', '川上忠堅の手', 0, 70, 146, 2, S, 'shimazu', '島津 北の奥', { far: true, tLazy: true }),
    blk('mnG3', '犬童頼安の本丸の兵', 1, -64, -168, 2, 0, 'sagara', '相良 城の向こうの奥', { far: true, tLazy: true }),
    blk('mnG4', '相良の後詰', 1, 76, -172, 2, 0, 'sagara', '相良 城の向こうの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 島津編 s15 薩摩撤退）：表が無く、義弘の旗本・鉄砲・殿の槍衆と段の豊臣の兵だけで、退く道の左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/s15_satsuma.md・fujin_sat_shimazu.py の s15：義久・義弘・歳久・新納忠元・島津の殿×秀吉・秀長・石田・小西・豊臣の大軍）・kaito の手本（shimazu15_spec 13）どおり：
//   退く道（x≈0・z −120→140）の西の野と東の野（林 ±80,20 の手前・北）で、島津の殿の外の手が追う豊臣の先手と初めから打ち合う（誰がどちらかは推）。
//   島津義久の本隊と新納忠元の手は南（+z・川内の側）の奥、豊臣秀長の大軍と石田・小西の手は北（−z・追って来る側）の奥（far/tLazy）。
//   本人の道・林・段の湧き所（−60〜64, −50〜140）・泰平寺の門（0,136）の上には置かない。?k781s15=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s15=0(&|$)/.test(location.search)) {
  FUJIN.s15_satsuma = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('stS1', '島津の殿の外の手', 0, -104, -34, 2, S, 'shimazu', '島津 道の西の野'),
    blkF('stT1', '追う豊臣の先手', 1, -102, -62, 2, 0, 'toyotomi', '豊臣 道の西の野'),
    blkF('stS2', '島津歳久の手', 0, 106, -30, 2, S, 'shimazu', '島津 道の東の野'),
    blkF('stT2', '追う豊臣の別手', 1, 104, -58, 2, 0, 'toyotomi', '豊臣 道の東の野'),
    blk('stS3', '島津義久の本隊', 0, -56, 168, 2, S, 'shimazu', '島津 川内の側の奥', { far: true, tLazy: true }),
    blk('stS4', '新納忠元の手', 0, 66, 164, 2, S, 'shimazu', '島津 川内の側の奥', { far: true, tLazy: true }),
    blk('stT3', '豊臣秀長の大軍', 1, -60, -168, 2, 0, 'toyotomi', '豊臣 追って来る側の奥', { far: true, tLazy: true }),
    blk('stT4', '石田三成・小西行長の手', 1, 72, -172, 2, 0, 'toyotomi', '豊臣 追って来る側の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 今川編 i01 花倉の乱）：表が無く、岡部親綱の手・承芳の本隊・後ろの備と段の恵探方の兵だけで、山道の左右・奥に両家の備が見えなかった。
//   布陣図（docs/fujin/i01_hanakura.md・fujin_sat_imagawa.py の i01：承芳・太原雪斎・岡部親綱・北条の加勢×玄広恵探・福島越前守・福島の兵・方ノ上城の兵）・kaito の手本（imagawa15_spec 1「敵も同じ今川の旗・同じ駿河の兵」）どおり：
//   山道（−170,90 → 50,−20 → 150,−96）の北の野で太原雪斎の手が福島の兵と、南東の野で北条の加勢が福島越前守の手と初めから打ち合う（誰がどちらかは推）。恵探方の旗も今川（身内の争い）。
//   今川の後備えと駿府の兵は西の奥（来た道の後ろ）、恵探方の後詰と方ノ上城の残りの兵は花倉の向こうの奥（far/tLazy）。
//   本人の道・方ノ上・花倉・瀬戸谷・普門寺・段の湧き所（−30〜190, 58〜−140）の上には置かない。?k781i01=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i01=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 承芳の方は南東（花倉）へ・恵探方は北西（来る道）へ向く
  FUJIN.i01_hanakura = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('hkI1', '太原雪斎の手', 0, -108, -34, 2, S, 'imagawa', '承芳 山道の北の野'),
    blkF('hkE1', '福島の兵', 1, -106, -62, 2, 0, 'imagawa', '恵探 山道の北の野'),
    blkF('hkI2', '北条の加勢', 0, 102, 82, 2, S, 'hojo', '承芳 山道の南東の野'),
    blkF('hkE2', '福島越前守の手', 1, 100, 54, 2, 0, 'imagawa', '恵探 山道の南東の野'),
    blk('hkI3', '今川の後備え', 0, -250, 30, 2, FA, 'imagawa', '承芳 西の奥', { far: true, tLazy: true }),
    blk('hkI4', '駿府の兵', 0, -240, 170, 2, FA, 'imagawa', '承芳 西の奥', { far: true, tLazy: true }),
    blk('hkE3', '恵探方の後詰', 1, 20, -160, 2, FB, 'imagawa', '恵探 花倉の向こうの奥', { far: true, tLazy: true }),
    blk('hkE4', '方ノ上城の残りの兵', 1, 236, 20, 2, FB, 'imagawa', '恵探 花倉の向こうの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 今川編 i02 第一次小豆坂）：表が無く、雪斎の手・今川の本隊・後ろの備と段の織田の兵だけで、坂道の左右・奥に両家の備が見えなかった。
//   布陣図（docs/fujin/i02_azukizaka1.md・fujin_sat_imagawa.py の i02：義元・太原雪斎・朝比奈泰能・岡部元信・由比正信・松井宗信×織田信秀・信康・信光・佐々政次・孫介・中野一安・下方貞清）・
//   kaito の手本（imagawa15_spec 2「丘・林・田で今川対織田の最初の衝突」）どおり：坂道（−260,120 → −170,90 → −10,20 → 60,−30）の北の野で朝比奈泰能の手が織田信康の手と、
//   南東の野で岡部元信の手が佐々孫介・中野一安の手と初めから打ち合う（誰がどちらかは推）。今川義元の本隊と松井宗信の手は西の奥（来た道の後ろ）、
//   織田信秀の本隊と織田の後詰は坂の向こう（安城の側）の奥（far/tLazy）。本人の道・坂・本隊・段の湧き所（−190〜70, 100〜−40）の上には置かない。?k781i02=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i02=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川は北東（坂の上）へ・織田は南西（来る今川）へ向く
  FUJIN.i02_azukizaka1 = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('azI1', '朝比奈泰能の手', 0, -112, -6, 2, S, 'imagawa', '今川 坂道の北の野'),
    blkF('azO1', '織田信康の手', 1, -110, -34, 2, 0, 'oda', '織田 坂道の北の野'),
    blkF('azI2', '岡部元信の手', 0, 70, 112, 2, S, 'imagawa', '今川 坂道の南東の野'),
    blkF('azO2', '佐々孫介・中野一安の手', 1, 72, 84, 2, 0, 'oda', '織田 坂道の南東の野'),
    blk('azI3', '今川義元の本隊', 0, -290, 40, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('azI4', '松井宗信の手', 0, -270, 190, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('azO3', '織田信秀の本隊', 1, 150, -150, 2, FB, 'oda', '織田 坂の向こうの奥', { far: true, tLazy: true }),
    blk('azO4', '織田の後詰', 1, 196, -40, 2, FB, 'oda', '織田 坂の向こうの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 今川編 i03 田原城）：表が無く、朝比奈泰能の手・今川の本隊・後ろの備と段の戸田の兵だけで、道の左右・城の向こうに両家の備が見えなかった。
//   布陣図（docs/fujin/i03_tahara.md・fujin_sat_imagawa.py の i03：太原雪斎・朝比奈泰能・岡部元信・天野景泰×戸田康光・戸田尭光・城兵）・
//   kaito の手本（imagawa15_spec 3「田原城の戦い」）どおり：道（−260,120 → −170,90 → −50,30 → 45,−15）の北の野で岡部元信の手が戸田尭光の手と、
//   城の丘の北西の裾で天野景泰の手が打って出た田原の城兵と初めから打ち合う（誰がどちらかは推）。太原雪斎の本陣と今川の後備えは西の奥（来た道の後ろ）、
//   戸田の後詰は城の向こう（北東・海の手前）の奥（far/tLazy）。南と東は田原湾（seaK）なので置かない。道・城・段の湧き所（−50〜105, 45〜−57）の上には置かない。?k781i03=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i03=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川は北東（城）へ・戸田は南西（来る今川）へ向く
  FUJIN.i03_tahara = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('thI1', '岡部元信の手', 0, -104, -28, 2, S, 'imagawa', '今川 道の北の野'),
    blkF('thT1', '戸田尭光の手', 1, -102, -56, 2, 0, 'oda', '戸田 道の北の野'),
    blkF('thI2', '天野景泰の手', 0, -24, -96, 2, S, 'imagawa', '今川 城の丘の北西の裾'),
    blkF('thT2', '田原の城兵', 1, -22, -124, 2, 0, 'oda', '戸田 城の丘の北西の裾'),
    blk('thI3', '太原雪斎の本陣', 0, -280, 150, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('thI4', '今川の後備え', 0, -250, -40, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('thT3', '戸田の後詰 北', 1, 30, -190, 2, FB, 'oda', '戸田 城の向こうの奥', { far: true, tLazy: true }),
    blk('thT4', '戸田の後詰 北東', 1, 100, -150, 2, FB, 'oda', '戸田 城の向こうの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドち（K781/K798 今川編 i04 第二次小豆坂）：表が無く、雪斎の手・朝比奈泰能の本隊・後ろの備と段の織田の兵だけで、坂道の左右・奥に両家の備が見えなかった。
//   布陣図（docs/fujin/i04_azukizaka2.md・fujin_sat_imagawa.py の i04：太原雪斎・朝比奈泰能・岡部元信・松井宗信×織田信秀・信広・信光）・
//   kaito の手本（imagawa15_spec 4「第二次小豆坂・前半の大型野戦」）どおり：坂道（−260,120 → −170,90 → −20,25 → 60,−30）の北の野で岡部元信の手が織田の外の手と、
//   南東の野で松井宗信の手が織田の南の手と初めから打ち合う（誰がどちらかは推）。今川の後備えは西の奥（来た道の後ろ）、
//   織田信秀の本隊と織田の後詰は坂の向こうの奥（far/tLazy）。本人の道・坂・本隊・伏せの陰・段の湧き所（−20〜100, 90〜−80）の上には置かない。?k781i04=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i04=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川は北東（坂の上）へ・織田は南西（来る今川）へ向く
  FUJIN.i04_azukizaka2 = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('az2I1', '岡部元信の手', 0, -112, -6, 2, S, 'imagawa', '今川 坂道の北の野'),
    blkF('az2O1', '織田の外の手', 1, -110, -34, 2, 0, 'oda', '織田 坂道の北の野'),
    blkF('az2I2', '松井宗信の手', 0, 70, 112, 2, S, 'imagawa', '今川 坂道の南東の野'),
    blkF('az2O2', '織田の南の手', 1, 72, 84, 2, 0, 'oda', '織田 坂道の南東の野'),
    blk('az2I3', '今川の後備え 西', 0, -290, 40, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('az2I4', '今川の後備え 西南', 0, -270, 190, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('az2O3', '織田信秀の本隊', 1, 150, -150, 2, FB, 'oda', '織田 坂の向こうの奥', { far: true, tLazy: true }),
    blk('az2O4', '織田の後詰', 1, 196, -40, 2, FB, 'oda', '織田 坂の向こうの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 今川編 i05 安城城）：表が無く、雪斎の先手・今川の本隊・後ろの備と段の織田の兵だけで、城を囲む左右・奥に両家の備が見えなかった。
//   布陣図（docs/fujin/i05_anjo.md・fujin_sat_imagawa.py の i05：太原雪斎・朝比奈泰能・岡部元信・松平の兵〔岡崎衆〕・本多忠高×織田信広・織田の城兵・平手の加勢〔来ず〕）・
//   kaito の手本（imagawa15_spec 5「①城を包囲 ②外の織田勢を退ける」）どおり：寄せの道（−260,120 → −170,90 → −50,30 → 40,−10）の北の野で朝比奈泰能の手が城の外の織田の手と、
//   城の南東の野で岡部元信の手が東の織田の手と初めから打ち合う（誰がどちらかは推）。松平の岡崎衆と今川の後備えは西の奥（来た道の後ろ）、
//   城の向こうの織田の兵は北と北東の奥（far/tLazy・深田の上）。道・城の曲輪（24〜80, −42〜6）・段の場所と湧き所（−50〜82, 100〜−42）の上には置かない。?k781i05=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i05=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川は北東（城）へ・織田は南西（寄せる今川）へ向く
  FUJIN.i05_anjo = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('anI1', '朝比奈泰能の手', 0, -100, -6, 2, S, 'imagawa', '今川 道の北の野'),
    blkF('anO1', '城の外の織田の手', 1, -98, -34, 2, 0, 'oda', '織田 道の北の野'),
    blkF('anI2', '岡部元信の手', 0, 104, 72, 2, S, 'imagawa', '今川 城の南東の野'),
    blkF('anO2', '東の織田の手', 1, 106, 44, 2, 0, 'oda', '織田 城の南東の野'),
    blk('anI3', '松平の岡崎衆', 0, -270, 190, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('anI4', '今川の後備え', 0, -290, 40, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('anO3', '織田の城兵 北', 1, 40, -130, 2, FB, 'oda', '織田 城の向こうの奥', { far: true, tLazy: true }),
    blk('anO4', '織田の城兵 北東', 1, 150, -90, 2, FB, 'oda', '織田 城の向こうの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 今川編 i06 福谷城）：表が無く、門の前の手・城の本隊・後ろの備と段の柴田の兵だけで、城の左右・奥に両家の備が見えなかった。
//   布陣図（docs/fujin/i06_fukaya.md・fujin_sat_imagawa.py の i06：酒井忠尚〔福谷城の加勢〕・松平の兵・今川の兵×柴田勝家・織田の先手・織田の兵）・
//   kaito の手本（imagawa15_spec 6「夜の林・城門・堀・櫓／城方が打って出て柴田を退ける」）どおり：道（−200,110 → −80,50 城 → −30,22 門 → 70,−30）の北西の野で
//   酒井忠尚の加勢が柴田の別手と、道の南東の田で今川の兵が織田の兵と初めから打ち合う（誰がどちらかは推）。松平の兵と今川の後詰は西の奥（城の後ろ）、
//   柴田の後備えと織田の兵は北東と東の奥（far/tLazy）。道・城（−80,50）・門・段の場所と湧き所（−64〜60, −30〜60）の上には置かない。?k781i06=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i06=0(&|$)/.test(location.search)) {
  const E = Math.PI / 2, W = -Math.PI / 2, FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川は東（柴田）へ・柴田は西（城）へ向く
  FUJIN.i06_fukaya = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('fkI1', '酒井忠尚の加勢', 0, -106, -52, 2, E, 'imagawa', '今川 道の北西の野'),
    blkF('fkO1', '柴田の別手', 1, -78, -52, 2, W, 'oda', '織田 道の北西の野'),
    blkF('fkI2', '今川の兵', 0, 40, 96, 2, E, 'imagawa', '今川 道の南東の田'),
    blkF('fkO2', '織田の兵', 1, 68, 96, 2, W, 'oda', '織田 道の南東の田'),
    blk('fkI3', '松平の兵', 0, -240, 60, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('fkI4', '今川の後詰', 0, -220, 170, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('fkO3', '柴田の後備え', 1, 150, -90, 2, FB, 'oda', '織田 北東の奥', { far: true, tLazy: true }),
    blk('fkO4', '織田の先手の残り', 1, 180, 10, 2, FB, 'oda', '織田 東の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 今川編 i07 寺部城）：表が無く、元康の手・今川の本隊・後ろの備と段の鈴木の兵だけで、道の左右・奥に両家の備が見えなかった。
//   布陣図（docs/fujin/i07_terabe.md・fujin_sat_imagawa.py の i07：松平元康・酒井正親・石川数正・鳥居元忠・大久保忠世・本多忠真×鈴木重辰・寺部の城兵・織田の加勢）・
//   kaito の手本（imagawa15_spec 7「田・城門・外郭／鈴木勢が打って出る」）どおり：道（−260,120 → −170,90 → −50,30 → 40,−10 城）の北西の野で
//   酒井正親の手が寺部の物見の手と、道の南東の田で石川数正の手が織田の加勢と初めから打ち合う（誰がどちらかは推）。鳥居元忠と大久保忠世の手は西の奥、
//   鈴木の後詰と織田の加勢の本手は北東と東の奥（far/tLazy）。道・城（20〜60, −26〜8）・本陣・段の場所と湧き所（−50〜92, −50〜40）の上には置かない。?k781i07=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i07=0(&|$)/.test(location.search)) {
  const E = Math.PI / 2, W = -Math.PI / 2, FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川は東（寺部）へ・鈴木と織田は西（元康）へ向く
  FUJIN.i07_terabe = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('trI1', '酒井正親の手', 0, -128, 0, 2, E, 'imagawa', '今川 道の北西の野'),
    blkF('trO1', '寺部の物見の手', 1, -100, 0, 2, W, 'oda', '鈴木 道の北西の野'),
    blkF('trI2', '石川数正の手', 0, -46, 104, 2, E, 'imagawa', '今川 道の南東の田'),
    blkF('trO2', '織田の加勢', 1, -18, 104, 2, W, 'oda', '織田 道の南東の田'),
    blk('trI3', '鳥居元忠の手', 0, -250, 40, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('trI4', '大久保忠世の手', 0, -240, 170, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('trO3', '鈴木の後詰', 1, 160, -100, 2, FB, 'oda', '鈴木 北東の奥', { far: true, tLazy: true }),
    blk('trO4', '織田の加勢の本手', 1, 180, 30, 2, FB, 'oda', '織田 東の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 今川編 i08 大高城の兵糧入れ）：表が無く、元康の手・米俵の列・後ろの備と段の織田の兵だけで、夜道の左右・奥に両家の備が見えなかった。
//   布陣図（docs/fujin/i08_otaka.md・fujin_sat_imagawa.py の i08：松平元康・酒井正親・石川数正・鳥居元忠・荷駄・鵜殿長照×佐久間盛重〔丸根〕・織田秀敏と飯尾定宗〔鷲津〕）・
//   kaito の手本（imagawa15_spec 8「丸根砦の物見を避ける・織田兵を静かに払う」）どおり：道（−280,150 → −200,120 → −40,40 → 100,−20 城）の北の野で
//   酒井正親の手が丸根の物見の手と、道の南の田で石川数正の手が鷲津から出た織田の手と初めから打ち合う（誰がどちらかは推）。鳥居元忠の手と荷駄の後ろの備は西の奥、
//   丸根砦の佐久間の兵と鷲津砦の織田秀敏の兵は北東と北の奥（far/tLazy）。道・城（66〜134, −54〜14）・本陣・段の場所と湧き所（−40〜134, −62〜40）の上には置かない。?k781i08=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i08=0(&|$)/.test(location.search)) {
  const E = Math.PI / 2, W = -Math.PI / 2, FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川（松平）は東（大高）へ・織田は西（元康）へ向く
  FUJIN.i08_otaka = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('otI1', '酒井正親の手', 0, -156, 30, 2, E, 'imagawa', '今川 道の北の野'),
    blkF('otO1', '丸根の物見の手', 1, -128, 30, 2, W, 'oda', '織田 道の北の野'),
    blkF('otI2', '石川数正の手', 0, -110, 132, 2, E, 'imagawa', '今川 道の南の田'),
    blkF('otO2', '鷲津から出た織田の手', 1, -82, 132, 2, W, 'oda', '織田 道の南の田'),
    blk('otI3', '鳥居元忠の手', 0, -270, 60, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('otI4', '荷駄の後ろの備', 0, -260, 200, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('otO3', '丸根砦の佐久間の兵', 1, 220, -140, 2, FB, 'oda', '織田 北東の奥', { far: true, tLazy: true }),
    blk('otO4', '鷲津砦の織田秀敏の兵', 1, 40, -190, 2, FB, 'oda', '織田 北の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 今川編 i09 丸根・鷲津砦）：表が無く、元康の手・本隊・朝比奈の手と段の砦の兵だけで、見渡した左右・奥に両家の備が見えなかった。
//   布陣図（docs/fujin/i09_marune.md・fujin_sat_imagawa.py の i09：松平元康・酒井正親・石川数正・本多忠真×佐久間盛重〔丸根〕・朝比奈泰朝・井伊直盛×織田秀敏・飯尾定宗〔鷲津〕）どおり：
//   丸根の西の野で酒井正親の手が丸根の柵の外の手と、南東の野で井伊直盛の手が鷲津から出た織田の手と初めから打ち合う（誰がどちらかは推）。本多忠真の手と今川の後備えは西と南西の奥、
//   中島砦と善照寺砦の織田の兵は北と北東の奥（far/tLazy）。丸根 (0,0)・鷲津 (170,−70)・段の場と湧き所（−40〜200, −110〜40）・朝比奈の手 (40,120) の上には置かない。?k781i09=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i09=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川（松平）は北東（砦）へ・織田は南西へ向く
  FUJIN.i09_marune = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('mrI1', '酒井正親の手', 0, -112, -36, 2, FA, 'imagawa', '今川 丸根の西の野'),
    blkF('mrO1', '丸根の柵の外の手', 1, -90, -58, 2, FB, 'oda', '織田 丸根の西の野'),
    blkF('mrI2', '井伊直盛の手', 0, 98, 74, 2, FA, 'imagawa', '今川 南東の野'),
    blkF('mrO2', '鷲津から出た織田の手', 1, 120, 52, 2, FB, 'oda', '織田 南東の野'),
    blk('mrI3', '本多忠真の手', 0, -250, 40, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('mrI4', '今川の後備え', 0, -200, 220, 2, FA, 'imagawa', '今川 南西の奥', { far: true, tLazy: true }),
    blk('mrO3', '中島砦の織田の兵', 1, 60, -215, 2, FB, 'oda', '織田 北の奥', { far: true, tLazy: true }),
    blk('mrO4', '善照寺砦の織田の兵', 1, 295, -165, 2, FB, 'oda', '織田 北東の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K781/K798 今川編 i11 刈谷城）：表が無く、岡部元信の先手・御首を守る列・後ろの備と段の水野の兵だけで、夜の帰り道の左右・奥に両家の備が見えなかった。
//   布陣図（docs/fujin/i11_kariya.md・fujin_sat_imagawa.py の i11：岡部元信・岡部の兵・義元の首を守る列×水野信近〔刈谷城〕・刈谷の城兵・水野信元〔緒川の後詰〕）・
//   kaito の手本（imagawa15_spec 11「④城外で水野勢と交戦・⑧緒川方面から後詰」）どおり：帰り道（−170,90 → −50,30 → 10,0 城下）の北の野で岡部の兵が刈谷の物見の手と、
//   道の南の田で今川の残兵が水野の足軽の手と初めから打ち合う（誰がどちらかは推）。鳴海から付いた今川の兵と荷駄の殿は西の奥、刈谷の城の北の水野の兵は北の奥、
//   緒川の水野信元の本手は東の奥（far/tLazy）。城（24〜90, −52〜6）・本陣・後ろの備・段の場所と湧き所（−40〜92, −52〜70）の上には置かない。?k781i11=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i11=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川（岡部）は北東（刈谷）へ・水野は南西へ向く
  FUJIN.i11_kariya = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('krI1', '岡部の兵', 0, -120, -2, 2, FA, 'imagawa', '今川 道の北の野'),
    blkF('krM1', '刈谷の物見の手', 1, -98, -24, 2, FB, 'mizuno', '水野 道の北の野'),
    blkF('krI2', '今川の残兵', 0, -86, 140, 2, FA, 'imagawa', '今川 道の南の田'),
    blkF('krM2', '水野の足軽の手', 1, -64, 118, 2, FB, 'mizuno', '水野 道の南の田'),
    blk('krI3', '鳴海から付いた今川の兵', 0, -270, 30, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('krI4', '荷駄の殿', 0, -260, 200, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
    blk('krM3', '刈谷の城の北の水野の兵', 1, 50, -200, 2, FB, 'mizuno', '水野 北の奥', { far: true, tLazy: true }),
    blk('krM4', '緒川の水野信元の本手', 1, 220, 80, 2, FB, 'mizuno', '水野 東の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドす（K781/K798 今川編 i12 牛久保城）：表が無く、門の前の手・城の本隊・後ろの備と段の松平の手だけで、城の左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/i12_ushikubo.md・fujin_sat_imagawa.py の i12：牧野成定・真木定安・牧野の兵・今川の兵〔牛久保城〕×松平元康・本多忠勝・酒井忠次・石川数正）
//   どおり：城（−85,52）の北の野で真木定安の手が石川数正の手と、豊川寄りの南東の野で今川の兵が本多忠勝の手と初めから打ち合う（誰がどちらかは推）。
//   松平元康の本隊と三河の国衆は北東の奥、牧野の兵の残りは城の後ろの西の奥（far/tLazy）。酒井忠次は段の旗本で出るので表に置かない。
//   城・門・内郭・橋・道・段の湧き所（x −120〜60・z −30〜96）から七十m 以上離す。座標は広げる前の物差し（下の wideFujin() が倍をかける）。?k781i12=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i12=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川（城方）は北東（松平の来る方）へ・松平は南西（城）へ向く
  FUJIN.i12_ushikubo = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('usI1', '真木定安の手', 0, -70, -96, 2, FA, 'imagawa', '今川 城の北の野'),
    blkF('usT1', '石川数正の手', 1, -48, -118, 2, FB, 'tokugawa', '松平 城の北の野'),
    blkF('usI2', '牛久保の今川の兵', 0, 40, 135, 2, FA, 'imagawa', '今川 豊川寄りの南東の野'),
    blkF('usT2', '本多忠勝の手', 1, 62, 113, 2, FB, 'tokugawa', '松平 豊川寄りの南東の野'),
    blk('usT3', '松平元康の本隊', 1, 190, -150, 2, FB, 'tokugawa', '松平 北東の奥', { far: true, tLazy: true }),
    blk('usT4', '松平に付いた三河の国衆', 1, 210, 20, 2, FB, 'tokugawa', '松平 東の奥', { far: true, tLazy: true }),
    blk('usI3', '牧野の兵の残り', 0, -250, 30, 2, FA, 'imagawa', '今川 城の後ろの西の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドさ（K781/K798 今川編 i13 曳馬城）：表が無く、朝比奈の先手・氏真の本隊・後ろの備と段の飯尾の手だけで、城攻めの左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/i13_hikuma.md・fujin_sat_imagawa.py の i13：今川氏真・朝比奈泰朝・三浦正俊・新野親矩・中野直由〔今川〕×飯尾連竜・曳馬の城兵・お田鶴の方〔曳馬城〕）
//   どおり：城（45,−15）の北の野で三浦正俊の手が打って出た曳馬の城兵と、南の湿地で新野親矩の手が飯尾の兵と初めから打ち合う（三浦・新野はこの攻めで討死＝史料。誰がどちらかは推）。
//   中野直由の手は北西の奥、飯尾の城兵の残りは城の後ろの東の奥、お田鶴の方の手は南東の奥（far/tLazy）。城・大手・和睦の陣（−10,15）・段の湧き所（城の周り 60m と国衆の (30,55)・(−50,−15)）の上には置かない。
//   座標は広げる前の物差しで書く（下の wideFujin() が WIDE_IDS の倍をかける）。?k781i13=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i13=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川（寄せ手）は北東（城）へ・飯尾は南西（寄せ手）へ向く
  FUJIN.i13_hikuma = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('hkI1', '三浦正俊の手', 0, -40, -95, 2, FA, 'imagawa', '今川 城の北の野'),
    blkF('hkE1', '打って出た曳馬の城兵', 1, -18, -117, 2, FB, 'imagawa', '飯尾 城の北の野'),
    blkF('hkI2', '新野親矩の手', 0, 0, 150, 2, FA, 'imagawa', '今川 南の湿地'),
    blkF('hkE2', '飯尾の兵', 1, 22, 128, 2, FB, 'imagawa', '飯尾 南の湿地'),
    blk('hkI3', '中野直由の手', 0, -200, -120, 2, FA, 'imagawa', '今川 北西の奥', { far: true, tLazy: true }),
    blk('hkE3', '曳馬の城兵の残り', 1, 240, -30, 2, FB, 'imagawa', '飯尾 城の後ろの東の奥', { far: true, tLazy: true }),
    blk('hkE4', 'お田鶴の方の手', 1, 200, 120, 2, FB, 'imagawa', '飯尾 南東の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドす（K781/K798 今川編 i14 薩埵峠）：表が無く、庵原の先手・氏真の本隊・後ろの備と段の武田の手だけで、峠の左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/i14_satta.md・fujin_sat_imagawa.py の i14：今川氏真・庵原忠胤・朝比奈信置・瀬名信輝・葛山氏元・三浦の兵×武田信玄・山県昌景・馬場信春・武田勝頼・内藤昌豊）
//   どおり：峠の道の北の谷で三浦の兵が馬場信春の手と、峠の向こうの南東の浜で今川の峠の番手が内藤昌豊の手と初めから打ち合う（誰がどちらかは推）。
//   武田勝頼の手は北東の奥、信玄の本隊は東の奥、寝返った朝比奈信置・瀬名信輝の手は北西の奥（武田の側に付いて今川の旗のまま）、氏真の旗本の残りは西の奥（far/tLazy）。
//   峠・本隊・後ろの備・道・段の湧き所（峠の周り・退く道・崖の道・麓の川端）から 35 以上（広げて 70m 以上）離した。座標は広げる前の物差し（wideFujin() が倍）。?k781i14=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i14=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川は北東（峠の向こうの武田）へ・武田は南西へ向く
  FUJIN.i14_satta = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('stI1', '三浦の兵', 0, -100, -40, 2, FA, 'imagawa', '今川 峠の道の北の谷'),
    blkF('stT1', '馬場信春の手', 1, -78, -62, 2, FB, 'takeda', '武田 峠の道の北の谷'),
    blkF('stI2', '今川の峠の番手', 0, 100, 95, 2, FA, 'imagawa', '今川 峠の向こうの南東の浜'),
    blkF('stT2', '内藤昌豊の手', 1, 122, 73, 2, FB, 'takeda', '武田 峠の向こうの南東の浜'),
    blk('stT3', '武田勝頼の手', 1, 150, -160, 2, FB, 'takeda', '武田 北東の奥', { far: true, tLazy: true }),
    blk('stT4', '武田信玄の本隊', 1, 240, -50, 2, FB, 'takeda', '武田 東の奥', { far: true, tLazy: true }),
    blk('stE1', '寝返った朝比奈・瀬名の手', 1, -230, -110, 2, FB, 'imagawa', '寝返り 北西の奥', { far: true, tLazy: true }),
    blk('stI3', '氏真の旗本の残り', 0, -300, 160, 2, FA, 'imagawa', '今川 西の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドさ（K781/K798 今川編 i15 掛川城）：表が無く、大手の手・氏真の本丸・後ろの備と段の徳川の手だけで、籠城の城の左右・奥に囲みの徳川の備が見えなかった。
//   布陣図（docs/fujin/i15_kakegawa.md・fujin_sat_imagawa.py の i15：今川氏真・朝比奈泰朝・日根野弘就〔掛川城〕×徳川家康・酒井忠次〔天王山〕・石川家成・本多忠勝・榊原康政・大須賀康高・久野宗能）
//   どおり：城（−85,52）から天王山（50,−30）への道の北の野で打って出た日根野弘就の手が石川家成の手と、道の南の野で今川の城兵の手が久野宗能の手と初めから打ち合う（誰がどちらかは推）。
//   本多忠勝・大須賀康高・榊原康政の囲みの手は北・北東・東の奥、今川の城兵の残りは城の後ろの西の奥（far/tLazy）。城・大手・古城・本丸・後ろの備・天王山・道・段の湧き所の上には置かない。
//   座標は広げる前の物差しで書く（下の wideFujin() が WIDE_IDS の倍をかける）。?k781i15=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781i15=0(&|$)/.test(location.search)) {
  const FA = (3 * Math.PI) / 4, FB = -Math.PI / 4;   // 今川（城方）は北東（天王山）へ・徳川は南西（城）へ向く
  FUJIN.i15_kakegawa = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('kkI1', '日根野弘就の手', 0, -50, -56, 2, FA, 'imagawa', '今川 道の北の野'),
    blkF('kkT1', '石川家成の手', 1, -28, -78, 2, FB, 'tokugawa', '徳川 道の北の野'),
    blkF('kkI2', '打って出た今川の城兵', 0, 16, 112, 2, FA, 'imagawa', '今川 道の南の野'),
    blkF('kkT2', '久野宗能の手', 1, 38, 90, 2, FB, 'tokugawa', '徳川 道の南の野'),
    blk('kkT3', '大須賀康高の手', 1, 20, -180, 2, FB, 'tokugawa', '徳川 北の奥', { far: true, tLazy: true }),
    blk('kkT4', '本多忠勝の手', 1, 170, -120, 2, FB, 'tokugawa', '徳川 北東の奥', { far: true, tLazy: true }),
    blk('kkT5', '榊原康政の手', 1, 190, 70, 2, FB, 'tokugawa', '徳川 東の奥', { far: true, tLazy: true }),
    blk('kkI3', '掛川の城兵の残り', 0, -230, 20, 2, FA, 'imagawa', '今川 城の後ろの西の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドり（K781/K798 島津編 s10 蒲生合戦）：表が無く、貴久の旗本・鉄砲衆・槍衆と段の蒲生の兵だけで、山道の左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/s10_kamou.md の「K711② 大きな地図の照らし」）どおり：山道（x≈0・z 70→−88）と林（−60,10・60,−10・半径30）の外、西と東の山裾で島津の外の手が
//   蒲生・菱刈の手と初めから打ち合い、島津の後備えは南（+z）の奥、菱刈の後詰は城の向こう（−z）の奥（far/tLazy）。段の湧き所（−4〜30, 24〜−62）の上には置かない。?k781s10=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s10=0(&|$)/.test(location.search)) {
  FUJIN.s10_kamou = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('kmS1', '島津の外の手 西', 0, -104, 34, 2, S, 'shimazu', '島津 西の山裾'),
    blkF('kmK1', '蒲生の手 西の山裾', 1, -102, 4, 2, 0, 'kamou', '蒲生 西の山裾'),
    blkF('kmS2', '島津の外の手 東', 0, 104, 30, 2, S, 'shimazu', '島津 東の山裾'),
    blkF('kmK2', '菱刈の手 東の山裾', 1, 102, 0, 1, 0, 'hishikari', '菱刈 東の山裾'),
    blk('kmS3', '島津の後備え 西', 0, -66, 124, 2, S, 'shimazu', '島津 南の奥', { far: true, tLazy: true }),
    blk('kmS4', '島津の後備え 東', 0, 72, 120, 2, S, 'shimazu', '島津 南の奥', { far: true, tLazy: true }),
    blk('kmK3', '菱刈の後詰 西', 1, -80, -132, 2, 0, 'hishikari', '菱刈 城の向こうの奥', { far: true, tLazy: true }),
    blk('kmK4', '菱刈の後詰 東', 1, 84, -136, 2, 0, 'hishikari', '菱刈 城の向こうの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドと（K781/K798 島津編 s07 泗川）：表が無く、旗本・鉄砲衆と段の明軍だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/s07_sacheon.md の「K711② 大きな地図の照らし」）どおり：城の前の道（x≈0・z −37→46）の外、西と東の野で島津の外の手が明の側の手と初めから打ち合い、
//   明・朝鮮の後備えは南の奥（far/tLazy）。伏兵（±49,−56）・段の湧き所（−4〜8,22〜58・はしご 32,12）の上には置かない。?k781s07=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781s07=0(&|$)/.test(location.search)) {
  FUJIN.s07_sacheon = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('scS1', '島津の外の手 西', 0, -96, -20, 2, 0, 'shimazu', '島津 西の野'),
    blkF('scM1', '明の側の手 西', 1, -94, 24, 2, S, 'ming', '明 西の野'),
    blkF('scS2', '島津の外の手 東', 0, 98, -18, 2, 0, 'shimazu', '島津 東の野'),
    blkF('scM2', '明の側の手 東', 1, 96, 26, 2, S, 'ming', '明 東の野'),
    blk('scM3', '明・朝鮮の後備え 西', 1, -80, 150, 2, S, 'ming', '明 南の奥', { far: true, tLazy: true }),
    blk('scM4', '明・朝鮮の後備え 東', 1, 84, 154, 2, S, 'ming', '明 南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（K781 伊達編 e01 相馬攻め）：表が無く、輝宗の旗本・政宗の手・鬼庭の手・鉄砲と段の相馬の手だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/e01_soma.md）どおり、伊達約3千・相馬約2千：川（x≈−30〜−42）の東の岸の北と南の野で、伊達の外の手が浅瀬を渡って来た相馬の手と戦の初めから打ち合う（誰がどちらかは推）。
//   相馬の後備えは川の西の奥（北西・南西。far/tLazy）。道（z≈0）・浅瀬 (20,4)・中洲 (−14,24)・逸り (−66,−26)・取って返し (−110,20)・砦 (−156,6)・林 (120,110)(−60,−140) の上には置かない。?k781e01=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781e01=0(&|$)/.test(location.search)) {
  FUJIN.e01_soma = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('smD1', '伊達の外の手 北', 0, 72, -62, 2, -S / 2, 'date', '伊達 川の東の北の野'),
    blkF('smN1', '相馬の渡った手 北', 1, 34, -60, 2, S / 2, 'ashina', '相馬 川の東の北の野'),
    blkF('smD2', '伊達の外の手 南', 0, 66, 66, 2, -S / 2, 'date', '伊達 川の東の南の野'),
    blkF('smN2', '相馬の渡った手 南', 1, 28, 64, 2, S / 2, 'ashina', '相馬 川の東の南の野'),
    blk('smN3', '相馬の後備え 北西', 1, -112, -74, 2, S / 2, 'ashina', '相馬 川の西の北の奥', { far: true, tLazy: true }),
    blk('smN4', '相馬の後備え 南西', 1, -150, 96, 2, S / 2, 'ashina', '相馬 川の西の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（K781 伊達編 e12 大崎合戦）：表が無く、政宗の旗本・成実の手・鉄砲と段の大崎の手だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/e12_osaki.md・date15_spec の「5 大崎合戦」）どおり、伊達約8千（留守政景・泉田重光が率いる）・大崎約1万：雪の街道（z≈0）の北と南の野で、
//   伊達の外の手が大崎の東の手と戦の初めから打ち合う（誰がどちらかは推）。大崎の後備えと義隆の旗本は川（x≈−30〜−45）の西の奥（far/tLazy）。
//   街道・中新田城 (6,−58)・深田 (14,−12)・黒川の所 (−24,26)・新沼城 (−112,10)・林 (70,60)(80,−60)・救いの兵の所 (64,−32) の上には置かない。?k781e12=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781e12=0(&|$)/.test(location.search)) {
  FUJIN.e12_osaki = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('osD1', '留守政景の手', 0, 128, -104, 2, -S / 2, 'date', '伊達 北の野'),
    blkF('osN1', '大崎の東の手 北', 1, 90, -102, 2, S / 2, 'ashina', '大崎 北の野'),
    blkF('osD2', '泉田重光の手', 0, 130, 96, 2, -S / 2, 'date', '伊達 南の野'),
    blkF('osN2', '大崎の東の手 南', 1, 92, 98, 2, S / 2, 'ashina', '大崎 南の野'),
    blk('osN3', '大崎の後備え 北西', 1, -150, -84, 2, S / 2, 'ashina', '大崎 川の西の北の奥', { far: true, tLazy: true }),
    blk('osN4', '大崎義隆の旗本の後備え 南西', 1, -160, 104, 2, S / 2, 'ashina', '大崎 川の西の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドち（K781/K798 伊達編 e02 小浜城）：表が無く、政宗の旗本・先鋒と段の二本松勢だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/e02_kobama.md）どおり、伊達6千・二本松3千：道（z≈20→−10）の北と南の野で、伊達の外の手が二本松の東の手と戦の初めから打ち合う（誰がどちらかは推）。
//   二本松の後備えは小浜城の南・宮森城の南西の奥（far/tLazy）。道・麓の林（50,10）・小浜城（−55,−66）・宮森城（−128,−40）の上には置かない。?k781e02=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781e02=0(&|$)/.test(location.search)) {
  FUJIN.e02_kobama = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('koD1', '伊達の外の手 北', 0, 150, -58, 2, -S / 2, 'date', '伊達 北の野'),
    blkF('koN1', '二本松の東の手 北', 1, 108, -60, 2, S / 2, 'ashina', '二本松 北の野'),
    blkF('koD2', '伊達の外の手 南', 0, 150, 84, 2, -S / 2, 'date', '伊達 南の野'),
    blkF('koN2', '二本松の東の手 南', 1, 108, 86, 2, S / 2, 'ashina', '二本松 南の野'),
    blk('koN3', '二本松の後備え 南', 1, -92, 78, 2, S / 2, 'ashina', '二本松 小浜城の南の奥', { far: true, tLazy: true }),
    blk('koN4', '二本松の後備え 西', 1, -188, 12, 2, S / 2, 'ashina', '二本松 宮森城の西の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドり（K781/K798 伊達編 e03 人取橋）：表が無く、政宗の旗本・鬼庭左月の殿と段の連合勢だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/e03_hitotoribashi.md）どおり、伊達7千・連合3万：瀬戸川（x≈0・幅9）の東の岸の北と南の野で、伊達の外の手が二階堂・蘆名の手と戦の初めから打ち合う（誰がどちらかは推）。
//   連合の後備えは川の西（須賀川の側）の奥（far/tLazy）。川・橋 (0,0)・街道・観音堂山の本陣 (52,0)・馬印 (28,0) の上には置かない。?k781e03=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781e03=0(&|$)/.test(location.search)) {
  FUJIN.e03_hitotoribashi = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('hbD1', '伊達の外の手 北', 0, 46, -84, 2, -S / 2, 'date', '伊達 北の野'),
    blkF('hbN1', '二階堂の手 北', 1, 18, -86, 2, S / 2, 'ashina', '二階堂 北の野'),
    blkF('hbD2', '伊達の外の手 南', 0, 46, 80, 2, -S / 2, 'date', '伊達 南の野'),
    blkF('hbN2', '蘆名の手 南', 1, 18, 82, 2, S / 2, 'ashina', '蘆名 南の野'),
    blk('hbN3', '佐竹の後備え 西', 1, -96, -6, 2, S / 2, 'satake', '佐竹 川の西の奥', { far: true, tLazy: true }),
    blk('hbN4', '石川・白河の後備え 北西', 1, -80, -90, 2, S / 2, 'satake', '石川・白河 川の西の北の奥', { far: true, tLazy: true }),
    blk('hbN5', '連合の後備え 南西', 1, -84, 84, 2, S / 2, 'ashina', '連合 川の西の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドぬ（K781/K798 伊達編 e04 郡山）：表が無く、政宗の旗本・先鋒・鉄砲と段の連合の寄せ手だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/e04_koriyama.md）どおり、伊達6千・連合3万：道（z≈0）の北と南の野で、伊達の外の手が佐竹・蘆名・相馬の手と戦の初めから打ち合う（誰がどちらかは推）。
//   連合の後備えは阿武隈川（x≈−35）の西の奥（far/tLazy）。川・道・陣 (30,0)・物見の河原 (0,−34)・山王館 (4,40)・窪田 (14,18)・東の林 (90,−100)・伊達の本陣 (110〜134,−12〜22) の上には置かない。?k781e04=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781e04=0(&|$)/.test(location.search)) {
  FUJIN.e04_koriyama = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('kyD1', '伊達の外の手 北', 0, 60, -66, 2, -S / 2, 'date', '伊達 北の野'),
    blkF('kyN1', '佐竹の手 北', 1, 20, -70, 2, S / 2, 'satake', '佐竹 北の野'),
    blkF('kyD2', '伊達の外の手 南', 0, 60, 70, 2, -S / 2, 'date', '伊達 南の野'),
    blkF('kyN2', '蘆名・相馬の手 南', 1, 20, 72, 2, S / 2, 'ashina', '蘆名・相馬 南の野'),
    blk('kyN3', '連合の後備え 北西', 1, -100, -56, 2, S / 2, 'satake', '連合 川の西の北の奥', { far: true, tLazy: true }),
    blk('kyN4', '連合の後備え 南西', 1, -100, 40, 2, S / 2, 'ashina', '連合 川の西の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドと（K781/K798 伊達編 e05 摺上原）：表が無く、政宗の旗本・先鋒・鉄砲と段の蘆名の寄せ手だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/e05_suriagehara.md）どおり、伊達約2万・蘆名約1万6千：台地（20,0）の北と南の野で、伊達の外の手が蘆名の手と戦の初めから打ち合う（誰がどちらかは推）。
//   蘆名の後備えは摺上川（x≈−145）の手前の奥（far/tLazy）。伊達の陣 (140〜162,−12〜20)・台地 (20,0)・向かい風の受け (92,6)・本隊 (−36,10)・川の手前 (−108,0)・橋 (−126,−22)・林 (200,150)(60,−150) の上には置かない。?k781e05=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781e05=0(&|$)/.test(location.search)) {
  FUJIN.e05_suriagehara = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('sgD1', '伊達の外の手 北', 0, 90, -72, 2, -S / 2, 'date', '伊達 北の野'),
    blkF('sgN1', '蘆名の手 北', 1, 44, -76, 2, S / 2, 'ashina', '蘆名 北の野'),
    blkF('sgD2', '伊達の外の手 南', 0, 90, 74, 2, -S / 2, 'date', '伊達 南の野'),
    blkF('sgN2', '蘆名の手 南', 1, 44, 78, 2, S / 2, 'ashina', '蘆名 南の野'),
    blk('sgN3', '蘆名の後備え 北西', 1, -100, -80, 2, S / 2, 'ashina', '蘆名 川の手前の北の奥', { far: true, tLazy: true }),
    blk('sgN4', '蘆名の後備え 南西', 1, -100, 56, 2, S / 2, 'ashina', '蘆名 川の手前の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドと（K781/K798 伊達編 e07 葛西・大崎一揆）：表が無く、政宗の旗本・片倉・成実・鉄砲と段の一揆の手だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/e07_kasai.md）どおり、伊達約3千・一揆約5千：村（40,0）の北と南の野で伊達の外の手が一揆の手と戦の初めから打ち合う（誰がどちらかは推）。
//   一揆の後詰は佐沼の南西・宮崎城の北東の奥（far/tLazy）。伊達の陣 (150,10)・村 (40,0)・柵 (-10,14)・宮崎城 (-80,-10)(-84,-52)・佐沼 (-146,4)・木村 (-126,-22)・林 (70,60)(70,-60) の上には置かない。?k781e07=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781e07=0(&|$)/.test(location.search)) {
  FUJIN.e07_kasai = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('ksD1', '伊達の外の手 北', 0, 112, -44, 2, -S / 2, 'date', '伊達 村の北の野'),
    blkF('ksN1', '一揆の手 北', 1, 66, -20, 2, S / 2, 'ashina', '一揆 村の北の野'),
    blkF('ksD2', '伊達の外の手 南', 0, 112, 40, 2, -S / 2, 'date', '伊達 村の南の野'),
    blkF('ksN2', '一揆の手 南', 1, 66, 30, 2, S / 2, 'ashina', '一揆 村の南の野'),
    blk('ksN3', '一揆の後詰 北', 1, -50, -96, 2, S / 2, 'ashina', '一揆 宮崎城の北東の奥', { far: true, tLazy: true }),
    blk('ksN4', '一揆の後詰 南', 1, -118, 72, 2, S / 2, 'ashina', '一揆 佐沼の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドと（K781/K798 伊達編 e11 小手森城）：表が無く、政宗の旗本・片倉・成実・鉄砲と段の城兵だけで、見渡した左右・奥に両軍の備が見えなかった。
//   布陣図（docs/fujin/e11_kogamori.md）どおり、伊達約8千・大内方約2千：伊達の本陣 (140,0) の北と南の野で伊達の外の手が大内の手と戦の初めから打ち合う（誰がどちらかは推）。
//   後詰（蘆名・二本松）は城の北西・南西の奥（far/tLazy）。城 (-78,0)・木戸 (10,10)・城下 (-36,-30)・林 (60,-60)(40,70) の上には置かない。?k781e11=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781e11=0(&|$)/.test(location.search)) {
  FUJIN.e11_kogamori = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('kgD1', '伊達の外の手 北', 0, 112, -48, 2, -S / 2, 'date', '伊達 北の野'),
    blkF('kgN1', '大内の手 北', 1, 84, -36, 2, S / 2, 'ashina', '大内 北の野'),
    blkF('kgD2', '伊達の外の手 南', 0, 112, 48, 2, -S / 2, 'date', '伊達 南の野'),
    blkF('kgN2', '大内の手 南', 1, 84, 42, 2, S / 2, 'ashina', '大内 南の野'),
    blk('kgN3', '蘆名の後詰 北西', 1, -60, -96, 2, S / 2, 'ashina', '蘆名 城の北西の奥', { far: true, tLazy: true }),
    blk('kgN4', '二本松の後詰 南西', 1, -110, 80, 2, S / 2, 'ashina', '二本松 城の南西の奥', { far: true, tLazy: true }),
  ] };
}
// 12/09 クラウドか（K781 伊達編 e08 朝鮮出兵）：表が無く、伊達の行列と見物の人垣だけで、布陣図（prototype/tools/fujin_sat_date.py の e08・
//   名護屋城の豊臣秀吉と、徳川家康・前田利家・上杉景勝の陣）の諸大名の兵がどこにも見えなかった（台詞の「他家の兵」「他家の大名」が見る相手が居ない）。
//   戦わない行列の場面（calm）なので、諸大名の備は味方の側で持ち場に立って道の方を向いて待つだけ（noEngage・波は無い）。道（z≒0〜10）・町の家並み・浜の幟・
//   人垣の上には置かない。名護屋城の豊臣の旗本は奥（far/tLazy）。座標は広げる前の物（WIDE_IDS の倍は fujin_layout の wideFujin が掛ける）。?k781e08=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k781e08=0(&|$)/.test(location.search)) {
  FUJIN.e08_korea = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blk('koM1', '前田利家の陣', 0, 8, -26, 2, 0, 'maeda', '前田 浜の陣（道の北）', { noEngage: true }),
    blk('koT1', '豊臣の番衆', 0, -52, -15, 2, 0, 'toyotomi', '豊臣 浜の幟の陣（道の北）', { noEngage: true }),
    blk('koI1', '徳川家康の陣', 0, -82, 24, 2, S, 'tokugawa', '徳川 道の南の野', { noEngage: true }),
    blk('koU1', '上杉景勝の陣', 0, -8, 36, 2, S, 'uesugi', '上杉 道の南の野', { noEngage: true }),
    blk('koH1', '豊臣秀吉の旗本', 0, -128, 44, 3, -S / 2 + S, 'toyotomi', '豊臣 名護屋城の下（奥）', { noEngage: true, far: true, tLazy: true }),
  ] };
}
// 12/27 K265（目の前の照らし b・01/02 K1683 で今の main へ当て直し）：刀根坂の携帯は台本の手（馬廻・柴田・羽柴）だけで本物の上限を越え、寄って来た朝倉の荷駄の守り・後備えが「地図にだけ居る」（開戦10秒の b 9）。
//   foeNear＝携帯で本人の 80m 内に来た敵の行は、本物が上限＋40 までなら立てる（足す兵は十数人・携帯の全体の上限 250 の内）。?k1227tz=0 で前
if (typeof location === 'undefined' || !/[?&]k1227tz=0(&|$)/.test(location.search)) FUJIN.tonezaka = { ...FUJIN.tonezaka, foeNear: true };
FUJIN.e10_domyoji = FUJIN.k13_domyoji;   // K661 伊達編 道明寺（b_e10_domyoji.js）：伊達は徳川方＝徳川編と同じ側。表の備も同じ所・同じ数（side はそのまま）
FUJIN.i10_okehazama = { ...FUJIN.okehazama, rows: FUJIN.okehazama.rows.map((r) => ({ ...r, side: 1 - (r.side || 0) })) };   // K661 今川編 桶狭間（b_i10_okehazama.js が元の戦を丸ごと呼び側を入れ替える：行の side は team。織田の塊は 1・今川の塊は 0）
FUJIN.c15_yao = { ...FUJIN.k14_yao_wakae, rows: FUJIN.k14_yao_wakae.rows.map((r) => ({ ...r, side: 1 - (r.side || 0) })) };   // K661：長宗我部編 八尾（b_c15_yao.js が k14 の setup を丸ごと呼び側を入れ替える）＝備は同じ・側だけ入れ替え
FUJIN.c06_ichinomiya = { ...FUJIN.t05_ichinomiya, rows: FUJIN.t05_ichinomiya.rows.map((r) => ({ ...r, side: 1 - (r.side || 0), ...(r._icA ? { fixedPos: false } : {}) })) };   // K661：長宗我部編 一宮城（b_c06_ichinomiya.js が豊臣編の布陣を側を入れ替えて置く）＝備は同じ・側だけ入れ替え
FUJIN.h08_hachioji = { ...FUJIN.t11_hachioji, rows: FUJIN.t11_hachioji.rows.map((r) => ({ ...r, side: 1 - (r.side || 0) })) };   // K661：北条編 八王子城（b_h08_hachioji.js が豊臣編の布陣を側を入れ替えて置く）
// 12/26 K1226SZ（fujin_light.js・?k1226sz=1 の時だけ読む）：島津の寄せの後ろの塊は、軽い描きの予算の外でも描く
for (const r of FUJIN.t08_nejirozaka.rows) if (r.key.startsWith('nzS')) r.k1226sz = true;
FUJIN.s06_nejirozaka = { ...FUJIN.t08_nejirozaka, rows: FUJIN.t08_nejirozaka.rows.map((r) => ({ ...r, side: 1 - (r.side || 0) })) };   // K661：島津編 根白坂（b_s06_nejirozaka.js が豊臣編の布陣を側を入れ替えて置く）
FUJIN.m14_tottori = { ...FUJIN.tottori, rows: FUJIN.tottori.rows.map((r) => ({ ...r, side: 1 - (r.side || 0) })) };   // K661：毛利家編 鳥取城救援（b_m14_tottori.js が織田家編の鳥取の布陣を側を入れ替えて置く）＝備は同じ・側だけ入れ替え
FUJIN.h15_yamanaka = { ...FUJIN.t09_yamanaka, rows: FUJIN.t09_yamanaka.rows.map((r) => ({ ...r, side: 1 - (r.side || 0) })) };   // K661：北条編 山中城（b_h15_yamanaka.js が豊臣編の布陣を側を入れ替えて置く）
FUJIN.s05_hetsugi = { ...FUJIN.t06_hetsugi, cross: undefined, noAttach: [0], rows: FUJIN.t06_hetsugi.rows.map((r) => ({ ...r, side: 1 - (r.side || 0), moves: undefined })) };   // K661：島津家編 戸次川（b_s05_hetsugi.js が豊臣編の布陣を側を入れ替えて置く）。段ごとの行き先（moves・渡り）は豊臣編の段の番号で動くので外し、持ち場で待つ
// 11/22 クラウド 上杉編 u13（K563「兵数が要件書の 8,000vs7,000 より少ない」・開戦60秒の本物 96vs28）：景勝方（春日山の本人の陣の後ろと両脇・北＝−z）と景虎方（府内へ向かう南の野）に家ごとの塊（一塊44人）を足す。
//   春日山城（−110,−145）・本丸の下（10,−110）・本人の道（x −8〜8）は空ける。景虎方は寄る敵と打ち合う（blkF）。表を足したぶん戦の上限は fujinRealN が見る
FUJIN.u13_otate = { withEmpty: true, keep: true, idleFar: true, noboriAll: true, rows: [
  blkF('otA1', '景勝方の備 1', 0, -75, -185, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA2', '景勝方の備 2', 0, -35, -185, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA3', '景勝方の備 3', 0, 35, -185, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA4', '景勝方の備 4', 0, 75, -185, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA5', '景勝方の備 5', 0, -75, -210, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA6', '景勝方の備 6', 0, -35, -210, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA7', '景勝方の備 7', 0, 35, -210, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA8', '景勝方の備 8', 0, 75, -210, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA9', '景勝方の備 9', 0, -35, -232, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA10', '景勝方の備 10', 0, 35, -232, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA11', '景勝方の備 11', 0, -60, -150, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA12', '景勝方の備 12', 0, 60, -150, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA13', '景勝方の備 13', 0, 95, -150, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA14', '景勝方の備 14', 0, -60, -130, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otA15', '景勝方の備 15', 0, 60, -130, 3, 0, 'uesugi', '景勝方 春日山'),
  blkF('otB1', '景虎方の備 1', 1, -80, -75, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB2', '景虎方の備 2', 1, -40, -75, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB3', '景虎方の備 3', 1, 0, -75, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB4', '景虎方の備 4', 1, 40, -75, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB5', '景虎方の備 5', 1, 80, -75, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB6', '景虎方の備 6', 1, -80, -45, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB7', '景虎方の備 7', 1, -40, -45, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB8', '景虎方の備 8', 1, 0, -45, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB9', '景虎方の備 9', 1, 40, -45, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB10', '景虎方の備 10', 1, 80, -45, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB11', '景虎方の備 11', 1, -60, -15, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB12', '景虎方の備 12', 1, -20, -15, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB13', '景虎方の備 13', 1, 20, -15, 3, S, 'hojo', '景虎方 府内'),
  blkF('otB14', '景虎方の備 14', 1, 60, -15, 3, S, 'hojo', '景虎方 府内'),
] };
FUJIN.x15_sanada = { ...FUJIN.k15_tennoji_okayama, withEmpty: true, keep: true, idleFar: true, rows: [...FUJIN.k15_tennoji_okayama.rows,
  blk('sjT1', '七手組の一', 1, -130, -62, 3, 0, 'toyotomi', '豊臣 毛利の北'),
  blk('sjT2', '七手組の二', 1, -78, -84, 3, 0, 'toyotomi', '豊臣 毛利の北'),
  blk('sjT3', '大野治長の備', 1, -28, -96, 3, 0, 'toyotomi', '豊臣 毛利の北'),
  blk('sjT4', '大野治房の備', 1, 24, -56, 3, 0, 'toyotomi', '豊臣 毛利の北'),
  blk('sjT5', '真田の後備え', 1, -100, -128, 3, 0, 'sanada', '豊臣 毛利の北'),
] };
// 12/07 クラウドを（K781/K798 北条編 h01 河越夜戦）：布陣図（docs/fujin/h01_kawagoe.md・連合の陣は城の北＝−z）どおり、見渡した左右・奥に本物の備を置く。
//   連合（side 1・南向き=S）：扇谷の陣(10,-60)の左右に山内(92,-84)・古河公方(-82,-98)・難波田の殿(66,-66)・奥の後備え。北条（side 0・北向き=0）：氏康の後詰（南 z120〜140）の左右。
//   本人の道（x −8〜8）・門(0,20)・櫓台(-70,30)・川(z 90〜98)は空ける
FUJIN.h01_kawagoe = { withEmpty: true, keep: true, idleFar: true, rows: [
  blkF('kgA1', '山内上杉の備 一', 1, 92, -84, 3, 0, 'uesugi', '山内上杉'),
  blkF('kgA2', '山内上杉の備 二', 1, 122, -64, 3, 0, 'uesugi', '山内上杉'),
  blkF('kgA3', '山内上杉の備 三', 1, 92, -118, 3, 0, 'uesugi', '山内上杉'),
  blkF('kgA4', '難波田憲重の殿', 1, 56, -66, 3, 0, 'uesugi', '山内上杉'),
  blkF('kgB1', '古河公方の備 一', 1, -82, -98, 3, 0, 'uesugi', '古河公方'),
  blkF('kgB2', '古河公方の備 二', 1, -120, -70, 3, 0, 'uesugi', '古河公方'),
  blkF('kgB3', '古河公方の備 三', 1, -82, -132, 3, 0, 'uesugi', '古河公方'),
  blkF('kgB4', '古河公方の備 四', 1, -125, -112, 3, 0, 'uesugi', '古河公方'),
  blkF('kgC1', '扇谷上杉の備 一', 1, 36, -92, 3, 0, 'uesugi', '扇谷上杉'),
  blkF('kgC2', '扇谷上杉の備 二', 1, -36, -92, 3, 0, 'uesugi', '扇谷上杉'),
  blkF('kgC3', '連合の後備え', 1, 10, -125, 3, 0, 'uesugi', '連合 本陣の奥'),
  blkF('kgC4', '連合の後備え', 1, 60, -135, 3, 0, 'uesugi', '連合 本陣の奥'),
  blkF('kgC5', '連合の後備え', 1, -50, -140, 3, 0, 'uesugi', '連合 本陣の奥'),
  blkF('kgH1', '氏康の後詰 左', 0, -56, 128, 3, S, 'hojo', '北条 後詰'),
  blkF('kgH2', '氏康の後詰 右', 0, 56, 128, 3, S, 'hojo', '北条 後詰'),
  blkF('kgH3', '北条の後備え', 0, -90, 150, 3, S, 'hojo', '北条 後詰'),
  blkF('kgH4', '北条の後備え', 0, 90, 150, 3, S, 'hojo', '北条 後詰'),
] };
// 12/07 クラウドを（K781/K798 北条編 h03 第二次国府台）：布陣図（docs/fujin/h03_kokufudai.md・本人 0,150 は南・江戸川の岸 z104・里見の陣 20,20・台 0,-40）どおり、
//   見渡した左右・奥に本物の備を置く。里見（side 1・向き 0）は台の左右と奥に、北条（side 0・向き S）は綱成の回り込みの別働（東の奥）と氏康の後備えを本人の左右後ろに。
//   本人の道（x −8〜8）・岸(0,104)・陣(20,20)・台(0,-40)・林(80,-30)は空ける。?k781h03=0 で前
if (typeof location === 'undefined' || !/[?&]k781h03=0(&|$)/.test(location.search)) {
  FUJIN.h03_kokufudai = { withEmpty: true, keep: true, idleFar: true, rows: [
    blkF('kfS1', '里見の備 西の台', 1, -86, 10, 3, 0, 'maru', '里見 台の西'),
    blkF('kfS2', '里見の備 東の台', 1, 100, 6, 3, 0, 'maru', '里見 台の東'),
    blkF('kfS3', '太田資正の備', 1, -60, -64, 3, 0, 'maru', '里見 台の奥'),
    blkF('kfS4', '正木信茂の備', 1, 52, -86, 3, 0, 'maru', '里見 台の奥'),
    blkF('kfS5', '里見の後備え', 1, 0, -118, 3, 0, 'maru', '里見 台の奥'),
    blkF('kfH1', '北条氏康の後詰 左', 0, -66, 150, 3, S, 'hojo', '北条 後詰'),
    blkF('kfH2', '北条氏康の後詰 右', 0, 66, 150, 3, S, 'hojo', '北条 後詰'),
    blkF('kfH3', '北条綱成の別働', 0, 120, 70, 3, S, 'hojo', '北条 回り込み'),
    blkF('kfH4', '北条の後備え', 0, -110, 120, 3, S, 'hojo', '北条 後詰'),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 上杉編 u01 布施「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u01 は軽い型で表が無く、
//   本人の周りの景虎の旗本・村上の手・先手・鉄砲衆と段の武田の寄せ手しかいなかった（翼の def.sayu は K794 で既定は切ってある）。布施の野の左右にも奥にも誰も見えなかった。
//   布陣図（prototype/tools/fujin_sat_uesugi.py の u01・docs/fujin/u01_fuse.md・『高白斎記』）どおりに：犀川を越えた布施の野の西では高梨政頼の手が飯富虎昌の手と、
//   東では柿崎景家の手が甘利昌忠の手と、戦の初めから斬り合う（寄れば打ち合う blkF。どの将が西・東かは推）。越後の後備え（宇佐美定満・本庄実乃）は犀川の南の奥、
//   武田の原昌胤の手は八幡の北西の奥、晴信の旗本は塩田の方（北東の奥）で待つ（far/tLazy。晴信は籠もって出ない）。
//   座標は u01 の置き場（出陣 0,−130・犀川 z−80・向こう岸 4,−60・布施 −6,−6・畦 10,26・八幡 34,86・荒砥 76,122・青木島 20,40）にそろえ、本人の道の 55m 内に備は置かない。?k781u01=0 で前
if (typeof location === 'undefined' || !/[?&]k781u01=0(&|$)/.test(location.search)) {
  FUJIN.u01_fuse = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('fsU1', '高梨政頼の手', 0, -100, -36, 1, 0, 'uesugi', '長尾 布施の野の西'),
    blkF('fsT1', '飯富虎昌の手', 1, -100, -12, 1, S, 'takeda', '武田 布施の野の西'),
    blkF('fsU2', '柿崎景家の手', 0, 104, -30, 1, 0, 'uesugi', '長尾 布施の野の東'),
    blkF('fsT2', '甘利昌忠の手', 1, 104, -6, 1, S, 'takeda', '武田 布施の野の東'),
    blk('fsU3', '宇佐美定満の後備え', 0, -110, -150, 2, 0, 'uesugi', '長尾 犀川の南の奥', { far: true, tLazy: true }),
    blk('fsU4', '本庄実乃の後備え', 0, 110, -150, 2, 0, 'uesugi', '長尾 犀川の南の奥', { far: true, tLazy: true }),
    blk('fsT3', '原昌胤の手', 1, -110, 140, 2, S, 'takeda', '武田 八幡の北西の奥', { far: true, tLazy: true }),
    blk('fsT4', '武田晴信の旗本', 1, 150, 175, 2, S, 'takeda', '武田 塩田の方の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 上杉編 u02 犀川「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u02 は軽い型で表が無く、
//   本人の周りの景虎の旗本・先手・鉄砲・弓と段の武田の寄せ手しかいなかった（る の def.sayu は K794 で既定は切ってある）。犀川の左右にも奥にも誰も見えなかった。
//   布陣図（prototype/tools/fujin_sat_uesugi.py の u02・docs/fujin/u02_saigawa.md・uesugi15_spec の「2 犀川の戦い」）どおりに：七月十九日の犀川の小競り合いを、
//   本人の渡る浅瀬の西では村上義清の手が内藤昌豊の手と、東では柿崎景家の手が馬場信春の手と、川を挟んで戦の初めから斬り合う（寄れば打ち合う blkF。どの将が西・東かは推）。
//   越後の直江景綱・本庄実乃の備は善光寺の南の奥、武田の栗田永寿の城兵は旭山（西の丘）の奥、飯富虎昌の手は北東の奥、晴信の旗本は大塚（北の奥）で待つ（far/tLazy）。
//   座標は u02 の置き場（出陣 20,−140・犀川 z−44・物見の岸 10,−66・北の岸 −20,−18・陣 20,−110・旭山の裾 −60,0・葛山 −40,22）にそろえ、本人の道と段の敵の出所の 100m 内に打ち合う備は置かない（初め 104 に置いたら夜討ちの敵が柿崎の手へ流れ、段が討0で詰まった）。?k781u02=0 で前
if (typeof location === 'undefined' || !/[?&]k781u02=0(&|$)/.test(location.search)) {
  FUJIN.u02_saigawa = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('sgU1', '村上義清の手', 0, -170, -58, 1, 0, 'uesugi', '長尾 犀川の西の浅瀬'),
    blkF('sgT1', '内藤昌豊の手', 1, -170, -32, 1, S, 'takeda', '武田 犀川の西の浅瀬'),
    blkF('sgU2', '柿崎景家の手', 0, 160, -64, 1, 0, 'uesugi', '長尾 犀川の東の浅瀬'),
    blkF('sgT2', '馬場信春の手', 1, 160, -38, 1, S, 'takeda', '武田 犀川の東の浅瀬'),
    blk('sgU3', '直江景綱の備', 0, -100, -200, 2, 0, 'uesugi', '長尾 善光寺の南の奥', { far: true, tLazy: true }),
    blk('sgU4', '本庄実乃の備', 0, 120, -190, 2, 0, 'uesugi', '長尾 善光寺の南の奥', { far: true, tLazy: true }),
    blk('sgT3', '栗田永寿の城兵', 1, -150, 60, 2, S, 'takeda', '武田 旭山の奥', { far: true, tLazy: true }),
    blk('sgT4', '飯富虎昌の手', 1, 140, 100, 2, S, 'takeda', '武田 北東の奥', { far: true, tLazy: true }),
    blk('sgT5', '武田晴信の旗本', 1, 30, 180, 2, S, 'takeda', '武田 大塚の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 上杉編 u03 上野原「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u03 は軽い型で表が無く、
//   本人の周りの景虎の旗本・先手・鉄砲と段の武田の寄せ手しかいなかった（を の def.sayu は K794 で既定は切ってある）。葛山から上野原の左右にも奥にも誰も見えなかった。
//   布陣図（prototype/tools/fujin_sat_uesugi.py の u03・docs/fujin/u03_uenohara.md・uesugi15_spec の「3 上野原の戦い」）どおりに：八月の上野原の戦いを、
//   旭山の北西の谷では色部勝長の手が甘利昌忠の手と、上野原の南東の丘の裾では高梨政頼の手が真田幸隆の手と、戦の初めから斬り合う（寄れば打ち合う blkF。どの将が西・東かは推）。
//   越後の柿崎景家・斎藤朝信の備は善光寺の北の奥（浅川の南）、武田の小山田信茂の手は北西の奥、高坂昌信の手は北東の尾根の奥で待つ（far/tLazy。晴信は決戦を避けたので旗本は置かない）。
//   座標は u03 の置き場（出陣 −10,−140・葛山の麓 −70,−70・旭山 −70,−14・道 −20,−20・上野原 20,30・尾根の口 60,96・峠口 96,140）にそろえ、
//   本人の道と段の敵の出所（谷の手 −100,16・脇の槍 50,34 ほか）の 100m 内に打ち合う備は置かない。?k781u03=0 で前
if (typeof location === 'undefined' || !/[?&]k781u03=0(&|$)/.test(location.search)) {
  FUJIN.u03_uenohara = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('unU1', '色部勝長の手', 0, -190, 84, 1, 0, 'uesugi', '長尾 旭山の北西の谷'),
    blkF('unT1', '甘利昌忠の手', 1, -190, 110, 1, S, 'takeda', '武田 旭山の北西の谷'),
    blkF('unU2', '高梨政頼の手', 0, 145, -58, 1, 0, 'uesugi', '長尾 上野原の南東の裾'),
    blkF('unT2', '真田幸隆の手', 1, 145, -32, 1, S, 'takeda', '武田 上野原の南東の裾'),
    blk('unU3', '柿崎景家の備', 0, -110, -200, 2, 0, 'uesugi', '長尾 善光寺の北の奥', { far: true, tLazy: true }),
    blk('unU4', '斎藤朝信の備', 0, 100, -200, 2, 0, 'uesugi', '長尾 善光寺の北の奥', { far: true, tLazy: true }),
    blk('unT3', '小山田信茂の手', 1, -70, 180, 2, S, 'takeda', '武田 北西の奥', { far: true, tLazy: true }),
    blk('unT4', '高坂昌信の手', 1, 185, 115, 2, S, 'takeda', '武田 北東の尾根の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 上杉編 u04 小田原「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u04 は軽い型で表が無く、
//   本人の周りの景虎の旗本・関東の諸将の手・先手・鉄砲（h02 と同じ表）と段の北条の兵、南の遠景の描いた旗しかいなかった（い の def.sayu は K794 で既定は切ってある）。
//   城下の左右にも、酒匂川の向こうの陣にも、城の脇にも動く本物の備が見えなかった。
//   布陣図（prototype/tools/fujin_sat_uesugi.py の u04・docs/fujin/u04_odawara.md・uesugi15_spec の「4 小田原城の戦い」④⑤「城下周辺で北条勢と戦う・城側が打って出る」）どおりに：
//   城下の西では成田長泰の手が打って出た松田憲秀の手と、城下の東では佐竹義昭の手が大道寺政繁の手と、戦の初めから斬り合う（寄れば打ち合う blkF。どの将が西・東かは推）。
//   上杉方の長尾政景・柿崎景家の備は酒匂川の南の陣（描いた関東の旗の前）、北条の北条幻庵・北条綱成の手は城の西と東の脇の奥で待つ（far/tLazy。氏康は籠城して出ないので置かない）。
//   座標は u04 の置き場（出陣 0,−150・酒匂川の物見 −30,−80・城下の口 10,−20・蓮池門 20,40・城下の陣 −10,−50・退く道 −40,−108・城は z 60〜150）にそろえ、
//   本人の道と段の敵の出所（騎馬 −66,−94・門の脇 −20,50・門 42,40 ほか）の 100m 内に打ち合う備は置かない。?k781u04=0 で前
if (typeof location === 'undefined' || !/[?&]k781u04=0(&|$)/.test(location.search)) {
  FUJIN.u04_odawara = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('uoU1', '成田長泰の手', 0, -175, -20, 1, 0, 'uesugi', '長尾 城下の西'),
    blkF('uoH1', '松田憲秀の手', 1, -175, 6, 1, S, 'hojo', '北条 城下の西'),
    blkF('uoU2', '佐竹義昭の手', 0, 165, -30, 1, 0, 'uesugi', '長尾 城下の東'),
    blkF('uoH2', '大道寺政繁の手', 1, 165, -4, 1, S, 'hojo', '北条 城下の東'),
    blk('uoU3', '長尾政景の備', 0, -140, -125, 2, 0, 'uesugi', '長尾 酒匂川の南の陣', { far: true, tLazy: true }),
    blk('uoU4', '柿崎景家の備', 0, 140, -125, 2, 0, 'uesugi', '長尾 酒匂川の南の陣', { far: true, tLazy: true }),
    blk('uoH3', '北条幻庵の手', 1, -160, 120, 2, S, 'hojo', '北条 城の西の脇の奥', { far: true, tLazy: true }),
    blk('uoH4', '北条綱成の手', 1, 150, 120, 2, S, 'hojo', '北条 城の東の脇の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドり（K781/K798 北条編 h02 小田原城攻め）：h02 は u04 と同じ戦を立場を替えた戦（K661）。u04 の表（FUJIN.u04_odawara）の両軍を入れ替え、
//   城下の西・東で北条の手（松田・大道寺）が上杉の手（成田・佐竹）と戦の初めから打ち合い、酒匂川の南の陣（長尾政景・柿崎景家）と城の脇の奥（幻庵・綱成）が見渡して見える。?k781h02=0 で前
if (typeof location === 'undefined' || !/[?&]k781h02=0(&|$)/.test(location.search)) {
  FUJIN.h02_odawara_k = { ...FUJIN.u04_odawara, rows: FUJIN.u04_odawara.rows.map((r) => ({ ...r, key: r.key.replace(/^uo/, 'ho'), side: 1 - (r.side || 0) })) };
}
// 12/08 クラウドを（K781/K798 北条編 h04 小田原城攻め〔武田信玄〕）：h04 は h02 と同じ戦場・同じ置き場（本人 20,52・蓮池門 20,44・狼煙台 112,30・城下の口 10,−20）で相手が武田。
//   h02 の表（FUJIN.u04_odawara を入れ替えた物）と同じ並びで、城下の西で松田憲秀の手が山県昌景の手と、東で大道寺政繁の手が馬場信春の手と戦の初めから打ち合い、
//   武田の内藤昌豊・小幡信貞の備は酒匂川の南の陣（描いた旗の前）、北条の幻庵・氏繁の手は城の脇の奥で待つ（far/tLazy。どの将が西・東かは推。氏繁は綱成の子で籠城の衆とした推）。?k781h04=0 で前
if (typeof location === 'undefined' || !/[?&]k781h04=0(&|$)/.test(location.search)) {
  FUJIN.h04_odawara_t = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('htH1', '松田憲秀の手', 0, -175, 6, 1, S, 'hojo', '北条 城下の西'),
    blkF('htT1', '山県昌景の手', 1, -175, -20, 1, 0, 'takeda', '武田 城下の西'),
    blkF('htH2', '大道寺政繁の手', 0, 165, -4, 1, S, 'hojo', '北条 城下の東'),
    blkF('htT2', '馬場信春の手', 1, 165, -30, 1, 0, 'takeda', '武田 城下の東'),
    blk('htT3', '内藤昌豊の備', 1, -140, -125, 2, 0, 'takeda', '武田 酒匂川の南の陣', { far: true, tLazy: true }),
    blk('htT4', '小幡信貞の備', 1, 140, -125, 2, 0, 'takeda', '武田 酒匂川の南の陣', { far: true, tLazy: true }),
    blk('htH3', '北条幻庵の手', 0, -160, 120, 2, S, 'hojo', '北条 城の西の脇の奥', { far: true, tLazy: true }),
    blk('htH4', '北条氏繁の手', 0, 150, 120, 2, S, 'hojo', '北条 城の東の脇の奥', { far: true, tLazy: true }),
  ] };
}
// 12/07 クラウドか（Opus・K781/K798 上杉編 u05 八幡原「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u05 は軽い型で表が無く、
//   本人の周りの政虎の旗本・柿崎の手・先手・鉄砲と段の武田の寄せ手しかいなかった（り の def.sayu は K794 で既定は切ってある）。霧の晴れた八幡原の左右にも奥にも誰も見えなかった。
//   布陣図（fujin_sat_more.py の DERIVE＝武田編 d01 の図を左右入れ替え・docs/fujin/u05_hachimanbara.md・『甲陽軍鑑』）どおりに、d01 の FUJIN.d01_kawanakajima と同じ将を両軍入れ替えて：
//   八幡原の西（犀川の手前）では村上義清の手が武田の鶴翼の右の内藤昌豊の手と、東では中条藤資の手が諸角虎定の手と、高梨政頼の手が武田義信の手と、戦の初めから斬り合う
//   （車懸りの上杉の先手と鶴翼の両翼。寄れば打ち合う blkF。どの将が西・東かは推）。武田の穴山信君・原昌胤の備は八幡社の本陣の奥、越後の宇佐美定満の後備え・
//   直江景綱の小荷駄は千曲川の南（妻女山の側）の奥で待つ（far/tLazy）。座標は u05 の置き場（陣 −40,−168・雨宮の渡し 4,−86・霧の先手 −10,−20・信繁 30,30・
//   本陣 10,90・甘粕の殿 16,−66・犀川の渡り −76,96・犀川 x−92〜−135）にそろえ、本人の道（退き道の斜めも）と段の敵の出所の 90m 内に打ち合う備は置かない。?k781u05=0 で前
if (typeof location === 'undefined' || !/[?&]k781u05=0(&|$)/.test(location.search)) {
  FUJIN.u05_hachimanbara = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('hmU1', '村上義清の手', 0, -100, -70, 1, 0, 'uesugi', '上杉 八幡原の西'),
    blkF('hmT1', '内藤昌豊の手', 1, -100, -46, 1, S, 'takeda', '武田 鶴翼の右'),
    blkF('hmU2', '中条藤資の手', 0, 145, 4, 1, 0, 'uesugi', '上杉 八幡原の東'),
    blkF('hmT2', '諸角虎定の手', 1, 145, 30, 1, S, 'takeda', '武田 鶴翼の左'),
    blkF('hmU3', '高梨政頼の手', 0, 165, -44, 1, 0, 'uesugi', '上杉 八幡原の東'),
    blkF('hmT3', '武田義信の手', 1, 165, -18, 1, S, 'takeda', '武田 鶴翼の左'),
    blk('hmT4', '穴山信君の備', 1, -40, 178, 2, S, 'takeda', '武田 本陣の奥', { far: true, tLazy: true }),
    blk('hmT5', '原昌胤の備', 1, 90, 150, 2, S, 'takeda', '武田 本陣の奥', { far: true, tLazy: true }),
    blk('hmU4', '宇佐美定満の後備え', 0, 110, -160, 2, 0, 'uesugi', '上杉 千曲川の南の奥', { far: true, tLazy: true }),
    blk('hmU5', '直江景綱の小荷駄', 0, -110, -150, 2, 0, 'uesugi', '上杉 千曲川の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781/K798 上杉編 u06 生野山「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u06 は軽い型で表が無く、
//   本人の周りの関東国人・太田資正・政虎の旗本と段の北条の寄せ手しかいなかった（ぬ の def.sayu は K794 で既定は切ってある）。生野山の左右にも奥にも誰も見えなかった。
//   布陣図（fujin_sat_uesugi.py の u06＝上杉の左 柿崎・斎藤／右 長尾政景・太田、北条の左 武田の加勢・北条氏照／右 北条氏邦・綱成、氏康は南）どおりに：
//   児玉の野の西では柿崎景家の手が北条氏照の手と、斎藤朝信の手が武田の加勢と、東では長尾政景の手が北条氏邦の手と、戦の初めから斬り合う
//   （寄れば打ち合う blkF。どの将が西の一と二かは推）。北条綱成の備と氏康の旗本は生野山の南の麓の奥、上杉憲政の備・直江景綱の備は小川の北の奥で待つ（far/tLazy）。
//   上杉は北（+z）から南へ、北条は南から北へ向く。座標は u06 の置き場（本人 −10,150・渡り 0,40・北の野 10,−10・犬の林 62,12・山の肩 −20,−70・
//   南の麓 30,−150・荷駄 52,−132・国人の退く道 10,−60・段の敵の出所 x −50〜78）にそろえ、本人の道と段の敵の出所の 90m 内に打ち合う備は置かない。?k781u06=0 で前
if (typeof location === 'undefined' || !/[?&]k781u06=0(&|$)/.test(location.search)) {
  FUJIN.u06_ikunoyama = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('ikU1', '柿崎景家の手', 0, -160, -6, 1, S, 'uesugi', '上杉 児玉の野の西'),
    blkF('ikH1', '北条氏照の手', 1, -160, -30, 1, 0, 'hojo', '北条 児玉の野の西'),
    blkF('ikU2', '斎藤朝信の手', 0, -170, -84, 1, S, 'uesugi', '上杉 生野山の西の裾'),
    blkF('ikH2', '武田の加勢', 1, -170, -108, 1, 0, 'takeda', '北条 生野山の西の裾'),
    blkF('ikU3', '長尾政景の手', 0, 185, -14, 1, S, 'uesugi', '上杉 児玉の野の東'),
    blkF('ikH3', '北条氏邦の手', 1, 185, -38, 1, 0, 'hojo', '北条 児玉の野の東'),
    blk('ikH4', '北条綱成の備', 1, -110, -215, 2, 0, 'hojo', '北条 南の麓の奥', { far: true, tLazy: true }),
    blk('ikH5', '北条氏康の旗本', 1, 130, -235, 2, 0, 'hojo', '北条 南の麓の奥', { far: true, tLazy: true }),
    blk('ikU4', '上杉憲政の備', 0, 140, 205, 2, S, 'uesugi', '上杉 小川の北の奥', { far: true, tLazy: true }),
    blk('ikU5', '直江景綱の備', 0, -145, 210, 2, S, 'uesugi', '上杉 小川の北の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781/K798 上杉編 u07 塩崎「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u07 は軽い型で表が無く、
//   本人の周りの輝虎の旗本・先手・鉄砲・弓と段の武田の物見・先手・夜討ち・追手しかいなかった（る の def.sayu は K794 で既定は切ってある）。川の左右にも奥にも誰も見えなかった。
//   布陣図（fujin_sat_uesugi.py の u07＝上杉の左 柿崎・直江／右 斎藤・村上・色部、武田の左 高坂・馬場／右 山県・義信、信玄は塩崎の城）と
//   uesugi15_spec の「7 塩崎の対陣＝大戦にはならず、物見・刈田・小さな騎馬の当たり」どおりに：川の西の岸では色部勝長の手が渡ってきた山県昌景の手と、
//   西の田では村上義清の手が刈田に出た馬場信春の手と、東の岸では斎藤朝信の手が高坂昌信の手と、戦の初めから小競り合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   信玄の旗本と武田義信の備は塩崎の城の山の奥、柿崎景家の備・直江景綱の小荷駄は上杉の陣の南の奥で動かず睨み合う（far/tLazy＝六十日の対陣）。
//   上杉は南（−z）から北へ、武田は北から南へ向く。座標は u07 の置き場（本人 0,−150・物見の場 −30,−60・浅瀬 30,−14・塩崎の城の下 36,44・陣 10,−120・
//   刈田 −62,−108・殿 −20,−175・段の敵の出所 x −92〜66）にそろえ、本人の道と段の敵の出所の 90m 内に打ち合う備は置かない。?k781u07=0 で前
if (typeof location === 'undefined' || !/[?&]k781u07=0(&|$)/.test(location.search)) {
  FUJIN.u07_shiozaki = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('szU1', '色部勝長の手', 0, -185, -40, 1, 0, 'uesugi', '上杉 川の西の岸'),
    blkF('szT1', '山県昌景の手', 1, -185, -16, 1, S, 'takeda', '武田 川を渡った西の手'),
    blkF('szU2', '村上義清の手', 0, -190, -122, 1, 0, 'uesugi', '上杉 西の田'),
    blkF('szT2', '馬場信春の手', 1, -190, -98, 1, S, 'takeda', '武田 刈田の西の手'),
    blkF('szU3', '斎藤朝信の手', 0, 180, -34, 1, 0, 'uesugi', '上杉 川の東の岸'),
    blkF('szT3', '高坂昌信の手', 1, 180, -10, 1, S, 'takeda', '武田 川を渡った東の手'),
    blk('szT4', '武田信玄の旗本', 1, 120, 165, 2, S, 'takeda', '武田 塩崎の城の山の奥', { far: true, tLazy: true }),
    blk('szT5', '武田義信の備', 1, -70, 175, 2, S, 'takeda', '武田 塩崎の城の山の西の奥', { far: true, tLazy: true }),
    blk('szU4', '柿崎景家の備', 0, 125, -205, 2, 0, 'uesugi', '上杉 陣の南の奥', { far: true, tLazy: true }),
    blk('szU5', '直江景綱の小荷駄', 0, -125, -215, 2, 0, 'uesugi', '上杉 陣の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781/K798 上杉編 u08 臼井城「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u08 は軽い型で表が無く、
//   本人の周りの輝虎の旗本・関東の諸将の手・鉄砲・弓と段の城方・北条の加勢しかいなかった（def.sayu は K794 で既定は切ってある）。城の左右にも奥にも誰も見えなかった。
//   布陣図（fujin_sat_uesugi.py の u08＝上杉の寄せ手 長尾景長・里見義弘・酒井胤治・簗田晴助、城方 原胤貞・白井胤治・松田康郷〔北条の加勢〕）と
//   uesugi15_spec の「8 臼井城＝⑤北条方が反撃 ⑥上杉先手が押される・謙信でも普通に負ける」どおりに：城の西の堀の外では長尾景長の手が打って出た原の城兵と、
//   東の土塁の外では里見義弘の手が北条の加勢 松田康郷の手と、城下の西では酒井胤治の手が城方の打って出た足軽と、戦の初めから押し合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   原胤貞の本丸の守りと北条の加勢の後詰は城の北の印旛沼の側の奥、簗田晴助の備・関東の諸将の後詰は南の攻城の陣の奥で待つ（far/tLazy）。
//   上杉は南（+z）から北へ（facing S）、城方は北から南へ向く。座標は u08 の置き場（本人 0,160・城下の口 10,80・木戸 0,0・木戸の前 6,30・殿 −10,120・
//   西の堀際 −34,−8・陣払い 34,92・印旛沼の岸 z −150〜−162・段の敵の出所 x −54〜68）にそろえ、本人の道と段の敵の出所の 90m 内に打ち合う備は置かない。
//   北条編 h13 は同じ戦場だが表は def.key で引くので u08 だけ。?k781u08=0 で前
if (typeof location === 'undefined' || !/[?&]k781u08=0(&|$)/.test(location.search)) {
  FUJIN.u08_usui = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('usU1', '長尾景長の手', 0, -180, -4, 1, S, 'uesugi', '上杉 城の西の堀の外'),
    blkF('usH1', '原の城兵', 1, -180, -28, 1, 0, 'hojo', '城方 西の堀から打って出た手'),
    blkF('usU2', '里見義弘の手', 0, 185, 2, 1, S, 'uesugi', '上杉 城の東の土塁の外'),
    blkF('usH2', '松田康郷の手', 1, 185, -22, 1, 0, 'hojo', '北条の加勢 東の土塁から打って出た手'),
    blkF('usU3', '酒井胤治の手', 0, -170, 88, 1, S, 'uesugi', '上杉 城下の西'),
    blkF('usH3', '城方の打って出た足軽', 1, -170, 64, 1, 0, 'hojo', '城方 城下の西へ出た手'),
    blk('usH4', '原胤貞の本丸の守り', 1, -75, -120, 2, 0, 'hojo', '城方 城の北の印旛沼の側の奥', { far: true, tLazy: true }),
    blk('usH5', '北条の加勢の後詰', 1, 120, -125, 2, 0, 'hojo', '北条 印旛沼の側の奥', { far: true, tLazy: true }),
    blk('usU4', '簗田晴助の備', 0, -140, 210, 2, S, 'uesugi', '上杉 南の攻城の陣の奥', { far: true, tLazy: true }),
    blk('usU5', '関東の諸将の後詰', 0, 140, 210, 2, S, 'uesugi', '上杉 南の攻城の陣の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781/K798 北条編 h13 臼井城）：h13 は u08 と同じ戦場（USUI_LAND）で城の内の側（原・北条の加勢）に立つ戦（K661・K651）。表が無く、
//   本人の周りの救援軍・白井入道の手・木戸の足軽と段の上杉の寄せ手しかいなかった。u08 の表（FUJIN.u08_usui）の両軍を入れ替え（h02＝u04 と同じ型）、
//   城の西の堀の外で原の城兵×長尾景長、東の土塁の外で松田康郷×里見義弘、城下の西で城方の足軽×酒井胤治が戦の初めから打ち合い、
//   印旛沼の側の奥（原胤貞の本丸・北条の後詰）と南の攻城の陣の奥（簗田・関東の諸将）が見渡して見える。h13 の本人の道（x −36〜36・z −40〜136）と狼煙台（−64,−40）から
//   打ち合う備は 130m 以上離れている。?k781h13=0 で前
if (FUJIN.u08_usui && (typeof location === 'undefined' || !/[?&]k781h13=0(&|$)/.test(location.search))) {
  FUJIN.h13_usui = { ...FUJIN.u08_usui, rows: FUJIN.u08_usui.rows.map((r) => ({ ...r, key: r.key.replace(/^us/, 'hu'), side: 1 - (r.side || 0) })) };
}
// 12/08 クラウドか（Opus・K781/K798 北条編 h14 沼尻の対陣「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：h14 は軽い型で表が無く、
//   本人の周りの氏直の旗本・柵の足軽・鉄砲衆と段の佐竹・宇都宮の手しかいなかった。沼の左右にも奥にも誰も見えず、五万と三万の対陣に見えなかった。
//   布陣図（prototype/tools/fujin_sat_hojo.py の h14＝北条 氏直・氏照・氏邦・氏規・松田憲秀、佐竹方 佐竹義重・宇都宮国綱・結城晴朝・佐野宗綱）と
//   hojo15_spec の「11 沼尻＝大軍同士なのに決着しない・④敵先手と交戦 ⑤鉄砲戦」どおりに：沼の西の岸では北条氏照の手が渡って来た結城晴朝の手と、
//   沼の東の岸では北条氏邦の手が佐野宗綱の手と、戦の初めから小競り合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   北条氏規の備と松田憲秀の備は北条の陣の南の奥、佐竹義重の本陣と宇都宮国綱の備は沼の北の奥で動かず睨み合う（far/tLazy＝百日の対陣）。
//   北条は南（+z）から北へ、佐竹方は北から南へ向く。座標は h14 の置き場（本人 0,140・柵 0,90・川 z 50〜60・岩船山 90,−30・段の敵の出所 x −30〜112・
//   z −74〜84）にそろえ、本人の道（0,140→60,70→90,−30）と段の敵の出所から打ち合う備は 130m 以上離す。?k781h14=0 で前
if (typeof location === 'undefined' || !/[?&]k781h14=0(&|$)/.test(location.search)) {
  FUJIN.h14_numajiri = { withEmpty: true, keep: true, idleFar: true, rows: [
    blkF('nmH1', '北条氏照の手', 0, -185, 92, 2, S, 'hojo', '北条 沼の西の岸'),
    blkF('nmS1', '結城晴朝の手', 1, -185, 68, 2, 0, 'satake', '佐竹方 沼を渡った西の手'),
    blkF('nmH2', '北条氏邦の手', 0, 205, 96, 2, S, 'hojo', '北条 沼の東の岸'),
    blkF('nmS2', '佐野宗綱の手', 1, 205, 72, 2, 0, 'satake', '佐竹方 沼を渡った東の手'),
    blk('nmH3', '北条氏規の備', 0, -125, 220, 2, S, 'hojo', '北条 陣の南の西の奥', { far: true, tLazy: true }),
    blk('nmH4', '松田憲秀の備', 0, 135, 215, 2, S, 'hojo', '北条 陣の南の東の奥', { far: true, tLazy: true }),
    blk('nmS3', '佐竹義重の本陣', 1, -120, -175, 2, 0, 'satake', '佐竹方 沼の北の奥', { far: true, tLazy: true }),
    blk('nmS4', '宇都宮国綱の備', 1, 190, -150, 2, 0, 'satake', '佐竹方 沼の北東の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781/K798 上杉編 u10 尻垂坂「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u10 は軽い型で表が無く、
//   本人の周りの謙信の旗本・先手・鉄砲・弓と東の丘の別働隊、段の一揆の手しかいなかった（def.sayu は K794 で既定は切ってある）。坂の左右にも奥にも誰も見えなかった。
//   布陣図（fujin_sat_uesugi.py の u10＝上杉 謙信・河田長親・鰺坂長実・吉江景資・山吉豊守・長尾景直、一揆 杉浦玄任・越中の一揆・神保の兵・加賀の一揆）と
//   その notes「坂の上から一揆を押し落とす・越中の一揆は崩れ富山城を取る」どおりに：神通川の向こうの西の野では河田長親の手が越中の一揆と、
//   東の丘の向こうでは鰺坂長実の手が加賀の一揆と、東の奥の田では吉江景資の手が神保の兵と、戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   杉浦玄任の本隊と富山城の一揆の後詰は北の富山の側の奥、山吉豊守・長尾景直の備は南の越中の道の奥で待つ（far/tLazy）。
//   上杉は南（−z）から北へ、一揆は北から南へ向く。座標は u10 の置き場（本人 0,−140・新庄城の前 20,−100・尻垂坂 0,−10・泥の田 30,30・
//   富山城の東の口 −30,80・舟寄せ −38,−62・東の丘 60,−30・神通川 x −50〜−70・段の敵の出所 x −48〜54）にそろえ、本人の道と段の敵の出所の 90m 内に打ち合う備は置かない。?k781u10=0 で前
if (typeof location === 'undefined' || !/[?&]k781u10=0(&|$)/.test(location.search)) {
  FUJIN.u10_shiritarezaka = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('stU1', '河田長親の手', 0, -175, -44, 1, 0, 'uesugi', '上杉 神通川の向こうの西の野'),
    blkF('stI1', '越中の一揆', 1, -175, -20, 1, S, 'ikko', '一揆 西の野の手'),
    blkF('stU2', '鰺坂長実の手', 0, 180, -40, 1, 0, 'uesugi', '上杉 東の丘の向こう'),
    blkF('stI2', '加賀の一揆', 1, 180, -16, 1, S, 'ikko', '一揆 東の丘の向こうの手'),
    blkF('stU3', '吉江景資の手', 0, 175, 64, 1, 0, 'uesugi', '上杉 東の奥の田'),
    blkF('stI3', '神保の兵', 1, 175, 88, 1, S, 'ikko', '一揆方 東の奥の田の手'),
    blk('stI4', '杉浦玄任の本隊', 1, -110, 195, 2, S, 'ikko', '一揆 北の富山の側の奥', { far: true, tLazy: true }),
    blk('stI5', '富山城の一揆の後詰', 1, 110, 200, 2, S, 'ikko', '一揆 北の富山の側の奥', { far: true, tLazy: true }),
    blk('stU4', '山吉豊守の備', 0, -130, -215, 2, 0, 'uesugi', '上杉 南の越中の道の奥', { far: true, tLazy: true }),
    blk('stU5', '長尾景直の備', 0, 130, -220, 2, 0, 'uesugi', '上杉 南の越中の道の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781/K798 上杉編 u09 本庄繁長の乱「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u09 は軽い型で表が無く、
//   本人の周りの輝虎の旗本・先手・槍・馬廻・鉄砲・弓と段の本庄の手しかいなかった（def.sayu は K794 で既定は切ってある）。囲みの左右にも奥にも誰も見えなかった。
//   布陣図（fujin_sat_uesugi.py の u09＝上杉 輝虎・色部勝長・中条藤資・鮎川盛長・柿崎景家・直江景綱、本庄 繁長・本庄顕長・本庄の兵）と
//   その notes「武田に通じた本庄繁長を囲む・一年近く囲む」・uesugi15_spec の「9 本庄繁長の乱」どおりに：三面川を越えた囲みの西の野では中条藤資の手が城から打って出た本庄の兵と、
//   東の山沿いの野では鮎川盛長の手が本庄顕長の手と、東の奥の臥牛山の裾では柿崎景家の手が本庄の城兵と、戦の初めから押し合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   本庄繁長の本丸の守りと城の後ろの備は北の臥牛山の奥、直江景綱の備と上杉の後詰は三面川の南の陣の奥で待つ（far/tLazy）。色部勝長は段の陣（64,−24）にいるので表には入れない。
//   上杉は南（−z）から北へ、本庄は北から南へ向く。旗は K723 どおり両軍とも上杉の旗（昨日まで味方）。座標は u09 の置き場（本人 0,−150・三面川 z −88〜−96・
//   北の岸 6,−70・城下 −20,−20・囲みの陣 30,10・色部の陣 64,−24・援軍の街道 66,40・水の手 −46,48・大手口 6,62・臥牛山 4,110・
//   西の海 x −173 より西・段の敵の出所 x −60〜96）にそろえ、本人の道と段の敵の出所の 90m 内に打ち合う備は置かない。?k781u09=0 で前
if (typeof location === 'undefined' || !/[?&]k781u09=0(&|$)/.test(location.search)) {
  FUJIN.u09_honjo = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('hjU1', '中条藤資の手', 0, -150, -40, 1, 0, 'uesugi', '上杉 囲みの西の野'),
    blkF('hjH1', '打って出た本庄の兵', 1, -150, -16, 1, S, 'uesugi', '本庄 城から西の野へ出た手'),
    blkF('hjU2', '鮎川盛長の手', 0, 190, -12, 1, 0, 'uesugi', '上杉 東の山沿いの野'),
    blkF('hjH2', '本庄顕長の手', 1, 190, 12, 1, S, 'uesugi', '本庄 東の山沿いへ出た手'),
    blkF('hjU3', '柿崎景家の手', 0, 192, 92, 1, 0, 'uesugi', '上杉 東の奥の臥牛山の裾'),
    blkF('hjH3', '本庄の城兵', 1, 192, 116, 1, S, 'uesugi', '本庄 臥牛山の東の裾の手'),
    blk('hjH4', '本庄繁長の本丸の守り', 1, -95, 200, 2, S, 'uesugi', '本庄 北の臥牛山の奥', { far: true, tLazy: true }),
    blk('hjH5', '本庄の城の後ろの備', 1, 105, 205, 2, S, 'uesugi', '本庄 北の臥牛山の奥', { far: true, tLazy: true }),
    blk('hjU4', '直江景綱の備', 0, -125, -220, 2, 0, 'uesugi', '上杉 三面川の南の陣の奥', { far: true, tLazy: true }),
    blk('hjU5', '上杉の後詰', 0, 125, -220, 2, 0, 'uesugi', '上杉 三面川の南の陣の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781/K798 上杉編 u11 七尾城「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u11 は軽い型で表が無く、
//   本人の周りの謙信の旗本・先手・槍・鉄砲・弓と段の城方の手しかいなかった（def.sayu は K794 で既定は切ってある）。城山の左右にも奥にも誰も見えなかった。
//   布陣図（fujin_sat_uesugi.py の u11＝上杉 謙信・河田長親・鰺坂長実・直江景綱・本庄繁長・斎藤朝信・上杉景勝、畠山 長続連・長綱連・遊佐続光・温井景隆）と
//   その notes「城の中に疫病がはやる・遊佐らが内から門を開き、城は落ちる」・uesugi15_spec の「11 七尾城の戦い」どおりに：城山の西の裾の野では本庄繁長の手が打って出た畠山の兵と、
//   東の谷の口では斎藤朝信の手が東の曲輪から下りた城兵と、東の奥の丘の裾では鰺坂長実の手が城下の外れの畠山の兵と、戦の初めから押し合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   遊佐続光・温井景隆の手（内から背く）は北の城の奥の曲輪で動かず、河田長親の備と上杉景勝の備は南の石動山の側の奥で待つ（far/tLazy）。直江景綱は本人の後ろの陣の内として表に入れない。
//   長続連・綱連・連龍は段の敵（8〜10）なので表には入れない。上杉は南（−z）から北へ、畠山は北から南へ向く。旗は上杉と丸に二つ引（畠山の城方・def.sides.b の mon）。
//   座標は u11 の置き場（本人 0,−150・麓の口 10,−80・城下 −6,−62・搦手の谷 −42,−44・尾根の陣 24,−40・尾根の道 −10,−10・東の抜け道 44,−4・
//   大手の門 0,60・城の絵 46,68・本丸 0,92〜114・西の丘 −80,40・東の丘 80,50・段の敵の出所 x −22〜70）にそろえ、本人の道と段の敵の出所の 90m 内に打ち合う備は置かない。?k781u11=0 で前
if (typeof location === 'undefined' || !/[?&]k781u11=0(&|$)/.test(location.search)) {
  FUJIN.u11_nanao = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('nnU1', '本庄繁長の手', 0, -165, -34, 1, 0, 'uesugi', '上杉 城山の西の裾の野'),
    blkF('nnH1', '打って出た畠山の兵', 1, -165, -10, 1, S, 'hikiryo2', '畠山 城から西の野へ出た手'),
    blkF('nnU2', '斎藤朝信の手', 0, 180, -36, 1, 0, 'uesugi', '上杉 東の谷の口'),
    blkF('nnH2', '東の曲輪の城兵', 1, 180, -12, 1, S, 'hikiryo2', '畠山 東の曲輪から下りた手'),
    blkF('nnU3', '鰺坂長実の手', 0, 188, 84, 1, 0, 'uesugi', '上杉 東の奥の丘の裾'),
    blkF('nnH3', '城下の外れの畠山の兵', 1, 188, 108, 1, S, 'hikiryo2', '畠山 東の奥の丘の裾の手'),
    blk('nnH4', '遊佐続光の手', 1, -100, 205, 2, S, 'hikiryo2', '畠山 北の城の奥の曲輪（内から背く）', { far: true, tLazy: true }),
    blk('nnH5', '温井景隆の手', 1, 110, 210, 2, S, 'hikiryo2', '畠山 北の城の奥の曲輪（内から背く）', { far: true, tLazy: true }),
    blk('nnU4', '河田長親の備', 0, -125, -220, 2, 0, 'uesugi', '上杉 南の石動山の側の奥', { far: true, tLazy: true }),
    blk('nnU5', '上杉景勝の備', 0, 125, -220, 2, 0, 'uesugi', '上杉 南の石動山の側の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781/K798 上杉編 u14 新発田重家の乱「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u14 は軽い型で表が無く、
//   本人の周りの景勝の旗本・先手・鉄砲・弓と段の新発田の手・蘆名の後詰しかいなかった（def.sayu は K794 で既定は切ってある）。城の左右にも奥にも誰も見えなかった。
//   布陣図（fujin_sat_uesugi.py の u14＝上杉 景勝・直江兼続・藤田信吉・色部長実・本庄繁長・上杉の鉄砲、新発田 重家・五十公野道如斎・新発田の兵）と
//   その notes「七年の乱の終わり・重家は打って出て討死」どおりに：城の西の田では色部長実の手が打って出た新発田の兵と、東の五十公野の側では本庄繁長の手が
//   五十公野道如斎の残りの手と、東の奥の加治川の側では藤田信吉の手が新発田の打って出た足軽と、戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   新発田城の本丸の守りと加治川の向こうの新発田の後詰は北の城の側の奥、直江兼続の備・上杉の鉄砲の備は南の寄せの陣の奥で待つ（far/tLazy）。
//   上杉は南（−z）から北へ、新発田は北から南へ向く。座標は u14 の置き場（本人 0,−150・五十公野の口 20,−90・南の堀 −10,−40・寄せの陣 20,10・
//   大手 0,70・会津の道 62,−62・色部の陣 −42,18・城 0,115・段の敵の出所 x −56〜92）にそろえ、本人の道と段の敵の出所の 90m 内に打ち合う備は置かない。?k781u14=0 で前
if (typeof location === 'undefined' || !/[?&]k781u14=0(&|$)/.test(location.search)) {
  FUJIN.u14_shibata = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('sbU1', '色部長実の手', 0, -175, -30, 1, 0, 'uesugi', '上杉 城の西の田'),
    blkF('sbN1', '打って出た新発田の兵', 1, -175, -6, 1, S, 'maru', '新発田 城の西の田へ出た手'),
    blkF('sbU2', '本庄繁長の手', 0, 192, -40, 1, 0, 'uesugi', '上杉 東の五十公野の側'),
    blkF('sbN2', '五十公野道如斎の手', 1, 192, -16, 1, S, 'maru', '新発田 五十公野の残りの手'),
    blkF('sbU3', '藤田信吉の手', 0, 178, 66, 1, 0, 'uesugi', '上杉 東の奥の加治川の側'),
    blkF('sbN3', '新発田の打って出た足軽', 1, 178, 90, 1, S, 'maru', '新発田 加治川の側へ出た手'),
    blk('sbN4', '新発田城の本丸の守り', 1, -115, 200, 2, S, 'maru', '新発田 北の城の側の奥', { far: true, tLazy: true }),
    blk('sbN5', '加治川の向こうの新発田の後詰', 1, 120, 205, 2, S, 'maru', '新発田 北の加治川の向こうの奥', { far: true, tLazy: true }),
    blk('sbU4', '直江兼続の備', 0, -130, -220, 2, 0, 'uesugi', '上杉 南の寄せの陣の奥', { far: true, tLazy: true }),
    blk('sbU5', '上杉の鉄砲の備', 0, 130, -225, 2, 0, 'uesugi', '上杉 南の寄せの陣の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781/K798 上杉編 u15 長谷堂城「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：u15 は軽い型で表が無く、
//   本人の周りの兼続の旗本・先手・鉄砲・弓と段の最上の手しかおらず、左右には東の遠景の絵（addDistantArmy）があるだけで、戦っている備は無かった。
//   布陣図（fujin_sat_uesugi.py の u15＝上杉 直江兼続・春日元忠・上泉泰綱・溝口勝路・前田利益〔殿〕・水原親憲〔鉄砲〕・色部光長、
//   最上 志村光安・鮭延秀綱・最上義光〔後詰〕・留守政景〔伊達の加勢〕）と uesugi15_spec の「15」（包囲・何度も寄せる・城方が打って出る）どおりに：
//   城の西の田では春日元忠の手が鮭延秀綱の打って出た手と、東の須川の側では溝口勝路の手が最上の兵と、東の奥の山形への道では水原親憲の鉄砲の手が
//   伊達の加勢 留守政景の手と、戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。最上義光の後詰と城の北の奥の志村の後備えは北の奥、
//   前田利益の殿の備・色部光長の備は南の菅沢山の側の奥で待つ（far/tLazy）。上杉は南（−z）から北へ、最上は北から南へ向く。
//   座標は u15 の置き場（本人 0,−140・菅沢山 10,−100・麓の田 −10,−30・城 −34,20・退く道の口 20,40・殿の構え −10,110・山形街道 64,−52・
//   畑谷 40,−128・段の敵の出所 x −40〜94）にそろえ、本人の道と段の敵の出所の 90m 内と東の遠景（x 150）には打ち合う備を置かない。?k781u15=0 で前
if (typeof location === 'undefined' || !/[?&]k781u15=0(&|$)/.test(location.search)) {
  FUJIN.u15_hasedo = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('hsU1', '春日元忠の手', 0, -180, -26, 1, 0, 'uesugi', '上杉 城の西の田'),
    blkF('hsM1', '鮭延秀綱の打って出た手', 1, -180, -2, 1, S, 'mogami', '最上 城から西の田へ出た手'),
    blkF('hsU2', '溝口勝路の手', 0, 205, -122, 1, 0, 'uesugi', '上杉 東の須川の側'),
    blkF('hsM2', '須川の側の最上の兵', 1, 205, -98, 1, S, 'mogami', '最上 須川を渡って来た手'),
    blkF('hsU3', '水原親憲の鉄砲の手', 0, 210, 70, 1, 0, 'uesugi', '上杉 東の奥の山形への道'),
    blkF('hsD3', '伊達の加勢 留守政景の手', 1, 210, 94, 1, S, 'date', '伊達 山形への道を下りて来た手'),
    blk('hsM4', '志村光安の後備え', 1, -125, 210, 2, S, 'mogami', '最上 城の北の奥', { far: true, tLazy: true }),
    blk('hsM5', '最上義光の後詰', 1, 125, 215, 2, S, 'mogami', '最上 北の山形城の側の奥', { far: true, tLazy: true }),
    blk('hsU4', '前田利益の殿の備', 0, -130, -225, 2, 0, 'uesugi', '上杉 南の菅沢山の側の奥', { far: true, tLazy: true }),
    blk('hsU5', '色部光長の備', 0, 130, -228, 2, 0, 'uesugi', '上杉 南の菅沢山の側の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドさ（Opus・K781/K798 伊達編 e15 長谷堂城救援）：e15 は u15 と同じ戦場（HASEDO_LAND・K651）で、最上・伊達の側に立つ戦。表が無く、
//   本人の周りの政宗の旗本・留守政景・成実・鉄砲と最上の後詰・志村の城兵、段の上杉の手しかおらず、左右・奥に戦っている備が無かった。
//   u15 の表（FUJIN.u15_hasedo）の両軍を入れ替え（h13＝u08 と同じ型）、城の西の田で鮭延秀綱の打って出た手×春日元忠、東の須川の側で最上の兵×溝口勝路、
//   東の奥の山形への道で伊達の加勢の先手×水原親憲の鉄砲が戦の初めから打ち合い、北の奥（志村・最上義光の後詰）と南の菅沢山の奥（前田利益の殿・色部）が見える。
//   本人の旗本に留守政景がいるので、東の奥の伊達の手は「伊達の加勢の先手」と呼ぶ。本人の道（x −40〜104・z −84〜136）と段の敵の出所（−10,−130 など）から
//   打ち合う備は 130m 以上離れている。?k781e15=0 で前
if (FUJIN.u15_hasedo && (typeof location === 'undefined' || !/[?&]k781e15=0(&|$)/.test(location.search))) {
  FUJIN.e15_hasedo = { ...FUJIN.u15_hasedo, rows: FUJIN.u15_hasedo.rows.map((r) => ({ ...r, key: r.key.replace(/^hs/, 'he'), side: 1 - (r.side || 0), ...(r.key === 'hsD3' ? { name: '伊達の加勢の先手' } : {}) })) };
}
// 12/08 クラウドさ（Opus・K781/K798 伊達編 e14 白石城）：表が無く、本人の周りの政宗の旗本・片倉・成実・鉄砲衆と段の城方の手しかおらず、
//   伊達二万で囲む城攻めなのに、町屋の左右にも城の奥にも誰も見えなかった。
//   布陣図（fujin_sat_date.py の e14＝伊達 政宗・片倉景綱・伊達成実・茂庭綱元・伊達の鉄砲、上杉 登坂勝乃〔城〕・上杉の城兵・甘糟景継）どおりに：
//   城の北東の野では茂庭綱元の手が北の搦手から打って出た城兵と、南の白石川の側の野では伊達の鉄砲衆が城下の外れの上杉の足軽と、戦の初めから打ち合う（誰がどちらかは推）。
//   伊達の後備えは東の奥（本人の後ろの北と南）、城の後ろ（西の奥）には登坂勝乃の城兵の残りが立つ（far/tLazy）。
//   伊達は東（+x）から西へ、城方は西から東へ向く。本人の道（z≈0・x 150→−70）・段の敵の出所（z −30〜54）・林（70,−60）（40,70）・丘（−10,−120）（140,120）・城（−70,4）の上には置かない。?k781e14=0 で前
if (typeof location === 'undefined' || !/[?&]k781e14=0(&|$)/.test(location.search)) {
  FUJIN.e14_shiroishi = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('srD1', '茂庭綱元の手', 0, 104, -118, 2, -S / 2, 'date', '伊達 城の北東の野'),
    blkF('srU1', '搦手から出た城兵', 1, 66, -116, 2, S / 2, 'uesugi', '上杉方 北の搦手から打って出た手'),
    blkF('srD2', '伊達の鉄砲衆', 0, 26, 128, 2, -S / 2, 'date', '伊達 南の白石川の側の野'),
    blkF('srU2', '城下の外れの上杉の足軽', 1, -12, 126, 2, S / 2, 'uesugi', '上杉方 城下の南の外れ'),
    blk('srD3', '伊達の後備え 北', 0, 215, -95, 2, -S / 2, 'date', '伊達 東の北の奥', { far: true, tLazy: true }),
    blk('srD4', '伊達の後備え 南', 0, 220, 70, 2, -S / 2, 'date', '伊達 東の南の奥', { far: true, tLazy: true }),
    blk('srU3', '登坂勝乃の城兵 北', 1, -165, -80, 2, S / 2, 'uesugi', '上杉方 城の後ろの北の奥', { far: true, tLazy: true }),
    blk('srU4', '登坂勝乃の城兵 南', 1, -170, 85, 2, S / 2, 'uesugi', '上杉方 城の後ろの南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドさ（Opus・K781/K798 伊達編 e09 松川）：表が無く、本人の周りの政宗の旗本・片倉・成実・鉄砲衆と段の上杉の手しかおらず、
//   伊達五千・上杉六千の野の戦なのに、松川の手前の左右にも川の向こうの奥にも誰も見えなかった。
//   布陣図（fujin_sat_date.py の e09＝伊達 政宗・成実・片倉・茂庭綱元・伊達の鉄砲、上杉 本庄繁長〔福島城〕・岡定俊・上杉の兵）と date15_spec の「14」
//   （阿武隈川の周り・松川・田・福島盆地／敵が退いて誘い、列が伸び、須田勢が横へ）どおりに：松川の手前の北の田では茂庭綱元の手が誘いに出た上杉の兵と、
//   南の田では伊達の別手が横へ回る上杉の兵と、戦の初めから打ち合う（誰がどちらかは推）。伊達の後備えは東の奥（北目城の側）、
//   本庄繁長の旗本と上杉の後詰は松川の向こうの西の奥（福島城の北と南）に立つ（far/tLazy）。伊達は東（+x）から西へ、上杉は西から東へ向く。
//   本人の道（z≈0・x 150→−110）・段の敵の出所（z −26〜70）・林（70,−60）（−90,70）・丘（0,−200）（−120,160）（170,140）・福島城（−178,−8）・町の上には置かない。?k781e09=0 で前
if (typeof location === 'undefined' || !/[?&]k781e09=0(&|$)/.test(location.search)) {
  FUJIN.e09_matsukawa = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('mkD1', '茂庭綱元の手', 0, 118, -112, 2, -S / 2, 'date', '伊達 松川の手前の北の田'),
    blkF('mkU1', '誘いに出た上杉の兵', 1, 80, -110, 2, S / 2, 'uesugi', '上杉方 北の田へ出た手'),
    blkF('mkD2', '伊達の別手', 0, 64, 150, 2, -S / 2, 'date', '伊達 松川の手前の南の田'),
    blkF('mkU2', '横へ回る上杉の兵', 1, 26, 152, 2, S / 2, 'uesugi', '上杉方 南の田を回る手'),
    blk('mkD3', '伊達の後備え 北', 0, 225, -90, 2, -S / 2, 'date', '伊達 東の北の奥（北目城の側）', { far: true, tLazy: true }),
    blk('mkD4', '伊達の後備え 南', 0, 235, 60, 2, -S / 2, 'date', '伊達 東の南の奥', { far: true, tLazy: true }),
    blk('mkU3', '本庄繁長の旗本', 1, -150, -100, 2, S / 2, 'uesugi', '上杉方 松川の向こうの北の奥', { far: true, tLazy: true }),
    blk('mkU4', '上杉の後詰', 1, -178, 78, 2, S / 2, 'uesugi', '上杉方 福島城の南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドさ（Opus・K781/K798 伊達編 e13 須賀川城）：表が無く、本人の周りの政宗の旗本・片倉・成実・鉄砲衆と段の二階堂の手しかおらず、
//   伊達一万で城下の町を攻める戦なのに、町の左右にも城の奥にも誰も見えなかった。
//   布陣図（fujin_sat_date.py の e13＝伊達 政宗・成実・片倉・守屋俊重〔内から火〕・伊達の兵、二階堂 大乗院〔城〕・須田盛秀・二階堂の兵）どおりに：
//   町の北の野では伊達の兵が須田盛秀の手と、町の南の釈迦堂川の側の野では内応した守屋俊重の手が二階堂の兵と、戦の初めから打ち合う（誰がどちらかは推）。
//   伊達の後備えは東の奥（本人の後ろの北と南）、城の後ろ（西の奥）には大乗院の旗本と二階堂の城兵の残りが立つ（far/tLazy）。
//   伊達は東（+x）から西へ、二階堂は西から東へ向く。e14 と同じ置き場の型（本人の道 z≈0・x 150→−130・段の敵の出所 z −30〜54・林（80,−70）（−20,80）・
//   丘（−90,0）（150,130）・町（−24,−38）（10,−32）（40,22）（−40,30）・城（−88,0））の上には置かない。?k781e13=0 で前
if (typeof location === 'undefined' || !/[?&]k781e13=0(&|$)/.test(location.search)) {
  FUJIN.e13_sukagawa = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('sqD1', '伊達の兵 北の手', 0, 104, -122, 2, -S / 2, 'date', '伊達 町の北の野'),
    blkF('sqN1', '須田盛秀の手', 1, 66, -120, 2, S / 2, 'ashina', '二階堂 町の北へ打って出た手'),
    blkF('sqD2', '守屋俊重の手', 0, 26, 128, 2, -S / 2, 'date', '伊達に内応 町の南の釈迦堂川の側'),
    blkF('sqN2', '釈迦堂川の側の二階堂の兵', 1, -12, 126, 2, S / 2, 'ashina', '二階堂 町の南の外れ'),
    blk('sqD3', '伊達の後備え 北', 0, 215, -95, 2, -S / 2, 'date', '伊達 東の北の奥', { far: true, tLazy: true }),
    blk('sqD4', '伊達の後備え 南', 0, 225, 60, 2, -S / 2, 'date', '伊達 東の南の奥', { far: true, tLazy: true }),
    blk('sqN3', '大乗院の旗本', 1, -170, -80, 2, S / 2, 'ashina', '二階堂 城の後ろの北の奥', { far: true, tLazy: true }),
    blk('sqN4', '二階堂の城兵の残り', 1, -172, 85, 2, S / 2, 'ashina', '二階堂 城の後ろの南の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドか（Opus・K781/K798 長宗我部編 c01 長浜の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c01 は軽い型（chosokabe_kit.js）で表が無く、
//   本人の周りの国親の旗本・元親の手・先手の一領具足と段の本山の手しかおらず、左右・奥に戦っている備は一つも無かった。
//   布陣図（fujin_sat_chosokabe.py の c01＝長宗我部 国親・元親・親貞・吉田孝頼・江村親家・一領具足、本山 茂辰・本山の兵〔長浜城〕）と
//   chosokabe15_spec の「1」（田・小川・林・長浜城・戸ノ本・若宮八幡宮／本山の大軍が現れ長宗我部方が押される）どおりに：戸の本の西の田では吉田孝頼の手が
//   本山の物見の手と、東の浦戸湾の浜の側では江村親家の手が浜の本山の兵と、東の奥の若宮八幡の側では長宗我部親貞の手が本山の兵と、戦の初めから打ち合う
//   （寄れば打ち合う blkF。どの将がどこかは推）。本山茂辰の本陣と長浜城の本山の兵は北の城の側の奥、一領具足の後備え・後詰は南の出だしの奥で待つ（far/tLazy）。
//   長宗我部は南（−z）から北へ、本山は北から南へ向く。座標は c01 の置き場（本人 0,−40・戸の本 −4,22・元親の横 6,44・門 0,96・林 ±150,60〜80・
//   段の敵の出所 x −46〜60 z 0〜112）にそろえ、本人の道と段の敵の出所の 90m 内に打ち合う備は置かない。?k781c01=0 で前
if (typeof location === 'undefined' || !/[?&]k781c01=0(&|$)/.test(location.search)) {
  FUJIN.c01_nagahama = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('nhC1', '吉田孝頼の手', 0, -180, -30, 1, 0, 'chosokabe', '長宗我部 戸の本の西の田'),
    blkF('nhM1', '本山の物見の手', 1, -180, -6, 1, S, 'maru', '本山 西の田へ出た手'),
    blkF('nhC2', '江村親家の手', 0, 192, -40, 1, 0, 'chosokabe', '長宗我部 東の浦戸湾の浜の側'),
    blkF('nhM2', '浜の本山の兵', 1, 192, -16, 1, S, 'maru', '本山 浜へ出た手'),
    blkF('nhC3', '長宗我部親貞の手', 0, 180, 66, 1, 0, 'chosokabe', '長宗我部 東の奥の若宮八幡の側'),
    blkF('nhM3', '若宮八幡の側の本山の兵', 1, 180, 90, 1, S, 'maru', '本山 八幡の側へ出た手'),
    blk('nhM4', '本山茂辰の本陣', 1, -115, 200, 2, S, 'maru', '本山 北の長浜城の側の奥', { far: true, tLazy: true }),
    blk('nhM5', '長浜城の本山の兵', 1, 120, 205, 2, S, 'maru', '本山 北の長浜城の奥', { far: true, tLazy: true }),
    blk('nhC4', '一領具足の後備え', 0, -130, -220, 2, 0, 'chosokabe', '長宗我部 南の出だしの奥', { far: true, tLazy: true }),
    blk('nhC5', '一領具足の後詰', 0, 130, -225, 2, 0, 'chosokabe', '長宗我部 南の出だしの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 UTC クラウドる（K781/K798 長宗我部編 c02 朝倉城の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c02 は軽い型（chosokabe_kit.js）で表が無く、
//   本人の周りの旗本・吉良親貞の手・先手の一領具足と段の本山の手しかおらず、左右・奥に戦っている備は無かった。
//   布陣図（fujin_sat_chosokabe.py の c02＝長宗我部 元親・親貞・香宗我部親泰・福留親政・一領具足、本山 茂辰〔朝倉城〕・本山親茂・本山の兵）どおりに：
//   朝倉の野の西の田では香宗我部親泰の手が本山の外の手と、東の鏡川の岸では福留親政の手が岸の本山の兵と、東の奥の道では長宗我部親貞の手が本山親茂の手と、
//   戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。本山茂辰の本陣と朝倉城の本山の兵は北の城の奥、一領具足の後備え・後詰は南の出だしの奥で待つ（far/tLazy）。
//   座標は c02 の置き場（本人 0,−40・朝倉の野 0,26・鴻ノ森 −8,50・大手 4,100・田 ±40〜66）にそろえ、本人の道と段の敵の出所の 90m 内に打ち合う備は置かない。?k781c02=0 で前
if (typeof location === 'undefined' || !/[?&]k781c02=0(&|$)/.test(location.search)) {
  FUJIN.c02_asakura = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('naC1', '香宗我部親泰の手', 0, -185, -20, 1, 0, 'chosokabe', '長宗我部 西の田'),
    blkF('naM1', '本山の外の手', 1, -185, 4, 1, S, 'maru', '本山 西の田へ出た手'),
    blkF('naC2', '福留親政の手', 0, 190, -30, 1, 0, 'chosokabe', '長宗我部 東の鏡川の岸'),
    blkF('naM2', '岸の本山の兵', 1, 190, -6, 1, S, 'maru', '本山 岸へ出た手'),
    blkF('naC3', '長宗我部親貞の手', 0, 180, 70, 1, 0, 'chosokabe', '長宗我部 東の奥の道'),
    blkF('naM3', '本山親茂の手', 1, 180, 94, 1, S, 'maru', '本山 東の奥の道へ出た手'),
    blk('naM4', '本山茂辰の本陣', 1, -115, 215, 2, S, 'maru', '本山 北の朝倉城の奥', { far: true, tLazy: true }),
    blk('naM5', '朝倉城の本山の兵', 1, 120, 220, 2, S, 'maru', '本山 北の朝倉城の奥', { far: true, tLazy: true }),
    blk('naC4', '一領具足の後備え', 0, -130, -220, 2, 0, 'chosokabe', '長宗我部 南の出だしの奥', { far: true, tLazy: true }),
    blk('naC5', '一領具足の後詰', 0, 130, -225, 2, 0, 'chosokabe', '長宗我部 南の出だしの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 UTC クラウドし（Opus・K781/K798 長宗我部編 c14 高尾城の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c14 は軽い型（chosokabe_kit.js）で表が無く、
//   本人の周りの金子元宅の手・長宗我部の援兵・先手の一領具足と段の小早川の手しかおらず、左右・奥に戦っている備は無かった。
//   布陣図（fujin_sat_chosokabe.py の c14＝金子元宅〔高尾城〕・長宗我部の加勢・金子の兵、小早川隆景・吉川元長・毛利の兵・宍戸元続・毛利の鉄砲）どおりに：
//   城の西の谷では金子の兵の手が宍戸元続の手と、東の野々市原の側では長宗我部の加勢の手が吉川元長の手と、東の奥の山の裾では金子の兵の二の手が毛利の鉄砲の手と、
//   戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。小早川隆景の本陣と毛利の兵の後備えは北の城の向こうの奥、金子の後備え・長宗我部の後詰は南の出だしの奥で待つ（far/tLazy）。
//   座標は c14 の置き場（本人 0,−40・麓 0,26・城の下 −6,48・尾根 −60,44・野々市原 30,6・抜け道 40,−70・本丸 −6,96〜126）にそろえ、
//   本人の道と段の敵の出所（x −60〜40）から打ち合う備は 120m 以上離す。?k781c14=0 で前
if (typeof location === 'undefined' || !/[?&]k781c14=0(&|$)/.test(location.search)) {
  FUJIN.c14_takao = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('tkC1', '金子の兵の手', 0, -185, -30, 1, 0, 'chosokabe', '金子 城の西の谷'),
    blkF('tkM1', '宍戸元続の手', 1, -185, -6, 1, S, 'mori', '毛利 西の谷へ回った手'),
    blkF('tkC2', '長宗我部の加勢の手', 0, 190, -40, 1, 0, 'chosokabe', '長宗我部 東の野々市原の側'),
    blkF('tkM2', '吉川元長の手', 1, 190, -16, 1, S, 'kikkawa', '吉川 野々市原へ出た手'),
    blkF('tkC3', '金子の兵の二の手', 0, 185, 62, 1, 0, 'chosokabe', '金子 東の奥の山の裾'),
    blkF('tkM3', '毛利の鉄砲の手', 1, 185, 86, 1, S, 'mori', '毛利 山の裾へ出た鉄砲'),
    blk('tkM4', '小早川隆景の本陣', 1, -115, 220, 2, S, 'kobayakawa', '小早川 北の城の向こうの奥', { far: true, tLazy: true }),
    blk('tkM5', '毛利の兵の後備え', 1, 120, 225, 2, S, 'mori', '毛利 北の城の向こうの奥', { far: true, tLazy: true }),
    blk('tkC4', '金子の後備え', 0, -130, -220, 2, 0, 'chosokabe', '金子 南の出だしの奥', { far: true, tLazy: true }),
    blk('tkC5', '長宗我部の後詰', 0, 130, -225, 2, 0, 'chosokabe', '長宗我部 南の出だしの奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 UTC クラウドし（Opus・K781/K798 長宗我部編 c03 渡川の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c03 は軽い型（chosokabe_kit.js）で表が無く、
//   本人の周りの元親の旗本・福留親政の手・先手の一領具足と段の一条の手しかおらず、左右・奥に戦っている備は無かった。
//   布陣図（fujin_sat_chosokabe.py の c03＝長宗我部元親・吉良親貞・香宗我部親泰・福留親政・一領具足〔上流を渡る〕、一条兼定・川岸の杭の一条の兵・加久見左衛門）どおりに：
//   西の上の瀬を渡った向こう岸の野では上流を渡った一領具足の手が加久見左衛門の手と、東の手前の岸では香宗我部親泰の手が杭の瀬を渡り返した一条の兵と、
//   東の向こう岸の奥では吉良親貞の手が川岸の杭の一条の兵と、戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   一条兼定の旗本の残りと中村の一条の兵は北の向こう岸の奥、長宗我部の後備え・一領具足の後詰は南の田の奥で待つ（far/tLazy）。
//   座標は c03 の置き場（本人 0,−40・法螺の台 26,−58・上の瀬 −30,36・西の岸 −10,54・兼定の本陣 8,108・中村 4,128〜148・川 z≈20）にそろえ、
//   本人の道と段の敵の出所（x −80〜70）から打ち合う備は 110m 以上離す。?k781c03=0 で前
if (typeof location === 'undefined' || !/[?&]k781c03=0(&|$)/.test(location.search)) {
  FUJIN.c03_shimanto = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('smC1', '上流を渡った一領具足の手', 0, -190, 40, 1, 0, 'chosokabe', '長宗我部 西の上の瀬の向こう岸'),
    blkF('smI1', '加久見左衛門の手', 1, -190, 64, 1, S, 'sagarifuji', '一条 西の向こう岸の野'),
    blkF('smC2', '香宗我部親泰の手', 0, 190, -36, 1, 0, 'chosokabe', '長宗我部 東の手前の岸'),
    blkF('smI2', '杭の瀬を渡り返した一条の兵', 1, 190, -12, 1, S, 'sagarifuji', '一条 東の杭の瀬を渡り返した手'),
    blkF('smC3', '吉良親貞の手', 0, 185, 62, 1, 0, 'chosokabe', '長宗我部 東の向こう岸の奥'),
    blkF('smI3', '川岸の杭の一条の兵', 1, 185, 86, 1, S, 'sagarifuji', '一条 東の川岸の杭'),
    blk('smI4', '一条兼定の旗本の残り', 1, -115, 225, 2, S, 'sagarifuji', '一条 北の向こう岸の奥', { far: true, tLazy: true }),
    blk('smI5', '中村の一条の兵', 1, 120, 230, 2, S, 'sagarifuji', '一条 北の中村の奥', { far: true, tLazy: true }),
    blk('smC4', '長宗我部の後備え', 0, -130, -220, 2, 0, 'chosokabe', '長宗我部 南の田の奥', { far: true, tLazy: true }),
    blk('smC5', '一領具足の後詰', 0, 130, -225, 2, 0, 'chosokabe', '長宗我部 南の田の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 UTC クラウドと（Sonnet・K781/K798 長宗我部編 c04 中富川の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c04 は表が無く、
//   本人の周りの元親の旗本・信親の手・先手の一領具足と段の三好だけで、左右・奥に戦っている備は無かった。
//   布陣図（fujin_sat_chosokabe.py の c04＝長宗我部元親・信親・香宗我部親泰・久武親直・一領具足、十河存保・三好の兵と鉄砲・赤沢宗伝）の並びで、
//   西の岸では香宗我部親泰の手が三好の兵と、東の岸では長宗我部親吉の手が三好の鉄砲と、川を挟んで戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   東の向こうの岸の奥では久武親直の手が赤沢宗伝の兵と打ち合う。十河存保の本陣と三好の後備えは勝瑞の側の北の奥、
//   長宗我部の後備え・一領具足の後詰は南の田の奥で待つ（far/tLazy）。座標は c04 の置き場（本人 0,−40・法螺の台 −22,−58・浅瀬 0,34・北の岸 2,46・十河の備 6,104・川 z≈20）にそろえ、
//   本人の道（x 0 付近）と段の敵の出所から打ち合う備は 110m 以上離す。?k781c04=0 で前
if (typeof location === 'undefined' || !/[?&]k781c04=0(&|$)/.test(location.search)) {
  const S = 0;   // facing：+z が S（0）
  FUJIN.c04_nakatomi = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('ntC1', '香宗我部親泰の手', 0, -190, 4, 1, 0, 'chosokabe', '長宗我部 西の岸の田'),
    blkF('ntM1', '西の岸の三好の兵', 1, -190, 40, 1, S, 'miyoshi', '三好 川向かいの西の岸'),
    blkF('ntC2', '長宗我部親吉の手', 0, 190, 0, 1, 0, 'chosokabe', '長宗我部 東の岸の田'),
    blkF('ntM2', '岸の三好の鉄砲', 1, 190, 36, 1, S, 'miyoshi', '三好 東の岸から撃つ鉄砲'),
    blkF('ntC3', '久武親直の手', 0, 185, 70, 1, 0, 'chosokabe', '長宗我部 東の向こうの岸の奥'),
    blkF('ntM3', '赤沢宗伝の兵', 1, 185, 94, 1, S, 'miyoshi', '三好 東の堤の奥'),
    blk('ntM4', '十河存保の本陣', 1, -115, 225, 2, S, 'miyoshi', '三好 北の勝瑞の側の奥', { far: true, tLazy: true }),
    blk('ntM5', '三好の後備え', 1, 120, 230, 2, S, 'miyoshi', '三好 勝瑞の向こうの奥', { far: true, tLazy: true }),
    blk('ntC4', '長宗我部の後備え', 0, -130, -220, 2, 0, 'chosokabe', '長宗我部 南の田の奥', { far: true, tLazy: true }),
    blk('ntC5', '一領具足の後詰', 0, 130, -225, 2, 0, 'chosokabe', '長宗我部 南の田の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 UTC クラウドし（Opus・K781/K798 長宗我部編 c05 十河城の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c05 は表が無く、
//   本人の周りの元親の旗本・香川親和の手・先手の一領具足と段の十河の兵だけで、城を囲む左右・奥に戦っている備は無かった。
//   布陣図（fujin_sat_chosokabe.py の c05＝長宗我部元親・信親・香宗我部親泰・久武親直・一領具足、十河存保・十河の兵）の並びで、
//   城の西の囲みでは香宗我部親泰の手が西の搦手から打って出た城兵と、東の囲みでは長宗我部信親の手が讃岐の後詰と、戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   城の東の奥の野では久武親直の手が十河の兵糧の運び手の兵と打ち合う。春日川の向こうの十河の後詰と讃岐の国衆は北の奥、
//   長宗我部の後備え・一領具足の後詰は南の田の奥で待つ（far/tLazy）。座標は c05 の置き場（本人 0,−40・法螺の台 22,−58・柵 −4,28・東の口 30,80・
//   讃岐の後詰の出所 50〜64,40〜96・裏口 −40,136・城 0,120）にそろえ、本人の道と段の敵の出所から打ち合う備は 120m 以上離し、林（±150,60〜70）の上には置かない。?k781c05=0 で前
if (typeof location === 'undefined' || !/[?&]k781c05=0(&|$)/.test(location.search)) {
  const S = 0;   // facing：+z が S（0）
  FUJIN.c05_sogo = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('sgC1', '香宗我部親泰の手', 0, -195, -4, 1, 0, 'chosokabe', '長宗我部 城の西の囲み'),
    blkF('sgM1', '西の搦手から打って出た城兵', 1, -195, 20, 1, S, 'miyoshi', '十河 城の西に打って出た手'),
    blkF('sgC2', '長宗我部信親の手', 0, 195, -6, 1, 0, 'chosokabe', '長宗我部 城の東の囲み'),
    blkF('sgM2', '讃岐の後詰の先手', 1, 195, 18, 1, S, 'miyoshi', '十河 東から城を助けに来た讃岐の兵'),
    blkF('sgC3', '久武親直の手', 0, 190, 112, 1, 0, 'chosokabe', '長宗我部 城の東の奥の野'),
    blkF('sgM3', '兵糧を運ぶ十河の兵', 1, 190, 136, 1, S, 'miyoshi', '十河 東の奥の兵糧の道'),
    blk('sgM4', '春日川の向こうの十河の後詰', 1, -120, 235, 2, S, 'miyoshi', '十河 北の春日川の奥', { far: true, tLazy: true }),
    blk('sgM5', '讃岐の国衆', 1, 125, 240, 2, S, 'miyoshi', '十河 北東の讃岐の奥', { far: true, tLazy: true }),
    blk('sgC4', '長宗我部の後備え', 0, -130, -220, 2, 0, 'chosokabe', '長宗我部 南の田の奥', { far: true, tLazy: true }),
    blk('sgC5', '一領具足の後詰', 0, 130, -225, 2, 0, 'chosokabe', '長宗我部 南の田の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 UTC クラウドし（Opus・K781/K798 長宗我部編 c08 下田城の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c08 は表が無く、
//   本人の周りの元親の旗本・盛親の手・先手の一領具足と段の北条の浜の兵・城兵だけで、左右・奥に戦っている備は無かった。
//   布陣図（fujin_sat_chosokabe.py の c08＝長宗我部元親・九鬼嘉隆・脇坂安治・加藤嘉明の舟手、清水康英・北条の城兵・北条の水軍）どおりに：
//   西の浜では舟から上がった九鬼嘉隆の手が北条の浜の兵と、東の浜では脇坂安治の手が北条の水軍の兵と、東の奥の海側の曲輪の下では
//   加藤嘉明の手が打って出た北条の城兵と、戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   清水康英の本丸の兵と北条の城兵の残りは城の北の奥。南は海なので、豊臣の水軍の後詰は浜の東西の端で待つ（far/tLazy）。
//   座標は c08 の置き場（本人 0,−58・法螺の台 30,−66・浜の柵 −4,4・大手 0,80・城 0,110・岸 z≈−86・林 ±120〜130,40〜50）にそろえ、
//   本人の道（x 0 付近）と段の敵の出所・田（x −90〜96）から打ち合う備は 110m 以上離し、林と海の上には置かない。?k781c08=0 で前
if (typeof location === 'undefined' || !/[?&]k781c08=0(&|$)/.test(location.search)) {
  const S = 0;   // facing：+z が S（0）
  FUJIN.c08_shimoda = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('sdK1', '九鬼嘉隆の手', 0, -200, -50, 1, 0, 'kuki', '豊臣の水軍 西の浜に上がった手'),
    blkF('sdH1', '北条の浜の兵', 1, -200, -26, 1, S, 'hojo', '北条 西の浜の守り'),
    blkF('sdW1', '脇坂安治の手', 0, 200, -52, 1, 0, 'toyotomi', '豊臣の水軍 東の浜に上がった手'),
    blkF('sdH2', '北条の水軍の兵', 1, 200, -28, 1, S, 'hojo', '北条 東の浜の舟手'),
    blkF('sdA1', '加藤嘉明の手', 0, 195, 112, 1, 0, 'toyotomi', '豊臣の水軍 東の奥の海側の曲輪の下'),
    blkF('sdH3', '海側の曲輪から打って出た北条の兵', 1, 195, 136, 1, S, 'hojo', '北条 海側の曲輪の城兵'),
    blk('sdH4', '清水康英の本丸の兵', 1, -115, 230, 2, S, 'hojo', '北条 城の北の奥', { far: true, tLazy: true }),
    blk('sdH5', '北条の城兵の残り', 1, 120, 235, 2, S, 'hojo', '北条 城の北東の奥', { far: true, tLazy: true }),
    blk('sdK2', '豊臣の水軍の後詰', 0, -165, -76, 2, 0, 'kuki', '豊臣の水軍 西の浜の端', { far: true, tLazy: true }),
    blk('sdC1', '長宗我部の舟子の後備え', 0, 165, -78, 2, 0, 'chosokabe', '長宗我部 東の浜の端', { far: true, tLazy: true }),
  ] };
}
// 12/08 UTC クラウドし（Opus・K781/K798 長宗我部編 c09 黄石山城の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c09 は表が無く、
//   本人の周りの元親の旗本・盛親の手・先手の一領具足と段の朝鮮の城兵だけで、山城を囲む右軍の左右・奥に戦っている備は無かった。
//   布陣図（fujin_sat_chosokabe.py の c09＝長宗我部元親・加藤清正・黒田長政・鍋島直茂・長宗我部の兵、郭䞭・趙宗道・白士霖・朝鮮の城兵）の並びで、
//   山城の西の裾では加藤清正の手が西の出丸から打って出た城兵と、東の裾では黒田長政の手が安陰から城を助けに来た朝鮮の加勢と、
//   東の奥の曲輪の下では鍋島直茂の手が東の曲輪の城兵と、夜の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   郭䞭の本丸の兵と白士霖の手（後に搦手から逃げる）は城の北の奥、毛利秀元の右軍の後備えと長宗我部の後備えは南の野の奥で待つ（far/tLazy）。
//   座標は c09 の置き場（本人 0,−40・柵 0,22・坂 −8,46・門 4,92・搦手 30,98・城 4,112・山の道 x≈0・西の丘と林 −140,40・東の丘と林 140,60・南の丘 0,−150）にそろえ、
//   本人の道と段の敵の出所（x −60〜50）から打ち合う備は 140m 以上離し、林の上には置かない。朝鮮の旗は戦の foeLook と同じ ming。?k781c09=0 で前
if (typeof location === 'undefined' || !/[?&]k781c09=0(&|$)/.test(location.search)) {
  const S = 0;   // facing：+z が S（0）
  FUJIN.c09_koseki = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('ksJ1', '加藤清正の手', 0, -205, -12, 1, 0, 'janome', '右軍 山城の西の裾'),
    blkF('ksK1', '西の出丸から打って出た城兵', 1, -205, 12, 1, S, 'ming', '朝鮮 城の西に打って出た手'),
    blkF('ksJ2', '黒田長政の手', 0, 205, -2, 1, 0, 'kuroda', '右軍 山城の東の裾'),
    blkF('ksK2', '安陰の加勢', 1, 205, 22, 1, S, 'ming', '朝鮮 東から城を助けに来た兵'),
    blkF('ksJ3', '鍋島直茂の手', 0, 190, 128, 1, 0, 'toyotomi', '右軍 東の奥の曲輪の下'),
    blkF('ksK3', '東の曲輪の城兵', 1, 190, 152, 1, S, 'ming', '朝鮮 東の曲輪の守り'),
    blk('ksK4', '郭䞭の本丸の兵', 1, -115, 230, 2, S, 'ming', '朝鮮 城の北の奥', { far: true, tLazy: true }),
    blk('ksK5', '白士霖の手', 1, 120, 235, 2, S, 'ming', '朝鮮 城の北東の奥', { far: true, tLazy: true }),
    blk('ksJ4', '毛利秀元の右軍の後備え', 0, -130, -220, 2, 0, 'mori', '右軍 南の野の奥', { far: true, tLazy: true }),
    blk('ksC1', '長宗我部の後備え', 0, 130, -225, 2, 0, 'chosokabe', '長宗我部 南の野の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 UTC クラウドえ（Sonnet・K781 長宗我部編 c12 岡本城の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c12 は表が無く、
//   本人の周りの久武親信の手・福留親政の侍・先手の一領具足と城の坂・木戸・曲輪の土居の兵だけで、左右・奥に戦っている備は無かった。
//   布陣図（fujin_sat_chosokabe.py の c12＝久武親信・長宗我部の兵と一領具足、土居清良・鉄砲と伏兵の土居の兵）の並びで、
//   西の谷では長宗我部の兵が土居の伏兵と、東の谷では一領具足が土居の鉄砲と、山の木立を挟んで戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   東の奥の三間の野では福留親政の手が土居の兵と打ち合う。土居の後備えと鉄砲の残りは城の北の奥、
//   長宗我部の後備え・一領具足の後詰は南の谷の奥で待つ（far/tLazy）。座標は c12 の置き場（本人 0,−40・坂 0,30・木戸 4,70・本丸 0,118・丘と林 ±60〜80）の外にそろえ、
//   本人の道（x 0 付近）と段の敵の出所から打ち合う備は 110m 以上離す。?k781c12=0 で前
if (typeof location === 'undefined' || !/[?&]k781c12=0(&|$)/.test(location.search)) {
  const S = 0;   // facing：+z が S（0）
  FUJIN.c12_okamoto = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('okC1', '西の谷の長宗我部の兵', 0, -190, -10, 1, 0, 'chosokabe', '長宗我部 西の谷'),
    blkF('okD1', '土居の伏兵', 1, -190, 24, 1, S, 'miyoshi', '土居 西の谷の木立に伏せた兵'),
    blkF('okC2', '東の谷の一領具足', 0, 195, -6, 1, 0, 'chosokabe', '長宗我部 東の谷'),
    blkF('okD2', '土居の鉄砲', 1, 195, 28, 1, S, 'miyoshi', '土居 東の谷の木立から撃つ鉄砲'),
    blkF('okC3', '福留親政の手', 0, 185, 96, 1, 0, 'chosokabe', '長宗我部 東の三間の野'),
    blkF('okD3', '三間の土居の兵', 1, 185, 120, 1, S, 'miyoshi', '土居 東の三間の野'),
    blk('okD4', '土居清良の後備え', 1, -115, 225, 2, S, 'miyoshi', '土居 城の北の奥', { far: true, tLazy: true }),
    blk('okD5', '土居の鉄砲の残り', 1, 120, 230, 2, S, 'miyoshi', '土居 城の北の向こうの奥', { far: true, tLazy: true }),
    blk('okC4', '長宗我部の後備え', 0, -130, -220, 2, 0, 'chosokabe', '長宗我部 南の谷の奥', { far: true, tLazy: true }),
    blk('okC5', '一領具足の後詰', 0, 130, -225, 2, 0, 'chosokabe', '長宗我部 南の谷の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 UTC クラウドし（Opus・K781 長宗我部編 c11 八流の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c11 は表が無く、
//   本人の周りの元親の旗本・親泰の手・先手の一領具足と段の安芸の兵だけで、浜の道の左右・奥に戦っている備は無かった。
//   布陣図（fujin_sat_chosokabe.py の c11＝長宗我部元親・香宗我部親泰・吉良親貞・福留親政・一領具足、安芸国虎・安芸の兵・黒岩越前）の並びで、
//   西の野では吉良親貞の手が安芸の兵と、東の野では福留親政の手が安芸の兵と、東の奥（安芸城の手前の東）では一領具足の別手が安芸の侍の手と、
//   戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。安芸の城兵の残りと国虎の後備えは城の北の奥、
//   長宗我部の後備え・一領具足の後詰は南の野の奥で待つ（far/tLazy）。座標は広げる前の物差し（下の wideFujin() が倍をかける）で、
//   c11 の置き場（本人 0,−40・法螺の台 −26,−56・浜道 6,28・松原 14,52・城 0,104・田 x −120〜60・林 −170,40／54,52／60,90）にそろえ、
//   本人の道と段の敵の出所（x −70〜54）から打ち合う備は 140m 以上離し、林の上には置かない。安芸の旗は戦の foeLook と同じ janome。?k781c11=0 で前
if (typeof location === 'undefined' || !/[?&]k781c11=0(&|$)/.test(location.search)) {
  const S = 0;   // facing：+z が S（0）
  FUJIN.c11_yanagare = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('ynC1', '吉良親貞の手', 0, -210, -20, 1, 0, 'chosokabe', '長宗我部 西の野'),
    blkF('ynA1', '安芸の西の手', 1, -210, 4, 1, S, 'janome', '安芸 西の野'),
    blkF('ynC2', '福留親政の手', 0, 200, -10, 1, 0, 'chosokabe', '長宗我部 東の野'),
    blkF('ynA2', '安芸の東の手', 1, 200, 14, 1, S, 'janome', '安芸 東の野'),
    blkF('ynC3', '一領具足の別手', 0, 190, 110, 1, 0, 'chosokabe', '長宗我部 東の奥 安芸城の手前の東'),
    blkF('ynA3', '安芸の侍の手', 1, 190, 134, 1, S, 'janome', '安芸 東の奥 城の東の守り'),
    blk('ynA4', '安芸国虎の後備え', 1, -115, 230, 2, S, 'janome', '安芸 城の北の奥', { far: true, tLazy: true }),
    blk('ynA5', '安芸の城兵の残り', 1, 120, 235, 2, S, 'janome', '安芸 城の北東の奥', { far: true, tLazy: true }),
    blk('ynC4', '長宗我部の後備え', 0, -110, -220, 2, 0, 'chosokabe', '長宗我部 南の野の奥', { far: true, tLazy: true }),
    blk('ynC5', '一領具足の後詰', 0, 130, -225, 2, 0, 'chosokabe', '長宗我部 南の野の奥', { far: true, tLazy: true }),
  ] };
}
// 12/08 UTC クラウドさ（Opus・K781 長宗我部編 c13 引田の戦い「左右と奥にも布陣図どおりの軍勢が見え、戦っている事」）：c13 は表が無く、
//   本人の周りの元親の旗本・香川親和の手・先手の一領具足と段の仙石の兵だけで、浜と松原の左右・奥に戦っている備は無かった。
//   布陣図（fujin_sat_chosokabe.py の c13＝長宗我部元親・香宗我部親泰・長宗我部信親・一領具足×2、仙石秀久・羽柴の兵×2・十河の兵）の並びで、
//   西の畑の外れでは香宗我部親泰の手が十河の兵と、東の野では長宗我部信親の手が羽柴の兵と、東の奥（引田の浦の手前）では一領具足の別手が
//   仙石の二の手と、戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。仙石の後備えと十河の兵の残りは浜の北の奥、
//   長宗我部の後備え・一領具足の後詰は南の畑の奥で待つ（far/tLazy）。座標は広げる前の物差し（下の wideFujin() が倍をかける）で、
//   c13 の置き場（本人 0,−40・法螺の台 −24,−60・浜 4,26・松原 −10,50・伏せ場 40,60・浜道 14,80・秀久 6,102・舟着き 40〜60,110〜134・坂 −40〜−6,110〜154・
//   林 50,50／−60,70／−170,60）にそろえ、本人の道と段の敵の出所（x −40〜60）から打ち合う備は 140m 以上離し、林の上には置かない。
//   仙石の旗は戦の foeLook と同じ eiraku、十河は miyoshi。?k781c13=0 で前
if (typeof location === 'undefined' || !/[?&]k781c13=0(&|$)/.test(location.search)) {
  const S = 0;   // facing：+z が S（0）
  FUJIN.c13_hiketa = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('hkC1', '香宗我部親泰の手', 0, -200, -16, 1, 0, 'chosokabe', '長宗我部 西の畑の外れ'),
    blkF('hkM1', '十河の兵', 1, -200, 8, 1, S, 'miyoshi', '十河 西の畑の外れ'),
    blkF('hkC2', '長宗我部信親の手', 0, 200, -6, 1, 0, 'chosokabe', '長宗我部 東の野'),
    blkF('hkS1', '羽柴の兵', 1, 200, 18, 1, S, 'eiraku', '仙石 東の野'),
    blkF('hkC3', '一領具足の別手', 0, 195, 116, 1, 0, 'chosokabe', '長宗我部 東の奥 引田の浦の手前'),
    blkF('hkS2', '仙石の二の手', 1, 195, 140, 1, S, 'eiraku', '仙石 東の奥 浦の浜'),
    blk('hkS3', '仙石の後備え', 1, -120, 230, 2, S, 'eiraku', '仙石 浜の北の奥', { far: true, tLazy: true }),
    blk('hkM2', '十河の兵の残り', 1, 125, 235, 2, S, 'miyoshi', '十河 浜の北東の奥', { far: true, tLazy: true }),
    blk('hkC4', '長宗我部の後備え', 0, -110, -220, 2, 0, 'chosokabe', '長宗我部 南の畑の奥', { far: true, tLazy: true }),
    blk('hkC5', '一領具足の後詰', 0, 130, -225, 2, 0, 'chosokabe', '長宗我部 南の畑の奥', { far: true, tLazy: true }),
  ] };
}
// 11/19 係（天王寺レベルの軍勢）：パソコンでこの表が立てる本物の兵の数（塊は 44 人・無い行は 36 人まで・列の将を足す）。
//   戦の上限（realCap）にこの分を足すと、筋書きの寄せ・新手の空きが表を足す前と同じになる（設楽原・本能寺）
// 12/07 クラウドわ（K781 北条編 h10 小田原の陣）：h10 は豊臣編 t12 の小田原の戦場と両軍（ODAWARA_ARMY）を側を入れ替えて丸ごと建てるのに、
//   この表は def.key で引くので豊臣編の本物の備（石垣山の秀吉・堀・小早川、早川口の外の宇喜多、北西の信雄、北の秀次、東岸の徳川十五備）が一つも立たず、
//   総構えの外は陣立ての表の軽い兵だけだった。d11・u12 と同じく行の side を入れ替えて同じ備を立てる（豊臣方 team 1・北条方 team 0）。
//   上限 realCap は t12 の物（パソコンは表の分 fujinRealN('t12_odawara') が足してある）を写しているので増えない。?k781h10=0 で前
if (typeof location === 'undefined' || !/[?&]k781h10=0(&|$)/.test(location.search)) FUJIN.h10_odawara_h = flipT(FUJIN.t12_odawara);
// 12/08 K823 クラウド長K828（長の頼み：もしも編は表が無く、段の敵だけで本物の兵の山 113〜172・敵 1〜18＝天王寺の物差し〔本物 233・敵 50〕に届かなかった）：謙信・川中島の二戦に置く（信玄・高松は bot が釣られて段を落としたので置かない）。
//   左右で初めから打ち合う前の備（blkF）と、その後ろで構えて待つ二の備（blk・近い敵とだけ打ち合う・前の備が討ち減らされても場が空にならない）と、奥の後詰（far・tLazy）を置く。誰がどの備かは史実に無いもしもの推（docs/requirements の各もしもの15分設計と布陣図 fujin_sat_if.py の家と将）。
//   段の場所・道・湧き所の上には置かない。?k823if=0 で前のまま
if (typeof location === 'undefined' || !/[?&]k823if=0(&|$)/.test(location.search)) {
  const E = Math.PI / 2, W = -Math.PI / 2, N = Math.PI, S = 0;   // facing：+x が E、+z が S（0）
  const O = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2] };
  const FAR = { far: true, tLazy: true };
  // 信玄、上洛：表を足すと act bot の二本目が、町口の守りの段で渡しの辺りへ戻って斬り合い段を落とした（12/08）ので、この戦は表を置かない
  // 謙信、上洛（手取川の地面）：織田（南・+z）と上杉（北・−z）。槍列 (2,70)・浅瀬 (2,12)〜(2,28)・脇 (−56,66)・下流の騎馬 (40,40) を避け、東西の端で打ち合う
  // 12/09 クラウドす K834：手取川の地面（TEDO_WORLD）は tedorigawa/wide.js で東西と南へ 230 に広がり済み。WIDE_IDS で広げる時は織田編と同じく東西の外（|x|≧100）の備だけ外へ（tdWideMap）。川・浅瀬・槍列・脇・下流の段の場所はそのまま
  FUJIN.if05_kenshin = { ...O, wideMap: tdWideMap, rows: [
    blkF('i5O1', '柴田勝家の手', 0, -124, 54, 2, N, 'oda', '織田 西の岸'),
    blk('i5O1b', '柴田勝家の手の二の備', 0, -124, 72, 2, N, 'oda', '織田 西の岸の後ろ'),
    blkF('i5U1', '上杉の渡河の先手', 1, -124, 28, 2, S, 'uesugi', '上杉 西の岸（渡った先手）'),
    blk('i5U1b', '上杉の渡河の先手の二の備', 1, -124, 10, 2, S, 'uesugi', '上杉 西の岸（渡った先手）の後ろ'),
    blkF('i5O2', '佐々成政の手', 0, 118, 60, 2, N, 'oda', '織田 東の岸'),
    blk('i5O2b', '佐々成政の手の二の備', 0, 118, 78, 2, N, 'oda', '織田 東の岸の後ろ'),
    blkF('i5U2', '上杉の下流の手', 1, 118, 34, 2, S, 'uesugi', '上杉 東の岸（渡った手）'),
    blk('i5U2b', '上杉の下流の手の二の備', 1, 118, 16, 2, S, 'uesugi', '上杉 東の岸（渡った手）の後ろ'),
    blk('i5O3', '織田の後詰', 0, -70, 200, 2, N, 'oda', '織田 南の奥', FAR),
    blk('i5U3', '上杉の本隊の後備え', 1, -90, -170, 2, S, 'uesugi', '上杉 北の奥', FAR),
    blk('i5U4', '上杉の旗本の脇備え', 1, 110, -160, 2, S, 'uesugi', '上杉 北の奥', FAR),
  ] };
  // 備中高松、信長親征：表を足すと act bot が三本とも、段の場所の外の毛利の備へ斬りかかって任務の段を落とした（12/08）ので、この戦は表を置かない（段の寄せと遠景のまま）
  // 川中島、啄木鳥の成功（八幡原の地面）：本人は武田の別働隊（team 0）。上杉は八幡原で武田の本隊と別働隊に挟まれる。
  //   別働隊の道（−100,−172 → −8,−128 → 4,−86 → −4,−48 → −10,−20）と本陣 (10,90)・典厩 (30,30)・横 (12,10) を避け、八幡原の西と東で本隊と上杉が打ち合う。
//   act bot（12/08）：段の場所や道から五十m ほどの備へ本人が斬りかかって任務の場所へ着けず落ちたので、どの備も段の場所・道から七十五m 以上離す
  FUJIN.if08_kawanakajima = { ...O, rows: [
    blkF('i8T1', '武田の本隊 諸角の手', 0, -78, 50, 2, N, 'takeda', '武田の本隊 八幡原の西'),
    blk('i8T1b', '武田の本隊 諸角の手の二の備', 0, -78, 68, 2, N, 'takeda', '武田の本隊 八幡原の西の後ろ'),
    blkF('i8U1', '上杉の車懸り 柿崎の手', 1, -78, 26, 2, S, 'uesugi', '上杉 八幡原の西'),
    blk('i8U1b', '上杉の車懸り 柿崎の手の二の備', 1, -78, 8, 2, S, 'uesugi', '上杉 八幡原の西の後ろ'),
    blkF('i8T2', '武田の本隊 穴山の手', 0, 112, 52, 2, N, 'takeda', '武田の本隊 八幡原の東'),
    blk('i8T2b', '武田の本隊 穴山の手の二の備', 0, 112, 70, 2, N, 'takeda', '武田の本隊 八幡原の東の後ろ'),
    blkF('i8U2', '上杉の車懸り 本庄の手', 1, 112, 28, 2, S, 'uesugi', '上杉 八幡原の東'),
    blk('i8U2b', '上杉の車懸り 本庄の手の二の備', 1, 112, 10, 2, S, 'uesugi', '上杉 八幡原の東の後ろ'),
    blk('i8T3', '武田の本隊の後備え', 0, 60, 160, 2, N, 'takeda', '武田 北の奥（八幡社の後ろ）', FAR),
    blk('i8U3', '上杉の後備え 直江の手', 1, -130, -60, 2, S, 'uesugi', '上杉 西の奥', FAR),
    blk('i8U4', '上杉の小荷駄', 1, 110, -110, 2, S, 'uesugi', '上杉 南東の奥', FAR),
  ] };
}

// 12/08 クラウドす（K781 もしも編 if03 金ヶ崎、塞がれた退き口）：織田編の金ヶ崎と同じ地面なので、同じ表（退き道の東西の脇に織田・徳川の備・北の奥に朝倉の追手）をそのまま使う。
//   段の場所（麓の木戸 (8,−40)・川の砦・谷の口 (−46,136)・尾根道 (−6,70)〜(−22,96)・峠 (−64,170)）は表の備（x は ±76 より外・朝倉は z −120 より北）から十二m 以上離れている。?k781if03=0 で前のまま
if (FUJIN.kanegasaki && (typeof location === 'undefined' || !/[?&]k781if03=0(&|$)/.test(location.search))) FUJIN.if03_kanegasaki = FUJIN.kanegasaki;
// 12/08 クラウドし（K781 もしも編 if06 本能寺、信長の脱出）：織田編の本能寺と同じ地面だが、織田編の表（honnoji）は寺の四方の通り（油小路 x −164・六角 z −30）を
//   明智の塊で埋めていて、この戦の逃げ道（裏門→油小路→六角→二条の西の門→東の町口）の上に立つので使わない。
//   布陣図（fujin_sat_if.py の if06＝織田信忠・村井貞勝〔二条御所〕・信長の小姓〔裏手の路地〕×明智およそ一万三千）の並びで、
//   東の町の通り（x 81）では二条から打って出た村井貞勝の手が明智光忠の手と、二条御所の北東の野では信忠の馬廻が明智の寄せと、戦の初めから打ち合う（寄れば打ち合う blkF。どの将がどこかは推）。
//   寺の南の蛸薬師と東の町の通りの南には明智の後備え、西の奥と東の奥に明智の本隊の残りが待つ（far/tLazy）。
//   逃げ道と段の敵の出所から、打ち合う備は七十m 以上、待つ備は八十m 以上離す。?k781if06=0 で前
if (typeof location === 'undefined' || !/[?&]k781if06=0(&|$)/.test(location.search)) {
  const N = Math.PI, S = 0;   // facing：+z が S（0）
  FUJIN.if06_honnoji = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('h6O1', '村井貞勝の手', 0, 81, 46, 1, S, 'oda', '織田 東の町の通り（二条から打って出た手）', { w: 8 }),
    blkF('h6A1', '明智光忠の手', 1, 81, 72, 1, N, 'akechi', '明智 東の町の通り', { w: 8 }),
    blkF('h6O2', '織田信忠の馬廻', 0, 108, -100, 1, N, 'oda', '織田 二条御所の北東'),
    blkF('h6A2', '二条へ寄せる明智の手', 1, 108, -126, 1, S, 'akechi', '明智 二条御所の北東'),
    blk('h6A3', '明智の後備え 町の通りの南', 1, 27, 66, 1, N, 'akechi', '明智 町の通りの南', { far: true, tLazy: true, w: 8 }),
    // 12/24 08 UTC クラウドせ（if06 の直した形 ?k1224if06st=1 の act bot --mobile：この待つ備〔(-76,119)〕は内塀の口 (-80,79) から四十m で、本人が口へ寄ると起きて
    //   寺の内 (-48,80) まで押し入り、本人が追い回されて寺の東の外 (-4,60) へ流れ内塀の口の段（上限70秒）が時切れで負けた）→待つ備は道から八十m の決まりどおり南へ四十m 退ける。
    //   直した形の時だけ・?k1224tako=0 で前
    // 12/24 22 UTC クラウドせ（既定の形の act bot --mobile 212秒★★3回：この備が段で起こされ、裏門 (−152,77) の本人へ寺の南の築地 z104 越しに向かい、弓が (−57,103) の塀ぎわで20秒止まった）
    //   →持ち場で待たせる（noEngage を書いて _neHold＝fujin_wake に起こさせない。寄った者とは打ち合う）。直した後 708秒 達成・蛸薬師の止まり 0。?k1224h6=0 で前
    blk('h6A4', '明智の後備え 蛸薬師の東', 1, -76, (typeof location !== 'undefined' && /[?&]k1224if06st=1\b/.test(location.search) && !/[?&]k1224tako=0\b/.test(location.search)) ? 160 : 119, 1, N, 'akechi', '明智 蛸薬師', { far: true, tLazy: true, ...(typeof location !== 'undefined' && /[?&]k1224h6=0(&|$)/.test(location.search) ? {} : { noEngage: true }) }),
    blk('h6A5', '明智光秀の本隊の残り', 1, -205, -110, 2, S, 'akechi', '明智 西の奥', { far: true, tLazy: true }),
    blk('h6A6', '明智の後詰', 1, 180, 70, 2, N, 'akechi', '明智 東の奥', { far: true, tLazy: true }),
    // 12/16 Kaito（kaito「信忠・摂津の衆が駆けつけて 3000 対 1万3000」「目の前にスポーンは良くない」）：駆けつける織田方は、開戦の時から京の外れの端に居る
    //   （妙覚寺の信忠の本隊＝北の室町の通りの先・京の馬廻＝東の端・摂津の衆の先手＝南の東寺口の道）。段で組む援軍はこの端から通りを駆けて来る（b_if06_honnoji.js arriveAlly）
    blk('h6O3', '織田信忠の本隊（妙覚寺）', 0, 54, -200, 2, S, 'oda', '織田 北の室町の通りの先', { far: true, tLazy: true }),
    blk('h6O4', '京の馬廻', 0, 205, -27, 1, -N / 2, 'oda', '織田 東の端', { far: true, tLazy: true }),
    blk('h6O5', '摂津の衆の先手（高山・中川・池田）', 0, 27, 205, 2, N, 'oda', '織田 南の東寺口の道', { far: true, tLazy: true }),
  ] };
}
// 12/08 クラウドわ（K834）：今川編 i01〜i07・i14 の布陣表は上の倍の後で書かれていて倍になっていなかった（広げた野の半分の所＝城や段の湧き所に備が立つ）→表を全部書いた後でもう一度かける（倍済みの表は飛ばす）
wideFujin();
// 12/08 クラウドす（K781 もしも編 if09 山崎、明智に味方が集まる）：豊臣編の山崎と同じ地面なので、同じ表（川の北に明智の備十八・南の奥に羽柴の後備え十四）をそのまま使う。
//   倍（wideFujin）を掛けた後の同じ物を指す。段の場所（中川の陣・天王山の裾・南の街道・東の岸・浅瀬）は豊臣編の山崎の段と同じ帯（z −90〜110）。?k781if09=0 で表無し
if (FUJIN.t01_yamazaki && (typeof location === 'undefined' || !/[?&]k781if09=0(&|$)/.test(location.search))) FUJIN.if09_yamazaki = FUJIN.t01_yamazaki;
// 12/08 クラウドす（K781 もしも編 if10 賤ヶ岳、退かない利家）：同じ地面でも豊臣編の賤ヶ岳の表は使わない（act bot：柴田の備 1〜6〔一塊44人×3〕が湖の西の岸の
//   段の道〔湖畔→西の岸→茂山の裾〕の上に立ち、本人が段5 で備に絡まれて刻限切れ）。布陣図（fujin_sat_if.py の if10＝t02_shizugatake の写しに前田の動き）どおり、
//   堂木山の北の野で木下一元の手×佐久間の別手、岩崎山の北で高山右近の手×柴田の先手の別手、東野山の西で堀秀政の手×柴田の東の手が初めから打ち合う（誰がどちらかは推）。
//   勝家の本隊の奥は柳ヶ瀬への坂の北、前田の後備えは茂山の西の奥、羽柴秀長の手は田上山、秀吉の旗本は木ノ本（far/tLazy）。段の場所と道（大岩山・賤ヶ岳への道・物見・西の肩・
//   湖の西の岸・茂山の裾・坂の口）と段の湧き所から 45 以上（広げて 70m 以上）離した。座標は賤ヶ岳の広げる前の物差しに倍をかける。?k781if10=0 で表無し
if (typeof location === 'undefined' || !/[?&]k781if10=0(&|$)/.test(location.search)) {
  const k = wideOf('t02_shizugatake'), FA = Math.PI, FB = 0;   // 羽柴は北（柴田）へ・柴田は南（羽柴）へ向く
  const q = (r) => ({ ...r, x: r.x * k, z: r.z * k });
  FUJIN.if10_shizugatake = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
    blkF('szI1', '木下一元の手', 0, -80, -150, 2, FA, 'toyotomi', '羽柴 堂木山の北の野'),
    blkF('szI2', '佐久間の別手', 1, -58, -170, 2, FB, 'sakuma', '佐久間 堂木山の北の野'),
    blkF('szI3', '高山右近の手', 0, 55, -18, 2, FA, 'toyotomi', '羽柴 岩崎山の北'),
    blkF('szI4', '柴田の岩崎山の手', 1, 76, -38, 2, FB, 'kari', '柴田 岩崎山の北'),
    blkF('szI5', '堀秀政の手', 0, 222, -128, 2, FA, 'toyotomi', '羽柴 東野山の西'),
    blkF('szI6', '柴田の東の手', 1, 200, -150, 2, FB, 'kari', '柴田 東野山の西'),
    blk('szI7', '柴田勝家の本隊の奥', 1, -110, -240, 2, FB, 'kari', '柴田 柳ヶ瀬への坂の北の奥', { far: true, tLazy: true }),
    blk('szI8', '前田の後備え', 1, -220, -60, 2, FB, 'maeda', '前田 茂山の西の奥', { far: true, tLazy: true }),
    blk('szI9', '羽柴秀長の手', 0, 300, 190, 2, FA, 'toyotomi', '羽柴 田上山', { far: true, tLazy: true }),
    blk('szIa', '秀吉の旗本', 0, 222, 280, 2, FA, 'toyotomi', '羽柴 木ノ本', { far: true, tLazy: true }),
  ].map(q) };
}
// 12/08 クラウドせ（K781 もしも編 if04 桶狭間、義元の生還）：新しい場（清洲城・五条川）なので表を新しく書く。布陣図（fujin_sat_if.py の if04＝清洲城の柴田・佐久間・森・丹羽／前田・木下・池田・簗田・毛利×今川の岡部・朝比奈・松平・鵜殿／三浦・瀬名・葛山・関口）の並び。
//   段の場所（大手門 (−100,0)・柵 (8,0)・川沿い (8,−34)・夜道 (58,−24)・騎馬 (84,−44)・本陣 (116,−36)・旗 (128,−42)）と段の敵の出所から、待つ備は八十m 以上離す（far/tLazy・寄れば本物）。
//   左右の打ち合い（b_if04_okehazama.js の sideClash：川の上手 z −150・下手 z 150・本陣の南 (150,80)）とは重ねない。どの将がどこかは推。?k781if04=0 で前
if (typeof location === 'undefined' || !/[?&]k781if04=0(&|$)/.test(location.search)) {
  const E = Math.PI / 2, Wf = -Math.PI / 2;   // facing：+x が E
  FUJIN.if04_okehazama = { tRoom: -20, tRoomPC: 0, withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, rows: [
    blk('o4O1', '池田恒興の城の守り', 0, -150, -30, 1, E, 'oda', '織田 清洲城の内', { far: true, tLazy: true }),
    blk('o4O2', '木下藤吉郎の手', 0, -70, -100, 1, E, 'oda', '織田 城の北の町はずれ', { far: true, tLazy: true }),
    blk('o4O3', '丹羽長秀の手', 0, -60, 110, 1, E, 'oda', '織田 城の南の町はずれ', { far: true, tLazy: true }),
    blk('o4I1', '鵜殿長照の後備え', 1, 110, 70, 1, Wf, 'imagawa', '今川 川向こうの南', { far: true, tLazy: true }),
    blk('o4I2', '葛山氏元の後備え', 1, 120, -150, 1, Wf, 'imagawa', '今川 川向こうの北', { far: true, tLazy: true }),
    blk('o4I3', '今川義元の旗本の後詰', 1, 240, -50, 2, Wf, 'imagawa', '今川 本陣の奥', { far: true, tLazy: true }),
  ] };
}
// 12/13 kaito「戦場を広くしたせいで、昔の位置に敵と味方の部隊が残って、味方の陣地に敵がいる」：もしも編 if04 の表は上の二度目の倍の後で書かれ、
//   戦場（段の場所・丘・川・左右の打ち合い）だけが倍になり、待つ備は前の座標のまま立っていた→表を全部書いた後で三度目をかける（倍済みの表は飛ばす）
// 12/14 四家の編（毛利・島津・長宗我部・伊達）の名のある備を足す（house_deep.js・kaito「織田・豊臣・徳川以外も濃い戦に」）
deepHouses(FUJIN, blk, blkF);
wideFujin();
export function fujinRealN(id) {
  const T = FUJIN[id]; if (!T) return 0;
  let n = 0;
  for (const r of T.rows) n += r.blocks && r.blocks.length ? r.blocks.length * (r.blockMax || 44) + r.blocks.filter((b) => b.lead).length : Math.max(8, Math.min(36, Math.round((r.count || 100) * 0.12))) + (r.leaders || []).length;
  // 11/27 クラウド17（司令塔：パソコンの本物が数千で1コマ100ms 超・頁が固まった）：パソコンの上限に足す表の分は二百五十で頭打ち（六百では本物約八百八十・1コマ42〜74ms）（本人の近くから立ち、遠い備は近づけば立つ）
  return Math.min(n, T.pcAdd ?? 250);
}
// 12/14 もしも編の濃さ（kaito 12/14「織田・豊臣・徳川以外も、濃い戦になってる？ if 含めて」）：表の無かったもしもの三戦に、同じ戦場の元の戦の表を写す
//   （if07 備中高松＝毛利編 m10 の表を側を入れ替えて・羽柴が味方。if12 小田原＝豊臣編 t12 の表のまま・豊臣が味方。if15 大坂＝番外 x15 の表〔天王寺の表＋七手組・大野〕を
//   側を入れ替えて・豊臣が味方）。元の表は倍（wideFujin）を掛け済みの物を指すので、同じ倍の戦場にそのまま合う。将を本人の道へ付け直さない（noAttach）。?k1214iffj=0 か ?ifkosa=0 で前
if (typeof location === 'undefined' || !/[?&](k1214iffj|ifkosa)=0(&|$)/.test(location.search)) {
  if (FUJIN.m10_takamatsu && !FUJIN.if07_takamatsu) FUJIN.if07_takamatsu = { ...flipT(FUJIN.m10_takamatsu), noAttach: [0, 1] };
  if (FUJIN.t12_odawara && !FUJIN.if12_odawara) FUJIN.if12_odawara = { ...FUJIN.t12_odawara, attachFam: false, noAttach: [0, 1] };
  if (FUJIN.x15_sanada && !FUJIN.if15_osaka) FUJIN.if15_osaka = { ...flipT(FUJIN.x15_sanada), attachFam: false, noAttach: [0, 1] };
  // if02 信玄上洛：新しい場（木曽川の渡し・岐阜）。布陣図（fujin_sat_if.py の if02：木曽川の渡しに木下・河尻・池田、山の手に稲葉・氏家、岐阜城に信長・信忠・柴田、
  //   川向こうに信玄の本陣・勝頼・山県・穴山・小山田、山の手へ回る馬場・内藤、岩村から秋山）どおり、渡しの上手と下手で初めから打ち合う備（blkF）と、奥で待つ本陣・後詰（far・tLazy）。
  //   川は x≈40（広げる前）。段の場（陣 −16,24・渡し 16,12・岸 26,4・町口 −72,30・山の手 −92,−92・城下 −132,−40）から七十m 以上離す。座標は広げる前で書き、下の wideFujin が倍を掛ける。どの将がどこかは推
  if (!FUJIN.if02_shingen) {
    const E = Math.PI / 2, Wf = -Math.PI / 2;
    FUJIN.if02_shingen = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], rows: [
      blkF('s2O1', '池田恒興の手', 0, 28, 104, 2, E, 'oda', '織田 渡しの下手'),
      blkF('s2T1', '穴山・小山田の手', 1, 52, 104, 2, Wf, 'takeda', '武田 渡しの下手を押し渡る'),
      blkF('s2O2', '河尻秀隆の手', 0, 30, -72, 2, E, 'oda', '織田 渡しの上手'),
      blkF('s2T2', '山県昌景の先手', 1, 54, -72, 2, Wf, 'takeda', '武田 渡しの上手を押し渡る'),
      blk('s2T3', '武田勝頼の手', 1, 120, -30, 2, Wf, 'takeda', '武田 川向こうの二の手', { far: true, tLazy: true }),
      blk('s2T4', '武田信玄の本陣', 1, 170, 30, 3, Wf, 'takeda', '武田 川向こうの本陣（諏訪法性の旗）', { far: true, tLazy: true }),
      blk('s2T5', '秋山虎繁の手', 1, -30, -200, 2, 0, 'takeda', '武田 岩村から北の尾根の向こう', { far: true, tLazy: true }),
      blk('s2O3', '稲葉・氏家の手', 0, -40, -150, 2, E, 'oda', '織田 山の手の尾根', { far: true, tLazy: true }),
      blk('s2O4', '織田信長の旗本', 0, -210, -70, 3, E, 'oda', '織田 岐阜城の麓（本陣）', { far: true, tLazy: true }),
      blk('s2O5', '柴田勝家の手', 0, -200, 40, 2, E, 'oda', '織田 岐阜の城下の南', { far: true, tLazy: true }),
    ] };
  }
}
wideFujin();   // if02 の表に倍を掛ける（倍済みの表は飛ばす）
// 12/14 もしも編の布陣図（kaito 12/14「布陣図、if のやつはちゃんと出来てる？」・docs/fujin/if01〜if15）：紙の備と戦の中の備を揃える。
//   名の無い備（「明智の備 3」など）に、その戦の布陣図の将の名を前から順に付け（敵の重心に近い備から先手・次に二の手…）、紙にあってまだ無い将の備（信長の本軍・立花・伊達ほか）を足す。
//   足す備は遠く（far・tLazy）で待たせ、段の場と敵の出る所から六十m 以上離した。座標は倍を掛けた後の物。どの将がどこかは推。?k1214ifnm=0 で前
if (typeof location === 'undefined' || !/[?&](k1214ifnm|ifkosa)=0(&|$)/.test(location.search)) {
  const faceTo = (r, rows) => { const E = rows.filter((q) => q.side !== r.side); if (!E.length) return r.facing; const cx = E.reduce((t, q) => t + q.x, 0) / E.length, cz = E.reduce((t, q) => t + q.z, 0) / E.length; return Math.atan2(cx - r.x, cz - r.z); };
  const reName = (r, name) => ({ ...r, name, blocks: (r.blocks || []).map((b, i) => ({ ...b, name: `${name} ${NUM[i] || i + 1}` })) });
  // 片方の側の名の無い備に、前（敵に近い方）から names を付ける。pick(r) で並べ替えの鍵を変えられる
  const nameSide = (T, side, names, key) => {
    const E = T.rows.filter((q) => q.side !== side), cx = E.reduce((t, q) => t + q.x, 0) / Math.max(1, E.length), cz = E.reduce((t, q) => t + q.z, 0) / Math.max(1, E.length);
    const idx = T.rows.map((r, i) => i).filter((i) => T.rows[i].side === side).sort((i, j) => (key ? key(T.rows[i]) - key(T.rows[j]) : Math.hypot(T.rows[i].x - cx, T.rows[i].z - cz) - Math.hypot(T.rows[j].x - cx, T.rows[j].z - cz)));
    const rows = T.rows.slice(); idx.forEach((i, k) => { if (names[k]) rows[i] = reName(rows[i], names[k]); });
    return rows;
  };
  const far = { far: true, tLazy: true };
  const addRows = (id, list) => { const T = FUJIN[id]; if (!T) return; const rows = T.rows.concat(list); FUJIN[id] = { ...T, rows: rows.map((r) => (list.includes(r) ? { ...r, facing: faceTo(r, rows) } : r)) }; };
  // ⑨ 山崎：明智方に細川・筒井が加わる（天王山の側＝西・x の小さい方に細川、淀川の側＝東に筒井）。羽柴方は宝積寺の本陣から高山・中川の先手まで
  if (FUJIN.if09_yamazaki) {
    let T = { ...FUJIN.if09_yamazaki };
    // 12/14 kaito（「敵が増えるはずの戦なのに、ほとんどいない」）：北の十八列は明智の本手の名。細川・筒井は要件書（M5・M7「南の街道から押される」）どおり
    //   南の街道の両脇に、それぞれの旗（細川の九曜・筒井の梅鉢）で開戦から布陣させる（段の敵 細川忠興の手・島左近の手はここから出る）
    T.rows = nameSide(T, 1, ['斎藤利三の先手', '伊勢貞興の手', '松田政近の手', '並河易家の手', '阿閉貞征の手', '柴田勝定の手', '御牧兼顕の手', '溝尾茂朝の手', '藤田伝五の手', '諏訪盛直の手', '津田信春の手', '明智光秀の本陣（御坊塚）', '明智の旗本の脇', '比田帯刀の手', '奥田宮内の手', '進士貞連の手', '妻木広忠の手', '明智の後備え']);
    T.rows = nameSide(T, 0, ['高山右近の手', '中川清秀の手', '池田恒興の手', '加藤光泰の手', '木村隼人の手', '中村一氏の手', '堀秀政の手', '羽柴秀長の手', '黒田孝高の手', '神子田正治の手', '蜂須賀正勝の手', '織田信孝の手', '丹羽長秀の手', '羽柴秀吉の本陣（宝積寺）']);
    const w = { noEngage: true, far: true, tLazy: true };
    T.rows = T.rows.concat([
      blk('i9K1', '細川藤孝の手', 1, -215, 150, 3, Math.PI * 0.75, 'kuyo', '細川 南の街道の西（丹後から）', w),
      blk('i9K2', '細川忠興の手', 1, -215, 200, 3, Math.PI * 0.75, 'kuyo', '細川 南の街道の西（丹後から）', w),
      blk('i9K3', '細川の後備え', 1, -175, 235, 2, Math.PI * 0.85, 'kuyo', '細川 南の街道の西', w),
      blk('i9T1', '筒井順慶の手', 1, 118, 150, 3, -Math.PI * 0.75, 'umebachi', '筒井 洞ヶ峠から南の街道の東', w),
      blk('i9T2', '島左近の手', 1, 118, 200, 3, -Math.PI * 0.75, 'umebachi', '筒井 洞ヶ峠から南の街道の東', w),
      blk('i9T3', '松倉重信の手', 1, 75, 235, 2, -Math.PI * 0.85, 'umebachi', '筒井 南の街道の東', w),
    ]);
    // 12/15 kaito（布陣図「自分の組だけが羽柴勢から離れた真ん中にぽつんといる」・「島左近が明智方に単独の大きな備」）：
    //   羽柴の先手（中川・高山・池田）を本人の組（中川の陣・円明寺川の南）の並びへ出し、本人を先手の中に置く。
    //   1582 年の島左近は筒井の家臣なので、単独の備の名にせず「筒井の二の手」に（段の敵の島左近は筒井の先手の一人として残す）。
    //   名も 1582 年にその家に居たかで改めた（三沢秀次は溝尾茂朝と同じ人・妻木範賢と布施左京は出所が弱い→明智の旗本の脇・妻木広忠・明智の後備え）。?k1215yz=0 で前
    if (typeof location === 'undefined' || !/[?&]k1215yz=0(&|$)/.test(location.search)) {
      // 12/15 kaito（全戦の見直し「自軍の奥に敵が入らない」）：細川・筒井は羽柴の先手と本陣の間（z 150〜235）に居た。
      //   先手の並び（z 80〜100）の左右の外へ出し、天王山の側（西）に細川、淀川の側（東）に筒井が羽柴の脇を突く形にする（段の寄せは元のまま）
      const SEN = { '中川清秀の手': [-96, 96], '高山右近の手': [-36, 84], '池田恒興の手': [30, 84],
        '細川藤孝の手': [-235, 55], '細川忠興の手': [-245, 105], '細川の後備え': [-285, 80], '筒井順慶の手': [125, 55], '島左近の手': [135, 105], '松倉重信の手': [170, 80] };
      const SIDE_F = { '細川藤孝の手': Math.PI / 2, '細川忠興の手': Math.PI / 2, '細川の後備え': Math.PI / 2, '筒井順慶の手': -Math.PI / 2, '島左近の手': -Math.PI / 2, '松倉重信の手': -Math.PI / 2 };
      T.rows = T.rows.map((r) => {
        const at = SEN[r.name]; if (!at) return r;
        const dx = at[0] - r.x, dz = at[1] - r.z, nm = r.name;
        if (nm === '島左近の手') r = reName(r, '筒井の二の手');
        return { ...r, x: at[0], z: at[1], facing: SIDE_F[nm] ?? Math.PI, blocks: r.blocks && r.blocks.map((b) => (b.x != null ? { ...b, x: b.x + dx, z: b.z + dz } : b)) };
      });
    }
    FUJIN.if09_yamazaki = T;
  }
  // ⑪ 小牧：徳川・信雄の備に名を、秀吉方の備に名を（長久手で討たれた池田恒興・森長可は除く）
  if (FUJIN.if11_komaki) {
    const T = { ...FUJIN.if11_komaki };
    T.rows = nameSide(T, 1, ['羽柴秀次の手', '堀秀政の手', '丹羽長重の手', '蒲生氏郷の手', '細川忠興の手', '長谷川秀一の手', '日根野弘就の手', '加藤光泰の手', '羽柴秀長の手', '羽柴秀吉の本陣（楽田）']);
    T.rows = nameSide(T, 0, ['井伊直政の赤備え', '本多忠勝の手', '榊原康政の手', '酒井忠次の手', '大須賀康高の手', '石川数正の手', '奥平信昌の手', '松平家忠の手', '織田信雄の備', '信雄の旗本', '徳川の後備え', '徳川家康の旗本（小牧山）']);
    FUJIN.if11_komaki = T;
  }
  // ② 信玄上洛：12/14 kaito「複製で」：戦場を同じ木曽川の渡しの徳川編 k02（河田）の写しにしたので、表も k02 の物差し（北＝岐阜の織田・南＝渡って来る武田）で置き直す。
  //   渡しの下手（米野の南）と上手（東の浅瀬）で川を挟んで向き合う備（blkF）と、奥で待つ本陣・後詰（far）。段の場（北岸の柵 −60,−30・町口 −112,−112・山の手 36,−140・城下 −84,−168）から六十m 以上離す
  {
    const k = wideOf('k02_kawada'), q = (x) => Math.round(x * k), N = 0, S = Math.PI;
    FUJIN.if02_shingen = { tRoom: -20, tRoomPC: 0, noAttach: [0, 1], withEmpty: true, deep: true, lazy: true, keep: true, idleFar: true, noboriAll: true, nbTouch: [4, 2], __wide: true, rows: [
      blkF('s2O1', '池田恒興の手', 0, q(-170), q(-40), 2, N, 'oda', '織田 渡しの下手（米野の南の岸）'),
      blkF('s2T1', '穴山・小山田の手', 1, q(-170), q(44), 2, S, 'takeda', '武田 渡しの下手を押し渡る'),
      blkF('s2O2', '河尻秀隆の手', 0, q(80), q(-40), 2, N, 'oda', '織田 東の浅瀬'),
      blkF('s2T2', '山県昌景の先手', 1, q(80), q(44), 2, S, 'takeda', '武田 東の浅瀬を押し渡る'),
      blk('s2T3', '武田勝頼の手', 1, q(-10), q(120), 2, S, 'takeda', '武田 南の野の二の手', { far: true, tLazy: true }),
      blk('s2T4', '武田信玄の本陣', 1, q(-40), q(175), 3, S, 'takeda', '武田 南の野の本陣（諏訪法性の旗）', { far: true, tLazy: true }),
      blk('s2T5', '秋山虎繁の手', 1, q(170), q(-150), 2, -Math.PI / 2, 'takeda', '武田 岩村から東の尾根の向こう', { far: true, tLazy: true }),
      blk('s2O3', '稲葉・氏家の手', 0, q(100), q(-180), 2, Math.PI / 2, 'oda', '織田 山の手の尾根', { far: true, tLazy: true }),
      blk('s2O4', '織田信長の旗本', 0, q(-84), q(-225), 3, N, 'oda', '織田 岐阜城の麓（本陣）', { far: true, tLazy: true }),
      blk('s2O5', '柴田勝家の手', 0, q(-180), q(-170), 2, N, 'oda', '織田 岐阜の城下の西', { far: true, tLazy: true }),
    ] };
  }
  // ③ 金ヶ崎：朽木谷を閉ざす朽木元綱と、尾根の浅井の伏兵・退く信長の本隊
  addRows('if03_kanegasaki', [
    blk('i3B1', '朽木元綱の関（朽木谷の口）', 1, -140, 196, 2, 0, 'kutsuki', '朽木 谷を閉ざす', far),
    blk('i3B2', '浅井長政の手', 1, -160, 100, 2, 0, 'azai', '浅井 尾根の伏兵の後ろ', far),
    blk('i3A1', '織田信長の本隊', 0, 40, 196, 3, 0, 'oda', '織田 朽木へ退く本隊', far),
  ]);
  // ④ 桶狭間：12/14 kaito「複製で」：戦場を織田家編の桶狭間（b_okehazama.js）の写しにしたので、表も FUJIN.okehazama をそのまま写す（側も同じ・織田 0／今川 1）
  if (FUJIN.okehazama) FUJIN.if04_okehazama = { ...FUJIN.okehazama, noAttach: [0, 1] };
  // ⑤ 謙信上洛：毘の旗の謙信の本陣と柿崎、織田の後詰（滝川・丹羽）
  addRows('if05_kenshin', [
    blk('i5B1', '上杉謙信の本陣（毘の旗）', 1, 10, -210, 3, 0, 'uesugi', '上杉 本陣', far),
    blk('i5B2', '柿崎景家の手', 1, 190, -100, 2, 0, 'uesugi', '上杉 先手の二', far),
    blk('i5A1', '滝川一益の手', 0, 70, 205, 2, 0, 'oda', '織田 後詰', far),
    blk('i5A2', '丹羽長秀の手', 0, 170, 190, 2, 0, 'oda', '織田 後詰', far),
  ]);
  // ⑦ 備中高松：着いた信長の本軍（信長・信忠・明智）
  addRows('if07_takamatsu', [
    blk('i7A1', '織田信長の本陣', 0, 0, 290, 3, 0, 'oda', '織田 信長の本軍', far),
    blk('i7A2', '織田信忠の手', 0, -95, 290, 3, 0, 'oda', '織田 信長の本軍', far),
    blk('i7A3', '明智光秀の手', 0, 95, 290, 2, 0, 'akechi', '織田 信長の本軍', far),
  ]);
  // ⑧ 川中島：信玄の本陣（八幡原）・妻女山の別働隊・謙信の旗本
  addRows('if08_kawanakajima', [
    blk('i8A1', '武田信玄の本陣（八幡原）', 0, 95, 150, 3, 0, 'takeda', '武田 本陣', far),
    blk('i8A2', '高坂昌信・馬場信春の別働隊（妻女山）', 0, -200, -250, 3, 0, 'takeda', '武田 別働隊', far),
    blk('i8B1', '上杉政虎の旗本', 1, 130, -60, 3, 0, 'uesugi', '上杉 旗本', far),
  ]);
  // ⑫ 小田原：箱根の側から寄せる伊達
  // 12/15 kaito「地形の外に置かない」：小田原の地の広さは ±228m。徳川の後詰 六（z −234）だけが外に出ていたので、地の内（z −214）へ寄せる（元の t12 は変えない）
  if (FUJIN.if12_odawara) FUJIN.if12_odawara = { ...FUJIN.if12_odawara, rows: FUJIN.if12_odawara.rows.map((r) => (r.name === '徳川の後詰 六' && r.z < -214 ? { ...r, z: -214, blocks: r.blocks && r.blocks.map((q) => (q.z != null ? { ...q, z: q.z + (-214 - r.z) } : q)) } : r)) };
  addRows('if12_odawara', [
    blk('i12B1', '伊達政宗の本隊', 1, -170, -5, 3, 0, 'date', '伊達 北から寄せる本隊', far),
    blk('i12B2', '片倉景綱・伊達成実の手', 1, -170, 75, 2, 0, 'date', '伊達 先手', far),
    // 12/14 kaito「もしもで増えた側が本当に増えて見えるか」：奥州から下った伊達の手を厚く
    blk('i12B3', '留守政景の手', 1, -205, 35, 2, 0, 'date', '伊達 二の手', far),
    blk('i12B4', '白石宗実の手', 1, -210, 115, 2, 0, 'date', '伊達 二の手', far),
    blk('i12B5', '伊達の鉄砲衆', 1, -140, 120, 2, 0, 'date', '伊達 先手の鉄砲', far),
  ]);
  // 12/14 kaito（山崎「明智の備 1・2・6・12 だけが開戦の所で自分の真横に固まっている」）：もしもの戦は段の敵が本人と斬り合い、表の備は布陣図の持ち場に
  //   並んで見せる物。元の戦（山崎 t01 の noEngage を外した十備）の共通の寄せ（fujinAdvance）で表の備が開戦から本人へ歩き、持ち場が空になっていた。
  //   もしもの十五戦の表は寄せを止め（noAdvance）、持ち場に構えたまま近づく敵とだけ打ち合う。?k1214ifadv=0 で前
  if (typeof location === 'undefined' || !/[?&]k1214ifadv=0(&|$)/.test(location.search)) {
    for (const id of Object.keys(FUJIN)) if (/^if\d\d_/.test(id) && FUJIN[id]) FUJIN[id] = { ...FUJIN[id], noAdvance: true };
  }
  // 12/15 kaito（布陣図と戦場の照らし：長篠 22 備中 15・金ヶ崎 17 中 14・大坂 31 中 26）：共通の付け直し（K456 attachRows）が表の備を味方の武将の横へ移し、
  //   長篠は柵の後ろの後備えが 25〜40m 東の柵際へ、金ヶ崎は殿の後ろ・徳川の備が本人の 15m 横へ寄っていた。もしもの表は付け直さず布陣図の持ち場のまま（?k1215ifatt=0 で前）
  if (typeof location === 'undefined' || !/[?&]k1215ifatt=0(&|$)/.test(location.search)) {
    for (const id of Object.keys(FUJIN)) if (/^if\d\d_/.test(id) && FUJIN[id]) FUJIN[id] = { ...FUJIN[id], noAttach: [0, 1] };
  }
  // 12/14 同じ見方：⑩ 賤ヶ岳は利家が退かず柴田方が増える・⑪ 小牧は秀吉方九万・② 信玄上洛は武田三万。増えた側の名のある備を奥に足す
  addRows('if10_shizugatake', [
    blk('i10B1', '前田利家の本隊', 1, -380, -20, 3, 0, 'maeda', '前田 茂山から退かず', far),
    blk('i10B2', '前田利長の手', 1, -400, 60, 2, 0, 'maeda', '前田 二の手', far),
    blk('i10B3', '佐久間盛政の本隊', 1, -40, -330, 3, 0, 'sakuma', '佐久間 大岩山から', far),
    blk('i10B4', '柴田勝政の手', 1, 30, -300, 2, 0, 'kari', '柴田 賤ヶ岳の北', far),
    blk('i10B5', '柴田勝家の旗本', 1, -240, -420, 3, 0, 'kari', '柴田 狐塚の本陣', far),
  ]);
  addRows('if11_komaki', [
    blk('i11B1', '稲葉一鉄の手', 1, -265, -160, 2, 0, 'toyotomi', '羽柴 楽田の西', far),
    blk('i11B2', '筒井順慶の手', 1, -265, -64, 2, 0, 'umebachi', '羽柴 楽田の西', far),
    blk('i11B3', '蜂須賀家政の手', 1, 222, -160, 2, 0, 'toyotomi', '羽柴 東の陣', far),
    blk('i11B4', '黒田孝高の手', 1, 222, -112, 2, 0, 'toyotomi', '羽柴 東の陣', far),
    blk('i11B5', '羽柴の後備え', 1, 222, -64, 3, 0, 'toyotomi', '羽柴 東の陣', far),
  ]);
  addRows('if02_shingen', [
    blk('i2B1', '馬場信春の手', 1, 220, 150, 2, 0, 'takeda', '武田 東の浅瀬の南', far),
    blk('i2B2', '内藤昌豊の手', 1, -200, 170, 2, 0, 'takeda', '武田 渡しの下手の南', far),
    blk('i2B3', '武田信豊の手', 1, 60, 230, 2, 0, 'takeda', '武田 南の野', far),
    blk('i2B4', '小山田信茂の手', 1, -150, 260, 2, 0, 'takeda', '武田 南の野', far),
  ]);
  // 12/16 kaito（if02「スカスカ」・写真 spawn_1216_186：渡しの持ち場から見て、川向こうも左右の岸も空いていた）：表の備は渡しから二百五十m より遠くにしか無かった。
  //   渡しの向こうの南岸に、川へ入る先手の後ろへ続く武田の三つの備（山県・勝頼・穴山の後続）を、北岸の渡しの左右に織田の二つの備（木下・河尻の後備え）を置く。
  //   川（z −20〜35）の南岸の際（z 50〜55）と北岸に置く。段の場（渡し −96,−48・岸 −96,−32・町口 −179,−179・山の手 58,−224・城下 −134,−269）から七十m 以上離し、持ち場で構えたまま（noEngage・もしもの noAdvance）。どの将がどこかは推。?k1216if02=0 で前
  // 12/25 JPjoy：上の注の「持ち場で構えたまま」は blk に noEngage をわざわざ書いた行だけが守られる（_neHold）。書いていなかったので fujin_wake.js が起こして前へ出し、勝頼の先陣が本人を囲んでいた。?if02hold=0 で前
  const IF02H = typeof location === 'undefined' || !/[?&]if02hold=0(&|$)/.test(location.search) ? { noEngage: true } : {};
  if (typeof location === 'undefined' || !/[?&]k1216if02=0(&|$)/.test(location.search)) addRows('if02_shingen', [
    blk('i2C1', '山県昌景の手の後続', 1, -180, 50, 3, 0, 'takeda', '武田 渡しの南岸（川へ入る先手の後ろ）', IF02H),
    blk('i2C2', '武田勝頼の手の先陣', 1, -100, 55, 3, 0, 'takeda', '武田 渡しの南岸', IF02H),
    blk('i2C3', '穴山信君の手の後続', 1, -20, 50, 3, 0, 'takeda', '武田 渡しの南岸（下手）', IF02H),
    blk('i2C4', '木下秀吉の手の後備え', 0, -175, -62, 3, 0, 'oda', '織田 渡しの北岸の西', IF02H),
    blk('i2C5', '河尻秀隆の手の後備え', 0, -30, -75, 3, 0, 'oda', '織田 渡しの北岸の東', IF02H),
  ]);
  // ⑭ 関ヶ原：大谷の陣の脇に控える立花宗茂
  if (FUJIN.if14_sekigahara) {
    const o = FUJIN.if14_sekigahara.rows.find((r) => /大谷吉治/.test(r.name)) || { x: -608, z: 115 };
    addRows('if14_sekigahara', [blk('i14A1', '立花宗茂の備', 0, o.x + 20, o.z - 55, 2, 0, 'otomo', '西軍 大谷の脇の控え', far)]);
  }
}
