// ======================================================================
// 徳川編 3　岐阜城の戦い（慶長五年 1600・八月二十三日）　関ヶ原の前の、東軍の最初の大きな城攻め
// 筋書きの正：docs/chapter3_tokugawa.md の「3. 岐阜城」。手本と出所：docs/battle_refs/k03_gifu.md（11/4 の調べ）
// 米野で敗れた城方は岐阜城へ籠もった。二十三日朝、浅野幸長らが南西の瑞龍寺山砦を落とし、池田輝政は西の麓から、福島正則は南の大手（七曲り）から登った。
// 本丸のほかは一日で落ち、城主の織田秀信（信長の孫）は自害しかけたが説き伏せられて降り、高野山へ送られた。輝政と正則は一番乗りを争った。
// 昔、信長と藤吉郎が落とした稲葉山を、今度は徳川方で攻める（織田編の稲葉山を思い出させる台詞）。
// 主人公は池田輝政の手の部将。目標は五つ（STAGES・始めから全部並べる）。負け：本人が討たれた時だけ（刻限を過ぎると味方の隊が押し包んで物語は進む・物差し二-5・十二-3）。
//   ①城下の総門口の津田藤三郎の鉄砲衆 ②居館の御殿を守る百々綱家の手勢 ③百曲りの中腹の砦の百々綱家の隊
//   ④二の丸の櫓門の前の木造長政の隊 ⑤上台所の先、本丸の門を守る秀信の旗本 → 秀信が降る
// 守将の割り当て（docs/battle_learn/k03_gifu.md）：総門口＝津田藤三郎／御殿・百曲口＝百々綱家／七曲口＝木造長政の父子／瑞龍寺山砦＝河瀬左馬之助／稲葉山・権現山＝松田重大夫／水の手口＝武藤助十郎
// 11/3 kaito AP〜AT：見せかけの軍勢は置かない（見える兵は全部本物）。旗は池田（揚羽蝶）・浅野（違い鷹の羽）・福島（沢瀉）・城方（織田木瓜）だけ。
//   総大将の池田輝政は西の城下の本陣で旗本に囲まれて座り、織田秀信は本丸の奥で旗本に囲まれて座る（どちらも前に出ない・AT3）。
//   名のある守将は馬上で隊を率い、崩れると本丸へ退く（百々綱家・木造長政は降って生き延びた＝史実。討ち死にさせない）。
//   兵の比：東軍およそ三万四千・城方およそ六千五百（右上の数）。本物の兵もどの段も寄せ手が二〜三倍（AT4）。
// 向き：北が -z、東が +x（金華山の頂）。西の城下から東へ、山道を本丸（頂）へ登る。長良川は北の麓を西へ流れる。
// 地形：国土地理院の標高（dem_gifu.js・tools/dem.mjs の gifu）。水平は実の 1/4、高さは 0.15 倍。
// ======================================================================
import { k652Escort } from './k652_escort.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { siegeStages } from './siege_stages.js';
import { demSample } from './dem.js';
import DEM from './dem_gifu.js';
import { hut, nobori, jinmaku, kagaribi, tenshu, sumiyagura, yagura, ishigaki, dobei, kabukimon, yaguramon, village, yokoyaZa, makeKitBatch, finalizeKitBatch, solidSeg } from './props.js';
const K564STEP = typeof location === 'undefined' || !/[?&]k564step=0(&|$)/.test(location.search);
const K834_MON = !(typeof location !== 'undefined' && /[?&]k834mon=0\b/.test(location.search));   // 12/9 クラウドか：総門を内向きに
import { goten } from './castle_parts.js';
import { farSight } from './far_sight.js';
import { seenSpot } from './spawn_sight.js';
import { RANKS } from './state.js';
import { STAGES, KILLS, cut } from './stages.js';
import { TEGARA_ON } from './merit.js';
import { GENERALS } from './units_data.js';
import { sfx } from './audio.js';
import { allyGroup, enemyGroup, nm } from './bhelp.js';
import { distToPolyline } from './world.js';
import { heightOf, buildCastlePlan, buildCastlePlanSteps, rectPoly, polyCenter } from './castle_plan.js';
import { routeTools } from './b_k_route.js';
import { addTaba, patchGunCover, tickTabas } from './taketaba.js';
import { makeRockTraps } from './siege_rocks.js';
import { timeslipField } from './timeslip_field.js';
import { install as installKaijo, depthPlan as gifuDepth } from './k03_gifu/kaijo.js';   // 東軍の厚み・連続の知らせ・木瓜の旗が下りる（toku15 の 3）
import { isEn, addEn } from './i18n.js';
import { tomeStart, tomeTick, tomePin, seatKeep } from './k03_gifu/tome.js';   // 1/02 競4-2 任務⑥：秀信の自害を福島より先に止める（?k03tm=0 で前）
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ・パソコンは今まで通り）
import { isTouch } from './touch.js';   // 12/12 パソコンの本物の兵の上限（tedoMemCap の pc）
import { realCapOf } from './device_tier.js';
import { GB, GB_HALF, GB_LIM } from './k03_gifu/wide.js';   // 12/09 クラウドし K834：城山と城下は絵図のまま・外の野だけ倍
// K516 英語版：英語の時だけ戦の字の英訳を読む（日本語の時は読まない・重さ0）
if (isEn()) { try { addEn((await import('./i18n_k03_gifu.js')).default); } catch (e) {} }

const ID = 'k03_gifu';
TEGARA_ON.add(ID);

// ---- 名のある武将の甲冑（無ければ足す）。黒を基本に威しの色だけで分ける（AV1） ----
const face = (o) => ({ w: 1.05, jaw: 1.1, chin: 1, cheek: 1, gaunt: 0.2, brow: 1.2, nose: 1, nw: 1.1, eye: 1.1, t: 5, hair: 0x15110d, age: 40, ...o });
const give = (name, g) => { GENERALS[name] ||= { horo: 0, haoriMonCol: 0xe6dfcf, skin: 0x9c7453, ...g }; };
give('池田輝政', { armor: 0x1e1c1a, lace: 0x2a2622, hat: 'kabuto_s', haori: 0x2e3a52, mon: 'ageha', tack: 0x2a2a38, lord: true,
  face: face({ age: 36, jaw: 1, beard: { mus: 0.5, musW: 0.9, droop: 0.2, goat: 0.1, side: 0, stub: 0.4 } }) });
give('池田長吉', { armor: 0x201e1c, lace: 0x2e3a52, hat: 'kabuto_m', haori: 0x2a2a3a, mon: 'ageha',
  face: face({ age: 30, beard: { mus: 0.4, musW: 0.9, droop: 0.2, goat: 0, side: 0, stub: 0.3 } }) });
give('浅野幸長', { armor: 0x1c1a1a, lace: 0x3a2e24, hat: 'kabuto_w', haori: 0x2a241e, mon: 'asano',
  face: face({ age: 24, jaw: 1, brow: 1.1, beard: { mus: 0.3, musW: 0.9, droop: 0.1, goat: 0, side: 0, stub: 0.2 } }) });
give('福島正則', { armor: 0x1c1a18, lace: 0x5a2a20, hat: 'kabuto_t', haori: 0x2e2420, mon: 'mizuno',
  face: face({ age: 39, jaw: 1.25, brow: 1.4, beard: { mus: 0.8, musW: 1.1, droop: 0.5, goat: 0.4, side: 0.5, stub: 0.9 } }) });
give('織田秀信', { armor: 0x1e1c1a, lace: 0x6a2a24, hat: 'kabuto_s', haori: 0x2a1e1c, mon: 'oda', tack: 0x2a2018, lord: true,
  face: face({ age: 20, w: 1, jaw: 0.95, brow: 1, gaunt: 0.1, beard: { mus: 0.2, musW: 0.8, droop: 0.1, goat: 0, side: 0, stub: 0.1 } }) });
give('津田藤三郎', { armor: 0x221e1c, lace: 0x5a4a2a, hat: 'kabuto_m', haori: 0x2e2620, mon: 'oda',
  face: face({ age: 45, beard: { mus: 0.7, musW: 1, droop: 0.4, goat: 0.3, side: 0.3, stub: 0.7 } }) });
give('木造長政', { armor: 0x1e1e20, lace: 0x4a4a52, hat: 'kabuto_w', haori: 0x2a2a30, mon: 'oda',
  face: face({ age: 40, beard: { mus: 0.6, musW: 1, droop: 0.4, goat: 0.2, side: 0.2, stub: 0.5 } }) });
give('百々綱家', { armor: 0x1c1614, lace: 0x7a3a2a, hat: 'kabuto_g', haori: 0x2a1c18, mon: 'oda',
  face: face({ age: 52, gaunt: 0.4, brow: 1.4, jaw: 1.2, beard: { mus: 0.8, musW: 1.1, droop: 0.5, goat: 0.5, side: 0.5, stub: 1 } }) });

// ---- 場所（ゲームの座標） ----
const START = { x: -196, z: 8 };        // 池田勢の寄せ口（城下の西の田）
const HONJIN = GB.fw(-214, 10);      // 池田輝政の本陣（西の城下の外れ。旗本に囲まれて動かない）
const SHITA = { x: -166, z: 4 };        // 城下の西の口（町家の並び）
const OTE = { x: -132, z: 0 };          // 山麓の居館（千畳敷。西の麓の槻谷）
const NANA = { x: -92, z: -6 };         // 百曲りの中腹の砦
const NI = { x: -66, z: -2 };           // 二の丸の櫓門の前
const DAI = { x: -20, z: 0 };           // 上台所の先、本丸の門の前
const HON = { x: 2, z: 0 };             // 本丸（山の頂）
const SEAT = { x: -5, z: 0 };           // 秀信の座（本丸の門の内。門の前から姿と名が見える）
const KARAME = GB.fw(18, 66);       // 南の大手（七曲り）から登って来る福島勢の出所
const ZUIRYU = GB.fw(-140, 150);     // 瑞龍寺山から寄せる浅野勢の出所
const EXIT_E = { x: 40, z: 6 };         // 崩れた城方が退く所（本丸の裏門の外）

// 道は曲輪の口（石垣の切れ目）を通す。曲輪の縁を斜めに横切らない
// 11/21 持ち主 クラウド：道の始め（-220, 8）が池田の本陣の陣幕の中にあり、本人の道案内（moveWay）が幕の中へ導いて二十分出られなかった。始めを本陣の南へ
const ROUTE = [
  GB.fp([-224, -6]), [-210, 2], [START.x, START.z], [-180, 6], [SHITA.x, SHITA.z], [-148, 2], [OTE.x, OTE.z], [-118, -4], [-100, -8], [-90, -8], [-80, -6],
  [-75, -2], [-60, -2], [-53, 0.4], [-47, 0.7], [-42, 0.9], [-37, 0.6], [-30, -1], [-24, -1.4], [-14, 0], [0, 0],
];
// 長良川：金華山の北の麓を洗い、長良橋のあたりから西南へ下る（国土地理院の地図の流れを 1/4 に縮めた形。川幅も縮めた推定）
const NAGARA = [[290, -198], [150, -182], [40, -170], [-80, -160], [-175, -146], [-290, -124]].map(GB.fp);   // K834：箱の外の野と一緒に倍

// 目標ごとの時間（秒）。過ぎても負けにはしない：味方の隊が押し包み、さらに九十秒で段の守りは退く（物語は進む）
// 11/18 クラウド（持ち主）：描かずの通しで ③159・④193・⑤246秒＝660秒で、一戦4〜7分を越えた。③〜⑤は味方が押し包む刻限を早める
// 11/29 10:10 UTC クラウド岐阜城（K582 せっかち bot --mobile 3本に2本が十分で切り上げ★★・一本 523秒★：⑤本丸の門が100〜150秒・続きの段に230秒）：⑤の押し包みを三十秒早める（続きの段の数は K674 のまま）
const STEP_T = [0, 200, 210, 160, 80, 90];   // 前の値 [0, 200, 210, 160, 80, 120]   // 11/18 15:55 UTC クラウド持ち主：act bot 508秒・描かずの通し 525〜572秒＝一戦7分越え（④170秒・⑤184秒）。④⑤の押し包みを三十秒・四十秒早める
// 前の値 [0, 200, 210, 160, 110, 160]   // 11/18 クラウド kaito2 持ち主：④二の丸は中腹で城方の新手と斬り合い木造の隊が刻限の押し包みまで減らず170〜250秒続いた（journey は一分）。押し包みを四十秒早める
const STEP_TEXT = ['',
  '城下の総門口で、津田藤三郎の鉄砲衆を討て',
  '居館の門を破り、百々綱家の手勢を討て',
  '百曲りを登り、中腹の砦の百々綱家の隊を討て',
  '二の丸の櫓門の前で、木造長政の隊を討て',
  '上台所を抜け、本丸の門を守る秀信の旗本を討て'];
const K03TM = typeof location !== 'undefined' && !/[?&]k03tm=0(&|$)/.test(location.search);
const tomeOn = (rt) => K03TM && !!tomePin(rt);
const STEP_AT = [null, SHITA, OTE, NANA, NI, DAI];

// 城方：くすんだ黒の具足に織田木瓜。東軍：池田の揚羽蝶・浅野の違い鷹の羽・福島の沢瀉（福島沢瀉。沢瀉の紋の絵を使う）
//   斬り合いの塊で見分けがつかなかった（critic60 九-3）：城方は赤茶の威、東軍は家ごとの紺・焦げ茶・暗緑の威（具足の黒は同じ）
// 11/8 critic60（九3・五3）：両軍同じ黒っぽい具足で斬り合いの塊の中で見分けられなかった。籠城の織田方は朱を帯びた茶の漆に（遊びの見分け）
// 11/18 クラウド持ち主：背の旗が 'oda'（信長の黄地の永楽銭）だった。秀信方の幟と同じ白地の織田木瓜にそろえる（K365・本丸の幟と同じ）
const WEST = { armor: 0x6a3022, lace: 0x8c3424, flag: 'nobukatsu' };
const IKEDA = { flag: 'ageha', lace: 0x34466a };
const ASANO = { flag: 'asano', lace: 0x4a3a2a };
const FUKU = { flag: 'mizuno', lace: 0x3a4a3e };
const dress = (look) => (list) => list.map((s) => ({ ...s, o: { ...look, ...(s.o || {}) } }));
const wD = dress(WEST), ikD = dress(IKEDA), asD = dress(ASANO), fkD = dress(FUKU);
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uG = (n) => ({ type: 'gun', n }), uB = (n) => ({ type: 'bow', n });
// 城山の攻め口（百曲り・七曲り）と幅5m の口は徒歩で通す。11/21 クラウド（持ち主）：浅野の手の騎馬が居館の奥の口 (-128,-3) で二十秒止まった（act bot・携帯の見なし）
const busho = (name, o = {}) => ({ type: 'busho', n: 1, o: { name, invuln: true, horse: false, ...o } });
const live = (g) => g && g.units.some((u) => u.alive && !u.gone && !u.fleeing);
const aliveN = (g) => (g ? g.units.reduce((n, u) => n + (u.alive && !u.gone && !u.fleeing ? 1 : 0), 0) : 0);
// 段の守りの残り：倒れた兵・負傷で離脱した兵と、持ち場から 30m より離れた兵は守りに数えない。
const holdN = (g) => (g ? g.units.reduce((n, u) => n + (u.alive && fighting(u) && dist(u.pos, g.anchor) < 30 ? 1 : 0), 0) : 0);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// 城方は味方と斬り合う所へは石を落とさない（斬り合いの最中に上から石が続けて当たり、本人が倒れた。11/8 bot）
const fighting = (u) => !u.fleeing && !u.gone && !u.downed && !u.woundOut && !u.rearWound && !u.noTarget && !u.isStruct;
// 12/25 クラウド岐阜城：①②の明けの道の「本人の二十五歩内に討てる守りが居るか」は〇・五秒に一度だけ数える（毎コマ全兵を回さない）
const K1224PK_OFF = /[?&]k1224pk=0/.test(globalThis.location?.search || '');
const k03PkNear = (g, F, rt, P) => {
  if (F._pkNearT != null && rt.t - F._pkNearT < 0.5 && rt.t >= F._pkNearT) return F._pkNear;
  F._pkNearT = rt.t;
  F._pkNear = g.units.some((u) => u.alive && !u.invuln && !u.mustLive && fighting(u) && !u.surrender && dist(u.pos, P.pos) < 25);
  return F._pkNear;
};
// 12/25 クラウド岐阜城：①②は討てる守りが一人でも残るか、③④は本人の四十歩内に居るか（〇・五秒に一度だけ数える）
const k03Pk5 = (g, F, rt, P) => {
  if (F._pk5T != null && F._pk5S === F.step && rt.t - F._pk5T < 0.5 && rt.t >= F._pk5T) return F._pk5;
  F._pk5T = rt.t; F._pk5S = F.step;
  // 12/25 22:45 UTC クラウド岐阜城（act bot 2219 の④が百三十一秒・本人の討2で明けた）：③④で守りを本人へ打って出させた（pk7）後は、
  //   守りが四十歩の外に居ても三人の決まりで待たせる（打って出た守りが届く前に六十秒の道で明けていた・百五十秒の頭打ちと押し包みの lostOk はそのまま）。?k03pk9=0 で前
  // 12/26 12:30 UTC クラウド岐阜城（描かずの足跡 _gifu_s5trace：本人が上台所の西の口の外で上台所の備と斬り合う間、四十歩の外の旗本二十一人が味方に十八人削られ、⑤の六十秒に三人）：
  //   ⑤も旗本が四十歩の外に居る間から三人の決まりで固く保つ（百五十秒の頭打ちはそのまま・⑤は本人が門に着くまで明けない）。?k03f5=0 で前
  const far = F.step <= 2 || (K03F5 && F.step === 5) || (K03PK9 && F.gateSally === F.step);
  // 12/26 00:10 UTC クラウド岐阜城（描かずの足跡 SEED=3：②の守りが崩れて逃げ〔flee・刃を収める〕、三十四歩の外の二人を追えず百五十三秒・本人の討2で頭打ち）：
  //   崩れて逃げる隊は討てる守りに数えない（三人の決まりで待たせない）。?k03nk=0 で前
  if (K03NK && (g.routed || g.order === 'flee')) { F._pk5 = false; return false; }
  F._pk5 = g.units.some((u) => u.alive && !u.gone && !u.invuln && !u.mustLive && fighting(u) && !u.surrender && (far || dist(u.pos, P.pos) < 40));
  return F._pk5;
};
// 12/26 01:20 UTC クラウド岐阜城（act bot --mobile 0056：⑤本丸の門が九十秒・本人の討0で明けた＝⑤だけ三人の決まりが無く、六十秒で旗本の固さが解けて味方が討ち、
//   九十秒の刻限の四割で明けた・K1497「一段ごとに本人が骨を折る量を」・kaito 12/06「任務は本人がやらないと進まない」）：⑤も①〜④と同じく、本人が⑤で三人討つまで、
//   本人の四十歩内に討てる旗本が居る間は、固さ・和らぎ・本人でない者の傷の四分の一を百五十秒まで続け、明けない（百五十秒で頭打ち・三十秒ごとの打ち手はそのまま）。?k03p5=0 で前
// 12/30 文句 K1756-116「金華山と天守が始めに見えない」：地面の霧抑えの輪が中心から 77m で弱まり、西の麓の斜面（x −117〜−150）が霧の色のままだった。輪を麓の外まで広げる（描く回数は同じ）。?k1756k7=0 で前
const K1756K7 = !(typeof location !== 'undefined' && /[?&]k1756k7=0(&|$)/.test(location.search));
const K1756TS = !(typeof location !== 'undefined' && /[?&]k1756ts=0(&|$)/.test(location.search));
const K03P5 = !(typeof location !== 'undefined' && /[?&]k03p5=0\b/.test(location.search));
// 12/28 08:50 UTC クラウド岐阜城（act bot --mobile 0755 の683秒★★：降りの後に守りへ替えた布陣の塊『池田の二の備 二』九人が西の城下 (-178,1) で一点に重なり八組）：
//   守りへ替えた布陣の塊（_fjR）は城の持ち場でなく真ん中に立つだけなので、共通の『付いて回る備』と同じく遠い兵の重なりを解く（army_move.js の _sepHold・0.25m ずつ・消さない）。?k03sh=0 で前
const K03FAR3 = !(typeof location !== 'undefined' && /[?&]k03far3=0\b/.test(location.search));
const K03SH = !(typeof location !== 'undefined' && /[?&]k03sh=0\b/.test(location.search));
const K0102YO = !/[?&]k0102yo=0\b/.test(globalThis.location?.search || '');
const K0102YO_SG = { key: '_gfSG', shot: true, hp: 0.7, nearR: 4.5, nearN: 3, R: 60, cd: 12, max: 3, skipGroup: (g) => g.noAI || g.scriptWatch || g.civ || !!g.peaceful };   // 浅野・一柳・福島の三組は fixed の印なので共通の寄せ（K1284）から外れている。ここでは外さない
const k03Hold5 = (F, rt, P) => K03P5 && F.step === 5 && !F.ending && live(F.pre?.[5]) && !F.pre[5]._fallen && !(F.pkAnyStep === 5 && F.pkAny >= 3) && rt.t - F.stepT < 150 && k03Pk5(F.pre[5], F, rt, P);
// 12/26 クラウド岐阜城：上限で削られた奥の曲輪の守りの残り（_ntBank・_rfBank）を同じ持ち場に本物で立てる（toStep の K03RF）
const K03RF = !(typeof location !== 'undefined' && /[?&]k03rf=0\b/.test(location.search));
function k03Refill(rt, g) {
  if (!live(g) || g._fallen) return;
  const list = [];
  for (const F of ['_ntBank', '_rfBank']) {
    const B = g[F]; if (!B?.n) continue;
    for (const v of B.m.values()) if (v.n > 0) list.push({ type: v.type, n: v.n, o: { ...v.o } });
    g[F] = null;
  }
  // 削りの覚えは二つの帳に重なる事がある。書いた人数（_k03N）から今立つ人数を引いた所で頭打ち
  let room = (g._k03N || 0) - aliveN(g);
  for (const s of list) { s.n = Math.max(0, Math.min(s.n, room)); room -= s.n; }
  const n = list.reduce((a, s) => a + s.n, 0);
  if (n <= 0) return;
  g.capKeep = n;
  rt.army.queueSpawn(g, list.filter((s) => s.n > 0), () => {
    // 毎コマの印（⑤までは旗本を狙いから外す noTarget・本人でない者の傷 takeNonPlayer）は変わった時だけ書くので、新しく立った兵にも書き直させる
    g._k03NT = undefined; g._k03TN5 = undefined;
    for (const u of g.units) u.keepReal = true;
  });
}
// 退く城方や石垣の向こうの兵は接敵中に数えない。深手の本人が上台所で退き足に戻り、本丸へ進めなくなるのを防ぐ。
const meleeThreat = (o, u, army) => fighting(o) && !o.group?._fallen && o.group?.order !== 'retreat' && !o.group?.peaceful
  && Math.abs(o.pos.y - u.pos.y) < 3 && !army.wallBetween(u.pos, -1, o.pos);
const noMelee = (rt) => { const u = rt.player?.u; return !(u && rt.army.nearestEnemy(u, 6, meleeThreat)); };
const PIN = { x: 0, z: 0, r: 8, hide: 6, always: true, silent: true, enemy: false, unit: null, follow: false, fire: false, gate: false, defend: false, waiting: false, arrived: false, area: false, route: false };
const SIGHT_FROM = { x: 0, y: 0, z: 0 }, SIGHT_TO = { x: 0, y: 0, z: 0 };
const KEEP = 0.5;   // 段の隊は五割まで減れば崩れる（倒す数＝五割）。11/17 クラウド K358：六割では act bot が 9〜11 分かかり、一戦 4〜7 分の決まりを越えた

// ---- 地形：金華山。実測の起伏を縮めて写し、曲輪は平らに均す ----
const XY = 4, SC = 0.15, FOOT = demSample(DEM, -760, 0);
function base(x, z) {
  x = GB.ux(x); z = GB.uz(z);   // K834：箱の外は前の座標の起伏を引き伸ばす
  const n = (demSample(DEM, x * XY, z * XY) - FOOT) * SC;
  return Math.max(-1.2, n) + 0.25 * Math.sin(x * 0.07) * Math.cos(z * 0.06);
}

const lv = (cx, cz, up = 0.4) => (b) => b(cx, cz) + up;
const PLAN = {
  mon: 'oda', name: '岐阜城', type: 'yama', year: 1600, gateSlope: 7, lifeNoFlags: true,
  // 中腹の外縁は四メートルほど落ちる。逆茂木を切岸に架けず、足場のある所だけに置く。
  sakamogiMaxRise: 1.5,
  // 西の麓の居館（巨石の石垣の段）→ 百曲りの中腹の砦（土と柵）→ 山上：一の門の巨石の通路・二の丸（右へ折れて入る石段）→ 上台所 → 本丸（天守・東に裏門）
  kuruwa: [
    { id: 'ote', name: '山麓の居館', level: lv(-132, 0), wall: 'dobei', stone: true, kind: 'san', poly: rectPoly(-142, -122, -12, 12), gapAt: [[-142, 1.2], [-122, -2.9]], gapW: 6, floor: false },
    // 切岸へ伸びる控え木は置かない。西の縁では足元が約五メートル落ち、宙へ斜めに渡る長い棒になっていた（全戦の通し確認）。
    { id: 'baba', name: '中腹の砦', level: lv(-92, -6, 0.6), wall: 'saku', wallOpt: { noBrace: true }, kind: 'koshi', poly: rectPoly(-100, -84, -12, 6), gapAt: [[-100, -8], [-84, -7]], gapW: 7, floor: false },   // 柵と土の砦（石畳を敷かない）。11/19 クラウド kaito2 持ち主：口の幅 5→7m（③④で味方四十余人が西と東の口に詰まり、列が一秒に一歩しか進まなかった）
    { id: 'ni', name: '二の丸', level: lv(-60, -2, 0.6), wall: 'ishigaki', kind: 'ni', poly: rectPoly(-70, -50, -10, 8), gapAt: [[-70, -2], [-50, 0.5]], gapW: 5 },
    { id: 'dai', name: '上台所', level: lv(-33, 0, 0.6), wall: 'ishigaki', kind: 'koshi', poly: rectPoly(-40, -26, -8, 7), gapAt: [[-40, 0.9], [-26, -1.5]], gapW: 5 },
    { id: 'hon', name: '本丸', level: lv(0, 0, 0.8), wall: 'ishigaki', kind: 'hon', poly: rectPoly(-12, 12, -10, 10), gapAt: [[-12, 0], [12, 0]], gapW: 5 },
  ],
  koguchi: [
    { id: 'ote_w', name: '居館の口', from: 'out', to: 'ote', kind: 'hira', at: [-142, 1.2], rot: -Math.PI / 2, w: 5 },
    { id: 'ote_e', name: '居館の奥の口', from: 'ote', to: 'out', kind: 'hira', at: [-122, -2.9], rot: Math.PI / 2, w: 5 },
    { id: 'baba_w', name: '砦の口', from: 'out', to: 'baba', kind: 'hira', at: [-100, -8], rot: -Math.PI / 2, w: 4.4 },
    { id: 'baba_e', name: '砦の奥の口', from: 'baba', to: 'out', kind: 'hira', at: [-84, -7], rot: Math.PI / 2, w: 4.4 },
    { id: 'ni_w', name: '二の丸の口', from: 'out', to: 'ni', kind: 'hira', at: [-70, -2], rot: -Math.PI / 2, w: 4.4 },
    { id: 'ni_e', name: '二の丸の奥の口', from: 'ni', to: 'out', kind: 'hira', at: [-50, 0.5], rot: Math.PI / 2, w: 4.4 },
    { id: 'dai_w', name: '上台所の口', from: 'out', to: 'dai', kind: 'hira', at: [-40, 0.9], rot: -Math.PI / 2, w: 4.4 },
    { id: 'dai_e', name: '上台所の奥の口', from: 'dai', to: 'out', kind: 'hira', at: [-26, -1.5], rot: Math.PI / 2, w: 4.4 },
    { id: 'hon_w', name: '本丸の口', from: 'out', to: 'hon', kind: 'hira', at: [-12, 0], rot: -Math.PI / 2, w: 4.4 },
    { id: 'hon_e', name: '裏門', from: 'hon', to: 'out', kind: 'hira', at: [12, 0], rot: Math.PI / 2, w: 4.4 },
  ],
  // 一の門の北の竪堀（岐阜市の令和七年度の調査で幅約八・五メートル。縮めた推定）。道から外し、北の斜面へ落とす
  hori: [{ kind: 'tatebori', pts: [[-66, -22], [-70, -46]], w: 2.6, deep: 1.8 }],
  paths: [{ id: 'nana', kind: 'ote', pts: ROUTE.slice(4) }],
};
let HEIGHT_FN = null;
// 竪堀は地面も掘る（castle_plan の堀の窪みは城の中の高さにしか混ざらないので、世界の高さにも同じ窪みを入れる）
const TATE = PLAN.hori[0];
function height(x, z) {
  if (!HEIGHT_FN) HEIGHT_FN = heightOf(PLAN, base, 3);
  const h = HEIGHT_FN(x, z), d = distToPolyline(x, z, TATE.pts);
  return d < TATE.w ? h - TATE.deep * (1 - (d / TATE.w) ** 2) : h;
}

const { way: kWay, routeAt } = routeTools(ROUTE, 'k03');
// routeTools は曲がり角から 1.5〜2m の所で角を返し続け、bot（着いたとみなす輪 2m）が城下の口で止まった。角の際では次の角を返す
const RW = { d: 0, s: 0, x: 0, z: 0 };
const OTE_PASSAGES = [[-142, 1.2], [-122, -2.9]];
const INNER_PASSAGES = [[-70, -2], [-50, 0.5], [-40, 0.9], [-26, -1.5]];   // 二の丸・上台所の口（PLAN.koguchi と同じ）
// 上台所の土塀の当たりの線（poly −40〜−26・−8〜7 を石垣の張り出し 2.6 の内 1.9 m 外へ。stoneRing の solidSeg と同じ）
const DAI_R = { x0: -41.9, x1: -24.1, z0: -9.9, z1: 8.9 };
const K03DK = !(typeof location !== 'undefined' && /[?&]k03dk=0\b/.test(location.search));
// 二の丸（poly −70〜−50・−10〜8）と上台所の石垣の当たりの線（同じく 1.9 m 外）。gifuWay の内から外への寄せ止め（12/27）
const IN_RECTS = [{ x0: -71.9, x1: -48.1, z0: -11.9, z1: 9.9 }, DAI_R];
const K03NW = !(typeof location !== 'undefined' && /[?&]k03nw=0\b/.test(location.search));
const K03NW2 = !(typeof location !== 'undefined' && /[?&]k03nw2=0\b/.test(location.search));
const K03FKRF = !(typeof location !== 'undefined' && /[?&]k03fkrf=0\b/.test(location.search));
const K03FK4 = !(typeof location !== 'undefined' && /[?&]k03fk4=0\b/.test(location.search));
// 11/18 クラウド kaito2（K168 の後・act bot 185・197秒）：中腹の砦の柵の外 (-89,6)(-89,-12) から砦の中の行き先へ真っすぐ寄ると、柵に当たって止まった。
//   柵を挟む時は、角を回って東西の口（PLAN.koguchi の baba_w・baba_e）の外の一点へ、そこから口を通して中へ入れる（出る時も同じ）
const K03BS = !(typeof location !== 'undefined' && /[?&]k03bs=0\b/.test(location.search));
const K03BB = !(typeof location !== 'undefined' && /[?&]k03bb=0\b/.test(location.search));
const BABA = { x0: -100, x1: -84, z0: -12, z1: 6 }, BABA_GAPS = [{ x: -100, z: -8, s: -1 }, { x: -84, z: -7, s: 1 }];
const BABA_CORNERS = [{ x: -102.5, z: -14.5 }, { x: -102.5, z: 8.5 }, { x: -81.5, z: -14.5 }, { x: -81.5, z: 8.5 }];
const inBaba = (p) => p.x > BABA.x0 && p.x < BABA.x1 && p.z > BABA.z0 && p.z < BABA.z1;
function babaWay(army, u, want) {
  // 南北の柵の線上では内外の判定や壁の交差判定が揺れる。先に柵から離れ、角と門へ回る。
  if ((inBaba(want) || inBaba(u.pos)) && u.pos.x > BABA.x0 + 3 && u.pos.x < BABA.x1 - 1 &&
      (Math.abs(u.pos.z - BABA.z0) < 1.2 || Math.abs(u.pos.z - BABA.z1) < 1.2)) {
    const w = u._k03Baba || (u._k03Baba = { x: 0, z: 0 });
    // 柵の内側にいる兵を外へ向けると、柵に遮られて同じ場所に留まる。
    const inside = inBaba(u.pos);
    w.x = u.pos.x;
    // 道案内は二歩以内を到着とみなすため、柵際から十分離れた点を返す。
    w.z = u.pos.z < -3 ? BABA.z0 + (inside ? 4.5 : -4.5) : BABA.z1 + (inside ? -4.5 : 4.5);
    // 12/26 クラウド岐阜城（act bot --mobile 0222 の542秒★★「進めない」(-89,-12)→(-90,-8)）：柵の線の真上（z −12.0）では内外どちらへ引く線も
    //   柵を跨ぐと出る（描かずの探り _k03_baba_probe.mjs）。その時は柵の線から外へ半歩ずらした点を返し、次のコマで内外を決め直す。?k03bb=0 で前
    if (K03BB && army.wallBetween(u.pos, -1, w)) { const zl = u.pos.z < -3 ? BABA.z0 : BABA.z1, s = u.pos.z < -3 ? -1 : 1; w.z = zl + s * 0.6; }
    return w;
  }
  if (inBaba(u.pos) === inBaba(want) || Math.max(Math.abs(u.pos.x + 92), Math.abs(want.x + 92)) > 30 || !army.wallBetween(u.pos, -1, want)) return null;
  const a = BABA_GAPS[0], b = BABA_GAPS[1];
  const g = dist(u.pos, a) + dist(a, want) <= dist(u.pos, b) + dist(b, want) ? a : b;
  const w = u._k03Baba || (u._k03Baba = { x: 0, z: 0 });
  const inside = inBaba(u.pos), lane = Math.abs(u.pos.z - g.z) < 1.6 && Math.abs(u.pos.x - g.x) < 3.2;
  if (lane) { w.x = g.x + (inside ? 1 : -1) * g.s * 3; w.z = g.z; return w; }   // 口の筋に居れば口を抜ける
  if (inside) { w.x = g.x - g.s * 2; w.z = g.z; return w; }   // 中から出る時は、まず口の内の一点へ
  const out = u._k03BabaOut || (u._k03BabaOut = { x: 0, z: 0 });
  out.x = g.x + g.s * 3; out.z = g.z;
  if (!army.wallBetween(u.pos, -1, out)) { w.x = out.x; w.z = out.z; return w; }
  let best = null, bd = 1e9;
  for (const c of BABA_CORNERS) {
    if (army.wallBetween(u.pos, -1, c)) continue;
    const d = dist(u.pos, c) + dist(c, out);
    if (d < bd) { bd = d; best = c; }
  }
  if (!best) {
    // 11/29 06:50 UTC クラウド岐阜城（K582 act bot --mobile 0641 の835秒★★「進めない」(-88,-12)→(-89,-8)）：柵の線の真上に立つと、
    //   どの角へ引く線も柵を跨ぐと出て道が無く、柵へまっすぐ押し続けた。柵から外へ一歩半出てから角を回す
    const ox = u.pos.x < BABA.x0 + 0.8 ? -1 : u.pos.x > BABA.x1 - 0.8 ? 1 : 0, oz = u.pos.z < BABA.z0 + 0.8 ? -1 : u.pos.z > BABA.z1 - 0.8 ? 1 : 0;
    if (!ox && !oz) return null;
    w.x = u.pos.x + ox * 1.5; w.z = u.pos.z + oz * 1.5; return w;
  }
  w.x = best.x; w.z = best.z; return w;
}
// 12/19 クラウド岐阜城（12/12 23:50 の根の続き・act --mobile 2334-2 の652秒★★「取って返す新手」24人が天守の際 (12.5,0) で一点に重なる）：
//   道（ROUTE）の終わりが (0,0) なので、裏門の東から西の本人へ寄せる兵に kWay が道の終わり＝天守の芯 (0,0) を返し、天守（7,1・当たり x 2〜12）の東の壁へ押し付けていた
//   （描かずの探り _k03_tenshu_probe.mjs：(29,4)(20,0)(12.5,0) から西の行き先は皆 (0,0) で天守を跨ぐ）。天守の東から西へ行く兵は、裏門の外→天守の北か南の脇→西の角を回す。?k03tn=0 で前
const K03TN = !(typeof location !== 'undefined' && /[?&]k03tn=0\b/.test(location.search));
//   描かずの通れる所の図（_k03_tenshu_probe.mjs）：天守の当たり x 2〜12.5・z −4〜6、本丸の東の石垣 x 13.5〜14.5（裏門の口 z −3〜2.5）、
//   天守と石垣の間は幅一m の通り（x 12.5〜13.3）。南の脇の西 (x<−2.5, z 3〜9) は塞がるので、口から北の通りへ上がって天守の北 (z −6.6) を西へ回す（南の通りに居る者だけ南へ）
const TN = { x0: 1.2 };
function tenshuWay(u, want) {
  const x = u.pos.x, z = u.pos.z;
  if (!K03TN || x > 40 || Math.abs(z) > 14 || want.x > TN.x0) return null;
  const w = u._k03Tn || (u._k03Tn = { x: 0, z: 0 });
  // 天守の南の脇の西の角 (0.4,8) に着いた者は、塞がる南西 (x<−2.5, z 3〜9) へ斜めに行かず、一度道の筋 (z 1.5) へ下ろす
  if (x <= TN.x0) { if (x > -2.2 && z > 2.6 && z < 10 && want.x < -2.5) { w.x = 0.4; w.z = 1.5; return w; } return null; }
  if (x > 14.8 && (z < -2.4 || z > 1.9)) { w.x = 15.6; w.z = Math.max(-2.2, Math.min(1.7, z)); return w; }   // 石垣の外：口の前へ
  if (x > 13.5) { w.x = 13; w.z = Math.max(-2.6, Math.min(2.2, z)); return w; }   // 口を入る
  if (x > 12.3 && x < 12.85 && z > -2.6 && z < 2.6) { w.x = 13.2; w.z = z; return w; }   // 口の内の天守の際（x 12.5 は z −2 で天守の角に当たる）は一歩東へ
  if (x > 12.3 && z > -4.8 && z < 7.2) { w.x = 13; w.z = -5.4; return w; }   // 天守と石垣の間の通り（x 13）を北へ
  if (z > -4.6 && z < 6.6) return null;   // 天守の当たりの内（来ない所）
  w.x = 0.4; w.z = z > 0 ? 7.8 : -6.6; return w;   // 天守の北（南）の脇を西の角へ
}
// 12/26 18:20 UTC クラウド岐阜城（描かずの足跡 _k03_s4trace SEED 21：④の百六十四秒、本人は二の丸の北の石垣の外 (-51〜-60,15〜19) に立ち、
//   八m 先の石垣の上の木造の兵へ寄れず討0 のまま④が締まった＝12/26 1230-2 の「④の印の十五m 手前で寄れない」と同じ形）。
//   本人の行き先（ピン・狙う敵）が二の丸の内で本人が石垣の外の北か南に居る時は、西の角の外 → 二の丸の口の外 → 口の内と回らせる。
//   本人の道案内（player.js の案内・hud_route の道の線・playbot の goTo）だけに効き、兵の歩みは変えない。?k03niw=0 で前
const K03NIW = !(typeof location !== 'undefined' && /[?&]k03niw=0\b/.test(location.search));
const K03NIW5 = !(typeof location !== 'undefined' && /[?&]k03niw5=0\b/.test(location.search));
const NI_W = { x: 0, z: 0, botRadius: 1.2 };
function niWay(u, want) {
  if (!K03NIW || !u?.isPlayer) return null;
  const x = u.pos.x, z = u.pos.z;
  // 12/26 22:30 UTC クラウド岐阜城（描かずの足跡 _k03_dl5 SEED 3：⑤の行き先＝上台所の先 (-20,0) で、本人が二の丸の櫓門の北の石垣の外 (-70,11) に
  //   八百七十秒立ち尽くした）：⑤の行き先が二の丸より東（上台所・本丸）で、本人が二の丸の西の角の脇（x<−62）の石垣の外に居る時も、同じく口から入れる。?k03niw5=0 で前
  const past = K03NIW5 && want.x >= -50.5 && want.x < 15 && Math.abs(want.z) < 25 && x < -62;
  if (!past && !(want.x > -69.5 && want.x < -50.5 && want.z > -9.5 && want.z < 7.5)) return null;
  if (x > -70 && x < -50 && z > -10 && z < 8) return null;   // もう内に居る
  if (x < -80 || x > -42 || z > 22 || z < -22) return null;
  if (x > -72.5 && (z >= 8 || z <= -10)) { NI_W.x = -74; NI_W.z = z > 0 ? 11.5 : -13.5; return NI_W; }   // 石垣の脇：西の角の外へ
  if (x <= -70 && Math.hypot(x + 73.5, z + 2) > 1.6 && Math.abs(z + 2) > 1.8) { NI_W.x = -73.5; NI_W.z = -2; return NI_W; }   // 口の外へ
  if (x <= -70) { NI_W.x = -66.5; NI_W.z = -2; return NI_W; }   // 口を通って内へ
  return null;
}

