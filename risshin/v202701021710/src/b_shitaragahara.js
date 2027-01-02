// 01/01 K1832 ④ 前の戦に勝った人にだけ始めの台詞を替える（docs/specs/k1832_noda_0101.md）
import { maeKatta } from './cleared.js';
import { MORE2 as SH_MORE2 } from './oda_more2.js';   // 1/02 RS0102-05d 続きの段の場所
import { FLAT } from './flat_rule.js';
import { bigPushOn, byMission } from './oogassen.js';   // 12/16 大合戦の押し寄せ
import { useTerrain } from './asset_manifest.js';
import { fujinForce } from './fujin_read.js';
import { fujinRealN } from './fujin_layout.js';
const K1224NT = !(typeof location !== 'undefined' && /[?&]k1224nt=0(&|$)/.test(location.search));
const SHITARA_N = fujinForce('shitaragahara') || { a: 38000, b: 15000 };   // 両軍の総勢は布陣の表から（K292）
import { placeGroup, placePlayer } from './b_opening.js';
import { loneGeneralTick } from './lone_general.js';   // 11/20 K468：単騎の敵将に旗本を付け直す
import { jinkeiBuild } from './jinkei.js';
import { battleJin, installBattleJinkei } from './b_jinkei_layout.js';
import { tsuigekiRetreat, tsuigekiStart, tsuigekiTick } from './c20_tsuigeki.js';
import { KILLS, broke } from './stages.js';
// 1/02 10:30 UTC クラウド 設楽原の一時間の持ち主（RS0102-05d・act bot --mobile 描かず THREE_LOCAL POSLOG 0957 二本：続きの段『鳶ヶ巣山から落ちる武田方を止めよ』の頭の十二〜二十六秒、
//   ピン「持ち場」が本人の足元 (116,17)・(103,10) に立ち、着いても何も起きない★★）：根＝落人の組は K712（kaito「新しい波は百二十m より遠くから」）で本人の東 百二十m 先に立ち、
//   足元の段の場所まで歩いて来る。百二十m は変えず、この段だけ段の場所を本人から東（落人の来る向き）へ三十六m 先の歩ける所にし、本人も迎えに出る（田野の followAt と同じ道）。
//   ほかの段は本人の今の所（followPlayer）。敵の数・強さ・台詞・刻限・出所は同じ。共通の oda_more2.js は触らない（重さの帳を全戦で測り直さない）。?k0102tb=0 で前
const K0102TD = !(typeof location !== 'undefined' && /[?&]k0102td=0(&|$)/.test(location.search));
if (SH_MORE2?.shitaragahara && !(typeof location !== 'undefined' && /[?&]k0102tb=0(&|$)/.test(location.search))) Object.assign(SH_MORE2.shitaragahara, { followPlayer: true, followAt: (rt, f) => {
  const p = rt.player?.u?.pos, W = rt.world, A = rt.army;
  if (!p || !/鳶ヶ巣山/.test(f?.title || '')) return null;
  // 1/02 11:55 UTC 同じ持ち主（1011 の二本目：東が塞がり段の場所が足元のまま・落人は北から来て十八秒）：東に決め打たず、落人の組の来る向き
  //   （tokugawa_more.js build の d0＝foeSide＝武田方の重心の向き＋この段の foes の dir -0.5。出所は fromAt→K712 でこの向きの百二十m 先）へ寄せる。
  //   向きを左右へ振り（0・±0.35・±0.7）、間に柵・川・歩けない所の無い三十六〜二十m 先。どこも塞がれば足元（前と同じ）。?k0102td=0 で東決め打ち
  let d = Math.PI / 2;
  if (K0102TD) { let sx = 0, sz = 0, n = 0; for (const u of A?.units || []) if (u.team === 1 && !u.isStruct && !u.civ && u.pos) { sx += u.pos.x; sz += u.pos.z; n++; } d = (n ? Math.atan2(sx / n - p.x, sz / n - p.z) : 0) - 0.5; }
  for (const da of K0102TD ? [0, 0.35, -0.35, 0.7, -0.7] : [0]) for (const r of [36, 28, 20]) {
    const sx = Math.sin(d + da), sz = Math.cos(d + da), q = { x: p.x + sx * r, z: p.z + sz * r };
    let ok = !(A?.wallBetween && A.wallBetween(p, -1, q));
    for (let i = 1; ok && i <= r / 2; i++) { const x = p.x + sx * i * 2, z = p.z + sz * i * 2; if (W?.walkable?.(x, z) === false || (W?.waterDepthAt?.(x, z) || 0) > 0.3) ok = false; }
    if (ok) { rt.flags.k0102td = { t: rt.t, d: +(d + da).toFixed(2), r, x: +q.x.toFixed(1), z: +q.z.toFixed(1) }; return q; }
  }
  return null; } });
const K0102TM = !(typeof location !== 'undefined' && /[?&]k0102tm=0(&|$)/.test(location.search));
function shTobiMeet(rt) {
  const C = rt.flags.dp?.cur, p = rt.player?.u?.pos;
  if (!C || C._shTm || !p || C.s?.kind !== 'fight' || !C.at || !/鳶ヶ巣山/.test(C.s._o?.title || '')) return;
  let g = null, bd = 1e9;
  for (const q of C.groups) { if (!q || q.routed || !q.count) continue; const c = q.center(); if (!c) continue; const d = Math.hypot(c.x - C.at.x, c.z - C.at.z); if (d < bd) { bd = d; g = c; } }
  if (!g) return;
  C._shTm = true;
  if (bd < 40) return;
  const W = rt.world, A = rt.army, L = Math.hypot(g.x - p.x, g.z - p.z);
  if (L < 30) return;
  const ux = (g.x - p.x) / L, uz = (g.z - p.z) / L;
  for (const f of [0.5, 0.4, 0.3]) {
    const r = Math.min(60, L * f), q = { x: p.x + ux * r, z: p.z + uz * r };
    let ok = !(A?.wallBetween && A.wallBetween(p, -1, q));
    for (let i = 1; ok && i <= r / 2; i++) { const x = p.x + ux * i * 2, z = p.z + uz * i * 2; if (W?.walkable?.(x, z) === false || (W?.waterDepthAt?.(x, z) || 0) > 0.3) ok = false; }
    if (ok) { C.at.x = q.x; C.at.z = q.z; rt.flags.k0102tm = { t: Math.round(rt.t), r: Math.round(r), L: Math.round(L) }; return; }
  }
}
const DEPTH_SHITARA_FLIP = { ...DEPTH_SHITARA, A: { ...DEPTH_SHITARA.A, team: 1 }, B: { ...DEPTH_SHITARA.B, team: 0 } };   // K661
// 設楽原：備ごとの寄せ、柵際の乱戦、内側への後退と合図の一斉射。細部は説による復元。
// 12/11 クラウドわ（kaito_play_1211 の16・17「自分は何もしていないのに任務が勝手に済む・流れで戦が終わる」）：破れ目・柳田前・殿の段を時の切りで済ませず、本人が着いて槍を合わせた時だけ進める（?k1211sh=0 で前）
const K1211SH = !(typeof location !== 'undefined' && /[?&]k1211sh=0/.test(location.search));
const K1227BF = !(typeof location !== 'undefined' && /[?&]k1227bf=0(&|$)/.test(location.search));
// 12/19 07 UTC クラウドせ：近い兵の顔の写しの材質が元の defines（UNIT_HQ）を引き継がず、同じ鍵のまま別の描き方を戦の中で組んでいた（?k1219sd=0 で前）
const K1219SD = !(typeof location !== 'undefined' && /[?&]k1219sd=0/.test(location.search));
const SH_K1226PG = !(typeof location !== 'undefined' && /[?&]k1226pg=0/.test(location.search));   // 12/26 追い討ちの段の味方呼びを命に関わらず（shGuard）
const SH_MORE = !(typeof location !== 'undefined' && /[?&]shmore=0/.test(location.search));   // 12/05 クラウド matomo：続きの段の任務をその場で札に・右上に出す（下の odaMore2 の後）
// 12/09 クラウドわ（おかしい所 510）：馬場の討死の後の殿の段の字。名乗った内藤・原が残ればその名、居なければ残兵を崩す
const SH_BABA = !(typeof location !== 'undefined' && /[?&]shbaba=0/.test(location.search));
const K1219FG = typeof location === 'undefined' || !/[?&]k1219fg=0/.test(location.search);   // 12/19 18 UTC クラウド 設楽原の持ち主：追い討ちで虎口へ回した布陣の備（池田の後備え など）を、武将に付ける共通の動き（fujinMoves）から外す
const K1219RG = typeof location === 'undefined' || !/[?&]k1219rg=0/.test(location.search);   // 12/19 21 UTC クラウド 設楽原の持ち主：追い討ちの間に立ち直った布陣の備も虎口から出す
const K1219SG2 = typeof location === 'undefined' || !/[?&]k1219sg2=0/.test(location.search);   // 12/19 21:30 UTC 設楽原の持ち主：崩れた後の武田の弾は本人へ四割五分
const K1225GC = !(typeof location !== 'undefined' && /[?&]k1225gc=0/.test(location.search));   // 12/25 05:30 UTC 設楽原の持ち主：崩れの後の弾の一発の止めにも倍（下の shRoutBlunt）
const K1225FW = !(typeof location !== 'undefined' && /[?&]k1225fw=0(&|$)/.test(location.search));   // 12/25 11:20 UTC 設楽原の持ち主：殿の段は馬場の討死まで退き口の奥の備を構えさせる（nfRearFarWait）
const K1230SK = !(typeof location !== 'undefined' && /[?&]k1230sk=0(&|$)/.test(location.search));   // 12/30 始まりの札の柵の字（K1990-shitara1）
const K1225ST = !(typeof location !== 'undefined' && /[?&]k1225st=0(&|$)/.test(location.search));   // 12/25 13:15 UTC 設楽原の持ち主：柳田前の段で命四割を切った名のある将を追って討つ（bot の手だけ・botBrain の［将討］）
const K1219SG = !(typeof location !== 'undefined' && /[?&]k1219sg=0/.test(location.search));   // 12/19 11 UTC クラウド 設楽原の持ち主：崩れの後（段4〜）の武田の弾が本人に当たる重さを六割に（下の shRoutBlunt）
function shBabaGone(rt) {
  const F = rt?.flags, N = F?.nf;
  if (!SH_BABA || !N || N.step !== 5 || !N.babaDead) return null;
  const nm = [F.naitoRear, F.haraRear].filter((u) => u?.alive).map((u) => u.name);
  return nm.length ? `退き口で${nm.join('・')}を討ち破る` : '退き口で殿の兵を崩す';
}
// 物差し 12/12 問7（急に騎乗しない）：崩れの刻にその場で馬に乗せるのは既定で止め、?shuma=1 の時だけ
const SH_UMA = typeof location !== 'undefined' && /[?&]shuma=1/.test(location.search);   // 12/05 クラウド 設楽原の持ち主：崩れの刻に口から遠ければ馬に乗せる
import { gauss, nm, centerOf, prewarmSteps, k712March } from './bhelp.js';
import { SH, shSide, allyGroup, enemyGroup, shPos, shMe, shGhostTick } from './shitaragahara/side.js';   // K661：両軍の側（元の戦と武田編 d11 が同じ setup・update を使う）
import { buildBobosaku, bobosakuBend } from './b_sunomata.js';
import { scenarioKey, RANKS } from './state.js';
import { S as SETTINGS } from './settings.js';
import { isTouch } from './touch.js';
import { MEM_BUDGET, REALCAP_Q } from './device_tier.js';   // 11/22 K564 設楽原の持ち主：記憶4GB 以下の携帯は見せ場の柵の鉄砲の列を半分の密さに・上限を記憶の予算に
import { tedoMemCap } from './tedorigawa/yasumi.js';   // K564 携帯の本物の兵の間引き（共通）
import { shFarThin } from './shitaragahara/memthin.js';   // K564 11/28 19:40：二百五十m 外の待ちの組を一人まで（携帯で250を越える時だけ）
import { shWaveThin, shFledThin, shHardCap, shFoeRoom, SH_FOE_KEEP } from './shitaragahara/memwave.js';
import { shFarPark } from './shitaragahara/farpark.js';   // K564 11/29 kaito2：百七十m 外・敵の居ない持ち場に立つ組を army.parked へ（携帯だけ・前線は削らない）   // K564 11/28 20:40 クラウドせ：百二十m 外で待つ川向こうの控えの備を六人まで（携帯で250を越える時だけ）
// 記憶の予算のある携帯（4GB 以下）は、見せ場（大宮前〜柳田前）の切れ目ない鉄砲の列の間を倍に（mem=4 の描かずの数えで本物が 463〜563・予算205）
const K653_OLD = typeof location !== 'undefined' && /[?&]k653old\b/.test(location.search);
// 12/19 クラウド 設楽原の持ち主：柵の向こうに残った本人の組の徒を寄せる（下の shSquadStrand・?k1219sq=0 で前）
const SQ_STRAND = !(typeof location !== 'undefined' && /[?&]k1219sq=0\b/.test(location.search));
const K0102SQ = !(typeof location !== 'undefined' && /[?&]k0102sq=0\b/.test(location.search));   // 1/02：塀の測れない詰まり（shSquadStrand）   // 測り比べ用（K653 の前の並び・数）
const K743_OLD = typeof location !== 'undefined' && /[?&]k743old\b/.test(location.search);   // 測り比べ用（K743 の前：寄せの撃ち手は一挺一張）
// 11/28 クラウド設楽原（K564 mem_budget 240 --mobile：記憶の分からない iPhone は本物の兵 4分 519・山 592。柵の味方だけで約240）：記憶の分からない携帯も同じ密さに
const SH_MEMK = isTouch ? 2 : 1;
// 12/08 kaito 12/04「柵の内にびっしり整列」：本人が歩く大宮前〜柳田前（z -300〜40）は携帯もパソコンと同じ詰め（二・四m 間）。遠い所は休む（army.parked）ので重さは本人の四十五m だけ。?k808=0 で前
const shWalkZ = (z) => z > -300 && z < 40;
// 12/11 JPjoy（kaito「長篠、敵がいなかった」「もうちょい自軍減らそう、長篠」）：携帯は柵の切れ目ない鉄砲の列だけで味方の本物が約190人になり、上限250を食って
//   武田の寄せが湧けず、本人の回りの敵が10〜40人だった。見せ場の列の間を二・四m→三・六m に（並び・三段・持ち場は同じ。数は三分の二）。?k1211nk=0 で前
// 12/12 JPjoy t48（kaito 12/11「もうちょい自軍減らそう」の続き）：携帯の見せ場の柵の列の間 三・六m→四・三m（並び・三段・持ち場は同じ）。寄せる武田の残る間を作る。?k1212foe=0 で前
const K1212FOE = !(typeof location !== 'undefined' && /[?&]k1212foe=0\b/.test(location.search));
const K1211NK = !(typeof location !== 'undefined' && /[?&]k1211nk=0(&|$)/.test(location.search));
// 12/24 kaito2 毎時（K839 kaito 12/11「もうちょい自軍減らそう、長篠」の続き）：柵の列の間を開いても、携帯は本人の四十五m 内の味方 77 人のうち 36 人が口の鉄砲組（野々村の五組）で、
//   目で見た数が変わらなかった。携帯は本人の行く二つの口の鉄砲組を一組四挺に（組の数・三つの柵への振り分け・並びは同じ）。パソコンは変えない。?k1224nk=0 で前
const K1224NK = isTouch && !(typeof location !== 'undefined' && /[?&]k1224nk=0\b/.test(location.search));
const K1224K356 = !(typeof location !== 'undefined' && /[?&]k1224k356=0(&|$)/.test(location.search));
const K1226IV = !(typeof location !== 'undefined' && /[?&]k1226iv=0(&|$)/.test(location.search));   // 12/26：休ませる柵の組は一番近い兵が霧の先の時だけ（shIdleFill）
const K542T = typeof location !== 'undefined' && /[?&]k542t=1\b/.test(location.search);   // 12/23 K542：端の鉄砲の組を本人の歩く柵へ。12/25 既定は切り（離れると組が消える根＝shIdleFill が直るまで）。?k542t=1 で入り
// 12/25 クラウド K1442の係（K356 の続き）：口の脇へ寄せた八挺の組は、本物の兵の上限（150・K1270）に掛かって組を立てる時から二人ずつしか出ず、写真で柵の際に二人だった。
//   → 兵の合計は同じまま、本人の立つ大宮前の口の脇の四組は八挺・柳田前の口の脇は五挺を先に取り（capKeep）、その分を本人の行かない遠い柵の組から減らす。?try=1 の裏・?k1442k356=0 で前
const K1442M = K1224K356 && isTouch && typeof location !== 'undefined' && /[?&]try=1(&|$)/.test(location.search) && !/[?&]k1442k356=0(&|$)/.test(location.search);
const shMemK = (z) => (isTouch && shWalkZ(z) && !(typeof location !== 'undefined' && /[?&]k808=0/.test(location.search)) ? (K1211NK ? (K1212FOE ? 1.8 : 1.5) : 1) : SH_MEMK);
import { nagashinojo } from './b_nagashinojo.js';
import { nagashinoFar, nagashinoNear } from './shitaragahara/nagashino_far.js';
import { lordGrace, shKillLord } from './shitaragahara/saigo.js';
import { shVis } from './shitaragahara/vis.js';   // 12/25 映っている兵を外さない
import { k518Look } from './shitaragahara/k518_look.js';   // おかしい所 518 大宮前で目を寄せ手へ一度
import { nobori as noboriRaw, tawara, lumber, stumps, yagura, hiraTateGeo, WOOD_MAT, paintGeo, umajirushi, solidRect } from './props.js';
// 11/30 stall_kick 係 Mac（K732⑥ 設楽原の Web の重さ）：幟の束（props.js noboriBatch）が形の高さ（3.5・4.5・5・6.5・8・10）×布三形に割れていた。
//   形は備の幟と同じ5で作り、元の高さは組の縦の伸び縮みで写す（見た目の高さは今まで通り。本能寺・真田丸と同じ手）
const SH_NB_H = 5;
function nobori(world, x, z, kind, h = 5) { const g = noboriRaw(world, x, z, kind, SH_NB_H); if (h !== SH_NB_H) g.scale.y *= h / SH_NB_H; return g; }
import { goten } from './castle_parts.js';
import { enemyJin } from './enemy_jin.js';
import { tabaGeo, tabaMat } from './taketaba.js';
import { hiddenSpot, seenSpot, inViewSpot, k830WaveSpot } from './spawn_sight.js';
import { sfx, enemyRush } from './audio.js';
import { battleEvent, EVENT_VOLLEY, EVENT_MESSENGER, EVENT_RETREAT } from './battle_events.js';
import { sightPoint, sightUnit, sightScreenUnit } from './battle_sight.js';
import { sendOrder, prewarmRunner } from './denrei.js';
import { seasonOf, sky } from './b_shared.js';
import { depthTick } from './b_depth.js';
import { DEPTH_SHITARA } from './shitaragahara/depth.js';
import { camp } from './b_mid.js';
import { demBlend, demSample } from './dem.js';
import { drawGroundAt } from './render_camera.js';
import { WIND_STATE } from './world.js';
import { localClear } from './army_local_way.js';
import { slopeLitter, contactLitter, groundFlagVariant } from './army_ground.js';
import { rockShape, rockTuftShape, groundRocks } from './rock_shape.js';
import * as THREE from 'three';
import { viewCull } from './terrain_view.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { flagTexture, flagCanvas } from './textures.js';
import { timeslipField, fieldGrassGeo, fieldGrassMat } from './timeslip_field.js';
import { goalsTick } from './hud_goals.js';
import { FACTION } from './units_data.js';
// 15分の構成（docs/oda15_plan_1108.md 17）：段の中身は shitaragahara/ に一段一ファイル
import * as ST_INTRO from './shitaragahara/intro.js';
import { allyFollowTick } from './ally_follow.js';
import * as ST_BREACH from './shitaragahara/breach.js';
import * as ST_HARA from './shitaragahara/hara.js';
import * as ST_YOIN from './shitaragahara/yoin.js';
import * as ST_WALL from './shitaragahara/teppo_wall.js';
import * as ST_TAME from './shitaragahara/tameshi.js';
import * as ST_MEISHO from './shitaragahara/meisho.js';
import * as ST_ITSU from './shitaragahara/itsuwa.js';   // 12/10 クラウドか：本の逸話を居合わせた時だけの演出に（山県の最期・家康の胸の内・?shitsu=0 で前）
import * as ST_SOKO from './shitaragahara/sokogeki.js';
import * as ST_PLUS from './shitaragahara/plus.js';
import * as ST_K1119 from './shitaragahara/k1119.js';   // kaito 11/19：柵の外へ出さない・騎馬の波・将を柵のすぐ後ろへ
// 地面を作る前に標高を読み終える。後から届いても地面の格子は作り直されない。
let DEM = null;
useTerrain('dem_shitaragahara', (data) => { DEM = data; });
import { tagZones, gapSize, inArc, assignBands, ceaseBands, kamaeBands, volleyBands, rollBands, losTick, reserveTick } from './yasen_jinchi.js';
import { isEn, addEn, tr as f75tr } from './i18n.js';
const F75MARK = typeof location !== 'undefined' && /[?&]f75mark=1/.test(location.search);   // 12/25 F75：英語の時だけ将の名の幟を英語にする（?f75mark=1・既定切）
import { sideGuard } from './guard_refill.js';
import { debanAto, debanShort } from './k0102_deban.js';   // 1/02 競4-2b：一番手の真田隊が開戦の上限で六人に削られたまま柵へ来る（?k0102db=0 で前）
import { bushouFamous } from './bushou_roster.js';   // 11/30 K659：大久保兄弟は上役が大久保の筋だけ   // 11/21 クラウド17：追い討ちの段で深手で囲まれたら近くの味方の組が本人の横へ（共通の形）
import { F84CTX } from './f84_leak.js';   // 12/25 F84 ?f84ctx=1
// K516 英語の時だけ設楽原の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_shitaragahara.js').then((m) => addEn(m.default)).catch(() => {});

// 討死・負傷離脱・戦場から消えた相手への攻撃を外す。寄せ手の狙いは通常の判断へ任せる。
// 主人公の近くへ来ただけで一隊全員の狙いを主人公へ固定しない（11/9 仕様37）。
function clearFallenTargets(rt, dt) {
  const F = rt.flags;
  if ((F._huntT = (F._huntT || 0) - dt) > 0) return;
  F._huntT = 0.5;
  for (let gi = 0, GS = rt.army.groups; gi < GS.length; gi++) {   // K738：番号で読む（同じ順・同じ答え）
    const g = GS[gi];
    if (g.focus && (!g.focus.alive || g.focus.gone || g.focus.noTarget || g.focus.woundOut || g.focus.rearWound)) g.focus = null;
    for (let ui = 0, US = g.units; ui < US.length; ui++) {
      const u = US[ui];
      if (!u.alive || u.isPlayer) continue;
      if (u.target && (!u.target.alive || u.target.gone || u.target.noTarget || u.target.woundOut || u.target.rearWound)) { u.target = null; u.aiT = 0; }
      if (u.atk?.target && (!u.atk.target.alive || u.atk.target.gone || u.atk.target.noTarget || u.atk.target.woundOut || u.atk.target.rearWound)) { u.atk = null; u.aiT = 0; }
      if (u.swing?.target && (!u.swing.target.alive || u.swing.target.gone || u.swing.target.noTarget || u.swing.target.woundOut || u.swing.target.rearWound)) { u.swing = null; u.aiT = 0; }
    }
  }
}

// 10/31 mini の点付け：開戦25秒の本人の位置と向きは流すたびに変わり、決まった所に置いた押し合いが画面から外れた。
// 開戦から win 秒の間、本人の前（カメラの向く先）の foeD 歩へ近い敵の組を、allyD 歩へ味方の組を寄せ続け、
// 画面の正面で斬り合わせる。兵は足さず、瞬間移動もしない（歩いて寄る）。時が過ぎたら元の下知へ戻す。
function heroFrontClash(rt, dt, o = {}) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  const F = rt.flags, P = rt.player.u;
  const H = F._hfc || (F._hfc = { t: 0, t0: rt.t, saved: new Map() });
  if (H.done || (H.t -= dt) > 0) return;
  H.t = 0.5;
  if (rt.t - H.t0 > (o.win ?? 50) || rt.over || F.ending || !P?.alive || (o.active && !o.active(rt))) {
    for (const [g, s] of H.saved) { g.order = s.order; g.path = s.path; g.pathIdx = s.pathIdx; g.noAI = s.noAI; g.aggro = s.aggro; }
    H.saved.clear(); H.done = true; return;
  }
  const e = rt.camera?.matrixWorld?.elements;
  let fx = e ? -e[8] : 0, fz = e ? -e[10] : 0, L = Math.hypot(fx, fz);
  if (L < 0.3) { fx = Math.sin(P.heading); fz = Math.cos(P.heading); L = 1; }
  fx /= L; fz /= L;
  // 戦の視点が決まった向き（例：表門）を見る時は、その向きを使う
  const D = o.dir && o.dir(rt);
  if (D) { const l = Math.hypot(D.x, D.z) || 1; fx = D.x / l; fz = D.z / l; }
  const pick = (foe, want, d) => {
    let x = P.pos.x + fx * d, z = P.pos.z + fz * d;
    if (o.clamp) ({ x, z } = o.clamp(x, z));
    // 前が塀・柵の向こうなら、本人の手前の側（壁の内）まで縮める
    for (let k = 0; k < 3 && rt.army.wallBetween(P.pos, -1, { x, y: P.pos.y, z }); k++) { d *= 0.6; x = P.pos.x + fx * d; z = P.pos.z + fz * d; if (o.clamp) ({ x, z } = o.clamp(x, z)); }
    const list = [];
    for (const g of rt.army.groups) {
      if ((g.team !== P.team) !== foe || g.isPlayerSquad || g.routed || g.count < 2 || (o.skip && o.skip(g, foe))) continue;
      if (g.assault || g.siegeAI || g.units.some((u) => u.alive && (u.type === 'busho' || u.isLord || u === rt.flags.nb))) continue;
      const c = g.center(), r = Math.hypot(c.x - x, c.z - z);
      // 塀・柵・門の向こうの組は寄せない（壁に詰まって突っ立つ）
      if (r < (o.reach ?? 70) && !rt.army.wallBetween({ x: c.x, y: P.pos.y, z: c.z }, -1, { x, y: P.pos.y, z })) list.push([r, g]);
    }
    list.sort((a, b) => a[0] - b[0]);
    const out = []; let n = 0;
    for (const [, g] of list) { if (n >= want) break; out.push(g); n += g.count; }
    out.forEach((g, k) => {
      if (!H.saved.has(g)) H.saved.set(g, { order: g.order, path: g.path, pathIdx: g.pathIdx, noAI: g.noAI, aggro: g.aggro });
      const side = (k - (out.length - 1) / 2) * 6 + (foe ? 0 : 1.5);
      g.order = 'hold'; g.noAI = true; g.aggro = Math.max(g.aggro || 0, 9);
      if (g.focus && g.focus !== P) g.focus = null;
      g.anchor.x = x + fz * side; g.anchor.z = z - fx * side;
      g.facing = foe ? Math.atan2(-fx, -fz) : Math.atan2(fx, fz);
    });
  };
  pick(true, o.foeN ?? 22, o.foeD ?? 15);
  pick(false, o.allyN ?? 16, o.allyD ?? 9);
}
// 横・奥行き・高さを同じ二分の一にする。南北だけ十倍以上縮めていた旧配置は使わない。
// 鉄砲は柵の口を通り、内側の道から支援の位置へ移る。
function gunRoad(rt, g, z, x, side) {
  const c = g.center();
  // 口は階段（一の柵 z−6〜z・二の柵 z+3〜z+9・三の柵 z+12〜z+18）。外・柵の間から来る組は口を順に抜ける（shChain）。
  const gi = shGateI(z), zc = shZone(c.x, gi, c.z), zt = shZone(x, gi, side);
  const path = zc !== zt ? [[c.x, c.z], ...shChain(zc, zt, gi, c.x, x), [x, side]] : [[c.x, c.z], [x, c.z], [x, side]];
  const a = { x: 0, z: 0 }, b = { x: 0, z: 0 };
  for (let i = 1; i < path.length; i++) {
    a.x = path[i - 1][0]; a.z = path[i - 1][1]; b.x = path[i][0]; b.z = path[i][1];
    if (rt.army.wallBetween(a, -1, b, false)) return null;
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 3);
    for (let j = 1; j <= n; j++) if (!rt.world.walkable(a.x + (b.x - a.x) * j / n, a.z + (b.z - a.z) * j / n)) return null;
  }
  return path;
}
// K653①：その列（row）の柵の、z±half の内で一番西（柵の内の側）の線。無ければ fb
function shFenceXMin(fence, row, z, half, fb) {
  let x = Infinity;
  for (const s of fence || []) {
    if (s.row !== row || s.shBaffle || !s.seg) continue;
    const [ax, az, bx, bz] = s.seg;
    if (Math.max(az, bz) < z - half || Math.min(az, bz) > z + half) continue;
    x = Math.min(x, ax, bx);
  }
  return x < Infinity ? x : fb;
}
function readyCount(g) {
  let n = 0;
  for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.gone && !u.noTarget) n++;
  return n;
}
// 徒歩が退いても、柵内で戦う騎馬が残れば寄せは終わらない。
function waveDefeated(g) {
  return (g.routed || readyCount(g) === 0)
    && (!g.cavSent || g.cavalry.routed || readyCount(g.cavalry) === 0);
}
function shCavalry(rt, g) {
  const F = rt.flags, cav = g.cavalry;
  const footGone = g.routed || readyCount(g) === 0;
  // 柵を破った直後に徒歩が崩れた時も、まだ加勢していない騎馬を置き去りにしない。
  if (footGone && !g.cavSent && !g.escortsRetiring) {
    g.escortsRetiring = true;
    for (const q of [cav, g.missiles]) if (readyCount(q) && !q.routed) {
      q.onArrive = null; q.path = null; q.focus = null; q.fire = false; q.holdFire = true;
      q.noRout = false; q.order = 'retreat'; q.dest = { x: 690, z: g.def.z }; q.fleeDir.x = 1;
    }
  } else if (!g.cavSent && !cav.routed && readyCount(cav)
      && !footGone && !(g.cavCheckAt > rt.t) && (g.opened || g.center().x < SB.x0 + 18)) {
    g.cavCheckAt = rt.t + 0.5;
    if (!g.cavApproach) {
      g.cavApproach = true; cav.order = 'move'; cav.dest = { x: SB.x0 + 6, z: g.lane.z };
    }
    // 徒歩が取り付く間に騎馬も口の前へ寄せ、開いたら間を置かずに続く。
    if (rt.t - g.attackAt >= 6 && (g.opened || gapSize(F.fence, zoneOfZ(g.def.z)).m >= 7)) {
      g.cavSent = true;
      cav.formation = 'column'; cav.colW = 1; cav.aggro = 2; cav.roadColumn = true;
      const tail = Math.max(0, readyCount(cav) - 1) * cav.layout(cav.initial).sd * 1.3;
      cav.order = 'path'; cav.pathIdx = 0; cav.dest = null;
      cav.path = [[SB.x0 + 6, g.lane.z], [INNER_POST_X - tail - 1, g.lane.z]];
      cav.arriveCount = readyCount(cav);
      cav.onArrive = (q) => { q.noRout = false; q.order = 'attack'; q.seekRange = 24; q.aggro = 14; };
    }
  }
  // 傷も前進もない騎馬だけが柵間に残った時は退かせ、次の寄せを詰まらせない。
  if (g.cavSent && !cav.routed && readyCount(cav) && !(cav.shCheckAt > rt.t)) {
    cav.shCheckAt = rt.t + 0.5;
    if (cav.order === 'path') cav.arriveCount = readyCount(cav);
    const c = cav.center(), n = readyCount(cav);
    let hp = 0;
    for (const u of cav.units) if (u.alive && !u.fleeing && !u.woundOut && !u.gone) hp += u.hp;
    if (n !== cav.shN || hp !== cav.shHp || cav.shX == null || Math.hypot(c.x - cav.shX, c.z - cav.shZ) > 2) {
      cav.shN = n; cav.shHp = hp; cav.shX = c.x; cav.shZ = c.z; cav.shMovedAt = rt.t;
    } else if (rt.t - cav.shMovedAt > 18) { cav.noRout = false; cav.morale = 0; }
  }
  if (waveDefeated(g) && !g.missilesRetiring) {
    g.missilesRetiring = true;
    g.missiles.onArrive = null; g.missiles.path = null; g.missiles.focus = null;
    g.missiles.fire = false; g.missiles.holdFire = true;
    g.missiles.order = 'retreat'; g.missiles.dest = { x: 690, z: g.def.z };
  }
}
// 退く殿へ追いついた時だけ、現在の兵の位置で守りに移る。
// 既存の到着処理で無敵・敗走禁止を解く。増兵や回復はしない。
function shRearStand(rt) {
  const F = rt.flags, R = F.rear;
  if (F.rearAtExit) return;
  const at = F.rearGuidePoint;
  R.anchor.x = at.x; R.anchor.z = at.z;
  R.path = null; R.dest = null; R.onArrive = null;
  F.rearAtExit = true;
  F.chaseRearDefend(R);
}
// K332（kaito 11/15）：撃った後の煙の幕の中では、武田の寄せ手は柵も鉄砲衆も見えない。
// 足が鈍り（手探りで進む）、柵の前で打ち物も当たりにくくなり、撃たれ続けて損害を重ねる。
// 画質で遊びを変えないよう、幕の絵ではなく最後に撃った時刻で決める。半秒ごと・新しい物は作らない。
const SH_BLIND_LIFE = 16, SH_BLIND_SPEED = 2.2, SH_BLIND_DMG = 0.7;
function shSmokeBlind(rt) {
  const F = rt.flags;
  if (rt.t < (F.shBlindAt ?? 0)) return;
  F.shBlindAt = rt.t + 0.5;
  // 二つの煙の枠を直接読む。半秒ごとの配列の結合をしない。
  const bands = F.smokeBands, pool = F.smokePool, guns = F.guns;
  const bandN = bands?.length || 0, smokeN = bandN + (pool?.length || 0), off = F.ending || F.pursuit;
  for (const g of rt.army.groups) {
    if (g.team !== SH.tak) continue;
    let blind = false;
    if (!off && !g.rout && g.order !== 'retreat' && g.units.length) {
      const c = g.center();
      if (c.x > SB.x0 - 2 && c.x < SB.x0 + 30) {
        for (let i = 0; i < smokeN && !blind; i++) {
          const s = i < bandN ? bands[i] : pool[i - bandN], t0 = Math.max(s.lastShot ?? -99, s.shotAt ?? -99);
          if (rt.t - t0 > SH_BLIND_LIFE) continue;
          const gz = s.z ?? guns?.[i]?.center?.().z;
          if (gz != null && Math.abs(c.z - gz) < 24) blind = true;
        }
      }
    }
    if (blind && !g.shBlind) {
      g.shBlind = true;
      g.shBlindSpeed0 = g.speed; g.shBlindDmg0 = g.dmgMult;
      g.speed = Math.min(g.speed || 3, SH_BLIND_SPEED); g.shBlindSpeedSet = g.speed;
      g.dmgMult = (g.dmgMult ?? 1) * SH_BLIND_DMG; g.shBlindDmgSet = g.dmgMult;
      if (!F.shBlindSaid) {
        F.shBlindSaid = true;
        rt.say('使番', '煙で見えぬ！　柵の前の敵を見失うな！', 3.5);
      }
    } else if (!blind && g.shBlind) {
      g.shBlind = false;
      // 煙の間にほかの下知が足や力を変えていれば、それを残す。
      if (g.speed === g.shBlindSpeedSet) g.speed = g.shBlindSpeed0;
      if (g.dmgMult === g.shBlindDmgSet) g.dmgMult = g.shBlindDmg0;
    }
  }
}
// K332 11/18 さ：柵の全長の鉄砲衆が撃った所にも煙の幕を立てる（口の五組と同じ幕・八枚を使い回す）。
//   近く（柵に沿って18m 内）にまだ残る幕があれば、それへ重ねて濃くする。新しい物は作らない。画質に依らず同じ時刻で決める。
function shSmokeFence(rt, field) {
  const F = rt.flags, pool = F.smokePool;
  if (!pool?.length || F.ending || F.pursuit) return;
  const bands = F.smokeBands, bandN = bands.length, smokeN = bandN + pool.length;
  // 鉄砲の二列と煙の二枠を、発砲順を変えずに直接読む。
  for (let li = 0; li < 2; li++) {
    const list = li === 0 ? F.denseGuns : F.lineGuns;
    if (!list) continue;
    for (let gi = 0; gi < list.length; gi++) {
      const units = list[gi].units;
      for (let ui = 0; ui < units.length; ui++) {
        const u = units[ui];
        if (!(u.fireT > 0)) { u.shSmokeSeen = false; continue; }
        if (u.shSmokeSeen) continue;
        u.shSmokeSeen = true; F.shFenceShots = (F.shFenceShots || 0) + 1;
        const mx = field ? u.shMuzzleX ?? u.pos.x + 2 : u.pos.x + 2;
        const my = field ? u.shMuzzleY ?? u.pos.y + 1.5 : u.pos.y + 1.5;
        const mz = field ? u.shMuzzleZ ?? u.pos.z : u.pos.z;
        let s = null;
        for (let bi = 0; bi < smokeN; bi++) {
          const b = bi < bandN ? bands[bi] : pool[bi - bandN];
          if (rt.t - Math.max(b.lastShot ?? -99, b.shotAt ?? -99) < 28 && Math.abs(b.z - mz) < 18) { s = b; break; }
        }
        if (!s) {
          s = pool[0]; F.shFenceNew = (F.shFenceNew || 0) + 1;
          for (const b of pool) if (Math.max(b.lastShot, b.shotAt) < Math.max(s.lastShot, s.shotAt)) s = b;
          s.shotN = 0; s.shotAt = rt.t;
          s.x = mx; s.y = my; s.z = mz;
          s.vx = WIND_STATE.dirX * WIND_STATE.gust * 0.6;
          s.vz = WIND_STATE.dirZ * WIND_STATE.gust * 0.6;
        }
        if (s.pool) { s.shotN = (s.shotN || 0) + 1; s.lastShot = rt.t; if (!field) s.shotAt = rt.t; }
        else if (rt.t - s.lastShot > 2) { s.shotN = (s.shotN || 0) + 1; s.lastShot = rt.t; }
      }
    }
  }
}
// 実際に続けて撃った組だけ硝煙を厚くする。共通の煙の枠を使い回す。
function shSmoke(rt) {
  const field = SETTINGS.quality === 'high';
  shSmokeFence(rt, field);
  for (let i = 0; i < rt.flags.guns.length; i++) {
    const g = rt.flags.guns[i];
    for (const u of g.units) {
      if (!(u.fireT > 0)) { u.shSmokeSeen = false; continue; }
      if (u.shSmokeSeen) continue;
      u.shSmokeSeen = true;
      const smoke = rt.flags.smokeBands[i];
      if (!field) smoke.shotAt = rt.t;
      if (rt.t - (g.shShotAt ?? -9) > 0.6) { g.shShotAt = rt.t; g.shShotN = 0; }
      g.shShotN++;
      // 高では本物の発砲音が一挺ずつ鳴る。二発目へ架空の一斉射を重ねない。
      if (!field && g.shShotN === 2 && rt.t - (g.shVolleySoundAt ?? -9) >= 8) {
        g.shVolleySoundAt = rt.t;
        sfx('volley', 0.65);
      }
      const heading = field ? u.shMuzzleHeading ?? u.heading : u.heading;
      const fx = Math.sin(heading), fz = Math.cos(heading);
      const mx = field ? u.shMuzzleX ?? u.pos.x + fx * 2 : u.pos.x + fx * 2;
      const my = field ? u.shMuzzleY ?? u.pos.y + 1.5 : u.pos.y + 1.5;
      const mz = field ? u.shMuzzleZ ?? u.pos.z + fz * 2 : u.pos.z + fz * 2;
      if (field) {
        // 煙が残る間は発生点を固定する。続く銃口の煙は既存の粒で重ね、
        // 一枚の煙を別の射手へ引き戻したり、広がりを最初からやり直したりしない。
        // K332 高：撃つたびに同じ幕へ重ねて濃くする。幕が消え切るまでは始めの時と場所を保ち、縮めてやり直さない。
        smoke.shotN = rt.t - (smoke.lastShot ?? -99) < 28 ? (smoke.shotN || 0) + 1 : 1;
        smoke.lastShot = rt.t;
        if (smoke.shotN === 1) {
          smoke.shotAt = rt.t;
          smoke.x = mx; smoke.y = my; smoke.z = mz;
          smoke.vx = WIND_STATE.dirX * WIND_STATE.gust * 0.6;
          smoke.vz = WIND_STATE.dirZ * WIND_STATE.gust * 0.6;
          // 幕は柵に沿って南北へ張る（狙う向きで斜めや横向きにすると、武田の側から細い筋に見える）
          smoke.mesh.rotation.y = Math.PI / 2;
        }
      }
      rt.army.smoke(mx, my, mz, fx, fz, 2.4);
      // 高の厚い硝煙は実際に撃った二人から一つずつ。同じ銃口へ二重に置かない。
      if (field && g.shShotN <= 2) rt.world.gunSmoke(mx, mz, 0xeeeae2);
      if (g.shShotN === 1) {
        if (!field) {
          rt.world.gunSmoke(u.pos.x + fx * 2, u.pos.z + fz * 2, 0xc9c4b8);
          rt.world.gunSmoke(u.pos.x + fx * 4.5 + fz * 0.8, u.pos.z + fz * 4.5 - fx * 0.8, 0xb7b2a6);
        }
        // 高では持ち場で弾を込める。一人目の発砲で、まだ狙う同じ列まで動かさない。
        const h = g.shRow;
        if (!field && h && !rt.flags.pursuit && !(h.shReturnAt > rt.t)) {
          h.shReturnAt = rt.t + 6;
          const postX = h.army.cx, postZ = h.army.cz;
          h.moveTo(postX - 0.8, postZ, 1);
          // 移動後の位置ではなく、撃つ前の持ち場へ戻す。斉射のたびに列を後退させない。
          rt.after(6, () => { if (!rt.flags.ending && !rt.flags.pursuit) h.moveTo(postX, postZ, 1); });
        }
      }
    }
  }
}
// 箱の空いた隅でなく、見える体の表面を坂へ接地する。
// 回転途中も落馬時にだけ測り、倒れる間は保存した高さを使う。
function shHorseRest(rt, horse) {
  const floor = drawGroundAt(rt.world, horse.position.x, horse.position.z);
  const ground = rt.flags.horseGround || (rt.flags.horseGround = {
    heightAt: (x, z) => drawGroundAt(rt.world, x, z)
  });
  const visible = horse.visible;
  horse.visible = true;
  horse.rotation.order = 'YXZ';
  horse.position.y = floor;
  horse.rotation.z = 0;
  contactLitter(horse, ground, floor, .015);
  horse.userData.shStandY = horse.position.y;
  horse.userData.shStandQ = horse.quaternion.clone();
  horse.position.y = floor;
  horse.rotation.z = (horse.userData.shFallSide || -1) * 1.5;
  slopeLitter(horse, ground, floor);
  contactLitter(horse, ground, floor, .015);
  horse.userData.shLieY = horse.position.y;
  horse.userData.shLieQ = horse.quaternion.clone();
  if (SETTINGS.quality === 'high') {
    // 胴が横へ張り出す途中も地面を突き抜けない。形の支点は共通処理で使い回す。
    const heights = new Float32Array(17);
    for (let i = 0; i < heights.length; i++) {
      horse.quaternion.slerpQuaternions(horse.userData.shStandQ, horse.userData.shLieQ, i / (heights.length - 1));
      horse.position.y = floor;
      contactLitter(horse, ground, floor, .015);
      heights[i] = horse.position.y;
    }
    horse.userData.shFallHeights = heights;
  }
  shHorseTilt(horse, 0);
  horse.visible = visible;
}
function shHorseTilt(horse, k) {
  // 姿勢と高さを同じ間でつなぎ、倒れ切った時の音と土にも合わせる。
  const fall = SETTINGS.quality === 'high' ? k * k * (3 - 2 * k) : k;
  horse.quaternion.slerpQuaternions(horse.userData.shStandQ, horse.userData.shLieQ, fall);
  const heights = SETTINGS.quality === 'high' && horse.userData.shFallHeights;
  if (heights) {
    const at = fall * (heights.length - 1), i = Math.min(heights.length - 2, Math.floor(at));
    horse.position.y = heights[i] + (heights[i + 1] - heights[i]) * (at - i);
  } else horse.position.y = horse.userData.shStandY + (horse.userData.shLieY - horse.userData.shStandY) * fall;
}
// 倒れた幟は竿ごと伏せる。布の留め辺を保ち、自由な裾だけ皺にする。
// 皺の原形は共有し、倒れた時だけ布を坂へ沿わせる。
const SH_FLAG_POINT = new THREE.Vector3(), SH_FLAG_INVERSE = new THREE.Matrix4();
function shGroundFlag(rt, g) {
  if (g.userData.shGrounded) return;
  const flag = g.userData.flag, source = flag.geometry;
  const cache = rt.flags.groundFlagGeos || (rt.flags.groundFlagGeos = new Map());
  let geo = cache.get(source);
  if (!geo) {
    geo = source.clone(); geo.computeBoundingBox();
    const box = geo.boundingBox, p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const free = (x - box.min.x) / (box.max.x - box.min.x);
      const loose = (box.max.y - y) / (box.max.y - box.min.y);
      p.setXYZ(i, x - free * loose * 0.14, y + free * loose * 0.10,
        -0.015 - Math.abs(Math.sin(x * 19 + y * 11)) * 0.10 * free * loose);
    }
    geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    cache.set(source, geo);
  }
  flag.geometry = geo; flag.material = groundFlagVariant(flag.material);
  g.rotation.set(Math.PI / 2, g.rotation.y, 0, 'YXZ');
  g.position.y = drawGroundAt(rt.world, g.position.x, g.position.z);
  slopeLitter(g, rt.world, g.position.y);
  const visible = flag.visible;
  flag.visible = true; // 画面外で隠れた旗も、竿と布を測ってから元の表示へ戻す。
  contactLitter(g, rt.world, g.position.y, 0.025);
  // 長い竿の端を支える高さだけでは、窪地の上に布が板状に浮く。
  // 竿は直線のまま残し、布だけを描く地面へ垂らす。毎コマは調べない。
  geo = geo.clone();
  flag.geometry = geo;
  cache.set(g, geo);
  g.updateMatrixWorld(true);
  SH_FLAG_INVERSE.copy(flag.matrixWorld).invert();
  const p = geo.attributes.position, box = geo.boundingBox;
  for (let i = 0; i < p.count; i++) {
    const free = Math.max(0, Math.min(1, (p.getX(i) - box.min.x) / (box.max.x - box.min.x)));
    SH_FLAG_POINT.fromBufferAttribute(p, i).applyMatrix4(flag.matrixWorld);
    const y = drawGroundAt(rt.world, SH_FLAG_POINT.x, SH_FLAG_POINT.z);
    if (!Number.isFinite(y)) continue;
    const fold = Math.abs(p.getZ(i));
    // 竿への留め辺は動かさず、自由な裾へ向かって地面へ落とす。
    SH_FLAG_POINT.y += (y + 0.025 + fold - SH_FLAG_POINT.y) * Math.sqrt(free);
    SH_FLAG_POINT.applyMatrix4(SH_FLAG_INVERSE);
    p.setXYZ(i, SH_FLAG_POINT.x, SH_FLAG_POINT.y, SH_FLAG_POINT.z);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
  flag.visible = visible;
  g.userData.shGrounded = true;
}
// 馬の実際の討死・落馬だけを柵際に残す。形と材質は元の馬と共有する。
function shFallenHorse(rt, u) {
  const F = rt.flags;
  if (u.shHorseShown || !u.horse || u.team !== SH.tak || Math.abs(u.pos.x - SB.x0) > 35 || F.fallenHorses.length >= 6) return;
  u.shHorseShown = true;
  // 同じ虎口で続けて落馬しても、写した馬を同じ場所へ積み重ねない。
  for (const q of F.fallenHorses) if (Math.hypot(q.horse.position.x - u.pos.x, q.horse.position.z - u.pos.z) < 4) return;
  for (const band of F.frontBands) if (band.fallenHorse?.visible
      && Math.hypot(band.fallenHorse.position.x - u.pos.x, band.fallenHorse.position.z - u.pos.z) < 4) return;
  const horse = u.horse.clone(true);
  // 左右と崩れる速さを個体ごとに変え、同じ型の横倒しが続くのを避ける。
  if (SETTINGS.quality === 'high') horse.userData.shFallSide = u.id % 2 ? 1 : -1;
  horse.position.set(u.pos.x, rt.world.heightAt(u.pos.x, u.pos.z) + 0.55, u.pos.z);
  horse.rotation.set(0, u.heading, 0);
  horse.traverse((m) => { if (m.isMesh) { m.onBeforeRender = () => {}; delete m.userData.lod; } });
  shHorseRest(rt, horse);
  rt.scene.add(horse);
  F.fallenHorses.push({ horse, at: rt.t, duration: SETTINGS.quality === 'high' ? 0.58 + (u.id % 7) * 0.045 : 0.7 });
}
function shPostFlag(rt, p = rt.flags.commandPt) {
  const F = rt.flags;
  F.holdFlag.visible = true;
  // 背後の視点と持ち場の間を空け、旗は前寄りの脇へ据える。
  F.holdFlag.position.set(p.x + 2, drawGroundAt(rt.world, p.x + 2, p.z + 9), p.z + 9);
}
function shHoldFlag(rt) {
  const F = rt.flags, p = F.commandPt;
  // 旗が脇へ移った時も仙石の組と近い守兵が同じ持ち場へ寄る。
  // 射手の前は空け、増援を湧かせず既存の組を動かす。
  postRoad(rt, F.spears[0], p);
  const guard = F.spears[Math.abs(p.z - MOUTHS[0].z) < 60 ? 1 : 2];
  if (guard && readyCount(guard)) postRoad(rt, guard, { x: p.x - 3, z: p.z + 7 });
  // 持ち場の真上に竿を立てず、槍組の脇へ置く。背後の視点を布で覆わない。
  shPostFlag(rt);
  // 奥の柵の危険が続く間は、戻り先の印を後退や判断で消さない。
  rt.unmark('next_mouth');
  rt.marker('command', p, '内側の槍の持ち場', SH_HOLD_GUIDE);
}
function gunsLoaded(gs) {
  let living = false;
  for (const g of gs) if (!g.routed) for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.gone && !u.noTarget && !u.sidearm && u.gunAmmo !== 0 && u.type === 'gun') {
    living = true; if (!u.reload) return true;
  }
  return !living;
}

// 土塁の切れ目から奥の道へ出て、次の虎口へ進む。道筋は下知の時だけ作る。
function postRoad(rt, g, pt) {
  const c = g.center(), route = rt.flags.fenceRoute;
  g.focus = null; g.pending = null; g.aggro = 2; g.roadColumn = true;
  // 11/19・11/20 iMac：三つの口は階段。柵をまたぐ時は口を順に抜ける（shChain）。遠い持ち場へは奥の道（rearX）を回る
  const gi = shGateI(c.z), ni = shGateI(pt.z), zc = shZone(c.x, gi, c.z), zt = shZone(pt.x, ni, pt.z);
  const col = () => { g.order = 'path'; g.formation = 'column'; g.colW = 1; g.pathIdx = 0; g.dest = null; };
  if (Math.abs(c.z - pt.z) > 24 || gi !== ni && zc !== zt) {
    col();
    const head = zc === 4 ? [[Math.min(c.x, route.rearX), c.z]] : shChain(zc, 4, gi, c.x, route.rearX);
    const tail = zt === 4 ? [[route.rearX, pt.z]] : shChain(4, zt, ni, route.rearX, pt.x);
    g.path = [...head, ...tail, [pt.x, pt.z]];
  } else if (zc !== zt) {
    col();
    g.path = [...shChain(zc, zt, gi, c.x, pt.x), [pt.x, pt.z]];
  } else { g.order = 'move'; g.dest = pt; g.path = null; }
  g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI / 2; q.formation = pt.x > route.rearX ? 'column' : q.kind === 'gun' || q.kind === 'bow' ? 'line' : 'yari'; q.colW = 1; };
}

// 知らせの発生時だけ使番を出す。到着・討死は共通の実際の移動で判定する。
// 本物の兵の枠は共通の二百五十人を守る。届かなくても戦の流れは止めない。
function shReport(rt, text, dur = 3, source = null, wave = null) {
  const F = rt.flags;
  F.reportAt ??= Object.create(null);
  if (F.reportAt[text] != null) return;
  F.reportAt[text] = rt.t;
  const pursuit = !!F.pursuit;
  const chaseOrdered = !!F.chaseOrdered;
  const withdrew = !!wave?.withdrew;
  if (!source) {
    const z = wave ? wave.def.z : /南|山県|赤備え/.test(text) ? MOUTHS[2].z
      : /北|真田|丸山/.test(text) ? MOUTHS[0].z : MOUTHS[1].z;
    source = /羽柴/.test(text) ? { x: REAR_POSTS[1][1], z: REAR_POSTS[1][2] }
      : { x: F.fenceRoute.rearX, z };
  }
  sendOrder(rt, source, rt.player.u, { id: 'report', apply() {
    // 戦況が変わった後に、済んだ寄せの下知を届け直さない。
    if (F.ending || rt.over || !rt.player.u.alive || !!F.pursuit !== pursuit || !!F.chaseOrdered !== chaseOrdered || wave?.doneWave || !!wave?.withdrew !== withdrew) return;
    // 寄せ手が退いた後には、済んだ敵を迎え撃つ下知を届けない。
    if (wave && waveDefeated(wave)) return;
    rt.say('使番', text, dur);
  } }, { team: 0, faction: F.oda ? 'oda' : 'tokugawa' });
}
// 使番も三重の柵の口と奥の道を使う。行き先の入れ物は兵ごとに使い回す。
const K1212PG = !(typeof location !== 'undefined' && /[?&]k1212pg=0/.test(location.search));
function shRunnerWay(army, u, target) {
  // 本人（bot の goTo だけが呼ぶ）も、柵の外へ出た後は口を通って戻る（11/11 クラウドか：柳田前の段で
  //   bot が柵の外 (20〜50,-16〜-66) を八百秒回り、原の寄せが終わらず任務失敗になっていた）。
  //   柵の内での移りは変えない（内の小さな当たりで口へ回り直して止まる）。外から内へ戻る時だけ。
  // 柵を破った赤備えの騎馬も、まだ立つ柵の前で内の敵へ向いて止まらず、破れ目を通って入る
  //   （11/11 クラウドか：act bot で騎馬が (13,-158〜-162) で39m 先の敵へ寄せたまま23回止まり、破れ目の段が874秒続いた）。
  const bw = !u.isPlayer && u.group?.shBreachWay;
  // 11/18 20:40 クラウド（設楽原の持ち主）：柳田前で押し入った内藤の兵が、下がる本人を追って三の柵の口を抜け、柵の内（x-6〜-12）まで入っていた。
  //   史実で武田は三の柵を越えていない。三の柵より東に居る間は、行き先を三の柵の手前（一・五m 東）で止める（g.shNoDeep の隊だけ）
  if (u.group?.shNoDeep && u.team === SH.tak && u.pos.x > SB.x0 - 2 * SB.gap && target.x < SB.x0 - 2 * SB.gap + 1.5) {
    const d = u.shDeepPoint || (u.shDeepPoint = { x: 0, z: 0 });
    d.x = SB.x0 - 2 * SB.gap + 1.5; d.z = target.z; target = d;
  }
  // 柵の内へ流れた兵が、東の持ち場（破れ目の内）へ三の柵越しに真っすぐ戻ろうとして柵に貼り付くのも同じく破れ目へ回す
  //   （11/11 クラウドか：act bot で赤備えが (-2,-213〜-217) で三の柵に向いたまま39回止まった）。
  if (bw && u.pos.x > SB.x0 - 2 * SB.gap - 3 && (target.x < u.pos.x - 1 || u.pos.x < SB.x0 + 1) && Math.abs(u.pos.z - bw.z) > 5) {
    if (!(u.shBwAt > army.time)) { u.shBwAt = army.time + 0.5; u.shBwBlocked = army.wallBetween(u.pos, -1, target, false); }
    if (u.shBwBlocked) {
      const out = u.shRunnerPoint || (u.shRunnerPoint = { x: 0, z: 0 });
      out.x = u.pos.x > SB.x0 + 1 ? SB.x0 + 5 : u.pos.x; out.z = bw.z;
      return out;
    }
  }
  // 柵の内の槍組が、口の中や柵の間へ入った敵へ柵越しに寄って三の柵に貼り付くのも口を回す
  //   （11/11 クラウドか：act bot で柳田前の北の槍組の足軽が (0,36) で、口の中 (6,22) の原隊の弓へ向いたまま13回止まった）。
  //   柵の外の敵へは出て行かない（持ち場の守りのまま）。
  if (!u.isPlayer && u.group?.shSpear && u.group.order === 'attack' && target.x > u.pos.x + 1 && target.x < SB.x0 + 2 && u.pos.x < SB.x0 + 1) {
    if (!(u.shSpAt > army.time)) { u.shSpAt = army.time + 0.5; u.shSpBlocked = army.wallBetween(u.pos, -1, target, false); }
    if (!u.shSpBlocked) return target;
    { const o2 = u.shRunnerPoint || (u.shRunnerPoint = { x: 0, z: 0 }); if (shHop(u.pos, target, shGateI(u.pos.z), o2)) return o2; }
    let gate = SB.gates[0];
    for (const z of SB.gates) if (Math.abs(z + 4.5 - u.pos.z) < Math.abs(gate + 4.5 - u.pos.z)) gate = z;
    const out = u.shRunnerPoint || (u.shRunnerPoint = { x: 0, z: 0 });
    const gz = gate + 4.5;
    if (Math.abs(u.pos.z - gz) > 1) { out.x = Math.min(u.pos.x, SB.x0 - 2 * SB.gap - 2); out.z = gz; }
    else { out.x = target.x; out.z = gz; }
    return out;
  }
  // 11/19・11/20 iMac：三つの口を階段にずらした（一の柵 z−6〜z・二の柵 z+3〜z+9・三の柵 z+12〜z+18）。
  //   口の近くで柵をまたぐ兵は、塞がれている時だけ口を順に抜ける（shHop）。柵越しの相手へ真っすぐ寄って貼り付かない。
  //   味方を柵の外へ出すのは追い討ち（SH_PURSUIT）の時だけ（守りの間に柵の外の敵へ口から出て行かない）
  if (!u.isPlayer && !u.group?.isRunner && !bw) {
    const gi = shGateI(u.pos.z), gate = SB.gates[gi];
    if (Math.abs(u.pos.z - gate - 5) < 28) {
      const r0 = SH_ROW0[gi], oz = gate + SH_OUT, px = u.pos.x;
      const zp = shZone(px, gi, u.pos.z), zt = shZone(target.x, gi, target.z);
      // 口の中（一の柵の線の上）から内へ入る間は、柵の端の杭をかすめないよう筋の真ん中まで真っすぐ入る
      if (zt > 0 && px > r0 - 1.5 && px <= r0 + 0.8 && Math.abs(u.pos.z - oz) < 3.2 && Math.abs(target.z - oz) > 3.2 && px - target.x > 1.5) {
        const out = u.shRunnerPoint || (u.shRunnerPoint = { x: 0, z: 0 });
        out.x = SH_LANE[gi]; out.z = oz; return out;
      }
      if (zp !== zt && (u.team === SH.tak || zt > 0 || SH_PURSUIT) && px < r0 + 16 && px > SB.x0 - 2 * SB.gap - 16) {
        if (!(u.shR0At > army.time)) { u.shR0At = army.time + 0.5; u.shR0Blocked = army.wallBetween(u.pos, -1, target, false); }
        if (u.shR0Blocked) {
          const out = u.shRunnerPoint || (u.shRunnerPoint = { x: 0, z: 0 });
          if (shHop(u.pos, target, gi, out, 1.2)) return out;
        }
      }
    }
  }
  // 口から柵の間へ入った武田の兵（新手の鉄砲など）も、次の柵越しの相手へ真っすぐ寄って柵に貼り付かず、口の筋を通る
  //   （11/14 クラウドわ K119：act bot で武田の新手の鉄砲が大宮前の口の脇 (13,-282) で26m 先の行き先へ向いたまま116回止まった）
  //   味方の新手の足軽も同じ（同じ流しで (6,-264) で柵の向こうの敵へ向いたまま31回止まった）
  if (!u.isPlayer && (u.team === SH.tak || u.group?.order === 'attack') && !u.group?.isRunner && u.pos.x < SB.x0 + 1 && u.pos.x > SB.x0 - 2 * SB.gap - 3 && Math.abs(target.x - u.pos.x) > 2) {
    if (!(u.shInAt > army.time)) { u.shInAt = army.time + 0.5; u.shInBlocked = army.wallBetween(u.pos, -1, target, false); }
    if (u.shInBlocked) {
      { const o2 = u.shRunnerPoint || (u.shRunnerPoint = { x: 0, z: 0 }); if (shHop(u.pos, target, shGateI(u.pos.z), o2)) return o2; }
      let gate = SB.gates[0];
      for (const z of SB.gates) if (Math.abs(z + 4.5 - u.pos.z) < Math.abs(gate + 4.5 - u.pos.z)) gate = z;
      const out = u.shRunnerPoint || (u.shRunnerPoint = { x: 0, z: 0 }), gz = gate + 4.5;
      // 口へ向かう間は柵と柵の真ん中の筋を歩く（柵の際を歩くと杭に当たって止まる：(-2,-306)・(0,-21) で止まった）
      const lane = u.pos.x > SB.x0 - SB.gap ? SB.x0 - SB.gap / 2 : u.pos.x > SB.x0 - 2 * SB.gap + 0.5 ? SB.x0 - 1.5 * SB.gap : SB.x0 - 2 * SB.gap - 4;
      if (Math.abs(u.pos.z - gz) > 1) { out.x = lane; out.z = gz; } else { out.x = target.x; out.z = gz; }
      return out;
    }
  }
  // 11/19・11/20 iMac：口を階段にずらしたので、本人の道筋も口を順に抜ける（外 → z−3 → z+4.5 → z+15 → 奥）。柵に塞がれている時だけ口へ回す
  const rearX = SB.x0 - 2 * SB.gap - 6;
  const pgi = shGateI(u.pos.z), pr0 = SH_ROW0[pgi], pgate = SB.gates[pgi], poz = pgate + SH_OUT;
  // 11/21 クラウドさ（設楽原 渡河の段の止まり・act bot 1520-2：崩れの後 (-4,53)・(-4,48) に七十秒、(9,27) に四十秒）：
  //   ①居場所の境は柵の線の〇・八m 東（shZone）なので、二の柵の口の北の杭のすぐ東 (9.4,27) を「二と三の柵の間」と見て西の筋 (4.8,22.5) へ戻そうとし、杭に当たり続けた。
  //   追い討ちで本人が東へ出る時だけ、居場所を柵の線そのもので見る（x を〇・八m 足して数える）
  //   ②奥の道で口から三十m より北（z53）に居ると「口の近く」と見ず、三の柵越しに持ち場へ真っすぐ向かって柵に当たった。追い討ちの奥からは六十m まで口を回す
  const pOut = u.isPlayer && SH_PURSUIT && target.x > u.pos.x + 1;
  const pq = pOut ? (u.shPq || (u.shPq = { x: 0, z: 0 })) : u.pos;
  if (pOut) { pq.x = u.pos.x + 0.8; pq.z = u.pos.z; }
  const pzp = shZone(pq.x, pgi, pq.z), pzt = shZone(target.x, pgi, target.z);
  if (u.isPlayer) {
    const px = u.pos.x, near = Math.abs(u.pos.z - pgate - 5) < (pOut && pzp === 4 ? 60 : 30);
    const inward = (px > SB.x0 + 1 || pzp === 0 && near) && target.x < SB.x0;
    // 口の中から内へ：柵の端の杭をかすめないよう筋の真ん中まで真っすぐ入る
    if (!inward && px > pr0 - 1.5 && px <= pr0 + 0.8 && Math.abs(u.pos.z - poz) < 3.2 && Math.abs(target.z - poz) > 3.2 && px - target.x > 1.5) {
      const o2 = u.shRunnerPoint || (u.shRunnerPoint = { x: 0, z: 0 });
      o2.x = SH_LANE[pgi]; o2.z = poz; return o2;
    }
    // 柵の内どうし（筋から筋・奥から持ち場）も、口の近くで柵に塞がれていれば口を回る
    const inner = !inward && near && pzp !== pzt && pzp >= 1 && pzt >= 1 && px > rearX - 10;
    // 外へ出す道筋は追い討ち（進み太鼓の後）だけ。守りの間に柵の外の行き先（bot の退き先など）へ口から出すと、寄せ手の真ん中へ出て倒れる（act bot 363秒で重傷）
    const outward = SH_PURSUIT && pzp >= 1 && pzt === 0 && px > rearX - 10;
    if (!inward && !inner && !outward) return target;
  } else if (!u.group?.isRunner) return target;
  const p = u.pos, out = u.shRunnerPoint || (u.shRunnerPoint = { x: 0, z: 0 });
  out.x = target.x; out.z = target.z;
  const split = SB.x0 - SB.gap;
  const crosses = army.wallBetween(p, -1, target, false);
  // 11/18 クラウド持ち主（K340）：柵が破れた後、本人が大宮前の口の外を南北に行き来して破れ目へ来ない回があった（十五〜百六十秒）。
  //   破れ目が開いていれば、遠い口を回らず柵の外を破れ目の前まで行き、そこから真っすぐ入る（判定は半秒ごと）。
  if (crosses && u.isPlayer && p.x > SB.x0 + 1) {
    if (!(u.shPlAt > army.time)) {
      u.shPlAt = army.time + 0.5;
      const via = u.shPlVia || (u.shPlVia = { x: 0, z: 0 });
      via.x = SB.x0 + 6; via.z = target.z;
      u.shPlOpen = !army.wallBetween(via, -1, target, false) && !army.wallBetween(p, -1, via, false);
    }
    if (u.shPlOpen) {
      if (Math.abs(p.z - u.shPlVia.z) > 3) { out.x = u.shPlVia.x; out.z = u.shPlVia.z; }
      return out;
    }
  }
  // 12/05 05:50 UTC クラウド 設楽原の持ち主：破れ目の段で本人が大宮前の一と二の柵の間 (9,-274) に百八十〜二百秒立ち止まった（act bot --mobile 0529：
  //   詰まり抜けが七度出ても戻る）。行き先の破れ目（百三十m 北）へ柵の間の筋をそのまま北へ歩けるのに、近い口（二の柵の口・味方の詰まる所）を抜けようとしていた。
  //   本人が柵の間（居場所1・2）に居て、今の筋を行き先の高さまで真っすぐ歩けて、そこから行き先まで柵を挟まなければ、筋を歩く（判定は半秒ごと）
  if (crosses && u.isPlayer && Math.abs(p.z - target.z) > 20) {
    const zp = shZone(p.x, pgi, p.z);
    if (zp === 1 || zp === 2) {
      if (!(u.shLnAt > army.time)) {
        u.shLnAt = army.time + 0.5;
        const via = u.shLnVia || (u.shLnVia = { x: 0, z: 0 });
        via.x = p.x; via.z = target.z;
        // 破れ目の二の柵がまだ開いていなくても、筋の上で破れ目の三十二m 内（着いた事になる）まで行ける
        u.shLnOpen = !army.wallBetween(p, -1, via, false);
      }
      if (u.shLnOpen) { out.x = u.shLnVia.x; out.z = u.shLnVia.z; return out; }
    }
  }
  if (crosses) {
    // 11/21 20:40 クラウド 設楽原の持ち主（K582 渡河の段の止まり・act bot 2024-3：崩れ488秒の後 (-5,5) で七百秒一歩も動かず）：
    //   奥の道（居場所4）に居る本人まで x を〇・八m 足して見ると「蔀の柵の際」と見誤り、西へ一歩の点 (-4.85,z) を返していた。
    //   その点は本人の立つ所から一m の内なので bot は着いたとみなして止まり続けた。本当の居場所が奥なら足さずに見る
    // 12/12 21:00 UTC クラウド 設楽原の持ち主（act bot --mobile 2043-3：底了319秒の後、破れ目の外 (35,-139) から柳田前 (4,22) へ戻る本人が、
    //   本人に近い大宮前の口（百四十m 北）へ回され、口の外 (32,-275) で九百秒止まり時切れ）：柵の外から内の口の近くの行き先へ入る時は、行き先の口を使う
    //   （柵の外を口の前まで真っすぐ歩く）。?k1212pg=0 で前
    let hgi = pgi;
    if (K1212PG && u.isPlayer && p.x > SB.x0 + 1 && target.x < SB.x0) { const tg = shGateI(target.z); if (Math.abs(target.z - SB.gates[tg] - 5) < 30) hgi = tg; }
    shHop(pOut && shZone(p.x, hgi, p.z) !== 4 ? pq : p, target, hgi, out);
  } else if (!u.isPlayer && p.x < split && Math.abs(p.z - target.z) > 24) {
    if (Math.abs(p.x - rearX) > 1) { out.x = rearX; out.z = p.z; }
    else { out.x = rearX; out.z = target.z; }
  }
  return out;
}

// 敗兵も閉じた柵へ走り続けず、三重の口を抜けてから退き口へ向かう。
// 通れる破れ目はそのまま使う。経路の判定は間を置き、行き先を兵ごとに使い回す。
function shFleeWay(army, u, target) {
  if (SETTINGS.quality !== 'high' || u.isPlayer) return target;
  const p = u.pos, left = SB.x0 - 2 * SB.gap - 2, right = SB.x0 + 2;
  if (p.x < left && target.x < left || p.x > right && target.x > right) {
    u.shFleeGate = null; u.shFleeBlocked = false; u.shFleeCrossing = false;
    return target;
  }
  const out = u.shFleePoint || (u.shFleePoint = { x: 0, z: 0 });
  if (!(u.shFleeCheckAt > army.time)) {
    u.shFleeCheckAt = army.time + 0.4;
    u.shFleeBlocked = army.wallBetween(p, -1, target, false);
    if (u.shFleeBlocked && u.shFleeGate == null) {
      let gate = SB.gates[0];
      for (const z of SB.gates) if (Math.abs(z + 4.5 - p.z) < Math.abs(gate + 4.5 - p.z)) gate = z;
      // 同じ口でも左右に少し散らす。重なる二・三列の口の内側に収める。
      u.shFleeJit = ((u.id * 0.618034) % 1 - 0.5) * 1.2;
      u.shFleeGate = gate + 4.5 + u.shFleeJit; u.shFleeGi = SB.gates.indexOf(gate);
      u.shFleeCrossing = false;
    }
  }
  if (!u.shFleeBlocked && u.shFleeGate == null) return target;
  const exit = target.x >= p.x ? right : left;
  // 口へ揃えた後も外側まで同じ道を保ち、二列目で再び柵へ斜めに走らせない。
  if (u.shFleeGate != null && (exit === right ? p.x >= right : p.x <= left)) {
    u.shFleeGate = null; u.shFleeBlocked = false; u.shFleeCrossing = false;
    return target;
  }
  // 一度口へ入ったら、小さな肩の押し合いでは前進を止めない。
  // 三列の口から外れそうな時だけ揃え直し、柵の中で横移動を繰り返すのを防ぐ。
  // 11/19・11/20 iMac：口は階段。今いる筋から、退く向きの次の口（東へは一つ外の柵・西へは一つ内の柵の口）へ揃えて抜ける
  const gi = u.shFleeGi ?? 0, zp = shZone(p.x, gi, p.z);
  const k = exit === right ? zp - 1 : zp;
  const fz = k < 0 || k > 3 ? p.z : SB.gates[gi] + SH_CROSS[k] + (u.shFleeJit || 0);
  const drift = Math.abs(p.z - fz);
  if (drift <= 0.35) u.shFleeCrossing = true;
  else if (drift > 0.75) u.shFleeCrossing = false;
  // 筋の中で口から口へ寄る間は、柵の際でなく筋の真ん中を歩く
  out.x = u.shFleeCrossing ? exit : zp >= 1 && zp <= 3 ? shLaneX(zp, gi) : p.x;
  out.z = fz;
  return out;
}

const METRES = 2;
const DEM_SCALE = 0.7;   // 横を二分の一に縮めた分、高さを七割にして両岸の台地と谷の深さを見せる（二分の一では平らな野に見えた。10/28）
// 実測の連吾川の谷筋（南北 20m ごと、実の x）。標高の格子の中心は川から外れていて、川が東の台地の縁を流れ、谷は柵の西にあった。
// 谷の底を東西にずらして川筋（x=22）へ重ね、両岸の台地の高さと起伏は実測のまま使う（10/28）。
let VALLEY = null;
function valleyShift(realZ) {
  if (!DEM) return 0;
  if (!VALLEY) {
    const raw = [];
    for (let rz = -1600; rz <= 1600; rz += 20) {
      let best = 0, low = Infinity;
      for (let rx = -440; rx <= 160; rx += 10) {
        const h = demSample(DEM, rx - 20, rz) + demSample(DEM, rx, rz) + demSample(DEM, rx + 20, rz) + Math.abs(rx + 140) * 0.012;
        if (h < low) { low = h; best = rx; }
      }
      raw.push(best);
    }
    VALLEY = raw.map((_, i) => { let s = 0, n = 0; for (let j = i - 8; j <= i + 8; j++) if (raw[j] !== undefined) { s += raw[j]; n++; } return s / n; });
  }
  const f = Math.max(0, Math.min(VALLEY.length - 1.001, (realZ + 1600) / 20)), i = Math.floor(f), t = f - i;
  return VALLEY[i] * (1 - t) + VALLEY[i + 1] * t;
}
const demRiver = (x, z) => x - 22 + valleyShift(z * METRES) / METRES;
const SB = { x0: 14, gap: 7, z0: -500, z1: 500, gates: [-280, 18, 350] };
// 11/19 iMac（kaito「柵に隙間」）：三列の口が z+3〜z+6 で一直線に重なり、正面から柵の内まで素通しに見えていた。
//   一の柵の口だけ一区画南（z−6〜z）へ寄せる（buildBobosaku の gateOff）。二の柵（z+3〜z+9）・三の柵（z〜z+6）と内の道・持ち場は元のまま。
//   一の柵をまたぐ道筋は z+SH_OUT（口の真ん中）を通り、一と二の柵の間の筋（SH_LANE）で z+4.5 とつなぐ。
const SH_OUT = -3;
// 11/20 iMac（長「坂で上の段が見えるので二・三の柵の口の重なりが空いて見える」）：三の柵の口も z+12〜z+18 へずらし、三つの口を階段にする。
//   道筋は「外 →（z−3）→ 一と二の柵の間 →（z+4.5）→ 二と三の柵の間 →（z+15）→ 奥の道」。持ち場（二と三の柵の間の z+4.5）は動かさない。
const SH_GATE_OFF = [-6, 3, 12];
const SH_GATE2 = !(typeof location !== 'undefined' && /[?&]shgate2=0/.test(location.search));
const SH_HOP4 = !(typeof location !== 'undefined' && /[?&]shhop4=0/.test(location.search));
const SH_GATE3 = !(typeof location !== 'undefined' && /[?&]shgate3=0/.test(location.search));
const K1223MATE = !(typeof location !== 'undefined' && /[?&]k1223mate=0/.test(location.search));
const SH_LANE_AL = !(typeof location !== 'undefined' && /[?&]k1223lane=0/.test(location.search));
const K1223PIN = !(typeof location !== 'undefined' && /[?&]k1223pin=0/.test(location.search));
const K1213RP = !(typeof location !== 'undefined' && /[?&]k1213rp=0/.test(location.search));
const SH_REAR2 = !(typeof location !== 'undefined' && /[?&]shrear2=0/.test(location.search));
const SH_CROSS = [SH_OUT, 4.5, 15, 21];   // 一・二・三の柵を抜ける所と、蔀の柵の北の端を回る所（口の z から）
// 口の脇の柵の実際の東西位置（柵は折れているので口ごとに違う）と、柵の間の筋の真ん中
const SH_ROW0 = SB.gates.map((g) => SB.x0 + bobosakuBend(g + 3, 0));
const SH_ROW1 = SB.gates.map((g) => SB.x0 - SB.gap + bobosakuBend(g, 1));
const SH_ROW2 = SB.gates.map((g) => SB.x0 - 2 * SB.gap + bobosakuBend(g + 9, 2));
const SH_LANE = SB.gates.map((g, i) => (SH_ROW0[i] + SH_ROW1[i]) / 2);
const SH_LANE2 = SB.gates.map((g, i) => (SB.x0 - SB.gap + bobosakuBend(g + 12, 1) + SH_ROW2[i]) / 2);
// 11/20 iMac：三の柵は一番上の段なので、口（z+12〜z+18）の向こうの山肌が下から素通しに見える。口の三・五m 奥に短い蔀（しとみ）の柵
//   （z+10.5〜z+18.6）を立てて塞ぎ、入った者は蔀の北の端（z+21）を回って奥の道へ出る。SH_BAF＝蔀の柵の東西位置、SH_POC＝口と蔀の間の筋
const SH_BAF = SH_ROW2.map((x) => x - 3.5);
const SH_POC = SH_ROW2.map((x) => x - 1.75);
function shGateI(z) { let b = 0; for (let i = 1; i < SB.gates.length; i++) if (Math.abs(SB.gates[i] - z) < Math.abs(SB.gates[b] - z)) b = i; return b; }
// 柵の帯の中の居場所：0＝一の柵の外、1＝一と二の柵の間、2＝二と三の柵の間、3＝三の柵の口と蔀の間、4＝奥
// 12/23 06:20 UTC クラウド 設楽原の持ち主（act bot --mobile 0550：崩→渡りの段で本人が二と三の柵の間の南 (1,1〜12) に百八十秒止まり）：
//   居場所は口の脇の柵の東西（SH_ROW*）に〇・八m を足して分けていたので、二と三の柵の間で三の柵に東から押し付けられた本人（柵の〇・五m 東）を
//   「奥」と見て、▼が三の柵の向こう（西）を指し、柵に当たったまま南北に擦っていた。z がある時は、その z の区画の実際の柵の東西（区画ごとに折れる）の
//   〇・一m 東を境にする（?k1223zone=0 で前）
const K1223ZONE = !(typeof location !== 'undefined' && /[?&]k1223zone=0/.test(location.search));
function shRowX(r, gi, z) {
  const z0 = SB.gates[gi] - 96, off = (r % 2) * 3;
  if (z < z0 || z >= z0 + 192) return (r === 0 ? SH_ROW0 : r === 1 ? SH_ROW1 : SH_ROW2)[gi];
  const mid = off && z < z0 + off ? z0 + off / 2 : z0 + off + 6 * Math.floor((z - z0 - off) / 6) + 3;
  return SB.x0 - r * SB.gap + bobosakuBend(mid, r);
}
function shZone(x, gi, z) {
  if (K1223ZONE && z != null) {
    if (x > shRowX(0, gi, z) + 0.1) return 0;
    if (x > shRowX(1, gi, z) + 0.1) return 1;
    if (x > shRowX(2, gi, z) + 0.1) return 2;
  } else {
    if (x > SH_ROW0[gi] + 0.8) return 0;
    if (x > SH_ROW1[gi] + 0.8) return 1;
    if (x > SH_ROW2[gi] + 0.8) return 2;
  }
  const d = z == null ? 99 : z - SB.gates[gi];
  // 12/25 06:00 UTC クラウド 設楽原の持ち主（act bot --mobile 0532-3：渡りの段で本人が柳田前の蔀の脇 (-1〜-4,27〜40) を七百秒行き来し、虎490→渡1207・一戦1288秒）：
  //   蔀の柵（x＝SH_BAF）の東の面に押し付けられた本人（x −2.1〜−2.5）を「奥」と見て▼が蔀の向こう（西）を指し、蔀の南の端を回って奥へ出ては北の端から入り直していた。
  //   蔀の東の境を、三の柵と同じく実際の柵の〇・一m 東にする（?k1225baf=0 で前の〇・六m）。本人の▼（渡りの段の nfPinPoint）だけ＝兵の道筋は変えない
  //   （兵の道筋も変えた試し 0547 は柳田前の寄せ手が蔀を抜けて本人が四本中四本倒れた）
  return d > 9.6 && d < 22.2 && (x > SH_BAF[gi] + (K1225BAF && SH_ME ? 0.1 : 0.6) || x > SH_BAF[gi] - 1.5 && d > 19) ? 3 : 4;
}
let SH_ME = false;   // 本人の▼を求めている間だけ立つ（上の K1225BAF）
const K1225BAF = !(typeof location !== 'undefined' && /[?&]k1225baf=0(&|$)/.test(location.search));
const K1225N21 = !(typeof location !== 'undefined' && /[?&]k1225n21=0(&|$)/.test(location.search));
const K1225S3 = !(typeof location !== 'undefined' && /[?&]k1225s3=0(&|$)/.test(location.search));
const K1225FR = !(typeof location !== 'undefined' && /[?&]k1225fr=0(&|$)/.test(location.search));
// 12/28 10:55 UTC クラウド 設楽原の持ち主（枝 shitara-ob-1227 の K1227OB を広げて main へ）：柵の段に柵の外で bot が退く時、退き先への道に柵を挟むと
//   共通の退き（playbot survive）は「打ち手と逆へ真っすぐ」に替わり、西（柵の側）から追う一人に押されて東の場の端 (740,-284) まで行き、
//   破れ目の段のまま千秒戻らず時切れ（act bot 1034-2・2027）。柵の外に居て退き先へ柵を挟む時と、柵の外へ三十m 余り出た時は、柵の外の面 (x0+4) へ退く（bot の手だけ・?k1228ob=0 で前）
const K1228OB = !(typeof location !== 'undefined' && /[?&]k1228ob=0(&|$)/.test(location.search));
// 12/28 14:15 UTC クラウド 設楽原の一時間の持ち主（act bot --mobile 1403：柳田前の段3 で内藤隊に押された本人が、柵の間の筋を退き先の z のまま南へ
//   (3,24)→(12,-48) と七十m 下がり、十五m 内の味方 0〜2 人で内藤隊に背と横から削られ 507秒で倒れた）：段3 に柳田前の口の四十m 内で柵の内へ退く時は、
//   退き先の z を柳田前の口の±十五m に留め、筋を南北へ走らず柵の奥（守りの組の居る所）へ下がる（bot の手だけ・?k1228yz=0 で前）
const K1228YZ = !(typeof location !== 'undefined' && /[?&]k1228yz=0(&|$)/.test(location.search));
const K1225EAST = !(typeof location !== 'undefined' && /[?&]k1225east=0(&|$)/.test(location.search));
const K1225KD = !(typeof location !== 'undefined' && /[?&]k1225kd=0(&|$)/.test(location.search));
const shLaneX = (zone, gi) => (zone === 1 ? SH_LANE[gi] : zone === 2 ? SH_LANE2[gi] : zone === 3 ? SH_POC[gi] : zone === 0 ? SH_ROW0[gi] + 3 : SH_BAF[gi] - 3);
// 居場所の違う行き先へ、次に踏む一点を out へ入れる（口へ揃える → 口を抜けて隣の筋の真ん中へ）。同じ居場所なら false
// 12/05 17:15 UTC クラウド 設楽原の持ち主：▼（本人の行き先）に shHop の点を使う時、点が本人の二・五m 内（bot の着いた輪の内）だと着いたまま動かない。
//   act bot 1633 奥 (-4,11〜17) で八百四十秒・1708 蔀の北の端 (-2,39) で八十秒・1708 一と二の柵の間 (10,22) で三十秒。同じ向きへ三・二m まで延ばす（?shhop4=0 で前）
function shPinFar(pp, o, d = 3.2) {
  if (!SH_HOP4) return o;
  const dx = o.x - pp.x, dz = o.z - pp.z, l = Math.hypot(dx, dz);
  if (l > 1e-3 && l < d) { o.x = pp.x + dx / l * d; o.z = pp.z + dz / l * d; }
  return o;
}
function shHop(p, t, gi, out, tol = 1) {
  const zp = shZone(p.x, gi, p.z), zt = shZone(t.x, gi, t.z);
  if (zp === zt) return false;
  const inw = zt > zp, c = SB.gates[gi] + SH_CROSS[inw ? zp : zp - 1];
  out.z = c;
  if (Math.abs(p.z - c) > tol) {
    // 奥から蔀の北の端へ揃える時は、蔀の柵をかすめないよう先に西へ離れる
    // 12/05 16:50 UTC クラウド 設楽原の持ち主（act bot --mobile 1633：渡りの段で本人が奥 (-4,11〜17) に八百四十秒止まり時切れ）：
    //   蔀の西の線の一・五m 内に居ると、上の点は本人と同じ z の一・六m 西で、bot の着いた輪（二・五m）の内＝着いた事になって動かない。
    //   ▼に使う時は shPinFar で本人から三・二m 以上先へ延ばす（真西なので蔀には当たらない・?shhop4=0 で前）
    if (zp === 4 && p.x > SH_BAF[gi] - 1.5) { out.x = SH_BAF[gi] - 3; out.z = p.z; }   // 一・五m 以上西へ（二・二だと着いた輪の一m の内で止まった）
    // 蔀の北の端を回って入った所（まだ蔀の西寄り）からは、先に口と蔀の間の筋へ真東に入る（斜めに行くと蔀の端に当たる）
    else if (zp === 3 && p.x < SH_POC[gi] - 0.7) { out.x = SH_POC[gi]; out.z = p.z; }
    else out.x = zp === 0 ? Math.max(p.x, SH_ROW0[gi] + 2.2) : zp === 4 ? p.x : shLaneX(zp, gi);
  } else { const n = inw ? zp + 1 : zp - 1; out.x = n === 0 ? Math.max(t.x, SH_ROW0[gi] + 2.2) : n === 4 ? Math.min(t.x, SH_BAF[gi] - 2.2) : shLaneX(n, gi); }
  return true;
}
// 居場所 a から b まで口を順に抜ける道筋の点（a・b の端は x0・x1 を使う。奥は奥の道 rearX）
function shChain(a, b, gi, x0, x1) {
  const pts = [], g = SB.gates[gi], X = (z, e) => (z === 0 || z === 4 ? e : shLaneX(z, gi));
  if (a < b) for (let k = a; k < b; k++) pts.push([X(k, k === a ? x0 : x1), g + SH_CROSS[k]], [X(k + 1, x1), g + SH_CROSS[k]]);
  else for (let k = a - 1; k >= b; k--) pts.push([X(k + 1, k === a - 1 ? x0 : x1), g + SH_CROSS[k]], [X(k, x1), g + SH_CROSS[k]]);
  return pts;
}
// 槍は柵から四メートルの所で受ける。寄せ手も同じ口を目標にする。
const OUTER_POST_X = SB.x0 - 4;
const INNER_POST_X = SB.x0 - 2 * SB.gap - 4;
const MOUTHS = [
  { name: '大宮前', z: SB.gates[0] },
  { name: '柳田前', z: SB.gates[1] },
  { name: '竹広', z: SB.gates[2] },
];
const ZONES = [
  { name: '左翼', z0: SB.z0, z1: -220 },
  { name: '中央左', z0: -220, z1: -60 },
  { name: '中央', z0: -60, z1: 60 },
  { name: '中央右', z0: 60, z1: 260 },
  { name: '右翼', z0: 260, z1: SB.z1 },
];
const zoneOfZ = (z) => (ZONES.find((zz) => z >= zz.z0 && z < zz.z1) || (z < SB.z0 ? ZONES[0] : ZONES[4])).name;
// 11/6 fixc1721（八1）：直線の継ぎで定規の用水路に見えた。実測の谷筋の点の間を十二メートルごとに細かくし、
//   小川らしく左右へ蛇行させる（幅三メートルほど。柵の側へは寄せず、一の柵の前の崖は保つ）。
const RENGO = (() => {
  const base = [[22, -760], [20, -500], [22, -280], [24, -20], [20, 180], [22, 350], [24, 500], [22, 760]], out = [];
  for (let z = -760; z <= 760; z += 12) {
    let i = 1; while (i < base.length - 1 && z > base[i][1]) i++;
    const a = base[i - 1], b = base[i], x = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
    out.push([x + 1.1 + 1.2 * Math.sin(z * 0.031 + 0.7) + 0.7 * Math.sin(z * 0.083 + 2.1) + 0.3 * Math.sin(z * 0.19), z]);
  }
  return out;
})();
const OMIYA = [[-190, -760], [-170, -400], [-160, 0], [-175, 350], [-190, 760]];
const CHAUSU = { x: -486, z: -100 }; // 柵から実距離約一キロ、西の奥
const KATSUYORI = { x: 430, z: 10 }; // 才ノ神の本陣。東の丘を越えた後方
// 出沢・寒狭川方面の退き口を縮めた遊び用の位置。連吾川と寒狭川を混同しない。
const REARGUARD = { x: 210, z: -320 };
const ESCAPE = { x: 690, z: -420 };
const IEYASU = { x: -80, z: 350 };
const MARUYAMA = { x: -28, z: -440 };

// ── 地形そのものが城（kaito 11/5 BP・docs/battle_refs/shitaragahara.md「11/5 地形の作り直し」）──
// 連吾川は小川だが岸が急に落ち込む。織田・徳川の側（西）は段丘崖の下から柵の並ぶ段へきつく登り、
// 一の柵は川の崖の上、二の柵・三の柵はそれぞれ切岸の段の上に立つ（攻める側から見上げると山城の曲輪）。
// 東は崖の上がすぐ沼の低地（連吾川から約十メートル）、その先の田と段丘の間に、武田の陣から見えにくい窪地。
// 全域の格子（約十一メートル）は増やさず、柵と川の帯だけ細かい面で埋める（伊賀の大手坂と同じ作り）。
const shSmooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
function rengoX(z) {
  if (z <= RENGO[0][1]) return RENGO[0][0];
  // 点は十二メートルごと。地面の頂点ごとに呼ぶので、頭から探さず番号で引く
  const i = Math.min(RENGO.length - 1, Math.max(1, Math.ceil((z - RENGO[0][1]) / 12)));
  const a = RENGO[i - 1], b = RENGO[i];
  if (z >= b[1]) return b[0];
  return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
}
// 虎口の道（三つの口の四・五メートル北）では崖と段を坂に替え、組と寄せ手が通れる幅を残す。
function shGateK(z) {
  let k = 0;
  // 11/19・11/20 iMac：一の柵の口（z−6〜z）と三の柵の口（z+12〜z+18）も同じ坂に載せる。南へ七m・北へ十二m 広げる（坂の平らな所は z−7.5〜z+21.5。蔀の北の端 z+21 まで）
  for (const g of SB.gates) { const d = z - (g + 4.5); k = Math.max(k, 1 - shSmooth(((d < 0 ? -d - 7 : d - 12) - 5) / 7)); }
  return k;
}
// 柵の帯の南北の端で元の地形へ戻す。
const shFortZ = (z) => shSmooth((528 - Math.abs(z)) / 24);
// 窪地（x・z・東西の半幅・南北の半長・深さ）。田の東の縁から武田の備の手前まで。退き口の道（大宮前の東）は空ける。
const SH_HOLLOWS = [
  [66, -420, 8, 30, 2.3], [82, -350, 7, 22, 1.9], [64, -190, 9, 38, 2.6], [84, -110, 7, 26, 2.0], [66, -30, 8, 28, 2.3],
  [64, 95, 9, 34, 2.6], [84, 170, 7, 24, 2.0], [66, 255, 8, 30, 2.3], [82, 430, 8, 28, 2.1],
];
function shHollowAt(x, z) {
  let k = 0;
  for (const [cx, cz, hw, hl] of SH_HOLLOWS) {
    const dx = (x - cx) / hw, dz = (z - cz) / hl;
    if (dx * dx + dz * dz >= 1) continue;
    // 底は平らに、縁は急に落とす（掘った堀でなく、雨水の削った谷地の形にわずかに歪める）
    const e = Math.sqrt(dx * dx + dz * dz) * (1 + 0.08 * Math.sin(z * 0.21 + x * 0.13));
    k = Math.max(k, shSmooth((1 - e) / 0.42));
  }
  return k;
}
function shHollowDepth(x, z) {
  let d = 0;
  for (const [cx, cz, hw, hl, depth] of SH_HOLLOWS) {
    const dx = (x - cx) / hw, dz = (z - cz) / hl;
    if (dx * dx + dz * dz >= 1) continue;
    const e = Math.sqrt(dx * dx + dz * dz) * (1 + 0.08 * Math.sin(z * 0.21 + x * 0.13));
    d = Math.max(d, depth * shSmooth((1 - e) / 0.42));
  }
  return d;
}
// 柵と川の帯の細かい高さ。coarse は元の格子の高さ（実測の標高を含む）。
function shFortHeight(coarse, x, z) {
  const fz = shFortZ(z);
  if (fz <= 0) return coarse(x, z);
  const rx = rengoX(z), r = x - rx, H0 = coarse(rx, z), gk = shGateK(z);
  // 11/6 fixc1721（八1）：川床の幅と崖の勾配を所ごとに変え、定規で引いた土手にしない（崩れた所・えぐれた所）
  const hw = 2.4 + 0.45 * Math.sin(z * 0.071 + 0.4) + 0.25 * Math.sin(z * 0.23 + 1.1);
  const run = 1.8 + 0.7 * (0.5 + 0.5 * Math.sin(z * 0.047 + 1.9));
  const lump = 0.14 * Math.sin(z * 0.91 + x * 1.3) * Math.sin(z * 0.37 + 0.5);
  let y;
  if (r < 0) {
    const d = -r;
    // 西の岸：川床 → 崖（二・八メートル）→ 一の柵の前の浅い空堀 → 二の柵の前の切岸 → 三の柵の前の切岸 → 弾正山へ緩く登る
    let p = -0.45 + 3.25 * shSmooth((d - hw) / run) + lump * Math.exp(-((d - hw - run / 2) ** 2) / 1.5);
    // 11/15 K331 クラウドせ：草に隠れた空堀を、駆けて来た兵が落ちて転ぶ深さ（0.8→1.3m・幅も広く）にする
    p -= 1.3 * Math.exp(-((x - (SB.x0 + 2.4)) ** 2) / 2.0) * shSmooth((d - 4) / 1.5);
    p += 2.2 * shSmooth((SB.x0 - SB.gap + 3.4 - x) / 2.6);
    p += 2.4 * shSmooth((SB.x0 - 2 * SB.gap + 3.6 - x) / 2.6);
    p += 0.8 * shSmooth((-1 - x) / 12);
    // 虎口：川から三の柵の奥まで一続きの坂（勾配およそ三割）
    const span = rx - 2.4 + 8, t = Math.max(0, Math.min(1, (rx - 2.4 - x) / span));
    const pr = -0.45 + 8.65 * t;
    p = p + (pr - p) * gk;
    y = Math.max(H0 + p - 0.22 * Math.max(0, -4 - x), coarse(x, z));
  } else {
    // 東の岸：崖（一・四メートル）の上がすぐ沼の低地。その先は元の田と段丘へつなぐ
    let p = -0.45 + 1.85 * shSmooth((r - hw) / (run * 0.75)) + lump * Math.exp(-((r - hw - run / 3) ** 2) / 1.2);
    p += 0.12 * Math.sin(z * 0.37 + x * 0.5) * shSmooth((r - 4) / 3);
    const pr = -0.45 + 1.85 * shSmooth((r - 2.4) / 6);
    p = p + (pr - p) * gk;
    const low = H0 + p;
    y = low + (Math.max(coarse(x, z), H0 + 1.4) - low) * shSmooth((r - 12) / 10);
  }
  return coarse(x, z) + (y - coarse(x, z)) * fz;
}
// 足の重さ：沼の低地と窪地の底は terrain_tags.js の 'hori'（歩み六割・上の柵から撃たれると損が増える）。
function shHoriAt(x, z) {
  if (Math.abs(z) > 520) return false;
  if (shKaraboriAt(x, z)) return true;
  const r = x - rengoX(z);
  if (r > 3.6 && r < 12 && shGateK(z) < 0.5) return true;
  return x > 54 && x < 100 && shHollowAt(x, z) > 0.5;
}
// 11/15 K331 クラウドせ：一の柵の前の空堀（草で見えにくい）。底は 'hori'＝足が六割・柵から撃たれると損が増える。
function shKaraboriAt(x, z) {
  if (Math.abs(z) > 520 || Math.abs(x - (SB.x0 + 2.4)) > 1.4) return false;
  return rengoX(z) - x > 4.2 && shGateK(z) < 0.5;
}
// 駆けて来た武田の徒歩が、空堀に初めて入った時に三人に一人ほど落ちて転び、手をついてよじ登る（転ぶ動きは army_anim の tumble を使い回す）。
// 最初に落ちた時に武田の声「空堀だ、用心しろ！」、その少し後に佐久間の内応の噂を疑う声を一度ずつ。
const KB_STAT = { in: 0, fall: 0, said: 0 };
// 11/16 クラウドさ（K340 長篠・一戦が14〜17分）：段の中の刻を bot の跡に残す（どこが長いかを見る）
const SH_TL = {}, SH_TRAIL = { a: [] };
function shTlTick(rt, N) {
  const F = rt.flags, B = F.shBreach, S = F.shSoko, H = F.shHara, g1 = F.waveGroups?.[1];
  // 11/18 クラウド（持ち主）：段ごとの本人の討ち取りも残す（『斬り合う相手が少ない』がどの段かを見る）＝刻/討ち取り
  const tl = (k, on, t) => { if (on && SH_TL[k] == null) SH_TL[k] = Math.round(t ?? rt.t) + '/' + (rt.stats?.kills ?? 0); };
  // 導入中の毎コマで記録を作り直さず、この戦の初回にだけ空にする。
  if (!N.step && !N.t0 && !N.shTraceStarted) {
    N.shTraceStarted = true;
    for (const k in SH_TL) delete SH_TL[k];
    SH_TRAIL.a.length = 0;
    for (const k of ['b', 'c', 'd']) { if (SH_TRAIL[k]) SH_TRAIL[k].length = 0; else SH_TRAIL[k] = []; }
    SH_TRAIL.lastD = -99; SH_TRAIL.last = -99; SH_TRAIL.lastB = -99; SH_TRAIL.lastC = -99;
  }
  // 破れ目の段で本人が破れ目へ着くまでの跡（十五秒ごとの位置・破れ目までの距離・討ち取り）
  if (N.step === 2 && B && !B.there && !B.done && rt.t - (SH_TRAIL.last ?? -99) >= 15) {
    SH_TRAIL.last = rt.t; const pp = rt.player.u.pos;
    // 11/18 17:55 クラウド持ち主：大宮前の柵の外 (17〜21,-251〜-275) で百三十秒行き来して破れ目へ来ない回（act bot 691秒）→十五m 内の敵と、破れ目まで柵越しか（壁）も残す
    const e = rt.army.nearestEnemy(rt.player.u, 15);
    SH_TRAIL.a.push(`${Math.round(rt.t)}s(${Math.round(pp.x)},${Math.round(pp.z)})${Math.round(Math.hypot(pp.x - B.IN.x, pp.z - B.IN.z))}m${rt.player.mounted ? '馬' : ''}${e ? `敵${(e.group?.name || '').slice(0, 2)}${e.type}${e.type === 'busho' ? (e.name || '') + (e.invuln ? 'I' : '') + (e.graceT != null ? 'G' + Math.round(rt.t - e.graceT) : '') + (e.group?.order || '') + (e.group?.routed ? 'R' : '') + '@' + Math.round(e.pos.x) + ',' + Math.round(e.pos.z) : ''}${Math.round(Math.hypot(e.pos.x - pp.x, e.pos.z - pp.z))}${e.fleeing ? 'F' : ''}${e.noTarget ? 'N' : ''}` : '敵無'}${rt.army.wallBetween?.(pp, -1, B.IN, false) ? '壁' : ''}${rt.player.u.atk || rt.player.u.swing ? '斬' : ''}討${rt.stats?.kills ?? 0}命${Math.round(rt.player.u.hp)}${rt.botSurviving ? '退' : ''}${rt.botCovering ? '避' : ''}${rt.t - (SH_TRAIL.bbT ?? -99) > 1 ? '頭外' : ''}${rt.player.weapon === 'gun' ? '銃' : ''}`);   // 11/22 09:55 クラウド持ち主：act bot 携帯3本とも破れ目の段で奥の道 (-5,-258) に百五十秒止まった（描かずの流しでは出ない）→命・退き・避け・戦の頭の外かも残す
  }
  // 12/12 13:50 UTC クラウド 設楽原の持ち主（K582 破れ目の段が本人の着いた後に百九十秒〜時切れ）：着いた後も十五秒ごとに段の数え（s・斬り合い・本人の斬り・居た時・静か・山県・残り・四十m 内の敵）を残す
  if (N.step === 2 && B && B.there && !B.done && rt.t - (SH_TRAIL.last ?? -99) >= 15) {
    SH_TRAIL.last = rt.t; const pp = rt.player.u.pos, lord = B.g?.units.find((u) => u.name === '山県昌景'), e = rt.army.nearestEnemy(rt.player.u, 40, (o) => !o.isStruct && !o.fleeing && !o.gone && !o.noTarget), c0 = B.g?.center();
    SH_TRAIL.a.push(`${Math.round(rt.t)}s居(${Math.round(pp.x)},${Math.round(pp.z)})s${B.s}斬${Math.round(B.fight || 0)}我${Math.round(B.meT || 0)}留${Math.round(B.stay || 0)}静${Math.round(B.quiet || 0)}討${(rt.stats?.kills ?? 0) - (B.k0 ?? 0)}将${lord ? (lord.alive ? '生' + Math.round(Math.hypot(lord.pos.x - pp.x, lord.pos.z - pp.z)) + (lord.invuln ? 'I' : '') + (B.graceT != null ? 'G' : '') : '死') : '無'}残${B.ctx?.ready?.(B.g)}/${B.n0}隊(${c0 ? Math.round(c0.x) + ',' + Math.round(c0.z) : '-'})${B.g?.order || ''}${e ? '敵' + e.type + Math.round(Math.hypot(e.pos.x - pp.x, e.pos.z - pp.z)) + (e.group?.name || '').slice(0, 3) : '敵無'}`);
  }
  // 11/18 16:40 クラウド持ち主：柳田前〜底撃（段3）で本人の討ち取り0の根を見る跡（十五秒ごと・柳田前までの距離・十五m 内の敵）
  // 11/18 20:45 クラウド持ち主：段3で内藤の兵が一番西まで入った所（x）を残す（三の柵 x=0 を越えたかを見る）
  if (N.step === 3) for (const g of [F.waveGroups?.[1], ...(F.naitoBack || [])]) if (g) for (const u of g.units) if (u.alive && !u.fleeing && Math.abs(u.pos.z - SB.gates[1]) < 30 && !(SH_TL['内深'] <= u.pos.x)) SH_TL['内深'] = Math.round(u.pos.x * 10) / 10;
  // 11/19 03:40 クラウド持ち主：破れ目の済みから柳田前へ歩く間（段2の後半・act bot で八十五秒『敵無』）も残す。十秒ごと
  if ((N.step === 3 || N.step === 2 && N.breachDone) && rt.t - (SH_TRAIL.lastC ?? -99) >= (N.step === 3 ? 15 : 10)) {
    SH_TRAIL.lastC = rt.t; const pp = rt.player.u.pos, e = rt.army.nearestEnemy(rt.player.u, 15);
    (SH_TRAIL.c || (SH_TRAIL.c = [])).push(`${Math.round(rt.t)}s(${Math.round(pp.x)},${Math.round(pp.z)})${Math.round(Math.hypot(pp.x - NF_CENTER.x, pp.z - NF_CENTER.z))}m${e ? `敵${(e.group?.name || '').slice(0, 2)}${e.type}${Math.round(Math.hypot(e.pos.x - pp.x, e.pos.z - pp.z))}(${Math.round(e.pos.x)},${Math.round(e.pos.z)})${e.noTarget ? 'N' : ''}${e.invuln ? 'I' : ''}${e.fleeing ? 'F' : ''}${e.downed ? 'D' : ''}${rt.army.wallBetween?.(pp, -1, e.pos, false) ? '壁' : ''}命${Math.round(e.hp ?? 0)}/${Math.round(e.maxHp ?? 0)}` : '敵無'}${rt.player.u.atk || rt.player.u.swing ? '斬' : ''}${{ gun: '銃', bow: '弓', sword: '刀', spear: '' }[rt.player.weapon] ?? rt.player.weapon}討${rt.stats?.kills ?? 0}味${rt.army.units.filter((x) => x.team === 0 && x.alive && !x.isPlayer && !x.isStruct && Math.hypot(x.pos.x - pp.x, x.pos.z - pp.z) < 6).length}${[0, 2].map((i) => F.spears?.[i] ? '槍' + i + (F.spears[i].nfPushed ? '済' : (F.spears[i].order || '').slice(0, 2)) + Math.round(Math.hypot(F.spears[i].center().x - NF_CENTER.x, F.spears[i].center().z - NF_CENTER.z)) : '').join('')}${N.pushIn ? '押' : ''}${g1?.nfArrive != null ? '着' : ''}${N.spT != null ? '拾' : ''}${rt.botSurviving ? '退' : ''}${rt.botCovering ? '避' : ''}${rt.t - (SH_TRAIL.bbT ?? -99) > 1 ? '頭外' : ''}${e ? '高' + (e.pos.y - pp.y).toFixed(1) + (e.target === rt.player.u ? '狙' : '') : ''}気${Math.round(rt.player.sta ?? 0)}${rt.player.guard ? '構' : ''}${SH_TRAIL.why || ''}`);   // 12/19 15:45 UTC クラウド 設楽原の持ち主：柳田前〜底撃で二m の内藤の鉄砲が四十五秒無傷（act bot 1537）→退き・避け・頭の外・高さ・気力・構えも残す
  }
  // 11/18 クラウド（持ち主）：渡った後、本人が退き口（殿）へ着くまでの跡（渡→殿近が四百秒かかる回の根を見る）
  //   11/18 15:50 クラウド持ち主：殿近の後も馬場の討死まで残す（殿の段の二百秒余りで本人の討ち取り0の根を見る）。十m 内の敵の様子も
//   11/18 16:50 クラウド持ち主：崩れの後（段4）に柳田前の口の外で土屋隊の侍に背から斬られ倒れた（act bot 483秒）→段4でも十m 内の敵の隊の名と崩れ（R）を残す
  // 12/05 17:35 UTC クラウド 設楽原の持ち主（act bot 1727：浅451→渡525 の間に本人が柵の間 (10,22) で敵無しのまま四十秒）：段4は十秒ごとに▼の点と柵の区（shZone）も残す
  // 12/05 19:00 UTC クラウド 設楽原の持ち主（act bot 1843：浅499→渡583 の間に浅瀬の西 (19〜20,16〜17) で十m 内に敵無しのまま三十五秒）：段4は四十m 内の逃げていない敵（bot が寄りに行く的）と柵越し（壁）も残す（遠…）
  if ((N.step === 5 && !N.babaDead || N.step === 4) && rt.t - (SH_TRAIL.lastB ?? -99) >= (N.step === 4 ? 10 : 20)) {
    SH_TRAIL.lastB = rt.t; const pp = rt.player.u.pos, bb = shBaba(rt);
    const q4 = N.step === 4 && nfPinPoint(rt), pin4 = q4 ? `▼(${Math.round(q4.x)},${Math.round(q4.z)})区${shZone(pp.x, shGateI(pp.z), pp.z)}${N.crossWest ? 'W' : ''}${N.crossFordWest ? 'F' : ''}` : '';
    (SH_TRAIL.b || (SH_TRAIL.b = [])).push(`${Math.round(rt.t)}s(${Math.round(pp.x)},${Math.round(pp.z)})${Math.round(Math.hypot(pp.x - NF_REAR.x, pp.z - NF_REAR.z))}m${rt.player.mounted ? '馬' : ''}${rt.army.duel ? '騎' : ''}${rt.player.u.atk || rt.player.u.swing ? '斬' : ''}${SH_TRAIL.why || ''}${pin4}${bb ? `馬場(${Math.round(bb.pos.x)},${Math.round(bb.pos.z)})${bb.alive ? '' : '死'}${(() => { const tg = bb.atk?.target || bb.swing?.target || bb.target; return tg?.pos ? `的(${Math.round(tg.pos.x)},${Math.round(tg.pos.z)})${tg.isPlayer ? '本' : ''}` : ''; })()}${bb.group ? (bb.group.order || '').slice(0, 2) + (bb.group === F.rear ? '' : '他' + (bb.group.name || '').slice(0, 3)) : ''}${bb.moveTo ? `行(${Math.round(bb.moveTo.x)},${Math.round(bb.moveTo.z)})` : ''}${(() => { const tg = bb.atk?.target || bb.swing?.target || bb.target; return tg?.group ? (tg.group.name || '').slice(0, 3) : ''; })()}` : ''}${(() => { const e = rt.army.nearestEnemy(rt.player.u, 10); return e ? `敵${(e.group?.name || '').slice(0, 2)}${e.group?.routed ? 'R' : ''}${e.type}${Math.round(Math.hypot(e.pos.x - pp.x, e.pos.z - pp.z))}${e.noTarget ? 'N' : ''}${e.invuln ? 'I' : ''}${e.fleeing ? 'F' : ''}${e.rearWound || e.woundOut ? 'W' : ''}` : '敵無'; })()}討${rt.stats?.kills ?? 0}${N.step === 4 ? (() => { const e4 = rt.army.nearestEnemy(rt.player.u, 40, (o) => !o.fleeing && !o.noTarget); return e4 ? `遠${(e4.group?.name || '').slice(0, 2)}${e4.type}${Math.round(Math.hypot(e4.pos.x - pp.x, e4.pos.z - pp.z))}@${Math.round(e4.pos.x)},${Math.round(e4.pos.z)}${rt.army.wallBetween?.(pp, -1, e4.pos, false) ? '壁' : ''}` : ''; })() : ''}${(() => { const g = rt.flags.fordGuard; if (!g) return ''; const c = g.center(); return `甘(${Math.round(c.x)},${Math.round(c.z)})${g.count}${g.order[0]}`; })()}${(() => { const q = F.chaseAid; if (!q) return ''; let n = 0; for (const u of q.units) if (u.alive && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 15) n++; return `ot${q.count}/${n}`; })()}`);
  }
  tl('寄', N.step >= 1); tl('破柵', B?.at1 != null, B?.at1); tl('破居', B?.there); tl('破了', B?.done); tl('破済', N.breachDone);
  tl('原送', N.sent); tl('原着', H?.arrive != null, H?.arrive); tl('柳', N.step >= 3); tl('内送', N.naitoSent); tl('内着', g1?.nfArrive != null, g1?.nfArrive);
  // 12/05 07:02 UTC クラウド 設楽原の持ち主（K582・柳田前の段の往復の歩き）：呼んだ刻と崩れた刻の土屋の隊の真ん中を残す（隊が柵の際で止まるか・破れ目の内へ入るかを見る）
  // 12/05 12:35 UTC クラウド 設楽原の持ち主：土屋の隊が破れ目の外 (18〜21,-139〜-141) で呼ばれてから崩れるまで動かない回（act bot 1224）→十秒ごとの隊の真ん中・一番西の兵・下知を残す
  if (S?.g && !S.done && rt.t - (SH_TRAIL.lastD ?? -99) >= 10) {
    SH_TRAIL.lastD = rt.t; let mx = 99;
    for (const u of S.g.units) if (u.alive && !u.fleeing && u.pos.x < mx) mx = u.pos.x;
    const c = S.g.center();
    (SH_TRAIL.d || (SH_TRAIL.d = [])).push(`${Math.round(rt.t)}s(${Math.round(c.x)},${Math.round(c.z)})西${Math.round(mx)}${S.g.order}${S.g.pathIdx ?? ''}`);
    SH_TL['土跡'] = SH_TRAIL.d.join(' ');
  }
  if (S?.g && SH_TL['土死'] == null) {   // 1/02 RS0102-05：土屋が倒れた刻・本人からの間・本人の手か
    const L = S.lordU || (S.lordU = S.g.units.find((u) => u.name === '土屋昌次'));
    if (L && !L.alive) { const q = rt.player.u.pos; SH_TL['土死'] = `${Math.round(rt.t)}s本人から${Math.round(Math.hypot(L.pos.x - q.x, L.pos.z - q.z))}m${L.shPlayerKill || L.heroDmg > 0 ? '・本人の傷' + Math.round(L.heroDmg || 0) : ''}`; }
  }
  if (S?.g) for (const [k, on] of [['土呼', S.call], ['土了', S.done]]) if (on && SH_TL[k] == null) { const c = S.g.center(); SH_TL[k] = `(${Math.round(c.x)},${Math.round(c.z)})`; }
  tl('底始', !!S); tl('底呼', S?.call); tl('底居', S?.there); tl('底了', S?.done); if (N.rk) N.rk.forEach((v, i) => tl('休' + i, v)); tl('守', N.defendedCenter); tl('崩', N.step >= 4); tl('虎', N.step >= 4 && N.crossWest); tl('浅', N.step >= 4 && N.crossFordWest); tl('渡', N.step >= 5); tl('甘出', !!F.fordGuard?.sent, F.fordGuard?.sent); if (N.step >= 5) { const pp = rt.player.u.pos; tl('殿近', Math.hypot(pp.x - NF_REAR.x, pp.z - NF_REAR.z) < 60); tl('殿斬', N.babaFight > 0); tl('馬場死', N.babaDead); tl('内死', F.naitoRear && !F.naitoRear.alive); tl('原死', F.haraRear && !F.haraRear.alive); }
}   // 確かめの数（rt.flags は戦の後に空になるので、ここに残す）
function shKaraboriTick(rt, dt) {
  const F = rt.flags, A = rt.army;
  if ((F.kbT = (F.kbT || 0) - dt) > 0) return;
  F.kbT = 0.2;
  for (const u of A.units) {
    if (u.team !== SH.tak || !u.alive || u.dying || u.isPlayer || u.mounted || u.isStruct || u.fleeing || u.kbSeen) continue;
    if (!shKaraboriAt(u.pos.x, u.pos.z)) continue;
    u.kbSeen = true; KB_STAT.in++;
    if (u.hit || u.downed || u.climb || !(u.moving > 0.4) || Math.random() > 0.35) continue;
    u.hit = { kind: 'kneel', t: 0, dur: 2.2 + Math.random() * 0.6, amp: 1, severity: 0.3, from: 'back', side: 1, tumble: true };
    u.lastKneelT = A.time; u.pinT = A.time + 1.4; KB_STAT.fall++;
    if (!F.kbSaid) {
      F.kbSaid = true; KB_STAT.said = Math.round(rt.t);
      sfx('thud', 0.6);
      rt.say(u.group?.leader?.name || '武田の組頭', '空堀だ、用心しろ！', 3);
      rt.after(5, () => { if (!F.ending) rt.say(u.group?.leader?.name || '武田の組頭', '佐久間は寝返らぬのか！　それでも攻めよ！', 3.5); });
    }
  }
}
// 元の三角形を抜いて同じ材質の細かい面で埋め、境の一升だけ元の地面へつなぐ（b_iga.js の igaRoadGroundPatch と同じ作り）。
function shGroundPatch(W, left, right, north, south, divisions, height) {
  const source = W.terrain.geometry, step = W.step;
  const cols = Math.round(W.half * 2 / step), stride = cols + 1;
  const i0 = Math.floor((W.half + left) / step), i1 = Math.ceil((W.half + right) / step);
  const j0 = Math.floor((W.half + north) / step), j1 = Math.ceil((W.half + south) / step);
  const x0 = -W.half + i0 * step, z0 = -W.half + j0 * step;
  const nx = (i1 - i0) * divisions, nz = (j1 - j0) * divisions, cell = step / divisions;
  const width = nx * cell, depth = nz * cell, coarseHeight = W.heightAt.bind(W);
  const geo = new THREE.PlaneGeometry(width, depth, nx, nz);
  geo.rotateX(-Math.PI / 2); geo.translate(x0 + width / 2, 0, z0 + depth / 2);
  const pos = geo.attributes.position, heights = new Float32Array(pos.count);
  const attrs = Object.entries(source.attributes).filter(([name]) => name !== 'position' && name !== 'normal');
  for (const [name, attr] of attrs) geo.setAttribute(name, new THREE.BufferAttribute(new Float32Array(pos.count * attr.itemSize), attr.itemSize));
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = j * (nx + 1) + i, x = x0 + i * cell, z = z0 + j * cell;
    const rim = Math.max(0, Math.min(1, i / divisions, (nx - i) / divisions, j / divisions, (nz - j) / divisions));
    const base = coarseHeight(x, z), y = base + (height(coarseHeight, x, z) - base) * rim * rim * (3 - 2 * rim);
    heights[k] = y; pos.setXYZ(k, x, y, z);
    const ci = Math.min(cols - 1, i0 + Math.floor(i / divisions)), cj = Math.min(cols - 1, j0 + Math.floor(j / divisions));
    const tx = i0 + i / divisions - ci, tz = j0 + j / divisions - cj, a = cj * stride + ci;
    for (const [name, attr] of attrs) {
      const target = geo.attributes[name].array, n = attr.itemSize, values = attr.array;
      for (let c = 0; c < n; c++) {
        const A = values[a * n + c], B = values[(a + 1) * n + c], C = values[(a + stride) * n + c], D = values[(a + stride + 1) * n + c];
        target[k * n + c] = tx + tz <= 1 ? A + (B - A) * tx + (C - A) * tz : D + (C - D) * (1 - tx) + (B - D) * (1 - tz);
      }
    }
  }
  const indices = [], old = source.index.array, original = source.attributes.position;
  for (let k = 0; k < old.length; k += 3) {
    const a = old[k], b = old[k + 1], c = old[k + 2];
    const x = (original.getX(a) + original.getX(b) + original.getX(c)) / 3;
    const z = (original.getZ(a) + original.getZ(b) + original.getZ(c)) / 3;
    if (x <= x0 || x >= x0 + width || z <= z0 || z >= z0 + depth) indices.push(a, b, c);
  }
  source.setIndex(indices);
  geo.computeVertexNormals(); geo.computeBoundingSphere();
  W.terrain.geometry = mergeGeometries([source, geo]);
  W.terrain.geometry.computeBoundingSphere();
  source.dispose(); geo.dispose();
  W.heightAt = function (x, z) {
    if (x <= x0 || x >= x0 + width || z <= z0 || z >= z0 + depth) return coarseHeight(x, z);
    const fx = (x - x0) / cell, fz = (z - z0) / cell, i = Math.min(nx - 1, Math.floor(fx)), j = Math.min(nz - 1, Math.floor(fz));
    const tx = fx - i, tz = fz - j, a = j * (nx + 1) + i;
    const A = heights[a], B = heights[a + 1], C = heights[a + nx + 1], D = heights[a + nx + 2];
    return tx + tz <= 1 ? A + (B - A) * tx + (C - A) * tz : D + (C - D) * (1 - tx) + (B - D) * (1 - tz);
  };
}
// 柵と川の帯は約一・八メートル、窪地の帯は約五メートルの面。草木・川の水面・柵はこの後に、この高さへ据わる。
function shFortGround(W) {
  shGroundPatch(W, -21, 43, -541, 541, 6, shFortHeight);
  shGroundPatch(W, 44, 129, -531, 531, 2, (coarse, x, z) => coarse(x, z) - shHollowDepth(x, z) * shFortZ(z));
  // 12/12 F24（重さ d11・?f24upd=1・既定は切）：上の二つの細かい地面で W.heightAt を差し替えたので、world.js の一コマの控え（_hEpoch・F21 の覚え）が外れ、
  //   兵が毎コマ同じ点を「細かい面→もう一つの細かい面→元の地面」と三段で引き直していた（描かずの関数で W.heightAt 0.42ms/コマ・CPU 四倍遅く）。
  //   有岡（b_arioka.js k1212hb）と同じく、兵の更新の頭で _hEpoch が進むたびに全部捨てる一コマだけの控えを被せる（同じコマの同じ点＝答えは同じ）
  if (/[?&]f24upd=1(&|$)/.test(globalThis.location?.search || '')) {
    const patched = W.heightAt, C = new Float64Array(1024 * 3), E = new Int32Array(1024).fill(-1);
    W.heightAt = (x, z) => {
      const ep = W._hEpoch;
      if (ep === undefined) return patched(x, z);
      const k = ((x * 7.31 + z * 13.7) * 64 | 0) & 1023, at = k * 3;
      if (E[k] === ep && C[at] === x && C[at + 1] === z) return C[at + 2];
      const h = patched(x, z);
      E[k] = ep; C[at] = x; C[at + 1] = z; C[at + 2] = h;
      return h;
    };
  }
}
// 上平井の極楽寺と雁峰山麓の道は新城市の解説に基づく。
// https://www.city.shinshiro.lg.jp/kanko/taiga/shinshiro/gokurakujiato.html
// 堂・村外れの細かな位置、民の人数・見物・避難路は地形に合わせた補い。
// 後世の新城城下は置かず、柵の南北の里と西の寺に分ける。
const PEOPLE_TEMPLE = { x: CHAUSU.x - 104, z: CHAUSU.z + 70 };
const PEOPLE_VILLAGES = [{ x: -105, z: -585 }, { x: -105, z: 585 }];
// 両川を渡らず、村の家並みの東端から南北へ。寺の者は本陣を避けて西の山すそへ。
const PEOPLE_PATHS = [
  [[-72, -562], [-72, -600], [-90, -650], [-110, -720]],
  [[-72, 562], [-72, 600], [-90, 650], [-110, 720]],
  [[PEOPLE_TEMPLE.x, PEOPLE_TEMPLE.z + 14], [-620, -16], [-650, 0], [-710, 30]],
];
const PEOPLE_BANDS = PEOPLE_PATHS.map((path, i) => ({
  x: path[0][0], z: path[0][1], mode: 'watch',
  kinds: i === 2 ? ['monk', 'monk', 'townsman', 'woman', 'child']
    : ['farmer', 'farmer', 'merchant', 'woman', 'child', 'elder'],
  route: path.slice(1).map(([x, z]) => ({ x, z })),
}));
// 名札は実在の家紋と併用。紋が未収録の隊は所属する家の紋で示す。
// 11/19 kaito「武将たちが前面に出ていないから、足軽だけと戦っている感じ。もうちょっと武将を前に」：将の陣と名入りの旗を、
//   三の柵（x0）のすぐ後ろ（x−10・前は −28〜−65）へ寄せた。羽柴・丹羽・柴田も後ろの段（前は −240〜−300）から柵の後ろの最前列へ。
//   信忠だけは天神山の後詰として少し後ろ（−36）。馬上の将本人は shitaragahara/k1119.js の frontLords が同じ所に立てる
const ALLIED_POSTS = [
  ['佐久間信盛', -10, -400, 'oda', 'oda', 'spear'],
  // 11/5 check60：参陣の確かでない仙石秀久に替え、『信長公記』の「家康・滝川陣取りの前に柵」の滝川一益を柵の内の槍の将に
  ['滝川一益', -10, -322, 'oda', 'oda', 'spear'],
  ['野々村正成', -10, -224, 'oda', 'oda', 'gun'],
  ['佐々成政', -10, -40, 'oda', 'shuro', 'gun'],
  ['前田利家', -10, 40, 'oda', 'maeda', 'gun'],
  ['塙直政', -10, 80, 'oda', 'oda', 'gun'],
  ['福富平左衛門', -10, 140, 'oda', 'oda', 'gun'],
  ['榊原康政', -10, 232, 'tokugawa', 'tokugawa', 'spear'],
  ['本多忠勝', -10, 430, 'tokugawa', 'honda', 'spear'],
];
const REAR_POSTS = [
  // 11/5 check60：明智光秀は長篠に出ていない。『信長公記』の新御堂山の織田信忠を北の後ろに
  ['織田信忠', -36, -440, 'oda', 'oda', 'spear'],
  ['羽柴秀吉', -10, -246, 'oda', 'oda', 'spear'],
  ['丹羽長秀', -10, -168, 'oda', 'sujikai', 'spear'],
  ['柴田勝家', -10, -98, 'oda', 'oda', 'spear'],
];
// K732②（kaito 11/27「柵の一列ごとに受け持ちの備を決める（第一柵＝〇〇隊、第二柵＝〇〇隊…）」）：柵の組を名の無い「柵の鉄砲衆」にせず、受け持ちの将を決める。
//   一の柵の鉄砲＝佐々・前田、二の柵（と三の柵の鉄砲）＝野々村・塙・福富、三の柵の槍＝佐久間・滝川・羽柴・丹羽・柴田（『信長公記』の鉄砲奉行五人と柵の内の将）。
//   徳川の持ち場（z190 より南）は鉄砲が徳川の鉄砲衆、槍が榊原・本多。区間はその列の将のうち z の一番近い陣（ALLIED_POSTS・REAR_POSTS）。旗はその将の家の紋（紋の無い将は織田・徳川のまま）
// 12/05 クラウド 設楽原の持ち主：?shcard=0 で前（柵の持ち場の小組も下の札に出す）
const K_SHCARD_OLD = typeof location !== 'undefined' && /[?&]shcard=0\b/.test(location.search);
const FENCE_OWNERS = {
  oda: [[['佐々成政', '佐々'], ['前田利家', '前田']], [['野々村正成', '野々村'], ['塙直政', '塙'], ['福富平左衛門', '福富']],
    [['佐久間信盛', '佐久間'], ['滝川一益', '滝川'], ['羽柴秀吉', '羽柴'], ['丹羽長秀', '丹羽'], ['柴田勝家', '柴田']]],
  tokugawa: [null, null, [['榊原康政', '榊原'], ['本多忠勝', '本多']]],
};
function shFenceOwner(k, z, fac, gun) {
  const row = FENCE_OWNERS[fac]?.[gun ? Math.min(1, k) : 2];
  if (!row) return { name: gun ? '徳川の鉄砲衆' : '徳川の槍衆', o: undefined };
  let best = null, bd = 1e9;
  for (const [full, short] of row) {
    const p = ALLIED_POSTS.find((q) => q[0] === full) || REAR_POSTS.find((q) => q[0] === full);
    const d = p ? Math.abs(p[2] - z) : 1e9;
    if (d < bd) { bd = d; best = { short, mon: p?.[4] }; }
  }
  return { name: best.short + (gun ? 'の鉄砲衆' : 'の槍衆'), o: best.mon && best.mon !== 'oda' && best.mon !== 'tokugawa' ? { flag: best.mon } : undefined };
}
const TAKEDA_POSTS = [
  ['馬場信春', 250, -440, 'takeda', 'takeda', 'spear'],
  ['土屋昌次', 105, -340, 'takeda', 'takeda', 'mixed'],
  ['真田信綱', 110, -240, 'takeda', 'sanada', 'mixed'],
  ['真田昌輝', 140, -170, 'takeda', 'sanada', 'mixed'],
  ['内藤昌豊', 105, -30, 'takeda', '内藤の胴赤', 'mixed'],
  ['原昌胤', 140, 70, 'takeda', 'takeda', 'spear'],
  ['武田逍遥軒信廉', 210, 130, 'takeda', 'takeda', 'mixed'],
  ['小山田信茂', 110, 250, 'takeda', 'takeda', 'spear'],
  ['山県昌景', 45, IEYASU.z, 'akazonae', 'akazonae', 'cavalry'], // 家康と実距離二百五十メートル
];
// 初めにだけ作り、同じ隊の幟では材質を使い回す。
const postMaterials = new Map();
// 天正三年の野戦の補い。写真は構造と木地・青竹の色だけの参考とし、配置は推定。
// 城下や石垣を新設せず、既存の陣幕の外側へ道具を据える。共通の城・砦は変えない。
let shTabaNear, shTabaMid, shTabaFar, shShieldNear, shShieldFar;
const shLookoutDetailShapes = [];
function shLookoutDetailGeo(coarse) {
  const key = coarse ? 1 : 0;
  if (shLookoutDetailShapes[key]) return shLookoutDetailShapes[key];
  const parts = [], up = new THREE.Vector3(0, 1, 0);
  const pole = (a, b, radius, color) => {
    const from = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(from), length = dir.length();
    const geo = new THREE.CylinderGeometry(radius * .75, radius, length, coarse ? 4 : 6);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()));
    geo.translate(...from.addScaledVector(dir, length / 2).toArray());
    parts.push(paintGeo(geo, color));
  };
  // 写真の狼煙台は下の横木の間に斜材を渡している。南の梯子面を空け、三面を二段で固める。
  // 信号竿と一つの形へ結合し、三陣で使い回す。遠くでも斜材の輪郭だけは残す。
  for (let face = 0; face < 3; face++) {
    const rot = (face + 1) * Math.PI / 2, c = Math.cos(rot), s = Math.sin(rot);
    const point = (x, y) => [x * c + 1.3 * s, y, -x * s + 1.3 * c];
    for (let level = 0; level < 2; level++) {
      const y0 = .67 + level * 2, y1 = y0 + 2, side = level ? 1 : -1;
      pole(point(side * 1.3, y0), point(-side * 1.3, y1), .065, 0x78694f);
      if (!coarse) for (const [x, y] of [[side * 1.3, y0], [-side * 1.3, y1]]) {
        const tie = new THREE.TorusGeometry(.18, .018, 3, 6);
        tie.rotateX(Math.PI / 2); tie.translate(...point(x, y));
        parts.push(paintGeo(tie, 0xa18d65));
      }
    }
  }
  // 写真の狼煙台の細長い竿。井楼の隅柱へ沿わせ、床や梯子口を塞がない。
  pole([1.3, .1, -1.3], [1.3, 15.2, -1.3], .055, 0x8b8066);
  pole([.95, 14.85, -1.3], [1.65, 14.85, -1.3], .035, 0x6e6049);
  // 竿だけで終わらせず、写真の吊り籠を横木の先へ下げる。遠くでは一つの形にする。
  if (coarse) {
    const basket = new THREE.CylinderGeometry(.21, .15, .42, 5);
    basket.translate(.99, 14.15, -1.3); parts.push(paintGeo(basket, 0x504735));
  }
  if (!coarse) {
    // 上げ下ろしの二筋の縄。火や煙は合図のない間には足さない。
    pole([1.61, 14.84, -1.3], [1.61, 5.4, -1.3], .012, 0xb6a077);
    pole([.99, 14.84, -1.3], [.99, 14.58, -1.3], .012, 0xb6a077);
    pole([.99, 13.94, -1.3], [.99, 5.4, -1.3], .012, 0xb6a077);
    for (const side of [-1, 1])
      pole([.99, 14.58, -1.3], [.99 + side * .21, 14.36, -1.3], .012, 0xb6a077);
    // 空の籠は八本の骨と三つの箍。中を黒い塊で埋めず、空が透けるようにする。
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
      pole([.99 + c * .15, 13.94, -1.3 + s * .15],
        [.99 + c * .21, 14.36, -1.3 + s * .21], .017, 0x64543b);
    }
    for (const y of [13.96, 14.16, 14.34]) {
      const r = .15 + (y - 13.94) / .42 * .06;
      const hoop = new THREE.TorusGeometry(r, .014, 3, 8);
      hoop.rotateX(Math.PI / 2); hoop.translate(.99, y, -1.3);
      parts.push(paintGeo(hoop, 0x514733));
    }
    for (const y of [5.2, 7.1, 8.7]) {
      const tie = new THREE.CylinderGeometry(.085, .085, .11, 6, 1, true);
      tie.translate(1.3, y, -1.3); parts.push(paintGeo(tie, 0xb6a077));
    }
    // 竿先の振れを反対側の隅柱へ二本の控え縄で受ける。
    for (const [x, z] of [[-1.3, -1.3], [1.3, 1.3]])
      pole([1.3, 12.5, -1.3], [x, 8.8, z], .013, 0x9c8865);
  }
  const geo = mergeGeometries(parts); parts.forEach((part) => part.dispose());
  shLookoutDetailShapes[key] = geo;
  return geo;
}
// 清洲の写真の裏方小屋を手本にした、板葺きの開いた兵糧小屋。
// 設楽原の恒久建築を示すものではなく、両軍の後方の営みを補う仮設物。
const shSupplyShapes = [];
function shSupplyGeo(coarse) {
  const key = coarse ? 1 : 0;
  if (shSupplyShapes[key]) return shSupplyShapes[key];
  const parts = [], up = new THREE.Vector3(0, 1, 0);
  const box = (x, y, z, w, h, d, color, tilt = 0) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    geo.rotateX(tilt); geo.translate(x, y, z);
    parts.push(paintGeo(geo, color));
  };
  const pole = (a, b, r, color, sides = coarse ? 4 : 6) => {
    const from = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(from);
    const length = dir.length(); dir.normalize();
    const geo = new THREE.CylinderGeometry(r * .85, r, length, sides);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir));
    geo.translate(...from.addScaledVector(dir, length / 2).toArray());
    parts.push(paintGeo(geo, color));
  };
  // 前を広く開け、床や白壁を作らず皮付きの細柱と片流れ屋根で雨を避ける。
  for (const x of [-2.1, 2.1]) for (const z of [-1.25, 1.25])
    pole([x, -.18, z], [x, 2.3 - z * .22, z], .095, 0x63523c);
  for (const z of [-1.25, 1.25])
    pole([-2.35, 2.3 - z * .22, z], [2.35, 2.3 - z * .22, z], .085, 0x8a7653);
  if (coarse) {
    box(0, 2.37, 0, 4.9, .1, 3.25, 0x897655, .217);
    box(0, .8, -1.2, 4.15, 1.6, .07, 0x827050);
    box(-.75, .42, -.35, 1.9, .84, .9, 0xa28d5c);
    box(2.9, .3, -.2, .65, .6, 3.2, 0x736044);
  } else {
    for (let i = 0; i < 18; i++) {
      const x = (i - 8.5) * .272;
      // 板端と色を少しずつ違え、平たい一枚板に見せない。
      box(x, 2.37 + (i % 3) * .009, .025 * Math.sin(i * 2.4),
        .28, .075, 3.2 + .1 * Math.sin(i * 1.7), i % 3 ? 0x93815e : 0x796747, .217);
    }
    for (let i = 0; i < 14; i++)
      box((i - 6.5) * .3, .86, -1.22, .285, 1.72, .065, i % 3 ? 0x8f7b56 : 0x756245);
    // 奥の筋交いと柱の結び。裏桟も見せ、板を宙へ浮かせない。
    for (const y of [.45, 1.55]) box(0, y, -1.15, 4.3, .11, .1, 0x64523a);
    for (const x of [-2.1, 2.1]) {
      pole([x, .35, -1.2], [x, 2.05, 1.2], .055, 0x8c7957);
      for (const z of [-1.25, 1.25]) for (const dy of [-.05, 0, .05]) {
        const tie = new THREE.TorusGeometry(.115, .018, 3, 6);
        tie.rotateX(Math.PI / 2); tie.translate(x, 2.2 - z * .22 + dy, z);
        parts.push(paintGeo(tie, 0xb19b6a));
      }
    }
    // 俵は地べたへ直置きせず、低い枕木の上へ二段に積み、縄を二筋掛ける。
    for (const z of [-.7, .05]) box(-.7, .09, z, 2.7, .18, .17, 0x64513a);
    for (let i = 0; i < 5; i++) {
      const x = -.7 + (i < 3 ? i - 1 : i - 3.5) * .72;
      const y = i < 3 ? .48 : 1.02;
      const bale = new THREE.CylinderGeometry(.33, .33, .95, 8);
      bale.rotateX(Math.PI / 2); bale.translate(x, y, -.35);
      parts.push(paintGeo(bale, i % 2 ? 0xa48d55 : 0xb09a63));
      for (const z of [-.65, -.05]) {
        const tie = new THREE.TorusGeometry(.335, .019, 3, 8);
        tie.translate(x, y, z); parts.push(paintGeo(tie, 0x71603d));
      }
    }
    // 小屋の脇に柵の替え丸太。細い切り口と枕木で、土から離れた積み方を見せる。
    for (const z of [-1.3, .9]) box(2.9, .08, z, 1, .16, .18, 0x5f5039);
    for (let i = 0; i < 5; i++) {
      const x = 2.9 + (i < 3 ? i - 1 : i - 3.5) * .25, y = i < 3 ? .27 : .5;
      // 切り口まで八角にそろえ、遠い形でも四角い角材に戻さない。
      pole([x, y, -1.85 + i * .04], [x, y, 1.6 - i * .06], .12, i % 2 ? 0x827054 : 0x6a583e, 8);
      const end = new THREE.CylinderGeometry(.09, .09, .012, 8);
      end.rotateX(Math.PI / 2); end.translate(x, y, 1.605 - i * .06);
      parts.push(paintGeo(end, 0xb19a6e));
    }
  }
  const geo = mergeGeometries(parts); parts.forEach((part) => part.dispose());
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  shSupplyShapes[key] = geo;
  return geo;
}
// 馬防柵の根もと：杭を打って踏み固めた土の盛りと、一列目の前の逆茂木（枝を尖らせ敵へ向けた束）。
// 虎口の前後だけに置き、形と材質は一つずつ。毎コマの仕事は無い。
const SH_FOOT_R = 60;
function shFenceFoot(rt, fence, ground) {
  const near = (z) => SB.gates.some((g) => Math.abs(z - g - 4.5) < SH_FOOT_R);
  const clods = [], abatis = [];
  let frontX = -Infinity;
  for (const f of fence) if (f?.seg) frontX = Math.max(frontX, Math.min(f.seg[0], f.seg[2]));
  for (const f of fence) {
    const sg = f?.seg; if (!sg) continue;
    const [ax, az, bx, bz] = sg, len = Math.hypot(bx - ax, bz - az);
    if (len < 0.5) continue;
    const front = f.row != null ? f.row === 0 : Math.min(ax, bx) > frontX - 4;
    for (let d = 0.2; d < len; d += 0.45) {
      const t = d / len, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      if (!near(z)) continue;
      clods.push([x + 0.05, z, 0.42 + 0.12 * Math.sin(z * 3.1 + x)]);
      if (front && Math.round(d / 0.45) % 4 === 0) abatis.push([x + 1.6 + 0.3 * Math.sin(z * 1.7), z + 0.4 * Math.sin(z * 2.3)]);
    }
  }
  const pose = new THREE.Object3D(), col = new THREE.Color();
  // 土の盛り：低く潰した塊を杭ごとに寄せ、続く畝に見せる。
  // 11/6 fixc0504（八1）：十二面の塊は近くで茶色の角ばった板に見えた。丸い低い盛りにして地に半分埋める
  const clodGeo = new THREE.SphereGeometry(1, 9, 5);
  clodGeo.translate(0, -0.5, 0);
  const soil = new THREE.InstancedMesh(clodGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), clods.length);
  clods.forEach(([x, z, r], i) => {
    pose.position.set(x, ground.heightAt(x, z), z);
    pose.rotation.set(0, Math.sin(z * 2.7) * 0.3, 0);
    pose.scale.set(r * 1.1, r * 0.4, r * 1.7); pose.updateMatrix(); soil.setMatrixAt(i, pose.matrix);
    const k = 0.5 + 0.5 * Math.sin(z * 1.9 + x * 0.7);
    soil.setColorAt(i, col.setRGB(0.20 + k * 0.05, 0.17 + k * 0.04, 0.10 + k * 0.03));
  });
  // 11/6 fixc0504（八1）：丸めても柵の足もとで黄土の平たい板が並んで見えた（1600×900 の写真）。盛り土は地面の絵に任せて置かない
  soil.receiveShadow = true; soil.computeBoundingSphere(); soil.dispose();
  // 逆茂木：伐った枝の幹を地に伏せ、尖らせた枝先を東（敵の側）へ斜めに突き出す。
  const parts = [], up = new THREE.Vector3(0, 1, 0);
  const stick = (a, b, r0, r1, color) => {
    const from = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(from), length = dir.length(); dir.normalize();
    const g = new THREE.CylinderGeometry(r1, r0, length, 5, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir));
    g.translate(...from.addScaledVector(dir, length / 2).toArray());
    parts.push(paintGeo(g, color));
  };
  stick([-0.5, 0.12, -1.1], [0.3, 0.2, 1.1], 0.09, 0.07, 0x5a4632);
  for (const [dz, rise, spread, len] of [[-0.8, 0.9, -0.3, 1.4], [-0.3, 1.1, 0.2, 1.6], [0.2, 0.8, -0.25, 1.5], [0.7, 1.0, 0.35, 1.3], [0.0, 0.55, 0.05, 1.2], [-0.55, 0.6, 0.1, 1.1]]) {
    const bx = -0.2 + dz * 0.35, bz = dz;
    // 12/04 F09（1.11 見た目『黒い三角』）：根元から先まで真っすぐ細る枝は、近くで黒く細長い三角の欠片の束に見えた。
    //   共通の逆茂木（props.js sakamogi）と同じく太さを残し、先の二十cm だけ斧で削った白い木口にする（形は一つを使い回すまま）。
    const tipV = new THREE.Vector3(len, rise, spread).normalize(), neck = [bx + len - tipV.x * 0.2, 0.15 + rise - tipV.y * 0.2, bz + spread - tipV.z * 0.2];
    stick([bx, 0.15, bz], neck, 0.045, 0.03, 0x74604a);
    stick(neck, [bx + len, 0.15 + rise, bz + spread], 0.03, 0.004, 0xb09a76);
  }
  const abGeo = mergeGeometries(parts); for (const g of parts) g.dispose();
  // 12/04 F18（重さ）：柵の全長の逆茂木（二百余基・3.2万三角）が一つの束で、画面の外の分まで毎コマ全部送っていた。
  // 南北の順に約四十m ずつの帯の束へ分け、画面に入る帯だけ描く。一基ずつの置き場・向き・大きさ・形・材質は同じ。
  // 12/05 クラウド F10（1.11 黒い三角・kaito 12/03 の大宮前の柵）：逆茂木だけが光の照り返し（空の光）を受けない材質（Lambert）で、柵の陰に入ると
  //   尖った枝が真っ黒な三角の束に見えた（馬上で柵へ寄る所の画面の真ん中）。周りの柵と同じく空の光を受ける材質にする（色・形・数は同じ）。?k111sakamogi=0 で前
  const abMat = typeof location !== 'undefined' && /[?&]k111sakamogi=0/.test(location.search) ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  const abSorted = globalThis.__apx?.noAbBand ? [abatis] : [];
  if (!abSorted.length) {
    const byZ = abatis.slice().sort((p, q) => p[1] - q[1]);
    for (const spot of byZ) { const last = abSorted[abSorted.length - 1]; if (last && spot[1] - last[0][1] < 40) last.push(spot); else abSorted.push([spot]); }
  }
  for (const band of abSorted) {
    const branch = new THREE.InstancedMesh(abGeo, abMat, band.length);
    band.forEach(([x, z], i) => {
      pose.position.set(x, ground.heightAt(x, z) - 0.05, z);
      pose.rotation.set(0, Math.sin(z * 4.1) * 0.25, 0);
      const k = 0.85 + 0.25 * (0.5 + 0.5 * Math.sin(z * 2.9)); pose.scale.set(k, k, k);
      pose.updateMatrix(); branch.setMatrixAt(i, pose.matrix);
    });
    branch.castShadow = true; branch.receiveShadow = true; branch.computeBoundingSphere(); rt.scene.add(branch);
  }
}

// 持ち場（南の虎口の内）の足もとの夏草：柵の間の野が平らな緑の一枚に見えた（10/28）。
// 細い葉を九枚、中ほどで外へ折れて垂れる株を、柵の列・虎口の道・川筋を避けて群れで置く。形と材質は一つ、開戦時だけ。
function shSummerGrass(rt) {
  // 11/2 c_tree_1102c：幅広の三角を九枚の扇は、明るい緑の切り紙の株に見えた。共通の細い株（中筋で折れ、根元が暗く、風でそよぐ）に替える。
  const W = rt.world, geo = fieldGrassGeo();
  let seed = 51575;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const riverD = (x, z) => { let d = 1e9; for (let i = 1; i < RENGO.length; i++) { const [ax, az] = RENGO[i - 1], [bx, bz] = RENGO[i];
    const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
  const list = [], o = new THREE.Object3D(), c = new THREE.Color();
  for (let g = 0; g < 70; g++) {
    const gx = -8 + rnd() * 26, gz = SB.gates[0] - 38 + rnd() * 76, n = 4 + Math.floor(rnd() * 8);
    for (let k = 0; k < n; k++) {
      const x = gx + (rnd() - .5) * 4, z = gz + (rnd() - .5) * 4;
      if (Math.abs(z - SB.gates[0]) < 4.5 || riverD(x, z) < 5.5) continue;
      if ([SB.x0, SB.x0 - SB.gap, SB.x0 - 2 * SB.gap].some((fx) => Math.abs(x - fx) < 1.2)) continue;
      const s = .7 + rnd() * .7;
      o.position.set(x, W.heightAt(x, z) - .03, z); o.rotation.set((rnd() - .5) * .2, rnd() * 6.28, (rnd() - .5) * .2); o.scale.set(s, s * (.8 + rnd() * .5), s); o.updateMatrix();
      const tone = rnd();
      list.push([o.matrix.clone(), tone < .25 ? c.setRGB(1, .9, .66).getHex() : c.setRGB(.74 + tone * .16, .86 + tone * .1, .62).getHex()]);   // 株の色に掛ける（夏草のくすんだ緑と、枯れかけの藁色）
    }
  }
  const mesh = new THREE.InstancedMesh(geo, fieldGrassMat(), list.length);
  list.forEach(([m, h], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.setHex(h)); });
  mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere(); mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = 'shSummerGrass';
  rt.scene.add(mesh);
}

function shFieldWorks(rt) {
  const W = rt.world, ground = Object.create(W);
  ground.heightAt = (x, z) => drawGroundAt(W, x, z);
  if (!shTabaNear) {
    // 共通の竹束は乾いた黄竹。この陣の据え置き分だけ青竹と根元の土色を残す。
    // 写真の束は太竹七本の疎らな輪でなく細竹が詰まる。外周十二本・内周六本・芯一本の共有形。
    // 据え置き十二基だけに使い、七十五メートル先は従来の一枚の粗い形へ戻す。
    { const t = tabaGeo(false, false, false, true); shTabaNear = t.index ? t.toNonIndexed() : t.clone(); }   // 携帯は共通の形に索引がある（K659）。面ごとの法線を前と同じにするため索引無しの写しにする
    // 12/04 F17（重さ・d11 設楽原）：細竹の束は一基 1.6万三角。陣の四基が 75m まで細かいままで、勝頼の陣から出る開戦の画に 6.6万三角（＋影）を足していた。
    //   16m より先は太竹七本の軽い束（同じ染め・同じ倒し）にする。近くの見た目は前のまま。?f17taba=0 で前
    if (!/[?&]f17taba=0/.test(globalThis.location?.search || '')) { const t = tabaGeo(false, false, false, false, false, true); shTabaMid = t.index ? t.toNonIndexed() : t.clone(); }
    const col = new THREE.Color(), green = new THREE.Color(0x6e8050), mud = new THREE.Color(0x65563d);
    for (const shape of [shTabaNear, shTabaMid]) {
    if (!shape) continue;
    const colors = shape.attributes.color, positions = shape.attributes.position;
    for (let i = 0; i < colors.count; i++) {
      col.fromBufferAttribute(colors, i);
      // 藁縄・横桟・暗い切り口を染めず、竹の緑がかった頂点だけを選ぶ。
      if (col.g > col.r * .89 && col.g > col.b * 1.8) {
        col.lerp(green, .48 + .12 * Math.sin(positions.getX(i) * 31));
        col.lerp(mud, .55 * Math.max(0, 1 - positions.getY(i) / .32));
        colors.setXYZ(i, col.r, col.g, col.b);
      }
      // 直立した壁にせず、控え棒のある裏へ上端を約二十五センチ倒す。接地位置は保つ。
      positions.setZ(i, positions.getZ(i) + Math.max(0, positions.getY(i)) * .14);
    }
    shape.computeVertexNormals();
    }
    shTabaFar = paintGeo(new THREE.BoxGeometry(1.85, 1.75, .42).translate(0, .875, 0), 0x7b844d);
    const farPositions = shTabaFar.attributes.position;
    for (let i = 0; i < farPositions.count; i++)
      farPositions.setZ(i, farPositions.getZ(i) + farPositions.getY(i) * .14);
    shTabaFar.computeVertexNormals();
  }
  if (!shShieldNear) {
    // 写真の幅広い木地の楯。共通の楯を複製し、この戦だけ黄味のある板へ寄せる。
    // 裾から十六センチに頂点のある板を使い、泥色が板の上端まで伸びるのを防ぐ。
    shShieldNear = hiraTateGeo('field', true).clone().scale(1.4, 1, 1);
    // 傾きを一度戻し、黒帯二本だけを上端近くへ寄せる。板の高さや支え棒は動かさない。
    shShieldNear.rotateX(.12);
    const colors = shShieldNear.attributes.color, positions = shShieldNear.attributes.position;
    const col = new THREE.Color(), fresh = new THREE.Color(0xc7b67b), mud = new THREE.Color(0x726247);
    for (let i = 0; i < colors.count; i++) {
      col.fromBufferAttribute(colors, i);
      if (Math.max(col.r, col.g, col.b) <= .12 && positions.getY(i) > 1.15) {
        positions.setY(i, positions.getY(i) + .15);
      }
      // 黒帯は残し、板の木目と左右の色差は共有の木肌に重ねる。
      if (Math.max(col.r, col.g, col.b) > .12) {
        col.lerp(fresh, positions.getX(i) < 0 ? .56 : .42);
        col.lerp(mud, .65 * Math.max(0, 1 - positions.getY(i) / .28));
        colors.setXYZ(i, col.r, col.g, col.b);
      }
    }
    shShieldNear.rotateX(-.12);
    shShieldFar = paintGeo(new THREE.BoxGeometry(.756, 1.63, .065).translate(0, .815, 0), 0xb7a473);
    shShieldFar.rotateX(-.12);
  }
  const matrix = new THREE.Matrix4();
  const set = (geo, coarse, mat, spots, cx, cz) => {
    // F17：距離の切り替えは束の組の中心で決まる。竹束は組の中で 40m 離れる（虎口の両肩）ので、近い物どうし（6m 内）の小組に分け、
    //   小組の中心で切り替える（横に立った束が軽い形にならないように）
    if (geo === shTabaNear && shTabaMid && spots.length > 1) {
      const groups = [];
      for (const sp of spots) { const g = groups.find((q) => Math.hypot(q[0][0] - sp[0], q[0][1] - sp[1]) < 6); if (g) g.push(sp); else groups.push([sp]); }
      if (groups.length > 1) {
        for (const g of groups) { const mx = g.reduce((t, q) => t + q[0], 0) / g.length, mz = g.reduce((t, q) => t + q[1], 0) / g.length; set(geo, coarse, mat, g.map((q) => [q[0] - mx, q[1] - mz, q[2]]), cx + mx, cz + mz); }
        return;
      }
    }
    const lod = new THREE.LOD(), y = ground.heightAt(cx, cz);
    lod.position.set(cx, y, cz);
    for (const [shape, distance] of (geo === shTabaNear && shTabaMid ? [[geo, 0], [shTabaMid, 16], [coarse, 75]] : [[geo, 0], [coarse, 75]])) {
      const mesh = new THREE.InstancedMesh(shape, mat, spots.length);
      for (let i = 0; i < spots.length; i++) {
        const [dx, dz, rot] = spots[i];
        matrix.makeRotationY(rot); matrix.setPosition(dx, ground.heightAt(cx + dx, cz + dz) - y, dz);
        mesh.setMatrixAt(i, matrix);
      }
      mesh.castShadow = distance < 75; mesh.receiveShadow = true;
      mesh.userData.camBlock = true; lod.addLevel(mesh, distance);
    }
    rt.scene.add(lod);
  };
  // 虎口の両肩に据え置きの竹束を寄せ、柵と土塁がつながる守りを見せる。
  // 開口部と使番道は空け、共通の形・材質と距離切り替えを使う。当たりは増やさない。
  for (const mouth of MOUTHS) {
    const spots = [];
    for (const dz of [-16, 24]) for (let i = 0; i < 2; i++) spots.push([0, dz + i * 1.7, Math.PI / 2]);
    set(shTabaNear, shTabaFar, tabaMat(), spots, SB.x0 - 2 * SB.gap - 3, mouth.z);
    // 本陣だけでなく、戦う口にも置楯と裏の支えを残す。幅九メートルの道は空ける。
    // 竹束と同じ足元へ接地させ、共用の形を一括で描く。守備や通行の当たりは増やさない。
    const shields = [];
    for (const dz of [-7, 16]) for (let i = 0; i < 3; i++)
      shields.push([0.08 * (i % 2), dz + (i - 1) * 0.95, -Math.PI / 2]);
    set(shShieldNear, shShieldFar, WOOD_MAT(), shields, -4.5, mouth.z);
  }
  for (const [cx, cz, mon, team] of [[CHAUSU.x, CHAUSU.z, 'oda', SH.oda],
    [IEYASU.x, IEYASU.z, 'tokugawa', SH.oda], [KATSUYORI.x, KATSUYORI.z, 'takeda', SH.tak]]) {
    // 幕は幅十六・奥行十二。南の出入口、旗本の前、東西の使番道を空ける。
    // 竹束は攻城用の台車を付けず、四束の縦竹と三段の縄、裏の控え棒。
    const bamboo = [], shields = [];
    for (const side of [-1, 1]) {
      for (const dz of [-7, -3]) bamboo.push([side * 13, dz, side * Math.PI / 2 - Math.PI]);
      // 三枚ずつの二組。継ぎ目は少し重ね、組の間に一メートルの通り口を残す。
      // 幕の南口や旗本の前へ広げず、枚数は保つ。未確認の紋は描かない。
      for (let i = 0; i < 6; i++) shields.push([side * (13 + (i % 3) * .035), .4 + i * .72 + (i >= 3 ? 1.04 : 0), side * Math.PI / 2]);
      // 旗竿を千鳥に散らさず、幕の後ろの左右へ同じ家の紋を三本ずつ。
      for (let i = 0; i < 3; i++) rt.scene.add(nobori(ground, cx + side * (4 + i * 2), cz - 10, mon, 5.2));
    }
    set(shTabaNear, shTabaFar, tabaMat(), bamboo, cx, cz);
    set(shShieldNear, shShieldFar, WOOD_MAT(), shields, cx, cz);
    // 三陣に一棟だけ。井楼の南、幕・旗本・使番道から外れた六×四メートルに収める。
    // 共通の形と木の材質で一棟一描画。遠くは板目・縄・俵の細部を省く。
    const supplies = new THREE.LOD(), sx = cx - 29, sz = cz + 18;
    supplies.position.set(sx, ground.heightAt(sx, sz), sz);
    const nearSupplies = new THREE.Mesh(shSupplyGeo(false), WOOD_MAT());
    nearSupplies.receiveShadow = true;
    const farSupplies = new THREE.Mesh(shSupplyGeo(true), WOOD_MAT());
    farSupplies.receiveShadow = true;
    supplies.addLevel(nearSupplies, 0); supplies.addLevel(farSupplies, 75);
    // 設営時だけ坂へ沿わせる。近い形で接地を決め、距離の切り替えで上下させない。
    slopeLitter(supplies, ground, supplies.position.y);
    farSupplies.visible = false;
    contactLitter(supplies, ground, supplies.position.y, -.08);
    rt.scene.add(supplies);
    // 12/06 クラウドわ K168：兵糧の小屋（柱・片流れ屋根・俵の山）に当たりが無く、兵も本人も俵の山を素通りした（collide_audit 設楽原の疑い8 の全部・三陣）。柱の足もとの四角に当たり。?nok168sup で前
    if (!/[?&]nok168sup/.test(globalThis.location?.search || '')) solidRect(sx, sz, 4.6, 2.9);
    // 四本の皮付き柱、突き出す横木、縄、板床と狭間楯。遠くは既存の粗い形へ。
    rt.scene.add(yagura(ground, cx - 21, cz - 18,
      { mon, team, height: 7.2, boarded: false, fieldFrame: true, fieldGallery: true,
        // 狭間楯は裏桟へ縄で留める。近景の結合形へ加え、遠景の形と材質は増やさない。
        barkPosts: true, fieldDetail: true, fieldLashings: true }));
    const signal = new THREE.LOD();
    signal.position.set(cx - 21, ground.heightAt(cx - 21, cz - 18), cz - 18);
    for (const coarse of [false, true]) {
      const mesh = new THREE.Mesh(shLookoutDetailGeo(coarse), WOOD_MAT());
      mesh.castShadow = !coarse; mesh.receiveShadow = true;
      signal.addLevel(mesh, coarse ? 85 : 0);
    }
    rt.scene.add(signal);
  }
}
function postFlag(rt, name, x, z, mon) {
  const g = nobori(rt.world, x, z, mon, 6.5), cloth = g.userData.flag;
  let mat = postMaterials.get(name);
  if (!mat) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.drawImage(flagCanvas(flagTexture(mon)), 0, 0, 256, 512);
    ctx.fillStyle = '#ece4d2'; ctx.fillRect(28, 284, 200, 204);
    ctx.fillStyle = '#14120f'; ctx.font = 'bold 26px serif'; ctx.textAlign = 'center';
    let rows = name.length > 6 ? [name.slice(0, 2), name.slice(2, 5), name.slice(5)] : [name.slice(0, 2), name.slice(2)];
    if (F75MARK && isEn()) {   // 英語：名を単語ごとに段にして、幅 190 に収まる大きさで
      const en = f75tr(name), words = en.split(/\s+/).filter(Boolean);
      if (!/[\u3040-\u30ff\u4e00-\u9fff]/.test(en) && words.length) { rows = words.length > 3 ? [words[0], words.slice(1, -1).join(' '), words[words.length - 1]] : words; ctx.font = 'bold 24px sans-serif'; while (ctx.font && rows.some((r) => ctx.measureText(r).width > 190) && parseInt(ctx.font.match(/(\d+)px/)[1], 10) > 12) ctx.font = ctx.font.replace(/\d+px/, (m) => (parseInt(m, 10) - 2) + 'px'); }
    }
    rows.forEach((row, i) => ctx.fillText(row, 128, 335 + i * 48));
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    tex.userData.astcAlpha = true;   // iPhone：元の旗と同じく透ける布の RGBA の ASTC で（印が無いと読み出しを捨てていた。11/9 読み込み）
    // K564（12/2 実機734秒の落ち）：将の名の幟は一度描いたきりで誰も読み直さない。iPhone は送った後に canvas（256×512・0.5MB）を返す。
    //   今までは canvas を持ったまま圧縮の中身を捨てていた＝25枚で約12MB。返した後は圧縮の中身（約0.17MB）だけ持つ
    tex.userData.astcStatic = true;
    mat = cloth.material.clone(); mat.map = tex; mat.needsUpdate = true;
    postMaterials.set(name, mat);
  }
  cloth.material = mat;
  rt.scene.add(g);
  return g;
}
const SH_FRONT = SB.x0 + 2;   // これより東へ出たら「柵の外」
const OVERRUN_LIMIT = 30;     // 知らせを見て、組と奥の柵へ戻れる猶予
// 守備は単なる待機にしない。既存の輪と案内を使い、到着後も槍で守る下知を残す。
// 守る場所は輪で示す。「ここで待つ」の札を重ねず、今の任務で行動を伝える。
const SH_HOLD_GUIDE = { h: 3, guideArea: 'guard', guideRadius: 7, guideAlways: true, alwaysDistance: true, hideNear: 7, hideOnArrival: true };
const SH_CHASE_WAIT = '柵の内で組を揃えよ';
// 札と声で同じ間合いを見る。遠い敵や柵越しの敵で行軍を止めない。
function shMeleeThreat(rt, enemy) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  if (!enemy || Math.abs(enemy.pos.y - rt.player.u.pos.y) > 3
      || rt.army.wallBetween(rt.player.u.pos, -1, enemy.pos)) return false;
  const P = rt.player;
  return Math.hypot(enemy.pos.x - P.u.pos.x, enemy.pos.z - P.u.pos.z)
    <= P.meleeReach(P.weapon === 'sword' ? 'slash' : 'thrust') ||
    enemy.atk?.target === P.u || enemy.swing?.target === P.u && !enemy.swing.done;
}
// 道中でも殿が反撃したら、前進の案内から槍の受け方へ切り替える。
function shChaseCounter(rt) {
  const F = rt.flags;
  if (!F.pursuit || !(F.tsuigeki?.stage < 3) || !(F.chaseSkirmishUntil > rt.t)
      || !F.rear || F.rear.routed || !F.rear.count) return false;
  // 遠くで振り向いただけなら追い続ける。実際に届く敵が来た時だけ槍で受ける。
  const p = shMe(rt).pos;
  for (const u of F.rear.units) {
    if (!u.alive || u.fleeing || u.woundOut || u.rearWound || u.gone || u.noTarget || u.invuln
        || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) >= 12) continue;
    if (shMeleeThreat(rt, u)) return true;
  }
  return false;
}
// 札を増やさず、持ち場に着いた後の受け方を同じ任務欄で伝える。
function shGuardOrder(rt) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  const u = rt.player.u, enemy = rt.army.nearestEnemy(u, 12);
  if (!enemy) return '仲間と並び、槍で敵を止めよ';
  // 柵越しの敵へ突きを促さず、口を守る下知を残す。
  if (rt.army.wallBetween(u.pos, -1, enemy.pos)) return '柵の内で槍を構え、鉄砲組を守れ';
  // 防御の釦がまだ出ない距離では、押せない操作を求めない。
  if (!rt.def.waitGuardAllowed(rt)) return '仲間と並び、敵へ槍を向けよ';
  // 任務は守る目的を伝える。押し方は既存の操作札に任せ、重ねない。
  const attack = rt.player.weapon === 'sword' ? '斬れ' : '突け';
  if (rt.def.attackOpening(rt, enemy)) return rt.player.guard
    ? `守りを解き、すきを見て${attack}` : `仲間と並び、すきを見て${attack}`;
  if (rt.player.guard) return `仲間と構え、防いだら${attack}`;
  return '仲間と並び、槍を構えて守れ';
}
// 奥の柵へ戻った後は、その場で押し返す下知へ替える。札と声で同じ到着範囲を使う。
function shOverrunOrder(rt) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  const p = rt.player.u.pos;
  return Math.hypot(p.x + 21, p.z - rt.flags.cur.def.z) < SH_HOLD_GUIDE.guideRadius
    ? '奥の柵で仲間と敵を押し返せ'
    : '奥の柵の印へ戻り、仲間と敵を押し返せ';
}
// 柵の口へ来た敵への下知も、本人の現在地と、いま守る旗へ揃える。
function shGuardCall(rt) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  const F = rt.flags, p = rt.player.u.pos;
  if (F.overrunShown) return shOverrunOrder(rt) + '！';
  const away = Math.hypot(p.x - F.commandPt.x, p.z - F.commandPt.z) >= SH_HOLD_GUIDE.guideRadius;
  if (F.cur?.withdrew) return away
    ? '槍を敵へ向け、内側の旗へ下がれ！'
    : 'ここで仲間と槍を揃えよ！　内側の柵を守れ！';
  return away ? '敵が口へ来た！　槍の印へ戻り、仲間を助けよ！'
    : '敵が口へ来た！　ここで仲間と槍を構えよ！';
}

// 退く道は兵と同じ柵の口を使う。半秒ごとに調べ、描く時の入れ物は使い回す。
function shRetreatPath(rt, goal) {
  const F = rt.flags, p = rt.player.u.pos;
  const c = F.retreatPathCache || (F.retreatPathCache = {
    at: -1, points: Array.from({ length: 10 }, () => ({ x: 0, y: 0, z: 0 })), path: []
  });
  if (c.at > rt.t && c.gx === goal.x && c.gz === goal.z && Math.hypot(p.x - c.px, p.z - c.pz) < 1) return c.path;
  c.at = rt.t + .5; c.gx = goal.x; c.gz = goal.z; c.px = p.x; c.pz = p.z;
  c.path.length = 0;
  const a = c.points[0], end = c.points[9];
  Object.assign(a, p); Object.assign(end, goal); end.y = p.y;
  // 見通せる戻り先は共通の短い矢印で十分。柵を迂回する時だけ曲がり道を描く。
  if (localClear(rt.army, a, end)) return c.path;
  // 11/19・11/20 iMac：口は階段。今いる筋から行き先の筋まで、口を順に抜ける折れ道を描く（どこかが塞がっていれば描かない）
  const gi = shGateI(p.z), zp = shZone(p.x, gi, p.z), zt = shZone(goal.x, gi, goal.z);
  if (zp !== zt) {
    const pts = shChain(zp, zt, gi, p.x, goal.x);
    let prev = a, ok = true;
    c.path.push(a);
    for (let i = 0; i < pts.length && ok; i++) {
      const q = c.points[i + 1]; q.x = pts[i][0]; q.z = pts[i][1]; q.y = p.y;
      ok = localClear(rt.army, prev, q); c.path.push(q); prev = q;
    }
    if (ok && localClear(rt.army, prev, end)) c.path.push(end); else c.path.length = 0;
  }
  return c.path;
}
// 一隊を退けた声で柵の外へ誘わない。追撃の下知が出た後は元の声を通す。
function shGuardVoice(rt, text) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  // 柵外へ追う下知の後は、守備用の掛け声で柵へ戻さない。
  if (rt.flags.pursuit && text.includes('馬防柵の内から、狙いを定めよ')) {
    return rt.flags.nf?.step >= 5 ? '退き口で仲間と並び、馬場隊へ槍を向けよ' : nfExitName(rt.flags.nf) + 'を出て、組と連吾川を渡れ';
  }
  if (!rt.flags.pursuit && /敵は総崩れじゃ|敵が背を見せた！|敵が崩れた！|敵が槍を捨てた！|敵が下がった！.*押せ|敵が退いて列を組み直す|敵が息を継いでおる|敵の列が乱れておる/.test(text)) {
    // 配置替えや後退の途中に、足を止める古い下知を重ねない。
    const F = rt.flags;
    // 現在の六つの任務を優先する。旧進行の待機・帰陣の声で、物見の誘いや配置替えを止めない。
    if (F.nf) return nfText(rt, shitaragahara.missionOf(rt));
    // 守りを終えた後は、札と同じ攻め方の判断か進み太鼓へ案内する。
    if (F.chaseOrdered) return F.dp?.on && F.dp.cur?.s.kind === 'pick'
      ? '馬場隊を正面から攻めるか、横へ回るか選べ' : SH_CHASE_WAIT;
    if (F.overrunShown) return shGuardCall(rt);
    if (F.pendingWave) {
      const p = rt.player.u.pos, pt = F.commandPt;
      const here = Math.hypot(p.x - pt.x, p.z - pt.z) < SH_HOLD_GUIDE.guideRadius;
      // 配置替えの札と同じ範囲で、着いた兵には守る下知を出す。
      return here ? F.postGunsReady
        ? 'ここで仲間と槍を揃え、寄せを受けよ！'
        : 'ここで槍を構え、移る鉄砲組を守れ！'
        : '柵の奥の道を通れ。槍の印へ進め！';
    }
    if (F.cur?.withdrew && !F.cur.doneWave) return shGuardCall(rt);
    // 一隊が退いても、残る徒歩や騎馬との槍の勝負は続いている。
    if (F.cur && !F.cur.doneWave && !waveDefeated(F.cur)) return '敵の一隊が下がった。柵を出ず、仲間と槍で受けよ！';
    return shitaragahara.missionOf(rt) <= 1
      ? '槍の印へ戻れ。柵は出るな！' : '寄せ手が退く。柵の内で槍を揃えよ';
  }
  return text;
}

// 地面の色を作る時だけ使う不揃いな斑。平行な周期の積で丘を縞にしない。
function shSoilPatch(x, z) {
  const px = x / 37, pz = z / 43, ix = Math.floor(px), iz = Math.floor(pz);
  const tx = px - ix, tz = pz - iz;
  const sx = tx * tx * (3 - 2 * tx), sz = tz * tz * (3 - 2 * tz);
  const a = shSoilSeed(ix, iz), b = shSoilSeed(ix + 1, iz);
  const c = shSoilSeed(ix, iz + 1), d = shSoilSeed(ix + 1, iz + 1);
  return (a + (b - a) * sx) * (1 - sz) + (c + (d - c) * sx) * sz;
}
function shSoilSeed(x, z) {
  let n = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ 57;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

// ---- 稲生の水準（reports/inou-standard.md 10/25）：任務の一行・ピン一本・敵は▼・大将は印 ----
const shFoeOK = (u, me) => !!u?.alive && u.hp > 0 && !u.gone && !u.dying && !u.downed && !u.fleeing && !u.woundOut &&
  !u.rearWound && !u.noTarget && !u.isStruct && !u.civ && !u.invuln && u.team !== me.team && u.group && !u.group.routed && u.type !== 'dummy';
// 守りの目標は持ち場へ来た敵だけ。柵の向こうや別の口の兵へ誘い出さない。
function shPostFoe(rt, u, post) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  const p = rt.player.u.pos;
  return !!post && u.pos.x <= SB.x0 + 14 && u.pos.x >= -80 &&
    Math.hypot(p.x - post.x, p.z - post.z) <= 10 &&
    Math.hypot(u.pos.x - post.x, u.pos.z - post.z) <= 14 &&
    Math.hypot(u.pos.x - p.x, u.pos.z - p.z) <= 12 &&
    !rt.army.wallBetween(p, -1, u.pos);
}
// 一番近い残りの敵（柵の守りでは柵のそば、追撃では殿の兵だけ）。半秒ごとに選び直し、毎コマ全員を見ない。
function shNearestFoe(rt) {
  const F = rt.flags, me = rt.player.u;
  if (F.pursuit && !(F.tsuigeki?.stage >= 2)) return null;
  const post = F.pursuit ? null : shPostPoint(rt);
  if (rt.t < (F.shFoeAt || 0) && (F.shFoe === null || shFoeOK(F.shFoe, me) &&
      (F.pursuit || shPostFoe(rt, F.shFoe, post)))) return F.shFoe;
  F.shFoeAt = rt.t + .5;
  let best = null, bd = Infinity;
  const list = F.pursuit ? F.rear?.units || [] : rt.army.units;
  for (const u of list) {
    if (!shFoeOK(u, me)) continue;
    if (!F.pursuit && !shPostFoe(rt, u, post)) continue;
    const d = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
    if (d < bd) { bd = d; best = u; }
  }
  F.shFoe = best;
  return best;
}
// 11/22 クラウド 設楽原の持ち主（K582・act bot 0125-2 824秒の倒れ）：単騎の将を近くの組へ移す共通の手（lone_general.js）が
//   殿の段の頭で馬場を殿の隊（F.rear）から原昌胤の備などへ移すと、F.rear.units から馬場が見えず、討死の決まり（八十五秒）も
//   馬場死の印も効かないまま殿の段が二百四十秒続き、本人が原昌胤の備に囲まれて倒れた。隊を移っても同じ馬場を見失わない
function shBaba(rt) {
  const F = rt.flags;
  let b = F.rear?.units.find((x) => x.name === '馬場信春');
  if (!b && F._shBabaU) b = F._shBabaU;
  if (!b && F.rear) b = rt.army.units.find((x) => x.name === '馬場信春' && x.team === SH.tak);
  if (b) F._shBabaU = b;
  return b;
}
// 名のある敵将：守りでは寄せの大将（柵へ寄った時だけ）、追撃では馬場信春。
function shCommander(rt) {
  const F = rt.flags, me = rt.player.u;
  if (F.ending || rt.over || F.chaseOrdered && !F.pursuit) return null;
  if (F.pursuit) {
    if (F.tsuigeki?.stage !== 3) return null;
    const u = shBaba(rt);
    return shFoeOK(u, me) ? u : null;
  }
  const g = F.cur;
  if (!g || g.doneWave) return null;
  const post = shPostPoint(rt);
  for (const u of g.units) {
    if (u.type === 'busho' && shFoeOK(u, me) && shPostFoe(rt, u, post)) return u;
  }
  return null;
}
// 守る持ち場（ピンと味方の集まる所）。今の案内の印の位置。
function shPostPoint(rt) {
  const id = shitaragahara.guideMarker(rt);
  const m = id && rt.markers.find((x) => x.id === id);
  const pt = m && (typeof m.pos === 'function' ? m.pos() : m.pos);
  return pt || rt.flags.commandPt || rt.flags.prepPt;
}
// 11/3 b100 ①：今の持ち場の口の名と、そこへ寄せる武田の隊（目標の一行を「どこで・何を」にする）
function shMouthNow(rt) {
  const F = rt.flags, z = (F.commandPt || F.prepPt || { z: SB.gates[0] }).z;
  const k = MOUTHS.reduce((b, m, i) => (Math.abs(m.z - z) < Math.abs(MOUTHS[b].z - z) ? i : b), 0);
  return { mouth: MOUTHS[k].name, foe: k === 1 ? '内藤隊' : k === 2 ? '山県隊' : '真田隊' };
}

// ── 11/6 fixc1721：戦の流れを一本にする（kaito 九1・九2・十1・二2・二6・三2）──
// 夜明け、鳶ヶ巣山の知らせ → 大宮前の柵へ真田隊が寄せ、柵の内の鉄砲と槍で止める → 柵の奥の道を組と歩いて柳田前へ →
// 内藤隊が寄せて崩れる（未の刻へ日が移る）→ 進み太鼓で柳田前の虎口を出て連吾川を渡る → 退き口で馬場信春の殿を討ち破る。
// 目標は右上に①〜④を最初から並べ、果たすまで勝ちにしない。時が切れても勝ちにしない。寄せ手は柵の外で押し合い、柵の内へ入らない。
// 11/17 K356：最初の任務は柵の外へ誘いに出ない（柵の内で寄せる物見を撃つ）
const K1225H2 = !(typeof location !== 'undefined' && /[?&]k1225h2=0(&|$)/.test(location.search));
const NF_TEXT = ['柵の内から武田の物見を撃って退ける', '大宮前の柵で真田隊を止める', '破れ目で山県昌景の赤備えを討つ', '柳田前の柵で寄せ手を止める', '柵を出て、連吾川を渡る', '退き口で馬場信春の殿を討ち破る'];
// 12/11 kaito 実機 19「任務と印の不一致」：柳田前の段で土屋隊の破れ目へ呼ばれている間（印は破れ目）、右上が「柳田前の柵で寄せ手を止める」のままだった。
//   その間だけ破れ目の一行にする（段の番号は変えない）。?k1211_19=0 で前
const K1211_19 = !(typeof location !== 'undefined' && /[?&]k1211_19=0\b/.test(location.search));
const NF_SOKO_TEXT = '破れ目で土屋昌次の隊を止める';
function nfText(rt, mi) {
  const N = rt.flags.nf, S = rt.flags.shSoko;
  if (K1211_19 && mi === 3 && N?.step === 3 && S?.call && (!S.done || !S.there)) return NF_SOKO_TEXT;
  return ST_INTRO.heading(rt) || NF_TEXT[mi];   // 12/11 クラウド wonderful：見回りの間は歩く札（intro.js heading・?k1211sh=0 で前）
}
// 段の道具（shitaragahara/*.js へ渡す）
const stCtx = (rt) => ({ SB, MOUTHS, nfGuns, black: shBlackArmy, ready: nfReady, hop: (p, t, out) => (shHop(p, t, shGateI(t.z), out) ? shPinFar(p, out) : null), inPath: (x, t) => [...shChain(0, shZone(t.x, 0, t.z), 0, x, t.x), [t.x, t.z]], guns: () => rt.flags.guns, reserve: () => rt.flags.reserve, text: (i) => NF_TEXT[i], mainNear: () => { const g = rt.flags.waveGroups?.[0]; return !!g && g.nfAt != null && (g.pathIdx >= 1 || g.shCharged || rt.t - g.nfAt > 40); } });
const NF_NORTH = { x: SB.x0 - SB.gap - 3, z: SB.gates[0] + 4.5 };
const NF_CENTER = { x: SB.x0 - SB.gap - 3, z: SB.gates[1] + 4.5 };
const NF_BANK = { x: 46, z: SB.gates[1] + 4.5 };
// 11/18 n-nagashino：印は川筋の四m 西。三m だと印の二・五m 手前で止まった所（川筋 -1.5〜-2m）が下の「渡り始め」の境目に当たり、千秒立った（act bot）
const NF_FORD_WEST = { x: rengoX(NF_BANK.z) - 4, z: NF_BANK.z };
// 11/18 クラウド 持ち主（act bot 965秒：崩れの刻に本人は破れ目（z-139）に居るのに、柳田前の虎口（z22）まで百五十m 北へ戻され、
//   そこから渡って南東の退き口（112,-96）へまた下った＝崩→虎86秒・退き口で「なにも起きない」二度）。
//   崩れの刻に本人が破れ目の方が近ければ、破れ目から出て、その前の瀬（土屋・山県が渡った所）を渡る
function nfExitName(N) { const z = N?.exitZ; return z == null ? '柳田前の虎口' : z === SB.gates[0] ? '大宮前の虎口' : '破れ目'; }
function nfExit(N) {
  const z = N && N.exitZ != null ? N.exitZ : NF_CENTER.z;
  if (z === NF_CENTER.z) return { c: NF_CENTER, bank: NF_BANK, ford: NF_FORD_WEST };
  return { c: { x: NF_CENTER.x, z }, bank: { x: rengoX(z) + (NF_BANK.x - rengoX(NF_BANK.z)), z }, ford: { x: rengoX(z) - 4, z } };
}
const FAR_REAL_ASH = isTouch ? 9 : 11,   // K356④：川向こうの控えの備を厚く（5・7→9・11）
  FAR_REAL_N = 4 * (FAR_REAL_ASH + 1);
// 11/17 K356①：柵の全長を埋める本物の小組（三つの柵 × 三十m ごと × 三人。口と帯の鉄砲衆の所は飛ばす）
const FENCE_FILL_N = 3 * (Math.ceil(440 / 15) + Math.ceil(550 / 30)) + 2 * 8 * Math.ceil(980 / 12.8);   // 三の柵の槍衆 ＋ 一・二の柵の切れ目ない鉄砲の列   // 見せ場は十五m・ほかは三十m ごと   // K292：川向こうの本物の控えの備（四つ）
// 11/18 22:00 クラウド（設楽原の持ち主）：前は (112,-96)＝柳田前の南東で、書き添えの「北東」と逆だった。崩れの刻に破れ目の辺り（z-107）に居た本人は
//   柳田前の虎口（z22）まで北へ百三十m 戻り、渡ってから南東へ百三十五m 下り、崩→殿の二百m 余りを敵の居ない道で百二十秒歩いた（act bot 3回とも・討0〜7）。
//   勝頼は出沢（北東）へ退き、馬場はその退き口の殿。柳田前の浅瀬の北東（渡った岸から約七十m）に置き直す
const NF_REAR = { x: 112, z: 34 };   // 退き口：柳田前の北東の段丘。勝頼の退く出沢・寒狭川の方へ向く（縮めた遊び用の位置）
const SH_1211_OFF = typeof location !== 'undefined' && /[?&]k1211sh=0(&|$)/.test(location.search);
const SH_FJ = !(typeof location !== 'undefined' && /[?&]k1219fj=0\b/.test(location.search));   // 12/19 クラウド：遠くの押し合いで画面外の兵を止めない（update の頭）
const SH_EDGE = !(typeof location !== 'undefined' && /[?&]k1219out=0\b/.test(location.search));   // 12/19 13 UTC クラウド：逃げる敵が歩ける枠の際まで来たら外す（update の頭）
// 12/19 21:45 UTC クラウド 設楽原の持ち主（act bot --mobile 2125-2 の603秒★7回「兵が戦場の外に出た」敵の侍・足軽 (747,183)）：u.fleeing の立たない崩れの組（routed・flee の号令）や本人から三百m 先の敵も枠の際で外す（?k1219out2=0 で前）
const SH_EDGE2 = !(typeof location !== 'undefined' && /[?&]k1219out2=0\b/.test(location.search));
// 12/20 クラウド 設楽原の持ち主（act bot --mobile 0012 の759秒★7回「兵が戦場の外に出た」(747,265) 敵の侍・足軽）：見回りは一秒に一度なので、駆けて逃げる兵（一秒に十m 余り）は 731 の手前で見逃すと次の見回りまでに 740 を越えた。逃げる・崩れ・退く兵は 712 で外す（本人から六百m 余り先＝画面の外）。?k1220out3=0 で前
const SH_EDGE3 = !(typeof location !== 'undefined' && /[?&]k1220out3=0\b/.test(location.search));
const SH_FOLLOW = { back: -Math.PI / 2, want: 90, speed: 5.2, groups: (rt) => (rt.flags.chaseAll || []).filter((q) => { if (q.order !== 'attack' && !q._afGo) return false; const c = q.center?.(); return !!c && c.x > rengoX(c.z) + 8; }) };
const K808_OUT = typeof location === 'undefined' || !/[?&]k808=0/.test(location.search);   // 12/08 追い討ちで柵の内の全部の備が出る
// 12/31 K1891（一つ目の任務「武田の物見を撃ち退ける」が、本人の討ち 0・14 秒で済んだ・3 本中 3 本）：上限を越えた兵を遠い順に外す所が、
//   湧いたばかりの物見八人（180m 先・名無し）を一秒で全員外し、段は「物見が尽きた」と数えて済んでいた。間引かない印 noMemCut を、共通の間引き（tedorigawa/yasumi.js）と
//   同じくここでも読む。代わりに次に遠い兵を外すので総数は同じ。?k1891mm=0 で前
const K1891MM = !/[?&]k1891mm=0(&|$)/.test(globalThis.location?.search || '');
const nfReady = (g) => (g ? readyCount(g) : 0);
// 殿の戦える兵。移動中や坂の下の兵も数え、退き口から離れただけで全滅にしない。
function nfRearReady(rt) { return nfReady(rt.flags.rear); }
// 寄せの一隊（徒歩・騎馬・射手）を段丘の縁から柵の外まで歩かせる。柵の外で槍と押し合い、虎口でだけ斬り合う。
// 11/28 21:10 UTC クラウド設楽原（流れ・K356④「寄せを厚く」）：二つ目の波の内藤隊は四百秒ほど川向こうで待つ間に、携帯の共通の間引き
//   （tedoMemCap・百m 外で待つ組は六人まで・乗り手も切る）で徒歩三人・騎馬一騎まで削られ、柳田前の寄せが数人だった。
//   待つ間の重さは足さず、下知の刻に徒歩と騎馬を元の数（WAVES の ash・cav）まで隊の後ろへ足し、その後は間引かない。携帯だけ
// 12/23 07 UTC クラウド 設楽原の持ち主（act bot --mobile 0649 の223秒★「兵が戦場の外に出た」「一息で飛んだ」内藤昌豊隊の騎馬衆 (838,646)→(740,646)）：
//   下知の刻に元の数へ戻す兵（前から居る備への足し）を、共通の spawn_hide が武田の遠い陣（戦場の外）へ移し、k1305_field が端の内へ飛ばしていた。
//   戻す兵は川向こうの集結の所（本人から百m 余り先）でそのまま組む（_hidMoved）。?k1223rf=0 で前
const SH_RF_HERE = !(typeof location !== 'undefined' && /[?&]k1223rf=0\b/.test(location.search));
function shWaveRefill(rt, g) {
  if (!isTouch || !g || g.routed || !g.def) return;
  const A = rt.army, d = g.def, flag = d.flag || d.fac, us = g.units.filter((u) => u.alive && !u.gone);
  if (!us.length) return;
  const c = g.center(), cv = g.cavalry;
  const nA = us.filter((u) => u.type === 'ashigaru').length, nC = cv && !cv.routed ? cv.units.filter((u) => u.alive && !u.gone).length : d.cav;
  const cc = cv && cv.units.some((u) => u.alive && !u.gone) ? cv.center() : { x: c.x + 10, z: c.z + 8 };
  //   11/30 クラウドわ（K659 携帯の本物の兵の山 276〜287 は内藤の下知の 266〜269秒）：一度に四十余りを足すと上限を越えた。足すのは上限（250）の空きまで
  //   （空きが無くても徒歩八・騎馬四は足す）。空きがあれば今まで通り元の数まで
  let room = 250; for (const u of A.units) if (u.alive && !u.gone && u.type !== 'porter') room--;
  const tA = Math.min(d.ash, nA + Math.max(8, room)), tC = Math.min(d.cav, nC + Math.max(4, room - (tA - nA)));
  // 12/12 クラウド 設楽原の持ち主（重さ・引っかかり）：四十余りを一コマで足すと一歩 17ms 余り（箱の描かず・携帯はその数倍）。六人ずつ〇・〇五秒おきに分けて足す（数・並び・姿は同じ）。?k1212rf=0 で前
  const jobs = [];
  for (let k = nA; k < tA; k++) jobs.push([g, { type: 'ashigaru', x: c.x + 4 + (k % 4) * 1.6, z: c.z + ((k * 7) % 30) - 15, flag }]);
  if (cv && !cv.routed) for (let k = nC; k < tC; k++) jobs.push([cv, { type: 'cavalry', x: cc.x + 3 + (k % 3) * 2.4, z: cc.z + ((k * 5) % 12) - 6, horseBattle: 'mounted', flag }]);
  const per = SH_RF_OFF ? jobs.length : 6;
  const run = (i) => {
    try { shBlackArmy(() => { for (let j = i; j < Math.min(i + per, jobs.length); j++) { const [q, o] = jobs[j]; if (q.routed && j > 0 && i > 0) continue; const u = A.addUnit(q, o); if (u) { u.keep = true; if (SH_RF_HERE) u._hidMoved = true; } } }); } catch (e) { /* 足せなければ今の数のまま */ }
    if (i + per < jobs.length) rt.after(0.05, () => run(i + per));
  };
  if (jobs.length) run(0);
  for (const q of [g, cv]) if (q) for (const u of q.units) u.keep = true;
  // 11/29 00:50 UTC クラウド設楽原（K582 流れ）：元の数へ戻した内藤隊（徒歩四十二・騎馬十六）の本人への刃を七割に。戻す前は数人で、
  //   戻した後の act bot --mobile 0032 で柳田前の段に騎馬衆の「囲退」（一太刀36）で倒れた。兵の数・味方への刃は変えない（馬場の殿と同じ手）
  //   11/29 06:10 UTC クラウド設楽原：0555 でも 522〜569秒に騎馬衆に囲まれ一太刀25で倒れた（徒歩は21）。騎馬衆だけ本人への刃を五割に
  for (const q of [g, cv]) if (q && q.dmgMultPlayer == null) q.dmgMultPlayer = (q.dmgMult ?? 1) * (q === cv ? 0.5 : 0.7);
}
const SH_RF_OFF = typeof location !== 'undefined' && /[?&]k1212rf=0(&|$)/.test(location.search);
// 12/12 クラウド 設楽原の持ち主：一コマ二人ずつ組む隊（queue 'rest'）は、残りの兵を後のコマ（units.js updateSpawnJobs）で作るので、黒い具足の差し替えの外になる。
//   騎馬衆の具足は家の色に依らず同じだった（描かずの見比べ）が、足軽の貸し具足は家の色を使うので、原昌胤隊を一コマ二人ずつにすると原は黒・足軽は武田の色に割れる。
//   差し替えの間に積まれた組み立ての一歩も、差し替えの中で回す。?k1212bq=0 で前
const SH_NK = typeof location === 'undefined' || !/[?&]k1212nk=0/.test(location.search);
const K1212BQ = typeof location === 'undefined' || !/[?&]k1212bq=0/.test(location.search);
let shArmy = null;
onF44Exit(() => { shArmy = null; });   // 12/19 F44（?f44leak=1 の時だけ呼ばれる）：戦を出た後に前の戦の兵の束（army.lethal.rt＝前の戦）を掴まない。次の設楽原の開戦で入れ直す
function shBlackSwap(make) {
  const keep = { takeda: FACTION.takeda, sanada: FACTION.sanada };
  FACTION.takeda = { ...FACTION.tokugawa, flag: 'takeda' }; FACTION.sanada = { ...FACTION.tokugawa, flag: 'sanada' };
  try { return make(); } finally { FACTION.takeda = keep.takeda; FACTION.sanada = keep.sanada; }
}
function shBlackArmy(...a) { return drainSteps(shBlackArmyK(...a)); }
function* shBlackArmyK(make) {
  const J = K1212BQ ? shArmy?.spawnJobs : null, j0 = J ? J.length : 0;
  const r = shBlackSwap(make);
  if (J) for (let i = j0; i < J.length; i++) { const w = J[i].work; if (w && !w._shBlack) J[i].work = { _shBlack: true, next: () => shBlackSwap(() => w.next()) }; }
  return r;
}
// 11/14 K119 iMac二十五：武田の備は時を置いて次々に段丘を下り、川の向こう岸まで寄せる（天正記 VOL.30〜34 の設楽原の一日：
//   南の山県と北寄りの馬場が両端を叩き、中の内藤が続く。信長の下知「弾を惜しめ」で、柵の鉄砲は寄せて控える備を撃たない）。
//   今までは 120〜200 秒に真田と山県だけが柵へ寄せ、内藤と馬場は段丘の上の持ち場で立ったままだった（NORENDER の時ごとの位置）。
//   控える間は討たれず狙われない（馬場隊は初めから・内藤隊はここで付ける）。内藤は段3の下知（nfSend）で、馬場は崩れの殿の下知で動く。
const NF_STAGE = { baba: { at: 30, x: SB.x0 + (K653_OLD ? 30 : 100), z: -205 }, naito: { at: 60, x: SB.x0 + (K653_OLD ? 56 : 100) } };   // K653②：控えは鉄砲の届く外
function nfStagger(rt) {
  const F = rt.flags, N = F.nf, T = rt.t - N.t0;
  const R = F.rear;
  if (!N.babaDown && T > NF_STAGE.baba.at && N.step < 4 && R && !R.routed) {
    N.babaDown = true;
    R.noFrontline = true; R.holdFire = true;
    R.order = 'move'; R.dest = { x: NF_STAGE.baba.x, z: NF_STAGE.baba.z }; R.formation = 'yari'; R.speed = 3;
    R.onArrive = (q) => { q.order = 'hold'; q.anchor.x = NF_STAGE.baba.x; q.anchor.z = NF_STAGE.baba.z; q.facing = -Math.PI / 2; q.formation = 'yari'; };
    sfx('taiko', 0.6);
  }
  if (N.babaDown && !N.babaFree && N.step >= 4) { N.babaFree = true; R.noFrontline = false; R.holdFire = false; }
  const g = F.waveGroups?.[1];
  if (!N.naitoDown && T > NF_STAGE.naito.at && !N.naitoSent && g && g.nfAt == null) {
    N.naitoDown = true;
    const gz = g.def.z + 4.5, x = NF_STAGE.naito.x;
    [[g, 0, 0], [g.cavalry, 10, 8], [g.missiles, 16, -14]].forEach(([q, dx, dz]) => {
      for (const u of q.units) if (u.alive && u.shStage == null) { u.shStage = [!!u.invuln, !!u.noTarget]; u.invuln = true; u.noTarget = true; u.qIdle = true; }
      q.order = 'move'; q.dest = { x: x + dx, z: gz + dz }; q.speed = Math.min(q.speed || 3, 3);
      q.onArrive = (r) => { r.order = 'hold'; r.anchor.x = x + dx; r.anchor.z = gz + dz; r.facing = -Math.PI / 2; };
    });
    sfx('taiko', 0.6);
  }
}
// K560（kaito 11/20「内藤が目の前にいて、狙って撃っても死なず、そもそも攻撃できない」）：寄せの前に柵の三十〜六十m 先で控える備（真田・内藤・馬場）は
//   討たれず狙われない印（invuln・noTarget）のまま二百秒余り立っていて、本人の鉄砲の照準も刀も通らなかった。本人から七十m 内の控えの兵に aimOk を立て、
//   本人の照準・鉄砲・突きの的にだけ入れる（noTarget は残すので控えの兵は動かず、味方の兵の的にもならない）。invuln でも本人の一撃は通る（army_combat の mayWound）
// K1275（kaito 12/21「馬場は敵なのに近づいても全く動かずに戦おうとしない」）：控え・殿で止めた武田の備（真田・内藤・馬場）へ
//   本人が柵の外から二十二m 内に寄ったら、その備だけ止めを解いて本人へ向かわせる。?k1275=0 で前
const K1275 = typeof location === 'undefined' || !/[?&]k1275=0/.test(location.search);
function shK1275Wake(rt, p) {
  if (!K1275 || SH.flip || !p || rt.over) return;
  const F = rt.flags;
  if ((F._k1275T = (F._k1275T || 0) - 1) > 0) return; F._k1275T = 6;
  if (p.x < SB.x0 - 1 || rt.army.duel) return;
  for (const g of rt.army.groups) {
    if (g.team !== SH.tak || g.routed || g.k1275Woke || !g.count) continue;
    const held = g.holdFire || g.noFrontline || g.stay || g.noEngage || g.order === 'hold' || g.units.some((u) => u.alive && (u.shStage || u.guardHold || u.qIdle));
    if (!held) continue;
    let near = false;
    for (const u of g.units) if (u.alive && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 22) { near = true; break; }
    if (!near) continue;
    g.k1275Woke = true;
    for (const u of g.units) {
      if (u.shStage) { u.invuln = u.shStage[0]; u.noTarget = u.shStage[1]; u.shStage = null; u.aimOk = false; }
      u.qIdle = false; u.guardHold = false;
      // 12/23 noTarget が残ると army_think がその兵の狙いを毎コマ消し、将も本人へ打ちかからない（馬場が目の前で背を向けて退いた）。狙われない印だけ外し、
      //   討たれない印（invuln）は残して本人の刃と弾だけ通す。供の少ない将を味方の後ろへ退かせる決まり（_loneTo）は下の g.noLone で止める
      if (u.invuln || u.noTarget) u.aimOk = true;
      u.noTarget = false; u._loneTo = null; u._loneHome = null;
    }
    g.noLone = true; if (g === F.rear) g.noAI = true;   // 大将の頭（ai.js）が持ち場の移しで引き離さない。崩れの殿の下知（step 4）でも同じ印
    g.fixed = false;   // 12/23 馬場隊は fixed（据え置き）で、印が解けても一歩も出なかった（描かずの確かめ・七十秒で 0m）
    g.holdFire = false; g.noFrontline = false; g.stay = false; g.noEngage = false; g.shWaiting = false; g.shPrev = null; g._shMainW = null;
    g.order = 'attack'; g.formation = 'yari'; g.aggro = 40; g.seekRange = 60; g.onArrive = null;
    if (g.name) rt.say(g.units.find((u) => u.alive && u.type === 'busho')?.name || '武田の組頭', 'かかれ！　織田の者を討て！', 2.4);
  }
}
function shStageAim(rt, p) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  const F = rt.flags, N = F.nf;
  if ((N.aimT = (N.aimT || 0) - 1) > 0) return; N.aimT = 5;
  // 11/21 15:30 戻す時の絞り：本人が柵の内（x < SB.x0）に居る時だけ。柵を出て控えへ斬り込む元を作らない
  const inside = p.x < SB.x0 - 1;
  for (const g of F.waveGroups || []) for (const q of [g, g.cavalry, g.missiles]) {
    if (!q) continue;
    for (const u of q.units) if (u.alive) u.aimOk = inside && !!u.shStage && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 70;
  }
}
// 競4-2b（1/02 iMac JPjoy 七十一本目）：真田隊は「間引かない」印（K564・12/12）が付いているのに、開戦の一コマ目に味方二百六十人が上限を埋め、立つ前に徒歩三十四→六・騎馬十六→〇に削られていた。
//   夜明け前に川向こうまで下りる刻から、席が空くごとに書いた人数まで隊の後ろ（東）へ足す。席は shFoeRoom（画面の外・二十八m 外の味方を遠い順に退かせる。柵の切れ目ない列・本人の組・名のある将は残す）で作る：
//   元の呼び（上限 250 固定）は、携帯の上限が 150（REALCAP_Q）になってから一度も働いていなかった。上限は越えない・討たれた分は足さない。紙 docs/specs/k0102_oda2_deban.md
const SH_SANADA_TASU = [14, 4, 8];   // 足す天井（徒歩・撃ち手・騎馬）：書いた人数まで全部足すと、百七十秒の味方が 78→43 人に減った
function shSeki(rt, q, max) {
  if (!REALCAP_Q) return;
  const n = debanShort(q, q._banList).reduce((a, e) => a + e.n, 0);
  const k = Math.min(n, max - (q._shTasu || 0)); if (k <= 0) return;
  rt.flags._shFoeT = 0; shFoeRoom(rt, 0, REALCAP_Q - k - (rt.army.pendingSpawn || 0));
}
function shSanadaTasu(rt, g) {
  if (!isTouch || SH.flip) return;
  [g, g.missiles, g.cavalry].forEach((q, i) => { if (q?._banList) debanAto(rt, q, q._banList, { x: 1, z: 0 }, { now: i === 0, gap: 3 + i, times: 6, max: SH_SANADA_TASU[i], wrap: (add) => { shSeki(rt, q, SH_SANADA_TASU[i]); const k = shBlackArmy(add); q._shTasu = (q._shTasu || 0) + k; return k; }, done: (us) => {
    for (const u of us || []) {
      u.keep = true; u.shFoeKeep = true; u._hidMoved = true;
      if (u.type === 'gun') u.gunAmmo = 3;
      if (q.shPrev && u.shStage == null) { u.shStage = [!!u.invuln, !!u.noTarget]; u.invuln = true; u.noTarget = true; u.qIdle = true; }   // 下知の前は控えと同じ（討たれず狙われない）。下知で外れる（nfSend）
    }
  } }); });
}
// K281（11/15 クラウドわ）：夜明け前に真田の備を段丘から連吾川の向こうまで下ろし、柵の三十六m 先（本人の持ち場から約四十五m）に構えさせる（90秒に本人から60m 内の敵が1人だった）。
//   内藤の控え（nfStagger）と同じく、寄せ（nfSend）までは討たれず狙われず撃たない。物見の誘い出しはこの備の前で行う
const NF_SANADA_STAGE = { at: 8, x: SB.x0 + (K653_OLD ? 36 : 100) };   // K653②（kaito「敵が目の前にいるのに攻めて来ない」）：控えは柵の鉄砲の届く外（百m）に置き、下知で竹束を並べて寄せる   // 連吾川（x≈23）と沼の向こうの田の縁
function nfSanadaStage(rt) {
  const F = rt.flags, N = F.nf, g = F.waveGroups?.[0];
  if (N.sanadaDown || rt.t < NF_SANADA_STAGE.at || !g || g.nfAt != null) return;
  N.sanadaDown = true;
  const gz = g.def.z + 4.5, x = NF_SANADA_STAGE.x;
  [[g, 0, 0], [g.cavalry, 4, 10], [g.missiles, 8, -10]].forEach(([q, dx, dz]) => {
    if (!q) return;
    for (const u of q.units) if (u.alive && u.shStage == null) { u.shStage = [!!u.invuln, !!u.noTarget]; u.invuln = true; u.noTarget = true; u.qIdle = true; }
    q.shPrev ??= { holdFire: q.holdFire, aggro: q.aggro, stay: q.stay };
    q.holdFire = true; q.noFrontline = true; q.aggro = 4; q.stay = true;   // stay：目標の敵を呼ぶ共通の仕組み（goal_foe.js）に柵まで引き出させない
    q.order = 'move'; q.dest = { x: x + dx, z: gz + dz }; q.speed = Math.min(q.speed || 3, 3);
    q.onArrive = (r) => { r.order = 'hold'; r.anchor.x = x + dx; r.anchor.z = gz + dz; r.facing = -Math.PI / 2; };
  });
  shSanadaTasu(rt, g);
}
// K334（11/15 クラウドす）：山県が柵の南の端を回る時、南の帯の鉄砲衆（z425・470）を柵の端（z≒500）へ据え直し、
//   回り込む赤備えを横から撃ち止める。兵は足さない（今いる本物の兵を据え直すだけ）。fixed の組は move で歩かないので、
//   本人から五百m離れた夜明けのうちに持ち場ごと移す。向きは柵の端の外（東南）
function k334Flank(rt) {
  const F = rt.flags;
  // 据え場へは初めから置く（11/15 クラウドわ：一息に飛ばさない）。ここでは向きと撃つ構えだけ替える
  (F.lineGuns || []).filter((q) => q.anchor.z > 400).forEach((q) => {
    q.facing = Math.PI / 3; q.aggro = 64; q.fireArc = Math.PI * 150 / 180;
    // 11/18 クラウド：寄って来る間は撃たずに引き付ける（大久保の「引き付けたぞ……今じゃ」）。前は遠くから撃ち始め、
    //   十騎のうち六騎が道の途中で落ち、柵の端を回るのは三〜四騎だけで『隊』に見えなかった（K334 の寄り）。一斉射は k334Volley
    q.fire = false; q.holdFire = true;
  });
  F.k334HoldT = rt.t;
}
// 11/16 iMac n-nagashino K334：柵の端を回った赤備えが、据え直した徳川の鉄砲（四挺）の通常の玉では止まらず、
//   三騎とも柵の内（x12・z483）まで抜けていた（実機の動画）。柵の端の十八m に入ったら大久保の下知で一斉に撃ち、
//   騎馬を撃ち止める（乗り手は落ちて馬は倒れる・shFallenHorse）。一騎だけは落ちずに引き返す
function k334Volley(rt) {
  const F = rt.flags, cav = F.south?.cavalry;
  if (!cav || F.k334Shot || rt.over || F.ending) return;
  const endX = SB.x0 - 6, endZ = SB.z1 + 12;
  // 騎馬が柵の端へ来ないまま三十秒経ったら、引き付けをやめて常の撃ち合いに戻す（撃たずに立ち尽くさない）
  if (F.k334HoldT != null && !F.k334Free && rt.t - F.k334HoldT > 30) {
    F.k334Free = true;
    const line = F.lineGuns;
    if (line) for (let i = 0; i < line.length; i++) {
      const q = line[i];
      if (q.anchor.z > 400) { q.fire = true; q.holdFire = false; }
    }
  }
  let near = false;
  for (let i = 0; i < cav.units.length; i++) {
    const u = cav.units[i];
    if (u.alive && !u.fleeing && !u.gone && Math.hypot(u.pos.x - endX, u.pos.z - endZ) < 18) { near = true; break; }
  }
  if (!near) return;
  // 遅れて撃つ処理で使う物は、一度だけの斉射が決まってから作る。
  const end = { x: endX, z: endZ };
  F.k334Shot = rt.t;
  const guns = (F.lineGuns || []).filter((q) => q.anchor.z > 400);
  for (const q of guns) { q.fire = true; q.holdFire = false; }
  rt.say('大久保忠世', '今じゃ、放て！', 2.4);
  rt.after(5.5, () => { if (!rt.over && !F.ending) rt.say('鉄砲足軽', '弾を込める！　弓組、槍組、柵を守れ！', 3); });
  rt.after(0.6, () => {
    if (rt.over || F.ending) return;
    const src = guns.flatMap((q) => q.units.filter((u) => u.alive));
    const P = { x: end.x + 4, z: end.z - 4 };
    try { rt.army.play('volley', P, 1.6); } catch (e) { /* なし */ }
    for (const q of src) { try { rt.army.smoke(q.pos.x, rt.world.heightAt(q.pos.x, q.pos.z) + 1.5, q.pos.z, 1, 0); } catch (e) { /* なし */ } }
    try { rt.world.gunSmoke?.(end.x + 2, end.z - 6); } catch (e) { /* なし */ }
    const live = cav.units.filter((u) => u.alive && !u.gone);
    live.forEach((u, i) => {
      if (i === live.length - 1 && live.length > 1) { u.stagger = 1.2; cav.order = 'move'; cav.dest = { x: 78, z: SB.z1 + 30 }; cav.path = null; cav.onArrive = null; return; }
      rt.after(0.1 + i * 0.25, () => { if (u.alive) { u.invuln = false; rt.army.kill(u, src[i % (src.length || 1)] || null); } });
    });
    rt.after(2.4, () => { if (!rt.over && !F.ending) rt.say('組頭', '赤備えの騎馬が倒れた！　柵の端を守ったぞ！', 3); });
  });
}
// 11/20 K467（kaito「十人ほどしか来ない。真田・毛利（天王寺）の時のように一気に大勢で来る」・k365-cloud-15）：
//   長篠は布陣の表の太い塊（_fjR）が無く、共通の mass_charge.js が効かない。寄せの段の始めに、本人から百六十m 内で持ち場に立つだけの
//   武田の「遠くの備」「控えの備」を、本人に近い柵の口の外（nfSend の着いた後と同じ持ち場・柵の外で押し合う）へ一度に走らせる。
//   兵は足さない・強さは変えない・柵は越えさせない（shNoDeep）
function nfSurge(rt) {
  const me = rt.player?.u; if (!me || rt.over || rt.flags.ending || typeof window !== 'undefined' && (window.__k467off || /[?&]k467off/.test(location.search))) return 0;   // ?k467off：前後の写真の前
  const P = me.pos; let gz = SB.gates[0], bd = 1e9;
  for (const z of SB.gates) if (Math.abs(z - P.z) < bd) { bd = Math.abs(z - P.z); gz = z; }
  let k = 0;
  const gs = rt.army.groups.filter((g) => g.team === SH.tak && g.count >= 3 && !g.routed && !g._k467 && g.order === 'hold' && /遠くの備|控えの備/.test(g.name || ''))
    .map((g) => { const c = g.center(); return { g, d: Math.hypot(c.x - P.x, c.z - P.z) }; }).filter((q) => q.d < 160).sort((a, b) => a.d - b.d).slice(0, 6);
  for (const { g } of gs) {
    // 11/21 司令塔（act bot：寄せが一の柵の外 (x18) で止まり、二の柵の内 (x4) の本人は一度も斬り合わず討ち取り0）：
    //   初めの二組は一の柵の口を抜けて一と二の柵の間（口の内・本人の六〜九m 先）まで押し入る。三の柵は越えない（shNoDeep）＝柵の口で本人が槍を合わせる場
    const inMouth = k < 2;
    const z = inMouth ? gz + 4.5 + (k === 0 ? -1.5 : 1.5) : gz + 4.5 + ((k % 5) - 2) * 4; k++;
    const ax = inMouth ? SB.x0 - 3 : SB.x0 + 4;
    for (const u of g.units) if (u.shStage) { u.invuln = u.shStage[0]; u.noTarget = u.shStage[1]; u.shStage = null; u.aimOk = false; }
    g._k467 = true; g.shWaiting = false; g.stay = false; g._far = false; g.noRout = true; g.morale = 100; g.focus = null; g.shNoDeep = true;
    // 口の外の真ん前へ出てから、口を真っ直ぐ抜ける（斜めに柵へ当たらない）
    g.order = 'path'; g.pathIdx = 0; g.path = [[SB.x0 + 6, z], [ax + 1, z]]; g.dest = null; g.allOutRun = true; g.speed = 4; g.roadColumn = false;
    g.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: ax, z }; q.facing = -Math.PI / 2; q.aggro = inMouth ? 8 : 18; q.formation = inMouth ? 'loose' : 'line'; q.holdFire = true; };
  }
  if (gs.length) { rt.army.play?.('eshout', gs[0].g.center(), 1.2); enemyRush(Math.min(1, 0.6 + gs.length * 0.08)); }   // K467 寄せの始まりの音（cloud-28）
  return gs.length;
}
// K713 全戦（11/27 クラウドさ・織田編 設楽原）：柵の前で五秒より長く突っ立つ武田の兵が約23人（_k713_oda_probe.mjs・119秒〜205秒）。
//   ①nfSurge の寄せの道（path）で、二組が同じ口へ一度に入ろうとして詰まり、着いた事にならず八十秒より長く口の前に立った
//     → 六秒動かなければ口の外（一の柵の四m 先）の持ち場で着いた事にする。
//   ②柵の前の持ち場（hold）に立つ備は柵越しの敵に届かず突っ立つ → 武田編 d11 の fenceSurge と同じく、柵の際へ寄せては引く。
//   ③打って出る（attack）に替わっても柵越しで届かず止まる組も②へ戻す。
//   兵は足さず、強さも変えない。柵の内へは入れない。d11（SH.flip）は自分の fenceSurge を使う
function shFenceKeep(rt) {
  const F = rt.flags;
  if (SH.flip || F.pursuit || F.ending || (F._fkT || 0) > rt.t) return;
  F._fkT = rt.t + 0.5;
  const FX = SB.x0;
  for (const g of rt.army.groups) {
    if (g.team !== SH.tak || g.isPlayerSquad || g._kiba || g.routed || !g.count || g.shNoKeep) continue;   // shNoKeep：破れ目の名乗りの間の赤備え（shitaragahara/breach.js laneIn）
    if (g.order === 'path' && g._k467 && g.onArrive) {
      const c = g.center();
      if (c.x > FX + 30) { g._k713P = null; continue; }
      const o = g._k713P;
      if (!o || Math.hypot(c.x - o.x, c.z - o.z) > 1.5) { g._k713P = { x: c.x, z: c.z, t: rt.t }; continue; }
      if (rt.t - o.t < 4) continue;
      const f = g.onArrive; g.onArrive = null; f(g);
      g.anchor = { x: FX + 4, z: g.anchor?.z ?? c.z }; g.aggro = 18; g.formation = 'line'; g._k713P = null; g._k713Z = null;
      continue;
    }
    // ③柵の外で「打って出る」（attack）に替わっても、柵越しの敵へ届かず五秒動かない組は、柵の前の持ち場へ戻して②の寄せ引きに（stay で起こし直さない）
    if (g.order === 'attack' && !g.focus) {
      const c = g.center();
      if (c.x < FX + 1 || c.x > FX + 16) { g._k713Q = null; continue; }
      const o = g._k713Q;
      if (!o || Math.hypot(c.x - o.x, c.z - o.z) > 1) { g._k713Q = { x: c.x, z: c.z, t: rt.t }; continue; }
      if (rt.t - o.t < 5) continue;
      g.order = 'hold'; g.stay = true; g.anchor = { x: Math.min(FX + 10, Math.max(FX + 2.2, c.x)), z: c.z }; g.aggro = Math.max(g.aggro || 0, 12); g._k713Q = null; g._k713At = null; g._k713Z = null;
    }
    if (g.order !== 'hold' || !g.anchor) continue;
    const ax = g.anchor.x;
    if (ax < FX + 1 || ax > FX + 16) continue;
    if (g._k713At == null) { g._k713At = rt.t + 1 + Math.random() * 2; g._k713In = false; continue; }
    if (rt.t < g._k713At) continue;
    g._k713In = !g._k713In;
    // 口の前に三つ四つの組が重なって押し合い、後ろの兵が動けなかった＝寄せ引きの度に z も三m ほど振る（口の筋から十四m までに収める）
    const z0 = g._k713Z ?? (g._k713Z = g.anchor.z);
    g.anchor = { x: g._k713In ? FX + 2.2 : FX + 8 + Math.random() * 2, z: z0 + (Math.random() - 0.5) * 6 };
    g._k713At = rt.t + 3 + Math.random() * 1.5;
    for (const u of g.units) if (u.alive && !u.fleeing) { u.settled = false; u._nearPin = null; u.aiT = Math.min(u.aiT ?? 0, 0.1 + Math.random() * 0.4); }
  }
}
// K653④：竹束の寄せ。並べて押す足（毎秒一・八m）と、柵の何m 先で鬨を上げて駆けるか
const SH_TABA_N = 12, SH_TABA_LINE = 40, SH_TABA_SPEED = 1.8;
// K732③（kaito 11/27「敵が一人ずつのしのし歩いて来る。狙われる中で歩く訳がない。高い竹束を押し立て、その陰で塊になって走り寄る」）：
//   竹束を今より高く広く（背丈を越す二m 余り・肩幅の倍）。弾の当たり（projectile_cover.js）も同じ大きさで受ける
const SH_TABA_SCALE = [1.3, 1.3, 1.15];
function shTallTaba(q) {
  for (const u of q?.units || []) if (u.tatake && !u.tatake.userData.shTall) { u.tatake.scale.set(...SH_TABA_SCALE); u.tatake.userData.shTall = true; }
}
//   寄せは横に長い一列でなく、竹束の幅に詰めた四段ほどの塊にし（竹束の者が前の段）、三秒走っては二秒束の陰に屈んで止まる、を繰り返す
//   （走りの間は毎秒四・二m、止まる間は竹束の者が屈んで束を据える。平らに均すと前の一・八m より少し早く柵の四十m 先へ着く）。騎馬と続く手も同じ拍子で束の後ろに付く
const SH_DASH_RUN = 3, SH_DASH_STOP = 2, SH_DASH_SPEED = 4.2;
function shTabaDash(rt, g) {
  if (g.shDashDone) return;
  // 連吾川の岸（四十m の線の三十m 手前）からは走り止まりをやめ、元の押す足（毎秒一・八m）で四十m の線へ寄せる
  //   （岸で止まりを挟むと塊が岸に沿って横へ広がり、十五秒ほど進まなくなった・描かずの数え 11/28）
  let fx = 1e9; for (const u of g.units) if (u.alive && !u.fleeing && !u.gone && !u.mounted && u.pos.x < fx) fx = u.pos.x;
  if (fx < SB.x0 + SH_TABA_LINE + 32) {
    g.shDashDone = true;
    for (const q of [g, g.cavalry, ...(g.k467 || [])]) {
      if (!q || !q.shTaba || q.shGallop) continue;
      q.speed = SH_TABA_SPEED;
      for (const u of q.units) if (u.tatake) u._crouch = false;
    }
    return;
  }
  const ph = (rt.t - g.nfAt + (g.shDashOff || 0)) % (SH_DASH_RUN + SH_DASH_STOP), run = ph < SH_DASH_RUN;
  if (g.shDashRun === run) return;
  g.shDashRun = run;
  for (const q of [g, g.cavalry, ...(g.k467 || [])]) {
    if (!q || !q.shTaba || q.shGallop) continue;   // 駆け出した騎馬（shGallop）の足は戻さない
    q.speed = run ? (q === g.cavalry ? SH_DASH_SPEED * 0.95 : SH_DASH_SPEED) : 0.05;
    for (const u of q.units) if (u.alive && !u.mounted && u.tatake) u._crouch = !run;   // 屈むのは竹束を据える者だけ（ほかは束の陰で立ち止まる。共通の群れ描きから外さない）
  }
}
// K732⑤：竹束の陰に控えた騎馬を放つ（鬨の刻・一度だけ）
function shCavLoose(rt, cav) {
  const H = cav?.shHide;
  if (!H || cav.routed) return;
  cav.shHide = null;
  // 束の塊の後ろから横へ抜けて（塊の幅の半ばより八m 外）、柵の口へ駆け込む。真後ろのまま駆けると塊に追い付いて重なる（描かずの数え 11/28）
  let zs = 0, n = 0, z0 = 1e9, z1 = -1e9;
  const foot = rt.flags.waveGroups?.find((w) => w?.cavalry === cav);
  for (const u of foot?.units || []) if (u.alive && !u.fleeing && !u.gone) { zs += u.pos.z; n++; z0 = Math.min(z0, u.pos.z); z1 = Math.max(z1, u.pos.z); }
  const side = n ? Math.max(z1 - zs / n, 6) + 8 : 14, cx = cav.center().x;
  cav.order = 'path'; cav.path = [[Math.min(cx - 10, SB.x0 + 34), (n ? zs / n : H.gz) + side], [SB.x0 + 9, H.gz + 8]]; cav.pathIdx = 0; cav.dest = null; cav.onArrive = H.arrive;
  cav.shGallop = true; cav.speed = 8.5; cav.aggro = 8; cav.formation = 'column'; cav.colW = 3;
  for (const u of cav.units) if (u.alive && u.mounted) u.charging = true;
  rt.after(9, () => { for (const u of cav.units) u.charging = false; });
  const c = cav.center();
  try { rt.army.play('hooves', { x: c.x, y: 0, z: c.z }, 1.5); rt.army.play('eshout', { x: c.x, y: 0, z: c.z }, 1.1); } catch (e) { /* なし */ }
}
function shTabaCharge(rt) {
  const F = rt.flags;
  for (const g of [...(F.waveGroups || []), F.south]) {
    if (!g || !g.shTaba || g.shCharged || g.nfAt == null) continue;
    shTabaDash(rt, g);
    // 竹束の列が柵の四十m 先に着いたか、寄せて五十秒（押し合いで遅れても突撃は必ず来る）
    // K691：竹束の列の先頭が四十m の線に着いた時も突く（列の真ん中を待つと、先頭が鉄砲の届く内で歩みのまま撃ち減らされ、真田が柵へ着く前に崩れた）。
    //   真田（大宮前）は寄せて三十五秒で必ず突く
    const lineX = SB.x0 + SH_TABA_LINE + 4;
    if (!(g.pathIdx >= 1 || rt.t - g.nfAt > (g === F.waveGroups?.[0] ? 35 : 50) || g.units.some((u) => u.alive && !u.fleeing && !u.gone && !u.mounted && u.pos.x < lineX))) continue;
    g.shCharged = true;
    shCavLoose(rt, g.cavalry);
    // 12/12 22 UTC クラウド 設楽原の持ち主（天王寺の関所 斬0）：鬨の後も、組の中の鉄砲の者が立ち止まって撃つ間は共通の「列の後ろを待つ」（army_groups.js）で
    //   隊が四十m の線に十五秒止まっていた。突撃は後ろを待たない（列の伸びを三十m まで許す・共通の tailTol）。?k1212tt=0 で前
    const TT = !(typeof location !== 'undefined' && /[?&]k1212tt=0/.test(location.search));
    for (const q of [g, g.cavalry, ...(g.k467 || [])]) if (q && q.shTaba && !q.shGallop) { if (TT) q.tailTol = Math.max(q.tailTol || 0, 30); q.speed = q === g.cavalry ? Math.max(q.speed || 0, 6.5) : 4.6; q.morale = Math.max(q.morale || 0, 95); for (const u of q.units) if (u.tatake) u._crouch = false; }
    try { sfx('toki', 1); sfx('taiko', 1); } catch (e) { /* 音が無くても進む */ }
  }
}
// 真田の本隊の寄せの下知（一度だけ）。K691 で試しの寄せと同じ刻に出す
function nfSanadaGo(rt) {
  const F = rt.flags, g = F.waveGroups?.[0];
  if (!g || g.nfAt != null) return;
  nfSend(rt, g, SB.gates[0]);
  // 川向こうの本備も同じ下知で寄せる。柵の外に留まり、崩れでは同じ兵が退く。
  F.mainHost?.advance?.(24, 16, { charge: true });
  F.jinkeiBound.shitara_sanada?.advance(40, 18); F.jinkeiBound.shitara_sanada_masateru?.advance(40, 18);
  for (const fc of F.far) if (!fc.v && Math.abs(fc.z - MOUTHS[0].z) < 50) { fc.v = 1; fc.m.advance(70, 16, { charge: true }); }
  sfx('taiko', 1);
}
const K0101KIDO = !/[?&]k0101kido=0(&|$)/.test(globalThis.location?.search || '');
// K693：大宮前の一の柵の口の木戸を開ける（倒す）。真田が押し入る時は声と音つき、それ以外（段が進んだ時）は黙って
function shKidoOpen(rt, loud) {
  const F = rt.flags;
  if (!F.shKido || F.shKidoOpen) return;
  F.shKidoOpen = rt.t;
  for (const s of F.shKido) {
    // 1/01 クラウド設楽原（K1497・段ごとの本人の討ち）：開けた木戸は共通の「柵を立て直す」（battle.js updateFences・名に「柵」の味方の柵）の相手にしない。
    //   自動の遊び手が外側（x13.3）でこれを押して口を閉じ直し、(13,-283) で百秒余り破れ目へ行けなかった（遊ぶ人にも同じ札が出る）。
    //   真田が先に壊していた時も同じなので、倒れているかを見る前に名を替える。?k0101kido=0 で前
    if (K0101KIDO) s.name = '開けた木戸';
    if (!s.alive) continue;
    s.hp = 0; s.alive = false; const mx = (s.seg[0] + s.seg[2]) / 2, mz = (s.seg[1] + s.seg[3]) / 2; s.hitFrom = { x: mx + 4, z: mz };
    try { rt.army.structFall(s); } catch (e) { /* 倒す形が無くても進む */ }
    try { rt.army.hooks?.onStructDestroyed?.(s); } catch (e) { /* なし */ }
  }
  if (!loud) return;
  try { sfx('gateBreakWood', 1); } catch (e) { /* なし */ }
  rt.say('組頭', '大宮前の木戸が破られた！　槍で真田勢を止めよ！', 3);
}
// 柳田前へ内藤隊を寄せる（段2の後半か段3の頭）。土屋の破れ目への寄せ（第四波）は、内藤が柳田前の柵に取り付いてから出す（段3）
function nfSendNaito(rt) {
  const F = rt.flags, N = F.nf;
  shWaveRefill(rt, F.waveGroups[1]);   // 11/28 21:10 クラウド設楽原：待つ間に携帯の間引きで削られた内藤隊を、下知の刻に元の数へ戻す
  nfSend(rt, F.waveGroups[1], SB.gates[1]); nfGuns(rt, MOUTHS[1].z);
  F.jinkeiBound.shitara_naito?.advance(52, 24);
  sfx('taiko', 1); N.naitoSent = true; N.naitoSentT = rt.t;
}
function nfSend(rt, g, gateZ) {
  const gz = gateZ + 4.5;
  // 控えで付けた「討たれず狙われない」を元へ戻す（nfStagger）
  for (const q of [g, g.cavalry, g.missiles]) for (const u of q.units) if (u.shStage) { u.invuln = u.shStage[0]; u.noTarget = u.shStage[1]; u.shStage = null; u.aimOk = false; }
  // noFrontline は残す：寄せの後も共通の加勢（army_relief.js）に attack で別の所へ引き抜かせない（11/14 K119 クラウドわ）
  for (const q of [g, g.cavalry, g.missiles]) { q.shWaiting = false; if (q.shPrev) { q.holdFire = q.shPrev.holdFire; q.aggro = q.shPrev.aggro; q.stay = q.shPrev.stay; q.shPrev = null; } }
  g.noRout = true; g.morale = 100; g.focus = null;
  // 11/20 K467 クラウド17（司令塔）：始めの朝霧は残し、武田の寄せが始まると三十秒で晴らす（柵から百二十m ほどが見える。霧の作りは world_update.js）
  if (rt.world && rt.world.mistClearAt == null) { rt.world.mistClearAt = rt.world.time; rt.world.mistClearSec = 30; }
  g.order = 'path'; g.pathIdx = 0; g.formation = 'line'; g.roadColumn = false; g.speed = 4;
  g.path = [[SB.x0 + 5, gz]]; g.dest = null;
  // K653④（kaito「大勢で竹束を本当に並べて攻めて来て、しっかり突撃する」）：前の列の竹束を横一列に並べて柵の四十m 先までゆっくり押し、
  //   そこで鬨を上げて一息に柵へ駆ける（shTabaCharge）。騎馬と続く手も同じ刻に突く
  if (!K653_OLD) { g.path = [[SB.x0 + SH_TABA_LINE, gz], [SB.x0 + 5, gz]]; g.speed = SH_TABA_SPEED; g.shTaba = true; }
  // K732③：竹束の幅に詰めた塊で寄せる（竹束の者が前の段）。高い竹束に替える
  if (!K653_OLD) { const nb = g.units.filter((u) => u.tatake).length; if (nb >= 4) { g.width = nb; g.spacing = 1.4; } g.shDashOff = (gateZ * 0.37) % 2; shTallTaba(g); }
  // 着いた後は柵の外で押し合う。共通の「見える敵へかかれ」（all_out.js）に attack へ替えられると、一の柵の口を抜けた侍が
  //   二の柵の手前 (9,15) で柵の奥の敵へ寄せたまま止まり、柳田前の段が九分続いた（11/11 クラウドか）。holdFire は all_out・ai.js の外す印
  g.onArrive = (q) => { q.order = 'hold'; q.anchor.x = SB.x0 + 4; q.anchor.z = gz; q.facing = -Math.PI / 2; q.aggro = 18; q.formation = 'line'; q.holdFire = true; };
  const cav = g.cavalry;
  cav.noRout = true; cav.order = 'path'; cav.pathIdx = 0; cav.formation = 'column'; cav.colW = 2; cav.speed = 4;
  cav.path = [[78, gz + 10], [SB.x0 + 9, gz + 8]]; cav.dest = null;
  if (!K653_OLD) { cav.path = [[SB.x0 + SH_TABA_LINE + 22, gz + 10], [SB.x0 + 9, gz + 8]]; cav.speed = SH_TABA_SPEED; cav.shTaba = true; }   // K653④：騎馬は竹束の列の後ろに付いて寄せ、鬨で駆ける   // K653④：騎馬は竹束の列の後ろに付いて寄せ、鬨で駆ける
  // K334（11/15）：山県の赤備えは柵の南の端（z1）を回り込み、連合軍の背へ出ようとする。回る道の途中で徳川の鉄砲に撃ち止められる
  if (gateZ === SB.gates[2]) cav.path = [[78, gz + 10], [SB.x0 + 40, SB.z1 + 24], [SB.x0 - 6, SB.z1 + 12], [SB.x0 + 9, gz + 8]];
  cav.onArrive = (q) => { q.order = 'hold'; q.anchor.x = SB.x0 + 8; q.anchor.z = gz + 6; q.aggro = 18; };
  // K732⑤（11/27 kaito「竹束の後ろに騎馬を隠し、遠くから騎馬隊が一気に駆けて来る」）：真田・内藤の騎馬は竹束の塊の真後ろ（同じ z・二騎の縦隊）
  //   の柵から七十m に控えて柵の内から見えず、鬨（shTabaCharge）の刻に駆け足（毎秒八・五m）で一気に柵の口へ駆け込む。
  //   前の回に試した「束のすぐ後ろ」は徒歩の塊と重なったので、徒歩の四十m の線より三十m 後ろで止める。山県（南の回り込み）は元のまま
  if (!K653_OLD && gateZ !== SB.gates[2]) {
    const arrive = cav.onArrive;
    cav.path = [[SB.x0 + SH_TABA_LINE + 30, gz]]; cav.colW = 2;
    cav.onArrive = (q) => { q.order = 'hold'; q.anchor.x = SB.x0 + SH_TABA_LINE + 30; q.anchor.z = gz; q.facing = -Math.PI / 2; q.aggro = 4; };
    cav.shHide = { arrive, gz };
  }
  const m = g.missiles;
  m.holdFire = false; m.order = 'move'; m.dest = { x: SB.x0 + 30, z: gz - 12 };
  m.onArrive = (q) => { q.order = 'hold'; q.facing = -Math.PI / 2; q.holdFire = false; q.fire = true; };
  g.nfAt = rt.t; g.nfN0 = nfReady(g) + nfReady(cav);
  // 11/20 クラウド17（kaito_now ③・K467「十人ほどしか来ない。天王寺の真田・毛利の時のように一気に大勢で来る」）：寄せの下知の時、
  //   同じ家の続く手（侍2・足軽20 の組を二つまで）を集結の場から一緒に柵の口へ寄せる（本物の兵の上限の空きの分だけ。一人の強さは変えない）。
  //   布陣の表の武田の塊は本人から遠い間は立たず取っておかれているので、ここで出す。柵の外で押し合い、寄る敵と戦う
  {
    let live = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) live++;
    const cap = rt.def.realCap ?? 250, c0 = g.anchor || g.center(), flag = g.def?.flag || g.def?.fac || 'takeda';
    const zokuQueue = !(typeof window !== 'undefined' && window.__apx?.nozokuqueue);
    // 12/13 クラウド inspiring（kaito 12/13「長篠 敵がいない 目の前に」「もしもに限らず長篠 敵が消えた」・携帯の見なしの描かずの旅の bot）：
    //   携帯は上限 250 のうち味方が 180〜200（柵の本物）で、寄せの下知の時に空きが無く、続く手（二十二人×二）が一度も立たなかった
    //   （④柳田前 227秒：本人の百m 内の敵 11人。パソコンは 60〜130人）。甘利の退き残り（下の 12/05 の直し）と同じ外し方で、本人と寄せの口の両方から
    //   八十m より先の名無しの兵（逃げる者から・柵の守り keepReal は外さない）を続く手の分だけ外して空ける。上限と一人の強さは変えない。?k1213zk=0 で前
    if (isTouch && live + 44 > cap + 20 && !(typeof location !== 'undefined' && /[?&]k1213zk=0\b/.test(location.search)) && rt.player?.u) {
      const P = shMe(rt).pos, far = [], at = { x: SB.x0 + 14, z: gz };
      for (const u of rt.army.units) { if (u.alive && !u.gone && shVis(rt, u.pos)) continue; if (!u.alive || u.gone || u.isPlayer || u.name || u.isSub || u.type === 'busho' || u.isStruct || u.civ || u.keepReal || u.group?.isPlayerSquad || u.group === g || u.group === g.cavalry || u.group === g.missiles) continue; const d = Math.min(Math.hypot(u.pos.x - P.x, u.pos.z - P.z), Math.hypot(u.pos.x - at.x, u.pos.z - at.z)); if (d > 80 || u.fleeing && d > 60) far.push([d + (u.fleeing ? 1000 : 0), u]); }
      far.sort((x, y) => y[0] - x[0]);
      for (const [, u] of far.slice(0, live + 44 - (cap + 20))) { try { rt.army.despawn(u); live--; } catch (e) { /* 外せなければ次へ */ } }
    }
    const zokuUnits = (q) => { for (const u of q.units) if (u.type === 'gun') { u.gunAmmo = 3; if (!K743_OLD) u.keep = true; } if (!K653_OLD) shTallTaba(q); };   // K743：間引きで撃ち手から削らない
    for (let k = 0; k < 2 && live + 22 <= cap + 20; k++, live += 22) {
      const z = gz + (k ? 7 : -7), x = SB.x0 + 14 + 6 * k;
      const h = enemyGroup(rt, { faction: g.faction || 'takeda', name: (g.def?.name || '武田') + 'の続く手', fixed: true, noGuard: true, anchor: { x: c0.x + 8 + 6 * k, z: c0.z + (k ? 8 : -8) },
        facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 14, seekRange: 18, width: 12, morale: 90, noFrontline: true, order: 'path', speed: 4, formation: 'line',
        // 12/09 F19（1.11 重さ・d11 の開戦 3.1秒：続く手 二組 四十四人を一コマで作り D.update 34〜41ms＋addUnit 33ms）：一コマ二人ずつ組み、揃った時に兵ごとの支度
        //   （鉄砲の弾・竹束の背の高さ）を足す。数・並び・強さ・道は同じ。?autoplay=x_nozokuqueue で前の通り
        ...(zokuQueue ? { queue: 'rest', onFull: (q) => zokuUnits(q) } : {}) },
        [{ type: 'samurai', n: 2, o: { flag } }, { type: 'ashigaru', n: 6, o: { flag, tatake: true } }, { type: 'gun', n: 3, o: { flag } }, { type: 'ashigaru', n: 11, o: { flag } }]);
      // K544 11/21 クラウド（設楽原の持ち主）：kaito「武田は馬防柵を知っているので竹束を持って寄せ、鉄砲でも撃ち返してくる。今はそこにいるだけで怖くない」。
      //   続く手の前の六人は竹束を抱えて寄せ（弾を四分の一に受ける・共通の u.tatake）、三挺は柵の内へ撃ち返す（弾は三発まで。人数は二十二のまま）
      h.fire = true; h.holdFire = false;
      h.path = K653_OLD ? [[x, z]] : [[SB.x0 + SH_TABA_LINE + 6 + 6 * k, z], [x, z]]; h.pathIdx = 0; h.dest = null;
      if (!K653_OLD) { h.speed = SH_TABA_SPEED; h.shTaba = true; h.width = 6; }   // K732③：続く手も竹束六本の幅の塊で
      if (!zokuQueue) zokuUnits(h);
      h.onArrive = (q) => { q.order = 'hold'; q.anchor = { x: x - 4, z }; q.facing = -Math.PI / 2; q.aggro = 18; q.formation = 'line'; };
      (g.k467 = g.k467 || []).push(h);
    }
  }
}
// 寄せの崩れ：残りが四割以下か、柵に取り付いて四十秒。将は柵の内の鉄砲に倒れる（史実の討死）。
function nfBroken(rt, g) {
  if (g.nfAt == null) return false;
  const n = nfReady(g) + nfReady(g.cavalry);
  // 後列が坂や柵で遅れても、先頭が虎口へ着けば受け合いの刻を数える。
  const gz = g.def.z + 4.5;
  if (g.nfArrive == null) for (let i = 0; i < 2 && g.nfArrive == null; i++) {
    const q = i ? g.cavalry : g;
    for (const u of q.units) if (
      u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget &&
      Math.hypot(u.pos.x - (SB.x0 + 5), u.pos.z - gz) < 14) { g.nfArrive = rt.t; break; }
  }
  const at = g.nfArrive;
  // 行軍が長引いても、柵へ来ていない将を時切れだけで討死にしない。
  // 本物の兵だけ（K285）では寄せが柵の前の鉄砲に止められ虎口へ着かず、柳田前の段が五百秒続いた（act bot 11/13）。寄せから四分で、柵の前で撃ち崩れた事にする（MB係四）
  // 11/16 クラウドえ：本人が柵の近くで斬り合っている間は、着いて30秒・寄せから110秒を数えない（足して最大60秒）。自分が斬らずに勝つのを減らす
  const P = rt.player?.u, dtp = g.nfLastT != null ? Math.max(0, Math.min(1, rt.t - g.nfLastT)) : 0;
  g.nfLastT = rt.t;
  if (P?.alive && (g.nfPause || 0) < 60 && (P.atk?.target || P.swing?.target) && Math.hypot(P.pos.x - (SB.x0 + 5), P.pos.z - gz) < 35) g.nfPause = (g.nfPause || 0) + dtp;
  const pz = g.nfPause || 0;
  return n <= Math.ceil(g.nfN0 * 0.4) || at != null && rt.t - Math.max(at, g.nfAt) - pz > 30 || rt.t - g.nfAt - pz > 110;   // 11/15 クラウドさ：着いて40→30・寄せから240→110（act bot 879秒の戦を4〜7分へ）
}
function nfRout(rt, g, dead) {
  // K558 11/21 クラウド（設楽原の持ち主）：kaito「騎馬が少し撃たれただけで退くのが早すぎる。もっと目の前まで来て、それを見たい」。
  //   寄せが崩れた時、柵から離れて残る騎馬（三騎以上）は、退く前に一度柵の口まで駆け寄せ、着くか十二秒で退く（崩れの刻・任務の段は変えない）
  const cav = g.cavalry;
  if (cav && !cav.routed && readyCount(cav) >= 3 && cav.center().x > SB.x0 + 14 && !cav.lastCharge) {
    cav.lastCharge = true;
    const gz = (g.def?.z ?? cav.center().z) + 4.5;
    cav.onArrive = null; cav.focus = null; cav.noRout = true; cav.order = 'move'; cav.path = null;
    cav.dest = { x: SB.x0 + 7, z: gz }; cav.speed = Math.max(cav.speed || 5, 8.5); cav.formation = 'line'; cav.aggro = 14;
    for (const u of cav.units) if (u.alive && u.mounted) u.charging = true;
    try { const c = cav.center(); rt.army.play('hooves', { x: c.x, y: 0, z: c.z }, 1.4); } catch (e) { /* 音が無くても進む */ }
    const fin = () => {
      if (cav.routed) return;
      for (const u of cav.units) u.charging = false;
      cav.onArrive = null; cav.focus = null; cav.fire = false; cav.holdFire = true;
      cav.noRout = false; cav.morale = 0; cav.routed = true; cav.order = 'retreat'; cav.dest = { x: 520, z: cav.center().z }; cav.fleeDir = { x: 1, z: 0 };
      for (const u of cav.units) if (u.alive) u.fleeing = true;
    };
    cav.onArrive = fin; rt.after(12, fin);
  }
  for (const q of [g, cav && cav.lastCharge && !cav.routed ? null : cav, g.missiles]) {
    if (!q) continue;
    // 寄せの到着処理を残すと、退き口で柵際へ戻ったり射撃を再開したりする。
    q.onArrive = null; q.path = null; q.focus = null; q.fire = false; q.holdFire = true;
    q.noRout = false; q.morale = 0; q.routed = true; q.order = 'retreat'; q.dest = { x: 520, z: q.center().z }; q.fleeDir = { x: 1, z: 0 };
    for (const u of q.units) if (u.alive) {
      if (dead && u.type === 'busho' && !u.invuln) rt.army.kill(u, null);
      else u.fleeing = true;
    }
  }
  const h = rt.flags.jinkeiBound[g.def?.hq];
  if (h) h.retreat(180, 60);
  for (const fc of rt.flags.far) if (g.def && Math.abs(fc.z - g.def.z) < 50 && fc.v !== 2) { fc.v = 2; fc.m.retreat(180, 60); }
}
// 柵の守り手：鉄砲は構えたら撃つ（九4）。弾は尽きない（信長公記の千挺ばかり・玉薬の俵）。
function nfGuns(rt, z) {
  for (const q of rt.flags.guns) {
    // 番の斉射が始まった後は、口ごとの射撃・装填を鉄砲壁に任せる。
    // 別の口への寄せで、交戦中の組を止めたり全組を同時に撃たせたりしない。
    q._fieldWait = false; q.order = 'hold'; q.focus = null;
    if (rt.flags.shWall?.on) continue;
    const south = rt.flags.south;
    const on = Math.abs(q.anchor.z - z) < 40 ||
      !!south?.nfAt && !south.routed && Math.abs(q.anchor.z - MOUTHS[2].z) < 40;
    q.fire = on; q.holdFire = !on;
  }
}
// 11/18 クラウド（設楽原の持ち主・act bot 四回）：本人の討ち取りが大宮前で2〜7人、破れ目〜柳田前〜底撃の三百〜四百秒で0〜1人だけ
//   （「斬り合う相手が少なくて退屈」・味方の討ち取り87〜92）。本人の四十五m内の味方の組（本人の組を除く）の刃と玉を四割五分にし、
//   本人の前に斬り合う相手を残す（三木の出城と同じ形）。兵の数・敵の強さ・段の決まりは変えない。段2・3（破れ目〜柳田前）の間だけ、外へ出た組は元へ戻す
function shAllyEdge(rt, dt, on) {
  const F = rt.flags, E = F._shEdge || (F._shEdge = { t: 0, m: new Map() });
  if ((E.t -= dt) > 0) return;
  E.t = 1;
  const p = shMe(rt).pos;
  for (const g of rt.army.groups) {
    if (g.team !== SH.oda || g.isPlayerSquad || g.civ) continue;
    let near = false;
    if (on && g.count) { const c = g.center(); near = Math.hypot(c.x - p.x, c.z - p.z) < 45; }
    if (near && !E.m.has(g)) { E.m.set(g, 1); g.dmgMult = (g.dmgMult ?? 1) * 0.45; }
    else if (!near && E.m.has(g)) { g.dmgMult = (g.dmgMult ?? 0.45) / 0.45; E.m.delete(g); }
  }
}
// 11/19 07:35 クラウド持ち主：崩れの後（段4〜）に本人が殿へ向かう道で、退く甘利隊・名無しの崩れ兵に背から囲まれ十五秒で倒れる回が残った
//   （act bot 0725：殿近464秒→506〜521秒に名無しの侍四人の「囲退」で八十九→0）。崩れて退く兵は戦う気が無く、取って返すのは馬場の殿だけ（信長公記・甲陽軍鑑）。
//   段4から、馬場隊と取って返した備（rearBack）を除く武田の隊の本人への刃を五割に（g.dmgMultPlayer）。兵の数・味方への刃は変えない
function shRoutBlunt(rt, dt) {
  const F = rt.flags, N = F.nf;
  if (!N || N.step < 4 || (F._shBluntT = (F._shBluntT || 0) - dt) > 0) return;
  F._shBluntT = 1;
  const keep = new Set([F.rear, ...(F.rearBack || [])].filter(Boolean));
  for (const g of rt.army.groups) {
    if (g.team === SH.oda || g.civ) continue;
    // 12/19 11 UTC クラウド 設楽原の持ち主：act bot --mobile 1124 が殿の段で馬場の討死の後、馬場隊・原昌胤の備の鉄砲に十〜十四m から背へ三発（39・36・31）受けて倒れた（728秒）。
    //   刃の倍（dmgMultPlayer 0.45／0.5）は効いているが弾の一発が重い。崩れた後の武田の弾は狙いの定まらない撃ち捨て＝本人に当たる弾だけ六割（g.gunMultPlayer・army_ranged.js）。兵への弾・刃は変えない
    // 12/19 21:30 UTC 同じ持ち主（act bot --mobile 2110 の 725秒 倒れ：殿の段の初め 681〜686秒に馬場隊の鉄砲に五〜十一m から三発、甘利隊の鉄砲と合わせ鉄砲 168）：
    //   崩れた後の撃ち捨ての弾は本人へ四割五分に（兵への弾・刃は変えない）。?k1219sg2=0 で前（六割）
    if (K1219SG && g.gunMultPlayer == null) g.gunMultPlayer = K1219SG2 ? 0.45 : 0.6;
    // 12/25 05:30 UTC 同じ持ち主（act bot --mobile 0510 の 716秒 倒れ：殿の段で馬場隊の鉄砲に十三〜十五m から一発39が三つ）：
    //   gunMultPlayer は弾の重さ k に入るだけで、一発三割五分（39）の止めに隠れて効かなかった（player_hurt.js takeBullet）。
    //   崩れた後の撃ち捨ての弾は、その止めにも同じ倍を掛ける（g.gunCapPlayer・一発17まで）。兵への弾・刃は変えない。?k1225gc=0 で前
    if (K1219SG && K1225GC && g.gunCapPlayer == null) g.gunCapPlayer = g.gunMultPlayer;
    // 11/19 07:58：殿（馬場隊・取って返した備）は七割。act bot 0749 三本中二本が殿の段で馬場隊の足軽・侍に囲まれ倒れた（564・592秒）。殿は追手の全部と戦った（信長公記）＝本人一人に刃が集まり過ぎない
    if (keep.has(g)) { if (g._shBlunt !== 'rear') { g._shBlunt0 = g._shBlunt ? g._shBlunt0 : g.dmgMultPlayer; g.dmgMultPlayer = (g._shBlunt0 ?? g.dmgMult ?? 1) * 0.45; g._shBlunt = 'rear'; } continue; }   // 11/29 01:05 クラウド設楽原：0.7 では殿の段の初め（nfBaba の前）に馬場隊の鉄砲の一発39と囲みで act bot --mobile 0038・0057 が倒れた→0.45
    if (g._shBlunt !== true) { if (!g._shBlunt) g._shBlunt0 = g.dmgMultPlayer; g.dmgMultPlayer = (g._shBlunt0 ?? g.dmgMult ?? 1) * 0.5; g._shBlunt = true; }
  }
}
// 11/18 クラウド k365-cloud-32（騎馬突撃の迫力・Total War の物差し）：武田の騎馬衆は川を越えた所（一つ目の折れ）から柵まで
//   早足（毎秒4）の縦隊のまま寄せ、240秒で駆けた（毎秒4より速い）騎馬が同時に二騎まで・突撃の駆け出し3回だった。
//   一つ目の折れを過ぎたら駆け足（毎秒8.5）で柵へ駆け込み、蹄の轟きと鬨の声を立てる（柵の前の鉄砲に撃ち止められる形は元のまま）
function shGallop(rt) {
  const F = rt.flags;
  if (F._galAt > rt.t) return;
  F._galAt = rt.t + 0.5;
  for (const g of [F.south, ...(F.waveGroups || [])]) {
    const cav = g?.cavalry;
    if (!cav || cav.shGallop || cav.shHide || cav.routed || cav.order !== 'path' || !(cav.pathIdx >= 1) || !readyCount(cav)) continue;   // K732⑤：竹束の陰に控える間は駆けない
    cav.shGallop = true; cav.speed = 8.5;
    const c = cav.center();
    try { rt.army.play('hooves', { x: c.x, y: 0, z: c.z }, 1.4); rt.army.play('eshout', { x: c.x, y: 0, z: c.z }, 1.1); } catch (e) { /* なし */ }
  }
}
// 11/20 k365-cloud-26（濃さ一段）：始めの二つの任務（物見・大宮前の真田隊）は act bot で142秒に本人の討ち取り2だった。
//   柵の隙を潜って内へ入った武田・真田の小勢（侍1・足軽5）を本人の七〜十三歩の柵の内へ三度。九十秒で本人を狙わぬ者は消す（信貴山・箕作の型）
const SH_K26 = [40, 80, 120];
// 12/25 12:00 UTC クラウド 設楽原の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が消える」・紙15「目の前に敵が急に湧く」）：
//   柵を潜った小勢は本人の七〜十三歩に画面の中でも湧かせ、九十秒で本人を狙わぬ者を画面の中でも消していた。
//   湧く所は画面に映らない所（カメラの後ろ・脇）だけにし（無ければ次の一秒で試し直す・三十秒まで）、消すのも画面の外の者だけにする。?k1225k26=0 で前
// 同じ日：上限に当たった時の名無しの兵の外し（本人から八十〜百m 先・退き口から百m 先・新手の四十m 先）も、画面の内の兵は外さない（霧の奥か画面の外の兵だけ）。?k1225vis=0 で前
const K1225K26 = !/[?&]k1225k26=0\b/.test(globalThis.location?.search || '');
function shK26Waves(rt, mi) {
  const F = rt.flags, me = rt.player.u;
  if (SH.flip) return;   // K661：元の織田の本人へ寄せる小勢（d11 の本人は武田の側）
  if (mi > 1 || F.ending || rt.over || !me.alive) return;
  if ((F.shK26T || 0) > rt.t) return;
  F.shK26T = rt.t + 1;
  for (const g of rt.army.groups) {
    if (!g.shK26 || !g.units?.length) continue;
    for (const u of g.units.slice()) {
      if (!u.alive || u.gone || u.dying) continue;
      const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (d < 15 && u.target !== me && !u.atk) { u.target = me; u.aiT = 0; }
      if (rt.t - g.shK26Born > 90 && u.target !== me && !(u.atk && u.atk.target === me) && !(K1225K26 && inViewSpot(rt, u.pos.x, u.pos.z, 1.5))) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
    }
  }
  F.shK26Done ??= {};
  for (let i = 0; i < SH_K26.length; i++) {
    if (F.shK26Done[i] || rt.t < SH_K26[i]) continue;
    if (!K1225K26 || rt.t > SH_K26[i] + 30) F.shK26Done[i] = true;
    let alive = 0; for (const u of rt.army.units) if (u.alive && !u.gone) alive++;
    if (alive > 240) continue;
    const P = me.pos, W = rt.world, a = i * 2.1 + 0.4;
    let at = null;
    for (let k = 0; k < (K1225K26 ? 40 : 24) && !at; k++) {
      const rr = 7 + 3 * Math.floor(k / 8), ang = a + k * Math.PI / 4 + Math.floor(k / 8) * 0.39, x = P.x + Math.cos(ang) * rr, z = P.z + Math.sin(ang) * rr;
      if (x > SB.x0 - 2) continue;   // 柵の内（西）だけ
      if (K1225K26 && inViewSpot(rt, x, z, 3)) continue;   // 画面に映る所には湧かせない
      const h = W.heightAt(x, z);
      if (W.walkable?.(x, z, h) && Math.abs(h - W.heightAt(P.x, P.z)) < 3 && !rt.army.wallBetween?.(P, 0, { x, y: h, z }, false)) at = { x, z };
    }
    if (!at) continue;
    F.shK26Done[i] = true;
    const fac = mi === 1 ? 'sanada' : 'takeda';
    const g = shBlackArmy(() => enemyGroup(rt, { faction: fac, name: '柵を潜った' + (mi === 1 ? '真田' : '武田') + 'の小勢', anchor: at, facing: Math.atan2(P.x - at.x, P.z - at.z), formation: 'yari', order: 'attack', aggro: 20, seekRange: 30, width: 3, morale: 70, fleeDir: { x: 1, z: 0 }, dmgMult: 0.45 },
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 5 }]));
    placeGroup(rt, g, at.x, at.z);
    g.focus = me; g.shK26 = true; g.shK26Born = rt.t; g.defMult = 4;
    rt.say('足軽', ['柵の隙から潜って来たぞ！　槍で突き返せ！', '武田の者が柵の内へ入った！　お頭を狙うておる！', 'また潜り込んだ！　柵の内で討ち取れ！'][i % 3], 2.6);
  }
}
// 11/20 夜 cloud-26（司令塔：今の main で act 3回中2回本人が倒れた）：
//   ① 柵の段（brief）：大宮前の柵の口の外 (12〜19,-280) で真田隊・騎馬に囲まれ、十秒で命 110→6（150〜220秒）
//   ② 追い討ち（pursuit）：本人だけ味方より五十m 先 (66〜99,20) へ出て、殿の甘利・原・馬場の三十五人に囲まれた（490〜534秒）
//   本人の命が四割五分を切り、三・五m 内に敵が三人以上いる時、四十五m（追い討ちは九十m）内の味方の組を本人の横へ寄せる（二十五秒に一度）。
//   柵の段は柵の線（SB.x0+2）より外へは出さない（「追撃まで兵は柵の外に出ない」kaito）。敵の数・強さは変えない
// K732②（11/27 kaito「味方が馬防柵の前に出ている・死ぬじゃん」「今は全員が前に出てくる」）：shGuard で本人の横へ呼んだ柵の内の槍組は、
//   前は呼ばれたまま柵の際に残り、十秒ごとに呼ばれる組が増えて、柵の段の終わりには丹羽・羽柴の先手まで一の柵の際（x10〜13）に溜まっていた
//   （描かずの数え prototype/tools/_k732_ally_probe.mjs）。呼んで二十五秒、本人の八m 内の敵が三人を切っていれば、元の持ち場（柵の後ろ）へ戻す。追い討ちの段は戻さない
function shGuardHome(rt, me) {
  const F = rt.flags;
  if ((F._shGhT || 0) > rt.t) return;
  F._shGhT = rt.t + 1;
  const pur = rt.phase === 'pursuit' || (F.nf?.step || 0) > 3;
  let near = -1;
  for (const g of rt.army.groups) {
    if (!g._shHome) continue;
    // 12/05 クラウド 設楽原の一時間の持ち主：追い討ちの段に入ると戻しの印を消すだけで、柵の段に呼ばれた控え（佐々・前田・塙の控えなど）が
    //   呼ばれた所（持ち場から二十〜三十m 北）に立ち続け「持ち場へ歩けず」と出ていた（act bot 1428・14:02 の 1348）。
    //   追い討ちで出て行く組（path・attack・chaseLords）は除き、立ち止まって待つ組だけ元の持ち場へ戻す（?shhomepur=0 で前）
    if (pur && SH_HOMEPUR && g._shHome && g.count && !g.routed && g.order === 'hold' && (g._shHomeAt || 0) <= rt.t && !g.path && !(F.chaseLords || []).includes(g)) {
      const H = g._shHome; g._shHome = null;
      g.focus = null; g.dest = null; g.anchor = { x: H.x, z: H.z };
      if (H.aggro !== undefined) g.aggro = H.aggro;
      continue;
    }
    if (pur || g.routed || !g.count) { g._shHome = null; continue; }
    if ((g._shHomeAt || 0) > rt.t) continue;
    if (near < 0) { near = 0; for (const e of rt.army.units) { if (!e.alive || e.gone || e.team === me.team || e.fleeing || e.isStruct || e.noTarget) continue; if (Math.abs(e.pos.x - me.pos.x) < 8 && Math.hypot(e.pos.x - me.pos.x, e.pos.z - me.pos.z) < 8) near++; } }
    if (near >= 3) { g._shHomeAt = rt.t + 5; continue; }
    const H = g._shHome; g._shHome = null;
    g.focus = null; g.dest = null; g.path = null; g.order = 'hold'; g.anchor = { x: H.x, z: H.z };
    if (H.aggro !== undefined) g.aggro = H.aggro;
  }
}
function shGuard(rt) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  const F = rt.flags, me = rt.player.u;
  if (!me?.alive || F.ending || rt.over || !F.nf) return;
  shGuardHome(rt, me);
  if ((F._shGdT || 0) > rt.t) return;
  // 11/21 クラウド 設楽原の持ち主（K582 の関所）：act bot 0724 で追い討ちの段 536〜571秒、甘利・馬場の殿に囲まれ 命84→16 で倒れた
  //   （06:00 の回も 465〜517秒で同じ）。四割五分で呼んでも味方が着く前に倒れるので、追い討ちの段だけ七割五分・二人で呼び、
  //   寄せる組は毎秒六・二で駆けさせ（二十秒で元の足に戻す）、十二秒ごとに呼び直す。敵の数・強さは変えない
  const pur0 = rt.phase === 'pursuit';
  // 11/21 23:30 クラウド 設楽原の持ち主（K582・23:00 の［未］）：柵の段の倒れは四m 内で三〜四人に一秒二十〜三十削られ、命の閾（四割五分・七割五分）で呼んでも間に合わない
  //   （173秒 大宮前の口の内・420秒 柳田前の内）。柵の段は命に関わらず、八m 内に敵三人で十秒おきに柵の内の組を本人の横（柵の線まで）へ（殿の段の sideGuard と同じ形・敵は弱めない）
  const fen = !pur0 && (F.nf.step || 0) <= 3;
  // 12/26 18:30 UTC クラウド 設楽原の一時間の持ち主（act bot --mobile 1820：退き口の馬場の殿の段で、命 110 のまま侍・武将・鉄砲に囲まれ 758〜766秒の八秒で倒れた。
  //   s3 の 822秒・hf の 875秒も同じ形）：命の七割五分を待つと味方が着く前に倒れるので、追い討ちの段は命に関わらず八m 内に敵三人で呼ぶ（柵の段と同じ形。命が減った後は今まで通り五m 内に二人）。
  //   敵の数・強さは変えない。?k1226pg=0 で前
  const hpLow = me.hp <= (me.maxHp || 110) * (pur0 ? 0.75 : 0.45), pre = pur0 && !hpLow && SH_K1226PG;
  if (!fen && !hpLow && !pre) return;
  let near = 0;
  const nR = pre ? 8 : pur0 ? 5 : fen ? 8 : 3.5;
  for (const e of rt.army.units) { if (!e.alive || e.gone || e.team === me.team || e.fleeing || e.isStruct || e.noTarget) continue; if (Math.hypot(e.pos.x - me.pos.x, e.pos.z - me.pos.z) < nR) near += (fen && (e.isOfficer || e.isTaisho || e.name)) ? 2 : 1; }   // 11/22 クラウド 設楽原の持ち主：柵の段は名のある将を二人に数える（0729：柵の内で山県の武将と侍の二人に一太刀三十六〜四十八で倒れ、三人に届かず呼ばれなかった）
  if (near < (pur0 && !pre ? 2 : 3)) { F._shGdT = rt.t + 1; return; }
  F._shGdT = rt.t + (pur0 ? 12 : fen ? 10 : 25);
  const pur = pur0, R = pur ? 90 : fen ? 80 : 45, p = me.pos;   // 柵の段は八十m（0734：大宮前の北 (11,-137) で囲まれ、四十五m 内の柵の内の槍組が足りず）
  const tx = pur ? p.x : Math.min(p.x, SB.x0 - 2);   // K732②：柵の段は一の柵のすぐ内まで（前は SB.x0+2＝柵の外で、一の柵に押し付けられ「前に出た」に見えた）
  for (const g of rt.army.groups) {
    if (g.team !== me.team || g.routed || !g.count || g.isPlayerSquad || g.civ || g.order === 'path' || g.isGun) continue;
    if (g.units.every((w) => w.type === 'gun' || w.type === 'bow' || w.civ)) continue;
    const c = g.center?.(); if (!c || Math.hypot(c.x - p.x, c.z - p.z) > R) continue;
    if (!pur && c.x > SB.x0 + 6) continue;   // 柵の段は柵の内の組だけ
    if (!pur && shFenceRowHold(rt, g)) continue;   // K732②：柵の内の表の備（丹羽の先手など）は呼ばず柵の後ろに並ばせる（前は 222〜262秒に三組が柵の間へ攻めに出た）
    if (!pur && !g._shHome && g.anchor && g.anchor.x < SB.x0 - 6) g._shHome = { x: g.anchor.x, z: g.anchor.z, aggro: g.aggro };
    if (!pur && g._shHome) g._shHomeAt = rt.t + 25;
    g.focus = null; g.dest = null; g.path = null; g.anchor = { x: tx, z: p.z };
    if (pur) {
      g.stay = false; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 24);
      if (!g._shGdSp && !g._shWalk) { g._shGdSp = g.speed || 3.6; g.speed = Math.max(g.speed || 0, 6.2); rt.after(20, () => { if (g._shGdSp) { g.speed = g._shGdSp; g._shGdSp = 0; } }); }
    }
    else { g.order = 'hold'; g.aggro = Math.max(g.aggro || 0, 9); }
  }
}
// 11/21 クラウド17（司令塔）：設楽原だけの「本人へ打ちかかる者は近い三人まで」（shPurMob）は外し、共通の上限（battle.js の mobCapMax 四人）に揃える
function nfTick(rt, dt) {
  const F = rt.flags, N = F.nf, P = shMe(rt), p = P.pos;
  if (!N || F.ending) return;
  const mi = shitaragahara.missionOf(rt);
  { const tx = nfText(rt, mi); if (N.objI !== mi || N.objTx !== tx) { N.objI = mi; N.objTx = tx; rt.obj('pursue', tx, 'main', true); } }
  const T = rt.t - N.at;
  shK26Waves(rt, mi);
  shTlTick(rt, N);
  // 11/19 iMac n-nagashino（手加減外し・playerTaken 0.3 を外した後）：本人の組が遅れて、破れ目と退き口で本人が一人で受け、
  //   深手で退いて休む間に一戦が873〜981秒に伸びた。本人の組は十m より遅れたら毎秒七で駆けて追いつく（小谷・三方ヶ原と同じ。兵は足さない）
  if (!(rt.flags._sqRunAt > rt.t)) {
    rt.flags._sqRunAt = rt.t + 1;
    // 11/18 21:40 クラウド（設楽原の持ち主）：柵の内で寄せ手と斬り合う間に本人の組が溶け、345秒の写真で「組4/30」・柵の内の味方が薄く見えた
    //   （描かずの跡：柳田前で内藤と三十秒に十四人討たれた）。柵の守りの槍組（defMult 1.6）と同じ守りを、守りの段（段3まで）で
    //   本人が柵の内（一の柵より西）に居る間だけ本人の組にも持たせる。柵の外へ出たら・追い討ちの段では元のまま
    shSquadFenceDef(rt, N.step <= 3 && p.x < SB.x0 + 1);
    for (const g of rt.squadGroups || []) for (const q of g.units || []) {
      if (q.mounted || !q.alive) continue;
      if (q._shRun0 === undefined) q._shRun0 = q._sqRun0 ?? null;
      q._sqRun0 = Math.max(q._shRun0 || 0, 7);
    }
    if (SQ_STRAND) shSquadStrand(rt, p);
    // 追い討ちの段：柵から出た槍組・鉄砲組（chaseOut）も、本人から二十m より遅れたら駆けて追いつく
    //   （手加減外しの後、退き口で馬場隊に囲まれ一人で倒れた：act bot 625秒・味方は後ろ）
    const N2 = rt.flags.nf, pp = shMe(rt).pos;
    if (N2 && N2.step >= 4) for (const q of rt.flags.chaseOut || []) {
      if (!q.count) continue;
      const c = q.center(), far = Math.hypot(c.x - pp.x, c.z - pp.z) > 20;
      if (far && !q._shWalk) { q._shWalk = q.speed || 3.6; q.speed = 6.2; }
      else if (!far && q._shWalk) { q.speed = q._shWalk; q._shWalk = 0; }
    }
  }
  shGallop(rt);
  if (!K653_OLD) shTabaCharge(rt);
  shAllyEdge(rt, dt, N.step === 2 || N.step === 3);
  shRoutBlunt(rt, dt);
  // 柵の外の川側を通っただけでは守備にしない。内側の持ち場への到着を記録する。
  // 原の寄せの間に守った柳田前も記録する。土屋へ走った後に同じ持ち場へ戻らせない。
  if ((N.step === 2 && N.breachDone || N.step === 3) &&
      p.x < SB.x0 && Math.hypot(p.x - NF_CENTER.x, p.z - NF_CENTER.z) < 30) N.defendedCenter = true;
  shK1275Wake(rt, p);   // K1275：導入の段でも、控えの武田へ寄れば動く
  // 導入の段（柵の見回り・物見の誘い出し）が済むまで夜明けの寄せを待つ
  if (N.step === 0) nfSanadaStage(rt);
  // K691：物見が退き始めた刻（導入の段の終わりの見届けの前）に、真田の本隊の竹束の列を寄せ始める（前は物見の後に約百秒の間があった）
  if (N.step === 0 && F.shIntro?.fled && !N.k691) { N.k691 = true; nfSanadaGo(rt); }
  if (N.step === 0 && ST_INTRO.tick(rt, dt)) return;
  if (N.step === 0 && !N.t0) { N.t0 = rt.t; N.at = rt.t; ST_WALL.start(rt); try { rt.world.setTime('morning'); } catch (e) { /* なし */ } for (const f of F.shIntro?.fires || []) { try { rt.world.removeFire?.(f); } catch (e) { /* なし */ } } }   // K354：前夜の見回りが済んだら夜が明ける
  if (N.t0) ST_PLUS.tobiTick(rt, N.t0);
  if (N.t0) nfStagger(rt);   // 酒井忠次の鳶ヶ巣山（追加改善 4）
  shStageAim(rt, p);   // 11/21 15:30 柵の内に居る時だけにして戻す（13:07 止めた：入れた後の act bot 2回とも真田の寄せ（150〜175秒）で囲まれ倒れた（入れる前は3回とも越えた）。元を確かめてから戻す
  if (N.south) k334Volley(rt);   // K334 柵の端の撃ち止め（どの段でも）
  // ― 0：夜明け。鳶ヶ巣山の知らせ（未明に落ちた砦の煙）と、南の山県の寄せ ―
  if (N.step === 0) {
    // 鳶ヶ巣山は開戦の報で済ませず、戦の途中で音・煙・陥落の順に効かせる（shitaragahara/plus.js tobiTick）
    if (!N.south && rt.t > N.t0 + 2) { N.south = true; nfSend(rt, F.south, SB.gates[2]); k334Flank(rt); rt.after(14, () => rt.say('大久保忠世', '山県の赤備えが柵の端を回るぞ！　鉄砲衆、放て！', 3.5)); rt.after(26, () => { if (!F.ending && !F.kbSaid) rt.say('使番', '佐久間殿が寝返るとの噂じゃ。柵の内は動いておらぬ', 3.5); }); F.jinkeiBound.shitara_yamagata?.advance(25, 12);
      for (const fc of F.far) if (!fc.v && Math.abs(fc.z - MOUTHS[2].z) < 50) { fc.v = 1; fc.m.advance(80, 16, { charge: true }); } sfx('taiko', 1); }
    // 第一波：試しの寄せ（shitaragahara/tameshi.js）。崩れてから真田の本隊を寄せる
    // K691（kaito 11/26「物見を撃ってからしばらく時間が取られて、一気に攻めてくるまでがめちゃくちゃ長い」）：試しの寄せが崩れるのを待たず、
    //   同じ刻に真田の本隊（竹束の列・騎馬・川向こうの本備）も寄せ始める。先手が柵で崩れる頃には真田の竹束が柵の四十m 先に着いて突撃する
    if (rt.t > N.t0 + 3 && !N.k691) { N.k691 = true; nfSanadaGo(rt); }
    if (rt.t > N.t0 + 3 && ST_TAME.tick(rt, dt, stCtx(rt))) return;
    // 近くの真田隊を五秒以上立たせず、夜明けの知らせ・南の寄せに続いて動かす。
    if (rt.t > N.t0 + 3) {
      N.step = 1; N.at = rt.t;
      rt.after(10, () => { if (rt.flags.nf?.step <= 2) nfSurge(rt); });   // K467：真田の後ろの備も一度に寄せる（K691：真田はもう寄せているので20→10）
      nfSanadaGo(rt); nfGuns(rt, MOUTHS[0].z);
      rt.say('組頭', '真田隊じゃ！　柵の内で引き付けて撃て！', 4);
    }
    return;
  }
  // 南の山県は徳川の柵で崩れる（知らせと遠くの働き）
  if (N.south && !N.southDone && nfBroken(rt, F.south)) {
    N.southDone = true; nfRout(rt, F.south, true);
    shReport(rt, '竹広の赤備えの別手が崩れた！　徳川殿の柵は破れておらぬ！', 3.5);
  }
  if (N.step >= 2) shKidoOpen(rt, false);   // K693：真田の段が済めば木戸は開いている（追い討ちで口を使う）
  // ― 1：大宮前の柵で真田隊 ―
  if (N.step === 1) {
    const g = F.waveGroups[0];
    if (p.x < SB.x0 && Math.hypot(p.x - NF_NORTH.x, p.z - NF_NORTH.z) < 30) N.defendedNorth = true;
    if (!SH.flip) k518Look(rt, g, NF_NORTH, SB.x0);   // おかしい所 518：寄せ手が六十五m 内に来たら一度だけ目を寄せ手へ（shitaragahara/k518_look.js）
    if (!N.near && g.center().x < SB.x0 + 40) { N.near = true; sfx('hooves', 0.8); sfx('toki', 0.7); rt.say(g.units.find((u) => u.type === 'busho' && u.alive)?.name || '真田信綱', '真田の者、続け！　柵の口を押し通れ！', 3); }
    // 11/15 クラウドす（K340 長篠「討ち取り0で勝つ」）：真田の徒歩は柵の外（SB.x0+4）に止まり、柵越しで本人と一度も槍を合わせず撃ち崩れていた。
    //   柳田前の内藤（pushIn）と同じく、着いたら一の柵の口の内まで押し入り、二の柵の口を守る本人と斬り合う
    nfBroken(rt, g);
    shNoDeepTick(rt, [g, g.cavalry]);
    if (g.nfArrive != null && !N.pushIn1 && g.order === 'hold') {
      N.pushIn1 = true; shKidoOpen(rt, true);
      g.anchor.x = SB.x0 - 3; g.anchor.z = SB.gates[0] + 4.5; g.aggro = 12;
      g.shNoDeep = true; if (g.cavalry) g.cavalry.shNoDeep = true;   // 内藤と同じく三の柵は越えさせない（shRunnerWay）
    }
    const sanL = g.units.find((u) => u.type === 'busho' && u.alive && !u.invuln);
    // 12/25 19:50 UTC クラウド 設楽原の一時間の持ち主（K1497・act bot 1925〜1933 の六本とも『原送135/0』＝本人の討0 のまま柵の鉄砲だけで真田隊が崩れ、段が済んで ✓）：
    //   本人がこの段で一人討つまで済ませない（崩れた後も三十秒討たなければ行き止まり避けで済む）。?k1225s1=0 で前
    if (N.kS1 == null) N.kS1 = rt.stats?.kills || 0;
    const s1Mine = /[?&]k1225s1=0\b/.test(globalThis.location?.search || '') || (rt.stats?.kills || 0) - N.kS1 >= 1 || (N.s1B != null && rt.t - N.s1B > 30);
    if (N.defendedNorth && nfBroken(rt, g) && !s1Mine && N.s1B == null) N.s1B = rt.t;
    if (N.defendedNorth && s1Mine && nfBroken(rt, g) && !(sanL && lordGrace(rt, N.sanG || (N.sanG = {}), sanL))) {
      // おかしい所 515・516：兄弟の片方（昌輝）が守りの印のまま生き残り、四十秒〜一分後に遠くで討たれて「兵部様が討たれた」が山県の後に出ていた。
      //   また見出しの後に使番が同じ討死を運び直していた。「真田信綱・昌輝、討死」と言う時に兄弟二人の討死を記し（声もこの時）、
      //   meisho の「兄弟二人とも討たれた」の言い直しと使番の運び直しは出さない（?k516=0 で前）
      nfRout(rt, g, true);
      N.done[0] = true; N.step = 2; N.at = rt.t; N.near = false;
      rt.say('組頭', '真田信綱・昌輝、討死！　大宮前は守れた！', 3);
      if (K516) { F.shSanadaSaid = true; ST_MEISHO.markFallen(rt, ['真田信綱', '真田昌輝'], shGroundFlag); }   // 兄弟の討死の声はこの時に二人分（後で本物が倒れても言い直さない）
      if (!g.units.some((u) => u.shPlayerKill)) {
        // 組頭が今言った討死を、見出しの後に使番が「…討死。大宮前の柵を守った」と運び直さない（515）
        if (K516) rt._deliveredNotice = true;
        try { rt.banner('真田信綱・昌輝、討死', '大宮前の柵を守った'); } finally { if (K516) rt._deliveredNotice = false; }
      }
      // 戦況の変わり目：口の無い所の柵へ土屋昌次が取り付く（shitaragahara/breach.js）
      ST_BREACH.start(rt, stCtx(rt));
      // 第三波の始まり：同じ時に柳田前へ原昌胤も寄せる（二つの区画を走る）
      // 11/29 06:50 UTC クラウド設楽原（K564 重さ）：山県の二組と原の隊を同じコマに作ると携帯の見なしで一コマ 103〜164ms（spawn_scan）。原は 0.2 秒遅らせて別のコマで作る
      N.sent = true; rt.after(0.2, () => { if (!F.ending && !F.shHara) ST_HARA.send(rt, stCtx(rt)); }); F.jinkeiBound.shitara_hara?.advance(50, 22);
      try { rt.world.setTime('day'); } catch (e) { /* 光が替えられなくても進む */ }
      F.jinkeiBound.shitara_sanada?.retreat(60, 20); F.jinkeiBound.shitara_sanada_masateru?.retreat(60, 20);
      // 組は本人に付いて柵の間の道を歩く（一5）。滝川の備の槍組も同じ道で柳田前へ
      for (const q of rt.squadGroups || []) { q.order = 'follow'; q.focus = null; q.path = null; q.dest = null; q.formation = 'column'; q.colW = 2; }
      // 11/19 05:40 クラウド持ち主：大宮前の槍組はこの刻から使番待ち・加勢の引き抜きに掛かって大宮前に残り、
      //   破れ目の済みの刻に柳田前から二百九十m 離れていた（本人より百二十〜百五十秒遅れて着く根）。ここから組頭の直の下知・加勢に数えない
      //   本人が破れ目で山県と斬り合う間に、槍組は先に柵の奥の道を柳田前へ歩き出す（原・内藤の寄せに口の守りが間に合う）
      if (F.spears[0]) { F.spears[0].directOrders = true; F.spears[0].noFrontline = true; F.spears[0].tailTol = 10; F.spears[0].formation = 'column'; F.spears[0].colW = 1; postRoad(rt, F.spears[0], NF_CENTER); }
    }
    return;
  }
  // ― 2：柵の奥の道を歩いて柳田前へ。内藤隊は段丘の縁から寄せ始める ―
  // 原の隊は山県と同時に寄せる。本人が破れ目にいる間も柳田前の戦況を進める。
  if (N.step === 2 && ST_HARA.active(rt)) ST_HARA.tick(rt, dt);
  if (N.step === 2) {
    if (ST_BREACH.active(rt)) { ST_BREACH.tick(rt, dt); if (ST_BREACH.active(rt)) return; }
    if (!N.breachDone) {
      // 味方が時間切れで押し返しても、本人が破れ目へ来るまで守備を済みにしない。
      const B = F.shBreach;
      if (!B?.there) {
        // 11/18 クラウド（K340）：破れ目の守りが済んだ後、本人が破れ目へ来ないと七百九十秒何も起きなかった（act bot 1260秒で切り上げ）。
        //   底撃（shSoko）と同じく、済んで三十秒で先へ進める
        if (B && B.endT == null) B.endT = rt.t;
        if (!B || Math.hypot(p.x - B.IN.x, p.z - B.IN.z) >= 32 && (K1211SH || rt.t - B.endT <= 30)) return;
        B.there = true;
      }
      N.breachDone = true; N.at = rt.t;
      for (const q of rt.squadGroups || []) { q.order = 'follow'; q.focus = null; q.path = null; q.dest = null; q.formation = 'column'; q.colW = 2; }
      // 11/19 04:40 クラウド持ち主：この下知は使番待ち（script_orders）で一度 hold に戻され、その一秒後に army_relief が
      //   「手の空いた隊」と見て破れ目の崩れた組の助けへ出し（attack）、槍組は二百九十m 南に残って柳田前へ来なかった（act bot 0426 の跡）。
      //   組頭がその場で下知する組なので使番を待たせず（directOrders）、助けの手にも数えない（noFrontline）
      //   残り：直した後も槍組は柵の奥の道を一列で 1.6〜1.8m/秒しか進まず、本人より百二十〜百五十秒遅れて柳田前へ着く（speed 4.5 にしても同じ＝口の詰まりで遅い）
      F.spears[0].directOrders = true; F.spears[0].noFrontline = true;
      //   一列の道で最後尾が五m 遅れると歩みが半分に落ちていた（army_groups の tailLag）。この道だけ列の伸びを十m まで許す
      F.spears[0].tailTol = 10;
      F.spears[0].formation = 'column'; F.spears[0].colW = 1; postRoad(rt, F.spears[0], NF_CENTER);
      return;
    }
    ST_HARA.march(rt, dt, stCtx(rt));
    // 12/05 05:40 UTC クラウド 設楽原の持ち主：内藤は段3（本人が柳田前へ着く刻）まで出さず、そこから川向こうを五十四秒歩いて来たので、
    //   柳田前で本人の十五m 内に敵の居ない三、四十秒が毎回残った（act bot 0524：柳256・内送256・内着310）。原が口へ着き破れ目も済んだら、
    //   本人が柵の奥の道を歩く間に内藤も寄せ始める（原と相次いで寄せる）
    // 12/24 10:40 UTC クラウド 設楽原の持ち主（act bot --mobile 1027：K838 の capKeep で原の隊十七人がすぐそろい 原着166・内送247・内着291。
    //   本人は破れ目から柳田前へ歩く途中 (10,-7) で内藤の足軽に囲まれ 365秒で倒れた＝6分で討1）：早めに内藤を出すのは、本人が柳田前の百三十m 内へ来てから
    //   （内藤の行軍 約四十五秒・本人の残りの道 約四十秒で、着く刻がそろう）。?k1224nt=0 で前
    const d = Math.hypot(p.x - NF_CENTER.x, p.z - NF_CENTER.z);
    if (N.breachDone && !N.naitoSent && F.shHara?.arrive != null && rt.t - N.at > 4 && (!K1224NT || d < 130)) nfSendNaito(rt);
    if (!N.sent && (d < 130 || T > 45)) {
      N.sent = true;
      // 柳田前へはまず原昌胤の隊が寄せる（shitaragahara/hara.js）。内藤は原が崩れてから
      ST_HARA.send(rt, stCtx(rt));
      rt.after(15, () => { if (rt.flags.nf?.step === 3) nfSurge(rt); });   // K467：柳田前へも控えの備が一度に寄せる
      F.jinkeiBound.shitara_hara?.advance(50, 22);
      for (const fc of F.far) if (!fc.v && Math.abs(fc.z - MOUTHS[1].z) < 50) { fc.v = 1; fc.m.advance(70, 16, { charge: true }); }
    }
    if (N.sent && (d < 9 || T > 40)) {   // 11/16 クラウドさ（K340）：柳田前へ歩く待ちが75秒の上限まで続いた→40
      N.step = 3; N.at = rt.t;
      rt.say('組頭', F.shHara?.done
        ? '内藤隊が続くぞ！　柳田前の柵の口を守れ！'
        : '原昌胤の隊じゃ！　鉄砲の後ろで柵の口を守れ！', 3.5);
    }
    return;
  }
  // ― 3 の前半：原昌胤の寄せ。崩れたら内藤を寄せる ―
  if (N.step === 3 && !N.naitoSent) {
    const sendNaito = () => { nfSendNaito(rt); N.at = rt.t; };
    ST_HARA.tick(rt, dt);
    // 11/15 クラウドさ：原が崩れてから内藤を出すと、川向こうからの行軍（約七十秒）の間、柵の口に誰も来ず柳田前の段が百七十秒を超えた。
    //   原の先頭が柵の口へ着いたら内藤も寄せ始める（原と斬り合う間に内藤が段丘を下りて来る＝相次いで寄せる）
    if (!N.naitoSent && (!ST_HARA.active(rt) || F.shHara?.arrive != null)) sendNaito();
    return;
  }
  // ― 3：柳田前の柵で内藤隊。崩れたら武田の全軍が退く ―
  if (N.step === 3) {
    const g = F.waveGroups[1];
    if (ST_HARA.active(rt)) ST_HARA.tick(rt, dt);
    if (p.x < SB.x0 && Math.hypot(p.x - NF_CENTER.x, p.z - NF_CENTER.z) < 30) N.defendedCenter = true;
    if (!N.near && g.center().x < SB.x0 + 40) { N.near = true; sfx('hooves', 0.8); rt.say('内藤昌豊', '柳田前の口を押せ！　続け！', 3); }
    // 11/14 K119 クラウドわ：土屋の寄せを内藤の下知と同時に出すと、内藤が川向こうから柵へ着く（約70秒）より先に
    //   「破れ目に土屋隊！」で本人が百六十m南へ呼ばれ、柳田前で内藤に一度も会わず、戻る前に内藤も土屋も鉄砲に崩れていた
    //   （NORENDER act bot：12分で討ち取り2〜10・「斬り合う相手が少ない」）。内藤が柵の口へ着いて二十秒（着かなければ下知から百秒）で土屋を出す。
    // 11/14 K119 クラウドわ：着いた内藤の徒歩は一の柵の口の内（一と二の柵の間・口の筋）まで押し入り、二の柵の口を守る本人と槍を合わせる。
    //   柵の外（SB.x0+4）で止めたままでは本人から14m・柵越しで、鉄砲に撃ち減らされるのを見るだけだった（「柵の口を押せ」の台詞と合わない）
    if (g.nfArrive != null && !N.pushIn && g.order === 'hold') {
      N.pushIn = true;
      g.anchor.x = SB.x0 - 3; g.anchor.z = SB.gates[1] + 4.5; g.aggro = 12;
      g.shNoDeep = true; if (g.cavalry) g.cavalry.shNoDeep = true;   // 三の柵は越えさせない（shRunnerWay）
      // 11/18 19:40 クラウド（設楽原の持ち主）：柳田前へ一緒に歩いた大宮前の槍組（八人）は道の後の aggro 2 のまま二の柵の内に立ち、
      //   口の筋へ押し入った内藤と本人一人が槍を合わせていた（bot は八m 内に敵四人で下がり突かず、段3の討ち取りが0〜2）。
      //   押し入りと同時に槍組も口の筋の敵へ出て、本人の脇を固める（柳田前の口から十四m 内の敵だけ）
    }
    // 11/19 03:50 クラウド持ち主：内藤が口へ着く（押し入り）のは本人と大宮前の槍組が柵の奥の道を歩いて来る十五〜三十秒前で、
    //   その刻には槍組がまだ道の上（path）にいて打ち掛からず、柳田前の段の討ち取りが二回とも0〜1だった（act bot 0328・0334：
    //   本人の八m 内に内藤の兵五人・味方の支え無しで bot が下がる）。押し入りの後も、口の二十五m 内で道を歩き終えた槍組を毎回拾って打ち掛からせる
    //   押し入り（pushIn）は内藤の order が hold の時だけ立ち、立たない回（act bot 0349）もあるので、内藤が口へ着いた刻（nfArrive）から拾う
    if ((N.pushIn || g.nfArrive != null) && (N.spT = (N.spT || 0) - dt) <= 0) {
      N.spT = 0.5;
      for (const q of [F.spears[0], F.spears[2]]) {
        if (!q || q.nfPushed || q.routed || !q.count) continue;   // 道の上（path・move・follow）でも口の二十五m 内なら拾う
        const c = q.center();
        if (Math.hypot(c.x - NF_CENTER.x, c.z - NF_CENTER.z) > 25) continue;
        q.nfPushed = true; q.roadColumn = false; q.tailTol = 0; q.path = null; q.dest = null; q.onArrive = null; q.aggro = 10; q.formation = 'yari';
        q.order = 'attack'; q.seekRange = 14; q.anchor.x = NF_CENTER.x; q.anchor.z = NF_CENTER.z;   // 口の筋を越えて来た内藤の兵へ、本人と一緒に打ち掛かる
      }
    }
    if (!F.shSoko) {
      nfBroken(rt, g);   // 着いた刻（nfArrive）を数える
      // 11/18 クラウド（設楽原の持ち主）：着いて八秒で土屋を出すと、押し入った内藤と本人が槍を合わせる前に破れ目へ呼ばれ、
      //   柳田前〜底撃の二百秒で本人の討ち取りが0〜1だった（act bot）。着いて二十八秒か、内藤の残りが半分を切るまで柳田前で斬り合わせる
      const nfLeft = g.nfN0 ? (nfReady(g) + nfReady(g.cavalry)) / g.nfN0 : 1;
      if (g.nfArrive != null && (rt.t - g.nfArrive > 28 || nfLeft < 0.5) || rt.t - N.at > 60) ST_SOKO.start(rt, { ...stCtx(rt), BZ: ST_BREACH.BZ });
    }
    ST_SOKO.tick(rt, dt);
    nfNaitoBackTick(rt, g);
    shNoDeepTick(rt, [g, g.cavalry, ...(F.naitoBack || [])]);
    const S = F.shSoko;
    if (S?.done && (Math.hypot(p.x - S.IN.x, p.z - S.IN.z) < 32 || rt.t - (S.doneT ?? rt.t) > 15)) S.there = true;   // 11/16 クラウドさ（K340）：土屋が崩れた後、本人が破れ目へ来るまで二百二十秒何も起きなかった→三十秒で進める
    // 11/18 クラウド11（見回り）：本人が柳田前へ来ず、南で原・内藤の残りを追い続けると、ほかが揃っても段3が千秒終わらなかった
    //   （act bot 1260秒の時切れ・本人は柳田前から50〜200m南）。ほかが揃って四十五秒で、柳田前は守り切った事にする
    const rk0 = !!S?.there, rk1 = T > 25, rk2 = !ST_SOKO.active(rt), rk3 = nfBroken(rt, g), rk4 = nfNaitoBackDone(rt);
    N.rk = [rk0, rk1, rk2, rk3, rk4];   // 崩れを待つ訳を bot の跡に残す（shTlTick の 休0〜休4）
    const restOk = rk0 && rk1 && rk2 && rk3 && rk4;
    if (!restOk) N.restAt = null; else if (N.restAt == null) N.restAt = rt.t; else if (rt.t - N.restAt > 8 && !K1211SH) N.defendedCenter = true;   // 11/19 n-nagashino K340：底了から崩れまで70〜100秒待った（act bot 741〜1236秒）→待ちだけ縮める（45→20→8秒）
    // 12/11 クラウドわ（kaito_play_1211 の17）：柳田前は本人が口の三十m 内に来て、この段で二人討つか、口の二十五m に敵が八秒居なくなるまで済ませない（味方の鉄砲だけで崩れても本人が来るまで待つ）
    // 12/12 13:20 UTC クラウド 設楽原の持ち主（act bot --mobile 1257：底了541・休0〜4 が556秒にそろい、本人は柳田前の口 (4,20) に七百秒立ち、bot の見る敵は無いまま 1308秒 時切れ・任務失敗）：
    //   口の二十五m の「敵」に柵越しの敵・討たれない控えまで数え、静けさの八秒が永く来なかった見込み。本人が口に居る時は、柵越し（wallBetween）・invuln・woundOut の敵を数えず、
    //   ほかがそろって本人が口に六十秒居れば済ませる（本人が来ない間は今まで通り待つ）。数えた敵を跡（柳敵）に残す。?k1212cq=0 で前
    const CQ = !(typeof location !== 'undefined' && /[?&]k1212cq=0/.test(location.search));
    if (K1211SH && N.defendedCenter) {
      if (N.kC0 == null) N.kC0 = rt.stats?.kills || 0;
      const nearC = Math.hypot(p.x - NF_CENTER.x, p.z - NF_CENTER.z) < 30;
      const foe = nearC ? rt.army.nearestEnemy(rt.player.u, 25, (o) => !o.isStruct && !o.fleeing && !o.gone && !o.noTarget && !(CQ && (o.invuln || o.woundOut || rt.army.wallBetween(p, -1, o.pos)))) : null;
      N.cQuiet = nearC && !foe ? (N.cQuiet || 0) + dt : 0;
      N.cStay = CQ && nearC && restOk ? (N.cStay || 0) + dt : 0;
      if (foe && restOk) SH_TL['柳敵'] = `${Math.round(rt.t)}s ${foe.group?.name || foe.type}${foe.invuln ? '・不' : ''}(${Math.round(foe.pos.x)},${Math.round(foe.pos.z)})`;
    }
    const cMine = !K1211SH || (rt.stats?.kills || 0) - (N.kC0 ?? 1e9) >= 2 || (N.cQuiet || 0) > 8 || (N.cStay || 0) > 60;
    if (N.defendedCenter && restOk && cMine) {
      // 11/16 クラウドさ（K340 長篠・名将を本人が討つ道）：崩れの刻、本人は土屋の破れ目（柳田前から約百五十m）に居て、
      //   内藤はその遠くで即死していた（act bot 内藤148m）。本人が30m より遠ければ内藤は討死させず退かせ、
      //   退き口で馬場の隊に加わり殿をする（史実でも内藤昌豊は退き口の殿で討死）。nfRout は invuln の将を殺さず退かせる
      const nL = g.units.find((u) => u.alive && u.name === '内藤昌豊');
      if (nL && Math.hypot(nL.pos.x - p.x, nL.pos.z - p.z) > 30) { nL.invuln = true; nL.noTarget = true; F.naitoLate = nL; }
      nfRout(rt, g, true);
      for (const q of F.naitoBack || []) nfRoutPlain(q);
      N.done[1] = true; N.step = 4; N.at = rt.t;
      // 口までの道と、渡った岸から退き口までの道を足して、破れ目の方が十五m 以上近ければ破れ目から出る
      const via = (z) => { const E = nfExit({ exitZ: z }); return Math.abs(p.z - z) + Math.hypot(NF_REAR.x - E.bank.x, NF_REAR.z - E.bank.z); };
      //   （act bot：崩れの刻に本人が大宮前の虎口の外に居て、破れ目まで百m 北へ戻った＝大宮前の口も選べるようにする）
      let best = via(NF_CENTER.z) - 15;
      // 11/18 15:55 クラウド持ち主：破れ目（BZ）からは出さない。act bot 9回のうち破れ目から出た回の三つで、本人が破れ目の柵の線
      //   (13,-133)・(1,-140)・(13,-135) で六百〜八百秒止まり時切れた（柵の線に通れない物が残る）。出口は本物の虎口だけ
      for (const z of [SB.gates[0]]) { const v = via(z); if (v < best) { best = v; N.exitZ = z; } }
      nfCollapse(rt);
    }
    return;
  }
  // 11/6 fixc0504（一5・九4）：追い討ちの組・槍組は本人の脇を同じ速さで進む（本人一人が先に殿へ当たらない）。
  //   離れた隊だけ本人の脇へ行き先を出し直し、殿の近くでは隊ごと槍を向ける
  if (N.step >= 4 && F.chaseOut && (N.escT = (N.escT || 0) - dt) <= 0) {
    N.escT = 0.5;
    const nearRear = N.step === 5 && Math.hypot(p.x - NF_REAR.x, p.z - NF_REAR.z) < 45;
    F.chaseOut.forEach((q, i) => {
      if (!nfReady(q)) return;
      if (q.isPlayerSquad) { if (q.order !== 'follow' && !nearRear) q.order = 'follow'; return; }
      const c = q.center(), d = Math.hypot(c.x - p.x, c.z - p.z);
      // 虎口を抜けるまでは、柵の内の道順を保つ。本人へ直進すると柵に詰まる。
      if (c.x <= SB.x0 + 4 || q.order === 'path' && q.units.some((u) =>
          u.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.gone && !u.noTarget && u.pos.x <= SB.x0 + 4)) return;
      if (nearRear && d < 30) {
        // 探す範囲だけ広げても、各兵の交戦範囲の外では元の持ち場で止まる。
        // 殿の生きた兵を指定し、坂で見通せない間もそこへ歩いて寄せる。
        let foe = null, dist = Infinity;
        for (const u of F.rear.units) {
          if (!shFoeOK(u, P)) continue;
          const r = Math.hypot(u.pos.x - c.x, u.pos.z - c.z);
          if (r < dist) { dist = r; foe = u; }
        }
        q.order = 'attack'; q.focus = foe; q.path = null; q.dest = null; q.onArrive = null;
        q.formation = q.kind === 'gun' ? 'line' : 'yari'; q.roadColumn = false;
        q.seekRange = 60; q.aggro = 14; q.fire = true; q.holdFire = false;
        return;
      }
      if (d > 12 && p.x > SB.x0 + 2) {
        // 本人の左右へ並ぶ（後ろに付けると、前を向く画面に味方が一人も映らなかった）
        const goal = N.step === 5 ? NF_REAR : nfExit(N).bank, gl = Math.hypot(goal.x - p.x, goal.z - p.z) || 1, fx = (goal.x - p.x) / gl, fz = (goal.z - p.z) / gl;
        const s = i % 2 ? 1 : -1, side = s * (5 + (i >> 1) * 3), ahead = 2 - (i >> 1) * 2;
        const tx = p.x + fx * ahead - fz * side, tz = p.z + fz * ahead + fx * side;
        if (q.order !== 'move' || !q.dest || Math.hypot(q.dest.x - tx, q.dest.z - tz) > 8) { q.order = 'move'; q.path = null; q.dest = { x: tx, z: tz }; q.onArrive = null; }
        q.speed = d > 24 ? 5.6 : 5;
      }
    });
  }
  // ― 4：進み太鼓。柳田前の虎口を出て、連吾川を渡る ―
  if (N.step === 4) {
    nfFordTick(rt);
    shBabaWarp(rt); shBabaHold(rt);
    // 先に東岸へ出ていただけでは果たさない。柳田前の柵から渡り始める。
    const EX = nfExit(N);
    // 11/19 クラウド持ち主：崩れの刻に本人が破れ目の南（退き口まで二百七十m）に居ると、共通の「新手」（depth_reserve）が本人の周りに湧き続け、
    //   act bot が南で新手と二百秒斬り合い、渡りが 509→838 秒に遅れた（0236）。崩れた後の新手は、渡る浅瀬から七十m より遠ければ武田の全軍と共に退く
    nfShinteBack(rt, EX);
    // K560（kaito 11/20「内藤昌豊が目の前にいて、撃っても死なず、そもそも攻撃できない」）：崩れの後に退く内藤・原（naitoLate・haraLate）は
    //   狙えず討たれない印のまま退いていた。本人が二十五m 内へ追い付いたら印を外し、撃つ・斬るが届く（死にかけの一度の起き上がりは共通の lordGrace）
    for (const L of [F.naitoLate, F.haraLate]) if (L?.alive && L.invuln && Math.hypot(L.pos.x - p.x, L.pos.z - p.z) < 25) { L.invuln = false; L.noTarget = false; }
    // 11/26 クラウドわ（K674）：大宮前の口から出る回、本人が一の柵の内（13,-275）まで入っても口の奥の印 (4,-280) の九m 外で、
    //   act bot が九百秒そこで止まり時切れた（1703）。一の柵の内で口の十二m 内に入れば渡り始めとする
    if (shKuchi(p, EX)) N.crossWest = true;
    // 12/05 21:05 UTC クラウド 設楽原の持ち主（act bot --mobile 2049-3：崩れの刻に本人は山県を追って柵の外 (16,-206) に居て、▼が柳田前の口の内を指し、
    //   柵の外で六十秒詰まった後 大宮前の口から柵の内へ入り直して北へ二百三十m＝崩→虎 百九十秒）。既に柵の外（一の柵の三m より東）に居れば口は抜けた事にし、
    //   柵の外を北へ瀬へ向かう（?shout4=0 で前）
    if (SH_OUT4 && !N.crossWest && p.x > SB.x0 + 3) N.crossWest = true;
    // 別の川筋から東岸へ回っただけでは渡河にしない。
    // 指定の浅瀬の西側を通り、同じ浅瀬から東岸へ上がった時だけ果たす。
    // 11/18 クラウド（持ち主）：浅瀬の西に着いた後、川の中で斬り合って南北へ十二m押し出されると渡りが消え、
    //   act bot が浅592秒→渡838秒と四分川べりを回った。着く時は十二m、着いた後の渡りは三十m の幅で見る
    const fz = Math.abs(p.z - EX.bank.z), inFord = fz < 12, riverX = rengoX(p.z);
    if (fz > 30) N.crossFordWest = false;
    else if (inFord && N.crossWest && p.x > SB.x0 && p.x < riverX - 1) N.crossFordWest = true;   // 11/18 iMac：-2 だと浅瀬の西の印に着いても渡り始めにならない事があった
    // 12/05 11:00 UTC クラウド 設楽原の持ち主（act bot --mobile 1051：浅417→渡795）：瀬を渡って東岸 (30〜32,12〜14) に上がった本人が、
    //   川から五〜六m の所で二百八十秒「渡った」にならず止まっていた（地形はなだらか・川の芯は x25.7）。川の芯から五m 東へ上がれば渡った事にする（?shwatari=0 で前の九m）
    if (N.sekiWatari || N.crossWest && N.crossFordWest && fz < 30 && p.x > riverX + SH_WATARI) {
      N.done[2] = true; N.step = 5; N.at = rt.t; N.k5 = rt.stats?.kills || 0;
      nfBaba(rt);
    }
    return;
  }
  // ― 5：退き口の馬場の殿 ―
  if (N.step === 5) {
    nfFordTick(rt);
    const R = F.rear, baba = shBaba(rt);
    if (baba && !baba.alive && !N.babaDead) {
      N.babaDead = true; R.noRout = !!(F.naitoRear?.alive || F.haraRear?.alive); R.morale = 10;   // 11/16 クラウドせ：殿に立った内藤・原が名乗る間は隊ごと逃げ散らない（名乗った将が逃げる隊に引かれ八十m 先で時切れの討死）
      if (!baba.shPlayerKill) rt.banner('馬場信春、討死', '退き口の殿が崩れた');
    }
    if (baba?.alive) baba.invuln = false;
    // 11/22 クラウド 設楽原の持ち主（K582）：馬場が川べりから退き口へ毎秒二m 足らずで歩き、決着（八十五秒）の時にまだ退き口の七十〜九十m 南に居て、本人の前で名乗らずに討死した。
    //   殿の段では、退き口から三十m より遠い間は駆けて隊へ戻る（遅れた者の追いつく駆け u._catchRun・army_move.js）
    shBabaWarp(rt); shBabaHold(rt);
    if (baba?.alive) baba._catchRun = Math.hypot(baba.pos.x - NF_REAR.x, baba.pos.z - NF_REAR.z) > 30 ? 6 : 0;
    // 11/22 クラウド 設楽原の持ち主：_catchRun だけでは近い兵の歩み（隊の頭が渡す歩きの速さ u.speed・上限 u.run）が変わらず、
    //   act bot 0225 の3本で馬場は毎秒一.五〜二m のまま（決着の時に退き口の六十〜百m 南）。戻る間だけ歩きと駆けの速さも上げ、着いたら元へ（稲葉山と同じ手）
    if (baba?.alive) {
      if (baba._catchRun) {
        if (baba._spd0 == null) { baba._spd0 = baba.speed; baba._run0 = baba.run; } baba.speed = Math.max(baba._spd0 || 0, 5); baba.run = Math.max(baba._run0 || 0, 6);
        //   追う味方が二十五m 内に居ると、持ち場へ戻る将は敵を見たまま後ずさる（army_move.js の awayBack・歩きの四分の三）。戻る間は背を向けて駆ける
        baba._awayChkT = Infinity; baba._awayFace = null;
      } else {
        if (baba._awayChkT === Infinity) baba._awayChkT = 0;
        if (baba._spd0 != null) { baba.speed = baba._spd0; baba.run = baba._run0; baba._spd0 = null; baba._run0 = null; }
      }
    }
    nfShinteBack(rt, nfExit(N));
    nfRearBackTick(rt);
    nfRearPress(rt); nfChaseAidTick(rt); shRearAlly(rt);
    nfRearFarWait(rt);
    nfRearMainWait(rt); shBabaDuel(rt);
    // 11/6 fixc0504（三2・遊びの長さ）：殿は段丘の坂の下（退き口から四十メートルほど）で組と槍を合わせる。
    //   退き口から三十四メートル内しか数えず、坂の下の斬り合いが四分続いて八分半の戦になった
    let fighting = false;
    for (const u of R.units) {
      const target = u.atk?.target || u.swing?.target || u.target;
      if (u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget &&
          target?.alive && target.pos && !target.fleeing && !target.gone && !target.woundOut && !target.rearWound && !target.noTarget &&
          target.team !== u.team &&
          Math.hypot(u.pos.x - target.pos.x, u.pos.z - target.pos.z) < 8 &&
          !rt.army.wallBetween(u.pos, -1, target.pos)) { fighting = true; break; }
    }
    const nearRear = Math.hypot(p.x - NF_REAR.x, p.z - NF_REAR.z) < 60;
    if (fighting && nearRear) N.babaFight = (N.babaFight || 0) + dt;
    // 波の最大の長さ（docs/sunomata_spec_1109.md の決まり 7）。
    // 退き口で実際に槍を合わせてから、本人が留まった時間だけ数える。
    // 渡河後に遠くで待って戻っただけでは、馬場を討死にしない。
    if (nearRear && N.babaFight > 0) N.babaStay = (N.babaStay || 0) + dt;
    // ⑰の十（12/25・?k1225h2=0 で前）：殿の段で本人が手を下した（当てた・討った）。無ければ、段に入ってからの刻だけでは馬場を討死にしない（槍を合わせてから数える）
    const mine5 = !K1225H2 || (F.meHitT ?? -1) >= N.at || (rt.ownHitT ?? -1) > N.at;
    // 11/15 クラウドさ：殿の段が三百秒（act bot 879秒の戦の三分の一）。仕様（docs/journey/shitaragahara.md）は5:10〜6:20の約七十秒。
    //   槍を合わせて八十秒、合わせられなくても退き口に着いて百十秒で馬場は討死する（とどめは組と本人の斬り合いのまま）
    const babaCap = mine5 && (N.babaStay > 60 || nearRear && rt.t - N.at > 85);   // 11/16 クラウドさ（K340）：80/110→60/85
    const rearLeft = nfRearReady(rt);
    // 損耗による決着も、本人の近くで実際に槍を合わせてから。遠方の戦いや到着だけでは馬場を討死にしない。
    const rearWeakened = nearRear && N.babaFight > 0 && rearLeft < N.babaN0 && rearLeft <= Math.ceil(N.babaN0 * 0.6);
    if (!N.babaDead && baba?.alive && (rearWeakened || mine5 && N.babaFight > 35 || babaCap) && !lordGrace(rt, N.babaG || (N.babaG = {}), baba)) shKillLord(rt, baba);
    // 殿に立った内藤（nfBaba）：馬場が倒れた後も生きていれば、本人へ名乗って来る二十秒の後に討死
    const nL = F.naitoRear;
    // 12/05 08:05 UTC クラウド 設楽原の持ち主（K582 一戦の長さ）：act bot --mobile 0753 で馬場の討死406→内死458→原死469＝馬場の後の名乗り二つで六十秒余り（戦529秒）。
    //   内藤・原の名乗りは寄るまで十八秒・寄って十二秒に（馬場は前のまま三十・二十）
    if (!baba?.alive && nL?.alive && !lordGrace(rt, N.naitoG || (N.naitoG = {}), nL, 60, 12, 18)) { nL.invuln = false; shKillLord(rt, nL); }
    const hL = F.haraRear;   // 殿に立った原（hara.js haraLate）：内藤の後に名乗って来る
    // 11/21 クラウド 設楽原の持ち主：act bot（0436-2）で馬場の討死の後、名乗った内藤が (78,39) で動かず生きたまま六百秒、殿の段が終わらず時切れ（1260秒）。
    //   殿の段が二百四十秒を過ぎ本人が退き口の六十m 内なら、残る内藤・原は討死（死にかけ・守りの印を外し、倒れなければ場から外す）
    // 12/03 クラウドわ（K582 一戦の長さ）：act bot --mobile で馬場の討死（579秒）の後も内藤・原が二百四十秒の刻まで残り、殿の段が二百四十秒（渡521→内死761）。勝った後に続きの段（K674）が四つ続くので百五十秒に
    // 12/05 15:40 UTC クラウド 設楽原の持ち主（K582 一戦の長さ）：act bot --mobile 1528 で馬場の討死518→原死630。原の名乗りが本人の三m で時切れ（最期3m）
    //   の後も、討つ予約（K708）のまま本物の当たりを百十秒待ち、この百五十秒の締めまで戦が延びた（戦693秒）。時切れの討ちを試みて二十秒生きていれば同じ締め
    //   （?shrear2=0 で前）
    if (!baba?.alive && nearRear) for (const L of [nL, hL]) {
      if (!L?.alive) continue;
      if (L._shKillT != null && L._shKill0 == null) L._shKill0 = rt.t;   // shKillLord は六秒ごとに _shKillT を新しくするので、初めの試みの刻を別に持つ
      if (!(rt.t - N.at > 150 || SH_REAR2 && L._shKill0 != null && rt.t - L._shKill0 > 20)) continue;
      L.dying = null; L.invuln = false; L.noTarget = false;
      try { rt.army.kill(L, null); } catch (e) { /* 次で外す */ }
      if (L.alive) { try { rt.army.despawn(L); } catch (e) { /* なし */ } L.alive = false; }
    }
    if (!baba?.alive && !nL?.alive && hL?.alive && !lordGrace(rt, N.haraG || (N.haraG = {}), hL, 60, 12, 18)) { ST_HARA.HARA_STAT.end = Math.round(Math.hypot(hL.pos.x - p.x, hL.pos.z - p.z)); hL.invuln = false; shKillLord(rt, hL); }
    if (N.babaDead && R.noRout && !nL?.alive && !hL?.alive) R.noRout = false;
    if (R.order !== 'hold' || R.anchor.x !== NF_REAR.x) { R.order = 'hold'; R.path = null; R.dest = null; R.anchor.x = NF_REAR.x; R.anchor.z = NF_REAR.z; R.focus = null; }
    // 味方だけが殿を討っても、本人が退き口へ来るまでは最後の目標を果たさない。
    // 馬場本人が生きている間は、残兵が二人でも討死と勝利を先取りしない。
    // 11/21 クラウド 設楽原の持ち主（K582）：act bot 0732 で退き口に本人が着いて（112,34 の六十m 内）七百秒、殿の段が終わらず時切れ（1260秒）。
    //   馬場が隊から外れると（baba 無し）残る馬場隊の数（二人以下）だけで見るため、散った殿の兵が残ると終わらない。
    //   馬場の討死を一度見たら（babaDead）それで良し。さらに殿の段が三百秒を過ぎ本人が退き口に居れば、残る将を討死させて決着
    const late = rt.t - N.at > 300 && nearRear && (mine5 || !!N.babaDead);
    if (late) for (const L of [baba, nL, hL]) {
      if (!L?.alive) continue;
      L.dying = null; L.invuln = false; L.noTarget = false;
      try { rt.army.kill(L, null); } catch (e) { /* 次で外す */ }
      if (L.alive) { try { rt.army.despawn(L); } catch (e) { /* なし */ } L.alive = false; }
    }
    const rearBroken = (late || (baba ? !baba.alive : N.babaDead || nfRearReady(rt) <= 2)) && !nL?.alive && !hL?.alive;   // 殿に立った内藤・原も倒れてから
    // 11/21 クラウド17（司令塔：追い討ちの段で任務の札が1260秒まで変わらず止まった）：追い討ちが六分（史実の追撃は未の刻の後しばらく）続いたら、
    //   馬場隊を崩しきれていなくても織田方の追撃を締めて勝ちに（敵の数・強さは変えない・本人が生きている時）
    const purOver = F.pursuit && rt.t - F.pursuit > 360 && (mine5 || !!N.babaDead) && rt.player.u.alive && !N.done[3] && (!K1211SH || Math.hypot(p.x - NF_REAR.x, p.z - NF_REAR.z) < 60);   // 12/11 クラウドわ（kaito_play_1211 の16）：本人が退き口に居ない間は六分でも締めない
    if (purOver || rearBroken && N.t0 && N.breachDone && N.done[0] && N.done[1] && N.done[2] && Math.hypot(p.x - NF_REAR.x, p.z - NF_REAR.z) < 60 && !N.done[3]) {
      N.done[3] = true; N.step = 6;
      shitaragahara.win(rt);
    }
  }
}
// 内藤が崩れ、武田の全軍が退く（未の刻）。勝頼は討てず、馬場が殿に残る。
// 口の奥の印の九m 内か、一の柵の内で口の十二m 内＝渡り始めてよい
const shKuchi = (p, EX) => p.x < SB.x0 && (Math.hypot(p.x - EX.c.x, p.z - EX.c.z) < 9 || (p.x > EX.c.x - 4 && Math.abs(p.z - EX.c.z) < 12));
// RS0102-05b 01/02 立身：崩れの直後、共通の関（k1489_gate.js。討たずに段が替わると筋書きを止め、近い敵へ矢印を向ける）が閉じ、その敵は連吾川の向こうに居る。
//   本人は矢印の通りに川を渡るが、渡りは nfTick の中でだけ見ていたので数えられず、関が開くと▼が西岸へ戻れと指した（七百秒止まりの元）。
//   関の間もここで渡りを見る（口を出る→川の西→東岸）。関の敵が呼んだ渡りなので浅瀬の幅は問わない。次の段へ進むのは関が開いてから（?k0102wt=0 で前）
function shSekiWatari(rt) {
  const N = rt.flags.nf; if (!N || N.step !== 4 || N.sekiWatari || rt.flags.ending) return;
  const p = shMe(rt).pos, rx = rengoX(p.z);
  if (!N.crossWest && (shKuchi(p, nfExit(N)) || p.x > SB.x0 + 3)) N.crossWest = true;
  if (!N.crossWest) return;
  if (p.x < rx - 1) N.sekiNishi = true; else if ((N.sekiNishi || N.crossFordWest) && p.x > rx + SH_WATARI) N.sekiWatari = true;
}
function nfCollapse(rt) {
  const F = rt.flags;
  // 柵の定位置からの斉射を終え、追撃する鉄砲組の射撃を妨げない。
  ST_WALL.stop(rt);
  F.nf.crossWest = false;
  F.nf.crossFordWest = F.nf.sekiNishi = F.nf.sekiWatari = false;
  // 柵の守備中に抑えた自動の乗り直しは、追撃の下知で戻す。
  rt.player.autoMountAt = rt.t;
  SH_PURSUIT = true;   // K356②：追い討ちからは共通の「かかれ」を戻す
  // 11/17 iMac n-nagashino：馬は柵の守りの初めに三の柵の後ろへ待たせたまま（百m 余り後ろ）で、追い討ちの下知で乗ろうとしても
  //   口笛で呼んだ馬が柵の間を抜けられず乗れなかった（act bot「乗ろうとしても乗れなかった」）。下知と共に口取りが本人の四歩後ろへ馬を引いて来る
  { const P = rt.player;
    if (P.loose && P.horse && !P.mounted && P.loose.mode !== 'fled') {
      const x = P.u.pos.x - 4, z = P.u.pos.z;
      P.loose.x = x; P.loose.z = z; P.loose.mode = 'wait'; P.loose.spd = 0;
      P.horse.position.set(x, rt.world.heightAt(x, z), z);
      // 12/05 18:50 UTC クラウド 設楽原の持ち主（17:50 の照らしの続き）：馬は本人の四歩後ろで「待つ」ままで、本人は口へ歩き出すので
      //   寄れば乗る（二・二m 内）が効かず、破れ目の南から柳田前の口まで敵の居ない柵の中を百〜百三十m 徒歩で歩いた（崩→浅 120秒余り）。
      //   口まで五十m より遠い時だけ、口取りが手綱を渡してその場で乗せる（史実の追い討ちの騎馬）。?shuma=0 で前
      const exZ = nfExit(rt.flags.nf).c.z;
      if (SH_UMA && Math.abs(P.u.pos.z - exZ) > 50 && P.canRide !== false && !P.horse.userData?.horse?.dead && !P.u.climb) {
        P.cancelAttack?.();
        rt.scene.remove(P.horse);
        P.u.pos.x = x; P.u.pos.z = z;
        rt.army.setMounted(P.u, true, P.horse);
        P.mounted = true; P.loose = null; P.mountT = 0.5; P.hspd = 0;
        rt.flags.nf.umaT = rt.t;
      }
    }
  }
  rt.setPhase('pursuit');
  F.pursuit = rt.t;
  // 12/05 クラウドわ（act bot --mobile 581秒）：柵の守りの間に立てた「破れた柵 ◆」の印が追い討ちでも残り、着いても何も起きない行き先に見えた。追い討ちに入ったら外す
  rt.unmark('breach');
  // 11/21 クラウド17（司令塔：段の息継ぎ・軽い型の段の始めと同じ形）：追い討ちに入る時、本人の命を満たして馬場隊の殿へ向かう
  { const me = rt.player?.u; if (me?.alive) me.hp = Math.max(me.hp, me.maxHp || 110); }
  nfFordGuard(rt);
  // 11/19 iMac n-nagashino K340：原隊の寄せ（hara.js）は段3の間しか見ないので、段3が先に終わると崩れの後も原隊が
  //   attack のまま本人を追い、本人が柵の内へ退き続けて虎口・浅瀬まで百秒余り遅れた（act bot 754秒）。崩れと共に原隊も退かせ、
  //   原は内藤と同じく退き口の殿に加わる（nfBaba の haraLate）
  if (ST_HARA.active(rt)) {
    const H = F.shHara, hg = H.g, lord = hg.units.find((u) => u.alive && u.name === '原昌胤');
    H.done = true;
    nfRoutPlain(hg);
    if (lord) { lord.invuln = true; lord.noTarget = true; F.haraLate = lord; }
  }
  try { rt.world.setTime('afternoon'); } catch (e) { /* 光が替えられなくても進む */ }
  rt.army.playFar('sig_nobiki', KATSUYORI, 1);
  // K560・K555：内藤が生きて退く時（naitoLate）に「討死」と言い、殿でまた名乗って来て討死が二度になっていた
  rt.say('使番', F.naitoLate?.alive ? '内藤昌豊が退くぞ！　武田の備が崩れた！' : '内藤昌豊、討死！　武田の備が崩れて退くぞ！', 3.5);
  rt.after(3.8, () => { if (!F.ending) rt.say('使番', '武田勝頼、退きます！　馬場美濃守が殿に残りました！', 3.6); });
  // 11/17 iMac n-nagashino K354（本：docs/books/nagashino_shitaragahara_ateru.md「退き貝」「穴山の陣払い」）：
  //   崩れの刻に武田の退き貝（低い法螺）を一つ。織田方の将が「深追いはするな」と止め、北東の奥の穴山隊が戦わずに陣を払って去る
  rt.after(6, () => {
    if (F.ending || rt.over) return;
    try { sfx('horagai', 0.45); } catch (e) { /* 音が無くても進む */ }
    rt.say('柴田勝家', '武田の退き貝じゃ。追え！　深追いはするな！', 3.4);
  });
  rt.after(11, () => {
    if (F.ending || rt.over) return;
    // 12/23 03:00 UTC クラウド 設楽原の持ち主（act bot --mobile 0245 の POSLOG：崩れの十一秒後 595秒に、この行が馬場の殿の隊（F.rear）へ
    //   move (296,-220) を出していた。殿の隊に穴山の名の侍が混じり、穴山隊と取り違えて殿を南東へ二百m 退かせ、本人は退き口で百秒、馬場を待った）。殿の隊は外す
    const ana = rt.army.groups.find((g) => g.team === SH.tak && g !== F.rear && g.count && !g.routed && g.units.some((u) => u.alive && /穴山/.test(u.name || '')));
    if (ana) { ana.noRout = true; ana.retreatOnly = true; ana.order = 'move'; ana.dest = { x: (ana.anchor?.x ?? 260) + 160, z: (ana.anchor?.z ?? -380) - 120 }; ana.speed = 2.4; ana.focus = null; }
    rt.say('使番', '北東の穴山隊、戦わずに退いております！', 3.4);
  });
  F.katsuyori.retreat(240, 60);
  F.mainHost?.retreat?.(260, 55);
  if (F.katsCamp?.general) { F.katsCamp.general.invuln = true; F.katsCamp.general._crouch = false; }
  // 陣幕は口が南（+z）だけ。北東へ真っ直ぐ退くと東の幕・楯・馬繋ぎに当たり、幕の北東の隅 (437,5) に旗本が詰まる。
  //   幕の内に居る者は口から出し、口の前から東へ回って幕と俵・馬繋ぎ・焚き火の外を通す（11/11 クラウドか）。
  const kc = KATSUYORI;
  const around = [[kc.x, kc.z + 16], [kc.x + 22, kc.z + 20], [kc.x + 32, kc.z - 8]];
  for (const q of [F.katsCamp?.guard, F.katsCamp?.general?.group].filter(Boolean)) {
    q.guard = false; q.stay = false; q.noRout = true; q.retreatOnly = true;
    q.order = 'path'; q.formation = 'column'; q.colW = 2; q.pathIdx = 0;
    const c = q.center?.() || q.anchor || kc;
    const inside = Math.abs(c.x - kc.x) < 8.5 && c.z < kc.z + 6.5;
    q.path = [...(inside ? [[kc.x, kc.z + 2]] : []), ...around, [520, -100], [ESCAPE.x, ESCAPE.z]]; q.dest = null; q.onArrive = (g) => { g.order = 'hold'; };
  }
  const baba = F.jinkeiBound.shitara_baba;
  F.hill.forEach((h, i) => { if (h !== baba && h.army.rout !== 1) rt.after(i * 1.2, () => h.retreat(200, 50)); });
  for (const fc of F.far) if (fc.v !== 2) { fc.v = 2; fc.m.retreat(200, 55); }
  for (const q of F.farReal || []) { q.order = 'move'; q.dest = { x: (q.anchor?.x ?? 128) + 200, z: q.anchor?.z ?? 0 }; q.speed = 2.6; }   // K292：控えの備も東へ退く
  // 11/28 13:40 UTC クラウド設楽原（act bot 携帯 1326：685秒の追い討ちに「崩れた部隊が、また戦っている」★4回＝真田・土屋の控えの備・号令 flee）：
  //   崩れの刻に控えの備を move で退かせるだけだと、後で崩れ（flee）にされても兵は逃げの印が無く、追う織田勢と斬り合った。
  //   退く時から崩れた備として退かせ（nfRoutPlain と同じ・兵は逃げる）、追い討ちの間は下の shFarRoutKeep で逃げの印を保つ
  for (const q of F.farReal || []) if (q.count && !q.routed) { nfRoutPlain(q); q.dest = { x: (q.anchor?.x ?? 128) + 200, z: q.anchor?.z ?? 0 }; q.speed = 2.6; }
  // 12/05 08:00 UTC クラウド 設楽原の持ち主（act bot --mobile 0724「行き先があるのに20秒動かない兵」414秒・追い討ち）：寄せの続く手（k467）と騎馬は
  //   親の寄せが崩れても残り、総崩れの後も北の柵の際 (11,332) で attack のまま柵に詰まっていた。崩れの刻に、退いていない続く手・騎馬も崩れた備として東へ退かせる
  //   （控えの備と同じ shFarRoutKeep で逃げの印を保つ）。馬場の殿・甘利・後備えは別の組なので変えない
  for (const g of F.waveGroups || []) for (const q of [g?.cavalry, ...(g?.k467 || [])]) if (q && q.count && !q.routed && q !== F.rear) { nfRoutPlain(q); (F.shRoutKeep || (F.shRoutKeep = [])).push(q); }
  for (const a of rt.world.armies || []) if (a.team === SH.tak) a.noWake = true;
  // 馬場の殿は退き口の段丘で槍を揃える（初めから北東の段丘に控えていた同じ隊が歩いて出る）
  const R = F.rear;
  // 11/18 クラウド（持ち主）：号令 move では、川べり (40,-200) で斬り合っていた馬場（崩れまで討たれない身）が近くの織田勢へ出たまま退き口へ戻らず、
  //   殿の段丘に馬場が居ないまま殿の段が過ぎた（act bot の跡：馬場 (15〜60,-168〜-204)）。道を進む号令（path）で斬り合いから離れて段丘へ上がる
  R.order = 'path'; R.path = [[NF_REAR.x, NF_REAR.z]]; R.pathIdx = 0; R.dest = null; R.aggro = 0; R.formation = 'yari'; R.speed = 3.4; R.noAI = true; R.noFrontline = true;   // 11/19 クラウド：noAI だけでは前の切れ目（frontline_density の relax）の時に共通の加勢（army_relief）が崩れた甘利の前へ馬場を百m 西へ引き抜いた。11/19：段丘へ上がる途中で頭に連れられ柳田前の東 (52,13) へ寄り戻らない
  // 11/19 クラウド（持ち主）：段丘に着いて hold にした後、大将の頭（ai.js の持ち場の見張り）が要を動かし、馬場が段丘 (113,25) から
  //   川べり (47,-210) へ二百m 余り歩き戻って、本人が追い回し殿の段が三百秒を越えた（act bot 987秒）。着いたら頭から外し、要は段丘の新しい点に
  // 12/27 16:50 UTC クラウド 設楽原の持ち主（act bot --mobile 1627：段丘に着いて hold の十秒後 790秒に、共通の前進（all_out.js の「筋書きが止めた組も
  //   開戦六十秒の後は前へ」）が noAI を外して馬場の殿を attack にし、殿の隊が川を渡って柵の内の奥 (-66,14) まで本人を追い、本人も西へ二百m 連れ出され
  //   渡る段が 甘出719→浅1089 の三百七十秒に延び、殿の段の途中 1309秒で時切れ）。殿は史実で退き口に留まった隊なので noAIFirm を立てる（?k1227bf=0 で前）
  R.onArrive = (q) => { q.order = 'hold'; q.noAI = true; if (K1227BF) q.noAIFirm = true; q.anchor = { x: NF_REAR.x, z: NF_REAR.z }; q.facing = -Math.PI / 2 - 0.4; q.aggro = 6; };
  rt.after(3, () => {
    if (F.ending || !rt.player.u.alive) return;
    sfx('sig_susume', 1);
    rt.after(1.2, () => { if (!F.ending) sfx('toki', 0.7); });
    const viaBreach = F.nf?.exitZ != null;
    rt.banner('進み太鼓', nfExitName(F.nf) + 'を出て、連吾川を渡れ');
    rt.say('組頭', viaBreach ? nfExitName(F.nf) + 'を出よ！　仲間と前の瀬を渡れ！' : '仲間と虎口を出よ！　連吾川を渡れ！', 3.5);
    // 柵の守り手も組も、同じ虎口を通って東へ出る（自分一人で追わない・一5）
    const gz = SB.gates[1] + 4.5;
    // 初めから柵を守っていた槍組・予備・鉄砲組が追う。合図で新しい二十四人を作らず、守備中の死傷も引き継ぐ。
    const out = [...F.spears, ...F.guns.filter((q) => q.anchor.z < 200), ...(rt.squadGroups || [])].filter((q, i, a) => q && a.indexOf(q) === i && nfReady(q));
    F.chaseOut = out;
    out.forEach((q, i) => {
      q.noRout = true; q.focus = null; q.roadColumn = true; q.formation = 'column'; q.colW = 2; q.speed = Math.max(q.speed || 3, 3.6);
      if (q.isPlayerSquad) { q.order = 'follow'; return; }
      // 大宮前の隊を柳田前へ斜めに引くと、三の柵で止まる。最寄りの虎口から奥の道へ回す。
      postRoad(rt, q, { x: SB.x0 + 6, z: gz });
      const approach = q.path || [[SB.x0 + 6, gz]];
      q.order = 'path'; q.pathIdx = 0; q.dest = null;
      // 隊の数で待機地点を遠ざけない。全隊が殿を探す範囲まで進んでから槍を向ける。
      q.path = [...approach, [NF_BANK.x, gz + (i % 2 ? 6 : -6)], [NF_REAR.x - 18 - (i % 2) * 4, NF_REAR.z - 12 + (i % 5) * 6]];
      q.onArrive = (g) => { g.order = 'attack'; g.formation = g.kind === 'gun' ? 'line' : 'yari'; g.roadColumn = false; g.seekRange = 60; g.aggro = 14; g.fire = true; g.holdFire = false; };
    });
    // K561 11/21 クラウド（設楽原の持ち主）：kaito「任務が『柵を出て連吾川を渡れ』になっても味方が柵を出ない」。上の組は本人の近くだけで、
    //   柵のすぐ後ろの名のある将（馬上・名入りの旗）と予備の槍組は持ち場に立ったままだった。進み太鼓で、家康（本陣の大将）を除く将の旗本と
    //   予備も、それぞれ最寄りの虎口から出て連吾川を渡り、向こう岸に並んで東を向く（信長公記：武田の崩れに諸手が追い討ち）。
    //   本人の出る虎口は本人と組が先に抜けるよう十秒おいてから
    const exitZ = F.nf?.exitZ ?? SB.gates[1];
    const outLords = [...(F.frontLords || []).filter((g) => !g.units.some((u) => u.name === '徳川家康')), F.reserve].filter((g) => g && g.count && !g.routed && !out.includes(g));
    F.chaseLords = outLords;
    outLords.forEach((q, i) => {
      const c = q.center?.() || q.anchor;
      const g0 = SB.gates.reduce((b, z) => (Math.abs(z - c.z) < Math.abs(b - c.z) ? z : b), SB.gates[0]);
      const wait = Math.abs(g0 - exitZ) < 30 ? 10 : 1 + i * 0.8;
      rt.after(wait, () => {
        if (F.ending || !q.count || q.routed) return;
        q.stay = false; q.noRout = true; q.focus = null; q.speed = Math.max(q.speed || 3, 3.4);
        if (K1219FG) q._fjGo = true;   // 下の K808_OUT の訳と同じ（武将に付ける共通の動きが虎口回りの道を上書きしない）
        postRoad(rt, q, { x: SB.x0 + 6, z: g0 + 4.5 });
        const approach = q.path || [[SB.x0 + 6, g0 + 4.5]];
        const bz = g0 + 4.5 + Math.max(-50, Math.min(50, c.z - g0)) * 0.6;
        q.order = 'path'; q.pathIdx = 0; q.dest = null;
        q.path = [...approach, [rengoX(g0) + 3, g0 + 4.5], [rengoX(bz) + 14, bz]];
        q.onArrive = (g) => { g.order = 'hold'; g.anchor = { x: rengoX(bz) + 14, z: bz }; g.facing = Math.PI / 2; g.formation = 'line'; g.roadColumn = false; g.aggro = 10; g.seekRange = 25; };
      });
    });
    // 12/08 kaito 12/04⑤「『柵を出て連吾川を渡る』で味方が柵を出ない→全軍が柵を出て一気に攻めに転じる大軍の動き」：
    //   上の組と将の旗本の外の、柵の内に構える織田・徳川の備（柵の鉄砲衆・後備え・控え）も、それぞれ最寄りの虎口（破れ目があれば破れ目）から出て
    //   連吾川を渡り、向こう岸から東の武田へ攻めかかる。本陣（家康・信長・信忠）は残す。一度に詰まらないよう、一・二秒ずつずらす。?k808=0 で前
    if (K808_OUT) {
      const done = new Set([...out, ...outLords]);
      const gates = [...SB.gates.map((z) => z + 4.5), ...(F.kiba?.breaches || [])];
      const rest = rt.army.groups.filter((q) => q.team === SH.oda && !done.has(q) && !q.isPlayerSquad && !q.honjin && !q.civ && !q.routed && q.count >= 4 &&
        !q.units.some((u) => /徳川家康|織田信長|織田信忠/.test(u.name || '')) && (() => { const c = q.center?.(); return c && c.x < SB.x0 + 1 && c.x > SB.x0 - 90; })());
      F.chaseAll = rest;
      const sendOut = (q, i) => {
        // 12/19 19:05 同じ持ち主（act bot 1858 の 602秒★★「塙の後備え 二」五人が (2,102) で move のまま重なる）：出る番（四秒＋一・二秒ずつ）を待つ間も
        //   fujinMoves が武将の後を追わせ柵に塞がれていた。番を待つ間は武将に付けず、その場で構えて待つ。?k1219fg=0 で前
        if (K1219FG && !q._fjGo && q._fjR) { q._fjGo = true; q._fjMoving = false; q.order = 'hold'; q.dest = null; q.path = null; q.onArrive = null; const c0 = q.center?.(); if (c0) q.anchor = { x: c0.x, z: c0.z }; }
        rt.after(4 + i * 1.2, () => {
          if (F.ending || !q.count || q.routed) return;
          const c = q.center?.() || q.anchor; if (!c) return;
          const g0 = gates.reduce((b, z) => (Math.abs(z - c.z) < Math.abs(b - c.z) ? z : b), gates[0]);
          q.stay = false; q.noRout = true; q.focus = null; q.holdFire = false; q.speed = Math.max(q.speed || 3, 3.6); q.roadColumn = true; q.formation = 'column'; q.colW = 2;
          // 12/19 18:50 UTC クラウド 設楽原の持ち主（act bot --mobile 1832-2 の 900秒★★「池田の後備え 一 十四人が (2,89) で号令 move・行き先無のまま一点に重なる」）：
          //   布陣図の武将に付けた塊は、fujinMoves が〇・五秒ごとに武将の居る所へ真っすぐ歩けを出し直し、ここで付けた虎口回りの道を上書きして二の柵に塞がれていた。
          //   虎口へ回した備は武将に付ける動きから外す（_fjGo＝前へ出た備・以後持ち場へ戻さない）。?k1219fg=0 で前
          if (K1219FG) q._fjGo = true;
          postRoad(rt, q, { x: SB.x0 + 6, z: g0 });
          const approach = q.path || [[SB.x0 + 6, g0]];
          const bz = g0 + Math.max(-40, Math.min(40, c.z - g0)) * 0.5;
          q.order = 'path'; q.pathIdx = 0; q.dest = null;
          q.path = [...approach, [rengoX(g0) + 3, g0], [rengoX(bz) + 24, bz]];
          q.onArrive = (g) => { g.order = 'attack'; g.formation = g.kind === 'gun' ? 'line' : 'yari'; g.roadColumn = false; g.seekRange = 80; g.aggro = 18; g.fire = true; g.holdFire = false; };
        });
      };
      rest.forEach(sendOut);
      // 12/19 21:10 UTC クラウド 設楽原の持ち主（act bot --mobile 2058-2 の 683秒★★「池田の後備え 一 七人が (1,95) で move のまま重なる」・POSLOG）：
      //   追い討ちの後に、枠を空ける片付け（fujin_place.js freeRoom・releaseFar）で取っておきへ戻した布陣の備が、本人が近づくと新しい組として立ち直り、
      //   _fjGo の無いまま布陣の動き（武将に付ける歩け）に戻って柵の内で行き来し重なった。追い討ちの間は二秒ごとに、立ち直った柵の内の備も同じく虎口から出す。?k1219rg=0 で前
      if (K1219RG) {
        const seen = new Set(rest); let n = rest.length;
        const watch = () => {
          if (F.ending) return;
          for (const q of rt.army.groups) {
            if (seen.has(q) || q.team !== SH.oda || !q._fjR || q._fjGo || q.isPlayerSquad || q.honjin || q.civ || q.routed || !(q.count >= 4)) continue;
            if (q.units.some((u) => /徳川家康|織田信長|織田信忠/.test(u.name || ''))) continue;
            const c = q.center?.(); if (!c || c.x >= SB.x0 + 1 || c.x <= SB.x0 - 90) continue;
            seen.add(q); F.chaseAll.push(q);
            q._fjGo = true; q._fjMoving = false; q.order = 'hold'; q.dest = null; q.path = null; q.onArrive = null; q.anchor = { x: c.x, z: c.z };
            sendOut(q, (n++ % 4) - 3);   // 一秒〜四秒ずらして出す（sendOut は 4＋i×1.2 秒後）
          }
          // 12/27 08:05 UTC クラウド 設楽原の持ち主（act bot --mobile 0739 の 769秒★★「池田の後備え 二」九人が (3,85) で号令 move・行き先4m のまま一点に重なる）：
          //   柵の内に残った織田方の備が、虎口へ回されずに（_fjR の無い組・_fjGo の後に他の下知で move に戻った組）四m 先の行き先へ寄り合ったまま動かない。
          //   追い討ちの間は二秒ごとに、柵の内で move のまま六秒動かない備を、一度だけ同じく虎口から出す。数・強さは同じ。?k1227ik=0 で前
          if (K1227IK) for (const q of rt.army.groups) {
            if ((K1228IK ? (q._shIkN || 0) >= 3 || q._shIkT > rt.t : q._shIk) || q.team !== SH.oda || q.isPlayerSquad || q.honjin || q.civ || q.routed || !(q.count >= 4) || q.order !== 'move' || q === F.chaseAid || q === F.chaseAid0) continue;
            if (q.units.some((u) => /徳川家康|織田信長|織田信忠/.test(u.name || ''))) continue;
            const c = q.center?.(); if (!c || c.x >= SB.x0 + 1 || c.x <= SB.x0 - 90) { q._shIkP = null; continue; }
            const P = q._shIkP; if (!P || Math.hypot(P.x - c.x, P.z - c.z) > 1.5) { q._shIkP = { x: c.x, z: c.z, t: rt.t }; continue; }
            if (rt.t - P.t < 6) continue;
            q._shIk = true; q._shIkN = (q._shIkN || 0) + 1; q._shIkT = rt.t + 12; q._shIkP = null; if (!seen.has(q)) { seen.add(q); F.chaseAll.push(q); }
            q._fjGo = true; q._fjMoving = false; q.order = 'hold'; q.dest = null; q.path = null; q.onArrive = null; q.anchor = { x: c.x, z: c.z };
            sendOut(q, (n++ % 4) - 3);
          }
          rt.after(2, watch);
        };
        rt.after(6, watch);
      }
    }
    // 12/08 kaito 12/04「長篠城から出る追い討ち」：鳶ヶ巣山が落ちて囲みが解けた長篠城から、奥平信昌の城兵が打って出て、退く武田の背を突く（信長公記・三河物語）。
    //   城（NAGASHINO_NEAR）から退き口へ向かう道の東から、奥平の手（将1・鉄砲・槍）が西へ押して来て、逃げる武田へ攻めかかる。城の守兵が立っていれば城から出す。?k808=0 で前
    if (K808_OUT && !SH.flip) rt.after(8, () => {
      if (F.ending) return;
      const keep = F.nagaNear?.keep;
      if (keep?.count) { keep.fixed = false; keep.stay = false; keep.order = 'path'; keep.pathIdx = 0; keep.dest = null; keep.path = [[NF_REAR.x + 60, NF_REAR.z + 30]]; keep.onArrive = (g) => { g.order = 'attack'; g.seekRange = 90; g.aggro = 30; }; }
      const at = { x: NF_REAR.x + 140, z: NF_REAR.z + 70 };
      const n = isTouch ? 5 : 9;
      const q = allyGroup(rt, { faction: 'tokugawa', name: '奥平信昌の城兵（長篠城から打って出る）', noRetinue: true, fullStrength: true, noGuard: true, anchor: at, facing: -Math.PI / 2, width: 4, order: 'path', aggro: 24,
          // 12/12 10:50 UTC クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似で 568秒に城兵八人を一コマで組み 34ms）：将だけその場・残りは一コマ二人ずつ（城の東 百四十m 先で見えない）。数・並びは同じ。?k1212oq=0 で前
          ...(typeof location !== 'undefined' && /[?&]k1212oq=0/.test(location.search) ? {} : { queue: 'rest' }) },
        [{ type: 'samurai', n: 1, o: { name: keep?.count ? '奥平勝次' : '奥平信昌', horse: false } }, { type: 'gun', n: isTouch ? 2 : 4 }, { type: 'ashigaru', n }]);
      if (!q) return;
      q.noRout = true; q.speed = 3.6; q.formation = 'column'; q.colW = 2; q.pathIdx = 0; q.dest = null;
      q.path = [[NF_REAR.x + 70, NF_REAR.z + 34], [NF_REAR.x + 20, NF_REAR.z + 8]];
      q.onArrive = (g) => { g.order = 'attack'; g.formation = 'yari'; g.seekRange = 90; g.aggro = 30; g.fire = true; g.holdFire = false; };
      F.castleOut = q;
      rt.say('物見', '長篠城の奥平殿が出撃！　武田の背を突いております！', 3.5);
    });
  });
}
// 11/18 23:40 クラウド（設楽原の持ち主）：崩れの後、虎口を出て連吾川を渡り退き口まで二百m 近くを敵の居ない道で歩き、
//   追い討ちの段の討ち取りが0〜2だった（act bot「斬り合う相手が少ない」・連絡帳 23:02「本人の歩く道に本物の寄せ手を一組」）。
//   長篠の退き口では甘利信康らが踏み止まって討死した（信長公記・甲陽軍鑑）。渡った岸から退き口への道に、甘利の手の退き残り
//   （将1・侍2・足軽9）を置き、本人が四十m に来るまでは控え（討たれない）、来たら瀬の際で槍を合わせに来る。上限（realCap）の内で足す。
function nfFordGuard(rt) {
  const F = rt.flags, cap = rt.def.realCap ?? 250, EX = nfExit(F.nf);
  const dx = NF_REAR.x - EX.bank.x, dz = NF_REAR.z - EX.bank.z, dl = Math.hypot(dx, dz) || 1;
  const at = { x: EX.bank.x + dx / dl * 20, z: EX.bank.z + dz / dl * 20 };
  let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
  // 12/05 07:50 UTC クラウド 設楽原の持ち主（act bot --mobile 3本とも「斬り合う相手が少ない」・討ち取り4〜6）：携帯は上限250 に柵の本物が入り、
  //   逃げる武田だけ外しても空かず、甘利の退き残りが一度も立たなかった（跡に「甘」が無い・崩→殿近の百m 余りを敵無で歩いた）。
  //   退き口の後備え（nfRearBack）と同じ外し方：本人と瀬の両方から百m より先の名無しの兵（逃げる者から）を外して空ける。柵の守り keepReal は外さない
  // 12/05 07:58：甘利が立った回（act bot 0734）で本人が瀬で甘利の十二人に囲まれ倒れた（受けた傷の百十が甘利隊）→携帯は将1・侍1・足軽5 の七人
  const NA = isTouch ? 5 : 9, NS = isTouch ? 1 : 2, NG = 1 + NS + NA;
  if (live + NG > cap) {
    const P = shMe(rt).pos, far = [], keepG = new Set([...(F.chaseOut || []), ...(F.spears || []), ...(F.guns || [])]);
    for (const u of rt.army.units) { if (u.alive && !u.gone && shVis(rt, u.pos)) continue; if (!u.alive || u.gone || u.isPlayer || u.name || u.isSub || u.type === 'busho' || u.isStruct || u.civ || u.keepReal) continue; const d = Math.min(Math.hypot(u.pos.x - P.x, u.pos.z - P.z), Math.hypot(u.pos.x - at.x, u.pos.z - at.z)); if (d > 100 || d > 80 && u.group && !u.group.isPlayerSquad && !keepG.has(u.group) || u.team === SH.tak && u.fleeing && d > 60) far.push([d + (u.fleeing ? 1000 : 0), u]); }
    far.sort((a, b) => b[0] - a[0]);
    for (const [, u] of far.slice(0, live + NG - cap)) { try { rt.army.despawn(u); live--; } catch (e) { /* 外せなければ次へ */ } }
  }
  // 12/05 09:10 UTC：act bot 0845 で外した後も 258/250 で甘利が立たなかった（百m 先の名無しが足りない）→本人の組・追う組でない兵は八十m 先から外す
  SH_TL['甘数'] = `${live}/${cap}`;
  if (live + NG > cap) return;
  // 12/12 13:30 UTC クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似で 641.6秒に甘利隊の六人を一コマで組み 22ms）：甘利だけその場・残りは一コマ二人ずつ
  //   （瀬の控えで本人の六十m 外）。後から組む兵にも控えの印（討たれず狙われない・上限で外さない）を付け、打ち掛かった後なら傷んだ手にそろえる。数・並び・強さは同じ。?k1212aq=0 で前
  const AQ = !(typeof location !== 'undefined' && /[?&]k1212aq=0/.test(location.search));
  const amaMark = (g) => { for (const u of g.units) { u.keepReal = true; if (g.sent) { if (u._amaHurt) continue; u._amaHurt = true; u.invuln = false; u.noTarget = false; u.hp = Math.min(u.hp, u.maxHp * (u.type === 'busho' ? 0.7 : 0.55)); } else { u.invuln = true; u.noTarget = true; } } };
  const q = shBlackArmy(() => enemyGroup(rt, { faction: 'takeda', name: '甘利信康隊', fixed: true, noGuard: true, anchor: at, facing: Math.atan2(-dx, -dz), fleeDir: { x: dx / dl, z: dz / dl }, aggro: 6, width: 10, formation: 'yari', morale: 70,
      ...(AQ ? { queue: 'rest', onFull: amaMark } : {}) },
    [{ type: 'busho', n: 1, o: { name: '甘利信康', flag: 'takeda' } }, { type: 'samurai', n: NS, o: { flag: 'takeda' } }, { type: 'ashigaru', n: NA, o: { flag: 'takeda' } }]));
  for (const u of q.units) { u.invuln = true; u.noTarget = true; u.keepReal = true; }
  q.order = 'hold'; q.noAI = true; q.noFrontline = true;   // 11/19：大将の頭（ai.js）が控えの間に要を動かし、甘利が渡る前の西の虎口 (14,23) まで来ていた
  q.fordHome = { x: at.x, z: at.z };
  F.fordGuard = q;
}
// 11/19 クラウド（設楽原の持ち主）：act bot の一回で、控えの甘利隊が本人の来る前に attack になって瀬を離れ、柵の内へ西へ入り、
//   本人がその足軽と斬り合いながら柳田前から五百m 西（-475,-102）まで流され、渡りが1078秒まで遅れた（任務札が百秒以上変わらない）。
//   瀬（fordHome）に繋ぐ：控えの間は毎回 hold と持ち場へ戻し、出た後も本人が瀬から五十五m より離れたら持ち場へ戻る
const SH_OUT4 = !(typeof location !== 'undefined' && /[?&]shout4=0/.test(location.search));
const K1223AD = !(typeof location !== 'undefined' && /[?&]k1223ad=0/.test(location.search));
const K1224AMA = !(typeof location !== 'undefined' && /[?&]k1224ama=0/.test(location.search));
const SH_AMA2 = !(typeof location !== 'undefined' && /[?&]shama2=0/.test(location.search));
function nfFordTick(rt) {
  const F = rt.flags, q = F.fordGuard;
  if (!q || !q.count) return;
  const p = shMe(rt).pos, a = q.fordHome || q.anchor, d = Math.hypot(p.x - a.x, p.z - a.z);
  // 12/05 20:50 UTC クラウド 設楽原の持ち主（act bot --mobile 2034・2035・2035-2：虎→渡 99〜291秒）：甘利は本人が柳田前の口を出た所（瀬の西 x14〜21・瀬の印から二十五m 余り）で
  //   打ち掛かり、川を西へ越えて本人を柵の間 (9,-15) まで押し戻し、柵の間で二百秒斬り合い続けた（討ち取りは一分に一人ほど）。
  //   甘利は瀬で食い止める隊なので、本人が瀬の印の十二m 手前より西に居る間は出ず、出た後も本人がそこより西へ戻れば瀬の持ち場へ帰る（?shama2=0 で前）
  const fx = nfExit(F.nf).ford.x - 12, west = SH_AMA2 && !SH.flip && p.x < fx;
  if (q.sent) {
    // 12/23 10:55 UTC クラウド 設楽原の持ち主（act bot --mobile 1042：殿の段 774〜934秒、馬場と一騎打ちの間に甘利信康（名のある将は輪に入らない）と
    //   その侍が本人を背と横から斬り続け、囲み十一人で倒れた・受けた傷 馬場隊187 甘利隊69）：馬場と一騎打ちの間、甘利の手は持ち場で控え、本人を的にしない（?k1223ad=0 で前）
    if (K1223AD && rt.army.duel?.foe && rt.army.duel.foe === shBaba(rt)) {
      if (q.order !== 'hold' || q.aggro) { q.order = 'hold'; q.focus = null; q.anchor.x = a.x; q.anchor.z = a.z; q.aggro = 0; for (const u of q.units) if (u.alive) { u.target = null; u.atk = null; } }
      return;
    }
    // 12/24 15:00 UTC クラウド 設楽原の持ち主（act bot --mobile 1447：浅511→渡661）：本人が瀬の西へ退いて甘利が hold に戻っても、兵は本人を追って
    //   川を越え柵の内 (10,-12) まで六十m 下り、本人を (1,-41) まで押し続けた（hold は持ち場へ帰らない）。瀬から二十m より離れた甘利の隊は、
    //   敵に構わず瀬の持ち場へ歩いて帰り（move）、着いてから hold（?k1224ama=0 で前）
    if (K1224AMA && (d > 75 || west) && q.order !== 'move' && (() => { const c = q.center(); return Math.hypot(c.x - a.x, c.z - a.z) > 20; })()) {
      q.order = 'move'; q.dest = { x: a.x, z: a.z }; q.focus = null; q.aggro = 0; q.speed = q.speed || 3;
      for (const u of q.units) if (u.alive) { u.target = null; u.atk = null; }
      q.onArrive = (gg) => { gg.onArrive = null; gg.dest = null; gg.order = 'hold'; gg.anchor.x = a.x; gg.anchor.z = a.z; gg.aggro = 6; };
      return;
    }
    if (q.order === 'move') { if (d <= 60 && !west) { q.onArrive = null; q.dest = null; q.order = 'attack'; q.seekRange = 60; q.aggro = 18; } return; }
    if ((d > 75 || west) && q.order !== 'hold') { q.order = 'hold'; q.focus = null; q.anchor.x = a.x; q.anchor.z = a.z; q.aggro = 6; for (const u of q.units) if (u.alive) u.target = null; }
    else if (d <= 60 && !west && q.order === 'hold') { q.order = 'attack'; q.seekRange = 60; q.aggro = 18; }
    // 12/05 09:05 UTC：打ち掛かった甘利の隊は後ろの味方の列へ向かい、本人とすれ違って討ち取り0（act bot 0838）。本人が四十m 内の間は本人を的に
    if (q.order === 'attack' && !SH.flip) { const me = rt.player.u; q.focus = d <= 60 && me.alive ? me : null; }
    return;
  }
  if (q.order !== 'hold' || Math.hypot(q.anchor.x - a.x, q.anchor.z - a.z) > 1) { q.order = 'hold'; q.focus = null; q.anchor.x = a.x; q.anchor.z = a.z; }
  // 12/05 09:15 UTC：四十m では馬で来た本人が甘利の脇を抜けた後に打ち掛かり、追い付けなかった（act bot 0849）→六十m で出て道を塞ぐ
  if (d > 60 || west) return;
  q.sent = rt.t;
  // 退き残りは傷んだ手（馬場の殿と同じ）：瀬で十四人に一度に囲まれ本人が倒れた（act bot 575秒）
  for (const u of q.units) { u._amaHurt = true; u.invuln = false; u.noTarget = false; u.hp = Math.min(u.hp, u.maxHp * (u.type === 'busho' ? 0.7 : 0.55)); }
  q.defMult = 0.7;
  // 12/05 08:55 UTC クラウド 設楽原の持ち主（act bot --mobile 0827：討ち取り6・「斬り合う相手が少ない」）：甘利の八人は打ち掛かって二十秒で三人に減り、
  //   脇を固めた槍組が討ち尽くして本人の討ち取りは0（甘利も味方が討った）。味方の刃には三倍固く（defMultNpc）、本人の刃はそのまま
  q.defMultNpc = 3;
  q.order = 'attack'; q.focus = SH.flip ? null : rt.player.u; q.seekRange = 60; q.aggro = 18;
  rt.say('甘利信康', '御屋形様が退くまで、瀬で敵を食い止めよ！', 3);
  // 11/19 クラウド持ち主：act bot（0143）で甘利の十二人が瀬で本人一人に打ち掛かり、bot は囲まれて下がり続け、
  //   追い討ちの段 350 秒で本人の討ち取り0（甘利は後から来た味方が討った）。甘利が出たら、本人の九十m 内の槍組も瀬へ打ち掛かり脇を固める
  for (const g of F.spears || []) {
    if (!g || g.routed || !g.count || g.order === 'path') continue;
    const c = g.center();
    if (Math.hypot(c.x - p.x, c.z - p.z) > 90) continue;
    g.roadColumn = false; g.formation = 'yari'; g.order = 'attack'; g.focus = null; g.seekRange = 45; g.aggro = 14;
    g.anchor = { x: a.x, z: a.z };
  }
}
// 11/22 クラウド 設楽原の持ち主（K582・act bot 0329-2 711秒の倒れ）：馬場が連吾川の南 (42,-205) で斬り合いに引かれたまま、殿の段で退き口へ毎秒二m 足らずで戻り
//   （591秒 (60,-159)→631秒 (81,-81)）、本人が退き口で後備えと百十秒斬り合って倒れた（馬場が来ず決着しない）。
//   渡る段と殿の段の間に一度だけ、本人から六十m より遠い（見えない）所に馬場が居て、退き口から七十m より遠く、斬り合っていなければ、
//   退き口の東十二m（殿の構えの後ろ）へ移す（本能寺の並べ直しと同じ warpedOnce：見えない所で一度だけ移した印）
// 11/22 04:50 クラウド 設楽原の持ち主（K582・act bot 0426）：馬場の行き先が渡る段は 'path' の隊の持ち場（川べりの南）、殿の段は名のある将の単騎の退き
//   （army_think の K468・u._loneTo：隊が三人以下なら近くの八人より多い味方の隊の後ろへ）で川べりの武田の隊 (49,-190) へ送られ、退き口へ来なかった。
//   退き口から十二m より遠い間は筋書きが行き先を握る（u.officerHold・岩石城と同じ手：三m 内の敵とだけ打ち合い、他は退き口へ）。
//   ただし本人が退き口の九十m 内に居て馬場の四十五m 内なら握らない（0434 の試し：退き口の南で本人と馬場の一行が出会い頭に斬り合い、2本とも倒れた）
function shBabaHold(rt) {
  const baba = shBaba(rt); if (!baba?.alive) return;
  const P = shMe(rt).pos, far = Math.hypot(baba.pos.x - NF_REAR.x, baba.pos.z - NF_REAR.z) > 12;
  const meet = Math.hypot(P.x - NF_REAR.x, P.z - NF_REAR.z) < 90 && Math.hypot(P.x - baba.pos.x, P.z - baba.pos.z) < 45;
  if (far && !meet) { if (!baba.officerHold?.sh) baba.officerHold = { sh: true, to: { x: NF_REAR.x, z: NF_REAR.z } }; baba._loneTo = null; }
  else if (baba.officerHold?.sh) baba.officerHold = null;
}
function shBabaWarp(rt) {
  const F = rt.flags; if (F.shBabaWarped) return;
  const baba = shBaba(rt); if (!baba?.alive) return;
  const P = shMe(rt).pos, tx = NF_REAR.x + 12, tz = NF_REAR.z;
  if (Math.hypot(baba.pos.x - NF_REAR.x, baba.pos.z - NF_REAR.z) < 70) return;
  if (Math.hypot(baba.pos.x - P.x, baba.pos.z - P.z) < 60 || Math.hypot(tx - P.x, tz - P.z) < 60) return;
  if (K1226NV && (shVis(rt, baba.pos) || shVis(rt, { x: tx, z: tz }))) return;   // 12/26：六十m の外でも霧の手前で映る馬場（と移す先）は移さない（一番の禁止「映る兵が消える」・?k1226nv=0 で前）
  if (rt.army.nearestEnemy(baba, 8) && Math.hypot(baba.pos.x - NF_REAR.x, baba.pos.z - NF_REAR.z) < 90) return;   // 九十m より遠ければ斬り合い中でも移す（0339：味方の攻めの組に南で留められ続けた）
  F.shBabaWarped = true;
  baba.pos.x = tx; baba.pos.z = tz; baba.pos.y = rt.world.heightAt(tx, tz); baba.warpedOnce = true;
  if (baba.mv) { baba.mv.x = 0; baba.mv.z = 0; } if (baba.vel) { baba.vel.x = 0; baba.vel.z = 0; }
  baba.moveTo = null; baba.target = null;
}
// 12/26 クラウド 設楽原の持ち主（kaito 12/25 一番の禁止「映っている兵が近づくと消える」）：殿の段の頭で、退いた内藤・原を despawn→spawn で殿の隊へ出し直していた＝本人に映っていれば目の前で消えて退き口に湧く。
//   → 同じ直しが枝 claude/shitara-sd-1225（bf・関所の列）に有るので main の分は外した。ここの K1226NV は shBabaWarp（馬場を移す一度の手）の見え方の守りだけに使う（?k1226nv=0 で前）
const K1226NV = !/[?&]k1226nv=0\b/.test(globalThis.location?.search || '');
function nfBaba(rt) {
  const F = rt.flags, R = F.rear;
  for (const u of R.units) { u.invuln = false; u.noTarget = false; if (u.type !== 'busho') u.hp = Math.min(u.hp, u.maxHp * 0.55); }
  R.defMult = 0.7;
  R.dmgMultPlayer = 0.45;   // 11/29 00:50 クラウド設楽原：0.6 では act bot --mobile 0038 で殿の鉄砲の一発39と足軽に退きながら囲まれ倒れた（655秒）・0.45 でも 0047 で一発32の鉄砲二つと足軽に十七秒で倒れた（738秒）→0.45（段の初めの shRoutBlunt の殿の倍も同じ 0.45 に揃えた）。11/22 クラウド 設楽原の持ち主（試し）：馬場が退き口へ来るようにした後、馬場と供回りに囲まれ act bot 3本とも倒れた（0434・0443）。本人に当たる刃だけ六割
  R.noRout = true; R.aggro = 6; R.order = 'hold'; R.noAI = true; R.noFrontline = true; R.anchor = { x: NF_REAR.x, z: NF_REAR.z }; R.onArrive = null; F.nf.babaN0 = nfRearReady(rt);   // 11/19：殿の段は段丘の点で構える（頭に要を動かさせない）
  rt.say('組頭', '馬場隊が退き口を守るぞ！　仲間と槍で突け！', 3.5);
  for (const q of [...F.spears, ...F.guns]) if (q.order !== 'path' && q.center().x > SB.x0 + 4) { q.order = 'attack'; q.seekRange = 60; q.aggro = 14; }
  // 退いた内藤（段3の終わり・F.naitoLate）は、遠くを逃げる者を外し、馬場の殿の隊（退き口に構える）に加わって並ぶ
  if (F.naitoLate) {
    const old = F.naitoLate; F.naitoLate = null;
    const wasAlive = old.alive;   // K560：退く途中で討たれた内藤は殿に出し直さない（討った将が生き返らない）
    if (old.alive) { try { rt.army.despawn(old); } catch (e) { old.alive = false; } }
    if (wasAlive) try { rt.army.spawn(R, [{ type: 'busho', n: 1, o: { name: '内藤昌豊', flag: '内藤の胴赤' } }]); } catch (e) { /* 出せなければ内藤なしで殿 */ }
    F.naitoRear = R.units.find((u) => u.alive && u.name === '内藤昌豊') || null;
    if (F.naitoRear) F.naitoRear.keepReal = true;
  }
  // 退いた原昌胤（hara.js の haraLate）も同じく殿の隊に加わる
  if (F.haraLate) {
    const old = F.haraLate; F.haraLate = null;
    const wasAlive = old.alive;
    if (old.alive) { try { rt.army.despawn(old); } catch (e) { old.alive = false; } }
    if (wasAlive) try { rt.army.spawn(R, [{ type: 'busho', n: 1, o: { name: '原昌胤', flag: 'takeda' } }]); } catch (e) { /* 出せなければ原なしで殿 */ }
    F.haraRear = R.units.find((u) => u.alive && u.name === '原昌胤') || null;
    if (F.haraRear) F.haraRear.keepReal = true;
  }
  nfRearBack(rt);
  if (K1226OT) nfChaseAid(rt);
}
// 12/26 21:50 UTC クラウド 設楽原の持ち主（台帳 12/26 20:15 の行の次の手）：殿の段で本人の十五m 内の味方が0〜2のまま、馬場隊に囲まれて倒れた／時切れた。
//   その頃の味方の備は一つずつ一〜四人に減っていて、寄せても数が無い。史実の追い討ちは織田・徳川の大軍が殿へ押し寄せた形（信長公記：馬場美濃守の殿を追い詰めて討つ）。
//   渡り終えた時に、本人の後ろ（浅瀬の側・二十二m）に新しい追い手の槍組（侍2・足軽8／携帯 侍1・足軽6）を出し、本人と一緒に退き口へ押す（nfRearPress が十秒ごとに本人の横へ寄せる）。
//   敵の数・強さ・勝ちの決まりは同じ。上限に当たれば、画面の外か霧の奥の遠い名無しから外して空ける（映る兵は外さない）。?k1226ot=0 で前
const K1226OT = !/[?&]k1226ot=0\b/.test(globalThis.location?.search || '');
// 12/26 22:40 UTC クラウド 設楽原の持ち主（act bot --mobile 2235 の POSLOG：槍組は湧いた時の七人から一人も本人の十五m 内に入らず（ot7/0→0）、
//   本人は退き口へ駆けて槍組は中ほどの要に残り、殿の段の百八十秒で本人の討は一つだけ＝『斬り合う相手が少なくて退屈』）：
//   湧いた後は二秒ごとに本人の三m 背（退き口と逆の側）を要にして、本人の脇で殿と槍を合わせる（枝 shitara-1226 の rb と同じ寄せ方）。数・強さ・勝ちの決まりは同じ。?k1226oh=0 で前
const K1226OH = !/[?&]k1226oh=0\b/.test(globalThis.location?.search || '');
function nfChaseAidTick(rt) {
  const F = rt.flags, me = shMe(rt);
  // 12/27 07:50 UTC クラウド 設楽原の持ち主（台帳 12/27 07:25 の行の次の手：act bot 0654 で槍組は本人の十五m 内に七人付いた後、二十秒ほどで減り切り（709秒 ot0）、
  //   殿の段の残りを本人がまた一人で戦った）：史実の追い討ちは織田・徳川の大軍が次々と殿へ押し寄せた形（信長公記）。一組目が二人以下になり、馬場がまだ生きていれば、
  //   一度だけ後続の一組（同じ数・強さ・同じ湧かせ方＝本人の脇の霧の奥か画面の外）を出す。敵の数・強さ・勝ちの決まりは同じ。?k1227w2=0 で前
  if (K1227W2 && me?.alive && F.chaseAid && !F.chaseAid2 && (F.chaseAid.count <= 2 || F.chaseAid.routed) && shBaba(rt)?.alive && rt.flags.nf?.step !== 6) {
    F.chaseAid0 = F.chaseAid; F.chaseAid = null; SH_TL['槍湧1'] = SH_TL['槍湧']; nfChaseAid(rt);
    if (F.chaseAid) { F.chaseAid2 = F.chaseAid; F._shOhT = 0; SH_TL['槍湧2'] = SH_TL['槍湧']; } else F.chaseAid = F.chaseAid0;
  }
  const q = F.chaseAid;
  if (!K1226OH || !q || !me?.alive || !q.count || q.routed || (F._shOhT || 0) > rt.t) return;
  F._shOhT = rt.t + 2;
  const p = me.pos, dx = p.x - NF_REAR.x, dz = p.z - NF_REAR.z, d = Math.hypot(dx, dz);
  if (d <= 3) return;
  q.anchor = { x: p.x + dx / d * 3, z: p.z + dz / d * 3 }; q.dest = null; q.path = null;
  q.stay = false; q.order = 'attack'; q.seekRange = 18;
  // 12/26 23:50 UTC 同じ持ち主（act bot --mobile 2335 の POSLOG：要を二秒ごとに本人の背へ置いても、槍組の要は湧いた所 (-3,74) に戻り続け、七人は浅瀬の西で動かず討たれた）：
  //   隊列のまま運ぶ所（army_groups.js glideHold）が、四m より飛んだ要を元の所へ戻して駆け足で運ぶが、兵が付いて来ない間は運ばない。
  //   もう一つの根（POSLOG_X で要を書いた所を数えた 2348）：全力の下知（all_out.js ⑨ 持ち場へ戻る後ずさりを止める）が、浅瀬の西で斬り合う槍組の要（本人の背）を
  //   『今の所より敵から遠い』として毎回今の所へ書き戻していた。追い討ちの槍組は隊列の運びを外し（noGlide）、⑨ も外して（stayFirm・stay の無い組では他に効かない）、
  //   本人の背の要へそのまま駆けさせる。数・強さは同じ。?k1227ng=0 で前
  //   三つ目の根（2359：要を書き換えた所を Proxy で数えた）：段取りの下知を総大将の使番で運ぶ所（script_orders.js）が、二秒ごとの新しい要を使番に持たせ直しては
  //   要を前の値へ書き戻し、使番は遠い本陣から着かずに槍組は湧いた所の要のまま。追い討ちの槍組は本人の脇の組頭が自ら下知する隊（directOrders）にする
  if (K1227NG) { q.noGlide = true; q._glideTo = null; q.stayFirm = true; q.directOrders = true; q.dispatch = null; }
  // 12/27 06:55 UTC クラウド 設楽原の持ち主（台帳 12/27 05:50 の行の次の手：act bot 0535 の跡で徒歩の槍組は本人の十五m 内に一度も入らず、
  //   兵の一人ずつが自分の十八m 内の脇の敵へ散って殿の兵と別に斬り合い減った＝要は本人の背でも、斬り合う相手は兵ごとの近い敵）：
  //   二秒ごとに、本人の十五m 内で一番近い敵（逃げる者・狙えない者は除く）を組の的（focus）にする。的を持つ組は皆その敵へ寄り、
  //   三.五m 内に迫った敵とだけ先に打ち合う（army_think の focus の決まり）＝槍組は本人の斬り合いへ集まる。的が無ければ前の通り本人の背の要。数・強さは同じ。?k1227fc=0 で前
  if (K1227FC) {
    let best = null, bd = 15;
    rt.army.forNear(p.x, p.z, 15, (o) => {
      if (!o.alive || o.team === me.team || o.fleeing || o.noTarget || o.gone || o.isStruct || o.civ || o.duelW) return;
      const dd = Math.hypot(o.pos.x - p.x, o.pos.z - p.z); if (dd < bd) { bd = dd; best = o; }
    });
    q.focus = best;
  }
}
const K1227FC = !/[?&]k1227fc=0\b/.test(globalThis.location?.search || '');
const K1227IK = !/[?&]k1227ik=0\b/.test(globalThis.location?.search || '');
// 12/28 00:40 UTC クラウド 設楽原の持ち主（act bot --mobile 0012 の 678秒★★「大宮前の後備え 二」十五人が三の柵の際 (0,66) で号令 move・行き先2m のまま重なる）：
//   上の K1227IK は一つの備に一度だけ。虎口から出した後に他の下知で move へ戻り、また柵に塞がれた備を拾えなかった。一つの備に三度まで出し直す（数・強さは同じ）。?k1228ik=0 で前
const K1228IK = !/[?&]k1228ik=0\b/.test(globalThis.location?.search || '');
const K1227W2 = !/[?&]k1227w2=0\b/.test(globalThis.location?.search || '');
const K1227NG = !/[?&]k1227ng=0\b/.test(globalThis.location?.search || '');
const K1227KB = !/[?&]k1227kb=0\b/.test(globalThis.location?.search || '');
// 12/27 02:10 UTC クラウド 設楽原の持ち主（台帳 12/27 00:22 の追記の次の手：act bot 0011 で槍組七人は本人の後ろ二十二m の浅瀬の西 (-3,62) に湧き、
//   本人へ百m 駆ける途中で武田の残りに討たれて三十五秒で0人＝本人の十五m 内は0人のまま）：湧く所を本人の脇（退き口へ向かう向きの左右）の東岸の陸、
//   十四〜三十四m で霧の奥か画面の外（shVis でない所）にする。浅瀬・水・柵の西は選ばない。脇に見えない所が無ければ前の通り後ろ二十二m。数・強さは同じ。?k1227sd=0 で前
const K1227SD = !/[?&]k1227sd=0\b/.test(globalThis.location?.search || '');
function nfChaseAidSpot(rt, p, ux, uz) {
  const W = rt.world, ok = (x, z) => x > SB.x0 + 6 && W?.walkable?.(x, z) !== false && !(W?.waterDepthAt?.(x, z) > 0.25);
  for (const r of [14, 20, 26, 34]) for (const [sx, back] of [[1, 0], [-1, 0], [1, 0.5], [-1, 0.5]]) {
    const lx = -uz * sx, lz = ux * sx, x = p.x + (lx + ux * back) * r, z = p.z + (lz + uz * back) * r;
    if (ok(x, z) && !shVis(rt, { x, z }) && !rt.army.wallBetween?.(p, 0, { x, y: W?.heightAt?.(x, z) ?? 0, z }, false)) return { x, z };
  }
  return null;
}
function nfChaseAid(rt) {
  const F = rt.flags, me = shMe(rt);
  if (SH.flip || !me?.alive || F.chaseAid) return;
  const cap = rt.def.realCap ?? 250, nS = isTouch ? 1 : 2, nA = isTouch ? 6 : 8, need = nS + nA;
  let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
  if (live + need > cap) {
    const far = [];
    for (const u of rt.army.units) { if (!u.alive || u.gone || u.isPlayer || u.name || u.isSub || u.type === 'busho' || u.isStruct || u.civ || u.keepReal || shVis(rt, u.pos)) continue; const d = Math.hypot(u.pos.x - NF_REAR.x, u.pos.z - NF_REAR.z); if (d > 100) far.push([d + (u.fleeing ? 1000 : 0), u]); }
    far.sort((a, b) => b[0] - a[0]);
    for (const [, u] of far.slice(0, live + need - cap)) { try { rt.army.despawn(u); live--; } catch (e) { /* 外せなければ次へ */ } }
    if (live + need > cap) return;
  }
  const p = me.pos, dx = p.x - NF_REAR.x, dz = p.z - NF_REAR.z, dl = Math.hypot(dx, dz) || 1;
  let at = { x: p.x + dx / dl * 22, z: p.z + dz / dl * 22 };
  if (K1227SD) at = nfChaseAidSpot(rt, p, dx / dl, dz / dl) || at;
  // 12/27 05:40 UTC クラウド 設楽原の持ち主（台帳 12/27 04:35 の行の次の手：act bot 0358・0406・0413 の跡で、本人は騎馬で殿へ駆け（二十秒で三十六m）、
  //   徒歩の槍組は一度も本人の十五m 内に入らず湧いて二十〜六十秒で0人）：本人が馬上の時は、追い手を同じ速さの騎馬衆（携帯5・パソコン8＝数は槍組より少なく、馬の重さを足さない）にして脇に付ける。
  //   史実も殿を追ったのは織田・徳川の馬廻と騎馬（信長公記）。徒歩の時は前の通り槍組。敵の数・強さ・勝ちの決まりは同じ。?k1227kb=0 で前
  const kb = K1227KB && rt.player.mounted;
  const q = allyGroup(rt, { faction: 'oda', name: kb ? '追い討ちの騎馬衆' : '追い討ちの槍組', noRetinue: true, fullStrength: true, noGuard: true, anchor: at, facing: Math.atan2(-dx, -dz), width: 8, aggro: 14, formation: kb ? undefined : 'yari', order: 'attack', ...(kb ? { speed: 5 } : {}) },
    kb ? [{ type: 'cavalry', n: isTouch ? 5 : 8, o: { horseBattle: 'mounted' } }] : [{ type: 'samurai', n: nS }, { type: 'ashigaru', n: nA }]);
  if (!q) return;
  F.chaseAid = q; SH_TL['槍湧'] = `${Math.round(rt.t)}s(${Math.round(at.x)},${Math.round(at.z)})本(${Math.round(p.x)},${Math.round(p.z)})`;
  if (K1227NG) { q.directOrders = true; q.noGlide = true; q.stayFirm = true; }
  q.stay = false; q.seekRange = 30; q.anchor = { x: (p.x + NF_REAR.x) / 2, z: (p.z + NF_REAR.z) / 2 };
}
// 11/14 K119 クラウドさ：馬場の殿が本物17人だけで、追い討ちの斬り合いが薄かった（act bot「14分で1人斬った・相手が少ない」・退き口の60m内に敵5人）。
//   殿の後ろに馬場の手の後備えを二組（侍3・足軽9）置き、本人が退き口の60m内に来たら一組目はすぐ、二組目は三十秒後に打ちかかる（武田は何度も寄せる）。
//   崩れた後は本物の兵が減っているので上限（realCap）の内で足す。勝ちの決まり（馬場の討死）は変えない
function nfRearBack(rt) {
  const F = rt.flags, cap = rt.def.realCap ?? 250;
  let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
  // 上限に当たっていたら、退き口から100m より先の名無しの兵（逃げ散った武田・柵に残る名無し）から外して場所を空ける（depth_reserve.js と同じ外し方。柵の守り keepReal は外さない）
  if (live + 24 > cap) {
    const far = [];
    for (const u of rt.army.units) { if (u.alive && !u.gone && shVis(rt, u.pos)) continue; if (!u.alive || u.gone || u.isPlayer || u.name || u.isSub || u.type === 'busho' || u.isStruct || u.civ || u.keepReal) continue; const d = Math.hypot(u.pos.x - NF_REAR.x, u.pos.z - NF_REAR.z); if (d > 100) far.push([d + (u.fleeing ? 1000 : 0), u]); }
    far.sort((a, b) => b[0] - a[0]);
    for (const [, u] of far.slice(0, live + 24 - cap)) { try { rt.army.despawn(u); live--; } catch (e) { /* 外せなければ次へ */ } }
  }
  F.rearBack = [];
  for (let i = 0; i < 2 && live + 12 <= cap; i++, live += 12) {
    const q = shBlackArmy(() => enemyGroup(rt, { faction: 'takeda', name: '馬場隊', fixed: true, noGuard: true, anchor: { x: NF_REAR.x + 30 + i * 10, z: NF_REAR.z + (i ? 16 : -16) }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 6, width: 12, formation: 'yari', morale: 90, noRout: true },
      [{ type: 'samurai', n: 3, o: { flag: 'takeda' } }, { type: 'ashigaru', n: 9, o: { flag: 'takeda' } }]));
    // 本人が退き口へ来るまでは控え（味方の槍・鉄砲に先に討たれ、本人が着く前に一組が消えた 11/14 の探り）
    for (const u of q.units) { u.invuln = true; u.noTarget = true; u.keepReal = true; }   // keepReal：上限の外し（depth_reserve.js）で本人から100m先の控えが消えない
    q.order = 'hold'; q.sendAt = rt.t + i * 30;
    F.rearBack.push(q);
  }
}
// 11/21 17:50 クラウド 設楽原の持ち主（K582）：act bot 1726 の3回のうち2回、殿の段（625〜697秒）で本人が退き口の二十m 内に居るのに
//   馬場隊の後備え（attack 十三〜十八人）に囲まれ倒れた。味方の追い討ちの組は浅瀬の辺りに残り、本人の周りに居なかった。
//   史実の追撃は織田・徳川の大軍が殿に押し寄せた形。殿の段の間は十秒ごとに（本人が退き口の百m 内）、浅瀬より東・本人から百六十m 内の味方の槍・侍の組を
//   本人の横（退き口の側）へ寄せて殿と槍を合わせる。敵の数・強さは変えない
function nfRearPress(rt) {
  const F = rt.flags, me = shMe(rt);
  if (!me?.alive || (F._shRpT || 0) > rt.t) return;
  F._shRpT = rt.t + 10;
  const p = me.pos;
  if (Math.hypot(p.x - NF_REAR.x, p.z - NF_REAR.z) > 100) return;
  for (const g of rt.army.groups) {
    if (g.team !== me.team || g.routed || !g.count || g.isPlayerSquad || g.civ || g.order === 'path' || g.isGun) continue;
    if (K1226OH && g === F.chaseAid) continue;   // 槍組は nfChaseAidTick が本人の三m 背へ寄せる
    if (g.units.every((w) => w.type === 'gun' || w.type === 'bow' || w.civ)) continue;
    const c = g.center?.(); if (!c || c.x < SB.x0 + 4 || Math.hypot(c.x - p.x, c.z - p.z) > 160) continue;
    g.focus = null; g.dest = null; g.path = null; g.anchor = { x: (p.x + NF_REAR.x) / 2, z: (p.z + NF_REAR.z) / 2 };
    g.stay = false; g.order = 'attack'; g.aggro = Math.max(g.aggro || 0, 14); g.seekRange = Math.max(g.seekRange || 0, 30);
  }
}
// 12/26 21:30 UTC クラウド 設楽原の持ち主（20:15 の行の続き「殿の段で本人が一人」：act bot --mobile 1940・2007 の POSLOG で殿の段の本人の十五m 内の味方は0〜2。
//   殿の頃の味方の備は一〜四人ずつに減り、nfRearPress で寄せても数が無い。まとまった『味方の新手』は殿の段の四分ほど後にやっと動いた）：
//   殿の段で本人が退き口の百m 内に来たら、一度だけ、本人の背（退き口と逆の側）の四十五〜九十m の画面に映らない所に追い討ちの組（徳川の侍2・足軽8、パソコンは足軽14）を立て、
//   本人の横へ駆けさせて殿と槍を合わせる（史実の追撃は織田・徳川の大軍が殿に押し寄せた＝信長公記）。上限（realCap）の内だけ・映る所には出さない。
//   馬場の討死は今まで通り本人が手を下した時だけ（⑰の十）。敵の数・強さは同じ。?k1226ra=0 で前
const K1226RA = !(typeof location !== 'undefined' && /[?&]k1226ra=0(&|$)/.test(location.search));
const K1226RB = !(typeof location !== 'undefined' && /[?&]k1226rb=0(&|$)/.test(location.search));
function shRearAlly(rt) {
  const F = rt.flags, me = shMe(rt);
  if (!K1226RA || SH.flip || !me?.alive || F.ending || (F._shRaT || 0) > rt.t) return;
  F._shRaT = rt.t + 2;
  const p = me.pos, dx0 = p.x - NF_REAR.x, dz0 = p.z - NF_REAR.z, d0 = Math.hypot(dx0, dz0);
  // 立てた後は二秒ごとに本人の三m 背を要にして、本人の脇で斬り合う（2125 の試しでは退き口の馬場隊の塊へ先に駆け込み三十秒で十人が討たれた）。?k1226rb=0 で前
  if (F.shRearAlly) {
    const q = F.shRearAlly;
    if (K1226RB && q.count && !q.routed && d0 > 3) { q.anchor = { x: p.x + dx0 / d0 * 3, z: p.z + dz0 / d0 * 3 }; q.seekRange = 18; }
    return;
  }
  if (d0 > 100) return;
  const n = isTouch ? 8 : 14;
  // 本物の兵の上限（device_tier の REALCAP_Q・携帯150）に当たる分は、本人と退き口から百m より先の映らない名無しの兵（逃げる武田から）を外して空ける（nfRearBack と同じ外し方）。
  //   2121 の試しでは上限で十人のうち四人しか出なかった
  const cap = REALCAP_Q || rt.def.realCap || 250;
  let live = 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) live++;
  if (live + n + 2 > cap) {
    const far = [];
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.isPlayer || u.name || u.isSub || u.type === 'busho' || u.isStruct || u.civ || u.keepReal || u.group?.isPlayerSquad || shVis(rt, u.pos)) continue;
      const d = Math.min(Math.hypot(u.pos.x - p.x, u.pos.z - p.z), Math.hypot(u.pos.x - NF_REAR.x, u.pos.z - NF_REAR.z));
      if (d > 100) far.push([d + (u.fleeing ? 1000 : 0), u]);
    }
    far.sort((a, b) => b[0] - a[0]);
    for (const [, u] of far.slice(0, live + n + 2 - cap)) { try { rt.army.despawn(u); live--; } catch (e) { /* 外せなければ次へ */ } }
    if (live + n + 2 > cap) return;   // 空かなければ二秒後に見直す
  }
  // 本人の背の向き（退き口から本人への向き。退き口の上に居れば西）
  const bx = d0 > 5 ? dx0 / d0 : -1, bz = d0 > 5 ? dz0 / d0 : 0;
  const lim = (rt.world?.def?.moveLim ?? rt.def.moveLim ?? 280) - 8;
  let at = null;
  for (const r of [45, 60, 75, 90]) {
    for (const a of [0, 0.5, -0.5, 1, -1]) {
      const c = Math.cos(a), s = Math.sin(a), vx = bx * c - bz * s, vz = bx * s + bz * c;
      const q = { x: p.x + vx * r, z: p.z + vz * r };
      if (Math.abs(q.x) > lim || Math.abs(q.z) > lim) continue;
      if (rt.world?.isWater?.(q.x, q.z)) continue;
      if (shVis(rt, q)) continue;
      at = q; break;
    }
    if (at) break;
  }
  if (!at) return;   // 皆映る時は二秒後に見直す
  const q = allyGroup(rt, { faction: 'tokugawa', name: '徳川の追手', noRetinue: true, fullStrength: true, noGuard: true, anchor: at, facing: Math.atan2(-bx, -bz), width: 8, order: 'attack', aggro: 14, formation: 'yari', queue: 'rest' },
    [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n }]);
  if (!q) return;
  F.shRearAlly = q;
  q.noRout = true; q.stay = false; q.seekRange = 30; q.anchor = { x: (p.x + NF_REAR.x) / 2, z: (p.z + NF_REAR.z) / 2 };
}
// 11/21 クラウドわ（K582 設楽原 殿の段の倒れの続き）：act bot 1748 の 612秒の倒れは、馬場隊の後備えに加え、退き口の東の奥の備（陣立ての表の原昌胤 160,70 を
//   近づいて本物にした『原昌胤の備』九人・depth_real）が守りの気づき（ai.js guard の 55m）で打って出て、本人が味方の揃う前に囲まれた。
//   後備えの一組目（nfRearBackTick）と同じく、一組目が打ちかかるまでは退き口の九十m 内の本物にした奥の備（g._far）を持ち場で構えさせる（数・強さは同じ。一組目の後は元に戻す）
function nfRearFarWait(rt) {
  const F = rt.flags, me = shMe(rt);
  if (!me?.alive) return;
  // 12/25 11:20 UTC クラウド 設楽原の持ち主（act bot --mobile 1108 の 867秒 倒れ：殿の段、一組目の後に放たれた退き口の奥の備
  //   『原昌胤の備』十五人と布陣の備『武田信豊の左翼の後ろ』八人が、馬場隊と一緒に本人へ打ち掛かり囲まれた）：
  //   奥の備（と退き口の九十m 内の布陣の備）は、殿の段の間は馬場が討たれるまで持ち場で構える（数・強さは同じ。馬場の後は元に戻す）。?k1225fw=0 で前
  const wait = F.rearBack?.length > 0 && (!nfRearFirstDone(rt) || K1225FW && F.nf?.step === 5 && !F.nf.babaDead);
  for (const g of rt.army.groups) {
    if (g.team !== SH.tak || !(g._far || K1225FW && g._fjR) || g === F.rear || F.rearBack?.includes(g) || g.routed || !g.count) continue;
    if (wait) {
      const c = g.center?.(); if (!c || Math.hypot(c.x - NF_REAR.x, c.z - NF_REAR.z) > 90) continue;
      if (!g._shFarW) g._shFarW = { aggro: g.aggro, seek: g.seekRange, noAI: g.noAI };
      g.noAI = true; g.aggro = 0; g.seekRange = 0; g.focus = null; if (g.order === 'attack') g.order = 'hold';
    } else if (g._shFarW) {
      const W = g._shFarW; g._shFarW = null;
      g.noAI = W.noAI; g.aggro = W.aggro; g.seekRange = W.seek;
    }
  }
}
// 11/21 21:40 クラウド 設楽原の持ち主（K582 携帯の見なしの倒れ①）：act bot --mobile 2054 の 680秒、本人が退き口の南 (95,4〜26) から北へ歩く間に、
//   殿の本隊（馬場隊 hold 九〜十一人・aggro 6）が持ち場の者の「十五m 内の敵とは斬り合う」（army_think の K074）で次々に出て、味方の揃う前に命110→0。
//   後備えの一組目と同じく、本人が退き口の六十m 内に入ってから、本人の十五m 内に味方六人が揃うか二十五秒たつまでは、本隊は槍の届く間（四m）の敵とだけ打ち合う
//   （noEngage で十五m の寄せを止める。数・強さ・勝ちの決まりは同じ。揃った後は元へ）
// 11/22 05:45 クラウド 設楽原の持ち主（K582・枝 babahold・act bot 0526-1 の606秒の倒れ）：馬場が退き口へ来た後、馬場が本人へ打ち掛かり（武将の刃22×3）、
//   名乗りの間に馬場隊の足軽が背から囲んで倒れた。馬場は組頭（isOfficer）なので共通の一騎打ち（近づくと名乗る）が効かない。
//   殿の段で本人と馬場が八m 内・同じ高さ・間に柵が無ければ、筋書きが一騎打ちを始める（duelStart：十m 内の兵は退いて一対一の間を空ける）。
//   一騎打ちの間は馬場隊の十五m の寄せを止める（数・強さ・勝ちの決まりは同じ）
function shBabaDuel(rt) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  const A = rt.army, R = rt.flags.rear, me = rt.player.u, baba = shBaba(rt);
  if (!R || !me?.alive) return;
  if (R._shNE0 === undefined && !R._shMainW) R._shNE0 = R.noEngage;
  // 11/22 06:40 クラウド 設楽原の持ち主（act bot 0602×3 の倒れ）：一騎打ちの輪は始めの十m 内しか退かず、二十秒の間に後から寄った馬場隊の足軽が背と横から囲んだ。
  //   一騎打ちの間は一秒ごとに、本人の十m 内に入った敵の兵（組頭・名のある者は除く）を輪に足し、見届けの八〜十m へ退かせる（数・強さは同じ）
//   06:45：味方の兵も輪へ足す（味方が三.五m 内に来ると敵の輪の兵が輪を抜けて本人へ槍を入れた・act bot 0630-2）
  if (A.duel?.foe === baba) {
    R.noEngage = true; R._shDuelNE = true;
    const D = A.duel;
    if (D.ring && rt.t - (D._shRingT ?? -9) >= 1) {
      D._shRingT = rt.t;
      A.forNear(me.pos.x, me.pos.z, 10, (o) => {
        if (D.ring.length >= 40 || !o.alive || o === baba || o.isPlayer || o.duelW || o.fleeing || o.isStruct || o.isTaisho || o.isOfficer || o.name || o.civ) return;
        if (o.mounted || o.climb || o.perch || Math.abs(o.pos.y - me.pos.y) > 3) return;
        D.ring.push({ unit: o, noTarget: o.noTarget });
        o.duelW = true; o.noTarget = true; o.target = null; o.atk = null; o.swing = null;
      });
    }
    return;
  }
  if (R._shDuelNE) { R._shDuelNE = false; R.noEngage = R._shMainW ? true : (R._shNE0 ?? false); }
  if (A.duel || !baba?.alive) return;
  if (baba.duelDone || baba.fleeing || baba.downed || me.downed || Math.abs(baba.pos.y - me.pos.y) > (rt.player.mounted ? 2.6 : 1.2)) return;   // act bot 0534-1：本人が馬上で高さが合わず名乗らなかった
  if (Math.hypot(baba.pos.x - me.pos.x, baba.pos.z - me.pos.z) > 8 || A.wallBetween(me.pos, me.team, baba.pos)) return;
  A.duelStart(baba, true);
  rt.say('馬場信春', '馬場美濃守信春なり！　ここから先は追わせぬ！', 3);
}
function nfRearMainWait(rt) {
  const F = rt.flags, R = F.rear, me = shMe(rt);
  if (!R || !me?.alive) return;
  const p = me.pos, near = Math.hypot(p.x - NF_REAR.x, p.z - NF_REAR.z) < 60;
  if (near && F._shMainNearT == null) F._shMainNearT = rt.t;
  let wait = false;
  // 11/21 22:50 クラウド 設楽原の持ち主（K582）：act bot --mobile 2233 で二十五秒の後、味方の揃わぬまま本隊が十五m から次々に寄り、603〜638秒に退き口 (116,37) で
  //   囲まれ倒れた。二十五秒の後も、本人の命が六割を切り十五m 内の味方が六人に満たない間は、十五m の寄せを止めたままにする（四m 内の打ち合いと数・強さは同じ）
  const low = me.hp <= (me.maxHp || 110) * 0.6;
  // 12/22 遊んだ人の声「馬場は敵なのに近づいても全く動かず戦おうとしない」：命が六割を切ると待ちが終わらず、馬場の殿が立ったままだった。
  //   命が少ない時も待つのは四十五秒まで・本人が馬場の隊の五m 内へ踏み込んだら待たない（?k1222baba=0 で前）
  const B22 = !(typeof location !== 'undefined' && /[?&]k1222baba=0/.test(location.search));
  const touch = B22 && R.units.some((u) => u.alive && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 5);
  if (near && !touch && !(K1275 && R.k1275Woke) && (rt.t - F._shMainNearT < (K1275 ? 6 : 25) || !K1275 && low && (!B22 || rt.t - F._shMainNearT < 45)) && !R.routed) {
    let al = 0; for (const u of rt.army.units) if (u.alive && u.team === me.team && !u.isPlayer && !u.isStruct && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 15) al++;
    wait = al < 6;
  }
  // 11/22 05:35 クラウド 設楽原の持ち主（K582・枝 babahold）：馬場が退き口へ来ると、供回り（officer.js の殿へ九歩の寄せ）が本隊と一度に本人へ寄り倒れた（0448・0456）。
  //   本隊と同じく、味方六人が揃うまで馬場の供回りの寄せも止め（馬場の寄せは本隊の noEngage と同じ）
  const baba = shBaba(rt);
  if (baba?.alive) { baba.guardHold = wait; }
  if (wait) {
    if (!R._shMainW) R._shMainW = { aggro: R.aggro, noEngage: R.noEngage };
    R.noEngage = true; R.aggro = Math.min(R._shMainW.aggro ?? 6, 4);
  } else if (R._shMainW) {
    const W = R._shMainW; R._shMainW = null;
    R.noEngage = W.noEngage; R.aggro = W.aggro;
  }
}
// 11/19 クラウド持ち主：段4の新手（上の訳）に加え、act bot 760秒の回では殿の段に甘利と斬り合ううち北の「遠くの備」へ百m 流された。殿の段も、渡る浅瀬と退き口の両方から七十m より遠い新手・遠くの備は退く
const SHWEST_OLD = typeof location !== 'undefined' && /[?&]shwest=0/.test(location.search);
function nfShinteBack(rt, EX) {
  const N = rt.flags.nf;
  if (rt.t - (N.shinteT ?? -9) <= 1) return;
  N.shinteT = rt.t;
  for (const g of rt.army.groups) {
    if (g.team !== SH.tak || g.routed || g.name !== '新手' && g.name !== '遠くの備' || !g.count) continue;
    const c = g.center();
    // 12/05 クラウド 設楽原の持ち主（流れの崩れ・act bot 0425 渡河の段 浅535→渡730）：崩れの後も、浅瀬の七十m 内で川の西（柵の側）へ渡っていた
    //   遠くの備が柵の口の前 (25,17) で本人に打ちかかり続け、本人は百八十秒そこで振り返って斬り合い、川へ出られなかった。武田の全軍が崩れた刻なので、
    //   川の西に居る備は浅瀬に近くても退く（川の東で浅瀬を守るのは甘利隊 fordGuard と、川の東に残る備だけ）。?shwest=0 で前
    const west = !SHWEST_OLD && c.x < rengoX(c.z) - 4;
    if (west || Math.hypot(c.x - EX.bank.x, c.z - EX.bank.z) > 70 && Math.hypot(c.x - NF_REAR.x, c.z - NF_REAR.z) > 70) nfRoutPlain(g);
  }
}
// 11/21 20:50 クラウド 設楽原の持ち主（K582 殿の段の倒れ）：act bot 2035 の3回のうち2回、後備えの二組（各十二人）と奥の原昌胤の備（九人）が
//   一組目の三十秒後に重なって本人へかかり（attack 十三人・原の備 九人）、609・643秒に倒れた。二組目と奥の備は、一組目が四人以下に減るか
//   打ちかかって四十五秒たつまで待つ（殿は波で槍を合わせる。数・強さは同じ）
function nfRearFirstDone(rt) {
  const q = rt.flags.rearBack?.[0];
  if (!q) return true;
  if (!q.sent) return false;
  let n = 0; for (const u of q.units) if (u.alive && !u.fleeing) n++;
  return n <= 4 || rt.t - (q.sentAt ?? rt.t) > 45;
}
function nfRearBackTick(rt) {
  const F = rt.flags, p = shMe(rt).pos;
  for (const q of F.rearBack || []) {
    if (q.sent || Math.hypot(p.x - NF_REAR.x, p.z - NF_REAR.z) > 60) continue;
    if (q !== F.rearBack[0] && !nfRearFirstDone(rt) && !q.units.some((u) => u.alive && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 5)) continue;
    if (!q.nearAt) q.nearAt = rt.t + (q === F.rearBack[0] ? 0 : 30);
    if (rt.t < q.nearAt) continue;
    // 11/21 18:05 クラウド 設楽原の持ち主（K582）：act bot 1737 で本人が味方より先に退き口（107,11・十五m 内の味方0）へ着いた刻に一組目が打ちかかり、
    //   十秒で命110→33・578秒に倒れた。一組目は本人の十五m 内に味方が六人揃うか、着いて二十秒たってから打ちかかる（数・強さは同じ）
    const touch22 = !(typeof location !== 'undefined' && /[?&]k1222baba=0/.test(location.search)) && q.units.some((u) => u.alive && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 5);
    if (q === F.rearBack[0] && rt.t - q.nearAt < 20 && !touch22) {
      let al = 0; for (const u of rt.army.units) if (u.alive && u.team === SH.oda && !u.isPlayer && !u.isStruct && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 15) al++;
      if (al < 6) continue;
    }
    q.sent = true; q.sentAt = rt.t; for (const u of q.units) { u.invuln = false; u.noTarget = false; } q.order = 'attack'; q.focus = null; q.seekRange = 40; q.aggro = 16; q.noAI = true;   // 11/19：頭に連れられ段丘から川べりへ戻らない
    rt.say('馬場信春', q === F.rearBack[0] ? '殿の槍を揃えよ！　ここは通さぬ！' : '後備え、かかれ！　御屋形様を逃がせ！', 3);
  }
}
// 11/14 K119 クラウドす：内藤隊は川向こうから柵までの行軍で柵の鉄砲に十九から六〜八人へ減り、本人の槍に届く前に尽きていた
//   （act bot「斬り合う相手が少ない」）。kaito 11/5「武田は何陣にも何度も攻める」に合わせ、内藤の手の二の手・三の手（侍2・足軽10）を
//   柵の外の後ろの大軍の中（一の柵から十八m）に控えさせ、内藤が口へ押し入った後、本人が柳田前の30m内にいる時に一組ずつ（三十秒あけて）口へ押し入らせる。
//   控えの間は討たれず・数の枠の外しでも消えない。上限（realCap）に空きが無ければ足さない。崩れは二組とも出た後（勝ちの決まりは同じ）
function nfNaitoBackTick(rt, g) {
  const F = rt.flags, p = shMe(rt).pos, gz = g.def.z + 4.5;
  if (!F.naitoBack && g.nfAt != null) {
    F.naitoBack = [];
    const cap = rt.def.realCap ?? 250;
    let live = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct && !u.gone) live++;
    for (let i = 0; i < 2 && live + 12 <= cap; i++, live += 12) {
      // 12/12 13:30 UTC クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似で 432.9秒に内藤の二の手・三の手（十二人ずつ・黒い具足の馬の侍）を一コマで組み 22ms）：
      //   一コマ二人ずつ組む（柵の外の控え・本人から遠い）。後から組む兵にも控えの印、出た後なら外す。数・並び・強さは同じ。?k1212nq=0 で前
      const NQ = !(typeof location !== 'undefined' && /[?&]k1212nq=0/.test(location.search));
      const mark = (gg) => { for (const u of gg.units) { u.keepReal = true; u.invuln = !gg.sent; u.noTarget = !gg.sent; } };
      const q = shBlackArmy(() => enemyGroup(rt, { faction: 'takeda', name: '内藤昌豊隊', fixed: true, noGuard: true, anchor: { x: SB.x0 + 18 + i * 6, z: gz + (i ? 7 : -7) }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 6, width: 10, formation: 'yari', morale: 95, noRout: true, ...(NQ ? { queue: 'rest', onFull: mark } : {}) },
        [{ type: 'samurai', n: 2, o: { flag: '内藤の胴赤' } }, { type: 'ashigaru', n: 10, o: { flag: '内藤の胴赤' } }]));
      for (const u of q.units) { u.invuln = true; u.noTarget = true; u.keepReal = true; }
      q.order = 'hold'; q.noFrontline = true; q.holdFire = true; q.shNoDeep = true;   // 二の手・三の手も三の柵は越えない（shRunnerWay）
      F.naitoBack.push(q);
    }
  }
  // 11/18 クラウド（K340）：内藤の先手が柵の前で撃ち減らされ口へ着かない（nfArrive が無い）と、二の手・三の手が出ず
  //   nfNaitoBackDone が永く偽のまま、柳田前の段が二十分終わらなかった（act bot 1260秒・底居463 の後に崩れが来ない）。寄せから七十秒で着いた事にする
  const arr = g.nfArrive ?? (g.nfAt != null && rt.t - g.nfAt > 70 ? g.nfAt + 70 : null);
  if (arr == null || !F.naitoBack?.length) return;
  const near = p.x < SB.x0 + 2 && Math.hypot(p.x - NF_CENTER.x, p.z - NF_CENTER.z) < 30;
  for (let i = 0; i < F.naitoBack.length; i++) {
    const q = F.naitoBack[i];
    if (q.sent) continue;
    // 11/19 iMac n-nagashino K340：本人が土屋の破れ目（底撃）にいる間、二の手・三の手は着いて九十秒＋三十秒待って出て、
    //   崩れが底撃の済みから三十〜六十秒遅れた（bot の跡 休4 が最後）。本人が柳田前に居ない時は五十秒・十五秒あけで出す
    if (i > 0 && (!F.naitoBack[i - 1].sent || rt.t - F.naitoBack[i - 1].sentAt < (near ? 30 : 15))) break;
    // 本人が柳田前に来ない時も、口に着いて五十秒で出す（段が終わらなくならない）
    if (!near && rt.t - arr < 50) break;
    q.sent = true; q.sentAt = rt.t;
    for (const u of q.units) { u.invuln = false; u.noTarget = false; }
    q.order = 'move'; q.dest = { x: SB.x0 - 3, z: gz }; q.speed = 4.4; q.holdFire = true;
    q.onArrive = (r) => { r.order = 'hold'; r.anchor.x = SB.x0 - 3; r.anchor.z = gz; r.facing = -Math.PI / 2; r.aggro = 14; r.formation = 'yari'; };
    sfx('taiko', 0.8);
    rt.say('内藤昌豊', i ? '三の手、かかれ！　柵を割れ！' : '二の手、続け！　口を押し通れ！', 3);
    break;
  }
}
// 11/18 20:45 クラウド（設楽原の持ち主）：行き先を止めても、斬り合いの踏み込みで三の柵の口を抜け x-12 まで入った（act bot）。
//   押し入った隊（shNoDeep）の兵は、三の柵の口の筋で柵の線（x=0）を越えたら手前（x0.6）へ戻す＝口は槍衾で塞がれている形
// 12/19 クラウド 設楽原の持ち主（act bot --mobile 0352・223秒 ★★3回「行き先があるのに20秒動かない兵」）：本人が破れ目から柳田前へ移った時、
//   本人の組の孫七が大宮前の柵の内 (13,-268) に塀越しで残り、follow の行き先 (6,22) へ一歩も寄れなかった（柵の口を回る足跡が見通せない）。
//   本人から六十m より遠く、間に柵・塀があり、十秒寄れていない本人の組の徒だけ、本人の近くのカメラに見えない所（spawn_sight.js hiddenSpot）へ寄せる。兵は足さない
function shSquadStrand(rt, p) {
  const ok = (s) => rt.world?.walkable?.(s.x, s.z) !== false && !(rt.world?.waterDepthAt?.(s.x, s.z) > 0.25);
  for (const g of rt.squadGroups || []) {
    if (g.order !== 'follow') continue;
    for (const q of g.units || []) {
      if (q.mounted || !q.alive || q.fleeing || q.downed || q.isPlayer) continue;
      const d = Math.hypot(q.pos.x - p.x, q.pos.z - p.z);
      if (d < 60) { q._shStrand = null; continue; }
      if (!q._shStrand || d < q._shStrand.d - 3) { q._shStrand = { d, t: rt.t, x: q.pos.x, z: q.pos.z }; continue; }
      if (rt.t - q._shStrand.t < 10) continue;
      let wall = false; try { wall = !!rt.army.wallBetween(q.pos, -1, p); } catch (e) { /* 測れなければ寄せない */ }
      // 1/02 クラウド 設楽原の持ち主（act bot --mobile 0636-2・205秒 ★★3回「行き先があるのに20秒動かない兵」）：本人の組の彦三が大宮前の口の南の柵の外 (12,-310) で
      //   百六十秒動かず、本人は柵の内を北へ百m 先。開いた木戸の空きを通る線は塀と数えず（wallBetween が偽）寄せが効かなかった。
      //   十秒で二m も動いていない（斬り合っていない）なら、塀が測れなくても詰まった事にする（?k0102sq=0 で前）
      if (!wall && K0102SQ && Math.hypot(q.pos.x - q._shStrand.x, q.pos.z - q._shStrand.z) < 2 && !(q.target?.alive && Math.hypot(q.target.pos.x - q.pos.x, q.target.pos.z - q.pos.z) < 8)) wall = true;
      if (!wall) continue;
      if (seenSpot(rt, q.pos.x, q.pos.z)) continue;   // 画面に見えている兵は消さない（K153：近づくと消える兵を出さない）
      let s = null; try { s = hiddenSpot(rt, { x: p.x, z: p.z }, ok); } catch (e) { s = null; }
      if (!s || (s.x === p.x && s.z === p.z) || Math.hypot(s.x - p.x, s.z - p.z) > 45) continue;
      q.pos.x = s.x; q.pos.z = s.z;
      if (q.mesh) { q.mesh.position.x = s.x; q.mesh.position.z = s.z; }
      if (q.vel) { q.vel.x = 0; q.vel.z = 0; }
      q.moveTo = null; q._shStrand = null;
      F_STRAND.n++;
    }
  }
}
export const F_STRAND = { n: 0 };
function shSquadFenceDef(rt, on) {
  if (SH.flip) return;   // K661：元の織田の本人を助ける所（d11 の本人は武田の側）
  for (const g of rt.squadGroups || []) {
    if (on && g.shFenceDef == null) { g.shFenceDef = g.defMult || 1; g.defMult = g.shFenceDef * 1.6; }
    else if (!on && g.shFenceDef != null) { g.defMult = g.shFenceDef; g.shFenceDef = null; }
  }
}
function shNoDeepTick(rt, groups) {
  const lim = SB.x0 - 2 * SB.gap + 0.6;
  for (const g of groups) {
    if (!g?.shNoDeep || g.routed) continue;
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.pos.x >= lim || u.pos.x < lim - 3.6) continue;   // 内藤の騎馬も（act bot で x-6 まで入った）
      u.pos.x = lim;
    }
  }
}
function nfNaitoBackDone(rt) {
  const B = rt.flags.naitoBack;
  if (!B) return false;
  return B.every((q) => q.sent && (rt.t - q.sentAt > 25 || q.units.every((u) => !u.alive || u.fleeing)));
}
// 11/28 クラウド設楽原：崩れた控えの備（farReal）の兵は追い討ちの間ずっと逃げる（斬り合いの的・打ちかかりを捨てる）。四組だけ・毎コマ軽い
function shFarRoutKeep(rt) {
  shRoutKeepList(rt.flags.farReal); shRoutKeepList(rt.flags.shRoutKeep);   // 毎コマ new しない
}
function shRoutKeepList(L) {
  if (L) for (const q of L) {
    if (!q.routed || !q.count) continue;
    for (const u of q.units) if (u.alive && !u.fleeing) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; }
  }
}
function nfRoutPlain(q) {
  q.onArrive = null; q.path = null; q.focus = null; q.noRout = false; q.morale = 0; q.routed = true;
  q.order = 'retreat'; q.dest = { x: 520, z: q.center().z }; q.fleeDir = { x: 1, z: 0 };
  for (const u of q.units) if (u.alive) { u.invuln = false; u.noTarget = false; u.fleeing = true; }
}
function nfEnd(rt) {
  const F = rt.flags;
  F.ending = true; F.dpB = true; rt.setPhase('end');
  rt.player.u.invuln = true;
  for (const u of rt.army.units) if (u.team === SH.tak) { u.target = null; u.atk = null; u.swing = null; u.bind = null; if (u.alive) u.fleeing = true; }
  rt.objDone('pursue'); rt.objRemove('hold');
  rt.award((t) => { t.main = true; t.special = { label: '退き口の殿', pts: 25 }; }, '馬場の殿を討ち破った');
  ST_YOIN.install(rt);   // 戦後の余韻（shitaragahara/yoin.js）
  ST_ITSU.yoin(rt, SH.flip);
  // ⑰の十：札は馬場の生死に合わせる（追い討ちの六分の締めでは生きたまま勝つ）。城下の語りも同じ（screens.js の G.babaNige）
  const babaLeft = K1225H2 && !F.nf?.babaDead && !!shBaba(rt)?.alive;
  if (rt.G) rt.G.babaNige = babaLeft;
  rt.banner('武田勢、退却', babaLeft ? '馬場の殿は退いた。勝頼は逃れた' : '馬場信春は殿にて討死。勝頼は逃れた');
  rt.say('組頭', '勝ちじゃ。追うのはここまで。仲間と槍を揃えよ！', 4);
  F.epilogue = true;
  rt.after(4, () => rt.say('語り', '武田は多くの将を失い、勝頼は退いた。', 3.5));
  sfx('horagai', 0.8);
  rt.finish({ scriptedEnd: true }, ST_YOIN.LEN);
}
// 右上の札（九1・十1・九3・五3）：目標①〜④を最初から全部並べ、済んだ物に印。両軍の今の兵の数の棒を上に常に出す。
//   画面の端へ出る赤い矢印（敵の大将・脅威の向き）は出さない（行き先は真上の▼一つ・敵は頭上の赤い▼）。
function shHud(rt) {
  const hud = rt.hud, hudProgress = hud.progress, root = document.getElementById('hud');
  hud.progress = function (battle, force = false) {
    const previousRt = this.progTickRt, previousT = this.progTickT;
    const out = hudProgress.call(this, battle, force);
    // 共通の札が更新を待つコマでは、一覧も待つ。強制更新はそのまま通す。
    if (battle === rt && this.prog && !rt.over &&
        (force || previousRt !== this.progTickRt || previousT !== this.progTickT)) goalsTick(this.prog, rt);
    return out;
  };
  root?.classList.add('sh-battle');
  const style = document.createElement('style');
  style.textContent = `
html:root body #hud#hud#hud.sh-battle #armybar { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.sh-battle #h-prog#h-prog #armybar#armybar .gauge.one { display:block !important; grid-column:1 / -1; width:100%; }
html:root body #hud#hud#hud.sh-battle #h-prog#h-prog.goal-mode .pg-goals .tm { display:none !important; }
html:root body #hud#hud#hud.sh-battle #h-prog#h-prog.goal-mode .pg-goals li { display:flex !important; color:#e6dfd2 !important; background:none !important; }
html:root body #hud#hud#hud.sh-battle #h-prog#h-prog.goal-mode .pg-goals li.out { display:none !important; }
html:root body #hud#hud#hud.sh-battle #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.sh-battle #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; font-weight:800; }
html:root body #hud#hud#hud.sh-battle #h-prog#h-prog.goal-mode .pg-goals li.done { color:#b9b3a6 !important; }
html:root body #hud#hud#hud.sh-battle #armybar .clock { visibility:hidden !important; }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.sh-battle #armybar { visibility:hidden !important; }
html:root body #hud#hud#hud.sh-battle #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.sh-battle #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.sh-battle #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; }
html:root body #hud#hud#hud.sh-battle :is(.threat.edge, #boss.edge) { display:none !important; }
/* 11/6 fix61（五2・五1）：柵の陰へ寄る「隠」の盾と人形の丸は意味が読めない。柵の内の守りは組頭の声と▼で足りる */
html:root body #hud#hud#hud.sh-battle .cover-guide { display:none !important; }`;
  document.head.appendChild(style);
  // 敵の▼は共通の field_signs に任せる。見える全員へ付き、札・地図・会話の間も同じ条件で隠れる。
  // 独自の字の▼を重ねると二重になり、以前の近接印が残った敵だけ欠けていた。
  const dispose = rt.world.dispose.bind(rt.world);
  rt.world.dispose = () => {
    if (hud.progress !== hudProgress) hud.progress = hudProgress;
    if (hud.prog) hud.prog.classList.remove('goal-mode');
    root?.classList.remove('sh-battle');
    style.remove(); dispose();
  };
}
// 金の▼の行き先（一つだけ）。到着後も次の下知まで同じ場所を示す（関所の第三項）。
const F24_HIDE_OFF = typeof location !== 'undefined' && /[?&]f24hide=0(&|$)/.test(location.search);
function nfPinPoint(rt) {
  const N = rt.flags.nf;
  if (!N || rt.flags.ending) return null;
  if (ST_INTRO.active(rt)) return ST_INTRO.pin(rt) || rt.flags.shIntro?.OUT || NF_NORTH;
  if (ST_BREACH.active(rt)) return ST_BREACH.pin(rt) || rt.flags.shBreach.IN;
  // 波が退いた後も、未確認の破れ目への案内を消さない。
  if (N.step === 2 && !N.breachDone && rt.flags.shBreach && !rt.flags.shBreach.there) return rt.flags.shBreach.IN;
  // 着いただけで柳田前へ戻すと、破れ目での交戦時間が増えず救援が終わらない。
  if (N.step === 3 && rt.flags.shSoko?.call && (!rt.flags.shSoko.done || !rt.flags.shSoko.there)) return ST_SOKO.pin(rt) || rt.flags.shSoko.IN;
  if (N.step <= 1) return NF_NORTH;
  if (N.step <= 3) return NF_CENTER;
  if (N.step === 4) { SH_ME = true; try {
    const EX = nfExit(N);
    // 12/05 11:40 UTC クラウド 設楽原の持ち主（act bot --mobile 1129：虎425→渡492 の間、本人が柳田前の一の柵の内 (12,16) で四十秒詰まり）：
    //   口の内から瀬の印へ斜めに歩くと一の柵の口の北の杭（z18）に当たる。一の柵の内に居る間は、先に一の柵の口の真ん中の三m 外を指す
    // 12/05 16:00 UTC クラウド 設楽原の持ち主（act bot --mobile 1546：浅360 の後、本人が斬り合いで一の柵の内へ押し戻され (13,18) で二十秒余り・
    //   1539：浅383→渡475 の間、柵の間 (9,-9)〜(9,4) で八十秒）：浅瀬の西に一度着いた後は▼が岸を柵越しに指し、口の北の杭・柵に当たっていた。
    //   柵の内に居る間は浅の後でも口を順に抜ける点を指し、口から四十m 内まで見る（?shgate3=0 で前の「浅の前だけ・十四m」）
    if (N.crossWest && (!N.crossFordWest || SH_GATE3)) {
      const pp = rt.player?.u?.pos, gi = shGateI(EX.c.z);
      if (pp && shZone(pp.x, gi, pp.z) === 1 && Math.abs(pp.z - EX.c.z) < (SH_GATE3 ? 40 : 14)) {
        //   口から十四m より遠い所では、先に柵の間の筋の真ん中を口の高さまで歩かせる（柵に沿って斜めに擦らない）
        if (Math.abs(pp.z - EX.c.z) >= 14) { const o3 = N.shGateOut3 || (N.shGateOut3 = { x: 0, z: 0 }); if (shHop(pp, N.crossFordWest ? EX.bank : EX.ford, gi, o3, 3)) return shPinFar(pp, o3); }
        // 12/23 07 UTC クラウド 設楽原の持ち主（act bot --mobile 0507：一と二の柵の間 (8,20) で七百秒止まり切り上げ）：口の真ん中（z+SH_OUT）より北の筋に居ると、
        //   ▼（一の柵の口の三m 外）へ斜めに歩いて口の北の杭（z18）に当たっていた。口の高さから一・五m より外れている間は、先に筋の真ん中を口の高さへ揃える（?k1223lane=0 で前）
        const oz = SB.gates[gi] + SH_OUT;
        if (SH_LANE_AL && Math.abs(pp.z - oz) > 1.5 && pp.x < SH_ROW0[gi] - 1) { const o4 = N.shGateOut4 || (N.shGateOut4 = { x: 0, z: 0 }); o4.x = SH_LANE[gi]; o4.z = oz; return shPinFar(pp, o4); }
        const o = N.shGateOut || (N.shGateOut = { x: 0, z: 0 });
        o.x = SH_ROW0[gi] + 3; o.z = SB.gates[gi] + SH_GATE_OFF[0] + 3;
        return o;
      }
      // 12/05 12:45 UTC クラウド 設楽原の持ち主（act bot --mobile 1233：虎395→浅483、本人が二と三の柵の間 (5,31)〜(8,27) で八十秒詰まり・詰1 区2）：
      //   二の柵より奥に居る間は、瀬の印へ斜めに行かず、柵の口を順に抜ける次の一点を指す（shHop・?shgate2=0 で前）
      const zz = pp ? shZone(pp.x, gi, pp.z) : 0;
      // 12/13 01:40 UTC クラウド 設楽原の持ち主（act bot --mobile 0113-3：崩507→渡1179・討ち取り0）：①本人が奥の道の口から二十五m より北 (-1,45〜56) に居ると
      //   この点を出さず▼が瀬 (21,23) を三の柵越しに指し、四百秒そこで止まった ②奥 (-4,37) から蔀の北の端を回る時、揃えの輪三m の内で斜めに東へ向かい
      //   蔀の端の杭に当たって百秒止まった。奥（居場所4）からは口の四十五m 内まで見て、蔀の北の端の高さへ一m の輪で揃えてから東へ入る（?k1213rp=0 で前）
      const rp = K1213RP && zz === 4;
      if (SH_GATE2 && pp && zz >= 2 && Math.abs(pp.z - SB.gates[gi]) < (rp ? 45 : 25)) {
        const o = N.shGateOut2 || (N.shGateOut2 = { x: 0, z: 0 });
        if (shHop(pp, N.crossFordWest ? EX.bank : EX.ford, gi, o, rp ? 1 : 3)) return shPinFar(pp, o);   // 揃えの輪は三m（一・二m では bot の着いた輪 二・五m の内で止まり、次の口へ進まなかった＝act bot 1239 (4,21) で八十秒）
      }
    }
    // 12/23 05:10 UTC クラウド 設楽原の持ち主（act bot --mobile 0429：崩478→渡り、本人が奥 (-3,10) で百十秒止まり・詰抜二度でも抜けず）：
    //   柵の口の内の集まり (4,23)（二と三の柵の間）へ着く前（crossWest の前）は、▼が奥から三の柵越しに真っ直ぐ指していた。
    //   奥・蔀の内に居る間は、渡った後と同じく口を順に抜ける次の一点を指す（?k1223pin=0 で前）
    if (K1223PIN && !N.crossWest) {
      const pp = rt.player?.u?.pos, gi = shGateI(EX.c.z), zz = pp ? shZone(pp.x, gi, pp.z) : 0;
      if (zz >= 3 && Math.abs(pp.z - SB.gates[gi]) < 45) {
        const o = N.shGateIn || (N.shGateIn = { x: 0, z: 0 });
        if (shHop(pp, EX.c, gi, o, zz === 4 ? 1 : 3)) return shPinFar(pp, o);
      }
    }
    return !N.crossWest ? EX.c : N.crossFordWest ? EX.bank : EX.ford;
  } finally { SH_ME = false; } }
  // 11/18 クラウド（持ち主）：馬場が退き口から離れて（斬り合いで南へ引かれて）いると、▼が馬場を追って連吾川の中を南へ百m 迷い、
  //   act bot で渡→殿近が三百〜四百秒かかった（本人の跡 (40,-195) で三分）。▼は退き口の四十五m 内の馬場だけを指し、他は退き口
  const baba = rt.flags.rear.units.find((u) => u.name === '馬場信春' && u.alive);
  return baba && Math.hypot(baba.pos.x - NF_REAR.x, baba.pos.z - NF_REAR.z) < 45 ? baba.pos : NF_REAR;
}

// 戦の途中の保存（battle_checkpoint.js・仕様33）：CP1 第一波の後（真田の寄せ）／CP2 山県の柵破りの前／CP3 内藤の寄せ（勝頼の退く前）。
//   段の始まりは nfTick を声なしで先へ流して作り直す（前の段の寄せ手は崩した事にする）
function shCp1(rt) {
  const F = rt.flags, N = F.nf;
  if (F.shIntro) F.shIntro.s = 9;
  if (!N.t0) { N.t0 = rt.t - 10; N.at = rt.t; ST_WALL.start(rt); }
  N.tobi = true;
  if (!F.shTame) F.shTame = { done: true };
  else F.shTame.done = true;
  nfTick(rt, 0.05);
}
function shCp2(rt) {
  const F = rt.flags, N = F.nf;
  if (N.step < 1) shCp1(rt);
  const g = F.waveGroups[0];
  for (const q of [g, g.cavalry]) for (const u of q.units) if (u.alive && u.type !== 'busho') u.fleeing = true;
  N.defendedNorth = true; g.nfAt = g.nfAt || rt.t; g.nfArrive = rt.t - 60;
  // CP2 は酒井隊の成功の後（追加改善の CP）。鳶ヶ巣山がまだなら、次のコマで陥落させる
  if ((F.shTobi?.s || 0) < 2) F.shTobi = { s: 1, at: rt.t - 41, last: rt.t, next: 99 };
  nfTick(rt, 0.05);
}
function shCp3(rt) {
  const F = rt.flags, N = F.nf;
  if (N.step < 2) shCp2(rt);
  const B = F.shBreach;
  if (B && !B.done) {
    // 再開でも実際に柵を倒す。段だけ進めると、続く土屋隊の道に柵が残る。
    if (B.s === 0) { B.arrived = true; B.skipPull = true; B.full = true; ST_BREACH.tick(rt, 0.05); }
    B.there = true;
    const l = B.g.units.find((u) => u.name === '山県昌景');
    if (l?.alive) rt.army.kill(l, null);
  } else if (!B) ST_BREACH.openFence(rt, stCtx(rt));
  nfTick(rt, 0.05); nfTick(rt, 0.05);
  const H = F.shHara;
  if (H && !H.done) { H.there = true; const l = H.g.units.find((u) => u.name === '原昌胤'); if (l?.alive) rt.army.kill(l, null); }
  N.step = 3; N.at = rt.t;
  nfTick(rt, 0.05);
}
// 12/19 14:40 UTC クラウド 設楽原の持ち主：★「斬り合う相手が少ない」。本人が命の四分の一を削った名無しの兵は、味方がとどめでも本人の手柄（関ヶ原・今福と同じ def.heroAssist・army_combat.js heroAssistAll）。?k1219ha=0 で前
const SH_HA = !(typeof location !== 'undefined' && /[?&]k1219ha=0\b/.test(location.search));
const shitaragahara = {
  heroAssist: SH_HA,
  // 12/23 03:10 UTC クラウド 設楽原の持ち主（act bot --mobile 0252 の POSLOG：崩れの後、退き口 (112,34) に着いた馬場の殿の隊を、
  //   647秒に全戦共通の全力の寄せ（all_out.js の前線を張る）が西の柵の際 (13,56) へ送り、殿は柵の際で斬り合い続けて殿の段が始まらず時切れ）。殿の隊は全力の寄せに使わない
  allOutSkip: (rt, g) => g === rt.flags?.rear,
  // 11/9 kaito「なんで鉄砲を持ってないの俺は」：柵の内の鉄砲の戦。火縄銃を持って始め、敵が近づいたら槍・刀へ持ち替える（spec 24〜25）。
  //   携帯でも「持替」の丸を出す（touch.js の touchBattleControls）
  touchBattleControls: true,
  // K692（kaito 11/26「何も始まってないのに足軽隊が前に出ようとして柵に向かって走ってる。柵があるから動けない違和感」）：
  //   全戦の自動の進軍（march_open.js の marchAuto）が、柵の内を三の柵の後ろ (−5,−331) から大宮前の一・二の柵の間 (2,−275) へ
  //   飾りの列（十八人）を毎秒四・四m で駆けさせていた（描かずの通しで 5〜30秒）。この戦は前夜の柵の見回りから始まり、柵の内の兵は持ち場で構えて待つので、進軍の列は出さない
  marchIn: false,
  // 12/12 クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似で 110.9秒に逍遥軒の騎馬衆の将一人を作り 35ms）：騎馬の波の率い手（shitaragahara/k1119.js LEADERS・馬つき）の
  //   形を支度で温める（army_reserve.js warmNamedLater）。武田の家の将は出る時と同じ黒い具足の差し替えの中で作る（namedWrap）。姿・数・出る刻は同じ。?apx nof41busho で前
  namedLater: ST_K1119.LEADERS.map((L) => ({ type: 'busho', faction: L.fac, o: { name: L.name, horse: true, flag: L.flag, invuln: true } })).concat(SH_NK ? [{ type: 'busho', faction: 'takeda', o: { name: '原昌胤', flag: 'takeda' } }] : [])
    // 12/12 23:55 UTC 同じ持ち主（後の 640秒の通し）：殿の段（nfBaba）で馬場隊へ出し直す内藤昌豊（656.8秒 一コマ 67ms・内藤の作り 20ms）。出し直しは黒い具足の差し替えの外なので、見本も差し替えずに作る（noBlack）。?k1212nk2=0 で前
    .concat(SH_NK && !(typeof location !== 'undefined' && /[?&]k1212nk2=0/.test(location.search)) ? [{ type: 'busho', faction: 'takeda', noBlack: true, o: { name: '内藤昌豊', flag: '内藤の胴赤' } }] : []),
  // 12/12 23:40 UTC クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似 900秒）：率い手は九人で、取り置きの上限（四人）を越えて温めるだけになり、
  //   形の置き場から追い出されて 140.6秒 三科形幸 32ms・148.4秒 原昌胤（hara.js の一コマ二人ずつの将・馬）28ms。上限を十に上げ、原も温めて取り置く（一人 0.6MB ほど・使えば手放す）。?k1212nk=0 で前
  namedKeepMax: SH_NK ? 11 : 4,
  namedWrap: (s, mk) => (s.faction === 'akazonae' || s.noBlack ? mk() : shBlackArmy(mk)),
  // 布陣図どおりの奥の層（docs/fujin/shitaragahara.md・army_depth の軽い備）。柵の際と寄せの最前は本物と既存の列
  depth: (rt) => (SH.flip ? DEPTH_SHITARA_FLIP : DEPTH_SHITARA),   // K661：d11（武田の側）は奥の層の側も入れ替える（army_depth_view.js は関数の表も受ける）
  checkpointStep(rt) {
    const N = rt.flags.nf;
    if (!N || rt.flags.ending) return null;
    if (N.step >= 3 && N.naitoSent) return 3;
    if (N.step === 2 && ST_BREACH.active(rt)) return 2;
    if (N.step === 1) return 1;
    // 12/25 F84 ?f84ctx=1（K564・K727）：物見の段（導入）が済み、真田が寄せる前（段0 の後半）は、右上が既に「大宮前の柵で真田隊を止める」。前は段0（戦の始め）の記録になり、続けると導入から流し直して札が①「柵の内で武田の物見を撃って退ける」へ戻った。大宮前の段（shCp1）から続ける
    if (F84CTX && N.step === 0 && N.t0 && !ST_INTRO.active(rt)) return 1;
    return null;
  },
  resumeSteps: [[1, shCp1], [2, shCp2], [3, shCp3]],
  resumeAt(rt, step) { return step === 1 ? NF_NORTH : step === 2 ? { x: SB.x0 - SB.gap - 3, z: ST_BREACH.BZ + 20 } : NF_CENTER; },
  mapBadgeTai: true, // 地図の組の札を「隊N」で出す（hud_map）
  kumiLead: false, // 11/6 fixc1721（五2）：意味の分からない組の小旗の印を出さない
  // 稲生の水準：右上は任務の一行だけ。段の丸・小旗・避ける札・足元の白い輪・空振りの音は出さない。
  // 11/6 fixc1721（九1）：一行の札をやめ、右上に①〜④を並べる（goals5）
  hideMissionDots: true,
  nearbyAllySignLimit: 0,
  // 11/3 b100 ⑧：印は一つだけ。今の目標はいつも持ち場か追う隊なので、ついていく相手の青い印は出さない（金の▼一つ）
  noLeaderFollow: true,
  goalSignNoLabel: true, // 11/4 jin：▼の上に字を出さない（字は使わない・kaito 10/23）
  goalPinNoLabel: true, // 11/19 クラウド持ち主：430秒の写真で行き先の旗の上に「柳田前の柵で寄せ手」の字の札（任務の文の切り出し）→字は出さない
  noPinWords: true,
  noTravelArrow: true, // 11/4 jin（AV15・BH6）：足元・画面の端の矢印は描かない
  noGoalCount: true, // 11/6 fix61（五3）：目標の相手（馬場隊・真田隊）を指す画面の端の赤い矢印（goal_count.js）も出さない
  actionGuideTarget: () => null, // 11/4 jin：追い討ちで殿の兵の上に「ここを攻める」の札を出さない（敵は頭上の赤い▼、行き先は金の▼一つ）
  goalSignOnly: true, // 持ち場の旗・輪・枠のピンも重ねず、頭上の金の▼だけ（場所は missionPin が決め、goals5 の goalTarget が同じ所を指す）
  noGroundGuide: true, // 四方の通し確認で残った足元の楕円を消し、行き先は頭上の▼に揃える。
  noDodgeCard: true,
  noPlayerFoot: true,
  quietMiss: true,
  inouFeel: true,
  missionPinCaption: '',
  missionDetail: () => '',
  missionStatus: () => '',
  // 大きな見出しは決着の時だけ。段の替わりは任務の一行とピンで伝える。
  // 11/3 b100 ⑦：持ち場を移す場面替え（柳田前へ・大宮前の虎口へ）は、画面の真ん中に次の目標を短く出す
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /退却|討死|、退く$|柵へ$|進み太鼓/.test(t),
  // 11/3 b100 ①：どこで・何をするかの一行（「持ち場へ」「柵を守れ」では場所が分からない）
  // 11/6 fixc1721（九1・十1）：右上は①〜④を最初から並べる（goals5.js の shitaragahara と同じ字）。今の一行も同じ字で、途中で言い替えない
  missions: NF_TEXT,
  namedKillCompletesObjectives: false, // 将の討死だけで持ち場への到着・殿の撃退を済みにしない。
  goalsAllRows: false,
  goalVisibleRows: 5, // 六つの目標は今の段を含む五つずつ見せる。
  goalRowsAhead: true, // 開戦時から先の目標も並べ、最後の殿も順に見せる。
  missionOf(rt) { const N = rt.flags.nf; return !N || ST_INTRO.active(rt) ? 0 : N.step <= 1 ? 1 : N.step === 2 && !N.breachDone ? 2 : N.step <= 3 ? 3 : N.step === 4 ? 4 : 5; },
  // 12/05 17:40 NY クラウド matomo（K340）：馬場の討死の後の続きの段（k652m）でも右上が「退き口で馬場信春の殿を討ち破る」のままだった（描いた act bot 450〜500秒）→ 続きの段の間は、その段の任務の一行を出す（?shmore=0 で前）
  missionHeading(rt) { if (SH_MORE && rt.flags.k652m === 'on') { const o = rt.objectives?.find((x) => x.id === 'dp' && !x.state); if (o) return o.text; } return shBabaGone(rt) || nfText(rt, shitaragahara.missionOf(rt));  },
  // 12/09 クラウドわ（おかしい所 510：馬場が408秒で討死した後も四分「退き口で馬場信春の殿を討ち破る」のまま＝死んだ人を討てと言い続けた）：
  //   馬場の討死の後は、右上の目標の行（stages の二つ目）も今の字に。?shbaba=0 で前
  stageGoalText(rt, k) { return k === 1 ? (SH_MORE && rt.flags.k652m === 'on' && rt.objectives?.find((x) => x.id === 'dp' && !x.state)?.text) || shBabaGone(rt) : null; },
  commanderTarget: (rt) => null,
  missionSignTarget: (rt) => null,
  namedGuideTarget: (rt) => null,
  missionPin(rt) {
    const F = rt.flags;
    if (rt.over || !rt.player.u.alive) return null;
    const pt = nfPinPoint(rt);
    if (!pt) return null;
    const q = F.shPin || (F.shPin = { x: 0, z: 0, r: 5, hide: 5 });
    q.unit = null; q.enemy = false; q.waiting = false; q.arrived = false; q.defend = false;
    q.follow = false; q.fire = false; q.gate = false; q.footRing = false; q.area = false; q.passage = false;
    q.x = pt.x; q.z = pt.z; q.r = 6;
    q.post = pt === NF_NORTH || pt === NF_CENTER;   // K1348：柵の内で待つ持ち場。着いた後も印を柵の外の敵へ移さず、盾の絵で「ここを守る」と示す
    // 11/19 クラウド持ち主：430秒の写真で本人がピンの上に立っても旗と矢印が体に重なった→四m に着いたら隠す
    q.hide = q.hideDistance = 4;
    // 12/12 F24：導入の段で持ち場に着いて待っている間は、▼を隠す近さをその段の着いた輪に合わせる（intro.js pinHide・?f24hide=0 で前の 4m）
    if (!F24_HIDE_OFF && ST_INTRO.active(rt)) { const h = ST_INTRO.pinHide(rt); if (h) q.hide = q.hideDistance = h; }
    //   柵際の持ち場（NF_NORTH・NF_CENTER＝敵が寄せるのを待つ所）も同じ：着いた輪（q.r＝6m）の内に入ったら▼を隠す。前は 4m で、三の柵の裏 4.9m に立つと
    //   着いた事になっているのに柵越しの▼が出たままだった（▼へ真っ直ぐ歩く人の真似が柵に 75 秒押し付け）。口を抜ける途中の点は今まで通り 4m
    else if (!F24_HIDE_OFF && (pt === NF_NORTH || pt === NF_CENTER)) q.hide = q.hideDistance = q.r;
    return q;
  },
  // 民は war_people の共有する形で描く。兵の名簿・人数・当たり・戦功へ加えない。
  civilianCrowd: { bounds: { minX: -740, maxX: 740, minZ: -740, maxZ: 740 }, bands: PEOPLE_BANDS },
  singlePassageArrow: false, // 11/6 fix61（五3）：柵のすき間を矢印で示さない
  compactHoldGuide: true, // 持ち場の中心には輪と矢印を置く。
  compactGroundGoalRing: true, // 輪の太さと最小径を抑え、足元の兵や落ちた武具を見せる。
  compactGuardPostRing: true, // 到着後の守備の輪にも小さい表示を適用する。
  smallTaskAreas: true, smallRetreatAreas: true, taskAreaFootRing: true, // 待機・退避の強調も足元の小旗へそろえ、柵際を大輪で囲まない。
  subtleGroundGuides: true, // 持ち場の小さい印を残し、携帯でも兵と柵を見せる。
  keepOpeningTaskLabel: true, // 始まりの「ここへ」で、柵へ進んで槍を構える下知を消さない。
  keepWaitOrderLabel: true,
  waitGuardButtonText: '押して槍を構える',
  compactWaitGuard: true, // 携帯横画面の防御釦は下端に置き、柵際の寄せ手を隠さない。
  meleeControlGuide: true, // 反撃の説明と、下端で押す「つく」「きる」の札をそろえる。
  hidePlayerSign: true, // 通し確認で残った白い楕円を消し、本人の足と地面を見せる。
  compactPlayerSign: true,
  playerSignMinScale: .65, playerSignScale: .65, // 足元のひし形を見失わず、具足と地面も見せる。
  playerFootSignOnly: true, // 振り向く時も本人の全身を白い枠で覆わない。
  passiveGuardStatus: true, // 構えた後は押せない待機札にし、元の構える操作を残す。
  guardStatusText: '槍を構えている', // 構えは討ち取った印ではなく、今の姿勢として伝える。
  compactRouteGuide: true, // 川を渡る道筋は細い点線にし、手前の地面と兵を空ける。
  avoidAllDestinationNotices: true, // 見切れた持ち場の印は操作欄を避け、空いた端で向きを示す。
  foeSignRange: 100, // 11/10 関所1：柵の向こう百六十m の武田の▼が体なしで空に浮いた。体の見える百m までに付ける
  teamSignsOnly: true, // 人型の線を省き、敵は共通の赤い▼で示す。
  compactCombatGuides: true, // 既存の小さな敵の印と短い矢印を使い、兵の姿と槍先を空ける。
  meleeApproachArrowLength: 72, // 追撃で敵へ寄る時も、白い案内線で本人の背を覆わない。
  guideLinkLength: 72, // 札から足元まで戦場を横切らず、指す場所のそばだけに線を残す。
  guideArrowLength: 72,
  swipeArrowLength: 72,
  hideDefenseArea: true, // 持ち場の境と敵の四隅を残し、防御用の大輪を重ねない。
  subtleTargetFrames: true, // 狙う敵の胴を太い箱で覆わず、細い四隅で示す。
  cornerEnemyGuide: true, // 描画側の指定に合わせ、敵の胸と槍を細い四隅で示す。
  enemyCornerSign: true, // 実際に敵を描く側の指定。太い白枠で全身を囲まない。
  compactDestinationSign: true, // 退く旗と矢印を小さくし、寄せ手の姿を隠さない。
  compactDestinationArea: true, // 足元いっぱいに広がる持ち場の輪は省き、旗と下知を残す。
  compactGuardArea: true, // 待つ場所は小さな囲みと字で示し、戦場を空ける。
  compactRetreatSign: true, // 手当てへ戻る案内の旗と矢印を小さくし、前の兵を見せる。
  retreatArrowLength: 72, // 退避先まで長い線を引かず、足元から短く向きを示す。
  retreatLinkLength: 140,
  compactFloorGuides: true, // 近い地面の印が大きく投影された時も、戦場を覆わない。
  compactDodgeGuide: true, singleRetreatArrow: true, // 矢や騎馬から退く時も、小さい輪と短い矢印だけにする。
  openingWait: () => false,
  releaseGuardForAttack: true, // 槍の届くすきには、防ぐ長押しから既存の反撃案内へ渡す。
  // 11/4 jin（Simple・BH6）：「敵をたおせ」の札と敵を指す矢印は出さない。敵は頭上の▼で分かる
  meleeGuide() { return false; },
  waitGuardAllowed(rt) {
    // 持ち場に着いたら寄せ手が来る前から構えられる。移動中の案内は保つ。
    const F = rt.flags, p = rt.player.u.pos;
    if (F.ending) return false;
    if (!F.pursuit) {
      const mark = rt.markers.find(m => m.id === this.guideMarker(rt));
      const pt = mark && (typeof mark.pos === 'function' ? mark.pos() : mark.pos);
      if (pt && Math.hypot(p.x - pt.x, p.z - pt.z) < (mark.guideRadius || 7)) return true;
    }
    // 持ち場へ戻る途中も、近くの敵には構えられる。行き先の札はそのまま残す。
    for (const e of rt.army.units) {
      if (!e.alive || e.team === rt.player.u.team || e.gone || e.fleeing || e.woundOut || e.noTarget || e.invuln ||
          !e.sidearm && (e.type === 'gun' || e.type === 'bow') || Math.abs(e.pos.y - p.y) > 3 ||
          (e.pos.x - p.x) ** 2 + (e.pos.z - p.z) ** 2 >= 64 || rt.army.wallBetween(p, -1, e.pos)) continue;
      return true;
    }
    return false;
  },
  attackOpening(rt, enemy) {
    const P = rt.player, u = P.u, F = rt.flags;
    if (F.ending || rt.over ||
        F.cur?.withdrew && !F.cur.doneWave && F.commandPt &&
          Math.hypot(u.pos.x - F.commandPt.x, u.pos.z - F.commandPt.z) > SH_HOLD_GUIDE.guideRadius ||
        !enemy?.alive || enemy.team === u.team || enemy.gone || enemy.fleeing ||
        enemy.woundOut || enemy.noTarget || enemy.invuln || enemy.atk || enemy.swing && !enemy.swing.done ||
        P.weapon !== 'spear' && P.weapon !== 'sword' ||
        Math.abs(enemy.pos.y - u.pos.y) > 1.5 ||
        Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z) > P.meleeReach(P.weapon === 'sword' ? 'slash' : 'thrust') ||
        rt.army.wallBetween(u.pos, -1, enemy.pos)) return false;
    // 正面の敵が休んでいても、別の敵が打ち込む間は守りを解かない。
    for (const e of rt.army.units) {
      if (!e.alive || e.team === u.team || e.gone || e.fleeing || e.woundOut || e.noTarget) continue;
      if ((e.atk?.target === u || e.swing?.target === u && !e.swing.done) &&
          Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 4.5 &&
          !rt.army.wallBetween(u.pos, -1, e.pos)) return false;
    }
    return true;
  },
  treatmentTaskGuidance: true, // 移動・待機・手当ての長押しを、今できる操作で案内する。
  treatmentApproachLabel: '手当ての旗へ すすむ',
  treatmentMoveCaption: '丸から旗へ なぞって下がる', // 止血は到着後。移動の指なぞりと混ぜない。
  rangedThreatNeedsShot: true, // 発射予告と飛来中だけ警告し、弾込め中は柵を守る下知を残す。
  coverGuideLabel: '柵のうしろへ',
  coverGuideTouchLabel: '長押しで\n柵のうしろへ移動',
  dodgeTurnDuration: 3, // 向き直りの手ほどきから、実際に退く場所の案内へ戻す。
  dodgeTurnInterval: 12,
  dodgeAvoidNotices: true,
  dodgeActionText: '長押しでよける', // 横画面の札で末尾だけ折り返さず、押した時の動きを伝える。
  dodgeActionHelp: () => '矢印の方へよける',
  dodgeTurnLabel: (_rt, right, touch) => touch ? `${right ? '右' : '左'}へ なぞって振り向く` : `${right ? '右' : '左'}へ 振り向く`,
  arrivalLabel: '着いた',
  // 11/6 fixc1721（九1）：距離は m（共通の既定）
  immediateTaskChanges: true, // 渡河・後退・殿への到着で、古い行き先を十秒残さない。
  keepTaskLabel: true, // 近い敵が見えても、柵を離れて倒しに行く下知へ替えない。
  keepTaskPanel: true, // 敵の拡大札へ切り替えず、柵の持ち場と馬場隊への下知を残す。
  keepApproachTaskPanel: true, // 敵へ寄る時も下知を残し、兵の姿は実物の小さい敵印で示す。
  keepGuardTaskLabel: true, // 守備中も持ち場の下知を残し、敵一人を追う札へ動かさない。
  keepTaskWithGuard: true, // 防御の釦を出しても、同じ任務欄に持ち場の下知を残す。
  keepDestinationTask: true, // 配置替え・弾込め・後退の下知を、旗への案内だけにしない。
  hideGuideSteps: true, // 持ち場の下知と重なる歩数の札を省き、戦場を空ける。
  meleeTurnText: '敵のほうへ なぞれ', // 指と矢印を添え、触る場所と向きを示す。
  meleeApproachText: () => isTouch ? '自分から敵へ なぞって進む' : '印の敵へ 進もう',
  waitOrderLabel(rt) { return nfText(rt, shitaragahara.missionOf(rt)); },
  clearTravelGuide: true, // 追撃の旗と行き先の字の重なりを避ける。
  travelGuideLabel: () => '',
  keepRetreatReason: true,
  keepWoundRetreatReason: true,
  retreatGuideLabel(rt, reached) {
    const u = rt.player.u;
    if (!reached) return u.wounds?.bleed > .0001 ? '血を止めるため 下がろう' : 'ここまで下がろう';
    if (u.wounds?.bleed > .0001) return '血を止めよう';
    if (u.hp < u.maxHp * .3) return '仲間のそばで 身を守れ';
    return 'ここで 槍を構えよ';
  },
  introTaskFirst: true, // 横画面でも、人物紹介より先に持ち場の下知を見せる。
  // 11/5 check60（五4）：始まりの札は操作の字でなく、戦の二三行
  // 12/30 史実の紙 docs/specs/shijitsu/shitaragahara.md（K1990-shitara1）：柵が三重かは発掘の裏付けが無い通説なので、始まりの札で言い切らない（?k1230sk=0 で前）
  introText: () => (K1230SK ? '長篠城を救いに来た織田・徳川は、連吾川の西の段に柵を幾重にも組んだ。夜明け、武田勢が川向こうの段丘から寄せて来る。柵の内で仲間と槍を揃え、鉄砲衆を守れ。' : '長篠城を救いに来た織田・徳川は、連吾川の西の段に柵を三重に組んだ。夜明け、武田勢が川向こうの段丘から寄せて来る。柵の内で仲間と槍を揃え、鉄砲衆を守れ。'),
  retreatGuidePath: shRetreatPath,
  // 反撃を受ける間は敵への向きと守りを先に示し、札と矢印を揃える。
  routeGuidePriority: (rt) => !!rt.flags.pursuit && rt.flags.tsuigeki?.stage < 3 && !shChaseCounter(rt),
  movePathDirection: false, // 11/6 fix61（五3）：浅瀬の道筋の矢印・柵の口の矢印は出さない（行き先は真上の▼一つ）
  routeWaymarks: false,
  routeWaymarkLabel: '連吾川を渡る',
  guidePath: () => null,
  placeFrame: () => null,
  dodgeLabel: (rt, direction, rain) => direction || 'いまは さがれ',
  // けがの札は体への影響を示す。追撃の下知と逆向きの案内を常時出さない。
  retreatForLimbWounds: false, // 止血後の手足のけがだけでは退かせない。出血と瀕死の案内は残す。
  woundEffectText: (_rt, slow) => slow ? '足のけが・歩みが遅い' : '腕のけが・突きが弱い',
  guardPurposeText: () => '仲間と槍で止めよう',
  guardPostFrame(rt, guide) {
    // 持ち場に接する柵の一部だけを囲む。大きな枠で寄せ手を覆わない。
    const center = guide.marker.guideDestination?.() || guide.pos;
    const frame = rt.flags.guardFenceFrame || (rt.flags.guardFenceFrame = Array.from({ length:4 }, () => ({ x:0, y:0, z:0 })));
    let gate = SB.gates[0];
    for (const z of SB.gates) if (Math.abs(z + 4.5 - center.z) < Math.abs(gate + 4.5 - center.z)) gate = z;
    const row = Math.max(0, Math.min(2, Math.round((SB.x0 - center.x - 4) / SB.gap)));
    // 11/19 iMac：一の柵の口は z−6〜z。南側の枠は口の南の区画（z−12〜z−6）へ掛ける（口の空きに枠だけ浮かせない）
    //   11/20：三の柵の口は z+12〜z+18。北側の枠は口の北の区画（z+18〜z+24）へ掛ける
    const z0 = center.z >= gate + 4.5 ? gate + 10.5 + (row === 2 ? 6 : 0) : gate - 7.5 - (row === 0 ? 6 : 0);
    for (let i = 0; i < 4; i++) {
      const p = frame[i]; p.x = SB.x0 - row * SB.gap; p.z = z0 + (i === 0 || i === 3 ? 1.8 : 4.2);
      p.y = drawGroundAt(rt.world, p.x, p.z) + (i < 2 ? 1.9 : .1);
    }
    return frame;
  },
  compactIntro: true,
  introPeopleFolded: true, // 携帯の横画面で人物の名を半行に切らない。
  // 四つの目標は新しい進行に揃える。旧進行の渡河・待機の下知で上書きしない。
  taskText: (rt, text) => text,
  // 追撃は各地点の百五十秒で締める。共通の八分で途中の任務と帰り支度を切らない。
  pacingWait: () => true, // 11/6 fixc1721（十1）：時が切れて勝ちにしない。四つの目標を果たして締める
  battleVoices: { lines: { ally: {
    withdraw: ['仲間と並び、槍を敵へ向けよ！'],
    encircle2: ['囲まれた！　仲間と槍を揃えよ！'],
  } } },
  guideMarker: () => null,
  // 追撃では退散中の別隊へ印を移さず、実際に追う殿の兵を示す。
  objectiveEnemies: (rt) => rt.flags.nf?.step === 5 ? rt.flags.rear?.units : null,
  noAllyReports: true, // 遠い武将の掛け声を、使番で繰り返さない。
  // 追い討ちの下知と敵の目前では、柵の修理へ誘わない。
  fenceUseOK: (rt) => !rt.flags.pursuit && !rt.flags.ending && !rt.army.nearestEnemy(rt.player.u, 6),
  groundStandards: true, // 坂でも隊旗の竿を地面から立て、持ち手と旗の位置を合わせる。
  noticeOnce: false, // 再び危なくなった時も知らせる。同文は共通の札で八秒あける。
  nearAllyFadeRadius: 1.05,
  nearAllySolidBody: true, // 視点を兵から避け、入り込む時だけ一人の全身を描画中に避ける。
  nearHoroRadius: 9, // 騎馬の背から張り出す母衣も、近い視点で顔と敵を覆わない。
  nearHoroHide: true,
  nearFlagFadeRadius: 6, // 長い白旗が肩越しの視点へ入る前に、既存の遮蔽判定で避ける。
  nearSpearFade: false, // 周囲の槍を一律に縮めず、視線を塞ぐ柄だけ既存の判定で避ける。
  noWake: false, // 近い兵は同じ位置から本物へ替える。通常兵は消さず、空いた枠だけ使う。
  wakeOK: (rt) => !rt.flags.ending && !rt.flags.chaseCease,
  noReinforcements: true, // 休息の間も、人数だけを見て新手を湧かせない。
  wakeFullSize: true, // 遠景の背丈を本物の人物へ掛けて縮めない。
  botOrders: true, // 虎口の道筋・持ち場・反撃を、走る癖や持ち替えで上書きしない。
  noCouriers: true,  // 戦に加わらない伝令の騎馬は置かない（稲生の標準。kaito 10/24「動かない味方と敵は一切排除」）
  noControlsHelp: true, // 操作の字（なぞって動く・つく）は出さない（操作は尾張の戦で覚える。kaito 10/20）
  enemyTriangleSigns: true, // 敵は頭上の赤い▼で示す（刀の印は使わない。稲生の標準）
  enemySignDepthTest: true,
  enemySignVisible: (rt, u) => sightScreenUnit(rt, u), // 丘・柵・硝煙の向こうに印だけを浮かせない。
  playerRegen: 0.02, // 稲生の標準：斬り合いの合間は命が少しずつ戻る（bot が柵の口で倒れる回が半分あった 10/28）
  // 11/19 iMac n-nagashino（kaito「全ての戦に敵の手加減外して」）：playerTaken 0.3 を外した（柵の煙で武田の手が鈍るのは手加減でなく戦の形なので残す）
  // 12/06 クラウドわ K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）の武田は、屏風で柵へ寄せた
  //   馬場・山県・内藤・真田・土屋・原・小幡を先に。一条・穴山は戦わずに退いた家なので斬り合わせず二線に。山県・小幡は赤備えの旗
  sayu: {
    first: /馬場|山県|内藤|真田|土屋|原昌胤|小幡/,
    still: (name) => /一条|穴山/.test(name),
    flag: (name, flag) => (/山県|小幡/.test(name) ? 'akazonae' : flag),
  },
  spawn: { x: SB.x0 - SB.gap - 3, z: SB.gates[0] + 4.5, heading: Math.PI / 2 },
  shingun: { weather: { time: 'morning', mist: 60, keep: true } },   // 12/08 kaito 進軍の序：明け方、極楽寺山の本陣から柵の内の持ち場へ隊列で進む（march_prologue.js）
  moveLim: 740, // 南北の虎口・両本陣・東の退路を、歩ける場にも収める
  // 11/16 K338（天王寺・岡山の出来へ）：右上の地図を戻し、柵の線から両本陣まで（約六百m）が点で見える半径に。名札も遠目で出す（天王寺と同じ）
  mapBack: true, mapRange: 300,
  // 12/10 クラウドか（renraku 12/09 kaito「布陣図は全部このフォーマット」：山は ▲ と名・右上の見本は軍の名）：全体の地図に
  //   茶臼山〔信長〕・弾正山〔家康〕・丸山〔佐久間と馬場の取り合い〕・才ノ神〔勝頼〕（gunbai.js drawLand・?k1210land=0 で前）
  mapLand: () => ({ peaks: [{ name: '茶臼山', x: CHAUSU.x, z: CHAUSU.z }, { name: '弾正山', x: IEYASU.x - 12, z: IEYASU.z - 40 },
    { name: '丸山', x: MARUYAMA.x, z: MARUYAMA.z }, { name: '才ノ神', x: KATSUYORI.x, z: KATSUYORI.z }] }),
  mapSides: ['織田・徳川', '武田'],
  nameRange: 280, nameRangeSamurai: true,
  taisho: { a: { name: '織田信長', use: true }, b: { name: '武田勝頼', def: true } },
  noTaishoRaid: true, // 柵と川を無視して本陣を狙う共通の新手は出さない
  wakeRoom: 190, // 10/31 245 だと遠くへ戻す・近くで作り直すが 3 分で 500 人を超え、兵の表と写しが増え続けて iPhone で落ちた。190 なら作り直しは 3 分で 60 人ほど
  prelude: false, // 霧の寄せをすぐ始める。共通の待機で隊を止めない。
  // 身の回りの当時の場（timeslip_field.js）。天正三年五月二十一日は今の七月上旬・梅雨の晴れ間。
  // 前日までの雨で連吾川べりの田と畦はぬかるみ、夏草は丈が高い。柵の口ほど踏み荒らされ、倒れた槍・武田方の旗・矢が散る。
  // 柵の内には鉄砲衆の玉薬の俵と織田の幟。追い討ちの東の野も、馬場隊の殿と斬り合った所ほど荒れる。
  timeslip: {
    // 11/6 fixc1721（四6・八1）：地面に槍や矢が林のように刺さって柵の杭と見分けられなかった。散らばりを半分以下に
    wet: 0.25, dust: 0.3, trample: 0.3, debris: 0.45, arrows: 0.15,   // 晴れ間の朝。水たまりは置かない（朝の空を映して白い円盤に見えた）
    // 10/29 手本（長篠合戦図屏風・設楽原の写真）と並べて：原色の緑と、目の前の葉の大きな株が絵に見えた。くすんだ夏草の色と丈へ。
    grass: 0x7b8758, grassTints: [0xc4c2a8, 0xb4b296, 0xa8a286], grassH: 0.85, tallGrass: 0.9,
    flagColors: [0xe8e2d2, 0x1e1c1a, 0x9a2c22],
    fights: [...SB.gates.map((z) => [SB.x0 + 4, z + 4.5, 34]), [REARGUARD.x, REARGUARD.z, 40], [250, -440, 34]],
    sets: [
      { k: 'tawara', x: -14, z: SB.gates[0] - 6, rot: 0.2, n: 6 },
      { k: 'tawara', x: -14, z: SB.gates[1] - 6, rot: -0.3, n: 5 },
      { k: 'nobori', x: -18, z: SB.gates[0] + 14, dx: 0, dz: 4, n: 3, kind: 'oda', h: 5 },
    ],
  },
  // 11/1：共通の既定（本人へ四人が同時に打つ・構えずに受けた一太刀は命の五割）で bot が倒れて負けた。寄せる数・敵の強さ・大軍の見た目は変えず、
  //   一太刀を三割五分（侍は四割強）に、刃を受けた後の2.2秒は次の刃を通さない（同じ一瞬に二太刀・三太刀を浴びない）。
  // 11/2 oda_bot_1102：追い討ちの段で足軽の突きを重ねて倒れた（五回に一回）。一太刀を二割七分半（侍は三割三分）に
  cutFloor: 0.55,
  // 11/14 K119 iMac二十五：前を埋める武田の新手は十六人（携帯八人）。二十八人ずつ足すと上限の手前から一度に越えた
  frontFillSize: 16,
  reserveCap: (isTouch ? 250 : 260) + FAR_REAL_N,   // K292 クラウドせ：川向こうの控えの備（farReal）の分だけ足す   // 待つ備（味方24人ずつ）は上限の三十人手前で足し止める（筋書きの寄せの分を空ける）
  // 11/19 係（天王寺レベルの軍勢）：パソコンは柵の内の布陣の表（fujin_layout.js）の分を足す＝筋書きの寄せ・新手の空きは前と同じ
  // 11/21 クラウド17（司令塔：携帯の本物1101で1コマ28〜35ms）：携帯は柵の全長の分（FENCE_FILL_N 1379）を足さず、本人の近くで起きている柵の列の分（四十）だけ足す（11/21 二段目：二百→四十・槍衆も遠ければ休ませる）。
  //   遠い区間の柵の列は休ませて兵の並びから外す（shIdleFill）ので上限に数えない。上限が大きく、布陣の表の備が際限なく立っていた
  // 12/01 K564：実機の設楽原は 341秒で落ちた（ほかの戦より早い。形の量 117→171MB・近い馬の細かい形 2→10）。記憶の見張り（mem_guard.js）の枠を半分にし、強く返す段を早める
  memGuardLim: { cpu: 24, gpu: 48, geoN: 200, obj: 1500 },
  realCap: isTouch ? (MEM_BUDGET.real ?? 250) : 290 + fujinRealN('shitaragahara') + FENCE_FILL_N + FAR_REAL_N + ST_K1119.KIBA_REAL + ST_K1119.FRONT_REAL,   // 11/29 クラウドす K564：携帯は 250 だけ（280→250。開戦45秒 296→277・135秒 329→302）   // 携帯は 280 だけ（騎馬の波・柵の後ろの将は上限を見ずに立つので数えない）   // 11/19：騎馬の波・柵の後ろの将の分   // K356①：柵の全長を埋める本物の分   // K292：控えの備の分   // 11/13 K119 クラウドわ：柵の帯の本物の鉄砲（携帯30・パソコン40）の分だけ枠を足し、武田の新手の枠を減らさない
  meleeGrace: { rate: 1, burst: 1, interval: 2.2 },
  world: {
    chargeDust: true,   // 11/21 K467 k365-cloud-33：寄せる大勢の後ろに泥しぶきの霞（ぬかるみ・world_haze chargeCloud）
    noboriSam: true, overheadViewFar: 900,   // 11/16 K338：天王寺と同じく名の無い徒の侍も幟を負い（家の旗の林＝厚み）、真上の布陣で地面の端を欠かさない
    noboriBand: 2, blockForm: true,   // 11/14 K292 クラウドせ 14:10：司令塔「塊ごとに同じ幟を10本以上・備を厚い四角に」で四人に一人→二人に一人・blockForm（units_group.js layout）。元：K292 クラウドさ：無名の足軽・鉄砲の四人に一人を高さのそろった幟に（設楽原も天王寺と同じ旗の帯・図鑑の絵）
    noFake: true,   // 11/13 K285：絵だけの兵を作らない。映る兵は全員 戦の中の本物
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物（MB係四）
    playerHorse: true,   // 11/10 関所5：組頭以上は自分の馬（柵の内では下りて後ろに待たせる）
    playerAtkMax: 2,   // 11/1：本人へ同時に打ち込むのは二人まで（共通の既定は四人・player_pressure.js）
    lullDraw: false,   // 11/18 司令塔：間の寄せ（foe_lull.js）を入れた後に act が1100〜1162秒へ延びた（前は556〜742秒）。元を突き止めるまで設楽原だけ切る
    // 小堂は敷地全体の高い地面に床を合わせる。中心だけでは斜面が内陣・外陣へ突き出す。
    // 外観・板床・戸口・石段は既存の共通基準高を使い、設営時だけ地面を測る。
    get interiorFit() { return SETTINGS.quality === 'high'; },
    contactMudParticles: true, hoofMud: true, // 11/18 K365：前夜の雨のぬかるみ。駆ける騎馬の蹄から低く跳ねる泥の粒（土煙は立てない）
    noGroundRipples: true, // 実測の丘と不規則な起伏を使い、川向こうへ等間隔の細波を足さない。
    stableSlopeGrain: true, // 坂の法線から模様を引かず、川向こうまで続く波状の縞を防ぐ。
    longHoro: 'round', // 既存の籠と布の丸い断面を使い、赤い母衣を薄い板にしない。
    terrainTriangles: true, // 本物の兵も、柵・軽い兵と同じ描く地面の面へ足を据える。
    distantTerrainTriangles: true, // 柵際で押し合う軽い兵も、同じ三角形の坂へ足を据える。
    clashTerrainTriangles: true, // 描画を束ねる乱戦兵は、戦の中で接地方法を統一する。
    slopeContactFalls: true, // 携帯でも倒れた腰と胸を坂へ合わせ、接線の上へ体を浮かせない。
    crumpledFlags: true, // 落ちた指物は既存の皺のある形へ。拡大された布を板のように残さない。
    slopeLitter: true, // 坂に落ちる長柄は握りの位置で高さを合わせ、携帯でも中央を浮かせない。
    keepTerrainGrid: true, // 携帯でも足場と同じ格子を描き、兵の足と川面を斜面から浮かせない。
    terrainViewCull: true, // 遠景の地面は見える区画だけ一回で描く。前線と足場は同じ。
    terrainBackfaceCull: true, // 川岸の裏向きの地面だけ送らない。兵の数・足場・影は保つ。
    terrainCullCell: 32, // 細長い前線の画面外を小区画で外す。地面の頂点と描く回数は保つ。
    terrainClipCells: 2, // 規則格子の画面端も二升で選び、遠景の平坦部は元の粗い面を使う。
    highUnitNear: 8, // 八メートル先の甲冑の細部だけ軽い形へ。兵数・入り乱れ・動きは保つ。
    highHumanDetail: 8, // 骨の入った無名兵も甲冑を一体にまとめ、近い本人と武将は細かい姿を保つ。
    completeCrowdLegs: true, // 中の体を隠す距離でも袴と脛の布を残し、草摺と臑当の間を空洞にしない。
    livingSpearHedge: true, // 柵際で止まる後列も、前の味方を避けて長柄を起こし、押し合いへ応じる。
    unitPartCull: true, // 槍が見える兵も、画面外の体の部品は送らない。影の束は残す。
    lowArmyDetail: true, // 志賀と同じ寄せの軍勢を、低だけ早めに軽い形へ。
    seed: 57,
    moveLim: 740,
    mk13: true,   // K1886（12/30 長の指示）：束13 の討死の歩みはこの戦だけ入（旗ありを六本：組の残り 27〜70%・下がり 一分 3 回未満・本人の討ちは増えない）。?mk1227n=0 で前
    groundHalf: 780, // 地面の頂点数は増やさず、南北二キロの柵と後方の山まで収める
    // 視点に付いてくる遠景は低い稜線にし、裾を地面に埋めて朝霞へつなぐ。
    mountainScale: 0.35,
    mountainBase: -80,
    mountainHaze: 0.82,
    mood: 'morning',
    // 11/6 fixc1721（二1・BP）：隣の杭を逆に傾けて上で交わらせた形は、逆茂木の切れ端に見えた。杭を立て並べ、横木を縄で結ぶ柵に（柵の一般の形・設楽原の復元柵）
    bobosakuCrossed: false,
    bobosakuBook: true,// 杭の間 90cm・見える高さ約 180cm（甲冑の本の柵の線画。資料との差 10/28）
    bobosakuGroundMound: false, // 土盛りと空堀は地形で作る。三列の根元へ土の板を重ねない。
    // 長い柵は材質ごとに結合し、画面と影に入る区画だけを描く。破壊は区画ごとに保つ。
    // 11/6 fixc1721（二1・BP）：柵を材質ごとに束ねると、影だけ落ちて柵そのものが描かれなかった（写真で確かめた）。束ねない
    mergeFenceBatches: false,
    distantMaterialBatch: true,
    lowMountainCull: true, // 丘の向こうに全体が隠れた遠い景物だけ送らない。近景と影は残す。
    distantPartCull: true, // 遠い縄などの小部品は既存の寸法判定で省き、柵の杭と横木は残す。
    staticBatchBeforeDraw: false, // 11/6 fixc1721：転送前の選び直しでも柵が消えた。使わない
    staticBackfaceCull: true, // 柵の裏向きの面は送らず、列の密度と影は保つ。
    staticFaceCell: 2, // 長い馬防柵の画面外を二メートル区画で外す。同じ材質は一回で描く。
    distantDetailGrid: 0.05,
    distantDetailNear: 28,
    distantDetailFarGrid: 0.2, // 遠い柵の凹凸だけをまとめ、細い杭と横木の輪郭は既存の判定で保つ。
    distantDetailFar: 64, // 六十四メートル先の凹凸だけ軽くし、細い杭や横木の輪郭保護は保つ。
    middleInfantryArms: true, // 近い控えの中距離の形にも腕・袖を残す。既存の軽い形を共有する。
    highClashDetail: true, // 遠い乱戦の細部だけを省く。兵の数・位置・斬り合いは同じ。
    highClashFarDetail: 24, // 二十四メートル先は輪郭の形を共有し、袖と草摺の細部だけを省く。
    soldierMiddleFarDetail: true, // 鉄砲列の中距離にも遠景の指定を適用し、人数と射撃は保つ。
    clashSoldierLOD: true, // 乱戦の細部は、隊の端でなく兵ごとの距離で選ぶ。
    singleSoldierLOD: true, // 遠近の境でも同じ兵を重ねて送らず、一人一束で描く。
    armyCompactAll: true, // 小隊の遠い列も兵ごとに選び、見えない兵の面だけを省く。射撃と人数は同じ。
    routedSoldierLOD: true, // 敗走先も移動の余裕を含めて細部を選び、兵数と走る動きは保つ。
    armyFarDetail: 36, // 三十六メートルに足踏みの余裕を足した先は輪郭の形へ。人数・隊列・動きは同じ。
    soldierDetailNear: 12, // 十二メートルに移動の余裕を足すまで細かい形を保ち、その先も全員を描く。
    soldierDetailMiddle: 24, // 二十四メートルに足踏みの余裕を足した先は輪郭の形へ。射撃と押し合いは同じ。
    soldierDetailMargin: 3, // 押し引きは実際の位置で測り、足踏みの余裕を三メートル残す。
    tightSceneryCull: true, // 草木の実寸で囲み、画面外の長い株を余分に送らない。
    sceneryViewOnly: true, // 動く影を省いた草木は、近い背後の株も画面へ送らない。
    staticFaceNormalStep: 0.0625, // 丸太の向きの余裕を狭め、裏に隠れる面だけ送らない。
    armyViewCull: true, // 押し合いの位置と槍の余裕を含め、画面外の遠景兵だけ送らない。
    naturalArrowRain: true, // 遠矢も実際の細さと朝霞に合わせ、空に太い黒棒を浮かせない。
    variedMarch: true, strideLimit: 1.1, // 列の歩調を一人ずつずらし、敗走でも腿と膝を振り上げすぎない。移動速度は保つ。
    livingSpearHedge: true, // 槍の列と斬り合いの間は保ち、呼吸と押し返す手元に小さな違いを付ける。
    closeBattleWeight: SETTINGS.quality === 'high', // 押された腰の戻り、敗走の振り返り、胴の接地点をそろえる。
    responsiveBattleMotion: SETTINGS.quality === 'high', // 受け止められた息・追手への振り返り・湿土での沈み込みを実際の出来事へ合わせる。
    contactBraceObstacles: SETTINGS.quality === 'high', // 鉄砲の狙い先や柵越しの敵を押し合いと数えず、槍の前列だけを支える。
    routedFlightPose: SETTINGS.quality === 'high', // 備が崩れた兵も逃げる姿へつなぎ、道が詰まっても雑談や休息へ戻さない。
    groundedFlightPace: SETTINGS.quality === 'high', // 逃げ足は実際に進んだ距離へ合わせ、仲間に詰まった足だけを空回りさせない。
    plantedBattleMotion: SETTINGS.quality === 'high', // 発砲を肩と膝で受け、敗走の倒れ込みと踏んだ足の泥をつなぐ。
    carryFallPosture: SETTINGS.quality === 'high', // 押す肩や逃げる前傾から膝が抜け、直立へ跳ね戻らず倒れる。
    weightedFallTravel: SETTINGS.quality === 'high', // 体が崩れる側へ半歩よろめき、背を討たれた兵は走る勢いを引き継ぐ。
    weightedFallImpact: SETTINGS.quality === 'high', directedFallMud: SETTINGS.quality === 'high', // 倒れる重さと向きへ着地音・泥を合わせ、既存の粒を使う。
    contactDust: SETTINGS.quality === 'high', // 踏みしめた瞬間だけ湿った土を跳ねる。兵と攻撃の密度は保つ。
    // 11/21 cloud-31（司令塔・cloud-17 の 110 秒の写真）：柵の口で五組の硝煙の名残が重なり、幕が武田の寄せを隠していた。名残の濃さ・大きさ・持ちを六割に（一斉射の白煙そのものは残す）
    gunHazeScale: 0.6,
    fallPaceSpread: 0.35, groundedFalls: true, settleSideFalls: true, // 一斉射で倒れる間をばらし、横倒しは肩から地へ寝かせる。
    contactFalls: true, wetEarthBursts: true, // 胴が地を打つ時に具足の音と低く短い泥粒。雨後の土に白い埃を立てない。
    terrainContactFalls: SETTINGS.quality === 'high', // 坂を踏み外して討たれても、元の足の高さへ亡骸を浮かせない。
    slopeContactFalls: SETTINGS.quality === 'high', // 柵へ登る坂でも、倒れた胴の下の地面で支える。
    lifeSizePinnedArrows: true, // 刺さった矢は兵の骨や体の倍率を受けず、実寸のまま残す。
    pinnedArrowAxisScale: true, // 斜めの矢は矢自身の三軸で縮尺を戻し、胴から長い柄を伸ばさない。
    plantedArrows: true, // 地面の矢は鏃を下へ向け、羽だけの黒い板を足元に残さない。
    arrowRainGroundCue: false, // 柵際を白黒の大輪で覆わない。矢の影・警告・退き先は残す。
    muddy: 0.4,   // 前の日までの梅雨の雨で足元がぬかるむ（kaito 11/5 BP。歩みはどこでも一割ほど重い）
    prepareTerrain: shFortGround,   // 連吾川の崖・柵の段・窪地（草木と水面を据える前に地面を細かくする）
    horiAt: shHoriAt,   // 沼の低地と窪地の底は足が六割に落ち、上の柵から撃たれる
    mist: true,
    mistFar: 330, // 朝霞は遠い丘に残し、川向こうの寄せ手と柵の木組みを見せる。
    // 11/14 K292 iMac七：引き（874×402）で川向こうの武田の備が黒い点のまま家の旗の色が読めなかった。逆光の野が霧の端（二百m）で乳白に洗われていたので、
    //   晴れた空気の下限を三百八十m に（兵を描く遠さ・数・敵の見通しは同じ。描く三角形は約4%増）。幟の帯を 2.4→3.1 に（布は約0.8m×3.3m。旗竿の本数は同じ）
    clearAirFar: 380, noboriScale: 2.3,   /* 11/20 長・kaito 11/19「幟が兵の前を壁のように塞ぐ」：0.80×3.35m→0.60×2.48m。2.3 より下は幟でなく横に広い旗の形（units_look.js）になり、かえって壁になる（docs/soldier_look_1119.md 四回目） */
    clearAir: true, fogFar: 170, // 11/14 K292 クラウドせ：場面の霧の端が兵を描く遠さ（八十m）に縛られ、川向こうの武田の旗が乳白に洗われていた。霧だけを空気の見通しへ（天王寺と同じ・兵を描く遠さと数は同じ）
    groundMistScale: 0.22, // 川岸の薄い靄を残し、足元と柵の口を白い帯で隠さない。
    smokeFogFloor: 260, // 硝煙の粒は残し、近い寄せ手まで白い壁で隠さない。
    wetStart: 0.55,      // 前の雨で湿った地面。朝の戦の間は雨を降らせない
    time: 'day',
    mapCastles: [{ name: '長篠城', x: 625, z: 400 }],   // 12/08 kaito 12/04⑩「地図に長篠城の場所を出す」（行けば在る長篠城＝nagashino_far.js の NAGASHINO_NEAR・map_castle.js）
    runnerWay: shRunnerWay,
    moveWay: shRunnerWay,
    fleeWay: shFleeWay,
    waterSlow: true,   // 連吾川・水田で騎馬の加速が落ちる（terrain_tags.js の 'water' タグ。長篠・設楽原 統合版 3〜4 章）
    blockedHint: (rt) => rt.flags.pursuit ? '川向こうの武田勢を追え。浅瀬で足を止めるな' : '柵の口へ回れ。仲間の列に続け',
    paths: [
      [[-176, 10], [-80, 8], [-55, 8]],
      [[-55, -440], [-55, 440]],
      // 土塁の奥の南北道と三つの虎口。急な岸でも、組が徒歩で移れる道を残す。
      [[-6, SB.z0], [-6, SB.z1]],
      // 11/19・11/20 iMac：口は階段（三の柵 z+15・二の柵 z+4.5・一の柵 z−3）。柵の間の筋で折れて外へ出る
      ...SB.gates.map((z, i) => [[-55, z + 4.5], [-6, z + 4.5], [-6, z + 21], [SH_POC[i], z + 21], [SH_POC[i], z + 15], [SH_LANE2[i], z + 15], [SH_LANE2[i], z + 4.5], [SH_LANE[i], z + 4.5], [SH_LANE[i], z + SH_OUT], [SB.x0 + 6, z + SH_OUT], [SB.x0 + 6, z + 4.5]]),
      // 退き口へ続く細い土道。川と虎口の通り方は変えない。
      [[60, MOUTHS[0].z + 4.5], [125, MOUTHS[0].z + 4.5], [REARGUARD.x, REARGUARD.z], [ESCAPE.x, ESCAPE.z]],
      ...PEOPLE_PATHS,
    ],
    height(x, z) {
      // 標高の外側にも周期的な波を並べず、低い不揃いな起伏をつなぐ。
      let h = (shSoilPatch(x, z) - 0.5) * 1.6;
      // 標高の範囲を出た時だけ使う、低い弾正山・丸山と東の丘の続き
      h += 8 * Math.exp(-((x + 85) ** 2) / 3200) + 6 * gauss(x, z, MARUYAMA.x, MARUYAMA.z, 1600) + 18 * gauss(x, z, CHAUSU.x, CHAUSU.z, 16000);
      h += 18 * Math.exp(-((x - 180) ** 2) / 16000) + 12 * gauss(x, z, KATSUYORI.x, KATSUYORI.z, 16000);
      if (DEM) h = demBlend(DEM, demRiver(x, z), z, h, { scale: DEM_SCALE, xyScale: METRES });
      // 標高の粗い格子をそのまま岸へ使うと、浅い川面が斜面に埋まる。
      // 川筋の高さは保ち、岸だけをなだらかにする。地面の頂点数は増やさない。
      for (let i = 1; i < RENGO.length; i++) {
        const a = RENGO[i - 1], b = RENGO[i];
        if (z < a[1] || z > b[1]) continue;
        const rx = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
        const d = Math.abs(x - rx);
        // 川岸は地面の格子二つ分を使ってつなぐ。細い補正だと水面を三角の土が横切る。
        // 大宮前の浅瀬では、さらに広い帯で坂へ戻す。
        const ford = Math.max(0, Math.min(1, (64 - Math.abs(z - (MOUTHS[0].z + 4.5))) / 24));
        if (d < 24 + 18 * ford) {
          let bank = (shSoilPatch(rx, z) - 0.5) * 1.6;
          bank += 8 * Math.exp(-((rx + 85) ** 2) / 3200) + 6 * gauss(rx, z, MARUYAMA.x, MARUYAMA.z, 1600) + 18 * gauss(rx, z, CHAUSU.x, CHAUSU.z, 16000);
          bank += 18 * Math.exp(-((rx - 180) ** 2) / 16000) + 12 * gauss(rx, z, KATSUYORI.x, KATSUYORI.z, 16000);
          if (DEM) bank = demBlend(DEM, demRiver(rx, z), z, bank, { scale: DEM_SCALE, xyScale: METRES });
          const lip = Math.min(1, d / 10);
          bank += 0.45 * ford * lip * lip * (3 - 2 * lip);
          const k = Math.min(1, Math.max(0, (d - 12) / (12 + 18 * ford)));
          h = bank + (h - bank) * k * k * (3 - 2 * k);
        }
        break;
      }
      // 丘には浅く不揃いな起伏だけを足す。等間隔の畝を遠くまで並べない。
      if (x > 60) h += Math.min(1, (x - 60) / 24) * 0.24 * (shSoilPatch(x, z) - 0.5);
      // 柵の前の浅い空堀と、柵の後ろの土盛り
      const fx = SB.x0 + 2.6;
      h -= 0.9 * Math.exp(-((x - fx) ** 2) / 1.6) * (Math.abs(z) < SB.z1 ? 1 : 0);
      const bx = SB.x0 - 2 * SB.gap - 3;
      // 草色の薄い面を重ねず、地面そのものを緩く盛る。粗い地形格子でも裾がつながる幅にする。
      // 虎口と南北の端では高さをなだらかに戻し、通り道を空ける。
      let bankEnd = Math.min(z - (SB.z0 + 2), SB.z1 - 2 - z);
      for (const gate of SB.gates) bankEnd = Math.min(bankEnd, Math.max(gate - 1 - z, z - (gate + 10)));
      const bankFade = Math.max(0, Math.min(1, bankEnd / 12));
      h += 0.75 * Math.exp(-((x - bx) ** 2) / 64) * bankFade * bankFade * (3 - 2 * bankFade);
      // 控えの足元にも浅い土のうねりを残す。虎口の道・川岸・格子の細かさは保つ。
      h += 0.28 * Math.exp(-((x + 30) ** 2) / 240) * bankFade
        * Math.sin(x * 0.17 + Math.sin(z * 0.07)) * Math.cos(z * 0.12);
      return h;
    },
    tint(x, z, h, c) {
      // 柵の並ぶ所は踏み固められて土が出ている
      if (x > -50 && x < SB.x0 + 4 && Math.abs(z) < SB.z1) {
        const patch = shSoilPatch(x, z);
        c.setRGB(0.58 - patch * 0.07, 0.50 + patch * 0.06, 0.34 - patch * 0.03);   // 夏の踏み固めた土。暗い一枚に沈めない（10/28）
      }
      // 草の丘・畦・湿った土を分け、東の追い道にも明暗を残す。
      if (x > 36 && x < 320) {
        // 川岸と奥の丘では元の色へ戻し、草色の帯の継ぎ目も残さない。
        const edge = Math.min(1, (x - 36) / 24, (320 - x) / 24);
        const grass = (0.28 + 0.50 * shSoilPatch(x, z)) * edge * edge * (3 - 2 * edge);
        c.setRGB(c.r * (1 - grass) + 0.31 * grass, c.g * (1 - grass) + 0.34 * grass, c.b * (1 - grass) + 0.21 * grass);
      }
      // 川沿いの湿った田
      if (Math.abs(x - 21) < 14) c.setRGB(c.r * 0.85, c.g * 0.9, c.b * 0.8);
      // 梅雨の晴れ間の夏草は、芝生の原色の緑でなく黄と灰の混じる色（手本の設楽原の野と屏風の土色）。全体の彩りを四分の一落とす。
      const lum = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
      c.setRGB(c.r + (lum - c.r) * 0.25 + 0.012, c.g + (lum - c.g) * 0.25, c.b + (lum - c.b) * 0.25 - 0.006);
    },
    // 追撃の道にも見通しを残す。脇の林は残し、道の真ん中に大木を立てない。
    clear: (x, z) => x > -45 && x < 95 || x >= 95 && x < 260 && Math.abs(z - REARGUARD.z) < 26,
    fieldStage: 'seedling',   // 稲の育ちと水の有無を合わせる（細かな収穫時期は推定）
    paddy(x, z) {
      if (x < 28 || x > 58) return 0;
      if ((Math.floor(x / 11) + Math.floor(z / 16)) % 2) return 0;
      const ex = Math.min(((x % 11) + 11) % 11, 11 - ((x % 11) + 11) % 11), ez = Math.min(((z % 16) + 16) % 16, 16 - ((z % 16) + 16) % 16);
      return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.8) / 0.6));
    },
    // 連吾川の渡渉を扱う浅い流れ。深さは推定で、腰を越す一様な水深にはしない。
    streams: [{ pts: RENGO, w: 4.8, depth: 0.45, surfaceDrop: 0.02 }, { pts: OMIYA, w: 2, depth: 0.8, surfaceDrop: 0.45 }],
    trees: 300,
    groundedSlopeRocks: true,
    rockDrawGround: true,
    rockSlopeContact: true, // 回転後の腹と縁を描く地面へ埋め、追撃路の岩を宙へ残さない。
    curvedRockTufts: true,
    layeredNeedles: true, // 既存の枝葉の形を共用し、杉の一直線の縁を崩す。
    raggedNeedles: true, // 退き口の杉も既存の枝先の形を使い、円錐の平らな縁を崩す。
    tufts: 4200,
    // 武田の陣の丘は木を疎らに（丘に並ぶ武田の備が柵から見えるように）
    treeDensity: (x, z) => (x < -60 ? (Math.abs(z + 65) < 28 || Math.abs(z - 28) < 65 ? 0.12 : 0.65) : x > 168 ? 1 : x > 60 ? 0.12 : 0.3),
    // 11/17 長：柵のすぐ後ろの林は高い引きで黒い汚れと影の筋に見えた（木に読めない）→ その一つを外す。残りは川向こう
    groves: [{ x: 168, z: 20, r: 16, n: 26 }, { x: 150, z: -120, r: 14, n: 20 }],
  },

  *setup(rt) {   // K112：段の間で一コマ返す（yield。battle.js finishBuild）
    if (SH_HA) rt.army.heroAssistAll = true;   // 名無しの兵への本人の傷も数える（def.heroAssist と対）
    shArmy = rt.army;   // 12/12：黒い具足の差し替えが、後のコマで組む兵にも届くように（shBlackArmy）
    SH_PURSUIT = false;   // K356②：戦の始めは柵の守り（all_out を止める）
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（共通の一太刀五割・六割は変えず、この戦だけ）
    rt.player.startGun = true;   // 火縄銃を持って始める（player.js が最初のコマで持ち替える）
    const W = rt.world;
    const F = rt.flags;
    SH_RT = rt; yield 1; { const _r = SH_RT; _r?.cleanupTasks?.add?.(() => { if (SH_RT === _r) SH_RT = null; }); }   // K481 cloud-28：戦を閉じたら手放す（残ると次の戦の間も兵・地形が丸ごと残った）
    // 戦を出たら手放す（持ったままだと戦がまるごと残った。11/8 docs/crash_1108.md）
    rt.cleanupTasks?.add(() => { if (SH_RT === rt) SH_RT = null; });
    const nearMaterial = yield* SHITARA_FIELD.look(rt);   // K651：地面・川・草・畦・苗・石の見た目（武田の d11 と同じ所から建てる）
    // 浅い水面をさらに下げると粗い地面に埋まる。幅を格子に届かせ、膝以下の流れを残す。
    // 遠景の足元も、四隅の平均ではなく描いている地面の三角形に合わせる。
    // この戦の世界だけに付ける。形・材質は使い回し、毎コマの並べ直しはしない。
    yield 1; const addDistantArmy = W.addDistantArmy.bind(W);
    W.addDistantArmy = (o) => {
      // 少人数の控えも袖と草摺のある既存の形へ。遠い大軍の細部は増やさない。
      const smallGuard = o.team === SH.oda && o.count > 0 && o.count <= 48 && !o.people;
      // 視野外の控えも初めから置く。省かれた空の隊は、振り向いても現れず追撃にも付いて来ない。
      if (smallGuard) o = { ...o, farFill: true, near: true, detailPerSoldier: true,
        detailMiddle: o.detailMiddle ?? 48 };
      const h = addDistantArmy(o);
      // 視野の外で形を作らなかった空の軍勢（emptyDistantArmy）。下の書き込みで支度を止めない。
      if (!h.army?.body) {
        if (h.army && !h.army.U) h.army.U = { uNear: { value: 0 }, uRealNear: { value: 0 }, uSplitR: { value: new THREE.Vector3() } };
        return h;
      }
      if (smallGuard) {
        Object(h.army.U.uSplitR.value).x = 28;   // Object()：noFake（K285）の空の入れ物は数の 0 を返す
        h.army.body.userData.soldierDetailNear = 28;
      }
      // 手前十メートルは本物の兵へ任せ、撮り方で簡略な控えを露出させない。
      if (o.team === SH.oda && h.army) h.army.U.uNear.value = 10;
      if (h.army?.parts?.shade) h.army.parts.shade.visible = false;   // 影の板は無い時もある（iw8c_ground_floaters 以後。無いと戦が始まらなかった）
      for (const m of h.children) if (m.isInstancedMesh) {
        const mat = m.material;
        if (mat.userData.shGrounded) continue;
        mat.userData.shGrounded = true;
        const compile = mat.onBeforeCompile;
        const key = mat.customProgramCacheKey.bind(mat);
        mat.onBeforeCompile = (sh, renderer) => {
          compile(sh, renderer);
          // 柵の影でも肌・袖・胴の色を残す。灯りや描く束を増やさず、この戦の控えだけに照り返しを補う。
          if (o.team === SH.oda && mat.vertexColors && !mat.map) {
            sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>',
              'outgoingLight += diffuseColor.rgb * 0.18;\n#include <opaque_fragment>');
          }
          sh.vertexShader = sh.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;',
              'gl_Position = max(abs(aWF.x), abs(aWF.z)) > uHP.x ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mvPosition;');
        };
        mat.customProgramCacheKey = () => key() + '_設楽原の足元';
      }
      return h;
    };
    // 時間切れの直前と帰り支度中は敵が退く。位置を共有し、攻撃の途中でも刃を引く。
    W.def.combatSpace = (army, u) => u.team === SH.tak && (F.chaseCease || F.ending) ? ESCAPE : null;
    yield 1; W.def.farCombatJoin = !(typeof location !== 'undefined' && /[?&]k1219fj=0\b/.test(location.search));   // 12/19 クラウド：遠くの押し合いの口から離れた兵は止めず歩かせる（army_move.js farJoin）
    F.fallenHorses = [];
    // この戦の組頭は一度に一つの下知だけ。共通ファイルの台詞もここで束ねる。
    const say = rt.say.bind(rt);
    const bark = rt.bark.bind(rt);
    // 独立した矢の札を重ねず、任務と同じ知らせ欄で危険を一件だけ伝える。
    rt.army.hooks.onArrowRain = (rain, under) => {
      if (!under || rt.t < 5 || rt.over || rt.ended || !rt.player.u.alive) return;
      F.rainNoticeUntil = Math.max(F.rainNoticeUntil || 0, rt.t + rain.T - rain.t + 0.4);
      rt.hud.notices.push('矢が降る。横へ走れ', 110, Math.max(0.5, rain.T - rain.t + 0.4), 'warn',
        () => !rt.over && !rt.ended && rt.player.u.alive && rain.t < rain.T + 0.4 &&
          Math.hypot(rt.player.u.pos.x - rain.x, rt.player.u.pos.z - rain.z) < rain.r + 4);
    };
    rt.bark = (text, warn) => {
      // 11/6 fixc1721（二2）：設楽原に横槍の場面は無い。共通の『横槍が入った』の声は出さない
      if (/横槍/.test(text)) return;
      text = shGuardVoice(rt, text);
      // 落ちる矢を知らせている間は、同じ危険の声を別の札にしない。
      if (/矢が来る|矢じゃ|矢の雨|笠を傾け|矢が降る/.test(text) && rt.t < (F.rainNoticeUntil || 0)) return;
      // 騎馬を止めた同じ出来事は言い回しにかかわらず一枚の札にする。
      if (/騎馬を槍衾|馬が止まった|馬が棹立ち|槍の穂先に馬|騎馬が柵|馬が柵|柵の前で馬/.test(text)) text = '騎馬が止まった！　槍で受けよ！';
      // 一隊の後退を全軍の退却と取り違えず、追撃の下知と両立させる。
      if (F.pursuit && !F.ending && text === '味方の兵が退き始めた') text = '味方の一隊が下がった。追手は組と進め';
      bark(text, warn);
    };
    rt.say = (who, text, dur = 4) => {
      if (/横槍/.test(text)) return;
      text = shGuardVoice(rt, text);
      if (F.checkingChaseEnd && /追い切れぬ。深追い/.test(text)) return;
      // 道中で殿が反撃している間は、前へ走らせる声より槍で受ける下知を優先する。
      if (shChaseCounter(rt)
          && /印の方へ東へ追え|東の印へ進め。味方と合流して追え|川を渡れ！|槍を捨てて逃げるぞ/.test(text)) {
        text = '敵が振り向いた。仲間と並び、槍で止めよ！';
      } else if (F.pursuit && /槍を捨てて逃げるぞ/.test(text)) {
        text = '馬場隊が退くぞ。仲間と退き道の印へ進め！';
      }
      // 退き口に着いた声も、選んだ攻め方と札に揃える。
      if (F.pursuit && /^馬場の殿が槍を揃えた！/.test(text)) text = F.dpMem?.shiSide && !F.rearFlanked
        ? '馬場隊じゃ！　仲間と横へ回り、槍で突け！'
        : '馬場隊じゃ！　仲間と並び、槍で突け！';
      // 長く留まった時の呼び掛けも今の段へ揃え、殿に着いた兵を東へ走らせない。
      if (F.pursuit && /印の方へ東へ追え|東の印へ進め。味方と合流して追え|川を渡れ！/.test(text)) {
        const at = F.rearGuidePoint, p = rt.player.u.pos;
        text = F.tsuigeki?.stage === 3 ? (F.dpMem?.shiSide && !F.rearFlanked
          ? '仲間と馬場隊の横へ回れ！'
          : at && Math.hypot(p.x - at.x, p.z - at.z) > 12
            ? '仲間と馬場隊の旗へ進め！' : 'ここで仲間と並び、馬場隊へ槍を向けよ！')
          : F.tsuigeki?.stage === 1 ? '浅瀬を渡れ。向こう岸の印へ進め！'
          : F.tsuigeki?.stage === 2 ? '退く馬場隊の印へ。仲間と進め！'
          : '柵の口の印へ進め。仲間と柵を抜けよ！';
      }
      if (F.ending && !F.shYoinVoice && !/^勝ちじゃ/.test(text) && !(F.epilogue && who === '語り')) return;
      // 決着後は戦の時刻が止まる。間を空けた語りと締めの声を待ち行列へ戻さない。
      if (F.ending && (F.shYoinVoice || F.epilogue && who === '語り')) rt._sayGate = rt.t;
      if (who === '組頭' && !F.shYoinVoice && !/^勝ちじゃ/.test(text)) {
        // 後退・合図・追撃へ変わった声は、直前の待機の声で間引かない。
        // 同じ文の八秒制限と札の三枠は、共通の知らせの仕組みに任せる。
        const orderKey = `${rt.phase}:${F.wave}:${!!F.pendingWave}:${!!F.cur?.withdrew}:${!!F.overrunShown}:${!!F.signalPreparing}:${!!F.trap}:${!!F.waveRest}:${F.tsuigeki?.stage ?? -1}:${shChaseCounter(rt)}`;
        if (F.leaderOrderKey === orderKey && rt.t < (F.leaderNextAt || 0)) return;
        F.leaderOrderKey = orderKey;
        F.leaderNextAt = rt.t + Math.max(4, dur);
      }
      say(who, text, dur);
    };
    yield 1; F.holdFlag = nobori(W, -12, MOUTHS[0].z + 10.5, scenarioKey() === 'oda' || SH.flip || rt.def?.odaPost ? 'oda' : 'tokugawa', 4.5);
    F.holdFlag.visible = false; rt.scene.add(F.holdFlag);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield* SHITARA_FIELD.fence(rt, nearMaterial);   // K651：三重の馬防柵と虎口（武田の d11 と同じ所から建てる）
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 11/29 クラウド設楽原（K564）：途中で出る名のある騎馬の将（波の率い手・山県・原・土屋）の一人目の作りが携帯で一コマ 16〜36ms（具足の形の置き場の取り逃し）。
    //   読み込みの間に同じ見た目を一度作って消す（河田・今福と同じ prewarmSteps）。見た目・数・強さは変わらない
    yield* prewarmSteps(rt, [
      ...ST_K1119.LEADERS.map((L) => ({ team: SH.tak, o: { faction: L.fac }, list: [{ type: 'busho', n: 1, o: { name: L.name, horse: true, flag: L.flag } }, { type: 'samurai', n: 1, o: { flag: L.flag } }] })),
      { team: SH.tak, o: { faction: 'akazonae' }, list: [{ type: 'busho', n: 1, o: { name: '山県昌景', horse: true, flag: 'akazonae' } }] },
      { team: SH.tak, o: { faction: 'takeda' }, list: [{ type: 'busho', n: 1, o: { name: '原昌胤', flag: 'takeda' } }, { type: 'busho', n: 1, o: { name: '土屋昌次', flag: 'takeda' } }] },
      // 12/12 10:55 UTC クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似）：後の段で初めて出る馬の将の一人目の作り（一条信龍 633秒 42ms・松平信康 502秒 28ms・甘利信康 561秒）も温める。?k1212pw=0 で前
      ...(typeof location !== 'undefined' && /[?&]k1212pw=0/.test(location.search) ? [] : [
        { team: SH.tak, o: { faction: 'takeda' }, list: [{ type: 'busho', n: 1, o: { name: '一条信龍', horse: true, flag: 'takeda' } }, { type: 'busho', n: 1, o: { name: '甘利信康', horse: true, flag: 'takeda' } }] },
        { team: SH.oda, o: { faction: 'tokugawa' }, list: [{ type: 'busho', n: 1, o: { name: '松平信康', horse: true, flag: 'tokugawa' } }] },
      ]),
      // 12/12 13:10 UTC クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似で 417.2秒に徳川家康の本陣の供回りの騎馬の侍を一人作り 42ms・lord_retinue.js）：
      //   同じ家の色の馬の侍を支度で一度作って消す。?k1212rw=0 で前
      ...(typeof location !== 'undefined' && /[?&]k1212rw=0/.test(location.search) ? [] : [
        { team: SH.oda, o: { faction: 'tokugawa' }, list: [{ type: 'samurai', n: 1, o: { horse: true, armor: FACTION.tokugawa.busho ?? FACTION.tokugawa.armor } }] },
      ]),
    ]);
    // 12/12 13:05 UTC クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似で 460.6秒に使番が二騎同時に出て、作り置き一騎の後の二騎目を一コマで作り 13ms）：
    //   自分の側の使番を支度で二騎作り置く（denrei.js prewarmRunner・戸次川・香椎と同じ）。?k1212sr=0 で前
    // 12/12 20:40 UTC クラウド 設楽原の持ち主（13:33 の残り・使番 367秒 19ms）：知らせの使番は家を F.oda ? 'oda' : 'tokugawa' で頼む（shReport）のに、
    //   作り置きは本人の隊の家で作っていて当たらない事があった。知らせの家で二騎、号令の使番（battle.js sendRunner＝既定 'oda'）が違う家なら一騎足す。?k1212sr2=0 で前
    yield 1; const SR2 = !(typeof location !== 'undefined' && /[?&]k1212sr2=0/.test(location.search));
    // 12/13 00:05 UTC 同じ持ち主（_f19 640〜736秒の通し三本で 255・474・542・585・632秒に使番の作り 13〜21ms＝作り置き二騎の後の三騎目）：知らせの家の作り置きを三騎に。?k1212sr3=0 で前
    const SR3 = !(typeof location !== 'undefined' && /[?&]k1212sr3=0/.test(location.search));
    const repFac = scenarioKey() === 'oda' || SH.flip || rt.def?.odaPost ? 'oda' : 'tokugawa';
    if (!(typeof location !== 'undefined' && /[?&]k1212sr=0/.test(location.search))) try {
      if (!SR2) prewarmRunner(rt, 0, rt.player?.group?.faction || 'oda', 2);
      else { yield 1; prewarmRunner(rt, 0, repFac, SR3 ? 3 : 2); yield 1; if (repFac !== 'oda') prewarmRunner(rt, 0, 'oda', 1); }
    } catch (e) { /* 出る時に作る */ }
    // 三重目の柵の後ろの土盛りと、前の浅い空堀は地形（height）だけで作る。
    F.broken = 0;
    // 総勢は戦後の解説へ。足元の討死から全軍の残数を推定して知らせない。
    // 織田家編では、織田の鉄砲奉行（前田利家）の下の足軽として柵の内に立つ。戦の流れは同じで、上役・家・持ち場の旗だけ替わる
    const oda = (scenarioKey() === 'oda' || SH.flip || rt.def?.odaPost) && !rt.G.lord;   // K661：d11 も織田の筋と同じ柵の持ち場。odaPost：もしも編①（b_if01_nagashino.js）も織田の持ち場
    F.oda = oda;
    F.boss = oda ? '前田利家' : '大久保忠世';
    F.canLead = rt.G.lord || rt.G.rank >= 1;
    F.canGun = rt.G.lord || rt.G.rank >= 4;
    F.noticePt = { x: 0, z: 0 };
    F.voice = '組頭';
    const odaZ = 190;   // これより北（-z）は織田の持ち場（通説どおり織田が北寄り、徳川が南）
    // 鉄砲組：三重それぞれの柵のすぐ内。号令があるまで撃たない
    F.guns = [];
    // 11/9 仕様（鉄砲の密度）：口ごとに五組。本人の近く（軽い兵を描かない 150m の内）を本物の鉄砲兵で厚くする。左右へ三十メートルずつ並ぶ
    yield 1; for (const mouth of MOUTHS) for (let i = 0; i < (mouth === MOUTHS[2] ? 3 : 5); i++) {   // 竹広（本人が行かない徳川の口）は三組のまま
      const z = mouth.z + (i - (mouth === MOUTHS[2] ? 1 : 2)) * 13;
      // 各組四挺。傷を人数で割らず、三つの口に本物の射手を残す。
      // 11/14 K119 iMac二十五：竹広（本人から六百m南・本人が行かない口）は一組四挺。本物の兵の上限290の内に収める
      // 11/15 iMac三十四（K210）：本物の兵が始めから367人（上限290）。本人の行く二つの口は一組六挺（五組で三十挺）、本人が行かない竹広は二挺に
      const gunN = mouth === MOUTHS[2] ? 2 : K1224NK ? 4 : mouth === MOUTHS[1] ? 5 : 6;   // 柳田前は五挺（野々村は本人の始めの口なので六挺）   // 11/9 設楽原の仕様（鉄砲の密度が最重要）：一組四挺から七挺へ。三組で一つの口に二十一挺
      // 各柵のすぐ内へ本物の射手を振り分ける。第一柵へ寄せ切ると、近い軽い兵を隠す間は二・三の柵が空になる。
      // K653①（kaito 11/25「柵の内で物見を撃つ所、鉄砲隊が柵へ歩き続け柵に止められている」）：柵は区画ごとに折れて東西へ −1.2〜+2.3m ずれる。
      //   一律の x（柵の芯から一・二m）だと、折れの出た区画の前の持ち場が柵の杭・縄と重なり、着けずに押し続けていた。
      //   組の幅（z±7）の内で一番西へ出た区画の線から二・二m 内へ置く（着いたら止まって構える）
      const gunX = shFenceXMin(F.fence, i % 3, z, 8, SB.x0 - (i % 3) * SB.gap - 1.2) - 2.2;
      F.guns.push((yield* allyGroup.k(rt, { faction: z < odaZ ? 'oda' : 'tokugawa', name: mouth === MOUTHS[0] ? '野々村の鉄砲組' : mouth === MOUTHS[1] ? (['佐々の鉄砲組', '前田の鉄砲組', '塙の鉄砲組'][i] || '柳田前の鉄砲組') : mouth.name + 'の鉄砲組', fixed: true, fullStrength: true, noGuard: true, anchor: { x: gunX, z }, facing: Math.PI / 2, width: gunN > 4 ? 12 : 8, spacing: gunN > 4 ? 1.4 : 2, ranks: 1, aggro: 44, holdFire: true, dmgMult: 0.8 }, [{ type: 'gun', n: gunN }])));
      if (mouth === MOUTHS[0]) F.guns[F.guns.length - 1]._fieldWait = true;
      F.guns[F.guns.length - 1].shRank = i % 3;
    }
    // 五人の鉄砲奉行は、自分の備の控えとともに持ち場に残る。
    F.officers = [];
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; for (const [name, x, z, fac] of ALLIED_POSTS.slice(2, 7)) {
      yield 1; const q = yield* allyGroup.k(rt, { faction: fac, name: name + 'の控え', fixed: true, fullStrength: true, noGuard: true, anchor: { x, z }, facing: Math.PI / 2, width: 6, aggro: 6, formation: 'yari' },
        [{ type: 'busho', n: 1, o: { name, invuln: true } }, { type: 'samurai', n: 1 }]);
      // 柵から離れた奉行の控えに供回りを足さない（本物の兵の枠を柵際の鉄砲へ回す）
      yield 1; q.noRetinue = true;
      // 控えは奉行と侍二人だけ残す（共通の付き人で十五人になっていた）。枠は柵際の鉄砲組へ回す
      for (const u of q.units.slice(3)) {
        if (u.name) continue;
        if (u.mesh) rt.scene.remove(u.mesh);
        const ai = rt.army.units.indexOf(u); if (ai >= 0) rt.army.units.splice(ai, 1);
        u.alive = false; u.gone = true;
      }
      q.units = q.units.filter((u) => !u.gone);
      // 11/29 09:00 クラウド設楽原の持ち主：外した供回りが組の初めの数（initial）に残り、立つ者が二割を切ったと見られて、
      //   開戦一分で五人の奉行の控えが一太刀も受けずに崩れ（order flee）、柵から百五十〜三百五十m 西へ走り去っていた。初めの数を残した者に合わせ、持ち場から退かせない
      q.initial = q.units.length; q.noRout = true;
      // 12/05 クラウド 設楽原の一時間の持ち主：三人の控えは共通の K468（army_think.js：供が三人以下の将は近くの八人より大きい隊の後ろへ入る）に掛かり、
      //   奉行本人だけが百四十五秒ごろ持ち場から四十m 北の予備の槍組 (-5,0) の後ろへ離れ、組が二つに割れて「持ち場へ歩けず」と出ていた（act bot 1428〜1447・前田・佐々・塙）。
      //   控えは持ち場に残る役で供の侍二人が付くので、K468 の退きを掛けない（?shnolone=0 で前）
      if (SH_NOLONE) q.noLone = true;
      F.officers.push(q);
      if (name === F.boss) F.okubo = q.units[0];
    }
    yield 1; if (!F.okubo) {
      const q = yield* allyGroup.k(rt, { faction: 'tokugawa', name: '大久保忠世の控え', fixed: true, fullStrength: true, noGuard: true, anchor: { x: -10, z: 372 }, facing: Math.PI / 2, width: 6, aggro: 6, formation: 'yari' },
        [{ type: 'busho', n: 1, o: { name: '大久保忠世', invuln: true, horse: true } }, { type: 'samurai', n: 2 }]);
      F.officers.push(q); F.okubo = q.units[0];
    }
    // 11/19 kaito：名のある将を柵のすぐ後ろの最前列へ（馬上・名入りの旗・馬印）。placeFamous より先に作る
    yield 1; try { yield 1; yield* ST_K1119.frontLordsK(rt, { allyGroup, umajirushi }); } catch (e) { console.warn(e); }
    // 11/13 K119 クラウドわ（kaito「柵の前に鉄砲兵がほとんどいない→端から端まで埋める」）：三つの口の間の柵（-500〜500m のうち口から遠い帯）は
    //   K285 で絵の鉄砲列が無くなり空だった。帯ごとに本物の小さな鉄砲組を三つの柵へ順に置く（口の斉射の番には入れず、寄った敵を撃つ）
    yield 1; F.lineGuns = [];
    [-470, -425, -215, -165, 100, 150, 200, 250, 425, 470].forEach((z, i) => {
      // 11/15 クラウドわ：南の端の二組は初めから柵の端（k334Flank の据え場）に置く（62秒で七十m一息に飛んでいた）
      const fl = z > 400 ? (z > 450 ? 1 : 0) : -1;
      const own = shFenceOwner(fl >= 0 ? fl : i % 3, z, z < odaZ ? 'oda' : 'tokugawa', true);   // K732②：受け持ちの将の鉄砲衆
      const q = allyGroup(rt, { faction: z < odaZ ? 'oda' : 'tokugawa', name: own.name, noRetinue: true, fixed: true, fullStrength: true, noGuard: true, anchor: fl >= 0 ? { x: SB.x0 - 3 - fl * 4, z: SB.z1 - 3 - fl * 5 } : { x: shFenceXMin(F.fence, i % 3, z, 5, SB.x0 - 1.2 - (i % 3) * SB.gap) - 2.2, z }, facing: Math.PI / 2, width: 8, spacing: 1.6, ranks: 1, aggro: 44, fire: true, holdFire: false, dmgMult: 0.8 }, [{ type: 'gun', n: 2, ...(own.o ? { o: own.o } : {}) }]);   // 11/15 iMac三十四（K210）：口から遠い帯は二挺（十帯で三十→二十）   // 11/14 K119 iMac二十五：パソコンも三挺（本物の兵が316人で上限290を超えていた）
      if (z > 400) q.directOrders = true;   // K334：南の端の二組は大久保が自ら下知する（k334Flank で柵の端へ据え直す）
      q.stay = true;   // 11/20 K365：持ち場の柵の鉄砲衆が目標を追って6m 流れ、行き来していた（70秒で向きの反転が最大19回）。denseGuns と同じく柵を離れない
      q.noCard = !K_SHCARD_OLD;   // 12/05 クラウド 設楽原の持ち主（⑥写真 110秒）：柵の持ち場の小組を下の札に出さない（札四枚のうち二枚が同じ『佐々の鉄砲衆』で見分けが付かず、佐久間・滝川の備が押し出された）
      F.lineGuns.push(q);
    });
    // 11/17 iMac n-nagashino K356①（kaito「柵の中に味方が10〜100人しかいない」「本物で全長」）：三重の柵の全長（-495〜495m）を、
    //   口の斉射の組と帯の鉄砲衆の無い所も、本物の小さな組で切れ目なく埋める。一の柵・二の柵は鉄砲衆三挺、三の柵は槍衆三人。
    //   持ち場で立って撃つだけ（fixed・hold）。遠い兵は共通の LOD（units.js の farSim）で考えと動きが軽くなる。枠は realCap に FENCE_FILL_N を足した
    F.fillGuns = [];
    yield 1; {
      const busy = [...MOUTHS.map((m) => m.z), ...F.lineGuns.map((q) => q.anchor.z)];
      // 戦の見せ場（大宮前〜柳田前・z -340〜80）は十五m ごと、ほかは三十m ごと
      for (let k = 2; k < 3; k++) for (let z = -492 + k * 10; z <= 492; z += (z > -350 && z < 90 ? 15 : 30)) {   // K356 三段目：一・二の柵は下の切れ目ない鉄砲の列に任せ、ここは三の柵の槍衆だけ
        if (busy.some((bz) => Math.abs(bz - z) < (MOUTHS.some((m) => m.z === bz) ? 44 : 14))) continue;
        const gun = k < 2;
        const own = shFenceOwner(k, z, z < odaZ ? 'oda' : 'tokugawa', gun);   // K732②：受け持ちの将の槍衆
        const q = yield* allyGroup.k(rt, { faction: z < odaZ ? 'oda' : 'tokugawa', name: own.name, noRetinue: true, fixed: true, fullStrength: true, noGuard: true,
          anchor: { x: shFenceXMin(F.fence, k, z, 4, SB.x0 - 1.2 - k * SB.gap) - 2.2, z }, facing: Math.PI / 2, width: 5, spacing: 1.6, ranks: 1, aggro: gun ? 44 : 6,
          fire: gun, holdFire: !gun, dmgMult: 0.8, formation: gun ? 'line' : 'yari' },
          [{ type: gun ? 'gun' : 'ashigaru', n: K1442M && !MOUTHS.slice(0, 2).some((m) => Math.abs(m.z - z) < 60) ? (z > -350 && z < 100 ? 2 : 1) : 3, ...(own.o ? { o: own.o } : {}) }]);
        q.noCard = !K_SHCARD_OLD;
        q.shFill = true; q.stay = true; F.fillGuns.push(q);   // 11/20 K365：柵を離れない
      }
    }
    // 11/17 K356①二段目（長「三m に一人では足りない・柵の内を二〜三列の鉄砲の列に」）：本人が戦う大宮前と柳田前の口の左右四十五m は、
    //   一の柵・二の柵の内に鉄砲衆を六挺ずつ一・六m 間で隙間なく並べる（口の開き十二m は空ける）。全長の残りは上の小組のまま
    // 11/17 K356①三段目（kaito「長篠全然入ってない」「本物で全長」）：一の柵・二の柵の内の全長（-495〜495m）に、鉄砲衆を八挺ずつ一・六m 間で
    //   切れ目なく並べる（口の開き六m だけ空ける）。持ち場で立って撃つだけ（fixed・hold）。遠い兵は共通の farSim で考えと動きが軽くなる
    F.denseGuns = [];
    yield 1; const noFill = typeof location !== 'undefined' && /[?&]shfill=0\b/.test(location.search);   // 測り比べ用（?shfill=0 で切れ目ない列を作らない）
    // 11/17 軽さ（iPhone の真似 1コマ 25.8→60ms）：本人が戦う大宮前〜柳田前（z -340〜90）は二列とも一・六m 間、そこから外は一の柵だけ三・二m 間（遠目には切れ目なく見える）
    const k542Slots = [];
    if (K542T) { const st = 19.2 * shMemK(-100), sp2 = 2.4 * shMemK(-100); for (let kk = 0; kk < 2; kk++) for (let z = isTouch ? -269 : -264.8 /* 今ある組（携帯 -286・-252…／パソコン -255・-236…）の間 */; z < 36; z += st) if (shWalkZ(z) && !MOUTHS.some((m) => Math.abs(m.z - z) < 8)) k542Slots.push({ k: kk, z, sp: sp2 }); }
    for (let k = 0; k < (noFill ? 0 : 2); k++) for (let z = -489; z <= 489; z += (z > -350 && z < 100 ? (K653_OLD ? (k ? 25.6 : 12.8) : 19.2) * shMemK(z) : isTouch ? 51.2 : 25.6)) {   // K542 11/20：見せ場の外もパソコンは三・二m 間（六・四m 間では柵がすっからかんに見えた）
      if (MOUTHS.some((m) => Math.abs(m.z - z) < 9)) continue;
      const band = z > -350 && z < 100;
      if (!band && k > 0) continue;
      let sp = !band ? (isTouch ? 6.4 : 3.2) : (K653_OLD ? (k ? 3.2 : 1.6) : 2.4) * shMemK(z);
      let cz = z + sp * 4 - 6.4, mouth = null;
      // 12/24 K356（mi-d の数え：携帯は本人の 45m 内に鉄砲 約50 が居るのに、列の間 四・三m の三段で写真では柵の際に二、三人）：
      //   携帯の大宮前・柳田前の口の両脇の組だけ、数は変えずに口の脇へ寄せて一・四m 間に詰める（口から四〜十五m）。?k1224k356=0 で前
      if (K1224K356 && isTouch && band) {
        const m = MOUTHS.slice(0, 2).find((mm) => Math.abs(cz - mm.z) < 30);
        if (m) { sp = 1.4; cz = m.z + Math.sign(cz - m.z || 1) * (4 + sp * 4); mouth = m; }
      }
      const rk3 = K808_OUT && k === 1 && shWalkZ(z);   // 12/08 三段：本人の歩く大宮前〜柳田前は二の柵の列を二段に（一の柵と合わせ鉄砲三段・その後ろに三の柵の槍衆）   // K653⑤（kaito「柵に集まる所は隊列をきっちり。一段目も二段目も詰める・一段目に人が多すぎる」）：見せ場は一・二の柵とも二・四m 間で同じ厚さに（一の柵 1.6m・二の柵 3.2m の偏りをやめる。人数は一割ほど減る）   // 11/17 軽さ：見せ場の一の柵は一・六m、二の柵は三・二m、見せ場の外は一の柵だけ六・四m（遠目には帯に見える）
      // 12/23 立身クラウド K542（kaito「後ろに詰めるんじゃなく、すっからかんの柵の所に鉄砲兵を詰めて」）：兵の枠で一組二人まで減り、柵の一キロに薄く散って
      //   本人の前後の柵が空いて見えた。本人の歩かない端の組（遠くは軽い列だけで帯に見える）を、歩く大宮前〜柳田前の組と組の間へ回す。人数は増やさない。?k542t=1 で入り（既定は切り）
      const mv = K542T && !band ? k542Slots.shift() : null, kk = mv ? mv.k : k, zc = mv ? mv.z : cz, spq = mv ? mv.sp : sp;
      const own = shFenceOwner(kk, zc, (mv ? zc : z) < odaZ ? 'oda' : 'tokugawa', true);   // K732②：受け持ちの将の鉄砲衆
      const q = yield* allyGroup.k(rt, { faction: (mv ? zc : z) < odaZ ? 'oda' : 'tokugawa', name: own.name, noRetinue: true, fixed: true, fullStrength: true, noGuard: true,
        anchor: { x: K653_OLD ? SB.x0 - 1.6 - kk * SB.gap : shFenceXMin(F.fence, kk, zc, spq * 4, SB.x0 - 1.2 - kk * SB.gap) - 1.9, z: zc }, facing: Math.PI / 2, width: spq * 8, spacing: spq, ranks: rk3 ? 2 : 1, aggro: 44,
        fire: true, holdFire: false, dmgMult: 0.8, formation: 'line', ...(K1442M && mouth ? { capKeep: mouth === MOUTHS[0] ? 8 : 5 } : {}) },
        [{ type: 'gun', n: K1442M ? (mouth ? 8 : band ? 2 : 1) : rk3 ? 16 : 8, ...(own.o ? { o: own.o } : {}) }]);
      q.noCard = !K_SHCARD_OLD;
      q.shFill = true; q.stay = true; F.denseGuns.push(q);   // 柵を離れない（追い討ちの共通の「かかれ」で虎口へ押し寄せ、本人の渡る道を塞いだ）
    }
    // 列を機械的に回さず、別の組が弾込めの間を補う。
    yield 1; F.bands = assignBands(F.guns);
    ST_WALL.install(rt, { SB, MOUTHS, ZONES });   // 鉄砲の壁（shitaragahara/teppo_wall.js）
    for (const q of F.guns) q.fireArc = Math.PI * 80 / 180;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    F.hudBands = null; F.hudZone = null;
    // 槍の組：動く一組と、南北の虎口に残る守り。大将本人を連れ回さない。
    const ok = yield* allyGroup.k(rt, { faction: 'oda', name: '大宮前の槍組', noRetinue: true, fixed: true, fullStrength: true, noGuard: true, yariRanks: 3, anchor: { x: ALLIED_POSTS[1][1], z: ALLIED_POSTS[1][2] }, facing: Math.PI / 2, width: 16, aggro: 6, formation: 'yari', order: 'hold' },
      // 滝川一益本人は持ち場の備（旗本に囲まれる）に残し、動く槍組は名の無い侍大将が率いる
      [{ type: 'busho', n: 1, o: { name: '侍大将', invuln: true, horse: true, weapon: 'spear' } }, { type: 'ashigaru', n: 7 }]);
    F.sengoku = ok.units[0];
    F.spears = [ok];
    yield 1; for (const [z, fac] of [[MOUTHS[0].z + 4.5, 'oda'], [MOUTHS[1].z + 4.5, 'oda'], [42, 'oda'], [MOUTHS[2].z + 4.5, 'tokugawa']]) {
      yield 1; F.spears.push((yield* allyGroup.k(rt, { faction: fac, name: '槍組', noRetinue: true, fixed: true, fullStrength: true, noGuard: true, anchor: { x: z === 42 ? SB.x0 - 2 * SB.gap - 1 : SB.x0 - 2, z }, facing: Math.PI / 2, width: 16, aggro: 6, formation: 'yari', order: 'hold' },
        [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: Math.abs(z) < 60 ? 4 : 2 }])));   // 11/15 iMac三十四（K210）：6・3→4・2（始めの本物 294・上限290）
    }
    // 予備隊（長篠・設楽原 統合版 37・45 章）：柵の後ろに控え、いちばん危ない区画へ自動で動く・向き直る（reserveTick が毎コマ判断）
    yield 1; F.reserve = yield* allyGroup.k(rt, { faction: oda ? 'oda' : 'tokugawa', name: '予備の槍組', fixed: true, fullStrength: true, noGuard: true, anchor: { x: SB.x0 - 2 * SB.gap - 5, z: 0 }, facing: Math.PI / 2, width: 14, aggro: 8, formation: 'yari', order: 'hold' },
      [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }]);
    F.spears.push(F.reserve);
    // 柵の守りは敗走の連鎖で消えない。傷と討死は残し、援護へ戻る時を作る。
    for (const q of F.spears) { q.defMult = 1.6; q.noRout = true; q.shSpear = true; }   // shSpear：柵越しに寄らず口を回る（shRunnerWay）
    yield 1; const n = Math.min(30, (RANKS[rt.G.rank] || RANKS[0]).squad);
    // 設楽原は鉄砲の見せ場：組の中身を城下・出陣前で決めていなければ（makeSquad の側で kumi が優先される）、
    //   既定で三分の一ほどを鉄砲にして持たせる（柵の内で鉄砲隊を率いる役目）
    F.bigGun = n ? Math.max(1, Math.round(n / 3)) : 0;
    if (n) rt.makeSquad({ x: SB.x0 - 2 * SB.gap - 4, z: SB.gates[1] + 8 }, Math.PI / 2, F.bigGun ? [{ kind: 'spear', n: n - F.bigGun }, { kind: 'gun', n: F.bigGun, ranks: 2 }] : [{ kind: 'spear', n }]);
    // 守兵は遠くなっても消さない。新手も初めから置き、枠のための退場を使わない。

    // 本物の列の左右と奥は、同じ向きの軽い鉄砲・槍の列でつなぐ。
    // 開戦時に一度だけ並べる。南北の柵全体を三列でつなぎ、中央の槍だけ奥へ厚くする。
    // 槍の控えは西へ寄せる。持ち場を結ぶ道と、押し返す奥の柵（x=-21）を空ける。
    // 虎口と本物の兵の足もとは空け、兵の判断処理は増やさない。
    yield 1; const guardUnits = [...F.guns, ...F.lineGuns, ...F.spears, ...F.officers].flatMap((g) => g.units);
    // 11/13 K119：柵の守り（鉄砲・槍・組頭）は本物の数の枠でも外さない（depth_reserve.js frontFill が遠い口の鉄砲を56人外し、柵が空になっていた）
    for (const u of guardUnits) u.keepReal = true;
    for (const fac of ['oda', 'tokugawa']) for (const kind of ['gun', 'spear']) for (const rank of kind === 'gun' ? [0, 1, 2] : [0]) {
      const gunX = SB.x0 - 2.4 - rank * SB.gap;
      const people = [], rows = kind === 'gun' ? [gunX, gunX - 1.8] : [-40, -43, -46, -49, -52, -55, -58, -61, -64, -67];
      for (const x of rows) for (let z = SB.z0 + 2; z <= SB.z1 - 2; z += 2.4) {
        // 交戦区画の鉄砲は前後二列。後列は半人分ずらし、遠方の全戦線まで人数を増やさない。
        const gunBack = kind === 'gun' && x < gunX;
        if (gunBack && !MOUTHS.some((m) => Math.abs(z - m.z) < 60)) continue;
        if (kind === 'spear' && x < -46 && Math.abs(z) > 94) continue;
        if ((z < odaZ ? 'oda' : 'tokugawa') !== fac) continue;
        const field = true, column = Math.round((z - SB.z0 - 2) / 2.4);
        // 槍の控えは七人幅の備の間に一人分の通り道を残す。射手の列は切らない。
        if (kind === 'spear' && column % 8 === 7) continue;
        const block = Math.floor(column / 8), row = Math.round((-40 - x) / 3);
        const dx = kind === 'spear' ? Math.sin(block * 2.17 + row * 0.73) * 0.8 + Math.sin(column * 1.91 + row) * 0.22 : 0;
        const dz = kind === 'spear' ? Math.sin(block * 1.37 + row * 0.31) * 0.45 + Math.cos(column * 2.3 + row) * 0.16 : gunBack ? 1.2 : 0;
        // 三列の柵を通る道は z+4.5 が中心。列をずらした後の位置でも道と本物の兵を避ける。
        if (SB.gates.some((g) => Math.abs(z + dz - (g + 4.5)) < 6.5)) continue;
        // 射手一人の周囲を六メートルも空けると、七挺の組の左右と後列まで消えてしまう。
        if (guardUnits.some((u) => Math.hypot(u.pos.x - x - dx, u.pos.z - z - dz) < (kind === 'gun' ? 1.4 : 3.2))) continue;
        people.push({ x: x + dx, z: z + dz, k: kind, facing: Math.PI / 2 + (kind === 'spear' ? Math.sin(block + row * 0.4) * 0.09 : 0),
          // 長槍の長さは保ち、前後の列で重ねる。背旗は列をまたいで筋を通す。
          ex: kind === 'spear' && field ? 1.5 + Math.round((-40 - x) / 3) * .025 : kind === 'spear' ? 1.2 : 0,
          flag: field ? (column % 3 === 0 ? 1 : 0) : people.length % 3 === 0 ? 1 : 0 });
      }
      const h = W.addDistantArmy({ people, kind, team: SH.oda, mon: fac, flag: fac,
        fieldRanks: kind === 'spear', // 控えの長槍は同じ傾きで支え、隣の列の頭上で交差させない。
        near: true, detailPerSoldier: true, detailMiddle: 72,
        armor: nagashinojo.kit.ARMOR[fac], facing: Math.PI / 2, host: false, seed: 5750 + (fac === 'oda' ? 0 : 2) + (kind === 'gun' ? 0 : 1) });
      // 近い射手も既存の人数枠の内で本物へ替える。置き換えを禁じると、
      // 軽い兵を隠す百五十メートルの内側で鉄砲の列だけ空になっていた。
      if (kind === 'gun') {
        h.army.U.uRealNear = { value: 3.5 };
        // 本物へ替わる距離と隠す距離を揃える。共通の十メートルのままでは間の列が消える。
        h.army.U.uNear.value = 3.5;
        h.army.noWake = false;
      }
      // 槍の控えも一人ずつ形を選ぶ。長い列全体を遠景の棒状の形へ替えない。
      else h.army.U.uRealNear = { value: 12 };
      // パソコンの近い控えは、顔・袖・草摺のある形を二十八メートルまで保つ。
      // 兵ごとの切り替えの上限にも同じ距離を渡す。人数と本物へ替わる範囲は保つ。
      Object(h.army.U.uSplitR.value).x = 28;   // Object()：noFake（K285）の空の入れ物は数の 0 を返す
      h.army.body.userData.soldierDetailNear = 28;
      // 柵内の控えも近い者から本物へ替え、列を守ったまま遠い枠を回す。
      h.army.people = false;
      h.army.jinkeiGuard = true;
      // 近い控えの形は共通の距離切り替えに任せ、厚みのある姿を保つ。
      if (kind === 'gun') for (const q of F.guns) if ((q.anchor.z < odaZ ? 'oda' : 'tokugawa') === fac) {
        if (q.shRank === rank) q.shRow = h;
      }
    }

    // 家康は弾正山の南、信長は西の奥の茶臼山。自分の組は前田・佐々の持ち場を保つ。
    const KT = nagashinojo.kit, A = KT.ARMOR;
    const fieldMelee = SETTINGS.quality === 'high';
    // 虎口そのものは本物の兵に任せ、外と内の柵際を軽い押し合いの帯でつなぐ。
    // 形と材質は既存の合戦と共用し、ここから本物の兵を起こさない。
    F.frontBands = [];
    // 別の帯でも近くの同じ声を重ね続けない。打ち合いと息の枠は分けて使い回す。
    F.frontSoundUntil = { voice: 0, contact: 0 };
    yield 1; for (const mouth of MOUTHS) for (const inner of [false, true]) for (const side of [-1, 1]) {
      const z = mouth.z + 4.5 + side * 18;
      const x = inner ? SB.x0 - 2 * SB.gap : SB.x0;
      // 同じ人数を最初から描き、両脇で槍が届くまでの半歩だけ違える。
      // 接敵後の間隔・手数・討死の割合は保つ。元より遠くは離さない。
      const approachGap = fieldMelee ? 5.4 + Math.sin(F.frontBands.length * 2.39996) * 0.6 : 6;
      // 遠い帯は形と音の時計がまだない。出足の間は設定で渡し、起きた時から数える。
      const beat = (F.frontBands.length * 0.618034) % 1;
      const clash = W.addClash({ x, z, facing: Math.PI / 2, w: 12, bw: 6,
        gap: 3.6, gap0: approachGap, maxDrift: 0, noRout: true, noWake: true, host: false,
        killRate: 0.12, nearHide: 12, seed: 5860 + F.frontBands.length,
        // 高だけ、構えから突いて戻し、同じ場所・背丈のまま膝から倒れる。
        // 雨上がりは既存の泥粒を使い、敗走は知らせの届いた塊からほどく。
        measuredMelee: fieldMelee, groundedMelee: fieldMelee, weightedMelee: fieldMelee, contactMelee: fieldMelee,
        soundDelay: fieldMelee ? 0.4 + beat * 2 : 1,
        shoutDelay: fieldMelee ? 3 + beat * 8 : 4,
        // 見えている乱戦の位置から、押す声・息・崩れる声を鳴らす。
        play: (kind, pos, vol) => {
          if (!clash.mesh.visible || F.ending) return;
          if (fieldMelee) {
            const voice = kind === 'eshout' || kind === 'umeki' || kind === 'soldierBreath';
            const contact = kind === 'clash' || kind === 'parry' || kind === 'bodyLand';
            if (voice || contact) {
              const key = voice ? 'voice' : 'contact';
              // 遠い音で近い一息の枠を使わない。捨てた音を後からまとめて鳴らさない。
              const p = rt.player.u.pos;
              if ((pos.x - p.x) ** 2 + (pos.z - p.z) ** 2 < 40 * 40) {
                if (F.frontSoundUntil[key] > rt.t) return;
                F.frontSoundUntil[key] = rt.t + (voice ? 0.32 + beat * 0.14 : 0.07);
              }
            }
          }
          rt.army.play(kind, pos, vol);
        },
        A: { team: SH.oda, flag: mouth.z < odaZ ? 'oda' : 'tokugawa', armor: A.oda, count: 48 },
        B: { team: SH.tak, flag: 'takeda', armor: A.takeda, count: 48 } });
      clash.A.U.uRealNear = { value: 12 }; clash.B.U.uRealNear = { value: 12 };
      clash.mesh.visible = false;
      // 内側の騎馬は三重の口の重なる道を使い、閉じた柵を横切らない。
      const horseZ = inner ? mouth.z + 4.5 + side * 0.4 : z;
      const horses = W.addDistantArmy({ x: inner ? 38 : 52, z: horseZ, w: inner ? 2 : 10, d: 8, count: 12,
        team: SH.tak, kind: 'cavalry', flag: 'takeda', facing: -Math.PI / 2,
        near: true, detailPerSoldier: true, detailMiddle: 48,
        host: false, seed: 5870 + F.frontBands.length });
      horses.army.noWake = true; horses.army.shScenery = true; horses.army.U.uRealNear = { value: 12 };
      // 柵際の少数の騎馬は、乗り手と馬を同じ距離で細かな形へ替える。
      // 近い味方の控えとそろえ、大軍全体の描画距離は延ばさない。
      Object(horses.army.U.uSplitR.value).x = 28;   // Object()：noFake（K285）の空の入れ物は数の 0 を返す
      for (const mesh of horses.children) if (mesh.isInstancedMesh) mesh.userData.soldierDetailNear = 28;
      horses.visible = false;
      F.frontBands.push({ z: mouth.z, sideZ: z, inner, horseZ, clash, horses, started: false, retired: false });
    }
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 撃った組ごとに一枚の煙を使い回す。煙の帯は顔より少し上へ流す。
    // 丸い一つのぼかしは白い塊に見えた（10/30 採点）。横へ伸びた濃淡の筋を重ねた絵を風下へ流し、
    // 縁だけは動かない別の絵で薄れさせる。絵は二枚を全ての帯で使い回す。
    yield 1; const smokeCanvas = document.createElement('canvas'); smokeCanvas.width = 128; smokeCanvas.height = 64;
    const smokeCtx = smokeCanvas.getContext('2d');
    let smokeSeed = 7;
    const smokeRnd = () => (smokeSeed = (smokeSeed * 16807) % 2147483647) / 2147483647;
    for (let n = 0; n < 70; n++) {
      yield 1; const x = smokeRnd() * 128, y = 14 + smokeRnd() * 36, r = 5 + smokeRnd() * 13, a = 0.06 + smokeRnd() * 0.16;
      const v = 190 + Math.floor(smokeRnd() * 50);
      for (const ox of [-128, 0, 128]) {
        smokeCtx.save(); smokeCtx.translate(x + ox, y); smokeCtx.scale(2.2, 0.75);
        const gr = smokeCtx.createRadialGradient(0, 0, 0, 0, 0, r);
        gr.addColorStop(0, `rgba(${v},${v - 4},${v - 12},${a})`); gr.addColorStop(1, `rgba(${v},${v - 4},${v - 12},0)`);
        smokeCtx.fillStyle = gr; smokeCtx.fillRect(-r, -r, r * 2, r * 2); smokeCtx.restore();
      }
    }
    yield 1; const smokeEdge = document.createElement('canvas'); smokeEdge.width = 64; smokeEdge.height = 32;
    const edgeCtx = smokeEdge.getContext('2d');
    const edgeX = edgeCtx.createLinearGradient(0, 0, 64, 0);
    edgeX.addColorStop(0, '#000'); edgeX.addColorStop(0.3, '#fff'); edgeX.addColorStop(0.65, '#ccc'); edgeX.addColorStop(1, '#000');
    edgeCtx.fillStyle = edgeX; edgeCtx.fillRect(0, 0, 64, 32);
    const edgeY = edgeCtx.createLinearGradient(0, 0, 0, 32);
    yield 1; edgeY.addColorStop(0, 'rgba(0,0,0,1)'); edgeY.addColorStop(0.45, 'rgba(0,0,0,0)'); edgeY.addColorStop(0.7, 'rgba(0,0,0,0)'); edgeY.addColorStop(1, 'rgba(0,0,0,1)');
    edgeCtx.fillStyle = edgeY; edgeCtx.fillRect(0, 0, 64, 32);
    // K332 11/15 さ：高の幕は上の絵だと粒の濃さ0.06〜0.22×縁の帯（高さの四分の一だけ見える）で、動画に映らなかった。
    //   高だけ、濃い粒で下から埋めた絵と、裾は地に着き上だけ薄れる縁を別に一枚ずつ作る（全ての帯で使い回す・描く数は同じ）。
    if (SETTINGS.quality === 'high') {
      smokeCtx.clearRect(0, 0, 128, 64);
      yield 1; for (let n = 0; n < 110; n++) {
        yield 1; const x = smokeRnd() * 128, y = 18 + smokeRnd() * 44, r = 8 + smokeRnd() * 16, a = 0.22 + smokeRnd() * 0.3;
        const v = 200 + Math.floor(smokeRnd() * 40);
        for (const ox of [-128, 0, 128]) {
          smokeCtx.save(); smokeCtx.translate(x + ox, y); smokeCtx.scale(2.0, 0.9);
          const gr = smokeCtx.createRadialGradient(0, 0, 0, 0, 0, r);
          gr.addColorStop(0, `rgba(${v},${v - 4},${v - 12},${a})`); gr.addColorStop(1, `rgba(${v},${v - 4},${v - 12},0)`);
          smokeCtx.fillStyle = gr; smokeCtx.fillRect(-r, -r, r * 2, r * 2); smokeCtx.restore();
        }
      }
      edgeCtx.globalCompositeOperation = 'source-over';
      yield 1; const hx = edgeCtx.createLinearGradient(0, 0, 64, 0);
      hx.addColorStop(0, '#000'); hx.addColorStop(0.18, '#fff'); hx.addColorStop(0.82, '#fff'); hx.addColorStop(1, '#000');
      edgeCtx.fillStyle = hx; edgeCtx.fillRect(0, 0, 64, 32);
      const hy = edgeCtx.createLinearGradient(0, 0, 0, 32);
      hy.addColorStop(0, 'rgba(0,0,0,1)'); hy.addColorStop(0.4, 'rgba(0,0,0,0)'); hy.addColorStop(0.92, 'rgba(0,0,0,0)'); hy.addColorStop(1, 'rgba(0,0,0,0.5)');
      edgeCtx.fillStyle = hy; yield 1; edgeCtx.fillRect(0, 0, 64, 32);
    }
    const smokeTex = new THREE.CanvasTexture(smokeCanvas), smokeEdgeTex = new THREE.CanvasTexture(smokeEdge);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    smokeTex.wrapS = THREE.RepeatWrapping;
    const smokeGeo = new THREE.PlaneGeometry(14, 3.2);
    F.smokeBands = F.guns.map((g, gi) => {
      // 帯ごとに流れの位置だけを変える（絵は共有のまま）。
      const map = smokeTex.clone(); map.offset.x = gi * 0.37;
      const mat = new THREE.MeshBasicMaterial({ map, alphaMap: smokeEdgeTex, color: 0xd8d4ca, transparent: true,
        opacity: 0, depthWrite: false, side: THREE.DoubleSide });
      // 厚みのない硝煙の板は、表裏を別々に送らず一回で両面を描く。
      mat.forceSinglePass = true;
      const mesh = new THREE.Mesh(smokeGeo, mat);
      mesh.rotation.y = Math.PI / 2;
      mesh.position.set(g.anchor.x + 2, W.heightAt(g.anchor.x + 2, g.anchor.z) + 2.4, g.anchor.z);
      mesh.visible = false; rt.scene.add(mesh);
      return { mesh, map, shotAt: -99, x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, vx: 0.28, vz: 0 };
    });
    // K332 11/18 クラウドさ：幕は口の五組の発砲だけに立ち、柵の全長を埋める鉄砲衆（denseGuns・lineGuns）が撃っても立たなかった
    //   （20秒ごとに見える幕は0〜1枚＝柵全体が霞まない）。同じ形・同じ絵の幕を八枚だけ用意し、撃った所へ一番古い物から使い回す。
    F.smokePool = [];
    yield 1; for (let k = 0; k < 8; k++) {
      yield 1; const map = smokeTex.clone(); map.offset.x = (k + 5) * 0.29;
      const mat = new THREE.MeshBasicMaterial({ map, alphaMap: smokeEdgeTex, color: 0xd8d4ca, transparent: true,
        opacity: 0, depthWrite: false, side: THREE.DoubleSide });
      mat.forceSinglePass = true;
      const mesh = new THREE.Mesh(smokeGeo, mat);
      mesh.rotation.y = Math.PI / 2; mesh.visible = false; rt.scene.add(mesh);
      F.smokePool.push({ mesh, map, pool: true, shotAt: -99, lastShot: -99, x: 0, y: 0, z: 0, vx: 0.28, vz: 0 });
    }
    // 追撃では最初からいる敗兵を道沿いで逃がす。任務や当たりは増やさない。
    F.retreatBands = [];
    yield 1; for (const [x, z] of [[90, MOUTHS[0].z + 4.5], [155, MOUTHS[0].z - 12], [REARGUARD.x - 25, REARGUARD.z]]) {
      yield 1; const h = W.addDistantArmy({ x, z: z + 11, w: 12, d: 8, count: 18, team: SH.tak,
        // 退き道は初めの視野から遠い。追撃が始まってから見える敗兵も省略しない。
        farFill: true,
        // 崩れる前は追手へ向く。共通の敗走で踵を返し、東の退き口へ散って走る。
        kind: 'spear', flag: 'takeda', armor: A.takeda, facing: -Math.PI / 2,
        // 三組の敗兵も兵ごとの遠さで形を選び、近い列を遠景の棒へ替えない。
        near: true, detailPerSoldier: true, detailMiddle: 48,
        host: false, seed: 5890 + F.retreatBands.length });
      h.army.noWake = true; h.army.shScenery = true; h.army.U.uRealNear = { value: 3 }; h.visible = false;
      F.retreatBands.push({ h, x, z: z + 11, started: false });
    }
    F.reserveHome = { x: SB.x0 - 2 * SB.gap - 5, z: 0 };
    F.reserveOptions = { x: F.reserveHome.x, home: F.reserveHome, facing: Math.PI / 2 };
    // 高画質の山麓の本陣だけ幕を地面へ沿わせる。裾が斜面に埋まったり宙へ出たりしないようにする。
    // 共通の丸紋入り手盾は使わず、脇に据えた木地の置楯へ統一する。旗本の前と出入口は空ける。
    const fieldCamp = { contour: true, tate: false };
    yield 1; F.camps = [
      (yield* campK(rt, { ...fieldCamp, x: IEYASU.x, z: IEYASU.z, facing: Math.PI / 2, team: SH.oda, faction: 'tokugawa', mon: 'tokugawa', general: { name: '徳川家康' }, guard: 15, reserve: 240, runTo: { x: SB.x0 - 12, z: MOUTHS[2].z } })),
      (yield* campK(rt, { ...fieldCamp, x: CHAUSU.x, z: CHAUSU.z, facing: Math.PI / 2, team: SH.oda, faction: 'oda', mon: 'oda', general: { name: '織田信長' }, guard: 15, reserve: 260, runTo: { x: SB.x0 - 12, z: -50 } })),
    ];
    yield 1; F.katsCamp = yield* campK(rt, { ...fieldCamp, x: KATSUYORI.x, z: KATSUYORI.z, facing: -Math.PI / 2, team: SH.tak, faction: 'takeda', mon: 'takeda', general: { name: '武田勝頼' }, guard: 15, reserve: 0, runTo: { x: 280, z: 10 } });
    // 11/20 クラウド35（K474「進んだ先で敵が陣を敷いているのが見える」）：川向こうの武田の備は幟と兵だけだった。
    //   各備の後ろに花菱の陣幕と篝火、勝頼の本陣（才ノ神）の後ろに陣小屋を置く（見た目だけ。当たり無し）。山県は家康の前へ出た備なので幕は張らない
    yield 1; try { yield 1; enemyJin(rt, { mon: 'takeda', facing: -Math.PI / 2, pts: TAKEDA_POSTS.filter((p) => p[0] !== '山県昌景').map(([, x, z]) => ({ x, z, big: true })), honjin: { x: KATSUYORI.x, z: KATSUYORI.z }, hutName: '武田の陣小屋' }); } catch (e) { console.warn(e); }
    // 本陣の旗本は陣を守る。共通の「近い敵へ出る」判断で、柵や川へ追い出さない。
    yield 1; for (const c of F.camps) {
      c.guard.guard = true; c.guard.stay = true;
      c.guard.guardSight = 22; c.guard.guardLeash = 8;
    }
    // 10/31 iPhone の記憶：共通の陣は旗本を十五人より減らさない。柵から遠い味方の二つの陣だけ、組頭を残して詰める
    //   （茶臼山は一キロ西で本人が行かない。家康の陣は竹広の後ろの控え）。勝頼の陣は追い討ちで斬り合うので保つ。
    F.camps.forEach((c, i) => { const g = c.guard, keep = i ? 5 : 9; let k = 0; for (const u of g.units) if (u !== g.leader && ++k > keep) rt.army.despawn(u); });
    // 11/4 jin（AV7）：三人の総大将は後方の本陣の床几に座る（勝頼は退きの下知で立つ）
    yield 1; for (const c of [...F.camps, F.katsCamp]) if (c.general) c.general._crouch = true;
    F.katsCamp.guard.formation = 'yari';
    F.katsCamp.guard.noRout = true; F.katsCamp.guard.guard = true;
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    F.katsCamp.guard.stay = true; F.katsCamp.guard.guardSight = 22; F.katsCamp.guard.guardLeash = 8; // 勝頼の馬廻は退きの下知まで本陣を守る

    yield 1; yield* kCall(SHITARA_FIELD, 'scenery', rt);   // K651：野の小物・旗・集落・堂（武田の d11 と同じ所から建てる）
    // 大軍：織田・徳川三万八千、武田一万五千。備ごとに名と持ち場を分ける。
    yield 1; const DA = (x, z, w, d, count, facing, armor, flag, seed, kind) => KT.farHost(rt, x, z, w, d, count, facing, armor, flag, seed, kind);
    // 一隊の体・旗・馬をそのまま使い、四つの備えを一度に描く。毎コマの並べ直しはしない。
    const deepHost = (x, z, count, facing, armor, flag, seed, kind, step, width, team = 0, general = null) => {
      const people = [], sx = Math.sin(facing), sz = Math.cos(facing);
      const per = Math.ceil(count / 4), cols = Math.ceil(width / 1.5), rows = Math.ceil(per / cols);
      for (let i = 0; i < per; i++) for (let a = 0; a < 4; a++) {
        if (i * 4 + a >= count) continue;
        const row = Math.floor(i / cols), l = (i % cols - (cols - 1) / 2) * 1.5;
        const back = a * step + row * 1.25;
        const yose = team === 1 && (kind === 'mixed' || kind === 'cavalry');
        const front = yose && a === 0 && row < 2;
        const banner = !front && i % (yose ? 9 : 43) === 0;
        people.push({ x: x - sx * back + sz * (l + (a % 2 ? 3 : -3)),
          z: z - sz * back - sx * (l + (a % 2 ? 3 : -3)), facing,
          general: i === Math.floor(cols / 2) && a === 0 ? general : undefined,
          k: general && i === Math.floor(cols / 2) && a === 0 ? 'rider' : front ? 'rider' : banner ? 'banner' : (kind === 'cavalry' || kind === 'mixed') && i % 6 === 0 ? 'rider' : kind === 'gun' && a === 0 ? 'gun' : i % 19 === 0 ? 'samurai' : 'spear',
          ex: front ? (i === Math.floor(cols / 2) ? 2 : 0) : banner && yose ? (Math.floor(i / 9) + a) % 6 : 1.3, flag: banner ? 0 : front || i % 3 === 0 ? 1 : 0 });
      }
      const g = W.addDistantArmy({ x: x - sx * (step * 1.5 + rows * 0.625), z: z - sz * (step * 1.5 + rows * 0.625),
        people, team: team === 1 ? SH.tak : SH.oda, yoseFamily: team === 1 ? 'takeda' : flag, yose: team === 1 && (kind === 'mixed' || kind === 'cavalry'), w: width + 6, d: step * 3 + rows * 1.25, facing, armor, mon: flag, seed, kind,
        near: true, detailMiddle: 48, host: false });
      // 高画質の控えも、近い一人ずつを既存の細かな形へ替える。
      // 十二メートルの内は本物に任せ、遠い数千人を丸ごと細かくしない。
      if (true) {
        g.army.U.uRealNear = { value: 12 };
        Object(g.army.U.uSplitR.value).x = 28;   // Object()：noFake（K285）の空の入れ物は数の 0 を返す
      }
      // 陣幕の人ではなく通常の備えとして、近い十数人だけ本物へ替える。
      // 並びを四段ずつ交互にしたので、低画質で間引いても奥の備えが残る。
      g.army.people = false; g.army.nImp = team === 1 && (kind === 'mixed' || kind === 'cavalry') ? g.army.nImp : 32; g.army.jinkeiGuard = true;
      return g;
    };
    // 陣形の表と描く備えを同じ場所へ結ぶ。遠景を二重に置かず、近い兵を替える仕組みも保つ。
    const buildHost = (p) => jinkeiBuild(rt, { ...p, sonae: p.sonae.filter((s) => s.draw).map((s) => ({ ...s, bindOnly: false })) }, (s, at) => {
      const h = deepHost(at.x, at.z, s.count, p.facing, A[s.flag] || A[p.team ? 'takeda' : 'oda'], s.mon,
        5700 + p.team * 100 + p.sonae.findIndex((q) => q.id === s.id), s.kind || 'spear', p.team ? 18 : 22, p.team ? 30 : 40, p.team, s.named === false || rt.army.units.some((u) => u.name === s.general)
          || ['馬場信春', '山県昌景', '真田信綱', '真田昌輝', '内藤昌豊'].includes(s.general) ? null : s.general);
      h.name = s.general + '隊';
      F.jinkeiBound[s.id] = h;
      h.army.noWake = false; // 元の備の近い兵と将だけを替え、遠い兵を新手として足さない
      if (s.named !== false) {
        h.namedFlag = postFlag(rt, s.general, at.x + (p.team ? -2 : 2), at.z, s.mon);
        h.flagX = h.namedFlag.position.x; h.flagZ = h.namedFlag.position.z; h.flagGeneral = s.general;
      }
      return h;
    });
    yield 1; F.alliedHosts = [...Object.values(buildHost(SHITARA_ODA_JIN)), ...Object.values(buildHost(SHITARA_TOKUGAWA_JIN))];
    yield 1; F.hill = Object.values(buildHost(SHITARA_TAKEDA_JIN));
    F.namedHosts = [...F.alliedHosts, ...F.hill];
    postFlag(rt, '徳川家康', ST_K1119.FRONT_X - 2, 298, 'tokugawa');   // 11/19：家康も柵のすぐ後ろへ（本陣の陣幕は弾正山のまま）
    postFlag(rt, '織田信長', CHAUSU.x, CHAUSU.z, 'oda');
    F.katsuyori = DA(KATSUYORI.x, KATSUYORI.z, 38, 30, 300, -Math.PI / 2, A.takeda, 'takeda', 57, 'honjin');
    yield 1; postFlag(rt, '武田勝頼', KATSUYORI.x, KATSUYORI.z, 'takeda');
    F.mouthFlags = MOUTHS.map((mouth) => postFlag(rt, mouth.name, SB.x0 - SB.gap - 3, mouth.z - 9, mouth.z < 190 ? 'oda' : 'tokugawa'));
    // 勝頼本人と馬廻は後方の陣幕へ置いた。共通の大将・新手を重ねない。
    F.katsuyori.noWake = true; F.katsuyori.army.noWake = true;
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 近接する寄せ手と殿は開戦前からそれぞれの備に置く。
    yield 1; F.waveGroups = yield* kMap(this.WAVES, (w) => this.makeWave(rt, w));
    yield 1; F.south = this.makeWave(rt, { name: '山県昌景', general: '赤備えの侍大将', hq: 'shitara_yamagata', fac: 'akazonae', z: MOUTHS[2].z, home: { x: 60, z: MOUTHS[2].z + 4.5 }, cav: 12, ash: 8, bamboo: true });   // K334：柵の端を回る赤備えが一騎では見えないので三→六→十（11/18 寄りの写真で三騎だけ写り『隊』に見えなかった・足すのは騎馬だけ）
    // 12/11 JPjoy（kaito「長篠、敵がいなかった」）：始めに遠い真田の先手（三十三）と山県の赤備えが共通の眠らせ（real_focus.js sleepFarFor）で三〜六人まで減らされ、
    //   寄せの段でもその数のまま柵へ来なかった（描かずの数え：本人から一番近い敵が三百秒ずっと百五十五m・六十m 内の敵0）。寄せる備（真田・内藤・山県）は眠らせない。?k1211nf=0 で前
    yield 1; if (!/[?&]k1211nf=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) for (const w of [...F.waveGroups, F.south]) for (const q of [w, w?.cavalry, w?.missiles, ...(w?.k467 || [])]) if (q) q.noSleepFar = true;
    //   12/12 JPjoy t48：寄せる備の兵は携帯の間引き（tedoMemCap・shWaveThin・shHardCap・shFarThin）にも外させない（keep・shFoeKeep。越えは shFoeRoom が味方から）
    if (SH_FOE_KEEP && isTouch && !SH.flip) for (const w of [...F.waveGroups, F.south]) for (const q of [w, w?.cavalry, w?.missiles, ...(w?.k467 || [])]) if (q) for (const u of q.units) { u.keep = true; u.shFoeKeep = true; }
    // 退路の旗と馬は軽い備の討死の跡。元の馬の形・材質を共用する。
    yield 1; const fallenModel = F.south.cavalry.units.find((u) => u.horse)?.horse;
    // 10/31 iPhone の記憶：three の clone は userData を JSON で写し直す。乗った馬の userData から辿れる物まで
    //   一頭ごとに文字に起こして持ち続け、飾りの馬だけで三百 MB を超えていた。userData は浅く写す（中身は共有）。
    const cloneFallen = () => {
      const saved = [];
      fallenModel.traverse((o) => { saved.push(o.userData); o.userData = {}; });
      let copy;
      try { copy = fallenModel.clone(true); } finally { let i = 0; fallenModel.traverse((o) => { o.userData = saved[i++]; }); }
      // 骨組みの控え（userData.horse）は元の馬の脚や首を指すので写さない（飾りの馬は動かさない）。
      let j = 0; copy.traverse((o) => { o.userData = { ...saved[j++] }; delete o.userData.horse; });
      return copy;
    };
    // 高の柵際には実際に倒れた馬だけを残す。時刻だけで亡骸を足さない。
    yield 1; if (fallenModel && !fieldMelee) for (const band of F.frontBands) {
      // 口の内側は実際の落馬だけを残す。八十センチ間隔の飾り馬を二頭重ねない。
      if (band.inner) continue;
      const horse = cloneFallen();
      const x = SB.x0 + 12;
      horse.position.set(x, W.heightAt(x, band.horseZ) + 0.55, band.horseZ);
      horse.rotation.set(0, -Math.PI / 2, 0);
      horse.traverse((m) => { if (m.isMesh) { m.onBeforeRender = () => {}; delete m.userData.lod; } });
      shHorseRest(rt, horse);
      horse.visible = false; rt.scene.add(horse); band.fallenHorse = horse;
    }
    yield 1; for (const band of F.retreatBands) {
      yield 1; const remains = new THREE.Group();
      const flag = nobori(W, band.x + 28, band.z + 5, 'takeda', 3.5);
      shGroundFlag(rt, flag); remains.add(flag);
      if (fallenModel) {
        yield 1; const horse = cloneFallen();
        horse.position.set(band.x + 25, W.heightAt(band.x + 25, band.z + 8) + 0.55, band.z + 8);
        horse.rotation.set(0, Math.PI / 2, -1.5);
        horse.traverse((m) => { if (m.isMesh) { m.onBeforeRender = () => {}; delete m.userData.lod; } });
        shHorseRest(rt, horse); shHorseTilt(horse, 1);
        remains.add(horse);
      }
      remains.visible = false; rt.scene.add(remains); band.remains = remains;
    }
    // 後方の高みの旗を、柵の内の合図役が取り次ぐ。旗は開戦時にだけ作る。
    yield 1; F.signalFlag = nobori(W, -32, MOUTHS[1].z - 12, 'oda', 8);
    F.signalBaseY = F.signalFlag.position.y;
    F.signalFlag.rotation.z = 0.65;
    rt.scene.add(F.signalFlag);
    F.hashibaFlag = nobori(W, REAR_POSTS[1][1], REAR_POSTS[1][2], 'oda', 10);
    F.hashibaFlag.rotation.z = 0.65;
    rt.scene.add(F.hashibaFlag);
    // 11/6 fixc1721（九2）：馬場の殿は退き口の手前の段丘（柳田前の北東）に控え、崩れの時に退き口で槍を揃える。目標に書いた敵が必ずその場で戦う
    yield 1; F.rear = yield* shBlackArmyK(() => enemyGroup(rt, { faction: 'takeda', name: '馬場隊', capKeep: 16, fixed: true, noGuard: true, anchor: { x: NF_REAR.x + 34, z: NF_REAR.z - 40 }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 8, width: 16, formation: 'yari', morale: 95, noRout: true },
      [{ type: 'busho', n: 1, o: { name: '馬場信春', horse: true, flag: 'takeda' } }, { type: 'samurai', n: 3, o: { flag: 'takeda' } }, { type: 'ashigaru', n: 11, o: { flag: 'takeda' } }, { type: 'gun', n: 2, o: { flag: 'takeda' } }]));
    // 馬場隊は追撃の退き口で初めて戦う。柵前で先に討死させない。
    yield 1; for (const u of F.rear.units) { u.invuln = true; u.noTarget = true; }
    // 11/22 クラウド 設楽原の持ち主（K582）：馬場は殿の隊の大将。単騎の将の組移し（lone_general.js）で他の備へ移ると、殿の段丘（退き口）から七十〜百m 離れた
    //   (83〜91,-68〜-35) で討たれ、殿の段の名乗りも斬り合いも見えなかった（act bot 0134・0135）。隊と共に段丘へ上がる（組は移さない）
    for (const u of F.rear.units) if (u.name === '馬場信春') u._lgStay = true;
    // 12/08 kaito 12/04⑥「馬場信春が一人で迎え撃つ→馬場の隊（殿）ごと」：携帯の間引き（tedoMemCap・百m 外で待つ組は六人まで）が殿の隊を馬場一人と数人に削っていた。殿の隊は間引かない（数は同じ十七）
    yield 1; if (K808_OUT) for (const u of F.rear.units) { u.keep = true; u.keepReal = true; }
    nagashinojo.kit.backOf(rt, F.rear, { flag: 'takeda', armor: A.oda, kind: 'spear', w: 22, depth: 10, count: 120, seed: 79 });
    // 別の備も開戦前から待機し、寄せの下知で前進する。
    F.far = [];
    for (const [z, f, kind] of [[MOUTHS[2].z + 24, 'akazonae', 'mixed'], [MOUTHS[2].z - 24, 'akazonae', 'mixed'], [MOUTHS[1].z + 24, 'takeda', 'mixed'], [MOUTHS[1].z - 24, 'takeda', 'spear'], [MOUTHS[0].z + 24, 'takeda', 'mixed'], [MOUTHS[0].z - 24, 'takeda', 'mixed']]) {
      // 南の赤備えは二備とも幅と厚みを増し、柵の内から川向こうに大きな赤い塊として見せる（10/29 15:10 採点：赤備えの群れが小さい）。軽い作りのまま。
      yield 1; const red = f === 'akazonae';
      const m = DA(red ? 118 : 125, z, red ? 34 : kind === 'mixed' ? 20 : 14, red ? 18 : 12, red ? 170 : kind === 'mixed' ? 80 : 90, -Math.PI / 2, A[f], f, 61 + F.far.length, kind);
      m.army.noWake = true; // 待機中から見える備。合図で前進するだけ。
      F.far.push({ m, z, v: 0 });
    }
    // 11/16 K292 クラウドせ：K285（noFake）で上の六つの武田の備（軽い作り）が空になり、川向こうが野だけだった（上空の引き 200秒＝敵の塊 6・兵277）。
    //   本人の行く二つの口（大宮前・柳田前）の前の四か所に、本物の小さな控えの備（侍1・足軽7、携帯は足軽5）を立てる。控える間は討たれず狙われず、
    //   寄せにも加勢にも引き出さない（馬場隊と同じ invuln・noTarget、noFrontline・holdFire）。崩れの刻に東へ退く。上限は同じ数だけ足す（下の realCap・reserveCap）。
    F.farReal = [];
    yield 1; if (rt.def.world?.noFake) for (const [z, flag, name] of [[MOUTHS[0].z + 24, 'sanada', '真田の控えの備'], [MOUTHS[0].z - 24, 'takeda', '土屋の控えの備'], [MOUTHS[1].z + 24, '内藤の胴赤', '内藤の控えの備'], [MOUTHS[1].z - 24, 'takeda', '原の控えの備']]) {
      yield 1; const q = shBlackArmy(() => enemyGroup(rt, { faction: 'takeda', name, fixed: true, noGuard: true, noRetinue: true, anchor: { x: 128, z }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 0, width: 4, formation: 'yari', morale: 95, noRout: true },
        [{ type: 'samurai', n: 1, o: { flag, keep: true } }, { type: 'ashigaru', n: FAR_REAL_ASH, o: { flag, keep: true } }]));
      for (const u of q.units) { u.invuln = true; u.noTarget = true; }
      q.noFrontline = true; q.holdFire = true;
      F.farReal.push(q);
    }
    // 10/31 採点 基準4：大宮前の持ち場から東を見た25秒の画面で、武田の備が地平の細い線にしか見えなかった。
    //   連吾川の向こう五十〜七十メートルに、旗の林立する武田の本備を一つの大きな塊で置く（軽い作りだけ。本物の兵・大きい絵は足さない。iPhone の記憶のため）。
    //   持ち場が初めの視点から遠く、並びの指定（w・d）では作られない（遠い隊の省き）ので、一人ずつの並びで渡す。
    yield 1; {
      const people = [], z0 = MOUTHS[0].z + 4;
      for (let r = 0; r < 6; r++) for (let c = 0; c < 40; c++) {
        const i = r * 40 + c, x = 56 + r * 3.2 + Math.sin(c * 1.7 + r) * .6, z = z0 + (c - 19.5) * 1.95 + (r % 2) * .9 + Math.cos(c * 2.3 + r * 1.1) * .35;
        const banner = (c + r * 3) % 7 === 0, rider = !banner && r < 2 && c % 5 === 2;
        people.push({ x, z, facing: -Math.PI / 2 + Math.sin(i * 1.3) * .06, k: banner ? 'banner' : rider ? 'rider' : i % 19 === 0 ? 'samurai' : 'spear', ex: banner ? (c + r) % 6 : rider ? 0 : 1.3, flag: banner ? 0 : i % 3 === 0 ? 1 : 0 });
      }
      yield 1; F.mainHost = W.addDistantArmy({ people, team: SH.tak, kind: 'mixed', facing: -Math.PI / 2, armor: A.takeda, flag: 'takeda', mon: 'takeda', host: false, seed: 5771 });
    }
    // 持ち場から四十六〜六十四メートル。霞に沈まないよう、軽い兵を描かない輪を狭める。
    if (F.mainHost.army) {
      // 更新時も替えない指定を保つ。控えを静止した本物へ替えて実兵の枠を埋めない。
      F.mainHost.army.shScenery = true; F.mainHost.army.noWake = true;
      if (F.mainHost.army.body) F.mainHost.army.U.uRealNear = { value: 24 };
    }
    F.chaseHosts = [];
    yield 1; for (let i = 0; i < 4; i++) {
      yield 1; const x = -24 - Math.floor(i / 2) * 9, z = MOUTHS[i < 2 ? 1 : 0].z + (i % 2 ? 22 : -22);
      // 付き添いは小さな槍の組。後尾の大旗持ちが視点の両脇へ入り続けるのを避ける。
      // 旗持ちの枠も槍兵に充て、人数を保ったまま列を短くする。奥の控えは元の備え。
      const h = W.addDistantArmy({ x, z, w: i < 2 ? 4 : 3, d: i < 2 ? 8 : 18, banners: i < 2 ? 0 : undefined,
        count: i < 2 ? 12 : 24, team: SH.oda, kind: 'spear', facing: Math.PI / 2,
        armor: A.oda, flag: 'oda', seed: 5810 + i, host: false, near: true, detailPerSoldier: true, detailMiddle: 48 });
      h.army.noWake = true;
      // 高画質の兵ごとの切替は、輪が零だと働かない。付き添いも細かな姿を使う。
      // 本物へ替える処理は止めたまま、足元半歩だけを空ける。
      h.army.U.uRealNear = { value: i < 2 ? 0.5 : 12 };
      Object(h.army.U.uSplitR.value).x = 28;   // Object()：noFake（K285）の空の入れ物は数の 0 を返す
      // 付き添う控えは本物へ替えないため、本人の近くでも同じ兵の姿を残す。
      // 視点のすぐそばは、既存の材質の透かしで見通しを保つ。
      if (i < 2) {
        h.army.U.uNear.value = 0;
        // 付き添う二十四人だけ、戦全体の十六メートル制限から外す。
        // 袖・草摺・袴と足のある近景を保ち、遠い控えや携帯の形は増やさない。
        h.army.body.userData.soldierDetailNear = 28;
      }
      // 本人に付く控えは、距離に応じた既存の形を使う。近くでも棒の形へ固定しない。
      F.chaseHosts.push({ h, escort: i < 2, step: 0, points: [
        { x: -18, z: MOUTHS[0].z + 4.5 }, { x: -6, z: MOUTHS[0].z + 4.5 },
        { x: 46, z: MOUTHS[0].z + 4.5 }, { x: 112, z: MOUTHS[0].z + (i % 2 ? 20 : -20) },
        { x: REARGUARD.x - 22, z: REARGUARD.z + (i % 2 ? 24 : -24) },
      ] });
    }
    // 朝六時からの時計を使う。morning は時計の段に無く、寄せの間に日が止まっていた。
    yield 1; rt.world.setTime('day');
    rt.setPhase('brief');
    F.wave = 0;
    F.prepAt = rt.t;
    // 初めの寄せを受ける北の持ち場に備える。開戦直後の三百メートルの移動を挟まない。
    F.prepPt = { x: OUTER_POST_X, z: SB.gates[0] + 4.5 };
    shPostFlag(rt, F.prepPt);
    placePlayer(rt, this.spawn.x, this.spawn.z, this.spawn.heading);
    let row = 0;
    for (const q of rt.squadGroups || []) {
      yield 1; q.formation = 'column'; q.colW = 1; q.roadColumn = true;
      if (SH.flip) placeGroup(rt, q, this.spawn.x + 4 + row++ * 5, this.spawn.z);   // K661 d11：本人の組は武田の寄せ手の中（本人のそば）
      else placeGroup(rt, q, OUTER_POST_X - 4 - row++ * 5, F.prepPt.z);
    }
    // 目の前に槍の将を置き、同じ口を守る仲間と敵を初めから見せる。
    F.spears[0].formation = 'column'; F.spears[0].colW = 1;
    placeGroup(rt, F.spears[0], OUTER_POST_X - 2, F.prepPt.z);
    // 11/6 fixc1721（九2・一3）：真田隊は連吾川の東の段丘の縁に構えて始まり、下知で段丘を下りて大宮前の柵へ寄せる。
    //   開戦から柵の外で団子にしない。目標は右上に①〜④（goals5）。行き先は頭上の金の▼一つ（missionPin）。
    F.nf = { step: 0, at: rt.t, done: [false, false, false, false] }; F.prepDone = true;
    yield 1; rt.obj('pursue', NF_TEXT[0], 'main', true);
    if (!SH.flip) ST_INTRO.start(rt, stCtx(rt));   // 導入の段（shitaragahara/intro.js）。d11（武田の側）は柵の内の見回りが無い
    // 導入で本人が三の柵の後ろへ移った分、同じ槍組も本人の前へそろえる。
    // 一の柵側へ置き去りにすると、始まりの視界には柵だけが並んで見える。
    if (!SH.flip) placeGroup(rt, F.spears[0], rt.player.u.pos.x + 5, rt.player.u.pos.z - 5);
    shHud(rt);
    // 11/6 fixc0504（一5・九6）：柵の内の槍の組頭は馬を下りて徒歩で組と並ぶ（柵の内に馬の通る幅は無い）。
    //   馬の背の本人だけが柵の間の道と追い討ちを駆け抜け、組を百メートル後ろに置いて一人で殿に当たっていた
    yield 1; {
      const P = rt.player;
      // 11/10 関所5：組頭以上は自分の馬がある。柵の内では下りて、馬は本人の五歩後ろ（西）で待たせる。追い討ちで乗れる
      if (P.mounted && P.horse) {
        rt.army.setMounted(P.u, false); P.mounted = false; P.hspd = 0;
        const x = P.u.pos.x - 5, z = P.u.pos.z;
        P.loose = { x, z, heading: P.u.heading, spd: 0, mode: 'wait' };
        P.horse.position.set(x, rt.world.heightAt(x, z), z); P.horse.rotation.set(0, P.u.heading, 0);
        rt.scene.add(P.horse);
        // 柵の奥で馬のそばへ下がっても、八秒後に勝手に乗り直さない。
        // 自分で乗る操作は保ち、追撃の下知で自動の乗り直しも戻す。
        P.autoMountAt = Infinity;
      } else if (P.mounted) { rt.army.setMounted(P.u, false); P.mounted = false; P.hspd = 0; }
    }
    yield 1; rt.say('侍大将', maeKatta(rt, 'nagashima') ? '長篠を救うぞ。長島の柵を守った手で、ここの柵も固めよ' : '長篠を救うぞ。武田が寄せるまでに、柵の守りを固めよ', 3.5);   // 01/01 K1832 ④：前の戦に勝った人にだけ中身を替える（数・出る時は同じ・?k1832m=0 で前）
    // K355（11/18 クラウド k365-26・戦国の軍隊／いくさの作法の読み）：前夜の雨と火縄・五人の鉄砲奉行・弾込めの間（台詞だけ）
    rt.after(7, () => { if (!F.ending && !F.pursuit && !F.frontsStarted) rt.say('鉄砲足軽', '火縄は油紙で包め。口薬も濡らすな', 3.2); });
    rt.after(13, () => { if (!F.ending && !F.pursuit && !F.frontsStarted) rt.say('組頭', '佐々・前田・野々村・福富・塙の鉄砲組が柵を守る', 3.4); });
    rt.after(2, () => {
      if (F.ending || F.pursuit || F.frontsStarted) return;
      sfx('taiko', 0.8);
    });
    yield 1; rt.after(4, () => {
      if (F.ending || F.pursuit) return;
      // 雨上がりの湿土や川から乾いた土煙を上げない。煙の枠は既存のものを使う。
      if (W.rainLevel > 0.4 || (W.wetness ?? W.def.wetStart ?? 0) > 0.5) return;
      if (!W.inWaterAt(125, MOUTHS[0].z + 24)) W.dustCloud(125, MOUTHS[0].z + 24, true, true);
      if (!W.inWaterAt(125, MOUTHS[2].z + 24)) W.dustCloud(125, MOUTHS[2].z + 24, true, true);
    });
  },

  // 全軍の確かな攻撃順とはしない。南北は並行し、北から中央への長い行軍は場面替えで省く。
  // AB（kaito 11/3）：一つの寄せを厚くし、柵の前で数分斬り合ってから崩れる（波は敵の数で進む・時間では進まない）
  // 11/6 fixc1721：寄せる二つの備。初めは連吾川の東の段丘の縁に構え、下知で段丘を下りて柵へ寄せる（開戦から柵の外で団子にしない）。
  //   具足は黒（赤備えは南の山県だけ・四3）。家の旗は真田の六連銭と武田菱。軍勢対軍勢に見えるよう、本物の徒歩を三十四人に。
  WAVES: [
    { name: '真田信綱・昌輝', hq: 'shitara_sanada', fac: 'takeda', flag: 'sanada', z: MOUTHS[0].z, home: { x: 148, z: MOUTHS[0].z + 4.5 }, cav: isTouch ? 16 : 22, ash: 34, brother: true },   // K356④：寄せを厚く（8・22→10・34）
    { name: '内藤昌豊', hq: 'shitara_naito', fac: 'takeda', flag: '内藤の胴赤', z: MOUTHS[1].z, home: { x: 152, z: MOUTHS[1].z + 4.5 }, cav: isTouch ? 16 : 22, ash: 34, general: '内藤昌豊', final: true },   // K356④   // K732⑤ 11/28 クラウド設楽原：kaito「騎馬の数を増やす」竹束の陰に控える騎馬衆 14→パソコン22・携帯16
  ],

  makeWave(rt, w) {
    if (w.fac !== 'akazonae' && !w.blackDone) return shBlackArmy(() => this.makeWave(rt, { ...w, blackDone: true }));
    const flag = w.flag || w.fac, red = w.fac === 'akazonae';
    const frontX = w.home?.x ?? 105, homeZ = w.home?.z ?? w.z + 4.5;
    // K743（kaito 11/29「設楽原の柵で俺は全然撃たれない」）：武田方の本物の撃ち手が戦の全部で一〜四人しかおらず（描かずの act bot：武田の発砲11・本人への当たり0）、
    //   柵の前に出た本人を狙う者がいなかった。素の足軽のうち三人を寄せの鉄砲・弓へ回す（兵の数・形・材質は増やさない）。狙う割合と当たりは全戦共通（army_think の本人狙い・playerHitLimit）
    const toShoot = !K743_OLD && w.ash > SH_TABA_N + 3 ? 3 : 0;
    const g = enemyGroup(rt, { faction: w.fac, name: w.name + '隊', fixed: true, noGuard: true, anchor: { x: frontX, z: homeZ }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 8, width: w.ash > 20 ? 30 : 12, spacing: 1.4, formation: 'line', morale: 100, speed: 3 },
      [...(K653_OLD ? [{ type: 'ashigaru', n: w.ash, o: { tatake: !!w.bamboo, flag } }] : [{ type: 'ashigaru', n: Math.min(SH_TABA_N, w.ash), o: { tatake: true, flag } }, ...(w.ash > SH_TABA_N + toShoot ? [{ type: 'ashigaru', n: w.ash - SH_TABA_N - toShoot, o: { flag } }] : [])]), { type: 'busho', n: 1, o: { name: w.brother ? '真田信綱' : w.general || w.name, horse: true, flag } },
        ...(w.brother ? [{ type: 'busho', n: 1, o: { name: '真田昌輝', horse: true, flag } }] : [])]);
    g.def = this.WAVES.find((x) => x.name === w.name) || w;
    g.cavalry = enemyGroup(rt, { faction: w.fac, name: w.name + '隊の騎馬衆', fixed: true, noGuard: true, anchor: { x: frontX + 10, z: homeZ + 8 }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 8, width: 10, morale: 95, speed: 5 }, [{ type: 'cavalry', n: w.cav, o: { horseBattle: 'mounted', flag: red ? 'takeda_kiba' : flag } }]);
    g.missiles = enemyGroup(rt, { faction: w.fac, name: w.name + '隊の鉄砲・弓', fixed: true, noGuard: true, anchor: { x: frontX + 16, z: homeZ - 14 }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 6, width: 10, morale: 85, speed: 2.6 },
      [{ type: 'samurai', n: 1, o: { flag } }, { type: 'gun', n: 1 + (toShoot ? 2 : 0), o: { flag } }, { type: 'bow', n: 1 + (toShoot ? 1 : 0), o: { flag } }]);   // 11/15 iMac三十四（K210）：二挺二張→一挺一張（名のある備の本隊と騎馬はそのまま）。K743：本隊の素の足軽三人を回して三挺二張
    g._banList = [{ type: 'ashigaru', n: Math.min(SH_TABA_N, w.ash), o: { tatake: !K653_OLD || !!w.bamboo, flag } }, { type: 'ashigaru', n: Math.max(0, w.ash - SH_TABA_N - toShoot), o: { flag } }].filter((e) => e.n > 0);   // 競4-2b：書いた人数の表（shSanadaTasu）
    g.cavalry._banList = [{ type: 'cavalry', n: w.cav, o: { horseBattle: 'mounted', flag: red ? 'takeda_kiba' : flag } }];
    g.missiles._banList = [{ type: 'samurai', n: 1, o: { flag } }, { type: 'gun', n: 1 + (toShoot ? 2 : 0), o: { flag } }, { type: 'bow', n: 1 + (toShoot ? 1 : 0), o: { flag } }];
    g.missiles.holdFire = true;
    if (toShoot) g.missiles.dmgMultPlayer = (g.missiles.dmgMult ?? 1) * 0.7;
    //   K743：携帯の兵の間引き（memwave・yasumi の keep を見る道）が寄せの撃ち手から先に削り、携帯では武田の撃ち手が戦の全部で一人だった（描かずの act bot --mobile 相当の測り）。
    //   撃ち手は残し、削るのは素の足軽から（本物の兵の上限・数はそのまま。削る相手が替わるだけ）
    if (!K743_OLD) for (const u of g.missiles.units) if (u.type === 'gun' || u.type === 'bow') u.keep = true;   // K743：本人への弾は本隊と同じ七割（当たれば深手・一発では討たれにくい）
    // 下知前の本隊は川向こうの集結位置に控える。柵際で静止させず、先手の斉射にも巻き込まない。
    for (const q of [g, g.cavalry, g.missiles]) q.shWaiting = true;
    // 11/14 K119 クラウドわ：待つ間は共通の「崩れた隊を助けに次の隊が来る」（army_relief.js）にも引き出させない（movable の noFrontline）。
    //   山県の赤備えが破れ目で崩れた時（286秒）、川向こうで待つ内藤隊が加勢に attack で押し出し、本人が破れ目にいる間に柳田前の柵で
    //   鉄砲に撃ち崩れて（358秒に敗走）、段3 の「柳田前の柵で寄せ手を止める」には一人も来なかった（NORENDER act bot・12分で討ち取り2〜10）
    for (const q of [g, g.cavalry, g.missiles]) q.noFrontline = true;
    // 待つ間も共通の「前が戦えば後ろも」（all_out.js）に引き出させない。内藤隊が下知の前（310秒）に柵へ寄せて一点に固まり、
    //   柳田前の段が九分続いた（11/11 クラウドか）。holdFire は all_out・ai.js の外す印（徒歩・騎馬は撃たないので他に効かない）
    g.holdFire = true; g.cavalry.holdFire = true;
    for (const u of g.missiles.units) if (u.type === 'gun') u.gunAmmo = 3;
    // 11/28 20:55 UTC クラウド設楽原（流れ・K564 の間引きの副作用）：携帯の共通の間引き（tedoMemCap・百m 外で待つ組は六人まで・乗り手も切る）が、
    //   一つ目の段の相手の真田隊（徒歩三十四・騎馬十六）を五秒で六人・騎馬一騎に削り、「大宮前の柵で真田隊を止める」が四人の寄せで三十五秒に崩れていた。
    //   開戦すぐに寄せる一つ目の波（真田）だけは間引かない（内藤は四百秒ほど待つので、待つ間の重さを見て今のまま）
    if (this.WAVES.indexOf(this.WAVES.find((x) => x.name === w.name)) === 0) for (const q of [g, g.cavalry]) for (const u of q.units) u.keep = true;
    nagashinojo.kit.backOf(rt, g, { flag, armor: nagashinojo.kit.ARMOR[red ? 'akazonae' : 'oda'], kind: 'mixed', w: 30, depth: 18, count: 120, gap: 6, seed: 71 + this.WAVES.indexOf(w), stop: () => g.center().x < SB.x0 + 8 });   // 後ろの大軍も柵の近くまで押して、寄せの厚みを見せる
    return g;
  },

  update(rt, dt) {
    shArmy = rt.army;
    // 12/19 08 UTC クラウド 設楽原の持ち主（枝 claude/shitara-farjoin-1219 の直しを、共通の army_move.js を変えずにこの戦だけで）：
    //   遠くの押し合い（army_quality の qualityCombat）に入った組は、画面の外の兵が全員その場で止まる（army_move advanceFar）。
    //   act bot --mobile 0555 ★★6回「行き先があるのに20秒動かない兵」（真田の手の後ろの者・破れ目の前の山県の騎馬衆）。
    //   兵が動いた後（def.update は army.update の後）に印を下ろす＝次のコマも画面外の兵は行き先へ歩く。押し合いの損耗（qualityWork）はそのまま。?k1219fj=0 で前
    // 1/02 12:10 UTC 設楽原の持ち主（RS0102-05d・act bot 1154 三本：followAt の向きは重心の見当で、落人は南から来た本が一つ＝『持ち場』のピン 八〜三十一秒）：
    //   落人の組が立った後（K1473 は組が段の場の四十m 内に来るまでピンを場に置く）、一度だけ段の場を本人と組の真ん中（本人から六十m まで）へ寄せる＝本人は迎えに出て、組は二十m 余りで印に出る。
    //   組の出所（百二十m・K712）・数・強さ・刻限は同じ。この段だけ。?k0102tm=0 で前
    if (K0102TM) shTobiMeet(rt);
    if (SH_FJ) for (let _a = rt.army.groups, _k = 0; _k < _a.length; _k++) if (_a[_k].qualityCombat) _a[_k].qualityCombat = false;
    clearFallenTargets(rt, dt);
    // 12/19 13 UTC クラウド 設楽原の持ち主（act bot --mobile 1250 の649秒「兵が戦場の外に出た」★7回・敵の侍と足軽 (743,262)）：崩れて東（fleeDir x+1）へ逃げる武田の兵が
    //   歩ける枠（moveLim 740）を越えて歩き続けていた。逃げる敵の兵が枠の九m 手前まで来たら、その場で外す（本人から六百m 以上先＝画面の外）。?k1219out=0 で前
    if (SH_EDGE && rt.t - (rt._shOutT || 0) >= 1) {
      rt._shOutT = rt.t;
      const U = rt.army.units, pu = rt.player.u;
      for (let i = U.length - 1; i >= 0; i--) { const u = U[i]; if (!u.alive || u.gone || u === pu || u.team === pu.team || u.isStruct) continue; if (!u.fleeing && !(SH_EDGE2 && (u.group?.routed || u.group?.order === 'flee' || Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 300))) continue; const eL = SH_EDGE3 && (u.fleeing || u.group?.routed || u.group?.order === 'flee' || u.group?.order === 'retreat') ? 712 : 731; if ((Math.abs(u.pos.x) > eL || Math.abs(u.pos.z) > eL) && !(K1226NV && shVis(rt, u.pos))) { try { rt.army.despawn(u); } catch (e) { /* 外せなければ次へ */ } } }
    }
    // 寄せの道筋は nfSend に任せる。画面の正面へ固定すると、柵で止まり寄せの下知も失われる。
    const F = rt.flags;
    if (F.ending || !rt.player.u.alive) return;
    const p = rt.player.u.pos;
    loneGeneralTick(rt);
    if (!(typeof window !== 'undefined' && window.__shGdOff)) shGuard(rt);   // 11/20 夜 cloud-26：囲まれた本人の横へ味方の組（柵の段は柵の線まで）
    // 11/21 クラウド17（司令塔：本人へ打ちかかる数は共通の四人のまま）：追い討ち・殿の段で馬場隊に囲まれて倒れた（act 930秒）。命の六割から、十五秒おきに近くの味方の組を本人の横へ（敵は弱めない）
    // 12/11 クラウド（kaito_play_1211 の30・31「味方が少ない・自分一人が残る」）：描かずの act の通しで、退き口の段（421〜522秒）に本人の三十m 内が 味方0・武田6〜34（命10）。
    //   柵を出た備（K808 の F.chaseAll）は川の向こう岸（連吾川＋二十四m）で攻めに替わったまま、退き口（百m 東）の本人まで寄らなかった。
    //   → 川を渡り終えた備が、近い順に本人の後ろ（西）へ駆けて付き、着いたら掛かる（共通 ally_follow.js。兵は足さない。?k1211sh=0 で前）
    if (rt.flags.pursuit && !SH.flip && !SH_1211_OFF) allyFollowTick(rt, null, SH_FOLLOW);
    if (rt.flags.pursuit && !SH.flip) sideGuard(rt, { hp: 0.6, cd: 15, key: '_shSgT', R: 80 });   // 追い討ちは届き八十m（司令塔 11/21）
    // 11/21 18:40 クラウド 設楽原の持ち主（K582・殿の倒れの続き）：act bot 1726 の2回が殿の段で馬場の後備え十三〜十八人に囲まれ倒れ、本人の十五m 内の味方は少なかった。
    //   殿の段で本人が退き口の六十m 内に居る間は、命に関わらず、八m 内に敵三人で十秒おきに近くの味方の組を本人の横へ（共通の sideGuard・敵は弱めない）
    if (!SH.flip && rt.flags.nf?.step === 5 && Math.hypot(p.x - NF_REAR.x, p.z - NF_REAR.z) < 60) sideGuard(rt, { hp: 1.01, cd: 10, key: '_shRearSgT', R: 90, nearR: 8, nearN: 3 });
    shIdleFill(rt);   // K356：遠い柵の鉄砲衆を休ませる（導入の段の間も）
    // 11/28 18:45 クラウド設楽原（K564 mem_budget 240 --mobile：記憶の分からない iPhone で本物の兵 4分 519・山 592＞上限280）：手取川・天王寺岡山と同じく、
    //   携帯は三秒ごとに250を越えた分を、本人とカメラから百m 外で待つ組の名の無い兵から外す（名のある将・旗・控えの備・本人の組・斬り合いは残す）
    { const ck = rt.flags.nf?.step === 2 && rt.flags.shCkCap; shFoeRoom(rt, dt, ck ? Math.min(250, ck) : 250, !!ck); }   // 12/24 K838：破れ目の段は capKeep で出した分を味方から（breach.js K1224SHF）
    // 12/12 JPjoy t48 K838：越えた分は遠くの名の無い味方から（寄せる武田を削らない・memwave.js）
    tedoMemCap(rt, dt, 250);
    shFarThin(rt, dt, 250);
    shWaveThin(rt, dt, 250);
    shFarPark(rt, isTouch);   // K564 11/29 kaito2：遠くで待つ組を兵の並びから外す（体と人数は残す）
    shFledThin(rt, dt, 250);   // 11/28 21:55 クラウド設楽原 K564：百五十m 外へ逃げ去った組の名の無い兵（携帯で250を越える時だけ）
    shHardCap(rt, dt, 246);   // 11/30 クラウドさ：まだ250を越える携帯だけ、九十m 外の組を六割まで（波の出る間の余り4・memwave.js）
    if (F.pursuit) shFarRoutKeep(rt);   // 11/28 クラウド設楽原：崩れた控えの備が追い討ちの間にまた斬り合わない
    if (SH.flip) shGhostTick(rt, dt, nfPinPoint(rt), 5);   // K661 d11：元の本人の代わり（任務の印を追う）で段を進める
    nfTick(rt, dt);
    shFenceKeep(rt);   // K713 織田編：柵の前で突っ立つ武田の備を動かす
    ST_WALL.tick(rt, dt);
    ST_ITSU.tick(rt, dt);
    if (!K743_OLD) ST_WALL.foeShotsAtPlayer(rt, dt);   // K743 柵の前に出た本人を武田の鉄砲が撃つ
    shKaraboriTick(rt, dt);
    // 替えた兵にも同じ武器の威力を使う。柵の内では控えを勝手に侵入させない。
    if ((F.wkT = (F.wkT || 0) - dt) <= 0) {
      F.wkT = 0.5;
      // 11/18 クラウド（K340）：本人の組は柵の守りと同じく崩れて逃げない（傷と討死は残す）。
      //   387秒から組が次々に flee になり七百m先まで逃げ、455秒に柵の前で本人ひとり（組0/15）になっていた
      for (let i = 0, SG = rt.squadGroups || []; i < SG.length; i++) SG[i].noRout = true;
      // 11/14 K119 iMac十：武田の名のある備（真田・内藤・山県・馬場・土屋・原・勝頼の旗本）の兵は、本物の数の枠でも外さない。
      //   depth_reserve.js の frontFill・depthReserve が本人から100m先の名無しの兵を外し、60秒で将だけが一人で立ち、兵は本人の前の「新手」に替わっていた
      for (let i = 0, GS = rt.army.groups; i < GS.length; i++) { const g = GS[i]; if (g.team === SH.tak && g.name && g.name !== '新手' && !/物見/.test(g.name)) for (let j = 0, US = g.units; j < US.length; j++) US[j].keepReal = true; }
      // 11/14 K119 iMac二十五：本物の兵は上限（realCap 290・携帯280）の内に収める。共通の新手（depth_reserve.js）は上限の手前で一組（味方24人）ずつ足し、
      //   筋書きの寄せ（試しの先手・破れ目の赤備え・原・内藤の二の手）と重なって 316〜332 人になっていた（味方の新手が106人まで溜まった）。
      //   越えた分は、本人から四十m より遠い新手（味方の新手・武田の新手）の名無しから外す。名のある備・柵の守り（keepReal）は外さない
      {
        const cap = rt.def.realCap ?? 290;
        // K738 11/30 stall_kick 係 Mac：毎コマの通る道の兵の輪は番号で読む（for…of の入れ物『next』の使い捨てを無くす・答えは同じ）
        const AU = rt.army.units;
        let n = 0; for (let i = 0; i < AU.length; i++) { const u = AU[i]; if (u.alive && !u.gone) n++; }
        if (n > cap) {
          const me = rt.player.u.pos, far = [];
          for (let i = 0; i < AU.length; i++) {
            const u = AU[i]; if (u.alive && !u.gone && shVis(rt, u.pos)) continue;   // 12/25 映っている兵は外さない
            if (!u.alive || u.gone || u.isPlayer || u.name || u.type === 'busho' || u.isStruct || u.keepReal || (K808_OUT && u.group?.shFill) || (K1891MM && u.group?.noMemCut)) continue;   // 12/08 柵の列は削らない
            const q = u.group, d = Math.hypot(u.pos.x - me.x, u.pos.z - me.z);
            // 新手を先に（遠い順）。足りなければ本人から百m より遠い名無し（逃げ散った者・遠い持ち場の者。depth_reserve.js と同じ外し方）
            if (q && (q.isReserve || q.name === '新手' || q.name === '味方の新手')) { if (d > 40) far.push([d + 1000, u]); } else if (d > 100) far.push([d, u]);
          }
          far.sort((a, b) => b[0] - a[0]);
          for (let i = 0; i < far.length && n > cap; i++) { try { rt.army.despawn(far[i][1]); n--; } catch (e) { /* 外せなければ次へ */ } }
        }
      }
      // 11/16 クラウドし（K338）：崩れた後、柵の内に残った味方の新手は柵を守って立つ（engageNear で退く武田へ寄せ、虎口の無い柵に当たって一点に重なった）
      if ((F.nf?.step ?? 0) >= 4) for (let gi = 0, GS = rt.army.groups; gi < GS.length; gi++) {
        const g = GS[gi];
        if (g.team !== SH.oda || g._shWest || g.routed || g.isPlayerSquad || !(g._rsv || g.isReserve || g.name === '味方の新手') || !g.units || !g.anchor) continue;
        const c = g.center(); if (!c || c.x >= SB.x0) continue;
        g._shWest = true; g._rsv = false; g.isReserve = false; g.stay = true;
        g.anchor.x = Math.min(c.x, SB.x0 - 5); g.anchor.z = c.z; g.order = 'hold'; g.dest = null; g.path = null; g.focus = null; g.aggro = 4; g.seekRange = 6;
      }
      const ammoLimit = 3;
      for (let i = 0, AU = rt.army.units; i < AU.length; i++) {
        const u = AU[i];
        if (u.type !== 'gun' || !u.alive) continue;
        if (u.team === SH.oda) {
          u.gunAmmo = Infinity;
          if (u.isPlayer) rt.player.gunAmmo = null;
        } else u.gunAmmo = Math.min(u.gunAmmo ?? ammoLimit, ammoLimit);
      }
      for (let ai = 0, WA = rt.world.armies || []; ai < WA.length; ai++) { const A = WA[ai]; if (!(A.team === SH.tak && !A._autoDistant)) continue;
        // 退却の下知を上書きしない。追撃の反撃は既存の殿だけで受ける。
        A.noWake = !!A.shScenery || !!F.pursuit || A === F.katsuyori.army;
        A.jinkeiGuard = true;
      }
    }
    // 名入りの旗も同じ備と前進・後退する。遠方でも、討死後に旗が倒れるのを見せる。
    // 11/28 クラウド設楽原（K732①「持つ人の無い旗が滑る」）：noFake（K285）の備は空の入れ物で、旗だけが備の置き場（off）に付いて
    //   人のいない野を滑っていた。旗は持ち手（その名の将か、行き先の二十m 内の同じ側の本物の兵）の背に付けて毎コマ一緒に動かし、
    //   持ち手がいない間はその場に立てたまま。持ち手が討たれたら旗はその場に倒れる。
    if ((F.flagAt || 0) <= rt.t) {
      F.flagAt = rt.t + 0.5;
      for (let hi = 0, NH = F.namedHosts; hi < NH.length; hi++) { const h = NH[hi]; if (!h.namedFlag) continue;
        const f = h.namedFlag, a = h.army;
        // 落ちた旗を敗走する兵へ追従させず、その場に残す。
        if (f.userData.shGrounded) continue;
        // 11/27 クラウドさ（K722② d11）：noFake の空の入れ物の army は足りない名を身代わりの関数で返す（world_army_scene.js inert）。
        //   rout を「有るか」で見ると始めの一コマで名入りの大旗25本が全部倒れていた。崩れた印（1）だけを見る
        if (a.rout === 1) { h.flagHolder = null; shGroundFlag(rt, f); continue; }
        const held = h.flagHolder;
        if (held && !held.alive) { h.flagHolder = null; shGroundFlag(rt, f); continue; }
        if (held && Math.hypot(held.pos.x - f.position.x, held.pos.z - f.position.z) < 4) continue;
        const tx = h.flagX + a.off.x, tz = h.flagZ + a.off.z;
        let best = null, bd = 400;
        for (let i = 0, AU = rt.army.units; i < AU.length; i++) {
          const u = AU[i];
          if (!u.alive || u.isPlayer || u.fleeing || u.team !== a.team) continue;
          const d = (u.pos.x - tx) ** 2 + (u.pos.z - tz) ** 2;
          if (u.name === h.flagGeneral && d < 900) { best = u; break; }
          if (d < bd) { bd = d; best = u; }
        }
        h.flagHolder = best;
      }
    }
    for (let hi = 0, NH = F.namedHosts; hi < NH.length; hi++) {
      const h = NH[hi];
      const u = h.flagHolder, f = h.namedFlag;
      if (!u || !f || f.userData.shGrounded) continue;
      if (!u.alive) { h.flagHolder = null; shGroundFlag(rt, f); continue; }
      const hd = u.heading || 0, back = u.horse ? 2.2 : 0.8;   // 馬上の将は馬の尻より後ろに旗持ち
      f.position.x = u.pos.x - Math.sin(hd) * back; f.position.z = u.pos.z - Math.cos(hd) * back;
      f.position.y = rt.world.heightAt(f.position.x, f.position.z);
    }
    // 背後の軽い控えも、近接する備と同じ場所から戦い始める。
    for (let bi = 0, BK = F.backs || []; bi < BK.length; bi++) { const q = BK[bi]; if (!(!q.gone && (q.g.routed || !q.g.count))) continue;
      q.gone = true; q.b.retreat(180, 60);
    }
    nagashinojo.kit.backTick(rt);
    // 11/19 kaito：追い討ちまで味方を柵の外へ出さない・武田の騎馬の波（shitaragahara/k1119.js）
    ST_K1119.fenceKeep(rt, SB);
    ST_K1119.kibaTick(rt, dt, { SB, enemyGroup, black: shBlackArmy });
    ST_K1119.idleTick(rt, dt, { SB });   // 11/20 K443：佇む部隊を無くす
    // 射線の遮り（11〜23 章）：鉄砲組の前で味方の槍組が揉み合っていれば、その鉄砲組は撃てない
    if (F.bands) losTick(F.guns, F.spears);
    if ((F.hudT = (F.hudT || 0) - dt) <= 0) {
      F.hudT = 0.5;
      // 隣の突破兵が近づけば組ごと向き直る。向きを直す間は射撃を止める。
      for (let gi = 0, GU = F.guns; gi < GU.length; gi++) { const q = GU[gi]; if (!(q.order === 'hold' && !q.routed && !(q.gunTurnUntil > rt.army.time))) continue;
        let threat = null, nearest = 25;
        for (let ui = 0, US = q.units; ui < US.length; ui++) {
          const u = US[ui], t = u.target;
          if (!u.alive || !t?.alive || t.isStruct || t.team === q.team || t.noTarget) continue;
          const d = Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
          if (d < nearest) { nearest = d; threat = t; }
        }
        if (threat && !inArc(q, threat.pos.x, threat.pos.z, q.fireArc / 2)) {
          const c = q.center(), a = Math.atan2(threat.pos.x - c.x, threat.pos.z - c.z);
          const turn = Math.abs(Math.atan2(Math.sin(a - q.facing), Math.cos(a - q.facing)));
          q.facing = a; q.gunTurnUntil = rt.army.time + turn / 1.2;
        }
      }
    }
    shSmoke(rt);
    shSmokeBlind(rt);
    // 11/6 fixc1721（九7）：配置替え中も見回した向きを保ち、柵の敵や川向こうへカメラを勝手に戻さない。
    // 夜明けからの鉄砲の撃ち合いの名残。号令の前も、柵の内の鉄砲組の前に硝煙の帯が薄く残り、始めの40秒ほどで晴れる
    // （25秒の画面に煙が無かった。10/29）。既にある硝煙の帯をそのまま使い、形・材質・描く数は増やさない。
    if (F.lingerT0 == null) F.lingerT0 = rt.t;
    const lt = rt.t - F.lingerT0;
    const linger = F.ending || F.pursuit || lt > 45 ? 0 : 0.2 * Math.min(1, lt / 3) * Math.min(1, (45 - lt) / 10);
    // 筒先の煙は shSmoke の実際の発砲だけで出す。開戦前の名残は帯で表す。
    // K738 11/30：帯と溜めの二つを毎コマ一つの配列へ写さず、番号で続けて読む（同じ順）
    const smB = F.smokeBands, smP = F.smokePool, smN = smB.length + (smP ? smP.length : 0);
    for (let si = 0; si < smN; si++) {
      const smoke = si < smB.length ? smB[si] : smP[si - smB.length];
      if (smoke.pool && smoke.shotAt < 0) continue;
      const age = rt.t - smoke.shotAt, fresh = SETTINGS.quality === 'high' ? rt.t - (smoke.lastShot ?? smoke.shotAt) < 28 : age < 7;
      smoke.mesh.visible = (fresh || (linger > 0 && !smoke.pool)) && !F.ending;
      if (!smoke.mesh.visible) continue;
      const field = SETTINGS.quality === 'high';
      if (field) {
        // 発砲点に残した同じ煙を風下へ広げる。次の射手へ飛び移らせない。
        // K332 柵の前に溜まる煙の幕：16秒残り、濃く、横へ大きく広がって柵の向こうを霞ませる。
        //   撃つたびに濃くなり（重ねた数で0.42→0.75）、最後の発砲から16秒で薄れて消える。人の背より高い壁にして裾を地に埋めない。
        // 11/21 cloud-31（司令塔・cloud-17 の 110 秒の写真）：幕が重なって柵の先が白い壁になり、押し寄せる武田が見えなかった。
        //   残る長さ 28→14 秒・濃さ 0.55〜0.88→0.20〜0.36（幕は立つ。煙の間から寄せ手が透けて見える）
        const life = 14, since = rt.t - (smoke.lastShot ?? smoke.shotAt), freshH = since < life;
        smoke.mesh.visible = freshH;
        if (!freshH) continue;
        // K332 11/15 さ：動画で幕が薄く7〜10秒で消えて見えたので、28秒残し・始めから濃く（0.55→最大0.88）、終わりの12秒で薄れる
        const thick = Math.min(0.36, 0.2 + 0.03 * ((smoke.shotN || 1) - 1));
        smoke.mesh.material.opacity = Math.max(0, thick * Math.min(1, (life - since) / 6)) * Math.min(1, age / 0.35);
        const spread = Math.min(1, age / 4), drift = Math.min(age, 24) * 0.4;   // K332：柵の前に溜まる。風下へは6mほどまで（14m 流れて柵から外れていた）
        smoke.mesh.scale.set(0.3 + spread * 2.6, 0.6 + Math.min(1, age / 5) * 2.2, 1);
        smoke.mesh.position.set(smoke.x + drift * smoke.vx, smoke.y + 0.4 + Math.min(1, age / 5) * 1.4 + drift * 0.04, smoke.z + drift * smoke.vz);
        // 11/19 k365-cloud-19：幕は厚みの無い一枚の板。目の前（板から数m）や真横から見ると、宙に浮く板に見え、
        //   濃い裾が後ろの土手の地面だけを白く消して兵が浮いて見えた（cloud-07 の200秒の写真）。近い時と真横の時だけ薄める。
        { const ce = rt.camera?.matrixWorld?.elements;
          if (ce) {
            const half = 7 * smoke.mesh.scale.x, dx = Math.abs(ce[12] - smoke.mesh.position.x), dz = Math.abs(ce[14] - smoke.mesh.position.z);
            const near = Math.min(1, Math.max(0, (Math.hypot(dx, Math.max(0, dz - half)) - 2) / 10));
            const cosA = dx / Math.max(0.01, Math.hypot(dx, Math.max(0, dz - half * 0.5)));
            const side = Math.min(1, Math.max(0, (cosA - 0.12) / 0.3));
            smoke.mesh.material.opacity *= 0.15 + 0.85 * near * side;
          } }
        smoke.map.offset.x -= dt * 0.035;
      } else {
        const drift = fresh ? age : 0, k = smoke.x * 0.7;
        smoke.mesh.material.opacity = Math.max(linger * (0.75 + 0.25 * Math.sin(k)), fresh ? 0.28 * (1 - age / 7) : 0);
        smoke.mesh.position.x = smoke.x + drift * 0.28 + (fresh ? 0 : 3 + Math.sin(lt * 0.15 + k) * 0.8);
        smoke.mesh.position.y = smoke.y + drift * 0.12 + (fresh ? 0 : -0.6);
        // 風下へゆっくり流れ、撃った直後ほど筋がほどけて広がる。
        smoke.map.offset.x -= dt * (fresh ? 0.035 : 0.012);
        smoke.mesh.scale.set(1 + drift * 0.09, 1 + drift * 0.12, 1);
      }
    }
    for (let bi = 0, FB = F.frontBands; bi < FB.length; bi++) {
      const band = FB[bi];
      // 11/6 fixc1721（一8）：柵の内の帯（三の柵の際）は使わない。寄せ手は一の柵の外で押し合う
      const wave = band.z === MOUTHS[2].z ? F.south : band.z === MOUTHS[0].z ? F.waveGroups[0] : F.waveGroups[1];
      const engaged = !band.inner && !F.pursuit && !F.ending && !!wave.nfArrive && !wave.routed;
      if (engaged && !band.started) {
        band.started = true; band.startedAt = rt.t; band.clash.mesh.visible = true; band.clash.go();
        band.horses.visible = true;
      }
      // 同じ十二騎を消さずに待たせ、徒歩が開いた口へ本隊に続いて進む。
      if (engaged && !band.horsesSent && (SETTINGS.quality !== 'high' || wave.cavSent)) {
        // 内外と両脇が一斉に飛び出さない。人数と行き先は保ち、出足だけずらす。
        if (band.horsesSendAt == null) band.horsesSendAt = rt.t + (SETTINGS.quality === 'high'
          ? 0.12 + (band.inner ? 0.3 : 0) + (band.sideZ > band.z ? 0.25 : 0) : 0);
        if (rt.t >= band.horsesSendAt) {
          band.horsesSent = true;
          band.horses.moveTo(band.inner ? INNER_POST_X + 8 : SB.x0 + 10, band.horseZ, 8, { charge: true });
        }
      }
      if (band.started && band.fallenHorse && rt.t - band.startedAt >= 12) {
        band.fallenHorse.visible = true;
        shHorseTilt(band.fallenHorse, Math.min(1, (rt.t - band.startedAt - 12) / 0.7));
      }
      if (engaged && !band.retired) band.retireAt = null;
      if (band.started && !engaged && !band.retired) {
        const field = SETTINGS.quality === 'high';
        // 虎口から崩れが伝わり、内外・南北の兵が同時に踵を返さない。
        if (band.retireAt == null) band.retireAt = rt.t + (field ? 0.2 + (band.inner ? 0.45 : 0) + (band.sideZ > band.z ? 0.65 : 0) : 0);
        if (rt.t >= band.retireAt) {
          band.retired = true;
          // 高では逃げる兵と転んだ兵を秒数で消さず、既存の距離・画面外判定に任せる。
          band.clash.rout('B', { hideAfter: field ? Infinity : 18, from: field ? (band.sideZ > band.z ? -1 : 1) : 0 });
          // 騎馬は足を止め、徒歩の崩れを見てから逃げる。同じ十二騎を残す。
          if (field) {
            band.horses.halt();
            band.horsesRetreatAt = rt.t + 0.65 + (band.inner ? 0.2 : 0) + (band.sideZ > band.z ? 0.25 : 0);
          }
          else band.horses.moveTo(145, band.horseZ, 25);
        }
      }
      if (band.horsesRetreatAt > 0 && rt.t >= band.horsesRetreatAt) {
        band.horsesRetreatAt = 0;
        // 既存の敗走で一騎ずつ振り向く。時間では消さず、蹄と土も元の処理を使う。
        band.horses.rout({ hideAfter: 0 });
      }
      // 追撃の合図でも姿を消さず、同じ兵が踵を返して逃げるところを残す。
      if (F.ending) band.clash.mesh.visible = false;
    }
    if (F.pursuit && !F.ending) for (let bi = 0, RB = F.retreatBands; bi < RB.length; bi++) {
      const band = RB[bi];
      if (band.started || Math.hypot(p.x - band.x, p.z - band.z) > 75) continue;
      band.started = true; band.h.visible = true;
      // 同じ十八人を、人ごとの出足・速さ・よろめきで逃がす。時間だけでは消さない。
      band.h.rout({ hideAfter: 0 });
    }
    for (let fi = 0, FH = F.fallenHorses; fi < FH.length; fi++) {
      const q = FH[fi];
      const k = Math.min(1, (rt.t - q.at) / q.duration);
      shHorseTilt(q.horse, k);
      // 実際の落馬の接地で一度だけ鳴らす。湿った土は低い泥粒、浅瀬は飛沫にする。
      if (SETTINGS.quality === 'high' && k >= 1 && !q.landed) {
        q.landed = true;
        rt.army.play('bodyLand', q.horse.position, 0.9);
        const x = q.horse.position.x, z = q.horse.position.z;
        if (Math.hypot(x - p.x, z - p.z) < 40) {
          // 雨が止んだ後も共通の湿土判定を使い、胴の着地に蹄跡を付けない。
          // 浅瀬では同じ接地の一度だけ水音を重ねる。粒は既存の五粒を使う。
          if (rt.world.inWaterAt(x, z)) rt.army.play('wade', q.horse.position, 0.7);
          rt.world.puff(x, z, 5, true, false);
        }
      }
    }
    // 後から本物へ替わった兵も、近景の頭・笠・胴の距離をそろえる。
    if (!(F.nearLookAt > rt.t)) {
      F.nearLookAt = rt.t + 0.5;
      for (let i = 0, AU = rt.army.units; i < AU.length; i++) {
        const u = AU[i];
        if (u.team === SH.tak && u.horseHp <= 0) shFallenHorse(rt, u);
        if (!u.alive || u.shNearLook || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 28) continue;
        u.shNearLook = true;
        if (u.body?.userData.lod) u.body.userData.lod[2] = 28;
        if (u.head?.userData.lod) u.head.userData.lod[2] = 28;
        if (u.head?.material && !Array.isArray(u.head.material)) {
          const source = u.head.material;
          let mat = F.faceMats.get(source);
          if (!mat) {
            mat = source.clone(); mat.onBeforeCompile = source.onBeforeCompile; mat.onBeforeRender = source.onBeforeRender;
            // 12/19 05 UTC クラウドわ（重さ・長篠 44〜72秒に兵の体の一つの形 27〜42ms・一人だけの束 unitBatch 44〜64ms）：写しは defines（UNIT_HQ）を引き継がず、
            //   元（兵の材質 MAT|fire-fill）と別の描き方になり、28m 内へ寄った兵の顔を替えた初めのコマで組んでいた。defines も引き継ぐ（?k1219shf=0 で前）
            if (!/[?&]k1219shf=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '') && source.defines) mat.defines = source.defines;
            mat.customProgramCacheKey = source.customProgramCacheKey.bind(source);
            // 12/19 07 UTC クラウドせ（重さ・長篠 36.8秒 兵の部品 MAT|fire-fill の一つの形 39ms／束 48ms）：Phong の clone は defines を写さない（three r160 の Material.copy）。
            //   写しは UNIT_HQ の無い描き方になり、本人の 28m 内に兵が入るたびに戦の中で組んでいた。元と同じ defines を持たせ、支度で組んだ描き方を使い回す
            if (K1219SD && source.defines) mat.defines = source.defines;
            mat.color.multiplyScalar(0.88); mat.roughness = 0.95; mat.envMapIntensity = 0.12;
            F.faceMats.set(source, mat);
          }
          u.head.material = mat;
        }
      }
    }
  },

  onRout(rt, g) {},
  onPlayerHit(rt, t) { if (t.team !== rt.player.u.team) rt.flags.meHitT = rt.t; },
  onKill(rt, v, k) {
    if (v.type === 'busho' && v.team === SH.tak) v.shPlayerKill = !!k?.isPlayer;
    ST_MEISHO.onKill(rt, v, { groundFlag: shGroundFlag });   // 名のある将の討死：大旗が倒れ気が崩れる（shitaragahara/meisho.js）
    ST_ITSU.onKill(rt, v, SH.oda);
    // 両軍の今の数の棒（九3）：討たれた本物の兵の数から史実の規模へ
    if (v.team === 1) rt.flags.ek = (rt.flags.ek || 0) + 1; else rt.flags.ak = (rt.flags.ak || 0) + 1;
    if (v.mounted) shFallenHorse(rt, v);
    nagashinojo.kit.carrion(rt, v);
    if (v.type === 'busho' && v.team === SH.tak && v.name && !v.shFallSaid) {
      v.shFallSaid = true;
      if (sightPoint(rt, v.pos, 55) || k?.isPlayer) rt.say('足軽', `${v.name}が倒れたで！`, 3);
      if (v.group) v.group.morale -= 30;
    }
  },
  onStructDestroyed(rt, s) {
    const F = rt.flags;
    if (!F.fence.includes(s) || !s.seg) return;
    if (s.row === 0 && !s.shKido) {   // K693：木戸の破れは柵破りに数えない
      F.broken++;

    }
    // 壊れた後も、建っていた時と同じ描画用の地面へ根元と横木を据える。
    s.stumps = stumps(F.fenceGround, s.seg, { rails: true });
    rt.scene.add(s.stumps);
    F.noticePt.x = (s.seg[0] + s.seg[2]) / 2; F.noticePt.z = (s.seg[1] + s.seg[3]) / 2;
    if (!F.pursuit && !F.ending && sightPoint(rt, F.noticePt, 55)) {
      rt.marker('breach', { x: F.noticePt.x, z: F.noticePt.z }, '破れた柵 ◆', { h: 4, noGuide: true });
      // 柵破りの下知は fallBack にまとめる。南北の破れ目は印で示す。
    }
    // 足軽大将以上（鉄砲の一手を預かる・侍大将）には、区画の柵の残り（細いゲージ）と突破口の広さを知らせる（60〜62 章）
    if (!F.pursuit && !F.ending && s.row === 0 && s.zone && (rt.G.lord || rt.G.rank >= 4) && Math.abs(rt.player.u.pos.z - (s.seg[1] + s.seg[3]) / 2) < 40) {
      if (sightPoint(rt, F.noticePt, 55)) {
        // 破れ目へ引き返させず、後退・配置替え中も今の任務と同じ下知を伝える。
        const objective = rt.objectives.find(o => o.kind === 'main' && !o.state);
        rt.bark('柵が破られた。' + this.taskText(rt, objective?.text || '槍の持ち場で仲間と敵を止めよ') + '！', true);
      }
    }
    sfx('wood', 1);
  },
  onStructHit(rt, s) {
    const F = rt.flags;
    if (!F.fence.includes(s) || !s.seg) return;
    if ((F.hitWarn || -99) + 12 > rt.t) return;
    F.noticePt.x = (s.seg[0] + s.seg[2]) / 2; F.noticePt.z = (s.seg[1] + s.seg[3]) / 2;
    if (!sightPoint(rt, F.noticePt, 55)) return;
    F.hitWarn = rt.t;
    // 取り付いた敵は頭上の▼とピンで示す。字の知らせは出さない（稲生の水準）。
  },
};
// 11/16 iMac n-nagashino K340：本人の馬は柵の内では五歩後ろに待たせて乗らない作り。bot が柵の守り・決着の後にも「乗る」を押し、
//   丸が出ない・乗れないと数えていた（act bot の問題1・2）。乗ってよいのは追い討ちの間だけ
shitaragahara.botMountAllowed = (b) => !!b.flags.pursuit && !b.flags.ending;
const SH_NOLONE = !(typeof location !== 'undefined' && /[?&]shnolone=0/.test(location.search));   // 奉行の控えに共通の K468（三人以下の将の退き）を掛けないか
const SH_HOMEPUR = !(typeof location !== 'undefined' && /[?&]shhomepur=0/.test(location.search));   // 追い討ちの段に入った時、柵の段に呼んだ控えを持ち場へ戻すか
// 11/16 iMac n-nagashino：柵の守りの間に depth_reserve の「味方の新手」十二人が柵の内（大宮前 -2,-272）に湧き、
//   柵の向こうの敵へ attack のまま柵に押されて一点に重なって止まった（act bot 572秒・重なり24組）。柵の内は元から三万八千の備が並ぶので、
//   味方の新手は追い討ち（柵を出た後）だけにする
shitaragahara.reserveNoAlly = (rt) => !rt.flags.pursuit;
// 11/17 iMac n-nagashino K356②（kaito「何もしていないのに味方が総崩れで前へ出てくる」）：柵の守りの間は、共通の「見える敵へかかれ」
//   （all_out.js）が柵の内の組を柵の外へ駆け出させ、絵の無い備（noFake の空の入れ物）の崩れを「味方が総崩れ」と中央に出していた。
//   柵を守る間は all_out を止め、全軍の総崩れ・追撃の知らせを出さない。追い討ち（柵を出た後）は元どおり
let SH_PURSUIT = false;
const SH_WATARI = typeof location !== 'undefined' && /[?&]shwatari=0/.test(location.search) ? 9 : 5;   // 渡りの段：川の芯から東岸へ何m 上がれば渡った事にするか
Object.defineProperty(shitaragahara, 'allOut', { get: () => (SH_PURSUIT ? undefined : false), configurable: true });
shitaragahara.quietArmyCalls = true;
if (!(typeof location !== 'undefined' && /[?&]k0102wt=0(&|$)/.test(location.search))) shitaragahara.k89HoldTick = shSekiWatari;   // RS0102-05b
// 11/17 iMac n-nagashino K356③軽さ（iPhone の真似・画質高・CPU4倍遅く：柵の全長の鉄砲衆を入れて 1コマ 25.8→60.4ms）：
//   切れ目ない柵の鉄砲衆のうち、本人から八十m より遠く、六十m 内に敵のいない組は、兵ごとの計算を休ませる（units.js の idleSkip）。
//   立って撃つだけの兵なので、休む間も持ち場の姿のまま遠景の束で描かれる。敵が寄るか本人が近づけば〇・五秒で戻る
function shIdleFill(rt) {
  const F = rt.flags;
  if (!F.denseGuns?.length || (F.shIdleAt || 0) > rt.t) return;
  F.shIdleAt = rt.t + 0.5;
  const P = rt.player?.u?.pos; if (!P) return;
  const foes = [];
  for (const u of rt.army.units) if (u.alive && u.team === SH.tak && !u.isStruct) foes.push(u.pos);
  const pursuit = !!F.pursuit;
  const IDLE_Z = FLAT.on ? Math.max(45, Math.min(110, FLAT.far)) : 45;
  const C = rt.camera?.position;
  for (const g of isTouch ? [...F.denseGuns, ...(F.fillGuns || [])] : F.denseGuns) {   // 11/21 クラウド17：携帯は三の柵の槍衆（fillGuns）も遠ければ休ませる
    const a = g.anchor;
    // 11/20 K470（cloud-37）：休む兵は霧の手前では描かれず（遠景の束は霧の先だけ）、起こした時に急に現れた（200秒の間に十九人）。休ませるのは霧の見える遠さ（百十m まで）の外だけ
    let idle = Math.abs(a.z - P.z) > IDLE_Z;   // 追い討ちでも柵の持ち場のまま（起こすと千余りが一度に動き重く、虎口を塞いだ）   // 11/17：八十→四十五m（真似の1コマ 38ms を 33ms より下へ）
    // 11/21 クラウド17（司令塔：携帯の本物1101・柵の鉄砲衆479で1コマ28〜35ms）：携帯は本人から四十五m より遠い区間は、敵が寄っても休ませたまま（遠景の束で柵の列は見えたまま）。
    //   本人の近くの区間（三段撃ちの揃い・口の斉射の組 F.guns・帯の組 lineGuns）はそのまま撃つ
    const farTouch = isTouch && Math.abs(a.z - P.z) > 45;
    // 12/26 クラウド 設楽原の持ち主（一番の禁止「映る兵が消える」）：組の真ん中（anchor）の遠さだけで休ませていたので、幅の広い組（携帯の端の組は五十m 幅）の
    //   手前の端の兵が霧の手前（FLAT.far の内）で形を外され、遠景の束にも描かれず（束は霧の先だけ）消えていた（K542T の「離れると組が消える」の根）。
    //   組の兵のうち一番カメラに近い者が霧の端より六m 先に居る時だけ休ませ、休む兵の camD もここで測り直す（並びから外すと共通の測りが回らない）。?k1226iv=0 で前
    if (K1226IV && idle && C) {
      let mn = Infinity, was = false;
      for (const u of g.units) { if (!u.alive) continue; const d = Math.hypot(u.pos.x - C.x, u.pos.z - C.z); if (u.idleSkip) { u.camD = d; was = true; } if (d < mn) mn = d; }
      if (mn < Math.max(IDLE_Z, FLAT.far + (was ? 6 : 12))) idle = false;   // 境で毎半秒 出し入れしないよう、起きている組は十二m 先まで待つ
    }
    if (idle && !farTouch) for (let i = 0; i < foes.length; i++) { const f = foes[i]; if (Math.abs(f.z - a.z) < 45 && Math.abs(f.x - a.x) < 50) { idle = false; break; } }
    for (const u of g.units) {
      const on = idle && u.alive;
      if (u.idleSkip === on) continue;
      u.idleSkip = on;
      // 休む間は体の形を場（scene）から外す。三千余りの部品の行列と描く前の振り分けが毎コマ回っていた（プロファイル：updateMatrixWorld・projectObject・limitUnitShadow）。
      //   遠景の束（units.js updateImpostors）は兵の位置から描くので、形を外しても柵の列は見えたまま
      if (on && u.mesh?.parent) { u._shParent = u.mesh.parent; u.mesh.parent.remove(u.mesh); }
      else if (!on && u.mesh && !u.mesh.parent && u._shParent) { if (!u.gone) u._shParent.add(u.mesh); u._shParent = null; }   // K399：休む間に去った兵（despawn）は場へ戻さない（行列が止まったまま原点で描かれ、山崎で毎コマ千三百回の描きになっていた）
      // 休む兵は兵の並び（army.units）からも外し、毎コマ全員をたどる所（距離の並べ替え・押し合い・戦の数え）に入れない。遠景の束は army.parked から描く
      const A = rt.army, park = A.parked || (A.parked = []);
      // 11/17：兵の並びから外すと（parked）、初めの二回は act bot が時切れになった。のちに描かずの通し（勝ち 516秒）と act bot 二回（達成・問題0）で
      //   止まりが出ず、初めの二回は機械の混みによる揺れと見て戻す。?shpark=0 で外さずに試せる
      if (typeof location !== 'undefined' && /[?&]shpark=0\b/.test(location.search)) continue;
      if (on) { const ix = A.units.indexOf(u); if (ix >= 0) { A.units.splice(ix, 1); park.push(u); u.parkView = true; } }
      else { const ix = park.indexOf(u); if (ix >= 0) { park.splice(ix, 1); A.units.push(u); u.parkView = false; } }
    }
  }
}
// 11/22 クラウド（設楽原の持ち主・K582）：名乗った将・殿の将と斬り合う bot は、将の刃が届く直前だけ構えて受け流す（姉川の bot と同じ手）。
//   以前は突くだけで構えず、馬場の刃17を七度受けて一騎打ちに負けた（act bot 1057）。人の遊びの決まりは同じ（bot の手だけ）
function shDuelGuard(p, inp, e) {
  const sw = e.swing && !e.swing.done && e.swing.target === p.u;
  const soon = sw ? Math.max(0, e.swing.dur * e.swing.at - e.swing.t) : Infinity;
  inp.guardHold = !!(e.charging && e.target === p.u) || (sw && soon <= p.parryWin() * 0.35);
  if (inp.guardHold) { p.botStrikeUntil = 0; inp.leftPressed = false; }
  return inp.guardHold;
}
// 11/22 12:30 クラウド 設楽原の持ち主（K582・act bot 携帯 1140 の675秒の倒れ）：名乗った将と斬り合う間に、その将の組の足軽二人以上が
//   四m 内で本人へ打ち掛かり、命が七割を切っても一騎打ちを続け九秒で倒れた。囲まれて七割を切れば名乗りを捨て、共通の退きへ（bot の手だけ）
function shDuelMobbed(b) {
  const u = b.player.u;
  if (u.hp >= u.maxHp * 0.7) return false;
  let n = 0;
  for (const o of b.army.units) {
    if (!o.alive || o.team === u.team || o.graceT != null || o.noTarget || o.woundOut) continue;
    if (Math.abs(o.pos.x - u.pos.x) > 4 || Math.abs(o.pos.z - u.pos.z) > 4) continue;
    if (Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 4 && (o.target === u || o.atk?.target === u || o.swing?.target === u) && ++n >= 2) return true;
  }
  return false;
}
// 12/24 12:00 UTC クラウド 設楽原の持ち主（act bot --mobile 1142 POSLOG：柳田前の段 395〜500秒、本人は命が満ちたまま柵の際で
//   内藤隊三十人が二十五m 内に居るのに共通の退き（囲まれ）を百秒続け、討ち取り一＝「斬り合う相手が少なくて退屈」の根）：
//   柳田前の段の間は命が七割ある内は退かずに受けて立つ（七割を切れば shDuelMobbed の通り共通の退きへ・bot の手だけ）。?k1224hold=0 で前
const K1224ST = !(typeof location !== 'undefined' && /[?&]k1224st=0(&|$)/.test(location.search));
const K1224HOLD = !(typeof location !== 'undefined' && /[?&]k1224hold=0(&|$)/.test(location.search));
// 12/24 16:40 UTC クラウド 設楽原の持ち主（12/24 15:55 の行の残り①：渡りの段 命が満ちたまま共通の退きで南へ六十秒。
//   16:12 の試し K1224H4 は渡りの段の全部で受けて立たせ、瀬の東で騎馬の甘利隊二十人に囲まれて倒れた）：
//   渡りの段は命が七割ある内で、八m 内の敵が五人以下の時だけ退かずに受けて立つ（六人以上なら今まで通り退く）。?k1224h5=0 で前
const K1225STK = !(typeof location !== 'undefined' && /[?&]k1225stk=0(&|$)/.test(location.search));
const K1226HW = !(typeof location !== 'undefined' && /[?&]k1226hw=0(&|$)/.test(location.search));
const K1225HF = !(typeof location !== 'undefined' && /[?&]k1225hf=0(&|$)/.test(location.search));
const K1224H5 = !(typeof location !== 'undefined' && /[?&]k1224h5=0(&|$)/.test(location.search));
function shFewNear(b, u, r, max) {
  let n = 0;
  for (const o of b.army.units) {
    if (!o.alive || o.team === u.team || o.fleeing || o.noTarget || o.woundOut) continue;
    if (Math.abs(o.pos.x - u.pos.x) > r || Math.abs(o.pos.z - u.pos.z) > r) continue;
    if (Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < r && ++n > max) return false;
  }
  return true;
}
shitaragahara.botDuel = (b) => {
  const u = b.player.u;
  // 12/25 04:20 UTC クラウド 設楽原の持ち主（act bot --mobile 0400 POSLOG：柳田前の段 305秒、本人は命109で (11,17) に止まり、
  //   原昌胤隊九人と内藤の兵が寄る中を K1224HOLD で受けて立ち続け、八秒で命59・息1 に落ちて 326秒に倒れた）：
  //   受けて立つのは六m 内の敵が五人以下の時だけ（六人以上に寄られたら今まで通り共通の退きへ・bot の手だけ）。?k1225hf=0 で前
  // 12/26 21:30 UTC 同じ持ち主（act bot --mobile 2117 POSLOG：柳田前の段 385〜413秒、本人は命110で柳田前の口 (11〜16,23〜34) に立ち、
  //   六m 内は五人以下でも二十五m 内に内藤隊四十二・騎馬衆十一・原隊八が押し寄せ、十三秒で命110→15、415秒に倒れた）：
  //   十五m 内の敵が十二人を越える時と、一の柵の外（口の外）に出た時は受けて立たず共通の退きへ（bot の手だけ）。?k1226hw=0 で前
  if (K1224HOLD && b.flags.nf?.step === 3 && u.hp >= u.maxHp * 0.7 && (!K1225HF || shFewNear(b, u, 6, 5)) && (!K1226HW || u.pos.x < SB.x0 - 0.5 && shFewNear(b, u, 15, 12))) return true;
  // 12/25 18:25 UTC 設楽原の持ち主（act bot --mobile 1810 POSLOG：柳田前の段で本人が二と三の柵の間の筋 (6,−23〜−33) を共通の退きのまま速0 で十秒止まり、
  //   筋へ入った内藤隊二十七人に背を打たれて命77→10・405秒で倒れ）：柵の段で退きの最中に二秒止まったら、退き道が塞がれたとみて向き直って受けて立つ（bot の手だけ・?k1225stk=0 で前）
  if (K1225STK && b.flags.nf?.step <= 3) {
    const sp = Math.hypot(u.vel?.x || 0, u.vel?.z || 0), S = b._shStk || (b._shStk = { t: -99, at: -99 });
    if (!((b.botSurviveUntil || 0) > b.t) || sp > 0.4) S.t = b.t;   // survive は botDuel の前に botSurviving を下ろすので、続く退きの刻で見る
    if (b.t - S.t > 2) S.at = b.t;
    if (b.t - S.at < 4) return true;
  }
  if (K1224H5 && b.flags.nf?.step === 4 && u.hp >= u.maxHp * 0.7 && shFewNear(b, u, 8, 5)) return true;
  return !shDuelMobbed(b) && b.army.units.some((o) => o.alive && o.graceT != null && b.t - o.graceT < 1.5 && o.team !== u.team && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 12);
};
// 11/6 fixc1721：bot（遊び手の代わり）も金の▼の行き先へ歩き、届く敵とだけ戦う（柵を出て野へ追わない）
// 11/22 10:10 クラウド 設楽原の持ち主（K582・act bot 携帯 0952-2）：破れ目の段で手負いの本人が共通の退き（survive）で柵の外の味方を目指し、
//   大宮前の口 (13,-282) から柵の外を東へ七十m（(72,-278)）まで下がって武田の寄せ手の中を六十秒歩き、破れ目へ百二十秒来なかった（跡に「退・頭外」）。
//   人なら柵の内へ退く。崩れの前（柵の段）は、退き先が一の柵より東なら柵の内の奥の道（三の柵の後ろ）へ口を回って退く。bot の手だけで、遊びの決まりは同じ
shitaragahara.botRetreatWay = (b, back) => {
  const N = b.flags.nf, u = b.player.u;
  if (!N || N.step >= 4 || b.flags.pursuit) return b.world.def.moveWay(b.army, u, back);
  let w;
  if (K1228YZ && N.step === 3 && u.pos.x < SB.x0 + 1 && Math.abs(u.pos.z - SB.gates[1]) < 40) {
    const q = b._shBackYz || (b._shBackYz = { x: 0, z: 0 });
    q.x = Math.min(back.x, SB.x0 - 2 * SB.gap - 6); q.z = Math.max(SB.gates[1] - 15, Math.min(SB.gates[1] + 15, back.z));
    w = b.world.def.moveWay(b.army, u, q);
  } else if (back.x < SB.x0 - 1) w = b.world.def.moveWay(b.army, u, back);
  else {
    const q = b._shBackIn || (b._shBackIn = { x: 0, z: 0 });
    q.x = SB.x0 - 2 * SB.gap - 6; q.z = back.z;
    w = b.world.def.moveWay(b.army, u, q);
  }
  if (K1228OB && u.pos.x > SB.x0 + 1 && (u.pos.x > SB.x0 + 30 || b.army.wallBetween(u.pos, -1, w))) {
    const o = b._shBackOut || (b._shBackOut = { x: 0, z: 0 });
    o.x = SB.x0 + 4; o.z = Math.max(SB.z0, Math.min(SB.z1, u.pos.z));
    if (!b.army.wallBetween(u.pos, -1, o)) return o;
  }
  return w;
};
shitaragahara.botBrain = (b, inp, { goTo, patientStrike }) => {
  const p = b.player, u = p.u, F = b.flags, N = F.nf;
  SH_TRAIL.bbT = b.t;
  if (!u.alive || F.ending || !N) return false;
  // 11/16 クラウドせ K340：段の終わりに「勝負じゃ」と名乗って本人へ来る将（saigo.js lordGrace）へ、人と同じく自分から向かって突く。
  //   以前は柵の内の金の▼で待ち、将が3〜11m で時切れの討死になり討ち取り0で勝っていた
  let duel = null, dd = N.step >= 5 ? 80 : 34;   // 退き口では殿に立った内藤・原が六十m の輪で名乗る（先に向かわないと時切れで遠くの討死）
  // 11/22 クラウド 設楽原の持ち主（K582・act bot 0029-1 169秒の倒れ）：柵の段で柵の外（大宮前の口の外）から名乗った真田の将へ向かい、
  //   本人が口を抜けて柵の外 (16,-282) へ出て真田隊 attack 十六人と騎馬衆九人に囲まれ五秒で命110→33。柵の段（崩れの前）は、柵の外の将へは出て行かない（下知『柵から出るな』と同じ）
  const fenceHold = N.step < 4 && u.pos.x < SB.x0 + 1;
  for (const o of b.army.units) if (o.alive && o.team !== u.team && o.graceT != null && b.t - o.graceT < 1.5 && !o.noTarget && !o.woundOut && !(fenceHold && o.pos.x > SB.x0 + 1)) { const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z); if (d < dd) { dd = d; duel = o; } }
  if (duel && shDuelMobbed(b)) { duel = null; SH_TRAIL.why = '[囲退]'; return false; }
  SH_TRAIL.why = duel ? `[名乗り${duel.name || ''}(${Math.round(duel.pos.x)},${Math.round(duel.pos.z)})]` : '';
  if (duel) {
    // 11/16 iMac n-nagashino：柵の内では火縄銃を持ったまま。銃では突けず、将が一m 先で手負いのまま時切れの討死になっていた→槍へ持ち替える
    if (p.weapon !== 'sword' && p.weapon !== 'spear') inp.e.add('Digit1');
    const reach = p.weapon === 'sword' ? 1.9 : 2.8;
    if (dd > reach * 0.9 || b.army.wallBetween(u.pos, -1, duel.pos, p.weapon === 'spear')) { goTo(p, inp, duel.pos.x, duel.pos.z, reach * 0.8); inp.runHeld = dd > 6 && p.sta > p.maxSta * 0.6; }   // 駆け通すと気力が尽き、将の前で一突きもできなかった（気力3〜15）
    else { p.yaw = Math.atan2(duel.pos.x - u.pos.x, duel.pos.z - u.pos.z); if (!shDuelGuard(p, inp, duel)) patientStrike(p, inp, duel, dd); }
    return true;
  }
  // 11/19 08:30 クラウド持ち主：追い討ちの段（step 4）でも、退く甘利隊の足軽に背を向けてピンへ歩いたまま二十秒「囲退」で削られて倒れた（act bot 0804・551秒）。
  //   殿の前の段も、本人を的にして三m 余りで打ち掛かる者へは振り返って先に突く（退きながら打ち掛かる兵も含める）
  //   08:50：槍足軽は三m 半から突く（act bot 0845 倒れ・傷は距3.2〜3.6）ので、輪は四m 余りに
  // 12/25 14:05 UTC クラウド 設楽原の持ち主（act bot --mobile 1352：柳田前へ歩く段3 の初め 294〜309秒、柵の内へ入った原昌胤隊に背と横から斬られ命110→16で倒れた。
  //   1340 も破れ目の後に山県隊に囲まれて倒れた）：段3 でも、本人を的にして四m 内で打ち掛かる者へは振り返って先に突く（bot の手だけ・?k1225fr=0 で前）
  if (N.step === 4 || K1225FR && N.step === 3) {
    const nr = b.army.nearestEnemy(u, 4.2, (o) => !o.noTarget && !o.woundOut && (o.target === u || o.atk?.target === u || o.swing?.target === u));
    if (nr && !b.army.wallBetween(u.pos, -1, nr.pos)) {
      SH_TRAIL.why += '[振返]'; const dn = Math.hypot(nr.pos.x - u.pos.x, nr.pos.z - u.pos.z);
      p.yaw = Math.atan2(nr.pos.x - u.pos.x, nr.pos.z - u.pos.z);
      return patientStrike(p, inp, nr, dn) === false ? false : true;
    }
  }
  // 12/25 14:20 UTC クラウド 設楽原の持ち主（act bot --mobile 1412-2：破れ目へ行く段2 で本人が大宮前の口から外へ出て、敵の侍を追って東へ x740 まで七百秒流れ、
  //   破れ目に着いたのが971秒・時切れで負け。12/25 07:00 の★★ と同じ）：崩れの前（段1〜3）に本人が一の柵の十m より外へ出たら、口の外の点へ戻る（bot の手だけ・?k1225east=0 で前）
  if (K1225EAST && N.step < 4 && !F.pursuit && u.pos.x > SB.x0 + 10) {
    const gi = shGateI(u.pos.z); SH_TRAIL.why = '[柵へ戻]';
    goTo(p, inp, SH_ROW0[gi] + 3, SB.gates[gi] + SH_OUT, 2); inp.runHeld = p.sta > p.maxSta * 0.5; return true;
  }
  // 11/22 クラウド 設楽原の持ち主（K582・act bot 0237-3 渡河の段の止まり五度目）：崩れの後、本人が一と二の柵の間 (12,16) で七百秒動かず時切れ。
  //   四十秒で二m も動かない時は、八秒だけ斬り合いの頭（五m 内の敵で既定の頭へ渡す）を止め、今の筋を六m 南北へずれてからピンへ戻る（味方の組の詰まりから抜ける）。打ち掛かる敵への振り返りは先（下の［振返］の後に置く）
  // 12/05 クラウド 設楽原の持ち主：act bot --mobile 0333・0337 の二本で、破れ目の段に本人が大宮前の口の内 (13,-275) で百八十秒立ち止まり（敵無・壁）、
  //   破れ目の段が「柵が破れて二分半」の打ち切りまで延びて一戦が878〜900秒に。破れ目へ着く前（step 2）も同じ詰まり抜けを使う
  // 12/25 14:00 UTC クラウド 設楽原の持ち主（act bot --mobile 1339：柳田前・土屋の段（step 3）で本人が蔀の際 (−3,37) に八百五十秒止まり、時切れで負け。
  //   1102 の跡でも同じ所で百五十秒）：段3 も四十秒で六m 動かない時は同じ詰まり抜けを使い、口と蔀の間（居場所3）なら蔀の口の真ん中（SH_POC・口の z＋15）へ出る
  //   （bot の手だけ・?k1225s3=0 で前）
  if (N.step === 4 || N.step === 2 && !F.shBreach?.there || K1225S3 && N.step === 3) {
    const w = b._shStall || (b._shStall = { x: u.pos.x, z: u.pos.z, t: b.t, side: 1, until: -1, n: 0 });
    // 11/22 10:40 クラウド 設楽原の持ち主（渡河の段の止まり六度目・act bot 1003）：本人が (29〜33,33〜37) の四m の箱を六百秒行き来し、二m の物差しでは止まりと見なかった→六m に
    if (Math.hypot(u.pos.x - w.x, u.pos.z - w.z) > 6) { w.x = u.pos.x; w.z = u.pos.z; w.t = b.t; }
    // 12/24 15:45 UTC クラウド 設楽原の持ち主（act bot --mobile 1531：崩れの後、敵の居ない柵の間 (11,17) で▼(13,14) へ向いたまま三十五秒止まり・詰1 で抜けた）：
    //   渡りの段で柵の間（居場所1〜3）に居て八m 内に敵が居なければ、十五秒で詰まりと見る（斬り合いの最中は四十秒のまま・bot の手だけ。?k1224st=0 で前）
    else if (b.t - w.t > (N.step === 2 || K1224ST && N.step === 4 && N.crossWest && (w.zq = shZone(u.pos.x, shGateI(u.pos.z), u.pos.z)) >= 1 && w.zq <= 3 && !b.army.nearestEnemy(u, 8, (o) => !o.fleeing && !o.noTarget) ? 15 : 40) && !(w.until > b.t)) {
      w.side = -w.side; w.until = b.t + 8; w.t = b.t; w.n++;
      const gi = shGateI(u.pos.z), zn = shZone(u.pos.x, gi, u.pos.z);
      w.px = zn === 1 || zn === 2 || zn === 3 ? shLaneX(zn, gi) : u.pos.x; w.pz = u.pos.z + 6 * w.side;
      // 段2（破れ目へ）：0343 で南北六m の行き来では大宮前の口の内から九十秒抜けられなかった→柵の間の筋を破れ目の向き（北）へ十五m 進む
      if (N.step === 2 && F.shBreach) w.pz = u.pos.z + 15 * Math.sign(F.shBreach.IN.z - u.pos.z || 1);
      // 12/25 13:50 UTC クラウド 設楽原の持ち主（act bot --mobile 1307-3：破れ目へ行く道で本人が大宮前の一の柵の口の外 (13,−283)（居場所0）で三百五十秒、
      //   北へ十五m 抜けては口の点へ戻るを十回）：一の柵の外で口の筋（口の z±4・柵の三m 内）に居る時は、北へでなく口を真っ直ぐ西へ抜けて
      //   一と二の柵の間の筋の真ん中（SH_LANE・口の z）へ向かう（bot の手だけ・?k1225kd=0 で前）
      if (K1225S3 && N.step === 3 && (zn === 3 || zn === 4 && Math.abs(u.pos.x - SH_BAF[gi]) < 2.5 && Math.abs(u.pos.z - SB.gates[gi] - 15) < 9)) { w.px = SH_POC[gi]; w.pz = SB.gates[gi] + 15; }
      // 12/25 15:00 UTC クラウド 設楽原の持ち主（act bot --mobile 1402：段3 で本人が蔀の北の端の際 (−3,37) に百五十秒、四度詰まり抜けして倒れた）：
      //   上の点（口と蔀の間・口の z＋15）は蔀の北の端（z＋21）を回る道と逆向き（南）で、八秒後に同じ北の端の際へ戻っていた。北の半分（口の z＋15 より北）で詰まった時は
      //   口と蔀の間の筋を蔀の北の端の外（口の z＋23＝奥）まで抜ける（bot の手だけ・?k1225n21=0 で前）
      if (K1225N21 && N.step === 3 && (zn === 3 || zn === 4) && u.pos.z > SB.gates[gi] + 15 && u.pos.z < SB.gates[gi] + 26 && Math.abs(u.pos.x - SH_BAF[gi]) < 3) { w.px = SH_POC[gi]; w.pz = SB.gates[gi] + 23; }
      if (K1225KD && N.step === 2 && zn === 0 && Math.abs(u.pos.z - (SB.gates[gi] + SH_OUT)) < 4 && u.pos.x < SH_ROW0[gi] + 3) { w.px = SH_LANE[gi]; w.pz = SB.gates[gi] + SH_OUT; }
      // 川の東（浅瀬を渡った後）で詰まった時は、南北へずれず浅瀬の東の岸の筋（z＝岸の印）へ寄る（北の詰まりから出られなかった）
      if (zn !== 1 && zn !== 2 && zn !== 3 && u.pos.x > rengoX(u.pos.z) + 2) { const EB = nfExit(N).bank; w.px = Math.max(u.pos.x, EB.x - 6); w.pz = EB.z; }
      const near = b.army.units.reduce((k, o) => k + (o.alive && o !== u && !o.isStruct && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 2 ? 1 : 0), 0);
      (SH_TRAIL.b || (SH_TRAIL.b = [])).push(`${Math.round(b.t)}s詰${w.n}(${Math.round(u.pos.x)},${Math.round(u.pos.z)})区${zn}近${near}筋${u.shLnOpen ? 1 : u.shLnOpen === false ? 0 : '-'}`);
    }
    if (w.until > b.t) { SH_TRAIL.why = '[詰抜]'; goTo(p, inp, w.px, w.pz, 1, true); return true; }
  }
  if (N.step >= 5) {
    let best = null, bd = Infinity;
    for (const o of [...F.rear.units, ...(F.rearBack || []).flatMap((q) => q.sent ? q.units : [])]) if (o.alive && !o.fleeing && !o.gone && !o.woundOut && !o.rearWound && !o.noTarget && Math.hypot(o.pos.x - NF_REAR.x, o.pos.z - NF_REAR.z) < 40) { const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) - (o.name === '馬場信春' ? 6 : 0); if (d < bd) { bd = d; best = o; } }
    if (!SH_TRAIL.why) SH_TRAIL.why = best ? `[殿${best.name || best.type}(${Math.round(best.pos.x)},${Math.round(best.pos.z)})]` : '[ピン]';
    // 11/19 06:40 クラウド持ち主：殿の段で本人が退き口の殿だけを見て歩き、背から追う甘利隊・名無しに「背退・囲退」で二十秒に百十の傷を受けて倒れた（act bot 0624 三本のうち二本が殿の段で倒れ）。
    //   三m 半の内で打ち掛かる敵は、人と同じく振り返って先に突く
    { const nr = b.army.nearestEnemy(u, 4.2, (o) => !o.fleeing && !o.noTarget && !o.woundOut && o !== best && (o.target === u || o.atk?.target === u || o.swing?.target === u));   // 本人を的にして打ち掛かる者だけ（立ち止まって囲まれない）
      if (nr && (!best || Math.hypot(best.pos.x - u.pos.x, best.pos.z - u.pos.z) > 2.6) && !b.army.wallBetween(u.pos, -1, nr.pos)) {
        SH_TRAIL.why += '[振返]'; const dn = Math.hypot(nr.pos.x - u.pos.x, nr.pos.z - u.pos.z);
        p.yaw = Math.atan2(nr.pos.x - u.pos.x, nr.pos.z - u.pos.z);
        return patientStrike(p, inp, nr, dn) === false ? false : true;
      } }
    if (!best) {
      // 味方が先に殿を討った時も、本人は最後の目標の退き口まで進む。
      const pt = nfPinPoint(b);
      if (pt) { goTo(p, inp, pt.x, pt.z, 2.5); return true; }
      return false;
    }
    const d = Math.hypot(best.pos.x - u.pos.x, best.pos.z - u.pos.z);
    // 11/22 10:50 クラウド 設楽原の持ち主（K582・act bot 携帯 1025 の3本のうち2本が殿の段 620・644秒に馬場隊の足軽に背から囲まれ倒れた）：
    //   本人が組より先に一人で殿の二十m 内へ入っていた。人なら組が追い付くのを待つ。殿の二十二m 手前で、本人の十五m 内に味方四人が揃うか二十秒たつまで待つ（bot の手だけ）
    // 12/23 05:05 UTC クラウド 設楽原の持ち主（act bot --mobile 0450：渡りから馬で十一秒のうちに退き口の殿の六m 内へ一人で入り、
    //   馬場隊の十七人に囲まれて805秒に倒れた）：着いた時に六m 内でも、初めの二十秒は組を待つ（bot の手だけ・?k1223mate=0 で前）
    if (d < 24 && (d > 6 || K1223MATE && (b._shMateT == null || b.t - b._shMateT < 20))) {
      let al = 0; for (const o of b.army.units) if (o.alive && o.team === u.team && o !== u && !o.isStruct && !o.fleeing && Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 15) al++;
      if (b._shMateT == null) b._shMateT = b.t;
      // 10:58：待ちの二十秒の後も、命が六割を切って十五m 内の味方が二人に満たない間は待つ（act bot 1043-1：南へ引かれた馬場を追わず内藤の殿へ一人で掛かり639秒に倒れた）
      if (al < 4 && b.t - b._shMateT < 20 || al < 2 && u.hp < (u.maxHp || 110) * 0.6) {
        SH_TRAIL.why += `[待組${al}]`;
        const k = 22 / Math.max(d, 0.1), q = b._shMateQ || (b._shMateQ = { x: 0, z: 0 });
        q.x = best.pos.x + (u.pos.x - best.pos.x) * k; q.z = best.pos.z + (u.pos.z - best.pos.z) * k;
        goTo(p, inp, q.x, q.z, 1.5); return true;
      }
    }
    if (d > 2.6) { goTo(p, inp, best.pos.x, best.pos.z, 2); return true; }
    if (best.name && shDuelGuard(p, inp, best)) return true;
    return patientStrike(p, inp, best, d) === false ? false : true;
  }
  // 11/18 17:58 クラウド持ち主：逃げる兵（F）も「五m 内の敵」に数えると、既定の頭が崩れた真田の徒歩を大宮前の柵の外へ追い、
  //   破れ目へ来るまで三十〜百三十秒かかった（act bot 4回とも (17〜22,-273〜-279) の柵の外・敵真田F）。柵から出て追わない決まり（generalLines『追うな』）と同じく、逃げる兵は追わずピンへ
  // 11/19 06:50 クラウド持ち主：柳田前の段で内藤の兵が口 (1,22) の五〜六m 先に七十五秒いても、本人は柵の内 (-4,22) のピンで立ったまま討ち取り0（act bot 0637-3「斬り合う相手が少ない」）。
  //   柳田前の段（step 3）は、柵を挟まない八m 内の寄せ手へ人と同じく一歩出て突く
  // 11/19 08:45 クラウド持ち主：八m では内藤の兵が口の九〜十m 先 (14,23) に百秒立ち、本人は (5,22) で討ち取り0のまま（act bot 0833・討ち取り8）→十二m に
  // 12/25 13:15 UTC クラウド 設楽原の持ち主（act bot --mobile 1300：柳田前の段 404〜464秒、本人は内藤昌豊（命456）と二〜三m で斬り合い命48まで削ったが、
  //   内藤が十二m の輪の外へ下がると▼（底の呼び 411秒）へ歩き去り、内藤は後で味方に百三十m 先で討たれた＝段1 の討ち2・★「斬り合う相手が少ない」）：
  //   段3で、柵を挟まず二十五m 内に居る名のある敵の将が命四割を切っていれば、人と同じく追って討ち取る（柵の外の野へは出ない・命六割以上・囲まれていない時だけ・bot の手だけ・?k1225st=0 で前）
  if (N.step === 3 && K1225ST && u.hp >= (u.maxHp || 110) * 0.6 && !shDuelMobbed(b)) {
    const lord = b.army.nearestEnemy(u, 25, (o) => o.type === 'busho' && o.name && !o.fleeing && !o.noTarget && !o.invuln && !o.woundOut && o.hp < (o.maxHp || 190) * 0.4 &&
      o.pos.x < SB.x0 + 1 && !b.army.wallBetween(u.pos, -1, o.pos));
    if (lord) {
      if (p.weapon !== 'sword' && p.weapon !== 'spear') inp.e.add('Digit1');
      const reach = p.weapon === 'sword' ? 1.9 : 2.8, dl = Math.hypot(lord.pos.x - u.pos.x, lord.pos.z - u.pos.z);
      SH_TRAIL.why = `[将討${lord.name}]`;
      if (dl > reach * 0.9) { goTo(p, inp, lord.pos.x, lord.pos.z, reach * 0.8); return true; }
      p.yaw = Math.atan2(lord.pos.x - u.pos.x, lord.pos.z - u.pos.z); return patientStrike(p, inp, lord, dl) === false ? false : true;
    }
  }
  const e = b.army.nearestEnemy(u, N.step === 3 ? 12 : 5, (o) => !o.fleeing && !o.noTarget);
  // 12/23 11:55 UTC クラウド 設楽原の持ち主（act bot --mobile 1136：柳田前の段 374〜524秒、本人は三の柵の内 (-6,38) に百五十秒立ち、
  //   内藤の兵は三の柵の口の際 (1,37) に居て討ち取り0のまま＝1054 の「三の柵の線に貼り付く」の根）：柵を挟まない十二m 内の敵が居ると既定の頭（shitaraBrain）へ渡していたが、
  //   既定の頭は「射撃待ち」の間は三の柵より東（x≧0）の敵を追わず持ち場へ戻すので、口の際の内藤へ寄っては戻るを繰り返していた。
  //   段3は、柵を挟まず一の柵の内（柵の外へは出ない）に居る敵へ、この頭のまま人と同じく寄って突く（bot の手だけ・?k1223ys=0 で前）
  //   1149 で柵の間（居場所2）でも寄せると内藤に追われ南へ五十m 退き囲まれて倒れた → 本人が三の柵の内（居場所3・4）に居て、敵が三の柵の東の際に居る時・命六割以上の時だけ
  if (e && !b.army.wallBetween(u.pos, -1, e.pos)) {
    if (N.step === 3 && e.pos.x < SB.x0 + 1 && e.pos.x > SB.x0 - 2 * SB.gap - 1 && shZone(u.pos.x, shGateI(u.pos.z), u.pos.z) >= 3 && u.hp >= (u.maxHp || 110) * 0.6 && !/[?&]k1223ys=0/.test(globalThis.location?.search || '') && !shDuelMobbed(b)) {
      if (p.weapon !== 'sword' && p.weapon !== 'spear') inp.e.add('Digit1');
      const reach = p.weapon === 'sword' ? 1.9 : 2.8, de = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      SH_TRAIL.why = '[柳突]';
      if (de > reach * 0.9) goTo(p, inp, e.pos.x, e.pos.z, reach * 0.8);
      else { p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z); return patientStrike(p, inp, e, de) === false ? false : true; }
      return true;
    }
    return false;
  }
  // 12/24 23:40 UTC クラウド 設楽原の持ち主（act bot --mobile 2310：破れ目の段 169〜229秒、本人は破れ目の内 (4,-141) に六十秒立ち、
  //   赤備えと山県昌景は倒れた柵の区画の外の際 (22〜40,-147) で味方の槍と斬り合い、本人の討ち0・段1（596秒まで）の討ち0＝★「斬り合う相手が少ない」）：
  //   破れ目の段で本人が着いた後は、倒れた柵の区画（破れ目の南北十七m・一の柵の十m 外まで）に居て柵を挟まない赤備えへ、人と同じく寄って突く
  //   （区画の外・柵の外の野へは出ない・命六割以上・囲まれていない時だけ・bot の手だけ・?k1224br=0 で前）
  if (N.step === 2 && F.shBreach?.there && !F.shBreach.done && F.shBreach.broke && u.hp >= (u.maxHp || 110) * 0.6 && !shDuelMobbed(b) && !/[?&]k1224br=0/.test(globalThis.location?.search || '')) {
    const B = F.shBreach, BZ0 = ST_BREACH.BZ;
    const foe = b.army.nearestEnemy(u, 30, (o) => !o.fleeing && !o.noTarget && !o.woundOut && !o.isStruct && (o.group === B.g || o.group === B.g2) &&
      o.pos.x < SB.x0 + 10 && Math.abs(o.pos.z - BZ0) < 17 && !b.army.wallBetween(u.pos, -1, o.pos));
    if (foe) {
      if (p.weapon !== 'sword' && p.weapon !== 'spear') inp.e.add('Digit1');
      const reach = p.weapon === 'sword' ? 1.9 : 2.8, de = Math.hypot(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
      SH_TRAIL.why = '[破突]';
      if (de > reach * 0.9) goTo(p, inp, foe.pos.x, foe.pos.z, reach * 0.8);
      else { p.yaw = Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z); return patientStrike(p, inp, foe, de) === false ? false : true; }
      return true;
    }
  }
  // 12/23 13:50 UTC クラウド 設楽原の持ち主（act bot --mobile 1339：柳田前 430〜535秒、本人は三の柵の口と蔀の間の北の端 (-2,38) に百五秒立ち、
  //   内藤の兵は三の柵の東の際 (1〜3,36〜42) で四m・柵越し＝[口へ]（一の柵の口へ回る道）が口に詰まった内藤の兵に塞がれ動けず、討2のまま）：
  //   三の柵の内（居場所3・4）に居て、一番近い敵が柵越しに二と三の柵の間の口の筋（口の真ん中から十m 内）に居る時は、三の柵の口の真ん中の内へ寄る
  //   （柵を挟まなくなれば上の[柳突]で突く・柵の外へは出ない・bot の手だけ・?k1223yg=0 で前）
  if (e && N.step === 3 && !/[?&]k1223yg=0/.test(globalThis.location?.search || '') && u.hp >= (u.maxHp || 110) * 0.6 && !shDuelMobbed(b)) {
    const gi = shGateI(u.pos.z), gz = SB.gates[gi] + 15, gx = SH_ROW2[gi] - 1;
    if (shZone(u.pos.x, gi, u.pos.z) >= 3 && shZone(e.pos.x, gi, e.pos.z) === 2 && Math.abs(e.pos.z - gz) < 10 && Math.hypot(u.pos.x - gx, u.pos.z - gz) > 1.2) {
      SH_TRAIL.why = '[柳口]'; goTo(p, inp, gx, gz, 0.8); return true;
    }
  }
  // 12/19 15:50 UTC クラウド 設楽原の持ち主（act bot --mobile 1544：柳田前の段で本人は口の内 (4,20) に立ち、内藤の足軽は一の柵の外 (15〜18,24) で十三m・柵越し＝柳田前の討ち取り0・★「斬り合う相手が少ない」）：
  //   人なら一の柵の口の内まで出て槍を合わせる。段3で十二m 内に柵を挟まない敵が無く、口から二十六m 内に内藤の兵が居る時は、一の柵の口の内（柵の外へは出ない）へ寄る（bot の手だけ・?k1219kuchi=0 で前）
  if (N.step === 3 && !/[?&]k1219kuchi=0/.test(globalThis.location?.search || '') && !shDuelMobbed(b)) {
    const G = { x: SB.x0 - 2, z: SB.gates[1] };
    const foe = b.army.nearestEnemy(u, 30, (o) => !o.fleeing && !o.noTarget && !o.woundOut && !o.isStruct && Math.hypot(o.pos.x - G.x, o.pos.z - G.z) < 26);
    if (foe && Math.hypot(u.pos.x - G.x, u.pos.z - G.z) > 2.5) { SH_TRAIL.why = '[口へ]'; goTo(p, inp, G.x, G.z, 1.5); return true; }
  }
  // 1/02 クラウドさ（me_gate 札の間 1/12＝物見の段で物見は東から来るのに、下の goTo が▼（一の柵の口の内・南）へ毎コマ向きを奪い画面の外だった）：
  //   導入の物見の段（intro の s 2〜4）で物見が四十m 内に居れば（柵越しでも）、歩かずに物見へ向く（人と同じく寄せて来る方を見る・bot の手だけ・?k0102sh=0 で前）
  const iS = F.shIntro;
  if (iS && iS.s >= 2 && iS.s <= 4 && iS.g && !/[?&]k0102sh=0/.test(globalThis.location?.search || '')) {
    const ob = b.army.nearestEnemy(u, 40, (o) => o.group === iS.g && !o.fleeing && !o.noTarget && !o.woundOut);
    if (ob) {
      SH_TRAIL.why = '[物見向]'; p.yaw = Math.atan2(ob.pos.x - u.pos.x, ob.pos.z - u.pos.z);
      // 1/02 クラウドさ（段2 は本人が一人討つまで進まない＝k1225sc・向くだけで撃たず九十秒の行き止まり避けまで待った）：鉄砲を持っていれば持ち替え、込めてあれば放つ
      //   （人と同じく寄せる物見を柵の内から撃つ。狙いは fireShot の吸い付きに任せる・六m 内は台尻の一撃・bot の手だけ・?k0102sh=0 で前）
      if (iS.s === 2 && p.hasGun && !p.mounted) {
        const dOb = Math.hypot(ob.pos.x - u.pos.x, ob.pos.z - u.pos.z);
        if (p.weapon !== 'gun') inp.e.add('Digit3');
        else if (p.gunLoaded && dOb < 40) { SH_TRAIL.why = '[物見撃]'; inp.leftPressed = true; }
      }
      return true;
    }
  }
  const baba = N.step >= 5 && F.rear.units.find((x) => x.name === '馬場信春' && x.alive);
  const pt = baba && Math.hypot(baba.pos.x - u.pos.x, baba.pos.z - u.pos.z) > 3 ? baba.pos : nfPinPoint(b);
  if (pt) { goTo(p, inp, pt.x, pt.z, 2.5); return true; }
  return N.step >= 5 ? false : true;
};
// 総勢は歴史欄だけに置く。個々の討死から全軍の損害へ倍率を掛けない。
// 11/6 fixc1721（九3・十二1）：両軍の今の兵の数を史実の規模で。描く本物の兵一人が討たれるごとに、武田は六十人・織田徳川は四十人分減らす
//   （武田の損害は諸説で一万とも数千とも。終わりに一万五千が七千ほどまで減る目安）。
// K653③（kaito 11/25「攻めて来ないのに毎秒百人ぐらい消える。突撃を見ないうちに敵が一万減、こちらは千」）：前は敵の討死一つを六十人・味方を四十人と見立てて引いていた。
//   両軍とも同じ小さな倍（SH_FORCE_K）で引き、敵は寄せの波ごとに減る（待つ備は狙われず、討たれるのは寄せて来た兵だけ）。下限は敵の三割（勝頼の旗本と退いた兵）
// K548（kaito 11/20「味方の兵が減らない。34,000 も残っているのはおかしい」）：味方の討死一つは四十人分（描かずの流しで味方の本物の討死は
//   十分ほどで百五十〜二百＝六千〜八千減。織田徳川の損害は諸説で六千ほど）。敵の八は K653 のまま
const K516 = !/[?&]k516=0(&|$)/.test(globalThis.location?.search || "");   // おかしい所 515・516（大宮前の段の終わりに真田兄弟を二人とも倒す）
const SH_ALLY_K = 40;
const SH_FORCE_K = 8;   // 描かずの流し（360秒で本物の敵の討死762・味方83）：24では四分で下限に着いた。八で十分ほどの一戦に合わせる
// 12/10 クラウドわ（おかしい所 526 設楽原「敵15,000が12分で800ほどしか減らない。武田の大敗に見えない」）：敵は本物の討死一つを八人で引くだけで、
//   名のある将が討たれ備が崩れても、総崩れの追い討ちに入っても数は動かなかった。将の討死（meisho.js の shFallen＝討死の札と大旗が倒れる時）ごとに
//   その備の七割を、追い討ち（F.pursuit から四分）でさらに総勢の三割五分を引く。下限は今のまま三割（勝頼の旗本と退いた兵）＝終わりに一万ほど減る（?k526=0 で前）
const K526 = !/[?&]k526=0(&|$)/.test(globalThis.location?.search || '');
const SH_BREAK_MEN = { 山県昌景: 1500, 真田信綱: 600, 真田昌輝: 400, 内藤昌豊: 1000, 原昌胤: 800, 土屋昌次: 1000, 馬場信春: 1200 };
function shTakedaBreak(rt) {
  const F = rt?.flags;
  if (!K526 || !F) return 0;
  let n = 0;
  if (F.shFallen) for (const nm of F.shFallen) n += (SH_BREAK_MEN[nm] || 500) * 0.7;
  if (F.pursuit > 0) n += Math.min(1, Math.max(0, (rt.t - F.pursuit) / 240)) * SHITARA_N.b * 0.35;
  return Math.round(n);
}
shitaragahara.force = (rt) => K653_OLD
  ? ({ a: Math.max(0, SHITARA_N.a - (rt?.flags?.ak || 0) * 40), a0: SHITARA_N.a, b: Math.max(4000, SHITARA_N.b - (rt?.flags?.ek || 0) * 60), b0: SHITARA_N.b })
  : ({ a: Math.max(0, SHITARA_N.a - (rt?.flags?.ak || 0) * SH_ALLY_K), a0: SHITARA_N.a, b: Math.max(Math.round(SHITARA_N.b * 0.3), SHITARA_N.b - (rt?.flags?.ek || 0) * SH_FORCE_K - shTakedaBreak(rt)), b0: SHITARA_N.b });
// 持ち場へ着き、仲間と並べてから待ち時間だけを飛ばす。
// 11/6 fixc1721：待ちを飛ばす釦は出さない（夜明けの知らせから九秒で寄せが始まる）
shitaragahara.canSkip = () => '';
// 11/6 fixc0504（二1・三1）：柵の守りの間に将の決まり声「敵は怯んだぞ！押し込め！」で柵の外へ誘わない（信長公記：柵から出ずに撃ち退けた）
let SH_RT = null;   // 今の戦（generalLines は rt を受け取らない）
shitaragahara.generalLines = (name, scene) => {
  if (scene !== 'pushing' && scene !== 'enemyFlee') return undefined;
  if (SH_RT?.flags?.pursuit) return scene === 'pushing' ? ['仲間と並べ！　殿の槍を崩せ！'] : ['離れるな！　仲間と並んで追え！'];
  return scene === 'pushing' ? ['柵から出るな！　引き付けて放て！', '槍は柵の口で揃えよ！'] : ['追うな！　柵の内で進み太鼓を待て！'];
};
// 織田家編では、味方の紋を織田の木瓜に
shitaragahara.sides = { a: { name: '織田・徳川軍', get mon() { return scenarioKey() === 'oda' ? 'oda' : 'tokugawa'; } }, b: { name: '武田軍', mon: 'takeda' } };
// 11/15 K326：軍議の図の隊（docs/fujin/shitaragahara.md と、戦の中の将の陣 ALLIED_POSTS・REAR_POSTS・TAKEDA_POSTS
//   ・CHAUSU・IEYASU・KATSUYORI と同じ所）。以前は印が数個と名が四つで、三万八千対一万五千に見えなかった。兵数は通説の概数。
//   鉄砲の五奉行は柵の際（x≒0〜14 の三重の柵の内）に並べ、陣所（x−55）でなく撃つ所に置く。
shitaragahara.introFujinPer = 1000;   // 千人ごとに駒一つ（intro_map.js）
shitaragahara.introFujin = [
  ...ALLIED_POSTS.filter((p) => p[5] === 'spear').map(([name, x, z]) => ({ team: 0, name, x, z, men: { 佐久間信盛: 3000, 滝川一益: 2500, 榊原康政: 1500, 本多忠勝: 2000 }[name] || 1500 })),
  ...ALLIED_POSTS.filter((p) => p[5] === 'gun').map(([name, , z]) => ({ team: 0, name, x: -4, z, men: 400 })),
  ...REAR_POSTS.map(([name, x, z]) => ({ team: 0, name, x, z, men: { 織田信忠: 4000, 柴田勝家: 3000 }[name] || 2500 })),
  { team: 0, name: '織田信長', x: CHAUSU.x, z: CHAUSU.z, men: 7000 }, { team: 0, name: '池田恒興', x: -430, z: 120, men: 4000 },
  { team: 0, name: '徳川家康', x: IEYASU.x, z: IEYASU.z, men: 3000 }, { team: 0, name: '大久保忠世', x: 40, z: 410, men: 500 },
  { team: 0, name: '松平信康', x: -250, z: 450, men: 1000 },
  ...TAKEDA_POSTS.map(([name, x, z]) => ({ team: 1, name: name.replace('武田逍遥軒信廉', '武田信廉'), x, z, men: { 馬場信春: 1200, 真田信綱: 600, 真田昌輝: 400, 原昌胤: 800, 小山田信茂: 800, 山県昌景: 1500 }[name] || 1000 })),
  { team: 1, name: '穴山信君', x: 260, z: -380, men: 1500 }, { team: 1, name: '小幡信貞', x: 200, z: 230, men: 1000 },
  { team: 1, name: '武田信豊', x: 240, z: 400, men: 1000 }, { team: 1, name: '武田勝頼', x: KATSUYORI.x, z: KATSUYORI.z, men: 2000 },
];
// 史実でこの戦にいた名のある武将（battle.js の placeFamous が、その家の隊に加える。敵は名乗り、討てば手柄）
// 奉行は各持ち場へ初めから置く。別名の同一人物や土屋を他将の隊へ追加しない。
shitaragahara.famous = bushouFamous('shitaragahara', ['大久保忠世', '大久保忠佐']).map((e) => ({
  ...e,
  //   11/30 クラウドわ（K659）：大久保兄弟は徳川の南の柵の将。上役が大久保でない筋（織田の筋・武田編 d11）では、名簿の既定（一番大きな味方の組）で
  //   本人の前の柵の鉄砲衆に入り、旗本の輪（四人ずつ）も本人の横に立って携帯の本物の兵が上限を越えた。上役が大久保の筋（長篠編）だけに出す
  fall: (rt) => !!rt.flags.boss && rt.flags.boss !== '大久保忠世',
}));
// 出典確認：新城市 https://www.city.shinshiro.lg.jp/kanko/meisyo/nagashino-shitaragah.html
shitaragahara.history = '長篠城は寒狭川と宇連川の合流点の崖の上にあり、本丸と野牛曲輪は木の柵と板葺の小屋で守られていた。奥平信昌の約五百が武田一万五千の囲みに耐え、織田・徳川の後詰を待った。天正三年五月二十一日、織田・徳川軍は設楽原で柵と多数の鉄砲を用い、武田軍を破った。武田勢は東の段丘を駆け下り、連吾川とぬかるんだ低地を越えて、柵のある西の段へ登って寄せたとされる。三重の馬防柵と身隠しに加え、川や斜面そのものが守りを助けた。早朝の鉄砲の撃ち合いから槍の勝負へ移り、足軽が柵の外へ誘い出て、敵が寄せれば柵へ引く駆け引きが続いたとされる。騎馬の一斉突撃から始まったとはしない。酒井忠次の別働隊は夜明けに鳶ヶ巣山の砦を攻め、長篠城の囲みを解いた。本作ではその知らせが夜明けの開戦の時に届き、背後を断たれた武田が前へ出る形にする。知らせの届いた時刻は遊びのための補いである。武田の弾は早く尽き、連合軍の厚い兵力と弾薬が勝敗を分けたという見方がある。一番槍を競い、命を惜しまぬ武田勢の気風も、長く戦えた理由とされる。『信長公記』は鉄砲千挺ほどを奉行に預け、柵の外へ出ず、寄せる武田勢を撃ち退けたと記す。山県昌景の赤備え、真田信綱・昌輝らの奮戦と討死は『甲陽軍鑑』にも伝わる。山県・内藤・真田兄弟ら多くの宿将が討死し、午後二時ごろ（未の刻）に武田勢が崩れ、織田・徳川は柵を出て追撃した。馬場信春は出沢・寒狭川方面の退き口で殿を務め、勝頼を逃がして討死したと伝わる。勝頼本人はこの戦で討たれていない。『信長公記』の寄せの順は山県・武田信廉・小幡・武田信豊・馬場であり、本作では南の山県を先手とし、主人公の前へは北の真田、続いて中央の内藤が寄せる形にまとめて描く。各備の順や場所は確定した再現ではない。『信長公記』は家康と滝川一益の陣の前に柵を付けさせたと記す。本作は滝川の備を大宮前の柵の内に置き、その槍組を率いる名の無い侍大将の働きは創作の補いである。明智光秀は長篠に出ておらず、陣に置かない。織田信忠は新御堂山に陣を取った。寄せ手は柵の外で押し合い、虎口でだけ槍を合わせる形にした。柵を破って中へ入られた場面の伝えもあり、本作では口の無い所の柵を土屋昌次の隊が押し倒す場面として描く（場所と人数は遊びの補い）。土屋昌次・原昌胤も柵の前で討死したと伝わる。山県の赤備えの他の武田の兵の具足は黒とし、赤い具足は山県の隊だけにした。新城市の解説は、川や田、柵と多数の鉄砲を組み合わせた守りを紹介している。鉄砲三千挺や三段撃ちは、小瀬甫庵『信長記』以後の書物に伝わる。三段撃ちを裏付ける確かな史料はなく、本作の射撃の交代は、弾込めの間を別の組が補う演出である。三重の柵、細かな備の兵数・居場所・天気・距離・時間と、追撃の道筋・浅瀬・殿の位置は推定と遊びの補いである。北の大宮前から中央の柳田前へは、柵の内を組と歩いて移る。追い討ちは柳田前の虎口から出て連吾川を渡る。馬場の殿の位置は退き口を縮めた遊びの補いである。武将の掛け声は創作である。追撃で渡る浅い川は連吾川で、勝頼が逃れたと伝わる寒狭川そのものではない。南の討死の知らせと備の崩れは戦全体の流れの演出で、目の前の武将を討った手柄とは分ける。総勢は織田・徳川三万八千、武田一万五千とも伝わるが、長篠側の別手を含む数であり、決戦場に全員を置いた意味ではない。';
shitaragahara.history += '\n武田方の甲陽軍鑑は、退いた勝頼が「柵を二重三重に結ぶ相手に掛かったのが自分の見落とし」と語ったと書く。大久保忠教の三河物語は、長篠の手柄話には作り事が多いと戒めている（docs/sources/koyo_gunkan.md・mikawa_monogatari.md）。';   // K323 一次史料の照らし合わせ（docs/sources/）
shitaragahara.date = (rt) => `天正三年五月二十一日　${seasonOf('五月')}・${sky(rt)}`;
shitaragahara.rts = true;   // 侍大将以上は上空の指揮（rtsCanCommand の身分の縛りは rts.js 側）


// 信長公記巻八・地形参照：西の織田と徳川、東の武田十三の備え。
// 各備の兵数・間隔は復元。酒井の鳶ヶ巣山別働は決戦場の備に重ねない。
const alliedIds = ['sakuma', 'takigawa', 'nonomura', 'sassa', 'maeda', 'ban', 'fukutomi', 'sakakibara', 'honda'];
const rearIds = ['nobutada', 'hashiba', 'niwa', 'shibata'];
const takedaIds = ['baba', 'tsuchiya', 'sanada', 'sanada_masateru', 'naito', 'hara', 'shoyoken', 'oyamada', 'yamagata'];
const postRows = (posts, ids, count) => posts.map(([name, x, z, fac, mon, kind], i) =>
  ['shitara_' + ids[i], '持ち場の備え', name, null, { x, z }, fac, mon, null, { draw: true, count, kind }]);
const SHITARA_ODA_JIN = battleJin('柵と土塁に沿う織田の備え', 0, CHAUSU, Math.PI / 2, [
  ['shitara_oda_hq', '本陣・茶臼山', '織田信長', null, CHAUSU, 'eiraku', 'oda', (r) => r.flags.camps?.[1]?.guard],
  ...postRows(ALLIED_POSTS.filter((p) => p[3] === 'oda'), alliedIds, 240),
  ...postRows(REAR_POSTS, rearIds, 240),
], '織田三万の目安。布陣図の並びを使うが、各備の人数は不明。五人の鉄砲奉行を別の大軍として加算しない。');
const SHITARA_TOKUGAWA_JIN = battleJin('弾正山と南の柵の守り', 0, IEYASU, Math.PI / 2, [
  ['shitara_ieyasu', '本陣・弾正山の南', '徳川家康', null, IEYASU, 'onri', 'tokugawa', (r) => r.flags.camps?.[0]?.guard],
  ...postRows(ALLIED_POSTS.slice(7), alliedIds.slice(7), 160),
  ['shitara_okubo', '南の柵の控え', '大久保忠世・大久保忠佐', null, { x: -95, z: 390 }, 'okubo', 'tokugawa', null, { draw: true, count: 100, named: false }],
  ['shitara_ishikawa', '南の丘の控え', '石川数正', null, { x: -145, z: 290 }, 'tokugawa', 'tokugawa', null, { draw: true, count: 100 }],
], '徳川八千の目安。細かな人数と控えの位置は復元。酒井忠次は鳶ヶ巣山の別働へ出ており、南の柵に本人を二重に置かない。');
const SHITARA_TAKEDA_JIN = battleJin('川向こうの十三の備え', 1, KATSUYORI, -Math.PI / 2, [
  ['shitara_katsuyori', '本陣・才の神方面', '武田勝頼', null, KATSUYORI, 'takeda', 'takeda', (r) => r.flags.katsCamp?.guard],
  ...postRows(TAKEDA_POSTS, takedaIds, 120).map((row, i) => { if (i === 0) row[7] = (r) => r.flags.rear; return row; }),
  ['shitara_anayama', '中央の親類衆の控え', '穴山信君', null, { x: 280, z: -60 }, 'takeda', 'takeda', null, { draw: true, count: 80 }],
  ['shitara_nobutoyo', '中央の親類衆の控え', '武田信豊', null, { x: 280, z: 70 }, 'takeda', 'takeda', null, { draw: true, count: 80 }],
  ['shitara_south', '南の国衆の控え', '将の名は不明', null, { x: 230, z: 300 }, 'takeda', 'takeda', null, { draw: true, count: 60, named: false }],
], '武田一万五千から鳶ヶ巣山の三千を除き、決戦場は一万二千の目安。十三か所の記述を採用し、全ての備の将や順が確定したとはしない。');
installBattleJinkei(shitaragahara, [SHITARA_ODA_JIN, SHITARA_TOKUGAWA_JIN, SHITARA_TAKEDA_JIN], { reverse: (rt) => shSide(!!rt.def?.sideFlip) });   // K661：武田編 d11（sideFlip）は側を入れ替える（ここが setup の一番外＝最初に側を決める）

// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（11/01 bushou_17_32）。鳶ヶ巣山の別働（酒井・金森）・長篠城の奥平・野々村正成（野々村三十郎）は重ねない。
// 12/28 K1756 O2（文句表 設楽原「武田信廉に命の棒付きの名札が出る（史実では生きて帰る）」・司令塔の判断＝案①）：『信長公記』巻八の寄せの順の二番 逍遥軒（信廉）は長篠で討たれず
//   天正十年（1582）に死ぬ。勝頼・信豊・穴山信君・小山田信茂も同じ。共通の「史実で生き延びる将」（hist_survive.js）へこの戦だけ渡す＝命の棒が三割五分で手傷を負って退く（討死と出ない）。
//   出所：docs/fujin/shitaragahara.md・docs/specs/k1756_o2_1228.md 六回目。既定で入（kaito 12/29 K1794・?k1756o2=0 で前）
if ((typeof location === 'undefined' || !/[?&]k1756o2=0(&|$)/.test(location.search))) shitaragahara.survives = [...(shitaragahara.survives || []), '武田信廉', '武田逍遥軒信廉', '武田勝頼', '武田信豊', '穴山信君', '小山田信茂'];
shitaragahara.bushou = ['織田信忠', '柴田勝家', '丹羽長秀', '佐久間信盛', '滝川一益', '羽柴秀吉', '本多忠勝', '榊原康政', '甘利信康', '小山田信茂', '穴山信君', '武田信廉', '武田信豊'];
// 倒す数（kaito_play O）：柵へ寄せる今の備（と後から出る騎馬）を退ければ次の備が来る。waveDefeated と同じ物差しで数える
KILLS.shitaragahara = { 0: (rt) => {
  const F = rt.flags, N = F.nf;
  const extra = ST_TAME.group(rt) || ST_BREACH.group(rt) || ST_HARA.group(rt) || (ST_SOKO.active(rt) && rt.flags.shSoko.call && !rt.flags.shSoko.there ? ST_SOKO.group(rt) : null);
  if (extra) return broke([extra], (u) => u.alive && !u.fleeing && !u.woundOut && !u.gone && !u.noTarget, (q) => q.routed);
  const g = N && N.step <= 3 && !ST_INTRO.active(rt) ? F.waveGroups[N.step <= 1 ? 0 : 1] : null;
  return g && g.units ? broke([g, g.cavalry], (u) => u.alive && !u.fleeing && !u.woundOut && !u.rearWound && !u.gone && !u.noTarget, (q) => q.routed) : null;
} };
// 命懸けの戦場（docs/lethal_howto.md）。柵の前の鉄砲と騎馬の突き。開戦の二分は静かに、間を広く（11/9 先取りの列）
shitaragahara.lethal = { max: 5, firstAt: 120, gap: 55 };

// K651（kaito 11/25「今の織田の長篠をコピーしたらできるじゃん。立場を入れ替えるだけでできるやつはそうしよう」）：
//   設楽原の「戦場を建てる所」（地形の見た目・川・草・三重の馬防柵・野の小物・旗・集落）だけをここに分けた。織田の setup は前と同じ所で呼ぶ。
//   ほかの家の同じ戦（武田編 d11）は shitaraField(rt) 一つを呼び、遊ぶ側・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）
export const SHITARA_FIELD = {
  *look(rt) {
    const W = rt.world, F = rt.flags;
    // 11/17 K341 長より（n-look-armor の拡大写真）：右の野の黒い点々は、高い引きで見た遠くの木の茂みが灰黒に潰れた物だった。
    //   遠くの木は一枚の葉の板（world_vegetation.js の遠景の葉・色 b4bea6）に替わり、奥ほど色を抜いて沈める（farTreeLit）ので、晴れた設楽原の野では黒い塊になる。
    //   この戦の遠景の葉の板だけ、空の光を受けた緑へ持ち上げる（材質は戦ごとに作られる＝ほかの戦に響かない。近くの木の葉・幹は変えない）
    { const all = [];
      for (const m of rt.world.treeMeshes || []) { all.push(m); if (m.userData?.farFoliage) all.push(m.userData.farFoliage); }
      for (const m of all) {
        const mt = m.material;
        if (!mt?.color || Array.isArray(mt) || mt.userData.shLift || mt.color.getHex() !== 0xb4bea6) continue;
        mt.userData.shLift = true;
        // 上から見ると葉の板に日が当たらず、色を三倍にしても暗いままだった。空の光の分を葉の絵の形のまま自ら光らせて足す（emissive。形・描く回数は変えない）
        if (mt.emissive) { mt.emissive.setRGB(0.2, 0.26, 0.16); mt.emissiveMap = mt.map; mt.needsUpdate = true; }
      } }
    const openingDetail = SETTINGS.quality === 'high';
    // 持ち場の正面、川向こうの田だけに低い畦を据える。道幅と兵の通り方は保つ。
    if (openingDetail) {
      const vertices = [], indices = [];
      const ridge = (ax, az, bx, bz) => {
        const length = Math.hypot(bx - ax, bz - az), steps = Math.ceil(length / 0.7);
        const nx = -(bz - az) / length, nz = (bx - ax) / length;
        const base = vertices.length / 3;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
          const lift = Math.min(1, i / 2, (steps - i) / 2);
          for (let j = -1; j <= 1; j++) {
            const px = x + nx * j * 0.48, pz = z + nz * j * 0.48;
            vertices.push(px, drawGroundAt(W, px, pz) + 0.025 + (j === 0 ? 0.24 * lift : 0), pz);
          }
          if (i) for (let j = 0; j < 2; j++) {
            const a = base + (i - 1) * 3 + j, b = a + 3;
            indices.push(a, a + 1, b, a + 1, b + 1, b);
          }
        }
      };
      ridge(29, -298, 57, -296);
      ridge(29, -253, 57, -251);
      ridge(42, -298, 43, -283);
      ridge(43, -267, 44, -252);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      geo.setIndex(indices); geo.computeVertexNormals(); geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x697044 }));
      // 12/19 F54（1.11 黒い三角）：畦の日の裏の斜面は照り返しだけで、野を横切る真っ黒に近い帯に写る（武田 d11 の 90 秒）。土の色を少し自ら光らせて底を上げる（?f54aze=1 で入・既定は前の通り）。
      if (typeof location !== 'undefined' && /[?&]f54aze=1/.test(location.search)) mesh.material.emissive.setHex(0x697044).multiplyScalar(0.45);
      mesh.receiveShadow = true; rt.scene.add(mesh);
    }
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・夏草（def.timeslip）
    // 連吾川の川石は朝日で白い丸い塊に見えた（10/28）。濡れて苔の付いた暗い石へ。形と数は変えない。
    yield 1; for (const st of W.def.streams || []) if (st.rockMesh) {
      const m = st.rockMesh.material.clone(); m.color.setHex(0x47443b); m.roughness = 0.95; st.rockMesh.material = m;
    }
    // 支度の途中で増える柵も、毎回同じ一覧から転送前に準備する。
    const beforeScenery = rt.scene.onBeforeRender;
    rt.scene.onBeforeRender = function (renderer, scene, camera, target) {
      beforeScenery.call(this, renderer, scene, camera, target);
      if (W.materialDrawPreparers) for (const prepare of W.materialDrawPreparers) prepare(renderer, scene, camera);
    };
    // 人の姿と体格は矢の更新後にも替わる。描く束へ写す直前に実寸へ戻す。
    // この戦の軍勢だけを包み、共有の形・矢の当たり・寿命は変えない。
    const batchDraw = rt.army.batchDraw;
    rt.army.batchDraw = function (camera) {
      this.syncPinnedArrowScales?.();   // 共有の側で外された時も描くのを止めない
      return batchDraw.call(this, camera);
    };
    // 坂を壁と同じ処理で抜くと、足元に白い遠景が三角形に露出する。
    // 地面は残し、視点の潜り込みは既存の地形判定へ任せる。この戦の材質だけ。
    W.terrain.material.userData.camNearSolid = true;
    // 朝の色を保ち、笠の下と黒い具足へ空からの光を少し足す。この戦だけ。
    const lookOf = W.lookOf.bind(W);
    W.lookOf = (key) => {
      const look = lookOf(key);
      if (key === 'day' || key === 'morning' || key === 'noon') {
        look.sunI *= 1.06; look.hemiI *= 1.35;
      }
      return look;
    };
    // 時刻の仕組みは設営より先に朝と昼の色を控える。その控えにも補いを渡す。
    if (W.dayClock) {
      W.dayClock.morning = W.lookOf('morning');
      W.dayClock.noon = W.lookOf('noon');
      W.dayClock.tick(0);
    }
    F.faceMats = new Map();
    // 視点直前で本人を隠す部材だけ避け、脇と前方の柵は木の実体を保つ。
    // 奥の柵と影は残し、材質の並べ替えや毎コマの複製を増やさない。
    // 材質の複製は開戦時だけ。影・当たり・壊れる区画は元のまま。
    const fadeMats = new Map();
    const nearMaterial = (source) => {
      if (fadeMats.has(source)) return fadeMats.get(source);
      const mat = source.clone(), compile = source.onBeforeCompile, key = source.customProgramCacheKey.bind(source);
      mat.onBeforeRender = source.onBeforeRender;
      mat.transparent = false; mat.depthWrite = true;
      mat.userData.camNearSolid = true; // 専用の透かしに共通の点描を重ねない。
      // 複製は userData を写し直すので、本物に替わる輪の広さ（軽い兵の形を選ぶ物差し）は元の入れ物を指したままにする。
      if (source.userData.armyU) mat.userData.armyU = source.userData.armyU;
      mat.onBeforeCompile = (sh, renderer) => {
        compile(sh, renderer);
        sh.vertexShader = 'varying vec3 vShNear;\nvarying vec2 vShProjection;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vShNear = mvPosition.xyz; vShProjection = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);');
        sh.fragmentShader = 'varying vec3 vShNear;\nvarying vec2 vShProjection;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', `
          vec2 shScreen = abs(vShNear.xy * vShProjection / max(0.01, -vShNear.z));
          float shEdge = smoothstep(0.22, 0.38, max(shScreen.x, shScreen.y));
          float shFront = smoothstep(2.0, 4.0, length(vShNear));
          // 画面端でも視点へ寄り過ぎた丸太を避け、柵の中から前を見渡せるようにする。
          float shFenceCover = min(smoothstep(2.5, 4.5, length(vShNear)), max(shEdge, shFront));
          vec2 shFencePixel = mod(floor(gl_FragCoord.xy), 2.0);
          float shFencePattern = (2.0 * mod(shFencePixel.x + shFencePixel.y, 2.0) + shFencePixel.y + 0.5) / 4.0;
          if (shFenceCover < shFencePattern) discard;
          #include <alphatest_fragment>
        `);
      };
      mat.customProgramCacheKey = () => key() + '_設楽原の柵の透かし';
      fadeMats.set(source, mat);
      return mat;
    };
    const groundMat = W.terrain.material, groundCompile = groundMat.onBeforeCompile;
    const groundKey = groundMat.customProgramCacheKey.bind(groundMat);
    const lowPuddles = false;
    // 12/05 F17（d11 の重さ・地面）：画質「高」のまま、画を変えずに画素ごとの絵の読みを減らす二つの手。?f17g1=0・?f17g2=0 で前に戻る（比べ用）。
    //   三つ目に試した「粗い土の空の映りを回り込みの一回読みで代える」は、箱の量りで ms が動かず見送り（docs/status/f17_d11_omosa.md 五つ目）。
    const f17g = (k) => !new RegExp('[?&]f17' + k + '=0').test(globalThis.location?.search || '');
    const F17G1 = f17g('g1'), F17G2 = f17g('g2');
    groundMat.onBeforeCompile = (sh, renderer) => {
      groundCompile(sh, renderer);
      const grassRe = /vec3 grass = mix\(texture2D\(tGrass, wuv \* ([\d.]+)\)\.rgb, texture2D\(tGrass, ruv \* ([\d.]+) \+ 0\.31\)\.rgb, mixK \* 0\.7\)/;
      const dirtRe = /vec3 dirt = mix\(texture2D\(tDirt, wuv \* ([\d.]+)\)\.rgb, texture2D\(tDirt, ruv \* ([\d.]+) \+ 0\.57\)\.rgb, mixK \* 0\.6\)/;
      if (F17G1 && grassRe.test(sh.fragmentShader) && dirtRe.test(sh.fragmentShader)) {
        // 案一：草と土の「向きと縮尺を変えた二枚目」は繰り返しを隠すための物。霞の奥（110m〜）では細かい絵がならされて一枚目とほぼ同じ色なので、
        //   二枚目を読まず一枚目で代える（90〜110m で滑らかに渡す）。
        sh.fragmentShader = sh.fragmentShader
          .replace(grassRe, (m, a, b) => `float shFar2 = mixK * (1.0 - smoothstep(90.0, 110.0, soilViewDistance));
          vec3 shG1 = texture2D(tGrass, wuv * ${a}).rgb, shG2 = shG1;
          if (shFar2 > 0.0) shG2 = texture2D(tGrass, ruv * ${b} + 0.31).rgb;
          vec3 grass = mix(shG1, shG2, shFar2 * 0.7)`)
          .replace(dirtRe, (m, a, b) => `vec3 shD1 = texture2D(tDirt, wuv * ${a}).rgb, shD2 = shD1;
          if (shFar2 > 0.0) shD2 = texture2D(tDirt, ruv * ${b} + 0.57).rgb;
          vec3 dirt = mix(shD1, shD2, shFar2 * 0.6)`);
      }
      // 共通の泥の窪みを野一面へ並べない。設楽原だけ小さく疎らにし、
      // 実際に踏まれた所へ浅く残す。歩行・川床・他の戦の材質は変えない。
      sh.fragmentShader = sh.fragmentShader
        // 元の泥の絵にも丸い穴がある。追加の窪みだけを弱めても消えないため、
        // 同じ一回の絵の読みで粒を細かくし、土の色を混ぜて明るい縁を抑える。
        .replace('vec3 mud = texture2D(tMud, wuv * 0.26).rgb;',
          'vec3 mud = mix(dirt * vec3(0.46, 0.45, 0.43), texture2D(tMud, wuv * 0.65).rgb, 0.25);')
        .replace('ruv * vec2(1.6, 2.4)', 'ruv * vec2(3.2, 4.8)')
        .replace('mix(0.35, 1.0, trod) * (1.0 - slopeK)',
          'trod * step(0.78, clodSeed) * 0.28 * (1.0 - slopeK)')
        .replace('clodRim * 0.016 - clodHollow * 0.035', 'clodRim * 0.004 - clodHollow * 0.008');
      // 粗い地形の格子で水色を補間すると四角く光る。水の縁は地面の座標から描く。
      // 足を取る田の範囲は保ち、形・材質・毎コマの物を増やさない。
      sh.fragmentShader = `
        float shPuddle(vec2 p) {
          if (p.x <= 28.0 || p.x >= 58.0) return 0.0;
          vec2 cell = floor(p / vec2(11.0, 16.0));
          if (mod(cell.x + cell.y, 2.0) > 0.5) return 0.0;
          // 田一枚ごとに水を張り、縁の畦だけを残す（歩みの遅れる田の範囲と同じ升）。
          vec2 m = mod(p, vec2(11.0, 16.0)), e = min(m, vec2(11.0, 16.0) - m);
          float wob = sin(p.y * 0.9 + cell.x * 2.0) * 0.12 + sin(p.x * 1.3 + cell.y) * 0.1;
          float edge = min(min(e.x, e.y), min(p.x - 28.0, 58.0 - p.x)) + wob;
          return smoothstep(0.8, 1.4, edge) * ${W.field.wet ? '1.0' : '0.0'};
        }
        // 田の升の縁の畦。水の無い升も同じ畦で囲み、田の並びを見せる。
        float shAze(vec2 p) {
          if (p.x <= 27.0 || p.x >= 59.0) return 0.0;
          vec2 m = mod(p, vec2(11.0, 16.0)), e = min(m, vec2(11.0, 16.0) - m);
          float wob = sin(p.y * 0.9 + floor(p.x / 11.0) * 2.0) * 0.12 + sin(p.x * 1.3 + floor(p.y / 16.0)) * 0.1;
          float edge = min(min(e.x, e.y), min(abs(p.x - 28.0), abs(58.0 - p.x))) + wob;
          return 1.0 - smoothstep(0.35, 0.8, edge);
        }
      ` + sh.fragmentShader
        .replace('vec2 wuv = vWP.xz;', 'vec2 wuv = vWP.xz; float shPaddyWater = shPuddle(wuv);')
        // 共通の泥の窪みは各升に明るい輪を作り、湿った平場で型押しに見える。
        // この戦だけ輪の色・凹凸・水溜まり・艶をまとめて外す。小石と実際の歩行跡、
        // 虎口の不規則な泥塊・轍・まばらな蹄跡は残す。
        .replace(/float clodK = [^;]+;/, 'float clodK = 0.0;')
        .replaceAll('smoothstep(0.3, 0.8, vWater)', 'shPaddyWater')
        // 低では地面の水に空を映さず、ほかの画質でも泥の艶に留める。
        .replace('wat * 0.24 + pool * 0.2', 'wat * 0.025 + pool * 0.06')
        // 空の映り込みを外しても、濡れた土の強い鏡面光は残る。
        // 水のある田だけ艶を残し、岸と草地には広い白い光の帯を作らない。
        .replace('roughnessFactor = mix(roughnessFactor, 0.12, pool);',
          'roughnessFactor = max(roughnessFactor, mix(0.86, 0.62, shPaddyWater));')
        .replace('reflectedLight.indirectDiffuse += uSoilSky * sheen * reflectedCloud;',
          lowPuddles ? '' : 'reflectedLight.indirectDiffuse += uSoilSky * sheen * reflectedCloud;')
        .replace('vec3(0.075, 0.08, 0.06) + mud * 0.22 + grass * 0.05',
          // 田の水は濁った暗い泥水に（霧の空を映して灰の板に見えた 10/28）。
          'col * vec3(0.4, 0.4, 0.32) + mud * 0.07')
        .replace('float wat = shPaddyWater;', `float wat = shPaddyWater;
          // 水際だけ湿った泥色につなぎ、青い紙のような輪郭を消す。
          float shMudRim = smoothstep(0.0, 0.3, wat) * (1.0 - wat);
          col = mix(col, mud * vec3(0.8, 0.7, 0.55), shMudRim * 0.65);
          // 田植えから三週ほどの苗の列（天正三年五月二十一日は今の七月上旬）。水を張った田にだけ、
          // 列に並ぶ若い緑の株を地面の絵で描く。遠くは細かい縞がちらつくので、列の平均の緑に溶かす。
          vec2 shNaeP = vec2(wuv.x / 0.33, wuv.y / 0.24 + sin(wuv.x * 0.21) * 0.6);
          vec2 shNaeD = abs(fract(shNaeP) - 0.5);
          float shNae = (1.0 - smoothstep(0.1, 0.28, shNaeD.x)) * (1.0 - smoothstep(0.14, 0.34, shNaeD.y));
          float shNaeAA = 1.0 - smoothstep(0.25, 0.6, max(fwidth(shNaeP.x), fwidth(shNaeP.y)));
          col = mix(col, vec3(0.25, 0.35, 0.11), wat * mix(0.45, shNae * 0.9, shNaeAA));`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        // 地面の絵の上に土の筋と踏み跡を描く。板や毎こまの物は増やさない。
        float shFence = (1.0 - smoothstep(490.0, 505.0, abs(vWP.z)))
          * (1.0 - smoothstep(35.0, 55.0, abs(vWP.x + 12.0)));
        // 土の筋は進路に沿って途切れさせ、均等な横縞にしない。
        float shRuts = smoothstep(0.82, 0.98, sin(vWP.z * 7.0 + sin(vWP.x * 0.41) * 2.0 + macro2 * 9.0))
          * smoothstep(0.1, 0.7, sin(vWP.x * 0.77 + vWP.z * 0.23))
          * (1.0 - smoothstep(8.0, 24.0, length(vWP - cameraPosition)));
        // 足跡は小さく散らし、全ての升目に同じ輪郭を刻まない。
        vec2 shStepCell = floor(vWP.xz / vec2(2.7, 0.85));
        float shStepSeed = fract(sin(dot(shStepCell, vec2(127.1, 311.7))) * 43758.5453);
        vec2 shStep = fract(vWP.xz / vec2(2.7, 0.85)) - 0.5;
        shStep -= vec2(sin(shStepCell.y * 2.1), cos(shStepCell.x * 1.7)) * 0.22;
        float shFoot = (1.0 - smoothstep(0.65, 1.0, length(shStep * vec2(12.0, 3.2))))
          * step(0.65, shStepSeed) * shFence * (1.0 - smoothstep(8.0, 20.0, length(vWP - cameraPosition)));
        float shDitch = (1.0 - smoothstep(0.35, 1.35, abs(vWP.x - 16.6)))
          * (1.0 - smoothstep(490.0, 505.0, abs(vWP.z)));
        float shWater = shDitch * smoothstep(0.35, 0.8, sin(vWP.z * 1.7) * 0.5 + 0.5);
        diffuseColor.rgb = diffuseColor.rgb * (1.0 - shFence * shRuts * 0.16 - shFoot * 0.30);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.18, 0.22, 0.20), shWater * 0.4);
        // 柵の内の野を暗い一枚の土に見せない（10/28）：夏草の青い斑と、乾いて白んだ土の斑を大きく混ぜる。
        // 斑は 10m ほどの細かさも混ぜる。足もとの十数 m が一つの斑に入って一色に見えないように。
        // 12/05 F17 案二：下の夏草の濃淡三つの読みは柵の内（x≤27）でしか使わない（step(vWP.x, 27.0)）。外の画素は読みを飛ばし、粒の読みは効く 90m までに（画は同じ）。
        float shPatchR = 0.5, shTuftN = 0.5, shGrainN = 0.5;
        if (${F17G2 ? 'vWP.x <= 27.0' : 'true'}) {
          shPatchR = texture2D(tMacro, vWP.xz * 0.085 + 0.71).r;
          shTuftN = texture2D(tMacro, vWP.xz * 0.42 + 0.31).r;
          if (${F17G2 ? 'length(vWP - cameraPosition) < 90.0' : 'true'}) shGrainN = texture2D(tMacro, vWP.xz * 1.85 + 0.13).r;
        }
        float shPatchN = shPatchR * 0.6 + macro2 * 0.4;
        float shSummer = smoothstep(0.5, 0.6, shPatchN) * step(vWP.x, 27.0) * (1.0 - shFoot);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.9, 1.45, 0.7) + vec3(0.03, 0.07, 0.01), shSummer * 0.7);
        float shDry = (1.0 - smoothstep(0.38, 0.46, shPatchN)) * step(vWP.x, 27.0) * (1.0 - shSummer);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.4, 1.28, 1.05) + vec3(0.06, 0.05, 0.03), shDry * 0.6);
        // 柵の内の野（持ち場の足もと）は暗い緑の一枚に沈んでいた。朝の日の当たる夏の野の明るさへ持ち上げる。
        float shInner = (1.0 - smoothstep(20.0, 27.0, vWP.x)) * smoothstep(-70.0, -50.0, vWP.x) * (1.0 - smoothstep(490.0, 505.0, abs(vWP.z)));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.3, 1.32, 1.12) + vec3(0.035, 0.035, 0.015), shInner * (0.55 + shPatchN * 0.5));
        // 野の緑が平らな一枚に見えた（10/29 15:10 採点）。二〜三 m の草叢の陰と、五十 cm の葉の粒の明暗を重ね、
        // 刈られぬ夏草の株の凹凸を色で見せる。近くほど強く、遠くは粒がちらつかないよう弱める。
        float shNearG = 1.0 - smoothstep(30.0, 90.0, length(vWP - cameraPosition));
        float shMeadow = step(vWP.x, 27.0) * (1.0 - shFoot);
        diffuseColor.rgb *= mix(1.0, mix(0.66, 1.14, smoothstep(0.28, 0.72, shTuftN)) * mix(0.86, 1.1, shGrainN * shNearG + 0.5 * (1.0 - shNearG)), shMeadow);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 1.05, 0.72), shMeadow * smoothstep(0.62, 0.8, shGrainN) * shNearG * 0.5);
        // 虎口の周囲にだけ踏み荒らしを集め、乾いた一枚の平面から湿った土へつなぐ。
        float shBattle = 0.0;
        ${MOUTHS.map((m) => `shBattle = max(shBattle, 1.0 - smoothstep(9.0, 38.0,
          length((vWP.xz - vec2(16.0, ${(m.z + 4.5).toFixed(1)})) * vec2(0.8, 1.0))));`).join('\n')}
        // 土の斑は既存の不規則な絵から拾う。周期的な正弦波を並べない。
        float shClods = (macro2 - 0.5) * (0.6 + macro * 0.8);
        float shWetSoil = shBattle * smoothstep(-0.6, 0.7, shClods);
        vec2 shHoofCell = floor(vWP.xz / vec2(1.7, 1.15));
        vec2 shHoof = fract(vWP.xz / vec2(1.7, 1.15)) - 0.5;
        shHoof -= vec2(sin(shHoofCell.y * 4.1), sin(shHoofCell.x * 2.7)) * 0.18;
        float shHoofSeed = fract(sin(dot(shHoofCell, vec2(269.5, 183.3))) * 43758.5453);
        float shHoofAngle = shHoofSeed * 6.28318;
        shHoof = mat2(cos(shHoofAngle), -sin(shHoofAngle), sin(shHoofAngle), cos(shHoofAngle)) * shHoof;
        float shHoofR = length(shHoof * vec2(12.0, 9.0));
        float shHoofMark = (1.0 - smoothstep(0.7, 1.0, shHoofR))
          * smoothstep(0.3, 0.55, shHoofR) * step(-0.015, shHoof.y)
          * step(0.72, shHoofSeed) * shBattle
          * (1.0 - smoothstep(8.0, 22.0, length(vWP - cameraPosition)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.155, 0.105), shWetSoil * ${openingDetail ? '0.30' : '0.56'});
        ${openingDetail ? `
        // 柵の影の中も乾いた土・濡れた窪み・草の斑で分ける。絵の読みと形は増やさない。
        // 上の夏の野の shDry と名が重なり、地面の絵が作れず白い一枚に抜けていた（10/30）。
        float shDryF = shFence * smoothstep(0.30, 0.76, macro2) * (1.0 - shWetSoil * 0.7);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.39, 0.33, 0.22), shDryF * 0.36);
        ` : ''}
        diffuseColor.rgb *= 1.0 - shHoofMark * 0.34;
        // 既存の土と草の絵から、踏み倒された葉と泥塊の斑を拾う。
        float shLitter = shFence * (1.0 - shBattle * 0.65)
          * smoothstep(0.38, 0.64, grass.g - grass.r * 0.3)
          * smoothstep(0.3, 0.6, macro2);
        diffuseColor.rgb = mix(diffuseColor.rgb, grass * vec3(0.66, 0.68, 0.43), shLitter * 0.42);
        // 古い畦の草と湿った斑。既存の雑音を使い、平行な波を作らない。
        float shField = smoothstep(-58.0, -35.0, vWP.x) * (1.0 - smoothstep(100.0, 150.0, vWP.x))
          * (1.0 - smoothstep(490.0, 505.0, abs(vWP.z)));
        float shRidge = smoothstep(0.48, 0.64, macro2) * (1.0 - smoothstep(0.64, 0.78, macro2));
        float shDrain = (1.0 - smoothstep(0.3, 0.48, macro2)) * smoothstep(0.4, 0.65, macro);
        // 畦は田の端の短い跡に留める。丘まで続く等間隔の波と強い法線を作らない。
        float shFieldEnd = 1.0 - smoothstep(48.0, 65.0, vWP.x);
        float shRidgeBreak = smoothstep(0.3, 0.65, macro);
        float shEdge = shField * shFieldEnd * shRidgeBreak * (1.0 - shBattle * 0.9)
          * (1.0 - smoothstep(18.0, 40.0, length(vWP - cameraPosition)));
        float shPatch = macro2;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.23, 0.27, 0.115), shRidge * shEdge * (0.3 + shPatch * 0.3));
        diffuseColor.rgb *= 1.0 - shDrain * shEdge * 0.24;
        // 田の畦：草の生えた細い土手。
        float shAzeK = shAze(vWP.xz);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.30, 0.33, 0.15) * (0.85 + macro2 * 0.3), shAzeK * 0.8);
      `).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // 色だけの足跡を浅い窪みにする。画面内の微分で、追加の絵の読みを省く。
        // 遠い川岸まで周期的な法線を足すと、平場が波打つ布のように見える。
        float shHeight = (shClods * shBattle * 0.045 - shHoofMark * 0.025 - shFoot * 0.018
          - shFence * shRuts * 0.012) * (1.0 - smoothstep(8.0, 22.0, length(vWP - cameraPosition)));
        vec3 shDx = dFdx(-vViewPosition), shDy = dFdy(-vViewPosition);
        vec3 shR1 = cross(shDy, normal), shR2 = cross(normal, shDx);
        float shDet = dot(shDx, shR1) * faceDirection;
        normal = normalize(abs(shDet) * normal - sign(shDet)
          * (dFdx(shHeight) * shR1 + dFdy(shHeight) * shR2));
      `).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.53, shWetSoil * 0.65);
        roughnessFactor = mix(roughnessFactor, 0.94, max(shLitter, shHoofMark) * 0.7);
      `).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // 柵の影でも土の形を残す。低では空堀にも青い照り返しを足さない。
        // 柵の内の野は影でも夏の土と草の色を見せ、暗い一枚に沈めない（10/28）。
        reflectedLight.indirectDiffuse += diffuseColor.rgb * (0.10 + 0.22 * (1.0 - smoothstep(14.0, 20.0, vWP.x)))
          ${lowPuddles ? '' : '+ vec3(0.025, 0.028, 0.025) * shWater'};
        // 田の水面：朝の空の薄い灰を映す。低い角度ほど明るく、泥の穴に見せない。
        float shPaddySky = shPuddle(vWP.xz);
        if (shPaddySky > 0.001) {
          float shGraze = 1.0 - clamp(normalize(cameraPosition - vWP).y, 0.0, 1.0);
          float shRipple = 0.85 + 0.15 * sin(vWP.x * 1.9 + vWP.z * 0.7 + sin(vWP.z * 0.5) * 2.0);
          reflectedLight.indirectDiffuse += vec3(0.30, 0.31, 0.29) * shPaddySky * (0.18 + shGraze * shGraze * 0.32) * shRipple;
          // 遠くの田は早苗の列が一株ずつ見えない。列の緑を水の色に混ぜ、灰の板でなく植えた田に見せる（10/28）。
          float shFar = smoothstep(16.0, 40.0, length(vWP - cameraPosition));
          float shRow = 0.65 + 0.35 * smoothstep(0.2, 0.8, abs(fract(vWP.z / 0.8) - 0.5) * 2.0);
          reflectedLight.indirectDiffuse = mix(reflectedLight.indirectDiffuse, vec3(0.07, 0.12, 0.035) * shRow, shPaddySky * shFar * 0.7);
          reflectedLight.directDiffuse = mix(reflectedLight.directDiffuse, reflectedLight.directDiffuse * vec3(0.75, 1.15, 0.55), shPaddySky * shFar * 0.6);
        }
      `);
    };
    groundMat.customProgramCacheKey = () => groundKey() + '_設楽原の踏み荒らし_' + lowPuddles + openingDetail + '_f17g' + (+F17G1) + (+F17G2);
    groundMat.needsUpdate = true;
    // 既存の流れの筋を強め、朝の照り返しが白い帯になるのを抑える。
    for (const st of W.def.streams) {
      const mat = st.mesh.material, compile = mat.onBeforeCompile, key = mat.customProgramCacheKey.bind(mat);
      // 岸だけでなく川の中央も一度調べ、地面との浅い接点を泥へつなぐ。
      // 水面の高さと渡渉用の記録は保つ。一メートル以下の間隔で岸の接点を読む。
      // 設営時だけの分割で、描く回数と毎コマの処理は増やさない。
      const oldGeo = st.mesh.geometry, src = oldGeo.attributes;
      const columns = 9, divisions = 4;
      const sourceRows = src.position.count / 2, rows = (sourceRows - 1) * divisions + 1, count = rows * columns;
      const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
      const flows = new Float32Array(count * 2), edge = new Float32Array(count), depth = new Float32Array(count);
      // 11/18 クラウド（K169）：共通の川の絵は waterBed（水深・岸からの横の位置）で浅瀬の小石と白波を決める。
      // 作り直した網にこれが無く、全面が「深さ0の浅瀬」と読まれて、川が灰の小石の帯に見えていた → 元の値を同じく補う。
      const bedSrc = src.waterBed, beds = bedSrc ? new Float32Array(count * 2) : null;
      const indices = [];
      for (let row = 0; row < rows; row++) for (let col = 0; col < columns; col++) {
        const i = row * columns + col, t = col / (columns - 1);
        const a = Math.floor(row / divisions) * 2, b = a + 1;
        const c = Math.min(a + 2, (sourceRows - 1) * 2), d = c + 1, along = (row % divisions) / divisions;
        for (let k = 0; k < 3; k++) {
          const start = src.position.array[a * 3 + k] * (1 - t) + src.position.array[b * 3 + k] * t;
          const end = src.position.array[c * 3 + k] * (1 - t) + src.position.array[d * 3 + k] * t;
          positions[i * 3 + k] = start + (end - start) * along;
          colors[i * 3 + k] = src.color.array[a * 3 + k] * (1 - t) + src.color.array[b * 3 + k] * t;
        }
        for (let k = 0; k < 2; k++) flows[i * 2 + k] = src.waterFlow.array[a * 2 + k] * (1 - t) + src.waterFlow.array[b * 2 + k] * t;
        if (beds) for (let k = 0; k < 2; k++) {
          yield 1; const s0 = bedSrc.array[a * 2 + k] * (1 - t) + bedSrc.array[b * 2 + k] * t, s1 = bedSrc.array[c * 2 + k] * (1 - t) + bedSrc.array[d * 2 + k] * t;
          yield 1; beds[i * 2 + k] = s0 + (s1 - s0) * along;
        }
        // 元の水深は岸の急な落ち込みで 0 に近く、中ほどまで浅瀬の小石になる。中ほどは決めた川の深さ（st.depth）で深みの色に。
        if (beds) beds[i * 2] = Math.max(beds[i * 2], st.depth * Math.max(0, 1 - Math.abs(1 - t * 2) / 0.8));
        edge[i] = 1 - t * 2;
        const floor = drawGroundAt(W, positions[i * 3], positions[i * 3 + 2]);
        // 長い川面の補間が描く地面へ埋まる所だけ救う。正面の細い流れを途切れさせない。
        // 11/18 クラウド（K169）：川の中ほどの頂点の四割が地面から 6cm 未満で、透けて川床の灰の石の帯に見えた。
        // 正面だけでなく川の全長で、中ほどの描く水面を床から 14cm 上に保つ（渡りの水深の判定は変えない）。
        if (st.pts === RENGO) {
          const centre = Math.max(0, 1 - Math.abs(1 - t * 2) / 0.72);
          const lift = openingDetail && Math.abs(positions[i * 3 + 2] + 275.5) < 55 ? 0.16 : 0.14;
          positions[i * 3 + 1] = Math.max(positions[i * 3 + 1], floor + lift * centre);
        }
        depth[i] = positions[i * 3 + 1] - floor;
        if (row && col < columns - 1) indices.push(i - columns, i, i - columns + 1, i - columns + 1, i, i + 1);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.setAttribute('waterFlow', new THREE.BufferAttribute(flows, 2));
      geo.setAttribute('shStreamEdge', new THREE.BufferAttribute(edge, 1));
      if (beds) geo.setAttribute('waterBed', new THREE.BufferAttribute(beds, 2));
      // 水の上塗り（water_body.js）は waterAcross（横の位置）と waterDepth2（岸の深さ・中ほどの深さ）で浅瀬の泡と川床を決める。
      // 無いと頂点の描く深さ（中ほどでも 0.14m）を読み、帯の全面を浅瀬の灰の泡にした。中ほどは決めた川の深さ（st.depth）。
      if (st.pts === RENGO) {
        const across = new Float32Array(count), d2 = new Float32Array(count * 2);
        for (let i = 0; i < count; i++) {
          const tt = (i % columns) / (columns - 1); across[i] = tt * 2 - 1;
          d2[i * 2] = depth[i]; d2[i * 2 + 1] = Math.max(depth[i], st.depth);
        }
        geo.setAttribute('waterAcross', new THREE.BufferAttribute(across, 1));
        geo.setAttribute('waterDepth2', new THREE.BufferAttribute(d2, 2));
      }
      geo.setAttribute('shStreamDepth', new THREE.BufferAttribute(depth, 1));
      geo.setIndex(indices); geo.computeVertexNormals();
      st.mesh.geometry = geo; oldGeo.dispose();
      // 共通の水面は不透明。岸の薄さを実際に描き、透明な端は深さも書かない。
      // 水の高さ・浅瀬の判定は保ち、この戦の材質だけを変える。
      mat.transparent = true; mat.alphaTest = 0.01; mat.depthWrite = false;
      mat.color.setHex(0x2c362f); mat.roughness = 0.42; mat.envMapIntensity = 0.38;   // 霧の空を映して白い幅広の帯に見えた（10/30）。照りを細く、濁りを濃く   // 灰の道に見えた（10/28）。岸より暗い濁り水に、朝の光の照りを細く   // 柵越しの低い目で、濁った流れが空を映して川筋と分かるように（10/28）
      mat.onBeforeCompile = (sh, renderer) => {
        compile(sh, renderer);
        sh.vertexShader = 'attribute float shStreamEdge; attribute float shStreamDepth; varying float vShStreamEdge; varying float vShStreamDepth;\n' + sh.vertexShader
          .replace('#include <begin_vertex>', '#include <begin_vertex>\n vShStreamEdge = shStreamEdge; vShStreamDepth = shStreamDepth;');
        sh.fragmentShader = 'varying float vShStreamEdge; varying float vShStreamDepth;\n' + sh.fragmentShader
          .replace('#include <color_fragment>', `#include <color_fragment>
            float shBankNoise = texture2D(tMacro, vWPw.xz * 0.21).r;
            float shBank = abs(vShStreamEdge) + (shBankNoise - 0.5) * 0.16;
            float shShallow = 1.0 - smoothstep(0.02, 0.12, vShStreamDepth);   // 11/18：中ほどまで泥色にせず水の色を残す
            float shMud = max(smoothstep(0.4, 0.9, shBank), shShallow);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.25, 0.22, 0.16), shMud * 0.65);
            // 浅瀬と岸ぎわに白い小波の筋（流れに沿って動く）。灰の板でなく流れる川に見せる。
            float shFoamN = texture2D(tMacro, vec2(vWPw.x * 0.9, vWPw.z * 0.18 - uTime * 0.12)).r;
            float shFoam = smoothstep(0.62, 0.8, shFoamN) * smoothstep(0.4, 0.62, shBank) * (1.0 - smoothstep(0.62, 0.85, shBank));
            // 11/18：浅い所一面の泡の斑が、遠目に川床の白い小石の帯に見えた → 泡は岸ぎわの細い筋だけ・薄く
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.64, 0.60), shFoam * 0.3);
            float shRim = (shBankNoise - 0.5) * 0.12;
            diffuseColor.a *= (1.0 - smoothstep(0.58 + shRim, 0.96, shBank))
              * smoothstep(0.0, 0.12, vShStreamDepth);`);
        // 等間隔の明暗を横一杯へ並べず、既存の濃淡で短い流れに崩す。
        sh.fragmentShader = sh.fragmentShader
          .replace('sin(streamAcross * 4.8 + sin(streamAlong * 0.22 - uTime * 0.8) * 0.7)',
            '(texture2D(tMacro, vec2(streamAcross * 0.35, streamAlong * 0.12 - uTime * 0.04)).r - 0.5)')
          .replace('streamNear * 0.065', 'streamNear * 0.10')
          .replace('(0.08 + waterEdge * 0.3)', '(0.025 + waterEdge * 0.09)')
          // 11/18（K169）：幅五メートルに満たない小川では、共通の川の「岸寄りの小石」と白波が帯の半分を覆い、石の帯に見えた。薄くする
          .replace('max(rBank * 0.55, rShallowRun * 0.4)', 'max(rBank * 0.22, rShallowRun * 0.25)')
          .replace('clamp(rFoam, 0.0, 1.0) * 0.6', 'clamp(rFoam, 0.0, 1.0) * 0.25')
          // 細かな波の面の向きが強く、霞んだ空の映りが画素ごとに砕けて灰の小石の斑に見えた。小川の緩い流れに合わせて穏やかに
          .replace('mix(0.8, 0.25, waveFar)', 'mix(0.22, 0.08, waveFar)');
      };
      // 11/18 追い（K169）：柵の上からの目では、映る雲の濃淡と波の向きの映り分けが画素ごとに砕け、灰の斑の帯に見えた。
      // 幅の狭い濁った小川は空を弱く・平らに映し、水の暗さで川筋と分からせる（水の上塗り water_body.js の後に掛ける。共通の水の絵は触らない）
      mat.userData.surfacePatch = (fs) => fs
        .replace('(0.72 + sfCloud * 0.56)', '(0.88 + sfCloud * 0.2)')
        .replace('* 6.0, 0.3, 1.6), 0.35', '* 2.0, 0.6, 1.2), 0.35')
        .replace('sfFres * 0.60 * sfFacet', 'sfFres * 0.42 * sfFacet')
        // 斑の根：瀬の白い泡（水深28cmまで）が、中ほどでも14cmほどのこの小川の全面に千切れて灰の斑になっていた。瀬の泡は水際の数センチだけ
        .replace('float sfRif = 1.0 - smoothstep(0.04, 0.28, sfBD);', 'float sfRif = (1.0 - smoothstep(0.0, 0.05, sfBD)) * 0.5;')
        .replace('float sfFoam = (1.0 - smoothstep(0.04, 0.28, sfBD))', 'float sfFoam = (1.0 - smoothstep(0.0, 0.05, sfBD)) * 0.5');   // 携帯の短い水の絵も同じ
      mat.customProgramCacheKey = () => key() + '_設楽原の流れ'; mat.needsUpdate = true;
      // 九列の岸と水深で仕上げた面。開戦時に共通の二列の川へ戻さない。
      // 岸の石と草も下で配置するので、共通の岸飾りを川中へ重ねない。
      st.mesh.userData.waterSurfaceReady = true;
      // 12/04 F18（重さ）：九列に細かくした千五百m の川面（連吾川 3.2万・もう一筋 2.5万三角）を毎コマ全部送っていた。見える升だけ送る。
      viewCull(st.mesh, 32, W.scene);
      // 共通の川石は艶のある丸石で、朝の空を映して柵の向こうに白い丸い塊として浮いていた。
      // 濡れた暗い石の色にし、照りを消して半ば川床へ沈める。形と数は変えない。
      if (st.rockMesh) {
        const rm = st.rockMesh.material;
        rm.color.setHex(0x6b6455); rm.roughness = 0.95; rm.metalness = 0;   // 11/18：0x3f3a31 は朝でも真っ黒な塊に見えた。濡れた灰茶へ
        // 11/18 14:30 クラウド：照り返しを 0.05 まで消すと陰の面に回る光も消え、柵の上から川面に黒い楕円が六つ浮いた（連絡帳 09:17）。
        // 艶は粗さ 1 で消したまま、空からの回り込みの光は残す。石を少し深く沈め、水面から頭だけ出す。
        rm.roughness = 1;
        if ('envMapIntensity' in rm) rm.envMapIntensity = 0.55;
        st.rockMesh.position.y -= 0.2;
      }
    }
    // 12/04 F17（重さ・d11 の一番大きい元）：一コマの描く時間の七〜八割は地面の絵（画素ごとに絵を六十回余り読む共通の地面）。
    //   地面は材質の番号が若く、不透明の中で先に描かれるので、後から柵・兵・群れ・草に隠れる画素にもその重い計算をしていた。
    //   地面を「描く順 0 の不透明の後・0.5 以上の物の前」に回し、隠れる画素は奥行きの試しで計算ごと捨てる（出来上がる画は同じ）。
    //   中盤 150秒の同じコマ：691・596ms → 515・509ms。?f17gnd=0 で前
    if (!/[?&]f17gnd=0/.test(globalThis.location?.search || '') && W.terrain.renderOrder === 0) W.terrain.renderOrder = 0.4;
    // 少ない草を広い戦場へ均等に撒かず、柵の足元と追い道の脇へ寄せる。
    // 短く曲がる葉と材質を全株で共有し、開戦時だけ並べる。
    const blades = rockTuftShape(true);
    const grassMesh = new THREE.InstancedMesh(blades,
      new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }), 720);
    const grassPose = new THREE.Object3D(), grassColor = new THREE.Color();
    let grassCount = 0;
    for (let i = 0; i < 720; i++) {
      const nearFence = i < 540, k = i % 180, mouth = MOUTHS[Math.floor(i / 180) % 3];
      // 株数は保ち、柵際の乱戦とその脇へ短い草の群落を寄せる。
      let z = mouth.z - 37 + k * 0.43 + Math.sin(i * 1.37) * 1.5;
      const x = nearFence ? -24 + (0.5 + 0.5 * Math.sin(i * 2.399)) * 52
        : 38 + (0.5 + 0.5 * Math.sin(i * 2.399)) * 122;
      // 同じ株数を寄せ道の畦へ移す。泥の中央へ均等に生やさない。
      if (!nearFence) {
        const bend = Math.sin(x * 0.045) * 0.32;
        z = (Math.round((z * 0.17 + bend) / (Math.PI * 2)) * Math.PI * 2 - bend) / 0.17
          + Math.sin(i * 1.71) * 0.8;
      }
      // 水田で大きさゼロにしていた株は束へ送らない。見える株の位置と色は元の番号で保つ。
      if (W.def.paddy(x, z) > 0.3) continue;
      // 柵の口は踏み固めた土のまま。草は進路を塞がない小さな株にする。
      grassPose.position.set(x, drawGroundAt(W, x, z) - 0.025, z);
      const size = 0.6 + (0.5 + 0.5 * Math.sin(i * 1.71)) * 0.8;
      const trampled = SB.gates.some((g) => z - g > -9.5 && z - g < 20.5);
      // 通り道は低く広がる倒れ草、脇は立つ葉。同じ株の形を使い回す。
      const spread = size * (trampled ? 1.65 : 1.25);
      grassPose.scale.set(spread, size * (trampled ? 0.16 : 0.85), spread);
      grassPose.rotation.y = i * 2.399; grassPose.updateMatrix(); grassMesh.setMatrixAt(grassCount, grassPose.matrix);
      const tone = 0.5 + 0.5 * Math.sin(i * 0.81);
      grassColor.setRGB(0.32 + tone * 0.18, 0.40 + tone * 0.13, 0.19 + tone * 0.09);
      if (trampled) grassColor.multiplyScalar(0.86);
      grassMesh.setColorAt(grassCount++, grassColor);
    }
    grassMesh.count = grassCount;
    grassMesh.receiveShadow = true;   // 10/24：草は作らない
    // 株数と並びは保ち、画面に入る草だけ同じ束へ詰める。
    W.viewCull([grassMesh], 0, Infinity, false);
    // 連吾川の岸の葦と、川向こうの田の畦（10/28）。柵の後ろ低い目から、柵越しに川筋と田の並びが分かるように。
    // 形と材質は一つずつ、開戦時に並べるだけ。毎コマの物は増やさない。
    const rengoX = (z) => {
      for (let i = 1; i < RENGO.length; i++) {
        const a = RENGO[i - 1], b = RENGO[i];
        if (z >= a[1] && z <= b[1]) return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]);
      }
      return 22;
    };
    // 夏の葦：細い葉を八枚、少し開いて一株に。人の背を越える丈。
    const reedShape = (segments) => {
      const reedParts = [];
      for (let j = 0; j < 8; j++) {
        const leaf = new THREE.PlaneGeometry(0.07, 1, 1, segments), lp = leaf.attributes.position;
        const lean = 0.10 + (j % 3) * 0.08, a = j * 2.399, r = 0.05 + (j % 4) * 0.06;
        for (let k = 0; k < lp.count; k++) {
          const t = lp.getY(k) + 0.5;
          lp.setXYZ(k, lp.getX(k) * (1 - t * 0.85) + r + lean * t * t, t * (0.78 + (j % 2) * 0.22), 0);
        }
        leaf.rotateY(a); reedParts.push(leaf);
      }
      const geo = mergeGeometries(reedParts);
      for (const part of reedParts) part.dispose();
      geo.computeVertexNormals();
      return geo;
    };
    const reedGeo = reedShape(3);
    const reedSpots = [];
    for (const m of MOUTHS) {
      const ford = m.z + 4.5;
      for (let z = ford - 46; z <= ford + 46; z += 0.85) {
        if (Math.abs(z - ford) < 4) continue;   // 渡り口の浅瀬は空ける
        for (const side of [-1, 1]) {
          const n = Math.sin(z * 0.37 + side * 1.3) + Math.sin(z * 1.13 + side) * 0.6;
          if (n < -0.55) continue;   // 群れの切れ目から水面を見せる
          const x = rengoX(z) + side * (2.7 + (0.5 + 0.5 * Math.sin(z * 2.9 + side)) * 1.6);
          // 柵の側の岸は低く疎らに、向こう岸を高く。柵越しに水面が見える。
          if (side < 0 && n < 0.2) continue;
          reedSpots.push([x, z + Math.sin(z * 5.1) * 0.3, (side < 0 ? 0.9 : 1.5) + (0.5 + 0.5 * Math.sin(z * 0.71 + side * 2)) * (side < 0 ? 0.5 : 0.9)]);
        }
      }
    }
    const reeds = new THREE.InstancedMesh(reedGeo,
      new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), reedSpots.length);
    const reedPose = new THREE.Object3D(), reedColor = new THREE.Color();
    reedSpots.forEach(([x, z, h], i) => {
      reedPose.position.set(x, drawGroundAt(W, x, z) - 0.08, z);
      reedPose.scale.set(1 + h * 0.2, h, 1 + h * 0.2);
      reedPose.rotation.set(Math.sin(i * 1.7) * 0.08, i * 2.399, Math.sin(i * 2.3) * 0.08);
      reedPose.updateMatrix(); reeds.setMatrixAt(i, reedPose.matrix);
      const tone = 0.5 + 0.5 * Math.sin(i * 0.93);
      reedColor.setRGB(0.20 + tone * 0.10, 0.29 + tone * 0.08, 0.11 + tone * 0.04);
      reeds.setColorAt(i, reedColor);
    });
    rt.scene.add(reeds);
    // 三十二メートル先は葉の曲がりの節だけ省く。八枚の葉と株数・色・丈は保つ。
    const farReeds = new THREE.InstancedMesh(reedShape(1), reeds.material, reedSpots.length);
    farReeds.count = 0; farReeds.frustumCulled = false; farReeds.userData.noFreeze = true;
    reeds.userData.foliageDetailNear = 32;
    reeds.userData.farFoliage = farReeds; rt.scene.add(farReeds);
    W.viewCull([reeds], 0, Infinity, false);
    // 田の畦：草をかぶった細い土手。升の縁（11m×16m）に沿い、4m ごとに地面へ合わせて置く。
    const azeSpots = [];
    for (const m of MOUTHS) {
      const z0 = Math.floor((m.z - 40) / 16) * 16, z1 = m.z + 52;
      for (let z = z0; z <= z1; z += 16) for (let x = 28; x < 58; x += 4) azeSpots.push([x + 2, z, 0]);
      for (const x of [28, 33, 44, 55, 58]) for (let z = z0; z < z1; z += 4) azeSpots.push([x, z + 2, 1]);
    }
    // 箱でなく、上の丸い土手（半ば埋めた横倒しの円柱）。角の立った緑の板に見せない。
    // 幅広く低い土の盛り（高さ十五センチほど）にする。細く黒い丸太の格子が原一面に散り、馬防柵の一列が読めなかった（10/29 差の表）。
    const azeGeo = new THREE.CylinderGeometry(0.8, 0.8, 4.15, 9, 1, true);
    azeGeo.rotateZ(Math.PI / 2); azeGeo.scale(1, 0.24, 1); azeGeo.translate(0, -0.05, 0);
    const aze = new THREE.InstancedMesh(azeGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), azeSpots.length);
    azeSpots.forEach(([x, z, along], i) => {
      reedPose.position.set(x, drawGroundAt(W, x, z), z);
      reedPose.rotation.set(0, along ? Math.PI / 2 : 0, 0);
      reedPose.scale.set(1, 0.85 + 0.3 * (0.5 + 0.5 * Math.sin(i * 1.9)), 1);
      reedPose.updateMatrix(); aze.setMatrixAt(i, reedPose.matrix);
      const tone = 0.5 + 0.5 * Math.sin(i * 0.77);
      reedColor.setRGB(0.40 + tone * 0.05, 0.38 + tone * 0.05, 0.25 + tone * 0.03);   // 草の株の下は土の色。周りの田より少し明るい草土で、暗い丸太の筋に見せない
      aze.setColorAt(i, reedColor);
    });
    aze.receiveShadow = true;
    yield;   // K112：ここで一コマ返す（組み立ての固まりを分ける）
    // 11/6 fixc1721（八1）：横倒しの円柱の畦は、遠くから茶色の角ばった板が並ぶように見えた。畦は地面の絵（shAze）と草の株だけで見せる
    // 畦の肩に夏草の株を（葦と同じ形を低く使い回す。描くのは一回だけ）。
    const azeGrass = new THREE.InstancedMesh(reedGeo, reeds.material, azeSpots.length);
    azeSpots.forEach(([x, z, along], i) => {
      const o = Math.sin(i * 2.71) * 1.6, gx = along ? x : x + o, gz = along ? z + o : z;
      const h = 0.38 + 0.3 * (0.5 + 0.5 * Math.sin(i * 1.31));
      reedPose.position.set(gx, drawGroundAt(W, gx, gz) + 0.06, gz);
      reedPose.scale.set(1.5, h, 1.5); reedPose.rotation.set(0, i * 2.399, 0);
      reedPose.updateMatrix(); azeGrass.setMatrixAt(i, reedPose.matrix);
      const tone = 0.5 + 0.5 * Math.sin(i * 1.13);
      reedColor.setRGB(0.26 + tone * 0.12, 0.33 + tone * 0.08, 0.13 + tone * 0.04);
      azeGrass.setColorAt(i, reedColor);
    });
    rt.scene.add(azeGrass);
    W.viewCull([azeGrass], 0, Infinity, false);
    // 植えて間もない早苗の列（旧暦五月二十一日・田植えの後）。灰の水の板でなく、水を張った田に見せる。
    // 一株は細い葉三枚、八株を一列に合わせた形を使い回す。開戦時に並べるだけ。
    const naeParts = [];
    for (let s = 0; s < 8; s++) for (let j = 0; j < 3; j++) {
      const leaf = new THREE.PlaneGeometry(0.06, 1, 1, 1), lp = leaf.attributes.position;
      for (let k = 0; k < lp.count; k++) {
        const t = lp.getY(k) + 0.5;
        lp.setXYZ(k, lp.getX(k) * (1 - t * 0.8) + 0.07 * t * t, t * (0.42 + (j % 2) * 0.1), 0);
      }
      leaf.rotateY(j * 2.094 + s * 0.7);
      leaf.translate(s * 0.62, 0, Math.sin(s * 2.3) * 0.04);
      naeParts.push(leaf);
    }
    const naeGeo = mergeGeometries(naeParts);
    for (const part of naeParts) part.dispose();
    naeGeo.computeVertexNormals();
    const inPaddy = (x, z) => {
      if (x < 28.6 || x > 57.4) return false;
      if ((Math.floor(x / 11) + Math.floor(z / 16)) % 2) return false;
      const ex = Math.min(((x % 11) + 11) % 11, 11 - ((x % 11) + 11) % 11), ez = Math.min(((z % 16) + 16) % 16, 16 - ((z % 16) + 16) % 16);
      return Math.min(ex, ez) > 1.1;
    };
    const naeSpots = [];
    for (const m of MOUTHS) {
      const z0 = Math.floor((m.z - 40) / 16) * 16, z1 = m.z + 52;
      for (let z = z0 + 0.35; z < z1; z += 0.8) for (let x = 28.6; x < 57.4; x += 5.2) {
        if (inPaddy(x, z) && inPaddy(x + 4.4, z)) naeSpots.push([x, z]);
      }
    }
    const nae = new THREE.InstancedMesh(naeGeo,
      new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), naeSpots.length);
    naeSpots.forEach(([x, z], i) => {
      reedPose.position.set(x, drawGroundAt(W, x + 2.2, z) - 0.03, z);
      reedPose.rotation.set(0, Math.sin(i * 1.7) * 0.02, 0);
      reedPose.scale.set(1, 0.9 + 0.25 * (0.5 + 0.5 * Math.sin(i * 0.61)), 1);
      reedPose.updateMatrix(); nae.setMatrixAt(i, reedPose.matrix);
      const tone = 0.5 + 0.5 * Math.sin(i * 0.37 + Math.floor(z / 16));
      reedColor.setRGB(0.26 + tone * 0.08, 0.50 + tone * 0.1, 0.10 + tone * 0.03);
      nae.setColorAt(i, reedColor);
    });
    rt.scene.add(nae);
    W.viewCull([nae], 0, Infinity, false);
    // 連吾川の岸の丸石は、柵の向こうで白い丸い塊に見えていた。岸には置かず、追い道の脇だけに散らす。
    const banks = [];
    // 追い道の脇にも同じ石を散らす。道の中央と田は空ける。
    for (let i = 0; i < 72; i++) {
      const z = 24 - i * 5, x = 100 + (0.5 + 0.5 * Math.sin(i * 2.399)) * 165;
      banks.push([x, z, 0.18 + (0.5 + 0.5 * Math.sin(i * 1.71)) * 0.24]);
    }
    const stones = new THREE.InstancedMesh(rockShape(1, true, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide }), banks.length);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    const stoneMatrix = new THREE.Matrix4();
    banks.forEach(([x, z, r], i) => {
      stoneMatrix.makeScale(r * 1.3, r * 0.6, r);
      stoneMatrix.setPosition(x, W.heightAt(x, z) + r * 0.2, z); stones.setMatrixAt(i, stoneMatrix);
    });
    groundRocks(W, stones); rt.scene.add(stones);
    // 三十二メートル先の小石は割れ目だけ省き、本数・位置・色を保つ。
    // 既存の草木の距離切替で詰め、近づけば元の形と影へ戻す。
    const farStones = new THREE.InstancedMesh(rockShape(1, true, 0), stones.material, banks.length);
    farStones.count = 0; farStones.receiveShadow = true; farStones.frustumCulled = false;
    farStones.userData.noFreeze = true;
    stones.userData.foliageDetailNear = 32;
    stones.userData.farFoliage = farStones; rt.scene.add(farStones);
    // 川岸から追い道までの石を、画面の外も全て描いていた。
    W.viewCull([stones], 0, Infinity, false);
    return nearMaterial;
  },
  *fence(rt, nearMaterial) {
    const W = rt.world, F = rt.flags;
    F.fence = [];
    const fenceStart = rt.scene.children.length;
    // 携帯で描く地面は歩行用より粗い。丸太と土の根元を実際の面へ据える。
    // 柵を作る間だけ高さの読み口を替え、道・当たり・地面の頂点数は保つ。
    const fenceWorld = Object.create(W);
    fenceWorld.heightAt = (x, z) => drawGroundAt(W, x, z);
    F.fenceGround = fenceWorld;
    const fenceRt = { world: fenceWorld, army: rt.army, scene: rt.scene };
    // 10/31 iPhone の記憶：口から百メートル先の間の柵は、杭ごと・横木ごとの縄の巻き（一区画で二千六百頂点）を省く。
    //   斬り合う三つの口の前（前後九十六メートル）は交差の杭と縄を保つ。
    const plainWorld = Object.create(fenceWorld);
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    plainWorld.def = { ...W.def, bobosakuCrossed: false };
    const plainRt = { ...fenceRt, world: plainWorld };
    let edge = SB.z0;
    for (const mouth of MOUTHS) {
      const z0 = mouth.z - 96, z1 = mouth.z + 96;
      // 交戦口は六メートル、間の柵は三十メートル単位でまとめ、壊せる区画の増え方を抑える。
      yield 1; if (edge < z0) yield* kMap(buildBobosaku(plainRt, { x0: SB.x0, z0: edge, z1: z0, gap: SB.gap, segLen: 30, facing: 1, sealSeams: true }), (f) => F.fence.push(f));
      yield 1; F.fence.push(...(yield* buildBobosakuK(fenceRt, { x0: SB.x0, z0, z1, gap: SB.gap, gates: [mouth.z], gateOff: SH_GATE_OFF, sealSeams: true,
        // 一の柵の z〜z+6 の区画は尻まで結ぶ（二・三の柵の口が重なる z+5.1〜z+6 を、区画の継ぎ目の〇・九m で素通しにしない）
        closeEnd: (r, a) => r === 0 && a === mouth.z, facing: 1 })));
      // 11/20 iMac：三の柵の口の奥の蔀（しとみ）の柵。一区画（z+10.5〜z+18.6）。列の札は三の柵と同じ（逆茂木は置かない）
      yield 1; { const mi = MOUTHS.indexOf(mouth);
        for (const f of buildBobosaku(fenceRt, { x0: SH_BAF[mi] - bobosakuBend(mouth.z + 15, 0), z0: mouth.z + 10.5, z1: mouth.z + 19.5, rows: 1, gap: SB.gap, segLen: 9, facing: 1, noStakes: true, sealSeams: true })) { f.row = 2; f.shBaffle = true; F.fence.push(f); } }
      // K693（kaito 11/26「柵に穴がある。直さないといけない」・写真 nagashino_saku_ana）：大宮前の一の柵の口（z−6〜z の六m）が、真田の寄せの前から
      //   ずっと空いて柵の線の穴に見え、本人と組がそこから柵の外の川岸へ出られた。口に一区画の木戸（同じ馬防柵の作り）を結んで線を切れ目なく繋ぎ、
      //   真田が口に取り付いて押し入る時（pushIn1）に押し破らせる。追い討ちの段（step 4）の前には必ず開く（shKidoOpen）
      if (mouth === MOUTHS[0]) {
        F.shKido = [];
        for (const f of buildBobosaku(fenceRt, { x0: SB.x0, z0: mouth.z + SH_GATE_OFF[0], z1: mouth.z + SH_GATE_OFF[0] + 6, rows: 1, gap: SB.gap, segLen: 6, facing: 1, sealSeams: true })) { f.row = 0; f.shKido = true; F.fence.push(f); F.shKido.push(f); }
      }
      edge = z1;
    }
    yield;   // K626：重い段をさらに割る（描く支度はここで一コマ返す）
    yield 1; if (edge < SB.z1) F.fence.push(...buildBobosaku(plainRt, { x0: SB.x0, z0: edge, z1: SB.z1, gap: SB.gap, segLen: 30, facing: 1, sealSeams: true }));
    // 10/31 iPhone の記憶：馬防柵は口ごとに一つの束（三十八万頂点）。一区画が倒れる 0.8 秒のあいだ毎コマ傾けると、
    //   そのたびに束を丸ごと書き直して送り直していた（三十秒で数百 MB の屑）。倒れる間の傾きは 0.3 ずつ・倒れ切りだけ書く。
    yield 1; const fenceSet = new Set(F.fence), army = rt.army, tilt = army.structTilt;
    army.structTilt = function (st, ang) {
      if (fenceSet.has(st) && ang < 1.349 && Math.abs(ang - (st._tiltW ?? -9)) < 0.3 && this.falling?.some((q) => q.s === st)) return true;
      if (fenceSet.has(st)) st._tiltW = ang;
      return tilt.call(this, st, ang);
    };
    for (let i = fenceStart; i < rt.scene.children.length; i++) rt.scene.children[i].traverse((m) => {
      if (m.isMesh && m.material) {
        m.material = nearMaterial(m.material);
        // 結合した柵は大きな球で囲まれる。視点が球の内でも束ごと消さず、近い面だけ透かす。
        m.userData.camSurfaceFade = true;
      }
    });
    if (SH.flip) for (const f of F.fence) f.team = SH.oda;   // K661：柵は織田・徳川の物（d11 では織田・徳川が team 1）
    tagZones(F.fence, ZONES);
    shFenceFoot(rt, F.fence, F.fenceGround);
    // 三列の虎口が重なる所を道筋に使う。遊び手の頭に古い座標を残さない。
    //   outOffset・lane・row0：一の柵の口（z−3）と、一と二の柵の間の筋・一の柵の東西位置（bot の道筋 playbot.js shitaraPost）
    F.fenceRoute = { gates: SB.gates, offset: 4.5, rearX: SB.x0 - 2 * SB.gap - 6, frontX: SB.x0 + 6, outOffset: SH_OUT, lane: SH_LANE, row0: SH_ROW0,
      cross: SH_CROSS, rows: [SH_ROW0, SH_ROW1, SH_ROW2], baf: SH_BAF, lanes: [null, SH_LANE, SH_LANE2, SH_POC] };
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完。表には出さない）
    F.hist = { fence: 'HIST_A', tripleFence: 'HIST_B', rengoRiver: 'HIST_A', honjinOda: 'HIST_B', honjinTokugawa: 'HIST_B', takedaWaves: 'GAME_C', fenceTrap: 'GAME_C', dorui: 'HIST_B', orderDelay: 'GAME_C', footFirst: 'GAME_C' };
  },
  scenery: kStep(function* (rt) {
    const W = rt.world, oda = (scenarioKey() === 'oda' || SH.flip || rt.def?.odaPost) && !rt.G.lord, odaZ = 190, KT = nagashinojo.kit;
    shFieldWorks(rt);
    shSummerGrass(rt);
    for (const [x, z, k, h] of [[IEYASU.x - 10, IEYASU.z + 10, 'onri', 6.5], [CHAUSU.x + 10, CHAUSU.z + 10, 'eiraku', 6.5]]) rt.scene.add(nobori(W, x, z, k, h));
    // 柵の内の旗（織田が北寄り、徳川が南）
    // 11/5 BP：柵の間に旗がずらり。二の柵と三の柵の間は二十二メートルごと、一の柵と二の柵の間にも口を避けて互い違いに。
    for (let z = SB.z0 + 34; z <= SB.z1 - 12; z += 44) {
      yield 1; if (SB.gates.some((g) => Math.abs(z + 5 - (g + 4.5)) < 16)) continue;
      const post = ALLIED_POSTS.find((p) => Math.abs(p[2] - z - 5) <= 23);
      rt.scene.add(nobori(W, SB.x0 - 2.6, z + 5, post ? post[4] : z < odaZ ? 'oda' : 'tokugawa', 4.6));
    }
    for (let z = SB.z0 + 12; z <= SB.z1 - 12; z += 22) {
      yield 1; let mon = z < odaZ ? (oda && z % 44 === 0 ? 'maeda' : 'oda') : (z % 44 === 0 ? 'okubo' : 'tokugawa');
      if (true) {
        // 余りの一致で選ぶと固有の紋が一度も出ない。既存の備えの持ち場で選ぶ。
        yield 1; const post = ALLIED_POSTS.find((p) => Math.abs(p[2] - z - 5) <= 23);
        mon = post ? post[4] : z < odaZ ? 'oda' : 'tokugawa';
      }
      rt.scene.add(nobori(W, SB.x0 - SB.gap - 3, z + 5, mon, 5));
    }
    rt.scene.add(tawara(W, -30, 30, 0.3, 6), tawara(W, -34, -20, -0.4, 5));
    // 南の口の持ち場（二重の柵の間）の脇に、兵が担いで来た予備の柵木の山と俵（信長公記：柵の木を各自に持たせた）。
    // 25秒の画面の右手前に入る所。口（z -280）から十歩以上離し、当たりは足さない（10/28 採点：柵の内が草の野だけ）。
    rt.scene.add(lumber(W, 9.6, -266, 0.12), lumber(W, 10.8, -262.6, -0.18), tawara(W, 12.2, -268.6, 0.6, 4, { solid: false }));
    // 柵際と避難路を空けた南北の集落。戸数を保ち、各家の戸口から入れる。
    // 室内は推定。長篠城と鳶ヶ巣山の砦は東の遠景に置く（11/15 K329・shitaragahara/nagashino_far.js。当たりは無い）。
    yield 1; try { rt.flags.nagaFar = nagashinoFar(rt); } catch (e) { console.warn(e); }
    try { nagashinoNear(rt); } catch (e) { console.warn(e); }   // 11/17 K356⑤：行けば在る長篠城と武田の包囲（shitaragahara/nagashino_far.js）
    for (const [i, v] of PEOPLE_VILLAGES.entries()) KT.farVillage(rt, v.x, v.z,
      { rot: i ? 0 : Math.PI, n: i ? 5 : 6, fields: 0, seed: 21 + i,
        interiorHomes: { name: i ? '南の集落の民家' : '北の集落の民家', kind: 'minka', profile: 'shitaragahara' } });
    // 村外れの小堂は外陣・内陣・須弥壇を備える推定の姿。避難先を攻撃の的にしない。
    yield 1; const villageHall = yield* gotenK(rt, PEOPLE_TEMPLE.x, PEOPLE_TEMPLE.z,
      { w: 8, d: 6, name: '村外れの寺の堂', kind: 'hondo', profile: 'shitaragahara',
        naka: true, noTarget: true, templePaper: true, interiorH: 2.35, doorX: 0, oku: 0,
        doorFire: false, // 避難先の小堂に本陣用の篝を並べず、内陣の灯明を使う。
        // 御殿の大将用の場所を空けて須弥壇を消さない。明かり障子は外壁の正面二間に合わせる。
        // 隅柱の内面と窓枠の間を空ける。外観の窓も一間の左右を四十二センチずつ残す。
        wins: () => [-8 / 3, 8 / 3].map(t => ({ face: 'z', s: 1, t,
          w: 8 / 3 - (SETTINGS.quality === 'high' ? .84 : .24),
          y0: 1.375 - .55, y1: 2.525 - .55, shoji: true, sliding: SETTINGS.quality === 'high' }))
          // 来迎壁と本尊の背後は壁を残し、左右の柱間から内陣へ採光する推定の姿。
          // 外の格子の内側に引違いの明かり障子を納め、裏窓も閉じられるようにする。
          // 格子は外観を共用し、紙戸と溝だけを既存の室内の仕組みで組む。
          .concat(SETTINGS.quality === 'high' ? [-8 / 3, 8 / 3].map(t => ({ face: 'z', s: -1, t,
            w: (8 / 3 - .24) * .7, y0: 1.5 - .55, y1: 2.3 - .55,
            exteriorLattice: true, shoji: true, sliding: true })) : []) });
    villageHall.naka.templePaper = true;
  }),
};
export function* shitaraField(rt) {
  const nearMaterial = yield* SHITARA_FIELD.look(rt);
  yield* SHITARA_FIELD.fence(rt, nearMaterial);
  SHITARA_FIELD.scenery(rt);
}
// 戦場の目印（柵の東西・虎口の z・退き口・勝頼の本陣）。他家の戦が行き先を置く物差し
export const SHITARA_AT = { fenceX: SB.x0, gap: SB.gap, gates: SB.gates, rear: NF_REAR, katsuyori: KATSUYORI, rengoX };
export { postRoad as shPostRoad };   // RS0102-30b：武田の側（b_d11）が、柵の内の槍衆を同じ虎口回りの道で出すのに使う（中身は変えない）
// 戦場の地形と見た目の決まり（高さ・川・田・道・柵の道筋）。他家の戦は ...SHITARA_WORLD で同じ地面を使う
export const SHITARA_WORLD = shitaragahara.world;
export { shitaragahara };
// 12/25 01:40 UTC クラウド 設楽原の持ち主（act bot --mobile 0122：締めの逆寄せ『侍大将を討て』の波が、本人の九十五m 先の見えない所（k830WaveSpot）に組まれた後、
//   共通の隠し（spawn_hide.js の陣から歩かせる）で武田の陣（本人から五百八十m）へ移され、四の波は 775→885秒の百十秒を歩き通して着く前に締まった・
//   一〜三の波は一人しか立たず四秒で尽きた）：有岡・信貴山と同じく、出所は戦が選ぶ（本人の四十〜九十五m・画面の外・柵や塀を挟まない歩ける所）＝k780PlacePop で
//   その場に組み、三秒ごとに本人の辺りへ駆けて寄せる（着くまで）。数・強さ・刻は同じ。?k1225wp=0 で前
const K1225WP = !/[?&]k1225wp=0(&|$)/.test(globalThis.location?.search || '');
if (K1225WP) {
  shitaragahara.k780WavePlace = (rt) => {
    let q = null;
    try { q = k830WaveSpot(rt, true); } catch (e) { q = null; }
    if (q && rt._k780j) (rt._k780j.log || (rt._k780j.log = [])).push(`${rt.t | 0}:設(${q.x | 0},${q.z | 0})`);
    return q;
  };
  shitaragahara.k780PlacePop = true;
  shitaragahara.k780WaveTick = (rt, W, dt) => {
    const g = W?.g, P = rt.player?.u?.pos;
    if (!g || g.routed || !P || W.arr != null) return;
    if ((W.shWpT = (W.shWpT ?? 0) - (dt || 0)) > 0) return;
    W.shWpT = 3;
    const c = g.count && g.center ? g.center() : null;
    if (c && Math.hypot(c.x - P.x, c.z - P.z) > 70) k712March(rt, g, { x: P.x, z: P.z });
  };
}
// 11/13 K119 クラウドさ：待つ備・前を埋める新手（depth_reserve.js）の置き場。武田の新手は柵の外（連吾川の側）だけ、味方の新手は柵の内だけ。
//   柵の内の道に武田の新手が三秒ごとに湧き、本人が大宮前で斬り合い続けて柳田前の段が 228→912秒・583→1260秒 終わらなかった（act bot 四回）
//   崩れた後（段4 渡河・段5 退き口）は武田の新手を出さない（退く武田に新しい備が湧き、渡河の段が 432→1024秒）。味方は追い討ちで柵の外にも出る
// 11/14 クラウドし（K281 の厚み）：本物の兵が柵の守り（keepReal）だけで約三百になり、上限（realCap）に掛かって待つ備が一組も出ず、
//   しかも敵はいつも柵の向こうなので野戦の置き方（柵越しに置かない）では置けなかった。thickness 90秒＝30〜60m の敵1・200秒＝0。
//   武田の待つ備を柵の外（連吾川の向こう岸・本人から46m）に置く：柵越しに置いてよい・上限は待つ備の分だけ足す・任務の止まりでも奥へ下げない。
//   柵の段の間は駆けさせない（立って柵の鉄砲に撃たれる二線。柵の内へ回り込んで段を長引かせない＝上の 4081 行の訳）
shitaragahara.reserveWallOk = true;
shitaragahara.reserveNoStall = true;
shitaragahara.reserveCap = isTouch ? (MEM_BUDGET.real ?? 250) - 12 : 290 + FAR_REAL_N;   // 11/30 22:50 クラウドさ（落ちる6戦）：携帯は新手を上限の十二手前で止める（250 まで新手で埋めると、後から筋書きの波が出て 30〜70秒 254〜259 に越えた）   // 11/30 stall_kick 係 Mac（K659）：携帯は 280＋控え 40＝320 のままで、共通の新手が上限 250 を越えて足され 53秒に 301（新手 22）。携帯は realCap と同じ 250 に
//   // K292 クラウドせ：控えの備の分   // 11/15 iMac三十四（K210）：312・330→上限（realCap）と同じに。待つ備が上限を越えて足されていた
shitaragahara.reserveRelease = () => false;
// 破れ目の段（山県）から先は新しく作らず、並んだ組も90m の奥へ下げる（柵の鉄砲が手前の待つ備を撃ち、内藤隊が崩れず段3 が 220→330秒に延びた。act bot 11/14）
shitaragahara.reserveYield = (rt) => (rt.flags.nf?.step ?? 0) >= 3 || !!rt.flags.shBreach || rt.flags.waveGroups?.[1]?.nfAt != null;   // 破れ目の段・内藤隊の寄せの間も（鉄砲を寄せ手へ向けさせる）
shitaragahara.reserveYieldBack = true;
// K732②（11/28 クラウド設楽原）：柵の内の表の備（docs/fujin の「柵の内 一の列・二の列」）は、追い討ちまで持ち場（柵の後ろ）を出ない。
//   前は ①武将に付けた塊が、shGuard で本人の横へ呼ばれた武将（丹羽・羽柴）に付いて柵の際へ出て攻めに替わり（fujin_place の K466）、
//   ②本人が備から五十m 前（一の柵の際）に立つと共通の起こし（fujin_wake）が「追い討ち」と取り違えて味方の備を起こした＝丹羽の先手 一〜三が 166〜242秒に柵の間へ出た
function shFenceRowHold(rt, g) { return /^柵の内/.test(g?._fjR?.row || '') && rt.phase !== 'pursuit' && !rt.flags.pursuit; }
shitaragahara.fujinFollowHold = shFenceRowHold;
shitaragahara.fujinWakeHold = shFenceRowHold;
// 11/16 クラウドし（K338）：崩れた後の味方の新手は柵の外（本人の側）だけ。柵の内に置くと、退く武田へ寄せて柵に当たり一点に重なった（act bot 839秒 (9,-94) 6人）
shitaragahara.reserveOk = (rt, p, foe) => (rt.flags.nf?.step ?? 0) >= 4 ? !foe && p.x > SB.x0 + 6 : foe ? p.x > SB.x0 + 6 : p.x < SB.x0 - 2;
// 柳田前の段（段3）の終わりの条件を bot の跡に残す（K119：段3が終わらない訳を見る）
shitaragahara.botDbg = (b) => { const N = b.flags.nf; if (!N) return ''; const S = b.flags.shSoko, g = b.flags.waveGroups?.[1]; const pp = nfPinPoint(b); const v = `q${pp ? pp.x.toFixed(0) + ',' + pp.z.toFixed(0) : '-'}c${N.defendedCenter ? 1 : 0}s${S ? (S.call ? 'C' : '') + (S.done ? 'D' : '') + (S.there ? 'T' : '') + (S.fight || 0).toFixed(0) : '-'}g${g ? (g.nfAt != null ? 'A' : '') + (g.nfArrive != null ? 'R' : '') + nfReady(g) + '/' + (g.nfN0 ?? '') + '@' + g.center().x.toFixed(0) + ',' + g.center().z.toFixed(0) : '-'}}h${b.flags.shHara ? (b.flags.shHara.arrive != null ? 'R' : '') + (b.flags.shHara.there ? 'T' : '') + b.flags.shHara.g.center().x.toFixed(0) + ',' + b.flags.shHara.g.center().z.toFixed(0) : '-'}p${b.player.u.pos.x.toFixed(0)},${b.player.u.pos.z.toFixed(0)}e${(() => { const e = b.army.nearestEnemy(b.player.u, 12); return e ? (e.group?.name || e.type) + Math.hypot(e.pos.x - b.player.u.pos.x, e.pos.z - b.player.u.pos.z).toFixed(0) + (e.group?.reserve || e.group?.fromReserve || e.group?.fill ? 'F' : '') : '-'; })()}`; if (!(b._nf3T > b.t)) { b._nf3T = b.t + 30; (b._nf3 || (b._nf3 = [])).push(Math.round(b.t) + 'n' + N.step + v); } return b._nf3.join('/'); };
shitaragahara.botStat = (b) => `K743 柵の前の本人へ武田の鉄砲（竹束の脇）${b?.flags?.k743 ? b.flags.k743.shots + '発・当たり' + b.flags.k743.hits : '0発'}・本人への矢弾の当たり${b?.army?.missile?.stats?.pHit ?? '—'}・段の刻 ${Object.entries(SH_TL).map(([k, v]) => k + v).join(' ')}・空堀に入った武田の徒歩${KB_STAT.in}・落ちて転んだ${KB_STAT.fall}・空堀の声${KB_STAT.said ? KB_STAT.said + '秒' : 'なし'}・原昌胤 退き${ST_HARA.HARA_STAT.late}m 最期${ST_HARA.HARA_STAT.end}m${SH_TRAIL.a.length ? '・破れ目へ ' + SH_TRAIL.a.join(' ') : ''}${SH_TRAIL.c?.length ? '・柳田前 ' + SH_TRAIL.c.join(' ') : ''}${SH_TRAIL.b?.length ? '・退き口へ ' + SH_TRAIL.b.join(' ') : ''}`;

// K674（11/26 Sanae）：勝った後の史実の続きの段。oda_more2.js
import { odaMore2, odaMoreEnd } from "./oda_more2.js";
import { onF44Exit } from "./f44_leak.js";
import { kMap, kStep, kCall, drainSteps } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { buildBobosakuK } from './b_sunomata.js';
import { campK } from './b_mid.js';
import { gotenK } from './castle_parts.js';
shitaragahara.win = (rt) => nfEnd(rt);
odaMore2(shitaragahara, 'shitaragahara', (rt) => !rt.flags.ending && rt.player.u.alive);
// 12/05 17:40 NY クラウド matomo（K340）：続きの段の任務は、遠い極楽寺山の本陣から使番が運ぶ間に三十秒の段が切れ、一度も札にならなかった（描かずの act bot：続きの段の間 objectives に 'dp' が無い）
//   → 大河内（odaMoreKey）と同じく、続きの段の間だけは使番を通さず、その場で札にする（?shmore=0 で前）
{ const u1 = shitaragahara.update;
  shitaragahara.update = function (rt, dt) {
    if (rt.flags.k652m !== 'on' || !rt._issuingOrders || !SH_MORE) return u1.call(this, rt, dt);
    rt._issuingOrders = false;
    try { return u1.call(this, rt, dt); } finally { rt._issuingOrders = true; }
  }; }

// 12/16 大合戦の押し寄せ（kaito「数人殺しただけなのになんで引くの　プレイヤーは大合戦を楽しみたい」・oogassen.js・docs/status/big_battle_1216.md・?oog=0 で前）
bigPushOn(shitaragahara, { when: byMission(/大宮前の柵で真田隊/), title: '大合戦', sub: '武田の本隊が、柵へ波のように押し寄せる',
  names: ['真田信綱の手', '真田昌輝の手', '土屋昌次の手', '一条信龍の手', '武田の騎馬', '小幡信貞の手', '武田勝頼の旗本', '武田の後の手'],
  say: [['組頭', '武田の本隊が来る！　柵を楯に、寄せる端から突き落とせ！', 3.2]] });
