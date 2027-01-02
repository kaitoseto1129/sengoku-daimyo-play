// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md 6章）
import { maeKatta } from './cleared.js';
import { F84LEAK } from './f84_leak.js';   // 12/23 F84（?f84leak=1）
import { useTerrain } from './asset_manifest.js';
import { IK, IB_HALF, IB_SEG, IB_LIM, IB_AREA } from './inabayama/wide.js';   // 12/09 クラウドし K834
import { fujinHei } from './fujin_read.js';
import { inabaMore } from './oda_more_inaba.js';   // K674 合図の火の後の続きの段
import { siegeStages } from './siege_stages.js';
import { seenSpot } from './spawn_sight.js';
// 15分の構成（docs/oda15_plan_1108.md 5）：段の中身は inabayama/ に一段一ファイル
import { depthTick, depthBot, botUnstick } from './b_depth.js';
import { K1489 } from './k1489_task.js';
import * as k15Machi from './inabayama/machi_deguchi.js';
const K26X = !/[?&]k265=0(&|$)/.test(typeof location === 'undefined' ? '' : location.search || '');   // おかしい所 264・265・267 の台詞
import * as k15Nino from './inabayama/ninomon.js';
const G1226OD = !/[?&]g1226od=0/.test(globalThis.location?.search || '');   // 12/26 途中から続ける の直し（JPjoy・?g1226od=0 で前）
const K1212IN_OFF = typeof location !== 'undefined' && /[?&]k1212in=0/.test(location.search);   // 物差し12/12① の前
const K262_OFF = typeof location !== 'undefined' && /[?&]k262=0/.test(location.search);   // おかしい所 262 の前
// 12/12 17 UTC クラウドわ（重さ）：付け入りの始め（段3）に大手の木戸の守り 14人を一コマで組んでいた（その一コマ 77ms）→ 将と侍はその場・足軽と鉄砲は一コマ二人ずつ（enemyGroup の queue 'foot'・?k1212ioq=0 で前）
const INABA_OTE_Q = !(typeof location !== 'undefined' && /[?&]k1212ioq=0(&|$)/.test(location.search));
// 12/13 13 UTC クラウドわ（重さ・同じ付け入りの一コマの残り 46ms＝D.tsukeiri 20・A.spawn 12）：退く斎藤勢と七曲りの中・上の守りも将と侍と弓はその場・足軽と鉄砲は一コマ二人ずつ（queue 'foot'）。守りの startN は全員そろった時に数え直す。?k1213tq=0 で前
const INABA_TSUKE_Q = !(typeof location !== 'undefined' && /[?&]k1213tq=0(&|$)/.test(location.search));
// 12/18 K365 F41（稲葉山の一番長いコマ・_f19 描かず iPhone 見なし 300秒で 187.9秒 108ms＝D.tsukeiri 51・A.addUnit 33・兵 +18）：付け入りの一コマで
//   退く斎藤勢・七曲りの中と上の守り・大手の木戸の守りの将・侍・弓（十三人）をその場で組んでいた→各組の先頭一人（queueLead 1）だけその場で、
//   残りは足軽の前に並べて一コマ二人ずつ（bhelp.js の queueLead・数・並び・強さは同じ）。?f41tq=1 で入（既定は切）
const F41TQ = INABA_TSUKE_Q && typeof location !== 'undefined' && /[?&]f41tq=1(&|$)/.test(location.search);
const TQ_OPT = F41TQ ? { queue: 'foot', queueLead: 1 } : { queue: 'foot' };
import * as k15Hon from './inabayama/honmaru_seiei.js';
import * as k15Yoin from './inabayama/yoin.js';
import * as inabaItsuwa from './inabayama/itsuwa.js';   // 12/10 クラウドか：本の逸話（半兵衛の十六人）
import { KILLS, broke } from './stages.js';
import { goalsTick } from './hud_goals.js';
import { battleJin, buildBattleJin } from './b_jinkei_g1.js';
// ======================================================================
// 織田家編　稲葉山城の戦い（永禄十年八月）
// 美濃三人衆が織田方につき、信長はすぐに兵を出して稲葉山城（金華山）を囲んだ。
// 足軽は木下藤吉郎の手。①城下の井口の町に火を放つ（時刻は不明） ②大手口から打って出た斎藤勢を退ける
// ③藤吉郎について、山の裏の道（搦手）を登り、木戸の守りを破る ④本丸の脇に火を放って、大手の味方へ合図を送る
// 放火の日と翌日以後の囲みを分け、八月十五日の開城は後日談で描く
// 向き：北（-z）が金華山と本丸。南（+z）が井口の町。南西（-x・+z）の瑞龍寺山に信長の本陣。長良川は北から西へ回る
// ======================================================================
import * as THREE from 'three';
import { gradeOf, copyGrade } from './grade.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kitFence, paintGeo, WOOD_MAT, kobune, SOLIDS, solidRect } from './props.js';
import { nobori, hut, dou, kabukimon, yaguramon, yagura, tawara, campfire, palisade, village, ishigaki, sakamogi, kagaribi, dorui, dobei, kuruwaBldg, hashigo, makeKitBatch, finalizeKitBatch, makeSimpleBatch, finalizeSimpleBatch, solidSeg, carryTorches } from './props.js';
import { flagTexture, customFlag } from './textures.js';
import { stoneTex, barkTex, dirtTex, mudTex } from './nature.js';
import { RANKS } from './state.js';
import { sfx } from './audio.js';
import { reduceMotion, S, MEM_TIGHT } from './settings.js';
import { sightPoint, sightScreenUnit } from './battle_sight.js';
import { revealName } from './battle_intel.js';
import { makeTownWay } from './inabayama_town_way.js';
import { VIEW } from './viewport.js';
import { TIER } from './device_tier.js';
import { isTouch as INABA_TOUCH } from './touch.js';
import { fujinRealN, FUJIN } from './fujin_layout.js';
import { takatoMemCap } from './takato/memcap.js';   // 11/30 stall_kick 係（K659）：携帯で本物の兵を上限 250 の内へ（高遠・樫井と同じ手）
import { gauss, enemyGroup, allyGroup, nm, centerOf, wallLine } from './bhelp.js';
import { inFrameSpot } from './spawn_sight.js';
import { camp } from './b_mid.js';
import { placeGroup, placePlayer, moveOrAsk } from './b_opening.js';
import { debanTasu } from './k0102_deban.js';   // 1/02 競4-2b：本丸の守りが開戦の上限で二人に削られたまま本人を迎える（?k0102db=0 で前）
import { pressureTick } from './battle_pressure.js';
import { timeslipField, fieldGrassGeo } from './timeslip_field.js';
import { demDetail, demSample } from './dem.js';
import { yamaLift } from './yamalift.js';
import { distToPolyline, WIND_STATE } from './world.js';
import { angleDiff } from './units.js';
import { drawGroundAt, guardDrawCamera } from './render_camera.js';
import { rockShape, rockTuftShape, groundRocks } from './rock_shape.js';

// 実測地形（国土地理院 標高タイル下ごしらえ）：金華山の本当の尾根・谷の形に混ぜる（城の部品の位置はそのまま）。
// いつも使う（quality-upgrade-plan 束2。DEM_ON の分かれはやめた）。最初の画面を軽くするため遅れて読む（他の戦と同じやり方）
let DEM = null;
// 読めた時・外れた時は、前に作った高さの覚えを捨てて作り直す（実測の無い高さが残らないように）
useTerrain('dem_inabayama', (data) => { DEM = data; DEM_MT.ring = null; CASTLE_HEIGHT = null; BENCHED = null; LIFT.rise = null; });
import { reset as flReset, addRamp, rampAt, groundAt } from './floors.js';
import { monomi, goten, horiboriHeight } from './castle_parts.js';
import { heightOf, inPoly, buildCastlePlanSteps, garrisonKuruwa, makeLordKeep } from './castle_plan.js';
import { makeRockTraps } from './siege_rocks.js';
import { tickTabas, tabaInteractTick, makeTabaAdvance, tabaGeo, tabaMat, addTaba, patchGunCover } from './taketaba.js';
import { makeButai, adoptGroup, butaiTick, lightClash } from './butai.js';
import { makeSiegeZones, ZONE_STATE } from './siege_zones.js';
import { makeNawabari } from './nawabari.js';
import { makeDefenseAI } from './siege_ai.js';
import { siegePath, sectionTaken } from './siege_path.js';
import { HON, NI, TSUKE, OTE, ROAD, KARA, TOWER, INABAYAMA_PLAN as INABAYAMA_BASE_PLAN, HYAKU, FUNA, HON_GATE_OUT, IRI, NAKA, NIMON, LAYERS, INABAYAMA_HIST, MATSU, DEMARU, UMAYA, YAKATA, NI_ROAD, TOP_ROAD, CASTLE_PATHS, NANA_FROM, NANA_TO, OTE_UP, SB4 } from './castles/inabayama.js';
import { NAKA as NAKA_ROOMS } from './naka.js';
import { isEn, addEn } from './i18n.js';
import { drainSteps, kMap } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { makeLordKeepK } from './castle_plan.js';
import { enemyGroupK, wallLineK, allyGroupK } from './bhelp.js';
import { gotenK } from './castle_parts.js';
import { finalizeKitBatchK } from './props.js';
import { campK } from './b_mid.js';
// 12/12 F44（K564 記憶：戦を止めても稲葉山の戦が丸ごと残った＝旗の絵の控え flagInfo の描き足し customs が、ここの空の描き () => {} を持ち、
//   その閉包が setup の場（rt）ごとつかんでいた。旗の絵は戦を跨いで残るので、戦（兵・草木・形）も残った）。何も描かない描きは場を持たない一つの関数を渡す。?f44cf=1 の時だけ（既定は前のまま）
const F44CF = !(typeof location !== 'undefined' && /[?&]f44cf=0(&|$)/.test(location.search));   // 12/12 司令塔の認めで既定入り（?f44cf=0 で前）
const INABA_GUIDE_NOOP = () => {};
const K1211IN5 = typeof location === 'undefined' || !/[?&]k1211in5=0(&|$)/.test(location.search);   // 12/11 kaito_play_1211 の5：話す前の斬り合いを止める
const K1497IB = !/[?&]k1497ib=0(&|$)/.test(globalThis.location?.search || '');
const K1217IBH = typeof location === 'undefined' || !/[?&]k1217ibh=0(&|$)/.test(location.search);   // 12/17 クラウドか：霞の二度目を支度の組みの前へ
const K1211IN6 = typeof location === 'undefined' || !/[?&]k1211in6=0(&|$)/.test(location.search);
// 12/11 クラウドし（kaito_play_1211 の30・31 の残り）：七曲りの登りで列が角ごとに後列を待ち、木戸の下で本人より四十m 遅れた。?k1211in7=0 で前
const K1211IN7 = typeof location === 'undefined' || !/[?&]k1211in7=0(&|$)/.test(location.search);
// 12/11 クラウドし：木戸の前の斬り合い・入口曲輪で本人の回りの味方が0〜27→背の見えない道の点から寄せ手の一組を本人の所へ駆け上がらせる。?k1211in8=0 で前
const K1211IN8 = typeof location === 'undefined' || !/[?&]k1211in8=0(&|$)/.test(location.search);
// 12/11 クラウドし 三：入口曲輪の上（490秒より先）で駆け上がる組が六組で尽き、中枢曲輪の守りが出た後は本人の三十m 内の味方 2〜5・敵 30〜36→
//   入口曲輪・中枢曲輪の段（ninomon）の間は十二組まで・本人の三十m 内の味方が十二人より少ない間・十八秒ごとに送る。?k1211in9=0 で前
const K1211IN9 = typeof location === 'undefined' || !/[?&]k1211in9=0(&|$)/.test(location.search);
const K1211IN10 = typeof location === 'undefined' || !/[?&]k1211in10=0(&|$)/.test(location.search);
// 12/11 クラウドし 五：入口曲輪・中枢曲輪の段で駆け上がる組が本人の二十m 下・四十〜七十m 後ろの道で列の遅れ待ちのまま討ち減り、三十m 内の味方 0〜4・敵 41〜50 だった
//   〔組の要は道の終わりまで進むが、兵は七曲りの切岸の下に止まったまま動けなかった〕
//   →この段は本人の後ろの近い見えない道の点（十二m より遠く・本人より十m 内の低さ）から送り、そこが無い時は待つ。切岸の下で止まった組の兵も、
//   見えない所なら同じ点へ置き直す（見えない所の置き直し＝ninoLift と同じ手）。着いたら本人の六m 手前を持ち場に。?k1211in11=0 で前
const K1211IN11 = typeof location === 'undefined' || !/[?&]k1211in11=0(&|$)/.test(location.search);
// 12/11 クラウドし 六：入口曲輪の段で本人が木戸の外の坂（七曲りの最後の角 (21,-45) の辺り）へ押し戻されると、ピンは喰違いの口の二つ目の角 (11,-56) を
//   指し、丸馬出しの弧の東の端を斜めに越える向きで、act bot --mobile は弧の外で三十秒止まり命を削られた（描かずの探り _k1211in12_probe.mjs 467〜508秒）。
//   木戸の外の坂（丸馬出しの奥の線より外）にいる時は、七曲りの最後の角→口の入り（弧の東の端の内）の区間も辿り、口の入りを先に指す。
//   bot の道の番も、本人が道を戻った時は今の角へ戻す。?k1211in12=0 で前
const K1211IN12 = typeof location === 'undefined' || !/[?&]k1211in12=0(&|$)/.test(location.search);
// 12/11 クラウドし 八：入口曲輪の段で木戸の下にいる本人を木戸の内の広場へ三十三m 一息に移していた（ninoLift・act bot --mobile (16,-47)→(-6,-71)・K667「ワープは全部禁止」）
//   →一息に移さず、喰違いの口の道の角を順に一秒に四歩半で滑らせて木戸の内へ上げる（同じ戦の K667 の backGlide の型・十五秒で打ち切り）。
//   移さずに声だけにした版は、act bot --mobile が木戸の下に二百秒あまり留まり塀の裏の鉄砲（傷151）で倒れた。?k1211in14=0 で前
const K1211IN14 = typeof location === 'undefined' || !/[?&]k1211in14=0(&|$)/.test(location.search);
// 12/11 クラウドし 九：喰違いの口〜木戸の内で塀の裏の城方の鉄砲衆（K826）が十三m から撃ち下ろし、act bot --mobile が二本とも命の八割を鉄砲で失い倒れた（傷 110・151）
//   →付け入り〜入口曲輪の段（step 3）の間、二十m 内の塀の裏からの当たりは撃ち下ろしの死角として三割（岩石城 k1211gan と同じ型・撃つ数と音は同じ）。?k1211in15=0 で前
const K1211IN15 = typeof location === 'undefined' || !/[?&]k1211in15=0(&|$)/.test(location.search);
// K516 英語版：英語の時だけ稲葉山の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_inabayama.js').then((m) => addEn(m.default)).catch(() => {});


// 曲輪と物見の位置は保ち、下の急坂だけを西へ折り返す。この戦だけの道。
// 折り返しの間を二十歩あけ、折れを二つの角で回る。
// 鋭い折れの内側で上下の肩が重なると、道の内まで横向きの崖になる。
const KARA_LEGS = [
  [KARA[0], [-6, -10], [-68, -10], [-68, -36], [-26, -36], [-26, -58], KARA[1]],
  [KARA[1], [-92, -50], [-92, -72], [-66, -72], [-66, -90], KARA[2]],
  [KARA[2], [-82, -110], KARA[3]],
  [KARA[3], [-54, -140], [-26, -140], KARA[4]], [KARA[4], KARA[5]],
];
const KARA_TRAIL = KARA_LEGS.flatMap((p, i) => i ? p.slice(1) : p);
const INABA_PATHS = CASTLE_PATHS.map((p) => p === KARA ? KARA_TRAIL : p);
const INABA_CLIMB_MAP = [KARA_TRAIL];
const INABA_NANA_MAP = [ROAD];
// 木戸前の逆茂木も、曲輪外周と同じく枝先まで地面で支える。
// 七曲りを横切る枝や、切岸をまたいで伸びる幹は作らない。
function inabaGateSakamogi(world, x, z, rot, span) {
  const c = Math.cos(rot), s = Math.sin(rot);
  let low = Infinity, high = -Infinity;
  for (const across of [-span / 2 - 1, 0, span / 2 + 1]) for (const ahead of [-1, 2, 5.5]) {
    const px = x + across * c + ahead * s, pz = z - across * s + ahead * c;
    const y = world.heightAt(px, pz);
    low = Math.min(low, y); high = Math.max(high, y);
    if (high - low > 0.8) return false;
    for (const path of INABA_PATHS) if (distToPolyline(px, pz, path) < 4.5) return false;
  }
  return true;
}
// 新しい折れが腰曲輪の柵を横切る口も、この戦の縄張りだけに足す。
const INABAYAMA_PLAN = { ...INABAYAMA_BASE_PLAN, exactGapEdges: true,
  // 主殿も館・本堂と同じく、表の中央から広間へ通る引き分け障子口にする推定。
  // 狭く片寄った既定の戸口を使わず、外壁・上がり台・室内の障子を同じ幅と軸へ揃える。
  // 共通室内へ寸法だけ渡し、引き溝・開閉の札・動く戸の当たりを使い回す。
  lordSeat: { ...INABAYAMA_BASE_PLAN.lordSeat,
    ...(S.quality === 'high' ? { doorX: 0, entryW: 2.4 } : {}),
  },
  // 切岸に逆茂木を自動で並べると、地面の高低差で幹が巨大な黒い針になる。
  // 枝先まで支えられる緩い地面だけに置き、裏道の通り口も空ける。
  sakamogiMaxRise: 0.8,
  // 土塁は歩く地面に含まれる。別の土の帯を重ねず、曲輪の内外も同じ高さでつなぐ。
  terrainBanks: true, continuousEdges: true,
  paths: INABA_PATHS.map((pts) => ({ pts })),
  // 岐阜市の令和七年度調査で一ノ門北側の竪堀（幅約八・五メートル）が確定。
  // https://www.city.gifu.lg.jp/info/kouhou/1001155/1037037/1038015/1038019.html
  // 市は斎藤期の構築と信長期の埋め立てを推定。攻略前の開いた堀として補う。
  // 斎藤期の登城路は堀の手前から尾根へ迂回したとされる。位置・長さ・深さは推定。
  // 大手道・東の尾根道・曲輪の平場から離し、既存の地面と堀の仕組みを使う。
  hori: [...INABAYAMA_BASE_PLAN.hori,
    { kind: 'tatebori', pts: [[14, -80], [24, -80]], w: 8.5, deep: 2.8 },
    // 入口脇の短い窪みで終わらせず、東斜面の下方にも溝を続ける。
    // 市の調査では一ノ門北側の東側斜面下方にも竪堀を確認。
    // https://www.city.gifu.lg.jp/_res/projects/default_project/_page_/001/021/639/r7genthikoukai.pdf
    // 間の尾根道は遊びの通行口として掘り残す。延長の位置・長さ・深さは推定。
    // 道の中心から十歩以上、曲輪の縁から十三歩離し、戦う場所を削らない。
    // 11/14 クラウドわ（K289 写真）：元の [[52,-80],[92,-80]] は斜面の落ちる向きから約四十度ずれ、上半分は等高線に沿う横堀になって、
    //   谷側の縁が堀の底より低く溝に見えなかった。地面の落ちる向き（高さの勾配）をたどった線に替え、竪に落ちる溝にした。道の中心から十五歩以上。
    { kind: 'tatebori', pts: [[60, -84], [62, -90], [65, -95], [68, -100], [72, -104], [77, -109]], w: 8.5, deep: 2.8 },
  ],
  kuruwa: INABAYAMA_BASE_PLAN.kuruwa.map((k) => {
    // 古い裏道の口を混ぜず、実際に歩く全ての道から口を取り直す。
    const poly = k.wallPoly || k.poly;   // 口の辺の番号は、柵の線（wallPoly があればそれ）で数える
    const gaps = [];
    for (const path of INABA_PATHS) for (let j = 1; j < path.length; j++) {
      const a = path[j - 1], b = path[j], dx = b[0] - a[0], dz = b[1] - a[1];
      for (let i = 0; i < poly.length; i++) {
        const c = poly[i], e = poly[(i + 1) % poly.length], ex = e[0] - c[0], ez = e[1] - c[1], cross = dx * ez - dz * ex;
        if (Math.abs(cross) < 0.00001) continue;
        const qx = c[0] - a[0], qz = c[1] - a[1], t = (qx * ez - qz * ex) / cross, u = (qx * dz - qz * dx) / cross;
        if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const x = a[0] + dx * t, z = a[1] + dz * t;
        const near = gaps.find((p) => p.edge === i && Math.hypot(p[0] - x, p[1] - z) < 6);
        if (near) { near[0] = (near[0] + x) / 2; near[1] = (near[1] + z) / 2; }
        else { const mouth = [x, z]; mouth.edge = i; gaps.push(mouth); }
      }
    }
    // 中心線の交点だけでは、斜めに横切る口や角の脇へ柵が残る。
    // 列が避ける肩（四・四歩）と杭の太さまで空け、見える柵と当たりを一緒に切る。
    // 近い口を平均せず並べ、重なる切り口は城の共通処理でつなぐ。
    if (k.wall) for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5));
      for (let j = 0; j <= steps; j++) {
        const x = a[0] + (b[0] - a[0]) * j / steps, z = a[1] + (b[1] - a[1]) * j / steps;
        if (distToPolyline(x, z, KARA_TRAIL) >= 5
          || gaps.some((p) => p.edge === i && Math.hypot(p[0] - x, p[1] - z) < 2)) continue;
        const mouth = [x, z]; mouth.edge = i; gaps.push(mouth);
      }
    }
    return { ...k, gapAt: gaps.length ? gaps : null };
  }),
};
let KARA_GRADES = [];
// 列の脇で避けても切岸へ落ちない肩と、山肌へ戻す幅。この戦の裏道だけに使う。
const KARA_SHOULDER = 4.4, KARA_BLEND = 16;   // 10/28 夜：22→16。水手道の肩を広く均すと、山上の西が幅広い平らな台に見えた
// 戻り値と区間は使い回す。道の左右を水平にし、横向きの貼り付きも防ぐ。
const KARA_SAMPLE = { y: 0, d: Infinity, grade: 0, dx: 0, dz: 0, leg: -1 };
// 11/21 K564（クラウドし）：karaSample は読み込みの地形で約17万回呼ばれ、毎回すべての区間の囲いを見ていた。
// 8m 升ごとに「囲いが升に掛かる区間」の番号を小さい順に覚え、その升の分だけ見る（同じ区間を同じ順に見るので答えは同じ）
const KARA_CELL = 8;
let KARA_GRID = null;
function karaCell(x, z) {
  const G = KARA_GRADES;
  if (!KARA_GRID || KARA_GRID.grades !== G || KARA_GRID.len !== G.length) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const q of G) { x0 = Math.min(x0, q.x0); x1 = Math.max(x1, q.x1); z0 = Math.min(z0, q.z0); z1 = Math.max(z1, q.z1); }
    const nx = G.length ? Math.ceil((x1 - x0) / KARA_CELL) + 1 : 0, nz = G.length ? Math.ceil((z1 - z0) / KARA_CELL) + 1 : 0;
    const cells = Array.from({ length: nx * nz }, () => []);
    for (let i = 0; i < G.length; i++) {
      const q = G[i];
      const ia = Math.floor((q.x0 - x0) / KARA_CELL), ib = Math.floor((q.x1 - x0) / KARA_CELL);
      const ja = Math.floor((q.z0 - z0) / KARA_CELL), jb = Math.floor((q.z1 - z0) / KARA_CELL);
      for (let j = ja; j <= jb; j++) for (let k = ia; k <= ib; k++) cells[j * nx + k].push(i);
    }
    KARA_GRID = { grades: G, len: G.length, x0, z0, nx, nz, cells, none: [] };
  }
  const g = KARA_GRID, ix = Math.floor((x - g.x0) / KARA_CELL), iz = Math.floor((z - g.z0) / KARA_CELL);
  if (!(ix >= 0 && ix < g.nx && iz >= 0 && iz < g.nz)) return g.none;
  return g.cells[iz * g.nx + ix];
}
function karaSample(x, z) {
  const out = KARA_SAMPLE; out.d = Infinity;
  let nearest = -1;
  const cell = karaCell(x, z);
  for (let c = 0; c < cell.length; c++) {
    const i = cell[c], q = KARA_GRADES[i];
    if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue;
    const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2));
    const hx = x - q.ax - q.dx * t, hz = z - q.az - q.dz * t, d = Math.sqrt(hx * hx + hz * hz);   // 12/05 sanae K214：hypot は遅い
    if (d < out.d) { nearest = i; out.d = d; out.y = q.ya + (q.yb - q.ya) * t; out.grade = (q.yb - q.ya) / q.len; out.dx = q.dx / q.len; out.dz = q.dz / q.len; }
  }
  // 道の中心では近い区間だけを採る。折り返しの間の山肌では、
  // 同じ距離の区間を混ぜる。最寄りが替わる線に縦の壁を作らない。
  if (nearest >= 0 && out.d < KARA_BLEND) {
    let weight = 0, y = 0, grade = 0, dx = 0, dz = 0;
    // 道の肩は保ち、折り返しの間では広く高さを混ぜる。
    // 高低差の大きい二本の道を細い帯だけでつなぐと、尖った壁が残る。
    const blend = KARA_SHOULDER + Math.max(0, out.d - KARA_SHOULDER) * 1.6;
    for (let c = 0; c < cell.length; c++) {
      const q = KARA_GRADES[cell[c]];
      if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue;
      const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2));
      const d = Math.hypot(x - q.ax - q.dx * t, z - q.az - q.dz * t);
      // 距離の差で重みを切ると、角の内側で高さが急に替わる。
      // 距離の二乗で緩く混ぜ、道幅の中に歩けない折れ目を作らない。
      const w = Math.exp(-(d * d - out.d * out.d) / (blend * blend));
      weight += w; y += (q.ya + (q.yb - q.ya) * t) * w;
      grade += (q.yb - q.ya) / q.len * w; dx += q.dx / q.len * w; dz += q.dz / q.len * w;
    }
    out.y = y / weight; out.grade = grade / weight;
    const len = Math.hypot(dx, dz) || 1;
    out.dx = dx / len; out.dz = dz / len;
  }
  out.leg = nearest;
  return out;
}
// 11/21 K564（クラウドし）：W.heightAt は兵ごとに毎コマ「裏道の帯の中か」を karaSample で確かめていた（区間を二周）。
// 4m 升の中心で帯から KARA_BLEND＋升の半対角より遠ければ、升の中のどこも帯の外（区間の囲いは KARA_BLEND の2.5倍あるので取りこぼさない）。
// 遠い升は覚えて karaSample を飛ばす。帯の中・近い升は今までどおり調べるので高さは変わらない。
const KARA_FAR_CELL = 4;
let KARA_FAR = null;
function karaInBlend(half, x, z) {
  const n = Math.ceil(half * 2 / KARA_FAR_CELL);
  if (!KARA_FAR || KARA_FAR.grades !== KARA_GRADES || KARA_FAR.n !== n) KARA_FAR = { grades: KARA_GRADES, n, half, cell: new Uint8Array(n * n) };
  const ix = Math.min(n - 1, Math.max(0, Math.floor((x + half) / KARA_FAR_CELL))), iz = Math.min(n - 1, Math.max(0, Math.floor((z + half) / KARA_FAR_CELL)));
  const k = iz * n + ix;
  let f = KARA_FAR.cell[k];
  if (f === 0) {
    const cx = -half + (ix + 0.5) * KARA_FAR_CELL, cz = -half + (iz + 0.5) * KARA_FAR_CELL;
    f = KARA_FAR.cell[k] = karaSample(cx, cz).d > KARA_BLEND + KARA_FAR_CELL * 0.7072 ? 1 : 2;
  }
  return f === 2 && karaSample(x, z).d < KARA_BLEND;
}

// 折れを通り過ぎて次の区間に入った時も案内を進める。別の高さの道へは飛ばさない。
function roadCornerPassed(world, p, path, i, radius) {
  const a = path[i];
  // 折れの肩は隣の区間と高さを混ぜている。中心線の高さだけと
  // 比べると、道の上にいるのに未到着となる。本人の足場で照合する。
  const grounded = Math.abs(p.y - world.heightAt(p.x, p.z)) < 2;
  if (Math.hypot(p.x - a[0], p.z - a[1]) < radius && grounded) return true;
  // すぐ先の区間へ出た時だけ進める。先の全区間を探すと、
  // 折り返しの向こうに寄っただけで間の角を全て通過扱いにしてしまう。
  if (i + 1 < path.length) {
    const a = path[i], b = path[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    if (!l2) return false;
    const t = ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / l2;
    if (t <= 0 || t > 1) return false;
    const along = Math.min(1, t);
    const x = a[0] + dx * along, z = a[1] + dz * along;
    // 角から一・二歩を過ぎたのに、二歩まで未通過とすると案内が後ろへ戻る。
    // 次の道へ半歩入った所から認める。道幅と高さの条件は残す。
    // 兵に押されて歩ける肩へ寄っても通過を認める。移動できる幅より
    // 判定を狭めると、角を過ぎたのに印が後ろへ残り続ける。
    if (t * Math.sqrt(l2) > 0.6 && Math.hypot(p.x - x, p.z - z) <= KARA_SHOULDER - 0.6 + 0.00001 && grounded) return true;
  }
  return false;
}

// 折り返しの別の段にいる時は、先頭の知らせと目の前の敵を区別する。
function nearClimbSpot(rt, p, i, radius) {
  const x = i === 1 ? KARA_SCOUT.x : KARA[i][0];
  const z = i === 1 ? KARA_SCOUT.z : KARA[i][1];
  return Math.hypot(p.x - x, p.z - z) < radius
    && Math.abs(p.y - rt.world.heightAt(x, z)) < 4;
}

// 道を外れた時は、通ってきた区間へ戻してから折れへ向かう。
// 隣の折り返しを高さで区別し、案内と試験の遊び手で同じ的を使う。
function roadApproach(world, p, path, i, out) {
  const goal = path[i];
  const wasReturning = out.returning;
  out.x = goal[0]; out.z = goal[1]; out.returning = false;
  let near = Infinity, leg = -1, along = 0, side = 0;
  for (let j = 0; j < i; j++) {
    const a = path[j], b = path[j + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    if (!l2) continue;
    const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / l2));
    const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(p.x - x, p.z - z);
    // 肩の実際の足場と中心線には高低差がある。二歩までの差で
    // 通過済みの角を近いと判定せず、別の高さの折り返しだけを遠ざける。
    // 今歩いている区間の肩は、中心より高いことがある。本人が描く面に
    // 接地していれば、その高さの差で通過済みの角へ引き戻さない。
    const onCurrent = j === i - 1 && d <= KARA_SHOULDER - 0.6
      && Math.abs(p.y - world.heightAt(p.x, p.z)) < 2;
    const score = onCurrent ? d : d + Math.max(0, Math.abs(p.y - world.heightAt(x, z)) - 2) * 4;
    // 角のちょうど上では、入ってきた区間より出ていく区間を選ぶ。
    if (score <= near + 0.00001) { near = score; leg = j; along = t; side = d; }
  }
  // 二人の列の脇を歩いても戻れと言わない。土の道幅を外れた時だけ中央へ案内する。
  // 歩ける肩は中心から三・八歩まで。案内だけ狭くすると道の上でも戻される。
  // 戻り始めたら二・八歩まで寄せ、兵に押された時の札の往復を抑える。
  const offRoad = side > (wasReturning ? 2.8 : KARA_SHOULDER - 0.6);
  if (leg >= 0 && (leg < i - 1 || offRoad)) {
    const a = path[leg], b = path[leg + 1], dx = b[0] - a[0], dz = b[1] - a[1];
    // 戻る角へ着いたら、その先の道へ一歩進める。角そのものを指し続けると
    // 「道へ戻れ・零歩」のまま止まり、押された兵が切岸へはみ出す。
    // 11/13 クラウドか（K100 act 三回）：鋭い折れでは、通ったばかりの角の周りで入ってきた区間の方が出ていく区間より近い。
    //   角の一・二歩内でしか前へ送らず、兵に押されて角から一・五歩に立つと角を指し続け、九十〜百七十秒行き来した（七曲りの登りが八〜十四分）。
    //   通ったばかりの角（leg＝i-2）は肩の内まで前へ送り、送り先も出ていく区間へ二・五歩入れる（入ってきた区間より出ていく区間が近くなる所）。
    const justTurned = leg === i - 2, turnR = justTurned ? KARA_SHOULDER - 0.6 : 1.2;
    if (leg < i - 1 && Math.hypot(p.x - b[0], p.z - b[1]) < turnR
      && roadCornerPassed(world, p, path, leg + 1, 1.2)) {
      const c = path[leg + 2], length = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
      const step = Math.min(1, (justTurned ? 2.5 : 1.2) / length);
      out.x = b[0] + (c[0] - b[0]) * step; out.z = b[1] + (c[1] - b[1]) * step;
      out.returning = offRoad; return out;
    }
    // 肩を外れた時は真横の足場へ戻す。先へ斜めに寄せると、
    // 折れの内側の高い山肌を横切り、戻る印そのものへ歩けなくなる。
    const t = offRoad ? along : 1;
    // 戦って前の区間へ下がっただけなら、次の角へ案内する。道外れとは呼ばない。
    out.x = a[0] + dx * t; out.z = a[1] + dz * t; out.returning = offRoad;
  }
  return out;
}

// 先頭だけが木戸へ着いても、自分の道案内は消さない。
// 近い別の折り返しから守兵へ直進させず、最後の折れと高さを確かめる。
function inabaAtWoodGate(rt) {
  const p = rt.player.u.pos;
  return rt.player.u.alive && rt.player.u.hp > 0 && !rt.player.u.dying && !rt.player.u.downed && !rt.retryOpen
    && rt.flags.karaNext >= KARA_TRAIL.indexOf(KARA[4])
    && Math.hypot(p.x + 30, p.z + 118) < 14
    && Math.abs(p.y - rt.world.heightAt(-30, -118)) < 6;
}

// 七曲りも本人の折れ・高さを確かめる。先に登った列や下の段の近さでは達成しない。
function inabaAtOteGate(rt) {
  const p = rt.player.u.pos, q = OTE_WAY[0];
  return rt.player.u.alive && rt.player.u.hp > 0 && !rt.player.u.dying && !rt.player.u.downed && !rt.retryOpen
    // 11/9 二巡（織田E）：木戸の十二歩前まで登っていても、馬出しの脇を回って最後の折れの角を「通った」と見なされず、
    //   木戸の斬り合いが始まらないまま三分余り止まった（流し：七曲りの角 8 で木戸から七〜十二歩）。木戸の二十二歩内なら着いた事にする
    // 11/11 クラウドか：最後の折れ（木戸の下の角 (21,-45)）の四歩手前で、上の守り・馬出し・大手の曲輪に囲まれて四十秒立ち尽くし倒れた（act 497秒）。
    //   その角の七歩内に着けば木戸の前の斬り合いを始める（味方が追い付き、守りが崩れる）
    && (rt.flags.nanaNext >= NANA.length - OTE_WAY.length + 1 || Math.hypot(p.x - OTE.x, p.z - OTE.z) < 22
      || rt.flags.nanaNext >= NANA.length - OTE_WAY.length - 1 && Math.hypot(p.x - NANA[NANA.length - OTE_WAY.length - 1][0], p.z - NANA[NANA.length - OTE_WAY.length - 1][1]) < 7)
    && Math.hypot(p.x - OTE.x, p.z - OTE.z) < 40
    //   馬出しの上の段（木戸の折れより十歩余り高い所）へ回り込んだ時も、木戸の前に着いた事にする（流し：高さの差 17 で始まらず、上で討たれた）
    // 上の馬出しからは着けるが、木戸の下の別の段からは達成しない。
    && p.y - rt.world.heightAt(q[0], q[1]) > -6
    && p.y - rt.world.heightAt(q[0], q[1]) < 18;
}

// 守りを退けて木戸前に着いたら、最後の曲がり角へ戻さず列を待つ。
function inabaWoodGateWait(rt) {
  const F = rt.flags;
  return F.step === 3 && F.guardOn && gone(F.kguard) && inabaAtWoodGate(rt);
}

// 裏道の列は曲がり角をたどる。共通の移動は変えず、町では従来の道案内を使う。
// 11/15 クラウドし K294：麓の段丘（z 26〜30・高さ8〜12）と山すその家の台（x 10〜22・z 34〜40・高さ6）・町の間は、x −6〜30 で
//   切岸の帯（z 29〜36・歩けない所と傾き0.9超）。味方の新手（佐久間の手）が帯の向こうの敵へ真っすぐ歩き、(9,18)→(47,73)・(13,33)→(9,11) で
//   崖に当たって20秒動かなかった（act bot 138秒・16回）→ 帯を越える時だけ、西の緩い坂（x −24 の z 31〜42）を回る。（11/15 クラウドす：下の口は z44。z42 では家並みの南から西へ行く線が帯の西の端 (-18,39.5) をかすめて止まった）家の台からは南西の口 (4,40) を通る。
const SCARP_UP = { x: -24, z: 31 }, SCARP_DOWN = { x: -24, z: 44 }, SCARP_POCKET = { x: 4, z: 40 };
// 11/15 クラウドか K302：帯の東の端にも緩い坂（x 23〜24・z 28→35・高さ 9→6・傾き 0.9 未満）がある。家の台と帯の東の口の兵 (8,33) が
//   北の敵 (5,26) へ行くのに西の坂 (-24,44) へ大回りさせられ、帯の縁で20秒止まった（act bot 251秒・3回）→ 家の台（x 5〜27・z 32.5〜42）と北の段の間は東の坂を通る
const SCARP_EUP = { x: 23.5, z: 28.5 }, SCARP_EDOWN = { x: 23.5, z: 35.5 };
// 11/15 クラウドか K302：遠い行き先（使番の (-53,152)）は八つに割ると一つ目が帯の外（15m 先）へ飛び、帯の中 (8,31) で崖に当たっても越えると見なさず
//   20秒止まった（k302_stuck 137秒・251秒）→ 1.5m おきに見る（最多120）
function scarpCross(W, ax, az, bx, bz) {
  const n = Math.min(120, Math.max(8, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.5)));
  for (let i = 1; i < n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    if (x > -22 && x < 30 && z > 28 && z < 42 && (W.walkable?.(x, z) === false || W.slopeTan?.(x, z) > 0.9)) return true;
  }
  return false;
}
function scarpWay(army, u, want) {
  const g = u.group;
  if (!want || u.isPlayer || u.fleeing || u.naka || g?.team !== 0 || g.roadColumn && g.order === 'path') return null;
  const p = u.pos;
  if (p.x < -30 || p.x > 34 || p.z < 12 || p.z > 46) return null;
  const q = u._inabaScarp || (u._inabaScarp = { x: 0, z: 0, at: -1, gx: 0, gz: 0, on: false });
  if (q.at > army.time && Math.hypot(want.x - q.gx, want.z - q.gz) < 1) return q.on ? q : null;
  q.at = army.time + 0.5; q.gx = want.x; q.gz = want.z;
  const W = army.world;
  if (!scarpCross(W, p.x, p.z, want.x, want.z) || Math.abs(W.heightAt(want.x, want.z) - p.y) < 2.5) return (q.on = false, null);
  const inPocket = (x, z) => x > 8 && x < 24 && z > 32 && z < 42;
  // 11/15 クラウドす K294：帯は西へも続き（x −20〜−6 の z 34〜40）、町の家並みの南 (-16,39)・(-1,34) の兵が帯越しに北の敵へ直進して止まった。
  //   帯の北か南かは帯の線（x −20 で z 39・x 21 で z 30）で決め、北→南は緩い坂の上の口→下の口、南→北は下の口→上の口の順に回る
  // 11/16 クラウドす K302：家の台の北の縁 (7,33) は帯の線（x7 で z33.2）より北と見なされ、帯の南なのに北の段の (2,15) へ直進して
  //   20秒止まった（act bot 321秒・2回）→ 家の台の箱の中は、帯の線によらず南と見なす
  const inEast = (x, z) => x > 5 && x < 27 && z > 32.5 && z < 42;
  // 11/16 クラウドし K296：帯の切岸の面（(3,34)・(5,34) 高さ8 の歩けない升）に押し出された佐久間の手の足軽は、帯の線のわずか北と見なされて
  //   山の上の行き先 (1,20) へ直進し、(4〜6,33〜37) で二百秒うろついた（描かずの流し 291〜515秒・act bot 298秒 (9,33) で20秒）。
  //   x −2 より東の面の上（線の北2.5m まで・足元が歩けない）は南と見なし、家の台の西（x −2〜5）の南の兵も東の坂（SCARP_E）から回す
  //   （前は x 5 を境に東の坂と西の口へ交互に向かい、境で行き来した）
  const bandZ = (x) => 39 - (x + 20) * 0.215, onFace = p.x > -2 && p.z > bandZ(p.x) - 2.5 && W.walkable?.(p.x, p.z) === false;
  const north = p.z < bandZ(p.x) && !inEast(p.x, p.z) && !onFace, wantNorth = want.z < bandZ(want.x) && !inEast(want.x, want.z);
  const eastSide = (x, z) => inEast(x, z) || x > -2 && x <= 5 && z > 32.5 && z < 42;
  const nearP = Math.hypot(p.x - SCARP_POCKET.x, p.z - SCARP_POCKET.z) < 3;
  const nearUp = Math.hypot(p.x - SCARP_UP.x, p.z - SCARP_UP.z) < 3, nearDown = Math.hypot(p.x - SCARP_DOWN.x, p.z - SCARP_DOWN.z) < 3;
  const nearEUp = Math.hypot(p.x - SCARP_EUP.x, p.z - SCARP_EUP.z) < 3, nearEDown = Math.hypot(p.x - SCARP_EDOWN.x, p.z - SCARP_EDOWN.z) < 3;
  let pick;
  if (north && !wantNorth && inEast(want.x, want.z)) pick = nearEUp ? SCARP_EDOWN : SCARP_EUP;
  else if (!north && wantNorth && eastSide(p.x, p.z)) pick = nearEDown ? SCARP_EUP : SCARP_EDOWN;
  else if (inPocket(want.x, want.z) && !inPocket(p.x, p.z)) pick = north ? (nearUp ? SCARP_DOWN : SCARP_UP) : nearP ? null : SCARP_POCKET;
  else if (inPocket(p.x, p.z)) pick = nearP ? (wantNorth ? SCARP_DOWN : null) : SCARP_POCKET;
  else if (north && !wantNorth) pick = nearUp ? SCARP_DOWN : SCARP_UP;
  else if (!north && wantNorth) pick = nearDown ? SCARP_UP : SCARP_DOWN;
  else pick = null;
  if (!pick) return (q.on = false, null);
  q.x = pick.x; q.z = pick.z; q.on = true;
  // 11/16 クラウドし K302：帯の西の尻尾（x −19〜−15・z 37〜40.5）の南の縁 (-16,39) に立つ佐久間の手は、下の口 (-24,44) への直線が尻尾を横切り、
  //   20秒動かなかった（act bot 284秒・5回）。下の口へ行く直線が歩けない升に当たる時は、先に真南の z44.5（家並みの南の平ら）へ下りてから西へ
  // 東の下の口へも、面の上や切岸の際から直線が歩けない升に当たる時は、先に南の平ら（z 37.5）へ一歩下りる
  //   （面の際の升は幅半m ほどなので、四十cm 刻みで見る）
  if (pick === SCARP_EDOWN && !north && p.z < 37.5) {
    const n = Math.ceil(Math.hypot(pick.x - p.x, pick.z - p.z) / 0.4);
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (W.walkable?.(p.x + (pick.x - p.x) * t, p.z + (pick.z - p.z) * t) === false) { q.x = p.x; q.z = 37.5; break; }
    }
  }
  if (pick === SCARP_DOWN && !north && p.z < 44 && p.x > SCARP_DOWN.x + 2) {
    for (let i = 1; i < 12; i++) {
      const t = i / 12;
      if (W.walkable?.(p.x + (pick.x - p.x) * t, p.z + (pick.z - p.z) * t) === false) { q.x = p.x; q.z = 44.5; break; }
    }
  }
  return q;
}
function inabaMoveWay(army, u, want, fightApproach = false) {
  // 11/16 クラウドし K296：付け入り（段3）の後は INABA_TSUKE.on が戦の終わりまで立ち、麓の切岸の帯の回り道（scarpWay）も止まっていた。
  //   坂井政尚が帯の面 (14,33) から山の上の行き先 (-29,0) へ直進して20秒止まった（act bot 311秒・3回）→ 帯の回り道だけは付け入りの後も使う
  //   （七曲りの列は roadColumn の path で外れ、帯は麓 z 28〜42 だけなので、付け入りの道には掛からない）
  if (!want) return want;
  if (INABA_TSUKE.on) return scarpWay(army, u, want) || want;
  const g = u.group;
  // 11/15 クラウドか K302：搦手の段（step 3〜）で、固めたはずの麓の味方の新手が共通の号令で attack に戻り、山の上の敵 (-31,1) へ
  //   麓の町 (-16,39) から直進して20秒止まり、12人が (-8,44) に重なった（act bot 255秒・19回）。麓（z>8・高さ20未満）から
  //   六m より高い所・七曲りの上（z<8）へ向かう時は、その場に立って麓を固める（近づく敵とは共通の斬り合いで戦う）
  if (INABA_FOOT.step >= 3 && !u.isPlayer && !u.fleeing && g?.team === 0 && g.name === '味方の新手' && u.pos.z > 8 && u.pos.y < 20
    && (want.z < 8 || army.world.heightAt(want.x, want.z) - u.pos.y > 6)) {
    const h = u._inabaFoot || (u._inabaFoot = { x: 0, z: 0 });
    h.x = u.pos.x; h.z = u.pos.z;
    return h;
  }
  // 騎馬も、戦う時と列を解いて持ち場へ並ぶ時に同じ角を回る。
  // 徒歩の追撃だけを制限すると、馬と待機中の味方が切岸へ直進してしまう。
  // 町と曲輪の平場、敗走の経路は従来どおり。
  if ((!u.isPlayer || fightApproach) && !u.fleeing && !u.naka && u.pos.z < 28 && u.pos.y > 20 && !inabaClearing(u.pos.x, u.pos.z)
    && (fightApproach || u.target || g?.team === 1 || g?.roadColumn && g.order !== 'path')) {
    const sample = karaSample(u.pos.x, u.pos.z), leg = sample.leg;
    if (leg >= 0 && sample.d < KARA_BLEND && Math.abs(u.pos.y - sample.y) < 6) {
      const q = u._inabaFightWay || (u._inabaFightWay = { x: 0, z: 0, at: -1, gx: 0, gz: 0 });
      if (q.at > army.time && Math.hypot(want.x - q.gx, want.z - q.gz) < 0.5) return q;
      q.at = army.time + 0.25; q.gx = want.x; q.gz = want.z;
      const segment = KARA_GRADES[leg], offRoad = sample.d > 3.4;
      const to = karaSample(want.x, want.z).leg;
      // 11/14 クラウドわ K294：持ち場が折れの両側にまたがる隊（搦手の木戸の守り7人）は、全員が角の一点を行き先にして重なったまま立った（木戸前の平場は道の印の外で、行き先を区間へ写すと端で切られ、全員が区間の端の一点になる）。
      //   4m 内・同じ高さの行き先は角を回らず直に歩く（崖越しの斜め登りは高さの差で外す）
      if (Math.hypot(want.x - u.pos.x, want.z - u.pos.z) < 4 && Math.abs(army.world.heightAt(want.x, want.z) - u.pos.y) < 1.2) {
        q.x = want.x; q.z = want.z;
      } else if (offRoad) {
        // 押し合いで肩を外れたら、敵を追う前に同じ区間の足場へ戻る。
        const t = Math.max(0, Math.min(1, ((u.pos.x - segment.ax) * segment.dx + (u.pos.z - segment.az) * segment.dz) / segment.l2));
        q.x = segment.ax + segment.dx * t; q.z = segment.az + segment.dz * t;
      } else if (to !== leg && to >= 0) {
        // 隣の折れへも角を回る。壁の上にいる相手へ斜めに登らない。
        const t = to > leg ? 1 : 0;
        q.x = segment.ax + segment.dx * t; q.z = segment.az + segment.dz * t;
        // 角に着いたら隣の区間へ一歩。最寄り区間の同点で角に止め続けない。
        if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 1.2) {
          const next = KARA_GRADES[leg + (to > leg ? 1 : -1)];
          if (next) {
            const along = to > leg ? Math.min(1, 1.2 / next.len) : Math.max(0, 1 - 1.2 / next.len);
            q.x = next.ax + next.dx * along; q.z = next.az + next.dz * along;
          }
        }
      } else {
        const t = Math.max(0, Math.min(1, ((want.x - segment.ax) * segment.dx + (want.z - segment.az) * segment.dz) / segment.l2));
        const side = Math.max(-2.2, Math.min(2.2, ((want.x - segment.ax) * segment.dz - (want.z - segment.az) * segment.dx) / segment.len));
        q.x = segment.ax + segment.dx * t + segment.dz / segment.len * side;
        q.z = segment.az + segment.dz * t - segment.dx / segment.len * side;
      }
      return q;
    }
  }
  const band = scarpWay(army, u, want);
  if (band) return band;
  if (!want || u.isPlayer || u.target || u.fleeing || g?.team !== 0 || !g.roadColumn || g.order !== 'path' || g.pathIdx < 1) return townWay(army, u, want);
  const q = u._inabaWay || (u._inabaWay = { x: 0, z: 0, at: -1, gx: 0, gz: 0 });
  if (q.at > army.time && Math.hypot(want.x - q.gx, want.z - q.gz) < 0.5) return q;
  q.at = army.time + 0.25; q.gx = want.x; q.gz = want.z;
  let from = 1, to = 1, near = Infinity, goal = Infinity, px = u.pos.x, pz = u.pos.z;
  for (let i = 1; i <= Math.min(g.pathIdx, g.path.length - 1); i++) {
    const a = g.path[i - 1], b = g.path[i], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((u.pos.x - a[0]) * dx + (u.pos.z - a[1]) * dz) / l2));
    const x = a[0] + dx * t, z = a[1] + dz * t;
    const d = Math.hypot(u.pos.x - x, u.pos.z - z) + Math.abs(u.pos.y - army.world.heightAt(x, z));
    if (d < near) { near = d; from = i; px = x; pz = z; }
    const t2 = Math.max(0, Math.min(1, ((want.x - a[0]) * dx + (want.z - a[1]) * dz) / l2));
    const x2 = a[0] + dx * t2, z2 = a[1] + dz * t2, d2 = Math.hypot(want.x - x2, want.z - z2);
    if (d2 < goal) { goal = d2; to = i; }
  }
  if (Math.hypot(u.pos.x - px, u.pos.z - pz) > 1.8) { q.x = px; q.z = pz; }
  else if (from !== to) {
    const forward = from < to, corner = forward ? from : from - 1;
    const p = g.path[corner]; q.x = p[0]; q.z = p[1];
    // 角では二つの区間までの距離が同じになり、入ってきた区間が選ばれる。
    // 同じ一点へ止め続けず、次の区間へ一歩踏み出す。折れを飛ばして斜めに進めない。
    if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 1.2) {
      const next = g.path[corner + (forward ? 1 : -1)];
      if (next) {
        const step = Math.min(1, 1.2 / (Math.hypot(next[0] - p[0], next[1] - p[1]) || 1));
        q.x += (next[0] - p[0]) * step; q.z += (next[1] - p[1]) * step;
      }
    }
  }
  else { q.x = want.x; q.z = want.z; }
  return q;
}

// 足軽大将ほどの身分（信長で遊ぶ時は除く）：藤吉郎の手の一隊を預かる
const hi = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;

// 文化庁「瑞龍寺山頂遺跡」：金華山から延びる山稜の南西端。
// https://online.bunka.go.jp/heritages/detail/231028
// 方位を合わせ、町との距離は戦場の範囲へ圧縮する。本陣・旗本・開始位置はこの一点を共有。
const ZUI = { x: -55, z: 150 };           // 瑞龍寺山（信長の本陣）
// 公記の瑞龍寺山からの囲みを参考に、城へ向く本陣として補う。細かな向きは推定。
// https://kininaruart.com/artist/shincho/n0.html （首巻「稲葉山御取り候事」）
// 備え表だけ真北へ向けず、既存の床几・旗本・遠景と同じ向きを使う。
const ZUI_FACING = Math.atan2(HON.x - ZUI.x, HON.z - ZUI.z);
// 公記の囲みは城外。攻城開始前の池田勢を、守備曲輪と並ぶ山腹へ先回りさせない。
// 東の山裾の控えへ下げ、備え表と実際の兵で同じ位置を使う。池田の持ち場自体は推定。
const IKEDA_YOSE = { x: 112, z: 40 };
const SAKUMA_YOSE = { x: 80, z: 60 };
// 公記の四方の囲みに合わせ、控えは一律の北や真西でなく山城を向く。
// 各将の持ち場・向きは推定。設営時の向きだけを備え表と兵で共有する。
// https://kininaruart.com/artist/shincho/n0.html （首巻「稲葉山御取り候事」）
const IKEDA_FACING = Math.atan2(HON.x - IKEDA_YOSE.x, HON.z - IKEDA_YOSE.z);
const SAKUMA_FACING = Math.atan2(HON.x - SAKUMA_YOSE.x, HON.z - SAKUMA_YOSE.z);
// 森・坂井の寄せ手も、放火と囲みの間は山腹へ先回りさせない。
// 山そのものが要害だったことは岐阜市の史跡解説を参照。各将の持ち場は推定。
// https://www.city.gifu.lg.jp/kankoubunka/bunkazai/1005557/1005558.html
// 麓の鹿垣より南、町の家と道の外で構える。備え表と実際の兵で座標を共有する。
const MORI_YOSE = { x: -48, z: 48 };
const SAKAI_YOSE = { x: 68, z: 48 };
// 公記の四方の囲みに合わせ、左右の寄せ手も一律の真北でなく山城へ向ける。
// 各将の向きは推定。備え表・遠景・実兵で共用し、人数と出撃後の下知は変えない。
// https://kininaruart.com/artist/shincho/n0.html （首巻「稲葉山御取り候事」）
const MORI_FACING = Math.atan2(HON.x - MORI_YOSE.x, HON.z - MORI_YOSE.z);
const SAKAI_FACING = Math.atan2(HON.x - SAKAI_YOSE.x, HON.z - SAKAI_YOSE.z);
// 公記の三人衆は囲みの後に参着。備え表・兵・旗を同じ城外の持ち場にそろえる。
// 位置は推定。西の乱戦（中心は西六十八・北から三十）の後方に参着し、城へ向いて控える。
// 家並みと町の間に収めるため、同じ人数を幅二十四・奥行き十五の備へ並べる。
// 原文：https://ja.wikisource.org/wiki/信長公記 （首巻「いなは山御取候事」）
const MINO_YOSE = { x: -58, z: 84 };
// 四方の囲みへ参着する控えも城へ向ける。持ち場・向き・十歩の前進は推定。
// 備え表・遠景・前進先で同じ向きを使い、移動の下知で真北へ戻さない。
const MINO_FACING = Math.atan2(HON.x - MINO_YOSE.x, HON.z - MINO_YOSE.z);
const MINO_HOLD = { x: MINO_YOSE.x + Math.sin(MINO_FACING) * 10, z: MINO_YOSE.z + Math.cos(MINO_FACING) * 10 };
// 東の尾根道の守り。備え表と実際の弓の備を同じ道の上へ置く（持ち場は推定）。
const NAGAI_MAMORI = { x: HYAKU[3][0], z: HYAKU[3][1] };
// 南東の山肌でなく、直前の折れから登ってくる南西の道を向いて守る。
// 公記に道や守将の割り振りはない。仮道に沿う推定の向きを備え表と兵で共有する。
const NAGAI_FACING = Math.atan2(HYAKU[2][0] - NAGAI_MAMORI.x, HYAKU[2][1] - NAGAI_MAMORI.z);
// 西の曲輪も、折り返した道を登ってくる側へ向ける。持ち場・向きは遊びの推定。
// 公記に攻城路の記録はないため、史実の水手道とは扱わない。
const KOSHI_MAMORI = { x: -60, z: -84 };
const KOSHI_FACING = Math.atan2(KARA_LEGS[1][3][0] - KOSHI_MAMORI.x, KARA_LEGS[1][3][1] - KOSHI_MAMORI.z);
// 裏道の物見・見回り・伏兵も、古い一律の南東向きでなく、直前の折れの下り側を向く。
// 『信長公記』にこの局地戦の記録はない。仮道に沿う守り方の推定で、史実の陣図ではない。
// 道の点だけから読み込み時に求め、兵数・位置・列幅・出撃の下知は保つ。
const SCOUT_FACING = Math.atan2(KARA_LEGS[0].at(-2)[0] - KARA[1][0], KARA_LEGS[0].at(-2)[1] - KARA[1][1]);
const PATROL_FACING = Math.atan2(KARA[1][0] - KARA_LEGS[1][1][0], KARA[1][1] - KARA_LEGS[1][1][1]);
const AMBUSH_FACING = Math.atan2(KARA_LEGS[1].at(-2)[0] - KARA[2][0], KARA_LEGS[1].at(-2)[1] - KARA[2][1]);
// 櫓の射手も直下の登り道へ向ける。木戸と上の鉄砲は、折り返し後の北の曲がり角へ備える。
// 旧道の西向き・南向きを残すと、登ってくる道を横や背にしてしまう。
// 公記に搦手の局地戦の記載はなく、いずれも仮道に沿う推定。読み込み時だけ求める。
// https://kininaruart.com/artist/shincho/n0.html （首巻「稲葉山御取り候事」）
const TOWER_FACING = Math.atan2(KARA_LEGS[1].at(-2)[0] - TOWER.x, KARA_LEGS[1].at(-2)[1] - TOWER.z);
const KIDO_MAMORI = { x: -30, z: -118 };
const UPPER_GUN_MAMORI = { x: KARA[4][0] - 4, z: KARA[4][1] - 8 };
const KIDO_APPROACH = KARA_LEGS[3].at(-2);
const KIDO_FACING = Math.atan2(KIDO_APPROACH[0] - KIDO_MAMORI.x, KIDO_APPROACH[1] - KIDO_MAMORI.z);
const UPPER_GUN_FACING = Math.atan2(KIDO_APPROACH[0] - UPPER_GUN_MAMORI.x, KIDO_APPROACH[1] - UPPER_GUN_MAMORI.z);
// 二の丸は北西の仮道の入口へ備える。真東の山肌へ向けず、備え表と遠景・実兵で共有する。
// 岐阜市の史跡解説にある登城路と要所の守りを参考にした推定。斎藤期の陣図の復元ではない。
// https://www.city.gifu.lg.jp/kankoubunka/bunkazai/1005557/1005558.html
const NI_MAMORI = { x: NI.x, z: NI.z - 2 };
const NI_FACING = Math.atan2(NI_ROAD[0][0] - NI_MAMORI.x, NI_ROAD[0][1] - NI_MAMORI.z);
// 主殿は南の縁側が上がり口。旗本と城主を建物の奥へ向けず、戸口側へ向ける（姿は推定）。
const SHUDEN_FACING = 0;
// 公記は本丸の守兵の持ち場・向きを記さない。既存の西の虎口に備える遊びの推定。
// https://ja.wikisource.org/wiki/信長公記 （首巻「いなは山御取候事」）
// 真西へ一律に向けず、各持ち場から実際の入口を見る。位置・兵数・列幅は保つ。
// 設営時に使う向きだけを読み込み時に求め、戦闘中の下知や主殿の入口の守りは変えない。
const HON_MAMORI = [
  { x: HON.x - 3, z: HON.z + 2 },
  { x: HON.x - 8, z: HON.z + 3 },
  { x: HON.x + 8, z: HON.z + 1 },
].map((p) => ({ ...p, facing: Math.atan2(HON_GATE_OUT.x - p.x, HON_GATE_OUT.z - p.z) }));
// 峰続きの関係を、町の南から東の山裾へ回る低い尾根で表す。
// 尾根の線・幅・高さは圧縮した推定。町と既存の登山道を盛り上げない。
const ZUI_RIDGE = [[ZUI.x, ZUI.z], [35, 150], [110, 135], [110, 25], [65, -25]];
// 長良川は金華山の北側の天然の堀。北の流れから西岸側へ曲げる（川幅と河道は縮尺を詰めた推定）。
// 岐阜市「長良川中流域における岐阜の文化的景観」第２章の地形を参照。
// https://www.city.gifu.lg.jp/_res/projects/default_project/_page_/001/005/555/2-3syou.pdf
const NAGARA_NORTH = [[190, -176], [70, -176], [-32, -176], [-90, -162], [-133, -110]];
const NAGARA_WIDTH = 24;
// 12/09 クラウドし K834：広げた時は北の東の端と南西の端を新しい地面の端の外まで伸ばす（川が地面の途中で切れない）
const NAGARA = [...(IK === 1 ? [] : [[IB_HALF + 30, -176]]), ...NAGARA_NORTH, [-127, -30], [-139, 60], [-165, 170], ...(IK === 1 ? [] : [[-182, 235], [-196, IB_HALF + 30]])];
const NAGARA_BOX = NAGARA.reduce((b, [x, z]) => [Math.min(b[0], x), Math.max(b[1], x), Math.min(b[2], z), Math.max(b[3], z)], [Infinity, -Infinity, Infinity, -Infinity]);
// 岐阜市「長良川中流域における岐阜の文化的景観」第２章：城下町は金華山の西麓。
// https://www.city.gifu.lg.jp/_res/projects/default_project/_page_/001/005/555/2-3syou.pdf
// 遠景の二群を西麓へ寄せる。南の戦闘用の町は圧縮した仮配置のまま保つ。
// 家と煙は同じ中心を使う。家の数・形と材質の仕組みは共通で、設営時だけ作る。
// 西の家並みは南北へ伸ばし、川・山麓館・七曲り・本陣の間の戦わない場所へ収める。
// 南の一群も本陣の東の尾根上から西側へ移す。戸数・形は保ち、煙と焼け跡も追随させる。
const INABA_FAR_TOWN = [
  { x: -86, z: 96, n: 7, r: 26, rot: Math.PI / 2, seed: 67, smokeSize: 2.6 },
  { x: -98, z: 164, n: 6, r: 22, rot: Math.PI / 2, seed: 68, smokeSize: 2.4 },
];
// 『信長公記』首巻「稲葉山御取り候事」は龍興の舟による長島への退去を記す。
// https://note.com/senmi/n/n2d9649c5ce53
// 乗船地点・舟の形・隻数は不明。仮の舟着きに川舟二艘を補い、水運の口を見せる。
// 川の折れ線から城側の岸を求める。設営時だけ計算し、同寸の舟の形と材質を共用する。
function buildInabaBoats(rt) {
  let best = Infinity, cx = 0, cz = 0, tx = 0, tz = 1, downstream = 1;
  for (let i = 1; i < NAGARA.length; i++) {
    const a = NAGARA[i - 1], b = NAGARA[i], dx = b[0] - a[0], dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((FUNA.x - a[0]) * dx + (FUNA.z - a[1]) * dz) / (len * len)));
    const x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(FUNA.x - x, FUNA.z - z);
    if (d < best) { best = d; cx = x; cz = z; tx = dx / len; tz = dz / len; downstream = i; }
  }
  const nx = (FUNA.x - cx) / best, nz = (FUNA.z - cz) / best, W = rt.world;
  // 岸ぎりぎりは水深が足りず船底が川床に埋まる。城側の岸を保ち、深みへ六歩寄せる。
  const bankOff = NAGARA_WIDTH - 10;
  for (const off of [-5, 5]) {
    const x = cx + nx * bankOff + tx * off;
    const z = cz + nz * bankOff + tz * off;
    const y = W.heightAt(x, z) + W.waterDepthAt(x, z);
    const boat = kobune(x, y - 0.12, z, Math.atan2(tx, tz), 7);
    rt.scene.add(boat);
    if (off !== 5 || S.quality !== 'high') continue;
    // 公記にある舟での退去を後日の開城から示す。乗船地点・航路・速さは推定。
    // 原文掲載：https://kininaruart.com/artist/shincho/n0.html （首巻「稲葉山御取り候事」）
    // 既存の一艘だけを動かし、戦闘中の城主・守兵・舟着きの占拠には結び付けない。
    // 川の折れ線は北から下流の順。岸から本流へ寄せ、陸へ直進させない。
    let leg = downstream, ticks = 75, started = false;
    const sail = () => {
      if (rt.ended || reduceMotion() || ticks-- <= 0 || leg >= NAGARA.length) return;
      const end = NAGARA[leg], p = boat.position;
      const dx = end[0] - p.x, dz = end[1] - p.z, distance = Math.hypot(dx, dz);
      const travel = Math.min(0.5, distance);
      if (distance > 0) {
        p.x += dx / distance * travel; p.z += dz / distance * travel;
        p.y = W.heightAt(p.x, p.z) + W.waterDepthAt(p.x, p.z) - 0.12;
        boat.rotation.y = Math.atan2(dx, dz);
      }
      if (distance <= 0.5) leg++;
      // 終幕の時計を使い、毎コマの処理・形・材質を増やさない。
      rt.after(0.2, sail);
    };
    rt.flags.departBoat = () => {
      if (started) return;
      started = true; sail();
    };
  }
}
// 竹束の置き場（搦手の登り口。抱えて登れば、落石・矢を前から 7 割防ぐ。castle-design 7-3）
const TABA_PILE = { x: KARA[0][0] - 3, z: KARA[0][1] + 1 };

// ---------------- 軍議の三つの作戦（七曲り・東の尾根道・西の裏道）と、部隊の道 ----------------
// 各手は山道と門の口を通る。足軽一人が入るまで全軍を止める扱いはしない。
const HON_IN = [[HON_GATE_OUT.x, HON_GATE_OUT.z], [KARA[5][0], KARA[5][1]]];
// 七曲り（大手道）：鹿垣の口の一番下の角から大手の木戸まで（付け入りで自分と味方が登る道。castles/inabayama.js の ROAD の折れ）
// 初めの点は鹿垣（SHIKA_Z=50）の真ん中の口（柵の切れ目 x -8.5〜0）を抜けた所、次は七曲りの一番下の折れ。持ち場から柵へ直進して詰まらないように。
// 鹿垣の口から登り口の折れへは、山裾の切岸（高さ約五歩）を斜めに越えず、麓の道（ROAD[3]→ROAD[4]）に乗って回る（11/4：馬上の藤吉郎が切岸の下で百秒止まった）
const NANA_FOOT = [ROAD[3][0] + (ROAD[4][0] - ROAD[3][0]) * 0.3, ROAD[3][1] + (ROAD[4][1] - ROAD[3][1]) * 0.3];
// 木戸の前は丸馬出しと喰違いの口（siegeKit の plan：rot 0・laneA 6）。真っすぐ木戸の点へ向かうと塀に当たる（11/4：自分も藤吉郎も木戸の外で四百秒止まった）。
// 馬出しの東の脇から、門の前の切れ目（東）→ 塀の間を西へ → 冠木門 → 内の広場へ、口の形どおりに回る。
// 丸馬出しの弧は奥（OTE.z+7）より外だけを囲む。弧の東の端の内（奥の線の手前）を抜け、横矢の張り出し（OTE.z+3 まで）の外を通る。
const OTE_WAY = [[OTE.x + 13, OTE.z + 8.8], [OTE.x + 11, OTE.z + 6], [OTE.x + 6, OTE.z + 5], [OTE.x + 6, OTE.z + 2.2], [OTE.x + 6, OTE.z - 3], [OTE.x, OTE.z - 3], [OTE.x - 6, OTE.z - 3]];
const NANA = [[-4, 47], NANA_FOOT, [ROAD[4][0], ROAD[4][1]], ...ROAD.slice(5, NANA_TO), ...OTE_WAY];
const OTE_IN = { x: OTE_UP[0][0], z: OTE_UP[0][1] };   // 大手の木戸の内（喰違いの口を抜けた広場）
const INABA_FOOT = { step: 0 };   // 11/15 クラウドか K302：今の段（麓に残った味方の新手を、搦手の段から山へ登らせない）
const INABA_TSUKE = { on: false };   // 付け入りの段の間は、搦手の細道の押し戻し・角の回り道を使わない
// 大手の寄せ手も喰違いの口の形どおりに入る（木戸の点へ直に向かうと、前の塀の外に溜まって口を塞いだ・11/4）
// 付け入りの後、木戸の外から本丸の口までの道（喰違いの口→木戸の内→二つの折れ→入口曲輪→二ノ門→本丸の口）
const TSUKE_UP = [...OTE_WAY, ...OTE_UP, ...TOP_ROAD.slice(0, -2), ...HON_IN];
// 11/6 fix61：木戸が先に破れた時、藤吉郎がまだ七曲りの途中にいると、木戸の外の点へ山肌を斜めに向かって下の折れで止まった。
//   本丸へ上がる道は七曲りの初めから本丸の口まで一つにつなぎ、居る所に近い点から続ける。
const TSUKE_ALL = [...NANA, ...OTE_UP, ...TOP_ROAD.slice(0, -2), ...HON_IN];
// 11/14 クラウドす（台帳 K098・bot「藤吉郎が一息で14m飛ぶ」「木下の手の兵が8m飛ぶ」）：道へ戻す・先へ進める救いは、
//   今も行き先も見えていない時だけ一息に移し（見えない所の置き直し＝飛びに数えない）、見えている時は五歩までにとどめて歩かせる。
function inabaHop(rt, u, x, z) {
  let warp = false;
  const d = Math.hypot(x - u.pos.x, z - u.pos.z);
  if (d > 5 && (sightPoint(rt, u.pos) || sightPoint(rt, { x, y: rt.world.heightAt(x, z), z }))) {
    const k = 5 / d; x = u.pos.x + (x - u.pos.x) * k; z = u.pos.z + (z - u.pos.z) * k;
  } else if (d > 5) { u.warpedOnce = true; warp = true; }
  // 12/6 クラウドか K168：一息の跳び（五歩まで）が柵・塀・家の芯を跨ぎ、家の中にも置いていた（clip_probe 600秒：丹羽の後ろの備が柵 (-3〜-9,-62) を往復で跨ぎ2・城下の家 (4,64) の中2）。
  //   歩みに見える跳びは跨がない所まで縮め、見えない所の置き直しも家の中には置かない。どこも駄目なら動かさない
  const A = rt.army, ax = u.pos.x, az = u.pos.z;
  const bad = (bx, bz) => (A.solidBlocked && A.solidBlocked(u, bx, bz)) || (!warp && (A.wallBetween({ x: ax, z: az }, -1, { x: bx, z: bz })
    || (A.solidCrossed && (A.solidCrossed(u, ax, az, (ax + bx) / 2, (az + bz) / 2) || A.solidCrossed(u, (ax + bx) / 2, (az + bz) / 2, bx, bz)))));
  if (bad(x, z)) {
    let ok = false;
    if (!warp) for (const k of [0.75, 0.5, 0.25]) { const tx = ax + (x - ax) * k, tz = az + (z - az) * k; if (!bad(tx, tz)) { x = tx; z = tz; ok = true; break; } }
    if (!ok) return;
  }
  u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos);
  if (u.mv) u.mv.x = u.mv.z = 0;
}
// 木戸の前の斬り合いで押されて道の脇の一段低い斜面へ落ちた兵（藤吉郎・安藤・氏家）は、段差を登れず木戸の外に立ち尽くした（11/5 check60 一5）。
// 八秒動けず道から外れている者は、見えていない時（見えていても二十秒経てば）近い道の上へ戻す。戦っている者・遠く外れた者は戻さない。
// opt.forward：道の上にいて詰まった者は、隊の行き先が道の先にある時、道の次の点へ進める（opt.seenWait 秒で、見えていても）。
//   11/16 クラウドせ K296：付け入りの後、木下の手の足軽が馬出しの東 (15,-62) から中枢曲輪の段の行き先 (-10,-92) へ
//   塀ごしに真っすぐ向かって20秒止まった（act bot 505秒）。木下の手は自分の組ではないので山道の網（mountainWay）を通らない
function inabaUnstick(rt, g, way, opt) {
  if (!g || gone(g)) return;
  const seenWait = opt?.seenWait ?? 20;
  const ai = opt?.forward && g.anchor ? nearestWay(rt, { x: g.anchor.x, z: g.anchor.z, y: rt.world.heightAt(g.anchor.x, g.anchor.z) }, way) : -1;
  let hopN = 0;   // 11/17 ヒ三：詰まった兵を同じ点へ戻すと一点に重なる（act bot 774秒・6組）。戻す兵ごとに点をずらす
  for (const u of g.units) {
    // 11/18 クラウドせ：逃げる敵（斬れない）を的にしたまま七曲りの折れの外 (22,-17) で20秒止まった佐久間の手（act bot 461秒・4回）も救う
    // 11/18 クラウドせ：的が遠い（十歩より先・塀の向こう）者は斬り合っていない。七曲りの外 (-4,-25) で十九歩上の退く守りを的にしたまま、
    //   本人の組の足軽が切岸の下で20秒止まった（act bot 365秒）。的が近い者だけを「戦っている」として救いから外す
    // 11/18 クラウドか：的に pos の無い物（隊・印）が入った兵で例外が出て、601秒で戦が落ちた（act bot）。pos の無い的は「戦っていない」とみなす
    if (!u.alive || u.fleeing || u.target && !u.target.fleeing && u.target.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 10 || u.isPlayer || u.woundOut) { u._inabaStk = null; continue; }
    const s = u._inabaStk || (u._inabaStk = { x: u.pos.x, z: u.pos.z, t: rt.t });
    if (Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1.2) { s.x = u.pos.x; s.z = u.pos.z; s.t = rt.t; continue; }
    if (rt.t - s.t < 8) continue;
    let best = Infinity, bx = 0, bz = 0, bi = 0;
    for (let i = 1; i < way.length; i++) {
      const [ax, az] = way[i - 1], [cx, cz] = way[i], dx = cx - ax, dz = cz - az, l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((u.pos.x - ax) * dx + (u.pos.z - az) * dz) / l2)), x = ax + dx * t, z = az + dz * t;
      const d = Math.hypot(u.pos.x - x, u.pos.z - z) + Math.abs(u.pos.y - rt.world.heightAt(x, z)) * 2;
      if (d < best) { best = d; bx = x; bz = z; bi = i; }
    }
    // 11/18 クラウドエ五：十六秒動かなければ道から三十歩までを救う（act bot 468秒 森の手が (22,-17) で7回止まった）
    // 11/18 クラウドせ：道から遠く救いの届かない所で、逃げる敵（重なって斬れない）を的にしたまま止まった者は、的を捨てさせて考え直させる
    //   （act bot 244秒：佐久間の手の足軽が麓の東 (27,25) で、城から下りた斎藤勢の逃げる兵を的に attack のまま20秒動かない・近い味方21.6m）
    if (best > 30 && u.target?.fleeing) { u.target = null; u.atk = null; s.t = rt.t; continue; }
    if (best > (rt.t - s.t > 16 ? 30 : 16) || sightPoint(rt, u.pos) && rt.t - s.t < seenWait) continue;
    if (best < 2.5) {
      // 道の上で詰まった：行き先が道の先なら、次の点へ（一息に五歩まで。見えていなければ次の点まで）
      // 11/18 クラウドせ：forward の無い呼び（大手の寄せ手）でも、兵の行き先が道の先なら進める
      //   （act bot 421秒：佐久間信盛が七曲りの下 (11,18) で、山の上の行き先 (-19,-19) へ attack のまま20秒止まった）
      // 11/18 クラウドし：opt.toEnd は行き先を問わず道の終わりへ進める（中の曲輪の新手の足軽が本丸の木戸の外 (-23,-110) で、
      //   塀の内の行き先 (-14,-113) を向いたまま20秒止まった・act bot 569秒。行き先が道の後ろなので救いが飛ばしていた）
      const gi = opt?.toEnd ? way.length - 1 : ai >= 0 ? ai : u.moveTo && Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) > 8
        ? nearestWay(rt, { x: u.moveTo.x, z: u.moveTo.z, y: rt.world.heightAt(u.moveTo.x, u.moveTo.z) }, way) : -1;
      if (gi < bi) continue;
      bx = way[bi][0]; bz = way[bi][1];
      if (Math.hypot(bx - u.pos.x, bz - u.pos.z) < 1) continue;
      // 閉じた木戸・塀の向こうへは跳ばさない（行き先から進める分を足した時の守り・11/18 クラウドせ）
      if (ai < 0 && rt.army.wallBetween?.(u.pos, -1, { x: bx, y: rt.world.heightAt(bx, bz), z: bz })) continue;
    }
    // 11/19 クラウドせ：中枢曲輪の守りの足軽が曲輪の内 (-15,-109)（高さ113）で、本丸の段の切岸の上の行き先 (-1,-116)（高さ118）へ登れず
    //   20秒止まった（act bot 575秒）。道 NINO_SOUTH_WAY は塀の外なので、救いが塀を越えて外へ跳ばすところだった。
    //   道の点が塀の向こうで、行き先との間に塀が無い時は、行き先の方へ（見えていれば五歩ずつ）上げる
    let viaMove = false;
    if (u.moveTo && Math.hypot(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) > 2 && rt.army.wallBetween?.(u.pos, -1, { x: bx, y: rt.world.heightAt(bx, bz), z: bz })
      && !rt.army.wallBetween(u.pos, -1, { x: u.moveTo.x, y: rt.world.heightAt(u.moveTo.x, u.moveTo.z), z: u.moveTo.z })) { bx = u.moveTo.x; bz = u.moveTo.z; viaMove = true; }
    const ang = hopN * 2.4, rad = hopN ? 0.9 * Math.sqrt(hopN) : 0; hopN++;
    inabaHop(rt, u, bx + Math.cos(ang) * rad, bz + Math.sin(ang) * rad);
    if (opt?.toEnd && !viaMove) { u.target = null; u.moveTo = { x: way[way.length - 1][0], z: way[way.length - 1][1] }; u.aiT = 0; }
    s.x = u.pos.x; s.z = u.pos.z; s.t = rt.t;
  }
}
// 押し合いで道の外の斜面へ落ち、三秒歩けない本人を、近い道の上へ戻す（七曲りの段と本丸へ上がる段で使う）
function inabaPlayerBackToRoad(rt, way, far = 12) {
  if (!inabaSallyPlayerReady(rt) || rt.over || rt.flags.ending || rt.missionGuide?.closeEnemy
    || (rt.player.blockedWalkT || 0) < 3) return;
  const p = rt.player.u.pos;
  let best = Infinity, bx = 0, bz = 0;
  for (let i = 1; i < way.length; i++) {
    const [ax, az] = way[i - 1], [cx, cz] = way[i], dx = cx - ax, dz = cz - az, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / l2)), x = ax + dx * t, z = az + dz * t;
    const d = Math.hypot(p.x - x, p.z - z) + Math.abs(p.y - rt.world.heightAt(x, z));
    if (d < best) { best = d; bx = x; bz = z; }
  }
  // K667（kaito 11/25「ワープは全部禁止」）：一息に移さず、道の上まで毎コマ少しずつ滑らせて戻す（act bot --mobile 835秒 本丸で 11〜13m 飛んだ）
  if (best > 3 && best < far && !rt.flags.backGlide) {
    rt.flags.backGlide = { x: bx, z: bz, t: rt.t };
    rt.player.blockedWalkT = 0;
  }
}
// K1756-39（b2）：七曲りの詰みの救いが本人を幕無しで 6〜25m 飛ばし、画に映った。道の上まで滑らせて戻す（塀や谷を越えない事は呼ぶ前に inabaNudgeClear で見る）。?k1756b2=0 で前
const K1756B = !/[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '');
function inabaRescuePut(rt, x, z) {
  const u = rt.player.u;
  if (K1756B) { rt.flags.backGlide = { x, z, t: rt.t, max: Math.hypot(x - u.pos.x, z - u.pos.z) / 4 + 2 }; return; }
  u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos);
}
// 道へ戻す滑り（毎コマ。一秒に四歩まで・六秒で打ち切り）
function inabaBackGlideTick(rt, dt) {
  const G = rt.flags.backGlide; if (!G) return;
  const u = rt.player.u, p = u.pos;
  const d = Math.hypot(G.x - p.x, G.z - p.z);
  if (!u.alive || rt.over || rt.flags.ending || d < 0.3 || rt.t - G.t > (G.max || 6)) { rt.flags.backGlide = null; return; }
  const k = Math.min(1, 4 * Math.min(dt, 0.1) / d);
  p.x += (G.x - p.x) * k; p.z += (G.z - p.z) * k; p.y = rt.world.heightAt(p.x, p.z);
  u.mesh?.position.copy(p);
  if (u.mv) u.mv.x = u.mv.z = 0;
  rt.player.blockedWalkT = 0;
}
// 救済で配下を崖へ散らさず、通ってきた道の中央へ縦に戻す。
// 救済の時だけ使い、毎コマの計算や兵の数は増やさない。
function inabaReturnSquadToRoad(rt, way, next, x, z) {
  let row = 0;
  for (const g of rt.squadGroups || []) for (const u of g.units) {
    if (!u.alive || u.hp <= 0 || u.dying || u.downed || u.gone || u.woundOut || u.isPlayer) continue;
    let back = ++row * 1.4, bx = x, bz = z;
    for (let i = next - 1; i >= 0; i--) {
      const a = way[i], dx = a[0] - bx, dz = a[1] - bz, len = Math.hypot(dx, dz);
      if (len >= back) { bx += dx * back / len; bz += dz * back / len; break; }
      bx = a[0]; bz = a[1]; back -= len;
    }
    // 列へ戻す時も、各人の足場から壁・切岸を越えない事を確かめる。
    if (!inabaNudgeClear(rt, u, bx, bz)) continue;
    // 11/18 クラウドし：act 367秒、本人と一緒に組の二人も七〜十歩を一息に飛んだ（清蔵・新六）。近い者は歩いて列へ戻す。
    // 11/18 クラウドせ：act 399秒、組の半蔵・惣次が搦手の口 (-8,-35) から十六歩先 (6,-27) へ目の前で飛んだ。見えている者も歩かせ、見えない所で移した者は飛びと数えない
    if (Math.hypot(u.pos.x - bx, u.pos.z - bz) < 16 || sightPoint(rt, u.pos) || sightPoint(rt, { x: bx, y: rt.world.heightAt(bx, bz), z: bz })) { u.target = null; u.moveTo = { x: bx, z: bz }; u.aiT = 0; continue; }
    u.warpedOnce = true;
    u.pos.x = bx; u.pos.z = bz; u.pos.y = rt.world.heightAt(bx, bz);
    u.mesh?.position.copy(u.pos);
    if (u.mv) u.mv.x = u.mv.z = 0;
    u.target = null; u.moveTo = null; u.aiT = 0;
  }
}
// 道の点の中で、その位置に一番近い物（高さの違いを重く見て、下の段・上の段の折れを取り違えない）
function nearestWay(rt, p, way) {
  let k = 0, best = Infinity;
  for (let i = 0; i < way.length; i++) { const d = Math.hypot(way[i][0] - p.x, way[i][1] - p.z) + Math.abs(rt.world.heightAt(way[i][0], way[i][1]) - p.y) * 3; if (d < best) { best = d; k = i; } }
  return k;
}
// 11/10：大手の木戸を抜かれたら、木戸の周りの守り（日根野の大手の曲輪・井楼・馬出し）も本丸へ退く。残ると木戸の口で本人を囲んで倒した（act 三回）
const OTE_REAR = /大手の曲輪|大手の井楼の守り|木戸前の兵/;
const LOWER_KURUWA = /中枢曲輪の守り|中の曲輪の新手|入口曲輪の守り/;
// 1/02 iMac JPjoy 七十一本目（競4-2b・紙 docs/specs/k0102_inaba_deban.md）：本丸の守り（旗本・御殿前の控え・龍興の馬廻）は開戦の上限 150 で二人ずつに削られ、
//   最後の攻めの相手がほとんど居なかった。大手の木戸を破って本丸へ向かう時（signal の頭）に、書いた人数に足りない分を本丸の奥の見えない所へ足す。
//   組ごとに一度きり（足せた組は二度と呼ばない＝討たれた兵を戻さない）。席と見え方の決まりは k0102_deban.js
function honDeban(rt) {
  const F = rt.flags;
  for (const g of [F.hata?.[0], F.hata?.[1], F.tatsu]) if (g?._banList && !g._banDone && !gone(g)
    && debanTasu(rt, g, g._banList, { x: g.anchor.x - HON_GATE_OUT.x, z: g.anchor.z - HON_GATE_OUT.z }) > 0) g._banDone = true;
}
const NINO_GATE = { x: -10, z: -94 };
const NINO_SOUTH_WAY = [[-23, -111], [-18, -101], [-13, -91]];   // 中の曲輪の新手が南の外から行き先（門の脇）へ戻る道
const NINO_KURUWA_WAY = [[16, -86], [8, -82], [2, -88], [-10, -94]];   // 入口曲輪の中（ninomon.js の出所と曲輪の点）   // ninomon.js の GATE（中枢曲輪への通路）
const SIG_WAY = [...OTE_UP, ...TOP_ROAD.slice(0, -1)];   // 木戸の内から本丸の口まで（合図の火の段で本丸の外にいる時の道しるべ）
const R_NANA = [...ROAD.slice(4, NANA_TO), ...OTE_WAY, ...OTE_UP, ...TOP_ROAD.slice(0, -2), ...HON_IN];
const R_HYAKU = [...HYAKU.slice(0, 5), [24, -94, 'hon'], ...TOP_ROAD.slice(0, -2), ...HON_IN];
// 腰曲輪の既存の出口を抜けてから二の丸へ。喰違いの柵を横切らない。
const R_MIZU = [...KARA_TRAIL.slice(0, KARA_TRAIL.indexOf(KARA[3]) + 1), [NI.x, NI.z, 'ni'], KARA[4], ...HON_IN];
export const STRATS = {
  // 公記に攻め上った道の記事はない。三案とも遊びの作戦（その断りは城郭情報と inabayama.history に書く。軍議の札の名には出さない＝11/19 k365-cloud-48）。
  // 東西の仮道に実在の百曲り・水手道の名を当てない。作戦の内部の鍵と道筋は保つ。
  // 岐阜市の登山案内では水手道は北側を回る。山頂案内図では百曲りは西側。
  // https://www.city.gifu.lg.jp/kankoubunka/kankou/1013265/
  // https://gifu-nature.net/tool/activity_map_chyoujyou.pdf
  nanamagari: { name: '七曲りから攻め上る', short: '七曲り' },
  hyakumagari: { name: '東の尾根道から脇を突く', short: '東の尾根道' },
  mizunote: { name: '西の裏道へ大勢を回す', short: '西の裏道' },
};
function setRoute(b, pts, F) { b._route = pts; b._i = 0; b._wait = null; b._legT = 0; advance(b, F); }
function advance(b, F) {
  if (!b._route || b._i >= b._route.length) { b.order({ id: 'attack' }); b._route = null; b._wait = null; b._done = true; return; }
  const p = b._route[b._i];
  b._i++; b._wait = null; b._legT = 0;
  b.order({ id: 'move', to: { x: p[0], z: p[1] } });
}
function tickRoutes(list, F, dt) {
  for (const b of list) {
    if (!b._route || b.aliveNominal() <= 0) continue;
    const [x, z] = b._route[b._i - 1];
    b._legT += dt;
    // 道に詰まっても、時間だけで次の折れへ飛ばさない。
    if (Math.hypot(b.pos.x - x, b.pos.z - z) < 4) { advance(b, F); continue; }
    // 8秒ほとんど動かず行き先も遠い時は、同じ折れへ下知を出し直す（飛ばさない。11/17 森可成が (-19,40) で20秒止まった）
    b._stk = b._stk || { x: b.pos.x, z: b.pos.z, t: 0 };
    b._stk.t += dt;
    if (Math.hypot(b.pos.x - b._stk.x, b.pos.z - b._stk.z) > 1.5) { b._stk.x = b.pos.x; b._stk.z = b.pos.z; b._stk.t = 0; }
    else if (b._stk.t > 8) { b._stk.t = 0; b.order({ id: 'move', to: { x, z } }); }
  }
}
// 軽い大軍どうしの押し合い（butai.js の lightClash）。減った数だけ、軽い大軍の兵も隠す（名目＝本物＋軽い を崩さない）
function clash(a, d, dt, k) {
  const la = a.lost, ld = d.lost;
  lightClash(a, d, dt, k);
  for (const [b, l0] of [[a, la], [d, ld]]) {
    b._cl = (b._cl || 0) + (b.lost - l0);
    if (b._cl >= 1 && b.light) { const n = Math.floor(b._cl); b._cl -= n; b.light.take(b.pos.x, b.pos.z, n); }
  }
}
// 持ち運ぶ竹束の見た目（b_nodafukushima.js と同じ軽い作り。props.js の takataba は当たりを置きっぱなしにするので、
// 動かす物には使わない）
const TAKE_MAT = { cane: new THREE.MeshStandardMaterial({ color: 0x6f7a44, roughness: 0.8 }), rope: new THREE.MeshStandardMaterial({ color: 0x8a7650, roughness: 1 }) };
function tabaMesh(W, x, z, rot = 0) {
  const g = new THREE.Group();
  for (let i = 0; i < 11; i++) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 2.2, 6), TAKE_MAT.cane);
    c.position.set(-0.8 + i * 0.16, 1.1, (i % 2) * 0.1);
    c.castShadow = true;
    g.add(c);
  }
  for (const y of [0.5, 1.6]) { const r = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.26), TAKE_MAT.rope); r.position.y = y; g.add(r); }
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.9, 5), TAKE_MAT.rope);
  s.position.set(0, 0.8, 0.55); s.rotation.x = -0.6; g.add(s);
  g.rotation.set(-0.12, rot, 0);
  g.position.set(x, W.heightAt(x, z), z);
  return g;
}
// 井口の町の家（x, z, 向き）。はじめの五つが自分で火を放つ候補
// 町の中央（東西二十七歩ほど）の通りを空ける。高床の家の脚へ突き当てない。
// 三軒目は通りの東へ寄せる。町から麓の番所・柵・城の段を見上げる線を塞がない。
// 戸口は南の町へ向け、火を付けて南東の守兵へ向き直る時に家を視点の後ろへ置く（壁が画面の脇を塞がない）。
const HOUSES = [[24, 80, 0.1], [4, 64, -0.2], [52, 62, 0], [-10, 44, 0.05], [44, 78, -0.1], [-18, 70, 0.2], [16, 38, 0.15], [42, 44, -0.25], [-4, 86, 0.1], [8, 100, -0.1]];
// 家の間口。三軒目は東の端の小さな家にし、見上げる線の脇を広く空ける。
const houseW = (i) => (i === 2 ? 6 : 6 + i % 3);
const townWay = makeTownWay(HOUSES);
// 11/20 K365③（cloud-25）：井口の町は家十軒が野にばらけて立つだけで、町並みに見えなかった。
//   火を付けない外周の家（東の脇 x 64〜76・西の脇 x -34）。描かずの流しで60秒のうちに兵が6m 内に来なかった所だけ。火付け・townWay・pads には入れない
const TOWN_EDGE = [[64, 50, -Math.PI / 2], [65, 64, -Math.PI / 2 + 0.06], [64, 78, -Math.PI / 2 - 0.05], [76, 56, -Math.PI / 2], [76, 71, -Math.PI / 2 + 0.08], [-34, 78, Math.PI / 2], [-33, 91, Math.PI / 2 - 0.06]];
// 常在寺は斎藤家ゆかりの麓の寺。山上の軍用建物を民家や寺と取り違えない。
// 根拠：岐阜市「ナビ番号：315 常在寺」。町・寺・里の間隔と避難路は圧縮地形への推定配置。
// https://www.city.gifu.lg.jp/kankoubunka/kankou/1013050/1005149/1017450/1017461/1020354.html
const TERA = { x: -58, z: 50 };
const civilRoute = (pts) => pts.map(([x, z]) => ({ x, z }));
// 村の戸口から外縁へ、隣家の軒を横切らない生活道を設営時だけ求める。
// 家の角を結ぶ最短路。避難中の形・材質や毎コマの探索は増やさない。
function villageCivilWay(world, homes, door, edge, south, onward, army, burnHome, memo = null) {
  const boxes = homes.map((h) => ({ x0: h.x0 - 2, x1: h.x1 + 2, z0: h.z0 - 2, z1: h.z1 + 2 }));
  // 後から延焼する家も先に避ける。火が上がってから生活道が塞がるのを防ぐ。
  const fires = (world.fires || []).filter((f) => f.lit !== false && f.size >= 1);
  if (burnHome) {
    fires.push(burnHome);
    edge = edge > burnHome.x ? Math.max(edge, burnHome.x + 11) : Math.min(edge, burnHome.x - 11);
    south = Math.max(south, burnHome.z + 11);
  }
  // 外縁へ出てから家並みの南を回る。目印を候補に混ぜるだけでは、
  // 最短路がそれらを省き、家の間や軍の通る中央へ戻ってしまう。
  // 外側の生活道を順に通り、川を渡らない南の退き口まで検査する。
  const nodes = [{ x: door.x, z: door.z }, { x: edge, z: door.z },
    { x: edge, z: south }, ...onward.map(([x, z]) => ({ x, z }))];
  const stops = nodes.length;
  for (const b of boxes) for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) nodes.push({ x, z });
  // 道端の焚き火も家と同じく迂回する。避難中と同じ十歩を空ける。
  for (const f of fires) for (const dx of [-11, 11]) for (const dz of [-11, 11]) nodes.push({ x: f.x + dx, z: f.z + dz });
  // 11/21 クラウドし（K564 稲葉山の読み込み）：家の矩形の検査は軸の名を字で組まず数で直に読み、安い矩形の検査を柵の検査より先に（答えは同じ）
  const clear = (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z;
    for (const box of boxes) {
      let enter = 0, leave = 1;
      // 角に沿う線は通し、矩形の内側へ入る線だけを止める。
      const lx = box.x0 + 0.001, hx = box.x1 - 0.001, lz = box.z0 + 0.001, hz = box.z1 - 0.001;
      if (Math.abs(dx) < 0.00001) {
        if (a.x <= lx || a.x >= hx) continue;
      } else {
        const t0 = (lx - a.x) / dx, t1 = (hx - a.x) / dx;
        enter = Math.max(enter, Math.min(t0, t1)); leave = Math.min(leave, Math.max(t0, t1));
      }
      if (Math.abs(dz) < 0.00001) {
        if (a.z <= lz || a.z >= hz) continue;
      } else {
        const t0 = (lz - a.z) / dz, t1 = (hz - a.z) / dz;
        enter = Math.max(enter, Math.min(t0, t1)); leave = Math.min(leave, Math.max(t0, t1));
      }
      if (enter < leave) return false;
    }
    // 戸口では通れても、道の先で柵に突き当たる経路を作らない。
    if (army.wallBetween(a, 0, b) || army.wallBetween(a, 1, b)) return false;
    // 実際の避難と同じ間隔で水・斜面・段差を見る。家だけを避けた直線で
    // 川岸や急な斜面へ案内しない。探索は村を置く時の一度だけ。
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.6));
    // 線の通る範囲に掛かる当たりだけを先に選ぶ（同じ答えのまま、一歩ごとに全部の当たりを見ない。稲葉山の組立てで2秒。11/17 K214）
    const sx0 = Math.min(a.x, b.x) - 0.3, sx1 = Math.max(a.x, b.x) + 0.3, sz0 = Math.min(a.z, b.z) - 0.3, sz1 = Math.max(a.z, b.z) + 0.3;
    const near = [];
    for (const s of SOLIDS) if (s.x1 > sx0 && s.x0 < sx1 && s.z1 > sz0 && s.z0 < sz1) near.push(s);
    let last = world.heightAt(a.x, a.z);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      if (Math.abs(x) > 174 || Math.abs(z) > 174) return false;
      if (!world.walkable(x, z) || world.inWaterAt(x, z)) return false;
      for (const f of fires) if (Math.hypot(x - f.x, z - f.z) < 10) {
        // 火元の家の戸口だけは、実際の避難と同じく離れ続ける向きへ出られる。
        if (Math.hypot(a.x - f.x, a.z - f.z) >= 10
          || (a.x - f.x) * (b.x - a.x) + (a.z - f.z) * (b.z - a.z) < 0) return false;
      }
      // 村の家だけでなく、接続先の町家・塀・寺の当たりも避ける。
      for (const s of near) if (x > s.x0 - 0.3 && x < s.x1 + 0.3 && z > s.z0 - 0.3 && z < s.z1 + 0.3) return false;
      const y = world.heightAt(x, z);
      if (Math.abs(y - last) > 0.45) return false;
      last = y;
    }
    return true;
  };
  const dist = nodes.map(() => Infinity), prev = nodes.map(() => -1), done = nodes.map(() => false);
  // 区間で共用する通行結果。設営時の地形・家・火は変わらない。
  const links = new Int8Array(nodes.length * nodes.length), route = [];
  for (let goal = 1; goal < stops; goal++) {
    const start = goal - 1;
    dist.fill(Infinity); prev.fill(-1); done.fill(false); dist[start] = 0;
    for (let n = 0; n < nodes.length; n++) {
      let at = -1;
      for (let i = 0; i < nodes.length; i++) if (!done[i] && Number.isFinite(dist[i]) && (at < 0 || dist[i] < dist[at])) at = i;
      if (at < 0 || at === goal) break;
      done[at] = true;
      for (let i = 0; i < nodes.length; i++) {
        // ほかの区間の目印へ先回りしない。家の角は迂回に使える。
        if (done[i] || i < stops && i !== goal) continue;
        const d = dist[at] + Math.hypot(nodes[i].x - nodes[at].x, nodes[i].z - nodes[at].z);
        if (d >= dist[i]) continue;
        const key = at * nodes.length + i;
        if (!links[key]) {
          // 同じ村の呼び直し（見物の場所・戸口の選び直し）では家・火・柵が同じなので、線ごとの答えを memo で使い回す（11/21 クラウドし K564）
          const A = nodes[at], B = nodes[i], mk = memo && `${A.x},${A.z},${B.x},${B.z}`;
          let pass = mk ? memo.get(mk) : undefined;
          if (pass === undefined) { pass = clear(A, B) ? 1 : -1; if (mk) memo.set(mk, pass); }
          // 火元から出る道と火元へ戻る道は通行の可否が違う。
          links[key] = pass;
        }
        if (links[key] < 0) continue;
        dist[i] = d; prev[i] = at;
      }
    }
    if (!Number.isFinite(dist[goal])) return null;
    const leg = [];
    for (let i = goal; i !== start; i = prev[i]) leg.push([nodes[i].x, nodes[i].z]);
    route.push(...leg.reverse());
  }
  return route;
}
// 西の川を渡らず東岸を南へ。東の町人は瑞龍寺山の本陣へ登らず、町の外へ抜ける。
const CIVIL_WEST = [[-105, 110], [-120, 142], [-120, 172]];
// 東側も町と南の里の外縁を通る。位置は圧縮地形への推定で、史実の避難路とはしない。
const CIVIL_EAST = [[124, 112], [124, 150], [110, 172]];
// 通常は民家の南面。南を隣家が塞ぐ家は東の脇へ出し、家族が軒の当たりに入らない所へ置く。
// 町や寺の位置と同じく、戸口と退き道の細部は遊びのための推定。
const civilDoor = (i, side = 0) => {
  const [x, z, rot] = HOUSES[i];
  return { x: x + Math.sin(rot + side) * 8, z: z + Math.cos(rot + side) * 8 };
};
const CIVILIAN_BANDS = [
  { x: -62, z: 95, watchAt: { x: -18, z: 70 }, kinds: ['townsman', 'merchant', 'woman', 'child'],
    route: civilRoute([[-78, 100], ...CIVIL_WEST]) },
  // 南西の遠景の里の脇。織田勢の列と家並みから離れて見物する。
  // 女と子は村の戸口に残し、兵や火が迫った時に家から逃がす。
  { x: -119, z: 132, watchAt: { x: -86, z: 96 }, kinds: ['farmer'],
    route: civilRoute([[-120, 146], [-120, 172]]) },
  // 八十、六十の佐久間勢は、軽い大軍の列の外縁まで避けて見物する。
  // 逃げる時も備へ戻らず、南の篝火（六十、百二十付近）と里の家並みを東へ避ける。
  { x: 124, z: 78, watchAt: { x: 34, z: 66 }, kinds: ['townsman', 'merchant', 'woman', 'child'],
    route: civilRoute([[132, 96], ...CIVIL_EAST]) },
  // 南東の里（四十、百四十二）の畑の外。軍の通る中央へ戻らず、家並みの東を南へ逃げる。
  { x: 84, z: 150, watchAt: { x: 44, z: 78 }, kinds: ['farmer', 'elder'],
    route: civilRoute([[96, 156], [110, 172]]) },
  // 寺の正面は北の美濃三人衆に近い。備の幅も避けて南西の道端で見物し、川の東岸を南へ逃げる。
  { x: TERA.x - 30, z: TERA.z + 44, watchAt: { x: -18, z: 70 }, kinds: ['monk', 'monk'],
    route: civilRoute([[-94, 96], ...CIVIL_WEST]) },
  // 堂に残る僧と里の者。南の戸口から出て、北の備・東の町の乱戦を避けて川沿いへ退く。
  // 堂の当たり（奥行きに縁側を含めて九・四）より外に置く。避難路は地形に合わせた推定。
  { x: TERA.x, z: TERA.z + 7, mode: 'inside', kinds: ['monk', 'woman', 'elder'],
    route: civilRoute([[-58, 70], [-62, 95], [-78, 100], ...CIVIL_WEST]) },
  // 戸口にいる者は、兵や火が近づくまで家に籠もる。
  // 火付け候補の五軒すべてに住人を置く。既存の共用描画と四十四人の上限内で扱う。
  { ...civilDoor(0), mode: 'inside', kinds: ['woman', 'child'],
    // 西へ抜けると南隣の家の火から六歩まで寄る。家の東を回り、南東の退き口へ。
    route: civilRoute([[38, 96], [54, 98], [84, 98], [112, 98], [132, 96], ...CIVIL_EAST]) },
  { ...civilDoor(1), mode: 'inside', kinds: ['merchant', 'elder'],
    // 西隣と南隣の家の間を抜け、南北の軍の往来を外れる。
    // 南の家（負四、八十六）の延焼からも十歩を空けて路地へ出る。
    route: civilRoute([[-8, 76], [-22, 84], [-22, 104], [-62, 110], ...CIVIL_WEST]) },
  { ...civilDoor(3), mode: 'inside', kinds: ['townsman', 'woman'],
    // 大手へ戻らず、寺の南と西の乱戦の外をたどる。
    route: civilRoute([[-24, 54], [-44, 62], [-48, 90], [-62, 110], ...CIVIL_WEST]) },
  { ...civilDoor(4), mode: 'inside', kinds: ['woman', 'child'],
    // 東の乱戦の南へ退き、二つの焚き火より北を回って町の東へ。
    route: civilRoute([[54, 98], [84, 98], [112, 98], [132, 96], ...CIVIL_EAST]) },
  { ...civilDoor(5), mode: 'inside', kinds: ['townsman', 'woman', 'child', 'elder'],
    // 西の町外れの乱戦へ入らず、家の南から川の東岸へ回る。
    route: civilRoute([[-22, 84], [-22, 104], [-62, 110], ...CIVIL_WEST]) },
  { ...civilDoor(2), mode: 'inside', kinds: ['merchant', 'townsman', 'woman', 'child'],
    // 北の六十二、二十八には包囲後も乱戦が残る。麓へ戻らず、町の東脇を南へ退く。
    // 四十四、七十八の家の火から十歩以上離れ、既存の南の脇道へ合流する推定の退き道。
    // 南の戸口から出て、四十四、七十八の家の北を東へ抜けてから南へ向く。
    route: civilRoute([[56, 72], [62, 74], [63, 98], [84, 98], [112, 98], [132, 96], ...CIVIL_EAST]) },
  // 南端の二軒にも家の者を残す。見物人の二人分を振り替え、全体は四十四人以内。
  // 町の中央にいる藤吉郎の手へ寄らず、西へ抜けて里の家並みの外を南下する。
  { ...civilDoor(8), mode: 'inside', kinds: ['woman', 'child'],
    route: civilRoute([[-14, 98], [-22, 104], [-62, 110], ...CIVIL_WEST]) },
  { ...civilDoor(9), mode: 'inside', kinds: ['merchant', 'elder'],
    route: civilRoute([[-8, 112], [-22, 114], [-62, 110], ...CIVIL_WEST]) },
  // 見物の四人を北端の二軒へ振り分け、民の総数は四十四人のまま。十軒とも住人を残す。
  { ...civilDoor(6), mode: 'inside', kinds: ['woman', 'child'],
    // 大手の坂へ登らず、西隣の家と南の家の間を通って寺の南へ抜ける。
    // 負十八、七十の家が燃えても、北を回ってから西の脇へ出られる道幅を残す。
    route: civilRoute([[8, 50], [-18, 58], [-32, 56], [-34, 74], [-48, 90], [-62, 110], ...CIVIL_WEST]) },
  { ...civilDoor(7, Math.PI / 2), mode: 'inside', kinds: ['townsman', 'elder'],
    // 南面の町家を避けて東の脇から出る。五十二、六十二の家の東を回り、年寄りを麓の乱戦へ戻さない。
    route: civilRoute([[59, 56], [60, 98], [84, 98], [112, 98], [132, 96], ...CIVIL_EAST]) },
];
const MINE = 5;
const NEED = 3;                            // 自分で火を放つ数
const HOUSE_FIRE_R = 4.5;
// 12/20 遊んだ人の声「火を付けるミッションで、どこにどう付けるか全く分からない」：火を放つ家の戸口（立てば火を付けられる所）の地面に、
//   橙に脈打つ輪と、細い光の柱と、舞い上がる火の粉の点を出す。輪の内（HOUSE_FIRE_R）に入れば輪が明るく大きくなり、「火をつける」の操作が出る。
//   形と材質は三軒で共用（毎コマ new しない）。焼けた家・信長で遊ぶ時は出さない。?fs1220=0 で前
const FS1220 = typeof location === 'undefined' || !/[?&]fs1220=0(&|$)/.test(location.search);
let FS_RES = null;
function fireSpots(rt, dt) {
  const F = rt.flags;
  if (!FS1220 || rt.G.lord || !F.houses) return;
  const on = F.step === 1 && F.lit < NEED && !F.ending && !rt.over;
  if (!FS_RES) {
    const ring = new THREE.RingGeometry(HOUSE_FIRE_R - 0.45, HOUSE_FIRE_R, 40); ring.rotateX(-Math.PI / 2);
    const disc = new THREE.CircleGeometry(HOUSE_FIRE_R - 0.45, 32); disc.rotateX(-Math.PI / 2);
    const beam = new THREE.CylinderGeometry(0.22, 0.6, 9, 10, 1, true); beam.translate(0, 4.5, 0);
    const sparkG = new THREE.BufferGeometry(); const P = new Float32Array(24 * 3);
    for (let i = 0; i < 24; i++) { P[i * 3] = (Math.random() - 0.5) * 1.6; P[i * 3 + 1] = Math.random() * 5; P[i * 3 + 2] = (Math.random() - 0.5) * 1.6; }
    sparkG.setAttribute('position', new THREE.BufferAttribute(P, 3));
    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
    FS_RES = { ring, disc, beam, sparkG,
      ringM: new THREE.MeshBasicMaterial({ color: 0xff8a2a, opacity: 0.9, side: THREE.DoubleSide, ...add }),
      discM: new THREE.MeshBasicMaterial({ color: 0xff6a1a, opacity: 0.16, side: THREE.DoubleSide, ...add }),
      beamM: new THREE.MeshBasicMaterial({ color: 0xffa040, opacity: 0.35, side: THREE.DoubleSide, ...add }),
      sparkM: new THREE.PointsMaterial({ color: 0xffb050, size: 0.22, opacity: 0.95, ...add }) };
  }
  const R = FS_RES, p = rt.player.u.pos, near = nearFireHouse(rt), t = rt.t;
  for (const h of F.houses) {
    const want = on && h.target && !h.burnt && h.approach;
    if (!want) { if (h.fs) { rt.scene.remove(h.fs); h.fs = null; } continue; }
    if (!h.fs) {
      const g = new THREE.Group();
      const m1 = new THREE.Mesh(R.ring, R.ringM), m2 = new THREE.Mesh(R.disc, R.discM), m3 = new THREE.Mesh(R.beam, R.beamM), m4 = new THREE.Points(R.sparkG, R.sparkM);
      for (const m of [m1, m2, m3, m4]) { m.renderOrder = 5; m.frustumCulled = false; g.add(m); }
      g.userData = { ring: m1, beam: m3, spark: m4 };
      g.position.set(h.approach.x, rt.world.heightAt(h.approach.x, h.approach.z) + 0.06, h.approach.z);
      rt.scene.add(g); h.fs = g;
    }
    const U = h.fs.userData, inside = near === h;
    const pulse = reduceMotion() ? 1 : 1 + 0.06 * Math.sin(t * 4);
    U.ring.scale.setScalar(inside ? 1.08 : pulse);
    U.beam.visible = !inside;
    U.spark.position.y = reduceMotion() ? 0 : (t * 0.8) % 1;
    U.spark.rotation.y = t * 0.6;
  }
  if (R) R.ringM.opacity = near ? 1 : 0.85;
}
// 戸口の足場から届く家を一軒だけ選ぶ。体や視点の向き、長押しは問わない。
function nearFireHouse(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  // 12/11 試し遊びの便り「火を放つに十数分」：竹束を抱えたままでも家の戸口で火を付けられる（付ける時に竹束は自ずと据える）。
  if (rt.G.lord || rt.over || F.ending || F.step !== 1 || F.lit >= NEED
    || !rt.player.u.alive || rt.player.u.hp <= 0 || rt.player.u.dying || rt.player.u.downed || rt.retryOpen) return null;
  let best = null, distance = HOUSE_FIRE_R;
  for (const h of F.houses) {
    if (!h.target || h.burnt) continue;
    const d = Math.hypot(h.approach.x - p.x, h.approach.z - p.z);
    h.approach.y = rt.world.heightAt(h.approach.x, h.approach.z);
    // 本丸と同じく、戸口と別の高さ・塀の向こうからは火を付けない。
    if (d <= distance && Math.abs(p.y - h.approach.y) < 3
      && !rt.army.wallBetween(p, -1, h.approach) && !rt.army.terrainBlocks(p, h.approach)) { best = h; distance = d; }
  }
  return best;
}
// 翌日の鹿垣：町の北の端（山の麓）に東西に結う。三か所は打って出る口
// 11/3 kaito Z：金華山の裾は z 50 から上がる。旧の z 33 は坂の中で、持ち場が斜面に掛かり、坂の上の城兵へ歩いて行けなかった。
// 裾の平らな町の端へ下げ、城兵が坂を駆け下りて来る所で迎える。
const SHIKA_Z = 50, SHIKA_X0 = -34, SHIKA_W = 8.5, SHIKA_GAPS = [1, 3, 5];
// 打って出る道：七曲りの一番下の折れ（ROAD[4]）から麓の道を下り、鹿垣の真ん中の口（本人と藤吉郎の旗の前・x -8.5〜0）へ寄せる。
// 11/18 クラウドか：前は麓の口（ROAD[3]）から鹿垣の西の端を回って丹羽の持ち場 (-21,54) へ寄せていた。城兵は西の外 (-31,44) で
//   丹羽の手に崩され、旗の本人の四十歩内に一人も来ないまま②が百秒続いた（act bot 段2の本人の討ち取り0・描かずの足取り）。
//   付け入りで味方が登る道（NANA の初めの二点＝麓の道の折れと真ん中の口の外）を逆にたどる。
const SALLY_WAY = [[ROAD[4][0], ROAD[4][1]], [(ROAD[3][0] + ROAD[4][0]) / 2, (ROAD[3][1] + ROAD[4][1]) / 2], NANA_FOOT, [-4, SHIKA_Z - 3]];
// 鹿垣は丸太に竹と柴を結う。形・材質を共用し、一間を四つのまとめ描画で返す。
const SHIKA_GEO = new THREE.CylinderGeometry(1, 1, 1, 8);
const SHIKA_ROPE_GEO = new THREE.TorusGeometry(0.17, 0.025, 4, 8);
// 打って出る口の両脇の柱。11/15 iMac三十八 K098：光を受けない黒の柱（金の芯は黒の中に隠れていた）が
//   一人称・三人称とも宙に立つ黒い板に見えた。皮を剥いだ杭と同じ木の柱にし、上に白い布を巻いて口の印にする（字は足さない）。
const SHIKA_EDGE_CLOTH = new THREE.MeshStandardMaterial({ color: 0xe6dcc4, roughness: 1 });
// 杭が陰で真っ黒な四角い柱に見えた（critic60 八1）。皮を剥いだ生木の明るさにする。
const SHIKA_MAT = new THREE.MeshStandardMaterial({ color: 0xa88d6a, map: barkTex('pine'), roughness: 1 });
// 鹿垣の竹は伐って干した物。青い竹の色だとおもちゃの柵に見えた（critic60 八1）。
const SHIKA_CANE_MAT = new THREE.MeshStandardMaterial({ color: 0x8c7d55, roughness: 1 });
function shikaWall(W, seg) { return shikaWalls(W, [seg]); }
// 公記の「翌日、御普請配り」に合わせ、囲みの後方へ杭と柴の用材を補う。
// https://kininaruart.com/artist/shincho/n0.html （首巻「稲葉山御取り候事」）
// 集積場所・寸法・本数は推定。道と乱戦の外へ置き、当たりや兵は増やさない。
function buildShikaMaterials(rt) {
  if (S.quality !== 'high') return;
  const W = rt.world, logs = [], brush = [], o = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  const beam = (list, x, z, dx, dz, length, radius, lift) => {
    direction.set(dx, 0, dz).normalize(); dx = direction.x; dz = direction.z;
    const y = Math.max(W.heightAt(x - dx * length / 2, z - dz * length / 2),
      W.heightAt(x + dx * length / 2, z + dz * length / 2));
    o.position.set(x, y + radius + lift, z);
    o.quaternion.setFromUnitVectors(up, direction);
    o.scale.set(radius, length, radius); o.updateMatrix(); list.push(o.matrix.clone());
  };
  for (const [x, z] of [[-42, 70], [72, 72]]) {
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++)
      beam(logs, x + (i - (4 - row) / 2) * .3, z, 0, 1, 3.4 + (i % 2) * .3, .14, row * .25);
    for (let i = 0; i < 12; i++) {
      const bx = x + 2.2 + (i % 4) * .14, bz = z + (i % 3) * .12, lift = Math.floor(i / 4) * .1;
      beam(brush, bx, bz, .18, 1, 2.4, .045, lift);
      beam(brush, bx, bz + .4, i % 2 ? .7 : -.7, 1, 1.2, .022, lift + .07);
    }
  }
  // 鹿垣の形と材質を共用し、設営時の二つのまとめ描画だけで残材を見せる。
  for (const list of [logs, brush]) {
    const mesh = new THREE.InstancedMesh(SHIKA_GEO, SHIKA_MAT, list.length);
    for (let i = 0; i < list.length; i++) mesh.setMatrixAt(i, list[i]);
    mesh.castShadow = mesh.receiveShadow = true; rt.scene.add(mesh);
  }
}
function shikaWalls(W, segments) {
  const g = new THREE.Group(), logs = [], canes = [], ties = [], knots = [];
  for (const seg of segments) {
    const [ax, az, bx, bz] = seg, len = Math.hypot(bx - ax, bz - az);
    const tx = (bx - ax) / len, tz = (bz - az) / len;
    let nx = -tz, nz = tx;
    // 公記の四方の囲みを参考に、控え柱と縄の結び目は寄せ手側、柴は城側へそろえる。
    // https://kininaruart.com/artist/shincho/n0.html （首巻「稲葉山御取り候事」）
    // 部材の組み方は推定。線の描き順で西・北の支えが城側へ反転していたのを直す。
    // 南の戦列と同じく、城から外へ向く側を正にする。形・材質・当たりは共用のまま。
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (nx * (HON.x - mx) + nz * (HON.z - mz) > 0) { nx = -nx; nz = -nz; }
    const point = (u, h, off = 0) => {
      const x = ax + tx * u + nx * off, z = az + tz * u + nz * off;
      return new THREE.Vector3(x, W.heightAt(x, z) + h, z);
    };
    const beam = (list, a, b, r) => {
      const o = new THREE.Object3D(), d = b.clone().sub(a);
      o.position.copy(a).add(b).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
      o.scale.set(r, d.length(), r); o.updateMatrix(); list.push(o.matrix);
    };
    const n = Math.ceil(len / 1.7);
    for (let i = 0; i <= n; i++) {
      const u = len * i / n;
      beam(logs, point(u, -0.18), point(u, 1.55 + Math.sin(i * 3) * 0.08), 0.13);
      beam(logs, point(u, 0.05, 0.85), point(u, 1.12), 0.065);
      for (const h of [0.42, 0.92, 1.25]) {
        const o = new THREE.Object3D(); o.position.copy(point(u, h));
        o.rotation.x = Math.PI / 2; o.updateMatrix(); ties.push(o.matrix);
        // 結び目と短い縄の端。
        beam(knots, point(u, h + 0.04, 0.18), point(u + 0.07, h - 0.06, 0.2), 0.045);
        beam(knots, point(u + 0.03, h - 0.03, 0.2), point(u + 0.07, h - 0.17, 0.2), 0.025);
      }
    }
    for (let i = 0; i < Math.ceil(len / 0.32); i++) {
      // 竹をそろえて X に組むと作り物の柵に見える。傾きを小さく、本ごとにばらつかせる。
      const u = i * 0.32, side = i % 2 ? 1 : -1;
      const top = Math.max(0, Math.min(len, u + side * (0.18 + 0.2 * Math.abs(Math.sin(i * 1.7)))));
      beam(canes, point(u, -0.08, 0.1), point(top, 1.35 + Math.sin(i * 2) * 0.12, 0.14), 0.055);
      // 柴を竹の裏へ重ね、枝先を横へ広げる。地面から生やして額縁にしない。
      beam(logs, point(u, -0.12, -0.1), point(top, 1.25, -0.14), 0.035);
      for (const h of [0.3, 0.62, 0.95, 1.2]) {
        const mid = u + (top - u) * h / 1.35;
        beam(logs, point(mid, h, -0.12), point(Math.max(0, Math.min(len, mid - side * 0.4)), h + 0.3, -0.16), 0.022);
      }
    }
  }
  for (const [list, geo, mat] of [[logs, SHIKA_GEO, SHIKA_MAT], [canes, SHIKA_GEO, SHIKA_CANE_MAT], [ties, SHIKA_ROPE_GEO, TAKE_MAT.rope], [knots, SHIKA_GEO, TAKE_MAT.rope]]) {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    for (let i = 0; i < list.length; i++) m.setMatrixAt(i, list[i]);
    m.castShadow = m.receiveShadow = true; m.userData.camBlock = true;
    g.add(m);
  }
  if (segments.length === 1) {
    const [ax, az, bx, bz] = segments[0];
    g.add(nobori(W, (ax + bx) / 2, (az + bz) / 2, 'oda', 3.4));
  }
  return g;
}
// 公記の「四方鹿垣」を、南の戦列だけでなく東西の山裾と北の川沿いにも示す。
// 線の位置は推定。川・急坂・道・舟着き・本陣を避け、通行口を残す。
// 設営時に一度だけ作り、外周全体を既存と同じ四つのまとめ描画へ収める。
function buildShikaFlanks(rt) {
  const W = rt.world, segments = [];
  for (const [ax, az, bx, bz] of [[-105, 20, -105, -32], [145, 20, 145, -120], [74, -140, 134, -140]]) {
    const start = segments.length;
    const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / SHIKA_W);
    for (let i = 0; i < n; i++) {
      const seg = [ax + (bx - ax) * i / n, az + (bz - az) * i / n,
        ax + (bx - ax) * (i + 1) / n, az + (bz - az) * (i + 1) / n];
      let clear = true, prev = null;
      for (let j = 0; j <= 8; j++) {
        const x = seg[0] + (seg[2] - seg[0]) * j / 8, z = seg[1] + (seg[3] - seg[1]) * j / 8;
        const y = W.heightAt(x, z);
        if (distToPolyline(x, z, NAGARA) < NAGARA_WIDTH + 2 || inabaPathDistance(x, z) < 8
          || Math.hypot(x - FUNA.x, z - FUNA.z) < 16 || Math.hypot(x - ZUI.x, z - ZUI.z) < 28
          || prev !== null && Math.abs(y - prev) > len / n / 8 * 0.6) { clear = false; break; }
        prev = y;
      }
      if (!clear) continue;
      segments.push(seg);
      const dx = seg[2] - seg[0], dz = seg[3] - seg[1], d = Math.hypot(dx, dz);
      rt.army.addStruct({ seg, nx: -dz / d, nz: dx / d, hp: 260, maxHp: 260, team: 0, name: '鹿垣', h: 1.4, noTarget: true });
    }
    // 南だけに旗があると、東西・北の鹿垣が城方の守りに見える。
    // 公記の四方の囲みに合わせ、実際に結べた柵に織田の持ち場を示す。
    // 旗の本数・位置は推定。高画質だけ各方面に一本、既存の共用形・材質を使う。
    // 柵の中心へ据え、空けた道・舟着きと川の中には立てない。当たりも増やさない。
    if (S.quality === 'high' && segments.length > start) {
      const seg = segments[start + Math.floor((segments.length - start) / 2)];
      rt.scene.add(nobori(W, (seg[0] + seg[2]) / 2, (seg[1] + seg[3]) / 2, 'oda', 5.5));
      // 公記の「取り籠め」を、柵だけでなく城へ向く番兵でも示す。
      // https://kininaruart.com/artist/shincho/n0.html （首巻「稲葉山御取り候事」）
      // 持ち場と人数は推定。総勢の一部を描く遠景で、実兵・兵数表示には加算しない。
      // 実際に結べた柵の外側だけに置き、道・舟着きの口と川・急坂へは広げない。
      // 中央の一間へ全員を固めず、結べた各区間から安全な足場を拾う。
      // 従来の中央区間の候補も含め、配置できた番兵を減らさず八人以内で分散する。
      // 候補作りと間引きは設営時だけ。遠景の組数・形・材質は増やさない。
      const candidates = [], people = [];
      for (let i = start; i < segments.length; i++) {
        const s = segments[i], mx = (s[0] + s[2]) / 2, mz = (s[1] + s[3]) / 2;
        const length = Math.hypot(s[2] - s[0], s[3] - s[1]);
        let nx = -(s[3] - s[1]) / length, nz = (s[2] - s[0]) / length;
        if (nx * (HON.x - mx) + nz * (HON.z - mz) > 0) { nx = -nx; nz = -nz; }
        for (let j = 0; j < 8; j++) {
          const t = (j + 0.5) / 8;
          const fx = s[0] + (s[2] - s[0]) * t, fz = s[1] + (s[3] - s[1]) * t;
          const x = fx + nx * 1.8, z = fz + nz * 1.8;
          if (distToPolyline(x, z, NAGARA) < NAGARA_WIDTH + 2 || inabaPathDistance(x, z) < 8
            || Math.hypot(x - FUNA.x, z - FUNA.z) < 16
            || Math.abs(W.heightAt(x, z) - W.heightAt(fx, fz)) > 0.9) continue;
          candidates.push({ x, z, facing: Math.atan2(-nx, -nz), k: 'spear', flag: 0 });
        }
      }
      const count = Math.min(8, candidates.length);
      for (let j = 0; j < count; j++)
        people.push(candidates[Math.floor((j + 0.5) * candidates.length / count)]);
      if (people.length) {
        // 既存の兵の形と材質を共用し、翌日の設営時に各方面一組だけ作る。
        const watch = W.addDistantArmy({ people, team: 0, flag: 'oda', armor: 0x2a2622,
          seed: 15680 + start, host: false });
        watch.army.noWake = true;
      }
    }
  }
  if (segments.length) rt.scene.add(shikaWalls(W, segments));
}
// 搦手へ移る時は、実際に歩く最初の道の内へ二列で置く。
// 町と同じ横並びで西へずらすと、十歩先の仲間が四十歩も高い切岸へ出る。
// 登りは下の二つの折り返し（約二百八十歩）を暗転の間に済ませ、腰曲輪の下の折れ（KARA_TRAIL[9]）から始める。
// 戦全体を四〜七分に収める（kaito の決まり）。道・曲輪は変えず、物見と見回りの組は始まりの先の直線へ移す。
const KARA_START = 9;
// 物見と見回りの組を置く所（始まりの次の直線の途中）。登り始めてすぐ列の頭とぶつかる。
const KARA_SCOUT = { x: KARA_TRAIL[KARA_START][0] + (KARA_TRAIL[KARA_START + 1][0] - KARA_TRAIL[KARA_START][0]) * .45, z: KARA_TRAIL[KARA_START][1] + (KARA_TRAIL[KARA_START + 1][1] - KARA_TRAIL[KARA_START][1]) * .45 };
const KARA_PATROL = { x: KARA_TRAIL[KARA_START][0] + (KARA_TRAIL[KARA_START + 1][0] - KARA_TRAIL[KARA_START][0]) * .8, z: KARA_TRAIL[KARA_START][1] + (KARA_TRAIL[KARA_START + 1][1] - KARA_TRAIL[KARA_START][1]) * .8 };
const KARA_FOOT = { x: KARA_TRAIL[KARA_START][0], z: KARA_TRAIL[KARA_START][1] };
// 始まりの折れへ来る一つ手前の直線（後ろ向き）。列はこの直線の上に二人ずつ並べる。
const KARA_BACK = (() => {
  const a = KARA_TRAIL[KARA_START - 1], b = KARA_TRAIL[KARA_START], len = Math.hypot(a[0] - b[0], a[1] - b[1]);
  return { x: (a[0] - b[0]) / len, z: (a[1] - b[1]) / len, len, heading: Math.atan2(b[0] - a[0], b[1] - a[1]) };
})();
// 始まりの直線の上、折れから back 歩後ろ・横へ side 歩の所。
function karaSpot(back, side = 0) {
  const B = KARA_BACK, d = Math.max(1, Math.min(B.len - 1, back));
  return { x: KARA_FOOT.x + B.x * d - B.z * side, z: KARA_FOOT.z + B.z * d + B.x * side };
}
function placeKaraGroup(rt, g, front) {
  const B = KARA_BACK, c = karaSpot(front);
  g.formation = 'column'; g.colW = 2; g.facing = B.heading; g._face = B.heading;
  g.roadCenterGap = 1.8;
  placeGroup(rt, g, c.x, c.z);
  for (const u of g.units) {
    if (!u.alive || u.gone || u.fleeing || u.woundOut || u.rearWound) continue;
    // 山の細道は徒歩の二人列。町の騎馬を持ち込み、馬腹で道を塞がない。
    if (u.mounted) rt.army.setMounted(u, false);
    // 道の向きに沿って二列を置き、中央の通り道を空ける。
    const dx = u.pos.x - KARA_FOOT.x, dz = u.pos.z - KARA_FOOT.z;
    const along = dx * B.x + dz * B.z;
    const q = karaSpot(along, u.slot % 2 ? -g.roadCenterGap : g.roadCenterGap);
    u.pos.x = q.x; u.pos.z = q.z;
    u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
    u.heading = B.heading; u.mesh.position.copy(u.pos); u.mesh.rotation.y = B.heading;
  }
}
// 短い暗転（場面の移り。動きを減らす設定では、すぐ切り替える）
function blackCut(rt, mid, text) {
  const still = reduceMotion();
  const d = document.createElement('div');
  d.style.cssText = `position:fixed;inset:0;background:#000;color:#ece4d2;display:grid;place-items:center;padding:24px;box-sizing:border-box;text-align:center;font-size:24px;line-height:1.6;white-space:pre-line;opacity:0;pointer-events:none;z-index:1;transition:opacity ${still ? 0 : 0.6}s`;
  // 真っ暗な故障や夜と取り違えないよう、移る時と行き先を幕に書く。
  d.textContent = text;
  d.setAttribute('role', 'status');
  document.body.appendChild(d);
  requestAnimationFrame(() => { d.style.opacity = '1'; });
  // 戦を出た時は幕をすぐ外す。次の戦や町に黒い幕を残さない（稲生 7）。
  const drop = () => d.remove();
  rt.cleanupTasks?.add(drop);
  const dropT = setTimeout(drop, 6000);
  // 12/23 F84（K727・?f84leak=1 の時だけ）：戦を出た後も 6 秒の待ちが drop を持ち、同じ閉じ包みの rt・mid から前の戦（Battle）が丸ごと残った（同じ頁で稲葉山を終わりまで遊んで題へ戻した後のヒープの写しの根からの道）。戦の片付けで待ちも消す（幕は drop が外す）
  if (F84LEAK) rt.cleanupTasks?.add(() => clearTimeout(dropT));
  // 場面替えの中で例外が出ても、幕を上げて戦を続ける（段の切り替えで止めない。稲生 1）。
  rt.after(still ? 0.1 : 0.8, () => {
    rt.cutT = rt.t;   // 暗転の間の置き直し（audit が「兵が飛んだ」に数えない）
    try { mid(); } catch (e) { console.error(e); }
    d.style.opacity = '0'; rt.after(1.2, drop);
  });
}

// 遠くから見上げる金華山と山上の城（kaito 11/3 Z「ただの山で城になっていない」）。
// 描く距離は百五十歩まで。それより遠い山の上部と城は描かれず、町からも鹿垣からも裸の斜面に見えた。
// 山の上部・曲輪の平場・柵・建物・幟を一つの粗い形にまとめ、百四十歩より遠い所だけを空の手前の深さで描く。
// 近い所は本物の地面と城が描くので、この形は捨てる（同じ物を二重に見せない）。一つの描画で軽く。
// 手本：岐阜市の山上部発掘（一ノ門の巨石石垣・天守台周り）と中井均氏の山上部縄張図（細い尾根に曲輪が並ぶ）。docs/battle_refs/inabayama.md
function farSummit(rt) {
  const W = rt.world, plan = INABAYAMA_PLAN, pos = [], col = [], nor = [], fk = [];
  const c = new THREE.Color(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), fn = new THREE.Vector3();
  // 柵・建物の面は面ごとの向き（縁が立つ）。林の斑は付けない（fk 0）。
  const tri = (a, b, d, hex) => {
    pos.push(...a, ...b, ...d); c.setHex(hex);
    e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); e2.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); fn.crossVectors(e1, e2).normalize();
    for (let i = 0; i < 3; i++) { col.push(c.r, c.g, c.b); nor.push(fn.x, fn.y, fn.z); fk.push(0); }
  };
  const quad = (a, b, d, e, hex) => { tri(a, b, d, hex); tri(a, d, e, hex); };
  // 11/13 クラウドわ（K096「ただの山で城になっていない」）：曲輪の内の判定の引数が逆で（inPoly(x, z, poly)）平場の土色が一度も出ず、
  //   面ごとの一色と面ごとの向きで、町から見上げた山の上が角ばった緑の板の塊になっていた。
  //   格子の点ごとに色と向き（標高の差から）を持たせてなめらかにし、林の樹冠の斑は描く時に足す。
  //   曲輪の平場は伐り払った土、その縁の下の切岸は削った赤土の帯にして、尾根に段々の城が並ぶのを遠目に読めるようにする（山城の切岸・削平地）。
  const inside = (x, z) => plan.kuruwa.some((k) => inPoly(k.poly, x, z));
  const scarp = (x, z, y) => {
    for (const k of plan.kuruwa) {
      if (k.id === 'yakata') continue;
      let d = Infinity;
      for (let i = 0, j = k.poly.length - 1; i < k.poly.length; j = i++) {
        const [ax, az] = k.poly[j], [bx, bz] = k.poly[i], vx = bx - ax, vz = bz - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)));
        d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t));
      }
      if (d < 5) { const dy = W.heightAt(k.poly[0][0], k.poly[0][1]) - y; if (dy > 1.5 && dy < 12) return 1 - d / 5; }
    }
    return 0;
  };
  const S = 4, x0 = -152, x1 = 152, z0 = -180, z1 = 32, nx = Math.round((x1 - x0) / S), nz = Math.round((z1 - z0) / S);
  const H = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) H.push(W.heightAt(x0 + i * S, z0 + j * S));
  const h = (i, j) => H[Math.max(0, Math.min(nz, j)) * (nx + 1) + Math.max(0, Math.min(nx, i))];
  const V = [];   // 格子の点ごとの [位置, 色, 向き, 林]
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * S, z = z0 + j * S, y = h(i, j);
    const gx = (h(i + 1, j) - h(i - 1, j)) / (2 * S), gz = (h(i, j + 1) - h(i, j - 1)) / (2 * S);
    fn.set(-gx, 1, -gz).normalize();
    const grad = Math.hypot(gx, gz);
    let hex, f = 1;
    if (inside(x, z)) { hex = 0x8c8058; f = 0.35; }
    else {
      const sc = y > 40 ? scarp(x, z, y) : 0;
      if (sc > 0) { c.setHex(0x48663a).lerp(new THREE.Color(0x86684a), Math.min(0.8, sc * 1.3)); hex = c.getHex(); f = 1 - Math.min(0.8, sc * 1.3) * 0.7; }
      else if (grad > 1.5 && inabaRockBand(x, z) > 0.5) { hex = 0x7d7666; f = 0.5; }
      else hex = 0x3a5530;   // 夏の赤松と雑木の濃い緑（芝の明るさにしない）
    }
    // 杉と雑木の塊の大きな明暗（谷は暗く、尾根は明るく）
    const k = 0.86 + 0.12 * Math.sin(x * 0.21 + z * 0.07) * Math.sin(z * 0.17 - x * 0.05) + 0.05 * Math.sin(x * 0.9 + z * 1.3);
    c.setHex(hex).multiplyScalar(k);
    V.push([[x, y, z], [c.r, c.g, c.b], [fn.x, fn.y, fn.z], f]);
  }
  const put = (v) => { pos.push(...v[0]); col.push(...v[1]); nor.push(...v[2]); fk.push(v[3]); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = V[j * (nx + 1) + i], b = V[j * (nx + 1) + i + 1], d = V[(j + 1) * (nx + 1) + i + 1], e = V[(j + 1) * (nx + 1) + i];
    // 山の上部だけ（麓の平地は描かない。遠い平地は霞と遠景の山に任せる）
    if (Math.max(a[0][1], b[0][1], d[0][1], e[0][1]) < 30) continue;
    put(a); put(e); put(d); put(a); put(d); put(b);
  }
  // 柵：曲輪の縁に沿う低い板と杭の帯（遠目には一本の暗い線）
  for (const k of plan.kuruwa) {
    if (!k.wall) continue;
    for (let i = 0; i < k.poly.length; i++) {
      const p = k.poly[i], q = k.poly[(i + 1) % k.poly.length];
      const ya = W.heightAt(p[0], p[1]), yb = W.heightAt(q[0], q[1]);
      // 土塁の肩の土と、その上の板柵（遠目に曲輪の縁が二筋の帯で読める）
      quad([p[0], ya - 0.6, p[1]], [q[0], yb - 0.6, q[1]], [q[0], yb + 1, q[1]], [p[0], ya + 1, p[1]], 0x7a6248);
      // 11/14 クラウドさ（K096 ④）：遠目に曲輪の縁が城の塀と読めるよう、暗い板の帯を土壁の塀（明るい土色）と笠の屋根にする
      quad([p[0], ya + 1, p[1]], [q[0], yb + 1, q[1]], [q[0], yb + 3.1, q[1]], [p[0], ya + 3.1, p[1]], 0x9a8262);
      {
        const ex = q[0] - p[0], ez = q[1] - p[1], el = Math.hypot(ex, ez) || 1, ox = -ez / el * 0.7, oz = ex / el * 0.7;
        quad([p[0] + ox, ya + 3.0, p[1] + oz], [q[0] + ox, yb + 3.0, q[1] + oz], [q[0], yb + 3.6, q[1]], [p[0], ya + 3.6, p[1]], 0x34302a);
        quad([p[0] - ox, ya + 3.0, p[1] - oz], [q[0] - ox, yb + 3.0, q[1] - oz], [q[0], yb + 3.6, q[1]], [p[0], ya + 3.6, p[1]], 0x34302a);
      }
    }
  }
  // 11/14 クラウドさ（K096 ④「山上の建物が小さく少ない」）：山の上の建物は細かい部品に分かれ、箱の大きさの篩（3〜26歩）で
  //   32 個の小さな茶の箱しか残らず、町（二百歩先）から見上げると点にしか見えなかった。城の部屋の一覧（主殿・遠侍・長屋・蔵・番所・物見櫓）から、
  //   土壁と板葺きの屋根の建物を遠景用に一回り大きく（一・四倍）作る。物見櫓は脚と高い望楼まで立てる。天守・二重櫓は置かない（kaito 10/2 の土の城）
  const SC = 1.4, rooms = [];
  for (const I of NAKA_ROOMS.list) {
    const lv = I.levels && I.levels[0];
    if (!lv || I.z > 0) continue;
    const gy = W.heightAt(I.x, I.z);
    if (gy < 45) continue;
    const tower = I.kind === 'yagura', hw = lv.w / 2 * SC, hd = lv.d / 2 * SC, cs = Math.cos(I.rot || 0), sn = Math.sin(I.rot || 0);
    const P = (lx, lz, y) => [I.x + lx * cs + lz * sn, y, I.z - lx * sn + lz * cs];
    const base = tower ? Math.max(gy, lv.y - 0.3) : gy - 0.4, eave = (tower ? lv.y : gy) + (lv.h || 2.4) * SC, top = eave + Math.max(hw, hd) * (tower ? 0.9 : 0.55);
    rooms.push([I.x, I.z, Math.max(hw, hd) + 1]);
    const wall = tower ? 0x6e5a44 : I.kind === 'goten' ? 0xa08a68 : 0x917a5a;
    if (tower && lv.y - gy > 1.5) {
      // 望楼の下の四本の脚（遠目には細い柱の束）
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const lx = sx * hw * 0.8, lz = sz * hd * 0.8, t = 0.35;
        quad(P(lx - t, lz, gy), P(lx + t, lz, gy), P(lx + t, lz, base), P(lx - t, lz, base), 0x4a3a2a);
        quad(P(lx, lz - t, gy), P(lx, lz + t, gy), P(lx, lz + t, base), P(lx, lz - t, base), 0x4a3a2a);
      }
    }
    const A = P(-hw, -hd, 0), B = P(hw, -hd, 0), C = P(hw, hd, 0), D = P(-hw, hd, 0);
    const at = (p, y) => [p[0], y, p[2]];
    for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) quad(at(p, base), at(q, base), at(q, eave), at(p, eave), wall);
    // 軒を少し出した寄棟（入母屋の棟は遠目に一本の線になるので、棟を長辺に沿って伸ばす）
    const o = 1.12, E = [A, B, C, D].map((p) => [I.x + (p[0] - I.x) * o, eave - 0.2, I.z + (p[2] - I.z) * o]);
    const rl = hw > hd ? (hw - hd) * 0.8 : 0, rz = hd > hw ? (hd - hw) * 0.8 : 0;
    const R1 = P(-rl, -rz, top), R2 = P(rl, rz, top);
    tri(E[0], E[1], hw > hd ? R2 : R1, 0x3a332c); if (hw > hd) tri(E[0], R2, R1, 0x3a332c);
    tri(E[2], E[3], hw > hd ? R1 : R2, 0x3a332c); if (hw > hd) tri(E[2], R1, R2, 0x3a332c);
    tri(E[1], E[2], R2, 0x332d27); if (hd >= hw) tri(E[1], R2, R1, 0x332d27);
    tri(E[3], E[0], R1, 0x332d27); if (hd >= hw) tri(E[3], R1, R2, 0x332d27);
  }
  // 建物：山の上に建てた本物の建物の大きさと色から、箱と寄棟の屋根を作る（位置と形は城の作りのまま。上の一覧に載った建物の所は除く）
  const box = new THREE.Box3(), v = new THREE.Vector3();
  rt.scene.updateMatrixWorld(true);
  rt.scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || !o.geometry) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!m || m.isShaderMaterial || m.transparent) return;
    box.setFromObject(o);
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2;
    if (cz > 0 || W.heightAt(cx, cz) < 60) return;
    if (rooms.some(([rx, rz, rr]) => Math.hypot(cx - rx, cz - rz) < rr)) return;
    box.getSize(v);
    if (Math.max(v.x, v.z) < 3 || Math.max(v.x, v.z) > 26 || v.y < 2 || v.y > 16) return;
    const g = box.min.y, top = box.max.y, roof = g + (top - g) * 0.62;
    const wall = m.color && m.color.getHex() !== 0xffffff ? m.color.getHex() : 0x75624b;
    const A = [box.min.x, g, box.min.z], B = [box.max.x, g, box.min.z], C = [box.max.x, g, box.max.z], D = [box.min.x, g, box.max.z];
    const up = (p, y) => [p[0], y, p[2]];
    for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) quad(p, q, up(q, roof), up(p, roof), wall);
    const peak = [cx, top, cz];
    for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) tri(up(p, roof), up(q, roof), peak, 0x3e362e);
  });
  // 幟は紋のある saitoNobori に任せる。遠景の城へ無地の白い板を
  // 重ねると、通常の幟の布を直しても白い柱が残る（通し確認 11/10）。
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('fk', new THREE.Float32BufferAttribute(fk, 1));
  const U = W.mountU;
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, fog: false,
    uniforms: { camFar: { value: 150 }, sunDir: U.sunDir, hazeCol: { value: rt.scene.fog ? rt.scene.fog.color : new THREE.Color(0xb8c4cc) }, night: U.night || { value: 0 } },
    vertexShader: 'attribute vec3 color; attribute float fk; varying vec3 vC; varying vec3 vN; varying vec3 vW; varying float vD; varying float vZ; varying float vF; void main(){ vC = color; vF = fk; vW = (modelMatrix * vec4(position, 1.0)).xyz; vN = normalize(mat3(modelMatrix) * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = length(mv.xyz); vZ = -mv.z; gl_Position = projectionMatrix * mv;'
      // 描く距離（百五十歩）の外でも、空と遠景の山より手前・近くの物より奥の深さに収める
      + ' gl_Position.z = gl_Position.w * (0.99999 + 0.0000085 * clamp((vD - 140.0) / 1500.0, 0.0, 1.0)); }',
    fragmentShader: 'uniform vec3 sunDir, hazeCol; uniform float night, camFar; varying vec3 vC; varying vec3 vN; varying float vD; varying float vZ; varying vec3 vW; varying float vF;'
      + ' float ibH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }'
      + ' float ibV(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(ibH(i), ibH(i + vec2(1.0, 0.0)), f.x), mix(ibH(i + vec2(0.0, 1.0)), ibH(i + 1.0), f.x), f.y); }'
      // 本物の地面が描かれる奥行き（カメラの描く距離）の内は捨てる。斜めの端で百四十歩の円だけで切ると、
      // 画面の端で粗い緑の面が本物の尾根の上へはみ出していた（関所1 11/10）。一人称で遠くまで描く時も揃う。
      + ' void main(){ if (vD < 140.0 || vZ < camFar - 1.0) discard; vec3 n = normalize(vN); if (n.y < 0.0) n = -n; float l = 0.78 + 0.42 * max(dot(n, normalize(sunDir)), 0.0);'
      // 樹冠一つ（約二・五歩）の明暗と、林の塊の斑。遠くで画素より細かくなる斑は薄めて市松に見せない（10/31 の教え）。
      + ' float fz = 1.0 - smoothstep(260.0, 650.0, vD); float n1 = ibV(vW.xz * 0.24 + vW.y * 0.1) * 0.6 + ibV(vW.xz * 0.55 - vW.y * 0.2 + 3.1) * 0.4, n2 = ibV(vW.xz * 0.11 + 7.3);'
      + ' vec3 cc = vC * mix(1.0, 0.4 + 1.1 * n1 * n1 + 0.2 * n1, vF * fz) * mix(1.0, 0.8 + 0.36 * n2, vF);'
      + ' vec3 c = cc * l * (1.0 - 0.6 * night); float h = clamp(0.06 + (vD - 140.0) / 1300.0, 0.0, 0.5);'
      + ' gl_FragColor = vec4(mix(c, hazeCol, h), 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.userData.noShadow = true;
  mesh.onBeforeRender = (r, sc, cam) => { mat.uniforms.camFar.value = cam.far || 150; };
  rt.scene.add(mesh);
  return mesh;
}

const ODA = { flag: 'oda' };

// 夜明けの色（鳶ヶ巣山砦夜襲・強右衛門と同じ作り）。のちに setTime('morning') で朝へ移ろう
const DAWN = { time: 'morning', sky: 0x7e7a88, fog: 0x6e6c7a, sun: 0xffbe86, sunI: 1.05, hs: 0xa4a0b4, hg: 0x362e26, hI: 1.0, top: 0x46506c, glow: 0.24, dir: [1, 0.08, 0.3], mount: 0x262624 };
// env：空の映り込み（PMREM）を作り直すか。重いので、少しずつ移ろう間は false にし、最後に一度だけ作る
export function applyLook(rt, L, env = true) {
  const W = rt.world;
  // 同じ時間帯なら空の映り込みを作り直さない。夜は遠景の見通しも夜にそろえる。
  const time = L.time || (L === NIGHT ? 'night' : 'dusk');
  if (W.timeKey !== time) W.setTime(time);
  // 戦の途中で呼ぶと setTime が夕暮れへの移ろいを始めて、下の色を上書きしてしまうので止める
  W.fade = null;
  const grade = gradeOf(time, W.mood);
  W.scene.userData.colorGrade = copyGrade(grade);
  // 夜の色を渡した時は、画質「低」でも月明かりが見えるよう描画側へ知らせる。
  W.lookDark = time === 'night';
  W.scene.background.set(L.sky);
  W.scene.fog.color.set(L.fog).lerp(new THREE.Color(grade.fog), 0.35);
  W.sun.color.set(L.sun); W.sun.intensity = L.sunI;
  W.hemi.color.set(L.hs); W.hemi.groundColor.set(L.hg); W.hemi.intensity = L.hI; W.baseHemi = L.hI;
  W.sunOffset.set(...L.dir).normalize().multiplyScalar(120);
  const U = W.skyMat.uniforms;
  U.top.value.set(L.top); U.bottom.value.copy(W.scene.fog.color);
  U.sunDir.value.set(...L.dir).normalize(); U.sunCol.value.set(L.sun);
  U.glowK.value = L.glow; U.cover.value = 0.35;
  W.mountMats.forEach((m, k) => { const far = m.color.clone().set(L.mount); m.color.set(L.fog).lerp(far, [0.78, 0.52, 0.3][k]); });
  if (env) W.updateEnv();
}

// 夜の色（箕作城の夜攻め・本能寺で使う）
export const NIGHT = { sky: 0x2a3446, fog: 0x283244, sun: 0x9eb0d0, sunI: 0.7, hs: 0x8494b4, hg: 0x2a2a2c, hI: 1.25, top: 0x151c2e, glow: 0.05, dir: [0.8, 0.16, -0.4], mount: 0x13171e };
export { DAWN };

// 既存の戦からの読み口を保ち、旗だけなら城の定義を読まずに使えるようにする。
export { customFlag } from './textures.js';
// 縦書きの字（字の旗）
export function flagColumn(g, text, x, y0, y1, size) {
  g.font = `bold ${Math.round(size)}px "Hiragino Mincho ProN", "Yu Mincho", serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const cs = [...text], step = (y1 - y0) / cs.length;
  cs.forEach((ch, i) => { g.globalAlpha = 0.35; g.fillText(ch, x + 0.8, y0 + step * (i + 0.5) + 0.6); g.globalAlpha = 1; g.fillText(ch, x, y0 + step * (i + 0.5)); });
}
export const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk, ...(s.o || {}) } }));
export const gone = (g) => !g || g.count === 0 || g.routed;

// 旗から横へ離れても、鹿垣の内で仲間と戦っていれば持ち場にいる。
// 案内に使う守りの帯とそろえ、左右の味方へ寄っただけで集合へ戻さない。
function inabaInsideHoldLine(rt) {
  const p = rt.player.u.pos, point = rt.flags.holdPoint;
  return !!point && Math.abs(p.x - point.x) <= 34
    && p.z >= SHIKA_Z && p.z <= SHIKA_Z + 14
    && Math.abs(p.y - rt.world.heightAt(point.x, point.z)) < 3;
}

// 倒れ込み中も alive が残るため、接敵と目標達成は戦える本人だけを数える。
function inabaSallyPlayerReady(rt) {
  const u = rt.player.u;
  return u.alive && u.hp > 0 && !u.dying && !u.downed && !rt.retryOpen;
}

// 味方だけで先発を崩しても、本人の迎撃を済みにしない。
// 誰も残らない時は城内の少人数が同じ道を下り、目標の相手を失わないようにする。
function inabaSallyReserve(rt, groups) {
  const F = rt.flags;
  if (F.oteContactT != null || F.otePlayerFought || F.oteReservePending || !groups.every(gone)) return;
  F.oteReservePending = true;
  // おかしい所 267（12/10 クラウドす）：後続が下りる度に同じ声が三度。二度目からは短い別の声を一度だけ（?k265=0 で前）
  F.oteReserveN = (F.oteReserveN || 0) + 1;
  if (!K26X || F.oteReserveN === 1) rt.say('足軽', '城兵の後続が坂を下りるぞ。鹿垣の内で迎えよ！', 3);
  else if (F.oteReserveN === 2) rt.say('足軽', 'まだ下りて来る！', 2.4);
  rt.after(5, () => {
    F.oteReservePending = false;
    if (rt.flags !== F || F.step !== 2 || rt.over || F.ending || !inabaSallyPlayerReady(rt)
      || F.oteContactT != null || F.otePlayerFought) return;
    if (![F.ote, F.ote2, F.oteReserve].every(gone)) return;
    // 坂で先発が詰まった時は、麓まで下りた後続が鹿垣へ寄せる。
    // 到着を時刻だけで済ませず、本人の前へ実兵を歩かせる。
    const start = F.oteFootReserve ? SALLY_WAY.length - 2 : 1;
    const at = SALLY_WAY[start];
    // 先発が全員退いた時だけ四人。同時に戦う兵を積み増さない。
    const g = F.oteReserve = enemyGroup(rt, { fixed: true, faction: 'saito', name: '大手の後続',
      anchor: { x: at[0], z: at[1] }, facing: 0, order: 'hold', aggro: 0, width: 3,
      morale: 72, fleeDir: { x: 0, z: -1 }, historicalOrders: true }, [{ type: 'ashigaru', n: 4 }]);
    march(g, SALLY_WAY.slice(start), 'attack', 3.4);
    rt.marker('oteReserve', () => nearGuard(rt, g, true), '大手の後続', { red: true, group: g });
    // 11/11 クラウドし：鹿垣の旗で待つ本人の前へ来る前に、後続の四人が鹿垣の西 (-36,54) で味方に崩されて逃げ、
    //   また四人が出る、を五分余り繰り返して②が終わらなかった（描かない流し）。二組目からは崩れずに本人の前まで寄せ、
    //   三組目も目前へ来ないまま失せたら、鹿垣の線で城兵を迎えた事にする
    F.oteReserveN = (F.oteReserveN || 0) + 1;
    if (F.oteReserveN >= 2) g.noRout = true;
    if (F.oteReserveN >= 3 && F.oteContactT == null) F.oteContactT = rt.t;
  });
}

// 大手の打って出る二組（翌日の鹿垣の段＝②で坂を下りる）。
// 11/18 クラウドか：町の段（①）の間に坂の下で待つこの二組へ味方が寄せて討ち、①の終わりには崩れて逃げていた
//   （act bot 段2の本人の討ち取り0・描かずの足取りで②の初めから二組とも flee、本人の四十歩内に城兵が来ないまま百秒）。
//   翌日の段（sally）の初めに、崩れた・六割を切った組は城から出直した新手に替える（inabaFreshSally）。
// 11/20 クラウド kaito2（kaito_now ③『主人公が一人にならない』・前の写真 250秒の坂の道・450秒の中枢曲輪の下で本人だけが写った）：
//   登りの段（step 3〜）から、木下の手の足軽の一組（十人・幟持ち付き）を本人の三〜五歩後ろに付けて一緒に上らせる。
//   本人が六歩より離れたら追い（move）、近ければ本人の脇で構え、八歩内の敵とは斬り合う。新しい本物は十人だけ（250の枠の内・1コマ 21ms を見て十二→十）
// 01/01 iMac JPjoy 六十六本目（K0101TF・紙 docs/specs/k0101_inaba_tomo2.md・五十三本目 K0101ET の次の手）：供が付いて来なかった（描かず 1 本：97m 先に 2 人・一番寄って 23m）。
//   根は三つ＝①本人の四歩後ろは見える所で共通の出所ずらしが遠くへ移す ②上限の削りで十人が二人 ③本人へ真っすぐ向かう（move）ので山肌・切岸で進めない。
//   ③は自分の組が使っている共通の付き方（army_think.js＝本人の足跡をなぞる・遅れたら駆ける）を、名指しの口 g.trailFollow で供にも使う（本人の組にはしない＝下知・組の数に入らない）。
//   ①は本人の足跡を後ろへ戻り、四十m より遠く画面の枠の外の点（無ければ七十m より遠い点）に立てる。足跡が足りない間は二十五秒まで待つ。②は共通の席の口 capSeat。?k0101tf=0 で前
const K0101TF = typeof location === 'undefined' || !/[?&]k0101tf=0(&|$)/.test(location.search);
function inabaEscortSpot(rt) {
  const T = rt.army?.playerTrail?.(), p = rt.player.u.pos; if (!T || T.length < 2) return null;
  for (let i = T.length - 1; i >= 0; i--) {
    const d = Math.hypot(T[i].x - p.x, T[i].z - p.z); if (d < 40) continue;
    let seen = true; try { seen = !!inFrameSpot(rt, T[i].x, T[i].z, 8); } catch (e) { seen = true; }
    if (d >= 70 || !seen) return { x: T[i].x, z: T[i].z };
  }
  return null;
}
function inabaEscort(rt) {
  const F = rt.flags, P = rt.player.u;
  if (!(F._escT > rt.t)) F._escT = rt.t + 0.5; else return;
  if (!F.escort) {
    const h = P.heading || 0;
    let back = null;
    if (K0101TF) { if (F._escWait == null) F._escWait = rt.t + 25; back = inabaEscortSpot(rt); if (!back && rt.t < F._escWait) return; }
    F.escort = allyGroup(rt, { name: '木下の手の足軽', anchor: back || { x: P.pos.x - Math.sin(h) * 4, z: P.pos.z - Math.cos(h) * 4 }, ...(back ? { noGuard: true, popOk: true } : null), ...(K0101TF ? { capSeat: 10 } : null), facing: back ? Math.atan2(P.pos.x - back.x, P.pos.z - back.z) : h, width: 4, aggro: 8, seekRange: 10, noRout: true, formation: 'column', colW: 3 },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }], ODA));
    F.escort.stay = false;
    F.escort.directOrders = true;   // K643：本人の脇の組は本人の声で動く（本陣の使番を毎回走らせない）
  }
  const g = F.escort; if (!g.units.some((u) => u.alive)) return;
  const c = g.center(); if (!c) return;
  const h = P.heading || 0, bx = P.pos.x - Math.sin(h) * 3.5, bz = P.pos.z - Math.cos(h) * 3.5;
  const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
  if (K0101TF) {   // 共通の付き方（足跡をなぞる・遅れたら駆ける）。持ち場は本人の三歩半後ろ
    g.trailFollow = true; g.order = 'follow'; g.anchor.x = bx; g.anchor.z = bz; g.facing = h; g.dest = null; g.path = null; g.catchUp = true; g.formation = d > 6 ? 'column' : 'yari';
    return;
  }
  const fighting = g.units.some((u) => u.alive && u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 8));
  if (fighting && d < 14) return;
  if (d > 6) { g.order = 'move'; g.dest = { x: bx, z: bz }; g.path = null; g.formation = 'column'; g.catchUp = true; }
  else { g.order = 'hold'; g.anchor = { x: bx, z: bz }; g.dest = null; g.facing = h; g.formation = 'yari'; g.catchUp = false; }
}

// 12/31 iMac JPjoy（docs/specs/k1231_uchidashi.md）：打って出る二組が共通の本物の上限（units.js REALCAP_Q 150）で 21→18・13→2 人に削られ、
//   さらに坂の下で狙える印に戻る二十五秒のうちに麓の味方に討ち尽くされ、鹿垣の本人の前へ一人も着かなかった。書いた人数を出し、口へ着くまで（最長六十秒）狙わせない。?k1231ina=0 で前
const K1231INA = typeof location === 'undefined' || !/[?&]k1231ina=0(&|$)/.test(location.search);
const INA_SALLY_MAX = K1231INA ? 60 : 25;
function inabaSallyGroup(rt, key) {
  const g = key === 'ote'
    ? enemyGroup(rt, { fixed: true, ...(K1231INA ? { capKeep: 21 } : {}), faction: 'saito', name: '大手の斎藤勢', anchor: { x: SALLY_WAY[1][0], z: SALLY_WAY[1][1] }, facing: 0, order: 'hold', aggro: 0, fire: false, noAI: true, historicalOrders: true, width: 8, morale: 72, fleeDir: { x: 0, z: -1 }, formation: 'yari' },
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 16 }, { type: 'bow', n: 3 }, { type: 'gun', n: 1 }])
    : enemyGroup(rt, { fixed: true, ...(K1231INA ? { capKeep: 13 } : {}), faction: 'saito', name: '大手の新手', anchor: { x: SALLY_WAY[0][0], z: SALLY_WAY[0][1] }, facing: 0, order: 'hold', aggro: 0, fire: false, noAI: true, historicalOrders: true, width: 7, morale: 66, fleeDir: { x: 0, z: -1 } },
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }, { type: 'bow', n: 2 }]);
  g.sallyKey = key;
  // 12/11 クラウド jolly（kaito_play_1211 の17・39「何もしないのに済む・勢いが無い」）：待つ間に遠い組として三人まで眠らされ（real_focus.js sleepFarFor）、二十一人と十三人の打って出が三人ずつで来た→眠らせない（?k1211ina=0 で前）
  if (K1211INA) { g.noSleepFar = true; g._rfNoSleep = true; }
  // 坂の下で出番を待つ間は、麓の囲みの手（森・坂井・佐久間・池田の本物の兵・aggro 20）の狙いから外す。
  //   外さないと、打って出る前に坂の下で討たれて崩れ、鹿垣の本人の前へ一人も来なかった（11/18 クラウドか・描かずの足取り）。
  for (const u of g.units) u.noTarget = true;
  g.sallyWaiting = true;
  return g;
}
// 打って出た時（坂を下り始めた時）は、鹿垣の真ん中の口の前（道の終わりの十四歩内）へ着くか二十五秒たつまで狙いの外のまま。
//   下りる途中で麓の囲みの手に横から討たれ、本人の前へ来ないまま崩れていた（11/18 クラウドか・act bot ②の本人の討ち取り0〜1）。
//   now=true（段の替わり目）はその場で戻す。
function inabaSallyGo(g, rt = null, now = true) {
  if (!g || !g.sallyWaiting) return;
  if (!now) { if (g.sallyRunT == null) g.sallyRunT = rt.t; return; }
  g.sallyWaiting = false;
  for (const u of g.units) u.noTarget = false;
}
function inabaSallyReveal(rt, g) {
  if (!g || !g.sallyWaiting || g.sallyRunT == null || gone(g)) return;
  const end = SALLY_WAY[SALLY_WAY.length - 1], c = g.center(g._centerProbe);
  if (rt.t - g.sallyRunT > INA_SALLY_MAX || Math.hypot(c.x - end[0], c.z - end[1]) < 14) {
    inabaSallyGo(g);
    // 11/18 クラウドか：口へ着いた大手の斎藤勢は、旗に立つ本人へ打ち込む（天王寺の打って出た殿と同じ g.focus）。
    //   前は口で先に受ける藤吉郎の組とだけ斬り合い、本人の討ち取りは②で1だった（act bot・描かずの足取り）。
    //   新手（ote2）は今のまま近い敵と当たり、本人へ寄せるのは先の一組だけ。
    const P = rt.player.u;
    if (g.sallyKey === 'ote' && inabaSallyPlayerReady(rt) && Math.hypot(P.pos.x - end[0], P.pos.z - end[1]) < 30) {
      g.focus = P; g.focusMeFirst = true; g.focusMeRange = 10;
    }
  }
}
function inabaFreshSally(rt) {
  const F = rt.flags;
  for (const key of ['ote', 'ote2']) {
    const old = F[key];
    if (!old) continue;
    const ready = old.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.downed).length;
    if (!old.routed && old.order !== 'flee' && ready >= (old.initial || old.units.length) * 0.6) continue;
    for (const u of old.units) if (u.alive && !u.gone) rt.army.despawn(u);
    const g = inabaSallyGroup(rt, key);
    g.formation = 'yari'; g.yariRanks = Math.max(2, Math.ceil(g.count / 6)); g.aggro = Math.min(g.aggro, 10);
    if (key === 'ote2') g.sent = false;
    F[key] = g;
    for (const list of [F.oteForceGroups, F.stages?.stages?.[1]?.groups]) {
      const i = list ? list.indexOf(old) : -1;
      if (i >= 0) list[i] = g;
    }
  }
}
// 12/11 クラウド jolly（kaito_play_1211 の16「目の前に敵がたくさんいるのに勝利」）：筋書きの締め（scriptedEnd）は共通の勝ちの総崩れ（battle.js winRoutFoes）を通らないので、締めの時に敵の組を背を向けて退かせる
function k1211WinRout(rt) {
  const me = rt.player?.u?.team ?? 0;
  for (const g of rt.army.groups) if (g.team !== me && g.team <= 1 && !g.civ && !g.routed && g.count > 0) { g.noRout = false; g.morale = 0; g.winRout = true; }
}
// 12/11 クラウド jolly：kaito_play_1211 の種類を稲葉山で直した所（?k1211ina=0 で前）
const K1211INA = typeof location === 'undefined' || !/[?&]k1211ina=0(&|$)/.test(location.search);
const K0101EF = typeof location === 'undefined' || !/[?&]k0101ef=0(&|$)/.test(location.search);
const K0101MF = typeof location === 'undefined' || !/[?&]k0101mf=0(&|$)/.test(location.search);
const K0101ZAN = typeof location === 'undefined' || !/[?&]k0101zan=0(&|$)/.test(location.search);   // 1/01 町の段の生き残りが遠くに隠れて段が閉じない
const SHIKA_TXT = '鹿垣の内で仲間と並び、城兵を押し返せ';
// 敵の出発を待つ間も、持ち場と待つ長さを同じ札で伝える。
function inabaSallyWait(rt, showSeconds = false) {
  const F = rt.flags;
  if (rt.t - F.stepT < 16 && !gone(F.ote)) return showSeconds
    ? `敵が動くまであと${Math.ceil(16 - (rt.t - F.stepT))}秒。坂へ追うな`
    : '鹿垣の中で敵を討て';
  if (gone(F.ote) && !F.ote2.sent) {
    const left = Math.max(0, Math.ceil(F.ote2Due - rt.t));
    return showSeconds ? left > 0 ? `新手が動くまであと${left}秒。坂へ追うな` : '新手が坂を下りてくる。坂へ追うな'
      : '鹿垣の中で次の敵を討て';
  }
  return '';
}

// 11/8 critic60 十5：斎藤の白地の幟が遠目に「字も紋も無い真っ白な板」に見えた。布を一度だけ写して生成りの鼠に沈める（紋は残る）
const SAITO_CLOTH = new Map();
// 11/20 クラウド35（K470）：本丸の縁・切岸の上に置いた幟が、崖の面（傾き 1.5〜3）に刺さって立って見えた。
//   置き場の傾きが急な時だけ、六歩の内でいちばん平らな所（同じ平らさなら高い方＝崖の上の曲輪）へ寄せる。平らな置き場は今のまま
function flatSpot(W, x, z) {
  const sl = (px, pz) => Math.max(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => Math.abs(W.heightAt(px + dx * 1.2, pz + dz * 1.2) - W.heightAt(px, pz)) / 1.2));
  if (sl(x, z) < 0.6) return [x, z];
  let best = [x, z], bs = sl(x, z), by = W.heightAt(x, z);
  for (let r = 1.5; r <= 6; r += 1.5) for (let k = 0; k < 12; k++) {
    const a = k / 12 * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, s = sl(px, pz), y = W.heightAt(px, pz);
    if (s < bs - 0.05 || (Math.abs(s - bs) <= 0.05 && y > by)) { best = [px, pz]; bs = s; by = y; }
  }
  return best;
}
function saitoNobori(W, x, z, h) {
  [x, z] = flatSpot(W, x, z);
  const f = nobori(W, x, z, 'saito', h);
  f.traverse((o) => {
    if (!o.isMesh || !o.material?.map || Array.isArray(o.material)) return;
    const base = o.material;
    if (!SAITO_CLOTH.has(base)) {
      const m = base.clone();
      // 材質の複製は描画の関数を引き継がない。風・襞・手前の幟の退避も残す。
      m.onBeforeCompile = base.onBeforeCompile;
      m.customProgramCacheKey = base.customProgramCacheKey;
      m.color.setHex(0xa8a294);
      SAITO_CLOTH.set(base, m);
    }
    o.material = SAITO_CLOTH.get(base);
  });
  return f;
}

// 敵の札は隊の中心でなく、生きて見えている兵へ付ける。町・鹿垣・搦手も同じ判定にそろえる。
function nearGuard(rt, group, visibleOnly = false) {
  if (!group || group.hidden || group.noAI || group.routed || group.sent === false) return null;
  const p = rt.player.u.pos;
  let target = null, nearest = Infinity;
  for (const u of group.units) {
    if (!u.alive || u.hp <= 0 || u.dying || u.gone || u.fleeing || u.noTarget || u.woundOut
      || u.evacuatedWound || u.rearWound || u.downed || u.isStruct || u.civ
      || u.mesh?.visible === false && !u.camHidden) continue;
    // 任務の組は保ち、敵印だけは壁の裏・画面外の兵へ出さない。
    if (visibleOnly && (!u.mesh || u.camHidden || u.offscreen || !sightScreenUnit(rt, u))) continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z) + Math.abs(u.pos.y - p.y) * 4;
    if (d < nearest) { target = u; nearest = d; }
  }
  return target ? target.pos : null;
}
// 隊の中心は高さを持たず、折り返す山道では無人の斜面にもなる。
// 合図は戦える兵の足元から鳴らし、負傷者・敗走兵だけの隊には鳴らさせない。
// 長く伸びた列の先頭に固定すると、近くの仲間がいても小声や警戒声が届かない。
// 高低差も含めて近い兵を選ぶ。座標と兵は使い回し、音の数は増やさない。
function inabaCaller(rt, g) {
  if (gone(g)) return null;
  const p = rt.player.u.pos;
  let caller = null, nearest = Infinity;
  for (const u of g.units) {
    if (!u.alive || u.hp <= 0 || u.dying || u.gone || u.noTarget || u.fleeing || u.woundOut || u.evacuatedWound
      || u.rearWound || u.downed || u.pinT > rt.army.time) continue;
    const dx = u.pos.x - p.x, dy = u.pos.y - p.y, dz = u.pos.z - p.z;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < nearest) { nearest = d; caller = u; }
  }
  return caller;
}
function inabaGroupCall(rt, g, name, vol, nearby = false) {
  const u = inabaCaller(rt, g);
  if (!u) return false;
  if (nearby) rt.army.play(name, u.pos, vol);
  else rt.army.playFar(name, u.pos, vol);
  return true;
}
// 裏道の警戒声は八秒の連打制限より間を空ける。兵の寄せは待たせず、
// 声が出る時に生きた番兵を選び直し、台詞と任務札もその時から示す。
function inabaAlarm(rt, groups, vol, onCall) {
  const F = rt.flags, stepT = F.stepT;
  const at = Math.max(rt.t, (F.alarmNextT ?? -Infinity));
  F.alarmNextT = at + 8.5;
  const call = () => {
    // 古い登りの警戒を、討死・再開や次の段の案内へ持ち越さない。
    if (rt.flags !== F || F.stepT !== stepT || rt.over || F.ending || F.step !== 3
      || !inabaSallyPlayerReady(rt)) return;
    let sentry = null, nearest = Infinity;
    const p = rt.player.u.pos;
    for (const g of groups) {
      const u = inabaCaller(rt, g);
      if (!u) continue;
      const dx = u.pos.x - p.x, dy = u.pos.y - p.y, dz = u.pos.z - p.z;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < nearest) { nearest = d; sentry = u; }
    }
    if (!sentry) return;
    rt.army.playFar('eshoutOrder', sentry.pos, vol);
    onCall();
  };
  if (at > rt.t) rt.after(at - rt.t, call); else call();
}
// 警戒声の間は、任務の文と案内先を同じ味方へそろえる。
function townAllyGuide(rt) {
  const F = rt.flags;
  return F.step === 1 && !F.retreatMarked && !F.ending &&
    (rt.t - (F.townGuardShoutT ?? -Infinity) < 6 || rt.t - (F.townShoutT ?? -Infinity) < 6);
}
// 合図の音の意味を札で説明しない（critic60：鬨の説明ばかり。Simple）。音は鳴らし、札は目標の行いだけ。
function townSignalText() { return ''; }
function karaAlarmText() { return ''; }
// 法螺に続く早打ちは、大太鼓の余韻まで十秒ほど空けてから鬨で応じる。
const KAKARI_SOUND_SECONDS = 10;
// 麓の合図を裏道へ持ち越さない。敵の鬨には二・五秒後の味方の返しも含める。
// 鳴らしていない合図では待たず、既存の時刻だけを読む。
function inabaFootSoundUntil(F) {
  return Math.max(
    F.oteReadyCall ? F.oteReadyUntil : -Infinity,
    F.oteSignal ? F.oteSignalT + KAKARI_SOUND_SECONDS + 0.5 : -Infinity,
    F.oteWarnHorn ? F.oteWarnT + KAKARI_SOUND_SECONDS + 0.5 : -Infinity,
    (F.oteShoutT ?? -Infinity) + 8.5,
    (F.ote2ShoutT ?? -Infinity) + 8.5,
    (F.oteReplyT ?? -Infinity) + 6,
    (F.oteVolleyUntil ?? -Infinity) + 0.5,
    F.retreatSignalStep === 2 && !F.retreatByVoice ? F.retreatSignalAt + 10 : -Infinity);
}
function honSignalText() { return ''; }
function oteSignalText() { return ''; }
// 自分の組が大きいほど、敵を厚くする（組の人数の k 倍を足す）
export const more = (rt, k = 0.5) => Math.round((RANKS[rt.G.rank].squad || 0) * k);
// 鹿垣の斉射は、生きた鉄砲兵から実際に射線が通る寄せ手を見て決める。
// 持ち場の座標や隊の中心では、移動中や遮蔽物の裏でも発砲音だけが鳴ってしまう。
function inabaVolleyGun(rt, guns, foes) {
  if (gone(guns)) return null;
  for (const u of guns.units) {
    // 弾切れ・負傷退避・転倒中の兵を、斉射できる射手として数えない。
    // 未設定の弾数は共通の発砲処理で初期化されるため、そのまま認める。
    if (!u.alive || u.dying || u.gone || u.noTarget || u.fleeing || u.woundOut || u.evacuatedWound
      || u.rearWound || u.downed || u.pinT > rt.army.time || u.reload || u.mounted || u.type !== 'gun' || u.sidearm
      || u.gunAmmo <= 0 || u.cd > 0 || u.stagger > 0) continue;
    for (const g of foes) {
      if (gone(g)) continue;
      for (const v of g.units) {
        if (!v.alive || v.dying || v.gone || v.noTarget || v.isStruct || v.fleeing || v.woundOut || v.evacuatedWound) continue;
        const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z);
        // 弾込め中・近すぎる敵・味方の背中越しでは斉射の音だけを先に鳴らさない。
        if (d <= 4 || d >= 26 || d > u.range || rt.army.allyInLine(u, v, d)) continue;
        if (!rt.army.terrainBlocks(u.pos, v.pos) && !rt.army.hiddenBehind(u, v) && !rt.army.shotBlocked(u, v.pos)) return u;
      }
    }
  }
  return null;
}
// 味方の鉄砲の一斉射：敵の隊が鉄砲の組へ寄せた所で一度だけ「放て」。当たった隊の士気を落として崩れやすくする
// o = { guns: () => 組, foes: () => [隊], r: 寄せの距離, who, line, sub, drop: 士気の落ち }。update で毎コマ呼ぶ
export function volleyWatch(rt, key, o) {
  const F = rt.flags, k = 'vw_' + key;
  if (F[k]) return;
  const g = o.guns && o.guns();
  if (gone(g)) return;
  const c = g.center(), r = o.r || 30;
  const near = (o.foes() || []).filter((q) => { if (gone(q)) return false; const d = q.center(); return Math.hypot(d.x - c.x, d.z - c.z) < r; });
  if (!near.length) return;
  F[k] = true;
  g.fire = true;
  rt.say(o.who || '鉄砲頭', o.line || 'よし、今じゃ！　放て！', 2.5);
  rt.banner('放て！', o.sub || '鉄砲の一斉射');
  sfx('volley', 1);
  rt.after(1.4, () => {
    for (const q of near) if (!gone(q)) { q.morale = Math.max(0, q.morale - (o.drop || 30)); }
    rt.bark('敵の先頭が崩れた。槍で突け！', false);
  });
}

function proceduralBase(x, z) {
  let h = 0.6 * Math.sin(x * 0.031 + 0.4) * Math.cos(z * 0.027) + 0.3 * Math.sin(z * 0.07 + x * 0.02);
  // 金華山：本丸の峰と、西の肩（搦手の道が通る）
  h += 44 * gauss(x, z, HON.x, HON.z - 4, 2600) + 14 * gauss(x, z, -40, -130, 1800) + 20 * gauss(x, z, 40, -150, 2600);
  // 瑞龍寺山
  h += 20 * gauss(x, z, ZUI.x, ZUI.z, 1500);
  // 本陣を孤立した丸い丘にせず、金華山から続く山稜の端にする。
  // 既存の山肌と高い方を採り、境目は滑らかに戻す。形・材質は増やさない。
  if (x > -87 && x < 142 && z > -57 && z < 182) {
    const d = distToPolyline(x, z, ZUI_RIDGE);
    if (d < 32) {
      const t = 1 - d / 32;
      h = Math.max(h, (18 + 2 * Math.sin(z * 0.035)) * t * t * (3 - 2 * t));
    }
  }
  // 北と西の山並み
  h += Math.max(0, -z - 170) * 0.3 + Math.max(0, x - 150) * 0.2;
  // 西は長良川の川べりへ下がる
  if (x < -90) h -= Math.min(3, (-90 - x) * 0.08);
  return h;
}
// 地形の下地は差し替えられる形にしておく（国土地理院の標高などに替える係のための口）。
// 既定は上の proceduralBase。setInabayamaBase(fn) を呼べば、以後の height() がそちらを使う
let baseOverride = null;
export function setInabayamaBase(fn) { baseOverride = fn; CASTLE_HEIGHT = null; BENCHED = null; LIFT.rise = null; }
// 実測の金華山（国土地理院 DEM5A）を山の形の既定にする（10/28）。ゲームの 1 は実の 2.6m（山の裾 R=150 が実の約 400m＝格子の端に届く）。
// 実測の山頂（格子の (-20,10)m）を本丸に合わせる。山頂から同じ距離の輪の平均より高い所（尾根）は山を太らせ、低い所（谷）は削る。
// 掛けるのは手書きの山の持ち上げ（yamaLift）に対してだけ＝裾の町・川は持ち上げない。山上の曲輪と道の段（上 45%）は縄張りのまま。
const DEM_MT = { xy: 2.6, px: -20, pz: 10, k: 0.005, lo: 0.6, hi: 1.2, ring: null };
const DEM_DETAIL = { xy: DEM_MT.xy, ox: HON.x - DEM_MT.px / DEM_MT.xy, oz: HON.z - DEM_MT.pz / DEM_MT.xy, win: 40, scale: 0.3 };
function demRing(d) {
  const lim = d.range || (d.n - 1) / 2 * d.step, s = new Float64Array(120), c = new Float64Array(120);
  for (let z = -lim; z <= lim; z += 5) for (let x = -lim; x <= lim; x += 5) {
    const i = Math.round(Math.hypot(x - DEM_MT.px, z - DEM_MT.pz) / 5);
    if (i < 120) { s[i] += demSample(d, x, z); c[i]++; }
  }
  return Array.from(s, (v, i) => (c[i] ? v / c[i] : 0));
}
function demShape(x, z) {
  if (!DEM) return 1;
  const M = DEM_MT, lim = DEM.range || (DEM.n - 1) / 2 * DEM.step;
  const sx = (x - HON.x) * M.xy + M.px, sz = (z - HON.z) * M.xy + M.pz;
  const e = lim - Math.max(Math.abs(sx), Math.abs(sz));
  if (e <= 0) return 1;
  if (!M.ring) M.ring = demRing(DEM);
  const r = Math.hypot(sx - M.px, sz - M.pz) / 5, i = Math.min(118, Math.floor(r)), t = r - i;
  const a = (demSample(DEM, sx, sz) - (M.ring[i] * (1 - t) + M.ring[i + 1] * t)) * Math.min(1, e / 60);
  return Math.max(M.lo, Math.min(M.hi, 1 + a * M.k));
}
function base(x, z) {
  const b = (baseOverride || proceduralBase)(x, z);
  // 実測の尾根・谷の凹凸だけを足す（DEM の原点＝本丸に合わせる。前は原点がずれて、道の途中に山頂が出ていた）
  return DEM ? b + demDetail(DEM, x, z, DEM_DETAIL) : b;
}

// 城の縄張り（曲輪）は castles/inabayama.js（docs/castle-design.md 6章・siege-plan 7章「稲葉山」）。
// 七曲りの大手道・竪堀・搦手の腰曲輪の段を、そこの INABAYAMA_PLAN に持つ。level は base() から取る
// ＝下地を差し替えても段が追随する。ここでは、その縄張りに合わせて高さの関数を作るだけ
let CASTLE_HEIGHT = null;
const CLEAR_BOUNDS = INABAYAMA_PLAN.kuruwa.map((k) => {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of k.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return { x0: x0 - 2, x1: x1 + 2, z0: z0 - 2, z1: z1 + 2, poly: k.poly };
});
function height(x, z) {
  if (!CASTLE_HEIGHT) {
    // 山を持ち上げてから平場を切る。曲輪の床と土塁が斜めにならない。
    const ditches = INABAYAMA_PLAN.hori.map((h) => horiboriHeight(h.pts, { depth: h.deep, width: h.w, closed: h.closed }));
    const withHori = (px, pz) => {
      let h = liftedBase(px, pz);
      for (const f of ditches) h += f(px, pz);
      return h;
    };
    CASTLE_HEIGHT = heightOf(INABAYAMA_PLAN, withHori, 5);
  }
  if (!BENCHED) BENCHED = gradeTownHomes(gradeFumoto(gradeCastleHomes(gradeInabayamaRoads(CASTLE_HEIGHT))));
  return BENCHED(x, z);
}
// 家の床下だけを地面へつなぐ。町全体や山道は均さず、庭の外へ滑らかに戻す。
// 回転と床の高さは初回だけ求める。歩く地面にも描く地面にも同じ高さを渡す。
function gradeTownHomes(terrain) {
  const pads = HOUSES.map(([x, z, r], i) => ({ x, z, c: Math.cos(r), s: Math.sin(r),
    w: houseW(i) / 2 + 1.6, d: 4.5 / 2 + 1.6, y: terrain(x, z), bank: x === 42 && z === 44 ? 6 : 3.5 }));
  return (x, z) => {
    const original = terrain(x, z);
    if (z < 28 || z > 108 || x < -28 || x > 61) return original;   // ⑦の七：三軒目 (52,62) の床下と裾は x=60.1 まで（間口6/2+1.6+裾3.5）
    let blend = 1, change = 0;
    for (const p of pads) {
      const dx = x - p.x, dz = z - p.z;
      const edge = Math.max(Math.abs(dx * p.c - dz * p.s) - p.w,
        Math.abs(dx * p.s + dz * p.c) - p.d);
      // 11/15 クラウドし（K294）：番所の前の家 (42,44) だけ裾の均しの幅 3.5→6m。3.5m では麓の番所の台（高さ約3.9）と家の床の低い均しが
      //   ぶつかり、傾き1.0〜1.3の崖の帯ができて歩けず、寄せ手（坂井・佐久間・藤吉郎の手）が (40,38)・(43,38) で20秒止まった（act bot 22〜46回）
      if (edge >= p.bank) continue;
      if (edge <= 0) return p.y;
      const t = edge / p.bank, weight = 1 - t * t * (3 - 2 * t);
      const influence = weight / Math.max(0.000001, 1 - weight);
      blend += influence; change += (p.y - original) * influence;
    }
    return original + change / blend;
  };
}
let BENCHED = null;
// 麓の番所（百曲口の下の段）：町の北の山すそを一段切り、柵・小屋・冠木門・井楼を置く。
// 町から金華山を見上げた時に、山の段の曲輪の作り（柵と小屋）が目に入るように。位置と形は推定。
const FUMOTO = { x: 38, z: 31, hw: 8, hd: 4.5 };
const INABA_LOOK = [{ x: FUMOTO.x, z: FUMOTO.z, up: 6 }, { x: -27, z: 39, up: 3 }, { x: 2, z: 41, up: 3 }];
function gradeFumoto(terrain) {
  const F0 = FUMOTO, y = terrain(F0.x, F0.z + F0.hd + 2.5);
  F0.y = y;
  return (x, z) => {
    const ex = Math.abs(x - F0.x) - F0.hw, ez = Math.abs(z - F0.z) - F0.hd;
    const edge = Math.max(ex, ez);
    const original = terrain(x, z);
    if (edge <= 0) return y;
    if (edge >= 5) return original;
    const t = edge / 5, w = 1 - t * t * (3 - 2 * t);
    return original + (y - original) * w;
  };
}
// 裏道を均した後に、建物の床下を水平へ戻す。曲輪全体は削り直さず、
// 主殿・遠侍・蔵・長屋・番所の柱と戸口だけを支える。
function gradeCastleHomes(terrain) {
  const pads = [
    [HON.x + 2, HON.z - 6, 11, 6.5],
    [HON.x + 13, HON.z + 5, 7, 5],
    [HON.x - 12, HON.z - 9, 5, 4],
    [HON.x - 6, HON.z + 8, 9, 4],
    [HON.x + 8, HON.z + 9, 3, 2],
    [NI.x - 5, NI.z + 2, 5, 4],
  ].map(([x, z, w, d]) => ({ x, z, w: w / 2 + 1.4, d: d / 2 + 1.4, y: terrain(x, z) }));
  return (x, z) => {
    const original = terrain(x, z);
    if (z < HON.z - 16 || z > NI.z + 9 || x < NI.x - 12 || x > HON.x + 20) return original;
    // 歩く肩を盛ると、木戸の直前に登れない段ができる。道の外でだけ均す。
    const distance = karaSample(x, z).d;
    if (distance <= KARA_SHOULDER) return original;
    const fade = Math.min(1, (distance - KARA_SHOULDER) / 1.4);
    const roadWeight = fade * fade * (3 - 2 * fade);
    let blend = 1, change = 0;
    for (const p of pads) {
      const edge = Math.max(Math.abs(x - p.x) - p.w, Math.abs(z - p.z) - p.d);
      if (edge >= 2.5) continue;
      if (edge <= 0 && roadWeight === 1) return p.y;
      const t = Math.max(0, edge / 2.5), weight = (1 - t * t * (3 - 2 * t)) * roadWeight;
      const influence = weight / Math.max(0.000001, 1 - weight);
      blend += influence; change += (p.y - original) * influence;
    }
    return original + change / blend;
  };
}
// 金華山の比高（実の約300m）を、横の縮め（ゲームの 1＝実の 2.6m）と同じ割合で縮める（kaito 11/3 BG 3：人の大きさに合わせ、急すぎて登れない山をやめる）。
// 300÷2.6≒115。坂の角度が実の金華山（平均で約二十度）に近くなる。山麓館を基準に、本丸の下地との差を初回だけ求める。
const INABA_RISE = 118;
// 高い肩を山頂側へ戻し、裾は従来と同じ z=28 で終える。町・館・川は持ち上げない。
const LIFT = { x: HON.x, z: HON.z, tx: HON.x, tz: -90, w: 32, R: 150, rise: null };   // 10/28 夜：頂の平らな幅を 136m→64m に。縄張図の細い尾根へ（裾の長さ R は保つ）
// 尾根に残す物：曲輪（縁から 3m）・道（中心から 6m）・山上の持ち場（5m）。そこから外へ約 40 度で下がる。
const RIDGE_SPOTS = [...HON_MAMORI, KIDO_MAMORI, UPPER_GUN_MAMORI, NI_MAMORI, KOSHI_MAMORI, TOWER, HON_GATE_OUT, IRI, NAKA, NIMON, OTE];
// 12/05 sanae K214（支度の山・稲葉山 自分だけ 139ms）：配列の分け取りと Math.hypot をやめ、二乗の最小を一度だけ根に（答えは同じ）
function polyDistance(x, z, poly) {
  let inside = false, d2 = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const pj = poly[j], pi = poly[i], ax = pj[0], az = pj[1], bx = pi[0], bz = pi[1];
    if ((bz > z) !== (az > z) && x < (ax - bx) * (z - bz) / (az - bz) + bx) inside = !inside;
    const ex = bx - ax, ez = bz - az, l2 = ex * ex + ez * ez || 1;
    let t = ((x - ax) * ex + (z - az) * ez) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = x - ax - ex * t, qz = z - az - ez * t, q = qx * qx + qz * qz;
    if (q < d2) d2 = q;
  }
  return inside ? 0 : Math.sqrt(d2);
}
const RIDGE_ROADS = [TOP_ROAD, NI_ROAD];
const POLY_BOX = new WeakMap();
function polyBox(poly) {
  let b = POLY_BOX.get(poly);
  if (!b) { b = [Infinity, -Infinity, Infinity, -Infinity]; for (const [px, pz] of poly) { b[0] = Math.min(b[0], px); b[1] = Math.max(b[1], px); b[2] = Math.min(b[2], pz); b[3] = Math.max(b[3], pz); } POLY_BOX.set(poly, b); }
  return b;
}
function ridgeDrop(x, z) {
  let d = Infinity;
  // 曲輪の囲み（箱）までの距離は多角形までの距離の下限。今の d を下げられない曲輪は測らず飛ばす（min の答えは同じ）
  for (const k of INABAYAMA_PLAN.kuruwa) {
    const bb = polyBox(k.poly);
    const bx = Math.max(bb[0] - x, 0, x - bb[1]), bz = Math.max(bb[2] - z, 0, z - bb[3]);
    if (Math.sqrt(bx * bx + bz * bz) - 3 >= d) continue;
    d = Math.min(d, polyDistance(x, z, k.poly) - 3);
  }
  // 山上の通り道（主郭の内の道と二の丸への道）だけを尾根に残す。登り道（七曲り・百曲り・水手道）は尾根の外の斜面を下げた地面に沿って登る。
  for (const pts of RIDGE_ROADS) d = Math.min(d, distToPolyline(x, z, pts) - 4.5);
  for (const p of RIDGE_SPOTS) d = Math.min(d, Math.hypot(x - p.x, z - p.z) - 5);
  if (d <= 0) return 0;
  return 1.3 * (d < 4 ? d * d / 8 : d - 2);
}
function liftedBase(x, z) {
  if (LIFT.rise == null) LIFT.rise = INABA_RISE + base(YAKATA.x, YAKATA.z) - base(HON.x, HON.z);
  let lift = yamaLift(x, z, LIFT);
  if (lift > 0) {
    // 実測の尾根と谷（上 45% の山上部へは薄めて、縄張りの段はそのまま）
    const u = lift / LIFT.rise, w = u < 0.55 ? 1 : Math.max(0, 1 - (u - 0.55) / 0.2);
    if (w > 0) lift *= 1 + (demShape(x, z) - 1) * w;
    const r = lift / LIFT.rise;
    // 裾は町へ向かって緩く寝かせる（一直線の崖の壁にしない）。裾の長さを東西で揺らし、尾根と谷の出入りを付ける
    const toe = 0.15 * (0.75 + 0.3 * Math.sin(x * 0.043 + 0.7) + 0.15 * Math.sin(x * 0.11 + 2.1));
    if (r < toe) { const k = r / toe; lift *= k * k * (3 - 2 * k); }
    // 中腹の山肌に、上から下へ走る小さな尾根と沢（平らな板の斜面にしない）
    lift += LIFT.rise * 0.03 * Math.sin(x * 0.09 + z * 0.025) * Math.sin(Math.PI * Math.min(1, r * 1.6));
  }
  // 山上を幅 130m の平らな台にせず、中井均氏の山上部縄張図のように、曲輪と道の通る細い尾根だけを残す（10/28）。
  // 曲輪・道・持ち場から離れた所だけを下げる（上げる所は無い）。頂から約 135m 下までの山上部を尾根と道の段にし、その下の山腹は今のまま（10/28 夜：幅 140m の頂を細い尾根に）。
  if (lift > LIFT.rise * 0.55) {
    const ridge = LIFT.rise - ridgeDrop(x, z);
    if (ridge < lift) {
      const k = Math.min(1, (lift / LIFT.rise - 0.55) / 0.13), w = k * k * (3 - 2 * k);
      lift -= (lift - ridge) * w;
    }
  }
  let h = base(x, z) + lift;
  // 北から西へ回る川床の全体を山の持ち上げから外す。西の舟着き付近にも高い川床を残さない。
  // 川幅と岸の帯だけをならし、曲輪や道の位置は保つ。地形生成時に既存の折れ線計算を使う。
  // 11/21 K564：川の折れ線の囲いから川幅の帯より遠い所は測らない（答えは同じ）
  const nb = NAGARA_BOX, far = NAGARA_WIDTH * 1.6;
  const d = x < nb[0] - far || x > nb[1] + far || z < nb[2] - far || z > nb[3] + far ? Infinity : distToPolyline(x, z, NAGARA);
  if (d < NAGARA_WIDTH * 1.6) {
    const t = Math.max(0, (d - NAGARA_WIDTH) / (NAGARA_WIDTH * 0.6));
    h = -1 + (h + 1) * t * t * (3 - 2 * t);
  }
  return h;
}

// 焼けた家：屋根を焦がし、炎と煙を上げる
export function burnHouse(rt, h) {
  if (h.burnt) return;
  h.burnt = true;
  const W = rt.world;
  const roof = h.m.children[1];
  if (roof && roof.material) { roof.material = roof.material.clone(); roof.material.color.setRGB(0.18, 0.15, 0.12); }
  // 一軒に炎は一つ（大きめ）。煙の柱は炎が上げる（数を絞って重くしない）
  h.fires = [W.addFire(h.x + 0.6, h.z - 0.4, { h: 1.6, size: 2.2 })];
  // 火が移った時は短いはぜ音。梁が折れる音は屋根が落ちる時に鳴らす。
  rt.army.play('fireSpread', h.m.position, 0.8);
  // 燃え続けた家は、屋根から崩れ落ちる（少しずつ傾き、沈み、最後に壁が潰れる）
  rt.after(30 + Math.random() * 25, () => {
    if (h.collapsed) return;
    h.collapsed = true;
    const wall = h.m.children[0], tilt = Math.random() < 0.5 ? -1 : 1;
    for (let i = 1; i <= 14; i++) rt.after(i * 0.07, () => {
      for (const r of [roof, h.m.children[2]]) if (r) { r.position.y -= 0.16; r.rotation.z = tilt * 0.025 * i; r.rotation.x = 0.012 * i; }
      if (wall && i > 8) wall.scale.y = Math.max(0.35, 1 - (i - 8) * 0.11);
    });
    rt.army.play('wood', { x: h.x, z: h.z }, 1.2);
    rt.army.smoke && rt.army.smoke(h.x, W.heightAt(h.x, h.z) + 1, h.z, 0, 0);
  });
}

// 畑の畝だけに使う共用形。民家は共通部品の柱・土壁・茅束をそのまま使う。
const TOWN_BOX = new THREE.BoxGeometry(1, 1, 1);

// 町の道脇に石・浅い水たまり・畑の畝を少数だけ置く。任務の通りと家の前は空ける。
function buildTownGround(rt) {
  const W = rt.world, dummy = new THREE.Object3D();
  // 家を避ける町の往来。開戦前から使われた土道と荷車の二筋を残す。
  const lanes = [[[30, 118], [32, 98], [34, 83], [30, 70], [24, 58], [25, 44], [23, 30]],
    [[-12, 112], [-14, 96], [-14, 83], [-6, 76], [14, 72], [28, 68], [50, 68]],
    [[12, 105], [18, 93], [14, 81], [14, 72], [16, 58], [9, 49], [5, 32]]];
  for (const lane of lanes) {
    W.stampTrail(lane, 3.3, 70);
    for (const offset of [-0.95, 0.95]) W.stampTrail(lane.map(([x, z]) => [x + offset, z]), 0.95, 110);
  }
  // 戸口の庭もまだらに踏み固め、草の均一な敷き詰めを崩す。
  for (const h of rt.flags.houses) {
    W.stampWear(h.x, h.z + 4.2, 4.5, 170);
    W.stampWear(h.x - 2, h.z + 6, 2.8, 110);
  }
  // 11/15 iMac四十 K098：「翌日」の持ち場の右下に黒い小さな平たい物が二つ見えた正体はこの石（描かずの当たりで突き止めた）。
  //   暗い石の絵（平均の明るさ 95/255）に灰の色を掛けると、光の中でも土の数分の一の明るさ（ほぼ黒）で、土の上の黒い板に見えた。
  //   色を淡い灰に上げても絵の暗さで黒いままなので、絵を外して地の小石と同じ淡い灰の一色にする（形・数は同じ。写真で確かめた）。
  const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0xa8a090 }), 72);
  for (let i = 0; i < 72; i++) {
    const x = -28 + (i * 17.31 % 84), z = 34 + (i * 11.73 % 80);
    dummy.position.set(x, drawGroundAt(W, x, z) + 0.045, z); dummy.rotation.set(0.2 * Math.sin(i), i, 0); dummy.scale.set(0.09 + i % 3 * 0.055, 0.07, 0.14 + i % 4 * 0.035);
    dummy.updateMatrix(); stones.setMatrixAt(i, dummy.matrix);
  }
  // 坂に水平な円板を重ねると、青い穴や浮く蓋に見える。
  // 小さな窪みは既存の地面の踏み跡へ混ぜ、別の面を重ねない。
  for (let i = 0; i < 4; i++) {
    const x = 31 + i % 2 * 2, z = 108 - i * 13;
    W.stampWear(x, z, 1.1, 100);
  }
  const ridges = new THREE.InstancedMesh(TOWN_BOX, new THREE.MeshLambertMaterial({ color: 0x776044, map: dirtTex() }), 36);
  for (let i = 0; i < 36; i++) {
    const x = -27 + i % 6 * 0.85, z = 91 + Math.floor(i / 6) * 1.4;
    dummy.position.set(x, W.heightAt(x, z) + 0.08, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(0.38, 0.17, 1.5);
    dummy.updateMatrix(); ridges.setMatrixAt(i, dummy.matrix);
  }
  rt.scene.add(stones, ridges);
}

// 本の野戦兵器の丸太・縄結いと清洲の板囲いを、山麓の小さな補給場へ。
// 配置は復元の補い。攻城塔を山へ持ち込まず、通りと乱戦の外側だけを使う。
function buildInabaFieldLife(rt) {
  const W = rt.world, unit = new THREE.BoxGeometry(1, 1, 1);
  const cane = new THREE.CylinderGeometry(1, 1, 1, 5);
  const ring = new THREE.TorusGeometry(.29, .025, 3, 8);
  const wood = new THREE.MeshLambertMaterial({ vertexColors: true, map: barkTex('pine') });
  const cloth = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const stem = new THREE.MeshLambertMaterial({ vertexColors: true });
  // 三つの材質・基本形を全置き場で共用。区画ごとに結合し、画面外は丸ごと省く。
  const blocked = (x, z, pad) => inabaPathDistance(x, z) < pad + 3
    || SOLIDS.some((s) => x > s.x0 - pad && x < s.x1 + pad && z > s.z0 - pad && z < s.z1 + pad);
  const finish = (parts, mat, parent = rt.scene) => {
    if (!parts.length) return;
    const geo = mergeGeometries(parts); parts.forEach((g) => g.dispose());
    const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true;
    if (mat === stem) mesh.userData.passable = true;   // 田の稲は踏み分けて通れる（当たりを持たない。collide_audit が数えない・12/06 クラウドか）
    parent.add(mesh);
  };
  // 一つ八歩四方、南向きの口は開放。山の本陣は斜面なら無理に建てない。
  for (const [x, z] of [[76, 118], [94, 88], [ZUI.x + 25, ZUI.z + 2]]) {
    if (blocked(x, z, 5)) continue;
    const y = drawGroundAt(W, x, z), timber = [], fabric = [];
    let low = y, high = y;
    for (const dx of [-4, 0, 4]) for (const dz of [-3, 0, 3]) {
      const h = drawGroundAt(W, x + dx, z + dz); low = Math.min(low, h); high = Math.max(high, h);
    }
    if (high - low > .9) continue;
    const box = (list, dx, dy, dz, sx, sy, sz, color, tilt = 0) => {
      const g = unit.clone(); g.scale(sx, sy, sz); g.rotateZ(tilt);
      g.translate(x + dx, y + dy, z + dz); list.push(paintGeo(g, color));
    };
    const post = (dx, dz, top) => {
      const bottom = drawGroundAt(W, x + dx, z + dz) - .12;
      const g = cane.clone(); g.scale(.075, y + top - bottom, .075);
      g.translate(x + dx, (bottom + y + top) / 2, z + dz); timber.push(paintGeo(g, 0x6b5941));
    };
    // 強風に垂れた麻の陣幕。継ぎ目ごとに高さを落とし、白い板にしない。
    for (let i = 0; i <= 4; i++) post(-4 + i * 2, -2.6, 2.25);
    for (let i = 0; i < 24; i++) {
      const dx = -4 + (i + .5) / 3, sag = .16 * Math.sin((i % 6 + .5) / 6 * Math.PI);
      box(fabric, dx, 1.37 - sag, -2.6 + .09 * Math.sin(i * .8), .35, 1.55, .025,
        i % 6 === 0 ? 0x9b927c : 0xc0b59a);
    }
    solidSeg(x - 4, z - 2.6, x + 4, z - 2.6, .12);
    // 陣小屋は開いた片流れの板庇。柱・桁・垂木・屋根板の順に受ける推定の木組み。
    // 柱の高低差から勾配を決め、屋根の上に横木を浮かせない。
    const roofTilt = -Math.atan2(.55, 3), roofCos = Math.cos(roofTilt);
    const rafterY = 2.225 + .14 + .06 / roofCos;
    const roofY = 2.225 + .14 + (.12 + .035) / roofCos;
    for (const dx of [-3.5, -.5]) {
      const top = dx < -2 ? 2.5 : 1.95;
      for (const dz of [-1.8, .6]) {
        post(dx, dz, top);
        // 細い柱身だけを塞ぐ。正面と柱間には壁の当たりを足さない。
        const pillar = solidSeg(x + dx, z + dz, x + dx, z + dz, .075);
        pillar.yBot = drawGroundAt(W, x + dx, z + dz) - .12;
        pillar.yTop = y + top;
      }
      box(timber, dx, top + .07, -.6, .15, .14, 2.7, 0x514631);
    }
    for (const dz of [-1.8, -.6, .6])
      box(timber, -2, rafterY, dz, 3.5, .12, .1, 0x514631, roofTilt);
    // 板は端を突き合わせ、継ぎ目を押縁で覆う。形・材質は既存の束へ結合する。
    for (let i = 0; i < 9; i++) box(timber, -2, roofY, -1.8 + i * .3,
      3.5, .07, .3, i % 3 ? 0x78684f : 0x95815e, roofTilt);
    for (let i = 1; i < 9; i++) box(timber, -2, roofY + .05 / roofCos,
      -1.95 + i * .3, 3.5, .03, .045, 0x67553d, roofTilt);
    // 兵糧と薪は庇の奥。既存の俵の形を使い、戦う兵を増やさない。
    rt.scene.add(tawara(W, x - 2, z - 1, 0, 6));
    for (let i = 0; i < 9; i++) box(timber, -3 + i % 3 * .23, .17 + Math.floor(i / 3) * .13, .35, .16, .12, .85, 0x67553d);
    // 結束済みの竹束を仕寄りへ運ぶ前の置き場。個々の竹と二本の縄を残す。
    for (let b = 0; b < 3; b++) {
      const bx = x + 1.2 + b * .85, bz = z - 1.5, baseY = drawGroundAt(W, bx, bz);
      for (let i = 0; i < 7; i++) {
        const a = i * Math.PI / 3, dx = i === 6 ? 0 : Math.cos(a) * .19, dz = i === 6 ? 0 : Math.sin(a) * .19;
        const g = cane.clone(); g.scale(.067, 1.65 + i % 3 * .09, .067);
        g.translate(bx + dx, baseY + .85, bz + dz); timber.push(paintGeo(g, i % 2 ? 0x8b945e : 0xaaa477));
      }
      for (const h of [.4, 1.2]) {
        const g = ring.clone(); g.rotateX(Math.PI / 2); g.translate(bx, baseY + h, bz);
        timber.push(paintGeo(g, 0x736044));
      }
    }
    W.stampWear(x, z + 1, 4.3, 100);
    finish(timber, wood); finish(fabric, cloth);
  }
  // 八月の青田は刈り束にせず、畦の内に青い株と出穂前後の穂先。
  // 長良川側の低地だけ。水の大きな平面を斜面へ重ねず、各株を地面へ据える。
  for (const [x, z] of [[-65, 87], [-66, 105]]) {
    if (blocked(x, z, 7)) continue;
    const plants = [], banks = [], farPlants = [];
    for (let row = 0; row < 12; row++) for (let col = 0; col < 10; col++) {
      const px = x - 4.5 + col, pz = z - 5.5 + row, y = drawGroundAt(W, px, pz);
      for (const side of [-1, 1]) {
        const g = unit.clone(); g.scale(.045, .67 + .1 * Math.sin(row + col), .11); g.rotateZ(side * .24);
        g.translate(px + side * .11, y + .34, pz); plants.push(paintGeo(g, col % 3 ? 0x657641 : 0x839052));
      }
      if ((row + col) % 3 === 0) {
        const g = unit.clone(); g.scale(.05, .15, .07); g.rotateZ(.3);
        g.translate(px + .12, y + .67, pz); plants.push(paintGeo(g, 0x969453));
      }
      // 遠景は二十の小区画へまとめ、地面の起伏にも追随させる。
      if (row % 3 === 0 && col % 2 === 0) {
        const g = unit.clone(); g.scale(1.8, .4, 2.5);
        g.translate(px + .5, drawGroundAt(W, px + .5, pz + 1) + .2, pz + 1);
        farPlants.push(paintGeo(g, col % 3 ? 0x657641 : 0x79884b));
      }
    }
    for (let i = 0; i < 12; i++) for (const side of [-1, 1]) {
      const px = x + side * 5.3, pz = z - 5.5 + i, y = drawGroundAt(W, px, pz);
      const g = unit.clone(); g.scale(.65, .22, 1.04); g.translate(px, y + .04, pz); banks.push(paintGeo(g, 0x706348));
    }
    const lod = new THREE.LOD(), near = new THREE.Group(), far = new THREE.Group();
    // 形の座標は区画の中心へ戻し、距離による切り替えの中心も田へ合わせる。
    const y = drawGroundAt(W, x, z);
    for (const parts of [plants, farPlants]) for (const g of parts) g.translate(-x, -y, -z);
    finish(plants, stem, near); finish(farPlants, stem, far);
    lod.addLevel(near, 0); lod.addLevel(far, 65, .12); lod.position.set(x, y, z); rt.scene.add(lod);
    finish(banks, wood);
  }
  unit.dispose(); cane.dispose(); ring.dispose();
}

// 町の焼け跡は、箱を傾けず黒い柱と落ちた梁で示す。形と材質は十軒で共用する。
const CHAR_GEO = new THREE.BoxGeometry(1, 1, 1);
const TOWN_RUBBLE_GEO = new THREE.IcosahedronGeometry(1, 0);
const TOWN_RUBBLE_MAT = new THREE.MeshStandardMaterial({ roughness: 1 });
// 11/15 クラウドさ K098：0x211c18 の一色は日なたでも光を受けず、柱と梁が黒い棒・板の影絵に見えた。
//   灰をかぶった焼け木の色へ上げ、日なたの面が光を受けるようにする。
const CHAR_MAT = new THREE.MeshStandardMaterial({ color: 0x5b5047, roughness: 1 });
// 11/15 クラウドさ K098：落ちた床板が黒い地のまま地面の上に厚みごと乗り、翌日の持ち場の右下で「黒い平たい板」に見えた。
//   床板だけ灰をかぶった焼け木の色（一枚ごとに濃淡）にし、厚みの大半を土に沈める。
const CHAR_BOARD_MAT = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
const CHAR_TREE_MATRIX = new THREE.Matrix4(), CHAR_TREE_COLOR = new THREE.Color(0x51443a);
function charTownTrees(W, h) {
  // 描画範囲を詰め直す元の配列にも焼け跡を残す。表示中の配列だけでは葉が復活する。
  for (const C of W.cullList || []) for (const o of C.orig || []) {
    if (!W.treeMeshes?.includes(o.m)) continue;
    const foliage = o.m.userData.treeFoliage || o.m.material.alphaTest > 0;
    let changed = false;
    for (let i = 0; i < C.N; i++) {
      const at = i * 16;
      if (Math.hypot(o.mat[at + 12] - h.x, o.mat[at + 14] - h.z) > 12) continue;
      if (foliage) o.mat.fill(0, at, at + 12);
      else {
        if (!o.col) {
          o.col = new Float32Array(C.N * 3); o.col.fill(1);
          // 画面外の幹にも色の入れ物を用意し、次の詰め直しで参照できるようにする。
          if (!o.m.instanceColor) o.m.setColorAt(0, new THREE.Color(0xffffff));
        }
        o.col[i * 3] = CHAR_TREE_COLOR.r; o.col[i * 3 + 1] = CHAR_TREE_COLOR.g; o.col[i * 3 + 2] = CHAR_TREE_COLOR.b;
      }
      changed = true;
    }
    if (changed) { C.x = 1e9; C.packed?.fill(-1); }
  }
  // 火を放った家の近くのみ焼く。既存の幹・枝を残し、形と材質を増やさない。
  for (const mesh of W.treeMeshes || []) {
    const foliage = mesh.userData.treeFoliage || mesh.material.alphaTest > 0;
    let changed = false;
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, CHAR_TREE_MATRIX);
      const e = CHAR_TREE_MATRIX.elements;
      if (Math.hypot(e[12] - h.x, e[14] - h.z) > 12) continue;
      if (foliage) {
        for (let j = 0; j < 12; j++) e[j] = 0;
        mesh.setMatrixAt(i, CHAR_TREE_MATRIX);
      } else mesh.setColorAt(i, CHAR_TREE_COLOR);
      changed = true;
    }
    if (changed) {
      if (foliage) mesh.instanceMatrix.needsUpdate = true;
      else mesh.instanceColor.needsUpdate = true;
    }
  }
}
function townRuin(W, h) {
  if (h.ruin) return;
  h.ruin = true; h.collapsed = true;
  for (const c of h.m.children) c.visible = false;
  // 屋根が落ちたら火口も焼けた梁へ下ろす。炎・煙・光の入れ物は使い回す。
  for (const f of h.fires || []) {
    f.size *= 0.65;
    f.base = drawGroundAt(W, f.x, f.z) + 0.2 + f.size * 0.35;
    f.flame.position.y = f.base;
    f.inner.position.y = f.base - f.size * 0.08;
    f.ly = f.base - W.heightAt(f.x, f.z) + f.size * 0.3;
    W.moveSmokeColumn(f.smoke, f.x, f.base + f.size * 0.5, f.z);
  }
  if (h.bigSmoke != null) W.moveSmokeColumn(h.bigSmoke, h.x, h.m.position.y + 1.5, h.z);
  const w = houseW(h.i), d = 4.5;
  const cos = Math.cos(h.m.rotation.y), sin = Math.sin(h.m.rotation.y);
  // 土台の水平面ではなく、回転した家の各部の地面を測る。
  const ground = (x, z) => drawGroundAt(W, h.x + x * cos + z * sin, h.z - x * sin + z * cos) - h.m.position.y;
  const beam = (x, y, z, sx, sy, sz, tilt = 0) => {
    const m = new THREE.Mesh(CHAR_GEO, CHAR_MAT);
    m.userData.camBlock = true;
    m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = tilt;
    h.m.add(m);
  };
  const up = new THREE.Vector3(0, 1, 0), span = new THREE.Vector3();
  const lay = (m, ax, az, bx, bz, width, thick) => {
    const ay = ground(ax, az) + thick / 2, by = ground(bx, bz) + thick / 2;
    span.set(bx - ax, by - ay, bz - az);
    const length = span.length();
    m.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    m.quaternion.setFromUnitVectors(up, span.divideScalar(length));
    m.scale.set(width, length, thick);
  };
  // 焼け跡を一枚の黒い床で塞がず、落ちた床板の間に地面を残す。
  const boards = new THREE.InstancedMesh(CHAR_GEO, CHAR_BOARD_MAT, 5), board = new THREE.Object3D(), ash = new THREE.Color();
  for (let i = 0; i < 5; i++) {
    const x = -w * 0.4 + i * w * 0.2, z = (i % 2 ? 1 : -1) * d * 0.1;
    const half = d * (0.52 + i % 3 * 0.12) / 2, lean = (i % 3 - 1) * 0.06;
    lay(board, x - half * lean, z - half, x + half * lean, z + half, 0.22 + i % 2 * 0.08, 0.12);
    board.position.y -= 0.08;   // 厚み0.12のうち0.08を土に沈め、縁だけを覗かせる
    board.updateMatrix(); boards.setMatrixAt(i, board.matrix);
    boards.setColorAt(i, ash.setHex([0x5a5048, 0x6e655b, 0x4a4039][(i + h.i) % 3]));
  }
  boards.receiveShadow = true;
  h.m.add(boards);
  // 土壁の割れた塊と小片をまとめて描く。焼けた木と違う厚い断面を残す。
  const rubble = new THREE.InstancedMesh(TOWN_RUBBLE_GEO, TOWN_RUBBLE_MAT, 32);
  const clay = new THREE.Color();
  for (let i = 0; i < 32; i++) {
    const side = i % 4, t = Math.sin(i * 17.13 + h.i * 3.7) * 0.5;
    const spread = 0.2 + (i % 5) * 0.18;
    const x = side < 2 ? (side ? 1 : -1) * (w / 2 + spread) : t * w;
    const z = side < 2 ? t * d : (side === 2 ? 1 : -1) * (d / 2 + spread);
    const size = i < 8 ? 0.42 : 0.13 + i % 4 * 0.055;
    board.position.set(x, ground(x, z) + size * 0.18, z);
    board.rotation.set(i * 0.51, i * 2.39, i * 0.29);
    board.scale.set(size * 1.8, size * 0.55, size);
    board.updateMatrix(); rubble.setMatrixAt(i, board.matrix);
    rubble.setColorAt(i, clay.setHex(i % 3 ? 0x988264 : 0x655443));
  }
  rubble.receiveShadow = true; h.m.add(rubble);
  let stump = h.i;
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) {
    const foot = ground(x, z), height = 0.55 + (stump++ % 4) * 0.42;
    beam(x, foot + height / 2 - 0.08, z, 0.18, height, 0.18, (stump % 3 - 1) * 0.12);
  }
  // 全戸に同じ門形の梁を残さず、折れた柱と落ちた梁で焼け跡を示す。
  for (const [ax, az, bx, bz, width, thick] of [[-w / 2, d / 3, w / 2, d / 3, 0.22, 0.2], [w / 4, -d / 2, w / 4, d / 2, 0.25, 0.22]]) {
    const m = new THREE.Mesh(CHAR_GEO, CHAR_MAT);
    m.userData.camBlock = true;
    lay(m, ax, az, bx, bz, width, thick); h.m.add(m);
  }
  // 12/17 03 UTC クラウドせ（重さ・稲葉山〔実機 19.0fps〕_wa_progw 描くまま iPhone 見なし：61.5秒に焼け落ちた家の焼け跡〔焦げた梁 CHAR_MAT・床板と土壁の束〕が
  //   78.6／80.3秒に近づいて初めて映るコマで、見通しの抜き・火の照り付きの描き方を組み、一コマ 30ms・180ms〔この箱〕）。焼け跡を作ったら裏で組む（main.js __inScenePrep・?k1217tr=0 で前）
  // 12/31 K564：上で隠した元の家の部品（二度と描かない）まで組んで、その出来上がりを同じコマで待っていた（この箱で 47〜51ms）。見える物（焼け跡）だけ組む（?k564tr=0 で前）
  if (!TR_PREP_OFF) try { globalThis.__inScenePrep?.(K564TR ? h.m.children.filter((c) => c.visible) : h.m); } catch (e) { /* 描く時に組む */ }
}
const TR_PREP_OFF = typeof location !== 'undefined' && /[?&]k1217tr=0/.test(location.search);
const MNR_PREP_OFF = typeof location !== 'undefined' && /[?&]k1217mnr=0/.test(location.search);
function burnTownHouse(rt, h) {
  // 共用の焼け方は替えず、この町だけ箱の倒壊を止める。
  h.collapsed = true;
  burnHouse(rt, h);
  // 軒と屋根の斜面に別々の火口を置く。共通の濃淡のある炎・黒煙・光の枠を使う。
  const W = rt.world, rot = h.m.rotation.y;
  // 共通の burnHouse が足した煙の柱は、棟の上の太い黒煙に使い回す（柱は四十八本まで。消しても枠は空かない）
  const reuse = h.bigSmoke == null ? h.fires?.[0]?.smoke : null;
  if (reuse != null) { h.fires[0].smoke = null; h.bigSmoke = reuse; }
  for (const f of h.fires || []) W.removeFire(f);
  h.fires = [-1, 1].map((side) => {
    // K1756-74（b2）：屋根（±4.4×±3.5m・高さ2.2〜6.3m）の中に置くと炎が一つも写らない。軒の外の表と裏へ。?k1756b2=0 で前
    const dx = side * (1.6 + h.i % 3 * 0.2), dz = side * (K1756B ? 3.9 : 0.6);
    const x = h.x + dx * Math.cos(rot) + dz * Math.sin(rot), z = h.z - dx * Math.sin(rot) + dz * Math.cos(rot);
    // 11/15 クラウドす（K294・図鑑の山場「燃える城下と山頂」）：細い煙二本では山の手前の町が燃えて見えず、
    //   麓から金華山を見上げた引きの画で城下の火が分からなかった。軒の煙は一本にし、棟の上へ太い黒煙を一本（柱の数は同じ）。
    return W.addFire(x, z, { h: h.m.position.y - W.heightAt(x, z) + (K1756B ? 2.3 : 2.8), size: side < 0 ? 1.4 : 1.7, blackSmoke: true, smoke: side < 0 });
  });
  if (h.bigSmoke == null) h.bigSmoke = W.addSmokeColumn(h.x, h.m.position.y + (K1756B ? 6.4 : 4.5), h.z, { size: 2.6, black: true });
  else {
    const S = W.smokeCol;
    if (S) { for (let k = 0; k < S.PER; k++) { const i = h.bigSmoke * S.PER + k; S.seed[i * 2 + 1] = 2.6; S.soot[i] = 1; } S.pts.geometry.attributes.seed.needsUpdate = true; S.pts.geometry.attributes.soot.needsUpdate = true; S.far.list[h.bigSmoke]?.scale.set(9 * 2.6, 18 * 2.6, 1); }
    W.moveSmokeColumn(h.bigSmoke, h.x, h.m.position.y + 4.5, h.z);
  }
  charTownTrees(rt.world, h);
  h.m.userData.townBurning = true;
  for (const f of h.fires) townFlame(rt, f);
  rt.after(35 + h.i * 2, () => {
    // 翌日の焼け跡へ切り替え済みなら、倒壊音だけを後から鳴らさない。
    if (rt.over || h.ruin) return;
    townRuin(rt.world, h);
    rt.army.play('houseCollapse', h.m.position, 0.9);
  });
}
function charHouse(rt, h) {
  for (const f of h.fires || []) rt.world.removeFire(f);
  if (h.bigSmoke != null) { rt.world.removeSmokeColumn(h.bigSmoke); h.bigSmoke = null; }
  h.fires = null; h.burnt = true;
  townRuin(rt.world, h);
}

// 公記の城下放火を遠景にも反映する。焼失範囲と残り方は推定。
// village の先頭二枚は壁と屋根。田畑・竹林は残し、既存の形と共通の焦げ材質を使う。
function charFarTown(rt, collapse = false) {
  for (const town of rt.flags.farTown) {
    if (!town.userData.charred) {
      town.userData.charred = true;
      // 遠景の村の形が束ね直されて、先頭が材質を持たない入れ物の時もある（10/28 放火の 40 秒後に落ちた）。
      for (const mesh of town.children.slice(0, 2)) {
        if (!mesh?.material || Array.isArray(mesh.material)) continue;
        mesh.material.dispose();
        mesh.material = CHAR_MAT;
      }
    }
    if (!collapse || town.userData.collapsed) continue;
    town.userData.collapsed = true;
    // 暗転の間だけ、壁と屋根の高さを地面から縮める。毎コマの変形や描画の追加はしない。
    for (let j = 0; j < 2; j++) {
      const geo = town.children[j]?.geometry, pos = geo?.attributes?.position;
      if (!pos) continue;
      for (let i = 0; i < pos.count; i++) {
        const ground = rt.world.heightAt(pos.getX(i), pos.getZ(i));
        pos.setY(i, ground + Math.max(0, pos.getY(i) - ground) * (j ? 0.12 : 0.3));
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    }
  }
}

// 岐阜市歴史博物館「博物館だより」第百二十一号（二・三頁）：
// 斎藤氏館は永禄十年の攻略時に焼失したと考えられる。出火の時刻は不明。
// 焼ける館の位置・残り方は推定。床と当たりは残し、焦げた建物で被災を示す。
// 12/25 F41（?f41mnr=1・既定は切）：稲葉山の三軒目の火付けの一歩 68〜118ms（遊ぶ時の道）の中身は、ここで焦げ色の写しの材質を作って
//   __inScenePrep でその一コマに組む所（getProgramParameter 52ms）だった。読み込みの札の裏（battle.js warmStep → def.f41Pre）で同じ写しを作って組み、
//   焦がす時はその写しを付け替えるだけにする（材質の作り方・色は同じ＝絵は同じ）
const F41MNR = typeof location !== 'undefined' && !/[?&]f41mnr=0(&|$)/.test(location.search);   // 12/31 重さの残りの係：関所（日英218戦）を通ったので既定を入に（?f41mnr=0 で前）
function manorCharMats(h) {
  const mats = new Map();
  h.mesh.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    for (const source of [].concat(m.material)) if (!mats.has(source)) { const mat = source.clone(); if (mat.color) mat.color.setHex(0x39312b); mats.set(source, mat); }
  });
  return mats;
}
function f41ManorPre(rt) {
  const h = rt.flags.manor;
  if (!F41MNR || !h || h.burnt || h.f41mats || !h.mesh) return 0;
  const mats = manorCharMats(h);
  // 写しの材質を付けた見えない複製で一度組む（場に足して組み、すぐ外す。焦がす時は同じ材質の物を付け替える）
  const ghost = h.mesh.clone(true);
  ghost.traverse((m) => { if (m.isMesh && m.material) m.material = Array.isArray(m.material) ? m.material.map((x) => mats.get(x) || x) : (mats.get(m.material) || m.material); });
  (h.mesh.parent || rt.scene).add(ghost);
  try { globalThis.__inScenePrep?.(ghost, 0, true); } catch (e) { /* 組めなければ焦がす時に組む */ }   // force：読み込みの札の裏（game.starting）でも組む
  ghost.removeFromParent();
  h.f41mats = mats;
  return mats.size;
}
// 12/31 重さの残りの係（K564）：町家の焼け跡（townRuin）の三つの描き方（焦げた梁・落ちた床板の束・土壁の束）は、初めて焼け落ちた一コマで組んで止まった
//   （この箱で 61 秒の一歩の中の組み待ち 78〜106ms。焼け跡はすぐ映るので待ちを後ろへずらせない）。読み込みの札の裏で、同じ材質の見本（場に置かない）で先に組む。
//   物の名札（three の UUID）で戦の乱数の並びが減らないよう、作る間は別の並びに替える。?k564tr=0 で前
const K564TS = !(typeof location !== 'undefined' && /[?&]k564ts=0(&|$)/.test(location.search));   // 12/31 K564：付け入りの竹束を一歩分けて置く
const K564TR = !(typeof location !== 'undefined' && /[?&]k564tr=0(&|$)/.test(location.search));
// 12/31 K564：付け入りで初めて据え置きの竹束を置く一歩に、「麓の建物の霞＋火の照り＋見通しの抜き」の描き方を戦の中で組んで 18ms 止まっていた
//   （f88TabaPrep の見本は霞の付かない写しなので鍵が合わない）。読み込みの裏で、本物の束の材質に同じ霞を付けてから組む。場には何も足さない。?k564tm=0 で前
const K564TM = !(typeof location !== 'undefined' && /[?&]k564tm=0(&|$)/.test(location.search));
function tabaHazePre(rt) {
  if (!K564TM || !rt?.world || !globalThis.__inScenePrep) return;
  const R = Math.random; let x = 0x564a11; Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) >>> 4) / 268435456;
  try {
    const mat = tabaMat();
    if (!INABA_HAZE_DONE.has(mat)) { INABA_HAZE_DONE.add(mat); inabaBldHazeMat(mat); }
    const m = new THREE.Mesh(tabaGeo(false, false, false, rt.world.def.denseTabaBundles), mat);
    m.castShadow = true; m.userData.camBlock = true;
    globalThis.__inScenePrep(m, 0, true);
  } catch (e) { /* 描く時に組む */ } finally { Math.random = R; }
}
function townRuinPre() {
  if (!K564TR || !globalThis.__inScenePrep) return;
  const R = Math.random; let x = 0x564; Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) >>> 4) / 268435456;
  try {
    const beam = new THREE.Mesh(CHAR_GEO, CHAR_MAT); beam.userData.camBlock = true;   // townRuin の梁と同じ（影を落とさない・受けない）
    const bundle = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, 1); m.setColorAt(0, new THREE.Color()); m.receiveShadow = true; return m; };
    const g = new THREE.Group(); g.add(beam, bundle(CHAR_GEO, CHAR_BOARD_MAT), bundle(TOWN_RUBBLE_GEO, TOWN_RUBBLE_MAT));
    globalThis.__inScenePrep(g, 0, true);
  } catch (e) { /* 組めなければ焼け落ちる時に組む */ } finally { Math.random = R; }
}
function burnInabaManor(rt) {
  const h = rt.flags.manor;
  if (h.burnt) return;
  h.burnt = true;
  const mats = (F41MNR && h.f41mats) || new Map();
  h.mesh.traverse((m) => {
    if (!m.isMesh || !m.material) return;
    const char = (source) => {
      if (!mats.has(source)) {
        const mat = source.clone();
        if (mat.color) mat.color.setHex(0x39312b);
        mats.set(source, mat);
      }
      return mats.get(source);
    };
    m.material = Array.isArray(m.material) ? m.material.map(char) : char(m.material);
  });
  // 12/17 09 UTC クラウドか（重さ・稲葉山〔実機 19.0fps〕_ka_noprog 描くまま iPhone 見なし T=137：焼けた館の焦げ色の写しの材質〔bldg_weather・頂点色・1024 の絵〕は
  //   写した後に一度も組まれず、近づいて初めて映るコマで見通しの抜き付きの描き方を組んでいた）。焼け跡と同じく、写したら裏で組む（main.js __inScenePrep・?k1217mnr=0 で前）
  if (!MNR_PREP_OFF) try { globalThis.__inScenePrep?.(h.mesh); } catch (e) { /* 描く時に組む */ }
  h.fires = [-3, 3].map((dx) => rt.world.addFire(YAKATA.x - 2 + dx, YAKATA.z - 5,
    { h: 3, size: 2.7, blackSmoke: true }));
}

// この戦の炎だけを差し替える。二枚の舌と建物の脇の舌は元の数のまま、火の粉も既存の粒を使う。
const TOWN_FLAME_GEO = new THREE.PlaneGeometry(1, 1, 6, 10);
const TOWN_UNLIT = new THREE.Vector3(0, -10000, 0);
function townFlame(rt, f) {
  // 家の火は共通の乱れた舌を残す。輪郭の単純な専用材質は手持ちの松明だけ。
  if (!f.torch) {
    const materials = rt.flags.townFlameMaterials;
    if (!materials) return;
    // この戦の二つの材質だけを共用する。板の四辺まで明るい色を残さない。
    const soften = (m) => {
      if (m.material.userData.inabaFlame) return;
      const source = m.material;
      let mat = materials.get(source);
      if (!mat) {
        mat = source.clone(); mat.uniforms = source.uniforms;
        // 色の計算より後で四辺の透明度を落とす。芯や第三の舌にも
        // 同じ縁を使い、接近した軒の火で板の下辺を残さない。
        mat.fragmentShader = mat.fragmentShader.replace('if (a < 0.004) discard;',
          'a *= smoothstep(0.0, 0.18, uv.x) * smoothstep(0.0, 0.18, 1.0 - uv.x) * smoothstep(0.0, 0.18, uv.y) * (1.0 - smoothstep(0.65, 1.0, uv.y));\nif (a < 0.004) discard;');
        mat.userData.inabaFlame = true; materials.set(source, mat);
      }
      m.material = mat;
    };
    f.flame.traverse((m) => { if (m.isMesh) soften(m); });
    soften(f.inner);
    return;
  }
  if (!rt.flags.townFlameMats) {
    const time = { get value() { return reduceMotion() ? 0 : rt.t; } };
    // 公記の放火日の強風を、旗・煙と同じ風で松明にも伝える。風向き自体は遊びの仮設定。
    // 原文：https://ja.wikisource.org/wiki/信長公記 （首巻「いなは山御取候事」）
    // 動きを減らす時は突風の変動を止め、風下への傾きは残す。材質は全ての松明で共有。
    const windX = { get value() { return WIND_STATE.dirX * (reduceMotion() ? rt.world.def.windStrength : WIND_STATE.gust); } };
    const windZ = { get value() { return WIND_STATE.dirZ * (reduceMotion() ? rt.world.def.windStrength : WIND_STATE.gust); } };
    rt.flags.townFlameMats = [0, 1].map((core) => new THREE.ShaderMaterial({
      uniforms: { uTime: time, uWindX: windX, uWindZ: windZ, uCore: { value: core }, uTorch: { value: 0 } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      vertexShader: `uniform float uTime; uniform float uWindX; uniform float uWindZ; uniform float uCore; uniform float uTorch; varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 c = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float seed = c.x * 0.73 + c.z * 0.31 + uCore * 2.0;
          float y = uv.y;
          // 松明は細長い舌。芯の太さを残し、先ほど風に揺らす。
          float width = uTorch > 0.5 ? 0.55 : pow(1.0 - y, 0.8);
          float sway = (sin(uTime * 3.7 + seed + y * 6.0) * 0.12
            + sin(uTime * 6.1 + seed + y * 11.0) * 0.055) * y * y;
          vec3 right = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]) + vec3(0.00001, 0.0, 0.0));
          float sx = length(modelMatrix[0].xyz), sy = length(modelMatrix[1].xyz);
          vec3 p = c + right * (position.x * width + sway) * sx + vec3(0.0, position.y * sy, 0.0);
          p += vec3(uWindX, 0.0, uWindZ) * (sy * y * y * 0.28);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform float uTime; uniform float uCore; uniform float uTorch; varying vec2 vUv;
        void main() {
          float edge = 1.0 - smoothstep(0.24, 0.5, abs(vUv.x - 0.5));
          float ripple = 0.82 + 0.18 * sin(vUv.y * 24.0 - uTime * 5.0 + uCore * 2.0);
          float alpha = edge * smoothstep(0.0, 0.1, vUv.y) * (1.0 - smoothstep(0.65, 1.0, vUv.y)) * ripple;
          if (uTorch > 0.5) {
            // 丸い裾から二つの舌へほぐす。板の縁は透かし、弱い明滅に留める。
            float radius = 0.34 * pow(max(0.0, sin(vUv.y * 3.14159)), 0.7);
            float tongue = sin(vUv.y * 9.0 - uTime * 3.1 + uCore) * vUv.y * 0.09;
            alpha = (1.0 - smoothstep(radius * 0.5, radius + 0.025, abs(vUv.x - 0.5 - tongue)))
              * smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.7, 1.0, vUv.y))
              * (0.92 + 0.08 * sin(uTime * 5.0 + uCore));
          }
          vec3 outer = mix(vec3(0.95, 0.10, 0.015), vec3(0.65, 0.025, 0.006), vUv.y);
          vec3 core = mix(vec3(1.0, 0.78, 0.12), vec3(1.0, 0.35, 0.025), vUv.y);
          if (alpha < 0.01) discard;
          gl_FragColor = vec4(mix(outer, core, uCore), alpha * 0.9);
        }`,
    }));
  }
  let [outer, inner] = rt.flags.townFlameMats;
  if (f.torch) {
    // 手持ちの炎は竿の先の小さな火。近くでも顔と進路を隠さない。
    f.size = 0.4;
    // 松明の脇に第三の舌を並べず、芯と外側の舌を残す。
    for (const m of f.flame.children) m.visible = false;
    if (!rt.flags.townTorchMats) rt.flags.townTorchMats = rt.flags.townFlameMats.map((m) => {
      const mat = m.clone();
      mat.uniforms.uTime = m.uniforms.uTime;
      mat.uniforms.uWindX = m.uniforms.uWindX; mat.uniforms.uWindZ = m.uniforms.uWindZ;
      mat.uniforms.uTorch.value = 1; return mat;
    });
    [outer, inner] = rt.flags.townTorchMats;
  }
  f.flame.traverse((m) => { if (m.isMesh) { m.geometry = TOWN_FLAME_GEO; m.material = outer; } });
  f.inner.geometry = TOWN_FLAME_GEO; f.inner.material = inner;
  // 芯は外側より手前へ少しずらし、赤い舌の間から見せる。
  f.inner.renderOrder = 3;
  // 松明の脇の舌は重ねず、芯と外側の舌を残す。
  for (const m of f.flame.children) m.visible = false;
}

// 高床の柱も含む木部を、この町だけ高さと距離で照らす。元の頂点色と木目を残す。
function townWoodLight(rt, m, x, z) {
  const wood = m.children[0];
  if (!wood?.isMesh) return;
  const mat = wood.material.clone(), prior = wood.material.onBeforeCompile;
  const source = new THREE.Vector3(x + 0.6, rt.world.heightAt(x, z) + 0.15, z - 0.4);
  mat.onBeforeCompile = (sh, renderer) => {
    prior.call(mat, sh, renderer);
    sh.uniforms.uTownSource = { value: source };
    sh.uniforms.uTownLit = { get value() { return m.userData.townBurning ? 1 : 0; } };
    for (let i = 0; i < 3; i++) sh.uniforms['uTownTorch' + i] = {
      get value() {
        const f = rt.flags.townTorchFires?.[i];
        return f && rt.world.fires.includes(f) ? f.glow.position : TOWN_UNLIT;
      },
    };
    sh.vertexShader = 'varying vec3 vTownWood; varying vec3 vTownWorld;\n' + sh.vertexShader;
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvTownWood = position; vTownWorld = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = `varying vec3 vTownWood; varying vec3 vTownWorld;
      uniform vec3 uTownSource, uTownTorch0, uTownTorch1, uTownTorch2; uniform float uTownLit;
      float townTorchWarmth(vec3 source) {
        vec3 delta = vTownWorld - source;
        return exp(-max(0.0, delta.y) * 0.65) / (1.0 + dot(delta.xz, delta.xz) * 0.5);
      }\n` + sh.fragmentShader;
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float grain = sin(vTownWood.x * 185.0 + sin(vTownWood.y * 2.3) * 1.8)
        * sin(vTownWood.z * 157.0 + vTownWood.y * 0.8);
      diffuseColor.rgb *= 0.92 + grain * 0.08;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      float rise = max(0.0, vTownWorld.y - uTownSource.y);
      float reach = 1.0 / (1.0 + dot(vTownWorld.xz - uTownSource.xz, vTownWorld.xz - uTownSource.xz) * 0.12);
      float torchWarmth = max(townTorchWarmth(uTownTorch0), max(townTorchWarmth(uTownTorch1), townTorchWarmth(uTownTorch2)));
      float warmth = max(uTownLit * reach * exp(-rise * 0.65), torchWarmth * 0.65);
      outgoingLight = mix(outgoingLight, diffuseColor.rgb * vec3(1.7, 1.05, 0.55), warmth * 0.45);
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'inabayama-town-wood';
  wood.material = mat;
}

// 松明は火付けの者だけに渡す。柄は全員で共用する。
const TORCH_GEO = new THREE.CylinderGeometry(0.035, 0.045, 0.8, 5);
const TORCH_MAT = new THREE.MeshStandardMaterial({ color: 0x55402c, roughness: 1 });
function townTorches(rt) {
  const units = rt.flags.torchG.units.filter((u) => u.alive);
  // 自分の頭上に炎を重ねない。火付けの行き先は戸口の「火」の印へまとめる。
  const start = rt.world.fires.length, rods = [];
  const flames = carryTorches(rt.world, units, { smoke: true, size: 0.4 });
  const fires = rt.world.fires.slice(start);
  rt.flags.townTorchFires = fires;
  for (const f of fires) townFlame(rt, f);
  for (const u of units) {
    const m = new THREE.Mesh(TORCH_GEO, TORCH_MAT);
    m.position.set(0.35, 1.7, 0); u.mesh.add(m); rods.push(m);
  }
  const tip = new THREE.Vector3(), smokeAt = [];
  return { update() {
    flames.update();
    // 坂や足運びで、補間した地面と兵の根元の高さはずれる。
    // 火口は地面から測らず、実際に描く柄の先へ合わせる。
    for (let i = 0; i < rods.length; i++) {
      const f = fires[i], u = units[i];
      rods[i].visible = u.alive && !u.gone;
      if (!u.alive || u.gone || !f) continue;
      // 胸の横に浮かせず、動いている左手の位置へ柄の握りを合わせる。
      // 人の骨を省く距離では、同じ兵の左腕の先を使う。
      const hand = u.human?.root.visible && u.human.bones.LeftHand;
      const arm = hand || u.armL || u.hand;
      if (arm) {
        arm.updateWorldMatrix(true, false);
        tip.set(0, hand ? -0.04 : arm === u.armL ? -0.5 : 0, 0).applyMatrix4(arm.matrixWorld);
        u.mesh.worldToLocal(tip);
        rods[i].position.copy(tip); rods[i].position.y += 0.28;
      }
      rods[i].updateWorldMatrix(true, false);
      tip.set(0, 0.4, 0).applyMatrix4(rods[i].matrixWorld);
      const x = tip.x - f.x, z = tip.z - f.z, y = tip.y + f.size * 0.3 - f.base;
      f.x = tip.x; f.z = tip.z; f.base += y;
      f.flame.position.x += x; f.flame.position.y += y; f.flame.position.z += z;
      f.inner.position.x += x; f.inner.position.y += y; f.inner.position.z += z;
      if (f.light) { f.light.position.x += x; f.light.position.y += y; f.light.position.z += z; }
      if (f.glow) f.glow.position.set(tip.x, drawGroundAt(rt.world, tip.x, tip.z) + 0.06, tip.z);
      if (f.smoke != null && smokeAt[i] !== f.smokeAt) {
        smokeAt[i] = f.smokeAt;
        rt.world.moveSmokeColumn(f.smoke, tip.x, f.base + f.size * 0.55, tip.z);
      }
    }
  }, stop() {
    rt.flags.townTorchFires = null;
    for (const f of fires) rt.world.removeFire(f);
    for (const m of rods) m.removeFromParent();
  } };
}

// 12/10 クラウドす（おかしい所 250「268・336秒 七曲りの坂が崖の壁のようで、兵が壁に張り付いて登る」）：
//   折れと折れの間（約十一歩・高さ約七歩）は、道ごとに四乗の重みで混ぜていたので、道の肩の外で二歩に四〜八歩上がる壁（六十四〜七十六度）になっていた。
//   二本の道の間にいる所は、道の平ら（中心から一・八歩）の外を下の道から上の道まで一様の坂でつなぐ（四十度ほどの山の斜面）。道の上の高さは変えない（?k250=0 で前）
const K250 = typeof location === 'undefined' || !/[?&]k250=0(&|$)/.test(location.search);
const K250_FLAT = 1.8, K250_REACH = 16;
// 道の左右だけでなく、段の縁の急な高さの変化もならす。曲輪に入る点は同じ床の高さ。
function gradeInabayamaRoads(terrain) {
  const segments = [];
  KARA_GRADES = [];
  for (const pts of KARA_LEGS) {
    const first = pts[0], last = pts[pts.length - 1];
    const ya = terrain(first[0], first[1]), yb = terrain(last[0], last[1]);
    let length = 0;
    for (let i = 1; i < pts.length; i++) length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let walked = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az, len = Math.hypot(dx, dz);
      KARA_GRADES.push({ ax, az, dx, dz, len, l2: len * len, ya: ya + (yb - ya) * walked / length, yb: ya + (yb - ya) * (walked + len) / length,
        x0: Math.min(ax, ax + dx) - KARA_BLEND * 2.5, x1: Math.max(ax, ax + dx) + KARA_BLEND * 2.5, z0: Math.min(az, az + dz) - KARA_BLEND * 2.5, z1: Math.max(az, az + dz) + KARA_BLEND * 2.5 });
      walked += len;
    }
  }
  // 七曲り（登り口の折れ〜大手の木戸）は、道の長さに沿って一様に登らせる。山を横切る折れの両端の地面の高さを
  // そのまま使うと、東の折れが西の折れより低く、折れから折れへ下る区間と道の上の段差（11/4 bot が木戸の手前で止まった）が出た。
  const nanaY = new Map();
  {
    const ya = terrain(ROAD[NANA_FROM][0], ROAD[NANA_FROM][1]), yb = terrain(ROAD[NANA_TO][0], ROAD[NANA_TO][1]);
    let length = 0;
    for (let i = NANA_FROM + 1; i <= NANA_TO; i++) length += Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]);
    let walked = 0;
    for (let i = NANA_FROM; i <= NANA_TO; i++) {
      if (i > NANA_FROM) walked += Math.hypot(ROAD[i][0] - ROAD[i - 1][0], ROAD[i][1] - ROAD[i - 1][1]);
      nanaY.set(i, ya + (yb - ya) * walked / length);
    }
    // 木戸の内から入口曲輪への二つの折れも一様に登らせる。曲輪の中（大手の曲輪は半径十五・入口曲輪は七）は平らなので、その外の長さで割る。
    const top = NANA_TO + OTE_UP.length + 1, yc = terrain(IRI.x, IRI.z);
    const legs = [];
    for (let i = NANA_TO + 1; i <= top; i++) {
      const [ax, az] = ROAD[i - 1], [bx, bz] = ROAD[i];
      let out = 0;
      for (let k = 0; k < 40; k++) { const t = (k + 0.5) / 40, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (Math.hypot(x - OTE.x, z - OTE.z) > 15 && Math.hypot(x - IRI.x, z - IRI.z) > 7) out++; }
      legs.push(Math.max(0.01, Math.hypot(bx - ax, bz - az) * out / 40));
    }
    const all = legs.reduce((a, b) => a + b, 0);
    let up = 0;
    for (let k = 0; k < OTE_UP.length; k++) { up += legs[k]; nanaY.set(NANA_TO + 1 + k, yb + (yc - yb) * up / all); }
    nanaY.set(top, terrain(ROAD[top][0], ROAD[top][1]));
  }
  for (const pts of CASTLE_PATHS.filter((p) => p !== KARA)) for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], dx = bx - ax, dz = bz - az;
    const graded = pts === ROAD && i >= NANA_FROM && i + 1 <= NANA_TO + OTE_UP.length + 1;
    // 曲輪の縁で分ける。麓から曲輪の中心まで一線で均すと、平場の中まで斜面になる。
    // 交点は初回だけ求め、毎コマは作っておいた区間を読むだけ。
    const cuts = [0, 1];
    for (const k of INABAYAMA_PLAN.kuruwa) for (let j = 0; j < k.poly.length; j++) {
      const a = k.poly[j], b = k.poly[(j + 1) % k.poly.length], ex = b[0] - a[0], ez = b[1] - a[1];
      const cross = dx * ez - dz * ex;
      if (Math.abs(cross) < 0.00001) continue;
      const qx = a[0] - ax, qz = a[1] - az;
      const t = (qx * ez - qz * ex) / cross, u = (qx * dz - qz * dx) / cross;
      if (t > 0 && t < 1 && u >= 0 && u <= 1 && !cuts.some((q) => Math.abs(q - t) < 0.00001)) cuts.push(t);
    }
    cuts.sort((a, b) => a - b);
    for (let j = 0; j + 1 < cuts.length; j++) {
      const x0 = ax + dx * cuts[j], z0 = az + dz * cuts[j], x1 = ax + dx * cuts[j + 1], z1 = az + dz * cuts[j + 1];
      const sx = x1 - x0, sz = z1 - z0;
      // 縁の一点は切岸側と判定されることがある。口は内側の床までつなぎ、段差を残さない。
      const e = 0.01 / (Math.hypot(sx, sz) || 1), ex = sx * e, ez = sz * e;
      const yg = (t) => nanaY.get(i) + (nanaY.get(i + 1) - nanaY.get(i)) * t;
      const ya = graded && (cuts[j] === 0 || cuts[j] === 1) ? yg(cuts[j]) : Math.max(terrain(x0, z0), terrain(x0 - ex, z0 - ez), terrain(x0 + ex, z0 + ez));
      const yb = graded && (cuts[j + 1] === 0 || cuts[j + 1] === 1) ? yg(cuts[j + 1]) : Math.max(terrain(x1, z1), terrain(x1 - ex, z1 - ez), terrain(x1 + ex, z1 + ez));
      // K250 の坂つなぎは七曲りの折れの間だけ（木戸の内の曲輪の床は今のまま）
      const nana = K250 && pts === ROAD && i >= NANA_FROM && i + 1 <= NANA_TO, pad = nana ? K250_REACH : 8.5;
      segments.push({ graded, nana, ax: x0, az: z0, dx: sx, dz: sz, l2: sx * sx + sz * sz || 1, ya, yb,
        x0: Math.min(x0, x1) - pad, x1: Math.max(x0, x1) + pad, z0: Math.min(z0, z1) - pad, z1: Math.max(z0, z1) + pad });
    }
  }
  return (x, z) => {
    const h = terrain(x, z), trail = karaSample(x, z);
    // 大手道と裏道は別々に高さを求め、道の肩から外へ滑らかにつなぐ。
    // 七歩の境で優先する道を切り替えると、交点の脇に縦の段差ができる。
    let clearing = false;
    for (const q of CLEAR_BOUNDS) if (x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 && inPoly(q.poly, x, z)) { clearing = true; break; }
    let best = 8.5 * 8.5, road = h;
    let nanaBest = 8.5 * 8.5, nanaWeight = 0, nanaHeight = 0;
    // 近い順に二本の七曲りの区間（中心からの向き・距離・高さ）
    let n1d = Infinity, n1x = 0, n1z = 0, n1y = 0, n1q = null, n2d = Infinity, n2x = 0, n2z = 0, n2y = 0;
    if (!clearing) for (const q of segments) {
      if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue;
      const t = Math.max(0, Math.min(1, ((x - q.ax) * q.dx + (z - q.az) * q.dz) / q.l2));
      const dx = x - q.ax - q.dx * t, dz = z - q.az - q.dz * t, d2 = dx * dx + dz * dz;
      const y = q.ya + (q.yb - q.ya) * t;
      if (q.nana && d2 < K250_REACH * K250_REACH) {
        if (d2 < n1d) { n2d = n1d; n2x = n1x; n2z = n1z; n2y = n1y; n1d = d2; n1x = dx; n1z = dz; n1y = y; n1q = q; }
        else if (d2 < n2d) { n2d = d2; n2x = dx; n2z = dz; n2y = y; }
      }
      if (q.graded) {
        if (d2 < 8.5 * 8.5) {
          const w = (1 - d2 / (8.5 * 8.5)) ** 4;
          nanaWeight += w; nanaHeight += y * w;
          nanaBest = Math.min(nanaBest, d2);
        }
      } else if (d2 < best) { best = d2; road = y; }
    }
    const t = Math.max(0, Math.min(1, (8.5 - Math.sqrt(best)) / (8.5 - 2.8)));
    let ground = h + (road - h) * t * t * (3 - 2 * t);
    // 裏道の歩ける肩は保つ。大手道との交点へは下で連続してつなぐ。
    if (trail.d < KARA_BLEND) {
      const fade = Math.max(0, Math.min(1, (KARA_BLEND - trail.d) / (KARA_BLEND - KARA_SHOULDER)));
      ground += (trail.y - ground) * fade * fade * (3 - 2 * fade);
    }
    // 大手道の中心と左右三・八歩は登りの高さを優先する。
    // 外縁では裏道・山肌へ戻し、描く地面と歩く地面に同じ高さを渡す。
    // K250：二本の道の間（二つの足が反対の側＝向きの内積が負）は、平らの外を一様の坂でつなぐ
    if (n1q && n2d < Infinity && n1x * n2x + n1z * n2z < 0) {
      const d1 = Math.sqrt(n1d), d2 = Math.sqrt(n2d), span = d1 + d2 - 2 * K250_FLAT;
      const t = span > 0.01 ? Math.max(0, Math.min(1, (d1 - K250_FLAT) / span)) : 0;
      return n1y + (n2y - n1y) * t;
    }
    if (nanaWeight > 0) {
      const fade = Math.max(0, Math.min(1, (8.5 - Math.sqrt(nanaBest)) / (8.5 - 3.8)));
      ground += (nanaHeight / nanaWeight - ground) * fade * fade * (3 - 2 * fade);
    }
    return ground;
  };
}

// 搦手の山道：土留め・岩の段・根・草・若木を設営時だけまとめ描画で置く。
// 切岸や谷をまたぐ根は、端だけ接地しても途中が宙へ伸びるため置かない。
function inabaRootFooting(W, x, z, rx, rz) {
  const y = drawGroundAt(W, x, z), ry = drawGroundAt(W, rx, rz);
  // 11/14 iMac五 K098：七曲りの切岸の面（勾配一対一近く）を這う根は、874×402 の写真で宙に浮く黒い棒に見えた。
  // 根も倒木も、歩けそうな緩い林床（勾配〇・五まで）だけに置く。設営時だけの判定。
  if (!Number.isFinite(y) || !Number.isFinite(ry) || Math.abs(ry - y) > Math.hypot(rx - x, rz - z) * 0.5) return false;
  for (let i = 1; i < 4; i++) {
    const t = i / 4, ground = drawGroundAt(W, x + (rx - x) * t, z + (rz - z) * t);
    if (!Number.isFinite(ground) || Math.abs(ground - (y + (ry - y) * t)) > 0.12) return false;
  }
  return true;
}
// 通し確認の宙へ垂れる幹を防ぐ。根元の周囲も描く地面に支えられた株だけ残す。
function inabaTreeFooting(W, x, z) {
  if (!(inabaTreeDensity(x, z) > 0) || !inabaRockFooting(W, x, z)) return false;
  const y = drawGroundAt(W, x, z);
  if (!(Math.abs(W.heightAt(x, z) - y) < 0.4)) return false;
  // 前後左右が岩棚でも、斜めの根元だけが切岸へ出る株を残さない。
  // 設営時だけ八方向を調べ、毎コマの処理は増やさない。
  for (let i = 0; i < 8; i++) {
    const dx = i < 4 ? (i & 1 ? 0.6 : -0.6) : i < 6 ? (i & 1 ? 0.6 : -0.6) : 0;
    const dz = i < 4 ? (i & 2 ? 0.6 : -0.6) : i < 6 ? 0 : (i & 1 ? 0.6 : -0.6);
    // 11/14 iMac五 K098：〇・六歩で一歩の差（約五十九度）まで許すと、七曲りの切岸の面に幹が立ち、
    // 根元の下りの側が宙に垂れて見えた。差〇・四五（約三十七度）までの棚だけに据える。
    const near = drawGroundAt(W, x + dx, z + dz);
    if (!Number.isFinite(near) || Math.abs(near - y) > 0.45) return false;
  }
  return true;
}
function buildKaraRoadWorks(rt) {
  const W = rt.world;
  const ground = (x, z) => drawGroundAt(W, x, z);
  const logs = [], stones = [], roots = [], grass = [];
  for (let i = 0; i + 1 < KARA_TRAIL.length; i++) {
    const [ax, az] = KARA_TRAIL[i], [bx, bz] = KARA_TRAIL[i + 1], L = Math.hypot(bx - ax, bz - az) || 1;
    const dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz, nz = dx;
    for (let d = 2.0; d < L - 1; d += 5.2 + (i % 3) * 0.6) {
      const x = ax + dx * d, z = az + dz * d, ya = W.heightAt(x - dx * 0.6, z - dz * 0.6), yb = W.heightAt(x + dx * 0.6, z + dz * 0.6);
      // 登りの急な所にだけ段を置く（平らな所は踏み固めた土のまま）
      if ((yb - ya) / 1.2 > 0.12) {
        const len = 1.3 + ((i * 7 + Math.round(d)) % 3) * 0.2;
        logs.push({ x, z, rot: Math.atan2(dx, dz) + Math.sin(i + d) * 0.12, len });
      }
    }
    // 道の端に割れた岩と根。歩く中央は空け、草で土の帯の縁を崩す。
    for (let d = 3; d < L - 2; d += 4.1 + (Math.sin(i * 7 + d * 3) + 1) * 1.7) {
      const side = (i + Math.floor(d)) % 2 ? 1 : -1;
      const edge = 2.7 + Math.sin(i * 3 + d) * 0.4;
      const x = ax + dx * d + nx * edge * side, z = az + dz * d + nz * edge * side;
      // 道の内へ大きな丸い蓋を交互に並べない。小さな割れ石を肩へまばらに置く。
      // 根と草の位置は保ち、石だけを歩く中央から遠ざける。
      const sx = x + nx * side * 0.8, sz = z + nz * side * 0.8;
      if (Math.sin(i * 11 + d * 1.9) > -0.25 && inabaRockFooting(W, sx, sz)) {
        stones.push({ x: sx, z: sz, rot: d * 2.3 + i,
          len: 0.28 + (Math.sin(i + d) + 1) * 0.14 });
      }
      const rx = x - dx * 0.9 + nx * 0.9 * side, rz = z - dz * 0.9 + nz * 0.9 * side;
      // 長い一本の根で谷をまたがず、四つの短い節を地面へ沿わせる。
      for (let j = 0; j < 4; j++) {
        const sx = x + (rx - x) * j / 4, sz = z + (rz - z) * j / 4;
        const ex = x + (rx - x) * (j + 1) / 4, ez = z + (rz - z) * (j + 1) / 4;
        if (inabaRootFooting(W, sx, sz, ex, ez)) roots.push({ x: sx, z: sz, y: ground(sx, sz) + 0.025, rx: ex, rz: ez, ry: ground(ex, ez) + 0.025 });
      }
      for (let k = 0; k < 3; k++) {
        const gx = x + nx * side * (0.4 + k * 0.3) + dx * k * 0.55;
        const gz = z + nz * side * (0.4 + k * 0.3) + dz * k * 0.55;
        grass.push({ x: gx, z: gz, y: ground(gx, gz), rot: d + k, h: 0.35 + k * 0.15 });
      }
      // 道沿いの若木は置かない。一枚板の葉が絵のように見えた（10/29）。斜面の木は共通の林に任せる。
    }

  }
  // 七曲り・東の尾根道も、急な土の坂にだけ岩の段を混ぜる。裏道と同じ形を共用する。
  for (const path of [ROAD, HYAKU]) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const dx = (b[0] - a[0]) / (len || 1), dz = (b[1] - a[1]) / (len || 1);
    for (let d = 2; d < len - 1; d += 4.8) {
      const side = Math.floor(d) % 2 ? 1 : -1;
      const x = a[0] + dx * d - dz * side * 1.6, z = a[1] + dz * d + dx * side * 1.6;
      if (Math.abs(W.heightAt(x + dx, z + dz) - W.heightAt(x - dx, z - dz)) < 0.3) continue;
      if (Math.sin(i * 11 + d * 1.9) > 0 && inabaRockFooting(W, x, z))
        stones.push({ x, z, rot: Math.atan2(dx, dz) + d, len: 0.38 + 0.12 * Math.sin(d) });
    }
  }
  const mkI = (geo, color, list, place, mat = null) => {
    if (!list.length) return;
    const m = new THREE.InstancedMesh(geo, mat || new THREE.MeshLambertMaterial({ color }), list.length);
    const o = new THREE.Object3D();
    list.forEach((q, i) => { place(o, q); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false;
    rt.scene.add(m);
  };
  // 両端だけで支えた箱は、地面に中央を切られて黒い蝶形の板になる。
  // 短く区切った丸木を描く面へ沿わせ、上半分を土から出す。設営時に一束へまとめる。
  const logParts = [];
  for (const q of logs) {
    const dx = Math.cos(q.rot) * q.len / 2, dz = -Math.sin(q.rot) * q.len / 2;
    if (!inabaRootFooting(W, q.x - dx, q.z - dz, q.x + dx, q.z + dz)) continue;
    const g = new THREE.CylinderGeometry(0.13, 0.16, q.len, 6, 8);
    g.rotateZ(Math.PI / 2); g.rotateY(q.rot); g.translate(q.x, 0, q.z);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      // 表面だけを四センチ出すと平たい黒線に見える。丸い肩まで土から出す。
      p.setY(i, ground(p.getX(i), p.getZ(i)) + p.getY(i) - 0.025);
    }
    // 樹皮の暗い絵を掛けず、削れた木肌を頂点色で残す。
    // 木口も同じ束へ入れ、陰でも真っ黒な横板に見せない。
    logParts.push(paintGeo(g, logParts.length % 3 ? 0x9b805a : 0xb29a73));
  }
  if (logParts.length) {
    const geo = mergeGeometries(logParts); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x5d4a31, emissiveIntensity: 0.35 }));
    mesh.receiveShadow = true; rt.scene.add(mesh);
    for (const g of logParts) g.dispose();
  }
  // 道沿いの手すりは置かず、表示しない杭と横木の計算・形の生成も行わない。
  // 薄い石を水平に置くと、坂の下側へ黒い板が突き出す。
  // 共用の割れた岩を坂へ向け、下縁を描く地面へ埋める。設営時だけ測る。
  const rockG = rockShape(1, false, 1), rockP = rockG.attributes.position;
  const stoneUp = new THREE.Vector3(0, 1, 0), stoneNormal = new THREE.Vector3(), stoneVertex = new THREE.Vector3();
  mkI(rockG, 0xffffff, stones, (o, q) => {
    const gx = ground(q.x + 0.4, q.z) - ground(q.x - 0.4, q.z);
    const gz = ground(q.x, q.z + 0.4) - ground(q.x, q.z - 0.4);
    stoneNormal.set(-gx, 0.8, -gz).normalize();
    o.position.set(q.x, drawGroundAt(W, q.x, q.z), q.z);
    o.quaternion.setFromUnitVectors(stoneUp, stoneNormal); o.rotateY(q.rot);
    // 幅と厚みを一緒に変え、同じ楕円の天板を繰り返さない。
    o.scale.set(q.len, q.len * (0.8 + Math.sin(q.rot) * 0.15), q.len * (0.75 + Math.cos(q.rot) * 0.15)); o.updateMatrix();
    let buried = o.position.y;
    for (let i = 0; i < rockP.count; i++) {
      stoneVertex.fromBufferAttribute(rockP, i).applyMatrix4(o.matrix);
      // 回転前に上側だった縁も、谷側へ下がれば地面で受ける。
      if (rockP.getY(i) > 0.05 && stoneVertex.y > o.position.y + 0.05) continue;
      const ground = drawGroundAt(W, stoneVertex.x, stoneVertex.z);
      if (Number.isFinite(ground)) buried = Math.min(buried, ground - (stoneVertex.y - o.position.y) - 0.06);
    }
    o.position.y = buried;
  }, new THREE.MeshLambertMaterial({ color: 0xb4ab9c, vertexColors: true, emissive: 0x40392e, emissiveIntensity: 0.15 }));   // 11/8 critic60 八1：ベージュに光る塊に見えた。自らの明るさを下げ、赤灰の岩色に
  const up = new THREE.Vector3(0, 1, 0), end = new THREE.Vector3();
  mkI(new THREE.CylinderGeometry(0.035, 0.09, 1, 5), 0x77634c, roots, (o, q) => {
    end.set(q.rx - q.x, q.ry - q.y, q.rz - q.z); const len = end.length();
    o.position.set((q.x + q.rx) / 2, (q.y + q.ry) / 2, (q.z + q.rz) / 2);
    o.quaternion.setFromUnitVectors(up, end.normalize()); o.scale.set(1, len, 1);
  });
  const grassG = rockTuftShape(true);
  mkI(grassG, 0x687342, grass, (o, q) => { o.position.set(q.x, q.y - 0.02, q.z); o.rotation.set(0, q.rot, 0); o.scale.set(1, q.h * 2, 1); }, new THREE.MeshLambertMaterial({ color: 0x82905c, emissive: 0x39432a, emissiveIntensity: 0.3, side: THREE.DoubleSide }));

}

// 虎口の石段。段の上面を歩く高さにも登録し、形と材質を一つずつ使い回す。
function buildInabayamaSteps(rt) {
  const W = rt.world, runs = [
    [[-26, -114], [-20, -114]],
    // 11/6 fix61：入口曲輪（高さ約八十九）から中枢曲輪（約九十九）へ十三歩で十歩上がる坂は、歩ける傾きを越えて自分も藤吉郎も立ち往生した。
    //   坂は一様に上がる（地形の高さがほぼ一直線）ので、段の板は置かず、地形に沿う見えない坂で歩けるようにする（宙に浮く段の箱は作り物に見えた）
    [[0.6, -96], [-12.6, -94.1], 6, true],
    [[KARA[3][0] + (NI.x - KARA[3][0]) * 0.48, KARA[3][1] + (NI.z - KARA[3][1]) * 0.48], [KARA[3][0] + (NI.x - KARA[3][0]) * 0.8, KARA[3][1] + (NI.z - KARA[3][1]) * 0.8]],
    [[DEMARU.x, DEMARU.z - 14], [DEMARU.x, DEMARU.z - 6]],
  ];
  const steps = [];
  for (const [a, b, wd = 3.4, plain = false] of runs) {
    if (plain) { addRamp({ ax: a[0], az: a[1], bx: b[0], bz: b[1], w: wd, ya: W.heightAt(a[0], a[1]), yb: W.heightAt(b[0], b[1]) }); continue; }
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz), n = Math.max(4, Math.ceil(len / 0.45));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const ax = a[0] + dx * t0, az = a[1] + dz * t0, bx = a[0] + dx * t1, bz = a[1] + dz * t1;
      const y = Math.max(W.heightAt(ax, az), W.heightAt(bx, bz)) + 0.08;
      addRamp({ ax, az, bx, bz, w: wd, ya: y, yb: y, step: true });
      steps.push({ x: (ax + bx) / 2, z: (az + bz) / 2, y, len: len / n, rot: Math.atan2(dx, dz), w: wd });
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x827f70 }), steps.length);
  const dummy = new THREE.Object3D();
  steps.forEach((q, i) => {
    // 薄い箱を道の中央の高さだけで置くと、坂の谷側に灰色の板が浮く。
    // 段の上面と歩く高さは保ち、幅いっぱいの地面まで石の根を埋める。設営時だけ測る。
    let bottom = q.y - 0.24;
    const c = Math.cos(q.rot), s = Math.sin(q.rot);
    for (const across of [-0.5, 0, 0.5]) for (const along of [-0.5, 0, 0.5]) {
      const x = q.x + c * q.w * across + s * q.len * along;
      const z = q.z - s * q.w * across + c * q.len * along;
      const drawn = drawGroundAt(W, x, z);
      const ground = Number.isFinite(drawn) ? drawn : W.heightAt(x, z);
      bottom = Math.min(bottom, ground - 0.08);
    }
    const depth = q.y - bottom;
    dummy.position.set(q.x, q.y - depth / 2, q.z); dummy.rotation.set(0, q.rot, 0); dummy.scale.set(q.w, depth, q.len);
    dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  rt.scene.add(mesh);
}

// 瑞龍寺山の本陣・大手と裏手の寄せ。曲輪ごとの将と人数は確かな図がなく推定。
const K2DEGUCHI = typeof location !== 'undefined' && /[?&]k2deguchi=1(&|$)/.test(location.search);   // 既定は切
const INABAYAMA_JIN = [
  battleJin('山麓の囲み（配置は推定）', 0, ZUI, Math.PI, [
    ['ibNobu', '本陣', '織田信長', 3000, ZUI.x, ZUI.z, 'odaCamp', 'eiraku', 'oda', ZUI_FACING],
    ['ibKino', '裏手の仕寄り', '木下藤吉郎', 1500, 28, 104, 'kino', 'oda'],
    ['ibShiba', '大手の仕寄り', '柴田勝家', 2000, 52, 96, 'shiba', 'oda', 'kari'],
    ['ibNiwa', '大手の控え', '丹羽長秀', 1500, 8, 116, 'niwa', 'oda', 'sujikai'],
    ['ibMori', '大手左の囲み', '森可成', 1200, MORI_YOSE.x, MORI_YOSE.z, 'oteYose1', 'oda', 'tsuru', MORI_FACING],
    ['ibSakai', '大手右の囲み', '坂井政尚', 1000, SAKAI_YOSE.x, SAKAI_YOSE.z, 'oteYose2', 'eiraku', 'oda', SAKAI_FACING],
    ['ibSaku', '南の控え', '佐久間信盛', 1500, SAKUMA_YOSE.x, SAKUMA_YOSE.z, 'sakuma', 'oda', 'oda', SAKUMA_FACING],
    ['ibIkeda', '東の山裾の控え', '池田恒興', 1000, IKEDA_YOSE.x, IKEDA_YOSE.z, 'ikeda', 'oda', 'ageha', IKEDA_FACING],
    ['ibMino', '西麓の控え', '稲葉良通・氏家直元・安藤守就', 2300, MINO_YOSE.x, MINO_YOSE.z, 'sannin', 'inaba', 'inaba', MINO_FACING],
  ], '織田一万五千は仮の総数。瑞龍寺山への出兵は公記にあるが、各将の持ち場と兵数は推定。森・坂井の寄せ手は山腹へ先回りせず、麓の鹿垣の南に置く。'),
  battleJin('曲輪の守り（配置は推定）', 1, HON, 0, [
    // 仮の千人を山上・町・麓で共有し、出撃隊の敗走だけで山上の残兵まで消さない。
    ['ibHineno', '大手の曲輪', '日根野弘就', 1000, OTE.x, OTE.z - 6, 'oteB', 'saito'],
    ['ibNagai', '東の尾根道の守り', '長井道利', 800, NAGAI_MAMORI.x, NAGAI_MAMORI.z, 'hyakuB', 'saito', 'saito', NAGAI_FACING],
    ['ibWater', '西の裏道の曲輪', '名は伝わらない', 400, KOSHI_MAMORI.x, KOSHI_MAMORI.z, 'koshiB', 'saito', 'saito', KOSHI_FACING],
    ['ibNi', '二の丸', '名は伝わらない', 600, NI_MAMORI.x, NI_MAMORI.z, 'niB', 'saito', 'saito', NI_FACING],
    ['ibTatsu', '本陣', '斎藤龍興', 1200, HON.x + 2, HON.z - 4, 'keep', 'saito', 'saito', SHUDEN_FACING],
  ], '城兵四千を仮の総数とする。大手の千人は町・麓へ出た守兵も含み、各隊の残存率を表示へ反映する。人数と守り所への将の割り振りは推定。'),
];
// 備の兵の数は布陣の表から（fujin_table.js・K292）。名の伝わらない備は元の数のまま
for (const J of INABAYAMA_JIN) for (const sp of J.sonae) sp.soldiers = fujinHei('inabayama', sp.general) ?? sp.soldiers;

// 腰曲輪と厩は、板で塞いだ主郭と違う透いた丸太柵。地面の段・口・当たりは縄張りと共通。
// 五角の丸太と二段の横木を城の共通の束へまとめる。生成は設営時だけ。
function buildFumoto(rt, W) {
  const { x, z, hw, hd } = FUMOTO, ex = hw - .7, ez = hd - .7;
  const gate = { x: x + 3.5, w: 3 };
  const segs = [
    [x - ex, z - ez + 1.5, x - ex, z + ez], [x - ex, z + ez, gate.x - gate.w / 2 - .4, z + ez],
    [gate.x + gate.w / 2 + .4, z + ez, x + ex, z + ez], [x + ex, z + ez, x + ex, z - ez + 1.5],
  ];
  // 町へ向く表は太い丸太の柵（2.4m）、脇は腰曲輪と同じ透いた柵。
  // 表の柵は段の縁の陰で下半分が隠れ、灰の山肌に溶けた。当たりは2.4mのまま、見える丸太を3mにし、
  // 結い直したばかりの割り木の明るい木肌にする（町から見上げて、山肌と柵が分かれる）。
  const freshFence = (seg) => {
    Object.assign(solidSeg(seg[0], seg[1], seg[2], seg[3], .15), { missileH: 2.4, missileType: 'wood' });
    const g = palisade(W, seg, { h: 3 });
    g.traverse((o) => { const c = o.geometry?.attributes?.color; if (!c) return;
      for (let j = 0; j < c.count; j++) c.setXYZ(j, Math.min(1, c.getX(j) * 1.42), Math.min(1, c.getY(j) * 1.3), Math.min(1, c.getZ(j) * 1.12)); });
    return g;
  };
  segs.forEach((seg, i) => rt.scene.add(i === 1 || i === 2 ? freshFence(seg)
    : (Object.assign(solidSeg(seg[0], seg[1], seg[2], seg[3], .15), { missileH: 2.1, missileType: 'wood' }), inabaOpenFence(W, seg))));
  rt.scene.add(kabukimon(W, gate.x, z + ez, gate.w + .4, 0));
  // 番所の小屋は柵のすぐ内に寄せ、下の町から屋根と壁が見えるように。
  rt.scene.add(hut(W, x - 2, z + .6, 6, 4, 0, { wall: 0x8f7a5c }));
  rt.scene.add(hut(W, x + 6, z - .6, 3.4, 2.6, Math.PI / 2, { wall: 0x857152 }));
  rt.scene.add(yagura(W, x - ex + 1.6, z + ez - 1.6, { kind: 'ro', height: 7.4, logFrame: true, boarded: false }));
}
function inabaOpenFence(W, seg, o = {}) {
  const [ax, az, bx, bz] = seg, length = Math.hypot(bx - ax, bz - az);
  if (length < .01) return new THREE.Group();
  const parts = [], up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  const timber = new THREE.CylinderGeometry(.85, 1, 1, 5), turn = new THREE.Quaternion();
  const point = new THREE.ConeGeometry(.081, .28, 5);
  const binding = new THREE.CylinderGeometry(.13, .13, .11, 5, 1, true);
  const log = (x0, y0, z0, x1, y1, z1, radius, color) => {
    direction.set(x1 - x0, y1 - y0, z1 - z0);
    const g = timber.clone(); g.scale(radius, direction.length(), radius);
    g.applyQuaternion(turn.setFromUnitVectors(up, direction.normalize()));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    parts.push(paintGeo(g, color));
  };
  const n = Math.max(1, Math.ceil(length / .65)), tx = (bx - ax) / length, tz = (bz - az) / length;
  for (let i = 0; i <= n; i++) {
    const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, y = W.heightAt(x, z);
    const h = 1.95 + .12 * Math.sin(x * 2.1 + z * 1.7);
    // 先を削った乱杭。尖りを含む全高は従来のまま、下の木肌は湿った灰茶へ落とす。
    log(x, y - .22, z, x + .035, y + h - .28, z, .095, i % 3 ? 0x756653 : 0x95836a);
    const post = parts[parts.length - 1], colors = post.attributes.color, vertices = post.attributes.position;
    for (let j = 0; j < vertices.count; j++) {
      const damp = Math.max(0, 1 - (vertices.getY(j) - y) / .6) * .28;
      colors.setXYZ(j, colors.getX(j) * (1 - damp), colors.getY(j) * (1 - damp * .9), colors.getZ(j) * (1 - damp));
    }
    const tip = point.clone(); tip.translate(x + .035, y + h - .14, z);
    parts.push(paintGeo(tip, i % 3 ? 0x9a8b73 : 0xad9b7f));
    // 三本おきの支柱を二段の横木へ縄留め。細かな縄目は増やさず、煤けた藁縄の帯にする。
    if (i % 3 === 0) for (const railH of [.5, 1.4]) {
      const tie = binding.clone();
      tie.translate(x + .035 * railH / h, y + railH, z);
      parts.push(paintGeo(tie, 0x9a8966));
    }
  }
  // 坂の横木も地面を拾って折り、長い丸太を斜面から浮かせない。
  const spans = Math.max(1, Math.ceil(length / 2.5));
  for (let i = 0; i < spans; i++) {
    const x0 = ax + (bx - ax) * i / spans, z0 = az + (bz - az) * i / spans;
    const x1 = ax + (bx - ax) * (i + 1) / spans, z1 = az + (bz - az) * (i + 1) / spans;
    for (const h of [.5, 1.4]) log(x0, W.heightAt(x0, z0) + h, z0, x1, W.heightAt(x1, z1) + h, z1, .065, 0x5f503d);
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    // 控え木の足を切岸の底へ落とすと、長い黒木が山腹へ張り出す。
    // 近い平場で支えられる側を選ぶ。両側とも急なら控え木だけ省く。
    const y = W.heightAt(x, z);
    for (const side of [1, -1]) {
      const fx = x - tz * .8 * side, fz = z + tx * .8 * side, fy = W.heightAt(fx, fz);
      if (!Number.isFinite(fy) || Math.abs(fy - y) > .6) continue;
      log(fx, fy - .1, fz, x, y + 1.25, z, .065, 0x66553f);
      break;
    }
  }
  const geometry = mergeGeometries(parts); parts.forEach((g) => g.dispose()); timber.dispose(); point.dispose(); binding.dispose();
  const batched = kitFence(o.batch, geometry, WOOD_MAT());
  if (batched) return batched;
  const mesh = new THREE.Mesh(geometry, WOOD_MAT());
  mesh.castShadow = mesh.receiveShadow = true; mesh.userData.camBlock = true;
  return mesh;
}

// 写真の屋敷前の低い囲いと木材置き場。建物の前に二歩の庭を取り、
// 正面の庭口は玄関の階段幅に揃える。斎藤期の細部は推定、道と急な肩には設けない。
function buildInabaServiceYard(rt, batch, k, x, z, w, d, rot, entryW) {
  const W = rt.world, c = Math.cos(rot), s = Math.sin(rot);
  const point = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
  const side = w / 2 + .35, back = d / 2 + .35, front = back + 2;
  const level = W.heightAt(x, z);
  // 庭全体を半歩ごとに測り、屋根の下と同じ平場に収まる場合だけ一組置く。
  for (let dx = -side; dx <= side + .001; dx += side / 6) for (let dz = back; dz <= front + .001; dz += .5) {
    const [px, pz] = point(dx, dz);
    if (!inPoly(k.poly, px, pz) || inabaPathDistance(px, pz) < 2.8
      || Math.abs(W.heightAt(px, pz) - level) > .45) return;
  }
  const parts = [], unit = new THREE.BoxGeometry(1, 1, 1);
  const box = (dx, dz, h, bw, bh, bd, color) => {
    const [px, pz] = point(dx, dz), g = unit.clone();
    g.scale(bw, bh, bd); g.rotateY(rot); g.translate(px, W.heightAt(px, pz) + h, pz);
    parts.push(paintGeo(g, color));
  };
  // 階段の降り口に庭の柵を張り出させない。玄関幅に段の左右十五センチと
  // 柵の当たり半径八センチを足し、見える口と通れる口を一緒に揃える。
  const gateHalf = (entryW + .3) / 2 + .08;
  const rails = [[-side, back, -side, front], [side, front, side, back],
    [-side, front, -gateHalf, front], [gateHalf, front, side, front]];
  for (const [ax, az, bx, bz] of rails) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 1.1);
    for (let i = 0; i <= n; i++) {
      const dx = ax + (bx - ax) * i / n, dz = az + (bz - az) * i / n;
      box(dx, dz, .48, .10, 1.08, .10, i % 2 ? 0x776b57 : 0x655946);
    }
    for (let i = 0; i < n; i++) for (const h of [.36, .84]) {
      const dx = ax + (bx - ax) * (i + .5) / n, dz = az + (bz - az) * (i + .5) / n;
      box(dx, dz, h, ax === bx ? .065 : len / n + .04, .08,
        az === bz ? .065 : len / n + .04, 0x81735c);
    }
    const a = point(ax, az), b = point(bx, bz);
    solidSeg(a[0], a[1], b[0], b[1], .08);
  }
  // 戸口の脇へ、二本の枕木に載せた短い普請板。
  // 薪の山で庭を埋めず、灰茶の古材と黄褐色の差し替え板を少数の角材で表す。
  const stockX = -side + .7, stockZ = back + .95;
  for (const dx of [-.35, .35]) box(stockX + dx, stockZ, .12, .13, .24, 1.25, 0x554a3b);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 3; i++)
    box(stockX + (i - 1) * .23, stockZ, .29 + row * .095, .21, .075, 1.1,
      (i + row) % 3 ? 0x8a795e : 0xa08b68);
  // 太い線分の当たりでは両端が六十センチ膨らみ、番所・蔵の玄関前を狭める。
  // 枕木の外寸（幅八十三センチ・奥行き一・二五歩）へ四角い当たりを揃える。
  // 建物と同じ向きに回し、見える材木の脇から戸口へ通れるようにする。
  const [stockWorldX, stockWorldZ] = point(stockX, stockZ);
  solidRect(stockWorldX, stockWorldZ, .83, 1.25, rot);
  unit.dispose();
  const geo = mergeGeometries(parts); parts.forEach((g) => g.dispose());
  const mesh = kitFence(batch, geo, WOOD_MAT());
  if (!mesh?.isBatchedPart) {
    const fallback = new THREE.Mesh(geo, WOOD_MAT());
    fallback.castShadow = fallback.receiveShadow = true; rt.scene.add(fallback);
  }
}

// 岐阜市の金銘水の解説：岩山の籠城用水は雨水・しみ出す水をためて確保した。
// https://www.city.gifu.lg.jp/kankoubunka/kankou/1013050/1005149/1017450/1017462/1020441.html
// 自動の曲輪小物を止めているため失われていた水の備えを補う。
// 国土交通省の井戸跡解説では、岩をくりぬいて雨水をためる貯水槽。
// https://www.mlit.go.jp/tagengo-db/H30-00676.html
// 金銘水そのものの復元ではない。斎藤期の位置・寸法・岩の縁の姿と貯水量は推定。
function buildInabaCisterns(rt) {
  const wall = new THREE.CylinderGeometry(1.1, 1.18, .45, 12, 1, true);
  const inside = new THREE.CylinderGeometry(.87, .82, .45, 12, 1, true);
  const rim = new THREE.RingGeometry(.87, 1.1, 12);
  rim.rotateX(-Math.PI / 2); rim.translate(0, .225, 0);
  const stone = mergeGeometries([wall, inside, rim]); wall.dispose(); inside.dispose(); rim.dispose();
  const surface = new THREE.CircleGeometry(.88, 12); surface.rotateX(-Math.PI / 2);
  // 均一な円筒の井筒をやめ、岩を削った不揃いな口にする。内壁と水面も同じ輪郭へそろえる。
  // 底の地形を掘り変えず、従来と同じ範囲と当たりの内側だけで表す。
  for (const geo of [stone, surface]) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x);
      const scale = .95 + .035 * Math.sin(a * 3) + .015 * Math.cos(a * 5);
      p.setXYZ(i, x * scale, p.getY(i), z * scale);
    }
    geo.computeVertexNormals();
  }
  // 二か所とも形・材質を共用し、水は静かな暗い面にする。毎コマの更新は不要。
  const wells = new THREE.InstancedMesh(stone,
    new THREE.MeshLambertMaterial({ map: stoneTex(), color: 0x817c70, side: THREE.DoubleSide }), 2);
  const water = new THREE.InstancedMesh(surface, new THREE.MeshLambertMaterial({ color: 0x273737 }), 2);
  const pose = new THREE.Object3D();
  // 主殿・蔵・番所と道を避け、既存の平場の内側に置く。山肌や進軍路は掘り変えない。
  [[HON.x - 17, HON.z + 9], [NI.x - 7, NI.z - 6]].forEach(([x, z], i) => {
    const y = rt.world.heightAt(x, z);
    pose.position.set(x, y + .18, z); pose.updateMatrix(); wells.setMatrixAt(i, pose.matrix);
    pose.position.y = y + .035; pose.updateMatrix(); water.setMatrixAt(i, pose.matrix);
    solidSeg(x - .3, z, x + .3, z, .9);
  });
  wells.instanceMatrix.needsUpdate = water.instanceMatrix.needsUpdate = true;
  wells.castShadow = wells.receiveShadow = water.receiveShadow = true;
  rt.scene.add(wells, water);
}

// 写真の段ごとの屋敷群は、既存の平場の端へ板葺きの番所・蔵と所属旗で表す。
// 建物の大きさは増やさず、通り道・門・既存の家・急な肩を避ける。斎藤期の配置の補い。
function buildInabaWardLife(rt, batch) {
  const W = rt.world;
  const places = [
    ['ni', 'bansho', NI.x + 5, NI.z + 5, 0],
    ['matsu', 'bansho', MATSU.x - 4, MATSU.z - 6, Math.PI / 2],
    ['demaru', 'kura', DEMARU.x + 6, DEMARU.z - 5, 0],
    ['yakata', 'bansho', YAKATA.x - 10, YAKATA.z + 6, 0],
    ['yakata', 'kura', YAKATA.x + 10, YAKATA.z - 6, 0],
  ];
  for (const [id, kind, x, z, facing] of places) {
    let rot = facing;
    const k = INABAYAMA_PLAN.kuruwa.find((q) => q.id === id);
    const w = kind === 'kura' ? 5.4 : 4.4, d = kind === 'kura' ? 4 : 3.4;
    // 内寸から隅柱と引き先の余白を引き、内側の板戸と玄関の幅を揃える。
    // 小番所は一・七五歩、蔵は二・一歩とし、荷を運ぶ口だけ細くしない。
    const entryW = Math.min(2.1, (w - .9) / 2);
    // 上がり台・階段は戸幅に三十センチを足す。両端の外にも足場を取る。
    const entryHalf = (entryW + .3) / 2 + .1;
    const c = Math.cos(rot), s = Math.sin(rot), y = W.heightAt(x, z);
    let fits = true;
    for (const dx of [-w / 2 - .8, w / 2 + .8]) for (const dz of [-d / 2 - .8, d / 2 + .8]) {
      const px = x + dx * c + dz * s, pz = z - dx * s + dz * c;
      if (!inPoly(k.poly, px, pz) || Math.abs(W.heightAt(px, pz) - y) > .65 || inabaPathDistance(px, pz) < 2) fits = false;
    }
    if (!fits || inabaPathDistance(x, z) < Math.hypot(w, d) / 2 + 2) continue;
    // 小屋の四隅だけでは、玄関前の上がり台と階段が切岸へ出る。
    // 共通室内の台一・三五歩＋階段一・一歩と、降りた先の足場まで調べる。
    // 半回転なら建物の占める場所は同じ。庭と荷も採った玄関の向きへ揃える。
    let entryFits = false;
    for (let turn = 0; turn < 2; turn++) {
      const direction = turn ? -1 : 1;
      let clear = true;
      for (let step = 0; step <= 7 && clear; step++) for (const dx of [-entryHalf, 0, entryHalf]) {
        const dz = d / 2 - .15 + step * .4;
        const px = x + direction * (dx * c + dz * s);
        const pz = z + direction * (-dx * s + dz * c);
        if (!inPoly(k.poly, px, pz) || Math.abs(W.heightAt(px, pz) - y) > .65) { clear = false; break; }
      }
      if (clear) { rot = facing + turn * Math.PI; entryFits = true; break; }
    }
    // どちらにも足場がない所へ、入れない飾りの小屋を建てない。
    if (!entryFits) continue;
    // 外形だけの小屋を重ねず、板間・梁・板戸を持つ共通の室内へつなぐ。
    goten(rt, x, z, {
      w, d, rot, tile: false, fieldFort: true, weatheredBoards: true, utilityBoardWalls: true,
      name: `${k.name}の${kind === 'kura' ? '兵糧蔵' : '番所'}`, kind, team: 1,
      naka: true, profile: 'inabayama', doorX: 0, entryW, doorFire: false, noTarget: true,
    });
    // 蔵の米俵は室内の間取りが板床と同じ高さへ置く。
    buildInabaServiceYard(rt, batch, k, x, z, w, d, rot, entryW);
  }
  for (const [x, z] of [[NI.x + 7, NI.z - 6], [MATSU.x - 7, MATSU.z + 6],
    [UMAYA.x + 8, UMAYA.z - 5], [DEMARU.x - 8, DEMARU.z - 5], [YAKATA.x - 12, YAKATA.z - 8]]) {
    rt.scene.add(saitoNobori(W, x, z, 5.5));
  }
}

// 本丸の板塀の内側に差し掛ける板庇。写真の長い軒と細い柱の並びを、
// 門・屋敷・井楼から離れた二辺だけに補う。斎藤期の細部は推定。
function buildInabaWallEaves(rt, batch) {
  const W = rt.world, parts = [], unit = new THREE.BoxGeometry(1, 1, 1);
  const box = (x, y, z, w, h, d, color, tilt = 0) => {
    const g = unit.clone(); g.scale(w, h, d); g.rotateX(tilt); g.translate(x, y, z);
    parts.push(paintGeo(g, color));
  };
  // 本丸の北西・南東。虎口は西、井楼は北東、長屋は南西にある。
  for (const [x0, x1, z, inward] of [[-18, -7, HON.z - 13, 1], [SB4 ? 7.5 : 2, 17, HON.z + 13, -1]]) {
    const depth = 2, drop = .45, tilt = inward * Math.atan(drop / depth);
    const n = Math.ceil((x1 - x0) / .45), step = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + .5) * step, y = W.heightAt(x, z) + 2.85;
      box(x, y - drop / 2, z + inward * depth / 2, step - .009, .065,
        Math.hypot(depth, drop), i % 5 === 1 ? 0x88745c : i % 3 ? 0x70634f : 0x625748, tilt);
    }
    // 写真の板庇の押縁。板の上に三筋の細い木を通し、斜面に沿って高さも下げる。
    // 長い一本を斜めに浮かせず、屋根と同じ地面の高さを拾う小区間にまとめる。
    for (const t of [.12, .5, .88]) for (let i = 0; i < n; i++) {
      const x = x0 + (i + .5) * step;
      box(x, W.heightAt(x, z) + 2.85 - drop * t + .065,
        z + inward * depth * t, step + .004, .065, .085, 0x514939);
    }
    const bays = Math.ceil((x1 - x0) / 2.5);
    for (let i = 0; i <= bays; i++) {
      const x = x0 + (x1 - x0) * i / bays, pz = z + inward * 1.75;
      const foot = W.heightAt(x, pz), top = W.heightAt(x, z) + 2.85 - drop * 1.75 / depth - .12;
      box(x, (foot + top) / 2, pz, .12, top - foot, .12, 0x5e503e);
      box(x, W.heightAt(x, z) + 2.85 - drop / 2 - .12, z + inward * depth / 2,
        .09, .12, Math.hypot(depth, drop), 0x534633, tilt);
      // 柱だけに当たりを付け、庇の下と板塀の狭間を通れるままにする。
      solidSeg(x - .06, pz, x + .06, pz, .06);
    }
  }
  unit.dispose();
  const geometry = mergeGeometries(parts); parts.forEach((g) => g.dispose());
  const mesh = kitFence(batch, geometry, WOOD_MAT());
  if (!mesh.isBatchedPart) rt.scene.add(mesh);
}

// 15分の構成の段（inabayama/）へ渡す斎藤方の見た目と、ついて来る味方
function k15Ctx(rt) {
  const F = rt.flags;
  return { faction: 'saito', flag: 'saito', armor: 0x38352f, look: (list) => dress(list, { flag: 'saito' }),
    friends: () => [F.kino, F.shiba, F.niwa].filter((g) => g && g.count && !g.routed) };
}
function officer(rt) {
  const u = rt.flags.kinoU, p = rt.player.u.pos;
  return u?.alive && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 12 ? '木下藤吉郎' : '使番';   // 11/6 fix61（九7）：ふりがな・「旗の人」の言い換えをやめる
}

// 切岸へ小石を貼ると、道側から腹が見えて宙の黒い板になる。
// 設営時だけ描く面を測る。急な面は山肌の岩模様に任せ、独立した石を減らす。
function inabaRockFooting(W, x, z) {
  const y = drawGroundAt(W, x, z);
  if (!Number.isFinite(y)) return false;
  for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) {
    // 11/14 iMac五 K098：〇・六歩で一歩の差（約五十九度）まで許すと、七曲りの切岸の面に幹が立ち、
    // 根元の下りの側が宙に垂れて見えた。差〇・四五（約三十七度）までの棚だけに据える。
    const near = drawGroundAt(W, x + dx, z + dz);
    if (!Number.isFinite(near) || Math.abs(near - y) > 0.45) return false;
  }
  return true;
}

function trimInabaRocks(W, rocks) {
  const matrix = new THREE.Matrix4();
  const vertex = new THREE.Vector3(), positions = rocks.geometry.getAttribute('position');
  let kept = 0;
  for (let i = 0; i < rocks.count; i++) {
    rocks.getMatrixAt(i, matrix);
    if (!inabaRockFooting(W, matrix.elements[12], matrix.elements[14])) continue;
    // 中心の足場だけでは、大きな岩の端が切岸の外へ浮く。実際の幅と斜めの端も調べる。
    const base = drawGroundAt(W, matrix.elements[12], matrix.elements[14]);
    let supported = true;
    for (let v = 0; v < positions.count; v++) {
      vertex.fromBufferAttribute(positions, v).applyMatrix4(matrix);
      const y = drawGroundAt(W, vertex.x, vertex.z);
      if (!Number.isFinite(y) || Math.abs(y - base) > 1) { supported = false; break; }
    }
    if (!supported) continue;
    rocks.setMatrixAt(kept++, matrix);
  }
  rocks.count = kept;
}

// 稲葉山だけの露岩帯。高低ではなく、尾根と沢に沿った斑で林床・岩場を分ける。
function inabaRockBand(x, z) {
  return Math.max(0, Math.min(1, (Math.sin(x * 0.095 + z * 0.027 + 0.8)
    + Math.sin(x * 0.037 - z * 0.063) * 0.55 - 0.15) * 1.25));
}
// 岐阜大学「岐阜の地学／金華山」：主に赤色・灰色のチャートからなる。
// https://chigaku.ed.gifu-u.ac.jp/chigakuhp/html/kyo/chisitsu/gifunochigaku/topography/kinkazan/index.html
// 色の分布は実測ではなく推定。地面と道脇の露岩で同じ斑を使い、設営時だけ計算する。
function inabaChertRed(x, z) {
  return THREE.MathUtils.smoothstep(Math.sin(x * 0.07 + z * 0.043)
    + Math.sin(x * 0.031 - z * 0.085) * 0.45, -0.55, 0.65);
}
// 岐阜市「史跡岐阜城跡整備基本計画」第２章・動植物：戦国期は大半の樹木が伐採されたと推定。
// https://www.city.gifu.lg.jp/_res/projects/default_project/_page_/001/005/558/seibi1.2s.pdf
// 伐採範囲の細部は未詳。城の斜面を疎らにし、残る林は戦場外縁へ寄せる仮の分布。
function inabaTreeDensity(x, z) {
  // 11/1：持ち場の前の空き地（押し合いの場）には町の疎林を置かない（近くの松の葉房が板の切り絵のように画面を塞いでいた）。
  // 11/1 夕（木の切り絵）：持ち場から南と南東を向く画面の手前（町の東の通り）にも、板に見える近い木を置かない。町の疎林は薄く。
  if (z > 28) return Math.hypot(x - 58, (z - 74) * 0.8) < 26 || Math.hypot(x - 72, (z - 92) * 0.8) < 22 ? 0 : x > 88 || z > 128 ? 0.08 : 0.03;
  // 根元の周囲が急な切岸なら置かない。伐採後の疎林にも同じ足場の条件を使う。
  const y = height(x, z);
  const slope = Math.max(Math.abs(height(x + 1, z) - y), Math.abs(height(x - 1, z) - y),
    Math.abs(height(x, z + 1) - y), Math.abs(height(x, z - 1) - y));
  // 町から見上げる南の山すそ（z -30〜28）は、急な崖の間の岩棚にも林を残す。最初の画面で岩肌と樹冠が交じって見える（10/28 点付け）。
  const foot = z > -30 && x > -36 && x < 96 ? Math.min(1, (z + 30) / 24) : 0;
  if (slope >= 1.2 + foot * 0.6) return 0;
  // 11/15 クラウドす K292：麓の段（z 10〜28・x −40〜75）は鹿垣の前で斬り合う場。ここの濃い林（0.5）が引きの画面で
  //   打って出た斎藤勢と寄せ手（(39,25)・(53,32)・(−23,26)）を樹冠で隠し、兵が見えなかった（wide60 60秒）。z 8〜16 で町の疎林の薄さへ落とす。
  const dan = z > 8 && x > -40 && x < 75 ? 1 - 0.9 * Math.min(1, (z - 8) / 8) : 1;
  if (foot > 0 && slope > 0.35) return (0.18 + 0.32 * foot) * Math.min(1, (1.8 - slope) / 0.5) * dan;
  const edge = Math.max(Math.abs(x) / 108, Math.abs(z + 62) / 100);
  const t = Math.max(0, Math.min(1, (edge - 0.85) / 0.35));
  const density = 0.035 + (1 - inabaRockBand(x, z)) * 0.04 + 0.60 * t * t * (3 - 2 * t);
  return density * Math.min(1, (1.2 - slope) / 0.6) * dan;
}
// K626 11/22 クラウドわ：支度の地形・木・岩で何十万回も呼ばれ、読み込みの一番長い止まり（World の作り）に distToPolyline が上位で出た。
//   全部の道の線分を一度だけ平らな表に置き、今の最短より遠い線分は外接の箱で飛ばす（返す距離は前と同じ）。
let inabaSegs = null;
function inabaPathDistance(x, z) {
  if (!inabaSegs) {
    const a = [];
    for (const pts of INABA_PATHS) for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0], bz = pts[i + 1][1], dx = bx - ax, dz = bz - az;
      a.push(ax, az, dx, dz, dx * dx + dz * dz || 1, Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz));
    }
    inabaSegs = Float64Array.from(a);
  }
  const S = inabaSegs;
  let best = Infinity;
  for (let k = 0; k < S.length; k += 9) {
    const ox = x < S[k + 5] ? S[k + 5] - x : x > S[k + 6] ? x - S[k + 6] : 0;
    const oz = z < S[k + 7] ? S[k + 7] - z : z > S[k + 8] ? z - S[k + 8] : 0;
    if (ox * ox + oz * oz >= best) continue;
    const ax = S[k], az = S[k + 1], dx = S[k + 2], dz = S[k + 3];
    let t = ((x - ax) * dx + (z - az) * dz) / S[k + 4];
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + dx * t - x, pz = az + dz * t - z, d2 = px * px + pz * pz;
    if (d2 < best) best = d2;
  }
  return Math.sqrt(best);
}
function inabaClearing(x, z, pad = 0) {
  // 歩行は実際の曲輪の内側だけ。外接四角形の角は切岸なので、
  // 平場と見なして道幅の制限や曲がり角の案内を外さない。
  // 木や岩を避ける設営用の余白は、従来の広い範囲を保つ。
  return CLEAR_BOUNDS.some((q) => x >= q.x0 - pad && x <= q.x1 + pad && z >= q.z0 - pad && z <= q.z1 + pad
    && (pad > 0 || inPoly(q.poly, x, z)));
}

// 設営時に一度だけ作る。共通地形を替えず、この山の材質に露岩と細い土の道筋を足す。
function buildInabaMountain(...a) { return drainSteps(buildInabaMountainK(...a)); }
function* buildInabaMountainK(rt) {
  const W = rt.world, geo = W.terrain.geometry, pos = geo.attributes.position;
  const high = S.quality === 'high';
  const HON_Y = W.heightAt(HON.x, HON.z);   // 本丸の平場の高さ（山上の崖の岩肌の帯を決める）
  const bands = new Float32Array(pos.count);
  const chert = high ? new Float32Array(pos.count) : null;
  for (let i = 0; i < pos.count; i++) {
    yield 1; const x = pos.getX(i), z = pos.getZ(i);
    // 薄い下地を残し、露岩の斑の外でも急な崖は灰褐色の肌にする。
    bands[i] = z < 28 && z > -170 && Math.abs(x) < 100 && !inabaClearing(x, z) ? 0.15 + inabaRockBand(x, z) * 0.85 : 0;
    if (chert) chert[i] = inabaChertRed(x, z);
  }
  geo.setAttribute('inabaRock', new THREE.BufferAttribute(bands, 1));
  if (chert) geo.setAttribute('inabaChert', new THREE.BufferAttribute(chert, 1));
  // 格子より細い道も残す。一枚の小さな絵に全ての九十九折を描き、毎コマ描き直さない。
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 512;
  yield 1; const ctx = canvas.getContext('2d'), scale = 512 / (W.half * 2);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 512, 512);
  // 道は赤の帯だけに描く（緑＝竪堀の底・青＝竪堀の縁を同じ絵に重ねる。11/15 クラウドか K289）。
  ctx.strokeStyle = '#f00'; ctx.lineCap = ctx.lineJoin = 'round';
  for (const pts of INABA_PATHS) {
    yield 1; ctx.lineWidth = (pts === KARA_TRAIL ? 4.8 : pts === HYAKU ? 1.7 : 2.1) * scale;
    ctx.beginPath();
    pts.forEach(([x, z], i) => { const u = (x + W.half) * scale, v = (W.half - z) * scale; if (i) ctx.lineTo(u, v); else ctx.moveTo(u, v); });
    ctx.stroke();
  }
  ctx.lineWidth = 4.8 * scale; ctx.beginPath();
  for (const [i, x, z] of [[0, 36, 122], [1, 28, 104], [2, 26, 92], [3, 20, 74], [4, 26, 52], [5, 24, 30]]) {
    yield 1; const u = (x + W.half) * scale, v = (W.half - z) * scale;
    if (i) ctx.lineTo(u, v); else ctx.moveTo(u, v);
  }
  ctx.stroke();
  // 11/15 クラウドか K289：竪堀は形だけ掘っても、山肌と同じ林の斑で塗られて遠目に溝と読めなかった（写真 ka_after_east_far）。
  //   底は落ち葉の溜まった湿った黒土の陰（緑）、縁は掘り上げた土の明るい肩（青）を、幅に合わせたぼかしで描く。重ねは足し算。
  ctx.globalCompositeOperation = 'lighter';
  for (const h of INABAYAMA_PLAN.hori) {
    if (h.kind !== 'tatebori') continue;
    const w = h.w ?? 2.6;
    for (const [col, fr] of [['rgba(0,0,255,0.5)', 1.35], ['rgba(0,0,255,0.5)', 1.15], ['rgba(0,255,0,0.34)', 0.85], ['rgba(0,255,0,0.33)', 0.6], ['rgba(0,255,0,0.33)', 0.35]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w * fr * scale; ctx.beginPath();
      h.pts.forEach(([x, z], i) => { const u = (x + W.half) * scale, v = (W.half - z) * scale; if (i) ctx.lineTo(u, v); else ctx.moveTo(u, v); });
      ctx.stroke();
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  yield 1; const trail = new THREE.CanvasTexture(canvas);
  const mat = W.terrain.material, compile = mat.onBeforeCompile, cacheKey = mat.customProgramCacheKey();
  mat.customProgramCacheKey = () => cacheKey + '|inaba-mountain-slope' + (high ? '|chert' : '');
  mat.onBeforeCompile = (sh) => {
    // 共通の高画質の土・濡れ・踏み跡を先に組み、稲葉山の露岩と道筋を重ねる。
    compile(sh);
    for (const name of ['tGrass', 'tDirt', 'tStone', 'tWear', 'uWet']) sh.uniforms[name] = W.groundU[name];
    sh.uniforms.inabaTrail = { value: trail };
    sh.vertexShader = 'attribute float inabaRock;\nvarying float vInabaRock;\n' + sh.vertexShader;
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvInabaRock = inabaRock;');
    sh.fragmentShader = 'uniform sampler2D inabaTrail;\nvarying float vInabaRock;\n' + sh.fragmentShader;
    // 11/15 クラウドか K289：曲輪の平場が共通の白っぽい砂利の一色で、石畳を敷いたように均一に見えた（写真 after_inabayama_otemon）。
    //   山城の削平地は踏み固めたチャートの赤褐の土。大きな斑で土の濃淡・砂利の溜まり・残る下草・踏まれて黒ずんだ筋を分ける。
    //   絵は既にある斑の絵を三回読むだけ（面も描く回数も同じ）。
    sh.fragmentShader = sh.fragmentShader.replace('castleCover = max(floorK, bankK);', `castleCover = max(floorK, bankK);
              float ibFa = texture2D(tMacro, vWP.xz * 0.037 + 0.41).r, ibFb = texture2D(tMacro, vWP.xz * 0.15 + 0.67).r;
              float ibFc = texture2D(tMacro, mat2(0.8, -0.6, 0.6, 0.8) * vWP.xz * 0.011 + 0.23).r;
              vec3 ibFloor = mix(vec3(0.33, 0.255, 0.18), vec3(0.22, 0.17, 0.12), smoothstep(0.35, 0.65, ibFa)) * mix(0.84, 1.12, ibFb);
              ibFloor = mix(ibFloor, vec3(0.46, 0.43, 0.38) * mix(0.88, 1.06, ibFb), smoothstep(0.62, 0.74, ibFc + ibFb * 0.25 - 0.1) * 0.7);
              ibFloor = mix(ibFloor, vec3(0.16, 0.18, 0.085) * mix(0.8, 1.15, ibFb), smoothstep(0.58, 0.7, ibFa * 0.7 + ibFc * 0.5 - 0.1) * (1.0 - trod) * 0.75);
              ibFloor = mix(ibFloor, vec3(0.13, 0.1, 0.075), clamp(trod * 0.5, 0.0, 0.5));
              col = mix(col, ibFloor * castleUntint, floorK * 0.92);`);
    if (high) {
      sh.vertexShader = 'attribute float inabaChert;\nvarying float vInabaChert;\n' + sh.vertexShader;
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvInabaChert = inabaChert;');
      sh.fragmentShader = 'varying float vInabaChert;\n' + sh.fragmentShader;
    }
    sh.fragmentShader = sh.fragmentShader.replace('diffuseColor.rgb *= col;', `
      // 急な崖は橙の長い筋を重ねず、縮尺を合わせた岩肌を見せる。緩い林床には露岩の斑を残す。
      // 11/14 クラウドか K289③：三角の本当の向き（gN）だけで色を分けると、格子の三角ごとに岩・林・草の境が折れ、
      //   東斜面に明るい三角の欠けが並んで見えた。色分けと模様の向きは頂点の法線（ならされた向き）を主にし、三角の向きは三割だけ混ぜる。
      vec3 ibGN = normalize(mix(normalize(vWN), gN * sign(dot(gN, vWN) + 1e-4), 0.3));
      float ibSlope = 1.0 - abs(ibGN.y);
      vec3 ibStone = stone * vec3(0.83, 0.80, 0.75);
      ${high ? 'ibStone = stone * mix(vec3(0.79, 0.80, 0.81), vec3(0.94, 0.68, 0.62), vInabaChert);' : ''}
      float ibRock = max(vInabaRock * smoothstep(0.08, 0.38, ibSlope) * 0.85,
        smoothstep(0.02, 0.14, vInabaRock) * smoothstep(0.18, 0.5, ibSlope));
      // 曲輪の切岸・土塁は本の CG の草の土手を残す（城の地面の効きの分だけ岩肌を引く）
      ibRock *= 1.0 - castleCover;
      // 12/16 クラウドし（重さ・稲葉山 実機 19.0fps・地面の式）：岩・林の斑・割れ目・粒の絵の読み（八回）は、坂（ibSlope 0.08 より上）か道・竪堀の帯の上でしか色に効かない
      //   （どの混ぜも 0.08 以下と帯の外では重みが 0）のに、平らな所でも毎画素読んでいた→その外では読まない（色は同じ・?k1216ib=0 で前）。
      vec3 ibTrailT = texture2D(inabaTrail, (vWP.xz + ${W.half.toFixed(1)}) / ${(W.half * 2).toFixed(1)}).rgb;
      float ibGrain = 0.0, ibCrack = 0.0; vec3 ibLeaf = vec3(0.0);
      if (${typeof location !== 'undefined' && /[?&]k1216ib=0\b/.test(location.search) ? 'true' : 'ibSlope > 0.08 || ibTrailT.r + ibTrailT.g + ibTrailT.b > 0.0'}) {
        // 遠くの崖が一枚の灰の板に見えないよう、チャートの層の筋・岩の濃淡・岩棚の笹の斑を重ねる。
        float ibN = sin(vWP.x * 0.21 + vWP.z * 0.13) * sin(vWP.z * 0.17 - vWP.x * 0.07 + vWP.y * 0.09);
        float ibLayer = smoothstep(0.6, 0.95, abs(sin(vWP.y * 0.8 + vWP.x * 0.11 + ibN * 1.6)));
        ibStone *= mix(0.62, 1.04, macro) * (1.0 - ibLayer * 0.34) * (0.88 + ibN * 0.14);
        // 11/1 夕（稲葉山72：遠い山肌・崖の模様が粗い）：岩に割れ目の網（斑の等高線を細い暗い筋に）と、石一つ分の細かい粒を足す。
        //   崖の面の向きに沿って読む（縦の崖で筋が伸びない）。筋の幅は画素に合わせ、遠くで潰れる所は薄めて灰に濁らせない。
        vec2 ibTan = normalize(vec2(-ibGN.z, ibGN.x) + vec2(1e-4, 0.0));
        vec2 ibCu = mix(vec2(dot(vWP.xz, ibTan), vWP.y), vWP.xz, smoothstep(0.35, 0.8, abs(ibGN.y)));
        float ibC1 = texture2D(tMacro, ibCu * 0.29 + 0.11).r, ibC2 = texture2D(tMacro, mat2(0.6, -0.8, 0.8, 0.6) * ibCu * 0.63 + 0.37).r;
        float ibW1 = fwidth(ibC1) + 0.003, ibW2 = fwidth(ibC2) + 0.003;
        ibCrack = max((1.0 - smoothstep(ibW1 * 0.7, ibW1 * 2.0, abs(ibC1 - 0.5))) * clamp(0.04 / ibW1, 0.0, 1.0),
          (1.0 - smoothstep(ibW2 * 0.7, ibW2 * 2.0, abs(ibC2 - 0.5))) * clamp(0.04 / ibW2, 0.0, 1.0) * 0.65);
        ibGrain = texture2D(tMacro, ibCu * 1.7 + 0.83).r;
        ibStone *= (1.0 - ibCrack * 0.6) * (0.84 + ibGrain * 0.32);
        // 尾根が灰の一枚岩に見えた（10/29 点付け：手本は暗い常緑の林に茶・橙の紅葉が斑に混ざり、岩は所々だけ）。
        // 岩棚の林を広げ、三メートルほどの樹冠ごとに常緑・茶・橙を散らす。急な崖の芯だけ岩肌を残す。
        // 縦に近い崖も林の斑で覆う（10/30 点付け：山が灰の一枚岩）。岩は斑の切れ目と崖の芯の三割ほどにだけ残す。
        float ibScrub = smoothstep(-0.5, 0.1, ibN + macro2 * 0.6 - 0.15) * mix(1.0, 0.82, smoothstep(0.85, 1.0, ibSlope));
        // 縦の崖でも縦の筋にならないよう、高さも含めた立体の升で樹冠を分ける。
        // 10/31：升ごとの乱数（floor と hash）は遠くで画素より細かくなっても均されず、橙と緑の升が市松模様に並んで見えた。
        // 升を使わず、斑の絵（段 mipmap で遠くほどなめらかに均される）を上からと横からの二向きで読み、面の向きで混ぜる。
        float ibTop = texture2D(tMacro, vWP.xz * 0.083 + ibN * 0.05).r + texture2D(tMacro, mat2(0.8, -0.6, 0.6, 0.8) * vWP.xz * 0.21 + 0.53).r;
        float ibSide = texture2D(tMacro, vec2(vWP.x * 0.6 + vWP.z * 0.8, vWP.y) * 0.083 + 0.19).r + texture2D(tMacro, vec2(vWP.z * 0.6 - vWP.x * 0.8, vWP.y) * 0.21 + 0.71).r;
        float ibHash = clamp((mix(ibSide, ibTop, smoothstep(0.35, 0.8, abs(ibGN.y))) - 1.0) * 2.6 + 0.5, 0.0, 1.0);
        // 11/1 点付け（遠い山肌の模様が粗い）：開城は八月で、橙の大きな斑が秋の絵の具の塗り分けに見えた。
        //   夏の赤松と雑木の濃い緑を主にし、樹冠一つ分の細かい明暗（陰の谷間）で林の肌理を作る。茶は松の幹と枯れ枝の筋だけ薄く。
        float ibFine = texture2D(tMacro, ibCu * 0.47 + vec2(0.0, ibN * 0.2)).r;   // 面の向きに沿って読む（縦の崖で縦の筋に伸びない。11/1 夕）
        float ibCrown = smoothstep(0.25, 0.75, ibFine * 0.6 + ibHash * 0.4);
        vec3 ibEver = grass * mix(vec3(0.2, 0.28, 0.17), vec3(0.4, 0.5, 0.31), ibCrown) * (0.86 + ibHash * 0.22);
        ibLeaf = mix(ibEver, dirt * vec3(0.62, 0.5, 0.36), smoothstep(0.72, 0.86, ibHash) * 0.55);
        ibLeaf = mix(ibLeaf, grass * vec3(0.48, 0.52, 0.3), smoothstep(0.9, 0.97, ibHash) * 0.5);
        ibLeaf *= 0.84 + ibGrain * 0.3;   // 葉叢一つ分の細かい明暗（11/1 夕）
        // 急斜面まで葉の色で覆わず、既存の割れ目と岩層を斑の間に出す。
        vec3 ibBare = ibStone;   // 林の斑を掛ける前の岩肌（山上の切岸の芯に使う）
        ibStone = mix(ibStone, ibLeaf, ibScrub * mix(0.92, 0.48, smoothstep(0.22, 0.55, ibSlope)));
        col = mix(col, ibStone, ibRock);
        // 露岩の帯の外の急な山肌（共通の灰の崖肌）にも同じ林の斑を掛け、岩は斑の切れ目にだけ残す。曲輪の平場と緩い坂は変えない。
        col = mix(col, ibLeaf, ibScrub * smoothstep(0.22, 0.42, ibSlope) * (1.0 - castleCover) * (1.0 - ibRock) * 0.9);
        // 11/11 見回り（クラウドふ）：鹿垣・七曲りの切岸が一色の滑らかな芝の板に見えた。伐り払った後の法（岐阜市の整備計画）に寄せ、
        //   草の土手は残したまま笹・低木の斑を四割ほど混ぜ、斑の切れ目に赤土を少し覗かせる（木は足さない＝宙に垂れない）。
        float ibBank = castleCover * smoothstep(0.3, 0.6, ibSlope);
        col = mix(col, ibLeaf * 0.92, ibBank * ibScrub * 0.42);
        col = mix(col, dirt * vec3(0.66, 0.54, 0.42) * (0.8 + ibGrain * 0.3), ibBank * (1.0 - ibScrub) * smoothstep(0.55, 0.8, ibFine) * 0.35);
        // 11/20 クラウド35（kaito_now ③ 稲葉山の城）：本丸・二の丸の下の高い切岸（高さ十五歩ほどの崖）が、縦に筋の伸びた明るい緑の一枚で、
        //   芝の土手のように見えた（山上を西から見た写真）。金華山はチャートの岩山で、山上の曲輪は岩を削って平らにし、縁は岩の崖が露わ
        //   （岐阜市『史跡岐阜城跡保存活用計画』・山上部の発掘で岩盤の削り出しを確認。今も天守の下は灰赤のチャートの岩が出る）。
        //   山上（本丸のまわり四十五歩・標高の上の帯）のほぼ垂直の崖だけ、削った岩肌（割れ目と層の筋）を出し、岩棚の笹は斑で四〜六割残す。平場・緩い坂は変えない。
        float ibSummit = smoothstep(0.5, 0.78, ibSlope) * smoothstep(${(HON_Y - 26).toFixed(1)}, ${(HON_Y - 16).toFixed(1)}, vWP.y)
          * (1.0 - smoothstep(45.0, 70.0, length(vWP.xz - vec2(${(HON.x - 12).toFixed(1)}, ${(HON.z + 10).toFixed(1)}))));
        // 地の岩の色（stone）は山の下の苔むした灰緑で、崖に掛けると緑の泥に見えた。削った崖は灰に赤みのあるチャートの色にし、層・割れ目・粒は同じ模様を使う。
        vec3 ibChert = mix(vec3(0.43, 0.40, 0.37), vec3(0.47, 0.37, 0.33), smoothstep(0.4, 0.7, ibHash)) * mix(0.74, 1.06, macro)
          * (1.0 - ibLayer * 0.32) * (1.0 - ibCrack * 0.6) * (0.82 + ibGrain * 0.3);
        ibChert = mix(ibChert, ibBare, 0.25);
        col = mix(col, ibChert, ibSummit * mix(0.4, 0.88, smoothstep(0.35, 0.65, ibFine + ibHash * 0.25 - 0.1)));
        // 林の斑の切れ目に出る共通の崖肌にも同じ割れ目を入れる（林の上には描かない）。
        col *= 1.0 - ibCrack * 0.45 * smoothstep(0.3, 0.6, ibSlope) * (1.0 - castleCover) * (1.0 - ibScrub * 0.85);
      }
      float ibTrail = ibTrailT.r;
      // 竪堀（緑＝底・青＝縁）。掘り残した通り口（道の帯）には描かない。
      float ibDitch = ibTrailT.g * (1.0 - ibTrail), ibLip = clamp(ibTrailT.b - ibTrailT.g * 1.5, 0.0, 1.0) * (1.0 - ibTrail);
      col = mix(col, dirt * vec3(0.78, 0.66, 0.5) * (0.85 + ibGrain * 0.3), ibLip * 0.55);
      col = mix(col, mix(dirt * vec3(0.36, 0.3, 0.24), ibLeaf * 0.5, 0.35) * (0.8 + ibGrain * 0.3), ibDitch * 0.85);
      // 上から描いた道の帯を縦の切岸へ引き延ばさない。歩ける坂の土色は残す。
      ibTrail *= smoothstep(0.55, 0.72, abs(ibGN.y)) * (1.0 - castleCover * 0.7);
      // 道が白く光る黄色い板に見えた（critic60 八1）。踏み固めた赤土の暗さにし、石と落ち葉の斑を混ぜる。
      col = mix(col, dirt * vec3(0.6, 0.5, 0.4) * (0.78 + ibGrain * 0.36) * (1.0 - ibCrack * 0.25), ibTrail * 0.88);
      diffuseColor.rgb *= col;`);
    // 井口の町から金華山の山頂（比高約300m）が霧で消え、山城の戦なのに城山が画面に無かった（10/28）。
    // 高い所（標高20m〜110m で次第に）の山肌だけ、霧の見通しの外でも霞んだ山影として残す。兵・建物・低い地面の霧は変えない。
    // 町（z>30）から見上げる金華山の南の斜面（z<60・地面から一・五メートルより上）は霧を四割五分まで薄め（10/29：澄んだ秋空の手本に合わせて六割五分から）、チャートの岩肌と林の色を見せる（10/28）。
    // 10/30：町の前の崖は日も空の光もほぼ受けず（地の色を赤に替えても画素がほぼ同じ）、黒い面に霧が掛かった灰の一枚になっていた。
    //   林と岩の地の色を空の照り返しとして足し、斑が読めるようにする（町の前の斜面だけ。毎コマの計算は一行）。
    // 10/30：七十mほど先の崖が四割五分の青灰の霧で一色の岩に見えた（画素 5f6464）。町の前の斜面は二割二分まで薄め、林と岩の斑を見せる。
    // 崖の照り返しだけ補う。歩く道まで明るさを足すと、日なたで白く飛ぶ。
    sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace(
      'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );',
      'fogFactor = min(fogFactor, mix(1.0, 0.5, smoothstep(6.0, 60.0, vWP.y)));\n  fogFactor = min(fogFactor, mix(1.0, 0.22, (1.0 - smoothstep(60.0, 90.0, vWP.z)) * smoothstep(1.5, 10.0, vWP.y)));\n  gl_FragColor.rgb += sqrt(max(diffuseColor.rgb, vec3(0.0))) * 0.22 * smoothstep(0.15, 0.5, 1.0 - abs(gN.y)) * (1.0 - smoothstep(30.0, 70.0, vWP.z)) * smoothstep(4.0, 30.0, vWP.y) * (1.0 - smoothstep(120.0, 220.0, vWP.y));\n  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );'));
  };
  yield 1; mat.addEventListener('dispose', () => trail.dispose());

  // 丸石を増やす代わりに、道の外へ薄い岩の段を集める。割れ目は二枚の隙間で表す。
  // 箱の上面と暗い絵を重ねると黒い板に見える。割れと頂点色を共用する。
  const rockGeo = rockShape(1, true, 1), rp = rockGeo.attributes.position;
  const rocks = new THREE.InstancedMesh(rockGeo,
    new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x302c23, emissiveIntensity: 0.3 }), 160);
  const roots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.13, 1, 5),
    new THREE.MeshLambertMaterial({ map: barkTex('broad'), color: 0x756044 }), 80);
  yield 1; const dummy = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), normal = new THREE.Vector3(), end = new THREE.Vector3(), across = new THREE.Vector3(), color = new THREE.Color(), vertex = new THREE.Vector3();
  const chertRed = high ? new THREE.Color().setRGB(0.94, 0.68, 0.62) : null;
  let nr = 0, nt = 0;
  for (const pts of [ROAD, KARA_TRAIL, HYAKU]) for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], length = Math.hypot(bx - ax, bz - az);
    const dx = (bx - ax) / length, dz = (bz - az) / length;
    for (let d = 3; d < length; d += 7) {
      const side = (i + Math.floor(d / 7)) % 2 ? 1 : -1;
      const x = ax + dx * d - dz * side * 7, z = az + dz * d + dx * side * 7;
      if (z > 24 || z < -145 || inabaClearing(x, z, 2) || inabaPathDistance(x, z) < 5.5) continue;
      if (!inabaRockFooting(W, x, z)) continue;
      const gx = (drawGroundAt(W, x + 1, z) - drawGroundAt(W, x - 1, z)) / 2;
      const gz = (drawGroundAt(W, x, z + 1) - drawGroundAt(W, x, z - 1)) / 2;
      normal.set(-gx, 1, -gz).normalize();
      if (inabaRockBand(x, z) > 0.22 && nr + 2 <= rocks.instanceMatrix.count) {
        dummy.quaternion.setFromUnitVectors(up, normal); dummy.rotateY(0.25 + i * 0.13);
        across.set(1, 0, 0).applyQuaternion(dummy.quaternion);
        for (let split = 0; split < 2; split++) {
          const offset = (split ? 1 : -1) * 1.2, rx = x + across.x * offset, rz = z + across.z * offset;
          if (!inabaRockFooting(W, rx, rz)) continue;
          dummy.position.set(rx, drawGroundAt(W, rx, rz), rz);
          dummy.scale.set(0.9, 0.6 + (i % 3) * 0.12, 1.25 + (Math.floor(d) % 3) * 0.35);
          dummy.updateMatrix();
          // 斜面へ回した岩の下縁を、描く地面へ埋める。設営時だけ測る。
          let buried = dummy.position.y;
          for (let v = 0; v < rp.count; v++) {
            vertex.fromBufferAttribute(rp, v).applyMatrix4(dummy.matrix);
            if (rp.getY(v) > 0.05 && vertex.y > dummy.position.y + 0.05) continue;
            buried = Math.min(buried, drawGroundAt(W, vertex.x, vertex.z) - (vertex.y - dummy.position.y) - 0.08);
          }
          dummy.position.y = buried; dummy.updateMatrix(); rocks.setMatrixAt(nr, dummy.matrix);
          if (high) {
            // 形・材質・岩の数は共用のまま。灰色からくすんだ赤へ、地面と同じ分布で染める。
            color.setRGB(0.79, 0.80, 0.81).lerp(chertRed, inabaChertRed(rx, rz));
            color.multiplyScalar(0.94 + (nr % 3) * 0.06);
          } else color.setHex((nr % 3) === 0 ? 0xc7cfad : (nr % 3) === 1 ? 0xe0d6c8 : 0xc9bfb3);
          rocks.setColorAt(nr++, color);
        }
      }
      // 根は道を塞がず、林床から沢側へ這わせる。上下端を山肌の高さに合わせる。
      if (nt < roots.instanceMatrix.count) {
        const rx = x + dx * 1.7 - dz * side, rz = z + dz * 1.7 + dx * side;
        for (let j = 0; j < 4 && nt < roots.instanceMatrix.count; j++) {
          const sx = x + (rx - x) * j / 4, sz = z + (rz - z) * j / 4;
          const ex = x + (rx - x) * (j + 1) / 4, ez = z + (rz - z) * (j + 1) / 4;
          if (!inabaRootFooting(W, sx, sz, ex, ez)) continue;
          const y = drawGroundAt(W, sx, sz) + 0.025, ry = drawGroundAt(W, ex, ez) + 0.025;
          end.set(ex - sx, ry - y, ez - sz); const len = end.length();
          dummy.position.set((sx + ex) / 2, (y + ry) / 2, (sz + ez) / 2);
          dummy.quaternion.setFromUnitVectors(up, end.normalize()); dummy.scale.set(1, len, 1);
          dummy.updateMatrix(); roots.setMatrixAt(nt++, dummy.matrix);
        }
      }
    }
  }
  rocks.count = nr; roots.count = nt;
  yield 1; for (const mesh of [rocks, roots]) { yield 1; mesh.receiveShadow = true; W.viewCull([mesh], 0); rt.scene.add(mesh); }

  // 伐採跡は低い切り株で示す。位置・本数は推定の演出。道と曲輪には置かない。
  // 形と二つの材質、作業用の行列を全株で共用し、設営後の更新はしない。
  const stumpBark = new THREE.MeshLambertMaterial({ map: barkTex('broad'), color: 0x756044 });
  const stumpCut = new THREE.MeshLambertMaterial({ color: 0x9a8766 });
  const stumps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.34, 1, 7),
    [stumpBark, stumpCut, stumpCut], 48);
  let ns = 0;
  yield 1; for (let i = 0; i < 384 && ns < 48; i++) {
    yield 1; const x = -95 + 190 * ((i * 0.61803398875) % 1), z = -148 + 170 * ((i * 0.41421356237) % 1);
    if (inabaTreeDensity(x, z) > 0.09 || inabaClearing(x, z, 3) || inabaPathDistance(x, z) < 8
      || distToPolyline(x, z, NAGARA) < NAGARA_WIDTH * 1.6) continue;
    const y = drawGroundAt(W, x, z);
    const gx = drawGroundAt(W, x + 0.4, z) - drawGroundAt(W, x - 0.4, z);
    const gz = drawGroundAt(W, x, z + 0.4) - drawGroundAt(W, x, z - 0.4);
    if (Math.hypot(gx, gz) > 0.72) continue;
    const h = 0.70 + (i % 4) * 0.07, r = 0.8 + (i % 3) * 0.15;
    dummy.position.set(x, y + h / 2 - 0.40, z);
    dummy.rotation.set(0, i * 2.4, 0); dummy.scale.set(r, h, r);
    dummy.updateMatrix(); stumps.setMatrixAt(ns++, dummy.matrix);
  }
  stumps.count = ns; stumps.receiveShadow = true;
  yield 1; W.viewCull([stumps], 0); rt.scene.add(stumps);

  // 11/18 クラウドせ（関所1の写真・終わり）：中枢曲輪の下の伐採した斜面が、切り株の他は一面のっぺりした芝の面で、
  //   刈り込んだ芝生の丘に見えた。伐り払った山肌には萌芽の低い雑木と笹・草の株が残る（赤松林の伐採跡）。
  //   その株と藪を斜面に散らす。道の三歩内・曲輪の中・川には置かない（藪は道から六歩より外で、肩越しの画面を塞がない）。
  //   見た目だけ（当たりなし）。形と材質は一度だけ作り、二つの束で描く。位置は推定の演出。
  const tuftGeo = fieldGrassGeo(), bushGeo = new THREE.IcosahedronGeometry(1, 1);
  const NT = MEM_TIGHT ? 420 : 760, NBU = MEM_TIGHT ? 140 : 240;
  const tuftsM = new THREE.InstancedMesh(tuftGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), NT);
  // 11/19 クラウド kaito2（200秒の写真 874×402：坂の藪が逆光でつるりとした黒い楕円に見えた）：色を明るく、陰の面にも葉の緑が少し残るように
  // 11/19 k365-cloud-19（cloud-04・cloud-35：坂の藪がつるりとした暗い楕円の円盤＝小石に見えた）：
  //   林の縁の共通の低木（葉の板の株・world_vegetation.js）の形と材質をそのまま使い回す。無い時だけ前の丸い形。
  let commonBush = null;
  yield 1; W.scene.traverse((o) => { if (!commonBush && o.isInstancedMesh && /bushNight/.test(String(o.material?.customProgramCacheKey?.() || ''))) commonBush = o; });
  const bushM = commonBush ? new THREE.InstancedMesh(commonBush.geometry, commonBush.material, NBU)
    : new THREE.InstancedMesh(bushGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x18200e }), NBU);
  if (commonBush) bushGeo.dispose();
  let nq = 0, nb = 0;
  const tint = new THREE.Color();
  // 11/18 クラウドせ（斜面の写真）：四千二百の試しでは山の斜面に通るのが藪13・草42だけで、斜面はまだ芝の丘に見えた。
  //   試しを二万四千に増やす（足もとの数枚を読むだけで軽い。上限 NT・NBU は替えない）。
  yield 1; for (let i = 0; i < 24000 && (nq < NT || nb < NBU); i++) {
    yield 1; const x = -100 + 200 * ((i * 0.7548776662) % 1), z = -150 + 176 * ((i * 0.5698402910) % 1);
    if (inabaTreeDensity(x, z) > 0.2 || inabaClearing(x, z, 1.5) || distToPolyline(x, z, NAGARA) < NAGARA_WIDTH * 1.4) continue;
    const pd = inabaPathDistance(x, z);
    if (pd < 3) continue;
    const y = drawGroundAt(W, x, z);
    if (y < 6) continue;   // 麓の平地と町は共通の草に任せる   // 麓の平地と町は共通の草に任せる
    const gx = drawGroundAt(W, x + 0.4, z) - drawGroundAt(W, x - 0.4, z), gz = drawGroundAt(W, x, z + 0.4) - drawGroundAt(W, x, z - 0.4);
    if (Math.hypot(gx, gz) > 1.0) continue;   // 切岸の面には付けない
    const r = (i * 0.3819660113) % 1;
    if (pd > 6 && nb < NBU && i % 4 === 0) {
      yield 1; const k = 0.35 + r * 0.5;
      dummy.position.set(x, y + k * 0.18, z);
      dummy.rotation.set((r - 0.5) * 0.3, i * 2.4, 0);
      if (commonBush) { yield 1; dummy.position.y = y - 0.12; dummy.scale.set(k * 1.6, k * 1.15, k * 1.4); } else dummy.scale.set(k * 1.3, k * 0.7, k * 1.1);
      dummy.updateMatrix(); bushM.setMatrixAt(nb, dummy.matrix);
      // 共通の低木の材質では、16進の色は直線の値へ変わって二倍ほど暗くなる（坂の茂みが黒い塊に見えた元）。共通の株と同じ直線の値で塗る。
      if (commonBush) bushM.setColorAt(nb++, r < 0.7 ? tint.setRGB(0.3 + r * 0.1, 0.4 + r * 0.08, 0.24) : tint.setRGB(0.4, 0.4, 0.26));
      else bushM.setColorAt(nb++, tint.setHex(r < 0.3 ? 0x6a8244 : r < 0.7 ? 0x5f783e : 0x7a7c4a));
    } else if (nq < NT) {
      const g = 0.55 + r * 0.6;
      dummy.position.set(x, y - 0.03, z);
      dummy.rotation.set((r - 0.5) * 0.25, i * 1.7, 0); dummy.scale.set(g, g * (0.9 + r * 0.4), g);
      dummy.updateMatrix(); tuftsM.setMatrixAt(nq, dummy.matrix);
      tuftsM.setColorAt(nq++, tint.setHex(r < 0.25 ? 0x8a8058 : r < 0.6 ? 0x6e7a4c : 0x5e6c42));
    }
  }
  tuftsM.count = nq; bushM.count = nb; tuftsM.name = 'inabaSlopeTuft'; bushM.name = 'inabaSlopeBush';
  yield 1; for (const m of [tuftsM, bushM]) {
    yield 1; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere(); m.castShadow = false; m.receiveShadow = true;
    rt.scene.add(m); W.viewCull([m], 0, 110, false);
  }
}

// 共通の操作は平面の距離で選ぶため、別の段や柵越しの火付けはこの戦で除く。
function inabaSignalWorkPoint(rt, point) {
  const p = rt.player.u.pos;
  // 移した火付け口は、本人が立つ床・坂の高さを保つ。地面へ戻すと再び届かなくなる。
  point.y = rt.flags.sigMoved
    ? groundAt(rt.world, point.x, point.z, rt.flags.sig.y)
    : rt.world.heightAt(point.x, point.z);
  if (Math.abs(p.y - point.y) >= 3 || rt.army.wallBetween(p, -1, point)
    || rt.army.terrainBlocks(p, point)) return null;
  return point;
}

// 小屋へ直進すると西の長屋や東の遠侍に入る。外の通り道を人と試験の遊び手で共有する。
function inabaSignalApproach(rt) {
  const F = rt.flags, p = rt.player.u.pos;
  const q = F.sigGuide || (F.sigGuide = { x: 0, y: 0, z: 0 });
  q.x = F.sig.x - (F.sigMoved ? 0 : 4); q.z = F.sig.z;
  if (F.sigMoved) { q.y = groundAt(rt.world, q.x, q.z, F.sig.y); return q; }
  // 11/10（act が入口曲輪 (-25,-78) で四十秒止まり刻限切れ）：下の回り道は本丸の中の物。本丸の外（二十二歩より遠い）では、
  //   真北の崖を指さず、木戸の内から本丸の口までの道（OTE_UP→TOP_ROAD）の次の点を指す
  if (Math.hypot(p.x - HON.x, p.z - HON.z) > 22 && p.z > HON_GATE_OUT.z + 4) {
    const k = nearestWay(rt, p, SIG_WAY), w = SIG_WAY[Math.min(SIG_WAY.length - 1, Math.hypot(SIG_WAY[k][0] - p.x, SIG_WAY[k][1] - p.z) < 4 ? k + 1 : k)];
    q.x = w[0]; q.z = w[1]; q.y = rt.world.heightAt(q.x, q.z); return q;
  }
  // 本丸を細い尾根の平場にした（10/28）ので、長屋の南を回る道は無い。西からは長屋の北を、東からは遠侍の北を回る。
  if (p.z < HON.z - 5 && p.x < HON.x - 3) {
    // 北西の隅（兵糧蔵の裏）からは、蔵と主殿の間の通りを南へ抜ける。蔵の西は細いので通らない。
    if (p.x > HON.x - 9) { q.x = HON.x - 6.5; q.z = HON.z - 1; }
    else if (p.z < HON.z - 10.5) { q.x = HON.x - 6.5; q.z = p.z; }
    else { q.x = HON.x - 17; q.z = HON.z + 1; }
  } else if (p.x < HON.x + 1.5) {
    q.z = HON.z + 3;
    if (p.z > HON.z + 5) q.x = p.x;
  } else if (p.x > HON.x + 7 && p.z < HON.z + 7.5) {
    q.x = HON.x + 6;
    q.z = HON.z + 1;
    if (p.z > HON.z + 1) q.x = p.x;
  }
  q.y = rt.world.heightAt(q.x, q.z);
  return q;
}

// 目印が小屋そのものではなく、建物を避ける途中の道を指す時の案内。
function inabaSignalDetour(rt) {
  const sig = rt.flags.sig;
  if (!sig || rt.flags.sigMoved) return false;
  const q = inabaSignalApproach(rt);
  return Math.hypot(q.x - (sig.x - 4), q.z - sig.z) > 0.5;
}

// 詰まりの補正でも、折れの内側の崖や建物を飛び越えない。
// 射線だけでは低い谷をまたげるため、一歩ずつ地面の傾きも確かめる。
function inabaNudgeClear(rt, u, x, z) {
  const p = u.pos, y = rt.world.heightAt(x, z), to = { x, y, z };
  if (Math.abs(p.y - rt.world.heightAt(p.x, p.z)) > 2
    || rt.army.wallBetween(p, -1, to, false) || rt.army.terrainBlocks(p, to)) return false;
  const distance = Math.hypot(x - p.x, z - p.z), steps = Math.max(1, Math.ceil(distance));
  let last = rt.world.heightAt(p.x, p.z);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, h = rt.world.heightAt(p.x + (x - p.x) * t, p.z + (z - p.z) * t);
    if (!Number.isFinite(h) || Math.abs(h - last) > distance / steps * 0.9 + 0.1) return false;
    last = h;
  }
  return true;
}

// 町・大手から続く時計だけで、登っている最中や合図後の終幕を切らない。
// 登りと本丸にはそれぞれ上限を残す。待つだけで任務達成にはしない。
function inabaPacingWait(rt) {
  const F = rt.flags;
  if (F.ending) return true;
  if (F.dp?.on) return true;   // 15分の構成の段の間は段の側の時間切れに任せる
  if (F.step < 3) return false;
  // 角の間でも前へ登っていれば、残りの寄せを九十秒確保する。
  // 最も進んだ距離だけを控え、往復や待機では延ばさない。
  // 次の区間へは角の通過判定が済んでから進む。登りは八分が上限。
  if (F.step === 3) {
    const trail = F.tsuke ? NANA : KARA_TRAIL;
    const i = Math.min((F.tsuke ? F.nanaNext : F.karaNext) || 0, trail.length - 1);
    const p = rt.player.u.pos;
    // 細道で仲間と守兵を押し返す間も、実際に敵を傷つけていれば寄せを続ける。
    // 構えるだけ・遠い段での戦い・回復後の同じ傷では延ばさない。登り全体の上限は保つ。
    if (F.climbFoes && rt.t >= (F.pacingFightAt || 0)) {
      F.pacingFightAt = rt.t + 1;
      const health = F.pacingEnemyHp || (F.pacingEnemyHp = new WeakMap());
      for (const g of F.climbFoes) if (g) for (const u of g.units) {
        const hp = Math.max(0, u.hp), before = health.get(u);
        if (before == null || hp <= before - 2) {
          health.set(u, hp);
          if (before != null && Math.abs(u.pos.y - p.y) < 3 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 12) F.pacingClimbT = rt.t;
        }
      }
    }
    let walked = 0;
    for (let j = 1; j <= i; j++) {
      const a = trail[j - 1], b = trail[j];
      const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
      if (j < i) { walked += length; continue; }
      const t = Math.max(0, Math.min(1, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (length * length || 1)));
      const x = a[0] + dx * t, z = a[1] + dz * t;
      // 肩は隣の坂と高さを混ぜている。中心線との高低差で、
      // 実際に道を登っている者を足止め扱いにしない。
      if (Math.hypot(p.x - x, p.z - z) <= KARA_SHOULDER - .6
        && Math.abs(p.y - rt.world.heightAt(p.x, p.z)) < 2) walked += length * t;
    }
    if (walked > (F.pacingDistance || 0) + 2) {
      F.pacingDistance = walked; F.pacingClimbT = rt.t;
    }
  }
  if (F.step === 3 && F.tsuke && F.nanaNext > (F.pacingNana || 0)) { F.pacingNana = F.nanaNext; F.pacingClimbT = rt.t; }
  if (F.step === 3 && F.karaNext > (F.pacingCorner || 0)) {
    F.pacingCorner = F.karaNext; F.pacingClimbT = rt.t;
  }
  // 道の中心から少し外れて歩いても、搦手の木戸へ近づいていれば寄せは続く（立ち止まった時だけ打ち切る）。
  if (F.step === 3) {
    const p = rt.player.u.pos, gx = F.tsuke ? OTE.x : -30, gz = F.tsuke ? OTE.z : -118;
    const dg = Math.hypot(p.x - gx, p.z - gz) + Math.abs(p.y - rt.world.heightAt(gx, gz)) * .5;
    if (F.pacingGate == null) F.pacingGate = dg;   // 初めの一回は基準だけ。
    else if (dg < F.pacingGate - 2) { F.pacingGate = dg; F.pacingClimbT = rt.t; }
  }
  // 角で列を待つ間も、藤吉郎の列が登っていれば寄せは続く。
  if (F.step === 3 && F.kino?.order === 'path' && F.kino.pathIdx > (F.pacingKino || 0)) {
    F.pacingKino = F.kino.pathIdx; F.pacingClimbT = rt.t;
  }
  // 11/9 二巡（織田E）：指の操作の bot（act）は七曲り・搦手の細道の折れ（-37,4 など）で角へ寄れず、二分進まず寄せが切れた。
  //   六十秒進まず、次の角の二十五歩内にいる時は、本人と組をその角へ寄せる（列に押されて折れを抜けた事にする）
  //   斬り合いで時計が延びても、同じ角で七十五秒進まなければ寄せる（流し：(-32,-20) で届かない相手を二分突き続けた）
  if (F.step === 3) {
    const k = (F.tsuke ? 'n' : 'k') + ((F.tsuke ? F.nanaNext : F.karaNext) || 0);
    if (F.nudgeKey !== k) { F.nudgeKey = k; F.nudgeKeyT = rt.t; }
  }
  // 待機や斬り合いだけでは先へ移さない。歩こうとして三秒詰まった本人だけを救う。
  if (F.step === 3 && rt.player.u.alive && rt.player.u.hp > 0 && !rt.player.u.dying && !rt.player.u.downed && !rt.retryOpen
    && (rt.player.blockedWalkT || 0) >= 3
    && (rt.t - (F.pacingClimbT || F.stepT) > 60 || rt.t - F.nudgeKeyT > 75) && rt.t >= (F.climbNudgeAt || 0)) {
    const trail = F.tsuke ? NANA : KARA_TRAIL;
    const i = Math.min((F.tsuke ? F.nanaNext : F.karaNext) || 0, trail.length - 1), c = trail[i], pp = rt.player.u.pos;
    if (c && Math.hypot(pp.x - c[0], pp.z - c[1]) < 45 && inabaNudgeClear(rt, rt.player.u, c[0], c[1])) {
      F.nudgeKeyT = rt.t;
      F.climbNudgeAt = rt.t + 30; F.pacingClimbT = rt.t;
      const put = (u, x, z) => { if (!inabaNudgeClear(rt, u, x, z)) return; u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos); };
      put(rt.player.u, c[0], c[1]);
      rt.player.blockedWalkT = 0;
      // 11/18 クラウドわ：act 294秒、組の清蔵・与作が (2,60) から七曲りの口 (-4,47) へ十四歩を一息に飛んだ。組は本人の近くで目に入るので歩いて追わせ、
      //   遠く見えない所の者だけ移す（飛びに数えない）
      for (const q of rt.squadGroups || []) for (const u of q.units) if (u.alive && u.hp > 0 && !u.dying && !u.gone && !u.woundOut) {
        const x = c[0] + (Math.random() - 0.5) * 3, z = c[1] + (Math.random() - 0.5) * 3;
        if (Math.hypot(u.pos.x - x, u.pos.z - z) < 16 || sightPoint(rt, u.pos)) { u.target = null; u.moveTo = { x, z }; u.aiT = 0; continue; }
        u.warpedOnce = true; put(u, x, z);
      }
    }
  }
  // 11/9 お客さんの声：登りの持ち時間が短く、初めての人は七曲りで打ち切られた。上限を十分・止まってから二分に
  // 11/10 MacBook一：七曲りの本物の比高は一分半で登れる長さではなく、折れごとの斬り合いを入れて初めての人は七〜十分かかる。上限を十四分・止まってから二分半に（長さより質）
  // 11/11 クラウドし：本丸の段は一律百五十秒で、act bot が本丸の守りを斬り減らしている最中（傷なし・62突き62当たり）に打ち切られ失敗した。
  //   本丸の守りの残りが減った間は、減った時から六十秒（段の初めから三百秒まで）を認める。止まった時は今まで通り百五十秒で締める
  if (F.step === 4 && !F.sig && F.honGuards) {
    let live = 0;
    for (const g of F.honGuards) if (g && !g.routed) for (const u of g.units || []) if (u.alive && u.hp > 0 && !u.fleeing && !u.woundOut) live++;
    if (F.honLive == null || F.honStepT !== F.stepT) { F.honLive = live; F.honStepT = F.stepT; F.honProgT = F.stepT; }
    else if (live < F.honLive) { F.honLive = live; F.honProgT = rt.t; }
  }
  const honEnd = F.step === 4 && !F.sig && F.honProgT != null ? Math.min(F.stepT + 360, F.honProgT + 120) : 0;   // 11/16 owner-1：本丸で守りが減らない一分で打ち切っていた（734秒の負け）
  const climbEnd = Math.min(F.stepT + 840, Math.max(F.stepT + 480, (F.pacingClimbT || F.stepT) + 150));
  // 守りを退けた直後に時計を切らず、本人が小屋へ歩いて火をつける時間を残す。
  // 火付け口を移した時も四十五秒を確保する。以前の本丸の上限で救済直後に打ち切らない。
  // 近づいた直後に止まった時も、三十秒後の救済を待てるようにする。
  // 最短距離を更新した時だけ延ばし、移設前は百五十秒で必ず区切る。
  const signalEnd = !F.sig ? 0 : F.sigMoved ? F.sigT + 45
    : Math.min(F.sigT + 150, Math.max(F.sigT + 75, (F.sigBestT ?? F.sigT) + 45));
  // 遠い守兵は七十五秒後に退く。そこから火付け口の救済まで三十秒、
  // 本人が火を付けるまで四十五秒を残す。九十秒では救済より先に打ち切られた。
  const end = Math.max(480, F.step === 3 ? climbEnd : Math.max(F.stepT + 360, signalEnd, honEnd)) + (rt.pacingBonus || 0);   // 直前から再開した時の延長（battle_retry.js・1.7.1 と揃える）
  if (rt.t >= end - 40 && !rt.pacingWarned) {
    rt.pacingWarned = true;
    rt.say('組頭', '寄せを続けられるのも、あとわずかじゃ。道の印をたどり、合図の火を急げ', 4);
  }
  // 11/8 critic60：上限を過ぎたら共通の千八十秒を待たずに締める（警告の後に何も起きないまま数分待たせない）
  if (rt.t >= end) rt.pacingForceEnd = true;
  return rt.t < end;
}

// 退く下知では、既に振りかぶった一撃も捨てる。共通の敗走と同じく、背を向けた兵から傷を受けないようにする。
function inabaRetreat(g) {
  g.noRout = false; g.routed = true; g.order = 'flee'; g.focus = null;
  g.holdFire = true; g.fire = false; g.fleeDir = { x: 0, z: -1 };
  for (const u of g.units) if (u.alive) {
    u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.bind = null;
    u.charging = false; u.cheer = 0; u.routIn = 0; u.aiT = 0;
  }
}

// 山道を歩く間は縦列。下り切ってから槍をそろえ、打って出る。
// 12/11 クラウドし 五：入口曲輪・中枢曲輪の段で寄せ手を送る・置き直す道の点。本人の後ろ（一〜八つ前の点）で、見えず、十二m より遠く、本人より十m 内の低さ。無ければ -1
function gateUpSpot(rt, p, kp) {
  const W = rt.world, py = rt.player.u.pos.y;
  for (let k = Math.min(kp - 1, TSUKE_ALL.length - 1); k >= Math.max(0, kp - 8); k--) {
    const q = TSUKE_ALL[k], y = W.heightAt(q[0], q[1]);
    if (Math.hypot(q[0] - p.x, q[1] - p.z) < 12 || py - y > 10 || W.walkable?.(q[0], q[1]) === false) continue;
    if (sightPoint(rt, { x: q[0], y, z: q[1] })) continue;
    return k;
  }
  return -1;
}
function march(g, path, next = 'hold', speed = 2.4) {
  if (gone(g)) return;
  g.order = 'path'; g.path = path; g.pathIdx = 0; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.speed = speed;
  g.onArrive = (q) => { q.anchor = { x: path[path.length - 1][0], z: path[path.length - 1][1] }; q.formation = 'yari'; q.order = next; q.aggro = 12; q.seekRange = 24; };
}

// 裏道の守兵は持ち場と物見の合図で動く。時間だけで全組を主人公へ集めない。
// 共通の足止め救済には味方の列だけを渡し、空の配列も使い回す。
const CLIMB_NO_CHASE = [];

// 小勢と味方の列が実際に槍を交えた時間だけを数える。隊の目標点が
// 進んでいても、兵本人が同じ場所で戦い続ける行き詰まりを残さない。
function inabaClimbClash(rt) {
  const F = rt.flags;
  if (rt.t < (F.climbClashAt || 0)) return;
  F.climbClashAt = rt.t + 1;
  for (const g of F.climbSkirmishes || []) {
    // 腰曲輪で待ち構える守兵も、実際に槍を交えている間は押し合いを数える。
    if (gone(g) || g.morale <= 0 || g.noAI || g.hidden || g.order !== 'attack' && g.order !== 'hold') continue;
    let contact = false;
    for (const u of g.units) {
      const t = u.target;
      if (t?.team !== 0 || !inabaMeleeContact(rt, u, t)) continue;
      contact = true; break;
    }
    // 受けに回った守兵が的を外しても、味方が槍を交えていれば押し合いは続いている。
    if (!contact) for (const u of rt.army.units || []) {
      if (u.team !== 0 || u.target?.group !== g || !inabaMeleeContact(rt, u, u.target)) continue;
      contact = true; break;
    }
    // 自分の槍は兵の自動目標を持たない。本人が振るって応戦した時も数える。
    // 近くで立つだけでは、攻撃していない守兵を時間で退かせない。
    if (!contact && rt.player.u.swing) for (const u of g.units) {
      if (!inabaMeleeContact(rt, rt.player.u, u)) continue;
      contact = true; break;
    }
    if (!contact) continue;
    g.inabaClashFor = (g.inabaClashFor || 0) + 1;
    // 構えて列と押し合う間も前進の猶予を残す。対象の小勢は二十五秒で
    // 崩れるので、待つだけ・離れた戦いで時計を延ばし続けることはない。
    const p = rt.player.u;
    if (p.alive) for (const u of g.units) {
      if (!inabaMeleeContact(rt, u, p) && !inabaMeleeContact(rt, p, u)) continue;
      F.pacingClimbT = rt.t; break;
    }
    if (g.inabaClashFor < 25) continue;
    // 頭が健在な組は士気零でも崩れない。押し返した守兵へ退く下知も出す。
    g.morale = 0; inabaRetreat(g);
  }
}

function inabaMeleeContact(rt, u, t) {
  // 戦闘から外れた兵に狙いが残っても、押し合いや前進の実績にしない。
  return u.alive && u.hp > 0 && !u.dying && !u.downed && !u.gone && !u.woundOut
    && !u.rearWound && !u.evacuatedWound && !u.fleeing && !u.noTarget && !u.isStruct
    && t?.alive && t.hp > 0 && !t.dying && !t.downed && !t.gone && !t.woundOut
    && !t.rearWound && !t.evacuatedWound && !t.fleeing && !t.noTarget && !t.isStruct
    && Math.abs(u.pos.y - t.pos.y) <= 3
    && Math.hypot(u.pos.x - t.pos.x, u.pos.z - t.pos.z) <= Math.max(3, (u.reach || 0) + 1)
    && !rt.army.wallBetween(u.pos, -1, t.pos, (u.wpnKind || u.lookWeapon) === 'spear')
    && !rt.army.terrainBlocks(u.pos, t.pos);
}

// 山道の案内と敵の枠は同じ一人を使う。戦いの判定や兵の動きには使わない。
function inabaClimbGuideEnemy(rt) {
  const F = rt.flags;
  if (F.step !== 3 || F.ending || F.retreatMarked || F.regroup) return null;
  const previous = F.climbGuideEnemy;
  // 再使用する間も、壁の裏へ隠れた相手や別の段へ離れた相手を指し続けない。
  if (F.climbGuideAt > rt.t && inabaFoe(previous) && !previous.offscreen && sightScreenUnit(rt, previous)
    && (inabaMeleeContact(rt, previous, rt.player.u) || inabaMeleeContact(rt, rt.player.u, previous))) return previous;
  F.climbGuideAt = rt.t + .1;
  let best = null, distance = Infinity;
  // 11/13 MB二（見回り：act が七曲りの中の守りの弓一人（道を退く号令 path）に 2 歩差で付いて行き、山を下りて (120,158) まで二百秒追いかけた）：
  //   道を退く組・逃げる者・七曲りの今の角から三十歩より離れた者は、登りの目当てにしない
  const corner = NANA[Math.min(F.nanaNext || 0, NANA.length - 1)];
  for (const group of F.climbFoes || []) {
    if (gone(group) || group.order === 'path' || group.order === 'retreat' || group.order === 'flee' || group.routed) continue;
    for (const enemy of group.units) {
      if (!inabaFoe(enemy) || enemy.offscreen || enemy.fleeing || !sightScreenUnit(rt, enemy) ||
          Math.hypot(enemy.pos.x - corner[0], enemy.pos.z - corner[1]) > 30 ||
          !inabaMeleeContact(rt, enemy, rt.player.u) && !inabaMeleeContact(rt, rt.player.u, enemy)) continue;
      const d = Math.hypot(enemy.pos.x - rt.player.u.pos.x, enemy.pos.z - rt.player.u.pos.z) - (enemy === previous ? 2 : 0);
      if (d < distance) { best = enemy; distance = d; }
    }
  }
  return F.climbGuideEnemy = best;
}


// 射線が通っても、間に谷や道の肩があれば歩いて退けない。
// 半秒ごとの候補選びだけで、実際の歩行判定を短い歩幅でたどる。
function inabaRetreatReachable(rt, q) {
  if (rt.flags.step !== 3) return true;
  const p = rt.player.u.pos, dx = q.x - p.x, dz = q.z - p.z;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.5));
  let x = p.x, z = p.z, y = p.y;
  for (let i = 1; i <= steps; i++) {
    const nx = p.x + dx * i / steps, nz = p.z + dz * i / steps;
    if (!rt.player.canStep(x, z, nx, nz, y)) return false;
    x = nx; z = nz; y = rt.world.heightAt(x, z);
  }
  return Math.abs(y - q.y) < 2;
}

// 退き口へ着いても、声は四秒、太鼓は十秒、その意味を札に残す。
function inabaRetreatCueHeld(rt) {
  const F = rt.flags;
  return F.retreatSignalStep === F.step
    && rt.t - (F.retreatSignalAt ?? -Infinity) < (F.step === 3 || F.retreatByVoice ? 4 : 10);
}
function inabaClearRetreat(rt) {
  const F = rt.flags;
  rt.unmark('retreat'); F.retreatMarked = false;
  F.retreatCueHeld = inabaRetreatCueHeld(rt);
  if (F.retreatCueHeld) rt.objProgress('retreat', F.step === 3
    ? '組頭の小声は退けの下知。声をひそめ、仲間の後ろで列を整えよ'
    : F.retreatByVoice ? '近くの組頭の声は退けの下知。仲間の後ろで隊を整えよ'
      : '仲間の後ろで隊を整えよ');
  else rt.objRemove('retreat');
}

function inabaCanBind(rt) {
  const p = rt.player, u = p.u;
  if (!(u.wounds?.bleed > .0001) || p.treatmentLeft <= 0 || p.treatmentNext > rt.t || p.mounted) return false;
  for (const o of rt.army.units) {
    if (!o.alive || o.team === u.team || o.fleeing || o.noTarget || o.isStruct || o.civ || o.group?.civ) continue;
    if (Math.abs(o.pos.y - u.pos.y) < 3 && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 8
      && !rt.army.wallBetween(u.pos, -1, o.pos)) return false;
  }
  return true;
}

// 半秒に一度だけ周囲を見る。傷が深くなる前に、敵から離れる味方を退き口にする。
function inabaRetreatTick(rt) {
  const F = rt.flags;
  if (rt.t < (F.retreatCheckAt || 0)) return;
  F.retreatCheckAt = rt.t + 0.5;
  if (F.retreatCueHeld && !inabaRetreatCueHeld(rt)) {
    F.retreatCueHeld = false;
    if (!F.retreatMarked) rt.objRemove('retreat');
  }
  const player = rt.player.u, p = player.pos;
  let enemies = 0, ex = 0, ez = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.team !== 1 || u.isStruct || u.noTarget || u.fleeing || u.group?.civ || Math.abs(u.pos.y - p.y) > 5) continue;
    const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    // 別の折れや家の向こうの兵では退かせない。数人が見えるだけで任務を隠さない。
    if (d > Math.max(5, (u.reach || 0) + 1) || rt.army.wallBetween(u.pos, -1, p, (u.wpnKind || u.lookWeapon) === 'spear') || rt.army.terrainBlocks(u.pos, p)) continue;
    enemies++; ex += u.pos.x - p.x; ez += u.pos.z - p.z;
  }
  // 槍を交えるだけで下知を隠さない。囲まれて傷が増えた時か、深手の時に退かせる。
  const danger = (enemies >= 3 && player.hp < player.maxHp * 0.75)
    || (enemies > 0 && player.hp < player.maxHp * 0.4);
  if (F.retreatMarked && Math.hypot(p.x - F.retreatPoint.x, p.z - F.retreatPoint.z) < 2.5
    && Math.abs(p.y - F.retreatPoint.y) < 2) {
    inabaClearRetreat(rt);
    F.retreatRestUntil = rt.t + 8;
  }
  if (F.retreatMarked && (F.retreatStep !== F.step || !F.retreatUnit?.alive || (!danger && rt.t - F.retreatDangerAt >= 8))) {
    inabaClearRetreat(rt);
  }
  if (!danger || F.step < 1 || rt.t < (F.retreatRestUntil || 0)) return;
  F.retreatDangerAt = rt.t;
  // 印は兵の現在位置を追わない。歩いて届く安全な退き口を保つ。
  if (F.retreatMarked) {
    const q = F.retreatPoint;
    let safe = inabaRetreatReachable(rt, q) && Math.hypot(F.retreatUnit.pos.x - q.x, F.retreatUnit.pos.z - q.z) < 8
      && !rt.army.wallBetween(p, -1, q) && !rt.army.terrainBlocks(p, q);
    for (const u of rt.army.units) {
      if (u.alive && u.team === 1 && !u.isStruct && !u.noTarget && !u.fleeing && !u.group?.civ
        && Math.abs(u.pos.y - q.y) < 5 && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 6) { safe = false; break; }
    }
    if (safe) return;
    inabaClearRetreat(rt);
  }
  const length = Math.hypot(ex, ez) || 1;
  let best = null, score = Infinity;
  for (const u of rt.army.units) {
    if (!u.alive || u.team !== 0 || u === player || u.isStruct || u.dying || u.gone || u.noTarget
      || u.fleeing || u.woundOut || u.evacuatedWound || u.rearWound || u.downed || u.pinT > rt.army.time
      || u.naka || Math.abs(u.pos.y - p.y) > 4) continue;
    const dx = u.pos.x - p.x, dz = u.pos.z - p.z, d = Math.hypot(dx, dz);
    if (d < 4 || d > 28 || d >= score) continue;
    // 敵へ進む仲間は選ばない。近い敵から六歩以上離れた味方を指す。
    if ((dx * ex + dz * ez) / length > 1) continue;
    // 別の折れの仲間へ崖を横切らせない。退き口は歩いて届く所に限る。
    if (!inabaRetreatReachable(rt, u.pos) || rt.army.wallBetween(p, -1, u.pos) || rt.army.terrainBlocks(p, u.pos)) continue;
    let safe = true;
    for (const v of rt.army.units) {
      if (v.alive && v.team === 1 && !v.isStruct && !v.noTarget && !v.fleeing && !v.group?.civ
        && Math.abs(v.pos.y - u.pos.y) < 5 && Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z) < 6) { safe = false; break; }
    }
    if (safe && d < score) { best = u; score = d; }
  }
  if (!best) {
    if (F.retreatMarked) { inabaClearRetreat(rt); }
    if (!F.retreatNoWayAdvice) {
      F.retreatNoWayAdvice = true;
    }
    return;
  }
  F.retreatUnit = best;
  const q = F.retreatPoint;
  q.x = best.pos.x - ex / length * 2; q.z = best.pos.z - ez / length * 2;
  q.y = rt.world.heightAt(q.x, q.z);
  let clear = true;
  for (const u of rt.army.units) {
    if (u.alive && u.team === 1 && !u.isStruct && !u.noTarget && !u.fleeing && !u.group?.civ
      && Math.abs(u.pos.y - q.y) < 5 && Math.hypot(u.pos.x - q.x, u.pos.z - q.z) < 6) { clear = false; break; }
  }
  // 仲間のすぐ後ろに壁や崖があれば、その足場を退き口にする。
  if (!clear || !inabaRetreatReachable(rt, q) || rt.army.wallBetween(p, -1, q) || rt.army.terrainBlocks(p, q)) {
    q.x = best.pos.x; q.y = best.pos.y; q.z = best.pos.z;
  }
  if (!F.retreatMarked) {
    F.retreatMarked = true; F.retreatStep = F.step;
    rt.marker('retreat', F.retreatPosition, '退き口・味方の後ろへ', { guideAlways: true, guideArea: 'retreat', guideRadius: 2.5, guideAlly: () => F.retreatUnit });
    rt.obj('retreat', '敵が寄った。退き口から味方の後ろへ下がれ', 'order', true);
    // 退き口を選び直しても、鳴っている合図の説明を消さない。裏道は常に小声で伝える。
    rt.objProgress('retreat', F.step === 3
      ? '静かに退き口の印へ下がれ。敵を離し、列へ戻れ'
      : F.retreatStep === F.retreatSignalStep && rt.t - F.retreatSignalAt < 10
        ? F.retreatByVoice ? '近くの組頭の声は退けの下知。退き口から味方の後ろへ下がれ'
          : '味方の後ろへ下がれ'
        : '囲まれる前に、仲間の後ろへ。離れたら元の任務へ戻れ');
    // 組の後ろから退き太鼓。退き口の選び直しで連打せず、裏道では声だけにする。
    if ((F.retreatSignalAt ?? -99) + 30 <= rt.t) {
      F.retreatSignalAt = rt.t;
      F.retreatSignalStep = F.step;
      // 退き太鼓は八秒ほど続く。次の懸かりや鬨の返しにも重ならないよう、
      // 町の初動・城兵の新手が出るまで・斉射の余韻・本丸の両手の鬨の間は組頭の声で退かせる。
      F.retreatByVoice = F.step === 1 && rt.t - F.stepT < 18
        || F.step === 2 && (F.karaWaiting || !F.ote2.sent
          || rt.t < (F.oteReadyUntil ?? -Infinity)
          || rt.t < (F.oteSignalT ?? -Infinity) + KAKARI_SOUND_SECONDS + 0.5
          || F.oteWarned && rt.t < F.oteWarnT + KAKARI_SOUND_SECONDS + 0.5
          || rt.t < (F.oteShoutT ?? -Infinity) + 6
          || rt.t < (F.ote2ShoutT ?? -Infinity) + 6
          || rt.t < (F.oteReplyT ?? -Infinity) + 6
          || rt.t < (F.oteVolleyUntil ?? -Infinity) + 0.5)
        || F.step === 4 && rt.t - F.honCallT < KAKARI_SOUND_SECONDS + 12;
      if (F.step === 3) {
        rt.army.play('jinchuWhisper', best.pos, 0.7);
        rt.objProgress('retreat', '静かに退き口の印へ下がれ。敵を離し、列へ戻れ');
        rt.say('組頭', '囲まれるぞ。静かに退き口の印へ下がれ', 3.5);
      } else if (F.retreatByVoice) {
        // 鬨の声では懸かれと紛らわしい。組頭一人の退けの声で伝える。
        rt.army.play('retreatOrder', best.pos, 0.7);
        const afterVolley = F.step === 2 && rt.t < (F.oteVolleyUntil ?? -Infinity) + 0.5;
        rt.objProgress('retreat', (afterVolley ? '斉射は味方。' : '') + '退き口から味方の後ろへ下がれ');
        rt.say('組頭', (afterVolley ? '今の斉射は味方じゃ。' : '囲まれるぞ！　') + '退き口から味方の後ろへ下がれ！', 3.5);
      } else {
        rt.army.playFar('sig_nobiki', best.pos, 0.7);
        rt.objProgress('retreat', '味方の後ろへ下がれ');
        rt.say('組頭', '退け！　退き口の印へ下がれ', 3.5);
      }
      F.retreatAdvice = true;
    }
  }
  if (!F.retreatAdvice) {
    F.retreatAdvice = true;
  }
}

// 自分の歩きだけでなく、兵や柵からの押し戻しにも同じ道幅を使う。
// 先に距離を控える。高さの見本は次の呼び出しでも同じ入れ物を使う。
function karaPushBlocked(x0, z0, x, z, y) {
  // 付け入り（七曲りを登る）の間は裏道を使わない。七曲りは裏道の下の折れと交わるので、ここで止めると交わる所で足が止まる（11/4）
  if (INABA_TSUKE.on || y <= 20 || z >= 28 || inabaClearing(x, z)) return false;
  const sample = karaSample(x0, z0), before = sample.d;
  if (before >= KARA_BLEND || Math.abs(y - sample.y) >= 6) return false;
  const after = karaSample(x, z).d;
  return after > KARA_SHOULDER - 0.6 && after > before + 0.0001;
}

function guardKaraPush(rt, move) {
  return function (u, dt) {
    if (rt.flags.step === 0 && u === rt.flags.kinoU) return;
    const x = u.pos.x, z = u.pos.z;
    const result = move.call(this, u, dt);
    if ((u.pos.x !== x || u.pos.z !== z) && rt.flags.step === 3 && !INABA_TSUKE.on && u.alive && !u.isStruct && !u.naka && !u.climb && !u.fall
      && karaPushBlocked(x, z, u.pos.x, u.pos.z, u.pos.y)) {
      u.pos.x = x; u.pos.z = z;
    }
    return result;
  };
}

// 共通の台詞と視点を、この戦の間だけ差し替える。次の戦へ持ち越さない。
function installInabaPresentation(rt) {
  const F = rt.flags, player = rt.player, hud = rt.hud;
  const W = rt.world;
  const addFire = W.addFire;
  F.townFlameMaterials = new Map();
  W.addFire = function (x, z, options) {
    const fire = addFire.call(this, x, z, options);
    townFlame(rt, fire);
    // K1756-74（b2）：町の炎は材質ごとの束で描く（一軒の火を足しても描く回数が増えない）。?k1756b2=0 で前
    if (K1756B && !fire.torch) this.batchFireFlames(fire.flame, fire.inner);
    return fire;
  };
  // 急坂の肩から外へ歩き続けない。押し合い後の一歩も同じ判定を使う。
  // 平場・町は従来どおり。肩を外れた者は道へ戻る向きを通す。
  const canStep = player.canStep;
  player.canStep = function (x0, z0, x, z, y) {
    if (karaPushBlocked(x0, z0, x, z, y)) return false;
    // 道の印の幅に切岸が入っても、急な山肌まで歩ける道としない。
    // 設営した階段と曲輪は残し、進む先の実際の地面で上りを確かめる。
    if (z < 28 && !this.u.naka && !inabaClearing(x, z) && rampAt(x, z, y) == null) {
      const dx = x - x0, dz = z - z0, d = Math.hypot(dx, dz), h = W.heightAt(x, z);
      if (h - y > 0.91) return false;
      if (d > 1e-6 && W.heightAt(x + dx / d * 1.2, z + dz / d * 1.2) - h > W.def.climbTan * 1.2) return false;
    }
    return canStep.call(this, x0, z0, x, z, y);
  };
  // 合流するまでは歩きも押し戻しも止め、本人の位置を保つ。
  const steer = rt.army.steer;
  rt.army.steer = function (u, dt, want, speed, face) {
    if (F.step === 0 && u === F.kinoU) {
      u.mv.x = u.mv.z = u.push.x = u.push.z = u.vel.x = u.vel.z = u.moving = 0;
      return;
    }
    return steer.call(this, u, dt, want, speed, face);
  };
  rt.army.bodies = guardKaraPush(rt, rt.army.bodies);
  rt.army.collide = guardKaraPush(rt, rt.army.collide);
  // 矢の危険が去ったら警告を畳み、共通の退避先と同じ呼び方にする。
  const onArrowRain = rt.army.hooks.onArrowRain;
  rt.army.hooks.onArrowRain = (v, under) => {
    if (!under || rt.t < 5 || rt.over || rt.ended || !player.u.alive) return;
    hud.notices.push('矢が来る！', 110, Math.max(.5, v.T - v.t + .6), 'warn',
      () => !rt.over && !rt.ended && player.u.alive && v.t < v.T + .6 &&
        Math.hypot(player.u.pos.x - v.x, player.u.pos.z - v.z) < v.r + 1);
  };
  const nearAllyVisit = player.nearAllyVisit;
  player.nearAllyVisit = (u) => {
    nearAllyVisit(u);
    const camera = player.nearAllyCam;
    if (!camera || u === player.u || !u.alive || !u.mounted || u.team !== player.u.team) return;
    // 馬腹や騎手の中へ視点が入った時は、透けた顔を重ねず描く間だけ避ける。
    const dx = u.pos.x - camera.position.x, dz = u.pos.z - camera.position.z;
    if (dx * dx + dz * dz > 1.7 * 1.7 || camera.position.y < u.pos.y - 0.2 || camera.position.y > u.pos.y + 4) return;
    player.hideNearFlag(u.mesh); player.hideNearFlag(u.human?.root);
    player.hideNearFlag(u.horse); player.hideNearFlag(u.wpn);
  };
  // 足場を透かすと地面の向こうの空が出る。この戦の地面だけを不透明に保つ。
  W.terrain.material.userData.camNearSolid = true;
  // 案内と視点にも、兵が使う家の角を回る道を渡す。当たりや兵の動きは変えない。
  W.def.guideWay = (u, goal) => townWay(rt.army, u, goal);
  const cameraMeasure = {};
  // 葉は共通の林の材質のまま。この山だけ光りを足して影を消すと、葉が平たい板の絵に見えた（10/29）。
  // 共通の煙を使う。専用の丸い透かしで上書きすると、連番のちぎれ・陰影・火の照り返しが消える。
  // 粒ごとの幅の散らしも共通側にまとめ、同じ材質と粒数で町の火を描く。
  W.buildSmokeColumns();
  F.retreatPoint = { x: 0, y: 0, z: 0 };
  F.retreatPosition = () => F.retreatMarked ? F.retreatPoint : null;
  const say = rt.say, bark = rt.bark, updateCamera = player.updateCamera, dispose = rt.dispose;
  const hudTaskRepeats = hud.taskRepeats;
  // 使番が町の下知を持って山へ遅れて着いても、済んだ火付けへ戻さない。
  // 待ち列へ入れる時だけでなく、表示直前と表示中にも同じ判定を使う。
  hud.taskRepeats = function (who, text) {
    if ((F.step > 0 || F.joinedKino) && /藤吉郎の旗で話を聞こう|まず、わしの旗へ集まれ|わしの旗へ来い。町へ出る前/.test(text)) return true;
    if (F.step >= 2 && /印の家|井口の町の家|家に火を放つ|火付けの足軽を守れ|火付けじゃ|家の脇の敵|火は付いた。印の守兵|わしの旗で新手を迎えよ/.test(text)) return true;
    // 火付け中に予約した残り軒数も、三軒焼いた後には読ませない。
    if (F.step === 1 && F.lit >= NEED && /次は印の家|あと(?:一|\d+)軒じゃ|印の家で|井口の町の家へ|家に火を放つ/.test(text)) return true;
    // 信長の護衛も、火付けが済んだら残る守兵への案内に切り替える。
    if (F.step === 1 && F.lit >= NEED && /火付けの足軽を守れ/.test(text)) return true;
    // 新手が着いた後に、待ち列の古い集合命令へ戻さない。
    if (F.step >= 2 || F.step === 1 && F.townTarget && !gone(F.townTarget)) {
      if (/近くの敵は去った。わしの旗で新手を迎えよ/.test(text)) return true;
    }
    if (F.step === 1 && F.townWaiting && /火は付いた。(?:家の脇の敵も|印の守兵を)/.test(text)) return true;
    // 待つ声が遅れて届いても、出発済みの敵を待たせない。
    if (F.step === 2) {
      if ((rt.t - F.stepT >= 16 || gone(F.ote)) && /敵はまだ坂の上じゃ/.test(text)) return true;
      if (F.ote2.sent && /次は新手が来る。仲間と並べ/.test(text)) return true;
    }
    // 迎撃が終わった後は、遅れた敵の出撃の声でも麓へ呼び戻さない。
    if (F.step >= 3 && /坂の上から(?:敵が来るぞ|新手じゃ)|町を焼いた織田の者ども|崩れてから突け|敵はまだ坂の上じゃ/.test(text)) return true;
    if (F.step >= 3 && /鹿垣の旗へ集まれ|鹿垣の中で引きつけよ|鹿垣の中で待ち構えよ|仲間と並んで新手に備えよ|鹿垣を破らせるな|ここで仲間と並べ|鉄砲は引きつけてから|鹿垣の内で備えよ|新手が来る。仲間と並べ/.test(text)) return true;
    // 本丸に入った後は、列の後ろへ遅れて届いた物見・伏兵の声へ戻さない。
    if (F.step >= 4 && /道の印をたど|山の裏へ回る|裏道を登れ|木戸の守りじゃ|木戸の守りは退いた|先頭が木戸に着いた|仲間と槍をそろえよ|物見櫓じゃ|物見じゃ|先頭に物見が出た|先頭が岩場に着いた|木戸の先が本丸の裏じゃ|岩陰に伏兵じゃ|先頭が伏兵に会った/.test(text)) return true;
    // 登りの途中でも、すでに退いた相手へ引き返させない。
    if (F.step === 3) {
      if (gone(F.scout) && /物見じゃ|先頭に物見が出た/.test(text)) return true;
      if (gone(F.ambush) && gone(F.ambushGun) && /岩陰に伏兵じゃ|先頭が伏兵に会った/.test(text)) return true;
      if (gone(F.towerArchers) && /物見櫓じゃ/.test(text)) return true;
    }
    // 木戸の守りが退いた後は、遅れて届いた交戦の声で足を止めさせない。
    if (F.guardCleared && /木戸の守りじゃ|先頭が木戸に着いた|仲間と槍をそろえよ/.test(text)) return true;
    if (!inabaWoodGateWait(rt) && /木戸前で列をそろえよ/.test(text)) return true;
    if (F.sig && /印の守兵を(?:仲間と)?(?:退けよ|追い払え)|城主は追うな。仲間と印の守兵/.test(text)) return true;
    // 小屋へ着いた後に、遅れた声で建物の外へ引き返させない。
    if (F.sig && !inabaSignalDetour(rt) && /建物の外の道を回れ|建物の外を回って小屋へ行け/.test(text)) return true;
    // 火付け口から離れた時は、今の印をたどる案内を優先する。
    if (F.sig && inabaSignalDetour(rt) && /小屋の手前へ寄れ|小屋の手前の印じゃ|小屋の手前の印へ/.test(text)) return true;
    // 竹束を置いた直後に、予約済みの下知で同じ操作へ戻さない。
    if (!F.carry && /まず竹束を置け|竹束を置いて手を空けよ|竹束を置け。それから|まず[「『]?竹束を据え/.test(text)) return true;
    // 火付けを済ませたら、建物を回る案内や長押しの下知も終える。
    if (F.ending && /小屋の手前|合図の火じゃ|合図を送れ|小屋に火を付け|小屋の印へ戻り|建物の外の道|小屋へ行け|竹束を置|竹束を据え/.test(text)) return true;
    // 歩数は今の位置から任務札で出す。使番の遅れた声で古い距離を重ねない。
    if (F.step === 3 && /(?:道の印|次の曲がり角)へ\s*あと\s*\d+歩/.test(text)) return true;
    return hudTaskRepeats.call(this, who, text);
  };
  const clean = (text) => {
    text = text.replace(/([左右])手から味方が来るぞ[！!]?/g, '$1手から味方の加勢じゃ');
    return /討死|討ち死|討たれ|戦死/.test(text) ? text.replace(/佐久間信盛/g, '味方の組頭') : text;
  };
  const pass = (text) => {
    if (!/使番が.*本陣へ走った/.test(text)) return true;
    if (rt.t < (F.honjinRunnerAt ?? -Infinity) + 30) return false;
    F.honjinRunnerAt = rt.t; return true;
  };
  rt.say = function (who, text, dur) { text = clean(String(text)); if (pass(text)) return say.call(this, who, text, dur); };
  rt.bark = function (text, warn) { text = clean(String(text)); if (pass(text)) return bark.call(this, text, warn); };
  const style = document.createElement('style');
  hud.root.classList.add('inaba-notices');
  style.textContent = '#hud #subtitle, #hud #subtitle span, #hud #subtitle em, #hud #subtitle i { font-style: normal; }'
    // 小地図の左に余白を空け、任務と台詞を重ねない。
    + '@media(min-width:1000px) and (min-height:501px){html body #hud.inaba-notices.mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)), html body #hud.inaba-notices #battle-notices:not(.choosing){left:auto !important; right:208px !important; top:20px !important; width:304px !important;} html body #hud.inaba-notices #battle-notices:not(.choosing) > :is(#objectives:not(.expand),#battle-message){position:relative !important; inset:auto !important; transform:none !important; width:100% !important; max-width:100% !important; height:auto !important; flex:0 0 auto; min-width:0;}}'
    // 共通の台詞の表示指定より優先して、隠した札を畳む。空の黒帯を残さない。
    + 'html body #hud.inaba-notices #battle-notices #battle-message > div#subtitle:is([hidden],.notice-muted){display:none !important;}'
    // 携帯横画面でも札の幅は三分の一以内。台詞は折り返し、任務の下端で切らない。
    + '@media(max-height:500px){html body #hud #battle-notices:not(.choosing){top:60px !important; width:min(280px,32vw) !important; max-height:calc(100% - 124px) !important;} html body #hud #battle-notices #battle-message > :is(#subtitle,.battle-notice){font-size:max(15px,calc(15px * var(--text-scale,1))) !important; line-height:1.6 !important; white-space:normal; overflow:visible; max-height:none !important;} html body #hud:has(#battle-message:not([hidden]) #subtitle:not(:empty)) #crosshair{visibility:hidden;} }'
    // 火の印へ足元から引く長い白い線と矢じりは出さず、画面外の向きの矢印も小さくする（10/29「大きな白い矢印」）。行き先はピンと炎の印で示す。
    + '#hud.inaba-notices #mission-target-lines :is(.target-link,.target-outline){display:none;} #hud.inaba-notices #mission-goal .goal-edge{scale:.6;}'
    + '#hud #vignette.dying, #hud.inaba-down #vignette { backdrop-filter:none; -webkit-backdrop-filter:none; mask-image:none; -webkit-mask-image:none; animation:none; background:rgba(12,10,8,.18); box-shadow:inset 0 0 170px rgba(0,0,0,.65); }';
  // 横持ちでも下知の札に高さを与える。読む部分だけ送り、出陣の釦は残す。
  // 手ほどきも任務札の中に入る。本文の高さを確保し、下の操作文を切らない。
  style.textContent += '@media(max-height:500px){html body #hud #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list{max-height:none !important; overflow:visible !important;} html body #hud #battle-notices #objectives > #tutorial.coach:not([hidden]):not(.notice-muted){height:auto !important; min-height:min-content; max-height:none !important; overflow:visible !important; flex-shrink:0;} html body #hud #battle-notices #tutorial.coach :is(.what,.how){white-space:normal; max-height:none !important; overflow:visible !important;}}';
  style.textContent += '#hud #intro[data-battle="inabayama"] > .card.card {display:flex; flex-direction:column; min-height:0;}'
    // 出陣前の説明を、戦場の名前札と行き先の印で覆わない。
    + '#hud.inaba-notices:has(#intro[data-battle="inabayama"]:not([hidden])) :is(#markers,#foe-marks,#squad-marks,#field-signs,#mission-goal,#mission-target-lines){visibility:hidden !important;}'
    + '#hud #intro[data-battle="inabayama"] .intro-reading {flex:1 1 auto; min-height:0; overflow-y:auto; touch-action:pan-y; overscroll-behavior:contain; padding-bottom:12px;}'
    + '#hud #intro[data-battle="inabayama"] #intro-go {flex:0 0 auto; margin-top:8px;}'
    // 高い画面では人物紹介まで読める高さを使い、名の途中で切れた細い帯を残さない。
    + '@media(min-height:501px){html body #hud #intro[data-battle="inabayama"] > .card.card {width:min(560px,calc(100vw - 32px)); height:min(680px,calc(100dvh - 32px)); max-height:calc(100dvh - 32px) !important;}}'
    + '@media(max-height:500px){html body #hud #intro[data-battle="inabayama"] > .card.card {width:min(560px,calc(100vw - 32px)); height:calc(100dvh - 32px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px)); max-height:calc(100dvh - 32px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px)) !important;} html body #hud #intro[data-battle="inabayama"] .ttl {font-size:max(24px,calc(24px * var(--text-scale,1))); line-height:1.4;}}';
  hud.root.appendChild(style);
  const look = new THREE.Vector3(), safe = new THREE.Vector3(), forward = new THREE.Vector3();
  const candidate = new THREE.Vector3(), body = new THREE.Vector3(), foeBody = new THREE.Vector3(), downOrigin = new THREE.Vector3();
  const viewProbe = new THREE.Vector3();
  const clearFallFog = () => {
    // 霧の小数部は雲の影に使う。見通しだけ広げ、谷底の形を残す。
    const fog = W.scene.fog;
    fog.far = Math.max(280, Math.floor(fog.far)) + fog.far % 1;
  };
  // 両端が地上でも、間に細い切岸があれば胸は見えない。
  // 建物の線判定には山肌が含まれないため、描く面も途中まで調べる。
  const groundClear = (position) => {
    const dx = position.x - body.x, dy = position.y - body.y, dz = position.z - body.z;
    const n = Math.min(48, Math.max(2, Math.ceil(Math.hypot(dx, dy, dz) / 0.3)));
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = body.x + dx * t, z = body.z + dz * t;
      if (body.y + dy * t < Math.max(W.heightAt(x, z), drawGroundAt(W, x, z)) + 0.18) return false;
    }
    return true;
  };
  // 地面すれすれの視点は横画面を土で埋める。体まで見通せる位置へ戻す。
  // 候補と見本は使い回し、近い山肌に遮られた時だけ調べる。
  const clearMountainView = (camera) => {
    body.copy(player.u.pos); body.y += 1.2;
    const ground = drawGroundAt(W, camera.position.x, camera.position.z);
    // 視点が地上にあっても、持ち上げた後の角度制限で体が画面外へ
    // 出ることがある。最後の向きで胸が見えるかも確かめる。
    const thirdPerson = player.fpK < 0.5 && player.u.alive;
    camera.updateMatrixWorld();
    viewProbe.copy(body).project(camera);
    const bodyVisible = !thirdPerson || (Math.abs(viewProbe.x) < 0.8 && Math.abs(viewProbe.y) < 0.75
      && viewProbe.z > -1 && viewProbe.z < 1 && camera.position.distanceToSquared(body) > 1);
    // 胸が見えていても、すぐ前の山肌で画面が埋まる向きは選び直す。
    camera.getWorldDirection(forward);
    const frontX = camera.position.x + forward.x * 3, frontZ = camera.position.z + forward.z * 3;
    const frontClear = camera.position.y + forward.y * 3 > drawGroundAt(W, frontX, frontZ) + 0.3;
    // 固定視点も、目の前が切岸なら空いた肩へ寄せる。
    if (player.camFixed && frontClear && camera.position.y - ground >= 0.65 && groundClear(camera.position) && !player.camInSolid?.(camera.position)) return;
    const distance = Math.hypot(camera.position.x - body.x, camera.position.z - body.z);
    // 胸が画面内でも、ほぼ頭上からなら屋根の裏や崖の底を見下ろしてしまう。
    const shoulderView = !thirdPerson || camera.position.y - body.y <= Math.max(0.2, distance * 0.7);
    if (bodyVisible && frontClear && shoulderView && camera.position.y - ground >= 0.8
      && groundClear(camera.position) && player.camBlockHit(body, camera.position) === null && !player.camInSolid?.(camera.position)) return;
    const yaw = player.yaw;
    let found = false;
    for (let i = 0; i < 16; i++) {
      const side = i % 8;
      const angle = yaw + (side % 2 ? 1 : -1) * Math.ceil(side / 2) * Math.PI / 4;
      // 高く上げる代わりに胸へ寄せる。狭い折れで真下を向く視点にしない。
      const distance = i < 8 ? 3 : 1.4;
      // 近くへ寄せた時は高さも下げる。高さだけを残すと、最後に
      // 下向きを抑えた際に主人公が画面の下へ消える。
      candidate.set(body.x - Math.sin(angle) * distance, body.y + distance * 0.35,
        body.z - Math.cos(angle) * distance);
      let clear = true;
      for (let j = 0; j < 5; j++) {
        const x = candidate.x + (j === 1 ? 0.7 : j === 2 ? -0.7 : 0);
        const z = candidate.z + (j === 3 ? 0.7 : j === 4 ? -0.7 : 0);
        if (candidate.y < Math.max(W.heightAt(x, z), drawGroundAt(W, x, z)) + 0.8) { clear = false; break; }
      }
      if (!clear || !groundClear(candidate) || player.camBlockHit(body, candidate) !== null || player.camInSolid?.(candidate)) continue;   // 11/18 K168 クラウド kaito2：家の当たりの四角の内（町家の中）の候補は取らない
      // 位置だけ空いていても、保つ視線の正面が山なら別の肩を選ぶ。
      // 通常の三人称は胸へ、固定視点と一人称は元の向きへ見通す。
      look.copy(thirdPerson && !player.camFixed ? body : candidate);
      if (thirdPerson && !player.camFixed) look.sub(candidate).normalize();
      else look.copy(forward);
      const fx = candidate.x + look.x * 3, fz = candidate.z + look.z * 3;
      if (candidate.y + look.y * 3 <= drawGroundAt(W, fx, fz) + 0.3) continue;
      camera.position.copy(candidate); found = true; break;
    }
    if (!found) {
      // 横へ引けない時は肩のすぐ後ろ。頭上から足元を見下ろさない。
      candidate.set(body.x - Math.sin(yaw) * 0.2, body.y + 0.07, body.z - Math.cos(yaw) * 0.2);
      if (candidate.y > drawGroundAt(W, candidate.x, candidate.z) + 0.8
        && groundClear(candidate) && player.camBlockHit(body, candidate) === null && !player.camInSolid?.(candidate)) camera.position.copy(candidate);
    }
    // 空いた肩へ回った時は、その位置から胸を見る。元の向きを平行移動
    // すると、主人公が画角から外れ、正面の切岸だけが映ってしまう。
    // 11/18 K168 クラウド kaito2：空いた肩が見つからず町家の中に残った時も、胸の方へ寄せて家の外へ出す（全64戦の数えで稲葉山だけ 120秒に8回）
    if (player.camClampSolid?.(camera.position)) found = true;
    if (thirdPerson && found && !player.camFixed) forward.copy(body).sub(camera.position).normalize();
    // K365 クラウド36（描かずの見張り 219〜244秒）：固定視点でも、横・前の肩へ回った時に元の向きのままだと
    //   本人が背中側になり、カメラが一コマで半周して切岸だけが映った。本人が前の六十度の外なら胸を見る
    else if (thirdPerson && found) {
      look.copy(body).sub(camera.position).normalize();
      if (look.dot(forward) < 0.5) forward.copy(look);
    }
    look.copy(camera.position).add(forward); camera.up.set(0, 1, 0); camera.lookAt(look); camera.updateMatrixWorld();
    guardDrawCamera(W, camera, cameraMeasure);
    look.copy(camera.position).add(forward); camera.lookAt(look); camera.updateMatrixWorld();
    if (thirdPerson) player.framePlayerCamera(camera);
  };
  // 倒れた体を上から見る。歩行用の補間だけでなく、描く山肌と建物も避ける。
  F.downCamera = () => {
    // 倒れた体が坂を滑ったら、最初の位置の足場の裏を見続けない。
    if (F.downCameraReady && downOrigin.distanceToSquared(player.u.pos) > 0.25) F.downCameraReady = false;
    if (!F.downCameraReady) {
      const p = player.u.pos;
      forward.set(W.heightAt(p.x + 3, p.z) - W.heightAt(p.x - 3, p.z), 0,
        W.heightAt(p.x, p.z + 3) - W.heightAt(p.x, p.z - 3));
      const last = player.lastHit;
      F.downHit = last && rt.t - last.t < 6 && Number.isFinite(last.x) && Number.isFinite(last.y) && Number.isFinite(last.z)
        && last.kind !== 'fire' && last.kind !== 'fall' ? last : null;
      if (F.downHit) forward.set(F.downHit.x - p.x, 0, F.downHit.z - p.z);
      if (forward.lengthSq() < 0.04) { rt.camera.getWorldDirection(forward); forward.y = 0; }
      if (forward.lengthSq() < 0.001) forward.set(0, 0, -1);
      forward.normalize();
      body.set(p.x, p.y + 0.65, p.z);
      body.y = Math.max(body.y, W.heightAt(p.x, p.z) + 0.35, drawGroundAt(W, p.x, p.z) + 0.35);
      look.copy(body);
      if (F.downHit) {
        foeBody.set(F.downHit.x, F.downHit.y + 1.1, F.downHit.z);
        look.copy(foeBody).sub(body).clampLength(0, 2).multiplyScalar(0.35).add(body);
      }
      safe.copy(body); safe.y += 3.5;
      // 真下を向くと上向きの軸が視線と重なる。体の斜め上から見る。
      safe.x -= forward.x * 0.3; safe.z -= forward.z * 0.3;
      // どの横向きも塞がる時の真上の視点も、屋根・板を突き抜けさせない。
      const overheadHit = player.camBlockHit(body, safe);
      if (overheadHit !== null) safe.lerpVectors(body, safe, Math.max(0, overheadHit - 0.1));
      let best = -Infinity;
      for (let i = 0; i < 27; i++) {
        const side = i % 9, lift = Math.floor(i / 9) * 2;
        const a = Math.atan2(forward.x, forward.z) + side * Math.PI / 4;
        const distance = side === 8 || player.u.naka ? 0.2 : 3.2;
        candidate.set(p.x - Math.sin(a) * distance, p.y + 4.5 + lift, p.z - Math.cos(a) * distance);
        candidate.x = Math.max(-W.half + 4, Math.min(W.half - 4, candidate.x));
        candidate.z = Math.max(-W.half + 4, Math.min(W.half - 4, candidate.z));
        // 持ち上げは壁の判定より先。判定の後で上げると屋根の中へ戻ってしまう。
        for (let j = 0; j < 6; j++) {
          const x = candidate.x + Math.sin(j * Math.PI / 3) * 0.9, z = candidate.z + Math.cos(j * Math.PI / 3) * 0.9;
          candidate.y = Math.max(candidate.y, W.heightAt(x, z) + 0.8, drawGroundAt(W, x, z) + 0.8);
        }
        const hit = player.camBlockHit(body, candidate);
        if (hit !== null) candidate.lerpVectors(body, candidate, Math.max(0, hit - 0.35 / body.distanceTo(candidate)));
        // 視線の中心だけでなく、画面の端を塞ぐ近い壁も避ける。
        player.camFrontClear(body, candidate, look, !!player.u.naka);
        if (player.camBlockHit(body, candidate) !== null) continue;
        if (candidate.y < p.y + 1.6) continue;
        let clear = true;
        for (let j = 1; j <= 12; j++) {
          const t = j / 12, x = body.x + (candidate.x - body.x) * t, z = body.z + (candidate.z - body.z) * t;
          const ground = Math.max(W.heightAt(x, z), drawGroundAt(W, x, z));
          if (body.y + (candidate.y - body.y) * t < ground + 0.35) { clear = false; break; }
        }
        if (!clear) continue;
        // 敵の胸は戦場の座標のまま保ち、原点近くへの方向量で壁を調べない。
        const foeClear = F.downHit && player.camBlockHit(foeBody, candidate) === null;
        const score = Math.min(25, candidate.distanceToSquared(body)) - side * 0.1 - lift
          + (foeClear ? 12 : 0);
        if (score > best) { best = score; safe.copy(candidate); }
      }
      player.fpK = 0; player.u.fpk = 0;
      rt.camera.near = 0.1; rt.camera.updateProjectionMatrix();
      F.downCameraReady = true;
      downOrigin.copy(player.u.pos);
      hud.root.classList.add('inaba-down');
    }
    if (F.downHit) {
      const hit = F.downHit, foe = hit.source;
      const live = foe?.pos && !foe.gone && Math.hypot(foe.pos.x - hit.x, foe.pos.z - hit.z) < 12;
      foeBody.set(live ? foe.pos.x : hit.x, (live ? foe.pos.y : hit.y) + 1.1, live ? foe.pos.z : hit.z);
      look.copy(foeBody).sub(body).clampLength(0, 2).multiplyScalar(0.35).add(body);
    }
    look.y = Math.min(look.y, safe.y - 0.8);
    rt.camera.position.copy(safe); player.camPos.copy(safe);
    clearFallFog();
    rt.camera.up.set(0, 1, 0); rt.camera.lookAt(look); rt.camera.updateMatrixWorld();
    guardDrawCamera(W, rt.camera, cameraMeasure);
    if (!player.u.naka) clearMountainView(rt.camera);
    safe.copy(rt.camera.position);
    player.camPos.copy(rt.camera.position);
  };
  player.updateCamera = function (dt, camera) {
    if (!this.u.alive || rt.result?.down) { F.downCamera(); return; }
    // 山道でも手で決めた向きと上下角を保つ。
    const onMountain = F.step >= 3 || this.u.pos.y > 20;
    updateCamera.call(this, dt, camera);
    // 足元は水平に切った細道。体は横へ倒さず、進む坂に合わせて前へ折る。
    for (const u of rt.army.units) {
      if (!u.alive || u.mounted || u.isStruct || u.naka || u.climb || u.fall) continue;
      const q = F.step === 3 ? karaSample(u.pos.x, u.pos.z) : null, on = q && q.d <= KARA_SHOULDER && Math.abs(u.pos.y - q.y) < 2;
      if (on || u._inabaLean) {
        const uphill = on ? q.grade * (q.dx * Math.sin(u.heading) + q.dz * Math.cos(u.heading)) : 0;
        u._inabaLean = on;
        u.mesh.rotation.set(Math.max(-0.12, Math.min(0.24, Math.atan(uphill) * 0.4)), u.heading, 0, 'YXZ');
      }
    }
    if (F.downCameraReady) hud.root.classList.remove('inaba-down');
    F.downCameraReady = false;
    // 坂による持ち上げや被弾の揺れも含め、水平線と前方を保つ。
    camera.getWorldDirection(forward);
    const falling = this.lastHit?.kind === 'fall' && rt.t - this.lastHit.t < 3;
    if (falling) {
      clearFallFog();
      look.copy(this.u.pos); look.y += 0.65;
      camera.up.set(0, 1, 0); camera.lookAt(look); camera.updateMatrixWorld();
      camera.getWorldDirection(forward);
    } else if (onMountain) {
      const horizontal = Math.hypot(forward.x, forward.z);
      forward.y = Math.max(-horizontal * 2, Math.min(horizontal * 2, forward.y));
      forward.normalize();
      camera.up.set(0, 1, 0); look.copy(camera.position).add(forward);
      camera.lookAt(look); camera.updateMatrixWorld();
    }
    if (onMountain && !this.u.naka) {
      // 地面を避けて視点だけ上げると、手前の山肌が人物を隠す。
      // 胸から視点への線を調べ、壁の手前まで寄せてから描く面を避ける。
      body.copy(this.u.pos); body.y += 1.2;
      candidate.copy(camera.position).sub(body);
      const n = Math.min(48, Math.max(1, Math.ceil(candidate.length() / 0.3)));
      let blocked = false;
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        look.copy(body).addScaledVector(candidate, t);
        if (look.y >= Math.max(W.heightAt(look.x, look.z), drawGroundAt(W, look.x, look.z)) + 0.18) continue;
        camera.position.copy(body).addScaledVector(candidate, Math.max(0, (i - 1) / n));
        blocked = true; break;
      }
      const lift = guardDrawCamera(W, camera, cameraMeasure);
      if (blocked || lift > 0.05) {
        look.copy(camera.position).add(forward);
        camera.lookAt(look); camera.updateMatrixWorld(); camera.getWorldDirection(forward);
      }
      // 地形を避けて寄っても、手で決めた視線を保つ。
      look.copy(camera.position).add(forward);
      // 柱・屋根と画面の手前を避ける。
      this.camFrontClear(body, camera.position, look, false);
      const hit = this.camBlockHit(body, camera.position);
      if (hit !== null) camera.position.lerpVectors(body, camera.position,
        Math.max(0, hit - 0.2 / Math.max(0.2, body.distanceTo(camera.position))));
      camera.lookAt(look); camera.updateMatrixWorld();
      guardDrawCamera(W, camera, cameraMeasure);
      camera.getWorldDirection(forward);
      // 遮蔽物を避けた後の向きにも制限を掛ける。上で制限した向きは
      // camFrontClear の lookAt で変わることがある。
      if (!falling) {
        const horizontal = Math.hypot(forward.x, forward.z);
        if (horizontal < 0.01) forward.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        else forward.y = Math.max(-horizontal * 2, Math.min(horizontal * 2, forward.y));
        forward.normalize(); look.copy(camera.position).add(forward);
        camera.up.set(0, 1, 0); camera.lookAt(look); camera.updateMatrixWorld();
        guardDrawCamera(W, camera, cameraMeasure);
      }
      // ここより後で角度を変えない。補正後も体を見通せる位置で確定する。
      clearMountainView(camera);
      camera.getWorldDirection(forward);
      this.camPos.copy(camera.position);
    }
    // 町の軒先でも、屋根に遮られた背中を見通せる所へ寄せる。
    if (!onMountain && !this.u.naka && this.fpK < 0.5) {
      clearMountainView(camera);
      camera.getWorldDirection(forward);
      this.camPos.copy(camera.position);
    }
    // 山肌・軒・兵を避けた最終位置から、本人へ視線を合わせ直す。
    this.framePlayerCamera(camera);
    camera.getWorldDirection(forward);
    safe.copy(camera.position); look.copy(safe).add(forward);
    // この戦の山肌補正で位置を変えた後にも、共通の壁よけを通す。
    // 見回し中の軒先も含め、画面の三分の二を目安に空く肩位置へ戻す。
    this.clearWallView(camera.position, look);
    camera.lookAt(look); camera.updateMatrixWorld();
    // 最後の壁よけでも肩位置が替わる。山肌への見通しと俯角を戻さない。
    if (!this.u.naka && this.fpK < 0.5) clearMountainView(camera);
    // 11/15 iMac四十（K098「視点ガタガタ」）：上の山肌よけ・空いた肩への回り込み（三歩の候補）・切岸の手前への寄せは、
    //   一コマで置き換えるので、坂と七曲りを登る間に視点が本人から 0.1 秒に 2〜3m 寄っては戻っていた（bot で登る 200 秒に十数回）。
    //   本人の向きから見た位置（横・高さ・後ろ）で、毎秒 6m までの速さで追う。向きを替えた分はそのまま回る。地面の中へは入れない
    if (this.fpK < 0.5 && !this.u.naka) {
      const p = this.u.pos, s = Math.sin(this.yaw), c = Math.cos(this.yaw);
      const ox = camera.position.x - p.x, oy = camera.position.y - p.y, oz = camera.position.z - p.z;
      const lx = ox * c - oz * s, lz = ox * s + oz * c;
      const sm = F.camSmooth || (F.camSmooth = { x: lx, y: oy, z: lz, t: -1 });
      if (dt >= 0.5 || rt.t - sm.t > 0.5 || rt.t < sm.t) { sm.x = lx; sm.y = oy; sm.z = lz; }
      else {
        const e = 1 - Math.exp(-dt * 12);
        let dx = (lx - sm.x) * e, dy = (oy - sm.y) * e, dz = (lz - sm.z) * e;
        const d = Math.hypot(dx, dy, dz), cap = 6 * dt;
        if (d > cap) { const k = cap / d; dx *= k; dy *= k; dz *= k; }
        sm.x += dx; sm.y += dy; sm.z += dz;
      }
      sm.t = rt.t;
      camera.getWorldDirection(forward);
      camera.position.set(p.x + sm.x * c + sm.z * s, p.y + sm.y, p.z - sm.x * s + sm.z * c);
      const floorY = Math.max(W.heightAt(camera.position.x, camera.position.z), drawGroundAt(W, camera.position.x, camera.position.z)) + 0.35;
      // 地面へ当たって上げた時は、その高さを覚えて次のコマから下ろしすぎない（上げ下げを繰り返して跳ねない）
      if (camera.position.y < floorY) { camera.position.y = floorY; sm.y = floorY - p.y; }
      // 11/19 K168 クラウド kaito2：なめらかに追う間に町家の中を通っていた（描かずの数え 300秒に4〜9回）。家の当たりの四角の内なら胸の方へ外へ出し、追う位置もそこに合わせる
      if (this.camClampSolid?.(camera.position)) {
        const qx = camera.position.x - p.x, qz = camera.position.z - p.z;
        sm.x = qx * c - qz * s; sm.z = qx * s + qz * c; sm.y = camera.position.y - p.y;
      }
      look.copy(camera.position).add(forward); camera.lookAt(look); camera.updateMatrixWorld();
    }
    this.camPos.copy(camera.position);
  };
  // 11/6 fix61（kaito 九1・十1・九3）：右上は目標①〜⑤の並び（hud_goals の札）だけ。両軍の今の兵の数の棒は上に常に出す。
  //   一行の札の作り（missionSingleLine）をやめ、比叡山と同じく毎コマ並びを書く。並びの中の字は場所と行いだけ。
  const hudProgress = hud.progress, goalCss = document.createElement('style');
  hud.root.classList.add('inaba-goals');
  hud.progress = function (battle) {
    const out = hudProgress.call(this, battle);
    if (battle === rt && this.prog && !rt.over) goalsTick(this.prog, rt);
    return out;
  };
  goalCss.textContent = `
    html:root body #hud#hud#hud.inaba-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
    html:root body #hud#hud#hud.inaba-goals #armybar .clock { visibility:hidden !important; }
    html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.inaba-goals #armybar { visibility:hidden !important; }
    /* 12/03 クラウド bold-bell（844×390）：始まりの札の左下から武器の釦と体力の札が透けて見えた（他の戦は札の間は隠れる） */
    html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.inaba-goals > .bl { visibility:hidden !important; }
    html:root body #hud#hud#hud.inaba-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
    html:root body #hud#hud#hud.inaba-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
    html:root body #hud#hud#hud.inaba-goals #h-prog#h-prog.goal-mode {
      left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
      width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
      padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important;
    }
    html:root body #hud#hud#hud.inaba-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
    html:root body #hud#hud#hud.inaba-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
    html:root body #hud#hud#hud.inaba-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
    html:root body #hud#hud#hud.inaba-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
    html:root body #hud#hud#hud.inaba-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
    html:root body #hud#hud#hud.inaba-goals #h-prog#h-prog.goal-mode .pg-goals :is(h3 b, li em) { display:none !important; }
    html:root body #hud#hud#hud.inaba-goals #battle-notices:not(.choosing) > #objectives:not(.expand) { display:none !important; }
    #hud.inaba-goals #tugbar { display:none !important; }
    /* 始まりの札は戦の名・年・味方対敵・二三行・「戦いを始める」だけ（五4）。人物と戦場の説明の開閉・「勝つには」の一行は出さない */
    html:root body:has(#hud.inaba-goals) #intro .intro-people, html:root body:has(#hud.inaba-goals) #intro .intro-reading > p:not(#intro-wait) { display:none !important; }`;
  document.head.appendChild(goalCss);
  rt.dispose = function () {
    hud.progress = hudProgress; hud.root.classList.remove('inaba-goals'); goalCss.remove();
    W.addFire = addFire;
    for (const mat of F.townFlameMaterials.values()) mat.dispose();
    F.townFlameMaterials.clear();
    rt.army.hooks.onArrowRain = onArrowRain;
    player.nearAllyVisit = nearAllyVisit;
    player.canStep = canStep;
    hud.taskRepeats = hudTaskRepeats;
    rt.army.steer = steer;
    hud.root.classList.remove('inaba-down', 'inaba-notices'); style.remove(); this.say = say; this.bark = bark; player.updateCamera = updateCamera; this.dispose = dispose;
    return dispose.call(this);
  };
}

// 10/30 iPhone の重さ：足もとの高さは兵ごとに毎コマ何千回も読む。細分した面は一升に数十枚あり、
// drawGroundAt の升では重い（開戦30秒で一コマの二割）。升を四つ割りにした細かい升で、同じ面の同じ式を数枚だけ調べる。値は変えない。
// 12/01 クラウドわ K738：升の表を作る所を外へ出した。内に閉じた関数（visit）があると、fineGroundAt を呼ぶたびに
//   その関数の囲い（index・half を持つ入れ物）が作られ、稲葉山の一コマで約150KB の使い捨てになっていた。作る表と値は同じ。
function buildFineGround(world, geo, index, pa) {
  const half = world.half, step = world.step / 4, n = Math.round(half * 2 / step);
  const counts = new Uint32Array(n * n), starts = new Uint32Array(n * n + 1);
  const visit = (k, faces) => {
    const a = index[k] * 3, b = index[k + 1] * 3, cc = index[k + 2] * 3;
    const x0 = Math.max(0, Math.floor((Math.min(pa[a], pa[b], pa[cc]) + half) / step + 1e-5));
    const x1 = Math.min(n - 1, Math.floor((Math.max(pa[a], pa[b], pa[cc]) + half) / step - 1e-5));
    const z0 = Math.max(0, Math.floor((Math.min(pa[a + 2], pa[b + 2], pa[cc + 2]) + half) / step + 1e-5));
    const z1 = Math.min(n - 1, Math.floor((Math.max(pa[a + 2], pa[b + 2], pa[cc + 2]) + half) / step - 1e-5));
    for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) {
      const cell = iz * n + ix;
      if (faces) faces[starts[cell] + counts[cell]++] = k; else counts[cell]++;
    }
  };
  for (let k = 0; k < index.length; k += 3) visit(k, null);
  for (let k = 0; k < counts.length; k++) starts[k + 1] = starts[k] + counts[k];
  const faces = new Uint32Array(starts[n * n]);
  counts.fill(0);
  for (let k = 0; k < index.length; k += 3) visit(k, faces);
  return { index, arr: pa, step, n, starts, faces };
}

const FINE_GROUND = new WeakMap();
const FG_ON = !(typeof location !== 'undefined' && /[?&]k1216fg=0\b/.test(location.search));
// 12/26 F41（?f41fg=1・既定は切）：稲葉山の作り捨ての上位（60 秒で fineGroundAt 80MB＋その中の Math.abs 37MB・heightRaw の Math.abs 17MB）。
//   Math.abs の戻りの数が箱に入って作り捨てられていたので、同じ判定を比べ二つで書く（|a|<b ⇔ -b<a<b・NaN はどちらも偽＝答えは同じ）
const F41FG = typeof location !== 'undefined' && /[?&]f41fg=1(&|$)/.test(location.search);
function fineGroundAt(world, x, z) {
  if (F41FG) return fineGroundAtF(world, x, z);
  const geo = world.terrain?.geometry, p = geo?.attributes.position;
  const index = geo?.userData.terrainViewIndex || geo?.index?.array;
  const half = world.half;
  if (!p || !index || p.isInterleavedBufferAttribute || p.itemSize !== 3 || Math.abs(x) >= half || Math.abs(z) >= half) return drawGroundAt(world, x, z);
  // 12/16 クラウドさ（重さ・実機 19.0fps）：兵ごと毎コマ何千回の WeakMap の引きを、形の userData に置いた表の読みに（表と値は同じ・形と一緒に手放す・?k1216fg=0 で前）
  const ud = geo.userData;
  let c = FG_ON ? ud.inabaFineGround : FINE_GROUND.get(geo);
  if (!c || c.index !== index || c.arr !== p.array) { c = buildFineGround(world, geo, index, p.array); FINE_GROUND.set(geo, c); if (FG_ON) ud.inabaFineGround = c; }
  const pa = c.arr, n = c.n;
  const ix = Math.min(n - 1, Math.floor((x + half) / c.step)), iz = Math.min(n - 1, Math.floor((z + half) / c.step));
  const cell = iz * n + ix;
  let height = -Infinity;
  for (let j = c.starts[cell], e = c.starts[cell + 1]; j < e; j++) {
    const k = c.faces[j], a = index[k] * 3, b = index[k + 1] * 3, cc = index[k + 2] * 3;
    const ax = pa[a], az = pa[a + 2], bx = pa[b] - ax, bz = pa[b + 2] - az;
    const cx = pa[cc] - ax, cz = pa[cc + 2] - az, det = bx * cz - bz * cx;
    if (Math.abs(det) < 1e-8) continue;
    const u = ((x - ax) * cz - (z - az) * cx) / det;
    const v = (bx * (z - az) - bz * (x - ax)) / det;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) {
      const y = pa[a + 1] + (pa[b + 1] - pa[a + 1]) * u + (pa[cc + 1] - pa[a + 1]) * v;
      if (y > height) height = y;
    }
  }
  return height;
}
function fineGroundAtF(world, x, z) {
  const geo = world.terrain?.geometry, p = geo?.attributes.position;
  const index = geo?.userData.terrainViewIndex || geo?.index?.array;
  const half = world.half;
  if (!p || !index || p.isInterleavedBufferAttribute || p.itemSize !== 3 || x >= half || x <= -half || z >= half || z <= -half) return drawGroundAt(world, x, z);
  // 12/16 クラウドさ（重さ・実機 19.0fps）：兵ごと毎コマ何千回の WeakMap の引きを、形の userData に置いた表の読みに（表と値は同じ・形と一緒に手放す・?k1216fg=0 で前）
  const ud = geo.userData;
  let c = FG_ON ? ud.inabaFineGround : FINE_GROUND.get(geo);
  if (!c || c.index !== index || c.arr !== p.array) { c = buildFineGround(world, geo, index, p.array); FINE_GROUND.set(geo, c); if (FG_ON) ud.inabaFineGround = c; }
  const pa = c.arr, n = c.n;
  const ix = Math.min(n - 1, Math.floor((x + half) / c.step)), iz = Math.min(n - 1, Math.floor((z + half) / c.step));
  const cell = iz * n + ix;
  let height = -Infinity;
  for (let j = c.starts[cell], e = c.starts[cell + 1]; j < e; j++) {
    const k = c.faces[j], a = index[k] * 3, b = index[k + 1] * 3, cc = index[k + 2] * 3;
    const ax = pa[a], az = pa[a + 2], bx = pa[b] - ax, bz = pa[b + 2] - az;
    const cx = pa[cc] - ax, cz = pa[cc + 2] - az, det = bx * cz - bz * cx;
    if (det < 1e-8 && det > -1e-8) continue;
    const u = ((x - ax) * cz - (z - az) * cx) / det;
    const v = (bx * (z - az) - bz * (x - ax)) / det;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) {
      const y = pa[a + 1] + (pa[b + 1] - pa[a + 1]) * u + (pa[cc + 1] - pa[a + 1]) * v;
      if (y > height) height = y;
    }
  }
  return height;
}

// 裏道と民家の造成面だけ細分する。足場・庭・山肌を一枚の地面にする。
function buildKaraTrail(...a) { return drainSteps(buildKaraTrailK(...a)); }
function* buildKaraTrailK(rt) {
  const W = rt.world, oldHeight = W.heightAt;
  // 造成の境目を大きな三角形でまたぐと、水平にした庭が再び斜面になる。
  // 家の周りだけ既存の細分枠へ入れる。調べる入れ物は読み込み時に一度だけ作る。
  const homes = HOUSES.map(([x, z, r], i) => ({ x, z, c: Math.cos(r), s: Math.sin(r),
    w: houseW(i) / 2 + 5.1, d: 4.5 / 2 + 5.1 }));
  const nearHome = (x, z, radius = 0) => {
    for (const h of homes) {
      const dx = x - h.x, dz = z - h.z;
      if (Math.abs(dx * h.c - dz * h.s) < h.w + radius
        && Math.abs(dx * h.s + dz * h.c) < h.d + radius) return true;
    }
    return false;
  };
  let old = W.terrain.geometry, attrs = old.attributes, p = attrs.position;   // 作り終えたら手放す（下の K675）
  // 描く面の間引きが済んでいても、山肌全体から道を作る。詰めた描画用の索引は使わない。
  let source = old.userData.terrainViewIndex || old.index.array;
  yield 1; const names = Object.keys(attrs).filter((name) => name !== 'normal');
  const arrays = names.map((name) => Array.from(attrs[name].array));
  const vertices = arrays[names.indexOf('position')], indices = [], shared = new Map(), coarse = [];
  // 11/21 クラウドし（K564 読み込み）：頂点の目印を字（toFixed の二つつなぎ）から数へ。稲葉山の組み立てで字の目印だけで三百ms 余り食っていた。
  //   十万分の一の格子は同じ。山の端の大きさから掛ける数を決め、数が大きすぎる（2^53 を超える）時だけ前の字の目印に戻す
  let span = 0;
  for (let i = 0; i < p.count; i++) span = Math.max(span, Math.abs(p.getX(i)), Math.abs(p.getZ(i)));
  yield 1; const SPAN = 2 * Math.ceil(span * 2 * 1e5) + 1;
  const keyOf = SPAN * SPAN < Number.MAX_SAFE_INTEGER
    ? (x, z) => Math.round(x * 1e5) * SPAN + Math.round(z * 1e5)
    : (x, z) => `${x.toFixed(5)},${z.toFixed(5)}`;
  for (let i = 0; i < p.count; i++) shared.set(keyOf(p.getX(i), p.getZ(i)), i);
  // 一つの面を十六枚へ。隣の面と頂点を共用し、折れや境目に穴を作らない。
  const vertex = (a, b, c, u, v) => {
    const w = 1 - u - v;
    const x = p.getX(a) * w + p.getX(b) * u + p.getX(c) * v;
    const z = p.getZ(a) * w + p.getZ(b) * u + p.getZ(c) * v;
    const key = keyOf(x, z), have = shared.get(key);
    if (have !== undefined) return have;
    const at = vertices.length / 3;
    for (let k = 0; k < names.length; k++) {
      const attr = attrs[names[k]], out = arrays[k], n = attr.itemSize;
      for (let j = 0; j < n; j++) out.push(attr.array[a * n + j] * w + attr.array[b * n + j] * u + attr.array[c * n + j] * v);
    }
    shared.set(key, at); return at;
  };
  yield 1; for (let i = 0; i < source.length; i += 3) {
    yield 1; const a = source[i], b = source[i + 1], c = source[i + 2];
    const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3, z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
    const radius = Math.max(Math.hypot(p.getX(a) - x, p.getZ(a) - z), Math.hypot(p.getX(b) - x, p.getZ(b) - z), Math.hypot(p.getX(c) - x, p.getZ(c) - z));
    if (karaSample(x, z).d > KARA_BLEND + radius && !nearHome(x, z, radius)) { yield 1; coarse.push([a, b, c]); continue; }
    for (let u = 0; u < 4; u++) for (let v = 0; u + v < 4; v++) {
      const va = vertex(a, b, c, u / 4, v / 4), vb = vertex(a, b, c, (u + 1) / 4, v / 4), vc = vertex(a, b, c, u / 4, (v + 1) / 4);
      indices.push(va, vb, vc);
      if (u + v < 3) indices.push(vb, vertex(a, b, c, (u + 1) / 4, (v + 1) / 4), vc);
    }
  }
  // 細分した面と元の面の境目も同じ頂点で閉じる。辺の途中の高さが
  // 変わった時に、元の三角形だけが直線のまま残ると山肌が裂ける。
  for (const [a, b, c] of coarse) {
    yield 1; const rim = [];
    for (const [from, to] of [[a, b], [b, c], [c, a]]) {
      rim.push(from);
      for (let j = 1; j < 4; j++) {
        const t = j / 4, x = p.getX(from) * (1 - t) + p.getX(to) * t, z = p.getZ(from) * (1 - t) + p.getZ(to) * t;
        const at = shared.get(keyOf(x, z));
        if (at !== undefined) rim.push(at);
      }
    }
    if (rim.length === 3) { yield 1; indices.push(a, b, c); continue; }
    const center = vertex(a, b, c, 1 / 3, 1 / 3);
    for (let j = 0; j < rim.length; j++) indices.push(center, rim[j], rim[(j + 1) % rim.length]);
  }
  for (let i = 0; i < vertices.length; i += 3) {
    yield 1; const x = vertices[i], z = vertices[i + 2];
    if (karaSample(x, z).d < KARA_BLEND || nearHome(x, z)) vertices[i + 1] = height(x, z);
  }
  const geo = new THREE.BufferGeometry();
  for (let k = 0; k < names.length; k++) geo.setAttribute(names[k], new THREE.Float32BufferAttribute(arrays[k], attrs[names[k]].itemSize));
  geo.setIndex(indices); geo.computeVertexNormals(); geo.computeBoundingSphere();
  W.terrain.geometry = geo; old.dispose();
  // 11/26 K675 Sanae：作業の入れ物（頂点の目印の Map・JS の配列・古い地形の配列）を手放す。下の W.heightAt と cameraBlockFraction の閉包が
  //   この関数の囲いを掴むので、そのままだと戦の間ずっと残っていた（Chrome で生き残り約13MB＋古い地形の配列）。作った形は写し終えている
  yield 1; shared.clear(); coarse.length = 0; indices.length = 0; for (const a of arrays) a.length = 0;
  old = attrs = p = source = null;
  // 格子の上下差も実際の道へ合わせる。画質によって格子の番号を取り違えない。
  const row = Math.round(W.half * 2 / W.step) + 1;
  for (let z = 0; z < row; z++) for (let x = 0; x < row; x++) {
    const px = -W.half + x * W.step, pz = -W.half + z * W.step;
    if (karaSample(px, pz).d < KARA_BLEND || nearHome(px, pz)) W.grid[z * row + x] = drawGroundAt(W, px, pz);
  }
  // 12/16 クラウドし（重さ・稲葉山 実機 19fps）：地面の高さは一歩に約四千回読まれ、四割余りは同じ点の読み直し（steer・歩ける所・坂の急さが同じ兵の足元を続けて読む）。
  //   細かい地面（fineGroundAt）は三角形を辿って重く、作り捨ての一番（一歩 137KB）だった→読んだ点と答えを 256 の升に覚え、同じ点はそのまま返す
  //   （地面はここで作り終えて変わらない・形が替われば覚えを捨てる・答えは同じ・?k1216ih=0 で前）
  yield 1; const IH_ON = !/[?&]k1216ih=0\b/.test(globalThis.location?.search || ''), IH_K = new Float64Array(512), IH_V = new Float64Array(256);
  IH_K.fill(NaN); let ihGeo = null;
  const heightRaw = function (x, z) {
    // 大手の斜面も描く三角形と同じ高さにする。裏道だけを合わせると、
    // 町から追った兵と本人が粗い格子の高さで山肌に埋まり続ける。
    // 描く面の外（端の先・面が無い時）は drawGroundAt がここへ戻るので、元の格子で読む（11/4：z<28 で底なしに呼び合った）
    if ((F41FG ? x < this.half && x > -this.half && z < this.half && z > -this.half : Math.abs(x) < this.half && Math.abs(z) < this.half) && this.terrain?.geometry && (z < 28 || (x > -28 && x < 54 && z > 28 && z < 108) || karaInBlend(this.half, x, z))) {
      const y = fineGroundAt(this, x, z);
      if (Number.isFinite(y)) return y;
    }
    return oldHeight.call(this, x, z);
  };
  W.heightAt = function (x, z) {
    if (!IH_ON) return heightRaw.call(this, x, z);
    const g = this.terrain?.geometry;
    if (g !== ihGeo) { ihGeo = g; IH_K.fill(NaN); }
    const j = ((((x * 8) | 0) * 73856093) ^ (((z * 8) | 0) * 19349663)) & 255, k = j << 1;
    if (IH_K[k] === x && IH_K[k + 1] === z) return IH_V[j];
    const y = heightRaw.call(this, x, z);
    IH_K[k] = x; IH_K[k + 1] = z; IH_V[j] = y;
    return y;
  };
  // 視点も同じ地面を避ける。毎コマは近い格子の面だけを読む。
  const cameraBlock = W.cameraBlockFraction;
  W.cameraBlockFraction = function (from, to) {
    let hit = cameraBlock?.call(this, from, to) ?? null;
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    const n = Math.min(48, Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.4)));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      if (hit !== null && t >= hit) break;
      const x = from.x + dx * t, z = from.z + dz * t;
      // 七曲りと上の曲輪も、歩く面と同じ山肌で視点を止める。
      // 裏道だけを調べると、大手道の切岸へ視点が埋まる。
      if (Math.abs(x) < this.half && Math.abs(z) < this.half
        && from.y + dy * t < this.heightAt(x, z) + 0.12) { hit = Math.max(0, (i - 1) / n); break; }
    }
    return hit;
  };
}

// 稲生の水準（10/25）：倒す相手は、残りに数える組の中で一番近い一人。札・ピン・▼で同じ本人を使う。
// 深手・逃げる兵・建物は数えない。選び直しは一コマに一度だけ。
// カメラ避けは隊の消滅ではない。道案内は保ち、姿が見える時だけ敵印を出す。
const inabaFoe = (u, visibleOnly = true) => !!u?.alive && u.hp > 0 && !u.gone && !u.dying && !u.downed && !u.woundOut && !u.fleeing &&
  !u.rearWound && !u.evacuatedWound && !u.noTarget && !u.isStruct && !u.civ && !!u.mesh && (!visibleOnly && u.camHidden || !u.camHidden && u.mesh.visible !== false) && !u.group?.hidden && !u.group?.noAI && (!u.group || !gone(u.group)) && u.group?.sent !== false;
function honTargetGroup(rt) {
  const F = rt.flags;
  if (F.step !== 4 || F.sig || F.ending) return null;
  // 任務の札と足元の印で同じ組を指す。配列の先頭へ戻すと、近い守りを
  // 選んだ札と食い違い、別の段の馬廻へ向かわせてしまう。
  if (F.honTarget && !gone(F.honTarget) && nearGuard(rt, F.honTarget)) return F.honTarget;
  let best = null, distance = Infinity;
  const p = rt.player.u.pos;
  for (const g of F.honGuards || []) if (!gone(g)) {
    const q = nearGuard(rt, g);
    if (!q) continue;
    const d = Math.hypot(q.x - p.x, q.z - p.z) + Math.abs(q.y - p.y) * 4;
    if (d < distance) { best = g; distance = d; }
  }
  return best;
}
function nearestFoeOf(rt, group, visibleOnly = false) {
  const F = rt.flags;
  // 同じ配列の中身が曲輪の切り替えで替わる。写した相手も今の対象か確かめる。
  if (F.foePickT === rt.t && F.foePickG === group && F.foePickVisible === visibleOnly
    && F.foePick && inabaFoe(F.foePick, visibleOnly)
    && (Array.isArray(group) ? group.includes(F.foePick.group) : F.foePick.group === group)
    && (!visibleOnly || !F.foePick.offscreen && sightScreenUnit(rt, F.foePick))) return F.foePick;
  F.foePickT = rt.t; F.foePickG = group; F.foePickVisible = visibleOnly;
  if (!group) return (F.foePick = null);
  const list = Array.isArray(group) ? group : [group];
  const has = (u) => list.includes(u.group);
  const p = rt.player, me = p.u.pos, reach = p.inRange && p.rangeCueTarget;
  if (inabaFoe(reach, visibleOnly) && has(reach) && (!visibleOnly || !reach.offscreen && sightScreenUnit(rt, reach))) return (F.foePick = reach);
  let best = null, bd = Infinity;
  for (const g of list) {
    if (gone(g) || g.hidden || g.noAI || g.sent === false) continue;
    for (const u of g.units) {
      if (!inabaFoe(u, visibleOnly) || visibleOnly && (u.offscreen || !sightScreenUnit(rt, u))) continue;
      const d = Math.hypot(u.pos.x - me.x, u.pos.z - me.z) + Math.abs(u.pos.y - me.y) * 4;
      if (d < bd) { bd = d; best = u; }
    }
  }
  // 少しの前後では替えず、別の兵が三歩以上近い時だけ渡す。
  const prev = F.foePrev;
  if (best && best !== prev && inabaFoe(prev, visibleOnly) && has(prev) && (!visibleOnly || !prev.offscreen && sightScreenUnit(rt, prev)) && bd + 3 >= Math.hypot(prev.pos.x - me.x, prev.pos.z - me.z) + Math.abs(prev.pos.y - me.y) * 4) best = prev;
  F.foePrev = best;
  return (F.foePick = best);
}
// 本丸の柵の外から中の守りへ直進させない。柵の口→口の内→相手の順にピンを進める（城の中で迷わない）。
const HON_INNER = { x: KARA[5][0], z: KARA[5][1] };
const HON_WAY_PIN = { x: 0, z: 0 };
const K1210HON = !(typeof location !== 'undefined' && /[?&]k1210hon=0\b/.test(location.search));
function honGateStep(rt, enemy) {
  const p = rt.player.u.pos;
  // 壁の見通しは相手ごとに四分の一秒に一度だけ調べる。
  if (enemy._inaGateAt > rt.t && enemy._inaGateAt - rt.t <= .25) return enemy._inaGate;
  enemy._inaGateAt = rt.t + .25;
  // 12/10 試し遊びの人「本丸で合図の火を放つ がどこか分からない（ピンが無い）」：本丸から遠い（22m 越え・入口の外）間は、
  //   壁が無くても守兵の▼でなく本丸への道の印（二ノ門→本丸の口）を立てる。?k1210hon=0 で前（壁がある時だけ）
  const farHon = K1210HON && Math.hypot(p.x - HON.x, p.z - HON.z) > 22 && p.z > HON_GATE_OUT.z + 4;
  if (!farHon && !rt.army.wallBetween(p, -1, enemy.pos, false)) return (enemy._inaGate = null);
  // 11/15 クラウドか（act が入口曲輪 (-5,-84) で八十秒止まる）：本丸の外からは本丸の内の口を真北に指さず、合図の段と同じ道（二ノ門→中枢曲輪→本丸の口）の次の点を指す
  if (Math.hypot(p.x - HON.x, p.z - HON.z) > 22 && p.z > HON_GATE_OUT.z + 4) {
    const k = nearestWay(rt, p, SIG_WAY), w = SIG_WAY[Math.min(SIG_WAY.length - 1, Math.hypot(SIG_WAY[k][0] - p.x, SIG_WAY[k][1] - p.z) < 4 ? k + 1 : k)];
    const g = HON_WAY_PIN; g.x = w[0]; g.z = w[1];
    return (enemy._inaGate = g);
  }
  return (enemy._inaGate = p.x < HON_GATE_OUT.x + 1.5 ? HON_GATE_OUT : HON_INNER);
}
// 11/30 stall_kick 係（K659）：携帯は布陣の表の上乗せ 0 のままだと、表の備（東の山裾・森可成の西と後ろ・丹羽の後ろ・後詰 南 など五〜六人の組が六十）で
//   開戦から本物 260〜275、段3 の筋書きの守り（七曲り・大手の木戸・退く斎藤勢 約四十五人）が足されると 307〜317。組が小さく本人の百m 内なので外しで外せない。
//   越前と同じく携帯だけ表の空きを三十引く（パソコンは変えない）。残りの越えは下の takatoMemCap が見えない所の待つ組で外す
if (INABA_TOUCH && FUJIN.inabayama) FUJIN.inabayama.tRoom = -30;
// 11/30 クラウドか（K659）：携帯は近い表の備も、立てた後に上限 250 を越えるなら立てずに取っておく（fujin_place.js の tHard・三木と同じ手）
if (INABA_TOUCH && FUJIN.inabayama) FUJIN.inabayama.tHard = true;
const inabayama = {
  k564Pre(rt) { townRuinPre(); tabaHazePre(rt); },   // 12/31 battle.js warmStep から（町家の焼け跡の描き方を先に組む）
  f41Pre(rt) { return f41ManorPre(rt); },   // 12/25 F41 ?f41mnr：battle.js warmStep から（屋形の焦げ色の材質の作り置き）
  // 11/19 cloud-05（歴史好きの見回り）：稲葉山を生き延びた将（龍興は長島へ落ち、日根野弘就は1602年・長井道利は1571年まで。味方の森可成・池田恒興も）。刃で倒れず手傷で退く（army_combat の def.survives）
  survives: ['斎藤龍興', '日根野弘就', '長井道利', '森可成', '池田恒興'],
  reserveFrom: 60,   // 11/13 クラウドD：待つ備を六十秒から（九十秒の厚みが本人の三十〜六十m に三十八人で四十に届かなかった）
  // 11/13 クラウドD：待つ備が本物の枠（二百五十）を埋め、付け入りで出す「大手の木戸の守り」が零人で出て、七曲りの登りが時間切れ（act bot 655秒で失敗）。
  //   待つ備は二百人まで・付け入り（七曲りの登り）から先は新しく作らない（筋書きの守りに枠を譲る）
  // 11/19 係（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す＝待つ備・筋書きの守りの空きは前と同じ。携帯は今まで
  reserveCap: 200 + (INABA_TOUCH ? 0 : fujinRealN('inabayama')),
  realCap: INABA_TOUCH ? 250 : 250 + fujinRealN('inabayama'),
  frontFillFoe: true,   // 11/15 K338：前60m を敵の本物で数える（町を焼く段は味方で埋まって新手が出ず、敵は16人だった）
  reserveYield: (rt) => (rt.flags.step || 0) >= 3,
  frontFillWhen: (rt) => (rt.flags.step || 0) !== 3,   // 11/18 夜50-02：付け入りの登りの間は、麓に前を埋める新手を出さない（act が麓の新手を追って登りが二百秒を越えた）
  // 11/14 クラウド：本丸の段で、山の下に残った待つ備の新手が二十〜二十七m 下から撃ち上げ（弾は倍率が効かない）、act が 622 秒に倒れた（新手 98）。本丸の段は待つ備を畳む
  reserveFold: (rt) => (rt.flags.step || 0) >= 3,   // 11/14 クラウド（続き）：段3（七曲りの登り）でも新手に削られ 737 秒に倒れた。登りから畳む
  // 11/15 クラウドし：味方の新手が麓の段丘の切岸（z 8 の東西の崖の帯・高さの差 約5〜9m）の上 (15,4) に置かれ、下の敵 (-5,21) へ降りられず
  //   行き先があるのに20秒動かなかった（act bot 127秒・13回）→ 隊の広さの全部が歩けて緩い所（傾き 0.5 まで）・本人と同じ段（高さの差 5m 内）にだけ置く
  reserveOk: (rt, p) => { const W = rt.world, me = rt.player?.u?.pos; if (me && W.heightAt && Math.abs(W.heightAt(p.x, p.z) - W.heightAt(me.x, me.z)) > 5) return false;
    return [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [6, 6], [-6, 6], [6, -6], [-6, -6]].every(([a, c]) => W.walkable?.(p.x + a, p.z + c) !== false && !(W.slopeTan?.(p.x + a, p.z + c) > 0.5)); },
  // 11/9 お客さんの声（稲葉山がクリアできない・途中からが最初から）：③は付け入り（七曲り）の道が本筋。④は二ノ門の段を済んだ事にして本丸から
  // 11/10：本丸の段から続けると、前の段の行き先（七曲りの登り口の角）＝麓へ置かれ、本丸まで登り直しになった。本丸の口の手前（二ノ門の先の道）に置く
  resumeAt(rt, step, from) { return step >= 4 ? { x: -26, z: -100, heading: Math.atan2(HON_GATE_OUT.x + 26, HON_GATE_OUT.z + 100) } : from; },
  // 12/26：大手の木戸の後の曲輪の段（k15Nino）の間に閉じて「途中から続ける」と、「段の途中」の印（k15Nino='on'）だけ戻り、段の流れは戻らないので、
  //   曲輪の段が始まらず本丸の段へ移れなかった。印を消し、木戸を抜く所から段を始め直す
  afterResume(rt) { const F = rt.flags; if (G1226OD && F.k15Nino === 'on' && !F.dp?.on) F.k15Nino = undefined; },
  //   12/26：本丸の段から続けると、流し直した前の段の「鹿垣の前の陣へ進む」の釦が画面に残り、押すと麓の鹿垣へ移った（十秒の内に遊び手が押して出た）。
  //   本丸の段の流し直しで釦を消す
  resumeSteps: [[1, 'burnStart'], [2, 'sally'], [3, 'tsukeiri'], [4, function (rt) { rt.flags.k15Nino = 'done'; this.signal(rt); if (G1226OD) { rt._warpBtn?.remove(); rt._warpBtn = null; } }]],   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを、段の関数を順に流して作り直す
  // 11/8 critic60 九6・AZ：町の家の壁・木の葉・竹束が点々で透けて中が見えた。透かしをやめ、共通の壁よけ（寄せ）だけにする
  nearFade: false,
  // 段の敵の赤い印は、登れない切岸の上の組の真ん中でなく、歩ける所に立つ近い兵の足元（b_depth.js footOf・K098）
  dpFootMark: true,
  camPull: 1.2,   // 11/8 critic60 九7：2.5 では細い七曲り・本丸の口でカメラが崖の壁や物の下へ入り、空や壁いっぱいを向いた。寄せを浅く
  // 町の中では、山すその麓の番所（柵・小屋・井楼）と金華山の斜面へ目線を上げる。足元は画面に残す。
  // 向きに一番近い見上げ先を選ぶ（麓の番所・大手の坂・二軒目の家の奥の坂）。火の家へ西向きに歩く時も、山すそと攻め上った跡が画面に入る。
  camLookAt: (rt, u) => {
    if (!(u.pos.z > 38 && !rt.flags.ending && (rt.flags.step || 0) <= 1)) return null;
    const yaw = rt.player?.yaw ?? 0;
    let best = INABA_LOOK[0], bd = 9;
    for (const q of INABA_LOOK) { const d = Math.abs(angleDiff(Math.atan2(q.x - u.pos.x, q.z - u.pos.z), yaw)); if (d < bd) { bd = d; best = q; } }
    return best;
  },
  jinkei: INABAYAMA_JIN,
  lethal: { max: 4, firstAt: 120, gap: 60 },   // 命懸けの戦場（docs/lethal_howto.md）。お客さんの声で易しくした戦なので、間を広く
  // 軍勢の厚み・陣立て（docs/army_depth_howto.md）：北（−z）が稲葉山、南（+z）が井口の町と織田の囲み。山麓の囲みの大軍は戦のファイルの軽い作りが受け持つので、
  //   ここは藤吉郎の手・その後備・丹羽の手（本物の隊に結ぶ）と信長の本陣、斎藤の大手の打って出・本丸の旗本・龍興の馬廻（本物）だけ。
  depth: {
    A: { name: '織田', facing: Math.PI, honjin: { x: 20, z: 150 }, mpu: 4, formation: '方円', terrain: 'castle', flag: 'oda', armor: 0x302d29, openAt: 60, attrition: 0.002,
      sonae: [
        { id: 'kino', layer: 'sakite', wing: 'center', men: 1500, taisho: '木下藤吉郎', bind: (rt) => rt.flags.kino },
        { id: 'shiba', layer: 'ichi', wing: 'right', men: 1000, taisho: '', bind: (rt) => rt.flags.shiba },
        { id: 'niwa', layer: 'ichi', wing: 'left', men: 2000, taisho: '丹羽長秀', bind: (rt) => rt.flags.niwa },
        { id: 'nobunaga', layer: 'hatamoto', wing: 'center', men: 8000, taisho: '織田信長', hold: true, show: false, at: { x: 20, z: 150 } },
      ] },
    B: { name: '斎藤', facing: 0, honjin: { x: 0, z: -116 }, mpu: 4, formation: '方円', terrain: 'castle', flag: 'saito', armor: 0x38352f, openAt: 60, attrition: 0.002,
      sonae: [
        { id: 'ote', layer: 'sakite', wing: 'center', men: 1500, taisho: '日根野弘就', bind: (rt) => rt.flags.ote },
        { id: 'hata', layer: 'ni', wing: 'center', men: 800, taisho: '', bind: (rt) => rt.flags.hata?.[0] },
        { id: 'tatsu', layer: 'hatamoto', wing: 'center', men: 1000, taisho: '斎藤龍興', hold: true, bind: (rt) => rt.flags.tatsu },
      ] },
    honjinView: { A: false, B: false },
  },
  // 見出しは大きな出来事（討ち取り・勝ち負け・雨上がり・合図の火）だけ。行き先や構えの指示の見出しは出さない（kaito 10/23）。
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /討ち取|討死|勝|崩れ|城が開く|合図の火|雨が上がった|届かず|進めず/.test(t),
  // ミッション（kaito 10/23 1・49・50）。右上の一行は「何をするか」だけ。向き・行き先の字は書かない。
  lendBow: true, // 美濃攻めは弓を覚える戦（kaito の役割分担）。問屋で買っていなくても弓を貸す。
  noSiegeCards: true, // 右の曲輪の札（未見・様子不明）は出さない。字は右上の一行だけ（kaito 10/23）。
  // 11/6 fix61（kaito 九1・十1・三1）：右上は目標①〜⑤を最初から全部並べ、済んだ物に印（一行の札・missionSingleLine はやめた）。
  //   場所の名と行いだけ。「敵を何人討つ」「龍興を自分で討つ」（龍興は討たれず舟で長島へ退いた）は置かない。並びは信長公記の順（放火→鹿垣）と遊びの補い（七曲り→木戸→本丸）。
  // 11/10 城攻め共通（docs/inabayama_spec_1109.md）：右上に区画の帯「山麓✓ › 鹿垣✓ › 七曲り● › 木戸 › 本丸」。
  siegePath: { sections: [
    { name: '山麓', done: (rt) => !!rt.tracker?.main || (rt.flags.step || 0) >= 2 },
    { name: '鹿垣', done: (rt) => !!rt.tracker?.main || (rt.flags.step || 0) >= 3 },
    { name: '七曲り', done: (rt) => !!rt.tracker?.main || !!rt.flags.tsukeGate || (rt.flags.step || 0) >= 4 },
    { name: '木戸', done: (rt) => !!rt.tracker?.main || (rt.flags.step || 0) >= 4 },
    { name: '本丸', done: (rt) => !!rt.tracker?.main },
  ] },
  goals5: () => {
    const F = (rt) => rt.flags, won = (rt) => !!rt.tracker?.main;
    return [
      { kind: 'stage', k: 0, text: '井口の町の家三軒に火を放つ', noun: '井口の町',
        // 集合・火付け・町の守兵で、今の行いと数をそろえる。達成条件は保つ。
        textOf: (rt) => !F(rt).step ? '木下藤吉郎に近づいて話す'
          : F(rt).lit < NEED && !rt.G.lord ? '井口の町で家に火をつける' : rt.def.taskText(rt, '井口の町の家三軒に火を放つ'),
        count: (rt) => F(rt).step === 1 && F(rt).lit < NEED && !rt.G.lord ? [F(rt).lit || 0, NEED] : null,
        countUnit: '軒', check: (rt) => won(rt) || (F(rt).step || 0) >= 2 },
      { kind: 'stage', k: 1, text: '鹿垣で城兵を退ける', noun: '麓の鹿垣', check: (rt) => won(rt) || (F(rt).step || 0) >= 3, groups: (rt) => [F(rt).ote, F(rt).ote2].filter(Boolean) },
      // 物差し12/12①（t65）：七曲りと木戸の二行を一行に（右上の目標 7→6・?k1212in=0 で前）
      ...(K1212IN_OFF ? [
      { kind: 'stage', k: 2, text: '七曲りを登り、大手の木戸へ進む', noun: '七曲り', check: (rt) => won(rt) || !!F(rt).tsukeGate || (F(rt).step || 0) >= 4 },
      // 11/18 クラウドせ：木戸を抜けた後の入口曲輪・中枢曲輪の段（ninomon.js）は段番号が三のまま。木戸の行が「13/14」で四分近く残り、右上の一行が今の戦いと食い違った
      { kind: 'stage', k: 2, text: '大手の木戸の守りを破る', noun: '大手の木戸', check: (rt) => won(rt) || !!F(rt).k15Nino || (F(rt).step || 0) >= 4, groups: (rt) => (F(rt).oteGate ? [F(rt).oteGate] : []) },] : [
      { kind: 'stage', k: 2, text: '七曲りを登り、大手の木戸を破る', noun: '大手の木戸', check: (rt) => won(rt) || !!F(rt).k15Nino || (F(rt).step || 0) >= 4, groups: (rt) => (F(rt).tsukeGate && F(rt).oteGate ? [F(rt).oteGate] : []) }]),
      // おかしい所 262（12/10 クラウドさ）：一つの行の字が「入口曲輪へ登る」→「中枢曲輪の守りを崩す」と替わり、番号が5のまま二度出た→二つの行に分け 5→6 と進める（?k262=0 で前）
      ...(K262_OFF ? [{ kind: 'stage', k: 3, text: '上の曲輪を一つずつ取る', noun: '入口曲輪',
        textOf: (rt) => F(rt).dp?.cur?.s?.kind === 'fight' ? '中枢曲輪の守兵を退ける' : '入口曲輪へ登る',
        check: (rt) => won(rt) || F(rt).k15Nino === 'done' || (F(rt).step || 0) >= 4 }] : [
        { kind: 'stage', k: 3, text: '入口曲輪へ登る', noun: '入口曲輪',
          check: (rt) => won(rt) || F(rt).dp?.cur?.s?.kind === 'fight' || F(rt).k15Nino === 'done' || (F(rt).step || 0) >= 4 },
        { kind: 'stage', k: 3, text: '中枢曲輪の守兵を退ける', noun: '中枢曲輪',
          check: (rt) => won(rt) || F(rt).k15Nino === 'done' || (F(rt).step || 0) >= 4 }]),
      // 01/01 iMac JPjoy：終幕（F.ending・火が上がってから勝ちの札まで 26〜30 秒）の間、右上の札だけが済んだ「本丸の小屋に合図の火を放つ」へ戻っていた（描かず 4/4 本。下知は「任務は達成」）。
      //   終幕の間は下知と同じ字にする。字が替わるだけ（段・兵・印・刻は触らない）。?k0101ef=0 で前
      { kind: 'stage', k: 3, text: '本丸の小屋に合図の火を放つ', noun: '本丸', check: won, ...(K0101EF ? { textOf: (rt) => (F(rt).ending ? '任務は達成。仲間と持ち場を守ろう' : '本丸の小屋に合図の火を放つ') } : {}) },
    ].map((g) => ({ ...g, sec: 900 }));
  },
  introSides: { a: '織田 約一万二千', b: '斎藤 約四千' },   // 三人衆の約二千は翌日に参着（始まりの数とそろえる。critic60 十二1）
  nameRange: 60, // 藤吉郎・柴田・三人衆・日根野の名は遠くからも出す（九3・五2）
  nearbyAllySignLimit: 0,
  noDodgeCard: true,
  inouFeel: true, // 当たりは音・よろけ・血で返し、空振りは鳴らさない（player.js）。
  pacingCap: 1380,   // 11/10：七曲りの登りを十四分まで認める分、共通の十八分を二十三分へ
  missions: ['木下藤吉郎と話す', '井口の町の家に火を放つ', '麓の鹿垣で城兵を迎え撃つ', '七曲りを登り、大手の木戸へ進む', '本丸の守兵を仲間と退ける', '本丸の小屋に合図の火を放つ'],
  // 右上の目標の下の数（kaito 11/2 W：何軒中何軒に火を付けたか）
  goalNowCount(rt) { const F = rt.flags; return F.step === 1 && !rt.G.lord && F.lit < NEED ? `家 ${F.lit || 0}／${NEED}` : ''; },
  missionHeading(rt) {
    const F = rt.flags;
    if (F.ending) return '任務は達成。仲間と持ち場を守ろう';
    if (F.retreatMarked) {
      if (F.step === 3 && !F.tsuke) return '声をひそめ、味方の後ろへ';
      return '仲間の後ろへ下がれ';
    }
    if (F.regroup && F.step === 2) return '鹿垣の旗へ戻ろう。仲間と並ぼう';
    // 右上の一行も詳しい札と同じ判定を使い、済んだ仕事へ戻さない。
    return this.taskText(rt, this.missions[this.missionOf(rt)]);
  },
  missionOf(rt) {
    const F = rt.flags, ph = rt.phase;
    if (ph === 'end') return 5;
    if (ph === 'honmaru') {
      if (F.sig) return 4;
      revealName(rt, '斎藤龍興'); return 4;
    }
    return ph === 'karamete' ? 3 : ph === 'ote' ? 2 : ph === 'burn' ? 1 : 0;
  },
  // 民は描画専用。兵の名簿・人数・当たり・戦功には入れない（war_people.js）。
  // 10/30 iPhone の作りだけ：動く影は二コマに一度描き直す（main.js drawScene。影の描きと影の巡回で一コマの一割近く）
  // 10/30 iPhone の作りだけ：動かない小物の束を 64m の升・三つからにして、描く回数を減らす（static_batch.js）
  ...(MEM_TIGHT ? (/[?&]k1820sbi=1(&|$)/.test(typeof location !== 'undefined' ? location.search : '') ? { staticBatchCell: 256, staticBatchMinN: 2 } : { staticBatchCell: 64, staticBatchMinN: 3 }) : {}),   // 12/30 K1820：?k1820sbi=1 で升 256m・最少 2（描く回数 195 → 177・三角同じ）。形の記憶が +10MB・GPU へ送る量が +4MB 増えるので既定は前のまま（docs/specs/k1820_kaisuu_1229.md 続き三）
  civilianCrowd: {
    bounds: { minX: -176, maxX: 176, minZ: -176, maxZ: 176 }, bands: CIVILIAN_BANDS,
    openCache: 0.3,   // 民の逃げ道の地面の調べを 30cm の格子で使い回す（war_people.js lightOpen。戦の計算の七割を占めていた）
    // 10/30 iPhone の作りだけ：逃げる民の道探し（一回が重い）を間引く。塞がれて立ち止まる人は毎コマから1秒ごと、
    // 歩く人の探し直しは0.6秒から1.2秒ごと（war_people.js stuckRecheck・fleeSearchInterval）。危険が迫ればすぐ探す。
    // 近景の形を持たない 40m より遠い民の道探しは1秒に一度まで（war_people.js farSearch）。
    // 真っすぐの一歩が通れば脇の向きは調べない（firstClearStep）。一コマに探すのは四人まで（searchPerFrame）。
    ...(MEM_TIGHT ? { stuckRecheck: 1, fleeSearchInterval: 1.2, farSearch: 40, firstClearStep: true, searchPerFrame: 4 } : {}),
    // 決着後の終幕でも町の火は残る。家に残る者の警戒と南への避難を続ける。
    evacuateAfterBattle: true,
    // 家や踏み跡と同じ描画面へ足を据える。通行・兵の警戒に使う地形は保つ。
    drawHeight: drawGroundAt,
    // 山上の守備兵の平均位置ではなく、それぞれの町外れから井口の騒ぎを見る。
    // 近景も七人の使い回しのまま、町人・商人・年寄りを百姓の姿で代用しない。
    nearKinds: ['farmer', 'townsman', 'merchant', 'woman', 'child', 'monk', 'elder'],
    // 同じ身分の近景が使用中なら共用の軽い姿を保つ。空いた百姓の姿へ着替えさせない。
    strictNearKinds: true,
    // 列が見物場所へ張り出した時は、川の東岸・里の脇へ続く退き道の手前で見物する。
    // 水や家を横切らず、元の場所から二十四歩以内。民の上限は増やさない。
    watchPlacementDistance: 24,
    // 寺や町外れの最初の角が兵に近ければ、その先の道端まで探す。
    // 見物を始めた角から南へ逃がし、通過済みの角へ引き返させない。
    followWatchEscape: true,
    // 見物の立ち位置から退き道の次の角まで、水や家を横切らずに出られること。
    checkWatchEscape: true,
    // 立つ所だけでなく、最初の角まで兵の列を横切らず退ける道端で見物する。
    checkWatchEscapeSoldiers: true,
    // 交戦中の兵や大火の警戒も逃走時と揃え、初めは安全な道端から見物する。
    checkWatchDanger: true,
    // 町・寺・村の戸口も最初の角へ出られる位置にする。家の脇から六歩以内で探す。
    // 女・子・年寄りが配置の散らばりで軒の反対側へ回り、逃げ出せなくなるのを防ぐ。
    doorPlacementDistance: 6, checkDoorEscape: true,
    avoidLightArmies: true, avoidClashes: true, scanIndividuals: true,
    // 頭上の曲輪や別の尾根の兵を、麓の路地にいる兵として扱わない。
    // 八歩以内の高さにいる兵は従来どおり警戒する。地形を縮めた遊び上の目安。
    soldierHeightClearance: 8,
    // 主人公の刀・槍だけでなく、弓を引く姿や鉄砲の発射も町・寺・里の者が警戒する。
    watchPlayerCombat: true,
    // 兵の短い発砲も見落とさず、撃った直後に的を失っても民は遠巻きに退く。
    rememberSoldierCombat: true,
    // 南へ逃げる途中も、進んでくる兵・乱戦や新しい火で路地が塞がれたら一歩を選び直す。
    recheckEscapeStep: true,
    // 兵が去り火も落ちた路地では、古い危険を避け続けず南の退き道をたどる。
    followRouteWhenCalm: true,
    // 曲がった路地で退く向きが塞がれた時だけ、安全な脇道も探す。
    // 兵・火・水・家の通行判定は保ち、危険からの距離だけで戸口に閉じ込めない。
    allowSafeRouteDetour: true,
    // 延焼や兵で生活道の角が塞がれたら、通れる次の道へ手前から回り込む。
    // 寺・町・里の南への退き道は保ち、家や川を横切る近道は選ばない。
    bypassUnsafeRouteCorner: true,
    // 民家の大火だけでなく、道端の焚き火も避ける。兵の手の松明は兵との距離で避ける。
    fireSize: 1,
    // 逃げる先の判定と歩行中の見直しで、すべての火から同じ十歩を空ける。
    // 一番近い火だけを見て、隣の燃える家や焚き火へ逃げ込ませない。
    fireClearance: 10,
    // 強風の日の町の大火は遠巻きの民や南の里にも見えるとする推定。
    // 南の里の見物人は町から八十〜百三十歩ほど離れる。延焼を待たず、大火を見て退く。
    // 町家の炎は一・四と一・七。二以上を待つと、町が燃えても里の者が見物を続ける。
    // 焚き火（一・三）や松明（〇・四）とは分け、退く一歩の安全判定は近い火だけを見る。
    fireAlarm: { size: 1.4, radius: 140 },
    // 路地を逃げる隣人の声が近くの戸口にも届く。距離は遊び上の推定。
    // 町・寺・里の者は兵を直に見るまで待たず、指定済みの南の道へ退く。
    neighborAlarmRadius: 18,
    // 大火から退く途中は、見物をやめた時と同じ範囲で家族の待ち止まりを避ける。
    waitFireAlarm: true,
    // 家や寺の戸口へ兵が迫っても、既存の南への避難路へ退けるようにする。
    retreatFromSoldiers: true,
    // 町外れや川沿いで兵・火を迂回したら、越えた角へ戻らず南の退き道を続ける。
    passRouteCorners: true,
    // 路地の角を省く前に次の目印まで通れるかを見る。先の家・塀へ向けて角を捨てない。
    // 次の路地を見通せない時は、町・寺・村の角まで歩幅を詰めてから曲がる。
    checkFullEscapeCorner: true,
    // 川の東岸・南の町外れも、兵や火が迫る間は退避済みにしない。
    safeRouteExit: true,
    // 南の退き口が塞がれた時は、同じ南端の近い脇へ退く。川を渡る道や
    // 里の家・急斜面を横切る道は共通の通行判定で除く。避難口の幅は推定。
    routeExitOffsets: [16, -16, 32, -32, 48, -48],
    // 退き口までの道に兵や火が入った時も、家族全員が歩ける別の退き口を選ぶ。
    checkRouteExitApproach: true,
    // 町・寺・里の家族は、子や年寄りを置き去りにせず南の退き道を走る。
    keepFamiliesTogether: true,
    // 路地で離れた家族は、安全な道端で六歩以内に揃うまで待つ。
    familyWaitDistance: 6,
    // 家の角や寺の塀越しに近く見えても、生活道で遅れている子・年寄りを待つ。
    familyFollowPath: true,
    // 町・寺・村から川沿いへ合流しても、前の人をすり抜けず空いた脇へ退く。
    keepCivilianSpacing: true,
  },
  // 視点へ入り込む一人だけ全身を避け、隣の味方の顔や具足を透かさない。
  nearAllyFadeRadius: 1.1,
  nearAllySolidBody: true,
  nearAllyHorseFade: true,
  nearAllyBodyOnly: true,
  // 屋根や壁を画面の四角で切らず、視点の直近だけ既存の距離の処理で避ける。
  nearSceneryScreenCut: false,
  nearLongWeaponRadius: 2.8,
  nearHoroRadius: 3.8,
  nearHoroHide: true,
  battleVoices: { lines: { ally: { order: ['組頭「藤吉郎の旗に続け。列を離れるな」', '組頭「道を確かめ、前の仲間と並べ」'] } } },
  botOrders: true, // 道・木戸・供・退き口は、この戦の下知に従う。
  compactIntro: true,
  // 自分は足元の輪とひし形。相手の囲みや行き先の旗と形で分ける。
  compactPlayerSign: true,
  playerSignMinScale: .55,
  playerSignScale: .55,
  compactFieldGuides: true,
  // 具足と手足を白い人形で覆わず、敵の刀・味方の丸・自分の足元で見分ける。
  noUnitContrast: true,
  compactCombatGuides: true,
  groundCombatMarkers: true,
  compactFloorGuides: true,
  // 手前の騎手や旗を視点から避けた時は、空の旗枠を残さない。
  visibleFlagGuides: true,
  // 家や退き口の大輪で地面と兵を覆わず、中心の印だけを残す。
  smallTaskAreas: true,
  smallRetreatAreas: true,
  taskAreaFootRing: true,
  // 止血後に残る手足の傷だけで、登る道の案内を退避へ替え続けない。
  retreatForLimbWounds: false,
  keepRetreatReason: true,
  keepWoundRetreatReason: true,
  retreatGuideLabel(rt, reached) {
    const u = rt.player.u;
    // 横持ちの狭い札でも、理由と動作を十一字以内で読めるようにする。
    // 手当ての操作と道沿いの退避は、省略して分からなくしない。
    if (u.wounds?.bleed > .0001) return reached ? '「手当て」を三秒長押し' : '出血。道なりに味方へ';
    if (u.hp < u.maxHp * .3) return reached ? '命が少ない。構えよう' : '命が少ない。味方へ退く';
    return reached ? '味方と構えよ' : '道なりに味方の後ろへ';
  },
  treatmentApproachLabel: '下がって 手当てしよう',
  retreatPathAllowed(rt, point) {
    // 手当ての場所も同じ歩幅で調べ、切岸を横切る直線へ案内しない。
    point.y = rt.world.heightAt(point.x, point.z);
    return inabaRetreatReachable(rt, point);
  },
  // 共通の退避は本人の行き先も読む。通常の移動では本人を除外するため、
  // 退く時だけ兵と同じ曲がり角をたどらせる。ほかの戦には持ち越さない。
  botRetreatWay(rt, point) {
    return inabaMoveWay(rt.army, rt.player.u, point, rt.flags.step === 3);
  },
  botRetreatStepAllowed(rt, point) {
    point.y = rt.world.heightAt(point.x, point.z);
    return inabaRetreatReachable(rt, point);
  },
  // 傷ついた味方の救援だけで、山道や火付けの行き先を上書きしない。
  keepRescueTaskLabel: true,
  // 火付け後に共に戦う味方を一人示す。命令や戦力は変えない。
  rescueGuideTarget(rt) {
    const F = rt.flags;
    if (F.step !== 1 || F.lit < NEED || F.clearT === undefined || F.ending || F.regroup || F.retreatMarked) return null;
    const p = rt.player.u.pos;
    if (F.helpGuideAt > rt.t && F.helpGuideUnit?.alive && !F.helpGuideUnit.gone &&
        !F.helpGuideUnit.fleeing && !F.helpGuideUnit.woundOut &&
        Math.hypot(F.helpGuideUnit.pos.x - p.x, F.helpGuideUnit.pos.z - p.z) < 40) return F.helpGuideUnit;
    F.helpGuideAt = rt.t + .5;
    let best = null, score = Infinity;
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.fleeing || u.woundOut || u.isPlayer || u.isStruct || u.civ || u.team !== rt.player.u.team) continue;
      const distance = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      if (distance >= 40) continue;
      const fighting = u.target?.alive && u.target.team !== u.team;
      const d = distance - (fighting ? 12 : 0) - (u === F.helpGuideUnit ? 6 : 0);
      if (d < score) { best = u; score = d; }
    }
    F.helpGuideUnit = best;
    return best;
  },
  // 角へ近づいても地面の印で人の全身を覆わない。向きと先端は保つ。
  cornerArrowMaxPixels: 64,
  // 振り向く説明は一度に四秒まで。その後も端の方向印は残す。
  dodgeTurnDuration: 4,
  // 町の敵が動き始めた後も、見回す練習だけで戦の時計を止め続けない。
  pauseTurnPractice: false,
  pacingWait: inabaPacingWait,
  // 11/18 クラウドし：本丸で足元へ移した合図の火の印の上で、退く城兵三組に囲まれた（mobbed）間は長押しの札が消え、
  //   act bot が印の上で三十秒立ったまま斬られ倒れた（682秒・命86→0）。火は一息（1.6秒）で上がり戦が終わるので、命が三割あれば囲まれても付けられる
  fireWorkAllowed: (rt, it) => it.id === 'sig' && rt.player.u.alive && rt.player.u.hp >= rt.player.u.maxHp * 0.3,
  fireRescueAllowed: (rt, it) => inabayama.fireWorkAllowed(rt, it),
  // 搦手の細道は伏兵と守兵が続き、道の外へ逃げ場が無い。五戦目の受ける傷を五割五分に、戦わない間は少しずつ戻す（10/28 bot が登りの伏兵で倒れ続けた）。
  playerTaken: 0.55,
  playerRegen: 0.015,
  dodgeTurnLabel: (rt, right, touch) => `${touch ? '画面を' : ''}${right ? '右' : '左'}へ${touch ? 'なぞる' : '向く'}`,
  keepDestinationTask: true,
  // 曲がり角の下知を「この旗へ」で上書きせず、歩数は任務札の一か所にまとめる。
  keepFlagTravelTask: true,
  hideGuideSteps: true,
  namedGuideMarkers: true,
  travelGuideLabel(rt) {
    const F = rt.flags;
    if (F.retreatMarked) return '退き口の印へ';
    if (F.step === 1 && F.townSoundWait) return '町の出口の印へ';
    if (F.step === 1 && F.lit < NEED) return rt.G.lord ? '家の敵を倒せ' : '井口の町の家へ';
    if (F.step === 1 && F.lit >= NEED) return F.townTarget && !gone(F.townTarget) ? '印の守兵へ' : '味方の旗へ';
    if (F.step === 2) return F.regroup ? '味方の旗へ' : F.holdArrived ? inabaSallyWait(rt) || '鹿垣の中の敵を倒せ' : '鹿垣の旗へ';
    if (inabaWoodGateWait(rt)) return '木戸前で仲間と並ぼう';
    if (F.step === 3 && F.tsuke) return F.tsukeGate ? '木戸の守りへ' : F.nanaGuide?.returning ? '道の中央へ' : '七曲りの次の角へ';
    if (F.step === 3) return F.karaGuideMarked
      ? F.karaGuide?.returning ? '道の中央へ' : F.karaGuide?.fighting ? '近い守兵へ' : '道の印へ'
      : '木戸の守りへ';
    if (F.step === 4) return F.sig ? inabaSignalDetour(rt) ? '建物の外の道へ' : '火の印の小屋へ' : '印の守兵へ';
    return '味方の旗へ';
  },
  // 地面に引く白い長い矢印（足元からの道筋）は出さない（10/29）。行き先は共通のピンで示す。
  // 小地図では登っている裏道を残す。高さの違う大手・百曲りを重ねない。
  // 開いた全図では全ての道を読める。配列は設営前に一度だけ作り、使い回す。
  mapPaths: (rt, small) => small && rt.flags.step === 3 ? (rt.flags.tsuke ? INABA_NANA_MAP : INABA_CLIMB_MAP) : INABA_PATHS,
  introTaskFirst: true, // 人物紹介より先に、初めの行き先と勝つ条件を読めるようにする。
  introPeopleFolded: true,
  // 11/6 fix61（kaito 五4・九7）：始まりの札は二三行。操作の案内・ひらがなに開いた字・断り書きは書かない。
  introText: () => '西美濃三人衆が織田に付いた。強い風の日、信長は瑞龍寺山へ駆け上がり、井口の町に火を放つ。翌日、鹿垣で稲葉山城を囲む。',
  immediateTaskChanges: true, // 道へ戻る下知は、携帯の畳んだ任務にもすぐ出す。
  // 合図は各段の下知から鳴らす。「敵を退けよ」を味方の退却と誤読せず、裏道で自動の太鼓を鳴らさない。
  // 忍び用の quiet は遠景の兵も隠すため使わず、兵の数と乱戦は保つ。
  armySignals: false,
  // 火付けと道の下知を、近くの射手による空き地への退避案内で隠さない。
  // 深手の時は、この戦で歩ける所を調べた味方の後ろの退き口を優先する。
  // 守兵と戦う段と矢の落下範囲の警告は、共通の案内を残す。
  routeGuidePriority(rt) {
    const F = rt.flags;
    if (F.ending) return false;
    return !!F.retreatMarked || !!F.regroup || F.step === 0 || F.step === 1 ||
      F.step === 3 && !inabaClimbGuideEnemy(rt) && (!F.guardOn || gone(F.kguard) || !inabaAtWoodGate(rt)) || F.step === 4 && !!F.sig;
  },
  combatTaskLabel: (rt) => inabaClimbGuideEnemy(rt) ? 'この敵を倒そう' : '',
  enemyTaskLabel: () => 'この人を倒す',
  noWake: true,   // 城の部隊が本物の兵を受け持ち、遠景から重ねて増やさない。
  goalSignBare: true,   // 真上の▼に「ここを攻める」「この人について行く」の字を添えない（kaito 11/4 BL3・字は使わない）
  fireGuideBare: true, // 家への移動は炎の印だけ。届いた時だけ火付けの操作を出す。
  // 行き先は頭上の金の▼一つだけ。共通の行き先のピン（旗の白い枠と下向きの矢印）を重ねない（藤吉郎の頭上に印が二つ出た・check60 五3・AV15。金ヶ崎・姉川と同じ）
  goalSignOnly: true,
  // 大手の木戸（七曲りの上がりきった所）：喰違虎口・横矢の張り出し・丸馬出し・逆茂木を共通部品で組む（battle.js が組み、毎コマ動かす）。
  // 木戸は開いたまま（攻め手と城兵の道筋を塞がない）。寄せ手が近づくと馬出しの脇の口から城兵が突き、引く所を追えば付け入り。
  // 西の端は裏道の口を空ける（旧の柵と同じ西二十まで）。山の土の城なので塀は柵、堀は掘らない。縄張りは推定。
  siegeKit: {
    plan: { x: OTE.x, z: OTE.z, rot: 0, W: 18, koguchi: 'kuichigai', yokoya: { at: 11, w: 4.5, d: 3 }, moat: false, kirigishi: 0,
      // K291（docs/books/shiro_semekata_tsukurikata.md・master_shiro.md）：馬出し（特に武田系の丸馬出し）は1570年代以降。永禄十年の稲葉山には置かず、喰違いの口・横矢・逆茂木・柵だけにする
      umadashi: false, sakamogi: { at: 7, canPlace: inabaGateSakamogi }, shiyori: false },
    build: { team: 1, wall: 'saku', umadashiWall: 'saku', wallHp: 520, gateHp: 460, fire: { hurt: () => INABA_TSUKE.on && !INABA_TSUKE.gate ? 0 : .25, near: 90, close: 18, base: 1, peak: 4.5 } },
    // 付け入りの登りの間は、逃げ上る味方の背に付く者を狭間から狙えない（味方を撃つ）。自分への当たりは木戸の前の斬り合いから（矢玉の雨は味方の列へ降り続ける）。
    // 七曲りの上の折れで四十秒狙われ続け、木戸へ着く前に倒れた（11/5 bot・馬出しの脇の狭間から百十）
    open: true, stayOpen: true,
    // 打って出るのは二度まで（11/4：三十四秒ごとに出直し、七曲りの上の折れで四分斬り合いが終わらなかった）
    sorties: [{ fight: 14, again: 34, outs: 0, onOut() { if (++this.outs >= 2) this.again = 0; },
      group: (rt, K) => enemyGroup(rt, { fixed: true, faction: 'saito', name: '木戸前の兵', anchor: { ...(K.at.uma || K.at.gateOut) }, facing: 0, order: 'hold', width: 4, aggro: 4, morale: 80, fleeDir: { x: 0, z: -1 }, formation: 'yari', historicalOrders: true },
        [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }]),
      // 付け入りの登りの間は、木戸の前の斬り合いが始まるまで出ない（下の折れを登る自分一人へ上から突き下ろし、列より先に倒れた・11/4）
      // 町・鹿垣の段で先に出た兵も登り道へ残るため、出撃そのものを木戸への到着後に限る。
      when: (rt) => { const u = rt.player.u, F = rt.flags; return rt.t > 12 && u.alive && F.step >= 3 && !F.tsuke && Math.hypot(u.pos.x - OTE.x, u.pos.z - OTE.z) < 60; } }],   // 11/10：付け入りでは出ない（木戸に着いた途端に横から出て、act が四回とも木戸の口で倒れた。木戸の守りと井楼で足りる）
  },
  // 斎藤勢が瑞龍寺山の信長の本陣を突いた記録はない。町の焼き討ちの最中に本陣の守りへ呼び戻さない。
  noTaishoRaid: true,
  // 12/06 クラウドわ K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）が町の麓で斎藤龍興の本陣と斬り合っていた。
  //   布陣の表（docs/fujin/inabayama.md）では龍興の旗本・馬廻は本丸、二の丸も城の上。麓へ打って出たのは大手の日根野弘就と東の尾根の長井道利。
  //   斬り合う翼は日根野・長井・大手の斎藤勢を先に、本丸・二の丸の家は二線・奥に立つだけ。味方の翼は大手の柴田・丹羽・森・坂井を先に
  sayu: {
    first: /日根野|長井|大手の斎藤勢|大手の新手|城から下りた|柴田|丹羽|森可成|坂井/,
    still: (name) => /龍興|本丸|旗本|馬廻|御殿|主殿|二の丸|居所/.test(name),
  },
  uchisute: true, // 火付けと攻城を急ぐ。首を集める札を出さない。
  // 普通・易では、槍が重なっても満身から十八秒以上は退く余地を残す。
  meleeGrace: { rate: 0.05, burst: 0.08, interval: 4 },
  // 列や建物の当たりを残し、組の脇の空いた所から始める。
  // 稲生の標準（kaito 10/23）：小地図・足元の輪・浮かぶ字の札を出さず、行き先のピン・敵の頭上の▼・右上の任務一行に絞る。
  noControlsHelp: true,   // 操作の字は尾張の戦で覚える。この戦では出さない
  missionStyle: 'field',   // 敵は共通の刀、味方は旗。ピンは判定地点に固定する。
  noPlayerFoot: true,
  noFieldMap: true,
  // 11/6 fix61（kaito 九3・十二1）：両軍の今の兵の数の棒は上に常に出す（hideArmyPeek をやめた）
  foeMarks: true,
  enemyTriangleSigns: true,
  missionPinCaption: '',
  // 段全体の説明ではなく、今の下知と同じ人・門・曲がり角を指す。
  goalTargetOverride(rt) { return this.missionPin(rt); },
  goalSignAction(rt, text) {
    return this.taskText(rt, text);
  },
  keepTaskLabel: true,
  // 藤吉郎（28,104）と金華山の間を向いて立つ。両方が最初の画面に入る（10/28）。
  spawn: { x: 44, z: 112, heading: Math.atan2(-0.65, -0.76) },
  // 身の回りの当時の場（timeslip_field.js）。公記の強風は放火の日の記事で、八月十五日の開城日の天候ではない。
  // 井口の城下の往来は乾いて踏まれ、焼き払いの土埃が流れる。辻と木戸ほど倒れた槍・矢・斎藤方の旗が多い。
  // 置くのは城下（z 26 より南）だけ。家と寺の床、山の上の曲輪には置かない。
  timeslip: {
    // 町の均した庭と道の境でも、草・落ち物・踏み跡を実際に描く面へ据える。
    drawGround: true,
    wet: 0, dust: 0.9, trample: 0.3, debris: 0.9, arrows: 0.7,
    // 地の草は絵の板でなく共通の細い葉の株。町の空き地と道の脇に株を寄せる（10/30 地の草が平らな色だけ）。
    grass: 0x78824e, grassTints: [0xffffff, 0xe8dcaa, 0xccd09a], grassH: 0.62, tallGrass: 1, grassShape: 'blade',
    clusterGrass: true, crushedGrass: true,
    flagColors: [0xe2ded2, 0x2a2826, 0x3a4a6a],
    fights: [[26, 80, 30], [22, 52, 28], [24, 34, 22]],
    skip: (x, z) => z < 26 || Math.hypot(x - TERA.x, z - TERA.z) < 12 || HOUSES.some(([hx, hz]) => Math.abs(x - hx) < 6 && Math.abs(z - hz) < 5),
  },
  taskText(rt, text) {
    const F = rt.flags, it = rt.nearestInteract();
    if (F.ending) return '任務は達成。仲間と持ち場を守ろう';
    // 01/01 自動の目「札『井口の町の家三軒に火を放つ』が進まない」：三軒は付いていて、町の出口の段（machi_deguchi.js）の七十五秒の間、右上の札と下知が済んだ火付けの字のままだった。今の行いの字にする（?k0101mf=0 で前）
    if (K0101MF && F.k15Machi === 'on' && F.dp?.on && !F.retreatMarked) return '町の出口で斎藤の新手を退ける';
    // 曲輪の任務中は、済んだ町や木戸の下知で今の目標を覆わない。
    if (F.dp?.on || F.retreatMarked || F.regroup && F.step !== 3) return text;
    if (F.step === 0) return '木下藤吉郎に近づいて話す';
    // 全ての守兵が退いた後は、新手待ちや交戦の案内で出口への下知を隠さない。
    if (F.step === 1 && F.townSoundWait) return '町の出口で仲間と列を整える';
    // 新手を待つ間は、敵のいない印や竹束を置く操作へ呼ばない。
    if (F.step === 1 && F.townWaiting) {
      if (F.kinoU.alive && rt.distTo(F.kinoU.pos) > 8) return '藤吉郎の旗へ戻り、仲間と新手に備える';
      return '旗の横で並ぼう。次の敵を討とう';
    }
    if (inabaWoodGateWait(rt)) return '木戸前で仲間と並ぼう。列がそろったら本丸へ';
    // 道の外では、竹束や近い守兵の案内より安全な足場を先にする。
    if (F.step === 3 && F.tsuke) {
      if (inabaClimbGuideEnemy(rt)) return '近い敵を仲間と追い払おう';
      return F.tsukeGate ? '大手の木戸の城兵を仲間と退けよう' : '七曲りを登り、大手の木戸へ進む';
    }
    if (F.step === 3 && F.karaGuideMarked && F.karaGuide?.returning) return '崖を避け、裏道の印へ戻る';
    // 竹束の操作が火付けより先に選ばれる。町でも先に手を空ける。
    if (F.step === 1 && F.carry && F.lit < NEED && !rt.G.lord) return 'まず「竹束を据える」を長押し';
    if (F.step === 4 && F.sig && F.carry) return 'まず「竹束を据える」を長押し';
    // 道を歩く時は道案内を保ち、槍を交える時だけ手を空ける操作を優先する。
    if (F.carry && (F.step === 1 || F.step === 2 && F.holdArrived && !inabaSallyWait(rt)
      || F.step === 3 && (F.karaGuide?.fighting || F.guardOn && !F.karaGuideMarked)
      || F.step === 4 && !F.sig)) return 'まず「竹束を据える」を長押し';
    // 放火後も守兵がいる間は、その印へ案内する。
    if (F.step === 1 && F.lit >= NEED) return '井口の町で印の守兵を仲間と退ける';
    if (F.step === 1 && rt.G.lord) return '井口の町で守兵を退け、火付けを守る';
    // 最後の合図は、信長で遊ぶ時も本人が火を付ける。
    if ((F.step === 1 && F.lit < NEED && !rt.G.lord) || (F.step === 4 && F.sig)) {
      const fire = it && (F.step === 1 ? /^h[0-9]+$/.test(it.id) : it.id === 'sig');
      return fire ? `「${it.label}」を${it.hold ? '長押し' : '押そう'}`
        : F.step === 1 ? '井口の町の家へ'
        : inabaSignalDetour(rt) ? '建物の外の道を回って、小屋の印へ' : '火の印の小屋へ';
    }
    // 集合・新手待ち・交戦の下知を、畳んだ任務でも区別する。
    if (F.step === 2 && F.karaWaiting) return '鹿垣の中で仲間と並べ';
    if (F.step === 2) return !F.holdArrived ? '鹿垣の旗へ進め'
      : inabaSallyWait(rt) || '鹿垣の内で仲間と城兵を退ける';
    // 七曲りの途中を木戸前の戦いと呼ばず、道の印と同じ行いを示す。
    if (F.step === 3 && F.tsuke) return F.tsukeGate ? '大手の木戸の城兵を仲間と退ける'
      : F.nanaGuide?.returning ? '七曲りの道の中央へ戻ろう' : '七曲りの道の印をたどり、大手の木戸へ';
    // 遠い先頭の状況より、自分の足元の道と守兵を案内する。
    if (F.step === 3 && F.karaGuideMarked) {
      const q = F.karaGuide;
      if (!q) return '藤吉郎の列について登ろう';
      // 敵の印と同じ相手を示し、道案内と戦う下知を食い違わせない。
      if (inabaClimbGuideEnemy(rt)) return '近い敵を仲間と追い払おう';
      const p = rt.player.u.pos, distance = Math.hypot(p.x - q.x, p.z - q.z);
      const steps = Math.max(1, Math.round(distance));
      // 遠くでは次の角を予告し、手前で曲がる向きを伝える。
      // 最後の角と到着時は、木戸前への案内と一歩進む案内を保つ。
      if (distance >= 1 && distance <= 8 && !q.lastCorner) {
        let corner = F.karaNext || 1;
        for (let i = 1; i < corner; i++) {
          if (Math.hypot(q.x - KARA_TRAIL[i][0], q.z - KARA_TRAIL[i][1]) < 0.2) { corner = i; break; }
        }
        const a = KARA_TRAIL[corner - 1], b = KARA_TRAIL[corner], c = KARA_TRAIL[corner + 1];
        if (a && b && c) {
          const turn = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
          if (Math.abs(turn) >= 0.01) {
            const side = turn < 0 ? '左' : '右';
            return distance <= 5 ? `印で${side}へ曲がろう` : `次の角で${side}へ（あと${steps}歩ほど）`;
          }
        }
      }
      return distance < 1 ? '道の印の先へ一歩進もう'
        : distance > 8 && !q.lastCorner ? '道の印へ進もう'
        : `印の${q.lastCorner ? '木戸前' : '曲がり角'}へ（あと${steps}歩ほど）`;
    }
    if (F.step === 3) return '仲間と木戸の敵を退けよう';
    if (F.step === 4 && !F.sig) return F.honTarget && !gone(F.honTarget)
      ? `印の${F.honTarget.name}を仲間と退けよう` : '本丸の守兵を仲間と退ける';
    return text;
  },
  treatmentHouses(rt) { return rt.flags.houses; },
  waitOrderLabel: (rt, reached) => reached ? inabaSallyWait(rt) || '鹿垣の中の敵を倒せ' : '鹿垣の旗へ進め',
  waitTravelLabel: () => '鹿垣の旗へ進め',
  // 案内だけに使う持ち場。兵の人数・動き・勝敗の判定は変えない。
  defenseLine(rt) {
    const F = rt.flags;
    if (F.step !== 2 || F.ending || F.regroup || !F.holdArrived) return null;
    return F.holdGuideLine || (F.holdGuideLine = {
      x: -4, z: SHIKA_Z, halfWidth: 34, depth: 14, flagZ: SHIKA_Z + 5,
      keepVisibleWithEnemy: true, flagOnly: true, label: '鹿垣の内で城兵を迎え撃て',
    });
  },
  cornerEnemyGuide: true,
  objectiveEnemies(rt) {
    const F = rt.flags, marks = F.holdEnemyMarks || (F.holdEnemyMarks = []);
    if (F.dp?.on) {
      const enemy = F.dp.cur?.s.kind === 'move' && !F.dp.cur.arr ? null : nearestFoeOf(rt, F.dp.cur?.groups || [], true);
      marks.length = enemy ? 1 : 0;
      if (enemy) marks[0] = enemy;
      return marks;
    }
    if (F.step === 3) {
      const enemy = inabaClimbGuideEnemy(rt);
      marks.length = enemy ? 1 : 0;
      if (enemy) marks[0] = enemy;
      return marks;
    }
    if (F.step !== 2 || F.ending || F.regroup) { marks.length = 0; return marks; }
    if (F.holdEnemyScan > rt.t && (!marks.length || inabaFoe(marks[0]) && !marks[0].offscreen && sightScreenUnit(rt, marks[0]))) return marks;
    F.holdEnemyScan = rt.t + .2;
    const p = rt.player.u.pos;
    // 坂を下りて鹿垣の端へ回る城兵も、近づく先から▼で指す（11/3 kaito Z：迎える相手が分からなかった）
    let best = null, distance = 40;
    for (let i = 0; i < 3; i++) {
      const group = i === 2 ? F.oteReserve : i ? F.ote2 : F.ote;
      if (!group || gone(group) || group === F.ote2 && !group.sent) continue;
      for (const u of group.units) {
        if (!inabaFoe(u) || u.offscreen || !sightScreenUnit(rt, u)) continue;
        const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z) - (u === marks[0] ? 2 : 0);
        if (d < distance) { best = u; distance = d; }
      }
    }
    marks.length = best ? 1 : 0;
    if (best) marks[0] = best;
    return marks;
  },
  // 稲生の水準：倒す段の相手（頭上の▼・ピン・小さな地図で同じ一人）。
  missionSignTarget(rt) {
    const F = rt.flags;
    if (F.ending || F.retreatMarked) return null;
    if (F.dp?.on) return this.objectiveEnemies(rt)[0] || null;
    if (F.step === 4) {
      // 柵の向こうの相手は、口を通るまで▼で指さない（ピンが口を指す）。
      const u = nearestFoeOf(rt, honTargetGroup(rt), true);
      return u && !honGateStep(rt, u) ? u : null;
    }
    // 木戸の奥や別の折れに隠れた城兵へ印を出さず、見える兵がいなければ道の案内を保つ。
    if (F.step === 3 && F.tsuke) return F.tsukeGate ? nearestFoeOf(rt, [F.oteGate, F.nigeru], true) : inabaClimbGuideEnemy(rt);
    if (F.step === 3 && F.guardOn && !gone(F.kguard) && inabaAtWoodGate(rt)) return nearestFoeOf(rt, F.kguard, true);
    if (F.step === 3) return inabaClimbGuideEnemy(rt);
    if (F.step === 2) return this.objectiveEnemies(rt)[0] || null;
    if (F.step === 1 && F.clearT !== undefined) return nearestFoeOf(rt, F.townGuards, true);
    return null;
  },
  // 名のある守り（龍興の馬廻）の頭は、▼を大きくして目立たせる（稲生 5）。
  commanderTarget(rt) {
    const g = honTargetGroup(rt);
    if (!g || g !== rt.flags.tatsu) return null;
    for (const u of g.units) if (inabaFoe(u) && !u.offscreen && sightScreenUnit(rt, u) && (u.type === 'samurai' || u.type === 'busho')) return honGateStep(rt, u) ? null : u;
    return null;
  },
  // 戦いの最中も次の行き先を保ち、敵の近さでピンを消さない。
  missionPin(rt) {
    const F = rt.flags;
    if (F.ending) return null;
    // 二ノ門へ移っても段番号は三のまま。七曲りの古い印へ戻さず、今の曲輪の印を使う。
    if (F.dp?.on) {
      const marker = rt.markers.find((m) => m.id === 'dp');
      const current = F.dp.cur;
      // 到着すると共通の段が印を外す。待ち伏せを退ける間と息を整える間も、
      // 今の曲輪か木下隊を示し、済んだ七曲りの印へ戻さない。
      const pos = (marker && (typeof marker.pos === 'function' ? marker.pos() : marker.pos))
        || current?.goal || current?.at || (F.kinoU?.alive ? F.kinoU.pos : rt.player.u.pos);
      if (!pos) return null;
      const pin = F.depthPin || (F.depthPin = { key: 'dp', r: 1.5, hide: -2, always: true, silent: true, arrow: false });
      pin.marker = marker; pin.x = pos.x; pin.z = pos.z;
      // 入口曲輪・中枢曲輪の的が切岸の上の間は、道の次の角を指す（崖下へ真っすぐ寄らせない）
      const way = F.k15Nino === 'on' && ninoWay(rt.world, rt.player.u.pos, pos);
      if (way) { pin.x = way.x; pin.z = way.z; }
      // 12/05 クラウドす：act bot --mobile 470秒、入口曲輪に着いて共通の段が印を外した合間、ピンが段の的（切岸の上・歩けない地面）に立った。
      //   歩けない時は、的の回りで本人の側の一番近い歩ける所を指す（木戸の守りのピンと同じ寄せ方）
      const W = rt.world;
      if (W.walkable?.(pin.x, pin.z) === false) {
        let best = Infinity, bx = null, bz = null;
        const me = rt.player.u.pos, cx = pin.x, cz = pin.z;
        for (const r of [1.5, 3, 4.5, 6, 9, 12]) {
          for (let k = 0; k < 12; k++) {
            const x = cx + Math.cos(k * Math.PI / 6) * r, z = cz + Math.sin(k * Math.PI / 6) * r;
            if (W.walkable(x, z) === false) continue;
            const cost = r * 2 + Math.hypot(x - me.x, z - me.z) * .5;
            if (cost < best) { best = cost; bx = x; bz = z; }
          }
          if (bx !== null) break;
        }
        if (bx !== null) { pin.x = bx; pin.z = bz; }
      }
      return pin;
    }
    // 倒す段は、ピンを一番近い残りの敵の足元へ（稲生 4）。柵の向こうなら口を先に指す。
    // 槍が届いたら頭上の▼に任せ、ピンは消す。
    if (!F.retreatMarked && !F.regroup && (F.step === 4 && !F.sig || F.step === 1 && F.clearT !== undefined || F.step === 2 && F.holdArrived && F.oteCharging ||
        F.step === 3 && F.tsuke && F.tsukeGate && !gone(F.oteGate) ||
        F.step === 3 && F.guardOn && !gone(F.kguard) && inabaAtWoodGate(rt))) {
      // 鹿垣の段は、画面の外から回り込む城兵も先頭の一人を指す（11/3 kaito Z）
      const enemy = F.step === 4 ? nearestFoeOf(rt, honTargetGroup(rt))
        : F.step === 2 ? this.missionSignTarget(rt) || nearestFoeOf(rt, F.ote2?.sent && gone(F.ote) ? F.ote2 : F.ote) : this.missionSignTarget(rt);
      if (enemy) {
        const p = rt.player;
        if (p.inRange && p.rangeCueTarget === enemy) return null;
        const pin = F.foePin || (F.foePin = { r: .2, hide: .2, always: true, silent: true, arrow: false });
        const gate = F.step === 4 ? honGateStep(rt, enemy) : null;
        pin.marker = null; pin.key = gate ? 'honGate' : 'foe';
        pin.unit = gate ? null : enemy; pin.enemy = !gate; pin.approach = true;
        pin.follow = !gate; pin.footRing = false; pin.fire = false; pin.gate = !!gate;
        pin.defend = false; pin.waiting = false;
        pin.x = gate ? gate.x : enemy.pos.x; pin.z = gate ? gate.z : enemy.pos.z;
        pin.r = gate ? 2 : .2; pin.hide = gate ? 1 : .2;
        // 11/18 クラウドわ：act bot 367秒、大手の木戸の守りの一人が切岸の際（歩けない地面）に押され、ピンがその足元に立った。
        //   足元が歩けない時は、本人の側の一番近い歩ける所を指す（相手は頭上の▼のまま）
        const W = rt.world;
        if (!gate && W.walkable?.(pin.x, pin.z) === false) {
          let best = Infinity, bx = null, bz = null;
          const me = p.u.pos, ex = enemy.pos.x, ez = enemy.pos.z;
          for (const r of [1.5, 3, 4.5, 6, 9]) {
            for (let k = 0; k < 12; k++) {
              const x = ex + Math.cos(k * Math.PI / 6) * r, z = ez + Math.sin(k * Math.PI / 6) * r;
              if (W.walkable(x, z) === false) continue;
              const cost = r * 2 + Math.hypot(x - me.x, z - me.z) * .5;
              if (cost < best) { best = cost; bx = x; bz = z; }
            }
            if (bx !== null) break;
          }
          if (bx !== null) { pin.x = bx; pin.z = bz; pin.unit = null; pin.follow = false; pin.r = 1.5; pin.hide = .5; }
        }
        return pin;
      }
    }
    // 付け入り：真上の印一つで七曲りの次の角（木戸の前からは木戸の内）を指す。字の札は付けない
    if (F.step === 3 && F.tsuke && F.nanaGuide && !F.retreatMarked) {
      const pin = F.nanaPin || (F.nanaPin = { r: 1.5, hide: -2, always: true, silent: true, arrow: false, key: 'nana', marker: null, unit: null, follow: false, footRing: false, fire: false, gate: false, defend: false, waiting: false });
      pin.x = F.nanaGuide.x; pin.z = F.nanaGuide.z;
      // 退く城兵でなく、通れる次の角から門へ順に矢印を向ける。
      pin.route = true; pin.routeArrow = true;
      pin.label = F.nanaNext >= NANA.length ? '大手の木戸' : '坂の道';
      return pin;
    }
    let id = this.guideMarker(rt);
    // 追う先と敵の▼を分ける。木戸で戦う間も藤吉郎を見失わせない。
    if (id === 'kguard' || id === 'town' || id === 'town2' || id === 'honGuard') id = 'kino';
    const marker = rt.markers.find((m) => m.id === id);
    const pos = marker && (marker.guideDestination?.() || (typeof marker.pos === 'function' ? marker.pos() : marker.pos));
    if (!pos) return null;
    const pin = F.missionPin || (F.missionPin = { r: 0, hide: -2, waiting: false, arrived: false, always: true, silent: true });
    // 共通の印へ人・炎・入口の情報も渡す。位置だけでは自分を指す矢印になる。
    pin.marker = marker; pin.key = id;
    pin.unit = id === 'kino' && F.kinoU?.alive ? F.kinoU : null;
    // 話す前は「ついていく」案内にしない。ついていく案内は共通の印の「話す」札を消し、指の端末では話す手立てが無くなっていた（10/30 稲葉山で8分止まる）。
    pin.follow = !!pin.unit && F.step > 0; pin.footRing = !!pin.unit;
    pin.allyGather = id === 'kino' && !!F.townWaiting;
    pin.fire = marker.guideSymbol === 'fire';
    pin.gate = marker.guideSymbol === 'gate';
    pin.x = pin.unit ? pin.unit.pos.x : pos.x; pin.z = pin.unit ? pin.unit.pos.z : pos.z;
    // 「鹿垣を守れ」の段は、守る所に刺したまま。味方はその旗の下へ集まる（稲生 3）。
    pin.defend = pin.waiting = id === 'holdFlag';
    // 最初は登り口、その後は今まで通りの曲がり角。案内だけを切り替える。
    if (id === 'karaGuide' && F.karaNext === 1 && !F.karaEntryShown) {
      if (Math.hypot(rt.player.u.pos.x - KARA_FOOT.x, rt.player.u.pos.z - KARA_FOOT.z) <= 3) F.karaEntryShown = true;
      else { pin.x = KARA_FOOT.x; pin.z = KARA_FOOT.z; }
    }
    return pin;
  },
  // 火付け先は共通の大きな炎一本に集め、ほかの家に紛らわしい印を重ねない。
  guideMarker(rt) {
    const F = rt.flags;
    if (F.ending) return null;
    if (F.dp?.on) return 'dp';
    if (F.retreatMarked) return 'retreat';
    if (F.step === 0) return 'kino';
    // 持ち場にいる間は旗へ引き返させず、鹿垣の前の城兵を迎える。
    if (F.step === 2) return F.regroup ? 'kino' : F.holdArrived ? null : 'holdFlag';
    // 山道では、離れた旗へ直進せず、次の折れをたどって列へ戻る。
    if (F.step === 3 && F.tsuke) return null;   // 付け入りの行き先は missionPin が七曲りの次の角を直に指す
    if (F.step === 3 && F.karaGuideMarked) return 'karaGuide';
    if (F.step === 3 && (!F.guardOn || gone(F.kguard))) return F.guardOn ? 'kino' : 'kido';
    // 火付けの持ち場まで来たら、遠い旗へ呼び戻さない。
    if (F.step === 4 && F.sig) return 'sig';
    if (F.step === 1 && F.clearT !== undefined) return F.townTarget && !gone(F.townTarget) ? 'townGuard' : 'kino';
    if (F.step === 1 && F.lit < NEED) return rt.G.lord ? (F.townTarget && !gone(F.townTarget) ? 'townGuard' : F.houseTargets?.[0] ? 'h' + F.houseTargets[0].i : 'kino') : F.houseTargets?.[0] ? 'h' + F.houseTargets[0].i : 'kino';
    if (F.step === 3 && F.guardOn) return 'kguard';
    if (F.step === 4) return F.sig ? 'sig' : 'honGuard';
    return 'kino';
  },
  // 11/1：共通の既定（本人へ四人が同時に打つ・構えずに受けた一太刀は命の五割）で bot が倒れて負けた。寄せる数・敵の強さ・大軍の見た目は変えず、
  //   一太刀を一割八分（侍は二割）に、刃を受けた後の4秒は次の刃を通さない（同じ一瞬に二太刀・三太刀を浴びない）。
  cutFloor: 0.35,
  world: {
    noboriSam: true,   // 11/16 owner-1：森部・天王寺と同じく名の無い徒の侍も幟を負う（町と麓で旗の林が見えなかった）
    noboriBand: 2, blockForm: true,   // 11/14 K292・K297（司令塔：本の見開きの「厚い塊＋家の色の旗の林」）：無名の足軽・鉄砲の二人に一人を幟に・備を厚い四角の塊に（長島・設楽原と同じ共通の手。クラウドD）
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    // 時代考証（docs/jidai_kosho_1111.md 4章・K064）：背の旗指物が足軽まで広まるのは元亀・天正の頃。永禄十年の敵の無名の長柄足軽は3人に一本。組旗・隊旗・名のある者・本人の組は残す（割合は復元）。
    ordinaryFlagStride: 3,
    playerAtkMax: 2,   // 11/1：本人へ同時に打ち込むのは二人まで（共通の既定は四人・player_pressure.js）
    syntheticSound: true, // 鬨・鉄砲・馬・川も、録音に替えず合成音でそろえる。
    // 合図は台詞と任務に結び付ける。環境音の太鼓・法螺が下知と混ざるのを防ぐ。
    ambientSignals: false,
    // 出どころのない遠景の叫びで、裏道の警戒声や任務の合図を紛らわせない。
    // 実際の兵・乱戦の声と、各段の下知による合成音は引き続き鳴らす。
    ambientWarCalls: false,
    // 裏道の木戸を破っただけで味方の鬨を足さない。本丸の懸かれと返しは下知から鳴らす。
    gateBreakSound: 'gateBreakWood',
    compactScenery: true,
    // 視点を直接描く時も、面を選ぶ前に実際の山肌と手前の四隅を避ける。
    terrainContactView: true,
    lookoutLogFrame: true, // 高画質の各曲輪の井楼で、指定済みの丸太組みを描く。
    // 落ちた笠に頭の垂れ布を残さず、首のような支柱で立たせない。
    bareFallenHats: true,
    // 骨入りの体へ切り替わった後も、刺さった矢を飛来時の実寸へ戻す。
    keepPinnedArrowSize: true,
    // 斜めの矢も三軸で実寸を保ち、描く直前の胴や骨の倍率に追従する。
    pinnedArrowAxisScale: true,
    pinnedArrowRenderScale: true,
    // 落ちた笠と長柄も坂へ沿わせ、水平なまま宙へ張り出させない。
    slopeLitter: true,
    // 坂で倒れた兵は足元でなく胴の下を支え、宙に寝かせない。
    slopeContactFalls: true,
    groundedFalls: true,
    settleFallenLimbs: true,
    variedInfantry: true,
    infantryWeight: true,
    meleeGroundedFeet: true, // 踏み込む両足も描く地面へ据える。攻撃の判定は保つ。
    visualFootGround: true,
    // 同じ近景処理で、味方の背を受ける姿勢と壁越しでない押し合いを使う。
    contactBraceObstacles: true,
    closeBattleWeight: true,
    allyPersonalSpace: 1.4,
    // 高画質の落ち影にも足元の柔らかい陰を重ねる。接触の土煙は見た目だけ。
    contactShadows: true,
    contactShadowRange: 55, // 町の向こうの実兵も既存の影の一束へ入れる。
    contactDust: true,
    livingSpearHedge: true,
    // 後列も前の兵の相手へ槍を添える。人数と攻撃判定はそのまま。
    rearSpearSupport: true,
    variedMarch: true,
    strideLimit: 1.25,
    // 伏せた指物は短くしわを寄せ、町に白い板を残さない。
    crumpledFlags: true,
    // 一歩先の急な下りで止める見えない縁。緩い道と登録済みの階段は通れる。
    maxWalkDrop: 1.2,
    // 道と曲輪を残し、戦の段階に関わらず切岸へ歩いて登らせない。
    climbTan: 0.9,
    // 道に迷い直した時も案内を出せるようにする。同文は三十秒以上あける。
    noticeRepeatGap: 30,
    // 行き止まりの案内も今の持ち場に合わせ、済んだ旗や消えた道の印へ戻さない。
    blockedHint: (rt) => {
      const F = rt.flags;
      if (F.retreatMarked) return '壁や崖は越えられない。来た道から、退き口の印へ下がれ';
      if (F.step === 0) return '家の間の道を通り、藤吉郎の旗へ近づけ';
      if (F.step === 1 && F.townWaiting) return '家の間の道を通り、藤吉郎の旗へ戻れ。仲間と新手に備えよ';
      if (F.step === 1) return F.lit < NEED
        ? rt.G.lord ? '家の間の道を通れ。印のそばで火付けの足軽を守れ' : '家の間の道を通れ。火を放つ家の印へ進め'
        : '家の間の道を通れ。印の守兵を仲間と追い払え';
      if (F.step === 2) return '鹿垣を越えて追うな。内側の仲間と並べ';
      if (F.step === 3) return F.karaGuideMarked
        ? '急な山肌は登れない。道の印へ戻り、道の内を進め'
        : '切岸は登れない。道を通り、仲間と木戸の守りを追い払え';
      return F.sig ? '塀を回り、小屋の手前の印へ進め' : '塀を回り、印の守兵を仲間と追い払え';
    },
    seed: 1567,
    // 12/09 クラウドし K834：地面の端だけ外へ（inabayama/wide.js）。城と町の座標は変えない。前の広さでは三つとも無し＝今のまま
    ...(IK === 1 ? {} : { groundHalf: IB_HALF, groundSeg: IB_SEG, moveLim: IB_LIM }),
    terrainTags: true,
    // 裏道の外も、歩く兵と遠い備えの足を描く三角形にそろえる。
    terrainTriangles: true,
    distantTerrainTriangles: true,
    // 写真用に直接描く時も、地面の選別より先に視点の四隅まで山肌の上へ戻す。
    terrainContactView: true,
    wind: [0.5, 0.86],   // 公記にあるのは強風。風向きは不明なので、演出用の仮設定。
    windStrength: 1.6,   // 放火の日の強風。翌日の囲みへ移る時は仮の通常風へ戻す。
    // 放火・包囲の時刻は記録にない。見通しを保つ日中の光は遊びの仮設定。
    time: 'day',
    dayBounce: 1.38,
    bounceGround: 0x82745e,
    muddy: 0.2,
    fireLightLift: 2.6,
    // 山道では麓の火からの高さも測り、足元で燃えるような音にしない。
    fireSoundHeight: true,
    // 屋根の火を同じ三角形の並びにせず、既存の丸くしなる火の舌を使う。
    roundedFire: true,
    // 町の煙を残しつつ、すぐ前の兵と退き口を白い壁で隠さない。
    smokeFogFloor: 110,
    // 補助の斉射は射手一人に一本。空を覆う黒い束と濃い丸影を抑える。
    naturalArrowRain: true,
    arrowRainPerBow: 1,
    // 本人に当たらない味方の矢で、火付けや登る道から退かせない。
    enemyArrowWarnings: true,
    // 町を白黒の帯で囲まず、矢の影・警告の声・退き先の印で知らせる。
    arrowRainGroundCue: false,
    // 町の押し合いは十六歩で腕を省かず、三十二歩まで袖と両腕のある共用形を残す。
    // 遠い軍勢の形・人数は保ち、設営時に作る形だけを替える。
    middleInfantryArms: true,
    clashMiddleDetail: 32,
    paths: INABA_PATHS,
    moveWay: inabaMoveWay,
    // 11/28 クラウドさ（act bot --mobile 491秒★★：斎藤の東の尾根の備 一の5人が attack のまま山道の折れ (76,-103) の同じ一点を返され重なって止まる・qualityAbstract5）：
    //   遠い兵が回り道の点を受けた時は、持ち場の番号でずらす（箕作・河田・伊賀と同じ farSpread 'all'）
    farSpread: 'all',
    // 11/29 クラウドわ（act bot --mobile 552・587秒★★：斎藤の斜面・尾根の備 5人＝皆遠い兵・attack・行き先5種が 30m 先で、(53,-151) の崖の際で横すべりを四秒ごとに左右へ返して一点に寄る）：
    //   遠い兵が二秒進めない時は、近い兵と同じ回り道（柵の口・箱の角）の点へ寄る（大河内と同じ farDetour）
    farDetour: true,
    height,
    tint(x, z, h, c) {
      // 城下の土の道と町の庭
      if (z > 30 && z < 108 && x > -30 && x < 56) {
        // 通りの踏み土と庭の草を分ける。全面を同じ黄土色にしない。
        const lane = Math.abs(x - (23 + Math.sin(z * 0.055) * 4));
        const verge = Math.max(0, Math.min(1, (lane - 3.5) / 5));
        const patch = 0.5 + 0.5 * Math.sin(x * 0.31 + z * 0.13) * Math.cos(z * 0.23);
        c.setRGB(0.37 - verge * 0.13, 0.30 - verge * 0.025, 0.20 - verge * 0.055);
        c.multiplyScalar(0.9 + patch * 0.18);
      }
      // 11/8 critic60 四5：本丸の平場が色の無い真っ白に見えた。踏み固めた赤土の暗めの色に
      else if (Math.hypot(x - HON.x, z - HON.z) < 26) {
        const patch = 0.5 + 0.5 * Math.sin(x * 0.41 + z * 0.17) * Math.cos(z * 0.29);
        c.setRGB(0.30, 0.235, 0.17).multiplyScalar(0.88 + patch * 0.16);
      }
      else if (z < 28 && h > 4) {
        const d = inabaPathDistance(x, z), rock = inabaRockBand(x, z);
        const litter = 0.5 + 0.5 * Math.sin(x * 0.13 + z * 0.09);
        // 色の差を草・土の割合にも渡す。高い所を一様に緑のまま暗くしない。
        if (d < 1.4 || inabaClearing(x, z)) c.setRGB(0.36, 0.29, 0.20);
        else if (rock > 0.45) c.setRGB(0.33, 0.30, 0.27);
        else c.setRGB(0.20 + litter * 0.06, 0.23 + litter * 0.03, 0.13 + litter * 0.04);
      }
    },
    clear: (x, z) => (z > 26 && z < 112 && x > -34 && x < 60) || Math.hypot(x - HON.x, z - HON.z) < 24 || Math.hypot(x - ZUI.x, z - ZUI.z) < 26 ||
      inabaClearing(x, z) || inabaPathDistance(x, z) < 7,
    waterSlow: true,   // 岸の浅い水では遅く、馬はもっと遅い。
    // 岐阜市の文化的景観保存計画では長良川が北の堀として機能したとする。
    // 減速だけで深い本流まで歩いて横断できていたため、本人も兵も既存の水深判定を使う。
    // 水深と渡れる限界は遊びの仮値。町・山道・舟着きは城側の岸にあり、進軍路は変えない。
    riverCross: true,
    // 北側を天然の堀として流れ、西へ回る長良川。西側の東岸と舟着きの関係は保つ。
    // 水面の全幅四十八歩は縮めた戦場用の仮値。当時の川幅・河道の実測復元ではない。
    // 北と西は一続きの水面にまとめ、材質と波の仕組みを使い回す。
    // 岸の高さで水面も下がるため、掘り下げ量一・四では平坦な本流も水深約〇・七六となる。
    // 歩ける限界〇・八五を上回る深みを確保する。三・二は当時の実測水深ではなく、遊びの川床の値。
    // 高い裏道では、水面との高低差も川音へ反映する。
    streams: [{ pts: NAGARA, w: NAGARA_WIDTH, depth: 3.2, soundHeight: true }],
    slopeForest: 0.85,   // 林床と露岩を残す。0.65 では山肌が淡い崖の色の上に樹冠の斑を貼った絵に見えた（11/2 c_tree_1102c）。手本の金華山は麓から頂まで濃い森。
    trees: Math.round(700 * IB_AREA),   // 12/09 K834：広げた面積の分だけ（森の濃さは前のまま）
    treeFooting: inabaTreeFooting,
    logFooting: inabaRootFooting,
    // 岐阜市の調査では、戦国期以前から江戸期まで稲葉山はアカマツ主体。
    // https://www.city.gifu.lg.jp/_res/projects/default_project/_page_/001/005/558/seibi3.4s.pdf
    // 高画質だけ杉主体の既定配分を改める。累積の境界なので松は約七割、細かな割合は推定。
    // 本数・配置・伐採した斜面は保ち、共通の松の形と材質を使う。
    treeMix: S.quality === 'high' ? { sugi: 0.08, matsu: 0.78 } : undefined,
    // 葉のないように見える斜面の杉も、幹から分かれる枝で木と分かる形にする。
    branchTrees: true,
    layeredNeedles: true,
    raggedNeedles: true,
    branchFoliage: true,
    // 同じ松の棚を反復せず枝先を上下に散らし、葉房の重なる腹を暗くする。
    raggedPineCrowns: true,
    // 高画質でも杉全体を三枚の板へ戻さず、使い回す枝房を残す。
    nearCedarBranches: true,
    slopingNeedleBoughs: true,
    treePadMul: 1,
    rocks: 360,   // 減らした丸石の分を、道沿いの割れた岩の段へ回す。
    // 急斜面をまたぐ接地用の平面を出さず、岩の厚みを山肌の外へ向ける。
    groundedSlopeRocks: true,
    // 下端だけでなく腹の縁まで埋め、急な道の肩へ岩を浮かせない。
    rockBuriedRim: true,
    // 岩を坂へ傾けた後の腹も埋め、元の下半分だけを測って隙間を残さない。
    rockSlopeContact: true,
    // 斜面を向いた腹だけでなく、回転後の下縁も埋める。
    // 谷側へ張り出した岩の下に空間を残さない。この戦だけの指定。
    rockLowerRimContact: true,
    slopeRockFaces: true,
    // 粗い格子の補間で岩や根草を浮かせず、実際に描く面へ据える。
    rockDrawGround: true,
    // 裏道を細分してから岩を置く。古い山肌の高さに岩と根草を残さない。
    deferRockGround: true,
    // 接地より先に省略用の位置を控えると、首を振った時に岩が元の空中へ戻る。
    deferRockCull: true,
    litRockTufts: true,
    curvedRockTufts: true,
    tufts: Math.round(3800 * IB_AREA),
    patchyGround: true,
    slopeSoilProjection: true,
    groundPhoto: { dirt: 'rocky_trail', mudFromSoil: true, scale: 0.2, contrast: 1.3 },   // 10/30 c_ground_photo2：茶の一枚の土を戦ごとの写真（CC0）に。泥も同じ写真で絵は増やさない（灰の岩まじりの山道の土）
    // 実際の往来と乱戦で踏まれた帯を、土の色と伏せた草で共用する。
    wetFieldRuts: 'wear',
    nearGrassClumpBase: 0.24,
    nearGrassClumpGain: 1.65,
    nearGrassMinCover: 0.045,
    curvedNearGrass: true,
    tuftTint: 0x92996a,
    nearGrassTint: 0x92996a,
    tuftHeight(x, z) {
      return 0.72 + 0.2 * Math.sin(x * 0.37 + z * 0.16) * Math.sin(z * 0.29 - x * 0.11);
    },
    // 土塊の升目の陰を縁で消し、町と裏道を四角い敷石に見せない。
    softEarthCrust: true,
    // 同じ穴を裸地全体へ並べず、踏まれた泥の所だけ薄く残す。
    subtleMudRelief: true,
    // 戸口から通りへ出る所は裸地、庭の外縁には草が残る。
    groundCover(x, z) {
      if (z < 26 || z > 120) return 1;
      const lane = Math.abs(x - (23 + Math.sin(z * 0.055) * 4));
      let cover = 0.08 + Math.max(0, Math.min(1, (lane - 3) / 4)) * 0.92;
      for (const [hx, hz] of HOUSES) {
        const d = Math.hypot((x - hx) * 0.85, z - hz - 4);
        cover = Math.min(cover, Math.max(0.05, Math.min(1, (d - 2) / 4)));
      }
      return cover;
    },
    sugiAt: (x, z) => (z < 28 ? 0.12 + Math.max(0, Math.sin(x * 0.06 + z * 0.035)) * 0.42 : 0),
    treeDensity: inabaTreeDensity,
    // 木の総数は保ち、伐採された城の斜面から周辺の林へ寄せる。竹の固まりは山肌に置かない。
    noBamboo: true,
    groves: [],
    // 崩れた斎藤の兵は、山の奥（北）で消す
    fleeOut: (x, z, team) => team === 1 && (z < -150 || (z < -90 && Math.abs(x) > 40)),
  },

  prelude: false, // この戦の使番と下知で開戦を伝え、共通の待ちを重ねない。
  *setup(rt) {   // K112：段の間で一コマ返す（yield。battle.js finishBuild）
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; if (m && s && INABA_TSUKE.on && !INABA_TSUKE.gate && s.pos && s.pos.y - this.u.pos.y > 6) a *= 0.05; if (K1211IN15 && m && s?.group?.k826 && s.pos && rt.flags.step === 3 && Math.hypot(s.pos.x - this.u.pos.x, s.pos.z - this.u.pos.z) < 20) a *= 0.3; const d = td.call(this, a, s); /* 11/9 二巡（織田E）：登り（③）は上の段から矢玉と槍が続き、act が七曲り・細道の斬り合いで倒れた。登りの間は矢玉を半分、刃を八割に */ const up = rt.flags.step === 3 && d > 0 && s && !s.isStruct; /* 11/10 指示書「逃げる敵は追わない」：退く城兵は背を守るだけ。付け入りで背に付いた本人を囲んで倒していた（act 558秒・退く斎藤勢の傷 47）ので四分の一に */ const flee = up && (s.group === rt.flags.nigeru || s.fleeing) ? 0.25 : up && /大手の曲輪/.test(s.group?.name || '') ? 0.4 : 1; /* 11/10：木戸の上の折れで日根野の大手の曲輪の兵が加わり act が倒れた（傷 53）。登りの間は四割に */ /* 11/10：木戸を取った直後に木戸・馬出し・物見の守りが一斉にかかり、act が四回とも四十秒内に倒れた。木戸を取ってから四十秒は味方が追い付く間として三割 */ const gate = up && rt.flags.tsukeGate && rt.t - rt.flags.tsukeGateT < 40 ? 0.3 : up && rt.flags.k15Nino === 'on' ? 0.5 : 1; /* 11/10：中枢曲輪の段で act が守り（十一人＋新手）に囲まれ倒れた（傷 80）。指示書「敵ひとりひとりは普通〜やや低め」で半分 */ return up ? (m ? d * 0.5 : d * k * 0.8) * flee * gate : s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（共通の一太刀五割・六割は変えず、この戦だけ）
    // 11/9 二巡（織田C）：付け入りの登りの間、馬出しの兵の狭間の矢が六歩より上から本人へ降り続け、七曲りの上の折れで倒れた（act・素の bot とも）。木戸の斬り合いまでは上からの矢玉を五分に（二割でも数で倒れた。矢は飛び、音と怖さは残る）。
    const W = rt.world;
    const F = rt.flags;
    yield 1; installInabaPresentation(rt);
    // 11/10 城攻め共通：行き先へ二十五秒近づけないと、使番→大旗→足元の矢印の順に案内を強める（siege_path.js）
    F.SP = siegePath(rt, rt.def.siegePath); rt.cleanupTasks?.add(() => F.SP?.dispose());
    INABA_TSUKE.on = false; INABA_TSUKE.gate = false;
    yield 1; yield* buildKaraTrailK(rt);
    yield;   // K626（stall_kick 係 iMac 11/29）：重い段を割る（一コマ返す）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    // 城下の使われた往来。足跡の個数や戦う兵には触れず、初期の踏み跡だけを敷く。
    yield 1; W.stampTrail([[36, 122], [28, 104], [26, 92], [20, 74], [26, 52], [24, 30]], 1.6, 32);
    yield 1; for (const [hx, hz] of HOUSES) W.stampTrail([[hx, hz + 3], [hx, hz + 7], [23 + Math.sin((hz + 7) * 0.055) * 4, hz + 7]], 0.8, 20);
    // 大きな土塊と足形を同じ間隔で繰り返すと、坂まで敷石に見える。
    yield;   // K626：踏み跡の後（土と泥の絵の前）
    // 稲葉山だけ粒の細かな土へ替え、広い湿乾の斑と道の色は残す。
    W.groundU.tDirt.value = dirtTex(true);
    // 泥の絵にも足形が焼き込まれている。実際に歩いた跡だけを残す。
    W.groundU.tMud.value = mudTex(true);
    yield;   // K626：土と泥の絵の後
    if (W.deferredGroundRocks) {
      trimInabaRocks(W, W.deferredGroundRocks);
      yield 1; groundRocks(W, W.deferredGroundRocks);
      // 谷側の岩も輪郭と割れ目を残す。材質はこの束の一つだけを使う。
      yield 1; W.deferredGroundRocks.material.emissive.setHex(0x302c23);
      W.deferredGroundRocks.material.emissiveIntensity = 0.3;
      W.viewCull([W.deferredGroundRocks], false && !window.__vegFull ? 0 : 40);
      W.deferredGroundRocks = null;
    }
    yield;   // K626（クラウドわ 11/22）：最初の段 722ms を割る（地面の絵・岩の後）
    yield 1; yield* buildInabaMountainK(rt);
    yield;   // K626：山の後
    // 山肌と木に同じ霞の上限を使い、濃い山の前へ白い木の輪郭を浮かせない。
    yield 1; inabaTreeHaze(W);
    // 八月の林は緑の濃淡で散らす。紅葉の橙を三割混ぜない。
    {
      const ever = [[0.3, 0.4, 0.24], [0.34, 0.44, 0.26], [0.26, 0.36, 0.22], [0.38, 0.45, 0.27]];
      inabaTintTrees(W, (i) => ever[i % ever.length]);
    }
    // 町から見上げる金華山の西の急な斜面（x −90〜−20・z 10〜55・高さ14m より上）の木は、五十五メートル先で葉の板一枚に替わり、
    // 霞の斜面の前に丸い木が宙に浮いて見えた（10/29 点付け）。この斜面の木だけ描かない（山肌の常緑と紅葉の斑は地面の色で見せる）。
    {
      const trees = new Set(W.treeMeshes || []);
      for (const C of W.cullList || []) {
        yield 1; if (!C.orig?.some((o) => trees.has(o.m))) continue;
        const P = C.pts;
        for (let i = 0; i < C.N; i++) {
          const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
          if (x > -90 && x < -20 && z > 10 && z < 55 && y > 14) { P[i * 3] = P[i * 3 + 2] = 1e7; C.x = 1e9; }
        }
      }
    }
    // 名のある敵に寄っただけで、周りの兵を止める一騎打ちへ移さない。
    rt.army.hooks.canDuel = () => false;
    F.step = 0; F.ek = 0; F.ak = 0; F.lit = 0; F.entered = {}; F.layer = null; F.layerSeen = {};
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完）。表には出さない
    F.hist = { ...INABAYAMA_HIST, honjinOda: 'HIST_A', honjinSaito: 'HIST_B' };
    // 公記の八月一日は内応の申し入れ。放火の日付は史実札と同じく未詳とする。
    yield 1; rt.banner('井口の町', '強い風の日。町に火を放つ');
    // ---- 床の層（floors.js）を作り直す。搦手の物見櫓はここへ床・梯子を登録する ----
    flReset();
    const high = true;
    // 西の仮道を、北側を回る実在の水手道と取り違えない。櫓の位置・形は推定。
    F.tower = monomi(rt, TOWER.x, TOWER.z, { name: '西の裏道の物見櫓', logFrame: true, height: 8.8, boarded: false, mon: 'saito', team: 1 });
    rt.scene.add(F.tower.mesh);
    F.towerArchers = yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '物見櫓の射手', anchor: { x: TOWER.x, z: TOWER.z }, facing: TOWER_FACING, order: 'hold', aggro: 10, fire: false, holdFire: true, width: 2, morale: 80 },
      [{ type: 'bow', n: 2 }]);
    // 射手を物見櫓の床の高さに乗せる（floors.js の床の上に立つ扱い。以後は groundAt が高さを保つ）
    yield 1; for (const u of F.towerArchers.units) { u.pos.y = F.tower.topY; if (u.mesh) u.mesh.position.y = F.tower.topY; }
    // 登り降りは登録済みの梯子を伝って行う。上下へ瞬間移動する札は置かない。
    // ---- 城の縄張り（曲輪）：本丸・大手の三の丸・二の丸を段に、腰曲輪は喰違いの柵で囲う ----
    // 本丸から出丸まで縁に土塁と柵。三の丸の大手だけ既存の喰違いの柵を使う。
    const castleLook = high ? {
      ...INABAYAMA_PLAN, year: 1567,
      // 主殿も山麓館と同じ中央の広い引き分け障子にし、縁側への出入りを揃える推定。
      // 外壁・上がり口・動く戸は共通の入口指定から作る。
      lordSeat: { ...INABAYAMA_PLAN.lordSeat, earth: 0xb1a085, doorX: 0, entryW: 2.4 },
      kuruwa: INABAYAMA_PLAN.kuruwa.map((k) => {
        if (['koshi1', 'koshi2', 'umaya'].includes(k.id))
          return { ...k, wallMesh: inabaOpenFence, wallOpt: { ...k.wallOpt, h: 2.1 } };
        if (k.wall !== 'saku') return k;
        // 写真の上段は、尖った乱杭を密に添えた壁より、笠板の続く板塀。
        // 狭間と高さは保ち、縦板の目地と内面の横桟を共通部品の指定で補う。
        const area = k.poly.reduce((sum, a, i) => {
          const b = k.poly[(i + 1) % k.poly.length]; return sum + a[0] * b[1] - b[0] * a[1];
        }, 0);
        return { ...k, wallOpt: { ...k.wallOpt, boardCap: true, boardSeams: true, boardRailsSide: area >= 0 ? 1 : -1 } };
      }),
    } : INABAYAMA_PLAN;
    yield;   // K626：城の組み立ての前
    yield 1; F.castle = yield* buildCastlePlanSteps(rt, castleLook, { life: false, ladders: true, baseHeight: liftedBase, edgeW: 5, skipWalls: ['ote'] });   // K626：曲輪ごとに一コマ返す
    yield;   // K626：城の後
    const noT2 = (segs) => { for (const s of segs) { s.noTarget = true; s.wall = true; } return segs; };
    noT2(F.castle.walls);
    F.koshiGuard = garrisonKuruwa(rt, enemyGroup, F.castle, 'koshi1', 'saito', [{ type: 'ashigaru', n: 3 }], { name: '坂の途中の守り', width: 4, aggro: 10 });
    // ---- 落石・丸太（castle-design 7-1）：腰曲輪の守りが生きている間、搦手の坂を落ちてくる ----
    yield 1; F.rocks = makeRockTraps(rt, {
      posts: [{
        id: 'koshi1', team: 1, stock: 2, interval: [26, 36],
        lane: [[KARA[2][0] + 2, KARA[2][1] + 12], [(KARA[1][0] + KARA[2][0]) / 2, (KARA[1][1] + KARA[2][1]) / 2], [KARA[1][0] - 3, KARA[1][1] + 6]],
        active: () => F.step === 3 && !F.guardOn && !gone(F.koshiGuard),
      }],
    });
    // ---- 竹束の置き場（castle-design 7-3）：搦手の登り口。抱えて登れば、前から来る石・矢を 7 割防ぐ ----
    F.tabaPile = tabaMesh(W, TABA_PILE.x, TABA_PILE.z, Math.PI);
    yield 1; rt.scene.add(F.tabaPile);
    rt.addInteract('tabaPile', TABA_PILE, '竹束を担ぐ', () => this.tabaTake(rt), { r: 3, hold: 1 });
    // ---- 井口の町 ----
    // 家の見た目だけ描画面へ合わせる。兵の歩行用の高さは変えない。
    const townGround = { heightAt: (x, z) => drawGroundAt(W, x, z) };
    yield 1; F.houses = yield* kMap(HOUSES, ([x, z, r], i) => {
      const m = hut(townGround, x, z, houseW(i), 4.5, r, { wall: i % 2 ? 0xa38b68 : 0x968160, groundedHome: true });
      townWoodLight(rt, m, x, z);
      rt.scene.add(m);
      // 戸口は家の正面中央。家の回転と土台の高さも案内へ渡す。
      const entrance = { x: x + Math.sin(r) * 2.3, y: m.position.y + .15, z: z + Math.cos(r) * 2.3 };
      // 操作する足場も戸口と同じ向きへ。壁の中を歩く的にしない。
      const approach = { x: x + Math.sin(r) * 3.3, z: z + Math.cos(r) * 3.3 };
      return { x, z, m, i, entrance, approach, frontX: Math.sin(r), frontZ: Math.cos(r), mine: i < MINE };
    });
    yield 1; TOWN_EDGE.forEach(([x, z, r], i) => rt.scene.add(hut(townGround, x, z, 6 + i % 2, 4.5, r, { wall: i % 2 ? 0x9a8462 : 0x8a7656, groundedHome: true })));
    // K1756-74（b2）：着いた時にはもう味方が、任務の五軒でない家に火を掛け始めている。任務の家と延焼の数え方は変えない。
    if (K1756B) for (const h of F.houses.slice(MINE)) W.addFire(h.x, h.z, { h: h.m.position.y - W.heightAt(h.x, h.z) + 6.4, size: 4 });
    yield;   // K626：町の家の後
    buildTownGround(rt);
    yield 1; buildFumoto(rt, W);
    yield;   // K626：麓の館の後
    // 堂の外形だけで塞がず、内陣・外陣と格子の引き戸を持つ共通の室内を使う。
    // 本堂の正面は住居用の狭い戸口でなく、中央に広い引き分けの格子戸を構える推定。
    // 外壁の開口・縁側からの上がり口・動く戸の幅は共通処理で一緒に揃える。
    yield* gotenK(rt, TERA.x, TERA.z, {
      w: 8, d: 6, team: 1, name: '井口の寺の本堂', kind: 'hondo',
      naka: true, profile: 'inabayama', templePaper: true, noTarget: true,
      ...(high ? { doorX: 0, entryW: 2.4 } : {}),
    });
    yield 1; rt.scene.add(tawara(W, 12, 72, 0.3, 5), tawara(W, -2, 52, -0.4, 4));
    // 町では火付けの下知を優先する。登り道の説明は裏道へ回る時に出す。
    // 裏道の切岸は細分した地面そのもので表す。重ねた土の帯は
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 折れの内外で別の高さを拾い、山腹へ浮く庇のように張り出す。
    // 写真の幟は屋根と井楼より低い。高画質では主殿・蔵・通路を避けて縁へ分散する。
    const summitFlags = high ? [[HON.x - 15, HON.z + 7], [HON.x + 15, HON.z - 3], [HON.x, HON.z - 11]]
      : [[HON.x - 8, HON.z + 4], [HON.x + 8, HON.z + 4], [HON.x, HON.z - 2]];
    yield 1; for (const [x, z] of summitFlags) rt.scene.add(saitoNobori(W, x, z, 5.5));
    // ---- 大手の木戸（七曲りの道を切る柵。口は開いている） ----
    const noT = (segs) => { for (const s of segs) { s.noTarget = true; s.wall = true; } return segs; };
    // 柵・木戸・横矢・丸馬出し・逆茂木は城攻めの共通部品（def.siegeKit・siege_kit.js）が組む。
    // 岐阜市の令和六年度発掘成果：一ノ門・上台所には道三期とみられる巨石石垣がある。
    // https://www.city.gifu.lg.jp/kankoubunka/bunkazai/1005557/1021639/1030969.html
    // 全山を土だけの城にせず、山頂入口の脇に自然石を補う。位置・高さ・石の割付は推定。
    // 入口の幅と当たりは保つ。設営時に共通の石材を一つの束へまとめる。
    yield 1; const entranceStone = makeKitBatch();
    for (const x of [IRI.x - 6, IRI.x + 6]) {
      yield 1; ishigaki(W, [[x, IRI.z + 3], [x, IRI.z - 3]], {
        kind: 'nozura', top: 0.6, minH: 1, maxH: 1.6, big: 1.6,
        out: x < IRI.x ? 1 : -1, batch: entranceStone, noKit: true,
      });
    }
    if (high) {
      // 同調査の上台所では「コの字状」の巨石石垣と小さい石の石垣が同時に築かれていた。
      // 入口の二本だけでは表せなかった折れを、大手の西の肩へ補う。位置・寸法は推定。
      // 中央の登り道・木戸・守備兵の平場を空け、既存の石材とまとめ描画を使う。
      ishigaki(W, [[OTE.x - 17, OTE.z - 2], [OTE.x - 17, OTE.z - 6],
        [OTE.x - 12, OTE.z - 6], [OTE.x - 12, OTE.z - 2]], {
        kind: 'nozura', top: 1.2, minH: 1.5, maxH: 2.2, big: 1.8,
        out: 1, batch: entranceStone, noKit: true,
      });
      // コの字の石垣にも当たり（形だけで当たりが無く、兵も本人も石を素通りしていた・K168 12/06 クラウドか）。開いた北の口（冠木門）は空ける
      yield 1; if (!/[?&]nok168ote/.test(location.search)) for (const [ax, az, bx, bz] of [[-17, -2, -17, -6], [-17, -6, -12, -6], [-12, -6, -12, -2]])
        solidSeg(OTE.x + ax, OTE.z + az, OTE.x + bx, OTE.z + bz, .6);
      // 同調査は上台所の入口に道三期の城門があった可能性を示す。
      // 石垣だけの囲いで終わらせず、開いた側に小さな冠木門を補う。
      // 位置・幅・形式は推定。瓦屋根は付けず、扉は開いて通り幅を保つ。
      // 共通の門の形と木材を設営時にだけ使い、毎コマの処理は増やさない。
      const gateX = OTE.x - 14.5, gateZ = OTE.z - 2;
      rt.scene.add(kabukimon(W, gateX, gateZ, 3.2, 0,
        { roof: false, groundedGate: true, slopeDoorBottom: true, openFlat: true }));
      // 柱と控柱だけに当たりを付け、中央を新たな関門にはしない。
      yield 1; for (const dx of [-1.77, 1.77]) for (const dz of [0, -1.6])
        solidSeg(gateX + dx - .1, gateZ + dz, gateX + dx + .1, gateZ + dz, .2);
    }
    yield* finalizeKitBatchK(rt, entranceStone);
    // 西の虎口。曲輪の縁と当たりを同じ縄張りから作り、門幅だけを空ける。
    // 本丸の木戸は渡櫓を載せた櫓門（kaito 11/3 BG 12：山上の本丸を城らしく）。土の城なので脇の台は板囲いの土台（earth）。扉は開いたまま
    rt.scene.add(yaguramon(W, -20, -116, 5, Math.PI / 2, { doors: false, inside: false, earth: true }));
    rt.scene.add(kabukimon(W, DEMARU.x, DEMARU.z - 10, 6, 0));
    yield 1; rt.scene.add(kabukimon(W, YAKATA.x + 17, YAKATA.z, 6, Math.PI / 2, { yakui: true }));   // 館の表門は薬医門
    // 小曲輪の東は時期を確定できない絵図の石垣を採らず、切岸と土塀で補う。
    // 主殿（板葺きの木造。天守・二重櫓は置かない）と、物見の櫓（木造）
    // 主殿は縄張り（castles/inabayama.js の lordSeat）から castle_plan.js が建てる：中に入れて、奥の間に龍興（kaito 10/2）
    // 山頂の曲輪：主殿のほかに、遠侍（板葺きの御殿）・兵糧蔵・長屋を構えて、御殿と蔵と詰所のある城らしくする（kaito 10/2 の見回り）
    const BOOK_BOARDS = [0xb8a688, 0xa89678, 0xc4b292, 0xae9c7e];   // 白茶けた古板の色を共用する。
    // 遠侍の表口も取次へ通る障子口と同じ二・一歩幅にする推定の納まり。
    // 外壁・上がり口・動く障子へ同じ幅を渡し、開いた戸も左右の壁幅へ収める。
    yield 1; yield* gotenK(rt, HON.x + 13, HON.z + 5, {
      w: 7, d: 5, tile: false, team: 1, name: '遠侍', kind: 'tamari',
      fieldFort: true, weatheredBoards: true, boardRoofColors: BOOK_BOARDS,
      ...(high ? { doorX: 0, entryW: 2.1 } : {}),
      hp: 600, naka: true, profile: 'inabayama', noTarget: true,
    });
    // 遠侍・館は古板の外観と座敷を両立し、実務の小屋は縦板壁と連子窓にする。
    // 既存の部品の指定だけを使い、室内の床・戸口と建物の位置は保つ。
    // 小さな板倉・番所は玄関を中央へ寄せ、左右に引く板戸と敷居を壁幅へ収める。
    // 五歩幅の小屋で従来の片寄った戸口を使うと、開いた右の戸が妻壁の外へ出る。
    // 妻側まで板壁で揃える。居館用の障子面を残さず、裏の小さな連子窓で明かりを取る。
    // 五歩幅の番所・兵糧蔵は、内側の板戸と同じ二・〇五歩の玄関口にする。
    // 外壁・上がり台・開閉する板戸へ同じ幅を渡し、荷運びや出入りの口を細めない。
    // 左右へ引いた戸と敷居は、内寸四・七歩の隅柱より内へ収める。
    const serviceLook = high ? {
      fieldFort: true, weatheredBoards: true, boardRoofColors: BOOK_BOARDS,
      utilityBoardWalls: true, doorX: 0, entryW: 2.05,
    } : {};
    // 裏道から離した蔵の板床へ俵を載せ、入口の土間と通り道を空ける。
    yield 1; const riceStore = yield* gotenK(rt, HON.x - 12, HON.z - 9, { w: 5, d: 4, tile: false, team: 1, name: '兵糧蔵', kind: 'kura', ...serviceLook, oku: 0, naka: true, profile: 'inabayama', noTarget: true });
    if (!high) {
      const rice = tawara(W, HON.x - 10.7, HON.z - 10.1, 0, 3);
      const riceFloor = riceStore.naka.levels[0];
      rice.position.y = riceFloor.y + (riceFloor.layout.rooms[0].y || 0); rt.scene.add(rice);
    }
    // 長屋の玄関は内側の板戸と同じ二・一歩の引き分け口にする推定。
    // 外壁の開口・上がり台・動く板戸と当たりへ共通の幅を渡し、入口だけ細くしない。
    yield 1; yield* gotenK(rt, HON.x - 6, HON.z + 8, { w: 9, d: 4, tile: false, team: 1, name: '兵の長屋', kind: 'nagaya', ...serviceLook, ...(high ? { entryW: 2.1 } : {}), naka: true, profile: 'inabayama', noTarget: true });
    // 番所・厩・小祠・山麓館は斎藤期の美濃から推定。信長の庭園や天守を先取りしない。
    yield* gotenK(rt, NI.x - 5, NI.z + 2, { w: 5, d: 4, tile: false, team: 1, name: '二の丸の番所', kind: 'bansho', ...serviceLook, naka: true, profile: 'inabayama', noTarget: true });
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 小祠は内側の板壁と外側も揃え、塞がった妻壁の飾り障子を残さない。
    // 裏の連子窓は外壁・内壁・当たりを同じ開口にし、格子の玄関と神前の引き戸は保つ。
    // 玄関も神前の格子戸と同じ一・五歩幅にし、外の口だけ十センチ狭くしない。
    // 外壁・上がり台・敷居と可動戸へ共通の幅を渡し、左右の引き先も内幅へ収める。
    yield 1; yield* gotenK(rt, MATSU.x + 6, MATSU.z - 5, { w: 4, d: 3, tile: false, team: 1, name: '小さな祠', kind: 'shrine', ...(high ? { doorX: 0, entryW: 1.5, utilityBoardWalls: true } : {}), naka: true, profile: 'inabayama', noTarget: true });
    yield* gotenK(rt, DEMARU.x - 6, DEMARU.z + 3, { w: 5, d: 4, tile: false, team: 1, name: '出丸の番所', kind: 'bansho', ...serviceLook, naka: true, profile: 'inabayama', noTarget: true });
    // 館の表口は中央の広い引き分け障子とする推定。外壁・石段・玄関の戸と
    // 広間への障子口を同じ軸へ揃え、片寄った狭い口から入らせない。
    yield 1; F.manor = yield* gotenK(rt, YAKATA.x - 2, YAKATA.z - 5, {
      w: 12, d: 7, tile: false, team: 1, name: '斎藤の山麓館',
      fieldFort: true, weatheredBoards: true, boardRoofColors: BOOK_BOARDS,
      naka: true, profile: 'inabayama', noTarget: true, doorFire: false,
      ...(high ? { doorX: 0, entryW: 2.4 } : {}),
    });
    const lifeBatch = makeKitBatch();
    // 厩を尾根に沿って向け、長い屋根を平場へ収めながら東側の通り道を空ける。
    const stable = kuruwaBldg(W, 'umaya', UMAYA.x - (high ? 7 : 8), UMAYA.z, high ? Math.PI / 2 : 0, { batch: lifeBatch, ita: high, boardRoof: high, openStable: high });
    yield 1; if (!stable.isBatchedPart) rt.scene.add(stable);
    if (high) {
      buildInabaWardLife(rt, lifeBatch);
      buildInabaCisterns(rt);
    }
    yield* finalizeKitBatchK(rt, lifeBatch);
    // critic60 の○の決めどおり、二重櫓は置かず、一層の板囲いの物見櫓にする。
    monomi(rt, HON.x + 14, HON.z - 8, { name: '本丸の隅の物見櫓', height: 6.6, boarded: true, mon: 'saito', team: 1 });
    monomi(rt, OTE.x + 12, OTE.z - 6, { name: '大手の井楼', logFrame: high, ...(high ? { height: 8.8, boarded: false, mon: 'saito', team: 1 } : {}) });
    yield 1; monomi(rt, DEMARU.x + 7, DEMARU.z + 4, { name: '出丸の物見櫓', logFrame: high, ...(high ? { height: 8.8, boarded: false, mon: 'saito', team: 1 } : {}) });
    // 切岸の上は板を笠にした土塀。小曲輪の南北は柵、西は本丸からの通り口。
    const edgeBatch = makeKitBatch();
    if (high) buildInabaWallEaves(rt, edgeBatch);
    // 石垣を置かないので、土塀は切岸の肩より内（平場の上）に建て、足もとは地面に合わせる（宙に浮かせない）。
    // 漆喰の白壁にしない：土を突いた土塀に板の笠（1567 年の斎藤の山城）
    const eastX = TSUKE.x + TSUKE.half - 1.6;
    dobei(W, [eastX, TSUKE.z + TSUKE.half, eastX, TSUKE.z - TSUKE.half], { ita: true, tera: true, earth: 0x9a8064, batch: edgeBatch });
    yield 1; yield* finalizeKitBatchK(rt, edgeBatch);
    Object.assign(solidSeg(eastX, TSUKE.z - TSUKE.half, eastX, TSUKE.z + TSUKE.half, 0.25), { missileH: 2.3, missileType: 'wood' });
    noT((yield* wallLineK(rt, [[20, TSUKE.z - TSUKE.half], [eastX, TSUKE.z - TSUKE.half]], { team: 1, hp: 1e9, name: '小曲輪の柵' })));
    noT((yield* wallLineK(rt, [[20, TSUKE.z + TSUKE.half], [eastX, TSUKE.z + TSUKE.half]], { team: 1, hp: 1e9, name: '小曲輪の柵' })));
    // 12/26 JPjoy：大手の西の返しの内の隅 (x-16、z-63) は切岸の下で、下りると戻れない。上台所の冠木門の西の柱 (x-16.27) から
    //   大手の柵へ袖の柵を出して塞ぐ（門の口は本物の歩きで通れた筋が前と同じ）。低い画質は門と石垣が無いので西の柵まで続ける。?suberi4=0 で前
    if (SB4) noT(yield* wallLineK(rt, [[OTE.x - 14.8, OTE.z], [OTE.x - 16.27, OTE.z - 2], [OTE.x - 18, OTE.z - 2]], { team: 1, hp: 1e9, name: '柵' }));
    yield;   // K626（stall_kick 係 iMac 11/29）：重い段を割る（一コマ返す）
    yield 1; buildInabayamaSteps(rt);
    yield;   // K626（stall_kick 係 iMac 11/29）：重い段を割る（一コマ返す）
    buildKaraRoadWorks(rt);
    // 同館の発掘成果では二ノ門は信長期の新設。斎藤期へ先取りせず、
    // 遊びの道筋は保ち、ここは篝火のある通路として描く。
    yield;   // K626（stall_kick 係 iMac 11/29）：重い段を割る（一コマ返す）
    for (const [x, z] of [[NIMON.x - 2.6, NIMON.z + 1.6], [NIMON.x + 2.6, NIMON.z - 1.6]]) { yield 1; rt.scene.add(kagaribi(W, x, z)); W.addFire(x, z, { h: 1.2 }); }
    rt.scene.add(saitoNobori(W, IRI.x + 5, IRI.z - 3, 5.5), saitoNobori(W, NAKA.x - 4, NAKA.z + 3, 5.5));
    // 城の見栄え：木戸に篝火（大手の前の逆茂木は def.siegeKit）
    {
      for (const [x, z] of [[OTE.x - 5.5, OTE.z + 2], [OTE.x + 5.5, OTE.z + 2]]) { yield 1; rt.scene.add(kagaribi(W, x, z)); W.addFire(x, z, { h: 1.4 }); }
      // 本丸の守備は主殿前・馬廻・控えの実兵で示す。別の大軍を重ねない。
      // 総大将・斎藤龍興は主殿の中（天守の無い城。高遠の盛信と同じ作り）。旗本が縁側の上がり口を守り、踏み込むまで討てない
      yield 1; F.keep = yield* makeLordKeepK(rt, {
        name: '斎藤龍興', spot: { x: HON.x + 2, z: HON.z - 6 }, mouth: { x: HON.x + 2, z: HON.z - 0.5 }, facing: SHUDEN_FACING, guardN: 5,
        faction: 'saito', flag: 'saito', hat: 'kabuto_w', haori: 0x2e3a2a,
        onReach: () => this.reachTatsu(rt),
      });
      yield 1; if (F.keep.lord) { F.keep.lord.mustLive = true; F.keep.lord.noTarget = true; }
      // 11/18 クラウドせ：主殿の中に据えた龍興へ共通の供回り（lord_retinue.js）が侍十人を足し、居所の一点 (-13,-111) に重なって止まった（act bot 506秒）。
      //   守りは縁側の旗本（keep.guard）と近習が受け持つので、居所には足さない
      if (F.keep.lord) F.keep.lord.noRetinue = true;
      F.keep.guard.noRout = false; F.keep.guard.formation = 'yari';
      yield 1; for (const g of F.keep.kin) g.noRout = false;
      // 主殿の前の馬廻（見上げに来れば旗が見える。寄り過ぎなければ打って出ない）
      F.tatsu = yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '斎藤龍興の馬廻', anchor: { x: HON_MAMORI[0].x, z: HON_MAMORI[0].z }, facing: HON_MAMORI[0].facing, order: 'hold', aggro: 3, width: 6, morale: 100, fleeDir: { x: 0, z: -1 } },
        dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 2 }], { flag: 'saito' }));
      // 城主は居所の隊の頭。馬廻は別の組頭が指揮する。
    }
    // 長屋の中と遠侍の軒際に残っていた幟を外へ。井楼脇の幟とも重ねない。
    const wardFlags = high ? [[HON.x + 17, HON.z - 8], [OTE.x - 8, OTE.z - 6], [-30, -120]]
      : [[HON.x - 4, HON.z + 10], [HON.x + 10, HON.z + 2], [OTE.x - 8, OTE.z - 6], [OTE.x + 8, OTE.z - 6], [-30, -120]];
    yield 1; for (const [x, z] of wardFlags) rt.scene.add(saitoNobori(W, x, z, 5.5));
    // 中枢曲輪の道の上の小屋は置かず、番所は平場の脇へ寄せる。
    if (high) yield* gotenK(rt, 22, -84, {
      w: 6, d: 4, rot: -0.3, tile: false, fieldFort: true, weatheredBoards: true, utilityBoardWalls: true,
      boardRoofColors: [0x746650, 0x85745d, 0x6a604f, 0x958066, 0x7c705d],
      name: '中枢曲輪の番所', kind: 'bansho', team: 1, naka: true,
      // 六歩幅の番所も、内側の板戸と玄関の開口を揃える。
      profile: 'inabayama', doorX: 0, entryW: 2.1, doorFire: false, noTarget: true,
    });
    else rt.scene.add(hut(W, 22, -84, 6, 4, -0.3, { wall: 0x6a5238 }));
    // ---- 織田勢：木下藤吉郎の手（自分の持ち場）、柴田勝家の手、丹羽長秀の手 ----
    yield 1; F.kino = yield* allyGroupK(rt, { fixed: true, name: '木下藤吉郎の手', anchor: { x: 28, z: 104 }, facing: Math.PI, width: 12, aggro: 8 },
      dress([{ type: 'busho', n: 1, o: { name: '木下藤吉郎', invuln: true, horse: true } }, { type: 'ashigaru', n: 9 }, { type: 'gun', n: 2 }], ODA));
    yield 1; F.kinoU = F.kino.units[0];
    // 11/6 fix61（時代考証）：「藤吉郎」と名を大書した幟は当時の旗印に無い作り物だった。組の目印は字の無い黄の幟（名は頭上の名札）。
    // 案内旗は幟用の布へ染める。指物用だけを染めると、幟は白い無地のまま残る。
    customFlag('inabaGuide', F44CF ? INABA_GUIDE_NOOP : () => {}, '#d5b44e', true);
    yield 1; const guideFlag = nobori(W, 0, 0, 'inabaGuide', 5.5);
    guideFlag.position.set(-0.7, 0, -0.35); guideFlag.scale.set(1.5, 1, 1.5);
    F.kinoU.mesh.add(guideFlag);
    F.kinoFlag = guideFlag.userData.flag;
    // 11/8 critic60 二1：柴田は瑞龍寺山の砦攻め。藤吉郎と町・七曲り・本丸へ上がる手は名の無い木下の後備にする
    yield 1; F.shiba = yield* allyGroupK(rt, { fixed: true, name: '木下の後備', anchor: { x: 52, z: 96 }, facing: Math.PI, width: 14, aggro: 8 },
      dress([{ type: 'samurai', n: 1, o: { invuln: true, horse: true } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 11 }], { flag: 'kari' }));
    yield 1; F.niwa = yield* allyGroupK(rt, { fixed: true, name: '丹羽長秀の手', anchor: { x: 8, z: 116 }, facing: Math.PI, width: 12, aggro: 8 },
      dress([{ type: 'samurai', n: 1, o: { name: '丹羽長秀', invuln: true, horse: true } }, { type: 'ashigaru', n: 8 }, { type: 'bow', n: 3 }], { flag: 'sujikai' }));
    // 紙（battle_events_1101）：滝川一益も稲葉山へ。小勢で丹羽の脇に置く（頭上に名）。
    yield 1; F.taki = yield* allyGroupK(rt, { fixed: true, name: '滝川一益の手', anchor: { x: -14, z: 120 }, facing: Math.PI, width: 8, aggro: 8 },
      // 11/20 K365 クラウド38（kaito_now ③）：兵の旗が織田の永楽銭のままで、隣の丹羽（直違）・佐久間と違い滝川の手が見分けられなかった。滝川の旗（丸に竪木瓜）に
      dress([{ type: 'busho', n: 1, o: { name: '滝川一益', invuln: true, horse: true } }, { type: 'ashigaru', n: 5 }, { type: 'gun', n: 2 }], { ...ODA, flag: 'takigawa' }));
    yield 1; F.oda = [F.kino, F.shiba, F.niwa];
    // 藤吉郎の手は崩れても旗の下へ戻る（手が崩れただけで攻めを打ち切らない）
    F.kino.noRout = true;
    yield 1; for (const g of F.oda) { g.formation = 'yari'; }
    // 話す相手は列の端でなく、出だしから見える通り側の持ち場へ。
    // 一人と持ち場を交換するだけで、兵の数と列の密度を保つ。
    const slotPoint = { x: 0, z: 0 };
    let talkSlot = F.kinoU, talkDistance = Infinity;
    for (const u of F.kino.units) {
      yield 1; F.kino.slotPos(u.slot, F.kino.units.length, slotPoint);
      const d = Math.hypot(slotPoint.x - 32, slotPoint.z - 108);
      if (d < talkDistance) { talkDistance = d; talkSlot = u; }
    }
    const oldSlot = F.kinoU.slot;
    F.kinoU.slot = talkSlot.slot; talkSlot.slot = oldSlot;
    for (const u of [F.kinoU, talkSlot]) {
      yield 1; F.kino.slotPos(u.slot, F.kino.units.length, slotPoint);
      u.pos.set(slotPoint.x, W.heightAt(slotPoint.x, slotPoint.z), slotPoint.z);
      u.mesh.position.copy(u.pos);
    }
    // カメラから本人まで幹が重ならない余白。設営時だけ調べる。
    for (let i = 0; i <= 4; i++) {
      yield 1; const t = i / 4;
      W.clearTreesAround(44 + (F.kinoU.pos.x - 44) * t, 112 + (F.kinoU.pos.z - 112) * t, 5);
    }
    const n = RANKS[rt.G.rank].squad;
    if (n) rt.makeSquad({ x: 36, z: 114 }, Math.PI, [{ kind: 'spear', n }]);
    // ---- 町に残る斎藤の番の兵 ----
    // 十八人のうち九人は戸口の脇を守る。家までの距離と列の密度を保ち、正面を空ける。
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 開戦の乱戦（10/30）：番の兵を四人厚くし、火付けの段の間は崩れず（noRout は②の段で外す）傷を浅くする。
    //   持ち場の 25m 先で、走り込む味方の三組と押し合い斬り合う群れが25秒の画面に残る。
    yield 1; F.town = yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '町の番の兵', anchor: { x: 40, z: 88 }, facing: 0, order: 'hold', seekRange: 80, width: 8, aggro: 9, morale: 95, noRout: true, dmgMult: 0.5, fleeDir: { x: 0, z: -1 } },
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 12 }]);
    F.houseGuards = F.houses.slice(0, 3).map((h) => enemyGroup(rt, {
      fixed: true, faction: 'saito', name: '火付けを防ぐ足軽',
      // 軒の角から離した前庭で構える。斬り合いの視点が壁に寄って画面を塞がない。
      anchor: { x: h.x + h.frontX * 6.5 + h.frontZ * 6.5, z: h.z + h.frontZ * 6.5 - h.frontX * 6.5 }, facing: 0, order: 'hold',
      width: 2, aggro: 0, seekRange: 10, morale: 85, noRout: true, dmgMult: 0.5, formation: 'yari', fleeDir: { x: 0, z: -1 },
    }, dress([{ type: 'ashigaru', n: 3 }], { flag: 'saito' })));
    // 後続はすでに町の通りまで下りている。山道の移動で斬り合いを長く途切れさせない。
    // 物見・伏兵・旗本は持ち場を守る。段の切り替えで兵を増やさない。
    // 10/30：(32,36) は町の北の崖の上の棚（高さ 16m・町より 10m 上）で、町から登れず、ピンを追う遊び手が崖下で止まった。崖の下の通りへ下ろす。
    // 通りの味方へ寄せる。十歩の持ち場待ちでは弓兵も射程外で止まっていた（全戦の通し④）。
    // 12/11 kaito_play_1211 の5（始まる前の敵）：この組は火付けの段の途中で下知（sent）を受けて寄せる筋なのに、始めから「かかれ」で四十m 先まで探し、
    //   藤吉郎と話す前（開戦三〜三十秒）に織田の備と斬り合って「左翼、崩れました」「山へ逃げていく」の声が出ていた→下知までは持ち場で構える（?k1211in5=0 で前）
    yield 1; F.town2 = yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '城から下りた斎藤勢', anchor: { x: 34, z: 46 }, facing: 0, order: K1211IN5 ? 'hold' : 'attack', aggro: K1211IN5 ? 4 : 10, seekRange: K1211IN5 ? 8 : 40, historicalOrders: true, width: 7, morale: 85, fleeDir: { x: 0, z: -1 } },
        [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }, { type: 'bow', n: 3 }]);
    F.townGuards = [F.town, F.town2, ...F.houseGuards];
    // 12/11 kaito_play_1211 の5・19（始まる前の敵・任務の相手が居ない）：藤吉郎と話す前（開戦二秒）から織田の槍組・柴田の仕寄りが町の番の兵と
    //   火付けを防ぐ足軽へ「かかれ」で寄せ、話した時（七十秒）には任務の相手が討ち尽くされていた（描かずの組の書き出し：町の番 30秒で0人）。
    //   話すまでは町の守兵を的にせず、守兵も構えたまま（burnStart で戻す）
    yield 1; if (K1211IN5) for (const g of F.townGuards) if (g) { g._preTalk = { order: g.order, aggro: g.aggro, seekRange: g.seekRange }; g.order = 'hold'; g.aggro = 0; g.seekRange = 0; for (const u of g.units) u.noTarget = true; }
    // 11/1 夕（稲葉山72：乱戦が薄い）：持ち場の前二十〜三十歩は軽い兵が隠れる間合いで、本物の兵はまばらだった。
    //   井口の町の家（44,78）の右手の通り（画面の真ん中から右）に、織田の手と町の番が槍を交えて押し合う群れを二つ置く。
    //   前線は画面の奥行きに沿わせ、両軍を横顔で見せる。崩れず・持ち場を離れず・傷は浅い。家への道と戸口は空ける。
    //   夜の暗転で片付ける。奥の軽い乱戦を一つ減らして重さを釣り合わせる。
    F.townPairs = [];
    yield 1; {
      const yaw = 1.26, fx = Math.sin(yaw), fz = Math.cos(yaw), face = Math.atan2(-fx, -fz);
      const mel = (g) => { g.noRout = true; g.noAI = true; g.fire = false; g.morale = 100; g.dmgMult = 0.2; F.townPairs.push(g); return g; };
      // 同じ二組・同じ兵数を通りの一続きの前線へ寄せる。戸口は空ける。
      [[53.5, 80.3], [55.5, 74.3]].forEach(([mx, mz], k) => {
        mel(allyGroup(rt, { fixed: true, fullStrength: true, name: '町へ入った織田の手', anchor: { x: mx - fx * 2.2, z: mz - fz * 2.2 }, facing: yaw, order: 'hold', width: 5, formation: 'yari', aggro: 9, morale: 100 },
          dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }], ODA)));
        mel(enemyGroup(rt, { fixed: true, faction: 'saito', name: '通りを守る斎藤の兵', anchor: { x: mx + fx * 2.2, z: mz + fz * 2.2 }, facing: face, order: 'hold', width: 5, formation: 'yari', aggro: 9, morale: 100, fleeDir: { x: fx, z: fz } },
          dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }], { flag: 'saito' })));
      });
    }
    // 味方が並ぶ持ち場だけを戸口の両脇へ寄せる。戦う相手・追撃・兵数は変えない。
    yield 1; for (const g of F.oda) {
      const slotPos = g.slotPos;
      g.slotPos = function (i, n, out) {
        const point = slotPos.call(this, i, n, out);
        if (F.step !== 1 || this.routed) return point;
        for (const h of F.houses) {
          const dx = point.x - h.entrance.x, dz = point.z - h.entrance.z;
          const along = dx * h.frontX + dz * h.frontZ;
          const across = dx * h.frontZ - dz * h.frontX;
          if (along < -.4 || along > 6 || Math.abs(across) >= 1.6) continue;
          const shift = across >= 0 ? 2.2 : -2.2;
          point.x += h.frontZ * shift; point.z -= h.frontX * shift;
        }
        return point;
      };
    }
    // 打って出る兵は七曲り（大手道）の一番下の坂で待ち（新手はその上の折れ）、道を縦列で下って鹿垣の西の端へ寄せる。
    // 道の外の山肌は急で歩けない（11/3 kaito Z：城兵が坂の途中で止まり、矢印の先へ来なかった）。
    yield 1; F.ote = inabaSallyGroup(rt, 'ote');
    F.ote2 = inabaSallyGroup(rt, 'ote2');
    // 町と麓の守兵も、大手に割り振った仮の千人の一部として表示する。
    // 山上の備だけでは、放火と出撃の戦いの損耗が総勢へ全く反映されない。
    // 表示専用の参照を設営時にまとめ、兵・命令・乱戦の人数は変えない。
    F.oteForceGroups = [...F.townGuards, F.ote, F.ote2];
    // 最初の折れの先で迎える。場面替え直後の味方の列へ守兵を重ねない。
    // 登り口の守りは一組だけ（小さな斬り合いを重ねて搦手を長くしない。一つの戦は4〜7分）。
    F.climbGuards = [0.25].map((t, i) => enemyGroup(rt, { fixed: true, faction: 'saito',
      name: i ? '坂の下の段の守り' : '坂の登り口の守り',
      anchor: { x: KARA_TRAIL[1][0] + (KARA_TRAIL[2][0] - KARA_TRAIL[1][0]) * t, z: KARA_TRAIL[1][1] + (KARA_TRAIL[2][1] - KARA_TRAIL[1][1]) * t },
      facing: Math.PI / 2, order: 'hold', aggro: 0, width: 2, morale: 85, noAI: true, historicalOrders: true }, [{ type: 'ashigaru', n: 5 }]));
    // 物見の後ろの見回りの組。細い道の上で列の頭とぶつかる（裏道の一番の斬り合い）
    yield 1; F.patrol = yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '坂の見回りの組', anchor: { x: KARA[1][0] + (KARA_LEGS[1][1][0] - KARA[1][0]) * 0.22, z: KARA[1][1] + (KARA_LEGS[1][1][1] - KARA[1][1]) * 0.22 }, facing: PATROL_FACING, order: 'hold', aggro: 0, width: 3, morale: 75, noAI: true, historicalOrders: true, formation: 'yari' },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], { flag: 'saito' }));
    F.kguard = yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '搦手の守り', anchor: { ...KIDO_MAMORI }, facing: KIDO_FACING, order: 'hold', aggro: 14, width: 8, morale: 90, fleeDir: { x: 1, z: 0 }, formation: 'yari' },
      // 木戸前の最後の折れは上の段の鉄砲二挺にも撃たれる。木戸の守りの鉄砲は一挺にし、槍の守りと斬り合える間を残す（10/28）。
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 1 }]);
    yield 1; F.scout = yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '斎藤の物見', anchor: { x: KARA[1][0], z: KARA[1][1] }, facing: SCOUT_FACING, order: 'hold', aggro: 10, width: 2, morale: 70, fleeDir: { x: 0.4, z: -1 } },
        [{ type: 'ashigaru', n: 2 }]);
    F.ambush = yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '岩陰の伏兵', ambush: true, anchor: { x: KARA[2][0], z: KARA[2][1] }, facing: AMBUSH_FACING, order: 'hold', aggro: 12, width: 3, morale: 80, fleeDir: { x: 0.5, z: -1 }, formation: 'yari' },
          dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], { flag: 'saito' }));
    yield 1; F.ambushGun = yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '上の段の鉄砲', anchor: { ...UPPER_GUN_MAMORI }, facing: UPPER_GUN_FACING, order: 'hold', aggro: 30, width: 2, morale: 70, fleeDir: { x: 0.5, z: -1 } },
          [{ type: 'gun', n: 2 }]);
    // 本丸の旗本は持ち場を離れない（共通の寄せで山の下まで追って来て、本丸が空になっていた。10/28）。
    F.hata = [(yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '本丸の旗本', anchor: { x: HON_MAMORI[1].x, z: HON_MAMORI[1].z }, facing: HON_MAMORI[1].facing, order: 'hold', width: 4, aggro: 8, morale: 90, formation: 'yari', historicalOrders: true }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }])), (yield* enemyGroupK(rt, { fixed: true, faction: 'saito', name: '御殿前の控え', anchor: { x: HON_MAMORI[2].x, z: HON_MAMORI[2].z }, facing: HON_MAMORI[2].facing, order: 'hold', width: 4, aggro: 6, morale: 90, formation: 'yari', historicalOrders: true }, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }]))];
    // 書いた人数の表（honDeban が、本丸へ向かう時に一度だけ足りない分を足す）
    F.hata[0]._banList = [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }]; F.hata[1]._banList = [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }];
    if (F.tatsu) F.tatsu._banList = dress([{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 2 }], { flag: 'saito' });
    // 合図の前に退ける守りを一度だけ束ね、任務と印と自動操作で共有する。
    F.honGuards = [...F.hata, F.tatsu, F.keep.guard];
    // 段の決まり（siege_stages.js・docs/siege_honjin_spec_1107.md 5・13章）：町 → 大手 → 搦手の木戸 → 本丸。今の段の守りだけが打って出る
    yield 1; F.stages = siegeStages(rt, [
      { groups: [F.town, F.town2], at: { x: 34, z: 46 }, done: () => F.step >= 2 },
      { groups: [F.ote], at: { x: OTE.x, z: OTE.z }, done: () => F.step > 2, report: '大手の斎藤勢、まだ退きませぬ！', reportAfter: 80 },
      { groups: [F.kguard], at: { ...KIDO_MAMORI }, done: () => F.step > 3, report: '搦手の木戸、まだ破れず！', reportAfter: 80 },
      { groups: F.honGuards.filter(Boolean), at: HON, done: () => false },
    ], { runner: '使番' });
    // 山道と主殿の別組も、それぞれ仮の四百・千二百の内数として損耗表示へ結ぶ。
    // 主殿入口の旗本は備え表の接続先なので重ねない。兵・命令・乱戦は変えない。
    // 設営時に参照をまとめ、表示を更新するたびに配列を作らない。
    yield 1; F.saitoForceGroups = {
      ibHineno: F.oteForceGroups,
      ibWater: [...F.climbGuards, F.scout, F.patrol, F.ambush, F.koshiGuard, F.kguard, F.ambushGun, F.towerArchers].filter(Boolean),
      ibTatsu: [...F.hata, F.tatsu, ...F.keep.kin],
    };
    F.nGun = yield* allyGroupK(rt, { fixed: true, name: '丹羽の鉄砲衆', anchor: { x: 2, z: 112 }, facing: Math.PI, width: 8, aggro: 4, formation: 'line' }, dress([{ type: 'gun', n: 4 }], ODA));
    // 11/19 クラウドヒ三（kaito_now 3「天王寺の出来に」）：始まりで本人の八十 m 内の味方は手勢の八十ほど（天王寺・岡山は四百五十）。丹羽の鉄砲衆の左右に織田の槍組を二つ足す（本物 +20・hold のまま持ち場から動かさない）
    yield 1; F.nYari = [-9, 9].map((dx) => allyGroup(rt, { fixed: true, name: '織田の槍組', anchor: { x: 2 + dx, z: 118 }, facing: Math.PI, width: 5, formation: 'yari', yariRanks: 3, spacing: 1.2, aggro: 8, seekRange: 14, order: 'hold' }, dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }], ODA)));
    F.torchG = yield* allyGroupK(rt, { fixed: true, name: '火付けの足軽', anchor: { x: 26, z: 110 }, facing: Math.PI, width: 2, aggro: 0 }, dress([{ type: 'ashigaru', n: 2, o: { weapon: 'none' } }], ODA)); F.torchQueue = [];
    // 公記に確かな総勢はなく、備え表の仮数の内訳として扱う。
    // https://ja.wikisource.org/wiki/信長公記 （首巻「いなは山御取候事」）
    // 火付け組は藤吉郎、鉄砲組は丹羽の内数。別組の損耗も表示へ含め、総勢へ重ねて足さない。
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 設営時だけ参照を束ね、戦う兵・命令・毎コマの割り当ては増やさない。
    F.odaForceGroups = { ibKino: [F.torchG], ibNiwa: [F.nGun] };
    yield 1; for (const g of [F.town2, F.ote, F.ote2, F.kguard, F.scout, F.ambush, F.ambushGun]) { yield 1; g.formation = 'yari'; g.yariRanks = Math.max(2, Math.ceil(g.count / 6)); g.aggro = Math.min(g.aggro, 10); }
    for (const g of [F.town, ...F.hata, F.tatsu]) { yield 1; g.formation = 'yari'; g.yariRanks = Math.max(2, Math.ceil(g.count / 6)); }
    F.town2.sent = false; F.ote2.sent = false;
    // 合図の小屋も中へ入れる板倉にする推定復元。位置と外寸、外から火を付ける札は保つ。
    // 小さな幅に合わせた板戸を左右へ引き、板床・梁・蓋箱は共通の室内で使い回す。
    // 戸の重なりと当たりで狭まる分を見込み、荷を持って通る口に余裕を取る。
    // 内幅二・七歩に、全開の戸二・三歩と左右二十センチの逃げを収める。
    if (high) yield* gotenK(rt, HON.x + 8, HON.z + 9, {
      w: 3, d: 2, tile: false, fieldFort: true, weatheredBoards: true, utilityBoardWalls: true,
      name: '本丸の小さな板倉', kind: 'kura', team: 1, naka: true, profile: 'inabayama',
      doorX: 0, entryW: 1.15, doorFire: false, noTarget: true,
    });
    else rt.scene.add(hut(W, HON.x + 8, HON.z + 9, 3, 2, 0));
    // ---- 大軍（軽い作り）：瑞龍寺山の信長の本陣、美濃三人衆、城を囲む織田勢 ----
    const DA = (x, z, w, d, count, facing, armor, flag, seed) => W.addDistantArmy({ x, z, w, d, count, facing, armor, flagTex: flagTexture(flag), seed });
    // 瑞龍寺山の本陣：信長と旗本（控えは周りの大軍。信長で遊ぶ時は旗本だけ）
    yield 1; F.odaCamp = yield* campK(rt, { x: ZUI.x, z: ZUI.z, facing: ZUI_FACING, team: 0, faction: 'oda', mon: 'oda', general: { name: '織田信長' }, guard: 15, reserve: 0, runTo: { x: -25, z: 100 } });
    yield 1; for (const [x, z, k] of [[ZUI.x - 10, ZUI.z + 8, 'oda'], [ZUI.x - 4, ZUI.z + 9, 'eiraku'], [ZUI.x + 4, ZUI.z + 9, 'oda'], [ZUI.x + 10, ZUI.z + 8, 'eiraku']]) rt.scene.add(nobori(W, x, z, k, 6.5));
    DA(ZUI.x - 16, ZUI.z + 20, 26, 12, 220, ZUI_FACING, 0x2a2622, 'oda', 15671);
    yield 1; DA(ZUI.x + 14, ZUI.z - 12, 24, 10, 160, ZUI_FACING, 0x2a2622, 'eiraku', 15672);
    // 町を焼く日（①まで）の、織田の手が山すそへ攻め上った跡。兵は足さず、物だけで見せる：
    // 坂へ一列に立て残した幟・番所の表の柵に掛けた梯子・坂の下に捨てた竹束と梯子。二軒目の火の家へ向かう視点の右奥と、大手の坂に置く。
    // 鹿垣の段（②）で隠す（翌日は斎藤勢がこの坂を下る）。形と材質は設営時に一度だけ作る。
    {
      const marks = new THREE.Group();
      for (const [x, z, k] of [[6, 56, 'oda'], [9.5, 52.5, 'eiraku'], [12.5, 49, 'oda'], [15, 45.5, 'eiraku'], [-31, 46, 'oda'], [-27, 41.5, 'eiraku'], [-23.5, 37.5, 'oda'], [27, 41, 'eiraku'], [33, 40.5, 'oda']])
        marks.add(nobori(W, x, z, k, 5.5));
      // 柵の表（z = 番所の前の縁）へ立て掛けた梯子。足は柵の二歩手前の地面。
      const fz = FUMOTO.z + FUMOTO.hd - .7;
      yield 1; const ladders = [[FUMOTO.x - 5, 0], [FUMOTO.x - 1.5, 0], [FUMOTO.x + 6, 0]].map(([x]) => hashigo({ x, y: W.heightAt(x, fz + 2.2), z: fz + 2.2 }, { x: x + .2, y: W.heightAt(x, fz) + 2.7, z: fz + .25 }));
      // 坂の下に投げ出した梯子（地面に沿わせて寝かせる）
      for (const [x, z, a] of [[8, 58, .6], [-29, 49, -.4]]) {
        yield 1; const ex = x + Math.sin(a) * 4.2, ez = z + Math.cos(a) * 4.2;
        ladders.push(hashigo({ x, y: W.heightAt(x, z) + .06, z }, { x: ex, y: W.heightAt(ex, ez) + .06, z: ez }));
      }
      for (const m of ladders) { yield 1; m.userData.camBlock = false; marks.add(m); }
      // 捨てた竹束（倒れたもの・傾いたもの）
      const tg = tabaGeo(false, false, false, true), tm = tabaMat();
      for (const [x, z, ry, rz] of [[11, 55, .4, 1.35], [4.5, 53.5, -.3, .18], [14.5, 51.5, 1.1, 1.4], [-25, 44, .2, .2]]) {
        yield 1; const m = new THREE.Mesh(tg, tm); m.position.set(x, W.heightAt(x, z) + (rz > 1 ? .45 : 0), z); m.rotation.set(0, ry, rz); m.castShadow = true; marks.add(m);
      }
      rt.scene.add(marks);
      F.dayOneMarks = marks;
    }
    // ---- 部隊（butai.js）：囲む織田の備と、山の曲輪に籠もる斎藤の備。名目の数を持ち、近い所だけ本物の兵になる ----
    // （物語の組＝藤吉郎・柴田・丹羽の手はそのまま。部隊は、その外の大きな流れ＝軍議の作戦で動く手）
    const mkB = (o) => makeButai(rt, { real: 0, ...o });
    const ODA_B = { team: 0, faction: 'oda', armor: 0x2a2622 };
    // 名目の兵数は保ち、各隊の一人だけを実在の将にする。森は名のある装備表の十文字槍と豪傑の型。
    yield 1; F.oteYose1 = mkB({ ...ODA_B, armor: 0, name: '森可成の手', general: '森可成', kind: 'ashigaru', mix: { ashigaru: 1 }, nominal: 180, real: 1, maxReal: 1, at: MORI_YOSE, facing: MORI_FACING, flag: 'tsuru' });
    F.oteYose2 = mkB({ ...ODA_B, name: '坂井政尚の手', general: '坂井政尚', kind: 'ashigaru', nominal: 180, maxReal: 0, at: SAKAI_YOSE, facing: SAKAI_FACING, flag: 'eiraku' });
    F.sakuma = mkB({ ...ODA_B, name: '佐久間信盛の手', general: '佐久間信盛', kind: 'ashigaru', nominal: 220, maxReal: 0, at: SAKUMA_YOSE, facing: SAKUMA_FACING, flag: 'oda' });
    yield 1; F.ikeda = mkB({ ...ODA_B, armor: 0, name: '池田恒興の手', general: '池田恒興', kind: 'bow', mix: { bow: 1 }, nominal: 160, real: 1, maxReal: 1, at: IKEDA_YOSE, facing: IKEDA_FACING, flag: 'ageha' });
    // 公記では三人衆の参着は翌日の囲みの後。放火の時点では備も旗も置かない。
    F.sannin = null;
    F.attackers = [F.oteYose1, F.oteYose2, F.sakuma, F.ikeda];
    const SAI_B = { team: 1, faction: 'saito', armor: 0x5a6682, flag: 'saito' };   // 暗い具足は影で黒い筒に見える。紺の胴に明るい威糸で、遠目にも腕と笠が分かれる
    F.oteB = mkB({ ...SAI_B, name: '大手の備（日根野弘就）', kind: 'ashigaru', nominal: 100, real: 4, maxReal: 4, at: { x: OTE.x, z: OTE.z - 6 }, facing: 0 });
    yield 1; F.hyakuB = mkB({ ...SAI_B, armor: 0x5c6a58, name: '東の尾根道の備（長井道利）', kind: 'bow', nominal: 80, real: 4, maxReal: 4, at: NAGAI_MAMORI, facing: NAGAI_FACING });
    F.koshiB = mkB({ ...SAI_B, name: '西の裏道の備', kind: 'ashigaru', nominal: 40, maxReal: 0, at: KOSHI_MAMORI, facing: KOSHI_FACING });
    F.niB = mkB({ ...SAI_B, armor: 0x5c6a58, name: '二の丸の備', kind: 'ashigaru', nominal: 40, maxReal: 0, at: NI_MAMORI, facing: NI_FACING });
    F.honB = adoptGroup(mkB({ ...SAI_B, name: '主殿前の旗本', nominal: F.keep.guard.count, maxReal: 0, at: F.keep.guard.anchor, facing: SHUDEN_FACING }), F.keep.guard);
    F.defenders = [F.oteB, F.hyakuB, F.koshiB, F.niB, F.honB];
    yield 1; F.defendTotal = F.defenders.reduce((s, b) => s + b.nominal, 0);
    F.attackTotal = F.attackers.reduce((s, b) => s + b.nominal, 0);
    for (const b of [...F.attackers, ...F.defenders]) b.order({ id: 'hold' });
    // ---- 区域（siege_zones.js）：大手（三の丸）・腰曲輪・二の丸・本丸、と長良川の舟着き（龍興の退路） ----
    yield;   // K626（stall_kick 係 iMac 11/29）：重い段を割る（一コマ返す）
    buildInabaBoats(rt);
    // 本丸は、自分が合図の段（step 4）に入るまで数えない（物語より先に味方が本丸を取ってしまわないように）
    const C = F.castle;
    yield 1; F.SZ = makeSiegeZones(rt, {
      zones: [
        { id: 'ote', name: '大手（三の丸）', test: C.kuruwa.ote.test, pos: C.kuruwa.ote.centroid, need: 4, hold: 10, next: 'hon' },
        { id: 'koshi', name: '腰曲輪', test: (x, z) => C.kuruwa.koshi1.test(x, z) || C.kuruwa.koshi2.test(x, z), pos: C.kuruwa.koshi1.centroid, need: 3, hold: 8, next: 'ni' },
        { id: 'ni', name: '二の丸', test: C.kuruwa.ni.test, pos: C.kuruwa.ni.centroid, need: 4, hold: 10, next: 'hon' },
        // kaito 10/1：本丸の hold を 40→24 に詰めた（遊んで10分ほどかかる戦を4〜7分に。ここが一番長い待ちだった）
        { id: 'hon', name: '本丸', test: (x, z) => F.step >= 4 && C.kuruwa.hon.test(x, z), pos: { x: HON.x, z: HON.z }, need: 5, hold: 24 },
        { id: 'funa', name: '長良川の舟着き', test: (x, z) => Math.hypot(x - FUNA.x, z - FUNA.z) < 12, pos: FUNA, need: 3, hold: 8, start: ZONE_STATE.NEUTRAL },
      ],
      links: [['ote', 'hon'], ['koshi', 'ni'], ['ni', 'hon']],
      friendTeam: 0, enemyTeam: 1,
      totalDefenders: 60,
      commander: () => F.keep && F.keep.lord,
      noReinforce: () => true,
      escape: { zoneId: 'funa', rally: FUNA },
      quietRange: [15, 25],
      onFall: (id) => this.onZoneFall(rt, id),
      // 曲輪の占拠は局地の働き。城全体の開城は合図の後の包囲で描く。
    });
    // ---- 城の頭（siege_ai.js）：持ち場・圧された時に退く・攻め手が乱れたら打って出る ----
    yield 1; F.DA = makeDefenseAI(rt, {
      posts: [
        { id: 'ote', butai: F.oteB, at: { x: OTE.x, z: OTE.z - 4 }, next: 'hon', watch: [{ at: { x: 0, z: -40 }, range: 30 }] },
        { id: 'hyaku', butai: F.hyakuB, at: { x: HYAKU[3][0], z: HYAKU[3][1] }, next: 'hon', watch: [{ at: { x: HYAKU[2][0], z: HYAKU[2][1] }, range: 26 }] },
        { id: 'koshi', butai: F.koshiB, at: KOSHI_MAMORI, next: 'ni' },
        { id: 'ni', butai: F.niB, at: NI_MAMORI, next: 'hon' },
        { id: 'hon', butai: F.honB, at: { x: HON.x + 2, z: HON.z - 4 } },
      ],
      reserves: [],
      fallback: { x: HON.x, z: HON.z - 6 },
    });
    // 束33：縄張りの今の様子（nawabari.js・束19）を rt にも持たせる（軍議の俯瞰の説明・小地図・制圧の札）
    yield 1; F.K = makeNawabari(rt, F.castle, { SZ: F.SZ, team: 1, friendTeam: 0 });
    rt.nawabari = F.K;
    F.keep.guard.formation = 'yari';
    for (const [x, z] of [[-24, -90], [22, -86], [OTE.x - 14, OTE.z - 12], [36, -116]]) rt.scene.add(saitoNobori(W, x, z, 6));
    rt.civilianBands = [...CIVILIAN_BANDS];
    for (const [x, z] of [[60, 120], [68, 110]]) { yield 1; rt.scene.add(campfire(W, x, z)); W.addFire(x, z); }
    F.farHomes = []; F.farFires = [];
    yield 1; F.farTown = yield* kMap(INABA_FAR_TOWN, ({ x, z, n, r, rot, seed }) => {
      const side = -1;
      const first = SOLIDS.length;
      // 避難する家族の戸口も町と同じ地面に据え、斜面の低い側は土台で支える。
      const v = village(W, x, z, { n, r, rot, fields: 4, seed, smoke: 0, groundedHomes: true });
      const homes = SOLIDS.slice(first).filter((s) => s.k === 'r' && s.hw > 3 && s.hd > 2.4);
      const wayMemo = new Map();
      // 家並みの外端の家から脇を回る。北の軍勢や、中央の家・畑へ戻らない。
      // 外端の一軒の戸口が塞がれていても、村の住人を省かず次の家を探す。
      // 探索は設営時だけ。置く家族は従来どおり一組で、人数や描画は増やさない。
      const candidates = [...homes].sort((a, b) => side > 0 ? b.x1 - a.x1 : a.x0 - b.x0);
      // 遠景の火は従来の外端の家に残し、避難する戸口の選び直しと分ける。
      if (candidates.length) F.farHomes.push(candidates[0]);
      const edge = side > 0 ? Math.max(...homes.map((s) => s.x1)) + 5 : Math.min(...homes.map((s) => s.x0)) - 5;
      const south = Math.max(...homes.map((s) => s.z1)) + 5;
      const joinZ = Math.max(south, side > 0 ? 156 : 146);
      const onward = side > 0 ? [[96, joinZ], [110, 172]] : [[-120, Math.min(joinZ, 172)], [-120, 172]];
      // 村外れの百姓も、固定の直線ではなく実際の家並みの外を退く。
      // 外端の家の延焼も先に避ける。見物場所が塞がる時は同じ外縁の道端を探す。
      // 定義の共用配列は変えず、設営時だけこの戦の二組を選び直す。
      const watchIndex = rt.civilianBands.findIndex((b) => b.mode !== 'inside'
        && b.kinds.includes('farmer') && (b.x > 0) === (side > 0));
      if (watchIndex >= 0) {
        const watch = rt.civilianBands[watchIndex];
        let placed = false;
        // 家並みの無い時や道を結べない時に、定義の固定路を残さない。
        // 安全な生活道のある場所だけで見物させ、川・軒・火を横切る避難を防ぐ。
        const spots = homes.length ? [watch, { x: edge, z: watch.z }, { x: edge, z: south }] : [];
        for (const spot of spots) {
          const way = villageCivilWay(W, homes, spot, edge, south, onward, rt.army, candidates[0], wayMemo);
          if (!way) continue;
          rt.civilianBands[watchIndex] = { ...watch, x: spot.x, z: spot.z, route: civilRoute(way) };
          placed = true;
          break;
        }
        if (!placed) rt.civilianBands.splice(watchIndex, 1);
      }
      for (const h of candidates) {
        const dx = -0.3 * (h.hw - 0.15);
        // 戸口の向きは家ごとに違う。民の配置判定が使う外接矩形からも離す。
        // 二人分の散らばりを含め、正面への線が最初に矩形を出る所まで延ばす。
        const outX = Math.abs(h.s) > 0.001 ? ((h.x1 - h.x) + 3.5 - Math.sign(h.s) * dx * h.c) / Math.abs(h.s) : Infinity;
        const outZ = Math.abs(h.c) > 0.001 ? ((h.z1 - h.z) + 3.5 + Math.sign(h.c) * dx * h.s) / Math.abs(h.c) : Infinity;
        const dz = Math.max(h.hd + 3, Math.min(outX, outZ));
        const door = { x: h.x + dx * h.c + dz * h.s, z: h.z - dx * h.s + dz * h.c };
        // 一軒の軒を回っただけで村の中へ斜めに戻らない。
        // 家並み全体の外側を南端までたどる。設営時だけ求める推定の生活道。
        const way = villageCivilWay(W, homes, door, edge, south, onward, rt.army, candidates[0], wayMemo);
        // 道を結べない戸口には民を閉じ込めない。歩行中も既存の水・斜面・兵・火の判定を使う。
        if (!way) continue;
        rt.civilianBands.push({ ...door, mode: 'inside', kinds: ['woman', 'child'],
          route: civilRoute(way) });
        break;
      }
      return v;
    });
    yield 1; for (const v of F.farTown) rt.scene.add(v);
    yield;   // K626（stall_kick 係 iMac 11/29）：重い段を割る（一コマ返す）
    buildInabaFieldLife(rt);
    // 寺・町の戸口と村の脇道を、民が実際に逃げる道へつなぐ。
    // 圧縮地形に合わせた推定の生活道。既存の踏み跡へ設営時だけ描き、面と材質は増やさない。
    // 共通の南の道は一度だけ踏む。重なる退き道だけが濃い大通りになるのを避ける。
    const civilLegs = new Set();
    for (const band of rt.civilianBands) {
      yield 1; let from = [band.x, band.z];
      for (const point of band.route) {
        const to = [point.x, point.z];
        const a = `${from[0]},${from[1]}`, b = `${to[0]},${to[1]}`;
        const key = a < b ? `${a}:${b}` : `${b}:${a}`;
        if (!civilLegs.has(key)) {
          civilLegs.add(key);
          W.stampTrail([from, to], 1.4, 65);
        }
        from = to;
      }
    }

    // 出兵して瑞龍寺山へ登った後の放火。時刻は不明なので夜襲にはせず、日のある場面にする。
    W.lookDark = false;
    yield 1; rt.setPhase('brief');
    rt.obj('main', '木下藤吉郎と話す', 'main', true);
    // 背景は戦の前の説明へ残し、冒頭は今の行動を短く伝える。
    rt.say('', '木下藤吉郎に近づいて話す', 3);
    rt.after(4, () => {
      if (F.step === 0 && !F.joinedKino && !F.ending && !rt.over) rt.say(officer(rt), '井口の町に火をかけるぞ。まず話を聞け', 4);
    });
    // 話を聞くまでは旗を動かさず、町の敵の手前で下知を渡す。
    rt.marker('kino', () => F.kinoU.alive ? F.kinoU.pos : null, '木下藤吉郎', { group: F.kino, guideAlways: true, guidePerson: () => F.kinoU, guideFootRing: true, guideRadius: 8, guideName: '木下藤吉郎と話す', guideTalk: true, guideVisibleOnly: true, guideCompact: true });
    F.talkKino = () => {
      if (F.joinedKino || F.step !== 0) return;
      F.joinedKino = true; rt.uninteract('talk');
      // 押したらその場で返す（kaito 11/2 W：「話す」を押しても何も起きなかった）。待たせずに火付けの段へ
      this.burnStart(rt);
    };
    // 藤吉郎の周りは手の兵が囲み、輪（8m）の縁で人垣に止められる。話せる間合いを人垣の外まで広げる（10/28 bot が 8 分止まった）。
    // 人垣の外まで届く共通の「話す」釦から、本人の意思で話を聞く。
    yield 1; rt.addInteract('talk', () => F.kinoU.alive ? F.kinoU.pos : null, '話す', F.talkKino, { r: 12, prio: 10 });
    yield;   // K626（stall_kick 係 iMac 11/29）：重い段を割る（一コマ返す）
    buildBattleJin(rt);
    yield 1; farSummit(rt);
    // 11/14 クラウドし（K096）：山の上の出丸・櫓・塀は霧の端（九十二歩）より先で霞の色に溶け切り、町から見上げると
    //   濃い山肌の前に白い格子（鉄塔のよう）と白い箱が浮いていた。山肌・木と同じ霞の上限を建物にも掛ける（後から足す物にも二秒後にもう一度）。
    yield 1; inabaBuildingHaze(rt);
    // 12/17 クラウドか（重さ）：二度目の霞の手は、二秒の時計でなく支度の組み（compileAsync）の直前（rt.primeOpening）に掛ける。
    //   時計が組みの後に回ると、霞の付いた材質が戦の中で組み直された（描くまま iPhone 見なしで一コマ 222秒・この箱）。?k1217ibh=0 で前
    if (K1217IBH) {
      const po = rt.primeOpening;
      rt.primeOpening = function (...a) { try { inabaBuildingHaze(rt); rt._ibhPrimed = true; } catch (e) {} return po && po.apply(this, a); };
    }
    yield 1; setTimeout(() => { if (!rt.over && !rt._ibhPrimed) inabaBuildingHaze(rt); }, 2000);
  },

  // 12/11 kaito_play_1211 の5：藤吉郎と話す前（F.step 0）は、布陣の表の塊も武将に付けた塊も持ち場で待つ（fujin_wake.js・fujin_place.js の口）
  fujinHoldStrict: true,   // 12/11 dreamy-mendel：待たせる間は、十八 m 内の相手でも待ちを解かない（depth_reserve.js engageNear）
  // 12/11 dreamy-mendel（kaito_play_1211 の30「味方が少ない」）：七曲り〜入口曲輪・中枢曲輪（step 3）で、山の斜面の斎藤の表の塊（西の裏手の備・西の斜面の備 四十四人ずつ）が
  //   起きて曲輪の本人へ寄せ、本人の四十m 内が敵 77・味方 2 になった（織田の表の塊は麓の囲みのまま・描かずの bot 446〜508秒）→この段の間、斎藤の表の塊は持ち場で構える（?k1211in6=0 で前）
  fujinWakeHold(rt, g) { return K1211IN5 && (!(rt.flags.step >= 1) || K1211IN6 && g?.team === 1 && rt.flags.step === 3); },
  fujinFollowHold(rt) { return K1211IN5 && !(rt.flags.step >= 1); },

  // ① 城下に火を放つ
  burnStart(rt) {
    const F = rt.flags;
    if (F.step >= 1) return;
    F.step = 1; F.stepT = rt.t; F.townK0 = rt.stats?.kills || 0; F.townBack = 0;
    F.torches = townTorches(rt);
    rt.setPhase('burn');
    F.townHorn = inabaGroupCall(rt, F.kino, 'horagai', 0.9);
    // 集合は済んだ。火付け中は旗へ呼び戻さず、家の印をたどらせる。
    rt.unmark('kino');
    rt.uninteract('talk');
    rt.banner('井口の町を焼け', '城下を焼き、城を孤立させる');
    // 信長で遊ぶ時：火付けは足軽の役目。当主は町の番の兵を払わせ、焼き働きを見届ける
    rt.obj('main', rt.G.lord ? `井口の町で守兵を払い、火付けを守れ（家${NEED}軒）` : `井口の町の家${NEED}軒に火を放て`, 'main', true);
    rt.say(officer(rt), rt.G.lord ? '町の兵を払え。火付けの足軽を守れ' : maeKatta(rt, 'sunomata') ? '墨俣の砦を守った組じゃな。井口の町へ走れ。家の軒に火を付けよ' : '井口の町へ走れ。家の軒に火を付けよ', 4);
    if (!rt.G.lord) rt.after(9, () => { if (!rt.over && !F.ending && F.step === 1) rt.say('足軽', '町の者に刃を向けるな', 3); });
    // 11/10 指示書：山麓から城の全景。いきなり山頂へ移さず「あそこまで登る」を一言で
    rt.after(16, () => { if (!rt.over && !F.ending && F.step === 1) rt.say('足軽', '……あそこまで登るのか。', 3); });   // 焼く迷い（A054）
    // K494 名場面：三年前（永禄七年）、竹中半兵衛が十数人で稲葉山城を乗っ取り、のち龍興に返した（通説・竹中家譜ほか）。
    rt.after(20, () => { if (!rt.over && !F.ending && F.step === 1) rt.say('組頭', '三年前、竹中半兵衛が十数人で取ったという城じゃ', 3.5); });
    // 家の印は今向かう一軒だけ（焼けたら次を示す。update の markHouses）
    if (rt.G.lord) { for (const h of F.houses) if (h.mine) this.sendTorch(rt, h); }
    // 火を付ける家は、はじめから印を付けた三軒（kaito 11/2 W：町のどの家か・何軒中何軒か・残りはどれかが分かるように）
    else for (const h of F.houses) if ((h.target = h.mine && h.i < NEED)) {
      rt.addInteract('h' + h.i, () => nearFireHouse(rt) === h ? h.approach : null, '火をつける', () => {
        if (nearFireHouse(rt) === h) { if (F.carry) this.tabaSet(rt); this.light(rt, h); }
      }, { r: HOUSE_FIRE_R + .01, prio: 10 });
    }
    this.markHouses(rt);
    if (!rt.G.lord) rt.objProgress('main', `家 0／${NEED}・井口の町の家へ`);
    // 味方の三組は駆けて町へ入り、着いたらそのまま近い番の兵へ掛かる（開戦の乱戦。10/30）
    const go = (g, x, z) => { g.order = 'move'; g.dest = { x, z }; g.speed = 3.4; g.onArrive = (gg) => { gg.order = 'attack'; gg.seekRange = 24; gg.anchor = { x, z }; gg.aggro = 12; }; };
    // 藤吉郎の旗は町の後ろ。先手と控えの間を退き道にする。
    go(F.kino, 32, 90); go(F.shiba, 40, 62); go(F.niwa, 0, 90);
    // 町の外れの見せ場を、家のない三本の往来へ寄せる。幅の合計を保ち、控えを一列厚くする。
    // 任務・当たり・実兵数は変えず、軽い兵と既存の土煙で前線をつなぐ。
    // 近い二十四歩は実兵の領分にし、家の脇へ寄った時も軽い影絵を正面に残さない。
    // 軽い兵は奥の押し合いを受け持つ。任務の敵と味方の数・当たりは保つ。
    // 11/1 点付け（敵の大軍・乱戦が薄い）：近い二十四歩を隠していたため、開戦25秒の持ち場（48,85）から二十〜四十歩の押し合いが消えていた。
    //   隠すのはカメラのすぐ前の九歩だけにし、持ち場の前（南東の空き地）にも一つ足す（軽い兵だけ。本物の兵・任務の数は変えない）。
    // 11/1 点付け（稲葉山70：敵の大軍・乱戦が薄い）：25秒の持ち場（35,95 の辺り）から bot は東北東の山すそを向く。
    //   西の外れ（14,82）の押し合いは画面の後ろだったので、東北東の草の斜面の手前（60,108）へ移す（幅・人数は同じ）。
    // 11/2 点付け（稲葉山68・三回とも同じ構図）：25秒の本人は（45,88）、カメラは南東（向き 0.73,-0.65）を向き、（60,108）の押し合いは画面の右外だった。
    //   一つ目をカメラの正面二十二歩（54,79）へ移し、前線を画面に横一面に見える向きにして幅を広げる（軽い兵だけ・本物の兵と任務は同じ）。
    //   この戦は朝靄で九十歩先が消えるので、押し合いは靄の浅い手前に置く。本人から十二歩の内は本物の兵に任せる。
    // 遠景も本陣と同じ黒漆の暖かな灰へ。青い具足の帯にせず、旗で両軍を分ける。
    F.townClash = [[54, 79, 26, 2.3, 12], [34, 66, 12, Math.PI, 14], [64, 68, 16, Math.PI, 14]].map(([x, z, w, facing, realNear], i) => rt.world.addClash({
      x, z, w, facing, seed: 156780 + i, gap: 2.8,
      noWake: true, noRout: true, host: false, nearHide: 9, realNear,
      measuredMelee: true, killRate: 0.025, maxDrift: 0.6, corpses: 16,
      // 町の奥の軽い乱戦。弱い端末では六割にする（遠景の数だけ。本物の兵は変えない）。
      A: { flag: 'oda', armor: 0x302d29, count: Math.round(w * (TIER.weak ? 4.4 : 8)), team: 0, faction: 'oda', flagRate: 0.35 },
      B: { flag: 'saito', armor: 0x38352f, count: Math.round(w * (TIER.weak ? 4.4 : 8)), team: 1, faction: 'saito', flagRate: 0.4 },
      play: (k, p, v) => rt.army.play(k, p, v * 0.65),
    }));
    // 火の手を見た町の番の兵が、松明の組へ斬りかかってくる
    // 11/1：押し合いの奥、山すその斎藤勢の大軍（軽い作り）。持ち場から南へ四十〜五十歩、町の火を見て麓の番所の前へ出た所。翌日の暗転で片付ける。
    // 11/1：麓の番所の前（60,42）は町の家の陰で25秒の画面に入らなかった。押し合いの奥、東北東の山すその斜面（82,118）に下ろし、町の火の方を向かせる（人数は同じ）。
    // 11/2：（82,118）は25秒の画面の右外で、朝靄（九十歩で消える）の向こうだった。町の押し合いのすぐ奥、カメラの正面四十五歩（77,70）へ寄せ、
    //   手前の押し合いの上へ斎藤勢の幟の林が重なって一つの大軍に見えるようにする（人数は同じ）。町の火の方（北西）を向く。
    F.saitoHost = rt.world.addDistantArmy({ x: 77, z: 70, w: 40, d: 12, count: TIER.weak ? 160 : 280, facing: Math.atan2(-0.73, 0.65), team: 1, terrainRanks: true,
      armor: 0x38352f, flagTex: flagTexture('saito'), flagRate: 0.5, kind: 'spear', seed: 156790 });
    if (F.saitoHost?.army) F.saitoHost.army.noWake = true;
    for (const g of F.townGuards || []) if (g && g._preTalk) { g.order = g._preTalk.order; g.aggro = g._preTalk.aggro; g.seekRange = g._preTalk.seekRange; g._preTalk = null; for (const u of g.units) u.noTarget = false; }
    F.town.order = 'attack'; F.town.seekRange = 60; F.town.aggro = 16;
    for (const g of F.houseGuards) { g.aggro = 10; g.seekRange = 10; }
    rt.after(2, () => {
      if (rt.over || F.ending || F.step !== 1 || gone(F.town)) return;
      // 転倒・退避中の番兵には叫ばせず、今いる戦える兵の足元から響かせる。
      if (!inabaGroupCall(rt, F.town, 'eshoutOrder', 1.3)) return;
      F.townGuardShoutT = rt.t;
      // 公記の敵味方を見分けかねた初動。戦う兵数・強さ・動きは保つ。
      rt.say('斎藤方の足軽', F.houses.some((h) => h.burnt) ? '火付けじゃ！　町を守れ！' : 'あの軍勢は敵か、味方か……町へ入って来るぞ！', 3);
    });
    rt.marker('town', () => nearGuard(rt, F.town, true), '町の番の兵', { red: true, group: F.town });
    // 味方もほかの家に火を放っていく
    // 松明を持った足軽が家に寄ってから火が上がる
    F.houses.filter((h) => !h.mine).forEach((h, k) => rt.after(14 + k * 9, () => this.sendTorch(rt, h)));
    rt.after(40, () => {
      if (F.ending || rt.over || F.step !== 1) return;
      charFarTown(rt);
      // 遠景も放火の日の煙として記録する。翌日の焼け跡へ高い煙を持ち越さない。
      // 公記は放火と翌日の囲みを分ける。煙の色・高さ・残り方は演出上の推定。
      F.farTownSmoke = INABA_FAR_TOWN.map(({ x, z, smokeSize }) =>
        rt.world.addSmokeColumn(x, rt.world.heightAt(x, z) + 5, z, { size: smokeSize, black: true }));
      for (const h of F.farHomes) F.farFires.push(rt.world.addFire(h.x, h.z, { h: 2.8, size: 2.4, blackSmoke: true }));
    });
    // 家に火が付くのを待たず、町の後続も斬り込む。
    rt.after(12, () => {
      if (rt.over || F.ending || F.step !== 1 || gone(F.town2)) return;
      F.town2.sent = true;
      F.town2.order = 'attack'; F.town2.seekRange = 70; if (K1211IN5) F.town2.aggro = Math.max(F.town2.aggro || 0, 10);
      // 新手も同じ発声条件にそろえ、声を出せる兵がいる時だけ台詞と札へ伝える。
      if (inabaGroupCall(rt, F.town2, 'eshoutOrder', 1.5)) {
        F.townShoutT = rt.t;
        rt.say('足軽', '城から新手じゃ！　皆、並んで迎えるぞ！', 3.5);
      }
      if (F.lit < NEED) rt.marker('town2', () => nearGuard(rt, F.town2, true), '城から下りた斎藤勢', { red: true, group: F.town2 });
    });
  },

  attackAction(rt) {
    const h = nearFireHouse(rt);
    if (!h) return false;
    this.light(rt, h);
    return true;
  },
  markHouses(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    // 今の目当ては八歩ほど優先する。等距離の家の間で印を揺らさない。
    const want = F.houseTargets || (F.houseTargets = [null]);
    const old0 = want[0];
    // 信長には松明の組の行き先を示し、空の家で待たせない。
    const torchTarget = rt.G.lord ? (F.torchHouse || F.torchQueue.find((q) => !q.burnt && q.mine)) : null;
    const action = nearFireHouse(rt);
    let first = null, d1 = Infinity;
    if (F.lit < NEED) for (const q of F.houses) {
      if (!(rt.G.lord ? q.mine : q.target) || q.burnt) continue;
      // 足軽には今火を付けられる家、信長には松明の組が向かう家を示す。
      if (action === q) { first = q; break; }
      const d = q === torchTarget ? -Infinity : Math.hypot(q.x - p.x, q.z - p.z) - (q === old0 ? 8 : 0);
      if (d < d1 || (d === d1 && q.i < first.i)) { first = q; d1 = d; }
    }
    want.length = 1; want[0] = first;
    if (!rt.G.lord) {
      // 足軽：まだ焼いていない印の家すべてに火の印。案内の先（矢印・行き先）は今向かう一軒だけ
      for (const q of F.houses) {
        if (!q.target) continue;
        const id = 'h' + q.i, lead = q === first;
        if (q.burnt || F.lit >= NEED) { rt.unmark(id); q.markLead = null; continue; }
        if (q.markLead === lead && rt.markers.some((m) => m.id === id)) continue;
        rt.unmark(id); q.markLead = lead;
        rt.marker(id, q.entrance, '火を放つ家', lead
          ? { h: 0, entrance: true, guideAlways: true, guideSymbol: 'fire', guideAttack: true, guideObject: q.m, guideDestination: () => q.approach }
          : { h: 0, entrance: true, guideSymbol: 'fire', guideObject: q.m });
      }
      return;
    }
    // 家の印は今向かう一軒だけ。焼けた家と次の候補の印も消す。
    for (const q of F.houses) if (q.mine && q !== first) rt.unmark('h' + q.i);
    if (first) {
      const q = first;
      const label = rt.G.lord ? (q === torchTarget ? '火付けの足軽が向かう家' : '次に足軽が焼く家') : '火を放つ家';
      const marker = rt.markers.find((m) => m.id === 'h' + q.i);
      if (marker) marker.label = label;
      else rt.marker('h' + q.i, q.entrance, label, { h: 0, entrance: true, guideAlways: true, guideSymbol: 'fire', guideAttack: true, guideObject: q.m, guideDestination: () => q.approach });
    }
  },
  // 味方の足軽が松明を持って家に寄り、着いてから火が上がる
  sendTorch(rt, h) {
    const F = rt.flags;
    if (h.burnt || F.ending || rt.over || F.step !== 1 || F.torchHouse === h || F.torchQueue.includes(h)) return;
    F.torchQueue.push(h);
  },
  torchTick(rt) {
    const F = rt.flags, g = F.torchG;
    if (F.ending || gone(g) || g.woundOut) return;
    if (!F.torchHouse) {
      while (F.torchQueue.length && F.torchQueue[0].burnt) F.torchQueue.shift();
      if (!F.torchQueue.length) return;
      F.torchHouse = F.torchQueue.shift();
      const h = F.torchHouse;
      g.order = 'move'; g.dest = h.approach; g.speed = 2.4;
      g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = gg.dest; };
    }
    const h = F.torchHouse, c = g.center();
    // 暗転で焼け跡にした家（charHouse）へ着いても、もう一度火を付けない（11/1 bot：h.fires が null で落ちた）。
    if (h.burnt) { F.torchHouse = null; F.torchHold = 0; return; }
    if (Math.hypot(c.x - h.approach.x, c.z - h.approach.z) > 3) { F.torchHold = 0; return; }
    F.torchHold = (F.torchHold || 0) + 0.5;
    if (F.torchHold < 1.5) return;
    if (h.mine && F.lit < NEED) this.light(rt, h, false); else burnTownHouse(rt, h);
    F.torchHouse = null; F.torchHold = 0;
  },
  // そばの組頭の下知は即座に出す。達成札や遠い使番で次の行動を隠さない。
  nextObj(rt, text) {
    if (!rt.over && !rt.flags.ending) rt.obj('main', text, 'main', true);
  },

  // 信長の火付け護衛も、家の脇に残る守兵まで案内する。
  guideTorchGuard(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    let target = null, nearest = Infinity;
    for (const g of F.townGuards) if (!gone(g) && (g !== F.town2 || g.sent)) {
      const c = nearGuard(rt, g);
      if (!c) continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z) + Math.abs(c.y - p.y) * 4 - (g === F.townTarget ? 8 : 0);
      if (d < nearest) { target = g; nearest = d; }
    }
    if (F.townTarget !== target) {
      F.townTarget = target;
      rt.unmark('townGuard');
      if (target) rt.marker('townGuard', () => nearGuard(rt, target, true), target.name, { red: true, group: target });
    }
    this.nextObj(rt, target ? '印の守兵を払え。火付けの足軽を守れ' : '足軽が向かう家の印へ。火付けを守れ');
    rt.objProgress('main', `家 ${F.lit}／${NEED}・${target ? target.name : '火付けは足軽が家に着いてから'}`);
  },

  light(rt, h, own = true) {
    const F = rt.flags;
    if (h.burnt || F.ending || rt.over || F.step !== 1) return;
    burnTownHouse(rt, h);
    rt.uninteract('h' + h.i); rt.unmark('h' + h.i);
    F.lit++;
    // 強風で火が隣の家へ移る。印の無い家も二秒半おきに近い順で燃え、町が大火になる（critic60 四6：ほかの家が一軒も燃えない）。
    const spread = () => {
      if (rt.over || F.ending || F.step !== 1) return;
      const lit = F.houses.filter((q) => q.burnt || q.collapsed);
      // 足軽の目標は三軒だけ。残る二軒まで火付け用として除くと、印の無い家が燃え残る。
      // 当主の時は松明の組が向かう家を残し、足軽の時は本人の三軒だけを守る。
      const rest = F.houses.filter((q) => !(rt.G.lord ? q.mine : q.target) && !q.burnt && !q.collapsed);
      if (!rest.length) return;
      const d = (q) => Math.min(...lit.map((l) => Math.hypot(q.x - l.x, q.z - l.z)));
      rest.sort((p, q) => d(p) - d(q));
      burnTownHouse(rt, rest[0]);
      rt.after(2.5, spread);
    };
    if (!F.spreadOn) { F.spreadOn = true; rt.after(2.5, spread); }
    if (own && !rt.G.lord) rt.award((t) => { t.special = { label: '城下に火を放った', pts: 4 * F.lit }; }, '家に火を放った');
    if (F.lit === NEED) {
      burnInabaManor(rt);
      // 火付けの印を残さず、ここからは残る守兵の印一つへ絞る。
      rt.unmark('town'); rt.unmark('town2');
      this.nextObj(rt, townSignalText(rt) + '家の脇と印の守兵を仲間と追い払え');
      for (const q of F.houses.filter((x) => x.mine && !x.burnt)) { rt.uninteract('h' + q.i); rt.unmark('h' + q.i); this.sendTorch(rt, q); }
      // 「退け」は味方の撤退と取り違えるため、敵を払う下知と区別する。
      rt.say(officer(rt), '火は付いた。家の脇の敵も仲間と追い払え', 3);
      // 強風下の放火。風向きは不明なので、煙が金華山へ流れたとは断定しない。
      if (!F.townSmoke) {
        F.townSmoke = [[14, 74, 3.6], [-4, 56, 3.2], [32, 60, 3.4]].map(([x, z, sz]) =>
          rt.world.addSmokeColumn(x, rt.world.heightAt(x, z) + 5, z, { size: sz, black: true }));
        rt.after(4, () => { if (!rt.over && F.step === 1) rt.say('足軽', '風が強い……城からも、この火は見えておろう', 3); });
      }
      // 町の斎藤の兵を追い払うまで、次の攻めへ進まない。
      F.clearT = rt.t;
    } else {
      this.markHouses(rt);
      rt.objProgress('main', rt.G.lord ? `家 ${F.lit}／${NEED}・火付けの足軽を守れ` : `家 ${F.lit}／${NEED}・井口の町の残る家に火を放て`);
      // おかしい所 265（12/10 クラウドす）：井口の町の中で「次は井口の町の家じゃ」と言い、まだ町に着いていないように聞こえた（?k265=0 で前）
      if (own && !rt.G.lord) rt.say('足軽', F.lit === 1 ? (K26X ? '風で火が広がるぞ！　次の家じゃ' : '火が付いた。次は井口の町の家じゃ') : 'あと一軒じゃ。ほかの家はわしらが焼く', 3);
    }
  },

  // ② 翌日：山の麓に鹿垣を結い、大手の坂を駆け下りる斎藤勢を受け止める
  // （信長公記：町を焼いた翌日、四方に鹿垣を結い廻して取り籠めた。鹿垣は麓に結う。山の中腹には置かない）
  sally(rt) {
    const F = rt.flags;
    if (F.step >= 2 || rt.over || F.ending || !inabaSallyPlayerReady(rt)) return;
    F.step = 2; F.stepT = rt.t;
    // 崩れた打って出の組は、段の初めに新手へ替える（暗転の中で替えると、その前のコマで先の組を「崩れた」と見て新手を早出しした）
    inabaFreshSally(rt);
    // 鹿垣では弾を込めたまま待ち、鉄砲頭の「放て」で初めて撃つ。
    F.nGun.holdFire = true;
    if (F.torches) { F.torches.stop(); F.torches = null; }
    rt.setPhase('ote');
    rt.unmark('town'); rt.unmark('town2'); rt.unmark('townGuard');
    rt.unmark('townExit');
    for (const q of F.townGuards) if (q && !gone(q)) { q.noRout = false; q.morale = Math.min(q.morale, 20); }
    // 日をまたぐ移動は暗転で区切り、味方と一緒に翌日の持ち場から再開する（時刻は仮設定）。
    blackCut(rt, () => {
      if (rt.over || F.ending || F.step !== 2) return;
      const W = rt.world;
      // 鹿垣の内から、坂を下る斎藤勢を弓で迎える（弓へは自分で持ち替える。勝手に持ち替えない。kaito 11/3 BG）。
      // 放火の日から一夜が過ぎた。民だけ逃走の数秒後のまま焼け跡へ残さない。
      // 南の里・川沿いへ退避した扱いにする遊び上の補い。避難の実際の時刻は不明。
      // 日中は既存の道で逃がし、日をまたぐ暗転の中だけで退避を完了する。
      const crowd = rt.warCrowd;
      if (crowd) {
        for (const band of crowd.bands) band.state = 'gone';
        for (const a of crowd.agents) { a.out = false; a.model = null; }
        for (const p of crowd.pool) { p.a = null; p.mesh.visible = false; }
        crowd.im.visible = false;
        if (crowd.shade) crowd.shade.visible = false;
      }
      // 日をまたぐ暗転の中で町の乱戦を片付け、麓の戦と二重に数えない。
      if (F.townPairs) { for (const g of F.townPairs) for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u); F.townPairs = null; }
      // 11/28 クラウドさ（K582 act bot 216秒★★）：町の出口の段（machi_deguchi.js）の新手と騎馬の残りが一夜を越えて東の山裾に残り、
      //   翌日の大手で佐久間の手と11人が一点に重なって二十秒止まった。日をまたぐ暗転の中で、町の段の寄せの残りも片付ける
      for (const q of rt.army.groups) if (q.team !== rt.player.u.team && (q.name === '城から下りた新手' || q.name === '斎藤の騎馬') && !gone(q)) for (const u of q.units) if (u.alive && !u.gone) rt.army.despawn(u);
      if (F.townClash) {
        const meshes = new Set();
        for (const C of F.townClash) {
          C.mesh.removeFromParent();
          C.mesh.traverse((m) => { meshes.add(m); m.geometry?.dispose(); });
        }
        if (W.clashes) W.clashes = W.clashes.filter((c) => !F.townClash.includes(c));
        W.lodList = (W.lodList || []).filter((m) => !meshes.has(m));
        F.townClash = null;
      }
      if (F.saitoHost) { F.saitoHost.visible = false; F.saitoHost = null; }
      for (const fire of F.farFires) W.removeFire(fire);
      F.farFires.length = 0;
      charFarTown(rt, true);
      // 公記の放火翌日へ移る暗転で、燃焼中の黒煙を焼け跡の煙へ替える。
      // 煙の残り方は演出。独立した煙は火を消しても残るため、記録した柱だけを消す。
      for (const id of F.townSmoke || []) W.removeSmokeColumn(id);
      F.townSmoke = null;
      for (const id of F.farTownSmoke || []) W.removeSmokeColumn(id);
      F.farTownSmoke = null;
      for (const h of F.houses) charHouse(rt, h);
      burnInabaManor(rt);
      for (const f of F.manor.fires || []) W.removeFire(f);
      F.manor.fires = null;
      W.addSmokeColumn(YAKATA.x - 2, W.heightAt(YAKATA.x - 2, YAKATA.z - 5) + 3, YAKATA.z - 5, { size: 2 });
      for (const [x, z, sz] of [[10, 70, 2.4], [-6, 50, 2], [52, 60, 2.2]]) W.addSmokeColumn(x, W.heightAt(x, z) + 4, z, { size: sz });
      // 翌朝の光を、焼け跡の片付け後にも昼へ戻さない。
      W.lookDark = false; W.setTime('morning', true);
      // 公記の強風の記事は放火の日。翌日も強風だったとは決めず、通常風を仮置きする。
      // 共通の戦定義を変えると、次に遊ぶ放火の日まで弱風になる。その回の戦場だけに適用する。
      W.def = { ...W.def, windStrength: 1 };
      if (W.fade) { W.fade = null; W.applyLook(W.lookOf('morning')); W.updateEnv(); }
      // 火付けの足軽は焼け跡に立ち尽くさせず、鹿垣の内で城兵を迎える列へ入れる（動かない兵は出さない）。
      F.torchHouse = null; F.torchHold = 0;
      for (const g of [F.kino, F.shiba, F.niwa, F.nGun, F.torchG]) {
        if (!g || gone(g)) continue;
        const x = g === F.kino ? -4 : g === F.shiba ? 13 : g === F.niwa ? -21 : g === F.torchG ? 22 : -12;
        placeGroup(rt, g, x, SHIKA_Z + (g === F.nGun ? 3 : 5));
        g.aggro = 12; g.facing = Math.PI;
      }
      moveOrAsk(rt, 2, SHIKA_Z + 7, Math.PI, '鹿垣の前の陣へ進む');
      let row = 0;
      for (const q of rt.squadGroups || []) placeGroup(rt, q, 4 + row++ * 3, SHIKA_Z + 9);
      buildShikaMaterials(rt);
      if (!F.shikaEntryMarks) {
        F.shikaEntryMarks = true;
        for (const i of SHIKA_GAPS) for (const end of [0, 1]) {
          const x = SHIKA_X0 + (i + end) * SHIKA_W;
          const z = SHIKA_Z + Math.sin(i + end) * 1.2;
          const y0 = W.heightAt(x, z);
          for (const [mat, radius, height, y] of [[SHIKA_MAT, .13, 2.5, 1.2], [SHIKA_EDGE_CLOTH, .145, .32, 2.15]]) {
            const post = new THREE.Mesh(SHIKA_GEO, mat);
            post.position.set(x, y0 + y, z);
            post.scale.set(radius, height, radius); rt.scene.add(post);
          }
        }
      }
      // 翌日の持ち場に着いてから、藤吉郎の組で備えの合図を出す。
      const readyCall = inabaGroupCall(rt, F.kino, 'sig_hajime', 0.8);
      F.oteReadyCall = readyCall;
      F.oteReadyUntil = rt.t + 8;
      rt.banner('翌日、城を囲む', '仲間と鹿垣の内へ。城兵に備えよ');
      this.nextObj(rt, K1211INA ? SHIKA_TXT : '藤吉郎の旗へ、鹿垣の内で城兵を迎えよ');
      // おかしい所 264（12/10 クラウドす）：藤吉郎「今宵は退く。明日は山を囲むぞ」の五秒後に「今日は麓に…」と聞こえ、食い違って聞こえた。夜が明けた事を先に言う（?k265=0 で前）
      rt.say(readyCall ? officer(rt) : '使番', K26X ? '夜が明けた。麓に鹿垣を結い、城を囲むぞ' : '麓に鹿垣を結い、城を囲むぞ', 4);
    }, '翌日、城を囲む\n仲間と、麓の鹿垣の内へ');
    // 焼け跡と炎・煙の切り替えは、翌日への暗転の中で一度だけ行う。
    this.nextObj(rt, '翌日は城を囲む。麓の鹿垣の旗へ');
    F.holdArrived = false;
    F.holdPoint = { x: -4, z: SHIKA_Z + 5 };
    rt.marker('kino', () => F.kinoU.alive ? F.kinoU.pos : null, '藤吉郎の旗・鹿垣の内', { group: F.kino });
    rt.marker('holdFlag', F.holdPoint, '鹿垣の旗', { h: 0, guideAlways: true, guideArea: 'wait', guideWaitRing: true, guideFlag: true, guideFlagFrame: true, guideRadius: 3, guideFlagMesh: () => F.kinoU.alive ? F.kinoFlag : null });
    // 足軽が鹿垣（枝を組んだ低い垣）を一間ずつ結っていく。三か所は打って出る口に空けておく
    for (let i = 0; i < 8; i++) rt.after(2 + i * 1.5, () => {
      if (F.step !== 2 || SHIKA_GAPS.includes(i)) return;
      const x = SHIKA_X0 + i * SHIKA_W, z0 = SHIKA_Z + Math.sin(i) * 1.2, z1 = SHIKA_Z + Math.sin(i + 1) * 1.2;
      const seg = wallLine(rt, [[x, z0], [x + SHIKA_W, z1]], { team: 0, hp: 260, name: '鹿垣', segLen: SHIKA_W, h: 1.4, mesh: shikaWall });
      for (const q of seg) q.noTarget = true;
      rt.army.play('knock', { x: x + SHIKA_W / 2, z: z0 }, 0.6);
    });
    // 鹿垣を結い終えたら、すぐ内に織田木瓜と永楽通宝の幟を立て並べる（打って出る口と組の立つ所は避ける）
    // 12/11 クラウド F41（K727 一番長い一歩）：鹿垣の左右の垣と幟の形作り（18ms）は、三人衆の参着と同じ一歩に乗っていた。三歩（0.15 秒）前の一歩で作る（物・場所は同じ）。?apx nof41shika で前
    const shikaSide = () => {
      if (F.shikaSide) return; F.shikaSide = true;
      buildShikaFlanks(rt);
      [[-32, 'oda'], [-28.5, 'eiraku'], [23, 'oda'], [28, 'eiraku'], [33, 'oda']].forEach(([x, k]) => rt.scene.add(nobori(rt.world, x, SHIKA_Z + 2.2, k, 5.5)));
    };
    if (!window.__apx?.nof41shika) rt.after(13.85, () => { if (!rt.over && !F.shikaFlags) shikaSide(); });
    rt.after(14, () => {
      if (rt.over || F.shikaFlags) return;
      F.shikaFlags = true;
      shikaSide();
      // 鹿垣ができた後に参着。従来の備をここで作り、乱戦の兵・左右の合戦は変えない。
      F.sannin = makeButai(rt, { team: 0, faction: 'oda', armor: 0x33302a, name: '美濃三人衆の手', kind: 'ashigaru', nominal: 240, real: 0, maxReal: 0, at: MINO_YOSE, facing: MINO_FACING, lightWidth: 24, lightDepth: 15, flag: 'inaba' });
      F.attackers.push(F.sannin); F.attackTotal += F.sannin.nominal;
      // 紙（battle_events_1101）：藤吉郎の調略で西美濃三人衆が寝返る（必ず）。三人を本物の姿で置き、頭上に名を出す。
      F.sanninG = allyGroup(rt, { fixed: true, noGuard: true, name: '西美濃三人衆', anchor: { x: MINO_YOSE.x, z: MINO_YOSE.z }, facing: MINO_FACING, width: 6, aggro: 4, noRout: true },
        [{ type: 'busho', n: 1, o: { name: '稲葉良通', invuln: true, horse: true, flag: 'inaba' } }, { type: 'busho', n: 1, o: { name: '氏家直元', invuln: true, horse: true, flag: 'oda' } }, { type: 'busho', n: 1, o: { name: '安藤守就', invuln: true, horse: true, flag: 'oda' } }, { type: 'ashigaru', n: 3, o: { flag: 'inaba' } }]);
      F.sanninG.order = 'hold';
      // 内応は戦の前（公記：八月一日の申し入れ）。ここは参着の知らせだけにし、寝返りの知らせと同時に言わない（critic60 二2・十4）。
      F.sanninT = rt.t;
      // 11/6 fix61（時代考証）：氏家・安藤の姓を大書した幟は当時の旗印に無い作り物だった。置かない。三人の名は頭上の名札で示す（十4）。
      // 初期化で空けておいた備え表の枠へ結ぶ。他の備や旗を作り直さない。
      const spec = INABAYAMA_JIN[0].sonae.find((s) => s.id === 'ibMino');
      F.sannin.jinkeiSpec = spec;
      const light = F.sannin.light;
      light.army.jinkeiSpec = spec; light.army.team = 0; light.army.commanderName = spec.general;
      const bound = F.earlyJin.ibMino = { pos: F.sannin.pos, light, real: null, source: F.sannin, general: spec.general, soldiers: spec.soldiers, morale: 100 };
      for (const J of rt.jinkei || []) for (const slot of J.slots) if (slot.spec.id === spec.id) slot.b = bound;
      F.sannin.order({ id: 'move', to: MINO_HOLD });
      rt.bark('西美濃三人衆が到着');
      rt.say('使番', '稲葉・氏家・安藤の三人衆が着きました。早くも城を囲んだと驚いております', 4);
    });
    F.ote.order = 'hold';
    // 鹿垣の内の組は藤吉郎・柴田・丹羽がその場で下知する（瑞龍寺山からの使番を待たない。待つと列が揃わず、搦手へも出られない）
    for (const g of [F.kino, F.shiba, F.niwa, F.nGun]) g.siegeAI = true;
    const go = (g, x, z) => { g.order = 'move'; g.dest = { x, z }; g.speed = 2.6; g.onArrive = (gg) => { gg.order = 'hold'; gg.anchor = { x, z }; gg.facing = Math.PI; gg.aggro = 12; }; };
    go(F.kino, -4, SHIKA_Z + 5); go(F.shiba, 13, SHIKA_Z + 5); go(F.niwa, -21, SHIKA_Z + 5); go(F.nGun, -12, SHIKA_Z + 3);
    // 森・坂井の手は大手の坂の下で城兵を引き付けたまま（本物の兵に替えない。鹿垣の内は物語の組が受け持つ）
    // 三人衆の控えは鹿垣完成後に参着。左右の軽い合戦とは重ねない。
    // 竹束（taketaba.js）：鉄砲衆の前に竹束を押し立て、陰から撃つ
    F.TA = makeTabaAdvance(rt, {
      near: 30, holdRanged: 20, holdMelee: 8,
      items: [{ g: F.nGun, yose: { x: -12, z: SHIKA_Z + 3 } }],
      avoid: [rt.player.u.pos && { x: rt.player.u.pos.x, z: rt.player.u.pos.z }],
    });
    // 竹束の後ろへ視点が入り込むと横画面を塞ぐ。この戦の束だけ既存の視点避けへ渡す。
    for (const tb of F.tabas || []) tb.m.userData.camBlock = true;
    // 麓の左右でも、囲みの手と打って出た城兵がぶつかる（軽い大軍の合戦。兵力には数えない）
    // 公記では鹿垣の包囲後に三人衆が参着する。先に始まる西の乱戦も織田の旗とし、稲葉の旗を先出ししない。
    // 参照：『信長公記』首巻「稲葉山御取り候事」本文 https://note.com/senmi/n/n2d9649c5ce53
    const side = (flag, armor, count, team, faction) => ({ flagTex: flagTexture(flag), armor, count, team, faction });
    const lc = (o) => rt.world.addClash({ rt, measuredMelee: true, play: (k, p, v) => rt.army.play(k, p, v), smoke: (x, y, z, fx, fz) => rt.army.smoke(x, y, z, fx, fz), ...o });
    F.footClash = [
      lc({ x: -68, z: SHIKA_Z - 4, facing: Math.PI, w: 34, gap0: 18, closeSpeed: 2.6, seed: 15673, noRout: true, killRate: 0.1, A: side('oda', 0x33302a, 150, 0, 'oda'), B: side('saito', 0x3a3a30, 110, 1, 'saito') }),
      lc({ x: 62, z: SHIKA_Z - 6, facing: Math.PI, w: 32, gap0: 18, closeSpeed: 2.6, seed: 15674, noRout: true, killRate: 0.1, A: side('oda', 0x2a2622, 150, 0, 'oda'), B: side('saito', 0x3a3a30, 110, 1, 'saito') }),
    ];
    rt.say(officer(rt), '鹿垣の旗へ集まれ。杭を打ち、枝を結べ', 3.5);
    rt.after(4, () => { if (F.step === 2) rt.say(officer(rt), '敵はまだ坂の上じゃ。鹿垣の内で備えよ', 3.5); });
    rt.after(9, () => { if (F.step === 2) rt.say('鉄砲頭', '引きつけて撃つぞ。敵が崩れたら槍で突け', 3.5); });
    // 山の上で法螺と太鼓。坂の上に旗が並び、鬨の声とともに駆け下りてくる
    rt.after(12, () => {
      if (rt.over || F.step !== 2 || gone(F.ote)) return;
      F.oteSignalT = rt.t;
      F.oteSignal = inabaGroupCall(rt, F.ote, 'sig_kakari', 1);
      rt.say('足軽', F.oteSignal
        ? '城兵が打って出るぞ！　槍をそろえよ！'
        : '坂の上に城兵の旗じゃ！　槍をそろえよ！', 4);
    });
    rt.after(16, () => {
      if (F.step !== 2 || gone(F.ote)) return;
      F.oteCharging = true;
      F.oteChargeT = rt.t;
      F.ote.noAI = false; F.ote.siegeAI = true; F.ote.fire = true;
      inabaSallyGo(F.ote, rt, false);
      march(F.ote, SALLY_WAY.slice(1), 'attack', 3.4);
      // 兵はそのまま寄せ、合図から十秒、最後の大太鼓の余韻の後に鬨を上げる。
      rt.after(Math.max(0, F.oteSignalT + KAKARI_SOUND_SECONDS - rt.t), () => {
        if (rt.over || F.ending || F.step !== 2 || gone(F.ote)) return;
        if (!inabaGroupCall(rt, F.ote, 'eshoutOrder', 1.7)) return;
        F.oteShoutT = rt.t;
        rt.say('足軽', '城兵が下りてくるぞ！　鹿垣の内で迎えよ！', 3.5);
        rt.after(2.5, () => {
          if (rt.over || F.ending || F.step !== 2 || gone(F.kino)) return;
          if (!inabaGroupCall(rt, F.kino, 'tokiOrder', 1.3)) return;
          F.oteReplyT = rt.t;
          rt.say('組頭', 'えい、えい、おう！　槍をそろえよ！', 3);
        });
      });
      rt.marker('ote', () => nearGuard(rt, F.ote, true), '大手の斎藤勢', { red: true, group: F.ote });
      for (const C of F.footClash) C.go();
    });
    // 新手の予定は三十秒（11/6 fix61：四十五秒では鹿垣の段が二分近くになり、一つの戦が七分を超えた）。合図が重なる時は、実際の出発時刻へ更新する
    F.ote2Due = rt.t + 30;
    rt.after(24, () => this.oteWarn(rt));
    rt.after(30, () => this.ote2(rt));
  },
  oteWarn(rt) {
    const F = rt.flags;
    if (rt.over || F.ending || F.step !== 2 || gone(F.ote2) || F.ote2.sent || F.oteWarned || F.oteWarnWaiting) return;
    // 初めの早打ちに続く敵の鬨と味方の返しまで聞いてから、新手の合図を出す。
    // 返しは太鼓の余韻の二・五秒後。六秒の任務表示も次の太鼓で覆わない。
    // 待つ間も、出撃側が参照する時刻を先に決めておく。
    const ready = Math.max((F.oteSignalT ?? -Infinity) + KAKARI_SOUND_SECONDS + 8.5,
      (F.oteShoutT ?? -Infinity) + 6, (F.oteReplyT ?? -Infinity) + 6);
    if (rt.t < ready) {
      F.oteWarnT = ready; F.ote2Due = ready + 5; F.oteWarnWaiting = true;
      rt.after(ready - rt.t, () => { F.oteWarnWaiting = false; this.oteWarn(rt); });
      return;
    }
    F.oteWarned = true; F.oteWarnT = rt.t; F.ote2Due = rt.t + 5;
    F.oteWarnHorn = inabaGroupCall(rt, F.ote2, 'sig_kakari', 0.8);
    rt.say('足軽', F.oteWarnHorn
      ? '新手が来るぞ！　仲間と並べ'
      : '坂の上に新手がおる！　仲間と並んで備えよ', 3);
  },
  ote2(rt) {
    const F = rt.flags;
    {
      if (rt.over || F.ending || F.step !== 2 || F.ote2.sent) return;
      // 出撃前に崩れた新手は合図も寄せも行わない。処理済みにして次の任務へ進める。
      if (gone(F.ote2)) {
        F.ote2.sent = true; F.ote2T = rt.t;
        return;
      }
      this.oteWarn(rt);
      // 初めの寄せが早く崩れても、法螺と早打ちを聞いてから新手が動く。
      // 定刻の呼び出しと重なっても、待つ仕事は一つだけにする。
      const wait = F.oteWarnT + 5 - rt.t;
      if (wait > 0) {
        if (!F.ote2Waiting) {
          F.ote2Waiting = true;
          rt.after(wait, () => { F.ote2Waiting = false; this.ote2(rt); });
        }
        return;
      }
      F.ote2.sent = true; F.ote2T = rt.t;
      F.ote2.noAI = false; F.ote2.siegeAI = true; F.ote2.fire = true;
      inabaSallyGo(F.ote2, rt, false);
      march(F.ote2, SALLY_WAY, 'attack', 3.4);
      rt.after(Math.max(0, F.oteWarnT + KAKARI_SOUND_SECONDS - rt.t), () => {
        if (rt.over || F.ending || F.step !== 2 || gone(F.ote2)) return;
        if (!inabaGroupCall(rt, F.ote2, 'eshoutOrder', 1.4)) return;
        F.ote2ShoutT = rt.t;
        rt.say('足軽', 'まだ来るぞ！　槍をそろえよ！', 3.5);
        rt.after(2.5, () => {
          if (rt.over || F.ending || F.step !== 2 || gone(F.kino)) return;
          if (!inabaGroupCall(rt, F.kino, 'tokiOrder', 1.2)) return;
          F.oteReplyT = rt.t;
          rt.say('組頭', '鹿垣を出るな！　ここで迎えよ！', 3);
        });
      });
      // 麓の左右の城兵も新手に合わせて押し出す
      for (const C of F.footClash || []) C.push('A', 0.35);
      rt.marker('ote2', () => nearGuard(rt, F.ote2, true), '大手の新手', { red: true, group: F.ote2 });
    }
  },

  // ③ 搦手の道を登る
  // 麓から金華山の急な斜面を組ごと登らせると列が詰まって動かない。大手で城兵を引き付ける間に、
  // 藤吉郎の手は裏道の登り口まで回った所から始める（傷・組の数・身分はそのまま）
  // 搦手の山登りと本丸の攻めは長い（慎重な bot も act の bot も、段3で十〜十四分かけて倒れた。11/12）。受ける傷を三割減らす
  // 11/16 見回り（act が447秒、入口曲輪へ登る坂で上からの弓に倒れた）：搦手の間の矢は更に半分（登りの間は陰が無い）
  takenMult(rt) { return rt.phase === 'karamete' || rt.phase === 'honmaru' ? (rt.player?.u?.hitKind === 'arrow' ? (rt.phase === 'honmaru' ? 0.15 : 0.25) : 0.5) : 1; },   /* 11/17 owner-1：本丸の段で東の尾根道の守り（長井）の矢が十六m から浴びせ 706秒に倒れた */   // 11/17 owner-1：搦手の登りと本丸で act が四回中三回倒れた（弓・侍）。登りと本丸は傷を半分・矢は四分の一
  karamete(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    F.step = 3; F.stepT = rt.t;
    rt.unmark('holdFlag');
    rt.setPhase('karamete');
    rt.unmark('ote'); rt.unmark('ote2'); rt.unmark('kino');
    inabaSallyGo(F.ote); inabaSallyGo(F.ote2);
    for (const q of [F.ote, F.ote2, F.oteReserve]) if (q && !gone(q)) { q.noRout = false; q.morale = Math.min(q.morale, 15); }
    rt.award((t) => t.side.push('大手の打って出を退けた'), '大手の斎藤勢を退けた');
    rt.say(officer(rt), '大手は仲間に任せ、わしらは裏道へ回るぞ', 3.5);
    const K = F.kino;
    // 暗転の間に、裏道の登り口へ回る
    blackCut(rt, () => {
      if (rt.over || F.ending) return;
      // 麓の軽い合戦は山の裏からは見えない。描く物と毎コマの計算を外す（形は合戦ごとの複製なので捨ててよい）
      if (F.footClash) {
        const W = rt.world;
        W.clashes = (W.clashes || []).filter((c) => !F.footClash.includes(c));
        for (const C of F.footClash) { C.mesh.removeFromParent(); C.mesh.traverse((o) => o.geometry?.dispose()); }
        F.footClash = null;
      }
      placeKaraGroup(rt, K, 16);
      { const q = karaSpot(12, 1.2); moveOrAsk(rt, q.x, q.z, KARA_BACK.heading, '唐の門の前へ進む', { must: true }); }
      // 下の折り返しの守りは、暗転の間に列が退けた扱い（見えない所に立つだけの兵を残さない）。
      for (const g of F.climbGuards) for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u);
      // 物見と見回りの組は、始まりの先の細道へ。斬り合いの数は減らさない。
      for (const [g, at] of [[F.scout, KARA_SCOUT], [F.patrol, KARA_PATROL]]) if (g && !gone(g)) { g.anchor = { x: at.x, z: at.z }; placeGroup(rt, g, at.x, at.z); }
      roadApproach(rt.world, rt.player.u.pos, KARA_TRAIL, F.karaNext, F.karaGuide);
      let companionRow = 0;
      for (const u of rt.tomoUnits || []) if (u.alive && !u.gone && !u.woundOut) {
        const q = karaSpot(Math.max(1, 10 - companionRow++ * 1.5), 1.2); u.pos.x = q.x; u.pos.z = q.z;
        u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.mesh.position.copy(u.pos);
      }
      let row = 0;
      for (const q of rt.squadGroups || []) placeKaraGroup(rt, q, Math.max(5, 11 - row++ * 3));
      // 小六の手も切岸へ横並びにせず、同じ道の後列から登る。
      if (!F.hachi) {
        F.hachi = allyGroup(rt, { fixed: true, name: '蜂須賀小六の手', anchor: karaSpot(6), facing: KARA_BACK.heading, width: 2, aggro: 10 },
          dress([{ type: 'samurai', n: 1, o: { name: '蜂須賀小六', horse: true } }, { type: 'ashigaru', n: 7 }], { flag: 'hachisuka' }));
        F.hachi.siegeAI = true; F.hachi.noRout = true;
        placeKaraGroup(rt, F.hachi, 6);
        march(F.hachi, KARA_TRAIL.slice(0, -1), 'attack'); F.hachi.pathIdx = KARA_START + 1; F.hachi.speed = 3.2;
      }
      rt.banner('搦手へ（伝え）', '太鼓と法螺を控え、藤吉郎の列で裏道へ');
      rt.say('', '――藤吉郎の手が山の裏道から登った、と伝わる', 4);
      // 搦手の別働隊の知らせ（本隊は大手、藤吉郎の手は裏から。本丸で挟む）
      rt.after(9, () => { if (!rt.over && !F.ending && F.step === 3) rt.say('使番', '本隊は大手へ！　木下隊は裏道から本丸へ！', 4); });
      rt.after(4, () => {
        if (rt.over || F.ending || F.step !== 3 || gone(K)) return;
        // 忍び歩きの下知は近くの小声だけ。陣太鼓や法螺で裏道を知らせない。
        // 折り返しの列の中心は無人の斜面になる。実際にいる兵の足元から伝える。
        if (!inabaGroupCall(rt, K, 'jinchuWhisper', 0.7, true)) return;
        rt.say(officer(rt), `${nm(rt)}、太鼓も法螺も鳴らすな。列を組み、裏道を登れ`, 4);
      });
      K.order = 'path'; K.path = KARA_TRAIL.slice(0, -1); K.pathIdx = KARA_START + 1; K.speed = 3.2; K.formation = 'column'; K.colW = 2; K.roadColumn = true; K.aggro = 6; K.holdFire = true; K.fire = false;   // 細道を登る間は鉄砲を撃たず列に付いて歩く
      K.onArrive = (g) => { g.order = 'hold'; g.anchor = { x: KARA[KARA.length - 2][0], z: KARA[KARA.length - 2][1] }; g.formation = 'yari'; g.aggro = 14; g.seekRange = 24; if (F.guardOn) g.order = 'attack'; };
      F.climbFriends = [K, F.hachi];
      F.climbSkirmishes = [F.scout, F.patrol, F.ambush, F.koshiGuard];
      F.climbFoes = [...F.climbGuards, F.scout, F.patrol, F.ambush, F.koshiGuard, F.kguard];
    }, '山の裏へ回る\n藤吉郎の列と、裏道の登り口へ');
    this.nextObj(rt, '道の印をたどり、藤吉郎と裏道を登れ');
    // 遠い木戸を指すと折り返しの崖へ直進してしまう。最後の段へ来てから示す。
    rt.marker('kido', () => inabaAtWoodGate(rt) ? F.kguard.anchor : null, '搦手の木戸', { h: 3 });
    F.climbSpots = 0; F.karaNext = KARA_START + 1; F.karaEntryShown = true;
    F.karaGuide = { x: KARA_TRAIL[KARA_START + 1][0], z: KARA_TRAIL[KARA_START + 1][1], returning: false };
    rt.marker('karaGuide', () => F.karaGuide, () => F.karaGuide.returning ? '道の中央' : F.karaGuide.fighting ? '近い守兵・仲間と追い払え' : F.karaGuide.lastCorner ? '搦手の木戸前' : '次の曲がり角', { guideAlways: true, guideArea: 'move', guideRadius: 1.2, h: 0 });
    F.karaGuideMarked = true;
    // 大手には柴田・丹羽が残って押さえる
    for (const g of [F.shiba, F.niwa]) { g.order = 'hold'; g.anchor = { x: g === F.shiba ? 20 : -16, z: SHIKA_Z + 6 }; }
    // 軍議で決めた作戦で、外の部隊が動き出す（七曲り・東の尾根道・西の裏道）
    this.runStrategy(rt);
    // 搦手の木戸の守り
    F.kguard.order = 'hold';
  },

  // ③ 付け入り（kaito 11/4・docs/kaito_refs_1103 ref04〜07）：鹿垣で崩れた城兵は七曲り（大手道）を逃げ上る。
  // 暗転で飛ばさず、その背に付いて同じ道を登り、木戸が閉まる前に大手の木戸へ入る。味方の列も同じ道を走る。
  // 道の中ほどの守りが坂の上から突き下ろし、木戸では馬出しの兵と木戸の守りが待つ（城の中の多さは残す）。
  tsukeiri(rt) {
    const F = rt.flags;
    if (F.step >= 3 || rt.over || F.ending || !inabaSallyPlayerReady(rt)) return;
    F.step = 3; F.stepT = rt.t; F.tsuke = true; F.nanaNext = 1; INABA_TSUKE.on = true; INABA_TSUKE.gate = false;
    rt.unmark('holdFlag'); rt.unmark('ote'); rt.unmark('ote2'); rt.unmark('oteReserve'); rt.unmark('kino');
    inabaSallyGo(F.ote); inabaSallyGo(F.ote2);
    rt.setPhase('karamete');
    // 崩れた城兵は山肌へ散らず、七曲りの道を木戸へ逃げ上る（付け入りで背に付く相手。散って斜面に残り、登る途中で何度も斬り合いになった・11/4）
    // 11/18 夜50-02：前を埋める備（frontFill）の「新手」が麓で attack のまま残り、act が段3の初めに七十秒それを追って東の麓 (66,33) まで離れた。
    //   付け入りからは前を埋める備を出さない（def.frontFillWhen）。残った新手は待つ備を畳む時と同じく逃げ散らせ、本人から三十五歩離れたら消す（tsukeTick）
    F.tsukeRsv = rt.army.groups.filter((q) => q.team !== rt.player.u.team && (q.isReserve || q._rsv || q.name === '新手') && !gone(q));
    for (const q of F.tsukeRsv) { q.stay = false; for (const u of q.units) if (u.alive) u.fleeing = true; }
    for (const q of [F.ote, F.ote2, F.oteReserve]) if (q && !gone(q)) { q.noFrontline = true; q.noRout = true; q.morale = 40; march(q, [...NANA, [OTE_IN.x, OTE_IN.z]], 'hold'); q.speed = 3.8; q.aggro = 0; q.holdFire = true; q.followColumnRoad = true; }
    rt.award((t) => t.side.push('大手の打って出を退けた'), '大手の斎藤勢を退けた');
    // 追う組の前の鹿垣を引き倒して口を広げる（柵の内に並んだ仲間が、切れ目を探して詰まらないように）
    for (const st of rt.army.structs) if (st.alive && st.name === '鹿垣' && st.seg) {
      const mx = (st.seg[0] + st.seg[2]) / 2;
      if (mx > -18 && mx < 9) { st.alive = false; st.hp = 0; st.hitFrom = { x: mx, z: SHIKA_Z + 6 }; rt.army.structFall(st); }
    }
    const face = (i) => Math.atan2(NANA[i - 1][0] - NANA[i][0], NANA[i - 1][1] - NANA[i][1]);
    // 逃げ上る城兵（本物の兵）。七曲りの最初の角から木戸へ駆け上り、木戸の内で向き直る
    F.nigeru = enemyGroup(rt, { fixed: true, faction: 'saito', name: '退く斎藤勢', anchor: { x: NANA[3][0], z: NANA[3][1] }, facing: face(4) + Math.PI, order: 'hold', aggro: 3, width: 3, morale: 60, formation: 'column', ...(INABA_TSUKE_Q ? TQ_OPT : {}) },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 12 }, { type: 'bow', n: 2 }], { flag: 'saito' }));
    // 退く弓兵も道を外れず、射撃で足を止めない。真横の敵には槍刀で応じる。
    F.nigeru.noRout = true; F.nigeru.holdFire = true; F.nigeru.followColumnRoad = true;
    march(F.nigeru, [...NANA.slice(4), [OTE_IN.x, OTE_IN.z]], 'hold'); F.nigeru.speed = 4.4; F.nigeru.aggro = 2.5;
    // 道の中ほどと上の角の守り：逃げる味方を通し、追う織田勢を坂の上から突く
    // 下・中・上の三つの折れに守り。登るたびに坂の上から突き下ろし、押されると道を木戸へ退く（その背に付いて次の折れへ。登りの間ずっと戦う・check60 AT10）
    // 11/6 fix61：折れの守りは中と上の二つ（三つでは登りが四分を超え、一つの戦が七分に収まらなかった）
    F.nanaGuards = [5, 8].map((i) => {
      const g = enemyGroup(rt, { fixed: true, faction: 'saito', name: i === 5 ? '七曲りの中の守り' : '七曲りの上の守り', anchor: { x: NANA[i][0], z: NANA[i][1] }, facing: face(i), order: 'hold', aggro: 0, width: 3, morale: 80, formation: 'yari', fleeDir: { x: 0, z: -1 }, ...(INABA_TSUKE_Q ? { ...TQ_OPT, onFull: (q) => { q.startN = q.units.length; } } : {}) },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 2 }, { type: 'bow', n: 3 }], { flag: 'saito' }));
      g.noRout = true; g.atIdx = i; g.startN = g.units.length;
      // 11/8 critic60 一3：持ち場で突っ立たせず、坂の上から下の折れへ矢玉を放ち続ける
      g.fire = true; g.holdFire = false;
      g.dmgMult = 0.35;   // 11/9 二巡：0.5 でも bot が中の折れで槍に囲まれて倒れた。11/9 お客さんの声「稲葉山がクリアできない」：坂の上の矢玉と槍の一打を軽く（数は同じ）。初めての人が登りで倒れ続けないように
      return g;
    });
    // 11/14 クラウドせ K306：上の折れは竹束の陰から鉄砲が撃ち下ろす場面にする（登りの薄い七曲りに一つ見せ場を足す）。
    //   守りの前・下手へ二歩半、道の両の肩に据えた竹束（口の真ん中は空け、兵も本人も通れる）。道の面と高さが一歩より違う所には置かない
    // 12/31 K564：付け入りの切り替えの一歩（この箱で 120ms）に竹束の置きと描き方の組み（25ms）が重なっていたので、竹束だけ次の一歩の後（0.1 秒後）に置く。
    //   置き場は坂の上の折れ（この時の本人は麓）。兵・当たりの外の物は変えない。?k564ts=0 で前
    const tabaAtUe = () => { const g8 = F.nanaGuards[1], A = NANA[8], B = NANA[7], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1;
      const dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L, rot = Math.atan2(dx, dz), y0 = rt.world.heightAt(A[0] + dx * 2.5, A[1] + dz * 2.5);
      const slope0 = rt.world.def.tabaSlopeGround; rt.world.def.tabaSlopeGround = true;
      for (const o of [-2.4, 2.4, -4.3, 4.3]) {
        const x = A[0] + dx * 2.5 - dz * o, z = A[1] + dz * 2.5 + dx * o;
        if (Math.abs(rt.world.heightAt(x, z) - y0) < 1) addTaba(rt, x, z, g8.team, { rot, fixed: true });
      }
      rt.world.def.tabaSlopeGround = slope0;
      patchGunCover(rt);
    };
    if (K564TS) rt.after(0.1, () => { if (!rt.over && !F.ending) tabaAtUe(); }); else tabaAtUe();
    // 大手の木戸の守り（喰違いの口の内）。木戸の上の井楼と馬出しの兵（siegeKit）と合わせて迎える
    F.oteGate = enemyGroup(rt, { fixed: true, faction: 'saito', name: '大手の木戸の守り', anchor: { ...OTE_IN }, facing: face(NANA.length - 1), order: 'hold', aggro: 0, width: 5, morale: 90, formation: 'yari', fleeDir: { x: 0, z: -1 }, ...(INABA_OTE_Q ? (F41TQ ? TQ_OPT : { queue: 'foot' }) : {}) },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 3 }], { flag: 'saito' }));
    F.oteGate.noRout = true; F.oteGate.dmgMult = 0.35;   // 11/10：0.6 でも木戸の口に着いた act が背から突かれて三十七秒で倒れた（傷 28）   // 11/9 同上：木戸の上の鉄砲と槍を軽く
    F.climbFoes = [F.nigeru, ...F.nanaGuards, F.oteGate];
    // 11/9 二巡：共通の加勢（army_relief）と大軍の寄せ（mass_assault）が折れの守りの持ち場を麓の町（54,78）へ書き替え、守りが七曲りに残らず退きもしなかった。筋書きの隊として外す
    for (const g of F.climbFoes) if (g) g.noFrontline = true;
    F.climbFriends = [F.kino];
    // 藤吉郎の手は自分と同じ道を、同じ速さで登る（味方も道で登る）。柴田の手は少し後から続く
    const K = F.kino;
    // 七曲りの急な折れは馬では回れない（11/4：馬上の藤吉郎が折れで詰まり、列が六十秒止まった）。登りは馬を降り、徒立ちで列の先に立つ
    for (const u of K.units) if (u.alive && u.mounted) rt.army.setMounted(u, false);
    F.tsukeiriAt = rt.t;   // 11/18 クラウドせ：付け入りの初めの列の待ちを短くする（下の update）
    march(K, [...NANA, [OTE_IN.x, OTE_IN.z]], 'attack'); K.followColumnRoad = true; K.speed = 4.6; K.aggro = 10;   /* 11/17 K365：3.6→4.6 写真で付け入りの坂に本人ひとり（藤吉郎の列が遅れて見えない） */ K.seekRange = 14; K.holdFire = false;
    // 12/11 クラウドし（kaito_play_1211 の30・31）：九十九折りの縦隊は伸びるのが当たり前（木ノ芽峠・田野の g.tailTol）。列の伸びを十八歩まで許し、角ごとに後列を待って止めない
    if (K1211IN7) K.tailTol = 18;
    // 11/15 クラウドせ K296：登りの列は崩れた城兵を道の外へ真っすぐ追わない（act bot 443秒：柴田の後備が七曲りの (-6,-38) から
    //   五十m上の逃げる城兵 (-8,-89) へ切岸を直に登ろうとして20秒止まった・3回）。追い討ちは道の上の斬り合いで足りる
    K.noPursue = true;
    // 11/8 critic60 一5：味方の後続も間を空けずに同じ道へ（一人で登らせない）
    if (F.shiba && !gone(F.shiba)) rt.after(1.5, () => { if (!rt.over && !F.ending && F.step === 3 && !gone(F.shiba)) { march(F.shiba, [...NANA, [OTE_IN.x, OTE_IN.z]], 'attack'); F.shiba.followColumnRoad = true; F.shiba.noPursue = true; F.shiba.speed = 4.2; if (K1211IN7) F.shiba.tailTol = 18; } });
    // 11/20 クラウドか kaito_now 3（主人公が一人にならない）：付け入りの登りで、森・坂井・佐久間の本物の組が麓 (-36〜-7,0〜2) に残り、
    //   四百五十秒の大手の木戸の手前で本人の三十 m 内の味方が四人・六十 m 内が十三人になっていた（敵は三十 m 内に二十三）。
    //   麓に残る三つの手も、柴田の後から間を空けて同じ七曲りを登らせる（道の一番近い角から。逃げる城兵を道の外へ追わない）
    [4, 8, 12].forEach((dl, k) => rt.after(dl, () => {
      if (rt.over || F.ending || F.step !== 3) return;
      const re = [/森可成/, /坂井政尚/, /佐久間信盛/][k];
      for (const q of rt.army.groups) {
        if (q.team !== rt.player.u.team || !re.test(q.name || '') || gone(q) || q._tsukeUp) continue;
        const us = q.units.filter((u) => u.alive && !u.gone); if (us.length < 2) continue;
        let x = 0, z = 0; for (const u of us) { x += u.pos.x; z += u.pos.z; } x /= us.length; z /= us.length;
        let i0 = 0, bd = Infinity; for (let i = 0; i < NANA.length; i++) { const d = Math.hypot(NANA[i][0] - x, NANA[i][1] - z); if (d < bd) { bd = d; i0 = i; } }
        if (bd > 60) continue;
        q._tsukeUp = true;
        march(q, [...NANA.slice(i0), [OTE_IN.x, OTE_IN.z]], 'attack', 4.2);
        q.followColumnRoad = true; q.noPursue = true; q.noFrontline = true; q.stay = false; if (K1211IN7) q.tailTol = 18;
      }
    }));
    rt.say(officer(rt), '城兵が七曲りを逃げるぞ！　追え！　木戸を閉めさせるな！', 4);
    rt.banner('付け入り', '坂を上り、大手の木戸へ進め');
    this.nextObj(rt, '七曲りを登り、大手の木戸へ進め');
    // 行き先は真上の印一つ。七曲りの次の角を一つずつ指す（遠い木戸へ直進して崖へ出ないように）
    F.nanaGuide = { x: NANA[1][0], z: NANA[1][1] };
    for (const g of [F.niwa]) if (g && !gone(g)) { g.order = 'hold'; g.anchor = { x: -16, z: SHIKA_Z + 6 }; }
    // 11/10：付け入りの道に搦手の守り（aggro 14）が木戸の上の折れまで下りて来て本人を突いた。搦手の持ち場で構えさせる
    if (F.kguard && !gone(F.kguard)) { F.kguard.order = 'hold'; F.kguard.aggro = 3; F.kguard.seekRange = 10; }
    this.runStrategy(rt);
  },
  tsukeTick(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    // 12/11 クラウドし（kaito_play_1211 の30・31 の残り）：木戸の前の斬り合いから入口曲輪・中枢曲輪（307〜600秒）で本人の三十m 内の味方が 0〜27。
    //   列の後ろの手は七曲りの下に残るため、本人の三十m 内の味方が八人より少ない間、二十五秒ごとに（六組まで）本人の背の見えない道の点から
    //   寄せ手の一組（十一人）を本人の所まで駆け上がらせる。本物の兵が二百四十より多い時は出さない。?k1211in8=0 で前
    const upFight = K1211IN9 && !!F.dp?.on;
    if (K1211IN8 && F.tsukeGate && !F.sig && rt.t - F.tsukeGateT > 3 && rt.t >= (F.gateUpAt || 0) && (F.gateUpN || 0) < (upFight ? 12 : 6)) {
      F.gateUpAt = rt.t + 2;
      let near = 0, all = 0;
      for (const g of rt.army.groups) for (const u of g.units) { if (!u.alive || u.fleeing) continue; all++; if (g.team === rt.player.u.team && !u.isPlayer && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 30) near++; }
      if (near < (upFight ? 12 : 8) && all < 240 && rt.player.u.alive) {
        const kp = nearestWay(rt, p, TSUKE_ALL);
        const near11 = K1211IN11 && upFight;
        let k = Math.max(0, kp - 3);
        const seen = (q) => sightPoint(rt, { x: q[0], y: rt.world.heightAt(q[0], q[1]), z: q[1] });
        if (near11) k = gateUpSpot(rt, p, kp);
        else while (k > 0 && (seen(TSUKE_ALL[k]) || Math.hypot(TSUKE_ALL[k][0] - p.x, TSUKE_ALL[k][1] - p.z) < 35)) k--;
        if (k < 0) F.gateUpAt = rt.t + 3;
        else {
        const at = TSUKE_ALL[k];
        const g = allyGroup(rt, { fixed: true, name: '七曲りを駆け上がった寄せ手', anchor: { x: at[0], z: at[1] }, facing: Math.atan2(p.x - at[0], p.z - at[1]), width: 3, aggro: 12, seekRange: 24, order: 'hold', formation: 'yari' },
          dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }], ODA));
        F.gateUpN = (F.gateUpN || 0) + 1; F.gateUpAt = rt.t + (upFight ? 18 : 25);
        if (g) { g.noRout = true; if (near11 && k >= kp) { g.order = 'attack'; g.anchor = { x: at[0], z: at[1] }; } else march(g, TSUKE_ALL.slice(k + 1, Math.max(k + 2, kp + 1)), 'attack', 3.8); (F.gateUps || (F.gateUps = [])).push(g); }
        }
      }
    }
    // 12/11 クラウドし 四：入口曲輪・中枢曲輪で着いた組も塀の裏の鉄砲衆と中枢曲輪の守りに討ち減り、敵の方が多いままだった
    //   →この段の間、駆け上がった組だけ討たれにくく（defMult 2.4・鉄砲は一発で倒さず傷を 2.4 で割る gunGuard・数・刃・崩れは同じ・高遠の tkVanGuard と同じ手）。?k1211in10=0 で前
    if (K1211IN10 && upFight && F.gateUps) for (const g of F.gateUps) if (!g._in10) { g._in10 = true; g.defMult = Math.max(g.defMult ?? 1, 2.4); g.gunGuard = 2.4; }
    // 着いた組は本人が先の曲輪へ上がると置いて行かれた（描かずの通し 490秒から味方 1・組は木戸に七人）。三秒ごとに本人の道の点まで続けて登らせる
    if (K1211IN8 && F.gateUps && !F.sig && rt.t >= (F.gateFolAt || 0)) {
      F.gateFolAt = rt.t + 3;
      const kp = nearestWay(rt, p, TSUKE_ALL);
      for (const g of F.gateUps) {
        if (gone(g) || g.order === 'path') continue;
        const lead = g.units.find((u) => u.alive && !u.fleeing);
        if (!lead || lead.target || Math.hypot(lead.pos.x - p.x, lead.pos.z - p.z) < 18) continue;
        const kg = nearestWay(rt, lead.pos, TSUKE_ALL);
        if (kg < kp) march(g, TSUKE_ALL.slice(kg + 1, kp + 1), 'attack', 3.8);
        // 道の点まで着いても本人が曲輪の中（道の外）なら離れたまま。同じ段（高さの差三m 内）なら本人の六m 手前を持ち場に
        else if (K1211IN11 && F.dp?.on && Math.abs(lead.pos.y - rt.player.u.pos.y) < 4) {
          const d = Math.hypot(lead.pos.x - p.x, lead.pos.z - p.z), ax = p.x + (lead.pos.x - p.x) * 6 / d, az = p.z + (lead.pos.z - p.z) * 6 / d;
          if (Math.abs(rt.world.heightAt(ax, az) - rt.player.u.pos.y) < 3) { g.anchor = { x: ax, z: az }; g.order = 'attack'; }
        }
      }
    }
    // 12/11 クラウドし 五：切岸の下で止まった駆け上がった組の兵を、見えない所なら本人の後ろの近い道の点へ置き直す（三秒ごと・一度に六人まで）
    if (K1211IN11 && upFight && F.gateUps && !F.sig && rt.t >= (F.gateLiftAt || 0)) {
      F.gateLiftAt = rt.t + 3;
      const P = rt.player.u;
      if (P.alive && !P.downed && !P.dying) {
        const kp = nearestWay(rt, p, TSUKE_ALL), k = gateUpSpot(rt, p, kp);
        let moved = 0;
        if (k >= 0) for (const g of F.gateUps) {
          if (gone(g) || moved >= 6) continue;
          let mq = 0;
          for (const u of g.units) {
            if (moved >= 6) break;
            if (!u.alive || u.gone || u.fleeing || u.target || u.downed || u.dying || u.woundOut) continue;
            if (P.pos.y - u.pos.y < 10 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 30 || sightPoint(rt, u.pos)) continue;
            const a = (moved + 1) * 1.9, x = TSUKE_ALL[k][0] + Math.cos(a) * 1.4, z = TSUKE_ALL[k][1] + Math.sin(a) * 1.4, y = rt.world.heightAt(x, z);
            if (rt.world.walkable?.(x, z) === false || sightPoint(rt, { x, y, z })) continue;
            u.warpedOnce = true; u.pos.x = x; u.pos.z = z; u.pos.y = y; u.mesh?.position.copy(u.pos);
            if (u.mv) u.mv.x = u.mv.z = 0;
            u.moveTo = null;
            moved++; mq++;
          }
          if (mq) { g.order = 'attack'; g.path = null; g.onArrive = null; g.anchor = { x: TSUKE_ALL[k][0], z: TSUKE_ALL[k][1] }; }
        }
      }
    }
    // 11/20 クラウドか kaito_now 3：登りの列（藤吉郎・柴田・麓から続く手）は隊の速さで歩き、駆け上る本人に木戸の前で六十 m 遅れた。
    //   本人から十四 m より遅れた兵だけ、追いつく間の駆けの上限を上げる（戸次川と同じ u._catchRun。近づけば元へ）
    if (rt.t >= (F.tsukeCatchAt || 0)) {
      F.tsukeCatchAt = rt.t + 0.5;
      const P = rt.player.u, climb = rt.army.groups.filter((q) => (q === F.kino || q === F.shiba || q._tsukeUp) && !gone(q));
      for (const q of climb) for (const u of q.units) {
        if (!u.alive || u.mounted) continue;
        const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
        u._catchRun = d > 28 ? 6.8 : d > 14 ? 6.0 : 0;
        if (u._catchRun) { if (u._run0 == null) u._run0 = u.run; u.run = Math.max(u._run0 || 0, u._catchRun); } else if (u._run0 != null) { u.run = u._run0; u._run0 = null; }
      }
    }
    // 11/20 クラウドし kaito_now 3：木戸を抜けた後（入口曲輪・中枢曲輪の段）、登りの列（藤吉郎・柴田・麓から続く手）は
    //   行き先が木戸の内 (OTE_IN) のまま止まり、入口曲輪へ上がった本人の三十 m 内の味方が〇〜八人になった（か の残り）。
    //   三秒ごとに、本人の居る道の点まで同じ道（TSUKE_ALL）を続けて登らせる（本人より先へは出さない・本人から十六 m 内の手は今のまま）
    // 12/05 クラウドか（Opus・稲葉山の長さ）：描かずの流しで、入口曲輪・中枢曲輪の段（555→716秒）に本人の十五 m 内の味方が0人、
    //   藤吉郎の手・森・坂井・佐久間の後ろの備（三十〜四十人）は麓 (-25,0)・高さ20〜35 に残り、中枢曲輪の守り十二人が一人も減らず段が刻限160秒まで延びた
    //   （act bot --mobile 1905 も 539→699秒＝刻限・戦の長さ899秒）。二秒ごとに、本人の二十五 m 内の味方が十人より少なければ、
    //   本人より十二 m 以上低く四十五 m より遠い織田の兵を、今も行き先も見えていない時だけ、本人の二つ後ろの道の点（TSUKE_ALL）へ置き直し、
    //   その組を登りの列（_tsukeUp）に入れて下の ninoFollow で本人の後へ付ける（一度に六人・段の間に三十人まで）
    if (F.k15Nino === 'on' && rt.t >= (F.ninoLiftAt || 0) && (F.ninoLiftN || 0) < 30) {
      F.ninoLiftAt = rt.t + 2;
      const P = rt.player.u;
      if (P.alive && !P.downed && !P.dying) {
        let near = 0;
        for (const u of rt.army.units) if (u.alive && !u.gone && !u.fleeing && u !== P && u.team === P.team && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 25 && Math.abs(u.pos.y - P.pos.y) < 6) near++;
        if (near < 10) {
          const iP = nearestWay(rt, P.pos, TSUKE_ALL);
          let moved = 0;
          for (const q of rt.army.groups) {
            if (moved >= 6 || q.team !== P.team || gone(q) || q.isPlayerSquad || q.campGuard || q.routed) continue;
            if (!(q === F.kino || q === F.shiba || q._tsukeUp || /森可成|坂井政尚|佐久間信盛|木下/.test(q.name || ''))) continue;
            let mq = 0;
            for (const u of q.units) {
              if (moved >= 6) break;
              if (!u.alive || u.gone || u.fleeing || u.mounted || u.climb || u.perch || u.downed || u.dying || u.woundOut || u.isPlayer) continue;
              if (P.pos.y - u.pos.y < 12 || Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 45 || sightPoint(rt, u.pos)) continue;
              let spot = null;
              for (let k = Math.max(0, iP - 2); k >= Math.max(0, iP - 6) && !spot; k--) {
                const a = (moved + mq) * 1.9, x = TSUKE_ALL[k][0] + Math.cos(a) * 1.4, z = TSUKE_ALL[k][1] + Math.sin(a) * 1.4, y = rt.world.heightAt(x, z);
                if (P.pos.y - y > 10 || rt.world.walkable?.(x, z) === false || sightPoint(rt, { x, y, z })) continue;
                spot = { x, z, y };
              }
              if (!spot) continue;
              u.warpedOnce = true; u.pos.x = spot.x; u.pos.z = spot.z; u.pos.y = spot.y; u.mesh?.position.copy(u.pos);
              if (u.mv) u.mv.x = u.mv.z = 0;
              u.moveTo = null; u.target = null;
              moved++; mq++;
            }
            if (mq) { q._tsukeUp = true; q.noPursue = true; q.noFrontline = true; q.stay = false; q._ninoFollowI = null; if (q.order === 'path') q.order = 'attack'; q.anchor = { x: TSUKE_ALL[Math.max(0, iP - 2)][0], z: TSUKE_ALL[Math.max(0, iP - 2)][1] }; }
          }
          F.ninoLiftN = (F.ninoLiftN || 0) + moved;
        }
      }
    }
    if (F.k15Nino === 'on' && rt.t >= (F.ninoFollowAt || 0)) {
      F.ninoFollowAt = rt.t + 3;
      const P = rt.player.u, iP = nearestWay(rt, P.pos, TSUKE_ALL);
      for (const q of rt.army.groups) {
        if (!(q === F.kino || q === F.shiba || q._tsukeUp) || gone(q) || q.team !== P.team) continue;
        const us = q.units.filter((u) => u.alive && !u.gone && !u.fleeing); if (!us.length) continue;
        let x = 0, y = 0, z = 0; for (const u of us) { x += u.pos.x; y += u.pos.y; z += u.pos.z; } x /= us.length; y /= us.length; z /= us.length;
        if (Math.hypot(x - P.pos.x, z - P.pos.z) < 16) continue;
        const iG = nearestWay(rt, { x, y, z }, TSUKE_ALL);
        // 道の点まで着いても本人が曲輪の中（道の外）なら、三十〜六十 m に溜まった（前の直しの測り）。同じ段（高さの差三 m 内）なら本人の八 m 手前を持ち場に
        if (iG >= iP && q.order !== 'path') {
          const d = Math.hypot(x - P.pos.x, z - P.pos.z), ax = P.pos.x + (x - P.pos.x) * 8 / d, az = P.pos.z + (z - P.pos.z) * 8 / d;
          if (Math.abs(rt.world.heightAt(ax, az) - P.pos.y) < 3) { q.anchor = { x: ax, z: az }; q.order = 'attack'; }
          continue;
        }
        if (iG >= iP || q._ninoFollowI === iP) continue;
        q._ninoFollowI = iP;
        march(q, TSUKE_ALL.slice(iG, iP + 1), 'attack', 4.4);
        q.followColumnRoad = true; q.noPursue = true;
      }
    }
    // 木戸を抜けた後は二ノ門の任務が道を案内する。七曲りへ引き戻さない。
    if (F.k15Nino === 'on') return;
    // 七歩手前で印を次へ移すと、折れの内側の切岸へ直進させてしまう。
    // 搦手と同じく、角へ着くか次の区間へ踏み出してから、順に進める。
    while (F.nanaNext < NANA.length && roadCornerPassed(rt.world, p, NANA, F.nanaNext, 1.2)) F.nanaNext++;
    // 11/9 二巡（織田E）：七曲りの登り口の手前（鹿垣の内）で十歩余り離れたまま角へ寄れず、十分止まった（流し：角 2 の手前 (-30,40)）。
    //   同じ角で四十五秒進まず、実際に歩こうとして三秒詰まった時だけ救う。待っている本人を時計だけで登らせない。
    //   11/11 クラウドわ：act の流しで七曲りの角7 (16,-22) で歩けず四十五秒立ち、登りが九〜十一分に延びた。指示書の迷いの検知（二十〜三十秒）に合わせ二十五秒に。
    if (F.nanaNext < NANA.length) {
      if (F.nanaStuckI !== F.nanaNext) { F.nanaStuckI = F.nanaNext; F.nanaStuckT = rt.t; }
      const c = NANA[F.nanaNext];
      if (rt.t - F.nanaStuckT > 25 && (rt.player.blockedWalkT || 0) >= 3
        && rt.player.u.alive && rt.player.u.hp > 0 && !rt.player.u.dying && !rt.player.u.downed && !rt.retryOpen
        && !rt.missionGuide?.closeEnemy
        && Math.hypot(p.x - c[0], p.z - c[1]) < 25 && Math.abs(p.y - rt.world.heightAt(c[0], c[1])) < 6
        && inabaNudgeClear(rt, rt.player.u, c[0], c[1])) {
        F.nanaStuckT = rt.t;
        inabaRescuePut(rt, c[0], c[1]);
        rt.player.blockedWalkT = 0;
        inabaReturnSquadToRoad(rt, NANA, F.nanaNext, c[0], c[1]);
      } else if (rt.t - F.nanaStuckT > 25 && (rt.player.blockedWalkT || 0) >= 3 && F.nanaNext >= 1 && rt.player.u.alive && rt.player.u.hp > 0 && !rt.player.u.dying && !rt.player.u.downed && !rt.retryOpen && !rt.missionGuide?.closeEnemy) {
        // 11/10（act 702秒の刻限切れ）：前の角（-38,4）に立ったまま次の角まで四十八歩あり、上の「二十五歩内」に入らず四百秒止まった。
        //   前の角の二十五歩内で四十五秒進まなければ、道の上を次の角へ十二歩送る（列に押されて折れを回った事にする）
        const a = NANA[F.nanaNext - 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
        if (Math.hypot(p.x - a[0], p.z - a[1]) < 25 || Math.hypot(p.x - c[0], p.z - c[1]) < L) {
          const t0 = Math.max(0, Math.min(1, ((p.x - a[0]) * (c[0] - a[0]) + (p.z - a[1]) * (c[1] - a[1])) / (L * L)));
          const k = Math.min(1, t0 + 12 / L), x = a[0] + (c[0] - a[0]) * k, z = a[1] + (c[1] - a[1]) * k;
          // 次の角へ届かない救済でも、道を横切る塀や途中の谷を飛び越えない。
          if (inabaNudgeClear(rt, rt.player.u, x, z)) {
            F.nanaStuckT = rt.t;
            inabaRescuePut(rt, x, z); rt.player.blockedWalkT = 0;
            inabaReturnSquadToRoad(rt, NANA, F.nanaNext, x, z);
          }
        }
        // 11/13 MB二（見回り：act が七曲りを外れて (-6,-35)＝木戸の折れより十六歩低い急な斜面に四百秒立ち尽くした。上の二つの救いは「次の角から二十五歩・高さ六歩の内」「前の角の二十五歩内」で届かなかった）：
        //   道から外れて四十秒詰まった時は、七曲りの今の区間（前の角→次の角）の一番近い点へ戻す（塀や谷は飛び越えない）
        if (rt.t - F.nanaStuckT > 40 && (rt.player.blockedWalkT || 0) >= 3) {
          const t1 = Math.max(0, Math.min(1, ((p.x - a[0]) * (c[0] - a[0]) + (p.z - a[1]) * (c[1] - a[1])) / (L * L)));
          const x = a[0] + (c[0] - a[0]) * t1, z = a[1] + (c[1] - a[1]) * t1;
          if (Math.hypot(p.x - x, p.z - z) < 40 && inabaNudgeClear(rt, rt.player.u, x, z)) {
            F.nanaStuckT = rt.t;
            inabaRescuePut(rt, x, z); rt.player.blockedWalkT = 0;
            inabaReturnSquadToRoad(rt, NANA, F.nanaNext, x, z);
          }
        }
      }
      // 11/17 クラウド kaito2 K365：act が角6の手前 (3,-11)＝道より五歩高い斜面で、上の弓に向いたまま（歩けず詰まった印も近い敵の印も立たず）二百八十秒止まり時切れ。
      //   同じ角で七十秒進まない時は、詰まりの印を問わず、今の区間の一番近い点（塀や谷を越えない所）へ戻す
      if (F.nanaNext >= 1 && rt.t - F.nanaStuckT > 70 && rt.player.u.alive && rt.player.u.hp > 0 && !rt.player.u.dying && !rt.player.u.downed && !rt.retryOpen) {
        const a = NANA[F.nanaNext - 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1;
        const t1 = Math.max(0, Math.min(1, ((p.x - a[0]) * (c[0] - a[0]) + (p.z - a[1]) * (c[1] - a[1])) / (L * L) + 6 / L));
        let x = a[0] + (c[0] - a[0]) * t1, z = a[1] + (c[1] - a[1]) * t1;
        F.nanaStuckT = rt.t;
        // 11/18 クラウドせ：act が逃げる城兵を追って七曲りの東の外 (32,-9) から麓の (11,44) まで下り、今の区間から四十二歩離れて
        //   どの救いも届かず三百六十秒止まり時切れ（647秒）。今の区間が遠い時は、もう通った区間の一番近い点へ戻し、次の角もそこから数え直す
        if (Math.hypot(p.x - x, p.z - z) >= 40) {
          let bd = Infinity, bj = 0, bx = x, bz = z;
          for (let j = 1; j <= F.nanaNext; j++) {
            const s = NANA[j - 1], e = NANA[j], ex = e[0] - s[0], ez = e[1] - s[1], l2 = ex * ex + ez * ez || 1;
            const tt = Math.max(0, Math.min(1, ((p.x - s[0]) * ex + (p.z - s[1]) * ez) / l2));
            const qx = s[0] + ex * tt, qz = s[1] + ez * tt, d = Math.hypot(p.x - qx, p.z - qz) + Math.abs(rt.world.heightAt(qx, qz) - p.y) * 2;
            if (d < bd) { bd = d; bj = j; bx = qx; bz = qz; }
          }
          if (bj && bj < F.nanaNext && Math.hypot(p.x - bx, p.z - bz) < 40) { F.nanaNext = bj; x = bx; z = bz; rt.botRoadPath = null; }
        }
        if (Math.hypot(p.x - x, p.z - z) < 40) {
          inabaRescuePut(rt, x, z);
          rt.player.blockedWalkT = 0; inabaReturnSquadToRoad(rt, NANA, F.nanaNext, x, z);
        }
      }
    }
    const last = F.nanaNext >= NANA.length;
    F.nanaGuide.x = last ? OTE_IN.x : NANA[F.nanaNext][0];
    F.nanaGuide.z = last ? OTE_IN.z : NANA[F.nanaNext][1];
    // 11/8 critic60 五3・九1：次の角そのものを指すと、折り返しのたびに▼が後ろ（画面の下）へ跳び、距離も 10→45→20 と跳んだ。
    // 道の上で本人の居る所から十四歩先を指す。ただし未通過の角で止め、折れの内側の切岸へ直進させない。
    if (!last && F.nanaNext >= 1) {
      roadApproach(rt.world, p, NANA, F.nanaNext, F.nanaGuide);
      const a = NANA[F.nanaNext - 1], b2 = NANA[F.nanaNext], sx = b2[0] - a[0], sz = b2[1] - a[1], L2 = sx * sx + sz * sz || 1;
      const t = Math.max(0, Math.min(1, ((p.x - a[0]) * sx + (p.z - a[1]) * sz) / L2));
      const ahead = Math.min(1, t + 14 / Math.sqrt(L2));
      // 道外れ・前の区間からの復帰中は、歩ける道へ戻す案内を保つ。
      if (!F.nanaGuide.returning && roadCornerPassed(rt.world, p, NANA, F.nanaNext - 1, 1.2)) {
        F.nanaGuide.x = a[0] + sx * ahead;
        F.nanaGuide.z = a[1] + sz * ahead;
      }
    }
    // 付け入りは逃げる城兵の背に付く味方が先に立つ。自分が先に出た時は、列は駆け足で追い付く。
    // 隊の行き先（pathIdx）ではなく、兵本人の居る折れで比べる（行き先だけが先へ行き、藤吉郎の列が麓に残って自分一人が木戸の下で倒れた・11/4）
    if (!(F.nanaPaceAt > rt.t)) {
      F.nanaPaceAt = rt.t + 0.5;
      for (const [g, sp, lu] of [[F.kino, 4.2, F.kinoU], [F.shiba, 3.8, null]]) if (g && !gone(g) && g.order === 'path' && g.path?.length === NANA.length + 1) {
        const u = lu?.alive && !lu.fleeing ? lu : g.units.find((o) => o.alive && !o.fleeing);
        const k = u ? nearestWay(rt, u.pos, NANA) : g.pathIdx;
        // 自分を待って止まらない（自分が登らないと列も段も進まず、藤吉郎の手が五百秒立ち尽くした・11/5 check60 二5）。隊の行き先が兵より先へ行き過ぎた時だけ兵を待つ
        // 11/6 fix61：待つ歩みを 0 にすると、列の兵も歩みを止め、隊の行き先と兵が互いを待って木戸の前で止まった。待つ時もゆっくり進める
        g.speed = g.pathIdx > k + 2 ? sp * 0.35 : k < F.nanaNext - 1 ? sp * 1.3 : sp;
        // 11/18 クラウドし：付け入りの初めの四十五秒の待ちの短縮（tsukeiriAt）は搦手の段の枝にあり、付け入りでは効かなかった。
        //   鹿垣の南に残った二人を待ち、藤吉郎の手が鹿垣の口の北 (-17,46) で二十秒止まった（act bot 221秒）。付け入りでも四秒で待ちを切る
        if (rt.t - (F.tsukeiriAt ?? -99) < 45 && (g._waitT || 0) > 4 && g._waitT < 15) g._waitT = 15.01;
        if (g === F.kino) {
          F.kinoAt = k;
          // 時計や隊の行き先だけで「先へ入った」と知らせない。兵本人の前進を確かめる。
          if (!F.kinoEntered && u?.alive && u.hp > 0 && !u.dying && !u.downed && !u.woundOut
            && !u.rearWound && !u.evacuatedWound && !u.gone && !u.fleeing && k >= 2
            && !rt.over && !F.ending) {
            F.kinoEntered = true;
            rt.say('使番', '木下隊が先へ入った！ 続け！', 3);
          }
        }
      }
      if (F.tsukeRsv) for (const g of F.tsukeRsv) for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 35) rt.army.despawn(u);
      // 登りの道から三十歩以上外れた逃げ兵は追わせない（act も人も、逃げる一人を追って七曲りから離れ、登りが進まなかった）
      if (F.nigeru && !gone(F.nigeru)) for (const u of F.nigeru.units) if (u.alive && !u.gone) {
        const k2 = nearestWay(rt, u.pos, NANA), w = NANA[k2];
        if (w && Math.hypot(u.pos.x - w[0], u.pos.z - w[1]) > 30) rt.army.despawn(u);
      }
      if (!(F.unstickAt > rt.t)) { F.unstickAt = rt.t + 1; for (const g of [F.kino, F.shiba, ...(rt.squadGroups || [])]) inabaUnstick(rt, g, NANA); }   // 11/18 クラウドせ：本人の組も（切岸の下で20秒止まった）
      // 登った折れの数（七つ）を目標の下に出す
      const bend = Math.max(0, Math.min(7, F.nanaNext - 3));
      if (bend !== F.nanaBend && !F.tsukeGate) { F.nanaBend = bend; rt.objProgress('main', `七曲り ${bend}／7`); }
    }
    // 押し合いで折れの外の斜面へ落ち、三秒歩けない時は、近い七曲りの道の上へ戻す（下の段の切岸で詰まらない・BH8）
    inabaPlayerBackToRoad(rt, NANA);
    // 道の守りは、自分か藤吉郎の列が一つ下の折れまで来たら坂の上から突き下ろす。
    // 十二秒斬り合うか半分を討たれたら（登りを四〜七分の戦に収める・11/5 check60 AT10）、山肌へ散らず七曲りを木戸へ退く（その背に付いて次の折れへ・付け入り）。退いた者は木戸の守りに加わる
    const lead = F.kinoU?.alive ? F.kinoU.pos : p;
    for (const g of F.nanaGuards) if (!gone(g)) {
      const a = g.anchor;
      if (!g.tsukeSent) {
        // 持ち場を離れない（ほかの頭が先に下へ呼ばないように）
        // 11/18 夜50-02：hold・aggro 0 でも、鉄砲・弓は三十歩先の下の段の織田勢へ撃ちに坂を下り、槍は本人へ寄る決まり（army_think）で
        //   持ち場から十〜三十歩下の折れ（(6,25) の角・(-33,-20) の角）へ散って道の脇に立ち、act が九十秒そこで足を取られた（登り二百三十秒）。
        //   呼ぶまでは持ち場から撃つだけにする（noEngage・interiorHold＝届く所から射る）。呼んだら外す
        //   届く所は四十歩まで（九十歩先から撃ち続けると、act も人も麓から矢を避け続けて登れない）
        g.order = 'hold'; g.aggro = 0; g.noEngage = true; g.interiorHold = true;
        if (!g._rngClamp) { g._rngClamp = true; for (const u of g.units) if (u.type === 'bow' || u.type === 'gun') { u._rng0 = u.range; u.range = Math.min(u.range, 40); } }
        const near = (q) => Math.hypot(q.x - a.x, q.z - a.z) < 20 && Math.abs(q.y - rt.world.heightAt(a.x, a.z)) < 9;
        // 11/18 クラウドせ：本人が一つ下の区間（次の角が atIdx-1）にいる時に呼ぶと、守りが折れの上の段から切岸を真っすぐ下り、
        //   本人は下の段から見上げたまま、互いに届かず五十秒立ち合った（act bot 197〜248秒：(10,20) と中の守り (11,2)）。本人は守りの居る区間に入ってから
        if (F.nanaNext >= g.atIdx && near(p) || (F.kinoAt ?? 0) >= g.atIdx - 1 && near(lead)) {
          g.tsukeSent = true; g.sentAt = rt.t; g.order = 'attack'; g.aggro = 12; g.seekRange = 16; g.noEngage = false; g.interiorHold = false; for (const u of g.units) if (u._rng0) u.range = u._rng0;
          rt.say('足軽', g.atIdx === 5 ? '坂の上から槍の兵が来るぞ！' : '竹束の陰から鉄砲じゃ！　間を詰めて押し上げよ！', 2.5);
        }
      } else if (!g.tsukeBack && (rt.t - g.sentAt > 7 || g.units.filter((u) => u.alive && !u.fleeing).length <= g.startN / 2)) {
        g.tsukeBack = true;
        const u = g.units.find((o) => o.alive && !o.fleeing);
        march(g, [...NANA.slice(Math.max(g.atIdx, u ? nearestWay(rt, u.pos, NANA) : g.atIdx)), [OTE_IN.x - 3, OTE_IN.z - 2]], 'hold');
        // 11/8 critic60 一3：背を見せて駆け上る。真横に付かれた時だけは振り返って打ち合う
        g.speed = 4.2; g.noRout = true; g.aggro = 2.5; g.holdFire = true; g.followColumnRoad = true;
        rt.say(officer(rt), '守りが退くぞ！　すぐ後を追え！', 2.5);
      } else if (g.tsukeBack && g.order !== 'path' && !F.tsukeGate) {
        // 木戸へ退いた兵まで上の折れから撃ち直すと、登っている本人を挟み撃ちにする。
        // 木戸の前に本人が着くまでは待ち、真横の相手にだけ応じる。
        g.aggro = 2.5; g.order = 'hold'; g.holdFire = true;
      }
    }
    // 木戸の守りは、木戸の前の斬り合いまで喰違いの口の内で構える（下の折れへ降りて来ない）
    if (!F.tsukeGate && F.oteGate && !gone(F.oteGate)) { F.oteGate.order = 'hold'; F.oteGate.aggro = 0; F.oteGate.anchor = { ...OTE_IN }; F.oteGate.holdFire = true; }
    // 逃げる城兵が木戸に着いたら、木戸の守りに加わる
    if (!F.nigeruIn && F.nigeru && (gone(F.nigeru) || F.nigeru.order !== 'path')) {
      F.nigeruIn = true;
      if (!gone(F.nigeru)) { F.nigeru.order = 'hold'; F.nigeru.anchor = { x: OTE_IN.x - 4, z: OTE_IN.z - 3 }; F.nigeru.aggro = F.tsukeGate ? 10 : 2.5; F.nigeru.holdFire = !F.tsukeGate; }
      // 全員倒れた組から声を出さず、木戸へ退き着いた戦える兵がいる時だけ知らせる。
      if (!gone(F.nigeru) && F.nigeru.units.some(inabaFoe))
        rt.say('斎藤の兵', '木戸を閉めよ！　織田が付いて来るぞ！', 3);
    }
    // 木戸の前に着いたら斬り合い。印は木戸の守りへ
    const dGate = Math.hypot(p.x - OTE.x, p.z - OTE.z);
    // 木戸の前の斬り合いは、最後の折れ（木戸の下の角）に着いてから。下の段の折れから木戸までの直の近さでは始めない（11/4）
    // 藤吉郎の列が先に最後の折れへ着いた時も始める（自分が遅れても段は進む・二5）
    // 11/8 critic60 三3：本人が倒れている間・遠くで止まっている間は、列が先に着いても③を果たした事にしない
    const meUp = inabaAtOteGate(rt);
    if (!F.tsukeGate && meUp) {
      F.tsukeGate = true; F.tsukeGateT = rt.t; INABA_TSUKE.gate = true;
      // 11/10 指示書「小さな成功を何度も」・CP：七曲りを登り切った所で味方が追い付き、息を整える（命を六割まで戻す）
      { const u = rt.player.u; if (u.alive && u.maxHp) u.hp = Math.max(u.hp, u.maxHp * 0.6); }
      for (const g of F.nanaGuards) if (g) { g.noEngage = false; g.interiorHold = false; for (const u of g.units) if (u._rng0) u.range = u._rng0; }
      for (const g of [F.oteGate, F.nigeru, ...F.nanaGuards]) if (g && !gone(g) && (g === F.oteGate || g === F.nigeru || g.tsukeBack && g.order !== 'path')) { g.order = 'attack'; g.aggro = 8; g.seekRange = 12; g.holdFire = false; if (g === F.nigeru) { g.formation = 'yari'; g.roadColumn = false; } }   // 11/10：14・22 では木戸の守りが坂の下まで打って出た。木戸の口で迎えさせる
      rt.say(officer(rt), '大手の木戸じゃ！　仲間と城兵を退けよ！', 3.5);
      this.nextObj(rt, '大手の木戸の城兵を仲間と退けよ');
    }
    // 11/18 クラウドせ：退く斎藤勢は道の縦列（column）のまま attack に替わり、九人が木戸の外 (-12,-60) の一点に重なった（act bot 416秒）。槍の列に組み直す
    // 木戸の守りと十二秒斬り合えば、背を取られた守りは本丸へ退く（11/6 fix61：二十五秒→十二秒。一つの戦を七分に収める）
    // 11/10：十二秒の間に木戸の守り（十七人）が坂へ打って出て、木戸に着いた act が二十秒で倒れた（三回とも）。守りは押されて退く役なので六秒で崩す
    if (F.tsukeGate && rt.t - F.tsukeGateT > 6) for (const g of [F.oteGate, F.nigeru, ...F.nanaGuards, ...rt.army.groups.filter((q) => q.team !== rt.player.u.team && OTE_REAR.test(q.name || ''))]) if (g && !gone(g)) { g.noRout = false; g.morale = 0; }
    // 11/9 二巡（織田E）：気が零になっても木戸の口で崩れず、馬出しの兵と一緒に木戸の上から撃ち続けて act が倒れた。二十五秒で本丸へ逃げ上らせる
    if (F.tsukeGate && rt.t - F.tsukeGateT > 14) for (const g of [F.oteGate, F.nigeru, ...F.nanaGuards, ...rt.army.groups.filter((q) => q.team !== rt.player.u.team && OTE_REAR.test(q.name || ''))]) if (g && !gone(g)) {   // 11/10：井楼の上の守りが木戸を抜いた本人を横から打ち続け、act が三十秒で倒れた（傷 34）
      inabaRetreat(g);
    }
    // 木戸の守りが崩れたら、本丸へ（自分が木戸の近くにいるか、味方の列が先に入って二十秒）
    if (F.tsukeGate && (gone(F.oteGate) && (gone(F.nigeru) || F.nigeru.morale <= 0) || sectionTaken(rt, [F.oteGate, F.nigeru], { retreat: inabaRetreat }))) {
      if (dGate < 30 && meUp) this.signal(rt);
    }
  },
  // 付け入りの後、本丸へ上がる藤吉郎の手：隊の行き先（anchor）だけが先へ行き、藤吉郎と組の者が木戸の外に残った（11/4）。
  // 藤吉郎が八秒動かず、隊の行き先から二十歩より離れたら、藤吉郎の居る所から残りの道を組み直して列で登らせる（瞬時に動かさない）。
  tsukeUpTick(rt) {
    const F = rt.flags, K = F.kino, ku = F.kinoU;
    if (!K || gone(K)) return;
    if (!(F.unstickAt > rt.t)) { F.unstickAt = rt.t + 1; for (const g of [K, F.shiba]) inabaUnstick(rt, g, TSUKE_ALL, { forward: true, seenWait: 12 }); }
    // 合図の火の段（F.sig）でも見張る。本丸の守りが先に崩れると見張りが止まり、藤吉郎の手が木戸の外に残った（11/5）
    if (!ku?.alive) return;
    const w = F.kinoWatch || (F.kinoWatch = { x: ku.pos.x, z: ku.pos.z, t: rt.t });
    if (Math.hypot(ku.pos.x - w.x, ku.pos.z - w.z) > 2) { w.x = ku.pos.x; w.z = ku.pos.z; w.t = rt.t; }
    // 11/6 fix61：組み直しても馬出しと喰違いの柵の間で藤吉郎が五百秒立ち尽くした（目の前に敵がいない・歩みが出ない）。
    //   十六秒動かない時は、見えていない間に限って（見えていても四十秒経てば）道の次の点へ進める。戦っている間は動かさない。
    //   位置の揺れ（押し合いで二歩ほど行き来する）では詰まりと分からないので、道の点の番号が進んだかで見る。
    const wk = nearestWay(rt, ku.pos, TSUKE_ALL);
    // 斬り合いで道の外（木戸の東の斜面など）へ出て、道から六歩より離れたまま見えていない時は、近い道の点へ戻す（下の段へ転げて戻れなかった）
    const wp = TSUKE_ALL[wk];
    if (!ku.target && !ku.swing && Math.hypot(wp[0] - ku.pos.x, wp[1] - ku.pos.z) + Math.abs(ku.pos.y - rt.world.heightAt(wp[0], wp[1])) > 6 && !sightPoint(rt, ku.pos)) {
      inabaHop(rt, ku, wp[0], wp[1]);
      w.t = rt.t - 8;
    }
    if (w.k == null || wk > w.k) { w.k = wk; w.since = rt.t; }
    const meP = rt.player.u.pos, farMe = Math.hypot(ku.pos.x - meP.x, ku.pos.z - meP.z) > 45;   // 遠くの小さな姿は見えていても動かしてよい
    if (!ku.swing && rt.t - w.since > 16 && wk < TSUKE_ALL.length - 1 && (farMe || !sightPoint(rt, ku.pos) || rt.t - w.since > 40)) {
      const n = TSUKE_ALL[wk + 1], dn = Math.hypot(n[0] - ku.pos.x, n[1] - ku.pos.z), k8 = Math.min(1, 8 / (dn || 1));
      const q = [ku.pos.x + (n[0] - ku.pos.x) * k8, ku.pos.z + (n[1] - ku.pos.z) * k8];   // 次の点へ八歩だけ（遠い点へ一息に飛ばさない）
      if (dn < 60) {
        inabaHop(rt, ku, q[0], q[1]);
        ku.target = null;
        w.x = ku.pos.x; w.z = ku.pos.z; if (k8 >= 1 && Math.hypot(n[0] - ku.pos.x, n[1] - ku.pos.z) < 0.5) w.k = wk + 1; w.since = rt.t - 10; w.t = rt.t;
        // 隊の行き先も同じ所から組み直す（行き先が元の所に残り、列の持ち場へすぐ引き戻された）
        K.anchor = { x: ku.pos.x, z: ku.pos.z }; march(K, TSUKE_ALL.slice(Math.min(TSUKE_ALL.length - 1, wk + 1)), 'attack'); K.speed = 3.6;
      }
    }
    if (rt.t - w.t < 8 || Math.hypot(K.anchor.x - ku.pos.x, K.anchor.z - ku.pos.z) < 20) return;
    w.t = rt.t;
    K.anchor = { x: ku.pos.x, z: ku.pos.z };
    march(K, TSUKE_ALL.slice(nearestWay(rt, ku.pos, TSUKE_ALL)), 'attack'); K.speed = 3.6;
  },
  // 搦手の登りの途中の出来事：岩場の足止め、藤吉郎の小声、物見との小競り合い
  climbEvents(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    const lead = F.kinoU.pos;
    // 折り返しの下の段を通っただけで、上の物見や伏兵を呼び出さない。
    const near = (i, r) => nearClimbSpot(rt, p, i, r)
      || F.kinoU.alive && nearClimbSpot(rt, lead, i, r);
    if (F.climbSpots === 0 && near(1, 9)) {
      F.climbSpots = 1;
      // すぐ次の物見の知らせに重なる台詞は出さない。道順は任務の札に残す。
      // 足止めのために隊の歩みを半分にしない。岩場でも同じ道を進む。
      // 先頭が踏む岩と小石の音。木戸を叩く音は使わず、実際の先頭の位置から鳴らす。
      rt.army.play('stepRock', lead, 0.5);
    } else if (F.climbSpots === 1 && near(1, 14)) {
      F.climbSpots = 2;
      // 斎藤の物見が二人。見つかれば声を上げられる前に討て
      F.scout.order = 'attack';
      rt.say('足軽', nearClimbSpot(rt, p, 1, 14)
        ? '物見じゃ！　仲間と槍をそろえよ'
        : '先頭に物見が出た。道の印をたどれ', 3);
      F.climbNoticeUntil = rt.t + 3;
      rt.marker('scout', () => nearGuard(rt, F.scout, true), '物見', { red: true, group: F.scout });
      // 小競り合いに見回りの組も気付く。警戒の声は生きている兵の位置から出す。
      rt.after(2, () => {
        if (rt.over || F.ending || F.step !== 3 || F.guardOn || gone(F.patrol)) return;
        F.patrol.order = 'attack'; F.patrol.noAI = false; F.patrol.seekRange = 30; F.patrol.aggro = 14;
        inabaAlarm(rt, [F.scout, F.patrol], 1.3, () => {
          F.patrolShoutT = rt.t;
          rt.say('斎藤方の足軽', '裏から織田じゃ！　ここで止めよ、通すな！', 3);
        });
        rt.marker('patrol', () => nearGuard(rt, F.patrol, true), '見回りの組', { red: true, group: F.patrol });
        F.kino.aggro = 14; F.kino.seekRange = 18;
      });
    } else if (F.climbSpots === 2 && near(2, 14)) {
      F.climbSpots = 3;
      rt.unmark('scout');
      rt.say(officer(rt), nearClimbSpot(rt, p, 2, 14)
        ? '木戸の先が本丸の裏じゃ。道を進め'
        : '先頭が岩場に着いた。道の印をたどれ', 3);
      F.climbNoticeUntil = rt.t + 3;
      // 曲がり角の伏兵（GAME_C）：岩陰に槍が潜み、上の段から鉄砲が二挺。細い道なので一度に当たれる数は少ない
      rt.after(3, () => {
        if (rt.over || F.ending || F.step !== 3 || F.guardOn || gone(F.ambush)) return;
        F.ambush.order = 'attack';
        // 列の藤吉郎の手も槍を返して伏兵に当たる（自分ひとりに伏兵を受けさせない）
        F.kino.aggro = 14; F.kino.seekRange = 18;
        F.ambushGun.order = 'hold';
        // 伏兵の叫びも生きた兵の現在位置から。古い持ち場や退いた隊からは鳴らさない。
        inabaAlarm(rt, [F.ambush], 1.2, () => {
          F.ambushShoutT = rt.t;
          rt.say('足軽', '岩陰に伏兵じゃ！　仲間と追い払え！', 3.5);
          if (!F.guardOn) rt.objProgress('main', '岩陰の伏兵を仲間と追い払え');
        });
        rt.marker('ambush', () => nearGuard(rt, F.ambush, true), '岩陰の伏兵', { red: true, group: F.ambush });
      });
    }
    // 物見櫓：搦手の岩場を過ぎた辺りで気付く（任務ではない。登って射手を討てば手柄）
    if (!F.towerSeen && F.climbSpots >= 1 && rt.t >= (F.climbNoticeUntil || 0) && Math.hypot(p.x - TOWER.x, p.z - TOWER.z) < 22
      && Math.abs(p.y - rt.world.heightAt(TOWER.x, TOWER.z)) < 8) {
      F.towerSeen = true;
      rt.say(officer(rt), '物見櫓は登ってもよい。目当ては木戸じゃ', 3.5);
      rt.marker('tower', () => nearGuard(rt, F.towerArchers, true), '物見櫓の射手（任意）', { red: true, group: F.towerArchers });
    }
  },
  // 竹束を抱える／据える（castle-design 7-3）：抱えている間は速さ 6 割・突けない（player.js の flags.carry）。
  // 落石・矢を前から 7 割防ぐ（siege_rocks.js の guarded・army_ranged.js の竹束の陰と同じ考え）
  tabaBack(rt, on) {
    const F = rt.flags;
    if (on && !F.tabaBackMesh) {
      const m = tabaMesh(rt.world, 0, 0, 0);
      m.position.set(0, 0.2, -0.35); m.rotation.set(0.25, 0, 0); m.scale.setScalar(0.62);
      m.userData.backCover = true;   // 12/10 おかしい所 248：カメラが背へ寄る間は描かない（player_view.js）
      rt.player.u.mesh.add(m);
      F.tabaBackMesh = m;
    } else if (!on && F.tabaBackMesh) { rt.player.u.mesh.remove(F.tabaBackMesh); F.tabaBackMesh = null; }
  },
  tabaTake(rt) {
    const F = rt.flags;
    if (F.carry) return;
    F.carry = true;
    F.carryPrev = { x: rt.player.u.pos.x, z: rt.player.u.pos.z };
    this.tabaBack(rt, true);
    rt.uninteract('tabaPile'); rt.scene.remove(F.tabaPile);
    // 担いだままでも道と次の任務を示す。据える操作は火付けより先に選べる。
    rt.addInteract('tabaSet', rt.player.u.pos, '竹束を据える', () => this.tabaSet(rt), { r: 3, hold: 1, prio: 3 });
    rt.obj('carry', '竹束を据えて手を空ける', 'side', true);
    rt.bark('竹束は前の矢と石を防ぐ。足は遅くなる。突く前に据えよ', true);
    if (F.step === 4 && F.sig) this.guideSig(rt);
  },
  tabaSet(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    if (!F.carry) return;
    F.carry = false; F.carryPrev = null; rt.objRemove('carry');
    this.tabaBack(rt, false);
    rt.uninteract('tabaSet');
    const m = tabaMesh(rt.world, p.x, p.z, rt.player.yaw || 0);
    rt.scene.add(m);
    F.tabaPile = m;
    rt.addInteract('tabaPile', { x: p.x, z: p.z }, '竹束を担ぐ', () => this.tabaTake(rt), { r: 3, hold: 1 });
    if (F.step === 4 && F.sig) this.guideSig(rt);
  },
  // 搦手の守りとぶつかる
  guardFight(rt) {
    const F = rt.flags;
    if (F.guardOn || rt.over || F.ending || !inabaSallyPlayerReady(rt)) return;
    F.guardOn = true; F.guardT = rt.t;
    rt.unmark('kido');
    // 先頭だけが着いた時は、後列の任務を木戸への直進に替えない。
    const nearGate = inabaAtWoodGate(rt);
    if (nearGate) this.nextObj(rt, F.carry ? '竹束を据え、仲間と木戸の守りを追い払え' : '仲間と木戸の守りを追い払え');
    F.kguard.order = 'hold'; F.kguard.aggro = 12;
    // 曲がり角の手前で縦列を解くと柵へ直進する。木戸まで道をたどってから槍をそろえる。
    if (F.kino.order !== 'path') { F.kino.order = 'attack'; F.kino.formation = 'yari'; }
    F.kino.seekRange = 24; F.kino.holdFire = false; F.kino.fire = true;
    if (F.hachi && !gone(F.hachi) && F.hachi.order !== 'path') { F.hachi.order = 'attack'; F.hachi.seekRange = 24; }
    inabaAlarm(rt, [F.kguard], 1.4, () => {
      F.guardShoutT = rt.t;
      rt.say('斎藤方の足軽', '裏から来たぞ！　木戸を守れ、通すな！', 3);
      if (inabaAtWoodGate(rt)) rt.objProgress('main', '木戸の声は敵じゃ。仲間と守りを追い払え');
    });
    rt.marker('kguard', () => nearGuard(rt, F.kguard, true), '搦手の守り', { red: true, group: F.kguard });
    rt.say(officer(rt), nearGate ? F.carry ? '竹束を置け。仲間と木戸を攻めよ' : '仲間と木戸の守りを追い払え' : '先頭が木戸に着いた。道の印をたどれ', 3);
  },

  // ④ 本丸の脇に火を放つ
  signal(rt) {
    const F = rt.flags;
    // 段を渡す呼び出しでも、倒れ込み中や再開の札の裏で木戸を達成しない。
    if (F.step >= 4 || rt.over || F.ending || !inabaSallyPlayerReady(rt)) return;
    honDeban(rt);
    // 11/6 fix61：木戸の守りを破ったら、寄せ手が木戸の扉を打ち破る。開いた扉の端に列が当たり、藤吉郎の手が喰違いの間を行き来して上がれなかった
    const kit = rt.siegeKit?.kits?.[0], kd = kit?.gate?.struct;
    if (F.tsuke && kd && kd.alive) { kd.alive = false; kd.hp = 0; kd.hitFrom = { x: OTE.x + 6, z: OTE.z + 4 }; rt.army.structFall(kd); }
    //   喰違いの間の短い柵二枚も引き倒し、本丸へ上がる列の口を広げる（鹿垣の段と同じ。左右の塀と横矢の張り出しは残す）。
    //   塀と塀の間が三〜六歩の喰違いで、列も遊び手も塀の外を滑って止まった（11/6 の流し・百秒）。
    //   木戸の前の丸馬出しの柵も引き倒す（馬出しの弧と喰違いの間で、列と遊び手が口を探して塀の外を行き来した）。
    if (F.tsuke) for (const st of kit?.umaWalls || []) if (st.alive) { st.alive = false; st.hp = 0; st.hitFrom = { x: OTE.x + 6, z: OTE.z + 12 }; rt.army.structFall(st); }
    if (F.tsuke) for (const st of kit?.walls || []) {
      if (!st.alive || !st.seg) continue;
      const mx = (st.seg[0] + st.seg[2]) / 2, mz = (st.seg[1] + st.seg[3]) / 2;
      if (Math.abs(mx - OTE.x - 0.2) < 3.6 && mz < OTE.z + 0.5 && mz > OTE.z - 7) { st.alive = false; st.hp = 0; st.hitFrom = { x: mx, z: OTE.z + 4 }; rt.army.structFall(st); }
    }
    // 次の曲輪へ向かう前に、木戸と通り道の柵を引き倒す。
    // 本丸に入るまで残すと、入口曲輪へ登る列が閉じた木戸で止まる。
    // 11/10：木戸を抜いたら、木戸の上の井楼と馬出しの守りも退く（tsukeTick は二ノ門の段で止まるので、ここでも退かせる）
    if (F.tsuke && !F.k15Nino) for (const g of rt.army.groups) if (g.team !== rt.player.u.team && OTE_REAR.test(g.name || '') && !gone(g)) inabaRetreat(g);
    // 11/18 クラウドし：二ノ門の段（段の名は karamete のまま）で、東の尾根道の守り（長井）の弓が木戸の内の折れ (14,-80) を登る本人を十六〜二十八歩から射続け、
    //   559秒に倒した（act bot・傷 侍65・弓43、長井道利の東の尾根道の守り42）。木戸が破れたら、尾根道の守りも入口曲輪の奥へ退く（本丸の段と同じ）
    if (F.tsuke && !F.k15Nino) for (const g of rt.army.groups) if (g.team !== rt.player.u.team && !gone(g) && /東の尾根道の守り/.test(g.name || '')) inabaRetreat(g);
    // 11/18 クラウドせ：木戸の段の十四秒の退きより先に二ノ門の段へ移ると、木戸の外の守り（退く斎藤勢・木戸の守り）が attack のまま残った。移る時に退かせる
    if (F.tsuke && !F.k15Nino) for (const g of [F.oteGate, F.nigeru, ...(F.nanaGuards || [])]) if (g && !gone(g) && !g.routed) inabaRetreat(g);
    if (F.tsuke && F.k15Nino !== 'done') { k15Nino.start(rt, { ...k15Ctx(rt), routeFight: true, botSteer: ninoSteer }, () => this.signal(rt)); return; }
    F.step = 4; F.stepT = rt.t;
    rt.setPhase('honmaru');
    // 12/03 クラウド bold-bell（初めて遊ぶ人の目・act bot --mobile）：下の曲輪の段（b_depth の dp）が刻限で〔失〕になると、本丸の段の間ずっと
    //   右上に「中枢曲輪の守りを崩せ」の失敗の行が残り（644→726秒）、今の任務と並んで迷った。本丸へ移ったら済んだ段の行は外す
    { const q = rt.objectives.find((x) => x.id === 'dp'); if (q && q.state) rt.objRemove('dp'); }
    // 11/10 城攻め共通「区画を取ったら残りは退く」：中枢曲輪・入口曲輪・木戸の守りの残りが本丸の段でも斬り続け、act が本丸の手前で倒れた（傷 94）
    if (F.tsuke) for (const g of rt.army.groups) if (g.team !== rt.player.u.team && !gone(g) && (LOWER_KURUWA.test(g.name || '') || OTE_REAR.test(g.name || '') || g === F.kguard || g === F.oteGate || g === F.nigeru || (F.nanaGuards || []).includes(g))) inabaRetreat(g);
    // 11/18 K358（act bot 640秒で倒れた：搦手から本丸へ入ると F.tsuke が無く、中枢曲輪・入口曲輪の守りと東の尾根道の弓・鉄砲が本丸の段でも
    //   十二〜二十m から撃ち続けた（傷 弓63・鉄砲。長井道利の東の尾根道の守り62）。どちらの道で来ても、下の曲輪と東の尾根道の守りは本丸の段で退く
    for (const g of rt.army.groups) if (g.team !== rt.player.u.team && !gone(g) && (LOWER_KURUWA.test(g.name || '') || /東の尾根道の守り/.test(g.name || ''))) inabaRetreat(g);
    // 別方面の寄せは k15Hon.install の実際の登りで知らせる。
    // 龍興の退去は合図後の開城で知らせ、秒数だけで突破・退去を先取りしない。
    rt.unmark('kguard'); rt.unmark('kido');
    rt.unmark('karaGuide'); F.karaGuideMarked = false;
    // 裏道の働きは済んだ。本丸へ移った後に物見や伏兵へ呼び戻さない。
    for (const id of ['scout', 'patrol', 'ambush', 'tower']) rt.unmark(id);
    for (const g of F.climbGuards) rt.unmark(g.name);
    rt.award((t) => t.side.push(F.tsuke ? '大手の木戸を破った' : '搦手の木戸を破った'), F.tsuke ? '大手の守りを破った' : '搦手の守りを破った');
    // 木戸を早く抜いても、直前の警戒声と札の説明を味方の太鼓で覆わない。
    // 待つのは音だけ。列と大手の兵は従来どおり動かす。
    // 退けを太鼓で伝えた直後も、懸かれの早打ちと重ねない。裏道の小声は除く。
    const retreatUntil = F.retreatSignalStep !== 3 && !F.retreatByVoice ? (F.retreatSignalAt ?? -Infinity) + 10 : -Infinity;
    F.honAfterRetreat = rt.t < retreatUntil;
    F.honCallT = Math.max(rt.t, (F.patrolShoutT ?? -Infinity) + 8.5,
      (F.ambushShoutT ?? -Infinity) + 8.5, (F.guardShoutT ?? -Infinity) + 8.5, retreatUntil);
    const callWait = F.honCallT - rt.t;
    const chargeCall = () => {
      if (rt.over || F.ending || F.step !== 4) return;
      F.honHorn = inabaGroupCall(rt, F.kino, 'sig_kakari', 0.85);
      rt.say(F.honHorn ? officer(rt) : '使番', '懸かれ！　本丸の守りを退けよ。小屋の火で本陣へ知らせるぞ', 4.5);
    };
    if (callWait > 0) {
      rt.say(officer(rt), 'まだじゃ。わしの下知を待て', 4);
      rt.after(callWait, chargeCall);
    } else chargeCall();
    // 最後の早打ちを聞いてから組が鬨で応じる。裏道や終幕へ持ち越さない。
    rt.after(callWait + KAKARI_SOUND_SECONDS, () => {
      if (rt.over || F.ending || F.step !== 4 || gone(F.kino)) return;
      if (!inabaGroupCall(rt, F.kino, 'tokiOrder', 1)) return;
      F.honShoutT = rt.t;
      rt.say('組頭', 'えい、えい、おう！　本丸へ押せ！', 3.5);
      if (!F.sig) this.guideHon(rt);
    });
    this.nextObj(rt, honSignalText(rt) + '仲間と本丸の旗本を退けよ。城主は追うな');
    // 付け入りで大手から入った時は、木戸の内から二ノ門を通る上の道で本丸の口へ（搦手の道へ山肌を斜めに越えない）
    // 木戸の外に残る隊は、喰違いの口の形どおりに回ってから（塀へ直進しない）
    // 藤吉郎の居る所に一番近い折れから（木戸の内に入った者を外へ戻さない）
    const honWay = F.tsuke ? (F.kinoU?.alive ? TSUKE_ALL.slice(nearestWay(rt, F.kinoU.pos, TSUKE_ALL)) : TSUKE_UP.slice(OTE_WAY.length)) : [[HON_GATE_OUT.x, HON_GATE_OUT.z], KARA[KARA.length - 1]];
    march(F.kino, honWay, 'attack');
    // 後備も木戸前に残さず、本丸へ続かせる。先頭の居場所から道を切ると、
    // 遅れた後備が未通過の折れを飛ばして切岸へ向かうため、自分の列から選ぶ。
    if (F.tsuke && F.shiba && !gone(F.shiba)) {
      const rear = F.shiba.units.find((u) => u.alive && !u.fleeing && !u.noTarget);
      if (rear) march(F.shiba, TSUKE_ALL.slice(Math.max(0, nearestWay(rt, rear.pos, TSUKE_ALL) - 1)), 'attack');
    }
    // 七曲りで自分を待たせた歩み（速さ 0）を戻す
    for (const g of [F.kino, F.shiba]) if (g && !gone(g)) g.speed = 3.6;
    // 木戸が破れ、裏道に残った鉄砲・射手も本丸の奥へ退く（背中から撃ち続けさせない）
    for (const g of [F.kguard, F.ambushGun, F.towerArchers, F.ambush, F.koshiGuard, F.scout, F.patrol, ...F.climbGuards]) if (g && !gone(g)) { g.noRout = false; g.morale = 0; }
    // 櫓の上の射手は降りられない。弓を下ろして黙る
    if (F.towerArchers) { F.towerArchers.fire = false; F.towerArchers.holdFire = true; F.towerArchers.aggro = 0; }
    if (F.hachi && !gone(F.hachi)) march(F.hachi, honWay, 'attack');
    // 搦手の騒ぎで本丸の守りが割れた所へ、七曲りを押し上げた大手の寄せ手の先手が本丸の口へ上がってくる（遊びの補い）。
    // 旗本を表と裏から挟み、本丸の前が入り乱れる。城主を討つ役ではない
    if (!F.oteUp) {
      rt.after(8, () => {
        if (rt.over || F.ending || F.step !== 4) return;
        F.oteUp = allyGroup(rt, { fixed: true, name: '大手から上がった寄せ手', anchor: { x: NIMON.x + 4, z: NIMON.z + 4 }, facing: Math.atan2(HON.x - NIMON.x, HON.z - NIMON.z), width: 4, aggro: 14, seekRange: 30, order: 'attack', formation: 'yari' },
          dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 12 }], ODA));
        F.oteUp.noRout = true;
        // 藤吉郎の鬨と五秒以上空け、同じ音の連打制限で大手の返しが消えないようにする。
        rt.after(callWait + KAKARI_SOUND_SECONDS - 8 + 5.5, () => {
          if (rt.over || F.ending || F.step !== 4 || gone(F.oteUp)) return;
          if (!inabaGroupCall(rt, F.oteUp, 'tokiOrder', 1.2)) return;
          F.oteUpT = rt.t;
          rt.say('足軽', '大手の衆も来たぞ！　敵を挟んで攻めよ！', 3.5);
          rt.banner('本丸を挟み撃ち', '大手の衆と敵を挟め');
        });
      });
    }
    // 裏から破られた本丸の守りは浮き足立つ（三人衆の寝返りの後で、もともと士気が低い）
    for (const g of [...F.hata, F.tatsu]) if (!gone(g)) { g.order = 'hold'; g.aggro = 10; g.morale = Math.min(g.morale, 60); }
    this.guideHon(rt);
    k15Hon.install(rt, { HON, dress, officer, retreat: inabaRetreat });   // 15分の構成：三方からの登りと龍興の近習衆・龍興の退去
  },
  // 次に退ける守りを一組だけ指す。主殿の奥へ城主を追わせない。
  guideHon(rt) {
    const F = rt.flags, p = rt.player.u.pos;
    let target = null, nearest = Infinity, left = 0;
    // 町と同じく、近い守りから仲間と払う。八歩の余裕で印の行き来を防ぐ。
    for (const g of F.honGuards) if (!gone(g)) {
      // 11/8 critic60 五2：戦える兵の居ない組（逃げる者・奥へ入った者だけ）を「この敵」に指さない（空の枠を指した）
      const c = nearGuard(rt, g);
      if (!c) continue;
      left++;
      // 尾根の別の段や退却兵を含む中心でなく、印を付ける守兵の足場で比べる。
      // 12/03 クラウド bold-bell：入り乱れた本丸で印と一行が一秒ごとに馬廻→近習衆→旗本→本陣と替わった（act bot 686〜711秒）。
      //   今の相手は八秒は替えず、その後も二十歩より近い組が出た時だけ替える
      const d = Math.hypot(c.x - p.x, c.z - p.z) + Math.abs(c.y - p.y) * 4 - (g === F.honTarget ? (rt.t - (F.honTargetT || 0) < 8 ? 1e9 : 20) : 0);
      if (d < nearest) { target = g; nearest = d; }
    }
    if (!target) { F.honTarget = null; rt.unmark('honGuard'); return; }
    if (F.honTarget !== target) {
      F.honTarget = target; F.honTargetT = rt.t;
      rt.marker('honGuard', () => nearGuard(rt, target, true), target.name, { red: true, group: target });
    }
    this.nextObj(rt, F.carry ? '竹束を据え、仲間と守兵を追い払え'
      : `${target.name}を仲間と追い払え`);
    rt.objProgress('main', `守りは残り${left}組。城主を追わず、合図の火を目指せ`);
  },
  // 主殿への到達だけでは開城や城主の討死にしない。
  reachTatsu(rt) {
    const F = rt.flags;
    if (F.ending || F.step < 4) return;
    F.reachedTatsu = true;
    if (F.keep.lord) {
      const u = F.keep.lord, g = u.group;
      u.noTarget = true;
      g.order = 'move'; g.dest = { x: F.keep.spot.x, z: F.keep.spot.z - 1.5 };
      g.onArrive = (q) => { q.order = 'hold'; q.anchor = q.dest; };
    }
    rt.bark(F.sig ? '城主は追うな。小屋の印へ戻り、合図の火を付けよ'
      : '城主は追うな。仲間と印の守兵を追い払え');
  },
  // 竹束を担いでいる間は、先に押せる操作を主の札でも伝える。
  guideSig(rt) {
    const F = rt.flags, detour = inabaSignalDetour(rt);
    if (F.sigMoved) {
      this.nextObj(rt, F.carry ? '竹束を置き、本丸の柴の印へ進め' : '本丸の柴に火を付け、本陣へ知らせよ');
      rt.objProgress('main', F.carry ? '竹束を置いて手を空けよ' : '柴に火を付け、本陣へ知らせよ');
      return;
    }
    // 12/03 クラウド bold-bell：回り道かどうかで右上の一行が数秒ごとに「道の印へ…」と「本丸の小屋に…」を行き来した（act bot 732〜757秒）。
    //   一行は一つに決め、回り道の案内は下の進みの字と印の名で示す
    this.nextObj(rt, F.carry ? '竹束を置き、本丸の小屋の印へ進め' : '本丸の小屋に合図の火を放て');
    rt.objProgress('main', F.carry ? '竹束を置いたら、合図の火を付けよ'
      : detour ? '建物の外を回り、小屋に合図の火を付けよ'
      : '本丸の小屋に火を付け、本陣へ知らせよ');
  },
  // 旗本を退けたら、合図の火
  lightSig(rt) {
    const F = rt.flags;
    // 倒れ込み中は alive が残る。再開の前に火付けの目標へ進めない。
    const u = rt.player.u;
    if (!u.alive || u.hp <= 0 || u.dying || u.downed || rt.retryOpen || rt.over || F.ending) return;
    // 遅れて出る近習衆も退けてから火付けへ進む。先に火付けへ移ると、
    // 新手が目標に出ないまま火だけ押せなくなる。
    if (F.sig || F.step !== 4 || (F.k15Hon && !F.k15Hon.elite && !F.k15Hon.noElite)) return;   // 12/10 クラウドか おかしい所 245：近習衆が出ないまま待ち続けない（honmaru_seiei.js）
    const cleared = F.hata.every(gone) && gone(F.tatsu) && gone(F.keep.guard);
    if (!cleared && !sectionTaken(rt, F.honGuards, { keep: true })) return;
    // 負傷して戦えない残兵も含めて退く下知を確定する。
    // 制圧済みでも組の人数だけが残ると、火付けと勝ちの条件が食い違って止まる。
    for (const g of F.honGuards) if (g && !gone(g)) inabaRetreat(g);
    for (const n2 of ['本丸の旗本', '御殿から出た旗本', '二の丸から上がった斎藤勢']) rt.unmark(n2);
    rt.unmark('honGuard');
    const S = { x: HON.x + 8, y: rt.world.heightAt(HON.x + 8, HON.z + 9), z: HON.z + 9 };
    F.sig = S; F.sigT = rt.t;
    const approach = { x: S.x - 4, z: S.z };
    this.guideSig(rt);
    rt.say(officer(rt), F.carry ? 'まず竹束を置け。それから小屋に火を付けよ'
      : inabaSignalDetour(rt) ? '建物の外の道を回れ。小屋に火を付けるぞ'
      : '小屋の手前へ寄れ。火を付けて本陣へ知らせよ', 3);
    rt.marker('sig', approach, () => inabaSignalDetour(rt) ? '建物の外の道' : '小屋の火付け口', { h: 1.8, entrance: true, guideAlways: true, guideSymbol: 'fire', guideAnchor: { x: S.x, y: rt.world.heightAt(S.x, S.z) + 6, z: S.z }, guideDestination: () => inabaSignalApproach(rt) });
    rt.addInteract('sig', () => inabaSignalWorkPoint(rt, approach), '小屋に火をつける', () => this.win(rt), { r: 4, hold: 1.6, prio: 2 });
  },

  // 軍議の作戦（七曲り・東の尾根道・西の裏道）で、外の部隊を動かす。自分の筋（藤吉郎の手と搦手）はそのまま
  runStrategy(rt) {
    const F = rt.flags;
    if (F.stratRun) return;
    F.stratRun = true;
    const requested = window.__inabaStrategy || F.strategy;
    const s = F.strategy = STRATS[requested] ? requested : 'nanamagari';
    const pin = (b, x) => b.order({ id: 'move', to: { x, z: -30 } });
    // （本物が出るのを待って、道の下知を出し直す。軽い大軍だけの間に出した下知は、新しく出た本物の組へ届かない）
    rt.after(3, () => { for (const b of F.attackers) if (b._route && !b._wait && b._i > 0) { const p = b._route[b._i - 1]; b.order({ id: 'move', to: { x: p[0], z: p[1] } }); } });
    if (s === 'hyakumagari') {
      // 大手は鹿垣で構えて引き付け、佐久間・池田が東の尾根道を登って本丸の脇へ
      setRoute(F.sakuma, R_HYAKU, F); setRoute(F.ikeda, R_HYAKU, F);
      pin(F.oteYose1, -24); pin(F.oteYose2, 24);
      rt.after(5, () => rt.say('使番', '佐久間・池田は東の尾根へ。大手は敵を引き付けよ', 3.5));
    } else if (s === 'mizunote') {
      // 大勢を西の裏道へ。池田と美濃三人衆が藤吉郎の手の後ろから登る（大手は手薄になる）
      setRoute(F.ikeda, R_MIZU, F); setRoute(F.sannin, R_MIZU, F);
      pin(F.oteYose1, -24); pin(F.oteYose2, 24);
      rt.after(5, () => rt.say('稲葉良通', '藤吉郎に続き、西の裏道を登るぞ。わしらが後ろを固める', 3.5));
    } else {
      // 七曲り（遊びの既定）：大手の寄せ手が七曲りを押し上げ、大手の木戸の前で城兵を引き付ける
      setRoute(F.oteYose1, R_NANA, F); setRoute(F.oteYose2, R_NANA, F); setRoute(F.sakuma, R_NANA, F);
      rt.after(5, () => rt.say('使番', '森と坂井が七曲りを登る。木戸前で城兵を引き付けるぞ', 3.5));
    }
  },

  // 区域が落ちた（siege_zones の onFall）：知らせだけ。勝ち負けは筋（合図の火）と本丸で決める
  onZoneFall(rt, id) {
    const F = rt.flags;
    F.fell = F.fell || {};
    if (F.fell[id]) return;
    F.fell[id] = true;
    if (id === 'ote' && F.step < 4 && sightPoint(rt, OTE)) rt.say('使番', '大手の木戸を取ったぞ！　城兵は本丸へ退いた', 3);
    // 舟着きの占拠だけでは城主の退路全体を断ったと判断しない。
  },

  // 囲みの部隊と山の曲輪の備の押し合い（遠くの数の戦い）。一番乗りで待っている所・着いた所で、近い備と削り合う
  siegeClash(rt, dt) {
    const F = rt.flags;
    for (const a of F.attackers) {
      // 近くの戦いと本物の兵の損害は、槍・矢の当たりで決める。
      if (a.aliveNominal() <= 0 || !a._done || a.realCount() > 0 || Math.hypot(a.pos.x - rt.player.u.pos.x, a.pos.z - rt.player.u.pos.z) < 35) continue;
      for (const d of F.defenders) {
        if (d === F.honB || d.aliveNominal() <= 0 || d.realCount() > 0 || Math.hypot(d.pos.x - rt.player.u.pos.x, d.pos.z - rt.player.u.pos.z) < 35) continue;
        if (Math.hypot(a.pos.x - d.pos.x, a.pos.z - d.pos.z) < 14 && Math.abs(rt.world.heightAt(a.pos.x, a.pos.z) - rt.world.heightAt(d.pos.x, d.pos.z)) < 3 && !rt.army.wallBetween(a.pos, -1, d.pos, false)) clash(a, d, dt, 0.12);
      }
    }
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive || rt.player.u.hp <= 0 || rt.player.u.dying || rt.player.u.downed || rt.retryOpen || F.carry || F.step !== 4 || !F.sig || !F.hata.every(gone) || !gone(F.tatsu) || !gone(F.keep.guard)) return;
    F.ending = true; F.win = true; F.endT = rt.t;
    rt.setPhase('end');
    // 11/18 クラウドせ 続き8：終幕の後も「大手から上がった寄せ手」七人が attack のまま的も行き先も無く七曲り (17,-15) で一点に重なった（act bot 799秒）。
    //   火が上がったら、その場で並んで持ち場を守らせる
    if (F.oteUp && !gone(F.oteUp)) { const c = F.oteUp.center(); F.oteUp.order = 'hold'; F.oteUp.anchor = { x: c.x, z: c.z }; for (const u of F.oteUp.units) { u.target = null; u.moveTo = null; u.aiT = 0; } }
    // 終幕では退き口の更新を止めるため、集合へ移る前に古い下知を片付ける。
    rt.unmark('retreat'); rt.objRemove('retreat');
    F.retreatMarked = false; F.retreatCueHeld = false;
    rt.uninteract('sig'); rt.unmark('sig');
    // 達成後に退き口や竹束の古い下知を残し、次の働きがあるように見せない。
    rt.objRemove('carry');
    inabaSigFire(rt);   // K674：続きの段の初めに上げた時は二度目を灯さない
    rt.objDone('main');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: F.tsuke ? '七曲りから本丸に合図の火を放った' : '搦手から本丸に火を放った', pts: 20 }; }, '任務達成・本丸に合図の火');
    rt.unzone('ote'); rt.unmark('ote3');
    // 早く火を付けても、懸かり・退きの太鼓や直前の鬨に集合の二声を重ねない。
    // 太鼓は十秒、鬨は札で意味を伝える六秒と届くまでの間を空ける。
    // 待つのは合図と後日談だけで、火付けはその場で済ませる。
    // 火付けで終幕へ移ると、未実行の懸かれは取りやめになる。鳴った合図だけを待つ。
    const signalWait = Math.max(0, F.honHorn ? F.honCallT + KAKARI_SOUND_SECONDS - rt.t : 0,
      (F.honShoutT ?? -Infinity) + 6.5 - rt.t, (F.oteUpT ?? -Infinity) + 6.5 - rt.t,
      F.retreatSignalStep === 4 ? F.retreatSignalAt + (F.retreatByVoice ? 4 : 10) - rt.t : 0);
    // 吹き手が残っていなくても成り立つ任務を先に示す。法螺の説明は実際の呼び出し時に足す。
    rt.obj('signalHold', '仲間と持ち場を固め、合図の火を守れ', 'order', true);
    if (signalWait > 0) {
      rt.objProgress('signalHold', '先の合図と声が収まるまで、仲間と持ち場を守れ');
      rt.banner('合図の火が上がる', '本陣への知らせ。仲間と持ち場を守れ');
      rt.say('組頭', '火が上がったぞ！　仲間と持ち場を守れ！', 4);
    }
    const gather = () => {
      // 終幕は finish が勝敗を確定した後も続く。
      if (!F.win) return;
      if (!inabaGroupCall(rt, F.kino, 'sig_atsumare', 0.8)) {
        rt.banner('合図の火が上がる', '本陣への知らせ。仲間と持ち場を守れ');
        rt.objProgress('signalHold', '仲間と持ち場を固め、合図の火を守れ');
        rt.say('足軽', 'この火なら麓にも見えるぞ。持ち場を離れるな', 4);
        return;
      }
      F.gatherCalled = true;
      rt.objProgress('signalHold', '組をまとめ、持ち場を守れ');
      rt.banner('合図の火が上がる', '組をまとめ、持ち場を守れ');
      rt.say('組頭', '集まれ！　ここで仲間と持ち場を守れ！', 4);
    };
    if (signalWait > 0) rt.after(signalWait, gather); else gather();
    // 二声目は三秒後から鳴り、余韻と山道を伝わる遅れもある。
    // 集合の七秒間と届く間を空け、返す鬨の意味も六秒伝えてから後日談へ移す。
    // 11/6 fix61（kaito 三3「全部果たしたら、その場で締めて数秒で勝利」）：火から締めまで二十六秒あった。合図の後は八秒ほどで締める。
    // 先の太鼓が六秒以上残る時も、集合より先に返しの鬨を呼ばない。
    // 先に呼ぶと gatherCalled がまだ無く、麓の返事が丸ごと消えていた。
    const replyAt = signalWait + 2.5;
    rt.after(replyAt + 1.5, () => {
      // 公記の開城・舟による退去は局地戦の後日談。合図直後と同じ日には見せない。
      // 原文：https://note.com/senmi/n/n2d9649c5ce53
      blackCut(rt, () => {
        F.opened = true;
        if (K1211INA) k1211WinRout(rt);
        // 舟が出ても城内に龍興が残っていた。討取りを起こさず、既存の退場処理で居所から外す。
        // 乗船地点・移動経路は未詳なので、城から川への瞬間移動は見せない。
        if (F.keep.lord && !F.keep.lord.gone) rt.army.despawn(F.keep.lord);
        rt.banner('囲みの末、城が開く', '八月十五日、龍興は舟で長島へ退いた');
        F.departBoat?.();
      }, '八月十五日\n囲みの末、龍興は舟で長島へ');
    });
    // 龍興が逃げた知らせで終わる（次の戦の前ふりは置かない）
    rt.after(replyAt + 3.5, () => rt.say('使番', '龍興は川を舟で下り、長島へ逃げたぞ！', 3));
    // 合図の後も各備は持ち場を保つ。
    for (const b of F.attackers) b.order({ id: 'hold' });
    // 集合の二声の後、麓に残る味方の現在位置から返す。無人の大手口からは鳴らさない。
    rt.after(replyAt, () => {
      if (!F.win || !F.gatherCalled) return;
      if (!inabaGroupCall(rt, F.shiba, 'tokiOrder', 0.8)
        && !inabaGroupCall(rt, F.niwa, 'tokiOrder', 0.8)) return;
      rt.objProgress('signalHold', '組をまとめ、持ち場を守れ');
      rt.say(F.kinoU.alive ? officer(rt) : '組頭', '麓の味方も応えたぞ。合図は届いた！', 3);
    });
    // 15分の構成：開城の後の余韻（勝鬨・岐阜の一行）は inabayama/yoin.js。燃え落ちる城を三十秒ほど見せてから結果へ
    const endAt = k15Yoin.play(rt, { officer, shout: () => inabaGroupCall(rt, F.kino, 'tokiOrder', 1) || inabaGroupCall(rt, F.shiba, 'tokiOrder', 1) }, replyAt);
    rt.player.u.invuln = true;
    // 戦固有の終幕（開城・岐阜・箕作城への一行）を最後まで見せる。共通の追撃に替えて時計を消さない
    rt.finish({ scriptedEnd: true }, endAt);
  },

  update(rt, dt) {
    const F = rt.flags;
    if (K0101TF && !F.escort) rt.army?.playerTrail?.();   // 供を立てる所に使う本人の足跡（共通の口・一コマに hypot 一回）
    if (F.step >= 3 && !F.ending && rt.player.u.alive) inabaEscort(rt);
    // 崖や落石で先に倒れた時も、共通の救済待ちを挟まず重傷の決着へ渡す。
    // 倒れた後は会話・出撃・火付けの任務を進めない。やり直しの札と終幕は重ねない。
    if (!rt.player.u.alive || rt.player.u.hp <= 0) {
      if (F.torches) { F.torches.stop(); F.torches = null; }
      if (!rt.over && !rt.retryOpen && !F.ending) rt.playerDown();
      return;
    }
    inabaBackGlideTick(rt, dt);
    // 11/30 stall_kick 係（K659）：mem_budget 300 --mobile 描かず（記憶を返さない iPhone 見なし）で五秒ごとの本物の兵が開戦から 262〜317（上限 250 越え）。
    //   越えの元は本人の百m 外で持ち場に待つ備（信長の本陣二組・滝川・佐久間・大手の斎藤勢・龍興の本陣・本丸の旗本）と、着いた後に百四十m 先へ行く行軍の列十八人。
    //   高遠と同じ takatoMemCap を cap 250 で回す（携帯だけ・見えない所の待つ組の名の無い徒の兵と行軍の列だけ。名のある将・旗・斬り合い・前線は減らさない）
    // 11/30 クラウドか（K659・今の main で描かずの五秒ごと＝15・70・170・210秒に 251〜253、段3 に入ると 254〜274）：表の備の越えは上の tHard で止めた。
    //   段3 の筋書きの守り（七曲り・大手の木戸・退く斎藤勢 三十人余り）は立つ一瞬に越えるので、段2（町を焼く）の間だけ外しの目当てを 215 にして空きを先に作る（携帯だけ）
    //   外して空いた所へ表の取っておきの備がまた立たないよう、段2 から先は携帯だけ表の取っておきを立てない（諏訪原と同じ _fjPendT・本人は麓を離れて城へ登る）
    if (INABA_TOUCH && F.step >= 2) F._fjPendT = Math.max(F._fjPendT || 0, rt.t + 1);
    //   段0〜1.5 は三秒ごとの外しの間に立つ一瞬の一人越え（mem_budget 20秒 251）を避けるため目当てを 246 に
    try { takatoMemCap(rt, dt, { cap: F.step === 2 ? 215 : F.step >= 3 ? 250 : 246 }); } catch (e) { /* そのまま */ }
    if (F.step >= 1) F.SP?.tick(dt);
    INABA_FOOT.step = F.step || 0;
    // 11/18 クラウドせ（act bot 261〜351秒）：登りの段で待つ備の敵は畳まれる（reserveFold）が、放たれた味方の新手は麓 (35,57) で
    //   相手の居ないまま attack のまま九十秒立った。登り（段3）から先は、本人から四十五m 離れ画面に映らない味方の新手を麓に残った扱いで外す
    if (F.step >= 3 && !(F.allyFoldAt > rt.t)) {
      F.allyFoldAt = rt.t + 2; const me = rt.player.u.pos;
      for (const g of rt.army.groups || []) if (g && g.team === 0 && g.name === '味方の新手') for (const u of g.units)
        if (u.alive && !u.gone && !u.atk && !u.swing && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 45 && !sightScreenUnit(rt, u)) rt.army.despawn(u);
    }
    // 11/30 stall_kick 係（K659）：携帯で段3 の筋書きの守り（七曲り・大手の木戸・退く斎藤勢）が足されると本物が 274〜297（上限 250 越え）が六十秒続いた。
    //   登りの間は、麓に残った布陣の表の味方（五〜六人の小組で takatoMemCap の残す数に掛かる）の名の無い徒の兵を、四十五m 外で画面に映らない者から上限の内まで外す
    // 11/30 クラウドか（K659・段3 に入った五秒後に 254〜259）：段3 に入ったコマはすぐ外す（二秒待たない）。百m より遠い麓の味方は画面の端に小さく映っていても外す（takatoMemCap と同じ百m）
    if (INABA_TOUCH && F.step >= 3 && !F._allyCap3) { F._allyCap3 = true; F.allyCapAt = 0; }
    //   段0 の始めの一瞬の一人越え（10・20秒 251）も同じ手で外す（越えた時だけ動く）
    if (INABA_TOUCH && !(F.allyCapAt > rt.t)) {
      F.allyCapAt = rt.t + 0.25; const me = rt.player.u.pos;   // 11/30 クラウドか（K659）：段3 の守りが後から立った一瞬の越え（195秒 254・280秒 260）を待たずに外す（二秒→四分の一秒）
      // 11/30 クラウドか（K659）：運び手も本物の兵として数える（運び手の二〜三人の分だけ 251〜253 が続いた・mem_budget の数え方）
      let over = -250; for (const u of rt.army.units) if (u.alive && !u.gone) over++;
      if (over > 0) for (const g of rt.army.groups || []) {
        if (over <= 0) break;
        if (!g || g.team !== 0 || g.isPlayerSquad || !g.units) continue;
        for (const u of g.units) if (over > 0 && u.alive && !u.gone && !u.name && !u.isPlayer && !u.isSub && !u.mustLive && !u.mounted && !u.stdHeld && !u.isStandard && !u.keep && !u.atk && !u.swing
          && (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 100 || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 45 && !sightScreenUnit(rt, u))) { rt.army.despawn(u); over--; }
      }
    }
    // 11/15 クラウドか K302：切岸の帯の中の小さな足場（(8,33) など・四方一m が全て歩けない）に押し出された味方は、どの向きの一歩も
    //   切岸で塞がれ20秒以上立ち尽くした（act bot 251秒・278秒、信長の本陣と坂井の手）。八秒動かない時だけ、六m 内の開けた足場へ移す
    if ((F._trapT = (F._trapT || 0) - dt) <= 0) {
      F._trapT = 1;
      // 11/18 クラウドし：大手の寄せ手（森・坂井・佐久間）は R_NANA を登り切ると attack に替わり、41〜44m 先の敵へ七曲りの折れの間の切岸を
      //   真っすぐ登ろうとして (-13,10)・(-7,-39) で20秒動かなかった（act bot 318秒・坂井の手・11回）。八秒動かない兵は七曲りの道の上へ戻す（藤吉郎の手と同じ救い）
      //   備（mkB）は兵の配列を持たないので、同じ名の本物の組を拾う
      if (F.step >= 2) {
        const names = [F.oteYose1, F.oteYose2, F.sakuma].map((b) => b?.name).filter(Boolean);
        for (const g of rt.army.groups) if (g.team === 0 && Array.isArray(g.units) && names.includes(g.name)) { inabaUnstick(rt, g, R_NANA, { seenWait: 12 });
          // 11/18 クラウドエ五：森の手が鹿垣の東 (11,44) で、麓へ逃げる後続（行き先 (-6,68)）を的にしたまま20秒止まった（act bot 170秒・2回）。麓の道（SALLY_WAY）にも救いを足す
          if (F.step === 2) inabaUnstick(rt, g, SALLY_WAY, { seenWait: 12 }); }
        // 11/18 クラウドか：名のない味方の足軽が鹿垣の旗の東 (1,58) で、口の内の行き先 (-2,51) へ attack のまま20秒止まった（act bot 185秒・大手の段）。
        //   SALLY_WAY から二十歩離れていて上の救いに掛からない。鹿垣の帯（z 40〜70）で八秒（見えていれば十二秒）動かない者は、行き先へ三歩まで寄せる（塀ごしには寄せない）
        // 11/18 クラウドし：森の手の侍も鹿垣より下の大手の坂 (-20,22) で、行き先 (1,11) へ attack のまま20秒止まった（act bot 198秒）。
        //   道（R_NANA・SALLY_WAY）から三十歩より遠く上の救いに掛からない。大手の寄せ手も、鹿垣の帯から下の坂（z 14〜）まで同じく寄せる
        if (F.step === 2) for (const g of rt.army.groups) {
          if (g.team !== 0 || !Array.isArray(g.units)) continue;
          for (const u of g.units) {
            const mt = u.moveTo, p = u.pos;
            if (!u.alive || u.fleeing || u.isPlayer || u.woundOut || !mt || p.z < (names.includes(g.name) ? 14 : SHIKA_Z - 10) || p.z > SHIKA_Z + 20
              || u.target && u.target.alive && !u.target.fleeing && (!u.target.pos || Math.hypot(u.target.pos.x - p.x, u.target.pos.z - p.z) < 10)) { u._inaShk = null; continue; }
            const s = u._inaShk || (u._inaShk = { x: p.x, z: p.z, t: rt.t });
            if (Math.hypot(p.x - s.x, p.z - s.z) > 1.2) { s.x = p.x; s.z = p.z; s.t = rt.t; continue; }
            const d = Math.hypot(mt.x - p.x, mt.z - p.z);
            if (d < 2.6 || rt.t - s.t < (sightPoint(rt, p) ? 12 : 8)) continue;
            const k = Math.min(3, d - 1.5) / d, x = p.x + (mt.x - p.x) * k, z = p.z + (mt.z - p.z) * k;
            if (rt.world.walkable?.(x, z) === false || rt.army.wallBetween?.(p, -1, { x, y: rt.world.heightAt(x, z), z })) continue;
            inabaHop(rt, u, x, z); s.x = u.pos.x; s.z = u.pos.z; s.t = rt.t;
          }
        }
        // 11/18 クラウドエ五：名のない味方の侍（本陣の手の外の組）も七曲りの (9,-14) で行き先 (7,-64) へ20秒止まった（act bot 452秒・4回）。段3から、七曲りに居る味方の組すべてを救う
        if (F.step >= 3) for (const g of rt.army.groups) if (g.team === 0 && Array.isArray(g.units) && !names.includes(g.name) && g.units.some((u) => u.alive && u.pos.z < 8 && u.pos.z > -90)) inabaUnstick(rt, g, R_NANA, { seenWait: 12 });
      }
      // 11/15 クラウドせ K296：鹿垣から上（step 2〜）は山の斜面。崩れた城兵を道の外へ真っすぐ追うと切岸で止まる
      //   （act bot 205秒：信長の本陣の足軽が (34,34) から追い討ちの的 (13,49) へ20秒動かない）。味方は追い討ちせず斬り合いと道で進む
      if (F.step >= 2) for (const g of rt.army.groups) if (g.team === 0 && !g.noPursue) g.noPursue = true;
      // 11/16 クラウドす：町の段（step 1）でも、崩れた城兵が鹿垣より上の山へ逃げたら追わない
      //   （act bot 135秒：柴田・丹羽の足軽が (28,25) から山の上の追い討ちの的 (28,-10) へ20秒動かない・5回）。町の中の追い討ちは残す
      if (F.step === 1) for (const g of rt.army.groups) {
        const A = g._ai;
        if (g.team !== 0 || g.noPursue || !A || A.mode !== 'pursue') continue;
        const q = typeof A.goal === 'function' ? A.goal() : A.goal;
        if (q && q.z < SHIKA_Z - 10) g.noPursue = true;
      }
      const W = rt.world, ok = (x, z) => W.walkable?.(x, z) !== false;
      const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]];
      for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.isPlayer || u.team !== 0 || u.fleeing || u.naka || u.climb || u.perch) continue;
        const p = u.pos;
        // 11/16 クラウドし K302：帯の切岸の面そのもの（(8,33) 高さ8・傾き0.92・歩けない升）に立った火付けの足軽は、横の一歩が歩けるため救われず、
        //   行き先 (2,26) へも東の坂へも登れず20秒以上立った（act bot 236〜286秒 三回・k302_stuck 281秒）。足元が歩けない升なら、四方が塞がれていなくても移す。
        //   大手の段の崖（z 16〜20）の面も同じに見る
        if (p.x < -24 || p.x > 30 || p.z < 14 || p.z > 44) { u._inaTrap = null; continue; }
        const m = u._inaTrap || (u._inaTrap = { x: p.x, z: p.z, t: rt.t });
        if (Math.hypot(p.x - m.x, p.z - m.z) > 0.6) { m.x = p.x; m.z = p.z; m.t = rt.t; continue; }
        if (rt.t - m.t < 8 || ok(p.x, p.z) && DIR.some(([a, b]) => ok(p.x + a, p.z + b))) continue;
        let best = null;
        for (let r = 1; r <= 6 && !best; r += 0.5) for (let i = 0; i < 16; i++) {
          const an = i * Math.PI / 8, x = p.x + Math.sin(an) * r, z = p.z + Math.cos(an) * r;
          if (ok(x, z) && DIR.filter(([a, b]) => ok(x + a, z + b)).length >= 6) { best = { x, z }; break; }
        }
        if (!best) continue;
        p.x = best.x; p.z = best.z; p.y = W.heightAt(best.x, best.z);
        if (u.mv) u.mv.x = u.mv.z = 0; if (u.push) u.push.x = u.push.z = 0;
        m.x = p.x; m.z = p.z; m.t = rt.t;
      }
    }
    // 11/15 クラウドし（台帳 K294 稲葉山）：登りの段（step 3〜）で待つ備を畳んだ後も、麓の町に残った味方の新手が
    //   山の斜面の上の敵へ真っすぐ登ろうとして急な坂で20秒止まった（act bot：(9,31)→(4,37)・(7,33)→(6,6)・(-3,12)→(-1,-4)）。
    //   畳んだ後は、その場で麓を固める（近い敵とだけ斬り合う）
    if (F.step >= 3 && (F._resHoldT = (F._resHoldT || 0) - dt) <= 0) {
      F._resHoldT = 1;
      for (const g of rt.army.groups) {
        // 11/15 クラウドせ K296：信長の本陣の名で出た新手（gunbai の lord 名）も同じく麓で止まった（act bot 261秒 (8,33)→(1,25)・602秒 (8,24) に11人が重なる）。
        //   瑞龍寺山の本陣そのもの（z 140 の辺り）は外し、麓まで出てきた組だけ固める
        // 11/16 クラウドせ K296：道（_route）を持たない囲みの備の本物（池田恒興の手）も、麓の帯の西の端 (-19,39) から山の上の敵へ寄ろうとして
        //   切岸の3m手前で20秒止まった（act bot 251秒）。麓（z 8〜70・高さ20未満）に出た本物は同じく麓で固める
        // 11/16 クラウドさ：鹿垣の列へ入れた火付けの足軽も、搦手の段で麓 (4,17) から山の上 (10,2) へ寄ろうとして20秒止まった（act bot 312秒）。同じく麓で固める
        const footButai = g.butai && F.attackers?.includes(g.butai) && !g.butai._route && g.units.some((u) => u.alive && !u.gone && u.pos.z > 8 && u.pos.z < 70 && u.pos.y < 20);
        // 11/18 クラウドせ：木戸を抜けた後（入口曲輪の段）も、道を歩き終えた備の本物（佐久間信盛の手）が七曲りの折れ (-11,-49) から
        //   切岸の上の敵へ寄ろうとして、考えを省いた十二人が一点に重なった（act bot 602秒・37組）。七曲りの坂に残った本物はその場で道を固める
        const nanaButai = F.k15Nino && g.butai && F.attackers?.includes(g.butai) && !g.butai._route && g.units.some((u) => u.alive && !u.gone && u.pos.z > -58 && u.pos.z < 8);
        if (g.team !== 0 || gone(g) || !(footButai || nanaButai || g === F.torchG || g.name === '味方の新手' || g.name === '織田信長の本陣' && g.units.some((u) => u.alive && !u.gone && u.pos.z < 70))) continue;
        // 11/15 クラウドす：固めた後も共通の仕組みが号令を attack に戻し、組の真ん中（坂の上）へ登ろうとして (-13,38)→(0,16) で20秒止まった（act bot 27回）。
        //   号令が変わっていたら固め直す。持ち場は組の真ん中でなく、一番低い所に立つ兵の足元（坂を登らせず、上の者は下りて寄る）
        if (g._inaHeld && g.order === 'hold') continue;
        // 11/15 クラウドか K302：一番低い兵が崖の縁 (27,25) に立つと、持ち場の周りが歩けず12人が一点に重なった（act bot 406秒・45組）。
        //   周り（四m の八方）が歩ける兵の中で一番低い者を先に選ぶ
        let c = null, lo = Infinity, co = null, loO = Infinity;
        const W = rt.world, open = (x, z) => [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]].every(([a, b]) => W.walkable?.(x + a, z + b) !== false);
        for (const u of g.units) if (u.alive && !u.gone) { const h = W.heightAt(u.pos.x, u.pos.z); if (h < lo) { lo = h; c = u.pos; } if (h < loO && open(u.pos.x, u.pos.z)) { loO = h; co = u.pos; } }
        if (co) c = co;
        if (!c) continue;
        g._inaHeld = true; g.stay = false; g.noAI = true;   // 共通の『一緒に突っ込む』・『総がかり』・『助け』に引き出させない（比叡山の伏兵と同じ）
        // 11/15 クラウドす K324：固めの下知も段取りの下知として使番に回され（script_orders.js）、使番が着く前に毎秒 attack へ書き戻されて
        //   麓の新手24人が山の上の持ち場 (-22,8) を向いたまま20秒止まった（k302_stuck 237〜320秒・4回、書き戻し60秒で28回）。麓を固めるのはその場の頭の下知とする
        g.directOrders = true;
        g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.focus = null; g.path = null; g.onArrive = null;
        g.aggro = 8; g.seekRange = 8;
      }
    }
    // 11/14 K203：本人が90秒動かなければ、味方の足軽が火付けの家へ松明を回す（立つだけの流しで、火付けの段から先へ進まなかった）
    if (F.step === 1 && (rt.player.idleIn || 0) > 90 && (F._idleTorchT = (F._idleTorchT || 0) - dt) <= 0) {
      F._idleTorchT = 8;
      const h = F.houses.find((q) => (rt.G.lord ? q.mine : q.target) && !q.burnt);
      if (h) { if (!F.torchG || gone(F.torchG)) this.light(rt, h, false); else this.sendTorch(rt, h); }   // 松明の組が討たれて居ない時は、家に直に火が付く
    }
    // 生存の値が残る重傷中や、やり直しの札を開いている間も任務を止める。
    if (rt.retryOpen || rt.player.u.dying || rt.player.u.downed) return;
    depthTick(rt, dt);   // 15分の構成の段（inabayama/）
    // 11/11 クラウドし：段の札（dp）は update の中で立つので使番の運びに回り、使番が山の上まで届かず
    //   町の出口の段（約六十秒）と入口曲輪・中枢曲輪の段（約百七十秒）で任務の札が空のままだった。この戦の札はほかと同じくその場で出す
    { const pend = rt.orderObjectives?.get('dp'); if (pend && !pend.state) { rt.orderObjectives.delete('dp'); const n = rt.obj('dp', pend.text, pend.kind, true); n.progress = pend.progress; } }
    k15Hon.tick(rt);
    inabaItsuwa.tick(rt, dt, { HON });   // 12/10 クラウドか：本丸に居合わせた時だけ、藤吉郎が半兵衛の乗っ取りを語る（?k_hanbe=0 で前）
    // 11/17 クラウド kaito2 K365：合図の札が出てから、本丸の上 (-19,-104) で火付け口に届かず四百五十秒立って倒れた（act 1126秒）。
    //   札から九十秒で残りの守り（旗本・馬廻・居所の旗本）を退かせ、百四十秒たっても火が上がらなければ、仲間の手で小屋に火を付ける
    // 11/17 K365：木戸を抜いた後の入口曲輪の段で、act が木戸の下の角 (24,-45)（高さ六十・木戸の内より五歩低い）に百二十秒立ち、段が時切れで本丸へ進んで射られた。
    //   その段に入って四十秒、本人がまだ木戸の内より低く木戸の四十歩内なら、木戸の内の広場へ戻す
    if (F.k15Nino === 'on' && !F.ending && !rt.over) {
      F.ninoOnT ??= rt.t;
      const u = rt.player.u, p = u.pos, yIn = rt.world.heightAt(OTE_IN.x, OTE_IN.z);
      if (rt.t - F.ninoOnT > 40 && !F.ninoLift && u.alive && u.hp > 0 && !u.downed && !u.dying && p.y < yIn - 3 && Math.hypot(p.x - OTE.x, p.z - OTE.z) < 40) {
        F.ninoLift = true;
        if (K1211IN14) { let k0 = 0, bd = Infinity; OTE_WAY.forEach((w, i) => { const d = Math.hypot(w[0] - p.x, w[1] - p.z); if (d < bd) { bd = d; k0 = i; } }); F.ninoGlide = { pts: [...OTE_WAY.slice(k0), [OTE_IN.x, OTE_IN.z]], i: 0, t: rt.t }; }
        else { u.pos.x = OTE_IN.x; u.pos.z = OTE_IN.z; u.pos.y = yIn; u.mesh?.position.copy(u.pos); rt.player.blockedWalkT = 0; }
        rt.say(officer(rt), '木戸の内へ上がれ。曲輪はこの上じゃ', 3);
      }
      const G = F.ninoGlide;
      if (G) {
        const q = G.pts[G.i];
        if (!q || !u.alive || u.downed || u.dying || rt.t - G.t > 15) F.ninoGlide = null;
        else {
          const dx = q[0] - p.x, dz = q[1] - p.z, d = Math.hypot(dx, dz), k = Math.min(1, 4.5 * Math.min(dt, 0.1) / (d || 1));
          p.x += dx * k; p.z += dz * k; p.y = rt.world.heightAt(p.x, p.z); u.mesh?.position.copy(p);
          if (u.mv) u.mv.x = u.mv.z = 0;
          rt.player.blockedWalkT = 0;
          if (d < 0.4) G.i++;
        }
      }
    }
    // 11/18 クラウド kaito2 質（司令塔）：搦手の段で森可成の手が (-18,-27) から切岸の上 (-7,-46) の行き先へ直に登ろうと20秒ずつ止まった（act 556秒・6回）。
    //   木戸の段より前で、十秒で一歩も動かず、行き先との間を地形が塞ぐ味方は、七曲りの道の次の角を行き先にして歩かせる
    if (F.step >= 2 && !F.ending && !rt.over && rt.t >= (F.climbFixT || 0)) {
      F.climbFixT = rt.t + 2;
      const way = F.squadWay ||= [...NANA, [OTE_IN.x, OTE_IN.z]];
      for (const u of rt.army.units) {
        if (!u.alive || u.team !== 0 || u.isPlayer || u.isStruct || u.dying || u.downed || u.fleeing) continue;
        const g = u.group, to = u.moveTo || g?.dest || g?.anchor;
        // 11/19 クラウドせ：搦手の救いで七曲りの上 (-13,-49)（高さ五十五）へ上げられた森可成の手が、道の始めに残った備の行き先（麓 (11,2)・五十六歩先・高さ十七）へ
        //   切岸を直に下りようとして九人が一点に重なった（act bot 617秒・11組）。行き先が三十歩より低い時は七十歩まで救い、道を下りの向きに歩かせる
        const down = to && rt.world.heightAt(to.x, to.z) < u.pos.y - 30;
        if (!to || Math.hypot(to.x - u.pos.x, to.z - u.pos.z) < 5 || Math.hypot(to.x - u.pos.x, to.z - u.pos.z) > (down ? 70 : 40)) { u._cfx = null; continue; }
        const was = u._cfx;
        if (!was || Math.hypot(u.pos.x - was.x, u.pos.z - was.z) > 1) { u._cfx = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
        if (rt.t - was.t < 10) continue;
        const ty = rt.world.heightAt(to.x, to.z);
        if (!rt.army.terrainBlocks(u.pos, { x: to.x, y: ty, z: to.z })) { u._cfx = null; continue; }
        let k = nearestWay(rt, u.pos, way);
        if (Math.hypot(u.pos.x - way[k][0], u.pos.z - way[k][1]) < 4) k = down ? Math.max(0, k - 1) : Math.min(way.length - 1, k + 1);
        u.target = null; u.moveTo = { x: way[k][0], z: way[k][1] }; u.aiT = 0; u._cfx = { x: u.pos.x, z: u.pos.z, t: rt.t };
      }
    }
    // 11/18 クラウド kaito2 一枚表③：200秒の写真に「森可成 討死」の札（森可成の討死は元亀元年の宇佐山。稲葉山では生き延びる）。
    //   史実で生き延びる武将の決まり（invuln：本人の一撃だけ手傷まで通る）を森可成の実の将に付ける
    if (rt.t >= (F.moriInvT || 0)) {
      F.moriInvT = rt.t + 2;
      for (const u of F.oteYose1?.real?.units || []) if (u.alive && /森可成/.test(u.name || '')) u.invuln = true;
    }
    // 11/18 クラウド kaito2 見回り：木戸を抜けた後、本人の組（名なし）が七曲りの (-6,-38) に残り、上の曲輪の敵 (-28,-82) へ切岸を直に登ろうと
    //   二十秒ずつ止まった（act 518秒・5回）。本人が木戸の内より上にいる時、木戸の内より三歩以上低く本人から三十歩より遠い組の者は、
    //   二秒ごとに七曲りの次の角を行き先にして道を歩かせる（一息に上げると八十歩飛んで見えた）
    if (F.k15Nino && !F.ending && !rt.over && rt.t >= (F.squadLiftT || 0)) {
      F.squadLiftT = rt.t + 2;
      const pp = rt.player.u.pos, yIn = rt.world.heightAt(OTE_IN.x, OTE_IN.z);
      if (pp.y >= yIn - 3) {
        const way = F.squadWay ||= [...NANA, [OTE_IN.x, OTE_IN.z]];
        for (const g of rt.squadGroups || []) for (const s of g.units) {
          if (!s.alive || s.hp <= 0 || s.dying || s.downed || s.gone || s.woundOut || s.isPlayer) continue;
          if (s.pos.y > yIn - 3 || Math.hypot(s.pos.x - pp.x, s.pos.z - pp.z) < 30) continue;
          let k = nearestWay(rt, s.pos, way);
          if (Math.hypot(s.pos.x - way[k][0], s.pos.z - way[k][1]) < 4) k = Math.min(way.length - 1, k + 1);
          s.target = null; s.moveTo = { x: way[k][0], z: way[k][1] }; s.aiT = 0;
        }
      }
    }
    // 11/17 K365：本丸の段（step 4）で、下の大手の曲輪・木戸・物見の残りが、火付け口の移った大手の脇 (17,-80) で本人を囲んで倒した（侍の傷 136）。
    //   本丸の段の間は、下の曲輪の組（本丸の守りでない組）を二秒ごとに城の奥へ退かせる
    if (F.step === 4 && !F.ending && !rt.over && F.k652m !== 'on' && rt.t >= (F.lowerRetreatAt || 0)) {   // K674：続きの段の敵は退かせない
      F.lowerRetreatAt = rt.t + 2;
      for (const g of rt.army.groups) if (g.team !== rt.player.u.team && !gone(g) && (/大手|木戸|物見|七曲り|馬出し|井楼|尾根道/.test(g.name || '') || (() => { const c = g.center?.(); return c && Math.hypot(c.x - HON.x, c.z - HON.z) > 30; })()) && !(F.honGuards || []).includes(g) && g !== F.tatsu && g !== F.keep?.guard) inabaRetreat(g);   // 11/17 K365：名の合わない下の組（侍の組）も、本丸から三十歩より外なら退かせる（大手の脇で侍の傷139で倒れた）
    }
    if (F.step === 4 && F.sig && !F.ending && !rt.over) {
      F.sigSeenT ??= rt.t;   // 火付け口が移ると F.sigT が付け直されるので、最初に札が出た時から数える
      if (rt.t - F.sigSeenT > 90 && !F.sigClearForced) { F.sigClearForced = true; for (const g of [...(F.hata || []), F.tatsu, F.keep?.guard, ...(F.keep?.kin || [])]) if (g && !gone(g)) inabaRetreat(g); }
      if (rt.t - F.sigSeenT > 140) { if (!F.sigAllyFire) { F.sigAllyFire = true; rt.say(officer(rt), '小屋はわしの手の者が焼く。皆は持ち場を守れ！', 3); } F.carry = false; this.win(rt); }
    }
    // 10/30：「話す」を押せずに8分止まる事があった（指の遊び）。藤吉郎のそばに来たら、押さなくても話が始まる
    // 10/30 夕：時が経つだけでは始めない（立っているだけで段が進んだ）。本人が12歩の内へ寄った時だけ。
    if (F.step === 0 && !F.joinedKino && F.talkKino && rt.t > 6 && F.kinoU?.alive &&
        Math.hypot(F.kinoU.pos.x - rt.player.u.pos.x, F.kinoU.pos.z - rt.player.u.pos.z) < 12) F.talkKino();
    if (F.dayOneMarks && (F.step || 0) >= 2) { F.dayOneMarks.visible = false; F.dayOneMarks = null; }
    if (F.torches) {
      if (F.step === 1 && !F.ending && !rt.over && rt.player.u.alive) F.torches.update();
      else { F.torches.stop(); F.torches = null; }
    }
    // 旗から離れた時は任務と同じ矢印で戻り道を伝える。距離に余裕を持たせ、札を揺らさない。
    if (rt.t >= (F.regroupAt || 0)) {
      F.regroupAt = rt.t + 1;
      const p = rt.player.u.pos, q = F.kinoU.pos;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      // 旗へ戻すのは麓の守りだけ。家の火付けや本丸の任務から呼び戻さない。
      const wasRegroup = F.regroup;
      F.regroup = F.step === 2 && !inabaInsideHoldLine(rt) && d > (F.regroup ? 24 : 40);
      // 11/29 クラウドか（act bot --mobile 190秒★★：「藤吉郎の旗・鹿垣の内」の印に着いても、任務札も台詞も変わらず6秒）。
      //   旗へ戻ったら、藤吉郎が一声かけ、旗の脇まで来ていれば持ち場に着いた事にする（鹿垣の旗の印を二度歩かせない）
      if (wasRegroup && !F.regroup && F.step === 2 && !F.ending) {
        if (d < 10 && !F.holdArrived) { F.holdArrived = true; rt.unmark('holdFlag'); }
        if (rt.t - (F.holdSaidAt ?? -Infinity) >= 8) { F.holdSaidAt = rt.t; rt.say(officer(rt), '戻ったか。ここで仲間と並べ。坂へは追うな', 3); }
      }
      if (F.regroup && !F.sig && F.clearT === undefined && !F.ending && !F.regroupSaid) {
        F.regroupSaid = true;
        rt.bark('味方から離れた。藤吉郎の旗へ戻り、鹿垣の内で備えよ', true);
      }
    }
    // 崩れた隊の印は消す（古い印が「あちらじゃ」の行き先にならないように）
    for (let i = rt.markers.length - 1; i >= 0; i--) { const m = rt.markers[i]; if (m.group && gone(m.group)) rt.unmark(m.id); }
    // 固有の守兵・供も含めた実兵枠。部隊だけの枠に任せて二百五十人を越さない。
    if (rt.t >= (F.budgetAt || 0)) {
      F.budgetAt = rt.t + 1;
      let live = 0;
      for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.group?._fjR) live++;   // 11/19 係：布陣の表の持ち場で待つ塊は数えない（部隊の本物の枠は前と同じ）
      // 弱い端末（device_tier.js）は遠い備の本物を少し早めに止める。目の前の乱戦の兵は減らさない（稲生 1）。
      let room = Math.max(0, (TIER.weak ? 200 : 235) - live);
      for (const b of rt.butai || []) {
        if (b.noSwitch) continue;
        const have = b.realCount();
        const near = Math.hypot(b.pos.x - rt.player.u.pos.x, b.pos.z - rt.player.u.pos.z) < 35;
        const target = F.ending ? have : near ? (F.defenders.includes(b) ? (F.step === 3 && (b === F.koshiB || b === F.niB) ? 0 : 4) : Math.max(12, have)) : F.attackers.includes(b) ? (F.step >= 3 ? 4 : 0) : (b === F.oteB || b === F.hyakuB ? 4 : 0);
        b.maxReal = Math.min(target, have + room); room -= Math.max(0, b.maxReal - have);
        // 囲みの備は一万五千の内の一手。近くで本物になった数人が崩れて「崩れました」を重ねない
        if (b.real && F.attackers.includes(b)) b.real.noRout = true;
      }
    }
    butaiTick(rt, dt);
    if (F.step >= 3) tickRoutes(F.attackers, F, dt);
    // 11/18 クラウドせ：七曲りの急な折れは馬では回れない（藤吉郎と同じ）。七曲りを登る備の騎馬の侍（森可成の手）が登り口 (-15,25) で
    //   行き先へ20秒詰まった（act bot 657秒の回）。七曲りの道を持つ備の本物は、山裾（z 40 より上）へ入ったら馬を降りて徒立ちで登る
    if (F.step >= 3 && (F._nanaDisT = (F._nanaDisT || 0) - dt) <= 0) {
      F._nanaDisT = 1;
      for (const b of F.attackers || []) if (b?._route === R_NANA && b.real && !gone(b.real)) for (const u of b.real.units) if (u.alive && u.mounted && u.pos.z < 40) rt.army.setMounted(u, false);
      // 付け入りで七曲りを続く柴田の手の騎馬の侍も、登り口 (16,33) で詰まった（act bot 569秒の回）
      if (F.tsuke && F.shiba && !gone(F.shiba) && F.shiba.followColumnRoad) for (const u of F.shiba.units) if (u.alive && u.mounted && u.pos.z < 40) rt.army.setMounted(u, false);
    }
    // 11/18 クラウドせ（act bot 655秒・本丸の段）：道を登りきって攻めに移った森の手の本物4人が、木戸の内の脇 (-14,-64) から
    //   斜面の下の敵 (-11,-39) へ真っすぐ向かい20秒止まった（4回）。見えていない八秒動けない者は、七曲りの道の上へ戻す（木下・柴田と同じ手）
    //   （遠い間に keepMoveOrder で歩み寄りを止めると、持ち場の点へ歩いて東の場外 (220,-27) へ出た・act 308秒。止めは外した）
    if (F.step >= 3 && !(F.atkUnstickAt > rt.t)) {
      F.atkUnstickAt = rt.t + 1;
      // 11/18 クラウドせ：道を登る途中の本物も（森可成の手が七曲りの (9,-13) で、四十六歩先の塀の向こうの敵へ attack のまま20秒止まった・act bot 503秒）
      for (const b of F.attackers) if (b.real && (b._done || b._route)) inabaUnstick(rt, b.real, b._route || R_NANA, { seenWait: 12 });
    }
    if (rt.t >= (F.torchTickAt || 0)) { F.torchTickAt = rt.t + 0.5; this.torchTick(rt); }
    if (rt.over || F.ending || !rt.player.u.alive) return;
    if (F.SZ) F.SZ.tick(dt);
    if (F.keep && F.step >= 4) { F.keep.tick(); if (F.keep.lord) F.keep.lord.noTarget = true; }
    // 11/18 クラウドわ：act bot 530秒、龍興が段4の前に主殿の居所から十五歩前 (2,-109) へ押し出され、段4の初めの tick で居所 (2,-124) へ一息に戻った。
    //   段4の前も居所から動かさない（上がるまでの決まりは keep.tick と同じ。踏み込みの数えは段4から）
    else if (F.keep && !F.keep.reached && F.keep.lord?.alive) {
      const u = F.keep.lord, s = F.keep.spot;
      u.pos.x = s.x; u.pos.z = s.z; u.pos.y = s.y;
      if (u.vel) u.vel.x = u.vel.z = 0;
      if (u.mv) u.mv.x = u.mv.z = 0;
    }
    if (F.ending || rt.over) return;
    inabaRetreatTick(rt);
    if (!F.woundAdvice && rt.player.u.alive && rt.player.u.hp < rt.player.u.maxHp * 0.75) {
      F.woundAdvice = true;
      F.woundAdviceAt = rt.t;
    }
    if (F.woundAdvice && !F.deepWoundAdvice && rt.t - F.woundAdviceAt >= 8 && rt.player.u.hp < rt.player.u.maxHp * 0.4) {
      F.deepWoundAdvice = true;
    }
    // 層（Z0〜Z5）：自分が新しい層へ入ったら一度だけ知らせる（金華山を下から上へ登っている手応え）
    { const p = rt.player.u.pos, L = LAYERS.find((q) => q.test(p.x, p.z)); if (L && L.id !== F.layer) { F.layer = L.id; F.layerSeen[L.id] = true; } }
    if (F.DA) F.DA.tick(dt);
    if (F.K) F.K.tick(dt);
    F.clashSeconds = F.step >= 3 ? (F.clashSeconds || 0) + dt : 0;
    if (F.step >= 3 && F.clashSeconds >= 1) { this.siegeClash(rt, F.clashSeconds); F.clashSeconds = 0; }
    // 合図を放つか本人が倒れるまで続く。歩行時間だけで任務を失敗にしない。
    if (F.TA) F.TA.tick(dt);
    tickTabas(rt, dt);
    tabaInteractTick(rt, { allowPush: true, team: 0 });
    if (F.rocks) F.rocks.tick(dt);
    // 竹束を抱えている間は、重くて速く歩けない（前の足どりの六割に。castle-design 7-3）
    if (F.carry && F.carryPrev) {
      const u = rt.player.u;
      u.pos.x = F.carryPrev.x + (u.pos.x - F.carryPrev.x) * 0.6;
      u.pos.z = F.carryPrev.z + (u.pos.z - F.carryPrev.z) * 0.6;
      if (!u.naka) u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
      u.mesh.position.copy(u.pos);
    }
    if (F.carryPrev) { F.carryPrev.x = rt.player.u.pos.x; F.carryPrev.z = rt.player.u.pos.z; }
    if (F.step === 1) {
      if (F.lit < NEED && !rt.G.lord) {
        // 畳んだ案内と主の札で、先に必要な操作をそろえる。
        this.nextObj(rt, F.carry ? '竹束を据え、井口の町の家に火を掛けよ'
          : `井口の町の家${NEED}軒に火を放て`);
        rt.objProgress('main', F.carry ? `家 ${F.lit}／${NEED}・竹束を置き、手を空けよ`
          : `家 ${F.lit}／${NEED}・井口の町の家へ`);
      }
      if (F.lit < NEED && rt.G.lord && rt.t >= (F.torchGuideAt || 0)) {
        F.torchGuideAt = rt.t + 1;
        this.guideTorchGuard(rt);
      }
      if (rt.t > (F.mhT || 0)) { F.mhT = rt.t + 1; if (F.lit < NEED) this.markHouses(rt); }
      fireSpots(rt, dt);
      // 火を放ちに来ない時は、藤吉郎がやり方を言う（一度だけ）
      if (rt.t - F.stepT > 45 && F.lit < NEED && !F.burnCall) {
        F.burnCall = true;
        rt.say(officer(rt), rt.G.lord ? '家の脇の敵を払え。火付けの足軽を守れ'
          : F.carry ? '竹束を据え、井口の町の家に火を付けよ'
          : '井口の町で、まだ燃えぬ家に火を付けよ', 4);
      }
    }
    if (F.step === 2) {
      // 鹿垣の左右で戦っている間は集合へ戻さない。持ち場の外へ離れた時だけ印を戻す。
      if (F.holdArrived && F.holdPoint && !inabaInsideHoldLine(rt) && Math.hypot(rt.player.u.pos.x - F.holdPoint.x, rt.player.u.pos.z - F.holdPoint.z) > 18) {
        F.holdArrived = false;
        rt.marker('holdFlag', F.holdPoint, '鹿垣の旗', { h: 0, guideAlways: true, guideArea: 'wait', guideWaitRing: true, guideFlag: true, guideFlagFrame: true, guideRadius: 3, guideFlagMesh: () => F.kinoU.alive ? F.kinoFlag : null });
      }
      // 左右の仲間と並んだ時も到着。旗の真下まで戻らせず、守りの帯と判定をそろえる。
      // 到着は案内だけの区切り。敵の動きや戦の進みはそのまま。
      if (!F.holdArrived && inabaInsideHoldLine(rt)) {
        F.holdArrived = true; rt.unmark('holdFlag');
        // 持ち場を出入りしても、同じ呼びかけは八秒あける。
        if (rt.t - (F.holdSaidAt ?? -Infinity) >= 8) {
          F.holdSaidAt = rt.t;
          rt.say(officer(rt), 'ここで仲間と並べ。坂へ敵を追うな', 3);
        }
      }
      const qs = [F.ote, F.ote2, F.oteReserve].filter(Boolean);
      inabaSallyReveal(rt, F.ote); inabaSallyReveal(rt, F.ote2);
      if (F.ote2.sent && inabaSallyPlayerReady(rt)) inabaSallyReserve(rt, qs);
      // 先の勢が崩れた時は、札の待ち時間も実際の出発に合わせる。
      if (gone(F.ote) && !F.ote2.sent && !F.ote2Q) {
        F.ote2Q = true; F.ote2Due = Math.min(F.ote2Due, rt.t + 5);
        this.oteWarn(rt); rt.after(5, () => this.ote2(rt));
      }
      if (rt.t - F.stepT > 3) {
        // 12/11 クラウド jolly（kaito_play_1211 の19「任務の札と中身」）：右上の本文が着いたか・敵が動くまでの秒・新手の秒で替わり、232〜268秒に八回入れ替わった（bot）
        //   →本文は一つ（戻れ・竹束の時だけ替える）。着いたか・待つ秒は下の補足の行のまま（?k1211ina=0 で前）
        this.nextObj(rt, K1211INA ? (F.regroup ? '藤吉郎の旗へ戻れ。鹿垣の内で備えよ' : F.carry ? '竹束を据え、鹿垣の内で仲間と押し返せ' : SHIKA_TXT)
          : F.regroup ? '藤吉郎の旗へ戻れ。鹿垣の内で備えよ'
          : !F.holdArrived ? '鹿垣の旗へ。仲間と並んで敵を迎えよ'
          : inabaSallyWait(rt) || (F.carry ? '竹束を据え、鹿垣の内で仲間と押し返せ'
          : '鹿垣の内で、城の敵を仲間と押し返せ'));
        // まだ坂を下りていない新手も数え、全て倒したように見せない。
        const left = qs.reduce((n, q) => n + (gone(q) ? 0 : 1), 0);
        rt.objProgress('main', F.regroup ? '坂へ進まず、旗の印へ戻れ。仲間と並んで迎えよ' : inabaSallyWait(rt, true)
          || (F.ote2.sent ? `残る敵は${left}組。坂へ追わず、仲間と押し返せ`
          : `坂の上の新手も含め、残り${left}組。鹿垣の内で迎えよ`));
      }
      // 引きつけて一斉に放つ。麓の左右の鉄砲も同時に鳴る
      // 坂の待機位置も射程内。城兵が動く前に「引きつけた」と撃たせない。
      // 射線の確認は半秒に一度だけ。兵と座標は既存の物を使う。
      let volleyGun = null;
      if (!F.oteVolley && (F.oteCharging || F.ote2.sent) && rt.t >= (F.oteVolleyCheckAt || 0)) {
        F.oteVolleyCheckAt = rt.t + 0.5;
        volleyGun = inabaVolleyGun(rt, F.nGun, qs);
      }
      if (volleyGun) {
        F.oteVolley = true; F.nGun.fire = true; F.nGun.holdFire = false;
        F.oteVolleyUntil = rt.t + 6;
        rt.say('鉄砲頭', 'よし、今じゃ！　放て！', 2.5);
        // 下知の時点ではまだ構え中。発砲音は実際に筒先が火を吹いた時の共通の合成音に任せる。
        // 撃てた数と間隔から斉射・ばら撃ちをまとめるため、一挺だけでも四挺分を先鳴らししない。
        for (const C of F.footClash || []) C.volley('A');
        for (const q of qs) if (!gone(q)) q.morale = Math.max(0, q.morale - 15);
      }
      // 「放て」の下知も、鳴っている法螺・太鼓・鬨と一緒に伝える。
      const call = oteSignalText(rt, true);
      if (call) rt.objProgress('main', call + '鹿垣の内で仲間と迎えよ');
      // 坂の上に残って矢玉を放つだけの数人を、いつまでも追わせない。新手が下りて二十二秒か、残りが三人ずつ以下なら山へ退く（11/6 fix61：七十秒→二十二秒）
      // 11/8 critic60 九2：城兵が本人の前（十歩の内）まで来てから二十二秒。来ないうちに崩して②を果たした事にしない
      if (F.oteContactT == null && inabaSallyPlayerReady(rt) && inabaInsideHoldLine(rt) && rt.t >= (F.oteContactAt || 0)) {
        F.oteContactAt = rt.t + 0.5;
        const pp = rt.player.u.pos;
        // 平面で近いだけの上の段や、鹿垣の向こうの兵は、目前まで来た城兵に数えない。
        for (const q of qs) if (!gone(q) && q.units.some((u) => u.alive && u.hp > 0 && !u.dying && !u.gone
          && !u.fleeing && !u.noTarget && !u.woundOut && !u.downed && !u.rearWound && !u.evacuatedWound
          && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 10 && Math.abs(u.pos.y - pp.y) < 3
          && !rt.army.wallBetween(u.pos, -1, pp)
          && !rt.army.terrainBlocks(u.pos, pp))) { F.oteContactT = rt.t; break; }
      }
      // 来ない城兵は、鹿垣の本人の前へ押し出す（坂の上で印だけ立たせない）
      // 持ち場を離れた本人や倒れた本人へ追わせず、鹿垣で迎える時だけ寄せる。
      // 半秒ごとに既存の座標を直し、毎コマ座標を作り直さない。
      if (F.ote2.sent && F.oteContactT == null && rt.t - F.ote2T > 8
        && inabaSallyPlayerReady(rt) && inabaInsideHoldLine(rt) && rt.t >= (F.otePushAt || 0)) {
        F.otePushAt = rt.t + 0.5;
        // 道順の途中で詰まった組も寄せる。道順の組を除くと、城兵が来ないまま救済も働かなかった。
        for (const q of qs) if (!gone(q)) {
          // 下山中の道順を捨てると、鹿垣へ直進して切岸で止まる。
          // 道を外れた兵を戻し、坂を下り切ってから本人の前へ寄せる。
          if (q.order === 'path') {
            inabaUnstick(rt, q, SALLY_WAY);
            continue;
          }
          const c = q.center(q._centerProbe), end = SALLY_WAY[SALLY_WAY.length - 1];
          c.y = rt.world.heightAt(c.x, c.z);
          if (Math.abs(c.y - rt.world.heightAt(end[0], end[1])) >= 3) {
            march(q, SALLY_WAY.slice(nearestWay(rt, c, SALLY_WAY)), 'attack', 3.4);
            continue;
          }
          q.noAI = false; q.order = 'attack'; q.aggro = 30; q.seekRange = 60;
          q.anchor.x = rt.player.u.pos.x; q.anchor.z = rt.player.u.pos.z - 6;
        }
      }
      if (F.ote2.sent && !qs.every(gone) && F.oteContactT != null && (rt.t - F.oteContactT > 22 || qs.every((q) => gone(q) || q.count <= 3))) for (const q of qs) if (!gone(q)) { q.noRout = false; q.morale = 0; }
      // 公記の順序を保ち、翌日の鹿垣と三人衆の参着を済ませてから山へ進む。
      // 10/30：城兵が崩れても、本人が鹿垣の持ち場で仲間と並んでいなければ裏道の段へ進めない（味方だけで段が進まないように）
      // 1.7.1（11/9 二度目の通しで bot が坂へ追っては旗へ戻され、②に十三分）：②に入って四分たてば、残る城兵を崩し、
      //   本人が鹿垣の旗の四十歩内にいれば付け入りへ進める（初めての人も敵を追って坂へ出がち）
      const late2 = rt.t - F.stepT > 150;   // 11/10 指示書の時割（第一の守りの線は二分半）：240→150
      if (late2 && !F.ote2.sent && !F.ote2Q) { F.ote2Q = true; this.ote2(rt); }
      // 坂の道順で止まる先発は退き、麓の後続が代わって寄せる。
      // 五分待っただけで「目前まで来た」と見なして②を果たす処理にはしない。
      if (late2 && !F.oteFootReserve && F.oteContactT == null && !F.otePlayerFought
        && F.ote2.sent && inabaSallyPlayerReady(rt) && inabaInsideHoldLine(rt)) {
        F.oteFootReserve = true;
        for (const q of qs) if (!gone(q)) inabaRetreat(q);
        inabaSallyReserve(rt, qs);
      }
      // 長引いた時も、城兵が目前へ来る前や本人が倒れている間は、時計だけで退かせない。
      if (late2 && F.oteContactT != null && rt.t - F.oteContactT > 22 && inabaSallyPlayerReady(rt) && rt.t >= (F.late2RoutAt || 0)) { F.late2RoutAt = rt.t + 4; for (const q of qs) if (!gone(q)) { q.noRout = false; q.morale = 0; } }
      // 11/9 二巡（織田E）：気が零になっても坂の上で崩れず残り、②が九分続いた（流し）。四十秒たっても残れば、山へ逃げ上らせる
      // 遅れて城兵が着いた場合も、接敵から四十秒は迎え撃つ。段の時計だけで着いた瞬間に退かせない。（11/10 段の時計は 280→190）
      if (late2 && F.oteContactT != null && rt.t - F.oteContactT > 40 && rt.t - F.stepT > 190) for (const q of qs) if (!gone(q)) {
        inabaRetreat(q);
      }
      // 遠い残兵や味方だけが崩した城兵を、本人の迎撃には数えない。
      // 上の麓の後続と道順の救済で実兵を寄せ、目前への到着か本人の討ち取りを待つ。
      // 本人が討ち取った後に目前へ来ないまま残る城兵も、接敵と同じ時計で崩す（二十二秒で気を零・四十秒で山へ退く）
      if (late2 && F.otePlayerFought && F.oteContactT == null && F.ote2.sent) F.oteContactT = rt.t;
      const nearHold = late2 && F.oteContactT != null && F.holdPoint
        && Math.hypot(rt.player.u.pos.x - F.holdPoint.x, rt.player.u.pos.z - F.holdPoint.z) < 40
        && Math.abs(rt.player.u.pos.y - rt.world.heightAt(F.holdPoint.x, F.holdPoint.z)) < 3;
      // 残兵を退かせる判定には副作用がある。本人が持ち場にいない時や、
      // 城兵が目前へ来る前に呼ぶと、迎え撃たずに②を果たしてしまう。
      if ((F.sannin || rt.t - F.stepT > 330) && F.ote2.sent && inabaSallyPlayerReady(rt)
        && (inabaInsideHoldLine(rt) || rt.G.lord || nearHold)
        && (F.oteContactT != null || F.otePlayerFought)
        && (qs.every(gone) || sectionTaken(rt, qs, { retreat: inabaRetreat }))) {
        // 坂の城兵が崩れ、麓の左右の城兵も山へ逃げ上る
        if (!F.karaWaiting) {
          F.karaWaiting = true;
          rt.unmark('ote'); rt.unmark('ote2');
          for (const C of F.footClash || []) C.rout('B', { from: 0, minFight: 0 });
        }
        // 11/4 kaito：付け入りの型（docs/kaito_refs_1103 ref04〜07）。崩れた城兵が七曲りを逃げ上る背に、間を置かず付いて登る。
        rt.objDone('main');
        this.tsukeiri(rt);
      }
    }
    if (F.step === 4 && F.tsuke) { this.tsukeUpTick(rt); if (rt.player.u.pos.y < rt.world.heightAt(OTE.x, OTE.z) + 1) inabaPlayerBackToRoad(rt, TSUKE_ALL, 16); }
    // 11/18 クラウドエ五（act bot 577秒 (-5,-75) honmaru・2回）：本丸へ上がる段で四秒歩けない本人を、四十歩内の近い道の上へ戻す ／ 次の回 act bot 454秒 (-12,-39) の止まりを受け 6→4秒・30→40歩
    if (F.step === 4 && F.tsuke && (rt.player.blockedWalkT || 0) >= 4) inabaPlayerBackToRoad(rt, TSUKE_ALL, 40);
    // 11/15 クラウドす：入口曲輪の段で、曲輪の縁の守りを追って東の斜面 (21,-84)（高さ七十五）へ落ち、九歩上の道へ戻れず刻限まで止まった。三秒歩けなければ近い道へ戻す
    if (F.k15Nino === 'on' && F.tsuke && rt.player.u.pos.y < rt.world.heightAt(IRI.x, IRI.z) - 2) inabaPlayerBackToRoad(rt, TSUKE_ALL, 24);
    // 11/16 クラウドせ K296：入口曲輪・中枢曲輪の段（段3のまま tsukeTick が休む間）も、木下・柴田の手の詰まった者を道の先へ
    if (F.k15Nino === 'on' && F.tsuke && !(F.unstickAt > rt.t)) { F.unstickAt = rt.t + 1; for (const g of [F.kino, F.shiba]) inabaUnstick(rt, g, TSUKE_ALL, { forward: true, seenWait: 12 }); for (const g of rt.squadGroups || []) inabaUnstick(rt, g, TSUKE_ALL, { seenWait: 12 }); }
    // 11/18 クラウドせ 続き8：act の感想「もっと強い奴と斬り合いたい」。名のある守り（日根野弘就・長井道利）は出ていたが、本人の二十〜四十歩先の
    //   組の奥に立ったまま無傷で終わった（act bot 669秒 hp456 のまま）。本人が三十歩内・同じ段（高さの差四歩内）・塀の向こうでない時は、
    //   名のある守りが自ら本人へ寄る（九歩内で共通の一騎打ち army_duel.js が始まる）。退く組の将は寄らない
    // 11/18 クラウドせ 続き9：日根野弘就は大手の木戸の守りが崩れる（391秒）と一緒に背を向け、本人の四〜二十五歩の所を
    //   二百秒うろつくだけで一度も斬り合わなかった（act bot 642秒 hp456 のまま・名のある将 本人0）。名乗った将は退かない：
    //   組が崩れたら（退く下知も）、その将ひとりを崩れた組から出し、その場に踏みとどまる「〇〇の手」にする（毎コマ見る＝得物を捨てる前に）。
    //   この戦は寄っただけの一騎打ちを止めている（canDuel＝false）ので、踏みとどまった将が本人の九歩内・同じ段に来たら、
    //   その将の手だけ本人に向けて一騎打ち（army_duel.js の戦の定義の印＝focus・duelOpponent）を始める。六十秒か二十四歩離れたら解く
    if (!F.ending && !rt.over) {
      const P = rt.player.u;
      F.famU ||= {};
      for (const nm of ['日根野弘就', '長井道利']) {
        const H = F.famU[nm]?.alive && !F.famU[nm].gone ? F.famU[nm] : (F.famU[nm] = rt.army.units.find((u) => u.alive && !u.gone && u.name === nm && u.team !== P.team) || null);
        const og = H?.group;
        if (!H || !og) continue;
        const d = Math.hypot(H.pos.x - P.pos.x, H.pos.z - P.pos.z), same = Math.abs(H.pos.y - P.pos.y) <= 1.2;
        const near = d < 9 && same && P.alive && !P.downed && !rt.army.wallBetween(P.pos, P.team, H.pos);
        if (!og._inaStand && (og.routed || og.order === 'flee' || og.order === 'retreat' || H.fleeing || H.routIn !== undefined || (near && !rt.army.duel))) {
          const sg = rt.army.addGroup({ team: H.team, faction: 'saito', name: `${nm}の手`, anchor: { x: H.pos.x, z: H.pos.z }, facing: og.facing || 0, order: 'hold', aggro: 30, width: 1, morale: 100, formation: 'yari', fleeDir: { x: 0, z: -1 } });
          sg._inaStand = true; sg.noRout = true; sg.fixed = true;
          // 踏みとどまった日根野と百四十秒斬り合い、討ち切る前に本人が倒れた（act bot 599秒・日根野 hp456→204・本人 68→0）。
          //   崩れの中で手負いになった将として命を六割に、一太刀を六割に（斬り合いの手応えは残し、勝ち切れる強さに）
          sg.dmgMult = 0.6; H.hp = Math.min(H.hp, H.maxHp * 0.6);
          og.units.splice(og.units.indexOf(H), 1);
          if (og.leader === H) og.leader = null;
          H.group = sg; H.slot = 0; sg.units.push(H); sg.leader = H; sg.initial = 1;
          H.fleeing = false; H.routIn = undefined; H.fleeT = undefined; H.target = null; H.moveTo = null; H.aiT = 0; H.confused = 0;
          if (og.routed || og.order === 'flee' || og.order === 'retreat') rt.say(nm, nm === '日根野弘就' ? '退くな！　日根野はここを動かぬ。かかって参れ！' : '皆は退け。長井はここで食い止める！', 3);
        }
        const sg = H.group;
        if (!sg?._inaStand) continue;
        if (rt.army.duel?.foe === H) {
          if (rt.t - (sg._duelT ?? rt.t) > 60 || d > 24) { sg.focus = null; H.duelOpponent = false; sg._duelDone = true; }
        } else if (!rt.army.duel && near && !sg._duelDone && !H.woundOut) {
          sg.focus = P; H.duelOpponent = true; sg._duelT = rt.t;
        }
      }
    }
    if (!F.ending && !rt.over && !(F.famousSeekAt > rt.t)) {
      F.famousSeekAt = rt.t + 1;
      const P = rt.player.u;
      // 長井の付きの侍：見えていない間に、坂の下に残る者を一人ずつ長井の置き直し先の脇へ（見えている者は次の秒に見直す）
      if (F.inaEscort?.length) {
        const E = F.inaEscortTo, ey = rt.world.heightAt(E.x, E.z);
        F.inaEscort = F.inaEscort.filter((o, k) => {
          if (!o.alive || o.gone || o.fleeing || o.group?.routed) return false;
          if (Math.hypot(o.pos.x - E.x, o.pos.z - E.z) < 20 && Math.abs(o.pos.y - ey) < 6) return false;
          const a = k * 1.3, x = E.x - 2 - Math.cos(a) * 2.5, z = E.z + Math.sin(a) * 2.5;
          if (rt.world.walkable?.(x, z) === false || sightPoint(rt, o.pos) || sightPoint(rt, { x, y: rt.world.heightAt(x, z), z })) return true;
          o.warpedOnce = true; o.pos.x = x; o.pos.z = z; o.pos.y = rt.world.heightAt(x, z); o.mesh?.position.copy(o.pos);
          if (o.mv) o.mv.x = o.mv.z = 0;
          o.moveTo = null; o.target = null;
          return false;
        });
      }
      if (P.alive && !P.downed && !P.dying) for (const u of rt.army.units) {
        if (!u.alive || u.gone || u.fleeing || u.woundOut || u.team === P.team || u.type !== 'busho' || !/^(日根野弘就|長井道利)$/.test(u.name || '')) continue;
        if (!u.group || u.group.routed || u.group.order === 'retreat' || u.group.retreating || rt.army.duel?.foe === u) continue;
        // 名のある将の付け足し（battle.js placeFamous）は組の並びの奥に生まれ、長井道利が本丸の崖の上 (-1,-111)（曲輪より五十歩高い）に立ち降りられなかった。
        //   一度だけ、組の中で中枢曲輪の通路に一番近い仲間の脇へ置き直す
        if (!u._inaPlaced) {
          u._inaPlaced = true;
          let m = null, md = Infinity;
          for (const o of u.group.units) if (o !== u && o.alive && !o.gone) { const q = Math.hypot(o.pos.x - NINO_GATE.x, o.pos.z - NINO_GATE.z) + Math.abs(o.pos.y - rt.world.heightAt(NINO_GATE.x, NINO_GATE.z)) * 2; if (q < md) { md = q; m = o; } }
          const myQ = Math.hypot(u.pos.x - NINO_GATE.x, u.pos.z - NINO_GATE.z) + Math.abs(u.pos.y - rt.world.heightAt(NINO_GATE.x, NINO_GATE.z)) * 2;
          const tx = md < 12 ? m.pos.x + 1 : NINO_GATE.x - 4, tz = md < 12 ? m.pos.z : NINO_GATE.z;   // 仲間も奥にいれば中枢曲輪の通路そのものへ
          // 11/18 クラウドわ：act bot 530秒、長井が搦手の道 (-55,-56) から中枢曲輪 (-14,-94) へ四十歩を本人の目の前で飛んだ。
          //   置き直しは今も行き先も見えていない時だけ（見えていれば次の秒に見直す。三十秒待っても見えたままなら置き直さない）
          const seen = sightPoint(rt, u.pos) || sightPoint(rt, { x: tx, y: rt.world.heightAt(tx, tz), z: tz });
          if (seen && !(u._inaPlaceT0 < rt.t - 30)) { u._inaPlaceT0 ??= rt.t; u._inaPlaced = false; }
          else if (!seen && u.name === '長井道利' && myQ > Math.min(md, 12) + 6 && rt.world.walkable?.(tx, tz) !== false) {
            u.warpedOnce = true;
            u.pos.x = tx; u.pos.z = tz; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.mesh?.position.copy(u.pos);
            if (u.mv) u.mv.x = u.mv.z = 0;
            // 12/05 クラウドわ：長井と一緒に本人の近く（七曲りの上の坂 (16,-45)・高さ60）に生まれた付きの侍五人は置き直さず、
            //   中枢曲輪（高さ99）まで登れないまま段が刻限160秒まで延びた（act bot --mobile 523→683秒・戦の長さ894秒）。付きも長井の脇へ連れて行く
            F.inaEscort = u.group.units.filter((o) => o !== u && o.alive && o.type === 'samurai' && Math.abs((o._bornT ?? -99) - (u._bornT ?? 0)) < 1.5);
            F.inaEscortTo = { x: tx, z: tz };
          }
        }
        const d =Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
        const dy = u.pos.y - P.pos.y;
        if (d > 30 || (d < 3 && Math.abs(dy) <= 1.5) || Math.abs(dy) > 10 || rt.army.wallBetween(u.pos, -1, P.pos, false)) continue;
        // 11/18 クラウドせ 続き9：長井道利が中枢曲輪の一段上の縁 (-21,-109)（本人より七〜八歩高い）に立ち、本人の九歩先で六十秒
        //   見下ろしたまま降りなかった（act bot 642秒）。高さの差が一歩半〜十歩で十六歩内なら、一秒に二歩ずつ斜面を本人の方へ降りる（登る）。
        //   日根野も踏みとどまった後、本人の三歩先・三歩下の斜面で百三十秒、互いの刃が届かないまま向き合った（act bot 705秒）
        if (Math.abs(dy) > 1.5) {
          if (d > 16) continue;
          const k = Math.max(0, Math.min(2, d - 1.2)) / d, x = u.pos.x + (P.pos.x - u.pos.x) * k, z = u.pos.z + (P.pos.z - u.pos.z) * k;
          if (rt.world.walkable?.(x, z) === false) continue;
          u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos);
          if (u.mv) u.mv.x = u.mv.z = 0;
        }
        u.target = P; u.moveTo = { x: P.pos.x, z: P.pos.z }; u.aiT = 0.8;
      }
    }
    // 11/18 クラウドせ 続き8：曲輪の段で坂井政尚の手の足軽が西の斜面 (-38,-47) から搦手の道の折れ (-28,-59) へ寄れず、
    //   塀の向こうの中の曲輪の新手を的に20秒止まった（act bot 582秒）。囲みの備の本物も、八秒動けなければ搦手の道へ戻す
    if (F.k15Nino === 'on' && !(F.ninoKaraAt > rt.t)) { F.ninoKaraAt = rt.t + 1; for (const b of F.attackers || []) if (b?.real && !b.real._inaHeld) inabaUnstick(rt, b.real, KARA_TRAIL, { seenWait: 12 }); }   // 七曲りで固めた備（_inaHeld）は動かさない（固めた十二人を道の点へ寄せて重ねた・act bot 562秒）
    // 11/18 クラウドせ 続き8：中の曲輪の新手の足軽が、西の搦手の裏道を登る佐久間の手を的に塀の外へ回り込み、西の外 (-108,-93) で
    //   塀の向こうを睨んで二十秒止まった（act bot 611秒）。曲輪の段の間は、中の曲輪・中枢曲輪・入口曲輪の守りを西の塀の外（x -48 より西）へ
    //   出さず、出た者は的を捨てて中枢曲輪の通路へ戻す（逃げる者は除く。本人を追って木戸の側へ下りる者は今のまま）
    if (F.k15Nino === 'on' && !(F.ninoLeashAt > rt.t)) {
      F.ninoLeashAt = rt.t + 1;
      for (const g of rt.army.groups) {
        if (g.team === rt.player.u.team || gone(g) || !LOWER_KURUWA.test(g.name || '')) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.dying || u.downed) continue;
          const T = u.target; const wallStuck = T && T.pos && !T.dead && Math.hypot(T.pos.x - u.pos.x, T.pos.z - u.pos.z) > 14 && rt.army.wallBetween(u.pos, -1, T.pos, false);   // 11/18 エ五：塀の向こうの的を睨んで二十秒止まった（act bot 620秒 (-44,-129)・653秒 (-42,-111)）
          if (u.pos.x > -48 && !wallStuck) continue;
          u.target = null; u.moveTo = { x: NINO_GATE.x - 6 + (u.slot % 5) * 3, z: NINO_GATE.z + Math.floor((u.slot % 15) / 5) * 2.5 }; u.aiT = 0;
        }
        // 11/18 クラウドわ：入口曲輪の守りの足軽が東の斜面 (38,-85) へ押し出され、木戸の内 (8,-72) へ戻れず20秒止まった（act bot 444秒・594秒の回）。
        //   八秒動けなければ入口曲輪の中（出所の並び）へ戻す（見えている間は五歩ずつ）
        if (/入口曲輪/.test(g.name || '')) inabaUnstick(rt, g, NINO_KURUWA_WAY, { seenWait: 12 });
        // 11/18 夜50-02 続き3：中の曲輪の新手の侍が南の外 (-23,-111) で、塀ごしの本人を的に行き先 (-13,-91) へ寄れず20秒止まった（act bot 575秒）。八秒動けなければ門の道へ戻す
        // 11/18 クラウドか：中枢曲輪の守りの侍も同じ南の外 (-15,-109) で、塀ごしの的（三十二歩）を睨んで行き先 (-12,-109) へ寄れず20秒止まった（act bot 559秒）。同じ道で門へ戻す
        else if (/中の曲輪の新手|中枢曲輪の守り/.test(g.name || '')) inabaUnstick(rt, g, NINO_SOUTH_WAY, { seenWait: 12, toEnd: true });
      }
    }
    // 11/18 夜50-02：入口曲輪の守りの足軽が東の切岸の上 (38,-85) へ出て、塀ごしの的へも行き先 (7,-80) へも降りられず二十秒止まった（act bot 440・444秒・二回）。
    //   段3から先、東（x 28 より東・z -70 より奥）へ出た曲輪の守りは的を捨てて入口曲輪の内へ。見えない所なら置き直し、見えている者は歩かせる
    if ((F.step || 0) >= 3 && !(F.iriEastAt > rt.t)) {
      F.iriEastAt = rt.t + 1;
      for (const g of rt.army.groups) {
        if (g.team === rt.player.u.team || gone(g) || !LOWER_KURUWA.test(g.name || '')) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.dying || u.downed || !(u.pos.x > 28 && u.pos.z < -70)) continue;
          const x = IRI.x + 6 + (u.slot % 4) * 2.5, z = IRI.z + 3 - Math.floor((u.slot % 8) / 4) * 2.5;
          u.target = null; u.aiT = 0;
          if (!sightPoint(rt, u.pos) && !sightPoint(rt, { x, y: rt.world.heightAt(x, z), z })) {
            u.warpedOnce = true; u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos);
            if (u.mv) u.mv.x = u.mv.z = 0; u.moveTo = null;
          } else u.moveTo = { x, z };
        }
      }
    }
    // 11/18 夜50-02：入口曲輪の守りの足軽が東の切岸の上 (38,-85) へ出て、塀ごしの的へも行き先 (7,-80) へも降りられず二十秒止まった（act bot 440・444秒・二回）。
    //   段3から先、東（x 28 より東・z -70 より奥）へ出た曲輪の守りは的を捨てて入口曲輪の内へ。見えない所なら置き直し、見えている者は歩かせる
    if ((F.step || 0) >= 3 && !(F.iriEastAt > rt.t)) {
      F.iriEastAt = rt.t + 1;
      for (const g of rt.army.groups) {
        if (g.team === rt.player.u.team || gone(g) || !LOWER_KURUWA.test(g.name || '')) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.dying || u.downed || !(u.pos.x > 28 && u.pos.z < -70)) continue;
          const x = IRI.x + 6 + (u.slot % 4) * 2.5, z = IRI.z + 3 - Math.floor((u.slot % 8) / 4) * 2.5;
          u.target = null; u.aiT = 0;
          if (!sightPoint(rt, u.pos) && !sightPoint(rt, { x, y: rt.world.heightAt(x, z), z })) {
            u.warpedOnce = true; u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos);
            if (u.mv) u.mv.x = u.mv.z = 0; u.moveTo = null;
          } else u.moveTo = { x, z };
        }
      }
    }
    // 11/19 クラウドわ：act bot（搦手の道・620秒）で中枢曲輪の守りの足軽が本人の3.5m 内で attack のまま六秒何もしなかった。
    //   曲輪の守り（入口・中枢・中の曲輪）の手の空いた者は、塀や崖を挟まない本人が四m 内に来れば、一秒ごとに二人まで本人へ向き直る
    if (!(F.kuruwaFaceAt > rt.t) && rt.player.u.alive && !rt.player.u.noTarget) {
      F.kuruwaFaceAt = rt.t + 1;
      const P = rt.player.u; let n = 0;
      for (const g of rt.army.groups) {
        if (n >= 2) break;
        if (g.team === P.team || gone(g) || g.routed || g.order === 'hold' || g.order === 'flee' || !LOWER_KURUWA.test(g.name || '')) continue;
        for (const u of g.units) {
          if (n >= 2) break;
          if (!u.alive || u.gone || u.fleeing || u.dying || u.downed || u.noTarget || u.target || u.atk) continue;
          if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 4 || Math.abs(u.pos.y - P.pos.y) > 3) continue;
          if (rt.army.wallBetween(u.pos, -1, P.pos, (u.wpnKind || u.lookWeapon) === 'spear') || rt.army.terrainBlocks(u.pos, P.pos)) continue;
          u.target = P; u.aiT = 0; n++;
        }
      }
    }
    // 11/18 夜50-02：入口曲輪の守りの足軽が東の切岸の上 (38,-85) へ出て、塀ごしの的へも行き先 (7,-80) へも降りられず二十秒止まった（act bot 440・444秒・二回）。
    //   段3から先、東（x 28 より東・z -70 より奥）へ出た曲輪の守りは的を捨てて入口曲輪の内へ。見えない所なら置き直し、見えている者は歩かせる
    if ((F.step || 0) >= 3 && !(F.iriEastAt > rt.t)) {
      F.iriEastAt = rt.t + 1;
      for (const g of rt.army.groups) {
        if (g.team === rt.player.u.team || gone(g) || !LOWER_KURUWA.test(g.name || '')) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.dying || u.downed || !(u.pos.x > 28 && u.pos.z < -70)) continue;
          const x = IRI.x + 6 + (u.slot % 4) * 2.5, z = IRI.z + 3 - Math.floor((u.slot % 8) / 4) * 2.5;
          u.target = null; u.aiT = 0;
          if (!sightPoint(rt, u.pos) && !sightPoint(rt, { x, y: rt.world.heightAt(x, z), z })) {
            u.warpedOnce = true; u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos);
            if (u.mv) u.mv.x = u.mv.z = 0; u.moveTo = null;
          } else u.moveTo = { x, z };
        }
      }
    }
    // 11/18 夜50-02：入口曲輪の守りの足軽が東の切岸の上 (38,-85) へ出て、塀ごしの的へも行き先 (7,-80) へも降りられず二十秒止まった（act bot 440・444秒・二回）。
    //   段3から先、東（x 28 より東・z -70 より奥）へ出た曲輪の守りは的を捨てて入口曲輪の内へ。見えない所なら置き直し、見えている者は歩かせる
    if ((F.step || 0) >= 3 && !(F.iriEastAt > rt.t)) {
      F.iriEastAt = rt.t + 1;
      for (const g of rt.army.groups) {
        if (g.team === rt.player.u.team || gone(g) || !LOWER_KURUWA.test(g.name || '')) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.dying || u.downed || !(u.pos.x > 28 && u.pos.z < -70)) continue;
          const x = IRI.x + 6 + (u.slot % 4) * 2.5, z = IRI.z + 3 - Math.floor((u.slot % 8) / 4) * 2.5;
          u.target = null; u.aiT = 0;
          if (!sightPoint(rt, u.pos) && !sightPoint(rt, { x, y: rt.world.heightAt(x, z), z })) {
            u.warpedOnce = true; u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos);
            if (u.mv) u.mv.x = u.mv.z = 0; u.moveTo = null;
          } else u.moveTo = { x, z };
        }
      }
    }
    // 11/18 夜50-02：入口曲輪の守りの足軽が東の切岸の上 (38,-85) へ出て、塀ごしの的へも行き先 (7,-80) へも降りられず二十秒止まった（act bot 440・444秒・二回）。
    //   段3から先、東（x 28 より東・z -70 より奥）へ出た曲輪の守りは的を捨てて入口曲輪の内へ。見えない所なら置き直し、見えている者は歩かせる
    if ((F.step || 0) >= 3 && !(F.iriEastAt > rt.t)) {
      F.iriEastAt = rt.t + 1;
      for (const g of rt.army.groups) {
        if (g.team === rt.player.u.team || gone(g) || !LOWER_KURUWA.test(g.name || '')) continue;
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.dying || u.downed || !(u.pos.x > 28 && u.pos.z < -70)) continue;
          const x = IRI.x + 6 + (u.slot % 4) * 2.5, z = IRI.z + 3 - Math.floor((u.slot % 8) / 4) * 2.5;
          u.target = null; u.aiT = 0;
          if (!sightPoint(rt, u.pos) && !sightPoint(rt, { x, y: rt.world.heightAt(x, z), z })) {
            u.warpedOnce = true; u.pos.x = x; u.pos.z = z; u.pos.y = rt.world.heightAt(x, z); u.mesh?.position.copy(u.pos);
            if (u.mv) u.mv.x = u.mv.z = 0; u.moveTo = null;
          } else u.moveTo = { x, z };
        }
      }
    }
    // 11/18 クラウドせ：入口曲輪・中枢曲輪の段は、段の仕組み（b_depth）が味方の隊の行き先を段の場所の脇 (-4,-88) へ直に替え（attack）、
    //   藤吉郎の手が木戸の外 (15,-59)・西の斜面 (-37,-47) から塀ごしに真っすぐ寄って重なり止まった。行き先が替わったら、
    //   居る所に近い折れから道（TSUKE_ALL）を通って、行き先に近い折れまで列で上げる（着けば attack に戻る）
    if (F.k15Nino === 'on' && F.tsuke && !(F.ninoRoadAt > rt.t)) {
      F.ninoRoadAt = rt.t + 1;
      for (const g of [F.kino, F.shiba, F.niwa]) {
        if (!g || gone(g) || g.order !== 'attack' || !g.anchor) continue;
        const a = g.anchor;
        if (g._ninoGoal && Math.hypot(g._ninoGoal.x - a.x, g._ninoGoal.z - a.z) < 1) continue;
        g._ninoGoal = { x: a.x, z: a.z };
        const lead = g === F.kino && F.kinoU?.alive ? F.kinoU : g.units.find((u) => u.alive && !u.fleeing && !u.gone);
        if (!lead || Math.hypot(lead.pos.x - a.x, lead.pos.z - a.z) < 10) continue;
        const i0 = nearestWay(rt, lead.pos, TSUKE_ALL), i1 = nearestWay(rt, { x: a.x, y: rt.world.heightAt(a.x, a.z), z: a.z }, TSUKE_ALL);
        if (i1 <= i0) continue;
        march(g, [...TSUKE_ALL.slice(i0, i1 + 1), [a.x, a.z]], 'attack', 3.6);
        g.followColumnRoad = true;
      }
    }
    // 11/18 クラウドせ：本丸の段で「大手から上がった寄せ手」が搦手の水手道の下 (-44,-129) へ追い下り、道 (-35,-120) へ戻れず20秒止まり、7人が一点に重なった
    //   （act bot 581〜663秒）。八秒動かない者は水手道（搦手の上の段）から本丸の口への道の上へ戻す
    if (F.step === 4 && F.oteUp && !(F.oteUpStkAt > rt.t)) { F.oteUpStkAt = rt.t + 1; inabaUnstick(rt, F.oteUp, [...KARA.slice(2, 5), ...HON_IN], { seenWait: 12 }); }
    // 11/17 ヒ三：寄せ手が七人とも一点 (-1,-48)・(-27,-89) に重なり止まった（act bot・戦略家 bot 738秒・774秒）。二秒ごとに、先の兵と半メートル以内の者を輪の形にずらす
    if (F.step === 4 && F.oteUp && !gone(F.oteUp) && !(F.oteUpSpreadAt > rt.t)) {
      F.oteUpSpreadAt = rt.t + 2;
      const us = F.oteUp.units.filter((u) => u.alive && !u.gone && !u.dying && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed && !u.woundOut);
      for (let i = 1; i < us.length; i++) {
        let hit = 0;
        for (let j = 0; j < i; j++) if (Math.hypot(us[i].pos.x - us[j].pos.x, us[i].pos.z - us[j].pos.z) < 0.5) hit++;
        if (!hit) continue;
        const ang = i * 2.4, rad = 0.9 + 0.35 * Math.sqrt(i), x = us[i].pos.x + Math.cos(ang) * rad, z = us[i].pos.z + Math.sin(ang) * rad;
        if (rt.world.heightAt(x, z) - us[i].pos.y > 1.2) continue;   // 崖の上へは動かさない
        inabaHop(rt, us[i], x, z);
      }
    }
    // 11/19 ヒ三：中の曲輪の新手が七人 (-43,-111) に重なり止まった（act bot 673秒）。同じ輪のずらしを敵の新手にも二秒ごとに
    if (F.step === 4 && !(F.nakaSpreadAt > rt.t)) {
      F.nakaSpreadAt = rt.t + 2;
      for (const g of rt.army.groups) {
        if (g.team === rt.player.u.team || gone(g) || !/中の曲輪の新手/.test(g.name || '')) continue;
        const us = g.units.filter((u) => u.alive && !u.gone && !u.dying && !u.mounted && !u.fleeing && !u.downed && !u.woundOut);
        for (let i = 1; i < us.length; i++) {
          let hit = 0;
          for (let j = 0; j < i; j++) if (Math.hypot(us[i].pos.x - us[j].pos.x, us[i].pos.z - us[j].pos.z) < 0.5) hit++;
          if (!hit) continue;
          const ang = i * 2.4, rad = 0.9 + 0.35 * Math.sqrt(i), x = us[i].pos.x + Math.cos(ang) * rad, z = us[i].pos.z + Math.sin(ang) * rad;
          if (rt.world.heightAt(x, z) - us[i].pos.y > 1.2) continue;
          inabaHop(rt, us[i], x, z);
        }
      }
    }
    if (F.k15Nino === 'on') inabaIriHelp(rt);
    if (F.step === 3 && F.tsuke) this.tsukeTick(rt);
    else if (F.tsuke && !F.tsukeRunBack) {   // 11/20 クラウドか：付け入りの追いつく駆けを、段が替わったら元へ
      F.tsukeRunBack = true;
      for (const q of rt.army.groups) for (const u of q.units) if (u._run0 != null) { u.run = u._run0; u._run0 = null; u._catchRun = 0; }
    }
    else if (F.step === 3) {
      inabaClimbClash(rt);
      if (F.climbFriends && rt.t >= (F.pressureAt || 0)) pressureTick(rt, '裏道', CLIMB_NO_CHASE, F.climbFriends, '藤吉郎の列と次の曲がり角へ進め。近い守兵を仲間と退けよ');
      const p = rt.player.u.pos;
      const guardCleared = F.guardOn && gone(F.kguard);
      // 先頭が木戸に着いても、後ろの自分には曲がり角を案内し続ける。
      if (guardCleared && !F.guardCleared) {
        F.guardCleared = true; F.karaGuideAt = 0;
        rt.unmark('kguard');
        // 木戸前まで来た本人へ、済んだ登りをもう一度命じない。
        if (!inabaAtWoodGate(rt)) rt.say(officer(rt), '木戸の守りは退いた。道の印をたどれ', 3);
      }
      const followRoad = !F.guardOn || guardCleared || !inabaAtWoodGate(rt);
      if (inabaWoodGateWait(rt)) {
        if (F.karaGuideMarked) { rt.unmark('karaGuide'); F.karaGuideMarked = false; }
        this.nextObj(rt, '木戸前で仲間と並べ。列がそろったら本丸へ');
        rt.objProgress('main', '木戸の守りは退いた。藤吉郎の列に並べ');
        if (!F.gateWaitSaid) {
          F.gateWaitSaid = true;
          rt.say(officer(rt), '木戸の守りは退いた。木戸前で列をそろえよ', 3);
        }
      }
      else if (followRoad && rt.t >= (F.karaGuideAt || 0)) {
        // 一秒ごとでは走る足が角を通り過ぎる。四分の一秒で行き先を替える。
        F.karaGuideAt = rt.t + 0.25;
        // 登り口から順に案内し、近くの別の折れへ印を戻さない。
        let next = F.karaNext;
        // 角まで寄ってから次へ進める。三歩手前では斜めに山肌を切ってしまう。
        while (next < KARA_TRAIL.length - 2 && roadCornerPassed(rt.world, p, KARA_TRAIL, next, 1.2)) next++;
        F.karaNext = next;
        const q = F.karaGuide || (F.karaGuide = { x: 0, z: 0 });
        roadApproach(rt.world, p, KARA_TRAIL, next, q);
        // 後ろの区間へ戻る途中は、到達済みの段で木戸前と呼ばない。
        const goal = KARA_TRAIL[next];
        q.lastCorner = next === KARA_TRAIL.length - 2
          && Math.hypot(q.x - goal[0], q.z - goal[1]) < 0.2;
        if (!F.karaGuideMarked) { F.karaGuideMarked = true; rt.marker('karaGuide', () => F.karaGuide, () => F.karaGuide.returning ? '道の中央' : F.karaGuide.fighting ? '近い守兵・仲間と追い払え' : F.karaGuide.lastCorner ? '搦手の木戸前' : '次の曲がり角', { guideAlways: true, guideArea: 'move', guideRadius: 1.2, h: 0 }); }
        // 近い守兵を一秒ごとに探し、印は既存の兵の現在地をたどる。
        // 道案内の更新を速めても、全兵の探索は増やさない。
        if (rt.t >= (F.karaFightAt || 0)) {
          F.karaFightAt = rt.t + 1;
          F.karaFightUnit = null;
          for (const u of rt.army.units) {
            if (u.team !== 1 || u.isStruct || u.group?.hidden || u.group?.noAI || u.group?.civ) continue;
            if (!u.noTarget && inabaMeleeContact(rt, rt.player.u, u)) {
              F.karaFightUnit = u;
              break;
            }
          }
        }
        const foe = F.karaFightUnit;
        // 同じ段で槍が届く相手だけを案内する。敵が壁の向こうへ動いたら道案内へ戻す。
        const fighting = !!foe && !foe.noTarget && inabaMeleeContact(rt, rt.player.u, foe);
        q.fighting = fighting && !q.returning;
        // 道を外れた時は、安全な足場への案内を先にする。
        if (q.fighting) { q.x = foe.pos.x; q.z = foe.pos.z; }
        this.nextObj(rt, q.returning ? '道の印へ戻れ。そこから曲がり角へ進め'
          : fighting ? F.carry ? '竹束を据え、近い守兵を仲間と追い払え' : '近い守兵を仲間と追い払え'
          : q.lastCorner ? '藤吉郎に続き、道の印から木戸前へ登れ' : '声をひそめ、藤吉郎に続いて裏道の印をたどれ');
        rt.objProgress('main', q.returning ? '崖を横切らず、土の道の印へ寄れ。仲間と曲がり角へ進め'
          : fighting ? '列を離れるな。敵が退いたら、道の印へ進め'
          : `${q.lastCorner ? '木戸前' : '次の曲がり角'}まで ${Math.max(0, Math.round(Math.hypot(p.x - q.x, p.z - q.z)))}歩ほど・藤吉郎の旗に続け`);
      }
      else if (!followRoad) {
        if (F.karaGuideMarked) { rt.unmark('karaGuide'); F.karaGuideMarked = false; }
        this.nextObj(rt, F.carry ? '竹束を据え、仲間と木戸の守りを追い払え'
          : '仲間と木戸の守りを追い払え');
        rt.objProgress('main', '藤吉郎の列と槍をそろえよ');
      }
      const kc = F.kino.center();
      // 藤吉郎の列が腰曲輪を抜けると、背を取られた腰曲輪・物見櫓・伏兵は山上へ退く（細道で足を止めた者を囲み続けない）
      // 列が十五秒進まない時（腰曲輪の喰違いで詰まる等）は、藤吉郎の手が槍を入れて道の守りを崩す
      if (F.kino.order === 'path' && rt.t >= (F.kinoMoveAt || 0)) {
        const a = F.kino.anchor, m = F.kinoMoved || (F.kinoMoved = { x: a.x, z: a.z, t: rt.t });
        F.kinoMoveAt = rt.t + 1;
        if (Math.hypot(a.x - m.x, a.z - m.z) > 2) { m.x = a.x; m.z = a.z; m.t = rt.t; }
        else if (rt.t - m.t > 15) {
          m.t = rt.t;
          const kc2 = F.kino.center();
          for (const g of [F.koshiGuard, F.ambush, F.ambushGun, F.towerArchers, F.scout, F.patrol, ...F.climbGuards]) {
            if (!g || gone(g)) continue;
            const c = g.center();
            if (Math.hypot(c.x - kc2.x, c.z - kc2.z) < 30) { g.noRout = false; g.morale = 0; }
          }
          for (const u of F.kino.units) if (u.alive && !u.atk) { u.target = null; u.moveTo = null; u.aiT = 0; }
        }
      }
      if (!F.koshiBroke && F.kino.order === 'path' && F.kino.pathIdx >= KARA_TRAIL.indexOf(KARA[4])) {
        F.koshiBroke = true;
        for (const g of [F.ambush, F.ambushGun, F.koshiGuard, F.towerArchers, F.scout]) if (g && !gone(g)) { g.noRout = false; g.morale = 0; }
      }
      // 11/18 クラウドせ：付け入りの初めは、鹿垣の斬り合いで散った手が持ち場から遠く、列が十五秒待って藤吉郎が登り口に三十秒余り立った。
      //   初めの四十五秒だけ、四秒待っても揃わなければ遅れた者を待たず七割の歩みで登り始める（遅れた者は自分の足で後を追う・位置は書き換えない）。
      if (F.kino.order === 'path' && rt.t - (F.tsukeiriAt ?? -99) < 45 && (F.kino._waitT || 0) > 4 && F.kino._waitT < 15) F.kino._waitT = 15.01;
      // 縦列で登る間、遅れた一人（遠い的を狙う鉄砲など）を待ち続けて列が止まらないよう、的を外して列へ戻す
      if (F.kino.order === 'path' && (F.kino._waitT || 0) > 8) for (const u of F.kino.units) if (u.alive && !u.atk && Math.hypot(u.pos.x - F.kino.anchor.x, u.pos.z - F.kino.anchor.z) > 9) { u.target = null; u.moveTo = null; u.aiT = 0; }
      // 折れの多い細道では、列の持ち場が道の曲がりに合わず、いつも「少し伸びた」扱いで三割の歩みになる。
      // その間だけ先頭の歩みを倍にし、登りを七分の上限の内に収める（兵の歩く速さ・当たりは変えない）。
      if (F.kino.order === 'path') F.kino.speed = (F.kino._tailLag || 0) > 5 ? 6.4 : 3.2;
      // 遅れた一人が切岸や折れの外の持ち場へ寄れず、六秒動けない時は、その者を列の待ちに数えない。
      // 先頭が進めば持ち場も道の先へ移り、遅れた者は自分の足で後を追う（位置は書き換えない）。
      if (F.kino.order === 'path' && rt.t >= (F.kinoStuckAt || 0)) {
        F.kinoStuckAt = rt.t + .25;
        const K = F.kino, s = F.kinoStuck || (F.kinoStuck = { u: null, x: 0, z: 0, t: 0, skip: null });
        let worst = null, wd = 9, rest = 0;
        for (const u of K.units) {
          if (!u.alive || u.fleeing || u.woundOut || u.rearWound || u.downed || u.noTarget) continue;
          const home = K.slotPos(u.slot, K.initial), d = Math.hypot(home.x - u.pos.x, home.z - u.pos.z);
          if (u === s.skip) { if (d < 6) s.skip = null; continue; }
          if (d > wd) { wd = d; worst = u; }
          rest = Math.max(rest, d);
        }
        if (!worst || s.u !== worst || Math.hypot(worst.pos.x - s.x, worst.pos.z - s.z) > 1) {
          s.u = worst; s.t = rt.t; if (worst) { s.x = worst.pos.x; s.z = worst.pos.z; }
        } else if ((K._waitT || 0) > 0 && rt.t - s.t > 6) { s.skip = worst; s.u = null; }
        if (s.skip?.alive) { K._tailLag = rest; K._tailCheckAt = rt.army.time + .5; }
        else s.skip = null;
      }
      // 深手で足の遅い者・道で引っかかった者が列を何分も止めると、自分だけが先へ登って迷う。
      // 列が八秒待っても追いつかず、画面に映らない遅れた者だけ、後ろへ残った扱いで場から外す。斬り合い中の兵は外さない。
      if (F.kino.order === 'path' && (F.kino._waitT || 0) > 8) {
        const me = rt.player.u.pos;
        for (const u of F.kino.units) {
          if (!u.alive || u.atk || u.swing || u.target || u === F.kinoU || u.name) continue;
          const home = F.kino.slotPos(u.slot, F.kino.initial);
          if (Math.hypot(home.x - u.pos.x, home.z - u.pos.z) > 9 && Math.hypot(me.x - u.pos.x, me.z - u.pos.z) > 15 && !sightScreenUnit(rt, u)) rt.army.despawn(u);
        }
      }
      for (const g of F.climbGuards) if (!g.sent && !gone(g) && Math.hypot(p.x - g.anchor.x, p.z - g.anchor.z) < 16 && Math.abs(p.y - rt.world.heightAt(g.anchor.x, g.anchor.z)) < 8) {
        g.sent = true; g.sentAt = rt.t; g.noAI = false; g.order = 'attack'; g.seekRange = 24; g.aggro = 12;
        rt.marker(g.name, () => nearGuard(rt, g, true), g.name, { red: true, group: g });
      }
      // 小勢は列を止めて二十秒で引く。麓の守兵を山上まで追わせない。
      for (const g of F.climbGuards) if (g.sent && !gone(g) && rt.t - g.sentAt > 20) { g.noRout = false; g.morale = 0; }
      if (!F.guardOn) this.climbEvents(rt);
      // 木戸前の段へ実際に着いてから斬り合いを始める。
      // 下の折れや、離れた列の中心から退却までの時間を数え始めない。
      if (!F.guardOn && (nearClimbSpot(rt, p, 4, 12)
        || F.kinoU.alive && nearClimbSpot(rt, F.kinoU.pos, 4, 12))) this.guardFight(rt);
      // 木戸の守りと三十秒斬り合えば、裏を取られた守りは本丸へ退く（切岸の上に残る数人を探し続けさせない）
      if (F.guardOn && !gone(F.kguard) && rt.t - F.guardT > 30 && !F.kguardBroke) { F.kguardBroke = true; F.kguard.noRout = false; F.kguard.morale = 0; }
      // 士気を下げても切岸に残る守兵は、斬り合い開始から四十五秒で実際に退かせる。
      // 大手と同じ救済を搦手にも通す。本人の木戸到達は下の条件で別に確かめる。
      if (F.guardOn && !gone(F.kguard) && rt.t - F.guardT > 45) inabaRetreat(F.kguard);
      if (F.guardOn && gone(F.kguard)) {
        // 先に守りが崩れても、藤吉郎の縦列は最後の曲がり角を通す。
        if (inabaAtWoodGate(rt) && rt.player.u.alive && !rt.retryOpen && (F.kino.order !== 'path' || Math.hypot(kc.x + 30, kc.z + 118) < 10 || rt.t - F.guardT > 20)) this.signal(rt);
      }
    }
    if (F.step === 1 && F.clearT !== undefined) {
      const qs = F.townGuards;
      // 1/01 クラウド（全64戦の一度目だけ時切れ・描かず種3005）：町の守りの生き残り二人が城の道の上（本人から75m・高さ35m）に残り、壁の裏で敵印も出ず、段1が時切れまで閉じなかった。
      //   生き残りが五人以下で、どれも本人から40mより遠く画面に映らない時が三十秒続いたら城へ退かせる（大手の段と同じ考え。消さない）。?k0101zan=0 で前
      if (K0101ZAN && F.town2.sent) {
        let left = 0, near = false; const p = rt.player.u.pos;
        for (const g of qs) if (!gone(g)) for (const u of g.units) if (u.alive && !u.fleeing) {
          left++;
          if (!u.camHidden && !u.offscreen || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 40) near = true;
        }
        if (!left || left > 5 || near) F.zanT = undefined;
        else if (rt.t - (F.zanT ?? (F.zanT = rt.t)) >= 30) for (const g of qs) if (!gone(g)) inabaRetreat(g);
      }
      // 全て退いたら先に持ち場を替える。もう来ない新手を待つ下知を積まない。
      if ((F.town2.sent || gone(F.town2)) && qs.every(gone)) {   // 新手が出る前に崩れていても止めない（11/8 15分の流しで千秒止まった）
        // K1497（kaito 12/06「本人がやらないと進まない」）：味方が町の守兵を崩し切り、本人の討0のままなら、画面の外から町の番が戻って本人へ懸かる
        //   （act bot 二本とも討0 で段が済んだ）。二度まで（止まらない控え）。見えている所しか無い間は次の見直しで試す。?k1497ib=0 で前
        if (K1497IB && (rt.stats?.kills || 0) <= (F.townK0 || 0) && (F.townBack || 0) < 2) {
          const at = [{ x: 34, z: 46 }, { x: 40, z: 88 }, { x: 25, z: 44 }].find((q) => !seenSpot(rt, q.x, q.z, 6));
          if (!at) return;
          F.townBack = (F.townBack || 0) + 1;
          const g = enemyGroup(rt, { fixed: true, faction: 'saito', name: '町の番の兵', anchor: at, facing: 0, order: 'attack', aggro: 30, seekRange: 80, width: 2, morale: 90, noRout: true, fleeDir: { x: 0, z: -1 } }, dress([{ type: 'ashigaru', n: 3 }], { flag: 'saito' }));
          g.focus = rt.player.u;
          qs.push(g);
          return;
        }
        // 退き太鼓や番兵の声を、暗転後の翌日の備えの合図へ持ち越さない。
        const soundUntil = Math.max(F.townHorn ? F.stepT + 8 : -Infinity,
          (F.townGuardShoutT ?? -Infinity) + 6.5, (F.townShoutT ?? -Infinity) + 6.5,
          F.retreatSignalStep === 1 && !F.retreatByVoice ? F.retreatSignalAt + 10 : -Infinity);
        if (rt.t < soundUntil) {
          this.nextObj(rt, '町の出口で仲間と列を整えよ');
          rt.objProgress('main', townSignalText(rt) + '先の合図が収まるまで、町の出口で仲間と隊を整えよ');
          if (!F.townSoundWait) {
            F.townSoundWait = true;
            rt.unmark('kino'); rt.unmark('townGuard');
            // 家のない東の往来の先。守兵を払ってから出口へ案内する。
            rt.marker('townExit', { x: 25, z: 44 }, '町の出口', { h: 0, guideAlways: true, guideRadius: 8, guideSymbol: 'gate' });
            rt.say(officer(rt), '敵は退いた。町の出口で列を整えよ。明日は城を囲むぞ', 4);
          }
          return;
        }
        F.clearT = undefined; F.step = 1.5;
        rt.unmark('town'); rt.unmark('town2');
        rt.objDone('main');
        // 1/02 T3 ?k2deguchi=1（K1252 隊列・docs/specs/k1252_retsu_0102.md）：町の出口を守る段なのに、柴田・丹羽の手が自由な頭（ai.js）のまま、翌日に攻める城の山へ先に登り、
        //   急な斜面で兵が 15〜35m に散らばった。段 2 と同じく、この段から三組は段の下知（b_depth.js の sendFriends＝出口に並ぶ）だけで動かす
        if (K2DEGUCHI) for (const g of [F.kino, F.shiba, F.niwa]) if (g && !gone(g)) { g.siegeAI = true; if (g._ai) g._ai.mode = null; }
        k15Machi.start(rt, k15Ctx(rt), () => this.sally(rt));   // 15分の構成：町の出口の段を挟んでから翌日の囲みへ
      }
      // 家の脇の守兵も達成条件に入る。同じ名の組は残りの数で区別する。
      else if (rt.t >= (F.townGuideAt || 0)) {
        F.townGuideAt = rt.t + 1;
        // 遠い新手より近くの守りを先に示す。八歩の余裕を持たせ、同じ名の組の間で印を揺らさない。
        let target = null, nearest = Infinity, left = 0;
        const p = rt.player.u.pos;
        for (const g of qs) if (!gone(g) && (g !== F.town2 || g.sent)) {
          left++;
          const c = nearGuard(rt, g);
          if (!c) continue;
          const d = Math.hypot(c.x - p.x, c.z - p.z) + Math.abs(c.y - p.y) * 4 - (g === F.townTarget ? 8 : 0);
          if (d < nearest) { target = g; nearest = d; }
        }
        if (target && F.townTarget !== target) {
          F.townTarget = target;
          rt.unmark('kino');
          // 敵が動いても古い中心へ向かわせず、残る守兵を指す。
          rt.marker('townGuard', () => nearGuard(rt, target, true), target.name, { red: true, group: target });
          // 続けて組が崩れても、同じ下知は八秒あける。
          if (rt.t - (F.townGuideSaidAt ?? -Infinity) >= 8) {
            F.townGuideSaidAt = rt.t;
            rt.say(officer(rt), '火は付いた。印の守兵を仲間と追い払え', 3);
          }
        }
        if (!target) {
          // 火付けの初めに消した旗の印を、集合の任務に合わせて戻す。
          if (!F.townWaiting) {
            rt.marker('kino', () => F.kinoU.alive ? F.kinoU.pos : null, '藤吉郎の旗・新手に備えよ', { group: F.kino, guideAlways: true });
            if (rt.t - (F.townWaitSaidAt ?? -Infinity) >= 8) {
              F.townWaitSaidAt = rt.t;
              rt.say(officer(rt), '近くの敵は去った。わしの旗で新手を迎えよ', 3);
            }
          }
          F.townTarget = null; rt.unmark('townGuard');
        }
        F.townWaiting = !target;
        // 畳んだ札でも、敵を探す時と新手を迎える時を取り違えさせない。
        this.nextObj(rt, target ? F.carry ? '竹束を据え、印の守兵を仲間と追い払え'
          : `${target.name}を仲間と追い払え`
          : F.kinoU.alive && rt.distTo(F.kinoU.pos) > 8 ? '藤吉郎の旗へ。仲間と新手に備えよ'
          : '旗の横で仲間と並べ。新手を迎えよ');
        rt.objProgress('main', target ? `${target.name}・残る守りは${left}組${F.carry ? '。竹束を置いて手を空けよ' : ''}`
          : F.town2.sent ? '近くの敵は退いた。仲間と次の持ち場へ'
          : rt.t - F.stepT < 12 ? `旗の横で並べ。新手が動くまであと${Math.ceil(12 - (rt.t - F.stepT))}秒`
          : '旗の横で並べ。新手がこちらへ来る');
      }
    }
    // 11/8 critic60（mb1108 ③）：町と鹿垣の間は、遠い物見櫓の射手は弓を下ろしておく（町で射られ続けて段が進まない）
    if (F.towerArchers && !gone(F.towerArchers) && F.step < 4) {
      if (F.step < 3) { F.towerArchers.holdFire = true; F.towerArchers.fire = false; }
      else if (!F.towerFreed) { F.towerFreed = true; F.towerArchers.holdFire = false; F.towerArchers.fire = true; }
    }
    if (F.step === 4 && F.hata) {
      // 竹束を担いでいる間は、火付けより先に手を空ける案内を保つ。
      if (F.sig && F.carry) rt.objProgress('main', '竹束を置いて手を空けよ。それから小屋に火を付けよ');
      // 本丸の口へ歩く列も、遅れた一人を待ち続けない
      for (const K2 of [F.kino, F.hachi]) if (K2 && K2.order === 'path' && (K2._waitT || 0) > 8) for (const u of K2.units) if (u.alive && !u.atk && Math.hypot(u.pos.x - K2.anchor.x, u.pos.z - K2.anchor.z) > 9) { u.target = null; u.moveTo = null; u.aiT = 0; }
      if (rt.t >= (F.honGuideAt || 0)) {
        F.honGuideAt = rt.t + 1;
        if (F.sig) this.guideSig(rt); else this.guideHon(rt);
      }
      // 表と裏から挟まれて四十五秒、残る旗本も主殿の奥へ退く（合図の火を放てないまま囲みの時間切れにしない）
      if (!F.sig && !F.honBroke && rt.t - F.stepT > 45) { F.honBroke = true; for (const g of F.honGuards) if (!gone(g)) { g.noRout = false; g.morale = 0; } }
      // 遠い守りの退却を済ませ、火付け口の救済と本人の着火まで時間を残す。
      if (!F.sig && rt.t - F.stepT > 75 && rt.t >= (F.honFarAt || 0)) {
        F.honFarAt = rt.t + 1;
        const pp = rt.player.u.pos;
        // 近い一人が残っても、同じ組の遠い退却兵を待ち続けない。目の前の斬り合いは残す。
        for (const g of F.honGuards) if (g && !gone(g)) for (const u of g.units) {
          if (!u.alive || u.gone || u.atk || u.swing) continue;
          // 尾根の上下で平面だけ近い守兵も退かせる。別の段に残る兵を待って火付けが止まらないようにする。
          if (Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) > 25 || Math.abs(u.pos.y - pp.y) > 6) rt.army.despawn(u);
        }
      }
      // 近い守兵は遠方の片付けから外れる。士気だけを下げても門や建物で
      // 崩れず残るため、二分の退却の知らせに合わせて実際に主殿へ退かせる。
      // 火付けは引き続き本人の操作で行い、時計だけでは勝ちにしない。
      if (!F.sig && rt.t - F.stepT > 120) {
        for (const g of F.honGuards) if (g && !gone(g)) inabaRetreat(g);
      }
      // 11/10 城攻め共通：全滅でなく七割五分が討たれるか退けば本丸の守りは崩れ、残りは退く（siege_path.js sectionTaken）
      if (!F.sig && (F.hata.every(gone) && gone(F.tatsu) && gone(F.keep.guard) || rt.t - F.stepT > 20 && sectionTaken(rt, F.honGuards, { retreat: inabaRetreat }))) this.lightSig(rt);
      // 合図は本人が実際に火を付けるまで待つ。
      // 11/8 critic60：三十秒たっても小屋へ近づけない（崖の上・柵の向こう）時は、合図の火を本人の近くの平らな所へ移す。
      // 11/16 クラウドす：移した火の印から押し出され、塀の向こうで二十秒届かない時も、もう一度本人の足元へ移す（act bot 稲葉山 674秒 (-12,-104) に移した後 (-19,-104) で六十秒届かず刻限切れ）
      if (F.sig && !F.carry && (!F.sigMoved || rt.t - F.sigT > 20) && rt.player.u.alive && rt.player.u.hp > 0
        && !rt.player.u.dying && !rt.player.u.downed && !rt.retryOpen) {
        const p = rt.player.u.pos, x = F.sig.x - (F.sigMoved ? 0 : 4), z = F.sig.z;
        const d = Math.hypot(p.x - x, p.z - z, p.y - rt.world.heightAt(x, z));
        if (F.sigBest == null || d < F.sigBest - 3) { F.sigBest = d; F.sigBestT = rt.t; }
        // 火付けの届く半径は四歩。四〜六歩で止まった時も救い、別の段の近さを到着にしない。
        if (rt.nearestInteract()?.id !== 'sig' && rt.t - Math.max(F.sigBestT ?? F.sigT, F.sigT) > (F.sigMoved ? 20 : 30)) {
          const again = F.sigMoved;
          F.sigMoved = true; F.sigBest = null;
          // 既に立てている足場を火付け口にする。三歩先を平地と決めつけて崖や塀へ置かない。
          const S = { x: p.x, z: p.z };
          // 11/15 クラウドす K294：本人が崖の裾 (5,-76) に詰まった時、足元が歩けない地面で、合図の火の印が歩けない所に立った（act bot 652秒）。近くの歩ける平らな所へ寄せる
          if (rt.world.walkable?.(S.x, S.z) === false) {
            let best = Infinity;
            // 11/18 エ五：act bot 679〜718秒（本丸の段・本人が (-5,-140)＝本丸の北の崖下）で、六歩の中に歩ける所が無く合図の火が歩けない地面に立った → 十六歩まで広げる
            for (const r of [1.5, 3, 4.5, 6, 9, 12, 16]) for (let k = 0; k < 8; k++) {
              const x = p.x + Math.cos(k * Math.PI / 4) * r, z = p.z + Math.sin(k * Math.PI / 4) * r;
              const cost = r + Math.abs(rt.world.heightAt(x, z) - p.y) * 2;
              if (cost < best && rt.world.walkable?.(x, z) !== false && !(rt.world.slopeTan?.(x, z) > 0.5)) { best = cost; S.x = x; S.z = z; }
            }
          }
          S.y = groundAt(rt.world, S.x, S.z, p.y);
          F.sig = S; F.sigT = rt.t; F.sigGuide = null;
          const approach = { x: S.x, z: S.z };
          rt.uninteract('sig'); rt.unmark('sig');
          rt.marker('sig', approach, '合図の火', { h: 1.8, entrance: true, guideAlways: true, guideSymbol: 'fire' });
          rt.addInteract('sig', () => inabaSignalWorkPoint(rt, approach), '合図の火をつける', () => this.win(rt), { r: 4, hold: 1.6, prio: 2 });
          if (!again) rt.say(officer(rt), 'そこで柴を積め。合図の火を上げよ', 3);
        }
      }
      // 火付け口を移した後も、本人の着火を待つ。待ち時間だけで任務を果たした扱いにしない。
      if (F.sig && rt.t - F.sigT > 20 && !F.sigCall) { F.sigCall = true; rt.say(officer(rt), F.carry ? '竹束を置いて手を空けよ。それから合図の火じゃ' : F.sigMoved ? '柴に火を付け、本陣へ合図を送れ' : inabaSignalDetour(rt) ? '道の印へ。建物の外を回って小屋へ行け' : '小屋の手前の印じゃ。火を付けて合図を送れ', 3); }
    }
  },

  onFinish(rt, info) {
    const F = rt.flags;
    rt.unmark('retreat'); rt.objRemove('retreat'); F.retreatMarked = false;
    if (info?.down) F.downCamera();
    if (F.torches) { F.torches.stop(); F.torches = null; }
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    // 弓・鉄砲で先に退けた本人も迎撃に数える。近接するまで待たせない。
    if (F.step === 2 && k === rt.player.u && v.team !== k.team
      && (v.group === F.ote || v.group === F.ote2 || v.group === F.oteReserve)) F.otePlayerFought = true;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
  },
  onRout(rt, g) {
    if (!sightPoint(rt, g.center()) || g.team !== 1 || g.civ || g._routSaid || rt.t < (rt.flags.routSayT || 0)) return;
    rt.flags.routSayT = rt.t + 9; g._routSaid = true;   // 隊ごとに一度（崩れて立て直す隊が、同じ一言を繰り返していた）
    rt.say('足軽', `${g.name}が山へ逃げていく！`, 2.5);
  },
};

// 総勢は備え表の仮数。未参着の三人衆を、戦場にいる兵として先に数えない。
// 参着による増加を損耗と混同しないよう、表示の基準数も一緒に替える。実兵・乱戦は変えない。
const INABAYAMA_ODA_TOTAL = INABAYAMA_JIN[0].sonae.reduce((sum, s) => sum + s.soldiers, 0);
const INABAYAMA_MINO_TOTAL = INABAYAMA_JIN[0].sonae.find((s) => s.id === 'ibMino').soldiers;
const INABAYAMA_SAITO_TOTAL = INABAYAMA_JIN[1].sonae.reduce((sum, s) => sum + s.soldiers, 0);
const INABAYAMA_FORCE = { a: 0, a0: 0, b: 0, b0: INABAYAMA_SAITO_TOTAL };
// 退いて描画から外れた生存兵も残す。組の count だけでは despawn の後に討死へ化ける。
function inabaForceCount(g) {
  let n = 0;
  for (const u of g.units) if (!u.dying && !u.evacuatedWound
    && (u.alive || u.gone && u.fleeing && u.hp > 0)) n++;
  return n;
}
// 備え表と同じ仮数に、結び付いた部隊の残存率を掛ける。
// 軽い兵と本物の兵を二重に数えず、退いた生存兵を戦死者にも数えない。
function inabaRemaining(spec, bound, detached) {
  const source = bound?.source, group = bound?.real;
  let initial = 0, alive = 0;
  // 部隊の名目人数は、その部隊に含まれる実兵を含む。実兵を重ねて足さない。
  if (source?.aliveNominal) { initial = source.nominal; alive = source.aliveNominal(); }
  else if (group?.initial > 0) { initial = group.initial; alive = inabaForceCount(group); }
  if (detached) for (const g of detached) {
    initial += g.initial; alive += inabaForceCount(g);
  }
  const rate = initial > 0 ? alive / initial : 1;
  return Math.round(spec.soldiers * Math.max(0, Math.min(1, rate)));
}
inabayama.holdUnstack = true; inabayama.stackAllAttack = true;   // 11/18 く：act bot 617秒 終盤の寄せ手7人が (37,-83) に重なる★★＝共通の渦の散らしを使う
inabayama.force = (rt) => {
  const F = rt.flags;
  // 三人衆は列で着くので、数も二十五秒かけて少しずつ足す（一度に二千増えて見えない。critic60 十二1）。
  const mino = F.sannin ? Math.min(1, Math.max(0, (rt.t - (F.sanninT ?? rt.t)) / 25)) : 0;
  INABAYAMA_FORCE.a0 = INABAYAMA_ODA_TOTAL - Math.round(INABAYAMA_MINO_TOTAL * (1 - mino));
  INABAYAMA_FORCE.a = 0; INABAYAMA_FORCE.b = 0;
  for (const spec of INABAYAMA_JIN[0].sonae) {
    if (spec.id === 'ibMino' && !F.sannin) continue;
    const n = inabaRemaining(spec, F.earlyJin?.[spec.id], F.odaForceGroups?.[spec.id]);
    INABAYAMA_FORCE.a += spec.id === 'ibMino' ? Math.round(n * mino) : n;
  }
  // 囲みの大軍のほとんどは戦わず、町を焼き鹿垣で囲んだ。織田の討死は少ない戦なので、損の出し方を五分の一にする（critic60 二1・十二1：四千近く討たれた）。
  INABAYAMA_FORCE.a = Math.round(INABAYAMA_FORCE.a0 - Math.max(0, INABAYAMA_FORCE.a0 - INABAYAMA_FORCE.a) * 0.2);
  for (const spec of INABAYAMA_JIN[1].sonae)
    INABAYAMA_FORCE.b += inabaRemaining(spec, F.earlyJin?.[spec.id], F.saitoForceGroups?.[spec.id]);
  return INABAYAMA_FORCE;
};
// 11/16 クラウドせ：本丸の段（step 4）で百五十秒の時切れになった訳を足跡（botDbg）に残す。合図の火・移した印・守りの残り・近習・一番近い敵と操作
inabayama.botDbg = (b) => { const F = b.flags; { const k = F.ikeda, r = k?.real; if (r) { const far = r.units.find((u) => u.alive && (Math.abs(u.pos.x) > 170 || Math.abs(u.pos.z) > 170)); const key = (r._dbgSeen ? '' : 'new') + (far ? 'far' : ''); if (key && !(b._ikT > b.t)) { b._ikT = b.t + 5; r._dbgSeen = true; (b._ik || (b._ik = [])).push(`${Math.round(b.t)}${key}P${k.pos.x.toFixed(0)},${k.pos.z.toFixed(0)}L${k.light ? 1 : 0}o${r.order}a${r.anchor ? r.anchor.x.toFixed(0) + ',' + r.anchor.z.toFixed(0) : '-'}d${r.dest ? r.dest.x.toFixed(0) + ',' + r.dest.z.toFixed(0) : '-'}u${r.units.filter((u) => u.alive).map((u) => u.pos.x.toFixed(0) + ',' + u.pos.z.toFixed(0)).join(';')}h${r._inaHeld ? 1 : 0}`); } } } const ik = b._ik ? '|IK' + b._ik.slice(-6).join('/') : ''; if (F.step !== 4) return ik; const P = b.player.u, e = b.army.nearestEnemy(P, 14), it = b.nearestInteract?.(); return `S${F.sig ? F.sig.x.toFixed(0) + ',' + F.sig.z.toFixed(0) + (F.sigMoved ? 'M' : '') + Math.round(b.t - F.sigT) : '-'}L${F.honLive ?? '-'}p${F.honProgT != null ? Math.round(b.t - F.honProgT) : '-'}E${F.k15Hon?.elite ? F.k15Hon.elite.count + (F.k15Hon.elite.routed ? 'r' : '') : '-'}${F.k15Hon?.fell ? 'F' : ''}e${e ? (e.group?.name || e.type) + Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z).toFixed(0) + (e.fleeing ? '逃' : '') : '-'}i${it?.id || '-'}c${F.carry ? 1 : 0}` + ik; };
inabayama.sides = { a: { name: '織田', mon: 'oda' }, b: { name: '斎藤', mon: 'saito' } };   // 断り書き（兵数は仮）は画面に出さない（五1）

// 軍議（gungi.js）：金華山を回して見て、外の部隊の攻め口を三つから選ぶ（遊びの既定は七曲り）。
// 自分（藤吉郎の手）は、どの作戦でも町を焼いてから搦手を登る。作戦で変わるのは、外の部隊の道・本丸の守りの厚さ・大手の手薄さ
inabayama.gungi = (rt) => {
  if (!rt.G.lord) return null;
  const F = rt.flags;
  // 戦闘用に圧縮した内部人数ではなく、備え表の仮の兵数へ残存率を掛ける。
  // 未参着の三人衆は attackers に入るまで数えない。戦う兵や損耗の計算は変えない。
  const nom = (b) => b ? Math.round((b.jinkeiSpec?.soldiers ?? b.nominal) * b.aliveNominal() / b.nominal) : 0;
  const G = {
    center: { x: 0, z: -60 }, dist: 170,
    // 束31：info を足す（俯瞰の説明）
    landmarks: [
      { name: '本丸', x: HON.x, z: HON.z, info: '主殿を守る曲輪。東は切岸と土塀（推定）' },
      { name: '大手の木戸', x: OTE.x, z: OTE.z, info: '正面の口。市の調査では斎藤期の登城路は北の竪堀の手前から尾根へ登ったと推定。画面の道筋と木戸の位置は遊びの補い' },
      { name: '上台所の石垣と城門（推定配置）', x: OTE.x - 14.5, z: OTE.z - 2, info: '岐阜市の発掘で道三期とみられるコの字状の石垣を確認。城門があった可能性も示されている。高画質では石垣の開いた側に冠木門を補う。位置・寸法・門の形式は推定' },
      { name: '東斜面の竪堀', x: 66, z: -97, info: '市の調査では斎藤期に掘り、信長期に埋めて通路にしたと推定。この戦では攻略前の開いた堀を補う。位置・長さ・深さと途中の通行口は遊びの補い' },
      { name: '二の丸', x: NI.x, z: NI.z, info: '腰曲輪の先。道が狭い' },
      { name: '山上の水の備え', x: NI.x - 7, z: NI.z - 6, info: '岩をくりぬき、雨水としみ出す水をためて籠城に備える。二か所の配置・寸法・岩の口と斎藤期の姿は推定。金銘水の実測復元ではない' },
      // 岐阜市の案内では七曲りの登山口は山の南西側。東の斜面に札を置かず、描く道の座標を共有する。
      // https://www.city.gifu.lg.jp/kankoubunka/kankou/1013265/1013573.html
      { name: '七曲りの登り口', x: ROAD[3][0], z: ROAD[3][1], info: '南西の山裾から登る道。入口と道筋は圧縮した推定。ここからの攻撃は公記に記載なし' },
      { name: '七曲り', x: ROAD[4][0], z: ROAD[4][1], info: '大手へ折り返して登る道。長さは短縮した推定で、当時の道筋の実測復元ではない' },
      { name: '東の尾根道', x: HYAKU[2][0], z: HYAKU[2][1], info: '東の肩に置いた遊びの仮道。実在する百曲りの位置を表さない' },
      { name: '西の裏道', x: KARA[2][0], z: KARA[2][1], info: '西の肩に置いた遊びの仮道。北側を回る水手道の再現ではない' },
      { name: '井口の町', x: 16, z: 70, info: '公記では強風の日に放火。風向きと時刻は不明。日中の光と煙の流れる向きは遊びの仮設定' },
      { name: '西麓の城下町', x: INABA_FAR_TOWN[0].x, z: INABA_FAR_TOWN[0].z, info: '市の文化的景観の資料では城下町は金華山の西麓。遠景の二群を本陣の西側へ南北に並べる。家の位置・道筋・焼失範囲は推定。南の戦う町は遊びのために圧縮した仮配置' },
      { name: '瑞龍寺山の本陣', x: ZUI.x, z: ZUI.z, info: '金華山から続く山稜の南西端。尾根の線・幅・高さと町との距離は圧縮した推定' },
      { name: '長良川（北の天然の堀）', x: NAGARA_NORTH[2][0], z: NAGARA_NORTH[2][1], info: '金華山の北を流れ、西へ回って下る。深い本流は徒歩で渡れない。川幅・河道・水深は遊びの仮値' },
      { name: '長良川の舟着き', x: FUNA.x, z: FUNA.z, info: '龍興の舟による退去は公記に記録あり。開城の後日談で一艘が川下へ進む。乗船地点・舟の形・隻数・航路・速さは遊びの推定' },
    ],
    nawabari: F.K,
    lines: [
      { name: '大手（三の丸）', owner: '敵' }, { name: '腰曲輪', owner: '敵' }, { name: '二の丸', owner: '敵' }, { name: '本丸', owner: '敵' },
    ],
    units: [{ id: 'main', name: '囲みの別働隊', group: () => F.oteYose1 && F.oteYose1.real, nominal: () => (F.attackers || []).reduce((s, b) => s + nom(b), 0) }],
    routes: Object.entries(STRATS).map(([id, s]) => ({ id, name: s.name })),
    default: { main: 'nanamagari' },
    enemy: [
      { name: '大手の備（日根野弘就の配置は推定）', known: false },
      { name: '東の尾根道の備（長井道利の配置は推定）', known: false },
      { name: '西の裏道・二の丸の備', known: false },
      { name: '本丸の旗本（斎藤龍興）', known: false },
    ],
    cinema: { attackers: { x: 0, z: -26 }, gate: { x: OTE.x, z: OTE.z }, defenders: { x: HON.x, z: HON.z } },
    onStart: (assign) => inabayama.onGungiStart(rt, assign),
  };
  // bot・sim の確かめ：window.__inabaStrategy で決め打ち。?bot なら軍議を出さず、遊びの既定の七曲りで
  if (window.__inabaStrategy) { inabayama.onGungiStart(rt, { main: window.__inabaStrategy }); return null; }
  if (/[?&]bot/.test(location.search)) return null;
  return G;
};
inabayama.onGungiStart = (rt, assign) => { rt.flags.strategy = STRATS[assign?.main] ? assign.main : 'nanamagari'; };
// 12/11 クラウド F41（K727・一番長いコマ）：鹿垣の後（戦の 120秒）に参着する西美濃三人衆は、三人の具足の形と骨の人の形を一歩で作り 297ms＋214ms 止まっていた。
//   支度の間に同じ指定で作り置く（army_reserve.js の same＝番号・乱数・馬の毛色は前と同じ）。指定は上の allyGroup（西美濃三人衆）と同じに。?apx nof41res で前
inabayama.reserve = [
  { team: 0, faction: 'oda', type: 'busho', same: 1, o: { name: '稲葉良通', invuln: true, horse: true, flag: 'inaba' } },
  { team: 0, faction: 'oda', type: 'busho', same: 1, o: { name: '氏家直元', invuln: true, horse: true, flag: 'oda' } },
  { team: 0, faction: 'oda', type: 'busho', same: 1, o: { name: '安藤守就', invuln: true, horse: true, flag: 'oda' } },
];
// 12/19 クラウド F11（K727 の一番長いコマ・描かず 450 秒）：麓の囲みの手（butai.js の名のある侍大将＝その手の型 ashigaru に名を付けた一人）が遠い備から本物に替わる一歩で
//   具足の形を組んでいた（坂井政尚 26ms・佐久間信盛 11ms）。上と同じ作り置き（same＝番号・乱数は前と同じ）に、出る時と同じ指定で足す。姿の鍵が違えば今まで通り組む。?f11inanl=1 で入（既定は切）
if (typeof location !== 'undefined' && /[?&]f11inanl=1(&|$)/.test(location.search)) inabayama.reserve.push(
  { team: 0, faction: 'oda', type: 'ashigaru', same: 1, o: { flag: 'eiraku', name: '坂井政尚' } },
  { team: 0, faction: 'oda', type: 'ashigaru', same: 1, o: { flag: 'oda', name: '佐久間信盛' } });
// 史実でこの戦にいた名のある武将（battle.js の placeFamous が、その家の隊に加える。敵は名乗り、討てば手柄）
inabayama.famous = [
  { name: '稲葉良通', team: 0, g: /稲葉/, line: '稲葉伊予守良通じゃ。今日からは織田のために働く！' },
  // 11/15 K338：日根野は本人が登って破る大手の木戸の守りに置く（名の入った大手の備は麓の囲みと斬り合い、本人の 125m 先で 90 秒前に討たれていた。
  //   打って出る斎藤勢に置くと、鹿垣で味方がとどめを待ち（K189）付け入りが 55 秒遅れて刻限に間に合わなかった）
  { name: '日根野弘就', g: /^大手の木戸の守り$/, only: 1, near: 1, horse: false, line: '日根野弘就なり！　稲葉山は渡さぬ。退け！' },
  // 11/18 クラウドせ：act の感想「簡単すぎる・もっと強い奴と斬り合いたい」（名のある将 本人0）。木戸を抜けた後の中枢曲輪にも名のある将を一人置く。
  //   長井道利（隼人佐）は斎藤家の宿老で、落城の後に龍興と共に伊勢長島へ落ちた（城に籠った一人と推した）
  { name: '長井道利', g: /^中枢曲輪の守り$/, only: 1, near: 1, horse: false, line: '長井道利なり！　この曲輪は渡さぬ！' },
];
// 公記の八月一日は内応の申し入れ。出兵・放火の日付までは断定しない。
// 原文掲載：https://note.com/senmi/n/n2d9649c5ce53
// 11/6 fix61（五4）：札の年の行に断り書き（日付未詳・公記では）を添えない。月は信長公記の八月
inabayama.date = (rt) => rt.flags.opened ? '永禄十年（1567）八月十五日' : '永禄十年（1567）八月';
// 退避も定義内の botRetreatWay で現在地と退き先から道順を選ぶ。
// 古い karaGuide への上書きは、退きたい時にも登りの次の角へ戻してしまう。
inabayama.canSkip = () => '';
inabayama.history = '『信長公記』は八月一日に美濃三人衆が内応を申し入れたと記す。続く出兵と井口の放火を同日とは断定せず、この戦では日付を未詳とする。放火翌日の囲みと八月十五日の開城は公記の記述に沿う。『岐阜市史』などには永禄十年九月の落城とする説があり、八月の落城を確定した事実とはしない。放火と包囲の時刻は不明で、日中の光は遊びの仮設定である。強風の記録は放火の日についてであり、翌日の囲みでは通常の風を仮に置く。永禄十年（1567）、西美濃の稲葉良通（一鉄）・氏家直元（卜全）・安藤守就の三人――美濃三人衆が織田方についた。内応の申し入れを受けた織田信長は、三人衆の人質がまだ来ないうちに兵を出し、稲葉山城と山続きの瑞龍寺山へ駆け上がった。瑞龍寺山は金華山から延びる山稜の南西端にある。この戦も本陣を南西へ置き、町の南から東の山裾へ回る低い尾根で金華山との峰続きを表す。尾根の線・幅・高さと町との距離は圧縮した推定で、実測復元ではない。本陣は城へ向く既存の配置に備え表の向きをそろえる。東の仮の尾根道の守兵は直前の折れから登ってくる側へ向け、備え表と兵で向きをそろえる。西の裏道の曲輪も、折り返した道の下り側へ備を向け、備え表と遠景の向きをそろえる。同じ仮道の物見・見回り・伏兵も、それぞれ直前の折れから登ってくる側を向く。物見櫓の射手も直下の登り道へ向け、木戸の守兵と上の段の鉄砲は、折り返し後の北の曲がり角へ備える。三か所の向きは仮道に合わせた推定で、兵数・持ち場・列幅と戦闘の下知は保つ。守備方向は道に沿う遊びの推定で、兵数・持ち場・列幅は保つ。位置は従来のままとし、攻め手に背を向ける向きだけを改める。いずれも細かな向きは遊びの推定である。本丸の馬廻・旗本・御殿前の控えも、一律の真西ではなく既存の西の虎口へ向ける。各持ち場と向きは史料にない遊びの推定で、位置・兵数・列幅は保つ。その日は風が強く、すぐに城下の井口の町を焼いて城を裸にした。翌日、普請を割り当て、四方に鹿垣を結って囲んだ。この戦でも組ごとの持ち場を台詞で伝え、高画質では囲みの後方に杭と柴の用材を置く。用材の集積場所・寸法・本数は推定である。そこへ美濃三人衆が参着し、進軍の早さに驚いて礼を述べた。この戦でも三人衆の備と旗は翌日の鹿垣完成後に現れる。鹿垣は南の戦列に加え、東西の山裾と北の川沿いにも置く。高画質では東西と北の柵にも織田の旗を添え、城方の防御柵ではなく包囲の持ち場として示す。旗の位置・高さ・本数は推定である。高画質では翌日に結べた東西・北の鹿垣の外へ、城を向く番兵も少人数の遠景で補う。番兵の持ち場・人数は推定で、総勢の一部を描くものであり、実兵と表示兵数へは加算しない。道・舟着き・川・急坂は避ける。外周の線は推定で、川・急坂・道・舟着きには通行口を残している。八月十五日、城主の斎藤龍興は降参し、舟で川を下って伊勢長島へ逃れた（信長公記は飛騨川続きと記す）。信長は井口を「岐阜」と改め、この城を新しい居城として、天下布武の印を使い始める。木下藤吉郎（のちの豊臣秀吉）が山の裏道から登った、と伝わる。これは後の『太閤記』などの話で、『信長公記』には城へ攻め上った記事はない。この戦では、放火の日と翌日の囲みを分け、八月十五日の開城は後日談で描く。搦手での局地戦と合図は遊びの補いで、これだけで城が降ったとはしない。総勢と各備の人数は仮の目安で、確定した兵数ではない。画面の兵数は備え表の仮数を基準とし、織田勢は三人衆の参着前に一万二千七百、参着後に一万五千、斎藤勢は四千を初期の目安とする。残存兵数には各備に結び付く部隊の残存率を掛けるが、これは遊びの損耗表示で、史実の戦死者数ではない。西の裏道の四百には道の守り・物見・伏兵・射手を、本丸の千二百には馬廻・控え・主殿内の守兵も含める。これらの別組の損耗も同じ仮数へ反映し、兵を重ねて加算しない。三人衆の二千三百も推定の割り振りであり、戦う兵や乱戦の数を増減させるものではない。参着する三人衆は西の乱戦へ重ねず、西麓の後方に控え、城へ向く。備え表・兵・旗の場所をそろえ、家並みと町の間へ同じ人数を並べる。稲葉だけの手と見せないよう、控えの呼び名を三人衆とし、三人の名は頭上の名札で示す（姓を大書した幟は当時の旗印に無いので置かない）。控えの位置・隊列の幅と奥行きは遊びの推定である。森・坂井の寄せ手は、放火と囲みの段では山腹へ先回りさせず、麓の鹿垣より南へ置く。両隊の位置は遊びのための推定で、兵数と左右の乱戦は保つ。曲輪の広さ、出丸と厩の位置、土塁・木戸・井楼・建物・小祠と斎藤期の山麓館は、絵図と同時代の美濃の土の城からの推定である。岐阜市歴史博物館の発掘成果では、斎藤氏の山麓館は永禄十年の攻略時に焼失したと考えられる。岐阜市の文化的景観の資料では城下町は金華山の西麓に広がる。この戦では遠景の二群を西麓へ置き、本陣の東の尾根上には家並みを置かない。移した家の煙と焼け跡も同じ位置へ追随させ、町人は家並みの川側を通って南へ逃れる。南の戦う町は遊びのために圧縮した仮配置とする。遠景の家の位置・道筋は推定である。遠景の家並みにも焼け焦げを反映し、翌日は低く崩れた壁と屋根を残す。遠景の焼失範囲と残り方は推定である。町の放火に合わせて館も燃え、翌日は焦げた建物と煙を残すが、出火時刻と焼け残り方は演出である。同館の報告で信長期の新設とされる二ノ門は置かず、その場所は遊びの通路として残した。東の小曲輪は後世の絵図を手掛かりにし、斎藤期の細かな姿まで確かとはしない。この戦では東の囲いを切岸と土塀で表し、後世の絵図の石垣を斎藤期の姿として置かない。ただし斎藤期にも石垣はあり、岐阜市の令和六年度発掘成果では一ノ門と上台所の巨石石垣が道三期とみられる。この戦では山頂入口の脇に自然石の石垣を部分的に補う。同調査で上台所に確認されたコの字状の巨石石垣も、高画質では大手の西の肩に補う。同調査は上台所の入口に道三期の城門があった可能性も示すため、この戦では石垣の開いた側に小さな冠木門を補う。門の位置・幅・形式と扉の開き方は推定で、瓦屋根は付けない。巨石と小さい石の石垣が同時に築かれた点を参考にするが、石垣の位置・高さ・石の割付は推定で、発掘遺構を実測復元したものではない。岐阜市の令和七年度調査では、一ノ門北側の竪堀の存在と幅約八・五メートルが確認された。同調査は大桑城の伝岩門との構造の類似から、斎藤期に竪堀を掘り、信長期に埋めて通路を造成したと推定する。斎藤期の登城路は、堀の手前から太鼓櫓の側へ登って尾根を通ったと考えられる。現在の通路を攻略時の道と同一視せず、この戦の道筋と堀の途中の通行口は遊びの補いとする。この戦では山頂入口の北側から東斜面へ延びる竪堀を補う。入口脇の短い窪みだけで終わらせず、東斜面の下方にも溝を続ける。下方の延長は岐阜市の調査成果を参考にした推定で、間の尾根道は遊びの通行口として掘り残す。配置・長さ・深さと永禄十年の攻略時に開いていた姿は推定で、発掘遺構の実測復元ではない。既存の大手道と東の尾根道は遊びの進路として残す。岐阜市の登山案内では水手道は山の北側を回り、山頂案内図では百曲りは西側に通じる。この戦の東の尾根道と西の裏道は、その二道の位置を再現したものではないため、実在の道名を当てず遊びの仮道として示す。仮道の道筋、川の幅と流れ、舟着きの場所は遊びの補いで、当時の道や川を確かに再現したものではない。長良川は金華山の北側を天然の堀として流れ、西へ回る地形に合わせた。北から西へ回る川床全体を山の持ち上げから外し、舟着き付近でも川が山腹を登る形にしない。ただし川幅と河道は縮めた戦場用の推定で、永禄十年当時の流路の実測復元ではない。本流には歩いて横断できない深みを設け、舟は城側の岸寄りで船底が川床に埋まらない位置へ寄せる。川床の掘り下げ量と舟の岸からの距離も遊びの仮値で、当時の実測水深ではない。山の高さは横の縮めと同じ割合（約二・六分の一）に縮め、坂の角度を実の山に近づけた。岐阜大学「岐阜の地学」の地質解説では、金華山は主に赤色・灰色のチャートからなる。高画質では地面の露岩と道脇の岩に共通の赤灰の斑を付ける。色の分布は推定で、地質境界の実測復元ではない。岐阜市の整備基本計画では、戦国期の金華山は大半の樹木が伐採されていたと推定される。この戦では城の斜面を疎らな林と切り株で表し、木は周辺へ寄せる。伐採範囲と切り株の位置・本数は推定の演出である。';
// 信長で遊ぶ時：居場所の目安（bot の目が始まりの位置を確かめる） と立つ所
inabayama.lordAt = { x: ZUI.x, z: ZUI.z + 6, r: 14, why: '瑞龍寺山の本陣（信長は瑞龍寺山に陣を取り、井口の町を焼かせた）' };
inabayama.lordSpawn = { x: ZUI.x, z: ZUI.z + 14, heading: Math.atan2(28 - ZUI.x, 104 - (ZUI.z + 14)) };

// 素直な遊び手：印の家に火を放ち、大手では斎藤勢と戦い、藤吉郎について搦手を登り、本丸の小屋に火を放つ
const nearIt = (b, pre) => {
  const u = b.player.u;
  let it = null, bd = Infinity;
  // 11/10 関所：合図の火の口は pos が関数（inabaSignalWorkPoint）。そのまま読むと NaN で見つからず、bot が火口に立ったまま刻限まで止まった
  for (const x of b.interacts) if (x.id.startsWith(pre)) { const q = typeof x.pos === 'function' ? x.pos() : x.pos; if (!q) continue; const d = Math.hypot(q.x - u.pos.x, q.z - u.pos.z); if (d < bd) { bd = d; it = x; } }
  return it ? { it, d: bd } : null;
};
// 山の上の隊へ直進すると切岸で止まる。折れと木戸の口を順に通る。
const BOT_NANA = [...NANA, ...OTE_UP, ...TOP_ROAD.slice(0, -2), ...HON_IN];
// 12/08 釣り合い②（実機の流しで負け）：木戸を抜けた後の曲輪は塀の裏の鉄砲衆（K826）に撃たれ、味方に撃ち返す手が無かった。
//   藤吉郎の鉄砲衆が後から登って撃ち返し、登りの道の脇に竹束を据える（身を隠して息を整える所）。敵の数と強さは同じ。?ibtsuri=0 で前
const IB_TSURI_OFF = typeof location !== 'undefined' && /[?&]ibtsuri=0\b/.test(location.search);
function inabaIriHelp(rt) {
  const F = rt.flags;
  if (IB_TSURI_OFF || F.iriHelp) return;
  F.iriHelp = true;
  // 木戸を抜いた所で、仲間が本人の傷を縛り水を飲ませる（登りで三割ほどまで削られたまま曲輪へ入り、退いて倒れていた）
  const P = rt.player.u;
  if (P.alive && !P.downed) { P.hp = Math.max(P.hp, P.maxHp * 0.85); if (P.wounds) P.wounds.bleed = 0; }
  const W = rt.world, a = NANA[NANA.length - 4];
  const g = allyGroup(rt, { fixed: true, name: '藤吉郎の鉄砲衆', anchor: { x: a[0], z: a[1] }, facing: Math.PI, width: 3, aggro: 34, formation: 'column' },
    dress([{ type: 'samurai', n: 1 }, { type: 'gun', n: 10 }], ODA));
  g.noRout = true; g.noFrontline = true;
  march(g, [...NANA.slice(-3), OTE_UP[0]], 'hold'); g.followColumnRoad = true; g.speed = 4.2;
  g.onArrive = (q) => { q.order = 'hold'; q.anchor = { ...OTE_IN }; q.formation = 'line'; q.width = 8; };
  const slope0 = W.def.tabaSlopeGround; W.def.tabaSlopeGround = true;
  for (const [x, z] of [[OTE_UP[0][0] - 1, OTE_UP[0][1] - 2.2], [-16, -76.5], [-26, -80.5], [-6, -81], [7, -82]]) {
    if (W.walkable?.(x, z) !== false) addTaba(rt, x, z, rt.player.u.team, { rot: Math.PI, fixed: true });
  }
  W.def.tabaSlopeGround = slope0;
  patchGunCover(rt);
  rt.say('木下藤吉郎', '傷を縛り、水を飲んで竹束の陰へ！　鉄砲衆は塀の裏を撃て！', 3.6);
}
const BOT_KARA = [...KARA_TRAIL.slice(0, -1), [HON_GATE_OUT.x, HON_GATE_OUT.z], KARA[KARA.length - 1]];
// 11/15 クラウドす（K294）：入口曲輪・中枢曲輪の段（inabayama/ninomon.js）は段の的が切岸の上。的へ真っすぐ寄ると、
//   大手の曲輪 (±5,-76)（高さ約七十・北は崖）で崖下を左右に往き来して刻限まで止まった（act bot 419〜686秒・二回続けて）。
//   的より三歩以上低い間は、木戸の内から本丸の口までの道（BOT_NANA の木戸の内から先）の次の角を指し、bot もその道をたどる。
function ninoWay(W, pos, goal) {
  if (!goal || W.heightAt(goal.x, goal.z) - pos.y < 3) return null;
  let end = NANA.length - 1, gd = Infinity, at = NANA.length, pd = Infinity;
  for (let i = NANA.length - 1; i < BOT_NANA.length; i++) { const d = Math.hypot(BOT_NANA[i][0] - goal.x, BOT_NANA[i][1] - goal.z); if (d < gd) { gd = d; end = i; } }
  // 12/08 釣り合い②：まだ木戸の外（喰違いの口の手前）なら、口の中の角から辿る。木戸の内の角を指すと塀に当たり、
  //   塀の裏の鉄砲衆の下で四十秒足踏みして倒れていた（act bot --mobile 450秒）
  const i0 = pos.z > OTE.z - 5 ? NANA.length - OTE_WAY.length + (K1211IN12 && pos.z > OTE.z + 7 ? 0 : 1) : NANA.length;
  for (let i = i0; i <= end; i++) {
    const a = BOT_NANA[i - 1], w = BOT_NANA[i], dx = w[0] - a[0], dz = w[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(1, ((pos.x - a[0]) * dx + (pos.z - a[1]) * dz) / l2)), x = a[0] + dx * t, z = a[1] + dz * t;
    const d = Math.hypot(x - pos.x, z - pos.z) + Math.abs(W.heightAt(x, z) - pos.y) * 4;
    if (d < pd) { pd = d; at = i; }
  }
  if (at < end && Math.hypot(BOT_NANA[at][0] - pos.x, BOT_NANA[at][1] - pos.z) < 2.5) at++;
  return { at, end, x: BOT_NANA[at][0], z: BOT_NANA[at][1] };
}
function ninoSteer(b, inp) {
  const D = b.flags.dp, u = b.player.u;
  if (b.flags.k15Nino !== 'on' || !D?.cur || inp.leftPressed || inp.guardHold) { b._ninoWay = false; return; }
  const way = ninoWay(b.world, u.pos, D.cur.goal || D.cur.at);
  if (!way) { b._ninoWay = false; return; }
  // 11/18 クラウドせ：始めの角を botRoad に BOT_NANA の全部から選ばせると、木戸の内の東 (2〜4,-75) からは
  //   喰違いの口の (0,-65)（七曲りの側）が一番近く、塀越しに戻ろうとして切岸の下で二十秒止まった。木戸の内から先（ninoWay の at）で始める。
  if (!b._ninoWay) { b._ninoWay = true; b.botRoadPath = BOT_NANA; b.botRoadIndex = way.at; }
  else if (K1211IN12 && u.pos.z > OTE.z + 7 && b.botRoadPath === BOT_NANA && way.at < b.botRoadIndex - 1) b.botRoadIndex = way.at;
  botRoad(b, inp, b._ninoGoTo || ninoWalk, BOT_NANA, way.end);
}
// 共通の bot（playbot の depthBot）から呼ばれる時は歩き方の関数を受け取れない。角へ向いて前へ歩くだけの代わり
function ninoWalk(p, inp, x, z, r) {
  const u = p.u;
  if (Math.hypot(x - u.pos.x, z - u.pos.z) <= r) return;
  p.yaw = Math.atan2(x - u.pos.x, z - u.pos.z);
  inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.add('KeyW');
}
function botRoad(b, inp, goTo, path, end) {
  const p = b.player, u = p.u;
  if (b.botRoadPath !== path) {
    b.botRoadPath = path; b.botRoadIndex = 0;
    let best = Infinity;
    for (let i = 1; i <= end; i++) {
      const a = path[i - 1], w = path[i], dx = w[0] - a[0], dz = w[1] - a[1], l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((u.pos.x - a[0]) * dx + (u.pos.z - a[1]) * dz) / l2));
      const x = a[0] + dx * t, z = a[1] + dz * t;
      const score = Math.hypot(x - u.pos.x, z - u.pos.z) + Math.abs(b.world.heightAt(x, z) - u.pos.y) * 4;
      if (score < best) { best = score; b.botRoadIndex = i; }
    }
  }
  while (b.botRoadIndex <= end) {
    // 11/6 fix61：喰違いの口は塀と塀の間が三〜六歩しかない。塀の外から次の区間へ近いだけで角を通った扱いにすると、
    //   塀の向こうの点へ向かって塀の外を西へ滑り、四百秒止まった。角が塀の向こうなら、まだ通っていない。
    const c = path[b.botRoadIndex], cq = b._botCornerQ || (b._botCornerQ = { x: 0, y: 0, z: 0 });
    cq.x = c[0]; cq.z = c[1]; cq.y = u.pos.y;
    // 11/9 二巡（織田C）：指の操作の bot は七曲りの西の折れ（-32,-20 など）で角の一・二歩の内へ入り切れず、百二十秒進まず付け入りが切れた。
    //   角の三歩の内で六秒進めなければ、塀を挟まない時に限り通った扱いにする。
    if (b._botRoadIdx !== b.botRoadIndex || b._botRoadPathK !== path) { b._botRoadIdx = b.botRoadIndex; b._botRoadPathK = path; b._botRoadIdxT = b.t; }
    // 崖下や別の折れで三歩以内に見えても通過にしない。足場と角の高さを確かめる。
    const cornerLate = b.t - b._botRoadIdxT > 6 && Math.hypot(u.pos.x - c[0], u.pos.z - c[1]) < 3
      && Math.abs(u.pos.y - b.world.heightAt(u.pos.x, u.pos.z)) < 2
      && Math.abs(u.pos.y - b.world.heightAt(c[0], c[1])) < 2;
    if ((!cornerLate && !roadCornerPassed(b.world, u.pos, path, b.botRoadIndex, 1.2)) || b.army.wallBetween(u.pos, -1, cq, false)) {
      const q = b.botRoadGoal || (b.botRoadGoal = { x: 0, z: 0 });
      roadApproach(b.world, u.pos, path, b.botRoadIndex, q);
      // 11/11 クラウドか：折れの角の一・二歩手前で、戻る点が足もと（止まる半径の内）になると、歩かず立ったまま刻限まで残った
      //   （七曲りの (-33,-20)・(-38,4)、本丸へ上がる (24,-43)）。足もとを指す時は、次の角へ二歩進める。
      if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 0.6) {
        const l = Math.hypot(c[0] - u.pos.x, c[1] - u.pos.z) || 1, s = Math.min(1, 2 / l);
        q.x = u.pos.x + (c[0] - u.pos.x) * s; q.z = u.pos.z + (c[1] - u.pos.z) * s;
      }
      p._gtStuckT = 0; p._gtDetourT = 0;
      // 案内の一歩手前で停止すると、急な角の高さ判定が済まず列が止まる。
      // 角の通過が確かになるまで足を進める。共通の回り道は使わない。
      goTo(p, inp, q.x, q.z, 0.35, true);
      // 平地用の大きな横回りは切岸へ出る。山道では既に選んだ折れへ向く。
      p._gtDetourT = 0;
      p.yaw = Math.atan2(q.x - u.pos.x, q.z - u.pos.z);
      p._botGoToYaw = p.yaw;
      return true;
    }
    b.botRoadIndex++;
  }
  return false;
}
// bot の跡に七曲りの様子を足す（試し役の report だけ。遊びには出ない）
// 11/16 クラウドし：上の本丸の段（step 4）の botDbg をこの行が上書きして消していた（act bot 780秒の本丸の時切れで跡が空）。段3の外は上の物へ渡す
const inabaDbgHon = inabayama.botDbg;
inabayama.botDbg = (b) => { const F = b.flags; if (F.step !== 3) return inabaDbgHon ? inabaDbgHon(b) : ''; return `t${F.tsuke ? 1 : 0}k${F.karaNext ?? ''}n${F.nanaNext ?? ''}r${b.botRoadIndex ?? ''}${b.botRoadPath === BOT_KARA ? 'K' : b.botRoadPath === BOT_NANA ? 'N' : b.botRoadPath ? 'O' : ''}${F.karaGuide?.returning ? 'R' : ''}${F.dp?.on ? 'D' : ''}${F.guardOn ? 'G' : ''}${F.sigMoved ? 'S' : ''}`; };
inabayama.botBrain = (b, inp, { goTo, patientStrike, strikeTarget }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE');
  if (!u.alive || F.ending) return;
  if (F.dp && F.dp.on) {   // 15分の構成の段（入口曲輪の段は ninoSteer が道をたどらせる）
    b._ninoGoTo = goTo; depthBot(b, inp, goTo);
    // 11/18 クラウドせ 続き10：踏みとどまった日根野弘就と一騎打ちが始まっても、移る段（move）の bot は構えて後ずさるだけで
    //   一度も斬り返さず、日根野を討ち切れなかった（続き9 の act bot・hp456→83〜204 で止まる）。素直な遊び手は名乗った将に
    //   向き直って斬り合う。一騎打ちの相手が踏みとどまった将で九歩内・同じ段の間は、向き直り・寄り・隙に突く
    const H = b.army.duel?.foe;
    if (H?.alive && H.group?._inaStand && F.dp.cur?.s.kind === 'move' && !F.dp.cur.arr && !b.flags.dpBack) {
      const d = Math.hypot(H.pos.x - u.pos.x, H.pos.z - u.pos.z), reach = p.weapon === 'sword' ? 1.9 : 2.8;
      if (d < 9 && Math.abs(H.pos.y - u.pos.y) <= 1.2) {
        inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.runHeld = false;
        p.yaw = Math.atan2(H.pos.x - u.pos.x, H.pos.z - u.pos.z);
        if (d > reach - 0.4) inp.k.add('KeyW');
        const hit = (H.swing && !H.swing.done && H.swing.target === u) || (H.atk && H.atk.target === u && !H.atk.ranged && H.atk.t < 0.6);
        inp.guardHold = !!hit;
        patientStrike(p, inp, H, d);
        if (inp.leftPressed) inp.guardHold = false;
      }
    }
    return;
  }
  inp.leftPressed = false; inp.chargeHold = false; inp.guardHold = false; inp.runHeld = false;
  b.botRest = false;
  // 出血は命が六割を切る前にも止められる。人に示す手当ての印と
  // 同じ場所へ寄り、安全になってから三秒長押しする。布や傷は通常どおり。
  if (!(F.botBindNext > b.t) && inabaCanBind(b)) {
    const cue = b.hud.retreatDestination(b, null, true);
    if (cue?.valid && inabayama.botRetreatStepAllowed(b, cue)) {
      // 陰が移動したり矢が届いたりしても、手当て待ちだけで任務を止め続けない。
      if (!F.botBindUntil) F.botBindUntil = b.t + 12;
      if (b.t >= F.botBindUntil) { F.botBindUntil = 0; F.botBindNext = b.t + 15; }
      else {
        if (p.lock) inp.e.add('KeyQ');
        if (p.treatmentReady) inp.k.add('KeyE');
        else if (Math.hypot(cue.x - u.pos.x, cue.z - u.pos.z) > 0.7) goTo(p, inp, cue.x, cue.z, 0.6);
        return;
      }
    }
  } else F.botBindUntil = 0;
  // 登りは中腹の折れから始まる。後ろの折れへ戻らないよう、次の角から道をたどる。
  if (F.step === 3 && !F.tsuke && !F.botKaraInit) { F.botKaraInit = true; b.botRoadPath = BOT_KARA; b.botRoadIndex = KARA_START + 1; }
  // 11/6 fix61：木戸の斬り合いで守りへ直に寄った後、道の点の番号が塀の向こうの点のまま残り、塀に向かって四百秒歩き続けた。
  //   本丸へ上がる時に、塀の外なら喰違いの口の手前の点から、内なら近い点から道をたどり直す。
  //   段が替わった時は、居る所に近い道の区間から選び直す（藤吉郎の列が先に木戸を破ると、自分はまだ下の折れにいて、古い点の番号のまま下の段へ戻り続けた）。
  if (F.step === 4 && !F.botHonInit) { F.botHonInit = true; b.botRoadPath = null; }
  //   木戸の口の辺りでは、塀の外→口の前→引き倒した柵の跡→木戸の内の広場、と決めた点を順に歩く（塀の角や横矢の張り出しに当たらない）。
  //   木戸の段（高さ）に上がってから使う。下の折れでは道の点をたどる。
  if (F.step === 4 && F.tsuke && !F.sigMoved && !F.botGateIn && Math.abs(u.pos.x - OTE.x) < 24 && u.pos.z > OTE.z - 9 && u.pos.z < OTE.z + 16 && Math.abs(u.pos.y - b.world.heightAt(OTE.x, OTE.z)) < 2) {
    const out = u.pos.z > OTE.z - 0.6;
    if (out && F.botGateK == null) { let k = 0, bd = Infinity; for (let i = 0; i < 4; i++) { const d = Math.hypot(OTE_WAY[i][0] - u.pos.x, OTE_WAY[i][1] - u.pos.z); if (d < bd) { bd = d; k = i; } } F.botGateK = k; }
    if (out && F.botGateK < 4 && Math.hypot(OTE_WAY[F.botGateK][0] - u.pos.x, OTE_WAY[F.botGateK][1] - u.pos.z) < 1.5) F.botGateK++;
    const q = out ? (F.botGateK < 4 ? { x: OTE_WAY[F.botGateK][0], z: OTE_WAY[F.botGateK][1] } : { x: 5.5, z: OTE.z - 4 })
      : u.pos.z > OTE.z - 6 && u.pos.x > 2.5 ? { x: 1.5, z: OTE.z - 5 } : OTE_IN;
    if (q === OTE_IN && Math.hypot(u.pos.x - OTE_IN.x, u.pos.z - OTE_IN.z) < 1.5) { F.botGateIn = true; b.botRoadPath = null; }
    else { if (p.lock) inp.e.add('KeyQ'); goTo(p, inp, q.x, q.z, 0.5); b.botRoadPath = null; return; }
  }
  // 敵の前での退避は共通の survive に任せ、上役へ背を向けない。
  const c = F.kino.center();
  if (F.step === 0) {
    if (!F.joinedKino) {
      // 指の遊びでは一度だけ叩く札（inp.e）でないと「話す」が押されない（10/28 bot が 8 分ここで止まった）。
      if (b.nearestInteract()?.id === 'talk') { inp.e.add('KeyE'); inp.k.add('KeyE'); }
      else goTo(p, inp, F.kinoU.pos.x, F.kinoU.pos.z, 4);
    }
    return;
  }
  // 構えは正面だけに効く。近い兵より、実際に打ち込む兵へ向く。
  // 裏道では遠い守兵を追い続けず、まず列で登る。届く敵の槍には構える。
  let attacker = null, ad = F.step === 3 ? 4.5 : 10;
  for (const o of b.army.threats || []) {
    if (!o.alive || o.fleeing || o.type === 'gun' || o.type === 'bow' ||
        Math.abs(o.pos.y - u.pos.y) >= 3) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    // 敵の槍が低い柵を越えて届く時も、打ち手へ向いて受ける。
    const over = (o.wpnKind || o.lookWeapon) === 'spear' && d <= o.reach + 0.3;
    if (b.army.wallBetween(o.pos, -1, u.pos, over) || b.army.terrainBlocks(o.pos, u.pos)) continue;
    if (d < ad) { attacker = o; ad = d; }
  }
  // 道を外れた時は、届かない守兵を追う前に足場へ寄る。目の前の槍には従来どおり応戦する。
  if (F.step === 3 && F.karaGuide?.returning && (!attacker || ad > 2.8)) {
    inp.guardHold = !!attacker;
    if (p.lock) inp.e.add('KeyQ');
    if (botRoad(b, inp, goTo, BOT_KARA, BOT_KARA.length - 2)) return;
  }
  // 本丸の守りを退けた後は、遠い残兵を追わず合図へ進む。目の前の槍には応戦する。
  if (F.step === 4 && F.sig && (!attacker || ad > 3)) {
    if (p.lock) inp.e.add('KeyQ');
    if (!F.sigMoved && botRoad(b, inp, goTo, F.tsuke ? BOT_NANA : BOT_KARA, F.tsuke ? BOT_NANA.length - 1 : BOT_KARA.length - 1)) return;
    const q = nearIt(b, 'sig');
    if (q && b.nearestInteract() === q.it) inp.k.add('KeyE');
    else { const to = inabaSignalApproach(b); goTo(p, inp, to.x, to.z, .6); }
    return;
  }
  // 構えを解く半秒の間は相手を保つ。近い兵へ替え続けると反撃が出ない。
  const pending = p.botStrikeUntil > p.time ? strikeTarget(b, 0) : null;
  const pendingClear = pending && !b.army.terrainBlocks(u.pos, pending.pos)
    && (F.step !== 3 || Math.hypot(pending.pos.x - u.pos.x, pending.pos.z - u.pos.z) < 4.5);
  const e = attacker || (pendingClear && !pending.isStruct && !pending.group?.civ ? pending : null) || b.army.nearestEnemy(u, F.step === 3 ? 4.5 : F.step === 1 ? 7 : 12, (o) => !o.fleeing && !o.noTarget && !o.invuln && !o.isStruct && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos, p.weapon === 'spear' && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 2.8) && !(o.group && o.group.civ) &&
    !b.army.terrainBlocks(u.pos, o.pos) &&
    (F.step !== 2 || o.pos.z >= SHIKA_Z - 14));
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const reach = p.weapon === 'sword' ? 1.9 : 2.8;
    // 振りかぶりを見ただけで止まると、敵の槍だけが届く所に居残る。
    // 振り出す前は構えて詰める。突進や振っている刃には踏み込まない。
    let walkYaw = p.yaw, walking = false;
    const incoming = attacker && (attacker.charging || attacker.swing && !attacker.swing.done)
      && d <= (attacker.reach || 2.8) + 0.3;
    if (d > reach * 0.85 && !incoming) {
      // 鹿垣の折れに沿った内側まで寄る。止まる半径を敵ではなく
      // 内側の行き先にも付けると、槍の届かない二歩手前で止まってしまう。
      let z = e.pos.z;
      if (F.step === 2) {
        const at = Math.max(0, Math.min(7.999, (e.pos.x - SHIKA_X0) / SHIKA_W));
        const i = Math.floor(at), t = at - i;
        const fenceZ = SHIKA_Z + Math.sin(i) * 1.2 * (1 - t) + Math.sin(i + 1) * 1.2 * t;
        z = Math.max(fenceZ + 0.6, z);
      }
      // 兵と同じ角を回る。敵へ直進する足だけが切岸へ出ないようにする。
      const way = F.step === 3 ? inabaMoveWay(b.army, u, e.pos, true) : e.pos;
      if (F.step === 3 && way !== e.pos) { p._gtStuckT = 0; p._gtDetourT = 0; }
      goTo(p, inp, way.x, F.step === 3 ? way.z : z, way !== e.pos || z !== e.pos.z ? 0.15 : reach * 0.85);
      if (F.step === 3 && way !== e.pos) p._gtDetourT = 0;
      walkYaw = p.yaw; walking = inp.k.has('KeyW');
    }
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 敵へ向き直しても、内側へ寄る足や障害物を回る足の向きは保つ。
    if (walking) {
      const da = walkYaw - p.yaw;
      inp.k.delete('KeyW');
      if (Math.abs(Math.cos(da)) > 0.3) inp.k.add(Math.cos(da) > 0 ? 'KeyW' : 'KeyS');
      if (Math.abs(Math.sin(da)) > 0.3) inp.k.add(Math.sin(da) > 0 ? 'KeyA' : 'KeyD');
    }
    // 振りかぶりから受け、打ち終えた隙に構えを解いて突き返す。
    patientStrike(p, inp, e, d);
    return;
  }
  inp.guardHold = false;
  if (p.lock) inp.e.add('KeyQ');
  if (F.step === 1) {
    const h = F.lit < NEED && !b.G.lord && (nearFireHouse(b) || F.houseTargets?.[0]);
    // 遊び手と同じ足場へ寄り、攻撃ボタンを一度押す。
    if (h) { if (nearFireHouse(b)) inp.leftPressed = true; else goTo(p, inp, h.approach.x, h.approach.z, 1.2); return; }
    // 散った隊の中心は家の中や誰もいない所にもなる。残る兵本人へ寄る。
    let t = null, td = Infinity;
    for (const g of F.townGuards) {
      if (!g || gone(g)) continue;
      for (const o of g.units) {
        if (!o.alive || o.fleeing || o.noTarget || o.invuln) continue;
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d < td) { t = o; td = d; }
      }
    }
    // 下りてくる城兵を山の斜面へ直線で追わず、町の出口で迎える。
    if (t) { goTo(p, inp, t.pos.z < SHIKA_Z - 3 ? 2 : t.pos.x, t.pos.z < SHIKA_Z - 3 ? SHIKA_Z + 1 : t.pos.z, 2); return; }
  }
  if (F.step === 2) {
    // 打って出る敵を鹿垣の内で迎える。山上の控えへ登って待たない。
    goTo(p, inp, 2, SHIKA_Z + 5, 3); return;
  }
  if (F.step === 3 && F.tsuke) {
    // 付け入り：七曲りの角を順に登り、木戸の守りへ
    // 木戸の守りへは道の折れどおりに寄る（守りの真ん中へ直進すると、下の段の斜面へ落ちる）
    if (F.tsukeGate && !gone(F.oteGate)) { const t = F.oteGate.center(); if (Math.hypot(t.x - u.pos.x, t.z - u.pos.z) < 9) { goTo(p, inp, t.x, t.z, 2); return; } }
    if (botRoad(b, inp, goTo, BOT_NANA, NANA.length - 1)) return;
    goTo(p, inp, OTE_IN.x, OTE_IN.z, 2); return;
  }
  if (F.step === 3) {
    // 旗の現在地へ直進すると別の折れの崖へ出る。案内と同じ道を順に歩く。
    if (botRoad(b, inp, goTo, BOT_KARA, BOT_KARA.length - 2)) return;
    if (F.guardOn && !gone(F.kguard)) { const t = F.kguard.center(); goTo(p, inp, t.x, t.z, 2); return; }
    return;
  }
  if (F.step === 4) {
    if (botRoad(b, inp, goTo, F.tsuke ? BOT_NANA : BOT_KARA, F.tsuke ? BOT_NANA.length - 1 : BOT_KARA.length - 1)) return;
    // 任務で要る馬廻と主殿前の旗本も相手にする。倒れた隊の中心で待たない。
    let target = null, distance = Infinity;
    for (const g of F.honGuards) {
      if (gone(g)) continue;
      for (const o of g.units) {
        if (!o.alive || o.fleeing || o.noTarget || o.invuln) continue;
        const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
        if (d < distance) { target = o; distance = d; }
      }
    }
    // 11/15 クラウドか：道を歩き終えた後に相手を追って本丸の塀の外へ出ると、塀越しの相手へ直進し続け、本丸の段の百五十秒を (6,-104) で使い切って失敗した（act bot 829秒）。
    //   塀を挟む相手で、本丸の内の口から離れている時は、二十秒に一度だけ道を選び直して口から入り直す。
    if (target && !(F.botHonReroute > b.t) && Math.hypot(u.pos.x - HON_INNER.x, u.pos.z - HON_INNER.z) > 4 && b.army.wallBetween(u.pos, -1, target.pos, false)) {
      F.botHonReroute = b.t + 20; b.botRoadPath = null;
      if (botRoad(b, inp, goTo, F.tsuke ? BOT_NANA : BOT_KARA, F.tsuke ? BOT_NANA.length - 1 : BOT_KARA.length - 1)) return;
    }
    if (target) { goTo(p, inp, target.pos.x, target.pos.z, 2); return; }
    return;
  }
  goTo(p, inp, c.x + 3, c.z + 4, 3);
};

// K1489：追われて七曲りの西の崖下 (-79,1) へ落ちた bot が、道の角へまっすぐ歩いて切岸に当たり七百秒止まった（試しの遊び手だけ）
{ const brain0 = inabayama.botBrain; inabayama.botBrain = (b, inp, o) => { const r = brain0(b, inp, o); if (K1489 && r !== false) botUnstick(b, inp); return r; }; }

// 11/18 夜50-02：七曲りの (6,25) の折れで、中の守りの矢を避ける横歩き（playbot の cover）が道の肩の外の東の斜面へ出て、
//   戻ってはまた避け、三十〜九十秒そこで行き来した。肩の内へ避けさせても、矢が三秒ごとに来るため避けて立つ間が続き、折れで四十秒止まった。
//   付け入りの登り（木戸の前まで）は矢を避けて立ち止まらない（人も背に付いて駆け上がる間は避けない。矢の一打は dmgMult 0.35 で軽い）
inabayama.botCoverBlocked = (b) => b.flags.step === 3 && !!b.flags.tsuke && !b.flags.tsukeGate;

// 焼き討ちと城攻めは討ち捨て（首を取りに止まらせない。信長は城攻めでたびたび討ち捨てを命じた）
inabayama.uchisute = true;
inabayama.rts = true;
// 氏家卜全・安藤守就は名簿から足さない（10/31 bushou_1_16 で藤吉郎の手に足した）。鹿垣の後に参着する「西美濃三人衆」（F.sanninG）に本人がいて、
// 名簿の分は参着より前に藤吉郎の手に入るため同じ名の将が二人になり、七曲りを登った二人が木戸の外に残った（11/5 check60 一5）。
// 倒す数（kaito_play O）：「本丸の脇に火を放つ」は、本丸の旗本・龍興の組・本丸の守りを皆崩すと火の合図へ進む（上の lightSig と同じ gone）
KILLS.inabayama = {
  ...KILLS.inabayama,
  // 鹿垣の後続四人も実際の迎撃相手。先発二隊だけで「残り零」「全員撃退」と出さない。
  1: (rt) => {
    const F = rt.flags;
    if (F.step !== 2 || F.oteReservePending) return null;
    return broke([F.ote, F.ote2, F.oteReserve], (u) => u.alive && !u.dying && !u.evacuatedWound, gone);
  },
  3: (rt) => { const F = rt.flags; return F.step >= 4 && !F.sig && F.hata ? broke([...F.hata, F.tatsu, F.keep?.guard], (u) => u.alive && !u.dying && !u.evacuatedWound, gone) : null; },
};
// K674（11/26 クラウドせ）：合図の火と煙（win の締めと、続きの段の初め oda_more_inaba.js の両方から一度だけ）
function inabaSigFire(rt) {
  const F = rt.flags, S = F.sig;
  if (!S || F.sigFireLit) return;
  F.sigFireLit = true;
  rt.uninteract('sig'); rt.unmark('sig');
    // 救済で火付け口を床の上へ移した時は、炎と煙も同じ足場から出す。
    const signalY = F.sigMoved ? groundAt(rt.world, S.x, S.z, S.y) : rt.world.heightAt(S.x, S.z);
    rt.world.addFire(S.x, S.z, { h: signalY - rt.world.heightAt(S.x, S.z) + 1.6 });
    // 小さな合図の火は大火の出来事に数えられないため、着火のはぜる音をここで一度だけ鳴らす。
    // 法螺の集合とは別の音。既存の合成音と火元の座標を使う。
    rt.army.play('fireSpread', S, 0.8);
    rt.world.addSmokeColumn(S.x, signalY + 6, S.z, { size: 3 });
}
inabayama.sigFire = inabaSigFire;
// K674（11/26 クラウドせ）：本丸に合図の火を放った後、城に残る斎藤の兵を払う続きの段（oda_more_inaba.js）
inabaMore(inabayama);
export { inabayama };

// 林の株ごとの色を設営時に一度だけ替える。見える株を詰め直す時の元の色（cullList の orig.col）も同じに替え、詰め直しで元の色へ戻らないようにする。
function inabaTreeHaze(W) {
  const done = new Set();
  for (const mesh of W.treeMeshes || []) {
    const mat = mesh.material;
    if (!mat || done.has(mat)) continue;
    done.add(mat);
    const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.onBeforeCompile = function (sh, renderer) {
      compile.call(this, sh, renderer);
      // 11/14 クラウドし（K096）：杉の芯（cedarCoreMat）は treeHaze を通らず霧の行が #include のまま残り、下の置き換えが効かなかった。
      //   霧の端（九十二歩）より先の芯だけ霞の色に溶け切り、町から見上げた林に白い段々の切り抜きが浮いていた。先に霧の行を展開する。
      if (sh.fragmentShader.includes('#include <fog_fragment>')) sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment);
      // 共通の葉の透かし・風・陰は残し、この戦の木の霞だけを山肌へ合わせる。
      sh.fragmentShader = sh.fragmentShader.replace(
        'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );',
        'vec3 ibTreeWorld = cameraPosition + vFogOff;\n'
        + 'fogFactor = min(fogFactor, mix(1.0, 0.5, smoothstep(6.0, 60.0, ibTreeWorld.y)));\n'
        + 'fogFactor = min(fogFactor, mix(1.0, 0.22, (1.0 - smoothstep(60.0, 90.0, ibTreeWorld.z)) * smoothstep(1.5, 10.0, ibTreeWorld.y)));\n'
        + 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );');
    };
    mat.customProgramCacheKey = () => key + '|inabaTreeHaze';
    mat.needsUpdate = true;
  }
}

// 霞の上限は稲葉山の場面を描く間だけ効かせる（材質を他の戦と共用していても、他の戦の霞は変えない）。
const INABA_HAZE_ON = { value: 0 };
const INABA_HAZE_DONE = new WeakSet();
// 建物の材質（他の戦と共用）へ付ける霞の手は外で作る。traverse の中で作ると、手が戦の木の一覧（→世界→戦）を抱え、
//   閉じた戦が丸ごと残った（11/17 記憶の測り）
function inabaBldHazeMat(mat) {
  const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = function (sh, renderer) {
    if (compile) compile.call(this, sh, renderer);
    if (sh.fragmentShader.includes('#include <fog_fragment>')) sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment);
    if (!sh.fragmentShader.includes('vFogOff')) return;
    sh.uniforms.ibHazeOn = INABA_HAZE_ON;
    sh.fragmentShader = 'uniform float ibHazeOn;\n' + sh.fragmentShader.replace(
      'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );',
      'vec3 ibBldWorld = cameraPosition + vFogOff;\n'
      + 'float ibCap = min(mix(1.0, 0.5, smoothstep(6.0, 60.0, ibBldWorld.y)), mix(1.0, 0.22, (1.0 - smoothstep(60.0, 90.0, ibBldWorld.z)) * smoothstep(1.5, 10.0, ibBldWorld.y)));\n'
      + 'fogFactor = mix(fogFactor, min(fogFactor, ibCap), ibHazeOn);\n'
      + 'gl_FragColor.rgb = mix( gl_FragColor.rgb, fogC, fogFactor );');
  };
  mat.customProgramCacheKey = () => key + '|inabaBldHaze';
  mat.needsUpdate = true;
}
function inabaBuildingHaze(rt) {
  const sc = rt.scene;
  if (!sc) return;
  if (!sc.userData.inabaHaze) {
    sc.userData.inabaHaze = true;
    const before = sc.onBeforeRender, after = sc.onAfterRender;
    sc.onBeforeRender = function (...a) { INABA_HAZE_ON.value = 1; return before && before.apply(this, a); };
    sc.onAfterRender = function (...a) { INABA_HAZE_ON.value = 0; return after && after.apply(this, a); };
  }
  const trees = new Set(rt.world?.treeMeshes || []);
  sc.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || trees.has(o)) return;
    const mat = o.material;
    if (!mat || Array.isArray(mat) || !mat.isMeshStandardMaterial || mat.fog === false || INABA_HAZE_DONE.has(mat)) return;
    INABA_HAZE_DONE.add(mat);
    inabaBldHazeMat(mat);
  });
}

function inabaTintTrees(W, fn) {
  const done = new Set();
  const apply = (arr) => {
    if (!arr || done.has(arr)) return;
    done.add(arr);
    for (let i = 0; i * 3 + 2 < arr.length; i++) {
      const c = fn(i, arr[i * 3], arr[i * 3 + 1], arr[i * 3 + 2]);
      arr[i * 3] = c[0]; arr[i * 3 + 1] = c[1]; arr[i * 3 + 2] = c[2];
    }
  };
  const trees = new Set(W.treeMeshes || []);
  for (const m of trees) if (m.instanceColor) { apply(m.instanceColor.array); m.instanceColor.needsUpdate = true; }
  for (const C of W.cullList || []) for (const o of C.orig || []) if (o.col && trees.has(o.m)) apply(o.col);
}