// 12/28 08 UTC クラウド岐阜城（act bot 2317 の1198秒 時切れ：⑤の427秒から本人が二の丸の内 (-61,-9) に七百七十秒立ち、高所の矢を受け続けた。
//   跡の居所 z −9 は下の K03NW の止め（内の兵の行き先が石垣のすぐ外なら内の二・五 m 手前 z0+2.5＝−9.4 で止める）とぴたり同じ＝兵の重なりの止めが本人にも効き、
//   石垣の外の敵へ向かう本人を石垣の内に縫い止めていた）：本人だけは止めず、石垣の口（二の丸・上台所の東西の口＝道の筋）へ回して外へ出す。兵の止めは今まで通り。?k03nwp=0 で前
const K03NWP = !(typeof location !== 'undefined' && /[?&]k03nwp=0\b/.test(location.search));
// 口：[内の点, 外の点]（ROUTE の筋の上）。IN_RECTS と同じ並び
const IN_GATES = [
  [[{ x: -67, z: -2 }, { x: -74.5, z: -2 }], [{ x: -51, z: 0.4 }, { x: -45.5, z: 0.7 }]],
  [[{ x: -39, z: 0.9 }, { x: -44.5, z: 0.9 }], [{ x: -27, z: -1.2 }, { x: -21.5, z: -1.4 }]],
];
const NWP_W = { x: 0, z: 0 };
function nwpWay(u, want) {
  if (!K03NWP || !u?.isPlayer) return null;
  const x = u.pos.x, z = u.pos.z;
  for (let i = 0; i < IN_RECTS.length; i++) {
    const R = IN_RECTS[i];
    const wOut = want.x > R.x0 - 1 && want.x < R.x1 + 1 && ((want.z > R.z1 && want.z < R.z1 + 14) || (want.z < R.z0 && want.z > R.z0 - 14));
    // 口から出た本人（石垣の東西の脇・z が石垣の内の幅）が石垣の南北のすぐ外へ行く時は、角の外を回す（真っすぐだと角の石垣に押し付く）
    if (wOut && z > R.z0 && z < R.z1 && ((x <= R.x0 && x > R.x0 - 5) || (x >= R.x1 && x < R.x1 + 5))) {
      NWP_W.x = x <= R.x0 ? R.x0 - 1.5 : R.x1 + 1.5; NWP_W.z = want.z > R.z1 ? R.z1 + 2 : R.z0 - 2; return NWP_W;
    }
    if (!(x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1)) continue;
    if (!wOut) return null;
    let g = null, bd = 1e9;
    for (const G of IN_GATES[i]) { const d = Math.hypot(G[0].x - x, G[0].z - z) + Math.hypot(G[1].x - want.x, G[1].z - want.z); if (d < bd) { bd = d; g = G; } }
    const p = (x - g[0].x) * Math.sign(g[1].x - g[0].x) > -1.6 && Math.abs(z - g[0].z) < 2.2 ? g[1] : g[0];   // 口の内の点に着いた・口の筋を越えたら外の点へ（外へ出れば内の決まりは外れる）
    NWP_W.x = p.x; NWP_W.z = p.z; return NWP_W;
  }
  return null;
}

function gifuWay(army, u, want) {
  { const n = niWay(u, want); if (n) return n; }
  { const n = nwpWay(u, want); if (n) return n; }
  { const b = babaWay(army, u, want); if (b) return b; }
  { const t = tenshuWay(u, want); if (t) return t; }
  // 12/27 クラウド岐阜城（act bot --mobile --q=stackdbg=1 0310 の347秒★★：「織田秀信の上台所の備 一」十七人が二の丸の北の石垣の内 (-51〜-57,9.2) で
  //   hold のまま重なり十五組。DBG＝持ち場 moveTo は内 (z 6.5〜9)・遠い行き先 _farWant は石垣の外 (z 12〜20)＝石垣の下の寄せ手へ歩み寄る遠い兵（K074 の _farApp）。
  //   石垣は wallBetween に入らないので、内の兵が外の敵へ真っすぐ寄り、北の当たり (z 9.9) に押し付いて重なった）：
  //   二の丸・上台所の内に居る兵の行き先が、すぐ外（南北の石垣の向こう十四 m 内）なら、石垣の内の二・五 m 手前で止める（x はそのまま。口を通る道は今まで通り）。?k03nw=0 で前
  if (K03NW) for (const R of IN_RECTS) {
    if (u.pos.x > R.x0 && u.pos.x < R.x1 && u.pos.z > R.z0 && u.pos.z < R.z1 && want.x > R.x0 - 1 && want.x < R.x1 + 1
      && ((want.z > R.z1 && want.z < R.z1 + 14) || (want.z < R.z0 && want.z > R.z0 - 14))) {
      const w = u._k03Nw || (u._k03Nw = { x: 0, z: 0 });
      w.x = Math.min(R.x1 - 2.5, Math.max(R.x0 + 2.5, want.x)); w.z = want.z > R.z1 ? R.z1 - 2.5 : R.z0 + 2.5;
      return w;
    }
    // 12/27 06:20 UTC クラウド岐阜城（act bot --mobile --q=stackdbg=1 0620 の232秒★★：「木造長政の隊」二十七人のうち二十人が二の丸の南の石垣の外の下
    //   (-59〜-65,-12.5) で重なり二十三組。DBG＝遠い行き先 _farWant は内 (z −0.3〜−8)・持ち場 moveTo は外 (z −12〜−16)＝上の止めの裏返し。
    //   外の下の兵が内の敵へ真っすぐ寄り、南の当たり (z −11.9) に押し付いた）：外の十四 m 内に居て行き先が内なら、石垣の外の二・五 m 手前で止める。?k03nw2=0 で前
    if (K03NW2 && !u.isPlayer && u.pos.x > R.x0 && u.pos.x < R.x1 && want.x > R.x0 && want.x < R.x1 && want.z > R.z0 && want.z < R.z1
      && ((u.pos.z > R.z1 && u.pos.z < R.z1 + 14) || (u.pos.z < R.z0 && u.pos.z > R.z0 - 14))) {
      const w = u._k03Nw || (u._k03Nw = { x: 0, z: 0 });
      w.x = Math.min(R.x1 - 2.5, Math.max(R.x0 + 2.5, want.x)); w.z = u.pos.z > R.z1 ? R.z1 + 2.5 : R.z0 - 2.5;
      return w;
    }
  }
  // 本丸の南北の石垣の外から、同じ x の持ち場へ直進しない。
  // 新手が (-6,15) から (-6,0) を目指すと、道の同じ区間に
  // 投影されて kWay が迂回を省き、石垣の下で止まっていた。
  // 外側で西へ回り、本丸の口の中央へ寄せてから入る。
  let honGate = u._k03HonGate;
  const intoHon = want.x > -12 && want.x < 12 && Math.abs(want.z) < 7;
  // 11/18 クラウド kaito2（持ち主）：本丸の口の櫓門の脇の台（x −14〜−10・z ±2.4〜5.0）の内の角。
  //   (-10,5) の新手が (-10,0) へ真っすぐ寄ると台の東の縁に当たり二十秒止まった（act bot ⑤）。台の東へ一歩出てから寄せる
  const uz = Math.abs(u.pos.z), wz = Math.abs(want.z);
  if (u.pos.x > -12 && u.pos.x < -9.3 && uz < 7.5 && want.x < -8.8 && want.x > -12
    && ((uz >= 4.6 && wz < 4.6) || (uz < 2.8 && wz > 2.8))) {
    const pg = u._k03PierWay || (u._k03PierWay = { x: 0, z: 0 });
    pg.x = -7.8; pg.z = u.pos.z;
    return pg;
  }
  if (!intoHon) { if (honGate) honGate.active = false; }
  else {
    if (!honGate?.active && Math.abs(u.pos.z) > 10 && u.pos.x > -16 && u.pos.x < 16) {
      honGate ||= (u._k03HonGate = { x: 0, z: 0 });
      honGate.active = true; honGate.phase = 0;
      honGate.outerZ = Math.sign(u.pos.z) * Math.max(16, Math.abs(u.pos.z));
    }
    if (honGate?.active) {
      // 曲がり角へ着く前に次へ切り替えず、石垣の角を斜めに切らない。
      if (honGate.phase === 0 && Math.abs(u.pos.z - honGate.outerZ) < 0.6) honGate.phase = 1;
      if (honGate.phase === 1 && u.pos.x < -17.4) honGate.phase = 2;
      if (honGate.phase === 2 && Math.abs(u.pos.z) < 0.6) honGate.active = false;
      if (honGate.active) {
        honGate.x = honGate.phase === 0 ? u.pos.x : -18;
        honGate.z = honGate.phase === 2 ? 0 : honGate.outerZ;
        return honGate;
      }
    }
  }
  // 七曲りの兵を西の百曲りへ吸い寄せず、南から門下まで登らせる。
  // 11/18 20:05 UTC クラウド kaito2 持ち主：⑤で福島勢の後列の侍が南の斜面 (-12,42)・(-18,23) から本丸の門の東の持ち場 (6,8) へ斜めに直進し、二十秒止まった（act bot 19:55 ほか）。
  //   列の頭が登り切った門の南の下 (-19,13) を通してから持ち場へ寄せる
  if (u.group?._gfSouth && u.pos.z > 10) {
    // 道案内は二歩以内を到着とみなすため、切り替え線より三歩先へ導く。
    if (want.z < 10 && u.pos.z > 15) { const up = u._k03Up || (u._k03Up = { x: -19, z: 12 }); return up; }
    return want;
  }
  // 居館に残った行軍兵も門を通す。近い持ち場へ直進すると、
  // 南北の塀や御殿に阻まれたままになる（浅野勢が二十秒以上停止）。
  // 居館へ向かう段も対象。奥の曲輪へ向かう時だけでは、第二段の兵が巨石の外から道へ戻れない。
  // 奥の口を出た後は各兵の列の持ち場へ進む。同じ -117 の点へ送り続けると、
  // 後列が出口に重なり、持ち場へ戻る歩みと門を出る歩みを繰り返してしまう。
  if (u.group?._gfGo && u.pos.x >= -122 && want.x >= -122
    && dist(u.pos, want) < 16
    && Math.abs(army.world.heightAt(want.x, want.z) - u.pos.y) < 1.8
    && !army.wallBetween(u.pos, -1, want)) return want;
  if (u.group?._gfGo && u.group._gfTo?.x > -142 && u.pos.x > -166 && u.pos.x < -119
    && (u.pos.x < -122 || want.x >= -122)) {
    // 門前の後列は近くの持ち場で列を整える。そこからも門の先へ誘導すると、
    // 持ち場への到着が揃わず、隊の要を八秒ごとに後ろへ戻し続ける。
    if (dist(u.pos, want) < 3 && !army.wallBetween(u.pos, -1, want)) return want;
    const gate = u._k03MarchGate || (u._k03MarchGate = { x: 0, z: 0 });
    const x = u.pos.x, z = u.pos.z;
    // 奥の口を出た兵は外側で門の筋へ寄せる。内側の -126 へ戻すと、
    // 口の脇の塀へ斜めに進もうとして、次の砦へ向かう列が止まる。
    if (u.group._gfTo.x > -122 && x >= -122 && Math.abs(z) < 11.5) {
      // 11/18 クラウド（持ち主）：口の塀から二歩より東へ出た兵は、塀を挟まなければ持ち場へ直に行く。
      //   門の筋（z=-2.9）へ戻すと、口の外 (-118.5,0.4) で門を抜ける列と押し合い二十秒止まった（act bot）
      if (x >= -120 && !army.wallBetween(u.pos, -1, want)) return want;
      gate.around = 0;
      const inLane = Math.abs(z + 2.9) <= 1.7;
      gate.x = inLane ? -117 : Math.max(x, -119);
      gate.z = inLane ? z : Math.min(-1.4, Math.max(-4.4, z));
      return gate;
    }
    // 西門を入った兵は庭の側で門の通りへ戻す。巨石を回る誘導を
    // 内側にも掛けると、西の石垣へ戻ろうとして列が止まる。
    // 行き先を -139 にすると、着いた兵が境の手前 (-139.x) に残り、同じ点を目指したまま動かない（11/18 クラウドせ・浅野と池田の兵が百秒以上重なった）。境の先へ送る。
    if (x >= -142 && x < -139 && Math.abs(z) < 12) {   // 11/18 クラウド kaito2：塀の内の隅 (-141.6,-11.6) の兵が |z|<11.5 から外れて外の回り込み（西へ）を取り、塀に当たって止まった
      gate.around = 0;
      gate.x = Math.abs(z - 1.2) > 1 ? -136 : -131; gate.z = 1.2; // 11/18 クラウド kaito2：門の筋から外れた兵を真横（同じ x）へ寄せると、冠木門の柱の内 (-140.9,5.5) に当たって二十秒止まった（描かずの探り）。塀から離れる斜めへ ／ 11/18 モ三：浅野の騎馬が口の内 (-141,1) で近い味方に塞がれ20秒止まった→先を遠く
      return gate;
    }
    // 門前の巨石は x=-160〜-145 に続く。南から来た兵をその場で
    // 門の高さへ寄せると石垣に突き当たるため、西端を回ってから道へ入る。
    const entryZ = 3.3 - (x + 160) * 1.7 / 15;
    const farOut = Math.abs(z) >= 14;
    if (farOut) { gate.around = 0; gate.x = -165; gate.z = x > -164.5 ? z : 3.75; return gate; }   // 11/18 クラウド kaito2：押されて塀の外 (-154.6,28) へ出た浅野の兵が、前の回り込み（-164,3.75 へ）を覚えたまま町家に当たって二十秒以上止まった。塀の外は下の「西へ回る」筋を使う
    if (!farOut && !gate.around && x > -162 && x < -142 && Math.abs(z - entryZ) > 3.6) gate.around = 1;
    if (gate.around === 1) {
      if (x > -163.5) { gate.x = -164; gate.z = z; return gate; }
      gate.around = 2;
    }
    if (gate.around === 2) {
      if (Math.abs(z - 3.75) > 0.8) { gate.x = -164; gate.z = 3.75; return gate; }
      gate.around = 0;
    }
    if (x < -145) {
      // 門の高さへ直行すると、西端では北側の巨石へ寄りすぎる。
      // まず巨石の外で斜めの通路の中心へ入り、東端まで通ってから門へ向かう。
      if (x < -160 && Math.abs(z - entryZ) > 0.8) { gate.x = -164; gate.z = 3.75; }
      else { gate.x = -140.5; gate.z = Math.min(u.mounted ? 1.9 : 2.6, Math.max(u.mounted ? 0.5 : -0.2, z)); }   // 11/18 クラウド kaito2（持ち主）：-144 では行き先の手前 (-147,3)・(-146,3) で着いたとみなす輪に入り、通路の兵が二十秒止まった（act bot 120秒）。門の柱の筋の先まで送る   // 11/18 クラウド kaito2：通路の兵を一点 (-144,1.5) へ集めると、二十七人が一列に詰まり (-151,-1.6) で二十秒止まった。門の幅（柱の内）の筋のまま寄せる
      return gate;
    }
    if (Math.abs(z) >= 11.5) {
      // 塀の外は西へ回り、居館の西門から入る。塀を横切って道へ戻さない。
      // -147 で折れると巨石の列を斜めに横切る。西端まで回ってから門の筋へ寄せる。
      // 町家の並びの間（-167〜-163）を通す。-164 は町家の角に当たり、浅野勢の後ろが (-164,28) で五分止まった（11/18 クラウドせ）
      gate.x = Math.abs(z) < 14 ? x : -165;
      gate.z = Math.abs(z) < 14 ? Math.sign(z) * 16 : x > -164.5 ? z : 3.75;
      return gate;
    }
    if (x < -141) {
      // 門の柱の内（z −0.2〜2.6）にいる兵はその筋のまま門を抜ける。筋が外れた兵だけ西へ戻して寄せ直す（一歩外れただけで -147 へ戻すと、門前で行き戻りした）
      // 11/18 夜50-44：馬は体が幅広い。門の柱の内の端 (z 2.6) の筋を通すと、浅野の騎馬が (-144,3) で柱に擦れて二十秒止まった（act bot 127秒）。騎馬は筋の真ん中寄り（z 0.5〜1.9）を通す
      // 11/19 01:05 UTC クラウド kaito2 持ち主：それでも門の二歩外 (-145,2) の浅野の騎馬が (-139,1.9) へ斜めに寄せられ、柱に馬の肩が掛かって二十秒止まった（act bot 140秒）。
      //   騎馬は門の外で一度筋の真ん中 (z 1.2) へ横に寄ってから、真っすぐ門を抜ける
      if (u.mounted && x < -143.2 && Math.abs(z - 1.2) > 0.4 && Math.abs(z - 1.2) <= 2.4) { gate.x = -143.4; gate.z = 1.2; return gate; }
      if (Math.abs(z - 1.2) <= 1.6) { gate.x = -139; gate.z = Math.min(u.mounted ? 1.6 : 2.6, Math.max(u.mounted ? 0.8 : -0.2, z)); return gate; }
      // 11/18 クラウド kaito2（持ち主 08:15）：横へ寄る点 (-143.8,2.4) の一歩内に着いた兵（浅野の足軽 (-144,3)）は着いたとみなされ、門の筋へ入らず二十秒止まった（act bot 118秒）。寄る点の一歩内からは筋の内へ斜めに抜ける
      if (Math.hypot(x + 143.8, z - Math.min(2.4, Math.max(0, z))) < 1.3) {   // 11/22 クラウド 岐阜城の持ち主：0.9 では (-143,3)（寄る点から1.0）の浅野の侍が着いたとみなされ二十秒止まった（act bot 162秒）
       gate.x = -139; gate.z = Math.min(u.mounted ? 1.6 : 2.2, Math.max(u.mounted ? 0.6 : 0.2, z)); return gate; }   // 11/18 18:22 UTC クラウド kaito2 持ち主：浅野の騎馬が (-143.6,3.0) から (-139,2.2) へ寄せられ門の柱（z 2.6）に馬の肩が擦れて止まった（描かずの探り 107〜109秒）。騎馬は筋の真ん中寄りへ
      gate.x = -143.8; gate.z = Math.min(2.4, Math.max(0, z));   // 柱の脇 (-145,3.5) から -147 へ戻すと押し合いで動けなかった。門の前で横へ寄るだけ
      return gate;
    }
    // 居館の守りへ向かう兵は庭の持ち場へ。次の曲輪へ向かう兵だけ奥の口を抜ける。
    if (u.group._gfTo.x > -122) {
      // 11/18 クラウド kaito2：皆を一点 (-117,-2.9) へ通すと、浅野の騎馬と足軽が口の内 (-126,-3) で重なり二十秒止まった（act bot）。口の幅（柱の内 z −4.6〜−1.2）の筋のまま抜ける
      const inLane = Math.abs(z + 2.9) <= 1.7;
      gate.x = inLane ? -117 : Math.min(Math.max(x, -135), -126);   // 11/18 夜50-44：西の口を入ったばかり (-139,1) の浅野の騎馬が真南 (-139,-1.4) へ寄せられ、口の脇の塀に馬の尻が当たって二十秒止まった（act bot 133秒）。門から四歩東へ離れる斜めに寄せる
      gate.z = inLane ? z : Math.min(-1.4, Math.max(-4.4, z));
      // 11/22 15:55 UTC クラウド 岐阜城の持ち主：筋の縁の外すぐ (-135.7,-1.17) の池田長吉の手は、寄せる点 (-135,-1.4) が一歩も離れず着いたとみなされ二十秒止まった（描かずの探り 3本に3本）。
      //   筋の内へ半歩入れ、東へ二歩半の斜めに寄せる
      if (!inLane) { gate.x = Math.min(Math.max(x + 2.5, -135), -126); gate.z = Math.min(-1.8, Math.max(-4.0, z)); }
      return gate;
    }
  }
  // 居館の両方の口を、行き帰りとも中央へ寄せてから通す。
  // 近い持ち場へ戻る兵も対象。九歩未満では kWay が道を省き、
  // 奥の口の外 (-118,-6) から塀へ斜めに戻ろうとして止まっていた。
  for (const [x, z] of OTE_PASSAGES) {
    const side = u.pos.x < x ? -1 : 1;
    if (Math.abs(u.pos.x - x) < 8 && Math.abs(u.pos.z) < 12
      && (want.x - x) * side < 0 && Math.abs(want.z) < 12) {
      const gate = u._k03GateWay || (u._k03GateWay = { x: 0, z: 0 });
      gate.x = x + (Math.abs(u.pos.z - z) > 1 ? side : -side) * 3;
      gate.z = z;
      return gate;
    }
  }
  // 11/18 夜50-44：二の丸・上台所の口も同じく筋へ寄せてから通す。二の丸の口の外 (-72,2) の池田長吉の手が
  //   内の (-60,-2) へ真っすぐ寄り、口の北の石垣の角に当たって二十秒止まった（act bot 580秒・石垣は塀の判定に入らない）
  // 12/20 02:10 UTC クラウド岐阜城（描かずの足跡 _gifu_formprobe.mjs「織田秀信の上台所の備 一」：219〜315秒、兵が上台所の北の石垣の外 (-38,9.5) に百秒張り付き、組から八十m 遅れた）：
  //   根＝下の口の決まりは z ±11 の帯の全部を口の筋とみなし、北の土塀の当たり（z 8.9）の外の兵まで上台所の中の点 (-37,0.9) へ寄せていた。
  //   上台所の塀の外（北 z>8.9・南 z<−9.9）にいて、中の口を通らずに済む・回るしかない行き先の兵は、先に塀の外の角へ回す。?k03dk=0 で前
  if (K03DK && u.pos.x > DAI_R.x0 - 1 && u.pos.x < DAI_R.x1 + 1 && (u.pos.z > DAI_R.z1 || u.pos.z < DAI_R.z0)) {
    const wIn = want.x > DAI_R.x0 && want.x < DAI_R.x1 && want.z > DAI_R.z0 && want.z < DAI_R.z1;
    const wSame = !wIn && want.x > DAI_R.x0 - 1 && want.x < DAI_R.x1 + 1 && (want.z > DAI_R.z1) === (u.pos.z > DAI_R.z1);
    if (!wSame) {
      const ref = wIn ? u.pos.x : want.x, w = u._k03Dk || (u._k03Dk = { x: 0, z: 0 });
      w.x = Math.abs(ref + 44) <= Math.abs(ref + 22) ? -44 : -22; w.z = u.pos.z > 0 ? 10.8 : -11.8;
      return w;
    }
  }
  for (const [x, z] of INNER_PASSAGES) {
    const side = u.pos.x < x ? -1 : 1;
    if (Math.abs(u.pos.x - x) < 8 && Math.abs(u.pos.z) < 11
      && (want.x - x) * side < 0 && Math.abs(want.z) < 11) {
      const gate = u._k03GateWay || (u._k03GateWay = { x: 0, z: 0 });
      gate.x = x + (Math.abs(u.pos.z - z) > 1 ? side : -side) * 3;
      gate.z = z;
      return gate;
    }
  }
  // 近い相手まで通れる時は、その場で向き直る。道への投影と前の角の記憶を
  // 先に使うと、二の丸の新手が目の前の相手から離れて道へ戻り、斬り合えない。
  // 塀の向こうや高さの違う曲輪へは直進せず、これまでどおり口を辿る。
  if (dist(u.pos, want) < 16
    && Math.abs(army.world.heightAt(want.x, want.z) - u.pos.y) < 1.8
    && !army.wallBetween(u.pos, -1, want)) return want;
  const q = kWay(army, u, want);
  if (q === want || Math.hypot(q.x - u.pos.x, q.z - u.pos.z) >= 2.6) return babaQ(army, u, q);
  const i = ROUTE.findIndex((p) => p[0] === q.x && p[1] === q.z);
  if (i < 0) return babaQ(army, u, q);
  routeAt(want.x, want.z, RW);
  const j = RW.s > i ? i + 1 : i - 1;
  if (j < 0 || j >= ROUTE.length || (RW.s > i ? j > RW.s : j < RW.s)) { q.x = RW.x; q.z = RW.z; } else { q.x = ROUTE[j][0]; q.z = ROUTE[j][1]; }
  return babaQ(army, u, q);
}
// 12/27 16:40 UTC クラウド岐阜城（act bot --mobile 1636 の620秒★★「進めない」(-89,-12)→(-90,-8)・11/29 0641・12/26 0222 と同じ所の三度目）：
//   babaWay は行き先（ピン）が砦の内か本人が内の時だけ柵を見る。⑤の行き先（本丸）も本人（柵の南の外）も砦の外だと babaWay は何もせず、
//   道（ROUTE）の点 (-90,-8)＝砦の内を kWay が返して、柵の外から真っすぐ押し続けた。道の点が柵の向こうになる時も babaWay で口と角へ回す。?k03bq=0 で前
const K03BQ = !(typeof location !== 'undefined' && /[?&]k03bq=0\b/.test(location.search));
function babaQ(army, u, q) {
  if (!K03BQ || inBaba(q) === inBaba(u.pos) && !(inBaba(q) && Math.abs(u.pos.z - BABA.z0) < 1.2 || inBaba(q) && Math.abs(u.pos.z - BABA.z1) < 1.2)) return q;
  return babaWay(army, u, q) || q;
}
// 隊の次の行き先：道の上の一つ先の曲がり角（b_k07_sawayama.js の wayNext と同じ作り）
const RA = { d: 0, s: 0, x: 0, z: 0 }, RB = { d: 0, s: 0, x: 0, z: 0 };
function wayNext(p, to, out) {
  routeAt(to.x, to.z, RB); routeAt(p.x, p.z, RA);
  // 角を挟んだ二点は、道の番号の差が小さくても直結しない（居館の奥の口で塀を横切った）。
  if (RB.d > 30) { out.x = to.x; out.z = to.z; return out; }
  if (RA.d > 3) { out.x = RA.x; out.z = RA.z; return out; }
  const fwd = RB.s > RA.s;
  let i = fwd ? Math.floor(RA.s) + 1 : Math.ceil(RA.s) - 1;
  if (i >= 0 && i < ROUTE.length && Math.hypot(ROUTE[i][0] - p.x, ROUTE[i][1] - p.z) < 3) i += fwd ? 1 : -1;
  if (i < 0 || i >= ROUTE.length || (fwd ? i > RB.s : i < RB.s)) { out.x = to.x; out.z = to.z; }
  else { out.x = ROUTE[i][0]; out.z = ROUTE[i][1]; }
  return out;
}

function flags(rt) {
  const W = rt.world, S = rt.scene;
  // 池田輝政の本陣：幕と揚羽蝶の旗・篝火（本当に輝政と旗本がいる所だけ）
  S.add(jinmaku(W, HONJIN.x - 4, HONJIN.z, 14, 10, 4, { mon: 'ageha' }));
  for (const [x, z] of [[HONJIN.x + 6, HONJIN.z - 8], [HONJIN.x + 6, HONJIN.z + 8], [START.x - 2, START.z - 7], [START.x - 2, START.z + 7]]) S.add(nobori(W, x, z, 'ageha', 6));
  for (const [x, z] of [[HONJIN.x + 4, HONJIN.z - 4], [HONJIN.x + 4, HONJIN.z + 5]]) S.add(kagaribi(W, x, z));
  // 城方の織田木瓜の旗（曲輪ごと）
  for (const [x, z] of [[-170, -6], [-139, -10], [-138, 9], [-96, -14], [-64, 5], [-36, -6], [-3, 8], [8, 8]]) {
    const m = nobori(W, x, z, 'nobukatsu', 5);   // 'oda' の幟の絵は信長の永楽銭。秀信方は白地の木瓜（K365）
    S.add(m);
    // 開城で下ろす旗には、後から足した旗だけでなく元の本丸の旗も含める。
    if (x >= -12) rt.flags.k03k?.flags.push({ m, y0: m.position.y });
  }
  for (const [x, z] of [[OTE.x + 6, OTE.z - 6], [NI.x + 6, NI.z - 6], [HON.x - 6, HON.z + 4]]) S.add(kagaribi(W, x, z));
}

// 石垣の曲輪の縁を、口（gapAt）を全部空けて積む（castle_plan の石垣は口を一つしか切らないので、口が二つの曲輪はここで）。
// 縁から 2.6m 外へ張り出して積み、天端に狭間の土塀を載せる。角は辺を伸ばしてつなぐ
function stoneRing(...a) { return drainSteps(stoneRingK(...a)); }
function* stoneRingK(rt, k, KB, o = {}) {
  const W = rt.world, poly = k.poly, c = polyCenter(poly), PUSH = 2.6, top = W.heightAt(c.x, c.z) + 0.3;
  const gaps = Array.isArray(k.gapAt[0]) ? k.gapAt : [k.gapAt], gw = o.gapW ?? 6.5;
  for (let i = 0; i < poly.length; i++) {
    yield 1; const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length], len = Math.hypot(bx - ax, bz - az);
    const ux = (bx - ax) / len, uz = (bz - az) / len;
    const out = -uz * ((ax + bx) / 2 - c.x) + ux * ((az + bz) / 2 - c.z) >= 0 ? 1 : -1;
    const nx = -uz * out, nz = ux * out;
    // この辺の上の口を [t0, t1]（m）で切る
    const cuts = gaps.map(([gx, gz]) => ({ t: (gx - ax) * ux + (gz - az) * uz, d: Math.abs((gx - ax) * nx + (gz - az) * nz) }))
      .filter((g) => g.d < 1 && g.t > -1 && g.t < len + 1).map((g) => [g.t - gw / 2, g.t + gw / 2]).sort((p, q) => p[0] - q[0]);
    let s = -PUSH;
    const runs = [];
    for (const [t0, t1] of cuts) { if (t0 > s + 0.5) runs.push([s, t0]); s = Math.max(s, t1); }
    if (len + PUSH > s + 0.5) runs.push([s, len + PUSH]);
    for (const [t0, t1] of runs) {
      const p = (t, d) => [ax + ux * t + nx * d, az + uz * t + nz * d];
      const m = ishigaki(W, [p(t0, PUSH), p(t1, PUSH)], { topY: top, capIn: PUSH + 0.2, lean: 0.22, minH: o.minH ?? 3.4, maxH: o.maxH ?? 7, out, batch: KB, scene: rt.scene, big: o.big ?? 1.2, kind: 'nozura' });
      if (!m.isBatchedPart) rt.scene.add(m);
      const [x0, z0] = p(t0, PUSH - 0.7), [x1, z1] = p(t1, PUSH - 0.7);
      if (o.hei !== false) dobei(W, [x0, z0, x1, z1], { hikae: -out, batch: KB, baseY: top - 0.05, shikkui: true });
      // K168（12/05 クラウドか）：石垣の上の白い土塀は描くだけで当たりが無く、二の丸・上台所・本丸の中の者が塀を素通しして石垣の外へ出た（collide_audit 岐阜 疑い51の上位）。
      //   塀の線に細い当たり（口は上の cuts で空けたまま）。弾の通りは今まで通り（noMissile）で、守り手の撃ち合いの重さは変えない
      if (o.hei !== false) solidSeg(x0, z0, x1, z1, 0.15).noMissile = true;
    }
  }
}

// 居館は建物と視点の判定で同じ寸法を使う（中央の登り道は空ける）。
const GIFU_GOTEN = [{ x: -133, z: -8, w: 10, d: 5 }, { x: -129, z: 8, w: 8, d: 4.5 }];

// 櫓門の梁と渡櫓・居館は、細い部品の隙間でも視点を通さない。
// 描く回数を抑えたコマでも働く体積の判定。人が歩く門下は空ける。
function gifuGateCamera(W, lookouts) {
  const previous = W.cameraBlockFraction;
  // 渡櫓と屋根を分ける。屋根は高さ6mから棟まであり、軒は壁より張り出す。
  // 門下の通路まで軒の幅で塞がないよう、体積を二つに分けて起動時だけ作る。
  const gates = [-70, -12].flatMap(x => {
    const z = x === -70 ? -2 : 0, y = W.heightAt(x, z);
    return [{ x, z, y, hw: 2.1, hz: 5.1, low: 3.325, high: 6 },
      { x, z, y, hw: 2.8, hz: 5.9, low: 6, high: 7.9 }];
  });
  // 中腹の物見櫓も、木組みの隙間へ視点を通さない（全戦の通し確認）。
  // 共有の形から一度だけ寸法を取り、旗や梯子の通路まで囲わない。
  for (const lookout of lookouts) {
    lookout.updateMatrixWorld(true);
    lookout.traverse((m) => {
      if (!m.isMesh || !m.userData.camBlock || !m.geometry) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      const box = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
      gates.push({ x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2,
        y: box.min.y, hw: (box.max.x - box.min.x) / 2, hz: (box.max.z - box.min.z) / 2,
        low: 0, high: box.max.y - box.min.y });
    });
  }
  // 通し確認の黒い屋根被り：門だけでなく、道の両脇の御殿も止める。
  // goten の壁高3m・軒出1.3m・瓦屋根の高さに合わせる。
  // 歩行の当たりは変えず、屋根の下の縁側と中央の道を残す。
  for (const { x, z, w, d } of GIFU_GOTEN) {
    const y = W.heightAt(x, z), ez = d / 2 + 1.3;
    gates.push({ x, z, y, hw: w / 2 + 0.11, hz: d / 2 + 0.11, low: 0, high: 3 },
      { x, z, y, hw: w / 2 + 1.3, hz: ez, low: 2.7, high: 3.08 + ez * 0.62 + 0.2 });
  }
  // 12/05 16:55 UTC クラウド岐阜城（⑥初めての目の写真 874×402・30秒）：①総門の冠木門の本柱がカメラと本人の間に入り、
  //   画の真ん中を縦に塞いで本人も津田の衆も見えなかった。総門（-176,5.2・幅5.6・横向き）の本柱と控柱も視点を通さない
  for (const pz of [5.2 - 2.97, 5.2 + 2.97]) {
    for (const [px, r] of [[-176, 0.3], [K834_MON ? -174.4 : -177.6, 0.22]]) gates.push({ x: px, z: pz, y: W.heightAt(px, pz), hw: r, hz: r, low: -0.3, high: 3.7 });
  }
  W.cameraBlockFraction = function (from, to) {
    let hit = previous?.call(this, from, to) ?? null;
    for (const g of gates) {
      let enter = 0, exit = 1;
      for (let axis = 0; axis < 3; axis++) {
        const a = axis === 0 ? from.x - g.x : axis === 1 ? from.y - g.y : from.z - g.z;
        const d = axis === 0 ? to.x - from.x : axis === 1 ? to.y - from.y : to.z - from.z;
        const low = axis === 0 ? -g.hw : axis === 1 ? g.low : -g.hz;
        const high = axis === 0 ? g.hw : axis === 1 ? g.high : g.hz;
        if (Math.abs(d) < 1e-8) { if (a < low || a > high) { exit = -1; break; } }
        else {
          const t0 = (low - a) / d, t1 = (high - a) / d;
          enter = Math.max(enter, Math.min(t0, t1));
          exit = Math.min(exit, Math.max(t0, t1));
        }
        if (enter > exit) break;
      }
      if (enter <= exit && (hit === null || enter < hit)) hit = enter;
    }
    return hit;
  };
}

