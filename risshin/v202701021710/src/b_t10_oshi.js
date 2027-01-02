import { REALCAP_Q } from './device_tier.js';
// ======================================================================
// 豊臣編 10　忍城攻め（天正十八年・1590　六月〜七月　梅雨から夏）　docs/chapter2_toyotomi.md の 10
// 石田三成が忍城を囲み、長い堤（石田堤）を築いて水攻めにする。城は沼の中の浮き城で落ちず、
// 大雨で堤が切れて寄せ手の陣に水が来る（と伝わる）。城代の成田泰季が病死した後、一門の成田長親らが守り通し、小田原の開城の後に城を明け渡す。
// 主人公は三成の下で堤の一つの区を受け持つ。
// docs/oshi_spec_1109.md：城を囲んで待つ戦でなく、地形を作り変えて落とそうとし、思い通りにいかない戦。
// ①力攻めで柵へ寄せ、押し返される ②丸墓山の軍議で三成が「水を入れる。」 ③夜、伸びていく堤の普請を夜討ちから守る
// ④堰を切って水を入れる（沼が段ごとに満ち、小屋や木が沈む） ⑤水の上を舟で寄せ、堤を掘る城兵から堤を守る
// ⑥六月十八日の大雨に別の所の堤が切れ、水が自陣へ。人足と兵を連れて高所の丸墓山へ（取り残された者を助ける）
// ⑦水はあるが城は落ちない。三成は立て直し、切れ口を塞ぐ普請を守る ⑧小田原開城の知らせで、城方の使者を迎え、城の明け渡しを見届ける
//   （城の内へは入らない。城は最後まで水の上に残る）
// 兵数（docs/battle_refs/t10_oshi.md）：寄せ手およそ二万三千、城方三千百十六（侍六十九・足軽四百二十・ほか雑兵）
// 地形：国土地理院の標高（asset_dem_oshi.js・行田）を、ゲームの 1 を実の 8m に縮めて細かな起伏だけ混ぜる。
// 忍城（北西）と丸墓山古墳（南東）の向きと間合いは実の位置を縮めたもの。座標：北が −z、東が +x。
// ======================================================================
import { askThen } from './b_opening.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import { fujinRealN } from './fujin_layout.js';
import { isTouch as IMAC_TOUCH } from './touch.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { carryTorches, nobori, jinmaku, tawara, hut, yagura, kobune, kabukimon, tobira, bridgeBoard, bridgeWoodMaterial, castleBoardFence, makeSimpleBatch, finalizeSimpleBatch, solidCircle, solidRect, solidSeg } from './props.js';
import { RANKS } from './state.js';
import { FACTION, GENERALS } from './units_data.js';
import { KACCHU } from './kacchu_data.js';
import { sfx } from './audio.js';
import { gauss, enemyGroup, allyGroup, nm } from './bhelp.js';
import { useTerrain, BATTLE_ASSETS, assetsForBattle } from './asset_manifest.js';
import { demDetail } from './dem.js';
import { STAGES } from './stages.js';
import { TEGARA_ON } from './merit.js';
import { victoryMoment } from './victory_moment.js';
import { distToPolyline } from './world.js';
import { paint } from './units_model.js';
import { rippleWater } from './world_water.js';
import { liteMat } from './world_vegetation_materials.js';
import { withGuard } from './toyo_bot.js';
import { KILLS, broke } from './stages.js';
import { KIT } from './b_nagashinojo.js';
import { addSite } from './map_sites.js';
import { sightPoint } from './battle_sight.js';
import { addDeck } from './floors.js';
import { inViewSpot } from './spawn_sight.js';   // K1224BV（12/24 17 UTC）：舟の組の移しの見え判定
import { tabaGeo, tabaMat } from './taketaba.js';
import { wideOf } from './field_wide.js';   // 12/09 クラウドせ K834：城の中（沼・曲輪・堤・堰・陣）は絵図のまま、囲みの布陣の表と野と見えない壁を倍（?k824=0 で前）
// 15分の構成（kaito 11/8 夜・docs/toyo15_plan_1108.md の 13）で足した段。中身は t10_oshi/ に一段一ファイル
import * as chikara from './t10_oshi/chikara.js';   // 始め：力攻めで城の外の柵へ寄せ、押し返されて丸墓山へ退く
import * as kobuneSt from './t10_oshi/kobune.js';   // 水が満ち、城の小舟が堤の岸へ寄せる
import * as kaijo from './t10_oshi/kaijo.js';
import { makeMichi, michiOut, MICHI_TOP } from './t10_oshi/michi.js';   // 12/25 K1325：浅瀬の土手（畦道）の足場
import * as shoshou from './t10_oshi/shoshou.js';   // 二巡：長束正家・関東の諸将の遠景・成田泰季の病の知らせ       // 終幕：小田原開城の知らせで忍城が明け渡される
const ID = 't10_oshi';
const EVAC_LINES = [[25, '馬を引く人足', '馬が水を怖がって進まぬ！　手綱を離すな！'], [68, '石田勢の足軽', '陣の小屋が流れていく……兵糧の俵もじゃ'], [100, '手負いの足軽', 'もう少しじゃ、山の灯りが近うなった！']];

// 11/21 K516：英語の時だけ字の表を読む（i18n_oshi.js・日本語は読まない）
import { isEn, addEn } from './i18n.js';
if (isEn()) import('./i18n_oshi.js').then((m) => addEn(m.default)).catch(() => {});
// 標高の素材（行田）を支度で読ませ、手柄の点と右上の段にこの戦を入れる（共通の表は直さず、ここから足す）
BATTLE_ASSETS[ID] = Object.freeze([...assetsForBattle(''), 'dem_oshi']);
TEGARA_ON.add(ID);
const s = (n) => (rt) => (rt.flags.step ?? 0) >= n;
// 携帯の横（844）の右上の札に一行で入る長さ（十八字まで）
// 段の順（step）：1 力攻め　2 退く（軍議「水を入れる。」）　3 堤の普請（夜討ち）　4 堰（水を入れる）　5 舟から堤を守る　6 決壊・高所へ　7 切れ口の普請（行き詰まり）　8 開城
//   docs/oshi_spec_1109.md（kaito 11/9 夜「水を武器にしたのに城が落ちない」）。七月の総攻め（浅瀬・打って出・門前）の三段は外した（城へ突撃する戦にしない）
// K358（写真）：任務の「人足」は画面の言葉そろえ（screen_words.js）で「運ぶ人」になり崩れた。携帯の右上で語の途中で折れない短さに（11/18 クラウド・iMac）
const MISSIONS = ['浅瀬の土手から城の外の柵へ寄せる', '前衛を引き、本陣へ退く', '浅瀬の口で、堤を築く者を守る', '西の堰へ行き、水を入れる', '舟の城兵から、堤を守る', '丸墓山の高所へ皆を逃がす',
  '堤の切れ口で、塞ぐ者を守る', '佐間口で、城方の使者を迎える'];
// 12/25 09 UTC クラウド 忍城の持ち主 K1225OS（K1497 kaito 12/25「走っただけでミッションクリア…１０こミッションがあるなら１０チェック」）：
//   ②『前衛を引き、本陣へ退く』は柵の段の締めに丸墓山へ歩いて戻るだけの段（追い討ちの城兵は刃が浅く、討たずに着けば済）で、着いただけで〔済〕の印が出ていた。
//   右上の印の表では①と②を一つの行「城の外の柵へ寄せ、本陣へ退く」にまとめ、退いて本陣に着いた時に印を一つだけ出す（段の進み・台詞・兵の数と強さ・任務の一行 rt.obj は同じ）。?k1225os=0 で前
const K1225OS = !(typeof location !== 'undefined' && /[?&]k1225os=0\b/.test(location.search));
export const OSHI_ROW1 = '城の外の柵へ寄せ、本陣へ退く';
STAGES[ID] = K1225OS ? [[OSHI_ROW1], ...MISSIONS.slice(2).map((m, i) => [m, s(i + 3)])] : MISSIONS.map((m, i) => (i ? [m, s(i + 1)] : [m]));

let dem = null;
useTerrain('dem_oshi', (d) => { dem = d; });

const WK = wideOf('t10_oshi');
const XW = Math.round(190 * WK);                 // 見えない壁（東西南北 ±190。K834 で倍）
const CASTLE = { x: -95, z: -108 };              // 忍城の本丸（浮き城）
const BASIN = { x: -70, z: -80 };                // 城を囲む沼の中心
// 11/28 クラウド忍城の持ち主（act bot --mobile 228秒 夜の段★「すぐそばの夜討ちの足軽が六秒なにもしない」）：命三割半で本人から外した城兵は、
//   ほかに相手が無いと本人の傍で四秒立ち、四歩内の決まりでまた本人へ向き、また外され…と立ち尽くした→相手が無ければ本人から五歩退いて間合いを取る（構えて様子を見る）
// 12/01 K738 stall_kick 係 Mac（忍城 alloc_prof：update b_t10_oshi.js が30コマで 837KB・Math.min/max の箱 計 760KB・next ← update 369KB）：
//   update は大きすぎて速い形にならず、毎コマ全兵を巡る二つの引き戻しの小数が一つずつ箱になっていた。中身はそのまま小さな関数へ出す（同じ順・同じ答え）
function oshiEdgeKeep(rt) {
  const L = (rt.world?.def?.moveLim || 176) - 2; for (let ui = 0, UA = rt.army.units; ui < UA.length; ui++) { const u = UA[ui]; if (!u.alive || u.gone || !u.pos || u.isPlayer) continue; for (let k = 0; k < 2; k++) { const m = k ? u._farWant : u.moveTo; if (m && Number.isFinite(m.x) && (Math.abs(m.x) > L - 1 || Math.abs(m.z) > L - 1)) { m.x = Math.max(1 - L, Math.min(L - 1, m.x)); m.z = Math.max(1 - L, Math.min(L - 1, m.z)); } } const x = Math.max(-L, Math.min(L, u.pos.x)), z = Math.max(-L, Math.min(L, u.pos.z)); if (x !== u.pos.x || z !== u.pos.z) { u.pos.x = x; u.pos.z = z; u.warpedOnce = true; const g = u.group; if (g) for (let di = 0; di < 2; di++) { const d = di ? g.anchor : g.dest; if (d && Number.isFinite(d.x)) { d.x = Math.max(-L + 4, Math.min(L - 4, d.x)); d.z = Math.max(-L + 4, Math.min(L - 4, d.z)); } } } }
}
// 12/05 14時 UTC クラウド忍城の持ち主（物差し⑥ iPhone 横の写真 760秒：開城の段で本人が佐間口の土橋から沼へ外れ、地面 -3.1・水面 -0.95＝頭の上まで沈み、
//   画面に足元の輪だけが残った）→ 本人は胸より深い水（沼・切れた堤の水）へは入らない。今より深くなる一歩だけ戻し、深みから浅い方へは出られる。橋の上は足の高さで測る
function oshiDeepKeep(rt) {
  const F = rt.flags, u = rt.player?.u; if (!u || !u.alive || !u.pos || !F.lake) return;
  const x = u.pos.x, z = u.pos.z, y = u.pos.y;
  let d = 0;
  if ((x - BASIN.x) ** 2 + (z - BASIN.z) ** 2 < 108 * 108) d = F.lakeY - y;
  if (F.flood?.visible) { const fp = F.flood.position; if ((x - fp.x) ** 2 + (z - fp.z) ** 2 < 96 * 96) d = Math.max(d, F.floodY - y); }
  const L = F._pDry;
  if (d > 1.0 && L && d > L.d + 0.02 && (x - L.x) ** 2 + (z - L.z) ** 2 < 9) {
    u.pos.set(L.x, L.y, L.z); if (u.mesh) u.mesh.position.copy(u.pos);
    const v = rt.player.vel; if (v) { v.x = 0; v.z = 0; }
    return;
  }
  if (L) { L.x = x; L.y = y; L.z = z; L.d = d; } else F._pDry = { x, y, z, d };
}
function oshiWallKeep(rt) {
  for (let ui = 0, UA = rt.army.units; ui < UA.length; ui++) { const u = UA[ui];
    if (!u.alive || u.gone) continue;
    if (u.pos.x > XW) u.pos.x = XW; else if (u.pos.x < -XW) u.pos.x = -XW;
    if (u.pos.z > XW) u.pos.z = XW; else if (u.pos.z < -XW) u.pos.z = -XW;
  }
}
function oshiSpare(rt, u, P) {
  u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.aiT = 0; u._oshiSpare = rt.t + 4;
  // 11/29 07:30 UTC クラウド忍城の一時間の持ち主（act bot --mobile 355秒★「夜の段の終わり、正木丹波守が本人の三歩半の内で六秒なにもしない」＝十歩内に相手が無く、隊の攻めの下知で本人の傍へ戻った）→十歩に無ければ十八歩内の味方（区の足軽・人夫）へ
  u.target = rt.army.nearestEnemy(u, 10, (o) => !o.isPlayer && !o.fleeing) || rt.army.nearestEnemy(u, 18, (o) => !o.isPlayer && !o.fleeing) || null;
  if (!u.target) { const dx = u.pos.x - P.pos.x, dz = u.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1; u.moveTo = { x: P.pos.x + dx / d * 5.5, z: P.pos.z + dz / d * 5.5 }; }
}
const MARU = { x: 120, z: 74 };                  // 丸墓山古墳（三成の陣）
const KU = { x: 0, z: 0 };                       // 主人公の受け持つ堤の区
const CAMP = { x: 26, z: 34 };                   // 堤の外の陣（低い所＝堤が切れると水が来る）
const EVAC0 = { x: CAMP.x + 8, z: CAMP.z - 12 };  // 堤が切れた夜に人夫と兵を集める所（陣幕の囲いの外・丸墓山の側）
const WEIR = { x: -62.5, z: 24.4 };              // 川の水を入れる堰（樋門）の脇の堤の上（主人公が立って堰板を抜かせる所）
const WEIR_GATE = { x: -66, z: 24.6 };           // 堤を切り抜いた水路に立てた堰（樋門）
const SEKI_OFF = typeof location !== 'undefined' && /[?&]k1756seki=0(&|$)/.test(location.search);
const WEIR_CH = [[-67, 38], [WEIR_GATE.x, WEIR_GATE.z], [-68, 12]];   // 川の端から堤を抜けて沼へ落とす水路
const BREAK = { x: 14, z: -6 };                  // 堤が切れる所
const K1225NR = !(typeof location !== 'undefined' && /[?&]k1225nr=0\b/.test(location.search));
const K1225MW = !(typeof location !== 'undefined' && /[?&]k1225mw=0\b/.test(location.search));
const K1225SN = !(typeof location !== 'undefined' && /[?&]k1225sn=0\b/.test(location.search));
const K1225KB = !(typeof location !== 'undefined' && /[?&]k1225kb=0\b/.test(location.search));
const K1225CT = !(typeof location !== 'undefined' && /[?&]k1225ct=0\b/.test(location.search));
// 12/26 09 UTC クラウド 忍城の持ち主 K1226CW（K1497・act bot 描かず --mobile POSLOG 4戦：『丸墓山の高所へ皆を逃がす』の本人の討 0・2・3・4、命は段の間ずっと100。
//   堤の上の城兵は出た時から四〜五人で、一太刀が軽く〔dmgMult 0.35〕、三十秒で引くので、本人は骨を折らずに過ぎていた）：城兵を八人〔侍一・足軽七・KEEP の八と同じ〕にし、
//   一太刀を 0.5 に。三十秒で引くのは三人以下になった時だけ、四人以上立つ間は六十秒まで引かない。?k1226cw=0 で前
const K1226CW = !(typeof location !== 'undefined' && /[?&]k1226cw=0\b/.test(location.search));
// 12/26 11 UTC クラウド 忍城の持ち主 K1226CX（K1497・09 UTC の【未】：K1226CW の後も本人の命は段の間ほぼ100。堤の上の城兵の半ば余りが本人でなく
//   後ろの人足・兵を狙っていた）：本人が城兵に出会った後は、本人の二十m 内で手の空いた者・人足や兵を狙う者を、本人を狙う者が四人になるまで本人へ向ける
//   （人数・強さ・引く時は同じ。斬りかけ・組み合いの最中の者は替えない）。?k1226cx=0 で前
const K1226CX = !(typeof location !== 'undefined' && /[?&]k1226cx=0\b/.test(location.search));
// 12/26 11 UTC クラウド 忍城の持ち主 K1226NT（K175・act bot --mobile 1128 の★★ 275秒 夜：口の印〔寄せる夜討ちの塊〕に着いた直後にその夜討ちが崩れて退き、
//   段も札も台詞も変わらず六秒なにも起きなかった）：夜討ちの組が崩れて城へ退く時、本人が口の三十m 内にいれば一声かける（組ごとに一度・数と強さは同じ）。?k1226nt=0 で前
const K1226NT = !(typeof location !== 'undefined' && /[?&]k1226nt=0\b/.test(location.search));
const FORD = { x: -30, z: -34 };                 // 城の口へ続く浅瀬の手前
const GATE = { x: -72, z: -84 };                 // 城の口
const SATAKE = { x: -130, z: 39 };               // 佐竹義宣の手（堰の西・堤の外と川の間。沼にも切れた堤の水にも入らない）
const START = { x: -8, z: 6 };                  // 堤の上（前は外の法の下で、堤の背に隠れて沼の水が見えなかった）
// 石田堤：沼の南東を弧に囲む。区は (−30,20)〜(30,−20)
const DIKE = [[-200, 12], [-110, 30], [-30, 20], [30, -20], [56, -90], [62, -200]];
const DIKE2 = [[30, -20], [76, 28], [MARU.x - 13, MARU.z - 11]];   // 石田堤は丸墓山につながる（docs/battle_refs/t10_oshi.md）
const EVAC_PINS = [{ x: 58, z: 9 }, { x: DIKE2[1][0], z: DIKE2[1][1] }, { x: DIKE2[2][0], z: DIKE2[2][1] }];
const dikeD = (x, z) => Math.min(distToPolyline(x, z, DIKE), distToPolyline(x, z, DIKE2));
// 忍城の縄張り（正保城絵図・行田市郷土博物館の模型）：沼に浮かぶ島の曲輪を木橋で結ぶ。石垣は無く、縁は土塁、上に狭間の板塀。天守は無い（御三階櫓は1702年）
const HON = { x: CASTLE.x, z: CASTLE.z, r: 12 };   // 本丸
const NI = { x: -78, z: -90, r: 8.5 };             // 二の丸（南東の縁に佐間口＝城の口）
const SAN = { x: -118, z: -96, r: 9 };             // 三の丸
const SUWA = { x: -102, z: -80, r: 7 };            // 諏訪曲輪
const TEN = { x: -70, z: -120, r: 7 };             // 天神曲輪
const ISLES = [HON, NI, SAN, SUWA, TEN];
const BRIDGES = [[NI, HON], [SAN, HON], [SUWA, HON], [TEN, HON], [SUWA, NI]];
const ISLE_TOP = 0.5;                             // 島の上は水を入れた後の水面より一尺ほど高いだけ（低い沼城）
const rimPt = (I, J, k = 0) => { const a = Math.atan2(J.z - I.z, J.x - I.x), r = I.r + k; return [I.x + Math.cos(a) * r, I.z + Math.sin(a) * r]; };
const BRIDGE_SEGS = BRIDGES.map(([I, J]) => [rimPt(I, J, -1), rimPt(J, I, -1)]);
const ISLE_GAPS = [...BRIDGES.flatMap(([I, J]) => [rimPt(I, J, -1.6), rimPt(J, I, -1.6)]), [GATE.x - 1.1, GATE.z - 1.1]];
const RIVER = [[-200, 64], [-130, 52], [-66, 36]];
const LAKE_LO = -2.3, LAKE_MID = -1.45, LAKE_HI = -0.6, LAKE_AFTER = -0.95;   // 水位の段：沼（始め）→ 堰を切った日 → 一面の湖（浮き城）→ 堤が切れて少し引く            // 沼の水面（堰を切る前・後）。前は -3.1 で沼の底とほぼ同じ高さになり、始めに水が見えなかった
const FLOOD_LO = -0.4, FLOOD_HI = 1.25;          // 11/7：前の 1.75 は胸まで浸かり、逃げる八十秒をのろのろ歩くだけになった（critic60）。膝から腿ほどに          // 堤が切れた後の陣の水面
const REAL_CAP = Math.min(200, REALCAP_Q || Infinity);   // ?realcap（device_tier.js）
const FRONT = { x: GATE.x + 7, z: GATE.z + 7 };     // 佐間口の門の前（浅瀬の土橋の端）
// 12/24 02 UTC クラウド 忍城の持ち主（act bot 描かず 4戦の堰の段の本人の討 3・1・4・0）：堰へ寄せる城兵は本人の目の前に立つので共通の湧きの隠し（spawn_hide）が
//   79〜191m 先へ立て直し、歩いて来る間に「寄せが出て四十五秒」「堰を九十秒守った」の時計が尽き、着いてすぐ退いた。味方の新手も先に四人斬った。
//   時計は寄せが本人の十二m に入ってから数え（四十五秒・六十秒。入らなくても守り百二十秒で退く）、入って本人が二人討つか三十秒たつまでは本人でない刃に八倍固く、
//   時が飛ぶ所で前の段の味方の新手を引き揚げる。?k1224wm=0 で前
const K1224WM = !(typeof location !== 'undefined' && /[?&]k1224wm=0\b/.test(location.search));
const K1224WP = !(typeof location !== 'undefined' && /[?&]k1224wp=0\b/.test(location.search));
const K1225WY = !(typeof location !== 'undefined' && /[?&]k1225wy=0\b/.test(location.search));
const K1225BN = !(typeof location !== 'undefined' && /[?&]k1225bn=0\b/.test(location.search));
// 12/24 09 UTC クラウド 忍城の持ち主（act bot --mobile 0911-2 151秒 退く段 ★★「城から出た新手 5人が (-102,-87) で一点に重なって止まる・号令 retreat・行き先13m・散らし 1秒前」）：
//   退く段で城へ引く城方の新手は、本人の五十五m より遠く・十m 内に敵がいなければ城へ入った事にして下げる（重なりを散らし直す毎秒の手間も無くなる・段の数・敵の数は同じ）。?k1224rt=0 で前
const K1224RT = !(typeof location !== 'undefined' && /[?&]k1224rt=0\b/.test(location.search));
const K1212WS = !(typeof location !== 'undefined' && /[?&]k1212ws=0\b/.test(location.search));   // 堰の段は命三割半で本人を狙う寄せを一人に
const K1212RK = !(typeof location !== 'undefined' && /[?&]k1212rk=0\b/.test(location.search));   // 夜討ちの段は本人が三人討つまで時で進まない
const K1223MP = !(typeof location !== 'undefined' && /[?&]k1223mp=0\b/.test(location.search));   // 切れ口の寄せは浅瀬の口から出る（端の群れへ移さない）
const K1223MC = !(typeof location !== 'undefined' && /[?&]k1223mc=0\b/.test(location.search));   // 切れ口の時の寄せは前の寄せが四人を切ってから（重ねない）
const K1223MV = !(typeof location !== 'undefined' && /[?&]k1223mv=0\b/.test(location.search));   // 切れ口の寄せは土手を辿る間、囲みの矢玉にも固く
const K1224SK = !(typeof location !== 'undefined' && /[?&]k1224sk=0\b/.test(location.search));   // 柵の段の石田勢の先手を上限で削らない
const K1224TK = !(typeof location !== 'undefined' && /[?&]k1224tk=0\b/.test(location.search || ''));
// 12/25 11 UTC クラウド 忍城の持ち主 K1225VZ（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」は一切禁止）：
//   戦の最中に兵を消す四か所（退く新手の五十五m・門の前に着いた夜討ちの残り・浅瀬へ逃げる切れ口の寄せ・鬨の城兵の残り）を、画面の外か霧の奥の兵だけにする。
//   画面の中の者は消さずに歩かせ続け、カメラが外れた時に消す（鬨の城兵の画面の中の者は撃たせない）。?k1225vz=0 で前
const K1225VZ = !(typeof location !== 'undefined' && /[?&]k1225vz=0\b/.test(location.search || ''));
// 12/25 14 UTC クラウド 忍城の持ち主 K1225RJ（台帳 15846：三度目の夜討ちが迎撃に替わった所＝口の三十六〜四十三m に持ち場（anchor）を残したまま止まり、
//   本人を狙う者が二人→〇人に戻って本人は口で七秒余り敵0）：本人が口の十八歩内の土手で待つ間、迎撃の夜討ちの持ち場が口の十六歩より遠ければ、持ち場を口の城の側三歩へ移す
//   （組ごと口へ寄せ切る。数・強さ・狙いの上限は同じ）。?k1225rj=0 で前
const K1225RJ = !(typeof location !== 'undefined' && /[?&]k1225rj=0\b/.test(location.search || ''));
const K1225RA = !(typeof location !== 'undefined' && /[?&]k1225ra=0\b/.test(location.search || ''));   // 夜の段で口の印に着き直したら歩いている夜討ちを駆けさせる
const K1225BS = !(typeof location !== 'undefined' && /[?&]k1225bs=0\b/.test(location.search || ''));   // 舟の段の命四割五分の下は名のある将も本人から外す
const K1226WN = !(typeof location !== 'undefined' && /[?&]k1226wn=0\b/.test(location.search || ''));
const unseenVZ = (rt, u) => !K1225VZ || !inViewSpot(rt, u.pos.x, u.pos.z, 1.5);
// 12/26 03 UTC クラウド 忍城の持ち主 K1226WD（全アカウントの一番の禁止「映っている兵が近づくと消える」）：段が替わる所（堰・大雨・切れ口）で
//   夜討ちの残り・浅瀬の口の新手・味方の新手・寄せの残りを、本人の移し（暗転）のボタンを待つ前に画面の中でもその場で消していた。
//   画面の外の者は今まで通りすぐ外し、画面の中の者は刃を引かせて（敵は城へ退かせて）残し、画面の外へ出た時に update（K1226WN の見張り）で外す。?k1226wd=0 で前
const K1226WD = !(typeof location !== 'undefined' && /[?&]k1226wd=0\b/.test(location.search || ''));
function hideOff(rt, u) {
  if (!K1226WD || unseenVZ(rt, u)) { rt.army.despawn(u); return; }
  u.target = null; u.atk = null; u.swing = null; u.charging = false; u.noTarget = true;
  if (u.team !== rt.player.u.team) u.fleeing = true;
  if (u._wnQ) return; u._wnQ = 1;   // 毎コマ呼ぶ所（舟の段の水際）でも見張りの列へ二度入れない
  const F = rt.flags; (F._wnHide || (F._wnHide = [])).push(u);
}
// 12/26 07 UTC クラウド 忍城の持ち主 K1226KF（全アカウントの一番の禁止「映っている兵が近づくと消える」）：舟の段（t10_oshi/kobune.js）と開城の段（t10_oshi/kaijo.js）で
//   堰の寄せの残り・水際へ退いた城兵・着けない舟の乗り手・大雨へ移る時の舟の城兵と鉄砲・開城の始めに城の三十m の外にいる城方（切れ口の寄せの残り＝本人の目の前）を
//   rt.army.despawn でその場で消していた（開城の移しはボタン待ちで暗転が無い）。hideOff と同じく画面の外の者だけすぐ外し、画面の中の者は退かせて画面の外へ出てから外す。?k1226kf=0 で前
const K1226KF = !(typeof location !== 'undefined' && /[?&]k1226kf=0\b/.test(location.search || ''));
// 12/26 06 UTC クラウド 忍城の持ち主 K1226WK（全アカウントの一番の禁止「映っている兵が近づくと消える」）：夜の段へ移る所（chikara.js startNight・night()）で
//   柵の守り・城の新手・鬨の城兵・追い討ち・鉄砲・味方の組と序の行軍の列を rt.army.despawn でその場で消していた。移しのボタンを押さずに石田堤へ歩いて着いた時は
//   暗転が無く、画面の中の兵が目の前で消える。K1226WD の hideOff と同じく、画面の外の者だけすぐ外し、画面の中の者は刃を引かせて（敵は城へ退かせて）画面の外へ出てから外す。?k1226wk=0 で前
const K1226WK = !(typeof location !== 'undefined' && /[?&]k1226wk=0\b/.test(location.search || ''));
const K1223CK = !(typeof location !== 'undefined' && /[?&]k1223ck=0\b/.test(location.search));   // 戦の途中の寄せの組は本物の兵の上限（K1270）で二人に削らない
const K1223RD = !(typeof location !== 'undefined' && /[?&]k1223rd=0\b/.test(location.search));   // 夜討ちは土手を辿る間 本人でない刃と矢玉に固く（本人の獲物を味方が先に斬らない）
const K1223MQ = !(typeof location !== 'undefined' && /[?&]k1223mq=0\b/.test(location.search));   // 切れ口の段：寄せが本人に十秒来なければ次の寄せ
const K1212MK = !(typeof location !== 'undefined' && /[?&]k1212mk=0\b/.test(location.search));   // 切れ口の段は本人が四人討つまで進まない
const K1220EG_OFF = typeof location !== 'undefined' && /[?&]k1220eg=0\b/.test(location.search);   // 兵の数が増えたコマは端へすぐ引き戻す
const K1219E_OFF = typeof location !== 'undefined' && /[?&]k1219e=0\b/.test(location.search);   // 沼の前の段でも戦場の端へ引き戻す
const K1219G_OFF = typeof location !== 'undefined' && /[?&]k1219g=0\b/.test(location.search);   // 門の口から本人でない兵を押し出す速さ（0.2歩／コマ）
// 12/12 12時 クラウド 忍城の持ち主（台帳 段3・段7 の本人の討ちの薄さ・味方が先に斬る）：切れ口への寄せは、本人でない兵の刃にだけ三倍固く（共通の defMultNpc）＝普請の守りが受け止め、討つのは本人（夜討ちにも当てたが act bot 2戦で段3の討 0・0 に減ったので外した）。?k1212np=0 で前
const K1212NP = !(typeof location !== 'undefined' && /[?&]k1212np=0\b/.test(location.search));
const K1212GD = !(typeof location !== 'undefined' && /[?&]k1212gd=0\b/.test(location.search));   // 夜討ちの段は本人が三人討つまで区の足軽の刃を浅く
const K1212NF = !(typeof location !== 'undefined' && /[?&]k1212nf=0\b/.test(location.search));   // 夜討ちの列が浅瀬の手前で待つ間、遅れた兵を口の本人へ掛からせる
const K1212MF = !(typeof location !== 'undefined' && /[?&]k1212mf=0\b/.test(location.search));   // 切れ口の段の四討ちの待ちの間は命一割で止める
const K1212KB = !(typeof location !== 'undefined' && /[?&]k1212kb=0\b/.test(location.search));   // 舟の段は命六割を切ったら本人を狙う城兵を近い二人まで
const K1212NV = !(typeof location !== 'undefined' && /[?&]k1212nv=0\b/.test(location.search));   // 夜の段は浅瀬の口の本人へ塀の鉄砲（K826）を撃たせない
const K1212NV2 = !(typeof location !== 'undefined' && /[?&]k1212nv2=0\b/.test(location.search));   // 夜の段は塀の鉄砲の撃つなを放ちの後もかけ直し、沼へ出た本人も撃たない
const K1212RI = !(typeof location !== 'undefined' && /[?&]k1212ri=0\b/.test(location.search));   // 夜討ちが退き終えて寄せる者が無ければ三人討ちの待ちをやめて堰の段へ
const K1212RI2 = !(typeof location !== 'undefined' && /[?&]k1212ri2=0\b/.test(location.search));   // 夜討ちが出揃った後、口の四十歩内の残りは本人へ掛かり、外の残りは城へ退く
const K1212RM = !(typeof location !== 'undefined' && /[?&]k1212rm=0\b/.test(location.search));   // 夜の段、道の途中で本人と八歩内に出会った夜討ちの者はその場で本人へ掛かる
const K1212RA = !(typeof location !== 'undefined' && /[?&]k1212ra=0\b/.test(location.search));   // 夜の段、迎撃に替わったのに城の口の前で止まった夜討ちを口の本人へ寄せる
const K1224YB = !(typeof location !== 'undefined' && /[?&]k1224yb=0\b/.test(location.search));   // 夜の段の堤の番と区の足軽の足しを上限で削らない
const K1212TN = !(typeof location !== 'undefined' && /[?&]k1212tn=0\b/.test(location.search));   // 退く段は味方の新手を補充しない
// 12/12 23時 UTC クラウド 忍城の持ち主（act bot 2202-3 713秒・2240 656秒「決壊の段で印に着いて六秒なにも起きない」）：堤の登り口の印は六歩内でしか次へ移らず、
//   十歩で着いたまま脇を抜けると印が残った。丸墓山の頂でも組を待つ八秒は声が無かった→登り口は十歩で次へ・頂に着いたらすぐ呼ぶ声・待ちは五秒（?k1212fp=0 で前）
const K1212FP = !(typeof location !== 'undefined' && /[?&]k1212fp=0\b/.test(location.search));
const FP_R = K1212FP ? 10 : 6;
const K1212RP = !(typeof location !== 'undefined' && /[?&]k1212rp=0\b/.test(location.search));   // 夜の段、道の点の手前で止まった夜討ちを口の本人へ寄せる
const OSHI_CONE = typeof location !== 'undefined' && /[?&]k1756cone=1(&|$)/.test(location.search);
const OSHI_NOWET = typeof location !== 'undefined' && /[?&]oshiwet=0(&|$)/.test(location.search);   // 夜の段の区の鉄砲・弓の水越しの射ちを切る
const OSHI_NOHELP = typeof location !== 'undefined' && /[?&]oshihelp=0(&|$)/.test(location.search);   // 夜と切れ口の段の区の刃の者が綱の外の寄せへ出るのを切る
const RAIDAT = { x: KU.x - 14.5, z: KU.z - 15.5 };  // 夜討ちを受け止める浅瀬の口（区の足軽が出て迎える所）。11/8 critic60：浅瀬の土手の上へ（前は土手から六歩外れ、沼の中で斬り合った）
const INSIDE = { x: GATE.x - 3.2, z: GATE.z - 3.2 }; // 門の内の枡形（打って出た手が出入りする所。寄せ手は入らない）
const WEIR_RAID = { x: FORD.x, z: FORD.z };           // 堰への城兵も浅瀬から出る。沼の底から堤の急斜面へ直進させない
const CUT_AT = { x: 76, z: 28 };
// ⑦ 切れ口：③で堤が切れた所。人足が土俵を積んで塞ぐ。城兵は浅瀬の土手から寄せる
const MEND_AT = { x: BREAK.x - 3.5, z: BREAK.z - 4.5 };
// ③ 伸びていく堤：区の両の先（西の川寄りと南）は、始めは低い自然堤防だけ。普請で土手が一区ずつ立ち上がり、半円の囲みがつながる
const DIKE_NEAR = DIKE.slice(1, 5);
const DIKE_FAR = [[DIKE[0], DIKE[1]], [DIKE[4], DIKE[5]]];
// ⑥ 取り残された者（負傷兵・使番・馬を引く者）。逃げる途中で寄ると付いて来る
const STRANDED = [{ x: 52, z: 40 }, { x: 70, z: 58 }, { x: 44, z: 54 }];                     // ③ 堤を切った城兵が、丸墓山への道の堤の上で待ち構える所

const HOJO = { armor: 0x2c2620, lace: 0x3a2c22, flag: 'narita' };   // 11/8 critic60（BR・四3）：茶の縅で兜の錣が土の塊に見えた。縅を黒に近い焦げ茶に   // 城方は北条方だが、旗は成田氏の月下三引両
const ISHI = { armor: 0x24221f, lace: 0x3a3a4a, flag: 'ishida' };
const SANADA = { armor: ISHI.armor, lace: ISHI.lace };              // 旗は家（sanada_kuro）の六文銭
// 隊の家（11/5 fix3）：隊旗・名札の紋・兵の声の家は隊の家から引く。北条（三つ鱗）・豊臣（桐）の家のままだと、成田の城兵に三つ鱗の隊旗、石田・浅野・真田の手に桐の隊旗が立ち、
//   城兵の声が「北条の兵」になった。家の表に無い成田と、黒の真田（表の真田は大坂の赤備え）だけ、この戦から足す（共通の表は直さない）
if (!FACTION.narita) FACTION.narita = { ...FACTION.hojo, flag: 'narita' };
if (!FACTION.sanada_kuro) FACTION.sanada_kuro = { ...FACTION.tokugawa, flag: 'sanada' };
// 名札と陣羽織の紋（GENERALS の mon）：天正十八年の真田昌幸は独り立ちの大名で六文銭（表は武田の家来の頃の割菱）。大谷・成田長親は紋が空いていた
//   具足の表（KACCHU）の紋も同じに（年代の具足 eraKacchu が表の紋で兵の look.mon を上書きし、昌幸と供の侍の胴が割菱になった）
for (const [nm, m] of [['真田昌幸', 'sanada'], ['大谷吉継', 'otani'], ['成田長親', 'narita']]) for (const T of [GENERALS, KACCHU]) if (T[nm] && (!T[nm].mon || T[nm].mon === 'none' || T[nm].mon === 'takeda')) T[nm].mon = m;
const dress = (list, lk) => list.map((e) => ({ ...e, o: { ...lk, ...(e.o || {}) } }));
const live = (g) => !!g && g.units.some((u) => u.alive && !u.gone);
// 12/23 04 UTC クラウド 忍城の持ち主（act bot --mobile 0417 の491秒★★「行き先の印に着いても六秒なにも起きない」・POSLOG で舟の段）：
//   深手で這う者（lethal.js の woundAid：alive のまま dying・noTarget・三十〜五十秒）を「寄せている組」に数え、討てない這う者のため
//   舟の段の終わりと次の寄せが止まり、印も這う者の岸を指したまま本人が立ち尽くした→這う者は戦う者に数えない。?k1223wd=0 で前
const K1223WD = !(typeof location !== 'undefined' && /[?&]k1223wd=0\b/.test(location.search));
const fighting = (g) => !!g && !g.routed && (!!g._oshiQ || g.units.some((u) => u.alive && !u.gone && !u.fleeing && !(K1223WD && u.dying)));   // _oshiQ：一コマ二人ずつ組む間（夜討ち）も寄せている組に数える
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
const sm = (t) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const aliveReal = (rt) => rt.army.units.reduce((n, u) => n + (u.alive && !u.gone ? 1 : 0), 0);

// 共通の見通しは「柵」を透かすが、忍城の同名の構造物は不透明な板塀。
// 塀を越えて見える兵は残し、板に胴が隠れる兵の印だけを止める。
// 11/21 クラウド 忍城の持ち主（act bot 708秒 flood・789秒 mend ★★「石田の先手 二 一の12人が丸墓山の裾 (115,69) の一点に重なって止まる」）：
//   決壊の後も布陣の表の寄せ手の塊が「かかれ」のまま水の向こうの城方へ詰め、水際で押し合って一点に固まった。
//   堤が切れたら寄せ手の塊は丸墓山の高みへ退き（史実も陣は水に浸かり、寄せ手は丸墓山などの高所へ逃れた）、
//   水と反対の斜面に塊ごと間を空けて並び、水の方を向いて待つ。以後は起こさない（def.fujinWakeHold）
function fjToHill(rt) {
  const F = rt.flags, my = rt.player?.u?.team ?? 0;
  const list = (F._fj || []).filter((g) => g && g.units && g.team === my && !g.routed && g.count > 0);
  const fc = { x: CAMP.x + 14, z: CAMP.z + 10 }, away = Math.atan2(MARU.x - fc.x, MARU.z - fc.z), n = list.length;
  const L = (rt.world?.def?.moveLim || 176) - 12;
  list.forEach((g, i) => {
    const a = away + (n > 1 ? i / (n - 1) - 0.5 : 0) * 2.6, r = 22 + (i % 3) * 8;
    const x = Math.max(-L, Math.min(L, MARU.x + Math.sin(a) * r)), z = Math.max(-L, Math.min(L, MARU.z + Math.cos(a) * r));
    g._fjWoke = true; g.order = 'hold'; g.stay = true; g.fixed = false; g.focus = null; g.dest = null; g.path = null; g.onArrive = null;
    g.anchor = { x, z }; g.facing = Math.atan2(fc.x - x, fc.z - z); g.aggro = 10; g.seekRange = 12;
  });
}

