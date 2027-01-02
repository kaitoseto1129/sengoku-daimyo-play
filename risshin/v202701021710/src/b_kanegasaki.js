import { kokugen } from './kokugen.js';
import { K1489 } from './k1489_task.js';
import { viaGoal } from './michi_via.js';
import { fujinRealN } from './fujin_layout.js';
import { bigPushOn } from './oogassen.js';   // 12/16 大合戦の押し寄せ
import { isTouch as TOUCH_A01 } from './touch.js';
import { useTerrain } from './asset_manifest.js';
import { battleJin, buildBattleJin } from './b_jinkei_g1.js';
import { cpCue } from './checkpoint_chain.js';   // P4（K410）着いたピンの「済」の印と音
// ======================================================================
// 信長包囲網　金ヶ崎の退き口（元亀元年四月二十八日〜晦日）
// 越前の金ヶ崎。朝倉を攻めていた織田勢は、北近江の浅井長政の裏切りで前後を挟まれた。
// 信長はわずかな供で朽木越えに京へ逃れ、殿（しんがり）に木下藤吉郎・明智光秀・池田勝正が残る。
// 足軽は木下の手。①一の備（金ヶ崎の麓）で朝倉の先手を食い止める ②笙の川まで繰り引き、騎馬の追手を川で受ける
// ③狭路まで退き、朝倉の後続を、主力が退ききるまで食い止める（退き口成る）
// 向き：北が -z（木ノ芽峠）、東の疋田方面からも朝倉が寄せる。退き口は南西（朽木へ）
// ======================================================================
import { yamaLift } from './yamalift.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solidSeg, nobori, tawara, hut, sakamogi, palisade, kabukimon, lumber, shogi, bridgeBoard, bridgeWoodMaterial, makeKitBatch, finalizeKitBatch, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { flagTexture } from './textures.js';
import { WIND_STATE, distToPolyline, rippleWater } from './world.js';
import { liteMat } from './world_vegetation_materials.js';
import { S } from './settings.js';
import { RANKS } from './state.js';
import { sfx, stopMusic, playMusic } from './audio.js';
import { isEn, addEn } from './i18n.js';
// K516 英語版：英語の時だけ金ヶ崎の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_kanegasaki.js').then((m) => addEn(m.default)).catch(() => {});
import { sightPoint, cameraWallBlocked } from './battle_sight.js';
import { guardDrawCamera, drawGroundAt } from './render_camera.js';
import { gauss, enemyGroup as spawnEnemy, allyGroup, nm, centerOf, unitPos } from './bhelp.js';
import { KIT } from './b_nagashinojo.js';
import { clash } from './b_sekigahara.js';
import { depthStart, depthTick, depthBot } from './b_depth.js';
// 15分の構成（docs/oda15_plan_1108.md 8）：段の中身は kanegasaki/ に一段一ファイル
import * as k15Kosen from './kanegasaki/kosen.js';
import * as k15Shingari from './kanegasaki/shingari.js';
import * as k15Yoin from './kanegasaki/yoin.js';
import * as k15Hasami from './kanegasaki/hasami.js';
import { battleEvent, EVENT_RETREAT } from './battle_events.js';
import { goten, horiboriHeight, monomi } from './castle_parts.js';
import { fiveGoals } from './goals5.js';
import { buildCastlePlan, heightOf } from './castle_plan.js';
import { KANEGASAKI_PLAN, KANEGASAKI_HIGH_PLAN, KG_SHU as CASTLE, KG_NI as KAZ2, KG_TEZ as TEZUTSU, KG_PATHS, KG_SAKAMOGI } from './castles/kanegasaki.js';
import { demRelief, demDetail } from './dem.js';
import { buildHorse } from './units_model.js';
import { addDeck, addRamp } from './floors.js';
import { rockTuftShape } from './rock_shape.js';
import { leafTex } from './nature.js';
import { timeslipField } from './timeslip_field.js';
import { VIEW } from './viewport.js';   // 11/17 K365：innerWidth を毎コマ読まない（札を書き換えた後の配置のやり直しを避ける）
import { kgMore } from './oda_more_kg.js';   // K674 退き口の後の続きの段
import { loneGeneralTick } from './lone_general.js';   // K468：単騎の敵将を隊の中へ（cloud-26 の共通の手）
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K659 携帯の本物の兵の間引き（共通・上限を越える時だけ）
import { realCapOf } from './device_tier.js';
import { inViewSpot } from './spawn_sight.js';
import { KG_MOVE_LIM } from './kanegasaki/wide.js';   // 12/09 クラウドか K834 広げる時の動ける端
import { drainSteps } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { allyGroupK, enemyGroupK as enemyGroupK0 } from './bhelp.js';
import { buildCastlePlanK } from './castle_plan.js';
import { finalizeSimpleBatchK, finalizeKitBatchK } from './props.js';
import { clearedIds } from './cleared.js';
const maeKatta = (rt, id) => { try { return (typeof location === 'undefined' || !/[?&]k1832m=0(&|$)/.test(location.search)) && !rt.G?.lord && [...(clearedIds() || [])].includes(id); } catch (e) { return false; } };   // 12/31 雲JP30 K1832 ④：前の戦に勝った印（桶狭間の afterInou と同じ形・紙 docs/specs/k1832_mitsukuri_1231.md）
// 12/23 K104：右上の札は全戦共通の物を使う（?kg1223=0 で、この戦だけの前の札）
const KG_COMMON_HUD = typeof location === 'undefined' || !/[?&]kg1223=0/.test(location.search);
let kgDem = null;
useTerrain('dem_kanegasaki', (data) => { kgDem = data; });
// 足軽大将より上の身分で出た時は、一手を預かる
const HI = (rt) => !rt.G.lord && (rt.G.rank || 0) >= 3;
const SHO = [[130, 2], [90, 6], [30, 10], [-30, 14], [-100, 22], [-180, 34]];   // 笙の川（内陸から西の敦賀湾へ。流路は縮約）
const ROAD = [[-6, -176], [2, -110], [8, -50], [8, 12], [-10, 60], [-26, 104], [-54, 150], [-70, 176]];
// 橋の南の取付坂を渡り終えてから曲がる。地形と主力の進行に使う元の折れ点は保つ。
const RETREAT_ROAD = [...ROAD.slice(0, 4), [8, 22], ...ROAD.slice(4)];
// docs/layout-ref/fields.md 第三節の東の寄せ口。細かな道筋は復元。
// 疋田方面から湿地の南を通り、川の北で一の備へ合流する。退き道・城山の大きさは変えない。
const HIKIDA_ROAD = [[90, -14], [74, -18], [46, -26], [28, -38], [8, -50]];
const HIKIDA_FROM = { x: 88, z: -15 };
// 11/15 クラウドせ（K294・act bot 13:57/14:05）：疋田の道は (9,−47) から (50,−24) へ斜めに上がる急な帯で、帯と峠道の間（x12〜48）は歩けない山。
//   帯の上の兵が帯の外（峠道・川の側）の持ち場へ真っすぐ向かうと山に当たり、森可成が (26,−37)・(20,−41) で20秒止まった。帯の上では帯を北西へ下ってから行く（moveWay）。
const HIKIDA_STRIP = [[50, -24], [44, -27], [34, -33], [24, -39], [16, -44], [9, -47]];
const kgOnStrip = (x, z) => x > 11 && x < 56 && Math.abs(z - (-47 + 0.56 * (x - 9))) < 4;
function kgHikidaWay(army, u, want) {
  if (!want || u.isPlayer) return want;
  const p = u.pos;
  if (kgOnStrip(p.x, p.z) && !kgOnStrip(want.x, want.z) && want.x < p.x) {
    const w = HIKIDA_STRIP.find(q => q[0] < p.x - 2);
    if (w) { const o = u._kgWay || (u._kgWay = { x: 0, z: 0 }); o.x = w[0]; o.z = w[1]; return o; }
  }
  // 11/18 ノ三（act bot 01:53）：東の広場の新手 (84,−25) が南の行き先 (64,−11)・(61,−12) へ西の壁に阻まれ20秒止まった。先に南の (88,−18) へ出る。
  if (!u.isPlayer && want.z >= -24 && want.x > 50 && want.x < 80 && p.x >= 76 && p.x < 96 && p.z < -22.5 && p.z > -42) {
    const o = u._kgWay || (u._kgWay = { x: 0, z: 0 }); o.x = 88; o.z = -18; return o;
  }
  // 11/17 クラウドノ三（act bot 22:53・歩ける所を数えた）：帯の東の口は (54〜66,−22)。その南東の (56,−19) 等から帯の上の行き先 (41,−26)・(33,−33) へ真っすぐ向かうと山 (46〜58,−20) に当たり、朝倉の侍大将が20秒止まった。口 (62,−20)→(58,−23) を経て、帯の中 (50,−25) へ入る。
  if (!u.isPlayer && want.z < -22 && want.x > 30 && want.x < 64 && p.x >= 44 && p.x < 92 && !kgOnStrip(p.x, p.z)) {
    const o = u._kgWay || (u._kgWay = { x: 0, z: 0 });
    // 11/18 ノ三（act bot 00:4x）：東の広場 (x86〜, z−40〜−24) の新手は西の壁 (x62〜84,z−26〜−22) に阻まれ、(84,−25) で行き先 (60,−25) へ20秒止まった。先に南の (88,−18) へ出る。
    if (p.x >= 72 && p.z < -22.5) { o.x = 88; o.z = -18; return o; }
    // 11/18 ノ三（act bot 01:06）：境を x59 にすると (62,−20)→(58,−23) の道中で行き来し、侍大将が口 (55,−19) で20秒止まった → 口の幅 (x54〜) で分ける
    if (p.z > -22.5) { if (p.x < 54) { o.x = 62; o.z = -20; } else if (p.x >= 60) { o.x = 62; o.z = -24; } else { o.x = 58; o.z = -23; } return o; }   // 11/18 ノ三（act bot 07:22）：(62,−19) の侍大将が (43,−26) へ20秒止まった → 口の真ん中 (62,−24) を先に通す
    if (p.x >= 52) { o.x = 50; o.z = -25; return o; }
  }
  // 11/17 クラウドノ三（act bot 20:0x）：行き先が帯の縁の外 (15,−40) だと、森可成が (15,−43) で20秒止まった。帯の上の者の近い行き先は帯の芯へ寄せる。
  if (kgOnStrip(p.x, p.z) && !kgOnStrip(want.x, want.z) && want.x > 9 && want.x < 56 && Math.hypot(want.x - p.x, want.z - p.z) < 8) {
    const o = u._kgWay || (u._kgWay = { x: 0, z: 0 }); o.x = want.x; o.z = -47 + 0.56 * (want.x - 9); return o;
  }
  // 11/17 クラウドノ三（act bot 23:52・歩ける所を数えた）：帯の北の谷 (x16〜34・z−66〜−50) は帯と壁で隔たれ、西の端 (x6〜8) を回ってだけ帯の下の端へ出られる。
  //   そこから帯の行き先 (14,−43)・(16,−38) へ真っすぐ向かった朝倉の足軽・侍が (25,−53)・(22,−54) で20秒止まった。(7,−61)→(6.5,−50) を経由させる。
  if (want.z > -50 && want.x < 30 && p.z < -49 && p.z > -70 && p.x > 4 && !kgOnStrip(p.x, p.z)) {
    const o = u._kgWay || (u._kgWay = { x: 0, z: 0 });
    if (p.x > 13) { o.x = 14; o.z = -65; return o; }
    const sp = (u.id % 7 - 3) * 0.5;   // 11/18 ノ三：8人の槍組が (8,−53) で一点に重なった（act bot 01:24）→ 幅を ±0.8 から ±1.5 へ   // 細い廊下 (x5〜9) に一点で詰まらないよう、経由点を少しずつずらす
    // 11/27 k365-01（携帯の act：殿の寄せが (7,−61) に着いた後も p.z<−58 のまま同じ点を指され、段の終わりまで動かなかった）：着いたら廊下の上 (6.5,−52) へ
    if (p.z < -58) { if (Math.abs(p.x - 7 - sp) < 1.6 && p.z > -62.5) { o.x = 6.5 + sp * 0.4; o.z = -52; return o; } o.x = 7 + sp; o.z = -61; return o; }
    // 出口は (10,−47)：x が 8.6 を越えれば下の「帯の下の端」の経由（16,−44）が受け継ぐ（x7 のままだと東の壁 (10,−45) へ突き当たって詰まった）
    if (p.x < 11) { o.x = 10; o.z = -47 + sp; return o; }
  }
  // 帯の下の端（x9〜13・z−50〜−42）から南へ向かう者は、東の山の角を避けて先に峠道（x8）へ寄る（act bot 14:11 で朝倉の侍大将が (10,−46) で止まる5回）。
  if (p.x > 8.6 && p.x < 13 && p.z > -50 && p.z < -41 && want.z > p.z + 2 && want.x < 14) {
    const o = u._kgWay || (u._kgWay = { x: 0, z: 0 }); o.x = 8; o.z = Math.min(want.z, -39); return o;
  }
  // 11/17 クラウドノ三（act bot 19:53）：帯の下の端 (10,−46) から東の (16,−42) へ真っすぐ向かうと山の角に当たり、森可成が20秒止まった。帯の中の点 (16,−44) を経てから行く。
  if (p.x > 8.6 && p.x < 14 && p.z > -50 && p.z < -39.5 && ((want.x >= 14 && want.z > p.z + 1) || (want.x >= 11.5 && want.x < 20 && want.z < -41 && want.z > -45))) {   // 11/18 ノ三（act bot 16:24）：(10,−41)→(12,−42) の近い行き先でも山の角に当たり侍が20秒止まった。11/19 ノ三（act bot 04:58）：(11,−41)→(15,−43) の足軽も止まったので x20 まで広げた
    const o = u._kgWay || (u._kgWay = { x: 0, z: 0 }); o.x = 16; o.z = -44; return o;
  }
  return want;
}
// 11/15 クラウドせ（K294・act bot の見張り 17:27）：逃げる兵は真っすぐ fleeDir へ走り、すぐ先が歩けない斜面（疋田の帯の上の端 (46,−22)・峠道の西の山 (−19,−96)・
//   北の山裾 (12,−131)）だと、そこで何百秒も立ち尽くした（同じ兵が 137〜648 秒）。逃げる先の三歩・六歩が歩けない時は、向きを左右へ少しずつ振って
//   歩ける筋を選ぶ（一秒に一度だけ選び直す）。どの向きも塞がれていれば元の行き先のまま。
const KG_FLEE_TURN = [0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1];
function kgFleeWay(army, u, want) {
  const W = army.world;
  if (!want || u.isPlayer || !W?.walkable) return want;
  const p = u.pos, dx = want.x - p.x, dz = want.z - p.z, d = Math.hypot(dx, dz);
  if (d < 1.5) return want;
  const o = u._kgFlee || (u._kgFlee = { x: 0, z: 0, t: -1, a: null });
  if (army.time < o.t) return o.a == null ? want : o;
  o.t = army.time + 1;
  const ok = (ax, az) => W.walkable(p.x + ax * 3, p.z + az * 3) !== false && W.walkable(p.x + ax * 6, p.z + az * 6) !== false;
  const fx = dx / d, fz = dz / d;
  if (ok(fx, fz)) { o.a = null; return want; }
  const r = Math.max(8, Math.min(d, 14));
  for (const a of KG_FLEE_TURN) {
    const c = Math.cos(a), sn = Math.sin(a), ax = fx * c - fz * sn, az = fx * sn + fz * c;
    if (ok(ax, az)) { o.a = a; o.x = p.x + ax * r; o.z = p.z + az * r; return o; }
  }
  o.a = null; return want;
}
// 12/31 クラウド aimi（全戦の道案内の抜け探し・紙 docs/specs/michi_nuke_1231.md）：峠道の抜け口は山の間の x6〜9 だけ、道の真ん中 (0〜2,−90) にも小岩が在り、
//   柵の北の (5,−60)・(0,−95) から真っすぐ南へ向かう朝倉の追手が岩に当たって五分余り止まり、川の砦と狭路の砦へ届かなかった（本人は敵0で立つ）。
//   十四m 先までに歩けない所が在れば、見通せる退き道の点へ寄り、道の上では道沿いに八m ずつ進む（本人の▼の kgVia と同じ考え・一人一秒に一度）。?k1756kg=0 で前
// 01/01 今の main で描かず 14 本量ると、兵の道沿い歩き・止まった追手の下らせ・木戸の扉を開き切る三つで追手が砦へ届き、達成が 8/10 → 4/14 に減った（切ると 4/4）
//   → 道の三つは全部 既定は切（兵の道 ?k1756kg=1・本人の▼ ?k1756kv=1・湧き oda_more_kg.js ?k1756kf=1 で入）。三つを切ると 4/4。▼の直しを入れた時は東の尾根で柵に着けず時切れが一本出た
export const K1756KG = /[?&]k1756kg=1(&|$)/.test(globalThis.location?.search || '');
const K1756KV = /[?&]k1756kv=1(&|$)/.test(globalThis.location?.search || '');
// 峠道の柵：木戸の西の柱と扉 (x5.8) の西は袋（歩ける地面の写しには出ない）。口は x6.3〜9.4 なので、ここだけ塞がりに数え、道の芯を口の真ん中 x7.8 へ寄せる
const kgSaku = (x, z) => x > 1.5 && x < 6.3 && z > -60.5 && z < -57.2;
const kgWX = (z) => (z > -63 && z < -52 ? 7.8 : kgRoadX(z));
const kgLine = (W, ax, az, bx, bz, max = 99) => {
  const dx = bx - ax, dz = bz - az, d = Math.sqrt(dx * dx + dz * dz), n = Math.min(d, max);
  for (let r = 1; r < n; r += 1) if (W.walkable(ax + dx * r / d, az + dz * r / d) === false || kgSaku(ax + dx * r / d, az + dz * r / d)) return false;
  return true;
};
// 疋田の道の東から西の並び（東の広場の北の隅 → 広場の南 → 帯の口 → 帯 → 峠道）。広場の北の隅 (113,−44) に残った疋田の二人が山へ真っすぐ向かって止まり、
//   「峠道で朝倉勢を迎え撃て」が六百二十秒終わらなかった
const KG_HIKIDA = [[9, -47], [16, -44], [24, -39], [34, -33], [44, -27], [50, -24], [56, -22.5], [62, -20.5], [74, -18], [88, -18], [118, -36]];
const KG_ROAD_DZ = [0, 4, -4, 8, -8, 13, -13, 19, -19, 26, -26, 34, -34];
function kgOut(W, p, o, t) {
  for (let r = 1.5; r < 6.1; r += 1.5) for (let k = 0; k < 12; k++) {
    const x = p.x + Math.sin(k * Math.PI / 6) * r, z = p.z + Math.cos(k * Math.PI / 6) * r;
    if (W.walkable(x, z) !== false && W.walkable(x + 1, z) !== false && W.walkable(x - 1, z) !== false && W.walkable(x, z + 1) !== false && W.walkable(x, z - 1) !== false && !kgSaku(x, z)) { o.x = x; o.z = z; o.on = o.esc = true; o.escT = t + 6; return true; }
  }
  return false;
}
function kgRoadWay(army, u, want) {
  if (!K1756KG || !want || u.isPlayer || !army.world?.walkable) return kgHikidaWay(army, u, want);
  const W = army.world, p = u.pos, o = u._kgRoad || (u._kgRoad = { x: 0, z: 0, t: -1, on: false, out: 0, esc: false, escT: 0 });
  // 歩けない際に押し出された者は、どの線も塞がって見えて動けない → 先に一番近い広い所（回りも歩ける。六m まで）へ出る
  if (o.esc) { if (Math.abs(o.x - p.x) + Math.abs(o.z - p.z) > 0.8 && army.time < o.escT) return o; o.esc = o.on = false; o.t = -1; }
  if (!(army.time < o.out)) {
    o.out = army.time + 1;
    if (kgSaku(p.x, p.z) && p.x < 5.8) { o.x = 6.9; o.z = -62.2; o.on = o.esc = true; o.escT = army.time + 6; return o; }   // 扉の裏の袋からは北へ出て口へ回る
    if (W.walkable(p.x, p.z) === false && kgOut(W, p, o, army.time)) return o;
  }
  const w0 = kgHikidaWay(army, u, want);
  if (w0 !== want) {   // 帯の下の端で山の角 (10,−46) に掛かった者は、先に角の西 (8,−47.5) へ下りる
    if (p.x > 9 && p.x < 13 && p.z > -50 && p.z < -43 && w0.x < 9) { w0.x = 8; w0.z = -47.5; }
    return w0;
  }
  if (army.time < o.t) return o.on ? o : want;
  o.t = army.time + 1; o.on = false;
  if (kgLine(W, p.x, p.z, want.x, want.z, 14)) return want;
  if (p.x > 14 && want.x < p.x - 8) for (const q of KG_HIKIDA) {
    if (q[0] < want.x - 3) continue;
    if (q[0] > p.x + 7) break;
    if (Math.abs(q[0] - p.x) + Math.abs(q[1] - p.z) > 2 && Math.abs(q[0] - p.x) < 45 && kgLine(W, p.x, p.z, q[0], q[1])) { o.x = q[0]; o.z = q[1]; o.on = true; return o; }
  }
  const sg = want.z >= p.z ? 1 : -1, sp = ((u.id || 0) % 5 - 2) * 0.5, x0 = kgWX(p.z);
  if (Math.abs(p.x - x0) < 3) {
    for (const r of [8, 5, 3]) {
      const z = Math.abs(want.z - p.z) < r ? want.z : p.z + sg * r, x = kgWX(z) + (z > -63 && z < -52 ? sp * 0.4 : sp);
      if (Math.abs(z - p.z) > 1 && kgLine(W, p.x, p.z, x, z)) { o.x = x; o.z = z; o.on = true; return o; }
    }
  }
  for (const k of KG_ROAD_DZ) {
    const z = p.z + sg * k, x = kgWX(z);
    if (Math.abs(x - p.x) < 60 && Math.abs(x - p.x) + Math.abs(z - p.z) > 1.5 && kgLine(W, p.x, p.z, x, z)) { o.x = x; o.z = z; o.on = true; return o; }
  }
  if (Math.abs(want.x - p.x) + Math.abs(want.z - p.z) > 8 && kgOut(W, p, o, army.time)) return o;   // どの点へも線が通らない窪み
  return want;
}
const HIKIDA_FACING = Math.atan2(8 - HIKIDA_FROM.x, -34 - HIKIDA_FROM.z);
// 敦賀市の城跡案内では湿地は天筒山の東南。城間を直した後も西麓へ残っていた位置を直す。
// 実際の湿地はこの局地戦の外。兵が戦う西麓へ代わりの沼を置かない。
// 出所：https://www.city.tsuruga.lg.jp/uploaded/attachment/8703.pdf
const NAKAIKEMI = { x: TEZUTSU.x + 46, z: TEZUTSU.z + 64, r: 26 };
// 港町・川南の在所・金前寺周辺の暮らしを縮めて復元する。
// 金前寺の現在地の堂は江戸期の再建。元亀の堂の位置・姿・民の人数は推定。
// 参照：https://tsuruga-kanko.jp/spot/shrines_temples/konzenji/
// 川南の民は同じ岸を逃げ、城山の民だけ西の既存の浅瀬へ下る。
// 西の湾岸・中池見湿地・殿の板橋を避け、兵の退き道を塞がない。
const KG_PEOPLE_PATHS = [
  [[66, 40], [72, 56], [82, 76], [84, 110], [84, 146], [84, 174]],
  [[-58, 52], [-82, 46], [-116, 46], [-166, 46]],
  [[24, -92], [0, -96], [38, -86], [-28, -78], [30, -68], [-36, -58],
    [-50, -10], [-50, 0], [-50, 36], [-82, 46], [-116, 46], [-166, 46]],
];
const kgPeopleRoute = (i) => KG_PEOPLE_PATHS[i].slice(1).map(([x, z]) => ({ x, z }));
const KG_CIVILIAN_BANDS = [
  { x: 66, z: 40, kinds: ['townsman', 'merchant', 'woman', 'child', 'elder'], route: kgPeopleRoute(0) },
  { x: -58, z: 52, kinds: ['farmer', 'farmer', 'woman', 'child', 'elder'], route: kgPeopleRoute(1) },
  { x: 24, z: -92, kinds: ['monk', 'monk', 'woman', 'farmer'], route: kgPeopleRoute(2) },
  // 一の備の西で荷駄を捨てた小者。荷車の脇から西の浅瀬へ逃げる（持ち場から見える）。
  { x: -11, z: -45, kinds: ['farmer', 'farmer', 'elder'], route: [[-20, -40], [-30, -24], [-38, -10], [-50, 0], [-50, 36], [-82, 46], [-116, 46], [-166, 46]].map(([x, z]) => ({ x, z })) },
];
// 殿の三つの備（持ち場）と、そこで向く向き（北 = Math.PI）
// 一の備は登城道の肩より十二歩南の緩い麓。札を追って急斜面へ登らせない。
// 一の備の左手前の若葉の雑木（ナラ・クヌギ）。退き道・登城道と槍の組の場は外す。
// 25秒の時の肩越しは東（天筒山の斜面）を向く。その右手前の若葉の木も足す（10/28 点付け）。
const KG_FRONT_TREES0 = [[-15, -33], [-17, -42], [-12, -50], [-24, -38], [33, -25], [29, -15], [18, -53], [26, -48.5], [33, -44], [41, -39]];
// 25秒の時の持ち場（8,-30 あたり）から東北東を向く肩越しの正面：疋田の道の上下の斜面に若葉の雑木を（10/28 点付け）。
// 道（疋田の道・退き道）の踏み跡は空ける。
const KG_VIEW_TREES = [[14, -12], [18, -16], [22, -11], [26, -17], [30, -9], [34, -14], [21, 9], [27, 11], [36, 7], [41, -4], [24, -22], [16, -20], [31, -22], [38, -18], [14, 8], [18, 14], [32, 15]]
  .map(([f, s]) => [Math.round((8 + 0.88 * f + 0.47 * s) * 10) / 10, Math.round((-30 - 0.47 * f + 0.88 * s) * 10) / 10])
  .filter(([x, z]) => distToPolyline(x, z, HIKIDA_ROAD) > 4.5 && distToPolyline(x, z, ROAD) > 5);
const KG_FRONT_TREES = [...KG_FRONT_TREES0, ...KG_VIEW_TREES];   // 疋田の道（6歩）を空け、道の上の柵のすぐ上へ
// 退き口の朝の薄曇り（10/30）：日差しは弱く東の低い所から、空と地の照り返しで日陰の具足を持ち上げる。
// 開戦後に昼の見え方が当て直されても崩れないよう、見え方の作りそのものへ値を入れる。光と絵は増やさない。
function kgOvercastMorning(W) {
  if (W.kgLookOf) return;
  const lookOf = W.kgLookOf = W.lookOf.bind(W);
  W.lookOf = (key) => {
    const L = lookOf(key);
    if (key !== 'day' && key !== 'morning' && key !== 'noon' && key !== 'afternoon') return L;
    // 11/3 b100（点付け：霧で白くかすむ）：霞を白い灰から、遠い杉山の青みの緑灰へ沈める（見通しの長さは共通のまま。色だけ）
    L.sky.setHex(0xaab7bd); L.fog.setHex(0x84918c); L.top.setHex(0x7a8fa0);
    L.sun.setHex(0xebe7df); L.sunI = 1.22;
    // 10/30 vis_f：照り返しを土の暗い茶にし、若草の野を黄緑の一枚に白く飛ばさない（光の値だけ）。
    L.hemiSky.setHex(0xc8d0d2); L.hemiGround.setHex(0x584f3e); L.hemiI = 2.0 * (W.def.dayBounce || 1);
    L.sunDir.set(75, 42, 30).normalize();   // 東（＋横）のやや南、朝の低い日
    L.cover = 0.74; L.cloud = 0.3; L.glowK = 0.04; L.glow.setHex(0xfff0dc); L.vis = 560;
    L.grade.exposure = 1.08; L.grade.saturation = 0.84; L.grade.contrast = 1.14; L.grade.wb = 0.22;
    return L;
  };
  // 空の写真も曇りの雲（一枚を差し替えるだけ）。
  const setSkyPhoto = W.setSkyPhoto && W.setSkyPhoto.bind(W);
  if (setSkyPhoto) W.setSkyPhoto = (key, mood) => setSkyPhoto(key === 'day' || key === 'noon' || key === 'afternoon' ? 'after' : key, mood);
}
// 登城道の麓の木戸：金ヶ崎城の大手の外構え（位置・形は推定）。一の備から正面に、城の入口の冠木門と柵を見せる。
// 柵は斜面に沿って短く切り、一束にまとめる。設営時に一度だけ。
function kgFootGate(...a) { return drainSteps(kgFootGateK(...a)); }
function* kgFootGateK(rt) {
  // 11/2 点付け（金ヶ崎76）：木戸と柵は持ち場の九歩先で、その奥の坂の乱戦を隠していた。坂の上へ十一歩上げ、乱戦の後ろに置く。
  const W = rt.world, gx = 8, gz = -58;
  rt.scene.add(kabukimon(W, gx, gz, 4.4, 0, { openFlat: K1756KG })   /* 12/31：斜めに開いた扉の板が口を二・六m に狭め、追手十二人が扉の裏の袋に溜まった → 直角まで開く（四・三m） */);
  const batch = makeSimpleBatch();
  for (const [ax, az, bx, bz] of [[-6, gz + 1, gx - 2.4, gz], [gx + 2.4, gz, 22, gz - 2]]) {
    yield 1; const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.6));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      palisade(W, [ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1], { h: 2.1, solid: true, batch });
    }
  }
  // 疋田の道の山側に沿う城の柵（25秒の肩越しの正面の斜面。位置は推定）。所々を空けて兵の抜け道を残す。
  const slope = [[16, -49.4], [30, -41], [42, -33]];
  for (let k = 0; k < slope.length - 1; k++) {
    yield 1; const [ax, az] = slope[k], [bx, bz] = slope[k + 1];
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.6));
    for (let i = 0; i < n; i++) {
      if (i % 3 === 2) continue;
      const t0 = i / n, t1 = (i + 1) / n;
      palisade(W, [ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1], { h: 2.1, solid: true, batch });
    }
  }
  yield* finalizeSimpleBatchK(rt, batch);
}

const LINES = [
  { x: 8, z: -34, r: 12, name: '一の備（金ヶ崎の麓）', mark: '一の備', at: '金ヶ崎の麓の一の備', hold: '麓の一の備で朝倉の先手を止めよ' },
  // 橋の南の取付坂は z=22 まで。輪の北端も渡り終えた岸へ置く。
  // 11/5 kanegasaki_re（BQ）：二の備・三の備は味方が前もって柵を結った砦（kgForts）
  { x: 2, z: 32, r: 9, name: '笙の川の砦', mark: '川の砦', at: '笙の川の南の砦', hold: '川の砦の柵で騎馬の追手を止めよ' },
  { x: -22, z: 102, r: 11, name: '狭路の砦', mark: '狭路の砦', at: '南の狭路の砦', hold: '狭路の砦で朝倉の後続を止めよ' },
];
const RETREAT_T = 230;    // 守備四分弱と最後の合流で、四〜七分を目安にする（11/4 jin：三つの備の守りを詰めたのに合わせて 300 → 230）。
// 金ヶ崎を攻める段から、浅井の離反の知らせまでの秒（docs/battle_events_1101 の8：目的が「攻める」から「逃げる」へ変わる）
const KG_BETRAY_T = 12;
// K365 クラウド 11/19 司令塔「12分以内に・中学生 bot でも」：旗の内で守る秒は段の六割→四割半。初めての人が旗を出入りして一の備が三百秒に延びた（中学生 bot 989秒）
const KG_IN_RATE = 0.45;
const AZAI_LOOK = { armor: 0x2b2b2e, lace: 0x3a4a6a, cloth: 0x45464c, flag: 'azai' };
// 名のある大将を遠くに置く（頭上に名前）。戦の場には寄せない。浅井長政は北近江の小谷で、退き道の近くには置かない（離反は使番の知らせだけ）。
function kgNamedFar(...a) { return drainSteps(kgNamedFarK(...a)); }
function* kgNamedFarK(rt) {
  const F = rt.flags;
  if (F.yoshikage) return;
  F.yoshikage = yield* enemyGroupK0(rt, { fixed: true, faction: 'asakura', name: '朝倉義景の本隊', anchor: { x: -8, z: -160 }, facing: 0, width: 4, aggro: 0, noRout: true },
    dress([{ type: 'busho', n: 1, o: { name: '朝倉義景', invuln: true, horse: true } }, { type: 'samurai', n: 4 }], ASAKURA)); // K324：名のある武将は馬に（遠くの本隊・野の陣）
  // 11/4 jin（AV7）：総大将は後方の本陣で床几に座る（寄せられる・動くと立つ。army_anim）
  for (const u of F.yoshikage.units) if (u.type === 'busho') u._crouch = true;
}
const K1756O1 = !/[?&]k1756o1=0(&|$)/.test(globalThis.location?.search || '');   // K1756 O1 の直し（12/29 K1794 で既定は入・?k1756o1=0 で前）
// K1756-77（b2）：戦場に信長の姿が無く、退くのが見えなかった。始めは一の備の後ろ（西寄り）に旗本を置き、浅井の離反の後に若狭の道へ退く。?k1756b2=0 で前
const K1756B = !/[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '');
const NOBU_FROM = { x: -10, z: -40 }, NOBU_TO = { x: -44, z: 168 };
const K1756KR = !/[?&]k1756kr=0(&|$)/.test(globalThis.location?.search || '');   // 12/31 援軍の将が山で止まり三将がそろわない（kgReinforce）
const KUTSUKI = { x: -56, z: 150, r: 14 };    // 若狭へ向かう道（信長で遊ぶ時の退き先）                   // 主力が退ききるまでの秒（はじめから）

// 道を外れた時はまず近い道へ戻し、道に乗ってから南の折れ点へ進む。
// 札と遊び手で同じ筋を使う。返す座標は開幕に用意した物を使い回す。
function retreatWay(rt, goal, p = rt.player.u.pos, out = rt.flags.retreatWay) {
  out.x = goal.x; out.z = goal.z;
  // 二の備の輪は橋の上まで届く。輪へ入っても、南の取付坂までは道順を省かない。
  const onBridge = p.z >= 2 && p.z < 22 && Math.abs(p.x - 8) < 3 && goal.z >= 22;
  // 旗の緯度を越えていても、山腹なら先に道へ戻す。輪の端の急坂も到着扱いにしない。
  const onRoad = distToPolyline(p.x, p.z, RETREAT_ROAD) <= 4 && rt.world.slopeTan(p.x, p.z) <= 0.55;
  if (!onBridge && onRoad && (Math.hypot(p.x - goal.x, p.z - goal.z) < (goal.r || 6) || p.z >= goal.z)) return out;
  let best = Infinity, segment = 0, fraction = 0;
  for (let i = 0; i < RETREAT_ROAD.length - 1 && RETREAT_ROAD[i][1] < goal.z; i++) {
    const a = RETREAT_ROAD[i], b = RETREAT_ROAD[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
    const limit = Math.min(1, (goal.z - a[1]) / dz);
    const t = Math.max(0, Math.min(limit, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (dx * dx + dz * dz)));
    const x = a[0] + dx * t, z = a[1] + dz * t;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < best) { best = d; segment = i; fraction = t; out.x = x; out.z = z; }
  }
  // 道の中心のすぐそばでは先へ案内する。肩の勾配だけで足元の投影点を
  // 返すと、一歩以内で到着扱いになり、坂から下りる操作も止まってしまう。
  if (best > 4 || !onRoad && best > 1) return out;
  let left = 12;
  for (let i = segment; i < RETREAT_ROAD.length - 1; i++) {
    const a = RETREAT_ROAD[i], b = RETREAT_ROAD[i + 1], dx = b[0] - a[0], dz = b[1] - a[1];
    const length = Math.hypot(dx, dz), start = i === segment ? fraction : 0;
    const limit = Math.min(1, (goal.z - a[1]) / dz);
    const t = Math.min(limit, start + left / length);
    out.x = a[0] + dx * t; out.z = a[1] + dz * t;
    left -= (t - start) * length;
    if (left <= 0.000001 || limit < 1 || out.z >= goal.z) break;
  }
  return out;
}

// 案内点は十二歩先へ動くが、札には次の旗までの残り道のりを出す。
// 道から離れた分と曲がり角も数え、道を進めば距離が減るようにする。
function retreatDistance(rt, goal) {
  const p = rt.player.u.pos;
  const direct = Math.hypot(p.x - goal.x, p.z - goal.z);
  if (direct < goal.r) return 0;
  if (p.z >= goal.z) return Math.max(0, direct - goal.r);
  let best = Infinity, remaining = direct, along = 0, goalX = goal.x, goalZ = goal.z;
  for (let i = RETREAT_ROAD.length - 2; i >= 0; i--) {
    const a = RETREAT_ROAD[i], b = RETREAT_ROAD[i + 1];
    if (a[1] >= goal.z) continue;
    const end = Math.min(1, (goal.z - a[1]) / (b[1] - a[1]));
    const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
    const ex = a[0] + dx * end, ez = a[1] + dz * end;
    along += Math.hypot(goalX - ex, goalZ - ez);
    const t = Math.max(0, Math.min(end, ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (length * length)));
    const gap = Math.hypot(p.x - a[0] - dx * t, p.z - a[1] - dz * t);
    if (gap < best) { best = gap; remaining = gap + (end - t) * length + along; }
    along += end * length; goalX = a[0]; goalZ = a[1];
  }
  return Math.max(0, remaining - goal.r);
}

// 三つ盛木瓜と織田の木瓜をそろえ違えない。味方に藍・紺を使わない（見分けは敵の頭上の印だけ。10/28 kaito）。
const ASAKURA = { armor: 0x33291f, lace: 0x7a5a2a, cloth: 0x66513b, flag: 'asakura' };
// 12/13 クラウドか（全アカウント最優先・重さ）：_f19 描かず iPhone 見なし 540秒で、追手・援けを一コマで全員組む跳ね（3.1秒 110ms・15秒 89ms・272秒 104ms・295秒 103ms・480秒 74ms）。
//   名のある将は作り置き（namedLater）・残りの兵は一コマ二人ずつ（queueSpawn）。数・姿・出る時は同じ。?k1213kg=0 で前
const K1217KGN = !(typeof location !== 'undefined' && /[?&]k1217kgn=0/.test(location.search));
const K1217KGS = !(typeof location !== 'undefined' && /[?&]k1217kgs=0/.test(location.search));
const K1217KGF = !(typeof location !== 'undefined' && /[?&]k1217kgf=0(&|$)/.test(location.search));
// K104（12/24 クラウド Kaito）：殿の追手は峠道の 120m 先に縦隊で組むのに、共通の「新手は陣・端の群れから歩かせる」（spawn_hide.js）が
//   西の端 (-90,-93) へ移し直し、峠道との間の山に阻まれて谷 (-50,-90) で止まっていた（川の砦の段で 100m 内の敵が 3〜9人）。
//   組む所が画面に映らない（か 120m より先の）時は、その峠道からそのまま下らせる。?k104kg=0 で前
// 12/27 金ヶ崎の持ち主（K582）：?try=1 の裏のままで、皆の版では池田・明智の手が西の山で止まり、三将がそろわず退き口で必ず負けた（act bot）→皆の既定へ。?k104kg=0 で前
const K104KG = !(typeof location !== 'undefined' && /[?&]k104kg=0/.test(location.search));
const K1213KG = !(typeof location !== 'undefined' && /[?&]k1213kg=0/.test(location.search));
// 12/24 K1433：一の備の接敵の呼び水と、期限切れの段の固まりの直し（?try=1 で ?k1433kg=0 なら前）
const K1433KG = !(globalThis.__k71off ? globalThis.__k71off('k1433kg') : typeof location !== 'undefined' && /[?&]k1433kg=0/.test(location.search));
const ODA = { cloth: 0x3a3026, flag: 'oda' };
const TOKUGAWA = { armor: 0x26262a, lace: 0x2e2a26, cloth: 0x2f2d2a, flag: 'tokugawa' };
// 杉板の赤みを落とし、雨で灰茶に褪せた板と差し替えた明るい板を混ぜる。
const KG_ROOF_COLORS = [0x756d5c, 0x696252, 0x8a7c65, 0x726655];
// 足軽の鎧下は柿渋の茶、陣笠は赤茶の漆。形と材質は既存の貸し具足を使う。
const dress = (list, lk) => list.map((s) => ({ ...s, o: { ...lk,
  ...(['ashigaru', 'bow', 'gun'].includes(s.type) ? { cloth: 0x4a3b2a, hatColor: 0x713c2c } : {}), ...(s.o || {}) } }));
// 戦える残兵を、退き道・崩れの判定と同じ条件で数える。
const kgActive = (u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.noTarget;
// 持ち場へ来た残敵だけを選ぶ。守備のピンで城山や遠い控えへ追い出さない。
function kgNearestFoe(rt) {
  const F = rt.flags, L = LINES[F.line || 0], p = rt.player.u.pos;
  if (rt.t < F.signNext && F.signLine === F.line && F.signStep === F.step &&
      (!F.signTarget || kgActive(F.signTarget) && !F.signTarget.invuln && !F.signTarget.dying && !F.signTarget.downed &&
      kgInHold(L, F.signTarget.pos.x, F.signTarget.pos.z) && kgGuidePointAllowed(rt, F.signTarget.pos))) return F.signTarget;
  F.signNext = rt.t + .25; F.signLine = F.line; F.signStep = F.step;
  let chosen = null, best = Infinity;
  for (const u of rt.army.units) {
    if (u.team !== 1 || !kgActive(u) || u.invuln || u.dying || u.downed || u.isStruct || u.civ ||
        !kgInHold(L, u.pos.x, u.pos.z) || !kgGuidePointAllowed(rt, u.pos)) continue;
    const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
    if (d < best) { best = d; chosen = u; }
  }
  F.signTarget = chosen;
  return chosen;
}
// 11/7 fixc0422 九2：備の持ち場は旗の周りと、旗から来た道を三十歩戻るまで（追手の来る側）。
//   味方の槍組は橋の南詰・谷の口で追手と打ち合うのに、旗の十七歩の外を「持ち場の外」としていて、主人公は旗で見ているだけだった。
const K1211KG = !/[?&]k1211kg=0(&|$)/.test(globalThis.location?.search || '');
const kgInHold = (L, x, z) => Math.hypot(x - L.x, z - L.z) <= L.r + 8 ||
  z < L.z && z >= L.z - 30 && distToPolyline(x, z, ROAD) <= 9;
// 休む場所も回避先も、道沿いの歩ける足場から選ぶ。斜面の味方を追って山腹へ登らせない。
function kgSafeFoot(rt, x, z) {
  const p = rt.player.u.pos, L = LINES[rt.flags.line || 0], W = rt.world;
  if (!(W.walkable(x, z) && !W.inWaterAt(x, z) && W.slopeTan(x, z) <= 0.55)) return false;
  // 11/10 関所：開幕の攻め（kosen）は峠へ押す段。一の備より北を禁じると、bot が峠の朝倉勢を突けず坂の上で立ち尽くして倒れた。
  if (rt.flags.k15Kosen === 'on') return true;
  return distToPolyline(x, z, ROAD) <= Math.max(8, distToPolyline(p.x, p.z, ROAD)) &&
    (kgInHold(L, x, z) || Math.hypot(x - L.x, z - L.z) <= Math.hypot(p.x - L.x, p.z - L.z));
}
const kgGuidePointAllowed = (rt, point) => kgSafeFoot(rt, point.x, point.z);
// 一時退避の点は備の旗ではない。味方がいない空き地を「味方の列」と呼ばない。
function kgRetreatLabel(rt, reached) {
  const F = rt.flags;
  if (rt.G.lord || F.fleeing || F.step === 2 || F.step === 4) {
    const goal = rt.G.lord || F.fleeing ? KUTSUKI : LINES[F.line];
    return rt.distTo(goal) < goal.r ? '旗の下で来た道へ槍を向けよ' : `${goal.mark || '退き口'}へ退け`;
  }
  if (reached) return `${LINES[F.line || 0].mark}で構え、追手へ槍を向けよ`;
  const cue = rt.hud.retreatGuide, ally = cue?.ally;
  return ally && kgActive(ally) && Math.hypot(ally.pos.x - cue.x, ally.pos.z - cue.z) < 8
    ? '近くの味方の後ろへ下がれ' : '敵から少し離れて構えよ';
}
// 手当てや構えの操作は残し、正式な退却の同じ命令だけを一つにする。
function kgRepeatedRouteOrder(rt, action, task) {
  const F = rt.flags;
  if (rt.over || F.ending || rt.hud.retreatGuide?.treatment ||
      !(rt.G.lord || F.fleeing || F.step === 2 || F.step === 4)) return false;
  return /へ退け$/.test(action) && task.startsWith(action + '・あと') &&
    /^\d+m/.test(task.slice(action.length + 3));
}
// 密集した時だけ視点を少し引く。近い得物は既存の描画時の透かしに任せる。
// 共通の視点補正より前に高さを渡し、地形と壁の判定もそのまま使う。
function retreatView(rt) {
  const P = rt.player, F = rt.flags, updateCamera = P.updateCamera;
  const allyFade = P.allyFade;
  const pull = rt.def.camPull || 0;
  F.nearLift = 0;
  const cameraMeasure = {};
  P.updateCamera = (dt, camera) => {
    const goal = !rt.over && P.u.alive && S.view !== 'first' && (P.crowd || 0) > 5 ? 1 : 0;
    F.nearLift += (goal - F.nearLift) * Math.min(1, dt * (S.reduceMotion ? 8 : 2));
    P.crowdLift = Math.max(P.crowdLift || 0, F.nearLift);
    rt.def.camPull = pull + F.nearLift;
    updateCamera.call(P, dt, camera);
    // 低画質の描く斜面も調べ、手前の四隅を土の上へ保つ。
    if (guardDrawCamera(rt.world, camera, cameraMeasure) > 0) P.camPos.copy(camera.position);
    F.fallenHorseTick?.(camera);
    rt.def.camPull = pull;
  };
  // 道を走る使番は戦う兵の一覧に入らないので、同じ透かしへ二騎だけ渡す。
  // 描いた後は allyFade(null) が元へ戻す。
  P.allyFade = (camera) => {
    allyFade.call(P, camera);
    if (!camera) return;
    for (const c of rt.couriers || []) {
      const dx = c.m.position.x - camera.position.x, dz = c.m.position.z - camera.position.z;
      if (!c.m.visible || Math.abs(c.m.position.y + 1.5 - camera.position.y) > 3) continue;
      // 人馬の中へ視点が入った時は全体を避け、透けた具足の内側を見せない。
      // 復元は共通の allyFade(null) が描き終わりに行う。
      const distance2 = dx * dx + dz * dz;
      if (distance2 < 2.4 * 2.4) P.hideNearFlag(c.m);
      // 少し離れた使番は実体を保つ。顔や具足の内側を透かさない。
    }
  };
  return () => { P.allyFade(null); P.allyFade = allyFade; P.updateCamera = updateCamera; rt.def.camPull = pull; };
}
// 母衣は共通の細長い仕立てを使う。金ヶ崎だけの古い袋を重ねない。
// 既存の和鞍と鐙は残し、鞍の縁に明るい緒を添える。
function retreatCouriers(rt) {
  const tackGeo = new THREE.TorusGeometry(0.27, 0.018, 4, 12, Math.PI);
  const tackMat = new THREE.MeshStandardMaterial({ color:0xa28b62, roughness:1 });
  rt.flags.sceneryResources.push(tackGeo, tackMat);
  for (const c of rt.couriers || []) for (const z of [-0.22, 0.25]) {
    const rim = new THREE.Mesh(tackGeo, tackMat); rim.position.set(0, 1.37, z); c.h.add(rim);
  }
}

// 川岸の石・草の群落。足場を彫らず、開幕に二束だけ作る。
// 橋と浅瀬は空け、通行・兵数・当たりの条件には触れない。
// 頂点色を読む共用材質へ、無色の形を渡さない。設営時だけ色を補う。
function retreatSurface(geometry, hex = 0xffffff) {
  const count = geometry.attributes.position.count, color = new THREE.Color(hex);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) color.toArray(colors, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}
function retreatGroundDetail(rt) {
  // 草土の混合をこの戦の短い式へ収める。携帯で地表が白い無地になり、
  // 草・俵だけ浮いて見える状態を避ける。足場・索引・共用の絵はそのまま使う。
  const ground = rt.world.terrain.material;
  ground.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, rt.world.groundU);
    shader.vertexShader = 'attribute vec3 splat; varying vec3 vKgGround, vKgMix;\n'
      + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vKgGround = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vKgMix = splat;`);
    shader.fragmentShader = `uniform sampler2D tGrass, tDirt, tBank, tMud, tMacro, tWear;
      uniform float uWet;
      varying vec3 vKgGround, vKgMix;
      ` + shader.fragmentShader.replace('#include <map_fragment>', `
        vec3 p = vKgGround;
        vec3 n = abs(normalize(cross(dFdx(p), dFdy(p))));
        vec3 axis = pow(n, vec3(4.0)); axis /= max(0.001, axis.x + axis.y + axis.z);
        // 切岸にも同じ粒の大きさを保ち、縦に伸びた板模様にしない。
        // 11/1 点付け（崖の模様が粗い）：切岸の土の絵は一枚 4.3m の一回だけで、坂の肩に大きな縞が並んだ。
        //   細かい一回（一枚 1.6m・向きを振る）を重ね、高さで湿った濃い土と乾いた明るい土を分ける（読み出しは二つ足すだけ）。
        vec3 bankX = mix(texture2D(tBank, p.zy * 0.23).rgb, texture2D(tBank, mat2(0.8, 0.6, -0.6, 0.8) * p.zy * 0.62 + 0.37).rgb, 0.5);
        vec3 bankZ = mix(texture2D(tBank, p.xy * 0.23).rgb, texture2D(tBank, mat2(0.8, 0.6, -0.6, 0.8) * p.xy * 0.62 + 0.71).rgb, 0.5);
        float bankShade = mix(0.78, 1.04, smoothstep(-0.6, 0.6, sin(p.y * 1.7 + p.x * 0.31 + p.z * 0.23)));
        vec3 soil = bankX * bankShade * axis.x
          + texture2D(tDirt, p.xz * 0.13).rgb * axis.y   // 落ち葉の土の写真は一枚 7.7m（葉と小枝が離れても見える大きさ。10/30）
          + bankZ * bankShade * axis.z;
        vec3 w = max(vKgMix, vec3(0.0));
        float wear = texture2D(tWear, (p.xz + 240.0) / 480.0).r;
        w.x *= (1.0 - smoothstep(0.05, 0.75, wear)) * smoothstep(0.4, 0.8, n.y);
        w.z = clamp(w.z + uWet * 0.25, 0.0, 0.8);
        w.y = max(0.0, 1.0 - w.x - w.z);
        w /= max(0.001, w.x + w.y + w.z);
        vec3 grass = texture2D(tGrass, p.xz * 0.14).rgb;   // 草の写真も離れて見える大きさに（10/30）
        vec3 mud = texture2D(tMud, p.xz * 0.17 + 0.41).rgb * vec3(0.5, 0.46, 0.42);   // 泥＝落ち葉の土の写真を濡れた色に
        // 一枚の茶にしない：大きな斑で草の生えた所と踏んだ土を混ぜる。
        float kgM = texture2D(tMacro, p.xz * 0.0125 + 0.11).r;
        float kgGreen = smoothstep(0.38, 0.62, kgM) * smoothstep(0.55, 0.85, n.y);
        float kgBare = smoothstep(0.55, 0.75, texture2D(tMacro, p.xz * 0.019 + 0.63).r);
        w = mix(w, vec3(0.85, 0.15, w.z), kgGreen * (1.0 - w.z));
        w = mix(w, vec3(0.1, 0.9, w.z), kgBare * (1.0 - kgGreen) * (1.0 - w.z) * 0.8);
        w /= max(0.001, w.x + w.y + w.z);
        float kgPatch = mix(0.5, 1.3, texture2D(tMacro, p.xz * 0.023 + 0.37).r)
          * mix(0.86, 1.08, texture2D(tMacro, p.xz * 0.071 + 0.19).r)
          // 坂が一枚の板に見えないよう、一歩ほどの細かな明暗（落ち葉と土の斑）も重ねる（10/29）
          * mix(0.88, 1.06, texture2D(tMacro, p.xz * 0.21 + 0.53).r);
        vec3 kgCol = (grass * w.x + soil * w.y + mud * w.z) * kgPatch;
        // 一色の緑にしない（10/30 点付け）：去年の落ち葉の溜まる褐色の斑・踏まれた土の斑・若草の斑を、
        //   人の背丈ほどの大きさで混ぜる。落ち葉の斑の中は一枚ずつの葉ほどの細かな明暗も重ねる。
        float kgLitter = smoothstep(0.4, 0.54, texture2D(tMacro, p.xz * 0.034 + 0.71).r) * smoothstep(0.2, 0.55, n.y);
        float kgLeafGrain = texture2D(tMacro, p.xz * 0.9 + 0.13).r * 0.6 + texture2D(tMacro, p.xz * 2.3 + 0.41).r * 0.4;
        // LS_PHOTO_SOIL（共通の重ね塗りの黄緑の掛け色を止める印）
        // 10/30 ground_photo：落ち葉は作り物の色でなく、土の絵（森の落ち葉の土の写真）をそのまま少し暗く使う。
        vec3 kgLeaf = texture2D(tDirt, mat2(0.8, -0.6, 0.6, 0.8) * p.xz * 0.19 + 0.17).rgb * mix(0.78, 1.05, kgLeafGrain);
        kgCol = mix(kgCol, kgLeaf, kgLitter * 0.88 * (1.0 - w.z));
        float kgSoil = smoothstep(0.58, 0.74, texture2D(tMacro, p.xz * 0.067 + 0.47).r) * (1.0 - kgLitter);
        kgCol = mix(kgCol, soil, kgSoil * 0.6);
        float kgMoss = smoothstep(0.6, 0.78, texture2D(tMacro, p.xz * 0.053 + 0.21).r) * (1.0 - kgLitter) * (1.0 - kgSoil);
        kgCol = mix(kgCol, grass * vec3(0.72, 0.92, 0.56), kgMoss * 0.65);
        // 緑の一色にしない（10/30 点付け）：数十歩の大きさで、青い若草の所と黄ばんだ枯れ草の所の色みを替える（読み出しは足さない）
        // 10/30 vis_f：まだ黄緑の一枚に見えた（点付けの画面の地面の明るさのばらつき 6.6）。濃い青草と黄ばんだ枯れ草の差と、明暗の斑を強める（値だけ）。
        kgCol *= mix(vec3(0.9, 1.0, 0.86), vec3(1.04, 0.97, 0.88), smoothstep(0.3, 0.7, kgM));   // 写真の色を残す（10/30 ground_photo で弱めた）
        diffuseColor.rgb *= kgCol * (1.0 - uWet * 0.18);
      `);
  };
  ground.customProgramCacheKey = () => '金ヶ崎の草土と川岸と落ち葉4';
  ground.needsUpdate = true;
  const W = rt.world, resources = rt.flags.sceneryResources;
  const mat = new THREE.MeshStandardMaterial({ color:0xffffff, vertexColors:true, roughness:1 });
  // 地面へ重ねた二本の長い帯は坂で浮き、道を裂く板に見えるので置かない。
  // 道の土色と兵が踏んだ跡は、既存の地面の描画に任せる。
  const stoneGeo = retreatSurface(new THREE.DodecahedronGeometry(1,0));
  const reedGeo = retreatSurface(rockTuftShape(true));
  const stones = new THREE.InstancedMesh(stoneGeo,mat,180);
  const reeds = new THREE.InstancedMesh(reedGeo,mat,240);
  const at = new THREE.Object3D(), color = new THREE.Color();
  let sn=0, rn=0;
  for (let k=1;k<SHO.length;k++) {
    const a=SHO[k-1], b=SHO[k], dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    for (let j=0;j<18;j++) for (const side of [-1,1]) {
      const t=(j+.35)/18, bank=side*(5.1+.8*Math.sin(j*2.4+k));
      const x=a[0]+dx*t+dz/len*bank, z=a[1]+dz*t-dx/len*bank;
      if (Math.abs(x-8)<6 || Math.abs(x+50)<8 || x < -112) continue;
      at.position.set(x,W.heightAt(x,z)+.045,z); at.rotation.set(.15*Math.sin(j),j*2.4,.1);
      at.scale.set(.22+.15*Math.sin(j*3.7)**2,.13,.19+.15*Math.cos(j*2.1)**2); at.updateMatrix();
      stones.setMatrixAt(sn,at.matrix); stones.setColorAt(sn++,color.setHex(j%3 ? 0x827b65 : 0x686753));
      if (j%3===0) for(let q=0;q<4;q++) {
        const px=x+side*.7+Math.sin(q*2.4)*.26, pz=z+Math.cos(q*2.4)*.3;
        at.position.set(px,W.heightAt(px,pz)-.025,pz); at.rotation.set(0,q*.8,.12*Math.sin(q+j));
        at.scale.set(.85,1.2+((j+q)%4)*.25,.85); at.updateMatrix();
        reeds.setMatrixAt(rn,at.matrix); reeds.setColorAt(rn++,color.setHex(q%2 ? 0x646b35 : 0x7d7846));
      }
    }
  }
  stones.count=sn; reeds.count=rn;
  stones.receiveShadow=reeds.receiveShadow=true;
  stones.computeBoundingSphere(); reeds.computeBoundingSphere(); rt.scene.add(stones,reeds);
  resources.push(mat,stoneGeo,reedGeo,stones,reeds);
}

// 本の野戦兵器の丸太・縄組みと清洲の板囲いを、小さな撤収跡へ縮める。
// 昼の退き口なので大将の座や燃える篝火は据えず、幕を外しかけた荷置場にする。
// 配置は復元。道・三つの備・避難道の外だけ。兵と当たり判定は増やさない。
function retreatWayside(rt) {
  const W = rt.world, resources = rt.flags.sceneryResources;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  const box = new THREE.BoxGeometry(1, 1, 1);
  const pole = new THREE.CylinderGeometry(1, 1, 1, 6);
  const bowl = new THREE.CylinderGeometry(1, .65, 1, 8, 1, true);
  const ring = new THREE.TorusGeometry(1, .075, 3, 10);
  const place = new THREE.Object3D();
  resources.push(material);
  const cluster = (cx, cz, camp) => {
    const baseY = W.heightAt(cx, cz), coarse = [], fine = [];
    const ground = (x, z) => W.heightAt(cx + x, cz + z) - baseY;
    const part = (shape, x, y, z, w, h, d, hex, near = false, rx = 0, ry = 0, rz = 0) => {
      place.position.set(x, ground(x, z) + y, z);
      place.rotation.set(rx, ry, rz); place.scale.set(w, h, d); place.updateMatrix();
      const geo = shape.index ? shape.toNonIndexed() : shape.clone();
      retreatSurface(geo, hex); geo.applyMatrix4(place.matrix);
      (near ? fine : coarse).push(geo);
    };
    const wood = 0x65513a, cut = 0x978063, rope = 0x8d7a50;
    if (camp) {
      // 片側の幕は外して巻き、開いた荷置場の背だけを残す。
      for (const x of [-3, 0, 3]) {
        part(pole,x,1.15,-2,.075,2.45,.075,wood);
        for (const y of [1.7,2.05]) part(ring,x,y,-2,.105,.105,.105,rope,true,Math.PI/2);
      }
      for (const x of [-1.5,1.5]) {
        const cloth = new THREE.PlaneGeometry(2.9,1.45,10,4);
        const p = cloth.attributes.position;
        for (let i=0;i<p.count;i++) {
          const u=(p.getX(i)+1.45)/2.9, v=(p.getY(i)+.725)/1.45;
          p.setZ(i,Math.sin(u*Math.PI)*(.12+Math.sin(u*25)*.045)*(1-v));
          // 裾は中央が少したるむ。字・新たな紋は描かない。
          p.setY(i,p.getY(i)-Math.sin(u*Math.PI)*.12);
        }
        cloth.computeVertexNormals();
        part(cloth,x,1.22,-2,1,1,1,0xb5ab8e);
        cloth.dispose();
      }
      // 12/6 K168：幕の柱三本と二枚の幕に当たりが無く、兵も本人も幕を素通りしていた（?nok168kgmaku で前）
      if (!(typeof location !== 'undefined' && location.search.includes('nok168kgmaku'))) solidSeg(cx - 3.1, cz - 2, cx + 3.1, cz - 2, 0.12);
      part(pole,-1.7,.2,.9,.19,2.5,.19,0xa39778,false,0,0,Math.PI/2);
      // 板盾を寝かせ、丸太二本へ預ける。写真の井楼のように貫が柱から出る。
      for (const x of [1.2,2.9]) part(pole,x,.18,1,.14,2.1,.14,wood,false,Math.PI/2);
      for(let j=0;j<5;j++) part(box,1.1+j*.4,.48,1,.38,.09,1.65,j%2?wood:cut,false,0,.04,.03);
      part(box,1.9,.56,.45,2.5,.08,.13,wood,true);
      part(box,1.9,.56,1.55,2.5,.08,.13,wood,true);
      // 竹束は置き去りの資材。道を塞ぐ防壁にはせず、七本を縄二か所で束ねる。
      for (let j=0;j<7;j++) {
        const x=-2.4+(j%3)*.19, z=2+Math.floor(j/3)*.17;
        part(pole,x,.22,z,.085,2.5,.085,j%2?0x7a7848:0x94905a,false,0,0,Math.PI/2);
        for(const dx of [-.8,0,.8]) part(ring,x+dx,.22,z,.09,.09,.09,cut,true,0,Math.PI/2);
      }
      for (const x of [-3.1,-1.5]) part(ring,x,.3,2.16,.4,.4,.4,rope,true,0,Math.PI/2);
      // 火を落とした炊事場。煤けた鍋、灰、割薪。昼の撤退に灯りや煙幕を足さない。
      part(pole,4.9,.025,1, .75,.04,.65,0x494638);
      for(let j=0;j<7;j++) {
        const a=j*Math.PI*2/7;
        part(box,4.9+Math.cos(a)*.72,.11,1+Math.sin(a)*.6,.28,.22,.23,0x706b59,false,.08,a,.1);
      }
      part(bowl,4.9,.37,1,.43,.48,.43,0x302f2a);
      part(ring,4.9,.62,1,.43,.43,.43,0x454238,true,Math.PI/2);
      for(let j=0;j<4;j++) part(box,6+j*.15,.1,1.5,.12,.13,.9,cut,true,0,-.3+j*.12);
      part(bowl,4,.12,2,.2,.18,.2,0x826344,true);
    } else {
      // 春の畑：収穫前の稲田にはせず、褐色の畝と疎らな若葉。
      // 一枚ずつ地形へ沿わせるので、斜面に水平な板を浮かせない。
      for(let row=0;row<5;row++) {
        const x=(row-2)*1.2;
        if (W.slopeTan(cx+x,cz)>.45 || W.inWaterAt(cx+x,cz)) continue;
        const bed = new THREE.PlaneGeometry(.8,9,2,18);
        bed.rotateX(-Math.PI/2);
        const p=bed.attributes.position;
        for(let i=0;i<p.count;i++) {
          const px=p.getX(i)+x, pz=p.getZ(i);
          p.setXYZ(i,px,ground(px,pz)+.035+.065*Math.cos(p.getX(i)/.8*Math.PI),pz);
        }
        bed.computeVertexNormals();
        const bedShape = bed.toNonIndexed(); bed.dispose();
        retreatSurface(bedShape,row%2?0x62533c:0x766045); coarse.push(bedShape);
        for(let j=0;j<9;j++) for(const side of [-1,1]) {
          part(box,x,.12,-4+j,.035,.25,.16,j%3?0x606443:0x777346,true,0,j*.7,side*.45);
        }
      }
      // 庭柵の続きに低い粗朶囲い。南側は畑へ入る口を空ける。
      for(let j=0;j<6;j++) part(pole,-3.5,.55,-4.5+j*1.8,.055,1.2,.055,wood);
      for(const y of [.4,.8]) for(let j=0;j<9;j++) {
        part(pole,-3.5,y,-4+j,.025,1.2,.025,cut,true,Math.PI/2,0,.04*Math.sin(j));
      }
    }
    const meshOf = parts => {
      const geo = mergeGeometries(parts);
      for(const p of parts) p.dispose();
      geo.computeBoundingSphere(); resources.push(geo);
      const mesh = new THREE.Mesh(geo,material); mesh.receiveShadow=true;
      return mesh;
    };
    const lod = new THREE.LOD(), near = new THREE.Group();
    const base = meshOf(coarse), detail = meshOf(fine);
    // 同じ粗形状を使い回す。近くの縄・竹の節・葉だけを四十五歩で省く。
    const far = new THREE.Mesh(base.geometry,material); far.receiveShadow=true;
    near.add(base,detail); lod.addLevel(near,0); lod.addLevel(far,34,.15);
    lod.addLevel(new THREE.Group(),110,.1); lod.position.set(cx,baseY,cz); rt.scene.add(lod);
  };
  cluster(34,-7,true);
  cluster(47,61,false);
  cluster(-57,57,false);
  for(const geo of [box,pole,bowl,ring]) geo.dispose();
}

// 接地の影：坂へ沿わせた柔らかい円の陰を一束で（物の足もとが宙に浮いて見えないように。10/29）。
// spots は [x, z, 横の半径, 奥の半径, 濃さ]。設営時に一度だけ作り、形と材質は一つ。
function kgContactShade(rt, spots) {
  const W = rt.world, pos = [], col = [], idx = [];
  const R = [0, 0.55, 1], A = [1, 0.7, 0], SEG = 12;
  for (const [x, z, rx, rz, k = 0.42] of spots) {
    const b = pos.length / 3;
    for (let ri = 0; ri < 3; ri++) for (let j = 0; j < (ri ? SEG : 1); j++) {
      const a = j / SEG * Math.PI * 2, px = x + Math.cos(a) * rx * R[ri], pz = z + Math.sin(a) * rz * R[ri];
      const gy = drawGroundAt(W, px, pz);
      pos.push(px, (Number.isFinite(gy) ? gy : W.heightAt(px, pz)) + 0.03, pz); col.push(0.16, 0.14, 0.1, A[ri] * k);
    }
    for (let j = 0; j < SEG; j++) {
      const j1 = (j + 1) % SEG;
      idx.push(b, b + 1 + j1, b + 1 + j);
      idx.push(b + 1 + j, b + 1 + j1, b + 1 + SEG + j1, b + 1 + j, b + 1 + SEG + j1, b + 1 + SEG + j);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 1;
  rt.scene.add(mesh); rt.flags.sceneryResources?.push(geo, mat);
}

// 俵の山を坂の傾きへ向け、下の縁を土へ沈める（原点だけを地面へ置くと谷側の俵が宙に出た。10/29）。
function kgGroundTawara(W, mesh, x, z) {
  const n = new THREE.Vector3(W.heightAt(x - 0.5, z) - W.heightAt(x + 0.5, z), 1, W.heightAt(x, z - 0.5) - W.heightAt(x, z + 0.5)).normalize();
  mesh.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
  mesh.updateMatrix();
  const ps = mesh.geometry.attributes.position, v = new THREE.Vector3(); let gap = Infinity;
  const g = (x, z) => { const y = drawGroundAt(W, x, z); return Number.isFinite(y) ? y : W.heightAt(x, z); };
  for (let i = 0; i < ps.count; i++) { v.fromBufferAttribute(ps, i).applyMatrix4(mesh.matrix); gap = Math.min(gap, v.y - g(v.x, v.z)); }
  // 一番低い縁より 6cm 沈め、俵の腹が土に食い込むようにする
  mesh.position.y -= gap + 0.06; mesh.updateMatrix(); mesh.matrixAutoUpdate = false;
  return mesh;
}

// 25秒の肩越し（持ち場 8,-30 から東南東、天筒山の麓の斜面）を一枚の草の坂に見せない（10/28 点付け）。
// 退く道の脇に捨てた俵の山と下草（踏み跡の土は共通の stage_dress.js が main に入ってから）。小屋や塀は足さない。
// 道の上と真ん中の 3m は空ける。毎コマの仕事は無い。
function kgSlopeLitter(rt) {
  const W = rt.world, fx = 0.88, fz = -0.47, rx = fz, rz = -fx, ox = 3.4, oz = -27.4;
  const at = (d, s) => [ox + fx * d + rx * s, oz + fz * d + rz * s];
  const free = (x, z, r) => distToPolyline(x, z, HIKIDA_ROAD) > 2.4 + r && distToPolyline(x, z, ROAD) > 3 + r;
  // 11/7 kaito 八1：坂に半ば埋めた岩は、写真で黒い平たい円盤が宙に並ぶように見えた。岩は置かず、俵と下草だけにする。
  const shade = [];
  // 捨てた俵の山（退く道の脇・崩れて転がる）
  for (const [d, s, n] of [[13, -5.5, 4], [17, 6.5, 3], [24, -8, 5]]) {
    const [x, z] = at(d, s);
    if (!free(x, z, 1.2)) continue;
    rt.scene.add(kgGroundTawara(W, tawara(W, x, z, d * 0.7, n, { solid: false }), x, z));
    shade.push([x, z, 1.25, 1.25, 0.5]);
  }
  kgSlopeCover(rt, at, free);
  kgContactShade(rt, shade);
}

// 持ち場の左手前の坂（平らな一枚の板に見えた。10/29）：枯れ笹と若草の株、落ち葉の土の斑で崩す。
// 株は一つの形・一つの材質の InstancedMesh。道と荷車の所は空ける。当たりは足さない。
function kgSlopeCover(rt, at, free) {
  const W = rt.world, geo = retreatSurface(rockTuftShape(true));
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
  const tufts = new THREE.InstancedMesh(geo, mat, 220), o = new THREE.Object3D(), c = new THREE.Color();
  const tones = [0x6d7150, 0x7f7a58, 0x5f6a3c, 0x8a7d5a, 0x667046];
  let n = 0;
  // 持ち場から見て左手前（北の坂）と正面の坂の裾。黄金角で散らし、所々に塊を作る
  for (let i = 0; i < 520 && n < 220; i++) {
    const u = (i * 0.618034) % 1, w = (i * 0.754877) % 1;
    const x = -4 + u * 22, z = -52 + w * 14;
    if (!free(x, z, 0.3)) continue;
    if (Math.hypot(x - 13.5, z + 43.5) < 2.6 || Math.hypot(x + 1.5, z + 44) < 2.6) continue;
    // 斑に生やす：大きな波の高い所だけ（全面を一様に覆わない）
    if (Math.sin(x * 0.55 + z * 0.3) + Math.sin(z * 0.8 - x * 0.25) < -0.2) continue;
    const s = 0.7 + ((i * 7) % 6) / 5 * 0.9;
    o.position.set(x, W.heightAt(x, z) - 0.04, z); o.rotation.set(0.12 * Math.sin(i), i * 2.4, 0.12 * Math.cos(i * 1.7));
    o.scale.set(s * 1.1, s * (0.8 + ((i * 3) % 4) * 0.2), s * 1.1); o.updateMatrix();
    tufts.setMatrixAt(n, o.matrix); tufts.setColorAt(n++, c.setHex(tones[i % 5]));
  }
  tufts.count = n; tufts.receiveShadow = true; tufts.computeBoundingSphere();
  rt.scene.add(tufts); rt.flags.sceneryResources?.push(geo, mat, tufts);
}

// 一の備の西に捨てた荷車と、雑木の下草。設営時に一束ずつ作り、毎コマは触らない。
// 槍の組の場（x -6〜26）と道は空ける。当たりは足さない。
function retreatBaggage(rt, addSacks) {
  const W = rt.world, resources = rt.flags.sceneryResources;
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  const box = new THREE.BoxGeometry(1, 1, 1), rim = new THREE.TorusGeometry(1, 0.09, 4, 14).rotateY(Math.PI / 2);
  const place = new THREE.Object3D(), parts = [];
  // 荷車：片輪が外れて傾いた大八車。cx,cz は荷台の中ほど。持ち場の正面の退く道にもう一台（10/28）。
  for (const [cx, cz, ry] of [[-7, -40, 0.7], [-2, -35, -0.45], [21, -22, 0.35], [13.5, -43.5, 1.03], [20.5, -34.5, 1.03], [1.5, -13, 0.3], [16.5, -9, -0.8], [-18, -19, 1.9], [-1.5, -44, 0.25]]) {
  // 11/6 kaito 八1：坂の上の荷車は宙に浮いて見えた。平らな所の物だけ置く。
  if (W.slopeTan(cx, cz) > 0.12) continue;   // 南と西へ退く道にも（どの向きの画面にも捨てた荷が入る。10/29）。四台目：25秒の肩越しの正面、疋田の道の肩（10/28）
  let y0 = -1e9; for (const [dx, dz] of [[-1, -1.5], [1, -1.5], [-1, 1.5], [1, 1.5], [0, 0]]) y0 = Math.max(y0, W.heightAt(cx + dx, cz + dz));
  const cart = new THREE.Group(); cart.position.set(cx, y0 - 0.12, cz); cart.rotation.set(0.12, ry, 0); cart.updateMatrixWorld();
  const part = (shape, x, y, z, w, h, d, hex, rx = 0, rz = 0) => {
    place.position.set(x, y, z); place.rotation.set(rx, 0, rz); place.scale.set(w, h, d); place.updateMatrix();
    const geo = shape.index ? shape.toNonIndexed() : shape.clone();
    retreatSurface(geo, hex); geo.applyMatrix4(place.matrix); geo.applyMatrix4(cart.matrixWorld); parts.push(geo);
  };
  const wood = 0x6a5539, pale = 0x8c7656;
  for (let j = 0; j < 6; j++) part(box, 0, 0.62, -1 + j * 0.4, 1.3, 0.06, 0.36, j % 2 ? wood : pale);
  for (const x of [-0.62, 0.62]) part(box, x, 0.6, 0.5, 0.08, 0.1, 3.4, wood);
  // 車輪は輪と輻。片輪は外れて脇に倒れている。
  for (const [x, y, rz] of [[0.75, 0.52, 0], [-1.45, 0.05, 1.45]]) {
    part(rim, x, y, 0.1, 0.5, 0.5, 0.5, 0x4f4030, 0, rz);
    for (const a of [0, Math.PI / 2]) part(box, x, y, 0.1, 0.05, 0.92, 0.06, 0x5a4a36, a, rz);
  }
  part(box, 0, 0.52, 0.1, 1.6, 0.07, 0.07, 0x3f3428);
  // 荷台の葛籠と、こぼれた筵
  part(box, 0.15, 0.9, -0.5, 0.7, 0.5, 0.55, 0x6e5a3e);
  part(box, -0.2, 0.86, 0.3, 0.6, 0.42, 0.5, 0x7b6646);
  part(box, -1.2, 0.03, -0.2, 1.1, 0.04, 0.8, 0x9a8a62);
  addSacks(cx - 2.4, cz + 1.4, 1.1 + ry, 2); addSacks(cx + 2, cz - 1.8, -0.4 + ry, 1);
  }
  // 捨てた陣笠：赤茶の漆の笠を、荷車の脇と退く道へ伏せたり仰向けたりして散らす。
  const hat = new THREE.ConeGeometry(0.34, 0.13, 12, 1, true);
  const hatSpots = [[-3.6, -33.2, 0], [0.4, -36.8, 1], [-5.2, -37.5, 0], [-1.2, -40.6, 1], [1.8, -32.4, 0], [-8.6, -36.2, 1], [-3.4, -43.5, 0], [2.6, -41.2, 0], [18.6, -24.2, 1], [23.4, -19.8, 0], [16.2, -20.6, 0], [25.2, -25.4, 1],
    [9.5, -42.4, 1], [11.8, -40.6, 0], [17.4, -40.2, 1], [6.4, -45.2, 0], [20.6, -38.8, 0], [14.2, -47.6, 1], [15.2, -32.6, 1], [18.4, -31.8, 0], [24.6, -36.4, 1],
    [-0.6, -17.4, 1], [4.2, -10.6, 0], [12.8, -13.2, 1], [19.4, -6.4, 0], [-3.2, -8.2, 1], [10.6, -3.8, 0], [-14.6, -21.2, 0], [-21.4, -15.6, 1], [-12.2, -12.8, 1]];   // 南と西の退く道（10/29）   // 正面の退く道（10/28）
  for (let j = 0; j < hatSpots.length; j++) {
    const [x, z, up] = hatSpots[j];
    place.position.set(x, W.heightAt(x, z) + (up ? 0.08 : 0.05), z);
    place.rotation.set(up ? Math.PI + 0.25 * Math.sin(j) : 0.18 * Math.cos(j * 3), j * 1.7, 0.2 * Math.sin(j * 2)); place.scale.set(1, 1, 1); place.updateMatrix();
    const geo = hat.toNonIndexed(); retreatSurface(geo, j % 3 ? 0x5a2a1c : 0x3c2418); geo.applyMatrix4(place.matrix); parts.push(geo);
  }
  hat.dispose();
  const geo = mergeGeometries(parts); for (const g of parts) g.dispose();
  geo.translate(0, -0.05, 0); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material); mesh.castShadow = mesh.receiveShadow = true;
  rt.scene.add(mesh); resources.push(geo, material);
  // 10/31：下草と灌木は、つるりとした岩の形の緑の塊（3〜5m）と葉の板の束だったので、黄緑の一色の斜面と板の影に見えた。
  //   この戦だけの二束をやめ、共通の葉の房（c_veg_q の低木と根元の草。風にそよぐ）を同じ場所へ寄せる（world.undergrowthBands）。
  //   描く束は二つ減り、絵も共通の物を使う。
  box.dispose(); rim.dispose();
}

// 主郭の長屋の庇。写真の板屋根と独立柱を、金ヶ崎の小さな詰所に合わせて縮める。
// 形・材質は一組、全て静止した一束。室内と登城道には張り出さない。
function retreatLonghouseEave(rt, x, z) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color:0xffffff, roughness:1 });
  const mesh = new THREE.InstancedMesh(geo, mat, 80);
  const at = new THREE.Object3D(), color = new THREE.Color();
  const y = rt.world.heightAt(x,z), pitch = .24;
  let count = 0;
  const box = (px,py,pz,w,h,d,hex,tilt=0) => {
    at.position.set(x+px,py,z+pz); at.rotation.set(tilt,0,0); at.scale.set(w,h,d); at.updateMatrix();
    mesh.setMatrixAt(count,at.matrix); mesh.setColorAt(count++,color.setHex(hex));
  };
  // 短い板を三段に重ね、隣の列で継ぎ目をずらす。元の軒先と勾配は保つ。
  for (let i=0;i<18;i++) {
    const cuts = [0,.31+(i%2)*.06,.65+(i%2)*.06,1];
    for (let row=0;row<3;row++) {
      const a=cuts[row], b=Math.min(1,cuts[row+1]+.025), along=((a+b)/2-.5)*2.4;
      box(-3.6+(i+.5)*.4,y+2.19-along*Math.sin(pitch)+(2-row)*.018,
        2.55+along*Math.cos(pitch),.39,.065,(b-a)*2.4,
        KG_ROOF_COLORS[(i*7+row*3)%KG_ROOF_COLORS.length],pitch);
    }
  }
  for (const dz of [1.75,3.3]) box(0,y+2.19-(dz-2.55)*Math.tan(pitch)+.075,dz,7.35,.08,.09,0x4c4031);
  for (const dx of [-3.3,-1.1,1.1,3.3]) {
    const ground = rt.world.heightAt(x+dx,z+3.45), top = y+1.9;
    box(dx,(ground+top)/2,3.45,.13,Math.max(.1,top-ground),.13,0x554736);
    box(dx,ground+.06,3.45,.27,.12,.26,0x777166);
    box(dx,y+2.10,2.55,.1,.12,2.35,0x4e4030,pitch);
  }
  box(0,y+1.84,3.45,7,.15,.15,0x4d3f2e);
  box(0,y+2.36,1.45,7,.14,.14,0x4d3f2e);
  mesh.count = count; mesh.castShadow = mesh.receiveShadow = true;
  mesh.userData.camBlock = true;
  rt.flags.sceneryResources.push(geo,mat,mesh); rt.scene.add(mesh);
}

// 動かない荷駄馬は部品を結合し、四頭を一度に描く。近い時だけ滑らかな形に戻す。
// Group.clone は距離による形の切替を複製しないため、元の部品から両方の形を取り出す。
function retreatFallenHorses(rt, spots) {
  const source = buildHorse(), parts = [[], []];
  // 立った馬をそのまま横へ回すと、四肢が一直線に突き出す。
  // 結合する前に膝・首・耳を休ませ、同じ伏せた形を四頭で使う。
  const horse = source.userData.horse;
  for (let i = 0; i < horse.legs.length; i++) {
    horse.legs[i].rotation.x = i < 2 ? 0.35 : -0.3;
    horse.lowers[i].rotation.x = i < 2 ? -0.85 : 0.75;
  }
  horse.neck.rotation.set(0.25, 0, -0.1);
  for (const ear of horse.ears) ear.rotation.x = -0.35;
  let material;
  source.updateMatrixWorld(true);
  // 接地は胴で測る。坂上の蹄や鐙を支点にすると、重い胴が宙へ持ち上がる。
  const support = horse.body.geometry.clone().applyMatrix4(horse.body.matrixWorld);
  source.traverse(m => {
    if (!m.isMesh) return;
    material = m.material;
    const lod = m.userData.lod;
    for (let level = 0; level < 2; level++) {
      const geo = lod ? lod[level] : m.geometry;
      parts[level].push(geo.clone().applyMatrix4(m.matrixWorld));
    }
  });
  const meshes = parts.map(list => {
    const geo = mergeGeometries(list);
    for (const part of list) part.dispose();
    const mesh = new THREE.InstancedMesh(geo, material, spots.length);
    mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0;
    rt.flags.sceneryResources.push(geo, mesh); rt.scene.add(mesh);
    return mesh;
  });
  const matrices = new Float32Array(spots.length * 16), ys = new Float32Array(spots.length);
  const place = new THREE.Object3D(), point = new THREE.Vector3();
  const normal = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tilt = new THREE.Quaternion();
  spots.forEach(([x, z, r], i) => {
    const W = rt.world;
    normal.set(W.heightAt(x - 1, z) - W.heightAt(x + 1, z), 2,
      W.heightAt(x, z - 1) - W.heightAt(x, z + 1)).normalize();
    place.position.set(x, W.heightAt(x, z), z);
    place.rotation.set(0, r, Math.PI / 2);
    place.quaternion.premultiply(tilt.setFromUnitVectors(up, normal));
    place.updateMatrix();
    // 胴を土へ据える。斜面に触れる脚先は少し埋まり、胴を押し上げない。
    // 調べるのは配置時だけ。描く時の距離切替では行列を使い回す。
    let gap = Infinity;
    const positions = support.attributes.position;
    for (let k = 0; k < positions.count; k++) {
      point.fromBufferAttribute(positions, k).applyMatrix4(place.matrix);
      gap = Math.min(gap, point.y - W.heightAt(point.x, point.z));
    }
    place.position.y += 0.015 - gap; place.updateMatrix();
    ys[i] = place.position.y;
    place.matrix.toArray(matrices, i * 16);
  });
  support.dispose();
  let previous = -1;
  rt.flags.fallenHorseTick = camera => {
    let mask = 0;
    for (let i = 0; i < spots.length; i++) {
      const dx = camera.position.x - spots[i][0], dy = camera.position.y - ys[i], dz = camera.position.z - spots[i][1];
      if (dx * dx + dy * dy + dz * dz < 30 * 30) mask |= 1 << i;
    }
    if (mask === previous) return;
    previous = mask;
    for (const mesh of meshes) mesh.count = 0;
    for (let i = 0; i < spots.length; i++) {
      const mesh = meshes[mask & (1 << i) ? 0 : 1], at = mesh.count++ * 16;
      for (let k = 0; k < 16; k++) mesh.instanceMatrix.array[at + k] = matrices[i * 16 + k];
    }
    for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
  };
}

function kgFlagCounts(rt) {
  return rt.flags.tono.map(g => `${g.name}の旗 ${g.units.reduce((n, u) => n + (kgActive(u) ? 1 : 0), 0)}／${g.initial}人`).join('、');
}
const gone = (g) => !g || (!g.kgPending && g.count === 0) || g.routed;
// 備を立て直す兵で合流を測る。深手で退く者を隊の中心へ混ぜて待ち続けない。
// 最後の退き口と同じく六割の合流を要し、残りの兵は道を歩いて続く。
function lineGather(rt, L) {
  const F = rt.flags;
  if (F.lineGatherAt > rt.t) return;
  F.lineGatherAt = rt.t + 0.5;
  F.lineReady = true; F.lineWaiting = '';
  let gap = 0;
  const late = rt.t - (F.stepT || 0) > 18;
  const fighting = (u) => u.target?.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4;
  for (const g of F.tono) {
    if (gone(g)) continue;
    let ready = 0, near = 0, remaining = 0;
    // 手当てへ退く兵は今の備を立て直せない。戻れば次の確認から数える。
    for (const u of g.units) if (kgActive(u) && !u.rearWound) {
      const d = Math.hypot(u.pos.x - L.x, u.pos.z - L.z);
      // 下知から二十五秒過ぎても追手と打ち合って離れられない兵は、合流を待たずに数から外す（着けばまた数える）。
      // 備に着いた本人を一分半も立たせず、先に着いた者で備を立て直す。
      if (late && d >= 40 && fighting(u)) continue;
      ready++;
      const southBank = F.line !== 1 || u.pos.z >= 22;
      // 距離が近くても橋の途中や北岸の兵は未着。南岸で槍列を組める兵を数える。
      if (d < 30 && southBank) near++;
      const left = Math.max(0, d - 30, southBank ? 0 : 22 - u.pos.z);
      gap += left; remaining += left;
    }
    const leader = g.leader;
    const leaderNear = !leader || !kgActive(leader) || leader.rearWound || late && fighting(leader) ||
      (F.line !== 1 || leader.pos.z >= 22) && Math.hypot(leader.pos.x - L.x, leader.pos.z - L.z) < 30;
    if (!ready) continue;
    if (near >= Math.ceil(ready * 0.6) && leaderNear) continue;
    F.lineReady = false;
    if (!F.lineWaiting) {
      const name = g === F.kino ? '木下の組' : g === F.ikeda ? '池田の組' : g === F.akechi ? '明智の組' : '木下の鉄砲組';
      // 未着の兵が合流範囲へ届くまでの直線の概算。橋の北側は南岸まで数える。
      // 旗の中心へ集まる必要はない。半秒ごとの既存の集計を使い回す。
      const steps = Math.ceil(remaining / Math.max(1, ready - near));
      F.lineWaiting = near >= Math.ceil(ready * 0.6) && !leaderNear
        ? `${name}の大将が退いてくる。追手を止めよ`
        : `${name}の合流 ${near}／${ready}人。未着の兵は約${steps}m先`;
    }
  }
  if (F.lineGap === undefined || gap < F.lineGap - 1) { F.lineGap = gap; F.lineProgressAt = rt.t; }
}
// 横備えの足場を麓で選ぶ。退却後は持ち場だけを替え、兵は歩いて並び直す。
function settleRearguard(rt, g, opening = true) {
  const W = rt.world, x0 = g.anchor.x, z0 = g.anchor.z;
  const ranks0 = g.ranks, yari0 = g.yariRanks;
  const face0 = g._face, march0 = g.marching;
  // 最後の合流でも、今いる退き口を基準にする。三の備へ戻して探さない。
  const L = rt.flags.fleeing ? KUTSUKI : LINES[rt.flags.line || 0], lim = W.def.moveLim || 176;
  g._face = g.facing; g.marching = false;
  let best = Infinity, bx = x0, bz = z0, chosen = 0;
  let fallback = Infinity, fx = x0, fz = z0, compact = 0;
  // 三段が収まらない時だけ四段・五段を試す。探すのは麓の持ち場の周囲だけ。
  for (let pass = 0; pass < 3 && best === Infinity; pass++) {
    g.yariRanks = yari0 + pass;
    if (g.isGun) g.ranks = Math.max(2, ranks0 || 2) + pass;
    for (let dz = 0; dz <= (opening ? 24 : 12); dz += 2) for (let dx = -12; dx <= 12; dx += 2) {
      // 次の備を離れた所で止まると合流を待ち続ける。旗の周囲だけで探す。
      if (!opening && Math.hypot(x0 + dx - L.x, z0 + dz - L.z) > 20) continue;
      g.anchor.x = x0 + dx; g.anchor.z = z0 + dz;
      let slope = 0, clear = true;
      for (const u of g.units) {
        if (!opening && !kgActive(u)) continue;
        const p = g.slotPos(u.slot, g.initial);
        if (opening && u.allyOk) p.z += 7; // 開幕の三将は槍列の後ろに残す。
        // 最終的に並ぶ足場を調べる。生成時の横長の列を条件に残さない。
        if (Math.abs(p.x) >= lim || Math.abs(p.z) >= lim || !W.walkable(p.x, p.z) || W.inWaterAt(p.x, p.z)) { clear = false; break; }
        const s = Math.hypot(W.heightAt(p.x + 0.5, p.z) - W.heightAt(p.x - 0.5, p.z),
          W.heightAt(p.x, p.z + 0.5) - W.heightAt(p.x, p.z - 0.5));
        slope = Math.max(slope, s);
      }
      const score = Math.hypot(dx, dz) + slope * 12;
      if (clear && slope <= 0.45 && score < best) { best = score; bx = x0 + dx; bz = z0 + dz; chosen = pass; }
      // 緩い足場が足りなくても、元の横長の生成位置へ兵を戻さない。
      const safeScore = slope * 100 + Math.hypot(dx, dz) + pass * 4;
      if (clear && safeScore < fallback) { fallback = safeScore; fx = x0 + dx; fz = z0 + dz; compact = pass; }
    }
  }
  if (best === Infinity && fallback < Infinity) { bx = fx; bz = fz; chosen = compact; }
  g.yariRanks = yari0 + chosen;
  g.ranks = g.isGun ? Math.max(2, ranks0 || 2) + chosen : ranks0;
  g.anchor.x = bx; g.anchor.z = bz;
  if (!opening) { g._face = face0; g.marching = march0; return; }
  for (const u of g.units) {
    if (best < Infinity || fallback < Infinity) {
      const p = g.slotPos(u.slot, g.initial);
      if (u.allyOk) p.z += 7;
      u.pos.x = p.x; u.pos.z = p.z;
    }
    u.pos.y = W.heightAt(u.pos.x, u.pos.z); u.mesh.position.copy(u.pos);
    // 寄せを待つ間も、既存の見回し・息継ぎ・槍の持ち直しを一人ずつ始める。
    rt.army.idleFx(u, 0);
    u.idl.a = u.slot % 3 === 0 ? 'look' : u.slot % 3 === 1 ? 'breathe' : 'regrip';
    u.idl.k = (u.slot % 4) * 0.35; u.idl.d = 3 + (u.slot % 3);
  }
  g._face = face0; g.marching = march0;
}
// この退却戦だけ、味方の進軍の声と隊の様子を退く下知に合わせる。
// 合図は段が替わった時だけ。札の再表示で鳴らし直さない。
function retreatSignal(rt) {
  const F = rt.flags;
  if (rt.over || F.quiet || F.retreatSoundPhase === rt.phase) return;
  F.retreatSoundPhase = rt.phase;
  rt.army.playFar('sig_nobiki', F.kinoU.pos, 1);
}
function pursuitSignal(rt, pos) {
  rt.army.playFar('sig_kakari', pos, 1);
  const o = rt.objectives.find(o => o.id === 'main');
  if (o && !rt.G.lord) {
    o.cue = '合図：敵の陣太鼓の早打ち。追手が寄せる。備を守れ'; o.cueT = rt.t;
  }
}
// 呼び口と札の見た目は開幕に一度だけ包み、戦が終われば戻す。
function retreatNotices(rt) {
  const call = rt.soldierCall.bind(rt), bark = rt.bark.bind(rt);
  const F = rt.flags, say = rt.hud.say.bind(rt.hud), hudBark = rt.hud.bark.bind(rt.hud);
  const signalCue = rt.signalCue;
  // 殿を守る札や「退けの下知を待て」では退き太鼓を鳴らさない。
  // 実際に退く札にだけ合図を添え、一つの退く段につき一度知らせる。
  rt.signalCue = (o) => {
    if (o.kind !== 'main' || rt.over || F.quiet) return;
    const withdrawing = rt.G.lord || F.fleeing || F.step === 2 || F.step === 4;
    if (!withdrawing || !/退け|へ退く/.test(o.text) || /待て|止めよ|守れ/.test(o.text)) {
      o.cue = ''; return;
    }
    o.cue = '合図：法螺貝と退き太鼓。組と退け'; o.cueT = rt.t;
    retreatSignal(rt);
  };
  const banner = rt.hud.banner.bind(rt.hud), kill = rt.onKill.bind(rt);
  const pushNotice = rt.hud.notices.push.bind(rt.hud.notices);
  const hooks = rt.army.hooks, gunAtPlayer = hooks.onGunAtPlayer, volleyCall = hooks.onFoeVolleyCall;
  // 共通の発射前の待ち時間に合わせて知らせる。鉄砲の向きは射手の位置から取る。
  // 台詞は八秒あけ、矢印は共通の危険札が実際の射線に合わせて出す。
  const gunCue = (u) => {
    const p = rt.player.u;
    if (!p.alive || rt.over || !u || rt.t < (F.gunCueAt ?? -99) + 8) return;
    const a = Math.atan2(u.pos.x - p.pos.x, u.pos.z - p.pos.z) - rt.player.yaw;
    const direction = Math.cos(a) > 0.5 ? '前' : Math.cos(a) < -0.5 ? '後ろ' : Math.sin(a) > 0 ? '左' : '右';
    F.gunCueAt = rt.t;
    rt.hud.say('組頭', `${direction}から鉄砲！　物陰へ退け`, 2.8, true);
    // 火蓋の音は共通の射手の処理が位置に合わせて鳴らす。耳元へ重ねない。
  };
  hooks.onGunAtPlayer = (u) => { gunAtPlayer?.(u); gunCue(u); };
  hooks.onFoeVolleyCall = (g, u, wait) => {
    volleyCall?.(g, u, wait);
    // 共通の射線判定が予告した列だけを知らせる。遠い、こちらを狙わない列は除く。
    for (const shooter of g.units) if (kgActive(shooter) && shooter.type === 'gun' && shooter.shotWarnUntil > rt.army.time) {
      gunCue(shooter); break;
    }
  };
  const update = rt.hud.update.bind(rt.hud), root = rt.hud.root;
  const layout = document.createElement('style');
  layout.textContent = `
    /* 地図の左に二十四画素空ける。携帯の既存の配置はそのまま使う。 */
    @media (min-width:1100px) and (min-height:501px) {
      html:root:not(.touch) body #hud.kg-retreat #battle-notices:not(.choosing),
      html:root:not(.touch) body #hud.kg-retreat #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
        left:auto !important; right:calc(212px + env(safe-area-inset-right, 0px)) !important;
        top:calc(104px + env(safe-area-inset-top, 0px)) !important;
        width:300px !important; max-height:calc(100% - 224px) !important;
      }
      /* 槍の構えを教える間も、任務を地図脇へ固定せず同じ欄へ収める。 */
      html:root:not(.touch) body #hud.kg-retreat #battle-notices:not(.choosing) #objectives:not(.expand) {
        position:relative !important; inset:auto !important; transform:none !important;
        width:100% !important; max-width:100% !important;
      }
      /* 三桁の歩数も三百画素の札へ収め、数だけ次の行へ押し出さない。 */
      html:root:not(.touch) body #hud.kg-retreat #battle-notices #objectives:not(.expand) #obj-list li.cur .obj-now,
      html:root:not(.touch) body #hud.kg-retreat #battle-notices #objectives:not(.expand) .battle-action {
        font-size:max(18px, calc(18px * var(--text-scale, 1))) !important;
      }
    }
    #hud.kg-retreat #battle-notices #subtitle,
    #hud.kg-retreat #battle-notices #banner,
    #hud.kg-retreat #battle-notices .battle-notice {
      white-space:normal !important; overflow:visible !important; overflow-wrap:anywhere; text-overflow:clip;
      box-sizing:border-box; min-width:0; max-width:100% !important;
      font-size:max(15px, calc(15px * var(--text-scale, 1))); line-height:1.4;
    }
    #hud.kg-retreat #battle-notices #subtitle .sp { display:inline; margin:0 8px 0 0; }
    /* 傷の長い一文で列の最小幅を広げず、残量と白い帯も墨の札へ収める。 */
    html body #hud.kg-retreat .bl #h-hp.hp {
      grid-template-columns:max-content minmax(0,1fr) !important;
      max-width:100%; min-width:0;
    }
    html body #hud.kg-retreat .bl #h-hp.hp em {
      min-width:0; max-width:100%; justify-self:stretch;
      white-space:normal !important; word-break:normal; overflow-wrap:anywhere;
      font-size:max(14px, calc(14px * var(--text-scale, 1))) !important;
    }
    /* 台詞のない時は空の墨帯を出さない。次の台詞は共通の更新で再び出す。 */
    html:root body #hud.kg-retreat #battle-notices #battle-message > #subtitle:empty { display:none !important; }
    /* 遮蔽の案内が出ても任務を消さない。空の墨帯だけが残るのを防ぐ。 */
    html body #hud.kg-retreat.cover-guidance #battle-notices #objectives:not(.expand) { display:block !important; }
    /* 対処の一言や旗の案内の間も、守る備と退く合図を同じ札に残す。 */
    html:root body #hud.kg-retreat #battle-notices #objectives:not(.expand) #obj-list {
      display:block !important;
    }
    /* 操作札がある時の共通の省略より優先し、乱戦でも下知を空札にしない。 */
    html:root body #hud.kg-retreat #battle-notices:not(.choosing):has(#objectives.keep-combat-task) #objectives.keep-combat-task:not(.expand) #obj-list,
    html:root body #hud.kg-retreat #battle-notices:not(.choosing):has(#objectives.keep-combat-task) #objectives.keep-combat-task:not(.expand) #obj-list li.cur .obj-text {
      display:block !important;
    }
    /* 回避の印が出ても、どの備を守るかを上端の任務に残す。 */
    html:root body #hud.kg-retreat:is(.dodge-active,.rain-danger) #battle-notices #objectives:not(.expand) {
      position:relative !important; inset:auto !important; transform:none !important;
      background:rgba(20,18,15,.9) !important;
    }
    html:root body #hud.kg-retreat:is(.dodge-active,.rain-danger) #battle-notices #objectives:not(.expand) li.cur small {
      display:none !important;
    }
    html body #hud.kg-retreat:is(.guard-guide,.flag-guide,.person-guide) #battle-notices #objectives:not(.expand) {
      background:rgba(20,18,15,.9) !important; padding:6px 8px !important;
    }
    /* 見回す案内の間も、守る備と退く合図を読み続けられるようにする。 */
    html:root body #hud.kg-retreat.dodge-turn-coach #battle-notices:not(.choosing) {
      visibility:visible !important;
    }
    /* 兵を覆う大札は避け、足元の輪と短い一行で隠れ場所を示す。 */
    html body #hud.kg-retreat .cover-guide {
      width:max-content; max-width:200px; padding:4px 8px;
      border:0; box-shadow:none; font-size:max(15px, calc(15px * var(--text-scale, 1)));
    }
    html body #hud.kg-retreat .cover-guide::before,
    html body #hud.kg-retreat .cover-guide:not(.edge)::after { display:none; }
    html body #hud.kg-retreat .cover-guide.edge::after {
      display:inline-block; font-size:20px; line-height:24px; margin:0 0 0 8px;
    }
    /* 長い軍名の末尾だけを折り返さず、下知まで読める高さを残す。 */
    #hud.kg-retreat #intro .sides {
      font-size:max(15px, calc(15px * var(--text-scale, 1))); line-height:1.6; letter-spacing:0;
      overflow-wrap:normal; word-break:normal;
    }
    /* 下知と人物の紹介は本文だけを送り、出陣の釦は常に残す。 */
    html body #hud.kg-retreat #intro:has(#intro-go) > .card.card {
      display:flex; flex-direction:column; gap:8px;
    }
    html body #hud.kg-retreat #intro:has(#intro-go) .intro-reading {
      flex:1 1 auto; min-height:0; overflow-y:auto; pointer-events:auto;
      touch-action:pan-y; overscroll-behavior:contain;
      padding-bottom:16px; scroll-padding-bottom:16px;
    }
    @media (min-height:501px) {
      html body #hud.kg-retreat #intro:has(#intro-go) > .card.card {
        height:auto; max-height:min(640px, 72dvh);
      }
    }
    /* 数字だけの四十四画素幅を解除し、「報せ○件」を切らずに読ませる。 */
    html.touch body #hud.kg-retreat > #battle-log-entry {
      width:auto !important; min-width:88px; min-height:44px; padding:4px 8px;
    }
    /* 11/7 fixc0422 五4：始まりの札に城の紹介の一行を出さない（戦の名・年・味方対敵・二行・釦だけ）。 */
    #hud.kg-retreat #intro .intro-castle { display:none !important; }
    /* 横の携帯は上の三分の一で積み、任務の下端を途中で切らない。 */
    @media (max-height:500px) {
      /* 人物の紹介より先に、最初の持ち場と退く合図を読めるようにする。 */
      #hud.kg-retreat #intro .intro-reading { display:flex; flex-direction:column; }
      #hud.kg-retreat #intro .intro-reading > * { flex-shrink:0; }
      #hud.kg-retreat #intro :is(.intro-person,.intro-castle) { order:1; }
      html:root body #hud.kg-retreat #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
        top:calc(12px + env(safe-area-inset-top, 0px)) !important;
        max-height:calc(100% / 3 - 12px - env(safe-area-inset-top, 0px)) !important;
        overflow-y:auto; pointer-events:auto;
      }
    }
    #hud.kg-retreat #battle-notices #banner .brush { display:inline; }
    #hud.kg-retreat #battle-notices #subtitle .more,
    #hud.kg-retreat #battle-notices #banner small,
    #hud.kg-retreat #objectives:not(.expand) li :is(small,.opb),
    #hud.kg-retreat #objectives:not(.expand) li.more { display:none !important; }
    /* 退く下知の間は、畳んだ任務にも行き先と残りの距離を残す。 */
    html:root body #hud.kg-retreat.kg-withdrawing :is(#battle-notices,#choice-tasks) #objectives:not(.expand) li.cur small.goal-place {
      display:block !important; color:#ece4d2; background:#14120f;
      font-size:max(13px, calc(13px * var(--text-scale, 1))); line-height:1.4;
      white-space:normal !important; overflow-wrap:anywhere;
    }
    /* 道中の距離は行き先の一行にまとめる。到着後は味方を待つ理由を戻す。 */
    html:root body #hud.kg-retreat.kg-withdrawing:not(.kg-at-line):not(.kg-at-exit) :is(#battle-notices,#choice-tasks) #objectives:not(.expand) li.cur small:not(.goal-place) {
      display:none !important;
    }
    /* 正式な退却の歩数は本文にある。十二歩先の案内点までの距離を添えない。 */
    html:root body #hud.kg-retreat.kg-withdrawing #battle-notices:not(.choosing):has(#objectives.keep-combat-task) #objectives.keep-combat-task:not(.expand) li.cur small.goal-place {
      display:none !important;
    }
    /* 旗に着いたら距離よりも、まだ退いている味方を待つ下知を出す。 */
    html:root body #hud.kg-retreat.kg-at-line #objectives:not(.expand) li.cur small:not(.goal-place) {
      display:block !important; font-size:max(15px, calc(15px * var(--text-scale, 1))); line-height:1.4;
    }
    html:root body #hud.kg-retreat.kg-at-line #objectives:not(.expand) li.cur small.goal-place { display:none !important; }
    /* 退き口では距離に代えて、待つ味方と呼び集める下知を見せる。 */
    html:root body #hud.kg-retreat.kg-at-exit #objectives:not(.expand) li.cur small:not(.goal-place) {
      display:block !important; font-size:max(15px, calc(15px * var(--text-scale, 1))); line-height:1.4;
    }
    html:root body #hud.kg-retreat.kg-withdrawing.kg-at-exit :is(#battle-notices,#choice-tasks) #objectives:not(.expand) li.cur small.goal-place { display:none !important; }
    /* 携帯でも、旗の下で待つ理由を任務一枚の中へ残す。 */
    html:root body #hud.kg-retreat:is(.kg-at-line,.kg-at-exit,.kg-holding) :is(#battle-notices,#choice-tasks) #objectives:not(.expand) li.cur small:not(.goal-place) {
      display:block !important; font-size:max(13px, calc(13px * var(--text-scale, 1))); line-height:1.4;
      white-space:normal !important; overflow-wrap:anywhere; overflow:visible !important;
      height:auto !important; max-height:none !important; text-overflow:clip;
    }
    html:root body #hud.kg-retreat:is(.kg-at-line,.kg-at-exit,.kg-holding) :is(#battle-notices,#choice-tasks) #objectives:not(.expand) li.cur small.goal-place { display:none !important; }
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand) li.cur {
      white-space:normal !important; overflow:visible !important;
      font-size:max(15px, calc(15px * var(--text-scale, 1))); line-height:1.4;
    }
    /* 本文の箱を札の内幅にそろえる。行内の百分率幅と余白で右端を切らない。 */
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list li.cur .obj-text {
      display:block !important; min-width:0;
      white-space:normal !important; overflow:visible !important; overflow-wrap:anywhere;
    }
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list li.cur .obj-now {
      display:block !important; width:100% !important; box-sizing:border-box;
      padding:0 !important; margin:0 !important;
      white-space:normal !important; overflow-wrap:anywhere !important;
      height:auto !important; max-height:none !important; overflow:visible !important;
      -webkit-line-clamp:unset; line-clamp:unset;
    }
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand) li.cur {
      display:block !important;
      width:100% !important; min-width:0 !important; max-width:100% !important;
      box-sizing:border-box; margin:0 !important; padding:0 !important;
    }
    /* 待つ理由の末尾も折り返す。表示する補足の選択は上の段ごとの指定に任せる。 */
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list li.cur small {
      width:auto !important; min-width:0; max-width:100%; box-sizing:border-box;
      white-space:normal !important;
      overflow-wrap:anywhere; overflow:visible !important; text-overflow:clip;
      height:auto !important; max-height:none !important;
      -webkit-line-clamp:unset; line-clamp:unset;
    }
    /* 一の備の補足も、長い日本語を一続きの語として札の右で切らない。 */
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list li.cur :is(.obj-now,small) {
      white-space:normal !important; word-break:normal !important;
      overflow-wrap:anywhere !important; overflow:visible !important;
    }
    /* 携帯の共通札より強く幅を定め、補足も本文と同じ箱の中で折り返す。 */
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand),
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list {
      width:100% !important; min-width:0 !important; max-width:100% !important;
      box-sizing:border-box;
    }
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list li.cur > :is(.obj-text,small) {
      position:static !important; transform:none !important;
      width:100% !important; min-width:0 !important; max-width:100% !important;
      box-sizing:border-box; margin-inline:0 !important; letter-spacing:normal !important;
    }
    /* 補足を行内のまま本文へ続けず、朱の縁の手前で独立して折り返す。 */
    html:root body #hud.kg-retreat:is(.kg-at-line,.kg-at-exit,.kg-holding) :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list li.cur small:not(.goal-place) {
      display:block !important; padding-inline:0 !important; text-indent:0 !important;
    }
    /* 携帯横では欄の百分率幅と札の最小幅を競合させず、補足まで同じ幅で折る。 */
    @media (max-height:500px) {
      html:root body #hud.kg-retreat #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
        width:300px !important; max-width:calc(100vw - 232px) !important;
        min-width:0 !important; box-sizing:border-box;
      }
    }
    /* 地面の案内が札を移しても、本文の箱と赤い縁を別々の幅にしない。
       共通の移動札・一行札の指定より強く、金ヶ崎の任務欄へ収める。 */
    html:root body #hud.kg-retreat #battle-notices:not(.choosing) #objectives:not(.expand),
    html:root body #hud.kg-retreat #battle-notices:not(.choosing) #objectives.ground-order:not(.expand),
    html:root body #hud.kg-retreat #battle-notices:not(.choosing) #objectives#objectives.route-summary:not(.expand) {
      position:relative !important; inset:auto !important; transform:none !important;
      width:100% !important; max-width:100% !important;
      height:auto !important; max-height:none !important; flex:0 0 auto;
      box-sizing:border-box; overflow:visible !important;
    }
    html:root body #hud.kg-retreat #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list,
    html:root body #hud.kg-retreat #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur :is(.obj-text,.obj-now,small),
    html:root body #hud.kg-retreat #battle-notices:not(.choosing) #objectives:not(.expand) #obj-list li.cur .obj-text > .obj-now,
    html:root body #hud.kg-retreat #battle-notices:not(.choosing) #objectives:not(.expand) .battle-action {
      width:100% !important; min-width:0 !important; max-width:100% !important;
      height:auto !important; max-height:none !important; box-sizing:border-box;
      white-space:normal !important; word-break:normal !important; overflow-wrap:anywhere !important;
      overflow:visible !important; text-overflow:clip; -webkit-line-clamp:unset; line-clamp:unset;
      font-size:max(16px, calc(16px * var(--text-scale, 1))) !important; line-height:1.4 !important;
    }
    /* 空白で区切られた下知も、句ごとの折返し禁止を引き継がない。
       親だけを折り返しても、中の句が札より長いと右端で切れてしまう。 */
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand) .obj-now .task-phrase {
      display:inline !important; white-space:normal !important; overflow-wrap:anywhere;
    }
    /* 今の下知は一度だけ出す。共通の退避用の添え書きで同じ文を二重にしない。 */
    html:root body #hud.kg-retreat :is(#battle-notices,#choice-tasks) #objectives:not(.expand) #obj-list li.cur :is(.obj-full,.retreat-caption) {
      display:none !important;
    }
    /* 共通の移動札の指定にも勝たせ、守備中に退避の操作を二重に出さない。
       正式に退く間と手当てへの移動では、短い操作の説明を残す。 */
    html:root body #hud.kg-retreat #battle-notices #objectives.travel-retreat:not(.expand) #obj-list li.cur .retreat-caption {
      display:none !important;
    }
    html:root body #hud.kg-retreat:is(.kg-withdrawing,.kg-treating) #battle-notices #objectives.travel-retreat:not(.expand) #obj-list li.cur .retreat-caption {
      display:block !important; white-space:normal !important; overflow-wrap:anywhere;
      font-size:max(13px, calc(13px * var(--text-scale, 1))) !important; line-height:1.4;
    }
    html:root body #hud.kg-retreat:is(.kg-withdrawing,.kg-treating) #battle-notices #objectives .retreat-gesture {
      width:24px !important; height:24px !important;
    }
    /* 対処の札と今の下知が同じ時は一度だけ示し、守る備の補足は残す。 */
    html:root body #hud.kg-retreat.kg-repeat-order #battle-notices #objectives:not(.expand) #obj-list li.cur .obj-now {
      display:none !important;
    }
    /* 短い退却命令と歩数付きの任務が重なった時は、歩数のある方を残す。 */
    html:root body #hud.kg-retreat.kg-repeat-route-order #battle-notices #objectives:not(.expand) .battle-action {
      display:none !important;
    }
    html:root body #hud.kg-retreat.kg-repeat-route-order #battle-notices #objectives:not(.expand) #obj-list li.cur .obj-now {
      display:block !important;
    }
    /* 守る釦の補足を一字だけ次の行へ送らず、戦場の右側を空ける。 */
    html.touch body #hud.kg-retreat #wait-guard {
      width:248px; grid-template-columns:32px minmax(0,1fr) 24px;
      column-gap:6px; padding:6px; min-height:72px;
    }
    html.touch body #hud.kg-retreat #wait-guard :is(span,small) {
      font-size:max(16px, calc(16px * var(--text-scale, 1))); line-height:1.4;
    }
    html:root body #hud.kg-retreat #battle-notices #subtitle {
      position:relative !important; inset:auto !important; transform:none !important;
      width:100% !important; margin:0 !important; max-height:none !important;
    }
    .battle-retry.kg-retry {
      display:flex; flex-direction:column; gap:8px;
      width:min(360px, calc(100vw - 16px)) !important;
    }
    .battle-retry.kg-retry .retry-reading { display:contents; }
    .battle-retry.kg-retry h2 { order:0; font-size:20px !important; margin:0 !important; }
    .battle-retry.kg-retry > p { order:1; margin:0 !important; }
    .battle-retry.kg-retry .retry-actions { order:2; }
    .battle-retry.kg-retry [data-cause] { display:none; }
    .battle-retry.kg-retry .retry-reading > p:last-child {
      order:3; margin:0 !important; font-size:15px !important; line-height:1.4;
    }
    /* 以前の退却札の指定より優先し、任務は右上の一行へまとめる。 */
    html:root body #hud.kg-retreat.prog-on #battle-notices#battle-notices:not(.choosing) #objectives#objectives:not(.expand),
    html:root body #hud.kg-retreat.prog-on #battle-notices#battle-notices #battle-message#battle-message :is(#subtitle,.battle-notice),
    html:root body #hud.kg-retreat.prog-on :is(#tutorial,#situation,#skiphint,.battle-action) {
      display:none !important;
    }
    html:root body #hud.kg-retreat #h-prog .pg-st span {
      white-space:nowrap !important; overflow-wrap:normal; word-break:keep-all;
    }
    /* 11/6 kaito 九1・十1：右上は①〜⑤の目標を最初から全部並べ、果たした物に✓。一行の札は出さない。 */
    html:root body #hud#hud#hud.kg-retreat #h-prog#h-prog#h-prog { display:none !important; }
    #kg-goals { position:absolute; right:calc(16px + env(safe-area-inset-right,0px)); top:232px; z-index:4; pointer-events:none;
      padding:8px 12px 9px 10px; background:rgba(14,12,10,.7); border-radius:6px; box-shadow:0 2px 10px rgba(0,0,0,.35);
      color:#e6dfd2; text-shadow:0 1px 2px rgba(0,0,0,.8); max-width:min(400px, calc(100vw - 140px)); }
    html:root body #hud:has(#kg-goals:not([hidden])) #center-call .cc.blue { display:none !important; }
    /* K365 クラウド（照らし直し・874×402 の200秒）：峠の朝倉の頭上の▼が上の両軍の数の帯（#armybar）の上に描かれ、数と任務の帯が読めなかった。帯を▼より上の層に */
    html:root body #hud.kg-retreat #armybar { z-index:3; }
    /* K358（写真 844×390）：この戦は両軍の札が上の真ん中にあり、共通の知らせ（上の左〜62vw）が「朝倉の騎馬武者を討った」で札に重なった。札の下・釦の右へ下ろす */
    html:root body #hud#hud.kg-retreat #center-call { top:calc(96px + env(safe-area-inset-top,0px)) !important; left:calc(160px + env(safe-area-inset-left,0px)) !important; right:38vw !important; }
    #kg-goals[hidden], #hud.photo #kg-goals, #hud.ending #kg-goals, body:has(#pause:not([hidden])) #kg-goals, #hud:has(#bigmap:not([hidden])) #kg-goals { display:none !important; }
    #kg-goals ol { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:4px; }
    #kg-goals li { font-size:15px; line-height:1.35; display:flex; gap:8px; align-items:baseline; }
    #kg-goals li b { flex:none; width:1.1em; font-weight:700; }
    #kg-goals li.now { color:#fff; font-weight:800; background:rgba(224,38,26,.3); border-radius:4px; margin:0 -5px; padding:1px 5px; }
    #kg-goals li.done { color:#a9a294; }
    #kg-goals li.done b { color:#9fe08a; }
    #kg-goals li.done span { text-decoration:line-through; text-decoration-color:rgba(169,162,148,.7); }
    /* 11/6：横長の携帯では左下の命の札に重なっていたので、右上の地図の下へ。 */
    @media (max-height:500px) { #kg-goals { top:calc(124px + env(safe-area-inset-top,0px)); bottom:auto; right:calc(12px + env(safe-area-inset-right,0px)); max-width:min(360px, 46vw); padding:5px 9px; } #kg-goals li { font-size:12.5px; } #kg-goals ol { gap:1px; } }
    /* 九3・十二1：両軍の今の兵の数の棒を上に常に出す。 */
    html:root body #hud#hud#hud.kg-retreat #armybar#armybar:not([hidden]) { display:grid !important; opacity:1 !important; visibility:visible !important; }
    /* 11/19 クラウド11（K374・iPad）：大きな地図を開いても上の『常に出す』が勝ち、兵数の棒と目標の札が地図の頭に重なった。地図の間だけ隠す（共通の hud_cards と同じ） */
    html:root body #hud#hud#hud#hud.kg-retreat.bigmap-open :is(#armybar#armybar, #kg-goals) { visibility:hidden !important; }
    /* 11/8 mb1108 ①②：両軍の数が札の外の上の真ん中に字だけ浮き、目標の札は画面の中ほどで敵の▼と重なった。数を右上の一枚の札の頭に、目標をそのすぐ下に */
    /* 11/15 クラウドせ（act bot：#kg-goals が右上の小さな地図 #jk-map に198回重なる）：数と目標の札は地図の左へ並べる */
    #hud.kg-retreat #armybar { left:auto; right:calc(196px + env(safe-area-inset-right,0px)); transform:none; width:min(400px, calc(100vw - 140px)); box-sizing:border-box;
      grid-template-columns:1fr auto 1fr; gap:6px; padding:5px 10px 3px; background:rgba(14,12,10,.7); border-radius:6px 6px 0 0; }
    #hud.kg-retreat #armybar::before { display:none; }
    /* 11/14 K104②：行き先の▼に「一の備」「峠道の柵」の字を添えない（ピンだけ） */
    #hud.kg-retreat #goal-sign .gs-tag span { display:none !important; }
    #hud.kg-retreat #armybar, #hud.kg-retreat #kg-goals { z-index:9; }
    /* K104 11/14 司令塔①：右上の任務札が五行の一覧だった。画面の決まり（右上のミッションの一行）どおり、今の目標の一行だけを出す */
    #kg-goals li:not(.now) { display:none !important; }
    #kg-goals li.now { margin:0; }   /* 敵の▼を札の上に重ねない */
    /* 危険時の赤い幕は、任務と命・疲れの札の後ろへ置く。 */
    #hud.kg-retreat #brinkfx { z-index:0; }
    #hud.kg-retreat #jk-vit { z-index:9; }
    #hud.kg-retreat #kg-goals { right:calc(196px + env(safe-area-inset-right,0px)); top:calc(12px + env(safe-area-inset-top,0px) + var(--kg-ab-h, 40px)); width:min(400px, calc(100vw - 240px)); max-width:none; box-sizing:border-box; border-radius:0 0 6px 6px; }
    @media (max-height:500px) {
      #hud.kg-retreat #armybar { right:calc(120px + env(safe-area-inset-right,0px)); width:min(360px, 46vw); }
      #hud.kg-retreat #kg-goals { right:calc(120px + env(safe-area-inset-right,0px)); width:min(360px, 46vw); }
    }
    /* 11/19 クラウド11（K374・iPad 横 1180×820）：高さ700・幅1100を超える画面では右上の地図が208px（hud の map-back と同じ段）。196px では兵数の棒が地図の下へ28px潜り、敵の数が切れた */
    @media (min-height:700px) and (min-width:1100px) {
      #hud.kg-retreat :is(#armybar, #kg-goals) { right:calc(16px + 208px + 12px + env(safe-area-inset-right,0px)); }
    }
  `;
  // 12/23 K104（Web 844×390 の写真 docs/review/list1_1223/K104_mae.jpg）：この戦だけの右上の札（#kg-goals と上へ寄せた #armybar）が、12/19 からの左上の釦の列に重なり、味方の数と任務が読めなかった。
  //   全戦共通の右上の札（hud_goals の両軍の数＋任務の一行）へ戻す。この戦だけの札の決めの行は入れない（?kg1223=0 で前）
  if (KG_COMMON_HUD) layout.textContent = layout.textContent.split('\n').filter((l) => !/#armybar|#kg-goals|#h-prog#h-prog#h-prog \{ display:none/.test(l)).join('\n');
  document.head.appendChild(layout); root.classList.add('kg-retreat');
  // 十二秒の救命判定は保ち、危険の札だけ短く出す。
  rt.hud.notices.push = (text, priority, seconds, kind, valid) => {
    if (kind === 'warn' && /^危ない/.test(text)) {
      seconds = 2.8;
      if (/味方の列か物陰/.test(text)) text = '危ない！味方の列か物陰へ退け';
    }
    return pushNotice(text, priority, seconds, kind, valid);
  };
  let retryDialog = null;
  rt.hud.update = (dt, battle) => {
    kgFoeSigns(rt);
    // 11/7 fixc0422 五1：途中で見えた武将の「人物の説明」の見出し（徳川家康の説明など）は出さない。名は頭上の名札で常に出る。
    if (rt.hud.peopleNames && rt.hud.peopleIntroduced) for (const p of rt.hud.peopleNames.values()) if (p) rt.hud.peopleIntroduced.add(p.id);
    root.classList.toggle('kg-withdrawing', !rt.over && rt.player.u.alive &&
      !!(rt.G.lord || F.fleeing || F.step === 2 || F.step === 4));
    root.classList.toggle('kg-at-exit', !rt.over && !!F.fleeing && rt.distTo(KUTSUKI) < KUTSUKI.r);
    root.classList.toggle('kg-at-line', !rt.over && !F.fleeing && (F.step === 2 || F.step === 4) && rt.distTo(LINES[F.line]) < LINES[F.line].r);
    root.classList.toggle('kg-holding', !rt.over && !F.fleeing &&
      (F.dpOn || F.step <= 1 && F.firstLineReached) && rt.distTo(LINES[F.line]) < LINES[F.line].r + 8);
    if (!rt.player.u.alive || rt.retryOpen) {
      rt.hud.subQ.length = 0; rt.hud.subT = 0; rt.hud.subDrop = false;
    }
    update(dt, battle);
    root.classList.toggle('kg-treating', !!rt.hud.retreatGuide?.active && !!rt.hud.retreatGuide.treatment);
    if (rt.t >= (F.orderCheckAt || 0)) {
      F.orderCheckAt = rt.t + 0.2;
      const action = rt.hud.actionLabel, now = root.querySelector('#obj-list li.cur .obj-now');
      root.classList.toggle('kg-repeat-order', !!(action && !action.hidden && now &&
        action.textContent.trim() === now.textContent.trim()));
      root.classList.toggle('kg-repeat-route-order', !!(action && !action.hidden && now &&
        kgRepeatedRouteOrder(rt, action.textContent.trim(), now.textContent.trim())));
    }
    // やり直しの札を開いた時だけ整える。釦と元のやり直し処理は使い続ける。
    if (!rt.retryOpen) { retryDialog = null; return; }
    if (retryDialog?.isConnected) return;
    const d = document.querySelector('.battle-retry');
    if (!d) return;
    retryDialog = d; d.classList.add('kg-retry');
    d.querySelector('.retry-reading').setAttribute('aria-label', '結果とやり直しの説明');
    d.querySelector('.retry-reading > p:last-child').textContent = '戦功と傷も戻る（城下は残る）。十五秒で結果へ。';
  };
  F.restoreNotices = () => {
    rt.signalCue = signalCue;
    rt.hud.say = say; rt.hud.bark = hudBark; rt.hud.banner = banner; rt.hud.update = update;
    rt.hud.notices.push = pushNotice;
    hooks.onGunAtPlayer = gunAtPlayer; hooks.onFoeVolleyCall = volleyCall;
    // 共通の画面は次の戦でも使う。専用の目標と敵印を残さない。
    F.goalEl?.remove(); F.foeSignBox?.remove();
    F.goalEl = F.foeSignBox = null;
    F.foeSignEls = F.foeSignList = null; F.foeSignShown = 0;
    root.style.removeProperty('--kg-ab-h');
    root.classList.remove('kg-retreat', 'kg-withdrawing', 'kg-at-exit', 'kg-at-line', 'kg-holding', 'kg-repeat-order', 'kg-repeat-route-order', 'kg-treating'); layout.remove();
  };
  // 共通の台詞も、この戦では実際の討死に結び付ける。遅れて届く声にも猶予を残す。
  rt.onKill = (u, by) => {
    if (u.team === rt.player.u.team && !u.alive && !u.civ && !u.isStruct && rt.distTo(u.pos) < 24) F.allyDownAt = rt.t;
    return kill(u, by);
  };
  const allowed = (text) => {
    if (!rt.player.u.alive || rt.retryOpen) return false;
    // 刃の警告は一度だけ。危険の知らせも連続して台詞に積まない。
    if (/刃が光った/.test(text)) {
      if (F.bladeNotice) return false;
      F.bladeNotice = true;
    }
    if (/危ない|矢玉は構え|後ろから来た/.test(text)) {
      if (rt.t < (F.hurtNoticeAt ?? -99) + 12) return false;
      F.hurtNoticeAt = rt.t;
    }
    if (/無念じゃ|あの者が討たれたか|仲間が討たれたか/.test(text) && !(rt.t - (F.allyDownAt ?? -99) <= 8)) return false;
    if (/囲まれ|四方から敵|後ろにも敵|取り籠め/.test(text)) {
      if (rt.t < (F.encircleAt ?? -99) + 30) return false;
      F.encircleAt = rt.t;
    }
    return true;
  };
  // 台詞から直接届く組頭の催促にも、今の下知を使う。
  const currentOrder = (text) => {
    const withdrawing = rt.G.lord || F.fleeing || F.step === 2 || F.step === 4;
    // 攻め戦の助言で備を離れさせない。敵の列の危険と、今の下知を一緒に伝える。
    if (/^槍衾だ/.test(text)) return withdrawing
      ? '敵の槍列を避け、組と退き道へ急げ'
      : '敵の槍列へ踏み込むな。味方の列で迎え撃て';
    if (/^鉄砲の列だ/.test(text)) return withdrawing
      ? '敵の鉄砲だ。物陰を通って組と退け'
      : '敵の鉄砲だ。物陰に伏せよ';
    if (/敵が背を見せた！.*追え|敵が下がった！.*押せ|敵が崩れた！.*押せ|敵の列が乱れて.*突け|撃ち終えたぞ！.*寄せよ|敵の鉄砲は弾込め.*詰めよ|敵が息を継いで.*寄せよ|敵が退いて列を組み直す.*休ませるな/.test(text)) {
      return withdrawing ? '追手が緩んだ。組と退き道へ急げ' : '深追いするな。旗の下で備えよ';
    }
    if (!/北の味方の旗へ寄れ|今の任務を急げ/.test(text)) return text;
    if (F.fleeing || rt.G.lord) return '残った組と若狭への道へ退け';
    if (F.step === 2 || F.step === 4) return `${LINES[F.line].mark}の旗へ退け`;
    return 'この備の旗の前で追手を止めよ';
  };
  rt.hud.say = (who, text, dur, urgent, detail) => {
    text = currentOrder(text);
    if ((rt.G.lord || F.fleeing || F.step === 2 || F.step === 4) && /ここを動くな|一歩も通すな/.test(text)) return false;
    if (!allowed(text)) return false;
    if (/危ない|矢玉は構え|後ろから来た/.test(text)) text = '味方の列か物陰へ退け';
    if (/刃が光った/.test(text)) text = '刃が光った。敵に向かって構えよ';
    const order = detail?.task || urgent || /木下|明智|池田|伝令|使番/.test(who || '') || /任務|守れ|待て|退け|戻れ|構え|向かえ|進め|放て/.test(text);
    if (!order && (rt.hud.subT > 0 && rt.hud.shownLine?.important || rt.hud.subQ.some(q => q.important))) return false;
    // 新しい下知を今出す。古い札を読み続けず、記録は元の仕組みに残す。
    const ok = say(who, text, dur, urgent, detail);
    if (ok && rt.hud.subQ.length) {
      const line = urgent || /伝令|使番/.test(who || '') ? rt.hud.subQ[0] : rt.hud.subQ[rt.hud.subQ.length - 1];
      rt.hud.subQ.length = 1; rt.hud.subQ[0] = line; line.dur = 2.8;
      rt.hud.subT = 0; rt.hud.subDrop = false; window.speechSynthesis?.cancel();
    }
    return ok;
  };
  rt.hud.bark = (text, warn) => {
    const withdrawing = rt.G.lord || F.fleeing || F.step === 2 || F.step === 4;
    text = currentOrder(text);
    if (withdrawing && /ここを動くな|一歩も通すな/.test(text)) return false;
    if (F.melee) return rt.hud.say('兵', text, 2.8);
    if (!allowed(text)) return false;
    return hudBark(text, warn);
  };
  rt.hud.banner = (title, sub) => {
    if (title === '重傷' || title === '討死') return banner(title, sub);
    if (title === '任務失敗') return rt.hud.say('', '任務失敗。味方と退き道へ急げ', 2.8);
    return F.melee && !F.fleeing && !F.ending
      ? rt.hud.say('組頭', sub || title, 2.8) : banner(title, sub);
  };
  rt.soldierCall = (key, pos, who = '兵') => {
    if (who.startsWith('味方')) {
      const withdrawing = rt.G.lord || F.fleeing || F.step === 2 || F.step === 4;
      // 退く下知の間は救援へ引き返させず、声も組と下がる合図へそろえる。
      // 敵の「押せ」と、守備中の助けを求める声は残す。
      if (key === 'advance' || key === 'push' || withdrawing && key === 'help') key = withdrawing ? 'retreat' : 'spear';
    }
    return call(key, pos, who);
  };
  rt.bark = (text, warn) => {
    // 使番の報せは隊名付きで届く。道を退いている隊を守備中と呼ばない。
    if (text.endsWith('に命が届いた。その隊は持ち場を守っている') && F.tono) {
      for (const g of F.tono) if (g.retreatOnly && g.order === 'path' && text.startsWith(`${g.name}に`)) {
        text = text.replace('その隊は持ち場を守っている', 'その隊は退き道を進んでいる');
        break;
      }
    }
    if (text === '味方の隊は持ち場を守っている' || text === '味方の隊は前へ進んでいる') {
      text = rt.G.lord || rt.flags.fleeing || rt.flags.step === 2 || rt.flags.step === 4
        ? '味方に続き、組と次の旗へ退け'
        : '味方は主力が退くまで追手を止めている';
    }
    return bark(text, warn);
  };
}
function retreatFailure(rt, reason) {
  if (rt.flags.failureShown) return;
  rt.flags.failureShown = true;
  rt.tracker.main = false;
  // 自分の任務の判定は、遠い出来事の伝令を待たずに知らせる。
  rt._bannerT = rt.t;
  rt.hud.banner('任務失敗', `${reason}。残る味方を連れ、退き道へ急げ`);
}

// 手傷を負った兵も隊と同じ道を退く。傷を治したり、退き口へ飛ばしたりしない。
function woundedRetreatTick(rt) {
  const F = rt.flags;
  if (F.ending || F.woundedRetreatAt > rt.t) return;
  F.woundedRetreatAt = rt.t + 0.5;
  for (const g of F.tono) {
    if (g.order !== 'path' && !F.fleeing) continue;
    if (g.order === 'path') {
      // 出発後に死傷が増えても、生きた列を前へ詰める。兵自身は歩いて移る。
      // 後送中の兵を持ち場への到着人数に含めると、横備えへ戻れず道で止まる。
      let slot = 0, changed = false;
      for (const u of g.units) if (kgActive(u)) {
        if (u.slot !== slot) changed = true;
        u.slot = slot++;
      }
      g.arriveCount = Math.ceil(slot * 0.6);
      for (const u of g.units) if (!kgActive(u)) u.slot = slot++;
      if (changed) {
        g._tailCheckAt = 0; g._arriveCheckAt = 0; g._fitAt = 0;
        g._slotFit = null;
      }
    }
    for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && (u.woundOut || u.rearWound)) {
      // 隊の現在地へ直進させると、橋や谷の曲がりを外れて取り残される。
      // 無名兵の後送先も古い備に残さない。手傷の休み時間は延ばさない。
      // 負傷した兵自身の位置から道をたどり、隊の退く先へ歩かせる。
      const wound = u.woundOut || u.rearWound;
      retreatWay(rt, g.dest || g.anchor, u.pos, wound.to);
      if (u.woundOut) wound.t = rt.army.time + 2;
    }
  }
}
// 新手を出す時だけ数える。味方の追いつく分を空け、遠景は軽い兵のまま。
function cappedList(rt, list) {
  // 11/3 b100：本物の兵は二百五十人ほどまで（CLAUDE.md）。二百二十五では先手が十七人で頭打ちになり、敵が薄かった
  // 11/20 クラウド（act bot 四本とも一の備・川の砦で本人の二十五m 内の敵が百五十〜二百秒 0）：軍勢の塊（fujin_layout の kanegasaki・本物の兵 120〜200）が
  //   この数えに入り、追手の枠が空かず、寄せが七〜十四人ずつしか出なかった。塊（g._fjR）は数えない（塊の数は fujin_place が自分の上限で決める）
  let room = 245;
  for (const u of rt.army.units) if (u.alive && !u.isStruct && u.type !== 'dummy' && !u.group?._fjR) room--;
  return list.map((q) => { const n = Math.max(0, Math.min(q.n, room)); room -= n; return { ...q, n }; });
}
// 遠景の同じ位置で実兵へ引き継ぐ。見えている列も待たせず、小隊ごとに出す。
function enemyGroup(rt, o, list) {
  const g = spawnEnemy(rt, { fixed: true, noGuard: true, formation: 'yari', ...o }, []);
  g.kgPending = true;
  rt.flags.pursuers.push({ g, list, at: o.anchor, source: o.anchor.x > 40 ? 2 : o.anchor.x < -20 ? 1 : 0, rush: !!o.rush });
  return g;
}
// 本物の兵の上限で目標の追手が出せない時は、遥か後ろ（本人から百歩より遠く、見えない所）に取り残された朝倉の兵を
//   峠へ引き上げたことにして場から外す（討たれた数には入れない）。遠い者から順に、要る数だけ。
// 11/14 K104 iMac二十六：味方の新手（depth_reserve）は、浅井の離反の後は今の備の前で槍を構えて待ち受ける（前は一番近い敵へ六十歩も駆け、
//   一の備の三十歩先で朝倉の先手と打ち合い、先手が備まで寄せて来なかった＝K103）。殿が次の備へ退くと、その備に残って追手を止める
//   （取り残される組。見えない遠くへ離れたら kgMakeRoom・depth_reserve の外しで場から外れる）。
// 11/18 夜50-03（act bot 14本すべてで最後の段の本人の討ち取り0・probe 567秒：狭路の砦の段で、退いて来た味方（殿の組・探す間合い110）と
//   味方の新手23人が旗から三十歩前 (-10〜-15,72〜74) へ出て追手と打ち合い、追手が旗の本人まで一人も来なかった）：
//   狭路の砦の段の間は、殿の組と狭路の味方の新手を旗の前の十二歩に置き、探す間合いを十六歩に（追手は旗まで寄せ、本人と槍を合わせる）
function kgNarrowHome(rt) {
  const F = rt.flags;
  if (F.line !== 2 || F.fleeing || F.ending || rt.over || !String(rt.phase || '').startsWith('l') || rt.t < (F.kgNhT || 0)) return;
  F.kgNhT = rt.t + 2;
  const L = LINES[2];
  let k = 0;
  for (const g of rt.army.groups) {
    if (g.team !== 0 || !g.count || g.routed || g.isPlayerSquad || g.order === 'flee' || g.order === 'path' || g.order === 'move') continue;
    if (!(F.tono?.includes(g) || (g.name === '味方の新手' && g.kgLine === 2))) continue;
    if (g.seekRange > 16) g.seekRange = 16;
    const c = g.center();
    if (Math.hypot(c.x - L.x, c.z - L.z) > 20) { g.anchor = { x: L.x + ((k % 3) - 1) * 6, z: L.z - 6 + Math.floor(k / 3) * 4 }; g._fitAt = 0; }
    k++;
  }
  // 11/19 クラウド（K338・act bot 十本の狭路の段で本人の三十m 内の敵が百五十秒ほど 0）：味方の新手（二の列・号令 attack）と退いて来た味方が
  //   柵の北の谷 (-10〜-30, 55〜90) へ出て追手と打ち合い、追手は柵の手前で崩れて一人も旗まで来なかった。
  //   柵より十六歩以上北へ出た二の列の組は、柵の後ろ（南へ六〜十四歩）で控えさせる（殿の組は上のとおり柵の前で槍を構える）
  let j = 0;
  for (const g of rt.army.groups) {
    if (g.team !== 0 || !g.count || g.routed || g.isPlayerSquad || g.isRunner || g.order === 'flee' || g.order === 'retreat' && g.kgFenceBack) continue;
    if (g.name !== '味方の新手' && g.name !== '退いて来た味方') continue;   // 退いて来た味方は殿の組（F.tono）にも入るが、谷へ出たら同じく柵の後ろへ
    const c = g.center();
    if (c.z > L.z - 16 || c.z < L.z - 75) continue;
    // 号令 hold では兵が谷で一人ずつ斬り合ったまま戻らなかった（流しで二十人余りが谷に残る）。斬り合いを解き、退く号令で柵の後ろへ歩かせ、着いたら構えさせる
    const to = { x: L.x + ((j % 3) - 1) * 7, z: L.z + 6 + Math.floor(j / 3) * 4 };
    j++;
    g.kgFenceBack = true;
    g.order = 'retreat'; g.dest = to; g.path = null; g.focus = null; g.stay = false; g.seekRange = 6; g._fitAt = 0;
    for (const u of g.units) if (u.alive && !u.fleeing) { u.target = null; u.atk = null; u.moveTo = null; }
    g.onArrive = (gr) => { gr.order = 'hold'; gr.anchor = { x: to.x, z: to.z }; gr.facing = Math.PI; gr.dest = null; gr.onArrive = null; gr.seekRange = 12; gr._fitAt = 0; };
  }
}
// 11/18 夜50-03（金ヶ崎の負けの型の多く＝本人が四〜六人に囲まれ、退く途中で一太刀14〜17が重なって倒れる）：
//   難しさの設定の「本人へ同時に掛かる数」（settings.js DIFFICULTY.attackers・普通3）は戦の中で使われていなかった。
//   金ヶ崎では本人の四m 内で本人を狙う敵をその数までにし、余りは四・五m の輪で順を待つ（敵の数・傷の重さは変えない）
function kgCrowdCap(rt) {
  const F = rt.flags, me = rt.player?.u;
  if (!me?.alive || rt.t < (F.kgCcT || 0)) return;
  F.kgCcT = rt.t + 0.25;
  const max = rt.D?.attackers ?? 3, P = me.pos, near = [];
  for (const u of rt.army.units) {
    if (u.team !== 1 || !u.alive || u.gone || u.fleeing || u.isStruct || u.target !== me) continue;
    const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
    if (d < 4) near.push({ u, d, busy: !!(u.atk || u.swing) });
  }
  if (near.length <= max) return;
  near.sort((a, b) => (b.busy - a.busy) || (a.d - b.d));
  for (let i = max; i < near.length; i++) {
    const u = near[i].u;
    if (u.atk || u.swing) continue;
    // 余りを近くの味方へ向けると殿の組が削られ『備が崩れた』負けが出た（act bot 654秒）。輪で順を待つだけ
    const a = Math.atan2(u.pos.x - P.x, u.pos.z - P.z);
    u.target = null; u.moveTo = { x: P.x + Math.sin(a) * 4.5, z: P.z + Math.cos(a) * 4.5 }; u.aiT = 1.5;
  }
}
// 11/18 夜50-03（kanegasaki_spec_1109「朝倉＝追撃の主力（前線の顔は朝倉景健、総大将の義景は後方で追ってこない）」）：景健は遠くの布陣の印だけで、
//   戦の場に顔が無かった。川の砦の殿の段で、川向こうの北の岸（川の砦から四十歩余り）に景健の旗本を立て、本手の寄せを差し向ける。
//   景健は姉川・刀根坂の後まで生きた人なので討たれない（床几に座らず馬上で差配・寄せられても動かない）
function kgKagetake(rt) {
  const F = rt.flags;
  if (F.kagetake || rt.G?.lord) return;
  F.kagetake = spawnEnemy(rt, { fixed: true, faction: 'asakura', name: '朝倉景健の旗本', anchor: { x: 14, z: -8 }, facing: 0, width: 5, aggro: 0, seekRange: 4, order: 'hold', noRout: true },
    dress([{ type: 'busho', n: 1, o: { name: '朝倉景健', invuln: true, horse: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 2 }], ASAKURA));
  F.kagetake.order = 'hold'; F.kagetake.stay = true; F.kagetake.fire = false;
  // 11/18 夜50-03（act bot 564秒：本人が川を渡って景健の旗本と斬り合い、旗本の侍の傷72で倒れた＝討たれない将の組と戦う形）：旗本は差配の場を見せるだけ。狙われず、自分からも掛からない
  F.kagetake.seekRange = 0; F.kagetake.aggro = 0;
  for (const u of F.kagetake.units) u.noTarget = true;   // 川越しに殿を撃たない（差配するだけ）
  for (const u of F.kagetake.units) if (u.type === 'busho') u.announced = true;
  rt.after(9, () => { if (!rt.over && F.kagetake?.units.some((u) => u.alive && u.name === '朝倉景健')) rt.say('朝倉景健', '殿の隊を囲め！　信長を逃がすな！', 3.5); });
}
function kgAllyReserveHold(rt) {
  const F = rt.flags;
  if (!F.betrayed || F.ending || !rt.def.reserveNoAlly) return;
  const S = F._dr;
  // 新手を作らない段に入ったら、まだ並んで待つ味方の備も、その場の守りに替える（本人の後ろに付いて回らない）
  if (S?.A?.length && rt.def.reserveNoAlly?.(rt)) for (const g of S.A.splice(0)) { g.stay = false; g.fire = true; g.kgLine = Math.max(0, (F.line || 0) - 1); }
  let n = 0;
  for (const u of rt.army.units) if (u.team === 0 && u.alive && !u.dying && !u.isStruct) n++;
  F.kgAllyN = n;
  const me = rt.player.u.pos;
  for (const g of rt.army.groups) {
    if (g.team !== 0 || g.name !== '味方の新手' || g.stay || !g.count || g.routed) continue;
    if (g.kgLine === undefined) g.kgLine = F.line || 0;
    const L = LINES[g.kgLine], left = (F.line || 0) > g.kgLine || !!F.fleeing;
    // 取り残された組は、本人から六十歩より遠く見えなくなった者から場を外す（後ろで槍の音が止む。枠を前の追手に空ける）
    if (left) for (const u of [...g.units]) if (u.alive && !u.gone && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) > 60 && !sightPoint(rt, u.pos)) { try { rt.army.despawn(u); } catch (e) { /* 外せなければそのまま */ } }
    if (!g.count) continue;
    // 今の備では、柵と殿の組の後ろ（南へ六歩）で二の列として控える。前に出て寄せを先に討ち尽くすと、旗のそばまで追手が来なかった（川の砦で三百秒 打ち合いが無い流しがあった）
    let ax = L.x + ((g.id ?? 0) % 3 - 1) * 7, az = left ? L.z - 4 : L.z + 6;
    // 歩けない所（水・崖）なら備の中心へ寄せる（歩けない持ち場で隊が重なって動けなくなるのを防ぐ）
    const W = rt.world;
    if (W?.walkable && (W.walkable(ax, az) === false || W.inWaterAt?.(ax, az))) { ax = L.x; az = L.z; if (W.walkable(ax, az) === false) az = L.z + 6; }
    if (g.kgHeld === left && g.order === 'hold') continue;
    g.kgHeld = left;
    g.order = 'hold'; g.anchor = { x: ax, z: az }; g.facing = Math.PI; g.dest = null; g.focus = null; g.path = null; g.onArrive = null;
    g.formation = 'yari'; g._fitAt = 0; g._slotFit = null;
    g.aggro = 14; g.seekRange = left ? 12 : 11;
    // 取り残された組は長くは持たない（打たれ弱く・崩れもする）。前の版は残った組が川の砦で通る追手を二百秒止め続け、
    //   狭路の砦の三十歩内の敵が段の間 0 だった。後ろで少し槍の音がして止み、追手は次の備へ来る。
    if (left) { g.defMult = 0.35; g.noRout = false; }
  }
}
// 11/14 K103・K104 iMac二十六：朝倉の先手・東の追手の持ち場（anchor）が、崩れて立ち直った後に峠の寄せ口（z -98）へ戻り、
//   一の備の三十〜四十歩先（z -62〜-75）で行き来して備まで寄せて来なかった（測り：100〜330秒 d30〜40 のまま）。一の備の段の間は、
//   出た先手の持ち場を備の槍の六歩先に保つ（止まる→戦う：寄せて槍とぶつかり、崩れたら退く）。
function kgFrontPull(rt) {
  const F = rt.flags;
  // 11/18 夜50-03：一の備の段が終わったら（退く段・次の備）、峠から下ろした先鋒は持ち場に留まり、退く本人を追わない（act bot 293〜297秒 back1 で囲まれ倒れた）
  if (F.kgVanDown && (F.step !== 1 || F.fleeing || String(rt.phase || '').startsWith('back')) && !F.kgVanStay) {
    F.kgVanStay = true;
    for (const g of rt.army.groups) if (g.kgMid && g.count && !g.routed) {
      // 峠道（x 8）の脇に留まると、後から退く森可成の手の道を塞いだ（act bot 376秒 (13,-60) で12回）。道の東の平場（x 24〜30）へ寄って留まる
      const c = g.center(); g.order = 'hold'; g.anchor = c.z < -50 && c.x < 24 ? { x: 26, z: Math.max(-66, Math.min(-58, c.z)) } : { x: c.x, z: c.z }; g.path = null; g.onArrive = null; g.dest = null; g.seekRange = 6; g.aggro = 4; g.focus = null; g._fitAt = 0;
      for (const u of g.units) if (u.alive && !u.atk && !u.swing) { u.target = null; u.moveTo = null; }
    }
  }
  if (F.step !== 1 || F.fleeing || F.ending || !F.w1 || !rt.def.reserveNoAlly) return;   // reserveNoAlly を外すと 11/14 の前の動き（写真の前後の比べ）
  const L = LINES[0];
  for (const g of F.w1) {
    if (!g.count || g.kgPending || g.routed || g.order === 'flee' || g.order === 'path' || g.kgPause) continue;
    if (g.anchor && g.anchor.z >= L.z - 14) continue;
    g.anchor = { x: L.x - 2 + ((g.id ?? 0) % 3 - 1) * 5, z: L.z - 6 }; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 30); g._fitAt = 0;
  }
  // 11/18 夜50-03（K281 厚みの物差し・thickness.mjs）：200秒（一の備の段）に本人から30〜60mの敵の本物が0人（60〜100mに67人）。
  //   広い戦場の備（wide_field.js の「名は伝わらないの備」「遠くの備」）が峠の上 (2,-108〜-111)・疋田の東 (89,-15) の持ち場に留まった。
  //   一の備の段の間は、二線として備の三十五〜四十五歩先（峠道の上・東の平地）へ持ち場を寄せる（先鋒の朝倉の先手の後ろに層が見える）。
  // 陣立て（b_jinkei_g1）の朝倉の先鋒（名は伝わらないの備・遠くの備）は峠の上 (2,-112) に hold で立つ。離反の後は峠道伝いに一の備の三十〜四十歩先の平場へ下ろす
  if (F.betrayed && !F.kgVanDown) {
    F.kgVanDown = true;
    let j = 0;
    for (const g of rt.army.groups) {
      if (g.team !== 1 || !g.count || g.routed || g.kgMid || !g.anchor || !/名は伝わらない|遠くの備/.test(g.name || '')) continue;
      if (g.anchor.x > 60 && g.anchor.z > -30 && g.anchor.z < 0) {   // 疋田の東 (90,-15) の備は東の平地を西へ、一の備の四十歩先へ
        g.kgMid = true; g.stay = false; g.fixed = false; g.depthFree = true; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.45); g.fire = false;   // 打ち込みは待つ備（新手）と同じ・鉄砲は撃たない（act bot 304秒 一の備で鉄砲傷69を受け倒れた）
        const to = { x: 44, z: -14 };
        g.path = [[74, -15], [to.x, to.z]]; g.pathIdx = 0; g.dest = to; g.order = 'path'; g._fitAt = 0; g.focus = null;
        g.onArrive = (gr) => { gr.order = 'hold'; gr.anchor = { x: to.x, z: to.z }; gr.path = null; gr.onArrive = null; gr.seekRange = 18; gr._fitAt = 0; };
        continue;
      }
      if (g.anchor.z > -100 || Math.abs(g.anchor.x) > 20 || j > 1) continue;
      const to = j ? { x: 12, z: -68 } : { x: 24, z: -62 };
      g.kgMid = true; g.stay = false; g.fixed = false; g.depthFree = true; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.45); g.fire = false;   // 打ち込みは待つ備（新手）と同じ・鉄砲は撃たない（act bot 304秒 一の備で鉄砲傷69を受け倒れた）
      g.path = [[3, -100], [4, -86], [5, -77], [8, -70], ...(j ? [] : [[18, -66]]), [to.x, to.z]]; g.pathIdx = 0; g.dest = to;
      g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g._fitAt = 0; g.focus = null;
      g.onArrive = (gr) => { gr.order = 'hold'; gr.anchor = { x: to.x, z: to.z }; gr.path = null; gr.onArrive = null; gr.roadColumn = false; gr.formation = 'line'; gr.seekRange = 18; gr._fitAt = 0; };
      j++;
    }
  }
  let k = 0;
  for (const r of F.wide?.rows || []) {
    const g = r.g;
    if (!g || !g.count || g.team !== 1 || g.routed || g.kgMid || g.order !== 'attack' || !g.anchor) continue;
    if (g.anchor.x > 40) g.anchor = { x: 44 + (k % 2) * 6, z: -16 };
    else if (g.anchor.z < L.z - 50 && g.anchor.x > -12 && g.anchor.x < 30) g.anchor = { x: L.x + 1 + (k % 3 - 1) * 4, z: L.z - 36 };   // 峠道の z -70 は x 5〜29 が歩ける
    else continue;
    g.kgMid = true; g._fitAt = 0; g.seekRange = Math.max(g.seekRange || 0, 24); k++;
  }
}
// 11/15 クラウドせ（K294 金ヶ崎・act bot 二度）：峠道（x 0〜20）の西は z −120〜−72 が歩けない山の塊。共通の待つ備から出た朝倉の新手が、
//   山の向こう（西の田 (-45,-76)）の味方を的にして真っすぐ寄せ、山の縁 (-6,-100)・(-11,-98) で20秒止まり重なった（10回）。
//   また峠道の脇の急な所 (6,-72) を持ち場にした新手も着けず立ち尽くした。新手の兵の行き先まで歩けない時は、峠道を一の備へ下らせてから打ち合わせる。
const kgWalkLine = (W, ax, az, bx, bz) => {
  const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 3));
  for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (W.walkable?.(x, z) === false) return false; }
  return true;
};
function kgReserveRoad(rt) {
  const F = rt.flags, W = rt.world;
  if (F.fleeing || F.ending || !W?.walkable) return;
  // 11/19 ノ三（act bot 191秒 (-9,-107)：待つ新手8人が行き先1mで重なり六組止まった）：北の峠道で動かず重なる朝倉の新手は、一人ずつ横へずらす
  if (rt.t >= (F.kgRoadSp || 0)) {
    F.kgRoadSp = rt.t + 2;
    for (const g of rt.army.groups) {
      if (g.team !== 1 || g.name !== '新手' || !g.count || g.routed) continue;
      const c = g.center();
      if (c.z > -88 || c.x < -26 || c.x > 28) continue;
      const us = g.units.filter((u) => u.alive && !u.gone && !u.dying && !u.atk && !u.swing && Math.hypot(u.vel?.x || 0, u.vel?.z || 0) < 0.3);
      for (let i = 0; i < us.length; i++) for (let k = i + 1; k < us.length; k++) {
        const a = us[i], b = us[k];
        if (Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) > 0.6) continue;
        const j = (b.id ?? k) % 5 - 2, nx = b.pos.x + j * 1.3 + 0.8, nz = b.pos.z + 1.6;
        if (W.walkable(nx, nz) !== false) { b.target = null; b.moveTo = { x: nx, z: nz }; b.aiT = 3; }
      }
    }
  }
  const L = LINES[0];
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.name !== '新手' || g.stay || !g.count || g.routed || g.order !== 'attack' || rt.t < (g.kgRoadT || 0)) continue;
    const c = g.center();
    if (c.z > L.z - 16 || c.x < -26 || c.x > 28) continue;   // 峠道の北の筋の新手だけ（K365 クラウド：山の縁の西 (-19,-97) で重なって止まった新手も拾う）
    let blocked = 0, n = 0;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.dying) continue;
      n++;
      const t = u.moveTo || u.target?.pos;
      if (t && (W.walkable(t.x, t.z) === false || !kgWalkLine(W, u.pos.x, u.pos.z, t.x, t.z))) blocked++;
    }
    if (!n || blocked < Math.max(2, n * 0.2)) continue;   // 11/19 モ三：act bot 211秒 (-8,-99) で新手8人が重なって止まった。三割→二割で早く下らせる
    g.kgRoadT = rt.t + 25;
    g.anchor = { x: c.x, z: c.z };
    const rz = Math.max(-110, Math.min(-50, c.z)), rx = ROAD[1][0] + (ROAD[2][0] - ROAD[1][0]) * (rz - ROAD[1][1]) / (ROAD[2][1] - ROAD[1][1]);   // 峠道の筋（ROAD の二点目〜三点目）
    g.path = [[rx, rz], [ROAD[2][0], ROAD[2][1]], [8, L.z - 12]];
    g.pathIdx = 0; g.dest = { x: 8, z: L.z - 12 };
    g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g._fitAt = 0; g.focus = null;
    for (const u of g.units) { u.target = null; u.moveTo = null; }
    g.onArrive = (gr) => { gr.order = 'attack'; gr.path = null; gr.onArrive = null; gr.roadColumn = false; gr.seekRange = 30; };
  }
}
// K104（12/24 クラウド Kaito）：西の谷・北の低地（x -40 より西）に立った朝倉の寄せ手は、的（川の砦の本人）との間の山（x -40〜-5・z -190〜-46）へ
//   真っすぐ寄せて谷で止まり、川の砦の段に一人も着かなかった。谷を南の野へ下り、北の岸から川の砦へ寄せる道に乗せる（人数・強さは同じ）。
function kgWestValley(rt) {
  const F = rt.flags, W = rt.world;
  if (!K104KG || F.fleeing || F.ending || (F.step || 0) < 2 || !W?.walkable || rt.t < (F.kgWvT || 0)) return;
  F.kgWvT = rt.t + 1;
  const L = LINES[F.line || 0], P = rt.player.u.pos;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.kgPending || g.routed || g.stay || g.noAI || g.garrison || g === F.yoshikage || g === F.nagamasa || g === F.kagetake) continue;
    if (g.order !== 'attack' && g.order !== 'move' || rt.t < (g.kgWvT || 0)) continue;
    const c = g.center();
    if (c.z > -50 || c.z < -160 || c.x > (c.z < -122 ? -8 : -36) || c.x < -100) continue;
    const t = g.order === 'move' && g.dest ? g.dest : P;
    if (kgWalkLine(W, c.x, c.z, t.x, t.z)) continue;
    g.kgWvT = rt.t + 60;
    const path = [];
    if (c.z < -122 && c.x > -45) path.push([-46, -130]);
    if (c.z < -100) path.push([-54, -100]);
    if (c.z < -74) path.push([-54, -72]);
    path.push([-50, -44], [-14, -34], [L.x - 2, L.z - 12]);
    g.path = path; g.pathIdx = 0; g.dest = { x: L.x - 2, z: L.z - 12 };
    const fm = g.formation, sp = g.speed;
    g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.tailTol = Math.max(g.tailTol || 0, 24); g.paceFree = true; g.speed = Math.max(sp || 0, 3.2); g.focus = null; g.fixed = false; g._fitAt = 0;
    g.anchor = { x: c.x, z: c.z };
    for (const u of g.units) if (!u.atk && !u.swing) { u.target = null; u.moveTo = null; }
    g.onArrive = (gr) => { gr.order = 'attack'; gr.path = null; gr.onArrive = null; gr.roadColumn = false; gr.formation = fm; gr.speed = sp; gr.paceFree = false; gr.tailTol = 0; gr.seekRange = Math.max(gr.seekRange || 0, 40); gr._fitAt = 0; };
  }
}
// 12/31 クラウド aimi（道案内の抜け探し・紙 docs/specs/michi_nuke_1231.md）：追手は道を下り切ると attack に替わるが、的が探す遠さの外だと峠の柵の北 (6,−61) で
//   二百秒余り立ったままになり、川の砦と狭路の砦の本人へ届かなかった → 的の無いまま八秒動かない追手は、今の備の前まで退き道を下らせる（人数・強さは同じ）。?k1756kg=0 で前
function kgIdleChase(rt) {
  const F = rt.flags;
  if (!K1756KG || F.fleeing || F.ending || (F.step || 0) < 2 || rt.t < (F.kgChT || 0)) return;
  F.kgChT = rt.t + 2;
  const L = LINES[F.line || 0];
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.order !== 'attack' || g.routed || g.stay || g.noAI || g.garrison || g.kgPending || g === F.yoshikage || g === F.nagamasa || g === F.kagetake) continue;
    const c = g.center();
    if (c.z > L.z - 34 || c.z < -125 || Math.abs(c.x - kgRoadX(c.z)) > 40 || g.units.some((u) => u.alive && !u.gone && !u.fleeing && (u.target?.alive || u.atk || u.swing))) { g._kgCh = null; continue; }
    const q = g._kgCh;
    if (!q || Math.hypot(c.x - q.x, c.z - q.z) > 3) { g._kgCh = { x: c.x, z: c.z, t: rt.t }; continue; }
    if (rt.t - q.t < 8) continue;
    g._kgCh = null;
    if (kgChase(rt, g)) g.seekRange = Math.max(g.seekRange || 0, 40);   // 元からある「道へ回して下らせる」手をそのまま使う
  }
}
// 11/18 夜50-03（act bot 802秒で五回）：疋田の道の東の追手（騎馬の侍大将）が尾根の南の平地 (54〜55,-19) で、
//   尾根の上の的（(25,-46) など）へ真っすぐ寄せようとして切岸 (46〜58,-20〜-26) に阻まれ、二十秒以上詰まった。
//   東の平地の朝倉勢で、行き先までの真っすぐな道が歩けない者が三割を越えたら、平地を西へ回って一の備の東の口へ下らせる。
function kgEastRoad(rt) {
  const F = rt.flags, W = rt.world;
  if (F.fleeing || F.ending || !W?.walkable) return;
  // 11/19 夜50-03（act bot 296秒 l2：東の追手の侍が平地 (69,-23) から切岸越しの的 (22,-28) を狙い二十秒止まる★★・組の真ん中は平地の外）：
  //   東の平地で六秒動かず、狙いや行き先までの真っすぐが歩けない朝倉の兵は、一人ずつ平地を西へ回らせる
  if (rt.t >= (F.kgEastU || 0)) {
    F.kgEastU = rt.t + 1;
    for (const u of rt.army.units) {
      if (u.team !== 1 || !u.alive || u.gone || u.fleeing || u.isStruct || u.atk || u.swing) continue;
      if (u.pos.x < 32 || u.pos.z < -27 || u.pos.z > 0) { u._kgEu = 0; continue; }
      if (Math.hypot(u.vel?.x || 0, u.vel?.z || 0) > 0.3) { u._kgEu = 0; continue; }
      const t = u.moveTo || u.target?.pos;
      if (!t || t.z > -18 || kgWalkLine(W, u.pos.x, u.pos.z, t.x, t.z)) { u._kgEu = 0; continue; }
      if ((u._kgEu = (u._kgEu || 0) + 1) < 6) continue;
      // 同じ所の兵に同じ行き先を渡すと一点に重なった（act bot 171秒 (86,-26) 新手7人）。一人ずつ横と前後にずらす
      const j = (u.id ?? 0) % 7;
      u._kgEu = 0; u.target = null; u.moveTo = { x: Math.max(24, u.pos.x - 16) + (j % 3 - 1) * 1.6, z: -16 + (j - 3) * 1.2 }; u.aiT = 4;
    }
  }
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.stay || !g.count || g.routed || g.order !== 'attack' || rt.t < (g.kgEastT || 0) || g === F.yoshikage || g === F.nagamasa || g === F.kagetake) continue;
    const c = g.center();
    if (c.x < 30 || c.z < -26 || c.z > 0) continue;
    let blocked = 0, n = 0;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.dying) continue;
      n++;
      const t = u.moveTo || u.target?.pos;
      if (t && t.z < -20 && (W.walkable(t.x, t.z) === false || !kgWalkLine(W, u.pos.x, u.pos.z, t.x, t.z))) blocked++;
    }
    if (!n || blocked < Math.max(1, n * 0.3)) continue;
    g.kgEastT = rt.t + 25;
    g.path = [[Math.min(c.x, 50), -16], [26, -19], [14, -28]];
    g.pathIdx = 0; g.dest = { x: 14, z: -28 };
    g.order = 'path'; g._fitAt = 0; g.focus = null;
    for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
    g.onArrive = (gr) => { gr.order = 'attack'; gr.path = null; gr.onArrive = null; gr.seekRange = Math.max(gr.seekRange || 0, 30); };
  }
}
// 11/18 夜50-03（act bot 三本で四〜五回）：峠道の東の切岸 (34〜39,-75) へ追い込まれた兵（木下の鉄砲組・朝倉の先手の侍）が、
//   八歩内に足場が無く（army_local_way の recoverGround は八歩まで）、行き先を持ったまま二十秒以上立ち尽くした。
//   歩けない所で四秒動かない兵は、二十四歩内の同じ側の足場へ戻す（本人から二十五歩の内は一秒に半歩ずつ滑らせ、外は置き直す）。
function kgGroundRescue(rt) {
  const F = rt.flags, W = rt.world, A = rt.army;
  if (!W?.walkable || rt.t < (F.kgGrT || 0)) return;
  F.kgGrT = rt.t + 1;
  const me = rt.player?.u?.pos, lim = (W.def.moveLim || 176) - 0.5;
  for (const u of A.units) {
    if (!u.alive || u.gone || u.dying || u.isPlayer || u.isStruct || u.perch || u.climb || u.naka || u.type === 'dummy') continue;
    if (W.walkable(u.pos.x, u.pos.z, u.pos.y)) { u._kgOff = 0; continue; }
    if (Math.hypot(u.vel?.x || 0, u.vel?.z || 0) > 0.3) { u._kgOff = 0; continue; }
    if ((u._kgOff = (u._kgOff || 0) + 1) < 4) continue;
    let q = null;
    for (let r = 2; r <= 24 && !q; r += 1.5) for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, x = u.pos.x + Math.sin(a) * r, z = u.pos.z + Math.cos(a) * r;
      if (Math.abs(x) > lim || Math.abs(z) > lim || !W.walkable(x, z) || A.wallBetween?.(u.pos, -1, { x, z })) continue;
      q = { x, z }; break;
    }
    if (!q) continue;
    const near = me && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 25;
    const d = Math.hypot(q.x - u.pos.x, q.z - u.pos.z), s = near ? Math.min(d, 0.5) / d : 1;
    const x = u.pos.x + (q.x - u.pos.x) * s, z = u.pos.z + (q.z - u.pos.z) * s;
    u.pos.set(x, W.heightAt(x, z), z);
    if (u.mesh) u.mesh.position.copy(u.pos);
    if (s === 1) { u._kgOff = 0; u.aiT = 0; }
  }
}
const K1225KG = typeof location === 'undefined' || !/[?&]k1225kg=0(&|$)/.test(location.search);
function kgMakeRoom(rt, need) {
  const F = rt.flags, me = rt.player.u.pos;
  let room = 245;
  for (const u of rt.army.units) if (u.alive && !u.isStruct && u.type !== 'dummy' && !u.group?._fjR) room--;   // 塊は数えず、消しもしない（上の cappedList）
  if (room >= need) return;
  const far = [];
  for (const u of rt.army.units) {
    if (u.team !== 1 || !u.alive || u.isStruct || u.group === F.yoshikage || u.group === F.nagamasa || u.group?.kgPending || u.group?._fjR) continue;
    const d = Math.hypot(u.pos.x - me.x, u.pos.z - me.z);
    if (d > 100 && !sightPoint(rt, u.pos)) { u._kgFar = d; far.push(u); }
  }
  far.sort((a, b) => b._kgFar - a._kgFar);
  for (let i = 0; i < far.length && room < need; i++, room++) rt.army.despawn(far[i]);
  if (room >= need) return;
  // 11/13 K285：絵の兵を無くすと、遠景から替えた味方と共通の待つ備で本物が二百五十を越え、川の砦の騎馬の追手が出られず
  //   接敵が付かないまま殿が崩れて負けた（act bot）。見えない遠くの味方（殿の組・本人の組・将でない）と、まだ待っている備の兵を退かせる。
  const mine = new Set([...(F.tono || []), ...(rt.squadGroups || [])]), back = [];
  for (const u of rt.army.units) {
    if (!u.alive || u.isStruct || u === rt.player.u || u.type === 'busho' || mine.has(u.group) || u.group?.kgPending || u.group?._fjR) continue;
    if (u.team === 1 && !(u.group?.isReserve && u.group.stay)) continue;
    const d = Math.hypot(u.pos.x - me.x, u.pos.z - me.z);
    if (d > 70 && !sightPoint(rt, u.pos)) { u._kgFar = d; back.push(u); }
  }
  back.sort((a, b) => b._kgFar - a._kgFar);
  for (let i = 0; i < back.length && room < need; i++, room++) rt.army.despawn(back[i]);
}
// 目標に名を書いた追手を、待ち列の先頭に置く（残りの小隊も先頭のまま続けて出る）。
function kgLead(rt, g) {
  const q = rt.flags.pursuers.find(e => e.g === g);
  if (!q) return g;
  q.lead = true;
  rt.flags.pursuers.splice(rt.flags.pursuers.indexOf(q), 1); rt.flags.pursuers.unshift(q);
  return g;
}
function pursuersTick(rt) {
  const F = rt.flags;
  if (F.ending) {
    for (const q of F.pursuers) q.g.kgPending = false;
    F.pursuers.length = 0;
    return;
  }
  if (rt.t < F.pursuersAt || rt.t < (F.nextPursuerAt || 0)) return;
  F.pursuersAt = rt.t + 0.5;
  // 後方で座る義景・長政の本陣は数えない（数えると寄せの兵が一人も出なかった）。
  let active = 0;
  // 11/7：数えるのは本人から百二十歩の内の追手だけ。遥か後ろに取り残された隊で、今の備への寄せを止めない。
  const me = rt.player.u.pos;
  // 11/13 K103：共通の待つ備（depth_reserve の「新手」）は数えない。数えると峠の攻めの残りと新手で百人を越え、
  //   書いた朝倉の先手・各備の追手が一人も出ず（控えのまま）、接敵が付かずに一の備の期限で負けた（act bot 二度）。
  for (const u of rt.army.units) if (u.team === 1 && kgActive(u) && !u.isStruct && u.group !== F.yoshikage && u.group !== F.nagamasa && u.group !== F.kagetake &&
    u.group?.name !== '新手' && !u.group?.isReserve && !u.group?._fjR &&
    (u.pos.x - me.x) ** 2 + (u.pos.z - me.z) ** 2 < 120 * 120) active++;
  // 11/7 kaito 九2：目標に書いた追手（橋の騎馬・狭路の後続）は、前の備の残りより先に、上限を越えても出す。
  const lead = F.pursuers.some(q => q.lead);
  if (active >= 48 && !lead) return;
  for (let i = 0; i < F.pursuers.length; i++) {
    const q = F.pursuers[i], host = F.host[q.source];
    if (lead && !q.lead) continue;
    // 広く散った十八人を一度に縦隊へすると、後列待ちで寄せが止まる。
    // 近い八人ずつ同じ遠景から引き継ぎ、残りは既存の待ち列へ残す。
    kgMakeRoom(rt, Math.min(q.lead ? 14 : 8, q.list.reduce((a, e) => a + e.n, 0)));
    const list = cappedList(rt, q.list), n = Math.min(14, list.reduce((a, e) => a + e.n, 0));
    if (!n || active + n > 64 && !q.lead) continue;
    // 11/6 kaito 九2：遠くの軽い兵（近くの絵の禁止で百五十歩より内に描かない）から引き継ぐと、追手が一人も出ない時があった。
    //   今の備から道を六十五歩ほど戻った所（峠道・疋田の道の木立の陰）に本物の兵を縦隊で置き、道を下って備へ寄せる。
    void host;
    const pts = kgRoadColumn(rt, q, n);
    if (!pts.length) { q.g.kgPending = false; F.pursuers.splice(i, 1); continue; }
    let used = 0, x = 0, z = 0;
    const specs = [];
    for (const e of list) for (let j = 0; j < e.n && used < pts.length; j++) {
      const at = pts[used++]; x += at.x; z += at.z;
      specs.push({ type: e.type, n: 1, o: { ...e.o, x: at.x, z: at.z, heading: at.yaw } });
    }
    const g = q.g;
    g.anchor.x = x / used; g.anchor.z = z / used;
    if (K104KG && specs.every(({ o: p }) => Math.hypot(p.x - me.x, p.z - me.z) >= 120 || !inViewSpot(rt, p.x, p.z, 1.5))) g.popOk = true;
    if (K1213KG && rt.army.queueSpawn && specs.length > 2) {
      const now = specs.filter((e) => e.type === 'busho' || e.o?.name), later = specs.filter((e) => !(e.type === 'busho' || e.o?.name));
      if (!now.length) now.push(later.shift());
      rt.army.spawn(g, now);
      if (later.length) rt.army.queueSpawn(g, later);
    } else rt.army.spawn(g, specs);
    g.leader = g.units.find(u => u.type === 'busho') || g.units.find(u => u.type === 'samurai') || null;
    // 追手も橋南の取付坂を渡り切ってから曲がる。位置を飛ばさない。
    g.path = [];
    const fromEast = q.source === 2 && g.anchor.x > 28 && g.anchor.z < -14;
    if (fromEast) {
      for (const at of HIKIDA_ROAD) if (at[0] < g.anchor.x) g.path.push(at);
    } else {
      // 次の折れ点まで行き過ぎてから戻らず、今の高さで道へ寄る。
      for (let j = 0; j < RETREAT_ROAD.length - 1; j++) {
        const a = RETREAT_ROAD[j], b = RETREAT_ROAD[j + 1];
        if (g.anchor.z >= a[1] && g.anchor.z <= b[1]) {
          const t = (g.anchor.z - a[1]) / (b[1] - a[1]);
          g.path.push([a[0] + (b[0] - a[0]) * t, g.anchor.z]); break;
        }
      }
    }
    const startZ = fromEast ? -50 : g.anchor.z;
    // 殿が次へ退いた後も、昔の出現点へ引き返さず現在の備を追う。
    // 開戦の先手（rush）は備の槍の九歩手前まで寄せてから掛かる（遠い持ち場で止まって、25秒の画面が空にならないように）
    // 11/7 fixc0422 九2：寄せの行き先は備の旗の十歩手前（前は二十四歩手前で止まり、橋と狭路の追手が旗の主人公まで来なかった）。
    const goalZ = F.fleeing ? KUTSUKI.z : q.rush ? LINES[F.line].z - 9 : Math.max(q.at.z, LINES[F.line].z - 10);
    let goalX = q.at.x;
    for (let j = 0; j < RETREAT_ROAD.length - 1; j++) {
      const a = RETREAT_ROAD[j], b = RETREAT_ROAD[j + 1];
      if (goalZ >= a[1] && goalZ <= b[1]) goalX = a[0] + (b[0] - a[0]) * (goalZ - a[1]) / (b[1] - a[1]);
    }
    for (const at of RETREAT_ROAD) if (at[1] > startZ && at[1] < goalZ) g.path.push(at);
    g.dest = { x: goalX, z: goalZ };
    g.path.push([goalX, goalZ]); g.pathIdx = 0; g.order = 'path';
    // 行軍中は後列も折れた道に沿う。着いた時だけ槍列・鉄砲列へ開く。
    // 縦隊で後列を待つと一分に三十歩ほどしか進まず、備の守りが終わってから着いた。隊の形のまま道を駆け下る。
    const formation = g.formation;
    g.fixed = false; g._fitAt = 0; g.speed = Math.max(g.speed || 0, 3.2);
    // 目標に書いた追手は、道の途中の小競り合いで崩れて引き返さず、備まで来る（着いて十五秒で元の士気の決まりへ）。
    const noRout = g.noRout;
    if (q.lead) g.noRout = true;
    // K104：横へ開いた槍列のままでは細い峠で後列待ちになり、四十五秒で二十五mしか下れなかった。峠の間は二列の縦隊で駆け下る（着けば下の onArrive で元の形へ）
    if (K104KG && !fromEast && !F.fleeing && (F.line || 0) > 0) { g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.tailTol = 24; g.paceFree = true; }
    g.onArrive = gg => {
      gg.order = 'attack'; gg.path = null; gg.onArrive = null;
      gg.formation = formation; gg.roadColumn = false; gg._routeCols = 0; gg._slotFit = null;
      if (K104KG) { gg.tailTol = 0; gg.paceFree = false; }
      if (q.lead) rt.after(15, () => { if (!F.ending) gg.noRout = noRout; });
    };
    if (F.fleeing) { g.speed = 3.3; }
    // 開戦の先手（rush）は道の列で止まらず、一の備の槍の前の兵を目当てに駆け寄って揉み合う（25秒の乱戦。兵の数は同じ）
    //   持ち場（隊の芯）を備の槍先（五歩先）へ移す。打ち合う相手の無い後列が、遠い寄せ口へ戻らないように
    if (q.rush && !F.fleeing) {
      g.path = null; g.onArrive = null; g.order = 'attack'; g.formation = formation; g.roadColumn = false;
      g.anchor.x = LINES[F.line].x - 2; g.anchor.z = LINES[F.line].z - 5; g.facing = 0; g._fitAt = 0;
    }
    g.kgPending = false;
    // 上限で一部しか替えられなかった時は残りも同じ列で待つ。
    let left = used;
    for (const e of q.list) { const took = Math.min(e.n, left); e.n -= took; left -= took; }
    if (q.list.some(e => e.n > 0)) {
      const rest = spawnEnemy(rt, { fixed: true, noGuard: true, noRout: g.noRout, faction: g.faction, name: g.name, anchor: { ...q.at },
        formation, facing: g.facing, speed: g.speed, width: g.width, aggro: g.aggro,
        seekRange: g.seekRange, morale: g.morale, dmgMult: g.dmgMult, defMult: g.defMult, fleeDir: g.fleeDir, order: 'attack' }, []);
      // 人数制限で分かれても、目標に書いた元の追手とのつながりを残す。
      rest.kgWaveRoot = g.kgWaveRoot || g;
      rest.kgPending = true; q.g = rest;
      for (const key of ['w1', 'w2', 'w3']) if (F[key]?.includes(g)) F[key].push(rest);
      if (F.dp?.cur?.groups?.includes(g)) F.dp.cur.groups.push(rest);
    } else F.pursuers.splice(i, 1);
    F.nextPursuerAt = rt.t + (q.lead ? 1 : 2.5);
    break;
  }
}
// 道の上の点（z を与え、その高さの折れ線の x）。道の外の z は端に寄せる。
function kgRoadAt(road, z) {
  const zs = road.map(p => p[1]), lo = Math.min(...zs), hi = Math.max(...zs);
  z = Math.max(lo, Math.min(hi, z));
  for (let j = 0; j < road.length - 1; j++) {
    const a = road[j], b = road[j + 1];
    if ((z - a[1]) * (z - b[1]) <= 0 && a[1] !== b[1]) {
      const t = (z - a[1]) / (b[1] - a[1]);
      return { x: a[0] + (b[0] - a[0]) * t, z, dx: b[0] - a[0], dz: b[1] - a[1] };
    }
  }
  return { x: road[0][0], z: road[0][1], dx: 0, dz: 1 };
}
// 追手の縦隊の足場。今の備から道を戻った所に三列で並べる（川・急な坂・本人の二十二歩内は避ける）。
// 12/05 kaito2 毎時二（K712 kaito 11/26「兵が近くでループしてくるのはやめて」）：峠道の追手（朝倉の先手・後続の槍組・西の備・新手）が
//   毎回 備の五十歩先＝本人の二十八〜五十九m・画面の内の同じ所 (2〜6,−85〜−97) に湧いていた（描かずの数え 300秒で 60m 内 72・同じ升に六度）。
//   峠道を本人から百二十歩より奥（道の北の端 z −170 まで・木立と峠の陰）へ戻した所に立て、道を駆け下らせる。奥で足場が取れない時だけ前の所。?k712off で前の所。
const KG_K712_OFF = typeof location !== 'undefined' && /[?&]k712off\b/.test(location.search);
function kgRoadColumn(rt, q, n) {
  if (!KG_K712_OFF && !(q.source === 2 && (rt.flags.line || 0) === 0 && !rt.flags.fleeing)) {
    const me = rt.player.u.pos, far = kgRoadColumnAt(rt, q, n, Math.max(-170, me.z - 120));
    if (far.length) return far;
  }
  return kgRoadColumnAt(rt, q, n, null);
}
function kgRoadColumnAt(rt, q, n, farZ) {
  const F = rt.flags, me = rt.player.u.pos, out = [];
  const east = q.source === 2 && (F.line || 0) === 0 && !F.fleeing;
  // 目標に書いた追手（q.lead）は道の三十四歩先から。隊の歩みが遅く、五十歩先からでは守りの半ばまで着かなかった（11/7）。
  const baseZ = farZ != null ? Math.min(farZ, F.fleeing ? me.z - 50 : LINES[F.line || 0].z - (q.lead ? 34 : 50)) : F.fleeing ? me.z - 50 : LINES[F.line || 0].z - (q.lead ? 34 : 50);
  for (let row = 0; out.length < n && row < 40; row++) {
    let at;
    if (east) {
      const k = Math.min(1, row * 1.6 / 30), a = HIKIDA_ROAD[1], b = HIKIDA_ROAD[0];
      at = { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, dx: -(b[0] - a[0]), dz: -(b[1] - a[1]) };
    } else at = kgRoadAt(RETREAT_ROAD, baseZ - row * 1.6);
    const len = Math.hypot(at.dx, at.dz) || 1, px = -at.dz / len, pz = at.dx / len, yaw = Math.atan2(at.dx / len, at.dz / len);
    // 11/15 クラウドせ（K103・NORENDER の probe）：峠道の西の端 (2,-85) に置いた兵は、すぐ下（z -84）の歩けない筋に前を塞がれ、
    //   回り込みで西の山裾 (-15,-85) まで三十秒さまよい、隊がその一人を待って峠道 (z -73) と木戸の前で止まった。道を四歩下る筋が歩けない所には置かない。
    const ahead = east ? null : kgRoadAt(RETREAT_ROAD, baseZ - row * 1.6 + 4);
    for (const s of [-1.5, 0, 1.5]) {
      if (out.length >= n) break;
      const x = at.x + px * s, z = at.z + pz * s;
      if (Math.hypot(x - me.x, z - me.z) < 22 || !rt.world.walkable(x, z) || rt.world.inWaterAt(x, z) || rt.world.slopeTan(x, z) > 0.6) continue;
      if (ahead && !kgWalkLine(rt.world, x, z, ahead.x + px * s, ahead.z + pz * s)) continue;
      out.push({ x, z, yaw });
    }
  }
  return out;
}
// 金ヶ崎の置き幟と隊旗。横木と竿側を固定し、布の寸法を保つ。
// 同じ紋・寸法の材質を使い回し、ひだと風は描画時に計算する。
function retreatCloth(rt, mesh) {
  if (!mesh?.material?.map || mesh.userData.kgCloth) return;
  const F = rt.flags, base = mesh.material;
  const w = mesh.geometry.parameters?.width, h = mesh.geometry.parameters?.height;
  if (!w || !h) return;
  let cache = F.clothMats.get(base);
  if (!cache) { cache = new Map(); F.clothMats.set(base, cache); }
  const key = `${w}|${h}`;
  let mat = cache.get(key);
  if (!mat) {
    // 画質ごとの材質と、手前の幟を竿ごと隠す共通の処理を引き継ぐ。
    // 布だけ別の材質へ替えると、竿が消えた所へ布の板だけが残る。
    mat = base.clone();
    mat.onBeforeRender = base.onBeforeRender;
    mat.onBeforeCompile = (sh, renderer) => {
      base.onBeforeCompile.call(base, sh, renderer);
      sh.uniforms.kgTime = F.clothTime; sh.uniforms.kgWind = F.clothWind;
      sh.uniforms.kgMotion = F.clothMotion;
      sh.uniforms.kgSize = { value: new THREE.Vector2(w, h) };
      const fold = `
        uniform float kgTime, kgWind, kgMotion;
        uniform vec2 kgSize;
        float kgFold(vec2 q, vec2 root) {
          float fixedEdge = q.x * smoothstep(0.0, 0.16, 1.0 - q.y);
          float phase = root.x * 0.53 + root.y * 0.37;
          float pleat = sin(q.x * 13.0 + q.y * 2.0) * 0.075;
          float wave = sin(q.x * 10.0 + q.y * 5.0 + phase - kgTime * 2.6) * 0.12;
          return (pleat + wave * kgWind * kgMotion) * fixedEdge;
        }
      `;
      sh.vertexShader = fold + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
          vec2 kgRootN = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz;
          float kgZ = kgFold(uv, kgRootN);
          float kgDx = (kgFold(uv + vec2(0.01, 0.0), kgRootN) - kgZ) / (0.01 * kgSize.x);
          float kgDy = (kgFold(uv + vec2(0.0, 0.01), kgRootN) - kgZ) / (0.01 * kgSize.y);
          objectNormal = normalize(vec3(-kgDx, -kgDy, 1.0));`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec2 kgRootV = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz;
          transformed.z += kgFold(uv, kgRootV);`);
    };
    mat.customProgramCacheKey = () => base.customProgramCacheKey() + '_kg_cloth';
    cache.set(key, mat); F.flagMatList.push(mat);
  }
  mesh.material = mat; mesh.receiveShadow = true; mesh.userData.kgCloth = true;
}
function retreatNobori(rt, world, x, z, kind, h) {
  // 道案内は名札に任せ、橋の十メートルの幟を通常の大幟へ戻す。
  const root = nobori(world, x, z, kind, Math.min(h, 5.6));
  // 置き幟は指物と別の紋の絵を使うため、場面の絵の一致では染め分けられない。
  // 後から立てる退き口の幟も、隊の旗と同じ地色と紋を保つ。
  retreatFlag(rt, root.userData.flag, kind === 'asakura' || kind === 'azai');
  retreatCloth(rt, root.userData.flag);
  return root;
}
// 捨てた旗は竿も布も地面へ寝かせる。立ち旗の形・材質は使い回す。
// 指物の元の材質は他の戦とも共有する。この戦の幅の補正だけを写しへ付け、使い回す。
function retreatFlag(rt, mesh, enemy) {
  if (!mesh?.material || mesh.userData.kgTint) return;
  // 絵の無い指物（描かない回しの軽い材質・束の写し）は染め分けない。
  if (!mesh.material.map?.image) return;
  const cache = rt.flags.flagMats, base = mesh.material;
  let pair = cache.get(base);
  if (!pair) { pair = []; cache.set(base, pair); }
  const i = enemy ? 1 : 0;
  if (!pair[i]) {
    // 12/17 09 UTC クラウドさ：火の照り（world_fire.js prepareFireMaterial）は材質そのものへ足し、写しの鍵は元の鍵を後から読む。元に照りが付く前に写すと
    //   写しの鍵が …_kg_narrow|fire-fill、付いた後だと …|fire-fill_kg_narrow と順で割れ、開戦後に足された兵の指物で支度に無い方が組まれていた。
    //   照りを足す戦では写す前に元へ足して、いつも後の形にそろえる（?k1217kgf=0 で前）
    if (K1217KGF) try { rt.world?.prepareFireMaterial?.({ material: base }); } catch (e) { /* 照りの無い戦はそのまま */ }
    const m = base.clone();
    // 旗の幅だけを補正する。距離で兵を描き分ける情報は本体と同じ生きた参照を保つ。
    // clone の控えを使うと、近づいて本体が消えても旗の写しだけが残る。
    if (base.userData.armyU) m.userData.armyU = base.userData.armyU;
    m.onBeforeRender = base.onBeforeRender;
    m.onBeforeCompile = (sh, renderer) => {
      base.onBeforeCompile.call(base, sh, renderer);
      sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec4 kgFlagRoot = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #else
          vec4 kgFlagRoot = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #endif
        transformed.x *= mix(0.55, 1.0, smoothstep(2.0, 8.0, length(kgFlagRoot.xz - cameraPosition.xz)));`);
    };
    m.customProgramCacheKey = () => base.customProgramCacheKey() + '_kg_narrow';
    // K291『家紋・旗・馬印FILE』：白地の朝倉木瓜・浅井井桁、黄地の永楽銭を保つ。
    // 紋と地色を茶へ焼き直さず、既存の絵と材質の色をそのまま共有する。
    pair[i] = m;
    rt.flags.flagMatList.push(m);
  }
  mesh.material = pair[i]; mesh.userData.kgTint = true;
}
// 退く列の後尾待ちを、遠くへ離れて取り残された一人で止めない（追い討ちで散った兵・遠くで固まった兵）。
// 11/18 夜50-05（act bot 648秒 l3：退いて来た味方 16人が退き口の手前 (-58,102) で path のまま行き先無しに二十秒重なる）：
//   退き口へ退く殿の組が、八秒で一・五m も動かず十m 内に追手がいなければ、道の次の点へ要を進めて歩かせ直す（668秒 (9,117) の十人も同じ）。
//   十六秒たっても動かず本人から六十m より遠い（見えない）時だけ、次の点へ列で置き直す（一度きり）
function kgUnstickRetreat(rt) {
  const F = rt.flags, me = rt.player?.u?.pos, W = rt.world;
  if (rt.t < (F._unstickAt || 0)) return;
  F._unstickAt = rt.t + 1;
  for (const g of F.tono || []) {
    if (!g?.count || g.routed || g.order !== 'path' || !g.path?.length) { if (g) g._kgStuck = null; continue; }
    const c = g.center(), S = g._kgStuck;
    if (!S || Math.hypot(c.x - S.x, c.z - S.z) > 1.5) { g._kgStuck = { x: c.x, z: c.z, t: rt.t, n: 0 }; continue; }
    const dt = rt.t - S.t;
    if (dt < 8) continue;
    if (rt.army.units.some((u) => u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 10)) { S.t = rt.t; continue; }
    const i = Math.min(g.path.length - 1, Math.max(g.pathIdx || 0, 0) + (S.n ? 1 : 0));
    const [nx, nz] = g.path[i];
    if (!S.n) {
      S.n = 1; g.pathIdx = i; g.anchor.x = nx; g.anchor.z = nz; g._fitAt = 0; g._tailCheckAt = Infinity; g._tailLag = 0;
      for (const u of g.units) if (u.alive && !u.isPlayer) { u.moveTo = null; u.aiT = 0; }
      continue;
    }
    if (dt < 16 || S.warped || !me || Math.hypot(c.x - me.x, c.z - me.z) < 60 || W?.walkable?.(nx, nz) === false) continue;
    S.warped = true; let k = 0;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.woundOut || u.isPlayer) continue;
      const x = nx + ((k % 2) ? 1 : -1) * 0.9, z = nz - Math.floor(k / 2) * 1.4; k++;
      u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z);
      u.vel && (u.vel.x = u.vel.z = 0); u.moveTo = null; u.target = null; u.aiT = 0; u.warpedOnce = true;
      u.mesh?.position.copy(u.pos);
    }
    g.anchor.x = nx; g.anchor.z = nz; g._fitAt = 0; g.pathIdx = Math.min(g.path.length - 1, i + 1);
  }
}
function kgStragglers(rt) {
  const F = rt.flags;
  if (F.stragglerAt > rt.t) return;
  F.stragglerAt = rt.t + 0.25;
  for (const g of F.tono || []) {
    if (!g.retreatOnly || g.order !== 'path') continue;
    // 退く列は後尾を待って先頭を止めない。遅れた兵は自分の持ち場（列の後ろ）を追って歩く。
    g._tailCheckAt = Infinity; g._tailLag = 0;
  }
}
function retreatFieldTick(rt) {
  const F = rt.flags;
  if (rt.t < (F.fieldAt || 0) || F.ending) return;
  F.fieldAt = rt.t + 0.5;
  for (const g of rt.army.groups) for (const s of g.stds || []) {
    const d = s.userData.std;
    if (d && !d.down && d.kind !== 'cavalry') {
      // 隊旗の紋と地色も指物・置き幟にそろえる。後から加わった援軍も染める。
      retreatFlag(rt, d.cloth, g.team === 1);
      retreatCloth(rt, d.cloth);
    }
  }
  // 11/7 時代考証：瓢箪の馬印は後の羽柴の頃の伝え（kacchu_required の木下の行）。元亀元年の木下の手には掲げない。
  for (const u of F.kino?.units || []) if (u.uma) { u.uma.parent?.remove(u.uma); u.uma = null; }
  const P = rt.player.u;
  F.melee = false;
  let near = null, best = 45;
  for (const u of rt.army.units) {
    // 視点へ入る味方は共通の全身の遮蔽へ任せる。部品ごとの網目抜きを重ねない。
    retreatFlag(rt, u.flag, u.team === 1);
    if (u.standardFlag) retreatFlag(rt, u.standardFlag, u.team === 1);   // 明智の水色の桔梗の馬印も味方の褪せた金に（味方に青を使わない）
    if (u.team !== 1 || !kgActive(u) || u.isStruct || u.type === 'dummy') continue;
    const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
    if (d < 12) F.melee = true;
    if (d < best) { best = d; near = u; }
  }
  if (!F.fleeing) return;
  // 生き残った追手を元の備へ戻さず、道の折れ点を通って追わせる。
  for (const g of rt.army.groups) {
    // 後方の総大将と、南端で守備に戻した組へ追撃を出し直さない。
    // 退き太鼓で止まっている間は追撃命令で上書きしない。解除時に攻撃範囲を戻してから追う。
    if (g.team !== 1 || g.routed || !g.count || g.kgChasing || g.kgPause || g.edgeHeld || g === F.yoshikage || g === F.nagamasa || g === F.kagetake) continue;
    g.kgChasing = true;
    const c = g.center(); g.path = [];
    for (const q of RETREAT_ROAD) if (q[1] > c.z && q[1] < KUTSUKI.z) g.path.push(q);
    g.path.push([KUTSUKI.x, KUTSUKI.z]); g.pathIdx = 0;
    g.dest = { x: KUTSUKI.x, z: KUTSUKI.z }; g.order = 'path';
    // 追手は殿の組全体を追う。全隊で本人だけを狙い、味方の槍列を素通りしない。
    g.fixed = false; g.formation = 'column'; g.speed = 3.3; g.focus = null;
    g.onArrive = gg => { gg.order = 'attack'; gg.path = null; gg.onArrive = null; };
  }
  if (near && rt.t >= (F.stepsAt || 0)) {
    F.stepsAt = rt.t + 0.7;
    rt.army.play('stepPath', near.pos, 0.8);
  }
}
// 各寄せで決めた傷の倍率を保つ。後から共通値で上書きしない。
// 生き延びた働きを副手柄として記録する。点数は共通の評価に任せる。
function survival(rt, label) {
  if (rt.flags.survivalAwarded) return;
  rt.flags.survivalAwarded = true;
  const sq = rt.squad || [];
  // 生存だけでは生還にしない。退き口へ届いた手負いも含め、締めの人数と同じ範囲で数える。
  let returned = 0;
  for (const u of sq) if (u.alive && !u.gone && Math.hypot(u.pos.x - KUTSUKI.x, u.pos.z - KUTSUKI.z) < 30) returned++;
  rt.award((t) => t.side.push(`${label}（組 ${returned}/${sq.length}）`), `${label}・生還の働き`);
}

// 退く下知ごとに道筋と到着処理を入れ替える。前の備の処理で引き戻さない。
// 退き太鼓の間、目の前の追手は鉄砲を恐れて十四秒ほど足を止める（明智の鉄砲が退きを援ける）。
// 打ち合ったまま殿の組が離れられず、元の備で討ち減らされて次の備がそろわない事を防ぐ。
function kgPausePursuit(rt, old) {
  const F = rt.flags;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.kgPause || g.edgeHeld || g.order === 'flee') continue;
    const c = g.center();
    if (Math.hypot(c.x - old.x, c.z - old.z) > 70 && !F.tono.some((t) => t.count && Math.hypot(t.center().x - c.x, t.center().z - c.z) < 35)) continue;
    g.kgPause = { order: g.order, aggro: g.aggro, seekRange: g.seekRange };
    g.order = 'hold'; g.anchor = { x: c.x, z: c.z - 4 }; g.aggro = 0; g.seekRange = 0;
    // 11/18 K358 iMac n-map（長「退き口の道を人が抜けられる形に」）：退き太鼓の時に本人と斬り合っていた追手（一の備の西の備など）は
    //   1.6m の内でも的を本人から外す（act bot が退き太鼓の直後に囲まれたまま、満タンから十六秒で倒れた）。味方の殿との斬り合いはそのまま
    for (const u of g.units) if (u.alive && u.target && (u.target.isPlayer || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 1.6)) { u.target = null; u.atk = null; }
    // K365 クラウド（11/18 act bot 274秒・251秒の倒れ）：退き太鼓の後も本人が元の備（三十m 内）で槍を振るい続けると、十四秒で追手が戻って囲まれた。
    //   本人が元の備を離れるまで（四十秒まで）追手の足止めを延ばす。本人が離れれば、いつもどおり道を下って追ってくる
    const t0 = rt.t, step0 = F.step;
    const resume = () => {
      const me = rt.player?.u?.pos;
      if (g.kgPause && !F.fleeing && !F.ending && F.step === step0 && me && Math.hypot(me.x - old.x, me.z - old.z) < 30 && rt.t - t0 < 40) {
        for (const u of g.units) if (u.alive && u.target?.isPlayer) { u.target = null; u.atk = null; }
        rt.after(2, resume); return;
      }
      const p = g.kgPause; g.kgPause = null;
      if (!p || !g.count || g.order !== 'hold') return;
      g.aggro = p.aggro; g.seekRange = p.seekRange;
      // 11/7 kaito 九2・一3：前の備の追手は元の場に立ち尽くさず、道を下って次の備まで追ってくる。
      if (!F.fleeing && !F.ending && kgChase(rt, g)) return;
      g.order = p.order;
    };
    rt.after(14, resume);
  }
}
// K365 クラウド（11/18 見回りの act bot で毎回）：朝倉の東の追手の侍大将（馬）が東の山の斜面 (61〜63,-19) で
//   号令 path のまま二十秒動かず、組だけが先へ下りた。本人から三十m より遠く、近くに敵のいない馬上の大将が八秒動かない時は、
//   組の真ん中へ三m ずつ寄せる（見えている所では寄せない）
function kgLeaderUnstick(rt) {
  const me = rt.player?.u?.pos; if (!me) return;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.routed || (g.order !== 'path' && g.order !== 'attack' && g.order !== 'move')) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || !(u.mounted || u.horse) || u.fleeing || u.isStruct) continue;
      const S = u._kgStuck || (u._kgStuck = { x: u.pos.x, z: u.pos.z, t: rt.t });
      if (Math.hypot(u.pos.x - S.x, u.pos.z - S.z) > 0.8) { S.x = u.pos.x; S.z = u.pos.z; S.t = rt.t; continue; }
      if (rt.t - S.t < 8 || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 30 || rt.army.nearestEnemy?.(u, 4)) continue;
      const c = g.center(), d = Math.hypot(c.x - u.pos.x, c.z - u.pos.z);
      if (d < 4) continue;
      const k = Math.min(3, d - 2) / d;
      u.pos.x += (c.x - u.pos.x) * k; u.pos.z += (c.z - u.pos.z) * k; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
      S.x = u.pos.x; S.z = u.pos.z; S.t = rt.t - 6;
    }
  }
}
// K365 クラウド 11/19（cloud-35 の見立て・連絡帳：act bot の止まり二件＝朝倉の先手 (19,-78)・新手の足軽 (12,-79)→(8,-60)）：
//   一の備の北の段（高さ26〜29m）から谷（13m）へ十九m で降りる急な切岸（勾配0.7）を、道を通らずまっすぐ降りようとして止まった。
//   切岸の上（道から七m より外）で八秒動かない寄せ手の組は、道へ回して（kgChase）道の口から降ろす
function kgLedgeUnstick(rt) {
  const F = rt.flags;
  if (F.fleeing || F.ending || (F.line || 0) > 1) return;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || !g.count || g.routed || g.order === 'flee' || g.kgPause || !(g._kgLedgeAt <= rt.t) && g._kgLedgeAt !== undefined) continue;
    const c = g.center();
    if (c.x < 6 || c.x > 34 || c.z < -92 || c.z > -52 || distToPolyline(c.x, c.z, ROAD) <= 7) { g._kgLedge = null; continue; }
    const S = g._kgLedge || (g._kgLedge = { x: c.x, z: c.z, t: rt.t });
    if (Math.hypot(c.x - S.x, c.z - S.z) > 1.5) { S.x = c.x; S.z = c.z; S.t = rt.t; continue; }
    if (rt.t - S.t < 8) continue;
    g._kgLedge = null; g._kgLedgeAt = rt.t + 20;
    kgChase(rt, g);
  }
}
// 追手の隊を、今いる所から道に沿って今の備の二十四歩手前まで寄せ、着いたら掛からせる。
function kgChase(rt, g) {
  const F = rt.flags, L = LINES[F.line || 0], c = g.center();
  const goalZ = L.z - 10;   // 11/7 fixc0422 九2：旗の十歩手前まで追う（二十四歩手前で止まると主人公と当たらなかった）
  if (c.z >= goalZ - 4 || g.routed) return false;
  const goal = kgRoadAt(RETREAT_ROAD, goalZ), path = [];
  if (c.x > 28 && c.z < -14) for (const at of HIKIDA_ROAD) if (at[0] < c.x) path.push(at);
  if (!path.length) path.push([kgRoadAt(RETREAT_ROAD, c.z).x, c.z]);
  const fromZ = path[path.length - 1][1];
  for (const q of RETREAT_ROAD) if (q[1] > fromZ && q[1] < goalZ) path.push(q);
  path.push([goal.x, goalZ]);
  const formation = g.formation;
  g.fixed = false; g.path = path; g.pathIdx = 0; g.order = 'path'; g.dest = { x: goal.x, z: goalZ };
  g.speed = Math.max(g.speed || 0, 3); g._fitAt = 0;
  g.onArrive = gg => {
    gg.order = 'attack'; gg.path = null; gg.onArrive = null; gg.anchor = { x: goal.x, z: goalZ };
    gg.formation = formation; gg.roadColumn = false; gg._routeCols = 0; gg._slotFit = null;
  };
  return true;
}
function retreatGroup(rt, g, x, z, facing, formation) {
  const c = g.center(), path = [];
  // 死傷で空いた持ち場を詰める。人数の記録は変えず、生きた列を短くする。
  // 傷で離れた兵を出発点に混ぜ、歩ける隊を後戻りさせない。
  let count = 0, cx = 0, cz = 0, slot = 0;
  for (const u of g.units) if (kgActive(u)) {
    u.slot = slot++; cx += u.pos.x; cz += u.pos.z; count++;
  }
  for (const u of g.units) if (!kgActive(u)) u.slot = slot++;
  if (count) { c.x = cx / count; c.z = cz / count; }
  // 二の備の先頭だけを止めると、二列の後ろはまだ橋の上に残る。
  // 横備えへ戻す前に列の長さだけ南へ進む。守る位置は元の dest に保つ。
  const tailLength = Math.max(0, Math.ceil(count / (g.colW || 2)) - 1) * g.spacing * 1.3 * (g.rankSpacing || 1);
  const marchZ = c.z < 22 && z >= 22 ? Math.max(z, 26 + tailLength) : z;
  const join = (atZ) => {
    for (let i = 0; i < RETREAT_ROAD.length - 1; i++) {
      const a = RETREAT_ROAD[i], b = RETREAT_ROAD[i + 1];
      if (atZ < a[1] || atZ > b[1]) continue;
      const f = (atZ - a[1]) / (b[1] - a[1]);
      return [a[0] + (b[0] - a[0]) * f, atZ];
    }
    return atZ < RETREAT_ROAD[0][1] ? RETREAT_ROAD[0] : RETREAT_ROAD[RETREAT_ROAD.length - 1];
  };
  // 最初から道の後ろ側も渡す。横から入る短い折れを後列まで延ばすと、
  // 二十人の縦隊の持ち場が山腹へ出て、先頭も後列を待ったまま止まる。
  const tailZ = c.z - Math.ceil(count / 2) * g.spacing * 1.3 - 4;
  const enterZ = Math.min(marchZ, c.z + 8);
  path.push(join(tailZ));
  for (const q of RETREAT_ROAD) if (q[1] > tailZ && q[1] < enterZ) path.push(q);
  path.push(join(enterZ));
  const first = path.length - 1;
  for (const q of RETREAT_ROAD) if (q[1] > enterZ && q[1] < marchZ) path.push(q);
  // 縦隊は道の上で到着を待つ。脇の射撃位置まで折れ曲がると、
  // 後列の持ち場が川岸や切岸へ出て、横備えに戻す処理へ届かない。
  // 射撃位置への移動は到着後、足場を選んだ横備えで行う。
  if (marchZ > enterZ) path.push(join(marchZ));
  g.anchor.x = c.x; g.anchor.z = c.z;
  g.order = 'path'; g.path = path; g.pathIdx = first;
  g.dest = { x, z }; g.speed = 3.4; g.formation = 'column';
  // 谷の折れでも後列を道に沿わせる。一直線の持ち場で斜面へ取り残さない。
  g.roadColumn = true;
  // 固定は出現場所の指定。退く間は道幅を合わせ、遠い追手へ戻らない。
  g.fixed = false; g.retreatOnly = true; g._fitAt = 0;
  g.focus = null; g.commanderPush = null; g.commanderPushUntil = 0;
  g.onArrive = (gg) => {
    gg.order = 'hold'; gg.anchor = gg.dest;
    gg.facing = facing; gg.formation = formation; gg.path = null;
    gg.retreatOnly = false; gg._routeCols = 0; gg._slotFit = null; gg._tailCheckAt = 0;
    gg.roadColumn = false;
    // 途中の備でも旗のそばを守る。先着した組が共通の判断で攻撃へ戻ると、
    // 後続が着く前に橋を逆戻りし、合流できないまま敗北してしまう。
    // 鉄砲の射程と目前の敵への応戦は、兵の共通の判断に任せる。
    // 使番の自動前進も止め、合流後の鉄砲組を退き口から戻さない。
    // 11/5 kanegasaki_re（BQ「味方の兵が何もしない」）：考えを止めず（noAI にしない）、砦の周りへ来た追手と戦う
    if (rt.flags.tono.includes(gg)) {
      // 最後の合流では先着した組を再び追撃へ出さない。砦の守備中は従来どおり戦う。
      gg.aggro = rt.flags.fleeing ? 0 : 10;
      gg.seekRange = rt.flags.fleeing ? 6 : 14;
      gg.noAI = !!rt.flags.fleeing;
    }
    // 退き口でも横へ広がる前に足場を選び直す。兵自身は歩いて持ち場へ着く。
    if (formation !== 'column') settleRearguard(rt, gg, false);
  };
}

// 届くまで知らせを出さない。使番が倒れても角笛による撤退は止めない。
function messengerOrder(rt, target, who, text) {
  const F = rt.flags, g = F.runner;
  if (!g?.count || !target?.alive) return;
  F.runnerNews = { target, who, text, at: rt.t, playerOrder: target === rt.player.u, step: F.step, fleeing: F.fleeing };
  const c = g.center(), goal = target.pos, forward = goal.z >= c.z;
  g.path = [];
  for (let i = 0; i < RETREAT_ROAD.length; i++) {
    const q = RETREAT_ROAD[forward ? i : RETREAT_ROAD.length - 1 - i];
    if (forward ? q[1] > c.z && q[1] < goal.z : q[1] < c.z && q[1] > goal.z) g.path.push(q);
  }
  g.path.push([goal.x, goal.z]); g.pathIdx = 0; g.order = 'path'; g.dest = { x: goal.x, z: goal.z };
  g.onArrive = gg => { gg.order = 'hold'; gg.anchor = gg.dest; gg.path = null; gg.onArrive = null; };
}
function messengerTick(rt) {
  const F = rt.flags, news = F.runnerNews, g = F.runner;
  if (!news) return;
  // 次の下知へ進んだら、届くのが遅れた使番に古い行き先を告げさせない。
  if (news.playerOrder && (news.step !== F.step || news.fleeing !== F.fleeing)) { F.runnerNews = null; return; }
  if (!g.count || !news.target.alive || rt.t - news.at > 35) { F.runnerNews = null; return; }
  const c = g.center(), p = news.target.pos;
  if (Math.hypot(c.x - p.x, c.z - p.z) < 4) {
    rt.say(news.who, news.text, 3); F.runnerNews = null; g.order = 'hold';
    g.anchor.x = c.x; g.anchor.z = c.z; g.path = null;
  } else if (!g.path || g.pathIdx >= g.path.length - 1) {
    g.order = 'move'; g.dest.x = p.x; g.dest.z = p.z;
  }
}

// 遠くの軍勢を動かす（world の揺らしと取り合わないよう、揺れの基点 x0 を動かす）
function moveDA(rt, fa, x, z) {
  const moving = Math.hypot(x - fa.x, z - fa.z) > 0.0001;
  fa.x = x; fa.z = z;
  const e = fa.m.army;
  if (e) {
    e.x0 = x - fa.x0;
    // 道を進める台本でも足を動かす。立ち姿のまま滑る大軍にしない。
    e.U.uMarch.value = moving ? 1 : 0;
  }
  fa.m.position.z = z - fa.z0;
  // 一人ずつ描画時に足場を読むため、隊の中心の高低差は重ねない。
  fa.m.position.y = 0;
}

function baseRelief(x, z) {
  let h = 0.6 * Math.sin(x * 0.03 + 0.5) * Math.cos(z * 0.027) + 0.35 * Math.sin(z * 0.06 + x * 0.025);
  // 金ヶ崎の岬・別山の天筒山・西の山並み・狭路の両側の山。
  // 段と堀は城の周りだけに重ね、麓の退き道と兵の持ち場を保つ。
  const kx = Math.max(0, Math.min(1, (x - 30) / 16));
  const kz = Math.max(0, Math.min(1, (-z - 80) / 16));
  const k = kx * kx * (3 - 2 * kx) * kz * kz * (3 - 2 * kz);
  // 乱戦の三つの備・北と東の寄せ道では従来の裾を保つ。
  const oldHill = 18 * gauss(x,z,48,-98,260) + 22 * gauss(x,z,96,-128,900) + 26 * gauss(x,z,48,-98,1500) + yamaLift(x,z,OLD_LIFT);
  const newHill = 18 * gauss(x,z,TEZUTSU.x,TEZUTSU.z,260) + 22 * gauss(x,z,CASTLE.x,CASTLE.z,900) + 26 * gauss(x,z,TEZUTSU.x,TEZUTSU.z,1500) + yamaLift(x,z,LIFT);
  h += oldHill + (newHill - oldHill) * k;
  h += Math.max(0, -x - 90) * 0.28 + 18 * gauss(x, z, -96, -70, 2600);
  h += 30 * gauss(x, z, -82, 104, 1500) + 26 * gauss(x, z, 36, 122, 1400) + 14 * gauss(x, z, 90, 150, 2000);
  // 狭路：道の両脇に崖のような尾根が迫る細い谷
  h += 16 * gauss(x, z, -52, 96, 500) + 15 * gauss(x, z, 10, 112, 520) + 12 * gauss(x, z, -64, 132, 450) + 10 * gauss(x, z, -14, 146, 420);
  // 国土地理院の標高：戦場の外の遠い山並みにだけ実際の起伏を足す（ゲームの 1 を実の 5m に縮める）
  if (kgDem) h += demRelief(kgDem, x, z, { xy: 5, cx: 0, cz: 10, inner: 190, fade: 60, scale: 0.12 });
  // 実測の細かい尾根と谷の凹凸を山腹にだけ足す（麓の道・持ち場の平らは保つ）
  if (kgDem) { const up = Math.max(0, Math.min(1, (h - 4) / 10)); if (up > 0) h += up * demDetail(kgDem, x, z, { xy: 5, win: 60, scale: 0.35, cz: 50 }); }
  // 敦賀湾は城山の西側。東の天筒山・中池見を海で切らない。
  // 河口まで西の岸を延ばし、川南の避難道と三つの備は陸に残す。
  // 海岸線の細部は復元。湾の方位：https://www.rinya.maff.go.jp/kinki/policy/business/sitasimou/mori_zukuri/recreation/fukui/tedutuyama.html
  const shore = -132 - 36 * Math.max(0, Math.min(1, (z + 20) / 64));
  const coast = Math.max(0, Math.min(1, Math.max((shore - x) / 18, kgBay(x, z))));
  h += (-7 - h) * coast * coast * (3 - 2 * coast);
  return h;
}

// 金ヶ崎は敦賀湾へ突き出た岬。北と北西の麓は海で、先の鴎ヶ崎は海へ落ちる崖（docs/battle_refs/kanegasaki.md）。
// 汀線の細部は推定。西麓の北の道と朝倉の寄せ口は陸に残す。0＝陸・1＝海。
function kgBay(x, z) {
  const line = x < -60 ? -170 : x < -14 ? -170 - 20 * (x + 60) / 46 : x < 30 ? -190 - 17 * (x + 14) / 44
    : x < 170 ? -207 : -207 - 23 * Math.min(1, (x - 170) / 60);
  return Math.max(0, Math.min(1, (line - z) / 12));
}

// 天筒山の南西の斜面（一の備から見える側）に並ぶ畝状竪堀。数・幅・位置は推定。
// 頂から裾へ縦の溝を十数本、地面に沿う帯で描く。帯の中は日の当たる縁・暗い底・陰の縁の順で、
// 遠くからも影のある縦の筋に見せる。歩く高さは変えない。形は読み込み時に一つへまとめる。
function tezutsuTatebori(rt, W, F) {
  const lines = [];
  const face = Math.atan2(LINES[0].z - TEZUTSU.z, LINES[0].x - TEZUTSU.x);
  const tez = KG_PATHS[2];
  for (let k = -7; k <= 7; k++) {
    const ang = face + k * 0.14 + Math.sin(k * 3.7) * 0.025;
    const ux = Math.cos(ang), uz = Math.sin(ang);
    const d0 = 22 + Math.abs(Math.sin(k * 2.3)) * 4, d1 = 60 + Math.sin(k * 1.9) * 6;
    // 登り道を溝で切らない。道の幅だけ溝を途切れさせ、上と下の残りは描く。
    const steps = Math.ceil((d1 - d0) / 2);
    let seg = [];
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, d = d0 + (d1 - d0) * t, x = TEZUTSU.x + ux * d, z = TEZUTSU.z + uz * d;
      if (distToPolyline(x, z, tez) < 5) { if (seg.length > 1) lines.push(seg); seg = []; continue; }
      seg.push([x, z, t]);
    }
    if (seg.length > 1) lines.push(seg);
  }
  // 一の備から見える近い斜面にも畝状竪堀（推定）。25秒の画面がどの向きでも、遠い天筒山の溝だけに頼らない。
  // 東北東の天筒山の尾根先は持ち場へ向く面へ十五本、北の城山の南の斜面は登城道の折れの間へ短く並べる。
  // 溝は斜面の下りへ一歩半ずつたどり、裾の手前で消す。道の上と一の備の槍の組の場は空ける。
  const off = (x, z) => Math.hypot(x - LINES[0].x, z - LINES[0].z) < 15 || distToPolyline(x, z, HIKIDA_ROAD) < 3 || distToPolyline(x, z, ROAD) < 4 || KG_PATHS.some((q) => distToPolyline(x, z, q) < 3.5);
  const groove = (x, z, a, low) => {
    const pts = [];
    for (let j = 0; j < 50; j++) {
      if (W.heightAt(x, z) < low) break;
      pts.push([x, z]);
      // 真っ直ぐな筋に保つため、斜面の下りと始めの向きを半々に混ぜる。
      let gx = W.heightAt(x + 1, z) - W.heightAt(x - 1, z), gz = W.heightAt(x, z + 1) - W.heightAt(x, z - 1);
      const gl = Math.hypot(gx, gz) || 1, dx = Math.cos(a) - gx / gl, dz = Math.sin(a) - gz / gl, dl = Math.hypot(dx, dz) || 1;
      x += dx / dl * 1.5; z += dz / dl * 1.5;
    }
    let seg = [];
    pts.forEach(([x, z], j) => {
      if (off(x, z)) { if (seg.length > 2) lines.push(seg); seg = []; return; }
      seg.push([x, z, j / Math.max(1, pts.length - 1)]);
    });
    if (seg.length > 2) lines.push(seg);
  };
  const top = { x: 64, z: -70 }, toLine = Math.atan2(LINES[0].z - top.z, LINES[0].x - top.x);
  for (let k = -7; k <= 7; k++) { const a = toLine + k * 0.17; groove(top.x + Math.cos(a) * 7, top.z + Math.sin(a) * 7, a, 1.2); }
  for (let x = -30; x <= 32; x += 7) groove(x + Math.sin(x) * 1.5, -100, Math.PI / 2, 2);
  // 25秒の持ち場（8,-30）から見上げる近い斜面にも縦に並べる（推定）。
  // 遠い天筒山の溝は肩越しの画面の上へ外れ、柵の手前の斜面だけが写っていた（10/29 点付け：畝状竪堀なし）。
  // 道の踏み跡と持ち場の真ん中（6歩）は空け、溝は斜面の下りに沿って裾で消す。
  const nearOff = (x, z) => Math.hypot(x - LINES[0].x, z - LINES[0].z) < 6 || distToPolyline(x, z, HIKIDA_ROAD) < 2.4 || distToPolyline(x, z, ROAD) < 2.6;
  // 持ち場を囲む斜面へ輪にして置く（25秒の向きが毎回違っても、見上げる斜面に溝が入る）。低い平らな所は溝にしない。
  // 10/29 夜：半径24歩の輪から下ろすだけでは、肩越しに見上げる北の斜面の上半分が空き、谷へ寄った溝どうしが重なって濁った。
  //   竪堀は斜面を真っ直ぐ下る溝なので、持ち場から放射に真っ直ぐ引き、急な所（一歩で0.2歩より上がる所）だけを刻む。
  //   近い所は間を5歩、遠い所は間に一本足して、どこでも5歩ほどの間で並べる。
  const ray = (a, r0) => {
    let seg = [];
    const pts = [];
    for (let r = 46; r >= r0; r -= 1.2) {
      const x = LINES[0].x + Math.cos(a) * r, z = LINES[0].z + Math.sin(a) * r;
      const g = Math.hypot(W.heightAt(x + 1, z) - W.heightAt(x - 1, z), W.heightAt(x, z + 1) - W.heightAt(x, z - 1)) / 2;
      pts.push([x, z, g > 0.2 && W.heightAt(x, z) > 1.8]);
    }
    pts.forEach(([x, z, ok], j) => {
      if (!ok || nearOff(x, z)) { if (seg.length > 2) lines.push(seg); seg = []; return; }
      seg.push([x, z, j / Math.max(1, pts.length - 1)]);
    });
    if (seg.length > 2) lines.push(seg);
  };
  // 11/1 点付け（崖の模様が粗い）：持ち場の七歩先まで下ろした溝の裾が、肩越しのすぐ前で腰ほどの土手の襞（草の幕）に見えた。
  //   近い裾は十四歩で止め、裾へ向けて浅く消す（kgGrooves）。見上げる斜面の縞は残す。
  for (let a = 0; a < Math.PI * 2 - 0.01; a += 0.3) { ray(a, 14); ray(a + 0.15, 20); }
  // 10/30：南（退き道の先の狭路の両側の山）を向くと平らな野の先に竪堀が一本も無かった（八方のうち三方で0%）。
  //   持ち場から南東〜南西の五十〜百二十五歩（霞の手前）の山腹にも、遠目で縞が読めるよう遠いほど幅を広げた竪堀を並べる（推定）。歩く高さは変えない。
  const farRay = (a) => {
    let seg = [];
    const pts = [];
    for (let r = 125; r >= 50; r -= 2) {
      const x = LINES[0].x + Math.cos(a) * r, z = LINES[0].z + Math.sin(a) * r;
      const g = Math.hypot(W.heightAt(x + 1.5, z) - W.heightAt(x - 1.5, z), W.heightAt(x, z + 1.5) - W.heightAt(x, z - 1.5)) / 3;
      pts.push([x, z, g > 0.16 && W.heightAt(x, z) > 2.5, r]);
    }
    pts.forEach(([x, z, ok, r], j) => {
      if (!ok || off(x, z)) { if (seg.length > 3) { seg.w = Math.max(1.2, seg[seg.length - 1][3] / 50); lines.push(seg); } seg = []; return; }
      seg.push([x, z, j / Math.max(1, pts.length - 1), r]);
    });
    if (seg.length > 3) { seg.w = Math.max(1.2, seg[seg.length - 1][3] / 50); lines.push(seg); }
  };
  // 放射の間（0.11）は遠いほど広がるので、幅も遠さに比べて広げ、隣と重ならない（重なると一面の濁った斜面に戻る）。
  for (let a = 0.55; a < 2.65; a += 0.11) farRay(a);
  kgGrooves(rt, F, W, lines);
}

// 竪堀をまとめて一つの形にする。lines は [x, z, 溝の上から下への割合] の並び。
// 横切りは両脇の土手を腰ほどに盛り、間を暗い溝の底にする。低い肩越しでも土手の筋が斜面に影を落として見える（色の帯だけでは見えなかった。10/29）。
function kgGrooves(rt, F, W, lines) {
  const pos = [], col = [], idx = [];
  // 横切りの七点：外の裾・日の当たる土手（掘り上げた土）・暗い溝の壁と底・陰の土手・外の裾（横の位置・盛り・色）
  // 土手は丸く盛り、草に覆われた色にする（平らな板の照り返しで灰色の箱に見えた。10/29）。外の裾は地面の色へ沈める。
  // 10/29 夜：溝の幅（左右 8m）が並びの間（3m）より広く、溝どうしが重なって一面の濁った斜面になり、点付けに「畝状竪堀なし」と見られた。
  //   幅を左右 5m に細め、並びを 5〜6m 空け、土手を膝より高く盛る。溝の壁と底は掘り返した赤茶の土にし、草の土手と色でも形でも分ける。
  // 10/30（点付け：まだ見分けにくい）：畝の頂は日を受けた枯れ草と落ち葉の明るい土色、溝の底は湿った黒い土にして、
  //   明るい畝と暗い溝が交互に並ぶ縞を強める。頂を一段高く盛り、壁を急にして、溝の陰が斜面を縦に走るように。
  const prof = [[-1.7, -0.04, 0x4c5029], [-1.35, 0.45, 0x6e6c3a], [-1.0, 1.05, 0x9a8f5a], [-0.75, 0.95, 0x7a6640], [-0.5, 0.45, 0x3a2a17], [-0.22, 0.04, 0x150e07], [0, 0, 0x0c0804],
    [0.22, 0.04, 0x110b06], [0.5, 0.45, 0x241a0e], [0.75, 0.95, 0x4e4126], [1.0, 1.05, 0x6c6a3c], [1.35, 0.45, 0x52552c], [1.7, -0.04, 0x4c5029]];
  const c = new THREE.Color();
  for (const line of lines) {
    const base = pos.length / 3;
    for (let j = 0; j < line.length; j++) {
      const [x0, z0, t] = line[j], a = line[Math.max(0, j - 1)], b = line[Math.min(line.length - 1, j + 1)];
      const ul = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, sx = -(b[1] - a[1]) / ul, sz = (b[0] - a[0]) / ul;
      // 上の端は細く浅く消え、裾は近い肩越しに写るので終わりまで深く掘る。
      // 道で途切れた所も三点かけて地面へ戻す（切り口の土の壁を立てない）。
      const k = Math.min(1, t * 5, (1 - t) * 4 + 0.12, j / 3, (line.length - 1 - j) / 3), w = 1.55 * (line.w || 1) * Math.max(k, 0.25);
      for (const [o, lift, hex] of prof) {
        const x = x0 + sx * o * w, z = z0 + sz * o * w;
        pos.push(x, W.heightAt(x, z) + 0.06 + lift * k * (line.w || 1), z);
        // 草と土のむらを頂点ごとに混ぜ、一色の板に見せない。
        const m = 0.78 + 0.36 * (0.5 + 0.5 * Math.sin(x * 1.7 + z * 2.3) * Math.cos(z * 0.9 - x * 1.1)) + 0.1 * Math.sin(x * 5.3 - z * 4.1);
        c.setHex(hex).multiplyScalar(m);
        // 崩れた土の斑：ところどころ赤茶の土が覗く
        const soil = Math.max(0, Math.sin(x * 0.9 + z * 1.3) * Math.sin(z * 0.7 - x * 0.4) - 0.55) * 1.6 * Math.max(0, 1 - Math.abs(o));
        c.r += (0.27 - c.r) * soil; c.g += (0.2 - c.g) * soil; c.b += (0.12 - c.b) * soil;
        col.push(c.r, c.g, c.b);
      }
      if (j > 0) for (let q = 0; q < prof.length - 1; q++) {
        const a0 = base + (j - 1) * prof.length + q, b0 = base + j * prof.length + q;
        idx.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1);
      }
    }
  }
  if (!idx.length) return;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: 0.2, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  // 畝と溝を一枚の滑らかな板に見せない（10/30 点付け）：地面と同じ斑の絵を読み、草の株と土くれほどの明暗を重ねる（絵と物は足さない）
  const GU = rt.world.groundU, tMacro = GU && GU.tMacro;
  if (tMacro) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.tMacro = tMacro; sh.uniforms.tKgSoil = GU.tDirt; sh.uniforms.tKgGrass = GU.tGrass;
      sh.vertexShader = 'varying vec3 vKgTb;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vKgTb = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      // 10/31：畝の頂点色（黄緑と赤茶の一色ずつ）が、近い肩越しで黄緑の一色の滑らかな板の斜面に見えた。
      //   地面と同じ写真（落ち葉の土・草。絵の口は地面と共有で増やさない）を貼り、頂点色は明るさ（明るい畝と暗い溝の縞）と
      //   草の多さだけに使う。斑の絵の明暗も残す。
      sh.fragmentShader = 'uniform sampler2D tMacro, tKgSoil, tKgGrass; varying vec3 vKgTb;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float kgTbA = texture2D(tMacro, vKgTb.xz * 0.19 + vKgTb.y * 0.07 + 0.53).r, kgTbB = texture2D(tMacro, vKgTb.xz * 0.83 + vKgTb.y * 0.3 + 0.13).r;
        vec3 kgTbV = diffuseColor.rgb;
        float kgTbL = dot(kgTbV, vec3(0.3, 0.59, 0.11));
        float kgTbG = clamp((kgTbV.g - kgTbV.b) / max(kgTbL, 0.01) * 1.4 - 0.25, 0.0, 1.0) * smoothstep(0.25, 0.75, kgTbA + 0.2);
        vec3 kgTbSoil = texture2D(tKgSoil, vKgTb.xz * 0.13 + vKgTb.y * 0.09).rgb;
        vec3 kgTbGrass = texture2D(tKgGrass, vKgTb.xz * 0.14 + vKgTb.y * 0.05).rgb * vec3(0.92, 0.95, 0.8);
        vec3 kgTbPh = mix(kgTbSoil, kgTbGrass, kgTbG * 0.75);
        diffuseColor.rgb = mix(kgTbPh * clamp(kgTbL / 0.11, 0.08, 1.7), kgTbV, 0.18);
        diffuseColor.rgb *= mix(0.7, 1.25, kgTbA) * mix(0.85, 1.12, kgTbB);`);
    };
    mat.customProgramCacheKey = () => 'kg_tatebori_photo';
  }
  const mesh = new THREE.Mesh(geo, mat); mesh.receiveShadow = true; mesh.castShadow = true; mesh.name = 'kgTatebori';
  rt.scene.add(mesh);
  F.sceneryResources.push(geo, mat);
}

function relief(x, z) {
  let h = baseRelief(x, z);
  // 敦賀市の城跡案内と縄張りの参照：金ヶ崎は86m、天筒山は約171m。
  // 山頂から裾へ広く下ろす。特に天筒山の高さを十二歩で下ろすと針の山になる。
  // 補正の西端は北の退き道・東の寄せ口へ届かず、三つの備の高さを保つ。
  for (let si = 0; si < KG_SUMMIT_RISE.length; si++) {
    const s = KG_SUMMIT_RISE[si];
    const d = Math.hypot(x - s.x, z - s.z);
    if (d >= s.skirt) continue;
    const t = Math.max(0, (d - 14) / (s.skirt - 14));
    h += s.rise * (1 - t * t * (3 - 2 * t));
  }
  return h;
}

// 見た目と歩く高さを同じ関数で作る。堀・切岸・土塁は実際に地面を上下させる。
const KG_DIPS = KANEGASAKI_PLAN.hori.map(h => horiboriHeight(h.pts, { width:h.w, depth:h.deep }));
// 山頂の高さを長い曲輪へ広げた外縁は、三歩で落とすと柱状の土壁になる。
// 平場・木戸・堀の位置を保ち、外の土の斜面だけ十八歩で山腹へ戻す。
const KG_CASTLE_EDGE = 18;
const kgCastlePlan = () => KANEGASAKI_HIGH_PLAN;
// 12/08 クラウドす（K781 もしも編 if03）：金ヶ崎城の曲輪・木戸・物見だけを建てる（織田編の setup と同じ引数。もしも編の金ヶ崎がこの場を使い回す）。織田編の動きは変えない
export function kgCastleBuild(rt) {
  const C = buildCastlePlan(rt, kgCastlePlan(), { baseHeight:relief, edgeW:KG_CASTLE_EDGE, life:false, perch:false, buildSeat:false, buildGates:true, buildTowers:true, team:0 });
  for (const wall of C.walls) { wall.noTarget=true; wall.fireProof=true; }
  for (const gate of Object.values(C.gateObjs)) { gate.open(); gate.struct.solidR=0; gate.struct.passable=true; gate.struct.opened=true; gate.struct.noTarget=true; gate.struct.fireProof=true; }
  return C;
}
let kgGround = null, kgRoads = null, kgRetreatRoads = null, kgGroundPlan = null;
function height(x, z) {
  const plan = kgCastlePlan();
  if (!kgGround || kgGroundPlan !== plan) {
    kgGroundPlan = plan;
    kgGround = heightOf(plan, (x,z) => {
      let h = relief(x,z);
      for (let di = 0; di < KG_DIPS.length; di++) h += KG_DIPS[di](x,z);
      return h;
    }, KG_CASTLE_EDGE);
    // 道の高さは両端を結ぶ緩い登り。九十九折りの途中の山頂・堀へ引きずられない。
    kgRoads = [];
    for (const pts of KG_PATHS) {
      let len=0;
      for(let i=1;i<pts.length-1;i++) len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
      // 枝道の出だしは先に作った道の高さに合わせる。
      const start = kgRoads.length ? height(pts[0][0],pts[0][1]) : kgGround(...pts[0]);
      const end = kgGround(...pts[pts.length-1]);
      let walked=0;
      for(let i=1;i<pts.length;i++) {
        const a=pts[i-1], b=pts[i], l=Math.hypot(b[0]-a[0],b[1]-a[1]);
        kgRoads.push({ax:a[0],az:a[1],dx:b[0]-a[0],dz:b[1]-a[1],l2:l*l,y:start+(end-start)*walked/len,dy:i===pts.length-1 ? 0 : (end-start)*l/len});
        walked+=l;
      }
    }
    // 三の備から南の出口まで、既存の道の幅だけ起伏をならす。
    // 描く高さと歩く高さをそろえ、尾根や城山は変えない。
    kgRetreatRoads = [];
    for (let i = 4; i < ROAD.length - 1; i++) {
      const a = ROAD[i], b = ROAD[i + 1], y = kgGround(...a);
      const dx = b[0] - a[0], dz = b[1] - a[1];
      kgRetreatRoads.push({ ax:a[0], az:a[1], dx, dz, l2:dx * dx + dz * dz, y, dy:kgGround(...b) - y });
    }
  }
  const h=kgGround(x,z);
  if (z >= ROAD[4][1]) {
    let gap = Infinity, pathY = h;
    for (let ri = 0; ri < kgRetreatRoads.length; ri++) {
      const r = kgRetreatRoads[ri];
      const f = Math.max(0, Math.min(1, ((x - r.ax) * r.dx + (z - r.az) * r.dz) / r.l2));
      const d = Math.hypot(x - r.ax - r.dx * f, z - r.az - r.dz * f);
      if (d < gap) { gap = d; pathY = r.y + r.dy * f; }
    }
    if (gap < 7) {
      const f = Math.max(0, Math.min(1, (7 - gap) / 3.5));
      const entry = Math.min(1, (z - ROAD[4][1]) / 6);
      return h + (pathY - h) * f * f * (3 - 2 * f) * entry * entry * (3 - 2 * entry);
    }
  }
  let bd=1e9, roadY=h;
  for(let ri=0;ri<kgRoads.length;ri++) {
    const r=kgRoads[ri];
    const t=Math.max(0,Math.min(1,((x-r.ax)*r.dx+(z-r.az)*r.dz)/r.l2));
    const d=Math.hypot(x-r.ax-r.dx*t,z-r.az-r.dz*t);
    if(d<bd){bd=d;roadY=r.y+r.dy*t;}
  }
  // 麓の山道だけ、土の肩を広く丸める。山頂の曲輪・堀の切岸は元の幅を保つ。
  // 西へ張り出す折り返しは z=-126 まで続く。緯度だけで麓の処理を切ると、
  // そこだけ幅一・四歩で元の山腹へ戻り、二十歩を超す土の柱が立つ。
  // 西側の登り道まで肩をつなぎ、東の曲輪と木戸は従来の切岸を保つ。
  const westT = Math.max(0, Math.min(1, (40 - x) / 16));
  const northT = Math.max(0, Math.min(1, (z + 150) / 24));
  const westFoot = westT * westT * (3 - 2 * westT) * northT * northT * (3 - 2 * northT);
  const foot = Math.max(westFoot, Math.max(0, Math.min(1, (z + 110) / 24)));
  // 麓の九十九折りだけ、高い土の肩を広くなじませる。
  // 一の備より北で元の幅へ戻し、三つの持ち場・退き道の足場は保つ。
  const skirtT = Math.max(0, Math.min(1, (-z - 38) / 24));
  const skirt = skirtT * skirtT * (3 - 2 * skirtT);
  // 高い山腹へ戻す幅を広げ、麓の道の横に垂直な土壁を作らない。
  const shoulderMax = 10.6 + 32 * skirt;
  if (bd >= 2.4 + 1.4 + shoulderMax * foot) return h;
  // 九十九折りの間で近い道が替わる所は、隣の折り返しまで広くなじませる。
  // 城寄りでも最寄りの道一本へ切り替えない。折れ目で高さが跳ね、土の柱になる。
  // 道の肩幅と曲輪は保ち、高さの混ぜ方だけを全区間で連続させる。
  {
    let sum = 0, weight = 0;
    const blendWidth = 1.5 + 20.5 * skirt;
    for (let ri = 0; ri < kgRoads.length; ri++) {
      const r = kgRoads[ri];
      const f = Math.max(0, Math.min(1, ((x - r.ax) * r.dx + (z - r.az) * r.dz) / r.l2));
      const d = Math.hypot(x - r.ax - r.dx * f, z - r.az - r.dz * f);
      const t = Math.max(0, 1 - (d - bd) / blendWidth), w = t * t * (3 - 2 * t);
      sum += (r.y + r.dy * f) * w; weight += w;
    }
    roadY = sum / weight;
  }
  const shoulder = 1.4 + Math.max(2.8, Math.min(shoulderMax, Math.abs(h - roadY) * (0.8 + 1.6 * skirt))) * foot;
  const t=Math.max(0,Math.min(1,(2.4+shoulder-bd)/shoulder)), k=t*t*(3-2*t);
  return h+(roadY-h)*k;
}

// ---- 11/5 kanegasaki_re（docs/battle_refs/kanegasaki.md「11/5 作り直し」）----
// 道の上の x（退き道の折れ線を z で引く）
function kgRoadX(z) {
  for (let i = 0; i < RETREAT_ROAD.length - 1; i++) {
    const a = RETREAT_ROAD[i], b = RETREAT_ROAD[i + 1];
    if (z >= a[1] && z <= b[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
  }
  return z < RETREAT_ROAD[0][1] ? RETREAT_ROAD[0][0] : RETREAT_ROAD[RETREAT_ROAD.length - 1][0];
}
// K1756-77（b2）：道の外の坂（登れない急さ）の向こうを指す時は、金の▼を道の上へ置く（指す点だけ・?k1756b2=0 で前）
function kgVia(rt, p, aim) {
  const W = rt.world, dx = aim.x - p.x, dz = aim.z - p.z, d = Math.hypot(dx, dz);
  if (!W.walkable || Math.abs(p.x - kgRoadX(p.z)) <= 1.5 && Math.abs(aim.x - kgRoadX(aim.z)) > 6) return null;
  let steep = false;
  for (let s = 1.5; s <= Math.min(d, 24) && !steep; s += 1.5) steep = !W.walkable(p.x + dx / d * s, p.z + dz / d * s);
  if (!steep) return null;
  const x0 = kgRoadX(p.z);
  // 12/31：柵の南西 (−6〜2,−44) からは、道へ寄る点 (8,−47) との間に柵が在り、▼が柵の裏を指して本人が二百五十秒 進めなかった（四本中二本）
  //   → 真っすぐ歩ける点を、前・横・後ろの順に選ぶ（横や一歩下がれば道へ出られる）。?k1756kg=0 で前
  if (K1756KV && Math.abs(p.x - kgWX(p.z)) > 1.2) {
    const sg = dz < 0 ? -1 : 1;
    for (const k of [3, 0, -1.5, -3, -5, -8, 6, 10, 14, -12]) {
      const z1 = p.z + sg * k, x1 = kgWX(z1);
      if (kgLine(W, p.x, p.z, x1, z1)) { kgViaPt.x = x1; kgViaPt.z = z1; return kgViaPt; }
    }
  }
  if (Math.abs(p.x - x0) > 1.2 && !(K1756KV && Math.abs(p.x - kgWX(p.z)) <= 1.2)) { const z1 = p.z + Math.max(-3, Math.min(3, dz)); kgViaPt.x = kgRoadX(z1); kgViaPt.z = z1; return kgViaPt; }
  const z = p.z + Math.max(-7, Math.min(7, dz));
  kgViaPt.x = K1756KV ? kgWX(z) : kgRoadX(z); kgViaPt.z = z; return kgViaPt;
}
const kgViaPt = { x: 0, z: 0 };
// 殿の三将（加わった者だけ）
function kgGenerals(rt) {
  const F = rt.flags, list = [{ u: F.kinoU, name: '藤吉郎' }];
  if (F.ikeda && F.tono.includes(F.ikeda)) list.push({ u: F.ikedaU, name: '池田勝正' });
  if (F.akechi && F.tono.includes(F.akechi)) list.push({ u: F.akeU, name: '光秀' });
  return list;
}
// 助けに来る味方：南の若狭への道から駆け付け、砦に入って殿に加わる（一色藤長書状の明智・池田、徳川の殿の伝え）
const KG_REINF = {
  ikeda: { name: '池田勝正の手', who: '池田勝正', to: () => ({ x: LINES[1].x - 9, z: LINES[1].z + 1 }), form: 'yari', join: true,
    list: [{ type: 'samurai', n: 1, o: { name: '池田勝正', invuln: true, horse: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 14 }],
    say: '川の砦を共に守るぞ！　槍を橋へ向けよ！' },
  akechi: { name: '明智光秀の鉄砲', who: '明智光秀', to: () => ({ x: LINES[2].x + 9, z: LINES[2].z + 4 }), form: 'line', join: true,
    list: [{ type: 'samurai', n: 1, o: { name: '明智光秀', invuln: true, horse: true, hat: 'kabuto_w' } }, { type: 'samurai', n: 2 }, { type: 'gun', n: 9 }, { type: 'ashigaru', n: 3 }],
    say: '鉄砲組、砦の柵から追手を撃て！' },
  ieyasu: { name: '徳川家康の手', who: '徳川家康', to: () => ({ x: kgRoadX(126) + 4, z: 126 }), form: 'yari', join: false, faction: 'tokugawa', look: TOKUGAWA,
    list: [{ type: 'busho', n: 1, o: { name: '徳川家康', invuln: true, horse: true, hat: 'kabuto_m' } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 4 }],
    say: '三河勢、道で追手を止めよ！　木下殿を逃がすぞ！' },
};
function kgReinforce(rt, key, now = false) {
  const F = rt.flags, R = KG_REINF[key];
  if (F['re_' + key] || rt.over || F.ending) return;
  const fz = key === 'ikeda' ? 122 : key === 'akechi' ? 150 : 170, from = { x: kgRoadX(fz), z: fz };
  // 12/31 クラウド aimi：下の K104 は「出所が本人から見えない時」だけ効き、見えている時は西の山 (−95,108) へ移されて (−92,119) で六百秒止まった。
  //   明智勢が殿に加われず、勝ちの締め（三将がそろう）が永久に満ちずに負けた（退き口で二百三十秒待って時切れ）→ 本人が目を離すまで、出すのを待つ（一分まで）。?k1756kr=0 で前
  if (K1756KR && !now && key !== 'ieyasu') {
    const P = rt.player.u.pos, W = F.reWait || (F.reWait = {});
    if (Math.hypot(from.x - P.x, from.z - P.z) < 120 && inViewSpot(rt, from.x, from.z, 6) && (W[key] = (W[key] || 0) + 1) < 120) { rt.after(0.5, () => { if (rt.flags === F) kgReinforce(rt, key); }); return; }
  }
  const g = allyGroup(rt, { fixed: true, fullStrength: true, faction: R.faction || 'oda', name: R.name, anchor: from, facing: 0, width: 8, aggro: 12, seekRange: 14, noRout: true, formation: 'column', ...(K1213KG ? { queue: 'rest' } : {}),
    ...(K104KG ? { capKeep: 8, capKeepWait: true } : {}) },   // K104：本物の兵の上限で手勢が全部削られ、将が一人で来ていた。八人は残す
    dress(R.list, R.look || ODA));
  // K104：援軍も spawn_hide.js が西の端 (-95,108) へ移し、山に当たって (-60,115) で止まった。池田勝正が一度も着かず、本人が務めを果たしても
  //   「援軍と共に守る」が満ちずに川の砦が必ず時切れで負けた（act bot 三本とも）。退き道の先（画面の外）からそのまま歩かせる
  { const P = rt.player.u.pos; if (K104KG && (Math.hypot(from.x - P.x, from.z - P.z) >= 120 || !inViewSpot(rt, from.x, from.z, 6))) g.popOk = true; }
  F['re_' + key] = g;
  if (key === 'ikeda') { F.ikeda = g; F.ikedaU = g.units[0]; }
  if (key === 'akechi') { F.akechi = g; F.akeU = g.units[0]; }
  if (key === 'ieyasu') F.ieyasu = g;
  for (const u of g.units) if (u.name) u.announced = true;
  g.defMult = 3;   // 11/10 関所：殿の組と同じ固さ（上の F.tono の決め）
  // 北へ道をたどる（退き道の折れ点を逆に）。着いたら砦で槍・鉄砲を構える
  const to = R.to(), c = g.center();
  g.path = [];
  for (let i = RETREAT_ROAD.length - 1; i >= 0; i--) { const q = RETREAT_ROAD[i]; if (q[1] < c.z - 2 && q[1] > to.z + 2) g.path.push(q); }
  g.path.push([to.x, to.z]); g.pathIdx = 0; g.order = 'path'; g.dest = { x: to.x, z: to.z };
  g.fixed = false; g.formation = 'column'; g.roadColumn = true; g.speed = 3.6; g._fitAt = 0;
  g.onArrive = (gg) => {
    gg.order = 'hold'; gg.anchor = { x: to.x, z: to.z }; gg.path = null; gg.onArrive = null;
    gg.facing = Math.PI; gg.formation = R.form; gg.roadColumn = false; gg._slotFit = null; gg._routeCols = 0;
    gg.aggro = 12; gg.seekRange = 16;
    // 11/14 K104：浅井の小隊が脇道を下っている時は、徳川の手が横から受ける（kanegasaki/hasami.js azaiFlank）
    if (key === 'ieyasu' && F.azaiFlankG?.count) { gg.aggro = 14; gg.seekRange = 30; }
  };
  F.reinf.push({ g, key, R, to, joined: false });
}
// 最後の退きが始まった時、まだ砦に着いていない池田・明智の手も殿の一手に数え、同じ退きの下知を受けさせる（外れたままだと三将がそろわず勝てない）
function kgReinforceAll(rt) {
  const F = rt.flags;
  if (!K1756KR || rt.G.lord) return;
  for (const key of ['ikeda', 'akechi']) if (!F['re_' + key]) kgReinforce(rt, key, true);
  for (const r of F.reinf || []) if (!r.joined && r.R.join && r.g.count) { r.joined = true; r.g.onArrive = null; if (!F.tono.includes(r.g)) F.tono.push(r.g); }
}
function kgReinforceTick(rt) {
  const F = rt.flags;
  if (!F.reinf?.length || F.reinfAt > rt.t) return;
  F.reinfAt = rt.t + 0.5;
  for (const r of F.reinf) {
    if (r.joined || !r.g.count) continue;
    // 一人だけ先に届いても援軍全体の合流にしない。後送中の兵を除き、
    // 将本人と残兵六割が砦へ着いてから、共に守る手に加える。
    let d = Infinity, active = 0, near = 0;
    const arrived = (u) => Math.hypot(u.pos.x - r.to.x, u.pos.z - r.to.z) <= 16 &&
      (r.key !== 'ikeda' || u.pos.z >= 22);
    for (const u of r.g.units) if (kgActive(u)) {
      active++;
      d = Math.min(d, Math.hypot(u.pos.x - r.to.x, u.pos.z - r.to.z));
      if (arrived(u)) near++;
    }
    if (!r.called && d < 60 && r.key !== 'ieyasu') { r.called = true; if (!F.ending) rt.say(r.R.who, r.R.say, 3.5); }
    const leader = r.g.units[0];
    if (!active || near < Math.ceil(active * 0.6) || !kgActive(leader) || !arrived(leader)) continue;
    r.joined = true;
    if (r.R.join && !F.tono.includes(r.g)) F.tono.push(r.g);
    const joinedStepT = F.stepT;
    if (!F.ending && !F.fleeing) rt.after(2, () => {
      // 再開前の合流や、発話までに崩れた援軍の下知を持ち越さない。
      if (rt.over || rt.flags !== F || F.stepT !== joinedStepT || F.ending || F.fleeing
        || !r.g.count || !kgActive(leader)) return;
      // 川の砦から次の備へ退く間も、前の砦へ呼び戻す下知は出さない。
      const line = r.key === 'ikeda' ? 1 : r.key === 'akechi' ? 2 : -1;
      if (F.line !== line || F.step !== line * 2 + 1) return;
      rt.say('木下藤吉郎', r.key === 'ikeda' ? '池田殿、川の砦を頼む！' : r.key === 'akechi' ? '明智殿、柵の内から撃ってくれ！' : '徳川殿、恩に着る！　皆、三河勢の後ろへ退け！', 3);
    });
  }
}
// 備に追手が届いたか（目標の敵は必ず来て当たる。九2）と、両軍の今の兵の数の減り（九3）
function kgContactTick(rt, dt) {
  const F = rt.flags;
  if (F.ending) return;
  F.lossA = F.lossA || 0; F.lossB = F.lossB || 0;
  if (!(F.contactScanAt > rt.t)) {
    F.contactScanAt = rt.t + 0.5;
    const L = F.fleeing ? rt.player.u.pos : LINES[F.line || 0], R = F.fleeing ? 22 : (L.r || 10) + (F.line === 2 ? 22 : 14);   // 狭路は柵の外で寄せが止まるので、柵の前の打ち合いも当たりに数える
    const line = F.line || 0, wave = line === 0 ? F.w1 : line === 1 ? F.w2 : F.w3;
    // 橋の北で騎馬隊を退けた場合も進めるが、まだ来ていない騎馬を徒歩の別隊で代用しない。
    // 分割して寄せる隊も含め、控えと戦える残兵がなくなった時だけ退けたとする。
    const cavalry = F.w2?.[0];
    let cavalrySeen = false, cavalryActive = false;
    if (line === 1 && cavalry) for (const g of wave) {
      if ((g.kgWaveRoot || g) !== cavalry) continue;
      if (g.kgPending) cavalryActive = true;
      for (const u of g.units || []) {
        cavalrySeen = true;
        if (kgActive(u)) cavalryActive = true;
      }
    }
    const cavalryRepelled = cavalrySeen && !cavalryActive;
    let n = 0, targetContact = false;
    for (const u of rt.army.units) if (u.team === 1 && kgActive(u) && !u.isStruct && Math.hypot(u.pos.x - L.x, u.pos.z - L.z) < R) {
      n++;
      // 前の備の残兵だけで、まだ着いていない目標の追手を受けたことにしない。
      // 川の砦では、騎馬の追手の馬上の兵が橋を渡って届くことも要る。
      // 砦までの距離だけでは橋上の騎馬も入る。味方の合流と同じく、南の取付坂を渡り切ってから数える。
      // 一の備と狭路は、この段で歩いて来た補充の後続も追手として数える。
      // 最初の組が退いた後、後続と戦い続けても未接触のまま期限切れにしない。
      // 川の砦だけは、目標に書いた騎馬が橋を渡る条件を保つ。
      // 狭路の一覧には側道の浅井勢も入る。浅井だけが届いても「朝倉の後続」を受けたことにしない。
      // 11/10 関所：川の砦が騎馬の渡りだけだと、bot（や先に橋の北で騎馬を討った人）は渡りの段（kgB）の寄せが届いても
      //   接敵に数えられず、百九十二秒の期限で殿が崩れて負けた。騎馬隊を退けた後は、渡りの段の寄せが南岸へ届いた時も接敵に数える。
      const dpWave = F.dpOn && F.dp?.cur?.groups?.includes(u.group);
      const currentWave = u.group?.faction === 'asakura' && (wave?.includes(u.group) || dpWave);
      if (currentWave && (line !== 1 || dpWave && cavalryRepelled && u.pos.z >= 22 || (u.group.kgWaveRoot || u.group) === cavalry && u.mounted && u.pos.z >= 22)) targetContact = true;
    }
    F.engaged = n;
    const ca = F.contactAt || (F.contactAt = [null, null, null]);
    // 途中で追手を減らしても、目標の兵が届けば接触。三人未満を未接触に戻さない。
    if (targetContact && !F.fleeing && ca[line] == null && (F.step % 2 === 1 || F.dpOn)) ca[line] = rt.t;
    // 追手の寄せ（道に沿って次の備へ追う）は pursuersTick・kgChase に任せる。ここでは当たりと数の減りだけを見る。
  }
  // 斬り合いの間は、見えない所でも両軍が討たれていく（殿の戦は大きな損を出した。追手はもっと減る）
  if (F.engaged >= 3) { F.lossA += dt * 3.2; F.lossB += dt * 6.5; }
}
// 味方が用意した砦（柵と土の切れ目・物見）。笙の川の南岸と南の狭路に。道の上は虎口として開ける
// 続ける時：n 番目より前の備は追手と当たり、持ちこたえた事にする（battle_checkpoint.js の resumeSteps）
function kgResumeHeld(rt, n) {
  const F = rt.flags, ca = F.contactAt || (F.contactAt = [null, null, null]), hl = F.heldLines || (F.heldLines = [false, false, false]);
  for (let k = 0; k < n; k++) { if (ca[k] == null) ca[k] = rt.t; hl[k] = true; }
}
function kgForts(rt) {
  const W = rt.world, batch = makeSimpleBatch();
  const fence = (ax, az, bx, bz, h) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.6));
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      palisade(W, [ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1], { h, solid: true, batch });
    }
  };
  // 二の備（笙の川の砦）：橋の取付坂の南。道（x 8）を虎口に
  //   11/6：虎口を道（z 27 で x 5.7）の両脇六m ずつに広げた（狭いと退く主人公と組が柵の角に引っかかった）
  const z1 = 27, gx = kgRoadX(z1);
  fence(-15, z1 + 1, gx - 6, z1, 1.9); fence(gx + 6, z1, 21, z1 + 1.5, 1.9);
  fence(-15, z1 + 1, -17, z1 + 13, 1.9); fence(21, z1 + 1.5, 22, z1 + 11, 1.9);
  // 三の備（狭路の砦）：谷の道を横に切る柵。道の上を空ける
  const zc = 90, xc = kgRoadX(zc), px = 0.94, pz = 0.34;
  fence(xc - 17 * px, zc - 17 * pz, xc - 5 * px, zc - 5 * pz, 1.7);
  fence(xc + 5 * px, zc + 5 * pz, xc + 16 * px, zc + 16 * pz, 1.7);
  finalizeSimpleBatch(rt, batch);
  monomi(rt, -12, 38, { team: 0, mon: 'oda', logFrame: true, boarded: false, name: '川の砦の井楼' });
  for (const [x, z] of [[-7, 29.5], [17, 30], [xc - 10, zc + 2], [xc + 10, zc + 6]]) rt.scene.add(retreatNobori(rt, W, x, z, 'oda', 5));
}

// 占領後の退き口。金ヶ崎城を朝倉の籠城として作り直さない。殿の配分は復元。
const KANEGASAKI_JIN = [
  battleJin('殿の横備え', 0, LINES[0], Math.PI, [
    ['kgKino', '殿の大将', '木下藤吉郎', 1000, LINES[0].x, LINES[0].z, 'kino', 'oda'],
    ['kgIkeda', '川の砦へ助勢', '池田勝正', 1500, LINES[1].x - 9, LINES[1].z + 1, 'ikeda', 'oda'],
    ['kgAkechi', '狭路の砦へ助勢', '明智光秀', 500, LINES[2].x + 9, LINES[2].z + 4, 'akechi', 'oda'],   // 明智の水色の桔梗は出さない（味方に青を使わない）
  ], '殿三千を仮の数とする。木下が金ヶ崎の麓に残り、池田・明智は南の道から砦へ助けに戻る。'),
  battleJin('追う縦備え', 1, { x: 24, z: -150 }, 0, [
    ['kgVan', '北の先手', '名は伝わらない', 6000, -4, -168, 'host.0', 'asakura'],
    ['kgKagetake', '西の追手', '名は伝わらない', 6000, -14, -150, 'host.1', 'asakura'],
    ['kgEast', '疋田方面の追手', '名は伝わらない', 4000, 78, -24, 'host.2', 'asakura', 'asakura', HIKIDA_FACING],
  ], '朝倉の追手一万六千は仮の数。総大将を前線へ置かない。将名と配分は不明。'),

];

const kgTonoWeak = (F) => F.rearguardInitial > 0 && F.rearguardReady < F.rearguardInitial * 0.55;
// K365 クラウド（11/19 中学生 bot 1095秒）：指示書は十五分（四段）。初めての人は三段目の途中で共通の打ち切り（十八分）に掛かった。打ち切りを二十一分へ
const K1226TD = !/[?&]k1226td=0(&|$)/.test(globalThis.location?.search || '');
const kanegasaki = {
  pacingCap: 1260,
  graceCap: 3.5,   // 11/19 司令塔の決め：同時の数の制限を外した代わりに、決まりの猶予三秒半（player_hurt.js は graceCap が無いと1.8秒で頭打ち）
  mapBack: true, mapRange: 170,   // 11/15 K338（天王寺の物差し・K315）：右上の地図を角に据え、峠の朝倉の本隊と退き道の徳川・信長も点で見せる
  goalPinNoLabel: true,   // K104 11/14 司令塔：行き先のピン（一の備・峠道の柵・川の砦）に字を出さない。形だけ（hud_markers.js）
  // 待つ備（depth_reserve.js autoReserve）は筋書きの追手に枠を譲る（11/13 クラウドD：act bot 664秒で朝倉の先手が来ず失敗＝待つ備と開戦の残りで本物が上限・本人の百二十歩内の敵が四十八を越え、先手が kgPending のまま出なかった）
  // 11/13 K285 MB係三：追手のために空けた枠を待つ備が埋め、敵が二百を越えて一の備が崩れる流しがあった。待つ備は本物が百七十まで・一組二十人
  reserveCap: 170, reserveSize: 20,
  // 11/14 K104 iMac二十六（K285 本物は両軍で二百九十ほどまで）：前を埋める備（depth_reserve frontFill）は既定の上限二百五十で二十八人ずつ出し、
  //   徳川・浅井・残る槍組の筋書きの兵を足すと狭路で本物が三百一になった。上限を二百四十五・一組十六人に。
  realCap: TOUCH_A01 ? 245 : 245 + fujinRealN('kanegasaki'), frontFillSize: 16,   // 11/19 iMac army-01：パソコンは布陣の表の分を足す
  // 11/14 クラウドせ：殿の組が半分を割ったら、待つ備は新手を作らず、並んだ備も出さない（二線として立つだけ。筋書きの追手だけで殿を削る。
  //   act bot 701秒：川の砦の後に殿が四分の一を割り、狭路の前に崩れて失敗）
  // 11/17 owner-2（③ 本人の100m 内の敵が120秒で12・300秒で24＝目安80に遠い）：追手の組が出番待ちの間も待つ備を止めない。殿が弱った時だけ譲る
  //   ただし離反の前（峠の攻め）に出すと五十秒で本人が倒れた（act bot 2本）。離反の後の退きの段からだけ出す
  reserveYield: (rt) => !rt.flags.betrayed || kgTonoWeak(rt.flags),
  reserveRelease: (rt) => !kgTonoWeak(rt.flags),
  // 11/18 夜50-03（K281 thickness.mjs：200秒に本人の30〜60mの敵0人・60〜100mに67人）：一の備・川の砦の守りは「時を稼ぐ」任務で字が変わらず、
  //   任務の止まり（百秒）で待つ備が九十mの奥へ下がっていた。離反の後は止まりで下げない
  reserveNoStall: (rt) => !!rt.flags.betrayed && rt.flags.step === 1 && !rt.flags.fleeing,   // 川の砦から先は今まで通り（act bot 430秒 川の砦で倒れた）
  // 11/14 K104 iMac二十六（kanegasaki_spec_1109「取り残される」）：浅井の離反の後は、味方が百十五を越える間と狭路の段では味方の新手を作らない（九十では川の砦で味方23・敵220になり崩れた。百三十では川の砦で味方140・敵30の静かな段が三百秒続いた）。
  //   測り（NORENDER・act の brain）：狭路の段で味方 218（味方の新手 195）・敵 20 で、本物の枠が埋まり狭路の朝倉の後続が一人二人ずつしか出ず、
  //   狭路の砦の三十歩内の敵が段の間ずっと 0 だった。川の砦でも味方 180・敵 11〜30 で三百秒打ち合いが無かった。退くほど味方が減り、敵が厚くなるように。
  reserveNoAlly: (rt) => !!rt.flags.betrayed && ((rt.flags.line || 0) >= 2 || (rt.flags.kgAllyN || 0) >= 115),
  // 11/14 クラウドせ：待つ備は、隊の広さ（前後左右八歩）が全部歩ける所にだけ置く。峠道の西の崖（x-48〜-36）の縁に置くと、
  //   列の端の兵が歩けない斜面に立ち、行き先があるのに動けなかった（act bot：新手が (-42,-65) で20秒止まる 108回）
  // 11/15 クラウドせ：歩ける所でも金ヶ崎の城山の裾（傾き 0.5 超）に置くと、味方の新手が崖の帯の縁へ寄り、行き先があるのに20秒動かなかった
  //   （act bot：(22,-29)・(24,-38) で11回）→ 隊の広さの全部が緩い所（傾き 0.5 まで・水の外）にだけ置く
  reserveOk: (rt, p) => [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8], [6, 6], [-6, 6], [6, -6], [-6, -6]].every(([a, c]) => rt.world.walkable?.(p.x + a, p.z + c) !== false
    && !(rt.world.slopeTan?.(p.x + a, p.z + c) > 0.5) && !rt.world.inWaterAt?.(p.x + a, p.z + c)),
  // 本人の組が崩れた時の立て直しで、殿の組（F.tono と、後から殿に加わる池田・明智）から兵を抜かない。
  //   11/10 関所：抜かれた二十八人が殿の数から消え、川の砦で段が止まるか「合流が間に合わず」で負けた
  noRegroupFrom: (rt, g) => !!rt.flags.tono?.includes(g) || g === rt.flags.ikeda || g === rt.flags.akechi,
  // 稲生の型。下知・歩数を重ねず、任務一行とピンで持ち場を示す。
  missionSingleLine: true,
  noPinWords: true,   // 11/14 K104②（司令塔が写真を見て）：行き先のピンに「一の備」「峠道の柵」の字を出さない
  goalsList: KG_COMMON_HUD ? undefined : false,   // 12/23 K104：共通の右上の札で出す（前は戦の側の #kg-goals・?kg1223=0）
  hideMissionDots: true,
  hideGuideSteps: true,
  noPlayerFoot: true,
  quietMiss: true,
  noDodgeCard: true,
  enemyTriangleSigns: true,
  // 行き先の案内中も三将の名と両軍の数を残し、行き先は矢印でなく▼にする。
  keepBattleSigns: true,
  goalSignTriangle: true,
  goalSignVia(rt, aim) { return K1756B ? viaGoal(rt, aim, kgVia) : null; },
  noGoalFoe: true, // 11/7：追手は下の台本が道に沿って備へ寄せる。共通の「近い隊を行き先へ直に寄せる」は谷の斜面で止まったので使わない。
  focusEnemySignOnly: true, // 11/7 九3：近い四人だけの共通の▼は止め、下の kgFoeSigns で見える敵全員に付ける（二重にしない）。
  nearbyAllySignLimit: 0,
  // 11/3 kaito AL：行き先の印はいつも一つだけ。この戦の今やる事は、いつも旗（持ち場・退き先）の場所なので、ついていく相手の青い印は出さない
  noLeaderFollow: true,
  // 殿は追手を押し返しても追撃しない。朝倉の寄せはこの戦の道順で動かす。
  noPursuit: true,
  missionPinCaption: '',
  missionDetail: () => '',
  missionStatus: () => '',
  bannerAllowed: (rt, title) => rt.over || !!rt.flags.ending || /重傷|討死|任務失敗/.test(title),
  // 11/4 jin（AR1・AW3・BK4）：場所と行いで言う。行き先はいつも備の旗か退き口の一つ（近くの敵へ移さない）。「▼」「印」の字は使わない
  missions: ['備の旗へ進め', '旗の前で追手を止めよ', '旗の周りで追手を止めよ', '備の旗で追手を止め、味方を逃がせ', '若狭への退き口へ急げ'],
  // 戦の途中の保存（battle_checkpoint.js・K211 kaito「途中が全部消えるのは最悪」）：笙の川へ退く（2）・川の砦（3）・狭路へ退く（4）・狭路の砦（5）の始まりから続ける。
  //   済んだ備の「当たった・持ちこたえた」（contactAt・heldLines）は保存に入らないので、続けた段より前の備の分を立てる（立てないと最後の退き口で務めが欠ける）
  resumeSteps: [
    [1, function (rt) { this.wave1(rt); }],
    [2, function (rt) { kgResumeHeld(rt, 1); rt.flags.dpA = true; this.fallBack(rt, 1); }],
    [3, function (rt) { rt.flags.in1 = true; this.wave2(rt); }],
    [4, function (rt) { kgResumeHeld(rt, 2); rt.flags.dpB = true; this.fallBack(rt, 2); }],
    [5, function (rt) { rt.flags.in2 = true; this.wave3(rt); }],
  ],
  // 続ける時の置き場：退く段は前の備の旗（行き先の砦に置くと着いただけで済む）、受ける段はその砦
  // 12/05 owner-2：退き始めた後の写しから続けると、退いた時刻だけが戻り、味方への退く下知は出ないまま期限で負けた（実機：戻って19秒で敗北）。
  //   退きをその場から始め直す（務めを果たしていたかは写しのまま）
  afterResume(rt) {
    const F = rt.flags;
    // 12/26 K564（途中から続ける・JPjoy）：深い所（deep）や殿の段の途中で閉じて続けると、印の dpOn・dpA／dpB／dpC だけが戻り段の組（F.dp）は戻らず、二度と進まなかった。
    //   この段で入る深い所の印だけ消して入り直す（前の段で済んだ印 dpA・dpB は残す＝fallBack が見る）。作り直した敵の備は下げる（本物がまた出る）。?k1226td=0 で前
    if (K1226TD && F.dpOn && !F.dp?.on) {
      F.dpOn = false;
      const w = { 1: 'A', 3: 'B', 5: 'C' }[F.step];
      if (w) delete F['dp' + w];
      if (F.step === 3) delete F.k15Shingari;   // 殿の段は深い所 B の後。B から入り直せば殿の段も始まる
      for (const g of rt.army.groups || []) if (g.cpRefill && g.team !== rt.player.u.team) for (const u of g.units.slice()) rt.army.despawn(u);
    }
    if (typeof F.fleeing !== 'number' || F.ending) return;
    if (F.exitReady) { F.prog = RETREAT_T; F.contactAt = [0, 0, 0]; F.heldLines = [true, true, true]; }
    delete F.fleeing; delete F.exitWaitStart; delete F.exitProgressAt;
    F.kgPulled = F.exitLateWarn = false;
    this.collapse(rt);
  },
  resumeAt(rt, step) { const L = LINES[{ 2: 0, 3: 1, 4: 1, 5: 2 }[step]]; return L ? { x: L.x, z: L.z } : null; },
  // 11/19 K363 iMac n-hetsugi（「直前から再開」で同じ負けを八十七回繰り返した）：三つの備の務めを果たせないまま退き始めた後は、
  //   退き口で味方を揃えても負けの決まり。直前から再開は、退き始める前の写しへ戻す（退き口の段を勝てる形からやり直せる）
  retryBeforeT(rt) { const F = rt.flags; return typeof F.fleeing === 'number' && !F.exitReady ? F.fleeing - 1 : null; },
  missionOf(rt) {
    const F = rt.flags, L = rt.G.lord || F.fleeing ? KUTSUKI : LINES[F.line || 0];
    // 守備中は、味方が打ち合う来た道の三十歩も持ち場。退却中の到着は旗で測る。
    let arrived = !rt.G.lord && !F.fleeing && F.step % 2 === 1
      ? kgInHold(L, rt.player.u.pos.x, rt.player.u.pos.z) : rt.distTo(L) < L.r;
    // 12/11 クラウド（kaito_play_1211 の19・描かずの通し 157〜163秒：持ち場の縁を跨ぐたびに札が「一の備へ進め」と「先手を止めよ」を一秒で行き来した）：
    //   守る段で一度着いたら、持ち場の縁から十二m 離れるまでは着いたまま（?k1211kg=0 で前）
    if (K1211KG && !rt.G.lord && !F.fleeing && F.step % 2 === 1) {
      const key = (F.line || 0) * 10 + F.step, p = rt.player.u.pos;
      if (arrived) F.k1211Arr = key;
      else if (F.k1211Arr === key && (Math.hypot(p.x - L.x, p.z - L.z) <= L.r + 20 || p.z < L.z && p.z >= L.z - 42 && distToPolyline(p.x, p.z, ROAD) <= 21)) arrived = true;
    }
    if (rt.G.lord || F.fleeing) return arrived ? 1 : 4;
    if (!arrived) return 0;
    if (F.step === 0 || F.step === 2 || F.step === 4) return 1;
    return 2;
  },
  missionHeading(rt) {
    const F = rt.flags, k = kanegasaki.missionOf(rt), L = LINES[F.line || 0];
    if (!F.betrayed && F.k15Kosen === 'on') return F.dp?.cur?.s.kind === 'move'
      ? '峠道の手前の柵へ進め' : F.dp?.cur?.s.kind === 'fight' ? '峠道で朝倉勢を押し返せ'
        : F.k15FenceTaken ? '峠道の柵で隊を整えよ' : '金ヶ崎の麓の一の備へ戻れ';
    if (rt.G.lord || F.fleeing) return k === 1 ? '退き口で追手に槍を向けよ' : kanegasaki.missions[4];
    // 12/11 クラウド（kaito_play_1211 の19・描かずの通し 0〜15秒）：浅井の離反の前（まだ追手はいない）に一の備へ着くと「旗の前で追手を止めよ」と出た→攻めの支度の札に（?k1211kg=0 で前）
    if (K1211KG && !F.betrayed && k !== 0) return `${L.mark}の旗の前で槍を揃えよ`;
    if (k === 0) return `${L.at}へ${F.step === 2 || F.step === 4 ? '退け' : '進め'}`;
    if (k === 1) return `${L.mark}の旗の前で追手を止めよ`;
    return L.hold;
  },
  // 総大将を補わず、この戦に既にいる朝倉の侍大将を地図と戦場で強調する。
  // 遠景の義景・長政は戦わない。倒せない本隊へ討取りの案内を向けない。
  commanderSignTarget(rt) {
    const F = rt.flags;
    if (rt.over || F.ending) return null;
    if (F.commanderAt === rt.t && (!F.commander || kgActive(F.commander) && !F.commander.invuln && !F.commander.dying && !F.commander.downed)) return F.commander;
    F.commanderAt = rt.t;
    let chosen = null, best = Infinity;
    const p = rt.player.u.pos;
    for (const g of rt.army.groups) if (g.team === 1) for (const u of g.units) {
      if (u.type !== 'busho' || !kgActive(u) || u.invuln || u.dying || u.downed) continue;
      const d = (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2;
      if (d < best) { best = d; chosen = u; }
    }
    F.commander = chosen;
    return chosen;
  },
  commanderTarget(rt) {
    const u = kanegasaki.commanderSignTarget(rt);
    return u && kanegasaki.missionOf(rt) === 3 && kgNearestFoe(rt) === u ? u : null;
  },
  namedGuideTarget(rt) { return kanegasaki.commanderSignTarget(rt); },
  missionSignTarget(rt) { return kanegasaki.missionOf(rt) === 3 ? kgNearestFoe(rt) : null; },
  missionPin(rt) {
    const F = rt.flags;
    if (rt.over || F.ending || !rt.player.u.alive) return null;
    const q = F.missionPin || (F.missionPin = { x: 0, z: 0, r: 0, hide: 0 });
    const stage = kanegasaki.missionOf(rt), enemy = stage === 3 ? kgNearestFoe(rt) : null;
    q.unit = null; q.enemy = false; q.waiting = false; q.arrived = false; q.route = false; q.label = ''; q.action = '';
    // 共通の案内は、この返り値を直接使う。別の行き先定義だけに指定すると旗の六ｍ以内で消える。
    q.hideDistance = 0;
    // 攻める段では、殿の一の備へ戻さず、いま攻めている峠道と柵を示す。
    if (!F.betrayed && F.k15Kosen === 'on') {
      const C = F.dp?.on && F.dp.cur;
      // 段の切替で次の持ち場が未設定でも、直前の柵か一の備の案内を切らさない。
      if (!C?.at) {
        q.x = F.k15FenceTaken ? LINES[0].x - 4 : LINES[0].x;
        q.z = F.k15FenceTaken ? LINES[0].z - 30 : LINES[0].z;
        q.r = q.hide = .5;
        q.label = F.k15FenceTaken ? '峠道の柵' : LINES[0].mark;
        q.action = F.k15FenceTaken ? '峠道の柵で隊を整えよ' : '金ヶ崎の麓の一の備へ戻れ';
        return q;
      }
      const moving = C.s.kind === 'move', at = C.at;
      q.x = at.x; q.z = at.z; q.r = q.hide = moving ? 7 : .5; q.route = true;
      q.label = moving ? '峠道の柵' : '峠道'; q.action = kanegasaki.missionHeading(rt);
      return q;
    }
    if (enemy) {
      if (rt.player.inRange && rt.player.rangeCueTarget === enemy) return null;
      q.x = enemy.pos.x; q.z = enemy.pos.z; q.r = q.hide = .5;
      q.unit = enemy; q.enemy = true;
      return q;
    }
    const L = rt.G.lord || F.fleeing ? KUTSUKI : LINES[F.line || 0];
    const arrived = rt.distTo(L) < L.r;
    // 最新の関所三：到着後も守る旗と退き口の案内を残す。
    // 11/4 jin（BK4）：道の途中の点へ動かさず、行き先の旗そのものに固定する
    q.x = L.x; q.z = L.z; q.r = q.hide = arrived ? L.r : .5;
    q.waiting = arrived; q.arrived = arrived; q.route = !arrived;
    q.label = L.mark || '退き口'; q.action = kanegasaki.missionHeading(rt);
    return q;
  },
  // 頭上の金の▼も missionPin と同じ旗に置き、到着後も残す。
  goalTargetOverride(rt) {
    const q = rt.over || rt.flags.ending ? null : kanegasaki.missionPin(rt);
    if (!q) return null;
    const f = fiveGoals(rt), g = f && f.now >= 0 ? rt._g5?.goals[f.now] : null;
    // 毎コマ呼ばれる行き先は戦ごとに使い回し、携帯で不要な回収を増やさない。
    const target = rt.flags.goalTarget || (rt.flags.goalTarget = { x: 0, z: 0, action: '', unit: null, label: '', boss: false });
    target.x = q.x; target.z = q.z;
    // 敵を場所として渡すと金の行き先印になり、味方もその地点へ移動してしまう。
    // 退く場所へ戻った時には、使い回す情報から前の敵を必ず外す。
    target.unit = q.unit || null; target.enemy = !!q.enemy;
    target.hideDistance = 0;
    target.action = q.action || g?.action || ''; target.label = q.enemy ? '' : q.label || g?.noun || '';
    return target;
  },
  // 11/4 jin（docs/battle_refs/kanegasaki.md）：史実の順の五つ（金ヶ崎の麓で朝倉の先手を止める → 笙の川の南へ繰り引く →
  //   橋で騎馬の追手を受ける → 狭路で後続を止め主力を退かせる → 若狭への道の退き口へ三将と退く）。行き先は備の旗に固定。敵を何人討つ・自分で討つは置かない
  goals5(rt) {
    const won = () => rt.tracker?.main === true, F = rt.flags, at = (L) => () => ({ x: L.x, z: L.z });
    if (rt.G.lord) return [{ kind: 'stage', k: 0, text: '旗本と若狭への退き口まで退く', noun: '退き口', action: '退き口へ退け', place: at(KUTSUKI), check: won }];
    // 11/5 kanegasaki_re：先手・騎馬の追手は必ず来て当たる（contactAt）。当たらずに済んだ事にしない
    const hit = (k) => F.contactAt?.[k] != null && F.heldLines?.[k] === true;
    return [
      { kind: 'stage', k: 0, text: '金ヶ崎の麓、一の備で朝倉の先手を止める', textOf: () => !F.betrayed && F.k15Kosen === 'on' ? kanegasaki.missionHeading(rt) : '金ヶ崎の麓、一の備で朝倉の先手を止める', noun: '一の備', action: '一の備で先手を止めよ', place: at(LINES[0]), check: () => (F.line || 0) >= 1 && hit(0) },
      { kind: 'stage', k: 1, text: '笙の川を渡り、南岸の砦へ退く', noun: '川の砦', action: '川の砦へ退け', place: at(LINES[1]), check: () => F.in1 === true },
      { kind: 'stage', k: 1, text: '川の砦で池田勢と朝倉の騎馬を止める', noun: '川の砦', action: '砦の柵で騎馬の追手を止めよ', place: at(LINES[1]), check: () => (F.line || 0) >= 2 && hit(1) },
      // 退却中の損害で合流に失敗しても、すでに守り切った砦の達成は残す。
      { kind: 'stage', k: 2, text: '狭路の砦で明智勢と朝倉の後続を止める', noun: '狭路の砦', action: '狭路の砦で後続を止めよ', place: at(LINES[2]), check: () => !!F.fleeing && hit(2) },
      { kind: 'stage', k: 2, text: '三将と若狭への退き口まで退く', noun: '退き口', action: '退き口へ退け', place: at(KUTSUKI), check: won },
    // 11/6：目標は時間切れで✕にしない（備ごとの長さは台本の下知で決まる）。残りの秒も出さない。
    ];
  },
  // 高画質の井楼は既存の垂直柱・交互の横木を使う。遠景も同じ輪郭にする。
  lookoutLogFrame: true,
  // 共通の見物・兵や火からの避難を使い、兵の名簿・兵数・戦功には入れない。
  civilianCrowd: { bands: KG_CIVILIAN_BANDS },
  nobiki: true, // 退く戦：退けの下知は法螺貝と退き太鼓で知らせる（battle.js の signalCue）
  // 12/01 iPhone 実機の落ち（clear32 再走・1168秒）：退き口を果たした瞬間に共通の落城（castle_fall.js）が城方の棟を燃やし火矢を射かけ、
  //   勝ちの 0.17 秒後に WebContent が切れた。金ヶ崎は城を落とす戦ではなく退く戦なので、落城の炎は立てない（大河内と同じ）
  castleFall: false,
  jinkei: KANEGASAKI_JIN,
  lethal: { soft: true, max: 2, firstAt: 320, gap: 180 },   // 長い殿戦で、少数の守り手を突然の討死と孤立の寄せで先に尽くさない。
  taisho: { a: null, b: null }, // 三将の退却はこの定義が扱う。共通の本陣増設・襲撃・即勝ちを使わない。
  // 軍勢の厚み・陣立て（docs/army_depth_howto.md）：北（−z）が木ノ芽峠と朝倉、南（+z）が若狭へ退く道。
  //   織田は殿の三将（本物の隊に結ぶ）の後ろに徳川、さらに南へ信長の本隊と荷駄が退いていく。朝倉は追手の後ろに二の手・義景の旗本。
  //   人数は諸説の中ほどの目安。置き場は遊びのための復元。
  depth: {
    // 11/18 クラウド act bot：信長の旗本（-50,172・南向き）の後ろの列が戦場の端（176）の外 (-50,178) に出た。若狭への道（x -61 あたり）を空けたまま東へ寄せ、端の内へ
    A: { name: '織田', facing: Math.PI, honjin: { x: -36, z: 160 }, mpu: 4, formation: '長蛇', terrain: 'valley', flag: 'oda', armor: 0x24221f, uma: 'kasa', openAt: 200, attrition: 0.003,
      sonae: [
        { id: 'kino', layer: 'sakite', wing: 'center', men: 1000, taisho: '木下藤吉郎', bind: (rt) => rt.flags.kino },
        { id: 'ikeda', layer: 'ichi', wing: 'left', men: 1500, taisho: '池田勝正', bind: (rt) => rt.flags.ikeda },
        { id: 'akechi', layer: 'ichi', wing: 'right', men: 500, taisho: '明智光秀', bind: (rt) => rt.flags.akechi },
        { id: 'ieyasu', layer: 'ni', wing: 'center', men: 5000, taisho: '徳川家康', flag: 'tokugawa', bind: (rt) => rt.flags.ieyasu },
        { id: 'nobunaga', layer: 'hatamoto', wing: 'center', men: 3000, taisho: '織田信長', hold: true, at: { x: -36, z: 162 } },
        { id: 'konida', layer: 'konida', wing: 'center', men: 800, hold: true, at: { x: -34, z: 140 } },
      ] },
    B: { name: '朝倉', facing: 0, honjin: { x: -8, z: -160 }, mpu: 4, formation: '魚鱗', terrain: 'mountain', flag: 'asakura', armor: 0x33291f, openAt: 200, attrition: 0.003,
      sonae: [
        { id: 'kagetake', layer: 'sakite', wing: 'center', men: 6000, taisho: '名は伝わらない', at: { x: 2, z: -112 } },
        { id: 'ni_l', layer: 'ni', wing: 'left', men: 4000, taisho: '', at: { x: -46, z: -126 } },
        { id: 'ni_r', layer: 'ni', wing: 'right', men: 4000, taisho: '', at: { x: 52, z: -118 } },
        { id: 'yoshikage', layer: 'hatamoto', wing: 'center', men: 10000, taisho: '朝倉義景', hold: true, bind: (rt) => rt.flags.yoshikage },
      ] },
    honjinView: { A: false, B: false },
  },
  wakeRoom: 200,
  noWake: true, // 寄せは下の台本で同じ遠景から出す。共通の替えで別の敵を重ねない。
  // 反撃の隙と撤退は戦の頭に任せ、性格の構え直しで突きを消さない。
  botOrders: true,
  botBrainDepth: true, // 守る段でも、この戦の道へ戻る判断を先に通す。
  latestPhaseBanner: true, // 古い寄せの知らせより、今の退く下知を先に出す。
  // 11/6 五3：発射前の矢印（rangedWarning）は出さない。鉄砲の向きは組頭の声だけ。
  spacedCombatCues: true, // 気力・間合い・連撃を離し、肩越しの敵を隠さない。
  reserveCombatCues: true, // 行き先の札も気力と間合いの字を避ける。
  readableLogEntry: true, // 携帯でも数字だけにせず「報せ○件」と示す。
  // 橋と槍列の肩越しでも、手前の布・笠・長柄だけを描く間避ける。
  nearSpearFade: true,
  hideBlockingCloseSpears: true, // 透かした味方の槍も、視線を横切る間だけ避ける。
  nearGroundSpearRadius: 4.5, // 捨てられた長柄も、視線を塞ぐ間は共通の処理で避ける。
  nearLongWeaponRadius: 4.5, // 肩越しの長柄と馬印は、既存の処理で描く間だけ避ける。
  // 11/6 kaito 九6「体が透けて欠けない」：近い味方の体・馬・笠を消す指定は外した（首の無い兵・宙の鞍に見えた）。
  nearFlagFadeRadius: 4.5,
  nearHoroRadius: 6,
  nearSceneryScreenCut: false, // 木を画面の四角で切り抜かず、既存の距離による抜きで葉や柱を避ける。
  fadeCloseStandards: true,
  // 五2・九3：名のある将（木下・池田・明智・徳川）の名は六十歩内なら常に出す。名の伝わらない「侍大将」には札を出さない。
  nameRange: 60,
  hideNameTag: (u) => /侍大将|組頭|使番/.test(u.name || ''),
  noticeLimit: 2, // 任務一枠と台詞一枠。乱戦で知らせを三枚重ねない。
  failureRetreatGuidance: true, // 任務失敗後も、残兵と退く間は札と退き口の印を残す。
  retryReason: (_rt, info) => info.failureReason || '', // 生きていても敗れる理由を、退き遅れ・合流・突破に分けて伝える。
  retryAdvice: (rt, info) => info.down ? '' : /合流|届か|集ま/.test(info.failureReason || '')
    ? rt.flags.fleeing ? '退き口の旗で、残る味方を待とう' : '次の備の旗で、退いてくる味方を待とう'
    : '備の旗で追手を止め、「退け」で次の旗へ',
  immediatePhaseTasks: true, // 守る段から退く段へ替わったら、古い下知を十秒残さない。
  immediateTaskChanges: true, // 同じ段でも旗へ着いたら「退け」を「待て」へすぐ替える。
  keepTaskLabel: true, // 目の前の敵に印が付いても、持ち場を守る下知を討取りへ替えない。
  keepGuardTaskLabel: true, // 敵の印に「近づけ」と促されて、守る旗から坂へ追い出されない。
  keepRescueTaskLabel: true, // 救う味方が近くても「守る人」に替えず、備と退く合図を残す。
  keepCombatTask: true, // 物陰の案内へ操作を移しても、持ち場の任務を空札にしない。
  keepCombatTaskHeading: true, // 討取りの操作で、しんがりの下知を上書きしない。
  keepCombatTaskDetail: true, // 斬り合う間も、備の人数と合流待ちの理由を保つ。
  keepTaskWithGuard: true, // 構える釦を押している間も、守る備と退く合図を残す。
  keepTaskWithDodge: true, // 回避先だけにならず、守る備の下知を残す。
  keepOpeningTaskLabel: true, // 指の動かし方で、一の備へ向かう下知を上書きしない。
  compactFieldGuides: true, // 追手を太い人型と大矢印で覆わず、旗への道案内と区別する。
  teamSignsOnly: true, // 通常は白い人型を重ねず、敵味方の頭上の印で示す。見やすさを強める設定は残す。
  playerFootSignOnly: true, // 自分の具足を白い人型で覆わず、小さな足元印で位置を示す。
  openingFootSignOnly: true, // 開幕の別経路でも全身の白枠を足さない。
  compactPlayerSign: true, // 自分の輪は小さくし、坂や画面下の操作を横切る時は省く。
  playerSignScale: .4,
  playerSignMinScale: .4, // 共通の下限も明示し、携帯で太い輪が足と橋板を隠さないようにする。
  compactDodgeGuide: true, // 一時の回避は小さなひし形。大きな旗竿で任務の文字を隠さない。
  dodgeGestureBelowNotices: true, // 振り向く指の説明は任務の下へ収め、空きがなければ畳む。
  compactCombatGuides: true, subtleTargetFrames: true,
  compactEnemyFrame: true, // 攻める時の囲みも四隅にする。細い印の指定だけでは六角形が残る。
  introTaskFirst: true, compactIntro: true,
  // 11/7 fixc0422 五4・十二1：味方対敵に史実の規模（数の棒と同じ『言継卿記』の三万・連合二万）。人物と城の紹介は札に出さない
  introSides: { a: '織田・徳川　三万', b: '朝倉の追手　二万' }, introPeople: [],
  introText: rt => rt.G.lord ? '金ヶ崎の城は降った。木ノ芽峠へ進む支度をしよう。' : '金ヶ崎の城は降った。木下勢と共に、峠道の朝倉勢を押し返そう。',
  // 各備の守備・合流には固有の期限がある。共通の八分で下知を消さない。
  pacingWait: rt => !!rt.flags.fleeing || !rt.G.lord && rt.flags.step >= 0,
  groundGuideRings: true, // 備の輪は地面に貼り、遠くでは消す。
  clearTravelGuide: true, // 道の矢印と輪の上へ案内札を重ねない。
  compactDestinationSign: true, // 退く道の旗と矢印で、兵の姿や橋板を覆わない。
  footFlagGuides: true, groundFlagGuides: true, // 待つ備も実旗を大枠で囲まず、根元の小旗で示す。
  compactTravelArrow: true,
  noTravelArrow: true,
  goalSignOnly: true, // 11/4 jin（AP12・AV15・BH6）：行き先は頭上の金の▼一つだけ（旗の白い印と下向きの矢印を重ねない）
  swipeArrowLength: 64, directionArrowLength: 64, guideArrowLength: 64, // 退却の別経路も足元の短い矢印に収める。
  smallTaskAreas: true, // 守る味方の足元だけを示し、大きな半円で橋や槍列を隠さない。
  smallRetreatAreas: true, taskAreaFootRing: true, // 強調する退避の輪にも既存の小さな足元印を使う。
  compactGuardGuide: true,
  guardLabel(rt) {
    const F = rt.flags, L = LINES[F.line || 0];
    if (!F.betrayed && F.k15Kosen === 'on') return kanegasaki.missionHeading(rt);
    // 最後の退きで味方を守る時も、捨てた砦へ呼び戻さない。
    if (rt.G.lord || F.fleeing) return rt.distTo(KUTSUKI) < KUTSUKI.r
      ? '退き口で追手を止めよ' : '若狭への退き口へ急げ';
    const holding = F.step % 2 === 1;
    const arrived = holding ? kgInHold(L, rt.player.u.pos.x, rt.player.u.pos.z) : rt.distTo(L) < L.r;
    return arrived ? `${L.mark}で追手を止めよ` : `${L.mark}の旗へ戻れ`;
  },
  shortRetreatGesture: true, // 指元の矢印と退避先を、画面を横切る帯で結ばない。
  retreatArrowLength: 72, // 一時退避も正式な退却も、兵を横断する長い白線にしない。
  compactRetreatSign: true, compactRetreatArea: true,
  keepRetreatReason: true, // 「ここへ」だけにせず、味方へ下がる下知を残す。
  keepRetreatGestureReason: true, // なぞる向きは補足と矢印へ任せ、退く先と待つ下知を残す。
  keepWoundRetreatReason: true, // 負傷しても、一時退避を備の旗への退却と呼び違えない。
  treatmentCrossSign: true,
  treatmentApproachLabel: '十字の印へ下がって手当て',
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    if (p.mounted) return '馬を降りて手当て';
    if (p.treatmentNext > rt.t) return '構えて身を守れ。手当ての支度中';
    if (p.treatmentReady) return p.treating ? '「手当て」を押し続けよ' : '「手当て」を三秒長押し';
    if (!cue?.valid) return '構えて、味方の後ろへ下がれ';
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius)
      return '十字の印へ下がって手当て';
    return '構えて身を守り、敵が離れたら手当て';
  },
  hideEdgeGoalDistance: true, // 札の歩数は道のりで示し、画面外の案内点への直線距離を添えない。
  retreatTaskLabel(rt, guide) {
    const F = rt.flags;
    // 手当て中は手当ての案内を保つ。正式な退却中は移動する仲間までの歩数を出さない。
    if (rt.over || F.ending || guide?.active && guide.treatment) return '';
    if (!(rt.G.lord || F.fleeing || F.step === 2 || F.step === 4)) {
      if (!guide?.active || !guide.valid) return '';
      const L = LINES[F.line || 0];
      // 退避先へ動く間も、到着後も、備の名と行いを残す。
      // 携帯横の札幅に収める。「下が／れ」と命令の末尾だけを折り返さない。
      if (!kgInHold(L, rt.player.u.pos.x, rt.player.u.pos.z)) return `${L.mark}の旗へ戻れ`;
      return Math.hypot(guide.x - rt.player.u.pos.x, guide.z - rt.player.u.pos.z) >= guide.radius
        ? `${L.mark}の退避の印へ下がれ` : `${L.mark}で追手を止めよ`;
    }
    const goal = rt.G.lord || F.fleeing ? KUTSUKI : LINES[F.line];
    const place = rt.G.lord || F.fleeing ? '退き口' : goal.mark;
    // 下知と歩数は見出しへ一度だけ。任務の失敗は下の補足へ残す。
    if (F.fleeing && !F.exitReady) return rt.distTo(goal) < goal.r
      ? '退き口で追手に槍を向けよ'
      : `退き口へ退け・あと${Math.ceil(retreatDistance(rt, goal))}m`;
    if (rt.distTo(goal) < goal.r) return `${place}で追手を止めよ`;
    return `${place}へ退け・あと${Math.ceil(retreatDistance(rt, goal))}m`;
  },
  coverGuidePlace: true, // 遮蔽の輪を備の旗と呼ばず、実際の物陰として案内する。
  // 遠い城壁や射手側の斜面で止まる射線を、足元の物陰とは呼ばない。
  // 胸・頭の両方で、三歩ほど以内に実物の遮蔽物がある候補だけ使う。
  coverHitAllowed(rt, hit, point, shooter) {
    return kgGuidePointAllowed(rt, point) && !!hit.object && (1 - hit.q) *
      Math.hypot(point.x - shooter.pos.x, point.z - shooter.pos.z) <= 2.25;
  },
  namedGuideMarkers: true,
  // 退く下知の間は近場の退避先へ逸らさず、橋を通る既存の道案内を使う。
  // 矢が落ちる範囲の警告は共通の処理が優先して残す。
  routeGuidePriority: rt => !!(rt.G.lord || rt.flags.fleeing || rt.flags.step === 2 || rt.flags.step === 4),
  // 備を守る段の一時退避を、次の旗への退却と取り違えさせない。
  retreatGuideLabel: kgRetreatLabel,
  // 11/5 kanegasaki_re（九1・BQ）：距離は「歩」でなく m（共通の既定）
  missionDangerText(rt) {
    const F = rt.flags;
    const withdrawing = rt.G.lord || F.fleeing || F.step === 2 || F.step === 4;
    const goal = rt.G.lord || F.fleeing ? KUTSUKI : LINES[F.line || 0];
    const place = rt.G.lord || F.fleeing ? '退き口' : goal.mark;
    // 危険の札は任務より優先される。その一枚にも、今の行き先と待つ理由を残す。
    if (withdrawing) {
      if (rt.distTo(goal) >= goal.r)
        return `！ 味方が危ない。${place}へ退け・あと${Math.ceil(retreatDistance(rt, goal))}m`;
      return `！ ${place}で組を待ち、追手を止めよ`;
    }
    if (!kgInHold(goal, rt.player.u.pos.x, rt.player.u.pos.z))
      return `！ ${place}の旗へ戻り、味方と槍をそろえよ`;
    return `！ ${place}で味方と追手を止めよ`;
  },
  taskDetail(rt, _title, progress) {
    const F = rt.flags;
    // 手当ての行き先と操作は見出しにある。前の合流待ちを持ち越さない。
    if (rt.hud.retreatGuide?.active && rt.hud.retreatGuide.treatment) return '';
    if (F.fleeing && !F.exitReady && !rt.hud.retreatGuide?.treatment)
      return rt.distTo(KUTSUKI) < KUTSUKI.r
        ? F.exitWaiting || '追手を止めきれなかった。残る組を退き口へ呼べ'
        : '追手を止めきれなかった。残る組と南へ';
    // 到着後に待つ組を知らせる。損害人数で合流の理由を隠さない。
    if (!rt.hud.retreatGuide?.treatment && !rt.G.lord && !F.fleeing &&
        (F.step === 2 || F.step === 4) && rt.distTo(LINES[F.line]) < LINES[F.line].r)
      return F.lineWaiting || '旗の下で組と共に追手を止めよ';
    // 自分の命だけでは殿の損害が分からない。実際に戦える同じ兵数を札へ残す。
    if (!rt.G.lord && !F.fleeing && !rt.hud.retreatGuide?.treatment && !F.breachT &&
        F.rearguardReady !== undefined && (F.collapseWarnAt !== undefined || F.dpOn && F.step % 2 === 1))
      return `${F.collapseWarnAt !== undefined ? '備が崩れそう。' : ''}槍列で構えよ。味方 ${F.rearguardReady}／${F.rearguardInitial}人`;
    if (!rt.hud.retreatGuide?.treatment && (rt.G.lord || F.fleeing || F.step === 2 || F.step === 4)) {
      const goal = rt.G.lord || F.fleeing ? KUTSUKI : LINES[F.line];
      if (rt.distTo(goal) >= goal.r) return '';
    }
    if (!F.breachT && F.collapseWarnAt === undefined && rt.hud.retreatGuide?.active && rt.hud.retreatGuide.valid && !rt.hud.retreatGuide.treatment &&
        !(rt.G.lord || F.fleeing || F.step === 2 || F.step === 4))
      return kgRetreatLabel(rt, Math.hypot(rt.hud.retreatGuide.x - rt.player.u.pos.x,
        rt.hud.retreatGuide.z - rt.player.u.pos.z) < rt.hud.retreatGuide.radius);
    return progress;
  },
  travelGuideLabel: rt => rt.G.lord || rt.flags.fleeing ? '退き道へ' : `${LINES[rt.flags.line || 0].mark}へ`,
  dodgeLabel: (_rt, direction, rain) => direction || (rain ? '矢をよける' : '敵から離れる'),
  dodgeGuideLabel: (_rt, arrived, rain) => rain
    ? arrived ? '退避の印で矢をよけよ' : '矢をよけて下がれ'
    : arrived ? '退避の印で槍を構えよ' : '敵から少し離れよ',
  // 一時の回避先を城山へ向けない。今いる場所より道や備から離れさせない。
  dodgePointAllowed: kgGuidePointAllowed,
  retreatPointAllowed: kgGuidePointAllowed,
  // 移動の下知と取り違えず、何を動かすかを示す。説明札は短く出す。
  dodgeTurnLabel: (_rt, right, touch) => touch
    ? `画面を${right ? '右' : '左'}へなぞる`
    : `手元の操作器を${right ? '右' : '左'}へ動かして振り向く`,
  // 見回しの案内だけで兵と任務を止めない。なぞらなくても寄せと退却が続く。
  pauseTurnPractice: false,
  dodgeTurnDuration: 3.5,
  largeWaymarks: false, // 任務札と足元の向きで案内し、兵の頭上へ大札を重ねない。
  edgeBehindWaymarks: true, // 振り向く札を端へ寄せ、自分と矢の警告を覆わない。
  arrivalLabel: '旗のそば',
  guideMarker(rt) {
    const F = rt.flags, withdrawing = rt.G.lord || F.fleeing || F.step === 2 || F.step === 4;
    const goal = rt.G.lord || F.fleeing ? KUTSUKI : LINES[F.line || 0];
    // 旗に着いた後は、待つ下知を任務札に残す。自分の頭上へ移動の輪を出さない。
    // 離れれば同じ備への案内に戻る。兵の合流・寄せ・終戦の判定は変えない。
    if (rt.distTo(goal) < goal.r) return null;
    return withdrawing ? 'retreatWay' : F.dpOn ? 'dp' : 'holdLine';
  },
  botEvacuating: (rt) => !!rt.flags.fleeing || rt.G.lord || rt.flags.step === 2 || rt.flags.step === 4,
  botBrainDepth: true, // 守る段でも、この戦の道・持ち場の確認を通してから段の頭へ渡す。
  waitGuardAllowed(rt) { return !this.botEvacuating(rt); }, // 退く下知の間は長押しで待たせない。
  playerTaken: 0.45,   // 11/15 owner-2：0.55 では退きの段で足軽の一撃が上限の20で入り続け、囲まれて倒れた（act bot 7本中2本・312秒と344秒）。敵の組の dmgMult は上限に掛からず効かない。// 11/10 関所：構えずに受けた刃の床（命の五割）で、act の bot が開幕の攻めで十度に五度、二〜四太刀で倒れ殿まで届かなかった。十五分の長い殿戦なので一太刀を三割弱に（稲生 0.6 と同じ考え）。
  meleeGuide(rt) { return !this.botEvacuating(rt); },
  // 11/19 クラウド（K338・act bot 80秒で倒れ）：離反の報せの前の攻めの段（城を落とした後の優勢）で、峠の後詰の侍の一太刀17が続いて倒れた。
  //   報せの前だけ一太刀の床を八割に（K360⑦ の下限）。殿の段からは今まで通り
  floorMult: (rt) => rt.flags.betrayed ? 1 : 0.8,
  softOpen: 0,   // 撤退戦の開幕を無傷の猶予にしない。
  // 敵の打ち込みの重さ（bot が楽に勝ちすぎたので締める。player.js の takeDamage）
  foeHit: 1,
  // 普通・練習では、満タンから斬り合いを二十秒続けても立てる。
  // 最初の傷は体力の８％、以後は毎秒４％まで。受けと回避の間も残す。
  meleeGrace: { rate: 0.04, burst: 0.08, interval: 3.5 },   // 11/1：刃の後2.5秒は次の刃を通さない → 11/19 同時の数の制限を外した代わりに決まりの猶予3.5秒
  // 11/18 ノ三：ここにあった playerTaken: 0.8 は上の 0.45 を上書きして傷を重くしていた（act bot が394秒で倒れた）ので消した。
  // 一の備の麓では視線を少し上げ、正面の天筒山の斜面と雑木を画面に残す（見下ろしの絵にしない）。
  frameCamera(rt, pos, look) {
    const p = rt.player.u.pos;
    if (p.z > -60 && p.z < -12 && p.x > -30 && p.x < 40) {
      // 地面から2mほどの低い肩越しへ下げる（足もとの補正は後の共通処理）。
      pos.y = Math.max(rt.world.heightAt(pos.x, pos.z) + 1.4, Math.min(pos.y, p.y + 2.0));
      const span = Math.hypot(look.x - pos.x, look.z - pos.z);
      look.y = Math.max(look.y, pos.y - span * 0.08);
    }
  },
  // 列や建物の当たりを残し、組の脇の空いた所から始める。
  spawn: { x: LINES[0].x - 11, z: LINES[0].z + 8, heading: Math.PI },
  // 12/07 クラウドろ K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）は、追撃の主力の朝倉景健を先に。
  //   総大将の義景は後方で追ってこない（docs/fujin/kanegasaki.md）ので斬り合わせず二線に立つだけ
  sayu: {
    first: /景健/,
    still: (name) => /義景/.test(name),
  },
  // 身の回りの当時の場（timeslip_field.js）。元亀元年四月二十八日は今の六月はじめ。
  // 若葉の草、湿った川岸の土。退く兵が捨てた槍・笠・旗と、追う朝倉の矢。殿の備の後ろに木下の幟、道脇に捨てた兵糧の俵。
  timeslip: {
    wet: 0.25, dust: 0.3, trample: 0.2, debris: 1.4, arrows: 0.9, reeds: 0.6,
    grass: 0x7e9e52, grassTints: [0xffffff, 0xe6eecc, 0xd0dca8], grassH: 1.05, tallGrass: 0.8,
    flagColors: [0xe6e0cc, 0x24211e, 0xb08a32],
    fights: LINES.map((l) => [l.x, l.z, l.r + 22]),
    maxSlope: 0.16,   // 城山・天筒山の斜面には泥や倒れた物を置かない（斜面に貼った踏み跡が四角い影に見えた）
    // 11/6：備の脇の置き幟（三本ずつ）は布が無く電柱に見えた。隊の旗と馬印で足りるので外した。
    sets: [
      { k: 'tawara', x: 14, z: 50, rot: 0.4, n: 5 },
      { k: 'tawara', x: -32, z: 86, rot: -0.6, n: 4 },
    ],
  },
  // 11/1 merge_1101d：共通の一太刀五割・六割（kaito 11/1 C）はそのまま、この戦だけ刃の一太刀を0.6倍に（刃の後の間は meleeGrace。bot が一太刀・続けての太刀で倒れて負けた）
  cutFloor: 0.6,
  world: {
    moveWay: kgRoadWay, fleeWay: kgFleeWay,
    noboriBand: 2, blockForm: true,   // 11/14 K292・K297（司令塔：本の見開きの「厚い塊＋家の色の旗の林」）：無名の足軽・鉄砲の二人に一人を幟に・備を厚い四角の塊に（長島・設楽原と同じ共通の手。クラウドD）
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    noHaori: true, // 本の足軽姿に合わせ、武将にも陣羽織を重ねない。
    drawTimeUnitParts: true, // 移動後の骨と具足の逆行列を描く時にそろえ、顔や槍だけを宙へ残さない。
    movingHiddenBones: true, // 画面外を歩いた兵も、根元が動いた時だけ骨を今の位置へそろえる。
    fullTipMatrices: true, // 遠い兵の頭・手首・指も体と一緒に移し、部品を古い場所へ取り残さない。
    blockedHint: () => '槍列の横へ回れ。退く時は南へ続く道を通れ',
    seed: 1570,
    southSun: false,   // 11/19 K365：南の日（既定）の外。前の日のまま
    // 天筒山の東端と主郭の北の切岸まで、城と同じ地面で支える。
    // 既定の半幅180では山頂（東約185）と主郭北端（北約198）が範囲外になる。
    // 格子の数は増やさず、城の外縁十八歩も含めて細かな地面へ収める。
    groundHalf: 224,
    moveLim: KG_MOVE_LIM,   // 12/09 クラウドか K834：広げる時は動ける端を地面の端の六歩内（218）へ。東の中池見の低地と南の野へ出られる（kanegasaki/wide.js）
    wind: [0.3, 0.95],   // 北の峠から吹き下ろす風（朝倉の側から）
    time: 'day', // 当日の天気と時刻は未詳。雨上がりを史実として補わず、昼の景色を復元。
    keepTerrainGrid: true, // 携帯でも足場と同じ格子で描く。山道の肩で兵や落ちた荷を浮かせない。
    terrainTriangles: true, // 同じ格子の中も、描く三角形と同じ高さで兵と視点を支える。
    terrainContactView: true, // 視点を直接替えた時も、手前の面全体を斜面の上へ戻してから地面の面を選ぶ。
    climbTan: 0.55, // 麓の足場選びと同じ勾配。道を外れた追い合いで山腹へ登らせない。
    looseHorseClimbTan: 0.55, // 空馬も同じ麓を通り、急な城山へ逃げ上がらない。
    followColumnRoad: true, // 退く後列も道の折れをたどり、橋岸や谷の内側へ直進しない。
    bareFallenHats: true, slopeLitter: true, // 落ちた笠の首布を除き、武具を坂の傾きへ合わせる。
    groundedFalls: true, settleSideFalls: true, // 横倒しの肩と胴を接地させ、槍を体に沿わせる。
    groundMistScale: 0.35, // 川岸の足場が見える薄さにする。
    battleViewDistance: 120,   // 11/18 owner-2：携帯の霧90m・影二コマは実機で悪くなった（owner-4 測り）ので戻した
    smokeFogFloor: 180, // 硝煙の粒を残し、橋と川南の味方を白い幕で隠さない。
    young: true,     // 四月の越前：若葉の草
    variedInfantry: true, // 名のない貸し具足だけ、既存の使い込みと仕立ての差を使う。
    variedMarch: true, strideLimit: 1.1, livingSpearHedge: true,
    infantryWeight: true, contactDust: true,
    patchyGround: true, erodedSlopes: true,
    // 10/31：共通の低木（葉の房）と草むらを、前の下草と灌木の場所（荷車の脇・持ち場の肩越しの手前・疋田の道の上下の斜面）へ寄せる。
    undergrowthBands: [{ x: -20, z: -46, w: 7, d: 7 }, { x: -14, z: -30, w: 5, d: 6 }, { x: 24, z: -60, w: 5, d: 5 }, { x: -11, z: -57, w: 6, d: 6 },
      { x: 12, z: -31, w: 7, d: 5 }, { x: 24, z: -30, w: 5, d: 5 }, { x: 22, z: -40, w: 8, d: 6 }, { x: 12, z: -46, w: 7, d: 3 }],
    // 10/30 ground_photo：地面の大半（25秒の画面の地面の63%）は土の絵。黄緑の一色に見えたので、土の絵を森の落ち葉の土の写真（Poly Haven forest_leaves_02・CC0）に替える。
    groundPhoto: { dirt: 'kanegasaki', mudFromSoil: true },   // 川岸の泥も同じ写真を暗く濡らして使う（絵の数は前と同じ）
    stableSlopeGrain: true, // 道脇の法線が回っても、雨溝の模様を細い縞へ引き延ばさない。
    softEarthCrust: true, // 土塊の陰を塊の縁に限り、裸地を升目の板に見せない。
    sparseEarthCrust: true, // 乾いた道の土塊を間引き、同じ穴が一面に並ぶ見え方を抑える。
    subtleMudRelief: true, // 川南の乾いた道へ同じ穴を並べず、踏まれた泥だけに薄く残す。
    groundCover(x, z) {
      // 備の足元は踏み荒らした地肌、脇は草むら。同じ分布を地面と草株へ渡す。
      let cover = 1;
      for (const line of LINES) {
        const d = Math.hypot(x - line.x, z - line.z);
        cover = Math.min(cover, 0.2 + Math.min(0.8, d / line.r * 0.8));
      }
      return cover;
    },
    allyCloth: [0x3a3024, 0x33302a, 0x38372f, 0x3a2e24, 0x383d3c, 0x2e2a26],
    grassSlopeMax: 0.55, // 切岸へ草の房を横向きに浮かせない。
    muddy: 0.25,
    water: { x: -820, x2: -120, level: -2.2 },
    puddles: (x, z) => (kgBay(x, z) > 0.3 ? 1 : 0), // 岬の北の海の底に草を生やさない（見た目だけ）。
    noArrowRain: true, // 少人数の弓組は通常の矢で射る。大量の追加矢と自動の見上げで足場を隠さない。
    // 11/6 九4：明智の鉄砲が味方の背に当たっていた（射線に入った味方へも当てる指定）。外した。
    waterSlow: true,   // 笙の川を渡る間は遅い（terrain_tags.js の water。10/2）
    paths: [RETREAT_ROAD, HIKIDA_ROAD, ...KG_PATHS, ...KG_PEOPLE_PATHS],
    height,
    tint(x, z, h, c) {
      // 浜の砂
      if (x < -120 && h < 7) { const k = Math.min(1, (-120 - x) / 14); c.lerp({ r: 0.62, g: 0.58, b: 0.48 }, k * 0.8); }
      // 岬の北の磯：汀の砂と濡れた岩。
      if (h < 3 && kgBay(x, z + 6) > 0) c.lerp({ r: 0.5, g: 0.47, b: 0.4 }, Math.min(1, kgBay(x, z + 6) * 1.5) * 0.75);
      // 山の緑は濃く
      const mix = Math.sin(x * 0.34 + z * 0.21) * Math.cos(z * 0.29 - x * 0.12);
      c.lerp(mix > 0 ? { r:0.30, g:0.38, b:0.20 } : { r:0.40, g:0.33, b:0.23 }, Math.abs(mix) * 0.5);
      if (h > 7) c.setRGB(c.r * 0.94, c.g * 0.98, c.b * 0.92);
      // 10/30 vis_f：野を黄緑の一色にしない。十五〜三十歩の斑で、踏まれて乾いた土・湿った濃い草・枯れ草を分ける（頂点の色だけ）。
      {
        const big = Math.sin(x * 0.19 + Math.sin(z * 0.13) * 1.7) * Math.cos(z * 0.16 - x * 0.07);
        const mid = Math.sin(x * 0.43 - z * 0.29 + Math.cos(x * 0.21) * 1.3);
        const dry = Math.max(0, Math.min(1, (big - 0.25) / 0.45)) * (0.55 + 0.25 * mid);
        const damp = Math.max(0, Math.min(1, (-big - 0.3) / 0.4));
        c.lerp({ r: 0.44, g: 0.36, b: 0.25 }, Math.min(1, dry * 1.1));
        c.lerp({ r: 0.19, g: 0.29, b: 0.14 }, damp * 0.7);
      }
      // 川岸は草地と同じ明るさにせず、濡れた泥と乾いた砂礫を不揃いに分ける。
      const bankD = Math.abs(distToPolyline(x, z, SHO) - 4.5);
      const bank = Math.max(0, 1 - bankD / 3.6);
      if (bank > 0) {
        const wet = 0.5 + 0.5 * Math.sin(x * 0.7 + z * 0.4);
        c.r += (0.33 - wet * 0.1 - c.r) * bank;
        c.g += (0.30 - wet * 0.09 - c.g) * bank;
        c.b += (0.23 - wet * 0.05 - c.b) * bank;
      }
      // 麓の切り通しを一面の草で覆わず、急な肩へ土の露出を混ぜる。
      // 地面を作る時の頂点色だけ。道の高さ・兵の足場・城の形は変えない。
      if (h > 4 && x > -115 && x < 140 && z > -115 && z < 170) {
        const slope = Math.hypot(height(x + 1, z) - height(x - 1, z),
          height(x, z + 1) - height(x, z - 1)) / 2;
        const steep = Math.max(0, Math.min(1, (slope - 0.45) / 0.65));
        const patch = 0.55 + 0.25 * Math.sin(x * 0.13 + z * 0.08) * Math.cos(z * 0.17);
        const soil = steep * patch;
        c.r += (0.39 - c.r) * soil;
        c.g += (0.33 - c.g) * soil;
        c.b += (0.24 - c.b) * soil;
      }
    },
    // 狭路と最後の退き道も、肩越しの視点が枝葉へ入り込まない幅を空ける。
    // 山腹の林は残し、設営時に木を置く範囲だけを絞る。
    // 麓の低い所だけ空け、城山の斜面（高さ6より上）には若葉の林を残す（山肌が坊主に見えた。10/28）
    // 持ち場の左手前の若葉のナラ・クヌギ（最初の画面の手前に木の幹と葉を入れる。10/28 点付け）だけは空けない。
    clear: (x, z) => kgBay(x, z) > 0.3 || !KG_FRONT_TREES.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 2.6) && (Math.abs(x) < 70 && z > -90 && z < 80 && (z > -40 || height(x, z) < 6)) ||
      (z >= 80 && distToPolyline(x, z, RETREAT_ROAD) < 20) || Math.hypot(x - 24, z + 150) < 22,
    clearGroves: true, // 指定した林の木も、退き道と川岸を空ける。
    nearTreeFadeRadius: 5.5, // 振り返る視点の直前へ入る幹を早めに透かす。
    slopeForest: 0.55, cliffRock: 0.3,
    groundedSlopeRocks: true,
    slopeRockFaces: true, rockDrawGround: true, // 岩の厚みを坂の外へ向け、描く地面へ下縁を埋める。
    rockBuriedRim: true, // 下端だけでなく腹の縁を据え、斜面から離れた黒い塊に見せない。
    rockSlopeContact: true, // 回転後に斜面へ向く腹と縁を土へ埋める。設営時だけ調べる。
    curvedRockTufts: true, litRockTufts: true, // 根草を黒い針の群れにせず、曲がった短い葉で示す。
    rockBands: [{ x: -69, z: 92, w: 12, d: 17 }, { x: 26, z: 110, w: 9, d: 19 },
      { x: 30, z: -63, w: 9, d: 16 }],
    fieldStage: 'seedling',   // 元亀元年四月末は今の六月はじめ。越前の田は植えたばかりの苗と水（田植えの時期は推定。10/28）
    paddy(x, z) {
      // 中池見湿地：田の升目でなく、不揃いに水をたたえた湿地（天筒山の東南、天然の防御線）
      const dw = Math.hypot(x - NAKAIKEMI.x, z - NAKAIKEMI.z);
      if (dw < NAKAIKEMI.r) {
        const n = Math.sin(x * 0.17 + z * 0.13) * 0.5 + Math.sin(x * 0.31 - z * 0.22 + 1.7) * 0.3;
        return Math.max(0, Math.min(1, (NAKAIKEMI.r - dw) / NAKAIKEMI.r * 1.4 + n * 0.3 - 0.2));
      }
      // K738：箱・道・升目の安い外しを先に見て、重い地形の height は田の候補の所だけで読む（同じ答え・兵の歩ける所から一コマ何百回）
      if (x < -60 || x > 80 || z < -30 || z > 70 || Math.abs(z - 20) < 12) return 0;
      if (Math.abs(x - 6) < 7) return 0;
      if ((Math.floor(x / 14) + Math.floor(z / 12)) % 3 === 1) return 0;
      if (height(x, z) > 3) return 0;
      const ex = Math.min(((x % 14) + 14) % 14, 14 - ((x % 14) + 14) % 14), ez = Math.min(((z % 12) + 12) % 12, 12 - ((z % 12) + 12) % 12);
      return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.8) / 0.6)) * 0.7;
    },
    // 橋の下と、西から寄せる隊の浅瀬。兵の歩みも、この通れる筋へ回す。
    streams: [{ pts: SHO, w: 4.5, depth: 1.2, fords: [{ x: 8, w: 5.7 }, { x: -50, w: 10 }] }],
    trees: 460,
    // 登城道のつづら折りの間にも若葉の林を残す（道の際6歩を空けると、城山の正面の斜面が坊主になった。10/29）
    treePadMul: 0.6,
    // 11/8 八1・四1：退き口の杉が十字に挿した板の木に見えた。散らす木は松と広葉樹を主にし、杉は麓の一の備の林（groves）だけに
    treeMix: { sugi: 0, matsu: 0.85 },
    noLogs: true, // 11/7 fixc0422 八1：狭路の急な坂に寝かせた倒木が、宙へ突き出た丸太に見えた（critic「丸太が宙に浮いて刺さっている」）
    overcastFillScale: 1.5, dayBounce: 1.25, // 杉の間の白い空の柔らかい光：日陰を持ち上げ、影を薄くする
    branchFoliage: true, foldedNeedleCards: true, unevenCrowns: true, nearCedarBranches: true,
    tufts: 4200,
    tuftTint: 0x9c9a7e, // 下草は枯れ笹の灰緑（手本の土手）。鮮やかな若草の黄緑を沈める。
    // 11/7 fixc0422 八1：退き口の脇の杉は近くで板を十字に挿した木に見えた（critic）。退き口の二十四歩の内は木を減らし、開けた峠口にする
    treeDensity: (x, z) => (Math.hypot(x - NAKAIKEMI.x, z - NAKAIKEMI.z) < NAKAIKEMI.r + 6 ? 0.08 : Math.hypot(x - KUTSUKI.x, z - KUTSUKI.z) < 24 ? 0.03 : Math.abs(x) < 60 && z > -90 && z < 90 && (z > -40 || height(x, z) < 6) ? 0.2 :
      0.55 + 0.45 * Math.sin(x * 0.055 + z * 0.028) * Math.sin(z * 0.073 - x * 0.021)),
    // 城山の南の斜面の若葉の雑木（麓から山と城を見上げた時に坊主山にしない。10/28）
    // K358（写真）：峠道の斬り合い（kosen の柵 (4,-64)・東の衝突 (26,-70)）の上に林 (28,-78) があり、本人が幹に当たってカメラが葉の中に入った。林を斬り合いの外 (36,-92) へ
    groves: [{ x: -34, z: -76, r: 12, n: 16 }, { x: 36, z: -92, r: 10, n: 16 }, { x: -4, z: -96, r: 14, n: 18 }, { x: -48, z: -108, r: 12, n: 14 }, { x: 40, z: -112, r: 12, n: 14 }, { x: -40, z: -20, r: 12, n: 18 }, { x: 50, z: 50, r: 12, n: 16 }, { x: -50, z: 70, r: 10, n: 14 }, { x: -52, z: 98, r: 10, n: 22 }, { x: 10, z: 112, r: 10, n: 20 },
      // 一の備の左右の若葉の雑木（持ち場の手前と脇に見える。槍の組の場は空ける）
      { x: -20, z: -46, r: 6, n: 7, kind: 'sugi' }, { x: -16, z: -27, r: 3, n: 3, kind: 'sugi' }, { x: 24, z: -60, r: 5, n: 6, kind: 'sugi' },
      // 持ち場の正面：手前の若葉のナラ・クヌギと、天筒山の麓の斜面の雑木（最初の画面に山を坊主にしない。10/28）
      // 登城道のつづら折り（6歩の空き）を避け、斜面の左右の端へ寄せる。
      { x: -9, z: -31, r: 1.5, n: 2, kind: 'sugi' }, { x: -9, z: -42, r: 1.5, n: 2, kind: 'sugi' },
      // 手本の写真（杉林の山道）に倣い、25秒の肩越しの正面は真っ直ぐな杉の幹を密に並べる（若葉の雑木の丸い塊に見えた。10/29）
      ...KG_FRONT_TREES0.map(([x, z]) => ({ x, z, r: 1.6, n: 2, kind: 'sugi' })),
      ...KG_VIEW_TREES.map(([x, z]) => ({ x, z, r: 1.6, n: 3, kind: 'sugi' })),
      { x: -50, z: -64, r: 8, n: 11, kind: 'sugi' }, { x: -48, z: -84, r: 8, n: 10 }, { x: 50, z: -70, r: 8, n: 10, kind: 'sugi' },
      // 25秒の肩越しの正面（東の斜面）の柵の上の雑木と杉（10/28 点付け）
      { x: 44, z: -54, r: 7, n: 9, kind: 'sugi' }, { x: 58, z: -48, r: 7, n: 8, kind: 'sugi' },
      // 25秒の肩越しの正面（北の城山）の麓：つづら折りの間の若葉の雑木（10/29）。手本の写真の、木に覆われた山肌へ寄せる。
      { x: -22, z: -56, r: 6, n: 7, kind: 'sugi' }, { x: -6, z: -64, r: 6, n: 6, kind: 'sugi' }, { x: 16, z: -66, r: 6, n: 6, kind: 'sugi' }, { x: -30, z: -66, r: 6, n: 6 },
       // 11/15 クラウドせ K294：海（北と北西の汀）から見上げた城山の斜面が木の一本も無い土の台形だった（reports/k294/kg_shore_40.jpg）。
       //   金ヶ崎山は今も海から崖の上まで雑木と松に覆われる（敦賀港からの眺め）。海に向く北・北西・西の斜面に松と雑木の林を置く。曲輪の上と海は ok() が外す
       { x: 20, z: -150, r: 10, n: 14 }, { x: 16, z: -172, r: 10, n: 14 }, { x: 28, z: -190, r: 10, n: 14 }, { x: 50, z: -196, r: 10, n: 14 }, { x: 74, z: -192, r: 10, n: 12 },
       { x: 6, z: -132, r: 10, n: 12 }, { x: -2, z: -158, r: 10, n: 12 }, { x: 4, z: -184, r: 9, n: 10 }, { x: 96, z: -186, r: 9, n: 10 },
       { x: 10, z: -150, r: 12, n: 24 }, { x: 8, z: -168, r: 12, n: 24 }, { x: 36, z: -200, r: 10, n: 18 }, { x: 62, z: -202, r: 10, n: 18 }],
    // 崩れた追手は北の峠道か東の寄せ口へ。東の兵を海まで走らせない。
    fleeOut: (x, z, team) => team === 1 && (z < -130 || (x > 90 && z > -40 && z < 4)),
  },

  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    {
      const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor;
      P.takeDamage = function (a, s) {
        const missile = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow';
        // 命を減らす前に軽減する。返り値だけを変えても傷と気力には反映されない。
        return td.call(this, s && !s.isStruct && !missile ? a * k : a, s);
      };
    }
    const W = rt.world;
    const F = rt.flags;
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの若葉・捨てた槍と笠・矢（def.timeslip）
    yield 1; yield* kgFootGateK(rt);
    // しんがりは組で追手を止める。退く途中に周囲の兵を一騎打ちの見届けへ止めない。
    yield 1; rt.army.hooks.canDuel = () => false;
    // この戦専用の地面材質だけを保つ。近い崖を網目で抜かず、視点を上へ逃がす。
    W.terrain.material.userData.camNearSolid = true;
    F.flagMats = new WeakMap(); F.flagMatList = [];
    F.clothMats = new WeakMap(); F.clothTime = { value: 0 };
    F.clothWind = { value: WIND_STATE.gust }; F.clothMotion = { value: S.reduceMotion ? 0 : 1 };
    F.sceneryResources = [];
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield 1; const restoreView = retreatView(rt);
    const dispose = rt.dispose.bind(rt);
    rt.dispose = () => {
      if (rt.disposed) return;
      // 共通の片付けは画面・兵・視点への参照を消す。専用の包みを先に戻す。
      restoreView(); F.restoreNotices(); dispose();
      for (const resource of F.sceneryResources) resource.dispose(); F.sceneryResources.length = 0;
      for (const m of F.flagMatList) m.dispose();
      F.flagMatList.length = 0;
    };
    retreatNotices(rt);
    retreatCouriers(rt);
    yield 1; retreatGroundDetail(rt);
    yield 1; kgForts(rt);
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完。表には出さない）
    yield 1; F.hist = { retreat: 'HIST_A', asaiBetrayal: 'HIST_B', kutsukiRoute: 'HIST_A', rearguard: 'HIST_A', castleSite: 'HIST_B', bridge: 'GAME_C', baggage: 'GAME_C', confusion: 'GAME_C' };
    rt._rfN = 3; // この撤退戦では共通の自動援兵を使わない。
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    F.pursuers = []; F.pursuersAt = 0; F.nextPursuerAt = 0;
    F.step = 0; F.ek = 0; F.ak = 0; F.line = 0;
    F.retreatWay = { x: 0, z: 0 };
    yield 1; rt.marker('retreatWay', () => {
      if (F.ending || !rt.player.u.alive || !(rt.G.lord || F.fleeing || F.step === 2 || F.step === 4)) return null;
      // 11/4 jin（BK4）：道しるべを道に沿って動かさず、行き先（次の備・退き口）に固定する
      const goal = rt.G.lord || F.fleeing ? KUTSUKI : LINES[F.line];
      const q = F.wayPin || (F.wayPin = { x: 0, z: 0 });
      q.x = goal.x; q.z = goal.z;
      return q;
    }, () => {
      const goal = rt.G.lord || F.fleeing ? KUTSUKI : LINES[F.line];
      return rt.distTo(goal) < goal.r ? rt.G.lord || F.fleeing ? '退き口' : goal.mark
        : rt.G.lord || F.fleeing ? '若狭への道の退き口' : goal.at;
    }, { guideAlways: true, groundGuide: true,
      routeDistance: () => retreatDistance(rt, rt.G.lord || F.fleeing ? KUTSUKI : LINES[F.line]) });
    F.lineMerit = [0, 0, 0]; F.meritDone = [false, false, false];
    F.enemyVoice = [false, false, false];
    // 11/7 fixc0422 九6・四4：一の備の空馬は外した。足軽が乗ると体が消え、鞍と鐙だけが走って見えた（critic の一つ目）。
    //   殿の足軽は徒歩で退く（馬上は名のある将だけ）。騎乗の体の消えは共通（real_common）。
    const L = LINES[0];
    // 『戦国の軍隊』鉄砲の項：金ヶ崎の殿は御弓衆・鉄砲衆の抽出。人数を増やさず弓を戻す。
    // ---- 殿：木下藤吉郎の手（自分の持ち場）、池田勝正の手、明智光秀の鉄砲 ----
    yield 1; F.kino = yield* allyGroupK(rt, { fixed: true, fullStrength: true, faction: 'oda', name: '木下藤吉郎の手', anchor: { x: L.x - 3, z: L.z - 4 }, facing: Math.PI, width: 22, aggro: 8, noRout: true, formation: 'yari' },
      dress([{ type: 'busho', n: 1, o: { horse: true, name: '木下藤吉郎', invuln: true, hat: 'kabuto_m', haori: 0x6a4a1c } }, { type: 'ashigaru', n: 12 }, { type: 'bow', n: 2 }, { type: 'gun', n: 1 }], ODA));
    yield 1; F.kinoU = F.kino.units[0];
    // 11/5 kanegasaki_re（BQ）：始めの殿は木下の手と木下の鉄砲組だけ。池田勝正・明智光秀・徳川家康は後から南の道を駆け付ける（kgReinforce）
    yield 1; F.gunsEast = yield* allyGroupK(rt, { fixed: true, fullStrength: true, faction: 'oda', name: '木下の鉄砲組', anchor: { x: L.x + 14, z: L.z + 6 }, facing: Math.PI, width: 5, formation: 'line', aggro: 22, noRout: true }, dress([{ type: 'gun', n: 5 }, { type: 'bow', n: 2 }, { type: 'ashigaru', n: 2 }], ODA));
    F.ikeda = null; F.akechi = null; F.ikedaU = null; F.akeU = null; F.reinf = []; F.reWait = null;
    F.tono = [F.kino, F.gunsEast];
    // 使番は開幕から同じ一人。手傷も討死も通常の判定で扱う。
    yield 1; F.runner = yield* allyGroupK(rt, { fixed: true, fullStrength: true, faction: 'oda', name: '殿の使番',
      anchor: { x: L.x + 3, z: L.z + 18 }, facing: Math.PI, formation: 'column',
      aggro: 0, seekRange: 0, noAI: true, noRout: true }, dress([{ type: 'samurai', n: 1 }], ODA));
    F.runner.isRunner = true; F.runner.speed = 4.5;
    F.runnerNews = null;
    if (K1756B && !rt.G.lord) {
      yield 1; F.nobuH = yield* allyGroupK(rt, { fixed: true, fullStrength: true, faction: 'oda', name: '信長の旗本', anchor: { ...NOBU_FROM }, facing: Math.PI, width: 3, aggro: 0, seekRange: 0, noAI: true, noRout: true, order: 'hold', formation: 'column', dmgMult: 0, defMult: 3 },
        dress([{ type: 'busho', n: 1, o: { name: '織田信長', invuln: true, horse: true } }, { type: 'samurai', n: 2, o: { invuln: true } }], ODA));
      F.nobuH.k1756Nobu = true;
      for (const u of F.nobuH.units) { u.keepReal = true; u.noTarget = true; }   // 敵に狙わせない（的になると本人の受ける傷が変わる）
    }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    for (const u of [F.kinoU]) { yield 1; u.allyOk = true; u.pos.z += 7; u.pos.y = W.heightAt(u.pos.x, u.pos.z); u.mesh.position.copy(u.pos); }
    // 殿は選り抜きの組。退く間に討ち減らされて次の備がそろわない事が続いたので、受ける傷を少し軽くする（斬り合いの数は変えない）。
    // 11/10 関所：1.6 では川の砦の段で殿の組が二割五分を割って「崩れ」になり、act の bot が浅井の段へ一度も届かなかった。
    //   指示書（kanegasaki_spec_1109）は味方の減りを見た目で見せる作り。AI の組の溶けで任務を落とさないよう 3 に。
    for (const g of F.tono) { g.defMult = 3; g.dmgMult = 1; }
    const n = RANKS[rt.G.rank].squad;
    if (n && !rt.G.lord) rt.makeSquad({ x: L.x + 4, z: L.z + 8 }, Math.PI, [{ kind: 'spear', n }]);

    // ---- 陣と旗：金ヶ崎城と天筒山に織田の旗、麓に陣幕 ----
    yield 1; for (const [x, z, k] of [[CASTLE.x - 4, CASTLE.z + 6, 'oda'], [CASTLE.x + 4, CASTLE.z + 4, 'eiraku'], [TEZUTSU.x, TEZUTSU.z + 8, 'oda'], [L.x - 6, L.z + 10, 'oda'], [L.x + 8, L.z + 10, 'oda'], [L.x + 22, L.z + 12, 'oda']]) rt.scene.add(retreatNobori(rt, W, x, z, k, 6));
    // 占領済みの土の城。曲輪の全周と木戸・登れる物見を共通部品でまとめる。
    yield 1; const C = F.castleC = yield* buildCastlePlanK(rt, kgCastlePlan(), { baseHeight:relief, edgeW:KG_CASTLE_EDGE, life:false, perch:false, buildSeat:false, buildGates:true, buildTowers:true, team:0 });
    yield 1; for (const wall of C.walls) { wall.noTarget=true; wall.fireProof=true; }
    // 岬の北と北西の敦賀湾。西の海と同じ高さの水面を一枚、沖へ広げる（陸の下は地面が隠す）。
    const bayMat = rippleWater(liteMat({ map: W.waterTex, color: 0x7e8c88, roughness: 0.22, metalness: 0, transparent: true, opacity: 0.78, depthWrite: false, envMapIntensity: 0.8 }), 0, -1, 3.5, W.hemi?.color, false, null, null, false, true);
    const bay = new THREE.Mesh(new THREE.PlaneGeometry(450, 560).rotateX(-Math.PI / 2), bayMat);
    yield 1; bay.position.set(105, -2.2, -440); bay.receiveShadow = true; rt.scene.add(bay);
    for (const gate of Object.values(C.gateObjs)) { yield 1; gate.open(); gate.struct.solidR=0; gate.struct.passable=true; gate.struct.opened=true; gate.struct.noTarget=true; gate.struct.fireProof=true; }
    // 『土の城指南』適用9・10：根拠のない入口の石垣二枚を、木戸脇の逆茂木二束へ置換。
    // 読み込み時だけ作り、既存の一束と同じ描画枠にまとめる。
    const rim=makeKitBatch();
    for (const [x,z,rot] of KG_SAKAMOGI) sakamogi(W,x,z,rot,3,rim);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    yield* finalizeKitBatchK(rt,rim);
    // 配置・用途は推定。板葺き。入れる建物は共通の戸口・床・和の部屋を使う。
    // 高画質の番所は既存の切妻板葺き・連子窓を使う。大きな入母屋と明かり障子は補わない。
    const house=(x,z,w,d,name,kind) => goten(rt,x,z,{w,d,name,kind,profile:'kanegasaki',tile:false,naka:true,door:1,doorX:0,team:0,noTarget:true,earth:0x998365,fieldFort:true,weatheredBoards:true,boardRoofColors:KG_ROOF_COLORS});
    yield 1; house(CASTLE.x+3,CASTLE.z-4,6,4,'主郭の詰所','goten');
    house(KAZ2.x+7,-150,4,3,'焼米出土地の番所','bansho');
    house(TEZUTSU.x,TEZUTSU.z-4,5,3,'天筒山の長屋','nagaya');
    const homes = makeSimpleBatch();
    const sacks = [];
    let sackMaterial;
    const sackNormal = new THREE.Vector3(), sackUp = new THREE.Vector3(0, 1, 0);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const sackTilt = new THREE.Quaternion(), sackPoint = new THREE.Vector3(), sackShade = [];
    const addSacks = (x, z, r, n) => {
      const mesh = tawara(W, x, z, r, n);
      // 原点だけを地面へ置くと、脇へずれた俵が坂の上に浮く。
      // 設営時に傾きと輪郭を調べ、縄も含めて土へ据えてから一束へまとめる。
      sackNormal.set(W.heightAt(x - 0.5, z) - W.heightAt(x + 0.5, z), 1,
        W.heightAt(x, z - 0.5) - W.heightAt(x, z + 0.5)).normalize();
      mesh.quaternion.premultiply(sackTilt.setFromUnitVectors(sackUp, sackNormal));
      mesh.updateMatrix();
      const positions = mesh.geometry.attributes.position;
      let gap = Infinity;
      // 描く地面で測る（歩く地面とずれて、荷車の脇の俵が 0.3m 宙に見えた。10/29）。腹を 5cm 土へ沈め、足もとに陰を置く。
      for (let i = 0; i < positions.count; i++) {
        sackPoint.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrix);
        const gy = drawGroundAt(W, sackPoint.x, sackPoint.z);
        gap = Math.min(gap, sackPoint.y - (Number.isFinite(gy) ? gy : W.heightAt(sackPoint.x, sackPoint.z)));
      }
      mesh.position.y -= gap + 0.05; mesh.updateMatrix(); sackShade.push([x, z, 1.1, 1.1, 0.45]);
      sacks.push(mesh.geometry.applyMatrix4(mesh.matrix)); sackMaterial = mesh.material;
    };
    // 木造・切妻板葺きの兵糧小屋も床と戸口をつなぐ。荷は壁際へ寄せる。
    yield 1; house(KAZ2.x-5,-150,4,3,'焼米出土地の兵糧小屋','kura');
    if (true) {
      // 小さな板葺き屋敷を段ごとにまとめ、土橋と木戸の正面を空ける。
      // 朝倉の城を占領した後の備えなので、旗は織田木瓜。近代の天守を置かない。
      // 主郭の長屋だけ長手に板戸を並べる。戸の面を南の既存の庇へ向け、妻の物置口も残す。
      for (const [x,z,w,d,r,nagayaDoors=false] of [[76,-179,5,3,.08],[90,-185,4,3,0],
        [75,-96,5,3,.12],[92,-94,6,3,0],[CASTLE.x+6,CASTLE.z+19,3,7,-Math.PI/2,true]]) {
        // 屋根全体の色替えに加え、既存の頂点色で雨染みと差し替え板の明暗を出す。
        yield 1; hut(W,x,z,w,d,r,{ita:true,boardRoof:true,boardGables:true,boardRoofColors:KG_ROOF_COLORS,weatheredBoards:true,groundedHome:true,nagayaDoors,minka:false,h:2.3,wall:0x74624c,batch:homes});
      }
      // 背面だけの柵を屋敷の庭へ回す。南面の二歩の口と、中央の尾根道は空ける。
      // 北の屋敷は門柱の代わりとなる幟の西側に庭口を寄せる。
      for (const seg of [[72,-183,80,-183],[72,-183,72,-175],[80,-183,80,-175],
        [72,-175,73,-175],[75,-175,80,-175],
        [72,-99,79,-99],[72,-99,72,-92],[79,-99,79,-92],[72,-92,73,-92],[75,-92,79,-92],
        [88,-98,96,-98],[88,-98,88,-90],[96,-98,96,-90],[88,-90,91,-90],[93,-90,96,-90]]) {
        // 屋敷の庭は細杭二段の横桟。外周の防柵より低く透けさせる。
        yield 1; palisade(W,seg,{h:1.5,lightFence:true,mound:false,noBrace:true,solid:true,batch:homes});
      }
      retreatLonghouseEave(rt,CASTLE.x+6,CASTLE.z+19);
      monomi(rt,92,-173,{team:0,mon:'oda',logFrame:true,boarded:false,name:'尾根の井楼'});
      // 各段の屋敷脇と曲輪の肩に間をあけて立てる。木戸・梯子・庭の道筋は空ける。
      // 元亀元年の占領後なので織田木瓜を使い、後世の家紋を補わない。
      for (const [x,z,h] of [[74,-172,4.8],[94,-187,4.2],[91,-144,4.8],
        [75,-147,4.1],[94,-103,4.8],[74,-91,4.2],
        [CASTLE.x-11,CASTLE.z+12,4.6],[TEZUTSU.x+6,TEZUTSU.z+4,4.2]]) {
        yield 1; rt.scene.add(retreatNobori(rt,W,x,z,'oda',h));
      }
    }
    // 殿の陣は置かない（信長はもう朽木越えに発った。殿の大将・藤吉郎は一の備にいる）。捨てた俵と小屋だけ残る
    addSacks(20, -2, 0.4, 5);
    // 川岸の低い側まで土台を下ろす。携帯でも根石と束を省かない。
    yield 1; hut(W, 34, 2, 6, 4, 0.3, { roof: 0x6a5c44, groundedHome:true, batch:homes });
    yield 1; if (true) {
      // 退却で残した修理用の丸太と床几。軍配や大将の座を新しく据えない。
      // 小屋の脇だけに置き、退き道と川の浅瀬・乱戦の備を塞がない。
      const pieces = [lumber(W,39,5,.2),lumber(W,40,8,.2),shogi(W,30,4,-.6)];
      const parts = [];
      let material;
      yield 1; for (const root of pieces) {
        yield 1; root.updateMatrixWorld(true);
        root.traverse(m => {
          if (!m.isMesh) return;
          material = m.material;
          const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
          parts.push(geo.applyMatrix4(m.matrixWorld)); m.geometry.dispose();
        });
      }
      const geo = mergeGeometries(parts), mesh = new THREE.Mesh(geo,material);
      for (const part of parts) part.dispose();
      mesh.castShadow = mesh.receiveShadow = true; mesh.userData.camBlock = true;
      yield 1; F.sceneryResources.push(geo); rt.scene.add(mesh);
      addSacks(38,0,.1,3);
    }
    // 退く道：笙の川に架かる細い板橋と、道ばたの集落（小屋）。橋の幅は狭く、一度には渡れない
    {
      const bx = 8, bz = 12, yb = Math.max(W.heightAt(bx, bz - 9), W.heightAt(bx, bz + 9)) + 0.18;
      // 幅を渡す長い厚板にする。中央の継ぎ目を石畳の目地のように並べない。
      // 遠くは同じ幅の簡単な板に戻し、一括描画は保つ。
      const wood = bridgeWoodMaterial(), close = true;
      const plank = bridgeBoard(3.4, .22, .48);
      const farPlank = close ? bridgeBoard(3.4, .22, .48, true) : null;
      yield 1; const deck = new THREE.InstancedMesh(plank, wood, 34), place = new THREE.Object3D();
      const farDeck = close ? new THREE.InstancedMesh(farPlank, wood, 34) : null;
      const tone = new THREE.Color();
      for (let k = 0; k < 34; k++) {
        yield 1; const z = bz - 8.25 + k * .5;
        place.position.set(bx, yb, z);
        place.updateMatrix(); deck.setMatrixAt(k, place.matrix);
        // 携帯の簡単な板にも灰茶の木肌を残し、白い石の列に見せない。
        tone.setHex((k * 7) % 13 === 0 ? 0xd0b38a : 0xc6b18b);
        tone.multiplyScalar(.94 + ((k * 11) % 17) / 180); deck.setColorAt(k, tone);
        if (farDeck) {
          yield 1; place.position.set(bx, yb, z); place.updateMatrix(); farDeck.setMatrixAt(k, place.matrix);
          farDeck.setColorAt(k, tone);
        }
      }
      deck.castShadow = deck.receiveShadow = true; deck.userData.camNear = true;
      if (farDeck) {
        farDeck.castShadow = farDeck.receiveShadow = true; farDeck.userData.camNear = true;
        const lod = new THREE.LOD(); lod.position.set(bx, yb, bz);
        deck.position.set(-bx, -yb, -bz); yield 1; farDeck.position.copy(deck.position);
        lod.addLevel(deck, 0); lod.addLevel(farDeck, 42, .12); rt.scene.add(lod);
        F.sceneryResources.push(farPlank, farDeck);
      } else rt.scene.add(deck);
      const railGeo = new THREE.BoxGeometry(0.14, 0.12, 17);
      const postGeo = new THREE.BoxGeometry(0.16, 0.95, 0.16);
      const legGeo = new THREE.BoxGeometry(0.22, 1, 0.22);
      const ropeGeo = new THREE.TorusGeometry(0.12, 0.025, 4, 8);
      yield 1; const ropeMat = new THREE.MeshStandardMaterial({ color:0xa18b61, roughness:1 });
      F.sceneryResources.push(plank, railGeo, postGeo, legGeo, ropeGeo, ropeMat);
      // 板の上面と同じ高さを歩く。両岸から短い坂でつなぐ。
      const top = yb + 0.11;
      addDeck({ x0: bx - 1.3, x1: bx + 1.3, z0: bz - 8.5, z1: bz + 8.5, y: top, name: '笙の川の橋' });
      addRamp({ ax: bx, az: bz - 10, bx, bz: bz - 8.5, w: 3.4, ya: W.heightAt(bx, bz - 10), yb: top });
      addRamp({ ax: bx, az: bz + 8.5, bx, bz: bz + 10, w: 3.4, ya: top, yb: W.heightAt(bx, bz + 10) });
      // 歩く坂と同じ上面の板を両岸へ渡す。見えない坂で馬を宙へ持ち上げない。
      const rampParts = [];
      yield 1; for (const side of [-1, 1]) {
        yield 1; const outerZ = bz + side * 10, innerZ = bz + side * 8.5;
        const outerY = W.heightAt(bx, outerZ);
        const shape = new THREE.BoxGeometry(3.4, 0.22, 1.5);
        const positions = shape.attributes.position;
        for (let i = 0; i < positions.count; i++) {
          const z = (outerZ + innerZ) / 2 + positions.getZ(i);
          const t = (z - outerZ) / (innerZ - outerZ);
          positions.setXYZ(i, bx + positions.getX(i), outerY + (top - outerY) * t + positions.getY(i) - 0.11, z);
        }
        shape.computeVertexNormals(); retreatSurface(shape, 0xad9674); rampParts.push(shape);
      }
      yield 1; const rampShape = mergeGeometries(rampParts), rampMesh = new THREE.Mesh(rampShape, wood);
      for (const shape of rampParts) shape.dispose();
      rampMesh.castShadow = rampMesh.receiveShadow = true; rampMesh.userData.camNear = true;
      F.sceneryResources.push(rampShape); rt.scene.add(rampMesh);
      const waterDepth = W.waterDepthAt.bind(W);
      W.waterDepthAt = (x, z) => Math.abs(x - bx) <= 1.7 && Math.abs(z - bz) <= 10 ? 0 : waterDepth(x, z);
      yield 1; const rails = [], ropes = new THREE.InstancedMesh(ropeGeo, ropeMat, 10);
      ropes.userData.camNear = true;
      // 継ぎ目の下に縦桁、橋脚の上に横桁を通す。欄干と同じ束で描く。
      for (const dx of [-1.4, 0, 1.4]) {
        yield 1; const beam = new THREE.BoxGeometry(.23, .32, 17);
        beam.translate(bx + dx, yb - .27, bz); rails.push(beam);
      }
      for (const dz of [-8, -4, 0, 4, 8]) {
        yield 1; const beam = new THREE.BoxGeometry(3.5, .24, .25);
        beam.translate(bx, yb - .55, bz + dz); rails.push(beam);
      }
      let ropeIndex = 0;
      for (const dx of [-1.55, 1.55]) {
        yield 1; for (const h of [0.4, 0.85]) rails.push(railGeo.clone().translate(bx + dx, yb + h, bz));
        for (const dz of [-8, -4, 0, 4, 8]) {
          rails.push(postGeo.clone().translate(bx + dx, yb + 0.4, bz + dz));
          const bottom = W.heightAt(bx + dx, bz + dz) - 0.8, length = Math.max(0.4, yb - bottom);
          rails.push(legGeo.clone().scale(1, length, 1).translate(bx + dx, bottom + length / 2, bz + dz));
          place.position.set(bx + dx, yb + 0.82, bz + dz); place.rotation.set(Math.PI / 2, 0, 0); place.updateMatrix();
          ropes.setMatrixAt(ropeIndex++, place.matrix);
        }
      }
      // 12/6 K168：欄干に当たりが無く、橋の脇から欄干を抜けて板へ上がり下りしていた。両の欄干に細い当たり（両端の口は空ける・?nok168kghashi で前）
      yield 1; if (!(typeof location !== 'undefined' && location.search.includes('nok168kghashi'))) for (const dx of [-1.55, 1.55]) solidSeg(bx + dx, bz - 8.4, bx + dx, bz + 8.4, 0.1);
      const railShape = retreatSurface(mergeGeometries(rails), 0x88755b), railing = new THREE.Mesh(railShape, wood);
      for (const geo of rails) geo.dispose();
      F.sceneryResources.push(railShape, deck, ropes);
      rt.scene.add(railing, ropes);
      rt.marker('hashi', { x: bx, z: bz }, '笙の川の橋', { h: 3 });
      // 11/6 八1：十歩の竿の幟は横木の付いた電柱に見えた。人の背丈に合う五歩の幟にする。
      yield 1; rt.scene.add(retreatNobori(rt, W, bx + 3, bz - 9, 'oda', 5), retreatNobori(rt, W, bx - 3, bz + 9, 'oda', 5));
      // 11/6 三2：退き口は道の両脇に先に退いた織田の幟二本で示す（一本杉の上の▼だけにしない）。道は空ける。
      rt.scene.add(retreatNobori(rt, W, KUTSUKI.x + 3.6, KUTSUKI.z + 2.2, 'oda', 5), retreatNobori(rt, W, KUTSUKI.x - 3.6, KUTSUKI.z - 2.2, 'oda', 5));
      // 11/17 K355（センゴク 3巻・信長の忍び 4巻）：殿は一の備の前に偽の旗を多く立て、人数を多く見せて追手の足を鈍らせた。
      //   一の備の左右の斜面（道は空ける）に、人の居ない織田の幟を六本。追手から見た「厚い陣」の見せかけ
      yield 1; for (const [dx, dz] of [[-16, -6], [-12, -9], [-20, -2], [14, -7], [18, -3], [22, -9]])
        rt.scene.add(retreatNobori(rt, W, LINES[0].x + dx, LINES[0].z + dz, 'oda', 5));
      // 同じ四軒を橋から見える川南の在所へ寄せる。退き道と浅瀬は空ける。
      for (const [x, z, r, wall, roof] of [[30, 40, -.18, 0x79664e, 0x6b624b], [42, 48, .12, 0x685a46, 0x554e3d],
        [-32, 44, .2, 0x867359, 0x70614b], [-44, 56, -.12, 0x706049, 0x605947]]) {
        yield 1; hut(W, x, z, 6, 4.5, r, { wall, roof, groundedHome:true, batch:homes });
        // 同じ家の庭先に残った荷。道・戸口と家の当たりはそのまま。
        addSacks(x + 4, z - 1, r, 2);
      }
      // 在所の低い庭柵。新しい陣は設けず、既存の家の庭先を示す。
      for (const seg of [[25,35,36,35],[25,35,25,43],[37,43,48,43],[48,43,48,51],
        [-39,39,-27,39],[-39,39,-39,47],[-50,51,-39,51],[-50,51,-50,59]]) {
        yield 1; palisade(W,seg,{h:.95,lightFence:true,mound:false,noBrace:true,solid:false,batch:homes});
      }
    }
    // 金前寺周辺の小堂は板葺きの推定復元。現代の金崎宮や江戸期の堂を持ち込まない。
    hut(W, 24, -100, 4, 3, 0, { ita:true, minka:false, wall:0x66513b, roof:0x5a4c38,
      groundedHome:true, ...({boardRoof:true,boardRoofColors:KG_ROOF_COLORS,weatheredBoards:true}), batch:homes });
    yield 1; yield* finalizeSimpleBatchK(rt, homes);
    yield 1; retreatWayside(rt);
    retreatBaggage(rt, addSacks);
    kgSlopeLitter(rt);
    // 11/6 kaito 八1：推定の畝状竪堀は斜面に尖った土の板が並ぶように見えた（史料・遺構でも確かでない）。作らない。
    void tezutsuTatebori;
    // 退く道の乱れ：崩れた俵、倒れた旗、捨てた荷
    yield 1; for (const [x, z, r, n2] of [[2, 40, 0.8, 2], [-14, 78, -0.6, 3], [-30, 116, 1.2, 2], [-44, 138, 0.3, 1]]) addSacks(x + 3, z, r, n2);
    // 11/7 kaito 八1：道に倒した旗は、竿が宙へ突き出た黒い板に見えた。置かない。
    // 通れる道の両脇に、置き去りの荷駄を残す。
    const fallenSpots = [[-18, 62, 0.4], [-18, 96, -0.5], [-48, 126, 0.8], [-45, 150, -0.3]];
    retreatFallenHorses(rt, fallenSpots);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    for (const [x, z, r] of fallenSpots) addSacks(x + 2, z + 3, r, 2);
    yield 1; const sackShape = mergeGeometries(sacks), sackMesh = new THREE.Mesh(sackShape, sackMaterial);
    for (const geo of sacks) geo.dispose(); kgContactShade(rt, sackShade);
    sackMesh.castShadow = sackMesh.receiveShadow = true; sackMesh.userData.camBlock = true;
    F.sceneryResources.push(sackShape); rt.scene.add(sackMesh);

    // ---- 大軍（軽い作り） ----
    // 平らな段でも、麓の道から外れた兵は見せない。追手を実兵へ替える
    // 八歩の幅とそろえる。主力は南の出口から先も歩いて退けるようにする。
    const armyRoads = [RETREAT_ROAD.concat([[-150, 256]]), HIKIDA_ROAD];
    yield 1; const roadShader = armyRoads.map(road => road.slice(1).map((b, i) => {
      const a = road[i];
      return `kgRoad = min(kgRoad, kgRoadGap(aWF.xz, vec2(${a[0].toFixed(1)}, ${a[1].toFixed(1)}), vec2(${b[0].toFixed(1)}, ${b[1].toFixed(1)})));`;
    }).join('\n')).join('\n');
    const DA = (x, z, w, d, count, facing, armor, flag, seed, roadOnly = true) => {
      // 同じ人数の三列を奥でつなぎ、前の列だけが孤立して見える隙間を埋める。
      // 描く兵だけの並びを替え、実兵へ替える数と寄せ口は保つ。
      const sonae = [0, 1, 2].map(i => ({
        count: Math.floor(count / 3) + (i < count % 3 ? 1 : 0),
        right: (i - 1) * 1.6, front: (i - 1) * d * 0.72,
        w: Math.min(w, 8) * (i === 1 ? 0.95 : 0.75), d: d * 0.95, kind: 'spear',
      }));
      const m = W.addDistantArmy({ x, z, w, d, count, facing, armor, kind: 'spear', mon: flag,
        team: flag === 'asakura' || flag === 'azai' ? 1 : 0, host: false, sonae,
        flagRate: 0.25, flagTex: flagTexture(flag), seed });
      // 移動した先でも急斜面へ兵の壁を出さない。実兵へ替える時と同じ勾配。
      // 体・槍・旗は同じ足場で隠す。地形と材質は既存の物を使う。
      const mats = new Set();
      m.traverse(mesh => {
        const mat = mesh.material;
        if (!mat || mats.has(mat)) return;
        mats.add(mat);
        const compile = mat.onBeforeCompile, cacheKey = mat.customProgramCacheKey.bind(mat);
        mat.onBeforeCompile = (sh, renderer) => {
          compile.call(mat, sh, renderer);
          sh.vertexShader = `
            float kgRoadGap(vec2 p, vec2 a, vec2 b) {
              vec2 edge = b - a;
              float t = clamp(dot(p - a, edge) / dot(edge, edge), 0.0, 1.0);
              vec2 offset = p - a - edge * t;
              return dot(offset, offset);
            }
          ` + sh.vertexShader;
          // 歩く地面と同じ三角形を読む。四隅の補間で、切岸の途中に兵を浮かせない。
          sh.vertexShader = sh.vertexShader.replace(
            'return mix(mix(a, b, t.x), mix(c, d, t.x), t.y);',
            `return t.x + t.y <= 1.0
              ? a + (b - a) * t.x + (c - a) * t.y
              : d + (c - d) * (1.0 - t.x) + (b - d) * (1.0 - t.y);`);
          sh.vertexShader = sh.vertexShader.replace('float aG = aTerrain(aWF.xz);', `float aG = aTerrain(aWF.xz);
            ${roadOnly ? `float kgRoad = 10000.0;
            ${roadShader}
            vArmyCover *= step(kgRoad, 64.0);` : ''}
            vec2 kgSlope = vec2(aTerrain(aWF.xz + vec2(0.8, 0.0)) - aG,
              aTerrain(aWF.xz + vec2(0.0, 0.8)) - aG) / 0.8;
            vec2 kgBackSlope = vec2(aG - aTerrain(aWF.xz - vec2(0.8, 0.0)),
              aG - aTerrain(aWF.xz - vec2(0.0, 0.8))) / 0.8;
            vArmyCover *= step(max(length(kgSlope), length(kgBackSlope)), 0.55);`);
        };
        mat.customProgramCacheKey = () => cacheKey() + (roadOnly ? '_kg_road_triangle_footing' : '_kg_ridge_triangle_footing');
      });
      return { m, x0: x, z0: z, x, z };
    };
    const OD = 0x2a2622;
    // 織田の主力：南の道を朽木の方へ退いていく（時とともに消える）
    yield 1; F.main = [[-6, 46, 'oda'], [-20, 84, 'eiraku'], [-40, 128, 'oda'], [20, 64, 'oda'], [-4, 110, 'oda'], [-58, 158, 'eiraku']]
      .map(([x, z, f], i) => ({ ...DA(x, z, 14, 26, 200, Math.PI * 0.85, OD, f, 1571 + i), t: 0 }));
    // 主力の後ろに、荷駄（茶の小さな列）と手負いの兵（包帯の白っぽい列）が混じって遅れる
    F.main.push({ ...DA(-14, 60, 7, 22, 70, Math.PI * 0.85, 0x6a5a3c, 'oda', 1578), t: 0 }, { ...DA(-34, 104, 8, 18, 60, Math.PI * 0.85, 0x9a948a, 'oda', 1579), t: 0 });
    // 主力は殿が次に守る川岸より先へ。戦う兵の持ち場に軽い列を重ねない。
    yield 1; F.main.forEach((a, i) => {
      a.m.army.kgRetreat = true;
      const u = -0.3 + i * 0.08;
      moveDA(rt, a, -70 - 80 * u, 176 + 80 * u);
    });
    // 朝倉の大軍：北の峠道と東の疋田方面。湿地・城山の中に東の列を置かない。
    // 西の追手も麓の道へ寄せ、横幅を城山の急斜面へ広げない。
    // 北の先頭だけ麓へ寄せ、最初の打ち合いまで長く待たせない。
    // 朝倉の先手の遠景は峠道の曲がりまで寄せる（開戦の乱戦：実兵へ引き継ぐ所を一の備の 30m ほど先に。10/30）
    // 11/5 kanegasaki_re（九5）：軽い作りの大軍は本人から九十m より遠い所だけ（近くで本物に替えない。近づけば隠す。update）
    F.host = [[2, -128, 18, 'asakura'], [-6, -160, 14, 'asakura'], [90, -15, 14, 'asakura']]
      .map(([x, z, w, f], i) => DA(x, z, w, 28, 300, i === 2 ? HIKIDA_FACING : 0, ASAKURA.armor, f, 1590 + i));
    // 11/10 kanegasaki_spec_1109「背後まで敵」：退く先（南）の尾根に浅井の大軍。狭路へ退く途中で初めて見せる（kanegasaki/hasami.js）。
    //   退き口（若狭への道）からは離した東の尾根に立つだけで、道は塞がない。
    // 尾根で構える浅井まで行軍道の幅で切ると、体も旗も全部消える。急斜面を隠す判定は残す。
    yield 1; F.azaiFar = DA(44, 128, 12, 18, 120, Math.PI * 1.15, AZAI_LOOK.armor, 'azai', 1599, false);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (F.azaiFar?.m) F.azaiFar.m.visible = false;
    F.hostFront = [];
    rt.scene.traverse(mesh => {
      const map = mesh.material?.map;
      if (map === flagTexture('oda') || map === flagTexture('eiraku')) retreatFlag(rt, mesh, false);
      else if (map === flagTexture('asakura') || map === flagTexture('azai')) retreatFlag(rt, mesh, true);
    });
    // 東も近づけば同じ遠景から実兵へ替える。別口の兵を重ねない。
    // 浅井の離反は伝令の報。浅井長政・朝倉義景は戦の場から遠い所に旗と名だけ見せる（kgNamedFar）。

    yield 1; buildBattleJin(rt);
    // 12/17 08 UTC クラウドせ（重さ・金ヶ崎 2.1秒 61〜86ms・16.2秒 37ms）：兵の指物と隊旗の幅の補正の写し（retreatFlag・鍵 _kg_narrow）は戦の中の見回り（retreatFieldTick）で
    //   初めて付き、近くへ来た兵の細かな布（nearflag…_kg_narrow）の描き方が戦の中で組まれていた。見回りと同じ付け方を描き方の支度の始め（battle_programs.js prePrograms・
    //   この後に足される兵も入る）に一度して、支度の見本に入れる（?k1217kgn=0 で前）
    // 12/17 09 UTC クラウドせ（同じ金ヶ崎 開戦0.1秒 225ms）：隊旗の布（d.cloth）の幅の補正と揺れの写し（retreatFlag・retreatCloth）も見回りで初めて付き、
    //   旗持ちの一人だけの束（unitBatch）・置き幟の束（noboriBatch vg-batch-2）の描き方が開戦の一コマ目で組まれていた。見回りと同じく隊旗にも先に付ける（?k1217kgs=0 で前）
    if (K1217KGN) rt.prePrograms = () => { for (const u of rt.army.units) { retreatFlag(rt, u.flag, u.team === 1); if (u.standardFlag) retreatFlag(rt, u.standardFlag, u.team === 1); }
      // 隊旗は開戦の一コマ目（scanStandards）で隊ごとの家紋で作られる。支度の前に作り切ってから写しを付ける
      if (K1217KGS) { for (let k = 0; k < 40 && rt.army.groups.some((g) => !g._stdChecked && g.units.length); k++) rt.scanStandards(); rt.stdScanT = 1; }
      if (K1217KGS) for (const g of rt.army.groups) for (const s of g.stds || []) { const d = s.userData.std; if (d && !d.down && d.kind !== 'cavalry') { retreatFlag(rt, d.cloth, g.team === 1); retreatCloth(rt, d.cloth); } } };
    // 12/17 09 UTC クラウドさ（金ヶ崎 開戦0.0秒 59〜85ms・1.0秒 25ms・2.1秒 109ms・この箱）：開戦後に足される兵の指物は、写しの付く前の素の材質（…|fire-fill）で
    //   近い布（nearflag）が組まれていた。写しの前の指物の材質を一つずつ覚え、その見本も支度へ渡す（場には置かない・?k1217kgf=0 で前）
    if (K1217KGN && K1217KGF) { const pp = rt.prePrograms;
      rt.prePrograms = () => { const B = F._kgBaseFlags = new Map(); for (const u of rt.army.units) for (const f of [u.flag, u.standardFlag]) if (f?.isMesh && f.material?.map?.image && !f.userData.kgTint && !B.has(f.material) && B.size < 24) B.set(f.material, f); pp(); };
      const sps = rt.standardProgramSamples;
      if (sps) rt.standardProgramSamples = function () {
        const out = sps.call(this);
        for (const [m, mesh] of F._kgBaseFlags || []) try { const raw = mesh.clone(); raw.material = m; out.push(raw); } catch (e) { /* 見本無しで戦の中で */ }
        return out;
      }; }
    // 備え表との接続後に整える。鉄砲の混じる木下の槍組を横隊へ戻さない。
    yield 1; for (const g of F.tono) {
      yield 1; g.formation = g === F.kino ? 'yari' : 'line';
      g.yariRanks = 3; settleRearguard(rt, g);
    }
    // 薄曇りの白い空と柔らかい光（手本：杉の間から白い空がのぞき、影が薄い）。
    kgOvercastMorning(W);
    rt.world.setTime('day');
    rt.setPhase('brief');
    // 必須の出来事（docs/battle_events_1101 の8）：はじめは「攻める」。越前へ攻め入り、金ヶ崎の朝倉勢を攻める。
    // 途中で浅井の離反の知らせが来て、目的が「逃げる」へ変わる（必ず）。
    yield 1; yield* kgNamedFarK(rt);
    // 11/6 二2：二十六日に金ヶ崎は開いた（景恒は峠へ退いた）。二十八日は木ノ芽峠を越える支度の所へ、浅井の離反の報せが来る。
    yield 1; rt.banner('金ヶ崎の城は降った', '木ノ芽峠を越え、一乗谷へ進む支度');
    yield 1; rt.obj('main', '麓の一の備で、木ノ芽峠へ進む支度をせよ', 'main', true);
    rt.say(rt.G.lord ? '木下藤吉郎' : '織田信長', rt.G.lord ? '木ノ芽峠を越え、一乗谷へ進みましょう' : '木ノ芽峠を越え、一乗谷へ進むぞ', 4);
    F.t0 = 0;
    // 15分の構成：はじめの三分は攻める（峠道の朝倉を押し返し、柵を取る・kanegasaki/kosen.js）。済んだら浅井離反の急報と追手
    // 『戦の作法』適用1・2：布陣を見せてから陣太鼓。既存の弓・鉄砲が届き、槍が接敵する。
    rt.after(5, () => rt.army.playFar('sig_kakari', F.kinoU.pos, 1));
    rt.after(6, () => k15Kosen.start(rt, { ...kgCtx(rt), friends: () => [], aid: { name: '森可成の手', faction: 'oda', flag: 'tsuru', list: [{ type: 'busho', n: 1, o: { name: '森可成', invuln: true, horse: true, hat: 'kabuto_m', flag: 'tsuru' } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }] }, ...(K1213KG ? { aidQueue: 'rest' } : {}), aidBacking: false, faction: 'asakura', flag: 'asakura', armor: ASAKURA.armor, look: (list) => dress(list, ASAKURA),
      LINE0: LINES[0], ARMOR: { oda: KIT.ARMOR.oda, asakura: ASAKURA.armor } }, () => {
      if (rt.over || F.ending) return;
      // 11/13 K103：柵を取った後は「朝倉勢は峠の奥へ退く」（札のとおり）。峠の攻めの残りがその場で一の備を囲み続けると、
      //   書いた朝倉の先手より先に百人ほどが主人公に群がり、act bot が一の備で倒れた。残りは北の峠へ走って退く。
      for (const g of rt.army.groups) if (g.team === 1 && g.count && ['峠から下りた朝倉勢', '疋田の朝倉勢', '柵の守り'].includes(g.name)) {
        g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.fleeDir = { x: 0, z: -1 }; g.fleeSet = true;
      }
      this.betrayed(rt);
      rt.after(KG_BETRAY_T, () => { if (!rt.over && !F.ending) this.wave1(rt); });
    }));
  },

  // 浅井の離反の知らせ：目的を「攻める」から「逃げる（殿）」へ替える
  betrayed(rt) {
    const F = rt.flags, L = LINES[0];
    if (F.betrayed) return;
    F.betrayed = true;
    rt.objRemove('main');
    // 15分の構成：急報で楽を止め、しばらく無音の後に追われる楽へ
    try { stopMusic(1.2); rt.after(14, () => { if (!rt.over && !F.ending) playMusic('climax'); }); } catch (e) { /* 音の無い時も続ける */ }
    // 攻城から撤退へ：浅井の寝返りの知らせで、織田の陣は攻めの形から総崩れ気味の退き陣へ変わる
    rt.banner('浅井が離反、全軍退け', '攻めをやめ、朝倉の追手を止めて味方を逃がせ');
    messengerOrder(rt, F.kinoU, '伝令', '浅井長政が寝返りました！　退き道が危うい！');
    // K494（名場面・12/04 kaito2 毎時）：信長公記「浅井は歴然御縁者…虚説たるべき…是非に及ばず」。初めは信じず、方々からの注進で退きを決める
    rt.after(3.5, () => { if (!rt.over && !F.ending) rt.say('織田信長', 'まさか……浅井が背いたか。京へ退くぞ', 3); });
    // 11/5 kanegasaki_re（BQ）：浅井の兵は退き道の近くに置かない（離反は知らせだけ。浅井は南近江の遠く）。徳川家康は最後の退きで助けに来る（collapse）
    // 信長で遊ぶ時：殿を藤吉郎に任せ、旗本と若狭へ向かう道まで退く
    if (rt.G.lord) {
      rt.obj('main', '旗本を連れ、南の退き口から若狭へ退け', 'main');
      rt.marker('kutsuki', { x: KUTSUKI.x, z: KUTSUKI.z }, '若狭へ向かう道', { h: 2, guideAlways: true });
      rt.zone('kutsuki', KUTSUKI.x, KUTSUKI.z, KUTSUKI.r);
      rt.after(6.5, () => rt.say('木下藤吉郎', '追手はわしらが止めます。先へお退きくだされ！', 4));
      rt.after(10.5, () => rt.say('織田信長', '藤吉郎、金ヶ崎に残れ。池田勝正と追手を止めよ', 3));
      return;
    }
    // 本（sengoku_itto_03 当てる事3）：光秀が殿を願い出て、信長の一行が去る。台詞は短い二言
    rt.after(7.5, () => { if (!rt.over && !F.ending) rt.say('明智光秀', '私も残ります。鉄砲で追手を止めます', 3.5); });
    rt.after(11.5, () => { if (!rt.over && !F.ending) rt.say('織田信長', '十兵衛、頼んだ。藤吉郎と退き口を守れ', 3); });
    rt.obj('main', HI(rt) ? '一手を率いて一の備で朝倉勢を止めよ' : '木下勢と一の備で朝倉の追手を止めよ', 'main');
    rt.obj('stay', '金ヶ崎の麓、一の備の旗へ進め', 'order');
    rt.marker('kino', unitPos(F.kinoU), '木下藤吉郎', { h: 3.2 });
    rt.marker('holdLine', L, L.mark, { h: 2, guideAlways: true, hideNear: L.r, hideOnArrival: true });
    rt.after(14, () => rt.unmark('kino'));
    rt.after(6.5, () => { if (!F.ending && !F.fleeing) rt.say('木下藤吉郎', maeKatta(rt, 'okawachi') ? '大河内を攻め抜いた組じゃ。わしらが殿、追手を止めるぞ！' : 'わしらが殿じゃ。追手を止め、味方を逃がすぞ！', 4); });   // 12/31 雲JP30 K1832 ④：大河内に勝った人だけ・?k1832m=0 で前
    rt.after(10.5, () => {
      if (F.ending || F.fleeing || F.step > 1) return;
      rt.say('木下藤吉郎', '合図が出たら、組を連れて次の旗へ退け！', 3);
    });
  },

  // 主力の退去は内部の目安。足軽へ正確な残り秒を知らせない。
  retreatPct(rt) { return Math.min(100, Math.round((rt.flags.prog ?? rt.t) / RETREAT_T * 100)); },
  tickProg(rt, dt) {
    const F = rt.flags;
    if (!F.betrayed) return;   // 15分の構成：攻めている間は主力の退去を数えない
    F.prog = F.prog ?? 0;
    const cur = F.dpOn ? F.dp?.cur?.groups : F.step === 1 ? F.w1 : F.step === 3 ? F.w2 : F.step === 5 ? F.w3 : null;
    let cleared = !!cur && cur.length > 0;
    if (cur) for (const g of cur) if (!gone(g)) { cleared = false; break; }
    let k = F.breachT > 0 ? 0 : 1;
    // 段の後続・まだ出せない兵も含める。主力に敵が取り付いた間は進めない。
    if (!F.breachT && cleared && !F.pursuers.length && !F.dp?.cur?.waves?.length) k += 0.4;
    if (F.kino.count < F.kino.initial * 0.45) k -= 0.15;   // 損害での遅れは抑え、最後の合流の時間を残す。
    F.prog = Math.min(RETREAT_T, F.prog + dt * Math.max(0, k));
  },

  // ① 一の備：朝倉の先手
  wave1(rt) {
    const F = rt.flags;
    if (rt.over || F.ending || F.step >= 1) return;
    F.step = 1; F.stepT = rt.t;
    rt.setPhase('l1');
    pursuitSignal(rt, { x: 6, z: -78 });
    rt.banner('朝倉勢、寄せ来る', '木ノ芽峠の道から、朝倉の先手');
    rt.say('木下藤吉郎', '敵の太鼓じゃ！　鉄砲組は槍の脇から撃て！', 3);
    rt.after(2.2, () => {
      if (!rt.over && !F.ending && F.step === 1) rt.army.playFar('eshout', F.w1[0].center(), 1);
    });
    rt.after(6, () => {
      if (rt.over || rt.G.lord || F.ending || F.fleeing || F.step !== 1 || F.dpOn) return;
      rt.say('木下藤吉郎', F.betrayed ? '旗のそばで踏みとどまれ！　本隊を逃がすのじゃ！' : '旗のそばで槍をそろえ、朝倉の先手を止めよ', 3);
    });
    F.w1 = [
      // 開戦の乱戦（10/30）：先手は峠道の曲がりで遠景から実兵に替わり、一の備の 12m 先まで駆け下りて槍とぶつかる。
      //   兵は足さず、崩れにくく傷を浅くして、持ち場から25秒の画面に押し合い斬り合う群れを残す。
      enemyGroup(rt, { faction: 'asakura', name: '朝倉の先手', anchor: { x: 2, z: -96 }, facing: 0, order: 'attack', seekRange: 90, aggro: 10, width: 14, morale: 100, noRout: true, defMult: 1.6, fleeDir: { x: 0, z: -1 }, dmgMult: 0.5, speed: 3.6, rush: true },
        // 11/3 b100（点付け72：敵の大軍・乱戦が薄い。25秒の四十歩の内に敵は十人、味方は百四十人だった）：先手を本物の兵で厚く（八→二十二）
        dress([{ type: 'samurai', n: 1, o: { horse: true, hat: 'kabuto_m', haori: 0x5a4020 } }, { type: 'samurai', n: 1 }, { type: 'ashigaru', n: 15 }, { type: 'bow', n: 2 }, { type: 'gun', n: 3 }], ASAKURA)),   // K338：先手の組頭も馬に（数は同じ）
    ];
    rt.marker('w0', centerOf(F.w1[0]), () => `朝倉の先手・旗が見える`, { red: true, group: F.w1[0] });
    // 先手が崩れないのは最初の揉み合いの間だけ（二十八秒まで）。そのあとは士気の仕組みに任せる
    //   揉み合いの間は傷も浅く（守り三倍）、25秒の画面で先手が討ち尽くされて備の前が空かないようにする
    F.w1[0].defMult = 2;   // 11/11 テスター「いくら攻撃しても HP が減らない敵兵がいた」：開戦の二十六秒は 3 倍の固さで傷が見えなかった。2 倍に下げ、減りが見えるようにする
    rt.after(26, () => {
      // 八人ずつ分かれた先手と、まだ遠景で待つ残りにも同じ期限を適用する。
      for (const g of F.w1 || []) if (g.name === '朝倉の先手') { g.noRout = false; g.defMult = 1.6; }
    });
    // 開戦25秒（10/31）：一の備の西の田で、殿の他の手と朝倉の大軍の組み合い（軽い作り）を先手と同時に始め、備の前に寄せる
    // 11/6 九2・九5：一の備の前の軽い作りの組み合い（近くでは描かない絵の兵）は外した。寄せは本物の先手だけで、備の槍まで来て戦う。
    // 11/1 点付け（金ヶ崎56：敵の大軍・乱戦が薄い）：西の田の組み合いは25秒の肩越しの画面（北の登城道）では城山の裾に隠れていた。
    // 麓の木戸の先、登城道の坂（持ち場から十五〜三十歩）で、殿の先に出た手と坂を駆け下る朝倉の先手が押し合い斬り合う乱戦を置く。
    // 朝倉の側は坂の上へ厚く続け、峠道の大軍へつなげる。軽い作り（addClash）だけで、本物の兵の数・道・当たりは変えない。
    // 二の備へ退く時（fallBack）に殿の側が崩れて退く。
    rt.after(1, () => {
      if (rt.over || F.ending || F.slopeClash || true) return;
      // 25秒の向きは流すたびに北（登城道）か東（疋田の道）へ振れる。東は疋田の道の手前（持ち場から十七歩・道の杉の手前）で、東から寄せる朝倉の手と押し合う。
      const K = (o) => clash(rt, { bw: 5.2, gap: 2.4, host: false, noRout: true, killRate: 0.004, maxDrift: 1.2, corpses: 8, realNear: 12, nearHide: 0, ...o });
      F.slopeClashes = [
        // 11/1 中景：北の坂の乱戦は二十七歩先で画面の上の縁に掛かっていた。坂の下へ八歩寄せて画面の真ん中に。
        // 11/2：まだ画面の上の縁（木戸と柵の奥）だった。持ち場から十三歩（本物に替える十二歩のすぐ外）まで下げ、幅を広げて画面の真ん中に。
        // 11/2 c_mob_oda：二十四対五十二では坂を下る一筋の列に見えた（乱戦が薄い）。幅を広げ、両方を厚くして坂の道いっぱいの揉み合いに（軽い作りだけ）
        K({ x: 7, z: -52, facing: Math.PI, w: 26, seed: 1583,
          // 11/3 b100：寄せる朝倉の方を厚く、殿の方を薄く（追われる退き口。近くで本物に替わる味方を減らし、敵を増やす）
          A: { flag: 'oda', armor: KIT.ARMOR.oda, count: 44, flagRate: 0.22 },
          B: { flag: 'asakura', armor: ASAKURA.armor, count: 140, flagRate: 0.3 } }),
        K({ x: 25, z: -28, facing: Math.atan2(0.83, 0.55), w: 12, seed: 1584,
          A: { flag: 'oda', armor: KIT.ARMOR.oda, count: 20, flagRate: 0.22 },
          B: { flag: 'asakura', armor: ASAKURA.armor, count: 56, flagRate: 0.3 } }),
        // 11/1 中景：25秒の画面は南（退き口の田）を向く。持ち場の前二十二歩、画面の真ん中で、回り込んだ朝倉の手と殿の手が押し合う。
        //   本物に替えない軽い乱戦（台本の team を持たない）なので本人の十二歩の外は描く。上の二つから人数を回した。
        K({ x: 20, z: -12, facing: Math.atan2(-0.43, -0.9), w: 14, seed: 1585,
          A: { flag: 'oda', armor: KIT.ARMOR.oda, count: 20, flagRate: 0.22 },
          B: { flag: 'asakura', armor: ASAKURA.armor, count: 60, flagRate: 0.3 } })].filter(Boolean);
      for (const C of F.slopeClashes) C.go?.();
      F.slopeClash = true;
    });
    rt.after(14, () => {
      if (rt.over || F.ending || F.step !== 1) return;
      const g = enemyGroup(rt, { faction: 'asakura', name: '朝倉の東の追手', anchor: HIKIDA_FROM, facing: HIKIDA_FACING, order: 'attack', seekRange: 90, aggro: 10, width: 14, morale: 95, fleeDir: { x: 1, z: 0.3 }, dmgMult: 0.65, speed: 2.6 },
        dress([{ type: 'busho', n: 1, o: { name: '朝倉の侍大将', horse: true, hat: 'kabuto_m', haori: 0x5a4020 } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 9 }, { type: 'gun', n: 2 }], ASAKURA));
      for (const u of g.units) if (u.type === 'busho') { u.announced = true; }
      F.w1.push(g);
      rt.say('足軽', '東にも朝倉の旗じゃ！　横から来るぞ！', 3);
      rt.marker('w1', centerOf(g), () => `朝倉の東の追手・旗が見える`, { red: true, group: g });
    });
  },

  // 段を重ねる（b_depth.js）：A 一の備の総掛かり → B 笙の川の渡り → C 狭路の追い討ち
  deep(rt, which) {
    const F = rt.flags;
    if (F['dp' + which]) return;
    F['dp' + which] = true; F.dpOn = true;
    if (which !== 'A') kgBreath(rt);
    rt.objRemove('back'); rt.unzone('line'); rt.unmark('line'); rt.unmark('holdLine');
    for (const k of ['w0', 'w1', 'w2', 'w3', 'w4', 'w5']) rt.unmark(k);
        const after = () => {
      F.dpOn = false;
      if (F.ending || F.fleeing) return;
      if (F.dpMem?.kgFailed) { this.collapse(rt); return; }
      if (which === 'A') {
        if (F.cl) F.cl.rout('A', { hideAfter: 30, from: -1 });
        this.fallBack(rt, 1);
      } else if (which === 'B') kgBreath(rt), kgKagetake(rt), k15Shingari.start(rt, { ...kgCtx(rt), faction: 'asakura', flag: 'asakura', armor: ASAKURA.armor, LINE1: LINES[1], LOOK: (list) => dress(list, ASAKURA) },
        () => {
          if (F.ending || F.fleeing) return;
          if (F.dpMem?.kgFailed) this.collapse(rt);
          else this.fallBack(rt, 2);
        });   // 15分の構成：川の砦の殿（一番の見せ場）
      else this.collapse(rt);
    };
    depthStart(rt, kgCtx(rt), which === 'A' ? kgA() : which === 'B' ? kgB() : kgC(), after);
  },
  // 一の備の西の田で、殿の他の手と朝倉の大軍が組み合う（軽い作り）。寄せの厚みを見せる
  lineClash(rt) {
    const F = rt.flags;
    if (F.cl || !rt.def.kgNearClash) return;   // 11/5 kanegasaki_re（九5）：三十歩先の軽い乱戦（近くで本物に替わる）は出さない
    // 一の備（z -34）から三十歩ほど先。軽い兵は既定では本人の60m内を描かないので、18m の外は描く（備の前の大軍を25秒の画面に見せる）
    F.cl = clash(rt, { x: -14, z: -64, facing: Math.PI, w: 16, gap0: 30, closeSpeed: 3.4, seed: 1577, noRout: true, killRate: 0.14, measuredMelee: true, realNear: 18, allyWake: 0.3, // 11/3 b100：追われる退き口。近くで本物に替えるのは敵を多く、味方を少なく

      surge: { k: 'B', every: 40, count: 140, flank: 0.35 },
      A: { flag: 'oda', armor: KIT.ARMOR.oda, count: 240, team: 0, faction: 'oda' },
      B: { flag: 'asakura', armor: ASAKURA.armor, count: 720, team: 1, faction: 'asakura', guns: true, flagRate: 0.5 } });
    F.cl.push('B', 0.3);
    rt.after(1, () => F.cl.go());
  },

  // 繰り引き：次の備まで退く（残った者が追ってくる）
  fallBack(rt, k) {
    const F = rt.flags;
    if (F.line >= k) return;
    // 前の備へ向けてまだ出ていない寄せは出さない（次の備の寄せを先に出す。退いた後に古い寄せが遅れて着かない）。
    for (const q of F.pursuers) q.g.kgPending = false;
    F.pursuers.length = 0;
    if (!F.betrayed) this.betrayed(rt);
    F.line = k;
    for (const C of F.slopeClashes || []) C.rout?.('A', { hideAfter: 30, from: 0 });
    F.step = k * 2;            // 2：二の備へ ／ 4：三の備へ
    F.stepT = rt.t;
    F.lineGatherAt = 0; F.lineGap = undefined; F.lineProgressAt = rt.t;
    F.lineWaitStart = undefined; F.lineWaitShown = false;
    rt.setPhase('back' + k);
    // K365 クラウド（11/18 act bot 251秒）：一の備の終わりに命三割のまま退き太鼓を聞き、退く途中で東の追手に囲まれ倒れた。
    //   退き太鼓は一息つく間（川の砦・狭路の段の始めと同じ kgBreath）。傷の重さ（K360⑦）は変えない
    if (!rt.G.lord) kgBreath(rt);
    rt.unmark('w0'); rt.unmark('w1'); rt.unmark('w2'); rt.unmark('w3');
    rt.unmark('holdLine');
    const L = LINES[k];
    retreatSignal(rt);
    rt.banner('退け！', `味方と${L.name}へ退け`);
    battleEvent(rt, EVENT_RETREAT, L, F.kino, 0, true, `${L.name}へ退く`);
    messengerOrder(rt, rt.player.u, HI(rt) ? '使番' : '組頭', HI(rt) ? `木下殿の下知！　隊と${L.mark}へ退かれよ！` : `組と${L.mark}の旗へ退け！`);
    rt.say('木下藤吉郎', k === 1 ? '笙の川を渡れ！　南岸の砦へ退け！' : '狭路の砦へ退け！　そこで追手を止めよ！', 4);
    if (!rt.G.lord) {
      rt.objRemove('stay'); rt.objRemove('dp');
      rt.obj('main', `味方と${L.mark}の旗へ退け`, 'main');
      // 下知と同時に、自分の組にも「ついて来い」
      for (const g of rt.squadGroups || []) if (g.count) g.order = 'follow';
      rt.obj('back', rt.squad.length ? `組を連れて${L.mark}へ退け` : `${L.mark}へ退け`, 'order');
      rt.zone('line', L.x, L.z, L.r);
      rt.marker('line', { x: L.x, z: L.z }, L.mark, { h: 2, guideAlways: true });
    }
    if (!rt.G.lord) kgPausePursuit(rt, LINES[k - 1] || LINES[0]);
    // K365 クラウド 11/19（12分以内へ一の備を詰めた後、act bot が川の砦で三度倒れた・最後の傷はいつも「朝倉の東の追手」）：
    //   一の備が早く済むと東の追手が厚いまま川の砦まで追い、渡りの寄せと重なって囲んだ。退き太鼓で東の追手は崩れ足にする（一の備の段の終わりと同じ扱い）
    //   士気を下げるだけでは崩れず（11/19 act bot 364秒・最後の傷は東の追手）、疋田の道へ実際に退かせる
    if (k === 1) for (const g of F.w1 || []) if (g.name === '朝倉の東の追手' && g.count) { g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee'; g.fleeDir = { x: 1, z: 0.3 }; g.fleeSet = true; for (const u of g.units) if (u.target?.isPlayer) { u.target = null; u.atk = null; } }
    // 明智の鉄砲が先に下がって、次の備で待ち受ける
    const put = (g, dx, dz, f = Math.PI) => g && F.tono.includes(g) && g.count && retreatGroup(rt, g, L.x + dx, L.z + dz, f, (g === F.akechi || g === F.gunsEast) ? 'line' : 'yari');
    put(F.akechi, 8, 9); put(F.gunsEast, -4, 9);
    rt.after(3, () => { put(F.ikeda, -8, 2); put(F.kino, 0, 0); });
    rt.after(4, () => kgRally(rt, k, 0.6));
    // 助けに来る味方（BQ）：川の砦へ池田勝正、狭路の砦へ明智光秀が南の道から駆け付ける
    if (k === 1) rt.after(1, () => kgReinforce(rt, 'ikeda'));
    if (k === 2) rt.after(2, () => kgReinforce(rt, 'akechi'));
    // 11/10 kanegasaki_spec_1109：狭路へ退く途中で「戻れ！浅井がいる！」（挟まれる瞬間）
    if (k === 2) k15Hasami.azaiNews(rt, { L: LINES[2], allyGroup, dress, ODA, roadX: kgRoadX });
    // 寄せ手の士気は下げない。殿が退いても敵は追う。
    // 自分が着くまで、退く札と印を保つ。信長の退きでは殿だけ先に進める。
    if (rt.G.lord) rt.after(k === 1 ? 4 : 3, () => (k === 1 ? this.wave2(rt) : this.wave3(rt)));
  },

  // ② 二の備：騎馬の追手が笙の川を渡ってくる
  wave2(rt) {
    const F = rt.flags;
    if (F.step !== 2 || F.ending) return;
    F.step = 3; F.stepT = rt.t;
    rt.setPhase('l2');
    kgBreath(rt);
    if (!rt.G.lord) rt.obj('stay', '川の砦の柵の内で、橋へ槍を向けよ', 'order');
    if (!rt.G.lord) rt.obj('main', '川の砦で朝倉の騎馬を止めよ', 'main');
    pursuitSignal(rt, { x: 4, z: -70 });
    rt.banner('追い討ち', '朝倉の騎馬が追ってくる');
    rt.say('木下藤吉郎', '騎馬じゃ！　柵の内から橋へ槍を向けよ！', 3);
    // 12/11 kaito 7（待つだけ）：描かずの流しで川の砦に着いてから騎馬が届くまで五十秒、六十m 内の敵 0。出所を一の備の少し北（z −62→−42）へ寄せる
    const g = enemyGroup(rt, { faction: 'asakura', name: '朝倉の騎馬の追手', anchor: { x: 6, z: -42 }, facing: 0, order: 'attack', seekRange: 120, aggro: 12, width: 10, morale: 85, fleeDir: { x: 0, z: -1 }, dmgMult: 0.5, speed: 3.6 },
      dress([{ type: 'busho', n: 1, o: { name: '朝倉の騎馬武者', horse: true, hat: 'kabuto_m', haori: 0x5a4020 } }, { type: 'cavalry', n: 8 }, { type: 'ashigaru', n: 8 }], ASAKURA));   // K338：天王寺の物差し（騎馬の武将・騎馬の押し寄せ）に合わせ騎馬を厚く
    const g2 = enemyGroup(rt, { faction: 'asakura', name: '朝倉の追手', anchor: { x: -30, z: -66 }, facing: 0, order: 'attack', seekRange: 120, aggro: 12, width: 12, morale: 85, fleeDir: { x: 0, z: -1 }, dmgMult: 0.5, speed: 2.8 },
      dress([{ type: 'samurai', n: 1, o: { horse: true, hat: 'kabuto_w' } }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 2 }], ASAKURA));   // K338：組頭も馬に
    kgLead(rt, g);
    F.w2 = [g, g2];
    rt.marker('w2', centerOf(g), () => `騎馬の追手・旗が見える`, { red: true, group: g });
    rt.marker('w3', centerOf(g2), () => `朝倉の追手・旗が見える`, { red: true, group: g2 });
  },

  // ③ 三の備：朝倉の後続
  wave3(rt) {
    const F = rt.flags;
    if (F.step !== 4 || F.ending) return;
    F.step = 5; F.stepT = rt.t;
    rt.setPhase('l3');
    if (!rt.G.lord) rt.obj('stay', '狭路の砦の柵の内を守れ。深追いするな', 'order');
    if (!rt.G.lord) rt.obj('main', '南の狭路で朝倉の後続を止め、味方を逃がせ', 'main');
    pursuitSignal(rt, { x: -6, z: -10 });
    rt.banner('朝倉の後続', '主力が退ききるまで、狭路を守れ');
    rt.say('木下藤吉郎', 'ここが最後の備じゃ！　手負いを先に逃がせ！', 3);
    rt.after(20, () => kgReinforce(rt, 'ieyasu'));
    rt.after(5, () => {
      if (!F.ending && !F.fleeing && F.step === 5 && F.ikedaU?.alive && F.tono.includes(F.ikeda)) rt.say('池田勝正', '槍組、退く合図まで砦の口を守れ！', 3);
    });
    const g = enemyGroup(rt, { faction: 'asakura', name: '朝倉の後続', anchor: { x: 8, z: -6 }, facing: 0, order: 'attack', seekRange: 140, aggro: 12, width: 16, morale: 100, noRout: true, fleeDir: { x: 0.1, z: -1 }, dmgMult: 0.4, speed: 2.6 },
      dress([{ type: 'busho', n: 1, o: { name: '朝倉の侍大将', horse: true, hat: 'kabuto_w', haori: 0x4a3a1a } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }], ASAKURA));
    for (const u of g.units) if (u.type === 'busho') { u.announced = true; }
    kgLead(rt, g);
    F.w3 = [g];
    // 苦しい戦：本隊の後ろから、もう一つの備が続いて狭路へ押し込む（大軍の厚み）
    rt.after(22, () => { if (F.ending || F.step !== 5) return;
    const g1b = enemyGroup(rt, { faction: 'asakura', name: '朝倉の二の備', anchor: { x: 14, z: -30 }, facing: 0, order: 'attack', seekRange: 140, aggro: 12, width: 14, morale: 95, noRout: true, fleeDir: { x: 0.1, z: -1 }, dmgMult: 0.6, speed: 2.6 },
      dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 9 }, { type: 'bow', n: 2 }], ASAKURA));
    F.w3.push(g1b);
    rt.say('足軽', '敵の後ろに、まだ槍が並んでおる……！', 2.5);
    rt.after(16, () => { if (!F.ending) g1b.noRout = false; });
    });
    rt.after(38, () => {
      if (F.step !== 5 || F.ending) return;
      // 11/10 kanegasaki_spec_1109：横から来るのは朝倉でなく、さっきまで味方だった浅井の小隊（南東の脇道・退く先の側）
      const g2 = k15Hasami.azaiFlank(rt, { spawnEnemy, dress, LOOK: AZAI_LOOK, L: LINES[2] });
      F.w3.push(g2);
      rt.marker('w5', centerOf(g2), () => `浅井の小隊・旗が見える`, { red: true, group: g2 });
    });
    rt.after(20, () => { if (!F.ending) g.noRout = false; });
    rt.marker('w4', centerOf(g), () => `朝倉の後続・旗が見える`, { red: true, group: g });
    // 数分の守備で昼夜を飛ばさない。谷の鉄砲は昼のまま受ける。
  },

  // 殿も残兵と退く。早く崩れた場合は、退けても任務失敗。
  collapse(rt) {
    const F = rt.flags;
    if (F.ending || F.fleeing) return;
    F.k1756TonoMark = null;   // K1756-77：殿の組へ移したピンの印は退きに入ったら外す（ピンは下で dp と一緒に外れる）
    F.fleeing = rt.t;
    F.runnerNews = null;
    F.collapseCounts = kgFlagCounts(rt);
    // 時間だけで段が進んでも、三つの備で追手を受ける務めは省かない。
    F.exitReady = (F.prog || 0) >= RETREAT_T && !F.dpMem?.kgFailed &&
      F.contactAt?.[0] != null && F.contactAt?.[1] != null && F.contactAt?.[2] != null &&
      F.heldLines?.[0] === true && F.heldLines?.[1] === true && F.heldLines?.[2] === true;
    if (!F.exitReady && F.collapseWarnAt === undefined) rt.bark('備が持たぬ。残った組を集め、退き道へ急げ', true);
    if (F.dp) F.dp.on = false; F.dpOn = false;
    if (F.akechi) F.akechi.holdFire = false; F.gunsEast.holdFire = false;
    rt.unmark('dp'); rt.unzone('dp'); rt.objRemove('dp');
    rt.setPhase('flee');
    // 最後の退きは徳川家康の手が道で受けてくれる（徳川の殿の伝え）
    kgReinforce(rt, 'ieyasu');
    if (F.exitReady) kgReinforceAll(rt);
    const T = F.ieyasu;
    if (T?.count) {
      rt.say('徳川家康', KG_REINF.ieyasu.say, 3.5);
      T.aggro = 14; T.seekRange = 22;
    }
    if (!rt.G.lord) kgPausePursuit(rt, rt.player.u.pos);
    // 11/7 fixc0422 十一1：寄せが備の十歩手前まで来るようにしたので、退く時は三将の組の周りの追手の足も止める（組が打ち合ったまま退き口へ届かず負けた）。
    if (!rt.G.lord) for (const g of F.tono) if (g?.count && !g.routed) kgPausePursuit(rt, g.center());
    for (const k of ['w4', 'w5', 'line']) rt.unmark(k);
    rt.unzone('line');
    retreatSignal(rt);
    // 11/10 kanegasaki_spec_1109：ここで初めて「撤退せよ」。使番「信長公は先へ抜けた！」の後、名もない槍の組が残って止める。
    if (F.exitReady) rt.banner('撤退せよ', '信長公は抜けた。残る味方と若狭へ急げ');
    else retreatFailure(rt, '主力が退ききるまで追手を止められなかった');
    if (F.exitReady) rt.say('使番', '信長公は先へ抜けた！　殿の隊も退かれよ！', 3);
    rt.after(F.exitReady ? 3.2 : 0, () => { if (!rt.over && !F.ending) rt.say('木下藤吉郎', F.exitReady ? 'もう退いてよい！　組をまとめて走れ！' : '備が持たぬ！　残った者を連れて退け！', 4.5); });
    if (F.exitReady) k15Hasami.lastStand(rt, { L: LINES[F.line], allyGroup, dress, ODA,
      nobori: (x, z) => { const r = retreatNobori(rt, rt.world, x, z, 'oda', 5); rt.scene.add(r); return r; } });
    // 11/14 K104④：退き口へ走る本人の背後（北）二十〜四十歩に朝倉の追手を二組。殿の切迫（背後から迫る）を絵で見せる。
    if (F.exitReady) {
      const pp = rt.player.u.pos;
      [[-6, -24], [7, -38]].forEach(([dx, dz], i) => {
        const cg = enemyGroup(rt, { faction: 'asakura', name: '朝倉の追手', anchor: { x: pp.x + dx, z: pp.z + dz }, facing: Math.PI, order: 'attack', seekRange: 90, aggro: 10, width: 10, morale: 95, noRout: true, fleeDir: { x: 0, z: -1 }, dmgMult: 0.4, speed: 3.2 },
          dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: i ? 8 : 10 }], ASAKURA));
        (F.w1 || (F.w1 = [])).push(cg);
      });
    }
    rt.objRemove('stay'); rt.objRemove('back'); rt.unmark('holdLine');
    // 元の任務の成否は記録に残し、画面は現在の生還の任務へ切り替える。
    rt.objRemove('main'); rt.objRemove('escape');
    rt.obj('main', F.exitReady ? '残る味方と南の退き口へ退け' : '守りが崩れた。南の退き口へ退け', 'main', true);
    rt.marker('kutsuki', { x: KUTSUKI.x, z: KUTSUKI.z }, '退き口・若狭への道', { h: 2, guideAlways: true });
    // 弓の追手も同じ朝倉の遠い列から歩いて来る。人数の上限は既存の処理を使う。
    enemyGroup(rt, { faction: 'asakura', name: '朝倉の弓の追手', anchor: { x: 8, z: LINES[F.line].z - 80 },
      facing: 0, order: 'attack', seekRange: 90, aggro: 12, width: 5, morale: 90, speed: 3.3, dmgMult: 0.4 },
    dress([{ type: 'bow', n: 4 }], ASAKURA));
    rt.zone('kutsuki', KUTSUKI.x, KUTSUKI.z, KUTSUKI.r);
    for (const g of rt.squadGroups || []) if (g.count) g.order = 'follow';
    // 四隊を同じ点へ押し込まない。道沿いに間を空け、着いたら短い備に戻す。
    // 北向きの長い縦隊で後列が場外へ伸び、合流できなくなるのを避ける。
    for (let i = 0; i < F.tono.length; i++) {
      const g = F.tono[i], z = KUTSUKI.z - 6 + (i === 3 ? -8 : i < 3 ? i * 8 : -8 * (i - 2));   // K365（cloud-05 の見回り 804秒）：五つ目からの組（退いて来た味方）は退き口の先（場の外）でなく、道の手前へ八歩ずつ
      const a = z <= 150 ? ROAD[5] : ROAD[6], b = z <= 150 ? ROAD[6] : ROAD[7];
      const x = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
      if (g && g.count && !g.routed) retreatGroup(rt, g, x, z, Math.PI, 'yari');
    }
  },
  fleeTick(rt) {
    const F = rt.flags;
    const p = rt.player.u.pos;
    kgUnstickRetreat(rt);
    // 12/28 K1756-77（遊び手 botrun 描かず・旗なし 4 本中 2 本が最後の段の時切れで〔失〕：札「退き口で追手を止め、味方を待て」に従って本人が追手を斬りに
    //   退き口の輪（十四 m）の外へ出ると、三将を引き寄せる九十秒の手当て・勝ちの締め・待ちの秒がみな「輪の中」だけで数えられ、出入りの間に百五十〜二百四十秒の期限で負けた）：
    //   ?k1756o1=1 の時は、一度輪に入った後は輪から二十 m（中心から三十四 m）までを退き口に居る事にする（退き口まで来て追手を止める務めは同じ）
    const dRaw = Math.hypot(p.x - KUTSUKI.x, p.z - KUTSUKI.z);
    if (K1756O1 && dRaw < KUTSUKI.r) F.k1756Exit = true;
    const d = K1756O1 && F.k1756Exit && dRaw < KUTSUKI.r + 20 ? Math.min(dRaw, KUTSUKI.r - 0.1) : dRaw;
    const atExit = d < KUTSUKI.r;
    if (!!F.exitWaitShown !== atExit) {
      F.exitWaitShown = atExit;
      rt.obj('main', atExit ? '退き口で追手を止め、味方を待て'
        : F.exitReady ? '味方と南の退き口から若狭へ退け'
          : '守りが崩れた。南の退き口へ退け', 'main', true);
    }
    if (d >= KUTSUKI.r) F.exitWaitStart = undefined;
    else if (F.exitWaitStart === undefined) F.exitWaitStart = rt.t;
    if (rt.t >= (F.exitNoticeAt || 0)) {
      F.exitNoticeAt = rt.t + 1;
      let waiting = '';
      let gap = 0;
      const gens = kgGenerals(rt);
      for (let i = 0; i < gens.length; i++) {
        const { u, name } = gens[i];
        const distance = Math.hypot(u.pos.x - KUTSUKI.x, u.pos.z - KUTSUKI.z);
        // 三将とも退き口へ合流してから終える。知らせの距離も終戦判定とそろえる。
        const range = 30;
        if (u.alive && !u.gone) gap += Math.max(0, distance - range);
        if (waiting) continue;
        if (!u.alive || u.gone) { waiting = `${name}は${u.gone ? '戦場を離れた' : '討たれた'}。残った組を集めよ`; continue; }
        // 合流判定の範囲までの距離を示す。旗の中心まで歩く必要はない。
        if (distance >= range) waiting = `${name}${u.woundOut ? 'は深手' : 'が退いてくる'}。合流まで約${Math.max(1, Math.ceil(distance - range))}m。追手を止めよ`;
      }
      let near = 0, alive = 0, initial = 0;
      for (const g of F.tono) initial += g.initial || 0;
      for (const g of rt.squadGroups) initial += g.initial || 0;
      for (const g of F.tono) for (const u of g.units) if (kgActive(u)) {
        alive++; if (Math.hypot(u.pos.x - KUTSUKI.x, u.pos.z - KUTSUKI.z) < 30) near++;
        gap += Math.max(0, Math.hypot(u.pos.x - KUTSUKI.x, u.pos.z - KUTSUKI.z) - 30);
      }
      for (const g of rt.squadGroups) for (const u of g.units) if (kgActive(u)) {
        alive++; if (Math.hypot(u.pos.x - KUTSUKI.x, u.pos.z - KUTSUKI.z) < 30) near++;
        gap += Math.max(0, Math.hypot(u.pos.x - KUTSUKI.x, u.pos.z - KUTSUKI.z) - 30);
      }
      // 成功に要る兵を失った後も、届かない成功判定を待ち続けさせない。
      // 生還は残兵との合流で決め、任務失敗を勝利へ変えない。
      // 11/10 関所（kanegasaki_spec_1109「殿なのに全員生還はやらない」）：殿を果たした後は兵の減りで失敗にしない。三将が討たれた時だけ。
      if (F.exitReady && kgGenerals(rt).some(e => !e.u.alive || e.u.gone)) {
        F.exitReady = false;
        F.escapeFailure = '退く途中で殿が崩れ、味方を守りきれなかった';
        retreatFailure(rt, F.escapeFailure);
        rt.objRemove('main'); rt.obj('main', '守りが崩れた。南の退き口へ退け', 'main', true);
      }
      F.exitWaiting = waiting || (!F.exitReady && near < alive ? `退き口の味方 ${near}／${alive}人・組を呼べ` : F.exitReady ? '組はそろった。退き口で将たちを迎えよ' : '残った組はそろった。退け');
      // 近づいている間は待つ。道で止まった味方を無期限に待たせない。
      if (F.exitGap === undefined || gap < F.exitGap - 1) { F.exitGap = gap; F.exitProgressAt = rt.t; }
    }
    rt.objProgress('main', d < KUTSUKI.r ? F.exitWaiting : `若狭への道まで あと${Math.ceil(retreatDistance(rt, KUTSUKI))}m`);
    // 全員の生還は求めないが、三将が実際に退き口へ着くまで成功にしない。
    // 遅れた組には下の使番で退く下知を重ね、合流できなければ期限で決着する。
    if (d < KUTSUKI.r && this.escortReady(rt) && (F.exitReady || rt.t - F.fleeing >= 15)) {
      rt.unmark('kutsuki'); rt.unzone('kutsuki');
      if (F.exitReady) this.win(rt, '残った味方と、若狭へ向かう道へ退いた');
      else {
        F.escaped = true; rt.objDone('main');
        this.lose(rt, F.escapeFailure || '味方が退ききる前に備が崩れた。残る者と退いたが、追手は止めきれなかった');
      }
      return;
    }
    // 11/6 十一1：退き口で待つ間に後ろの組が追手と打ち合って止まると、主人公のせいでなく負けていた（三度の流しで二度）。
    //   二十秒進まなければ、遅れた組へ使番が退けを重ね、明智の鉄砲が追手の足を十四秒止める（二度まで）。
    if (F.exitWaitStart !== undefined && rt.t - F.exitProgressAt >= 20 && (F.exitRegroups || 0) < 6) {
      F.exitRegroups = (F.exitRegroups || 0) + 1; F.exitProgressAt = rt.t;
      for (let i = 0; i < F.tono.length; i++) {
        const g = F.tono[i];
        if (!g || !g.count || g.routed) continue;
        const c = g.center();
        const general = kgGenerals(rt).find(e => e.u.group === g)?.u;
        let active = 0, arrived = 0;
        for (const u of g.units) if (kgActive(u)) {
          active++;
          if (Math.hypot(u.pos.x - KUTSUKI.x, u.pos.z - KUTSUKI.z) < 30) arrived++;
        }
        // 中心と将だけ着いても、後列が取り残されていれば退く下知を重ねる。
        if (Math.hypot(c.x - KUTSUKI.x, c.z - KUTSUKI.z) < 24 &&
          arrived >= (F.exitReady ? Math.ceil(active * 0.6) : active) &&
          (!general || Math.hypot(general.pos.x - KUTSUKI.x, general.pos.z - KUTSUKI.z) < 30)) continue;
        kgPausePursuit(rt, c);
        g.noAI = false;
        const z = KUTSUKI.z - 6 + (i === 3 ? -8 : i * 8);
        const a = z <= 150 ? ROAD[5] : ROAD[6], b = z <= 150 ? ROAD[6] : ROAD[7];
        retreatGroup(rt, g, a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]), z, Math.PI, 'yari');
      }
      for (const g of rt.squadGroups || []) if (g.count) g.order = 'follow';
      if (F.akeU?.alive) rt.say('明智光秀', '鉄砲で追手を止める。遅れた組は退き口へ急げ', 3);
    }
    // K358（act bot 3回中1回：本人が退き口に着いても三将の組が道で止まり、240秒待って「合流が間に合わず」で負けた・1076秒）。
    //   本人が退き口で百五十秒待っても揃わない時は、使番の退けが届いた事にして、暗転の間に道に残る組を退き口の奥（若狭の側）へ置く。
    //   三将が討たれていれば置かない（負けの筋はそのまま）
    // 11/18 夜50-03（probe：退き口で本人が待つ間、追手は四十歩後ろで止まり百秒なにも起きなかった）：待ちは九十秒まで
    if (!F.kgPulled && F.fleeing && d < KUTSUKI.r && rt.t - F.fleeing >= 90 && kgGenerals(rt).every(e => e.u?.alive && !e.u.gone)) {
      F.kgPulled = true; F.exitProgressAt = rt.t;
      rt.cutT = rt.t; rt.scene.visible = false; rt.after(0.6, () => { rt.scene.visible = true; }, true);
      let k = 0;
      for (const g of [...F.tono, ...(rt.squadGroups || [])]) if (g) for (const u of g.units) {
        if (!kgActive(u) || Math.hypot(u.pos.x - KUTSUKI.x, u.pos.z - KUTSUKI.z) < 26) continue;
        const x = KUTSUKI.x + ((k % 6) - 2.5) * 1.6, z = KUTSUKI.z + 6 + Math.floor(k++ / 6) * 1.6;
        u.target = null; u.watch = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.moveTo = null;
        u.pos.set(x, rt.world.heightAt(x, z), z); if (u.vel) u.vel.x = u.vel.y = u.vel.z = 0; if (u.mesh) u.mesh.position.copy(u.pos);
      }
      for (const g of F.tono) if (g) { g.anchor = { x: KUTSUKI.x, z: KUTSUKI.z + 8 }; g.order = 'hold'; g.dest = null; }
      rt.say('木下藤吉郎', 'よう戻った！　残った者と若狭へ急げ！', 3);
    }
    // 合流を時間だけで成功にしない。旗の下で一分待ち、四十五秒進まなければ敗北の決着へ。
    if (!F.exitReady && F.exitWaitStart !== undefined && rt.t - F.exitWaitStart >= 60 && rt.t - F.exitProgressAt >= 45) {
      this.lose(rt, '残る味方が退き口へ届かず、殿をまとめて退けなかった');
      return;
    }
    // 少しずつ進む味方や、旗へ出入りする本人で待ち時間を延ばし続けない。
    // 合流できなかった時は敗北で終え、時間だけで成功にはしない。
    // 11/14 クラウド：act bot が退き口に着いて待つ間に三将の旗が届かず、150 秒で負けた（1143 秒）。本人が退き口に居る時は 240 秒まで待つ（使番の退けの重ね四回が効く間）
    if (rt.t - F.fleeing >= (d < KUTSUKI.r ? 240 : 150)) {
      this.lose(rt, d < KUTSUKI.r ? '味方との合流が間に合わず、殿をまとめて退けなかった'
        : '追手に退き道を押さえられ、残る味方と退き口へ届かなかった');
      return;
    }
    // 合流が長引く時は、退き口でも追手へ備える下知を先に知らせる。
    if (rt.t - F.fleeing >= 85 && !F.exitLateWarn) {
      F.exitLateWarn = true;
      rt.bark(atExit ? '追手が迫る。来た道へ槍を向け、残った組を呼べ' : '退き道へ急げ。残った組を呼び、旗の下へ集まれ', true);
    }
  },
  // 退き口に着けぬまま、朝倉に呑まれた
  lose(rt, sub = '朝倉勢が狭路を抜け、退く主力の背に追いすがった') {
    // 主力への突破、持ち場への退き遅れ、残兵の合流で結末を出す。
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true; F.loseWhy = sub;
    rt.setPhase('end');
    if (!F.escaped) rt.objFail('main');
    for (const id of ['dp', 'back', 'stay', 'escape']) {
      const task = rt.orderObjectives?.get(id) || rt.objectives.find((o) => o.id === id);
      if (task && !task.state) rt.objFail(id);
    }
    if (F.dp) F.dp.on = false; F.dpOn = false;
    for (const id of ['dp', 'line', 'holdLine', 'w4', 'w5', 'kutsuki']) { rt.unmark(id); rt.unzone(id); }
    if (F.akechi) F.akechi.holdFire = false; F.gunsEast.holdFire = false;
    rt.tracker.main = false;
    if (F.failureShown) rt.banner('殿の戦、終わる', sub);
    else retreatFailure(rt, sub);
    rt.say('木下藤吉郎', F.escaped ? '残った者も退いたか。手負いを支え、先へ進め！' : '散って退け！　生きて戻るのじゃ！', 4);
    rt.finish({ scriptedEnd: true, failureReason: sub, retreatCounts: F.collapseCounts || kgFlagCounts(rt) }, 9);
  },

  // 退き口成る
  win(rt, how) {
    const F = rt.flags;
    if (F.ending) return;
    F.ending = true;
    rt.setPhase('end');
    for (const k of ['w4', 'w5', 'line']) rt.unmark(k);
    rt.unzone('line');
    rt.objDone('main');
    if (!F.strayed) rt.objDone('stay');
    rt.tracker.main = true;
    F.prog = RETREAT_T;
    rt.award((t) => { t.main = true; t.special = { label: '金ヶ崎の殿を務めた', pts: 25 }; }, '退き口成る');
    survival(rt, '金ヶ崎の殿を生き延びた');
    sfx('horagai', 0.8);
    // 11/10 kanegasaki_spec_1109：勝ちでなく「生きて帰れた」。結果は信長本隊の脱出と殿の生還の数
    const hc = k15Hasami.headcount(rt, KUTSUKI);
    rt.banner('追撃を逃れた', rt.G.lord ? how : `信長本隊の脱出　成功・殿の組　${hc.n0}人のうち${hc.n1}人生還`);
    rt.say('木下藤吉郎', `${nm(rt)}、よう守った。手負いに肩を貸せ`, 3);
    rt.player.u.invuln = true;
    // 15分の構成：脱出の知らせと帰京の一言を三十秒ほど見せてから結果へ（kanegasaki/yoin.js）
    rt.finish({ scriptedEnd: true }, k15Yoin.play(rt, { hc }, 0));
  },

  // 史実の帰京と、次の姉川を間をあけた一言で残す。
  epilogue(rt) {
    rt.after(4, () => rt.say('', '松永久秀が朽木元綱を説得したという。四月末、信長は京へ戻った', 3));
    rt.after(7.5, () => rt.say('', '兵を立て直し、六月には姉川へ向かう', 3));
  },

  update(rt, dt) {
    const F = rt.flags;
    // 11/30 stall_kick 係 Mac（K659）：携帯だけ、本人とカメラから遠く待つ名の無い兵から上限まで外す（志賀・天王寺砦と同じ・mem_budget --mobile の山 299／上限 245）
    tedoMemCap(rt, dt, realCapOf(rt.def));
    // 11/30 stall_kick 係 Mac（K659）：上の手の後も mem_budget --mobile の山 266（130〜190秒・殿の段の始めに朝倉の先手が着いた時）。
    //   越えていたのは本人の二十〜三十五m で待つ味方の後備え（hold・各十二人）で、共通の手は百m 外しか見ない。携帯だけ、まだ越える時は、
    //   斬り合っていない味方の待つ組のうち、誰もがカメラの後ろか本人とカメラの五十五m 外にいる組の名の無い兵を、遠い組から八人まで外す（将・旗・組頭は残す）
    if (TOUCH_A01 && ((F._kgCapT = (F._kgCapT || 0) - dt) <= 0)) {
      F._kgCapT = 1;
      const cap = realCapOf(rt.def) - 3;
      let over = -cap; for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'porter') over++;
      const me = rt.player?.u?.pos, cam = rt.camera?.position;
      if (over > 0 && me && cam) {
        const fx = me.x - cam.x, fz = me.z - cam.z;
        const hid = (q) => (q.x - cam.x) * fx + (q.z - cam.z) * fz < 0 || (Math.hypot(q.x - me.x, q.z - me.z) > 55 && Math.hypot(q.x - cam.x, q.z - cam.z) > 55);
        const gs = [];
        for (let _i4560 = 0, _a4560 = rt.army.groups; _i4560 < _a4560.length; _i4560++) { const g = _a4560[_i4560];
          if (g.team !== 0 || g.isPlayerSquad || !g.units || !(g.order === 'hold' || g.order === 'move')) continue;
          const us = g.units.filter((u) => u.alive && !u.gone);
          // K1225KG（12/25 kaito「映っている兵が近づくと消える」は一切禁止）：本人とカメラの五十五m 外でも、画面の中で霧の手前に映る組は切らない
          //   （近づく試し 描く・TOUCH=1：木下藤吉郎の殿の大将の備の弓・鉄砲・侍 4〜9 人が本人 56〜66m・カメラ 77〜93m で外し）。?k1225kg=0 で前
          if (K1225KG && us.some((u) => !u.offscreen && (u.camD ?? 999) < (!/[?&]k1341d=0(&|$)/.test(globalThis.location?.search || '') ? 1 : 0.9) * (rt.scene?.fog?.far || rt.world?.scene?.fog?.far || 150) && (!/[?&]k1341d=0(&|$)/.test(globalThis.location?.search || '') || (u.camD ?? 999) < 170))) continue;
          if (us.length <= 8 || us.some((u) => u.isPlayer || u.atk || (u.target && u.target.alive)) || !us.every((u) => hid(u.pos))) continue;
          const c = g.center ? g.center() : us[0].pos;
          gs.push({ us, d: Math.hypot(c.x - me.x, c.z - me.z) });
        }
        gs.sort((a, b) => b.d - a.d);
        for (const { us } of gs) {
          if (over <= 0) break;
          const cut = us.filter((u) => !(u.name || u.isSub || u.invuln || u.mustLive || u.stdHeld || u.isStandard || u.keep || u.type === 'busho' || u.leader || u.isLeader)).reverse();
          for (let k = 0; k < cut.length && over > 0 && us.length - k > 8; k++) { try { rt.army.despawn(cut[k]); over--; } catch (e) { /* そのまま */ } }
        }
      }
    }
    if (!rt.over && rt.player?.u?.alive) loneGeneralTick(rt, { noJoin: true });   // K468（11/28 kaito2 毎時）：単騎の敵将は自分の組の真ん中へ戻るか三十m 退く（他の組へは移さない＝台本の組を崩さない）
    // P4（K410 kaito 11/20「チェックポイント式に：ピンに着いたらクリア、次のピンが出る」）：繰り引きで次の備（川の砦・狭路の砦）に着いた時と、
    //   退き口に着いた時に、その場で「済」の印と音（字なし。checkpoint_chain.js）。一つの所に一度だけ
    if (!rt.over && rt.player?.u?.alive) {
      const at = F.fleeing ? (rt.distTo(KUTSUKI) < KUTSUKI.r ? 'exit' : null) : (F.step === 2 || F.step === 4) && rt.distTo(LINES[F.line]) < LINES[F.line].r ? 'line' + F.line : null;
      if (at && !(F.cpSeen || (F.cpSeen = new Set())).has(at)) { F.cpSeen.add(at); cpCue(rt, at === 'exit' ? KUTSUKI : LINES[F.line]); }
    }
    // 11/17 owner-2（③ 退きの段の後半で本人100m 内の敵が 55→28 と薄くなる・司令塔の決め）：退く間、二十五秒ごとに数え、六十を切ったら
    //   来た道（北）の三十五歩後ろから追手の波を一つ足す（本物の上限 245 の三十手前まで・五波まで）
    // 11/18 夜50-03：殿が弱った間（kgTonoWeak）も七十m 先に波を出す owner-2 の形（7590ccef86）は、act bot 3本中1本（殿が崩れる負け・倒れ）。弱った間は波を止める形に戻すと3本とも達成（1009・858・776秒）
    if (F.betrayed && !F.ending && !rt.over && rt.player?.u?.alive && rt.t >= (F.kgTailAt || 0) && (F.kgTailN || 0) < 24) {   // 11/18 owner-2：退き口の段（fleeing）は六百秒でもまだ来ず波が一度も出なかった。離反の後の備の段から出す
      F.kgTailAt = rt.t + 20;
      const P = rt.player.u.pos; let near = 0, live = 0;
      let close = 0;
      for (const u of rt.army.units) if (u.alive && !u.gone) { live++; if (u.team !== rt.player.u.team) { const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < 100) near++; if (d < 30 && !u.fleeing) close++; } }
      // 11/18 夜50-03（act bot：波あり 3本とも川の砦で倒れ・波なし 3本中2本達成）：一の備と川の砦（F.line 0・1）では、
      //   本人の三十m 内の敵が三人以下で命が六割を越える時だけ足す。狭路の段と退き口の段は今のまま
      const me = rt.player.u, calm = close <= 3 && me.hp > (me.maxHp || 100) * 0.6;
      // 11/18 夜50-03（司令の決め：③の厚みと殿の持ちこたえを一つに）：殿が弱った間・本人が囲まれた間は、波を本人へ掛からせず、
      //   来た道の七十五m 先に槍を構えて待つ「次の隊」として立てる（指示書「20人倒しても次の隊が見える」・二組まで）。落ち着いたら待つ隊から先に掛からせる
      const weak = kgTonoWeak(F), press = !weak && (F.fleeing || (F.line || 0) >= 2 || calm);
      F.kgShow = (F.kgShow || []).filter((g) => g.count > 0 && !g.routed);
      // 待つ隊を掛からせるのは狭路の段と退き口だけ（一の備・川の砦で掛からせると act bot で殿が崩れた）
      if (near < 80 && live < 215 && press && F.kgShow.length && (F.fleeing || (F.line || 0) >= 2)) {
        const g = F.kgShow.shift();
        g.order = 'attack'; g.seekRange = 120; g.aggro = 12; g.fixed = false; g.stay = false; g._fitAt = 0;
        rt.bark('朝倉の追手がまた来るぞ！', true);
      } else if (near < 80 && live < 215 && !press && F.kgShow.length < 2 && !F.fleeing) {
        const az = P.z - 75, at = { x: kgRoadX(az), z: az };
        if (rt.world.walkable?.(at.x, at.z) !== false) {
          F.kgTailN = (F.kgTailN || 0) + 1;
          const sg = spawnEnemy(rt, { faction: 'asakura', name: '朝倉の新手', anchor: at, facing: 0, order: 'hold', seekRange: 6, aggro: 0, width: 12, morale: 85, fleeDir: { x: 0, z: -1 }, dmgMult: 0.5, speed: 2.8, formation: 'yari' },
            dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 14 }], ASAKURA));
          if (sg?.count) { sg.kgShowG = true; F.kgShow.push(sg); }
        }
      } else if (near < 80 && live < 215 && press) {
        F.kgTailN = (F.kgTailN || 0) + 1;
        const at = { x: kgRoadX(P.z - 35), z: P.z - 35 };
        if (rt.world.walkable?.(at.x, at.z) !== false) {
          const tg = enemyGroup(rt, { faction: 'asakura', name: '朝倉の新手', anchor: at,   // 11/18 owner-2（司令塔の決め）：厚み用に足した波は共通の待つ備と同じ「新手」扱い＝一太刀の床から外す（筋書きの追手は床のまま）
            facing: 0, order: 'attack', seekRange: 120, aggro: 12, width: 12, morale: 85, fleeDir: { x: 0, z: -1 }, dmgMult: 0.5, speed: 2.8 },
            dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 16 }, { type: 'gun', n: 2 }], ASAKURA));
          if (tg?.count) rt.bark('朝倉の新手だ！　槍をそろえよ！', true);
        }
      }
    }
    // 11/18 クラウド kaito2（一枚表 ⑤✕・act bot 252秒 次の備へ退く段で朝倉の先手に囲まれ倒れた）：退く段で本人が三人以上に囲まれたら、近くの味方の組（四十五m 内・二組）が駆け寄って斬り合う
    /* K365 クラウド（11/19 司令塔の決め・kaito K368「同時の数の制限なし」）：kgCrowdCap(rt) を外した */
    // 11/18 夜50-03（act bot 410秒・502秒 川の砦の段で、追って出た東 (33,44) で騎馬の追手に囲まれ倒れた）：守りの段（l1〜l3）でも同じに助ける
    if (/^(back|l)/.test(String(rt.phase || '')) && rt.player?.u?.alive && (F.kgSurT = (F.kgSurT || 0) - dt) <= 0) {
      F.kgSurT = 0.5;
      const me = rt.player.u, P = me.pos;
      let n = 0; for (const u of rt.army.units) if (u.alive && u.team === 1 && !u.fleeing && !u.isStruct && Math.abs(u.pos.x - P.x) < 5 && Math.abs(u.pos.z - P.z) < 5 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 4.5) n++;
      if (n >= 3 || (n >= 2 && me.hp < me.maxHp * 0.35)) {
        const ns = rt.army.groups.filter((g) => g.team === 0 && !g.isPlayerSquad && !g.routed && !g.civ && !g.honjin && g.count >= 4).map((g) => { const c = g.center(); return { g, d: c ? Math.hypot(c.x - P.x, c.z - P.z) : 1e9 }; }).filter((x) => x.d < 45 && x.d > 3).sort((a, b) => a.d - b.d).slice(0, 2);
        for (const { g } of ns) if (!(g._rescueT > rt.t)) { g._rescueT = rt.t + 6; g.order = 'move'; g.dest = { x: P.x, z: P.z }; g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.aggro = 12; q.seekRange = 16; }; }
      }
    }
    // 11/18 ノ三（act bot 01:24・退き口 754秒）：逃げる味方の足軽が戦場の端（176）の外 (-88,178) へ押し出された。端の二歩内へ引き戻す
    { const L = (rt.world?.def?.moveLim || 176) - 2; for (let _i4634 = 0, _a4634 = rt.army.units; _i4634 < _a4634.length; _i4634++) { const u = _a4634[_i4634]; if (!u.alive || u.gone || !u.pos) continue; if (u.pos.z > L) u.pos.z = L; else if (u.pos.z < -L) u.pos.z = -L; if (u.pos.x > L) u.pos.x = L; else if (u.pos.x < -L) u.pos.x = -L; } }
    // 11/17 owner-2（見回り：「池田勝正の備」が攻めのまま三分止まる）：広い戦場（wide_field.js）が布陣の表の池田・明智・徳川の行にも本物の備を立て、
    //   後から援軍（池田勝正の手など・KG_REINF）として来る同じ将と二重になって (-50,26) に立ち尽くした。筋書きで来る三将の行は立てない
    if (F.wide?.rows && !F.kgWideSkip) {
      F.kgWideSkip = true;
      for (const r of F.wide.rows) if (r.leaders?.some((nm) => ['池田勝正', '明智光秀', '徳川家康'].includes(nm))) {
        // 行ができた同じ瞬間に立った備は、広い戦場の外し方（despawn）と同じに消す
        if (r.g) { for (const u of r.g.units) if (u.alive && !u.gone) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } } r.g = null; F.wide.live--; }
        r.spent = true;
      }
    }
    // 11/8 一3：浅井の離反の後、朝倉の足軽が南の山（45,177）まで歩いて場の外へ出ていった。退き口（若狭への道）より南へ出た組は、
    //   その場で北へ向き直って構える（場の外へ消えない・見える敵は何かしている）
    if ((F.edgeT = (F.edgeT || 0) - dt) <= 0) {
      F.edgeT = 1;
      kgAllyReserveHold(rt);
      // K1756-77：離反の知らせと信長の一言（3.5 秒）の後、旗本が本人の脇を通って南の道へ退く（歩いて行く・消さない）
      if (F.nobuH && F.betrayed && !F.nobuSent && (F.nobuWait = (F.nobuWait || 0) + 1) >= 5) {
        F.nobuSent = true; const g = F.nobuH;
        const way = [40, 70, 100, 130].map((z) => ({ x: kgRoadX(z), z })).concat({ ...NOBU_TO }); g.speed = 4.5;
        const go = (q) => { const to = way.shift(); if (!to) { q.onArrive = null; q.order = 'hold'; q.anchor = { ...NOBU_TO }; q.dest = null; q.path = null; return; } q.order = 'move'; q.dest = to; q.path = null; q.onArrive = go; };
        go(g);
      }
      // K358（写真）：退き口（若狭への道）に着くと「織田信長」の旗本が立っていた。信長は殿を残して先に朽木越えで京へ抜けている。
      //   殿の段（川の砦）に入ったら、本人から六十 m より遠い信長の旗本を道の先へ去らせる（信長で遊ぶ時は除く）
      if (!rt.G?.lord && F.k15Shingari && !F.nobuGone) {
        const me = rt.player?.u, L = rt.army.units.find((u) => u.name === '織田信長' && u.alive && !u.gone && !u.group?.k1756Nobu);
        const g = L?.group;
        if (!L) F.nobuGone = true;
        else if (me && Math.hypot(L.pos.x - me.pos.x, L.pos.z - me.pos.z) > 60) {
          F.nobuGone = true;
          for (const u of (g ? g.units : [L])) if (u.alive && !u.gone && !u.isPlayer && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 60) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
        }
      }
      kgFrontPull(rt);
      kgReserveRoad(rt);
      kgWestValley(rt); kgIdleChase(rt);
      kgLeaderUnstick(rt);
      kgLedgeUnstick(rt);
      kgGroundRescue(rt);
      kgEastRoad(rt);
      kgNarrowHome(rt);
      for (let _i4668 = 0, _a4668 = rt.army.groups; _i4668 < _a4668.length; _i4668++) { const g = _a4668[_i4668];
        // 11/13 K103：共通の待つ備の「新手」も、この戦の寄せ（傷 0.35〜0.5 倍）と同じ重さに。峠の攻めの間に新手が十二人ずつ五組出て、
        //   素の傷で主人公を囲み、act bot が二分で倒れた（厚みは残し、殿の戦の傷の重さに揃える）。
        if (g.team === 1 && g.name === '新手' && !g.kgReserveTuned) { g.kgReserveTuned = true; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.4); }
        // 11/15 owner-2：一の備の寄せ（槍組・西の備）に退きの段で囲まれ、足軽の20ずつの傷で倒れた（act bot 312秒・7本中1本）。新手と同じ重さに
        if (g.team === 1 && (g.name === '朝倉の後続の槍組' || g.name === '朝倉の西の備') && !g.kgReserveTuned) { g.kgReserveTuned = true; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.35); }   // 11/18：0.5 でも一の備の終わりに一打29〜34の傷で倒れた（312秒）。段の寄せ（0.35）と同じに
        // 11/18 見回り（クラウド kaito2）：川の砦で東の追手・騎馬の追手に囲まれ、一打29〜34で倒れた（act bot 399秒・3本中1本）。隊どうしの重さは残し、本人に当たる時だけ0.4倍まで
        if (g.team === 1 && g.dmgMultPlayer == null) g.dmgMultPlayer = Math.min(g.dmgMult ?? 1, 0.4);
        if (g.team !== 1 || !g.count || g.routed || g.order === 'flee' || g.kgFlank) continue;
        const c = g.center?.();
        if (!c || c.z < 150) continue;
        // 退き太鼓の一時停止が解けても、古い追撃の下知を復元しない。
        g.edgeHeld = true; g.noAI = true; g.kgPause = null; g.path = null;
        g.order = 'hold'; g.dest = null; g.onArrive = null; g.focus = null;
        g.anchor = { x: Math.max(-70, Math.min(70, c.x)), z: 146 }; g.facing = Math.PI;
        // 追撃の縦隊を北へ向けたままだと後列が南の場外へ伸びる。短い槍列で道を守る。
        g.formation = 'yari'; g.roadColumn = false; g._routeCols = 0; g._slotFit = null;
        // 共通の回り込みで下知を替えず、守る兵も近くの相手だけに応戦する。
        g.aggro = Math.min(g.aggro || 0, 12); g.seekRange = Math.min(g.seekRange || 12, 12);
      }
    }
    F.clothTime.value = rt.world.time;
    F.clothWind.value = Math.min(1.8, WIND_STATE.gust);
    F.clothMotion.value = S.reduceMotion ? 0 : 1;
    const p = rt.player.u.pos;
    KIT.backTick(rt);
    if (!F.ending) this.tickProg(rt, dt);
    pursuersTick(rt);
    k15Hasami.tick(rt, dt);
    kgGoalList(rt);
    // 総大将の義景・長政は後方の本陣で座ったまま（前へ寄せない。kaito 一2）
    for (const g of [F.yoshikage, F.nagamasa]) if (g && (g.order !== 'hold' || g.aggro)) {
      g.order = 'hold'; g.aggro = 0; g.seekRange = 0; g.path = null;
      g.anchor = g === F.yoshikage ? { x: -8, z: -160 } : { x: 46, z: 172 };
    }
    // 11/18 夜50-03（probe：景健の旗本が追手の道行き path に替えられ、狭路の砦で本人と斬り合った＝討たれない将が前に出る）：景健は川向こうで差配するだけ
    { const g = F.kagetake; if (g && g.count && (g.order !== 'hold' || g.path)) { g.order = 'hold'; g.path = null; g.dest = null; g.onArrive = null; g.aggro = 0; g.seekRange = 0; g.focus = null; g.anchor = { x: 14, z: -8 }; } }
    retreatFieldTick(rt);
    kgStragglers(rt);
    // 近づいて実兵になった主力も、殿へ反転せず道を退く。
    for (let _i4708 = 0, _a4708 = rt.army.groups; _i4708 < _a4708.length; _i4708++) { const g = _a4708[_i4708];
      if (g.kgMarch) continue;
      for (let ui = 0, us = g.units; ui < us.length; ui++) if (us[ui].wkFrom?.A.kgRetreat) {
        g.kgMarch = true; retreatGroup(rt, g, -70, 174, Math.PI, 'column'); break;
      }
    }
    woundedRetreatTick(rt);
    messengerTick(rt);
    kgReinforceTick(rt);
    kgContactTick(rt, dt);
    // 総大将の義景は北の奥の本陣に座ったまま（一2。共通の掛かれの下知で前へ出さない）
    const Y = F.yoshikage;
    if (Y && Y.order !== 'hold') { Y.order = 'hold'; Y.anchor = { x: -8, z: -160 }; Y.aggro = 0; Y.seekRange = 0; }
    const pct = this.retreatPct(rt);
    // 織田の主力：道を南西へ退き、朽木の方で見えなくなる
    const k = pct / 100;
    for (let i = 0; i < F.main.length; i++) {
      const a = F.main[i];
      const t = Math.min(1, Math.max(0, k * 1.4 - i * 0.05));
      // 11/5 kanegasaki_re：主力はもう若狭への道の先（退き口より先）。助けに戻る味方の出る所と重ねない
      // 11/10 kanegasaki_spec_1109「取り残される」：初めは道の後ろに大勢、退くほど遠くの旗だけ、最後は殿だけ
      const u = -0.3 + i * 0.08 + t * 1.0;
      moveDA(rt, a, -70 - 80 * u, 176 + 80 * u);
      if (t >= 1) a.out = true;
      // 11/5 kanegasaki_re（九5）：軽い作りは本人から九十m より遠い時だけ描く（近くで絵を見せない）
      a.m.visible = !a.out && Math.hypot(a.x - p.x, a.z - p.z) > 90;
    }
    // 北の列は南へ、東の列は疋田の道の入口に留まる。殿の実兵の列へ遠景を重ねない。
    for (let i = 0; i < F.host.length; i++) {
      const a = F.host[i];
      a.m.visible = Math.hypot(a.x - p.x, a.z - p.z) > 90;
      if (i === 2) continue;
      // 見続けても寄せは止まらない。列ごと道へ寄り、殿の北から追う。ただし本人から百十m より先へは寄らない
      const speed = F.fleeing ? 3.3 : 1.8;
      const z = Math.min(p.z - 110, F.fleeing ? Math.max(LINES[F.line].z - 42, p.z - 22) : LINES[F.line].z - 42, a.z + dt * speed);
      let x = a.x;
      for (let j = 0; j < ROAD.length - 1; j++) {
        const b = ROAD[j], c = ROAD[j + 1];
        if (z < b[1] || z > c[1]) continue;
        const lane = b[0] + (c[0] - b[0]) * (z - b[1]) / (c[1] - b[1]) - (i === 1 && !F.fleeing ? 8 : 0);
        x += Math.max(-dt * speed, Math.min(dt * speed, lane - x));
        break;
      }
      moveDA(rt, a, x, z);
    }
    if (F.ending || !rt.player.u.alive) return;
    if (!F.woundAdvice && rt.player.u.hp < rt.player.u.maxHp * 0.55) {
      F.woundAdvice = true; rt.bark('傷が深いぞ。追手に槍を向け、味方の備へ下がれ', true);
    }
    // 主力の列へ追手が取り付いたままなら、時間だけで退去を成功にしない。
    let caught = false;
    for (let _i4759 = 0, _a4759 = rt.army.units; _i4759 < _a4759.length; _i4759++) { const u = _a4759[_i4759];
      // 後送中・離脱済みの兵の座標だけで、主力が襲われたことにしない。
      if (u.team !== 1 || !kgActive(u)) continue;
      for (const a of F.main) if (!a.out && Math.hypot(u.pos.x - a.x, u.pos.z - a.z) < 9) { caught = true; break; }
      if (caught) break;
    }
    F.breachT = caught ? (F.breachT || 0) + dt : 0;
    if (!rt.G.lord && caught && !(F.breachWarnAt > rt.t)) { F.breachWarnAt = rt.t + 8; rt.bark('追手が主力の列へ！　味方と退き道を守れ！', true); }
    if (!rt.G.lord && !F.fleeing && F.breachT > 23) { this.lose(rt, '追手が主力の列へ取り付き、退き道を守れなかった'); return; }
    // 離反前の攻めは信長でも進める。殿の崩壊や退却は急報の後から判定する。
    if (!F.betrayed && F.k15Kosen === 'on') {
      // 殿の鉄砲は攻めの段に加わらない。自動の攻め号令で固定の持ち場へ
      // 詰め寄り続けず、開幕に選んだ横備えから先手を援護する。
      if (F.gunsEast.order === 'attack') F.gunsEast.order = 'hold';
      depthTick(rt, dt); k15Kosen.roadHold(rt); return;
    }
    if (rt.G.lord) { this.lordTick(rt, dt); return; }
    if (F.fleeing) { this.fleeTick(rt); return; }
    let ready = 0;
    for (let gi = 0; gi < F.tono.length; gi++) for (let ui = 0, us = F.tono[gi].units; ui < us.length; ui++) if (kgActive(us[ui])) ready++;
    let initial = 0;
    for (const g of F.tono) initial += g.initial || 0;
    F.rearguardReady = ready; F.rearguardInitial = initial;
    // K365 クラウド（11/18 act bot 657秒の負け・描かずの通し）：援軍・退いて来た味方が加わるたびに initial が増え（62→121）、
    //   殿の生き残り三十五〜四十八人でも「崩れ」の線（二割五分＝三十人）すれすれになり、本人が無傷でも退き口で負けた。
    //   線は割合のまま、人数の上限を置く（知らせ三十六人・崩れ二十人）
    const warnN = Math.min(Math.ceil(initial * 0.4), 36), breakN = Math.min(Math.ceil(initial * 0.25), 14);   // 11/19 中学生 bot 693秒：二十人でも退き口で崩れ扱い→十四人
    // 急な大損害でも、知らせてから十五秒は立て直す猶予を残す。
    if (ready < warnN && F.collapseWarnAt === undefined && kgRally(rt, F.line, 0.6)) { /* 散った味方が加わった。崩れの知らせは出さない */ }
    else if (ready < warnN && F.collapseWarnAt === undefined) {
      F.collapseWarnAt = rt.t;
      const withdrawing = F.step === 2 || F.step === 4;
      rt.bark(withdrawing
        ? `備が崩れる！　${LINES[F.line].mark}の旗で味方と合流せよ`
        : '備が崩れかけている。味方の槍列の後ろで追手を止めよ', true);
    }
    // 12/28 K1756-77（遊び手 POSLOG：崩れの前の百秒、本人は札どおり狭路の砦に立ち二十五 m 内の敵 0、殿の組は四十五 m 先で削られて崩れた＝
    //   札どおり立つと殿が見殺しになる作りの食い違い）：?k1756o1=1 の時、守りの段（dpOn）で殿の兵が知らせの線（四割）を割り、本人が殿の組から三十 m より遠い間は、
    //   新しい印は足さず、今ある守りの段の行き先のピン（'dp'）を、旗から百二十 m 内で朝倉の寄せと一番多く斬り合っている殿の組（同じなら旗に近い組）へ移す（名は同じ旗の名）。
    //   殿の組の三十 m 内は旗の内と数える（下の away）。条件が消えたらピンを旗へ戻す（崩れの物差しと期限は同じ）。
    //   （前の版は「戦える兵の一番多い組」を選び、旗から六十五 m 離れて立つ組を指した＝外した）
    if (K1756O1 && !F.fleeing) {
      const L = F.k1756DpL;
      let best = null, bf = 0, bd = 1e9;
      if (ready < warnN && F.dpOn && L) for (const g of F.tono) {
        if (!g?.count || g.routed) continue;
        const c = g.center?.(); if (!c) continue;
        const dL = Math.hypot(c.x - L.x, c.z - L.z); if (dL > 120) continue;
        let f = 0;
        for (const e of rt.army.units) if (e.alive && e.team === 1 && !e.isStruct && !e.fleeing && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < 15) f++;
        if (f > bf || f === bf && f > 0 && dL < bd) { bf = f; bd = dL; best = g; }
      }
      if (best && bf < 3) best = null;   // 斬り合いの無い組へは移さない
      const cur = F.k1756TonoMark, pp = rt.player.u.pos;
      const tgt = cur && ready < warnN && cur.count && !cur.routed ? cur : best;
      const c = tgt?.center?.();
      const want = !!c && (tgt === cur || Math.hypot(pp.x - c.x, pp.z - c.z) > 30);
      if (want && cur !== tgt) { F.k1756TonoMark = tgt; F.k1756PinN = (F.k1756PinN || 0) + 1; rt.marker('dp', () => (F.k1756TonoMark?.count ? F.k1756TonoMark.center() : L), L.mark, { h: 2, guideAlways: true }); }
      else if (!want && cur) { F.k1756TonoMark = null; if (F.dpOn && L) rt.marker('dp', L, L.mark, { h: 2, guideAlways: true, hideNear: L.r, hideOnArrival: true }); }
    }
    if (ready < breakN) {
      if (rt.t - F.collapseWarnAt >= 15) { F.k1756TonoMark = null; this.collapse(rt); return; }
    } else if (ready >= warnN) F.collapseWarnAt = undefined;
    // 開幕は向かう旗を示し、着いたら守る下知へ替える。段や使番を増やさない。
    if (F.betrayed && !F.dpOn && !F.strayed && F.step <= 1) {
      const reached = rt.distTo(LINES[0]) < LINES[0].r + (F.firstLineReached ? 2 : 0);
      if (F.firstLineReached !== reached) {
        F.firstLineReached = reached;
        rt.obj('stay', reached ? '一の備の旗のそばで槍をそろえよ' : '一の備の旗へ進め', 'order', true);
        if (reached) rt.objProgress('stay', '味方の槍列に加わり、峠道へ槍を向ける');
      }
    }
    // 敵の歩み（約毎秒二〜三歩）を見て、斬り合いより十秒ほど前に構えを促す。
    if (!(F.guardScanAt > rt.t) && F.step % 2 === 1) {
      F.guardScanAt = rt.t + 0.5;
      if (F.guardWarnLine !== F.line && rt.army.nearestEnemy(rt.player.u, 34, u => kgActive(u) && !u.isStruct && u.type !== 'dummy')) {
        F.guardWarnLine = F.line;
        rt.bark('敵が来るぞ。味方の槍列の後ろで構えよ', true);
      } else if (!F.enemyVoice[F.line]) {
        // 実際に近くへ来た無名の将だけが叫ぶ。史料で不明な将名を補わない。
        const foe = rt.army.nearestEnemy(rt.player.u, 24, u => kgActive(u) && u.type === 'busho');
        if (foe && sightPoint(rt, foe.pos)) {
          F.enemyVoice[F.line] = true;
          rt.say(foe.name, F.line === 0 ? '横の道へ回れ！　織田の退き道を断て！' : '織田の殿を崩せ！　逃がすな！', 2.8);
        }
      }
    }
    depthTick(rt, dt);
    if (F.fleeing || F.ending) return;
    if (F.dpOn) {
      // 大損害の判定は段の間も共通して行う。
      let tono = 0, tono0 = 0;
      for (let _i4827 = 0, _a4827 = F.tono; _i4827 < _a4827.length; _i4827++) { const g = _a4827[_i4827]; tono += g.count; tono0 += g.initial || 0; }
      if (tono <= Math.round(tono0 * 0.4) && !F.tonoWarn) { F.tonoWarn = true; rt.bark('殿が崩れかけている！　踏みとどまれ！', true); }
      rt.objProgress('main', F.breachT > 0 ? '追手が味方に迫る。退き道を守れ' : F.kino.count < F.kino.initial * 0.45 ? '木下勢が危ない。旗のそばで追手を止めよ' : '主力が退くまで、砦の柵で朝倉の追手を止める');
      return;
    }
    if (F.step !== 2 && F.step !== 4) rt.objProgress('main', '主力が退くまで、いまの備の旗の周りを守る');
    // 持ち場を離れて北へ深追いしたか
    const L = LINES[F.line];
    const ahead = L.z - p.z;
    if ((F.step === 1 || F.step === 3 || F.step === 5) && ahead > 38 && !F.strayed) {
      F.strayT = (F.strayT || 0) + dt;
      if (F.strayT > 4) { F.strayed = true; rt.violation('殿の持ち場を離れて深追いした', ['木下藤吉郎', '深追いするな！　備の旗へ戻り、追手を止めよ！']); rt.objFail('stay'); }
    } else F.strayT = 0;
    // 退く途中：自分が次の備に着いたか
    if (F.step === 2 || F.step === 4) {
      const d = Math.hypot(p.x - L.x, p.z - L.z);
      lineGather(rt, L);
      if (d < L.r) {
        if (F.lineWaitStart === undefined) F.lineWaitStart = rt.t;
        if (!F.lineWaitShown) {
          // 本人が旗へ着いた事は、その場で分かる。使番の到着を待たない。
          rt.obj('main', `${L.mark}で追手を止めよ`, 'main', true);
          rt.obj('back', `${L.mark}の旗で追手へ槍を向けよ`, 'order', true);
          F.lineWaitShown = true;
        }
        rt.objProgress('main', F.lineWaiting || '旗の下で組と共に追手を止めよ');
      } else {
        F.lineWaitStart = undefined;
        if (F.lineWaitShown) {
          rt.obj('main', `味方と${L.mark}の旗へ退け`, 'main', true);
          rt.obj('back', rt.squad.length ? `組を連れて${L.mark}へ退け` : `${L.mark}へ退け`, 'order', true);
          F.lineWaitShown = false;
        }
      }
      rt.objProgress('back', d < L.r ? F.lineWaiting || '旗の下で組と共に追手を止めよ' : `次の備まで あと${Math.ceil(retreatDistance(rt, L) )}m。組と退け`);
      // 11/7 kaito 九2：旗で長く待たせない。着いて十秒たてば、遅れた味方を待たずに次の追手が来る（遅れた者は歩いて合流する）。
      if (d < L.r && !F['in' + F.line] && (F.lineReady || rt.t - F.lineWaitStart > 10)) {
        F['in' + F.line] = true;
        rt.objDone('back'); rt.objRemove('back'); rt.unzone('line'); rt.unmark('line');
        rt.award((t) => t.side.push(`${L.name}へ退いた`), `${L.name}へ退いた`);
        rt.say('木下藤吉郎', '備を立て直せ。槍先を追手へ向けよ！', 2.5);
        if (F.line === 1) this.wave2(rt); else this.wave3(rt);
        return;
      }
      // K365 クラウド（11/19 中学生 bot 300秒）：初めての人が西の谷へ迷い込み、九十秒で「退き道を断たれた」の負けになった。
      //   六十秒で組頭が旗の向きを呼び、負けは百五十秒まで待つ
      if (rt.t - F.stepT > 60 && d >= L.r && !F['lost' + F.line]) { F['lost' + F.line] = true; rt.say('組頭', `${L.mark}の旗へ退き、味方と合流せよ！`, 3); }
      if (d >= L.r) kokugen(rt, 150 - (rt.t - F.stepT));   // 刻限の赤い線（kokugen.js）
      if (rt.t - F.stepT > 150 && d >= L.r) { this.lose(rt, '次の備へ退けず、朝倉の追手に退き道を断たれた'); return; }
      // 旗に着いた本人を退き遅れにしない。合流が止まった場合は実際の理由で決着する。
      if (F.lineWaitStart !== undefined &&
        (rt.t - F.lineWaitStart > 60 && rt.t - F.lineProgressAt > 45 || rt.t - F.lineWaitStart > 150)) {
        this.lose(rt, '次の備に味方が集まらず、殿を立て直せなかった'); return;
      }
      if (rt.t - F.stepT > 30 && d > L.r + 20 && !(F.lateT > rt.t)) {
        F.lateT = rt.t + 12;
        rt.bark(`${L.name}へ急げ！　取り残されるぞ`, true);
        // 取り残されると組の士気が落ち、藤吉郎が使番をよこして呼び戻す
        for (const g of rt.squadGroups || []) g.morale = Math.max(10, (g.morale || 0) - 8);
        if (!F['late' + F.line]) { F['late' + F.line] = true; messengerOrder(rt, rt.player.u, '使番', HI(rt) ? `木下殿の下知！　隊と${L.mark}へ急がれよ！` : `木下様の下知じゃ！　組頭と${L.mark}へ急げ！`); }
      }
    }
    if (F.step === 1) {
      const all = F.w1.filter((g) => !gone(g));
      // 11/5 kanegasaki_re（九2）：先手が一の備に届いて当たってから数える（来ないまま次へ進めない）
      const hit = F.contactAt?.[0];
      if (hit != null && ((F.w1.length >= 2 && !all.length) || rt.t - hit > 16) || rt.t - F.stepT > 50) this.deep(rt, 'A');   // K365 クラウド 11/19 司令塔「待つだけの間を詰めて12分以内に」：接敵待ち 80→50 秒
      // 東の追手。隊が弱れば崩れて退く
      if (F.w1[1] && !F.w1[1].kgPending && F.w1[1].count < 7) { F.w1[1].noRout = false; F.w1[1].morale = Math.min(F.w1[1].morale, 20); }
    }
    if (F.step === 3) {
      // 騎馬の追手が川の砦に届いて当たってから数える
      const hit = F.contactAt?.[1];
      if (hit != null && (F.w2.every(gone) || rt.t - hit > 14) || rt.t - F.stepT > 65) this.deep(rt, 'B');   // 75→65（50 では騎馬と渡りの寄せが重なり act が川の砦で倒れた）
    }
    if (F.step === 5) {
      rt.objProgress('main', '狭路の砦で追手を止め、退く合図を待て');
      // 追手の本隊。隊が弱れば崩れて退く
      if (!F.w3[0].kgPending && F.w3[0].count < 8) { F.w3[0].noRout = false; F.w3[0].morale = Math.min(F.w3[0].morale, 20); }
      // 本隊の寄せを凌いだら（あるいは長く持ちこたえたら）、狭路の追い討ちの段へ。済めば退き口成る
      const hit = F.contactAt?.[2];
      if (hit != null && ((F.w3more && !F.w3pending && F.w3.every(gone)) || rt.t - hit > 18) || rt.t - F.stepT > 45) this.deep(rt, 'C');   // 55→45
      else if (F.w3.length >= 2 && F.w3.every(gone) && !F.w3more) {
        // 早く崩しすぎたら、もう一押しが来る
        F.w3more = true; F.w3pending = true;
        rt.after(6, () => {
          F.w3pending = false;
          if (F.ending || F.step !== 5 || F.dpOn) return;
          const g = enemyGroup(rt, { faction: 'asakura', name: '朝倉の後続', anchor: { x: 0, z: -20 }, facing: 0, order: 'attack', seekRange: 140, aggro: 12, width: 12, morale: 75, fleeDir: { x: 0, z: -1 }, dmgMult: 0.45, speed: 2.8 },
            dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }, { type: 'bow', n: 2 }], ASAKURA));
          F.w3.push(g);
          rt.say('木下藤吉郎', '怯むな！　後ろの味方を守り、追手を止めよ！', 3);
        });
      }
    }
  },

  // 信長で遊ぶ時：殿の戦いは後ろで続き、信長は旗本と若狭へ向かう道へ退く。追手の騎馬が道を追ってくる
  lordTick(rt, dt) {
    const F = rt.flags, p = rt.player.u.pos;
    const d = Math.hypot(p.x - KUTSUKI.x, p.z - KUTSUKI.z);
    rt.objProgress('main', d < KUTSUKI.r ? '残った旗本と若狭への道を守る' : `退き道まで あと${Math.ceil(retreatDistance(rt, KUTSUKI) )}m`);
    if (d >= KUTSUKI.r || !this.escortReady(rt, true)) return;
    F.ending = true;
    rt.setPhase('end'); rt.unmark('kutsuki'); rt.unzone('kutsuki');
    rt.objDone('main'); rt.tracker.main = true;
    rt.award((t) => { t.main = true; }, '旗本と若狭へ退いた');
    rt.banner('若狭へ退く', '若狭の山道から朽木を越え、京へ向かう');
    this.epilogue(rt);
    rt.player.u.invuln = true; rt.finish({ scriptedEnd: true }, 11);
  },

  escortReady(rt, lord = false) {
    const F = rt.flags;
    let initial = 0, alive = 0, near = 0;
    for (let side = 0; side < 2; side++) {
      const groups = side === 0 ? (lord ? rt.squadGroups : F.tono) : (lord ? null : rt.squadGroups);
      if (!groups) continue;
      for (const g of groups) {
        initial += g.initial || 0;
        for (const u of g.units) if (kgActive(u)) {
          alive++;
          if (Math.hypot(u.pos.x - KUTSUKI.x, u.pos.z - KUTSUKI.z) < 30) near++;
        }
      }
    }
    // 任務失敗後は残兵全員の合流を待つ。七人残れば七人を集める。
    // 11/15 owner-2：道で重なって動けない組（退いて来た味方 12人が (9,115)）が一つあると、全員の合流を永く待って時切れになった（act bot 1260秒）。
    //   使番の退けを三度重ねても届かない時は、八割五分の合流で終える
    if (!lord && !F.exitReady) return (F.exitRegroups || 0) >= 3 ? near >= Math.ceil(alive * 0.85) : near === alive;
    const gens = lord ? [] : kgGenerals(rt);
    // 未合流の援軍は一覧に入らないため、人数も確かめて三将を省かない。
    if (!lord && (gens.length !== 3 || gens.some(e => !e.u.alive || e.u.gone))) return false;
    if (lord) return alive > 0 && near >= Math.ceil(alive * 0.6);
    // 11/10 関所（kanegasaki_spec_1109「全員は逃げられない・十人ほどが残って止める」）：殿を果たした後は兵の六割を待たない。
    //   三将が退き口へ着けば終える（残った兵の数は結果の生還の数で見せる）。前は組の六割が揃わず百五十秒で負けていた。
    // 11/15 owner-2：三将の旗が退き口の手前の道で止まり、240秒の期限で「合流が間に合わず」になった（act bot 6本中2本）。使番の退けを三度重ねた後は六十歩で合流とみなす
    // 12/03 クラウドわ（K582 一戦の長さ）：本人が退き口に着いた後、三将の旗が道を歩いて来るのを八十九秒待った（act bot --mobile 715→804秒）。
    //   本人が退き口で三十秒守った後も六十歩で合流とみなす（続きの段の間も三将は退き口へ歩き続ける）
    const reach = (F.exitRegroups || 0) >= 3 || F.exitWaitStart !== undefined && rt.t - F.exitWaitStart > 30 ? 60 : 30;
    return gens.every(e => Math.hypot(e.u.pos.x - KUTSUKI.x, e.u.pos.z - KUTSUKI.z) < reach);
  },

  onKill(rt, v, k) {
    const F = rt.flags;
    // 民や建物・置き物の破壊を、両軍の戦闘員の損害や殿の手柄へ混ぜない。
    if (v.civ || v.isStruct || v.type === 'dummy' || (v.team !== 0 && v.team !== 1)) return;
    if (v.team === 1) F.ek = (F.ek || 0) + 1; else F.ak = (F.ak || 0) + 1;
    const L = LINES[F.line];
    // 深追いの首取りではなく、旗を守った自分と組の働き。各備で一度だけ。
    if (!rt.G.lord && !F.ending && !F.fleeing && F.step % 2 === 1 && !F.breachT &&
      v.team === 1 && !v.isStruct && !v.civ && k && (k.isPlayer || k.isSub) &&
      Math.hypot(rt.player.u.pos.x - L.x, rt.player.u.pos.z - L.z) < L.r + 8 &&
      Math.hypot(v.pos.x - L.x, v.pos.z - L.z) < L.r + 12 && !F.meritDone[F.line]) {
      F.lineMerit[F.line]++;
      if (F.lineMerit[F.line] >= 3) {
        const line = F.line;
        F.meritDone[line] = true;
        // 追手を押し返した間に列が進む。三つの備でも合計二十四秒まで。
        F.prog = Math.min(RETREAT_T, (F.prog || 0) + 8);
        rt.award(t => t.side.push(`${L.mark}で退く味方を守った`), '退く味方を守った');
        rt.after(1.5, () => {
          if (F.ending || F.fleeing || F.line !== line || F.step % 2 !== 1) return;
          rt.say(line === 1 && F.ikedaU?.alive && F.tono.includes(F.ikeda) ? '池田勝正' : '木下藤吉郎', line === 0 ? '荷駄の列が進んだぞ！　追手を通すな！' : line === 1 ? '手負いが川岸を離れた！　砦の守りを緩めるな！' : '最後の列が山道へ入る！　狭路を守り抜け！', 3);
        });
      }
    }
    if (v.type === 'busho' && v.team === 1) {
      if (!(k && k.isPlayer)) rt.banner(`${v.name}、討死`, '追手の旗が倒れた');
      if (v.group) { v.group.noRout = false; v.group.morale -= 35; }
    }
  },
  onRout(rt, g) {
    const F = rt.flags;
    if (rt.over || F.ending || !sightPoint(rt, g.center()) || g.team !== 1 || g._routSaid || rt.t < (rt.flags.routSayT || 0)) return;
    g._routSaid = true; rt.flags.routSayT = rt.t + 8;   // 隊ごとに一度・間を 8 秒（崩れて立て直す隊が同じ一言を繰り返さない。10/2）
    rt.say('足軽', `${g.name}が退いていくぞ！`, 2.5);
  },
};

// 殿と追手の配分は仮の目安。見える兵の死傷を全軍へ固定倍率で掛けない。
// 11/6 kaito 九3・十二1：両軍の今の数の棒は史実の規模（織田・徳川およそ三万が退き、朝倉の追手およそ二万）。
//   戦場で討たれた兵一人を二十人分として減らす（退き口の損害は諸説で千三百〜二千余。docs/battle_learn/kanegasaki.md）。
// 11/6 kanegasaki_re（BQ「両軍の兵の数が減っていくのが見える」）：討たれた数に加え、殿が追手と当たっている間の見えない所の損（lossA・lossB）も減らす。
kanegasaki.force = (rt) => {
  const F = rt?.flags || {};
  return { a: Math.max(0, Math.round(30000 - (F.ak || 0) * 20 - (F.lossA || 0) * 3)), a0: 30000, b: Math.max(0, Math.round(20000 - (F.ek || 0) * 20 - (F.lossB || 0) * 3)), b0: 20000 };
};
// 11/15 K327：軍議の図の隊（docs/fujin/kanegasaki.md の表どおり。兵数は仮の数）。以前は印が四つだけだった。
kanegasaki.introFujin = [
  { team: 0, name: '木下藤吉郎', x: 8, z: -34, men: 1000 }, { team: 0, name: '池田勝正', x: 2, z: 32, men: 1500 },
  { team: 0, name: '明智光秀', x: -22, z: 102, men: 500 }, { team: 0, name: '徳川家康', x: -30, z: 128, men: 5000 },
  { team: 0, name: '織田信長', x: -36, z: 162, men: 3000 }, { team: 0, x: -34, z: 140, men: 800 },
  { team: 1, name: '朝倉景健', x: -14, z: -150, men: 6000 }, { team: 1, x: -4, z: -168, men: 6000 },
  { team: 1, x: 78, z: -24, men: 4000 }, { team: 1, name: '朝倉義景', x: -8, z: -160, men: 3000 },
];
// 12/13 クラウドか：途中で初めて出る名のある将五人を支度で作り置く（army_reserve.js warmNamedLater・姿の指定は出る所と同じ）。?k1213kg=0 で前
kanegasaki.namedLater = !K1213KG ? [] : [
  ...[['朝倉景健', {}], ['朝倉の侍大将', { haori: 0x5a4020 }], ['朝倉の騎馬武者', { haori: 0x5a4020 }]].map(([name, x]) => ({ type: 'busho', team: 1, faction: 'asakura', o: { ...ASAKURA, name, invuln: name === '朝倉景健', horse: true, hat: 'kabuto_m', ...x } })),
  { type: 'busho', team: 0, faction: 'oda', o: { name: '森可成', invuln: true, horse: true, hat: 'kabuto_m', flag: 'tsuru' } },
  { type: 'samurai', team: 0, faction: 'oda', o: { ...ODA, name: '池田勝正', invuln: true, horse: true, hat: 'kabuto_m' } },
];
kanegasaki.namedKeepMax = 5;
kanegasaki.sides = { a: { name: '織田・徳川の軍', mon: 'oda' }, b: { name: '朝倉の追手', mon: 'asakura' } };
kanegasaki.holdUnstack = true;   // 11/18 え：act bot 587秒 l3 (15,107) 味方の新手11人が hold のまま一点に重なる★★。共通の渦の散らしを使う
// 右上の目標の並び（①〜⑤を最初から全部・果たした物に✓・今の物を明るく）。字が変わる時だけ書く。
// 11/7 kaito 九3：敵の兵には一人残らず頭上に赤い▼。共通の印（近い四人まで）は止め、この戦では見える敵全員に付ける。
//   印は使い回しの DOM 一揃い。見通しは五分の一秒ごと、位置は毎コマ。遠いほど小さく。
const KG_FOE_SIGN_R = 120, KG_FOE_SIGN_N = 250, kgSignV = new THREE.Vector3();
// 人の準備中や表示の切替中は、竿や印だけを先に見せない。
function kgSignDrawn(u) {
  if (!u.mesh?.parent || u.camHidden || u.humanPending || u._formHid) return false;
  // 遠景の束で描く兵は、元の個別の形だけを隠す。親の場面が隠れた時は印も消す。
  if (!u.imp && u.mesh.visible === false) return false;
  for (let p = u.mesh.parent; p; p = p.parent) if (p.visible === false) return false;
  // 詳細な人を休ませても、表示中の軽い胴があれば敵の印を残す。
  // 人の控えが存在するだけで戻らない（dropHuman・支度の先読みで起きる）。
  if (kgPartDrawn(u.human?.root, u.mesh)) return true;
  // 全身の準備がまだ無い兵は、旗の親だけ見えていても表示済みにしない。
  // 軽い兵への切替中も、代わりの胴が実際に戻ってから印を出す。
  if (u.vatOn || u.efuda || u.imp) return true;
  return kgPartDrawn(u.body, u.mesh);
}
// 体そのものだけでなく、兵につながる途中の部品も表示中か確かめる。
// 非表示の控えや、場から外した体の親が残っていても印を浮かせない。
function kgPartDrawn(part, mesh) {
  if (!part || part.visible === false) return false;
  for (let p = part.parent; p; p = p.parent) {
    if (p.visible === false) return false;
    if (p === mesh) return true;
  }
  return false;
}
// 頭上だけが斜面や柵を越えても印を浮かせない。体の見通しを地面と壁で確かめる。
function kgSignSeen(rt, u) {
  const a = rt.camera.position, W = rt.world, by = u.pos.y + (u.mounted ? 2.2 : 1.2);
  // 五ｍ間隔では細い尾根の両側だけを調べ、陰の兵に印が浮いていた。
  const d = Math.hypot(u.pos.x - a.x, u.pos.z - a.z), steps = Math.max(2, Math.min(128, Math.ceil(d)));
  // 敵の位置も含める。最後の一歩を省くと、描く土に胴が埋まっても印だけ残る。
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    // 低画質の斜面は歩行用の補間と高さが違う。実際に描く土で体が隠れるか調べる。
    if (drawGroundAt(W, a.x + (u.pos.x - a.x) * t, a.z + (u.pos.z - a.z) * t) > a.y + (by - a.y) * t - 0.2) return false;
  }
  // 地形の陰に加え、描画と同じ霧・硝煙・土煙で姿が隠れた兵も透視しない。
  return sightPoint(rt, u.pos, KG_FOE_SIGN_R, true, u.mounted ? 2.2 : 1.2);
}
function kgFoeSigns(rt) {
  const root = rt.hud?.root, F = rt.flags;
  if (!root) return;
  let els = F.foeSignEls;
  if (!els || !F.foeSignBox?.isConnected) {
    const box = F.foeSignBox = document.createElement('div');
    box.id = 'kg-foe-signs'; box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:1';
    els = F.foeSignEls = [];
    for (let i = 0; i < KG_FOE_SIGN_N; i++) {
      const e = document.createElement('i');
      e.style.cssText = 'position:absolute;left:-9px;top:-16px;width:0;height:0;border-left:9px solid transparent;border-right:9px solid transparent;border-top:16px solid #e2311d;filter:drop-shadow(0 0 1px #1c0603) drop-shadow(0 1px 1px rgba(0,0,0,.8));transform-origin:50% 100%';
      e.hidden = true; box.appendChild(e); els.push(e);
    }
    root.appendChild(box); F.foeSignKey = {};
  }
  const me = rt.player.u, cam = rt.camera;
  const off = rt.over || F.ending || !me.alive || rt.hud.introWaiting || rt.player.camShot || rt.hud.bigmap || root.classList.contains('photo');
  let n = 0;
  if (!off) {
    cam.updateMatrixWorld();
    const a = cam.position, W = VIEW.w, H = VIEW.h;
    const view = cam.matrixWorldInverse.elements, projection = cam.projectionMatrix.elements;
    // 印は全員分あるため距離順の一覧は作らない。投影は毎コマ、重い見通しは兵ごとに控える。
    // 視点の向きだけが変わっても地形との間の線は変わらない。画面の内外だけ今の行列で調べる。
    for (let i = 0, units = rt.army.units; i < units.length && n < els.length; i++) {
      const u = units[i];
      if (u.team === me.team || u.team > 1 || !u.alive || u.dying || u.gone || u.downed || u.woundOut || u.isStruct || u.civ ||
        u.type === 'dummy' || u.type === 'porter' || !kgSignDrawn(u)) continue;
      const d2 = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
      if (d2 > KG_FOE_SIGN_R * KG_FOE_SIGN_R) continue;
      // 胴が画面外へ出た時も、以前の「見える」を使って頭上だけに印を残さない。
      const h = u.mounted ? 2.2 : 1.2, y = u.pos.y + h;
      const vx = view[0] * u.pos.x + view[4] * y + view[8] * u.pos.z + view[12];
      const vy = view[1] * u.pos.x + view[5] * y + view[9] * u.pos.z + view[13];
      const vz = view[2] * u.pos.x + view[6] * y + view[10] * u.pos.z + view[14];
      if (vz >= -cam.near || Math.abs(vx * projection[0]) > -vz || Math.abs(vy * projection[5]) > -vz) continue;
      kgSignV.set(u.pos.x, u.pos.y + (u.mounted ? 3.3 : 2.35), u.pos.z).project(cam);
      if (kgSignV.z < -1 || kgSignV.z > 1 || Math.abs(kgSignV.x) > 1 || Math.abs(kgSignV.y) > 1) continue;
      const fresh = u._kgSignKey !== F.foeSignKey;
      // 隠れた兵の答えも控える。視点か兵が半ｍ動けば、期限前でもその兵を調べ直す。
      if (fresh || u._kgSignHeight !== h || rt.t >= u._kgSignAt || rt.t < u._kgSignAt - .25 ||
        (a.x - u._kgSignCX) ** 2 + (a.y - u._kgSignCY) ** 2 + (a.z - u._kgSignCZ) ** 2 > .25 ||
        (u.pos.x - u._kgSignX) ** 2 + (u.pos.y - u._kgSignY) ** 2 + (u.pos.z - u._kgSignZ) ** 2 > .25) {
        u._kgSignKey = F.foeSignKey; u._kgSignHeight = h;
        // 兵ごとの刻みにそろえ、移動後も全員の照合が同じコマへ集まらないようにする。
        const phase = (i % 6) / 6;
        u._kgSignAt = (Math.floor(rt.t * 5 - phase) + 1 + phase) / 5;
        u._kgSignCX = a.x; u._kgSignCY = a.y; u._kgSignCZ = a.z;
        u._kgSignX = u.pos.x; u._kgSignY = u.pos.y; u._kgSignZ = u.pos.z;
        u._kgSignSeen = kgSignSeen(rt, u);
      }
      if (!u._kgSignSeen) continue;
      const e = els[n++], d = Math.sqrt(d2);
      const x = Math.round((kgSignV.x + 1) * W * 5) / 10, y0 = Math.round((1 - kgSignV.y) * H * 5) / 10;
      const k = Math.round(Math.max(.6, Math.min(1.25, 1.35 - d / 90)) * 100) / 100;
      if (e.hidden) e.hidden = false;
      // 動かない印の字列と画面の書き換えを毎コマ作らない。
      if (e._kgX !== x || e._kgY !== y0 || e._kgScale !== k) {
        e._kgX = x; e._kgY = y0; e._kgScale = k;
        e.style.transform = `translate(${x}px,${y0}px) scale(${k})`;
      }
    }
  }
  for (let i = n; i < (F.foeSignShown || 0); i++) els[i].hidden = true;
  F.foeSignShown = n;
}
function kgGoalList(rt) {
  const root = rt.hud?.root;
  if (!root) return;
  let el = rt.flags.goalEl;
  if (!el || !el.isConnected) {
    el = rt.flags.goalEl = document.getElementById('kg-goals') || document.createElement('div');
    el.id = 'kg-goals'; el.setAttribute('aria-label', '目標');
    if (!el.isConnected) root.appendChild(el);
    rt.flags.goalKey = '';
  }
  const f = fiveGoals(rt);
  const hide = KG_COMMON_HUD || !f || !f.rows.length || rt.over || !!rt.flags.ending || !!rt.hud.introWaiting || !rt.player.u.alive;
  if (el.hidden !== hide) el.hidden = hide;
  if (hide) return;
  // 数の札の高さに合わせて目標の札をそのすぐ下へ（一秒に一度だけ測る）
  if (!(rt.flags.abAt > rt.t)) {
    rt.flags.abAt = rt.t + 1;
    const ab = document.getElementById('armybar'), h = ab && !ab.hidden ? ab.offsetHeight : 0;
    if (h && h !== rt.flags.abH) { rt.flags.abH = h; root.style.setProperty('--kg-ab-h', h + 'px'); }
  }
  // 11/14 K104①（司令塔が写真を見て）：右上の任務札が五行の一覧＝画面の決まりは一行。今の一つだけを番号つきで出す（済んだ行・先の行は出さない）
  const i = f.now != null && f.rows[f.now] ? f.now : f.rows.length - 1, r = f.rows[i];
  const key = (r.done ? 'd' : 'n') + i + r.text;
  if (key === rt.flags.goalKey) return;
  rt.flags.goalKey = key;
  el.innerHTML = `<ol><li class="${r.done ? 'done' : 'now'}"><b>${r.done ? '功' : '①②③④⑤⑥'[i]}</b><span>${r.text}</span></li></ol>`;
}
// 11/6 時代考証：退き戦なので、将の決まり声の「進め・旗を前へ」は言わせない。明智の今の敬語（〜ください・〜ましょう）も当時の下知の言い方へ。
const KG_GENERAL_LINES = {
  hideyoshi: {
    pushing: ['追手が怯んだぞ！　今のうちに列を整えよ！', '押し返したぞ！　深追いはならぬ、備を守れ！'],
    breaking: ['案ずるな！　隣の者と肩を寄せよ！', '旗の下へ戻れ！　息を整えよ！', '皆で支えよ！　一人で出るな！'],
    enemyFlee: ['追手が退いた！　追うな、次の備へ退く支度じゃ！', '今のうちに手負いを先へ送れ！'],
  },
  mitsuhide: {
    pushing: ['追手が乱れた。深追いせず、槍の脇を固めよ', '今のうちに弾を込め直せ'],
    breaking: ['落ち着け。旗の下へ戻れ', '押されておる。退く道を空けよ', '列を整えよ。一人で前へ出るな'],
    allyDown: ['味方が討たれたか……。残る者を守れ', '空いた持ち場を埋めよ。列を離れるな'],
    enemyFlee: ['追手が引いた。追わずに列を整えよ', '伏せ勢に用心せよ。持ち場を離れるな'],
  },
  ieyasu: {
    pushing: ['押し返した。追うな、退く道を守れ', '木下殿の備を支えよ。前へ出過ぎるな'],
  },
};
kanegasaki.generalLines = (name, scene) => {
  const key = /藤吉郎|秀吉/.test(name) ? 'hideyoshi' : /光秀/.test(name) ? 'mitsuhide' : /家康/.test(name) ? 'ieyasu' : '';
  return key ? KG_GENERAL_LINES[key][scene] : undefined;
};
kanegasaki.famous = [];
// 殿は追手を止めて退く。首取りの札と案内を出さず、証人のある働きは残す。
kanegasaki.uchisute = true;
kanegasaki.holdUnstack = true; kanegasaki.stackAllAttack = true; kanegasaki.stackMove = true;   // 11/18 け：act bot 652秒 味方の新手12人が hold のまま (16,106) に重なる★★。共通の渦の散らし（depth_reserve.js）を使う
kanegasaki.date = () => '元亀元年四月の退き口';
kanegasaki.canSkip = (rt) => rt.phase === 'brief' && rt.flags.k15Kosen === 'done' && rt.t > 3 ? '朝倉の寄せに構えよ' : '';
kanegasaki.skip = (rt) => { if (rt.phase === 'brief' && !rt.over && !rt.flags.ending) kanegasaki.wave1(rt); };
kanegasaki.history = '元亀元年四月、織田信長は越前の朝倉義景を攻め、天筒山（手筒山）城を攻め落とし、金ヶ崎城を降参させた。ところが妹・お市の夫である北近江の浅井長政が朝倉方につき、織田勢は前後を挟まれる形になった。信長はわずかな供で朽木越えに京へ逃れた。信長公記は金ヶ崎に木下藤吉郎を残したと記し、同時期の一色藤長書状は、伝聞として明智光秀・池田勝正らが後衛を務めたと伝える（金ヶ崎の退き口）。殿が細い道で鉄砲を使って追手を止めたとも言われるが、細かな布陣は確かではない。お市が両端を縛った小豆の袋を送って危うさを知らせたという話は、後の書物に出るもので確かではない。この戦の後、信長は兵を立て直し、六月に姉川で浅井・朝倉と戦った。追いすがった朝倉の将の名は伝えによって違い、この戦では無名の侍大将とする。局地の三つの備、笙の川の橋と渡り、谷の射撃、薄曇りの昼の景色と風は復元であり、当日の記録ではない。浅井の離反は使番が知らせ、退路の尾根の旗と脇道の小隊で接近を表す。この局地での浅井勢との交戦は復元であり、敦賀で浅井本隊と直接戦ったとは断定しない。地点の間隔を縮めており、最後の退き道は若狭方面への出口で、朽木谷そのものではない。信長は朽木の案内で谷を越え、四月晦日に京へ入った。殿が前もって柵を結った砦へ順に退いた形と、池田・明智が南の道から助けに戻る形は復元である。徳川家康が若狭で秀吉の軍を救ったという話は『東遷基業』など江戸時代の書物の伝えで、同時代の史料では確かめられない。';

// 素直な遊び手：持ち場の備のそばで寄せ手を突き、「退け」の下知が出たら次の備へ走る
// 下知が出たら追手との斬り合いに居残らず、味方と同じ道を退く。
// 道の少し先を選び、川や谷の曲がりを直線で横切らない。
function botRetreat(b, inp, goTo, goal, radius) {
  const p = b.player, u = p.u;
  const way = retreatWay(b, goal);
  const x = way.x, z = way.z, r = x === goal.x && z === goal.z ? radius : 1;
  inp.leftPressed = false; inp.chargeHold = false; inp.guardHold = false;
  // 遠い敵への狙いで歩く向きを戻されず、次の旗への道順を保つ。
  if (p.lock) inp.e.add('KeyQ');
  goTo(p, inp, x, z, r);
  const walking = inp.k.has('KeyW');
  const walkYaw = p.yaw;
  // 近くにいるだけの追手には背を向けて退く。実際に届く刃だけを受け、
  // 味方と戦っている敵のそばで構え続けて退き遅れない。
  const foe = b.army.nearestEnemy(u, 6, (o) => kgActive(o) &&
    o.type !== 'gun' && o.type !== 'bow' && Math.abs(o.pos.y - u.pos.y) < 3 &&
    (o.atk?.target === u || o.swing?.target === u || o.target === u &&
      Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) <= (o.reach || 2.8) + 1) &&
    !b.army.wallBetween(u.pos, -1, o.pos, false));
  inp.runHeld = !foe && walking;
  if (!foe) return;
  p.yaw = Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
  inp.guardHold = true;
  inp.k.delete('KeyW');
  if (!walking) return;
  // 八方向へ丸めると、長い退き道で斜面へ逸れる。構えた向きから見た
  // 棒の向きを正確に渡し、障害を避ける goTo の向きもそのまま保つ。
  const axis = b.flags.retreatAxis || (b.flags.retreatAxis = { x: 0, y: 0 });
  axis.x = -Math.sin(walkYaw - p.yaw); axis.y = -Math.cos(walkYaw - p.yaw);
  inp.axis = axis;
}

kanegasaki.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags;
  inp.quickCmd = null;
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
  if (!u.alive || F.ending) return;
  if (!F.betrayed && F.k15Kosen === 'on' && F.dp?.on) { depthBot(b, inp, goTo); return; }
  if (F.fleeing || b.G.lord) { botRetreat(b, inp, goTo, KUTSUKI, 6); return; }
  const L = LINES[F.line];
  // 近い打ち手へ向き直る共通の頭は、持ち場の外へも踏み込む。
  // 金ヶ崎では旗から離れたら構えて戻る。手当てと気力の退避は保つ。
  const resting = F.dp?.on && (F.dpBack || p.sta < p.maxSta * 0.22 ||
    u.hp < u.maxHp * 0.5 && p.treatmentLeft > 0 && !p.bandaged);
  const offRoad = b.world.slopeTan(u.pos.x, u.pos.z) > 0.55 || distToPolyline(u.pos.x, u.pos.z, ROAD) > 8;
  // 気力を休める間も、山腹や道の外には留まらない。平地へ戻ってから休む。
  // 11/7 fixc0422 九2：持ち場（旗の周りと来た道の三十歩）の内なら、追手と打ち合いに出てよい。
  // K365 クラウド 11/19（act bot 512秒：川の砦の段で気力を休める間に、一の備（66m 北）まで追手を追って囲まれ倒れた）：
  //   休む間も旗から三十六m を越えたら持ち場へ戻る（試し役の頭だけの直し・敵は弱めない）
  if (F.step % 2 === 1 && (offRoad || (!resting || Math.hypot(u.pos.x - L.x, u.pos.z - L.z) > L.r + 25) && !kgInHold(L, u.pos.x, u.pos.z))) {
    botRetreat(b, inp, goTo, L, offRoad ? 3 : L.r - 3);
    return;
  }
  // 段（b_depth.js）が動いている間は、そちらの的へ向かう
  if (F.dp && F.dp.on) { depthBot(b, inp, goTo); return; }
  // 退く途中は、まず次の備へ
  // 一度到着しても合流待ちの段では旗を離れない。追手を探して山腹へ戻らない。
  if (F.step === 2 || F.step === 4) {
    botRetreat(b, inp, goTo, L, 3);
    return;
  }
  // 傷は自然には戻らない。手当てを使い終えたら、持ち場へ戻る。
  const canTreat = p.treatmentLeft > 0 && !p.bandaged && !p.mounted;
  if (u.hp < u.maxHp * 0.6 && canTreat) b.botRest = true;
  if (!canTreat || u.hp >= u.maxHp * 0.6) b.botRest = false;
  if (b.botRest) {
    inp.guardHold = false; inp.leftPressed = false; inp.runHeld = false;
    if (p.treatmentReady) inp.k.add('KeyE');
    else goTo(p, inp, L.x, L.z + 4, 2);
    return;
  }
  // 11/17 iMac n-map（K360⑦ 手加減外しの後の act bot）：持ち場の外から本人へ打ちかかる敵を相手にせず、始まり46秒で打ち返さないまま倒れた。
  //   三歩の内で本人を狙っている敵には、持ち場の外でも打ち返す（遊ぶ人と同じ。試し役の頭だけの直し）
  const e = b.army.nearestEnemy(u, 14, (o) => kgActive(o) && !o.invuln && kgGuidePointAllowed(b, o.pos) &&
    kgInHold(L, o.pos.x, o.pos.z) && Math.abs(o.pos.y - u.pos.y) < 3 &&
    !b.army.wallBetween(u.pos, -1, o.pos, false)) ||
    b.army.nearestEnemy(u, 3, (o) => !o.invuln && Math.abs(o.pos.y - u.pos.y) < 3 && (o.target === u || o.atk?.target === u || o.swing?.target === u));
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    const reach = p.weapon === 'sword' ? 1.7 : 2.8;
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > reach * 0.85) goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
    // 共通の頭と同じく、自分への打ち込みを受け、構えを解く半秒を待って突く。
    patientStrike(p, inp, e, d);
    return;
  }
  inp.guardHold = false;
  goTo(p, inp, L.x + 3, L.z + 3, 3);
};

// 金ヶ崎だけの段。下知で次へ移る。追手の士気・生存・傷は段が終わっても変えない。
const uS = (n) => ({ type: 'samurai', n }), uA = (n) => ({ type: 'ashigaru', n }), uG = (n) => ({ type: 'gun', n });
function kgCtx(rt) {
  return { friends: () => rt.flags.tono, routeFight: true, botSteer: k15Kosen.kgBotSteer, botSeek: 40, botSeekHold: true,
    botBackAllowed: kgSafeFoot, botFoeAllowed: o => kgGuidePointAllowed(rt, o.pos) };
}
// 目標に書いた援軍が砦へ合流してから、共に守った務めを果たす。
// 11/13 クラウドD K103：殿の組が備で溶け、「備が崩れた」で act bot が毎回負けた（一の備の百五十秒・川の砦の三十秒）。
//   退く道で散った味方（先に退いた組の遅れ・手負いの戻り）が備の後ろの道から殿に加わる。殿の残りが to 割を割る時だけ、要る数（十六人まで）。一つの備で二度まで。
// 11/18 K358 iMac n-map（長「敵は弱めず、人が段2を抜けられる形に」）：K360⑦で手加減を外した後、act bot が川の砦の段（l2）で
//   9回に3回倒れた（命が四〜五割のまま次の寄せに囲まれ、足軽の一突き29を三つ）。山崎・越前・賤ヶ岳と同じく、段の替わり目で息を整え
//   命を八割五分まで戻す（傷の重さ・敵の数は変えない）
function kgBreath(rt) {
  const me = rt.player?.u;
  if (me?.alive && me.maxHp) me.hp = Math.max(me.hp, me.maxHp * 0.85);
}
function kgRally(rt, k, to) {
  const F = rt.flags;
  if (rt.over || F.ending || F.fleeing || F.line !== k || rt.G.lord) return false;
  const R = F.rallyN || (F.rallyN = {});
  // K360⑦（11/17 iMac n-map）：手加減を外した後、二の備で追手に囲まれて倒れる回が七回に二回。手加減でなく、退いて来た味方の加わりを一つの備で三度まで（前は二度）
  if ((R[k] || 0) >= 3) return false;
  let ready = 0, init = 0;
  for (const g of F.tono) { init += g.initial || 0; for (const u of g.units) if (kgActive(u)) ready++; }
  const need = Math.min(16, Math.ceil(init * to) - ready);
  if (need < 4) return false;
  const L = LINES[k], fz = L.z + 30;
  const g = allyGroup(rt, { fixed: true, fullStrength: true, faction: 'oda', name: '退いて来た味方', anchor: { x: kgRoadX(fz), z: fz }, facing: Math.PI, width: 8, aggro: 12, seekRange: 14, noRout: true, formation: 'column' },
    dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: need - 1 }], ODA));
  if (!g?.count) return false;
  R[k] = (R[k] || 0) + 1;
  g.defMult = 3; g.dmgMult = 1; F.tono.push(g);
  // K365 クラウド（11/19 中学生 bot 281秒）：加わる組は備の後ろ（南）に出るので、南へ進む前提の retreatGroup では道が逆向きになり、
  //   号令 path・行き先無のまま七人が一点に重なった。備の脇へ歩かせ、着いたら構えさせる
  const rTo = { x: L.x - 4, z: L.z + 6 };
  g.order = 'move'; g.dest = { x: rTo.x, z: rTo.z }; g.path = null; g.speed = 3.4;
  g.onArrive = (gr) => { gr.order = 'hold'; gr.anchor = { x: rTo.x, z: rTo.z }; gr.facing = Math.PI; gr.path = null; gr.onArrive = null; gr.dest = null; gr.seekRange = 14; gr._fitAt = 0; };
  rt.say('組頭', '退いて来た味方が加わる。槍をそろえよ！', 3);
  return true;
}
function kgAidReady(rt, line) {
  if (line === 0) return true;
  const F = rt.flags, g = line === 1 ? F.ikeda : F.akechi;
  return !!g && g.count > 0 && F.tono.includes(g) &&
    F.reinf.some(r => r.g === g && r.joined);
}
function kgHold(line, dur, waves, ambush = false) {
  const L = LINES[line];
  return {
    fin89: true,   // K1489：守り切ったかは下の tick が数える。共通の決め（k1489_task.js）で先に締めない（締めると onEnd が「守り切れず」にして必ず負けた）
    kind: 'hold', max: line === 2 ? dur + RETREAT_T : dur + 1,
    // 共通の七分制限へ延ばさない。追手が届く猶予八十秒と、接触後の守備一倍半を確保する。
    // 接敵が遅れた時の守備猶予も下の tick で管理する。共通の期限で先に打ち切らない。
    limit: Infinity,
    // 共通の四分打ち切りで、接敵待ちを含むこの段の期限を縮めない。
    // 本人が戦っていない場合も、下の tick で期限を必ず判定する。
    noHardCap: true,
    // 旗で守る待機を放置と扱わず、備ごとの守備時間と退去の判定で締める。
    // 共通の放置処理で味方を攻め出させたり、三の備を途中で打ち切ったりしない。
    idleAdvance: false,
    start(rt, C) {
      // 札が戻れと告げる外縁まで敵を追わせず、旗の守備範囲で迎え撃つ。
      // 谷の肩へ少しずつ登り、備から離れるのを防ぐ。
      // 11/7 fixc0422 九2：持ち場は旗から来た道を三十歩まで（kgInHold）。狙う敵もその内まで。
      C.at = L; C.goal = L; C.botRadius = L.r + (line === 1 ? 20 : 14); C.inT = 0; C.waves = waves.slice();
      C.deadline = line === 2 ? dur + RETREAT_T : 80 + dur * 1.5;
      C.nextReserve = 32;
      C.reserve = { t: 0, name: '朝倉の後続の槍組', from: line === 0 ? { x: 6, z: -100 } : line === 1 ? { x: 6, z: -56 } : { x: 8, z: -4 }, list: [uS(2), uA(line === 0 ? 6 : 12)] };
      // 旗の周囲にいる先手も段の追手として探す。自分から十四歩を越えても、
      // 持ち場の範囲に入った敵は迎え撃つ（旗の外へは追わない）。
      for (const g of rt.flags['w' + (line + 1)] || []) C.groups.push(g);
      // 守る段では、この持ち場の下知だけを残す。古い主任務へ戻さない。
      rt.objRemove('main'); rt.objRemove('stay');
      // 12/12 物差し①：三つの備の札が同じ文（旗の周りで止め、退けの合図で退く）にならないよう、備ごとの務め（先手を止める・騎馬を受ける・後続を止める）を出す（?k1212kgs=0 で前）
      C.orderText = (typeof location === 'undefined' || !/[?&]k1212kgs=0(&|$)/.test(location.search)) && L.hold ? L.hold : ambush ? '南の狭路の旗で追手を止めよ。合図で退け' : `${L.mark}の旗で朝倉の追手を止めよ。合図で退け`;
      C.returnText = `${L.mark}の旗へ戻り、追手を止めよ`; C.away = false;
      rt.obj('dp', C.orderText, 'main');
      rt.marker('dp', L, L.mark, { h: 2, guideAlways: true, hideNear: L.r, hideOnArrival: true }); rt.zone('dp', L.x, L.z, L.r);
      if (K1756O1) { rt.flags.k1756DpL = L; rt.flags.k1756TonoMark = null; }   // K1756-77：殿の組へ移したピンを戻す先
      if (ambush) {
        for (let side = 0; side < 2; side++) {
          const g = side === 0 ? rt.flags.akechi : rt.flags.gunsEast;
          g.holdFire = true;
          retreatGroup(rt, g, L.x + (side === 0 ? -10 : 10), L.z + 8,
            side === 0 ? Math.PI * 0.85 : -Math.PI * 0.85, 'line');
        }
        rt.say('明智光秀', '鉄砲組は左右で待て。追手が谷に入ったら撃て！', 3.5);
      }
    },
    tick(rt, C, m, ctx, el, dt) {
      // 寄せを早く崩しても待つだけにしない。八秒ごとに数え、新手は二十八秒あける。
      if (el >= C.nextReserve && !C.waves.length && !rt.flags.pursuers.length && el < dur + RETREAT_T &&
        (el < dur || line === 2 && (rt.flags.prog || 0) < RETREAT_T)) {
        C.nextReserve = el + 8;
        let live = 0;
        for (const g of C.groups) if (!gone(g)) for (const u of g.units) {
          // 後送中の傷兵を寄せ手に数えて、後続を止めない。
          if (kgActive(u)) live++;
        }
        if (live < 6) { C.waves.push({ ...C.reserve, list: C.reserve.list.map(e => ({ ...e })) }); C.nextReserve = el + 28; }
      }
      // 11/19 クラウド（K338・act bot 743秒）：狭路の砦の段（521〜692秒）で、本人の三十m 内の敵が百七十秒 0 だった。
      //   後続は川の砦の北（百m 先）から出て、道で殿の組と打ち合ううちに消え、柵まで一人も来なかった（journey ④「柵を越えようとする敵を必ず出す」）。
      //   狭路の段で柵の三十m 内に朝倉の兵が十四秒いなければ、谷道の四十四歩北（木立の折れ）から後続の槍組を出す（二十秒に一度・本物の兵の上限は共通のまま）
      //   主力の退きの秒（prog）は狭路に着く前に満ちているので条件に使わない。後続は待ち列（六十五歩後ろ）を通さず、ここから道を下って柵へ寄せる
      //   （待ち列から出すと川の砦の北に残る味方へ向き直り、北へ戻って行った）
      if (line === 2 && !rt.flags.fleeing && !rt.flags.ending && el < C.deadline) {
        let nearN = 0;
        for (const u of rt.army.units) if (u.team === 1 && kgActive(u) && !u.isStruct && u.group?.faction !== 'azai' &&
          Math.hypot(u.pos.x - L.x, u.pos.z - L.z) < 30) nearN++;
        if (nearN >= 3) C.lullT = el;
        else if (C.lullT === undefined) C.lullT = el;
        else if (el - C.lullT >= 14 && el >= (C.lullNext || 0) && !C.waves.length) {
          C.lullT = el; C.lullNext = el + 20;
          const at = kgRoadAt(RETREAT_ROAD, L.z - 44);
          const list = cappedList(rt, [uS(2), uA(8)]);
          if (list.reduce((a, e) => a + e.n, 0) >= 4) {
            const g = spawnEnemy(rt, { faction: 'asakura', name: '谷道を詰める朝倉勢', anchor: { x: at.x, z: at.z }, facing: 0, order: 'attack', seekRange: 24,
              width: 8, aggro: 12, morale: 90, fleeDir: { x: 0, z: -1 }, dmgMult: 0.35, formation: 'yari', noGuard: true }, dress(list, ASAKURA));
            C.groups.push(g);
            kgChase(rt, g);
          } else {
            // 12/11 kaito 7・17（待つだけの任務）：本物の兵の枠が埋まって後続が出せない時（描かずの流しで狭路の段の七十秒、柵の六十m 内の敵 0）は、
            //   北に残った朝倉の組のうち近い二つを谷道へ下らせて柵へ寄せる（数は増やさない）
            const cand = [];
            for (const g of rt.army.groups) {
              if (g.team !== 1 || g.routed || !g.count || g.faction === 'azai' || g._fjR || g.order === 'flee') continue;
              const c = g.center();
              if (c.z >= L.z - 10) continue;
              cand.push([Math.hypot(c.x - L.x, c.z - L.z), g]);
            }
            cand.sort((a, b) => a[0] - b[0]);
            for (const [, g] of cand.slice(0, 2)) { if (!C.groups.includes(g)) C.groups.push(g); g.aggro = Math.max(g.aggro || 0, 12); g.seekRange = Math.max(g.seekRange || 0, 24); kgChase(rt, g); }
          }
        }
      }
      for (let i = C.waves.length - 1; i >= 0; i--) {
        const w = C.waves[i];
        if (el < w.t) continue;
        C.waves.splice(i, 1);
        const g = enemyGroup(rt, { faction: 'asakura', name: w.name, anchor: w.from, facing: 0, order: 'attack', seekRange: 140,
          width: 10, aggro: 12, morale: 90, fleeDir: { x: 0, z: -1 }, dmgMult: 0.35, formation: w.gun ? 'line' : 'yari' }, dress(w.list, ASAKURA));
        C.groups.push(g);
      }
      if (ambush && !C.fired) {
        let entered = false;
        for (const g of C.groups) if (!gone(g)) for (const u of g.units) {
          if (kgActive(u) && u.pos.z < L.z && Math.hypot(u.pos.x - L.x, u.pos.z - L.z) < 26) { entered = true; break; }
        }
        // 移動に手間取っても撃つ下知を閉じ込めない。
        if (entered && rt.flags.akechi.order === 'hold' && rt.flags.gunsEast.order === 'hold' || el >= 40) {
          C.fired = true;
          rt.flags.akechi.holdFire = false; rt.flags.gunsEast.holdFire = false;
          rt.say('明智光秀', entered ? '谷へ入ったぞ。左右の鉄砲、放て！' : '鉄砲、撃て！　槍の備を支えよ！', 2.5);
          rt.banner('左右の鉄砲、放て', '槍の備のそばで追手を止めよ');
          C.orderText = '狭路の砦の柵で追手を止め、味方を逃がせ';
          if (!C.away) rt.obj('dp', C.orderText, 'main');
        }
      }
      const p = rt.player.u.pos;
      // 11/19 クラウド（K338・act bot 4本中2本 582・644秒の負け）：川の砦で東の追手と騎馬の追手に押されて砦の後ろ（南・旗から二十〜三十m）へ下がり、
      //   後ろで斬り合っているのに「持ち場を離れた」と数えられ、守りの秒が貯まらず期限で殿が崩れた。川の砦だけ、旗の南三十一m の内も持ち場に数える
      const k1756T = K1756O1 && rt.flags.k1756TonoMark?.count ? rt.flags.k1756TonoMark.center() : null;   // K1756-77：殿の組へ移したピンの三十 m 内は旗の内
      const away = !kgInHold(L, p.x, p.z) && !(line === 1 && p.z >= L.z && Math.hypot(p.x - L.x, p.z - L.z) <= L.r + 22) && !(k1756T && Math.hypot(p.x - k1756T.x, p.z - k1756T.z) < 30);
      // 11/10 関所：川の砦で、渡りの段の寄せが南岸へ届く前に川の北で崩れて逃げ（order flee）、接敵が付かないまま
      //   百九十二秒の期限で殿が崩れて負けた（act の bot 三度）。持ち場で守る間に段の寄せが一人残らず崩れたら、守り切った事にする。
      // 徒歩の後続を退けても、まだ来ていない騎馬の追手まで受けた事にしない。
      // 接敵の通常判定と同じく、分割した騎馬と未投入の控えも残兵に含める。
      let cavalryRepelled = line !== 1;
      if (line === 1 && rt.flags.contactAt?.[line] == null && rt.flags.w2) {
        const cavalry = rt.flags.w2?.[0];
        let seen = false, active = false;
        for (const g of rt.flags.w2) if (cavalry && (g.kgWaveRoot || g) === cavalry) {
          if (g.kgPending) active = true;
          for (const u of g.units || []) { seen = true; if (kgActive(u)) active = true; }
        }
        cavalryRepelled = seen && !active;
      }
      if (rt.flags.contactAt?.[line] == null && !C.repelled && cavalryRepelled && el >= dur && !away && !C.waves.length &&
        C.groups.some(g => g.faction === 'asakura' && g.units.length > 0) &&
        // 人数制限でまだ道を来ていない控えを、空の隊だからと退けた事にしない。
        // 側道の浅井勢だけを退けても、目標の朝倉の追手を止めた事にはならない。
        C.groups.every(g => g.faction !== 'asakura' || !g.kgPending &&
          (gone(g) || g.routed || g.order === 'flee' || !g.units.some(kgActive)))) {
        C.repelled = true; (rt.flags.contactAt || (rt.flags.contactAt = [null, null, null]))[line] = rt.t;
        // 追手を退けても本人の守備時間は補わず、この時点から通常どおり数える。
      }
      // 追手が初めて当たるまでは守備時間に数えない。寄せを退けた後は半速で進める。
      // 11/21 クラウド k365-cloud-01（司令塔：act bot 905秒・一の備の札が二百秒変わらず四十五秒何も起きない）：段の寄せが旗へ届かず、接敵待ちで止まった。
      //   二十五秒たっても当たらない時は、八秒ごとに段の寄せ手（崩れていない組）を旗の前へ押し出す。四十五秒たっても当たらない時は、旗から四十m 内に寄せ手がいれば当たった事にする
      if (rt.flags.contactAt?.[line] == null && el >= 25 && !(C.pushAt > el)) {
        C.pushAt = el + 8;
        for (const g of C.groups) if (g.count && !g.routed && g.order !== 'flee' && g.faction === 'asakura') {
          g.order = 'attack'; g.anchor = { x: L.x, z: L.z - 6 }; g.seekRange = Math.max(g.seekRange || 0, 60); g.aggro = Math.max(g.aggro || 0, 14); g.stay = false; g.kgPause = null;
        }
      }
      if (rt.flags.contactAt?.[line] == null && el >= 45) {
        let near = false;
        for (const g of C.groups) if (g.faction === 'asakura' && !g.routed) for (const u of g.units) if (kgActive(u) && Math.hypot(u.pos.x - L.x, u.pos.z - L.z) < 40) { near = true; break; }
        if (near) (rt.flags.contactAt || (rt.flags.contactAt = [null, null, null]))[line] = rt.t;
      }
      // 12/24 K1433（箱の act bot 三回とも一の備の段で千九百秒まで止まった）：開戦の先手は崩れた残り兵が遠くに残り、後の寄せは遠くの坂で足が止まって
      //   旗に一人も届かず、接敵が付かないまま守りの秒も進まなかった。四十五秒たっても接敵が無く旗の四十m 内に寄せ手がいない時は、旗の北四十歩から一組を寄せる（二十秒に一度・三度まで）。?k1433kg=0 で前
      if (K1433KG && rt.flags.contactAt?.[line] == null && el >= 45 && el < C.deadline && !(C.nearPushAt > el) && (C.nearPush || 0) < 3 && !rt.flags.ending && !rt.flags.fleeing) {
        let at = { x: L.x, z: L.z - 40 };
        const W = rt.world;
        if (W?.walkable && (W.walkable(at.x, at.z) === false || W.inWaterAt?.(at.x, at.z))) at = { x: L.x, z: L.z - 22 };
        const list = cappedList(rt, [uS(2), uA(8)]);
        C.nearPushAt = el + 20;
        if (list.reduce((a, e) => a + e.n, 0) >= 4) {
          C.nearPush = (C.nearPush || 0) + 1;
          const g = spawnEnemy(rt, { faction: 'asakura', name: '朝倉の寄せ手', anchor: at, facing: 0, order: 'attack', seekRange: 60,
            width: 8, aggro: 16, morale: 90, fleeDir: { x: 0, z: -1 }, dmgMult: 0.35, formation: 'yari', noGuard: true }, dress(list, ASAKURA));
          C.groups.push(g);
          kgChase(rt, g);
        }
      }
      const contacted = rt.flags.contactAt?.[line] != null;
      // 川の北で追手を退けた場合も、この時から必要な守備時間を確保する。
      // 旧期限のままでは、退けた後の半速の守備が終わる前に必ず失敗する場合があった。
      // 一度だけ延ばし、持ち場を離れても期限が延び続けないようにする。
      if (contacted && !C.contactDeadlineSet) {
        C.contactDeadlineSet = true;
        C.deadline = Math.max(C.deadline, el + dur * 1.5 + 1);
      }
      // 達成に要る本人の守備も接敵後だけ。敵が来る前に旗にいた秒で、離脱後の守備を済ませない。
      // K365 クラウド 11/19（中学生 bot 901秒：川の砦の段だけで四百六十秒）：初めての人は旗の外で斬り合いに引かれ、守りの秒が貯まらず段が延びた。
      //   旗から四十m の内で斬り合っている間は半分の速さで数える（離れ過ぎれば今までどおり数えない）
      if (contacted) C.inT += !away ? dt : Math.hypot(p.x - L.x, p.z - L.z) < 40 && rt.flags.engaged >= 1 ? dt * 0.5 : 0;
      C.contactT = (C.contactT || 0) + (contacted ? dt : 0);
      C.fightT = (C.fightT || 0) + (contacted ? rt.flags.engaged >= 3 ? dt : dt * 0.5 : 0);
      // K365 クラウド（11/19 司令塔「781〜838秒に延びた」）：同時の数の制限を外した後、斬り合いの数え（engaged）が三に届かず半速の回が増え、段二・三が各四十五秒延びた。
      //   接敵後の秒で締める線を一倍半→一・一五倍に（十五分の内で前の六百五十秒台へ）
      // 携帯で畳んだ札にも戻る下知を残す。札は増やさず、出入りの時だけ書き替える。
      // 12/11 kaito 19（札が一秒ごとに「戻れ」と「守れ」で入れ替わった・描かずの流しで狭路の段に四十回）：出入りが三秒続いた時だけ書き替える
      if (away !== C.away) C.awayT = (C.awayT || 0) + dt; else C.awayT = 0;
      if (away !== C.away && C.awayT >= 3) {
        C.away = away; C.awayT = 0;
        rt.obj('dp', away ? C.returnText : C.orderText, 'main', true);
        if (away) rt.say('組頭', C.returnText, 3);
      }
      rt.objProgress('dp', away ? `${L.mark}の旗へ戻れ。備を離れるな` : line === 2 && (rt.flags.prog || 0) < RETREAT_T ? rt.flags.breachT > 0 ? '追手が味方に迫る。退き道を守れ' : rt.flags.kino.count < rt.flags.kino.initial * 0.45 ? '殿が崩れかけている。旗のそばで槍をそろえよ' : '味方が山道を退いている。最後の列まで守れ' : '主力は退いている。槍列で追手を止めよ');
      // 退去が遅れ続けても、この段自身の期限で撤退へ進む。
      // K1433：本人が務めを果たしていない時は時切れの印を立てる。立てないと depthTick の「本人がするまで段を進めない」決まりが段を止め、この段は他の上限を持たない
      //   （limit Infinity・noHardCap）ので、勝ちも負けもせず永久に続いた
      // K1489：共通の決めで本人が務め（守った秒と討った数）を果たしていれば、旗の内の秒が足りなくても守り切った事にする
      if (el >= C.deadline && K1489 && C.k89?.ok) { C.k89Held = true; return true; }
      if (el >= C.deadline) { m.kgFailed = true; rt.flags.kgFailWhy = `l${line}:期限`; if (K1433KG) C.timeout = true; return true; }
      // 接触前の待ち時間で守備を済ませない。寄せを退けた後も、接触後の秒が一倍半を越えたら退く。
      // 組が持ちこたえた秒だけで締めず、本人も必要な時間を守ってから退く。
      // 足りない時は戻って務めを果たせるよう、段の期限までは続ける。
      return contacted && kgAidReady(rt, line) && C.inT >= dur * KG_IN_RATE &&
        (C.fightT >= dur || C.contactT >= dur * 1.15) && (line !== 2 || (rt.flags.prog || 0) >= RETREAT_T);
    },
    end(rt, C, m) {
      rt.unmark('dp'); rt.unzone('dp');
      if (ambush) { rt.flags.akechi.holdFire = false; rt.flags.gunsEast.holdFire = false; }
      if (m.kgFailed) rt.objFail('dp');
      else if (!C.k89Held && (C.timeout || !kgAidReady(rt, line) || rt.flags.contactAt?.[line] == null || C.inT < dur * KG_IN_RATE)) { rt.objFail('dp'); m.kgFailed = true; rt.flags.kgFailWhy = `l${line}:${C.timeout ? '時切れ' : !kgAidReady(rt, line) ? '援軍' : rt.flags.contactAt?.[line] == null ? '未接敵' : '旗の内'}`; }
      else rt.objDone('dp');
      // 接触しただけで、守り切れなかった備に達成印を付けない。
      const held = rt.flags.heldLines || (rt.flags.heldLines = [false, false, false]);
      held[line] = !m.kgFailed;
    },
  };
}
function kgA() {
  // 一の備に寄せを重ねすぎず、殿が健在のうちに川岸へ退く。
  // 三巡の記録は全戦664秒。三つの備を各150秒守り、移動と殿戦を含め十五〜三十分を目指す。
  // 11/18 見回り（クラウド kaito2）：全戦904秒で4〜7分を越え、一の備の150秒の守りの終わりに囲まれて倒れた（act bot 312秒）。一の備と狭路の砦の守りを100秒へ
  // 11/18 夜50-03：2a6d013b22（三割詰め）を戻した。指示書 docs/kanegasaki_spec_1109.md は「15分（4段）」。詰めた後の main は act bot 3本中1本（倒れ2・討ち取り1）、戻すと3本とも達成（800・804・755秒）
  return [kgHold(0, 85, [   // K365 クラウド 11/19：12分以内へ 100→85
    { t: 3, name: '朝倉の後続の槍組', from: { x: 6, z: -104 }, list: [uS(2), uA(10)] },
    // 11/18 n-map K358：西の備を旗の西 (-36,-52) から出すと一の備の段は厚くなったが、退き太鼓の直後に本人が囲まれて act bot が6回に2回倒れた。元の西の田の奥へ戻す
    { t: 24, name: '朝倉の西の備', from: { x: -42, z: -90 }, list: [uS(2), uA(8)] },
  ])];
}
function kgB() {
  // 11/10 kanegasaki_spec_1109：川の砦はこの渡りの段の後に殿の段（shingari.js・95秒）が同じ所で続く。
  //   150秒（期限305秒）では川の砦だけで五〜六分になり、殿の組が溶けて崩れ、act の bot が毎回「合流が間に合わず」で負けた。紙の橋の守り二分半に合わせて詰める
  return [kgHold(1, 75, [
    { t: 3, name: '橋へ向かう朝倉勢', from: { x: 6, z: -58 }, list: [uS(2), uA(16)] },
    { t: 24, name: '浅瀬へ向かう朝倉勢', from: { x: -50, z: -60 }, list: [uS(2), uA(12)] },
  ])];
}
function kgC() {
  return [kgHold(2, 85, [   // K365 クラウド 11/19：12分以内へ 100→85
    { t: 3, name: '谷道へ続く朝倉勢', from: { x: 8, z: -2 }, list: [uS(2), uA(16)] },
    { t: 30, name: '朝倉の後詰の鉄砲', from: { x: 8, z: 4 }, list: [uS(1), uG(7)], gun: true },
  ], false)];
}

// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（10/31 bushou_1_16）。敵の大将は討たれない（名簿で討死の人だけ討たれる）。
// 11/4 jin：徳川家康は離反の知らせの後に退き道の奥へ置く（F.ieyasu）。松永久秀は信長と朽木越えに先に退いた（殿にいない）。
//   どちらも名簿から足して殿の乱戦の中（主人公のそば）へ立てない
// 11/6 時代考証：朝倉景恒は二十六日に開城して峠へ退いた将（追撃を率いた記録は無い）。追手の将は名の伝わらない侍大将のまま（history と同じ）。
kanegasaki.bushou = [];
// K674（11/26 クラウドせ）：退き口へ着いた後に、若狭の道を朽木まで退く続きの段（oda_more_kg.js）
kgMore(kanegasaki);
// 12/19 iMac 重さ omosa-fps：景物の束（static_batch.js）は 32m の升に同じ材質が六つ以上ある所だけまとめるので、散らばった景物が一つずつ描かれていた。
//   三木・小田原・根来と同じく、升を 100m に広げ二つからまとめる＝金ヶ崎：一つずつ描く景物 41→22・束 0→5（25 の形をまとめる）（形・材質・見た目は同じ・束の作りは読み込みの内）。?k1219sbk=0 で前
if (!/[?&]k1219sbk=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) { kanegasaki.staticBatchCell = 100; kanegasaki.staticBatchMinN = 2; }
export { kanegasaki };

// 山城の高さ（kaito 10/3）：本物の山の比高に近づける。麓の陣は今まで通りの高さ、本丸のほうへ向かって高くなる（yamalift.js）
const OLD_LIFT = { x: 96, z: -128, tx: 48, tz: -98, w: 22, R: 65, rise: 50 };
const LIFT = { x: CASTLE.x, z: CASTLE.z, tx: TEZUTSU.x, tz: TEZUTSU.z, w: 22, R: 65, rise: 50 };
// 海面は世界の高さ -2.2。補正量は読み込み時に一度だけ求める。
// 曲輪の寸法・方位は赤色測量図に寄せる。高さと切岸の補正量は従来のまま。
const KG_SUMMIT_RISE = [
  { ...CASTLE, skirt: 48, rise: 86 - 2.2 - baseRelief(CASTLE.x, CASTLE.z) },
  { ...TEZUTSU, skirt: 96, rise: 171 - 2.2 - baseRelief(TEZUTSU.x, TEZUTSU.z) },
];
// 11/27 k365-01（織田編の章の通し 13：act bot 117秒で倒れ。開戦の峠の攻め（kosen）の「峠道の手前の柵へ進め」の間に、
//   布陣図の塊「朝倉の追手 東の尾根 3」が fujin_wake で起きて本人の背へ寄せ、一太刀16を重ねた）：峠の攻めの間は朝倉の塊を
//   持ち場で待たせる（追手は浅井の離反の後に追う筋。数も強さも変えない）。
kanegasaki.fujinWakeHold = (rt, g) => g.team === 1 && rt.flags.k15Kosen !== 'done';   // 峠の攻めの前（支度の間）も起こさない

// 12/16 大合戦の押し寄せ（kaito「数人殺しただけなのになんで引くの　プレイヤーは大合戦を楽しみたい」・oogassen.js・docs/status/big_battle_1216.md・?oog=0 で前）
bigPushOn(kanegasaki, { when: (rt) => (rt.flags.line || 0) >= 1 || typeof rt.flags.fleeing === 'number', title: '大合戦', sub: '朝倉の大軍が、織田の殿へ押し寄せる',
  names: ['朝倉景鏡の本隊', '朝倉景健の手', '山崎吉家の手', '前波吉継の手', '朝倉の騎馬', '印牧能信の手', '朝倉義景の旗本', '浅井の追手'],
  say: [['組頭', '朝倉の大軍じゃ！　味方が退くまで食い止めよ！', 3.2]] });