// 岐阜城の構え（手本：docs/battle_refs/k03_gifu.md）
// 12/24 クラウド岐阜城（⑥初めての人の目・13758／14043 の⑤上台所の白い砂利の一面の黒い点）：点は地面のシェーダーの細かな凹凸
//   （土の絵の明るさ・土塊の窪み・小石を高さとみなして法線を傾ける trodHeight）が、白い砂利の平場の上で日を受けて一画素ずつ陰を落とした物。
//   城の平場（castleCover）では粒の凹凸を二割まで弱め、斜面の雨溝（slopeRelief）だけ残す。色・絵の読み・面は同じ（?k03fr=0 で前）
const K03FR = !(typeof location !== 'undefined' && /[?&]k03fr=0\b/.test(location.search));
function gifuFloorRelief(W) {
  const mat = W.terrain?.material;
  if (!K03FR || !mat || mat.isMeshLambertMaterial || !mat.onBeforeCompile) return;
  const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (sh, r) {
    compile.call(this, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace(/(soilViewDistance\)\) \+ slopeRelief;)/, '$1\n            trodHeight = mix(trodHeight, slopeRelief, castleCover * 0.8);');
  };
  mat.customProgramCacheKey = () => key + '|gifuFloorRelief';
  mat.needsUpdate = true;
}
function* buildGifu(rt, F) {   // K626：段の間で一コマ返す（yield* で回す）
  const W = rt.world, KB = makeKitBatch(), K = Object.fromEntries(PLAN.kuruwa.map((k) => [k.id, k]));
  try { gifuFloorRelief(W); } catch (e) { console.warn(e); }
  // 居館・二の丸・上台所・本丸は野面の石垣に白い土塀。居館の土塀は castle_plan が壊せる塀（狭間・弾を止める）で建てるので、ここは巨石の石垣だけ
  stoneRing(rt, K.ote, KB, { hei: false, big: 2.2, minH: 2.6 });
  // 砦の背後の二の丸は低い野面積みとし、居館の巨石の構えと分ける。
  yield 1; yield* stoneRingK(rt, K.ni, KB, { minH: 1.6, maxH: 3, big: 0.8 });
  yield 1; for (const id of ['dai', 'hon']) yield* stoneRingK(rt, K[id], KB);
  yield;
  // 居館の入口：通路の両側に二メートルほどの巨石を立て並べる（岐阜市の発掘。フロイスが見た館の道）
  for (const sd of [-1, 1]) {
    const m = ishigaki(W, [[-160, 3.3 + sd * 4.8], [-145, 1.6 + sd * 4.8]], { top: 1.6, minH: 2, maxH: 2.6, out: -sd, big: 2.6, lean: 0.12, batch: KB, scene: rt.scene, kind: 'nozura' });
    if (!m.isBatchedPart) rt.scene.add(m);
  }
  // 山上の一の門：通路に沿って巨石を並べる（岐阜市の令和六年度の調査で道三期とみられる巨石の石垣）
  for (const sd of [-1, 1]) {
    const m = ishigaki(W, [[-86, -7.2 + sd * 3.2], [-77.5, -4 + sd * 3.2]], { top: 1.2, minH: 1.6, maxH: 2.4, out: -sd, big: 2.2, lean: 0.12, batch: KB, scene: rt.scene, kind: 'nozura' });
    if (!m.isBatchedPart) rt.scene.add(m);
  }
  // 城下の総門口（津田藤三郎の受け持ち）：冠木門の両脇に短い土塀
  // K666：土台の高さを塀の真ん中の地面で決めると、門の脇の端（低い所）で 0.37m 浮いた。塀の線で一番低い地面に置く
  for (const sd of [-1, 1]) dobei(W, [-176, 5.2 + sd * 3, -176, 5.2 + sd * 11], { batch: KB, baseY: Math.min(...[3, 5, 7, 9, 11].map((d) => W.heightAt(-176, 5.2 + sd * d))) - 0.05 });
  for (const sd of [-1, 1]) solidSeg(-176, 5.2 + sd * 3, -176, 5.2 + sd * 11, 0.15).noMissile = true;   // K168（12/05 クラウドか）：総門の脇の土塀にも当たり（描くだけだった）
  yield 1; yield* finalizeKitBatchK(rt, KB);
  yield;
  // 12/9 クラウドか（act bot で本人が総門の外 (-177,2)〜(-180,5) に押し付いて二十秒〜一戦止まる）：総門の扉と控柱が攻め手の側（西）へ向いており、
  //   開いた扉の板（当たり）と南の土塀の端の間に外向きの袋ができ、印（東）へ真っすぐ歩く者が袋の奥へ詰まった。冠木門の扉は内へ開き控柱も内に立つので、
  //   門を城の側（東）へ向け直す（外の面は土塀と揃い袋が無くなる・?k834mon=0 で前）
  rt.scene.add(kabukimon(W, -176, 5.2, 5.6, K834_MON ? -Math.PI / 2 : Math.PI / 2));
  // 門：居館の冠木門・一の門・二の丸の櫓門（入って右へ折れる石段）・上台所の門・本丸の門・裏門（形だけ。開いた門）
  yield 1; rt.scene.add(kabukimon(W, -142, 1.2, 5.6, Math.PI / 2), kabukimon(W, -122, -2.9, 5.2, Math.PI / 2), kabukimon(W, -76.5, -3.2, 4.6, 0.9),
    kabukimon(W, -40, 0.9, 4.8, Math.PI / 2), kabukimon(W, -26, -1.5, 4.8, Math.PI / 2), kabukimon(W, 12, 0, 4.6, Math.PI / 2));
  yield 1; try { yield 1; rt.scene.add(yaguramon(W, -70, -2, 4.6, Math.PI / 2, { doors: false, inside: false }), yaguramon(W, -12, 0, 4.6, Math.PI / 2, { doors: false, inside: false })); } catch (e) { console.warn(e); }
  // 居館の御殿（フロイスが四重と書いた館。ここでは二層の御殿で見せる。戦の時は百々綱家が守った）
  yield;
  try { for (const { x, z, w, d } of GIFU_GOTEN) goten(rt, x, z, { w, d, team: 1, name: '居館の御殿' }); } catch (e) { console.warn(e); }
  // 城下（岐阜町）：西の麓に町家の並び。城下の斬り合いの場（道の周り）からは離し、兵が家の間に詰まらないように
  yield;
  yield 1; rt.scene.add((yield* villageK(W, GB.wx(-212), GB.wz(-32), { n: 6, r: 14, rot: 0.05, fields: 0, bamboo: 0, smoke: 0, seed: 16001, groundedHomes: true })),
    (yield* villageK(W, -168, GB.wz(46), { n: 5, r: 12, rot: -0.1, fields: 0, bamboo: 0, smoke: 0, seed: 16002, groundedHomes: true })));
  // 城下の町家：総門の内外の道の両脇に板葺きの町家を並べる（岐阜町は惣構えの内の町。道からは十歩ほど離し、斬り合いの場を空ける）
  // 門前の南側三軒は奥へ寄せる。z=16 の町家が、巨石を西へ回る兵（-156,17）の道を塞いでいた。
  // 北側も z=-20 へ寄せる。z=-14 の三軒が、(-155,-13) から巨石の西端へ戻る列を塞いでいた。
  // -170・-160 の二軒は一歩ずつ離し、塀の外を回る列の通り道（x=-165）を四歩空ける（11/18 クラウドせ）。
  yield 1; for (const x of [-204, -193, -182, -171, -159, -151]) for (const [z, r] of [[-11, 0.04], [19, -0.04]]) rt.scene.add((yield* hutK(W, x, z + (x > -176 ? (z > 0 ? 6 : -9) : (z > 0 ? 4 : -4)), 8, 5.5, r, { wall: 0x7f6b52, groundedHome: true, minka: false })));
  // 瑞龍寺山の砦（南西の外山。朝のうちに浅野勢が落とした）：浅野の違い鷹の羽の旗が立つ
  yield;
  rt.scene.add(yagura(W, GB.wx(-140), GB.wz(192), { mon: 'asano', team: 0 }));
  // 落ちた外の砦の煙：瑞龍寺山（南西）と、井伊の手が寄せた権現山・稲葉山の砦（南の尾根）。山の上から見渡すと見える
  try { for (const [x, z, sz] of [[-136, 188, 1.6], [-150, 198, 1.1], [-48, 168, 1.4], [-20, 182, 1]].map(([x, z, sz]) => [GB.wx(x), GB.wz(z), sz])) W.addSmokeColumn(x, W.heightAt(x, z) + 1, z, { size: sz, black: true }); } catch (e) { console.warn(e); }
  // 遠景の煙は共有の束のまま、外山まで霧に沈めずに描く。
  farSight(W.smokeCol?.far.mesh, { far: Math.round(280 * GB.k), cap: 0.45 });
  for (const [x, z] of [[-146, 186], [-133, 196], [-142, 200]].map(GB.fp)) rt.scene.add(nobori(W, x, z, 'asano', 6));
  // 横矢の座：二の丸の口と本丸の口の脇の石垣の上。登って来る者を横から撃つ（鉄砲は百曲りを登る段で入る＝manYokoya）
  F.yokoyaZa = [{ x: -66, z: -8.5, rot: -1.03 }, { x: -8, z: -8, rot: -1.04 }].map((yk) => { const z = yokoyaZa(W, yk.x, yk.z, yk.rot, { n: 3 }); rt.scene.add(z.group); return z; });
}
// 横矢の鉄砲を座に入れる（二の丸の口と本丸の口の脇の石垣の上。登って来る者を横から撃つ）
function manYokoya(rt, F, i) {
  const z = F.yokoyaZa[i];
  if (!z || F.yokoya[i]) return;
  const g = enemyGroup(rt, { faction: 'oda', name: '横矢の鉄砲', anchor: z.center, fixed: true, facing: Math.atan2(z.fwd.x, z.fwd.z), width: 2, aggro: 22, morale: 90, fire: true }, wD([uG(3)]));
  g.units.forEach((u, k) => { const s = z.spots[k % z.spots.length]; u.pos.x = s.x; u.pos.z = s.z; });
  g.dmgMult = 0.55;
  // 12/05 13:55 UTC クラウド岐阜城（描かずの足跡：本丸の口の脇の横矢〔座 (-8,-8)〕が十六秒から all_out.js の「見える敵へ」で attack に替わり、
  //   ⑤の続きで石垣の座を降りて南の坂 (-23,29) まで四十歩さまよい、本人の三〜七m で撃たずに立った＝act bot 1320 の★）：横矢は座の守り（持ち場 stay）。落ちる時は fall が解く
  g.stay = true;
  F.yokoya[i] = g;
  F.foes.push(g);
}