function boardSightBlocked(rt, a, p, ay, by) {
  const dx = p.x - a.x, dz = p.z - a.z;
  for (const st of rt.army.structs || []) {
    if (!st.alive || st.kind !== '板塀' || !st.seg) continue;
    const [ax, az, bx, bz] = st.seg, sx = bx - ax, sz = bz - az;
    const den = dx * sz - dz * sx;
    if (Math.abs(den) < 1e-8) continue;
    const qx = ax - a.x, qz = az - a.z;
    const t = (qx * sz - qz * sx) / den, u = (qx * dz - qz * dx) / den;
    if (t <= 0 || t >= 1 || u < 0 || u > 1) continue;
    const ground = rt.world.heightAt(ax + sx * u, az + sz * u), y = ay + (by - ay) * t;
    if (y >= ground && y <= ground + 2.4) return true;
  }
  return false;
}

// 夜討ちと切れ口の城兵は、退く時も来た浅瀬を戻る。
// fleeing の兵は隊の dest を使わず固定方向へ逃げるため、近景・遠景共通の退路を渡す。
function retreatWay(army, u, goal) {
  const path = u.group?.oshiRetreat;
  if (!path || !u.fleeing) return goal;
  let i = u.oshiRetreatIdx;
  if (i == null) {
    let best = Infinity;
    i = 1;
    for (let j = 1; j < path.length; j++) {
      const a = path[j - 1], b = path[j], dx = b[0] - a[0], dz = b[1] - a[1];
      const k = Math.max(0, Math.min(1, ((u.pos.x - a[0]) * dx + (u.pos.z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(u.pos.x - a[0] - dx * k, u.pos.z - a[1] - dz * k);
      if (d < best) { best = d; i = j; }
    }
  }
  while (i < path.length - 1 && Math.hypot(u.pos.x - path[i][0], u.pos.z - path[i][1]) < 3) i++;
  u.oshiRetreatIdx = i;
  const q = u.oshiRetreatWant || (u.oshiRetreatWant = { x: 0, z: 0 });
  q.x = path[i][0]; q.z = path[i][1];
  return q;
}

// ---- 地形 ----
// 夜の普請の松明の列（堤の上を何千の人足が行き交う遠景）。一つの点の群れで一回で描く（兵の絵の板は置かない）。本人の区の近くは本物の人夫と足軽に任せる
function torchLine(rt, on) {
  let T = rt.flags.torchLine;
  if (!on) { if (T) T.visible = false; return; }
  if (!T) {
    const pts = [];
    for (const L of [DIKE, DIKE2]) for (let i = 0; i + 1 < L.length; i++) {
      const [ax, az] = L[i], [bx, bz] = L[i + 1], n = Math.floor(Math.hypot(bx - ax, bz - az) / 2.6);
      for (let k = 0; k < n; k++) {
        const t = (k + Math.random()) / n, x = ax + (bx - ax) * t + (Math.random() - 0.5) * 2.4, z = az + (bz - az) * t + (Math.random() - 0.5) * 2.4;
        if (Math.abs(x) > XW + 20 || Math.abs(z) > XW + 20 || Math.hypot(x - KU.x, z - KU.z) < 16) continue;
        pts.push(x, rt.world.heightAt(x, z) + 1.9 + Math.random() * 0.4, z);
      }
    }
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.25, 'rgba(255,170,70,0.85)'); gr.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    T = rt.flags.torchLine = new THREE.Points(geo, new THREE.PointsMaterial({ size: 1.9, color: 0xffa048, map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    T.name = '堤の松明の列'; T.frustumCulled = false; rt.scene.add(T);
  }
  T.visible = true;
}

function base(x, z) {
  let h = 1 + 0.25 * Math.sin(x * 0.045 + 0.7) * Math.cos(z * 0.038) + 0.15 * Math.sin(x * 0.13 - z * 0.09);
  // 沼：城のまわりが低い（堰を切ると水が溜まる）
  const rb = Math.hypot(x - BASIN.x, z - BASIN.z);
  h -= 4.2 * (1 - sm((rb - 78) / 24));
  // 浮き城：沼の中の島の曲輪。縁に土塁を盛り、門と橋の口だけ切る
  for (const I of ISLES) {
    const d = Math.hypot(x - I.x, z - I.z);
    if (d > I.r + 6) continue;
    const k = 1 - sm((d - I.r) / 2.5);
    h = h * (1 - k) + ISLE_TOP * k;
    let cut = 1;
    for (const [px, pz] of ISLE_GAPS) cut = Math.min(cut, sm((Math.hypot(x - px, z - pz) - 1.6) / 1.6));
    h += 2.1 * (1 - sm(Math.abs(d - (I.r - 1.6)) / 2.2)) * cut;   // 11/7：土塁を人の背ほどに（前の 1.3 は板塀の下に隠れ、土塁が見えなかった）
  }
  // 城の口へ続く浅瀬（水を入れた後も膝ほど）と、島を結ぶ木橋の下の土の道（橋の下は浅い）
  const dc = distToPolyline(x, z, [[GATE.x, GATE.z], [FORD.x, FORD.z], [KU.x - 8, KU.z - 8]]);
  h = Math.max(h, (LAKE_HI - 0.35) * (1 - sm((dc - 3) / 4)) + h * sm((dc - 3) / 4));
  for (const [a, b] of BRIDGE_SEGS) { const db = distToPolyline(x, z, [a, b]); if (db < 5) h = Math.max(h, (LAKE_HI - 0.5) * (1 - sm((db - 1.5) / 3)) + h * sm((db - 1.5) / 3)); }
  // 丸墓山（日本一の円墳・直径約百五m・高さ約十九m・頂が平ら）と、東の小高い台。
  //   11/7：前は頂の半径五・裾まで二十四の円すいで、尖った高い山に見えた（critic60）。頂の平らを半径十四、裾を半径三十六に広げ、高さ十二（直径と高さの比を実の五・五に近く）
  const dm = Math.hypot(x - MARU.x, z - MARU.z);
  h += 12 * (1 - sm((dm - 14) / 22)) + 2 * gauss(x, z, MARU.x + 30, MARU.z + 30, 2400);
  // 石田堤：土を盛った長い土手（上は三歩ほどの平ら）。丸墓山まで伸びる
  //   区の両の先（DIKE_FAR）は低い自然堤防だけ。普請で立つ土手は形（farDike）で見せる
  const dn = Math.min(distToPolyline(x, z, DIKE_NEAR), distToPolyline(x, z, DIKE2)), df = Math.min(distToPolyline(x, z, DIKE_FAR[0]), distToPolyline(x, z, DIKE_FAR[1]));
  h += Math.max(3.6 * (1 - sm((dn - 1.6) / 5)), 1.0 * (1 - sm((df - 2) / 6)));
  // 堰の水路：堤をここだけ切り、川の底の高さまで掘る（前は堰の形が無く、堤の上に立つだけで「堰を切った」になった）
  const dw = distToPolyline(x, z, WEIR_CH);
  if (dw < 4.5) { const k = sm((dw - 1.4) / 2.6); h = Math.min(h, h * k - 1.05 * (1 - k)); }
  // 川筋
  const dr = distToPolyline(x, z, RIVER);
  h -= 1.6 * (1 - sm((dr - 2) / 5));
  // 12/30 b11（K1756-111）：堰より川の側は水路の底が川の深みまで抜けて、ためた水が宙に浮いた。底を堰の底に揃え、両岸と川の端を盛って水をためる（?k1756seki=0 で前）
  if (!SEKI_OFF && dw < 6 && z > WEIR_GATE.z + 0.3) { const k = 1 - sm((dw - 4) / 2); h = Math.max(h, (-1.05 + 1.75 * sm((dw - 1.4) / 1.2)) * k + h * (1 - k)); }
  return h;
}
// 12/25 K1325（試し遊び #1）：佐間口の門から堤の区までの土手を、切れ目の無い畦道にする（訳と作りは t10_oshi/michi.js）。
//   地面の格子は一辺 groundHalf*2/144（def の groundHalf と同じ式）。標高の細かな起伏を足した後で上げる。?k1225om=0 で前
const K1225OM = !(typeof location !== 'undefined' && /[?&]k1225om=0\b/.test(location.search));
const MICHI = K1225OM ? makeMichi(Math.round(180 * WK), Math.round(180 * WK) * 2 / 144) : null;
function height(x, z) {
  let h = base(x, z);
  if (dem) h += demDetail(dem, x, z, { xy: 8, win: 60, scale: 0.12 });
  return MICHI ? MICHI.lift(x, z, h) : h;
}

// 人夫の背の土俵（堤を築く土を詰めた藁の俵を二つ、縄で背負う）。形は全員で共用する
let dohyo = null;
function dohyoLoad() {
  if (dohyo) return dohyo;
  const parts = [];
  for (const [y, z] of [[1.3, -0.3], [1.52, -0.36]]) {
    const b = new THREE.CylinderGeometry(0.17, 0.17, 0.58, 9, 2); const p = b.attributes.position;
    for (let v = 0; v < p.count; v++) { const k = Math.abs(p.getY(v)) > 0.2 ? 0.72 : 1; p.setX(v, p.getX(v) * k); p.setZ(v, p.getZ(v) * k); }   // 俵の両端をすぼめる
    b.computeVertexNormals(); b.rotateZ(Math.PI / 2); b.translate(0, y, z);
    parts.push(paint(b, 0xa58a55));
    for (const x of [-0.17, 0.17]) { const r = new THREE.TorusGeometry(0.172, 0.014, 4, 10); r.rotateY(Math.PI / 2); r.translate(x, y, z); parts.push(paint(r, 0x5e4a2c)); }
  }
  dohyo = mergeGeometries(parts, false); for (const g of parts) g.dispose();
  return dohyo;
}

// ---- 沼と葦：水面は形一つずつ。上げ下げは位置だけ（毎コマ new しない） ----
function waters(rt) {
  const F = rt.flags;
  // 沼の水面は川と同じ作り（空を映す・風のさざ波）。夜も月明かりの空が映り、地面と見分けられる
  const lakeMat = rippleWater(liteMat({ color: 0x6a7a78, roughness: 0.2, metalness: 0, envMapIntensity: 0.8 }), 0.6, 0.8, 3.5, rt.world.hemi?.color, false, null, null, false, true);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(108, 128), lakeMat);   // 11/8 critic60 八1：48 角では水の縁がぎざぎざの多角形に見えた
  lake.rotation.x = -Math.PI / 2; lake.position.set(BASIN.x, LAKE_LO, BASIN.z); lake.renderOrder = 2;
  rt.scene.add(lake);
  // 切れた堤から来る水：沼と同じ水の作り（空を映す・さざ波）で、泥の濁りの色。前は茶色の平たい板一枚で、水に見えなかった
  const floodMat = rippleWater(liteMat({ color: 0x5a5242, roughness: 0.25, metalness: 0, envMapIntensity: 0.6 }), 0.9, 1.2, 3.5, rt.world.hemi?.color, false, null, null, false, true);
  const flood = new THREE.Mesh(new THREE.CircleGeometry(96, 128), floodMat);
  flood.rotation.x = -Math.PI / 2; flood.position.set(CAMP.x + 14, FLOOD_LO, CAMP.z + 10); flood.visible = false; flood.renderOrder = 2;
  rt.scene.add(flood);
  // 切れた堤から落ちる濁り水（板一枚）
  const fall = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.2), floodMat);
  fall.position.set(BREAK.x + 2, rt.world.heightAt(BREAK.x, BREAK.z) + 0.8, BREAK.z + 2);
  fall.rotation.set(-0.9, Math.atan2(1, 1), 0); fall.visible = false;
  rt.scene.add(fall);
  F.lake = lake; F.flood = flood; F.fall = fall; F.lakeY = LAKE_LO; F.floodY = FLOOD_LO;
  // 堰の水路の水：川の側は初めから、沼の側は堰板を抜いてから
  const ch = (a, b, y, w = 3.2) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = new THREE.Mesh(new THREE.PlaneGeometry(w, L), lakeMat);
    m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, Math.atan2(b[0] - a[0], b[1] - a[1]), 0);
    m.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); m.renderOrder = 2; rt.scene.add(m); return m;
  };
  // 12/30 b11（K1756-111）：川の側の水を堰板の前に高くためて、干上がった沼の側との段差で「せき止めている」が見える（抜くと前の高さへ下がる）。?k1756seki=0 で前
  F.chUp = SEKI_OFF ? ch(WEIR_CH[0], [WEIR_CH[1][0], WEIR_CH[1][1] + 0.4], -0.55) : seki(rt, lakeMat);
  F.chIn = ch([WEIR_CH[1][0], WEIR_CH[1][1] - 0.4], WEIR_CH[2], -0.7); F.chIn.visible = false;
}
// 堰の前にためた水：堰板の前は川より高く平ら（-0.1）で、川の口へ向けて川の高さ（-0.6）へ下がる。板は一枚のまま（描く回数は前と同じ）
function seki(rt, mat) {
  const [ax, az] = WEIR_CH[0], [bx, bz] = [WEIR_CH[1][0], WEIR_CH[1][1] + 0.25], L = Math.hypot(bx - ax, bz - az);
  const g = new THREE.PlaneGeometry(4.6, L, 1, 12), m = new THREE.Mesh(g, mat);
  m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, Math.atan2(bx - ax, bz - az), 0);
  m.position.set((ax + bx) / 2, -0.1, (az + bz) / 2); m.renderOrder = 2;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = m.position.z - p.getY(i) * Math.cos(m.rotation.y); p.setZ(i, -0.55 * Math.min(1, Math.max(0, (z - 29) / 7))); }
  g.computeVertexNormals(); g.computeBoundingSphere();
  rt.scene.add(m); return m;
}
// 堰（樋門）：水路の両岸に太い柱と冠木、間に堰板を積む。堰を切る時は堰板を抜く（板の束を消す）
function weirGate(rt) {
  const W = rt.world, F = rt.flags;
  const [a, b] = [WEIR_CH[0], WEIR_CH[2]], rot = Math.atan2(b[0] - a[0], b[1] - a[1]);
  const bed = -1.05, top = W.heightAt(WEIR_GATE.x + Math.cos(rot) * 4, WEIR_GATE.z - Math.sin(rot) * 4) + 0.6;
  const frame = [], boards = [];
  const put = (list, g, lx, ly, lz) => { g.rotateY(rot); g.translate(WEIR_GATE.x + Math.cos(rot) * lx + Math.sin(rot) * lz, ly, WEIR_GATE.z - Math.sin(rot) * lx + Math.cos(rot) * lz); list.push(g); };
  const H = top - bed + 0.4;
  for (const sx of [-1.75, 1.75]) for (const sz of [-0.32, 0.32]) put(frame, bridgeBoard(0.32, H, 0.32, true), sx, bed + H / 2 - 0.2, sz);
  put(frame, bridgeBoard(4.4, 0.34, 0.36, true), 0, top + 0.1, -0.32); put(frame, bridgeBoard(4.4, 0.34, 0.36, true), 0, top + 0.1, 0.32);
  // 堰板：柱の溝に横板を積む（水を止める高さまで）
  for (let y = bed + 0.15; y < 2.4; y += 0.3) put(boards, bridgeBoard(3.3, 0.28, 0.12, true), 0, y, 0);
  // 12/29 b7（K1756-111「堰が板枠二組だけ」）：両岸に土留めの杭と横板の袖を足す（枠と同じ一つの形に入れる。描く回数は増えない）。?k1756b7=0 で前
  if (!/[?&]k1756b7=0\b/.test(location.search)) for (const sx of [-1, 1]) {
    for (let i = 0; i < 5; i++) for (const sz of [-0.5, 0.5]) { const h = H - 0.3 - i * 0.32; put(frame, bridgeBoard(0.24, h, 0.24, true), sx * (2.25 + i * 0.6), bed + h / 2 - 0.2, sz); }
    for (const sz of [-0.36, 0.36]) for (let k = 0; k < 4; k++) put(frame, bridgeBoard(2.7 - k * 0.3, 0.26, 0.1, true), sx * (3.4 - k * 0.15), bed + 0.25 + k * 0.32, sz);
  }
  const mk = (list) => { const g = mergeGeometries(list); for (const x of list) x.dispose(); const m = new THREE.Mesh(g, bridgeWoodMaterial()); m.castShadow = m.receiveShadow = true; rt.scene.add(m); return m; };
  mk(frame); F.weirBoards = mk(boards);
  // 12/07 K168 クラウドか：樋門の柱と堰板が形だけで当たりが無く、兵が柱と板を素通り（collide_audit 忍城の疑い）。
  //   四本の柱を円の当たり、堰板を細い線の当たりに。堰を切ったら板の当たりを抜く（openWeir）。?nok168weir で前
  if (!/[?&]nok168weir/.test(location.search)) {
    const at = (lx, lz) => [WEIR_GATE.x + Math.cos(rot) * lx + Math.sin(rot) * lz, WEIR_GATE.z - Math.sin(rot) * lx + Math.cos(rot) * lz];
    for (const sx of [-1.75, 1.75]) for (const sz of [-0.32, 0.32]) solidCircle(...at(sx, sz), 0.22);
    F.weirSolid = solidSeg(...at(-1.6, 0), ...at(1.6, 0), 0.1);
  }
}
// ③ 伸びていく堤：区の両の先に、盛り土の土手を一区（十二歩）ずつ立ち上げる。形は一つ（台形の断面）を区の数だけ並べる（InstancedMesh）
//   立ち上がった区には石田の旗と俵を置く。進みは時（普請は NPC の仕事。特定の人夫の到着を待たない）
function farDike(rt) {
  const W = rt.world, F = rt.flags;
  const g = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1), p = g.attributes.position;
  for (let v = 0; v < p.count; v++) { if (p.getY(v) > 0) p.setX(v, p.getX(v) * 0.36); p.setY(v, p.getY(v) + 0.5); }   // 上の幅を三割半に（法のある土手）
  g.computeVertexNormals();
  const secs = [];
  for (const [[ax, az], [bx, bz]] of DIKE_FAR) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 12);
    // 区に近い方から順に立つ（区の堤から外へ伸びていく）
    const near0 = Math.hypot(ax - KU.x, az - KU.z) < Math.hypot(bx - KU.x, bz - KU.z);
    for (let i = 0; i < n; i++) {
      const k = (near0 ? i + 0.5 : n - i - 0.5) / n, x = ax + (bx - ax) * k, z = az + (bz - az) * k;
      secs.push({ x, z, rot: Math.atan2(bx - ax, bz - az), len: L / n + 0.8, y: W.heightAt(x, z) - 0.3, d: Math.hypot(x - KU.x, z - KU.z), h: 0 });
    }
  }
  secs.sort((a, b) => a.d - b.d);
  const m = new THREE.InstancedMesh(g, liteMat({ color: 0x6e5a40, roughness: 1, metalness: 0 }), secs.length);
  m.castShadow = m.receiveShadow = true;
  rt.scene.add(m);
  const D = F.farDike = { mesh: m, secs, o: new THREE.Object3D(), k: 0, flags: [] };
  for (const [i, S] of secs.entries()) if (i % 3 === 1) { const f = nobori(W, S.x + Math.cos(S.rot) * 3.4, S.z - Math.sin(S.rot) * 3.4, 'ishida', 4.5); if (f) { f.visible = false; rt.scene.add(f); D.flags.push([i, f]); } }
  setFarDike(rt, 0);
}
// 普請の進み（0〜1）を土手の区の高さに。毎コマは呼ばず、進みが変わった時だけ
function setFarDike(rt, k) {
  const D = rt.flags.farDike;
  if (!D) return;
  k = Math.max(0, Math.min(1, k));
  if (Math.abs(k - D.k) < 0.004 && k > 0 && k < 1) return;
  D.k = k;
  const n = D.secs.length;
  D.secs.forEach((S, i) => {
    const h = Math.max(0, Math.min(1, k * n - i));   // 一区ずつ立ち上がる
    S.h = h;
    D.o.position.set(S.x, S.y, S.z); D.o.rotation.set(0, S.rot, 0);
    D.o.scale.set(9, 0.02 + 2.9 * sm(h), S.len); D.o.updateMatrix(); D.mesh.setMatrixAt(i, D.o.matrix);
  });
  D.mesh.instanceMatrix.needsUpdate = true;
  for (const [i, f] of D.flags) f.visible = D.secs[i].h >= 1;
}
// ④ 水に沈む物：堤の内の低い所の田の小屋・木・杭・稲架。水位が上がると下半分が沈む（水面の板を上げるだけで、物は動かさない）
function sinkables(rt) {
  const W = rt.world, add = (o) => { if (o) rt.scene.add(o); };
  const h01 = (k) => { const v = Math.sin(k * 78.233) * 12345.678; return v - Math.floor(v); };
  const spots = [];
  for (let i = 0; spots.length < 34 && i < 4000; i++) {
    const a = h01(i) * Math.PI * 2, r = 52 + h01(i + 0.3) * 30, x = BASIN.x + Math.cos(a) * r, z = BASIN.z + Math.sin(a) * r, y = W.heightAt(x, z);
    if (y > -0.9 || y < -2.25 || dikeD(x, z) < 8 || ISLES.some((I) => near({ x, z }, I, I.r + 6)) || distToPolyline(x, z, [[GATE.x, GATE.z], [FORD.x, FORD.z], [KU.x - 8, KU.z - 8]]) < 7) continue;
    if (spots.some((q) => near(q, { x, z }, 7))) continue;
    spots.push({ x, z, y, v: h01(i + 0.7) });
  }
  // 木：幹と葉の形を一つずつ（InstancedMesh）
  const trunk = new THREE.CylinderGeometry(0.14, 0.2, 3.2, 6); trunk.translate(0, 1.6, 0);
  const crown = new THREE.ConeGeometry(1.5, 3.4, 7); crown.translate(0, 4.2, 0);
  // 11/18 クラウド見回り（物差し⑥ 331秒の写真）：舟の段で堤の上の本人の真ん前に、沈みかけの木の幹が一本立って画面の真ん中を塞いだ。木は堤から十四歩より離す
  const tree = OSHI_CONE ? spots.filter((q, i) => i % 3 !== 0 && dikeD(q.x, q.z) >= 14) : [];   // 12/30 b11（K1756-111）：緑の円すいの木をやめ、戦場の本物の木（def の groves）にした。?k1756cone=1 で元
  const tm = new THREE.InstancedMesh(trunk, liteMat({ color: 0x4a3a2a, roughness: 1 }), tree.length), cm = new THREE.InstancedMesh(crown, liteMat({ color: 0x3c4a2c, roughness: 1 }), tree.length);
  const o = new THREE.Object3D();
  tree.forEach((q, i) => { const sc = 0.8 + q.v * 0.5; o.position.set(q.x, q.y - 0.1, q.z); o.rotation.set(0, q.v * 6, 0); o.scale.set(sc, sc, sc); o.updateMatrix(); tm.setMatrixAt(i, o.matrix); cm.setMatrixAt(i, o.matrix); });
  if (tree.length) for (const m of [tm, cm]) { m.castShadow = true; m.computeBoundingSphere(); rt.scene.add(m); }
  // 田の小屋と、道の杭
  spots.filter((q, i) => i % 3 === 0).forEach((q, i) => add(i % 2 ? hut(W, q.x, q.z, 4, 3, q.v * 3, { roof: 0x6a5a40 }) : tawara(W, q.x, q.z, q.v * 3, 3)));
}
// ⑤ 堤の傷み：舟の城兵が掘る所に、傾く杭・崩れる土・染みる水・亀裂を出す。人足が直すと戻る（命の棒は出さない）
function dikeWounds(rt, pts) {
  const W = rt.world;
  // 12/05 09:25 UTC クラウド 忍城の持ち主（台帳 08:45 の【未】：400秒の写真で舟の段 (-27,2) 付近の太い杭二本がカメラの右三分の一を塞いだ）：
  //   西の岸の傷みの杭（岸の一歩余り手前）は、岸で斬り合う本人とその後ろのカメラの間に立つ。杭の頭を膝ほど（地から0.7m）に下げ、カメラの目の高さの下に収める（傾く・抜ける見せ方は同じ）
  const stake = new THREE.CylinderGeometry(0.07, 0.09, 0.9, 5); stake.translate(0, 0.45, 0);   // 色も、陰で黒い板に見えた（09:48 の写真）ので雨ざらしの木の明るさへ
  const sm0 = liteMat({ color: 0x7a6248, roughness: 1 }), mud = liteMat({ color: 0x3e3226, roughness: 1 });
  const seep = liteMat({ color: 0x48504c, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.75 });
  return pts.map(([x, z]) => {
    const y = W.heightAt(x, z), a = Math.atan2(BASIN.x - x, BASIN.z - z);
    const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = a;
    const stakes = [];
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(stake, sm0); m.position.set((i - 2) * 0.9, -0.2, 1.4); grp.add(m); stakes.push(m); }
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.12, 3.2), mud); crack.position.set(0, 0.02, 0); crack.scale.z = 0.01; grp.add(crack);
    const slump = new THREE.Mesh(new THREE.SphereGeometry(1.4, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2), mud); slump.position.set(0, -0.6, 2.2); slump.scale.set(1.4, 0.01, 0.8); grp.add(slump);
    const wet = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 3), seep); wet.rotation.x = -Math.PI / 2 + 0.5; wet.position.set(0, -1.2, -2.6); wet.visible = false; grp.add(wet);
    rt.scene.add(grp);
    return { x, z, grp, stakes, crack, slump, wet, dmg: 0, shown: -1 };
  });
}
function showWound(Wd) {
  const k = Math.round(Wd.dmg * 20) / 20;
  if (k === Wd.shown) return;
  Wd.shown = k;
  Wd.stakes.forEach((m, i) => { m.rotation.x = k * (0.5 + (i % 2) * 0.35); m.rotation.z = (i - 2) * 0.08 * k; });
  Wd.crack.scale.z = 0.01 + k; Wd.slump.scale.y = 0.01 + k * 0.7;
  Wd.wet.visible = k > 0.35;
}
function reeds(rt) {
  const W = rt.world, h01 = (k) => { const v = Math.sin(k * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const pts = [];
  for (let i = 0; pts.length < 520 && i < 6000; i++) {
    const a = h01(i) * Math.PI * 2, r = 60 + h01(i + 0.5) * 50, x = BASIN.x + Math.cos(a) * r, z = BASIN.z + Math.sin(a) * r;
    if (dikeD(x, z) < 7 || ISLES.some((I) => near({ x, z }, I, I.r + 3)) || BRIDGE_SEGS.some(([a, b]) => distToPolyline(x, z, [a, b]) < 3)) continue;
    // 12/05 クラウド 忍城の持ち主（物差し⑥ 舟の段の写真の③）：沼の輪の中なら高さを見ずに置いたので、西の岸の乾いた土手の上に本人の背より高い葦の株が立った。
    //   葦は水際の物。一面の湖の水位（LAKE_HI）から半m 上までの低い所だけに置く（数は同じ輪の中の水際で埋める）
    if (W.heightAt(x, z) > LAKE_HI + 0.5) continue;
    if (MICHI && michiOut(x, z) < 2.5) continue;   // 12/25 K1325：畦道と踏み場の上に背の高い葦を生やさない
    // 12/05 15:40 UTC クラウド 忍城の持ち主（物差し⑥ 夜の段 240秒の写真：浅瀬の口で夜討ちを迎える本人の体を、背より高い葦の葉が縦に貫いて見えた）：
    //   本人が三度の夜討ちを受け止める浅瀬の口（RAIDAT）の九歩内には葦を置かない（数は輪の中の水際で埋める）
    if (!(typeof location !== 'undefined' && /[?&]oshireed=0(&|$)/.test(location.search)) && near({ x, z }, RAIDAT, 9)) continue;
    pts.push([x, z, 0.8 + h01(i + 3) * 0.7, h01(i + 4)]);
  }
  const blades = [];
  // 11/18 クラウド見回り（初めての目）：旧暦六月の盛夏なのに葦が枯れた黄白の細い棒に見えた。夏の青い葦に、葉は幅を持たせて外へ垂らす
  for (let b = 0; b < 9; b++) {
    const a = b * 2.4, lean = 0.22 + (b % 3) * 0.12, hgt = 1.1 + (b % 4) * 0.22;
    const g = new THREE.PlaneGeometry(0.11, hgt, 1, 3), pp = g.attributes.position;
    for (let v = 0; v < pp.count; v++) { const y = pp.getY(v) + hgt / 2; pp.setX(v, pp.getX(v) * (1 - y / hgt * 0.8)); pp.setY(v, y); pp.setZ(v, y * y * lean); }
    g.rotateY(a); g.translate(Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14);
    const c = pp.count, cl = new Float32Array(c * 3);
    for (let v = 0; v < c; v++) { const y = pp.getY(v) / hgt; const k = (b % 3) * 0.04; cl[v * 3] = 0.1 + y * 0.12 + k; cl[v * 3 + 1] = 0.2 + y * 0.18 + k; cl[v * 3 + 2] = 0.07 + y * 0.05; }
    g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.deleteAttribute('uv');
    blades.push(g);
  }
  const geo = mergeGeometries(blades); for (const g of blades) g.dispose();
  const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), pts.length);
  const o = new THREE.Object3D();
  pts.forEach(([x, z, sc, v], i) => { o.position.set(x, W.heightAt(x, z) - 0.05, z); o.rotation.set(0, v * 6.28, 0); o.scale.set(sc, sc * (1 + v * 0.5), sc); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  // K365 クラウド36（全戦の測り直し・忍 229〜249 秒）：葦の株の中にカメラが立ち、目の前の葉で本人が二十秒隠れた。
  //   カメラのすぐ前の葉だけ共通の近い透かし（camNear）で薄くする（形・数・当たりは変えない）
  m.userData.camNear = true;
  m.computeBoundingSphere(); rt.scene.add(m);
}
// 浮き城：沼に浮かぶ五つの島の曲輪。土塁の上に狭間の板塀（屏風に折って横矢を掛ける）、木橋、佐間口の冠木門と枡形、井楼櫓、屋形
function castle(...a) { return drainSteps(castleK(...a)); }
function* castleK(rt) {
  const W = rt.world, add = (o) => { if (o) rt.scene.add(o); };
  // 板塀（狭間あり・壊せる）。全部を一つの束にまとめて描く（区画の束の遠い粗い形では薄い板が消え、浅瀬から塀が見えなかった）
  const wb = makeSimpleBatch(); wb.mergeFence = true;
  const wall = (pts) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], len = Math.hypot(bx - ax, bz - az);
      if (len < 0.3) continue;
      const seg = [ax, az, bx, bz], s = rt.army.addStruct({ seg, nx: -(bz - az) / len, nz: (bx - ax) / len, hp: 520, maxHp: 520, team: 1, name: '柵', idx: i });
      s.samaStep = 1.5; s.kind = '板塀';
      // 11/7：boardCap で板塀の上に笠木を通し、尖った杭と乱杭を出さない（前は先の尖った丸太の柵の砦に見えた・critic60）
      s.mesh = castleBoardFence(W, seg, { h: 2.4, samaStep: 1.5, batch: wb, boardCap: true });
    }
  };
  // 板塀：島ごとに、橋と門の口を空けて輪に回す
  yield 1; for (const I of ISLES) {
    yield 1; const rw = I.r - 1.6, gaps = ISLE_GAPS.filter(([px, pz]) => Math.abs(Math.hypot(px - I.x, pz - I.z) - rw) < 0.5).map(([px, pz]) => Math.atan2(pz - I.z, px - I.x));
    const N = Math.max(8, Math.round(Math.PI * 2 * rw / 4.5)), half = 2.4 / rw;
    const open = (a) => gaps.some((g) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < half);
    let arc = [];
    const flush = () => { if (arc.length > 1) wall(arc); arc = []; };
    const g0 = gaps.length ? gaps[0] + half : 0;
    const P = (i) => { const a = g0 + i / (N * 4) * Math.PI * 2, rr = rw * (1 + (Math.round(i / 4) % 2 ? 0.05 : -0.03)); return [I.x + Math.cos(a) * rr, I.z + Math.sin(a) * rr]; };   // 屏風折れ
    for (let i = 0; i <= N * 4; i++) {
      if (open(g0 + i / (N * 4) * Math.PI * 2)) { if (arc.length && (i - 1) % 4) arc.push(P(i - 1)); flush(); continue; }
      if (i % 4 && i !== N * 4 && arc.length) continue;
      arc.push(P(i));
    }
    flush();
  }
  // 木橋：板の床と両の桁、水に立つ橋脚
  const boards = [];
  yield 1; for (const [[ax, az], [bx, bz]] of BRIDGE_SEGS) {
    yield 1; const L = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bx - ax, bz - az), y = Math.max(W.heightAt(ax, az), W.heightAt(bx, bz)) + 0.12;
    const put = (g, lx, ly, lz) => { g.rotateY(rot); g.translate(ax + (bx - ax) * lz / L + Math.cos(rot) * lx, y + ly, az + (bz - az) * lz / L - Math.sin(rot) * lx); boards.push(g); };
    for (let s = 0.2; s < L; s += 0.38) put(bridgeBoard(2.6, 0.1, 0.34, true), 0, 0, s);
    for (const sx of [-1.2, 1.2]) { put(bridgeBoard(0.16, 0.22, L, true), sx, -0.16, L / 2); put(bridgeBoard(0.1, 0.1, L, true), sx, 0.75, L / 2); }
    for (let s = 1.6; s < L - 1; s += 2.6) for (const sx of [-1.2, 1.2]) { put(bridgeBoard(0.2, 3.2, 0.2, true), sx, -1.6, s); put(bridgeBoard(0.08, 0.85, 0.08, true), sx, 0.38, s); }
    // 12/06 クラウドわ K168：橋の板に床が無く、島から島へ渡る兵は橋の下の土の道（板より一・七m 下）を歩き、板と桁を胸で素通りしていた
    //   （collide_audit 忍城の疑い11の内7）。板の上を床に（島の口から歩いて乗れる）、両の欄干の線に当たり（沼の底から横へくぐらせない）。?nok168hashi で前
    if (!/nok168hashi/.test(location.search)) {
      yield 1; addDeck({ cx: (ax + bx) / 2, cz: (az + bz) / 2, x0: -1.3, x1: 1.3, z0: -L / 2, z1: L / 2, rot, y: y + 0.05, pad: 0, name: '城の木橋' });
      for (const sx of [-1.3, 1.3]) solidSeg(ax + Math.cos(rot) * sx + (bx - ax) * 0.6 / L, az - Math.sin(rot) * sx + (bz - az) * 0.6 / L, bx + Math.cos(rot) * sx - (bx - ax) * 0.6 / L, bz - Math.sin(rot) * sx - (bz - az) * 0.6 / L, 0.12);
    }
  }
  if (boards.length) { const g = mergeGeometries(boards); for (const b of boards) b.dispose(); yield 1; const m = new THREE.Mesh(g, bridgeWoodMaterial()); m.castShadow = m.receiveShadow = true; rt.scene.add(m); }
  // 佐間口（二の丸の南東）：冠木門。内は塀で折れて（枡形）まっすぐ入れない。脇の井楼櫓から横矢
  const gx = GATE.x - 1.1, gz = GATE.z - 1.1, ux = -Math.SQRT1_2, uz = -Math.SQRT1_2, px = Math.SQRT1_2, pz = -Math.SQRT1_2;
  add(kabukimon(W, gx, gz, 4.2, -Math.PI * 3 / 4, { doors: false }));
  // 冠木門の本柱・控柱にも当たりを付ける（扉の当たりだけでは柱へ入り込む）。
  for (const side of [-1, 1]) for (const back of [0, 1.6]) solidCircle(gx + px * side * 2.27 - ux * back, gz + pz * side * 2.27 - uz * back, back ? 0.24 : 0.35);
  yield 1; wall([[gx + ux * 4.2 - px * 0.8, gz + uz * 4.2 - pz * 0.8], [gx + ux * 4.2 + px * 3.4, gz + uz * 4.2 + pz * 3.4], [gx + ux * 0.8 + px * 3.4, gz + uz * 0.8 + pz * 3.4]]);
  yield* finalizeSimpleBatchK(rt, wb);
  const ya = Math.atan2(GATE.z - NI.z, GATE.x - NI.x);
  // 11/7：井楼は土塁の上から塀を見下ろすほどの低い板囲い（前の既定の高井楼は十mの格子の塔で、天守より高く見えた・critic60）
  const y1 = [NI.x + Math.cos(ya - 0.62) * (NI.r - 2.6), NI.z + Math.sin(ya - 0.62) * (NI.r - 2.6)];
  add(yagura(W, y1[0], y1[1], { height: 5.2, boarded: true, mon: 'narita', team: 1 }));
  yield 1; const ha = Math.atan2(NI.z - HON.z, NI.x - HON.x);
  const y2 = [HON.x + Math.cos(ha + 0.5) * (HON.r - 3), HON.z + Math.sin(ha + 0.5) * (HON.r - 3)];
  add(yagura(W, y2[0], y2[1], { height: 5.8, boarded: true, mon: 'narita', team: 1 }));
  // 11/8 critic60 十5：板囲いの井楼の柱の間から格子の中へ入り込み、カメラが板に埋まった。囲いの内は通れない
  // 囲いは四角い。円の当たりでは隅が外れるため、柱の外側まで囲う。
  for (const [x, z] of [y1, y2]) solidRect(x, z, 3.2, 3.2);
  // 屋形（板葺き）：本丸に城代の屋形と台所、三の丸と諏訪曲輪に小屋
  add(hut(W, HON.x - 3, HON.z - 4, 10, 7, 0.3, { roof: 0x4a4038 }));
  yield 1; add(hut(W, HON.x - 5, HON.z + 4, 7, 5, -0.2, { roof: 0x4a4038 }));
  add(hut(W, SAN.x - 1, SAN.z, 7, 5, 0.5, { roof: 0x4a4038 }));
  add(hut(W, SUWA.x, SUWA.z - 0.5, 4, 3, 0.2, { roof: 0x4a4038 }));
  // 11/8 critic60（九5・五2）：夜は竿が見えず、遠い島の白黒の旗だけが竹やぶの上の空に浮いて見えた。旗は屋形の前と佐間口の近くだけ、竿を短く
  rt.flags.naritaFlags = [];   // 開城の時に下げる（t10_oshi/kaijo.js）
  for (const [x, z] of [[HON.x + 5, HON.z - 6], [HON.x - 8, HON.z], [NI.x + 1, NI.z - 4], [NI.x - 3, NI.z + 2]]) { yield 1; const f = nobori(W, x, z, 'narita', 4.5); add(f); if (f) rt.flags.naritaFlags.push(f); }
}
// 寄せ手の陣：堤の外の低い所に陣幕と旗、俵。丸墓山の上に三成の陣
function camps(rt) {
  const W = rt.world, F = rt.flags;
  rt.scene.add(jinmaku(W, CAMP.x, CAMP.z, 14, 10, 4, { mon: 'ishida', solid: K1220JM_OFF ? undefined : 'player' }));
  F.campFlags = [[CAMP.x - 8, CAMP.z - 7], [CAMP.x + 8, CAMP.z - 7], [CAMP.x, CAMP.z + 8]].map(([x, z]) => { const f = nobori(W, x, z, 'ishida', 5); rt.scene.add(f); return f; });
  for (const [x, z, r] of [[KU.x + 4, KU.z + 9, 0.6], [KU.x - 10, KU.z + 14, 0.4], [KU.x + 14, KU.z + 2, 0.8]]) rt.scene.add(tawara(W, x, z, r, 6));
  rt.scene.add(jinmaku(W, MARU.x, MARU.z, 12, 9, 4, { mon: 'ishida', solid: K1220JM_OFF ? undefined : 'player' }));
  for (const [dx, dz] of [[-6, -5], [6, -5], [0, 6]]) rt.scene.add(nobori(W, MARU.x + dx, MARU.z + dz, 'ishida', 7));
  // 11/21 cloud-21（司令塔：天王寺と携帯の120秒で並べて薄い所＝中景）：本陣へ退く道（区から陣・丸墓山へ）の両の脇が空の野だった。
  //   K285 の内（兵は足さない）で、道の両の脇に石田の幟の列を立てる（二十三万の寄せ手の陣立ての印）
  if (!(typeof location !== 'undefined' && /k21off=1/.test(location.search))) for (let i = 1; i < 9; i++) {
    const t = i / 9, x = KU.x + (MARU.x - KU.x) * t, z = KU.z + (MARU.z - KU.z) * t, L = Math.hypot(MARU.x - KU.x, MARU.z - KU.z), px = -(MARU.z - KU.z) / L, pz = (MARU.x - KU.x) / L;
    for (const side of [-1, 1]) { const f = nobori(W, x + px * 14 * side, z + pz * 14 * side, 'ishida', 5 + (i % 2) * 0.8); if (f) { f.userData.k21nobori = true; rt.scene.add(f); } }
  }
  // 11/19 クラウド持ち主（物差し⑥・400秒の写真）：区から西の堰へ歩く堤の上が、石田の印ひとつ無い空の土手だった→出来た堤の外の肩に、十八歩ごとに石田の幟（堤の番の印）。
  //   城から遠い側の肩（歩く背の平らを塞がない）。切れ口・堰の水路・区の普請場の脇は空ける
  for (let s = 0; s < DIKE_NEAR.length - 1; s++) {
    const [ax, az] = DIKE_NEAR[s], [bx, bz] = DIKE_NEAR[s + 1], L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 18);
    let nx = -(bz - az) / L, nz = (bx - ax) / L;
    if (Math.hypot(ax + nx * 9 - CASTLE.x, az + nz * 9 - CASTLE.z) < Math.hypot(ax - nx * 9 - CASTLE.x, az - nz * 9 - CASTLE.z)) { nx = -nx; nz = -nz; }
    for (let i = 1; i <= n; i++) {
      const k = i / (n + 1), x = ax + (bx - ax) * k + nx * 2.4, z = az + (bz - az) * k + nz * 2.4;
      if (Math.hypot(x - BREAK.x, z - BREAK.z) < 10 || Math.hypot(x - KU.x, z - KU.z) < 9 || distToPolyline(x, z, WEIR_CH) < 7) continue;
      const f = nobori(W, x, z, 'ishida', 4.5); if (f) rt.scene.add(f);
    }
  }
  // 見せかけの軍勢・軽い作りの乱戦は置かない（kaito AA・AF・AQ6）。寄せ手の厚みは、本物の組の後ろに付く控え（寄れば本物の兵に替わる）で見せる
  addSite(rt, 'fort', MARU.x, MARU.z, '丸墓山（石田三成の陣）');
  // 佐間口の扉（閉じている。打って出る時に開く）。門の口は扉の当たりで塞ぐ
  const gx = GATE.x - 1.1, gz = GATE.z - 1.1, px = Math.SQRT1_2, pz = -Math.SQRT1_2;
  F.door = tobira(W, gx, gz, 4.0, -Math.PI * 3 / 4, { h: 2.9 });
  rt.scene.add(F.door);
  F.doorSt = rt.army.addStruct({ seg: [gx - px * 2.1, gz - pz * 2.1, gx + px * 2.1, gz + pz * 2.1], nx: Math.SQRT1_2, nz: Math.SQRT1_2,
    hp: 99999, maxHp: 99999, team: 1, name: '佐間口の門', mesh: F.door });
}

