// ======================================================================
// 徳川編 5　第二次上田合戦（慶長五年九月六日・1600　秋・晴）　筋書きの正：docs/chapter3_tokugawa.md の「5.」
// 手本と出所：docs/battle_refs/k05_ueda.md
// 中山道を西へ向かう徳川秀忠の三万八千が、上田城の真田昌幸・信繁（およそ二千五百）に行く手を阻まれた。
// 長男の信之は徳川方で、戸石城を受け取りに行っている（父・弟と分かれた。この戦の場には出ない）。
// 秀忠は染屋台に本陣を置き、牧野康成に城下の稲を刈らせて真田を誘った。城から真田の兵が打って出て刈田の衆を襲い、
// 本多忠政・大久保忠隣の手が押し返して大手門まで追った。門の上の鉄砲と、門から打って出た槍、虚空蔵山の方から横を突く信繁の手に、
// 追い込んだ先手は討たれ、秀忠の命で引き揚げた。城は落ちず、家康の急使を受けた秀忠は西へ急ぎ、関ヶ原（九月十五日）に間に合わなかった。
// 主人公は本多忠政の先手の侍大将（秀忠の本隊と前衛の間）。11/10 docs/ueda2_spec_1109.md で作り直した。目標は七つ（STAGES）：
//   ①城から出た真田勢を退ける ②退く真田を追う（誘い） ③伏兵の囲みを抜ける ④大手門へ寄せる（落ちない）
//   ⑤後方の荷駄を救う（二度目は追わない学び） ⑥関ヶ原からの急使で攻めを止め、神川の岸に兵をまとめる（信繁の一撃） ⑦中山道を西へ急ぐ（振り返ると無傷の上田城）
// 刻限の札は出さない（critic60：話を聞く間も減る・主人公のせいでない負け）。時が経てば味方の働きで話は進む（二の5）。負けは本人が討たれた時だけ（十二の3）。
// 11/3 kaito AP〜AT：見せかけの軍勢（farHost・clash・backOf）は置かず、見える兵は全部本物。旗は徳川・本多・大久保・榊原・真田だけ。
//   総大将の秀忠は神川の東の本陣で旗本に囲まれ、昌幸は城の内から出ない（AT3）。名のある将は全員馬上。
//   兵の比：両軍の総勢は三万八千対二千五百。城下で組む所だけは寄せ手が多いが、門の前と信繁の横撃で押し返される（史実の難しさ）。
// 向き：北が -z。上田城は原点の北、東が +x（神川と染屋台）。地形：国土地理院の標高（dem_ueda.js）。ゲームの 1 が実の 4m。
// ======================================================================
import { T7UEDA, uedaHori, nishiKoguchi, K6UEDA, gakeFukasa, koizumiK, horiMizu, horiIro } from './t7_ueda.js';
import { jikanBefore } from './k780_jikan.js';
import { askThen } from './b_opening.js';
import { addMeisho } from './meisho.js';   // 12/15 名所の札（軍配の地図）
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import DEM from './dem_ueda.js';
import { demSample } from './dem.js';
import { nobori, yagura, hut, tawara, dobei, sumiyagura, jinmaku, yaguramon, tobira, kuruwaBldg, solidRect, makeKitBatch, finalizeKitBatch } from './props.js';
import { enemyGroup, allyGroup, nm, wallLine, prewarmSteps } from './bhelp.js';
import { k712FarSpot, seenSpot } from './spawn_sight.js';
import { KIT } from './b_nagashinojo.js';
import { farSight } from './far_sight.js';
import { GENERALS, FACTION } from './units_data.js';
import { STAGES, KILLS, cut } from './stages.js';
import { TEGARA_ON } from './merit.js';
import { sfx } from './audio.js';
import { timeslipField } from './timeslip_field.js';
import { localClear } from './army_local_way.js';
import { S as SETTINGS, MEM_TIGHT } from './settings.js';
import { start as endScene } from './k05/end.js';
import { DEPTH } from './k05/depth_plan.js';   // 陣立て表：染屋台の諸将（仙石・森・奥平ほか）と戸石の信幸（共通の army_depth.js が描く）   // 締め：急使・陣払い・「関ヶ原に間に合わず」
import { isEn, addEn } from './i18n.js';
import { isTouch } from './touch.js';
import { realCapOf } from './device_tier.js';
import { takatoMemCap } from './takato/memcap.js';
import { wideOf } from './field_wide.js';   // K834 共通の倍
import { buildHorse, horseStyleFor } from './units_model.js';
import { siege1227On } from './siege1227.js';   // 12/27 kaito「上田城責め楽しみたい」：?siege1227=1 の時だけ、力攻め（竹束・はしご・丸太・虎口）を共通の段取り siege_assault.js で入れる
import { makeAssault, assaultTabas, assaultText } from './siege_assault.js';   // 11/30 stall_kick 係 Mac（K659）：携帯の本物の兵を上限 250 の内へ
const _k05Fw = new THREE.Vector3();   // 12/05 K659：行軍の列を外す時のカメラの向き（使い回し）
// K516 英語版：英語の時だけ上田の字の表を読む（日本語の時は読まない・重さ0）。読み終えてから戦を組む
if (isEn()) { try { addEn((await import('./i18n_k05_ueda.js')).default); } catch (e) {} }

const ID = 'k05_ueda';
TEGARA_ON.add(ID);

// ---- 名のある武将の甲冑（無ければ足す）。黒を基本に、威しの色だけで分ける（AV1） ----
const face = (o) => ({ w: 1.05, jaw: 1.1, chin: 1, cheek: 1, gaunt: 0.2, brow: 1.2, nose: 1, nw: 1.1, eye: 1.1, t: 5, hair: 0x15110d, age: 40, ...o });
const give = (name, g) => { GENERALS[name] ||= { horo: 0, haoriMonCol: 0xe6dfcf, skin: 0x9c7453, ...g }; };
give('徳川秀忠', { armor: 0x1c1a18, lace: 0x2a3a58, hat: 'kabuto_s', haori: 0x22283a, mon: 'tokugawa', tack: 0x2a2018, lord: true,
  face: face({ age: 22, jaw: 1, brow: 1, beard: { mus: 0.3, musW: 0.9, droop: 0.2, goat: 0, side: 0, stub: 0.3 } }) });
give('榊原康政', { armor: 0x1e1c1a, lace: 0x2a3a58, hat: 'kabuto_m', haori: 0x2a2a30, mon: 'none',
  face: face({ age: 53, gaunt: 0.4, beard: { mus: 0.7, musW: 1, droop: 0.4, goat: 0.4, side: 0.3, stub: 0.7 } }) });
give('牧野康成', { armor: 0x201e1c, lace: 0x4a3a2a, hat: 'kabuto_w', haori: 0x2e2620, mon: 'kashiwa',   // 牧野家の丸に三つ柏。弘治元年（1555）生まれで慶長五年は数え四十六
  face: face({ age: 46, beard: { mus: 0.6, musW: 1, droop: 0.4, goat: 0.3, side: 0.2, stub: 0.6 } }) });
// 大久保忠隣の陣羽織は自家の上り藤に大の字（隊の旗と同じ。譜代は自家の紋＝U5。葵は秀忠の本陣だけ）
give('大久保忠隣', { armor: 0x1c1c1e, lace: 0x2e3a52, hat: 'kabuto_m', haori: 0x28282a, mon: 'okubo',
  face: face({ age: 48, brow: 1.3, beard: { mus: 0.7, musW: 1, droop: 0.4, goat: 0.3, side: 0.3, stub: 0.7 } }) });
give('真田昌幸', { armor: 0x1c1816, lace: 0x7a2a20, hat: 'kabuto_m', haori: 0x2a1c18, mon: 'sanada', lord: true,
  face: face({ age: 54, gaunt: 0.5, brow: 1.4, beard: { mus: 0.8, musW: 1, droop: 0.5, goat: 0.5, side: 0.3, stub: 0.8 } }) });
// 慶長五年の信繁（永禄十年の生まれで数え三十四・従五位下左衛門佐）。赤備えと鹿角の兜は大坂の陣（1614〜15）の姿なので、この戦では黒の二枚胴（上田市立博物館の伝信繁所用・鉄二枚胴具足）に並の兜。
// 共通の「真田信繁」（大坂の姿）を替えないよう、官途名で別に持つ（十の4：名乗りは年に合わせる）
const NOBU = '真田左衛門佐信繁';
give(NOBU, { armor: 0x1a1816, lace: 0x5a2a22, hat: 'kabuto_m', haori: 0x241a16, mon: 'sanada', tack: 0x2a1e18,
  face: { ...(GENERALS['真田信繁']?.face || face({})), age: 34 } });

// ---- 場所 ----
// 12/09 クラウドす K834（kaito 12/08「全ての合戦場を広く」）：城（本丸・土塀・堀）と城下の町屋・北の田・北の林は、小路の案内・稲架・町屋の角の
//   抜け道を一歩ずつ合わせてあるので絵図のまま。町屋より東（x>100：神川・浅瀬・秀忠の本陣・染屋台の諸隊・中山道）と城の西（x<-40：尼ヶ淵の上手）だけを
//   東西に倍（WIDE_K）に伸ばす。南北は伸ばさない（町屋と田の境で途切れない）。?k824=0 か ?k824=k05_ueda で前の広さ
const WK = wideOf('k05_ueda'), WX0 = 100, WX1 = -40;
const wx = (x) => (x > WX0 ? WX0 + (x - WX0) * WK : x < WX1 ? WX1 + (x - WX1) * WK : x);   // 絵図の x → 戦場の x
const ux = (x) => (x > WX0 ? WX0 + (x - WX0) / WK : x < WX1 ? WX1 + (x - WX1) / WK : x);   // 戦場の x → 絵図の x
const wp = (x, z) => ({ x: wx(x), z });
const K1223K05R = !/[?&]k1223k05r=0\b/.test(globalThis.location?.search || '');
const K1223R7 = !/[?&]k1223r7=0\b/.test(globalThis.location?.search || '');
const K1224K05R = !/[?&]k1224k05r=0\b/.test(globalThis.location?.search || '');
const K1224K05S = !/[?&]k1224k05s=0\b/.test(globalThis.location?.search || '');
const C = { x: -10, z: -30 };                  // 上田城の本丸
const GATE = { x: 22, z: -30 };                // 大手門（東向き）
const FRONT = { x: 40, z: -30 };               // 大手門の前の町屋の外れ
const TOWN = { x: 62, z: -20 };                // 城下の町屋
const KARI = { x: 70, z: -66 };                // 城下の北の田（牧野康成の手が稲を刈る）
const KOKUZO = { x: 46, z: -118 };             // 北の林（虚空蔵山の方。信繁の手が出て来る）
const FORD = wp(112, 0);                       // 神川の浅瀬
const HONJIN = wp(168, 6);                     // 秀忠の本陣（神川の東の染屋台。旗本に囲まれて動かない）
const RET = wp(146, 4);                        // 退く先（本陣の前）
const START = { x: 92, z: -52 };
const RIVER = [[108, -260], [112, -80], [106, 60], [110, 260]].map(([x, z]) => [wx(x), z]);
const AMA = [[-200, 22], [-60, 23], [10, 25], [56, 36], [107, 48]].map(([x, z]) => [wx(x), z]);   // 尼ヶ淵（崖の下の千曲川の分流。神川へ寄せて合わせる）
// 東の堀（矢出沢川の水を回した。神川は東へおよそ三キロで、城の堀には引いていない。大手門の前だけ土橋で切れる。寄せ手は水に足を取られ、塀の内の鉄砲に撃たれる。BA7・AV9）
// 堀は幅およそ五間（9m）・人の背より深い所もある水堀。大手門の前だけ土橋（幅 12m ほど）で切れる（critic60：幅 3m の帯で道に見えた）
const MOAT_N = [[GATE.x + 7, -37.5], [GATE.x + 7, -64], [-24, -64]];
const MOAT_S = [[GATE.x + 7, -22.5], [GATE.x + 7, 4], [-24, 4]];
// 城下の町屋の小路（北の田から大手門の前へ斜めに抜ける一本の道。両側に軒を連ねた町屋。critic60：草の原に家が二三軒だけ）
const LANE_A = { x: 68, z: -60 }, LANE_B = { x: 46, z: -34 };
const LANE_ESCAPE = [{ x: 90, z: -53 }, { x: 90, z: -59.5 }, { x: 71, z: -59.5 }, { x: 74, z: -66.5 }];
const LANE_GUIDE = { x: 0, z: 0 };
// 稲架と町屋の袋を避ける案内を、人の画面と自動操作で共用する。
// 11/18 09:05 クラウド 上田の持ち主（act bot「本多の先手の侍が門の前 (45,-25) で行き先 (69,-2) へ20秒」「手勢の足軽が小路 (53,-38) で行き先 (48,-4) へ20秒」）：
//   味方の兵が町屋の軒の向こうの持ち場へ真っすぐ向かい、家に当たって立ち尽くした。真っすぐ通れない時だけ、小路の口・門前・城下の東の道の口を一つ経る
const TOWN_WAY = { x: 0, z: 0, t: -1, on: false };
function townWay(army, u, want) {
  const P = army.playerUnit;
  if (!P || u.team !== P.team || u.mounted) return want;
  const q = u._uedaWay || (u._uedaWay = { ...TOWN_WAY });
  if (q.t > army.time) return q.on && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) > 1.5 ? q : want;
  q.t = army.time + 0.4; q.on = false;
  const x = u.pos.x, z = u.pos.z;
  if (x < 34 || x > 78 || z < -64 || z > -8) return want;   // 町屋の外は見ない
  if (Math.hypot(want.x - x, want.z - z) < 3 || localClear(army, u.pos, want)) return want;
  const s = (x - LANE_A.x) * -0.647 + (z - LANE_A.z) * 0.765, side = Math.abs((x - LANE_A.x) * 0.765 + (z - LANE_A.z) * 0.647);
  const inLane = s > -2 && s < dist(LANE_A, LANE_B) + 2 && side < 6;
  let wp = null;
  if (inLane) wp = want.z > LANE_B.z || want.x < LANE_B.x ? (dist(u.pos, LANE_B) > 3 ? LANE_B : FRONT) : (dist(u.pos, LANE_A) > 3 ? LANE_A : null);
  else if (z > -36 && x < TOWN_EXIT.x - 4 && want.x >= TOWN_EXIT.x - 4) wp = TOWN_EXIT;
  else if (z > -36 && x > FRONT.x + 6 && want.x < FRONT.x + 2) wp = FRONT;
  if (!wp || !localClear(army, u.pos, wp)) return want;
  q.x = wp.x; q.z = wp.z; q.on = true;
  return q;
}
function lanePoint(pos, F) {
  const x = pos.x, z = pos.z, ux = -0.647, uz = 0.765;
  const s = (x - LANE_A.x) * ux + (z - LANE_A.z) * uz;
  const side = (x - LANE_A.x) * uz - (z - LANE_A.z) * ux;
  // 攻城の段を刻限で抜けた後も、退路で入口・出口を通った事を覚える。
  if (dist(pos, LANE_A) < 6 || (s > 0 && s < dist(LANE_A, LANE_B) && Math.abs(side) < 4.5)) F.laneEntered = true;
  if (dist(pos, LANE_B) < 5) F.throughTown = true;
  if (!F.throughTown) {
    if (x > 76 && x < 92 && z > -55 && z < -44) return LANE_ESCAPE[x < 87.5 ? 0 : 1];
    if (x > 76 && z > -63.6 && z <= -55) return LANE_ESCAPE[2];
    if (x > 78 && z <= -64.4) return LANE_ESCAPE[3];
    // 入口も一点を踏ませず、移動を止める間合いより広く受け取る。
    if ((s < -1 || Math.abs(side) > 4.5) && dist(pos, LANE_A) > 5) return LANE_A;
    return F.laneEntered ? LANE_B : LANE_A;
  }
  // 出口の五歩以内で通過とする判定にそろえる。二歩まで寄せると、
  // 二・五歩で足を止める移動操作が出口の手前を指したまま進めなくなる。
  if (s < dist(LANE_A, LANE_B) - 5) {
    if (Math.abs(side) <= 3) return LANE_B;
    LANE_GUIDE.x = LANE_A.x + ux * (Math.max(0, s) + 4);
    LANE_GUIDE.z = LANE_A.z + uz * (Math.max(0, s) + 4);
    return LANE_GUIDE;
  }
  return FRONT;
}
// 神川の w は半幅（12m）。浅瀬の中心から七歩では水中なので、西岸の外で兵をまとめる。
const FORD_W = { x: FORD.x - 20, z: 0 };      // 神川の西の岸（追い討ちを食い止める所）
// 11/10 作り直し（docs/ueda2_spec_1109.md・kaito 11/9 夜「秀忠の大軍が真田に足止めされる」）
//   面白さは「大軍なのに少数の真田に時間だけを奪われ続ける」。真田は正面から付き合わず、出る・逃げる・誘う・伏せる・退く。
//   真田の小隊の動き：HARASS（撃って足を止める）→RETREAT（寄られたら次の所へ）→LURE（追えば追える間合い）→AMBUSH（狭い道の左右から）→DISENGAGE（林・城へ去る）
//   詰まり対策：真田の全滅を進む条件にしない／着いた所＋時間で次へ／追わなくても話は進む／門は時間＋寄せで進む（落ちない）。
const NIDA = { x: 88, z: -8 };                 // 城下の東の道に止めた荷駄（本隊の兵糧と玉薬）
// 12/19 17 UTC クラウド 上田の持ち主（act bot --mobile 1657 の足跡：段4 で本人が門の南の塀の外 (24,-53)＝門から二十三歩・門前の町屋の外れから二十八歩に立つと、
//   二の槍は門前 (41,-32) へ、新手は小路の口 (49,-37) へ歩いて本人の二十五歩内を『歩け』のまま過ぎ、味方に討たれた＝166〜197秒の三十秒を本人の討ち0 で立ち尽くした）：
//   本人が門の三十四歩内（段4 の門前の数えの内）に居て門前から離れている時は、二の槍・新手を本人の脇へ突いて出し、二十四歩内で斬り掛かる（数と強さは同じ・?apx k05y4 で前）
function k05AimAtMe(P, far) {
  if (!far || !P || (typeof window !== 'undefined' && window.__apx?.k05y4)) return null;
  if (dist(P.pos, GATE) >= 34) return null;
  return { x: Math.max(GATE.x + 3, P.pos.x + 1.5), z: P.pos.z };
}
const WP7_N = { x: 80, z: -15 };                // 町屋の北を東へ抜けてから南へ回る
const WP7 = { x: 79, z: -2 };                   // ⑦で西岸へ向かう時の中継（俵の山の西・町屋の東）
const TOWN_EXIT = { x: 72, z: -14 };          // 町屋を抜けて荷駄・神川へ出る道
const INNER_N = { x: -8, z: -48 }, INNER_E = { x: 4, z: -48 };
const INNER_S = { x: 4, z: -20 }, INNER_GATE = { x: 16, z: -20 };
const INNER_MOUTH = { x: 16, z: GATE.z };
const NIMON = { x: 10, z: -23 };                // ?siege1227=1：枡形の奥の二の門（東向き）
const UMEMON = { x: GATE.x, z: GATE.z + 22 };   // ?siege1227=1：門の南の塀の裾の埋門（はしごの組の横腹へ突いて出る口）
// 01/02 kaito2 フル乙（?siege1227=1 の時だけ効く・?k0102ul=0 で前）：はしごの掛け所（門から南北へ 17.5m）の立ち所は、見上げの櫓台（miageKoguchi・門から 11.8m・台の半分 4m＋裾 1m）の石垣の裾から 0.5m。
//   本人がそこへ着くと、後ろの目が石垣の面を 0.5m でかすめ、石が宙に浮いた板の列に見えた。掛け所を裾から 2m より離す（南は埋門の口との間・北は塀の続き）。docs/specs/k0102_ueda_ishi.md
const K0102UL = !/[?&]k0102ul=0\b/.test(globalThis.location?.search || '');
// 1/02 11 UTC クラウド 上田の持ち主（act --mobile 1111 の足跡「行き先の印に着いても六秒なにも起きない」二つ）：
//   ①347秒：力攻めの二の門の段の印（枡形の内 14,-23）を、本人は塀の外 (24,-24) から十m 先の塀越しに見て立ち往生した＝印が塀の内で、塀の外の本人に門の口を通す道を示していなかった。
//     塀の外に居る時は、門の前（GATE_EXIT）→門の口（INNER_MOUTH）を通して示す（段・敵・数は同じ）
//   ②497秒：逆襲の段で本人が門の外の退き所（37,-30）に着いたが、逆襲の手は門の前に留まり二十m 内に敵が無く、段は時（四十五秒）で締まるまで静かだった。
//     退き所の十二m 内で二十m 内に戦える敵が二秒無ければ、逆襲の二手を本人の居る所へ追わせ、昌幸が一声（数と強さは同じ）。?k0102ar=0 で前。docs/specs/k0102_ueda_arrive.md
const K0102AR = !/[?&]k0102ar=0\b/.test(globalThis.location?.search || '');
// 1/02 13 UTC クラウド 上田の持ち主（act --mobile 1154 の足跡：崩れた真田の逆襲の手が、敵の重心から離れ大将（本丸の奥）の向きへ逃げ、本丸を走り過ぎて城の西の塀 (-40,-20) に重なった）：
//   足跡 1319（POSLOG 一秒）で根が分かった：逆襲の二手は生まれた時から二十五人とも城の西の塀の外 (-46〜-41) に居て、十四〜十六人が百秒そこに貼り付いた＝
//   共通の K1228①（bhelp.js・本人の 80m 内の湧きは見えない所へ移す）が、狭い城の内（どこも門前の本人の 80m 内）から「組の背＝西」の塀の外へ移していた。
//   逆襲の二手は本丸の口（西の土塀の陰）から突いて出る組なので、その二手を作る間だけ移しを外す（戦の def.k1228Off・数と強さは同じ）。
//   あわせて崩れたら、兵ごとの退き道を門の外→門の内→本丸の庭（C の東四m）で止める（西へ走り過ぎて塀に当たらない）。?k0103ctr=0 で前。docs/specs/k0103_ueda_ctrflee.md
const K0103CTR = /[?&]k0103ctr=1\b/.test(globalThis.location?.search || '');   // 1/02 14 UTC：bot 一本・重さの帳 未のため既定は切（陰の旗）。三本続けてと gate が通れば既定で入へ
// 1/02 15 UTC クラウド 上田の持ち主（14:35 の残り：?k0103ctr=1 の三本 1343 で、生まれた直後の二〜四秒 6・11 人が x -37〜-40＝西の塀の際へ寄った）：
//   根＝共通の「見える所に湧かせない」ずらし（battle.js guardSpawn）が、カメラ（門の東）から離れる向き＝西へ 20〜30m ずらし、本丸の口 (-10,-46) を西の塀の際へ出していた。
//   直し＝逆襲の二手だけ、ずらしの候補を西の塀の内 4m より東（x > -32）かつ城の内に限る（g.spawnPointOK の口・共通の battle.js は触らない・数と強さは同じ）。
//   候補が無ければ元の出所（本丸の口）のまま。?k0103ctr=1 の時だけ効く（既定は切のまま）。docs/specs/k0103_ueda_ctrflee.md
const K0103CTR2 = K0103CTR && !/[?&]k0103ctr2=0\b/.test(globalThis.location?.search || '');
const ctrSpawnOK = (x, z) => x > -32 && x < 18 && z > -58 && z < -2;
const CTR_HOME = [C.x + 4, C.z], CTR_IN = [GATE.x - 12, GATE.z], CTR_OUT = [GATE.x + 7, GATE.z];
const LAD_N = K0102UL ? 19.5 : 17.5, LAD_S = K0102UL ? 19 : 17.5;
const MASA_HOME = { x: C.x - 3, z: C.z - 9 };   // ?siege1227=1：昌幸は本丸の奥（kaito 12/27「真田昌幸が城外の石垣の前に一人→本丸の奥へ」）
const GATE_EXIT = { x: GATE.x + 7, z: GATE.z };
const LURE = [{ x: 72, z: -70 }, { x: 63, z: -80 }, { x: 55, z: -92 }, { x: 47, z: -103 }, { x: 46, z: -117 }];   // 誘いの退き道（田の畦→林の間の細い道）
const TRAP = { x: 47, z: -103 };               // 林と林の間で道が狭まる所（左右に伏兵）
const OUT = { x: 66, z: -72 };                 // 囲みを抜けて戻る田
const RAID = { x: 74, z: 30 };                 // 荷駄を襲う真田の出る所（尼ヶ淵の岸の藪）
const MARCH = wp(150, 92);                     // 中山道（木曽路）へ向かう道の先
const FORD_E = wp(132, 4);                    // 浅瀬を渡り切った東岸。行軍先へ斜めに渡って深みに入らない
const STEP_TEXT = ['',
  '北の田で、城から出た真田勢を退けろ',
  '北の林へ退く真田勢を追撃せよ',
  '伏兵の囲みを抜け、北の田まで戻れ',
  '上田城の大手門へ寄せよ',
  '城下の東で、後方の荷駄を救え',
  '上田攻めを止め、神川の岸に兵をまとめよ',
  '神川を渡り、中山道を西へ急げ'];
const LAST = STEP_TEXT.length - 1;
// その日動かなかった徳川の家（榊原の二の手・染屋台の秀忠の本陣・控えの仙石・森・酒井・菅沼・後詰の奥平・本多康重・戸田・砥石の信幸）。def.sayu.still と下の histStay で使う
const UEDA_STILL = /榊原|秀忠|仙石|森忠政|酒井|菅沼|奥平|本多康重|戸田|信幸|信之|控え|後詰|荷駄|砥石/;
// 布陣図の囲み・控えの備（fujin_layout.js の ueA〜ueI）。def.fujinWakeHold・def.allOutSkip・下の histStay で使う
const UEDA_RING = /^(染屋台の|城の南の野の備|城の北を囲む備|城の北西を囲む備|北の田の奥の徳川勢|神川の東の)/;
const PIN_NAMES = ['', '北の田', '北の林', '北の田', '大手門の前', '城下の東の荷駄', '神川の岸', '中山道'];
// 段ごとの刻限（秒）：途中は味方の働きで次へ進み、最後は街道へ進んだ事も確かめる（札には出さない）。
// 最長の道筋でも共通の十八分より前に撤収できる余裕を残す（導入・行軍・締めを含む）。
const STEP_MAX = [0, 150, 130, 100, 110, 150, 120, 120];   // 段4：130→110（11/29 08:15 クラウド 上田の持ち主：せっかち --mobile で本人が門前を離れ、門前の数え（reAt）が進まず段4が百三十秒・討ち0。門前の決まりは遅い回でも五十五＋五十二秒で締まるので、それより長い待ちだけを切る）。 段4：160→130（11/18 16:25 クラウド 上田の持ち主：act bot で段4が百五十〜百六十秒・戦が八分半を超えた）。200→160（11/18 クラウド 上田の持ち主：act bot が門の前へ着かないまま二百秒待つ回があった。よい回は75〜115秒）

const XY = 4, DEM0 = demSample(DEM, C.x * XY, C.z * XY);
function height(x, z) {
  x = ux(x);   // K834：伸ばした所は絵図の地形を引き伸ばす（城と町の間は同じ x）
  let h = (demSample(DEM, x * XY, z * XY) - DEM0) * 0.4;
  h += 0.18 * Math.sin(x * 0.05) * Math.cos(z * 0.04);
  // 城の南は尼ヶ淵の崖（千曲川の分流が段丘を削った。「尼ヶ淵城」の名の元。八の3：地形が守り）
  const cz = Math.min(1, Math.max(0, (z - 9) / 7)), cx = Math.min(1, Math.max(0, (40 - x) / 16));
  h -= 3.4 * cz * cz * (3 - 2 * cz) * cx + gakeFukasa(x, z);
  // 東の土塀の内の土塁（武者走り）：塀の内に高さ 2m ほどの土の段。鉄砲衆がその上から塀越しに撃つ（critic60：塀の内の鉄砲衆が撃たない）。
  //   大手門の口（|z| < 5）は切る（打って出る道）
  const rx = x < GATE.x - 1.8 ? (x > GATE.x - 8 ? 1 : Math.max(0, 1 - (GATE.x - 8 - x) / 3)) : Math.max(0, 1 - (x - (GATE.x - 1.8)) / 1.2);
  const rz = Math.min(1, Math.max(0, (Math.abs(z - GATE.z) - 5) / 2)) * Math.min(1, Math.max(0, (29 - Math.abs(z - GATE.z)) / 2));
  if (rx > 0 && rz > 0) { const k = rx * rz; h += 2.1 * k * k * (3 - 2 * k); }
  return h;
}
// 田（畦で区切った一枚ずつ）。北の田は刈りかけ：北の半分は稲が立ち、南の半分は刈った後の株と稲架
function paddy(x, z) {
  if (x < 48 || x > 100 || z < -92 || z > -46) return 0;
  if (dist({ x, z }, LANE_A) < 8 || dist({ x, z }, START) < 6) return 0;
  const a = Math.abs(((x - 48) % 13) - 6.5), b = Math.abs(((z + 92) % 11.5) - 5.75);
  return a > 5.9 || b > 5.15 ? 0 : 1;
}
const riceAt = (x, z) => z < -73 && paddy(x, z) > 0.6;

// 生存と戦える人数を分ける。倒れた兵や後送中の兵を接敵・射撃・隊の戦力に数えない。
const canFight = (u) => u.alive && !u.gone && !u.fleeing && !u.downed && !u.dying && !u.woundOut && !u.rearWound && !u.evacuatedWound;
const live = (g) => g && g.units.some(canFight);
const aliveN = (g) => (g ? g.units.reduce((n, u) => n + (canFight(u) ? 1 : 0), 0) : 0);
// 段4 門の槍の残り（二の槍がまだ門の内なら、出る前の数を足す）
const yariLeft = (F) => aliveN(F.yari) + (F.yariB ? aliveN(F.yariB) : Math.max(0, F.w4N - (F.yari ? F.yari.units.length : 0)));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// 東の塀の外や西の塀の向こうを城内に数えると、退路が塀を横切ってしまう。
const insideCastle = (p) => p.x > C.x - 30 && p.x < GATE.x && p.z > GATE.z - 30 && p.z < GATE.z + 30;
// 12/27 ?siege1227=1：力攻めの段取りが動いている間（段4 の中。門前の槍の後〜虎口を取るまで）
const s27Act = (F) => !!(F && F.s27 && !F.s27.done);
// 誘いの退き道（田→林の間の細い道）からの距離。道の上には木を立てない
function lureRoad(x, z) {
  let m = 1e9, a = KARI;
  for (const b of LURE) {
    const vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz, t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / L2));
    m = Math.min(m, Math.hypot(x - a.x - vx * t, z - a.z - vz * t)); a = b;
  }
  return m;
}
// 真田の兵も黒い具足（赤備えは大坂の陣の時。AV1）。徳川の諸隊はそれぞれの家の旗
//   旗の鍵 'sanada' は赤備えの家（armor_uniform の RED_HOUSE）として胴と陣笠を朱にするので、この戦は別の鍵で持ち、
//   描く時だけ六文銭へ替える（def.flagEra。critic60：門の前の真田の足軽が真っ赤な胴と陣笠）
const SA = { flag: 'sanada1600', mon: 'sanada', armor: 0x221e1b };   // 胴・陣笠の紋も六文銭（前は隊の家の豊臣の桐。K365 11/18）。紋は赤備えの決まり（RED_HOUSE は旗の鍵だけを見る）に掛からない

// ---- 刈りかけの田の稲と稲架（ここだけの形。絵の板でなく、細い葉と穂の束の形） ----
let RICE_MAT = null, STRAW_MATS = null;
// 一株：根元で束ねた細い葉が狭い V に立ち、上で重い穂が外へ弓なりに垂れる（葉は黄土、穂は明るい藁色）
function riceClump(nLeaf = 9, nEar = 4) {
  const parts = [], col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  for (let i = 0; i < nLeaf; i++) {
    const a = (i / nLeaf) * Math.PI * 2 + (i % 3) * 0.3, lean = 0.05 + (i % 4) * 0.045, h = 0.8 + (i % 3) * 0.1;
    const g = new THREE.ConeGeometry(0.013, h, 3, 1, true); g.translate(0, h / 2, 0); g.rotateZ(lean); g.rotateY(a); parts.push(col(g.toNonIndexed(), i % 2 ? 0x9a8650 : 0x8f7f4c));
  }
  for (let i = 0; i < nEar; i++) {
    const g = new THREE.CylinderGeometry(0.022, 0.008, 0.3, 3, 1, true); g.translate(0, -0.15, 0); g.rotateZ(-2.35 - (i % 2) * 0.25); g.translate(0.03, 0.9 + (i % 2) * 0.06, 0); g.rotateY(i * 1.6 + 0.5);
    parts.push(col(g.toNonIndexed(), 0xd2b874));
  }
  const m = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return k05DropFlat(m);
}
// 12/12 クラウド 上田の持ち主（重さ・全アカウントの最優先）：draw_probe（iPhone 横・高・60秒）で上田は一コマ 107万三角、うち刈田の稲が 35万。
//   先の閉じた円錐（葉）は一段ごとに二枚の三角を作り、先の一枚は面の無い潰れた三角（三点のうち二点が先の一点）。
//   形の無い三角を外す（一株 78→51 三角・見た目は同じ）
function k05DropFlat(g) {
  const P = g.attributes.position.array, C = g.attributes.color?.array, N = g.attributes.normal?.array, n = P.length / 9, keep = [];
  const eq = (a, b) => Math.abs(P[a] - P[b]) < 1e-6 && Math.abs(P[a + 1] - P[b + 1]) < 1e-6 && Math.abs(P[a + 2] - P[b + 2]) < 1e-6;
  for (let t = 0; t < n; t++) { const a = t * 9; if (!(eq(a, a + 3) || eq(a + 3, a + 6) || eq(a, a + 6))) keep.push(t); }
  if (keep.length === n) return g;
  const out = new THREE.BufferGeometry();
  for (const [name, src] of [['position', P], ['normal', N], ['color', C]]) {
    if (!src) continue;
    const a = new Float32Array(keep.length * 9);
    keep.forEach((t, i) => a.set(src.subarray(t * 9, t * 9 + 9), i * 9));
    out.setAttribute(name, new THREE.BufferAttribute(a, 3));
  }
  g.dispose();
  return out;
}
function riceField(rt) {
  const W = rt.world, pts = [], low = SETTINGS.quality === 'low';
  const sx = low ? 0.62 : 0.44, sz = low ? 0.6 : 0.42;
  for (let z = -91.5; z < -73; z += sz) for (let x = 48.5; x < 100; x += sx) if (riceAt(x, z)) pts.push([x + (Math.sin(x * 7.1 + z) * 0.06), z + Math.cos(z * 5.3 + x) * 0.06]);
  if (!pts.length) return;
  RICE_MAT ||= new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });
  // 12/12 20:55 UTC クラウド 上田の持ち主（重さ・全アカウントの最優先）：draw_probe（iPhone 横 874×402・高・SEED=1・62秒＝段1 刈田）で
  //   一コマ 127万三角のうち稲が一つの束で 23万（五千株を全部、本人から六十m 先の株まで一株 51 三角で描いていた）。
  //   田を八つの区（4×2）に分けて画面の外の区は描かず、三十m より遠い区は葉四本・穂二本の軽い株（一株 約二割）に替える（THREE.LOD）。
  //   近い株の形・株の数・並び・色は同じ（?apx k05ricelod で前の一つの束）
  if (typeof window !== 'undefined' && window.__apx?.k05ricelod) {
    const geo = riceClump(), im = new THREE.InstancedMesh(geo, RICE_MAT, pts.length);
    const d = new THREE.Object3D(), c = new THREE.Color();
    pts.forEach(([x, z], i) => {
      d.position.set(x, W.heightAt(x, z) - 0.03, z); d.rotation.set(0, (i * 2.399) % 6.28, 0);
      const s = 0.85 + ((i * 7919) % 100) / 330; d.scale.set(s, s * (0.95 + ((i * 31) % 10) / 60), s); d.updateMatrix(); im.setMatrixAt(i, d.matrix);
      im.setColorAt(i, c.setScalar(0.88 + ((i * 17) % 10) / 45));
    });
    im.userData.noFreeze = true;
    rt.scene.add(im);
    return;
  }
  const geoHi = riceClump(), geoLo = riceClump(4, 2), NX = 4, NZ = 2, X0 = 48.5, X1 = 100, Z0 = -91.5, Z1 = -73;
  const cells = Array.from({ length: NX * NZ }, () => []);
  pts.forEach(([x, z], i) => { const cx = Math.min(NX - 1, Math.max(0, Math.floor(((x - X0) / (X1 - X0)) * NX))), cz = Math.min(NZ - 1, Math.max(0, Math.floor(((z - Z0) / (Z1 - Z0)) * NZ))); cells[cz * NX + cx].push(i); });
  const d = new THREE.Object3D(), c = new THREE.Color();
  for (const ids of cells) {
    if (!ids.length) continue;
    let mx = 0, mz = 0; for (const i of ids) { mx += pts[i][0]; mz += pts[i][1]; } mx /= ids.length; mz /= ids.length;
    const my = W.heightAt(mx, mz), lod = new THREE.LOD();
    lod.position.set(mx, my, mz);
    for (const [geo, far] of [[geoHi, 0], [geoLo, 30]]) {
      const im = new THREE.InstancedMesh(geo, RICE_MAT, ids.length);
      ids.forEach((i, k) => {
        const [x, z] = pts[i];
        d.position.set(x - mx, W.heightAt(x, z) - 0.03 - my, z - mz); d.rotation.set(0, (i * 2.399) % 6.28, 0);
        const s = 0.85 + ((i * 7919) % 100) / 330; d.scale.set(s, s * (0.95 + ((i * 31) % 10) / 60), s); d.updateMatrix(); im.setMatrixAt(k, d.matrix);
        im.setColorAt(k, c.setScalar(0.88 + ((i * 17) % 10) / 45));
      });
      im.computeBoundingSphere();
      im.userData.noFreeze = true;
      lod.addLevel(im, far);
    }
    lod.userData.noFreeze = true;
    rt.scene.add(lod);
  }
}
const K1756HA_OFF = /[?&]k1756ha=0(&|$)/.test(globalThis.location?.search || '');
// 稲架（はさ）：杭を組み、横木に刈った稲束を掛けて干す。束は横木の両側へ厚く垂れて、遠くからは藁の壁に見える（critic60：尖った束が馬防柵に見えた）
function hasaK(rt, x, z, rot = 0, len = 9, solid = true) {
  const W = rt.world, wood = [], straw = [[], [], []];
  if (solid) solidRect(x, z, len + 0.4, 0.8, rot);
  const n = Math.max(2, Math.round(len / 2.3));
  for (let i = 0; i <= n; i++) {
    const lx = (i / n - 0.5) * len;
    for (const s of [-1, 1]) { const p = new THREE.CylinderGeometry(0.05, 0.06, 2.5, 5); p.rotateX(s * 0.16); p.translate(lx, 1.2, s * 0.2); wood.push(p); }
  }
  const tiers = [0.75, 1.25, 1.75];
  for (const y of tiers) {
    const bar = new THREE.CylinderGeometry(0.035, 0.035, len + 0.4, 5); bar.rotateZ(Math.PI / 2); bar.translate(0, y + 0.05, 0); wood.push(bar);
    // K1756-118（文句表「黄土色の市松の壁が積み木の塀に見える」）：隙間なく並べた板を三色で順に塗ると市松の壁になった。
    //   横木で束ねて裾の開いた稲束を、間を空けて掛ける（三角は前より少ない・?k1756ha=0 で前の板）
    for (let k = 0, lx = -len / 2 + 0.1; lx < len / 2 - 0.05; k++, lx += (K1756HA_OFF ? 0.15 : 0.3)) {
      for (const s of [-1, 1]) {
        const h = 0.62 + ((k * 7) % 5) * 0.03;
        const b = K1756HA_OFF ? new THREE.BoxGeometry(0.17, h, 0.09) : new THREE.CylinderGeometry(0.045, 0.17, h, 5, 1, true).scale(1, 1, 0.55);
        b.translate(0, -0.3, 0); b.rotateX(s * (0.16 + ((k * 3) % 4) * 0.03)); b.rotateZ(((k * 11) % 7 - 3) * (K1756HA_OFF ? 0.025 : 0.05)); b.translate(lx + (K1756HA_OFF || s < 0 ? 0 : 0.13), y + 0.06, s * 0.05);
        straw[K1756HA_OFF ? (k + (s > 0 ? 1 : 0)) % 3 : Math.floor(Math.abs(Math.sin(k * 12.9 + y * 7 + s) * 997)) % 3].push(b);
      }
    }
  }
  // 11/21 K564：稲架一つで木と藁三色の四つの網・材質も毎回新しく作っていた（三基で十二回描く・影でさらに倍）。
  //   色を頂点に持たせて一つの網・一つの材質にまとめる（形と色は同じ）
  STRAW_MATS ||= new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.93 });
  const tint = (L, hex) => { const c = new THREE.Color(hex); return L.map((g) => { const n = g.toNonIndexed(); g.dispose(); const k = n.attributes.position.count, a = new Float32Array(k * 3); for (let i = 0; i < k; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n; }); };
  const parts = [...tint(wood, 0x5c4a34), ...straw.flatMap((L, i) => tint(L, [0xb39a58, 0xa88f4e, 0xbfa766][i]))];
  const grp = new THREE.Mesh(mergeGeometries(parts), STRAW_MATS);
  parts.forEach((g) => g.dispose());
  grp.position.set(x, W.heightAt(x, z), z); grp.rotation.y = rot;
  grp.castShadow = true; grp.receiveShadow = true;
  rt.scene.add(grp);
}
// 繋いだ駄馬（荷鞍・左右に振り分けた俵・上に一俵）。馬の部品と荷を材質ごとに結合し、頭数ぶんを一つの束で描く（毎コマの手間は無い）
function k05PackHorses(rt, spots) {
  const W = rt.world, h = buildHorse(horseStyleFor(41, 0, 'tokugawa'));
  const LP = [];
  const col = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const box = (w, hh, d, x, y, z, hex) => LP.push(col(new THREE.BoxGeometry(w, hh, d).translate(x, y, z), hex));
  const bale = (x, y, z, rz, hex) => { const g = new THREE.CylinderGeometry(0.19, 0.19, 0.62, 9); if (rz) g.rotateZ(rz); else g.rotateX(Math.PI / 2); LP.push(col(g.translate(x, y, z), hex)); };
  box(0.62, 0.1, 0.7, 0, 1.62, 0, 0x5a4630);
  for (const sx of [-1, 1]) { bale(sx * 0.4, 1.48, 0, 0, 0xc8b078); box(0.04, 0.42, 0.05, sx * 0.3, 1.5, 0.18, 0x6a5a3a); box(0.04, 0.42, 0.05, sx * 0.3, 1.5, -0.18, 0x6a5a3a); }
  bale(0, 1.86, 0, Math.PI / 2, 0xbaa46e);
  const loadGeo = mergeGeometries(LP.map((g) => g.toNonIndexed()));
  for (const g of LP) g.dispose();
  const load = new THREE.Mesh(loadGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  (h.children[0]?.children[0] || h).add(load);
  h.updateMatrixWorld(true);
  // 近い時（二十八m 内）は細かい形、遠い時は粗い形（兵の馬と同じ二つの形）。THREE.LOD が描く時に選ぶ
  const cx = spots.reduce((t, p) => t + p[0], 0) / spots.length, cz = spots.reduce((t, p) => t + p[1], 0) / spots.length;
  const lod = new THREE.LOD(); lod.position.set(cx, 0, cz);
  const place = new THREE.Object3D();
  for (let level = 0; level < 2; level++) {
    const byMat = new Map();
    h.traverse((m) => {
      if (!m.isMesh || !m.visible) return;
      const geo = m.userData.lod ? m.userData.lod[level] || m.userData.lod[0] : m.geometry;
      if (!geo) return;
      let g = geo.clone().applyMatrix4(m.matrixWorld);
      if (g.index) g = g.toNonIndexed();
      if (!byMat.has(m.material)) byMat.set(m.material, []);
      byMat.get(m.material).push(g);
    });
    const grp = new THREE.Group();
    for (const [mat, list] of byMat) {
      const keys = Object.keys(list[0].attributes);
      const same = list.filter((g) => Object.keys(g.attributes).length === keys.length && keys.every((k) => g.attributes[k]));
      const geo = same.length ? mergeGeometries(same) : null;
      for (const g of list) g.dispose();
      if (!geo) continue;
      const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
      spots.forEach(([x, z, r], i) => { place.position.set(x - cx, W.heightAt(x, z), z - cz); place.rotation.set(0, r, 0); place.updateMatrix(); mesh.setMatrixAt(i, place.matrix); });
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      grp.add(mesh);
    }
    lod.addLevel(grp, level ? 28 : 0);
  }
  rt.scene.add(lod);
  // 馬の胴の長さほどの当たり（兵も本人も馬を通り抜けない・K168）
  for (const [x, z, r] of spots) solidRect(x, z, 0.8, 2.3, r);
}
const camBlock = (o) => { o.traverse((m) => { if (m.isMesh) m.userData.camBlock = true; }); return o; };
const dress = (look) => (list) => list.map((s) => ({ ...s, o: { ...look, ...(s.o || {}) } }));
const saD = dress(SA), tkD = dress({ flag: 'tokugawa' }), hoD = dress({ flag: 'honda' }), okD = dress({ flag: 'okubo' }), skD = dress({ flag: 'sakakibara' }), maD = dress({ flag: 'kashiwa' });
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uG = (n) => ({ type: 'gun', n }), uB = (n) => ({ type: 'bow', n });
const bu = (name, o = {}) => ({ type: 'busho', n: 1, o: { name, invuln: true, horse: true, ...o } });
const PIN = { x: 0, z: 0, r: 8, hide: 6, hideDistance: 0, always: true, silent: true, enemy: false, unit: null, follow: false, fire: false, gate: false, defend: false, waiting: false, arrived: false, area: false, route: false };

const k05_ueda = {
  resumeSteps: 7,   // 戦の途中の保存（battle_checkpoint.js）：段の始まりを toStep(①〜7) を順に流して作り直す
  // 身の回りの合戦の跡（timeslip_field.js）。上田：九月初め（今の十月）の刈田。乾いた土、稲を刈った後の黄土の草、神川の岸の葦
  timeslip: {
    drawGround: true, maxSlope: 0.22,   // 通し確認：落ちた槍と幟を描く地面に据え、急な岸には置かない。
    wet: 0.15, dust: 0.6, trample: 0.3, debris: 1.1, arrows: 0.9, reeds: 0.4,
    grass: 0xb3a17c, grassTints: [0xffffff, 0xeee1c7, 0xd9c9a8], grassH: 1, grassLift: 0.2, grassShape: 'blade', tallGrass: 0.7,
    flagColors: [0xe6dfcc, 0x24211e, 0x5a4a36],
  },
  spawn: { x: START.x, z: START.z, heading: -Math.PI * 0.75 },
  minutes: 17,
  flagEra: { sanada1600: 'sanada', sakakibara: '榊原の日輪無' },   // 真田の兵の旗の鍵（SA）を六文銭で描く
  noWake: true,
  // 11/28 12:50 クラウド 上田の持ち主（歴史好き bot --mobile が段4の門前 (40,-30) で命四割を切った後、165・167・174秒と九秒に三発を塀の内から受けて倒れた）：
  //   10:55 の「四割を切ったら塀の内の組の fire を止める」は、共通の closeShot が「撃つなの組でも四十五歩内の本人には撃つ」で素通りしていた。
  //   この戦では撃つなの下知を本人にも守らせ、四割を切った間に本人へ撃つのは wallFire の二十四秒に一発だけにする
  strictFireOrders: true,
  // 12/05 16:05 クラウド 上田の持ち主（act bot --mobile 描かず 1557 が段5の荷駄で、命五割を切った後も「荷駄を襲う真田の小隊」「岸の藪から撃つ真田の二の手」の鉄砲28を
  //   313・328秒に受けて倒れた＝この戦で組ごとに決めた本人への倍（dmgMultPlayer 〇・五・〇・三五・門の槍の〇・五ほか）は、弾には一発二割の床（player_hurt の takeBullet）で効いていなかった）：
  //   戸次川・信貴山と同じく def.gunGroupMult を立て、組の本人への倍を弾の傷にも掛ける（半分まで・軽くする向きだけ。敵の数・狙い・撃つ間は変えない）
  gunGroupMult: true,
  // 11/21 クラウド 上田の持ち主（描かずの足跡：全戦共通の K457 の起こし（fujin_wake.js）が開戦十秒から城の北・南の野の備と後詰を起こし、
  //   大手門の前 (24,-31) へ六十人余りが詰めて、打って出た真田の小隊三十二人は門を出た所で九秒に十四人討たれ、刈田（本人）へ一人も来なかった＝段1の本人の討ち取り0）：
  //   史実は城の兵が刈田の衆へ打って出た所。伏兵の段（段3）までは徳川の塊を持ち場に置く（真田の塊は起こす。段3からは徳川も起こす）
  // 11/28 14:20 クラウド 上田の持ち主（歴史好き bot 140秒「棒立ち」大久保の後詰 一の手[move]5・286秒 大久保の後詰 二の手 n=4 が (63,-4) で move のまま）：
  //   神川の向こうの後詰（大久保・本多・山内）は段3で起こされて城下へ寄せ、数人ずつ町屋の道で止まった。史実も後詰は神川の東に控えた。段7の行軍の下知（_uedaLegAt）までは持ち場に置く
  moreSkipHeld: true,   // 11/28 22:05：続きの段の加勢に、持ち場に留める後詰を選ばない（tokugawa_more.js の friendsNear）
  // 11/28 22:40 クラウド 上田の持ち主（act --mobile 451秒「一点に重なる」染屋台の榊原 一の手[attack]7 (225,66)）：染屋台の五つは秀忠の本陣に控えた諸隊。共通の起こしで尾根を下り一点に重なった→起こさない
  //   23:15 同上（act --mobile 496秒「一点に重なる」城の南の野の備 東 二 が (85,98) の持ち場から百六十歩離れ城の北西 (-1,-39) へ）：布陣図の囲み・控えの備（fujin_layout.js の ueA〜ueI）も起こさない
  fujinWakeHold: (rt, g) => g.team === 0 && ((rt.flags.step ?? 0) < 3 || /^(染屋台の|城の南の野の備|城の北を囲む備|城の北西を囲む備|北の田の奥の徳川勢|神川の東の)/.test(g.name || '') || /^(大久保|本多|山内)の後詰/.test(g.name || '') && g._uedaLegAt == null),
  // 12/19 07:50 クラウド 上田の持ち主（act bot 0700・0704：段6・7 に布陣図の囲み・控えの備が共通の全力（all_out.js）で城の前・染屋台の尾根へ寄せ、
  //   511秒 (39,17) で『敵を前に20秒止まった』が7回）：histStay は締めの間に外れ効かなかった → 全力の寄せから名で外す（all_out.js の def.allOutSkip）
  allOutSkip: (rt, g) => g.team === 0 && /^(染屋台の|城の南の野の備|城の北を囲む備|城の北西を囲む備|北の田の奥の徳川勢|神川の東の)/.test(g.name || ''),
  noFrontFill: true,      // 見せかけの軍勢を重ねない（AA・AF・AP9・AQ6）。見える兵は全部本物
  noDistantBattle: true,
  noLeaderFollow: true,    // 行き先の印は段ごとの一つだけ
  // 11/18 17:20 クラウド 上田の持ち主（描かずの足跡：本人の六歩内に敵が五〜十三人いても、共通の家臣の受け（ally_cover・命の多少に関わらず七歩内の敵を味方へ向け直す）が
  //   溜めを毎秒消し、八分で本人へ届いた刃が0＝受けた傷は鉄砲だけ。act bot「重く斬り合いたい」）：命が六割を切るまでは本人が自分で斬り結ぶ
  allyCover: { below: 0.6 },
  goalSignOnly: true,     // 近くの敵の案内で持ち場の印を消さず、到着後も段が済むまで残す。
  goalSignTriangle: true,
  keepBattleSigns: true,  // 行き先の印を出している間も、両軍の数と武将名を残す。
  compactIntro: true,
  introText: () => '小さな上田城の前に、徳川秀忠の三万八千。城から出る真田を退け、美濃へ急げ。',
  stageGoalsOnly: true,    // 右上は五つの段だけ（「敵を何人討つ」で埋めない。三の1）
  goalsVisibleRows: 5,     // 七つの目標のうち今の五つを並べる（物差し十三の1。共通の既定は三つ）
  forceBarAlways: true,   // 冒頭の会話中も移動中も、三万八千対二千五百の人数の棒を隠さない。
  hideGuideSteps: true,
  noYaguraTask: true,
  // 右上は今の段を番号付きで（始まりの話の間も①。「味方の旗へ」に替えない。三の3・十の1）
  // 12/12 クラウド 上田の持ち主（重さ・引っかかり）：門前の段4に本人が物見櫓・隅櫓へ寄った一コマで、その中を組み 58ms 止まっていた
  //   （描かず・iPhone 見なし・act bot・sub_prof の印で nakaTick）→読み込みの間に五棟とも組む（naka.js nakaPrepare・本能寺・小牧と同じ手・?nonakapre で前）
  nakaPre: [[19, -58], [19, -2], [-38, -58], [-4, -44], [-4, -14]],
  missionHeading: (rt) => { const st = Math.min(LAST, Math.max(1, rt.flags.step || 1)); return siege1227On() ? '①②③④⑤⑥⑦'[Math.max(0, st - 4) + (st > 4 || s27Act(rt.flags) ? 1 : 0)] + (s27Act(rt.flags) ? rt.flags.s27.text() : STEP_TEXT[st]) : '①②③④⑤⑥⑦'[st - 1] + STEP_TEXT[st]; },      // 隅櫓・物見櫓を目標にしない（城は落とさない戦。右上は六つの段だけ・十の1）
  depth: DEPTH,
  lethal: { max: 4, firstAt: 80, gap: 50 },   // 命懸けの戦場（docs/lethal_howto.md）：門の前の流れ弾・組頭の突然の討死
  fearKind: { kind: '城下の罠', note: '小路と門の前で四方から撃たれる', w: { flank: 1.6, losses: 1.3 }, line: '門の上から撃たれておるぞ！' },
  noCouriers: true,
  noTaisho: true,
  noReserve: true,
  // 真田の出撃・伏兵・荷駄襲撃・信繁の一撃と、徳川の二の手は段ごとに動かす。
  // 共通の新手を重ねると城内の折れ道で密集し、撤収後も射手が町屋に残る（11/14 感想の二件）。
  ownReserve: true,
  noTaishoRaid: true,
  // 12/07 クラウドか K781：左右・奥の備（sayu_army.js）を布陣図（docs/fujin/k05_ueda.md）どおりに。
  //   斬り合ったのは刈田で誘われた牧野・城下へ寄せた本多忠政の先手・大久保忠隣の一の手 × 打って出た昌幸の手と虚空蔵山の信繁の伏兵。
  //   榊原の二の手・染屋台の秀忠の本陣・控えの仙石・森・酒井・菅沼・後詰の奥平・本多康重・戸田は動かず、砥石の信幸は城を受け取っただけ＝二線に立たせる。
  //   ⑥⑦の神川の岸へ退く段は、攻めを止めた後なので翼を立てない
  sayu: {
    on: (rt) => { const s = rt.flags.step || 0; return s >= 1 && s <= 5; },
    first: /牧野|本多忠政|大久保|真田昌幸|真田信繁|昌幸|信繁/,
    still: (name) => UEDA_STILL.test(name),
  },
  foeMarks: true,
  enemyTriangleSigns: true, // 行き先を示す間も、見える真田の兵を共通の赤い▼で識別する。
  enemyTriangleAll: true,   // 遠くで重なる真田兵や行き先の近くの兵も、所属の印を間引かない。
  // 11/18 19:55 UTC クラウド 上田の持ち主 ⑥（gate4 写真 中前・中右・中左：段5 荷駄の場で赤い▼が十あまり横に並び、兵より印が目立った）：
  //   岩石城・根白坂と同じ形で、本人へ振りかかる敵と二十五m 内の近い六人だけに▼
  enemySignVisible: (rt, u) => {
    const me = rt.player.u, p = me.pos;
    if (rt._triT !== rt.t) {
      rt._triT = rt.t; const near = rt._triNear || (rt._triNear = new Set()); near.clear();
      // 12/01 K738 stall_kick 係 Mac（上田 alloc_prof の上位 enemySignVisible）：距離と兵を別の置き場に・番号読み・splice せず選んだ物を Infinity に（同じ順・同じ六人）
      const cd = rt._triD || (rt._triD = []), cu = rt._triU || (rt._triU = []); let n = 0;
      for (let i = 0, U = rt.army.units; i < U.length; i++) { const v = U[i]; if (!v.alive || v.team === me.team || v.isStruct) continue; const d = (v.pos.x - p.x) ** 2 + (v.pos.z - p.z) ** 2; if (d < 625) { cd[n] = d; cu[n] = v; n++; } }
      for (let k = 0; k < 6 && k < n; k++) { let bi = 0, bd = Infinity; for (let j = 0; j < n; j++) if (cd[j] < bd) { bd = cd[j]; bi = j; } near.add(cu[bi]); cd[bi] = Infinity; }
      cu.length = n;
    }
    // 荷駄の場は九人ほどが本人を的にする（u.target）ので、的にするだけでは足さない。今まさに振る者（atk）だけ足す（写真の直した後でも▼が十並んだ）
    return u.atk?.target === me || rt._triNear.has(u);
  },
  playerAtkMax: 3,
  playerTaken: 0.5,
  horseHurtMul: 0,         // 馬の命を戻す前に一撃で落馬し、馬が消える事も防ぐ（critic60 X17）
  playerRegen: 0.025,
  closeCombatAssist: true,
  noWinCrane: true,
  // 行き先のピン：段ごとに一つ（字は出さない）。場所は段ごとに決まっている（AW3）
  missionPin(rt) {
    const F = rt.flags;
    // 逆寄せの敵が退いた間は、済んだ行軍先を再び示さない。
    // 12/25 17 UTC クラウド 上田の持ち主（act --mobile 1643 の足跡：逆寄せの波が本人の五十m 余りに組まれた間、印が無く、本人は 646〜688秒の四十秒
    //   中山道の方（北東 192,95）へ歩いて敵0。波は後ろから追い付いただけ）：波の頭が本人の二十四m より遠い間は、行き先のピンを波の頭に置く（十四m 内へ寄れば消す。
    //   済んだ行軍先は前のとおり示さない。字も兵の数・強さも同じ・?k1225k05g=0 で前）
    if (rt._k780j && !rt._k780j.done && (rt._k780j.wave || rt._k780j.gap != null)) {
      const W = K1225K05G && rt._k780j.wave, g = W && W.g, me = rt.player?.u?.pos, c = g && !g.routed && (g.count || 0) > 2 && g.center?.();
      if (c && me) { const d = Math.hypot(c.x - me.x, c.z - me.z); if (d > 24) W.k05pin = true; else if (d < 14) W.k05pin = false; if (W.k05pin) { WPIN.x = c.x; WPIN.z = c.z; return WPIN; } }
      return null;
    }
    // 締めの台詞の間も行軍先を残す。結果の札が出るまでは本人が動ける。
    let p = KARI;
    if (F.step === 1) p = KARI;
    else if (F.step === 2) p = F._k05twPin || TRAP;   // 北の林の入口。逃げる隊の移動や全滅で行き先を動かさない。
    else if (F.step === 3) p = OUT;
    else if (F.step === 4) p = s27Act(F) ? F.s27.pin() : F.atFront || F.throughTown ? FRONT : F.laneEntered ? LANE_B : LANE_A;
    else if (F.step === 5) p = NIDA;
    else if (F.step === 6) p = FORD_W;
    else if (F.step === 7) p = F.crossedRiver && !(K1223R7 && rt.player?.u.pos.x < FORD_E.x - 3) ? MARCH : FORD_E;
    // 門内へ誘われた本人にも、土塀の開口から出る退路を示す。
    // 自動操作だけが家並みを避け、人には壁の向こうを指す案内にしない。
    const me = rt.player?.u.pos;
    let route = false;
    if (s27Act(F)) {   /* 力攻めの間は、城の内へ入るのが任務（退き口の案内を出さない） */
      if (K0102AR && me && !insideCastle(me) && insideCastle(p)) { p = Math.abs(me.z - GATE.z) < 3.5 && me.x < GATE_EXIT.x + 1 ? INNER_MOUTH : GATE_EXIT; route = true; }
    }
    else if (me && F.step >= 3 && insideCastle(me)) {
      route = true;
      if (me.x < 1 && (me.x < -2 || me.z < -42)) p = me.z > -45 ? INNER_N : INNER_E;
      else if (me.x < 12) p = me.z < -23 ? INNER_S : INNER_GATE;
      else p = Math.abs(me.z - GATE.z) > 3.5 ? INNER_MOUTH : GATE_EXIT;
    } else if (me && F.step >= 5 && !F.townExitReached && me.x < 76 && dist(me, p) > 20) {
      // 北の田や小路に残っていても、町屋を横切らず同じ小路から広場へ出る。
      // 門前から荷駄へ向かう者は、南の家（46,-18）の北を通る。
      // 小路の途中で z=-34 を越えただけでは荷駄へ向けない。
      // 出口→門前の広場→東の道を順に通り、家並みの角を斜めに横切らない。
      if (dist(me, TOWN_EXIT) < 5 || (me.x >= TOWN_EXIT.x - 2 && me.z > -24)) F.townExitReached = true;
      if (!F.townExitReached) {
        if (dist(me, FRONT) < 6) F.frontExited = true;
        // 12/27 夜 kaito「任務6は神川なのにピンが大手門」：?siege1227=1 は城攻めの後で本人が門前の広場に居る。門前（FRONT）へ戻す中継ぎを飛ばし、神川へ向かう東の道の口を指す
        if (siege1227On() && F.s27 && me.x >= GATE.x && me.x < 52 && me.z > -37 && me.z < -22) F.frontExited = true;
        // 11/19 06:05 クラウド 上田の持ち主（描かずの足跡 05:46・05:53：段5の始めに本人が門の前の西（32,-36）に居ると、小路の出口を踏んでいない
        //   ため小路の入口（68,-60）へ戻す案内になり、門の脇で四十秒立ち往生・田の方へ退いた＝荷駄に着かず段5の討ち取り0）：
        //   小路の出口より西（門の前の広場）に居る時は、小路へ戻さず門の前の広場から東の道へ出す
        p = !F.frontExited && me.z < -34 && me.x > LANE_B.x - 2 ? lanePoint(me, F) : !F.frontExited ? FRONT : TOWN_EXIT;
        // 11/29 07:25 クラウド 上田の持ち主（act bot --mobile 272秒 段5 (41,-19) で城下の東の道 (72,-14) へ向かい、南の家（46,-18）に当たって進めなかった）：
        //   門前の広場の南に下りて東の道へ真っすぐ通れない時は、一度門の前へ戻してから東の道へ出す
        if (p === TOWN_EXIT && me.z > -27 && me.x < 50 && dist(me, FRONT) > 4 && !localClear(rt.army, me, TOWN_EXIT)) p = FRONT;
        route = true;
      }
    } else if (me && F.step === 5 && F.townExitReached && me.x < TOWN_EXIT.x - 3 && me.z > -30 && dist(me, TOWN_EXIT) > 4) {
      // 11/28 09:05 クラウド 上田の持ち主（act bot 279秒 (48,-12) で荷駄 (88,-8) へ真っすぐ向かい、南の家並み（69〜75,-10〜-5）の角で止まった）：
      //   一度東の道へ出た後に西へ戻って戦った者も、もう一度東の道の口を経て荷駄へ向かう
      p = TOWN_EXIT; route = true;
    } else if (me && F.step === 4 && !s27Act(F) && (!F.atFront || (!F.throughTown && me.x > LANE_B.x && me.z < LANE_B.z))) {
      // 味方が先に攻城を始めても、本人の小路の案内を飛ばさない。
      p = lanePoint(me, F); route = p !== FRONT;
    } else if (me && F.step === 6 && me.x < 84 && me.z < -4 && dist(me, WP7) > 4
      // 12/23 18:55 UTC クラウド 上田の持ち主（act bot --mobile 1839「272秒 行き先の印に着いても六秒なにも起きない」★★）：本人が中継（79,-2）の東を（82,-5）へ抜けると、
      //   中継の四歩の外のまま印が中継に残り、岸へ替わらなかった。中継より東に出て岸まで真っすぐ通れるなら、岸を示す（?k1223k05p=0 で前）
      && !(me.x > WP7.x + 1 && me.z > -8 && !/[?&]k1223k05p=0\b/.test(globalThis.location?.search || '') && localClear(rt.army, me, FORD_W))) {
      // 荷駄の俵を横切らず、西側の空きを通って岸へ向かう。
      p = WP7; route = true;
    } else if (me && F.step === 7 && (!F.crossedRiver || K1223R7) && me.x < FORD.x && Math.abs(me.z - FORD_W.z) > 6) {
      // 12/23 17:15 UTC クラウド 上田の持ち主（act bot --mobile 描かず 1703：渡った後の続きの段『北の林の伏兵』で本人が西岸へ戻って斬り合い、
      //   印は中山道 (180,92) のまま＝西岸の南 (111,46) から川の深みを真っすぐ指し、四十秒同じ所で鉄砲を受けて『持ち場の務めを果たせず』で負けた）：
      //   渡った後でも西岸（浅瀬より西）に居れば、渡る前と同じく西岸の岸→浅瀬の東岸を通して示す（段・敵・刻は同じ・?k1223r7=0 で前）
      // 岸への集合が時間で済んだ場合も、北の田から深みへ斜めに渡らせない。
      // 11/17 クラウド kaito2：城下の北（73,-43）・俵の脇（81,-19）・町屋の口（75,-11）から西岸へ真っ直ぐ向かうと、荷駄の俵の山（84〜96,-6〜-10）と
      //   町屋の角に当たって動けず、act bot が三度 1080 秒の時切れになった。俵の西の空き（WP7）を通ってから岸へ
      p = me.x < WP7.x + 4 && dist(me, WP7) > 4 ? WP7 : FORD_W; route = true;
    }
    // 東の道の口から西岸へ斜めに進むと、南の町屋の角に当たる。
    if (me && (F.step === 6 || (F.step === 7 && !F.crossedRiver))) {
      // 道の口を通った後に南へ曲がっても、角への案内に引き戻されない。
      if (me.x < 69 || me.z < -20) F.bankCornerPassed = false;
      else if (me.x >= 78 || dist(me, WP7_N) < 4) F.bankCornerPassed = true;
      if (!F.bankCornerPassed && me.x >= 69 && me.x < 78 && me.z > -20 && me.z < -8) {
        p = WP7_N; route = true;
      }
    }
    // 11/28 09:20 クラウド 上田の持ち主（act bot 段4 217秒「印に着いても六秒なにも起きない」）：小路の口は六歩内で入った事にするので、輪も五歩に（九歩の輪の縁で止まると案内が口のまま進まない）
    // 道中の印は次の道しるべへ切り替わる距離より大きくしない。
    // とくに小路の途中の案内は四歩先なので、九歩の輪では着く前から到着扱いになる。
    // 東岸は x=129 まで渡って初めて達成する。九歩の輪では西岸寄りで到着扱いになり、渡河が進まない。
    PIN.x = p.x; PIN.z = p.z; PIN.r = F.step === 2 ? 10 : p === LANE_A || p === LANE_B ? 5 : route || p === FORD_E ? 3 : 9;
    PIN.route = route;
    PIN.label = route ? (p === FORD_W || p === WP7 || p === WP7_N ? '神川の西岸' : p === TOWN_EXIT ? '城下の東の道' : p === FRONT ? '大手門の前' : p === GATE_EXIT || p === INNER_MOUTH || insideCastle(me) ? '大手門' : '町屋の小路') : p === FORD_E ? '神川の浅瀬' : PIN_NAMES[F.step || 1];
    return PIN;
  },
  talk: {
    // 0:00〜：画面いっぱいの徳川の先に、小さな上田城（油断）
    before: [['本多忠政', 'あれが上田の城か。……思うたより小さいな'],
      ['徳川の足軽', 'これだけおれば、一日で落ちるだろ'],
      // 11/18 K355 クラウド k365-cloud-42（docs/books/sengoku_gonbee_27.md：小諸で降ると申し出て、翌日に翻した時間稼ぎ）
      ['大久保忠隣', '昌幸め、降ると申して二日待たせ、支度が済むと手のひらを返しおった'],
      ['大久保忠隣', '牧野殿に刈田をさせて誘う。出て来た所を叩いて、すぐ西へ上る'],
      ['真田信之', '……あの城に、父と弟がいる'],
      ['本多忠政', '伊豆守殿。……いや、何も申すまい']],
    after: [['真田昌幸', '……行ったか。三万八千、ここで足を止めてやったわ'], ['徳川秀忠', '……美濃の戦に、間に合うか。木曽路を急げ']],
  },
  world: {
    autumn: true,   // 11/19 史実照らし（docs/reki_sky_1119.md）：旧暦九月＝太陽暦十月。枯れ色の草と色づく木
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    seed: 1600906, time: 'day',
    // 12/05 クラウド 上田の持ち主（⑥初めての人の目・iPhone 高 段6）：霧の端が 64m に縮み（iPhone の霧の七割）、神川の向こう岸の後詰と幟が霞に消えた。晴れの日なので晴れた空気に（兵を描く遠さ・数・敵の見通しは同じ）
    clearAir: true,
    groundHalf: Math.round(260 * WK), moveLim: Math.round(250 * WK),   // K834 倍
    height,
    waterSlow: true,
    moveWay: townWay,
    s27ring: false,   // ?siege1227=1 の鹿垣（囲みの柵の輪）は上田では結わない：慶長五年の秀忠は上田を柵で囲んでいない・輪が城下の町屋と荷駄の道に掛かる
    streams: [{ pts: RIVER, w: 12, depth: 1.15 }, { pts: AMA, w: 9, depth: 1.4 }, ...(T7UEDA ? uedaHori(GATE.x) : [{ pts: MOAT_N, w: 4.5, depth: 1.9 }]), horiMizu({ pts: MOAT_S, w: 4.5, depth: 1.9 })],
    // 九月初め（今の十月）の田：刈った後の株（stubble）。立っている稲と稲架はこの戦の形で置く（riceField・hasaK）
    fieldStage: 'stubble',
    paddy,
    // 信濃の里山：杉と楢・栗の広葉樹が多く、松は少なめ。竹藪は置かない（critic60：遠くにシュロのような木）
    treeMix: { sugi: 0.5, matsu: 0.56 },
    noBamboo: true,
    sugiAt: () => 0.05,   // 林の中に竹を混ぜない（groves の竹は杉林の印があると置かれない）
    paths: [[[HONJIN.x + 30, 8], [HONJIN.x, 6], [FORD.x + 6, 2], [TOWN.x + 10, TOWN.z + 6], [FRONT.x, FRONT.z], [GATE.x + 2, GATE.z]], [[KARI.x, KARI.z + 2], [LANE_A.x, LANE_A.z], [LANE_B.x, LANE_B.z], [FRONT.x, FRONT.z]], [[KARI.x, KARI.z], ...LURE.map((q) => [q.x, q.z])], [[FORD.x + 6, 2], [MARCH.x - 20, MARCH.z - 40], [MARCH.x, MARCH.z], [MARCH.x + 10, MARCH.z + 40]]],
    tint(x, z, h, c) {
      c.setRGB(c.r * 0.52 + 0.24, c.g * 0.5 + 0.2, c.b * 0.4 + 0.08);   // 秋の刈田
      if (Math.hypot(x - C.x, z - C.z) < 40) c.setRGB(c.r * 0.7 + 0.1, c.g * 0.65 + 0.08, c.b * 0.55 + 0.05);
    },
    clear: (x, z) => (ux(x) > -30 && ux(x) < 200 && Math.abs(z) < 90) || dist({ x, z }, KOKUZO) < 14 || lureRoad(x, z) < 5,
    trees: 220,
    tufts: 2600,
    treeDensity: (x, z) => (ux(x) < -30 || z < -96 || z > 90 ? 1 : 0.1),
    // 11/19 04:55 クラウド 上田の持ち主 ⑥（gate4 写真 終前・終左：神川の岸の段で杉が川面から生えて立つ）：
    //   岸の藪の林（84,46）が尼ヶ淵の流れの真ん中から三歩に置かれ、十二本が半幅九歩の水の中に立っていた。
    //   手前の岸（二の手が出る所）と向こう岸（藪の鉄砲が潜む所）に分け、どちらも水の縁から二歩より外へ。本数は同じ
    groves: [{ x: 86, z: 27, r: 7, sz: 0.6, n: 7 }, { x: 83, z: 59, r: 8, sz: 0.55, n: 5 }, { x: 30, z: -104, r: 18, n: 30 }, { x: 64, z: -108, r: 14, n: 20 }],
    fleeOut: (x, z, team) => (team === 1 ? x < wx(-40) : ux(x) > 240),
  },
  sides: { a: { name: '徳川秀忠軍', mon: 'tokugawa' }, b: { name: '真田昌幸・信繁　上田城', mon: 'sanada' } },
  date: () => '慶長五年（1600）九月六日　信濃国 上田・晴',

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const F = rt.flags, W = rt.world, S = rt.scene;
    // 首取りなどの長押し札を、携帯横持ちの右下の「守る」から離す。
    const workStyle = document.createElement('style');
    workStyle.textContent = `
@media (max-height:500px) {
 html.touch body #hud.ueda-work #battle-notices #prompt.work-action:not([hidden]) {
  position:fixed !important; inset:auto auto calc(112px + env(safe-area-inset-bottom, 0px)) 50% !important;
  transform:translateX(-50%) !important; width:200px !important; max-width:34vw; margin:0 !important;
 }
 html.touch body #hud.ueda-work #prompt.work-action button[data-work] { width:100%; max-width:100%; }
}
`;
    yield 1; document.head.appendChild(workStyle);
    rt.hud.root.classList.add('ueda-work');
    // 11/18 クラウド K365：段の替わりの中央の青い札（右上の任務と同じ字）が上の端で行き先の札と重なっていた（act bot 874×402）。
    //   青い札は出さず、中央の声が出ている間は行き先の字の札を薄くする（天王寺・岡山と同じ扱い）
    if (!document.getElementById('ueda-cc-style')) {
      const st = document.createElement('style'); st.id = 'ueda-cc-style';
      st.textContent = `html:root body #hud:has(#h-prog[data-battle="k05_ueda"]) #center-call .cc.blue { display:none !important; }
html:root body #hud:has(#h-prog[data-battle="k05_ueda"]):has(#center-call .cc:not(.blue)) #goal-sign .gs-tag { opacity:0 !important; }`;
      yield 1; document.head.appendChild(st);
    }
    const dispose = rt.dispose;
    rt.dispose = function () {
      this.hud.root.classList.remove('ueda-work');
      workStyle.remove();
      return dispose.call(this);
    };
    F.step = 0; F.holdPlayer = false; F.foes = []; F.ending = false; F.ek = 0; F.ak = 0; F.delay = 0;   // delay：真田に奪われた時（0〜100。高いほど締めの秀忠の焦りが強い）
    // ---- 上田城：土塀・大手門（櫓門）・櫓。城は落とせない ----
    // 11/21 K564：土塀の区画（五m ごと・材質ごと）を一つずつ描いていた（乱戦で八十六回。区画は当たりの struct なので静かな物の束にも入らない）。
    //   城ひとつぶんの材質ごとの束に積む（有岡と同じ。区画の当たり・名前・壊れない強さは同じ）
    yield 1; const KB = makeKitBatch();
    const castle0 = S.children.length;
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield* wallLineK(rt, [[GATE.x, GATE.z - 30], [GATE.x, GATE.z - 4]], { team: 1, hp: 1e9, name: '城の土塀', mesh: dobei, meshOpt: { batch: KB }, segLen: 5, h: 2.4 });
    // 12/27 ?siege1227=1（kaito「埋門からの真田の突き出し」）：門の南の塀の裾に埋門の口（幅 2.2m）を一つ空ける（共通の castle_parts.js umemon が戸と当たりを置く）。旗が無ければ今まで通り一続きの塀
    if (siege1227On()) {
      yield* wallLineK(rt, [[GATE.x, GATE.z + 4], [GATE.x, UMEMON.z - 1.1]], { team: 1, hp: 1e9, name: '城の土塀', mesh: dobei, meshOpt: { batch: KB }, segLen: 5, h: 2.4 });
      yield* wallLineK(rt, [[GATE.x, UMEMON.z + 1.1], [GATE.x, GATE.z + 30]], { team: 1, hp: 1e9, name: '城の土塀', mesh: dobei, meshOpt: { batch: KB }, segLen: 5, h: 2.4 });
      try { F.s27um = umemon(rt, UMEMON.x, UMEMON.z, { out: [1, 0], team: 1, wallH: 2.4 }); S.add(F.s27um.mesh); } catch (e) { console.warn(e); }
    } else
    yield* wallLineK(rt, [[GATE.x, GATE.z + 4], [GATE.x, GATE.z + 30]], { team: 1, hp: 1e9, name: '城の土塀', mesh: dobei, meshOpt: { batch: KB }, segLen: 5, h: 2.4 });
    yield 1; yield* wallLineK(rt, [[GATE.x, GATE.z - 30], [C.x - 30, GATE.z - 30], [C.x - 30, GATE.z + 30], [GATE.x, GATE.z + 30]], { team: 1, hp: 1e9, name: '城の土塀', mesh: dobei, meshOpt: { batch: KB }, segLen: 5, h: 2.4 });
    let monMesh = null;
    yield 1; try { S.add(monMesh = yaguramon(W, GATE.x, GATE.z, 7, Math.PI / 2, { doors: false, inside: true })); } catch (e) { console.warn(e); }
    // 大手門の扉：ふだんは閉じ、真田が打って出る時と城へ引く時だけ内へ開く（寄せ手は門をくぐって本丸へ入れない。十一の2・十一の3）
    F.gate = rt.army.addStruct({ seg: [GATE.x, GATE.z - 4, GATE.x, GATE.z + 4], nx: 1, nz: 0, hp: 1e9, maxHp: 1e9, team: 1, name: '大手門の扉' });
    F.gate.noTarget = true;
    F.door = tobira(W, GATE.x, GATE.z, 7, Math.PI / 2, { h: 3.2 });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.door.userData.noFreeze = true;
    yield 1; F.door.traverse((o) => { if (o.isMesh) o.userData.noBatch = true; });
    F.doorA = 0;
    for (const [x, z] of [[GATE.x - 3, GATE.z - 28], [GATE.x - 3, GATE.z + 28], [C.x - 28, GATE.z - 28]]) S.add(yagura(W, x, z, { mon: 'sanada', team: 1 }));
    // 大手門の左右の二重櫓は置かない（真田の上田城は小さな城。門の脇に大櫓が並ぶと江戸の大城に見えた。critic60）。門の脇は土塁の上の塀と鉄砲衆だけ
    // 六文銭の幟：土塀の内に並べ、寄せ手から城の守りが見えるように（Q・動かない城にだけ）
    for (const [x, z] of [[GATE.x - 10, GATE.z - 14], [GATE.x - 10, GATE.z + 14], [C.x, C.z], [GATE.x - 4, GATE.z - 22], [GATE.x - 4, GATE.z - 16], [GATE.x - 4, GATE.z + 16], [GATE.x - 4, GATE.z + 22],
      [GATE.x - 6, GATE.z - 5], [GATE.x - 6, GATE.z + 5], [C.x + 4, C.z - 8], [C.x + 4, C.z + 8], [C.x - 22, C.z - 22], [C.x - 22, C.z + 22]]) S.add(nobori(W, x, z, 'sanada', 7));
    // 本丸の二重櫓（今の西櫓と同じ下見板と白壁の二重。町屋の屋根越しに城の姿が見える）
    yield 1; S.add(sumiyagura(W, C.x + 6, C.z - 14, { w: 9, d: 7, base: 4.2 }), sumiyagura(W, C.x + 6, C.z + 16, { w: 8, d: 6, base: 3.6 }));
    // 12/27 kaito2 見た目の係（kaito が上田城で撮った ueda_1227_01〜15「城の迫力がすごかった」・?siege1227=1 の陰・docs/specs/ueda_miage_1227.md）：
    //   見上げの迫力＝①大手門の左右に、堀から立つ高い石垣の櫓台と二重櫓（03・04 東虎口＝櫓門を北櫓と南櫓が挟む。土橋を進む寄せ手は左右の石垣を見上げる）
    //   ②尼ヶ淵の崖の肩に櫓台と二重櫓を二基（06 南櫓・西櫓）③崖の面と裾の腰石垣。地形（height）・塀の当たり・兵・城攻めの動きは触らない（櫓台の当たりだけ足す）。
    //   注：今残る櫓は仙石氏（1620年代）の物。真田の時の姿は分からないので、kaito の写真の姿を手本に推した。
    if (MIAGE1227) {
      try {
        const mk = miageKoguchi(rt, GATE.x, GATE.z, { face: 0, half: 11.8, out: 3.7, dai: 5.6 });
        yield 1; S.add(...mk);
        // 12/27 立身 城攻めの係（kaito「鏡石（上田の真田石）」）：大手（東虎口）の櫓門の右手＝北の石垣の面に真田石（高さ 2.5m・幅 3m＝実物の大きさ）。共通の castle_parts.js kagamiishi（形一つ）
        yield 1; try { S.add(F.s27kagami = kagamiishi(rt, GATE.x + 7, GATE.z - 9.6, { out: [1, 0], w: 3, h: 2.5, baseY: W.heightAt(GATE.x + 8, GATE.z) + 0.5, on: [mk[0], monMesh].filter(Boolean), name: '真田石' })); } catch (e) { console.warn(e); }
        yield 1; S.add(miageYagura(rt, 15, 10.4, { ground: [15, GATE.z + 27], dai: 5.2, shadow: false }));
        yield 1; S.add(miageYagura(rt, C.x - 17, 10.4, { ground: [C.x - 17, GATE.z + 27], dai: 5.2, shadow: false }));
        yield 1; S.add(miageGake(rt, [[C.x - 52, 9.1], [C.x - 20, 9.1], [8, 9.1], [30, 9.1]], { side: 1, run: 7.2 }));
      } catch (e) { console.warn(e); }
    }
    if (T7UEDA) { yield 1; try { S.add(...nishiKoguchi(rt)); } catch (e) { console.warn(e); } }   // 12/28 T7 K1710：西虎口（?t7ueda=1）
    if (K6UEDA) horiIro(rt.world);
    if (T7UEDA && K6UEDA) { yield 1; try { yield* koizumiK(rt, KB); } catch (e) { console.warn(e); } }   // 12/30 K1708：西の外曲輪（?k6ueda=0 で前）
    // 本丸の御殿（昌幸の居館）と米蔵・番所（四の5：城らしい本丸。天守は置かない＝真田の上田城に天守の確かな記録が無い）
    yield 1; S.add((yield* hutK(W, C.x - 10, C.z + 2, 14, 9, Math.PI / 2)), (yield* hutK(W, C.x - 18, C.z - 8, 8, 6, Math.PI / 2)));
    yield 1; try { S.add(kuruwaBldg(W, 'kura', C.x - 16, C.z + 16, 0, {}), kuruwaBldg(W, 'bansho', C.x + 10, C.z + 20, 0, {})); } catch (e) { console.warn(e); }
    // 12/27 ?siege1227=1（kaito が撮った上田城 ueda_1227_01〜06「城の迫力がすごかった」＝崖の上の石垣の上の櫓を見上げる）：
    //   大手門の左右に石垣の台の上の二重櫓（今の東虎口の北櫓・南櫓の並び）、尼ヶ淵の崖の上の隅に高い石垣の櫓。門の前の道の両脇に竹束の列（玉と矢を止める）
    if (siege1227On()) {
      // 門の左右と南東の隅の二重櫓は、見上げの係（kaito2）の miageKoguchi・miageYagura に一本化した（同じ所に二組建てない・12/27 夜）
      yield 1; try { F.s27tabas = assaultTabas(rt, GATE, { x: 1, z: 0 }); } catch (e) { console.warn(e); }
    }
    // 城の櫓門・塀・櫓はカメラを通さない（critic60：カメラが櫓門と家の中に入り、画面いっぱいに黒い壁）
    yield 1; for (const o of S.children.slice(castle0)) camBlock(o);
    farSight(S.children.slice(castle0), { W, ground: { x: C.x + 10, z: C.z, r: 50 } });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    S.add(camBlock(F.door));
    const inner0 = S.children.length;
    // 門内は交互に口を空けた土塀で折れ、同じ道を戻れば必ず脱出できる。
    yield* wallLineK(rt, [[10, -60], [10, -27]], { team: 1, hp: 1e9, name: '門内の土塀', mesh: dobei, meshOpt: { batch: KB }, segLen: 5, h: 2.4 });
    yield 1; yield* wallLineK(rt, [[-2, -41], [-2, 0]], { team: 1, hp: 1e9, name: '門内の土塀', mesh: dobei, meshOpt: { batch: KB }, segLen: 5, h: 2.4 });
    // 12/27 夜 ?siege1227=1（kaito「城攻めが約3分で終わる→一の門→枡形→二の門」）：枡形の奥の口（x=10・z=-27〜0）を塀で狭め、二の門の扉を付ける。
    //   ふだんは開いたまま（真田の出入り・退き口は今まで通り）。一の門が破れた時に閉まり、丸太で破る（共通の siege_assault.js の gate2）
    if (siege1227On()) {
      yield 1; yield* wallLineK(rt, [[NIMON.x, NIMON.z + 4], [NIMON.x, 0]], { team: 1, hp: 1e9, name: '門内の土塀', mesh: dobei, meshOpt: { batch: KB }, segLen: 5, h: 2.4 });
      F.gate2 = rt.army.addStruct({ seg: [NIMON.x, NIMON.z - 4, NIMON.x, NIMON.z + 4], nx: 1, nz: 0, hp: 1e9, maxHp: 1e9, team: 1, name: '二の門の扉' });
      F.gate2.noTarget = true; F.gate2.alive = !siege1227On();   // 扉の struct をふだんは開けておく（兵ではない）
      F.door2 = tobira(W, NIMON.x, NIMON.z, 7, Math.PI / 2, { h: 3.2 });
      F.door2.userData.noFreeze = true; F.door2.traverse((o) => { if (o.isMesh) o.userData.noBatch = true; });
      F.door2Set = (shut) => { F.door2.userData.leaves.forEach((pv, i) => { pv.rotation.y = shut ? 0 : (i ? -1 : 1) * 1.25; }); for (const c of F.door2.children) if (!F.door2.userData.leaves.includes(c)) c.visible = shut; };
      F.door2Set(false);
      S.add(camBlock(F.door2));
    }
    for (const o of S.children.slice(inner0)) camBlock(o);
    yield 1; yield* finalizeKitBatchK(rt, KB);
    // ---- 城下の町屋：北の田から大手門の前へ抜ける小路の両側に、軒を連ねた町屋（critic60：小路が無い） ----
    yield 1; {
      const L = dist(LANE_A, LANE_B), ux = (LANE_B.x - LANE_A.x) / L, uz = (LANE_B.z - LANE_A.z) / L, px = -uz, pz = ux;
      const rot = Math.atan2(-uz, ux);   // 家の長い辺（w）を小路に沿わせる
      // 小路の幅は家の前で 9m ほど（狭いとカメラが軒に入る）。門の前の広場の手前で家並みを切る
      // 11/17 クラウド kaito2：小路の入口（北の田の側）の一列目の二軒（60.5,-60.4 と 72.7,-50.1）の角に馬が挟まり、
      //   act bot が三度に一度 (58,-54) で動けなくなって 1080 秒の時切れ（まとめの枝 k365-cloud-14・描かずの試しで四秒に 2m しか進めない）。
      //   入口の一列目を外して田から小路への口を広げる（二列目から先の家並みと小路の幅は同じ）
      yield 1; for (let s = 15; s < L - 6; s += 10.5) for (const sd of [-1, 1]) {
        const x = LANE_A.x + ux * s + px * (sd * 8 + (s > 12 ? 2 : -2)), z = LANE_A.z + uz * s + pz * (sd * 8 + (s > 12 ? 2 : -2));
        S.add(camBlock(hut(W, x, z, 7, 5, rot, { minka: false })));
      }
    }
    for (const [x, z, w, d, r] of [[TOWN.x - 4, TOWN.z + 14, 9, 6, 0.2], [TOWN.x + 10, TOWN.z + 12, 8, 5, 0], [FRONT.x + 6, FRONT.z + 12, 8, 5, -0.05]]) S.add(camBlock(hut(W, x, z, w, d, r, { minka: false })));
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; S.add(tawara(W, TOWN.x + 20, TOWN.z, 0.3, 4));
    // ---- 北の田：北の半分は稲が立ち、南の半分は刈った後で稲架に稲束を掛ける ----
    // 小路の入口の脇の稲架（81,-55）は当たりを付けない（11/9 二巡：稲架と町屋の間の袋で十五分抜けられなかった）
    // 11/18 クラウド k365-cloud-17：北の田の西の稲架（57,-69）も当たりを外す（act bot が ⑤〜⑦の六百秒、東の端 (61,-70) で小路の入口へ抜けられず時切れ）
    // 12/12 19:45 UTC クラウド 上田の持ち主（⑥ 描く Chrome・iPhone 横 874×402 の段1 56秒の写真）：西の稲架（57,-69）は段1で真田の小隊とぶつかる所の真ん中で、
    //   当たりが無いので本人が稲架の中へ入り、カメラと本人の間を藁の壁がふさいで本人も斬り合いも見えなかった。田の西の縁（50.5,-66）へ寄せ、縁に沿って南北に立てる（形・数は同じ）。?apx k05hasa で前
    const hasaW = typeof window !== 'undefined' && window.__apx?.k05hasa ? [57, -69, 0.05, false] : [50.5, -66, Math.PI / 2 + 0.05, false];
    yield 1; try { riceField(rt); yield 1; for (const [x, z, r, sd] of [hasaW, [84, -64, -0.04, true], [81, -55, 0.02, false]]) hasaK(rt, x, z, r, 9, sd); } catch (e) { console.warn(e); }
    // ---- 秀忠の本陣（神川の東・染屋台）：幕と葵の旗・篝火 ----
    yield 1; S.add(jinmaku(W, HONJIN.x + 6, HONJIN.z, 18, 12, 6, { mon: 'tokugawa' }));
    for (const dz of [-10, -5, 0, 5, 10]) S.add(nobori(W, HONJIN.x - 6, HONJIN.z + dz, 'tokugawa', 6));
    for (const dz of [-8, 8]) S.add(nobori(W, HONJIN.x + 18, HONJIN.z + dz, 'tokugawa', 6));
    yield 1; for (const dx of [-6, 0, 6]) S.add(nobori(W, HONJIN.x - 10 + dx, HONJIN.z - 30, 'sakakibara', 6));   // 榊原の陣の後ろ
    // 篝火は置かない（晴れた昼の陣で火は焚かない）
    // 染屋台の奥に三万八千の諸隊の陣（本多正信・酒井家次）。振り返っても本陣と諸隊の陣が見える（十三の4）。譜代は自家の紋（U5）
    for (const [x, z, mon] of [[214, -34, 'honda'], [222, 30, 'katabami'], [238, -2, 'honda']].map(([x, z, m]) => [wx(x), z, m])) {
      yield 1; S.add(jinmaku(W, x, z, 14, 10, 5, { mon }));
      yield 1; for (const dz of [-6, 0, 6]) S.add(nobori(W, x - 9, z + dz, mon, 6));
    }
    // 染屋台の尾根に並ぶ三万八千の諸隊（本陣から百歩より奥。戦わずに控える。十二の1：遠くの軍勢も史実の規模で）。
    //   近くには出さない（九の5）。本陣の前（退く先）から 80m より遠い所だけ
    try {
      F.sometai = [];
      for (const [x, z, flag, n, sd] of [[244, -40, 'honda', 220, 51], [250, 34, 'katabami', 200, 52], [256, -4, 'tokugawa', 240, 53], [236, -74, 'okubo', 160, 54], [240, 70, 'sakakibara', 160, 55]].map(([x, ...r]) => [wx(x), ...r]))
        F.sometai.push(W.addDistantArmy({ x, z, w: 24, d: 12, count: n, facing: -Math.PI / 2, flag, team: 0, seed: sd, farFill: true, host: false }));   // farFill：持ち場から百四十歩より奥の隊も描く
    } catch (e) { console.warn(e); }
    yield 1; for (const [x, z, mon] of [[226, -70, 'okubo'], [230, 66, 'sakakibara']].map(([x, z, m]) => [wx(x), z, m])) { yield 1; S.add(jinmaku(W, x, z, 12, 9, 5, { mon })); for (const dz of [-5, 0, 5]) S.add(nobori(W, x - 8, z + dz, mon, 6)); }
    // 神川の東の岸（浅瀬の口の南）に後詰の幟の林。noFake で軽い大軍が描かれず、⑥⑦に向こう岸が幟数本だけだった（③）。
    //   幟は兵ではない。中山道へ渡る道（FORD_E から北）と浅瀬（z±6）を塞がない所に、家ごとに三本ずつ二列で立てる
    for (const [x0, z0, mon] of [[140, -12, 'sakakibara'], [146, -22, 'honda'], [140, -32, 'okubo'], [152, -10, 'tokugawa']].map(([x, z, m]) => [wx(x), z, m]))
      for (const [dx, dz] of [[0, 0], [0, 3], [0, -3], [3, 1.5], [3, -1.5]]) S.add(nobori(W, x0 + dx, z0 + dz, mon, 6));
    yield 1; KIT.farVillage(rt, wx(190), 100, { rot: -Math.PI / 2, n: 5, fields: 6, seed: 45 });

    // ---- 徳川方（本物の兵だけ） ----
    yield 1; F.mine = yield* allyGroupK(rt, { faction: 'tokugawa', name: '手勢', fullStrength: true, fixed: true, anchor: { x: START.x + 2, z: START.z + 3 }, facing: -Math.PI * 0.75, width: 5, aggro: 10, speed: 3.6, order: 'hold', noRout: true, dmgMult: 0.9 },
      hoD([uS(4), uA(9), uG(3)]));
    yield 1; F.honda = yield* allyGroupK(rt, { faction: 'tokugawa', name: '本多忠政の先手', fullStrength: true, fixed: true, anchor: { x: START.x + 6, z: START.z - 6 }, facing: -Math.PI * 0.75, width: 7, aggro: 12, speed: 3.6, order: 'hold', noRout: true, formation: 'yari' },
      hoD([bu('本多忠政'), uS(5), uA(16), uG(5)]));
    yield 1; F.makino = yield* allyGroupK(rt, { faction: 'tokugawa', name: '牧野康成の刈田の手', fullStrength: true, fixed: true, anchor: { x: KARI.x + 2, z: KARI.z }, facing: -Math.PI / 2, width: 7, aggro: 10, speed: 3.4, order: 'hold', noRout: true },
      maD([bu('牧野康成', { mon: 'kashiwa' }), uS(3), uA(14)]));   // 牧野の手は自家の三つ柏（葵は徳川の本陣だけ）
    yield 1; F.okubo = yield* allyGroupK(rt, { faction: 'tokugawa', name: '大久保忠隣の手', fullStrength: true, fixed: true, anchor: { x: TOWN.x + 30, z: TOWN.z + 8 }, facing: -Math.PI / 2, width: 7, aggro: 12, speed: 3.6, order: 'hold', noRout: true, formation: 'yari' },
      okD([bu('大久保忠隣'), uS(5), uA(14), uG(3)]));
    // 秀忠の本陣：神川の東で旗本に囲まれ、前に出ない（AR3・AT3）
    yield 1; F.hide = yield* allyGroupK(rt, { faction: 'tokugawa', name: '徳川秀忠の本陣', fullStrength: true, fixed: true, anchor: { x: HONJIN.x, z: HONJIN.z }, facing: -Math.PI / 2, width: 8, aggro: 4, seekRange: 10, order: 'hold', noRout: true },
      tkD([bu('徳川秀忠', { horse: false }), uS(22), uG(6)]));
    yield 1; F.hideU = F.hide.units.find((u) => u.name === '徳川秀忠');
    if (F.hideU) F.hideU._crouch = true;   // 床几に腰を下ろす
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; F.saka = yield* allyGroupK(rt, { faction: 'tokugawa', name: '榊原康政の隊', fullStrength: true, fixed: true, anchor: { x: HONJIN.x - 10, z: HONJIN.z - 22 }, facing: -Math.PI / 2, width: 7, aggro: 6, seekRange: 14, order: 'hold', noRout: true, formation: 'yari' },
      skD([bu('榊原康政'), uS(4), uA(10), uG(3)]));
    // 真田信之（徳川方。父と弟の城を前に、何もできない。大げさに泣かせない）
    yield 1; F.nobu = yield* allyGroupK(rt, { faction: 'tokugawa', name: '真田信之の手', fullStrength: true, fixed: true, anchor: { x: START.x + 4, z: START.z + 9 }, facing: -Math.PI * 0.6, width: 4, aggro: 16, seekRange: 25, order: 'hold', noRout: true },
      dress(SA)([bu('真田信之'), uS(3), uA(4)]));
    // 城下の東の道に止めた荷駄（米俵・玉薬の箱と人足）。⑤で真田に襲われる
    // 人足は俵の西に立たせ、信繁の手は二重櫓（C.x+6, C.z+16）の東に控えさせる（当たりの中に立たない。すり抜けの洗い出し 11/11）
    yield 1; for (const [dx, dz] of [[-4, -2], [0, 1], [4, -1], [8, 2]]) S.add(tawara(W, NIDA.x + dx, NIDA.z + dz, 0.3 + dx * 0.05, 3));
    // 12/05 12:50 クラウド 上田の持ち主 ⑥（初めての人の目 t170・t200：「後方の荷駄」が俵の山四つと人足六人だけで、三万八千の本隊の兵糧に見えない）：
    //   荷鞍に俵を振り分けた駄馬四頭を、俵の山の北の道端（町屋の道・岸への道の外）に繋いで並べる。動かない飾りなので一つの束で描き、当たりも置く
    try { k05PackHorses(rt, [[95, -19.5, -1.5], [95.6, -22, -1.7], [94.8, -24.6, -1.45], [95.4, -27.2, -1.62]]); } catch (e) { console.warn(e); }
    F.nida = yield* allyGroupK(rt, { faction: 'tokugawa', name: '荷駄の人足', fullStrength: true, fixed: true, anchor: { x: NIDA.x - 7, z: NIDA.z }, facing: -Math.PI / 2, width: 5, aggro: 3, seekRange: 6, order: 'hold', noRout: true, dmgMult: 0.4 },
      tkD([uA(6)]));
    // 画面いっぱいの徳川：神川を越えた後詰めの軽い大軍（本物の兵の枠を使わない。締めで木曽路へ動く）
    yield 1; try { for (const [x, z, flag, n, sd] of [[124, -64, 'okubo', 150, 56], [126, -22, 'honda', 170, 57], [128, 22, 'kashiwa', 130, 58]].map(([x, ...r]) => [wx(x), ...r])) F.sometai.push(W.addDistantArmy({ x, z, w: 20, d: 10, count: n, facing: -Math.PI / 2, flag, team: 0, seed: sd, farFill: true, host: false })); } catch (e) { console.warn(e); }
    for (const g of [F.honda, F.okubo, F.makino]) g.ai = true;
    // 牧野の足軽は田にかがんで稲を刈る（突っ立たせない。一の3）。真田が来れば立って戦う（army_anim が動きと相手で _crouch を解く）
    yield 1; for (const u of F.makino.units) if (!u.mounted && u.type !== 'busho') u._crouch = true;
    // 真田昌幸は城の内（本丸）にいて出て来ない
    F.masa = yield* kCall(this, 'foe', rt, '真田昌幸の旗本', siege1227On() ? MASA_HOME : { x: C.x + 2, z: C.z }, [bu('真田昌幸', { horse: false }), uS(6), uG(2)], { hold: true, width: 5 });
    F.masaU = F.masa.units.find((u) => u.name === '真田昌幸');
    // 1/02 立身の係：城を守り切った昌幸と旗本が、続きの段の始まり（敵は皆逃げの下知・tokugawa_more.js）で本丸から逃げ出し、走りながら「……行ったか。三万八千、ここで足を止めてやったわ」と言っていた。本丸に残す（?k0102kn=0 で前）
    if (!/[?&]k0102kn=0(&|$)/.test(globalThis.location?.search || '')) F.masa.keepOnWin = true;
    if (siege1227On()) { F.masa.seekRange = 4; F.masa.aggro = 4; }   // 城攻めでも大将は本丸の奥から釣り出されない（下の update の引き戻しと対）
    F.masa.seekRange = 3; F.masa.aggro = 3; F.masa.noAI = true; F.masa.stay = true;   // 旗本は本丸の床几の周りを離れない（塀へ寄って立ち尽くさない）
    if (F.masaU) F.masaU._crouch = true;   // 本丸で床几に座り、出て来ない
    // 門の上の鉄砲衆（土塀の内に並ぶ。門へ寄る者を撃つ）。塀から五、六歩下げ、塀の外から槍が届かない（十一の2：塀越しに討てない）
    // 弓も並べる（nippon.com：寄せ手は「矢と鉄炮」で大きな損害）
    //   塀の内の土塁（height の武者走り）に立たせ、塀越しに撃てる高さにする（critic60：塀の陰で一度も撃たなかった）
    // 12/31 クラウドせ K1756-118（門の上から撃たれない根）：描かずの試しで四組（定め二十六人）が共通の本物の兵の上限で各二人に削られ、櫓へ移った七人だけが撃っていた。後詰（K1756-109）と同じ七割の capKeep（?k1231se=0 で前）
    yield 1; F.wallG = yield* kCall(this, 'foe', rt, '大手門の鉄砲衆', { x: GATE.x - 4.5, z: GATE.z - 9 }, [uS(1), uG(7), uB(2)], { hold: true, width: 6, dmg: 0.9, ...(K1231SE ? { capKeep: 7 } : {}) });
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.wallG2 = yield* kCall(this, 'foe', rt, '大手門の弓衆', { x: GATE.x - 4.5, z: GATE.z + 9 }, [uG(4), uB(3)], { hold: true, width: 6, dmg: 0.9, ...(K1231SE ? { capKeep: 5 } : {}) });
    // 隅櫓の脇の鉄砲衆（北と南の塀の内から、門へ寄る者を横から撃つ。BK3・BJ3）
    F.wallN = yield* kCall(this, 'foe', rt, '北の隅櫓の鉄砲衆', { x: GATE.x - 4.5, z: GATE.z - 18 }, [uG(6)], { hold: true, width: 6, dmg: 0.9, ...(K1231SE ? { capKeep: 4 } : {}) });
    yield 1; F.wallS = yield* kCall(this, 'foe', rt, '南の隅櫓の鉄砲衆', { x: GATE.x - 4.5, z: GATE.z + 18 }, [uG(6)], { hold: true, width: 6, dmg: 0.9, ...(K1231SE ? { capKeep: 4 } : {}) });
    // 11/28 13:45 クラウド 上田の持ち主（歴史好き bot 318秒「崩れた部隊が、また戦っている」北の隅櫓の鉄砲衆・flee）：
    //   櫓の上に据えた組は退く道が無く、崩れても下の wallTick が撃たせ続けた。城の守りは退かない（noRout）。数と強さは変えない
    for (const g of [F.wallG, F.wallG2, F.wallN, F.wallS]) { g.facing = Math.PI / 2; g.seekRange = 48; g.aggro = 0; g.noAI = true; g.stay = true; g.wallShot = true; g.noRout = true; }
    // 信繁の手は初めから北の林に潜む（伏兵。四の段で林から出る。急に湧かせない AT17・AV10）
    yield 1; F.nobushige = yield* kCall(this, 'foe', rt, '真田信繁の手', { x: C.x + 17, z: C.z + 8 }, [bu(NOBU), { type: 'cavalry', n: 4 }, uS(3), uA(8)], { hold: true, width: 6, morale: 100, dmg: 0.5 });
    F.nobushige.seekRange = 3; F.nobushige.aggro = 3; F.nobushige.noAI = true; F.nobushige.stay = true;   // ⑥まで城の内に控え、一度だけ後衛を突きに出る
    // 12/12 07 UTC クラウド 上田の持ち主（重さ・全アカウント最優先）：_f19_hikkakari（描かず・iPhone 横の見なし）で 51.9秒に
    //   布陣の埋め（fujin_fill）の「仙石秀久の控え」の将 仙石秀久 一人の作りが 43ms（その一コマ 64ms）。読み込みの間に同じ姿を一度作って消す（長篠城・鳶ヶ巣と同じ prewarmSteps）。?apx の k05nopw で前
    yield 1; if (!(typeof window !== 'undefined' && window.__apx?.k05nopw)) { yield; yield* prewarmSteps(rt, [{ team: 0, o: { faction: 'tokugawa' }, list: [{ type: 'busho', n: 1, o: { name: '仙石秀久', flag: 'eiraku' } }, { type: 'samurai', n: 1, o: { flag: 'eiraku' } }] }]); }
    // 12/12 09 UTC クラウド 上田の持ち主（重さ）：_f19_hikkakari ADDLOG で、真田の新手（林の口の殿 89秒・追い討ち 245秒）の騎馬の侍一人の作りが 17〜18ms。
    //   読み込みの間に真田の姿（六文銭・騎馬の侍）を一度作って消す（上の仙石と同じ prewarmSteps）。?apx の k05nopw2 で前
    yield 1; if (!(typeof window !== 'undefined' && window.__apx?.k05nopw2)) { yield; yield* prewarmSteps(rt, [{ team: 1, o: { faction: 'toyotomi' }, list: saD([{ type: 'cavalry', n: 1 }, uS(1)]) }]); }
    // 12/12 15 UTC クラウドし（重さ）：spawn_scan（描かず・iPhone 横の真似）で 140〜271秒に、真田信之の手の供回り（lord_retinue.js）の侍一人の作りが 18〜44ms。
    //   読み込みの間に同じ姿（徳川の将の具足の色の侍）を一度作って消す（上の二つと同じ prewarmSteps）。?apx の k05nopw3 で前
    if (!(typeof window !== 'undefined' && window.__apx?.k05nopw3)) { const fa = FACTION.tokugawa || {}, ar = fa.busho ?? fa.armor; yield; yield* prewarmSteps(rt, [{ team: 0, o: { faction: 'tokugawa' }, list: [{ type: 'samurai', n: 1, o: ar != null ? { armor: ar } : {} }] }]); }
    // 12/12 22 UTC クラウド 上田の持ち主（重さ）：_f19_hikkakari ADDLOG で 30.5秒に、城の内の真田の備が共通の起こし（battle_army_kit の wake）で本物になる時、
    //   侍一人の作りが 13〜24ms（そのコマ 85ms）。姿は信繁の具足の色（kacchu_data の黒・紺の糸・旗 sanada）。読み込みの間に同じ姿を一度作って消す。?apx の k05nopw4 で前
    yield 1; if (!(typeof window !== 'undefined' && window.__apx?.k05nopw4)) { yield; yield* prewarmSteps(rt, [{ team: 1, o: { faction: 'toyotomi' }, list: [{ type: 'samurai', n: 1, o: { keep: true, armor: 0x1c1a1a, lace: 0x2e4a6a, flag: 'sanada' } }] }]); }
    const T = this.talk.before;
    // 11/30 stall_kick 係 iMac：K355 で台詞が六つになり出撃が17.2秒へ延びていた（ueda-objectives.test の十五秒）。一つの間を2.6→2.2秒に詰め、六つでも14.8秒で出る
    const GAP = 2.2;
    T.forEach(([who, s], i) => rt.after(0.6 + i * GAP, () => rt.say(who, s, GAP)));
    // 油断の間：秀忠の本陣は整然と余裕。少し間を置いてから城の門が開く
    yield 1; rt.after(0.6 + T.length * GAP, () => rt.say('秀忠の使番', '中納言様の仰せ。「今日のうちに片付けて西へ上る」', 2.4));
    // 最後の使番の声を流しながら出撃する。兵の動き出しを十五秒より遅らせない。
    rt.after(0.6 + T.length * GAP + 1, () => { F.holdPlayer = false; this.toStep(rt, siege1227On() ? 4 : 1); });   // ?siege1227=1：城攻めから始める（①〜③の北の田と林の誘いは飛ばし、力攻め→荷駄→神川→中山道）
  },

  // 真田の隊を出す（見える所に湧かせない。城の門の内か、北の林から）
  foe: kStep(function* (rt, name, at, list, o = {}) {
    const F = rt.flags;
    // 12/05 09:15 クラウド 上田の持ち主（K659：携帯の兵の数を一秒ごとに数えた＝段1は直ったが、段2 61秒 254・段4 156秒 252・段5 190秒 259・段6 270秒 257＝
    //   どれも真田の新手（伏兵・門の槍・荷駄の小隊・追い討ち）が生まれる時）：携帯は真田の組を出す直前に、生まれる数だけ先に空ける（外す決まりは同じ）
    k05Room(rt, list.reduce((n, x) => n + (x.n || 0), 0));
    const g = yield* enemyGroupK(rt, { faction: 'toyotomi', name, fixed: true, anchor: { x: at.x, z: at.z }, facing: o.facing ?? Math.PI / 2, width: o.width || 6, noRout: true, formation: 'line',
      morale: o.morale || 95, dmgMult: o.dmg || 0.55, order: o.hold ? 'hold' : 'attack', seekRange: o.hold ? 16 : 90, aggro: o.hold ? 12 : 16, speed: 3.8, fire: true,
      // 12/25 22:15 UTC クラウド 上田の持ち主（act --mobile 2143・2143-2 の足跡：段4 の門の槍が十二人のはずが三人・九人、二の槍が二人で出た＝全戦共通の兵の上限 150 で名の無い兵が削られ、
      //   k05Room の空けも足りず、槍が小路で味方に先に崩されて段4 の本人の討1）：筋書きの組（o.capKeep を書いた組）は上限で削らずに出す（units.js の capKeep・数と強さは同じ・?k1225k05z=0 で前）
      //   一コマ二人ずつの組（queue 'rest'）は、名のある将だけ先に作る空の呼びで capKeep を使い切るので capKeepWait も付ける（足跡 2152：一の槍が二人のまま）
      ...(o.capKeep && K1225K05Z ? { capKeep: o.capKeep, capKeepWait: true } : {}),
      ...(o.ambush ? { ambush: true } : {}),
      ...(o.spawnOK ? { spawnPointOK: o.spawnOK } : {}),   // 1/02 15 UTC：見える所のずらし（battle.js guardSpawn）の候補を戦が絞る口（K0103CTR2）
      ...(o.queue && !(typeof window !== 'undefined' && window.__apx?.k05noq) ? { queue: o.queue } : {}) }, saD(list));
    // 11/18 クラウド 上田の持ち主（act bot「23人を無傷で」・受けた傷は鉄砲だけ）：真田の槍と刀は本人へは八割五分で当てる（味方へは元の五割五分のまま・数は変えない）
    g.dmgMultPlayer = o.dmgP ?? 0.85;
    // 12/19 04 UTC クラウド 上田の持ち主（天王寺の関所 ✕ 斬0・act bot 段1 177秒で討0）：共通の spawn_hide.js（12/14 新手は群れの所から歩かせる）が、
    //   大手門の内（塀の内）に出す打って出る小隊・門の槍を、城の奥の群れ (-2,-17) へ移し、門の内の曲輪を八十秒這って門を出た（段1が150秒・その間の斬り合い0）。
    //   門の内の兵は開戦から城に籠る真田の兵が門を開けて打って出る所（塀の内なので見える所に湧かない）。筋書きの出所（門の内）のまま出す
    //   （数・強さ・道は同じ・b_sune の 12/18 と同じ形・?apx k05pop で前）
    if (at.x < GATE.x && !o.hold && !(typeof window !== 'undefined' && window.__apx?.k05pop)) g.popOk = true;
    if (o.pop) g.popOk = true;   // 12/28 段1 の始め（本人は百m 余り南の陣）に林の奥へ伏せる殿は、群れの所へ移さず林の奥に出す（spawn_hide.js の 12/14 の移しで (3,-161) に出ていた）
    // 12/12 18:15 UTC クラウド 上田の持ち主（天王寺の関所 ✕ 点64・段1の斬り合い0）：描かずの足跡で、門から打って出た真田の小隊十七人が生まれて二秒で三人に減った＝
    //   本人が百五十m 先に居る間、全戦共通の遠い組の眠らせ（real_focus.js sleepFarFor）が「攻め」の組を眠らせ、刈田へ三人だけが来た（稲葉山・岐阜城・木津川口と同じ型）。
    //   本人へ打って出る組（持ち場で待たない組）には眠らせない印を付ける。数と強さは同じ。?apx k05nsf で前
    if (!o.hold && !(typeof window !== 'undefined' && window.__apx?.k05nsf)) g.noSleepFar = true;
    if (o.aim) {
      // 12/12 19:30 UTC クラウド 上田の持ち主（天王寺の関所 ✕・段1の斬り合い0）：描かずの足跡で、打って出た小隊（十七人）が生まれて〇・三秒後に
      //   全戦共通の波の待ち（wave_gather.js・二十人に足りない組を出所で待たせる）で門の内に九秒立ち、二の手（十五人）は二十二秒立った（27→36秒・39→61秒）。
      //   この戦の打って出る組は、道筋（小路→刈田・荷駄）と二度に分けた間（十二秒）を筋書きで決めてあるので、波の待ちから外す。数と強さは同じ。?apx k05k781 で前
      //   外すのは段1の打って出る小隊だけ（荷駄を襲う小隊・門の槍・追い討ちは波の待ちのまま＝act bot 1937 で荷駄の小隊が一組ずつ来て本人が倒れた）
      if (o.walkFire && !(typeof window !== 'undefined' && window.__apx?.k05k781)) g.k781solo = true;
      // 田へ向かう隊も門から直進せず、小路を通る。町屋に残った兵の到着を待ち続けない。
      // 12/28 15:10 UTC 上田の持ち主（足跡 1501 の罠：段1 の小隊・二の手は、今日入った共通の K1228①（bhelp.js・本人の枠の中に立つ組は見えない所に組ませ k712March で持ち場へ歩かせる）で
      //   門の内から城の奥 (8,-20)・南の (92,46) へ移され、本人の七十m に入った所で k712 の戻し（back）が道筋を捨てて attack に戻し、町屋 (55,-14) で味方と斬り合って刈田へ来ず、段1 が刻限の百五十秒まで本人の討0）：
      //   道筋を持つ組は k712 の戻しを外し、城の外へ移された組は門を通らず道の先（LANE_A→刈田）へ直に向かう（数と強さ・行き先は同じ・共通の部品は触らない・?k1228k05s=0 で前）
      const k712mv = K1228K05S && g._k712Walk, gc0 = k712mv && g.center ? g.center() : null;
      if (k712mv) g._k712Walk = false;
      const route = gc0 && !insideCastle(gc0) && Math.hypot(gc0.x - at.x, gc0.z - at.z) > 15 ? [...(o.via && o.via.length ? [o.via[o.via.length - 1]] : []), o.aim]
        : [...(at.x < GATE.x ? [{ x: GATE.x + 7, z: GATE.z }] : []), ...(o.via || []), o.aim];
      let leg = 0;
      g.order = 'move'; g.dest = { ...route[0] };
      // 12/12 19:35 同上：門の口で鉄砲の者が四十八歩先の徳川を撃とうと立ち止まり、組の真ん中が門の口（29,-30）へ着かず十六秒進まなかった。
      //   道を行く間は撃たず（本人が四十五歩へ寄れば撃つ・共通の closeShot）、着いてから撃つ。?apx k05k781 で前
      const walkFire = !!o.walkFire && !(typeof window !== 'undefined' && window.__apx?.k05k781);   // 段1の打って出る小隊だけ（門の槍は 12/05 の「二人討つまで撃たない」の決まりのまま）
      if (walkFire) g.fire = false;
      // 12/12 20:55 UTC クラウド 上田の持ち主（天王寺の関所 ✕ 点57〜65・段1の斬り合い1〜5）：描かずの足跡で、打って出た小隊が門の出口 (29,-30) で
      //   十五秒立った＝着いたと数えるのが「六割が持ち場の3.5m 内」で、門の内の塀際に残った三〜四人を待っていた。道の点の着きを7m の内に緩める（鉄砲の撃ち止めの直しと合わせて・数と強さ・道は同じ・?apx k05arr で前）
      if (!(typeof window !== 'undefined' && window.__apx?.k05arr)) g.arriveRadius = 7;
      g.onArrive = function advance(q) {
        if (q.order !== 'move') return;
        if (++leg < route.length) { q.dest = { ...route[leg] }; q.onArrive = advance; }
        else { q.order = 'attack'; q.dest = null; if (walkFire) q.fire = true; q.arriveRadius = undefined; }
        // 12/27 11:40 UTC クラウド 上田の持ち主（act --mobile 描かず 1109・1114 の足跡と罠：荷駄を襲う小隊が荷駄 (86,-4) に着いて attack になると、
        //   seekRange 九十のまま六十四〜七十二m 先の大手門前に居る本人へ向けて荷駄を離れ、城の前まで出て尼ヶ淵の上の備と一緒に本人を囲んだ＝段5 で命四割へ削られる回の根）：
        //   本人が荷駄の三十m より遠い間は、着いた小隊の追う間合いを二十八m に（荷駄の人足と斬り合う。本人が来れば今の一声・十四m の決まりで本人へ掛かる・数と強さは同じ・?k1227k05ns=0 で前）
        if (K1227K05NS && F.step === 5 && (q === F.raid || q === F.raidB) && dist(rt.player.u.pos, NIDA) > 30) { const c = q.center(); q.seekRange = 28; q.anchor = { x: c.x, z: c.z }; }
      };
    }
    // 追い討ちは岸の本人と接敵するまで退かない。隊の中心だけが岸へ着いて散ると、殿の相手が来なくなる。
    yield 1; if (!o.hold) rt.after(40, () => { if (!g._keep) g.noRout = false; });   // 誘い・荷駄の襲いの小隊は崩れず、自分で退く（_keep）
    g._bornT = rt.t;
    F.foes.push(g);
    return g;
  }),
  // 城の内へ退かせる（門をくぐったら去らせる）
  back(g) {
    if (!live(g) || g.routed || g.order === 'flee') return;
    // 往路の到着処理を残すと、城へ着いた後に町屋や川岸へ再出撃してしまう。
    g.onArrive = null;
    g.order = 'retreat'; g.dest = { x: GATE.x - 12, z: GATE.z }; g.speed = 4.3; g.aggro = 0; g.noRout = false;
    // 北の林や田から本丸へ直進すると北の土塀に当たる。城外の隊は、出撃時と同じ門の口を通って戻る。
    if (g.center().x >= GATE.x) {
      // 岸から門へ直進すると町屋（72,-8）を横切る。信繁も出撃時の東の道を戻る。
      const c = g.center();
      const route = c.x > 68 && c.z > -40 ? [TOWN_EXIT, FRONT, GATE_EXIT] : [GATE_EXIT];
      let leg = 0;
      g.dest = { ...route[0] };
      g.onArrive = function advance(q) {
        if (q.order !== 'retreat') return;
        if (++leg < route.length) { q.dest = { ...route[leg] }; q.onArrive = advance; return; }
        q.dest = { x: GATE.x - 12, z: GATE.z };
        q.onArrive = null;
      };
    }
  },

  toStep(rt, n) {
    const F = rt.flags;
    if (F.step >= n || F.ending) return;
    // 12/25 09 UTC クラウド 上田の持ち主（K1497 kaito 12/25「走っただけでミッションクリア」「達成の印が頻りに出ると簡単すぎる」）：
    //   ⑥『神川の岸に兵をまとめよ』（歩いて着くだけ）と、本人がその段で一人も討たずに締まった段（味方の手・刻限）は〔済〕を出さず、次の段の札へ黙って替える
    //   （印は本人が斬り合いで果たした段だけ。段の進み方・兵の数と強さは同じ・?k1225k05m=0 で前）
    if (F.step) { if (K1225K05M && (F.step === 6 || (rt.stats?.kills || 0) - (F.stepK0 ?? 0) < 1)) rt.objRemove('s' + F.step); else rt.objDone('s' + F.step); }
    F.step = n; F.stepT = rt.t; F.stepK0 = rt.stats?.kills || 0;
    rt.obj('s' + n, STEP_TEXT[n], 'main');
    if (n >= 2) for (const g of [F.sortie, F.sortieB]) if (g) for (const v of g.units) v.takeNonPlayer = null;   // 段1の小隊の浅手を段2より後へ持ち越さない（12/19 22:50）
    const go = (g, p, then = 'hold', sp = 3.8, via = []) => {
      if (!live(g)) return;
      const c = g.center();
      // 救援・撤収も城下の東の道へ出る。門前から岸へ斜めに向かうと町屋に突き当たる。
      // 11/28 12:25 クラウド 上田の持ち主（携帯の見なしで「山内の後詰」が段7に町屋の南 (60,27) から町屋の出口 (72,-14) へ戻って着いて待った・act 491秒/歴史好き 275秒）：出口を経るのは町屋の中（z<-8）の隊だけ
      const exit = n >= 5 && c.x < 68 && p.x >= 68 && c.z < -8
        // 11/18 23:15 クラウド 上田の持ち主（act bot の止まり「231s 本多忠政の先手 ord=move at(46,-38) 敵が遠く歩けず」）：
        //   門前の南（z<-34）から町屋の出口へ斜めに行くと、通りの南の町屋に突き当たって二十秒立った。門前の外れを経て通りに乗る
        ? [...(c.z < -40 ? [LANE_A, LANE_B, FRONT] : c.x < FRONT.x || (c.z < -34 && c.x < 56) ? [FRONT] : []), TOWN_EXIT] : [];
      const route = [...exit, ...via, p];
      let leg = 0;
      // 移動中に将の突撃へ釣られず、小路は縦隊で通る。到着後は元の陣形で接敵する。
      g.keepMoveOrder = true; g.march = true; g.focus = null;
      g.order = 'move'; g.dest = { ...route[0] }; g.speed = sp; g._uedaThen = then;
      g._uedaLegAt = rt.t;
      g.onArrive = function advance(q) {
        if (q.order !== 'move') return;
        q._uedaLegAt = rt.t;
        if (++leg < route.length) { q.dest = { ...route[leg] }; q.onArrive = advance; }
        else { q.order = then; q.anchor = { ...p }; q.dest = null; q.keepMoveOrder = false; q.march = false; }
      };
    };
    if (n === 1) {
      // 2:00 真田が出てくる：信繁の手の若い者の小隊が大手門から打って出て、北の田の刈田の衆を襲う
      sfx('horagai', 0.8);
      // 11/19 06:50 クラウド 上田の持ち主（act bot 段1の本人の討ち取り 1・0・1：小隊三十二人が五十五秒に一度に着き、本人は囲まれて避ける間に段2へ移った）：
      //   段4の門の槍・段5の荷駄と同じく、数と強さは変えず二度に分けて打って出す（二の手は十二秒後に門から）。誘い（段2）は一の手が担い、二の手は林の殿へ退く
      // 12/28 14:45 UTC クラウド 上田の持ち主（act --mobile 描かず 1430・1433 の足跡 POSLOG 二秒：打って出た小隊が十七人のはずが二人、二の手が十五人のはずが三人で生まれ
      //   （全戦共通の兵の上限で名の無い兵が削られた・門の槍の 12/25 と同じ根）、刈田の本人の二十五m 内の敵が百五十秒 0 のまま段の刻限 177秒で段2へ＝段1 の本人の討0〜1）：
      //   筋書きの組の印 capKeep を付けて上限で削らずに出す（数と強さ・道は同じ・?k1228k05s=0 で前）
      const sortOpt = (n) => ({ aim: { x: KARI.x - 4, z: KARI.z + 2 }, via: [FRONT, LANE_B, LANE_A], width: 7, morale: 100, walkFire: true, ...(K1228K05S ? { capKeep: n } : {}) });
      F.sortie = this.foe(rt, '打って出た真田の小隊', { x: GATE.x - 6, z: GATE.z - 2 }, [uS(3), uA(11), uG(3)], sortOpt(17));
      F.sortie.noRout = true; F.sortie._keep = true;
      // 12/28 10:50 UTC 上田の持ち主（足跡 1019・1022：段2 の始めに生ませた林の口の殿は、見えない所へ置き直されて本人の七十〜百五十m 先に生まれ、段2 の二十六秒で本人に届かず段2 の本人の討0）：
      //   殿は段1 の始めに林の奥（誘いの道の先）へ伏せて生ませておき、段2 でこの組を使う（数と強さは同じ・?k1228k05m=0 で前）
      if (K1228K05M) { F.lureRearPre = this.foe(rt, '林の口の真田の殿', { x: LURE[4].x + 2, z: LURE[4].z - 6 }, [uS(2), uA(10), uG(4)], { hold: true, width: 7, dmg: 0.5, dmgP: 1.1, facing: Math.PI / 4, queue: 'rest', capKeep: 16, pop: true, ambush: true }); const q = F.lureRearPre; q.k781solo = true; q.noAI = true; q.seekRange = 0; q.aggro = 0; q._k05pre = true; }
      F.w1A = aliveN(F.sortie); F.w1N = F.w1A + 15; F.k1 = rt.stats?.kills || 0;
      F.sortieB = null;
      rt.after(12, () => { if (F.step !== 1 || F.ending) return; F.sortieB = this.foe(rt, '打って出た真田の小隊', { x: GATE.x - 6, z: GATE.z - 2 }, [uS(2), uA(11), uG(2)], sortOpt(15)); F.sortieB.noRout = true; F.sortieB._keep = true; });
      // 11/18 07:55 クラウド 上田の持ち主（描かずの書き出し：本多・大久保が寄せ五十歩で町屋の小路 (45,-45) へ迎えに出て、
      //   真田の小隊は刈田（本人の居る北の田）へ着く前に討たれ、本人は段1・段2で討ち取り0だった）。田の東の脇で待ち、田へ来た真田を迎え撃つ
      // 12/05 18:10 クラウド 上田の持ち主（act bot --mobile 足跡 1743・1750 の六本：本人は刈田の西の端 (70〜74,-57〜-59) で小隊十三人と触れ、八歩内の味方0で避ける構えのまま
      //   東 (83〜95,-60) へ退き、段1の本人の討ち取り 0〜1）：本多の持ち場を刈田の東の端から本人の触れる所の脇へ六歩寄せる（刃の一割半・数と強さは変えない）
      F.honda.order = 'attack'; F.honda.seekRange = 16; F.honda.anchor = { x: KARI.x + 6, z: KARI.z + 6 };
      //   大久保は南の道から来ると小路で真田の前を塞ぐので、田の東（本多の後ろ）へ回る
      F.okubo.order = 'attack'; F.okubo.seekRange = 12; F.okubo.anchor = { x: KARI.x + 12, z: KARI.z + 10 };
      // 11/18 08:58 クラウド 上田の持ち主（act bot 4回のうち段1の本人の討ち取り0が3回・味方の討ち取り93〜98）：刈田と追撃の間（段1・段2）だけ、
      //   本人の組でない味方（牧野・本多・大久保）の刃を四割半に（三木の出城と同じ形）。数と強さの見た目は変えず、真田の小隊は本人の前まで残る。段3で元へ
      for (const g of [F.makino, F.honda, F.okubo]) if (g && g._dm0 == null) { g._dm0 = g.dmgMult ?? 1; g.dmgMult = g._dm0 * 0.45; }
      // 早く押し返して追撃へ進んだ後に、田へ戻す古い下知を出さない。
      rt.after(3, () => { if (F.step === 1 && !F.ending) rt.say('牧野康成', '城の門が開いた！　真田が刈田を襲うて来るぞ！', 3); });
      rt.after(7, () => { if (F.step === 1 && !F.ending) rt.say('本多忠政', '出て来たわ。田へ走れ、真田勢を退けよ！', 3); });
    } else if (n === 2) {
      // RETREAT→LURE：真田は城と逆の北へ、畦・田・林の間の細い道を、追えば追える間合いでちょこちょこ逃げる
      F.lureI = 0; F.lureT = rt.t;
      // 12/26 12:05 UTC クラウド 上田の持ち主（act --mobile 1144-2 の足跡：段3 の始めに林の伏兵が九十五〜百二十七m 先を二人で歩み寄る途中＝段3 で組んだ伏兵を
      //   共通の spawn_hide.js が見えない遠くへ移し、八人そろわないまま段3 が十二秒で締まり本人の討0（1139 の三本とも段3 の討0））：
      //   伏兵は段2 の始めに林の持ち場へ伏せて置き（屈み・撃たない・共通の ambush）、段3 で立たせる（数と強さ・持ち場は同じ・?k1226k05n=0 で前）
      if (K1226K05N && !F.ambL) for (const [k, dx, fa] of [['ambL', -13, Math.PI / 2], ['ambR', 13, -Math.PI / 2]]) {
        F[k] = this.foe(rt, '林の伏兵', { x: TRAP.x + dx, z: TRAP.z + 2 }, [uS(2), uG(6)], { hold: true, width: 6, dmg: 0.5, facing: fa, queue: 'rest', ambush: true, capKeep: 8 });   // 上限で八人のうち二〜五人しか組まれない（act 1303 の足跡 L5 R2）ので筋書きの組として八人出す
        F[k].noAI = true; F[k].seekRange = 0; F[k].aggro = 0; F[k]._k05pre = true;
      }
      const g = F.sortie;
      if (live(g)) { g.noRout = true; g.morale = 100; this.lureNext(rt); }
      if (g?.units.some((u) => u.alive && !u.gone)) {
        rt.say('徳川の足軽', '逃げるぞ！　逃すな！', 2.6);
        rt.after(3.5, () => rt.say('大久保忠隣', '追え、追え！　小勢じゃ、揉み潰せ！', 3));
        rt.after(10, () => rt.say('徳川の足軽', 'ははっ、真田も口ほどにもない！', 2.8));
      } else {
        rt.say('本多忠政', '田は押さえた！　北の林を確かめよ！', 3);
      }
      // 11/18 15:05 クラウド 上田の持ち主（描かずの数え：田の小隊が八十秒までにほぼ討たれ、追撃の段の九十秒に本人の60m内の敵0〜3・K281）：
      //   林の奥（誘いの道の先）から殿の一隊が林の口へ出て、畦の上の徳川を槍と鉄砲で待つ。囲みの段で伏兵と共に撃ち、共に林へ去る
      // 12/26 02:15 UTC 上田の持ち主（act 0144 の足跡：拾いに出る殿は (48,-123) から四十m を寄せて、段2 の四十三秒に本人と触れた＝着く前に段が締まる）：
      //   拾いに出る時だけ、殿は林の奥でなく誘いの道の林の際（LURE[2]）から出る（数と強さ・道は同じ・?k1226k05d=0 で前）
      const rearPick = K1226K05D && K1224K05R && aliveN(g) < 4;
      if (K1228K05M && F.lureRearPre?._k05pre) { const q = F.lureRearPre; q._k05pre = false; q.ambush = false; q.noAI = false; if (q._ai) q._ai.ambushDone = true; for (const u of q.units) { u._crouch = false; if (u.takeNonPlayer === 0.15) u.takeNonPlayer = null; } }   // 伏せを解いて段2 の殿に使う
      F.lureRear = (K1228K05M && live(F.lureRearPre)) ? F.lureRearPre : this.foe(rt, '林の口の真田の殿', rearPick ? { x: LURE[2].x - 2, z: LURE[2].z - 4 } : { x: LURE[4].x + 2, z: LURE[4].z - 6 }, [uS(2), uA(10), uG(4)], { hold: true, width: 7, dmg: 0.5, dmgP: 1.1, facing: Math.PI / 4, queue: 'rest', ...(K1228K05M ? { capKeep: 16, capKeepWait: true } : {}) });   // 12/28 10:25 UTC 上田の持ち主（足跡 1019：殿が本物の兵の上限で十六人のうち二人しか組まれず、本人の百五十m 先に居た）＝伏兵と同じく筋書きの組として十六人出す（?k1228k05m=0 で前）   // 12/12 15 UTC クラウドし（重さ）：十六人を一コマで作り 29ms（携帯の真似・描かず 83秒）→ 一コマ二人ずつ（?apx k05noq で前）
        // 本人へは一割増し（act bot「無傷で24人」）
      F.lureRear.order = 'move'; F.lureRear.dest = { x: TRAP.x + 5, z: TRAP.z + 4 }; F.lureRear.seekRange = 0;
      // 12/27 21:50 UTC クラウド 上田の持ち主（act --mobile 2016 の足跡：段2 の始め、拾いに出るはずの殿が本人の百二十二m で [hold] のまま＝
      //   全戦共通の波の待ち（wave_gather.js：二十人に足りない組を出所で二十四秒待たせる）が十六人の殿を生まれの〇・三秒後に止め、拾いの歩みが消えて段2 の本人の討0）：
      //   殿の道（林の口・拾いの田の側・戻り）は筋書きで決めてあるので、段1 の打って出る小隊と同じく波の待ちから外す（数と強さ・道は同じ・?k1227k05w=0 で前）
      if (K1227K05W) F.lureRear.k781solo = true;
      F.lureRear.onArrive = (q) => { if (q.order === 'move') { q.order = 'hold'; q.dest = null; q.anchor = { x: TRAP.x + 5, z: TRAP.z + 4 }; q.seekRange = 20; } };
      // 12/24 03:35 UTC クラウド 上田の持ち主（act --mobile 0316 の二本とも段2 の本人の討ち0・足跡：段2 の間 本人の二十五m 内の敵0＝誘いの小隊は段1 で討たれ尽くし、
      //   追う相手が居ないまま林の口へ歩いて段3 へ送られた）：誘いの小隊が四人に満たない時は、林の口の殿が退く味方を拾いに誘いの道の田の側（LURE[1]）まで出て、
      //   追って来た本人と打ち合い、本人が二人討つか二十八秒で林の口へ戻る（殿の数・強さ・段の決まりは同じ・?k1224k05r=0 で前）
      if (K1224K05R && aliveN(g) < 4) {
        F.k05rear = { t: rt.t, k: rt.stats?.kills || 0, back: false };
        F.lureRear.dest = { x: LURE[1].x, z: LURE[1].z - 2 };
        F.lureRear.onArrive = (q) => { if (q.order === 'move' && !F.k05rear?.back) { q.order = 'hold'; q.dest = null; q.anchor = { x: LURE[1].x, z: LURE[1].z - 2 }; q.seekRange = 16; q.aggro = 10; } };
      }
      // 段1の二の手は誘いの道を先に林の口へ退き、殿と並ぶ（囲みの段で共に撃ち、共に去る）
      if (live(F.sortieB)) { const b = F.sortieB; b.order = 'move'; b.dest = { x: TRAP.x - 4, z: TRAP.z + 4 }; b.seekRange = 0; b.onArrive = (q) => { if (q.order === 'move') { q.order = 'hold'; q.dest = null; q.anchor = { x: TRAP.x - 4, z: TRAP.z + 4 }; q.seekRange = 20; } }; }
      // 本多・大久保の手も追う。追ううちに隊列が田の畦に細く伸びる
      for (const [g2, dx] of [[F.honda, 4], [F.okubo, 10]]) if (live(g2)) { g2.seekRange = 18; go(g2, { x: LURE[1].x + dx, z: LURE[1].z + 6 }, 'attack'); }
    } else if (n === 3) {
      if (K1226K05D && F.lureRear) for (const v of F.lureRear.units) { if (v._catchRun === 6.5) v._catchRun = 0; if (v.takeNonPlayer === 0.15) v.takeNonPlayer = null; }   // 段2 の殿の駆けと刃の一割半を外す（12/26 01:50）
      // AMBUSH：細い道の左右の林から鉄砲、前の真田は向き直る（「追わされた」）
      F.ambT = rt.t; F.k3 = rt.stats?.kills || 0;
      // 12/19 10:40 UTC クラウド 上田の持ち主（act bot --mobile 1025・1026・1029 で段3 の本人の討ち0・味方の討ち240＝足跡で、田の口 (66,-76) に戻った本人へ
      //   追い討ちに来た林の口の殿 十人が、本人の二・二m に一人も入らぬまま三十秒で味方の手に討ち尽くされた）：追わされて崩れた徳川の手は、
      //   本人がこの段で一人討つまで刃を四割半のまま（段1・2 と同じ・数と強さの見た目は同じ）。本人が一人討つか段4で元へ（?apx k05s3b で前）
      const s3b = !(typeof window !== 'undefined' && window.__apx?.k05s3b);
      if (!s3b) for (const g of [F.makino, F.honda, F.okubo]) if (g && g._dm0 != null) { g.dmgMult = g._dm0; g._dm0 = null; }
      if (s3b) for (const g of [F.makino, F.honda, F.okubo]) if (g && g._dm0 != null) g.dmgMult = g._dm0 * 0.45;
      const inTrap = dist(rt.player.u.pos, TRAP) < 26;
      F.delay += inTrap ? 18 : 10;
      sfx('volley', 1);
      rt.after(0.6, () => sfx('volley', 0.8));
      // 段2 で伏せた伏兵が居れば立たせる（12/26 k1226k05n）。居なければ前のとおりここで組む
      for (const k of ['ambL', 'ambR']) { const g = F[k]; if (g && g._k05pre) { g._k05pre = false; g.ambush = false; if (g._ai) g._ai.ambushDone = true; for (const u of g.units) { u._crouch = false; if (u._k05o) { u._k05o = false; u.takeNonPlayer = null; } } if (!g.units.some((u) => u.alive)) F[k] = null; } }
      if (!F.ambL) F.ambL = this.foe(rt, '林の伏兵', { x: TRAP.x - 13, z: TRAP.z + 2 }, [uS(2), uG(6)], { hold: true, width: 6, dmg: 0.5, facing: Math.PI / 2, queue: 'rest' });   // 12/12 クラウドし：左右の伏兵 十六人を同じコマで作らない
      if (!F.ambR) F.ambR = this.foe(rt, '林の伏兵', { x: TRAP.x + 13, z: TRAP.z + 2 }, [uS(2), uG(6)], { hold: true, width: 6, dmg: 0.5, facing: -Math.PI / 2, queue: 'rest' });   // 12/12 クラウドし：左右の伏兵 十六人を同じコマで作らない
      // 林の射手はこの段の下知で撃って退く。共通の立て直しで射撃を止めない。
      for (const g of [F.ambL, F.ambR]) { g.seekRange = 26; g.aggro = 10; g.noAI = true; }
      if (live(F.sortie)) { const s = F.sortie; s.onArrive = null; s.order = 'attack'; s.seekRange = 22; s.aggro = 14; s.speed = 3.8; }
      // 12/13 01 UTC クラウド 上田の持ち主（天王寺の関所 ✕ 点68：段3 の十六秒の斬り合い0＝林の口の殿と段1の二の手は持ち場で構えたまま、追う徳川が来ずに撃つだけだった）：
      //   「前の真田は向き直る」の通り、林の口の殿と二の手も囲みの前から追う徳川へ槍を入れる（数と強さは同じ・段4で林へ去るのも同じ）。?apx k05amb3 で前
      if (!(typeof window !== 'undefined' && window.__apx?.k05amb3)) for (const s of [F.lureRear, F.sortieB]) if (live(s)) { s.onArrive = null; s.order = 'attack'; s.dest = null; s.seekRange = 30; s.aggro = 14; s.speed = 3.8; }
      for (let i = 0; i < 5; i++) rt.army.smoke(TRAP.x - 12, rt.world.heightAt(TRAP.x - 12, TRAP.z) + 1.4, TRAP.z - 6 + i * 3, 1, 0);
      for (let i = 0; i < 5; i++) rt.army.smoke(TRAP.x + 12, rt.world.heightAt(TRAP.x + 12, TRAP.z) + 1.4, TRAP.z - 6 + i * 3, 1, 0);
      rt.after(0.8, () => rt.say('徳川の足軽', '左右の林から撃って来た！', 2.6));
      rt.after(4, () => rt.say('本多忠政', '追わされたか……！　田まで退け、囲みを抜けよ！', 3.2));
      rt.after(9, () => rt.say(NOBU, '深追いは無用。少し削れば、それでよい', 3));
      // 55秒で伏兵は林へ去る（殺し尽くさない。時を奪えばよい）
      rt.after(55, () => { for (const g of [F.ambL, F.ambR, F.sortie, F.sortieB, F.lureRear]) this.away(rt, g, { x: 46, z: -136 }); });
      for (const [g2, p] of [[F.honda, { x: OUT.x - 4, z: OUT.z - 2 }], [F.okubo, { x: OUT.x + 8, z: OUT.z + 4 }]]) rt.after(8, () => go(g2, p, 'attack'));
    } else if (n === 4) {
      for (const g of [F.makino, F.honda, F.okubo]) if (g && g._dm0 != null) { g.dmgMult = g._dm0; g._dm0 = null; }   // 段3 の刃の四割半を元へ（12/19 k05s3b）
      // 7:00 城を直接攻める：門と土塀へ短く圧力。一時はかなり近づける
      for (const g of [F.ambL, F.ambR, F.sortie, F.sortieB, F.lureRear]) this.away(rt, g, { x: 46, z: -136 });
      sfx('taiko', 1);
      if (F.hideU) F.hideU._crouch = false;   // 本陣の秀忠が床几から立つ
      rt.say('本多忠政', '……追うては戻るばかり。また時を失うたわ', 3);
      rt.after(3.4, () => rt.say('秀忠の使番', '美濃の方より急使！　「先を急がれよ」との事！', 3.4));
      rt.after(7.2, () => rt.say('徳川秀忠', '外へ出て来るなら、もう城を落とす。大手門へかかれ！', 3.4));
      // 門前の持ち場で出撃兵を迎える。「攻めよ」の三十五歩の寄せで塀内の射手を追わせない。
      // 12/05 17:50 クラウド 上田の持ち主（act bot --mobile 足跡 1741 の二本：門前 (42〜47,-37) で門の槍に寄られた時、本人の八歩内の味方は大久保の五人だけ・手勢は〇〜三人＝
      //   本多・大久保の持ち場が本人の八歩後ろ (48,-36)(48,-24) で、本人が一人で槍を受けて避ける構えのまま退き、段4の本人の討ち取り 0・0）：
      //   寄せ手は門前に横一列で取り付く。本多・大久保の持ち場を本人の左右の脇（四歩後ろ・六歩横）へ寄せる（数と強さは変えない）
      // 12/05 18:20 同上（act bot --mobile 1803-3：本人が段4の十二秒で門前へ駆け着き、本多・大久保は小路の途中で八歩内の味方0のまま門の槍に囲まれ174秒に倒れた）：本多・大久保は門前へ駆け足（3.8→4.6）で寄せる
      for (const [g, p] of [[F.honda, { x: FRONT.x + 4, z: FRONT.z - 6 }], [F.okubo, { x: FRONT.x + 4, z: FRONT.z + 6 }], [F.makino, { x: TOWN.x + 6, z: TOWN.z - 14 }]]) { go(g, p, 'hold', g === F.makino ? 3.8 : 4.6, g === F.makino ? [] : [LANE_A, LANE_B, FRONT]); if (live(g)) g.seekRange = 14; }
      // 榊原の騎馬は南の町屋（46,-18）に隊列の端を埋めず、東の道で二の手を保つ。
      go(F.saka, { x: 64, z: -24 }, 'hold', 3.8, [{ x: 88, z: -14 }, { x: 72, z: -14 }]);
      // 二の手は東の道を守り、近くに寄った敵には持ち場から応じる。
      if (live(F.saka)) F.saka.seekRange = 22;
      F.reAt = 0;
    } else if (n === 5) {
      // 9:00 また後ろから真田：荷駄が襲われ、城攻めを止められる（「あと少しだったのに」）
      sfx('horagai', 0.7);
      F.frontExited = rt.player.u.pos.x >= FRONT.x + 6 && rt.player.u.pos.z >= LANE_B.z;
      F.townExitReached = rt.player.u.pos.x >= 68;
      for (const g of [F.yari, F.yariB, F.yari2, F.re]) this.back(g);
      F.delay += 15;
      // 11/19 06:00 クラウド 上田の持ち主（描かずの足跡 05:46・05:49：荷駄の小隊二十二人が一度に本人へ寄り、本人は四人以上に囲まれて避け続け、
      //   門の前・田の方へ退いた＝段5の本人の討ち取り 0・1・2・0）：段4の門の槍と同じく、数と強さは変えず二度に分けて襲わせる（二の手は十二秒後）
      //   1/01 同上：足跡 0407 の二本で一の手十一人が五人・二の手が二人まで共通の兵の上限で削られた＝段1 の打って出る小隊と同じ印 capKeep で削らず出す（?k0101raid=0 で前）
      const raidOpt = (n) => ({ aim: { x: NIDA.x - 2, z: NIDA.z + 4 }, width: 6, morale: 100, dmg: 0.5, ...(K0101RAID ? { capKeep: n } : {}) });
      F.raid = this.foe(rt, '荷駄を襲う真田の小隊', RAID, [uS(3), uA(9), uG(3)], raidOpt(15));   // 11/18 クラウド K365：十六人では荷駄の前で味方に一息で討たれ、本人の40m 内の敵が1人だった。二十八人に
      F.raid.noRout = true; F.raid._keep = true;
      F.w5A = aliveN(F.raid); F.w5N = F.w5A + 13; F.nidaAt = 0; F.k5 = rt.stats?.kills || 0;
      F.raidB = null;
      // 1/01 クラウド 上田（12/28 15:10 の行「二の手が出ず」の根・描かずの足跡 0356・0411）：二の手は rt.after(12) で出していたが、段の替わり目に共通の関（k1489_gate.js）が閉じると戦の時計を丸ごと預かるので 45 秒後や段の終わりまで出ず、
      //   出ても本人の枠を避けて百七十m 先に組まれ（bhelp.js K1228①）、二十人に足りず波の待ち（wave_gather.js）で二十四秒立った。時計を使わず一の手のすぐ後に一コマ二人ずつで作り、波の待ちから外す（遠い分の歩みが二の手の間。数・強さ・道は同じ・?k0101raid=0 で前）
      if (K0101RAID) {
        F.raidB = this.foe(rt, '荷駄を襲う真田の小隊', RAID, [uS(2), uA(9), uG(2)], { ...raidOpt(13), queue: 'rest' }); F.raidB.noRout = true; F.raidB._keep = true; F.raidB.k781solo = true;
        F.w5N = F.w5A + Math.min(13, F.w5A);   // 携帯は十一人（敵は八割）＝討った数の数えを出る人数に合わせる（一の手と同じ数）
      } else rt.after(12, () => { if (F.step !== 5 || F.raidGone) return; F.raidB = this.foe(rt, '荷駄を襲う真田の小隊', RAID, [uS(2), uA(9), uG(2)], raidOpt(13)); F.raidB.noRout = true; F.raidB._keep = true; });
      // 11/18 14:50 クラウド 上田の持ち主（夜50-41 の描かずの通し：200秒＝荷駄の段で本人の30〜60m の敵0・K281）：
      //   荷駄を襲う小隊は本人の前で一息に討たれ、その後ろに敵が居なかった。尼ヶ淵の岸の藪から二の手（鉄砲と槍）を出し、
      //   荷駄から四十〜五十歩の岸の上で二十秒ほど撃ってから荷駄へ寄せる（後ろの層。段の進みには数えない・小隊と共に退く）
      // 11/18 22:50 クラウド 上田の持ち主 ⑥（gate4 写真 中前・中右：川の上に赤い▼だけが浮き、下に兵が見えない）：
      //   二の手は尼ヶ淵の向こう岸（86,60）から出て、川の中（80,38＝流れの真ん中から三歩）に立ち、深さ1.4m の水に体が沈んでいた。
      //   出る所も立つ所も、手前の岸の上（流れの縁から五歩）に置く。荷駄からの間合いは四十歩のまま
      // 12/12 クラウド 上田の持ち主（重さ・引っかかり）：描かずの一コマ計り（段取りの ms）で段5に入るコマが 31ms（パソコン・携帯ではその三倍ほど）。
      //   荷駄の小隊十五人と二の手二十二人を同じコマに生んでいた。二の手は藪から出るので、八コマ後（〇・四秒）に分けて生む（数・場所・強さは同じ）
      rt.after(0.4, () => { if (F.step !== 5 || F.ending) return;
      F.raid2 = this.foe(rt, '岸の藪から撃つ真田の二の手', { x: 88, z: 31 }, [uG(8), uA(12), uS(2)], { hold: true, width: 8, dmg: 0.45, facing: -Math.PI / 2, queue: 'rest' });   // 12/12 08 UTC：十八人を一コマで作り 46ms → 一コマ二人ずつ（?apx k05noq で前）
      F.raid2.noRout = true; F.raid2._keep = true; F.raid2.order = 'move'; F.raid2.dest = { x: 78, z: 32 };
      F.raid2.onArrive = (q) => { if (q.order === 'move') { q.order = 'hold'; q.dest = null; q.anchor = { x: 78, z: 32 }; q.seekRange = 34; } };
      });
      // 11/28 14:15 クラウド 上田の持ち主（歴史好き bot 255秒「棒立ち」岸の藪から撃つ真田の二の手17人 [attack]）：fixed の横陣は attack に替えても持ち場 (78,32) に留まり、
      //   隊の38m 内に敵が来るまでは前の段が十四歩・後ろの段が六歩・三歩の内にしか出ず、荷駄の前の本人から三十歩ほどで立ち尽くした。
      //   上の紙の通り、二十秒撃った後は荷駄の南の脇（町屋の道の口）へ歩いて寄せ、着いたら後ろの段も斬り込む（数と強さは同じ）
      rt.after(30, () => {
        if (!live(F.raid2) || F.raid2._away || F.step !== 5) return;
        const q = F.raid2; q.seekRange = 90; q.aggro = 16; q._apCharge = true;
        q.order = 'move'; q.dest = { x: NIDA.x - 4, z: NIDA.z + 14 };
        q.onArrive = (g) => { if (g.order === 'move' && !g._away) { g.order = 'attack'; g.dest = null; g.onArrive = null; } };
      });
      rt.say('秀忠の使番', '後方に真田勢！　荷駄が襲われております！', 3.2);
      rt.after(3.6, () => rt.say('徳川の足軽', 'あと少しだったのに！　……またかよ', 2.8));
      rt.after(7.5, () => rt.say('本多忠政', '荷駄を失えば西へは上れぬ。戻れ！　深追いはするな', 3.2));
      rt.after(14, () => rt.say('徳川秀忠', 'またか……！　城一つに、何刻かけておる', 3));
      // 11/18 クラウド 上田の持ち主（act bot「本多忠政の先手の兵が門の前 (44,-30) から町屋の出口へ二十秒動かない・近い味方1.2m」）：
      //   大久保の手の持ち場 (56,-26) が門の前から町屋の出口への道の上で、荷駄へ急ぐ本多の兵がその槍衾に詰まった。道の北の空き地（66,-32）へ退ける
      go(F.okubo, { x: FRONT.x + 26, z: FRONT.z - 2 });
      go(F.saka, { x: 72, z: -22 });
      go(F.honda, { x: NIDA.x - 8, z: NIDA.z - 4 }, 'attack');
      // 11/18 クラウド 上田の持ち主（cloud-10 見回りの「敵を前に20秒止まった」）：信之の手は持ち場（94,-44）で寄せ八歩のまま、
      //   二十三歩先へ荷駄の真田が来ても槍を構えて立ち尽くした。持ち場は動かさず、二十五歩の内に来た寄せ手だけ迎え撃つ
      if (live(F.nobu)) F.nobu.seekRange = 25;
    } else if (n === 6) {
      // 11:00 関ヶ原から急使。攻めを止め、神川の岸に兵をまとめる。真田は無理に追わない
      sfx('horagai', 0.9);
      for (const g of [F.raid, F.raidB]) if (live(g)) this.away(rt, g, { x: 86, z: 56 });
      if (live(F.raid2)) this.away(rt, F.raid2, { x: 90, z: 64 });
      // 刈田の小競り合いと急使の到着は別の日。日付を先に示し、声を順に読める間を残す（critic60 X15・U4）。
      rt.banner('九月八日', '');
      rt.after(1.2, () => rt.say('秀忠の使番', '内府様より急使！　「上田にかかずらわず、急ぎ美濃へ上られよ」！', 4));
      rt.after(5.6, () => rt.say('徳川秀忠', '……ここまで来て、退くのか。……いや。攻めを止めよ。西へ急ぐ', 3.6));
      rt.after(10.2, () => rt.say('本多忠政', '負うた者を担げ。鉄砲と荷駄を先に、神川の岸へまとまれ！', 3.4));
      rt.after(16.2, () => rt.say('真田昌幸', '追うな。時は奪うた。それでよい', 3));
      // 集合先は全隊とも西岸。東へ足すと神川（半幅十二歩）の水中に並んでしまう。
      // 11/17 クラウド 上田の持ち主（③：200秒の写真で岸に本人一人・向こう岸に幟が数本だけ＝cloud-08 の見回り）：
      //   榊原の隊は西岸でなく浅瀬の東の口へ渡し、渡る兵を受ける殿の構えで西を向いて並ばせる（本物の兵。数は変えない）。
      //   集まりは急ぎ足（3.7→4.2）にして、本人が岸に着く頃に諸隊が揃って見えるようにする
      // 11/28 12:10 クラウド 上田の持ち主（歴史好き bot「敵が近いのに、まわりの兵の多くが棒立ち」5回・225秒 榊原13・本多9・大久保5 が [move]）：
      //   荷駄で斬り合う最中に一斉に行軍の move へ替えると、隣の敵とは戦わず列も組めず固まった。四秒だけその場で構え（hold）、
      //   荷駄の真田が退く間を受けてから岸へ向かう（本多の下知は十秒後なので遅れは見えない。数と道は変えない）
      // 11/29 07:58 クラウド 上田の持ち主（歴史好き --mobile 285秒「棒立ち」榊原康政の隊[move]9・荷駄を襲う真田の小隊[retreat]3＝構えの四秒の後も
      //   退く荷駄の真田が十四歩内に残ったまま行軍の move へ替わり、隣の敵と戦わずに立った）：十四歩内に敵の残る隊は構えのまま二秒ずつ待つ（四度まで＝八秒。数と道は変えない）
      // 11/29 09:00 同上（歴史好き --mobile 295秒「棒立ち」榊原康政の隊[move]6・真田信之の手[move]4＝十四歩の外・三十歩の内に敵が残るまま行軍へ替わって立った）：待つ間合いを十四→二十二歩に
      const foeNear = (g) => { const c = g.center(); return !!rt.army.nearestEnemy({ pos: { x: c.x, y: 0, z: c.z }, team: 0 }, 22, (o) => !o.fleeing && !o.noTarget && !o.gone); };
      const rallyGo = (tries = 0) => {
        let wait = false;
        for (const [g, p] of [[F.okubo, { x: FORD_W.x - 8, z: -14 }], [F.makino, { x: FORD_W.x - 12, z: 22 }], [F.honda, { x: FORD_W.x - 2, z: FORD_W.z - 6 }], [F.nobu, { x: FORD_W.x - 8, z: FORD_W.z + 8 }]]) {
          if (!live(g) || g._uedaRally) continue;
          if (tries < 4 && foeNear(g)) { wait = true; continue; }
          g._uedaRally = true; go(g, p, g === F.honda ? 'attack' : 'hold', 4.2);
        }
        if (live(F.saka) && !F.saka._uedaRally) {
          if (tries < 4 && foeNear(F.saka)) wait = true;
          else { F.saka._uedaRally = true; const sc = F.saka.center(); go(F.saka, { x: FORD_E.x - 4, z: -10 }, 'hold', 4.2, sc.x < FORD_E.x - 3 ? [{ x: FORD_W.x, z: FORD_W.z - 4 }, { x: FORD_E.x, z: FORD_E.z - 4 }] : []); }
        }
        if (wait) rt.after(2, () => { if (F.step === 6) rallyGo(tries + 1); });
      };
      for (const g of [F.okubo, F.makino, F.honda, F.nobu, F.saka]) if (live(g)) { const c = g.center(); g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; g.keepMoveOrder = false; g.march = false; g.onArrive = null; }
      rt.after(4, () => { if (F.step === 6) rallyGo(); });
      if (live(F.nida)) go(F.nida, { x: FORD_W.x - 4, z: 4 }, 'hold', 3.2);
      // 11/18 22:10 クラウド 上田の持ち主（⑥②「神川の渡りで本人ひとり川の中・左右が空」：描かずの数え＝本人が川の中の時、十歩内の味方0〜5人。
      //   殿の榊原は渡りの口から南へ二十二歩、諸隊は西岸の後ろで、本人だけが先に川へ入った）：本多の下知「鉄砲と荷駄を先に」の通り、
      //   荷駄は下知の後に先に渡って東岸の口の北に控え、榊原は口の南の脇で受ける。本人は両の手の間を渡る。数は変えない
      rt.after(14, () => { if (F.step === 6 && live(F.nida)) go(F.nida, { x: FORD_E.x - 6, z: FORD_E.z + 9 }, 'hold', 3.2, [{ x: FORD_W.x, z: FORD_W.z + 4 }, { x: FORD.x, z: FORD.z + 4 }]); });
      F.rallyAt = 0;
      // 11/18 クラウド K365（ジャーニー⑥「城から新手が出て町屋の道を追って来る（姿が見える距離で）」）：岸の段の間、本人の40m 内の敵が0人で、
      //   岸に立つだけだった。門の内から追い討ちの一組を出し、町屋の東の道を岸まで追わせる（崩れず、⑦で城へ戻る）
      // 11/18 クラウド 上田の持ち主（描かずの書き出し：門の内から出た追い討ちが岸へ着くのに七十秒かかり、本人は岸で六十秒ひとりで待った＝「斬り合う相手が少なくて退屈」）：
      //   門の前の道は退く本多・大久保の手で詰まり、門を出た所から出しても町屋で味方とぶつかって進めなかった。
      //   一の段で真田が打って出た北の田（味方の居ない所）から、田の東の畦を岸へ急ぎ足で追わせ、二十秒ほどで岸へ届かせる。数は変えない
      // 11/28 クラウド 上田の持ち主（K712「兵が近くで湧くのはやめて」：全戦の数え k712/all64.md で追い討ちの真田勢が本人の34m 内に湧いた）：
      //   北の田が本人の120m 内なら、田の奥の見えない所（本人から125m 先・k712FarSpot）に立て、北の田を通って岸へ急がせる。数は変えない
      let chaseAt = { x: KARI.x, z: KARI.z }, chaseFar = false;
      const cpp = rt.player?.u?.pos;
      if (cpp && Math.hypot(cpp.x - KARI.x, cpp.z - KARI.z) < 120) { const q = k712FarSpot(rt, KARI); if (q) { chaseAt = q; chaseFar = true; } }
      // 12/25 16:20 UTC クラウド 上田の持ち主（act bot --mobile 描かず 1601・1606：段6で本人が岸に着いてから二十秒、二十五m 内に敵0＝追い討ちは
      //   田の奥（121,-123）から北の田を回って百四十m を、共通の歩み（徒は三・六m の上限・遅れを待つ）で四十五秒かけて来た）：
      //   遠くに立てた時は北の田の回り道を省いて畦の東から岸へ、徒も駆けて（五・二）来させる。岸の二十五m に入れば駆けを解く（数・強さは同じ・?k1225k05c=0 で前）
      const k05c = chaseFar && K1225K05C;
      F.chase = this.foe(rt, '追い討ちの真田勢', chaseAt, [uS(5), uA(22), uG(4)], { aim: { x: FORD_W.x - 6, z: FORD_W.z - 2 }, via: [...(chaseFar && !k05c ? [{ x: KARI.x, z: KARI.z }] : []), { x: 88, z: -30 }], width: 7, morale: 100, dmg: 0.45, facing: Math.PI * 0.3 });
      F.chase._keep = true; F.chase.speed = chaseFar ? 5.2 : 4.7;
      if (k05c) { F.chase.footRunCap = 5.2; F.chase._k05run = true; for (const v of F.chase.units) if (v.alive) v._catchRun = 5.2; }
      rt.after(chaseFar ? 26 : 19.6, () => { if (F.step === 6 && live(F.chase)) rt.say('徳川の足軽', '北の田から真田が追うて来る！', 2.6); });
      // 信繁の手が一度だけ後衛へ出て、一撃してすぐ退く（一騎打ちにしない）。22秒後では岸の段の間に届かなかったので12秒後に
      //   11/18 20:55 同上：門から岸まで五十秒かかり、着いて十秒で段が明けた。12→6秒後に出して、岸で斬り合う間を残す
      rt.after(6, () => {
        const nb = F.nobushige;
        if (!live(nb) || F.step !== 6) return;
        F.nbOut = rt.t;
        nb.stay = false; nb.noAI = false;
        // 門内の土塀（x=10）の南の開口を、隊列の幅も空けて回る。
        // 門の外でも岸へ直進せず、町屋の北を通って荷駄の道へ出る。
        const route = [{ x: GATE.x - 6, z: GATE.z + 10 }, { x: GATE.x - 6, z: GATE.z }, { x: GATE.x + 7, z: GATE.z }, FRONT, { x: 72, z: -14 }, { x: FORD_W.x - 10, z: FORD_W.z - 2 }];
        // 11/18 20:55 クラウド 上田の持ち主（描かずの足跡：信繁の手が門内の土塀の角 (11,-29) と東の塀の内 (22,-15〜-24) に六十五秒詰まり、
        //   岸の段で本人の二十歩内の敵が0のまま七十五秒立つだけだった）：曲がり角ごとに move の行き先を替えると、遅れた兵が次の角へ塀を
        //   またいで直進し塀に貼り付いた。道順（path）の縦列で角を一つずつ通し、着いたら本人へ掛かる。数と強さは変えない
        nb.formation = 'column'; nb.colW = 2;
        nb.order = 'path'; nb.path = route.map((p) => [p.x, p.z]); nb.pathIdx = 0; nb.dest = { ...route[route.length - 1] }; nb.anchor = { ...route[0] }; nb.speed = 5.2;
        // 岸へ着くまでは道順を保ち、到着後に迎撃へ移る。
        nb.seekRange = 0; nb.aggro = 0;
        nb.onArrive = (q) => {
          if (F.step !== 6 || F.nbBack) { q.onArrive = null; return; }
          F.nbAt = rt.t;
          q.order = 'attack'; q.seekRange = 20; q.aggro = 14; q.onArrive = null;
        };
        rt.say('徳川の足軽', '城から騎馬が来る！　六文銭じゃ！', 2.8);
      });
    } else if (n === 7) {
      // 13:00 関ヶ原へ急ぐ：撤退でなく行軍
      sfx('horagai', 0.7);
      F.crossedRiver = rt.player.u.pos.x >= FORD_E.x - 3;
      // 撤収前に東岸へ渡っていた場合も、行軍の時間をここから数える。
      F.step7CrossT = F.crossedRiver ? rt.t : null;
      if (live(F.nobushige) && !F.nbBack) { F.nbBack = true; this.back(F.nobushige); }
      // 追い討ちは城へ戻さず（町屋の口で本人が追って撃ち続け、⑦が十分止まった）、北の藪へ去らせ、狙いから外す
      if (live(F.chase)) { this.away(rt, F.chase, { x: 86, z: 66 }); for (const u of F.chase.units) u.noTarget = true; }
      // 11/17 クラウド kaito2：⑦で本人が城下の北（73,-43）・町屋の口（75,-11）に立ち、城の内や藪の真田を鉄砲で狙い続けて
      //   中山道へ向かわず、act bot が二度 1080 秒の時切れになった（cloud-06 の全戦の流し・自分の流し）。⑦は戦わずに西へ急ぐ段なので、
      //   残る真田の兵は狙いの外にする（真田は無理に追わない＝ueda2_spec の 11:00〜）
      F.noTgt7 = () => { for (const u of rt.army.units) if (u.team === 1 && u.alive && !u.noTarget) u.noTarget = true; };
      F.noTgt7();
      rt.say('本多忠政', '川を渡れ。中山道を西へ、夜通し駆けるぞ', 3);
      rt.after(5, () => rt.say('徳川の足軽', '……もう遅れておるのではないか', 2.6));
      // 11/17 K355 iMac n-kwatch（センゴク権兵衛 27巻から：退路の神川の上の堰を真田が切り、増えた水の中を退いた＝第二次上田の「濁流からの退却」）。
      //   まだ渡っていない時だけ、遠い地鳴り（雷の低い音）と声一つで、急いで渡る訳を足す（川の形と深さは変えない）
      rt.after(9, () => {
        if (F.ending || rt.over || F.crossedRiver) return;
        sfx('thunder', 0.45);
        rt.say('徳川の足軽', '上の堰が切られたぞ！　神川の水が増える、早う渡れ！', 3.2);
      }, true);
      // 11/18 クラウド kaito2（⑥初めての人の目「⑦の行軍の先に長い兵列が見えない」）：諸隊が中山道の一点（MARCH の先）に固まり、
      //   街道を西へ急ぐ列に見えなかった。街道の道筋（MARCH から北の先へ）に沿って、秀忠の本陣を先頭に隊を九歩ごとに並べ、
      //   渡った本人の前に長い縦列が続くようにする（本物の兵のまま。数は変えない）
      const RD = { x: 10 / Math.hypot(10, 40), z: 40 / Math.hypot(10, 40) }, ROAD_MID = { x: MARCH.x - 20, z: MARCH.z - 40 };
      const k = [[F.hide, 80], [F.saka, 70], [F.honda, 60], [F.okubo, 51], [F.makino, 42], [F.nobu, 33], [F.nida, 24], [F.mine, 12]];
      k.forEach(([g, s], i) => {
        if (!live(g)) return;
        g.stay = false;
        // 11/18 22:20 クラウド 上田の持ち主：段6で先に渡った荷駄（東岸の口 126,13）が FORD_E の手前と見なされ、西岸へ戻って渡り直していた。川の真ん中より東は渡らない
        const via = g.center().x < FORD.x ? [FORD_W, FORD_E, ROAD_MID] : [];
        const side = (i % 2 ? 1.5 : -1.5);
        go(g, { x: MARCH.x + RD.x * s + RD.z * side, z: MARCH.z + RD.z * s - RD.x * side }, 'hold', 3.6, via);
      });
      // 11/18 クラウド 上田の持ち主（⑥初めての人の目：⑦の写真で街道の列が二人並びの細い一筋・③太い塊）：神川の東の後詰（本物の兵 約百六十・五隊）が
      //   ⑦の間ずっと岸の南北に立ったままで、渡った本人の前を行くのは二十人足らずの隊ばかりだった。後詰も街道へ入れ、本隊の列の脇の二筋目を歩かせて
      //   幅のある長い行軍に見せる（本物の兵のまま・数は変えない。後詰は既に東岸なので浅瀬は通らない）
      rt.army.groups.filter((g) => g.team === 0 && /後詰/.test(g.name || '') && live(g)).sort((a, b) => b.center().z - a.center().z).forEach((g, i) => {
        g.stay = false; g.noAI = false;
        const s = 18 + i * 15, side = i % 2 ? 7 : -7;
        go(g, { x: MARCH.x + RD.x * s + RD.z * side, z: MARCH.z + RD.z * s - RD.x * side }, 'hold', 3.6);
      });
    }
  },

  // 真田の小隊の LURE：寄られたら次の所へ退き、着いたら向き直って撃つ（HARASS）。追えば追える間合いを保つ
  lureNext(rt) {
    const F = rt.flags, g = F.sortie;
    if (!live(g) || F.lureI >= LURE.length) return;
    const p = LURE[F.lureI];
    g._lureDetour = false;
    if (g._k05slow) { g.noRun = g._k05slow.nr; g._k05slow = null; }
    g.order = 'move'; g.dest = { ...p }; g.anchor = { ...p }; g.speed = 3.9; g.aggro = 0; g.seekRange = 0;
    g.onArrive = (q) => { q.order = 'hold'; q.aggro = 6; q.seekRange = 12; q.onArrive = null; F.lureAt = rt.t; F.lureI++; };
    F.lureMoveT = rt.t;
  },
  lureTick(rt) {
    const F = rt.flags, g = F.sortie;
    if (F.step !== 2 || !live(g)) return;
    const c = g.center();
    // 12/24 03:30 UTC クラウド 上田の持ち主（act --mobile 0306 の二本とも段2 の本人の討ち0・足跡：誘いの小隊は退く間 3.9 の駆け足で、追う本人〔2〜3〕が
    //   追い付けず、本人の二十五m 内に一〜三人しか残らないまま段が済んだ。前の枝の「着いた所で五秒打ち合う」は退く途中に効かなかった）：
    //   本人が十八m 内に追い付いたら、退く足を重い具足の歩み（1.5・駆けない）に落とし、七m 内まで詰めたら十二秒に一度、五秒だけ向き直って打ち合う。
    //   道・数・強さ・段の決まりは同じ（?k1224k05s=0 で前）
    const pu = rt.player?.u;
    // 12/26 07:05 UTC 同じ持ち主（act --mobile 0501 の足跡：段2 で誘いの小隊の最後の一人が move のまま本人の二十五m 内を二十秒歩き、斬り合わず段2 の本人の討0）：
    //   退く小隊が二人以下になり、本人がこの段で二人討つ前に二十五m 内まで追えば、残りは退くのをやめて本人へ向き直る（数と強さは同じ・?k1226k05g=0 で前）
    if (K1226K05G && pu?.alive) {
      if (g._k05stand) return;
      if (aliveN(g) <= 2 && (rt.stats?.kills || 0) - (F.stepK0 ?? 0) < 2 && dist(pu.pos, c) < 25) {
        g._k05stand = true; g._k05turn = false;
        if (g._k05slow) { g.noRun = g._k05slow.nr; g._k05slow = null; }
        g.onArrive = null; g.order = 'attack'; g.dest = null; g.seekRange = 25; g.aggro = 25;
        return;
      }
    }
    if (K1224K05S && pu?.alive && (g.order === 'move' || g._k05turn)) {
      const dp = dist(pu.pos, c);
      if (g._k05turn) {
        if (rt.t - F.k05TurnAt < 5) return;
        g._k05turn = false; this.lureNext(rt); return;
      }
      const slow = dp < 18;
      if (slow && !g._k05slow) { g._k05slow = { nr: g.noRun }; g.speed = 1.5; g.noRun = true; }
      else if (!slow && g._k05slow) { g.speed = 3.9; g.noRun = g._k05slow.nr; g._k05slow = null; }
      if (dp < 7 && !(rt.t - (F.k05TurnAt ?? -99) < 12)) {
        F.k05TurnAt = rt.t; g._k05turn = true;
        if (g._k05slow) { g.noRun = g._k05slow.nr; g._k05slow = null; }
        g.order = 'hold'; g.dest = null; g.anchor = { x: c.x, z: c.z }; g.aggro = 10; g.seekRange = 10;
        return;
      }
    }
    if (g.order === 'move') {
      // 迂回しても進めない小隊は林へ離脱する。到着処理だけを待ち続けない。
      if (rt.t - F.lureT > 75 && F.lureI < LURE.length) {
        this.away(rt, g, { x: 46, z: -136 });
        F.lureI = LURE.length;
        return;
      }
      // 引っかかったら（二十秒進まない）次の所へ自動で退く（詰まり止め③）
      if (rt.t - F.lureMoveT > 20) {
        F.lureMoveT = rt.t;
        // 離れた所でも兵を瞬時に移さない。誘いを打ち切って林へ歩かせ、到着待ちで話も止めない。
        if (dist(c, rt.player.u.pos) > 45) {
          this.away(rt, g, { x: 46, z: -136 });
          F.lureI = LURE.length;
          return;
        }
        else if (!g._lureDetour) {
          // 迂回中に再び詰まっても到着処理を重ねない。重ねると自分自身を戻し続け、追撃が進まなくなる。
          const d = g.dest, arrived = g.onArrive;
          g._lureDetour = true;
          g.dest = { x: KARI.x + 2, z: KARI.z - 4 };
          g.onArrive = (q) => { q.dest = d; q.onArrive = arrived; q._lureDetour = false; };
        }
      }
      return;
    }
    if (F.lureI >= LURE.length) return;
    let dmin = 1e9;
    for (const u of rt.army.units) if (u.team === 0 && u.alive && !u.gone && !u.fleeing) { const d = dist(u.pos, c); if (d < dmin) dmin = d; }
    // 寄られたら退く。誰も来ない時も、十八秒で次の所へ（追わなくても話は進む⑥）
    if (dmin < 12 || rt.t - (F.lureAt || 0) > 18) {
      if (F.lureI === 1) rt.say('真田の足軽', '徳川の大軍も、この小勢を追い切れぬか！', 2.8);
      this.lureNext(rt);
    }
  },
  // DISENGAGE：林・城へ去り、着いたら消える（本物の兵の枠を空ける）
  away(rt, g, to) {
    if (!live(g) || g.routed || g.order === 'flee') return;
    g.onArrive = null; g.order = 'retreat'; g.dest = { ...to }; g.anchor = { ...to }; g.speed = 4.4; g.aggro = 0; g.seekRange = 0; g.noRout = true; g._away = true;
    // 12/05 15:55 クラウド 上田の持ち主（act bot --mobile 1545 が段6の初め、北の藪へ退く「岸の藪から撃つ真田の二の手」から
    //   282・287・299・304秒と八〜二十歩で鉄砲14・28・15・28を受け、命百から倒れた＝退く組も近い本人へは撃つ（army_think の closeShot・四十五歩内）。
    //   刃を〇・三五に下げても四発で足りた）：退く組は振り返って撃たない（strictFireOrders の撃つなの下知。斬り合い・数と強さは変えない）
    g.fire = false;
  },

  win(rt) {
    const F = rt.flags;
    if (F.ending) return;
    // 12/25 10:20 UTC クラウド 上田の持ち主（act bot --mobile 0959 の足跡：続きの段が 505秒に済んでから締めの語り（急使・陣払い）が二十五秒流れ、
    //   その後の 530秒に「待て、まだ終わらぬ」の逆寄せが始まった＝テスターA の A3「戦の終わる語りの後に侍大将を討て」と同じ）：
    //   桶狭間・箕作・姉川と同じ共通の口（jikanBefore）で、逆寄せを締めの語りの前に出し、退けた後に締めを流す（数・波・強さは同じ・?try=1 で入・?k1444a3=0 で前）
    if (jikanBefore(rt, () => this.win(rt))) return;
    F.ending = true;
    const P = rt.player;
    P.u.invuln = true;
    for (const g of F.foes) if (g !== F.masa && !g.wallShot && g !== F.gateRear) this.back(g);
    // 最後の絵：振り返ると、遠くに無傷の上田城と六文銭の旗、その前に小さく真田の兵
    F.gateRear = this.foe(rt, '大手門の前の真田の兵', { x: GATE.x + 8, z: GATE.z }, [uS(2), uA(6)], { hold: true, width: 5 });
    F.gateRear.noAI = true; F.gateRear.stay = true; F.gateRear.aggro = 0; F.gateRear.seekRange = 0;
    sfx('horagai', 0.5);
    const late = (F.delay || 0) >= 45;
    rt.after(1, () => rt.say('真田信之', '……父上……。', 2.6));
    const talk = [this.talk.after[0], late ? ['徳川秀忠', '……遅れた。美濃の戦に、間に合うか。木曽路を急げ'] : ['徳川秀忠', '……まだ間に合うやもしれぬ。木曽路を急げ']];
    // 締め：急使・陣払い・「関ヶ原に間に合わず」（k05/end.js が finish を呼ぶ）。段の済み・手柄は締めの直前に
    rt.after(4, () => endScene(rt, { armies: F.sometai, talk, done: () => {
      F.won = true;
      F.victoryShown = true;   // 共通の勝鬨と祝勝の動きを重ねない（静かに去る戦）
      rt.objDone('s' + LAST);
      rt.tracker.main = true;
      const good = (F.delay || 0) < 45;
      rt.award((t) => { t.main = true; t.special = { label: good ? '真田に釣られず兵をまとめた' : '上田から兵をまとめて退いた', pts: good ? 25 : 15 }; }, good ? '真田に釣られず兵をまとめた' : '上田から兵をまとめて退いた');
    } }));
  },

  update(rt, dt) {
    const F = rt.flags;
    KIT.backTick?.(rt);
    this.gateTick(rt, dt);
    parkPcBlocks(rt);
    // 11/30 stall_kick 係 Mac（K659・mem_budget 300 --scn=tokugawa --only=k05_ueda --mobile 描かず＝本物の兵 開戦 263・45〜75秒 287〜288・300秒 253 と五分の間ずっと 250 越え）：
    //   記憶の量を返さない iPhone の Safari では MEM_BUDGET.real が空で、上田には上限で外す所が一つも無かった。
    //   ①携帯だけ、題の札の出ている始めの六秒に、本人の組・行軍の列を除く徳川の待つ組（本多の先手・秀忠の本陣・大久保・牧野・榊原・手勢・信之…）の名の無い徒の兵を一組十二人まで減らす（見る前に済む・組の数・持ち場・旗・名のある将は同じ）
    //   ②その後は一秒ごとに、本人とカメラから見えない所で待つ組の名の無い兵を遠い組から外す（高遠・長篠城と同じ takatoMemCap。斬り合い・寄せの組・名のある将は減らさない。パソコンは今まで通り）
    if (isTouch && rt.t < 6 && rt.player?.u && (F._k05ThinAt == null || rt.t >= F._k05ThinAt)) {
      F._k05ThinAt = rt.t + 0.5;
      for (const g of rt.army.groups) {
        if (g._k05Thin || g.team !== 0 || g.isPlayerSquad || g === rt.player.squad || g === F.marchG || g.order !== 'hold') continue;
        g._k05Thin = true;
        const cut = (g.units || []).filter((u) => u.alive && !u.gone && !(u.name || u.isPlayer || u.isSub || u.mounted || u.stdHeld || u.isStandard || u.keep || u.invuln || u.mustLive || u.type === 'busho' || u.type === 'porter')).reverse();
        for (let k = 0, n = g.units.filter((u) => u.alive && !u.gone).length; k < cut.length && n > 12; k++, n--) { try { rt.army.despawn(cut[k]); } catch (e) { /* そのまま */ } }
      }
    }
    // 12/05 08:40 クラウド 上田の持ち主（K659 の照らし：mem_budget 300 --scn=tokugawa --only=k05_ueda --mobile 描かず＝山 254〜263・段1の30〜50秒に 252〜263）：
    //   段1は打って出た真田の小隊二組（13・13）が生まれる時で、行軍の列 18人（本人の34m）と百m 近く先の表の備（6人ずつ）が外されずに残った。
    //   ①段1〜4の行軍の列は、上限を越える間だけ本人から25m 外でカメラの後ろか50m 外の者を外して十二人まで（塀の的を分ける列は残す）
    //   ②百m 近く先（九十五m 外）の表の備は四人まで（秀忠の本陣・榊原の隊は段6・7で見せるので外さない）。斬り合い・寄せの組・名のある将は同じ
    if (isTouch && (F._mgCutT = (F._mgCutT || 0) - dt) <= 0) { F._mgCutT = 1; k05MarchTrim(rt, F, realCapOf(rt.def)); }
    // 12/19 06:50 UTC クラウド 上田の持ち主（act bot --mobile 0643「582秒 隊が一点に重なって止まる 戸田一西の備 9人 (10,-37)」・POSLOG 0648：
    //   段7（神川を渡り西へ）の 354秒に布陣の奥の備（depth_real の _fjN）として染屋台の南 (232,104) に立った戸田一西の備・本多康重の備が、
    //   367秒に共通の全力（all_out.js ①見える敵へ・_allOut=front）で城の内 (-25,-9)・(19,-58) へ寄せ、塀の内で重なって止まった。史実の戸田・本多康重・奥平は染屋台の後詰で動かず、
    //   段6からは攻めを止めて退いた所）→ その日動かなかった家（UEDA_STILL）の備は共通の全力で動かさない（histStay・関ヶ原の南宮山の押さえと同じ印。筋書きの行軍 _uedaLegAt は別に動く・?apx k05hs で前）
    //   毎コマ見る（一秒ごとだと 563秒に起きた本多康重の備が、印の前の半秒で全力に出された・act bot 0652）。見た組は _k05hs で二度と試さない
    if (!(typeof window !== 'undefined' && window.__apx?.k05hs)) {
      for (const g of rt.army.groups) {
        if (g._k05hs || g.team !== 0) continue;
        g._k05hs = true;
        if (!g.isPlayerSquad && g !== rt.player?.squad && UEDA_STILL.test(g._fjN || g.name || '')) g.histStay = true;
        // 12/19 16:30 クラウド 上田の持ち主（13:25 の［未］・act bot 1305 で『北の田の奥の徳川勢 西 一』の残りが 592〜612秒に城の塀の前 (22,-17) で攻めのまま『塀に塞がれ』）：
        //   def.allOutSkip は共通の all_out.js に読む所が無い（枝 claude/k05-aoskip-1219 は代表八戦の gate 待ち）→ 共通を変えずに、布陣図の囲み・控えの備にも
        //   all_out.js がもう読む histStay を立てて全力の寄せから外す（?apx k05ring で前）
        else if (!(typeof window !== 'undefined' && window.__apx?.k05ring) && UEDA_RING.test(g.name || '')) g.histStay = true;
      }
    }
    try { takatoMemCap(rt, dt, { cap: realCapOf(rt.def), every: 1, loFar: 95, skip: K05_CAP_SKIP }); } catch (e) { /* そのまま */ }
    // 11/28 クラウド 上田の持ち主（K564・act bot --mobile 0938）：道の始めの行軍の列（march_open.js・飾りの味方十六人）が
    //   201秒から終わりまで町屋の北 (59,-65) に「攻め」のまま一歩も動かず立ち、生きた兵の枠を十五人ふさいでいた。
    //   天王寺砦と同じ手：列の誰もが本人の七十m の外（または四十m の外でカメラの後ろ）なら外す。
    //   段4（門前）までは外さない：列が塀の鉄砲・弓の的を分けており、段3で外すと act bot が門の前で3本続けて撃ち倒された（0943・0945・0947）
    { const mg = F.marchG;
      // 11/28 23:55 クラウド 上田の持ち主（歴史好き --mobile 120秒「棒立ち」行軍の列[attack]15・段5より前）：共通の起こしで攻めにされた飾りの列は
      //   段5より前でも掛かる相手が無く立つだけ。段を問わず、攻めにされたらその場で槍を揃えて構える（数と居場所は同じ・外すのは下の通り段5から）
      if (mg && !F._mgOff && (F.step || 0) < 5 && mg.order === 'attack') { const c = mg.center?.(); mg.order = 'hold'; mg.formation = 'yari'; mg.yariRanks = 3; mg.dest = null; mg.path = null; if (c) mg.anchor = { x: c.x, z: c.z }; }
      if (mg && !F._mgOff && (F.step || 0) >= 5 && rt.player?.u?.alive && (F._mgT = (F._mgT || 0) - dt) <= 0) {
        F._mgT = 1;
        const p = rt.player.u.pos, cam = rt.camera?.position, us = (mg.units || []).filter((u) => u.alive && !u.gone);
        if (!us.length) F._mgOff = true;
        // 11/28 18:50 クラウド 上田の持ち主（歴史好き --mobile 215秒「棒立ち」行軍の列[attack]3 が段5で本人の35m 内）：飾りの列は狙われず斬り合わない（noTarget）のに、
        //   共通の起こしで「攻め」にされると掛かる相手が無く立つだけ。本人の近くで外すと目の前で消えるので、その場で槍を揃えて構える（hold・数は変えない）
        else if (mg.order !== 'hold' && mg.order !== 'path') { const c = mg.center?.(); mg.order = 'hold'; mg.formation = 'yari'; mg.yariRanks = 3; mg.dest = null; mg.path = null; if (c) mg.anchor = { x: c.x, z: c.z }; }
        else if (!us.some((u) => {
          const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
          if (d < 40) return true;
          return d < 70 && (!cam || (u.pos.x - cam.x) * (p.x - cam.x) + (u.pos.z - cam.z) * (p.z - cam.z) > 0);
        })) { for (const u of us) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } } F._mgOff = true; }
      }
    }
    if (F.ending || !F.step) return;
    const P = rt.player.u;
    // 田で待った時間だけで出撃を打ち切らない。小隊が届いてから斬り合う間を取る。
    if (F.step === 1 && dist(P.pos, KARI) < 20 && [F.sortie, F.sortieB].some((g) => g?.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 14))) { F.kariJoined = (F.kariJoined || 0) + dt; F.kariLast = rt.t; }
    if (F.step === 4 && F.atFront && (dist(P.pos, FRONT) < 32 || dist(P.pos, GATE) < 34)) F.reAt += dt;
    // 1/02 クラウド 上田の持ち主（自動の目 12/31・1/02「はしごで塀に取り付け」にはしごも塀も映らない）：足跡 0407 で段の始め（112秒）に二つのはしごの組は
    //   町屋の奥（門から 35〜48m・LANE_A と TOWN_EXIT）から歩き出し、本人は行き先の印（はしごの足元）で 25〜60 秒 空の所に立っていた（討 0）。
    //   門前に着いた時（atFront）にはしごの組を先に町屋の陰で作り、門前の外れ（FRONT）まで歩かせて控えさせる＝段の始めに十五m で担ぎ出す。数は同じ・作る時を分けるだけ。?k0102lad=0 で前
    if (K0102LAD && F.step === 4 && F.atFront && !F.s27 && !F.s27ladPre && siege1227On()) this.s27LadPre(rt);
    // 12/27 17:20 UTC クラウド 上田の持ち主（act --mobile 1634 失 220秒・段4：林の伏兵と打って出た小隊の二組が本人を挟み、一発22〈三割五分の止め〉が四度で倒れた）：
    //   段4 の間だけ二組の本人への一発の止めを六割に（共通の g.gunCapPlayer・一発22→13。数・寄せ・兵への弾は同じ）。段4 を出たら外す。?k1227k05gc=0 で前
    if (!/[?&]k1227k05gc=0\b/.test(globalThis.location?.search || '') && (F._gcT = (F._gcT || 0) + dt) > 0.5) {
      F._gcT = 0;
      const on = F.step === 4;
      for (const g of rt.army.groups) if (g.team === 1 && (g.name === '林の伏兵' || g.name === '打って出た真田の小隊')) {
        if (on && g.gunCapPlayer == null) { g.gunCapPlayer = 0.6; g._k05gc = true; }
        else if (!on && g._k05gc) { delete g.gunCapPlayer; g._k05gc = false; }
      }
    }
    if (F.step === 5 && dist(P.pos, NIDA) < 18) F.nidaAt += dt;
    // 11/29 01:25 クラウド 上田の持ち主（歴史好き --mobile 238秒 段5「荷駄の印に着いても6秒なにも起きない」）：小隊が先に味方に討たれ退いた後に本人が着くと、
    //   札・台詞・敵が変わらなかった。着いて二秒、本人の二十五歩内に真田がいなければ本多が一声かけ、岸の藪の二の手を荷駄へ掛からせる（数と強さは同じ）
    // 12/24 19:45 UTC クラウド 上田の持ち主（act bot --mobile 1926「292秒 行き先の印に着いても六秒なにも起きない」★★・段5 の本人の討0）：
    //   一声は荷駄の十八m の輪に入って二秒で掛かり、印の九m の輪に着く前に済んでいた＝着いた時は札・台詞・敵とも変わらなかった。
    //   一声は印の輪（十m）に着いてから掛ける（十八m の輪で六秒経てば同じく掛ける）。着いた時に荷駄の小隊も岸の二の手も
    //   残っていなければ、荷駄の敵を討ち果たした事にして段を締める（数と強さは同じ・?k1224k05n=0 で前）
    if (F.step === 5 && !F.nidaSaid && (K1224K05N ? F.nidaAt > 0.4 && dist(P.pos, NIDA) < 10 || F.nidaAt > 6 : F.nidaAt > 2)) {
      F.nidaSaid = true;
      const near = [F.raid, F.raidB, F.raid2].some((g) => g?.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 25));
      const left = [F.raid, F.raidB, F.raid2].some((g) => live(g) && !g._away && g.units.some((u) => canFight(u)));
      if (K1224K05N && !near && !left && !F.raidGone) {
        F.raidGone = rt.t; F.raidWithdrew = false;
        rt.say('本多忠政', '荷駄の敵は討ち果たした。兵糧と玉薬を守れ！', 3);
      } else if (!near && K1224K05N) {
        // 残る小隊・二の手は、その場から本人へ掛かる（数と強さは同じ）
        rt.say('本多忠政', live(F.raid2) && !F.raid2._away ? '荷駄は守った。岸の藪の真田が来るぞ、槍を揃えよ！' : '真田の残りが来るぞ、槍を揃えよ！', 2.8);
        for (const g of [F.raid, F.raidB, F.raid2]) if (live(g) && !g._away) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; g.march = false; g.fixed = false; g._apCharge = true; g.anchor = { x: P.pos.x, z: P.pos.z }; g.seekRange = 90; g.aggro = 16; }
      } else if (!near) {
        rt.say('本多忠政', live(F.raid2) && !F.raid2._away ? '荷駄は守った。岸の藪の真田が来るぞ、槍を揃えよ！' : '荷駄は守ったぞ。人足を集めよ！', 2.8);
        if (live(F.raid2) && !F.raid2._away) { const q = F.raid2; q.fixed = false; q._apCharge = true; q.seekRange = 90; q.aggro = 16; q.order = 'move'; q.dest = { x: NIDA.x - 4, z: NIDA.z + 14 }; q.onArrive = (g) => { if (g.order === 'move' && !g._away) { g.order = 'attack'; g.dest = null; g.onArrive = null; } }; }
      }
      // 12/19 11:55 クラウド 上田の持ち主（act bot --mobile 1146 262秒「荷駄の印に着いても6秒なにも起きない」・段5の本人の討ち0）：
      //   二十五歩内に真田の小隊がいても荷駄の人足と組み合ったままで本人へ来ず、台詞も無かった。着いて二秒で本多が一声かけ、
      //   残る小隊をその場から本人へ掛からせる（数と強さは変えない・?apx k05nida で前）
      else if (!(typeof window !== 'undefined' && window.__apx?.k05nida)) {
        rt.say('本多忠政', '荷駄に真田が取り付いておる！　討ち払え！', 2.6);
        for (const g of [F.raid, F.raidB]) if (live(g) && !g._away) { const gc = g.center(); g.onArrive = null; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; g.march = false; g.fixed = false; g.anchor = { x: (gc.x + P.pos.x) / 2, z: (gc.z + P.pos.z) / 2 }; g.seekRange = Math.max(g.seekRange || 0, 26); g.aggro = 16; }
      }
    }
    // 12/25 02:20 UTC クラウド 上田の持ち主（act bot --mobile 0212「269秒 行き先の印に着いても六秒なにも起きない」★★・段5）：
    //   一声（nidaSaid）が先に済んだ後で本人が荷駄の印へ戻って来ると、二十五m 内に真田が居なくても札・台詞・敵が変わらなかった。
    //   印の十m に居て二十五m 内に敵の無いまま三秒半経てば、残る小隊・二の手を本人へ掛からせ、残りが無ければ段を締める
    //   （二十秒に一度まで・数と強さは同じ・?k1225k05j=0 で前）
    // 12/27 02:40 UTC クラウド 上田の持ち主（act --mobile 0110「258秒 荷駄の印に着いて六秒なにも起きない」★★）：一声が十八m の輪の六秒で先に済み、
    //   後で印の十m に初めて入った時、二十〜二十五m に味方と組み合う真田が居ると「敵が近い」と数えて三秒半が貯まらず、二十秒の間合い（-20）の内でも黙った。
    //   近いと数えるのは二十m（寄って来たと見える間合い）にし、印の十m に入り直した時は間合いを解く（数と強さは同じ・?k1227k05ar=0 で前）
    const k05ar = K1227K05AR && F.step === 5;
    if (k05ar) { const inN = dist(P.pos, NIDA) < 10; if (inN && !F.nidaIn && (F.nidaIdle || 0) < 0) F.nidaIdle = 0; F.nidaIn = inN; }
    if (K1225K05J && F.step === 5 && F.nidaSaid && !F.raidGone && dist(P.pos, NIDA) < 10) {
      let nearE = false; const nr = k05ar ? 20 : 25;
      for (const u of rt.army.units) if (u.team === 1 && canFight(u) && !u.isStruct && dist(u.pos, P.pos) < nr) { nearE = true; break; }
      F.nidaIdle = nearE ? Math.min(F.nidaIdle || 0, 0) : (F.nidaIdle || 0) + dt;
      if (F.nidaIdle > 3.5) {
        F.nidaIdle = -20;
        const rest = [F.raid, F.raidB, F.raid2].filter((g) => live(g) && !g._away && g.units.some((u) => canFight(u)));
        if (rest.length) {
          rt.say('本多忠政', '真田の残りが来るぞ、槍を揃えよ！', 2.8);
          for (const g of rest) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; g.march = false; g.fixed = false; g._apCharge = true; g.anchor = { x: P.pos.x, z: P.pos.z }; g.seekRange = 90; g.aggro = 16; }
        } else {
          F.raidGone = rt.t; F.raidWithdrew = false;
          rt.say('本多忠政', '荷駄の敵は討ち果たした。兵糧と玉薬を守れ！', 3);
        }
      }
    }
    // 11/28 19:15 クラウド 上田の持ち主（歴史好き --mobile 215秒「棒立ち」岸の藪から撃つ真田の二の手[attack]15）：攻めになっても fixed の横陣は持ち場に縛られ、
    //   前の段十四歩・後ろの段六歩の内にしか出なかった。段5で二の手が攻めになったら持ち場の縛りを解き、今いる所から荷駄の寄せ手へ掛かる（数と強さは同じ）
    if (F.step === 5 && F.raid2?.order === 'attack' && F.raid2.fixed && !F.raid2._away && live(F.raid2)) { const q = F.raid2, c = q.center?.(); q.fixed = false; q._apCharge = true; q.seekRange = Math.max(q.seekRange || 0, 40); q.aggro = Math.max(q.aggro || 0, 16); if (c) q.anchor = { x: c.x, z: c.z }; }
    // 11/29 09:05 クラウド 上田の持ち主（歴史好き --mobile 235秒「棒立ち」岸の藪から撃つ真田の二の手[attack]15＝縛りを解いた後も、相手が掛かりの内に無く持ち場で立った）：
    //   攻めの二の手が四秒ほとんど動かず本人の四十歩内なら、本人の居る所を新しい持ち場にして寄せさせる（数と強さは同じ）
    if ((F.step === 5 || F.step === 6) && live(F.raid2) && !F.raid2._away && F.raid2.order === 'attack') {
      const q = F.raid2, c = q.center();
      if (!q._mv || dist(c, q._mv) > 1.5) q._mv = { x: c.x, z: c.z, t: rt.t };
      else if (rt.t - q._mv.t > 4 && dist(c, P.pos) < 40) { q._mv.t = rt.t; q.fixed = false; q.anchor = { x: P.pos.x, z: P.pos.z }; q.seekRange = Math.max(q.seekRange || 0, 60); q.aggro = Math.max(q.aggro || 0, 16); }
    }
    // 12/05 06:20 クラウド 上田の持ち主（act bot --mobile 0610-3 の段6が上限の八十秒・一戦500秒＝岸の輪（二十四歩）の外で追手と斬り合い、集まりの時が進まなかった）：
    //   岸の四十歩内で十四歩内の敵と斬り合っている間も、岸を固めている事として集まりの時を数える（数と強さは変えない）
    if (F.step === 6 && (dist(P.pos, FORD_W) < 24 || (dist(P.pos, FORD_W) < 40 && rt.army.nearestEnemy(P, 14, (o) => canFight(o) && !o.fleeing && !o.noTarget)))) F.rallyAt += dt;
    // 11/28 08:05 クラウド 上田の持ち主（K582 act bot：段6で岸の印に着いても追い討ちが田の奥から来る間の六秒、札も台詞も敵も変わらなかった）：
    //   本人が岸に着いた時、追い討ちがまだ三十五歩より遠ければ、榊原が追手の来る方を一声で示し、追手を駆け足（6）にする（数と道は変えない）
    // 11/28 10:50 クラウド 上田の持ち主（act bot 3本に1本：岸の輪（二十四歩）に入った所で一声が出て、印（十歩内）に着いた時はもう三秒前の声で、追手も二十歩の外＝六秒なにも起きない）：
    //   一声は印の十一歩内に着いた時（または岸の輪で六秒たった時）に出し、追手が二十歩内に居なければ声と駆け足を出す
    if (F.step === 6 && F.chase?._k05run && live(F.chase) && dist(F.chase.center(), P.pos) < 25) { F.chase._k05run = false; F.chase.footRunCap = 0; for (const v of F.chase.units) v._catchRun = 0; }   // 12/25 16:20（上の追い討ちの駆けを岸で解く）
    if (F.step === 6 && !F.rallySaid && (dist(P.pos, FORD_W) < 11 || F.rallyAt > 6) && live(F.chase)) { F.rallySaid = true; const cc = F.chase.center(); if (dist(cc, P.pos) > 20) { F.rallySayT = rt.t; rt.say('榊原康政', '渡りの口を固めよ。真田が北の畦を来るぞ', 2.8); F.chase.speed = Math.max(F.chase.speed || 0, 6); } }   // 11/18 クラウド 上田の持ち主：十六歩では岸で追い討ちと斬り合う間に輪の外へ出て、段6が刻限の百二十秒まで続いた
    // 11/28 18:15 クラウド 上田の持ち主（携帯の act bot 285秒「行き先の印に着いても六秒なにも起きない」）：岸の輪で六秒たった時に一声が先に出ると、印（十一歩内）に着いた時は
    //   もう声が済み、追手も来ない間に札・台詞・敵が変わらなかった。印に着いた時に五秒の内に声が無ければ、追手の遠さに合わせて一声（追手は駆け足に・数と道は変えない）
    // 12/23 18:50 UTC クラウド 上田の持ち主（act bot --mobile 描かず 1839「284秒 行き先の印に着いても六秒なにも起きない」★★）：印は俵の西の中継（WP7・道の印）から
    //   岸の印へ、本人が岸の八〜九歩内に来てから替わる。声は道の印の間（印が替わる前）に出て、岸の印に着いた時は三〜五秒前の声＝札も台詞も変わらなかった。
    //   岸の一声は印が岸に替わってから（道の印の間は待つ）、前の声から二秒あれば出す（数・強さ・道は同じ・?k1223k05p=0 で前）
    const k05pOld = /[?&]k1223k05p=0\b/.test(globalThis.location?.search || '');
    const pinFw = k05pOld || (!PIN.route && PIN.x === FORD_W.x && PIN.z === FORD_W.z);
    if (F.step === 6 && F.rallySaid && !F.rallyPin && pinFw && dist(P.pos, FORD_W) < 11) { F.rallyPin = true; if (rt.t - (F.rallySayT ?? -99) > (k05pOld ? 5 : 2) && live(F.chase)) { const cc = F.chase.center(), far = dist(cc, P.pos) > 20; F.rallySayT = rt.t; rt.say('榊原康政', far ? '槍を揃えよ。真田は北の畦から来る' : '真田が来たぞ。渡りの口で迎え撃て', 2.6); if (far) F.chase.speed = Math.max(F.chase.speed || 0, 6); } }
    // 11/28 22:10 クラウド 上田の持ち主（歴史好き --mobile 2本に2本：段6の岸の印に着いても六秒なにも起きない（251・290秒）＝追い討ちが先に討たれていると、
    //   上の二つの声は追手の生きている時だけで、印に着いても札・台詞・敵が変わらなかった）：追手が居ない時も印に着いたら一声（信繁の手が出ていれば、その来る方を示し駆け足に）
    // 11/28 22:50 クラウド 上田の持ち主（歴史好き --mobile 42〜49秒「刈田の印に着いても六秒なにも起きない」）：小隊が門から田へ来る間に本人が先に着くと、
    //   札も台詞も敵も変わらなかった。印の十一歩内に着いて十四歩内に敵が無ければ一声（小隊は駆け足に・数と道は変えない）
    if (F.step === 1 && !F.kariSaid && dist(P.pos, KARI) < 11 && !rt.army.nearestEnemy(P, 14, (o) => !o.fleeing && !o.noTarget)) {
      F.kariSaid = true;
      rt.say('牧野康成', '真田の小隊が小路を来るぞ。田の畦で迎え撃て', 2.6);
      for (const so of [F.sortie, F.sortieB]) if (live(so)) so.speed = Math.max(so.speed || 0, 5.5);
    }
    if (F.step === 6 && !F.rallyPin && pinFw && !live(F.chase) && dist(P.pos, FORD_W) < 11) {
      F.rallyPin = true; F.rallySaid = true;
      if (rt.t - (F.rallySayT ?? -99) > (k05pOld ? 5 : 2)) {
        F.rallySayT = rt.t;
        const nbCome = F.nbOut && !F.nbBack && live(F.nobushige);
        rt.say('榊原康政', nbCome ? '門から真田の新手が出たぞ。渡りの口で槍を揃えよ' : '兵をまとめよ。渡りの口を固めて退くぞ', 2.6);
        if (nbCome) F.nobushige.speed = Math.max(F.nobushige.speed || 0, 5.5);
      }
    }
    if (F.step === 7 && P.pos.x >= FORD_E.x - 3 && !F.crossedRiver) {
      // 11/29 10:20 クラウド 上田の持ち主（中学生 bot --mobile 404秒「行き先の印に着いても六秒なにも起きない」＝段7で浅瀬の東岸の印に着いても、
      //   締めは段の三十五秒を待ち、台詞も札も変わらなかった）：渡り切ったら秀忠の声を出し、渡った後の待ちは十二秒まで（数と強さは変えない）
      F.crossedRiver = true; F.step7CrossT ??= rt.t;
      rt.say('徳川秀忠', '渡ったか。このまま中山道を西へ急げ', 2.6);
    }
    // 手勢は本人の脇に付いて一緒に走る
    if ((F.mineT = (F.mineT || 0) - dt) <= 0) {
      F.mineT = 0.6;
      const g = F.mine, c = live(g) && g.center();
      if (c && F.step < LAST) {
        // 11/18 08:55 クラウド 上田の持ち主（act bot「手勢の足軽が町屋の小路 (53,-38) で行き先 (48,-4) へ20秒動かない」）：
        //   行き先を0.6秒ごとに本人の足元へ付け替えると、兵の詰まりの時計（三歩より大きく行き先が動くと消える）が走る間ずっと消え、
        //   町屋の軒に当たった者が回り込めなかった。行き先は本人が七歩より離れた時だけ付け替える
        if (dist(c, P.pos) > 8) {
          if (g.order !== 'move' || !g.dest || Math.hypot(g.dest.x - P.pos.x - 2, g.dest.z - P.pos.z - 2.5) > 7) { g.order = 'move'; g.dest = { x: P.pos.x + 2, z: P.pos.z + 2.5 }; }
          g.speed = 3.9;
        }
        else { g.order = 'attack'; g.seekRange = 14; }
      }
    }
    // 11/18 クラウド 上田の持ち主（act bot「18人を無傷で討った」：真田の組は味方の隊へ当たり、本人へ来ない）：
    //   攻めの真田の組を一つだけ本人へ向ける（天王寺・岡山口の huntPlayer と同じ形）。数と強さは変えない。将の居る組と城の内の組は向けない。命が六割半を切ったら放す
    if (F.step < LAST) huntPlayer(rt, F, dt);
    if ((F.scanT = (F.scanT || 0) - dt) > 0) return;
    F.scanT = 0.25;
    const el = rt.t - F.stepT, over = el > STEP_MAX[F.step];
    // 小路の角で後列の持ち場が町屋や堀に掛かっても、近くまで来た隊は次の角へ進む。
    // 兵を移さず、要と隊の実位置の両方を確かめてから下知だけを継ぐ。
    // 11/18 クラウド 上田の持ち主（act bot の止まりの書き出し：「荷駄の人足」が106〜131秒に大手門の前 (47〜51,-31〜-45) で攻めの下知のまま立つ）：
    //   人足は荷駄の脇を離れない。段5までに荷駄から十八歩より遠くへ出たら、持ち場へ戻して守りの下知に（兵は移さない・歩いて戻る）
    // 12/19 13:05 UTC クラウド 上田の持ち主（act bot --mobile 1255 の止まりの書き出し：人足の残り二人が持ち場 (82,-9) に着いたのに
    //   onArrive が来ず、歩けの下知のまま 166〜291秒『敵を前に20秒止まった』五回）：戻り歩きで持ち場の六歩内に来たら、その場で守りの下知に（?apx k05nida で前）
    if (F.step <= 5 && live(F.nida) && F.nida.order === 'move' && F.nida._ueNidaHome && dist(F.nida.center(), F.nida._ueNidaHome) < 6 && !(typeof window !== 'undefined' && window.__apx?.k05nida)) {
      const q = F.nida, home = q._ueNidaHome;
      q.order = 'hold'; q.anchor = { ...home }; q.dest = null; q.onArrive = null; q.keepMoveOrder = false; q.march = false; q.fixed = true; q._ueNidaHome = null;
    }
    if (F.step <= 5 && live(F.nida) && F.nida.order !== 'move') {
      const home = { x: NIDA.x - 7, z: NIDA.z };
      if (dist(F.nida.center(), home) > 18) {
        const g = F.nida;
        g.fixed = false; g.focus = null; g.order = 'move'; g.dest = home; g.keepMoveOrder = true; g.march = true; g._ueNidaHome = home;
        g.onArrive = (q) => { if (q.order !== 'move') return; q.order = 'hold'; q.anchor = home; q.dest = null; q.onArrive = null; q.keepMoveOrder = false; q.march = false; q.fixed = true; q._ueNidaHome = null; };
        g.seekRange = 6; g.aggro = 3;
      } else if (F.nida.order === 'attack' && F.nida.units.every((u) => !canFight(u) || !rt.army.nearestEnemy(u, (typeof window !== 'undefined' && window.__apx?.k05nida2) ? 12 : 22, (o) => !o.fleeing && !o.noTarget))) {
        F.nida.order = 'hold'; F.nida.focus = null; F.nida.dest = null; F.nida.anchor = home; F.nida.seekRange = 6; F.nida.aggro = 3;
      } else if (F.nida.order === 'hold' && !(typeof window !== 'undefined' && window.__apx?.k05nida2) && !F.nida.units.some((u) => u.alive && (u.target || u.atk))
        && rt.army.nearestEnemy({ pos: F.nida.center(), team: 0 }, 22, (o) => !o.fleeing && !o.noTarget)) {
        // 12/19 21:55 UTC クラウド 上田の持ち主（act bot --mobile 2138 の止まりの書き出し：301秒 荷駄の人足 n=1 が守りの下知 seekRange 6 のまま (74,-18) で
        //   十四歩内の真田を前に『持ち場で待つ』＝2048・1255 と同じ所）：二十二歩内（playbot の止まりの物差し二十五歩の内・守りへ戻す決まりも同じ二十二歩に）に戦える敵が来たら、その場で掛かる（2147 で十二歩では 256秒 (80,-8) にまだ一回・離れれば守りへ戻り、十八歩より出れば持ち場へ歩いて戻る・?apx k05nida2 で前）
        F.nida.order = 'attack'; F.nida.seekRange = 22; F.nida.aggro = 16;
      }
    }
    // 1/02 08 UTC クラウド 上田の持ち主（関所 v2 の B11「敵が6m内でも戦わない味方」が上田だけ 61〜63%（線 51）・描かずの流し三本で 41・61・72）：
    //   go() で歩かせた組は縦隊（g.march）のまま、打って出た真田の槍が隣（二〜四m）に来ても列を崩さず歩き過ぎた（榊原の隊・本多・大久保）。
    //   縦隊の組の九m 内に戦える敵が来たら縦隊だけを解き（行き先と keepMoveOrder はそのまま）、その場で打ち合わせ、十三m 内に敵が居なくなれば縦隊へ戻す。
    //   半秒に一度・組ごとに forNear 一回（作る物は無し）。兵の数と出し入れは触らない。?k0102br=0 で前
    if (K0102BR && (F.brT = (F.brT || 0) - dt) <= 0) {
      F.brT = 0.5;
      for (const g of [F.honda, F.okubo, F.makino, F.saka, F.nobu, F.hide, ...(F.rearGo || [])]) {
        if (!live(g)) continue;
        if (g.order !== 'move') { g._k0102br = false; continue; }
        if (!g.march && !g._k0102br) continue;
        const c = g.center(); k0102brN = 0; k0102brT = g.team;
        rt.army.forNear(c.x, c.z, g._k0102br ? 13 : 9, k0102brVisit);
        if (k0102brN) { g._k0102br = true; g.march = false; }
        else if (g._k0102br && !k0102brN) { g._k0102br = false; g.march = true; }
      }
    }
    //   11/28 同上：go() で歩かせた後詰（_uedaLegAt の付いた組）も同じ見張りに入れる
    for (const g of [F.honda, F.okubo, F.makino, F.saka, F.nobu, F.nida, F.hide, ...(F.step >= 7 ? (F.rearGo || (F.rearGo = rt.army.groups.filter((q) => q.team === 0 && q._uedaLegAt != null && /後詰/.test(q.name || '')))) : [])]) {
      // 11/18 05:58 クラウド 上田の持ち主（act bot の止まり「榊原康政の隊 ord=move が (65,-23) に六十秒」・三回に二回）：
      //   着いた時の継ぎ（onArrive）が別の下知の間に空振りして、行き先の上で歩く下知のまま立つ。行き先の四歩内なら守りに替える
      if (live(g) && g.order === 'move' && g.dest && !g.onArrive && g.keepMoveOrder && dist(g.center(), g.dest) < 4) {
        g.anchor = { ...g.dest }; g.order = g._uedaThen || 'hold'; g.dest = null; g.keepMoveOrder = false; g.march = false; continue;
      }
      // 11/29 01:05 クラウド 上田の持ち主（歴史好き --mobile 265秒「棒立ち」本多の先手・榊原・大久保[move]）：継ぎの無い最後の道で、行き先の十五歩内まで来て
      //   畦や味方に詰まると、下の見張り（継ぎのある道だけ）に掛からず歩く下知のまま立った。四秒で一歩半も進まなければ、その場を持ち場に守りへ替える（兵は移さない）
      if (live(g) && g.order === 'move' && g.dest && !g.onArrive && g._uedaLegAt != null && dist(g.center(), g.dest) < 15) {
        const gc = g.center();
        if (!g._uedaLast || g._uedaLast.leg !== g._uedaLegAt || Math.hypot(gc.x - g._uedaLast.x, gc.z - g._uedaLast.z) > 1.5) g._uedaLast = { leg: g._uedaLegAt, x: gc.x, z: gc.z, t: rt.t };
        else if (rt.t - g._uedaLast.t > 4) { g._uedaLast = null; g.anchor = { x: gc.x, z: gc.z }; g.order = g._uedaThen || 'hold'; g.dest = null; g.keepMoveOrder = false; g.march = false; continue; }
      }
      if (!live(g) || g.order !== 'move' || !g.dest || !g.onArrive || g._uedaLegAt == null || rt.t - g._uedaLegAt < 5) continue;
      // 11/18 クラウド 上田の持ち主（act bot「本多忠政の先手が (51,-28) で行き先 (69,-19) へ20秒動かない」）：
      //   角まで遠くても、十秒で一歩半も進まない隊は次の角へ下知を継ぐ（向きが変わって詰まりが解ける。兵は移さない）
      const gc = g.center();
      if (!g._uedaMv || g._uedaMv.leg !== g._uedaLegAt) g._uedaMv = { leg: g._uedaLegAt, x: gc.x, z: gc.z, t: rt.t };
      // 11/28 20:08 クラウド 上田の持ち主（歴史好き --mobile 195秒「榊原康政の隊[move]16」が角で止まったまま）：見張りを 12＋10 秒→8＋6 秒に
      // 11/29 01:25 同上（歴史好き --mobile 140秒「棒立ち」段4 大久保の手[move]13・本多の先手[move]2 が門前の手前で詰まる）：8＋6 秒→5＋4 秒に
      else if (rt.t - g._uedaMv.t > 4) {
        const stuck = Math.hypot(gc.x - g._uedaMv.x, gc.z - g._uedaMv.z) < 1.5;
        g._uedaMv = { leg: g._uedaLegAt, x: gc.x, z: gc.z, t: rt.t };
        if (stuck) { const next = g.onArrive; g.onArrive = null; next(g); continue; }
      }
      if (dist(g.anchor, g.dest) < 0.5 && dist(g.center(), g.dest) < 10) {
        const next = g.onArrive;
        g.onArrive = null;
        next(g);
      }
    }
    // 城の内へ退いた真田・林へ去った真田は消す（本物の兵の枠を空ける）
    if ((F.gcT = (F.gcT || 0) - dt) <= 0) {
      F.gcT = 1;
      for (const g of F.foes) {
        if (g.order === 'retreat' && !g._away) for (const u of g.units) if (u.alive && !u.gone && insideCastle(u.pos) && u.pos.x < GATE.x - 4) rt.army.despawn(u);
        // 12/12 21:00 UTC クラウド 上田の持ち主（重さ・描かずの足跡 167〜227秒：段4の門の槍・二の槍が崩れて逃げ（flee）、城の内 (9〜21,-16〜-4) に七人ほどが
        //   段5の一分の間残った＝退く（retreat）組は門をくぐれば消すが、崩れた組は消さなかった）：崩れて城の内へ逃げ込んだ者も、本人の二十四歩より遠ければ消す（?apx k05flee で前）
        else if ((g.order === 'flee' || g.routed) && !g._away && !(typeof window !== 'undefined' && window.__apx?.k05flee)) for (const u of g.units) if (u.alive && !u.gone && insideCastle(u.pos) && u.pos.x < GATE.x - 4 && dist(u.pos, P.pos) > 24) rt.army.despawn(u);
        if (g._away) for (const u of g.units) if (u.alive && !u.gone && (g.dest && dist(u.pos, g.dest) < 8 || dist(u.pos, P.pos) > 70)) rt.army.despawn(u);   // 12/23 19 UTC：行き先が外された（dest=null）去る組で落ちた（act 1857 段6 278秒 TypeError）
        // 12/05 14:55 クラウド 上田の持ち主（POSLOG act --mobile 3本：段4の始めに本人が林へ去る伏兵を (47,-132) まで追い、門前へ着くのが五十八秒目＝門の槍が出る前に段の半ばが過ぎ、段4の討ち取り0・0・1）：
        //   段4からは、林へ去る組は田の北の林の帯（z<-80）へ入り本人から十二歩離れた者から林に紛れて消える（数と強さは変えない）
        if (g._away && F.step >= 4) for (const u of g.units) if (u.alive && !u.gone && u.pos.z < -80 && dist(u.pos, P.pos) > 12) rt.army.despawn(u);
        // 11/28 23:00 クラウド 上田の持ち主（歴史好き --mobile 185秒「棒立ち」打って出た真田の小隊[move]1・295秒 追い討ちの真田勢[retreat]4）：
        //   去る下知の残りが田の畦や塀の角に詰まり、本人の近くで立ったままだった。六秒ほとんど動かなければ、本人の遠くは消し、近くは本人と逆の方へ道を付け直す
        // 11/29 04:55 クラウド 上田の持ち主（歴史好き --mobile 255秒「棒立ち」門から突いて出た真田の新手[retreat]5）：城へ退く下知の残りも門前の人込みに詰まって立った → 退く組も同じく見る
        const stuckable = g._away || g.order === 'retreat' || (F.step >= 3 && (g === F.sortie || g === F.sortieB) && g.order === 'move');
        if (stuckable && live(g)) {
          const c = g.center();
          if (!g._stk || dist(c, g._stk) > 1.5) g._stk = { x: c.x, z: c.z, t: rt.t };
          else if (rt.t - g._stk.t > 4) {   // 11/29 05:20 同上（段7に変わった直後 285秒 追い討ちの真田勢[retreat]7 の棒立ち）：六→四秒
            g._stk.t = rt.t;
            if (!g._away) this.away(rt, g, { x: 46, z: -136 });
            for (const u of g.units) if (u.alive && !u.gone && dist(u.pos, P.pos) > 24) rt.army.despawn(u);
            if (live(g)) { const dx = c.x - P.pos.x, dz = c.z - P.pos.z, l = Math.hypot(dx, dz) || 1; g.dest = { x: c.x + dx / l * 30, z: c.z + dz / l * 30 }; g.anchor = { ...g.dest }; }
          }
        }
      }
    }
    if (live(F.masa) && F.masa.order !== 'hold') { F.masa.order = 'hold'; F.masa.anchor = { x: C.x + 2, z: C.z }; }
    // 12/05 13:55 クラウド 上田の持ち主（act bot --mobile 1342-2 461秒 ★★「一点に重なる」真田の城の西の備 二 9人[attack] が持ち場 (-95,-40) から
    //   五十歩余り離れた城の西 (-40,-50) で行き先無しのまま重なって止まった＝追った相手が尽きた後も attack のまま留まった）：
    //   城の外の真田の三つの備は、十二歩内に斬り合う相手が居ないまま持ち場から十四歩より離れたら、持ち場へ歩いて戻り構える（数と強さは変えない）
    if (!(F._ueHomeT > rt.t)) {
      F._ueHomeT = rt.t + 2;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || !live(g) || g.routed || !/^真田の(尼ヶ淵の上|城の北|城の西)の備/.test(g.name || '')) continue;
        if (!g._ueHome) g._ueHome = g.anchor ? { x: g.anchor.x, z: g.anchor.z } : { ...g.center() };
        if (g._ueHoming) { if (g.order !== 'move') g._ueHoming = false; else continue; }
        const c = g.center();
        if (dist(c, g._ueHome) < 14) continue;
        if (g.units.some((u) => u.alive && u.target && u.target.alive && dist(u.pos, u.target.pos) < 12)) continue;
        g._ueHoming = true; g.order = 'move'; g.focus = null; g.dest = { ...g._ueHome };
        for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; }
        g.onArrive = (q) => { q._ueHoming = false; q.order = 'hold'; q.anchor = { ...q._ueHome }; q.dest = null; };
      }
    }
    this.wallFire(rt);
    this.lureTick(rt);
    // 本陣の焦り：時が経つほど使番が増え、秀忠の言葉が短くなる（タイマーの代わり）
    // 段の始めの会話を遮らず、二つの催促も同時に出さない。
    if (el > 35 && rt.t - (F.moodAt ?? -99) > 4) {
      if (!F.mood1 && F.step >= 2 && rt.t > 300) { F.mood1 = true; F.moodAt = rt.t; rt.say('秀忠の使番', '中納言様より。「まだ片付かぬか」との仰せ', 3); }
      else if (!F.mood2 && F.step >= 4 && rt.t > 560) { F.mood2 = true; F.moodAt = rt.t; rt.say('徳川秀忠', '日が傾く……。今日のうちに、ここを抜けねばならぬ', 3.2); }
    }
    if (F.step === 1) {
      // 11/18 16:05 クラウド 上田の持ち主（act bot 3回とも段1の本人の討ち取り0・描かずの足跡：真田の小隊は本人の七歩横を
      //   「歩け」の下知のまま刈田へ通り過ぎ、斬り合わずに段2へ移っていた）：本人か刈田の味方の十六歩内へ来たら、その場で斬り掛かる
      for (const so of [F.sortie, F.sortieB]) if (live(so) && so.order === 'move') {
        const sc = so.center();
        if (dist(sc, P.pos) < 16 || dist(sc, KARI) < 14) { so.onArrive = null; so.order = 'attack'; so.dest = null; so.anchor = { x: sc.x, z: sc.z }; so.seekRange = 22; so.aggro = 16; }
      }
      const k = F.w1N - w1Left(F);
      // 最初は簡単に押せる：三割ほど討つか、田で三十秒ぶつかれば、真田は退く（全滅を条件にしない①）
      //   札の数（KILLS）が満ちたのに段が進まず「5/5」のまま止まって見えないよう、味方の手で三割討った時も進める（11/18 クラウドせ・関所の写真 中152秒）
      // 11/18 16:15 クラウド 上田の持ち主（描かずの足跡：小隊は門から田へ来る間に塀の鉄砲と味方に三割を討たれ、本人と触れて六秒で段2へ移った＝段1の本人の討ち取り0）：
      //   田で触れてからは、本人が二人討つか十八秒ぶつかるまで段を留める
      // 11/18 17:55 クラウド 上田の持ち主（act bot 段1 69秒で討0：小隊が田へ着くのが段の十八秒目で、味方の手で三割＋四十秒の抜け道が
      //   本人の斬り合いの途中で段2へ送っていた）：本人が田で触れた後は、その抜け道を六十二秒に（触れずに居る人は四十秒のまま）
      const mine1 = (rt.stats?.kills || 0) - (F.k1 || 0);
      // 11/19 00:45 クラウド 上田の持ち主（討った者を数えた：段1で小隊を討つのは大久保の侍・騎馬、本多の騎馬、牧野の鉄砲が十人、本人0。四割半の刃でも八秒で四割）：
      //   本人が二人討つまでは、牧野・本多・大久保の刃を一割半に（数と動きは変えない）。二人討てば四割半へ戻す
      for (const g of [F.makino, F.honda, F.okubo]) if (g && g._dm0 != null) g.dmgMult = g._dm0 * (mine1 >= 2 ? 0.45 : 0.15);
      // 12/19 22:50 UTC クラウド 上田の持ち主（act bot --mobile 2248 の足跡：本人は 56秒に田で小隊十六人と触れたが、本人の手勢と塀の鉄砲に
      //   二十秒で十三→四人に討たれ、77秒に段2へ移った＝段1の本人の討ち0）：段4の門の槍・段5の荷駄と同じく、本人が段1で二人討つまで、
      //   打って出た小隊が本人でない者から受ける傷を三割に（数と強さ・本人への刃は変えない・?apx k05s1soft で前）
      // 12/20 01:05 UTC クラウド 上田の持ち主（POSLOG_X の足跡 0105：三割でも、本人が田で触れた 55秒から二十三秒で小隊が二十六→七人に減り、本人は討1）：
      //   三割→一割半に（太田の雑賀・小田原の巡回と同じ数・?apx k05s1soft15 で三割へ）
      const soft1 = mine1 < 2 && !(typeof window !== 'undefined' && window.__apx?.k05s1soft) ? ((typeof window !== 'undefined' && window.__apx?.k05s1soft15) ? 0.3 : 0.15) : null;
      for (const g of [F.sortie, F.sortieB]) if (g) for (const v of g.units) v.takeNonPlayer = soft1;
      // 12/12 16:40 クラウド 上田の持ち主（K804 kaito 12/06「任務は本人がやらないと進まない」）：田へ一度も来ない人は、味方の手で三割＋四十秒の抜け道で段2へ送らない
      //   （田で触れた人の六十二秒・段の刻限 STEP_MAX の救いは残す・?apx k05k804 で前）
      // 12/19 06 UTC クラウド 上田の持ち主（天王寺の関所 斬り合いの中央0・足跡 _k05_s1trace：本人は行軍の列で 55秒に田へ着き、小隊と触れて十秒で
      //   二人討って三割で段2へ送られ、田の斬り合いが十秒だけだった。一戦は act bot で十〜十二分＝十五分の物差しの内）：田で触れてから段2へ送るまでを六→十六秒に（三十四秒の上限は同じ・?apx k05kj で前）
      const kj1 = (typeof window !== 'undefined' && window.__apx?.k05kj) || ![F.sortie, F.sortieB].some((g) => g?.units.some((u) => canFight(u))) ? 6 : 16;   // 小隊が尽きたら待たない
      // 12/20 00:45 UTC クラウド 上田の持ち主（act bot --mobile 0039 の足跡：本人は 59秒に田で小隊と触れ、76秒に討1 のまま段2へ＝触れて二十四秒の抜け道。
      //   その時まだ小隊十三人が本人の十四歩内で斬り掛かっていた・2320・2322 も段1 の討0）：本人が段1で一人も討っていない間は、二十四秒の抜け道を三十秒に
      //   （一人討てば二十四秒のまま・三十四秒の上限と小隊が尽きた時の送りは同じ・?apx k05s1w で前）
      //   同じ足跡 0048（段1 討0）：本人が田へ着くのが六十秒を過ぎると、触れた途端に『触れた人の六十二秒』の抜け道で十秒ほどで段2へ送っていた
      //   → 触れた人の六十二秒も、まだ小隊と触れている間（八秒内）は触れて二十四／三十秒までは送らない（田を離れて八秒なら今まで通り）
      const k1hold = !(typeof window !== 'undefined' && window.__apx?.k05s1w);
      const kw1 = mine1 < 1 && !(typeof window !== 'undefined' && window.__apx?.k05s1w) ? 30 : 24;
      if ((F.kariJoined > kj1 && ((k >= Math.round(F.w1N * 0.3) && (mine1 >= 2 || F.kariJoined > kw1)) || F.kariJoined > 34)) || (k >= Math.round(F.w1N * 0.3) && el > (F.kariJoined > 0 ? 62 : 40) && (F.kariJoined > 0 && (k1hold ? F.kariJoined > kw1 || rt.t - (F.kariLast ?? -99) > 8 : true) || (typeof window !== 'undefined' && window.__apx?.k05k804))) || over) this.toStep(rt, 2);   // 味方の手で三割：12→40秒（11/18 16:10 クラウド 上田の持ち主：小隊が着いて八秒で段2へ移り、本人が斬る間が無かった）
      if (K1228K05M && F.lureRearPre?._k05pre) for (const u of F.lureRearPre.units) if (u.takeNonPlayer == null) u.takeNonPlayer = 0.15;   // 林の奥に伏せる殿は、段1 の間 本人でない者からの傷を一割半に（伏兵と同じ）
    } else if (F.step === 2) {
      // 追った先の細い道で伏兵。追わなかった時も、本多の手が追って伏兵に掛かる（話は止まらない⑥）
      // 12/26 13:20 UTC クラウド 上田の持ち主（act --mobile 1309-2 の足跡：段2 で伏せて置いた伏兵が、屈んで動かぬ間に通る味方に七人のうち四〜六人討たれ、段3 の本人の討0）：
      //   伏せている間は本人でない者からの傷を一割半にする（立てば戻す・数と強さは同じ・?k1226k05o=0 で前）
      if (K1226K05N && K1226K05O) for (const g of [F.ambL, F.ambR]) if (g && g._k05pre) for (const u of g.units) if (u.takeNonPlayer == null) { u.takeNonPlayer = 0.15; u._k05o = true; }
      const nearTrap = dist(P.pos, TRAP) < 22;
      // 12/25 19:40 UTC クラウド 上田の持ち主（act --mobile 1921 の足跡：段2 の始め 66秒に退く小隊が六人、本人の手勢（本多・大久保）が十六秒で一人まで討ち、
      //   本人は追う相手が無く (58,-54) に十一秒 敵0・段2 の本人の討0＝1708 の「追う相手を斬れず立つ」と同じ根）：段2 の間、本人がこの段で二人討つまで、
      //   退く小隊（段1 の小隊・二の手）が本人でない者から受ける傷を一割半に（段1 と同じ数・二本 1928 の三割では十一秒で十一→四人。数と強さ・道・本人への刃は同じ。段3 へ移る時に外す・?k1225k05t=0 で前）
      if (K1225K05T) { const s2 = (rt.stats?.kills || 0) - (F.stepK0 ?? 0) < 2 ? 0.15 : null; for (const g of [F.sortie, F.sortieB]) if (g) for (const v of g.units) if (v.takeNonPlayer !== s2) v.takeNonPlayer = s2; }
      // 12/26 09:20 UTC クラウド 上田の持ち主（act --mobile 0906 の足跡：段2 の 91〜105秒、二の手（F.sortieB）の一人が林の口へ歩む（move・探す幅0）まま本人の二十五m 内を通り、
      //   本人は (58,-51) に十五秒 速0 で立ち、段2 の本人の討0）：本人がこの段で二人討つまで、二の手の戦える者が本人の二十m 内を歩めば、歩みを止めて本人へ掛かる（数と強さ・道は同じ・?k1226k05i=0 で前）
      if (K1226K05I && live(F.sortieB) && F.sortieB.order === 'move' && (rt.stats?.kills || 0) - (F.stepK0 ?? 0) < 2 && F.sortieB.units.some((v) => canFight(v) && dist(v.pos, P.pos) < 20)) {
        const q = F.sortieB; q.onArrive = null; q.order = 'attack'; q.dest = null; q.seekRange = 25; q.aggro = 25;
      }
      const R = F.k05rear;
      if (K1226K05D && R && !R.back && R.meet == null && live(F.lureRear) && F.lureRear.units.some((v) => canFight(v) && dist(v.pos, P.pos) < 20)) R.meet = rt.t;   // 殿が本人と触れた刻（12/26 02:05）
      if (R && !R.back && live(F.lureRear) && ((rt.stats?.kills || 0) - R.k >= 2 || (K1226K05D ? (R.meet != null && rt.t - R.meet > 18) || rt.t - R.t > 48 : rt.t - R.t > 28))) {
        R.back = true; const q = F.lureRear;
        q.order = 'move'; q.dest = { x: TRAP.x + 5, z: TRAP.z + 4 }; q.seekRange = 0;
        q.onArrive = (q2) => { if (q2.order === 'move') { q2.order = 'hold'; q2.dest = null; q2.anchor = { x: TRAP.x + 5, z: TRAP.z + 4 }; q2.seekRange = 20; } };
      }
      // 12/26 01:50 UTC クラウド 上田の持ち主（act --mobile 0135 の足跡：段1 で誘いの小隊が一人まで討たれ、林の口の殿が田の側（LURE[1]）へ拾いに出たが、
      //   (48,-123) から歩み（三・八）で四十m を寄せる間に本人は誘いの道を林の口の二十二m まで歩き、殿と触れる前に段3 へ＝段2 の本人の討0）：
      //   殿が拾いに出る間（back の前）は、本人から十八m より遠い者は駆け（六・五）、本人でない者から受ける傷を一割半に（段2 の退く小隊と同じ数）。
      //   林の口の二十二m で段を締めるのは、殿が本人の二十五m 内に戦える者を残す間は十四秒まで待つ。
      //   02:05 足して：殿が林の口へ戻るのは「段2 の始めから二十八秒」でなく「本人と二十m で触れてから十八秒（触れなければ四十八秒）」（act 0140：本人が田で十五秒迷う間に二十八秒が来て殿が戻った）（殿の数と強さ・道は同じ・?k1226k05d=0 で前）
      // 12/26 05:05 UTC 同じ持ち主（act --mobile 0447-2 の足跡：段2 の二十五秒、林の口の殿が歩み（move・探す幅0）のまま本人の二十五m 内を五〜九人で通り、本人と斬り合わず段2・段3 とも本人の討0）：
      //   殿が拾いに出る・戻る歩みの間でも、本人が段2 で二人討つまで（拾いに出て四十八秒まで）、殿の戦える者が本人の十二m 内に来れば歩みを止めて本人へ掛かる（数と強さ・道は同じ・?k1226k05f=0 で前）
      if (K1226K05F && R && live(F.lureRear) && F.lureRear.order === 'move' && (rt.stats?.kills || 0) - R.k < 2 && rt.t - R.t < 48 && F.lureRear.units.some((v) => canFight(v) && dist(v.pos, P.pos) < 12)) {
        const q = F.lureRear; q.onArrive = null; q.order = 'attack'; q.dest = null; q.seekRange = 25; q.aggro = 25;
      }
      let rearNear = false;
      if (K1226K05D && R && live(F.lureRear)) {
        const on = !R.back;
        if (on && el > 10 && F.lureRear.order === 'hold' && (F.lureRear.seekRange || 0) < 40) { F.lureRear.seekRange = 40; F.lureRear.aggro = 40; }   // 田の口で着いて待つ殿は、本人が来なければ四十m まで探して寄せる（12/26 02:15）
        for (const v of F.lureRear.units) {
          if (!canFight(v)) continue;
          const r = on && dist(v.pos, P.pos) > 18 ? 6.5 : 0; if ((v._catchRun || 0) !== r) v._catchRun = r;
          const tp = on ? 0.15 : null; if (v.takeNonPlayer !== tp && (v.takeNonPlayer == null || v.takeNonPlayer === 0.15)) v.takeNonPlayer = tp;
          if (on && dist(v.pos, P.pos) < 25) rearNear = true;
        }
      }
      // 本人が伏兵の道へ着けば罠を起こす。退く小隊の到着待ちにはしない。
      // 11/21 15:50 クラウド 上田の持ち主（K582 携帯の見なし せっかち bot：段2が63秒・『任務札も敵も無い61秒』★★＝本人が林の口へ着かず、
      //   退く小隊は誘いの道の先へ去って、七十五秒の刻限待ち）：二十五歩内に戦える敵が無いまま二十秒経てば、その場で伏兵を起こす
      if (rt.army.nearestEnemy(P, 25, (o) => !o.fleeing && !o.noTarget)) F.q2At = rt.t; else if (F.q2At == null) F.q2At = rt.t;
      // 11/28 11:10 クラウド 上田の持ち主（K582 携帯の見なし せっかち bot 2本に1本：段2が66秒・『任務札が変わらず敵もいない61秒』★★＝誘いの小隊が林へ去った後も二十秒の静けさ待ち）：
      //   誘いが済んだ（林へ去った・討たれた）後は、二十五歩内に敵の無い八秒で伏兵を起こす
      const quiet2 = el > 20 && rt.t - F.q2At > ((F.lureI >= LURE.length || !live(F.sortie)) ? 8 : 20);
      // 11/29 04:00 クラウド 上田の持ち主（せっかち --mobile 139秒「65秒、任務札が変わらず敵もいない」段2が75秒＝誘いの小隊が時々二十五歩内を過ぎて静けさの時計が戻り、刻限待ち）：
      //   五十五秒を過ぎて本人の二十五歩内に戦える敵が無ければ、その場で伏兵を起こす（数と道は変えない）
      // 11/29 08:20 同上（せっかち --mobile 124秒「62秒、任務札が変わらず敵もいない」段2が63秒＝五十五秒の起こしでも、段1の終わりからの静けさと合わせて六十秒を越えた）：五十五→四十四秒
      // 12/05 05:50 クラウド 上田の持ち主（act bot --mobile 0538 一戦492秒＝八分余り・段2が72秒：誘いの小隊と斬り合い続けて静けさの起こしが来ず、誘いが済んだ後の七十五秒待ち）：
      //   四十四→三十八秒・誘いが済んだ後の上限を七十五→五十二秒に（数と道は変えない）
      const late2 = el > 38 && rt.t - F.q2At > 0.5;
      // 12/26 09:40 UTC クラウド 上田の持ち主（act --mobile 0937・0937-3 の足跡：段2 の始めに本人が林の口の二十一m に先に居て、十二秒で締まり段2 の本人の討0・段3 も敵0〜1）：
      //   林の口に着いて締める時、本人がこの段で一人も討たず、林の口の殿に戦える者が残れば、殿を本人へ掛からせ（遠い者は駆ける・K05D の決まりのまま）、本人が一人討つか段の二十四秒まで締めを待つ（数と強さ・道は同じ・?k1226k05l=0 で前）
      // 12/28 10:10 UTC クラウド 上田の持ち主（act --mobile 0927 の足跡：本人が林の口に段2 の二十秒で着いた時、殿はまだ本人の七十二m を林の口（または田の側）へ歩んでおり、
      //   締めを待たせる直し（0931・0935）は「着いても六秒なにも起きない」を生んだ）：待たせるのでなく、段2 の始めから本人が一人討つまで、歩む殿の行き先を一秒ごとに本人の居所へ向け直し、
      //   十四m 内に来れば本人へ掛かる（遠い者は駆ける・数と強さは同じ・?k1228k05m=0 で前）
      if (K1228K05M && el < 30 && live(F.lureRear) && !R?.back && (rt.stats?.kills || 0) - (F.stepK0 ?? 0) < 1) {
        const q = F.lureRear;
        if (q.order === 'move' && rt.t - (F.k05mT ?? -9) > 1) {
          F.k05mT = rt.t;
          if (q.units.some((v) => canFight(v) && dist(v.pos, P.pos) < 14)) { q.onArrive = null; q.order = 'attack'; q.dest = null; q.seekRange = 30; q.aggro = 30; }
          else { q.dest = { x: P.pos.x, z: P.pos.z }; q.seekRange = 0; q.onArrive = (q2) => { if (q2.order === 'move') { q2.order = 'attack'; q2.dest = null; q2.seekRange = 30; q2.aggro = 30; } }; }
        }
        for (const v of q.units) { if (!canFight(v)) continue; const r = dist(v.pos, P.pos) > 18 ? 6.5 : 0; if ((v._catchRun || 0) !== r) v._catchRun = r; }
      }
      let trapWait = false;
      // 12/28 09:30 UTC クラウド 上田の持ち主（act --mobile 0920・0923・0925 の段2 の討 1・0・0、足跡 0927：本人が林の口に二十秒で着いた時、殿はまだ本人の七十二m を歩いており、六十m の掛かりの内に入らず十二秒で締まった）：
      //   殿の掛かりを六十→百m・待ちの上限を二十四→三十秒に（数と強さ・道は同じ・?k1228k05l=0 で前）
      const k05lR = K1228K05L ? 100 : 60, k05lT = K1228K05L ? 30 : 24;
      // 12/28 10:55 UTC 同じ持ち主（09:40 の枝の後 0931・0935 とも 196秒に「行き先の印に着いても六秒なにも起きない」＝殿が遠くから歩み寄る間、本人は林の口の印で立って待つ）：
      //   待ちに入ったら（一度入れば本人が林の口を離れても待ちのまま）、殿の一番近い戦える者が本人の二十m より遠い間は、行き先のピンをその者に置いて本人から迎えに行かせる
      //   （逆寄せの波の頭にピンを置く K1225K05G と同じ形。字・兵の数・強さ・道は同じ・?k1228k05p=0 で前）
      const twOk = (rt.stats?.kills || 0) - (F.stepK0 ?? 0) < 1 && live(F.lureRear) && !R?.back && el < k05lT;
      if (!twOk || !K1228K05P) F._k05tw = false;
      F._k05twPin = null;
      if (K1226K05L && el > 12 && twOk && (nearTrap || F._k05tw) && F.lureRear.units.some((v) => canFight(v) && dist(v.pos, P.pos) < k05lR)) {
        trapWait = true; const q = F.lureRear; if (K1228K05P) F._k05tw = true;
        const sr = K1228K05P ? k05lR : 60;
        if (q.order !== 'attack' || (q.seekRange || 0) < sr) { q.onArrive = null; q.order = 'attack'; q.dest = null; q.seekRange = sr; q.aggro = sr; }
        let nv = null, nd = 1e9;
        for (const v of q.units) { if (!canFight(v)) continue; const d = dist(v.pos, P.pos); if (d < nd) { nd = d; nv = v; } const r = d > 18 ? 6.5 : 0; if ((v._catchRun || 0) !== r) v._catchRun = r; }
        if (K1228K05P && nv && nd > 20) { TWPIN.x = nv.pos.x; TWPIN.z = nv.pos.z; F._k05twPin = TWPIN; }
      }
      if ((nearTrap && el > 12 && !(rearNear && el < 14) && !trapWait) || quiet2 || late2 || ((F.lureI >= LURE.length || !live(F.sortie)) && el > 52) || el > 62 || over) this.toStep(rt, 3);
    } else if (F.step === 3) {
      // 囲みを抜けて田へ戻る（伏兵の全滅を待たない）
      if (K1226K05N) for (const g of [F.ambL, F.ambR]) if (g && !g._k05pre && (g.ambush || g.units.some((u) => u._crouch))) { g.ambush = false; for (const u of g.units) u._crouch = false; }   // 一コマ二人ずつの組み終わりで屈み直さない（12/26 k1226k05n）
      // 11/18 クラウド 上田の持ち主（act bot 描かずの足跡：伏兵が起きた時に本人はもう田の口に居て、林の射手へ斬り込み、
      //   林へ去る真田を（46,-136）まで追った。囲みが解けても田へ戻るまで段が進まず、刻限の百秒まで待った）：
      //   伏兵が林へ去った後（五十八秒）に本人の十八歩内に戦える真田が居なければ、囲みは抜けた事にする
      const ringGone = el > 58 && !F.foes.some((g) => !g._away && g.order !== 'retreat' && g.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 18));
      // 11/19 05:20 クラウド 上田の持ち主（描かずの足跡：田の口へ六秒で戻った後、本人は (65,-73) に二十秒立ったまま・一戦が七分を超える回）：
      //   田へ戻った後の待ちを二十五→十六秒に（伏兵の三つの声は十二秒で言い終わる）
      // 12/19 09:55 UTC クラウド 上田の持ち主（act bot --mobile 0949：段2 13秒・段3 17秒とも本人の討ち0＝伏兵が起きた所から田の口へ十秒で駆け戻り、
      //   囲みと一太刀も交えず段4へ送られた。K804「任務は本人がやらないと進まない」）：田の口へ戻っても、この段で本人が一人も討たず、
      //   囲みの真田（殿・二の手・誘いの小隊）が残る間は、その槍が本人を追って田の口まで追い討ちに来る（四十五歩まで探す）。
      //   段は本人が一人討つか、戻って三十秒で送る（数と強さは同じ・?apx k05s3 で前）
      const mine3 = (rt.stats?.kills || 0) - (F.k3 || 0);
      const s3old = typeof window !== 'undefined' && window.__apx?.k05s3;
      const chasers = s3old ? [] : [F.lureRear, F.sortieB, F.sortie].filter((g) => live(g) && !g._away && g.units.some((u) => canFight(u)));
      if (chasers.length && mine3 < 1 && dist(P.pos, OUT) < 14) {
        for (const g of chasers) if (g.order !== 'attack' || (g.seekRange || 0) < 45) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.seekRange = 45; g.aggro = 45; g.speed = 3.8; }
        // 12/19 19:20 UTC クラウド 上田の持ち主（act bot --mobile 1907「141秒 行き先の印に着いても六秒なにも起きない」★★＝田の口へ戻った所で、
        //   追い討ちの槍が四十五歩の先から来る間の待ち）：戻った時に一声かけ、追って来る槍を迎え討つと分かるようにする（数と強さは同じ・?apx k05s3say で前）
        if (F.s3BackT == null) { F.s3BackT = rt.t; if (!(typeof window !== 'undefined' && window.__apx?.k05s3say)) rt.say('本多忠政', '真田の槍が追うて来るぞ。田の口で迎え討て！', 3); }
        // 12/23 19:35 UTC 同じ持ち主（act 1919「170秒 行き先の印に着いても六秒なにも起きない」★★＝田の口へ戻った後、追い討ちの槍が四十五歩の先から歩み（3.8）で来て
        //   六秒の内に二十歩へ届かない）：本人から十八歩より遠い追い手は駆けて（6.5）寄せる（数と強さは同じ・?k1223k05r=0 で前）
        if (K1223K05R) for (const g of chasers) for (const u of g.units) { if (!canFight(u)) continue; F._k05cr = true; const r = dist(u.pos, P.pos) > 18 ? 6.5 : 0; if ((u._catchRun || 0) !== r) u._catchRun = r; }
      }
      if (F._k05cr && !(chasers.length && mine3 < 1 && dist(P.pos, OUT) < 14)) { F._k05cr = false; for (const g of [F.lureRear, F.sortieB, F.sortie]) if (g) for (const u of g.units) if (u._catchRun) u._catchRun = 0; }
      if (mine3 >= 1) for (const g of [F.makino, F.honda, F.okubo]) if (g && g._dm0 != null) { g.dmgMult = g._dm0; g._dm0 = null; }   // 本人が一人討てば徳川の刃を元へ（12/19 k05s3b）
      const s3wait = !chasers.length || mine3 >= 1 || (F.s3BackT != null && rt.t - F.s3BackT > 30);
      // 12/24 03:45 UTC クラウド 上田の持ち主（act --mobile 0323：段2 で追い付いた誘いの小隊と田の口で打ち合い、林の口へ行かないまま段3 へ＝
      //   本人は初めから「北の田」の印の上に居て、林の口の殿が四十m 先から駆けて来る間『印に着いても6秒なにも起きない』★★）：
      //   段3 の始めに本人が林の口の三十m より外・田の口の十四m 内に居た時は、追手が十八m 内に来ていなければ六秒で段4 へ（?k1224k05r=0 で前）
      if (F.s3home == null) F.s3home = K1224K05R && el < 2 && dist(P.pos, TRAP) > 30 && dist(P.pos, OUT) < 14;
      const s3home = F.s3home && el > 6 && dist(P.pos, OUT) < 16 && !chasers.some((g) => g.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 18));
      // 12/24 08:15 UTC 同じ持ち主（act --mobile 0804「142秒 行き先の印に着いても六秒なにも起きない」★★：田の口へ戻ったが、追い討ちの槍は三十m より遠く、
      //   近くの林の伏兵三人は味方と斬り合い本人へ寄らず、追手を待つ三十秒の間なにも起きなかった）：田の口に着いて八秒、追手が三十m 内に一人も居なければ段4 へ（?k1224k05o=0 で前）
      if (K1224K05O && F.s3atT == null && dist(P.pos, OUT) < 12) F.s3atT = rt.t;
      const s3far = K1224K05O && F.s3atT != null && rt.t - F.s3atT > (K1224K05Q ? 4 : 8) && el > 12 && dist(P.pos, OUT) < 16 && !chasers.some((g) => g.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 30));
      // 12/24 23:15 UTC 同じ持ち主（act --mobile 2256・2256-2：段3 が十二〜十五秒で s3home／s3far に締まり、本人の討0（2121 から続く残り））：
      //   田の口に着いて十六秒までは、本人がこの段で一人も討たず、囲みの真田（殿・小隊・林の伏兵）が本人の六十m 内に戦える者を残す間、
      //   その組を本人へ掛からせ（十八m より遠い者は駆ける・本人でない者からの傷は三割＝段4 の門の槍と同じ）、s3home・s3far で段を締めない（数と強さは同じ・?k1224k05y=0 で前）
      if (F.s3nearT == null && dist(P.pos, OUT) < 16) F.s3nearT = rt.t;
      let s3pull = false;
      // 12/26 04:50 UTC 同じ持ち主（02:20 の残り「段3 が十六〜十七秒で締まり本人の討 0〜1・敵は本人の二十五m 内に三〜八人」）：十六秒の掛かりの後も、
      //   本人がこの段で二人討つまで、囲みの真田の戦える者が本人の二十五m 内に居る間は掛かりを続け段を締めない（段の始めから四十秒まで・数と強さは同じ・?k1226k05e=0 で前）
      let s3still = K1226K05E && mine3 < 2 && el < 40 && [F.lureRear, F.sortieB, F.sortie, F.ambL, F.ambR].some((g) => live(g) && !g._away && g.order !== 'retreat' && g.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 25));
      // 12/26 11:20 UTC 同じ持ち主（act --mobile 1057・1101・1101-2 の足跡：段3 の始めに林の口の殿・二の手・誘いの小隊は段2 で討ち尽くされ（残り0〜2）、
      //   残る林の伏兵（鉄砲六・侍二）は四十〜五十六m で撃つだけで寄らず、十二〜十六秒で s3far／s3cap に締まり本人の討0）：殿が本人の二十五m 内に居なければ、
      //   五十m 内の伏兵を本人の九m 先まで歩ませて（撃たずに寄る）着いたら掛からせ、本人が二人討つか段の四十秒まで締めない（数と強さは同じ・?k1226k05m=0 で前）
      if (K1226K05M && mine3 < 2 && el > 3 && el < 40 && !over && dist(P.pos, OUT) < 20 && ![F.lureRear, F.sortieB, F.sortie].some((g) => live(g) && !g._away && g.order !== 'retreat' && g.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 25))) {
        for (const g of [F.ambL, F.ambR]) {
          if (!live(g) || g._away || g.order === 'retreat') continue;
          const al = g.units.filter((u) => canFight(u));
          if (!al.length) continue;
          const c = g.center(), dd = dist(c, P.pos);
          if (Math.min(...al.map((u) => dist(u.pos, P.pos))) > 50) continue;
          s3still = true;
          if (!g._k05m && dd > 10) {
            g._k05m = true; g.noAI = false; g.holdFire = false; g.keepMoveOrder = true; g.focus = null;
            g.order = 'move'; g.dest = { x: P.pos.x + (c.x - P.pos.x) * 9 / dd, z: P.pos.z + (c.z - P.pos.z) * 9 / dd }; g.speed = 4.6;
            g.onArrive = (q) => { q.onArrive = null; q.keepMoveOrder = false; q.order = 'attack'; q.dest = null; q.seekRange = 30; q.aggro = 30; };
          }
        }
      }
      if (K1224K05Y && (mine3 < 1 || s3still) && F.s3nearT != null && (rt.t - F.s3nearT < 16 || s3still) && !over) {
        const pull = [F.lureRear, F.sortieB, F.sortie, F.ambL, F.ambR].filter((g) => live(g) && !g._away && g.order !== 'retreat' && g.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 60));
        if (pull.length) {
          s3pull = true;
          for (const g of pull) {
            if (!(g._k05m && g.order === 'move') && (g.order !== 'attack' || (g.seekRange || 0) < 60)) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.fixed = false; g.seekRange = 60; g.aggro = 60; }
            for (const u of g.units) { if (!canFight(u)) continue; F._k05cr = true; u.takeNonPlayer = 0.3; const r = dist(u.pos, P.pos) > 18 ? 6.5 : 0; if ((u._catchRun || 0) !== r) u._catchRun = r; }
          }
        }
      }
      //   十六秒の掛かりの後に田の口（十二m）へ戻った時は、追手を待たずに段4 へ（act 2309「143秒 印に着いても六秒なにも起きない」＝追手が三十m 内を寄らずに居て s3far も s3wait も立たなかった）
      // 12/27 04:00 UTC 上田の持ち主（act --mobile 描かず 0346「114秒 印に着いても六秒なにも起きない」★★＝本人は段3 で林の口の殿を一人討って田の口 (65,-74) へ戻ったが、
      //   掛かりの十六秒（s3pull）の間、六十m 内の伏兵は味方と組み合って寄らず、二十五m 内に敵0 のまま二十一秒立った。12/26 19:50 の 1924 も同じ）：
      //   この段で本人が一人でも討っていて、田の口の十二m 内で二十五m 内に戦える真田が五秒居なければ、掛かりを待たず段4 へ（討0 の時は前のまま・数と強さは同じ・?k1227k05as=0 で前）
      let s3quiet = false;
      if (K1227K05AS && mine3 >= 1 && el > 12 && dist(P.pos, OUT) < 12 && !over) {
        const near = [F.lureRear, F.sortieB, F.sortie, F.ambL, F.ambR].some((g) => live(g) && !g._away && g.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 25));
        if (near) F.s3quietT = null; else if (F.s3quietT == null) F.s3quietT = rt.t;
        if (F.s3quietT != null && rt.t - F.s3quietT > 5) { s3quiet = true; s3pull = false; }
      } else F.s3quietT = null;
      const s3cap = K1224K05Y && F.s3nearT != null && rt.t - F.s3nearT >= 16 && !s3pull && dist(P.pos, OUT) < 12 && el > 16;
      if (((dist(P.pos, OUT) < 12 && el > 16 && s3wait) || ((s3home || s3far) && !s3pull) || s3cap || s3quiet || ringGone || over) && !(s3pull && !over && !ringGone && (mine3 < 1 || s3still) && el < 40)) {
        if (F._k05cr) { F._k05cr = false; for (const g of [F.lureRear, F.sortieB, F.sortie, F.ambL, F.ambR]) if (g) for (const u of g.units) { if (u._catchRun) u._catchRun = 0; if (u.takeNonPlayer === 0.3) u.takeNonPlayer = null; } }
        this.toStep(rt, 4);
      }
    } else if (F.step === 4 && F.s27) {
      // 昌幸の旗本は本丸の奥を離れない（kaito 12/27「城外の石垣の前に一人」）：六m より出たら歩いて戻す
      if (live(F.masa) && F.masa.order !== 'move' && dist(F.masa.center(), MASA_HOME) > 6) { const m = F.masa; m.order = 'move'; m.dest = { ...MASA_HOME }; m.keepMoveOrder = true; m.onArrive = (q) => { q.order = 'hold'; q.anchor = { ...MASA_HOME }; q.dest = null; q.keepMoveOrder = false; q.onArrive = null; }; }
      F.s27.tick(dt);
      // ③（1129 の 184秒）：はしごの段で本人がはしごの掛け所の印に組より先に着くと、掛かるまで六秒なにも起きなかった。着いた時に一度、組頭が一声（段・敵・数は同じ）
      if (K0102AR && F.s27.stage === 'hashigo' && !F.k0102hsSaid && !(F.s27.ladN > 0)) { const q = F.s27.pin(); if (q && dist(P.pos, q) < 10) { F.k0102hsSaid = true; rt.say('徳川の足軽', 'はしごが来るぞ！　堀の際で塀の上の鉄砲を避けて待て！', 2.8); } }
      if (K0102AR && F.s27.stage === 'gyakushu' && !insideCastle(P.pos) && dist(P.pos, { x: GATE.x + 15, z: GATE.z }) < 12) {   // ②（上の K0102AR の紙）
        if (rt.army.nearestEnemy(P, 20, (o) => canFight(o) && !o.fleeing && !o.noTarget)) F.k0102ctT = null;
        else if (F.k0102ctT == null) F.k0102ctT = rt.t;
        else if (!F.k0102ctGo && rt.t - F.k0102ctT > 2) {
          F.k0102ctGo = true;
          const ctr = (F.s27ctr || []).filter(live);
          for (const g of ctr) { g.anchor = { x: P.pos.x, z: P.pos.z }; g.seekRange = 60; g.aggro = 60; }
          if (ctr.length) rt.say('真田昌幸', '門の外まで追え。寄せ手を一人も帰すな！', 2.8);
          else { rt.say('徳川の足軽', '真田の逆襲は引いたぞ！　門の外へ切り抜けた！', 2.8); F.s27.t0 = Math.min(F.s27.t0, rt.t - 46); }   // 逆襲の手が崩れていれば、切り抜けた事にして締める（段の決めの時を過ぎた形）
        } else if (F.k0102ctGo && rt.t - F.k0102ctT > 14) F.s27.t0 = Math.min(F.s27.t0, rt.t - 46);   // 追わせて十二秒、まだ二十m 内に敵が来なければ締める
      }
      if (F.s27.done) this.toStep(rt, 5);
    } else if (F.step === 4) {
      // 小路の出口から門の前へ。着いたら門から真田の槍が出る。門は落ちない（時間＋寄せで進む⑤）
      if (!F.atFront) {
        // 入口を飛ばして出口だけを示すと、田から町屋を横切る案内になる。
        const along = (P.pos.x - LANE_A.x) * -0.647 + (P.pos.z - LANE_A.z) * 0.765;
        const side = Math.abs((P.pos.x - LANE_A.x) * 0.765 + (P.pos.z - LANE_A.z) * 0.647);
        if (dist(P.pos, LANE_A) < 6 || (along > 0 && along < dist(LANE_A, LANE_B) && side < 4.5)) F.laneEntered = true;
        if (dist(P.pos, LANE_B) < 5) F.throughTown = true;
        // 12/05 10:20 クラウド 上田の持ち主（歴史好き bot --mobile 1010 が段4の始めから十一秒で小路の入口の印に着き、六秒なにも起きなかった＝K175）：
        //   小路の入口・出口に着いたら一声かける（急使と秀忠の下知を読み終えてから。字の札・数と強さは変えない）
        const tw = Math.max(0, 10.8 - (rt.t - F.stepT));
        // 12/23 22:20 UTC 同じ持ち主（act --mobile 2159 の 104・179秒／2206 の 196秒「行き先の印に着いても六秒なにも起きない」★★：印に着いたと見える十m の内でも、
        //   小路の入口は六m・出口は五m を踏むまで一声が出なかった）：入口・出口の十m 内に来たら一声（印と道の決めは前のまま・?k1223k05l=0 で前）
        const k05l = !/[?&]k1223k05l=0\b/.test(globalThis.location?.search || '');
        if ((F.laneEntered || (k05l && dist(P.pos, LANE_A) < 10)) && !F._ueLaneSay) { F._ueLaneSay = true; rt.after(tw + 0.3, () => { if (F.step === 4 && !F.atFront) rt.say('大久保忠隣', '小路を抜けよ。逃がすな、門まで追い詰めよ！', 2.8); }); }
        if ((F.throughTown || (k05l && dist(P.pos, LANE_B) < 10)) && !F._ueOutSay) { F._ueOutSay = true; rt.after(tw + 0.3, () => { if (F.step === 4 && !F.atFront) rt.say('徳川の足軽', '門が見えた！　一番乗りじゃ！', 2.6); }); }
        // 小路を迂回して門前へ寄せても攻城を始める。出口の一点を踏み損ねても待たせない。
        if (dist(P.pos, FRONT) < 10 || (P.pos.x > GATE.x - 12 && P.pos.x < FRONT.x + 6 && Math.abs(P.pos.z - GATE.z) < 14) || el > (K1225K05Y && F.laneEntered ? 32 : 55)) {   // 12/25 21:35 UTC 同じ持ち主（act --mobile 2126・2126-2 の足跡：段4 の始めから小路を歩む四十〜五十秒 本人の二十五m 内の敵0、槍は五十五秒の刻で出た）：本人が小路へ入っていれば三十二秒で槍を小路の出口へ突いて出す（数・強さ・道は同じ・?k1225k05y=0 で前）。11/29 05:20 同上（歴史好き --mobile 段4が百五秒）：70→55。   // 100→70（11/18 16:25 同上）。150→100：門の前へ来ない時も、真田の槍を門から出して寄せの場を始める（11/18 クラウド 上田の持ち主）
          F.atFront = true; F.reAt = 0; F.frontStart = rt.t;
          sfx('taiko', 1); sfx('volley', 0.9);
          for (let i = 0; i < 6; i++) rt.army.smoke(GATE.x - 2, rt.world.heightAt(GATE.x, GATE.z) + 2.6, GATE.z - 8 + i * 3.2, 1, 0);
          // 11/18 09:45 クラウド 上田の持ち主（段4で本人の討ち取り0＝門の前へ着くのが遅い回）：本人がまだ門の前へ来ていない時は、
          //   槍を門の前で止めず小路の出口まで本人の来る道へ押し出す（数と強さは変えない。出口は門の前から十六歩・城の外）
          const late = dist(P.pos, FRONT) > 24;
          F.late4 = late;
          // 11/19 01:45 クラウド 上田の持ち主（討った者を数えた：槍三十人が一度に出て本人は四人以上に囲まれ下がり続け、槍の十七人を味方の手が三十秒で討つ＝段4の本人の討ち取り0・0・1）：
          //   昌幸の「引き付けて放て」の通り、槍を十五人ずつ二度に分けて門から突かせる（二の突きは十秒後。合わせて三十人・強さは変えない）
          const yAim = late ? { x: LANE_B.x + 3, z: LANE_B.z - 3 } : { x: FRONT.x + 2, z: FRONT.z };
          // 12/05 16:45 クラウド 上田の持ち主（歴史好き bot --mobile 1612「156秒 行き先の印に着いても六秒なにも起きない」・足跡 1620：門前 (40,-30) に着いて、門の内 (14,-30) から二十六歩歩く槍を八秒待った）：
          //   本人が門前に居る時の一の槍は、門の扉の外の口 (GATE+5・櫓門の軒の下) から突いて出す（数と強さは変えない。遅い回は今まで通り門の内から小路へ）
          F.yari = this.foe(rt, '門から打って出た真田の槍', late ? { x: GATE.x - 8, z: GATE.z } : { x: GATE.x + 5, z: GATE.z }, [uS(3), uA(10), uG(2)],   // 11/18 クラウド K365：二十人では門前で act bot が「斬り合う相手が少ない」。三十人に
             { aim: yAim, via: late ? [FRONT] : [], width: 6, morale: 98, queue: 'rest', capKeep: 15 });
          F.yari.fire = false;   // 12/05 17:15：本人が段4で二人討つまで槍の組の鉄砲は撃たない（生まれた時から。下の else で解く）
          // 12/12 08 UTC クラウド 上田の持ち主（重さ・全アカウント最優先）：_f19_hikkakari（描かず・iPhone 横の見なし）で段4の門の槍 十二人を一コマで作り 41ms（そのコマ 92ms）
          //   → 一の槍・二の槍は一コマ二人ずつ組む（enemyGroup の queue 'rest'・数と並びと強さは同じ）。槍の数（w4N）は組み終わる前に、列に残る数も足して数える。?apx の k05noq で前
          F.w4N = (aliveN(F.yari) + (F.yari.units.length < 4 && rt.army.spawnJobs?.length ? rt.army.spawnJobs[rt.army.spawnJobs.length - 1].left || 0 : 0)) * 2; F.k4 = rt.stats?.kills || 0;
          rt.after(10, () => {
            if (F.step !== 4 || F.ending || F.ikeru) { F.w4N = aliveN(F.yari); return; }
            const far = dist(P.pos, FRONT) > 24, atP = k05AimAtMe(P, far);
            F.yariB = this.foe(rt, '門から突いて出た真田の二の槍', { x: GATE.x - 8, z: GATE.z }, [uS(3), uA(10), uG(2)],
              { aim: atP || (far ? { x: LANE_B.x + 3, z: LANE_B.z - 3 } : { x: FRONT.x + 1, z: FRONT.z - 2 }), via: far && !atP ? [FRONT] : [], width: 6, morale: 98, queue: 'rest', capKeep: 15 });
            if ((rt.stats?.kills || 0) - (F.k4 || 0) < 2) F.yariB.fire = false;
            sfx('taiko', 0.7);
          });
          const talkWait = Math.max(0, 10.8 - el);   // 先に門へ着いても、急使と秀忠の下知を読み終えてから。
          rt.after(talkWait + 2, () => rt.say('徳川の足軽', '門の上から撃ってくる！', 2.6));
          rt.after(talkWait + 8, () => rt.say('榊原康政', '数はこちらが十倍じゃ。塀に取り付け！', 3));
          rt.after(talkWait + 18, () => rt.say('真田昌幸', '引き付けて放て。門の前に寄せた者から撃て', 3));
        }
      } else {
        // 11/18 18:15 クラウド 上田の持ち主（描かずの足跡：門の槍と新手は「歩け」の下知のまま本人の脇を通り過ぎ、本人は六歩内に敵六〜十四人・
        //   命を削られながら五十秒討ち取り0。動く列を追うだけだった）：本人か門前の十六歩内へ来たら、その場で斬り掛かる（段1の小隊と同じ）
        for (const g of [F.yari, F.yariB, F.yari2]) {
          if (!live(g) || g.order !== 'move' || g !== F.yari2 && F.ikeru) continue;
          const gc = g.center();
          // 行き先を失った出撃隊もその場から攻める。門で一塊のまま歩く下知が残るのを防ぐ。
          if (!g.dest || dist(gc, P.pos) < (k05AimAtMe(P, true) ? 24 : 16)) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; g.march = false; g.fixed = false; g.anchor = { x: gc.x, z: gc.z }; g.seekRange = 22; g.aggro = 16; }
        }
        // 11/19 03:00 クラウド 上田の持ち主（六回で段4の本人の討ち取り 5・4・2・1・0・1 の揺れ＝槍は本人の手勢と諸隊の手で討たれる）：
        //   天王寺の門徒と同じく、本人が段4で二人討つまで、門の槍が本人でない者から受ける傷を三割に（数と強さ・本人への刃は変えない）
        // 12/25 23:45 UTC 同じ持ち主（22:15 の残り：一の槍・二の槍が十二人ずつ生まれても、本人の手勢（本多・大久保）と諸隊が三割の刃で先に半ば討ち、段4 の本人の討 1〜2）：
        //   段2 の退く小隊と同じく三割→一割半（数と強さ・本人への刃・解く決まりは同じ・?k1225k05a2=0 で前）
        const soft = (rt.stats?.kills || 0) - (F.k4 || 0) < 2 ? (K1225K05A2 ? 0.15 : 0.3) : null;
        for (const g of [F.yari, F.yariB]) if (g) for (const v of g.units) v.takeNonPlayer = soft;
        // 12/05 17:15 クラウド 上田の持ち主（act bot --mobile 足跡 1704・1707・1714：門前 (40,-30) に着いて四〜八秒で命百→三〜四割＝大手門の鉄砲24（二十一歩）と
        //   門から打って出た槍の中の鉄砲24（十四歩）を続けて受け、避ける構えのまま段4を退き続けて段4の本人の討ち取り0・0・0）：
        //   槍の組の中の鉄砲は、本人が段4で二人討つまで撃たずに槍と並んで斬り掛かる（数と強さ・塀の鉄砲の決まりは変えない）
        for (const g of [F.yari, F.yariB]) if (live(g)) g.fire = soft ? false : true;
        // 11/19 07:50 クラウド 上田の持ち主（描かずの足跡：新手の十九人は門から出て本人へ届く前に味方の手で半ば討たれ、段4が締まった＝新手の本人の討ち取り0）：
        //   新手も、本人が新手の出た後に二人討つまで、本人でない者から受ける傷を三割に（数と強さ・本人への刃は変えない）
        if (F.yari2) { const s2 = (rt.stats?.kills || 0) - (F.k42 ?? 0) < 2 ? 0.3 : null; for (const v of F.yari2.units) v.takeNonPlayer = s2; }
        const k = F.w4N - yariLeft(F);
        // 11/18 22:10 クラウド 上田の持ち主（描かずの足跡：門の槍は味方の手で十二秒のうちに三割討たれて引き、本人の討ち取りは一人＝段4の本人の討ち取り0〜2）：
        //   段5の荷駄と同じく、味方の手で三割討っても本人が二人討つか四十秒までは槍を留める。数と強さは変えない
        // 12/12 クラウド 上田の持ち主（act bot --mobile 0516 ★★ 177秒「行き先の印に着いても六秒なにも起きない」）：門の槍を三十秒より前に討ち果たすと、
        //   新手の出る刻（三十秒）まで門前に敵が一人も居なかった。槍が尽きたら刻を待たずに新手を突いて出す（段は今まで通り本人の斬り合いで送る）
        const y1Gone = rt.t - F.frontStart > 11 && !!F.yari && ![F.yari, F.yariB].some((g) => g && g.units.some((u) => u.alive && !u.gone));
        // 12/25 00:10 UTC クラウド 上田の持ち主（act --mobile 2359「201秒 行き先の印に着いても六秒なにも起きない」★★＝門前へ遅れて着くと、門の槍は残り三人で
        //   本人の十八m より遠くに居て、新手の出る刻（門前三十秒）まで寄る敵が無かった）：門前の十m に着いた時、門の槍が三人以下で本人の十八m 内に居なければ、
        //   刻を待たずに新手を突いて出す（数と強さは同じ・?k1225k05f=0 で前）
        const y1Few = K1225K05F && !F.ikeru && dist(P.pos, FRONT) < 10 && rt.t - F.frontStart > 11 && !!F.yari
          && [F.yari, F.yariB].reduce((n, g) => n + (g ? g.units.filter((u) => u.alive && !u.gone).length : 0), 0) <= 3
          && ![F.yari, F.yariB].some((g) => g && g.units.some((u) => u.alive && !u.gone && dist(u.pos, P.pos) < 18));
        // 12/25 03:00 UTC クラウド 上田の持ち主（act --mobile 0245・0249・0249-2 の三本とも段4 の本人の討0〜1・段4 九十〜百秒：足跡（POSLOG_X）で
        //   ①門前の四十四秒の締めが、槍が引く前（reAt 三十一秒）に来て新手が出ないまま段5 へ ②槍が引いた同じコマに締めが来て、三秒後に出る新手を待たずに段5 へ
        //   ＝どちらも新手（十九人）が本人と斬り合わずに段が締まった）：本人が段4 で二人討つ前に門前の二十四秒が来たら新手を突いて出し、
        //   新手が出るまでの三秒は段を締めない。段の上限（四十四／五十六秒）も新手の留めの間は十二秒まで延ばす（新手の留め十八秒・半ばは同じ。数と強さは同じ・?k1225k05i=0 で前）
        const y1Late = K1225K05I && Math.max(rt.t - F.frontStart, F.reAt || 0) > 24 && (rt.stats?.kills || 0) - (F.k4 || 0) < 2 && !!F.yari;
        if (!F.ikeru && (y1Few || y1Late || ((F.reAt > 30 || y1Gone) && k >= Math.round(F.w4N * 0.3) && ((rt.stats?.kills || 0) - (F.k4 || 0) >= 2 || F.reAt > 40 || y1Gone)))) {
          F.ikeru = true; F.ikeruT = rt.t;
          const survivors = [F.yari, F.yariB].some((g) => g && g.units.some((u) => u.alive && !u.gone));
          rt.say('徳川の足軽', survivors ? '門の槍が引いた！　いけるぞ！' : '門の槍を討ち果たした！　いけるぞ！', 2.6);
          this.back(F.yari); this.back(F.yariB);
          // 11/18 15:50 クラウド 上田の持ち主（描かずの数え：250秒＝門の槍が引いた後、本人の60m内の敵 7・K281）：
          //   昌幸の「引き付けて放て」の通り、槍が引いて寄せ手が門へ詰め寄った所へ、門がまた開いて新手の槍が突いて出る。段の札には数えない
          rt.after(3, () => {
            if (F.step !== 4 || F.ending) return;
            const far = dist(P.pos, FRONT) > 24, atP = k05AimAtMe(P, far);
            F.yari2 = this.foe(rt, '門から突いて出た真田の新手', { x: GATE.x - 8, z: GATE.z }, [uS(3), uA(16)],
              { aim: atP || (far ? { x: LANE_B.x + 3, z: LANE_B.z - 3 } : { x: FRONT.x + 1, z: FRONT.z + 1 }), via: far && !atP ? [FRONT] : [], width: 7, morale: 100, capKeep: 19 });
            F.yari2._keep = true; F.y2N = aliveN(F.yari2); F.k42 = rt.stats?.kills || 0;
            sfx('taiko', 0.8);
            rt.say('徳川の足軽', '門がまた開いた！　新手じゃ！', 2.6);
            rt.after(5, () => { if (F.step === 4) rt.say(NOBU, '寄せた者から突き崩せ！', 2.8); });
          });
        }
        // 11/18 クラウド 上田の持ち主（act bot「9分で5人」・段4が156秒）：門の槍が引いた後の待ちを55→42秒に（⑤の荷駄の斬り合いへ早く移る）
        //   新手が出たら、半ば討つか二十六秒斬り合うまで段を留める（上限八十秒は同じ）
        // 11/29 04:55 クラウド 上田の持ち主（歴史好き --mobile で段4が百五秒・一戦が八分余り）：新手の留めを二十六→十八秒、段の上限を八十→六十六秒に（数と強さは変えない）
        const y2Busy = (K1225K05I && F.ikeru && !F.yari2 && rt.t - (F.ikeruT ?? rt.t) < 5)
          || live(F.yari2) && rt.t - F.yari2._bornT < 18 && (F.y2N - aliveN(F.yari2)) < Math.round(F.y2N * 0.5)
          // 03:15 同上（0305：新手十五人が本人の二十五m 内に来たが十八秒で本人の討1 のまま締まった）：本人が新手を二人討つまでは、新手が本人の十八m 内に居る間は三十秒まで留める
          || (K1225K05I && live(F.yari2) && rt.t - F.yari2._bornT < 30 && (rt.stats?.kills || 0) - (F.k42 ?? 0) < 2 && F.yari2.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 18));
        // 門前の境目を行き来しても、寄せ手が戦った時間を数える。新手との交戦は待つ。
        // 12/05 05:50 クラウド 上田の持ち主（act bot --mobile 0538 段4が107秒・一戦492秒）：門前の締めを 五十二→四十四秒・上限 五十二/六十六→四十四/五十六秒に（数と強さは変えない）
        const frontElapsed = rt.t - F.frontStart > 44;
        if ((F.reAt > 38 && ((F.ikeru && !y2Busy) || F.reAt > (F.late4 ? 44 : 56) + (K1225K05I && y2Busy ? 12 : 0))) || (frontElapsed && !y2Busy)) this.s27Next(rt);   // 11/29 05:35 同上（act --mobile 段4が百十六秒＝門前へ来るのが遅い回は五十五＋六十六秒）：遅い回は五十二秒
      }
      if (over && !F.s27) this.s27Next(rt);
    } else if (F.step === 5) {
      // 荷駄を守る：敵0人を待たない④。守り切ったら真田はまた逃げる
      const k = F.w5N - aliveN(F.raid) - (F.raidB ? aliveN(F.raidB) : (F.w5N - F.w5A));
      // 11/19 05:50 クラウド 上田の持ち主（act bot 九回で段5の本人の討ち取り 2・0・0・2・1・0・1・0・8＝荷駄の小隊は本多の手と人足に討たれる）：
      //   段4の門の槍と同じく、本人が段5で二人討つまで、荷駄を襲う小隊が本人でない者から受ける傷を三割に（数と強さ・本人への刃は変えない）
      // 12/26 00:10 UTC 同じ持ち主（act --mobile 2349〜2358 の六本で段5 の本人の討 2・5・1・0・0・1＝荷駄の小隊は三割の刃でも本多の手と人足に先に討たれる）：
      //   段2・段4 と同じく三割→一割半（数と強さ・本人への刃・解く決まりは同じ・?k1226k05c=0 で前）
      const soft5 = !F.raidGone && (rt.stats?.kills || 0) - (F.k5 || 0) < 2 ? (K1226K05C ? 0.15 : 0.3) : null;
      for (const g of [F.raid, F.raidB]) if (g) for (const v of g.units) v.takeNonPlayer = soft5;
      // 11/29 05:20 クラウド 上田の持ち主（歴史好き --mobile 265秒「棒立ち」荷駄を襲う真田の小隊[move]6・手勢[move]2）：
      //   小隊は「歩け」の下知のまま本人の手勢とぶつかって立った。段1・段4・追い討ちと同じく、本人の十四歩内へ来たらその場で斬り掛かる（数と強さは変えない）
      if (!F.raidGone) for (const g of [F.raid, F.raidB]) if (live(g) && g.order === 'move') {
        const gc = g.center();
        if (dist(gc, P.pos) < 14) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; g.march = false; g.anchor = { x: gc.x, z: gc.z }; g.seekRange = 22; g.aggro = 16; }
      }
      // 段の上限より先に退き始め、追うなとの下知を読んでから撤収へ移る。
      // 11/29 10:15 クラウド 上田の持ち主（歴史好き bot --mobile 1007 で段5が百七秒・一戦495秒＝七分を超えた）：荷駄の小隊は段の八十秒で必ず退き始める（上限百五十秒の待ちを作らない・数と強さは変えない）
      // 荷駄に着いた直後に味方の討ち取りや刻限で敵が退くと、救援に来ても斬り合う間がない。
      // 敵が残り本人が荷駄のそばにいる間だけ、到着から八秒は応戦できるようにする。
      // 12/19 23:20 UTC クラウド 上田の持ち主（act bot --mobile 2253：本人が門前から荷駄へ着くまで五十秒余り・着いて二十秒で味方の手の四割で小隊が退き、段5 の本人の討ち0）：
      //   荷駄で二十秒の後も、本人が段5で二人討つか三十二秒までは小隊を留める（四十五秒・八十秒の上限は同じ・数と強さは変えない・?apx k05n5 で前）
      const raidEngaging = dist(P.pos, NIDA) < 18 && F.nidaAt > 0 && F.nidaAt < 8 && (live(F.raid) || live(F.raidB));
      // 12/24 20:00 UTC クラウド 上田の持ち主（act --mobile 1926・1935 とも段5 の本人の討0）：荷駄に着いても、味方の手で四割討たれて
      //   四十二秒の締めが来ると、本人が斬り合う前に小隊が退いた。本人が荷駄の十八m 内に居て段5 で二人討つまでは、着いて三十二秒か段の八十秒まで留める
      //   （数と強さは同じ・?k1224k05x=0 で前）
      //   20:05 追記（act --mobile 1954：本人が小路から来て荷駄の二十六m（64,-21）で小隊十一人と斬り合い始めた所で四十二秒の締めが来て退いた＝段5 の討0）：
      //   荷駄の十八m の外でも、小隊が本人の二十八m 内に居る間は段の七十秒まで留める
      const raidNearP = () => [F.raid, F.raidB].some((g) => live(g) && g.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 28));
      const hold5 = K1224K05X && (rt.stats?.kills || 0) - (F.k5 || 0) < 2 && (live(F.raid) || live(F.raidB))
        && (dist(P.pos, NIDA) < 18 ? F.nidaAt > 0 && F.nidaAt < 32 : el < (K1226K05H ? 80 : 70) && raidNearP());
      // 12/26 08:30 UTC クラウド 上田の持ち主（act --mobile 0814-2 の足跡：本人が荷駄の二十〜二十八m（60,-11）で小隊六人と向き合い、囲まれて下がる間に段の七十秒が来て小隊が退いた＝段5 の本人の討0）：
      //   荷駄の十八m の外で小隊が本人の二十八m 内に居る時の留めを、段の七十秒→八十秒（荷駄の内の上限と同じ）に（数と強さは同じ・?k1226k05h=0 で前）
      if (!F.raidGone && !raidEngaging && !(hold5 && el <= 80) && (el > 80 || (F.nidaAt > 20 && ((k >= Math.round(F.w5N * 0.4) && ((rt.stats?.kills || 0) - (F.k5 || 0) >= 2 || F.nidaAt > 32 || (typeof window !== 'undefined' && window.__apx?.k05n5))) || F.nidaAt > 45)) || (k >= Math.round(F.w5N * 0.4) && el > 25 && (el > 42 || (rt.stats?.kills || 0) - (F.k5 || 0) >= 2)) ||   /* 11/18 16:20 クラウド 上田の持ち主（act bot 段5の本人の討ち取り0〜2：味方の手で四割討たれると本人が荷駄に着く前に段が閉じた）：本人が二人討つか四十二秒まで留める */ el > STEP_MAX[5] - 13)) {   // 札の数が満ちたら味方の手でも退かせる（段1と同じ・11/18 クラウドせ）
        F.raidGone = rt.t;
        // 戦意を失って逃げる兵も生き残り。戦える人数が零でも全滅とは限らない。
        F.raidWithdrew = [F.raid, F.raidB].some((g) => g && g.units.some((u) => u.alive && !u.gone));
        for (const g of [F.raid, F.raidB]) if (g) this.away(rt, g, { x: 86, z: 58 });
        if (live(F.raid2)) this.away(rt, F.raid2, { x: 90, z: 64 });
        if (F.raidWithdrew) {
          rt.say('徳川の足軽', '真田がまた逃げるぞ！', 2.4);
          rt.after(2.6, () => rt.say('本多忠政', '追うな！　荷駄を守れ。二度は釣られぬ', 3));
        } else rt.say('本多忠政', '荷駄の敵は討ち果たした。兵糧と玉薬を守れ！', 3);
      }
      // 二度目の学び：追えば林の鉄砲に撃たれて、また時を失う。追わなければ損は少ない
      if (F.raidGone && F.raidWithdrew && !F.trap2 && P.pos.z > 24 && rt.t - F.raidGone < 30) {
        F.trap2 = true; F.delay += 10;
        sfx('volley', 0.9);
        // 11/19 04:55 同上：(84,44) は尼ヶ淵の流れの真ん中から一歩半（深さ1.4m の水の中）。向こう岸の藪（水の縁から三歩）から撃つ
        F.grove = this.foe(rt, '藪の鉄砲', { x: 84, z: 55 }, [uG(5)], { hold: true, width: 5, dmg: 0.4, facing: Math.PI });
        F.grove.seekRange = 26;
        rt.after(1, () => rt.say('本多忠政', 'また誘いじゃ！　戻れ！', 2.6));
        rt.after(20, () => this.away(rt, F.grove, { x: 86, z: 70 }));
      }
      // 12/27 10:10 UTC 上田の持ち主（act --mobile 1002「315秒 行き先の印に着いても六秒なにも起きない」★★＝小隊が退いた後、荷駄の印で十二〜二十二秒 段6 を待った）：
      //   小隊が退いて六秒（本多の下知が済む）の後、本人が荷駄の印の十m 内で二十五m 内に戦える敵が四秒居なければ段6 へ（藪の鉄砲の誘いの時は前のまま・数と強さは同じ・?k1227k05nq=0 で前）
      if (K1227K05NQ && F.raidGone && !F.trap2 && dist(P.pos, NIDA) < 10 && !rt.army.nearestEnemy(P, 25, (o) => canFight(o) && !o.fleeing && !o.noTarget)) F.k05nq = (F.k05nq || 0) + dt; else F.k05nq = 0;
      if ((F.raidGone && rt.t - F.raidGone > (F.trap2 ? 22 : 12)) || over || (F.k05nq > 4 && rt.t - F.raidGone > 6)) this.toStep(rt, 6);
    } else if (F.step === 6) {
      // 兵をまとめる：岸に三十秒いて、信繁の一撃が済む（来なければ刻限で）
      // 11/19 08:22 クラウド 上田の持ち主（描かずの足跡：追い討ちの真田勢は「歩け」の下知のまま本人の八歩内を二十五秒並んで歩き、
      //   本人は命を半ばまで削られて討ち取り0〜1）：段1・段4と同じく、本人の十四歩内へ来たらその場で斬り掛かる（数と強さは変えない）
      if (live(F.chase) && F.chase.order === 'move') {
        const cc = F.chase.center();
        // 11/29 08:55 クラウド 上田の持ち主（歴史好き --mobile 310秒「棒立ち」追い討ちの真田勢[move]24＝本人の三十五歩内で道に詰まり、十四歩の掛かりに届かず立った）：
        //   四秒ほとんど動かず本人の四十歩内なら、その場から本人へ掛からせる（数と強さは変えない）
        if (!F.chase._mv || dist(cc, F.chase._mv) > 1.5) F.chase._mv = { x: cc.x, z: cc.z, t: rt.t };
        const chStuck = rt.t - F.chase._mv.t > 4 && dist(cc, P.pos) < 40;
        if (dist(cc, P.pos) < 14 || chStuck) { const g = F.chase; g.onArrive = null; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; g.march = false; g.fixed = false; g.anchor = { x: cc.x, z: cc.z }; g.seekRange = chStuck ? 40 : 22; g.aggro = 16; }
      }
      if (F.nbOut && !F.nbBack) {
        // 一撃の後は居場所にかかわらず退く。途中で詰まる・戦力を失う場合にも打ち切る。
        // 隊の到着だけで一撃を済ませない。隊列が岸の手前で広がっても、本人へ届く時間を残す。
        if (F.nbContact == null && F.nobushige.units.some((u) => canFight(u) && dist(u.pos, P.pos) < 10)) {
          F.nbContact = rt.t;
          // 岸への到着前でも、退く本人に追い付けば一撃して引く。曲がり角の到着待ちで通り過ぎない。
          const nb = F.nobushige;
          nb.onArrive = null; nb.order = 'attack'; nb.seekRange = 20; nb.aggro = 14;
        }
        const spent = F.nbContact != null && rt.t - F.nbContact > 10;
        // 11/21 クラウド 上田の持ち主（K582 携帯の見なし せっかち bot：段6が72秒・岸で六十秒「任務札も敵も無い」待ち＝信繁の手が本人に届かず六十五秒の刻限待ち）：
        //   本人が岸で三十秒集まり、二十五歩内に敵がいない時は、四十秒で一撃を打ち切って退かせる（届いた回は今のまま）
        const idleBank = F.rallyAt > 14 && !rt.army.nearestEnemy(P, 25, (o) => !o.fleeing && !o.noTarget);
        // 11/29 03:50 クラウド 上田の持ち主（せっかち --mobile 323秒「60秒、任務札が変わらず敵もいない」段6＝追い討ちが先に討たれ、岸で信繁の刻限を待った）：
        //   追い討ちが居らず岸の二十五歩内にも敵が無い時は、集まりの三十秒で一撃を打ち切る（数と強さは変えない）
        if (spent || !live(F.nobushige) || (idleBank && !live(F.chase)) || rt.t - F.nbOut > (idleBank ? 40 : 55)) {
          F.nbBack = true;
          if (live(F.nobushige)) { rt.say(NOBU, '……ここまで。引くぞ', 2.6); this.back(F.nobushige); }
        }
      }
      // 11/18 クラウド 上田の持ち主：信繁がそれまでに討たれて一撃が出ない回は、岸の段が刻限の百二十秒まで続いた（act bot 二回）。出ない時は待たない
      if (!F.nbOut && !live(F.nobushige) && el > 14) F.nbBack = true;
      // 岸の近くで斬り合いを追って輪の外に居続ける回（act bot 三回に一回）も、八十秒で集まりは済んだ事にする（⑦も浅瀬を通る）
      // 12/05 06:00 クラウド 上田の持ち主（act bot --mobile 0542-2 の 341〜347秒「岸の印に着いても六秒なにも起きない」・段6が67〜80秒・一戦448〜471秒）：
      //   岸に追手も二十五歩内の敵も無ければ、集まりは十四秒で済んだ事にする（敵が居る間は二十四秒）。上限の八十秒は同じ
      // 12/25 16:30 UTC クラウド 上田の持ち主（act bot 1615：田の奥の出所が本人の百二十m 外の西（-41,-98）に立ち、追い討ちが岸まで百五十m を回る間、
      //   本人は岸の印で三十一秒 敵0）：岸に八秒集まって、追い討ちがまだ四十五m より遠く二十五m 内にも敵が無ければ、追い討ちは無い事として集まりを締め、
      //   信繁の一撃も打ち切る（⑦の行軍で逆寄せが来る・数と強さは同じ・?k1225k05c=0 で前）
      const chaseFar6 = K1225K05C && F.rallyAt > 8 && live(F.chase) && dist(F.chase.center(), P.pos) > 45;
      const bankQuiet = (!live(F.chase) || chaseFar6) && !rt.army.nearestEnemy(P, 25, (o) => canFight(o) && !o.fleeing && !o.noTarget);
      if (chaseFar6 && bankQuiet && !F.nbBack) { F.nbBack = true; if (live(F.nobushige) && F.nbOut) this.back(F.nobushige); }
      // 12/05 12:05 同上（act --mobile 1153・1156：岸で十四秒集まった後、斬り合いを追って城の方へ離れ、段6が七十一〜九十秒・勝つまで七分余り）：敵が居る時の集まりも二十四→十六秒・信繁の一撃の刻限は六十五→五十五秒
      if (((F.rallyAt > (bankQuiet ? (chaseFar6 ? 8.5 : 14) : 16) || el > 80) && (F.nbBack || el > 120)) || over) this.toStep(rt, 7);
    } else if (F.step === 7) {
      if (F.noTgt7 && F.k652m !== 'on' && (F.noTgt7T ?? 0) <= rt.t) { F.noTgt7T = rt.t + 2; F.noTgt7(); }   // 後から出る兵も狙いの外に
      // 11/28 19:55 クラウド 上田の持ち主（歴史好き --mobile 395秒「棒立ち」林の伏兵[attack]5・信繁の追手[attack]2）：勝った後の続きの段（tokugawa_more）も F.step は 7 のまま、
      //   寄せた真田の組まで二秒ごとに狙いの外にされ、味方も本人も斬り掛からず向き合って立った。続きの段の間（k652m 'on'）は掛けない
      // 11/28 20:05 クラウド 上田の持ち主（歴史好き --mobile 460秒「棒立ち」真田信之の手[attack]12）：続きの段は近くの味方三組を「攻め」にするが、
      //   信之・本多らの手は fixed（横陣の縛り）のまま持ち場から十四歩より前へ出られず、寄せた真田と向き合って立った。続きの段の間は攻めの組の縛りを解く
      if (F.k652m === 'on') for (const g of [F.honda, F.okubo, F.makino, F.saka, F.nobu, F.hide]) if (live(g) && g.fixed && g.order === 'attack') g.fixed = false;
      // 11/29 09:00 クラウド 上田の持ち主（歴史好き --mobile 450秒「棒立ち」続きの段の信繁の追手[move]5＝寄せる下知のまま本人の三十五歩内で詰まって立った）：
      //   続きの段の間、寄せる敵の組が四秒ほとんど動かず本人の四十歩内なら、本人の所を持ち場に攻めへ替える（数と強さは同じ）
      if (F.k652m === 'on' && (F.k652T = (F.k652T || 0) - dt) <= 0) {
        F.k652T = 0.5;
        // 12/24 07:45 UTC クラウド 上田の持ち主（act bot --mobile 0722：続きの三段（神川の岸の追手・北の林の伏兵・神川の伏兵）が 407〜480秒の七十秒で締まり、
        //   本人は持ち場 (160,39) で敵0 のまま三段とも討0＝寄せは岸の味方に先に討たれた）：続きの段の真田の組は本人でない者の刃を三割だけ受ける
        //   （段4の門の槍・逆寄せの波と同じ口。数・強さ・本人の刃は同じ）。?k1224k05c=0 で前
        if (K1224K05C) for (const g of rt.army.groups) if (g.team === 1 && K05_MORE_NAMES.has(g.name)) for (const v of g.units) if (v.takeNonPlayer == null) v.takeNonPlayer = 0.3;
        // 12/25 20:00 UTC クラウド 上田の持ち主（act --mobile 1947・1947-2 の足跡：続きの段の組は開戦の支度で先に置かれ（共通の preFoes＝この戦の foeBorn を通らない）、
        //   町屋の伏兵は (84〜89,137)・林の伏兵は (137,-53) の本人の百二十m 先から歩み（三・八）で寄せ、着く前に段が締まって退き本人の討0）：
        //   続きの段の真田の組の戦える兵は、本人の三十m より遠い間だけ駆ける（六・五・k1223k05r の追い手と同じ口・数と強さ・出所は同じ・?k1225k05u=0 で前）
        if (K1225K05U) for (const g of rt.army.groups) if (g.team === 1 && K05_MORE_NAMES.has(g.name) && g.order !== 'retreat' && g.order !== 'flee' && !g._away) for (const v of g.units) { const r = canFight(v) && !v.fleeing && dist(v.pos, P.pos) > 30 ? 6.5 : 0; if ((v._catchRun || 0) !== r) v._catchRun = r; }
        for (const g of rt.army.groups) {
          if (g.team !== 1 || g.order !== 'move' || g._away || !live(g)) continue;
          const c = g.center();
          if (!g._mv || dist(c, g._mv) > 1.5) { g._mv = { x: c.x, z: c.z, t: rt.t }; continue; }
          if (rt.t - g._mv.t > 4 && dist(c, P.pos) < 40) { g._mv.t = rt.t; g.onArrive = null; g.order = 'attack'; g.dest = null; g.keepMoveOrder = false; g.march = false; g.fixed = false; g.anchor = { x: P.pos.x, z: P.pos.z }; g.seekRange = Math.max(g.seekRange || 0, 40); g.aggro = Math.max(g.aggro || 0, 14); }
        }
      }
      // 11/19 クラウド29（中学生 bot 356〜417秒：⑦で本人が西岸を六十秒さまよい、印は57m 先・敵も無く『次が分からない』三十秒）：
      //   ⑦は戦わない行軍。段から四十秒たっても渡っておらず十五歩内に敵がいなければ、暗転の間に浅瀬の東岸へ本人を渡す（渡った後は今の三十五秒の締め）
      if (F.ford7Button && rt._warpBtn !== F.ford7Button) F.ford7Button = null;
      // 倒れた兵や壁越しの兵を交戦中と数えると、渡れずにいる人に渡河の釦が出ない。
      if (!F.crossedRiver && !F.ford7Button && el > 40 && P.alive && !rt.army.nearestEnemy(P, 15, (o) => canFight(o) && !o.fleeing && !o.noTarget && !o.group?.routed && localClear(rt.army, P.pos, o.pos))) {
        askThen(rt, FORD_E.x + 2, FORD_E.z + 4, '浅瀬の東岸へ渡る', () => {   // K667：遠い移しはボタンを押した時だけ
          F.crossedRiver = true; F.step7CrossT = rt.t;
          rt.cutT = rt.t; rt.scene.visible = false; rt.after(0.6, () => { rt.scene.visible = true; }, true);
          P.target = null; P.atk = null; P.swing = null; P.bind = null;
          P.pos.set(FORD_E.x + 2, rt.world.heightAt(FORD_E.x + 2, FORD_E.z + 4), FORD_E.z + 4); if (P.vel) P.vel.x = P.vel.y = P.vel.z = 0; if (P.mesh) P.mesh.position.copy(P.pos);
          sfx('horagai', 0.5);
        }, { must: true });
        F.ford7Button = rt._warpBtn;
      }
      // 行軍先の一点で兵列に押し止められても、渡河して街道へ進んだ事で締める。
      // 城下や西岸に留まるだけでは達成にしない。
      // 11/18 cloud-42 の見回り（⑦で137秒なにも起きず時切れ）：渡った後は街道の列に押し止められても、六十秒で締める
      // 渡れない時は東岸へ渡る釦を出し、渡っていないまま刻限だけで達成にしない。
      // 11/19 03:55 クラウド 上田の持ち主（act bot 507秒＝一戦八分半・4〜7分を超える。⑦は戦わない行軍で五十五秒）：渡った後の締めを六十→四十五秒に（街道の縦列は四十五秒で十分見える）
      // 11/19 07:08 クラウド 上田の持ち主（act bot 九回で一戦 349〜498秒・七回が七分超え。⑦は戦わない行軍で六十五〜八十秒）：渡った後の締めを四十五→三十五秒に
      // 西岸で長く戦った場合も、渡った直後に行軍を終わらせず、東岸で進む時間を残す。
      if (dist(P.pos, MARCH) < 14 || (F.crossedRiver && rt.t - (F.step7CrossT ?? rt.t) > 12)) {
        // 行軍を終えた後の追手との戦いへ、渡河の釦を持ち越さない。
        if (F.ford7Button && rt._warpBtn === F.ford7Button) { F.ford7Button.remove(); rt._warpBtn = null; }
        F.ford7Button = null;
        this.win(rt);
      }
    }
  },

  // 塀の内の土塁の鉄砲と弓：門へ寄る徳川の兵を、塀越しに次々に撃つ（二の7・十の3。critic60：門の前で味方がほとんど倒れない）
  wallFire(rt) {
    const F = rt.flags, A = rt.army;
    if (F.ending) return;
    // 段ではなく射程で守る。先に門へ寄せた者も、撤収中に城の前へ残った者も安全地帯にしない。
    const foes = F._wallFoes || (F._wallFoes = []);
    foes.length = 0;
    for (const u of A.units) if (u.team === 0 && canFight(u) && !u.invuln && u.pos.x > GATE.x + 2 && u.pos.x < GATE.x + 46 && Math.abs(u.pos.z - GATE.z) < 34) foes.push(u);
    const P = rt.player.u;
    // 12/31 01 UTC クラウドせ K1756-118（文句表 上田10「大手門の内まで入れたのに、門の上から撃たれず囲まれもせず次の段へ。誘い込まれる怖さが無い」）：
    //   段4 で本人が初めて大手門の内へ入った時に一度だけ、塀・櫓の鉄砲と弓が間を待たずに門の内外の味方へ一斉に放つ（本人へは今までの十二秒の決まりのまま・兵の数と強さは同じ・?k1231se=0 で前）
    let trap = false;
    if (K1231SE && F.step === 4 && !F._ueTrap && P && canFight(P) && insideCastle(P.pos)) {
      F._ueTrap = trap = true;
      sfx('volley', 1); rt.after(0.5, () => sfx('volley', 0.85));
      for (let i = 0; i < 6; i++) A.smoke(GATE.x - 2, rt.world.heightAt(GATE.x, GATE.z) + 2.6, GATE.z - 10 + i * 4, 1, 0);
      rt.say('真田昌幸', '入ったぞ。今じゃ、放て！', 2.6);
      rt.after(2.8, () => { if (F.step === 4) rt.say('徳川の足軽', '門の内は罠じゃ！　塀の上から撃たれておる！', 2.8); });
      for (const u of A.units) if (u.team === 0 && u !== P && canFight(u) && !u.invuln && insideCastle(u.pos) && !foes.includes(u)) foes.push(u);
    }
    // 11/28 10:55 クラウド 上田の持ち主（K582 act bot 3本に1本が段4の門前 (37〜42,-35) で命四割を切った後、169・175・179秒と十秒に三発の28を大手門の鉄砲衆から受けて倒れた）：
    //   塀の内の組は fire:true のまま兵の自分の判断でも撃ち、下の「本人へは二十四秒に一発」の決まりを通らなかった。
    //   命四割を切った間だけ、塀の内の四組の自分の判断の射ちを止め、撃つのは下の決まり（味方へは今まで通り）だけにする
    // 11/28 19:10 クラウド 上田の持ち主（歴史好き --mobile 323秒「崩れた部隊が、また戦っている」北・南の隅櫓の鉄砲衆・flee）：続きの段（tokugawa_more）の始めが
    //   敵の組を全部崩す時、塀の上の組も崩れ（flee）にされ、下の決まりと fire の掛け直しが撃たせ続けた。崩れた塀の組は撃つのを止め、的を外して塀に留める
    // 11/29 01:15 クラウド 上田の持ち主（歴史好き --mobile 342秒「崩れた部隊が、また戦っている」真田信繁の手・flee）：崩れた真田の組で背を向けずに残った兵（騎馬の将など）が
    //   的を拾い直して斬り続けた。崩れている間は組の寄せ（noEngage）を止めて的を外す。立ち直ったら元へ戻す
    //   01:20 同上（尼ヶ淵の上の備 一・布陣の表の組も同じ）：真田の組は全部見る
    for (const g of A.groups) {
      if (g.team !== 1) continue;
      if (g?.routed && !g._ueRout) { g._ueRout = { ne: !!g.noEngage }; g.noEngage = true; g.focus = null; for (const u of g.units) if (u.alive && !u.fleeing) { u.target = null; u.atk = null; } }
      else if (g?._ueRout && !g.routed) { g.noEngage = g._ueRout.ne; g._ueRout = null; }
    }
    // 11/29 09:55 クラウド 上田の持ち主（せっかち bot --mobile が段4で門前へ遅れ (40,-54)〜(23,-55) で一の槍・二の槍に背と脇から囲まれ、
    //   179〜193秒に命百→三割、段5へ移って槍が門へ退く途中の203秒に二の槍の22を背に受けて倒れた）：塀の鉄砲の「命四割」の決まりと同じく、
    //   門の槍（一の槍・二の槍・新手）が本人へ入れる刃を、命四割を切った間は〇・八五→〇・五に、門へ退く間は〇・三五にする（数と強さ・味方への刃は変えない）
    const lowP = P.hp < P.maxHp * 0.4;
    for (const g of [F.yari, F.yariB, F.yari2]) if (live(g)) g.dmgMultPlayer = g.order === 'retreat' ? 0.35 : lowP ? 0.5 : 0.85;
    // 11/29 10:16 同上（歴史好き bot --mobile 1012 が段5の荷駄の前 (63〜69,9) で、254・260秒に荷駄の小隊と岸の藪の二の手の鉄砲28を二発ずつ受け、六秒で命百→二割を切って270秒に倒れた）：
    //   段5の荷駄の小隊と岸の藪の二の手は、命五割を切った間は本人へ入れる刃を〇・五に（数と強さ・味方への刃は変えない）
    const halfP = P.hp < P.maxHp * 0.5;
    // 12/05 03:55 クラウド 上田の持ち主（act bot --mobile 0346 が段5の終わり〜段6の初め、北の藪へ退く（_away）岸の藪の二の手から
    //   262秒に背へ十歩・283秒に七歩で鉄砲28を受け、命九割から 283秒に倒れた＝退く組が振り返って撃ち、命五割より上なので刃も元のまま）：
    //   退き始めた荷駄の小隊と二の手は、門の槍の退き（〇・三五）と同じく本人へ入れる刃を〇・三五に（数と強さ・味方への刃は変えない）
    // 12/05 04:57 クラウド 上田の持ち主（act bot --mobile 0457 が段4の終わり〜段5、門前から荷駄へ戻る (23〜40,13〜20) で、布陣の表の「真田の尼ヶ淵の上の備 一・二」に
    //   263〜288秒の二十五秒で鉄砲28を四発と槍14を受けて命百→〇で倒れた＝塀の組・門の槍・荷駄の小隊の決まりの外で、退く本人の背を撃ち続けた）：
    //   段5より後の布陣の表の真田の備（尼ヶ淵の上・城の北・城の西）は、本人へ入れる刃を〇・五に、命五割を切った間は〇・三五に（数と強さ・味方への刃は変えない）
    if (F.step >= 5) { if (!(F._ueFjT > rt.t)) { F._ueFjT = rt.t + 2; F._ueFj = A.groups.filter((g) => g.team === 1 && /^真田の(尼ヶ淵の上|城の北|城の西)の備/.test(g.name || '')); }
      for (const g of F._ueFj || []) if (live(g)) g.dmgMultPlayer = halfP ? 0.35 : 0.5; }
    // 12/25 14:40 UTC クラウド 上田の持ち主（act bot --mobile 1426〔失〕：段4 で門の槍を追って大手門の内へ入り、段5・段6 の七十秒を門内の折れの西の区画で
    //   出口（INNER_N）を探す間に、本丸の旗本（昌幸）と信繁の手の侍の太刀 26〜29 を受けて 281秒に倒れた＝塀・櫓・布陣の表の備は段5より後〇・五なのに、
    //   本丸の二組だけ元の刃のまま）：段5より後、本人が城の内に居る間は、この二組も本人へ入れる刃を〇・五、命五割を切った間は〇・三五に（数と強さ・味方への刃は同じ・?k1225k05p=0 で前）
    if (K1225K05P) for (const g of [F.masa, F.nobushige]) if (live(g)) {
      if (g._ueInD == null) g._ueInD = g.dmgMultPlayer ?? null;
      const inC = F.step >= 5 && insideCastle(P.pos);
      if (inC) g.dmgMultPlayer = halfP ? 0.35 : 0.5; else if (g._ueInOn) g.dmgMultPlayer = g._ueInD ?? undefined;
      g._ueInOn = inC;
    }
    for (const g of [F.raid, F.raidB, F.raid2]) if (live(g)) { if (g._uePd == null) g._uePd = g.dmgMultPlayer ?? 0.85; g.dmgMultPlayer = g._away ? Math.min(0.35, g._uePd) : halfP ? Math.min(0.5, g._uePd) : g._uePd; }
    // 12/26 23:05 UTC クラウド 上田の持ち主（act --mobile 2259〔失 407秒〕：段6 で岸へ向かう本人を「追い討ちの真田勢」十五人が囲み、十九秒で命百→三＝荷駄の小隊と違い
    //   追い討ちには命五割の決まりが無く、同じ秒に足軽・鉄砲の刃が重なった）：追い討ちも荷駄の小隊と同じく、命五割を切るか戦える者が本人の三m 内に三人以上居る間は
    //   本人へ入れる刃を〇・五に（数と強さ・味方への刃は同じ・?k1226k05y=0 で前）
    if (K1226K05Y && live(F.chase)) { const g = F.chase; if (g._uePd == null) g._uePd = g.dmgMultPlayer ?? 1; const ring6 = !halfP && g.units.filter((u) => canFight(u) && dist(u.pos, P.pos) < 3).length >= 3; g.dmgMultPlayer = halfP || ring6 ? Math.min(0.5, g._uePd) : g._uePd; }
    // 11/29 06:50 クラウド 上田の持ち主（act bot --mobile 段4の門前 (40,-31) で命一割八分から 259秒に「物見櫓の守り」の鉄砲28を三十四歩先から受けて倒れた）：
    //   櫓の中の守り（naka.js が塀の組から射手を移した組）は下の塀の四組の決まり（本人へは十二秒・命四割を切ったら二十四秒に一発）の外で、自分の判断で撃っていた。
    //   大手門から六十歩内の櫓の守りも塀の組と同じ決まりに入れる（数と強さは変えない）
    if (!(F._wallTwT > rt.t)) { F._wallTwT = rt.t + 2; F._wallTw = A.groups.filter((g) => g.team === 1 && /櫓の守り/.test(g.name || '') && g.anchor && Math.hypot(g.anchor.x - GATE.x, g.anchor.z - GATE.z) < 60 && ![F.wallG, F.wallG2, F.wallN, F.wallS].includes(g)); }
    const WALLS = F._wallTw?.length ? [F.wallG, F.wallG2, F.wallN, F.wallS, ...F._wallTw] : [F.wallG, F.wallG2, F.wallN, F.wallS];
    // 12/05 10:50 クラウド 上田の持ち主（戦略家 bot --mobile 1040 が段5に門前で斬り合い続けて門の口 (19〜21,-28〜-35) へ押し込まれ、
    //   271・307秒に塀の組の弓・鉄砲28、313秒に大手門の鉄砲衆の刃22を一歩半で受けて倒れた＝塀の内の組は段5より後の「退く本人への刃を下げる」決まりの外だった）：
    //   段5より後は塀・櫓の守りの組も、布陣の表の真田の備と同じく本人へ入れる刃を〇・五、命五割を切った間は〇・三五に（数と強さ・味方への刃は変えない）
    if (F.step >= 5) for (const g of WALLS) if (live(g)) g.dmgMultPlayer = halfP ? 0.35 : 0.5;
    for (const g of WALLS) if (g?.routed && !g._wallCalm) { g._wallCalm = true; g.fire = false; g.noEngage = true; g.focus = null; g.order = 'hold'; for (const u of g.units) if (u.alive) { u.target = null; u.atk = null; } }
    // 11/28 21:05 クラウド 上田の持ち主（act bot --mobile が段4の門前 (40,-30) で命九割から、181・184・187秒と三秒ごとに北・南の隅櫓の28を受けて202秒に倒れた）：
    //   命四割より上の間は塀の内の組が自分の判断で本人を撃ち（共通の「五十五歩内は組ごとに二秒余りの間」）、三組で三秒に一発になっていた。
    //   塀の内の四組は命に関わらず自分の判断の射ちを止め、撃つのは下の決まり（本人へは十二秒に一発・味方へは今まで通り）だけにする
    for (const g of WALLS) if (g && !g._wallCalm && g.fire !== false) g.fire = false;
    // 誘われて門内へ入った本人も射程内なら狙う。門から十二歩より奥が安全地帯にならないようにする。
    if (canFight(P) && !P.invuln && P.pos.x > C.x - 30 && P.pos.x < GATE.x + 46 && Math.abs(P.pos.z - GATE.z) < 34 && !foes.includes(P)) foes.push(P);
    if (!foes.length) return;
    // 本人を狙う射手は、門の正面の組（無ければ次の組）の一人だけ。鉄砲が倒れても弓が引き継ぐ。
    // 四つの組から一人ずつ狙わせない（11/9 見回り 徳川D：⑤の門の前で三十秒で倒れた）。
    // 11/28 06:05 クラウド 上田の持ち主（K582 act bot 3本に1本が段4の門前（38,-34）で退く途中に鉄砲28を三発（201・208・214秒）受けて倒れた＝
    //   本人を狙う一発は十二秒に一発なのに、本人の脇の味方を狙った弾が本人に当たった）：本人の命が四割を切ったら、本人の四歩内の味方は狙わない
    const pLow = P.hp < P.maxHp * 0.4;
    let aimU = null;
    if (foes.includes(P)) for (const g of WALLS) {
      // 荷駄へ戻る段では、門から遠ざかった本人を城の鉄砲が追い撃ちし続けない。
      // 門前に残れば引き続き狙い、味方への射撃はそのままにする。
      const playerRange = F.step >= 5 ? 35 : 50;
      aimU = g?._wallCalm ? null : g?.units.find((v) => canFight(v) && (v.type === 'gun' || v.type === 'bow') && dist(v.pos, P.pos) < playerRange);
      if (aimU) break;
    }
    for (const g of WALLS) {
      if (!g || g._wallCalm) continue;
      for (const u of g.units) {
        if (!canFight(u) || (u.type !== 'gun' && u.type !== 'bow')) continue;
        if (u.gunAmmo !== undefined && u.gunAmmo < 5) u.gunAmmo = 20;
        const last = u.type === 'gun' ? u.gunShotAt ?? -99 : u._wallShotAt ?? -99, every = u.type === 'gun' ? 7 : 4.5;
        if (!trap && A.time - last < every + ((u.id || 0) % 7) * 0.4) continue;
        // 的は門の前に寄せた兵から散らして選ぶ（一人に弾が集まらない。主人公だけを狙い撃ちにしない）
        // 主人公を狙う一人以外は味方の兵を狙う。無作為の選択で全員が主人公へ撃つ抜け道も防ぐ。
        // 11/28 クラウド 上田の持ち主（K652③で敵の鉄砲の散りが細くなり、act bot 3本に2本が段4の門前（40,-30）で大手門の鉄砲に一発28を続けて受けて倒れた）：
        //   本人へ撃つのは塀の内の全部で十二秒に一発まで（味方の兵へは今まで通り撃つ＝門前の怖さと味方の倒れは残す）
        // 11/28 07:40 クラウド 上田の持ち主（K582 act bot が段4の門前（40,-30）で命四割を切った後も十二秒ごとに28を受け、隅櫓の外れ弾（本人から四歩より外の味方を狙った弾）も当たって250秒で倒れた）：
        //   命四割を切ったら本人へ撃つのは二十四秒に一発、外れ弾を避ける輪を四歩→七歩に（怖さは残し、退く間を作る）
        // 12/05 09:05 クラウド 上田の持ち主（act bot --mobile 0857 が段5（荷駄へ戻る下知の後）に門前 (35〜41,-51) から退く途中、232・251・276秒と大手門の鉄砲28を受け、
        //   269秒の櫓の15と合わせて命七割から倒れた＝段4と同じ十二秒・二十四秒の間で、退く本人を撃ち続けた）：段5より後は本人へ撃つ間を十八秒、命四割を切ったら三十六秒に（味方へは今まで通り）
        // 12/05 09:40 クラウド 上田の持ち主（act bot --mobile 0939 が段5に門の南 (44〜40,-58〜-64) を退く途中、317秒に大手門の鉄砲12・322秒に物見櫓の守りの28を五秒の間に受け、
        //   命六割五分から倒れた＝十八秒の間の外で、本人の四歩より外の味方を狙った弾が囲まれた本人に当たった）：段5より後は命に関わらず本人の十二歩内の味方を狙わない（味方へは今まで通り）
        const pEvery = F.step >= 5 ? (pLow ? 36 : 18) : (pLow ? 24 : 12);
        let t = u === aimU && A.time - (F._wallPAt ?? -99) >= pEvery ? P : null;
        if (t === P) F._wallPAt = A.time;
        // 抽選が本人や射程外の兵に偏っても、撃てる相手を見落とさない。
        const first = Math.floor(Math.random() * foes.length);
        for (let k = 0; k < foes.length && !t; k++) { const o = foes[(first + k) % foes.length]; if (o !== P && dist(o.pos, u.pos) < 50 && !(dist(o.pos, P.pos) < (pLow || F.step >= 5 ? 12 : 4)) && !wallLineHits(u.pos, o.pos, P.pos)) t = o; }   // 21:05 同上：命四割より上でも本人の四歩内の味方は狙わない（外れ弾）   // 11/28 11:15 同上（せっかち bot が段5で命二割から南の隅櫓の外れ弾28を背に受けて倒れた・38歩）：七歩→十二歩
        if (!t) continue;
        u.heading = Math.atan2(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
        if (u.type === 'gun') A.fireGun(u, t); else { u._wallShotAt = A.time; A.shoot(u, t); }
      }
    }
  },

  // 大手門の扉：門の近くに出入りする真田がいる時だけ開け、いなければ閉める。本人が門の口に立つ間は閉めない
  // 12/27 ?siege1227=1（kaito「上田城責め楽しみたい」）：門前の槍を退けた後、荷駄の段へ行く前に力攻め（はしご→丸太→虎口）を挟む。旗が無ければ今まで通り段5へ
  // はしごの組・丸太の組の作り（町屋の陰＝門前から家並みで見えない所から出す）
  s27Crew(rt, name, at, list, extra) { const g = allyGroup(rt, { faction: 'tokugawa', name, ...extra, fullStrength: true, fixed: true, anchor: { ...at }, facing: -Math.PI / 2, width: 3, aggro: 6, seekRange: 8, speed: 4.2, order: 'hold', noRout: true, formation: 'column', popOk: true, capKeep: list.reduce((n, x) => n + (x.n || 0), 0) }, list); g.popOk = true;   /* 町屋の陰（門前から家並みで見えない所）から出す。共通の spawn_hide が神川の東の群れ（百m 先）へ移すと、着く前に段が終わる */ g._s27via = at.z < -40 ? [LANE_A, LANE_B, FRONT] : [TOWN_EXIT, { x: FRONT.x + 6, z: FRONT.z + 4 }]; return g; },
  // 1/02 ?k0102lad=0 で前：門前に着いた時、はしごの組を先に町屋の陰で作り門前の外れまで歩かせて控えさせる（段の始めに十五m で担ぎ出す）
  s27LadPre(rt) {
    const F = rt.flags;
    F.s27ladPre = [this.s27Crew(rt, 'はしごの組', { x: LANE_A.x + 3, z: LANE_A.z - 2 }, [uS(1), uA(8)]), this.s27Crew(rt, '南のはしごの組', { x: TOWN_EXIT.x + 6, z: TOWN_EXIT.z + 3 }, [uS(1), uA(8)])];
    F.s27ladPre.forEach((g, i) => {
      const to = i ? { x: FRONT.x + 4, z: FRONT.z + 7 } : { x: FRONT.x + 2, z: FRONT.z - 7 }, route = [...g._s27via, to]; let leg = 0;
      g._s27pre = true; g.fixed = false; g.keepMoveOrder = true; g.order = 'move'; g.dest = { ...route[0] };
      g.onArrive = function adv(q) { if (q.order !== 'move') return; if (++leg < route.length) { q.dest = { ...route[leg] }; q.onArrive = adv; return; } q.dest = null; q.keepMoveOrder = false; q.onArrive = null; q.order = 'hold'; q.anchor = { ...to }; q._s27pre = false; q._s27via = []; };
    });
  },
  s27Next(rt) {
    const F = rt.flags;
    if (!siege1227On()) return this.toStep(rt, 5);
    if (F.s27) return;
    const OBJ = { hashigo: 's27a', mon: 's27b', koguchi: 's27c', masugata: 's27d', ninomon: 's27e', gyakushu: 's27f' };
    for (const g of [F.yari, F.yariB, F.yari2]) this.back(g);   // 門の槍は城へ引く（門前を丸太とはしごの組に空ける。引く間だけ門が開く）
    // 門前の槍との斬り合いで先手（本多・大久保）は数人に減っている。力攻めの手は後続の新手：町屋の陰（小路の入口・東の道）から歩いて来る（見える所に湧かせない）
    const crew = (name, at, list, extra) => this.s27Crew(rt, name, at, list, extra);
    F.s27ram = crew('門破りの組', { x: TOWN_EXIT.x + 3, z: TOWN_EXIT.z }, [uS(2), uA(10)]);
    const pre = (F.s27ladPre || []).filter((g) => live(g));
    F.s27lad = pre.length === 2 ? pre : [crew('はしごの組', { x: LANE_A.x + 3, z: LANE_A.z - 2 }, [uS(1), uA(8)]), crew('南のはしごの組', { x: TOWN_EXIT.x + 6, z: TOWN_EXIT.z + 3 }, [uS(1), uA(8)])];
    if (pre.length === 2) for (const g of pre) if (!g._s27pre) g._s27via = [];   // 門前の外れに着いた組は、そこから真っ直ぐはしごの足元へ（町屋の奥へ戻らない）
    // 12/27 夜 kaito「味方36,840人なのに門前に兵が見えない」：力攻めの後ろに榊原・仙石の新手が竹束の列まで詰め、門が破れたら続いて入り、逆襲で共に退く（町屋の陰から歩いて来る）
    // 1/01 引っかかり：段の移りで味方五組 60 人を一コマで作り、109ms 止まった（箱）。後ろに続く二組 30 人は侍だけその場で作り、足軽は一コマ二人ずつ。
    //   後から出た兵にも makeAssault が開始の時に付ける「味方でない傷の割合 0.22」を付ける。?k0101ued=0 で前（丸太・はしごの組は担ぎ手をすぐ選ぶので分けない）
    const late = K0101UED ? { queue: 'ashi', onFull: (g) => { for (const u of g.units) if (u.alive && !u.isPlayer && !u.name && u.takeNonPlayer == null) u.takeNonPlayer = 0.22; } } : undefined;
    F.s27fol = [crew('榊原康政の手の新手', { x: TOWN_EXIT.x + 9, z: TOWN_EXIT.z - 1 }, [uS(2), uA(9), uG(4)], late), crew('仙石秀久の手の新手', { x: LANE_A.x + 6, z: LANE_A.z - 5 }, [uS(2), uA(9), uG(4)], late)];
    F.s27fol.forEach((g, i) => { const to = { x: GATE.x + 17, z: GATE.z + (i ? -6 : 6) }, route = [...g._s27via, to]; let leg = 0; g.fixed = false; g.keepMoveOrder = true; g.order = 'move'; g.dest = { ...route[0] }; g.onArrive = function adv(q) { if (q.order !== 'move') return; if (++leg < route.length) { q.dest = { ...route[leg] }; q.onArrive = adv; return; } q.order = 'hold'; q.anchor = { ...to }; q.dest = null; q.keepMoveOrder = false; q.onArrive = null; q.seekRange = 14; }; });
    F.s27 = makeAssault(rt, {
      follow: F.s27fol,
      gate: F.gate, gateAt: GATE, out: { x: 1, z: 0 }, wallTeam: 1, team: 0, gateHp: 4000,
      // 12/27 夜 kaito「城攻めが約3分で終わる」「退きを札でなく真田の逆襲で」：一の門→枡形→二の門→二の丸の口→真田の逆襲（山場 6〜8 分）
      gate2: F.gate2 ? { struct: F.gate2, at: NIMON, out: { x: 1, z: 0 }, onOpen: () => F.door2Set(false) } : null, gate2Hp: 2600,
      onBreach: () => { if (F.door2Set) F.door2Set(true); },
      // 埋門からの突き出し（伏兵）：丸太が門を打つ間に、門の南の塀の裾の口から真田の槍が出て、南のはしごの組の横腹を突く（塀の内の陰から出る＝寄せ手から見えない所）
      ladPick: K0102LADC && pre.length === 2 && pre.every((g) => !g._s27pre) ? 24 : 7,   // 1/02 門前の外れに控えたはしごの組は段の始めから担いで歩く（自動の目「はしごが映らない」・?k0102ladc=0 で前）
      umemon: F.s27um ? { door: F.s27um, hpFrac: 0.75, after: K0102UM ? 28 : 50, shut: 45, spawn: () => {   // 1/02 ?k0102um=0 で前：はしごの段の始めから 50 秒 本人の相手が無かった（0528 の足跡 100→195 秒 討 0）→ 28 秒で口を開く
        const g = this.foe(rt, '埋門から突いて出た真田の槍', { x: UMEMON.x - 2.2, z: UMEMON.z }, [uS(4), uA(6)], { width: 2, morale: 100, capKeep: 10, facing: Math.PI / 2 });   // 十人：二列五段の縦隊が塀の内の袋（奥行き 12m）に収まる数
        for (const u of g.units) if (!u.name) u.takeNonPlayer = 0.3;   // 口で寄せ手の槍に囲まれても、外へ押し出すまで保つ（本人の刃はそのまま通る。力攻めの組と同じ今の口）
        // 口は幅 2.2m：二列の縦隊で道（path）をたどって抜ける（有岡の町筋の新手と同じ roadColumn の作法）。抜けたら南のはしごの組へ斬り掛かる
        const to = { x: GATE.x + 3.4, z: GATE.z + LAD_S };
        g.popOk = true; g.formation = 'column'; g.roadColumn = true; g.followColumnRoad = true; g.colW = 2; g.noAI = true; g.speed = 4.2;
        g.order = 'path'; g.path = [[g.anchor.x, g.anchor.z], [UMEMON.x - 1.2, UMEMON.z], [UMEMON.x + 1.6, UMEMON.z], [UMEMON.x + 3.4, UMEMON.z - 1.5], [to.x, to.z]]; g.pathIdx = 0;
        rt.after(17, () => { if (!live(g)) return; g.roadColumn = false; g.followColumnRoad = false; g.path = null; g.noAI = false; g.formation = 'line'; g.order = 'attack'; g.anchor = { ...to }; g.seekRange = 18; g.aggro = 14;
          // 1/02 ?k0102um=0 で前：本人が北のはしごの足元に居る時は、突いて出た槍をそのはしごの組の横腹へ回す（南だけを突くと本人の 35m 外で斬り合い、本人の相手にならない）
          const me = rt.player?.u?.pos;
          if (K0102UM && me && me.z < GATE.z && Math.abs(me.x - GATE.x) < 30) { g.anchor = { x: GATE.x + 3.4, z: GATE.z - 17.5 }; g.seekRange = 22; }
        });
        F.s27sally = g; return g;
      } } : null,
      masugataAt: { x: INNER_MOUTH.x, z: INNER_MOUTH.z + 4 }, fallback: { x: GATE.x + 15, z: GATE.z },
      hashigoMax: 95, monMax: 85, masugataMax: 90, ninomonMax: 90, koguchiMax: 85, counterMax: 70, counterMin: 45, innerKills: 5,
      refill: (st) => crew('徳川の新手', st === 'ninomon' || st === 'mon' ? { x: LANE_A.x + 5, z: LANE_A.z - 4 } : { x: TOWN_EXIT.x + 7, z: TOWN_EXIT.z + 1 }, [uS(3), uA(16), uG(4)]),
      texts: { gyakushu: ['真田の逆襲だ。門の外へ切り抜けよ', 'The Sanada strike back. Fight your way out of the gate'] },
      spawnInner2: () => {
        const g = this.foe(rt, '二の門の内を固める真田の槍', { x: INNER_S.x - 1, z: INNER_S.z - 2 }, [uS(4), uA(12), uG(2)], { hold: true, width: 6, morale: 100, capKeep: 18, facing: Math.PI / 2 });
        g.seekRange = 22; g.aggro = 14; g.popOk = true;
        // 二の丸に控える信繁の手（7,-22）は、目の前で斬り合いが始まるのに立ったままにしない（kaito の目「場違い」）：二の門が破れたら持ち場で槍を合わせる。力攻めが済んだら元の控えへ戻す
        const nb = F.nobushige;
        if (live(nb) && nb.stay) { F.s27nb = true; nb.stay = false; nb.noAI = false; nb.order = 'hold'; nb.anchor = { x: C.x + 17, z: C.z + 8 }; nb.seekRange = 12; nb.aggro = 10; rt.after(2.5, () => { if (live(nb) && s27Act(F)) rt.say(NOBU, '二の門の内は通さぬ。槍を揃えよ！', 2.8); }); }
        return g;
      },
      // 真田の逆襲：本丸の口（西の土塀の陰＝寄せ手から見えない所）から新手が二手で突いて出て、寄せ手を門の外へ押し出す
      spawnCounter: () => {
        const mk = (name, at, list) => { const D = rt.def, off0 = D.k1228Off; if (K0103CTR) D.k1228Off = true; let g; try { g = this.foe(rt, name, at, list, { width: 5, morale: 100, capKeep: list.reduce((n, x) => n + (x.n || 0), 0), facing: Math.PI / 2, ...(K0103CTR2 ? { spawnOK: ctrSpawnOK } : {}) }); } finally { D.k1228Off = off0; } g.popOk = true; g.order = 'attack'; g.anchor = { ...GATE_EXIT }; g.seekRange = 40; g.aggro = 30; g.speed = 4.4; return g; };
        F.s27ctr = [mk('本丸から突いて出た真田の槍', { x: INNER_N.x - 2, z: INNER_N.z + 2 }, [uS(5), uA(13)]), mk('真田信繁の手の侍', { x: C.x + 3, z: C.z + 10 }, [uS(8), uA(6)])];
        return F.s27ctr[0];
      },
      ladderAt: [{ x: GATE.x, z: GATE.z - LAD_N }, { x: GATE.x, z: GATE.z + LAD_S }],
      crews: { ram: F.s27ram, ladders: F.s27lad }, reserve: [F.honda, F.okubo, F.makino], crewVia: (g) => g._s27via,
      inner: { x: INNER_MOUTH.x, z: INNER_MOUTH.z + 2 }, inside: insideCastle,
      voices: { ally: '徳川の足軽', lord: '榊原康政', foe: '真田昌幸', counterLine: '今ぞ。打って出よ。寄せ手を門の外へ追い落とせ！', umemonWarn: '横から真田じゃ！　埋門から出て来たぞ！' },
      spawnInner: () => {
        const g = this.foe(rt, '虎口を固める真田の槍', { x: INNER_MOUTH.x - 2, z: INNER_MOUTH.z + 3 }, [uS(3), uA(12), uG(3)], { hold: true, width: 6, morale: 100, capKeep: 18, facing: Math.PI / 2 });
        g.seekRange = 22; g.aggro = 14; g.popOk = true;
        return g;
      },
      onStage: (st, prev, by) => {
        if (prev === 'idle') rt.objRemove('s4');
        if (OBJ[prev]) { if (by && prev !== 'masugata' && prev !== 'ninomon' && prev !== 'koguchi') rt.objDone(OBJ[prev]); else rt.objRemove(OBJ[prev]); }   // 達成の印は はしご・門・逆襲 の三つだけ（K1497：印を頻りに出さない）
        if (OBJ[st]) rt.obj(OBJ[st], F.s27 ? F.s27.text() : STEP_TEXT[4], 'main');
        F.stepT = rt.t;
        if (st === 'done') { sfx('horagai', 0.7); rt.say('秀忠の使番', '後ろの荷駄が襲われた！　真田の伏兵じゃ！', 3); rt.after(40, () => { for (const g of F.s27ctr || []) this.back(g); });
          const nb = F.nobushige; if (F.s27nb && live(nb) && !F.nbOut) { const home = { x: C.x + 17, z: C.z + 8 }; nb.seekRange = 3; nb.aggro = 3; nb.order = 'move'; nb.dest = { ...home }; nb.keepMoveOrder = true; nb.onArrive = (q) => { q.onArrive = null; q.dest = null; q.keepMoveOrder = false; q.order = 'hold'; q.anchor = { ...home }; if (!F.nbOut) { q.stay = true; q.noAI = true; } }; } }   // 逆襲の手は寄せ手を押し出したら城へ引く
      },
    });
    F.s27.start();
  },
  gateTick(rt, dt) {
    const F = rt.flags, P = rt.player?.u;
    if (!F.gate) return;
    if (F.s27?.breached) { F.gate.alive = !F.s27.breached; F.gateT = 0.3; }   // ?siege1227=1：打ち破られた門は閉まらない
    else if ((F.gateT = (F.gateT || 0) - dt) <= 0) {
      F.gateT = 0.3;
      // 段の間ずっと開けず、真田の出入りの時だけ開ける。
      let need = false;
      for (const g of F.foes) {
        if (g.order === 'hold' && !g.dest) continue;
        if (g.order !== 'retreat' && g.order !== 'move' && rt.t - (g._bornT ?? rt.t) > 12) continue;
        for (const u of g.units) if (u.alive && !u.gone && Math.abs(u.pos.x - GATE.x) < 14 && Math.abs(u.pos.z - GATE.z) < 12) { need = true; break; }
        if (need) break;
      }
      // 真田の出入りが済んでも、門を通る兵を扉で閉じ込めない。
      const inMouth = (P && Math.abs(P.pos.x - GATE.x) < 2.5 && Math.abs(P.pos.z - GATE.z) < 4.5) || rt.army.units.some((u) => u.alive && !u.gone && Math.abs(u.pos.x - GATE.x) < 2.5 && Math.abs(u.pos.z - GATE.z) < 4.5);
      // 本人が先に城外へ戻っても、城内に残った味方を閉じ込めない。西の土塀より外は城内に数えない。
      const inside = (P && P.pos.x > C.x - 30 && P.pos.x < GATE.x - 1 && Math.abs(P.pos.z - GATE.z) < 30) || rt.army.units.some((u) => u.team === 0 && u.alive && !u.gone && u.pos.x > C.x - 30 && u.pos.x < GATE.x - 1 && Math.abs(u.pos.z - GATE.z) < 30);
      // 真田の出撃・退却と、門を通る者の退路を優先する（critic60 11/7：誘い込み中は門を開く）。
      // 寄せ手の接近だけで閉めると、出撃する真田を止め、門の口の本人や味方を扉で挟んでしまう。
      F.gate.alive = s27Act(F) ? !need : !(need || inMouth || inside);   // ?siege1227=1 の力攻めの間は、真田の出入りの時だけ開く（寄せ手は丸太で破るか、塀を越えて内から開ける）
    }
    const want = F.gate.alive ? 0 : 1.25;
    if (F.doorA !== want) {
      F.doorA += Math.sign(want - F.doorA) * Math.min(Math.abs(want - F.doorA), dt * 1.4);
      F.door.userData.leaves.forEach((pv, i) => { pv.rotation.y = (i ? -1 : 1) * F.doorA; });
      for (const c of F.door.children) if (!F.door.userData.leaves.includes(c)) c.visible = F.doorA < 0.05;   // 閂は閉じた時だけ
    }
  },

  onKill(rt, v) {
    const F = rt.flags;
    if (v.team === 1) F.ek++; else F.ak++;
    KIT.carrion(rt, v);
  },
  onRout(rt, g) {
    if (K0103CTR && rt.flags.s27ctr?.includes(g)) {
      // 兵ごとに居る所から本丸の庭までの退き道（門の外の者は門をくぐって戻る）。行き先の配列は崩れた時に一度だけ作る
      const pOut = [CTR_OUT, CTR_IN, CTR_HOME], pIn = [CTR_IN, CTR_HOME], pHome = [CTR_HOME];
      for (const u of g.units) if (u.alive) { u.fleePath = u.pos.x > GATE.x - 1 ? pOut : u.pos.x > CTR_IN[0] ? pIn : pHome; u.fleePathIdx = 0; }
    }
    if (g.team === 1 && g.name && !rt.flags.ending) rt.say('足軽', `${g.name}が退いていく！`, 2.5);
  },

  // bot：近い敵を突き、いなければ段の行き先へ
  // bot の足跡に足す（⑦で止まる訳を見る・playbot.js の跡）
  botDbg(b) { const F = b.flags, P = b.player; return `${F.ending ? 'E' : ''}${F.holdPlayer ? 'H' : ''}${P.mounted ? 'M' : ''}${b.botRest ? 'R' : ''}p${Math.round(PIN.x)},${Math.round(PIN.z)}b${F._bs && b.t < F._bs.until ? 1 : 0}${F._dbgE || ''}`; },
  botBrain(b, inp, { goTo, patientStrike }) {
    const p = b.player, u = p.u, F = b.flags;
    if (F.holdPlayer || !F.step || F.ending) return;
    // 12/26 00:15 UTC クラウド 上田の持ち主（act --mobile 2354 の足跡：続きの段⑥で気力が二割を切って立った b_depth の息継ぎ（dpBack）が、続きの段が閉じた後は
    //   解く口（depthBot0）が回らず、逆寄せの二百五十秒ずっと「退」のまま・気力94 でも性格の踏み込みが止まり逆寄せの本人の討0）：続きの段の外で気力が五割半を越えれば解く（bot だけ・?k1226k05b=0 で前）
    if (K1226K05B && F.dpBack && !(F.dp && F.dp.on) && p.sta > p.maxSta * 0.55 && !(u.hp < u.maxHp * 0.5 && p.treatmentLeft > 0 && !p.bandaged)) F.dpBack = false;
    // 寄れない敵（稲架・町屋・味方の列の向こう）を八秒追って近づけない時は、その敵を二十秒は相手にしない
    const IG = F._ign || (F._ign = new Map());
    // 段ごとに相手にする所を絞る：③は囲みの中で斬り合わず田へ戻る、⑤は荷駄の周りだけ（追わない）、⑥は岸だけ、⑦は相手にしない
    const zone = (o) => (F.step === 3 ? dist(o.pos, u.pos) < 3.5 : F.step === 5 ? dist(o.pos, NIDA) < 20 : F.step === 6 ? dist(o.pos, FORD_W) < 20 : F.step === 4 ? s27Act(F) || o.pos.x > GATE.x + 5 : true);
    // 倒れた者・負傷離脱・敗走の下知が出た隊は追わず、次の持ち場へ進む。
    const ok = (o) => !o.fleeing && !o.downed && !o.dying && !o.woundOut && !o.rearWound && !o.evacuatedWound && !o.group?.routed && !o.invuln && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 3 && zone(o) && !((IG.get(o) || 0) > b.t) && (F.step !== 6 || localClear(b.army, u.pos, o.pos));
    // 門内からは折れ道を戻る案内を優先し、小路への直進や敵への寄り道で土塀に当てない。
    const exitCastle = F.step >= 3 && !s27Act(F) && insideCastle(u.pos);
    const lane = F.step === 4 && !exitCastle && (!F.atFront || (!F.throughTown && u.pos.x > LANE_B.x && u.pos.z < LANE_B.z));
    const pin = this.missionPin(b);
    // 11/18 07:55 クラウド 上田の持ち主：①の刈田では、三十歩先の小路の口で始まった斬り合いへ人は走る（九歩では田の持ち場に立ったまま段1・段2で討ち取り0だった）
    // 11/19 03:10 クラウド 上田の持ち主（POSLOG：段4で門の槍が出た後も、小路の出口の東（x>46・z<-34）に居る間は小路の案内だけを歩き、
    //   目の前へ来た槍を相手にせず通り過ぎた＝段4の本人の討ち取り0〜1。人は目の前の槍と斬り合う）：槍が出た後は、小路の上でも九歩内の敵と斬り合う
    const laneOnly = lane && !(F.step === 4 && F.atFront);
    const routeOnly = pin?.route && !(F.step === 4 && F.atFront && !exitCastle);
    const e = exitCastle || laneOnly || routeOnly || F.step === LAST ? null : b.army.nearestEnemy(u, F.step === 1 ? 32 : 9, ok);
    F._dbgE = e ? 'e' : '';
    if (e) {
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      const C = F._chase;
      if (!C || C.e !== e) F._chase = { e, t: b.t, d };
      else if (d < C.d - 0.8) { C.d = d; C.t = b.t; }
      else if (d > 2.6 && b.t - C.t > 8) { IG.set(e, b.t + 20); F._chase = null; }
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (d > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2.2); else inp.k.delete('KeyW');
      patientStrike(p, inp, e, d, true);
      return;
    }
    inp.guardHold = false;
    let t = pin || MARCH;
    // ②の追撃は畦の道筋に沿う（田の稲架に当たらない）
    if (F.step === 2) { const i = Math.min(LURE.length - 1, Math.max(0, (F.lureI || 0) - 1)); if (dist(u.pos, LURE[i]) > 6 && u.pos.z > LURE[i].z + 4) t = LURE[i]; }
    // ③は来た道を田へ戻る
    if (F.step === 3 && u.pos.z < LURE[1].z - 4) { const i = u.pos.z < LURE[2].z - 3 ? 2 : 1; t = LURE[i]; }
    // ④の小路は画面と同じ missionPin の経路を歩く。
    // 何かに当たって四秒動けない時は、行き先と直角に三秒よける
    const B = F._bs || (F._bs = { x: u.pos.x, z: u.pos.z, t: b.t, until: 0, sgn: 1 });
    if (b.t > B.until) {
      if (Math.hypot(u.pos.x - B.x, u.pos.z - B.z) > 1.2) { B.x = u.pos.x; B.z = u.pos.z; B.t = b.t; }
      else if (b.t - B.t > 4 && dist(u.pos, t) > 4) { B.until = b.t + 3; B.sgn = -B.sgn; B.t = b.t + 3; }
    }
    if (b.t < B.until) {
      const L = Math.max(1, dist(u.pos, t)), ax = (t.x - u.pos.x) / L, az = (t.z - u.pos.z) / L;
      t = { x: u.pos.x + (-az * B.sgn - ax * 0.4) * 6, z: u.pos.z + (ax * B.sgn - az * 0.4) * 6 };
    }
    // 東岸は x=129 まで渡って初めて次の案内に変わる。手前で歩みを止めない。
    const reach = F.step === 7 && !F.crossedRiver && t === pin && !pin.route ? 0.7 : 2.5;
    if (dist(u.pos, t) > reach) goTo(p, inp, t.x, t.z, reach); else inp.k.delete('KeyW');
  },
};

// 両軍の総勢：秀忠軍およそ三万八千、上田城の真田勢は二千五百ほど（諸説）
k05_ueda.force = (rt) => {
  const F = rt.flags;
  // 押し返されたのは徳川の先手（critic60：小競り合いで真田が八百も減った）。徳川の討たれは重く、真田の減りは軽く数える
  return { a: Math.max(0, Math.round(38000 - (F.ak || 0) * 40)), a0: 38000, b: Math.max(0, 2500 - (F.ek || 0) * 2), b0: 2500 };
};
k05_ueda.canSkip = (rt) => (!rt.flags.step && rt.t > 3 ? '下知まで待つ' : '');
k05_ueda.skip = (rt) => { for (const tm of rt.timers) tm.t = Math.min(tm.t, 0.2); };
k05_ueda.history = '慶長五年（1600）、会津征伐から引き返した徳川秀忠は、三万八千の軍を率いて中山道を西へ進んだ。信濃の上田城には、豊臣方（西軍）に付いた真田昌幸と次男・信繁がおよそ二千五百で籠った。長男の信之は徳川方で、真田家は父・弟と長男に分かれた。\n秀忠は降伏を勧めたが昌幸は返事を引き延ばして時を稼いだ。九月五日、信之が戸石城に向かうと、信繁は兄と戦うのを避けて上田城へ退いた。翌六日ごろ、秀忠は牧野康成らに城下の稲を刈らせ、城から出た真田の兵と小競り合いになった。本多忠政・大久保忠隣の手が追って大手門に迫ったが、城の鉄砲と伏兵に押し返され、秀忠は兵を引かせた。\n上田城は落ちず、家康から急ぎ美濃へ上れとの使者を受けた秀忠は西へ急いだが、九月十五日の関ヶ原の決戦に間に合わなかった。戦いの細部（伏兵・神川の堰を切った話など）は軍記物の伝えで、小競り合いだったとする見方もある。\nこの遊びでは、家康の急使が城攻めの最中に着いた事にしている（実際に秀忠のもとへ着いたのは九月八日ごろ）。';
k05_ueda.bushou = [{ name: '真田信繁', g: /信繁/ }];
// 12/13 00 UTC クラウド 上田の持ち主（重さ・全アカウント最優先）：_f19_hikkakari ADDLOG（描かず・iPhone 横の見なし）で 200.1秒に、布陣の埋めの「仙石秀久の控え」の将 仙石秀久（馬）の作りが 26ms（そのコマ 45ms）。
//   読み込みの間の prewarmSteps（12/12 07 UTC）は形を作って捨てるだけで、携帯の形の置き場（32MB）から戦の途中で追い出されていた。共通の def.namedLater の口（army_reserve.js warmNamedLater）で
//   同じ姿を支度で作って取り置く（名のある将が四人までの戦は作り置きを持つ）。姿・数・強さ・出る刻は同じ。?apx の k05nl0 で前
if (!globalThis.__apx?.k05nl0) k05_ueda.namedLater = [{ type: 'busho', team: 0, faction: 'tokugawa', o: { name: '仙石秀久', flag: 'eiraku', horse: true } }];

// 11/28 22:00 クラウド 上田の持ち主（歴史好き --mobile が段4の門前 (40,-30) で 212・220・223秒と三秒ごとに塀の内の28を受けて倒れた。
//   本人へは十二秒に一発の決まりなのに、本人の後ろの味方を狙った弾の筋に本人が立っていた）：射手から味方への筋の二歩半の内に本人が立つ時、その味方は狙わない
// 12/05 04:00 クラウド 上田の持ち主（act bot --mobile 0351 が段4の門前で、206秒の本人への一発の六秒後、212秒に大手門の鉄砲28を背へ二十二歩で受けて倒れた＝
//   本人の手前の味方を狙って外れた弾が、その先に立つ本人に当たった。筋は的の一割先までしか見ていなかった）：外れ弾は的の先へも飛ぶので、的の倍の遠さまで見る
function wallLineHits(a, b, p) {
  const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1;
  const k = ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2;
  if (k <= 0 || k >= 2) return false;
  const ex = a.x + dx * k - p.x, ez = a.z + dz * k - p.z;
  return ex * ex + ez * ez < 6.25;
}
// 12/05 08:40 クラウド 上田の持ち主（K659）：段1〜4の行軍の列は、上限を越える間だけ本人から25m 外でカメラの後ろか50m 外の者を外して十二人まで（塀の的を分ける列は残す）
// 12/12 11:20 UTC クラウド 上田の持ち主（描かずの足跡：段1の27秒に門から出た「打って出た真田の小隊」17人のうち14人が、生まれた次のコマで
//   上限の片付け（takatoMemCap・生まれた時は hold）に外され、段2の伏兵・段4の門の槍も同じ＝act bot 4本とも段1の本人の討ち取り0・一戦で討5〜11）：
//   本人が斬り合う真田の組（foe で出した組＝_bornT）は外さず、上限は待つ組から空ける（?apx k05capfoe で前）
const K05_CAP_SKIP = (g) => /秀忠|榊原/.test(g.name || '') || (g._bornT != null && !(typeof window !== 'undefined' && window.__apx?.k05capfoe));
function k05MarchTrim(rt, F, cap) {
  const mg = F.marchG;
  if (!isTouch || !cap || !mg || F._mgOff || (F.step || 0) < 1 || (F.step || 0) > 4) return;
  let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') n++;
  const us = (mg.units || []).filter((u) => u.alive && !u.gone && !u.name && !u.stdHeld && !u.isStandard);
  const p = rt.player?.u?.pos, cam = rt.camera?.position, fw = cam && rt.camera.getWorldDirection ? rt.camera.getWorldDirection(_k05Fw) : null;
  if (p) for (let k = us.length - 1, m = us.length; k >= 0 && n > cap && m > 12; k--) {
    const u = us[k], d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
    const back = fw && ((u.pos.x - cam.x) * fw.x + (u.pos.z - cam.z) * fw.z) < 0;
    if (d > 50 || (d > 25 && back)) { try { rt.army.despawn(u); n--; m--; } catch (e) { /* そのまま */ } }
  }
}
// 12/05 09:10 クラウド 上田の持ち主（K659 の残り：段1の始めの五秒だけ山 259＝打って出る小隊（十七・十五人）が生まれてから外しが一〜三秒遅れて追いつく）：
//   携帯は、小隊を門から出す直前に、生まれる数だけ先に空ける（行軍の列と見えない所の待つ組を、上限−生まれる数まで。外す決まりは同じ）
function k05Room(rt, need) {
  const cap = realCapOf(rt.def);
  if (!isTouch || !cap) return;
  k05MarchTrim(rt, rt.flags, cap - need);
  rt.flags._tkCapT = 0;
  try { takatoMemCap(rt, 0, { cap: cap - need, every: 1, loFar: 95, skip: K05_CAP_SKIP }); } catch (e) { /* そのまま */ }
}
// 本人へ真田の一組だけ向ける（岡山口の huntPlayer の写し。間合い二十四歩・城の内の組は除く）
function huntPlayer(rt, F, dt) {
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  const P = rt.player?.u;
  const on = P?.alive && P.hp >= P.maxHp * 0.65;
  const ok = (g) => {
    if (!on || g.routed || g.order !== 'attack' || g.team === P.team || g.stay || g.noAI || !live(g) || g.units.some((u) => u.alive && u.type === 'busho')) return false;
    const c = g.center();
    return !insideCastle(c) && dist(c, P.pos) < 32;   // 11/18 08:20 クラウド 上田の持ち主：二十四歩では向けた組が来る前に味方に討たれ「18人を無傷で」が残った
  };
  let cur = F._hunter;
  if (cur && (cur.focus !== P || !ok(cur))) {
    if (cur.focus === P) { cur.focus = null; for (const u of cur.units) if (u.target === P) { u.target = null; u.aiT = 0; } }
    cur = F._hunter = null;
  }
  if (cur || !on) return;
  for (const g of F.foes || []) if (!g.focus && ok(g)) { g.focus = P; F._hunter = g; return; }
}
const st = (n) => (rt) => (rt.flags.step ?? 0) >= n;
STAGES[ID] = STEP_TEXT.slice(1).map((t, i) => (i ? [t, st(i + 1)] : [t]));
// 右上の七つ（goals5.js の def.goals5）：刻限の時計を付けない
k05_ueda.goals5 = () => STEP_TEXT.slice(1).map((text, i) => {
  const kill = [1, 0, 0, 1, 1, 0, 0][i];
  return { kind: 'stage', k: i, text, sec: 0, check: (rt) => (rt.flags.step ?? 0) > i + 1 || !!rt.flags.won, ...(kill ? { count: (rt) => (rt.flags.step === i + 1 ? KILLS[ID](rt) : null) } : {}) };
});
// 12/27 ?siege1227=1：右上は城攻めから（大手門へ寄せる→はしご→丸太→虎口→荷駄→神川→中山道）。旗が無ければ上の七つのまま
{ const base = k05_ueda.goals5, ORD = ['idle', 'hashigo', 'mon', 'masugata', 'ninomon', 'koguchi', 'gyakushu', 'done'], MID = ['hashigo', 'mon', 'ninomon', 'koguchi', 'gyakushu'];
  k05_ueda.goals5 = (rt0) => {
    if (!siege1227On()) return base(rt0);
    const past = (rt, id) => (rt.flags.step ?? 0) > 4 || !!rt.flags.won || (!!rt.flags.s27 && ORD.indexOf(rt.flags.s27.stage) > ORD.indexOf(id));
    return [
      { kind: 'stage', k: 0, text: STEP_TEXT[4], sec: 0, check: (rt) => past(rt, 'idle'), count: (rt) => (rt.flags.step === 4 && !rt.flags.s27 ? KILLS[ID](rt) : null) },
      ...MID.map((id, i) => ({ kind: 'stage', k: i + 1, text: id === 'gyakushu' ? (isEn() ? 'The Sanada strike back. Fight your way out of the gate' : '真田の逆襲だ。門の外へ切り抜けよ') : assaultText(id), sec: 0, check: (rt) => past(rt, id) })),
      ...[5, 6, 7].map((n, i) => ({ kind: 'stage', k: i + 1 + MID.length, text: STEP_TEXT[n], sec: 0, check: (rt) => (rt.flags.step ?? 0) > n || !!rt.flags.won, ...(n === 5 ? { count: (rt) => (rt.flags.step === 5 ? KILLS[ID](rt) : null) } : {}) })),
    ];
  }; }
// 倒す数：段が進む判定と同じ数え方
// 段1の小隊は二度に分けて出る。二の手がまだ門を出ていない間は、その数を残りに入れる
function w1Left(F) { return aliveN(F.sortie) + (F.sortieB ? aliveN(F.sortieB) : (F.w1N - F.w1A)); }
KILLS[ID] = (rt) => {
  const F = rt.flags;
  if (F.ending) return null;
  if (F.step === 1) return cut(F.w1N, w1Left(F), F.w1N - Math.round(F.w1N * 0.3));
  if (F.step === 4) return F.yari ? cut(F.w4N, yariLeft(F), F.w4N - Math.round(F.w4N * 0.3)) : null;
  if (F.step === 5) return F.raid ? cut(F.w5N, aliveN(F.raid) + (F.raidB ? aliveN(F.raidB) : (F.w5N - F.w5A)), F.w5N - Math.round(F.w5N * 0.4)) : null;
  return null;
};


// 11/21 クラウド 上田の持ち主（K564 パソコンの重さ）：パソコンは布陣の表の徳川の塊（一塊四十五人・二千二百余り）を全部本物の兵で立て、
//   刈田の段で本人の六十m 内に九百余り・一コマ 115〜200ms（描かず）だった。携帯は idle_far.js が休ませるが、パソコンは休ませていなかった。
//   表が立てた塊（g._fjR）のうち、持ち場で待つだけ（hold・止まっている）・五十m 内に敵がいない組の、本人から四十m より遠い名の無い徒歩の兵だけ、
//   0.5 秒ごとに計算を休ませる（units.js の idleSkip）。パソコンは遠景の束で描かないので、体は場に残したまま（立つ姿のまま止まる）。
//   兵の数は減らさない。敵が寄る・本人が近づく・組が動けば 0.5 秒で起こす。?nopark で切る（前後の比べ用）
function parkPcBlocks(rt) {
  if (MEM_TIGHT) return;
  const F = rt.flags; if ((F._ppT || 0) > rt.t) return;
  F._ppT = rt.t + 0.5;
  if (typeof location !== 'undefined' && /[?&]nopark\b/.test(location.search)) return;
  const me = rt.player?.u, A = rt.army; if (!me || !A) return;
  const P = me.pos, off = rt.over || F.ending || !me.alive;
  for (const g of A.groups) {
    if (!g._fjR || !g.units?.length) continue;
    let idle = !off && !g.isPlayerSquad && !g.routed && (g.order === 'hold' || g.order === 'yari') && !g.marching && (g.anchorSpeed || 0) < 0.1;
    if (idle && A.foeNear(g, 50)) idle = false;
    for (const u of g.units) {
      if (u.idleSkip && !u._ppk) continue;   // ほかの手が休ませた兵はその手に任せる
      const on = idle && u.alive && !u.gone && !u.isPlayer && !u.name && u.type !== 'busho' && !u.mounted && !u.stdHeld && !u.isStandard && !u.atk && !u.fleeing &&
        !u.target && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 40;
      if (!!u._ppk === on) continue;
      u._ppk = on; u.idleSkip = on;
    }
  }
}

export { k05_ueda };
export default k05_ueda;
// K652②（11/25 Sanae）：勝った後の史実の続きの段。tokugawa_more.js
import { moreSteps, MORE } from './tokugawa_more.js';
// 12/23 23:30 UTC クラウド 上田の持ち主（act --mobile 2314〔失〕「持ち場の務めを果たせず」段3 fight 117秒 討0 場0：本人は神川の東岸 (160,40) の持ち場に立ち、
//   「林の伏兵」「林の鉄砲組」は西岸の町屋 (60〜72,19〜22) に湧いて神川を越えられず百秒来なかった。2317 も続きの段の組が西岸の 38〜88m に湧いた）：
//   続きの段の出所は、本人と同じ岸・本人から歩ける所・間に水と塀を挟まない所（本人の二十四〜四十m）を向きを回して探す（段の数・敵の数・強さは同じ・?k1223k05f=0 で前）
const K1223K05F = !/[?&]k1223k05f=0\b/.test(globalThis.location?.search || '');
const k05MoreFrom = (rt, p, dir, unseen = false) => {
  let seen = null;
  const q0 = { x: p.x + Math.sin(dir) * 40, z: p.z + Math.cos(dir) * 40 };
  if (!rt.world) return q0;
  const P = rt.player?.u?.pos || p, half = (rt.world.half || 1e9) - 10;
  const wd = rt.world.waterDepthAt?.bind(rt.world), wk = (x, z) => rt.world.walkable?.(x, z) !== false && !(wd && wd(x, z) > 0.3);
  const wb = rt.army?.wallBetween?.bind(rt.army), east = P.x > FORD.x;
  for (const r of [40, 32, 24]) for (const da of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.8, -1.8, 2.6, -2.6, Math.PI]) {
    const q = { x: P.x + Math.sin(dir + da) * r, z: P.z + Math.cos(dir + da) * r };
    if (Math.abs(q.x) > half || Math.abs(q.z) > half || (q.x > FORD.x) !== east || !wk(q.x, q.z)) continue;
    let ok = true;
    for (let j = 1; j < 10 && ok; j++) if (!wk(q.x + (P.x - q.x) * j / 10, q.z + (P.z - q.z) * j / 10)) ok = false;
    if (!ok) continue;
    try { if (wb && wb(P, -1, q)) continue; } catch (e) { continue; }
    if (unseen && rt.camera && seenSpot(rt, q.x, q.z)) { seen ||= q; continue; }
    return q;
  }
  return seen || (unseen ? null : q0);
};
// 2323 の足跡：出所を本人の近くにしても、共通の K712（本人の六十m 内の寄せは百二十m 先から歩かせる）が西岸の (-45,10) へ移した。
//   本人が東岸に居る時は、寄せの組む所（foeBorn）も東岸の本人の二十四〜四十m・なるべく画面の外にする（西岸に居る時は前のまま）
// 12/24 07:50 UTC クラウド 上田の持ち主（act --mobile 0611：本人が西岸に居た回、続きの段の町屋の伏兵・林の伏兵・林の鉄砲組が共通の K712 で
//   西岸の (-48,10)〜(38,9)・本人の百二十〜二百十m に組まれ、百秒近く寄らず討0）：西岸に居る時も、出所が本人と同じ岸の七十m 内でなければ
//   本人の二十四〜四十m・画面の外に組む（段の数・敵の数・強さは同じ・?k1224k05w=0 で前）
const K1224K05W = !/[?&]k1224k05w=0\b/.test(globalThis.location?.search || '');
const k05MoreBorn = (rt, f) => {
  const P = rt.player?.u?.pos;
  if (!P) return null;
  const east = P.x > FORD.x + 6;
  if (!east && !K1224K05W) return null;
  if (f && (f.x > FORD.x + 6) === east && Math.hypot(f.x - P.x, f.z - P.z) < 70) return null;
  return k05MoreFrom(rt, P, f ? Math.atan2(f.x - P.x, f.z - P.z) : 0, true);
};
// 12/24 07:40 UTC クラウド 上田の持ち主（act bot --mobile 0605：続きの段「神川の伏兵」の川際の伏兵が hunt 無し＝構えたまま西岸の (-48,10)・本人の百八十九m に立ち七十秒来ず、
//   366〜506秒の百四十秒 本人の討0。0722 も段5・段6 の討0）→ 川際の伏兵も本人へ寄せる hunt（数・強さ・向きは同じ）。共通の tokugawa_more2.js は変えずこの戦の中だけで足す・?k1224k05h=0 で前
if (!/[?&]k1224k05h=0\b/.test(globalThis.location?.search || '')) for (const r of MORE.k05_ueda?.rows || []) for (const f of r.fight?.foes || []) if (f.name === '川際の伏兵') f.hunt = true;
// 12/26 17:30 UTC クラウド 上田の持ち主（K1497・act --mobile 描かず 1708・1708-2 の足跡：続きの段「神川の伏兵」で、上限六人に削られた川際の伏兵は鉄砲ばかりが本人の三十〜六十m から撃ち、
//   草むらの槍組は三人減って背を向け、段の四十〜五十秒 本人の討0）：河田の竹藪の段と同じく、先の組が尽きた時か十五秒目に、草むらの奥から槍の侍組九人（侍三・足軽六）が本人へ寄せる
//   （hunt・上限の外は続きの段の組と同じ六人まで・刻限と先の組は同じ・?k1226k05s=0 で前）
if (!/[?&]k1226k05s=0\b/.test(globalThis.location?.search || '')) for (const r of MORE.k05_ueda?.rows || []) if (r.fight?.foes?.some((f) => f.name === '川際の伏兵') && !(r.fight.later || []).length) r.fight.later = [{ t: 15, say: ['真田の侍', '草むらの奥の槍、今ぞ突き掛かれ！'], whenClear: true, foes: [{ name: '草むらの奥の侍組', list: [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 6 }], dir: 0.1, hunt: true }] }];
const K1224K05C = !/[?&]k1224k05c=0\b/.test(globalThis.location?.search || '');
const K05_MORE_NAMES = new Set();
for (const r of MORE.k05_ueda?.rows || []) for (const f of [...(r.fight?.foes || []), ...(r.fight?.later || []).flatMap((l) => l.foes || [])]) K05_MORE_NAMES.add(f.name);
// 12/24 08:50 UTC クラウド 上田の持ち主（act --mobile 0817：続きの段の組が表の数でなく三・二・二・二人しか立たず＝本物の兵の上限 K1270 に削られ、八十秒で締まり本人の討1）
//   → 続きの段の組は六人まで上限で削らない（数と強さは表のまま・?k1224k05k=0 で前）。十二人の案（枝 claude/k05-morecap-0920-1224）は重さの関所で描く回数 266（旧 211）✕ だったので六人に
if (!/[?&]k1224k05k=0\b/.test(globalThis.location?.search || '')) for (const r of MORE.k05_ueda?.rows || []) for (const f of [...(r.fight?.foes || []), ...(r.fight?.later || []).flatMap((l) => l.foes || [])]) f.capKeep = 6;
// 12/28 08:20 UTC クラウド 上田の持ち主（12/27 14:05 の枝 k05-1227b を移した）：続きの『神川の岸の追手』『草むらの伏兵』が本人の討0 のまま済む→
//   岩石城・太田・設楽原と同じ共通の印（本人でない刃は二割五分・nearKill・刻切れを五十五秒まで・討0 の刻切れは〔済〕無し・quietWin）。
//   共通の tokugawa_more.js の表に書くと重さの関所が八戦を測って百分を超えるので、上田の側で MORE.k05_ueda に足す（?k1227k05mr=0 で前）
if (MORE.k05_ueda && !/[?&]k1227k05mr=0(&|$)/.test(globalThis.location?.search || '')) Object.assign(MORE.k05_ueda, { takeNonPlayer: 0.25, nearKill: true, killFirst: 55, timeoutNoMark: true, quietWin: true });
moreSteps(k05_ueda, K1223K05F ? { ...MORE.k05_ueda, fromAt: k05MoreFrom, foeBorn: k05MoreBorn } : MORE.k05_ueda);
// 西上中の追手は東岸の隊列へ寄せる。遠すぎると移動中に味方に討たれ、本人に届かないまま次の追手を待つ。
// 戦場を広げた後も東岸の固定位置へ寄せると、本人が岸から離れた回に新手が遠くで止まる。
// 行軍を終えた本人の近くの北側から現れ、実際に迎え撃てるようにする。
const k05WavePlace0 = (rt, p) => ({ x: p.x, z: p.z - 18 });
// 12/23 19 UTC クラウド 上田の持ち主（せっかち --mobile 1714：本人が東岸 (182,92) に居る間、逆寄せの新手が西の端（共通の隠し）から歩いて神川を越えられず、
//   六十〜百五十m で止まり七十三秒なにも起きない★。カメラの後ろ四十m に組ませた案 1718 は味方の組に二十秒で崩され本人の討0）：
//   本人が神川の東岸に居る時だけ、新手は東岸の本人の三十〜四十五m・画面の外・味方の組の中心から二十m 以上離れた所に組む（数・強さ・波の数は同じ）。
//   西岸に居る時は前のまま（共通の隠しの端から）。?k1223k05e=0 で前
const K1223K05E = !/[?&]k1223k05e=0\b/.test(globalThis.location?.search || '');
const K1224K05V = !/[?&]k1224k05v=0\b/.test(globalThis.location?.search || '');
k05_ueda.k780WavePlace = (rt, p) => {
  k05_ueda.k780PlacePop = false;
  // 12/24 17 UTC 同じ持ち主（act --mobile 1644・1648：本人が西岸に居る時の一波目は共通の隠しの端から百八m 先に組み、六十〜七十五秒寄って来ない＝十三→五人で本人の討0〜1・「斬り合う相手が少ない」★）：
  //   西岸でも同じ選び方で本人の二十八〜三十六m・画面の外・味方の少ない所に組む（川を越えない西岸の内だけ。数・強さ・波の数は同じ）。?k1224k05v=0 で前
  const west = p.x < FORD.x + 10;
  if (!K1223K05E || (west && !K1224K05V)) return k05WavePlace0(rt, p);
  // 19:25 同じ持ち主（act 1916：東岸で四十三m に組んだ十三人の波が十五秒で五人へ＝味方の組の外れの兵に削られ本人の討ち1/8波）：
  //   味方の組の中心でなく、味方の兵が二十二m 内に何人居るかで選び（少ない所）、本人から二十八〜三十六m に寄せる
  const cam = rt.camera, me = rt.player.u, tm = me.team;
  const allies = [];
  for (const u of rt.army?.units || []) if (u.alive && !u.gone && u.team === tm && u !== me && !u.isStruct && Math.abs(u.pos.x - p.x) < 60 && Math.abs(u.pos.z - p.z) < 60) allies.push(u.pos);
  const a0 = cam ? Math.atan2(p.z - cam.position.z, p.x - cam.position.x) + Math.PI : 0;
  const half = rt.world?.half || 1e9;
  let best = null, bestS = 1e9;
  for (const k of [34, 30, 28, 36]) for (let i = 0; i < 16; i++) {
    const a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8;
    const q = { x: p.x + Math.cos(a) * k, z: p.z + Math.sin(a) * k };
    if ((west ? q.x > wx(98) : q.x < FORD.x + 9) || Math.abs(q.x) > half - 10 || Math.abs(q.z) > half - 10 || rt.world?.walkable?.(q.x, q.z) === false) continue;
    let n = 0; for (const c of allies) if (Math.abs(c.x - q.x) < 22 && Math.abs(c.z - q.z) < 22) n++;
    const sc = n * 10 + (cam && seenSpot(rt, q.x, q.z) ? 25 : 0);
    if (sc === 0) { k05_ueda.k780PlacePop = true; return q; }
    if (sc < bestS) { bestS = sc; best = q; }
  }
  if (best) { k05_ueda.k780PlacePop = true; return best; }
  return k05WavePlace0(rt, p);
};

// 西上する本人を追わず古い持ち場で味方と戦い続けると、新手が遠ざかってしまう。
// 12/23 19:30 UTC 同じ持ち主（act 1919：新手は本人の九〜十七m まで寄るが、十五秒で十三→六人＝本人に付いて歩く手勢と岸の味方に削られ、八波で本人の討3）：
//   新手の兵は本人でない者の刃を三割半に（天王寺砦の takeNonPlayer と同じ口・数と強さの見た目は同じ）。?k1223k05t=0 で前
const K1223K05T = !/[?&]k1223k05t=0\b/.test(globalThis.location?.search || '');
// 12/23 22 UTC 同じ持ち主（act --mobile 2147：792秒 達成・討13＝「13分で13人」★。逆寄せの十五人の波が十五秒で十人へ（本人の討0）、十三人の波も十一→八人と
//   岸の味方と本人に付く手勢に先に削られ、五波で本人の討6）：新手の兵が本人でない者から受ける刃を三割半→二割に（数・強さ・本人の刃は同じ）。?k1223k05u=0 で三割半
const K05TNP = /[?&]k1223k05u=0\b/.test(globalThis.location?.search || '') ? 0.35 : 0.2;
k05_ueda.k780WaveTick = (rt, wave, dt) => {
  // 12/27 09:58 UTC 同じ持ち主（act --mobile 0952：逆寄せが 718秒に始まり、波が五十m に着いて四十五秒の『了着』の刻で 785秒に締まった。波の芯は 770秒でまだ十四m・本人の討0）：
  //   本人がその波で一人も討たず、波の芯が本人の十五m より遠い間は『着いた』刻を置き直す（共通の出て百四十五秒・十五分の打ち切りは同じ・数と強さは同じ・紙 docs/specs/k05_arrive_1227.md・?k1227k05aw=0 で前）
  if (K1227K05AW && wave.arr != null && !wave.leadDown && (rt.stats?.kills || 0) - wave.k0 < 1 && wave.g.count) {
    const c = wave.g.center(), P = rt.player.u.pos;
    if (c && Math.hypot(c.x - P.x, c.z - P.z) > 15) wave.arr = rt.t;
  }
  if (K1223K05T && !wave.k05tnp) { wave.k05tnp = true; for (const v of wave.g.units) if (v.takeNonPlayer == null) v.takeNonPlayer = K05TNP; }
  // 12/24 06 UTC 同じ持ち主（act --mobile 0528：602秒に前の波の残りと新しい波が重なり本人の二十五m 内に敵二十五・本人は避けどおしで逆寄せの討0）：
  //   新しい波が出たら、前の波の残りは退く（崩れと同じ・討ち取りに数えない）。波の数と強さは同じ。?k1224k05p=0 で前
  if (K1224K05P && rt._k05prevW !== wave) {
    const q = rt._k05prevW && rt._k05prevW.g;
    if (q && q !== wave.g && !q.routed && q.units.some((v) => v.alive && !v.fleeing)) { q.order = 'flee'; q.routed = true; q.focus = null; q.noRout = false; rt.army.routStep?.(q, 0); }
    rt._k05prevW = wave;
  }
  // 12/25 08 UTC 同じ持ち主（act --mobile 0718・0724・0737 の足跡：逆寄せの十三人の波が十五〜二十秒で三〜十人減り、討ったのは脇へ付けた味方と名のある味方の将が
  //   三〜九人・本人は一人。味方の刃を二割→一割にしても本人の討は増えず＝波の兵が手前の味方へ先に打ち込んでいた）：波を本人へ寄せている間（k780FocusMe が真）は、
  //   本人の十二m 内の波の兵は手前の味方より本人へ打ち込む（田野・道明寺と同じ共通の印 g.focusMeFirst。本人を狙う兵が四人に達すれば k780FocusMe が外す。
  //   数・強さ・味方の刃は同じ）。?k1225k05k=0 で前
  if (K1225K05K && wave.g && !wave.g.focusMeFirst && !K1225K05W) { wave.g.focusMeFirst = true; wave.g.focusMeRange = 12; }
  // 12/25 21:20 UTC 同じ持ち主（act --mobile 2108 の逆寄せ三波：波の十二〜十三人が本人の七〜十八m に四十五秒居ても本人の討0〜1・前の足跡 1446 では十三人のうち九〜十一人が
  //   本人を狙って四〜七m を囲み、本人は避けどおし（気力1〜10）＝組ごとの focusMeFirst が十二m 内の全員を本人へ向けた）：天王寺砦と同じく、本人の三十m 内の波の兵のうち
  //   近い三人だけに u.meFirst（手前の味方を構わず本人へ）、四人目からは本人への狙いを解く（残りは手前の味方と斬り合い、前の三人が倒れれば次が出る。数・強さ・出所は同じ・?k1225k05w=0 で前）
  if (K1225K05W && wave.g && !wave.g.routed && rt.player?.u?.alive) {
    wave.g.focusMeFirst = false;
    wave.uedaCapT = (wave.uedaCapT || 0) - dt;
    if (wave.uedaCapT <= 0) {
      wave.uedaCapT = 0.25;
      const me = rt.player.u, q = me.pos, cand = [];
      for (const u of wave.g.units) { u.meFirst = false; if (u.alive && !u.fleeing && !u.downed && !u.dying) { const d = Math.hypot(u.pos.x - q.x, u.pos.z - q.z); if (d < 30) cand.push([d, u]); } }
      cand.sort((a, b) => a[0] - b[0]);
      for (let i = 0; i < cand.length; i++) { const u = cand[i][1]; if (i < 3) u.meFirst = true; else if (u.target === me) { u.target = null; u.aiT = 1; } }   // 解いた兵は一秒 構えて待つ（すぐ本人を狙い直さない）
      wave.g.focusMeRange = Math.max(wave.g.focusMeRange || 8, 30);
    }
  }
  // 12/26 23:00 UTC 同じ持ち主（act --mobile 2243 の足跡：逆寄せの★「すぐそばの敵が六秒なにもしない」の侍大将は、味方の刃で命の下限に落ちて手傷（woundOut）になり、
  //   馬を降りて退く先（三十m）を持ったまま本人の一〜二m に二十秒立っていた＝狙いを付けても手傷の決まり（army_think）が毎コマ外していた）：
  //   波の侍大将は任務「侍大将を討て」の的なので、手傷で退かせず、その場で本人へ打ち掛からせる（命は下限のまま・数と強さは同じ・?k1226k05x=0 で前）
  const L = wave.lead;
  if (K1226K05X && L && L.alive && L.woundOut && !L.fleeing && !wave.g.routed) {
    L.woundOut = null; L.noTarget = false;
    const me = rt.player.u;
    if (me?.alive && Math.hypot(L.pos.x - me.pos.x, L.pos.z - me.pos.z) < 30) { L.meFirst = true; L.target = me; L.moveTo = null; }
  }
  wave.uedaAimT = (wave.uedaAimT || 0) - dt;
  if (wave.uedaAimT > 0) return;
  wave.uedaAimT = 3;
  const p = rt.player.u.pos;
  // 12/25 09:20 UTC 同じ持ち主（act --mobile 0859 の逆寄せ五波：波が本人の三〜十一m に来て四十五秒で十四→四人・本人の討0〜1＝本人の脇へ付けた手勢と味方の組十人余りが
  //   二割の刃でも数で先に討ち尽くした・「13分で11人」★）：本人の十四m 内の波の兵は、本人でない者の刃を二割→三分に（遠くの兵は二割のまま。数・強さ・本人の刃は同じ）。?k1225k05n=0 で前
  if (K1225K05N && K1223K05T) for (const v of wave.g.units) if (v.alive) { const near = Math.abs(v.pos.x - p.x) < 14 && Math.abs(v.pos.z - p.z) < 14; v.takeNonPlayer = near ? 0.03 : K05TNP; }
  wave.g.anchor.x = p.x; wave.g.anchor.z = p.z;
  // 12/24 02 UTC 同じ持ち主（act --mobile 0140 討7・0145 討16「斬り合う相手が少ない」★：足跡で逆寄せの十一〜二十人の波が本人の一〜八m に来ても、
  //   本人は味方の支え0で囲まれ、退きどおし（避・気力3〜12）で波の討0。手勢の付き従いは段7（LAST）で止まり、波の間は本人の脇に誰も居なかった）：
  //   逆寄せの間も手勢を本人の脇へ付ける（手勢の数・強さ・波の数と強さは同じ。手勢の刃は波に二割のまま）。?k1224k05m=0 で前
  if (K1224K05M) {
    const g = rt.flags.mine, c = live(g) && g.center();
    if (c) {
      if (dist(c, p) > 8) { g.order = 'move'; g.dest = { x: p.x + 2, z: p.z + 2.5 }; g.speed = 4.4; }
      else { g.order = 'attack'; g.seekRange = 14; g.dest = null; }
    }
  }
  // 12/24 08:05 UTC 同じ持ち主（act --mobile 0749：逆寄せの三百秒 本人は命百のまま「囲まれ・脇の支え0」で北東 (210,211) まで退きどおし・波の討2。
  //   五〜六人の手勢は四十秒で一〜三人に減り支えにならない）：逆寄せの間、本人の八十m 内の味方の組（手勢でない・四人以上・崩れていない）を一つ本人の脇へ付ける
  //   （組の数・強さ・波の数と強さは同じ。味方の刃は波に二割のまま）。?k1224k05a=0 で前
  // 12/25 01:40 UTC 同じ持ち主（act --mobile 0125 の足跡：付けた味方の組が本人の四十一〜七十五m で hold に戻されたまま（布陣の持ち場の印が勝つ）、
  //   手勢は四人→0人で、本人は脇の支え0〜1で避けどおし・逆寄せ三百秒で討6）：付けた組が三秒後も二十m より遠くで hold なら、その組は外して次に近い組を付ける
  //   （組の数・強さ・波は同じ・?k1225k05h=0 で前）
  if (K1225K05H && live(rt._k05aid) && rt._k05aid.order === 'hold') {
    const c0 = rt._k05aid.center?.();
    if (c0 && dist(c0, p) > 20) { (rt._k05aBan || (rt._k05aBan = new Set())).add(rt._k05aid); rt._k05aid = null; }
  }
  if (K1224K05A) {
    let a = rt._k05aid;
    // 12/25 15:05 UTC 同じ持ち主（act --mobile 1446 の足跡 POSLOG_X：逆寄せの波の十三人のうち九〜十一人が本人を狙い四〜七m を囲む間、付けた組は四人に減ったまま
    //   本人の十〜五十m 後ろを同じ速さ（5）で追い、脇の支え0で本人は退きどおし（避・気力1〜10）・逆寄せ三百秒で討3）：付ける組は八人以上を選び（無ければ四人以上）、
    //   五人を割れば次の組へ替える。付ける組は本人の十m より遠ければ駆けて（6）追い付く（組の数・強さ・波は同じ・?k1225k05s=0 で前）
    const minN = K1225K05S ? 5 : 3;
    if (!live(a) || a.routed || a.count < minN) {
      a = null; let bd = 80, a4 = null, bd4 = 80;
      for (const g of rt.army.groups) {
        if (g.team !== rt.player.u.team || g === rt.flags.mine || g.isPlayerSquad || g.routed || g.count < 4 || g.keepOnWin || rt._k05aBan?.has(g)) continue;
        const c = g.center?.(); if (!c) continue;
        const d = dist(c, p);
        if (K1225K05S && g.count < 8) { if (d < bd4) { bd4 = d; a4 = g; } continue; }
        if (d < bd) { bd = d; a = g; }
      }
      rt._k05aid = a = a || a4;
    }
    const c = a && a.center?.();
    if (c) {
      if (dist(c, p) > 10) { a.order = 'move'; a.dest = { x: p.x - 2.5, z: p.z - 2 }; a.speed = K1225K05S ? 6 : 5; }
      else { a.order = 'attack'; a.seekRange = 16; a.dest = null; }
    }
  }
};
// 12/24 13:30 UTC クラウド 上田の持ち主（act --mobile 1313「107秒 行き先の印に着いても六秒なにも起きない」★★＝段3 の田の口に着いて八秒待ってから段4 で七秒空いた）：八秒→四秒（?k1224k05q=0 で前）
const K1228K05M = !/[?&]k1228k05m=0\b/.test(globalThis.location?.search || '');   // 段2 歩む殿の行き先を本人へ向け直す（12/28 10:10）
const K0102UM = !/[?&]k0102um=0\b/.test(globalThis.location?.search || '');   // 段4 のはしごの段で埋門の突き出しを早め、本人の居るはしごへ回す（1/02）
const K0102LADC = !/[?&]k0102ladc=0\b/.test(globalThis.location?.search || '');   // 段4 で控えのはしごの組が門前の外れから担いで歩く（1/02）
const K0102LAD = !/[?&]k0102lad=0\b/.test(globalThis.location?.search || '');   // 段4 ではしごの組を先に門前の外れへ控えさせる（1/02）
const K0101RAID = !/[?&]k0101raid=0\b/.test(globalThis.location?.search || '');   // 段5 荷駄の二の手を早く出し波の待ちから外す（1/01）
const K0102BR = !/[?&]k0102br=0\b/.test(globalThis.location?.search || '');   // 縦隊の組が隣の敵と打ち合う（1/02 B11）
let k0102brN = 0, k0102brT = 0;
function k0102brVisit(o) { if (o.alive && !o.gone && o.team !== k0102brT && !o.fleeing && !o.isStruct && !o.civ && !o.noTarget && o.type !== 'dummy') k0102brN++; }
const K1228K05S = !/[?&]k1228k05s=0\b/.test(globalThis.location?.search || '');   // 段1 打って出た小隊を上限で削らず出す（12/28 14:45）
const K1227K05W = !/[?&]k1227k05w=0\b/.test(globalThis.location?.search || '');   // 段2 林の口の殿を全戦共通の波の待ちから外す（12/27 21:50）
const K1226K05D = !/[?&]k1226k05d=0\b/.test(globalThis.location?.search || '');   // 段2 拾いに出る林の口の殿を駆けさせ、味方の刃を一割半に（12/26 01:50）
const K1226K05C = !/[?&]k1226k05c=0\b/.test(globalThis.location?.search || '');   // 段5 荷駄を襲う小隊の味方の刃を三割→一割半（12/26 00:10）
const K1226K05B = !/[?&]k1226k05b=0\b/.test(globalThis.location?.search || '');   // 続きの段の外で残った bot の息継ぎ（dpBack）を解く（12/26 00:15）
const K1225K05A2 = !/[?&]k1225k05a2=0\b/.test(globalThis.location?.search || '');   // 段4 門の槍の味方の刃を三割→一割半（12/25 23:45）
const K1225K05Y = !/[?&]k1225k05y=0\b/.test(globalThis.location?.search || '');
const K1225K05Z = !/[?&]k1225k05z=0\b/.test(globalThis.location?.search || '');   // 段4 門の槍・二の槍・新手は兵の上限で削らずに出す（12/25 22:15）   // 段4 本人が小路に入っていれば門の槍を三十二秒で出す（12/25 21:35）
const K1226K05Y = !/[?&]k1226k05y=0\b/.test(globalThis.location?.search || '');   // 段6 追い討ちの囲み・命五割で刃を〇・五に（12/26 23:05）
const K1227K05NQ = !/[?&]k1227k05nq=0\b/.test(globalThis.location?.search || '');   // 段5 小隊が退いた後 荷駄の印で静かなら四秒で段6 へ（12/27 10:10）
const K1227K05AW = !/[?&]k1227k05aw=0\b/.test(globalThis.location?.search || '');   // 逆寄せの波の『着いた』は本人の十五m 内に寄ってから（12/27 09:58）
const K1226K05X = !/[?&]k1226k05x=0\b/.test(globalThis.location?.search || '');   // 逆寄せの侍大将は手傷で退かせない（12/26 23:00）
const K1225K05W = !/[?&]k1225k05w=0\b/.test(globalThis.location?.search || '');   // 逆寄せの波は近い三人だけ本人へ・四人目からは狙いを解く（12/25 21:20）
const K1225K05U = !/[?&]k1225k05u=0\b/.test(globalThis.location?.search || '');   // 続きの段の組は本人の三十m より遠い間は駆ける（12/25 20:00）
const K1225K05T = !/[?&]k1225k05t=0\b/.test(globalThis.location?.search || '');   // 段2 退く小隊は本人が二人討つまで味方の刃を一割半に（12/25 19:40）
const K1225K05G = !/[?&]k1225k05g=0\b/.test(globalThis.location?.search || '');   // 逆寄せの波が二十四m より遠い間はピンを波の頭へ（12/25 17:00）
const WPIN = { x: 0, z: 0 };
const TWPIN = { x: 0, z: 0 };   // 段2 の待ちで殿の一番近い者に置くピン（12/28 k1228k05p）
const K1225K05C = !/[?&]k1225k05c=0\b/.test(globalThis.location?.search || '');   // 遠くに立てた追い討ちは回り道を省き駆けて岸へ（12/25 16:20）
const K1225K05S = !/[?&]k1225k05s=0\b/.test(globalThis.location?.search || '');   // 逆寄せに付ける組は八人以上・五人を割れば替え・駆けて追う（12/25 15:05）
const K1231SE = !/[?&]k1231se=0\b/.test(globalThis.location?.search || '');   // 段4 本人が門の内へ入った時の一度の一斉射撃（12/31 クラウドせ・K1756-118）
const K1225K05P = !/[?&]k1225k05p=0\b/.test(globalThis.location?.search || '');   // 段5より後 城の内では本丸の旗本と信繁の手の刃も〇・五（12/25 14:40）
const K1225K05N = !/[?&]k1225k05n=0\b/.test(globalThis.location?.search || '');   // 本人の十四m 内の波の兵は味方の刃を三分に（12/25 09:20）
const K1225K05M = !/[?&]k1225k05m=0\b/.test(globalThis.location?.search || '');   // 走るだけ・本人の討0 の段は〔済〕を出さない（K1497・12/25 09:00）
const K1225K05K = !/[?&]k1225k05k=0\b/.test(globalThis.location?.search || '');   // 逆寄せの波の兵は本人の十二m 内なら本人へ先に打ち込む（12/25 08:00）
const K0101UED = !(typeof location !== 'undefined' && /[?&]k0101ued=0(&|$)/.test(location.search));   // 1/01：城攻めへ移る段の後続を分けて作る
const K1225K05I = !/[?&]k1225k05i=0\b/.test(globalThis.location?.search || '');   // 段4 門前の締めの前に新手を出し、出るまでは締めない（12/25 03:00）
const K1225K05H = !/[?&]k1225k05h=0\b/.test(globalThis.location?.search || '');   // 逆寄せで付けた味方の組が遠くで hold に戻されたら次の組を付ける（12/25 01:40）
const K1227K05AR = !/[?&]k1227k05ar=0\b/.test(globalThis.location?.search || '');   // 段5 荷駄の印に入り直した時の一声の間合いを解き、近いを二十m で数える（12/27 02:40）
const K1225K05J = !/[?&]k1225k05j=0\b/.test(globalThis.location?.search || '');   // 段5 一声の後に荷駄の印へ戻って敵が遠ければ残りを掛からせる（12/25 02:20）
const K1225K05F = !/[?&]k1225k05f=0\b/.test(globalThis.location?.search || '');   // 段4 門前に着いて門の槍が少なく遠ければ新手を早く出す（12/25 00:10）
const K1224K05X = !/[?&]k1224k05x=0\b/.test(globalThis.location?.search || '');
const K1224K05N = !/[?&]k1224k05n=0\b/.test(globalThis.location?.search || '');
const K1224K05Q = !/[?&]k1224k05q=0\b/.test(globalThis.location?.search || '');
const K1224K05O = !/[?&]k1224k05o=0\b/.test(globalThis.location?.search || '');
const K1226K05F = !/[?&]k1226k05f=0\b/.test(globalThis.location?.search || '');   // 段2 の殿は歩みの間も本人の十二m 内に来れば本人へ掛かる（12/26 05:05）
const K1226K05O = !/[?&]k1226k05o=0\b/.test(globalThis.location?.search || '');   // 段2 で伏せている伏兵は本人でない者からの傷を一割半に（12/26 13:20）
const K1226K05N = !/[?&]k1226k05n=0\b/.test(globalThis.location?.search || '');   // 林の伏兵を段2 の始めに持ち場へ伏せて置き段3 で立たせる（12/26 12:05）
const K1228K05L = !/[?&]k1228k05l=0\b/.test(globalThis.location?.search || '');   // 段2 林の口で待つ殿の掛かりを百m・三十秒まで（12/28 09:30）
const K1228K05P = !/[?&]k1228k05p=0\b/.test(globalThis.location?.search || '');   // 段2 林の口の待ちでピンを殿の一番近い者へ・掛かりを百m（12/28 10:55）
const K1226K05L = !/[?&]k1226k05l=0\b/.test(globalThis.location?.search || '');   // 段2 林の口に先に着いても本人の討0 なら殿を掛からせ二十四秒まで締めを待つ（12/26 09:40）
const K1226K05I = !/[?&]k1226k05i=0\b/.test(globalThis.location?.search || '');   // 段2 の二の手が本人の二十m 内を歩めば本人へ掛かる（12/26 09:20）
const K1226K05H = !/[?&]k1226k05h=0\b/.test(globalThis.location?.search || '');   // 段5 荷駄の外で小隊が本人の二十八m 内に居る間の留めを七十→八十秒（12/26 08:30）
const K1226K05G = !/[?&]k1226k05g=0\b/.test(globalThis.location?.search || '');   // 段2 の退く小隊が二人以下で本人に二十五m 内まで追われたら向き直る（12/26 07:05）
const K1226K05M = !/[?&]k1226k05m=0\b/.test(globalThis.location?.search || '');   // 段3 で殿が尽きた時、五十m 内の林の伏兵を本人の九m 先へ寄せる（12/26 11:20）
const K1226K05E = !/[?&]k1226k05e=0\b/.test(globalThis.location?.search || '');   // 段3 の十六秒の後も二十五m 内に囲みが居れば本人が二人討つまで（四十秒まで）締めない（12/26 04:50）
const K1224K05Y = !/[?&]k1224k05y=0\b/.test(globalThis.location?.search || '');   // 段3 田の口で十六秒まで囲みの真田を本人へ掛からせる（12/24 23:15）
const K1224K05A = !/[?&]k1224k05a=0\b/.test(globalThis.location?.search || '');
const K1224K05P = !/[?&]k1224k05p=0\b/.test(globalThis.location?.search || '');
const K1224K05M = !/[?&]k1224k05m=0\b/.test(globalThis.location?.search || '');
// 12/23 16:50 UTC クラウド 上田の持ち主（act bot --mobile 描かず 1643・main：逆寄せの八波が全部一人ずつ（送0:1〜送7:1）で百七十〜四百五十m 先に湧き、
//   二人以下は崩れと数えて三十五秒で八波が尽き、578秒で締まった＝十五分に届かず斬る相手も来ない。本物の兵の上限 K1270 で波が一人に削られていた）：
//   波は十二人までは上限で削らない（諏訪原と同じ共通の口 def.k780CapKeep・k780_jikan.js）。k780m（脇へ組を寄せる）は重さの関所 ✕ なので入れず、これだけ。?k1223k05c=0 で前
if (!/[?&]k1223k05c=0\b/.test(globalThis.location?.search || '')) k05_ueda.k780CapKeep = 12;
// 12/23 22 UTC 同じ持ち主（act --mobile 2159：段7 で中山道へ急ぐ本人を新手の波が歩みで追い、着いた後も二十五〜五十五m 後ろに四十五秒離れたまま（波の討0）・
//   波は味方に削られ十三→三人、「13分で11人」★）：着いた後も本人から二十二m より遠い新手の兵は駆けて（6）寄せる（共通の口 def.k780RunFar・数と強さは同じ）。?k1223k05g=0 で前
if (!/[?&]k1223k05g=0\b/.test(globalThis.location?.search || '')) k05_ueda.k780RunFar = 22;
// 12/23 17:05 UTC 同じ持ち主（上の直しの後 1657：十三人の波が本人の三十〜七十m に着くが、神川の岸の味方の組と斬り合って本人まで来ず、八波で本人の討ち取り6・
//   「斬り合う相手が少なくて退屈 13分で9人」★）：天王寺砦・賤ヶ岳と同じ共通の口（def.k780FocusMe）で、波が五十m 内に着いた後、本人が波の四分の一を討つまでは
//   寄せる的を本人に（本人の五m 内に波の兵が五人より多い間・本人を狙う兵が四人に達した間は外す）。数・強さ・出所は同じ。?k1223k05f=0 で前
k05_ueda.k780FocusMe = (rt, W) => {
  if (/[?&]k1223k05f=0\b/.test(globalThis.location?.search || '') || W.arr == null || (rt.stats?.kills || 0) - W.k0 >= Math.max(3, Math.ceil(W.n * 0.25))) return false;
  const me = rt.player.u, P = me.pos; let n = 0, m = 0;
  for (const v of W.g.units) {
    if (!v.alive || v.fleeing) continue;
    if (Math.abs(v.pos.x - P.x) < 5 && Math.abs(v.pos.z - P.z) < 5 && ++n > 5) return false;
    if (v.target === me && ++m >= 4) return false;
  }
  return true;
};
// 11/29 01:55 UTC クラウド 上田の持ち主（act bot --mobile 0143 の二本：続きの段の『町屋の伏兵』7人が刻切れの退きで move・行き先無のまま町屋の脇 (23,-24) に15組重なった★★、
//   『本多の後詰 二の手』6人が move のまま (170,0) に重なった★★）→ 狙い無しで重なる move の組も渦に散らす（三ツ作・田野と同じ共通の印・depth_reserve.js）
k05_ueda.stackMove = true;

// kaito 12/11（kaito_play_1211.md 17）：本人が段で何もしていなければ段を進めない（k1211_jibun.js・?k1211_17=0 で前）
import { jibunGate } from './k1211_jibun.js';
import { kStep, kCall } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { hutK, finalizeKitBatchK } from './props.js';
import { allyGroupK, wallLineK, enemyGroupK } from './bhelp.js';
import { MIAGE1227, miageKoguchi, miageYagura, miageGake, kagamiishi, umemon } from './castle_parts.js';   // 12/27 見上げの城（?siege1227=1・docs/specs/ueda_miage_1227.md）
jibunGate(k05_ueda);
// 12/26 JPjoy K1325（試し遊び 不具合2）：続きの段「本陣の横を突く真田の伏兵を防げ」は、伏兵が本人の四十四〜六十m で味方（二十五人前後）に崩され、
//   斬り合えないまま上限九十秒の負け（描かずの歩き・待つとも負け六回）。やり直しても写しの伏兵は崩れた後なので敵が居ず、必ずまた負けた。
//   ①伏兵の組は本人の十m（鉄砲の組は三十m）に届いて二十秒経つまで崩れず、味方の刃は二割・近い三人は手前の味方より本人へ（逆寄せの波と同じ口。
//     本人の刃・敵の数・強さ・出所・段の上限と済みの決まりは同じ） ②やり直しで戻った時に崩れていない伏兵が一人も居なければ、段を始めから組み直す
//     （出所は前と同じ画面の外の遠い所・崩れて逃げる兵は消さない） ③生きた伏兵が居る間は▼をその方へ（goalSignVia）。?k1226k05a=0 で前
const K1226K05A = !/[?&]k1226k05a=0\b/.test(globalThis.location?.search || '');
const K1226K05P = !/[?&]k1226k05p=0\b/.test(globalThis.location?.search || '');
const K05_AMB = new Set(['林の伏兵', '林の鉄砲組']);
const k05AmbStage = (rt) => { const D = rt.flags?.dp, C = D?.on ? D.cur : null; return C && C.s?.kind === 'fight' && C.specs?.some((q) => K05_AMB.has(q.name)) ? C : null; };
const k05Fighter = (u) => u.alive && !u.gone && !u.fleeing && !u.downed && !u.dying;
function k05Ambush(rt) {
  const C = k05AmbStage(rt), me = rt.player?.u;
  if (!C || rt.over || !me?.alive) return;
  // 上の直しで伏兵が本人の所まで来ると、立つだけでも味方が本人の脇で伏兵を尽くして段が済んだ（描かずの wait 0 で討0のまま勝ち二回。
  //   直しの前は三回ともこの段で負け）。この段だけは本人の手（敵に当てる・討つ。b_depth.js の needHand）が無ければ済にしない。?k1226k05p=0 で前
  if (K1226K05P) C.s.needHand = rt.def;
  if (C.back && C.back !== C.k05Back) {
    C.k05Back = C.back;
    if (!C.pend?.length && !C.groups.some((g) => g && !g.routed && g.units.some(k05Fighter))) {
      const D = rt.flags.dp;
      D.cur = { s: C.s, t0: rt.t, groups: [], goal: null, k0: rt.stats?.kills || 0, specs: [] };
      C.s.start(rt, D.cur, D.mem, D.ctx);
      return;
    }
  }
  for (const g of C.groups) {
    if (!g || g.routed) continue;
    const near = [];
    for (const u of g.units) {
      u.meFirst = false;
      if (!k05Fighter(u)) continue;
      if (u.takeNonPlayer == null) u.takeNonPlayer = 0.2;
      near.push([Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z), u]);
    }
    if (!near.length) continue;
    near.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < near.length && i < 3; i++) if (near[i][0] < 30) near[i][1].meFirst = true;
    if (g.k05Met == null && near[0][0] < (near.some((q) => q[1].type === 'gun') ? 30 : 10)) g.k05Met = rt.t;
    g.focus = me;
    if (g.k05Met == null || rt.t - g.k05Met < 20) { g.k05Held = true; g.noRout = true; if (g.morale < 50) g.morale = 50; }
    else if (g.k05Held) { g.k05Held = false; g.noRout = false; }
  }
}
if (K1226K05A) {
  const up1226 = k05_ueda.update;
  k05_ueda.update = function (rt, dt) { const r = up1226.call(this, rt, dt); k05Ambush(rt); return r; };
  // ▼は生きた伏兵のうち本人に一番近い一人へ（def.goalSignVia・goal_sign.js。持ち場の印のままだと、敵の居ない足元に▼が立つ）。段の外と敵の居ない間は今まで通り
  const pin = { x: 0, z: 0, label: '', hideDistance: 4 };
  k05_ueda.goalSignVia = (rt) => {
    const C = k05AmbStage(rt), me = rt.player?.u;
    if (!C || !me) return null;
    let best = null, bd = Infinity;
    for (const g of C.groups) if (g && !g.routed) for (const u of g.units) if (k05Fighter(u)) { const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (d < bd) { bd = d; best = u; } }
    if (!best) return null;
    pin.x = best.pos.x; pin.z = best.pos.z;
    return pin;
  };
}

// 12/15 kaito「名所が分かる」：軍配の地図に名所の名
addMeisho(k05_ueda, [['上田城', C], ['大手門', GATE], ['城下', TOWN], ['虚空蔵山の林', KOKUZO], ['神川', FORD_W]]);
addMeisho(k05_ueda, [['上田城', C], ['大手門', GATE], ['城下', TOWN], ['虚空蔵山の林', KOKUZO], ['神川', FORD_W]]);
// 12/26 20:20 UTC 上田の持ち主（act --mobile 2011：段5 の荷駄へ行く所で、共通の関（k1489_gate.js）が討たずの貸しで閉じ、九十m 内の一番近い敵＝城の内の
//   昌幸の旗本・尼ヶ淵の備に赤い「敵」の印を立て、本人を大手門から城の内へ引き入れて段6 の三百七十秒で倒れた）：段5 から後（荷駄・退き・行軍）は、
//   一番近い敵が城の内に居る間は関を閉じず貸しを次へ持ち越す（城攻めの段4 は前のまま・兵の数と強さは同じ・?k1226k05cs=0 で前）
const K1226K05CS = !/[?&]k1226k05cs=0\b/.test(globalThis.location?.search || '');
// 12/27 03:45 UTC 上田の持ち主（act --mobile 描かず 0332・0337-2：段2「北の林へ退く真田勢を追撃せよ」で共通の関が閉じ、一番近い敵＝大手門の塀の裏の鉄砲衆
//   （21,-22・城の内）に「敵」の印を立て、本人が塀の外 (22,-22) に五十秒張り付いて一太刀も届かず、刻みも止まった）：城攻めの段4 のほかは、段1〜3 も
//   一番近い敵が城の内なら関を閉じず貸しを持ち越す（兵の数・強さ・出し入れは同じ・?k1227k05cw=0 で前の段5 からだけ）
const K1227K05AS = !/[?&]k1227k05as=0\b/.test(globalThis.location?.search || '');
const K1227K05CW = !/[?&]k1227k05cw=0\b/.test(globalThis.location?.search || '');
// 12/27 09:45 UTC 上田の持ち主（act --mobile 描かず 0913・0918・0922・0927 の四本とも：段4「大手門へ寄せよ」で本人が門前の塀の外 (22,-22) に着くと共通の関が閉じ、
//   一番近い敵＝塀の裏の物見櫓の守り（城の内）に「敵」の印を立て、関が筋書きを止める（battle.js の gateFrozen）ので門の槍（0/7）が出ず・手勢も段3 の田に置き去りのまま、
//   『届かず』で開くまで四十〜五十秒なにも起きなかった＝段4 の討0 の訳）：段4 も一番近い敵が城の内なら関を閉じず貸しを持ち越す（兵の数・強さ・出し入れは同じ・
//   ?k1227k05g4=0 で前・紙 docs/specs/k05_gate4_1227.md）
const K1227K05NS = !/[?&]k1227k05ns=0\b/.test(globalThis.location?.search || '');
const K1227K05G4 = !/[?&]k1227k05g4=0\b/.test(globalThis.location?.search || '');
k05_ueda.k89Skip = (rt) => {
  const st = rt.flags?.step || 0;
  if (K1227K05R6 && st === 6) return true;
  if (!K1226K05CS || !(st >= 5 || K1227K05CW && (st !== 4 || K1227K05G4))) return false;
  const P = rt.player?.u?.pos; if (!P) return false;
  let b = null, bd = 90;
  for (const g of rt.army.groups) { if (!g || g.team !== 1 || g.routed || g.hidden || !g.count) continue; for (const u of g.units) { if (!u.alive || u.gone || u.fleeing || u.isStruct) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; b = u; } } }
  return !!b && (K1227K05GO ? inCastleM(b.pos) : insideCastle(b.pos));
};
// 12/27 23:20 UTC 上田の持ち主（act --mobile 描かず 2307〔失 202秒・段4〕：関が林の伏兵〔城の外〕で閉じた後、伏兵が退いて一番近い敵が北の塀の際の物見櫓の守り (-2,-60) に替わり、
//   「敵」の印を追った本人が段4 のピン (68,-60) から七十m 離れて城の北の塀の外を回り、真田の城の北の備 十三人に八秒で囲まれ倒れた＝16:55 の行の「ピンから離れる訳」）：
//   塀の際を二m 広げて城の内と数え、段4 で関が閉じている間に一番近い敵が城の内へ替わったら関を開いて貸しを持ち越す（共通の口 def.k89Open・兵の数と強さ・出し入れは同じ・?k1227k05go=0 で前）
const K1227K05GO = !/[?&]k1227k05go=0\b/.test(globalThis.location?.search || '');
const inCastleM = (p) => p.x > C.x - 32 && p.x < GATE.x + 1 && p.z > GATE.z - 32 && p.z < GATE.z + 32;
// 12/27 23:40 UTC 同じ持ち主（act --mobile 2310〔失 323秒 段6〕：段6「上田攻めを止め、神川の岸に兵をまとめよ」の退きの間に関が信繁の手の一人で閉じ、筋書きが止まったまま
//   「敵」の印 (96,-61) へ歩いた本人に追い討ちの真田勢 二十四人が寄せて八秒で倒れた）：段6 は退きの段なので関を閉じず、閉じていれば開いて貸しを段7〔逆寄せ〕へ持ち越す（?k1227k05r6=0 で前）
const K1227K05R6 = !/[?&]k1227k05r6=0\b/.test(globalThis.location?.search || '');
k05_ueda.k89Open = (rt) => { const st = rt.flags?.step || 0; return K1227K05R6 && st === 6 || K1227K05GO && st === 4 && k05_ueda.k89Skip(rt); };
// 12/27 01:15 UTC クラウド 上田の持ち主（K1497・act --mobile 描かず 0104：締めの逆寄せ八波のうち、十三人の波を本人が四人〔二割五分〕討つと九〜十五秒で「了本」＝次の波、を五度くり返した＝一段の骨が軽い）：
//   一波を終える本人の討ちを波の四割〔六人〕に（諏訪原・有岡・越前・長篠・木津と同じ共通の def.k780DoneRate 0.4。波は時刻で十三分まで重ねるので一戦の長さは同じ・人数・強さ・寄せ方も同じ・?k1227k05dr=0 で前）
if (!/[?&]k1227k05dr=0(&|$)/.test(globalThis.location?.search || '')) k05_ueda.k780DoneRate = 0.4;
// 12/27 08:30 UTC クラウド 上田の持ち主（act --mobile 描かず 0823：逆寄せが 529秒に始まり 564秒に命が二割を切って『退』で締め、戦が九分半＝十二分に届かず・紙 docs/specs/k05_stay_1227.md）：
//   稲生・賤ヶ岳・道明寺・鳶ヶ巣と同じ共通の口 k780Stay＝十二分までは『退』で締めない（逆寄せの間は命の下限二割で倒れない・波は本人の討ちで進む・兵の数と強さは同じ・?k1227k05st=0 で前）
if (!/[?&]k1227k05st=0(&|$)/.test(globalThis.location?.search || '')) k05_ueda.k780Stay = true;