// 12/23 08 UTC クラウド岐阜城（act bot --mobile 0752 の149秒〔倒〕：②居館の門で k03s2 の和らぎの内（段の始めから五十秒・本人の討ち0）に、百々綱家の手勢に囲まれ
//   一太刀20〜25（床の0.4 止まり）を毎秒受け、三十六秒で命100→0。0313 に続き②で二度目）：②の固い間の刃の倍を六割→五割、床を0.4→0.3 に。?k03s2b=old で前
const K03S2B_OLD = typeof location !== 'undefined' && /[?&]k03s2b=old\b/.test(location.search);
const K03DAI = !(typeof location !== 'undefined' && /[?&]k03dai=0\b/.test(location.search));
// 12/19 12:40 UTC クラウド岐阜城（せっかち bot の隊列の崩れ・池田長吉の手の遅れ 30〜75m）：攻めの持ち場は兵の真ん中から十五 m ずつ行き先へ寄せる。?k03s15=0 で前
const K03S15 = !(typeof location !== 'undefined' && /[?&]k03s15=0\b/.test(location.search));
const K03FS = !(typeof location !== 'undefined' && /[?&]k03fs=0\b/.test(location.search));
const k03_gifu = {
  resumeSteps: 5,   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを toStep(①〜5) を順に流して作り直す
  // 身の回りの合戦の跡（timeslip_field.js）。岐阜城：旧暦八月二十三日（新暦九月三十日・初秋）の城下と山道。乾いた土埃、倒れた槍と矢、秋口の草
  timeslip: {
    wet: 0.1, dust: 0.6, trample: 0.3, debris: 1.1, arrows: 0.9, maxSlope: 0.3,
    grass: 0x80984e, grassTints: [0xffffff, 0xe4e6c0, 0xd0c898], grassH: 1.1, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.8,
    flagColors: [0xe6dfcc, 0x24211e, 0x5a4a3a],
  },
  // 12/30 クラウドせ K1756-116「天守が始めの向きに写らない」の根：始まりの目（水平より 6 度下）では 264m 先の金華山の頂の天守（目より 12 度上）が
  //   画面の上の端（両軍の帯の裏・874×402 で y 約 15〜50）に掛かっていた。野の固定カメラは戦ごとの見上げ（camLookAt）を使わないので、
  //   始まりの目線だけを 0.2 rad 上げる（天守が帯の下 y 約 90・本人は下の真ん中のまま。後は指で変わる）。?k1756ts=0 で前
  spawn: { x: START.x + 4, z: START.z, heading: Math.PI / 2, ...(K1756TS ? { pitch: 0.2 } : {}) },
  // 11/21 持ち主 クラウド：自動の進軍の道が北西から本陣の陣幕の中へ入り、本人が東の幕に二十分押し付けられた（act bot 討ち取り0）。本陣の南の田を回って寄せ口へ上がる
  marchIn: { road: [[-236, -16], [-218, -14], [-202, -8], [-192, 2]].map(GB.fp), facing: Math.PI / 2 },   // 始めは戦場の枠（西の端 -250）の内。後ろの組と列が枠の外に出ない
  noWake: true,
  minutes: 18,
  pacingWait: () => true,   // 時間だけでは退かない。各曲輪の到着と守りの突破、最後の降伏を待つ（G8）。
  noCavalryMix: true,   // 11/21 クラウド（持ち主）：城山の攻め口は徒歩。浅野の手に混ぜた騎馬武者が居館の奥の口 (-127,-3) で毎回二十秒止まった（act bot 携帯の見なし 3本中3本・123秒）
  depth: gifuDepth,   // 布陣図（docs/fujin/k03_gifu.md）：東軍三万四千の備を城山の西・南西・南に（k03_gifu/kaijo.js）
  lethal: { soft: true },   // 11/9 係A：倒れすぎない強さ（soft）で入れ直す。前の書き：命懸けの戦場は入れない（11/8 bot：入れると山道で手勢が減って十八分で任務失敗。11/9 徳川A：弱め（二つ・三分過ぎ）でも bot 四回とも段④⑤で斬られ続けて止まり任務失敗。共通の lethal の係へ）
  fearKind: { kind: '山城攻め', note: '狭い山道で上から撃たれ、石を落とされる', w: { losses: 1.3, flank: 1.3, iso: 1.2 }, line: '上から来るぞ、伏せよ！' },
  noFrontFill: true,       // 見せかけの軍勢（奥の軽い乱戦・自動の大軍）を重ねない（AA・AF・AP9・AQ6）。見える兵は全部本物
  noDistantBattle: true,
  noLeaderFollow: true,    // 行き先の印は段ごとの一つだけ
  // 12/07 クラウドか K781：左右・奥の備（sayu_army.js）を布陣図（docs/fujin/k03_gifu.md）どおりに。
  //   斬り合ったのは西の水の手・百曲口の池田長吉・輝政の手、南の大手・七曲口の福島・細川・加藤・京極、瑞龍寺山の浅野と一柳
  //   × 城下の津田藤三郎・居館の百々綱家・二の丸の木造長政。井伊直政・本多忠勝は目付で西に立ったまま、秀信の旗本は本丸に籠もったまま＝二線に立たせる。
  //   段の前の道行き・秀信の降伏の締めは翼を立てない
  sayu: {
    on: (rt) => { const F = rt.flags; return F.step >= 1 && F.step <= 5 && !F.ending; },
    first: /池田|福島|細川|加藤|京極|浅野|一柳|津田|百々|木造/,
    still: (name) => /井伊|本多|秀信|上台所|旗本|本陣|後詰/.test(name),
  },
  compactIntro: true,
  introText: () => '米野で敗れた織田秀信が岐阜城に籠もった。池田勢の先手として城下から金華山を登り、本丸へ迫れ。',
  hideGuideSteps: true,
  stageGoalsOnly: true,   // 目標は五つの段だけ（始めから①〜⑤を並べる・物差し九-1・十-1）
  goalsVisibleRows: 5,    // 共通の既定は三行。初めから本丸までの五つを並べる。
  noCouriers: true,
  // 浅野・池田長吉の手が前の曲輪へ駆け上る時、共通の使番が「後方にて陣を移す」と言った（寄せる向きと逆の言葉）。寄せ手の動きは段の台詞で言う
  noAllyReports: true,
  // 共通の「櫓の中へ入り、守りを追い出せ」の脇の任務と案内が、①〜⑤の外に出た（物差し三-3・五-1）。櫓は段の曲輪の一部として攻める
  noYaguraTask: true,
  noTaisho: true,
  noReserve: true,
  noTaishoRaid: true,
  // 12/16 クラウドか（全アカウント最優先・重さ・_f19 描かず iPhone 見なし 6.9秒 75〜77ms・226.3秒 76ms）：札の間に先に作る福島正則と④の一柳直盛は段（steps）の外で出るので
  //   支度の温め（army_reserve.js warmNamedLater）に入らず、名将の具足の形（named_kacchu）を出るコマで初めて組んでいた。同じ姿で支度に温めて取り置く。?k1216gfnl=0 で前
  ...(typeof location !== 'undefined' && /[?&]k1216gfnl=0\b/.test(location.search) ? {} : { namedLater: [
    { type: 'busho', team: 0, faction: 'oda', o: { ...FUKU, name: '福島正則', invuln: true, horse: false } },
    { type: 'busho', team: 0, faction: 'oda', o: { flag: 'kuginuki', lace: 0x3a3428, name: '一柳直盛', invuln: true, horse: false, mon: 'kuginuki' } }] }),
  foeMarks: true,
  nameTagsAtHead: true,   // 櫓門の陰へ入った将の名だけが宙に残らない。頭の位置で毎コマ見通しを確かめる。
  sightBlocked(rt, a, p, ay = a.y, by = p.y) {
    // 櫓門の渡櫓・軒は通行用の壁だけでは拾えない。カメラと同じ体積で名札の透視も防ぐ。
    SIGHT_FROM.x = a.x; SIGHT_FROM.y = ay; SIGHT_FROM.z = a.z;
    SIGHT_TO.x = p.x; SIGHT_TO.y = by; SIGHT_TO.z = p.z;
    const hit = rt.world.cameraBlockFraction?.(SIGHT_FROM, SIGHT_TO);
    return hit != null && hit < 1;
  },
  playerAtkMax: 3,
  playerTaken: 0.6,    // 城攻めは登る間ずっと怖い（0.5 では命が 90〜100 のまま・critic60 十-3）
  // 11/29 08:55 UTC クラウド岐阜城（歴史好き 0847 の391秒★・四度目）：百々綱家の逆襲の将に本丸の門前 (-40,0) で一太刀24ずつ倒れた。
  //   04:15 の本人だけの倍（dmgMultPlayer 0.2）は、重い一太刀の床（player_hurt の床・半分止まり）に消されて効いていなかった。
  //   逆襲の手が立っている間だけ、床の下げを四分の一まで効かせる（逆襲の数・強さ・味方との斬り合いは変えない）
  // 12/23 クラウド岐阜城：②の固い間（手勢の _k03S2）は床の下げも四割まで効かせる（本人だけ六割にしても床の半分止まりに消されないように）
  floorGmMin: (rt) => (live(rt.flags?.dodo) && !rt.flags.dodo.routed ? 0.25 : rt.flags?.pre?.[2]?._k03S2 && !K03S2B_OLD ? 0.3 : rt.flags?.pre?.[2]?._k03S2 ? 0.4 : undefined),
  playerRegen: 0.02,
  closeCombatAssist: true,
  noWinCrane: true,
  ownEnding: true,   // 秀信の降伏はこの戦で二十八秒見せる。共通の降伏を重ねて始めない。
  // 11/17 クラウド K358（初めての目の写真 874×402・200秒）：百曲りの切り通しで、カメラが本人の肩の高さのまま草の土手に塞がれ、前の砦も味方も見えなかった。
  //   少し高く引いて土手の上から坂の先を見せる（森部・杭瀬川と同じ手）
  // 11/17 検品（iMac n-kwatch・247秒）：0.8 では二の丸の櫓門で塀の上から見下ろし、黒い塀が画面の左半分を塞いだ。土手と塀の間を取って 0.45
  camLift: 0.45,
  camLookAt: (rt, u) => (u.pos.x < -125 && u.pos.x > -170 ? { x: -132, z: 0, up: 2 } : null),   // 城下の坂では居館の石垣を見る（up 12 だと始まりに空と雲だけになった）
  // 行き先のピン：段ごとに一つ（字は出さない）。場所は段ごとに決まっている（AW3）
  // 11/9 三巡（織田C）：アクション好きの bot が麓で止まった池田長吉の組のそばに付いて離れず、百曲りの登り口（-127,-4）で十八分止まった。戦の頭の道を保つ。
  botOrders: true,
  pinDistance: true,   // 行き先には数と m だけを添える（critic60 十三1）。
  //   百曲りの段（③）は深手でも共通の退き足で麓の味方へ戻らない（登る頭と退く癖が引き合い、中腹の下で十五分止まった）。
  botEvacuating: (rt) => (rt.flags.step === 3 && rt.player.u.pos.x < -100)
    // 本丸へ向かう途中も、接敵していなければ上台所の口へ進む。深手の退き足と道案内が引き合い、⑤で麓へ戻り続けるのを防ぐ。
    // 救済の刻限後は出口（-26）の二歩先まで進む。近い敵だけで退避へ戻すと、
    // 深手の本人が出口に留まり、本丸への到着条件（x >= -24）を永久に満たせない。
    || (rt.flags.step === 5 && rt.player.u.pos.x < -24
      && (noMelee(rt) || rt.flags._botIg?.advance || rt.t - rt.flags.stepT >= STEP_T[5] + 90)),
  // 11/29 09:50 UTC クラウド岐阜城（act bot --mobile 0942：続きの段の赤い印「二の丸の門兵・崩れかけ」へ百八十秒で最も近くて13m・印へ歩けた11/49）：
  //   印が組の真ん中＝石垣の段の上や斬り合いの奥を指し、本人が組の端の兵と斬り合っても印に届かなかった。稲葉山と同じく、歩ける所に立つ本人に一番近い兵の足元を指す
  dpFootMark: true,
  // 12/26 06:20 UTC クラウド岐阜城（描かずの足跡 tools/_k03_s5idle.mjs SEED 7・11：続きの段で印の組が皆逃げ〔timeoutFlee・noTarget〕、印は逃げる兵の真ん中を指し続け、
  //   act の脳は着いたと見て百八十秒動かなかった）：杭瀬川（K1220FB）と同じく、印の組に立つ兵が居なければ段の他の組の立つ兵で一番近い者を指す。?k03fb=0 で前
  dpFootFallback(rt, g) {
    if (/[?&]k03fb=0\b/.test(globalThis.location?.search || '')) return null;
    const p = rt.player?.u?.pos; if (!p) return null;
    // 12/26 08:45 UTC クラウド岐阜城（act bot 0757 の764秒「進めない」(-136,12)→(-137,1)：印が段の場所から遠い居館の下の兵まで戻った）：
    //   段の場所（C.at）の四十五m 内の、歩ける地面に立つ兵を先に指す（高さの差も足軽の足で数える＝footOf と同じ）。居なければ今まで通り。?k03fb2=0 で前
    const C = rt.flags?.dp?.cur, W = rt.world, near = !/[?&]k03fb2=0\b/.test(globalThis.location?.search || '') && C?.at;
    let best = null, bd = Infinity, bestN = null, bdN = Infinity;
    for (const h of (C?.groups || [])) for (const u of h.units) {
      if (!u.alive || u.gone || u.fleeing || u.noTarget) continue;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z) + (near ? Math.abs(u.pos.y - p.y) * 4 : 0); if (d < bd) { bd = d; best = u; }
      if (near && d < bdN && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) <= 45 && W?.walkable?.(u.pos.x, u.pos.z, u.pos.y) !== false) { bdN = d; bestN = u; }
    }
    if (bestN) best = bestN;
    return best ? { x: best.pos.x, z: best.pos.z } : null;
  },
  botNoSoba: tomeOn,
  missionPin(rt) {
    const F = rt.flags;
    if (!F.step || F.ending) return null;
    if (F.k652m === 'on') return null;   // 11/28 19:00 UTC クラウド岐阜城（K582 act bot 1839・1845 の★★「着いて6秒なにも起きない」334・552秒）：続きの段の間も本丸の門の▼が残り、着いても何も起きなかった。続きの段は段の敵の赤い印だけ（高遠と同じ）
    //   12/12 23時 クラウド岐阜城（act bot --mobile 2307 の631秒★★「行き先の印に着いても6秒なにも起きない」段「―」・22:38 の626秒も同じ）：続きの段が済んだ後の
    //   終の逆寄せ（k780_jikan「取って返す新手」）は締めの ending を戻すので、ここが段⑤の本丸の門の▼を出し直し、着いても何も起きなかった。
    //   逆寄せの間は、一番近い新手の塊を行き先にする（八m 内なら隠す・尽きれば無し。有岡の ari780 と同じ考え・字は足さない）。?k03w780=0 で前
    if (K03W780 && F._gf780) return k03WavePin(rt);
    const p = K03TM && tomePin(rt) || STEP_AT[F.step];   // 行き先は段ごとに固定（物差し三-2）
    if (!p) return null;   // 12/11：段の印が表の外の一コマ（描かずの bot で一度 TypeError・681行）
    PIN.x = p.x; PIN.z = p.z;
    return PIN;
  },
  talk: {
    before: [['池田輝政', '米野で破った岐阜中納言殿の兵は、みな城へ逃げ込んだ。中納言殿は信長公の御孫よ'],
      [null, '稲葉山……昔、信長公と太閤殿下が落とされた山ですな'],
      ['池田長吉', '浅野殿は南西の瑞龍寺山の砦を落とした。福島殿は南の大手、七曲りから登る'],
      ['池田輝政', '我らは西の城下から居館を破り、百曲りを登る。福島に一番乗りを取られるな。かかれ！']],
  },
  world: {
    playerAtkMax: 3,   // 11/14 クラウドせ：共通（player_pressure.js）は world の定めから読む。戦の定めの三人は届かず四人のままだった
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    seed: 1600823,
    landmarkViewFar: Math.round(280 * GB.k), // 城下から天守、山上から外山まで。草木と兵の描画距離は増やさない。
    lowUnitNear: 26, highUnitNear: 26, highUnitGrid: 0.025, // 総門前の兵の頭と手足を粗い塊へ潰さない。
    time: 'morning',   // 二十三日の朝に攻めかかった（居館を破ると日が高くなる）
    marchMist: 45,   // 11/20 K474 クラウド34：慶長五年八月二十三日の朝の城下攻め。始めの四十五秒は薄い朝靄で、奥の城と敵陣が霞の影から現れる（world_update.js）
    groundHalf: GB_HALF,   // K834：前 290
    moveLim: GB_LIM,   // K834：前 250
    paths: [ROUTE.slice(0, 7), ROUTE.slice(6)],
    height,
    moveWay: gifuWay,
    // 長良川（北の麓の天然の堀）。戦の道からは遠いので、渡れない深みの判定（riverCross：山の兵の歩みも変える）は付けない
    streams: [{ pts: NAGARA, w: 24, depth: 3, soundHeight: true }],
    tint(x, z, h, c) {
      // 柵の砦は道も含めて踏み固めた褐色の土。砂利の平場と分ける。
      if (x > -100 && x < -84 && z > -12 && z < 6) { c.setRGB(0.25 + c.r * 0.18, 0.17 + c.g * 0.14, 0.10 + c.b * 0.1); return; }
      if (distToPolyline(x, z, ROUTE) < 3.2) { c.setRGB(c.r * 0.5 + 0.2, c.g * 0.5 + 0.17, c.b * 0.5 + 0.12); return; }
      if (h < 3 && x < -150) { c.setRGB(c.r * 0.6 + 0.26, c.g * 0.6 + 0.22, c.b * 0.5 + 0.06); return; }
      // 金華山は赤と灰のチャートの岩山（岐阜大学「岐阜の地学」）。高い斜面は岩肌の赤灰を混ぜる
      if (h > 14 || (h > 6 && x > -122)) { const rock = 0.5 + 0.5 * Math.sin(x * 0.21 + Math.cos(z * 0.17) * 3); c.setRGB(c.r * 0.6 + 0.13 * rock + 0.06, c.g * 0.66 + 0.06 * rock + 0.04, c.b * 0.56 + 0.06 * rock + 0.03); }
    },
    clear: (x, z) => distToPolyline(x, z, ROUTE) < 7 || dist({ x, z }, HONJIN) < 16 || PLAN.kuruwa.some((k) => x > k.poly[0][0] - 2 && x < k.poly[1][0] + 2 && z > k.poly[0][1] - 2 && z < k.poly[2][1] + 2),
    trees: Math.round(460 * GB.k),   // K834：広げた野にも同じ濃さ
    // 金華山は赤と灰のチャートの岩山（岐阜大学「岐阜の地学」）。百曲りの尾根の両脇の斜面に露岩の帯（描くだけ。歩ける地面は変えない）
    rocks: 420,
    stoneTint: [0.78, 0.66, 0.6],   // 石垣も金華山の赤と灰のチャートの色（白い丸い塊に見えた。11/8 critic60 八1）
    bandOutcrop: true,   // 11/19 クラウド持ち主：帯の岩は丸い枕でなく、山肌に沿って割れたチャートの露頭（world_vegetation.js）
    rockBands: [{ x: -110, z: -24, w: 14, d: 7 }, { x: -110, z: 16, w: 14, d: 7 }, { x: -80, z: -22, w: 10, d: 7 }, { x: -78, z: 18, w: 10, d: 7 }, { x: -40, z: -20, w: 16, d: 6 }, { x: -40, z: 18, w: 16, d: 6 }],
    tufts: 2200,
    // 戦国の金華山は城の斜面の木の大半が伐られていた（岐阜市の整備基本計画の推定）。城の斜面はまばらな松、離れた山と谷に林
    treeDensity: (x, z) => {
      const d = distToPolyline(x, z, ROUTE);
      if (d < 9 || distToPolyline(x, z, NAGARA) < 30) return 0;
      // 11/18 夜50-44：曲輪の斬り合いの場（中腹の砦・二の丸の櫓門・本丸の門）の周り24歩は木を置かない。二の丸の櫓門で本人が道から外れて斬り合うと、脇の松がカメラと本人の間に入り画面の上半分を塞いだ（連絡帳1820・150秒の写真）
      if (Math.hypot(x - NANA.x, z - NANA.z) < 24 || Math.hypot(x - NI.x, z - NI.z) < 24 || Math.hypot(x - DAI.x, z - DAI.z) < 24) return 0;
      if (x < -150) return 0.1;
      if (Math.hypot(x + 40, z) < 95) return 0.2;
      return 1.15;
    },
    // 寄り合って生える二本目の木（world_vegetation）は濃さを見ずに3〜6歩の脇へ置かれ、道の脇・二の丸の櫓門の前の空けた所にも生えた。最後に濃さ0の所の木を抜く（11/18 夜50-44）
    treeFooting: (w, x, z) => w.def.treeDensity(x, z) > 0,
    groves: [{ x: -110, z: 44, r: 16, n: 18, kind: 'sugi' }, { x: 60, z: 40, r: 18, n: 24, kind: 'sugi' }],
    fleeOut: (x, z, team) => (team === 1 ? x > 30 || z > GB.wz(200) : x < GB.wx(-250)),
  },
  sides: { a: { name: '東軍（池田輝政・福島正則・浅野幸長ら）', mon: 'ageha' }, b: { name: '織田秀信の籠城勢', mon: 'oda' } },
  keepOda: ['b'],   // 籠城の織田秀信方は本物の織田家。木瓜を桐・永楽銭に替えない（11/6 共通の係）
  date: () => '慶長五年（1600）八月二十三日　朝',   // 新暦九月三十日の初秋。当日の天気は史料に無いので書かない

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; rt.after(3, () => { if (!rt.flags.ending) this.fukushima(rt, true); });   // 福島勢を札の間に先に作る（K374 固まり）
    const W = rt.world, F = rt.flags, S = rt.scene;
    F.step = 0; F.holdPlayer = true; F.foes = []; F.yokoya = []; F.ek = 0; F.ak = 0; F.ending = false;
    // 近い敵を自動で払う共通の判断より、七曲りの行軍と門下の待機を優先する。
    W.def.combatSpace = (_army, u) => {
      const g = u.group;
      // 11/18 夜50-44：寄せ手の鉄砲・弓が居館の口の中で構えて立つと、後の列が巨石の通路で詰まって二十秒止まった（act bot 63秒・描かずの探り：池田長吉と手勢の鉄砲が西の口 (-141,2) に十秒以上）。
      //   口の中に立つ射手は庭の側の脇へ一歩退いてから撃つ（字は出さない）
      if (u.team === 0 && (u.type === 'gun' || u.type === 'bow') && !u.sidearm && !u.isPlayer && (u.target || u.atk || !u.moveTo)) {   // 口を通り抜ける途中の射手は止めない（撃とうと立った者だけ）
        const x = u.pos.x, z = u.pos.z;
        const inW = x > -142.3 && x < -139 && Math.abs(z - 1.2) < 2.6, inE = x > -125 && x < -120.5 && Math.abs(z + 2.9) < 2.4;
        if (inW || inE) {
          const p = u._gfAside || (u._gfAside = { x: 0, z: 0 });
          p.x = inW ? -136 : -127; p.z = inW ? (z > 1.2 ? 6 : -3.8) : (z > -2.9 ? 2 : -7.8);
          return p;
        }
      }
      // 南の待機場所で隊の向きが変わっても、列を本丸の石垣へ伸ばさない。
      if (g?._gfSouth && F.step < 5 && !F.ending && !g._gfGo && Math.hypot(g.anchor.x + 19, g.anchor.z - 13) < 3) {
        const p = u._gfWaitSlot || (u._gfWaitSlot = { x: 0, z: 0 });
        p.x = -21 + (u.slot % 3) * 1.5; p.z = 14 + Math.floor(u.slot / 3) * 1.5;
        return p;
      }
      // 近習が全員秀信の一点へ寄らず、本丸の持ち場を保つ。
      if (g === F.hide && !F.ending && !u.target && !u.atk && !u.swing)
        return g.slotPos(u.slot, g.initial, u._gfWaitSlot || (u._gfWaitSlot = { x: 0, z: 0 }));
      return g?._gfSouth && F.step < 5 && !F.ending
        ? g.slotPos(u.slot, g.initial, u._gfWaitSlot || (u._gfWaitSlot = { x: 0, z: 0 })) : null;
    };
    yield 1; installKaijo(rt, F.k03s = {});
    // K471（司令塔の決め 11/20）：城下の西の田から山麓の居館（槻谷）までは馬で寄せ、百曲りの坂の上り口（居館の東）で下りる（update）。
    //   百曲り・七曲りの山道と門は馬で登れない。前は始めから徒歩だった
    const castle0 = S.children.length;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.C = yield* buildCastlePlanSteps(rt, PLAN, { baseHeight: base, edgeW: 3, team: 1, perch: false, interiorGuards: false, skipWalls: ['ni', 'dai', 'hon'] });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield* buildGifu(rt, F);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; flags(rt);
    // 金華山の頂の天守（望楼型）。池田輝政が城主の頃に三重に改め、廃城の後は加納城の御三階櫓へ移った（battle_refs）。西の城下から見える目印
    yield 1; try { S.add(tenshu(W, 7, 1, { floors: 3, b: 8, base: 3, borou: true, old: true, rot: -Math.PI / 2, team: 1, name: '岐阜城の天守', where: '本丸の天守' })); } catch (e) { console.warn(e); }
    // 中腹の砦の物見櫓・上台所の隅櫓（城下から、山の麓から上へ城の構えが重なって見える）。二の丸の櫓は口の櫓門だけ
    //   （二の丸の中の太鼓櫓は、道の脇でも南の隅でも主人公が櫓の中の階段へ入り込み、⑤の間ずっと出られなかった。critic60 十-6・十一-2）
    // 上台所の隅櫓は通り道にしない。中へ入れると階段と壁に挟まり、本丸の門へ出られなくなる。
    const lookouts = [];
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; try {
      const lookout = yagura(W, -97, 3, { mon: 'nobukatsu', team: 1 });
      S.add(lookout); lookouts.push(lookout);
      S.add(sumiyagura(W, -30, 4, { w: 5.4, d: 4.6, base: 1, rot: -Math.PI / 2, inside: false }));
    } catch (e) { console.warn(e); }
    gifuGateCamera(W, lookouts);
    // 山の上の曲輪と天守は、城下の田からでも霧に沈めない（金華山の頂に城が見える）
    farSight(S.children.slice(castle0), { far: 280, W, ground: { x: -40, z: 0, r: K1756K7 ? 170 : 110 } });

    // ---- 東軍：池田輝政の本陣（旗本の侍に囲まれて床几に座る）・池田長吉の手・自分の手勢 ----
    yield 1; F.honjin = yield* allyGroupK(rt, { faction: 'oda', name: '池田輝政の本陣', anchor: { x: HONJIN.x, z: HONJIN.z }, facing: Math.PI / 2, width: 8, aggro: 4, seekRange: 10, order: 'hold', fixed: true, noRout: true, fullStrength: true, morale: 100 },
      ikD([busho('池田輝政', { horse: false }), uS(18), uG(4)]));
    yield 1; F.teru = F.honjin.units.find((u) => u.name === '池田輝政');
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (F.teru) F.teru._crouch = true;   // 床几に腰を下ろす
    F.honjin.dmgMult = 0.6; F.honjin.defMult = 1.5;
    // 12/19 16:20 UTC クラウド岐阜城（せっかち bot --mobile --q=fawhy=1 の隊列の崩れ 1029 の頭「池田輝政の本陣 hold・遅れ 12m」124秒）：
    //   本人が本陣の脇を通ると、共通の「本人の二十五 m 内の味方は本人の七 m 内の敵へ加勢する」（army_think.js 852）で旗本の侍が本人に付いて
    //   総門 (-180,8) まで四十 m 出て行き、床几の輝政も (-161,38) まで歩いた（描かずの足跡 tools/_gifu_formprobe.mjs）。
    //   もう一つの根：共通の本陣の構え（honjin_guard.js inPool）は、名に「本陣」の付く隊の兵を近くの大将格（池田長吉）の守りにも束ね、
    //   長吉が総門へ寄せると輝政の旗本の侍が長吉に付いて行った（足跡の L:池田長吉）。
    //   本陣は旗本に囲まれて動かない：加勢・寄せの呼び（noEngage）と、ほかの将の守りへの束ね（noAI＝自分の大将の輝政だけが束ねる）を止める
    //   （五歩内の敵とは打ち合う・数と強さは同じ）。?k03hj=0 で前
    //   三つ目：本陣の兵の多くが遠くの軽い作りに替わると、床几の輝政は残る数人の真ん中の後ろ（officer.js）へ歩き、(-168,3) まで出た。床几の場に据える
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k03hj=0\b/.test(location.search))) {
      F.honjin.noEngage = true; F.honjin.noAI = true;
      if (F.teru) F.teru.officerHold = { to: { x: F.teru.pos.x, z: F.teru.pos.z } };
    }
    yield 1; F.naga = yield* allyGroupK(rt, { faction: 'oda', name: '池田長吉の手', anchor: { x: START.x + 12, z: START.z - 2 }, facing: Math.PI / 2, width: 9, aggro: 12, seekRange: 18, speed: 3.6, order: 'hold', fixed: true, noRout: true, fullStrength: true, formation: 'yari' },
      ikD([busho('池田長吉'), uS(5), uA(12), uG(5)]));   // 11/19 K281（司令塔の決め：本人の三十歩内の味方は四十前後）：足軽 18→12
    yield 1; F.mine = yield* allyGroupK(rt, { faction: 'oda', name: '手勢', anchor: { x: START.x + 6, z: START.z + 1 }, facing: Math.PI / 2, width: 6, aggro: 12, seekRange: 16, speed: 3.6, order: 'hold', fixed: true, noRout: true, fullStrength: true, formation: 'yari' },
      ikD([uS(4), uA(12), uG(3)]));
    yield 1; for (const g of [F.naga, F.mine]) { g.defMult = 1.3; g.dmgMult = 0.85; }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const n = RANKS[rt.G.rank].squad;
    yield 1; if (n) rt.makeSquad({ x: START.x + 2, z: START.z + 7 }, Math.PI / 2, [{ kind: 'spear', n: Math.min(n, 12) }]);
    W.setTime('morning');
    // 寄せ手の竹束：居館の石垣の手前（城下の坂）。石垣と土塀の狭間の鉄砲を受ける（陰の味方は前からの矢玉を防ぐ）
    patchGunCover(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    for (const [x, z] of [[-152, -5], [-153, 8], [-147, -6], [-148, 9]]) addTaba(rt, x, z, 0, { fixed: true, rot: -Math.PI / 2 });
    // 山道の落石：百曲りの坂へ中腹の砦の守りが（③の間）、一の門の巨石の通路へ二の丸の守りが（④の間）石を落とす。落ちる筋は道の脇の斜面
    yield 1; F.rocks = makeRockTraps(rt, { posts: [
      //   道の脇の筋を二歩寄せ、列の端へ届かせる。道の真上へは置かず、石の数を増やして登る間の脅威を保つ（G30）。
      // 伏兵が坂を守る間は落とさない。本人との接敵前に転がすと、白兵戦が終わる頃に石が届いて傷が重なる。
      { id: 'hyaku', team: 1, stock: 6, interval: [11, 16], lane: [[-96, -13], [-104, -12.5], [-112, -10.5], [-118, -9]], active: () => F.step === 3 && !F.next && !F.ending && holdN(F.amb) === 0 && noMelee(rt) },
      { id: 'ichi', team: 1, stock: 3, interval: [14, 20], lane: [[-72, -7], [-77, -9], [-84, -11.5]], active: () => F.step === 4 && !F.next && !F.ending && noMelee(rt) }] });

    // ---- 城方：城下の総門口の津田藤三郎と鉄砲衆 ----
    yield 1; F.g1 = yield* kCall(this, 'foe', rt, '津田藤三郎の鉄砲衆', SHITA, [busho('津田藤三郎'), uS(3), uA(7), uG(10)], { hold: true });
    // 各口の守りは前夜のうちに持ち場に就いている（籠城の割り当て）。始めから曲輪の内に置く
    //   （段ごとに出すと、見える所に湧かせない共通の決まりで奥へずらされ、戻る途中で二の丸の北の竪堀に詰まって中腹の砦にいなかった）
    yield 1; F.pre = {
      2: (yield* kCall(this, 'foe', rt, '百々綱家の手勢', OTE, [uS(7), uA(10), uG(6)], { hold: true, width: 7, dx: 2 })),
      // 11/17 クラウド K358：まとめの枝（近くの敵を遠景扱いから外す直しの後）で、百曲りの侍の一太刀 48 に act bot が 193 秒で倒れた。打ち込みを少し弱める（0.5→0.4）
      3: (yield* kCall(this, 'foe', rt, '百々綱家の隊', NANA, [busho('百々綱家', { mustLive: true }), uS(6), uA(9), uG(5), uB(3)], { hold: true, width: 6, morale: 98, dz: -4, dmg: 0.4 })),
      // 七曲口を守った木造の父子は、福島勢に押されて二の丸へ退いた（守将の割り当ては battle_refs。二の丸で迎える形は推定）
      // 11/17 クラウド K358：櫓門の上から撃ち下ろされ act bot の命が 4 まで減り、照らし直しで 283 秒に倒れた。打ち込みを少し弱める（0.5→0.4）
      4: (yield* kCall(this, 'foe', rt, '木造長政の隊', NI, [busho('木造長政', { mustLive: true }), uS(7), uA(12), uG(7)], { hold: true, width: 7, morale: 98, dx: -2, dmg: 0.4 })),
      5: (yield* kCall(this, 'foe', rt, '織田秀信の旗本', DAI, [uS(10), uA(6), uG(6)], { hold: true, width: 6, morale: 100, dmg: 0.55, dx: -4 })),
    };
    // 12/26 15:55 UTC クラウド岐阜城（act bot 1450 の感想「ちょっと簡単すぎるかも。もっと強い奴と斬り合いたい」・K1497）：
    //   本丸の門を守る秀信の旗本の侍は家中の選りすぐり。侍の命を一・五倍にし、一太刀二太刀では倒れない相手と斬り合う段にする（数・打ち込みは同じ）。?k03h5=0 で前
    if (K03H5 && F.pre[5]) for (const u of F.pre[5].units) if (u.type === 'samurai' && !u._k03h5) { u._k03h5 = true; u.maxHp *= 1.5; u.hp *= 1.5; }
    // 登る途中の曲がり角の伏兵（戦いながら登る。AT10）
    yield 1; F.amb = yield* kCall(this, 'foe', rt, '山道の伏兵', { x: -112, z: -14 }, [uS(1), uA(7)], { hold: true, seek: 14 });
    // 11/10 クラウド：命の満ちた本人が伏兵の侍と足軽の二太刀（36・30）で三秒のうちに倒れた（act 107秒）。伏兵は驚かす役で、一度に命を奪わない
    // 11/11 クラウドす：0.6 でも act が③で伏兵の足軽に囲まれ二太刀30ずつ・149秒で倒れた。驚かす役なので更に弱める
    if (F.amb) F.amb.dmgMult = 0.4;
    // 秀信は本丸の天守の前で、近習に囲まれて座る（総大将は前に出ない）
    F.hide = yield* kCall(this, 'foe', rt, '織田秀信の近習', SEAT, [busho('織田秀信', { horse: false, mustLive: true }), uS(8)], { hold: true, width: 4, morale: 100, seek: 6 });
    yield 1; F.hideU = F.hide.units.find((u) => u.name === '織田秀信');
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.hide.formation = 'ring';
    if (F.hideU) {
      F.hideU._crouch = true;
      // 共通の手傷離脱で消えると、門前へ歩み出る降伏が見られない。
      // 深手なら戦いから外し、開城までは本丸に留める。
      F.hideU.onWound = () => {
        const u = F.hideU;
        u.noTarget = true; u.target = null; u.atk = null; u.swing = null;
      };
    }
    // 11/18 18:15 UTC クラウド kaito2 持ち主：⑤の秀信の旗本22人のうち十〜十六人が、③の80秒ごろ depth_reserve の「遠い兵を外す」（pruneFar）で消され、
    //   ⑤の門に侍1・騎馬4しか残らず、本人は旗本と斬り合わずに勝っていた（act bot「簡単すぎる」・受けた傷の侍0）。奥の曲輪の守りは持ち場を守る本物として外さない
    yield 1; for (const g of [F.pre[4], F.pre[5], F.hide]) for (const u of g?.units || []) u.keepReal = true;
    // 12/12 05:15 UTC クラウド岐阜城（act・せっかち bot --mobile 0447 の②居館で本人の討ち取り0・③も討1）：描かずの罠（despawn の呼び元）で、
    //   開戦一秒に共通の眠らせ（real_focus.js sleepFarFor ← fujin_place.js freeRoom）が②百々綱家の手勢 23人を三人まで、③百々綱家の隊 24人を六人まで眠らせ、
    //   本人が来ても起きず②③の守りが居なかった（木津川口・稲葉山と同じ型）。段の的の守りの組には眠らせない印（noSleepFar）を付ける。?k03nsf=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k03nsf=0\b/.test(location.search))) {
      for (const g of [F.g1, F.pre[2], F.pre[3], F.pre[4], F.pre[5], F.amb, F.hide]) if (g) g.noSleepFar = true;
    }
    // 12/12 21:30 UTC クラウド岐阜城（重さ・_f19 描かず iPhone 見なし：0〜90秒、城の奥の木造長政の隊 27・秀信の旗本 22・近習 9・百々綱家の隊 24 が
    //   本人の百〜二百五十m 先で持ち場に立つだけなのに毎コマ考え・歩み・手足を回し、35秒 62ms・83秒 55ms の兵の頭の重さの元の一つ）：
    //   段の的の守りにも共通の休ませ（fujinIdleFar → idle_far.js・携帯だけ）を許す印 _idleOk。数は減らさない（遠景の束で同じ所に描く）。
    //   本人が組の持ち場の六十m 内に来る・五十m 内に相手が寄る・組が動けば〇・五秒で起こす。将・旗・名のある者は休ませない。?k03idle=0 で前
    yield 1; if (!(typeof location !== 'undefined' && /[?&]k03idle=0\b/.test(location.search))) {
      for (const g of [F.pre[2], F.pre[3], F.pre[4], F.pre[5], F.hide]) if (g) g._idleOk = true;
    }
    // 12/19 05:20 UTC クラウド岐阜城：描かずの足跡で③の77秒に共通の前線張り（all_out.js frontSpread・sendFront）が秀信の旗本 22人と近習（秀信本人を含む）を
    //   本丸から下ろし、④の間に二の丸の口 (-89) と中腹の砦の西 (-116) まで出て斬り合っていた（史実は秀信が本丸に籠もり旗本が本丸の門を守る・AT3）。
    //   本丸の旗本と近習は史実で留まる印（histStay・全軍の寄せが触らない）、二の丸の木造長政の隊は④までは同じ印。?k03hs=0 で前
    yield 1; F.k03hs = !(typeof location !== 'undefined' && /[?&]k03hs=0\b/.test(location.search));
    if (F.k03hs) for (const g of [F.pre[4], F.pre[5], F.hide]) if (g) g.histStay = true;
    manYokoya(rt, F, 0); manYokoya(rt, F, 1);
    // 段の決まり（siege_stages.js・docs/siege_honjin_spec_1107.md 5・11・13章）：今の段の守りだけが打って出て、奥の曲輪の守りは持ち場で構えて待つ。
    //   段が八十秒長引けば使番が知らせ、大将が味方の隊を出す
    F.stages = siegeStages(rt, [
      { groups: [F.g1], at: SHITA, done: () => F.step > 1 },
      { groups: [F.pre[2]], at: OTE, done: () => F.step > 2, report: '居館の冠木門、まだ破れず！', orderLine: '殿の仰せ。鉄砲を前へ。門の上を撃ちすくめよ', order: () => { if (F.naga && F.naga.count) { F.naga.order = 'attack'; F.naga.anchor = { x: OTE.x, z: OTE.z }; F.naga._gfTo = { x: OTE.x, z: OTE.z, seek: F.naga.seekRange }; } } },
      { groups: [F.pre[3], F.amb], at: NANA, done: () => F.step > 3, report: '百曲りの先手、押し返されております！', orderLine: '殿の仰せ。二の手を出せ。浅野勢にも知らせよ', order: () => { if (F.asano && F.asano.count) { F.asano.order = 'attack'; F.asano.anchor = { x: NANA.x, z: NANA.z }; F.asano._gfTo = { x: NANA.x, z: NANA.z, seek: F.asano.seekRange }; } } },
      { groups: [F.pre[4]], at: NI, done: () => F.step > 4, report: '二の丸の櫓門、横矢が厳しく寄れませぬ！', orderLine: '殿の仰せ。控えを右へ回せ。福島に後れを取るな', order: () => { if (live(F.naga)) { F.naga.order = 'attack'; F.naga.anchor = { x: NI.x - 8, z: NI.z }; F.naga._gfTo = { x: NI.x - 8, z: NI.z, seek: F.naga.seekRange }; F.naga.dmgMult = 1.2; } } },
      { groups: [F.pre[5], F.hide], at: DAI, done: () => false },
    ], { lord: '池田輝政の使番', reportAfter: 80 });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const T = this.talk.before;
    yield 1; T.forEach(([who, s], i) => rt.after(0.6 + i * 3.6, () => rt.say(who || nm(rt), s, 3.4)));
    rt.after(0.6 + T.length * 3.6, () => { F.holdPlayer = false; this.toStep(rt, 1); });
  },

  // 城方の隊を出す（見える所に湧かせない。曲輪の内に置くか、退いた所から寄せる）
  foe: kStep(function* (rt, name, at, list, o = {}) {
    const F = rt.flags;
    const g = yield* enemyGroupK(rt, { faction: 'oda', name, fixed: true, anchor: { x: at.x + (o.dx || 0), z: at.z + (o.dz || 0) }, facing: -Math.PI / 2, width: o.width || 6, noRout: true, formation: 'line',
      morale: o.morale || 95, dmgMult: o.dmg || 0.5, order: o.hold ? 'hold' : 'attack', seekRange: o.seek || (o.hold ? 16 : 40), aggro: o.hold ? 12 : 16, speed: 3.6, fire: true }, wD(list));
    // 持ち場の守りは曲輪を離れない（共通の敵の頭が前の段の斬り合いへ駆り出し、二の丸と本丸の守りが中腹で討たれて段が一度に済んでいた）
    if (o.hold) { g.stay = true; g.noAI = true; }
    g._k03N = list.reduce((a, s) => a + (s.n || 1), 0);   // 12/26：書いた人数（上限で削った残りを立て直す時の頭打ち・k03Refill）
    yield 1; F.foes.push(g);
    return g;
  }),

  // 12/05 クラウド岐阜城（⑥ gate4 の写真 247秒＝④の二の丸の坂で本人が独り・描かずの足跡）：④で本人の二十歩内に城方 28〜68人
  //   （布陣の塊「木造長政の二の丸の南の備」39人と、②で起きた「百々綱家の居館の備」の残り23人）・味方の三十歩内は 5〜10人に細り、
  //   本人が南の斜面 (-125,-60) まで押し下げられた（AT4＝どの段も寄せ手が二〜三倍、に反する）。
  //   落ちた曲輪・攻められる曲輪の脇（x<xMax）から起きて来た布陣の城方の塊は、次の段の始めに刃を収めて立つ（寄せない）。?k03fjb=0 で前
  fujinBack(rt, xMax, onlyNew = false) {
    if (typeof location !== 'undefined' && /[?&]k03fjb=0\b/.test(location.search)) return;
    for (const g of rt.army.groups) {
      const r = g._fjR;
      if (g.team !== 1 || !r || !live(g) || !(r.x < xMax)) continue;
      if (onlyNew && g._fjGo) continue;
      g._fjGo = true; g.stay = false; g.fixed = false; g.keepMoveOrder = true; g.focus = null; g.path = null; g.onArrive = null;
      // 元の持ち場へ退かせると、塀の向こうの持ち場へ歩けず「行き先があるのに二十秒動かない」★になった（act bot 0413-2 の197秒）。今いる所で刃を収めて立たせる
      const c = g.center() || r; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.stay = true; g.aggro = 0; g.seekRange = 0; g.fire = false; g.peaceful = true;
      // 12/31 kyou6（描かずの通し 6 本で、下知を書き替えた手の名を取った）：刃を収めさせた備に、共通の全力の寄せ（all_out.js の sendFront）・斬り合いへの呼び（ally_charge.js）・
      //   持ち場からの離れの引き戻し（fujin_leash.js の _lsh）が打ち掛かる下知を出し直し、段が済んだ曲輪の兵が後ろから本人を囲んでいた → この印の備は三つとも使わない（下の allOutSkip）。?k6osame=0 で前
      if (K6OSAME) { g._k03Osame = true; g.noCharge = true; g.noFrontline = true; g._lsh = null; }
      for (const u of g.units) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null; u.cover = null; }
      // 12/12 10:05 UTC クラウド岐阜城（act bot --mobile 1002 の316秒〔失〕：⑤で刃を収めたはずの「木造長政の二の丸の南の備 一」の足軽に
      //   本人が背から一太刀四十ずつ二太刀で倒れた）：刃を収めた布陣の備が返し打ちする時、本人に当たる刃だけ三割に（味方との斬り合い・数は変えない）。?k03fjp=0 で前
      if (!(typeof location !== 'undefined' && /[?&]k03fjp=0\b/.test(location.search))) g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? 1, 0.3);
    }
  },

  // 段の隊が崩れた：名のある将ごと本丸の裏門の外へ退く（討ち死にさせない）
  fall(rt, g) {
    if (!live(g)) return;
    g._fallen = true;   // 「崩れた」は段の知らせで言ったので、onRout で二度言わない
    // 共通の段替えで退却を「次の曲輪で待つ」に戻されないよう、退いた隊を段の守りから外す。
    for (const st of rt.flags.stages?.stages || []) {
      const i = st.groups.indexOf(g);
      if (i >= 0) st.groups.splice(i, 1);
    }
    g.order = 'retreat'; g.dest = { x: EXIT_E.x, z: EXIT_E.z }; g.speed = 4.2; g.aggro = 0; g.noRout = false;
    g.stay = false;   // 持ち場の守り（横矢の座）も退く
    // 本人を狙う鉄砲の判断は退却より先に働く。射撃と振りかけの攻撃も解いて退かせる。
    g.fire = false; g.peaceful = true;
    for (const u of g.units) {
      // 降って生き延びる守将は、退却後に攻撃の相手として残さない。
      if (u.mustLive) u.noTarget = true;
      u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null;
      // 負傷者を守る割り込みは退却より先に働くため、退いた後の斬り返しも解く。
      u.cover = null;
      u.aiT = 0;
    }
  },

  // 段を進める（右上の目標と行き先のピン）
  toStep(rt, n) {
    const F = rt.flags;
    if (F.step >= n || F.ending) return;
    if (F.step) rt.objDone('s' + F.step);
    F.step = n; F.stepT = rt.t; F.gateIdleT = 0;
    if (F.k03hs && n >= 4 && F.pre[4]) F.pre[4].histStay = false;   // 12/19：二の丸の隊は④から全軍の寄せに戻す
    // 曲輪を一つ破るごとに、次の口の下で息を整え傷を縛る（山道の段が続き、深手のまま味方の陰で動けなくなった。11/8 bot）
    if (n >= 2) rt.player.treatWounds?.(0.45, 0.8);
    rt.obj('s' + n, STEP_TEXT[n], 'main');
    // 前の曲輪の知らせを、次の段や秀信の降伏へ持ち越さない。
    const afterStep = (delay, fn) => rt.after(delay, () => { if (!F.ending && F.step === n) fn(); });
    const go = (g, p, seek = 30) => { if (!live(g)) return; if (g._gfGo && g._gfForm) [g.formation, g.width] = g._gfForm; g.order = 'attack'; g.anchor = { x: p.x, z: p.z }; g.seekRange = seek; g._gfTo = { x: p.x, z: p.z, seek }; g._gfGo = false; g.onArrive = null; };   // 前の段の onArrive が後から着いて行き先を戻さないように
    // 12/26 04:55 UTC クラウド岐阜城（描かずの足跡 tools/_k03_g5die.mjs・_gifu_s5trace.mjs：⑤の「秀信の旗本」22人・④の木造長政の隊・近習が、読み込みの時に
    //   兵の上限（units.js の floor2）で一人ずつに削られ、持ち場の組（noAI）は削りの覚え（_ntBank）から起こされず（k1433_seki.js の nearTopTick が noAI を外す）、
    //   ⑤は旗本一人を討って明けていた＝本丸の門の斬り合いが無い）：一つ前の段の始め（本人から七十m 余り・曲輪の塀の内）で、覚えの全部を同じ持ち場に本物で立てる。?k03rf=0 で前
    if (K03RF && (n === 3 || n === 4)) for (const g of n === 3 ? [F.pre[4]] : [F.pre[5], F.hide]) k03Refill(rt, g);
    if (n === 1) {
      sfx('horagai', 0.8);
      afterStep(1.2, () => sfx('taiko', 0.8));
      F.stepG = F.g1;
      go(F.naga, { x: SHITA.x - 4, z: SHITA.z - 4 }, 26);
      // 11/29 06:10 UTC クラウド岐阜城（K582・歴史好き bot 0553 の25秒★★「敵が近いのに棒立ち」・描かずの足跡）：道の始めの行軍の列（march_open.js の飾り・十八人）は
      //   陣の後ろ (-188,-3) に着いて、総門の津田の鉄砲から十三〜二十歩の所で五十秒以上立ったままだった（狙わない・考えない飾りのまま）。
      //   下知の太鼓で長吉の手の後ろから総門へ掛かる本物の寄せ手にする（数は同じ・③より後は今まで通り本人の後ろで外す）
      { const mg = F.marchG;
        if (mg && mg.units?.some((u) => u.alive && !u.gone)) {
          for (const u of mg.units) u.noTarget = false;
          mg.marchDeco = false; mg.noAI = false; mg.ai = true; mg.aggro = 12; mg.fixed = false; mg._marchDone = true;
          mg.roadColumn = false; mg.formation = 'line'; mg.width = 6;
          go(mg, { x: SHITA.x - 8, z: SHITA.z - 7 }, 22);
        } }
      rt.army.play('toki', { x: START.x + 8, z: START.z }, 1.4);
      afterStep(2, () => rt.say('池田長吉', '総門に津田藤三郎の鉄砲じゃ！　固まって押せ', 3.4));
      afterStep(6, () => rt.say('津田藤三郎', '総門は津田が預かった。一人も通すな、放て！', 3));
      // 11/17 K355 iMac n-kwatch（漫画から：城方は五十日は持つと見積もっていたのに、一日も待たずに追い詰められた）。寄せ手の側の一言で、今日一日で落とす戦と知らせる
      afterStep(14, () => rt.say('池田長吉', '城方は五十日は持つと踏んでおるそうな。今日一日で落とすぞ', 3.6));
    } else if (n === 2) {
      rt.banner('総門を破った', '山麓の居館に百々綱家の手勢');
      // 御殿と百曲口は百々綱家の受け持ち（battle_learn）。麓の御殿は家来が守り、綱家は百曲りの中腹で待つ
      F.stepG = F.pre[2];
      go(F.naga, { x: OTE.x - 4, z: OTE.z - 3 }, 30);
      afterStep(1, () => rt.say('百々の侍', '御殿を捨てるな。巨石の道で足を止めよ！', 3));
      afterStep(5, () => rt.say('池田長吉', '石垣の狭間から撃ってくる。竹束の陰を伝え', 3));
      // 浅野幸長の手：瑞龍寺山の砦を落とし、南西から寄せて来る（言った物は本当に来る）
      // 12/12 17 UTC クラウドさ（重さ・spawn_scan 描かず iPhone 見なし）：②の頭の一コマで十八人を組み 50ms（その一コマ 105ms）→ 将だけその場、残りは一コマ二人ずつ（queue 'rest'）。人数・姿・行き先は同じ。?k1212asq=0 で前
      F.asano = allyGroup(rt, { faction: 'oda', name: '浅野幸長の手', anchor: { x: ZUIRYU.x, z: ZUIRYU.z }, facing: Math.PI, width: 9, aggro: 12, speed: 3.8, noRout: true, fixed: true, fullStrength: true, formation: 'yari',
        ...(K1212ASQ0 ? {} : { queue: 'rest' }) },
        asD([busho('浅野幸長'), uS(4), uA(9), uG(4)]));   // K281：足軽 14→9
      F.asano.defMult = 1.3; F.asano.dmgMult = 0.8;
      F.asano.order = 'move'; F.asano.dest = { x: OTE.x - 14, z: OTE.z + 10 }; F.asano.onArrive = (q) => { q.order = 'attack'; q.seekRange = 30; q.anchor = { x: OTE.x, z: OTE.z }; };
      afterStep(10, () => rt.say('足軽', '南に違い鷹の羽の旗！　瑞龍寺山を落とした浅野勢じゃ！', 3));
      // 井伊直政（家康の目付）は稲葉山・権現山の砦を攻めた（ウィキペディア「岐阜城の戦い」）。南の尾根の話として台詞で
      afterStep(16, () => rt.say('池田長吉', '南の権現山の砦には井伊殿の手が寄せておる。外の砦は、もう持つまい', 3.4));
    } else if (n === 3) {
      rt.banner('居館を破った', '百曲りの中腹の砦に百々綱家');
      // 12/05 19:10 UTC クラウド岐阜城（描かずの足跡・act bot --mobile 3本に2本が⑤の行き先へ着けず時切れ）：③で②の脇の布陣の塊「百々綱家の居館の北・南の備」（-122,±50）が
      //   起きて来て、本人の二十歩内に城方 30〜73人・味方2人、③が二百四十秒を越えた。落ちた居館の脇（x<-110）の塊は③の始めに刃を収めて立つ（④⑤と同じ fujinBack）
      this.fujinBack(rt, -110);
      // 11/19 クラウド k365-cloud-09（cloud-36 の見立て・100秒 874×402）：③の行き先の印は中腹の砦の真上（右上の山肌の方）で、本人がそちらを向き、画の右半分が草の斜面になった。
      //   印は段ごとに固定のまま、③の始めに一度だけ本人の向きを道の一つ先の曲がり角（味方の列の方）へ向ける。斬り合い中は向きを変えない
      { const u = rt.player?.u; if (u && u.alive && !u.atk && !u.swing) { const w = wayNext(u.pos, NANA, { x: 0, z: 0 }); const h = Math.atan2(w.x - u.pos.x, w.z - u.pos.z); if (Math.hypot(w.x - u.pos.x, w.z - u.pos.z) > 2) { rt.player.yaw = h; u.heading = h; } } }
      rt.world.setTime('day');
      // 百曲口は百々綱家が守った（ウィキペディア「岐阜城」の登山道の節）
      F.stepG = F.pre[3];
      go(F.naga, { x: NANA.x - 6, z: NANA.z }, 30);
      go(F.asano, { x: NANA.x - 10, z: NANA.z + 2 }, 30);
      if (live(F.amb)) { F.amb.order = 'attack'; F.amb.seekRange = 20; }   // 曲がり角の伏兵が打って出る
      afterStep(1, () => rt.say('池田の侍', '稲葉山は急じゃ。曲がり角ごとに伏せておるぞ、足元に気を付けよ', 3.4));
      afterStep(5, () => rt.say('百々綱家', '百曲りは百々が守る。石を落とせ、坂の上から放て！', 3));
      // 福島勢は南の七曲りを登り始める（沢瀉の旗が南の尾根を登るのが百曲りから見える。一番乗りの争い）
      this.fukushima(rt);
    } else if (n === 4) {
      rt.banner('中腹の砦を破った', '二の丸の櫓門に木造長政');
      F.stepG = F.pre[4];
      this.fujinBack(rt, -40);   // 二の丸の脇の備（-64）も③で起きていれば退く（足跡の二回目：④で「木造長政の二の丸の南の備」が残り二十歩内 31〜40）
      go(F.naga, { x: NI.x - 8, z: NI.z }, 30);
      go(F.asano, { x: NI.x - 12, z: NI.z + 2 }, 30);
      afterStep(1, () => rt.say('木造長政', '七曲りは福島に破られた。二の丸で食い止めよ！　石垣の上から放て！', 3.2));
      // 11/18 クラウド kaito2（②③の厚み）：④の始めに池田長吉27→8・手勢17→3 と減り、二の丸の前で敵80に味方が細った。
      //   瑞龍寺山を浅野と共に落とした一柳直盛の手が百曲りを登って後詰に来る（河田でも池田の先手。釘抜の旗）
      if (!F.hito) {
        // 12/12 クラウドか（全アカウント最優先・重さ）：十六人を④の頭の一コマで組み 34ms（_f19_hikkakari 136.5秒）→一コマ二人ずつ（queue）にし、
        //   出たその場で下と同じ道の上の並びへ置く（onEachSpawn）。人数・姿・並びは同じ。?k1212fk=0 で前
        const hiQ = !K1212FK0;
        F.hito = allyGroup(rt, { faction: 'oda', name: '一柳直盛の手', anchor: { x: -101, z: -7.5 }, facing: Math.PI / 2, width: 3, aggro: 12, speed: 3.8, noRout: true, fixed: true, fullStrength: true, formation: 'yari',
          ...(hiQ ? { queue: (g) => { g.onEachSpawn = null; } } : {}) },
          dress({ flag: 'kuginuki', lace: 0x3a3428 })([busho('一柳直盛', { mon: 'kuginuki' }), uS(3), uA(10), uG(2)]));
        F.hito.defMult = 1.3; F.hito.dmgMult = 0.8;
        // 湧いた列を道の上に並べ直す（隊の湧く所は向きで斜面へずれるため、二人ずつ一・六歩おきに道の上へ）
        const hiPut = (u, i) => { const x = -103 - (i >> 1) * 1.6, z = -8 + (x + 100) / -18 * 4 + ((i & 1) ? 0.8 : -0.8); u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos); };
        F.hito.units.forEach(hiPut);
        if (hiQ) { let k = F.hito.units.length; F.hito.onEachSpawn = (u) => hiPut(u, k++); }
        // 11/19 02:55 UTC クラウド kaito2 持ち主：南向き（facing 0）幅6で湧くと列が道の南の斜面 (-125〜-132,-21〜-28) に出て、道を探して麓 (-160) まで下ってから登り直し、二の丸に三十秒遅れた（描かずの足跡）。居館（x −142〜−122）の東の口の外、百曲りの道 (-118,-4)〜(-100,-8) の上に東向きの縦の列で湧かせる（列は要の二十歩後ろまで伸びる）
        go(F.hito, { x: NI.x - 14, z: NI.z - 2 }, 30);   // 道の曲がり角を辿る行軍は他の隊と同じ（hurry の輪）
        afterStep(8, () => rt.say('一柳直盛', '一柳の手、百曲りを登り詰めた！　池田殿に続け', 3.2));
      }
      this.fukushima(rt);
      go(F.fuku, { x: -19, z: 13 }, 6);   // 七曲りを登り切った所（本丸の門の南の下）で待つ（門の旗本へは⑤まで掛からない。福島勢が先に旗本を討って、主人公が着いた途端に⑤が済んだ）
      // 同じ日の朝、合渡川で黒田長政らが霧の中を渡り、大垣からの後詰（舞兵庫）を破った（昼の二の丸には知らせとして届く）
      afterStep(40, () => rt.say('池田の侍', '今朝、合渡川で黒田殿らが大垣の後詰を追い散らしたそうな。大垣からの助けは来ぬ', 3.6));
    } else if (n === 5) {
      rt.banner('二の丸を落とした', '本丸の門に秀信の旗本');
      F.stepG = F.pre[5];
      this.fujinBack(rt, -50);
      // 11/28 22:10 UTC クラウド岐阜城（歴史好き 2201 の299秒・act 2202 の330秒★★：⑤の本丸の門の前で、二の丸から退いた木造長政の隊の侍と
      //   百々綱家の逆襲の将に一太刀三割ずつ四〜五太刀で倒れた）。退いた残兵の刃は鈍らせる（④の守りの手は変えない）
      if (live(F.pre[4])) F.pre[4].dmgMult = Math.min(F.pre[4].dmgMult || 0.4, 0.28);
      // 11/29 04:00 UTC クラウド岐阜城（act 0345 の272秒★★：⑤に入っても木造長政の隊の残りが上台所の道 (-62→-30) を本人の後ろから追い、
      //   二十四秒で六太刀を受けて倒れた）。二の丸が落ちた残兵は本丸へ退く（史実でも木造らは本丸へ退いた）。刃を収めて東へ退かせる
      if (live(F.pre[4])) this.fall(rt, F.pre[4]);
      // 南の門下で待っていた福島勢は、この下知で初めて旗本へ掛かる。
      if (live(F.fuku)) { F.fuku.peaceful = false; F.fuku.fire = true; F.fuku.aggro = 12; for (const u of F.fuku.units) if (u._fkWait) { u._fkWait = false; u.noTarget = false; } }
      go(F.naga, { x: DAI.x - 8, z: DAI.z }, 26);
      go(F.asano, { x: DAI.x - 12, z: DAI.z + 2 }, 26);
      go(F.hito, { x: DAI.x - 14, z: DAI.z - 3 }, 26);
      go(F.fuku, { x: DAI.x + 2, z: DAI.z + 3 }, 20);   // 本丸の門の前で池田勢と並ぶ（一番乗りの争いが見える）
      // 七曲りの縦隊のまま向き直ると後列の持ち場が本丸の南壁の裏へ出る。
      // 門外の西側へ列を広げてから、旗本へ掛かる。
      if (live(F.fuku)) { F.fuku.formation = 'line'; F.fuku.width = 6; F.fuku.facing = Math.PI / 2; }
      afterStep(1, () => rt.say('池田輝政の使番', '殿の仰せ。福島より先に本丸の門を破れ、と', 3));
      afterStep(5, () => rt.say('織田秀信', '亡き祖父の城、たやすくは渡さぬ！', 3));
      // 11/17 K355（漫画から：戦をほとんど知らぬ若い城主が、祖父の本能寺のように潔う果てる覚悟を口にする）。自分の言葉で一言だけ
      afterStep(13, () => rt.say('織田秀信', '本能寺の祖父のごとく、最後は潔う散るまでじゃ', 3.4));
      // 11/26 クラウドく（K658 短い戦の段足し）：百々綱家が裏の蔵から手勢を率いて本丸の前へ打って出る（死に物狂いの逆襲を受け止めてから旗本へ）
      afterStep(22, () => {
        if (F.ending || F.dodo) return;
        F.dodo = this.foe(rt, '百々綱家の逆襲', { x: DAI.x + 8, z: DAI.z - 4 }, [busho('百々綱家'), uS(4), uA(6)], { width: 5, morale: 95, dmg: 0.3, seek: 26 });   // 22:10 UTC：0.4→0.3（将の一太刀三割で倒れた★★）
        // 11/29 04:15 UTC クラウド岐阜城（歴史好き 0403 の420秒★・20:20・14:20 と三度目）：将の一太刀が本人に三割ずつ当たり、十五秒で倒れた。
        //   本人に当たる時だけ二割に（味方との斬り合いの強さは変えない・共通の dmgMultPlayer）
        if (live(F.dodo)) F.dodo.dmgMultPlayer = 0.2;
        rt.say('百々綱家', '百々の最後の一太刀じゃ、本丸へは通さぬ！', 3.2);
      });
    }
  },

  // 福島正則の手：南の大手（七曲り）から登り、二の丸で池田勢と並ぶ（一番乗りの争い）
  // 11/19 クラウド k365-cloud-09（K374 固まり）：福島勢26人を③の始め（86秒）に一度に作ると、一コマ 650ms 止まった（army.addUnit 588ms）。
  //   始めの札の間（まだ戦が動かない時）に搦手の外で作っておき（pre）、③では動かすだけにする
  fukushima(rt, pre = false) {
    const F = rt.flags;
    if (F.fuku && (pre || F.fukuGo)) return;
    // 12/12 クラウドか（全アカウント最優先・重さ）：札の間の先の作り（pre）でも二十一人を一コマで組み 43ms（_f19_hikkakari 6.2秒）。
    //   pre の時は一コマ二人ずつ（queue）にし、出た者から下の待ちの印を付ける。人数・姿・持ち場は同じ。?k1212fk=0 で前
    const fkQ = pre && !K1212FK0;
    if (!F.fuku) F.fuku = allyGroup(rt, { faction: 'oda', name: '福島正則の手', anchor: { x: KARAME.x, z: KARAME.z }, facing: Math.PI, width: 10, aggro: 12, speed: 3.8, noRout: true, fixed: true, fullStrength: true, formation: 'yari',
      ...(fkQ ? { queue: (g) => { g.onEachSpawn = null; } } : {}) },
      fkD([busho('福島正則'), uS(5), uA(11), uG(4)]));   // K281：足軽 16→11
    if (fkQ && !F.fuku._fkQ) { F.fuku._fkQ = true; F.fuku.onEachSpawn = (u) => { if (!F.fukuGo || F.step < 5) { u.noTarget = true; u._fkWait = true; } }; }
    F.fuku._gfSouth = true;
    // 隊列の先頭は門下の待機点より先へ出る。探索距離だけでは⑤の旗本を先に討てるので、待つ間は射撃も白兵も止める。
    F.fuku.peaceful = true; F.fuku.fire = false; F.fuku.aggro = 0;
    F.fuku.formation = 'column'; F.fuku.width = 3;
    F.fuku.defMult = 1.3; F.fuku.dmgMult = 0.8;
    // 12/05 21:10 UTC クラウド岐阜城（描かずの足跡：②が二百四十秒に延びた回、七曲りの下 (18,75) で待つ福島勢へ上台所の備 一 の四十余人が下って来て、刃を返せないまま十人討たれた）：
    //   麓で待つ間も城方の狙いから外す（⑤の下知で解く）
    if (pre) { F.fuku.order = 'hold'; F.fuku.stay = true; for (const u of F.fuku.units) if (u.alive) { u.noTarget = true; u._fkWait = true; } return; }
    F.fukuGo = true; F.fuku.stay = false;
    // 12/27 16:50 UTC クラウド岐阜城（K1721 の岐阜城の根の続き・描かずの足跡 _k03_fk4probe SEED 1：③④の間 福島勢は『生1』＝正則が一人で立っていた。
    //   札の間の先の作り（pre）で開戦の上限 150 に削られ、名の無い二十人は削りの覚え（_ntBank）に入ったまま。④の奥の守りの立て直し（k03Refill）は福島勢に掛けていなかった）：
    //   七曲りを登る下知の時に、削られた福島勢を書いた人数（二十一）まで同じ隊に本物で立て直す（出る所は搦手の持ち場＝本人から遠い・人数と姿は書いた通り）。?k03fkrf=0 で前
    if (K03FKRF) {
      if (!F.fuku._k03N) F.fuku._k03N = 21;
      if (!F.fuku.onEachSpawn) F.fuku.onEachSpawn = (u) => { if (F.step < 5) { u.noTarget = true; u._fkWait = true; } };
      k03Refill(rt, F.fuku);
    }
    // 七曲りの尾根を登り、上台所と本丸の間の南の下に出る（二の丸・上台所の南の石垣の下に詰まった）
    F.fuku._gfTo = { x: -19, z: 14, seek: 6 };
    // 12/05 20:55 UTC クラウド岐阜城（描かずの足跡：③④の間、門下で下知を待つ福島勢は peaceful で刃を返せず、本丸から出た秀信の近習一人に七十秒で六人討たれた＝
    //   act bot 2038-2 の止まり「福島正則の手 n=2 持ち場へ歩けず」）。⑤の下知までは城方の狙いから外す（⑤の下知で peaceful と一緒に解く）
    F.fuku.order = 'move'; F.fuku.dest = { x: -19, z: 14 }; F.fuku.onArrive = (q) => { q.order = 'hold'; q.seekRange = 0; q.anchor = { x: -19, z: 14 }; };
    for (const u of F.fuku.units) if (u.alive) { u.noTarget = true; u._fkWait = true; }
    rt.army.play('toki', KARAME, 1.4);
    // 百々の下知と使番の知らせを読み終えてから名乗る。段を越えた知らせは持ち越さない。
    rt.after(12, () => { if (!F.ending && F.step === 3) rt.say('福島正則', '七曲りは福島が攻め上る！　一番乗りは渡さぬぞ、池田殿！', 3.4); });
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    if (K03TM && !F.tome && tomeStart(rt, this)) return;
    F.ending = true;
    F.quiet = true;
    rt.player.u.invuln = true;
    // 退く城方も攻撃対象から外す。近習だけを外すと、供回りが残兵を追って降伏の場で斬り合い続ける。
    for (const g of F.foes) {
      if (g !== F.hide) this.fall(rt, g);
      g.fire = false; g.peaceful = true;
      for (const u of g.units) { u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.cover = null; }
    }
    // 本人の直属の組も降伏を見届ける。振りかけの刀と追撃命令を残さない。
    for (const g of [F.naga, F.asano, F.mine, F.fuku, ...(rt.squadGroups || [])]) if (live(g)) {
      g._gfTo = null; g._gfGo = false; g.onArrive = null;
      g.focus = null;
      g.order = 'hold'; g.aggro = 0; g.seekRange = 0; g.fire = false;
      g.noAI = true; g.peaceful = true; g.keepMoveOrder = true;
      for (const u of g.units) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.cover = null; }
    }
    // 12/05 07:25 UTC クラウド岐阜城（歴史好き bot --mobile 0715-2 の595秒★★：勝った後の降る場で「細川忠興の備 二」「池田の二の備 一」「本多忠勝の備 二」が
    //   attack のまま敵の前に立った）：布陣の東軍の備（_fjR）も降伏を見届ける守りへ替え、刀を収める（兵は足さない・動かさない）
    for (const g of rt.army.groups) if (g.team === 0 && g._fjR && live(g) && g.order === 'attack') {
      const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g._gfTo = null; g.onArrive = null; g.aggro = 0; g.fire = false; g.peaceful = true; if (K03SH) g._sepHold = true;
      for (const u of g.units) { u.target = null; u.atk = null; u.swing = null; }
    }
    // 無敵だけでは双方が斬り合い続け、門前へ歩み出られない。降る者は狙いから外し、振りかけの刀も止める。
    if (F.hide) for (const u of F.hide.units) {
      u.invuln = true; u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null;
      // 近習は負傷者の後送先や護衛先でなく、秀信と門前へ進んで降る。
      u.cover = null; u.escort = null; u.rearWound = null;
    }
    if (live(F.hide)) { F.hide.order = 'hold'; F.hide.aggro = 0; F.hide.seekRange = 0; F.hide.fire = false; F.hide.peaceful = true; F.hide.keepMoveOrder = true; F.hide.arriveNoncombat = true; }
    sfx('horagai', 0.9);
    F.k03s?.ending?.();   // 刀を置いた後、本丸の木瓜の旗が下りる（k03_gifu/kaijo.js）
    // 降る場は本丸の門の内。秀信は床几から立ち、近習とともに門の前へ歩み出る。福島正則も門の前へ（見える所で降る・critic60 二-4）
    if (F.hideU) F.hideU._crouch = false;
    if (live(F.hide)) { F.hide.noAI = true; F.hide.order = 'move'; F.hide.dest = { x: -14, z: 0 }; F.hide.speed = 1.4; F.hide.onArrive = (q) => { q.order = 'hold'; }; }
    if (F.hideU) rt.marker('hide', () => F.hideU.pos, '織田秀信', { person: true, guidePerson: () => F.hideU, guideName: '織田秀信' });
    if (live(F.fuku)) { F.fuku._gfTo = null; F.fuku.onArrive = (q) => { q.order = 'hold'; };
    F.fuku.order = 'move'; F.fuku.dest = { x: DAI.x + 1, z: DAI.z + 5 }; F.fuku.speed = 3; F.fuku.aggro = 0; F.fuku.peaceful = true; F.fuku.keepMoveOrder = true; }
    const by = F.tome?.by;   // 任務⑥で本人が先に止めた／福島が先に着いた（札の声は⑥で済んでいる）
    if (by === 'me') rt.say(nm(rt), 'お待ちくだされ！　腹を召してはなりませぬ！', 3);
    if (!by) rt.after(2, () => rt.say('織田秀信', '……これまでか。祖父の城を守れなんだ。腹を切る。介錯を', 4));
    rt.after(by ? 3.5 : 7.5, () => rt.say('福島正則', by === 'me' ? '池田の者に先を越されたか。中納言殿、命を捨てられるな。城を明け渡されよ' : '早まられるな。信長公の御孫を死なせては、我らの名折れ。城を明け渡されよ', 4.2));
    // 輝政は城下の本陣に座ったまま（物差し一-2）。降参は輝政を通して受けた（井伊直政の書状）ので、使番が殿の言葉を運ぶ
    rt.after(13, () => rt.say('池田輝政の使番', '殿の仰せ。中納言殿の降参を受けよ。一番乗りは福島殿と同じ時、とせよ', 4));
    // 秀信が刀を置く：近習は膝をつく
    rt.after(18, () => {
      rt.say('織田秀信', '……城を明け渡す。者ども、刀を収めよ', 3.6);
      if (F.hide) for (const u of F.hide.units) if (u.alive) {
        rt.army.dropWeapon(u); u.wpnKind = 'none';
        if (u !== F.hideU) u._crouch = true;
      }
    });
    rt.after(18.5, () => {
      rt.award((t) => { t.special = by === 'me' ? { label: '秀信の自害を止め、岐阜城を開かせた', pts: 36 } : { label: '本丸の門の旗本を破り、岐阜城を開かせた', pts: 30 }; }, '岐阜城が開いた');
      rt.banner('岐阜城、開城', '織田秀信、降る');
    });
    rt.after(23, () => rt.say(nm(rt), '稲葉山が、またひとつ主を変えました。次は大垣の治部少輔にございますな', 4));
    rt.after(19, () => rt.army.celebrate(0));
    // finish は呼んだ瞬間に勝利の札と戦功の確定を行う。
    // 降伏を二十八秒見届けてから⑤と勝ちを確定し、共通の目標完了による早仕舞いも防ぐ。
    rt.after(28, () => {
      rt.objDone('s5');
      rt.tracker.main = true;
      rt.finish({ scriptedEnd: true }, 4.5);
    });
  },

  // 続きの段（tokugawa_more.js）の間は、布陣の味方の塊を武将に付いて行かせず、斬り合いへも寄せない（上の _k652Calm と同じ訳）
  fujinFollowHold: (rt, g) => g?.team === 0 && rt.flags.k652m === 'on',
  // 12/05 クラウド岐阜城：④⑤では、まだ起きていない布陣の城方の塊（二の丸・上台所の脇の備）は持ち場の曲輪で守る（本人の前へ寄せない・上の fujinBack と同じ訳）
  // 12/05 19:10 UTC：③でも落ちた居館の脇（x<-110）のまだ起きていない塊は起こさない
  // 12/26 22:20 UTC クラウド岐阜城（描かずの足跡 tools/_k03_dl5.mjs・上台所の備の号令と行き先を書き換えた手の名を印で取った SEED 1）：④⑤で上台所の備を
  //   上台所の外の坂（-68,-35）へ連れ出していたのは共通の全力の寄せ（all_out.js の sendFront・charge・corpsCharge）と味方の斬り合いへの呼び（ally_charge）で、
  //   ?k03dl の引き返しは毎秒それに上書きされていた。上台所の備は上台所を守る手なので、④⑤の間だけ全力の寄せに使わない（近い敵への斬りかかりは ai.js のまま）。?k03ao=0 で前
  allOutSkip: (rt, g) => !!g?._k03Osame || K03AO && g?.team === 1 && (rt.flags.step === 4 || rt.flags.step === 5) && !rt.flags.ending && (g.name || '').startsWith('織田秀信の上台所の備'),
  fujinWakeHold: (rt, g) => (g?.team === 0 && rt.flags.k652m === 'on') || (g?.team === 1 && (rt.flags.step >= 4 || (rt.flags.step === 3 && g._fjR && g._fjR.x < -110)) && !(typeof location !== 'undefined' && /[?&]k03fjb=0\b/.test(location.search))),

  lose(rt, title, why) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.tracker.main = false;
    rt.objFail('s' + (F.step || 1));
    rt.banner(title, why);
    rt.finish({ scriptedEnd: true, failureReason: why }, 6);
  },

  update(rt, dt) {
    const F = rt.flags;
    // 締めの間も、既に落ちた石は転がし終える（空中に止めない）。新しい落石は active で止める。
    if (F.rocks) F.rocks.tick(dt);
    if (F.tome && !F.tome.by) tomeTick(rt, this);
    if (K03TM && F.step >= 5) seatKeep(rt);
    // 12/19 08:55 UTC クラウド岐阜城（act bot --mobile 0840 の224秒〔倒〕：⑤の二の丸の東 (-42,-1) で「木造長政の二の丸の南の備 二」の侍・足軽に
    //   一太刀三十四ずつ六太刀を受けた＝刃を収めた備の三割（dmgMultPlayer）が効いていない）。fujinBack は段の頭の一度だけで、その時に兵の居なかった
    //   （遠くの軽い作りで live でない）備が後から本物に戻ると、刃を収めずに残った。④⑤の間は一秒ごとに新しく戻った備にも同じ fujinBack を掛ける。?k03fjb2=0 で前
    if (F.step >= 4 && !F.ending && !((F._k03fjbT = (F._k03fjbT || 0) - dt) > 0) && !/[?&]k03fjb2=0\b/.test(globalThis.location?.search || '')) {
      F._k03fjbT = 1;
      this.fujinBack(rt, F.step >= 5 ? -50 : -40, true);
      // 12/27 10:40 UTC クラウド岐阜城（act bot --mobile 1030 の504秒〔倒〕：⑤で二の丸の櫓門の北 (-71,11) に刃を収めた「木造長政の二の丸の南の備 一」の足軽が
      //   本人を囲み、三割の刃でも一太刀十ずつ四十秒で十四太刀・命100→0）：⑤で刃を収めた布陣の備が本人を二人以上で囲んだら（三・五m 内）、その備の本人への刃を一割二分に
      //   （数・出し入れ・味方との斬り合いは同じ）。?k03fjp2=0 で前
      const P = rt.player?.u;
      if (F.step === 5 && P && K03FJP2) for (const g of rt.army.groups) {
        if (g.team !== 1 || !g._fjGo || !g.peaceful || g._fallen || !(g.dmgMultPlayer > 0.12)) continue;
        let n = 0;
        for (const u of g.units) if (u.alive && !u.gone && Math.abs(u.pos.x - P.pos.x) < 3.5 && Math.abs(u.pos.z - P.pos.z) < 3.5 && dist(u.pos, P.pos) < 3.5 && ++n >= 2) break;
        if (n >= 2) g.dmgMultPlayer = 0.12;
      }
    }
    // 12/26 09:10 UTC クラウド岐阜城（act bot --mobile 0858-2 の604秒〔倒〕：⑤で「百々綱家の逆襲」〔本丸の門 (-12,-4) から打って出る・seek 26〕が本人を追って
    //   五十m 西の二の丸の櫓門の北 (-71,11) まで下り、木造長政の二の丸の北の備 二と本人を囲んで四十秒で命84→0）：逆襲は本丸の門を守る手（「本丸へは通さぬ」）。
    //   組の真ん中が上台所の西の口 (-46) より西へ出たら、本丸の門の前へ引き返させる（探す広さ十四m・数と刃は変えない）。?k03dd=0 で前
    if (F.step === 5 && !F.ending && live(F.dodo) && !F.dodo._fallen && !((F._k03ddT = (F._k03ddT || 0) - dt) > 0) && !/[?&]k03dd=0\b/.test(globalThis.location?.search || '')) {
      F._k03ddT = 1;
      const g = F.dodo, c = g.center();
      if (c.x < -46) { const at = { x: DAI.x + 8, z: DAI.z - 4 }; g.order = 'attack'; g.anchor = { ...at }; g.seekRange = 14; g._gfTo = { ...at, seek: 14 }; g.focus = null; g.onArrive = null; }
    }
    // 12/26 11:20 UTC クラウド岐阜城（act bot --mobile 1106 の374秒〔倒〕：⑤で「織田秀信の上台所の備 二」が持ち場の上台所から四十m 西の二の丸の口の外 (-84,-3) まで出て、
    //   本人を囲み十二秒で命100→0＝12/25 1655 と同じ形）：上台所の備は上台所を守る手。④⑤の間、組の真ん中が二の丸の櫓門 (-62) より西へ出たら、
    //   上台所の西の口 (-42) へ引き返させる（探す広さ十四m・数と刃は変えない・百々綱家の逆襲の ?k03dd と同じ型）。?k03dl=0 で前
    if (K03DL && (F.step === 4 || F.step === 5) && !F.ending && !((F._k03dlT = (F._k03dlT || 0) - dt) > 0)) {
      F._k03dlT = 1;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !g._fjR || g._fjGo || !(g.name || '').startsWith('織田秀信の上台所の備') || !live(g)) continue;
        if (K03AO) g.noCharge = true;   // 味方の斬り合いへの呼び（ally_charge）にも連れ出させない（上の allOutSkip と同じ訳）
        const c = g.center();
        if (!c || c.x >= -62) continue;
        const at = { x: -42, z: Math.max(-5, Math.min(5, g._fjR.z)) };
        g.order = 'attack'; g.anchor = { ...at }; g.dest = null; g.seekRange = 14; g._gfTo = { ...at, seek: 14 }; g.focus = null; g.onArrive = null; g.path = null;
        for (const u of g.units) { u.target = null; u.watch = null; }
      }
    }
    // 12/19 20:10 UTC クラウド岐阜城（描かずの罠：③中腹の砦の「百々綱家の隊」二十八人が開戦四〜九秒で三人に減り、③の間ずっと三人＝本人の討ち取り0・
    //   ③が刻限の退きまで百十〜百六十秒続き、せっかち bot「69秒、任務札も敵も変わらず」の元。②居館の手勢も二十三人が十七人に）：
    //   下の兵の上限の間引き（tedorigawa/yasumi.js tedoMemCap・携帯 242／PC 340）が、遠くで持ち場に立つ段の的の守りを先に外していた。
    //   ④⑤は 11/18 に keepReal を付けたが、①〜③の的と山道の伏兵には付いておらず、組を一コマ二人ずつ並べる間に付けた印も後の兵に届かなかった。
    //   ①〜③の段の守りと伏兵の兵に keepReal を付ける（上限の数は同じ。間引きは布陣の遠い備へ回る）。開戦十秒まで毎コマ付け直す。?k03kr=0 で前
    if (rt.t < 10 && !/[?&]k03kr=0\b/.test(globalThis.location?.search || '')) for (const g of [F.g1, F.pre?.[2], F.pre?.[3], F.amb]) for (const u of g?.units || []) u.keepReal = true;
    // 11/30 stall_kick 係 Mac（K659）：携帯の本物の兵の山 286（5〜165秒 252〜285・両軍の hold の備が上限まで立つ）→ 見えない所で待つ名の無い兵だけ外して 250 の内へ
    tedoMemCap(rt, dt, realCapOf(rt.def) - 8);
    // 12/19 10:30 UTC クラウド岐阜城（act bot --mobile 0951 の471秒★★）：名「遠くの備」六人が総門の南の本柱の際 (-174,2) で move のまま一点に重なった。
    //   有岡（b_arioka.js の _ariFarSt）と同じ型：move のまま十秒一・五 m も動かない遠くの備は、その場を持ち場にして槍の並びで構える（数は変えない）。?k03far=0 で前
    if (!F.ending && !((F._k03farT = (F._k03farT || 0) - dt) > 0) && !/[?&]k03far=0\b/.test(globalThis.location?.search || '')) {
      F._k03farT = 1;
      for (const g of rt.army.groups) {
        // 12/28 09:10 UTC クラウド岐阜城（act bot --mobile 0854 の719秒★★：『遠くの備』五人が本丸の東 (4,11) で attack・行き先0m のまま一点に重なり三組・散らしは二秒前）：
        //   斬り合う相手の無い attack も move と同じ見張りに入れ、十秒動かなければその場で槍の並びの守りへ（誰かが斬り合っている間は入れない・数は変えない）。?k03far3=0 で前
        const k03idleAtk = K03FAR3 && g?.order === 'attack' && !g.routed && g.count && !g.units.some((u) => u.alive && (u.target?.alive || u.atk));
        if (!g || g.name !== '遠くの備' || (g.order !== 'move' && !k03idleAtk) || g.routed || !g.count) { if (g) g._k03FarSt = null; continue; }
        const c = g.center(), s = g._k03FarSt;
        if (!c) continue;
        // 12/25 02:40 UTC クラウド岐阜城（act bot --mobile 0234 の678秒★★：『遠くの備』六人が総門の南 (-176,-2) で move・行き先8m のまま一点に重なった。
        //   散らしで真ん中が一・五 m 揺れて見張りの時計が毎度戻り、十秒に届かなかった）：行き先（dest か anchor）への近さが十秒で一・五 m 縮まない時も止まりとみなす。?k03far2=0 で前
        const to = K03FAR2 ? g.dest || g.anchor : null, dTo = to ? Math.hypot(c.x - to.x, c.z - to.z) : 0;
        if (!s || (Math.hypot(c.x - s.x, c.z - s.z) > 1.5 && !(to && s.d != null && s.to && Math.hypot(to.x - s.to.x, to.z - s.to.z) < 3 && dTo > s.d - 1.5))) { g._k03FarSt = { x: c.x, z: c.z, t: rt.t, d: to ? dTo : null, to: to ? { x: to.x, z: to.z } : null }; continue; }
        if (rt.t - s.t < 10) continue;
        g._k03FarSt = null;
        g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g.formation = 'yari';
      }
    }
    // 12/12 18:50 UTC クラウド岐阜城（全アカウントの最優先＝重さ・ledger 10404 の 61〜63秒 41〜59ms の続き）：携帯の真似で生きた兵が 57秒 380・120秒 311（上限 242）。
    //   残る訳＝布陣の表の keep（fujin_place の keepReal）で、総門の東の野で待つだけの味方の備（池田の三の備・本多・井伊・京極・細川・浅野・加藤 十四組 百三十余人）を
    //   上の間引きが外せなかった。携帯だけ、上限を越える時、味方の布陣の備のうち持ち場で待つだけ（斬り合わず・傷無し）で本人の三十m 外かつ（四十五m 外かカメラの後ろ）の組を
    //   遠い順に四人まで減らす（将・旗・名のある者は残す・敵と段の的の組 noSleepFar は触らない）。?k03al=0 で前
    if (isTouch && !/[?&]k03al=0/.test(globalThis.location?.search || '') && rt.player?.u && rt.army && !((F._k03alT || 0) > rt.t)) {
      F._k03alT = rt.t + 1;
      const cap = realCapOf(rt.def) - 8, me = rt.player.u, P = me.pos, cam = rt.camera?.position;
      let over = -cap; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
      if (over > 0) {
        const gs = [];
        for (const g of rt.army.groups) {
          if (!g._fjR || g.team !== me.team || g.order !== 'hold' || g.noSleepFar || g.isPlayerSquad || g.routed || !g.units) continue;
          const us = g.units.filter((u) => u.alive && !u.gone); if (us.length <= 4) continue;
          if (us.some((u) => u.target || u.atk || u.hp < (u.maxHp || u.hp))) continue;
          let cx = 0, cz = 0; for (const u of us) { cx += u.pos.x; cz += u.pos.z; } cx /= us.length; cz /= us.length;
          const d = Math.hypot(cx - P.x, cz - P.z);
          const behind = cam && ((cx - cam.x) * (P.x - cam.x) + (cz - cam.z) * (P.z - cam.z)) < 0;
          if (d < 30 || !(d > 45 || behind)) continue;
          gs.push({ us, d });
        }
        gs.sort((a, b) => b.d - a.d);
        let lim = 12;   // 一秒に十二人まで（一コマで何十人も外して跳ねを作らない）
        if (over > lim) over = lim;
        for (const { us } of gs) {
          if (over <= 0) break;
          const cut = us.filter((u) => !(u.name || u.isPlayer || u.isSub || u.invuln || u.mustLive || u.stdHeld || u.isStandard || u.banner || u.type === 'busho' || u.leader || u.isLeader)).reverse();
          for (let k = 0; k < cut.length && over > 0 && us.length - k > 4; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
        }
      }
    }
    // 12/12 07時 クラウド岐阜城（全アカウントの最優先＝重さ・PC 60fps）：パソコンの本物の兵は上限が無く、六十四秒で 409（携帯は 242・関ヶ原のパソコンは 340）。
    //   兵の更新（_unitStep・army_think・hidden_skip）は兵の数に比例するので、パソコンも 340 で遠く・画面の外・持ち場で待つ名の無い兵だけ同じ間引き（前線と斬り合いは残る）。?k03pc=0 で前
    if (!isTouch && !/[?&]k03pc=0/.test(globalThis.location?.search || '')) tedoMemCap(rt, dt, 340, { pc: true });
    { const P = rt.player; if (!F._k471Off && P?.mounted && P.u.pos.x > OTE.x - 6) { F._k471Off = true; P.mountT = 0; P.toggleMount(true); P.autoMountAt = Infinity; } }
    // 12/05 08:00 UTC クラウド岐阜城（act bot --mobile 0745-2 の536秒★★：勝った後の降る場で「浅野幸長の備 二」5人が attack・行き先3m のまま総門の南 (-165,-15) に重なる）：
    //   win() の守り替えは一度きりで、その後に共通の布陣の起こしが attack へ戻していた。降る場の間は一秒ごとに布陣の東軍の備を守りへ戻す（兵は足さない・動かさない）
    if (F.ending && !(F._endFjAt > rt.t)) {
      F._endFjAt = rt.t + 1;
      for (const g of rt.army.groups) if (g.team === 0 && g._fjR && live(g) && g.order === 'attack') {
        const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g._gfTo = null; g.onArrive = null; g.aggro = 0; g.fire = false; g.peaceful = true;
        for (const u of g.units) { u.target = null; u.atk = null; u.swing = null; }
      }
    }
    // 12/12 05:25 UTC クラウド岐阜城（act・せっかち bot --mobile 0447・0456・0515 の六本とも①総門の本人の討ち取り0・描かずの足跡）：
    //   下の「①津田の衆は段の前も本人でない者の傷を四分の一に（12/05 16:10）」は、段0（行軍）の間はこの戻りで届かず効いていなかった
    //   （段0の18秒で二十六人→十五人）。段0の間もここで同じ手を掛ける（崩れない印も）。?k03s0=old で前
    if (!F.step && !F.ending && !K03S0OLD && live(F.g1) && F.g1._k03TN !== 0.25) {
      F.g1._k03TN = 0.25; for (const u of F.g1.units) if (u.alive) u.takeNonPlayer = 0.25;
      if (F.g1._k03NR0 === undefined) F.g1._k03NR0 = !!F.g1.noRout;
      F.g1.noRout = true;
    }
    // 12/19 06:30 UTC クラウド岐阜城（act bot --mobile 0606 の531〜582秒★★：降る場の後、福島正則の手12人が move・横陣のまま上台所の南の外 (-53,-10) に五十秒重なる）：
    //   win() の「本丸の門の前へ」の move（keepMoveOrder）は、石垣の向こうに居る兵には届かない。八秒で二m 動かなければ、今いる所で守りに替える（?k03fs=0 で前）
    if (K03FS && live(F.fuku) && F.fuku.keepMoveOrder && F.fuku.order === 'move' && !(F._fsAt > rt.t)) {
      F._fsAt = rt.t + 1;
      const c = F.fuku.center(), L = F._fsL || (F._fsL = { x: c.x, z: c.z, t: rt.t });
      if (Math.hypot(c.x - L.x, c.z - L.z) > 2) { L.x = c.x; L.z = c.z; L.t = rt.t; }
      else if (rt.t - L.t > 8) { F.fuku.order = 'hold'; F.fuku.keepMoveOrder = false; F.fuku.anchor = { x: c.x, z: c.z }; F.fuku.dest = null; F.fuku.onArrive = null; F._fsL = null; }
    }
    if (F.ending || !F.step) return;
    const P = rt.player.u;
    // 11/28 クラウド岐阜城（台帳 K582 残り：act bot 501秒 続きの段で福島正則の手12人が move・行き先無のまま本丸 (2,0) に重なる★）：
    //   続きの段（tokugawa_more.js）の間は、⑤の行軍の下知（_gfTo・列の move）を残さず、今いる所で待たせる。段の味方に選ばれた組は段が attack へ動かす
    if (F.k652m === 'on' && !F._k652Calm) {
      F._k652Calm = true;
      // 12/05 クラウド岐阜城（act bot --mobile 0407-2 の326秒★★：続きの段で「百々綱家の逆襲」8人が攻め・行き先無のまま本丸の門の奥 (2,0) に重なる）：
      //   ⑤が済んだら逆襲の手も本丸の裏門の外へ退く（百々綱家は降って生き延びた）
      if (live(F.dodo) && !F.dodo._fallen) this.fall(rt, F.dodo);
      for (const g of [F.naga, F.asano, F.hito, F.fuku]) if (live(g)) {
        g._gfTo = null; g.keepMoveOrder = false;
        if (g._gfGo) { [g.formation, g.width] = g._gfForm; g._gfGo = false; }
        if (g.order === 'move') { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g.speed = 3.8; }
      }
      // 11/28 13:50 UTC クラウド岐阜城（act bot 携帯 3本に1本・733秒★：続きの段で「池田の二の備 二」の足軽が move・行き先 (-18,-45) のまま二の丸の口の外 (-69,-3) で二十秒動かない）：
      //   武将に付いた布陣の塊（K456）が武将の段の寄せに付いて二の丸の石垣を斜めに越えようとした。続きの段の間は布陣の味方の塊も今いる所で待たせる（def の fujinFollowHold・fujinWakeHold）
      for (const g of rt.army.groups) if (g.team === 0 && g._fjR && live(g) && g.order === 'move') {
        const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.onArrive = null; g._fjMoving = false; g.keepMoveOrder = false;
      }
    }
    // 11/28 19:55 UTC クラウド岐阜城（K582 歴史好き 1941 の415秒★★：続きの段で福島正則の手15人・浅野幸長の手が attack のまま (-30,-6)・(-34,2) に三百秒立った）：
    //   ⑤の go の attack（seek 20〜26・横陣の後ろの段は六歩内しか出ない）が続きの段でも残り、二十〜三十歩先の段の敵へ出ずに立っていた。
    //   続きの段の間、⑤の四つの組が attack で四割より多くが相手を持たず十秒立てば、取った曲輪を守る hold にする（段の寄せ b_depth が attack に戻せば、また寄せる）
    // 12/05 08:10 UTC クラウド岐阜城（歴史好き bot --mobile 0754 の295秒★★：⑤の間に「細川忠興の備 一」「浅野幸長の備 一」が attack のまま三十五m 内の敵を前に立つ）：
    //   下の相手取りを続きの段の間だけでなく、戦の間ずっと二秒ごとに
    if (!(F._fjTgtAt > rt.t)) {
      F._fjTgtAt = rt.t + 2;
      // 12/05 08:20 UTC クラウド岐阜城（せっかち bot --mobile 0815 の171秒★★：「本多忠勝の備 一」5人が attack・行き先無のまま城下の北西 (-195,26) に重なる）：
      //   布陣の東軍の備で、行き先が無く四十五m 内に敵の居ない attack の組は、今いる所で待つ守りにする（段の寄せが attack に戻せば、また寄せる）
      for (const g of rt.army.groups) if (g.team === 0 && g._fjR && g.order === 'attack' && !g.dest && live(g) && !g.isPlayerSquad) {
        const c = g.center();
        if (c && !rt.army.nearestEnemy({ pos: c, team: 0 }, 45, (o) => !o.noTarget && !o.fleeing && !o.isStruct)) { g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.onArrive = null; }
      }
      // 12/05 06:45 UTC クラウド岐阜城（歴史好き bot --mobile 0636 の585秒★★：続きの段で「浅野幸長の備 一・二」「細川忠興の備 一」が attack のまま、
      //   三十m 内の敵を前に三人ずつ立った。前の直しの守り替え（hold）は十秒待つ間に段の寄せが attack へ戻し、また立つの繰り返しだった）：
      //   attack の組で相手を持たず立つ兵は、二十八m 内の狙える敵（降参・深手・狙えない者を除く・塀越しでない）をその場で相手に取らせる（兵は足さない）
      for (const g of rt.army.groups) if (g.team === 0 && g.order === 'attack' && live(g) && !g.isPlayerSquad) {
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.downed || u.isPlayer || u.perch || u.target?.alive || u.atk || Math.hypot(u.vel.x, u.vel.z) >= 0.3) continue;
          const e = rt.army.nearestEnemy(u, 28, (o) => !o.surrender && !o.woundOut && !o.noTarget && !o.fleeing && !o.isStruct);
          if (e && !rt.army.wallBetween(u.pos, -1, e.pos)) { u.target = e; u.aiT = Math.min(u.aiT || 0, 0.3); }
        }
      }
    }
    if (F.k652m === 'on' && !(F._k652HoldAt > rt.t)) {
      F._k652HoldAt = rt.t + 2;
      // 21:50 UTC 歴史好き 2137-2 の705秒★★：布陣の味方の塊「池田の二の備 一」も attack のまま半分が立った。布陣の塊（_fjR）も同じく守りへ
      const k652G = [F.naga, F.asano, F.hito, F.fuku];
      for (const g of rt.army.groups) if (g.team === 0 && g._fjR && !k652G.includes(g)) k652G.push(g);
      for (const g of k652G) if (live(g)) {
        //   20:10 歴史好き 2003 の550秒：前の段だけが斬り合い、槍組の後ろの段五人（六歩内しか出ない）が立った。四割より多くが立つ間も守りへ（hold でも十五歩内の敵とは斬り合う）
        let n = 0, act = 0;
        for (const u of g.units) if (u.alive) { n++; if (u.target?.alive || u.atk || Math.hypot(u.vel.x, u.vel.z) >= 0.3) act++; }
        //   11/28 23:55 UTC 歴史好き 2347 の600秒★★：「池田の二の備 一」の三人が attack のまま立った（大きい組では四割に届かず見張りを抜けた）→ 三人立てば守りへ
        if (g.order !== 'attack' || n - act < 3) { g._k652IdleT = 0; continue; }
        g._k652IdleT = (g._k652IdleT || 0) + 2;
        if (g._k652IdleT >= 10) { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g._gfTo = null; g.onArrive = null; g._k652IdleT = 0; if (K03SH && g._fjR) g._sepHold = true; }
      }
    }
    // 続きの段で浅野勢の間引かれた兵が上台所に重なり、共通の散らしの後も押し合えず止まる。
    // 重なった徒歩だけを歩ける同じ曲輪の中へ少しずつ広げ、戦っている兵は動かさない。
    if (!(F._asanoSpreadAt > rt.t)) {
      F._asanoSpreadAt = rt.t + 2;
      for (const g of rt.army.groups) {
        if (!(F.k652m === 'on' && g === F.asano) && !(g.team === 0 && g.name?.startsWith('本多忠勝の備'))) continue;
        if (!live(g) || g.routed) continue;
        const us = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.downed && !u.mounted && !u.perch && !u.climb && !u.atk && !u.target?.alive && (u.qualityAbstract || u.farSim));
        let close = 0, cx = 0, cz = 0;
        for (let i = 0; i < us.length; i++) {
          cx += us[i].pos.x; cz += us[i].pos.z;
          for (let j = 0; j < i; j++) if (dist(us[i].pos, us[j].pos) < 0.5) close++;
        }
        if (us.length >= 4 && close * 2 >= us.length) {
          cx /= us.length; cz /= us.length;
          for (let i = 0; i < us.length; i++) {
            const u = us[i], r = 1.3 * Math.sqrt(i + 0.5), a = i * 2.4;
            const dx = cx + Math.cos(a) * r - u.pos.x, dz = cz + Math.sin(a) * r - u.pos.z;
            const d = Math.hypot(dx, dz), k = d > 0.6 ? 0.6 / d : 1;
            const x = u.pos.x + dx * k, z = u.pos.z + dz * k, y = rt.world.heightAt(x, z);
            if (rt.world.walkable?.(x, z) === false || Math.abs(y - u.pos.y) > 0.7 || rt.army.wallBetween(u.pos, -1, { x, y, z })) continue;
            u.pos.set(x, y, z); u._farWant = null;
          }
        }
      }
    }
    tickTabas(rt, dt);
    F.k03s?.tick?.(dt);
    // 11/22 クラウド岐阜城の持ち主（K582・--mobile act bot 241秒「行き先があるのに20秒動かない兵」3回）：本丸の門の内で城方の侍が
    //   秀信の座 (-5,0) の五m 手前 (-5,-5) に近習と重なって立ち、福島の手の侍も (-16,44) で止まった。小谷（b_odani.js supportTick）と同じく、
    //   本人から十四m より遠く、敵が八m 内にいない兵が行き先へ三m 以上残して十四秒動かなければ、行き先の向き（塞がれていれば横）へ一m 寄せる。兵は足さない
    if (!(F._usAt > rt.t)) {
      F._usAt = rt.t + 2;
      const A = rt.army, W = rt.world;
      for (const u of A.units) {
        if (!u.alive || u.isPlayer || u.mounted || u.perch || u.gone || u.fleeing || u.atk || u.qualityAbstract || u.farSim || (u.target?.alive && !u.target.fleeing)) { u._usT = 0; continue; }
        const mt = u.moveTo;
        if (!mt || Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z) < 3 || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 14) { u._usT = 0; continue; }
        const lp = u._usP || (u._usP = { x: u.pos.x, z: u.pos.z });
        if (Math.hypot(u.pos.x - lp.x, u.pos.z - lp.z) > .6) { lp.x = u.pos.x; lp.z = u.pos.z; u._usT = 0; continue; }
        u._usT = (u._usT || 0) + 2;
        if (u._usT < 14 || A.nearestEnemy(u, 8, (o) => !o.fleeing)) continue;
        const L = Math.hypot(mt.x - u.pos.x, mt.z - u.pos.z), fx = (mt.x - u.pos.x) / L, fz = (mt.z - u.pos.z) / L;
        const y0 = u.pos.y, side = (u.id || 0) % 2 ? 1 : -1;
        for (const [dx, dz] of [[fx, fz], [-fz * side, fx * side], [fz * side, -fx * side]]) {
          const x = u.pos.x + dx, z = u.pos.z + dz, y = W.heightAt(x, z);
          if (Math.abs(y - y0) > .7 || A.wallBetween(u.pos, -1, { x, y, z })) continue;
          u.pos.set(x, y, z); lp.x = x; lp.z = z; u._usT = 6; break;
        }
      }
    }
    // 11/14 クラウドせ：百曲りの中腹（③・x≈-100）で新手・百々の隊・山道の伏兵に三方から囲まれ、一太刀三〜四割の床の傷を続けて受けて
    //   127〜293秒で倒れていた（act bot 二回）。高遠と同じく、三人以上に囲まれて命が六割を切ったら近くの味方の組を二つまで駆けつけさせ、
    //   四割を切った間は本人へ同時に打ち込むのを一人までにする（味方の大軍の中の一人。字は出さず組頭の声だけ）。
    // 11/18 クラウド kaito2 持ち主：それでも act bot 三回に一回、③の始め（72秒）から山道の伏兵の足軽三太刀（二割ずつ）と百々の侍の背の一太刀で98秒に倒れた。
    //   ③の坂は驚かす場で、討ち死にの場は④⑤の城門（忍城 chikara.js と同じく段を限った命の下限。一割二分までは削る）
    // 11/18 クラウド kaito2（持ち主 08:20）：段が④に変わった直後、中腹の砦 (-85,-11) に残る百々の侍に背と横から続けて斬られ150秒で倒れた（act bot）。
    //   ④の討ち死にの場は二の丸の櫓門の前なので、中腹（x<-76）にいる間は③と同じ下限を保つ
    // 11/29 00:05 UTC クラウド岐阜城（歴史好き 2354 の667秒・20:36 の act 634秒と二度目）：勝った後の続きの段「七曲りの坂」で、本人が坂の城兵を麓の居館 (-128,-12) まで追い、
    //   新手の坂の城兵の足軽四太刀（三割足らずずつ）を六秒で受けて倒れ、勝った戦が〔失〕になった。続きの段は勝ちの後の場なので、③と同じ下限を保つ（敵の数と強さは同じ）
    // 12/26 10:25 UTC クラウド岐阜城（act bot --mobile 1011 の217秒〔倒〕：③の下限で命一割四分のまま二の丸の櫓門の前 (-69,-4) まで押し込まれ、
    //   ④に変わった一コマで下限が外れ（x≥-76）、囲む木造の隊に即座に倒された）：③から④に変わって十二秒は、どこに居ても③と同じ下限を保つ（退く間）。?k03g4=0 で前
    // 12/26 11:10 UTC クラウド岐阜城（act bot --mobile 1059 の376秒〔倒〕：④で命一割九分のまま中腹（x<-76）の下限から二の丸の南の外 (-73,-22) へ抜け、
    //   下限が外れて十二秒、背の木造長政の隊と横矢の鉄砲の弾で命0＝1011 と同じ「下限が外れた一コマ後に倒れる」形）：下限の場を出て十五秒は、命が三割に戻るまで同じ下限を保つ（退く間・敵の数と刃は同じ）。?k03fl=0 で前
    const fl0 = (F.step === 3 || (F.step === 4 && (P.pos.x < -76 || (K03G4 && rt.t - F.stepT < 12))) || F.k652m === 'on');
    if (fl0) F._k03flT = rt.t;
    P.hpFloor = fl0 || (K03FL && !F.ending && F.step >= 3 && F._k03flT != null && rt.t - F._k03flT < 15 && P.hp / (P.maxHp || 100) < 0.3) ? 0.12 : 0;
    // 11/18 クラウド kaito2 持ち主（⑥ 30秒の写真の悪い所①）：城下の西の口と居館の西の口で、本人が池田長吉の手・手勢・組の真ん中に埋もれ
    //   （描かずの探り：30秒に本人の3.5m内に味方12人・60秒に2m内に9人）、幟の林で足元の輪しか見えなかった。
    //   ①②の平らな町と口の前では、斬り合っていない味方の徒歩を本人の二m半の外へ退かせる（馬の道譲りと同じ _yield の行き先。押しで飛ばさない）
    if ((F.step === 1 || F.step === 2) && !P.mounted && (F._roomT = (F._roomT || 0) - dt) <= 0) {
      F._roomT = 0.25;
      const A = rt.army, R = 2.6;
      A.forNear(P.pos.x, P.pos.z, R, (o) => {
        if (o === P || !o.alive || o.team !== P.team || o.mounted || o.isStruct || o.downed || o.climb || o.atk || o.swing || Math.abs(o.pos.y - P.pos.y) > 1.5) return;
        const dx = o.pos.x - P.pos.x, dz = o.pos.z - P.pos.z, d = Math.hypot(dx, dz);
        if (d >= R) return;
        const a = d > 0.05 ? Math.atan2(dx, dz) : o.id * 2.39996;
        o._yieldUntil = A.time + 0.6;
        o._yieldX = P.pos.x + Math.sin(a) * (R + 0.6); o._yieldZ = P.pos.z + Math.cos(a) * (R + 0.6);
      });
    }
    if ((F._helpT = (F._helpT || 0) - dt) <= 0) {
      F._helpT = 1.2;
      const pp = P.pos;
      let near = 0, foe = null;
      rt.army.forNear(pp.x, pp.z, 4, (o) => { if (o.alive && o.team !== P.team && !o.fleeing && !o.woundOut && !o.isStruct) { near++; foe = foe || o; } });
      if (rt.world?.def) rt.world.def.playerAtkMax = near >= 2 && P.hp < P.maxHp * 0.9 ? 1 : 2;   // 11/18 い：0.75→0.9（96秒・山道の伏兵に二太刀40ずつで倒れた・act）11/18 れ：0.6→0.75（116秒の倒れ・山道の伏兵と囲み）11/17 クラウド：二人に二太刀40ずつで137秒に倒れた（act）
      if (near >= 2 && P.hp < P.maxHp * 0.95) {   // 11/18 クラウド：共通の K360⑦ で同時の打ち手が三人より絞れなくなり、中腹で二太刀四割ずつで倒れた（act 三回中二回）。囲まれたらすぐ組を呼ぶ
        const gs = rt.army.groups.filter((g) => {
          if (g.team !== P.team || g.isPlayerSquad || g === F.honjin || g.fixed || g.taishoGuard || g.noAI || g._fujinRow || g.routed || !(g.count >= 3) || g._helpPlayer > rt.t || g.units.some((u) => u.isPlayer)) return false;
          const c = g.center(); return Math.hypot(c.x - pp.x, c.z - pp.z) < 40;
        });
        // 12/19 23:10 UTC クラウド岐阜城（せっかち ?fawhy=1 の隊列の崩れの頭「名の無い組 attack・ring・遅れ16〜24m」）：大将の旗本の輪（taisho_guard.js・名無し・noAI）まで
        //   助けに呼ぶと order が attack になり、輪の兵が大将を離れて本人の敵へ走った（持ち場は毎コマ大将の足元へ戻るので遅れに数えられる）。旗本の輪と noAI の隊は呼ばない
        // 11/22 クラウド 岐阜城の持ち主：布陣図の持ち場の備（京極高知の備 一・5人）まで呼ぶと、遠く描きの兵が押し合わず (-173,16) で一点に重なって止まった（act bot 216秒）。布陣の備は持ち場で待つだけ
        gs.sort((x, y) => { const cx = x.center(), cy = y.center(); return Math.hypot(cx.x - pp.x, cx.z - pp.z) - Math.hypot(cy.x - pp.x, cy.z - pp.z); });
        for (const g of gs.slice(0, 2)) { g._helpPlayer = rt.t + 12; g.order = 'attack'; g.focus = foe; g.path = null; g.dest = null; g.onArrive = null; g.seekRange = Math.max(g.seekRange || 0, 30); g.aggro = Math.max(g.aggro || 0, 12); }
        if (gs.length && !F._helpSaid) { F._helpSaid = true; rt.say('組頭', '囲まれておるぞ！　者ども、助けに行け！', 3); }
      }
    }
    // 11/18 21:10 UTC クラウド kaito2 持ち主：⑤で本人が二の丸の口〜上台所の西の口 (-75〜-45) で味方十〜十九人の人垣に埋もれ、すぐ前の旗本へ届かず四十秒討ち取り0（描かずの足跡）。
    //   本人の一歩半内の味方は本人から押しのけられる（本人が肩で人垣を割って前へ出る）
    if (F.step === 5 && !F.ending && P.pos.x > -80 && P.pos.x < -24 && Math.abs(P.pos.z) < 10) {
      // 11/21 クラウド持ち主（重さ）：毎コマ全兵を回さず、本人の一歩半の内だけを近所の表で引く
      rt.army.forNear(P.pos.x, P.pos.z, 1.5, (u) => {
        if (u === P || u.team !== P.team || !u.alive || u.gone || u.isStruct || u.mounted) return;
        const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d = Math.hypot(dx, dz);
        if (d < 1.5 && d > 0.01) { const k = Math.min(1, dt * 3) * (1.5 - d) / d; u.pos.x += dx * k; u.pos.z += dz * k; }
      });
    }
    // 手勢は本人の脇に付いて一緒に走る（AP5）
    if ((F.mineT = (F.mineT || 0) - dt) <= 0) {
      F.mineT = 0.6;
      const g = F.mine, c = live(g) && g.center();
      if (c) {
        // 11/18 夜50-44：本人が口を抜けて先へ出ても、手勢の一人が口の中 (-118,-1.9) に構えて立ち、浅野の手の列が口の外で二十秒止まった（act bot 125秒）。
        //   手勢が口に立ち、本人がその口から五歩より離れた時は、構えずに本人の脇へ寄せる
        const inGate = g.units.some((u) => u.alive && !u.target && [...OTE_PASSAGES, ...INNER_PASSAGES].some(([gx, gz]) => Math.abs(u.pos.x - gx) < 4 && Math.abs(u.pos.z - gz) < 2.8 && Math.hypot(P.pos.x - gx, P.pos.z - gz) > 5));
        // 11/29 05:05 UTC クラウド岐阜城（K582 歴史好き bot 0458 の70秒★★「敵が近いのに手勢[move]12人が棒立ち」）：本人から八歩離れた手勢は、
        //   目の前に敵が居ても本人の脇への行軍のまま止まった。口に立つ時の外は、手勢の十二歩内に敵が居ればその場で槍を構えて掛かる
        const foeAt = !inGate && rt.army.nearestEnemy(g.units.find((u) => u.alive && !u.gone) || P, 12);
        if (foeAt && dist(c, P.pos) <= 30) { g.order = 'attack'; g.seekRange = 14; g.anchor = { x: c.x, z: c.z }; }
        else if (dist(c, P.pos) > 8 || inGate) {
          // 門や柵の脇では本人の横の行き先が壁の向こうに入り、手勢が柵に塞がれる。
          const x = P.pos.x - 2, z = P.pos.z + 2.5;
          const side = { x, y: height(x, z), z };
          g.order = 'move';
          g.dest = rt.world.walkable?.(x, z) === false || rt.army.wallBetween(P.pos, -1, side) ? { x: P.pos.x, z: P.pos.z } : { x, z };
          g.speed = dist(c, P.pos) > 20 ? 5.2 : 3.9;
        }   // 11/18 クラウド（③塊）：⑤の坂で手勢が本人から45m後れ、本人の30m内の味方20・敵39になった。離れた間だけ駆け足で追い付く
        else { g.order = 'attack'; g.seekRange = 14; g.anchor = { x: P.pos.x, z: P.pos.z }; }
      }
    }
    // 味方の隊は自分と同じ速さで次の持ち場へ（物差し一-5・九-4）：遠くて近くに敵がいない間は、隊のまま道の曲がり角を一つずつ駆ける
    //   （まっすぐ斜面を突っ切ると、居館の奥の口や上台所の石垣の下に詰まって二の丸へ来なかった）
    if (K0102YO && F.step >= 3) sideGuard(rt, K0102YO_SG);   // 深手で囲まれる・撃たれ続ける時（ほかの城攻めと同じ共通の守り。敵は弱めない・兵は足さない）
    if ((F.hurryT = (F.hurryT || 0) - dt) <= 0) {
      F.hurryT = 1;
      for (const g of [F.naga, F.asano, F.hito, F.fuku]) {
        const to = g && g._gfTo;
        if (!to || !live(g)) continue;
        // 01/02 立身（競4-2c・act bot で⑤の本人が上台所で一人になり 15 本中 3 本倒れた）：味方を本人の横へ寄せる共通の下知（sideGuard）の持ち場を、
        //   この手が毎秒 次の曲輪へ書き戻して一秒で消していた。寄せの間（〜十二秒）は書き戻さない。?k0102yo=0 で前
        if (K0102YO && g._sgUntil > rt.t && F.step >= 3 && !(g === F.fuku && F.step < 5)) {
          if (g._gfGo) { g._gfGo = false; [g.formation, g.width] = g._gfForm; g.speed = 5.2; }
          continue;
        }
        const c = g.center(g._centerProbe), d = dist(c, to);
        c.y = rt.world.heightAt(c.x, c.z);
        // 福島勢は第五段の下知まで門下で待つ。攻撃不能なのに攻撃号令を
        // 残さず、待機点へ寄せてから構える。第五段の go で再び攻撃へ移る。
        const waiting = g === F.fuku && F.step < 5 && g.peaceful;
        const arriveR = waiting ? 3 : 9;
        // 縦隊の後列は門下より南に残る。中心が三歩へ入るのを待つと、
        // 到着した隊を八秒ごとに後ろへ戻して七曲りを登り直させてしまう。
        const waitingArrived = waiting && dist(g.anchor, to) < 2
          && !rt.army.wallBetween(g.anchor, -1, to) && rt.army.groupArrived(g);
        if (waiting && (to.arrived || waitingArrived || d < arriveR && !rt.army.wallBetween(c, -1, to))) {
          to.arrived = true;
          if (g._gfGo) { [g.formation, g.width] = g._gfForm; g._gfGo = false; }
          g.order = 'hold'; g.seekRange = 0; g.speed = 3.8;
          g.anchor.x = to.x; g.anchor.z = to.z;
          g.dest = null; g.onArrive = null;
          continue;
        }
        // 塀の向こう・上の曲輪の兵を接敵と数えると、口の手前で横陣へ戻って道を塞ぐ。
        // 一度だけ近傍を調べ、三つの間合いの判定に使い回す。
        let enemyD = Infinity;
        rt.army.forNear(c.x, c.z, 7, (o) => {
          if (!o.alive || o.team !== 1 || !fighting(o) || o.group?._fallen || o.group?.order === 'retreat' || Math.abs(o.pos.y - c.y) >= 3) return;
          const od = dist(o.pos, c);
          if (od < 7 && od < enemyD && !rt.army.wallBetween(c, -1, o.pos)) enemyD = od;
        });
        const near = (r) => !waiting && enemyD < r;
        const approachOpen = !rt.army.wallBetween(c, -1, to);
        // 縦隊の中心は先頭より後ろに残る。兵が持ち場へ着いた列を
        // 中心の距離だけで組み直すと、八秒ごとに後ろへ戻され続ける。
        if (g._gfGo && dist(g.anchor, to) < 2 && !rt.army.wallBetween(g.anchor, -1, to)
          && rt.army.groupArrived(g)) to.arrived = true;
        //   退いていく城方（崩れた段の残り）は数えない（それを「近くの敵」と数え、浅野勢が百曲りの砦の柵の外 x=−107 に⑤の間ずっと止まった）
        // 駆ける間は縦の列（幅 9 の横陣のままでは、居館の奥の口（幅 5m）に詰まった）
        // 斬り合いのまま柵の内に止まった隊（浅野勢が中腹の砦の柵の内 x=−99 で二の丸の段の間ずっと止まった）は、八秒動かなければ列に戻して角を辿らせる
        const L = g._gfLast || (g._gfLast = { x: c.x, z: c.z, t: rt.t });
        if (dist(c, L) > 2) { L.x = c.x; L.z = c.z; L.t = rt.t; }
        // 行軍中も監視する。要だけが角の先へ進み、兵が前の口に残った時は実際の列から道を取り直す。
        const needsMarch = !to.arrived && (d >= arriveR || !approachOpen);
        const stuck = needsMarch && rt.t - L.t > 8 && !near(3);
        if (stuck) L.t = rt.t;
        if (needsMarch && ((!g._gfGo && !near(7)) || stuck)) {
          if (!g._gfGo) g._gfForm = [g.formation, g.width];
          g._gfGo = true; g.formation = 'column'; g.width = 3;
          // 攻撃の持ち場は次の曲輪にある。そこから逆向きに行軍させず、今いる兵の所から出発する。
          g.anchor.x = c.x; g.anchor.z = c.z;
          // 11/21 クラウド（持ち主）：行軍の列が居館の口で詰まった時は、中心でなく先頭（行き先に一番近い兵）から出直す。
          //   中心へ戻すと口の手前に列の要が戻り、口の中の兵が立ったまま後ろを塞いで二十秒止まった（act bot 3本中2本・130秒）
          if (g._gfGo && stuck) {
            let hd = Infinity;
            for (const o of g.units) if (o.alive && !o.gone && !o.fleeing) { const od = dist(o.pos, to); if (od < hd && Math.abs(rt.world.heightAt(o.pos.x, o.pos.z) - c.y) < 4) { hd = od; g.anchor.x = o.pos.x; g.anchor.z = o.pos.z; } }
          }
          g._gfMarchAnchor = g.anchor;
          g.order = 'move'; g.speed = 4.4; g.dest = { x: c.x, z: c.z };
        }
        // 11/19 クラウド k365-cloud-09（230秒 874×402：⑤本丸の門の通路に本人ひとり。描かずで池田長吉・浅野・一柳の手が本人の二十八〜三十一歩後ろ）：
        //   行軍中に本人から二十歩より遅れた隊は駆けて追いつく（道は同じ角を辿る）
        if (g._gfGo && F.step >= 3 && !waiting) g.speed = dist(c, P.pos) > 20 ? 5.4 : 4.4;
        if (g._gfGo && !waiting && (to.arrived || d < arriveR && approachOpen || near(5))) { g._gfGo = false; [g.formation, g.width] = g._gfForm; g.speed = 3.8; g.order = 'attack'; g.anchor = { x: to.x, z: to.z }; g.seekRange = to.seek; g.onArrive = null; }
        else if (g._gfGo) {
          // 列の要が角を辿り、各兵は moveWay で追う。先頭の交代で行き先を前後させない。
          // 長引いた段の下知で持ち場が替わっても、接敵までは進んだ所から行軍を保つ。
          g.anchor = g._gfMarchAnchor; g.order = 'move';
          const head = g.anchor;
          // 福島勢は南の七曲りの尾根から来る（百曲りの道から遠い間は、道の角へ寄らずに二の丸の東の口へまっすぐ）
          if (g === F.fuku && head.z > 10) { g.dest.x = to.x; g.dest.z = to.z; } else wayNext(head, to, g.dest);
        }
        // 12/19 クラウド岐阜城：行軍の途中で敵に触れて attack へ戻ると、持ち場が一息に次の曲輪（to）へ飛び、兵の真ん中が三十〜七十五 m 後ろに残った
        //   （せっかち bot --mobile の隊列の崩れ 856〜1743 組×秒の上位・池田長吉の手）。attack の間は持ち場を兵の真ん中から十五 m 先までに留め、毎秒寄せる（塀の向こうへは寄せない）
        else if (K03S15 && !waiting && g.order === 'attack' && !to.arrived) {
          let ax = to.x, az = to.z;
          // 12/19 15:50 UTC クラウド岐阜城：十五 m 先では兵の遅れがいつも十五 m 前後になり、隊列の見張り（formation_audit の遅れ六 m）で崩れに数えられ続けた
          //   （せっかち 1527 の池田長吉の手 277 組×秒）。先は五 m（歩き続けつつ隊の形のまま寄せる）。?k03s15=15 で前
          const LEAD = typeof location !== 'undefined' && /[?&]k03s15=15\b/.test(location.search) ? 15 : 5;
          if (d > LEAD) { const k = LEAD / d; const q = { x: c.x + (to.x - c.x) * k, y: c.y, z: c.z + (to.z - c.z) * k }; if (!rt.army.wallBetween(c, -1, q)) { ax = q.x; az = q.z; } }
          if (g.anchor.x !== ax || g.anchor.z !== az) g.anchor = { x: ax, z: az };
        }
      }
    }
    if ((F.scanT = (F.scanT || 0) - dt) > 0) return;
    F.scanT = 0.25;
    // 11/18 クラウド kaito2 持ち主：⑤で本人が上台所を抜ける前に、先に着いた池田・浅野・一柳の手が旗本を討ち尽くし、本人は旗本と一太刀も交えず降伏になった
    //   （act bot 3回とも⑤の討ち取り0〜1・journey「目標の相手に会わずに勝つ」）。本人が門の二十歩内に来るまで、旗本は味方の手に固く持ちこたえる
    //   描かずの数え：旗本18人は③④の間に南の門下の福島勢・横矢に削られ、⑤の始めに3〜5人しか残っていなかった。⑤より前は旗本を討たせない
    // 12/12 11時 クラウド岐阜城（act bot --mobile 1055 の448秒〔失〕：⑤で上台所の布陣の備 一・二の鉄砲と足軽に十m 内から撃たれ・突かれ、
    //   鉄砲の傷だけで 633・六十m 内の敵の鉄砲弓が平均 31.8（達成の回は 18））：④⑤の間、上台所の布陣の備（織田秀信の上台所の備 一・二…）の本人に当たる刃と弾だけ六割に
    //   （味方との斬り合い・数・持ち場は変えない・共通の dmgMultPlayer は弾にも効く army_ranged.js）。?k03dai=0 で前
    if (K03DAI && (F.step === 4 || F.step === 5) && !F.ending) for (const g of rt.army.groups) {
      const r = g._fjR;
      if (g.team !== 1 || !r || g._fjGo || !(g.name || '').startsWith('織田秀信の上台所の備') || !live(g)) continue;
      const m = (g.dmgMult ?? 1) * 0.6;
      if (!(g.dmgMultPlayer <= m)) g.dmgMultPlayer = m;
    }
    if (F.step <= 5 && !F.ending && live(F.pre[5])) {
      const g5 = F.pre[5];
      if (g5._k03Def == null) g5._k03Def = g5.defMult || 1;
      // 11/18 21:05 UTC クラウド kaito2 持ち主：描かずの足跡で⑤の本人が上台所の西の口 (-47,1) で味方十〜十九人の人垣に埋もれ、門の二十歩内へ入れないまま
      //   旗本も味方の手に固く（×3）、にらみ合いで⑤が百三十〜百八十秒続いた。⑤の始めから六十秒過ぎたら固さを解く
      // 11/18 23:10 UTC クラウド kaito2 持ち主：act bot（2301）で⑤の本人の討ち取り0＝本人が門の二十歩内へ着くと固さが解け、味方の手が旗本を先に討ち尽くした。①②と同じく本人が三人討つまで固く保つ（六十秒まで）
      const hold5 = k03Hold5(F, rt, P);
      g5.defMult = F.step < 5 ? g5._k03Def * 8 : hold5 || (dist(P.pos, DAI) > 20 || !(F.pkStep === 5 && F.pk >= 3)) && rt.t - F.stepT < 60 ? g5._k03Def * 3 : g5._k03Def;
      const tn5 = hold5 ? 0.25 : null;
      if (g5._k03TN5 !== tn5) { g5._k03TN5 = tn5; for (const u of g5.units) if (u.alive) u.takeNonPlayer = tn5; }
      // 12/05 20:20 UTC クラウド岐阜城（せっかち bot --mobile 2005 の二本とも⑤の本人の討ち取り0・描かずの足跡）：⑤の始めに旗本二十人が門の前から
      //   十七m 出て本人を包み、六秒で命100→54。本人は避けて下がり治しては戻るを九十秒くり返し、一人も討てずに押し包みで明けた。
      //   本人が⑤で三人討つまで（段の始めから六十秒まで）旗本の刃は本人に当たる時だけ六割に（味方との斬り合い・数・固さは変えない・共通の dmgMultPlayer）。?k03s5=old で前
      const soft5 = F.step === 5 && !F.ending && !(F.pkStep === 5 && F.pk >= 3) && (rt.t - F.stepT < 60 || hold5) && !/[?&]k03s5=old/.test(globalThis.location?.search || '');
      // 12/27 17:00 UTC クラウド岐阜城（act bot --mobile 1648 の399秒〔倒〕・1651 の307秒〔倒〕・11:00 の 1053 と同じ形）：⑤の六十秒が過ぎると六割が切れ、
      //   命一・五倍の旗本（K03H5）三〜四人に本丸の門の前 (-26,3)・(-31,8) で囲まれ、命100→0 を四十秒（侍の一太刀十〜三十三・横囲・背囲）。
      //   旗本が本人の三・五m 内に三人以上いる間だけ六割を続ける（一人二人との斬り合いは今まで通り・数・命・味方との斬り合いは同じ）。?k03s5k=0 で前
      let ring5 = false;
      if (K03S5K && F.step === 5 && !F.ending && P) { let n = 0; for (const u of g5.units) if (u.alive && Math.abs(u.pos.x - P.pos.x) < 3.5 && Math.abs(u.pos.z - P.pos.z) < 3.5 && ++n >= 3) { ring5 = true; break; } }
      if (soft5 || ring5) g5.dmgMultPlayer = (g5.dmgMult ?? 0.55) * 0.6; else delete g5.dmgMultPlayer;
      // 打ち込みの倍は鉄砲・矢に効かない（def8 でも 18→8 人）。⑤までは旗本を狙いから外す（降伏の締めと同じ noTarget）
      const nt = F.step < 5;
      if (g5._k03NT !== nt) { g5._k03NT = nt; for (const u of g5.units) if (u.alive) { u.noTarget = nt; if (nt) u.target = null; } }
    }
    // 12/27 クラウド岐阜城（K1721 kaito「武将が城攻めの真っ最中に突っ立ってるのおかしいよね」岐阜城 任務4・福島正則）：七曲りを登り切った福島勢は
    //   ③の着きから④の終わりまで peaceful（刃も鉄砲も止め）で本丸の門の南の下 (-19,14) に二十一人が立っていた（⑤の旗本を先に討たせない為）。
    //   ③の着き〜④は鉄砲・弓だけ上台所の備へ放たせる（noEngage で刃は掛けず持ち場は動かさない・本人への刃は無いので dmgMult を〇・五に）。旗本は前から④まで狙いの外、
    //   秀信の近習も④まで狙いの外にする（⑤の下知で解く）。正則の采配の身ぶりは共通の係（K1721 の持ち主）の所。?k03fk4=0 で前
    if (K03FK4 && live(F.fuku) && F.fukuGo && !F.ending) {
      const on = F.step === 4 || (F.step === 3 && F.fuku.order === 'hold');
      if (F.fuku._k03Fk4 !== on) {
        F.fuku._k03Fk4 = on;
        if (on) { F.fuku.peaceful = false; F.fuku.fire = true; F.fuku.aggro = 0; F.fuku.seekRange = 0; F.fuku.dmgMult = 0.5; F.fuku._k03Ne = F.fuku.noEngage; F.fuku.noEngage = true; }
        else { F.fuku.dmgMult = 0.8; F.fuku.noEngage = F.fuku._k03Ne; if (F.step < 5) { F.fuku.peaceful = true; F.fuku.fire = false; } }
      }
      const ntH = F.step < 5;
      if (live(F.hide) && F.hide._k03NT !== ntH) { F.hide._k03NT = ntH; for (const u of F.hide.units) if (u.alive) { u.noTarget = ntH; if (ntH) u.target = null; } }
    }
    // 12/24 00:55 UTC クラウド岐阜城（act bot --mobile 0008 の252秒〔倒〕：③が百十一秒に延び、④に入った直後に百々綱家の隊の弓と
    //   「木造長政の二の丸の南の備 二」の侍に囲まれ命0・傷 侍397）：④の入りの四十秒は、本人が④で二人討つまで、本人の四十歩内の城方の刃と矢玉を
    //   本人に当たる時だけ六割に（味方との斬り合い・数・持ち場は変えない・共通の dmgMultPlayer・⑤の旗本 soft5 と同じ型）。?k03s4e=0 で前
    if (!/[?&]k03s4e=0\b/.test(globalThis.location?.search || '')) {
      // 12/25 17:00 UTC クラウド岐阜城（act bot --mobile 1649 の496秒〔倒〕：⑤に入って七十秒、旗本の和らぎ soft5 が切れた後に「織田秀信の上台所の備 一」の足軽と
      //   旗本の侍に背・横から囲まれ命0・傷 足軽200 侍152＝12/24 0058・12/25 1529 と同じ形）：⑤は本人が三人討つまで、旗本の外の城方（上台所の備ほか）の刃も同じ六割に。?k03s5e=0 で前
      // 12/26 クラウド岐阜城（act bot --mobile 0252 の334秒〔倒〕・0126 と同じ形：④が三人の決まりで延び、入りの四十秒の六割が切れた後の百十四秒に
      //   上台所の備 二・木造長政の隊・二の丸の南の備 一に囲まれ命0）：④の六割は本人が④で二人討つまで、百五十秒（三人の決まりの頭打ち）まで続ける。?k03s4l=0 で前
      const K03S4L = !/[?&]k03s4l=0\b/.test(globalThis.location?.search || '');
      const on5 = K03S5E && F.step === 5 && !F.ending && !(F.pkStep === 5 && F.pk >= 3) && P.alive !== false;
      // 12/27 11:00 UTC クラウド岐阜城（act bot --mobile 1040 の305秒〔倒〕：④の八十一秒・本人の討2で六割が切れ、④の明けは三人の決まり（pkMin 3）のまま守りが残り、
      //   木造長政の隊と名無しの城方に囲まれ命66→0）：④の六割は明けの決まりと同じく本人が④で三人討つまで続ける（百五十秒の頭打ちはそのまま）。?k03s4m=0 で前
      const s4n = K1225PK3 && K03S4M ? 3 : 2;
      const on4 = (F.step === 4 && !F.ending && rt.t - F.stepT < (K03S4L ? 150 : 40) && !(F.pkAnyStep === 4 && F.pkAny >= s4n) && P.alive !== false) || on5;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g === F.pre[5]) continue;
        const c = on4 && live(g) ? g.center() : null;
        //   ⑤は組の真ん中が遠くても、伸びた先の兵が本人を囲む（1655：上台所の備 二が二の丸の口 (-80) まで出て二十秒で命100→0）。⑤は旗本の外の城方の全部を四割に
        const want = !!c && (on5 || dist(c, P.pos) < 40);
        if (want && !g._k03S4E) {
          const m = Math.min(g.dmgMultPlayer ?? 9, (g.dmgMult ?? 1) * (on5 ? 0.4 : 0.6));
          g._k03S4E = true; g._k03S4Eo = g.dmgMultPlayer; g._k03S4Ev = m; g.dmgMultPlayer = m;
        } else if (want && on5 && g.dmgMultPlayer === g._k03S4Ev && g._k03S4Ev > (g.dmgMult ?? 1) * 0.4) {
          g._k03S4Ev = g.dmgMultPlayer = (g.dmgMult ?? 1) * 0.4;   // ④の六割のまま⑤へ持ち越した組も四割へ
        } else if (!want && g._k03S4E) {
          g._k03S4E = false;
          if (g.dmgMultPlayer === g._k03S4Ev) { if (g._k03S4Eo == null) delete g.dmgMultPlayer; else g.dmgMultPlayer = g._k03S4Eo; }
        }
      }
    }
    // 11/18 20:40 UTC クラウド kaito2 持ち主：act bot の段の流れで①総門（27秒）・②居館（79秒）とも本人の討ち取り0。
    //   本人が着く前に池田の手が守りの五割を討ち、本人は一太刀も交えず段が明けた。本人が持ち場の二十歩内に来るまで、①②の守りは味方の手に固く持ちこたえる（⑤の旗本と同じ型）
    for (const [k, g12] of [[1, F.g1], [2, F.pre[2]]]) {
      if (!live(g12)) continue;
      if (g12._k03Def == null) g12._k03Def = g12.defMult || 1;
      // 20:50 UTC：持ち場に着いても池田の手が先に討ち、act bot 3回で①②の本人の討ち取り 0・0・4。着いた後も本人が三人討つか段の始めから六十秒までは固く保つ（本人の刃は defMult に掛からない）
      const pkOk = F.pkStep === k && F.pk >= 3;
      // 12/05 クラウド岐阜城（描かずの足跡）：①の間に居館の足軽が十二歩の敵を追って西の口から塀の外 (-150,0〜15) へ出て、行軍の列・浅野の備に討たれ、②の始めに 23人中15人まで減っていた。
      //   遠い兵の「22m 内の敵へ歩み寄る」（units.js _farApp）が塀の外の敵へも寄せていた。①の間は塀に付いて守る組（wallGuard）にし、塀の内で待たせる（②で外す）
      //   近い兵の頭（army_think.js）も持ち場の aggro 12 で塀の外の敵へ寄るので、①の間は四歩に絞る
      if (k === 2) { g12.wallGuard = F.step < 2; if (g12._k03Ag == null) g12._k03Ag = g12.aggro; g12.aggro = F.step < 2 ? 4 : g12._k03Ag; }
      // 12/05 09:10 UTC クラウド岐阜城（act・せっかち bot --mobile 0839 の三本とも②居館が十〜三十一秒で明け本人の討ち取り0）：固さは②の段の間だけで、①の間（段の前）は
      //   ①の津田の衆を追った池田の手が居館の口の百々の手勢を先に削っていた。⑤の旗本と同じく、段より前は固く保つ
      g12.defMult = F.step < k && !F.ending ? g12._k03Def * 8
        : F.step === k && !F.ending && (dist(P.pos, STEP_AT[k]) > 20 || !pkOk) && rt.t - F.stepT < 60 ? g12._k03Def * 3 : g12._k03Def;
      // 打ち込みの倍は鉄砲・矢に効かない（act bot 0851 の二本でまだ②が十六・二十秒）。②の手勢は①の間、味方の狙いから外す（⑤の旗本と同じ noTarget）
      // 12/23 03 UTC クラウド岐阜城（act bot --mobile 0313 の128秒〔倒〕：②居館の門で百々綱家の手勢の侍に横・背から一太刀24ずつ囲まれ、十七秒で命68→0。
      //   固く保つ（×3・崩れない）間は相手が減らず、本人だけが削られた）：②の固い間は手勢の刃を本人に当たる時だけ六割に（⑤の旗本 soft5 と同じ型・味方との斬り合い・数・固さは変えない）。?k03s2=old で前
      if (k === 2) {
        // 12/27 23 UTC クラウド岐阜城（act bot 1659 の112秒〔倒〕：本人が②で三人討ち pkOk で五割が切れた後、残る百々綱家の手勢三〜四人に居館の門で囲まれ
        //   一太刀49〜65で命が尽きた＝⑤の旗本 K03S5K と同じ形）：②の間は手勢が本人の三・五m 内に三人以上いる間だけ五割を続ける（一人二人との斬り合いは今まで通り）。?k03s2k=0 で前
        let ring2 = false;
        if (K03S2K && F.step === 2 && !F.ending && P) { let n = 0; for (const u of g12.units) if (u.alive && Math.abs(u.pos.x - P.pos.x) < 3.5 && Math.abs(u.pos.z - P.pos.z) < 3.5 && ++n >= 3) { ring2 = true; break; } }
        const soft2 = (ring2 || (F.step === 2 && !F.ending && !pkOk && rt.t - F.stepT < 60)) && !/[?&]k03s2=old/.test(globalThis.location?.search || '');
        if (soft2) g12.dmgMultPlayer = (g12.dmgMult ?? 1) * (K03S2B_OLD ? 0.6 : 0.5); else if (g12._k03S2) delete g12.dmgMultPlayer;
        g12._k03S2 = soft2;
      }
      if (k === 2) { const nt = F.step < 2 && !F.ending; if (g12._k03NT !== nt) { g12._k03NT = nt; for (const u of g12.units) if (u.alive && !u.mustLive && !u.invuln) { u.noTarget = nt; if (nt) u.target = null; } } }
    }
    // 12/05 10:00 UTC クラウド岐阜城（act・せっかち bot --mobile 0948 の二本とも②居館が二十六〜二十八秒で明け本人の討ち取り0）：defMult は刃にしか効かず、
    //   味方の鉄砲・矢が居館の百々の手勢を先に削った（0936 は③中腹の砦・④二の丸でも本人の討ち取り0）。②〜④の段の守りは、本人が印の二十歩内で二人討つまで
    //   （段の始めから②は四十五秒・③④は三十秒まで。③④を四十五秒＋刃×3 にすると③が八十七秒に延びた）本人でない者の傷を四分の一に（共通の u.takeNonPlayer・矢玉にも効く）
    // 12/05 10:40 UTC クラウド岐阜城（act bot で①総門の本人の討ち取り0の回が二本残った）：①津田の衆にも同じ手（四十五秒まで）
    for (const [k, gs] of [[1, F.g1], [2, F.pre[2]], [3, F.pre[3]], [4, F.pre[4]]]) {
      if (!live(gs)) continue;
      // 12/05 16:10 UTC クラウド岐阜城（act bot --mobile 1600-2 の①が二十秒余りで明け本人の討ち取り0・描かずの足跡で①の始めに津田の衆 26人中20人）：
      //   行軍の間（段0）に先の列が総門の守りを削っていた。①の津田の衆は段の前も本人でない者の傷を四分の一に（②は上の noTarget で守る）
      const tn = k === 1 && F.step < 1 && !F.ending && !gs._fallen ? 0.25 : F.step === k && !F.ending && !gs._fallen && (dist(P.pos, STEP_AT[k]) > 20 || !(F.pkStep === k && F.pk >= 2)) && rt.t - F.stepT < (k <= 2 || k === 4 ? 45 : 30) ? 0.25 : null;   // 12/05 12:20 UTC：④も四十五秒（act 1211-3 の④で本人の討ち取り0）
      if (gs._k03TN !== tn) { gs._k03TN = tn; for (const u of gs.units) if (u.alive) u.takeNonPlayer = tn; }
      // 12/05 11:05 UTC（act 1048：①の津田の衆が本人の着く前に士気で崩れ（routed）、本人の討ち取り0で明けた）：手を和らげる間は崩れない
      if (gs._k03NR0 === undefined) gs._k03NR0 = !!gs.noRout;
      gs.noRout = tn != null || gs._k03NR0;
    }
    // 12/12 06:40 UTC クラウド岐阜城（act・せっかち bot --mobile 0447〜0523 の八本とも①総門の本人の討ち取り0・描かずの足跡 s1trace）：
    //   本人が総門に着いた時、三十歩内の味方が百五十〜百八十人にのぼり、四分の一の傷でも津田の衆を三秒で五人ずつ討ち、
    //   討てる守りが尽きて①が明けた（本人が間に合えば討ち取り2・遅れれば0）。①の間、本人がまだ一人も討たず、討てる守りが八人以下に減ったら、
    //   その八人は本人でない者の傷を三分（0.03）に（段の和らぎの四十五秒の内だけ・それを過ぎれば上の手で元へ戻る）。?k03s1=old で前
    // 12/12 06:50 UTC：act 0631 で②居館も二十五秒・討0で明けた（同じ型）。②〜④の段の守りにも同じ手
    const gk = [null, F.g1, F.pre[2], F.pre[3], F.pre[4]][F.step];
    // 12/12 08:20 UTC クラウド岐阜城（act bot 0807：①が四十八秒・本人の討ち取り0）：上の手は段の和らぎ（四十五秒）が切れると外れ、
    //   本人が総門に着く頃に味方が残りを討ち尽くしていた。本人がまだ一人も討っていない間は、段の始めから六十秒（明けの pkT と同じ）まで・
    //   討てる守りが十人以下から掛け、切れたら元へ戻す。?k03s3=old で前
    const s3 = !K03S3OLD;
    // 12/12 17:50 UTC クラウド岐阜城（act bot --mobile 1737：①が段の始めから二十六秒・本人の討ち取り0で明けた＝十人以下から掛けても、
    //   本人が総門に着く前に味方の百五十人余りが残りを討ち尽くす）：①だけ十六人以下から掛ける。?k03s4=old で前
    // 12/23 23:45 UTC クラウド岐阜城（act bot --mobile 2337：②居館が六十三秒・④二の丸が八十秒で、どちらも本人の討ち取り0で明けた＝kaito 12/06「任務は本人がやらないと進まない」に反す）：
    //   六十秒で守りの残りの和らぎが切れ、味方が残りを討ち尽くすか、六十〜七十五秒の刻限で明けていた。本人の三十歩内に討てる守りが居る間は、
    //   本人が一人討つまで和らぎを続け、刻限で明けない（百五十秒で頭打ち・押し包みの lostOk はそのまま）。?k1223pk=0 で前
    // 12/25 06:55 UTC クラウド岐阜城（K1497 kaito 12/25「達成しやすすぎると離れる・一段ごとに本人が骨を折る量を」・act bot --mobile 0638：①〜④の本人の討ちが 3・2・3・1 で各一分ほどで明けた）：
    //   ①〜④は本人が三人討つまで（前は一人）守りの和らぎを続け刻限で明けない（百五十秒で頭打ち・押し包みの lostOk はそのまま）。?k1225pk3=0 で前
    const pkMin = K1225PK3 ? 3 : 1;
    const pkNeed = K1223PK && F.step >= 1 && F.step <= 4 && !F.ending && live(gk) && !gk._fallen && !(F.pkAnyStep === F.step && F.pkAny >= pkMin) && rt.t - F.stepT < 150
      && gk.units.some((u) => u.alive && !u.gone && !u.invuln && !u.mustLive && fighting(u) && !u.surrender && dist(u.pos, P.pos) < 30);
    // 12/25 08:30 UTC クラウド岐阜城（12/25 07:45 の【未】①で本人の討0〜1のまま明ける回＝本人が総門に着く前に味方が三十歩内の守りを討ち尽くし pkNeed が外れる）：
    //   ①〜④は本人が三人討つまで、守りが本人から遠くても和らぎを百五十秒まで続け（味方に討ち尽くさせない）、本人の三十歩内に守りが居る間は①②も明けない（前は③④だけ）。持ち場の守りを二人討てば明ける道も三人に。?k1225pk4=0 で前
    const pk4 = K1225PK4 && K1225PK3 && F.step <= 4 && F.step >= 1 && !F.ending && live(gk) && !gk._fallen && !(F.pkAnyStep === F.step && F.pkAny >= pkMin) && rt.t - F.stepT < 150;
    const keepT = s3 ? (pkNeed || pk4 ? 150 : 60) : 1e9, keepN = s3 ? (F.step === 1 && !K03S4OLD ? 16 : 10) : 8;
    const s1on = F.step >= 1 && F.step <= 4 && !F.ending && !K03S1OLD && gk && (s3 ? !gk._fallen && rt.t - F.stepT < keepT : gk._k03TN === 0.25) && !(K1225PK3 ? F.pkAnyStep === F.step && F.pkAny >= 3 : F.pkStep === F.step && F.pk >= 1);
    if (s1on) {
      const ka = gk.units.filter((u) => u.alive && !u.gone && !u.invuln && !u.mustLive);
      if (ka.length <= keepN) { for (const u of ka) u.takeNonPlayer = 0.03; gk._k03S1 = true; }
    }
    if (s3) for (const g0 of [F.g1, F.pre[2], F.pre[3], F.pre[4]]) if (g0 && g0._k03S1 && !(s1on && g0 === gk)) {
      g0._k03S1 = false; for (const u of g0.units) if (u.alive && u.takeNonPlayer === 0.03) u.takeNonPlayer = g0._k03TN ?? null;
    }
    // 12/05 12:15 UTC クラウド岐阜城（act bot --mobile 1203・1203-2 の④で本人の討ち取り0・描かずの足跡 _gifu_s2trace）：④で本人が櫓門の前へ寄るたび
    //   城方30〜40に包まれて下がり、味方の三十歩内は46→14に細った（池田・浅野・一柳の手が門の前の本人の脇に残らない）。
    //   ④の間、本人が櫓門の三十歩内に居れば、三隊の持ち場を三秒ごとに本人の三歩後ろへ寄せる（隊の中心が本人から十二歩より離れた時だけ）
    if (F.step === 4 && !F.next && !F.ending && rt.t - F.stepT >= 8 && dist(P.pos, NI) < 30 && (F.k03SideT = (F.k03SideT || 0) - dt) <= 0) {
      F.k03SideT = 3;
      for (const a of [F.naga, F.asano, F.hito]) {
        if (!live(a) || a.order === 'retreat') continue;
        const c = a.center();
        if (dist(c, P.pos) <= 12) continue;
        const q = { x: P.pos.x - 3, z: P.pos.z };
        a.order = 'attack'; a.anchor = q; a.seekRange = 25; a._gfTo = { x: q.x, z: q.z, seek: 25 }; a.onArrive = null;
      }
    }
    // 11/18 17:50 UTC クラウド kaito2 持ち主：act bot「ちょっと簡単すぎる・もっと強い奴と斬り合いたい」（受けた傷 足軽20・侍0、6分で31人）。
    //   ④木造長政の隊・⑤秀信の旗本の侍は、本人が二十五歩内に居る間、本人へ打ちかかる。足軽・鉄砲は味方と斬り合う。本人の命が半分を切ったら放す（山崎の溝尾と同じ型）
    if ((F.duelT = (F.duelT || 0) - dt) <= 0) {
      F.duelT = 0.5;
      // 20:40 UTC：①津田・②百々の手勢の侍も本人へ打ちかかる（段の始めに本人の討ち取り0だった）
      // 12/05 05:50 UTC クラウド岐阜城（act bot 0536「簡単すぎる」・60m 内の敵の鉄砲弓 3.4 のうち本人を狙う 0.5・狙い無し62）：
      //   ③百々綱家の隊の侍も本人へ打ちかかる。
      const DG = { 1: F.g1, 2: F.pre[2], 3: F.pre[3], 4: F.pre[4], 5: F.pre[5] };
      const g = !F.ending ? DG[F.step] || null : null;
      const on = P.alive && P.hp >= P.maxHp * 0.5;
      for (const k of [1, 2, 3, 4, 5]) for (const u of (live(DG[k]) && DG[k].units) || []) {
        if (!u.alive || u.fleeing || u.woundOut || u.noTarget) continue;
        if (u.type !== 'samurai') continue;
        // 11/19 04:50 UTC クラウド kaito2 持ち主：act bot（0448）「簡単すぎる・もっと強い奴と斬り合いたい」受けた傷 侍0（打ちかかる侍の振りが本人の軽い突きの連打で毎回止まる）。
        //   打ちかかる侍は本人の軽い突きでは振りを止めない（根白坂・紀州と同じ共通の u.poiseVsP。数と強さは変えない）
        u.poiseVsP = true;
        if (on && DG[k] === g && dist(u.pos, P.pos) < 25) { if (u.target !== P) { u.target = P; u.atk = null; u.aiT = Math.min(u.aiT || 0, 0.3); } }
        else if (u.target === P && (!on || DG[k] !== g)) { u.target = null; u.aiT = 0; }
      }
      //   城方の鉄砲・弓で本人より二歩上に立ち、狙いの無い者は、射程の内の本人を撃つ（同時に四人まで。命が半分を切ったら放す）
      let nAim = 0;
      for (const u of rt.army.units) {
        if (!u._k03Aim) continue;
        if (!on || F.ending || !u.alive || u.fleeing || u.target !== P || dist(u.pos, P.pos) > (u.range || 0)) { if (u.target === P) { u.target = null; u.aiT = 0; } u._k03Aim = false; } else nAim++;
      }
      if (on && !F.ending && nAim < 4) for (const u of rt.army.units) {
        if (nAim >= 4) break;
        if (!u.alive || u.team === P.team || u.fleeing || u.noTarget || u.woundOut || !(u.type === 'gun' || u.type === 'bow') || u.target?.alive || !u.range) continue;
        if (u.pos.y < P.pos.y + 2 || u.group?.fire === false || u.group?.hidden || u.group?.ambush) continue;
        if (dist(u.pos, P.pos) > u.range * 0.8) continue;
        u.target = P; u.aiT = Math.min(u.aiT || 0, 0.3); u._k03Aim = true; nAim++;
      }
    }
    // 登り切った知らせは秒数だけで出さず、沢瀉の隊が実際に南の門下へ着いてから。
    if (F.step === 4 && !F.fukuArrived && rt.t - F.stepT >= 8 && live(F.fuku) && dist(F.fuku.center(), { x: -19, z: 13 }) < 12) {
      F.fukuArrived = true;
      rt.say('池田の侍', '右手に沢瀉の旗！　福島勢が七曲りを登り切って、本丸の門の下へ上がって来た', 3.4);
    }
    const left = STEP_T[F.step] - (rt.t - F.stepT);
    // 退いた城方は遠く離れたら去らせる（本物の兵の枠を空ける）
    if ((F.gcT = (F.gcT || 0) - dt) <= 0) {
      F.gcT = 1;
      for (const g of F.foes) for (const u of g.units) if (u.alive && !u.gone && (u.fleeing || g.order === 'retreat') && dist(u.pos, P.pos) > 45) rt.army.despawn(u);
      // 11/28 クラウド 岐阜城の持ち主（K582・台帳 3770①）：道の始めの行軍の列（march_open.js の飾りの列・_gfGo 無し）は
      //   居館の西門 (-142,0) の塀の外で二十秒前後止まっていた（229〜281秒）。本人が居館より奥（③より後）へ進んだら、
      //   本人の後ろ（西へ二十五歩より奥）で四十歩より離れた列の兵は外す（カメラの後ろ・本物の兵の枠も空く。鳶ヶ巣・天王寺砦と同じ手）
      { const mg = F.marchG;
        if (mg && F.step >= 3 && !F._mgOff) {
          let left = 0;
          for (const u of mg.units || []) {
            if (!u.alive || u.gone) continue;
            if (u.pos.x < P.pos.x - 25 && dist(u.pos, P.pos) > 40) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } else left++;
          }
          if (!left) F._mgOff = true;
        }
      }
      // 11/19 01:55 UTC クラウド kaito2 持ち主：③の中腹の砦が落ちた後も、砦の物見櫓 (-97,3) の上（十m 上）に城方の鉄砲が二人残り、
      //   ④で傷を治しに砦へ下がった本人の真上に二十秒立っていた（描かずの足跡）。砦が落ちたら櫓の守りも撃つのを止めて降り、本人が三十歩離れたら去らせる
      if (F.step >= 4) for (const g of rt.army.groups) {
        if (g.team !== 1 || !/物見櫓の守り/.test(g.name || '')) continue;
        // 砦が落ちたら、櫓から離れていた兵も含めて守りの隊を退かせる。
        // 位置で選ぶと、隊が道へ出た回に次の門でいつまでも足止めする。
        if (!g._k03TowerRetired) {
          g._k03TowerRetired = true;
          g.dest = { x: EXIT_E.x, z: EXIT_E.z };
        }
        // 段替えや全軍の下知で持ち場へ戻されても、落ちた砦の守りは再び道を塞がない。
        g.order = 'retreat'; g.stay = false; g.fire = false; g.peaceful = true; g.aggro = 0;
        for (const u of g.units) if (u.alive && !u.gone) { u.noTarget = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.cover = null; if (dist(u.pos, P.pos) > 30) rt.army.despawn(u); }
      }
    }
    // 11/28 16:05 UTC クラウド岐阜城：act bot（1557）の395秒、崩れた「織田秀信の近習」「百々綱家の逆襲」の、逃げない将（降る秀信・百々）が
    //   相手を持ったまま斬り合いを続けた（audit 崩れた部隊が、また戦っている★）。崩れた後は逃げない者も刃を収める
    // 11/29 06:22 UTC クラウド岐阜城（K582・歴史好き bot 0609 の89秒★「崩れた部隊が、また戦っている」津田藤三郎の鉄砲衆 flee）：総門の津田の衆も同じく、崩れた後は斬り返さない
    // 11/29 09:05 UTC クラウド岐阜城（歴史好き 0853 の243〜254秒★：⑤に入り fall で退かせた木造長政の隊が、上台所の道で本人の背へ侍の一太刀24を三度）：
    //   fall は入った時に一度だけ狙いを解くので、後から斬り返しで相手を持ち直していた。退いた④の隊も毎コマ刃を収める
    // 11/29 10:20 UTC クラウド岐阜城（戦略家 bot --mobile 1014 の291秒★★「崩れた部隊が、また戦っている」近習・百々綱家の居館の南の備 二 flee）：
    //   名指しの組だけでなく、崩れた城方の組は全部、逃げない者も刃を収める
    // 毎コマ配列と集合を作らず、実際の隊を一度だけ見る。
    for (const rg of rt.army.groups) if (rg.team === 1 && (rg.routed || rg.order === 'flee' || (rg === F.pre?.[4] && rg._fallen))) for (const u of rg.units) if (u.alive && (u.target || u.atk || u.swing)) { u.target = null; u.atk = null; u.swing = null; u.noTarget = true; }
    const g = F.stepG;
    if (!F.stepN || F.stepNg !== g) { F.stepNg = g; F.stepN = g.units.length; }
    // 刻限後の退却と、本人の到着による目標達成は分ける。
    // 門へ着くまで退却も待つと、道に残った守りがいつまでも撃ち続ける。
    if (left <= -90 && !g._fallen) {
      this.fall(rt, g);
      if (F.step === 3) this.fall(rt, F.amb);
      if (F.step === 4) this.fall(rt, F.yokoya[0]);
    }
    const gone = F.stepN - holdN(g);
    // どの段も本人がその場所へ来てから果たす。城下で待つだけで①〜④に印が付くのも防ぐ。
    // 11/9 二巡（徳川D）：本丸の門の前は旗本と味方で塞がり、十四歩の内へ入れず十分止まった（bot）。
    //   刻限を一分半過ぎたら門の三十歩の内で、押し包んだ味方の手で門が開く。
    //   上台所の奥の口を抜け、本丸の門へ続く通路に来た事も確かめる。
    //   距離だけだと、上台所の手前や南の石垣の下でも到着になり、秀信が見えないまま降伏した。
    // 距離の輪だけでは①〜④も門の手前や石垣の外から果たせた。
    // 総門・居館・砦・二の丸の口まで進み、通路の幅の内にいる事を確かめる。
    // 11/28 クラウド岐阜城：門を抜けた後（x≥-173）は町の道の幅（|z-5.2|<10）でも着いた事にする（印の十歩内に居ても道の脇で段が明けなかった）
    const gateApproach = F.step === 1 ? P.pos.x >= -176 && Math.abs(P.pos.z - 5.2) < (P.pos.x >= -173 ? 10 : 6)
      // 11/19 03:05 UTC クラウド kaito2 持ち主：act の描かずの足跡で、②の百々の手勢が二人まで減った後（105秒）も、本人が居館の南の石垣の際 (-131〜-137,-12〜-13) で
      //   山道の伏兵と斬り合い、|z|<12 に入らず二十五秒明けなかった（②92秒）。守りを五割討った後は、居館の南北の石垣の際（|z|<18）でも果たす
      : F.step === 2 ? P.pos.x >= -142 && Math.abs(P.pos.z) < (gone >= Math.round(F.stepN * (1 - KEEP)) ? 18 : 12)
      : F.step === 3 ? P.pos.x >= -100 && P.pos.z > -12 && P.pos.z < 6
      // 11/18 17:20 UTC クラウド持ち主：④は本人が二の丸の櫓門の外 (-73〜-83) で斬り合い続け、門の内 (x≥-70) へ入らず④が120〜180秒続いた。押し包みの刻限の後は門の外の坂の上でも果たす
      // 11/18 20:00 UTC クラウド kaito2 持ち主：押し包んで一分過ぎても本人が櫓門の下の坂 (-84〜-90,-11) へ下がったまま（描かずの足跡）、④が206秒になった（act bot 19:55）。一分過ぎたら坂の中ほどまで広げる
      : F.step === 4 ? P.pos.x >= (left <= -60 ? -92 : left <= 0 ? -82 : -70) && P.pos.z > (left <= -60 ? -14 : -10) && P.pos.z < 8
      // 上台所の奥の口（幅5m）を抜け、門へ続く通路に立つ。
      // 出口脇や南北の石垣の外は、門に近くても降伏を始めない。
      // 11/18 クラウド kaito2 持ち主：旗本を五割まで減らした後も、上台所の奥の口の内 (-29,0)〜(-33,0) で城方の新手に押され、口を抜けられず
      //   百五十秒止まった（act bot 3回のうち2回・一戦 512・635秒）。旗本を崩した後は、口の手前の中の筋（秀信の門が正面に見える所）でも果たす
      // 11/19 07:50 UTC クラウド kaito2 持ち主：act bot（0746）で本人が上台所の奥の口の一歩手前 (-34,1〜5) で鉄砲に撃たれながら千秒止まり、x≥-33 に入らず時切れで負けた。
      //   押し包んで三十秒過ぎたら（⑤の始めから百五十秒）、口の手前（x≥-40・|z|<6）でも本丸の門へ着いた事にする
      : (P.pos.x >= -24 && Math.abs(P.pos.z) < 2.5) || (gone >= Math.round(F.stepN * (1 - KEEP)) && P.pos.x >= -33 && Math.abs(P.pos.z + 0.5) < 3.5) || (left <= -30 && P.pos.x >= -40 && Math.abs(P.pos.z) < 6);
    // 12/05 18:10 UTC クラウド岐阜城（描かずの足跡 tools/_gifu_s5len.mjs）：⑤で本人が上台所の北の斜面を回り、裏門から本丸の内 (0〜16,-2〜10) に入って
    //   旗本が四割まで減っても、門の印から三十歩の外なので百秒近く明けなかった。押し包んだ後（九十秒）は本丸の曲輪の内に立っても本丸へ着いた事にする（搦手から入った）
    const inHon = F.step === 5 && left <= 0 && P.pos.x >= -12 && P.pos.x <= 14 && Math.abs(P.pos.z) < 10;
    const atGate = inHon || gateApproach && dist(P.pos, STEP_AT[F.step]) < (F.step === 5 ? (left <= -30 ? 30 : 14) : left <= -90 ? 40 : 24);   // 11/9 見回り 徳川D：④で敵を追って二の丸の櫓門より三十歩奥（上台所の側）へ出たまま十七分止まった
    // 11/18 19:50 UTC クラウド kaito2 持ち主：④は木造の隊へ控えが加わり（25→29人）、押し包んだ後も櫓門の内で持ちこたえ、act bot で刻限の後九十秒まで続いた（④170秒・描かずの足跡 tools/_gifu_s4trace.mjs）。
    //   押し包んで四十秒過ぎたら、木造の隊の三割半を討てば櫓門を明け渡す（二の丸は池田・浅野・一柳の手の総懸かりで落ちた）
    // 11/19 01:00 UTC クラウド kaito2 持ち主：描かずの足跡で③の中腹の砦は、西の口 (-100,-8) に本人と味方四十八人が詰まり、柵の内の百々の隊が
    //   残り十三人（あと一人で五割）のまま五十秒減らず、刻限の退きで明けた（③101秒）。砦は寄せ手の総懸かりで持たなかった。③は五十秒過ぎたら四割で明け渡す
    // 12/05 18:10 UTC クラウド岐阜城（act bot --mobile 1737 の⑤が三百秒・一戦519秒で七分越え）：描かずの足跡で本人は⑤の48秒に上台所の奥の口 (-29,0) に着き
    //   旗本と斬り合ったが、旗本二十二人の五割を討つまで明けず、押し包んだ後も百八十秒の退きまで続いた。押し包んで（九十秒）からは四割、さらに三十秒で三割で明け渡す（④と同じ型）
    const need = F.step === 4 && left <= -40 ? 0.35 : F.step === 5 && left <= -30 ? 0.3 : F.step === 5 && left <= 0 ? 0.4 : F.step === 3 && rt.t - F.stepT >= 50 ? 0.4 : 1 - KEEP;
    // 11/18 22:15 UTC クラウド kaito2 持ち主：守りを固くした後も act bot 3回で①②の本人の討ち取り 2/2・0/0・1/4（①が39〜42秒で明けた）。①②は本人が持ち場の守りを二人討つか段の始めから六十秒までは明けない
    // 23:10 UTC：⑤（山場の本丸の門）も本人が旗本を二人討つか六十秒までは降伏を始めない
    // 12/05 11:55 UTC クラウド岐阜城（act bot --mobile 1140：③中腹の砦が五十六秒で明け、本人の討ち取り0（その段の間に誰も討たず））：
    //   ③も本人が誰か一人（砦の隊・曲がり角の伏兵）を討つか、段の始めから六十秒までは明けない。本人の四十歩内に討てる守りが居なければ待たせない
    // 12:00 UTC：④二の丸も同じ（act 1146-2 の④百二秒で本人の討ち取り0）
    // 12/05 13:15 UTC クラウド岐阜城（せっかち bot --mobile 1310 の④八十五秒で本人の討ち取り0）：④は本人の二十歩内に斬り合える守りが居る間、六十秒を七十五秒に
    const near4 = F.step === 4 && g.units.some((u) => u.alive && !u.invuln && !u.mustLive && fighting(u) && !u.surrender && dist(u.pos, P.pos) < 20);
    const pkT = near4 && !(F.pkAnyStep === 4 && F.pkAny >= 1) ? 75 : 60;
    // 12/25 11:55 UTC クラウド岐阜城（act bot --mobile 0834：①が百三十一秒・本人の討1で明けた＝六十秒の後の「本人が一人討てば」と九十秒の道が、三人の決まり（?k1225pk4）をすり抜けた）：
    //   ①②は本人が三人討つまで（百五十秒で頭打ち・討てる守りが一人も残らなければ待たせない）、六十秒・九十秒・四十五秒の道でも明けない。?k1225pk5=0 で前
    // 12/25 14:00 UTC クラウド岐阜城（act bot 1208：③中腹の砦が七十四秒・本人の討0で明けた＝③④の六十秒の道が三人の決まりをすり抜けた）：
    //   ③④も本人が三人討つまで、本人の四十歩内に討てる守りが居る間は六十秒の道で明けない（百五十秒で頭打ち）。数えは〇・五秒に一度（k03Pk5）。?k1225pk6=0 で③④だけ前
    const pk5Hold = K1225PK5 && pk4 && (F.step <= 2 || K1225PK6) && k03Pk5(g, F, rt, P);
    const pkOk = !pk5Hold && !(K1225PK4 && pkNeed && F.step <= 2) && (!pkNeed && ((F.step === 3 || F.step === 4) && ((F.pkAnyStep === F.step && F.pkAny >= 1) || rt.t - F.stepT >= pkT
        || !g.units.some((u) => u.alive && !u.invuln && !u.mustLive && fighting(u) && !u.surrender && dist(u.pos, P.pos) < 40)))
      || (F.pkStep === F.step && F.pk >= (K1225PK4 && K1225PK3 && F.step <= 4 ? 3 : 2))
      // 12/24 18:40 UTC クラウド岐阜城（act bot 1417 の②が八十一秒で明け本人の討0）：①②は本人が一人も討たず、二十五歩内に討てる守りが居る間は六十秒の道を九十秒へ（?k1224pk=0 で前）。
      //   守りの数えは六十秒を過ぎてからだけ回す（軽く）。12/25 クラウド岐阜城（gate の 95% ✕）：数えは〇・五秒に一度だけ（k03PkNear）・?旗は読み込みの時に一度だけ読む
      || (rt.t - F.stepT >= pkT && (F.step > 2 || rt.t - F.stepT >= 90 || (F.pkStep === F.step && F.pk >= 1) || K1224PK_OFF
        || !k03PkNear(g, F, rt, P)))
      // 11/28 15:50 UTC クラウド岐阜城：act bot で本人が①総門の印に着いた時、津田の衆はもう味方に崩されて二十歩内に一人もおらず、
      //   段の始めから六十秒まで六秒以上なにも起きなかった（★★・57秒）。①②は持ち場の守りが本人の二十五歩内に一人も残っていなければ待たせない
      // 12/05 05:05 UTC クラウド岐阜城（act bot --mobile 0455：②が十三秒で明け本人の討ち取り0）：守りが二十五歩の外に残る間は、まず口から打って出させ（gateSally）、その後で待たせない。残りが二人以下なら待たせない
      // 12/05 07:45 UTC クラウド岐阜城（描かずの足跡・①の50秒）：総門の守りが討たれ、討てない将（津田藤三郎・invuln）一人が本人の十歩内に立つだけで、
      //   「近い守りが居る」になり段の始めから六十秒まで明けず、打って出る下知も出なかった。討てない将は本人に打ちかかっている時だけ「近い」に数える（holdN の二人以下の決まりはそのまま）
      // 12/05 10:55 UTC クラウド岐阜城（act bot --mobile 1038 の二本で①総門の本人の討ち取り0・②が十二秒で明けた回も）：打って出る下知の次のコマで、守りがまだ二十五歩の外に居るだけで明けていた。下知から八秒は守りが本人へ寄るのを待つ
      || (F.step <= 2 && !g.units.some((u) => u.alive && (!u.invuln || u.target === P || u.atk?.target === P) && fighting(u) && dist(u.pos, P.pos) < 25) && ((F.gateSally === F.step && rt.t - (F.gateSallyT - 12) >= 8) || holdN(g) <= 2)
        // 12/05 11:00 UTC：それでも①②で本人の討ち取り0の回が残った（act 1044）。討てる守りが残る間は、本人が一人討つか段の始めから四十五秒までは明けない
        && ((F.pkStep === F.step && F.pk >= 1) || rt.t - F.stepT >= 45 || !g.units.some((u) => u.alive && !u.invuln && !u.mustLive && fighting(u) && !u.surrender))));
    // 11/19 クラウド k365-cloud-09（中学生 bot 3回中1回：①で本人が総門の印の57m 先を迷い、①が449秒）：押し包んで百五十秒過ぎ、守りを五割討っていれば、
    //   本人が門の前にいなくても味方が破った事にして次へ（使番の知らせで本人を呼ぶ・⑤の本丸は本人を待つ）
    // 11/19 03:10 UTC クラウド kaito2 持ち主：act bot（0306）で④が178秒＝本人が傷を治しに百曲りの中腹 (-100〜-114) へ下がった間、木造の隊は三割半まで減っても櫓門は明けなかった。
    //   ④は押し包んで六十秒（段の始めから百四十秒）過ぎ、守りを三割半討っていれば、本人が門の前にいなくても味方が破った事にする（⑤の本丸は本人を待つ）
    // 11/19 03:40 UTC クラウド kaito2 持ち主：act bot（0335）で④が156秒＝百四十秒の時に木造の隊がまだ三割半まで減らず、十六秒延びた。
    //   百四十秒を過ぎたら、二割半を討っていれば総懸かりの味方が櫓門を破った事にする（④の長さを百四十秒で頭打ちに）
    // 本丸は本人の到着を待つ。守りの退却は上で行い、降伏の場面を見ずに勝たないようにする。
    // 刻限後に守りが退いても、石垣に詰まった残兵は持ち場の人数に残る。
    // 退却命令が出た①〜④は、その残兵を待たず次の持ち場へ進める。
    const lostOk = F.step < 5 && (g._fallen || (left <= (F.step === 4 ? -60 : -150) && gone >= Math.round(F.stepN * (F.step === 4 ? 0.25 : need)))
      // 12/25 23:55 UTC クラウド岐阜城（描かずの足跡 tools/_k03_s4trace.mjs SEED=2：④の木造の隊が四人で、本人が三十秒で三人討ち、残りは討てない将一人。
      //   本人は櫓門の内 (x≥-70) へ入らず西の坂へ離れ、百十秒なにも起きないまま百四十秒の lostOk まで待たされた）：①〜④で本人が三人討ち、
      //   持ち場の討てる守りが一人も残らず倒す数に届いていれば、門の前に居なくても破った事にして次へ（使番が呼ぶ）。?k03nk=0 で前
      || (K03NK && F.step >= 1 && F.pkAnyStep === F.step && F.pkAny >= 3 && gone >= Math.round(F.stepN * need) && !g.units.some((u) => u.alive && !u.gone && !u.invuln && !u.mustLive && !u.surrender)));
    if (lostOk && !atGate && !F.lostSaid?.[F.step]) { (F.lostSaid || (F.lostSaid = {}))[F.step] = true; rt.say('使番', '先手が門を破った。遅れず続け！', 3); }
    const cleared = (atGate && pkOk && !k03Hold5(F, rt, P) && (gone >= Math.round(F.stepN * need) || left <= -90)) || lostOk;
    // 11/29 04:55 UTC クラウド岐阜城（K582 act bot 0444 の216秒★★「印に着いて6秒なにも起きない」）：①〜④で本人が門の印に着いても、守りが二十歩の外に退いていると
    //   まだ明けず、声も敵も来ないまま待たされた。着いて三秒、二十歩内に守りが一人も居なければ、守りの組を本人へ打って出させ、組頭に一声させる（段に一度）
    // 12/05 04:55 UTC クラウド岐阜城（act bot --mobile 0435・0442 の②で本人の討ち取り0・描かずの足跡）：本人が居館の西の口の北の石垣の外 (-145〜-147,7〜10) に
    //   四十秒立ち、塀の内の百々の手勢（七m）と斬り合えないまま味方が②を済ませた。②は印の二十歩内でも、塀の向こうの守りは「近い」に数えず、守りを口から打って出させる
    const outsideOte = F.step === 2 && P.pos.x < -142 && dist(P.pos, STEP_AT[2]) < 20;
    if (!F.next && !cleared && (atGate || outsideOte || dist(P.pos, STEP_AT[F.step]) < PIN.r) && F.step < 5 && live(g) && !g._fallen) {
      // 12/05 07:15 UTC クラウド岐阜城（歴史好き bot --mobile 0704-2 の44秒★★「印に着いて6秒なにも起きない」①総門）：守りの「近い」に深手・降参・逃げる者まで数え、
      //   打って出る下知も段に一度きりだったので、二度目に着いた時は声も敵も来なかった。近いは斬り合える者だけ、打って出るのは十二秒ごとに繰り返す（声も）
      const near = g.units.some((u) => u.alive && !u.gone && (!u.invuln || u.target === P || u.atk?.target === P) && !u.fleeing && !u.noTarget && !u.woundOut && !u.surrender && dist(u.pos, P.pos) < 20 && !(outsideOte && rt.army.wallBetween?.(P.pos, -1, u.pos)));
      if (near) F.gateIdleT = 0;
      else if (!F.gateIdleT) F.gateIdleT = rt.t;
      else if (rt.t - F.gateIdleT >= 3 && !(F.gateSallyT > rt.t)) {
        const again = F.gateSally === F.step;
        F.gateSally = F.step; F.gateSallyT = rt.t + 12;
        g.order = 'attack'; g.anchor = { x: P.pos.x, z: P.pos.z }; g.seekRange = 40;
        if (K03PK8 && F.step === 4 && g.stay) g.stay = false;   // 12/25 22:00 UTC：座を解くのは④だけ（①〜③で解くと総門の守りが出て画の兵が増え重さの関所 ✕）。12/25 16:50 UTC：④の木造の隊（hold・g.stay）は打って出る下知でも櫓門の内から動かなかった（army_groups.js:775 が stay の attack を止める）。打って出る時は座を解く。?k03pk8=0 で前
        if (outsideOte) rt.say('百々綱家', '寄せ手が塀に取り付いたぞ。口から打って出よ！', 3);
        else if (again) rt.say('池田長吉', '守りは奥へ下がったぞ。踏み込んで討て！', 3);
        else rt.say('池田長吉', '門の内に敵が退いた。追い込んで討て！', 3);
      }
    }
    // 12/25 15:30 UTC クラウド岐阜城（act bot --mobile 1354 の②：本人が守りに届かず討0のまま百五十秒の頭打ちまで待った）：
    //   ①②で三人の決まり（pk5Hold）が六十秒を過ぎても続き、本人の二十五歩内に守りが居ない間は、印の遠近に関わらず守りを本人へ打って出させる（十二秒ごと）。
    //   同じ回（1521）の④も百七十五秒・本人の討0（守りが四十歩の外に居て六十秒の道で待たずに済む形）。③④は四十秒から同じく打って出させる。?k03pk7=0 で前
    if (K03PK7 && !F.next && !cleared && pk4 && (F.step <= 2 ? pk5Hold && rt.t - F.stepT >= 60 : rt.t - F.stepT >= 40) && !(F.gateSallyT > rt.t) && live(g) && !g._fallen && !k03PkNear(g, F, rt, P)) {
      F.gateSally = F.step; F.gateSallyT = rt.t + 12;
      g.order = 'attack'; g.anchor = { x: P.pos.x, z: P.pos.z }; g.seekRange = 60;
      if (K03PK8 && F.step === 4 && g.stay) g.stay = false;
      if (!F.pk7Said?.[F.step]) { (F.pk7Said || (F.pk7Said = {}))[F.step] = true; rt.say(['', '津田藤三郎', '百々綱家', '百々綱家', '木造長政'][F.step] || '城方', '寄せ手の兜首を逃すな。打って出よ！', 3); }
    }
    // 突破済みなら追加の攻撃命令を出さない。降伏二秒前の「押し包め」が秀信の声に重なるのを防ぐ。
    // 刻限を過ぎた：負けにはせず、味方の隊が段の守りを押し包む（物差し二-5・十二-3）
    if (!F.next && !cleared && left <= 0 && F.pushed !== F.step && F.k652m !== 'on') {
      F.pushed = F.step;
      const c = live(g) ? g.center() : STEP_AT[F.step];
      // 福島勢は⑤まで南の門下で待つ。長引いても百曲り側の守りへ引き戻さない。
      // 行軍の行き先も替える。古い持ち場や到着済みの印が残ると、一秒後の行軍で下知が取り消される。
      for (const a of [F.naga, F.asano, F.hito, F.step === 5 ? F.fuku : null]) if (live(a)) { a.order = 'attack'; a.anchor = { x: c.x, z: c.z }; a._gfTo = { x: c.x, z: c.z, seek: 34 }; a.seekRange = 34; a.dmgMult = 1.2; }
      rt.say('池田長吉', '者ども、押し包め！　福島勢に後れを取るな', 3);
    }
    if (!F.next && cleared) {
      F.next = true;
      this.fall(rt, g);
      if (F.step === 3) this.fall(rt, F.amb);
      if (F.step === 4) this.fall(rt, F.yokoya[0]);   // 二の丸の口の脇の横矢（本丸の口の脇は本丸の段まで残る）
      if (F.step === 5) { this.win(rt); return; }
      // 全員倒れた持ち場では、存在しない退却を知らせない。
      rt.say('足軽', live(g) ? `${g.name}が崩れた！　本丸へ退いていく！` : `${g.name}の守りを破った！`, 2.6);
      // 12/12 クラウド F10（K564 落ちない・全戦 900秒の通しで天下返しが 474秒に例外）：進む先を予約した時の段で決める。
      //   本人が段で何もしていない間は toStep が預かり（k1211_jibun.js）になり、三秒ごとにこの予約が繰り返される。預かりが解けて段が進んだ後に
      //   残りの予約が「その時の段＋1」を呼び、最後の段を越えて場所の無い段へ進んで missionPin が落ちた。?k564step=0 で前
      { const nx = F.step + 1; rt.after(3, () => { F.next = false; this.toStep(rt, K564STEP ? nx : F.step + 1); }); }
    }
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
    if (k?.isPlayer && v.team === 1 && F.step) { if (F.pkAnyStep !== F.step) { F.pkAnyStep = F.step; F.pkAny = 0; } F.pkAny++; }
    if (k?.isPlayer && v.team === 1 && F.step && v.group === F.stepG) { if (F.pkStep !== F.step) { F.pkStep = F.step; F.pk = 0; } F.pk++; }
  },
  onRout(rt, g) {
    if (g.team === 1 && g.name && !rt.flags.ending && g !== rt.flags.stepG && !g._fallen) rt.say('足軽', `${g.name}が崩れた！`, 2.5);
  },

  // bot：近い敵を突き、いなければ段の行き先へ
  botBrain(b, inp, { goTo, patientStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    if (F.holdPlayer || !F.step || F.ending) return;
    // 届かない敵（柵・石垣の向こう）を十二秒追っても寄れなければ、しばらく相手にしない（中腹の砦の残りの鉄砲に掛かって本丸へ行かなかった）
    const B = F._botIg || (F._botIg = { e: null, t: 0, skip: new Map() });
    // 二の丸の口で複数の残兵と相手を替え続けると、個々の追跡時間が切れても前へ進めない。
    // 百曲りの登り口も同様に、三十秒進めなければ五歩進むまで道を優先する。
    // 八秒で打ち切ると門の手前で再び敵に引き止められ、同じ場所を往復する。
    if ((F.step === 3 && u.pos.x < -100) || (F.step === 5 && u.pos.x < -40)) {
      if (B.advanceStep !== F.step) { B.advanceStep = F.step; B.advanceX = null; }
      // 二の丸の門前では五歩進んだだけで進行優先を解かず、門を抜けるまで保つ。
      if (B.advanceX == null || (u.pos.x > B.advanceX + 5 && !(F.step === 5 && B.advance && u.pos.x < -70))) { B.advanceX = u.pos.x; B.advanceT = b.t; B.advance = false; }
      else if (b.t - B.advanceT >= 30) B.advance = true;
    } else { B.advanceStep = null; B.advanceX = null; B.advance = false; }
    // 今の段の持ち場から 30 歩より遠い敵は追わない（中腹の砦の段で退く敵を追って本丸の下まで登り、段の守りに戻らなかった。11/8 bot）
    const at = STEP_AT[F.step] || u.pos;
    const near4 = (o) => Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 4;
    // 曲輪どうしが三十歩以内でも、次の段の守りを追って今の門を通り過ぎない。近くで斬り掛かる相手は段に関係なく払う。
    const ok = (o) => fighting(o) && !o.invuln && !o.noTarget && !o.group?.peaceful && (o.group === F.stepG || near4(o) && (o.atk || o.swing)) && (!o.group?._fallen || near4(o) && (o.atk || o.swing)) && Math.abs(o.pos.y - u.pos.y) < 3 && !((B.skip.get(o) || 0) > b.t) && (Math.hypot(o.pos.x - at.x, o.pos.z - at.z) < 30 || near4(o));   // 刃を収めた櫓の守りは追わず、斬り掛かる敵は払う
    // 石垣や柵の向こうの兵は追わず、まず道を辿って口へ回る。
    // 十二秒後の追跡打ち切りだけでは、別の兵へ狙いを替えて壁際に留まり得る。
    // 押し包みから一分半後、二の丸に残った敵に足止めされても本丸へ向かう。降伏は本人が門へ着くまで始めない。
    const advanceGate = F.step === 5 && u.pos.x < -40 && b.t - F.stepT >= STEP_T[5] + 90;
    const e = advanceGate || B.advance || tomeOn(b) ? null : b.army.nearestEnemy(u, 9, (o) => ok(o) && !b.army.wallBetween(u.pos, -1, o.pos));
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      // 追った時間は敵ごとに足していく（近い敵が二人で入れ替わると数え直しになり、石垣の下で矢を受け続けて十五分止まった。11/9 bot）
      const dt = Math.min(1, Math.max(0, b.t - (B.last ?? b.t))); B.last = b.t;
      const c = B.chase || (B.chase = new Map());
      c.set(e, (c.get(e) || 0) + (d <= 2.4 ? dt * 0.5 : dt));   // 間合いの内でも二十四秒討てなければ離れる（本丸の門の前で鉄砲と打ち合い続けた）
      if (c.get(e) > 12) { B.skip.set(e, b.t + 40); c.set(e, 0); B.e = null; } else B.e = e;
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      return;
    }
    inp.guardHold = false; B.last = b.t;
    const t = this.missionPin(b) || STEP_AT[F.step];
    if (tomeOn(b) && u.pos.x > -29 && Math.abs(u.pos.z) < 6) { goTo(p, inp, t.x, t.z, 2); return; }   // 本丸の門の前からは真っすぐ
    // 山道は道の点を一つずつ辿る（まっすぐ行き先へ向かうと、百曲りの下の斜面で石垣に突っかかって止まった）
    //   味方の隊と同じ wayNext で、道の一つ先の曲がり角へ
    // 砦の柵と二の丸の門は、隊と同じ口を通る。道の点だけでは柵の内側や門柱に引っ掛かる。
    const route = gifuWay(b.army, u, t);
    const q = B.w || (B.w = { x: 0, z: 0 });
    q.x = route.x; q.z = route.z;
    // 二の丸の櫓門の西では、道の角の到着半径と門の案内の範囲の間に隙間がある。
    // 五段目で前へ進めなくなった時は、門前の筋に寄ってから門の内まで歩く。
    const niStuck = F.step === 5 && (B.advance || advanceGate) && u.pos.x > -84 && u.pos.x < -70 && Math.abs(u.pos.z) < 10;
    if (niStuck) {
      // 筋へ寄る間は東西に戻さない。固定点へ斜めに向かうと、
      // 門前で五歩進むたびに進行優先が解け、残兵との戦いに引き戻される。
      q.x = Math.abs(u.pos.z + 2) > 1 ? u.pos.x : -67;
      q.z = -2;
    }
    // 砦の柵際の退避点は一歩半先、本丸の迂回点は六十センチ以内で次へ切り替わる。
    // 二歩手前で止めると、迂回点に着く前に足を止めて同じ案内を繰り返す。
    // 門の筋へ寄る点は、筋から一歩以内で初めて次の点に切り替わる。
    // 二歩手前で止まると二の丸の口で同じ点を指し続ける。
    let stopRadius = niStuck || route === u._k03Baba || route === u._k03HonGate || route === u._k03GateWay || route === u._k03PierWay ? 0.5 : 2;
    // 上台所の内からは奥の口（-26, -1.5）の真ん中を通す（口の北の石垣に突っかかって十分止まった。11/9 bot）
    if (F.step === 5 && u.pos.x > -40 && u.pos.x < -26.5 && Math.abs(u.pos.z) < 8 && Math.abs(u.pos.z + 1.5) > 1) {
      // 口の北（z>0.5）の x -31 より東は南へ出られない当たりがある（11/9 描かずの確かめ）。一度西へ下がってから口の筋へ
      if (u.pos.z > 0.5 && u.pos.x > -31.5) { q.x = -33; q.z = -0.5; } else { q.x = -28; q.z = -1.5; }
      // 口の筋へ寄せる判定は幅1m。2m手前で到着にすると、筋に入れず同じ点で止まり続ける。
      stopRadius = 0.5;
    }
    // 足が止まったら（十二秒で二歩も動かない）、三秒だけ横へ外して回り込む（居館の門の脇で十五分止まった。11/9 bot）
    const sp = B.sp || (B.sp = { x: u.pos.x, z: u.pos.z, t: b.t, side: 0, until: 0 });
    // 12/26 03:40 UTC クラウド岐阜城（act bot --mobile 0256-3 の768秒「進めない」(-87,-12)→(-88,-8)・k03bb の後も）：中腹の砦の南北の柵の線に貼り付いた時は、
    //   横へ外すと柵に沿って戻るだけ。五秒で、柵から真っすぐ外（一度目）・内（二度目）へ三歩離し、内外の定まった所から口へ回し直す。?k03bs=0 で前
    const onBabaLine = K03BS && u.pos.x > BABA.x0 - 0.5 && u.pos.x < BABA.x1 + 0.5 && (Math.abs(u.pos.z - BABA.z0) < 1.5 || Math.abs(u.pos.z - BABA.z1) < 1.5);
    if (Math.hypot(u.pos.x - sp.x, u.pos.z - sp.z) > 2) { sp.x = u.pos.x; sp.z = u.pos.z; sp.t = b.t; }
    else if (b.t - sp.t > (onBabaLine ? 5 : 12) && b.t > sp.until) { sp.side = sp.side > 0 ? -1 : 1; sp.until = b.t + 3; sp.t = b.t; sp.baba = onBabaLine; }
    if (b.t < sp.until && sp.baba) {
      const zl = u.pos.z < -3 ? BABA.z0 : BABA.z1, out = u.pos.z < -3 ? -1 : 1;
      q.x = u.pos.x; q.z = zl + out * sp.side * 3; stopRadius = 0.5;
    } else if (b.t < sp.until) {
      const dx = q.x - u.pos.x, dz = q.z - u.pos.z, d = Math.hypot(dx, dz) || 1;
      q.x = u.pos.x - dz / d * 6 * sp.side + dx / d * 2; q.z = u.pos.z + dx / d * 6 * sp.side + dz / d * 2;
    }
    goTo(p, inp, q.x, q.z, stopRadius);
  },
};