// 時が飛ぶ所で、本人と組を次の場所へ移す（歩くだけの間を作らない。kaito AT7・AT10）
function warp(rt, x, z, heading, label, then) {
  // K667：遠い移しは勝手にせず、書いたボタンを押した時だけ（近ければ今まで通り）
  //   then：本人と一緒に暗転の中で置き直す味方（押さずに歩いて行く時は置き直さない）
  askThen(rt, x, z, label || '次の場所へ移る', () => { warpNow(rt, x, z, heading); then?.(); });
}
function warpNow(rt, x, z, heading) {
  const P = rt.player, u = P.u;
  // 11/16 iMac：日が替わる場面替えで本人と味方を置き直す時、暗転せずに九十 m 一息に飛んで見えた（act bot 175秒 55回）。共通の k15Fade と同じく0.6秒だけ暗くする
  rt.cutT = rt.t; rt.scene.visible = false; rt.after(0.6, () => { rt.scene.visible = true; }, true);
  const put = (o, px, pz) => {
    // 日が替わった後へ、前日の斬り合いや古い行き先を持ち越さない。
    o.target = null; o.watch = null; o.atk = null; o.swing = null; o.bind = null;
    o.charging = false; o.moveTo = null; o.aiT = 0;
    o.pos.set(px, rt.world.heightAt(px, pz), pz);
    if (o.vel) o.vel.x = o.vel.y = o.vel.z = 0;
    if (o.push) { o.push.x = 0; o.push.z = 0; }
    if (o.mesh) o.mesh.position.copy(o.pos);
  };
  put(u, x, z);
  if (u.alive && u.maxHp) u.hp = u.maxHp;   // 11/8：時が飛ぶ所（日や月が替わる）では傷を癒やして始める。十五分の戦で傷が積もり、最後の門前で倒れ続けた
  u.heading = heading; P.yaw = heading; P.camYawOff = 0;
  if (P.vel) P.vel.x = P.vel.y = P.vel.z = 0;
  (rt.squad || []).forEach((o, i) => { if (o.alive && !o.gone) put(o, x - Math.sin(heading) * (2 + (i >> 2)) + ((i % 4) - 1.5) * 1.3, z - Math.cos(heading) * (2 + (i >> 2))); });
}
const K1219I_OFF = typeof location !== 'undefined' && /[?&]k1219i=0\b/.test(location.search);
const K1219BS_OFF = typeof location !== 'undefined' && /[?&]k1219bs=0\b/.test(location.search);
const K1223BM_OFF = typeof location !== 'undefined' && /[?&]k1223bm=0\b/.test(location.search);
const K1224NN_OFF = typeof location !== 'undefined' && /[?&]k1224nn=0\b/.test(location.search);
const K1224BK_OFF = typeof location !== 'undefined' && /[?&]k1224bk=0\b/.test(location.search);
const K1224BW_OFF = typeof location !== 'undefined' && /[?&]k1224bw=0\b/.test(location.search);
const K1224BV_OFF = typeof location !== 'undefined' && /[?&]k1224bv=0\b/.test(location.search);
const K1224DF_OFF = typeof location !== 'undefined' && /[?&]k1224df=0\b/.test(location.search);
// 12/20 02 UTC クラウド 忍城の持ち主（00:45 の【未】・act bot 226秒 堰「石田の先手 三 一」(113,69)・612秒 (114,71)・0205 の567秒 mend「堤の東の備 一」(17,29)：
//   三つとも陣幕の南西の角（丸墓山の幕 (114,69.5)・堤の外の陣の幕 (19,29)）。幕の当たりが寄せ手の組の通り道を塞ぎ、角に押し込まれて一点に重なった）：
//   二つの陣幕は本人だけを止め、味方の組は通す（K168 の enemy_jin と同じ solid:'player'）。?k1220jm=0 で前
const K1220JM_OFF = typeof location !== 'undefined' && /[?&]k1220jm=0\b/.test(location.search);
const K1220SM_OFF = typeof location !== 'undefined' && /[?&]k1220sm=0\b/.test(location.search);
const K1219GR = !(typeof location !== 'undefined' && /[?&]k1219gr=0\b/.test(location.search));
const F_STEP_GR = (rt) => K1219GR && (rt.flags.step ?? 1) >= 3 && (rt.flags.step ?? 1) <= 7;
// 佐間口の扉を開く（打って出る時。退く時も閉め切れない）
function openDoor(rt) {
  const F = rt.flags;
  if (F.doorOpen) return;
  F.doorOpen = true;
  F.door?.userData.open?.();
  if (F.doorSt) { F.doorSt.alive = false; F.doorSt.opened = true; }
  sfx('taiko', 0.9);
}

// 開城の段で扉を開いても、明け渡しの前は本人と寄せ手の兵は城内へ入れない。
// 門の口だけを押し戻し、城兵の出入りや開城後の通行は妨げない。
function holdOutsideGate(rt) {
  const F = rt.flags;
  // 開城の段に入っても、明け渡しで実際に門が開くまでは城内へ入れない。
  if (F.step !== 8 || F.kai?.open) return;
  keepOutsideGate(rt, rt.player.u);
  for (const u of rt.army.units) if (u !== rt.player.u && u.team === rt.player.u.team) keepOutsideGate(rt, u);
}
function keepOutsideGate(rt, u) {
  if (!u.alive || u.gone) return;
  const dx = u.pos.x - (GATE.x - 1.1), dz = u.pos.z - (GATE.z - 1.1);
  const forward = (dx + dz) * Math.SQRT1_2, side = (dx - dz) * Math.SQRT1_2;
  if (Math.abs(side) > 3.3 || forward >= 1 || forward < -9) return;
  // 12/19 クラウド 忍城の持ち主（act bot 0822-2 663秒 kaijo ★★8回「味方の鉄砲が (-77,-94)→(-70,-87) と一息で飛ぶ」）：門の口の九歩奥まで入った味方の兵を
  //   一コマで口の外まで十歩押し出していた。本人でない兵は一コマ0.2歩ずつ押し出す（歩くほどの速さ・?k1219g=0 で前）
  let push = (1 - forward) * Math.SQRT1_2;
  if (u !== rt.player.u && !K1219G_OFF) push = Math.min(push, 0.2);
  u.pos.x += push; u.pos.z += push;
  u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
  if (u.vel) u.vel.x = u.vel.z = 0;
  if (u === rt.player.u && rt.player.vel) rt.player.vel.x = rt.player.vel.z = 0;
  if (u.mesh) u.mesh.position.copy(u.pos);
}

// 段のファイル（t10_oshi/*.js）へ渡す座標と道具
// 12/25 K1325：門の前の踏み場を広げたので、開城の舟はその外の水に繋ぐ（前の置き場は陸になる）。?k1225om=0 で前
const KAIJO_BOATS = K1225OM ? [[-8.4, 7.1], [8.4, -7.1]] : [[-3.5, 4.5], [4.5, -3.5]];
const C = { KAIJO_BOATS, MICHI_TOP, onMichi: MICHI ? MICHI.on : null, MISSIONS, DIKE2, LAKE_MID, dikeWounds, showWound, CASTLE, FORD, GATE, NI, KU, CAMP, MARU, START, RAIDAT, BASIN, FRONT, INSIDE, LAKE_HI, ISHI, HOJO, KIT, dress, live, fighting, near, warp, openDoor, hideOff: K1226WK ? hideOff : null, hideOffKF: K1226KF ? hideOff : null, unseenKF: K1226KF ? unseenVZ : null, clashSeen: (rt, c) => inViewSpot(rt, c.x ?? -150, c.z ?? -150, 25), def: null };

const t10_oshi = {
  realCap: IMAC_TOUCH ? 250 : 250 + fujinRealN('t10_oshi'),   // 11/19 iMac army-10（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す。携帯は今まで
  noPursuit: true,   // 11/18 iMac の検品：囲む・攻め上る戦（開城・落城）なのに「〜、追撃」の知らせが出た。城攻めの戦（太田・千石堀・小谷）と同じく追撃の知らせを出さない
  // 任務と同じ八段で再開する。前の段の after は再開時には流れないため、
  // 水を入れる処理と、時が飛ぶ時の兵の片付けも各段の入口で行う。
  // 12/12 07時 UTC クラウド 忍城の持ち主（重さ・描かずの一歩の調べ）：開城の段で佐間口の門前へ移った十一秒目に、門の中の作り（naka.js buildInside・furnishLayout）を
  //   一コマで組み 99ms 止まった。門前の中は読み込みの間に組む（本能寺と同じ nakaPre・?nonakapre で前）
  nakaPre: [[FRONT.x, FRONT.z]],
  resumeSteps: [
    [1, (rt) => chikara.start(rt, C)],
    [2, (rt) => chikara.retreat(rt, C)],
    [3, function (rt) {
      const K = rt.flags.chi;
      for (const g of [K?.foe, K?.foe2, K?.oi, ...(K?.shot || []), K?.ally]) if (g) for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u);
      if (K?.clash?.mesh) K.clash.mesh.visible = false;
      this.night(rt);
    }],
    [4, 'weir'],
    [5, function (rt) { this.openWeir(rt); kobuneSt.start(rt, C); }],
    [6, function (rt) {
      const K = rt.flags.kob;
      for (const g of [...(K?.groups || []), K?.guns]) if (g) for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u);
      for (const b of K?.boats || []) b.mesh.visible = false;
      this.storm(rt);
    }],
    [7, function (rt) {
      for (const g of rt.flags.raids || []) for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u);
      this.mend(rt);
    }],
    [8, (rt) => kaijo.start(rt, C)],
  ],
  resumeAt(rt, step) {
    // 前段の印へ自動的に戻すと、避難再開時に西の堰へ置かれてしまう。
    const at = step === 2 ? RAIDAT : step === 4 ? { x: START.x - 4, z: START.z + 4 } :
      step === 5 ? { x: KU.x + 2, z: KU.z + 4 } : step === 6 ? { x: EVAC0.x + 4, z: EVAC0.z + 2 } :
      step === 7 ? { x: BREAK.x + 2, z: BREAK.z + 2 } : step >= 8 ? FRONT : START;
    return { x: at.x, z: at.z };
  },
  missionStyle: 'lesson',
  winWord: '忍城、開城',
  victoryCaption: '水攻めでは落とせず、小田原開城の後に明け渡された',
  noCouriers: true, noTaisho: true, noReserve: true, noWake: true,
  frontlineDensity: false,
  lethal: { soft: true },   // 命懸けの戦場（11/9 係A：堰の段が延びないよう soft）
  enemyTactics: false,
  prelude: false,
  playerAtkMax: 3,
  quietArmyCalls: true,   // K358（忍城の写真）：堤を守る段から開城まで左上に「味方が追撃に移った」が残った（追う戦ではない）
  // 退く・避難する間と深手の休息中は、打ち込み直前だけ受けて歩みを止めない。
  botGuardFlee: (b) => b.flags.step === 2 || b.flags.step === 6 || b.flags.step === 1 && (b.chiRest || b.player.u.hp < b.player.u.maxHp * 0.4),
  strictFireOrders: true,   // 退却時は近い主人公にも「撃つな」を守る。弓だけが退く背を撃ち続けない。
  missionSingleLine: true, hideGuideSteps: true, noPlayerFoot: true,
  // 行き先は頭上の印一つ（kaito AL・AS・AV15）。ついていく相手の青い印は出さない。名札は近くの将だけ
  // 11/8 critic60（五2・N・AS）：途中で出たり消えたりする小さな地図は出さない。城代の長親の名札は門の前から見せない
  // 11/19 クラウド持ち主（物差し⑥ 切れ口の段 650秒の写真）：舟の段で討った名を伏せた侍大将の亡骸に「城方の侍大将　討死」の字の札が画面の真ん中に残った（字は出さない決まり）。名の無い役の亡骸の札は出さない
  noMiniMap: true, hideNameTag: (u) => u?.name === '成田長親' || (!u?.alive && u?.name === '城方の侍大将'),
  keepBattleSigns: true,   // 行き先を案内する間も、敵全員の赤い▼・両軍の人数・武将名を残す。
  enemyTriangleAll: true,   // 遠い密集や目標の印との重なりでも、見えている別の城兵の▼を間引かない。
  sightBlocked: boardSightBlocked,
  // 堤の陰の胴や、塀の内の兵を頭上の▼だけで透視しない（全戦の通し確認・11/10）。
  // 頭だけが土手から出ていても、胴が隠れていれば印を出さない。
  // 11/21 クラウド持ち主（K564 重さ・frame_prof 240秒：この判定が一コマ 0.9ms＝印の三か所から同じ兵を毎コマ見通す）→兵ごとに 0.2秒だけ答えを覚える
  enemySignVisible: (rt, u) => {
    if (!(u.alive && !u.gone && !u.camHidden && !u.boatSeat?.aboard && u.mesh?.visible !== false)) return false;
    if (u._oshiSgT != null && rt.t >= u._oshiSgT && rt.t - u._oshiSgT < 0.2) return u._oshiSgV;
    u._oshiSgT = rt.t; return (u._oshiSgV = sightPoint(rt, u.pos, 170, true, u.mounted ? 1.6 : 0.8));
  },
  // 控えの軽い兵も胴が見える時だけ。頭上への判定だけでは堤の陰に▼が浮く。
  lightEnemySignVisible: (rt, p) => sightPoint(rt, p, 170, true, 0.8),
  nearAllyFadeRadius: 3,   // 11/8 critic60 九7：堤を走る時、カメラの前の味方の黒い背中が自分を塞いだ。視線の上の味方を広めに透かす
  goalSignDistanceAlways: true,   // 堰や門前へ近づいても、場所の名から距離を消さない。
  noLeaderFollow: true, nameRange: 30, goalSignOnly: true,   // 本丸の城代（成田長親）の名と命の棒を門の前から見せない（kaito AS：総大将は討てる所に見せない）
  // 時が飛ぶ所だけ、画面の真ん中に次の目標を短く出す（kaito AT7）
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /^(その夜|六月　堤が出来た|六月　城は水に浮かぶ|六月十八日の夜|六月の末|七月　小田原開城)/.test(t),
  nearbyAllySignLimit: 0, foeMarks: true, enemyTriangleSigns: true, foeMarkRange: 30,
  missionPinCaption: '',
  goalSignNoLabel: true,     // 11/4 jin：▼の上に「敵をたおせ」などの字を出さない（字は使わない・kaito 10/23）
  meleeGuide: () => false,   // 11/4 jin（Simple・BH6）：「敵をたおせ」の札と敵を指す矢印は出さない。敵は頭上の▼で分かる
  // ④堰の段は、前を埋める新手（depth_reserve.js frontFill）を堰の 50m 内にだけ置く（11/14 クラウドゆ act bot：本人の向く先へ新手が置かれ続け、
  //   追ううちに堰から150m 離れた (-143,154) まで出て670秒戻らず時切れ）
  // 退却・決壊・開城では包囲の新手を出さず、ほかの段でも沼底に補充しない。
  // 11/18 クラウド持ち主（act bot 寄せの居所の記録）：堰の段で味方の新手が堤の上 (-29,18) に湧き、堰へ寄せる城兵を本人の三十歩手前で斬り尽くした（本人の討ち取り0）。
  //   堰板を抜くまでは味方の新手を出さない（区の足軽が本人の後ろに付く）
  // 12/05 09時 UTC クラウド 忍城の持ち主（台帳 11/19 の残り・act bot 567秒 決壊の段★★「味方の新手 12人が (43,25) で一点に重なり止まる・号令 move・行き先25m」）：
  //   大雨の夜は人足と兵を丸墓山へ逃がす段。浸水する陣の脇に味方の新手を補充しない（時が飛ぶ所で前の段の新手も引き揚げる・下の storm）
  // 12/12 22:30 UTC クラウド 忍城の持ち主（act bot --mobile 2232 の156秒 退く段★★「味方の新手 12人が (26,27) で一点に重なり止まる・号令 hold・行き先無」）：
  //   退く段は三成の下知で前衛ごと丸墓山へ引く段。退く道の脇に味方の新手を補充しない（城方の新手も退く段は出さない・十二人減って軽い）。
  //   reserveNoAlly は読み込みの時に一度だけ見られ段で変わらないので、置く度に見る下の reserveOk で止める。?k1212tn=0 で前
  reserveNoAlly: (rt) => rt.flags.step === 4 && !rt.flags.weirOpen || rt.flags.step === 6,
  // 11/21 クラウド 忍城の持ち主：堤が切れた後は寄せ手の布陣の塊を起こさない（丸墓山の高みで水の引くのを待つ。fjToHill）→ 12/05 に下の spawn の上の fujinWakeHold へ一つにまとめた
  // 12/12 22:40 UTC 同じ持ち主：上の reserveNoAlly（堰を抜く前の堰の段・決壊の段は味方の新手を出さない）も読み込みの時の一度だけで効いていなかった→味方の側（foe=false）の置き場もここで止める
  reserveOk: (rt, p, foe) => !(K1212TN && rt.flags.step === 2) && !(K1212TN && !foe && (rt.flags.step === 4 && !rt.flags.weirOpen || rt.flags.step === 6)) && (!foe || (rt.flags.step !== 2 && rt.flags.step !== 6 && rt.flags.step !== 8 &&
    rt.world.heightAt(p.x, p.z) >= (rt.flags.lakeY ?? LAKE_LO) + 0.3 &&
    (rt.flags.step !== 3 || near(p, RAIDAT, 18)) &&
    // 11/19 07:30 UTC クラウド持ち主（act bot 2戦が時切れ・POSLOG：柵の段で本人が深手で土手を下がった先＝石田の陣の脇 (-12,-15) に、城方の新手が二十人余り湧き続け、
    //   柵へ戻れず二百秒斬り合って①が263〜319秒）→柵の段の城方の新手は柵の二十四歩内だけ（城の兵が寄せ手の陣の後ろに湧かない）
    (rt.flags.step !== 1 || !rt.flags.chi?.saku || near(p, rt.flags.chi.saku, 24)) &&
    (rt.flags.step !== 4 || Math.hypot(p.x - WEIR.x, p.z - WEIR.z) < 50) &&
    (rt.flags.step !== 7 || near(p, MEND_AT, 24)))),
  noFrontFill: true,          // 共通の奥の乱戦は沼の水の上に立ってしまう（水面が見えず、水攻めの広さが出ない）。乱戦は土橋の上に置く（camps）
  learningFight: true, playerTaken: 0.32, playerRegen: 0.05,   // 11/8：十五分の戦。傷が積もりすぎないよう戻りを少し早く
  autoTargetCamera: true, steadyMeleeCamera: true, closeCombatAssist: true,
  noWinCrane: true, compactIntro: true,
  // 11/5 fix3：井楼櫓を取る別の目標と入口の印・「櫓の入口から中へ」の札を出さない（印はいつも一つ・目標は段の六つだけ）
  noYaguraTask: true,
  // 兵の声の家の名（隊の家の鍵 → 声の「〇〇の兵」）
  speakerHouse: { narita: '成田', ishida: '石田', asano: '浅野', sanada_kuro: '真田', otani: '大谷', satake: '佐竹' },
  introText: () => '石田三成の下で、沼に浮かぶ忍城を囲む。まずは力で、浅瀬の土手から城の外の柵へ寄せる。',
  minutes: 16,
  victoryTitle: '忍城、開城',
  // 11/9 軍勢の厚み（docs/army_depth_howto.md）：沼を囲む寄せ手の陣立て（石田・大谷・佐竹と、湖の向こうの長束・中江の手）。城方は島の曲輪ごとに。
  //   囲みと籠城なので、どちらの備も自分からは出ない（hold）。本物の隊は bind で結ぶ
  depth: {
    A: { name: '寄せ手', facing: -Math.PI * 0.75, honjin: { x: MARU.x, z: MARU.z }, mpu: 8, formation: '鶴翼', terrain: 'marsh', flag: 'ishida', armor: 0x24221f, openAt: 9999, attrition: 0,
      sonae: [
        { id: 'guard', layer: 'sakite', wing: 'center', men: 1500, taisho: '', bind: (rt) => rt.flags.guard, hold: true },
        { id: 'satake', layer: 'ichi', wing: 'left', men: 6000, taisho: '佐竹義宣', flag: 'satake', bind: (rt) => rt.flags.satake, hold: true },
        { id: 'nagatsuka', layer: 'ichi', wing: 'right', men: 3000, taisho: '長束正家', at: { x: 40, z: -150 }, hold: true },
        { id: 'otani', layer: 'ni', wing: 'center', men: 1500, taisho: '大谷吉継', flag: 'otani', bind: (rt) => rt.flags.otani, hold: true },
        { id: 'honjin', layer: 'hatamoto', wing: 'center', men: 12000, taisho: '石田三成', bind: (rt) => rt.flags.mitsunari, hold: true },
      ] },
    B: { name: '成田', facing: Math.PI * 0.25, honjin: { x: CASTLE.x, z: CASTLE.z }, mpu: 8, formation: '方円', terrain: 'castle', flag: 'narita', armor: 0x2c2620, openAt: 9999, attrition: 0,
      sonae: [
        { id: 'hon', layer: 'hatamoto', wing: 'center', men: 2600, taisho: '成田長親', bind: (rt) => rt.flags.narita, hold: true },
      ] },
    honjinView: { A: false, B: false },   // 陣幕と本丸は戦のファイルが作る
  },
  // 12/05 クラウド 忍城の持ち主（act bot 2戦とも 186〜231秒「敵を前に20秒止まった」・描かずの足跡：退く段の後、全戦共通の K457 の起こし（fujin_wake.js）が
  //   堤の外の囲みの備を七つ（大谷・石田の先手・浅野の控え 一つ四十余人・計三百人ほど）起こし、佐間口の門 (-71,-83) から二の丸の内 (-81,-92) へ詰め続けた）：
  //   指示書（oshi_spec_1109.md）は「城の中に入るのを必須にしない・最後に城を力攻めで落とさない」・②退く段は「前衛を引け」。力攻めの段（step 1）の後は、
  //   囲みの味方の備を起こさない（城方の寄せは堤の区・堰・切れ口で筋書きの新手が受ける）。起きていた備は退く段で元の持ち場へ戻す（下の update）
  //   （11/21 の「堤が切れた後（step 6〜）は起こさない」も、この step 2 からの内に入る。?oshifj=0 で前の step 6 からに戻す＝前後の比べ用）
  // 12/11 kaito_play_1211 の16・17（本人が動かない300秒：力攻めの段で起きた大谷・石田の先手の備が柵の守りと成田の手を討ち尽くした）：
  //   力攻めの段（step 1）も、本人が柵の口の六十歩内へ寄せるまでは囲みの味方の備を起こさない。?k1211_17=0 で前
  fujinWakeHold: (rt, g) => g?.team === rt.player?.u?.team && ((rt.flags.step ?? 1) >= ((typeof location !== 'undefined' && /[?&]oshifj=0\b/.test(location.search)) ? 6 : 2) ||
    !(typeof location !== 'undefined' && /[?&]k1211_17=0\b/.test(location.search)) && (rt.flags.step ?? 1) <= 1 && !(rt.flags.chi?.saku && rt.player?.u && Math.hypot(rt.player.u.pos.x - rt.flags.chi.saku.x, rt.player.u.pos.z - rt.flags.chi.saku.z) < 60)),
  spawn: { x: START.x, z: START.z, heading: Math.atan2(-1, -1) },
  world: {
    groundHalf: Math.round(180 * WK), moveLim: Math.round(176 * WK),   // K834 12/09 クラウドせ：倍にした囲みの備（布陣の表）まで地面と動ける端を広げる
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    seed: 1590,
    time: 'day',   // 11/8：始めの力攻めは昼。夜討ちの段（night）で夜にする
    // 夜の月明かりの持ち上げを控えめに（既定の 3.4 では黒い具足が青白く光り、白い兵の塊に見えた・kaito 十5）
    nightLift: 1.8,
    // 11/8 critic60（四3・十5・四6）：夜の具足が真っ白な銀に光り、城兵と見分けがつかなかった。月の照り返しを抑え、夜の増感を下限に。梅雨の昼は一面の薄雲
    unitNightScale: .5, lowNightExposure: 1.1, overcast: true,
    lightning: true,            // 六月十八日の夜の豪雨の稲光
    muddy: 0.6,
    height,
    paths: [DIKE, DIKE2],
    mountainScale: 0.12, mountainHaze: 0.85,
    mergeFenceBatches: true,                   // 忍城の板塀を一つの束に（castle）   // 関東の平らな低地。近くに山は無い（遠い秩父を低く霞ませるだけ）
    streams: [{ pts: RIVER, w: 6, depth: 1.1 }],
    tint(x, z, h, c) {
      // 沼の泥と、堤の盛り土
      const rb = Math.hypot(x - BASIN.x, z - BASIN.z);
      if (rb < 100) { const k = 1 - sm((rb - 70) / 30); c.setRGB(c.r * (1 - 0.5 * k) + 0.2 * k, c.g * (1 - 0.5 * k) + 0.2 * k, c.b * (1 - 0.5 * k) + 0.14 * k); }
      // 12/25 K1325：畦道は踏み固めた土の色（草の板に見せない。頂点の色だけ）
      if (MICHI) { const dm = michiOut(x, z); if (dm < 3.5) { const k = Math.min(1, (3.5 - dm) / 3); c.setRGB(c.r * (1 - 0.6 * k) + 0.32 * k, c.g * (1 - 0.6 * k) + 0.26 * k, c.b * (1 - 0.6 * k) + 0.18 * k); } }
      const dd = dikeD(x, z);
      if (dd < 6) { const k = 1 - dd / 6; c.setRGB(c.r * (1 - 0.6 * k) + 0.36 * k, c.g * (1 - 0.6 * k) + 0.3 * k, c.b * (1 - 0.6 * k) + 0.22 * k); }
    },
    fieldStage: 'seedling',
    paddy(x, z) {
      // 堤の外の田（沼・堤・丸墓山・陣は外す）
      if (Math.hypot(x - BASIN.x, z - BASIN.z) < 112 || dikeD(x, z) < 10 || near({ x, z }, MARU, 40) || near({ x, z }, CAMP, 16)) return 0;
      if ((Math.floor(x / 14) + Math.floor(z / 12)) % 3 === 1) return 0;
      const ex = Math.min(((x % 14) + 14) % 14, 14 - ((x % 14) + 14) % 14), ez = Math.min(((z % 12) + 12) % 12, 12 - ((z % 12) + 12) % 12);
      return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.8) / 0.6)) * 0.8;
    },
    trees: Math.round(260 * WK), tufts: 3600,
    groves: OSHI_CONE ? [] : [[-37.8, -31], [-8.9, -26.5], [-14.9, -30.4], [-27.9, -45.7]].map(([x, z]) => ({ x, z, r: 0, n: 1, kind: 'broad' })),   // 沈みかけの木四本（もとは円すい）
    treeDensity: (x, z) => (Math.hypot(x - BASIN.x, z - BASIN.z) < 120 || dikeD(x, z) < 12 ? 0 : x > 140 || z > 130 ? 1 : 0.2),
    clear: (x, z) => dikeD(x, z) < 10 || near({ x, z }, CAMP, 18) || near({ x, z }, MARU, 38) || !!MICHI?.on(x, z),   // 畦道の天端には細かなうねりを足さない（水面の下へ欠けない）
    fleeWay: retreatWay,
    fleeOut: (x, z, team) => team === 1 && near({ x, z }, CASTLE, 14),
  },
  sides: { a: { name: '寄せ手（石田三成）', mon: 'ishida' }, b: { name: '忍城（成田）', mon: 'narita' } },
  // 12/12 クラウド 忍城の持ち主（重さ・perf_1211）：三度目の夜討ちの正木丹波守（馬・兜）は出る一歩で軽い形と馬を組んでいた→支度の間に同じ姿で作り置く（army_reserve.js warmNamedLater・夜討ちの dress と同じ指定）
  namedLater: [{ type: 'busho', faction: 'narita', o: { ...HOJO, name: '正木丹波守', horse: true, hat: 'kabuto_m' } }],

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    const F = rt.flags, W = rt.world;
    F.step = 0; F.ek = 0; F.ak = 0; F.raid = 0; F.raids = []; F.holdWaves = 0;
    waters(rt); reeds(rt); yield 1; yield* castleK(rt); yield 1; camps(rt); weirGate(rt); farDike(rt); sinkables(rt);
    // 12/12 クラウド 忍城の持ち主（重さ・perf_1211 その六）：柵の段に入るコマ（chikara.start）に竹束の形と竹の肌の絵の初作り 21ms が残った→
    //   読み込みの間に一度作っておく（形と材質は使い回し。置き場・数・見た目は同じ）。?k1212tbw=0 で前
    if (!/[?&]k1212tbw=0\b/.test(globalThis.location?.search || '')) { tabaGeo(false, false, false, false, false); yield 1; tabaMat(); }
    // 11/8 critic60（八1・四6）：沼と堤の切れた水の上に血の赤い丸を置かない（沼の水面は戦の作りなので、共通の水の調べに掛からない）
    { const st0 = rt.army.stain.bind(rt.army); rt.army.stain = (x, z, ...a) => {
      const h = W.heightAt(x, z);
      const lake = near({ x, z }, BASIN, 108) && h < F.lakeY + 0.05;
      const flood = F.flood?.visible && Math.hypot(x - F.flood.position.x, z - F.flood.position.z) < 96 && h < F.floodY + 0.05;
      return lake || flood ? null : st0(x, z, ...a);
    }; }
    // 11/5 fix3（Simple・kaito 五1）：戦い方の説明の札（横腹の数・塀の陰・刃の光の構え・下がる所）は出さない。兵の叫びはそのまま
    yield 1; const bark0 = rt.bark.bind(rt);
    rt.bark = (text, warn) => (/横腹を突いている|の陰に入った|刃が光った。|味方のいる所まで下がれ|櫓の入口|構えでは防げない|囲まれる前に動け/.test(text || '') ? undefined : bark0(text, warn));
    // 主人公の組と、区を守る三成の足軽
    const n = RANKS[rt.G.rank]?.squad;
    if (n) rt.makeSquad({ x: START.x + 3, z: START.z + 3 }, Math.atan2(-1, -1), [{ kind: 'spear', n }]);
    yield 1; F.guard = yield* allyGroupK(rt, { faction: 'ishida', name: '石田勢の足軽', anchor: { x: RAIDAT.x + 3, z: RAIDAT.z + 3 },   // 11/7：浅瀬の口で主人公と並んで夜討ちを受ける（前は区の奥に残り、主人公の 25m 内の味方が 0 人だった・critic60）
  facing: Math.atan2(-1, -1), width: 8, aggro: 7, noRout: true, formation: 'line', dmgMult: 0.6 },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 8 }, { type: 'gun', n: 2 }], ISHI));
    yield 1; F.guard.ai = false; F.guard.order = 'hold';   // 区の足軽は人夫の前を離れない（沼の中まで夜討ちを迎えに出ない）
    F.guard.stay = true; F.guard.directOrders = true;
    // 区の足軽は三度の夜討ちを受けても半ばは残る（前は②の始まりに一人しか残らず、③で連れる兵がいなかった）
    yield 1; for (const u of F.guard.units) { u.maxHp *= 2; u.hp = u.maxHp; }   // 共通の「一緒に突っ込む」（ally_charge）で区の足軽が城の口まで駆けて行き、夜討ちと向こうで斬り合っていた
    // 区の足軽の後ろに、堤に沿って並ぶ石田勢の控え（寄せ手二万三千の一手）
    KIT.backOf(rt, F.guard, { flag: 'ishida', armor: ISHI.armor, kind: 'spear', w: 18, depth: 8, count: 160, gap: 4, seed: 10901 });
    // 堤を築く人夫（逃がす時も、この組を数える）
    F.porters = yield* allyGroupK(rt, { faction: 'ishida', name: '堤の人夫', fullStrength: true, anchor: { x: KU.x - 3, z: KU.z + 3 }, facing: Math.atan2(-1, -1), width: 5, aggro: 0, fixed: true },
      [{ type: 'porter', n: 16, o: { flag: null, hat: 'none', armor: 0x4a4034, lace: 0x5a4e3c, cloth: 0x6a5a44, haori: null, mon: null, porterLoad: dohyoLoad() } }]);
    F.porters.stay = true; F.porters.directOrders = true;
    // 11/7：人夫は狙わせない（前は夜討ちに十人のうち半ばを討たれ、③で連れて逃げる者が五人しか残らなかった・critic60）
    // 11/20 cloud-21（司令塔：今の main で act 0/2）：軍勢を本物で増やした後、決壊の段の前に人夫が討たれ尽くし（act bot の足跡：逃がす組 0〜1人）、
    //   「逃がす人足と兵が半分を切った」で負けた。土俵を担ぐ人夫は戦わない者なので、戦のあいだ討たれない（敵は弱めない）
    yield 1; for (const u of F.porters.units) u.invuln = true;
    //   足跡ではさらに、退く段（段2）で人夫が崩れて逃げ、戦場の端へ出て消えた（人夫 16→0・区の足軽 6→1）。人夫と区の足軽は崩れない（逃がす時に数える組）
    F.porters.noRout = true; if (F.guard) F.guard.noRout = true;
    //   本当の訳：退く段で本人が本陣（丸墓山）へ着くと、本物の兵の上限（軍勢を増やした後は届く）で、共通の上限の外し（depth_reserve.js の pruneFar）が
    //   本人から百m より遠い名無しの兵＝堤の人夫十六人を一度に外していた（act bot の足跡 142秒）。逃がす時に数える人夫と区の足軽は外さない
    for (const g of [F.porters, F.guard]) if (g) for (const u of g.units) u.keepReal = true;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; for (const u of F.porters.units) u.noTarget = true;   // 人夫は斬り込まない（前は「一緒に突っ込む」で土俵を背負ったまま浅瀬の城兵へ駆けて行き、討たれた）
    // 総大将の石田三成は丸墓山の上の本陣を動かない。旗本・馬廻の何百に囲まれる（kaito AR3・AV7）
    yield 1; F.mitsunari = yield* allyGroupK(rt, { faction: 'ishida', name: '石田三成の旗本', anchor: { ...MARU }, facing: Math.atan2(-1, -1), width: 8, aggro: 0, fixed: true, noAI: true },
      dress([{ type: 'busho', n: 1, o: { name: '石田三成', invuln: true, horse: false, hat: 'kabuto_m', flag: 'ishida' } }, { type: 'samurai', n: 8 }, { type: 'ashigaru', n: 6 }], ISHI));
    // 11/4 jin（AV7）：総大将の三成は本陣の床几に座る。大谷吉継は馬上で脇に控える
    yield 1; const mitsu = F.mitsunari.units.find((u) => u.name === '石田三成'); if (mitsu) mitsu._crouch = true;
    KIT.backOf(rt, F.mitsunari, { flag: 'ishida', armor: ISHI.armor, kind: 'mixed', w: 20, depth: 10, count: 260, gap: 3, seed: 10902 });
    // 大谷吉継は三成の脇に、自分の家の対い蝶の旗と供回りで控える（三成の旗の中に混ぜない）
    yield 1; F.otani = yield* allyGroupK(rt, { faction: 'otani', name: '大谷吉継の手', fullStrength: true, anchor: { x: MARU.x - 7, z: MARU.z + 4 }, facing: Math.atan2(-1, -1), width: 5, aggro: 0, fixed: true, noAI: true },
      [{ type: 'busho', n: 1, o: { name: '大谷吉継', invuln: true, horse: true, hat: 'kabuto_m', flag: 'otani', mon: 'otani', armor: ISHI.armor, lace: ISHI.lace } },
        { type: 'samurai', n: 3, o: { flag: 'otani', mon: 'otani', armor: ISHI.armor, lace: ISHI.lace } }, { type: 'ashigaru', n: 3, o: { flag: 'otani', mon: 'otani', armor: ISHI.armor, lace: ISHI.lace } }]);
    // 11/6 専門家の目：寄せ手の半ばは佐竹義宣ら北関東の大名衆（battle_learn）。石田の旗だけの寄せ手にしない。佐竹の手は堰の西の堤の外（川との間）に陣取る
    yield 1; yield* shoshou.installK(rt, { MARU, ISHI });
    yield 1; F.satake = yield* allyGroupK(rt, { faction: 'satake', name: '佐竹義宣の手', fullStrength: true, anchor: { ...SATAKE }, facing: Math.atan2(-0.3, -1), width: 6, aggro: 0, fixed: true, noAI: true },
      [{ type: 'busho', n: 1, o: { name: '佐竹義宣', invuln: true, horse: true, hat: 'kabuto', flag: 'sashi:satake:#202638:#c9a653', mon: 'satake' } },
        { type: 'samurai', n: 3, o: { flag: 'satake', mon: 'satake', armor: ISHI.armor, lace: ISHI.lace } }, { type: 'ashigaru', n: 6, o: { flag: 'satake', mon: 'satake', armor: ISHI.armor, lace: ISHI.lace } }]);
    yield 1; KIT.backOf(rt, F.satake, { flag: 'satake', armor: ISHI.armor, kind: 'spear', w: 14, depth: 6, count: 120, gap: 3, seed: 10906 });
    // 城代の成田長親は本丸の屋形の前を動かない
    yield 1; F.narita = yield* enemyGroupK(rt, { faction: 'narita', name: '成田長親の手', anchor: { x: CASTLE.x + 7, z: CASTLE.z + 3 }, facing: Math.PI / 4, width: 6, aggro: 0, fixed: true, noAI: true, noRout: true },
      dress([{ type: 'busho', n: 1, o: { name: '成田長親', invuln: true, horse: false, hat: 'kabuto_m' } },
        // 12/28 K1749：成田方の侍大将の柴崎和泉守・酒巻靱負（忍城の戦い）が長親の脇に控える。侍六人のうち二人を替えた（数は同じ）
        { type: 'busho', n: 1, o: { name: '柴崎和泉守', invuln: true, horse: false, hat: 'kabuto_m' } }, { type: 'busho', n: 1, o: { name: '酒巻靱負', invuln: true, horse: false, hat: 'kabuto_m' } }, { type: 'samurai', n: 4 }], HOJO));
    yield 1; F.naritaU = F.narita.units[0];
    if (F.naritaU) { F.naritaU._crouch = true; F.naritaU.mustLive = true; }   // 城代は本丸の屋形の前の床几に座る（11/4 jin・AV7）
    // 本丸の屋形の周りを固める城兵の控え（島に収まる小さな塊。kaito AT4・AV7）
    yield 1; KIT.backOf(rt, F.narita, { flag: 'narita', armor: HOJO.armor, kind: 'mixed', w: 9, depth: 6, count: 90, gap: 0, seed: 10905 });
    // 戦の前の会話（史実：水攻めは秀吉の命。六月十二日の書状）
    const me = nm(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.obj('main', MISSIONS[0], 'main');
    rt.after(0.8, () => rt.say('石田三成', '忍の城、まずは力で当たる。浅瀬の土手から、城の外の柵を破れ', 3.4));
    rt.after(4.6, () => rt.say(me, 'まわりは沼と深田……寄れる道は土手一本でござるな', 3.2));
    rt.after(8.2, () => rt.say('大谷吉継', '城主の成田氏長は小田原に籠もっておる。城を守るは一門の長親じゃ', 3.6));
    yield 1; rt.after(12, () => chikara.start(rt, C));
  },

  // ① 夜討ち：城から三度、堤の人夫へ寄せてくる
  night(rt) {
    const F = rt.flags;
    if (F.step >= 3) return;
    // 通常の軍議と途中再開の両方で、退却中だけ止めた射撃を戻す。
    const K = F.chi;
    if (K) {
      if (rt.world?.def && Object.hasOwn(K, 'strictWas')) rt.world.def.strictFireOrders = K.strictWas;
      for (const g of K.fireWas || []) g.fire = true;
      for (const [u, a, b] of K.ammoWas || []) { u.arrowAmmo = a; u.gunAmmo = b; }
      // 退く間だけ柵の内に置いた鬨の城兵（chikara.js）は夜の段で消し、本物の兵の数を返す
      if (K.toki) { for (const u of K.toki.units) if (u.alive && !u.gone) (K1226WK ? hideOff(rt, u) : rt.army.despawn(u)); K.toki = null; }
    }
    F.step = 3; F.stepT = rt.t; F.raidK0 = rt.stats?.kills || 0;   // 12/12 11時半 UTC：夜討ちの段で本人が討った数（K1212RK）
    rt.setPhase('night');
    // 12/25 02 UTC クラウド 忍城の持ち主（K1225MC・act bot --mobile 0211 の★★：281秒 堰の段で進軍の序の『行軍の列』十人（足軽八・弓二）が
    //   浅瀬の脇 (-72,-82) に move のまま一点に重なって止まる。序の列は march_prologue.js の掃除が『画面の外で四十m 先』を待って外すが、
    //   力攻めと退く段の間ずっと本人の目の届く所に残り、夜・堰・普請の段まで飾りのまま居座って本物の兵の上限の枠も食っていた）
    //   → 時が飛んで夜になるこの移しで、本人の二十m より遠い序の列の兵を外す（近い者は今まで通り掃除に任せる・?k1225mc=0 で前）
    if (!(typeof location !== 'undefined' && /[?&]k1225mc=0\b/.test(location.search))) {
      const PU = rt.player?.u;
      for (const g of rt.army.groups) if (g && g.prologue && g.marchDeco && g.units) for (const u of g.units.slice()) {
        if (u.alive && !u.gone && !(PU && Math.hypot(u.pos.x - PU.pos.x, u.pos.z - PU.pos.z) < 20)) { try { if (K1226WK) hideOff(rt, u); else rt.army.despawn(u); } catch (e) { /* 外せなければ残す */ } }
      }
    }
    // 11/18 23:20 UTC クラウド持ち主（物差し⑥ 150秒の写真：夜討ちの段に入って十秒、空が昼の白さのまま月だけ出ていた）：軍議の後に時が飛ぶので、四十五秒の移ろいをせずすぐ夜に
    rt.world.setTime('night', true);
    rt.obj('main', MISSIONS[2], 'main');
    // 11/18 クラウド K358（司令塔の照らし直し：200秒の写真は暗い堤に二三人で大軍に見えない）：区の人夫と足軽の手に松明。暗い堤で人の列が見える
    // 11/18 司令塔の照らし直し：200秒の写真の半ばが「本人の周りに兵が無い堤」だった。本人の立つ堤の区にも石田勢の番を一組（本物・持ち場を離れない）
    // 12/12 クラウド 忍城の持ち主（重さ・perf_1211）：夜へ移るコマで堤の番と新手の二組（17人）と松明を一度に作り、一歩 20ms 余りの山（描かずの一歩の山の調べ）。
    //   二組は一コマ二人ずつ組み（queueSpawn・数と並びは同じ。移しの暗転 0.6 秒の内にそろう）、松明は組がそろってから持たせる
    const torchesNow = () => { if (!F.nightTorches && F.step === 3) F.nightTorches = carryTorches(rt.world, [...(F.porters?.units || []).filter((u, i) => i % 2 === 0), ...(F.guard?.units || []).slice(0, 3), ...(F.guard2?.units || []).slice(0, 2), ...(F.guard3?.units || []).slice(0, 2)]); };
    let waitN = 0;
    const done = () => { if (--waitN <= 0) torchesNow(); };
    if (!F.guard2) {
      waitN++;
      F.guard2 = allyGroup(rt, { faction: 'ishida', name: '堤の番', anchor: { x: START.x + 3, z: START.z + 4 }, facing: Math.atan2(-1, -1), width: 6, aggro: 7, noRout: true, formation: 'line', dmgMult: 0.6, queue: done },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], ISHI));
      F.guard2.ai = false; F.guard2.order = 'hold'; F.guard2.stay = true; F.guard2.directOrders = true;
    }
    // 11/18 クラウド持ち主（act bot の止まりの記録：力攻めと退く段で区の足軽が 1〜3 人まで減り、200秒の写真は浅瀬の口に本人一人）：
    //   夜に入る時、区の足軽が六人を切っていれば、浅瀬の口へ石田勢の新手を一組足す（本物・持ち場を離れない。堰の段へ移る時に片付ける）
    const liveN = (g) => (g?.units || []).filter((u) => u.alive && !u.gone).length;
    if (!F.guard3 && liveN(F.guard) < 6) {
      waitN++;
      F.guard3 = allyGroup(rt, { faction: 'ishida', name: '石田勢の足軽', anchor: { x: RAIDAT.x + 1, z: RAIDAT.z + 5 }, facing: Math.atan2(-1, -1), width: 7, aggro: 7, noRout: true, formation: 'line', dmgMult: 0.6, queue: done },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }, { type: 'gun', n: 1 }], ISHI));
      F.guard3.ai = false; F.guard3.order = 'hold'; F.guard3.stay = true; F.guard3.directOrders = true;
    }
    if (!waitN) torchesNow();
    torchLine(rt, true);   // 11/18 クラウド K358：「松明が堤の上をどこまでも」の台詞に絵が無かった（874×402 の写真で堤の上が暗い一本道）
    rt.world.setRainTarget?.(0.5);   // 11/7：梅雨の夜（星空の晴れた夜にしない）。11/8：0.25 では一粒も見えなかった
    F.buildT = rt.t;   // 堤の普請の進み（時で進む。夜討ちが人足に迫る間は遅れる）
    F.build = F.build || 0;
    // 12/12 クラウド 忍城の持ち主（重さ）：一度目の夜討ち（八人を作って土手に並べる）は、夜へ移るコマ（前の段の組の手放し・空の移り）と分け、暗転の明ける 0.6 秒の後のコマで出す
    rt.after(0.6, () => { if (F.step === 3 && !F.raid) this.raid(rt); });
    // 城攻めなのに、敵でなく地面を攻め始める（docs/oshi_spec_1109.md）
    rt.after(3.5, () => { if (F.step === 3) rt.say('石田勢の足軽', '見よ、松明が堤の上をどこまでも続いておる。何千の人足じゃ', 3.4); });
    rt.after(70, () => { if (F.step === 3) rt.say('長束正家', '西は川の際まで、南は丸墓山の先まで。土手が繋がってゆくぞ', 3.6); });
    // 本から足した（sanada_zukan_1114：三成の堤は城を巻いて七里ほど＝約28km）
    rt.after(34, () => { if (F.step === 3) rt.say('堤の人夫', '城ひとつを七里も巻く堤じゃと。こんな普請は見た事がない', 3.4); });
  },
  raid(rt) {
    const F = rt.flags;
    if (F.raid >= 3 || F.step !== 3) return;
    const i = F.raid++, last = i === 2;
    F.raidT = rt.t;
    // 11/4 jin：夜討ちは城の口から浅瀬の土手（水を入れる前は乾いた道）を伝って来る。前は沼の深みに出て、兵が首まで沈んで見えた
    // 11/21 23:30 UTC クラウド忍城の持ち主（act bot --mobile 243秒★★：夜の段の始めに本人がもう浅瀬の口に立ち、一度目の夜討ちが城の口から五十七歩を歩く間、六秒なにも起きない）
    //   →本人が口の十四歩内で夜を迎えたら、一度目の夜討ちも二度目と同じ浅瀬の手前から寄せる（暗がりの三十歩先・松明が動くのが見える）
    const pu = rt.player?.u, early = i === 0 && pu?.alive && Math.hypot(pu.pos.x - RAIDAT.x, pu.pos.z - RAIDAT.z) < 14;
    const at = i % 2 || early ? { x: FORD.x - 6, z: FORD.z - 6 } : { x: (FORD.x + GATE.x) / 2, z: (FORD.z + GATE.z) / 2 };
    const g = enemyGroup(rt, { faction: 'narita', name: '城の夜討ち', anchor: at, facing: Math.atan2(FORD.x - at.x, FORD.z - at.z), fleeDir: { x: -1, z: -1 }, width: 2, noRout: true, formation: 'column', roadColumn: true, followColumnRoad: true, morale: 80,
      order: 'move', dest: { x: RAIDAT.x, z: RAIDAT.z }, speed: 3.2, aggro: 5, dmgMult: 0.32, queue: (q) => place(q) },   // 11/8：夜討ちを四度にしたので一度の重さを下げる   // 11/7：浅瀬の口へ（前は区の奥の人夫へ向かった）
    dress([{ type: 'samurai', n: last ? 3 : 1 }, ...(last ? [{ type: 'busho', n: 1, o: { name: '正木丹波守', horse: true, hat: 'kabuto_m' } }] : []), { type: 'ashigaru', n: 5 + Math.min(i, 2) }, { type: last ? 'gun' : 'bow', n: 1 }], HOJO));
    // 生き残る守将は、本人の一撃で討たれる共通処理からも守る。
    // 11/17 クラウド04 見回り：不死身（invuln）だと斬っても傷がつかない（act bot「不死身」）。三方ヶ原の山県と同じく mustLive だけにし、斬れば手負いで馬で退く（army_combat の woundOut）
    // 12/12 クラウド 忍城の持ち主（重さ・perf_1211）：夜討ちの八〜十一人（三度目は馬の正木丹波守）を一コマで作り一歩 44ms の山→一コマ二人ずつ組み（enemyGroup の queue・数と並びは同じ）、
    //   そろったコマで守将の印と浅瀬へ向く二人並びの列に置く（下の place）。城の口の暗がり・本人から五十歩の外なので組む間の 0.3 秒は見えない
    const place = (g) => {
    g._oshiQ = false;
    for (const u of g.units) if (u.name === '正木丹波守') u.mustLive = true;
    // 11/8 critic60（十5）：真っ直ぐ口へ向かうと沼の深みを胸まで浸かって渡った。浅瀬の土手の筋（城の口→浅瀬の手前→口）を伝わせる
    // 力攻めの柵の木戸は三歩幅。横隊のままでは両端と騎馬が杭に掛かる。
    g.order = 'path'; g.path = [[at.x, at.z], [FORD.x, FORD.z], [RAIDAT.x, RAIDAT.z]]; g.pathIdx = 0;
    // 11/19 クラウド持ち主（act bot 272秒「行き先があるのに20秒動かない兵」）：縦の列の尾が出口の後ろ (-66,-68)（城の口の側の沼の縁）に出て、
    //   最初の行き先＝出口 (-51,-59) へ歩けず二十秒立った→出口から浅瀬へ向く二人並びの列に置き直す（本人から五十歩の外・夜の暗がり）
    { const L = Math.hypot(FORD.x - at.x, FORD.z - at.z) || 1, dx = (FORD.x - at.x) / L, dz = (FORD.z - at.z) / L; let k = 0;
      for (const u of g.units) { const b = (k >> 1) * 1.4, s = k & 1 ? 0.7 : -0.7; k++; const x = at.x + dx * b - dz * s, z = at.z + dz * b + dx * s;
        u.pos.set(x, rt.world.heightAt(x, z), z); u.warpedOnce = true; if (u.mesh) u.mesh.position.copy(u.pos); }
      g.path = [[at.x + dx * 6, at.z + dz * 6], [FORD.x, FORD.z], [RAIDAT.x, RAIDAT.z]];
      g.anchor.x = at.x; g.anchor.z = at.z; }   // 11/22 忍城の持ち主：隠れ場へ寄せた芯（enemyGroup の hiddenFrom）が兵の並びとずれると、兵が一度芯へ戻ってから寄せる（堰の寄せと同じ崩れ）
    };
    g.order = 'path'; g.path = [[at.x, at.z], [FORD.x, FORD.z], [RAIDAT.x, RAIDAT.z]]; g.pathIdx = 0;   // 組む間も浅瀬の土手の筋を伝う
    if (!rt.army.queueSpawn) place(g); else g._oshiQ = true;
    g.oshiRetreat = [[RAIDAT.x, RAIDAT.z], [FORD.x, FORD.z], [FRONT.x, FRONT.z]];
    g.ai = false; g.raidStartT = rt.t;
    // 12/23 21 UTC クラウド 忍城の持ち主（act bot --mobile 4戦で夜討ちの段の本人の討 0・0・0・0。POSLOG：二度目の夜討ち七人は浅瀬の土手を辿る間（本人の二十六〜三十二歩先）に
    //   囲みの弓・鉄砲と味方に三人まで減らされ、一度目も本人の二歩先で区の足軽に九秒で斬り尽くされた）：切れ口の寄せ（K1223MP・MV）と同じく、土手を辿る間は本人でない刃と矢玉に十二倍固く、
    //   口に着いて斬り合いへ移ったら三倍（本人がこの段で三人討つまで・下の見回りで外す）。人数・寄せの度・本人の刃は同じ。?k1223rd=0 で前
    if (K1223RD) { g.defMultNpc = 12; g.missileCover = 12; }
    g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.seekRange = 12; q.aggro = 12; if (K1223RD) { q.defMultNpc = 3; q.missileCover = 3; } };
    F.raids.push(g);
    if (i === 1) rt.after(6, () => rt.say('石田三成', '堤は半ばまで出来た。夜明けまでに西の堰まで繋げよ', 3.4));
    if (last) rt.say('石田勢の足軽', '正木丹波の旗じゃ！　城の口の守り頭が出てきた！', 3.2);
    rt.army.play('eshout', at, 1.2);
    if (i === 0) rt.say('石田勢の足軽', '城から夜討ちじゃ！　人夫を守れ！', 3);
  },

  // ② 堤が出来る。堰を切って川の水を入れる
  weir(rt) {
    const F = rt.flags;
    if (F.step >= 4) return;
    F.step = 4; F.stepT = rt.t; F.weirT = 0; F.weirDefense = 0;
    for (const G of [F.guard, F.guard3]) if (G && G._nightDm != null) { G.dmgMult = G._nightDm; G._nightDm = null; }   // 夜討ちの段の刃の浅さ（K1212GD）を戻す
    if (F.chi && rt.world?.def) { rt.world.def.strictFireOrders = !!F.chi.strictWas; for (const g of [F.chi.foe, F.chi.foe2]) if (g) g.fire = true; }   // 夜の段だけの柵の守りの撃つなを解く
    torchLine(rt, false);
    if (F.nightTorches && !F.nightTorches.done) { F.nightTorches.done = true; for (const c of F.nightTorches.list || []) if (c.f) { rt.world.removeFire(c.f); c.f = null; } }   // 夜が明けたら松明を消す
    rt.setPhase('weir');
    // 時が飛ぶ（夜討ちを凌いだ夜から、堤が出来上がった日へ）。夜討ちの残りは城へ戻っている。主人公と組は区の堤の上へ戻し、真ん中に次の目標を出す
    //   前は夜が昼に替わっても、浅瀬で逃げる夜討ちの残りを一分追い続けた
    for (const g of F.raids) for (const u of g.units) if (u.alive && !u.gone) hideOff(rt, u);
    if (F.guard3) for (const u of F.guard3.units) if (u.alive && !u.gone) hideOff(rt, u);
    if (F.guard) F.guard.aggro = 7;   // 夜の段で上げた見る広さを戻す   // 夜だけの浅瀬の口の新手は、時が飛ぶ所で片付ける
    for (const g of [F.guard, F.porters]) for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.fleeing = false; }
    if (K1224WM) for (const g of rt.army.groups) if (g.team === rt.player.u.team && g.name === '味方の新手') for (const u of g.units) if (u.alive && !u.gone) hideOff(rt, u);   // 時が飛ぶ所で夜の段の味方の新手を引き揚げる（K1224WM）
    // 堰へ寄せる七人を主人公一人に任せず、区の足軽も堤を伝って援護する。
    if (live(F.guard)) {
      F.guard.routed = false; F.guard.order = 'path'; F.guard.speed = 4;
      F.guard.path = [[START.x - 4, START.z + 4], DIKE[2], [WEIR.x - 3, WEIR.z + 1.6]]; F.guard.pathIdx = 0;
      F.guard.formation = 'column'; F.guard.roadColumn = true; F.guard.followColumnRoad = true; F.guard.width = 2;
      // 11/18 クラウド持ち主（act bot 973秒の回：堰の段で本人の討ち取り0・堰の 25m の外で区の足軽が寄せを先に半分斬り、残りが退いた）：
      //   区の足軽は堰の西の脇（本人の後ろ）に構え、寄せの来る東の道を本人に空ける。刃は切れ口の段と同じ四割
      F.guard.dmgMult = 0.4;
      F.guard.onArrive = (g) => { g.onArrive = null; g.order = 'hold'; g.anchor = { x: WEIR.x - 3, z: WEIR.z + 1.6 }; g.aggro = 7; g.seekRange = 7; };
    }
    // 11/18 クラウド act bot（316秒）：区の足軽六人が夜の浅瀬の口 (-18,-17) に残ったまま、堤への道の下知で二十秒動けなかった。
    //   日が替わる暗転の間に、本人の組の後ろ（堤の上・東へ）へ二人並びで置き直す
    // 11/28 クラウド忍城の持ち主（act bot 369秒 ★★18回「味方の足軽が一息で18m 飛んだ」）：K667 で本人の移しがボタン待ちになった後も、
    //   区の足軽だけは段の入口ですぐ置き直していて、本人の目の前で飛んで見えた。本人が移る時（暗転の中）だけ一緒に置き直す。歩いて行く時は堤の道を歩かせる
    const putGuard = () => { if (live(F.guard)) {
      let k = 0;
      for (const u of F.guard.units) {
        if (!u.alive || u.gone) continue;
        const back = 6 + (k >> 1) * 1.3, side = (k & 1 ? 0.6 : -0.6); k++;
        const x = START.x - 4 + 0.832 * back + 0.555 * side, z = START.z + 4 - 0.555 * back + 0.832 * side;
        u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.moveTo = null; u.aiT = 0;
        u.pos.set(x, rt.world.heightAt(x, z), z);
        if (u.vel) u.vel.x = u.vel.y = u.vel.z = 0;
        if (u.push) u.push.x = u.push.z = 0;
        if (u.mesh) u.mesh.position.copy(u.pos);
        u.warpedOnce = true;   // 暗転の中で一度だけ移した（audit の飛びに数えない）
      }
    } };
    askThen(rt, START.x - 4, START.z + 4, '次の場所へ移る', () => { warpNow(rt, START.x - 4, START.z + 4, Math.atan2(WEIR.x - START.x, WEIR.z - START.z)); putGuard(); });
    rt.banner('六月　堤が出来た', '堤の西の堰へ行き、堰を切れ');
    rt.world.setTime('day'); rt.world.setRainTarget?.(0.3);   // 11/7：梅雨の昼（真っ青な晴天にしない）
    sfx('taiko', 0.8);
    rt.obj('main', MISSIONS[3], 'main');
    setFarDike(rt, 1);
    rt.say('石田三成', '堤は出来た。堰を切れ。川の水を入れよ', 3.4);
    rt.after(4, () => { if (F.step === 4) rt.say(nm(rt), '堤の上から見ると……城をぐるりと、半円の土手が囲んでおる', 3.4); });
    // K1224WM：寄せは段の入口（夜から日へ時が飛ぶ所）で堤の上に立て、共通の湧きの隠し（spawn_hide）に百m 余り先へ移させない（popOk）。堰の東で本人を待つ
    if (K1224WM) { this.weirRaid(rt, { x: -40, z: 21.5 }); if (F.weirRaid) F.weirRaid.popOk = true; }
  },
  // ② 堰へ寄せる城兵（11/7：堤と堰の間の二分に敵が一人も来ず、散歩になった・critic60）。城は水を入れさせまいと、沼の縁を伝って堰の普請へ斬り込む
  weirRaid(rt, start = { x: -40, z: 21.5 }) {
    const F = rt.flags;
    if (F.weirRaid) return;
    F.weirRaidT = rt.t;
    F.weirRaid = enemyGroup(rt, { faction: 'narita', name: '堰へ寄せる城兵', anchor: { ...WEIR_RAID }, facing: Math.PI * 0.25, fleeDir: { x: -1, z: -1 }, width: 2, noRout: true, formation: 'column', roadColumn: true, followColumnRoad: true, morale: 80,
      order: 'path', speed: 3.2, aggro: 4, dmgMult: 0.4 },
    dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }, { type: 'bow', n: 1 }], HOJO));
    F.weirRaid.ai = false;
    // 12/12 23:55 UTC クラウド 忍城の持ち主（act bot 描かず 9戦で堰の段の本人の討 0 が六戦：堰へ寄せる城兵を堰の人足の守りと味方が先に斬り、半ば討たれて残りが退いた）：
    //   切れ口の段（K1212NP）と同じく、本人でない兵の刃にだけ三倍固く＝味方が受け止め、討つのは本人。?k1212wn=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1212wn=0\b/.test(location.search))) F.weirRaid.defMultNpc = 3;
    //   K1224WM：defMultNpc は刃の一太刀（strike）にしか効かず、味方の矢玉と斬り合いの崩しで先に討たれた→本人でない傷の全部（army.damage の takeNonPlayer）を八分の一に
    if (K1224WM) { F.weirRaid._wm = true; for (const u of F.weirRaid.units) u.takeNonPlayer = 0.125; }
    // 11/18 クラウド持ち主（act bot 描かず・寄せの居所を二秒ごとに記録）：寄せは浅瀬の口 (-28,-33) で味方の新手に掴まり五十秒そこで斬られ、堰へ一人も着かず
    //   本人の討ち取り0のまま段が終わった→浅瀬を渡り切った区の脇から出し、共通の前線の寄せにも引かせない（舟の組と同じ）
    F.weirRaid.noFrontline = true;
    for (const u of F.weirRaid.units) { const x = start.x + (u.pos.x - WEIR_RAID.x), z = start.z + (u.pos.z - WEIR_RAID.z); u.pos.set(x, rt.world.heightAt(x, z), z); u.warpedOnce = true; if (u.mesh) u.mesh.position.copy(u.pos); }
    //   区の脇 (-8,-8) から出しても堤の人夫と番に掴まって区の前で斬られた→堤の上、堰から二十余歩の (-40,21) に出し、道筋に頼らず真っ直ぐ堰へ
    F.weirRaid.roadColumn = false; F.weirRaid.followColumnRoad = false;
    // 11/22 クラウド 忍城の持ち主（関所の流し：本人が堰で二十秒止まる）：兵だけ (-40,21) へ移し、隊の芯（anchor）は浅瀬の口 (-30,-34) に残っていた
    //   →兵が一度浅瀬の口へ戻ってから堤を上り直し、堰へ着くまで四十秒余り本人が待つだけになった。芯も兵と同じ所へ移す
    F.weirRaid.anchor.x = start.x; F.weirRaid.anchor.z = start.z;
    F.weirRaid.path = [[start.x, start.z], [WEIR.x + 5, WEIR.z]]; F.weirRaid.pathIdx = 0;
    // 固定の北向きに逃がすと沼の深みに入る。堤を戻り、浅瀬を伝って城へ退く。
    F.weirRaid.oshiRetreat = [[WEIR.x + 2, WEIR.z - 3], [-30, 20], [KU.x - 8, KU.z - 8], [FORD.x, FORD.z], [FRONT.x, FRONT.z]];
    F.weirRaid.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.seekRange = 12; q.aggro = 12; };
    rt.army.play('eshout', WEIR_RAID, 1.1);
    rt.say('石田勢の足軽', '城の者が沼の縁を来る！　堰を壊させるな！', 3);
  },
  openWeir(rt) {
    const F = rt.flags;
    if (F.weirOpen) return;
    F.weirOpen = true; F.fillT = rt.t; F.lakeTo = LAKE_MID;
    // 堰板を抜く：板が無くなり、川の水が水路を沼へ落ちる
    if (F.weirBoards) F.weirBoards.visible = false;
    if (F.weirSolid) { const i = rt.army.solids ? rt.army.solids.indexOf(F.weirSolid) : -1; if (i >= 0) rt.army.solids.splice(i, 1); F.weirSolid = null; }
    if (F.chIn) F.chIn.visible = true;
    if (F.chUp) { F.chUp.scale.z = 0.001; F.chUp.position.y = -0.58; }   // 抜くと堰の前の水は川の高さへ下がる
    sfx('wood', 0.9); sfx('wade', 1);
    rt.army.play('shout', WEIR, 1.2);
    rt.say('石田勢の足軽', '水が入るぞ！', 2.6);
    rt.after(8, () => { if (F.step === 4 && !F.ending && !rt.over) rt.say('石田勢の足軽', 'いけるぞ。田も道も水の下じゃ', 2.8); });
    rt.after(11.5, () => { if (F.step === 4 && !F.ending && !rt.over) rt.say('石田勢の侍', 'これなら城も沈む', 2.6); });
    // 注水に期待する声を聞き終えてから、時を飛ばして浮き城と舟を見せる。
    rt.after(15, () => { if (F.step === 4 && !F.ending && !rt.over) kobuneSt.start(rt, C); });
  },

  // ③ 大雨で堤が切れる。陣の人夫と兵を丸墓山へ
  storm(rt) {
    const F = rt.flags;
    if (F.step >= 6) return;
    F.step = 6; F.stepT = rt.t;
    rt.setPhase('flood');
    // 日が替わる時に、前日の夜討ちと包囲の新手も引き揚げる。
    // 決壊後の避難路に新手を補充し続けると、丸墓山へ向かえず斬り合いが終わらない。
    for (const g of rt.army.groups) if (g.team !== rt.player.u.team &&
        (F.raids.includes(g) || g._rsv || g._far || g.isReserve)) {
      for (const u of g.units) if (u.alive && !u.gone) hideOff(rt, u);
    }
    // 12/05 09時 クラウド 忍城の持ち主：味方の新手も時が飛ぶ所で引き揚げる（浸水する陣の脇で一点に重なり止まった・上の reserveNoAlly）
    for (const g of rt.army.groups) if (g.team === rt.player.u.team && g.name === '味方の新手' && !F.evac?.includes(g)) {
      for (const u of g.units) if (u.alive && !u.gone) hideOff(rt, u);
    }
    // 堰を切った日から六月十八日へ飛ぶ。堰の残兵は城へ戻り、避難中の人夫を追わない。
    if (F.weirRaid) for (const u of F.weirRaid.units) if (u.alive && !u.gone) hideOff(rt, u);
    // 六月十八日の夜の豪雨：夜のまま大雨と稲光（前は 'storm' の昼の明るさで、夜にも雨にも見えなかった）
    rt.world.setTime('night', true); rt.world.setRainTarget(0.95);   // 時が飛ぶのですぐ夜に（移ろいの四十五秒は段の半ば。夕の舟の段のまま見えた）
    sfx('taiko', 1); sfx('thunder', 0.8);
    // 時が飛ぶ（堰を切った日から六月十八日の夜へ）。陣幕の囲いの外（丸墓山の側）へ戻し、真ん中に次の目標を出す
    //   前は陣幕の囲いの中へ戻し、主人公も組も幕に閉じ込められて丸墓山へ出られなかった
    warp(rt, EVAC0.x + 4, EVAC0.z + 2, Math.atan2(MARU.x - EVAC0.x, MARU.z - EVAC0.z));
    rt.banner('六月十八日の夜　大雨', '人足と兵を連れ、丸墓山の高所へ');
    rt.say('石田勢の足軽', '雨が止まぬ……沼の水が堤の縁まで来ておる', 3);
    // 12/25 10 UTC K1225CT：堤の上の城兵は、後から来る組の決まり（端の群れ・城の奥から歩いて来る）で百m 余り先に組まれ、本人が堤を過ぎてから着いていた。
    //   決壊の前（段の始め）に組んで歩き出させ、本人が堤を行く間に出会うようにする（人数・強さは同じ）
    const mkCut = () => {
        F.cutters = enemyGroup(rt, { faction: 'narita', name: '堤の上の城兵', anchor: { ...CUT_AT }, facing: Math.PI * 1.2, fleeDir: { x: -1, z: -1 }, width: 3, noRout: true, formation: 'line', morale: 75,
          order: 'hold', aggro: 14, seekRange: 22, dmgMult: K1226CW ? 0.5 : 0.35, queue: true }, dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: K1226CW ? 7 : 4 }], HOJO));
        // 12/12 クラウド 忍城の持ち主（重さ・perf_1211）：五人を一コマで作り一歩 22ms の山→一コマ二人ずつ組む（数と並びは同じ・本人から遠い堤の上の雨の中）
        // 高所から退く時も堤を戻る。北西へ直進すると、堤を外れて沼の深みに入る。
        F.cutters.oshiRetreat = [[CUT_AT.x, CUT_AT.z], [30, -20], [KU.x - 8, KU.z - 8], [FORD.x, FORD.z], [FRONT.x, FRONT.z]];
    };
    if (K1225CT) { mkCut(); Object.assign(F.cutters, { order: 'move', dest: { ...CUT_AT }, aggro: 0, seekRange: 0 }); }
    rt.after(6, () => {
      F.broken = true; F.breakT = rt.t; F.lakeTo = LAKE_AFTER;   // 沼の水は切れ口から陣へ抜け、少し引く
      F.flood.visible = true;   // 落ちる水の板（fall）は宙に浮いた板に見えたので出さない
      fjToHill(rt);
      rt.army.play('shout', BREAK, 1.4);
      sfx('thunder', 1); sfx('wade', 1.2);
      // 決壊の経緯は諸説（豪雨・水圧・城方の妨害）。誰か一人の手柄にしない（docs/oshi_spec_1109.md）
      rt.say('使番', '堤が切れた！　東の堤じゃ。水が陣へ流れ込むぞ！', 3.2);
      rt.after(3.4, () => rt.say(nm(rt), '下がれ！　人足も兵も、丸墓山へ上がれ！　わしに付いて来い！', 3.4));
      rt.after(8, () => rt.say('石田勢の足軽', '城を沈める水が……わしらの陣へ来おった', 3));
      // 堤の上に、城の者の小勢が残っている（雨に紛れて出た物見か。切ったとは言い切らない）。逃げる途中に斬り合いがある
      rt.after(10, () => {
        if (F.step !== 6) return;
        if (!K1225CT) mkCut();
        rt.army.play('eshout', CUT_AT, 1);
        rt.say('石田勢の足軽', '丸墓山への堤の上に、城の者がおる！', 3);
      });
      // 取り残された負傷兵・使番・馬を引く者（寄ると付いて来る。助けても助けなくても進む）
      const who = [['手負いの足軽', 'ashigaru', {}], ['使番', 'ashigaru', { flag: 'ishida' }], ['馬を引く人足', 'porter', { flag: null, hat: 'none', haori: null, mon: null }]];
      F.stranded = STRANDED.map((q, i) => {
        // 12/12 クラウド 忍城の持ち主（重さ・perf_1211）：決壊のコマで三人と俵と水を一度に作り一歩 25ms の山→三人は一コマ二人ずつ組む（queue・数と場所は同じ）
        const g = allyGroup(rt, { faction: 'ishida', name: '水に取り残された者', fullStrength: true, anchor: { ...q }, facing: 0, width: 1, aggro: 0, fixed: true, noAI: true, noRout: true,
          queue: (gg) => { for (const u of gg.units) { u.noTarget = true; u._crouch = i === 0 && !gg.saved; } } },
          dress([{ type: who[i][1], n: 1, o: { name: who[i][0], ...who[i][2] } }], ISHI));
        return g;
      });
      F.saved = 0;
      rt.after(14, () => { if (F.step === 6 && !F.saved) rt.say('手負いの足軽', 'おーい！　ここじゃ、足をやられた！', 2.8); });
      // 無地の七角柱は水面で黄色い塊に見えた。普請の俵と同じ膨らみ・縄を使う。
      // 一俵の中心を回転の軸にし、九個で形と材質を共用する（流れる小物に当たりは付けない）。
      const sample = tawara(rt.world, 0, 0, 0, 1, { solid: false });
      const bale = sample.geometry, bm = sample.material;
      bale.translate(0, -0.26, 0.54);
      F.debris = [];
      for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(bale, bm); const x = BREAK.x + 6 + (i % 3) * 5, z = BREAK.z + 8 + Math.floor(i / 3) * 6; m.position.set(x, FLOOD_LO, z); m.rotation.y = i; rt.scene.add(m); F.debris.push(m); }
    });
    rt.obj('main', MISSIONS[5], 'main');
    // 逃がす組：人夫と区の足軽。数えるのは今生きている者
    // 区の足軽も人夫と同じ下知で動く（前は自由な AI に戻し、陣の水の中に立ち尽くした）
    // 避難中も下知を優先する。途中の到着待ちで hold に戻っても、共通の突撃で人夫や足軽を城兵へ向かわせない。
    F.porters.fixed = false; F.guard.ai = false; F.porters.stay = F.guard.stay = true;
    F.evac = [F.porters, F.guard].filter(live);
    F.evac0 = F.evac.reduce((a, g) => a + g.units.filter((u) => u.alive && !u.gone).length, 0);
    // 逃がす組は散り散りに逃げ出さず、呼ぶ声の方へ寄る（夜討ちで崩れた足軽も立て直して付いて来る）
    for (const g of F.evac) { g.routed = false; g.noRout = true; g.morale = 100; g.onArrive = null; }
    // 11/4 jin：時が飛ぶので、夜討ちで沼へ散った人夫と足軽も陣の小屋のそばへ戻す（前は城の前の沼に残り、丸墓山まで遠すぎて水に取られた）
    let k = 0;
    for (const g of F.evac) g.anchor = { ...EVAC0 };   // 隊の要も移す（要が区に残ると、皆が区へ戻ってしまう）
    rt.cutT = rt.t;   // 11/16 iMac：時が飛ぶ置き直し（飛びに数えない。act bot 688秒 9回）
    for (const g of F.evac) for (const u of g.units) {
      if (!u.alive || u.gone) continue;
      const x = EVAC0.x - 3 + (k % 5) * 1.6, z = EVAC0.z - 2 + Math.floor(k / 5) * 1.6; k++;
      // 日を飛ばした後に、舟との戦いの攻撃・行き先・押し出しを持ち越さない。
      u.fleeing = false; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null;
      u.charging = false; u.moveTo = null; u.aiT = 0;
      u.pos.set(x, rt.world.heightAt(x, z), z);
      if (u.vel) u.vel.x = u.vel.y = u.vel.z = 0;
      if (u.push) u.push.x = u.push.z = 0;
      if (u.mesh) u.mesh.position.copy(u.pos);
    }
    for (const g of F.raids) if (live(g)) { g.noRout = false; g.morale = 0; }
  },

  // ⑦ 行き詰まり：水はあるが城は残る。三成は怒鳴らず、切れ口を塞いで囲みを続ける。人足の普請を、浅瀬の土手から寄せる城兵から守る
  //   普請の進み（F.mend）は時で進み、城兵が切れ口に迫る間だけ遅れる（特定の人夫の到着・城兵の全滅を待たない）
  mend(rt) {
    const F = rt.flags;
    if (F.step >= 7) return;
    F.step = 7; F.stepT = rt.t; F.mend = 0; F.mendTickT = rt.t; F.mendWave = 0; F.mendWaves = []; F.mendDefense = 0;
    F.mendK0 = rt.stats?.kills || 0;   // 12/12 11時 UTC：切れ口の段で本人が討った数を数える（K1212MK）
    rt.setPhase('mend');
    rt.world.setTime('day'); rt.world.setRainTarget(0.15);
    // 大雨の夜の残りは城へ戻っている。陣の水は引いて浅くなる（ZONE C：流れ → 浅い水）
    for (const g of [...F.raids, F.weirRaid, F.cutters]) if (g) for (const u of g.units) if (u.alive && !u.gone) hideOff(rt, u);
    F.floodY = FLOOD_LO + 0.25; F.flood.position.y = F.floodY; F.flood.visible = true; F.broken = false;
    for (const m of F.debris || []) m.visible = false;
    // 人足は切れ口へ。区の足軽は切れ口の前（沼の側）を固める
    const ev = [F.porters, F.guard].filter(live);
    rt.cutT = rt.t;   // 時が飛ぶ置き直し（翌日の普請へ）
    for (const g of ev) { g.routed = false; g.noRout = true; g.morale = 100; g.onArrive = null; g.fixed = false; }
    for (const g of ev) { let k = 0; for (const u of g.units) {
      if (!u.alive || u.gone) continue;
      // 11/18 クラウド見回り（物差し⑥）：前は切れ口の三〜八歩後ろの陣の側に固まり、切れ口へ向かう本人の背に回って画面に映らなかった。
      //   積む俵の手前（陣の側の斜面）に堤に沿って並べ、俵の方を向かせる
      const a = ((k % 6) - 2.5) * 1.15, d = 1.4 + Math.floor(k / 6) * 1.1;
      // 区の足軽は切れ口を挟んだ人足の列ではなく、守りの持ち場の側に並ぶ。
      const x = g === F.guard ? MEND_AT.x + 2 + 0.83 * a : BREAK.x + 0.83 * a + 0.55 * d;
      const z = g === F.guard ? MEND_AT.z + 2 - 0.55 * a : BREAK.z - 0.55 * a + 0.83 * d;
      k++;
      // 避難後の普請へ、前夜の打ち込み・組み合い・押し出しを持ち越さない。
      u.fleeing = false; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null;
      u.charging = false; u.moveTo = null; u.aiT = 0;
      u.pos.set(x, rt.world.heightAt(x, z), z); u.heading = Math.atan2(BREAK.x - x, BREAK.z - z);   // 積む俵の方を向く
      if (u.vel) u.vel.x = u.vel.y = u.vel.z = 0;
      if (u.push) u.push.x = u.push.z = 0;
      if (u.mesh) u.mesh.position.copy(u.pos);
    } }
    if (live(F.porters)) { F.porters.order = 'hold'; F.porters.anchor = { x: BREAK.x + 1.4, z: BREAK.z + 2.1 }; F.porters.fixed = true; }
    if (live(F.guard)) { F.guard.order = 'hold'; F.guard.anchor = { x: MEND_AT.x + 2, z: MEND_AT.z + 2 }; F.guard.formation = 'line'; F.guard.facing = Math.atan2(-0.555, -0.832); F.guard.path = null; F.guard.onArrive = null; F.guard.roadColumn = false; F.guard.followColumnRoad = false; F.guard.aggro = 10; F.guard.seekRange = 12; F.guard.ai = false; }
    // 11/18 クラウド持ち主（act bot 2回：切れ口の段の百十秒で本人の討ち取り1〜2・区の足軽が寄せを先に斬り尽くした）：区の足軽の刃を四割に。守りの壁は残し、斬り合いは本人の手に回す
    if (live(F.guard)) F.guard.dmgMult = 0.4;
    // 12/05 08:40 UTC クラウド 忍城の持ち主（台帳 11/19 02:48 の①・描いた 650秒の写真）：舟と決壊の段で区の足軽が三人まで減ったまま翌日の普請へ移り、
    //   切れ口で本人の周りに味方が映らず一人で城兵を受けた→時が飛ぶ間に三成が守りを足した事にして、生きた区の足軽が八人を切っていれば切れ口の口（寄せの来る西）へ新しい組を並べる（?oshimg=0 で切る）
    const gLive = live(F.guard) ? F.guard.units.filter((u) => u.alive && !u.gone).length : 0;
    if (gLive < 8 && !F.mendGuard && !(typeof location !== 'undefined' && /[?&]oshimg=0\b/.test(location.search))) {
      const at = { x: MEND_AT.x - 2.5, z: MEND_AT.z - 1 };
      F.mendGuard = allyGroup(rt, { faction: 'ishida', name: '普請を守る石田勢', anchor: at, facing: Math.atan2(KU.x - 8 - MEND_AT.x, KU.z - 8 - MEND_AT.z), width: 6, aggro: 10, seekRange: 12, noRout: true, formation: 'line', dmgMult: 0.4, order: 'hold' },
        dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: Math.max(3, 8 - gLive) }, { type: 'gun', n: 1 }], ISHI));
      if (F.mendGuard) { F.mendGuard.ai = false; F.mendGuard.stay = true; F.mendGuard.directOrders = true; }
    }
    // 切れ口に積む土俵（普請が進むと積み上がる）
    // 11/18 クラウド見回り（物差し⑥ 切れ口の段の始めの写真）：前は茶色の平たい箱一枚を堤の斜面に寝かせ、上へ伸ばしていた。
    //   斜面から宙へはみ出し、浮いた板に見えた。土を詰めた俵を堤に沿って二列・三段に積み、普請が進むほど数を増やす（形と材は俵の共用・一回で描く）
    if (!F.mendPile) {
      const s = tawara(rt.world, 0, 0, 0, 1, { solid: false });
      const g = s.geometry.clone(); g.translate(0, 0, 0.54);
      const ax = 0.83, az = -0.55, px = 0.55, pz = 0.83, rot = Math.atan2(0.55, 0.83), list = [];
      for (let L = 0; L < 3; L++) for (const off of [-0.3, 0.3]) for (let i = 0; i < 9 - L; i++) {
        const a = (i - (8 - L) / 2) * 0.78, x = BREAK.x + ax * a + px * off, z = BREAK.z + az * a + pz * off;
        list.push([x, rt.world.heightAt(x, z) - 0.06 + L * 0.44, z]);
      }
      const im = new THREE.InstancedMesh(g, s.material, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rot), one = new THREE.Vector3(1, 1, 1);
      list.forEach(([x, y, z], k) => im.setMatrixAt(k, m4.compose(new THREE.Vector3(x, y, z), q, one)));
      im.count = 4; im.frustumCulled = false; F.mendPile = im; F.mendPileN = list.length; rt.scene.add(im);
    }
    // 11/18 クラウド見回り（物差し⑥ 561秒の写真）：本人を切れ口の二歩先に置き、人足と土俵がカメラの後ろに回って画面に誰もいなかった。
    //   人足の並び（切れ口の三〜八歩後ろ）の更に後ろへ置き、人足・積む土俵・守る口が前に並んで見えるようにする
    warp(rt, BREAK.x + 6.5, BREAK.z + 8.5, Math.atan2(MEND_AT.x - BREAK.x, MEND_AT.z - BREAK.z));
    rt.banner('六月の末　堤の切れ口', '切れ口を塞ぐ者たちを守れ');
    rt.obj('main', MISSIONS[6], 'main');
    sfx('taiko', 0.6);
    const me = nm(rt);
    rt.after(1.5, () => rt.say('石田三成', '切れた所を塞げ。囲みは解かぬ', 3));
    rt.after(5.5, () => rt.say('大谷吉継', '流れた陣は半ばじゃ。人足は残っておる', 3));
    rt.after(9.5, () => rt.say('石田三成', '……水では落ちぬか。では、別の手で締める', 3.2));
    rt.after(15, () => rt.say(me, '水攻めまでして、まだ落ちぬのか……', 3));
    rt.after(40, () => { if (F.step === 7) rt.say('石田勢の足軽', '城の塀に、まだ旗も鉄砲も見えるぞ', 3); });
    // 水の上を行く城の舟（中景。決まった線の上を動くだけ）
    F.mendBoats = [[-40, -50], [-30, -66]].map(([x, z], i) => { const b = kobune(x, F.lakeY + 0.05, z, 0.8, 6); if (b) { rt.scene.add(b); b.userData.t0 = i * 9; } return b; }).filter(Boolean);
  },
  // ⑦ 切れ口へ寄せる城兵（浅瀬の土手を伝って来る。三度）
  mendRaid(rt) {
    const F = rt.flags, i = Math.min(2, F.mendWave++);   // 四度目からの寄せ（K1212MK）は三度目と同じ人数
    const at = { x: FORD.x - 4, z: FORD.z - 4 };
    // 夜討ちと同じ細い縦隊で土手を辿る。横隊のままでは曲がり角で兵が沼へ張り出す。
    // 11/18 まとめの枝の act bot：切れ口の段で侍の二太刀（48ずつ）で倒れた。寄せる城兵の傷を夜討ちと同じ軽さへ（0.34→0.22）
    const g = enemyGroup(rt, { faction: 'narita', name: '切れ口へ寄せる城兵', anchor: at, facing: Math.PI * 0.25, fleeDir: { x: -1, z: -1 }, width: 2, noRout: true, formation: 'column', roadColumn: true, followColumnRoad: true, morale: 80,
      order: 'path', speed: 3.2, aggro: 5, dmgMult: 0.22 }, dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 + i }, { type: 'bow', n: 1 }], HOJO));
    g.mendRaidT = rt.t;
    // 12/23 07 UTC クラウド 忍城の持ち主（act bot --mobile 描かず・足跡：切れ口の段の寄せ六組が皆、浅瀬の口でなく西の端の後詰の群れ (-233,1) に移され〔spawn_hide の端の群れ〕、
    //   本人の二百四十歩先で待ち・歩くうちに時で退き、段の本人の討0）：城から浅瀬の土手を伝う寄せは出所が筋書きの所（城の口の浅瀬）なので、端へ移さない（?k1223mp=0 で前）
    if (K1223MP) g.popOk = true;
    if (K1212NP) g.defMultNpc = 3;
    //   寄せが端から来るようになると、浅瀬の口の囲みの味方（石田の先手・真田の備・丸墓山の旗本・東の後詰）が出たての寄せを十五秒で斬り尽くし、切れ口へ一人も届かなかった（同じ足跡 3戦・本人の討0）
    //   →土手の道を辿る間（order path）は本人でない兵の刃に十二倍固く、切れ口で斬り合いへ移ったら三倍へ戻す
    if (K1223MP && K1212NP) g.defMultNpc = 12;
    // 12/23 09 UTC クラウド 忍城の持ち主（act bot --mobile 描かず・足跡：切れ口の段の一度目・二度目の寄せが出て十二秒で全滅し本人に一人も来ず、段の本人の討2）：
    //   刃の固さは囲みの弓・鉄砲の矢玉に効かない（army_combat）。土手を辿る間は本人でない者の矢玉にも十二倍固く（g.missileCover・本人の矢玉と刃はそのまま）、切れ口で斬り合いへ移ったら外す。?k1223mv=0 で前
    if (K1223MV && K1223MP) g.missileCover = 12;
    g.path = [[FORD.x, FORD.z], [KU.x - 8, KU.z - 8], [MEND_AT.x, MEND_AT.z]]; g.pathIdx = 0;
    g.oshiRetreat = [[MEND_AT.x, MEND_AT.z], [KU.x - 8, KU.z - 8], [FORD.x, FORD.z]];
    // 11/19 クラウド持ち主（描かずの足跡：斬り合いへ移った後、本人が切れ口へ戻ると十五〜二十一歩先で本人を的にしたまま二十秒立った＝寄る間合い十二歩の外）→ 二十四歩
    g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.seekRange = 24; q.aggro = 12; if (K1223MP && K1212NP) q.defMultNpc = 3; if (K1223MV) q.missileCover = null; };
    if (K1225MW) { g._mwPath = g.path; g._mwArrive = g.onArrive; }
    F.mendWaves.push(g);
    rt.army.play('eshout', at, 1.1);
    rt.say('石田勢の足軽', i ? 'また来た！　切れ口を広げる気じゃ！' : '城の者が浅瀬の土手を来る！　切れ口を守れ！', 3);
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    rt.objDone('main');
    rt.tracker.main = true;
    rt.award((t) => { t.main = true; t.special = { label: '忍城の開城を見届けた（水攻めは攻略ならず）', pts: 20 }; }, '忍城の開城を見届けた');
    rt.player.u.invuln = true;
    // 11/17 クラウド act bot：開城の後に正木丹波守（討てない）へ斬りかかり「傷がつかない」と出た。開城したので城方は刃を引いて城へ退く
    for (const u of rt.army.units) if (u.alive && !u.gone && u.team !== rt.player.u.team) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.charging = false; u.noTarget = true; if (u.invuln) { if (!K1226WN || unseenVZ(rt, u)) rt.army.despawn(u); else (F._wnHide || (F._wnHide = [])).push(u); } }
    // 12/26 01 UTC クラウド 忍城の持ち主 K1226WN（全アカウントの一番の禁止「映っている兵が近づくと消える」）：開城の時に討てない将（正木丹波守ほか）を
    //   画面の中でもその場で消していた。画面の中の将は城へ退かせ（刃は引いたまま）、画面の外へ出た時に update で外す。?k1226wn=0 で前
    // 戦の後の会話（史実：城は自力では落ちず、小田原の開城の後に明け渡された。開城の段は t10_oshi/kaijo.js）
    rt.say('石田三成', '水で囲んでも、浮き城は沈まなんだ', 3.2);
    rt.after(3.6, () => rt.say('大谷吉継', '関東の城で、最後まで開かなんだのはこの城だけじゃ', 3.4));
    rt.after(7.4, () => rt.say('石田三成', '……殿下へは、ありのままを申し上げる。関東の仕置は、これで進む', 3.4));
    rt.after(3, () => victoryMoment(rt, '勝'));
    rt.finish({ scriptedEnd: true }, 14);
  },
  lose(rt, why) {
    const F = rt.flags;
    if (F.ending || !rt.canFailMission()) return;
    F.ending = true;
    rt.objFail('main');
    rt.tracker.main = false;
    rt.say('石田三成', why === 'evac' ? '人足も兵も、水に呑まれたか……' : '切れ口を守れなんだか……退け！', 3.4);
    rt.finish({ failureReason: why === 'evac' ? '逃がす人足と兵が半分を切った' : '堤の切れ口を守れなかった' }, 5);
  },

  missions: MISSIONS,
  missionOf(rt) { return Math.max(0, Math.min(MISSIONS.length - 1, (rt.flags.step || 1) - 1)); },
  missionPin(rt) {
    const F = rt.flags;
    if (F.ending || rt.over || !rt.player.u.alive) return null;
    const q = this.destinationPin(rt);
    if (q) {
      // 新しい行き先案内にも地名と距離を渡す。古い goalSign の指定だけでは字が消える。
      q.destinationName = q.label;
      q.destinationDistance = Math.round(Math.hypot(q.x - rt.player.u.pos.x, q.z - rt.player.u.pos.z));
    }
    return q;
  },
  destinationPin(rt) {
    const F = rt.flags;
    for (const st of [chikara, kobuneSt, kaijo]) { const q = st.pin(rt, C); if (q !== undefined) return q; }
    // 11/18 クラウド19（③ 200秒の写真：本人は浅瀬の口に着いて堤の方を向き、夜討ちと自分の組の斬り合いは背の 14〜20m で画に入らなかった）：
    //   浅瀬の口に着いた後は、口へ寄せる夜討ちの塊を行き先にして、戦う向き（浅瀬の土手と城の方）を向かせる。
    if (F.step === 3 && near(rt.player.u.pos, RAIDAT, 14)) {
      let best = null;
      for (const g of F.raids || []) {
        // 11/29 クラウド忍城の一時間の持ち主（act bot --mobile 269秒★★「印に着いて6秒なにも起きない」）：退いて城へ戻る夜討ちの背も行き先の芯に数え、
        //   印が逃げる者の後を追って、着いても誰も掛かって来なかった→退く者（fleeing）は除き、まだ寄せる夜討ちだけを行き先にする
        const L = g.units.filter((u) => u.alive && !u.gone && !u.fleeing);
        if (!L.length) continue;
        const x = L.reduce((s, u) => s + u.pos.x, 0) / L.length, z = L.reduce((s, u) => s + u.pos.z, 0) / L.length, d = Math.hypot(x - RAIDAT.x, z - RAIDAT.z);
        // 持ち場の外へ逃げる夜討ちを追わせず、守備時間が進む浅瀬の口へ戻す。
        if (d < 18 && (!best || d < best.d)) best = { x, z, d };
      }
      if (best) return { x: best.x, z: best.z, r: 6, label: '浅瀬の口' };
    }
    if (F.step <= 3) return { x: RAIDAT.x, z: RAIDAT.z, r: 10, label: '浅瀬の口' };
    // 水が入る間と決壊前の知らせの間も、段が替わるまで行き先を保つ。
    if (F.step === 4) return { x: WEIR.x, z: WEIR.z, r: 4, label: '堤の西の堰' };
    if (F.step === 6) {
      // 低地から高所への直進は浸水した陣と堤の法面を横切る。乾いた堤への登り口を順に示す。
      F.evacPinI = near(rt.player.u.pos, MARU, 30) ? EVAC_PINS.length : F.evacPinI || 0;
      while (F.evacPinI < EVAC_PINS.length && near(rt.player.u.pos, EVAC_PINS[F.evacPinI], FP_R)) F.evacPinI++;
      const q = EVAC_PINS[F.evacPinI];
      return q ? { x: q.x, z: q.z, r: 5, label: '丸墓山への堤' } : { x: MARU.x, z: MARU.z, r: 14, label: '丸墓山' };
    }
    if (F.step === 7) {
      // 守る場所は人足の普請する切れ口。城兵が動いても行き先を移さない。
      return { x: MEND_AT.x, z: MEND_AT.z, r: 6, label: '堤の切れ口' };
    }
    return { x: FRONT.x, z: FRONT.z, r: 6, label: '佐間口の門前' };
  },

  update(rt, dt) {
    // 12/24 11 UTC クラウド 忍城の持ち主 K1224TK（act bot --mobile 1119〔失・倒れた〕531秒 舟の段：受けた傷 鉄砲 466 の出所の八割が「柵の内で鬨をあげる城兵」573）：
    //   退く段だけ柵の内に置く鬨の十四人（chikara.js・撃たない・一コマ二人ずつ組む）は、本物の兵の上限 150 で組みが待たされると、夜の段で消した後に
    //   残りが組み上がり、夜の段で撃つなの下知が解けると近くの本人を撃ち続けた。夜の段から後は一秒ごとにこの組の残りを消す（数・段は同じ）。?k1224tk=0 で前
    if (K1224TK && (rt.flags.step | 0) >= 3 && rt.t >= (rt.flags._tkT || 0)) {
      rt.flags._tkT = rt.t + 1;
      for (const g of rt.army.groups) if (g.name === '柵の内で鬨をあげる城兵' && g.units?.length) {
        if (K1225VZ) { g.fire = false; g.holdFire = true; }
        for (const u of g.units) if (u.alive && !u.gone) { if (unseenVZ(rt, u)) rt.army.despawn(u); else if (u.target) { u.target = null; u.aiT = 0; } }
      }
    }
    // 12/23 11 UTC クラウド 忍城の持ち主（act bot --mobile 描かず・足跡：切れ口の寄せ一〜三度目は出た時から二人だけ〔侍と足軽〕で、二人以下は退く決まりで出てすぐ逃げ、
    //   段の百五十秒に本人の三十五歩へ一人も来ず討0。舟の寄せ・夜討ちも二人ずつ）：12/21 の本物の兵の上限 150（K1270・units.js）が、味方の大軍で埋まった後に出る寄せを二人に削っていた。
    //   本人に掛かる筋書きの寄せの組だけ、書いた人数まで出す（共通の capKeep・道明寺と同じ）。?k1223ck=0 で前
    if (K1223CK && !rt.flags._ckOshi && rt.army?.spawnSteps) {
      rt.flags._ckOshi = true;
      const A = rt.army, orig = A.spawnSteps, KEEP = { '城の夜討ち': 10, '堰へ寄せる城兵': 10, '堤の上の城兵': 8, '切れ口へ寄せる城兵': 9, '舟で寄せた城兵': 9, '城から出た新手': 10, '深田へ追い討つ城兵': 10 };
      // 12/25 01 UTC クラウド 忍城の持ち主 K1225FK（act bot 0046 の二戦目〔失〕1280秒：続きの段「舟の鉄砲を討て」で本人が佐間口 (-57,-69) に四百秒立ち、
      //   二十五m 内に舟の鉄砲組が一人も来ず K780 の負け。傍には開城で城を出る成田の者二十余と槍を伏せた城兵九が並び、上限 150 で舟の組が削られていた）：
      //   続きの段の二組も書いた人数（S2A9＝十一・S2A4G3＝九）まで出す。数と強さは前の作りどおり。?k1225fk=0 で前
      if (!(typeof location !== 'undefined' && /[?&]k1225fk=0\b/.test(location.search))) { KEEP['舟の鉄砲組'] = 9; KEEP['開城を肯ぜぬ城兵'] = 11; }
      // 12/24 20 UTC クラウド 忍城の持ち主 K1224SK（天王寺の関所 ✕ 点24・柵の段の本人の百m の味方 9・斬り合い0）：柵の口で本人と並んで斬り合う「石田勢の先手」十七人も
      //   上限 150（布陣の味方の大軍で埋まる）で二人に削られ、柵の段は本人の傍の味方が一人二人だった。この組も書いた人数まで出す（味方・数と強さは前の作りどおり）。?k1224sk=0 で前
      const KEEP0 = K1224SK ? { '石田勢の先手': 17 } : {};
      // 12/24 23 UTC クラウド 忍城の持ち主 K1224YB（天王寺の関所 ✕ 点17〜21・夜討ちの段 味 100m 5・敵 5・少ない100%）：描かずの調べで、夜へ移る時に足す
      //   「堤の番」八人と区の足軽の足し（石田勢の足軽 九人）も上限 150 で二人・零に削られ、浅瀬の口で夜討ちを受ける味方は区の足軽の生き残り二〜五人だけだった。
      //   この二組も書いた人数まで出す（味方・数と強さは前の作りどおり）。?k1224yb=0 で前
      if (K1224YB) { KEEP0['堤の番'] = 8; KEEP0['石田勢の足軽'] = 11; }
      A.spawnSteps = function (g, list) { const kp = g && (g.team === 1 ? KEEP[g.name] : KEEP0[g.name]); if (kp && !g._ckOshi) { g._ckOshi = true; g.capKeep = kp; } return orig.call(this, g, list); };
    }
    // 12/05 クラウド 忍城の持ち主（act bot 171秒 taikyaku ★★「遠くの備 5人が本丸 (-100,-116) で重なって止まる・号令 move・行き先無」。kaijo.js の 11/28 の直しは開城の後だけ）：
    //   城方の組が行き先も道も着いた時の仕事も無い「歩け」のまま四秒たったら、その場の中心で構え直す（全戦共通の K493 strandedMove は布陣の表の塊だけを見る）
    if ((rt.flags._smOshiT || 0) <= rt.t) {
      rt.flags._smOshiT = rt.t + 1;
      for (let gi = 0, GA = rt.army.groups; gi < GA.length; gi++) { const g = GA[gi];
        // 12/20 02時 UTC クラウド 忍城の持ち主（act bot --mobile 0031 226秒 堰の段 ★★「石田の先手 三 一 10人が (113,69) で重なり止まる・号令 move・行き先無」・
        //   0152 733秒「行き先無し：石田の後備え 東 一 ord=move」）：味方の寄せ手の組（布陣の表の塊から分かれた組）も同じ「歩け」の行き先無しで固まっていた→
        //   本人の組・筋書きの組（人夫・守り・退く組）・号令を受ける組を除いた味方の組も、四秒でその場の中心に構え直す（?k1220sm=0 で前）
        const F0 = rt.flags, mine = !K1220SM_OFF && g.team === rt.player?.u?.team && !g.isPlayerSquad && !g.directOrders && g !== F0.porters && g !== F0.guard && g !== F0.guard2 && g !== F0.guard3 && !(F0.evac || []).includes(g);
        if (K1224RT && F0.step === 2 && g.team === 1 && g.order === 'retreat' && g.name === '城から出た新手' && g.units) {
          const P = rt.player?.u?.pos;
          if (P) for (const u of g.units) if (u.alive && !u.gone && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 55 && !(u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 10)) && unseenVZ(rt, u)) rt.army.despawn(u);
          continue;
        }
        if ((g.team !== 1 && !mine) || !g.units || g.routed || g.focus || g.order !== 'move' || g.dest || (g.path && g.path.length) || g.onArrive) { g._smOshi = null; continue; }
        if (g._smOshi == null) { g._smOshi = rt.t; continue; }
        if (rt.t - g._smOshi < 4) continue;
        g._smOshi = null; let x = 0, z = 0, n = 0; for (const u of g.units) if (u.alive && !u.gone) { x += u.pos.x; z += u.pos.z; n++; }
        if (!n) continue; g.anchor = { x: x / n, z: z / n }; g.order = 'hold'; g.keepMoveOrder = false; g._fitAt = 0;
      }
    }
    // 12/05 クラウド 忍城の持ち主：退く段に入ったら、起きて城へ寄せていた囲みの備を元の持ち場（布陣の表の塊の場所）へ退かせる（上の fujinWakeHold）
    if ((rt.flags.step ?? 1) >= 2 && !rt.flags.fjRecall && rt.flags._fj && !(typeof location !== 'undefined' && /[?&]oshifj=0\b/.test(location.search))) {
      rt.flags.fjRecall = true;
      const me = rt.player.u.team;
      for (const g of rt.flags._fj) {
        if (!g || g.team !== me || !g.units || g.routed || !(g._fjWoke || g._fjGo || g.order === 'attack') || !g._fjR) continue;
        const x = g._fjR.x, z = g._fjR.z;
        g._fjWoke = false; g._fjGo = false; g._k466A = false; g.noEngage = true; g.aggro = 0; g.focus = null; g.path = null;
        g.order = 'move'; g.dest = { x, z }; g.stay = true; g.keepMoveOrder = true; g._fjMoving = true;
        g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.anchor = { x, z }; q.dest = null; q._fjMoving = false; q.keepMoveOrder = false; if (q._fjR?.facing != null) q.facing = q._fjR.facing; };
        for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.moveTo = null; }
      }
    }
    // 12/19 13時 UTC クラウド 忍城の持ち主（08:55 の【未】①・act bot 6戦中5で堰・舟・普請の段に「味方の組が佐間口の門の口 (-72〜-78,-84〜-89) に一点に重なって止まる」・
    //   1322 の足跡で「塀に塞がれ：石田の後備え 東 一@-71,-85」）：段3〜7（城は水の中・門は閉じたまま）に、起きた布陣の表の寄せ手の塊が城兵を追って
    //   閉じた佐間口の門の口まで詰め、扉に塞がれて固まっていた。その間に門の二十四歩内へ入った寄せ手の塊は元の持ち場へ戻す（一秒に一度・?k1219gr=0 で前）
    if (F_STEP_GR(rt) && (rt.flags._grT || 0) <= rt.t) {
      rt.flags._grT = rt.t + 1;
      const me = rt.player.u.team;
      //   1351 の足跡：「石田の後備え 東 一」は布陣の表の塊から分かれた組で _fj に無く素通りした→本人の組と筋書きの組の外の寄せ手の組を全部見る。持ち場の無い組は門から陣の方へ四十歩
      const F0 = rt.flags, own = new Set([F0.porters, F0.guard, F0.guard2, F0.guard3, ...(F0.evac || [])]);
      for (const g of rt.army.groups) {
        if (!g || g.team !== me || !g.units || g.routed || g._grBack || g.isPlayerSquad || own.has(g) || g.directOrders) continue;
        // 12/19 16時 UTC クラウド 忍城の持ち主（act bot 1618 526秒 普請の段 ★★「石田の先手 三 一 10人が (-55,-104) で重なり止まる」・stackdbg で六人が天神曲輪の縁 (-73.6,-123.7) に
        //   同じ一点で、行き先は天神曲輪の向こう (-78,-129)）：門の口でなくても、行き先・持ち場・要が城の島の十歩内の寄せ手の組は同じく持ち場へ戻す（?k1219i=0 で前）
        const c = g.center?.(); if (!c) continue;
        const isleNear = (p) => p && Number.isFinite(p.x) && ISLES.some((I) => (p.x - I.x) ** 2 + (p.z - I.z) ** 2 < (I.r + 10) ** 2);
        if (!near(c, GATE, 24) && (K1219I_OFF || !(isleNear(g.dest) || isleNear(g.anchor) || isleNear(c)))) continue;
        const R = g._fjR || (() => { const dx = CAMP.x - GATE.x, dz = CAMP.z - GATE.z, l = Math.hypot(dx, dz) || 1; return { x: GATE.x + dx / l * 40, z: GATE.z + dz / l * 40 }; })();
        const x = R.x, z = R.z;
        g._grBack = true; g._fjWoke = false; g._fjGo = false; g._k466A = false; g.noEngage = true; g.aggro = 0; g.focus = null; g.path = null;
        g.order = 'move'; g.dest = { x, z }; g.stay = true; g.keepMoveOrder = true; g._fjMoving = true;
        g.onArrive = (q) => { q.onArrive = null; q._grBack = false; q.order = 'hold'; q.anchor = { x, z }; q.dest = null; q._fjMoving = false; q.keepMoveOrder = false; if (q._fjR?.facing != null) q.facing = q._fjR.facing; };
        for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.moveTo = null; }
      }
    }
    // 12/19 21時 UTC クラウド 忍城の持ち主（19:35 の【未】②・act bot 1906〔失〕：続きの段「舟の鉄砲を討て」で舟の組は本人の六m に出たが、
    //   門の口の味方が十五秒で討ち尽くし、本人は討0 のまま K780 の負け）：舟の鉄砲組が出てから三十五秒か本人が二人討つまで、
    //   本人の四十五m 内の味方の組（本人の組は除く）の刃を二割に（兵の数・寄せ・舟の組の強さは同じ。区の足軽・切れ口と同じ dmgMult の手）。?k1219bs=0 で前
    if (!K1219BS_OFF && (rt.flags._bsTick || 0) <= rt.t) {
      const F0 = rt.flags, me = rt.player.u.team, PP = rt.player.u.pos;
      F0._bsTick = rt.t + 0.5;
      const boat = rt.army.groups.find((g) => g && g.team !== me && g.name === '舟の鉄砲組' && g.units?.some((u) => u.alive && !u.gone));
      if (boat && F0._bsT0 == null) { F0._bsT0 = rt.t; F0._bsK0 = rt.stats?.kills || 0; F0._bsG = []; }
      // 12/24 15 UTC クラウド 忍城の持ち主 K1224BW（act bot --mobile POSLOG 3本：舟の鉄砲組の出所は続きの段を組む時＝本人が佐間口にいた時に選ばれ、
      //   六十秒後に組が立つ時には本人は本丸の中 (-99,-107) へ移っていて、組は九十六m 先 (-71,-10) に湧き、駆けても五十秒かかって段の刻が切れ〔失〕）：
      //   組が立った時に本人の四十m より遠ければ、本人の十六〜二十八m・同じ高さ・水でない・塀を挟まない所へ組ごと移す（画に入らない所を先に選ぶ）。段の数・敵の数・強さは同じ。?k1224bw=0 で前
      //   12/24 16 UTC 同：組は列（queue・見えない所の待ち）で少しずつ立つので、一度きりでは後から立つ者が元の遠い所に残り、本丸の内では十六m 以遠が全部塀の外で移し先が無かった。
      //   組が出て十五秒の間は半秒ごとに、本人の四十m より遠い者を移し先へ寄せる（移し先は本人が十五m 動いたら選び直す・八〜二十八m）
      // 12/24 18 UTC クラウド 忍城の持ち主 K1224DF：K1224BW の寄せを関数にし、「開城を肯ぜぬ城兵」にも使う（下）
      const bwPull = (boat, kTo) => {
        const W = rt.world, H = (x, z) => W.heightAt(x, z);
        // 12/24 17 UTC クラウド 忍城の持ち主 K1224BV（16 UTC の bot 一本で「兵が一息で飛んだ（6m 超）★」835秒 kaijo：見え判定がカメラの向き±0.9 rad だけで、
        //   画の端・霧の手前で移しが見えた）：見え判定を共通の inViewSpot（視錐台・霧・建物の陰）に替え、移す元が画に見えている者は移さず駆けさせる（K1224BK の速さ4）。
        //   移し先も画に見えない所だけ（見える所しか無い時は移さない）。?k1224bv=0 で前
        const bv = !K1224BV_OFF;
        const far = boat.units.filter((u) => u.alive && !u.gone && Math.hypot(u.pos.x - PP.x, u.pos.z - PP.z) > 40 && !(bv && inViewSpot(rt, u.pos.x, u.pos.z, 2)));
        if (far.length) {
          let to = F0[kTo];
          if (!to || Math.hypot(to.px - PP.x, to.pz - PP.z) > 15 || (bv && Number.isFinite(to.x) && inViewSpot(rt, to.x, to.z, 4))) {
            const y0 = PP.y ?? H(PP.x, PP.z), wb = rt.army?.wallBetween?.bind(rt.army), wy = F0.lakeY ?? -9, cam = rt.camera, c = boat.center();
            const seen = bv ? (x, z) => inViewSpot(rt, x, z, 4) : (x, z) => { if (!cam) return false; const v = cam.position, f = Math.atan2(PP.x - v.x, PP.z - v.z), a = Math.atan2(x - v.x, z - v.z); let d = a - f; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d) < 0.9; };
            let best = null, bestSeen = null;
            for (let r = 28; r >= 8 && !best; r -= 4) for (let k = 0; k < 12; k++) {
              const a = Math.atan2(c.x - PP.x, c.z - PP.z) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 6, x = PP.x + Math.sin(a) * r, z = PP.z + Math.cos(a) * r, h = H(x, z);
              if (h < wy + 0.3 || Math.abs(h - y0) >= 3 || (W.waterDepthAt && W.waterDepthAt(x, z) > 0.3) || (W.walkable && W.walkable(x, z) === false) || (wb && wb(PP, 0, { x, z }))) continue;
              if (!seen(x, z)) { best = { x, z }; break; }
              if (!bestSeen) bestSeen = { x, z };
            }
            const q = best || (bv ? null : bestSeen);
            to = F0[kTo] = q ? { x: q.x, z: q.z, px: PP.x, pz: PP.z } : bv ? null : { x: NaN, px: PP.x, pz: PP.z };   // K1224BV：見えない所が無ければ次の半秒にまた探す（カメラが余所を向いた時に移す）
          }
          if (to && Number.isFinite(to.x)) {
            let k = 0;
            for (const u of far) { const a = k++ * 2.4, r = 1.2 * Math.sqrt(k); u.pos.x = to.x + Math.sin(a) * r; u.pos.z = to.z + Math.cos(a) * r; u.pos.y = H(u.pos.x, u.pos.z); if (u.mv) { u.mv.x = 0; u.mv.z = 0; } u.moveTo = null; u.path = null; u.target = null; if (bv) { u.warpedOnce = true; u._cpx = undefined; } }   // K1224BV：画に見えない者を見えない所へ移すだけなので「一息で飛んだ」に数えない（act bot 1820・1821 の★）
            const c2 = boat.center(); boat.anchor = { x: c2.x, z: c2.z }; boat.path = null; boat._bmGo = false; boat.dest = null; if (kTo !== '_bwTo') { boat.order = 'attack'; boat.stay = false; }
          }
        }
      };
      if (boat && !K1224BW_OFF && F0._bsT0 != null && rt.t - F0._bsT0 < 15) bwPull(boat, '_bwTo');
      // 12/24 18 UTC クラウド 忍城の持ち主 K1224DF（act bot --mobile 1830-2 の842秒〔失〕：続きの段「開城を肯ぜぬ城兵を押し返せ」の組が本人の百三十m 先 (-180,-149) に湧き、
      //   駆けても六十秒で届かず本人は討0 で K780 の負け＝舟の組の K1224BW と同じ根）：組が出て十五秒の間、本人の四十m より遠く画に見えない者を、本人の八〜二十八m の画に見えない所へ寄せる。
      //   段の数・敵の数・強さは同じ。?k1224df=0 で前
      const dfy = !K1224DF_OFF && rt.army.groups.find((g) => g && g.team !== me && g.name === '開城を肯ぜぬ城兵' && g.units?.some((u) => u.alive && !u.gone));
      if (dfy && F0._dfT0 == null) F0._dfT0 = rt.t;
      if (dfy && rt.t - F0._dfT0 < 15) bwPull(dfy, '_dfTo');
      const on = boat && F0._bsT0 != null && rt.t - F0._bsT0 < 35 && (rt.stats?.kills || 0) - F0._bsK0 < 2;
      if (on) {
        for (const g of rt.army.groups) if (g && g.team === me && !g.isPlayerSquad && g._bsDm == null && g.units?.some((u) => u.alive && !u.gone && !u.isPlayer && near(u.pos, PP, 45))) { g._bsDm = g.dmgMult ?? 1; g.dmgMult = g._bsDm * 0.2; F0._bsG.push(g); }
      } else if (F0._bsG?.length) {
        for (const g of F0._bsG) if (g._bsDm != null) { g.dmgMult = g._bsDm; g._bsDm = null; }
        F0._bsG = [];
      }
      // 12/23 22 UTC クラウド 忍城の持ち主（21 UTC の【未】・act bot 2144〔失〕：舟の鉄砲組が本丸の脇 (-80,-103)→(-64,-83) を号令 move で寄り、
      //   本人は佐間口 (-57,-69) で四十秒 矢を受けて討0 のまま K780）：舟の組が出てから五十秒の間、本人の十四m より遠ければ、行き先を本人の五m 前へ置き直し、
      //   着いたら本人を的に攻めへ移す（hunt の寄せ切り。段の数・敵の数・強さは同じ）。?k1223bm=0 で前
      if (!K1223BM_OFF && boat && F0._bsT0 != null && rt.t - F0._bsT0 < 50 && !boat.routed && boat.order !== 'flee' && boat.center) {
        const c = boat.center(), dx = c.x - PP.x, dz = c.z - PP.z, L = Math.hypot(dx, dz);
        // 行き先が三m 以上ずれた時だけ置き直す（毎コマ道を引き直さない・閉じ物も作らない）
        const nx = PP.x + dx / L * 5, nz = PP.z + dz / L * 5, od = boat._bmGo && boat.dest;
        // 12/24 14 UTC クラウド 忍城の持ち主 K1224NN（act bot --mobile POSLOG 3本：舟の組は K712 で本人の百十〜百三十m 先に立ち、b_depth の nudge が八秒ごとに
        //   order を attack へ替える（一人ずつの歩き・毎秒一m）。_bmGo と行き先が残るので下の置き直しが掛からず、六十秒で本人に届かず討0＝〔失〕の根）：
        //   寄せ切りの間は nudge に向け直させず（noNudge）、order が move でなくなっていたら置き直す。組の歩みも駆け足（battlePace・kaito AP13「戦では兵は走る」）に。?k1224nn=0 で前
        const nn = !K1224NN_OFF, lost = nn && boat._bmGo && boat.order !== 'move';
        if (L > 14 && (lost || !(od && Math.hypot(od.x - nx, od.z - nz) < 3))) {
          const pu = rt.player.u, dest = { x: nx, z: nz };
          boat.stay = false; boat.order = 'move'; boat.dest = dest; boat.path = null; boat.keepMoveOrder = true; boat._bmGo = true; if (nn) { boat.noNudge = true; if (boat._bmSp0 == null) boat._bmSp0 = boat.speed; boat.speed = Math.max(boat.speed || 0, K1224BK_OFF ? 1.6 : 4); }   // K1224BK（12/24 15 UTC クラウド 忍城の持ち主）：1.6 では kakare.js の kakareCap が「かかれ」前の歩み（毎秒一m 余り）に留め、舟の組が五十秒で本人へ届かなかった。速さ4 は kakareCap が留めない「筋書きが速めた隊」の印＝駆けて寄る。?k1224bk=0 で前
          boat.onArrive = (q) => { q.onArrive = null; q._bmGo = false; q.keepMoveOrder = false; q.dest = null; q.order = 'attack'; q.anchor = { x: dest.x, z: dest.z }; if (nn) { q.noNudge = false; if (q._bmSp0 != null) { q.speed = q._bmSp0; q._bmSp0 = null; } } if (pu.alive) q.focus = pu; };
        } else if (L <= 14 && boat._bmGo) { boat.onArrive?.(boat); }
      }
      else if (boat?.noNudge && boat._bmGo && F0._bsT0 != null && rt.t - F0._bsT0 >= 50) { boat.noNudge = false; if (boat._bmSp0 != null) { boat.speed = boat._bmSp0; boat._bmSp0 = null; } }   // K1224NN：寄せ切りの五十秒が過ぎたら元の向け直しへ
    }
    // 11/21 cloud-21（司令塔：天王寺と並べた120秒で、本陣へ退く道の脇が空の野。幟だけでは薄い）：退く段に入った時、本人から百二十m より遠くで
    //   持ち場に立つだけの味方の組を三つまで、区から丸墓山への道の両の脇へ立て直す（総数は増やさない・K285 の内）。k21off=1 は前後の比べの時だけ
    if (rt.flags.step === 2 && !rt.flags.k21Mid && !(typeof location !== 'undefined' && /k21off=1/.test(location.search))) {
      rt.flags.k21Mid = true;
      const P = rt.player.u.pos, L = Math.hypot(MARU.x - KU.x, MARU.z - KU.z), px = -(MARU.z - KU.z) / L, pz = (MARU.x - KU.x) / L;
      const far = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !g.routed && g.count >= 6 && (g.order === 'hold' || g.stay) && !g.fixed && !g.noAI
        && g !== rt.flags.porters && g !== rt.flags.guard && Math.hypot(g.center().x - P.x, g.center().z - P.z) > 120).slice(0, 3);
      far.forEach((g, i) => {
        const t = (i + 1) / 4, side = i % 2 ? 1 : -1, x = KU.x + (MARU.x - KU.x) * t + px * 20 * side, z = KU.z + (MARU.z - KU.z) * t + pz * 20 * side;
        g.anchor = { x, z }; g.order = 'move'; g.dest = { x, z }; g.path = null; g.focus = null; g.stay = true;
        g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.anchor = { x, z }; };
      });
    }
    const F = rt.flags;
    // 11/18 クラウド持ち主（act bot 144秒「味方の新手 10/9・12/11 が初めより多い」22回）：退く段で手負いが戻ると初めの数を越えた→初めの数を今の数より下げない（賤ヶ岳と同じ）
    //   旗本へ兵が移る時（石田三成の旗本 20/9）も同じ。四十余りの隊を毎コマ見るだけで軽い。沼の面（F.lake）が出来る前の段でも回す
    for (let gi = 0, GA = rt.army.groups; gi < GA.length; gi++) { const g = GA[gi]; if (g.initial && g.initial < g.count) g.initial = g.count; }   // 敵の新手（11/8）も同じ
    // 11/19 08:10 UTC クラウド持ち主（act bot 4戦に1回・柵の段の終わり78秒「崩れた部隊（号令 flee）がまた戦っている」★1）：
    //   崩れた組の中で刃・狙いを持ったまま背を向けない者が残った（どの組かは足跡で掴めず）。崩れた組は毎コマ、刃を持つ者に背を向けさせる（天王寺の routKeep と同じ型・崩れた組だけを見るので軽い）
    for (let gi = 0, GA = rt.army.groups; gi < GA.length; gi++) { const g = GA[gi]; if (g.routed) for (let ui = 0, UA = g.units; ui < UA.length; ui++) { const u = UA[ui]; if (u.alive && !u.gone && !u.fleeing && !u.isPlayer && (u.target || u.atk)) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; } } }
    // 12/19 クラウド 忍城の持ち主（08:55 の【未】③ act bot 0822 柵の段 72秒「兵が戦場の外に出た」味方の侍 (-104,-284)・(291,236)。K1219H の枝から K1219E だけ取り込み）：
    //   端の引き戻し（oshiEdgeKeep）は沼の面が出来た後にしか回らず、柵・退く・夜の段の倍の端の備が moveLim の外のままだった→沼の前の段でも回す（?k1219e=0 で前）
    // 12/19 23時 UTC クラウド 忍城の持ち主（act bot --mobile 2306・2334 柵の段 60・91秒「兵が戦場の外に出た」味方の侍 (-308,103)・(288,222) 十一〜十二コマ）：
    //   新しく出た備が端の外に置かれ、四分の一秒の引き戻しまでの間だけ外に立っていた→兵の数が増えたコマはすぐ引き戻す（?k1220eg=0 で前）
    if (!F.lake) { const nU = rt.army.units.length, grew = !K1220EG_OFF && nU !== F._k1220eN; F._k1220eN = nU; if (!K1219E_OFF && (grew || (F._k1219eT || 0) <= rt.t)) { F._k1219eT = rt.t + 0.25; oshiEdgeKeep(rt); } return; }   // 四分の一秒に一度（重さを足さない）
    KIT.backTick(rt);
    // 11/18 クラウド21（act bot 1015秒 開城：味方の侍 (-177,171) 六回）：要は枠の内でも、横に広い隊形の端の持ち場（moveTo）が枠の外に落ち、毎コマ外へ歩いては引き戻されていた。兵ごとの行き先も枠の内へ
    // 11/18 k365-cloud-39：引き戻すたびに組の行き先（dest・anchor）も枠の内へ。行き先が外のままだと毎コマ外へ歩き、開城の段（806秒）に味方の侍が (-177,173) へ出ていた
    // 11/17 クラウドい：戦場の端（moveLim の外）へ押された兵を枠の内へ引き戻す（act bot 忍城で『戦場の外に出た』(59,200) 1692回・一息で10m 飛ぶ7回）。見えない縁の所の一度だけなので飛びに数えない
    oshiDeepKeep(rt);
    oshiEdgeKeep(rt);   // 12/01 K738：中身は下の小さな関数へ出した（同じ順・同じ答え）
    // 水面：堰を切ると沼が満ちる。堤が切れると陣に水が来る
    // 水位はゾーンの段（LAKE_LO → MID → HI → AFTER）。物理でなく段の値へ寄せるだけ（docs/oshi_spec_1109.md の作り）
    { const to = F.lakeTo ?? F.lakeY; if (Math.abs(to - F.lakeY) > 1e-3) { const v = dt * (LAKE_HI - LAKE_LO) / 24; F.lakeY = to > F.lakeY ? Math.min(to, F.lakeY + v) : Math.max(to, F.lakeY - v * 0.5); F.lake.position.y = F.lakeY; } }
    if (F.broken && F.floodY < FLOOD_HI) { F.floodY = Math.min(FLOOD_HI, F.floodY + dt * (FLOOD_HI - FLOOD_LO) / 14); F.flood.position.y = F.floodY; }
    if (F.broken && F.campFlags && rt.t - F.breakT < 20) {
      // 陣の旗が流される
      for (const [i, f] of F.campFlags.entries()) { f.position.x += dt * (0.9 + i * 0.3); f.position.z += dt * 0.5; f.rotation.z = Math.min(1.2, f.rotation.z + dt * 0.08); f.position.y -= dt * 0.12; }
    }
    // 流れる俵は毎コマ動かす。半秒ごとの調べの中では、一コマ分しか進まず水の上に留まって見えた。
    if (F.step === 6 && F.broken) for (const m of F.debris || []) {
      if (!m.visible) continue;
      m.position.x += dt * 1.6; m.position.z += dt * 1.1; m.position.y = F.floodY - 0.12; m.rotation.x += dt * 0.6;
      if (m.position.x > CAMP.x + 60) m.visible = false;
    }
    if ((K1226WN || K1226WD) && F._wnHide?.length && rt.t >= (F._wnT || 0)) {   // K1226WN：開城で退く討てない将は画面の外へ出てから外す
      F._wnT = rt.t + 0.5;
      F._wnHide = F._wnHide.filter((u) => { if (!u.alive || u.gone) return false; if (unseenVZ(rt, u)) { try { rt.army.despawn(u); } catch (e) { /* 外せなければ残す */ } return false; } if (K1226KF && u.team !== rt.player.u.team && !u.fleeing) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.charging = false; } return true; });   // K1226KF：待つ間に組の立て直し（army_morale）で戻って斬りかからせない（noTarget のまま本人の刃が届かない敵にしない）
    }
    if (K1226WK && F._clashHide && rt.t >= (F._chT || 0)) {   // K1226WK：夜へ移った時に映っていた遠くの斬り合いの塊は、画面の外へ出てから隠す
      F._chT = rt.t + 0.5; const c = F._clashHide;
      if (!c.mesh || !c.mesh.visible) F._clashHide = null; else if (!inViewSpot(rt, c.x ?? -150, c.z ?? -150, 25)) { c.mesh.visible = false; F._clashHide = null; }
    }
    if (F.ending) return;
    const P = rt.player.u;
    if (!rt.timeLimit?.up) oshiWallKeep(rt);   // 12/01 K738：中身は下の小さな関数へ出した（同じ順・同じ答え）
    // 12/05 クラウド 忍城の持ち主（act bot --mobile 0615 498秒 小舟の段★「石田の先手 三 の足軽が行き先 (-5,3) へ二十秒動かない」・態 遠止(箱)・(20,30)）：
    //   本人から遠い軽い作りの味方が陣の小屋・置き物の角で一歩を塞がれて止まった。八王子（b_t11_hachioji.js）と同じく、四秒塞がれたら置き物の端への歩き道を探す
    if (!(F._oshiFarWayT > rt.t)) {
      F._oshiFarWayT = rt.t + 2;
      const GS = rt.army.groups;
      for (let gi = 0; gi < GS.length; gi++) { const g = GS[gi]; if (g.team !== P.team || g.routed || !/^(attack|move|path)$/.test(g.order)) continue;
        const US = g.units;
        for (let ui = 0; ui < US.length; ui++) { const u = US[ui];
          if (!u.alive || u.gone || !u.qualityAbstract || u._farWhy !== '箱' || !u._farWant) { if (u._oshiBoxAt) u._oshiBoxAt = 0; continue; }
          if (!u._oshiBoxAt) { u._oshiBoxAt = rt.t; continue; }
          if (rt.t - u._oshiBoxAt < 4) continue;
          const way = u._farGap || (u._farGap = { x: u.pos.x, z: u.pos.z, t: 0, wp: null, wpT: 0, wpSolid: null });
          if (!way.wp && rt.army.solidGap) rt.army.solidGap(u, u._farWant, way);
          u._oshiBoxAt = rt.t;
        }
      }
    }
    if (rt.flags.nightTorches && !rt.flags.nightTorches.done) rt.flags.nightTorches.update();
    chikara.tick(rt, dt, C); kobuneSt.tick(rt, dt, C); kaijo.tick(rt, dt, C);   // 足した段（t10_oshi/）
    // 12/12 14:40 UTC クラウド 忍城の持ち主（act bot --mobile 1431 の2戦とも切れ口の段 93・131秒で倒れた：四討ちの待ち（K1212MK）で寄せが六度まで続き、
    //   本人でない刃に三倍固い寄せ（K1212NP）が本人に重なった）：本人が四人討つまで待たせる間だけ、命は一割で止める（夜の段と同じ）。?k1212mf=0 で前
    if (K1212MF && F.step === 7 && !F.mendDone && rt.player?.u) { const myK = (rt.stats?.kills || 0) - (F.mendK0 || 0); if (K1212MK && myK < 4 && rt.t - F.stepT <= 150) rt.player.u.hpFloor = 0.1; }
    holdOutsideGate(rt);
    if ((F.scanT = (F.scanT || 0) - dt) > 0) return;
    F.scanT = 0.5;
    const scanDt = F.scanAt == null ? 0.5 : Math.max(0, rt.t - F.scanAt);
    F.scanAt = rt.t;
    // 12/12 17:50 UTC クラウド 忍城の持ち主（act bot --mobile 1736-2・1742 の POSLOG：夜の段、浅瀬の口 (-13,-13) で待つ本人を共通の『塀の裏の城方の鉄砲衆』（K826・wall_volley.js）が
    //   四十二m 先の城の外の柵 (-46,-50) から闇の中で撃ち、避け足（botCovering）で口から城の側へ二十〜百m 流され、塀の鉄砲 336 で 477秒に倒れた・夜の段の本人の討0）：
    //   夜の段の間、本人が浅瀬の口の二十二歩内にいれば K826 の組へ撃つなの下知（fire=false・holdFire。闇と雨で四十m 先は狙えない）。四十五歩の内へ寄れば撃つ（closeShot）・口を離れるか段が替われば戻す。数・据える所は同じ。?k1212nv=0 で前
    // 12/12 20:35 UTC クラウド 忍城の持ち主（act bot --mobile 2025：夜の段、本人が夜討ちを追って口から城の外の柵の前 (-44,-75)〜(-34,-54) の沼へ出て、同じ K826 の組に
    //   鉄砲 281 で 364秒に倒れた）：①共通の一斉射（wall_volley.js）が放つ度に fire=true・holdFire=false へ戻すので、上の下知は一度目の放ちで消えていた→夜の段の間は〇・五秒ごとに下知をかけ直す
    //   ②夜の段は闇と雨で、口の外の沼へ出た本人も撃たない（共通の四十五歩内の近撃ち closeShot も focusOnly で止める。組の誰かの六歩内＝目の前へ寄った時だけ撃つ）。?k1212nv2=0 で前（口の二十二歩内だけ・かけ直し無し）
    if (K1212NV) { const nv2 = K1212NV2 && F.step === 3 && P.alive;
      for (const g of rt.army.groups) if (g.k826) {
        const nv = nv2 ? !g.units.some((u) => u.alive && !u.gone && near(u.pos, P.pos, 6)) : F.step === 3 && P.alive && near(P.pos, RAIDAT, 22);
        if (nv && !g._oshiNv) { g._oshiNv = { f: g.fire, h: g.holdFire, fo: g.focusOnly, fc: g.focus }; g.fire = false; g.holdFire = true; if (nv2) { g.focusOnly = true; g.focus = null; for (const u of g.units) if (u.target === P) { u.target = null; u.aiT = 0; } } } else if (nv && nv2) { g.fire = false; g.holdFire = true; g.focusOnly = true; } else if (!nv && g._oshiNv) { g.fire = g._oshiNv.f; g.holdFire = g._oshiNv.h; if (nv2 || 'fo' in g._oshiNv) { g.focusOnly = g._oshiNv.fo; g.focus = g._oshiNv.fc; } g._oshiNv = null; } } }
    // 11/19 07:20 UTC クラウド持ち主（描かずの足跡・夜討ちの段 290〜330秒）：退いた夜討ちの弓が来た道の終わり＝佐間口の門の前 (-65,-77) に着いた後、
    //   逃げる先を探して足踏みのまま四十秒立った（夜討ちの度に門の前に溜まる）。来た道の終わりに着いて本人から四十歩より遠い者は、門の内へ入った事にして消す
    for (let gi = 0, GA = rt.army.groups; gi < GA.length; gi++) { const g = GA[gi]; const w = g.oshiRetreat; if (!w || g.team === P.team) continue; const e = w[w.length - 1];
      for (let ui = 0, UA = g.units; ui < UA.length; ui++) { const u = UA[ui]; if (u.alive && !u.gone && u.fleeing && !u.dying && !u.mustLive && Math.hypot(u.pos.x - e[0], u.pos.z - e[1]) < 4 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 40 && unseenVZ(rt, u)) { try { rt.army.despawn(u); } catch (er) { /* 消せなければそのまま */ } } } }
    // K358（忍城の写真）：水を入れる前に置かれた新手が、水かさが上がると沼の底に立ったまま旗の先だけ水面に出た。
    //   新手（共通の待つ備・前を埋める備）で、足もとが水面より 0.6m 以上低い者は消す（舟の上の者は perch で除く）
    if (F.lakeY != null) for (let gi = 0, GA = rt.army.groups; gi < GA.length; gi++) { const g = GA[gi];
      if (!(g.isReserve || g._rsv || g.name === '新手' || g.name === '味方の新手')) continue;
      for (let ui = 0, UA = g.units; ui < UA.length; ui++) { const u = UA[ui]; if (u.alive && !u.gone && !u.perch && u.pos.y < F.lakeY - 0.6) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } } }
    }
    // 11/18 20:40 UTC クラウド持ち主（act bot 堰の段 418秒：共通の前を埋める敵の「新手」の足軽が本人のそばで六秒なにもしなかった・号令 attack）：
    //   退く段と開城の後のほかは、本人の三歩半の内で手の空いた敵の新手は本人へ掛かる
    { const P = rt.player.u;
      if (P.alive && !P.noTarget && F.step !== 2 && !F.ending) for (const g of rt.army.groups) if (g.team !== P.team && g.name === '新手' && g.order === 'attack') for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.target && !u.atk && !(u._oshiSpare > rt.t) && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3.5) { u.target = P; u.aiT = 0; } }
    // 12/05 09時 UTC クラウド 忍城の持ち主（act bot --mobile 310秒★「夜の段、正木丹波守が本人のそばで六秒なにもしない」・行き先27m・押1）：
    //   手傷で退く者（woundOut）と本人を譲った者（oshiSpare）は上の掛かりから外れ、退く道を本人の体に塞がれて立ち尽くした。
    //   本人の四歩内で四秒動かない城の者は、行き先の方（無ければ本人から離れる向き）へ一歩ずつ滑らせて本人の脇を抜けさせる
    // 12/05 12:40 UTC 同じ持ち主（act bot 315秒★ 正木丹波守が狙い無し・行き先26m のまま本人の傍で六秒）：狙いが無く行き先へ歩く者も同じく滑らせる
    { const P = rt.player.u;
      if (P.alive && (F.step ?? 1) <= 7) for (let ui = 0, UA = rt.army.units; ui < UA.length; ui++) { const u = UA[ui];
        if (u.team !== 1 || !u.alive || u.gone || u.perch || u.isStruct || !(u.woundOut || u._oshiSpare > rt.t || u.moveTo && !u.target?.alive) || u.atk || u.swing || u.bind || !near(u.pos, P.pos, 4)) { u._stOshi = null; continue; }
        const m = u._stOshi; if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 0.4) { u._stOshi = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
        if (rt.t - m.t < 4) continue;
        u._stOshi = null;
        const q = u.moveTo, ax = q ? q.x - u.pos.x : u.pos.x - P.pos.x, az = q ? q.z - u.pos.z : u.pos.z - P.pos.z, L = Math.hypot(ax, az) || 1;
        // 本人の体を回り込む：行き先の向きに横の半歩を足す
        const sd = u.id & 1 ? 0.5 : -0.5, x = u.pos.x + ax / L - az / L * sd, z = u.pos.z + az / L + ax / L * sd;
        if (rt.world.heightAt(x, z) < (F.lakeY ?? LAKE_LO) - 0.3) continue;
        u.pos.set(x, rt.world.heightAt(x, z), z); if (u.mesh) u.mesh.position.copy(u.pos); u.aiT = 0;
      } }
    // 11/4 jin：門が開いて城兵が打って出た後は、塀の上からの矢の雨（siege_feel の volley）を止める（味方を射る事になる。前は門の前で矢の雨と打って出の挟みで数秒で倒れた）
    // K358（act bot：退く段の82秒に、退く背へ塀の上の矢の雨が重なって倒れた。弓29・鉄砲18）退く間も矢の雨を止める
    F.noVolley = F.step >= 8 || F.step === 2;
    // 11/18 17:55 UTC 持ち主（act bot 340秒「堰の段で城の新手の足軽（号令 attack）がすぐそばで六秒なにもしない」）：本人の四歩内で手の空いた城兵は本人へ掛かる
    // 11/18 21:05 UTC 持ち主（act bot 490秒 kobune：同じ「新手」が舟の段でも本人のそばで六秒立った）→ 堰の段だけでなく、どの段でも（開城の後は除く）
    if (P.alive && !P.noTarget && F.step <= 7) for (let ui = 0, UA = rt.army.units; ui < UA.length; ui++) { const u = UA[ui]; if (u.team === 1 && u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.perch && !u.woundOut && !(u._oshiSpare > rt.t) && (!(u.target?.alive) || !u.atk && near(u.pos, P.pos, 3) && u.target.pos && !near(u.pos, u.target.pos, 8)) && near(u.pos, P.pos, 4)) u.target = P; }   // 11/19 05:30 UTC 持ち主（act bot 524秒 舟の段：新手の足軽が八歩より遠い相手を狙ったまま本人の三歩内で六秒立った）→ 遠い相手を狙う者も、本人が三歩内なら本人へ
    // 11/4 jin：井楼櫓の中の守り（shironaka.js が城兵から上げる）は門の前を射すくめ、数秒で倒れた。撃つのは残し、当たりを塀の鉄砲と同じに軽く
    for (let gi = 0, GA = rt.army.groups; gi < GA.length; gi++) { const g = GA[gi]; if (g.team === 1 && g.dmgMult !== 0.05 && /櫓の守り$/.test(g.name || '')) g.dmgMult = 0.05; }
    // 11/21 19:30 UTC クラウド忍城の持ち主（章の通し campfrom=12 の act bot 4本に1本・舟の段 445秒で倒れた：命六割から（-17,1）で共通の「新手」の足軽・侍と舟で寄せた城兵に
    //   囲まれ、退く背へ四方から（足軽 233・侍 148）・最後の三十秒で侍大将と侍に斬り伏せられた）→夜の段と同じく、舟の段と切れ口の段も命三割半を切ったら本人を狙う城兵は近い一人まで
    // 12/12 18:40 UTC クラウド 忍城の持ち主（act bot --mobile 1821 の一戦目・舟の段 513秒で倒れた：三艘の揚がった組が組ごとに三人ずつと「四歩内は掛かる」で本人に四〜五人寄り、
    //   命七割→一割二分を十秒で落とした）：舟の段は命六割を切ったら本人を狙う城兵を近い二人まで（三割半で一人は前のまま）。?k1212kb=0 で前
    // 12/25 07 UTC クラウド 忍城の持ち主 K1225KB（act bot --mobile 0726・舟の段 405秒で倒れた：命九割六分から侍と名のある将（一太刀 24〜28）に囲まれ、
    //   六割を切る前の二太刀で六割二分→三割五分→三分と九秒で落ちた）：舟の段は命七割を切ったら本人を狙う城兵を近い二人まで、四割五分を切ったら一人まで。?k1225kb=0 で前
    const keepN = !P.alive ? 0 : P.hp < P.maxHp * (K1225KB && F.step === 5 ? 0.45 : 0.35) && (F.step === 5 || F.step === 7) ? 1 : K1212KB && F.step === 5 && P.hp < P.maxHp * (K1225KB ? 0.7 : 0.6) ? 2 : 0;
    if (keepN) {
      const on = [];
      for (const u of rt.army.units) if (u.team !== P.team && u.alive && !u.gone && !u.fleeing && (u.target === P || u.atk?.target === P || u.swing?.target === P)) on.push(u);
      if (on.length > keepN) {
        // K1225BN（12/25 16 UTC クラウド 忍城の持ち主・act bot --mobile 1617 の二戦目・舟の段 483秒で倒れた：命六割七分から城方の侍大将（一太刀 25〜28）が残る一人になり、
        //   四秒で六割七分→三割→0）：舟の段で残すのが一人の時は、名のある将より名の無い者を先に残す（将は味方へ向け直す・人数と強さは同じ）。?k1225bn=0 で前
        const bnW = K1225BN && F.step === 5 && keepN === 1 ? (u) => (u.name ? 1e6 : 0) : () => 0;
        on.sort((a, b) => ((a.pos.x - P.pos.x) ** 2 + (a.pos.z - P.pos.z) ** 2 + bnW(a)) - ((b.pos.x - P.pos.x) ** 2 + (b.pos.z - P.pos.z) ** 2 + bnW(b)));
        for (let k = keepN; k < on.length; k++) oshiSpare(rt, on[k], P);
      }
      // K1225BS（12/25 19 UTC クラウド 忍城の持ち主・act bot --mobile 1913 の二戦目・舟の段 466秒で倒れた：命三割四分で残る一人が名のある将になり、一太刀 28 で0）：
      //   舟の段で命四割五分を切った間は、本人を狙う名のある将も味方へ向け直す（名の無い者は一人残す・人数と強さは同じ）。?k1225bs=0 で前
      if (K1225BS && F.step === 5 && keepN === 1) for (const u of on) if (u.name && u.alive && !u.gone && (u.target === P || u.atk?.target === P || u.swing?.target === P)) oshiSpare(rt, u, P);
    }
    if (F.step === 3) {
      // 11/21 21:20 UTC クラウド忍城の持ち主（章の通し act bot 3本とも・189〜225秒★★「浅瀬の口に着いても任務札も台詞も変わらず、敵も寄って来ない」）：
      //   一度目の夜討ちは城の口から浅瀬を歩いて来る間で、着いた本人の前に何も起きなかった→着いたら松明の動きを告げ、夜討ちを駆け足で口へ寄せる
      if (!F.raidArrived && F.raids.length && P.alive && near(P.pos, RAIDAT, 10)) {
        F.raidArrived = true;
        const g = F.raids[F.raids.length - 1];
        if (fighting(g)) { g.speed = Math.max(g.speed || 0, 4.4); const L = g.units.find((u) => u.alive && !u.gone); if (L) rt.army.play('eshout', L.pos, 1.1); }
        rt.say('石田勢の侍', '城の口の松明が動いた！　夜討ちじゃ、浅瀬の口で迎えよ！', 3);
      }
      // 12/25 19 UTC クラウド 忍城の持ち主 K1225RA（act bot --mobile 1913 の★★ 253秒 夜：口の印に戻って着いても六秒なにも起きない＝一度目の着きだけ夜討ちを駆けさせ、
      //   二度目からの着きは、寄せている夜討ちが浅瀬を歩く間（本人の二十m 内に誰もいない）に口に立った）：本人が口の十m 内に着き直した時、
      //   寄せの最中の夜討ちが本人の二十m 内に一人もいなければ、一番新しい組を駆け足で口へ寄せ、鬨を上げる（数・強さは同じ）。?k1225ra=0 で前
      const atRaid = P.alive && near(P.pos, RAIDAT, 10);
      if (K1225RA && atRaid && !F._raAt && F.raidArrived) {
        const cur2 = F.raids.filter((g) => fighting(g) && !g._oshiQ);
        if (cur2.length && !cur2.some((g) => g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P.pos, 20)))) {
          const g = cur2[cur2.length - 1];
          g.speed = Math.max(g.speed || 0, 4.4);
          const L = g.units.find((u) => u.alive && !u.gone && !u.fleeing); if (L) rt.army.play('eshout', L.pos, 1.1);
          if (!(rt.t - (F._raSayT || -99) < 8)) { F._raSayT = rt.t; rt.say('石田勢の足軽', '松明が浅瀬を駆けて来る！　口を固めよ！', 2.6); }
        }
      }
      F._raAt = atRaid;
      // 11/19 05:15 UTC クラウド持ち主（act bot 312秒 倒れた：三度目の夜討ち（侍三・正木丹波守）が命の細った本人の背と横から十太刀ずつ・足軽86 侍64 武将10）：
      //   本人の命が三割半を切ったら、本人を狙う夜討ちは近い二人まで。ほかは十歩内の味方へ向け直す（高遠の「命三割半で本人を狙う城兵を一人に」と同じ考え）
      // 11/21 12:20 UTC クラウド持ち主（act bot 3回に1回・229秒 倒れた：本人が浅瀬の口から城の側 (-27,-41) へ夜討ちを追い、柵の守りの鉄砲に背を撃たれ（88）、
      //   三度目の夜討ちの侍二人に命四割から五秒で斬り伏せられた）→夜は柵の守りは柵の十二歩内の者しか撃たない（暗がりで遠くは狙えない）。命三割半を切ったら本人を狙う夜討ちは近い一人まで
      const ck = F.chi, nearSaku = ck?.saku && P.alive && near(P.pos, ck.saku, 12);
      for (const g of [ck?.foe, ck?.foe2]) if (g && g.fire !== !!nearSaku) g.fire = !!nearSaku;
      if (ck && rt.world?.def) rt.world.def.strictFireOrders = nearSaku ? !!ck.strictWas : true;   // 撃つなの下知を四十五歩の内の本人にも守らせる（夜の段だけ・堰の段で元へ）
      if (P.alive && P.hp < P.maxHp * 0.35) {
        const on = [];
        for (const g of F.raids) if (fighting(g)) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && u.target === P) on.push([Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z), u]);
        on.sort((a, b) => a[0] - b[0]);
        for (const [, u] of on.slice(1)) oshiSpare(rt, u, P);
      }
      // 12/05 15時 UTC クラウド 忍城の持ち主（act bot「歯ごたえがない（無傷で大勢）」が6戦中1〜2で残る）：舟の段（kobune.js）と同じく、
      //   浅瀬の口の土手の上で本人が命五割より上なら、六歩内の夜討ち（名の無い者）の近い三人までを本人へ向ける。名のある将は今まで通り（正木丹波守の六秒★を出さない）
      if (P.alive && !P.noTarget && P.hp >= P.maxHp * 0.5 && near(P.pos, RAIDAT, 14) && rt.world.heightAt(P.pos.x, P.pos.z) >= F.lakeY - 0.5) {
        let on = 0; const cand = [];
        for (const g of F.raids) if (fighting(g)) for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing) continue;
          if (u.target === P || u.atk?.target === P || u.swing?.target === P) { on++; continue; }
          if (u.name || u.atk || u.swing || u.bind || u.woundOut || u._oshiSpare > rt.t) continue;
          const d = (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2;
          if (d < 36 && rt.world.heightAt(u.pos.x, u.pos.z) >= F.lakeY - 0.5) cand.push([d, u]);
        }
        if (on < 3 && cand.length) { cand.sort((a, b) => a[0] - b[0]); for (const [, u] of cand.slice(0, 3 - on)) { u.target = P; u.aiT = 0; } }
      }
      // 11/18 18:00 UTC 持ち主（act bot 251・286秒「区の足軽の残り一人が八人幅の列の端の持ち場 (-14,-13) で、敵を前に二十秒待つ」）：舟の段（kobune.js）と同じく、残りの数に合わせて列を縮める
      if (live(F.guard) && F.guard.formation === 'line') { const n = F.guard.units.filter((u) => u.alive && !u.gone).length; F.guard.width = Math.max(1, Math.min(8, n)); }
      // 12/05 クラウド 忍城の持ち主（act bot --mobile 269秒★「名の無い味方の足軽一人が浅瀬の口の脇 (-20,-14) で、行き先 (-16,-20) へ二十秒一歩も出ない」・近い敵34m・詰1）：
      //   浅瀬の口の十六歩内で八秒動かず、四歩内に斬り合う相手もいない味方は、狙いを解いて横へ二歩ずれてから口の脇へ歩かせる（切れ口の段の _mendMv と同じ型）
      for (const u of rt.army.units) if (u.team === P.team && !u.isPlayer && u.alive && !u.gone && !u.perch && near(u.pos, RAIDAT, 16) && u.group !== F.porters) {
        // 持ち場で構えている者は詰まりではない。歩く先がある時だけ見張る。
        if (!u.moveTo || near(u.pos, u.moveTo, 1.5)) { u._nightMv = null; u._nightMvN = 0; continue; }
        const m = u._nightMv; if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 0.4) { u._nightMv = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
        if (rt.t - m.t > 8 && (!u.target?.alive || u.target.gone || u.target.pos && !near(u.pos, u.target.pos, 4)) && !u.atk && !u.swing && !u.bind) {
          u._nightMv = null; u.target = null; u.watch = null; u.charging = false;
          const dx = RAIDAT.x - u.pos.x, dz = RAIDAT.z - u.pos.z, L = Math.hypot(dx, dz) || 1, sd = u.id & 1 ? 2 : -2;
          u.moveTo = { x: u.pos.x + dx / L * 1.5 - dz / L * sd, z: u.pos.z + dz / L * 1.5 + dx / L * sd }; u.aiT = 0;
          // 歩き直しても塞がれた時は、土手の上に限って横へ一歩ずつ抜ける。
          if ((u._nightMvN = (u._nightMvN || 0) + 1) >= 2) {
            const x = u.pos.x - dz / L * Math.sign(sd), z = u.pos.z + dx / L * Math.sign(sd), y = rt.world.heightAt(x, z);
            if (y >= F.lakeY - 0.5) { u.pos.set(x, y, z); if (u.mesh) u.mesh.position.copy(u.pos); }
          }
        }
      }
      // 堤の普請：時で進み、夜討ちが浅瀬の口に迫る間は四割の速さ。区の両の先へ土手が一区ずつ立ち上がる（普請の進みは段の進みに使わない）
      const press = F.raids.some((g) => fighting(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, RAIDAT, 12)));
      F.build = Math.min(0.85, (F.build || 0) + 0.75 * scanDt * (press ? 0.4 : 1) / 120);
      setFarDike(rt, F.build);
      // 前の夜討ちが崩れたら次。三度退けば堤が出来る
      const cur = F.raids[F.raids.length - 1];
      // 道沿いの下知では全員の整列待ちで斬り合いへ移れない事がある。
      // 口へ届いた手だけ迎撃に替える。途中で追撃に替えて沼を横切らせない。
      for (const g of F.raids) if (g.order === 'path' && fighting(g) && near(g.anchor, RAIDAT, 6) &&
          g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, RAIDAT, 8))) {
        g.order = 'attack'; g.seekRange = 12; g.aggro = 12; g.onArrive = null;
      }
      // 道の点で整列待ちが続いても、経路の下知を保って次の点へ進む。
      // move に替えると到着の六割待ちが残り、さらに道に沿う持ち場も失われる。
      // 道の点の六歩内まで来て整列待ちが続いた隊も、同じ土手の次の点へ進める。
      for (const g of F.raids) if (g.order === 'path' && fighting(g)) {
        if (g._pathIdx !== g.pathIdx) { g._pathIdx = g.pathIdx; g._pathT = rt.t; }
        const at = g.path[g.pathIdx];
        // 12/12 18:05 UTC クラウド 忍城の持ち主（act bot --mobile 1750-2 の POSLOG 299〜392秒：本人は浅瀬の口 (-13,-18) で九十秒待ち、夜討ち九人は本人の二十五m 内で道の下知のまま寄らず、
        //   段の百七十秒の上限で本人の討0 のまま堰の段へ進んだ＝隊の芯が道の点の六歩の外で詰まると、上の二十五秒の「次の点へ」も効かない）：
        //   本人が口の十八歩内で待つ間、同じ道の点に十二秒進めず口の四十二歩内まで来た夜討ちは、迎撃（口へ届いた時と同じ attack）に替える。?k1212rp=0 で前
        if (K1212RP && rt.t - g._pathT > 12 && P.alive && near(P.pos, RAIDAT, 18) && near(g.anchor, RAIDAT, 42)) { g.order = 'attack'; g.seekRange = 24; g.aggro = 12; g.onArrive = null; continue; }
        if (rt.t - g._pathT > 25 && (!at || Math.hypot(g.anchor.x - at[0], g.anchor.z - at[1]) < 6)) {
          g._pathT = rt.t;
          if (at) g.pathIdx++;
          else if (g.onArrive) { const arrive = g.onArrive; g.onArrive = null; arrive(g); }
        }
      }
      // 12/12 22:30 UTC クラウド 忍城の持ち主（act bot --mobile 2202 の4戦の POSLOG：三度目の夜討ち十人は上の K1212RP で迎撃に替わったが、兵は城の口の前 (-46,-51)〜(-56,-65)
      //   ＝口から三十〜四十歩で狙い無しのまま止まり、段の百七十秒まで本人は口で敵0 のまま六十秒余り待った）：本人が口の十八歩内の土手にいる間、迎撃の夜討ちで
      //   狙いの無い者が口の十四歩の外にいれば、本人へ掛からせる（本人を狙う者は三人まで・命三割半を割れば一人＝K1212NF と同じ）。数と強さは同じ。?k1212ra=0 で前
      if (K1212RA && P.alive && !P.noTarget && near(P.pos, RAIDAT, 18) && rt.world.heightAt(P.pos.x, P.pos.z) >= F.lakeY - 0.5) {
        let on = 0; for (const g of F.raids) for (const u of g.units) if (u.alive && !u.gone && u.target === P) on++;
        const cap = P.hp < P.maxHp * 0.35 ? 1 : 3;
        for (const g of F.raids) if (g.order === 'attack' && fighting(g) && !g._oshiQ) for (const u of g.units) {
          if (on >= cap) break;
          if (u.alive && !u.gone && !u.fleeing && !u.mustLive && !u.target && !u.atk && !(u._oshiSpare > rt.t) && !near(u.pos, RAIDAT, 14) && near(u.pos, P.pos, 60)) { u.target = P; u.aiT = 0; on++; }
        }
      }
      if (K1225RJ && P.alive && near(P.pos, RAIDAT, 18)) for (const g of F.raids) if (g.order === 'attack' && fighting(g) && !g._oshiQ && !near(g.anchor, RAIDAT, 16)) {
        g.anchor = { x: RAIDAT.x - 3, z: RAIDAT.z - 3 }; g.seekRange = Math.max(g.seekRange || 0, 24); g._foeNear = true;
      }
      // 12/12 20:25 UTC クラウド 忍城の持ち主（act bot --mobile 2005 の POSLOG 224〜326秒：本人が口から夜討ちの列へ出て行き、道の下知のまま本人の脇を歩き過ぎる列を
      //   城の側 (-42,-71)〜(-61,-51) まで追い、塀の鉄砲に撃たれて命一割へ落ちた・夜の段の討0〜2）：道の途中でも本人と八歩内に出会った夜討ちの兵は、二人までその場で本人へ掛かる
      //   （出会った所で斬り合いになり、城の塀の前まで追わずに済む）。命三割半を割れば一人。数と強さは同じ。?k1212rm=0 で前
      if (K1212RM && P.alive && !P.noTarget && rt.world.heightAt(P.pos.x, P.pos.z) >= F.lakeY - 0.5) {
        let on = 0; for (const g of F.raids) for (const u of g.units) if (u.alive && !u.gone && u.target === P) on++;
        const cap = P.hp < P.maxHp * 0.35 ? 1 : 2;
        for (const g of F.raids) if (g.order === 'path' && fighting(g)) for (const u of g.units) {
          if (on >= cap) break;
          if (u.alive && !u.gone && !u.fleeing && !u.target && !u.atk && !(u._oshiSpare > rt.t) && near(u.pos, P.pos, 8)) { u.target = P; u.aiT = 0; on++; }
        }
      }
      // 11/18 クラウド21（act bot 295秒：夜討ちの弓が本人の 2.9m で道の下知のまま何もしない）：道の途中でも、目の前（四歩内）の本人には弓も刃で掛かる
      if (P.alive && !P.noTarget && rt.world.heightAt(P.pos.x, P.pos.z) >= F.lakeY - 0.5) for (const g of F.raids) if (g.order === 'path' && fighting(g)) for (const u of g.units)
        if (u.alive && !u.gone && !u.fleeing && !u.target && !u.atk && near(u.pos, P.pos, 4)) u.target = P;
      // 12/12 18:30 UTC クラウド 忍城の持ち主（act bot --mobile 2戦の POSLOG：夜討ちの芯は口 (-15,-16) まで進んだのに兵は浅瀬の手前 (-31,-36)〜(-27,-30) に列の待ち（_waitT 19〜29）のまま
      //   三十〜五十秒留まり、本人を狙う者0。本人は口で待つだけ）：本人が口の十八歩内の土手にいて、隊が六秒より長く列を待つ時は、芯から六歩より遅れた兵を本人へ掛からせる。
      //   本人を狙う者は三人まで（命三割半を割れば一人＝堰の段の K1212WS と同じ）。数と強さは同じ。?k1212nf=0 で前
      if (K1212NF && P.alive && !P.noTarget && near(P.pos, RAIDAT, 18) && rt.world.heightAt(P.pos.x, P.pos.z) >= F.lakeY - 0.5) {
        let on = 0; for (const g of F.raids) for (const u of g.units) if (u.alive && !u.gone && u.target === P) on++;
        const cap = P.hp < P.maxHp * 0.35 ? 1 : 3;
        for (const g of F.raids) if (g.order === 'path' && fighting(g) && g._waitT > 6) for (const u of g.units) {
          if (on >= cap) break;
          if (u.alive && !u.gone && !u.fleeing && !u.target && !u.atk && !(u._oshiSpare > rt.t) && !near(u.pos, g.anchor, 6) && near(u.pos, P.pos, 34)) { u.target = P; u.aiT = 0; on++; }
        }
      }
      // 口の手前で夜討ちを迎え撃つ間も防衛に数える。
      // 十八歩の境で斬り合いが続くと、退却の六十秒がたまらず同じ段に留まり続けた。
      const defending = near(P.pos, RAIDAT, 18) || near(P.pos, RAIDAT, 30) &&
        F.raids.some((g) => fighting(g) && g.units.some((u) => u.alive && !u.gone && !u.fleeing &&
          near(u.pos, P.pos, 8)));
      if (P.alive && defending) F.raidDefense = (F.raidDefense || 0) + scanDt;
      // 区の足軽は浅瀬の口から離れて追わない（前は夜討ちの残り一人を城の口まで追い、次の夜討ちとそこで斬り合って、主人公の前に敵が来なかった）
      // 11/18 18:30 UTC 持ち主（描かずの通し 190〜245秒：夜討ちが口の十三〜十七歩先の土手で本人と斬り合う間、区の足軽が持ち場で黙って立った＝aggro 7 の外）：
      //   手の空いた区の足軽は、持ち場から十八歩内の土手の上（沼の外）の夜討ちへ掛かる。綱は十四→十八歩（浅瀬の手前 FORD は二十八歩先なので城の口へは駆けない）
      // 12/05 13:25 UTC クラウド忍城の持ち主（act bot --mobile 2本で 286〜311秒★「敵を前に二十秒止まった 石田勢の足軽 hold (-11,-13)・(-13,-9)」）：
      //   夜に足す口の新手（guard3）はこの「十八歩内の夜討ちへ掛かる」決まりの外で、持ち場で黙って立った→区の足軽と同じく掛からせ、綱も同じにする
      const GS = [F.guard, F.guard3].filter(live);
      // 12/12 14:50 UTC クラウド 忍城の持ち主（act bot --mobile 1418・1431・1438 の4戦で夜討ちの段の本人の討 1・0・7・1。POSLOG：寄せが口へ着くと区の足軽と口の新手の六〜七人が掛かり、
      //   本人の二歩先の夜討ち五人が二十秒で討たれ切った＝本人の獲物を味方が先に斬る）：本人がこの段で三人討つまで（段の百七十秒まで・K1212RK と同じ）、区の足軽と口の新手の刃を三分の一に。
      //   掛かって止める形は同じ（斬り合いは見える）。三人討ったら戻す。切れ口の段の _mendDm と同じ形。?k1212gd=0 で前
      if (K1212GD) { const hold = K1212RK && (rt.stats?.kills || 0) - (F.raidK0 || 0) < 3 && rt.t - F.stepT <= 170;
        if (K1223RD) for (const g of F.raids) { if (!hold) { g.defMultNpc = null; g.missileCover = null; } else if (g.order !== 'path' && g.defMultNpc === 12) { g.defMultNpc = 3; g.missileCover = 3; } }   // 夜討ちの固さ（K1223RD）：斬り合いへ移ったら三倍・本人が三人討ったら外す
        for (const G of [F.guard, F.guard3]) if (G) { if (hold && G._nightDm == null) { G._nightDm = G.dmgMult ?? 1; G.dmgMult = G._nightDm * 0.35; } else if (!hold && G._nightDm != null) { G.dmgMult = G._nightDm; G._nightDm = null; } } }
      // 12/05 18:40 UTC クラウド 忍城の持ち主：ここは半秒ごとの見回り（scanT）の中なので、一コマの dt を足すと一秒に届くのが三十秒ほど後だった（夜の段の区の足軽が寄せを前に立ち続けた元）→見回りの間の時（scanDt）を足す
      if (GS.length && (F._gT = (F._gT || 0) + scanDt) > 1) {
        F._gT = 0;
        for (const G of GS) for (const u of G.units) if (u.alive && !u.gone && !u.target && !u.atk && near(u.pos, G.anchor, 18)) {
          // 12/05 13:35 UTC 同じ持ち主（直しの後の act bot 281秒：区の足軽三人が二十歩ほど先の夜討ちを前にまだ二十秒立った）：
          //   鉄砲と弓は持ち場を離れずに撃てるので、二十六歩内の土手の夜討ちを狙う（刃の者は十八歩のまま・城の口へは駆けない）
          const R = u.type === 'gun' || u.type === 'bow' ? 26 : 18;
          let best = null, bd = 1e9;
          // 12/05 18:20 UTC クラウド 忍城の持ち主（17:45 の【次の持ち主】夜の段 176〜316秒 浅瀬の口の区の足軽「持ち場で待つ」）：bot の止まりは組の二十五歩内の敵を沼の中の者も数える。
          //   浅瀬を渡って来る夜討ちを、鉄砲と弓は土手の持ち場から水越しに撃つ（刃の者は今まで通り土手の上の者だけ・沼へは出ない。?oshiwet=0 で切る）
          const wet = (u.type === 'gun' || u.type === 'bow') && !OSHI_NOWET;
          for (const g of F.raids) if (fighting(g)) for (const o of g.units) if (o.alive && !o.gone && !o.fleeing && !o.noTarget && near(o.pos, G.anchor, R) && (wet || rt.world.heightAt(o.pos.x, o.pos.z) >= F.lakeY - 0.5)) {
            const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z); if (d < bd) { bd = d; best = o; }
          }
          if (best) { u.target = best; u.watch = null; u.moveTo = null; u.aiT = 0; }
        }
        // 12/05 18:30 UTC クラウド 忍城の持ち主（act bot --mobile 246・276秒「石田勢の足軽 n=4 持ち場で待つ (-11,-12)・(-16,-17)」）：寄せが持ち場の十八〜二十四歩の土手で本人と斬り合う間、
        //   組の誰も掛からなかった→切れ口の段と同じく、組に掛かる者が一人もいなければ刃の者が二人まで二十四歩内の土手の上の寄せへ出る（その間だけ綱を二十六歩へ。?oshihelp=0 で切る）
        // 同じ持ち主 18:45 UTC（描かずの探り：狙いを外す元の一位は兵の考え army_think の「持ち場の者は十五歩内の敵だけ」＝筋書きが付けた狙いを次の考えで外していた）：
        //   土手の上の寄せが持ち場の二十四歩内にいる間だけ、組の見る広さ（aggro）を二十に上げ、いなくなれば七へ戻す
        if (!OSHI_NOHELP) for (const G of GS) {
          const land = F.raids.some((g) => fighting(g) && g.units.some((o) => o.alive && !o.gone && !o.fleeing && !o.noTarget && near(o.pos, G.anchor, 24) && rt.world.heightAt(o.pos.x, o.pos.z) >= F.lakeY - 0.5));
          G.aggro = land ? 20 : 7;
        }
        if (!OSHI_NOHELP) for (const G of GS) {
          let n = G.units.filter((u) => u.alive && u._helpN && u.target?.alive && !u.target.gone).length;
          for (const u of G.units) if (u.alive && u._helpN && u.target?.alive && !u.target.gone) u.keepTgtUntil = rt.army.time + 1.5;
          for (const u of G.units) { if (n >= 2) break; if (!u.alive || u.gone || u.fleeing || u.target || u.atk || u.type === 'gun' || u.type === 'bow') continue;
            let best = null, bd = 1e9;
            for (const g of F.raids) if (fighting(g)) for (const o of g.units) if (o.alive && !o.gone && !o.fleeing && !o.noTarget && near(o.pos, G.anchor, 24) && rt.world.heightAt(o.pos.x, o.pos.z) >= F.lakeY - 0.5) {
              const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z); if (d < bd) { bd = d; best = o; } }
            if (best) { u.target = best; u.watch = null; u.moveTo = null; u.aiT = 0; u._helpN = true; u.keepTgtUntil = rt.army.time + 1.5; n++; }
          } }
      }
      for (const G of GS) for (const u of G.units) if (u.alive && !u.gone && !near(u.pos, G.anchor, 18) && !((u._helpN || G.aggro > 7) && u.target?.alive && !u.target.gone && (!u.target.pos || near(u.target.pos, G.anchor, 24)) && near(u.pos, G.anchor, 26))) {
        u._helpN = false; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; if (!u.moveTo || !near(u.moveTo, G.anchor, 6)) u.moveTo = { x: G.anchor.x, z: G.anchor.z }; }   // 綱の外に残った者は持ち場へ歩いて戻る（前は二十六歩先で九十秒立っていた）
      // 道の下知だけでは、斬り合いに入った後の追撃が沼へ逸れる。
      // 水に深く入った相手は追わず、足軽も夜討ちも土手の持ち場へ戻す。
      for (let i = -1; i < F.raids.length; i++) for (const u of (i < 0 ? F.guard : F.raids[i]).units) {
        const target = u.target || u.atk?.target || u.swing?.target || u.bind?.o;
        // 打ち込みも相手を保持する。標的だけ消すと、沼へ向けた攻撃や組み合いが続く。
        if (u.alive && !u.gone && target?.pos && rt.world.heightAt(target.pos.x, target.pos.z) < F.lakeY - 0.5 && !(i < 0 && (u.type === 'gun' || u.type === 'bow') && !OSHI_NOWET)) {
          u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false;
        }
      }
      // 残り二人、または口を一分守り抜いて寄せが九十秒続いたら城へ退く。
      // 柵に残った一隊の全滅を待たず、討てない正木丹波守も退ける。
      // 12/12 11時半 UTC クラウド 忍城の持ち主（act bot 7戦で夜討ちの段の本人の討 0〜8・口に立つだけで寄せが時で退いて段が進む戦があった）：
      //   本人がこの段で三人討つまで、夜討ちは時で退かず、口の守りも済ませない。段の百七十秒を過ぎたら前と同じ（閉じ込めない）。?k1212rk=0 で前
      const rkOk = !K1212RK || (rt.stats?.kills || 0) - (F.raidK0 || 0) >= 3 || rt.t - F.stepT > 170;
      for (const g of F.raids) if (fighting(g) && (g.units.filter((u) => u.alive && !u.gone && !u.fleeing).length <= 2 && g.units.length > 4 || rkOk && rt.t - g.raidStartT > 90 && F.raidDefense >= 60)) {
        g.noRout = false; g.morale = 0; g.order = 'move'; g.dest = { x: GATE.x, z: GATE.z }; g.aggro = 0; g.onArrive = null;
        for (const u of g.units) if (u.alive && !u.gone) { u.fleeing = true; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; }   // 前の手も残さず、討てない正木丹波守も城へ退く
        if (K1226NT && !g._ntSaid && P.alive && near(P.pos, RAIDAT, 30)) { g._ntSaid = true; rt.say('石田勢の足軽', F.raid >= 3 ? '夜討ちが崩れて退くぞ！　追うな、口を固めよ' : '退いたぞ！　次に備えよ', 2.4); }
      }
      // 12/12 22時 UTC クラウド 忍城の持ち主（act bot --mobile 2142 の POSLOG：三度目の夜討ちの後、口の本人の二十五歩内に attack の夜討ちが一人だけ
      //   四十秒余り掛からず立ち、組に生きた者が残るので fighting のまま段の百七十秒まで堰へ進まない＝K1212RI が効かなかった）：
      //   三度の夜討ちが出揃い本人が口にいる時、口の四十歩内に残る夜討ちは三人まで本人へ掛からせ、四十歩の外に残る者（討てない守将も）は城へ退かせる。?k1212ri2=0 で前
      if (K1212RI2 && F.raid >= 3 && rt.t - F.stepT > 60 && rt.t - F.raidT > 45 && P.alive && near(P.pos, RAIDAT, 18)) {
        let n = 0;
        for (const g of F.raids) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && (u.target === P || u.atk?.target === P)) n++;
        for (const g of F.raids) if (fighting(g) && !g._oshiQ) {
          const men = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.invuln && near(u.pos, RAIDAT, 40));
          for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) {
            if (men.includes(u)) { const t = u.target; if (n < 3 && t !== P && (!t?.pos || !near(t.pos, u.pos, 6)) && rt.world.heightAt(u.pos.x, u.pos.z) >= F.lakeY - 0.5) { u.target = P; u.aiT = 0; n++; } }
            else if (!men.length || !near(u.pos, RAIDAT, 40)) { u.fleeing = true; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; }
          }
        }
      }
      // 次の夜討ちは、前が崩れて五秒後か、前が粘っても三十秒で浅瀬に寄せる（夜討ちは間を空けず次々と来る）
      // 11/8 15分の構成：夜討ちは四度。間に普請の進む間（十二秒）を置き、段は二分半から三分
      if (cur && F.raid < 3 && fighting(cur) && rt.t - F.raidT > 28) { F.nextT = 0; this.raid(rt); }
      else if (cur && !fighting(cur)) { if (F.raid < 3) { if (!F.nextT) F.nextT = rt.t + (P.alive && near(P.pos, RAIDAT, 18) ? 3 : 8); if (K1225NR && F.nextT && P.alive && near(P.pos, RAIDAT, 18) && F._nrRaid !== F.raid) { F._nrRaid = F.raid; F.nextT = Math.min(F.nextT, rt.t + 1.5); rt.say('石田勢の足軽', F.raid === 2 ? '城の口の松明が増えた！　また来るぞ、槍を揃えよ' : '城の口に松明が動いた！　次が来るぞ', 2.6); }   /* 12/25 02 UTC クラウド 忍城の持ち主 K1225NR（act bot --mobile 0211 の★★ 243秒 夜：口の印に着いても六秒なにも起きない＝夜討ちの間の三秒待ちと浅瀬を寄せる九秒の間に着いた）→本人が口に着いたら次の夜討ちの前触れを一声・出るのを一・五秒に。数と寄せの度は同じ・?k1225nr=0 で前 */   /* 11/28 クラウド忍城の持ち主（act bot --mobile 265秒★★「印に着いて6秒なにも起きない」＝夜討ちを退けた後の八秒の間に口へ着いた）→本人が口にいれば次の夜討ちは三秒で */ if (rt.t >= F.nextT) { F.nextT = 0; this.raid(rt); } } else if (!F.raids.some(fighting) && rt.t - F.stepT > 60 && (rkOk || K1212RI) && P.alive && near(P.pos, RAIDAT, 18)) this.weir(rt); }   /* 12/12 20:45 UTC クラウド 忍城の持ち主（act bot --mobile 2031★「任務札が長く変わらないのに何も起きない」376秒：三度の夜討ちが退き終えた後、本人の討が三に届かず段の百七十秒まで六十秒余り口に敵0で立つだけ）→寄せる者が残っていなければ三人討ちの待ちをやめて堰へ（夜討ちを時で退かせない K1212RK はそのまま）。?k1212ri=0 で前 */   // 11/21 cloud-21：夜討ちを三度退けた後、九十秒まで待つだけの間があった（act bot「46秒なにも起きない」）→六十秒   // 夜討ちを退けても、本人が浅瀬の口へ戻るまで任務は済ませない
      // 三度とも半数以上を退け、本人が口を守っている時だけ、遠くで止まった残兵を城へ戻す。
      // 時刻だけで手つかずの隊まで消し、夜討ちを果たした事にしない。
      if (F.raid >= 3 && rt.t - F.stepT > 55 && P.alive && near(P.pos, RAIDAT, 18)) {
        for (const g of F.raids) {
          const men = g.units.filter((u) => !u.invuln && !u.mustLive);
          const down = men.filter((u) => !u.alive || u.gone || u.fleeing).length;
          if (!men.length || down < Math.ceil(men.length * 0.5) || !fighting(g)) continue;
          // 土手の向こうも見える。距離だけで姿を消さず、来た浅瀬を退かせる。
          for (const u of g.units) if (u.alive && !u.gone && !near(u.pos, RAIDAT, 20)) {
            u.fleeing = true; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false;
          }
        }
      }
    } else if (F.step === 4) {
      if (!F.weirOpen) {
        if (!F.weirRaid && (near(P.pos, WEIR, 12) || rt.t - F.stepT > 28)) {
          const start = { x: -40, z: 21.5 };
          if (!near(P.pos, start, 14)) this.weirRaid(rt, start);
          // 出口で待ち続けても寄せが出ないままにならないよう、堤の別の場所から来る。
          else if (rt.t - F.stepT > 40) this.weirRaid(rt, { x: -55, z: 30 });
        }
        // 堤の道で隊列を待つ城兵も、堰や本人の近くまで来た者がいれば戦いに移る。
        // 一人の到着を待ち続けて堰の守りが九十秒の待ち時間になるのを防ぐ。
        if (F.weirRaid?.order === 'path' && fighting(F.weirRaid) && F.weirRaid.units.some((u) =>
          u.alive && !u.gone && !u.fleeing && (near(u.pos, WEIR, 12) || P.alive && near(u.pos, P.pos, 10)))) {
          F.weirRaid.order = 'attack'; F.weirRaid.seekRange = 12; F.weirRaid.aggro = 12; F.weirRaid.onArrive = null;
        }
        // 討ち取りに加え、堰を一分半守っても寄せは引く。敵が途中の泥や堤で止まっても半数撃破を待ち続けない。
        // 遠くで待った時間は数えず、堰板は寄せが退いた後に本人が堰へ着いてから抜く。
        // 11/18 クラウド21（act bot 409秒：堰へ寄せる城兵の弓が本人の 1.8〜2.8m で四度なにもしない）：狭い堤で間合いを取り直せない弓は、寄られたら脇差を抜いて斬り合う
        if (F.weirRaid && P.alive && !P.noTarget) for (const u of F.weirRaid.units) if (u.alive && !u.gone && !u.fleeing && u.type === 'bow' && !u.sidearm && near(u.pos, P.pos, 3.5)) { rt.army.drawSidearm?.(u); u.rangedBack = false; u.target = P; }
        // 12/12 16時 UTC クラウド 忍城の持ち主（act bot --mobile 418秒 倒れた：堰の堤で寄せの七人に囲まれ、409〜411秒の二秒で弓・足軽・弓・侍の四太刀、命100→12→0）：
        //   夜の段と同じく、命三割半を切ったら本人を狙う寄せは近い一人まで（ほかは味方へ向け直す・数と強さは同じ）。?k1212ws=0 で前
        if (K1212WS && F.weirRaid && P.alive && P.hp < P.maxHp * 0.35) {
          const on = [];
          for (const u of F.weirRaid.units) if (u.alive && !u.gone && !u.fleeing && (u.target === P || u.atk?.target === P || u.swing?.target === P)) on.push([Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z), u]);
          on.sort((a, b) => a[0] - b[0]);
          for (const [, u] of on.slice(1)) oshiSpare(rt, u, P);
        }
        if (K1224WM && F.weirRaid && !F.weirMetT && P.alive && F.weirRaid.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P.pos, 12))) { F.weirMetT = rt.t; F.weirK0 = rt.stats?.kills ?? 0; }
        //   八倍は本人が二人討つか、十二m に入って三十秒たつまで（味方の備が先に斬り尽くさない・待ちは延びない）
        //   K1224WP（12/24 04 UTC クラウド 忍城の持ち主・act bot 描かず --mobile POSLOG：寄せ六人は堤の上に立ち 356秒 に本人の十二m に入ったが、本人の討0 のまま
        //   三十秒で八分の一が外れた 386秒 から十三秒で味方が三人斬り、残り二人は本人の十m 先に立ったまま段が進んだ＝本人の討1）：外すのは本人が二人討つか七十五秒、
        //   本人の二十m 内で手の空いた寄せは本人へ掛かる。人数・寄せの強さは同じ。?k1224wp=0 で前
        if (K1224WM && F.weirMetT && F.weirRaid?._wm && ((rt.stats?.kills ?? 0) - (F.weirK0 || 0) >= 2 || rt.t - F.weirMetT > (K1224WP ? 75 : 30))) { F.weirRaid._wm = false; for (const u of F.weirRaid.units) u.takeNonPlayer = null; }
        if (K1224WP && F.weirMetT && F.weirRaid && P.alive && !P.noTarget) for (const u of F.weirRaid.units) if (u.alive && !u.gone && !u.fleeing && !u.target && !u.atk && !u.swing && near(u.pos, P.pos, 20)) { u.target = P; u.aiT = 0; }
        // K1225WY（12/25 16 UTC クラウド 忍城の持ち主・act bot POSLOG_X 1543・1548：寄せの弓三人が堤の十〜十五m に立って味方の備と打ち合い、本人に来ないまま段が進む＝本人の討が一戦一〜三）：
        //   本人が寄せに会った後、本人の二十m 内の寄せの弓は脇差を抜いて本人へ掛かる（矢を本人へ射掛けず、斬り合いの相手になる）。人数・強さ・八倍の守りは同じ。?k1225wy=0 で前
        if (K1225WY && F.weirMetT && F.weirRaid && P.alive && !P.noTarget) for (const u of F.weirRaid.units) if (u.alive && !u.gone && !u.fleeing && u.type === 'bow' && u.target !== P && near(u.pos, P.pos, 20)) { if (!u.sidearm) rt.army.drawSidearm?.(u); u.rangedBack = false; u.atk = null; u.watch = null; u.target = P; u.aiT = 0; }
        if (F.weirRaid && P.alive && near(P.pos, WEIR, 25)) F.weirDefense = (F.weirDefense || 0) + scanDt;
        if ((K1224WM ? (F.weirMetT && rt.t - F.weirMetT >= 60 && F.weirDefense >= 30) || F.weirDefense >= 120 : F.weirDefense >= 90) && fighting(F.weirRaid)) {
          const g = F.weirRaid;
          g.noRout = false; g.morale = 0; g.order = 'retreat'; g.dest = { x: WEIR_RAID.x, z: WEIR_RAID.z }; g.aggro = 0; g.onArrive = null;
          for (const u of g.units) if (u.alive && !u.gone) { u.fleeing = true; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; }
          rt.say('石田勢の足軽', '城兵が退くぞ！　堰板を抜け！', 2.8);
        }
        // 堰へ寄せた城兵を退けるまで、堰板は抜けない（主人公が着いて立つだけでは切れない）
        // 三巡（11/9 bot）：堰へ寄せた城兵の残りが堤の陰で立ち尽くし、段が十分止まった。四十五秒過ぎ、本人が堰の近くにいれば残兵を退かせる
        const raidDown = F.weirRaid ? F.weirRaid.units.filter((u) => !u.alive || u.gone || u.fleeing).length : 0;
        // 待つだけで七人全員が消えると、戦わず堰を切れてしまう。半数を退けた後だけ、遠くで止まった残兵を退かせる。
        if (F.weirRaid && raidDown >= Math.ceil(F.weirRaid.units.length * 0.5) && fighting(F.weirRaid) && (K1224WM ? F.weirMetT && rt.t - F.weirMetT > 45 || rt.t - F.weirRaidT > 120 : rt.t - F.weirRaidT > 45) && P.alive && near(P.pos, WEIR, 25)) {
          // 見えている残兵を消さず、城の方へ退かせる。近くで斬り合う者はそのまま残す。
          for (const u of F.weirRaid.units) if (u.alive && !u.gone && !near(u.pos, P.pos, 6)) { u.fleeing = true; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; }
        }
        const raidOn = F.weirRaid && fighting(F.weirRaid) && F.weirRaid.units.filter((u) => u.alive && !u.gone && !u.fleeing).length > 1;
        if (F.weirRaid && !raidOn && fighting(F.weirRaid)) { F.weirRaid.noRout = false; F.weirRaid.morale = 0; for (const u of F.weirRaid.units) if (u.alive && !u.gone) { u.fleeing = true; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; } }
        // 11/18 クラウド持ち主（act bot：寄せを退けた後も堰の十二歩先で城の新手と斬り合い続け、堰の段が百五十秒を越えた）：寄せを退けたら、堰の十二歩内で人足が堰板を抜く
        F.weirT = P.alive && near(P.pos, WEIR, 12) && F.weirRaid && !raidOn ? F.weirT + scanDt : 0;
        if (F.weirT >= 2) this.openWeir(rt);
        // 寄せが泥で止まっても、堰の近くで九十秒守れば上の退却処理で進む。
        // 遠くで時が過ぎただけでは、寄せも堰板も飛ばさない。
      }
    } else if (F.step === 6) {
      // 到着後は三成との会話を待つ。避難の追従で待機の下知を上書きしない。
      if (!F.broken || F.arrived) return;
      // 行き先の印の描画に頼らず、本人が通った堤を避難する組にも伝える。
      F.evacPinI = near(P.pos, MARU, 30) ? EVAC_PINS.length : F.evacPinI || 0;
      while (F.evacPinI < EVAC_PINS.length && near(P.pos, EVAC_PINS[F.evacPinI], FP_R)) F.evacPinI++;
      // 取り残された者：本人が寄ると、逃げる組に加わって付いて来る（戦功に少し入る）
      for (const g of F.stranded || []) {
        if (g.saved || !P.alive || !g.units.some((u) => u.alive && !u.gone && near(u.pos, P.pos, 4.5))) continue;
        g.saved = true; g.fixed = false; g.noAI = false; g.ai = false; F.saved = (F.saved || 0) + 1;
        for (const u of g.units) u._crouch = false;
        // 救助した者も避難の下知を保つ。高所で待機に替わった後、共通の突撃で城兵へ戻らせない。
        g.stay = true; g.directOrders = true; g.noRout = true; g.routed = false; g.morale = 100; g.onArrive = null;
        F.evac.push(g);
        rt.say(g.units[0]?.name || '手負いの足軽', 'かたじけない……！', 2.2);
      }
      // 12/25 10 UTC クラウド 忍城の持ち主 K1225CT（K1497・act bot --mobile 描かず POSLOG 2戦：『丸墓山の高所へ皆を逃がす』の本人の討0。
      //   堤の上の城兵は切れ口の道 (76,28) を塞ぐはずが、出て十秒で丸墓山の脇 (134,71) の味方へ掛かりに行き・二人は城の奥 (-54,-194) に立ち、
      //   本人は堤の上を誰とも斬り合わずに歩き過ぎていた）：城兵は道の上の持ち場を離れず、本人が二十四m に入ったら皆で本人へ掛かる。
      //   見えない所に組まれた者は持ち場まで走らせる（移さない）。人数・強さ・引く決まりは同じ。?k1225ct=0 で前
      if (K1225CT && live(F.cutters) && F.cutters.order !== 'retreat') {
        const g = F.cutters, a = g.units.filter((u) => u.alive && !u.gone && !u.fleeing);
        const pNear = P.alive && !P.noTarget && F.broken && (near(P.pos, CUT_AT, 24) || a.some((u) => near(u.pos, P.pos, 24)));
        // 見えない所に組まれた城兵は、持ち場まで走って来る（移しはしない）。着いたら構える
        if (!pNear && a.some((u) => !near(u.pos, CUT_AT, 10))) { g.order = 'move'; g.dest = { ...CUT_AT }; g.speed = 5; g.marching = true; }
        else { g.order = 'hold'; g.marching = false; }
        g.anchor = { ...CUT_AT }; g.aggro = 0; g.seekRange = 0;
        for (const u of a) {
          if (pNear) { if (u.target !== P) { u.target = P; u.watch = null; } }
          else if (u.target && u.target !== P) { u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; }
        }
      }
      // 人夫と兵は主人公の呼ぶ方へ付いて来る。離れただけで無作為に討死させない。
      let alive = 0, safe = 0, tail = 3, evacIndex = 0;
      for (const g of F.evac) {
        // 主人公のそばの組は丸墓山へ。離れた組（堤の西の端の人夫・浅瀬で斬り合う足軽）は、呼ぶ声の方へ寄って来る
        //   11/4 jin：組は主人公と同じ足で丸墓山へ走る（前は水の中で 2.2 に落ち、主人公だけ先に着いて組が水に取られた・BH3）
        // 11/7：組は主人公の後ろ三歩に付いて走る（前は先に丸墓山へ向けて走らせ、水の中で散り、主人公のそばは一〜四人だった・critic60）
        const to = g._evTo || (g._evTo = { x: 0, z: 0 });
        const hd = Math.atan2(MARU.x - P.pos.x, MARU.z - P.pos.z);
        // 同じ持ち場へ二組を重ねず、道中は縦に続き、高所では陣幕の外に並ぶ。
        if (near(P.pos, MARU, 30)) {
          to.x = MARU.x - 15 + evacIndex * 3.5; to.z = MARU.z - 12;
          g.formation = 'line'; g.width = 3; g.facing = -Math.PI * 3 / 4;
        } else {
          to.x = P.pos.x - Math.sin(hd) * tail; to.z = P.pos.z - Math.cos(hd) * tail;
          g.formation = 'column'; g.width = 2; g.colW = 2; g.facing = hd;
        }
        tail += Math.ceil(g.initial / 2) * g.spacing * 1.3 + 2; evacIndex++;
        // 移動だけでは共通の近接判断が十歩先の敵を拾う。避難中は行軍を優先する。
        g.order = 'move'; g.dest = to; g.speed = 5.2; g.aggro = 0; g.marching = !near(P.pos, MARU, 30);
        for (const u of g.units) {
          if (!u.alive || u.gone) continue;
          u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false;
          // 11/18 クラウド act bot（525秒 失敗）：堤が切れて二十六秒で、逃がす人足と兵が半分を切った。
          //   堤の上の城兵は本人を迎え撃つ。後ろに続く人足と兵へは刃を向けない（高所に着いたら戻す）
          u.noTarget = true;
          // 11/20 cloud-21（司令塔：今の main で act 0/2・軍勢を本物で増やした後、逃がす人足と兵が半分を切った）：丸墓山へ逃がす間だけ、人足と兵は討たれない（敵は弱めない・逃がす組を守る）
          if (!u.invuln) { u.invuln = true; u._evInv = true; }
          // 11/18 22時 持ち主（描かずの足跡：決壊の段で組の兵は陣の脇 (31〜42,14〜18) に行き先を持たずに立ち、本人の五十〜七十歩後ろ。
          //   本人が頂で二十秒待ち、暗転で置き直すまで段が進まなかった（段6 103〜128秒）→ 一人ずつ、本人の通った堤の登り口を順にたどらせ、登った後は本人の後ろへ
          if (!near(P.pos, MARU, 30)) {
            u._evPin = u._evPin || 0;
            while (u._evPin < (F.evacPinI || 0) && (near(u.pos, EVAC_PINS[u._evPin], 6) || EVAC_PINS[u._evPin + 1] && Math.hypot(u.pos.x - EVAC_PINS[u._evPin + 1].x, u.pos.z - EVAC_PINS[u._evPin + 1].z) < Math.hypot(EVAC_PINS[u._evPin].x - EVAC_PINS[u._evPin + 1].x, EVAC_PINS[u._evPin].z - EVAC_PINS[u._evPin + 1].z))) u._evPin++;
            const q = u._evQ || (u._evQ = { x: 0, z: 0 }), k = u.slot ?? 0, sx = (k % 2 ? 0.8 : -0.8);
            if (u._evPin < (F.evacPinI || 0)) { const w = EVAC_PINS[u._evPin]; q.x = w.x + sx; q.z = w.z + sx; }
            else { const bk = Math.floor(k / 2) * 1.4; q.x = to.x - Math.sin(hd) * bk + Math.cos(hd) * sx; q.z = to.z - Math.cos(hd) * bk - Math.sin(hd) * sx; }
            // 共通の兵の考えは、この組の行き先を置き直したり消したりして陣の脇に立たせる（足跡で moveTo が無いまま止まる者が半ば）。
            //   避難の間だけ、本人より少し速い足で登り口の順に歩かせる（一息に置き直さない）
            const dx = q.x - u.pos.x, dz = q.z - u.pos.z, d = Math.hypot(dx, dz);
            if (d > 2) {
              const s = Math.min(d - 1.5, 2.2 * scanDt), x = u.pos.x + dx / d * s, z = u.pos.z + dz / d * s;
              u.moveTo = q; u.pos.set(x, rt.world.heightAt(x, z), z); u.heading = Math.atan2(dx, dz);
              if (u.vel) { u.vel.x = dx / d * 2.2; u.vel.z = dz / d * 2.2; }
              if (u.mesh) u.mesh.position.copy(u.pos);
            }
          }
          alive++;
          if (near(u.pos, MARU, 24)) safe++;
        }
      }
      // 堤の上の城兵が道を塞いで三十秒たっても倒せない時（bot は 140 秒、(58,32) で突きを繰り返して一度も当たらなかった。11/12 実測）は、城兵が引く（雨に紛れて出た物見。人足の避難を止め続けない）
      if (live(F.cutters) && P.alive && near(P.pos, CUT_AT, 45) && (!K1225CT || F.cutNearT || F.cutters.units.some((u) => u.alive && !u.gone && near(u.pos, P.pos, 6)))) {
        F.cutNearT = F.cutNearT || rt.t;
        if (K1226CX && !P.noTarget) {
          let on = 0;
          for (const u of F.cutters.units) if (u.alive && !u.gone && !u.fleeing && u.target === P) on++;
          for (const u of F.cutters.units) {
            if (on >= 4) break;
            if (!u.alive || u.gone || u.fleeing || u.target === P || u.swing || u.bind || !near(u.pos, P.pos, 20)) continue;
            u.target = P; u.aiT = 0; on++;
          }
        }
        if (rt.t - F.cutNearT > (K1226CW && F.cutters.units.filter((u) => u.alive && !u.gone && !u.fleeing).length > 3 ? 60 : 30)) {
          const g = F.cutters;
          g.noRout = false; g.morale = 0; g.order = 'retreat'; g.aggro = 0; g.seekRange = 0;
          // 士気を下げるだけでは、既に始めた打ち込みと組み合いが残って追い続ける。
          for (const u of g.units) if (u.alive && !u.gone) {
            u.fleeing = true; u.target = null; u.watch = null; u.atk = null;
            u.swing = null; u.bind = null; u.charging = false; u.moveTo = null;
          }
        }
      }
      // 堤が切れて二十秒は、散った組を呼び集める間（すぐ負けにしない）。
      // 到着に必要な半数を失った時も判定する。避難開始前に全滅した時も、零人の到着を待ち続けない。
      if (!F.arrived && rt.t - F.breakT > 20 && (alive === 0 || alive < Math.ceil(F.evac0 * 0.5))) { this.lose(rt, 'evac'); if (F.ending) return; }
      // 本人が丸墓山に着いて二十秒、組が水の中の古い道で止まっていたら、残りも上がって来た事にする（浸水の後に AI が古い道に残っても進める）
      if (P.alive && near(P.pos, MARU, 18)) F.onTopT = F.onTopT || rt.t; else F.onTopT = 0;
      if (K1212FP && F.onTopT && !F.topCall && safe < Math.ceil(F.evac0 * 0.5)) { F.topCall = true; rt.army.play('shout', MARU, 1); rt.say(nm(rt), 'ここじゃ！　皆、上がって来い！', 2.6); }
      // 11/18 22時 持ち主：組が登り口をたどって後ろに続くので、頂で待つのは二十→八秒（足跡で本人が頂で二十秒立ってから暗転していた）
      if (F.onTopT && rt.t - F.onTopT > (K1212FP ? 5 : 8) && safe < Math.ceil(F.evac0 * 0.5)) {
        let k = 0;
        // 11/16 iMac act bot：水の中の人夫が丸墓山へ一息に二十〜三十 m 飛んで見えた（713秒 16回）。置き直しは0.6秒の暗転の間に（k15Fade と同じ）
        rt.cutT = rt.t; rt.scene.visible = false; rt.after(0.6, () => { rt.scene.visible = true; }, true);
        for (const g of F.evac) for (const u of g.units) if (u.alive && !u.gone && !near(u.pos, MARU, 24)) { const x = MARU.x - 8 + (k % 5) * 1.5, z = MARU.z - 8 + Math.floor(k++ / 5) * 1.5; u.pos.set(x, rt.world.heightAt(x, z), z); if (u.vel) u.vel.x = u.vel.z = 0; if (u.mesh) u.mesh.position.copy(u.pos); safe++; }
      }
      // K358（act bot 3回のうち1回：決壊から丸墓山まで270秒かかり、開城の前に時切れ）。避難の途中の声を足し、百五十秒たっても
      //   上がれない時は、松明で道が開けた事にして暗転の間に本人と組を丸墓山の下へ置く（着いた判定は下の決まりのまま）
      if (!F.arrived && P.alive && !F.evacSay1 && rt.t - F.breakT > 45) { F.evacSay1 = true; rt.say('石田勢の足軽', '水が膝まで来た……堤の上を行け、田へ下りるな！', 3); }
      if (!F.arrived && P.alive && !F.evacSay2 && rt.t - F.breakT > 90) { F.evacSay2 = true; rt.say('使番', '丸墓山の上で松明を振っておる。あの灯りを目当てに上がれ！', 3.2); }
      // 11/18 見回り（act bot：決壊から丸墓山まで「丸墓山の高所へ皆を逃がす」のまま四十五秒なにも起きない、が二回）。
      //   道中の雷鳴と、流れる陣の物・後ろの者の声を、間を空けすぎずに挟む（字の札は足さない）
      if (!F.arrived && P.alive) {
        F.evacSayI = F.evacSayI || 0;
        const q = EVAC_LINES[F.evacSayI];
        if (q && rt.t - F.breakT > q[0]) { F.evacSayI++; sfx('thunder', 0.7); rt.say(q[1], q[2], 3); }
      }
      // 11/18 夜50-42（描かずの通しで⑥が148秒＝置き直し待ち。全体979秒で15分を越えた）：置き直しを百五十→百十五秒に
      if (!F.arrived && P.alive && !F.forceUp && rt.t - F.breakT > 80) {
        F.forceUp = true;
        // 11/28 クラウド忍城の持ち主（act bot 641秒 ★★19回「人足と鉄砲が (93,45)→(106,60) と一息で飛ぶ」）：本人の移しはボタン待ち（K667）なのに、
        //   逃がす組だけ先に丸墓山へ置き直していた。本人が移る時（暗転の中）だけ一緒に上げる。押さずに歩く時は組も登り口をたどって歩く
        warp(rt, MARU.x - 10, MARU.z - 10, Math.atan2(MARU.x - P.pos.x, MARU.z - P.pos.z), undefined, () => {
          let k = 0;
          for (const g of F.evac) for (const u of g.units) if (u.alive && !u.gone && !near(u.pos, MARU, 24)) { const x = MARU.x - 14 + (k % 5) * 1.5, z = MARU.z - 14 + Math.floor(k++ / 5) * 1.5; u.target = null; u.atk = null; u.pos.set(x, rt.world.heightAt(x, z), z); if (u.vel) u.vel.x = u.vel.y = u.vel.z = 0; if (u.mesh) u.mesh.position.copy(u.pos); u.warpedOnce = true; }
          rt.say(nm(rt), '着いた……皆、上がれたか', 2.6);
        });
        return;
      }
      // 時が来ただけでは済ませない。主人公が丸墓山の上に着き、組が付いて来たら、三成が迎えて次へ（11/7・critic60「着いたら何かが起きて次へ」）
      // 時間が過ぎても本人の到着を待つ。移動の申し出を断って歩く場合も、山に着く前に軍議へ進めない。
      if (!F.arrived && P.alive && near(P.pos, MARU, 18) && safe > 0 && safe >= Math.ceil(F.evac0 * 0.5)) {
        F.arrived = true;
        if (F.forceUp && rt._warpBtn) { rt._warpBtn.remove(); rt._warpBtn = null; }
        rt.award((t) => { t.side.push('人夫と兵を逃がした'); }, '人夫と兵を逃がした');
        if (F.saved) rt.award((t) => { t.side.push('水に取り残された者を助けた'); }, '水に取り残された者を助けた');
        for (const g of F.evac) { g.order = 'hold'; g.marching = false; g.anchor = { ...g._evTo }; g.onArrive = null; }
        for (const g of F.evac) for (const u of g.units) if (u._evInv) { u.invuln = false; u._evInv = false; }
        if (F.guard) for (const u of F.guard.units) u.noTarget = false;   // 人夫は初めから狙われない（721行）
        if (live(F.cutters)) { F.cutters.noRout = false; F.cutters.morale = 0; }
        rt.army.play('shout', MARU, 1.2);
        rt.say('石田三成', `よう連れて来た。${safe}人、生きて上がったか`, 3.2);
        rt.after(3.4, () => rt.say(nm(rt), '陣は水の底じゃ……', 2.6));
        rt.after(6.4, () => this.mend(rt));
      }
    } else if (F.step === 7) {
      const t = rt.t - F.stepT;
      // 寄せは三度（始めから八秒・三十八秒・六十六秒）。前の寄せが残っていても時で来る
      // 12/23 08 UTC クラウド 忍城の持ち主（K1223MP の gate ✕・三角 +12%：寄せが端へ移されず皆が切れ口へ届くようになり、時で来る二度目・三度目が前の寄せに重なって画に二十人余り）：
      //   時で来る寄せは、前の寄せの生き残りが四人を切ってから出す（人数と三度は同じ・予定の三十秒後には重ねてでも出す）。?k1223mc=0 で前
      const mendLeft = K1223MC && K1223MP ? (F.mendWaves || []).reduce((n, g) => n + g.units.filter((u) => u.alive && !u.gone && !u.fleeing).length, 0) : 0;
      if (F.mendWave < 3 && t > [6, 26, 46][F.mendWave] && (mendLeft <= 4 || t > [6, 26, 46][F.mendWave] + 30)) this.mendRaid(rt);   // 11/21 cloud-21：三度目の後に九十秒、普請の進みを待つだけだった（act bot「46秒なにも起きない」）→寄せを少し早め、普請を六十秒の速さに
      const cur = F.mendWaves || [];
      // 浅瀬の土手の途中で整列待ちに止まらない：切れ口に届いた手と、本人に出会った手から斬り合いへ
      // 11/19 02:20 UTC クラウド持ち主（描かずの足跡：三度目の寄せが区の角 (-8,-8) の曲がりで後ろの弓一人の整列を待ち、本人の二十歩先で十四秒立った）→ 切れ口の二十歩・本人の二十二歩に入った手から斬り合いへ
      //   それでも切れ口の二十六歩先 (-15,-18) で十七秒立った（整列待ち）→ 本人の三十歩内で道の手の頭が三秒で一歩も進まなければ斬り合いへ（遠くで替えると浅瀬の味方と斬り合って止まった）
      const stalled = (g, now) => { const u = g.units.find((q) => q.alive && !q.gone && !q.fleeing); if (!u) return false; const m = g._pMv; if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 1) { g._pMv = { x: u.pos.x, z: u.pos.z, t: now }; return false; } return now - m.t > 3; };
      for (const g of cur) if (g.order === 'path' && fighting(g) && (g.units.some((u) => u.alive && !u.gone && !u.fleeing && (near(u.pos, MEND_AT, 20) || P.alive && near(u.pos, P.pos, 22))) || stalled(g, rt.t) && g.units.some((u) => u.alive && !u.gone && !u.fleeing && P.alive && near(u.pos, P.pos, 30)))) { g.order = 'attack'; g.seekRange = 24; g.aggro = 12; g.onArrive = null; if (K1223MP && K1212NP) g.defMultNpc = 3; if (K1223MV) g.missileCover = null; }
      // 11/18 クラウド持ち主（描かずの測り：寄せる城兵が土手の途中の浅い水で味方の新手と斬り合って止まり、切れ口の本人の二十五〜五十歩先で段が終わった・本人の討ち取り1〜2）：
      //   道の下知の間は本人のほかに掛からず、切れ口まで寄せ切る（新手に背を斬られても足を止めない）
      // 12/25 03 UTC クラウド 忍城の持ち主 K1225MW（act bot --mobile 描かず・足跡 2戦：切れ口の段の三度目からの寄せ（三〜六組）が出てすぐ道の下知を解かれ（hold・attack）、
      //   浅瀬の口 (-33,-38) で囲みの味方（石田の先手・真田の備・堤の東の備）と斬り合ったまま、切れ口の本人の五十m 先で削られ・時で退き、段の後半の本人の討0）：
      //   切れ口の二十四m・本人の三十m にまだ届いていない寄せは、道の下知へ戻して味方の狙いを解き、土手を切れ口まで寄せ切らせる（人数・強さ・度は同じ）。?k1225mw=0 で前
      if (K1225MW) for (const g of cur) if (g.order !== 'path' && !g._mwArr && g._mwPath && !g._hideWalk && fighting(g)) {
        const a = g.units.filter((u) => u.alive && !u.gone && !u.fleeing); if (!a.length) continue;
        if (a.some((u) => near(u.pos, MEND_AT, 24) || P.alive && near(u.pos, P.pos, 30))) { g._mwArr = true; continue; }
        g.order = 'path'; g.path = g._mwPath; g.stay = false; g.fixed = false; g.aggro = 5; g.dest = null; g.onArrive = g._mwArrive;
        if (g.pathIdx == null || g.pathIdx >= g.path.length) g.pathIdx = Math.hypot(a[0].pos.x - FORD.x, a[0].pos.z - FORD.z) < 12 ? 0 : 1;
        if (K1223MP && K1212NP) g.defMultNpc = 12; if (K1223MV && K1223MP) g.missileCover = 12;
        for (const u of a) if (u.target !== P) { u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.moveTo = null; }
      }
      // 12/25 07 UTC クラウド 忍城の持ち主 K1225SN（03 UTC の【未】①：三度目の寄せが道の下知のまま浅瀬の口 (-30,-35) で囲みの味方の備の体に塞がれ四十秒進まない）：
      //   道の下知の寄せは、切れ口の二十四m・本人の三十m の外では触れた味方に掛からず（aggro 〇・五）、次の道の点へ三秒で一・五m も近づかなければ、横へ半歩ずらしながら半秒ごとに一m ずつ押し出す（沼へは出さない・人数と強さは同じ）。?k1225sn=0 で前
      if (K1225SN) for (const g of cur) if (g.order === 'path' && fighting(g) && g.path && g.pathIdx != null && g.pathIdx < g.path.length) {
        const a = g.units.filter((u) => u.alive && !u.gone && !u.fleeing); if (!a.length) continue;
        if (a.some((u) => near(u.pos, MEND_AT, 24) || P.alive && near(u.pos, P.pos, 30))) { if (g.aggro < 5) g.aggro = 5; continue; }
        g.aggro = 0.5;   // 道の間は体の触れた味方に掛からない（足跡：囲みの味方を狙い直して〇・三m/秒で這った）
        const [tx, tz] = g.path[g.pathIdx], L = a[0], d = Math.hypot(tx - L.pos.x, tz - L.pos.z), m = g._snMv;
        if (!m || m.i !== g.pathIdx || d < m.d - 1.5) { g._snMv = { d, i: g.pathIdx, t: rt.t }; continue; }
        if (rt.t - m.t < 3) continue;
        for (const u of a) { const ax = tx - u.pos.x, az = tz - u.pos.z, D = Math.hypot(ax, az) || 1, sd = u.id & 1 ? 0.5 : -0.5, x = u.pos.x + ax / D - az / D * sd, z = u.pos.z + az / D + ax / D * sd;
          if (u.target && u.target !== P) { u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; }
          if (rt.world.heightAt(x, z) < (F.lakeY ?? LAKE_LO) - 0.3) continue;
          u.pos.set(x, rt.world.heightAt(x, z), z); if (u.mesh) u.mesh.position.copy(u.pos); u.aiT = 0; }
        g._snMv = { d: Math.hypot(tx - L.pos.x, tz - L.pos.z), i: g.pathIdx, t: rt.t - 2.5 };   // 塞がれている間は半秒ごとに押す（自ら一・五m 進めば三秒の見張りへ戻る）
      }
      for (const g of cur) if (g.order === 'path' && fighting(g)) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && u.target && u.target !== P && !near(u.pos, MEND_AT, 10)) { u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; }
      //   切れ口に着いた後も、本人の十歩内の城兵は三人まで本人へ向く（新手との斬り合いに流れて本人の前が空かない）
      //   11/18 20:15 UTC クラウド持ち主（act bot 描かずの足跡：城兵が本人の一〜三歩に五十秒いても、半ばは味方を狙い・味方の刃で先に倒れ、段の討ち取り0〜4）：
      //   本人の十四歩内の城兵は六人まで本人へ向き（切れ口の外で味方の新手と斬り合って止まった寄せは三十二歩内から・20:35 足跡で二十五歩先に二分止まった）、切れ口の二十五歩内の味方の隊（区の足軽のほか新手・堤の番）の刃は段の間だけ三割五分に（斬り合いの壁は残す）
      if (P.alive && !P.noTarget) for (const g of cur) if (g.order === 'attack' && fighting(g)) { let n = g.units.filter((u) => u.alive && u.target === P).length; for (const u of g.units) if (n < 6 && u.alive && !u.gone && !u.fleeing && u.target !== P && !u.atk && near(u.pos, P.pos, near(u.pos, MEND_AT, 12) ? 14 : 32)) { u.target = P; n++; } }
      // 生き残りに合わせて列を縮め、切れ口の向こうの持ち場を探し続けない。
      if (live(F.guard)) { let n = 0; for (const u of F.guard.units) if (u.alive && !u.gone) n++; F.guard.width = Math.max(1, Math.min(6, n)); }
      // 12/05 13:45 UTC クラウド忍城の一時間の持ち主（act bot 602秒★「区の足軽 (13,-9) が二十五歩内の寄せを前に二十秒立った」）：
      //   区の足軽と普請の守りの鉄砲・弓は、持ち場を離れずに二十四歩内の土手の上の寄せを撃つ（刃の者は持ち場の綱のまま）
      if ((F._mgT = (F._mgT || 0) + scanDt) > 1) { F._mgT = 0;   // 半秒ごとの見回りの中：dt でなく scanDt を足す（dt では三十秒に一度だった）
        for (const G of [F.guard, F.mendGuard]) if (live(G) && G.anchor) for (const u of G.units) if (u.alive && !u.gone && !u.fleeing && !u.target && !u.atk && (u.type === 'gun' || u.type === 'bow')) {
          let best = null, bd = 1e9;
          for (const g of cur) if (fighting(g)) for (const o of g.units) if (o.alive && !o.gone && !o.fleeing && near(o.pos, G.anchor, 24) && rt.world.heightAt(o.pos.x, o.pos.z) >= F.lakeY - 0.5) {
            const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z); if (d < bd) { bd = d; best = o; } }
          if (best) { u.target = best; u.watch = null; u.aiT = 0; }
        }
        // 12/05 17:35 UTC クラウド 忍城の一時間の持ち主（act bot 642〜698秒★「区の足軽 (14,-9) 三人が持ち場で待つ」：寄せは持ち場の十三〜二十五歩先で本人と斬り合い、刃の者は綱の十二歩の内で動かなかった）：
        //   区の刃の者は、持ち場の二十二歩内の土手の上の寄せへ二人まで出る（その間だけ綱を二十四歩へ伸ばす。始めは本人に掛かる者だけにしたが 582・648秒に一度ずつ残った。?oshihelp=0 で切る）
        // 12/05 20:35 UTC クラウド 忍城の持ち主（act bot 602秒「普請を守る石田勢 (8,-11) 持ち場で待つ」）：時が飛ぶ間に足した普請の守りも、区の足軽と同じく二人まで出す
        if (P.alive && !(typeof location !== 'undefined' && /[?&]oshihelp=0(&|$)/.test(location.search))) for (const G of [F.guard, F.mendGuard]) if (live(G) && G.anchor) {
          let n = G.units.filter((u) => u.alive && u._helpP && u.target?.alive && !u.target.gone).length;
          for (const u of G.units) if (u.alive && u._helpP && u.target?.alive && !u.target.gone) u.keepTgtUntil = rt.army.time + 1.5;   // 出した者の狙いを兵の考えに外させない（army_think keepTgtUntil）
          // 12/05 21:10 UTC クラウド 忍城の持ち主（20:48 の【次】：二人までだと残る刃の者が綱の内で寄せを前に待った）→ 二十二歩内に寄せがいる間は生きた刃の者を全部出す（?oshihelp=2 で二人までに戻す）
          const helpCap = (typeof location !== 'undefined' && /[?&]oshihelp=2(&|$)/.test(location.search)) ? 2 : 99;
          for (const u of G.units) { if (n >= helpCap) break; if (!u.alive || u.gone || u.fleeing || u.target || u.atk || u.type === 'gun' || u.type === 'bow') continue;
            let best = null, bd = 1e9;
            for (const g of cur) if (fighting(g)) for (const o of g.units) if (o.alive && !o.gone && !o.fleeing && !o.noTarget && near(o.pos, G.anchor, 22) && rt.world.heightAt(o.pos.x, o.pos.z) >= F.lakeY - 0.5) {
              const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z); if (d < bd) { bd = d; best = o; } }
            if (best) { u.target = best; u.watch = null; u.moveTo = null; u.aiT = 0; u._helpP = true; u.keepTgtUntil = rt.army.time + 1.5; n++; }
          } } }
      // 11/19 05:10 UTC クラウド持ち主（物差し⑥ 02:48 の行の①：区の足軽が寄せを追って区の角 (-8,-13) へ出て、切れ口の本人の前に味方0〜3の間が二十五〜五十五秒）→ 持ち場の十二歩の外へ出た者は斬り合いを解いて持ち場へ戻る（夜討ちの段の綱と同じ）
      for (const G of [F.guard, F.mendGuard]) if (live(G) && G.anchor) for (const u of G.units) if (u.alive && !u.gone && !u.fleeing && !near(u.pos, G.anchor, 12) && !(u._helpP && u.target?.alive && !u.target.gone && (!u.target.pos || near(u.target.pos, G.anchor, 22)) && near(u.pos, G.anchor, 24))) { u._helpP = false; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; if (!u.moveTo || !near(u.moveTo, G.anchor, 5)) u.moveTo = { x: G.anchor.x + (Math.random() - 0.5) * 4, z: G.anchor.z + (Math.random() - 0.5) * 4 }; }
      // 11/29 クラウド忍城の一時間の持ち主（act bot --mobile 695秒★「名の無い味方の足軽一人が切れ口 (13,-7) の俵と人夫の間で、行き先 (6,-10) へ二十秒一歩も出ない」）：
      //   切れ口の八歩内で八秒動かない味方は、普請の手前へ歩かせて人夫の列から出す。区の足軽も切れ口を挟んで止まることがある。
      for (const u of rt.army.units) if (u.team === P.team && !u.isPlayer && u.alive && !u.gone && !u.perch && near(u.pos, BREAK, 8) && u.group !== F.porters) {
        const m = u._mendMv; if (!m || Math.hypot(u.pos.x - m.x, u.pos.z - m.z) > 0.4) { u._mendMv = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
        // 遠くの敵を狙ったまま俵の向こうの持ち場へ戻れない場合も、近くで打ち合っていなければ戻す。
        if (rt.t - m.t > 8 && (!u.target?.alive || u.target.gone || u.target.pos && !near(u.pos, u.target.pos, 5)) && !u.atk && !u.swing && !u.bind) { u._mendMv = null; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; // 俵を挟んだ持ち場へ直進させず、近い端を回る。
          const side = (u.pos.x - BREAK.x) * 0.83 - (u.pos.z - BREAK.z) * 0.55 >= 0 ? 1 : -1;
          u.moveTo = { x: BREAK.x + 0.83 * side * 7, z: BREAK.z - 0.55 * side * 7 }; u.aiT = 0;
          // 12/05 09時 UTC クラウド 忍城の持ち主（act bot --mobile 703秒★「名の無い味方の侍が切れ口 (15,-6) で、行き先 (10,-4) へ二十秒一歩も出ない」・速0）：
          //   歩かせ直しても俵と切れ口の間に挟まって足が出ない者がいた。二度目からは、近い端の方へ一歩ずつ滑らせて挟まりから出す（一息に飛ばさない）
          if ((u._mendMvN = (u._mendMvN || 0) + 1) >= 2) { const q = u.moveTo, dx = q.x - u.pos.x, dz = q.z - u.pos.z, L = Math.hypot(dx, dz) || 1, st = Math.min(1, L);
            const x = u.pos.x + dx / L * st, z = u.pos.z + dz / L * st; u.pos.set(x, rt.world.heightAt(x, z), z); if (u.mesh) u.mesh.position.copy(u.pos); } }
      }
      if (!F.mendDone) for (const g of rt.army.groups || []) if (g.team === P.team && g !== F.guard && g._mendDm == null && g.units?.some((u) => u.alive && !u.gone && !u.isPlayer && near(u.pos, MEND_AT, 25))) { g._mendDm = g.dmgMult ?? 1; g.dmgMult = g._mendDm * 0.35; (F.mendDmG || (F.mendDmG = [])).push(g); }
      // 各隊の出発から数える。後の寄せで時刻を上書きすると、前の隊が遠くで残り普請を待たせる。
      // 土手を進む時間と戦う時間を残し、三度目は従来どおり五十五秒で退く。
      // 12/12 11時 UTC クラウド 忍城の持ち主（act bot --mobile 820秒・切れ口の段 109秒で本人の討 1＝寄せは時で退き、普請も時で塞がり、本人がやらずに段が進んだ。kaito 12/06「任務は本人がやらないと進まない」）：
      //   本人がこの段で四人討つまで、寄せは時で退かず（残り二人で退くのは同じ）、三度の寄せが尽きても切れ口へ次の寄せを出し（六度まで）、塞がった事にしない。?k1212mk=0 で前
      const myK = (rt.stats?.kills || 0) - (F.mendK0 || 0), mkOk = !K1212MK || myK >= 4 || t > 150;   // 段の百五十秒を過ぎたら前と同じく時で進む（bot 1戦で寄せが尽きて百三十秒止まったので閉じ込めない）
      for (const g of cur) if (fighting(g) && (g.units.filter((u) => u.alive && !u.gone && !u.fleeing).length <= 2 || mkOk && (rt.t - g.mendRaidT > (g === cur[2] ? 55 : 75) || t > 140))) {
        g.noRout = false; g.morale = 0; g.order = 'move'; g.dest = { x: FORD.x, z: FORD.z }; g.aggro = 0;
        for (const u of g.units) if (u.alive && !u.gone) { u.fleeing = true; u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; }
      }
      for (const g of cur) for (const u of g.units) if (u.alive && !u.gone && u.fleeing && near(u.pos, FORD, 6) && unseenVZ(rt, u)) rt.army.despawn(u);
      // 普請の進み：時で進み、城兵が切れ口の十歩内にいる間は半分の速さ（八十〜百秒ほどで塞がる）
      const press = cur.some((g) => g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, MEND_AT, 10)));
      // 半秒ごとの調べはコマ落ちで間隔が延びるため、実際に経った戦の時で普請を進める。
      const mendDt = Math.max(0, rt.t - F.mendTickT); F.mendTickT = rt.t;
      // 切れ口で守った時間を残す。最後の敵を追って少し離れても、戻り直しを強いない。
      if (P.alive && near(P.pos, MEND_AT, 30)) F.mendDefense += mendDt;
      F.mend = Math.min(1, F.mend + mendDt * (press ? 0.5 : 1) / 60);
      if (F.mendPile) F.mendPile.count = Math.max(4, Math.round(F.mendPileN * F.mend));
      for (const [i, b] of (F.mendBoats || []).entries()) { const a = (rt.t * 0.05 + i * 1.7) % (Math.PI * 2); b.position.set(BASIN.x + Math.cos(a) * 34, F.lakeY + 0.05, BASIN.z + Math.sin(a) * 34); b.rotation.y = -a; }
      // 普請と三度の迎撃に加え、本人が切れ口を守ったことを確かめる。
      const mendReady = F.mend >= 1 && F.mendWave >= 3 && !cur.some(fighting);
      if (K1212MK && !mkOk && F.mend >= 1 && F.mendWave >= 3 && F.mendWave < 6 && !cur.some((g) => g.units.some((u) => u.alive && !u.gone && !u.fleeing)) && !F.mendDone) {
        if (!F.mendMoreT) F.mendMoreT = rt.t + 3;
        if (rt.t >= F.mendMoreT) { F.mendMoreT = 0; this.mendRaid(rt); }
      }
      // 12/23 05 UTC クラウド 忍城の持ち主（act bot --mobile 2戦・632秒 mend★「堤の切れ口で、塞ぐ者を守る」のまま四十六秒なにも起きない×3・段の討0）：
      //   三度の寄せの後、残りの城兵が本人の三十五歩の外で残ると、次の寄せは全滅を待って出なかった。本人が四人討つまで、十秒寄せが本人に来なければ次の寄せを出す（六度まで・人数は同じ）。?k1223mq=0 で前
      if (K1223MQ && K1212MK && !mkOk && P.alive && F.mendWave >= 3 && F.mendWave < 6 && !F.mendDone) {
        const nearP = cur.some((g) => g.units.some((u) => u.alive && !u.gone && !u.fleeing && near(u.pos, P.pos, 35)));
        if (nearP || !F.mendQuietT) F.mendQuietT = rt.t;
        else if (rt.t - F.mendQuietT > 10) { F.mendQuietT = rt.t; F.mendMoreT = 0; this.mendRaid(rt); }
      }
      if (!F.mendDone && mendReady && mkOk && P.alive && F.mendDefense >= 15) {
        F.mendDone = true;
        for (const g of F.mendDmG || []) { g.dmgMult = g._mendDm; g._mendDm = null; }
        rt.award((tr) => { tr.side.push('堤の切れ口を塞ぐ普請を守った'); }, '堤の切れ口を塞いだ');
        rt.say('長束正家', '切れ口は塞がった。囲みは続く', 2.8);
        rt.after(3.4, () => rt.say(nm(rt), '……水の向こうに、城はまだ立っておる', 3));
        rt.after(7, () => { for (const b of F.mendBoats || []) b.visible = false; kaijo.start(rt, C); });
      }
    }
  },

  onKill(rt, v) {
    const F = rt.flags;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
  },

  // bot：段ごとの行き先へ。近い敵は突く
  botBrain(b, inp, { goTo, patientStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    if (!u.alive || F.ending || !F.step) return;
    const T = { goTo, patientStrike };
    if (chikara.bot(b, inp, T, C) || kobuneSt.bot(b, inp, T, C) || kaijo.bot(b, inp, T, C)) return;
    const ok = (o) => !o.fleeing && !o.invuln && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3 && b.world.heightAt(o.pos.x, o.pos.z) > (F.lakeY ?? -9) - 0.5;   // 沼の深みへは追わない
    // 避難中は目前の敵だけを迎え、堤の下や追手を追って丸墓山への道を外れない。
    const range = F.step === 6 ? 3.5 : F.step === 4 ? 14 : F.step === 7 ? 20 : F.step === 3 ? 30 : 14;
    // 堰の三十六歩手前で城兵を追うと、防衛時間も堰板を抜く時間も進まない。
    // 持ち場へ寄せた敵だけ迎え、堤の下や前の段の残兵へ寄り道しない。
    const home = F.step === 7 ? MEND_AT : F.step === 3 ? RAIDAT : F.step === 4 ? WEIR : null;
    // 夜討ちを追って持ち場の外へ出た時は、目前の敵を除いて口へ戻る。防衛時間が進まないまま遠くの敵を追い続けるのを防ぐ。
    const seekRange = F.step === 3 && !near(u.pos, RAIDAT, 18) ? 6 : range;
    // 12/26 01 UTC クラウド 忍城の持ち主 K1225WB を main へ（act bot --mobile 0113・0119 の堰の段の本人の討 0・1・2・3：寄せは堰の三十m 手前 (-31,16) で本人を四人で囲み、
    //   bot は「堰の二十m 内の敵だけ」を相手にする目なので囲みを相手にせず、十三秒で命99→34・討0）。堰の段は本人を狙う者と本人の四m 内の寄せも相手にする（遠くへ追わない）。
    //   遊びの作りは同じ（bot の目だけ）。?k1225wb=0 で前
    const K1225WB = !/[?&]k1225wb=0\b/.test(location.search || '');
    const e = b.army.nearestEnemy(u, seekRange, (o) => ok(o) && (!home || near(o.pos, home, F.step === 4 ? 20 : F.step === 3 ? 14 : 16) ||
      K1225WB && F.step === 4 && !F.weirOpen && near(o.pos, u.pos, 6) && (o.target === u || o.atk?.target === u || o.swing?.target === u || near(o.pos, u.pos, 4))));
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      return;
    }
    inp.guardHold = false;
    if (F.step === 3) { goTo(p, inp, RAIDAT.x, RAIDAT.z, 3); return; }   // 堤の内の法で、城から来る夜討ちを待つ
    if (F.step === 4) {
      if (!F.weirOpen) {
        if (!F.botWeirVia && near(u.pos, { x: DIKE[2][0], z: DIKE[2][1] }, 4)) F.botWeirVia = true;
        if (!F.botWeirVia && !near(u.pos, WEIR, 25)) goTo(p, inp, DIKE[2][0], DIKE[2][1], 3);
        else goTo(p, inp, WEIR.x, WEIR.z, 1.5);
      } else goTo(p, inp, KU.x, KU.z + 6, 3);
      return;
    }
    if (F.step === 6) {
      if (!F.broken) { goTo(p, inp, EVAC0.x + 4, EVAC0.z + 2, 3); return; }
      // 組を待つ：人夫と兵の真ん中から十八歩より離れない（水に取られた一人を追って立ち止まらない）
      let cx = 0, cz = 0, n = 0;
      for (const g of F.evac || []) for (const o of g.units) { if (!o.alive || o.gone || !near(o.pos, u.pos, 26)) continue; cx += o.pos.x; cz += o.pos.z; n++; }
      // 遠くの取り残し（水の中の一人）が真ん中を引っ張って、bot が (58,32)〜(64,22) を行き来し続けた（11/12 実測）。近い組だけで数え、三十秒待っても揃わなければ先へ
      F.botWaitT = (n && Math.hypot(cx / n - u.pos.x, cz / n - u.pos.z) > 18) ? (F.botWaitT || b.t) : 0;
      if (n && F.botWaitT && b.t - F.botWaitT < 30) { goTo(p, inp, cx / n, cz / n, 4); return; }
      // 11/13 MB二（見回り：act bot が段6で (55,33) に立ったまま 1080 秒。丸墓山へ真っ直ぐ向かうと陣の低地の水に入って進めなくなる）：
      //   石田堤（DIKE2）へ上がり、堤の上を伝って丸墓山へ。通った点は F.botEvacI に覚える
      const way = [[58, 9], DIKE2[1], DIKE2[2], [MARU.x, MARU.z]];
      F.botEvacI = F.botEvacI || 0;
      while (F.botEvacI < way.length - 1 && near(u.pos, { x: way[F.botEvacI][0], z: way[F.botEvacI][1] }, 5)) F.botEvacI++;
      const w = way[F.botEvacI]; goTo(p, inp, w[0], w[1], 4);
      return;
    }
    if (F.step === 7) { goTo(p, inp, MEND_AT.x + 1, MEND_AT.z + 1, 2.5); return; }
    goTo(p, inp, FRONT.x + 3, FRONT.z + 3, 3);
  },
};