// 兵数は諸説。東軍およそ三万四千（英語版ウィキペディアは三万五千）、城方およそ六千五百（米野で減った後）
k03_gifu.force = (rt) => {
  const F = rt.flags;
  // K1756-116（文句表「敵の数が312秒から最後まで 2,500 で動かない」）：下限の 2500 で止まるので、そこから先は一人につき十ずつ減らし続ける（下限 800）。降った後の数も今の数より増やさない。?k1756b8=0 で前
  const raw = 6500 - (F.ek || 0) * 25, ended = F.ending && rt.tracker.main;
  let b = Math.max(2500, Math.round(raw));
  if (!(typeof location !== 'undefined' && /[?&]k1756b8=0\b/.test(location.search)) && raw < 2500) b = Math.max(800, Math.round(2500 + (raw - 2500) * 0.4));
  return { a: Math.max(20000, Math.round(34000 - (F.ak || 0) * 20)), a0: 34000, b: ended ? Math.min(2500, b) : b, b0: 6500 };
};
k03_gifu.canSkip = (rt) => (!rt.flags.step && rt.t > 3 ? '下知まで待つ' : '');
// 城兵の新手は本人より上（東・城の奥）にだけ置き、一太刀を伏兵と同じに弱める（11/14 クラウドか：act bot が百曲りで背と横の新手に囲まれ131秒で倒れた）
// 11/18 16:55 UTC クラウド持ち主：⑤で城方の新手が上台所の内 (-31〜-45,0) へ尽きずに湧き、口の外 (-46〜-58,0) の本人と口を挟んで百五十秒にらみ合い、
//   一戦が420秒を越えても本丸の門へ着かなかった（描かずの通し・旗本は残り数人）。⑤は秀信の旗本と残った城兵だけで守る（新手を足さない）
// 11/18 21:50 UTC クラウド kaito2 持ち主：④の始めに二の丸の口の前で新手23〜31人が本人を囲み、本人は百曲りの中腹 (-106) まで下がって四十秒戻らず、
//   戻った後も口の筋に足された新手が立ち塞がって④が百二十〜百七十秒になった（描かずの足跡 tools/_gifu_s4trace.mjs）。二の丸からは木造の隊と残った城兵だけで守る（④も新手を足さない）
// 12/19 05:35 UTC クラウド岐阜城（act bot --mobile 0515 の126秒★★：城方の新手の侍十一人が金華山の裏の戦場の外 (427,-5) に立てられ、端 (370) へ一息に引き戻された）：
//   城方の新手は本丸の裏の外（x 45 より東）へは置かない。?k1219ge=0 で前
const K1219_EAST = typeof location !== 'undefined' && /[?&]k1219ge=0\b/.test(location.search);
k03_gifu.reserveOk = (rt, p, foe) => !foe || (!(rt.flags?.step >= 4) && p.x > (rt.player?.u?.pos.x ?? -999) + 24 && Math.abs(p.z) < 26 && !(p.x > 6 && p.x < 30 && Math.abs(p.z) < 10) && (K1219_EAST || p.x < 45));   // 11/18 クラウド kaito2：城方の新手28人の組が二つ、南の斜面 (-61,-42)・(-52,-50) で道から40m 外れて待ち続けた（③の厚みに映らない）。道の筋（z±26）の上の曲輪で待たせる
//   // 本丸の東の口（12,0）に新手が七〜九人重なった（11/18 bot 二回とも）ので、口の前には置かない
k03_gifu.reserveDmgMult = 0.4;
// 12/19 06:50 UTC クラウド岐阜城（act bot --mobile 0606・0621 の215秒★★ 44回：城方の新手が (398,46)・(424,-11) に立ち端 370 へ一息に引き戻された）：
//   根は共通の spawn_hide.js が新手を端の後詰の群れ (333,-1) へ移す時、ずれを持ち場（hold 先）から測り、生まれた所との差だけ端の外へずれていた（諏訪原・伏見と同じ型）。
//   f11Edge（このコマに出た兵の真ん中から測る）を入れる（?f11edge=0 で前）
k03_gifu.f11Edge = true;
k03_gifu.stackMove = true;   // 11/28 クラウド岐阜城（台帳 K582 残り③：act bot --mobile 6本に2本、百々綱家の居館の北・南の備の分かれ5人が move・行き先無のまま本丸の東 (12,0) に二十秒重なる）：信貴山・箕作・高遠と同じく move の組も共通の渦に散らす
// 11/18 22:05 UTC クラウド kaito2 持ち主：reserveOk は待つ備だけに効き、前を埋める新手（frontFill）は④の途中にも二の丸の口の前へ二十七人ずつ足された（馬上の act と同じ位の描かずの足跡・④が百二十秒）。④⑤は前を埋める新手も出さない
// 12/12 20 UTC クラウド岐阜城（重さ）：本人が居館の側を登る 125 秒ごろ、西の物見櫓 (-97,3) の中を一コマで組み 50ms（描かず・iPhone 見なし・sub_prof の「世界・使番・任務」）
//   →読み込みの間に組む（naka.js nakaPrepare・比叡山・鳥取と同じ手・?nonakapre で前）。北の物見櫓と天守は巻き込まない
k03_gifu.nakaPre = [[-97, 3]];
k03_gifu.frontFillWhen = (rt) => !(rt.flags?.step >= 4);
// 11/19 07:40 UTC クラウド kaito2 持ち主：描かずの足跡で⑤の始め（211〜228秒）に、③から上台所の口の奥 (-40〜-45,0) に立っていた城方の待つ備27人が
//   本人の二十四歩内に入って出て囲み、命の満ちた本人が二の丸の櫓門 (-74) まで三十歩下がって四十秒戻らなかった（⑤は秀信の旗本と残った城兵だけで守る・1342行）。
//   同じ描かずの二回目では④にも、③から二の丸の内に並んだ待つ備が二組（27・31人）続けて本人へ出て、本人が櫓門の下 (-84) に百秒釘付けになり④が百六十秒を越えた。
//   ④⑤では待つ備を逃げ散らせる（城が落ちる時に城兵が逃げた。本人から三十五歩離れたら消える）
k03_gifu.reserveFold = (rt) => rt.flags?.step >= 4;
k03_gifu.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
k03_gifu.history = '慶長五年（1600）八月、尾張の清洲に集まった東軍は木曽川を渡って美濃へ入った。二十二日、池田輝政らは河田から渡って米野で織田秀信の兵を破り、福島正則らは起の渡しを諦めて下流の加賀野井から渡り、竹ヶ鼻城を落とした。城主の織田秀信は織田信長の孫（三法師）で、西軍に付いて岐阜城に籠もり、大垣と犬山へ後詰を頼んだ。\n二十三日朝、浅野幸長・一柳直盛らが南西の瑞龍寺山の砦を落とし、池田勢と福島勢が城の登り口へ殺到した。大手は南の七曲り、西の麓の居館の側から百曲り、北西から水の手道が登る。城方は総門口に津田藤三郎、七曲口に木造長政の父子、百曲口に百々綱家を置いた。七曲口は福島正則が攻め、輝政は水の手から登ったとも伝わるが、当時の書状には見えない。輝政と正則は一番乗りを争い、輝政が功を譲って「同時」としたと伝わる。同じ日の朝、黒田長政らは合渡川で大垣からの後詰を破った。\n本丸のほかは一日で落ち、秀信は自害しかけたが輝政・正則らに説き伏せられ、輝政を通して降り、加納の円徳寺で髪を下ろし、助命されて高野山へ送られた。東軍は翌日、大垣城の石田三成に向かって赤坂へ進んだ。守将の百々綱家・木造長政らも降った。城の床板はのちに崇福寺の血天井になったと伝わる。曲輪の並びと寸法は遊びのために縮めた推定で、池田勢の攻め口と各口の守将の割り当ては推定である。';
k03_gifu.bushou = [{ name: '津田藤三郎', g: /藤三郎/ }, { name: '百々綱家', g: /綱家/ }, { name: '木造長政', g: /木造/ }, { name: '織田秀信', g: /秀信/ }];