// 布陣を改めても人数の棒だけ古い兵数に戻らないよう、備の合計を共用する。
// 合計は支度時に一度だけ求める。
const FORCE_A = t10_oshi.depth.A.sonae.reduce((n, g) => n + g.men, 0);
const FORCE_B = t10_oshi.depth.B.sonae.reduce((n, g) => n + g.men, 0);
// 11/21 19:35 UTC クラウド忍城の持ち主（章の通し campfrom=12 の act bot：8本に3本、夜討ちの段と舟の段で倒れた。通しの身分では本人が馬上で出て、細い土手と浅瀬の口で落馬し命の半ばを一度に失った）：
//   堤と浅瀬の口で人夫を守る戦なので、軍勢の馬はそのまま本人だけ徒歩で出る（山中城・岩石城と同じ）
t10_oshi.playerOnFoot = true;
t10_oshi.kieruKeep = true;   // 12/28 K1749：湧いたばかりの兵が一コマだけ映って隠れる・映っていた兵が見通しの判じで消えるのを止める（units.js・ghost_depth.js の F54 の三つ）。?kieruKeep=0 で前
// 11/28 クラウド忍城の持ち主（K582・K674）：続きの段（toyotomi_more.js）を二つ足した後、act bot --mobile が 992〜1008 秒で達成＝十八分の打ち切り（1080）まで百秒足らず。
//   元の八段は開城まで 940 秒ほど掛かるので、続きの段二つ分（百秒ずつ）を打ち切りに足す（小田原・賤ヶ岳・本能寺と同じ pacingCap）
t10_oshi.pacingCap = 1280;
// 12/03 クラウドせ（K582 Web 版 act bot 945秒・手元 921秒＝長すぎ）：舟の段の寄せの間・切れ口の普請の寄せの間と塞がる速さ（75→60秒）・済んだ後の待ち（25→15秒）を詰めた。続きの段は一段六十秒で刻が来たら退いて済み（toyotomi_more.js）。段の数・敵の数は同じ
t10_oshi.force = (rt) => {
  const F = rt.flags;
  // 11/18 クラウド見回り（物差し⑥ 701秒の写真）：切れ口の段で敵の数が「22人」まで減り、落ちない城に兵がいないように見えた。
  //   城は最後まで落ちず、開城の時も城兵の多くは残った。一人討つごとの減りを浅くし、七割より下へは減らさない
  return { a: Math.max(0, FORCE_A - (F.ak || 0) * 30), a0: FORCE_A, b: Math.max(Math.ceil(FORCE_B * 0.7), FORCE_B - (F.ek || 0) * 4), b0: FORCE_B };
};
t10_oshi.date = (rt) => {
  const st = rt.flags.step || 0;
  return st <= 2 ? '天正十八年六月の初め　曇' : st === 3 ? '天正十八年六月　梅雨・夜' : st <= 5 ? '天正十八年六月　曇' : st === 6 ? '天正十八年六月十八日　大雨の夜' : st === 7 ? '天正十八年六月の末' : '天正十八年七月　開城';
};
t10_oshi.history = '天正十八年（1590）、豊臣秀吉の小田原攻めの中で、石田三成は北条方の忍城（武蔵国）を囲んだ。城は沼と深田に囲まれた浮き城で、三成は長い堤（石田堤）を築いて川の水を引き入れ、水攻めにした。城は沈まず、大雨で堤が切れて寄せ手の側に水が出たと伝わる（同じころの日記に大雨の記しが無く、雨で切れたか人が切ったかは確かでない）。城の者は守り通し、小田原の開城の後に城を明け渡した。寄せ手はおよそ二万三千、城方は三千百十六（侍六十九・足軽四百二十・ほかは百姓や町人の雑兵）と伝わる。六月十八日の大雨の夜、本丸まで水が来るのを恐れた下忍口の本庄泰展の手が堤を切り、寄せ手におよそ二百七十の死者が出たという。主人公の受け持つ区、夜討ちの数と人数、舟で堤へ寄せる城兵、切れ口の普請の細かな流れは、遊びのための復元。堤が切れた訳は豪雨・水圧・城方の妨害などが重なったと見て、誰か一人の行いとは決めない。忍城と丸墓山の向きと間合いは実の位置を縮めたもの。城方の旗は成田氏の月下三引両。寄せ手には大谷吉継・長束正家がつき、七月には浅野長吉（のちの長政）・真田昌幸らも加わって城の口を攻めたが、城は落ちなかった。城主の成田氏長は小田原に籠もっており、城代の成田泰季が囲みの中で病死した後は、一門の成田長親が城を守った。正木丹波守らが城の口を固めた。氏長の娘の甲斐姫が自ら打って出て戦ったという話は、後の軍記に残る言い伝え（史実とは分けて扱う。この戦には出さない）。同じころの書状では、水攻めは秀吉の命で、三成はむしろ先に攻め寄せたいと考えていた。七月初めに浅野長吉が皿尾口を破って首三十余を取ったが、秀吉は「ともかく水攻めにせよ」と返した。忍城は小田原の開城の後、七月十六日に氏長の言葉を受けて明け渡された。城兵と領民は罪に問われなかったと伝わる。地形は国土地理院の標高をもとにした。';