const st = (n) => (rt) => (rt.flags.step ?? 0) >= n;
STAGES[ID] = [['城下の総門口の津田藤三郎の鉄砲衆を討つ'], ['居館の御殿の百々綱家の手勢を討つ', st(2)], ['百曲りの中腹の砦の百々綱家の隊を討つ', st(3)], ['二の丸の櫓門の木造長政の隊を討つ', st(4)], ['本丸の門の秀信の旗本を討つ', st(5), [['本丸の門の秀信の旗本を討つ', (rt) => !!rt.flags.ending]]]];
// 11/19 03:55 UTC クラウド kaito2 持ち主：せっかち bot（0335・0345）で、秀信が刀を置く降伏の場（二十秒余り）の間も最後の目標に印が付かず「任務札が変わらず敵もいない」が出た。降伏が始まった時に印を付ける
// 倒す数（kaito 11/2 O）：段が進む判定と同じ数え方（stages.js）
KILLS[ID] = (rt) => {
  const F = rt.flags;
  if (F.ending || !F.stepG || !F.stepN) return null;
  return cut(F.stepN, holdN(F.stepG), Math.round(F.stepN * KEEP));
};

// 12/12 クラウド岐阜城（せっかち bot --mobile 0339・0343）：終の逆寄せ（k780_jikan.js「取って返す新手」）が、本丸の門の前 (-20,0) の本人から
//   九十五m 北の坂 (-1,-96) に立ち、山を登って着くまで百二十秒あまり、敵も行き先のピンも無いまま待たせた（★★「何もする事が無いまま待たされた」）。
//   取って返すのは本丸の裏門の外へ退いた城兵（EXIT_E）なので、本人が山上（本丸の門の七十m 内）に居る時は裏門の外の見えない所から寄せる。?k03wave=0 で前
const K03WAVE = !(typeof location !== 'undefined' && /[?&]k03wave=0\b/.test(location.search));
k03_gifu.k780WavePlace = (rt, p) => {
  if (!K03WAVE || !p || dist(p, DAI) > 70) return null;
  //   本人が本丸の方（東）を向いて裏門の外が画の中の時も（act 0348 の一波目は九十五m 北に戻った）、本丸の塀と御殿の陰になる裏門の先の坂から寄せる
  let alt = null;
  for (const q of [{ x: 34, z: 4 }, { x: 30, z: -8 }, { x: 30, z: 14 }, { x: 40, z: 6 }, { x: 46, z: 4 }]) {
    if (rt.world?.walkable?.(q.x, q.z) === false) continue;
    alt ||= q;
    try { if (seenSpot(rt, q.x, q.z)) continue; } catch (e) {}
    return q;
  }
  return alt && { x: Math.max(alt.x, 46), z: alt.z };
};

// 12/12 11時 クラウド岐阜城（act bot --mobile 1014 の617秒★★「取って返す新手」24人が裏門の口 (12,-2) で一点に重なった）：
//   出所を裏門の外にした後、寄せる先（anchor）が出所のままで、隊の並びの座が門の外に残り、本人を追う兵と座へ戻る兵が幅五m の口で押し合った。
//   天王寺・河田・今福と同じく、三秒ごとに波の寄せる先を本人の辺りへ（数・強さ・出所は同じ）。?k03wt=0 で前
const K03WT = !(typeof location !== 'undefined' && /[?&]k03wt=0\b/.test(location.search));
const K03W780 = !(typeof location !== 'undefined' && /[?&]k03w780=0\b/.test(location.search));
const W780PIN = { x: 0, z: 0 };
function k03WavePin(rt) {
  const me = rt.player?.u;
  let best = null, bd = 1e9;
  for (const g of rt.army?.groups || []) {
    if (g.name !== '取って返す新手' || !g.count || g.routed) continue;
    const c = g.center(), d = me ? Math.hypot(c.x - me.pos.x, c.z - me.pos.z) : 0;
    if (d < bd) { bd = d; best = c; }
  }
  if (!best || bd <= 8) return null;
  W780PIN.x = best.x; W780PIN.z = best.z;
  return W780PIN;
}
// 12/26 14:25 UTC クラウド岐阜城（描かずの足跡 tools/_k03_s5die2.mjs SEED 13 を二本：705〜717秒・689秒に倒れ〔失〕。1116 の (-25,-9) と同じ型）：
//   終の逆寄せ（取って返す新手・二十人あまり）が本人だけを追い、⑤の四つの味方の組は取った曲輪で守りのまま。本人の十五m 内の味方は 0〜1、
//   十二m 内の敵は 12〜16 で、本人ひとりが囲まれて斬られた（史実は開城の後の城兵の取って返しを東軍の手が囲んで討つ）。
//   波が本人の二十m 内に居て、本人の十五m 内の味方が三人より少ない時は、⑤の四つの組（福島・浅野・池田・一柳）のうち本人に近い二つを本人の辺りへ寄せて加勢させる。
//   敵の数・強さ・湧く所は同じ。三秒ごと。?k03wa=0 で前
const K03WA = !(typeof location !== 'undefined' && /[?&]k03wa=0\b/.test(location.search));
function k03WaveAid(rt, wg, p) {
  const F = rt.flags, me = rt.player.u;
  let near = false;
  for (const u of wg.units) if (u.alive && !u.gone && (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2 < 400) { near = true; break; }
  if (!near) return;
  let al = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer && u.team === me.team && (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2 < 225 && ++al >= 3) return;
  const cand = [];
  for (const g of [F.fuku, F.asano, F.naga, F.hito]) if (live(g) && !g.routed && g.team === me.team) { const c = g.center(); cand.push([Math.hypot(c.x - p.x, c.z - p.z), g]); }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [d, g] of cand.slice(0, 2)) {
    if (d < 8) continue;
    g.keepMoveOrder = false; g.onArrive = null; g.dest = null; g._gfTo = null; g.focus = null;
    g.order = 'attack'; g.anchor = { x: p.x, z: p.z }; g.seekRange = 16; g.aggro = 1; g.peaceful = false; g.fire = true;
  }
}
k03_gifu.k780Start = (rt) => { rt.flags._gf780 = true; };
k03_gifu.k780Resume = (rt) => { rt.flags._gf780 = false; return false; };
k03_gifu.k780WaveTick = (rt, W, dt) => {
  if (!K03WT) return;
  if ((W.gfT = (W.gfT || 0) - dt) > 0) return;
  W.gfT = 3;
  if (K03US && W.g && !W.g.routed) try { k03WaveUnstack(rt, W.g); } catch (e) { /* 散らさない */ }
  const p = rt.player?.u?.pos;
  if (!p || W.g.routed || W.g.order !== 'attack') return;
  if (K03WA) try { k03WaveAid(rt, W.g, p); } catch (e) { /* 呼ばない */ }
  //   12/12 15時 クラウド岐阜城（act bot --mobile 1319 の759秒★「取って返す新手」17人が本丸の内 (5,1) で一点に重なった）：寄せる先を本人の真上にすると、
  //   狭い本丸の内で隊の並びの座が本人の一点に潰れた。本丸の内（x>-14）では、本人から隊の真ん中の方へ九m 手前（歩ける所）を寄せる先にし、
  //   隊は本人の前に横に並んで寄せる（斬りかかるのは aggro のまま）。?k03wt9=0 で前
  const c = K03WT9 && p.x > -14 && W.g.count && W.g.center ? W.g.center() : null;
  const d = c ? Math.hypot(c.x - p.x, c.z - p.z) : 0;
  if (d > 12) {
    const q = { x: p.x + (c.x - p.x) * 9 / d, z: p.z + (c.z - p.z) * 9 / d };
    if (rt.world?.walkable?.(q.x, q.z) !== false) { W.g.anchor = q; return; }
  }
  W.g.anchor = { x: p.x, z: p.z };
};
// 12/12 22:50 クラウド岐阜城（act bot --mobile 2230 の729秒★★「取って返す新手」24人・重なり79組・atk3）：共通の散らし（depth_reserve.js holdUnstack）は
//   組の一人でも四m 内で斬り合うと attack の組を散らさないので、本丸の内で本人と斬り合う三人の後ろに残りが一点に積もった。
//   新手の組だけ、三秒ごとに斬り合っていない兵で〇・五m 内に重なる者を、組の真ん中の渦の席（一・三m 間）へ一回一・五m まで寄せる（塀を越えない・数と強さは同じ）。?k03us=0 で前
const K03US = !(typeof location !== 'undefined' && /[?&]k03us=0\b/.test(location.search));
function k03WaveUnstack(rt, g) {
  const A = rt.army, W = rt.world;
  const al = g.units.filter((u) => u.alive && !u.gone && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed && !u.atk && !u.perch && !u.climb);
  if (al.length < 5) return;
  const lone = [];
  for (const u of al) if (al.some((o) => o !== u && (o.pos.x - u.pos.x) ** 2 + (o.pos.z - u.pos.z) ** 2 < 0.25 && Math.abs(o.pos.y - u.pos.y) < 1.5)) lone.push(u);
  if (lone.length < 4) return;
  let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
  const taken = al.filter((u) => !lone.includes(u)).map((u) => ({ x: u.pos.x, z: u.pos.z }));
  let k = 0;
  for (const u of lone) {
    let s = null;
    for (; k < 80 && !s; k++) {
      const r = 1.3 * Math.sqrt(k + 1), a = k * 2.39996, qx = cx + Math.cos(a) * r, qz = cz + Math.sin(a) * r;
      if (W?.walkable?.(qx, qz) === false || taken.some((t) => (t.x - qx) ** 2 + (t.z - qz) ** 2 < 0.81)) continue;
      s = { x: qx, z: qz };
    }
    if (!s) break;
    const dx = s.x - u.pos.x, dz = s.z - u.pos.z, d = Math.hypot(dx, dz), m = Math.min(1, 1.5 / Math.max(d, 1e-3));
    const nx = u.pos.x + dx * m, nz = u.pos.z + dz * m;
    if (A.solids?.length && A.solidBlocked && (A.solidBlocked(u, nx, nz) || A.solidCrossed?.(u, u.pos.x, u.pos.z, nx, nz))) continue;
    if (A.wallBetween?.(u.pos, u.team, { x: nx, z: nz })) continue;
    u.pos.x = nx; u.pos.z = nz; taken.push(s);
  }
}
const K03FAR2 = !(typeof location !== 'undefined' && /[?&]k03far2=0\b/.test(location.search));
const K03WT9 = !(typeof location !== 'undefined' && /[?&]k03wt9=0\b/.test(location.search));