// bot は打ち込みを見て構えてから、この戦の頭へ（toyo_bot.js）
// 倒す数（kaito 11/2 O）：右上の任務の一行に「（倒した数／倒す数）」。段が進む判定と同じ数え方（stages.js）
// 討ち取りが条件の⑤⑥は、段を進める判定と同じ人数を出す。
KILLS.t10_oshi = (rt) => {
  const F = rt.flags;
  if (F.ending) return null;
  // 丸墓山へ着いた人数を、段の達成に必要な人数と同じ物差しで出す。
  if (F.step === 6 && F.evac0 > 0) {
    let safe = 0;
    for (const g of F.evac || []) for (const u of g.units) if (u.alive && !u.gone && near(u.pos, MARU, 24)) safe++;
    const need = Math.ceil(F.evac0 * 0.5);
    return [Math.min(safe, need), need];
  }
  return null;
};
C.def = t10_oshi;
withGuard(t10_oshi);

export { t10_oshi };

import { toyotomiMore, MORE as OSHI_MORE } from './toyotomi_more.js';
import { drainSteps } from './setup_steps.js';
import { allyGroupK, enemyGroupK } from './bhelp.js';
import { finalizeSimpleBatchK } from './props.js';
// 12/24 07 UTC クラウド 忍城の持ち主 K1224BF（act bot --mobile POSLOG 3本：続きの段「舟の鉄砲を討て」で舟の組が本人の百十〜百三十m 先
//   (-128,-157)・(-116,-21) に湧き、本人は佐間口 (-57,-70) に立ったまま七十秒待つか、組が端で崩れて本人は討0＝〔失〕の根）：
//   本人の六十m より遠い出所も fromAt の岸の所へ置き直す（段の数・敵の数・強さは同じ）。共通の toyotomi_more.js に書くと重さの帳が八戦を測るので、
//   田野と同じく忍城の clampFrom の外からここで包む（09 UTC の回）。?k1224bf=0 で前
if (OSHI_MORE?.t10_oshi?.clampFrom && !(typeof location !== 'undefined' && /[?&]k1224bf=0\b/.test(location.search || ''))) {
  const c0 = OSHI_MORE.t10_oshi.clampFrom;
  OSHI_MORE.t10_oshi.clampFrom = (rt, p) => {
    const P = rt.player?.u?.pos;
    if (P && p && Math.hypot(p.x - P.x, p.z - P.z) > 60) return OSHI_MORE.t10_oshi.fromAt(rt, P, 0);
    return c0(rt, p);
  };
}
// 12/24 11 UTC クラウド 忍城の持ち主 K1224HN（10 UTC の K1224HM を絞った物。act bot --mobile 1023〔失〕：続きの段「舟の鉄砲を討て」の時、本人が前の段の寄せを追って
//   本丸の中 (-100,-107) にいると、出所の選び（fromAt）は本丸の四十m 内を外すので候補が全部外れ、本人の十四m 先の塀の向こうに湧いて六十秒 討0＝K780 の負け）：
//   K1224HM は全部の段で外しを除いたので、重さの帳の測りの場面（本人が本丸の内）でも寄せが画に入り三角 +50% で ✕。舟の鉄砲組を立てる時だけに絞る
//   （段の表の foes を読む間だけ印を立てる）。本人が本丸の四十m 内なら本丸の外しを除き、同じ高さ・水でない・塀を挟まない所を選ぶ。段の数・敵の数・強さは同じ。?k1224hn=0 で前
if (OSHI_MORE?.t10_oshi?.fromAt && !(typeof location !== 'undefined' && /[?&]k1224hn=0\b/.test(location.search || ''))) {
  let boat = false;
  const bf = OSHI_MORE.t10_oshi.rows.filter((r) => r.fight).map((r) => r.fight).find((f) => /舟の鉄砲/.test(f.obj || ''));
  if (bf && Array.isArray(bf.foes)) {
    const list = bf.foes;
    Object.defineProperty(bf, 'foes', { configurable: true, get() { boat = true; Promise.resolve().then(() => { boat = false; }); return list; } });
  }
  const f0 = OSHI_MORE.t10_oshi.fromAt;
  OSHI_MORE.t10_oshi.fromAt = (rt, P, d) => {
    if (!boat || !P || Math.hypot(P.x + 95, P.z + 108) >= 40) return f0(rt, P, d);
    const W = rt.world, H = (x, z) => W.heightAt(x, z), y0 = rt.player?.u?.pos?.y ?? H(P.x, P.z), wb = rt.army?.wallBetween?.bind(rt.army), wy = rt.flags?.lakeY ?? -9;
    for (let r = 24; r >= 8; r -= 4) for (let k = 0; k < 8; k++) {
      const a = k * Math.PI / 4, x = P.x + Math.sin(a) * r, z = P.z + Math.cos(a) * r, h = H(x, z);
      if (h < wy + 0.3 || Math.abs(h - y0) >= 3 || (W.waterDepthAt && W.waterDepthAt(x, z) > 0.3) || (wb && wb(P, 0, { x, z }))) continue;
      return { x, z };
    }
    return f0(rt, P, d);
  };
}
toyotomiMore(t10_oshi, 't10_oshi');   // K674：勝った後の続きの段（一戦10任務）
// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(t10_oshi, [['忍城', CASTLE], ['丸墓山', MARU], ['石田堤', BREAK]]);