// 12/12 クラウド岐阜城（act bot --mobile 0405：⑤の 264〜1260 秒、本人が二の丸の北東の角の石垣の外 (-50〜-53,11) で
//   本丸の門の印 (-20,0) へ真っすぐ押し続け、上台所の北西の角の石垣に当たって千秒詰まった〔失〕・せっかち 0336 も (-71,11) で同じ型）。
//   bot だけ：④⑤で二の丸・上台所の北の石垣の外 (z>8) に居て五m 内に敵が居なければ、二の丸と上台所の間の筋 (-45) を南へ下りて道へ戻す。?k03steer=0 で前
const K03S0OLD = typeof location !== 'undefined' && /[?&]k03s0=old\b/.test(location.search);
const K03S1OLD = typeof location !== 'undefined' && /[?&]k03s1=old\b/.test(location.search);
const K03S3OLD = typeof location !== 'undefined' && /[?&]k03s3=old\b/.test(location.search);
const K1223PK = !(typeof location !== 'undefined' && /[?&]k1223pk=0\b/.test(location.search));
const K03NK = !(typeof location !== 'undefined' && /[?&]k03nk=0\b/.test(location.search));
const K1225PK5 = !(typeof location !== 'undefined' && /[?&]k1225pk5=0\b/.test(location.search));
const K1225PK6 = !(typeof location !== 'undefined' && /[?&]k1225pk6=0\b/.test(location.search));
const K03PK7 = !(typeof location !== 'undefined' && /[?&]k03pk7=0\b/.test(location.search));
const K03PK8 = !(typeof location !== 'undefined' && /[?&]k03pk8=0\b/.test(location.search));
const K03PK9 = !(typeof location !== 'undefined' && /[?&]k03pk9=0\b/.test(location.search));
const K03S5E = !(typeof location !== 'undefined' && /[?&]k03s5e=0\b/.test(location.search));
const K1225PK4 = !(typeof location !== 'undefined' && /[?&]k1225pk4=0\b/.test(location.search));
const K1225PK3 = !(typeof location !== 'undefined' && /[?&]k1225pk3=0\b/.test(location.search));
const K03S4OLD = typeof location !== 'undefined' && /[?&]k03s4=old\b/.test(location.search);
const K03S2OLD = typeof location !== 'undefined' && /[?&]k03s2=old\b/.test(location.search);   // 12/12 07時 ?k03s2=old で筋の口へ寄せる前
const K03N20 = !(typeof location !== 'undefined' && /[?&]k03n20=0\b/.test(location.search));
const K03Z75 = !(typeof location !== 'undefined' && /[?&]k03z75=0\b/.test(location.search));
const K03GW = !(typeof location !== 'undefined' && /[?&]k03gw=0\b/.test(location.search));
const K03NWK = !(typeof location !== 'undefined' && /[?&]k03nwkado=0\b/.test(location.search));
const K03GW2 = !(typeof location !== 'undefined' && /[?&]k03gw2=0\b/.test(location.search));
const K03STEER = !(typeof location !== 'undefined' && /[?&]k03steer=0\b/.test(location.search));
k03_gifu.botSteer = (b, inp) => {
  const u = b.player.u, F = b.flags;
  if (!K03STEER || !u.alive || F.ending || !(F.step >= 4 && F.step <= 5)) return;
  //   12/23 09時 クラウド岐阜城（act bot --mobile 0752-2：⑤で本人が二の丸の口の西の外 (-84〜-79,-1〜1) に命100・十五m 内の敵0 のまま突きを出し続け、
  //   ⑤が509〜1260秒明けず切り上げ。舵は二の丸の北の外だけで、口の西は舵の外だった）：⑤（続きの段でない間）に口の西 (x −96〜−71・|z|<14) で
  //   十二秒に二・五m 動かず、四m 内に斬れる敵が居なければ、口を抜けて二の丸の内 (-62,-2) へ歩かせる。?k03gw=0 で前
  if (K03GW && F.step === 5 && F.k652m !== 'on' && u.pos.x > -96 && u.pos.x < -71 && Math.abs(u.pos.z) < 14) {
    const t = b.t || 0, m = F._k03gw;
    if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 2.5) F._k03gw = { x: u.pos.x, z: u.pos.z, t };
    else if (t - m.t > 12 && !b.army.nearestEnemy(u, 4, (o) => !o.fleeing && !o.isStruct && !b.army.wallBetween?.(u.pos, -1, o.pos))) {
      // 12/23 12:25 UTC クラウド岐阜城（_gifu_gwprobe.mjs：(-78,-2) に当たりの固まり（solidBlocked）が有り、(-79,-2) から真東の (-74,-2) へ向けると百六十コマ動けず。
      //   (-84,1)・(-79,-1) からは通れた。枝 claude/k03-1223b に置いたまま main へ入っておらず、12/24 0049 の act bot でまた (-79,-2) に九百秒止まった）：
      //   口の西の南の際 (x<-76・z<-1.2) では先に北へ寄ってから口へ。?k03gw2=0 で前
      const w = K03GW2 && u.pos.x < -76 && u.pos.z < -1.2 ? { x: u.pos.x + 0.3, z: 0 } : K03GW2 && u.pos.x < -76 ? { x: -75, z: -0.6 } : u.pos.x < -74 ? { x: -74, z: -2 } : { x: -62, z: -2 };
      b.player.yaw = Math.atan2(w.x - u.pos.x, w.z - u.pos.z);
      for (const k of ['KeyS', 'KeyA', 'KeyD']) inp.k.delete(k);
      inp.axis = null; inp.k.add('KeyW');
      inp.leftPressed = false; inp.guardHold = false; inp.chargeHold = false;
      return;
    }
  } else if (F._k03gw) F._k03gw = null;
  //   12/12 13時 クラウド岐阜城（せっかち bot --mobile 1239：続きの段の 355〜495秒、本人が (-49,8〜9) に速さ0で百四十秒止まった。z が 8.0〜8.6 を行き来し、
  //   8.2 を下回るたびに二十秒の数えが消えて舵が効かなかった）：入りを z>7.5 に、数えを消すのは z<6 か筋の外へ出た時だけにする。?k03z75=0 で前
  //   上台所の側 (x>-47) で 7.5 にすると (-41,8) で北西の口へ向けて石垣の角に当たり、二の丸の内 (x<-50) では北の塀の内 (-53,8) を外と取り違えたので、7.5 は二の丸の東の塀の外の際 (-50〜-47) だけ
  const inN = K03Z75 ? (u.pos.z > (u.pos.x > -50 && u.pos.x < -47 ? 7.5 : 8.2) && u.pos.x > -76 && u.pos.x < -34) : (u.pos.z > 8.2 && u.pos.x > -76 && u.pos.x < -34);
  if (!inN) { if (!K03Z75 || u.pos.z < 6 || u.pos.x <= -76 || u.pos.x >= -34) F._k03nT0 = null; return; }
  //   12/12 09時 クラウド岐阜城（パソコン act bot 0712：⑤に本人が (-49,11) で石垣の上の敵へ鉄砲を千秒撃ち続け〔失〕＝五m 内に敵が居て舵が効かない型）：
  //   北の石垣の外に二十秒より長く居たら、五m 内の敵（高さの違う石垣の上・内）に関わらず筋の口へ下ろす。?k03n20=0 で前
  if (F._k03nT0 == null) F._k03nT0 = b.t || 0;
  const tooLong = K03N20 && (b.t || 0) - F._k03nT0 > 20;
  if (!tooLong && b.army.nearestEnemy(u, 5, (o) => !o.fleeing && !o.isStruct)) return;
  //   12/12 07時 クラウド岐阜城（act bot 0712-2：④の 498〜1260秒、本人が上台所の北 (-41,10) で速さ0のまま七百秒〔失〕）：筋 (-45) より東に居ると
  //   (-45,1) へ真っすぐ向いて上台所の北西の角に当たっていた。筋の口 (-45.5,10.5) に着くまでは西からも東からもまず口へ寄せ、口から南へ下ろす
  let w = (K03S2OLD ? u.pos.x < -49 : Math.abs(u.pos.x + 45.5) > 1.2) ? { x: -45.5, z: 10.5 } : { x: -45, z: 1 };
  //   12/12 13時 クラウド岐阜城（せっかち 1244：二の丸の北東の角のすぐ外 (-49,9) から筋の口 (-45.5,10.5) へ向けると北東の石垣の裾に当たり三百四十秒止まった。
  //   1239 では同じ所から真南 (-49,4) へは歩けていた）：二の丸の東の塀の際（x -53〜-47・z 10.5 未満）では、まず真南へ下ろす。?k03z75=0 で前
  if (K03Z75 && u.pos.x > -53 && u.pos.x < -47 && u.pos.z < 10.5) w = { x: u.pos.x, z: 3 };   // 1258：(-51,9) も同じ際
  //   せっかち 1253：二の丸の北西の外 (-72,9) から東の筋の口へ向けると北の石垣に沿えず四百秒止まった（0336 の (-71,11) と同じ型）。
  //   二の丸の西半分の北 (x<-64) では、西の外を回って二の丸の口 (-70,-2) の前 (-74,-2) へ下ろす
  //   12/31 K1756M1（三つの編の一巡・種 1：⑤の 395〜1,503秒、本人が (-71,11) に速さ0・命100・そばの敵 0。置いて測ると二本とも止まった）：石垣の角 (-71,10.5) から
  //   (-74,-2) へ真っすぐ向けると南の石垣に押し付く（十六の向きに歩かせて、南〜南西の五つだけ 0.5m で止まり、西は 17m 歩けた＝人は西へ歩けば出られる）。
  //   角の内 (x>-73.5・z>9.6) では先に真西へ出してから下ろす（遊び手の bot だけ・?k03nwkado=0 で前）
  else if (K03Z75 && u.pos.x < -64) w = K03NWK && u.pos.x > -73.5 && u.pos.z > 9.6 ? { x: -76, z: u.pos.z } : { x: -74, z: -2 };
  b.player.yaw = Math.atan2(w.x - u.pos.x, w.z - u.pos.z);
  for (const k of ['KeyS', 'KeyA', 'KeyD']) inp.k.delete(k);
  inp.axis = null; inp.k.add('KeyW');
  //   12/12 15時 クラウド岐阜城（せっかち bot --mobile 1511：⑤と続きの段の 300〜600秒、本人が二の丸の北西の外 (-71,11) で突きを出し続け三百秒動かず〔失〕。
  //   舵は前へ歩かせても、癖の突き・構え・溜めが残り、突きの間は足が止まっていた）：舵を取る間は突き・構え・溜めを離す。?k03st=old で前
  if (K03STNEW) { inp.leftPressed = false; inp.guardHold = false; inp.chargeHold = false; }
};
const K03STNEW = !(typeof location !== 'undefined' && /[?&]k03st=old\b/.test(location.search));

export { k03_gifu };
// 12/25 K1325：織田秀信が城を明け渡した後の逆寄せの呼び名（def.k780Foe・k780_jikan.js）
k03_gifu.k780Foe = '開城を知らぬ城兵';
// 12/27 08:30 UTC クラウド岐阜城（K1497・act bot --mobile 0815 775秒 達成・問題0・一言「ちょっと簡単すぎるかも」・名のある将 本人0/味方1
//   ＝終の逆寄せの「開城を知らぬ城兵の侍大将」を本人の十四m 先で味方が討った）：鳶ヶ巣・有岡・諏訪原・雑賀・今福と同じ共通の口（k780_jikan.js の
//   def.k780LeadSec）で、本人が当てるまで味方の刃で大将の命が六割より下がらず、本人が斬り結んでから二十五秒より早く倒れない。
//   人数・寄せ方・刃・描く物・兵の出し入れは同じ。?k1227gls=0 で前（docs/specs/k03_gifu_ls_1227.md）
if (!/[?&]k1227gls=0(&|$)/.test(globalThis.location?.search || '')) k03_gifu.k780LeadSec = 25;
export default k03_gifu;
// K652②（11/25 Sanae）：勝った後の史実の続きの段。tokugawa_more.js
import { moreSteps, MORE } from './tokugawa_more.js';
// 11/29 05:55 UTC クラウド岐阜城（K582・歴史好き bot --mobile 0548 の2本：376〜598秒「新手の水の手の城兵」へ180秒で最も近づけたのは49〜113m★★）：
//   新手は本人の 120m 先（b_depth の K712）に湧くので、山上の曲輪の外＝中腹の西の斜面 (-95,-12) に出て一点に重なり、登って来なかった。
//   「二の丸の門」と同じく、寄せた水の手の城兵（十二人）を崩せば済む段にする（敵の数と強さは同じ）
// 続きの段は決められた城兵と後続を崩して終える。追加の新手が山の斜面に湧くと、追いかけて長く戻れなくなる。
for (const r of MORE.k03_gifu?.rows || []) {
  if (['降りを聞かぬ城兵', '石田の加勢', '七曲りの坂', '水の手の門', '二の丸の門'].includes(r.fight?.title)) r.fight.noRefill = true;
  // 水の手と七曲りの城兵が遠い曲輪に留まると、印を追っても門や石垣を越えられない。
  // 出撃する隊は本人へ向かわせ、兵数や刻限は変えない。
  if (r.fight) {
    for (const foe of r.fight.foes) foe.hunt = true;
    for (const wave of r.fight.later || []) for (const foe of wave.foes || []) foe.hunt = true;
    // 12/20 04:50 UTC クラウド岐阜城（act bot --mobile 0438-2 の450秒★★「持ち場の印に着いて六秒なにも起きない」）：続きの段「石田の加勢」「降りを聞かぬ城兵」は
    //   先の組を十五秒ほどで崩すと、後の組（t 35・30）まで「持ち場」のピンの上で二十秒待ち、段の上限四十秒の五秒前に後の組が出ていた。
    //   手取川と同じく、先の組が皆崩れたら後の組を刻を待たずに出す（人数・強さは同じ）。?k03wc=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k03wc=0\b/.test(location.search))) for (const wave of r.fight.later || []) wave.whenClear = true;
  }
}
// 12/05 20:15 UTC クラウド岐阜城（K582 一戦4〜7分：せっかち・歴史好き bot --mobile 1956 の二本＝550・540秒。⑤の勝ちが353・343秒と遅れた回も続きの段五つを
//   四十秒ずつ全部重ねた）：樫井・河田・鴫野と同じく endBy 415（戦の秒）で続きの段を七分に収める。早く⑤を勝った回は五段のまま。?k03end=old で前
// 続きの各段は寄せ手が道に詰まっても刻限で収める。一戦の経過時間で段を飛ばさず、すべての目標を遊べるようにする。
// 12/12 11時 クラウド岐阜城（act bot --mobile 1014 の498秒★★「続きの段の行き先の印に着いて六秒なにも起きない」＝段「―」の休みの行が六秒）：
//   樫井・八尾・道明寺と同じく休みの行を三秒に（台詞は0.5秒から3.5秒・次の段の札で右上は切れない）。?k03rest=old で前
const K03REST = !(typeof location !== 'undefined' && /[?&]k03rest=old\b/.test(location.search));
// 12/12 15時半 クラウド岐阜城（せっかち bot --mobile 1526 の545秒：続きの段「二の丸の門で退き口を塞ぐ城兵」の出所が二の丸の北東の角の外 (-48,14) になり、
//   本人を北の石垣の外（1511・1253・0336 で三百秒詰まった所）へ誘い込んでいた）：二の丸〜上台所の間（x -76〜-34）で北の石垣の外（z>6）に選ばれた出所は、
//   同じ x の道の側 (z 2) へ戻す（歩けない所なら元のまま）。?k03cf=0 で前
const K03CF = !(typeof location !== 'undefined' && /[?&]k03cf=0\b/.test(location.search));
const k03Clamp = (rt, q) => (q.x > -76 && q.x < -34 && q.z > 6 && rt.world?.walkable?.(q.x, 2) !== false ? { x: q.x, z: 2 } : q);
moreSteps(k03_gifu, { ...MORE.k03_gifu, followPlayer: true, hardLimit: true, ...(K03REST ? { restDur: 3 } : {}), ...(K03CF ? { clampFrom: k03Clamp } : {}) });
// 11/27 クラウド k365-cloud-09（K582）：続きの段の間は近い味方の三組を本人の脇に付ける（k652_escort.js）
// 12/05 04:45 UTC クラウド岐阜城（act bot --mobile 0435：307〜557秒の続きの段五つの間、右上の札が「本丸の門を守る秀信の旗本を討て」を済にせず並べ続けた。
//   続きの段の始めの台詞は「本丸の門の旗本は崩れた」なので、札と台詞が食い違う）：続きの段に入った所で⑤の札を済にする（勝ちの印 tracker.main は降る場面の後のまま）
{ const u0 = k03_gifu.update; k03_gifu.update = function (rt, dt) { const r = u0 ? u0.call(this, rt, dt) : undefined; k652Escort(rt, dt); if (rt.flags.k652m === 'on' && !rt.flags._s5Shown) { rt.flags._s5Shown = true; rt.objDone('s5'); } return r; }; }
// 12/05 06:55 UTC クラウド岐阜城（act bot --mobile 0640-3 の305秒★「崩れた部隊が、また戦っている」木造長政の二の丸の南の備 一・百々綱家の逆襲 flee）：
//   update で崩れた城方の刃を収めても、同じコマの斬り合い（打たれた返しの相手取り）が後から相手を持たせていた。一コマの終わりにももう一度収める（崩れた組だけ・兵は足さない）
{ const l0 = k03_gifu.lateUpdate; k03_gifu.lateUpdate = function (rt, dt) { if (l0) l0.call(this, rt, dt); for (const rg of rt.army.groups) if (rg.team === 1 && (rg.routed || rg.order === 'flee')) for (const u of rg.units) if (u.alive && !u.lastStand && (u.target || u.atk)) { u.target = null; u.atk = null; u.swing = null; u.noTarget = true; } }; }

// kaito 12/11（kaito_play_1211.md 17）：本人が段で何もしていなければ段を進めない（k1211_jibun.js・?k1211_17=0 で前）
import { jibunGate } from './k1211_jibun.js';
import { drainSteps, kStep, kCall } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { finalizeKitBatchK, villageK, hutK } from './props.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
import { sideGuard } from './guard_refill.js';
// 12/19 07:45 UTC クラウド岐阜城（act bot --mobile 0734-2：③の間に本人が旗本を追って二の丸の櫓門を抜け、④の193〜1023秒を上台所の南 (-41,-10) で過ごした。
//   ④の行き先の印（櫓門の前 -66,-2）の十歩内に一度も戻らず討ち取りも0なので、k1211_jibun が④の明けを八百三十秒預かったままにした）：
//   ④は本人が櫓門を抜けて二の丸〜上台所の内（x −64〜−15・|z|<12）に立てば、門を越えて務めた事にする（段の明けの物差しは前のまま）。?k1219j4=0 で前
const K1219J4 = !(typeof location !== 'undefined' && /[?&]k1219j4=0\b/.test(location.search));
// 12/26 10:05 UTC クラウド岐阜城（08:10 の【未】③・描かずの足跡 SEED 7：③の間に本人が中腹の砦の印 (-92,-6) の十歩の輪を通らず
//   本丸の門の下 (-13,-11) まで駆け上がり、③の明けの道は満ちても k1211_jibun が預かったまま二百五十秒止まり、④で倒れた）：
//   ③も本人が中腹の砦を越えて二の丸の坂〜上台所の内（x −80〜−10・|z|<14）に立てば、砦を越えて務めた事にする（④の K1219J4 と同じ考え）。?k03j3=0 で前
const K03S2K = !(typeof location !== 'undefined' && /[?&]k03s2k=0\b/.test(location.search));   // 12/27 ②の手勢三人の囲み
const K03S5K = !(typeof location !== 'undefined' && /[?&]k03s5k=0\b/.test(location.search));   // 12/27 ⑤の旗本三人の囲み
const K03H5 = !(typeof location !== 'undefined' && /[?&]k03h5=0\b/.test(location.search));
const K03F5 = !(typeof location !== 'undefined' && /[?&]k03f5=0\b/.test(location.search));
const K03DL = !(typeof location !== 'undefined' && /[?&]k03dl=0\b/.test(location.search));
const K03S4M = !(typeof location !== 'undefined' && /[?&]k03s4m=0\b/.test(location.search));   // 12/27 ④の六割は三人討つまで
const K03FJP2 = !(typeof location !== 'undefined' && /[?&]k03fjp2=0\b/.test(location.search));   // 12/27 ⑤の刃を収めた備の囲み
const K6OSAME = !(typeof location !== 'undefined' && /[?&]k6osame=0(&|$)/.test(location.search));   // 12/31 刃を収めさせた備を、共通の寄せの仕組みに使わせない（fujinBack）
const K03AO = !(typeof location !== 'undefined' && /[?&]k03ao=0\b/.test(location.search));
const K03FL = !(typeof location !== 'undefined' && /[?&]k03fl=0\b/.test(location.search));
const K03G4 = !(typeof location !== 'undefined' && /[?&]k03g4=0\b/.test(location.search));
const K03J3 = !(typeof location !== 'undefined' && /[?&]k03j3=0\b/.test(location.search));
jibunGate(k03_gifu, { withAllies: true, ...(K1219J4 || K03J3 ? { ok: (rt, n) => { const P = rt.player?.u?.pos; if (!P) return false;
  if (K1219J4 && n === 4 && P.x > -64 && P.x < -15 && Math.abs(P.z) < 12) return true;
  return K03J3 && n === 3 && P.x > -80 && P.x < -10 && Math.abs(P.z) < 14; } } : {}) });
const K1212FK0 = typeof location !== 'undefined' && /[?&]k1212fk=0\b/.test(location.search);
const K1212ASQ0 = typeof location !== 'undefined' && /[?&]k1212asq=0\b/.test(location.search);

// 12/12 22時 クラウド岐阜城（act bot --mobile 2125 の785秒・2152 の713秒★★「取って返す新手」20〜23人が本丸の内で一点に重なる・qualityAbstract 13〜18）：
//   寄せ先の直し（k780WaveTick）では効かず、根は考えの間引き（qualityAbstract）の兵が押し合いを通らず狭い本丸の内で座へ潰れる型。
//   関ヶ原・山中城・一宮城と同じく、攻める組の遠い兵の重なりを解く（army_move.js farSeparateIdleAttack・守りの立ち位置は動かさない）。?k03fs=0 で前
k03_gifu.farSeparateIdleAttack = !(typeof location !== 'undefined' && /[?&]k03fs=0\b/.test(location.search));
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k03_gifu, [['岐阜城の本丸', HON], ['二の丸', NI], ['千畳敷', OTE], ['城下', SHITA]]);
