import { K1489, ownTask, ownStop } from './k1489_task.js';
import { safeInsets } from './viewport.js';
import { F63LEAK } from './f63_leak.js';
import { bigPushOn, byMission } from './oogassen.js';   // 12/16 大合戦の押し寄せ
import { crowdRescue } from './crowd_rescue.js';
import { takatoMemCap } from './takato/memcap.js';   // 11/30 クラウドす K659：携帯の本物の兵を250の内へ
import { keepAllyTrim } from './tedorigawa/yasumi.js';   // 12/12 22 UTC クラウドさ：味方の布陣の待ちの備を上限の内へ
const K1216OKEO = typeof location !== 'undefined' && /[?&]k1216okeo=0\b/.test(location.search);   // 12/16 クラウドか：谷の南の織田の待ちの備を本陣の段まで持ち場に
const G1226OD = !/[?&]g1226od=0/.test(globalThis.location?.search || '');   // 12/26 途中から続ける の直し（JPjoy・?g1226od=0 で前）
const K1212OKE = typeof location !== 'undefined' && /[?&]k1212oke=0\b/.test(location.search);
const K1216OAH = typeof location !== 'undefined' && /[?&]k1216oah=0\b/.test(location.search);   // 12/16 クラウドし：休ませた今川の備を全力の下知から外す
const K1216OW = !(typeof location !== 'undefined' && /[?&]k1216ow=0\b/.test(location.search));
const K1216OC = !(typeof location !== 'undefined' && /[?&]k1216oc=0\b/.test(location.search));
const K1216CP = !(typeof location !== 'undefined' && /[?&]k1216cp=0\b/.test(location.search));   // 12/16 クラウドし：落ちた後に段（行軍・雨待ち・かかれ）の始まりから続ける
const K1225KJ = !(typeof location !== 'undefined' && /[?&]g1225kj=0\b/.test(location.search));   // 12/25 帰陣の百二十秒の逃げ道は本人が何かした時だけ（?g1225kj=0 で前）
const K1225OKP = !(typeof location !== 'undefined' && /[?&]k1225okp=0\b/.test(location.search));   // 12/25 終の逆寄せの間の行き先は新手（missionPin）
import { loneGeneralTick } from './lone_general.js';   // 11/20 K468：単騎の敵将に旗本を付け直す   // 11/17 K365：囲まれた本人へ近くの味方の組を寄せる
import { depthReserve } from './depth_reserve.js';
import { fujinForce } from './fujin_read.js';
import { isTouch as TOUCH } from './touch.js';
import { fujinRealN } from './fujin_layout.js';
import { useTerrain } from './asset_manifest.js';
import { battleJin, buildBattleJin } from './b_jinkei_g1.js';
// 第1戦　桶狭間。雨後の急襲・旗本の囲み・元の道への帰陣。
import * as THREE from 'three';
import { S as SETTINGS } from './settings.js';
import { drawGroundAt } from './render_camera.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SOLIDS } from './props.js';
import { UNIT_MAT } from './units.js';
import { OKEHAZAMA_KACCHU } from './kacchu_data.js';
import { gauss, allyGroup as commonAllyGroup, enemyGroup as commonEnemyGroup, unitPos, nm, guardRecover, jpNum } from './bhelp.js';
import { distToPolyline } from './world.js';
import { tuftClumpAt } from './world_common.js';
import { palisade, hut, dou, yagura, nobori, tawara, campfire, koshi, umaFollow } from './props.js';
import { KIT } from './battle_army_kit.js';
import { enemyFlagKinds } from './textures.js';
import { farArmy, moveFar, gone, sky } from './b_shared.js';
import { sfx, hush, stillMoment } from './audio.js';
// 12/10 クラウドし：docs/direction/okehazama.md 9章 4:30「雨が一番うるさい所で突然止み、静けさ1〜1.5秒→殿の声→法螺→喊声」。?k_shizu=0 で前
const K_SHIZU = !(typeof location !== 'undefined' && /[?&]k_shizu=0(&|$)/.test(location.search));
// kaito_play_1211（12/11 実機・桶狭間 36〜42・7）：待つ任務をやめ、義元の本陣へ勢いよく寄せる（?k1211oke=0 で前）
export const K1211 = !(typeof location !== 'undefined' && /[?&]k1211oke=0(&|$)/.test(location.search));
import { sightPoint, sightScreenUnit } from './battle_sight.js';
import { revealName } from './battle_intel.js';
import { demBlend, demDetail } from './dem.js';
import { sendOrder, posOf } from './denrei.js';
import { cryCaption } from './battle_cries.js';
import { rescueTarget, retreatRequired } from './battle_danger.js';
import { jikanOn, jikanPin } from './k780_jikan.js';
import { localPoint } from './army_local_way.js';
import { tetherHorse } from './horse_more.js';
import { timeslipField } from './timeslip_field.js';
import * as O15 from './okehazama/index.js';
import { jikanBefore } from './k780_jikan.js';
import { okeMore } from './oda_more_oke.js';   // K674 一戦10任務の続きの段
import { SH, shSide, shMe, shPos, shGhostTick } from './okehazama/side.js';   // K661：今川家編 i10 は同じ setup・update で側だけを入れ替える
import { K1886OKE } from './okehazama/tani.js';
import * as OTUT from './okehazama/tutor.js';   // K654：組頭 源八の手ほどき（声を殺して進む→伏せて待つ→合図で駆け下りる→旗を見て大将へ）
import { isEn, addEn, tr } from './i18n.js';
// K516 英語版：英語の時だけ桶狭間の字の表を読む（日本語の時は読まない・重さ0）
if (isEn()) import('./i18n_okehazama.js').then((m) => addEn(m.default)).catch(() => {});
// 11/20 K365 クラウド38（司令塔：出所を探して家の紋に）：今川方の井伊直盛の手は井伊氏の家紋の彦根橘（Wikipedia「井伊氏」）、
//   松井宗信の手は松井氏の竹輪に九枚笹（Wikipedia「松井氏」）。白地に墨の一人ずつの旗（前は今川の二引両のまま）。出所 docs/evidence_now/kamon_1120/README.md
// 12/10 クラウドす（おかしい所 147・kaito の通し 681〜725秒「首を持ち、組の旗へ退く」が終わらない）：引き揚げ先の組の旗は雨を待った谷の出口で、
//   義元を討つ本陣の奥から約二百七十m（描かずの通しで歩いて約百十秒）。百二十秒の締めとほぼ同じ時にしか着かず、札が二分近く変わらなかった。
//   本人が歩いて来た跡を二秒ごとに覚え、討った所から六十m 戻った跡の一点を引き揚げ先にする（来た道を帰る・通れる所）。?k147=0 で前
const K147 = typeof location === 'undefined' || !/[?&]k147=0(&|$)/.test(location.search);
const II_FLAG = 'sashi:tachibana:#ece6d6:#201f1c', MATSUI_FLAG = 'sashi:takewa_sasa:#ece6d6:#201f1c';
// 11/21 K365：名の無い兵は陣笠の紋も旗の家に（enemyGroup が今川の二引を先に入れるため。名のある将は自分の紋のまま）
const withFlag = (list, flag) => list.map((s) => ({ ...s, o: { flag, ...(s.o?.name ? {} : { mon: flag.split(':')[1] }), ...(s.o || {}) } }));
import { depthOkehazama } from './okehazama/depth.js';   // 陣立ての表（army_depth.js）   // 11/8 十五分の構成（集まり・雨宿りの鉄砲衆・麓の陣・近習・余韻）
import { drainSteps, kMap } from './setup_steps.js';
import { timeslipFieldK } from './timeslip_field.js';
import { allyGroupK as allyGroupK0, enemyGroupK as enemyGroupK0 } from './bhelp.js';

// ======================================================================
// 第1戦　桶狭間
// ======================================================================
// 味方は横広の指物、敵は縦長の指物と頭上の赤い▼で見分ける。
// 装束は生成時だけ指定し、名のある武将の私物は保つ。
function allyGroup(...a) { return drainSteps(allyGroupK(...a)); }
function* allyGroupK(rt, options, list) {
  if (SH.flip) options = { ...options, team: SH.oda };   // K661：i10 では織田が team 1
  return (yield* allyGroupK0(rt, options, list.map((spec) => spec.o?.name ? spec : {
    ...spec, o: { armor: 0x24221f, hatColor: 0x1c1916, lace: 0x5a4630,
      cloth: 0x4a3a2a, flag: 'oda', ...spec.o, flagShape: 2 },
  })));
}

// 貸し具足を赤く塗り分けず、敵の所属は頭上の▼で示す。武将の私物は保つ。
// 旗本の増援にも同じ仕立てを使い、人数・能力・進行条件は変えない。
function enemyGroup(...a) { return drainSteps(enemyGroupK(...a)); }
function* enemyGroupK(rt, options, list) {
  const dressed = [];
  for (const spec of list) {
    yield 1; if (spec.o?.name) { yield 1; dressed.push({ ...spec, o: { flag: 'imagawa', ...spec.o } }); continue; }
    for (let i = 0; i < spec.n; i++) dressed.push({ ...spec, n: 1,
      o: { armor: i % 2 ? 0x38372f : 0x302e2a, lace: i % 2 ? 0x62694b : 0x685b43,
        hatColor: i % 3 ? 0x38372f : 0x302c28,
        ...(spec.type === 'ashigaru' ? { hat: i % 6 === 0 ? 'kabuto' : i % 3 === 0 ? 'jingasa_n' : 'jingasa' } : {}),
        flag: 'imagawa', mon: 'imagawa', ...spec.o, flagShape: 1 } });
  }
  return (yield* enemyGroupK0(rt, SH.flip ? { ...options, team: SH.ima } : options, dressed));   // K661：i10 では今川が team 0
}

const P1 = [[0, 172], [-4, 150], [-4, 144], [4, 140], [6, 118], [-8, 90], [-24, 60], [-30, 30], [-22, 0], [-12, -30], [-8, -46]];
const HONJIN = { x: 18, z: -116 };
// 織田の四組が雨の谷を歩き出す所（P1 の上・先手が前）。出口の集合まで六十〜百歩。
const MARCH_STARTS = [[-19, -4], [-24, 10], [-27, 22], [-29, 34]];
// ピンの手前で合流できる広さにし、地面の輪と到着判定をそろえる。
const JOIN_RADIUS = 5;
// 12/30 yarizurai Y19（始まりの味方が画面の前をふさぐ・遊び手の目で平均17%・最大75%）：四つの列が同じ通り道を歩き、
//   別の組の列がカメラと本人の間に入っていた。本人の付く槍組（三番目）はそのまま、ほかの列だけ通り道の横へずらす（人は減らさず隠さない）。?y19=0 で前
const Y19_SIDE = /[?&]y19=0(&|$)/.test(globalThis.location?.search || '') ? [0, 0, 0, 0] : [6, 6, 0, -6];
// 初陣の出発待ちと雨待ちは短く保つ。
// 12/30 K1832（任務の見直し）：坂で待つはずの松井の先手三組が、全戦共通の寄せ（all_out.js）で行軍の 14〜32 秒に谷へ下り、雨の間に松井ごと討たれていた
//   （三本中三本。『松井の備えを破る』は敵が 0 人で、19 本中 16 本が本人の討ち 0 で済んだ）。「かかれ」までは坂の持ち場に留め、寄られた時だけ受ける。
//   物見の一の組は、雨待ちの三秒で scout が動かした後は触らない。数・強さは同じ。?k1832m=0 で前
const K1832M = !/[?&]k1832m=0(&|$)/.test(globalThis.location?.search || '');
function okeBack(g) {   // 縮めた探り・持ち場を元へ
  const w = g._okeWas; if (!w) return;
  g._okeWas = null; g.seekRange = Math.max(g.seekRange || 0, w.seek || 0); g.aggro = Math.max(g.aggro || 0, w.aggro || 0);
  if (w.x != null) { g.anchor.x = w.x; g.anchor.z = w.z; }
}
function holdMatsui(rt, rest) {
  const F = rt.flags;
  // 織田の組も同じ寄せで下知の前に坂へ登り、松井の手を減らしていた。「かかれ」までは全軍の寄せから外す（行軍の道・鉄砲衆への寄せはこの戦の下知のまま）
  for (const g of F.cols || []) {
    if (!g) continue;
    if (rest) { if (!g.histStay) { g.histStay = g._okeStay = true; if (g._allOut != null) { g._allOut = null; g.order = 'hold'; } } }
    else if (g._okeStay) { g._okeStay = g.histStay = false; okeBack(g); }
  }
  // 雨待ちの間：旗の所に居る組は寄られた敵だけ受け、本人の組は鉄砲衆の林を持ち場に戦う（三十四m 探って坂の松井へ登り、組の旗＝本人の行き先まで坂へ動いていた）
  if (rest && rt.phase === 'wait') {
    const H = rt.hostGroup, zen = F.o15?.ph === 'zenei';
    for (const g of F.cols || []) {
      if (!g?.count || g.routed || g === H || g.order === 'path' || g.order === 'move') continue;
      g._okeWas ||= { seek: g.seekRange, aggro: g.aggro };
      // 待ち場が坂の上へずらされていたら、旗の所へ戻す（八十二・十一まで登って松井の本隊と当たっていた）
      if (g.anchor && F.waitPos) { if (Math.hypot(g.anchor.x - F.waitPos.x, g.anchor.z - F.waitPos.z) < 32) g._okeHome = { x: g.anchor.x, z: g.anchor.z }; else { const q = g._okeHome || F.waitPos; g.anchor.x = q.x; g.anchor.z = q.z; } }
      g.order = 'hold'; g.seekRange = Math.min(g.seekRange ?? 14, 14); g.aggro = Math.min(g.aggro ?? 12, 12);
    }
    if (zen && H?.count && !H.routed && H.order === 'attack') {
      H._okeWas ||= { seek: H.seekRange, aggro: H.aggro, x: H.anchor.x, z: H.anchor.z };
      const q = fieldPoint(-38, -48); H.anchor.x = q.x; H.anchor.z = q.z; H.seekRange = Math.min(H.seekRange ?? 24, 24);
    } else if (!zen && H?._okeWas?.x != null) okeBack(H);
  }
  for (let i = 0; i < (F.road?.length || 0); i++) {
    const g = F.road[i];
    if (!g) continue;
    if (!rest || i === 0 && F.scoutStarted) { if (g._okeStay) { g._okeStay = false; g.histStay = false; } continue; }
    if (!g.count || g.routed) continue;
    if (!g._okeStay) { g._okeStay = true; g._okePost = g.anchor ? { x: g.anchor.x, z: g.anchor.z } : null; }
    g.histStay = true; g.order = 'hold'; g.aggro = g.seekRange = i === 2 ? 8 : 12; g.focus = null;
    if (g._okePost) { g.anchor.x = g._okePost.x; g.anchor.z = g._okePost.z; }
  }
}
const DEPART_WAIT = 2;
// 11/6 critic60：八秒では豪雨も雨に紛れて寄る怖さも伝わらなかった。物見を迎え討ち、雹まじりの雨が弱まるまでの間。
const RAIN_WAIT = 6;   // 11/12 司令塔：待ちの18秒は削る（最初の斬り合いまで60秒以内）
// 11/6 critic60：④の旗本が三人欠けただけで済み、坂の先手より早く崩れた。義元の旗本は一番固い。七人欠けるまで幕の前で踏みとどまる。
const GUARD_OPEN = 7;
// 坂の戦いの間に旗本が減っていた時は、残りに合わせて破る数を減らす（残り三人を囲みとして退かせる。④で止めない）。
const guardNeed = (F) => Math.min(GUARD_OPEN, Math.max(0, (F.guardStart || 0) - 3));
// 12/31 iMac JPjoy（K1832 の残り・docs/specs/k1231_kakomi.md）：囲みは味方が七人討つか五十五秒で開き、本人が一人も討たなくても段が済んだ。
//   共通の関 ownTask（k1489_task.js）で、幕の前に入ってから本人が一人討つまで開かない。呼び寄せるのは近習・新手・両脇の備だけで、義元の居る旗本の輪は動かさない。
//   相手が尽きたか、入って百八十秒たてば前の決まりで開く（詰まらせない）。敵の数・強さは同じ。?k1231kk=0 で前
const K1231KK = !(typeof location !== 'undefined' && /[?&]k1231kk=0(&|$)/.test(location.search));
const KAKOMI_MAX = 180;
function kakomiOwn(rt, F) {
  if (!K1231KK || SH.flip || F.kakomiOk) return true;
  const gs = [...(F.o15?.kinjuGs || []), F.enemies?.[3], F.enemies?.[4]].filter((g) => readyGroup(g));
  const late = rt.t - (F.enteredAt ?? rt.t) > KAKOMI_MAX;
  if (!late && gs.length && !ownTask(rt, 'kakomi', 1, gs)) return false;
  if (!late && !gs.length && (rt.stats?.kills || 0) <= (F.kakomiK0 ?? 0)) return false;   // 近習が出る前・尽きた後は、目の前の旗本を一人討てば開く
  ownStop(rt, 'kakomi');
  return (F.kakomiOk = true);
}
// 囲みを開けるまでに要る人数。本人の分が済むまでは一人残し、狙う印を消さない
const guardLeft = (F, guards) => Math.max(K1231KK && !SH.flip && F.entered && !F.kakomiOk ? 1 : 0, guardNeed(F) - (F.guardStart - guards));
const readyUnit = (u) => !!u && u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget;
// 12/25 okeyari（「義元の旗本が退き、追いつけなかった」の負けがやり直しても抜けられない・?okeyari=0 で前）
//   ① 単騎の武将を近くの組へ移す共通の見回り（lone_general.js）が、旗本の討たれた義元その人を別の備へ移し、義元が備ごと走り去っていた → 義元は移さない
//   ② 本人が二十五m 内に付いている間は「追いつけなかった」にしない
//   ③ やり直した後は追う九十秒を数え直す（写しは負けの形の後の物で、戻してすぐ同じ負けになった）。九十秒の内に義元の二十五m まで追いつかねばまた負け
//      （追いつくまでは、本人が居なくても首が挙がる深手から百八十秒の締めも止める。やり直しを重ねるだけで勝ちにならない）
const OKEYARI = !(typeof location !== 'undefined' && /[?&]okeyari=0\b/.test(location.search));
const CHASE_LOST = new WeakSet();   // この負けの札から戻る前（写しに入れない：flags に置くと戻した時に消える）
const CHASE_OWED = new WeakMap();   // やり直した後まだ追いついていない：戻した時刻（追う九十秒の数え始め）
const readyGroup = (g) => g && !g.routed && g.units.some(readyUnit);

// 退く囲みを追う時は、別の備えの残兵へ散らず、近い旗本へ歩いて寄せる。
// 相手が退場するまで狙いを保つ。討取りを担う馬廻の指定は替えない。
function followRetiringGuards(g, guards, yoshimoto) {
  if (g.focus?.group === yoshimoto.group && readyUnit(g.focus)) return;
  const from = g.leader && readyUnit(g.leader) ? g.leader : g.units.find(readyUnit);
  if (!from) return;
  let target = null, nearest = Infinity;
  for (const u of guards) {
    if (u === yoshimoto || !readyUnit(u)) continue;
    const distance = Math.hypot(u.pos.x - from.pos.x, u.pos.z - from.pos.z);
    if (distance < nearest) { target = u; nearest = distance; }
  }
  g.focus = target || yoshimoto;
}

// 桶狭間の幕だけを細かく張り直す。五辺を一枚にまとめ、風は既存の時計で描く。
function okeCloth(camp, world) {
  const materials = new Map();
  camp.traverse((m) => {
    if (!m.geometry?.attributes.jpin) return;
    // 共通の張り縄・結び目・杭と、遠くの粗い幕は今の形を保つ。
    const source = m.material;
    if (materials.has(source)) { m.material = materials.get(source); return; }
    m.material = source.clone(); m.material.onBeforeCompile = source.onBeforeCompile;
    materials.set(source, m.material);
    const pieces = [];
    const stake = (x, z) => ({ x, y: world.heightAt(x, z) + 2.05, z });
    for (const [ax, az, bx, bz] of [[5, -125, 31, -125], [5, -125, 5, -107], [31, -125, 31, -107], [5, -107, 13, -107], [23, -107, 31, -107]]) {
      const len = Math.hypot(bx - ax, bz - az), bays = Math.max(1, Math.round(len / 3));
      const tx = (bx - ax) / len, tz = (bz - az) / len, knots = [];
      for (let i = 0; i <= bays; i++) knots.push(stake(ax + tx * len * i / bays, az + tz * len * i / bays));
      // 上縁は共通の吊り縄にそろえ、今の長い裾と専用の細かなひだを残す。
      const geo = new THREE.PlaneGeometry(len, 1.87, bays * 24, 6);
      const P = geo.attributes.position, UV = geo.attributes.uv, pin = new Float32Array(P.count);
      // 共通の幕と同じく頂点色を渡す。張り替えた形に色がないと布全体が黒くなる。
      const colors = new Float32Array(P.count * 3);
      const tone = new THREE.Color(), linen = new THREE.Color(0xd8cfb9), hem = new THREE.Color(0x75654e);
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), v = UV.getY(i), along = x + len / 2;
        const span = Math.min(bays, Math.max(0, along / len * bays));
        const bay = Math.min(bays - 1, Math.floor(span)), u = span - bay;
        const a = knots[bay], b = knots[bay + 1], sag = Math.sin(u * Math.PI);
        const fold = Math.sin(u * Math.PI * 8) * 0.11 + Math.sin(u * Math.PI * 16 + sag) * 0.035;
        // 共通の幕で加わった吊り元からの斜めじわも、専用の細かなひだへ残す。
        const gather = Math.sin(u * Math.PI * 6 + (1 - v) * 4) * sag * (1 - v) * 0.035;
        pin[i] = sag * (0.55 + v * 0.45);
        // 留めた上端の間も垂れ、裾は深くたるむ。下端の小さな切れ目はほつれ。
        const fray = v === 0 ? 0.025 + 0.02 * Math.sin(along * 31 + ax) : 0;
        const billow = sag * (1 - v) * 0.32 + fold * (0.18 + (1 - v) * 0.82) + gather;
        const px = a.x + (b.x - a.x) * u - tz * billow;
        const pz = a.z + (b.z - a.z) * u + tx * billow;
        // 共通の横縄は地面の起伏を途中でも拾う。柱の高さの補間だけでは布と縄が離れる。
        const top = world.heightAt(ax + tx * along, az + tz * along) + 2.05 - sag * 0.195;
        P.setXYZ(i, px, Math.max(world.heightAt(px, pz) + 0.04,
          top - 0.025 - (1 - v) * 1.87 + gather * (1 - v) - fray), pz);
        UV.setX(i, along / 4);
        tone.copy(linen).lerp(hem, Math.pow(1 - v, 3) * (0.34 + 0.2 * Math.sin(span * 5.7 + 0.8) ** 2));
        tone.multiplyScalar(0.94 + fold * 0.4 - Math.max(0, v - 0.9) * 0.9 - sag * (1 - v) * 0.04);
        colors[i * 3] = tone.r; colors[i * 3 + 1] = tone.g; colors[i * 3 + 2] = tone.b;
      }
      geo.setAttribute('jpin', new THREE.BufferAttribute(pin, 1));
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      pieces.push(geo);
    }
    const oldGeo = m.geometry;
    m.geometry = mergeGeometries(pieces); m.geometry.computeBoundingSphere();
    oldGeo.dispose(); for (const geo of pieces) geo.dispose();
    // 共有の絵には書かず、この幕の絵に縫い糸・織り目・裾のほつれを足す。
    const oldMap = m.material.map, canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const g = canvas.getContext('2d'); g.drawImage(oldMap.image, 0, 0, 512, 128);
    g.fillStyle = 'rgba(236,228,208,0.45)';
    for (let y = 0; y < 128; y += 3) g.fillRect(0, y, 512, 0.5);
    g.fillStyle = 'rgba(63,48,29,0.38)';
    for (let x = 0; x < 512; x += 64) {
      g.fillRect(x, 0, 2, 128);
      for (let y = 3; y < 126; y += 5) { g.fillRect(x + 3, y, 2, 2); g.fillRect(x + 6, y + 2, 1, 2); }
    }
    for (const y of [3, 121]) for (let x = 2; x < 512; x += 6) g.fillRect(x, y, 3, 1);
    for (let x = 0; x < 512; x++) g.clearRect(x, 125 + Math.round(Math.sin(x * 1.7) * 2), 1, 4);
    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = THREE.RepeatWrapping; map.colorSpace = THREE.SRGBColorSpace; map.userData.clone = true;
    m.material.map = map; m.material.alphaTest = 0.35;
    const compile = m.material.onBeforeCompile;
    const sourceKey = source.customProgramCacheKey();
    m.material.onBeforeCompile = F63LEAK ? f63OkeCloth(compile) : function (shader, renderer) {
      compile.call(this, shader, renderer);
      // 杭の所は固定し、濡れた布も裾と柱の間には重い揺れを残す。既存の時計を使う。
      shader.vertexShader = shader.vertexShader
        .replace('(1.0 - uv.y) * jpin', 'jpin * (0.12 + 0.88 * (1.0 - uv.y))')
        // 共通の新しい風向き・風圧を保ち、濡れた幕の揺れ幅だけを合わせる。
        .replace('uGust * (0.06 + 0.1 * smoothstep(-0.3, 0.9, sin(jp))) * (1.0 - uWet * 0.6) * pressure',
          'uGust * (0.18 + 0.18 * smoothstep(-0.3, 0.9, sin(jp))) * (1.0 - uWet * 0.35) * pressure');
    };
    m.material.customProgramCacheKey = F63LEAK ? f63OkeKey(sourceKey) : () => sourceKey + '|okeCloth5';
    m.material.needsUpdate = true;
  });
}

// 12/19 クラウド F63（K564 戦ごとの記憶・?f63leak=1・既定は切）：上の幕の材質の継ぎ足し（onBeforeCompile）を、戦の支度の関数の中で書くと、
//   V8 が同じ関数の閉じ包みの入れ物（world・materials）を分け合い、材質を通して戦（World→rt→Battle）が戦を出た後も残っていた（ヒープ写しの保持の道：
//   player.js の camNearSources → 材質 → compile → world → … → Battle）。継ぎ足しを外の小さな作り手で作り、元の compile だけを持たせる（書き換える式は同じ）
const f63OkeKey = (sourceKey) => () => sourceKey + '|okeCloth5';   // 鍵の手も同じ訳で外で作る
function f63OkeCloth(compile) {
  return function (shader, renderer) {
    compile.call(this, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('(1.0 - uv.y) * jpin', 'jpin * (0.12 + 0.88 * (1.0 - uv.y))')
      .replace('uGust * (0.06 + 0.1 * smoothstep(-0.3, 0.9, sin(jp))) * (1.0 - uWet * 0.6) * pressure',
        'uGust * (0.18 + 0.18 * smoothstep(-0.3, 0.9, sin(jp))) * (1.0 - uWet * 0.35) * pressure');
  };
}
// 11/6 critic60（kaito 九3・五2・十三3）：描いて遊ぶと、斬り合う今川の兵の多くに▼が無く、松井・義元の名も出なかった
//   （当時の共通の印は近い敵四人まで・raid の型の名札は味方だけ）。現在の▼は全員を扱う共通処理へ任せ、二重にしない。
//   共通の名札はこの戦で隠すため、信長・服部・毛利ら味方も同じ置き場で名を出す。
//   候補と見通しは四分の一秒ごと。印は初めに作って使い回し、毎コマは位置だけ書く。
function okeFoeSigns(rt) {
  const box = document.createElement('div');
  box.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  box.setAttribute('aria-hidden', 'true');
  const names = [];
  for (let i = 0; i < OKE_NAMED.size; i++) { const e = document.createElement('b'); e.className = 'oke-foe-name'; e.hidden = true; box.appendChild(e); names.push(e); }
  rt.hud.root.appendChild(box);
  const named = [], v = new THREE.Vector3();
  // 両軍の名将を欠かさず出す。名札の置き場は使い回し、重なる時だけ上下へ分ける。
  const namePlaces = new Float32Array(names.length * 3);
  // 通し確認：釦・目標・人数・命の札にも名札を重ねない。範囲は候補更新時だけ測る。
  const controlIds = ['side-ctl', 'tc-sound', 'tc-set', 'tc-pause', 'tc-view', 'armybar', 'h-prog', 'jk-vit', 'mission-goal', 'objectives', 'target', 'boss', 'subtitle'];
  // 12/25 名が左上の釦・矢印・名どうしに重なる（英語は名が長く、日本語の字数で測った幅では足りない）。?engamen=0 で前
  const engamen = !!document.documentElement?.classList.contains('engamen');
  if (engamen) controlIds.push('tc-aud', 'tc-home', 'k1268-arrow');
  // K1916：将の名（毛利新介・前田又左衛門・今川義元）が上の両軍の棒の裏に入って読めなかった。棒・任務の一行・地図も避け、掛かる時は棒の下へ下げる。?k1916h=0 で前
  const k1916h = !/[?&]k1916h=0(&|$)/.test(globalThis.location?.search || '');
  if (k1916h) controlIds.push('k1514', 'k1862-line', 'jk-map', 'k782sub', 'g18-stamp');   // 台詞の帯は消えている間も箱が残るので、濃さで見分ける
  const deteiru = (el) => el.id === 'k782sub' ? +el.style.opacity > .1 : el.id !== 'g18-stamp' || document.body.classList.contains('g18-stamping');
  const controlPlaces = new Float32Array(controlIds.length * 4);
  let controlCount = 0;
  let ctlVis = -1, ctlAt = -1e9;
  // 十六画素の行高に縁取りと影も含める。二十四画素では隣の名札の縁が接する。
  const nameGap = 28;
  let at = -1;
  // 名札は戦えるかで消さない。服部の手傷や名将の退きを、本人の名とともに見届けられるようにする。
  // 退場済み・描かれていない本人の名だけが宙に残ることは防ぐ。
  const ready = (u) => u.alive && !u.gone && !u.dying && !u.civ && !u.isStruct && !u.camHidden && u.mesh?.visible !== false;
  return {
    remove() { box.remove(); },
    tick() {
      const me = rt.player.u, hud = rt.hud;
      const on = me.alive && !rt.over && !rt.choice && !hud.introWaiting && !hud.bigmap && !rt.player.camShot && !hud.root.classList.contains('photo');
      if (on && (rt.t >= at || rt.t < at - .3)) {
        at = rt.t + .25; named.length = 0;
        // 12/16 クラウドし（重さ・桶狭間〔実機 16.5fps〕CPU の写し 60〜90秒：ここの getBoundingClientRect が四分の一秒ごとに札の組み直しを強い、30秒で 59ms・戦の中で一番重い読み）：
        //   釦と札の囲みは、出ている札の並びが前と同じ間は一秒覚え、並びが替わった時と一秒たった時だけ測り直す（名札の避け方は同じ）。?k1216oc=0 で前の通り
        let vis = 0;
        for (let ci = 0; ci < controlIds.length; ci++) { const el = document.getElementById(controlIds[ci]); if (el && !el.hidden && deteiru(el)) vis |= 1 << ci; }
        const nowMs = performance.now();
        if (K1216OC && vis === ctlVis && nowMs - ctlAt < 1000) { /* 前の囲みのまま */ } else {
        ctlVis = vis; ctlAt = nowMs;
        controlCount = 0;
        for (let ci = 0; ci < controlIds.length; ci++) {
          const el = document.getElementById(controlIds[ci]);
          if (!el || el.hidden || !deteiru(el)) continue;
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          const j = controlCount++ * 4;
          controlPlaces[j] = r.left - 4; controlPlaces[j + 1] = r.top - 4;
          controlPlaces[j + 2] = r.right + 4; controlPlaces[j + 3] = r.bottom + 4;
        }
        }
        const units = rt.army.units;
        for (let ui = 0; ui < units.length; ui++) {
          const u = units[ui];
          if (u === me || u.team > 1 || !ready(u) || !OKE_NAMED.has(u.name)) continue;
          const d2 = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
          // K087 司令塔 11/13：本陣の前で遠くの将の名が八つも宙に段で積まれた。味方は 30m・敵は 50m の内の近い四人まで
          if (d2 > (u.team === me.team ? 900 : 2500) || !sightScreenUnit(rt, u)) continue;
          u._okeD2 = d2; named.push(u);
        }
        named.sort((a, b) => a._okeD2 - b._okeD2);
        if (named.length > 4) named.length = 4;
      }
      let k = 0;
      if (on) {
        for (let ni = 0; ni < named.length; ni++) {
          const u = named[ni];
          if (!ready(u)) continue;
          v.set(u.pos.x, u.pos.y + (u.mounted ? 3.25 : 2.3), u.pos.z).project(rt.camera);
          // 画面内の上端・左右端でも将の名を消さない。札は下の行・列の探索で画面内へ収める。
          if (v.z < -1 || v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
          // 専用の名札も永禄三年の通称で出し、長くなる分を重なり除けに含める。
          const name = u.name === '前田利家' ? '前田又左衛門' : u.name;
          const shown = engamen && isEn() ? tr(name) : name;
          const half = shown === name ? name.length * 8 + 4 : shown.length * 4.5 + 4;
          const baseX = (v.x + 1) * innerWidth / 2;
          const sa = safeInsets();   // 11/18 クラウド（iPad と画面の形）：iPhone の横ではノッチ（左右 47〜62px）の下へ名札が入って欠けた。安全域の内だけに出す
          if (baseX < sa.left + half + 4 || baseX > innerWidth - sa.right - half - 4) continue;   // K087：端の将の名を内へずらすと、誰もいない宙に浮く
          const baseY = (1 - v.y) * innerHeight / 2 - 22;
          // K087：名札は本人の頭上だけ。重なる時は一段上まで、それでも重なれば出さない（宙の別の所へ逃がさない）
          const x = baseX;
          // engamen：上の二段が釦に掛かる時（と大将の名）だけ、下へもずらして探す。大将の名は消さない（K087 の『宙に逃がさない』はほかの名で守る）
          const taisho = u.name === '織田信長' || u.name === '今川義元'; let onControl = false;
          const tries = k1916h ? 4 : engamen ? 5 : 2;   // K1916：下へは二段（56px）まで。足より下へは出さない（誰も居ない宙に浮く・K087）
          let footY = 1e9; if (k1916h) { v.set(u.pos.x, u.pos.y, u.pos.z).project(rt.camera); footY = (1 - v.y) * innerHeight / 2; }
          let y = baseY, placed = false;
          for (let attempt = 0; attempt < tries && !placed; attempt++) {
            if (attempt >= 2 && !onControl && !(taisho && engamen)) break;
            y = baseY + (attempt < 2 ? -attempt : attempt - 1) * nameGap;
            if (y < nameGap || y > innerHeight - 4) continue;
            if (attempt >= 2 && y > footY) break;
            let overlaps = false;
            for (let j = 0; j < controlCount; j++) {
              const n = j * 4;
              if (x + half > controlPlaces[n] && x - half < controlPlaces[n + 2] &&
                  y > controlPlaces[n + 1] && y - nameGap < controlPlaces[n + 3]) { overlaps = onControl = true; break; }
            }
            for (let j = 0; j < k && !overlaps; j++) {
              if (Math.abs(x - namePlaces[j * 3]) < half + namePlaces[j * 3 + 2] + 4 &&
                  Math.abs(y - namePlaces[j * 3 + 1]) < nameGap) overlaps = true;
              if (overlaps && attempt >= 2 && k1916h && !taisho) attempt = tries;   // 下げた先にほかの名が在れば出さない
            }
            if (!overlaps) placed = true;
          }
          if (!placed) continue;
          namePlaces[k * 3] = x; namePlaces[k * 3 + 1] = y; namePlaces[k * 3 + 2] = half;
          const e = names[k++];
          if (e.textContent !== shown) e.textContent = shown;
          e.hidden = false;
          e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
          const q = e._box || (e._box = { left: 0, right: 0, top: 0, bottom: 0 }); q.left = x - half; q.right = x + half; q.top = y - nameGap; q.bottom = y;   // ▼が避ける四角（hud_cards.js の triMeasure）
        }
      }
      for (; k < names.length; k++) if (!names[k].hidden) { names[k].hidden = true; const q = names[k]._box; if (q) q.left = q.right = q.top = q.bottom = -9999; }
    },
  };
}

// この本陣の輿だけ、塗りの明暗・簾・脚を足す。寸法と当たりは元のまま。
// 形は開戦時に一枚へまとめ、共有の材質やほかの戦の輿には書き込まない。
function okeKoshi(world, x, z, rot) {
  const m = koshi(world, x, z, rot), base = m.geometry;
  const P = base.attributes.position, C = base.attributes.color;
  const lacquer = new THREE.Color(0x393029), roof = new THREE.Color(0x433a30);
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), px = P.getX(i), pz = P.getZ(i);
    // 二段の屋根は上ほど絞り、軒の中央を浅くむくらせる。
    if (y >= 1.48) {
      const taper = y > 1.65 ? 0.9 : 1;
      P.setXYZ(i, px * taper, y + 0.045 * (1 - Math.min(1, Math.abs(pz) / 0.78)), pz);
    }
    // 黒塗りは残し、昼でも窓・軒・胴が同じ黒い箱に潰れないようにする。
    if (C.getX(i) < 0.025 && C.getY(i) < 0.025 && C.getZ(i) < 0.025) {
      const color = y >= 1.48 ? roof : lacquer;
      const grain = 0.92 + Math.sin(pz * 31 + y * 17) * 0.08;
      C.setXYZ(i, color.r * grain, color.g * grain, color.b * grain);
    }
  }
  const parts = [base];
  const box = (w, h, d, bx, by, bz, hex) => {
    const source = new THREE.BoxGeometry(w, h, d);
    const geo = source.toNonIndexed(); source.dispose(); geo.translate(bx, by, bz);
    const color = new THREE.Color(hex), colors = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) {
      colors[i] = color.r; colors[i + 1] = color.g; colors[i + 2] = color.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3)); parts.push(geo);
  };
  // 胴の底は地面から浮いているので、四脚と貫で実際に支える。
  for (const sx of [-0.42, 0.42]) {
    for (const sz of [-0.55, 0.55]) box(0.09, 0.46, 0.09, sx, 0.23, sz, 0x4a3827);
    box(0.07, 0.07, 1.18, sx, 0.15, 0, 0x4a3827);
    // 窓の簾は横の細い竹と左右の縁。追加の絵や透過描画は使わない。
    for (let j = 0; j < 11; j++) box(0.025, 0.018, 0.8, Math.sign(sx) * 0.527, 0.8 + j * 0.04, 0, j % 2 ? 0x9d8555 : 0xb29b68);
    for (const sz of [-0.42, 0.42]) box(0.03, 0.5, 0.035, Math.sign(sx) * 0.53, 1, sz, 0x685039);
  }
  m.geometry = mergeGeometries(parts); m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
  for (const geo of parts) geo.dispose();
  return m;
}

// 木肌・縄・削り口は共通の軽い形を使い、この二つの柵だけ傾きと太さの差を強める。
function okePalisade(world, a, b) {
  // 無地の盛り土を重ねず、杭を既存の地面へ直接打つ。当たりと幕の口は保つ。
  const m = palisade(world, [a, -104.8, b, -104.8], { h: 1.5, solid: true, mound: false });
  const P = m.geometry.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), ground = world.heightAt(x, -104.8);
    const h = Math.max(0, P.getY(i) - ground), variation = Math.sin(x * 4.7);
    P.setXYZ(i, x + h * Math.sin(x * 3.1) * 0.035,
      ground + (P.getY(i) - ground) * (1 + variation * 0.07),
      -104.8 + (z + 104.8) * (1.15 + variation * 0.08) + h * variation * 0.06);
  }
  P.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
  return m;
}

// 声は近くの隊だけへ。遠い隊は使番が実際に着いてから下知を受ける。
// 討たれたり幕で止まった使番の代わりに、秒数だけで知らせを通さない。
function fieldNotice(rt, from, target, team, apply) {
  const a = posOf(from), b = posOf(target);
  if (!a || !b) return;
  if (Math.hypot(a.x - b.x, a.z - b.z) <= 12 && !rt.army.wallBetween(a, -1, b)) apply(target);
  else return sendOrder(rt, from, target, { id: '桶狭間の知らせ', apply },
    { team, faction: team === SH.ima ? 'imagawa' : 'oda', name: '備の組頭' });
}

// K661：i10（今川の側）で元の本人の代わり（okehazama/side.js の SH.ghost）が歩く先。元の本人の任務の行き先と同じ順
//   （組の旗→谷を下る印→雨待ちの旗→坂の松井の先手→幕の口→義元→引き揚げの旗）。元の戦（SH.flip でない時）は呼ばない
function okeGhostPin(rt) {
  const F = rt.flags, me = shMe(rt);
  if (F.victory) return F.returnPin || null;
  if (rt.phase === 'brief') return rt.def.squadFlagPosition?.(rt) || F.genpachi?.pos || null;
  if (rt.phase === 'march') return F.marchPinPos || F.marchGoal || null;   // 途中の印（地形の陰で着いた事にならない所がある）は飛ばして谷の出口の旗へ
  if (rt.phase === 'wait') return F.waitPos || null;
  if (rt.phase !== 'assault') return null;
  const y = F.yoshimoto;
  if (F.entered && y?.alive) return honjinWay(rt.army, me, y.pos);
  const block = F.road?.[F.roadStep];
  if (!F.entered && readyGroup(block)) return block.center();
  return honjinWay(rt.army, me, F.honjinPin || (F.honjinPin = fieldPoint(18, -100)));
}

// 台詞も生きた話し手のそばだけで聞く。旗と任務の札は離れても残す。
function localSay(rt, source, who, text, dur) {
  const u = source?.units ? source.units.find(readyUnit) : source;
  if (!u || !readyUnit(u)) return;
  const p = rt.player.u.pos;
  if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) <= 12 && !rt.army.wallBetween(u.pos, -1, p)) rt.say(who, text, dur);
}

function retreatGroup(g, destination) {
  if (!readyGroup(g) || g.okeReturnOrdered) return;
  g.okeReturnOrdered = true;
  g.guard = false; g.focus = null; g.order = 'path'; g.formation = 'column';
  // 残った敵を追わず、帰る列の目の前の相手だけに応戦する。
  g.aggro = 3;
  // 帰還判定と同じ旗で止まる。谷の奥まで進ませると、旗の所に組が残らない。
  const endZ = localZ(destination.x, destination.z);
  g.path = [[18, -100], ...P1.filter(([, z]) => z < endZ).slice().reverse()].map(fieldPathPoint);
  // 道の点は [x, z] の並び（army_groups.js）。{x,z} を入れると頭が NaN で止まり、勝った後の帰りの列が path のまま動かなかった（11/18 夜50-15）。
  g.path.push([destination.x, destination.z]); g.pathIdx = 0;
  g.onArrive = (q) => { q.order = 'hold'; };
}

// 散った兵の平均は誰もいない場所になる。帰る印も合流も、実際の旗持ちにそろえる。
function returnCenter(rt) {
  const F = rt.flags;
  if (!readyGroup(F.returnGroup)) F.returnGroup = F.attackers.find((g) => readyGroup(g) && g.okeReturnOrdered) || F.attackers.find(readyGroup);
  const g = F.returnGroup;
  if (!g) return null;
  let carrier = null;
  for (const standard of g.stds || []) {
    const u = standard.userData.carrier;
    if (u && readyUnit(u) && !standard.userData.std?.down) { carrier = u; break; }
  }
  F.returnLeader = carrier || (g.leader && readyUnit(g.leader) ? g.leader : g.units.find(readyUnit));
  const marker = rt.markers.find((m) => m.id === 'genpachi');
  if (marker && F.pursuitDone) marker.group = g;
  return F.returnLeader.pos;
}

// 位置図の北を上にそろえる。中島砦から本陣へは西北西から東南東。
// 図の原点は (2, 3)。本陣はおけはざま山 (110, 30) に置く。
// 戦う範囲の間合いを保ち、砦までの広がりは実地のメートルで別に作る。
// 元の道の曲がりと段の間合いは、同じ回転を全ての位置へかけて保つ。
const FIELD_TURN = Math.atan2(-261, -53) - Math.atan2(-18, 278);
const FIELD_C = Math.cos(FIELD_TURN), FIELD_S = Math.sin(FIELD_TURN);
const FIELD_X = 112 - 18 * FIELD_C + 116 * FIELD_S;
const FIELD_Z = 33 + 18 * FIELD_S + 116 * FIELD_C;
const fieldX = (x, z) => FIELD_X + x * FIELD_C + z * FIELD_S;
const fieldZ = (x, z) => FIELD_Z - x * FIELD_S + z * FIELD_C;
const fieldPoint = (x, z) => ({ x: fieldX(x, z), z: fieldZ(x, z) });

// 水たまりの縁を不揃いに薄める共用の絵。
function puddleFade() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const im = g.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const dx = x / 63.5 - 1, dy = y / 63.5 - 1, a = Math.atan2(dy, dx);
    const r = Math.hypot(dx, dy) * (1 + .1 * Math.sin(a * 5 + 1.3) + .06 * Math.sin(a * 11) + .04 * Math.sin(x * .9 + y * .7));
    const v = Math.max(0, Math.min(1, (1 - r) / .3)) ** 1.2 * 255, o = (y * 128 + x) * 4;
    im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
// 雨粒の小さな波紋の凹凸（法線の絵）。一度だけ描く。
function puddleRipple() {
  const S = 128, hgt = new Float32Array(S * S);
  for (let k = 0; k < 40; k++) {
    const cx = (k * 37.3) % S, cy = (k * 71.9) % S, R = 4 + (k * 13) % 9;
    for (let y = -16; y <= 16; y++) for (let x = -16; x <= 16; x++) {
      const d = Math.hypot(x, y); if (d > R + 3) continue;
      const i = ((cy + y + S) % S | 0) * S + ((cx + x + S) % S | 0);
      hgt[i] += Math.cos((d - R) * 1.6) * Math.max(0, 1 - Math.abs(d - R) / 3) * (1 - d / (R + 4));
    }
  }
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const h = (i, j) => hgt[((j + S) % S) * S + ((i + S) % S)];
    const nx = h(x - 1, y) - h(x + 1, y), ny = h(x, y - 1) - h(x, y + 1), o = (y * S + x) * 4;
    im.data[o] = 128 + nx * 60; im.data[o + 1] = 128 + ny * 60; im.data[o + 2] = 255; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; return t;
}
// 水面は水平なまま、泥の縁まで実際に描く地面へ収まる場所だけを使う。
// 中心と片側だけでは、反対側の坂や地面の穴を見落とす。開戦時だけ調べる。
function puddleGround(W, x, z, sx, sz, rot, edge) {
  const c = Math.cos(rot), s = Math.sin(rot);
  let low = drawGroundAt(W, x, z), high = low;
  if (!Number.isFinite(low)) return NaN;
  for (let i = 1; i < edge.count; i++) for (let ring = 1; ring <= 2; ring++) {
    const dx = edge.getX(i) * sx * 1.3 * ring / 2;
    const dz = edge.getZ(i) * sz * 1.3 * ring / 2;
    const px = x + c * dx + s * dz, pz = z - s * dx + c * dz;
    const h = drawGroundAt(W, px, pz);
    if (!Number.isFinite(h) || W.waterDepthAt?.(px, pz) > 0) return NaN;
    low = Math.min(low, h); high = Math.max(high, h);
    if (high - low > 0.04) return NaN;
  }
  return high + 0.006;
}

function rainPuddles(rt) {
  const W = rt.world, N = 130, put = [];
  // 11/6：描いて遊ぶと、整った楕円の灰の板（石の板）に見えた。縁を細かく刻み、踏み跡の凹みのような不揃いな形にする。
  const geo = new THREE.CircleGeometry(1, 28); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  // 11/6 critic60：縁の刻みが点ごとに跳ね、真っ黒な星形のしみ（トゲトゲ）に見えた。縁は向きに沿ってゆるく揺らすだけにする。
  for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .16 * Math.sin(a * 2 + .7) + .08 * Math.cos(a * 3 + 1.9); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  // 縁が硬い一色の板に見えないよう、縁へ向けて不揃いに薄れる透けの絵と、雨粒の波紋の凹凸を一枚ずつ描いて使い回す。
  const fade = puddleFade(), ripple = puddleRipple();
  const rim = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x3b3124, roughness: .7, transparent: true, opacity: .5, alphaMap: fade, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), N);
  // 水は色を持たせず、曇り空の照りだけを映す。光る色（emissive）は平らな灰の板に見えるので使わない（10/29）。
  // 照りが見えなかった訳（10/29 測り）：25秒のカメラは下へ4度ほどしか向かず、水たまりは18歩より先の9枚だけ・見込む角が5〜7度で、一枚が数画素の細い線に潰れていた。
  // 立ち位置のすぐ周りから置き、大きく細長くして、映りを強める。
  const water = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x1b1a17, roughness: .08, metalness: 0, envMapIntensity: 1.25, normalMap: ripple, normalScale: new THREE.Vector2(.3, .3), transparent: true, opacity: .8, alphaMap: fade, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }), N);
  const at = new THREE.Object3D(); let n = 0;
  for (let i = 0; i < 800 && n < N; i++) {
    // 25秒で歩いた先（本陣へ上る道の始め）まで散らす。後の半分は25秒の立ち位置（-15, -46）の周り六〜二十八歩に、どの向きにも散らす（10/29：カメラの先に照りが無かった）。
    const t = (i * .618) % 1, side = Math.sin(i * 3.1) * 10, ring = i % 2, ang = i * 2.39996, rad = 2.5 + 25 * t;
    const q = ring ? fieldPoint(-15 + Math.cos(ang) * rad, -46 + Math.sin(ang) * rad) : fieldPoint(-12 + side + Math.sin(i * 1.9) * 3 + t * 24, -16 - t * 66);
    if (W.waterDepthAt && W.waterDepthAt(q.x, q.z) > 0) continue;
    const sx = 1 + 1.4 * (.5 + .5 * Math.sin(i * 4.3)), sz = sx * (.45 + .3 * (.5 + .5 * Math.cos(i * 2.2)));
    // 重ねて一本の灰の帯（川に見える）にしない。隣と間を空ける。
    if (put.some(([x, z, r]) => Math.hypot(x - q.x, z - q.z) < (r + sx) * 1.6 + 1.5)) continue;
    const h = puddleGround(W, q.x, q.z, sx, sz, i * 2.4, p);
    if (!Number.isFinite(h)) continue;
    put.push([q.x, q.z, sx]);
    at.rotation.set(0, i * 2.4, 0);
    at.position.set(q.x, h, q.z);
    at.scale.set(sx * 1.3, 1, sz * 1.3); at.updateMatrix(); rim.setMatrixAt(n, at.matrix);
    at.position.y += .01; at.scale.set(sx, 1, sz); at.updateMatrix(); water.setMatrixAt(n, at.matrix);
    n++;
  }
  rim.count = water.count = n; rim.renderOrder = 3; water.renderOrder = 4;
  for (const m of [rim, water]) { m.receiveShadow = true; rt.scene.add(m); }
}
// 手本の霧の棚田（10/31）：田楽狭間の谷の斜面を、等高線に沿う段（水を張った田と畦）にする。
// 形は一枚の格子（描く回数は一つ）で、絵は共通の地面の写真（赤土）を使い回す。遠い段は雨の霧に溶ける。
// 段は地面より少し上に載せるだけで、高さの判定・兵の道・田の音は変えない。
// 25秒の立ち位置（43, 0 あたり）から八方のどこを向いても、斜面の段が霧の中に一つは写るように散らす。
const TERRACES = [[92, 30, 26, 22], [88, -40, 24, 20], [40, 58, 24, 14], [-10, 22, 20, 16], [38, -58, 20, 14]];
function okeTerraces(...a) { return drainSteps(okeTerracesK(...a)); }
function* okeTerracesK(rt) {
  const W = rt.world, STEP = 0.7, RISE = 0.5, pos = [], col = [], wet = [], uv = [], idx = [];
  const paths = W.def.paths || [];
  // 小屋・陣幕・柵などの置き物の足もとには段を作らない（物が水に浮いて見えないように）。
  const keep = [], box = new THREE.Box3();
  const visit = (o, depth) => {
    if (o.isInstancedMesh || o === W.terrain || !(o.isMesh || o.isGroup)) return;
    box.setFromObject(o); if (box.isEmpty()) return;
    const r = Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
    if (r < 30) keep.push([(box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2, r + 2]);
    else if (depth < 2) for (const c of o.children) visit(c, depth + 1);
  };
  yield 1; for (const o of rt.scene.children) visit(o, 0);
  const ground = (x, z) => Math.max(drawGroundAt(W, x, z), W.heightAt(x, z)) + 0.04;
  // 12/25 クラウド直し4（1.11 の見た目の崩れ）：格子 0.7m・段 0.5m なので斜めの段の縁がのこぎりの三角の山になり、高さの判定は地面のままなので
  //   兵の脛から腰が埋まった（写真 docs/review/zensen_1220/kuzure/）。段の盛り上げを 0.12m で抑える（色の田と畦はそのまま）。12/25 K1506③ で既定に・?k1225tana=0 で前
  const cap = /[?&]k1225tana=0(&|$)/.test(globalThis.location?.search || '') ? Infinity : 0.12;
  for (const [cx, cz, hw, hd] of TERRACES) {
    yield 1; const nx = Math.round(hw * 2 / STEP), nz = Math.round(hd * 2 / STEP), base = pos.length / 3;
    const lv = [], gy = [], mk = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      // 縁はゆがんだ楕円で薄れ、四角い板に見せない。道の上と水の上には段を作らない。
      const x = cx - hw + i * STEP, z = cz - hd + j * STEP, u = (x - cx) / hw, v = (z - cz) / hd;
      const r = Math.hypot(u, v) * (1 + 0.12 * Math.sin(Math.atan2(v, u) * 3 + cx));
      let m = THREE.MathUtils.smoothstep(1 - r, 0, 0.3);
      for (const p of paths) { const d = distToPolyline(x, z, p); if (d < 9) m *= THREE.MathUtils.smoothstep(d, 4, 9); }
      if (W.waterDepthAt && W.waterDepthAt(x, z) > 0) m = 0;
      for (const [kx, kz, kr] of keep) { const d = Math.hypot(x - kx, z - kz); if (d < kr + 4) m *= THREE.MathUtils.smoothstep(d, kr, kr + 4); }
      const g = ground(x, z);
      gy.push(g); mk.push(m); lv.push(Math.ceil(g / RISE));
    }
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i, x = cx - hw + i * STEP, z = cz - hd + j * STEP, L = lv[k];
      // 下の段へ落ちる縁の点は畦（少し盛り上がる土手）、段の中は水を張った田。
      let low = false, edge = false;
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const a = i + di, b = j + dj; if (a < 0 || b < 0 || a > nx || b > nz) continue;
        const n = lv[b * (nx + 1) + a]; if (n < L) low = true; if (n !== L) edge = true;
      }
      const m = mk[k], stair = L * RISE + 0.04 + (low ? 0.12 : 0);
      pos.push(x, gy[k] + Math.min(cap, Math.max(gy[k], stair) - gy[k]) * m, z);
      const w = edge ? 0 : THREE.MathUtils.smoothstep(m, 0.55, 0.9);
      // 水：曇り空を映す白っぽい灰（手本の霧の棚田の照り）。畦：草の残る暗い土手。畦は写真の土の肌を通す。
      const t = 0.03 * Math.sin(x * 0.7 + z * 0.4);
      // 11/6 critic60：水面が雪のような真っ白に見え、段の縁が斜面の白いギザギザになった。濁った田の水（曇り空を鈍く映す灰茶）に沈める。
      col.push(0.24 + w * 0.12 + t, 0.27 + w * 0.12 + t, 0.17 + w * 0.17 + t, THREE.MathUtils.smoothstep(m, 0.02, 0.35));
      wet.push(w); uv.push(x * 0.2, z * 0.2);
      if (i < nx && j < nz && (m > 0 || mk[k + 1] > 0 || mk[k + nx + 1] > 0)) {
        const a = base + k, b = a + nx + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  yield 1; const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  geo.setAttribute('okeWet', new THREE.Float32BufferAttribute(wet, 1));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: W.groundU.tDirt.value, vertexColors: true, roughness: 0.9, metalness: 0, envMapIntensity: 1.1, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float okeWet; varying float vOkeWet;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOkeWet = okeWet;');
    // 水面は土の肌を薄め、照りを強める（畦は乾いた土のまま）。
    sh.fragmentShader = 'varying float vOkeWet;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.35, 0.31), vOkeWet * 0.75);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.1, vOkeWet);');
  };
  mat.customProgramCacheKey = () => 'okeTerrace';
  yield 1; const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true; mesh.renderOrder = 2;
  rt.scene.add(mesh);
}
const fieldVector = (x, z) => ({ x: x * FIELD_C + z * FIELD_S, z: -x * FIELD_S + z * FIELD_C });
const localX = (x, z) => (x - FIELD_X) * FIELD_C - (z - FIELD_Z) * FIELD_S;
const localZ = (x, z) => (x - FIELD_X) * FIELD_S + (z - FIELD_Z) * FIELD_C;
const fieldPathPoint = ([x, z]) => [fieldX(x, z), fieldZ(x, z)];
const FIELD_HONJIN = fieldPoint(HONJIN.x, HONJIN.z);
// 11/6 専門家の見直し：外周の城・砦を実地の方角と距離へ（原点は桶狭間山・x=東・z=南。DEM の lat0 35.0598・lon0 136.9808）。
// 鳴海城跡は北緯35度04分42秒・東経136度57分22秒（日本測地系。奈良文化財研究所『鳴海城跡・城遺跡発掘調査の概要』）で、本陣から北西へ約3.5km。
// 前は鳴海・善照寺・中島が西北西に並び、北西の扇川沿いの砦から南東へ下る正面の道と合わなかった。
// 善照寺は鳴海城の東の丘、中島は扇川と手越川の合流の低地（名古屋市緑区の史跡案内）、丹下は鳴海城の北。各砦の細かな位置は約。
const NAKAJIMA = { x: -1710, z: -2130 };
const ZENSHOJI = { x: -1990, z: -2660 };
const TANGE = { x: -2550, z: -2890 };
const NARUMI_JO = { x: -2540, z: -2420 };
// 丸根・鷲津は大高城の東の丘。大高城は西。沓掛城は東（約4km・外周の縁に寄せる）。
const MARUNE = { x: -2850, z: 390 }, WASHIZU = { x: -3290, z: -130 }, ODAKA = { x: -3720, z: -460 };
const zenshojiLocal = [localX(ZENSHOJI.x, ZENSHOJI.z), localZ(ZENSHOJI.x, ZENSHOJI.z)];
// 接近路の細かな曲がりは推定。中島から正面へ進み、北への迂回路は足さない。
// 待つ場所で道を切らず、小屋の東を回って幕と柵の開いた口へつなぐ。
const ASSAULT_PATH = [[-8, -46], [18, -80], [18, -100], [18, -110], [18, -116]];
const HORSE_PATH = [[-44, 8], [-44, 2], [-44, -30], [-8, -46]];
const APPROACH = [[NAKAJIMA.x, NAKAJIMA.z], [-1300, -1500], [-700, -700], ...P1.map(fieldPathPoint), ...ASSAULT_PATH.slice(1).map(fieldPathPoint)];
const HORSE_ROAD = HORSE_PATH.map(fieldPathPoint);
// 鳴海の宿から有松を抜けて東へ（道筋は約）。
const TOKAIDO = [[-2600, -2250], [-1500, -1300], [-980, -800], [742, -537], [2502, -537]];
// 名古屋市の史跡案内にある長福寺と桶狭間村、鳴海城下を分ける。
// https://www.city.nagoya.jp/midori/miryoku/1024793/1024801/1024811.html
// 村・堂の形、細かな位置と避難路は推定。江戸期の有松宿は作らない。
const OKE_VILLAGE = { x: -260, z: 360 }, CHOFUKUJI = { x: -300, z: 460 };
const NARUMI_TOWN = { x: -2600, z: -2250 };
const CIVILIAN_BOUNDS = { minX: -4490, maxX: 2990, minZ: -3090, maxZ: 1790 };
const civilRoute = (pts) => pts.map(([x, z]) => ({ x, z }));
const CIVILIAN_BANDS = [
  // 林の縁から見る百姓一家。行軍路・本陣を横切らず、南の里道へ退く。
  { ...fieldPoint(100, 12), kinds: ['farmer', 'woman', 'child', 'elder'],
    route: [fieldPoint(124, 40), { x: -280, z: 250 }, { x: -280, z: 550 }, { x: -400, z: 760 }] },
  { x: OKE_VILLAGE.x + 35, z: OKE_VILLAGE.z, kinds: ['farmer', 'farmer', 'woman', 'child', 'elder'],
    route: civilRoute([[-225, 440], [-225, 620], [-400, 760]]) },
  { x: CHOFUKUJI.x, z: CHOFUKUJI.z + 12, kinds: ['monk', 'monk', 'woman', 'child'],
    route: civilRoute([[-300, 540], [-400, 640], [-500, 760]]) },
  // 鳴海の城下の町人と商人は、砦と中島への進軍路を避けて街道の西へ。
  { x: NARUMI_TOWN.x - 35, z: NARUMI_TOWN.z + 20, kinds: ['townsman', 'merchant', 'woman', 'child'],
    route: civilRoute([[-2700, -2200], [-2950, -2100], [-3200, -2000]]) },
];

// 戦う地面の細かさは替えず、その外に実寸の丘・砦・道を一度だけ作る。
// 古戦場伝説地は (742, -437)、三角点の丘は (502, 23)。両説の本陣を重ねて作らない。
function fieldSurroundings(rt) {
  if (rt.world.nearView) return; // 遠い丘・砦・道・村は霧の外なので作らない。
  const world = rt.world, edge = world.half + 150, oldFarH = world.farH;
  const surroundingHeight = (x, z) => {
    const out = Math.max(Math.abs(x), Math.abs(z)) - edge;
    if (out <= 0) return oldFarH(x, z);
    const ex = Math.max(-edge, Math.min(edge, x)), ez = Math.max(-edge, Math.min(edge, z));
    const blend = Math.min(1, out / 120), t = blend * blend * (3 - 2 * blend);
    const base = 12 + 5 * Math.sin(x * 0.003) * Math.cos(z * 0.004);
    // 標高64.7mの丘は広い裾を持つ。田楽窪はその北東の低地。
    const hill = (64.7 - (12 + 5 * Math.sin(502 * 0.003) * Math.cos(23 * 0.004))) * gauss(x, z, 502, 23, 42000);
    const hollow = 7 * gauss(x, z, 742, -437, 35000);
    return oldFarH(ex, ez) * (1 - t) + (base + hill - hollow) * t;
  };
  // 粗い外周だけを足す。近景の地面・木・川・兵の数は増やさない。
  const positions = [], indices = [];
  const patch = (x0, z0, x1, z1) => {
    const nx = Math.ceil((x1 - x0) / 60), nz = Math.ceil((z1 - z0) / 60), start = positions.length / 3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz;
      positions.push(x, surroundingHeight(x, z), z);
      if (i < nx && j < nz) {
        const k = start + j * (nx + 1) + i;
        indices.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
      }
    }
  };
  patch(-4500, -3100, -edge, 1800); patch(edge, -3100, 3000, 1800);
  patch(-edge, -3100, edge, -edge); patch(-edge, edge, edge, 1800);
  const landGeo = new THREE.BufferGeometry();
  landGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); landGeo.setIndex(indices); landGeo.computeVertexNormals();
  const landMat = new THREE.MeshLambertMaterial({ color: 0x485333 });
  rt.scene.add(new THREE.Mesh(landGeo, landMat));
  world.farH = surroundingHeight;
  const cameraFar = rt.camera.far;
  rt.camera.far = Math.max(cameraFar, 6000); rt.camera.updateProjectionMatrix();
  // 遠い小道具と軽い控えにも外周の高さを使う。戦う範囲の補間は元のまま。
  const nearHeight = world.heightAt.bind(world);
  world.heightAt = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > edge ? surroundingHeight(x, z) : nearHeight(x, z);
  // 近景の道は元の地面の土・泥を使う。上から無地の板を重ねない。
  const roadPos = [], roadIdx = [], roadUV = [];
  for (const path of [APPROACH, HORSE_ROAD, TOKAIDO]) for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(length / 20)), dx = (b[1] - a[1]) / length * 2, dz = -(b[0] - a[0]) / length * 2;
    const start = roadPos.length / 3;
    for (let j = 0; j <= n; j++) for (const side of [-1, 1]) {
      const x = a[0] + (b[0] - a[0]) * j / n + dx * side, z = a[1] + (b[1] - a[1]) * j / n + dz * side;
      roadPos.push(x, world.heightAt(x, z) + 0.035, z);
      roadUV.push(x * 0.23, z * 0.23);
    }
    for (let j = 0; j < n; j++) {
      const k = start + j * 2;
      // 戦う範囲と境目の帯は、既存の道のぼかした縁をそのまま見せる。
      let outside = true;
      for (let v = k; v < k + 4; v++) if (Math.max(Math.abs(roadPos[v * 3]), Math.abs(roadPos[v * 3 + 2])) <= edge + 20) outside = false;
      if (outside) roadIdx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUV, 2)); roadGeo.setIndex(roadIdx); roadGeo.computeVertexNormals();
  const roadMat = new THREE.MeshLambertMaterial({ color: 0x97866c, map: world.groundU.tDirt.value, side: THREE.DoubleSide });
  rt.scene.add(new THREE.Mesh(roadGeo, roadMat));
  // 砦の形は推定。丸根・鷲津は落ちた後の煙だけで、別働勢を本陣へ足さない。
  // 12/15 kaito「砦とかもちゃんとなってるかな」：鳴海・大高・沓掛は城（砦と同じ箱にしない）＝外の曲輪の柵と櫓二つを足す。
  //   丸根・鷲津は朝に落ちた砦＝煙だけでなく、柵と焼けた櫓を残す（位置は上の MARUNE・WASHIZU。形は推定）。
  const CASTLE_AT = new Set([NARUMI_JO.x, ODAKA.x, 2502]);
  for (const [x, z, mon] of [[NAKAJIMA.x, NAKAJIMA.z, 'oda'], [ZENSHOJI.x, ZENSHOJI.z, 'oda'], [TANGE.x, TANGE.z, 'oda'], [NARUMI_JO.x, NARUMI_JO.z, 'imagawa'], [ODAKA.x, ODAKA.z, 'imagawa'], [2502, -197, 'imagawa'], [MARUNE.x, MARUNE.z, null], [WASHIZU.x, WASHIZU.z, null]]) {
    const fallen = !mon, castle = CASTLE_AT.has(x);
    for (const side of [-1, 1]) rt.scene.add(palisade(world, [x + side * 18, z - 18, x + side * 18, z + 18], { h: 2.2 }));
    const name = x === NAKAJIMA.x ? '中島砦の詰所' : x === ZENSHOJI.x ? '善照寺砦の詰所' : '砦の詰所';
    rt.scene.add(palisade(world, [x - 18, z + 18, x - 4, z + 18], { h: 2.2 }), palisade(world, [x + 4, z + 18, x + 18, z + 18], { h: 2.2 }),
      palisade(world, [x - 18, z - 18, x + 18, z - 18], { h: 2.2 }));
    if (!fallen) rt.scene.add(hut(world, x - 6, z + 4, 6, 4, 0.2, { minka: false, interior: { name, kind: 'bansho', profile: 'okehazama' } }), nobori(world, x, z, mon, 5.5));
    rt.scene.add(yagura(world, x + 8, z + 8));
    if (castle) {
      const R = 34;
      for (const side of [-1, 1]) rt.scene.add(palisade(world, [x + side * R, z - R, x + side * R, z + R], { h: 2.6 }));
      rt.scene.add(palisade(world, [x - R, z - R, x + R, z - R], { h: 2.6 }), palisade(world, [x - R, z + R, x - 5, z + R], { h: 2.6 }), palisade(world, [x + 5, z + R, x + R, z + R], { h: 2.6 }),
        yagura(world, x - R + 4, z + R - 4), yagura(world, x + R - 4, z - R + 4), hut(world, x + 10, z - 8, 12, 7, 0, { minka: false }), nobori(world, x - 12, z + R - 2, mon, 5.5));
    }
  }
  // 家の数は元の六軒を村三軒・城下三軒へ分け、共有の形で一度だけ作る。
  const kit = KIT;
  kit.farVillage(rt, OKE_VILLAGE.x, OKE_VILLAGE.z, { n: 3, fields: 5, seed: 3 });
  kit.farVillage(rt, NARUMI_TOWN.x, NARUMI_TOWN.z, { n: 3, fields: 0, seed: 5 });
  // 当時の堂内図は不明。既存の小堂用の板床・内外陣・須弥壇・引き戸を共用する。
  // 鳥取用の仕立て名は部品の選択であり、長福寺の実測復元ではない。
  // 出所と推定範囲：docs/okehazama-interior-reference.md。
  rt.scene.add(dou(world, CHOFUKUJI.x, CHOFUKUJI.z, 8, 5, 0,
    { interior: { name: '長福寺の堂', kind: 'hondo', profile: 'tottori' } }));
  for (const { x, z } of [MARUNE, WASHIZU]) world.addSmokeColumn(x, surroundingHeight(x, z) + 3, z, { size: 3 });
  // 足した地面と道も、次の戦へ移る時に解放する。
  const dispose = world.dispose.bind(world);
  world.dispose = () => {
    landGeo.dispose(); landMat.dispose(); roadGeo.dispose(); roadMat.dispose();
    rt.camera.far = cameraFar; rt.camera.updateProjectionMatrix(); dispose();
  };
}

// 幕と手盾を横切る行き先は、本陣の口を経由する。兵と bot で同じ道を使う。
function wayCross(x, z, dx, dz, a, lo, hi) {
  if (Math.abs(dx) < 1e-6) return false;
  const t = (a - x) / dx, q = z + dz * t;
  return t > 0 && t < 1 && q > lo && q < hi;
}
function honjinCross(x, z, tx, tz) {
  const dx = tx - x, dz = tz - z;
  return wayCross(x, z, dx, dz, 5, -126, -106) || wayCross(x, z, dx, dz, 31, -126, -106) ||
    wayCross(z, x, dz, dx, -125, 4, 32) || wayCross(z, x, dz, dx, -107, 4, 13.8) || wayCross(z, x, dz, dx, -107, 22.2, 32) ||
    wayCross(z, x, dz, dx, -104.8, 3, 12.8) || wayCross(z, x, dz, dx, -104.8, 23.2, 33);
}
// 途中で次の角へ切り替えると、幕や手盾を斜めに横切って止まる。
// 各区間が通る角だけを結び、口の中央を経由する。道と計算用の入れ物は使い回す。
// 幕と手盾の間へ入り込んだ兵も、狭間を横に進んで口へ抜けられるようにする。
const HONJIN_WAY = [[2, -128], [34, -128], [2, -100], [34, -100], [18, -110], [18, -105.8], [18, -103], [18, -100]];
const HONJIN_LINK = HONJIN_WAY.map(([x, z]) => HONJIN_WAY.map(([tx, tz]) =>
  honjinCross(x, z, tx, tz) ? Infinity : Math.hypot(tx - x, tz - z)));
const honjinDist = new Float64Array(HONJIN_WAY.length), honjinSeen = new Uint8Array(HONJIN_WAY.length);
const K1756V = !(typeof location !== 'undefined' && /[?&]k1756v=0(&|$)/.test(location.search));
function honjinWay(army, u, goal) {
  const x = localX(u.pos.x, u.pos.z), z = localZ(u.pos.x, u.pos.z);
  const tx = localX(goal.x, goal.z), tz = localZ(goal.x, goal.z);
  if (!honjinCross(x, z, tx, tz)) return goal;
  honjinSeen.fill(0);
  for (let i = 0; i < HONJIN_WAY.length; i++) {
    const [wx, wz] = HONJIN_WAY[i];
    honjinDist[i] = honjinCross(wx, wz, tx, tz) ? Infinity : Math.hypot(tx - wx, tz - wz);
  }
  for (let step = 0; step < HONJIN_WAY.length; step++) {
    let next = -1, best = Infinity;
    for (let i = 0; i < HONJIN_WAY.length; i++) if (!honjinSeen[i] && honjinDist[i] < best) { next = i; best = honjinDist[i]; }
    if (next < 0) break;
    honjinSeen[next] = 1;
    for (let i = 0; i < HONJIN_WAY.length; i++) honjinDist[i] = Math.min(honjinDist[i], best + HONJIN_LINK[next][i]);
  }
  let next = -1, best = Infinity;
  for (let i = 0; i < HONJIN_WAY.length; i++) {
    const [wx, wz] = HONJIN_WAY[i];
    if (honjinCross(x, z, wx, wz)) continue;
    const distance = Math.hypot(wx - x, wz - z);
    if (distance < 0.15) continue;
    const d = distance + honjinDist[i];
    if (d < best) { best = d; next = i; }
  }
  // 12/30 K1756：幕の角のすぐ脇（(100.5,45)・(104,18) の辺り）ではどの角へも幕を跨ぐと見て「今の足元」を返し、矢印が足元を指して遊び手が千二百秒 立ち尽くした。
  //   その時は跨ぎを問わず一番近道の角へ向かわせる（幕の当たりは体の側で止まる）。?k1756v=0 で前
  if (next < 0 && K1756V) for (let i = 0; i < HONJIN_WAY.length; i++) {
    const distance = Math.hypot(HONJIN_WAY[i][0] - x, HONJIN_WAY[i][1] - z), d = distance + honjinDist[i];
    if (distance >= 0.15 && d < best) { best = d; next = i; }
  }
  const q = u._okeWay || (u._okeWay = { x: 0, z: 0 });
  const wx = next < 0 ? x : HONJIN_WAY[next][0], wz = next < 0 ? z : HONJIN_WAY[next][1];
  q.x = fieldX(wx, wz); q.z = fieldZ(wx, wz);
  return q;
}

// 幕・柵・丘の小道具を始めに一度だけ回す。当たりの形も同じだけ回す。
function fieldScenery(rt) {
  const scene = new THREE.Group(), start = SOLIDS.length;
  scene.rotation.y = FIELD_TURN; scene.position.set(FIELD_X, 0, FIELD_Z);
  rt.scene.add(scene);
  const world = Object.create(rt.world);
  world.heightAt = (x, z) => rt.world.heightAt(fieldX(x, z), fieldZ(x, z));
  // 本陣を置く共通処理が使う戦の記録も共有する。
  // 未作成でも本体に用意し、景物側だけに本陣の記録を閉じ込めない。
  const flags = rt.flags || (rt.flags = {});
  return { world, scene, flags, finish() {
    for (let i = start; i < SOLIDS.length; i++) {
      const o = SOLIDS[i];
      // 当たりの囲みは回す前の四隅から作り直す。
      const corners = [[o.x0, o.z0], [o.x0, o.z1], [o.x1, o.z0], [o.x1, o.z1]].map(fieldPathPoint);
      if (o.k === 's') {
        const a = fieldPoint(o.ax, o.az), b = fieldPoint(o.bx, o.bz);
        o.ax = a.x; o.az = a.z; o.bx = b.x; o.bz = b.z;
      } else {
        const p = fieldPoint(o.x, o.z); o.x = p.x; o.z = p.z;
        if (o.k === 'r') { const c = o.c; o.c = c * FIELD_C - o.s * FIELD_S; o.s = o.s * FIELD_C + c * FIELD_S; }
      }
      o.x0 = Math.min(...corners.map((p) => p[0])); o.x1 = Math.max(...corners.map((p) => p[0]));
      o.z0 = Math.min(...corners.map((p) => p[1])); o.z1 = Math.max(...corners.map((p) => p[1]));
    }
  } };
}

// 現代の標高は水平・高さとも一メートルを一単位で読む。旧地形の確定復元とはしない。
// 手書きの谷と道は推定。素材の格子を引き伸ばしたり、標高を潰したりしない。
let okeDem = null;
useTerrain('dem_okehazama', (data) => { okeDem = data; });
const OKE_DEM_OPTIONS = { scale: 1, xyScale: 1 };
const okeHeight = (dem, x, z, b) => dem ? demBlend(dem, x, z, b, OKE_DEM_OPTIONS, b - 5) : b;

// 雨覆いの位置は一か所で管理し、木組み・荷物を布の下へ収める。
const OKE_COVERS = [[2, -112, 0.12], [34, -119, -0.16],
  [-24, -112, 0.2], [-30, -126, -0.12], [53, -114, -0.2], [58, -130, 0.1]];

// 写真の丸太の貫・板盾・縄掛けを、休息陣の設営道具として推定復元。
// 荷置き場だけ三束にまとめる。動く部品・新しい当たり・光源は足さない。
function okeCampTools(scenery) {
  const W = scenery.world, batches = [[], [], []];
  const shapes = [new THREE.BoxGeometry(1, 1, 1), new THREE.CylinderGeometry(1, 1, 1, 6),
    new THREE.TorusGeometry(1, 0.045, 3, 8),
    new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.27, 0),
      new THREE.Vector2(0.43, 0.18), new THREE.Vector2(0.4, 0.43),
      new THREE.Vector2(0.35, 0.43), new THREE.Vector2(0.36, 0.2),
      new THREE.Vector2(0.23, 0.06), new THREE.Vector2(0, 0.06)], 10)];
  const templates = shapes.map((g) => { const flat = g.toNonIndexed(); g.dispose(); return flat; });
  const matrix = new THREE.Matrix4(), orientation = new THREE.Quaternion(), scale = new THREE.Vector3();
  const position = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), direction = new THREE.Vector3();
  const identity = new THREE.Quaternion();
  const color = new THREE.Color();
  const piece = (parts, type, x, y, z, sx, sy, sz, tone, rotation = null, fine = false) => {
    position.set(x, y, z); scale.set(sx, sy, sz);
    matrix.compose(position, rotation || identity, scale);
    const geo = templates[type].clone(); geo.applyMatrix4(matrix);
    const P = geo.attributes.position, colors = new Float32Array(P.count * 3);
    color.setHex(tone);
    for (let i = 0; i < P.count; i++) {
      // 木の削り口・竹節・泥の濃淡は頂点へ焼き、絵の読み込みを増やさない。
      const k = 0.9 + 0.1 * Math.sin(P.getX(i) * 29 + P.getY(i) * 17 + P.getZ(i) * 11);
      colors[i * 3] = color.r * k; colors[i * 3 + 1] = color.g * k; colors[i * 3 + 2] = color.b * k;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    // 複製元の userData を共有しない。竹節だけを遠景から省く指定を保つ。
    geo.userData = { okeFine: fine }; parts.push(geo);
  };
  const rod = (parts, ax, ay, az, bx, by, bz, radius, tone, fine = false) => {
    direction.set(bx - ax, by - ay, bz - az);
    const length = direction.length(); orientation.setFromUnitVectors(up, direction.normalize());
    piece(parts, 1, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2,
      radius, length, radius, tone, orientation, fine);
  };
  const ringTurn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  for (const [i, [x, z, turn]] of OKE_COVERS.entries()) {
    const parts = [];
    rod(parts, 0, 2.45, -2.05, 0, 2.45, 2.05, 0.075, 0x776045);
    for (const end of [-1, 1]) {
      // 三角の妻の横木と縛り。地面の杭は布の直下に収める。
      rod(parts, -2.3, 1.65, end * 1.9, 2.3, 1.65, end * 1.9, 0.055, 0x6c563d);
      rod(parts, 0, 2.44, end * 1.9, 0, 0.12, end * 2.15, 0.012, 0x9b8964);
      for (const px of [-2.3, 0, 2.3]) for (let j = 0; j < 3; j++)
        piece(parts, 2, px, (px === 0 ? 2.4 : 1.61) + j * 0.025, end * 1.9,
          0.072, 0.072, 0.072, 0xb1a17a, ringTurn, true);
    }
    // 七本を縄で束ねた青竹。雨覆いの後ろ半分だけを使う。
    for (let j = 0; j < 7; j++) {
      const px = -1.4 + (j % 4) * 0.19, py = 0.15 + Math.floor(j / 4) * 0.18;
      rod(parts, px, py, -1.45, px, py, 0.9, 0.085, j % 2 ? 0x666944 : 0x82805a);
      for (let n = 0; n < 5; n++) rod(parts, px, py, -1.4 + n * 0.55,
        px, py, -1.37 + n * 0.55, 0.094, 0xa39b69, true);
    }
    for (const pz of [-0.95, 0.45]) {
      rod(parts, -1.54, 0.12, pz, -1.54, 0.46, pz, 0.018, 0xb4a17a);
      rod(parts, -1.54, 0.46, pz, -0.65, 0.46, pz, 0.018, 0xb4a17a);
      rod(parts, -0.65, 0.46, pz, -0.65, 0.12, pz, 0.018, 0xb4a17a);
    }
    // 濡れた板の手盾と伏せた板を重ね、裏の横桟と足を見せる。
    const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.2);
    for (let j = 0; j < 5; j++) piece(parts, 0, 1.2 + j * 0.19, 0.72, -0.8,
      0.18, 1.32, 0.095, j % 2 ? 0x817050 : 0x94805a, lean);
    for (const y of [0.3, 1.12]) rod(parts, 1.02, y, -0.7, 2.14, y, -0.7, 0.045, 0x544735);
    rod(parts, 1.6, 0.85, -0.68, 1.6, 0.08, 0.1, 0.045, 0x544735);
    piece(parts, 0, 1.55, 0.09, 0.1, 0.94, 0.08, 1.4, 0x6e5c43);
    const local = new THREE.Matrix4().makeRotationY(-turn);
    local.setPosition(x, W.heightAt(x, z), z);
    for (const geo of parts) { geo.applyMatrix4(local); batches[Math.floor(i / 2)].push(geo); }
  }
  // 既存の焚火の脇に、消えかけの炊事の釜と三脚。雨後なので土埃は増やさない。
  for (const [x, z] of [[-32, -118], [50, -92]]) {
    const parts = batches[x < 0 ? 1 : 2], h = W.heightAt(x, z);
    piece(parts, 3, x, h + 0.35, z, 1, 1, 1, 0x35342e);
    for (let j = 0; j < 3; j++) {
      const a = j * Math.PI * 2 / 3;
      rod(parts, x + Math.cos(a) * 0.68, h, z + Math.sin(a) * 0.68,
        x, h + 1.55, z, 0.035, 0x66553e);
    }
    rod(parts, x, h + 0.78, z, x, h + 1.52, z, 0.012, 0x41392b);
  }
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const parts of batches) {
    const hi = mergeGeometries(parts), lo = mergeGeometries(parts.filter((g) => !g.userData.okeFine));
    hi.computeBoundingSphere();
    const center = hi.boundingSphere.center.clone(), lod = new THREE.LOD();
    // 遠くでは竹節と縄巻きを省く。三地点だけの距離判定にし、更新用の配列は作らない。
    lod.position.copy(center);
    for (const [geo, distance] of [[hi, 0], [lo, 38]]) {
      geo.translate(-center.x, -center.y, -center.z); geo.computeBoundingSphere();
      const mesh = new THREE.Mesh(geo, material); mesh.receiveShadow = true;
      lod.addLevel(mesh, distance, 0.12);
    }
    scenery.scene.add(lod);
    for (const geo of parts) geo.dispose();
  }
  for (const geo of templates) geo.dispose();
}

// 既存の兵糧の上だけへ雨覆いを張る。支柱と布は二つの描画束にまとめる。
// 道・幕の口・兵の場所には置かず、当たりや通り道を増やさない。
function okeSupplyCovers(scenery) {
  const world = scenery.world, cloth = [], poles = [];
  // 左右の兵糧場まで同じ雨覆いを続け、本陣を幕一枚だけの場所にしない。
  for (const [x, z, turn] of OKE_COVERS) {
    const c = Math.cos(turn), s = Math.sin(turn);
    const geo = new THREE.PlaneGeometry(4.6, 3.8, 6, 4);
    geo.rotateX(-Math.PI / 2);
    const P = geo.attributes.position, colors = new Float32Array(P.count * 3);
    const base = world.heightAt(x, z);
    for (let i = 0; i < P.count; i++) {
      const px = P.getX(i), pz = P.getZ(i), edge = Math.abs(px) / 2.3;
      const wx = x + px * c - pz * s, wz = z + px * s + pz * c;
      // 棟から垂れる濡れ布。中央のたるみと裾の暗さを設営時に焼く。
      const sag = Math.sin((pz / 3.8 + 0.5) * Math.PI);
      P.setXYZ(i, wx, base + 1.65 + (1 - edge) * 0.8 - sag * 0.17, wz);
      const tone = 0.76 + (1 - edge) * 0.16 - sag * 0.08;
      colors[i * 3] = tone; colors[i * 3 + 1] = tone * 0.88; colors[i * 3 + 2] = tone * 0.67;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals(); cloth.push(geo);
    for (const px of [-2.3, 0, 2.3]) for (const pz of [-1.9, 1.9]) {
      const wx = x + px * c - pz * s, wz = z + px * s + pz * c;
      const bottom = world.heightAt(wx, wz) - 0.12;
      const top = base + 1.65 + (1 - Math.abs(px) / 2.3) * 0.8;
      const pole = new THREE.CylinderGeometry(0.035, 0.055, top - bottom, 5);
      pole.translate(wx, (top + bottom) / 2, wz); poles.push(pole);
    }
  }
  // 土の絵を布へ流用せず、六張りで一枚の麻布を共用する。
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b5a486'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) {
    ctx.fillStyle = i % 4 ? 'rgba(54,43,29,.16)' : 'rgba(239,224,190,.22)';
    ctx.fillRect(i, 0, 1, 256); ctx.fillRect(0, i, 256, 1);
  }
  // 縫い合わせと濡れた裾。設営時だけ焼き込み、布と同じ一枚を凹凸にも使う。
  for (const x of [3, 127, 251]) {
    ctx.fillStyle = 'rgba(58,44,27,.35)'; ctx.fillRect(x, 0, 2, 256);
    ctx.fillStyle = '#d4c4a5';
    for (let y = 3; y < 256; y += 6) ctx.fillRect(x + 3, y, 2, 3);
  }
  const stain = ctx.createLinearGradient(0, 0, 0, 256);
  stain.addColorStop(0, 'rgba(45,38,25,.27)'); stain.addColorStop(.3, 'rgba(45,38,25,0)');
  stain.addColorStop(.7, 'rgba(45,38,25,0)'); stain.addColorStop(1, 'rgba(45,38,25,.27)');
  ctx.fillStyle = stain; ctx.fillRect(0, 0, 256, 256);
  const soil = new THREE.CanvasTexture(canvas); soil.colorSpace = THREE.SRGBColorSpace;
  soil.wrapS = soil.wrapT = THREE.RepeatWrapping;
  const materials = [new THREE.MeshStandardMaterial({ color: 0xf0e3ca, vertexColors: true,
    map: soil, bumpMap: soil, bumpScale: 0.009, roughness: 0.96, side: THREE.DoubleSide,
    envMapIntensity: 0.12 }), new THREE.MeshStandardMaterial({ color: 0x514332, roughness: 0.95 })];
  for (const [index, parts] of [cloth, poles].entries()) {
    const mesh = new THREE.Mesh(mergeGeometries(parts), materials[index]);
    for (const part of parts) part.dispose();
    mesh.castShadow = true; mesh.receiveShadow = true; scenery.scene.add(mesh);
  }
  return soil;
}

// 今川の小荷駄（本陣の北の窪み）。俵と幔幕の脇に荷の隊を置く（遠景。数は軽い）
function DA0(rt, scenery) {
  const W = scenery.world;
  const KT2 = KIT;
  for (let i = 0; i < 6; i++) {
    const load = tawara(W, HONJIN.x + 26 + (i % 3) * 3, HONJIN.z - 58 + Math.floor(i / 3) * 3, 0.3 * i, 6);
    load.userData.hist = 'GAME_C'; scenery.scene.add(load);
  }
  const baggage = KT2.farHost(rt, fieldX(HONJIN.x + 34, HONJIN.z - 66), fieldZ(HONJIN.x + 34, HONJIN.z - 66), 26, 10, 70, FIELD_TURN, 0x4a3a2a, 'imagawa', 41, 'mixed');
  baggage.army.hist = 'GAME_C';
  return baggage;
}

// 首巻の本陣急襲。八陣の名を当てず、織田は谷の縦列、今川は休息陣と分遣隊。
const OKEHAZAMA_JIN = [
  battleJin('谷を進む縦備え', 0, fieldPoint(2, 150), Math.PI + FIELD_TURN, [
    ['okhVan', '谷の先手', '名は伝わらない', 100, 2, 140, 'cols.2', 'oda'],
    ['okhLeft', '谷の左の組', '名は伝わらない', 100, -4, 148, 'cols.0', 'oda'],
    ['okhRight', '谷の右の組', '名は伝わらない', 100, 8, 148, 'cols.1', 'oda'],
    ['okhNobu', '本陣', '織田信長', 1400, 2, 150, 'nob', 'eiraku', 'oda'],
    ['okhSaku', '善照寺方面の控え', '佐久間信盛', 450, ...zenshojiLocal, 'jinSaku', 'oda'],
  ], '攻撃兵二千に足らず。善照寺方面の四百五十は別の控え。家臣ごとの配置と各備の割り振りは推定。', fieldPoint),
  // 布陣図と戦場の軽い軍勢を、docs/fujin/okehazama.md・depthOkehazama の同じ五備へそろえる。
  battleJin('休息中の備え', 1, FIELD_HONJIN, FIELD_TURN, [
    ['okhYoshi', '本陣', '今川義元', 3900, HONJIN.x, HONJIN.z + 2, 'hatamoto', 'imagawa'],
    ['okhGuard', '本陣前の守り', '名は伝わらない', 500, 0, -96, 'enemies.0', 'imagawa'],
    ['okhFrontEast', '本陣前の右の守り', '名は伝わらない', 500, 40, -92, 'enemies.1', 'imagawa'],
    // 11/4 布陣図（fujin60）：松井宗信は高根山の先手（本陣と織田の間）。井伊直盛は本陣脇（巻山）。
    ['okhMatsui', '高根山の坂の先手', '松井宗信', 600, 16, -94, 'road.2', 'imagawa'],
    ['okhWest', '本陣左の備え', '井伊直盛', 500, -22, -118, 'enemies.2', 'imagawa'],
  ], '今川全軍は『信長公記』では四万五千、後世には二万五千とも。本陣周辺の六千は推定の目安で、全軍の数ではない。松平元康らの大高・丸根方面の別働勢はここへ集めない。', fieldPoint),
];

// ついていく旗だけを高く大きく残し、ほかの味方の旗は小さく低くする（黄旗が何本もあって迷う。kaito 10/23）。
//   一秒に一度だけ見る。落ちた旗（場に置かれた旗）は共通の処理が元の大きさへ戻す。
function quietOtherFlags(rt, keep) {
  const F = rt.flags;
  if (SH.flip || rt.t < (F.flagQuietAt || 0)) return;   // K661：元の織田の本人の旗を目立たせる所（i10 の本人は今川の側）
  F.flagQuietAt = rt.t + 1;
  const team = rt.player.u.team;
  for (const g of rt.army.groups) {
    if (g.team !== team || g.isPlayerSquad || !g.stds?.length) continue;
    const k = 1; // 旗の大きさは揃える（kaito 10/23 48）。追う先はピン一本で示す。
    for (const s of g.stds) if (s.parent && s.parent !== rt.scene && s.scale.x !== k) s.scale.setScalar(k);
  }
}

// 史料に名の残る将（名札を常に出す）。
const OKE_NAMED = new Set(['織田信長', '服部小平太', '毛利新介', '前田利家', '木下雅楽助', '中川金右衛門',
  '今川義元', '山田新右衛門', '松井宗信', '井伊直盛', '由比正信', '簗田政綱']);
// 刃の後の猶予（player_hurt.js meleeGraceOf が物ごとに限りを覚えるので、物は二つだけ作って使い回す）
const OKE_GRACE = { rate: 0.009, burst: 0.08, interval: 2.5 };
const OKE_GRACE_HONJIN = { rate: 0.009, burst: 0.08, interval: 3.5, k1118: true };
let OKE_RT = null;
// 11/21 cloud-47（司令塔・act の倒れ三回が本陣の段）：本陣の段の行き先のピンが敵の塊の真ん中にあった（描かずで ピンの八m 内に敵 130〜220・味方 0）。
//   ピンの八m 内に敵が六人以上いる間は、本人の側へ三m ずつ（三十m まで）戻し、塊の縁（義元の旗本の手前）を示す。味方の先手が先に塊へ入り、本人は縁で斬り合う。
//   敵の数と刃は変えない。半秒ごとに見直す。
function okeEdge(rt, me, pos) {
  const F = rt.flags, C = F._okEdge || (F._okEdge = { t: -9, x: 0, z: 0, sx: NaN, sz: NaN });
  if (rt.t - C.t < 0.5 && C.sx === pos.x && C.sz === pos.z) return { x: C.x, z: C.z };
  C.t = rt.t; C.sx = pos.x; C.sz = pos.z;
  const foes = rt.army.units.filter((u) => u.alive && !u.gone && !u.isStruct && !u.civ && u.team !== me.team && Math.abs(u.pos.x - pos.x) < 40 && Math.abs(u.pos.z - pos.z) < 40);
  const near = (x, z) => { let n = 0; for (const u of foes) if ((u.pos.x - x) ** 2 + (u.pos.z - z) ** 2 < 64 && ++n >= 6) break; return n; };
  const dx = me.pos.x - pos.x, dz = me.pos.z - pos.z, L = Math.hypot(dx, dz) || 1, max = Math.min(30, L - 2);
  let x = pos.x, z = pos.z;
  for (let d = 0; d <= max && near(x, z) >= 6; d += 3) { x = pos.x + dx / L * d; z = pos.z + dz / L * d; }
  C.x = x; C.z = z;
  return { x, z };
}
const okehazama = {
  // 12/16 03 UTC クラウドし（重さ・実機 16.5fps・描かず iPhone 見なし）：生きた兵 60秒 268・75秒 320（携帯の上限 240）。訳＝布陣の表の織田の待ちの備
  //   （信長の本隊の後ろ 一・二 各24・馬廻りの後ろ・本隊の徒 計百余り・keepReal）が行軍の段の十秒目から共通の起こし（fujin_wake）と前へ出す口（fujinAdvance）で
  //   本人の所の斬り合いへ寄せ、斬り合うので keepAllyTrim でも外せなかった。携帯だけ、本陣の段（assault）までは持ち場（谷の南）で待たせる
  //   （行軍の四組・馬廻・信長の本陣の組は変えない。本陣の段に入れば起こす）。?k1216ow=0 で前
  //   表の塊は信長（馬廻）に付けてあり（fujin_place の K466）、付いて行く口（fujinFollowHold）も同じ間は止める
  fujinWakeHold: (rt, g) => K1216OW && TOUCH && !SH.flip && g?.team === SH.oda && !!g._fjR && rt.phase !== 'assault',
  fujinFollowHold: (rt, g) => okehazama.fujinWakeHold(rt, g),
  // 12/16 07 UTC クラウドし（落ち・実機で 409〜652秒に落ちる・せ 03 UTC の次の手）：桶狭間は resumeSteps が無く、落ちた後の続きも
  //   段の境の読み直しも効かず、毎回最初（中島砦の下）からだった。段（行軍・雨待ち・かかれ）の始まりを書き、続ける時は
  //   前の段を音もなく流して作り直す（行軍の組と馬廻は谷の出口へ置く）。集まりの間（brief）は書かない。今川の側（i10）は使わない。?k1216cp=0 で前
  cpStartAt: Infinity,
  checkpointStep: (rt) => !K1216CP || SH.flip || rt.flags.ending || rt.flags.victory ? null : rt.phase === 'march' || rt.phase === 'wait' || rt.phase === 'assault' ? rt.phase : null,
  resumeSteps: K1216CP ? [
    ['march', function (rt) {
      const F = rt.flags, v = F.o15;
      if (rt.phase !== 'brief') rt.setPhase('brief');
      F.briefed = true; F.nobSeen = true; rt.uninteract('talk');
      if (v) { v.musterT = v.musterT || rt.t || 1; v.musterDone = true; }
      this.startMarch(rt);
    }],
    ['wait', function (rt) {
      const F = rt.flags;
      // 谷を下りきった所（道の終わり）へ、行軍の組と馬廻を置く
      for (const g of [...(F.cols || []), F.nob]) {
        if (!g?.path?.length || !g.units) continue;
        const end = g.path[g.path.length - 1], c = readyGroup(g) ? g.center() : null;
        if (c) for (const u of g.units) {
          if (!u.alive || u.gone) continue;
          u.pos.x += end[0] - c.x; u.pos.z += end[1] - c.z; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
          u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null;
        }
        g.pathIdx = g.path.length - 1;
        try { g.onArrive?.(g); } catch (e) { g.order = 'hold'; }
      }
      F.rain = true; rt.world.setRainTarget(1);
      if (rt.phase !== 'march') { rt.setPhase('march'); F.marchBegan = rt.t; }
      this.enterWait(rt);
    }],
    ['assault', function (rt) {
      const F = rt.flags;
      if (rt.phase !== 'wait') this.resumeSteps[1][1].call(this, rt);
      F.waitReadyAt = rt.t; F.clear = true; F.kakare = true;
      this.startAssault(rt);
    }],
  ] : undefined,
  // 続ける時の本人の置き場：行軍は中島砦の下のまま（null）、雨待ち・かかれは谷の出口の組の旗
  resumeAt: (rt, step) => step === 'march' ? null : rt.flags.waitPos || rt.flags.marchPinPos || null,
  // 11/19 係（kaito「天王寺レベルの軍勢」）：パソコンは布陣の表（fujin_layout.js）の分を上限に足す＝筋書きの寄せ・新手の空きは前と同じ。携帯は今まで
  // 11/30 クラウドす K659（mem_budget 300 --mobile 描かず 5秒刻み：始めから上限 250 まで埋まり、雨宿りの波・本陣の段の入りで 264〜295）：
  //   携帯の埋める上限を 230 に（筋書きの波の二十人ほどの空き。携帯の本物の兵の上限 250 は越えない）。パソコンは変えない
  //   11/30 17時 クラウドす（続き・描かずの数え 15秒 255・60秒 251・前の回 263＝筋書きの組の湧きが上限を押し上げる）：携帯 230→220・替える枠 225→215・外す上限 240
  realCap: TOUCH ? 220 : 250 + fujinRealN('okehazama'),
  //   同じ（始めの 5秒で 250 ちょうど＝KIT の遠い兵を本物へ替える枠 WAKE_ROOM 250 まで今川の備が膨らむ。井伊の備 7→17）：携帯の替える枠を 225 に
  wakeRoom: TOUCH ? 215 : undefined,
  stackAllAttack: true, // 11/18 マ三：act bot 331秒 assault (71,-8)/(86,11) で味方の10人の隊が attack のまま重なり止まる（2回）。狙い無しで重なる attack 組を共通の渦に散らす
  namedKacchu: OKEHAZAMA_KACCHU,
  // 10/31 iPhone の作りだけ：動く影は二コマに一度描き直す（main.js drawScene。稲葉山と同じ。fps 12→20 の軽く）
  mapBack: true, mapRange: 170,   // 11/15 K338（天王寺の物差し・K315）：右上の地図を戻し、坂の松井・井伊・桶狭間山の旗本と遠くの砦の勢も点で見せる
  missionStyle: 'raid', // 共通の印・ピン・カメラの型（field_signs・mission_pin・hud_map・player が読む。戦の名で分けない）
  // 行き先は集合判定と同じピン、戦う相手は本人の赤い▼。場所名付きの金の▼は重ねない。
  goalSignOff: () => true,
  noGoalCount: true, // 遠くの武将への赤い端矢印を出さず、今の集合ピンか敵本人の▼だけを見せる。
  missionAlways: true, // 集合中も接敵中も、印の更新中も右上の任務一行を残す。
  // 全十項目を並べると携帯で命の札に重なる。今の目標から五項目を順に示し、帰路も同じ札に残す。
  jinkei: OKEHAZAMA_JIN,
  // 11/6：隊の後ろの軽い段（av_host）を付けない。中島砦の下で集まる組に信長の本陣の段（二百余り）が重なり、
  // 足軽が影の兵の中に埋もれていた（bot の目・四1）。織田の本隊と今川の控えはこの戦の遠景が受け持つ（小谷・三木・信貴山と同じ）。
  noAvHost: true,
  // 坂道から本陣への攻めと討取り後の帰陣は専用の下知で動かす。
  // 義元が生きている間も、先手の敗走だけで共通の「追撃」へ切り替えない。
  noPursuit: true,
  minutes: 15,
  pacingCap: 1800,
  // 共通の大将の声（「深追いするな」「今は生き残れ」）は、公記で「追え・旗本は是なり」と攻めさせた桶狭間の信長に合わない（11/5 共通の係）
  generalLines: (who, scene) => !/信長$/.test(who) ? undefined
    : scene === 'enemyFlee' ? ['追え！　あれが義元の旗本じゃ！', '逃がすな！　追い詰めよ！'] : scene === 'allyDown' ? ['ひるむな！　かかれ！'] : undefined,
  nearbyAllySignLimit: 0,
  noMiniMap: true, // 行き先は戦場のピン一本。小地図の輪を別の目的に見せない。
  // 名のある将の名は常に出す（kaito 五2）。名の無い役の侍だけ伏せる。
  // K087 司令塔 11/13：本陣に突っ込むと旗が崩れる。義元の旗本に隊旗を六本持たせ、旗持ちが討たれるたびに倒れる（共通の隊旗の倒れ・拾い直しの作り）
  honjinStandards: (g) => g.team === SH.ima && g.units.some((u) => u.name === '今川義元') ? 6 : null,
  hideNameTag: () => true, // 名のある将は okeFoeSigns で両軍とも出す。共通の札を重ねない。
  hideKillWord: (v) => v.team === (SH.flip ? SH.ima : 0) || !!v.isTaisho, // K179：名のある敵将を討ったら「〇〇 討ち取ったり」を大きく短く（義元は終幕の場面が受け持つ）
  noPlayerFoot: true, // 集合先のピンと紛らわしい白い足元の輪を出さない。
  noLeaderFollow: true, // ピンが消える段の切り替わりにも、別の味方への青い案内を出さない。
  nearSelfHatFadeRadius: 4.8, // 肩越しの笠だけを既存の材質で透かし、正面の敵と地面を空ける。
  camShoulder: 1.15, // 背中を画面の脇へ寄せ、行き先と戦う相手を正面に残す。
  // 右上はミッションの一行だけ。距離・向き・操作の字を見出しに出さない（kaito 10/23 49・50）。
  // 間合いと命中は頭上の▼で示し、別の距離案内は出さない。
  // 相手は赤い▼で示す。右上は場所と行いの目標の一行のまま（「敵を倒せ」「残る何人」は言わない・kaito 三1）。
  enemyOrder(rt, enemy) {
    if (enemy && enemy === rt.flags.yoshimoto) return this.missions[4];
    return this.missionHeading(rt);
  },
  // 大将の印：義元を討つ段だけ、地図と戦場で大将の印を大きくする（稲生の型）。
  commanderTarget(rt) {
    const F = rt.flags;
    // 幕の口へ寄る段では、入口のピンを奥の義元の印で消さない。
    if (F.guardOpened && !F.mouthReached && !F.koshiLeft) return null;
    return rt.phase === 'assault' && F.entered && !F.victory && !F.yoshiDown && F.yoshimoto?.alive && !this.objectiveEnemies(rt).length ? F.yoshimoto : null;
  },
  missionSignTarget(rt) {
    const F = rt.flags, p = rt.player;
    // 討取り後は帰還先の旗を追う。雨待ちで覚えた物見や追加段の敵を残さない。
    if (F.victory || F.ending) return null;
    { const t = O15.sign(rt); if (t !== undefined) return t; }
    // 入口へ移る間は、近くの別の敵で集合先のピンを消さない。
    if (rt.phase === 'assault' && !F.victory &&
        (!F.entered && F.roadStep >= F.road.length ||
         F.guardOpened && !F.mouthReached && !F.koshiLeft)) return null;
    // 物見の残り人数と同じ備えの本人を示す。隣の備えへの選び直しで終わりを曖昧にしない。
    if (rt.phase !== 'assault' && F.scoutFighting && readyUnit(F.scoutEnemy)) return F.scoutEnemy;
    // 任務を進める本人を保つ。近くの別の備えへ目当てを移さない。
    if (rt.phase === 'assault' && !F.victory) {
      const required = this.objectiveEnemies(rt);
      if (required.length) return required[0];
    }
    if (rt.phase === 'assault' && !F.victory || F.scoutFighting) {
      // 遠い任務の兵より、今いる場所から戦える一人を優先する。探索は半秒ごと。
      if (!(F.nearSignAt > rt.t) || F.nearSignEnemy && !readyUnit(F.nearSignEnemy)) {
        F.nearSignAt = rt.t + .5;
        const filter = F.nearSignFilter || (F.nearSignFilter = (u) => readyUnit(u) &&
          Math.abs(u.pos.y - p.u.pos.y) < 3 && !rt.army.wallBetween(p.u.pos, p.u.team, u.pos) &&
          !rt.army.terrainBlocks(p.u.pos, u.pos));
        // 視線を空けられる範囲で最寄りを選び、奥の任務兵だけを追わせない。
        const near = rt.army.nearestEnemy(p.u, 32, filter);
        // 攻撃で選んだ相手も、近くで戦える時だけ追う。奥の敵への固定で道を塞がせない。
        const locked = p.cameraTarget;
        const old = p.cameraTargetValid?.(locked) && filter(locked) ? locked : F.nearSignEnemy;
        const distance = (u) => Math.hypot(u.pos.x - p.u.pos.x, u.pos.z - p.u.pos.z);
        F.nearSignEnemy = filter(old) && distance(old) < 34 && (!near || distance(old) <= distance(near) + 2) ? old : near;
      }
      if (readyUnit(F.nearSignEnemy)) return F.nearSignEnemy;
    }
    // 近くに戦える敵がいない時だけ、道の守りや義元を追う。
    // 味方の密集を抜けて、遠い任務の相手へ歩き続けさせない。
    return this.objectiveEnemies(rt)[0] ||
      (F.entered && !F.victory && !F.yoshiDown &&
        !(F.guardOpened && !F.mouthReached && !F.koshiLeft) && readyUnit(F.yoshimoto) ? F.yoshimoto : null) ||
      (F.scoutFighting && readyUnit(F.scoutEnemy) ? F.scoutEnemy : null);
  },
  noDodgeCard: true, // 矢の雨で「〜をむこう」「にげる」の札を出さない（kaito 10/23 稲生 4）。
  // 出発・追撃・帰りの旗で待つ間は、秒の字でなく満ちていく丸で。
  missionWaitProgress(rt) {
    const F = rt.flags;
    if (rt.phase === 'brief' && F.briefed) return Math.max(0, Math.min(1, 1 - (F.briefReadyAt - rt.t) / (F.briefWaitDuration || DEPART_WAIT)));
    if (rt.phase === 'wait' && Number.isFinite(F.waitReadyAt))
      // 雨上がりと攻めの合図までの進みを示す。
      return Math.max(0, Math.min(1, 1 - (F.waitReadyAt - rt.t) / RAIN_WAIT));
    if (F.pursuitDone && F.returnGatherT > 0) return Math.min(1, F.returnGatherT / 10);
    return null;
  },
  // 初陣は重なる槍の傷を間引き、構えて味方へ退く間を残す。信長にも同じ猶予を使う。
  // 厳しい戦・矢玉・地形の傷は、共通の仕組みで従来どおり扱う。
  // 11/1：刃の後2.5秒は次の刃を通さない（一太刀五割で、続けての太刀に満ちた命から倒れた）。共通の限り（K360⑦）で1.8秒に絞られる。
  // 11/18 クラウド kaito2（司令塔の許し・K368 の線「猶予3.5秒」の内）：義元の本陣の段（assault）だけ k1118 の3.5秒（中学生 bot 6本で4倒れ・一太刀24〜29を4〜5回）
  get meleeGrace() { return OKE_RT?.phase === 'assault' ? OKE_GRACE_HONJIN : OKE_GRACE; },
  noWake: false,
  noReserve: true,
  botOrders: true,   // 性格の突進で、組について進む下知や反撃の隙を上書きしない。
  contextualCoach: false, // 操作は稲生で覚える。この戦では目的と行き先を伝える。
  tacticsCommandText: '', // この戦では組について動く。操作の案内がない指揮を要求しない。
  pauseRetry: true, // やり直しを選ぶ間に味方が討たれ、戦況が変わらないようにする。
  retryReason(rt) {
    if (rt.flags.victory) return '義元は討たれたが、組と帰れなかった';
    if (rt.phase === 'assault') return '義元を討ち取れず、攻めを止めた';
    return K1211 ? '組と谷を下れず、攻めに加われなかった' : '組と合流できず、攻めに加われなかった';
  },
  // 印だけを選ぶ。囲みが三人欠ける判定と兵の振る舞いは変えない。
  objectiveEnemies(rt) {
    const F = rt.flags, marked = F.guardMarks || (F.guardMarks = []);
    if (rt.phase === 'assault' && !F.entered && !F.victory) {
      const roadMarks = F.roadMarks || (F.roadMarks = []);
      const group = F.road[F.roadStep];
      // 生きている同じ相手を保ち、近い兵へ印が飛び移るのを防ぐ。
      if (F.roadMarksGroup === group && roadMarks[0] && readyUnit(roadMarks[0])) return roadMarks;
      if (F.roadMarksGroup === group && F.roadMarksAt > rt.t && (!roadMarks.length || readyUnit(roadMarks[0]))) return roadMarks;
      F.roadMarksGroup = group;
      F.roadMarksAt = rt.t + .5;
      // まだ戦える同じ相手を追う。近さの入れ替わりだけで矢印を飛ばさない。
      if (roadMarks[0]?.group === F.road[F.roadStep] && readyUnit(roadMarks[0])) return roadMarks;
      roadMarks.length = 0;
      // 雨や小屋で見えなくても任務の相手を失わない。最初は見える兵を優先する。
      // 松井の本隊では、目の前の兵より先に松井その人を示す（目標に書いた敵を見せる・九2）。
      if (group === F.road[2] && readyUnit(F.matsui)) { roadMarks.push(F.matsui); return roadMarks; }
      let best = null, distance = Infinity, visible = false;
      for (const u of group?.units || []) {
        if (!readyUnit(u)) continue;
        const seen = sightPoint(rt, u.pos);
        const d = Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z);
        if (!best || seen && !visible || seen === visible && d < distance) {
          best = u; distance = d; visible = seen;
        }
      }
      if (best) roadMarks.push(best);
      return roadMarks;
    }
    if (!F.entered || F.victory || rt.phase !== 'assault' ||
        F.guardOpened && !F.mouthReached && !F.koshiLeft) { marked.length = 0; return marked; }
    if (F.guardMarksAt > rt.t && (!marked.length || readyUnit(marked[0]))) return marked;
    F.guardMarksAt = rt.t + .1;
    const units = F.hatamoto.units, y = F.yoshimoto;
    let guards = 0;
    for (const u of units) if (u !== y && readyUnit(u)) guards++;
    const left = F.guardOpened ? 1 : Math.min(1, guardLeft(F, guards));
    // 幕の口に着いた後は、通す味方の近くにいる旗本だけを案内する。
    // 戦う人数や囲みを崩す条件はそのまま、印は一人にしぼる。
    const passage = F.nobKill?.[1]?.pos;
    for (let i = marked.length - 1; i >= 0; i--) if (!readyUnit(marked[i]) ||
        F.guardOpened && passage && Math.hypot(marked[i].pos.x - passage.x, marked[i].pos.z - passage.z) > 6) marked.splice(i, 1);
    if (marked.length > left) marked.length = left;
    while (marked.length < left) {
      let best = null, distance = Infinity;
      for (const u of units) {
        if (u === y || !readyUnit(u) || marked.includes(u)) continue;
        if (F.guardOpened && passage && Math.hypot(u.pos.x - passage.x, u.pos.z - passage.z) > 6) continue;
        const d = Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z);
        if (d < distance) { best = u; distance = d; }
      }
      if (!best) break;
      marked.push(best);
    }
    return marked;
  },
  // 戦の段だけで番号を進める。包囲や到着で指示が替わっても別の任務にしない。
  // 見出しは大きな出来事（討ち取り・勝ち負け・雨上がり・合図の火）だけ。行き先や構えの指示の見出しは出さない（kaito 10/23）。
  // 11/6 三度目：「敵の隊が崩れた」などの見出しは案内の字（稲生・真田丸と同じ）。討ち取りと終わりだけ
  bannerAllowed: (rt, t) => rt.over || !!rt.flags.ending || /討ち取|討死/.test(t),
  // 右上の一行は、今する動きを短くやさしく伝える。
  missionSingleLine: true,
  hideGuideSteps: true,
  // 史実の順：中島砦の下で集まる→雨の谷を下る→谷の出口で雨待ち→高根山の坂の松井勢→桶狭間山の本陣の義元。
  // 場所と相手は既存のピン・布陣・下知で伝え、討った瞬間に次の一行へ替える。
  // 行き先はピン、相手は赤い▼。任務に場所・距離・向き・難しい役名を重ねない。
  // 集合先は地面のピン。右上も組への合流を示し、説明を送る「進め」に見せない。
  // 11/5 専門家の見直し：右上は戦の間ずっと番号付きの一行（kaito 三1・三3）。
  // 11/6 kaito 十1：一つの目標の間は言い替えない（前は物見・入口・深手で「⑥幕の口へ進む」などに替わっていた）。
  //   集まるのは出発の数秒だけだったので、①を谷の下りとまとめ、終わりの札（goals5.js）と同じ五つにした。
  missions: [K1211 ? '①雨の谷を下り、義元の本陣へ進め' : '①組に合流し、谷の出口へ進め', '③谷の出口へ出よ',
    // 11/6 夜：共通の目標札が「先手」を「敵」に替え、「松井宗信の敵を破る」（松井の敵＝味方）と読めた。備えと書く。
    '④坂道で松井の備えを破れ', '⑧幕の前で義元の旗本を破れ', '⑨幕の口を開き、服部・毛利を通せ',
    '⑩首を持ち、来た道を通って組の旗へ戻れ'],
  missionOf: (rt) => {
    const F = rt.flags;
    let k = 0;
    if (F.victory) k = 5;
    else if (rt.phase === 'assault') {
      if (F.entered) revealName(rt, '今川義元');
      k = F.entered && F.guardOpened ? 4 : F.entered || F.roadStep >= F.road.length ? 3 : 2;
    } else if (rt.phase === 'wait') k = K1211 ? 2 : 1;   // kaito_play_1211 七：待つ任務を出さず、雨の切れ目に破る松井の備えを先に示す
    // 済んだ番号へ戻さない。
    F.missionMax = Math.max(F.missionMax || 0, k);
    return F.missionMax;
  },
  missionHeading(rt) {
    { const h = O15.heading(rt); if (h !== undefined) return h; }
    return this.missions[this.missionOf(rt)];
  },
  botBrain(b, inp, ctx) { return O15.bot(b, inp, ctx); },   // 足した段だけ。ほかは既定の動き（false）
  // 今の行き先と同じ旗持ちを示す。兵は増やさない。
  missionAlly(rt) {
    // 引き揚げは固定の谷の出口へ。歩く旗持ちを別の行き先として示さない。
    if (rt.flags.victory) return null;
    // 行軍は固定の集合ピン一つ。歩く兵を別の行き先に見せない。
    if (rt.phase === 'march' || rt.phase === 'wait') return null;
    if (rt.phase === 'brief') return null; // 集合先の地面のピン一本にそろえる。
    if (rt.phase === 'assault' && !rt.flags.victory &&
        (rt.flags.entered || this.objectiveEnemies(rt).length || this.guideMarker(rt) !== 'genpachi')) return null;
    // 歩く旗持ちは合流後も見失わない。待機中は到着で印を消す。
    if (rt.phase === 'wait' && rt.flags.scoutAtFlag && !rt.flags.scoutFighting) return null;
    const group = rt.flags.victory ? rt.flags.returnGroup : rt.hostGroup;
    const carrier = group?.stds?.[0]?.userData.carrier;
    return carrier && readyUnit(carrier) ? carrier : group?.units.find(readyUnit);
  },
  // 味方が減った時の共通の叱りを当時の言葉で（「任務の札」は画面の言葉）。
  missionDangerText: () => '組の者が減っておる。組の旗から離れるな',
  missionDangerSpeech: () => '組の者が減っておる。組の旗から離れるな！',
  missionAllyEdge: true,
  missionAllyNamed: false,
  missionAllyLabel: (rt) => rt.phase === 'brief' ? '組頭' : '組の旗持ち',
  // 移動が必要な時だけ行き先のピンを出す。
  missionDetail: () => '',
  missionTimeText: () => '',
  missionStatusMaxLength: 30,
  missionContext: '',
  missionStatusFirst: true,
  missionTimeLabel: '戦が終わる目安',
  missionPinCaption: '',
  // 合流範囲に入っても、歩く相手を見失わない。接敵時は敵を見る。
  missionFollowAlly(rt) {
    return (rt.phase === 'march' && !rt.flags.scoutFighting ||
      rt.phase === 'assault' && !rt.flags.entered && !rt.flags.victory) ? this.missionAlly(rt) : null;
  },
  // 札の二行目に距離・秒・操作の説明は出さない（kaito 10/23「テキストは一切使わない」）。退く時の見出しだけ残す。
  missionStatus(rt, text) {
    const cue = rt.hud.retreatGuide;
    if (retreatRequired(rt) || cue?.active && cue.valid) return this.retreatTaskLabel(rt, cue) || text;
    return '';
  },
  missionPin(rt) {
    const F = rt.flags;
    if (!F.victory && rt.hud.retreatGuide?.active && rt.hud.retreatGuide.valid) return null;
    { const o = O15.pin(rt); if (o !== undefined) return o; }
    const timedWait = rt.phase === 'wait' || rt.phase === 'brief' && F.briefed;
    // 集合後も同じピンを保ち、穴が満ちる円の満ち具合だけで待ち終わりを示す。
    // 敵は本人の頭上の赤い▼だけ。地面や画面端へ大きな赤いピンを浮かべない。
    // 物見との斬り合い中も、谷の出口へ向かう地面のピンは残す。
    // 敵の頭上の▼とは役割が異なり、戦いが済んだ後の行き先を見失わせない。
    const pin = F.missionPinTarget || (F.missionPinTarget = { x: 0, z: 0, r: 8, hide: 8 });
    pin.enemy = false; pin.dodge = false; pin.unit = null; pin.waiting = undefined; pin.always = false;
    pin.waitDuration = rt.phase === 'brief' ? (F.briefWaitDuration || DEPART_WAIT) : RAIN_WAIT;
    pin.area = false; pin.arrived = false; pin.progress = null; pin.arrivalProgress = null; pin.footRing = false; pin.follow = false; pin.approach = false;
    // 任務札の更新で、同じ集合ピンの到着表示を初期化しない。
    pin.key = rt.phase;
    // ⑥ 首を持って引き揚げる先：谷の出口の組の旗（雨を待った所）。
    if (F.victory) {
      if (!F.returnPin) return null;
      // 幕の内からも口を経由して戻る。到着先の旗は動かさず、途中の道だけを示す。
      const q = honjinWay(rt.army, rt.player.u, F.returnPin);
      pin.x = q.x; pin.z = q.z; pin.r = q === F.returnPin ? 7 : 1;
      pin.hide = 0; pin.always = true; pin.area = true; pin.key = 'return';
      return pin;
    }
    if (timedWait) {
      // 出発待ちも、集合判定と共通の固定地点（joinPos）を使う。
      const pos = rt.phase === 'wait' ? F.waitPos : this.squadFlagPosition(rt);
      if (!pos) return null;
      pin.x = pos.x; pin.z = pos.z; pin.r = JOIN_RADIUS; pin.hide = 0;
      pin.area = true; pin.arrived = true; pin.waiting = true; pin.always = true;
      pin.progress = this.missionWaitProgress(rt);
      return pin;
    }
    // 相手の頭上の赤い▼と、そこへ進む道のピンを保つ。
    if (rt.phase === 'assault' && !F.victory) {
      // 深手の義元から離れている間は、毛利の待機案内より先に討取りの場へ寄せる。
      if (F.yoshiDown && F.yoshimoto?.alive) {
        const p = rt.player.u, y = F.yoshimoto.pos;
        if (Math.hypot(p.pos.x - y.x, p.pos.z - y.z) > 10 ||
            Math.abs(p.pos.y - y.y) >= 3 ||
            rt.army.wallBetween(p.pos, -1, y) || rt.army.terrainBlocks(p.pos, y)) {
          const pos = honjinWay(rt.army, p, y);
          pin.x = pos.x; pin.z = pos.z; pin.r = pos === y ? 8 : 1; pin.hide = 0;
          pin.always = true; pin.area = true; pin.key = 'yoshimoto';
          return pin;
        }
      }
      const entrance = !F.entered && F.roadStep >= F.road.length ||
        F.guardOpened && !F.mouthReached && !F.koshiLeft;
      const enemy = this.missionSignTarget(rt) || this.commanderTarget(rt);
      // 遠い相手の頭上の▼だけでは、雨や幕の陰で進む先が消える（通し確認の関所3）。
      // 斬り合いの間も、幕を回る道の一点を残す。
      const destination = enemy?.pos || (F.yoshiDown && F.yoshimoto?.alive ? F.yoshimoto.pos :
        !entrance && (this.passageTaskDestination(rt) ||
          (F.entered && F.yoshimoto?.alive ? F.yoshimoto.pos : null)));
      if (destination) {
        const me = rt.player.u;
        const pos = okeEdge(rt, me, honjinWay(rt.army, me, destination));
        pin.x = pos.x; pin.z = pos.z; pin.r = 1; pin.hide = 0;
        pin.always = true; pin.area = true; pin.key = 'assault-route';
        return pin;
      }
      // 先手が退いた直後など、次の相手がまだ選ばれていなくても幕の口を示す。
      // 敵の有無で行き先を消さず、本陣へ進む道を保つ（通し確認の関所3）。
      const pos = F.honjinPin || (F.honjinPin = fieldPoint(18, -100));
      pin.x = pos.x; pin.z = pos.z; pin.r = 0; pin.hide = 0;
      pin.always = true; pin.area = true;
      return pin;
    }
    if (rt.phase === 'brief' || rt.phase === 'march') {
      const pos = rt.phase === 'march' ? F.marchPins?.[F.marchPinIndex] || this.squadFlagPosition(rt) : this.squadFlagPosition(rt);
      if (!pos) return null;
      // 道の区切りごとに一本だけ刺す。近づいたら次へ移り、歩いた結果を返す。
      if (rt.phase === 'march' && pos.key) pin.key = pos.key;
      const me = rt.player.u.pos, distance = Math.hypot(pos.x - me.x, pos.z - me.z);
      // 遠い集合先へ歩き始めた時から、同じピンの縁で近づいた分を返す。
      // 出発で行き先が替わる時だけ測り直し、引き返した分もそのまま示す。
      if (F.gatherProgressPhase !== pin.key) {
        F.gatherProgressPhase = pin.key;
        F.gatherStartDistance = Math.max(JOIN_RADIUS + 1, distance);
      }
      // 実際の集合判定をピンにも返し、中心を踏むまで歩かせない。
      // 行軍中は実際の合流と同じく、斜面や柵の向こうを到着済みにしない。
      pin.arrived = distance <= JOIN_RADIUS && (rt.phase !== 'march' ||
        Math.abs(me.y - rt.world.heightAt(pos.x, pos.z)) < 3 &&
        !rt.army.wallBetween(me, -1, pos) && !rt.army.terrainBlocks(me, pos));
      pin.arrivalProgress = pin.arrived ? 1 : Math.max(0, Math.min(.98,
        (F.gatherStartDistance - distance) / (F.gatherStartDistance - JOIN_RADIUS)));
      pin.waiting = false;
      pin.always = true;
      // 人物ではなく道の地面へ刺す。最後の一本は集合判定と同じ地点。
      pin.x = pos.x; pin.z = pos.z;
      pin.r = JOIN_RADIUS;
      // ピンは到着判定と同じ地面の一点へ。人物への話しかけの印にしない。
      pin.hide = 0; pin.waiting = false; pin.area = true;
      return pin;
    }
    const guide = rt.missionGuide, marker = guide?.marker;
    if (!marker || !guide.objective) return null;
    const ally = rt.phase === 'assault' && !F.entered && !F.victory ? this.missionAlly(rt) : null;
    const pos = ally?.pos || guide.pos;
    if (!pos) return null;
    pin.x = pos.x; pin.z = pos.z;
    pin.unit = ally;
    pin.footRing = !!ally;
    pin.r = marker.guideRadius || 8;
    pin.hide = pin.r;
    return pin;
  },
  immediateTaskChanges: true, // 見張りの接近・雨上がり・帰陣の支度を、今の札へすぐ反映する。
  // 防がれた時も、届いた本人の▼だけで接触を返す。空振りと味方には出さない。
  meleeResult(rt, enemy, result) {
    if (result === 'block' && enemy?.alive && enemy.team !== rt.player.u.team) {
      // 直前の命中の伸びを止め、今回受け止められた反応をすぐ返す。
      enemy.okeHitUntil = 0;
      enemy.okeBlockUntil = rt.t + .7;
    }
  },
  autoTargetCamera: true, // 攻撃を押した相手を倒すまで狙う（稲生と同じ）。
  steadyMeleeCamera: true, // 稲生と同じ視点を保ち、敵の選び直しで進む先を振り回さない。
  keepTaskLabel: true, // 近い敵を選んでも、組の下知と雨上がりを待つ任務を残す。
  keepDestinationTask: true, // 旗の場所の案内で、見張りを迎え撃つ下知を消さない。
  keepWaitOrderLabel: true, // 旗から少し離れても、接敵中の下知を移動の札で消さない。
  keepCombatTask: true,
  taskDetails: true, // 携帯で畳んだ任務にも、毛利を通す理由と手順を一行残す。
  keepCombatTaskHeading: true, // 接敵しても囲みを崩す目的を残す。守る操作は既存の危険札で伝える。
  singleEnemyPursuitSign: true,
  meleeApproachText: (rt) => okehazama.taskLabel(rt),
  enemyTaskLabel(rt, enemy) {
    const p = rt.player, h = rt.hud;
    if (!enemy?.alive || h.defendEnemy && !h.attackGuideEnemy) return '';
    const reach = p.meleeReach(p.weapon === 'sword' ? 'slash' : 'thrust');
    if (Math.hypot(enemy.pos.x - p.u.pos.x, enemy.pos.z - p.u.pos.z) > reach) return okehazama.meleeApproachText(rt);
    return okehazama.taskLabel(rt);
  },
  meleeApproachArrowLength: 72,
  combatTaskLabel: (rt) => (((rt.phase === 'brief' || rt.phase === 'march' || rt.phase === 'wait') && rt.flags.scoutFighting) ||
    (rt.phase === 'assault' && rt.flags.entered && !rt.flags.victory)) ? okehazama.taskLabel(rt) : '',
  passageGuideUnits: (rt) => rt.phase === 'assault' && rt.flags.entered && rt.flags.guardOpened && !rt.flags.victory ? rt.flags.nobKill : null,
  passageGuideDestination: (rt) => rt.flags.yoshimoto?.pos,
  // 囲みの敵が目前にいない時は、毛利が進む先へ寄せる案内だけを出す。
  passageTaskDestination(rt) {
    const F = rt.flags;
    return F.guardOpened && (F.mouthReached || F.koshiLeft) && !F.yoshiDown && !this.objectiveEnemies(rt).length
      ? F.nobKill?.[1]?.pos || F.yoshimoto?.pos : null;
  },
  keepTaskWithGuard: false, // 敵への案内は押せる守りの札へ集める。
  keepRescueTaskLabel: true, // 救援の印で、攻める相手や帰陣の下知を上書きしない。
  treatmentTaskGuidance: true,
  // 血が止まった後の手足の傷だけで、攻めの下知を退避へ替え続けない。
  // 歩速・攻撃への傷の影響と、出血・深手・包囲・息切れの退避は保つ。
  retreatForLimbWounds: false,
  keepWoundRetreatReason: true,
  keepRetreatReason: true,
  keepRetreatGestureReason: true, // なぞる向きだけで、敵から退く理由を消さない。
  retreatMoveGesture: true,
  // 傷の札は状態だけを伝え、退く下知は手当て・危険の案内へそろえる。
  // 11/6 専門家の見直し（九7・五3）：開いたひらがな・「矢印」の字を、当時の短い言葉と漢字へ。
  woundEffectText: (_rt, slow) => slow ? '手負いで足が重い' : '手負いで腕が利かぬ',
  compactWaitGuard: true, // 横持ちの携帯は既存の固定釦を使い、地面を追う位置指定を外す。
  duelStanceText: '敵将と斬り合い',
  waitGuardActionText: '組と槍をそろえる',
  waitGuardHint: () => '組と槍をそろえて突け',
  releaseGuardForAttack: true, // 打ち終わりは構えの長押しを解き、突く操作へ渡す。
  // 深手の義元は毛利が討つ。本人へ寄る輪と攻撃の手ほどきだけを外す。
  // 周りの旗本への案内、義元の当たり、毛利が寄せる判定は保つ。
  enemyGuideAllowed: (rt, enemy) => !(rt.flags.yoshiDown && enemy === rt.flags.yoshimoto),
  meleeGuide: (rt, enemy) => !(rt.flags.yoshiDown && enemy === rt.flags.yoshimoto),
  // 届く相手が打ち終わった時だけ反撃を教える。兵の攻撃や任務の判定は変えない。
  attackOpening(rt, enemy) {
    const P = rt.player, u = P.u;
    if (!this.meleeGuide(rt, enemy) || rt.phase === 'brief' || !readyUnit(enemy) || enemy.atk || enemy.swing && !enemy.swing.done ||
        Math.abs(enemy.pos.y - u.pos.y) > 1.5 ||
        Math.hypot(enemy.pos.x - u.pos.x, enemy.pos.z - u.pos.z) > P.meleeReach(P.weapon === 'sword' ? 'slash' : 'thrust')) return false;
    // ほかの敵が本人へ打ち込む時は、構えを続ける。
    for (const e of rt.army.units) {
      if (e.team === u.team || !readyUnit(e)) continue;
      if ((e.atk?.target === u || e.swing?.target === u && !e.swing.done) &&
          Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z) < 4.5) return false;
    }
    return true;
  },
  // 救援を先に示す。義元が深手なら、任せる相手の毛利も実際の姿で示す。
  guardGuideTarget(rt) {
    if (retreatRequired(rt)) return null;
    const rescue = rescueTarget(rt);
    if (rescue) return rescue;
    const mor = rt.flags.nobKill?.[1];
    if (!rt.flags.yoshiDown || rt.flags.victory || !mor || !readyUnit(mor)) return null;
    const p = rt.player.u.pos;
    const y = rt.flags.yoshimoto?.pos;
    if (!y || Math.hypot(p.x - y.x, p.z - y.z) > 12 ||
        rt.army.wallBetween(p, -1, y) || rt.army.terrainBlocks(p, y)) return null;
    return Math.hypot(mor.pos.x - p.x, mor.pos.z - p.z) <= 12 &&
      !rt.army.wallBetween(p, -1, mor.pos) && sightPoint(rt, mor.pos) ? mor : null;
  },
  guardGuideAllowed(rt) { return !!this.guardGuideTarget(rt); },
  // 敵が去っても長押しだけで守る札を残さず、組の旗への案内へ戻す。
  waitGuardAllowed(rt, enemy) {
    const p = rt.player.u;
    return !!enemy && readyUnit(enemy) && enemy.team !== p.team &&
      Math.abs(enemy.pos.y - p.pos.y) < 1.5 &&
      Math.hypot(enemy.pos.x - p.pos.x, enemy.pos.z - p.pos.z) < this.nearThreatRange &&
      !rt.army.wallBetween(p.pos, -1, enemy.pos);
  },
  guardLabel: (rt, u) => u === rescueTarget(rt) ? '手負いの者を守る' : u === rt.flags.nobKill?.[1] ? '毛利新介を守る' : 'この者を守る',
  guardStartText: '組のそばで守る',
  guardWaitText: '組のそばで守る',
  // 携帯でも守る本人の姿と敵の槍を隠さない。印だけ縮め、守る判定は保つ。
  compactGuardGuide: true,
  // 敵の現在地へは矢印を向けない。味方の旗と、固定した幕の入口だけを案内する。
  guideMarker(rt) {
    const F = rt.flags;
    if (F.ending) return null;
    if (F.victory) return 'genpachi';
    if (rt.phase === 'wait') return 'wait';
    if (rt.phase !== 'assault') return 'genpachi';
    if ((!F.entered && F.roadStep >= F.road.length) ||
        (F.guardOpened && !F.mouthReached && !F.koshiLeft)) return 'honjin';
    // 戦う段には集合先を残さず、相手の頭上の赤い▼だけを示す。
    return null;
  },
  // 最初の集合先も地面へ固定し、組頭の歩みでピンと到着判定を動かさない。
  squadFlagPosition(rt) {
    if (rt.phase === 'brief') {
      const F = rt.flags, pos = F.genpachi?.pos;
      if (!pos) return null;
      if (!F.joinPos) {
        // 武者の体へ潜り込ませず、出発位置から見た手前の空き地を集合先にする。
        const start = SH.flip ? okehazama.spawn : this.spawn, dx = start.x - pos.x, dz = start.z - pos.z;
        // 集合範囲ごと隊列の手前へ置き、輪の中へ入る前に兵へぶつからせない。
        const distance = Math.hypot(dx, dz), step = Math.min(JOIN_RADIUS + 1, distance * .5);
        const x = pos.x + (distance ? dx / distance * step : 0);
        const z = pos.z + (distance ? dz / distance * step : 0);
        F.joinPos = { x, y: rt.world.heightAt(x, z), z };
      }
      return F.joinPos;
    }
    if (rt.phase === 'march') return rt.flags.marchPinPos || rt.flags.marchGoal;
    if (rt.phase === 'wait') {
      const marker = rt.markers.find((m) => m.id === 'wait');
      return typeof marker?.pos === 'function' ? marker.pos() : marker?.pos;
    }
    const g = rt.hostGroup, carrier = g?.stds?.[0]?.userData.carrier;
    return carrier?.alive ? carrier.pos : g?.units.find(readyUnit)?.pos || null;
  },
  squadFlagDistance(rt) {
    const at = this.squadFlagPosition(rt);
    const p = shPos(rt);
    return at ? Math.hypot(at.x - p.x, at.z - p.z) : Infinity;
  },
  // ピンのそばで到着。中心への視線を追加条件にしない。
  // 槍や柵の判定が中心との間にあっても、集合をやり直させない。
  squadFlagReached(rt) {
    return this.squadFlagDistance(rt) <= JOIN_RADIUS;
  },
  // kaito_play_1211 三十六・十九：谷を下る段（①組に合流し、谷の出口へ）のまま、坂の松井・本陣の坂の備と五分も斬り合い、任務が変わらなかった
  //   （描かずの流し reports/k1211oke_b.txt：30m 内の今川 20〜55 人・組は本人を待って止まる）。本人が今川の備えと斬り合ったら、そこを谷の出口と見なして
  //   雨待ちからかかれへ進める（谷の物見・林の鉄砲衆の場面は除く）。本人が戦っている時だけで、何もしないで進む事は無い。
  k1211Engaged(rt, me) {
    const F = rt.flags;
    if (rt.phase !== "march" || rt.t - (F.marchBegan ?? rt.t) < 40) return false;
    const skip = /今川の物見|今川の鉄砲衆|今川の先手の槍組/;
    let n = 0;
    const team = rt.player.u.team;
    for (const u of rt.army.units) {
      if (!u.alive || u.gone || u.fleeing || u.team === team || skip.test(u.group?.name || "")) continue;
      if (Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 22 && ++n >= 6) return true;
    }
    return false;
  },
  // kaito_play_1211 四十一・四十二：囲みが開いても義元へ寄るのは馬廻（F.nob）だけで、組の者は義元を攻めず、そばの井伊直盛も動かなかった。
  //   囲みが開いたら、組の者も義元を狙って一斉に寄せ、井伊の備えは御屋形様を守りに幕の前へ駆け戻る（?k1211oke=0 で前）
  k1211Rush(rt, y) {
    const F = rt.flags;
    if (!y?.alive) return;
    // 三十九：義元の手前で兵が歩いてのろのろ寄った。組も馬廻も駆け足で（speed 1.6 以上で走りになる・army_groups.js）
    for (const g of [...(F.cols || []), ...(F.attackers || [])]) {
      if (!g.count || g.routed) continue;
      g.guard = false; g.order = "attack"; g.focus = y; g.seekRange = 36; g.aggro = 18; g.noRout = true;
      g.noRun = false; g.speed = Math.max(g.speed || 0, 2.6);
    }
    let said = false;
    for (const g of F.enemies || []) {
      if (!/井伊/.test(g.name || "") || !g.count || g.routed) continue;
      g.guard = false; g.order = "move"; g.dest = { x: y.pos.x, z: y.pos.z + 3 }; g.seekRange = 30; g.aggro = 20; g.noRout = true;
      g.onArrive = (q) => { if (q.order === "move") q.order = "attack"; };
      const nao = g.units.find((u) => u.alive && u.name === "井伊直盛");
      if (nao && !said) { said = true; rt.say("井伊直盛", "御屋形様を守れ！　幕の前へ戻れ！", 3); }
    }
    rt.after(2.5, () => { if (!rt.over && !F.ending && y.alive) localSay(rt, rt.hostGroup, "組頭", "義元じゃ！　あの輿へかかれ！", 3); });
  },
  // 下知は一度に一つ。合流・追従・待機を、今の目印とそろえる。
  squadOrder(rt, fighting = rt.flags.scoutFighting) {
    const F = rt.flags;
    const reached = !!F.scoutAtFlag;
    const retreat = this.retreatTaskLabel(rt, rt.hud.retreatGuide);
    if (retreat) return retreat;
    if (rt.phase === 'brief') return F.briefed ? '組の旗のそばで槍を揃えよ' :'組の旗のそばへ行け';
    if (fighting && this.squadFlagDistance(rt) > 12) return '組の旗のそばへ戻れ';
    if (fighting) return this.enemyOrder(rt, F.scoutEnemy);
    if (rt.phase === 'march') {
      if (this.squadFlagDistance(rt) > 12) return '谷の出口の組の旗へ進め';
      return rt.hostGroup?.arrived ? '組の旗のそばで槍を構えよ' : '谷の出口の組の旗へ進め';
    }
    if (F.kakare) return '坂道で松井宗信の先手を破れ';
    if (!reached) return '組の旗のそばへ戻れ';
    return '雨に紛れ、松井の備えへ寄せよ';
  },
  // どの札に出ても右上と同じ番号の目標だけ（説明・人数・操作の字を足さない）。
  taskLabel(rt) {
    return this.missionHeading(rt);
  },
  waitOrderLabel(rt) {
    return rt.phase === 'wait' ? this.missionHeading(rt) : '';
  },
  waitTravelLabel: () => '組の旗へ戻れ',
  // 囲みを崩した後は、誰を通すのかと、次に何が起きるのかを一行で残す。
  taskDetail(rt, title, progress) {
    const F = rt.flags;
    // 退避や手当ての見出しに、進軍の説明を混ぜない。帰陣中も傷を先に案内する。
    const cue = rt.hud.retreatGuide;
    if (cue?.active && cue.valid && cue.treatment) {
      if (rt.player.mounted) return '馬を下り、組の後ろで傷を縛れ';
      if (rt.player.treatmentReady) return '傷を縛って血を止めよ';
      if (rt.player.treatmentNext > rt.t) return '組の後ろで息を整えよ';
      return '組の後ろまで下がれ';
    }
    if (retreatRequired(rt) || cue?.active && cue.valid)
      return '組の後ろへ下がれ';
    if (rt.dodgeGuide) return '組のそばへ戻れ';
    if (F.victory) return progress;
    if ((rt.phase === 'march' || rt.phase === 'wait') && F.scoutFighting)
      return '';
    // 目前の操作が出る時は、別の進軍指示を下へ足さない。
    if (rt.hud.approachGuideEnemy?.alive || rt.hud.defendEnemy?.alive || rt.guideEnemyShown) return '';
    if (rt.phase === 'assault' && this.objectiveEnemies(rt).length) return '';
    if (rt.phase === 'assault' && !F.entered) return '組の旗に続き、義元の幕の口へ進め';
    if (rt.phase !== 'assault' || !F.guardOpened || F.victory) return '';
    if (F.yoshiDown) return '義元は深手。毛利新介に任せよ';
    // 退き口では見出しの敵・矢印への案内を優先し、別の進軍指示を重ねない。
    if (F.koshiLeft) return '';
    return '';
  },
  // 義元討取り後はこの戦の追い討ち・合流で締める。共通の八分で帰陣を失敗にしない。
  // 12/25 g1225kj：帰陣で百二十秒たっても何もしていない人は待たない（下の returnStep の逃げ道が働かないので、共通の打ち切り pacingCap へ任せる。前はここで永久に待つ）
  pacingWait: (rt) => !!rt.flags.ending || !!rt.flags.victory && !(K1225KJ && !SH.flip && rt.flags.homeAct === false && rt.t - rt.flags.returnT > 120),
  compactIntro: true,
  introTaskFirst: true,
  introName: '桶狭間（おけはざま）の戦い',
  introPeopleFolded: true,
  introPeople: [
    { id: '信長', name: '織田信長（おだ のぶなが）', note: '尾張の大名。二十七歳。あなたの組が仕える殿。' },
    { id: '義元', name: '今川義元（いまがわ よしもと）', note: '駿河・遠江・三河の大名。桶狭間山の本陣で昼の休みをとる。' },
    { id: '桶狭間', name: '桶狭間（おけはざま）', note: '尾張の南。丘と谷が入り組み、深田が点在する。' },
  ],
  // 11/6 critic60（十二1）：札は二万五千、上の棒は六千で、どちらが本当か分からなかった。棒は桶狭間山の本陣の周りの数。札にも並べて書く。
  introSides: { a: '織田（おだ）の軍 約２千人', b: '今川（いまがわ）の軍 約２万５千人（桶狭間山の本陣の周り 約６千人）' },
  introText: '丸根・鷲津の砦が落ちた昼。信長は中島の砦を出て、今川の本陣へ向かう。',
  prelude: false,   // 奇襲の戦は溜めない（prelude.js）
  // 組頭の旗のすぐ後ろから出る。谷の行軍と本陣の位置は保つ。
  // 身の回りの当時の場（timeslip_field.js）。永禄三年五月十九日は今の六月半ば・梅雨。
  // 昼の急な大雨（『信長公記』の石氷・楠の倒木）で、谷の道はぬかるみ、水たまりと折れた枝が散る。
  // 田楽狭間へ攻め上る道筋ほど、倒れた槍・今川方の旗・脱げた陣笠が多い。
  timeslip: {
    wet: 1, dust: 0.15, trample: 0.45, debris: 1.4, arrows: 0.4, branches: 0.07, poolDim: 0.5,   // 11/21 cloud-19（③天王寺へ）：踏み荒らし・倒れた物を寄せる
    grass: 0x74845a, grassTints: [0xb1ba93, 0x8f9d77, 0xa5ad85], grassH: 0.78, tallGrass: 1,
    crushedGrass: true,
    flagColors: [0xe8e4d8, 0x1e1c1a, 0x8a2a22],
    fights: [...[[-12, -30], [-8, -46], [18, -80], [18, -100], [HONJIN.x, HONJIN.z]].map(([x, z]) => [fieldX(x, z), fieldZ(x, z), 34]), [fieldX(-44, -10), fieldZ(-44, -10), 24]],
  },
  // 稲生の標準（kaito 10/23）：小地図・足元の輪・浮かぶ字の札を出さず、行き先のピン・敵の頭上の▼・右上の任務一行に絞る。
  noControlsHelp: true,   // 操作の字は尾張の戦で覚える。この戦では出さない
  noFieldMap: true,
  // 11/6 kaito 九3：両軍の今の兵の数を上の棒で戦の間ずっと出す（前は始まりの四秒と危ない時だけで、戦の大半は数が見えなかった）。
  hideArmyPeek: false,
  foeMarks: true,
  enemyTriangleSigns: true,
  // 攻め上る始めの一分は、坂の上の林と今川の陣幕が画面の上に入るよう、目線を少し上げる。
  // 下を向いたままだと、上りの坂で画面がぬかるみの地面だけになっていた（10/28 採点）。
  // 携帯の横持ちでは野の視点が本人の上二・八歩に固定され、最後に胴へ向け直すので、上の目線の補正だけでは上りの坂がぬかるみの地面だけになる（10/28 25秒で俯角16度）。
  // 攻め上る始めの一分だけ肩越しの高さを本人の上一・九歩まで下げ、坂の上の林・家・陣幕を画面の上に入れる。一分を過ぎたら五秒かけて元の高さへ戻す。
  clampCamera(rt, pos) {
    const P = rt.player, u = P?.u, t = rt.army?.time || 0;
    if (!u?.alive || rt.over || rt.game?.photo || rt._rts?.on || P.fpK >= .5 || P.cine || P.mounted) return;
    void t;
    const cap = u.pos.y + 1.9;   // 時間で高さを変えない（kaito 11/2 T：カメラを一つの形に）
    if (pos.y > cap) pos.y = cap;
  },
  frameCamera(rt, pos, look) {
    const P = rt.player;
    if (!look || rt.over || rt.game?.photo || rt._rts?.on || P.fpK >= .5 || P.cine) return;
    const span = Math.hypot(look.x - pos.x, look.z - pos.z);
    look.y = Math.max(look.y, pos.y - span * .1);
  },
  spawn: { ...fieldPoint(-24, 30), heading: Math.PI + FIELD_TURN },
  shingun: { weather: { time: 'storm', rain: 1, keep: true } },   // 12/08 kaito 進軍の序：中島の砦を出て、豪雨の中を隊列で谷へ進む（march_prologue.js）
  // 12/07 クラウドる K781（kaito「布陣図を変えるだけでなく実際の戦も変える」）：左右の翼（sayu_army.js）は、信長の突撃を坂で受けた今川の先手（松井宗信・井伊直盛）を先に。
  //   鷲津の朝比奈・鳴海の岡部・大高の松平元康は城・砦に籠もって出なかった（docs/fujin/okehazama.md）ので斬り合わせず二線に
  sayu: {
    first: /松井|井伊/,
    still: (name) => /朝比奈|岡部|元康|鷲津|鳴海|大高/.test(name),
  },
  marchIn: false,   // K474（11/21 cloud-23「bot が進軍の段を抜けられない」）：桶狭間は始めから組と雨の谷を下る行軍の段がある。自動の進軍で本人を下げると組が本人を待って止まるので使わない
  lordSpawn: { ...fieldPoint(-44, 8), heading: Math.PI + FIELD_TURN },
  lordAt: { ...fieldPoint(-44, 2), r: 16, why: '谷の馬廻の後ろ（接近路の細かな位置は推定）' },
  civilianCrowd: { bounds: CIVILIAN_BOUNDS, bands: CIVILIAN_BANDS },
  // 周りの槍を一律に縮めず、近い長柄だけ既存の遮蔽処理で避ける。
  nearSpearFade: false,
  // 前へ寄せた乱戦も、一人を遠近両方の束へ重ねて送らない。人数・影・押し合いは保つ。
  singleSoldierLOD: true,
  // カメラの周囲という理由だけで槍を消さない。実際に視線を塞ぐ柄だけを避ける。
  nearLongWeaponRadius: 0,
  nearSpearBatchRadius: 10, // 視線から避けた味方の槍を、別の描画の束に残さない。
  keepPlayerWeapon: true,
  // 持ち主から離れた落ち槍も拾う。坂や馬上で視線を横切る間だけ避ける。
  nearGroundSpearRadius: 10,
  // 騎馬の足もとより後ろへ張り出す籠も、近い視点では背の装具だけ避ける。
  nearHoroRadius: 12,
  nearHoroHide: true,
  // 布だけ消すと竹籠が露出する。別部品は装具ごと避け、一体の姿は布も保つ。
  nearHoroWhole: true,
  // 軍勢の一覧にいない使番も、目の前を塞ぐ時だけ人馬ごと避ける。
  nearCourierHoroHide: true,
  nearCourierHoroWhole: true,
  // 胴と一体の母衣は、視線を塞ぐ間だけ人ごと避ける。空の籠や具足を宙に残さない。
  nearHoroMergedFadeRadius: 4.5,
  nearHoroMergedWhole: true,
  nearAllyFadeLevel: 1,
  distanceUnit: 'ken',
  // 距離だけで下知を消さず、帰る旗への合流・その場の待機を読み分ける。
  keepFlagTravelTask: true,
  flagTravelLabel: (_rt, title) => title,
  // 画面外の旗も、ほかの距離表示と同じ「間」で旗そのものまでを示す。
  edgeDestinationCaption: (rt, _marker, distance) =>
    `${rt.flags.pursuitDone ? '帰る組の旗' : '組の旗'}まで 約${jpNum(Math.max(1, Math.round(distance / 1.82)))}間`,
  actionableThreats: true,
  compactThreats: true,
  // 小さな案内で兵と槍先を空ける。印の広さだけ替え、到着・回避の判定は保つ。
  compactFieldGuides: true,
  compactCombatGuides: true,
  // 共通の小さな足元の輪で本人を示し、甲冑を白い人体図で覆わない。
  hidePlayerSign: true, // 11/6：足もとの白い輪は写真に無い作り物の印（稲生と同じ）。肩越しで本人は見える
  playerFootSignOnly: true,
  compactPlayerSign: true,
  playerSignScale: 0.55,
  playerSignMinScale: 0.55,
  // ねらう一人は共通の太い囲みと刀で示す。
  teamSignsOnly: false,
  noUnitContrast: true,
  // 間引いた骨の位置を案内に使わず、現在の足元へ敵の印を合わせる。
  positionPersonGuide: true,
  enemyFrameAtPosition: true,
  // 共通の足元の印を使い、相手の胴と手足を空ける。
  enemyCornerSign: false,
  // 呼び名は既存の任務札へまとめ、相手の頭上には重ねない。
  enemySignOnly: true,
  enemySwordSign: true,
  nearbyTeamSignScale: .7, // 近い兵の刀印も、笠の上で読める大きさにそろえる。
  meleeHitFeedback: false, // 命中は本人の赤い▼の伸びと赤の減りだけで返す。
  compactApproachGuide: true,
  compactTreatmentSign: true,
  floorArrowMaxPixels: 48,
  // 大きな地面の輪と太い囲みで、足運びや具足を隠さない。
  compactFloorGuides: true,
  enemyFootRingRadius: 0.45,
  enemyFootSignOnly: true,
  transientCombatOrders: false,
  edgeCombatOrders: false,
  nearbyEnemySignLimit: 3,
  // 所属・間合い・命中の形は残し、笠を覆う印の面積を抑える。
  foeSignScale: 0.82,
  groundCombatMarkers: true,
  // 守備・待機の呼び出しが大輪を指定しても、既存の上限付きの足元の輪へそろえる。
  smallTaskAreas: true,
  smallRetreatAreas: true,
  taskAreaFootRing: true,
  // 高い旗の頭へ印を浮かせず、旗持ちの足元を行き先にする。
  groundFlagGuides: true,
  destinationPin: true,
  // 遠い陣旗へ大きな矢印を重ねず、次に歩く床へ小さな印を置く。
  groundAdvanceGuides: true,
  directionalDestinationArrow: true,
  compactDodgeGuide: true,
  // 矢よけの線も足元の短い一本にし、兵の胴や槍を横切らない。
  shortDodgeArrow: true,
  // 退避は足元の短い矢印で示す。長い点線で兵の胴や槍を横切らない。
  singleRetreatArrow: true,
  retreatArrowLength: 40,
  damageRetreatText: '組の後ろへ下がれ',
  retreatMoveLabel: '組の後ろへ下がれ',
  retreatDestinationLabel: () => '組の後ろへ下がれ',
  retreatTaskLabel(rt, cue) {
    if (!(retreatRequired(rt) || cue?.active && cue.valid)) return '';
    if (!cue?.active || !cue.valid) return '組の後ろへ下がる';
    const left = Math.max(0, Math.ceil(Math.hypot(cue.x - rt.player.u.pos.x, cue.z - rt.player.u.pos.z) - cue.radius));
    return left > 0 ? '組の後ろへ下がる' : this.retreatGuideLabel(rt, true);
  },
  // 仮の退避先を組旗と呼ばず、画面の外でも退く理由を残す。
  keepDodgeGuideLabel: true,
  compactDestinationSign: true,
  compactDestinationArea: true,
  compactTravelArrow: true,
  // 組旗への線が味方の胴を横切らないよう、足元から短い一本だけ残す。
  guideArrowLength: 40,
  // 退避と手当ては別の描き口も通る。そちらも足元の短い線へそろえる。
  swipeArrowLength: 72,
  directionArrowLength: 72,
  subtleTargetFrames: true,
  compactFlagFrames: true, // 隊旗は短い四隅だけ示し、縦長の輪で兵を囲まない。
  // 実物の布が見える時だけ囲む。隠れた旗は既存の方向案内へ渡す。
  visibleFlagGuides: true,
  // 退く案内は共通の地面の輪と短い矢印を使い、兵を横切る長い線を出さない。
  compactRescueGuide: true,
  compactRetreatSign: true, // 退く床の旗と矢印で、目の前の敵の胴・槍を隠さない。
  compactRetreatArea: true, // 近い退避先も画面上の小さな輪に収める。
  treatmentCrossSign: true,
  treatmentApproachLabel: '組の後ろで傷を縛れ',
  // 移動しただけでは血は止まらない。馬上では先に下馬を案内する。
  treatmentMoveCaption: (rt) => rt.player.mounted ? '馬を下りて傷を縛れ' : '組の後ろで傷を縛れ',
  dismountActionLabel: '馬を下りる',
  treatmentGuideLabel(rt, cue) {
    const p = rt.player;
    if (p.mounted) return '馬を下りて傷を縛れ';
    if (p.treatmentReady) return p.treating ? '傷を縛っておる' : '傷を縛って血を止めよ';
    if (!cue?.valid) return '組の後ろで傷を縛れ';
    if (Math.hypot(cue.x - p.u.pos.x, cue.z - p.u.pos.z) >= cue.radius)
      return this.treatmentApproachLabel;
    if (p.treatmentNext > rt.t) return '息を整えよ';
    return '止まって傷を縛れ';
  },
  dodgeLabel: (_rt, direction, rain) => direction || (rain ? '矢を避けよ' : '敵から離れよ'),
  // 回避先は実物の隊旗ではない。任務札と地面の案内で同じ動きを伝える。
  dodgeGuideLabel: (_rt, arrived, rain) => arrived ? '組のそばへ戻る' : rain ? '矢を避けて下がる' : '下がる',
  // 矢の回避は専用の入口へ渡し、この戦の指図を保つ。
  rainDodgeGuideLabel(rt, arrived) { return this.dodgeGuideLabel(rt, arrived, true); },
  escapePlaceLabel: (_rt, _rain, side) => `${side}へ避けよ！`,
  dodgeTurnLabel: (_rt, right) => `${right ? '右' : '左'}を向け`,
  // 初陣の斬り合いを見回す練習で止めない。方向は端の矢印で伝える。
  dodgeTurnDuration: 0,
  pauseTurnPractice: false,
  retreatGuideLabel(rt, reached) {
    // 退避先は安全な味方の後ろ。実際の組旗とは限らない。
    if (!reached) return '組の後ろへ下がれ';
    if (rt.player.u.wounds?.bleed > 0.0001) return '止まって傷を縛れ';
    if (rt.player.u.hp < rt.player.u.maxHp * 0.3) return '組のそばへ寄れ';
    if (rt.player.u.mobbed) return '組のそばへ寄れ';
    if (rt.player.sta < 20) return 'ここで息を整えよ';
    return '組と槍をそろえよ';
  },
  nearThreatWarning: true,
  nearThreatRange: 6,
  // 別の味方と戦う遠い兵で「構えて防げ」を出し続けない。射矢の警告は保つ。
  meleeThreatRange: 4.5,
  meleeThreatHeight: 1.5,
  rearThreatFrame: true,
  rearAdviceView: true, // 後ろから打たれた声も、方角の札と同じ視点で伝える。
  avoidWaymarkThreats: true,
  reserveCombatCues: true,
  readableLogEntry: true,
  // 横の大旗を避ける。体や当たりは動かさず、既存の描画処理だけを使う。
  nearFlagFadeRadius: 6,
  fadeCloseStandards: true,
  fadeCloseStandardFrame: true, // 手前の味方の隊旗は布・横木・竿を一緒に透かす。
  // 顔・笠・胴を別々に透かさず、目が体に入る時だけ兵を描く間避ける。
  // 肩越しの近景でも顔や騎手が画面の脇を覆う前に、描く間だけ全身を避ける。
  nearAllyFadeRadius: 2.8,
  nearAllySightWidth: 1.8, // 槍を出す両腕と背の金旗まで、既存の視線よけで空ける。
  nearAllyHorseFade: true,
  nearAllySolidBody: true,
  // 自分を塞ぐ人馬は描く間だけ全身を避け、透けた武者を重ねない。
  nearAllyWholeOcclusion: true,
  // 11/1 merge_1101d：共通の一太刀五割・六割（kaito 11/1 C）はそのまま、この戦だけ刃の一太刀を0.6倍に（刃の後の間は meleeGrace。bot が一太刀・続けての太刀で倒れて負けた）
  cutFloor: 0.6,
  playerTaken: 0.65,   // 11/16 owner-1：義元の本陣の段（9/10）で足軽の一突き30を四度受けて倒れた（act bot 二度）。無料の最初の戦なので軽く
  world: {
    playerAtkMax: 2,   // 11/16 owner-1：本人へ同時に打ち込むのは二人まで（森部と同じ。見回りの act bot が375秒で侍と足軽に囲まれ倒れた）
    drawTimeUnitParts: true,   // 11/16 owner-1：近い味方を避けた時に柄だけが宙に残った（森部と同じく槍も持ち主と同じ束で描く）
    noboriSam: true,   // 11/16 owner-1：槍の林だけで幟が画に無かった。名の無い徒の侍も幟を負う（森部・稲葉山と同じ）
    noboriBand: 2, blockForm: true,   // 11/14 K292・K297（司令塔：本の見開きの「厚い塊＋家の色の旗の林」）：無名の足軽・鉄砲の二人に一人を幟に・備を厚い四角の塊に（クラウドC）
    noFake: true,   // 11/13 K285（kaito「本物の兵しか映したらいけない」）：絵だけの兵（addDistantArmy・addClash・陣立ての軽い備）を作らない。映る兵は全員 戦の中の本物
    // 豪雨で火縄が湿った鉄砲衆と、かかれ前の備えは、本人が近くても撃たせない。
    strictFireOrders: true,
    yieldAlliedFoot: true, // 徒歩でも進む先の味方が肩を引き、敵までの通り道を空ける。
    allyPersonalSpace: 1.5, // 自分の肩の周りを空け、同じ姿の味方に埋もれない。
    // 既存の近景十八人の足合わせと、間引いた槍の肩避けを使う。
    // 攻撃・移動・当たりの時計はそのまま、腰の踏み込みを足裏で受ける。
    meleeGroundedFeet: true,
    // 根元だけでなく、骨の腰・胸と手足も泥へ落ち着かせる。
    // 既存の接地処理を使い、倒れ切った姿はそのまま使い回す。
    terrainContactFalls: true,
    settleFallenBody: true,
    settleFallenLimbs: true,
    livingSpearHedge: true,
    rearSpearSupport: true,
    // 既存の軍勢を霞の手前へつなぐ。描画する兵の上限は保つ。
    battleViewDistance: 140,
    // 雨雲からの回り込みを戻し、笠の下の顔と黒漆の小札を読み取れるようにする。
    overcastFillScale: 1.5, dayBounce: 1.25,   // 11/12 MB二（battle_queue「兵の見た目」①・金ヶ崎と同じ値。1.25 では背を向けた兵がまだ黒かった）：雨の曇りで兵が黒い塊に見えた。曇りの補光を上げ、具足の色と顔が読めるように（0.9→1.25）
    // 三列の押し合いでも肩を重ねず、倒れた兵の周りは歩いてよける。
    meleeBodySpace: 1.25,
    // 長柄足軽全員に同じ幟を立てず、組旗・隊旗・名のある将は保つ（割合は復元）。
    ordinaryFlagStride: 3,
    avoidFallenBodies: true,
    longHoro: 'round',
    // 雨上がりの湿った谷を、少しの戦塵で白い壁にしない。局所の煙や泥はねは残す。
    smokeFogFloor: 110,
    // 矢の線と落下点の影を土の色へなじませる。弓兵と実際の当たりは保つ。
    naturalArrowRain: true,
    // 数本の矢が落ちるだけで、田や土を大きな黒い池に見せない。
    // 回避の札・一本ごとの影と当たりは共通の仕組みに任せる。
    arrowRainAreaShadow: false,
    // 土の上に競技場のような縞の輪を敷かず、矢の影・警告・回避先で伝える。
    arrowRainGroundCue: false,
    // 少数の弓兵から数十本を増やさず、外れ矢を本陣前へ積み重ねない。
    // 飛ぶ矢と兵・幕・柵への当たりは既存の仕組みを保つ。
    arrowRainPerBow: 1,
    noGroundArrows: true,
    // 本人に当たらない味方の矢で、組を離れる案内を出さない。
    enemyArrowWarnings: true,
    // 雨空の強い散乱光でも、草の房だけが黄色く光らないよう地面の緑へ寄せる。
    tuftTint: 0x67794f,
    // 足もとで弾ける雨の跳ね。ぬかるみに白い冠が開いて見える大きさ。
    rainSplashScale: 0.8,
    // 雨中の色と遠景の霞だけを調整し、遠い兵の細部を描く範囲は広げない。
    rainFogLift: 12,
    // 空間内の雨だけで奥行きを出し、人物の輪郭を白い線で覆わない。
    // 11/6：描いて遊ぶと谷の下りで雨筋が見えなかった。石氷を投げ打つ豪雨と分かる濃さへ。
    // 11/6 fixc0823：描いて遊んでもまだ雨筋が見えにくかった。共通の上限（0.6）まで濃く。
    rainOpacity: 0.45,
    // 坂の岩を土へ埋め、黒い穴に見える削った頂と板状の接地影を避ける。
    // 岩と根元の草は、既存の丸い岩・曲がる葉を設営時に使い回す。
    groundedSlopeRocks: true,
    // K087 司令塔 11/13：本陣の坂で、落ちた長柄が平らに寝かされ坂の下側が宙へ斜めに突き出た。比叡山・岩村と同じく穂先と石突の高さで坂へ寝かせる
    slopeLitter: true, longitudinalSpearFalls: true,
    // 歩く高さの補間と描く三角形の差で岩が浮かないよう、実際の土の面へ据える。
    // 回転した腹と縁も斜面へ埋める。既存の設営処理だけを使い、毎コマは調べない。
    rockDrawGround: true,
    rockSlopeContact: true,
    curvedRockTufts: true,
    // 谷の低い白帯は地面の切れ目に見える。豪雨と遠景の霞だけで見通しを表す。
    groundMistScale: 0,
    // 尾張の丘陵の上に、共通の高山の白い稜線を大きく重ねない。
    mountainScale: 0.35,
    // 肩越しの視界を塞ぐ幹を細くし、近づく手前から網目に透かす。
    treeTrunkScale: 0.65,
    nearTreeFadeRadius: 5,
    branchTrees: true,
    // 11/1 点付け（木・草が板の切り絵）：折った葉の板を上下に組む松・雑木（branchFoliage）は、肩越しのすぐ上で平たい棚の切り絵に見えた。
    //   松・雑木は共通の葉房の樹冠（墨俣・三方ヶ原と同じ作り）へ戻し、雨の谷の林は写真の葉房の杉を主にする（推定：尾張の丘陵の杉・檜の植林と松の混ざり）。
    //   本数・置き場所の抽選回数・当たりは変えない。値は累積の境目。
    // 11/6 critic60：本陣のまわりの雑木（葉房の広がる型）が南の島のソテツ・ヤシに見えた。尾張の丘は杉・檜と松に寄せる。
    treeMix: { sugi: 0.55, matsu: 1 },
    // 杉は外へ垂れる専用の枝葉、松・雑木は折った房。縦長の葉の板を避ける。
    // 既存の型と材質を林全体で使い回し、幹・兵の配置や当たりは保つ。
    cedarBoughs: true,
    // 斜めに垂れた枝房を上下へ散らし、垂直の板と水平な棚を避ける。
    // 面数と株数を増やさず、近景と遠景で枝の傾きをそろえる。
    cedarBoughPitch: 0.72,
    // 同じ葉房を横へ広げ、段の間から裸の幹だけが目立つ隙間を減らす。
    cedarBoughWidth: 1.18,
    // 高画質の杉は透明な余白を送らず、遠景の葉だけ艶の計算を省く。
    lightCedarFoliage: true,
    // 高画質で杉全体を縦長の三枚板へ戻さず、近景・遠景とも既存の枝房を使う。
    nearCedarBranches: true,
    foldedNeedleCards: true,
    // 低画質でも杉の枝の段を残す。形は少数の型を林全体で使い回す。
    layeredNeedles: true,
    // 既存の枝先のばらつきを使い、杉の輪郭を円錐の段だけにしない。
    raggedNeedles: true,
    softFarNeedles: true,
    // 杉の揃った裾と、松・雑木の丸い房を崩す。木の数と頂点数は増やさない。
    brokenNeedleTiers: true,
    unevenCrowns: true,
    raggedPineCrowns: true,
    // 遠い雑木の重複した頂点もそろえて動かし、樹冠の面を裂かない。
    closedFarCrowns: true,
    seed: 3,
    noticeRepeatGap: 30,
    // 実寸で置いた外周の砦にも歩いて入れる。既定の176mでは梯子の前で本陣側へ戻される。
    // 地面を足した範囲に収め、近景の地面や戦う兵は増やさない。
    moveLim: 4500,
    playerBounds: { minX: -4490, maxX: 2990, minZ: -3090, maxZ: 1790 },
    moveWay: honjinWay,
    runnerWay: honjinWay,   // 遠い使番も幕の口へ回り、壁を抜けない。
    blockedHint(rt) {
      if (rt.phase === 'wait') return '組のそばで待て';
      if (rt.phase === 'assault' || rt.phase === 'honjin') return '本陣へは幕の口から入れ';
      return '列の横を回り、組の旗へ';
    },
    muddy: 0.85,     // 豪雨の後の山道はぬかるむ
    // 共通の足元の陰と、相手・前列へ連動する構えを使う。兵数と判定は保つ。
    contactShadows: true,
    // 左右の槍列は中景でも胴・手足を残す。共有形の選別距離だけを替える。
    clashMiddleDetail: 44,
    contactDust: true,
    livingSpearHedge: true,
    infantryWeight: true,
    meleeGroundedFeet: true,
    // 落ち槍は実際の穂先と石突で坂を測る。中央の傾きだけで長柄を宙へ持ち上げない。
    slopeLitter: true,
    longitudinalSpearFalls: true,
    patchyGround: true,
    roadsideGrass: true,
    // 同じ群落の芯は丈と緑を残し、縁は低い下葉から泥へつなぐ。平均の丈・株数は保つ。
    tuftHeight(x, z) { return 0.5 + tuftClumpAt(x, z) * 0.44; },
    tuftColor(x, z, color) { color.multiplyScalar(0.82 + tuftClumpAt(x, z) * 0.16); },
    nearGrassClumpBase: 0.12,
    nearGrassClumpGain: 1.3,
    // 既存の草を斜面の肩と会戦帯の縁へ集める。株数は増やさない。
    undergrowthBands: [[-25, -48, 19, 28], [34, -72, 18, 35], [-34, -108, 21, 24]]
      .map(([x, z, w, d]) => ({ ...fieldPoint(x, z), w, d })),
    softPathSoil: true,
    // 本陣の広場にも残った草と踏み荒らした裸地を混ぜる。足場の高さは保つ。
    grassMix(wx, wz, pathDistance) {
      const x = localX(wx, wz), z = localZ(wx, wz);
      // 群落の斑は共通の地面と草が一度だけ掛ける。別々の斑を重ねて全域を裸地にしない。
      const shoulder = 0.5 + 0.5 * Math.sin(x * 0.085 + Math.sin(z * 0.075) * 1.8);
      // 持ち場から本陣へ攻め上る谷底は、雨に踏まれたぬかるみ（草は斑に残るだけ）。
      const sx = 24, sz = -70, u = Math.max(0, Math.min(1, ((x + 12) * sx + (z + 20) * sz) / (sx * sx + sz * sz)));
      const band = Math.max(0, Math.min(1, (30 - Math.hypot(x + 12 - sx * u, z + 20 - sz * u)) / 14));
      return THREE.MathUtils.smoothstep(pathDistance, 0.7, 3.5) * (0.65 + shoulder * 0.25) * (1 - band * (0.45 + 0.25 * shoulder));
    },
    // 荷車の二筋は開戦時の踏み跡へ焼き、毎画素の溝探しと追加の水面計算を避ける。
    wetFieldRuts: 'wear',
    groundPhoto: { dirt: 'red_soil', mudFromSoil: true, scale: 0.2, contrast: 1.12 },   // 10/30 c_ground_photo2：茶の一枚の土を戦ごとの写真（CC0）に。泥も同じ写真で絵は増やさない（赤土と赤茶の田の泥）
    // 雨で赤土の彩度が落ちた灰褐色。草と裸地の差は色の斑より踏み跡で出す。
    photoSoilMix: 0.72,
    soilTones: {
      grass: [[0.075, 0.09, 0.047], [0.105, 0.12, 0.065]],
      dirt: [[0.12, 0.102, 0.075], [0.17, 0.145, 0.105]],
      mud: [[0.075, 0.066, 0.05], [0.115, 0.1, 0.075]],
    },
    // 実際の踏み跡に加え、従来の土塊の窪みと足跡を泥の絵にも残す。
    mudImprints: true,
    // 土塊の陰を塊の縁へ限り、坂一面を四角い敷石に見せない。
    softEarthCrust: true,
    // 泥の窪みは踏まれた所へ薄く残す。既存の絵と凹凸を使い、面を増やさない。
    subtleMudRelief: true,
    // 窪みの間引きは保ち、通った兵の圧痕と泥の縁だけを深くする。
    churnedMud: true,
    // 既存の控えを地形に沿って緩く崩し、槍と腰へ前列の圧を伝える。
    distantOrganicRanks: true,
    // 本陣へ踏み込む斜面は草原にせず、草の残る縁と荒れた地肌を混ぜる。
    // 共通の草の分布を使い、足元の房も地面の色とそろえる。
    groundCover(wx, wz) {
      const x = localX(wx, wz), z = localZ(wx, wz);
      const field = Math.max(0, 1 - Math.abs(x - 8) / 105)
        * Math.max(0, Math.min(1, (-z - 8) / 35))
        * Math.max(0, Math.min(1, (z + 158) / 24));
      // 谷筋は踏まれて泥が露出し、草は斜面の肩にまとまって残る。
      // 地面の配色と既存の草の房が同じ分布を読む。株数は増やさない。
      const shoulder = 0.5 + 0.5 * Math.sin(x * 0.105 + Math.sin(z * 0.08) * 1.7);
      return 1 - field * (0.12 + (1 - shoulder) * 0.22);
    },
    paths: [APPROACH, HORSE_ROAD, TOKAIDO],
    height(wx, wz) {
      // 舞台の最初の高さを取る時に固定する。遅れて素材が届いても地面を替えない。
      if (!Object.hasOwn(this, '_okeDem')) this._okeDem = okeDem;
      const x = localX(wx, wz), z = localZ(wx, wz);
      let h = 6 * Math.sin(x * 0.021 + 0.5) * Math.cos(z * 0.018) + 3 * Math.sin(x * 0.05) * Math.sin(z * 0.043 + 1);
      h += 16 * gauss(x, z, -85, -10, 2600) + 12 * gauss(x, z, 80, 40, 3000) + 10 * gauss(x, z, 75, -60, 2200) + 9 * gauss(x, z, -70, 110, 2400);
      h += 6 * gauss(x, z, HONJIN.x, HONJIN.z, 1400) + 5 * gauss(x, z, -46, -34, 500);
      // 桶狭間山の本陣周辺の丘と谷。田楽窪の伝説地は北東の外周に分ける
      h += 9 * gauss(x, z, HONJIN.x - 58, HONJIN.z - 6, 900) + 10 * gauss(x, z, HONJIN.x + 60, HONJIN.z + 4, 1000);
      const d = distToPolyline(x, z, P1);
      h -= 4 * Math.exp(-(d * d) / 300);
      // 谷の両側の丘（高さ二十〜三十歩）。実測の起伏の上へ足し、木の生えた丘が谷を囲む。馬の道・攻め口の原は空ける。
      const hills = 24 * gauss(x, z, -86, -44, 750) + 22 * gauss(x, z, 66, -26, 700)
        + 26 * gauss(x, z, -72, -102, 700) + 24 * gauss(x, z, 62, -110, 600);
      // 手書きの丘は半分に下げ、代わりに実測の尾根と谷（まわり平均との差）を強めて足す。丘の形は国土地理院の高さが決める。
      const real = this._okeDem ? demDetail(this._okeDem, wx, wz, { xy: 1, win: 60, scale: 1.3 }) : 0;
      return okeHeight(this._okeDem, wx, wz, h) + hills * 0.5 + real;
    },
    clear: (wx, wz) => {
      const x = localX(wx, wz), z = localZ(wx, wz);
      return Math.hypot(x - HONJIN.x, z - HONJIN.z) < 28 || Math.hypot(x, z + 96) < 16 || Math.hypot(x - 40, z + 92) < 14 ||
      Math.hypot(x + 22, z + 118) < 16 || Math.hypot(x, z - 162) < 20 || (z < -30 && z > -66 && x > -50 && x < 36) || Math.hypot(x + 46, z + 34) < 10 ||
      Math.hypot(x - 124, z - 110) < 34;
    },   // 谷の村
    trees: 520,
    lightning: true,
    // 北を上にした位置図で東は正の x。公記の楠が東へ倒れた記述から西風を復元。
    // 接近路の曲がりに風を合わせず、織田の背から今川の顔へ吹きつける。
    // 長さ二で吹き付けを強め、筋を大きく斜めに倒す（向きは東のまま）。
    rainDir: [2.2, 0.55],   // 12/10 JPjoy（docs/direction/okehazama.md 2章・13章1）：雨は西〜北西から。北が −z なので南東（+x・+z）へ少し傾ける。持ち場から本陣（東南東）へ向く背を押す
    // 谷あいの小川と、東の谷の村の水路（要件：竹林・小川・水路・村）
    waterSlow: true,   // 川を渡る間は遅く、馬はもっと遅い（terrain_tags.js の water。10/2）
    streams: [{ pts: [[-70, -150], [-52, -96], [-60, -40], [-80, 20]].map(fieldPathPoint), w: 1.8, depth: 0.9 }, { pts: [[100, 80], [124, 108], [150, 140]].map(fieldPathPoint), w: 1.6, depth: 0.8 }],
    // 谷の田と畦（A036）：道と本陣のまわりを除いて水を張る
    hail: false,
    prepareHail: true,   // 石氷は台本で降らせる。初回の形・配列・描き方は読み込み中に用意する。
    fieldStage: 'seedling',   // 稲の育ちと水の有無を合わせる（細かな収穫時期は推定）
    paddy(wx, wz) {
      const x = localX(wx, wz), z = localZ(wx, wz);
      if (z > 110 || z < -76 || Math.abs(x) > 96 || Math.hypot(x - HONJIN.x, z - HONJIN.z) < 40 || (Math.abs(x) < 14 && z > 0)) return 0;
      if (distToPolyline(x, z, P1) < 5) return 0;
      // 一枚おきの池にせず、道の両側の谷に田を連ねる。谷幅と畦は少しずつずらす。
      const bend = Math.sin(z * 0.035) * 5;
      const valley = Math.min(Math.abs(x + 48 - bend) / 21, Math.abs(x - 54 - bend) / 18);
      if (valley >= 1) return 0;
      const fx = x + Math.sin(z * 0.025) * 2;
      const fz = z + Math.sin(x * 0.04) * 2;
      const ex = Math.min(((fx % 20) + 20) % 20, 20 - ((fx % 20) + 20) % 20);
      const ez = Math.min(((fz % 16) + 16) % 16, 16 - ((fz % 16) + 16) % 16);
      return Math.max(0, Math.min(1, (Math.min(ex, ez) - 0.9) / 0.6, (1 - valley) * 6));
    },
    groves: [{ ...fieldPoint(132, 96), r: 10, n: 22 }, { ...fieldPoint(112, 124), r: 8, n: 16 }, { ...fieldPoint(-60, -70), r: 16, n: 26 }, { ...fieldPoint(55, -20), r: 18, n: 30 }, { ...fieldPoint(-50, 20), r: 14, n: 18 }, { ...fieldPoint(HONJIN.x - 58, HONJIN.z - 6), r: 16, n: 30 }, { ...fieldPoint(HONJIN.x + 62, HONJIN.z + 6), r: 16, n: 30 },
      { ...fieldPoint(-86, -44), r: 16, n: 26, kind: 'matsu' }, { ...fieldPoint(66, -26), r: 12, n: 18, kind: 'matsu' }, { ...fieldPoint(-72, -102), r: 15, n: 26 }, { ...fieldPoint(62, -110), r: 13, n: 22, kind: 'matsu' },
      // 谷の北の丘（実測で高い斜面）に松と雑木の濃い林。持ち場から坂の上に林の縁を見せる（推定）。
      { x: 40, z: -52, r: 13, n: 26, kind: 'matsu' }, { x: 60, z: -56, r: 12, n: 22 }, { x: 28, z: -40, r: 9, n: 14, kind: 'matsu' },
      // 25秒で攻め上ると、カメラは北東から南東の尾根（持ち場から70〜90歩・実測で高い所）を向く。その稜線に松と雑木の林を連ねる（陣幕の前は空ける。推定）。
      { x: 106, z: -68, r: 10, n: 18, kind: 'matsu' }, { x: 136, z: -36, r: 6, n: 10, kind: 'matsu' }, { x: 132, z: 0, r: 10, n: 16, kind: 'matsu' }, { x: 122, z: 26, r: 10, n: 16 }, { x: 110, z: 52, r: 10, n: 14, kind: 'matsu' },
      // 攻め上る道の東の丘（持ち場から六十〜八十歩）に、陣幕の背を囲む松と雑木の濃い林（推定）。
      { ...fieldPoint(30, -16), r: 9, n: 20, kind: 'matsu' }, { ...fieldPoint(52, -18), r: 9, n: 18 }, { ...fieldPoint(52, -40), r: 8, n: 14, kind: 'matsu' }, { ...fieldPoint(16, -12), r: 7, n: 12, kind: 'matsu' }],
    // 本陣のまわりは踏み荒らされて泥（雨の後）
    tint(wx, wz, h, c) {
      const x = localX(wx, wz), z = localZ(wx, wz);
      const d = Math.hypot(x - HONJIN.x, z - HONJIN.z);
      if (d < 34) c.lerp({ r: 0.22, g: 0.19, b: 0.15 }, 0.6 * Math.min(1, (34 - d) / 12));
      // 持ち場から本陣へ攻め上る谷底は、雨に踏まれたぬかるみの土（草の緑を沈める）。
      const sx = 12 - -12, sz = -90 - -20, u = Math.max(0, Math.min(1, ((x + 12) * sx + (z + 20) * sz) / (sx * sx + sz * sz)));
      const dp = Math.hypot(x + 12 - sx * u, z + 20 - sz * u);
      if (dp < 30) c.lerp({ r: 0.19, g: 0.165, b: 0.13 }, 0.68 * Math.min(1, (30 - dp) / 14));
    },
  },
  // 両軍の棒と名札は常に出す。目標は共通の一行表示に任せ、一覧で戦場や命の札を覆わない。
  goalsHud(rt) {
    const hud = rt.hud;
    if (!hud || !hud.root || typeof document === 'undefined') return;
    hud.root.classList.add('oke-goals');
    const st = document.createElement('style');
    st.textContent = `
html:root body #hud#hud#hud.oke-goals #armybar:not([hidden]) { display:grid !important; visibility:visible !important; opacity:1 !important; }
html:root body #hud#hud#hud.oke-goals #armybar .clock { visibility:hidden !important; }
@media (max-width: 1100px) { html:root body #hud#hud#hud.oke-goals #armybar { left:calc(12px + env(safe-area-inset-left, 0px)) !important; transform:none !important; width:calc(56vw - 40px) !important; } }
html:root body:has(#intro:not([hidden]) > .card) #hud#hud#hud.oke-goals :is(#armybar, #h-prog) { visibility:hidden !important; }
html:root body #hud#hud#hud.oke-goals #h-prog#h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud#hud.oke-goals #h-prog#h-prog.goal-mode > .pg-goals { display:block !important; }
html:root body #hud#hud#hud.oke-goals #h-prog#h-prog.goal-mode {
 top:calc(12px + env(safe-area-inset-top, 0px)) !important;
 left:auto !important; right:calc(12px + env(safe-area-inset-right, 0px)) !important; transform:none !important;
 width:auto !important; min-width:0 !important; max-width:min(390px, 44vw) !important; box-sizing:border-box;
 padding:8px 12px 9px 10px !important; background:rgba(14,12,10,.7) !important; border:none !important; border-radius:6px !important; }
html:root body #hud#hud#hud.oke-goals #h-prog#h-prog.goal-mode .pg-goals li { white-space:normal !important; align-items:flex-start; color:#e6dfd2 !important; }
html:root body #hud#hud#hud.oke-goals #h-prog#h-prog.goal-mode .pg-goals li i { margin-top:3px; }
html:root body #hud#hud#hud.oke-goals #h-prog#h-prog.goal-mode .pg-goals li span { color:inherit !important; background:none !important; }
html:root body #hud#hud#hud.oke-goals #h-prog#h-prog.goal-mode .pg-goals li.now { color:#fff !important; }
html:root body #hud#hud#hud.oke-goals #h-prog#h-prog.goal-mode .pg-goals li.done { color:#cfc9bc !important; }
html:root body #hud#hud#hud.oke-goals #h-prog#h-prog.goal-mode .pg-goals h3 b { display:none !important; }
/* 行き先の金の▼が出ている間は、画面の縁の古い矢の輪を出さない（右上の目標の札や左下の命の棒に重なった。11/12 bot・honnoji と同じ） */
html:root body #hud#hud#hud.oke-goals:has(#goal-sign:not([hidden])) #mission-goal:not(.fire-action):not(.talk-action) svg { display:none !important; }
/* 瀕死の暗転より目標・人数・命を前に保つ（全戦の通し確認）。 */
html:root body #hud#hud#hud.oke-goals :is(#armybar, #h-prog, #jk-vit) { z-index:1; }
#hud.oke-goals .oke-foe-name { position:absolute; left:0; top:0; color:#fff3e6; font:600 16px/1.2 "Hiragino Mincho ProN","Yu Mincho",serif; white-space:nowrap; -webkit-text-stroke:3px #2a120c; paint-order:stroke; text-shadow:0 1px 3px #000; pointer-events:none; }
#hud.oke-goals.photo .oke-foe-name { display:none; }`;
    document.head.appendChild(st);
    rt.flags.foeSigns = okeFoeSigns(rt);
    const dispose = rt.dispose;
    rt.dispose = function () {
      if (hud.prog) hud.prog.classList.remove('goal-mode');
      hud.root.classList.remove('oke-goals'); st.remove();
      rt.flags.foeSigns?.remove();
      return dispose.call(this);
    };
  },
  *setup(rt) {   // K626：段に分けた（間の yield で一コマ返す）
    yield 1; shSide(!!rt.def?.sideFlip);   // K661：i10（今川の側）は織田が team 1・今川が team 0。元の戦では前と同じ
    rt.cleanupTasks?.add?.(() => shSide(false));
    if (SH.flip) SH.ghost = { x: okehazama.spawn.x, y: 0, z: okehazama.spawn.z };   // 元の本人の出る所から歩き出す
    OKE_RT = rt; { const _r = OKE_RT; _r?.cleanupTasks?.add?.(() => { if (OKE_RT === _r) OKE_RT = null; }); }   // K481 cloud-28：戦を閉じたら手放す（残ると次の戦の間も兵・地形が丸ごと残った）
    this.goalsHud(rt);
    { const P = rt.player, td = P.takeDamage, k = rt.def.cutFloor; P.takeDamage = function (a, s) { const m = this.u.hitKind === 'gun' || this.u.hitKind === 'arrow'; const d = td.call(this, a, s); return s && !s.isStruct && !m && d > 0 ? d * k : d; }; }   // 11/1：刃の一太刀を def.cutFloor 倍に（この戦だけ）
    // 実際に命を減らした敵だけ、既存の頭上の▼で命中を返す。
    yield 1; yield* timeslipFieldK(rt);   // 身の回りの踏み荒らした地面・倒れた槍と旗・季節の草（def.timeslip）
    yield 1; const meritHit = rt.army.hooks.onMeritHit;
    rt.army.hooks.onMeritHit = function (target, source, kind, amount) {
      if (source?.isPlayer && target.team !== source.team && amount > 0) {
        // 今回削れた分だけを明るく残し、連打でも残る赤い面を隠さない。
        target.okeHitHp = target.hp + amount;
        target.okeDamageUntil = rt.t + .8;
        // 次の一振りまでに戻す。伸びたままでは二撃目の命中が見えない。
        target.okeHitUntil = rt.t + .45;
        target.okeBlockUntil = 0;
      }
      meritHit?.call(this, target, source, kind, amount);
    };
    const landed = rt.army.hooks.onPlayerLanded;
    rt.army.hooks.onPlayerLanded = function (target, amount) {
      // 当たりの判定後にできた本人のよろけを読みやすくする。攻撃の間隔や傷は変えない。
      if (target.team !== rt.player.u.team && target.hit?.byP && amount > 0) {
        target.hit.dur = Math.max(target.hit.dur, .6);
        target.hit.amp = Math.max(target.hit.amp, 1.4);
      }
      landed?.call(this, target, amount);
    };
    // 矢へ甲冑の拡大を重ねない。距離で縮尺が替わる甲冑の部品は避け、
    // 兵の根へ留める。飛翔中の長さ・命中・傷・寿命はそのまま使う。
    const pinArrow = rt.army.pinArrow;
    yield 1; const arrowScale = new THREE.Vector3(), parentScale = new THREE.Vector3(), arrowAxis = new THREE.Vector3();
    rt.army.pinArrow = function (a, life, parent, support = null) {
      if (parent && !support) for (const u of this.units) {
        if (u.armorWear?.root === parent) { parent = u.mesh; break; }
      }
      if (parent) a.mesh.getWorldScale(arrowScale);
      const pinned = pinArrow.call(this, a, life, parent, support);
      if (pinned && parent) {
        parent.getWorldScale(parentScale);
        a.mesh.scale.copy(arrowScale).divide(parentScale);
        // 横向きの矢にも、柄の向きに沿う実際の倍率を使う。
        arrowAxis.set(0, 0, 1).applyQuaternion(a.mesh.quaternion).multiply(parentScale);
        const lengthScale = arrowAxis.length();
        if (lengthScale > 0) a.mesh.scale.z = arrowScale.z / lengthScale;
      }
      return pinned;
    };
    // 別置きの矢の札で任務を覆わない。この戦だけ既存の知らせ欄へ入れる。
    // 同じ文は八秒以上あけ、落ち終えた時と落下地点を離れた時には畳む。
    rt.army.hooks.onArrowRain = (volley, under) => {
      if (!under || volley.team === rt.player.u.team || rt.t < 5 || rt.over || rt.ended || !rt.player.u.alive) return;
      if (rt.t - (rt.rainWarnT ?? -99) < 8) return;
      rt.rainWarnT = rt.t;
      // 「横へ走ってよける」は遊び方の説明（五1）。組頭の短い声だけ
      rt.say('組頭', '矢じゃ！', 2);
    };
    yield* OKE_FIELD.ground(rt);   // K651：雨の水たまり・田楽狭間の段・濡れた土と踏み跡（今川の i10 と同じ所から建てる）
    // 携帯の横画面では、任務札がある間だけ重なる相手の一行を隠す。この戦を離れたら戻す。
    yield 1; const taskStyle = document.createElement('style');
    taskStyle.textContent = `
/* 右上の進みの札が出ている間は、中央の青い札を重ねない（初めての中学生の遊び 11/11・844×390 で 532,12 の札と重なった）。 */
html:root body #hud:has(#h-prog[data-battle="okehazama"]) #center-call .cc.blue { display:none !important; }
/* 中央の知らせ（青以外）が出ている数秒だけ、行き先の矢の札を隠す（11/13 クラウドせ・874×402 の bot で下知待ちに .cc と #mission-goal が7回重なった）。 */
html:root body #hud:has(#h-prog[data-battle="okehazama"]):has(#center-call .cc:not(.blue)) #mission-goal { visibility:hidden !important; }
/* 戦の頭の説明（intro）が出ている間は行き先の札を隠す（11/16 桶狭間 act bot・874×402 で brief の5秒に #h-prog・#jk-map と #mission-goal が3回重なった）。 */
html:root body #hud:has(#h-prog[data-battle="okehazama"]):has(#intro:not([hidden])) #mission-goal { visibility:hidden !important; }
    /* 小地図を畳み、集合先のピンと右上の任務だけにする。 */
    html:root body #hud[data-oke-task] :is(#minimap,#maphint) { display:none !important; }
    /* 任務の▼も頭上と同じ赤にそろえる。説明の字は増やさない。 */
    #hud #h-prog[data-battle="okehazama"] .pg-st span.foe-task::first-letter { color:#ff342e; }
    /* 戦闘の説明は端の一枚へ。大きな手と剣で打ち合いを隠さない。 */
    #hud[data-oke-task] #objectives:is(.enemy-order,.approach-order):not(.expand) :is(.enemy-swipe,.obj-now > svg,.battle-action > svg,.swipe-instruction svg) { display: none !important; }
    #hud[data-oke-task] #objectives:is(.enemy-order,.approach-order):not(.expand) .battle-action { font-size: max(16px, calc(16px * var(--text-scale, 1))) !important; white-space: normal !important; }
    /* 下知と勝つ条件を先に読み、長い説明は釦を隠さず送れるようにする。 */
    #hud.okehazama #dateline { display: none !important; }
    #hud[data-oke-task] #intro:has(#intro-go) > .card {
      display: flex; flex-direction: column; gap: 8px;
    }
    #hud[data-oke-task] #intro:has(#intro-go) .intro-reading {
      display: block; width: 100%; min-height: 0; flex: 1 1 auto; padding-bottom: 16px;
      overflow-y: auto; pointer-events: auto; touch-action: pan-y;
      overscroll-behavior: contain; scrollbar-gutter: stable; scroll-padding-bottom: 16px;
    }
    #hud[data-oke-task] #intro-go, #hud[data-oke-task] #intro-people-toggle { flex: 0 0 auto; }
    html:root body #hud[data-oke-task] #intro:has(#intro-go) > .card.card {
      width: min(640px, calc(100vw - 32px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
      height: min(600px, calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)));
      max-height: calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
      padding: 12px 16px;
    }
    #hud[data-oke-task] #intro .intro-scroll { flex: none; font-size: 12px; }
    #hud[data-oke-task] #intro .intro-pin { display:inline-block; width:32px; height:32px; vertical-align:middle; }
    /* 任務は一行。待つ進みは足元のピンだけにまとめる。 */
    html:root body #hud[data-oke-task].mission-only #h-prog :is(.pg-next,.pg-time) { display:none !important; }
    /* 操作する札に見せず、目的だけを戦場へ重ねる。 */
    html:root body #hud[data-oke-task] #h-prog { background:none; border:0; box-shadow:none; pointer-events:none; text-shadow:0 2px 3px #14120f, 0 0 4px #14120f; }
    /* 任務の横に別の印を置かず、行き先は戦場のピン一本で示す。 */
    html:root body #hud[data-oke-task] #h-prog .pg-st > b { display:none !important; }
    html:root body #hud[data-oke-task] #h-prog .pg-st span { background:none; border:0; box-shadow:none; }
    #hud[data-oke-task] #h-prog .pg-pie { width:36px; height:36px; margin-top:4px; }
    html:root body #hud[data-oke-task].mission-only #h-prog { max-width:calc(100% - 32px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)); }
    html:root body #hud[data-oke-task].mission-only #h-prog .pg-st span { max-width:100%; white-space:normal; overflow:visible; overflow-wrap:anywhere; }
    /* 小地図で任務が隠れないよう、共通の処理が測った地図の左端へ収める。 */
    html:root body #hud[data-oke-task] #h-prog#h-prog {
      right:var(--prog-right, calc(16px + env(safe-area-inset-right, 0px))) !important;
      max-width:calc(100% - var(--prog-right, 16px) - 16px - env(safe-area-inset-left, 0px)) !important;
    }
    #hud[data-oke-task] #h-mor { display:none !important; }

    #hud[data-oke-task] #intro .intro-people summary {
      min-height: 44px; box-sizing: border-box; padding: 10px 8px;
      color: #f2cd72; cursor: pointer; text-decoration: underline; font-size: 15px;
    }
    #hud[data-oke-task] #intro .intro-people summary:focus-visible { outline: 2px solid #f2cd72; }
    #hud[data-oke-task] #intro .intro-person { overflow: visible; min-height: max-content; }
    #hud[data-oke-task] #intro .card .sides { letter-spacing: 0; line-height: 1.6; }
    #hud[data-oke-task] #intro .card .sides em { margin: 0 .4em; }
    /* 行き先の長い札は、末尾の一字だけを次の行へ残さない。 */
    #hud[data-oke-task] #markers .mk b { text-wrap: pretty; }
    @media (min-height: 501px) {
      /* 台詞と手当ての札は左上へ。右上の位置図と、左下の命・組の札を空ける。 */
      html:not(.touch) body #hud[data-oke-task] #battle-notices:not(.choosing),
      html:not(.touch) body #hud[data-oke-task].mission-visible #battle-notices:not(.choosing):not(:has(#objectives.expand)) {
        left: calc(16px + env(safe-area-inset-left, 0px)) !important;
        right: auto !important; top: 104px !important;
        width: min(320px, 32vw) !important;
        max-height: min(35vh, calc(100% - 112px - var(--notice-floor, 196px))) !important;
      }
      /* 接敵時の固定札も同じ欄に収め、帰陣の秒数や声を位置図へ重ねない。 */
      html:not(.touch) body #hud[data-oke-task].combat-instruction #battle-notices:not(.choosing) #objectives:not(.expand) {
        position: relative !important; inset: auto !important;
        width: 100% !important; max-width: 100% !important;
      }
      html body #hud[data-oke-task] #intro > .card.card {
        width: min(560px, calc(100vw - 32px));
        height: auto; display: flex; flex-direction: column; gap: 8px;
        max-height: min(100%, calc(100dvh - 32px)) !important;
      }
    }
    /* 出陣の札を閉じた後は、名乗りの黒帯で敵と上の情報を隠さない。 */
    #hud[data-oke-task]:has(#intro[hidden]) #cine i { height: 0 !important; }
    #hud[data-oke-task]:has(#intro[hidden]) .tl,
    #hud[data-oke-task]:has(#intro[hidden]) .tr,
    #hud[data-oke-task]:has(#intro[hidden]) #armybar,
    #hud[data-oke-task]:has(#intro[hidden]) #compass { opacity: 1; }
    #hud[data-oke-task].opening > #battle-log-entry { visibility: hidden; }
    /* 初めの旗を太い二重枠で隠さず、細い縁と小さなひし形で示す。 */
    #hud[data-oke-task] #battle-opening .opening-flag-frame {
      border-width: 1px; box-shadow: 0 0 0 1px #14120f;
    }
    #hud[data-oke-task] #battle-opening .opening-flag-frame::before { font-size: 24px; }
    #hud[data-oke-task] #objectives { border-left: 2px solid #c2a25a; }
    /* 地面の旗を追う札で、左下の命・傷の表示を覆わない。任務は知らせ欄に保つ。 */
    html body #hud[data-oke-task].single-guide #battle-notices:not(.choosing) #objectives.flag-travel-order.ground-order:not(.expand) {
      position: relative !important; inset: auto !important;
      width: 100% !important; max-width: 100% !important; box-sizing: border-box;
    }
    /* 守り中の敵の案内は操作札へまとめ、任務一覧は開いた時だけ読む。 */
    html body #hud[data-oke-task]:is(.wait-guard-active,.guard-button-help) #battle-notices #objectives:not(.expand) #obj-list {
      display: block !important;
    }
    html body #hud[data-oke-task]:is(.wait-guard-active,.guard-button-help) #battle-notices #objectives:not(.expand) :is(h4,li:not(.cur),.tag,small,.obj-full,.victory-condition,.opb) {
      display: none !important;
    }
    html body #hud[data-oke-task].wait-guard-active #objectives:not(.expand) .battle-action { display: none !important; }
    html body #hud[data-oke-task].wait-guard-active #battle-notices #objectives:not(.expand) {
      display: none !important;
    }
    /* 防ぐ釦は攻撃釦の上へ。目線の高さに大札を置かず、兵と槍先を空ける。 */
    html.touch body #hud[data-oke-task] #wait-guard {
      top: auto; bottom: calc(112px + env(safe-area-inset-bottom, 0px));
      width: 208px; min-height: 72px; padding: 6px;
      grid-template-columns: 28px minmax(0, 1fr); column-gap: 6px; row-gap: 2px;
      border-width: 2px; border-radius: 10px;
    }
    html.touch body #hud[data-oke-task] #wait-guard svg:first-child { width: 28px; height: 40px; }
    /* 三列目の盾が暗黙の列を作ると、本文が細くなり札全体が縦に伸びる。 */
    html.touch body #hud[data-oke-task] #wait-guard svg + svg { display: none; }
    html.touch body #hud[data-oke-task] #wait-guard.release-ready svg + svg {
      display: block; grid-column: 1; grid-row: 1 / 3; width: 28px; height: 40px;
    }
    html.touch body #hud[data-oke-task] #wait-guard.release-ready svg:first-child { visibility: hidden; }
    html.touch body #hud[data-oke-task] #wait-guard span { font-size: max(18px, calc(18px * var(--text-scale, 1))); }
    html.touch body #hud[data-oke-task] #wait-guard small { font-size: max(13px, calc(13px * var(--text-scale, 1))); }
    html body #hud[data-oke-task] #battle-notices #objectives:not(.expand) li.cur .obj-now {
      font-size: max(20px, calc(20px * var(--text-scale, 1))) !important;
    }
    /* 接敵中の共通指定より優先し、操作の下にも今の任務を残す。 */
    html body #hud[data-oke-task].combat-brief #battle-notices:not(.choosing) #objectives.keep-combat-task.has-action:not(.expand):has(.battle-action:not([hidden])) #obj-list,
    html body #hud[data-oke-task].combat-brief.wait-guard-active #battle-notices:not(.choosing) #objectives.keep-guard-task.has-action:not(.expand):has(.battle-action:not([hidden])) #obj-list {
      display: block !important; margin-top: 4px;
    }
    /* 一覧だけを戻しても共通指定が本文を隠すため、下知の文字も一緒に戻す。 */
    html body #hud[data-oke-task].combat-brief #battle-notices:not(.choosing) #objectives.keep-combat-task.has-action:not(.expand):has(.battle-action:not([hidden])) #obj-list li.cur .obj-text {
      display: block !important;
    }
    /* 退く時の任務と操作は同じ文。任務の一枚だけ残し、旗と兵を見る場所を空ける。 */
    html body #hud[data-oke-task].retreat-priority #objectives:not(.expand) .battle-action:not(:has(button)) {
      display: none !important;
    }
    /* 攻める目的は今の一行だけ。正式な任務の全文は一覧を開いた時に読む。 */
    html:root body #hud[data-oke-task][data-oke-combat-task]:not(.retreat-priority):not(.dodge-active) #battle-notices:not(.choosing) #objectives:not(.expand):not(.travel-retreat) #obj-list li.cur .obj-full {
      display: none !important;
    }
    /* まず押せる下馬の釦だけを読む。降りた後に、手当ての行き先へ切り替える。 */
    html:root body #hud[data-oke-task] #battle-notices:not(.choosing) #objectives:not(.expand):has(.battle-action:not([hidden]) .dismount-action) #obj-list {
      display: none !important;
    }
    /* 帰陣は残り秒数の任務一枚で読む。押せる釦と危険時の構えの案内は保つ。 */
    html body #hud[data-oke-return]:not(.retreat-priority):not(.guard-button-help):not(.wait-guard-active) #objectives:not(.expand) .battle-action:not(:has(button)) {
      display: none !important;
    }
    html body #hud[data-oke-return]:not(.retreat-priority):not(.guard-button-help):not(.wait-guard-active) #battle-notices #objectives:not(.expand) #obj-list {
      display: block !important;
    }
    #hud[data-oke-task] #objectives .victory-condition { margin-bottom: 0; }
    /* 構える釦を敵の横へ切り離さず、下知と一緒に同じ欄で読む。 */
    html body #hud[data-oke-task]:not(.prog-on).guard-button-help #battle-notices #objectives:not(.expand):has(.guard-action-button) {
      position: relative !important; inset: auto !important;
      display: flex !important; flex-direction: column;
      width: 100% !important; max-width: 100% !important;
      padding: 4px 8px !important; background: #14120f !important;
      border-left: 2px solid #c2a25a !important;
    }
    /* 大きな指示一つを右上で読む。構えの釦は同じ札の中に保つ。 */
    #hud[data-oke-task] .battle-action .guard-action-button { width: 100%; min-width: 0; font-size: max(24px, calc(24px * var(--text-scale, 1))); }
    /* 傷を狭い右欄へ押し込まず、命の見出しの下で一文として読む。 */
    html body #hud[data-oke-task] .bl #h-hp:has(em:not(:empty)) em {
      grid-column: 1 / -1; grid-row: 2; justify-self: start;
      min-width: 0; max-width: 100%; white-space: normal; line-height: 1.4;
    }
    html body #hud[data-oke-task] .bl #h-hp:has(em:not(:empty)) i { grid-row: 3; }
    /* 残り人数まで読めるよう、この戦の任務は文の高さで折り返す。 */
    #hud[data-oke-task] #battle-notices #objectives li.cur,
    #hud[data-oke-task] #battle-notices #objectives li.cur .obj-text,
    #hud[data-oke-task] #battle-notices #objectives li.cur .obj-now {
      height: auto !important; max-height: none !important;
      white-space: normal !important; overflow-wrap: anywhere;
      overflow: visible !important; text-overflow: clip; line-height: 1.5;
    }
    @media (max-height: 500px) {
      /* 横長の携帯でも勝つ条件を途中で切らず、本文と開始釦を同時に収める。 */
      html body #hud[data-oke-task] #intro > .card.card {
        width: min(620px, calc(100vw - 32px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px)));
        height: calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
        max-height: calc(100dvh - 32px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)) !important;
      }
      #hud[data-oke-task] #intro .card .ttl {
        font-size: max(24px, calc(24px * var(--text-scale, 1))); line-height: 1.4; letter-spacing: .04em;
      }
      /* 任務二行と台詞三行を一緒に読める高さ。幅は保ち、中央の戦場を空ける。 */
      html.touch #hud[data-oke-task] #battle-notices:not(.choosing) {
        max-height: min(30vh, calc(100% - var(--notice-top) - env(safe-area-inset-top, 0px) - max(96px, var(--notice-floor, calc(96px + env(safe-area-inset-bottom, 0px)))))) !important;
      }
      /* 「報せ○件」を四十四画素の数字用の枠へ押し込まない。 */
      html.touch #hud[data-oke-task] > #battle-log-entry {
        left: calc(8px + env(safe-area-inset-left, 0px)) !important;
        width: auto !important; min-width: 72px; min-height: 44px; padding: 2px 6px;
        font-size: max(12px, calc(12px * var(--text-scale, 1)));
      }
      /* 名札だけを上へ収める。小さな敵将の印は本人の頭上に保つ。 */
      html.touch #hud[data-oke-task] #boss:not(.symbol-only) {
        left: auto !important;
        right: calc(96px + env(safe-area-inset-right, 0px)) !important;
        top: calc(8px + env(safe-area-inset-top, 0px)) !important;
        bottom: auto !important; width: min(280px, calc(100vw - 376px - env(safe-area-inset-left, 0px) - env(safe-area-inset-right, 0px))) !important; max-width: none !important;
        transform: none !important; margin-top: 0 !important;
        padding: 4px 8px; box-sizing: border-box; background: #14120f; color: #ece4d2;
        font-size: max(12px, calc(12px * var(--text-scale, 1)));
      }
      /* 敵将の長い名札は任務札に重なる。頭上の印を残し、行動を読む場所を空ける。 */
      #hud[data-oke-task]:not(.prog-on):not(.no-objectives):has(#objectives:not([hidden]) .cur) :is(#target,#boss:not(.symbol-only)) { display: none !important; }
      /* 治療の札と今の任務を同じ欄で読めるよう、任務の補足は開いた時だけ出す。 */
      #hud[data-oke-task] #battle-notices:not(.choosing) #objectives:not(.expand) li.cur small { display: none !important; }
      /* 帰陣だけは距離と合流までの秒数を残し、無人の場所で待たせない。 */
      html body #hud[data-oke-task][data-oke-return] #battle-notices:not(.choosing) #objectives.keep-combat-task:not(.expand) li.cur small { display: block !important; }
    }
    /* 桶狭間はピン・敵の▼・任務一行へ絞る。携帯用の表示指定にも優先する。 */
    html:root body #hud#hud[data-oke-task] :is(.field-names,#h-who,#battle-log-entry,#minimap,#fieldmap,#maphint) {
      display:none !important;
    }
    html:root body #hud#hud[data-oke-task].field-clean.field-clean .bl #h-hp.hp :is(.hp-remaining,em) {
      display:none !important;
    }
    /* 任務は右上の一行。共通の枠付き表示より優先し、押す釦に見せない。 */
    html:root body #hud#hud[data-oke-task].battle-order #h-prog#h-prog:not([hidden]) {
      top:calc(12px + env(safe-area-inset-top,0px)) !important;
      right:calc(16px + env(safe-area-inset-right,0px)) !important;
      max-width:calc(100% - 32px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px)) !important;
      background:none !important; border:0 !important;
    }
    html:root body #hud#hud[data-oke-task].battle-order #h-prog#h-prog .pg-st > b {
      display:none !important;
    }`;
    yield 1; rt.hud.root.setAttribute('data-oke-task', '');
    rt.hud.root.removeAttribute('data-oke-return');
    rt.hud.root.appendChild(taskStyle);
    // 共通の声は、この戦の側で差し替える。使番へ渡す前にも整える。
    const words = (text) => String(text)
      .replace(/今川義元「討ち取ったり！」/g, '今川義元「うろたえるな！　陣を固めよ！」')
      .replace(/^囲まれた！\s*味方のいる所まで下がれ$/, '囲まれた！　敵に向き、構えて組の旗へ退け')
      // 共通の身の守りの説明は、この野の戦の肉声に替える（塀も屋敷も無い丘と谷）。
      .replace(/^矢玉は構えでは防げない。.*$/, '矢が来るぞ！　木の陰へ寄れ')
      // 共通の褒め言葉「その調子じゃ」は今の言い回し。組頭の短い声に
      .replace(/^よし、一人討った！　その調子じゃ$/, 'よし、一人討ったな！　次じゃ')
      // 共通の崩れの声「一緒に支えるぞ」も今の言い回し
      .replace(/一緒に支えるぞ！/, '共に支えよ！')
      .replace(/「(?:前へ進め！|道を開け！　本陣へ寄せるぞ！)」/g, (line) =>
        rt.flags.victory ? '「追うな！　帰る組の旗へ集まれ！」' : line);
    const say = rt.say, bark = rt.bark;
    rt.say = function (who, text, dur) {
      text = words(text);
      // K1756-87（b2）：負けていない奇襲の戦で、怯えの声「皆、討たれまする」は言わせない（姉川と同じ扱い）。?k1756b2=0 で前
      if (typeof text === 'string' && /皆、討たれまする/.test(text) && !/[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '')) return;
      // 組頭の叱りを、組頭でない名のある武将（毛利新介・前田利家）の口から言わせない。
      if (who !== '組頭' && /^(組頭に従え|勝手に動くな|遅れるな)！/.test(text)) return;
      // 前田又左衛門は笄斬りで出仕を止められ、許しなく加わった身（公記）。兵へ下知する声は出さない
      if (who === '前田利家' && /来い|離れるな|支え|守れ|続け|押せ|戻れ|戻せ|進め|気をつけ/.test(text)) return;
      // そばにいる信長の肉声は本人の名で出す。遠い声は既存の距離判定で止める。
      return say.call(this, who, text, dur);
    };
    rt.bark = function (text, warn) { return bark.call(this, words(text), warn); };
    // 味方の深手を、本人への「危ない」と取り違えさせない。元の期限・判定を保つ。
    const notices = rt.hud.notices, noticePush = notices.push;
    notices.push = function (text, ...rest) {
      text = String(text).replace(/^危ない！\s*(.+)のそばへ。敵を押し返せ$/, '$1が危ない！　そばで守れ');
      return noticePush.call(this, text, ...rest);
    };
    // 使番の到着後を含め、実際に出す台詞を三分あける。札は別の時計を保つ。
    yield 1; const recent = new Map(), hudSay = rt.hud.say, hudBark = rt.hud.bark, hudBanner = rt.hud.banner;
    const repeatOk = (text) => {
      const key = String(text).replace(/^[^「]*「|」$/g, '').replace(/[。！\s]/g, '');
      // 帰陣後の三度の勝鬨は、一時の知らせと同じ八秒の間隔で通す。
      const interval = rt.flags.o15?.yoinT != null && /^(?:えい、えい|おう|おおう)$/.test(key) ? 8 : 180;
      if (rt.t - (recent.get(key) ?? -Infinity) < interval) return false;
      recent.set(key, rt.t); return true;
    };
    rt.hud.say = function (who, text, dur, ...rest) {
      // 任務の鍵と急ぐ下知も渡す。段が替わった後まで古い案内を待たせない。
      text = words(text);
      if (repeatOk(text)) return hudSay.call(this, who, text, dur, ...rest);
      return false;
    };
    rt.hud.bark = function (text, warn) { text = words(text); if (repeatOk(text)) return hudBark.call(this, text, warn); };
    rt.hud.banner = function (title, sub, ...rest) {
      // 斬り合いの操作の札は出さない（説明の字を出さない。kaito の物差し 五1）。
      if (title === '一騎打ち') return;
      return hudBanner.call(this, title, sub, ...rest);
    };
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const onKill = rt.onKill;
    rt.onKill = function (victim, killer) {
      const victoryCry = victim === this.flags.yoshimoto && killer === this.flags.nobKill?.[1];
      const call = !this.over && !this.flags.quiet && killer?.alive &&
        victim.team !== killer.team && !killer.isStruct && !killer.civ &&
        !victim.isStruct && !victim.civ && !victoryCry && (killer.killCryT ?? -99) + 8 <= this.t;
      // 敵側の肉声も抑える。毛利が義元を討った時だけ勝ち名乗りを通す。
      if (killer && !victoryCry) killer.killCryT = this.t;
      if (victoryCry) killer.killCryT = -Infinity;
      onKill.call(this, victim, killer);
      if (call) cryCaption(this, killer.pos, killer === this.flags.yoshimoto ?
        '今川義元「うろたえるな！　陣を固めよ！」' :
        `${killer.name || (killer.team === SH.oda ? '織田の兵' : '今川の兵')}「${killer.team === SH.oda ? this.flags.victory ? '追うな！　帰る組の旗へ集まれ！' : '道を開け！　本陣へ寄せるぞ！' : '陣を固めよ！'}」`);
    };
    yield 1; OKE_FIELD.rain(rt);   // K651：豪雨の空と雨筋（今川の i10 と同じ所から建てる）
    // 初陣の打撃・同時に打ち込む人数は共通設定を保つ。倒れた後の救済は使わない。
    rt.firstFights = false; rt.flags.rescued = true;
    // 忍んで寄せる間は太鼓で進めと促さない。かかれの合図で解く。
    rt.flags.quiet = true;
    fieldSurroundings(rt);
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    const { scenery } = yield* OKE_FIELD.camp(rt);   // K651：本陣の幕・柵・輿・幟・焚火と林の色（今川の i10 と同じ所から建てる）
    const KT = KIT;
    // 母衣だけの形を複製して使い回す。共有の甲冑や次の戦には書き込まない。
    yield 1; rt.flags.horoShapes = new Map();
    const dispose = rt.world.dispose.bind(rt.world);
    rt.world.dispose = () => {
      for (const [original, copy] of rt.flags.horoShapes) if (original !== copy) copy.dispose();
      rt.flags.horoShapes.clear();
      for (const v of rt.flags.wetStd?.values() || []) v.dispose(); rt.flags.wetStd?.clear();
      for (const [m, hex] of rt.flags.wetFlagMats || []) { m.color.setHex(hex); if (rt.flags.wetFlagGone) m.removeEventListener('dispose', rt.flags.wetFlagGone); }
      rt.flags.wetFlagMats?.clear();
      if (rt.flags.wetFlagScan) rt.flags.wetFlagScan.length = 0;
      rt.hud.say = hudSay; rt.hud.bark = hudBark; rt.hud.banner = hudBanner;
      notices.push = noticePush;
      taskStyle.remove(); rt.hud.root.removeAttribute('data-oke-task');
      rt.hud.root.removeAttribute('data-oke-return');
      rt.hud.root.removeAttribute('data-oke-combat-task');
      dispose();
    };

    // 味方の行軍（先手・一の組・自分の槍組・後備）
    // 釜ヶ谷を思わせる林の低地から、十六歩ほど隠れて寄せる（場所・距離は推定）。
    // この戦だけ預かる小組。足軽は三人、組頭候補以上と主君は五人を率いる。
    // 元の槍組から分け、実兵の総数と組頭について進む任務は保つ。
    const squadN = rt.G.lord || rt.G.rank > 0 ? 5 : 3;
    const finals = [[-28, -52], [12, -52], [-8, -46], [-22, -38]];
    const specs = [
      { name: '織田の先手', n: 19 },
      { name: '織田の一の組', n: 20 },
      { name: '織田の槍組', n: 10 - squadN },
      { name: '織田の後備', n: 18 },
    ];
    rt.flags.cols = [];
    yield 1; yield* kMap(specs, (sp, i) => {
      const [sx, sz] = finals[i];
      // 11/4（AV12）：中島砦の下から雨の谷を下って寄る。出口の手前十六歩でなく、谷の中ほど（P1 の上）から縦列で歩き出す。
      const side = Y19_SIDE[i], ox = MARCH_STARTS[i][0] + side, oz = MARCH_STARTS[i][1];
      const g = allyGroup(rt, { fixed: true, fullStrength: true, noGuard: true, name: sp.name, anchor: fieldPoint(ox, oz), facing: Math.PI + FIELD_TURN, formation: 'column', spacing: 1.4, order: 'hold', speed: 3.0, morale: 100, noRout: true, fleeDir: fieldVector(0, 1) },
        [{ type: 'samurai', n: 1, o: { name: '' } }, { type: 'ashigaru', n: sp.n }]);
      g.leader = g.units[0];
      g.path = [[ox, oz], ...(oz > 0 ? [[-22 + side, 0]] : []), [-12 + side, -26], [sx, sz + 10], [sx, sz]].map(fieldPathPoint); g.pathIdx = 0;
      if (i === 2) {
        // 自分の組だけ列の間を空け、背中と槍で集合ピンを隠しにくくする。
        g.spacing = 1.9;
        g.colW = 3;
        rt.flags.genpachi = g.units[0];
        // この組頭は遊びの補い。実在の武将と紛らわしい仮の名札は出さない。
        g.units[0].name = '';
        rt.flags.yashichi = g.units[1];
        // 組頭と足軽にも、普通の兵と同じ死傷がある。
        rt.hostGroup = g;
      }
      if (i === 0) rt.flags.yohei = g.units[0];
      // 11/19 クラウド kaito2（battle_queue 1.8 Opus 見た目④「中盤〜終盤で周りの兵が数人」）：描かずの流しで味方の本物の兵が
      //   95人→240秒18人と溶け、義元の幕の段（450秒）で本人の40m内の味方4人・敵54人の空っぽに見えた。史実は奇襲で今川の本陣が崩れた
      //   （織田の寄せは崩れていない）。行軍の四組だけ受ける傷を割って長く保たせる（敵の数・強さ・段の筋は変えない）
      g.defMult = 2.2;
      g.onArrive = (gg) => { gg.arrived = true; gg.order = 'hold'; gg.formation = 'yari'; gg.facing = Math.PI + FIELD_TURN; };
      rt.flags.cols.push(g);
    });
    yield 1; const squadAt = rt.G.lord ? fieldPoint(-44, 13) : fieldPoint(-25, 28);
    // 預かり兵を名簿の家来に置き換えず、槍だけの小組にする。
    // 行軍の列には加えない。列の下知で自分の号令を上書きしないため。
    if (SH.flip) rt.makeSquad({ x: this.spawn.x - 3, z: this.spawn.z + 3 }, this.spawn.heading ?? FIELD_TURN, [{ kind: 'spear', n: squadN, members: [] }]);   // K661 i10：本人の組は旗本の中（本人のそば）
    else rt.makeSquad(squadAt, Math.PI + FIELD_TURN, [{ kind: 'spear', n: squadN, members: [] }]);
    rt.flags.okeSquadN = squadN;
    // 信長の馬廻
    yield 1; const nob = yield* allyGroupK(rt, { fixed: true, fullStrength: true, noGuard: true, name: '馬廻', anchor: fieldPoint(-44, 2), facing: Math.PI + FIELD_TURN, formation: 'column', order: 'hold', speed: 3.3, noRout: true },
      [...(rt.G.lord ? [] : [{ type: 'busho', n: 1, o: { name: '織田信長', invuln: true, flag: 'eiraku', horse: true, haori: 0x7a1d14 } }]), { type: 'samurai', n: 1, o: { name: '服部小平太', flag: 'eiraku', invuln: true, horse: false } }, { type: 'samurai', n: 1, o: { name: '毛利新介', flag: 'eiraku', invuln: true, horse: false } }, (typeof location !== 'undefined' && /[?&]k1224t=0(&|$)/.test(location.search) ? { type: 'busho', n: 1, o: { name: '前田利家', flag: 'eiraku', invuln: true, horse: true } } : { type: 'ashigaru', n: 1, o: { name: '前田利家', flag: 'eiraku', invuln: true, horse: false } })   /* 12/24 kaito「桶狭間の時は足軽として前田利家」：徒歩の足軽の身なり（陣笠・胴丸・槍）。?k1224t=0 で前（馬上の将） */, { type: 'busho', n: 1, o: { name: '木下雅楽助', flag: 'eiraku', invuln: true, horse: true } }, { type: 'busho', n: 1, o: { name: '中川金右衛門', flag: 'eiraku', invuln: true, horse: true } }, { type: 'samurai', n: 3, o: { flag: 'eiraku', horse: false } }, { type: 'ashigaru', n: 12, o: { flag: 'eiraku' } }]);
    yield 1; nob.path = [[-44, 2], [-44, -30]].map(fieldPathPoint);
    nob.onArrive = (g) => { g.order = 'hold'; g.formation = 'line'; g.facing = Math.PI + FIELD_TURN; };
    rt.flags.nob = nob;
    rt.flags.nobKill = [nob.units.find((u) => u.name === '服部小平太'), nob.units.find((u) => u.name === '毛利新介')];
    const hat = rt.flags.nobKill[0];
    if (hat) {
      // 接触した相手の実際の打撃で手傷を負う。時刻だけでは傷を作らない。
      hat.allyOk = true;
      rt.flags.hattoriWound = hat.onWound = (src) => {
        const hit = hat.lastHit;
        hat.onWound = null;
        rt.army.generalWounded(hat, src);
        // 共通の退場処理が胴の傷に置き換えるため、実際の命中部位を戻す。
        if (hit && hat.hit) {
          hat.hit.part = hit.part; hat.hit.res = hit.res; hat.hit.wkind = hit.wkind;
          hat.hit.from = hit.from; hat.hit.side = hit.side;
          hat.lastHit = hat.hit;
        }
        const y = rt.flags.yoshimoto;
        if (y && src?.pos && src.group === rt.flags.hatamoto &&
            Math.hypot(hat.pos.x - y.pos.x, hat.pos.z - y.pos.z) < 6) {
          rt.flags.hattoriMet = true; rt.flags.hattoriWounded = true;
          const legCut = src === y && hit && (hit.part === 'leg' || hit.part === 'thigh') && src.weapon === 'sword' && hit.res !== 'armor';
          rt.flags.hattoriLegCut = !!legCut;
          // 義元が刀で膝を斬った細部は後世の伝承。戦中は実際の手傷だけを知らせる。
          localSay(rt, hat, '服部小平太', legCut ? '膝を斬られた……新介、頼むぞ！' : '手傷を負った……新介、頼むぞ！', 3);
        }
      };
    }
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    rt.flags.attackers = [...rt.flags.cols, nob];
    // 信長の馬印（唐傘）は、馬印持ちが信長の後ろについて運ぶ
    yield 1; if (!rt.G.lord && nob.units[0]) rt.flags.uma = umaFollow(rt.world, rt.scene, nob.units[0], 'kasa');

    // 今川勢（休息中）
    const E = rt.flags.enemies = [];
    // 前の備えの無名の侍を一騎ずつ騎乗させる補完。討たれれば空馬が残る（実兵数は変えない）。
    yield 1; E.push((yield* enemyGroupK(rt, { fixed: true, noGuard: true, faction: 'imagawa', formation: 'yari', spacing: 1.5, width: 12, anchor: fieldPoint(0, -96), facing: FIELD_TURN, morale: 85, fleeDir: fieldVector(0.2, -1), aggro: 7 }, [{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'ashigaru', n: 8 }])));
    yield 1; E.push((yield* enemyGroupK(rt, { fixed: true, noGuard: true, faction: 'imagawa', formation: 'yari', spacing: 1.5, width: 12, anchor: fieldPoint(40, -92), facing: (-0.4) + FIELD_TURN, morale: 85, fleeDir: fieldVector(0.6, -1), aggro: 7 }, [{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'ashigaru', n: 4 }, { type: 'bow', n: 4 }])));
    if (SH.flip) enemyFlagKinds.add('eiraku'); else { enemyFlagKinds.add(II_FLAG); enemyFlagKinds.add(MATSUI_FLAG); }   // 敵の旗の赤い縁（kaito 10/23）。井伊・松井の組を作る前に
    // 本陣左の備え：井伊直盛（この戦で討死）。名のある将は馬上で、侍と槍に守られる。
    yield 1; E.push((yield* enemyGroupK(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '井伊直盛の備え', formation: 'yari', spacing: 1.5, width: 12, anchor: fieldPoint(-22, -118), facing: (0.3) + FIELD_TURN, morale: 85, fleeDir: fieldVector(-0.5, -1), aggro: 7 }, withFlag([{ type: 'busho', n: 1, o: { name: '井伊直盛', horse: true } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }], II_FLAG))));
    // 本陣の両脇と後方で休む組。近い敵へ備えを向ける。
    yield 1; E.push((yield* enemyGroupK(rt, { fixed: true, noGuard: true, faction: 'imagawa', formation: 'yari', spacing: 1.5, width: 12, anchor: fieldPoint(40, -124), facing: (-0.8) + FIELD_TURN, morale: 85, fleeDir: fieldVector(0.6, -1), aggro: 7 }, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 12 }])));
    yield 1; E.push((yield* enemyGroupK(rt, { fixed: true, noGuard: true, faction: 'imagawa', formation: 'yari', spacing: 1.5, width: 12, anchor: fieldPoint(-4, -134), facing: (0.2) + FIELD_TURN, morale: 85, fleeDir: fieldVector(-0.2, -1), aggro: 7 }, [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 11 }, { type: 'bow', n: 2 }])));
    // 義元が刀で戦う姿は後世の伝承を借りた補い。武将の既定の騎乗を使わない。
    yield 1; const H = yield* enemyGroupK(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '義元の旗本', formation: 'ring', yariRanks: 3, width: 12, anchor: fieldPoint(HONJIN.x, HONJIN.z + 2), facing: FIELD_TURN, morale: 100, fleeDir: fieldVector(0, -1), aggro: 6, noRout: true, spacing: 1.8 },
      [{ type: 'busho', n: 1, o: { name: '今川義元', horse: false, invuln: true, noHead: true, flagScale: 2.2 } }, { type: 'busho', n: 1, o: { name: '山田新右衛門', horse: true } }, { type: 'samurai', n: 8, o: { hp: 55, maxHp: 55 } }, { type: 'ashigaru', n: 46, o: { hp: 55, maxHp: 55 } }]);
    yield 1; rt.flags.yoshimoto = H.units[0];
    // 11/4 jin（AV7）：総大将の義元は本陣の幕の内で床几に座って休む（史実：桶狭間山で昼の休み）。寄せられると立つ（army_anim）
    H.units[0]._crouch = true;
    // 義元は主人公だけでなく味方の槍でも傷つく。首を挙げる筋は毛利新介へ結ぶ。
    H.units[0].allyOk = true;
    if (OKEYARI) H.units[0]._lgStay = true;   // ① 旗本が討たれても、義元を別の備へ移さない
    H.units[0].onWound = () => {
      // 通常の打撃からも同じ順を守る。先に深手へ進むと、退く囲みの向き直りを飛ばして討取りになっていた。
      if (rt.flags.yoshiDown || !rt.flags.koshiLeft || !O15.woundOk(rt)) return;
      // K1305（act bot 12/22 0232 の桶狭間で落ちた：H.units[0] が組の並びから外れた後に義元が傷を受け「undefined の target」）：作った時に覚えた義元を使う
      const y = rt.flags.yoshimoto || H.units[0]; if (!y) return;
      rt.flags.yoshiDown = true; rt.flags.yoshiDownT = rt.t;
      y.target = null; y.atk = null; y.swing = null;
      y.hit = { kind: 'kneel', t: 0, dur: 1.2, from: 'front', side: 1, part: 'torso', res: 'gap', heavy: true, wkind: 'thrust' };
      y.lastHit = y.hit;
      localSay(rt, rt.flags.hatamoto, '今川の旗本', '御屋形様をお守りせよ！寄せつけるな！', 3);
    };
    rt.flags.hatamoto = H;
    yield 1; rt.flags.guardStart = H.units.filter((u) => u !== H.units[0] && readyUnit(u)).length;
    H.guard = true;
    // 義元の出る位置は円陣の中央のまま。旗本は歩いて三列へ展開する。
    H.formation = 'yari';
    // 幕の前で三列に構え、近づく敵へ踏み出す。退く間は円陣へ戻す。
    H.guardSight = 24; H.guardLeash = 6; H.seekRange = 12;
    H.defMult = 1;
    for (const g of E) { g.guard = true; g.guardSight = 32; g.guardLeash = 12; g.fire = false; }
    E.push(H);
    // 本陣前・右・左の備えから道へ分ける遊びの補完。
    // 最初の六人は谷の出口手前の見張り。行軍中の小競り合いも遊びの補完。
    // 本陣への攻めは空が晴れてから信長の合図を待つ。
    // 出陣位置から三十五メートルほど離し、下知を読む前の斬り合いを避ける。
    // 同じ六人が行軍後に歩いて寄せる。合図や本陣の守りは変えない。
    // 二の組は坂道に残し、雨上がりの下知の後に戦う。
    // 11/4 布陣図：坂道の三組は高根山に出た松井宗信の先手（本陣と織田の間）。三の組は松井本人が馬上で、侍と槍に守られる。
    yield 1; rt.flags.road = [[-12, -60], [-1, -64], [16, -94]].map(([x, z], i) => {
      const g = enemyGroup(rt, { fixed: true, noGuard: true, faction: 'imagawa',
        name: '松井宗信の先手' + ['一の組', '二の組', '本隊'][i], formation: 'yari',
        spacing: 1.3, width: i === 2 ? 8 : 6, anchor: fieldPoint(x, z), facing: FIELD_TURN,
        morale: i === 2 ? 90 : 70, aggro: 0, fleeDir: fieldVector(0, -1), noRout: i === 2 },
        withFlag(i === 2
          ? [{ type: 'busho', n: 1, o: { name: '松井宗信', horse: true } }, { type: 'samurai', n: 2, o: { horse: true } }, { type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }]   // K338：天王寺の物差しで、松井の本隊に馬廻の騎馬二騎と槍を足して厚く
          : [{ type: 'ashigaru', n: i === 0 ? 6 : 8 }, { type: 'ashigaru', n: 2, o: { weapon: 'sword', reach: 1.75 } }], MATSUI_FLAG));
      E.push(g);
      return g;
    });
    rt.flags.roadStep = -1;
    // 11/6 critic60：松井宗信が馬で坂を去り（生きたまま百歩先へ）、③が松井を見ないまま済んでいた。
    //   史実の松井は本陣を救けようとして討死。本隊は松井が討たれるまで崩れず、松井は退かない。
    yield 1; rt.flags.matsui = rt.flags.road[2].units.find((u) => u.name === '松井宗信');
    yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
    if (rt.flags.matsui) rt.flags.matsui.noFlee = true;

    // 主君で遊ぶ時も、所在が確定していない者から義元の居場所を聞かせない。
    if (rt.G.lord) {
      rt.flags.nobSeen = true;
      rt.setPhase('brief');
      // 公記：中島砦を出る時はまだ降らず、山際へ寄せた所で急な雨。出る時は雨雲の下の曇り。
      rt.world.setTime('after'); rt.world.setRainTarget(0);   // kaito 11/9 夜：曇り→風→雨→強い雨。降り出すまでは遠くの今川の大軍が見える曇り（嵐の空は sugoi.js が雨と共に）
      yield 1; rt.obj('honjin0', '馬廻の旗に続き、谷を下って今川へ寄せよ', 'main');
      localSay(rt, rt.player.u, '織田信長', '分捕りはするな。敵へかかれ！', 4); // 公記「分捕をなすべからず、打捨てになすべし…只励むべし」。雨はまだ知らぬ
      rt.after(4, () => this.brief(rt));
    } else {
    rt.banner('丸根・鷲津の砦が落ちた', '昼まで今川勢が優勢。信長は中島砦を出る');
    rt.obj('talk', '組の旗のそばへ行け', 'main');
    rt.marker('genpachi', () => this.squadFlagPosition(rt), '組の旗', { guideFlag: true, group: rt.hostGroup, guideRadius: JOIN_RADIUS });
    rt.setPhase('brief');
    yield 1; rt.world.setTime('after'); rt.world.setRainTarget(0);   // kaito 11/9 夜：曇り→風→雨→強い雨。降り出すまでは遠くの今川の大軍が見える曇り（嵐の空は sugoi.js が雨と共に）
    localSay(rt, rt.flags.yashichi, '弥七', `おう、${nm(rt)}。組頭のそばへ寄れ。じきに出るぞ`, 4);
    }
    // 紙（battle_events_1101）：丸根・鷲津が攻められた事と、そこにいた人を台詞で知らせる。元康は今川方のまま。
    rt.after(6, () => { if (!rt.over) rt.say('組頭 源八', '松平勢が丸根を落とした。佐久間大学殿は討死じゃ', 5); });
    rt.after(12, () => { if (!rt.over) rt.say('組頭 源八', '鷲津も朝比奈勢に落とされた。あの煙じゃ', 5); });
    // 内部の史実札（HIST_A=根拠強い／HIST_B=推定復元／GAME_C=ゲーム補完）。表には出さない
    rt.flags.hist = { honjin: 'HIST_B', oketaniTerrain: 'HIST_B', rain: 'HIST_A', nakajimaFort: 'HIST_B', distantArmies: 'GAME_C', takane: 'HIST_B', denrakutsubo: 'HIST_B', kamagaya: 'HIST_B', baggage: 'GAME_C', villageStream: 'GAME_C' };
    // 今川の小荷駄（本陣の北の窪みに荷車と俵。遠景の隊と荷）
    yield 1; const baggage = DA0(rt, scenery);
    // 本陣周辺六千のうち、戦う範囲の外にいる控えを軽く描く。大高の別働勢は置かない。
    const DA = (x, z, w, d, count, facing, armor, flag, seed, kind) => KT.farHost(rt, fieldX(x, z), fieldZ(x, z), w, d, count, facing + FIELD_TURN, armor, flag, seed, kind);
    // 11/3：描いただけの控えは、義元の退き道（東の窪み）と幕の周りから百歩ほど離す。近づける所に置かない（AA）
    rt.flags.imaDA = [DA(-20, -205, 70, 16, 300, 0, 0x3f2a24, 'imagawa', 3, 'mixed')];
    [[110, -190, 32, 16, 180, -0.3, 'spear'], [-95, -175, 30, 20, 160, 0.4, 'mixed']]
      .forEach(([x, z, w, d, n, f, kind], i) => rt.flags.imaDA.push(DA(x, z, w, d, kind === 'cavalry' ? 110 : n, f, i % 2 ? 0x3a3026 : 0x3f2a24, 'imagawa', 11 + i, kind)));
    // 荷の護衛も知らせを受けて退く。近づけば既存の総枠で本物へ替わる。
    yield 1; rt.flags.imaDA.push(baggage);
    // 奥の控えと荷駄は本物へ替えない。迷って本陣の後ろへ寄ると、今川が百人以上湧いて250人の枠を超えた（10/7）。
    for (const m of rt.flags.imaDA) m.army.noWake = true;
    // 落ちた丸根・鷲津の煙のそばと大高方面に、別働の槍列を分ける。
    // 人数・細かな持ち場と移動は遊びの補い。本陣周辺六千の表示には足さない。
    rt.flags.detached = [[MARUNE.x, MARUNE.z + 40], [WASHIZU.x, WASHIZU.z + 40], [ODAKA.x + 220, ODAKA.z + 250]].map(([x, z], i) => {
      const m = rt.world.addDistantArmy({ x, z, w: 22, d: 10, count: 72, facing: -Math.PI / 2,
        armor: 0x3f2a24, mon: 'imagawa', seed: 151 + i, kind: 'spear', host: false });
      m.army.hist = 'GAME_C';
      m.advance(18, 36 + i * 6);
      return m;
    });
    // 11/6 布陣図との照らし：鳴海城には今川方の岡部元信が籠もっていた（義元の死後も城を守り、首と引き換えに退く）。
    //   前は鳴海城に柵と櫓だけで兵がいなかった。城の内に槍の守りを軽く置く（本陣周辺六千の数には足さない）。
    yield 1; {
      const m = rt.world.addDistantArmy({ x: NARUMI_JO.x, z: NARUMI_JO.z - 4, w: 24, d: 14, count: 60, facing: Math.atan2(NAKAJIMA.x - NARUMI_JO.x, NAKAJIMA.z - NARUMI_JO.z),
        armor: 0x3f2a24, mon: 'imagawa', seed: 161, kind: 'spear', host: false });
      m.army.hist = 'HIST_B';
      rt.flags.detached.push(m);
    }
    // 織田の後詰（善照寺砦の方）
    rt.flags.jinSaku = KT.farHost(rt, ZENSHOJI.x, ZENSHOJI.z, 30, 40, 80, Math.PI + FIELD_TURN, 0x2a2622, 'oda', 4, 'spear');
    // 織田の本隊（二千ほど）：行軍が始まると、組の後ろから山あいの道を続いてくる
    rt.flags.far = [];
    yield 1; for (let i = 0; i < 8; i++) {
      yield 1; const q = farArmy(rt, fieldX(0, 200), fieldZ(0, 200), 5, 12, 36, FIELD_TURN, 0x2a2622, i % 3 === 1 ? 'eiraku' : 'oda', 70 + i);
      const side = i % 2 ? 3 : -3;
      // 道の途中（組が待つ谷の手前）で止まる。組の待つ所を通り抜けて、戦う兵と重ならないように
      // 11/3：組のすぐ後ろ（十五〜三十歩）に描いただけの兵を止めない。谷の奥で控えとして止める（AA・AF）
      q.path = [[side, 200], ...P1.filter(([, z]) => z > 66).map(([x, z]) => [x + side, z]), [-40 + (i % 4) * 11, 50 + Math.floor(i / 4) * 13]];
      q.s = -i * 14;   // 間をあけて続く
      q.m.visible = false;
      // 行き来する本隊を本物の兵へ替えない（250人の枠を守る。帰り道で味方が湧かない）。
      q.a.noWake = true;
      rt.flags.far.push(q);
    }
    // 11/4：攻め道の両脇の軽い作りの押し合い（近づくと消える影の戦い）はやめる（kaito AA・AP9）。戦うのは本物の兵だけ。
    rt.flags.wings = [];
    yield 1; scenery.finish();
    // 11/6 critic60：本陣の脇の茅葺きの詰所が「義元の本陣が農家」に見えた。桶狭間山の野陣は陣幕と幟だけ（家は置かない）。
    buildBattleJin(rt);
    // 名のない敵の侍に仮名を付けない（11/1 kaito D 節：頭上の名は名のある武将だけ。仮名の札が乱戦に並んでいた）。
    // 備え表の共通接続で槍列へ戻される旗本を、義元中心の囲みへ戻す。
    H.formation = 'ring'; H.leader = rt.flags.yoshimoto;
    for (let i = 0; i < H.units.length; i++) {
      yield 1; const u = H.units[i], q = H.slotPos(i, H.initial);
      u.pos.x = q.x; u.pos.z = q.z; u.pos.y = rt.world.heightAt(q.x, q.z); u.mesh.position.copy(u.pos);
    }
    for (let i = 0; i < rt.flags.attackers.length; i++) {
      const g = rt.flags.attackers[i];
      g.yariRanks = 3; g.okeSide = [-12, 12, 0, -6, 4][i]; g.okeBack = i === 4 ? 9 : 3;
    }
    O15.install(rt, this, { fieldPoint, fieldVector, honjinWay, localPoint, FIELD_TURN, HONJIN, enemyGroup, allyGroup, RAIN_WAIT, FAR: { ZENSHOJI, WASHIZU, NARUMI_JO, ODAKA } });
  },

  // 軽い本隊は行軍だけを表す。接触域へは押し込まず、実兵と重ねない。
  moveFar(rt, dt) {
    if (rt.phase !== 'march' && rt.phase !== 'assault' && !rt.flags.victory) return;
    for (const q of rt.flags.far) {
      if (rt.flags.victory && q.returnWaiting) continue;
      if (!q.done) q.s += dt * 2.5;
      // 入れ物は隊ごとに一つ。毎コマ位置の物を作らない。
      const p = q.walk || (q.walk = { x: 0, z: 0, h: 0, end: false });
      let left = Math.max(0, q.s);
      for (let i = 1; i < q.path.length; i++) {
        const a = q.path[i - 1], b = q.path[i], length = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (left <= length || i === q.path.length - 1) {
          const k = length > 0 ? Math.min(1, left / length) : 1;
          p.x = a[0] + (b[0] - a[0]) * k; p.z = a[1] + (b[1] - a[1]) * k;
          p.h = Math.atan2(b[0] - a[0], b[1] - a[1]); p.end = left >= length && i === q.path.length - 1;
          break;
        }
        left -= length;
      }
      q.done = p.end; q.m.visible = q.s > 0;
      moveFar(rt, q, fieldX(p.x, p.z), fieldZ(p.x, p.z), (p.end ? rt.flags.victory ? 0 : Math.PI : p.h) + FIELD_TURN);
    }
  },
  brief(rt) {
    if (rt.over || rt.flags.ending || rt.phase !== 'brief' || rt.flags.briefed) return;
    rt.flags.briefed = true;
    rt.flags.briefWaitDuration = DEPART_WAIT;
    rt.flags.briefReadyAt = rt.t + DEPART_WAIT;
    rt.uninteract('talk');
    rt.obj('talk', '組の旗のそばで槍を揃えよ', 'main', true);
    // 仲間が歩き出した時に、次の集合先のピンを出す。
    rt.after(DEPART_WAIT, () => O15.muster15(rt, this) || this.startMarch(rt));   // 中島砦の下の集まり（okehazama/muster.js）
  },
  startMarch(rt) {
    if (rt.over || rt.flags.ending || rt.phase !== 'brief') return;
    rt.setPhase('march'); rt.flags.marchBegan = rt.t; rt.objDone('talk'); rt.objRemove('talk'); rt.objRemove('honjin0');
    rt.flags.speechCheckAt = 0; this.clearOldSpeech(rt);
    this.marchFlag(rt);
    // 兵が歩き出し、行き先が替わる瞬間を同じ合図の音で伝える。
    rt.army.playFar('sig_susume', rt.flags.genpachi?.pos || rt.player.u.pos, 1);
    localSay(rt, rt.hostGroup, '組頭', '谷を下れ！　山際へ寄せるぞ！', 3);
    // 合図で移し直さず、同じ兵が林の低地から歩いて接近する。
    for (const g of rt.flags.cols) { g.arrived = false; g.order = 'path'; g.pathIdx = 0; }
    rt.flags.nob.order = 'path'; rt.flags.nob.pathIdx = 0;
    // 谷と雨で遠くの列に気づきにくい。至近の敵には普段どおり応戦する。
    for (const g of rt.flags.enemies) g.guardSight = 16;
    // 雨は谷を下る途中（山際へ寄せた所）から降らせる（march）。
    rt.banner('谷を下る', '谷の出口の組の旗へ進め');
    this.march(rt);
    OTUT.start(rt);
  },
  marchFlag(rt) {
    const end = rt.hostGroup.path[rt.hostGroup.path.length - 1];
    // ⑥の引き揚げ先：組が谷を下りきった出口の一点（印の仕組みが動かす入れ物とは別に写して残す）。
    rt.flags.exitSpot = { x: end[0], y: rt.world.heightAt(end[0], end[1]), z: end[1] };
    // 隊の手前の空き地を、ピンと到着判定の共通の中心にする。
    // 出発時に固定し、歩く本人や兵に合わせて動かさない。
    const p = shPos(rt), dx = p.x - end[0], dz = p.z - end[1];
    // 集合の輪を隊の中へ重ねず、列へ着く手前で合流できるようにする。
    const d = Math.hypot(dx, dz), offset = Math.min(10, d);
    const x = end[0] + (d ? dx / d * offset : 0), z = end[1] + (d ? dz / d * offset : 0);
    rt.flags.marchPinPos = { x, y: rt.world.heightAt(x, z), z };
    rt.flags.marchGoal = rt.flags.marchPinPos;
    // 遠い兵の頭上に見える一本を追わせず、組と同じ道を短い区切りで示す。
    // 点は出発時だけ作り、毎コマは番号だけを進める。
    const pins = rt.flags.marchPins = [];
    let fromX = p.x, fromZ = p.z;
    const path = rt.hostGroup.path;
    for (let i = 1; i < path.length; i++) {
      const toX = i === path.length - 1 ? x : path[i][0];
      const toZ = i === path.length - 1 ? z : path[i][1];
      const steps = Math.ceil(Math.hypot(toX - fromX, toZ - fromZ) / 16);
      for (let j = 1; j <= steps; j++) {
        const px = fromX + (toX - fromX) * j / steps;
        const pz = fromZ + (toZ - fromZ) * j / steps;
        pins.push({ x: px, y: rt.world.heightAt(px, pz), z: pz, key: 'march-' + pins.length });
      }
      fromX = toX; fromZ = toZ;
    }
    rt.flags.marchPinIndex = 0;
    rt.obj('col', '谷の出口の組の旗へ進め', 'main');
    if (!rt.flags.zenshojiSaid) {
      rt.flags.zenshojiSaid = true; rt.say('組頭 源八', '殿に続け。中島砦から今川の本陣へ！', 5);
      // 佐々政次・千秋季忠の三百ほどの先駆けは、正午ごろ今川の前で討死した（信長公記）。
      rt.after(24, () => { if (!rt.over && rt.phase === 'march') rt.say('組頭 源八', '佐々殿と千秋殿が討死じゃ。組から離れるな', 5); });
    }
    rt.marker('genpachi', rt.flags.marchGoal, '組の旗', { guideFlag: true, group: rt.hostGroup, guideRadius: JOIN_RADIUS });
  },
  update(rt, dt) {
    // 12/26：行軍の前に閉じて「途中から続ける」と、段0の続け方が戦の段を 'battle' にするので、旗のそばの下知（brief）が起きず、
    //   「組の旗のそばへ行け」のまま出立しなかった（下知の後の記録は下知の印 briefed も戻り、出立の約束は戻らない）。集まりの段へ戻し、下知をもう一度受ける
    if (G1226OD && rt.resumedFrom === '@start' && !rt._odBrief) { rt._odBrief = true; if (rt.phase === 'battle' && !rt.flags.marchBegan) { rt.setPhase('brief'); rt.flags.briefed = false; } }
    crowdRescue(rt);
    // 11/30 クラウドす（K659・mem_budget 300 --mobile 描かず 5秒刻み：始めから 286〜291・本陣の段の入り 287・二百四十秒まで 260〜270＝上限250越え）：
    //   高遠・山崎と同じ共通の手で、見えない所で待つ（hold・yari）組の名の無い徒の兵だけ携帯で外す。本陣の旗本（義元の囲み）は減らさない。待ちの段は雨宿りの波の前に二百三十まで空ける
    // 上限の値だけ替え、設定と判定関数は戦の間ずっと使い回す。
    const memOptions = rt.flags.okeMemOptions || (rt.flags.okeMemOptions = {
      cap: 240, skip: (g) => g === rt.flags.hatamoto,
    });
    memOptions.cap = rt.phase === 'wait' ? 220 : 240;
    try { takatoMemCap(rt, dt, memOptions); } catch (e) { /* そのまま */ }
    // 12/12 22 UTC クラウドさ（重さ）：描かず iPhone 見なしで 36〜76秒に生きた兵 289〜298（上限 240）＝谷の南の布陣の織田の待ちの備（信長の馬廻り・本隊の後ろ・本隊の徒 各二十四人）が
    //   本人の四十m 外・カメラの後ろでも上の上限では外れない。共通の keepAllyTrim（志賀・大河内・根白坂と同じ）を重ねる。?k1212oke=0 で前
    const trimOptions = rt.flags.okeTrimOptions || (rt.flags.okeTrimOptions = { off: K1212OKE });
    try { keepAllyTrim(rt, rt.phase === 'wait' ? 220 : 240, trimOptions); } catch (e) { /* そのまま */ }
    // 11/21 クラウド k365-cloud-23（司令塔・cloud-27：撮る bot が段1『組に合流し、雨の谷を下る』を抜けず145秒に敵の中で倒れる・味方397→120）：
    //   布陣の今川の休む備（_fjR・千三百余）が開戦四十秒から雨の谷の合流の場へ寄せ、行軍の組を溶かしていた。史実の今川は桶狭間山で休んでいて
    //   信長の寄せに気付かなかった（docs/fujin/okehazama.md）。行軍と待ちの段（本陣の段の前）は、布陣の今川の備を元の持ち場で休ませる
    //   （寄せの強さを零・持ち場に止める）。本陣の段に入ったら元の強さへ戻す。数・刃・固さは変えない
    { const P = rt.player?.u, rest = rt.phase !== 'assault';
      if (P && rt.t >= (rt.flags._okeRestT || 0)) {
        rt.flags._okeRestT = rt.t + 1;
        if (K1832M && !SH.flip) holdMatsui(rt, rest);
        for (let _i2837 = 0, _a2837 = rt.army.groups; _i2837 < _a2837.length; _i2837++) { const g = _a2837[_i2837];
          if (!g._fjR || g.routed || !g.count) continue;
          if (g.team === SH.oda) {
            // 12/16 05 UTC クラウドか（重さ・桶狭間 実機 16.5fps）：谷の南の布陣の織田の待ちの備（信長の馬廻りの後ろ・本隊の徒・本隊の後ろ）が
            //   行軍の段の23秒から寄せの強さ22・探り40で持ち場を五十m 離れて松井の先手へ駆け、休む今川の備まで起こして斬り合い、
            //   生きた兵が 330 まで増えていた（道具 _ka_okeo.mjs）。史実の寄せは雨上がりの本陣の段から（docs/fujin/okehazama.md）。
            //   本陣の段までは持ち場で構え、寄られた時だけ受ける（十六m）。本陣の段で元の強さへ戻す。元の戦だけ（i10 は変えない）。?k1216okeo=0 で前
            if (SH.flip || K1216OKEO) continue;
            if (rest) {
              if (!g._okeRest) g._okeRest = { aggro: g.aggro, seek: g.seekRange, stay: g.stay, anchor: g.anchor ? { x: g.anchor.x, z: g.anchor.z } : null };
              g.aggro = Math.min(g._okeRest.aggro ?? 15, 15); g.seekRange = 16; g.stay = true; g.order = 'hold'; g.focus = null;
              if (g._okeRest.anchor) g.anchor = g._okeRest.anchor;
            } else if (g._okeRest && !g._okeRest.done) {
              g._okeRest.done = true; g.aggro = Math.max(g._okeRest.aggro ?? 22, 22); g.seekRange = Math.max(g._okeRest.seek ?? 40, 40); g.stay = false; g.order = 'attack';
            }
            continue;
          }
          if (rest) {
            if (!g._okeRest) g._okeRest = { aggro: g.aggro, seek: g.seekRange, stay: g.stay, hist: g.histStay, anchor: g.anchor ? { x: g.anchor.x, z: g.anchor.z } : null };
            g.aggro = 0; g.seekRange = 0; g.stay = false; g.order = 'hold'; g.focus = null;
            // 12/16 クラウドし（重さ・か 05 UTC の【未】）：休ませた今川の備を、全戦共通の全力（all_out.js ①の「見える敵へ」）が半秒ごとに「かかれ」（aggro20・探り百十m）へ戻し、
            //   この一秒ごとの掛け直しと引き合っていた（行軍・待ちの段 60〜120秒で 1072回・道具 _shi_okewake.mjs）。休む間は全力の下知から外す（histStay・本陣の段で元へ）。?k1216oah=0 で前
            if (!K1216OAH) g.histStay = true;
            if (g._okeRest.anchor) g.anchor = g._okeRest.anchor;
          } else if (g._okeRest && !g._okeRest.done) {
            g._okeRest.done = true; g.aggro = g._okeRest.aggro; g.seekRange = g._okeRest.seek; g.stay = g._okeRest.stay;
            if (!K1216OAH) g.histStay = g._okeRest.hist;
          }
        }
      }
    }
    loneGeneralTick(rt);
    // 11/20 クラウド k365-cloud-23（kaito_now ③・K495「本陣より後ろで突っ立つだけの塊を無くす」）：本陣の段（assault）で、本人から百三十m より
    //   遠くに一度も斬り合わず立つ味方の遠くの備を、本人の後ろ十八m へ駆けさせ、着いたら攻めにかからせる（味方を出すだけ。敵は弱めない）。
    //   行軍の組（F.cols・合流する組）は動かさない（行軍の段で動かすと『組に合流できず』で負けた）
    if (rt.phase === 'assault' && rt.t >= (rt.flags._okeFarT || 0) && rt.player.u.alive && !rt.flags.ending) {
      rt.flags._okeFarT = rt.t + 5;
      const P = shMe(rt), cols = rt.flags.cols || [];   // K661：i10 では元の本人の代わり（織田の側）
      for (let _i2856 = 0, _a2856 = rt.army.groups; _i2856 < _a2856.length; _i2856++) { const g = _a2856[_i2856];
        if (g.team !== P.team || !g._far || !g.stay || g.routed || !g.count || g._okeFarGo || cols.includes(g) || g === rt.hostGroup) continue;
        const c = g.center?.(); if (!c || Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 130) continue;
        g._okeFarGo = true; g.stay = false; g.fixed = false; g.fire = true;
        const dx = c.x - P.pos.x, dz = c.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
        g.order = 'move'; g.dest = { x: P.pos.x + dx / l * 18, z: P.pos.z + dz / l * 18 };
        g.onArrive = (q) => { q.order = 'attack'; q.aggro = 14; q.seekRange = 40; q.onArrive = null; };
      }
    }
    // 11/19 クラウド kaito2（司令塔：cloud-34 の流しで本陣の段に「斬り合う相手が少ない」）：義元の幕へ向かう段と幕の前の段で、
    //   本人の二十五歩内に兵のいる敵の組だけ寄せの強さ（aggro 14・seekRange 20）を上げる（箕作・野田福島の cloud-26 と同じ形・一度上げたら戻さない）。
    //   数・刃・固さは変えない。床几を離れて退く義元の旗本は筋書きのまま
    if (rt.phase === 'assault' && !rt.flags.ending && rt.player.u.alive && rt.t >= (rt.flags.okeAggT || 0) && /義元の幕の(?:入口|口)へ進め|義元の幕の口から攻め入れ|幕の前で義元の旗本を破れ/.test(rt.flags.attackText || '')) {
      const F = rt.flags; F.okeAggT = rt.t + 1;
      const P = shPos(rt);
      for (let _i2871 = 0, _a2871 = rt.army.groups; _i2871 < _a2871.length; _i2871++) { const g = _a2871[_i2871];
        if (g.team === SH.oda || g.okeAgg || !g.units?.length || g.civ || g.routed || (F.koshiLeft && g === F.hatamoto)) continue;
        let near = false;
        for (let _i2874 = 0, _a2874 = g.units; _i2874 < _a2874.length; _i2874++) { const u = _a2874[_i2874]; if (u.alive && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 25 && Math.abs(u.pos.y - P.y) < 3) { near = true; break; } }
        if (!near) continue;
        g.okeAgg = true; g.aggro = Math.max(g.aggro || 0, 14); g.seekRange = Math.max(g.seekRange || 0, 20);
      }
    }
    // 11/17 クラウド kaito2 K365（司令塔：桶狭間が長い・cloud-07 の照らし 1339秒）：輿を捨てて退く義元へ誰も届かないと、深手→毛利新介の討取りへ進まず、
    //   旗本の段が四〜七分続いた。輿を捨てて百二十秒で、服部小平太の槍が届いた事にして深手に、深手から六十秒たっても首が挙がらなければ毛利新介が首を取る
    { const F = rt.flags, y = F.yoshimoto;
      if (y && y.alive && !F.victory && !F.ending && rt.player.u.alive) {
        if (F.koshiLeft && !F.yoshiDown && rt.t - (F.koshiLeftT ?? rt.t) > 120) { F.turnBack = Math.max(F.turnBack || 0, 3); F.koshiLeftT = Math.min(F.koshiLeftT, rt.t - 81); y.onWound?.(); }
        // 11/29 クラウドか【難】K656（一戦 1052〜1186秒・深手から首まで 190〜254秒）：深手の後も旗本の円陣が義元の体に張り付き、
        //   毛利の槍が三歩へ届かず、K708 の本物の一撃待ちのまま止まった。深手から四十秒で、義元のそばの旗本は主を見捨てて西の谷へ崩れる
        //   （公記：三百騎が五十騎になり、旗本は散った）。倒しはしない。空いた所へ毛利と馬廻が本当に寄せて討つ。
        if (F.yoshiDown && rt.t - (F.yoshiDownT ?? rt.t) > 40 && !F.ringBroke && F.hatamoto) {
          F.ringBroke = true;
          const fd = fieldVector(-0.862, 0.507);
          for (let _i2890 = 0, _a2890 = F.hatamoto.units; _i2890 < _a2890.length; _i2890++) { const u = _a2890[_i2890];
            if (u === y || !readyUnit(u) || u.isPlayer || Math.hypot(u.pos.x - y.pos.x, u.pos.z - y.pos.z) > 9) continue;
            u.fleeing = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.charging = false; u.aiT = 0;
            u.moraleFleeDir = { x: fd.x, z: fd.z }; u.noTarget = true;
          }
        }
        // 12/10 クラウドさ（おかしい所 151・写真 s4 670〜681秒）：この六十秒の保険は本人がどこにいても義元を消し、本人は幕の外の空き地で
        //   「今川義元 討ち死に」の札だけを見た。本人が二十五歩の内で幕・丘に遮られない所に来るまで待ち、毛利の手で討つ（?k151=0 で前）。
        // 討取りを待つ時だけ視線を調べる。行軍中や深手になる前には使わない。
        if (F.yoshiDown && rt.t - (F.yoshiDownT ?? rt.t) > 60 && !F.yoshiForceKill) {
          const seeK151 = typeof location !== 'undefined' && location.search.includes('k151=0') ||
            ((q) => Math.hypot(q.x - y.pos.x, q.z - y.pos.z) < 25 && !rt.army.wallBetween(q, -1, y.pos) && !rt.army.terrainBlocks(q, y.pos))(shPos(rt)) ||
            rt.t - (F.yoshiDownT ?? rt.t) > 180 && !CHASE_OWED.has(rt);   // 12/10 クラウドさ（二人目）：本人が来ないまま百八十秒たてば今まで通り締める（止まらせない）
          if (seeK151) { F.yoshiForceKill = true; y.invuln = false; rt.army.kill(y, readyUnit(F.nobKill?.[1]) ? F.nobKill[1] : null); }
        }
      }
    }
    const F = rt.flags;
    // 11/17 クラウド kaito2 K365（iMac の検品 kenpin/okehazama_3koma.jpg）：坂と井伊の段で組が討たれ、義元の旗本の段（455秒）で「組0/5」の本人ひとりになった。
    //   旗本の段へ入る所で組が全滅していれば、後ろの組の者が一度だけ追い付く（同じ人数・本人の後ろ）
    if (!SH.flip && !F.squadRejoined && (F.o15?.sakaT || F.entered) && !F.ending && !rt.over && rt.player.u.alive && rt.squad?.length && !rt.squad.some((u) => u.alive && !u.gone)) {
      F.squadRejoined = true;
      const p = rt.player.u.pos, h = rt.player.u.heading ?? 0;
      rt.makeSquad({ x: p.x - Math.sin(h) * 4, z: p.z - Math.cos(h) * 4 }, h, [{ kind: 'spear', n: F.okeSquadN || 3, members: [] }]);
      rt.say('組頭', '後ろの者も来たぞ！　揃って幕へかかれ！', 3);
    }
    // 雨に濡れた指物は白く光る板にならない（10/29 点付け：白い板の幟）。兵の指物・幟の布の材質（紋の絵を持つ物）を、
    // この戦の間だけ濡れて沈んだ色へ。材質は戦をまたいで共有なので、元の色を覚えて戦の終わりに戻す。五秒に一度、新しく出た兵の分を拾う。
    if ((F.wetFlagAt = (F.wetFlagAt ?? 0) - dt) <= 0) {
      F.wetFlagAt = 5;
      const keep = F.wetFlagMats || (F.wetFlagMats = new Map());
      // K643：捨てられた兵の材質を控えに抱え続けない（桶狭間 10分で 39→75）。捨てた時に控えから外す
      F.wetFlagGone ||= (e) => { keep.delete(e.target); e.target.removeEventListener('dispose', F.wetFlagGone); };
      const scan = F.wetFlagScan || (F.wetFlagScan = []);
      if (!scan.length) scan.push(rt.world.scene);
    }
    // 全景の探索を一コマへ集めない。配列は使い回し、材質の変更は元ごとに一度だけ。
    const scan = F.wetFlagScan;
    if (scan?.length) {
      const keep = F.wetFlagMats, gone = F.wetFlagGone;
      for (let n = 0; n < 256 && scan.length; n++) {
        const o = scan.pop();
        for (let i = o.children.length - 1; i >= 0; i--) scan.push(o.children[i]);
        const m = o.material;
        if (!m || Array.isArray(m) || !m.color || !m.map?.userData?.mon || m.userData.okeWet || keep.has(m)) continue;
        // 探索を待つ間に場から外れた兵の材質は、新たに控えへ抱え込まない。
        let parent = o;
        while (parent && parent !== rt.world.scene) parent = parent.parent;
        if (!parent) continue;
        keep.set(m, m.color.getHex()); m.addEventListener('dispose', gone); m.color.multiplyScalar(0.62).multiply(OKE_WET_TINT);
      }
    }
    // 11/13 全32戦を天王寺の水準に（クラウドC）：松井の先手の後ろ、本陣の手前に松井宗信の後備（二線）を二組置く。
    //   行軍の間は雨の中で槍を立てて動かず（林の中を進む本人の三十〜六十m 先に今川の大軍が見える）、総懸かりの後に一組ずつ時間差で迎え撃ちに出る。
    if (!F.kohei && rt.t > 1) {
      F.kohei = [[76, -22], [72, 4]].map(([x, z]) => {
        const g = enemyGroup(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '松井宗信の後備', formation: 'yari', spacing: 1.4, width: 8, anchor: { x, z }, facing: FIELD_TURN,
          morale: 75, aggro: 15, seekRange: 16, order: 'hold', noRout: true, fleeDir: fieldVector(0, -1) }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: TOUCH ? 6 : 18 }]);   // 11/30 クラウドす K659：携帯 10→6（行軍と待ちの段の土台が 250 で、波の分の空きが無かった）
        if (g) { g.fire = false; g.stay = true; F.enemies.push(g); }   // stay：全軍の采配（ai.js・all_out.js）に呼ばれず、下知まで持ち場で待つ
        return g;
      }).filter(Boolean);
    }
    if (rt.phase === 'assault' && F.kohei && !F.ending) {
      F.koheiT ??= rt.t;
      F.kohei.forEach((g, i) => { if (!g.koheiGo && rt.t - F.koheiT > 20 + i * 25 && g.count > 0 && !g.routed && g.order === 'hold') { g.koheiGo = true; g.stay = false; g.noRout = false; g.morale = Math.max(g.morale, 75); g.order = 'attack'; g.aggro = 12; g.seekRange = 26; g.focus = null; } });
    }
    // 11/13 司令塔 K001・K075（係三：本陣に入る前の斬り合いから）：突撃の段は、敵の二陣・味方の二陣が本人の前後で待ち、薄い所へ一組ずつ出る（depth_reserve.js）
    // K661：i10（本人は今川）は本人から見た敵・味方の待つ備を入れ替える（今川の二陣・織田の新手の組と数はそのまま）
    const okeImaRes = F.okeImaRes || (F.okeImaRes = { limit: 12, make: (r, at) => enemyGroup(r, { fixed: true, noGuard: true, faction: 'imagawa', formation: 'yari', spacing: 1.5, width: 18, anchor: at, facing: FIELD_TURN, morale: 85, aggro: 15, seekRange: 22, order: 'hold' }, [{ type: 'samurai', n: 6 }, { type: 'ashigaru', n: 22 }]) });
      // 11/20 クラウドか：味方の新手 六→十二組（六組を出し切った三百六十秒の後、本人の周りの味方が九人まで痩せた）
    const okeOdaRes = F.okeOdaRes || (F.okeOdaRes = { limit: 12, make: (r, at) => allyGroup(r, { fixed: true, fullStrength: true, noGuard: true, name: '織田の新手', anchor: at, facing: Math.PI + FIELD_TURN, formation: 'yari', order: 'hold', noRout: true, morale: 100, aggro: 15, seekRange: 16 }, [{ type: 'samurai', n: 4 }, { type: 'ashigaru', n: 16 }]) });
    const reserveOptions = F.okeReserveOptions || (F.okeReserveOptions = {
      active: (r) => r.phase === 'assault' && !r.flags.victory && !r.over && !r.flags.ending,
      allyBandMin: 20, allyDist: 42,
    });
    // 12/01 K630 stall_kick 係 Mac（Chrome 自動遊び 874×402：幕の前に入った 289秒の後も今川の二陣が波で出続け、本人の十二m 内の敵 150・味方 16 で 397〜406秒に倒れた）：
    //   幕の前に入った後は今川の新しい波を作らない（待つ備はその場に残る・i10 の織田の新手は変えない）
    reserveOptions.enemy = SH.flip ? okeOdaRes : (F.entered ? null : okeImaRes);
    reserveOptions.ally = SH.flip ? okeImaRes : okeOdaRes;
    depthReserve(rt, reserveOptions);
    // 11/20 クラウドか（kaito_now 3 主人公が一人にならない）：突撃の後半（480秒）、出た織田の新手と攻める組が六十〜百五十 m 後ろで今川の備と斬り合い続け、
    //   本人の三十 m 内の味方 1・敵 36 になっていた（描かずの数え 携帯）。二十八 m より離れた味方の攻める組は、二秒ごとに陣を本人の十二 m 脇（来た側）へ寄せ、本人に一番近い敵を狙わせる
    if (rt.phase === 'assault' && !F.victory && !F.ending && !rt.over && rt.t >= (F.okeNearT || 0) && rt.player.u.alive) {
      F.okeNearT = rt.t + 2;
      const me = shMe(rt), P = me.pos;   // K661：i10 では元の本人の代わり（織田の側）のそばへ織田の組を寄せる
      let foe = null, fd = 45;
      let fr30 = 0;
      for (let _i2951 = 0, _a2951 = rt.army.units; _i2951 < _a2951.length; _i2951++) { const u = _a2951[_i2951]; if (!u.alive || u.gone || u.isPlayer) continue; const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (u.team === me.team) { if (d < 30 && !u.fleeing) fr30++; continue; } if (u.fleeing || u.noTarget || u.woundOut) continue; if (d < fd) { fd = d; foe = u; } }
      // 11/20 クラウドか（続き）：待つ新手（二十人×二組）が四十〜六十 m 後ろに立ち続け、その四十人が「七十 m 内の味方」に数えられて出る目安（三十人未満）に届かず、
      //   本人の三十 m 内の味方は 2〜8 のまま（描かずの数え 360・480秒）→三十 m 内の味方が十二人より少なければ、待つ新手を一組ずつ出して本人の脇へ寄せる
      const A = SH.flip ? null : F._dr?.A;   // K661：i10 では織田の待つ備は depthReserve の敵の側（本人から見て）
      if (fr30 < 12 && A?.length) { const g = A.shift(); g.stay = false; g.fire = true; g.aggro = 14; g.seekRange = 40; g.order = 'attack'; g.dest = null; g.path = null; }
      for (let _i2956 = 0, _a2956 = rt.army.groups; _i2956 < _a2956.length; _i2956++) { const g = _a2956[_i2956];
        if (g.team !== me.team || g.isPlayerSquad || g.routed || g.stay || g.order !== 'attack' || !g.count || /本陣/.test(g.name || '')) continue;
        const c = g.center();
        const d = Math.hypot(c.x - P.x, c.z - P.z); if (d <= 28) continue;
        g.anchor = { x: P.x + (c.x - P.x) / d * 12, z: P.z + (c.z - P.z) / d * 12 }; g.dest = null; g.path = null; g.onArrive = null;
        if (foe) g.focus = foe;
      }
    }
    quietOtherFlags(rt, F.victory ? F.returnGroup : rt.phase === 'assault' && F.entered ? null : rt.hostGroup);
    const combatTask = rt.phase === 'assault' && !!F.entered && !F.victory && !rt.over && !F.ending &&
      !retreatRequired(rt) && !rt.dodgeGuide && !(rt.hud.retreatGuide?.active && rt.hud.retreatGuide.valid);
    if (F.combatTaskShown !== combatTask) {
      F.combatTaskShown = combatTask;
      rt.hud.root.toggleAttribute('data-oke-combat-task', combatTask);
    }
    if (F.uma) F.uma.update(dt);
    F.foeSigns?.tick();
    if (rt.over || F.ending || !rt.player.u.alive) return;
    // 描く時の囲み案内に頼らず、赤い▼の相手への道を味方が歩いて空ける。
    rt.army.guideWayEnemy = SH.flip ? null : this.missionSignTarget(rt);
    rt.army.guideWayAt = rt.army.time;
    this.horoDetail(rt);
    this.wetStandards(rt);
    // 11/18 夜50-46：act bot「自分のすぐそばの敵が6秒以上なにもしない（今川義元の本陣の足軽・守り）」。守る隊（円陣・槍衾）の兵は持ち場を保つが、
    //   本人が三歩の内へ踏み込んだら、その一人は本人へ打ちかかる（持ち場・隊形・数は変えない。義元本人と射手は除く）。
    if (rt.t >= (F.guardWakeAt || 0) && rt.phase === 'assault') {
      F.guardWakeAt = rt.t + 0.5;
      const P = rt.player.u, y0 = F.hatamoto?.units[0];
      for (let _i2984 = 0, _a2984 = rt.army.groups; _i2984 < _a2984.length; _i2984++) { const g = _a2984[_i2984];
        if (g.team === P.team || !g.guard || g.routed || !g.count) continue;
        for (let _i2986 = 0, _a2986 = g.units; _i2986 < _a2986.length; _i2986++) { const u = _a2986[_i2986];
          if (u === y0 || !readyUnit(u) || u.target || (!u.sidearm && (u.type === 'gun' || u.type === 'bow'))) continue;
          if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 3.6 && Math.abs(u.pos.y - P.pos.y) < 3 && !rt.army.wallBetween(u.pos, u.team, P.pos)) { u.target = P; u.aiT = 0; }
        }
      }
    }
    // 集合の輪へ入ったら到着。隊長の負傷や戦闘状態を隠れた追加条件にしない。
    if (SH.flip) shGhostTick(rt, dt, okeGhostPin(rt), 5);   // K661 i10：元の本人の代わりが任務の行き先を歩き、元と同じ順で段を進める
    O15.tick(rt, dt);
    if (!SH.flip) OTUT.tick(rt, dt);   // 源八の手ほどき（元の織田の本人だけ）
    if (rt.phase === 'brief' && !F.briefed && this.squadFlagReached(rt)) this.brief(rt);
    KIT.backTick(rt);
    if (!SH.flip) this.guideBack(rt);
    this.moveFar(rt, dt);
    if (rt.phase === 'march') this.march(rt, dt);
    else if (rt.phase === 'wait') this.wait(rt);
    else if (rt.phase === 'assault') this.assault(rt, dt);
    this.clearOldSpeech(rt);
    if (!SH.flip) this.scoutGuide(rt);
  },
  // 今の下知に反する古い声と、行き先のない横移動の声は出さない。
  speechAllowed(rt, _speaker, text) {
    const F = rt.flags, beforeAttack = rt.phase === 'brief' || rt.phase === 'march' || rt.phase === 'wait';
    if (/左、寄せよ！.*右は抑え/.test(text)) return false;
    // 公記の桶狭間の信長は「追え」と攻めさせた。共通の大将の声「深追いするな」「追うな」「列を保て」は出さない（11/5 共通の係）
    if (/信長$/.test(_speaker || '') && /深追いするな|追うな|逃げたぞ。列を保て/.test(text)) return false;
    if (rt.phase !== 'brief' && /合流したな。ここで待て|歩き出すまでここで待て|あと３秒で出発|そばに着けば合流|隊長の名札へ近づけ|「たいちょう」の人のそばまで歩こう/.test(text)) return false;
    if (F.briefed && /そばに着けば合流|隊長の名札へ近づけ|「たいちょう」の人のそばまで歩こう/.test(text)) return false;
    if ((rt.phase === 'wait' || F.scoutFighting) && /林の(?:かげ|陰)を進|出発じゃ|固まって進め|旗に続け/.test(text)) return false;
    if (!beforeAttack && /雨やみを待|合図を待つぞ/.test(text)) return false;
    // 待機中に、別の部隊の追撃の声で前へ誘わない。
    if (beforeAttack && /休ませるな|組み直す前に突け|今のうちに寄せよ|備えが戻る前に押せ/.test(text)) return false;
    return true;
  },
  // 雨の行軍の声は記録に残すが、攻め始めてから「晴れるのを待て」と読まない。
  clearOldSpeech(rt) {
    const F = rt.flags, hud = rt.hud;
    if (rt.t < (F.speechCheckAt || 0)) return;
    F.speechCheckAt = rt.t + 0.5;
    const beforeAttack = rt.phase === 'brief' || rt.phase === 'march' || rt.phase === 'wait';
    const fighting = beforeAttack && !!rt.army.nearestEnemy(rt.player.u, 16, readyUnit);
    const stale = (line) => {
      const text = line.text;
      if (!this.speechAllowed(rt, line.speaker, text)) return true;
      // 寄せの予告は接敵したら終わり。隠れていた字幕も、本陣まで持ち越さない。
      if (/道の見張りが来るぞ/.test(text) &&
          (!beforeAttack || F.scoutEngaged || rt.t - F.marchBegan > 14)) return true;
      // 討取り前の声を帰陣中まで持ち越さない。履歴と新しい帰陣の声は残す。
      if (F.victory && /この囲みを抜くぞ|義元へは、この新介がかかる|毛利新介が義元へ斬りかかる/.test(text)) return true;
      if (rt.phase !== 'brief' && /まずは組頭の旗へ|ここで尾張を守るぞ|まずは目印の隊長へ/.test(text)) return true;
      // 開戦前の励ましは記録に残す。斬り合いや急襲が始まったら今の下知を先に読む。
      if ((!beforeAttack || fighting) && /殿のお言葉じゃ|敵は夜通し歩いて|こちらは新手ぞ/.test(text)) return true;
      if (!beforeAttack && /林の陰を進め|谷の出口で|空が晴れ|合図を待|攻めるのは殿の合図|石や氷を投げ/.test(text)) return true;
      return fighting && /まずは組頭の旗へ|林の(?:かげ|陰)を進|谷の出口で|合図を待|空が晴れ|身を低く|雨が上がるのを待|雨が上がってから/.test(text);
    };
    for (let i = hud.subQ.length - 1; i >= 0; i--) if (stale(hud.subQ[i])) hud.subQ.splice(i, 1);
    if (hud.shownLine && stale(hud.shownLine)) {
      hud.nextSub(); hud.shownLine = null; hud.subT = 0;
    }
  },
  // 携帯でも今の行動と合流を任務の一行で伝える。操作の教えは足さない。
  // 下知や達成条件は替えず、半秒ごとに今いる相手だけを見る。
  scoutGuide(rt) {
    const F = rt.flags;
    if ((rt.phase !== 'brief' && rt.phase !== 'march' && rt.phase !== 'wait') || rt.t < (F.scoutGuideAt || 0)) return;
    F.scoutGuideAt = rt.t + 0.5;
    // 遠い見張りだけでは、進む下知を戦う下知へ替えない。
    const previous = F.scoutEnemy, p = rt.player.u.pos;
    // 探し直す時も、幕や地形の向こう・別の高さの兵で集合ピンを消さない。
    const reachable = F.scoutFilter || (F.scoutFilter = (u) => readyUnit(u) &&
      !u.civ && !u.isStruct && !u.playerOpeningBlocked &&
      Math.abs(u.pos.y - rt.player.u.pos.y) < 1.5 &&
      !rt.army.wallBetween(rt.player.u.pos, -1, u.pos) && !rt.army.terrainBlocks(rt.player.u.pos, u.pos));
    // 同じ相手が近くで戦える間は保ち、密集の中で矢印を飛び移らせない。
    const keep = reachable(previous) && Math.hypot(previous.pos.x - p.x, previous.pos.z - p.z) < 10;
    F.scoutEnemy = keep ? previous : rt.army.nearestEnemy(rt.player.u, F.scoutFighting ? 10 : 8, reachable);
    let fighting = !!F.scoutEnemy;
    // 雨で遠目の探索が止まっても、方角の札が出る至近の敵には構えを案内する。
    if (!fighting) for (let _i3064 = 0, _a3064 = rt.army.units; _i3064 < _a3064.length; _i3064++) { const u = _a3064[_i3064];
      if (u.team === rt.player.u.team) continue;
      if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < this.nearThreatRange && reachable(u)) {
        F.scoutEnemy = u; fighting = true; break;
      }
    }
    F.scoutFighting = fighting;
    const id = rt.phase === 'brief' ? 'talk' : rt.phase === 'march' ? 'col' : 'wait';
    // ピンと同じ場所・半径で合流を伝える。包囲の状態だけで戻る指示を出し続けない。
    const at = this.squadFlagPosition(rt);
    const distance = at ? Math.hypot(at.x - rt.player.u.pos.x, at.z - rt.player.u.pos.z) : Infinity;
    // 11/18 クラウド kaito2 質：輪の縁で着いた・離れたが行き来し、右上の札が「組の旗のそばへ戻れ」と「①組に合流し、谷の出口へ」の間を
    //   三十六〜九十秒に数秒おきに十回替わった（act）。一度着いたら、輪より四歩外へ出るまで着いたままとみなす
    const reached = F.scoutAtFlag && Number.isFinite(distance) ? distance <= JOIN_RADIUS + 4 : this.squadFlagReached(rt);
    F.scoutAtFlag = reached;
    F.scoutDistance = distance;
    F.scoutRadius = rt.phase === 'brief' ? JOIN_RADIUS : 8;
    const text = this.squadOrder(rt, fighting);
    const objective = rt.objectives.find((o) => o.id === id && !o.state);
    // 11/18 夜50-46：act bot の任務の流れで、行軍の間に「進め」「戻れ」が1〜20秒ごとに替わった（8・28・43・44・50・52・75秒…）。
    //   画面の決まり（同じ所の文は8秒に一度まで・一つの目標の間は言い替えない）に合わせ、替えた後30秒は替えない（K637 #5・11/24 kaito「札が30秒より短く替わらない様に」・前は8秒で8・25・37・45・54・57・65秒と替わった）。
    if (objective && objective.text !== text && !(rt.t - (objective.t ?? -99) < 30)) rt.obj(id, text, 'main', true);
    rt.objProgress(id, '');
  },
  // 今川の隊旗は豪雨で濡れて垂れる。白く平らな板に見えないよう、布の形と色を一度だけ濡れた物へ替える（形と材質は元ごとに一つを使い回す）。
  wetStandards(rt) {
    const F = rt.flags;
    if (rt.t < (F.wetStdAt || 0)) return;
    F.wetStdAt = rt.t + 1;
    const S = F.wetStd || (F.wetStd = new Map()), team = SH.oda;   // K661：濡れるのは今川の隊旗（i10 でも同じ）
    for (let _i3094 = 0, _a3094 = rt.army.groups; _i3094 < _a3094.length; _i3094++) { const g = _a3094[_i3094];
      if (g.team === team) continue;
      for (let _i3096 = 0, _a3096 = g.stds || []; _i3096 < _a3096.length; _i3096++) { const s = _a3096[_i3096];
        const d = s.userData.std;
        if (!d || d.wet) continue;
        d.wet = true;
        const og = d.clothGeo;
        let geo = S.get(og);
        if (!geo) {
          geo = og.clone(); geo.computeBoundingBox();
          const b = geo.boundingBox, w = b.max.x - b.min.x || 1, h = b.max.y - b.min.y || 1, P = geo.attributes.position;
          for (let i = 0; i < P.count; i++) {
            const u = (P.getX(i) - b.min.x) / w, v = (b.max.y - P.getY(i)) / h;
            // 濡れた布は竿へ寄って下ほど細り、縦の襞が深くなって裾が重く垂れる。
            P.setX(i, P.getX(i) * (1 - .34 * v * v));
            P.setZ(i, P.getZ(i) + (Math.sin(u * Math.PI * 5.2 + v * 2.2) * .17 + Math.sin(u * Math.PI * 2.1 + 1.3) * .07 + Math.sin(v * Math.PI * 2.4) * .05) * (.35 + u));
            P.setY(i, P.getY(i) - v * v * .04);
          }
          geo.computeVertexNormals(); geo.computeBoundingSphere();
          S.set(og, geo);
        }
        const om = d.cloth.material, mk = 'm' + om.uuid;
        let mat = S.get(mk);
        if (!mat) {
          mat = om.clone();
          // 12/19 クラウドさ：clone は元の継ぎ足しと鍵を写さず、濡れた幟が素の描き方を戦の中で組んでいた。引き継ぐ（?k1219sm=0 で前）
          if (!/[?&]k1219sm=0(&|$)/.test(location.search)) { if (om.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) mat.onBeforeCompile = om.onBeforeCompile; if (om.customProgramCacheKey !== THREE.Material.prototype.customProgramCacheKey) mat.customProgramCacheKey = om.customProgramCacheKey; if (om.defines) mat.defines = Object.assign({}, om.defines, mat.defines); }
          if (mat.color) mat.color.multiply(new THREE.Color(0x9a958a));
          if ('roughness' in mat) mat.roughness = .55;
          S.set(mk, mat);
        }
        if (d.cloth.geometry === og) d.cloth.geometry = geo;
        d.clothGeo = geo; d.cloth.material = mat;
      }
    }
  },
  // 遅れて届く骨の入った人にも、一秒に一度、新しい形だけ布の仕立てを足す。
  horoDetail(rt) {
    const F = rt.flags;
    if (!F.horoShapes || rt.t < (F.horoAt || 0)) return;
    F.horoAt = rt.t + 1;
    const dress = (m) => {
      const original = m.geometry, UV = original?.attributes.uv, N = original?.attributes.normal;
      if (!UV || !N || m.material?.map !== UNIT_MAT.map) return;
      if (F.horoShapes.has(original)) { m.geometry = F.horoShapes.get(original); return; }
      let hasCloth = false;
      for (let i = 0; i < UV.count; i++) if (UV.getX(i) > 0.75 && UV.getX(i) < 0.875 && UV.getY(i) > 0 && UV.getY(i) < 0.25) { hasCloth = true; break; }
      if (!hasCloth) { F.horoShapes.set(original, original); return; }
      const copy = original.clone(), P = copy.attributes.position;
      for (let i = 0; i < UV.count; i++) {
        const u = (UV.getX(i) - 0.75) * 8, t = UV.getY(i) * 4;
        if (u <= 0 || u >= 1 || t < 0 || t > 1) continue;
        const seam = Math.pow(Math.abs(Math.cos(u * Math.PI * 12)), 8);
        const fold = -0.012 * seam + (t > 0.9 ? 0.018 : 0);
        P.setXYZ(i, P.getX(i) + N.getX(i) * fold, P.getY(i) + N.getY(i) * fold - Math.pow(t, 8) * 0.025, P.getZ(i) + N.getZ(i) * fold);
      }
      copy.computeVertexNormals(); copy.computeBoundingSphere();
      F.horoShapes.set(original, copy); F.horoShapes.set(copy, copy); m.geometry = copy;
    };
    for (const u of rt.army.units) if (u.look?.horo && !u.gone) {
      u.mesh?.traverse(dress); u.human?.root?.traverse(dress);
    }
  },
  // 半秒に一度だけ距離を見る。戦う兵や、毎コマの入れ物は増やさない。
  guideBack(rt) {
    const F = rt.flags;
    if (F.victory && F.guideWarn) { F.guideWarn = ''; rt.objRemove('oke-back'); rt.unmark('oke-back'); }
    if (rt.G.lord || F.victory || rt.t < (F.guideAt || 0)) return;
    F.guideAt = rt.t + 0.5;
    const host = readyGroup(rt.hostGroup) ? rt.hostGroup : F.attackers.find(readyGroup);
    if (!host) return;
    const target = F.guidePos || (F.guidePos = { x: 0, z: 0 });
    let x = 0, z = 0, n = 0;
    for (const u of host.units) if (readyUnit(u)) { x += u.pos.x; z += u.pos.z; n++; }
    target.x = x / n; target.z = z / n;
    const u = rt.player.u, d = Math.hypot(target.x - u.pos.x, target.z - u.pos.z);
    const hurt = u.hp < u.maxHp * 0.65 && !!rt.army.nearestEnemy(u, 12);
    const warn = d > (F.guideWarn ? 18 : 24) || hurt;
    if (warn) {
      const text = hurt ? '深手じゃ。組の旗まで下がれ！' : '組の旗へ戻れ。共に進むぞ';
      if (F.guideWarn !== text) {
        rt.obj('oke-back', text, 'side');
        if (!F.guideWarn) rt.marker('oke-back', () => F.guidePos, '組の旗');
        F.guideWarn = text;
        rt.bark(text, hurt);
      }
    } else if (F.guideWarn) {
      F.guideWarn = ''; rt.objRemove('oke-back'); rt.unmark('oke-back');
    }
  },
  march(rt, dt = 0) {
    const F = rt.flags, host = rt.hostGroup;
    const c = readyGroup(host) ? host.center() : null, p = shPos(rt);
    // 途中の印では雨待ちにしない。最後の集合地点へ着いた時だけ段を進める。
    const pins = F.marchPins;
    while (pins && F.marchPinIndex < pins.length - 1) {
      const pin = pins[F.marchPinIndex];
      if (Math.hypot(pin.x - p.x, pin.z - p.z) > JOIN_RADIUS ||
          Math.abs(p.y - rt.world.heightAt(pin.x, pin.z)) >= 3 ||
          rt.army.wallBetween(p, -1, pin) || rt.army.terrainBlocks(p, pin)) break;
      F.marchPinIndex++;
    }
    const distance = c ? Math.hypot(c.x - p.x, c.z - p.z) : Infinity;
    // 追う旗が逃げ続けないよう、離れたら組の歩みだけを待つ。戦闘は止めない。
    if (host && !host.arrived && host.order === 'path') {
      if (F.marchSpeed === undefined) F.marchSpeed = host.speed;
      // 集合点までの距離で止めると、出発直後から組が永久に動けなくなる。
      // 組が本人より先行した時だけ待ち、本人が先に着いた時は追いつく。
      const goal = F.marchGoal;
      const ahead = c && Math.hypot(c.x - goal.x, c.z - goal.z) < Math.hypot(p.x - goal.x, p.z - goal.z);
      F.marchPaused = ahead && distance > (F.marchPaused ? 5 : 8);
      host.speed = F.marchPaused ? 0 : F.marchSpeed;
    } else if (host && F.marchSpeed !== undefined) host.speed = F.marchSpeed;
    this.scout(rt);
    // 公記「山際まで御人数寄せられ候処、俄に急雨石氷を投げ打つ様に」。組が谷の半ばを過ぎた所で降り出す。
    if (!F.rain && host && (host.arrived || host.pathIdx >= Math.floor((host.path?.length || 0) * 0.4) || rt.t - F.marchBegan >= 20)) {
      F.rain = true; rt.world.setRainTarget(1); sfx('thunder', 0.8);
      // 公記「俄に急雨石氷を投げ打つ様に」：雹まじりの雨。共通の雹の粒（白い粒が跳ねる）をこの時から二十秒ほど降らせる。
      rt.world.hailT = 22;
    }
    if (!F.marchFollowNotice && rt.t >= 15 && distance > 8) {
      F.marchFollowNotice = true;
      localSay(rt, host, '組頭', '遅れるな。旗について来い！', 3);
    }
    // 11/18 クラウド kaito2（cloud-44 の中学生 bot 189秒の負け）：谷を下る段で本人の組が物見に崩されると、ほかの組が生きていても即負けにした。
    //   ほかの縦隊の組が戦えるなら、それを本人の組として引き継ぐ（旗とピンもその組へ）
    if (!readyGroup(host)) { const alt = (F.cols || []).find((g) => g !== host && readyGroup(g)); if (alt) { rt.hostGroup = alt; return; } }
    if (rt.pt >= 120 && rt.canFailMission() && !readyGroup(host)) {
      F.ending = true; rt.tracker.main = false; rt.objFail('col'); rt.unmark('genpachi');
      rt.obj('retreat', '組が崩れた。中島砦の方へ退け', 'main');
      for (const g of F.cols) if (g.count && !g.routed) {
        g.order = 'path'; g.path = P1.slice().reverse().map(fieldPathPoint); g.pathIdx = 0;
        g.formation = 'column'; g.onArrive = (q) => { q.order = 'hold'; };
      }
      rt.banner('組を失い、本陣へかかれず'); rt.finish({ failureReason: '組が崩れ、谷の出口へ進めなかった。' }, 7); return;
    }
    // 組と共に進む間は、混雑や物見との戦いに時間がかかっても敗北にしない。
    // 谷の出口へ着いた時は、組との距離より固定の集合先への到着を優先する。
    // 11/8 critic60 桶狭間①：組が谷の出口に着き、本人もその近く（30m）にいるのに、旗の輪へ入りきらず①のまま 255 秒進まない回があった。
    //   組が着いて九十秒過ぎたら、近くにいれば着いたと見なす（時が経てば物語が進む）
    const goalP = F.marchPinPos || F.marchGoal, me = shPos(rt);
    if (host?.arrived && F.hostArrivedAt == null) F.hostArrivedAt = rt.t;
    // 組が到着済みなら、兵に押されて五歩の輪へ入れなくても十二歩以内で合流とする。
    // 谷の途中では広げず、旗について出口まで来た本人を九十秒待たせない。
    const goalDistance = goalP ? Math.hypot(me.x - goalP.x, me.z - goalP.z) : Infinity;
    // 混雑を救う広い合流範囲も、斜面や遮蔽物の向こう側からは果たさない。
    const canReachGoal = goalDistance <= JOIN_RADIUS || host?.arrived && goalDistance <= 12 ||
      F.hostArrivedAt != null && rt.t - F.hostArrivedAt >= 90 && goalDistance < 30;
    const nearGoal = canReachGoal && goalP && Math.abs(me.y - rt.world.heightAt(goalP.x, goalP.z)) < 3 &&
      !rt.army.wallBetween(me, -1, goalP) && !rt.army.terrainBlocks(me, goalP);
    const atGoal = nearGoal && (this.squadFlagReached(rt) || (host?.arrived && goalDistance <= 12) ||
      (F.hostArrivedAt != null && rt.t - F.hostArrivedAt >= 90 && goalDistance < 30))
      || K1211 && this.k1211Engaged(rt, me);
    // 本人が遅れても時間だけで敗北にしない。旗の案内を残し、出口への合流を待つ。
    if (host?.arrived && rt.t >= (F.marchNoticeAt || 0)) {
      F.marchNoticeAt = rt.t + 1;
      const late = F.cols.find((g) => g.count && !g.routed && !g.arrived && g.units.some((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget));
      rt.objProgress('col', '');
    }
    // 本人がピンへ合流したら雨待ちへ進む。別働の隊の到着では足止めしない。
    if (atGoal) this.enterWait(rt);
  },
  // 雨待ちへ入る（行軍の段の着きと、落ちた後の続き〔resumeSteps〕の両方から）
  enterWait(rt) {
    const F = rt.flags, host = rt.hostGroup;
    {
      if (host && F.marchSpeed !== undefined) host.speed = F.marchSpeed;
      rt.setPhase('wait'); rt.objRemove('col');
      rt.obj('wait', K1211 ? '雨に紛れ、松井の備えへ寄せよ' : '谷の出口で、かかれの下知を待て', 'main');
      // 下知を待つ場所だけを固定して示す。隊や兵の動きには触れない。
      F.waitPos = F.marchPinPos || F.marchGoal;
      F.waitBegan = rt.t;
      // 印の仕組みが組の旗に合わせて動かす入れ物とは別に、雨を待った地面の一点を写して残す（⑥の引き揚げ先）。
      F.waitSpot = { x: F.waitPos.x, y: F.waitPos.y, z: F.waitPos.z };
      F.waitReadyAt = rt.t + RAIN_WAIT;
      rt.marker('wait', F.waitPos, '組の旗', { guideArea: 'wait', guideFlag: true, group: host, guideRadius: JOIN_RADIUS, guidePriority: 200,
        waitUntil: () => rt.phase === 'wait' ? F.waitReadyAt : null, waitDuration: RAIN_WAIT });
      localSay(rt, rt.hostGroup, '組頭', '伏せよ。雨音に紛れて出るぞ', 3);
    }
  },
  // 行軍が短く終わっても、見張りの寄せを取りこぼさない。
  scout(rt) {
    const F = rt.flags, host = rt.hostGroup;
    // 11/6 critic60：谷を下る途中で二組が駆け下り大乱戦になっていた（まだ雨待ちの前・敵の前にも出ていない）。
    //   物見の六人だけが、谷の出口で雨を待つ組へ寄せる（②の「物見が来れば迎え討つ」）。二の組は坂の持ち場に残す。
    if (!F.scoutStarted && rt.phase === 'wait' && rt.t - (F.waitBegan ?? rt.t) >= 3) {
      F.scoutStarted = true;
      const scout = F.road[0];
      if (readyGroup(scout)) {
        scout.order = 'attack'; scout.aggro = 24; scout.seekRange = 24;
        // 一人討たれただけで六人が逃げ、斬り合いにならなかった。半ばを失うまでは踏みとどまる。
        scout.noRout = true;
        // 見張りは列の端にいる自分へ斬りかかる。最初の斬り合いを一分以内に確かに起こす（主君で遊ぶ時は組の先頭へ）。
        scout.focus = (!SH.flip && !rt.G.lord && rt.player.u.alive ? rt.player.u : host?.units.find(readyUnit)) || null;
      }
      localSay(rt, host, '組頭', '今川の物見じゃ！　槍を揃えて迎え討て！', 4);
    }
    // 接敵後まで六人が本人だけを追うと、味方を素通りする細い追跡列になる。
    // 最初の寄せは保ち、組へ届いたら各兵が近い相手と槍を交える。
    if (F.scoutStarted && !F.scoutEngaged) {
      const scout = F.road[0];
      for (const u of scout.units) {
        if (!readyUnit(u)) continue;
        let contact = !SH.flip && readyUnit(rt.player.u) && Math.abs(u.pos.y - rt.player.u.pos.y) < 3 &&
          Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) < 7 &&
          !rt.army.wallBetween(u.pos, -1, rt.player.u.pos);
        if (!contact && host) for (const mate of host.units) {
          if (readyUnit(mate) && Math.abs(u.pos.y - mate.pos.y) < 3 &&
              Math.hypot(u.pos.x - mate.pos.x, u.pos.z - mate.pos.z) < 7 &&
              !rt.army.wallBetween(u.pos, -1, mate.pos)) { contact = true; break; }
        }
        if (contact) { scout.focus = null; F.scoutEngaged = true; break; }
      }
    }
    if (F.scoutStarted && rt.t >= 28 && F.road[0].noRout && F.road[0].units.filter(readyUnit).length <= 3) F.road[0].noRout = false;
  },
  wait(rt) {
    const F = rt.flags;
    this.scout(rt);
    // 信長公記：中島での言葉 → 石氷を投げ打つような雨が今川の顔へ → 空が晴れ、鑓を取って「かかれ」。
    // 殿の声は遠いので、組頭が伝える。雨脚とピンの円を同じ待ち時間で進める。
    if (!F.waitSpeech) {
      F.waitSpeech = true;
      // 谷を早く抜けても、行軍中の遠景の台詞待ちで晴れた空を残さない。
      rt.world.setTime('storm');
      sfx('thunder', 0.9);
      if (!rt.G.lord) {
        rt.after(1.2, () => { if (rt.phase === 'wait' && !rt.flags.kubimodo?.s3) localSay(rt, rt.hostGroup, '組頭', '敵は砦攻めで疲れておるぞ', 5); });
        rt.after(6.5, () => { if (rt.phase === 'wait') localSay(rt, rt.hostGroup, '組頭', '敵が多くとも恐れるな。運は天にある！', 4); });
      }
      rt.after(4, () => { if (rt.phase === 'wait') { sfx('thunder', 1); localSay(rt, rt.hostGroup, '組頭', '雹まじりの雨じゃ。敵の顔へ吹きつけておる', 4); } });
    }
    rt.objProgress('wait', '');
    // 待ち始めから雨脚を弱め、満ちるピンと雨上がりを同じ進みにする。
    // 11/6：待つ間の六割は石氷の豪雨のまま。残りで急に弱まり、晴れ間で「かかれ」。
    const waitK = this.missionWaitProgress(rt);
    // kaito 11/9 夜（docs/okehazama_spec_1109.md）：「かかれ」は豪雨の中。雨は麓の陣を破ってから弱める（okehazama/sugoi.js）。
    const rainLeft = waitK < 0.6 ? 1 : 1 - (waitK - 0.6) / 0.4 * 0.15;
    if (!F.clear) {
      rt.world.setRainTarget(rainLeft);
      // 行軍中の二十二秒だけで雹が尽きないよう、雨待ちの豪雨にも石氷を保つ。
      // 鉄砲衆と戦う間（待ち時刻が未定）も降らせ、晴れ始めたら三秒で収める。
      if (waitK == null || waitK < 0.6) rt.world.hailT = 3;
    }
    // 円が満ちた時に雨を止め、同じ時刻に仲間が攻め始める。
    if (rt.t >= F.waitReadyAt && !F.clear) {
      F.clear = true; rt.world.setRainTarget(0.85);
      rt.world.addPuddles(30);
      for (const g of F.enemies) g.guardSight = 32;
      rt.banner('かかれ', '豪雨に紛れて松井勢を破り、桶狭間山の本陣へ攻め上がれ');
      // 視点を奪わず、目の前の仲間が一斉に動き出す様子を合図にする。
    }
    if (rt.t >= F.waitReadyAt && !F.kakare && K_SHIZU) {
      // 雷と石氷で一番うるさくした直後、雨の音も戦の音も消える。その静けさに殿の一声、法螺、喊声の順。
      // 雨の絵は止めない（kaito 11/9「かかれは豪雨の中」）。音だけを落として、声を前に出す。
      F.kakare = true;
      rt.world.setRainTarget(1); rt.world.hailT = 3; sfx('thunder', 1);
      rt.after(0.35, () => { try { stillMoment(2.0, 0.02); } catch (e) { /* 音の無い時も続ける */ } });
      rt.after(1.45, () => {
        if (rt.over || F.ending || rt.phase !== 'wait') return;
        rt.say(rt.G.lord ? '自分' : '織田信長', K1211 ? 'すわ、かかれ！　目指すは義元が首ひとつ！' : 'すわ、かかれ、かかれ！', 3);   // 静けさの中なので、少し離れていても殿の声は届く
      });
      rt.after(2.9, () => {
        if (rt.over || F.ending || rt.phase !== 'wait') return;
        this.startAssault(rt);   // 法螺（sig_kakari）はここで鳴る
        rt.after(0.7, () => { if (!rt.over) sfx('toki', 1); });
        if (!rt.G.lord) rt.after(1.1, () => localSay(rt, rt.hostGroup, '組頭', '槍を揃えよ！　松井の先手を破れ！', 2.5));
      });
    }
    if (rt.t >= F.waitReadyAt && !F.kakare) {
      F.kakare = true; hush(2);
      localSay(rt, rt.G.lord ? rt.player.u : rt.flags.nob, '織田信長', K1211 ? 'すわ、かかれ！　目指すは義元が首ひとつ！' : 'すわ、かかれ、かかれ！', 3);
      if (!rt.G.lord) rt.after(0.6, () => localSay(rt, rt.hostGroup, '組頭', '槍を揃えよ！　松井の先手を破れ！', 2.5));
      this.startAssault(rt);
    }
  },
  startAssault(rt) {
    const F = rt.flags;
    if (rt.over || F.ending || rt.phase !== 'wait') return;
    rt.setPhase('assault'); rt.objRemove('col'); rt.objRemove('wait'); rt.objRemove('honjin0');
    rt.unmark('wait');
    F.quiet = false;
    // 下知で動き出す時だけ総懸かりを鳴らす。隊の自動合図との重なりを避ける。
    (rt.signalCalls || (rt.signalCalls = Object.create(null)))['0:kakari'] = rt.t;
    (rt.cueAt || (rt.cueAt = {})).kakari = rt.t;
    rt.army.playFar('sig_kakari', rt.G.lord ? rt.player.u.pos : F.nob.center(), 1);
    localSay(rt, rt.hostGroup, '組頭', 'この坂を攻め上がれ！　組から離れるな！', 4);
    // 雨宿りの鉄砲衆は火縄が濡れたまま退く。総懸かりでも射撃停止を解かない。
    for (const g of F.enemies) if (!F.o15?.zeneiGs?.includes(g)) g.fire = true;
    for (let i = 0; i < F.cols.length; i++) {
      const g = F.cols[i];
      if (!g.count || g.routed) continue;
      g.order = 'attack'; g.formation = 'yari';
      // 公記：馬廻・小姓衆に手負い・死人は多かったが、攻めは崩れなかった。怯えは兵一人の士気に任せ、隊は崩さない。
      g.facing = Math.PI + FIELD_TURN; g.noRout = true;
    }
    // 馬廻も道から歩いて寄せる。信長を最前列へ単独で放り込まない。
    F.nob.order = 'attack'; F.nob.formation = 'yari';
    F.nob.noRout = true;
    // 雨上がりでも見張りの寄せる範囲を縮めない。次の守りも歩いて迎え撃つ。
    for (const g of F.road) {
      g.order = 'attack'; g.aggro = 24; g.seekRange = 32;
    }
    for (const C of F.wings || []) { C.go(); C.push('A', 0.25); }
    // 公記：二千に足らぬ勢が皆かかった。谷の奥の本隊も、かかれの下知で谷の出口の手前（組の五十歩ほど後ろ）まで続く。
    // 実兵と重ねないよう、坂へは入れない。
    for (let i = 0; i < F.far.length; i++) {
      const q = F.far[i];
      q.path.push([-34 + (i % 4) * 9, 8 + Math.floor(i / 4) * 12]);
      q.done = false;
    }
    this.pushRoad(rt);
    // 11/17 K358（初めての目の写真：松井の坂の段で中ほどの戦場が兵まばら、手前から見える斬り合いの塊が無い）：
    //   坂道の脇（道の守りの横二十歩）に、雨宿りから立った今川の前の備えの脇の一組（本物・八人）を置き、右の組をそこへ当てる。
    //   道の本筋の守り（F.road）と松井の段の進みは変えない。脇の組は弱め（dmgMult 0.4）で、崩れたら山へ退く
    try {
      const r0 = F.road.find((g) => readyGroup(g));
      if (r0 && !F.sideClash) {
        const c = r0.center(), sv = fieldVector(20, 6);
        const at = { x: c.x + sv.x, z: c.z + sv.z };
        F.sideClash = enemyGroup(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '今川の前の備えの脇', formation: 'yari', spacing: 1.5, width: 4,
          anchor: at, facing: FIELD_TURN, morale: 60, aggro: 16, seekRange: 22, dmgMult: 0.4, fleeDir: fieldVector(0.3, -1) },
          [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }]);
        F.sideClash.order = 'attack';
        F.enemies?.push(F.sideClash);
        const rc = F.cols[1];
        if (rc && rc.count && !rc.routed) { rc.anchor = at; rc.seekRange = Math.max(rc.seekRange || 0, 30); rc.focus = F.sideClash.units[0] || null; }
      }
    } catch (e) { /* 脇の組が置けなくても松井の段は進む */ }
    // 公記：かかる勢いを見て、前の備えは水をまくように崩れ、弓・槍・旗を捨てた。
    // 本陣の前の二備だけ士気を落とす。崩れるかは兵の士気の仕組みに任せる。
    rt.after(5, () => {
      if (rt.flags !== F || rt.over || F.ending || F.victory) return;
      let seen = false, retreating = false;
      for (let i = 0; i < 2; i++) {
        const g = F.enemies[i];
        if (readyGroup(g)) g.morale -= 30;
        // 士気を下げただけでは、組頭のいる備えは退かない。実際の退却と知らせをそろえる。
        if (!g?.units.some((u) => u.alive && !u.gone) || !sightPoint(rt, g.center())) continue;
        seen = true;
        retreating ||= g.routed || g.order === 'retreat';
      }
      if (seen) localSay(rt, rt.hostGroup, '組頭', retreating ?
        '今川の先手が退くぞ！　槍をそろえて押せ！' :
        '今川の先手へ進め！　槍をそろえて押せ！', 4);
    });
  },
  pushRoad(rt) {
    const F = rt.flags;
    // 松井宗信の本隊は四人に減るまで踏みとどまる（史実でも本陣を救けに戻り、義元と共に討死）。
    const mb = F.road[2];
    // 11/6：松井が討たれるまで本隊は崩れない（前は四人に減ると崩れ、松井は馬で去った）。
    if (mb?.noRout && F.matsui && !F.matsui.alive) mb.noRout = false;
    let step = 0;
    while (step < F.road.length && (gone(F.road[step]) ||
      F.road[step].units.every((u) => !u.alive || u.gone || u.fleeing || u.woundOut || u.noTarget))) step++;
    const block = F.road[step];
    if (step !== F.roadStep) {
      // 本人が戦った小隊が実際に崩れ、味方の行き先が進む時だけ手柄にする。
      if (!F.roadDeed && F.road.some((g, i) => i < step && g.okePlayerHelp)) {
        F.roadDeed = true;
        rt.award((t) => t.side.push('道の守りを崩し、味方の前進を助けた'), '道を開いた。組が本陣へ進む');
      }
      F.roadStep = step;
      // 守りも味方との間へ歩いて迎え撃つ。密集した味方の奥まで本人だけを歩かせない。
      // 兵の現在地は動かさず、両軍が寄せる地点だけを一度決める。
      if (block) {
        const from = block.center(), ally = readyGroup(rt.hostGroup) ? rt.hostGroup.center() : shPos(rt);
        block.guard = false;
        block.anchor.x = (from.x + ally.x) * .5;
        block.anchor.z = (from.z + ally.z) * .5;
      }
      rt.unmark('road');
      // 同じ札を出し直さない（札の揺れと、組頭の読み上げの重なりを防ぐ）。
      const text = block ? '坂道で松井宗信の先手を破れ' : '義元の幕の口へ進め';
      if (!F.entered && F.attackText !== text) {
        F.attackText = text; rt.obj('attack', text, 'main');
        const task = rt.objectives.find((o) => o.id === 'attack' && !o.state);
        if (task) { task.cue = '合図：法螺と陣太鼓の早打ちで攻める'; task.cueT = rt.cueAt.kakari; }
      }
      if (block) rt.marker('road', () => this.objectiveEnemies(rt)[0]?.pos || block.center(), '松井宗信の先手', { red: true, group: block });
      else rt.marker('honjin', fieldPoint(18, -100), '義元の幕の口', { guidePriority: 200 });
    }
    // 本人が先行したら守りも歩いて迎える。遠い味方の中心だけを追わせない。
    if (block) {
      const from = block.center(), p = shPos(rt);
      const ally = readyGroup(rt.hostGroup) ? rt.hostGroup.center() : p;
      const distance = Math.hypot(from.x - p.x, from.z - p.z);
      if (distance > 7 && distance < 32 &&
          distance < Math.hypot(from.x - ally.x, from.z - ally.z) &&
          !rt.army.wallBetween(from, -1, p) && !rt.army.terrainBlocks(from, p)) {
        block.anchor.x = (from.x + p.x) * .5;
        block.anchor.z = (from.z + p.z) * .5;
      }
    }
    // 行き先と探す広さは毎秒かけ直す。隊の頭の仕組みが狭い探索へ戻すと、二十歩先の小隊の前で立ち止まった（10/7）。
    for (let i = 0; i < F.attackers.length; i++) {
      const g = F.attackers[i];
      if (gone(g)) continue;
      // 幕の下の坂の弓組の段は、okehazama/saka.js が左右の竹束へ振り分けた行き先を保つ。
      if (!block && F.o15?.ph === 'saka') continue;
      // 道の守りへ順に寄せ、外側の遠い備えを追って止まらない。
      const side = [-8, 8, 0, -4, 4][i];
      const x = block ? localX(block.anchor.x, block.anchor.z) : 18;
      const z = block ? localZ(block.anchor.x, block.anchor.z) + 3 : -100;
      g.anchor.x = fieldX(x + side, z); g.anchor.z = fieldZ(x + side, z);
      g.seekRange = block ? 16 : 24;
    }
  },
  assault(rt, dt) {
    const F = rt.flags, y = F.yoshimoto, p = shPos(rt);
    if (F.ending) return;
    if (F.victory) { this.returnStep(rt); return; }
    if (K147 && !SH.flip && !(rt.t < (F.trailT || 0))) {
      F.trailT = rt.t + 2;
      const tr = F.trail || (F.trail = []);
      tr.push({ x: p.x, z: p.z }); if (tr.length > 300) tr.shift();
    }
    // 局地の変化は一秒に一度。段が替わっても兵は増やさず、生存隊が歩いて動く。
    F.tacticalT = (F.tacticalT || 0) - dt;
    if (F.tacticalT > 0) return;
    F.tacticalT = 1;
    // 攻める織田の備は、手負いが出ても崩れない（公記）。備の士気が尽きて「崩れました」と誤って知らせない。
    for (const S of rt.sonae || []) if (S.team === SH.oda && S.state !== '敗走' && S.b.morale < 40 && F.attackers.includes(S.b.real)) S.addMorale(40 - S.b.morale);
    // 道中で負傷した服部は、既存の回復で列へ戻る。本陣での接触を待ち続けない。
    // 義元と接触した後の手傷は、そのまま退場させる。
    const hat = F.nobKill[0], mor = F.nobKill[1];
    if (hat && !F.hattoriMet && !F.hattoriWounded) {
      guardRecover(rt, hat, 1, { historicalReturn: true });
      if (!hat.woundOut) hat.onWound = F.hattoriWound;
    }
    // 討取りを担う毛利も、道中の手傷で永久に退場させない。
    // 服部と同じ史実上の復帰だけを許し、回復中は戦えず、歩いて寄せ直す。
    guardRecover(rt, mor, 1, { historicalReturn: true });
    // 11/6 critic60：松井の本隊が道を塞ぐ間、松井も馬上で前へ出て戦う。長引けば寄せた織田の兵が討つ
    //   （史実の討死。物語を止めない・二5）。松井が残るうちは幕の前の段へ進まない。
    const m = F.matsui, mb = F.road[2];
    if (m?.alive && F.roadStep >= 2) {
      F.matsuiAt ??= rt.t;
      if (!F.matsuiCharge && (mb.units.filter(readyUnit).length <= 5 || rt.t - F.matsuiAt > 12)) {
        F.matsuiCharge = true; mb.guard = false; mb.order = 'attack'; mb.seekRange = 24; mb.aggro = 24;
        localSay(rt, rt.hostGroup, '組頭', '馬上の松井宗信じゃ！　囲んで突け！', 3);
      }
      const late = rt.t - F.matsuiAt;
      // 長引いた時も、実際に斬り合える所へ寄せた兵だけが討つ。遠くから時刻だけで討死にしない。
      if (late > 35) {
        // kaito_play_1211 四十：松井の備えの残りが「24/25」から減らず④が七分続いた。一分を過ぎたら八歩の内の兵が討つ（?k1211oke=0 で前）
        let near = null, best = (K1211 && late > 60 ? 8 : 3.5) ** 2;
        // K1832：本人の分が済み、松井一人が馬で残ると、馬廻（F.attackers）が八歩に寄るまで三百秒余り続いた（18 本中 2 本）。
        //   一分を過ぎたら本人の組を松井へ向け、寄せている織田の兵の誰でも討てる（半秒ごとに見る）
        let by = F.attackers;
        if (K1832M && !SH.flip && late > 60 && rt._own89?.key === 'matsui' && rt._own89.ok) {
          if (rt.t < (F._mtAt || 0)) by = [];
          else {
            F._mtAt = rt.t + 0.5; by = rt.army.groups.filter((g) => g.team === SH.oda && g.count && !g.routed);
            const H = rt.hostGroup; if (H?.count && !H.routed) { H.order = 'attack'; H.focus = m; H.seekRange = Math.max(H.seekRange || 0, 60); }
          }
        }
        for (const g of by) for (const o of g.units) {
          if (!readyUnit(o) || o.isPlayer || Math.abs(o.pos.y - m.pos.y) >= 3) continue;
          const d = (o.pos.x - m.pos.x) ** 2 + (o.pos.z - m.pos.z) ** 2;
          if (d < best && !rt.army.wallBetween(o.pos, -1, m.pos) && !rt.army.terrainBlocks(o.pos, m.pos)) { best = d; near = o; }
        }
        // 将の踏みとどまり（officerStand）で討死が止まらないよう、この一度だけ外す。
        if (near) { m.invuln = false; m.officerSaved = true; rt.army.kill(m, near); }
      }
    }
    // 坂の一・二の組は公記の「水をまくように崩れ」た前の備え。三十五秒を超えて道を塞げば崩れて退く（松井の本隊の前で旗本まで減らさない）。
    // kaito_play_1211 四十：松井が討たれた後、本隊の二人以下が道に残って④が終わらなかった。松井の討死から十秒で残りは退く
    if (K1211 && F.roadStep === 2 && F.matsui && !F.matsui.alive && mb && mb.units.filter(readyUnit).length <= 3) {
      F.matsuiDeadAt ??= rt.t;
      if (rt.t - F.matsuiDeadAt > 10 && (SH.flip || ownTask(rt, 'matsui', 2, F.road))) { mb.noRout = false; mb.order = "retreat"; mb.morale = 0; }
    }
    if (F.roadStep >= 0 && F.roadStep < 2) {
      if (F.roadStepSeen !== F.roadStep) { F.roadStepSeen = F.roadStep; F.roadStepAt = rt.t; }
      else if (rt.t - F.roadStepAt > 20 && (SH.flip || ownTask(rt, 'matsui', 2, F.road))) { const g = F.road[F.roadStep]; if (readyGroup(g)) { g.order = 'retreat'; g.noRout = false; g.morale = 0; } }
    }
    if (!SH.flip && !F.o15?.nidaT) ownTask(rt, 'matsui', 2, F.road);   // K1489：右上の数と、味方に討ち切らせない印
    if (!F.mainPush && !F.koshiLeft) this.pushRoad(rt);
    let guards = 0;
    for (const u of F.hatamoto.units) if (u.alive && u !== y && !u.gone && !u.noTarget && !u.woundOut && !u.fleeing) guards++;
    // 11/6：松井の先手が残るうちは幕の前へ入らない（③を松井を見ずに済ませない）。
    if (!F.entered && F.roadStep >= F.road.length && O15.canEnter(rt) && (Math.hypot(p.x - y.pos.x, p.z - y.pos.z) < 18 ||
        F.attackers.some((g) => g.units.some((u) => readyUnit(u) && Math.hypot(u.pos.x - y.pos.x, u.pos.z - y.pos.z) < 18)))) {
      F.entered = true; F.enteredAt = rt.t; rt.unmark('honjin');
      // 坂の戦いの間に討たれた旗本は数えず、幕の前に入ってから七人を破る（④を入った途端に済ませない）。
      F.guardStart = guards; F.kakomiK0 = rt.stats?.kills || 0;
      // 井伊の備えは⑥で既に敗れて退いている。退く下知を攻撃へ戻さず、未投入の左右・後ろの備えだけを寄せる。
      for (const i of [3, 4]) {
        const g = F.enemies[i];
        if (!readyGroup(g)) continue;
        g.guard = false; g.order = 'attack'; g.seekRange = 30; g.aggro = 12; g.focus = null;
      }
      localSay(rt, rt.hostGroup, '組頭', '両脇から今川勢じゃ！　組から離れるな！', 3);
      F.attackText = '幕の前で義元の旗本を破れ';
      rt.obj('attack', F.attackText, 'main');
    }
    // K1848：札の進みの数＝囲みが開く決め（下の guardNeed）と同じ討った数
    if (F.entered && !F.guardOpened) { const n = guardNeed(F); F.guardCount = n > 0 ? [Math.max(0, Math.min(n, F.guardStart - guards)), n] : null; }
    // 三人分の囲みが欠けたら、討取りへ向かう任務に進む。全滅は求めない。
    // 11/6 夜：両脇の備えが加わると七人を破るのに九十秒かかった。幕の前の斬り合いは五十五秒で囲みが開く（馬廻が押し破る）。
    const kakomiOk = !F.entered || F.guardOpened || kakomiOwn(rt, F);
    if (F.entered && !F.guardOpened && kakomiOk && (F.guardStart - guards >= guardNeed(F) || rt.t - (F.enteredAt ?? rt.t) > 55) && O15.guardOk(rt)) {   // 近習・新手（okehazama/kinju.js）と組み合ってから
      F.guardOpened = true; F.guardOpenedAt = rt.t;
      // 12/12 物差し①（同じ任務が二度出ない）：囲みが開いた後に「義元の幕の入口へ進め」を出し直すと 576秒と 832秒に同じ札が二度出た。ピンの名（義元の幕の口）とそろえた別の一行に
      F.attackText = '義元の幕の口から攻め入れ';
      rt.objDone('attack'); rt.objRemove('attack'); rt.obj('attack', F.attackText, 'main');
      rt.marker('honjin', fieldPoint(18, -100), '義元の幕の口', { guidePriority: 200 });
      if (F.hatamoto.okePlayerHelp) {
        F.guardDeed = true;
        rt.award((t) => t.side.push('義元の囲みを崩し、馬廻の攻めを助けた'), '囲みに穴を開けた。馬廻が義元へ寄せる');
      }
      localSay(rt, rt.hostGroup, '組頭', '幕の口へ進め！　服部殿と毛利殿を通せ！', 4);
      // 近くの旗本には応戦しながら、馬廻が義元へ歩いて寄る。
      F.nobClosing = true; F.nob.guard = false; F.nob.order = 'attack'; F.nob.focus = y; F.nob.seekRange = 36;
      if (K1211) this.k1211Rush(rt, y);
    }
    // 幕の口へ寄せる任務は、本人が通れる側から届いた時に済ませる。
    // 横の距離だけでは、幕の裏や高い斜面からも到着した扱いになっていた。
    const mouth = F.honjinPin || (F.honjinPin = fieldPoint(18, -100));
    if (F.guardOpened && !F.mouthReached && !F.koshiLeft &&
        Math.hypot(p.x - mouth.x, p.z - mouth.z) <= 10 &&
        Math.abs(p.y - rt.world.heightAt(mouth.x, mouth.z)) < 3 &&
        !rt.army.wallBetween(p, -1, mouth) && !rt.army.terrainBlocks(p, mouth)) {
      F.mouthReached = true;
      F.attackText = '幕の中の旗本を破り、義元へ迫れ';
      rt.objDone('attack'); rt.objRemove('attack'); rt.obj('attack', F.attackText, 'main');
      rt.marker('honjin', unitPos(y), '義元の旗本', { red: true });
    }
    // 道の小隊が崩れれば、馬廻も口へ歩いて寄せる。幕の外で止めない。
    if (!F.mainPush && F.roadStep === F.road.length) {
      F.mainPush = true;
      localSay(rt, rt.G.lord ? rt.player.u : F.nob, '織田信長', 'あの旗本へかかれ！', 3);
      // 公記「信長も下立って若武者共に先を争ひ」：馬廻は馬を下り、徒歩で旗本へかかる。馬はその場に残す。
      // 11/6 critic60：鞍を置いた空馬が乱戦の真ん中に立ち、誰の馬か分からなかった。馬は口取りが谷の出口の脇へ引いて控える。
      let led = 0;
      for (const u of F.nob.units) if (u.mounted && u.horse && readyUnit(u)) {
        const h = u.horse, q = fieldPoint(-34 + led * 2.6, -38 - (led % 2) * 2.2);
        led++;
        rt.army.setMounted(u, false);
        // 見た目だけの空馬にせず、既存の手綱・乗馬の対象へ渡す。元の乗り手との二重所有も解く。
        u.horse = null; u.horseBattle = 'foot';
        const loose = tetherHorse(rt.army, h, q.x, q.z, FIELD_TURN + Math.PI * 0.5, u.team, `${u.name || '馬廻'}の馬`);
        loose.stats.hp = u.horseHp ?? loose.stats.hp;
        loose.stats.max = u.horseMax ?? loose.stats.max;
      }
      if (!rt.G.lord) rt.after(0.8, () => localSay(rt, rt.hostGroup, '組頭', '殿に続け！　義元の囲みを破るぞ！', 3));
      for (const g of F.attackers) if (g.count && !g.routed) {
        g.anchor = fieldPoint(HONJIN.x + g.okeSide, HONJIN.z + g.okeBack); g.seekRange = 28;
      }
    }
    // 旗本を減らされると、輿を捨て、囲みを保って陣の口から退く。実際に歩く。
    if (!F.koshiLeft && F.guardOpened && (guards <= Math.max(3, F.guardStart - guardNeed(F) - 2) || rt.t - (F.guardOpenedAt ?? rt.t) > 30)) {
      F.koshiLeft = true; F.koshiLeftT = rt.t;
      // 義元が幕を出た後は、空の幕の口へ誘導せず、実際に退く旗本へ印を移す。
      F.attackText = '退く義元の旗本を追え';
      rt.obj('attack', F.attackText, 'main');
      rt.marker('honjin', unitPos(y), '義元の旗本', { red: true });
      // 敵将も目の前で生きた声を出す。退却の知らせを同時に重ねない。
      if (readyUnit(y) && Math.hypot(p.x - y.pos.x, p.z - y.pos.z) <= 12 && !rt.army.wallBetween(y.pos, -1, p))
        localSay(rt, y, '今川義元', '囲みを保て！　向き直って押し返せ！', 4);
      else localSay(rt, rt.hostGroup, '組頭', '義元が退くぞ！　旗本の囲みを追え！', 3);
      if (F.koshi) { F.koshi.rotation.z = 0.12; F.koshi.position.y -= 0.4; }
      const H = F.hatamoto;
      H.guard = false; H.order = 'path'; H.formation = 'ring'; H.speed = 1.4;
      // 退く先は本陣の東の窪みまで。遠くへ逃げ切らせず、囲みのまま向き直る斬り合いを残す（10/7）。
      H.path = [[18, -100], [44, -114], [64, -124], [78, -134]].map(fieldPathPoint); H.pathIdx = 0;   // 11/8：向き直る間合いを一つ足す（okehazama/index.js woundOk）
      H.onArrive = (g) => { g.order = 'hold'; };
    }
    if (F.koshiLeft && F.hatamoto.count && !F.hatamoto.routed) {
      const H = F.hatamoto;
      let foe = rt.army.nearestEnemy(y, H.order === 'hold' ? 12 : 8);
      // 11/18 クラウド kaito2 質：退く旗本の輪の縁で、本人のすぐそばの由比正信・山田新右衛門が path のまま六秒なにもしなかった（act 489秒・cloud-05 の見回りも）。
      //   本人が旗本の誰かの五歩内にいれば、それも向き直る相手に数える
      if (!foe && !SH.flip) { const me = rt.player.u; if (me.alive && H.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 5)) foe = me; }
      if (foe && !foe.fleeing && !foe.woundOut && !rt.army.wallBetween(y.pos, SH.ima, foe.pos)) {
        if (H.order !== 'hold') {
          H.anchor.x = y.pos.x; H.anchor.z = y.pos.z;
          // 公記：二、三度、四、五度と向き直りながら退いた。
          F.turnBack = (F.turnBack || 0) + 1;
          if (F.turnBack >= 2 && F.turnBack <= 5 && rt.t >= (F.turnBackAt || 0) && sightPoint(rt, y.pos)) {
            F.turnBackAt = rt.t + 6;
            localSay(rt, rt.hostGroup, '組頭', '旗本がまた向き直ったぞ！　組で押せ！', 3);
          }
        }
        H.order = 'hold'; H.guard = true; H.formation = 'yari'; H.yariRanks = 3;
        H.facing = Math.atan2(foe.pos.x - y.pos.x, foe.pos.z - y.pos.z);
      } else if (H.order === 'hold' && H.path && H.pathIdx < H.path.length) {
        H.guard = false; H.order = 'path'; H.formation = 'ring';
      }
    }
    if (F.entered && sightPoint(rt, y.pos) && Math.hypot(p.x - y.pos.x, p.z - y.pos.z) < 24) {
      let best = 0, angle = 0;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        let clear = Math.PI;
        for (const u of F.hatamoto.units) {
          if (u === y || !u.alive || u.gone || u.fleeing || u.woundOut || u.noTarget) continue;
          const b = Math.atan2(u.pos.x - y.pos.x, u.pos.z - y.pos.z);
          clear = Math.min(clear, Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))));
        }
        if (clear > best) { best = clear; angle = a; }
      }
      const q = F.guardGap || (F.guardGap = { x: 0, z: 0 });
      q.x = y.pos.x + Math.sin(angle) * 5; q.z = y.pos.z + Math.cos(angle) * 5;
      const visible = best > 0.55 && sightPoint(rt, q) && !rt.army.wallBetween(p, -1, q);
      if (visible && !F.guardGapMarked) rt.marker('guardGap', () => F.guardGap, '旗本の囲み', { red: true });
      if (!visible && F.guardGapMarked) rt.unmark('guardGap');
      F.guardGapMarked = visible;
      if (F.koshiLeft && !F.guardTurnSaid) { F.guardTurnSaid = true; localSay(rt, rt.hostGroup, '組頭', '輿を捨てて退くぞ。逃がすな！', 3); }
    } else if (F.guardGapMarked) { rt.unmark('guardGap'); F.guardGapMarked = false; }
    if (!F.entered) rt.objProgress('attack', '');
    if (F.entered) {
      const seenHat = hat && hat.alive && !hat.woundOut && !hat.fleeing && !hat.noTarget && sightPoint(rt, hat.pos);
      const seenMor = mor && mor.alive && !mor.woundOut && !mor.fleeing && !mor.noTarget && sightPoint(rt, mor.pos);
      const showPeople = !F.guardOpened && !okehazama.objectiveEnemies(rt).length &&
        !rt.hud.defendEnemy?.alive && !rt.hud.approachGuideEnemy?.alive && !rt.guideEnemyShown;
      const markHat = !!seenHat && showPeople, markMor = !!seenMor && showPeople;
      if (markHat && !F.hattoriMarked) rt.marker('hattori', unitPos(hat), '服部小平太', { person: true });
      else if (!markHat && F.hattoriMarked) rt.unmark('hattori');
      if (markMor && !F.moriMarked) rt.marker('mori', unitPos(mor), '毛利新介', { person: true });
      else if (!markMor && F.moriMarked) rt.unmark('mori');
      F.hattoriMarked = markHat; F.moriMarked = markMor;
      const left = guardLeft(F, guards);
      const next = !F.guardOpened ? `幕の前の旗本をあと${jpNum(left)}人退けよ` : F.yoshiDown ? '義元は毛利新介に任せ、そばで構えよ' : F.koshiLeft ? '服部・毛利の旗に続き、退き口へ進め' : F.mouthReached ? '毛利の前を開け、味方と押せ' : '義元の幕の口へ寄せ、服部・毛利を通せ';
      if (!(F.guardNoticeAt > rt.t)) {
        F.guardNoticeAt = rt.t + 1;
        // 同じ印の相手と必要な人数を短く伝える。
        if (!F.guardOpened) {
          // 崩す相手と人数を一文に保つ。
          const text = '幕の前で義元の旗本を破れ';
          if (F.attackText !== text) { F.attackText = text; rt.obj('attack', text, 'main'); }
        } else if (F.yoshiDown) {
          const text = mor?.woundOut ? '毛利新介は手当て中。そばで構えよ' : '毛利新介に任せ、そばで構えよ';
          if (F.attackText !== text) { F.attackText = text; rt.obj('attack', text, 'main'); }
        }
        rt.objProgress('attack', `義元を守る旗本${jpNum(guards)}人`);
      }
    }
    // 道に敵が残っていても、退き始めた旗本を追う。窪みで向き直っている間も更新する。
    if (F.mainPush || F.koshiLeft) {
      for (const g of F.attackers) if (g.count && !g.routed) {
        g.anchor.x = y.pos.x + g.okeSide * FIELD_C + g.okeBack * FIELD_S; g.anchor.z = y.pos.z - g.okeSide * FIELD_S + g.okeBack * FIELD_C;
        if (F.koshiLeft) {
          g.guard = false; g.order = 'attack'; g.seekRange = 28;
          if (g !== F.nob) followRetiringGuards(g, F.hatamoto.units, y);
        }
      }
    }
    // 囲みが薄くなったら馬廻の狙いを義元へ。別の敵を追い続けて討取りが止まらないようにする。
    // 深手の後に囲みが残っても、十五秒で馬廻は義元へ寄せる。
    const longDown = F.yoshiDown && rt.t - F.yoshiDownT > 15;
    // 囲みが退き始めて四十秒たっても崩れなければ、馬廻が義元その人へ寄せる（攻めを止まらせない）。
    const longRing = F.koshiLeft && rt.t - F.koshiLeftT > 40;
    if (guards <= 10 || longDown || longRing) F.nobClosing = true;
    if (F.nobClosing && readyGroup(F.nob)) {
      // 行軍の到着や共通の下知で「止まれ」に戻っても、馬廻は討取りへ進む。
      // 囲みを開けた一度だけの指定では、服部・毛利が古い持ち場に残ることがある。
      F.nob.guard = false; F.nob.order = 'attack'; F.nob.focus = y; F.nob.seekRange = 36;
      // 討取りの馬廻は九歩後ろの持ち場へ戻さず、義元の今いる場所へ歩かせる。
      F.nob.anchor.x = y.pos.x; F.nob.anchor.z = y.pos.z;
    }
    if (readyUnit(hat) && Math.hypot(hat.pos.x - y.pos.x, hat.pos.z - y.pos.z) < 3 &&
        Math.abs(hat.pos.y - y.pos.y) < 3 && !rt.army.wallBetween(hat.pos, SH.oda, y.pos) &&
        !rt.army.terrainBlocks(hat.pos, y.pos)) F.hattoriMet = true;
    // 深手、旗本の損失、服部の接触、毛利の到着がそろった時だけ討取りへ。
    if (F.yoshiDown && !F.moriClose && mor && mor.alive && Math.hypot(mor.pos.x - y.pos.x, mor.pos.z - y.pos.z) < 7 && sightPoint(rt, y.pos)) {
      F.moriClose = true;
      if (readyUnit(mor) && Math.hypot(p.x - mor.pos.x, p.z - mor.pos.z) <= 12 && !rt.army.wallBetween(mor.pos, -1, p))
        localSay(rt, mor, '毛利新介', F.hattoriWounded ? '小平太、下がれ！　義元はわしが討つ！' : '毛利新介、参る！　囲みを破るぞ！', 4);
    }
    // 服部が義元に会う前に手傷で退いた時は、毛利だけで討つ（服部の接触を待ち続けない）。
    // 退場・敗走・手当てで戦列を離れた服部も待たない。saigo の寄せ直しと同じ判定にそろえる。
    const hattoriDone = F.hattoriMet || !readyUnit(hat);
    // 主人公が幕の外にいる間に、毛利だけで討取りを済ませない。
    // 視点は動かさず、本人が十二歩まで迫り、幕や丘に遮られない所で見せ場を迎える。
    // 描画で隠した姿やカメラの向きは、戦の決着の条件にしない。
    const morCanFinish = F.yoshiDown && readyUnit(mor) &&
      Math.hypot(p.x - y.pos.x, p.z - y.pos.z) <= 12 &&
      Math.abs(p.y - y.pos.y) < 3 &&
      !rt.army.wallBetween(p, -1, y.pos) && !rt.army.terrainBlocks(p, y.pos) &&
      Math.abs(mor.pos.y - y.pos.y) < 3 && !rt.army.wallBetween(mor.pos, SH.oda, y.pos) &&
      !rt.army.terrainBlocks(mor.pos, y.pos);
    // 時間がたっても離れた所から討たない。寄れない時は saigo の回り込みで実際に間合いを詰める。
    const reachMori = 3;
    if (morCanFinish && F.koshiLeft && rt.t - F.yoshiDownT >= 5 && (guards <= 10 || longDown) && hattoriDone && Math.hypot(mor.pos.x - y.pos.x, mor.pos.z - y.pos.z) < reachMori) {
      y.invuln = false; rt.army.kill(y, mor);
    }
    // 旗本が退いて向き直った後、実際に槍が届く味方だけが義元に深手を負わせる。
    // 時間切れや、幕・丘の反対側にいる兵だけでは傷の場面を起こさない。
    if (F.koshiLeft && !F.yoshiDown && y.alive && rt.t - F.koshiLeftT > 20 && O15.woundOk(rt)) {
      const striker = rt.army.nearestEnemy(y, 3.5, (u) => readyUnit(u) && !u.isPlayer &&
        Math.abs(u.pos.y - y.pos.y) < 3 && !rt.army.wallBetween(u.pos, u.team, y.pos) &&
        !rt.army.terrainBlocks(u.pos, y.pos));
      if (striker) y.onWound?.();
    }
    // 深手と退却がそろって十二秒後も、毛利の刃が届いてから討つ。
    // 遠方・手当て中や幕・地形越しでは首を挙げず、実際に討てる間合いを待つ。
    // 11/6：囲みが退き始める前（③④の間）に深手を負っても、首は旗本が五十に減ってから（史実の順を飛ばさない）。
    if (y.alive && morCanFinish && F.koshiLeft && hattoriDone && rt.t - Math.max(F.yoshiDownT, F.koshiLeftT) >= 12 &&
        Math.hypot(mor.pos.x - y.pos.x, mor.pos.z - y.pos.z) < reachMori) {
      // 将の踏みとどまり（officerStand）で首が挙がらず、深手から一分ほど止まっていた（11/6 夜）。この一度だけ外す。
      y.invuln = false; y.officerSaved = true; rt.army.kill(y, mor);
    }
    // 11/18 クラウド k365-cloud-07（見回り・act bot 1800秒の時間切れ）：深手から十五分近く「新介に任せ、そばで構えよ」のまま止まった（毛利が幕・丘越しで三歩に寄れない）。
    //   深手から百五十秒たち、本人が二十五歩の内にいれば、毛利（いなければ本人の組）が首を挙げる
    if (y.alive && F.yoshiDown && F.koshiLeft && rt.t - F.yoshiDownT > 150 && Math.hypot(p.x - y.pos.x, p.z - y.pos.z) < 25) {
      y.invuln = false; y.officerSaved = true; rt.army.kill(y, readyUnit(mor) ? mor : SH.flip ? null : rt.player.u);
    }
    if (!y.alive) { this.returnHome(rt); return; }
    // 人数と任務の段が進まない時間を測る。敵が移動しただけでは数え直さない。
    const progressStage = (F.entered ? 1 : 0) + (F.guardOpened ? 2 : 0) + (F.mouthReached ? 4 : 0) +
      (F.koshiLeft ? 8 : 0) + (F.yoshiDown ? 16 : 0) + (F.hattoriMet ? 32 : 0);
    if (F.assaultProgressAt === undefined || F.assaultProgressStage !== progressStage ||
        F.assaultProgressRoad !== F.roadStep || guards < F.assaultProgressGuards) {
      F.assaultProgressAt = rt.t; F.assaultProgressStage = progressStage;
      F.assaultProgressRoad = F.roadStep; F.assaultProgressGuards = guards; F.assaultHint = null;
    }
    if (!F.assaultHint && rt.t - F.assaultProgressAt >= 180) {
      F.assaultHint = F.yoshiDown ? '毛利の旗の脇で構え、道を空けよ' :
        F.koshiLeft ? '服部・毛利の旗に続け。旗本の退き口へ！' :
        F.entered ? '義元の旗本へ詰め、囲みを破れ！' : '組の旗に続け。坂道の松井勢を破れ';
      localSay(rt, rt.hostGroup, '組頭', F.assaultHint, 5);
      const block = !F.entered && !F.koshiLeft && F.road[F.roadStep];
      rt.marker('honjin', F.yoshiDown && mor?.alive ? unitPos(mor) : block ? block.anchor : unitPos(y), F.assaultHint, { red: true });
    }
    if (F.assaultHint) rt.objProgress('attack', '');
    if (!F.assaultWarn && rt.pt >= 600) {
      F.assaultWarn = true;
      localSay(rt, rt.hostGroup, '組頭', '組の旗に続き、義元の旗本を押せ！', 4);
    }
    let ready = 0;
    for (const g of F.attackers) if (readyGroup(g)) ready++;
    // 時間だけでは失敗にしない。攻める組の崩壊か、実際に義元へ追いつけなくなった時に退く。
    // 囲みが退き口へ着いても、馬廻が追いつく間（九十秒）は失敗にしない（着いた途端に「攻めを止める」になった。10/7）。
    // やり直しの後、初めてここへ来た時刻から数え直す（札が出ている間・締めの間はここへ来ない）
    if (OKEYARI && CHASE_LOST.delete(rt)) CHASE_OWED.set(rt, rt.t);
    const near = OKEYARI && !SH.flip && Math.hypot(p.x - y.pos.x, p.z - y.pos.z) <= 25;   // ② そばに付いている本人は、追いつけなかったにならない
    if (near) CHASE_OWED.delete(rt);
    const owed = CHASE_OWED.get(rt);
    // K1489：関（k1489_gate.js）で筋書きを止めていた間は九十秒に数えない。義元がもう深手で倒れている時も「追いつけなかった」にしない（bot 578秒）
    const slipped = F.koshiLeft && !near && !(K1489 && F.yoshiDown) && (owed !== undefined ? rt.t - owed > 90 : rt.t - F.koshiLeftT > 90 + (rt._g89?.held || 0) && localX(y.pos.x, y.pos.z) > 80 &&
      (!mor || !mor.alive || Math.hypot(mor.pos.x - y.pos.x, mor.pos.z - y.pos.z) > 15));
    if (rt.canFailMission() && (!ready || slipped)) {
      if (OKEYARI && ready && !SH.flip) CHASE_LOST.add(rt);
      F.ending = true; rt.tracker.main = false; rt.objFail('attack');
      rt.unmark('hattori'); rt.unmark('mori'); rt.unmark('guardGap'); rt.unmark('road'); rt.unmark('honjin');
      rt.banner('義元を討ち取れず', !ready ? '攻める組が崩れた' : '退く義元に追いつけなかった');
      localSay(rt, rt.hostGroup, '組頭', !ready ? '備が崩れた。残った者と下がれ！' : '義元の旗本に追いつけぬ。組を下げよ！', 3);
      const mission = F.attackText || '坂道で松井宗信の先手を破れ';
      const reason = !ready ? '攻める組が崩れた。' : '義元の旗本が退き、追いつけなかった。';
      rt.finish({ failureReason: `「${mission}」を果たせず。${reason}` }, 5);
    }
  },
  returnHome(rt) {
    const F = rt.flags;
    // 実際に義元が討たれた時点で勝ちにする。
    if (F.yoshimoto.alive || F.victory) return;
    rt.unmark('hattori'); rt.unmark('mori'); rt.unmark('guardGap'); rt.unmark('road'); rt.unmark('honjin');
    F.nob.focus = null;
    F.victory = true; rt.objDone('attack'); rt.objRemove('attack');
    // 義元が先に倒れた時も、③④の印を「未」のまま残さない（物語はもう本陣を破った所）。
    F.entered = true; F.guardOpened = true; F.enteredAt ??= rt.t; F.guardOpenedAt ??= rt.t;
    // 討取りの知らせと同じ本陣から、一度だけ大勢の鬨を上げる。
    rt.army.playFar('toki', F.yoshimoto.pos, 1.2);
    const mor = F.nobKill[1];
    if (!SH.flip && sightPoint(rt, F.yoshimoto.pos) && Math.hypot(rt.player.u.pos.x - F.yoshimoto.pos.x, rt.player.u.pos.z - F.yoshimoto.pos.z) <= 12)
      rt.banner('今川義元 討ち取ったり', '');
    // 11/6 kaito 九7「カメラは勝手に回らない」：鬨の声の方へ目を向けさせていた視点の奪いは外した。
    else rt.banner('今川義元 討ち取ったり', ''); // 大きく短く（五3）。誰が首を挙げたかは兵の声で
    // 討死を見た生存兵から知らせが走る。隊の番号や時刻だけでは崩さない。
    const witness = F.enemies.flatMap((g) => g.units).find((u) => u.alive && !u.gone && !u.woundOut &&
      Math.hypot(u.pos.x - F.yoshimoto.pos.x, u.pos.z - F.yoshimoto.pos.z) < 30 &&
      !rt.army.wallBetween(u.pos, -1, F.yoshimoto.pos));
    // 組頭が生きた備えは士気だけでは崩れない。討死の知らせを受けた備えに退く下知も渡す。
    for (const C of F.wings || []) C.rout('B', { from: 0, hideAfter: 40 });
    // 勝った側は崩さない。「義元討たれたり」の声で、攻める組の足は軽くなる。
    for (const g of F.attackers) if (readyGroup(g)) { g.noRout = true; g.morale = Math.max(g.morale, 90); }
    if (!rt.G.lord) rt.after(1.2, () => { if (!rt.over) rt.say('織田の兵', '毛利新介が義元を討ったぞ！', 3); });
    // 討取りの知らせに続き、毛利新介は首を届ける意を告げる。
    rt.after(4.6, () => { if (!rt.over && F.victory) rt.say('毛利新介', '義元の首を殿へ届けるぞ！', 3); });
    if (!witness) {
      // 見た者が残らなくても本陣の崩れは伝わる。少し遅れて備えも奥の控えも退く（十二2：遠くの軍勢も今の形に）。
      rt.after(4, () => {
        for (const g of F.enemies) if (readyGroup(g)) { g.order = 'retreat'; g.noRout = false; g.morale = 0; g.fleeSet = true; g.fleeDir = fieldVector(-0.862, 0.507); }
        for (const m of F.imaDA) m.rout({ hideAfter: Infinity });
      });
    } else {
      // 討死を目の前で見た備えは、使番を待たずにその場で崩れる。遠い備えには知らせが走る。
      const yp = F.yoshimoto.pos;
      for (const g of F.enemies) if (readyGroup(g)) {
        const seen = g.units.some((u) => readyUnit(u) && Math.hypot(u.pos.x - yp.x, u.pos.z - yp.z) < 45 && !rt.army.wallBetween(u.pos, -1, yp));
        // 逃げる先は西の谷の田（深田）。追い討ちの場をそこへ作る。
        const flee = (q) => { q.order = 'retreat'; q.noRout = false; q.morale = 0; q.fleeSet = true; q.fleeDir = fieldVector(-0.862, 0.507); };
        if (seen) flee(g); else fieldNotice(rt, witness, g, SH.ima, flee);
      }
      for (const m of F.imaDA) fieldNotice(rt, witness, m.army, SH.ima, () => {
        m.rout({ hideAfter: Infinity });
        // 近づいて本物へ替わった同じ控えにも、届いた知らせを渡す。
        for (const g of rt.army.groups) if (g.recyclable && g.units.some((u) => u.wkFrom?.A === m.army)) {
          g.order = 'retreat'; g.noRout = false; g.morale = 0;
        }
      });
    }
    // 11/6 critic60（二4・公記「来た道を帰った」）：討った瞬間に勝ちの札で終わっていた。首を持って谷の出口の組の旗へ引き揚げる（⑥）。
    //   残った敵は崩れて西の深田へ逃げる。攻めた組も来た道を歩いて戻る。着いた所で締める。
    F.returnPin = F.waitSpot || F.exitSpot || fieldPoint(-8, -46);
    // 討った所のすぐそばなら（本陣の前で雨を待った主君など）、もう一つ谷の奥（来た道）へ引き揚げる。
    if (Math.hypot(F.returnPin.x - shPos(rt).x, F.returnPin.z - shPos(rt).z) < 30) F.returnPin = fieldPoint(-22, 0);
    if (K147 && !SH.flip && F.trail?.length) {
      const k = shPos(rt);
      if (Math.hypot(F.returnPin.x - k.x, F.returnPin.z - k.z) > 90) {
        for (let i = F.trail.length - 1; i >= 0; i--) {
          const t = F.trail[i];
          if (Math.hypot(t.x - k.x, t.z - k.z) < 60) continue;
          F.returnPin = { x: t.x, y: rt.world.heightAt(t.x, t.z), z: t.z };
          break;
        }
      }
    }
    F.returnT = rt.t;
    F.returnGroup = readyGroup(rt.hostGroup) ? rt.hostGroup : F.attackers.find(readyGroup);
    // 行軍時の印を残さず、⑥の到着判定と同じ地点へそろえる。
    rt.unmark('genpachi');
    rt.marker('genpachi', F.returnPin, '組の旗', { guideFlag: true, guideRadius: 7 });
    rt.after(6, () => { if (!rt.over) for (const g of F.attackers) retreatGroup(g, F.returnPin); });
    rt.after(3, () => { if (!rt.G.lord) localSay(rt, rt.hostGroup, '組頭', '今川勢が崩れたぞ。勝鬨を上げよ！', 3); });
    rt.after(6.5, () => { if (!rt.over && !rt.G.lord) localSay(rt, rt.hostGroup, '組頭', '来た道を戻れ！　組の旗へ集まれ！', 4); });
    rt.obj('return', '首を持ち、来た道を通って組の旗へ戻れ', 'main');
  },
  // ⑥ 討取りと引き揚げの下知を見届け、谷の出口に着いてから締める。
  returnStep(rt) {
    const F = rt.flags, p = shPos(rt), q = F.returnPin;
    if (F.ending || F.homeCalled || !q) return;
    // 柵越しや谷の斜面から距離だけで帰陣を済ませず、組の旗まで通れる所で合流する。
    // 11/17 クラウド kaito2 K365：討ち取った後、本人が東の (104,18) で残兵と斬り合い続け、組の旗へ戻らず九百秒の時切れ（act 1860秒）。
    //   討ち取りから二百四十秒たてば、組が旗まで引き揚げた事にして締める
    // 11/18 06:10 夜50-46：240→120秒（act bot 769秒の回で⑩の引き揚げが206秒・本人は残兵に追われて谷の南を迷った。一戦が十三分）
    // 12/25 K780（何もしなくても百二十秒で勝ちになっていた）：逃げ道は、討ち取りの後に本人が旗へ十m 縮めたか、残兵に刃を当てた・討った、か足を動かした（押した秒が合わせて十秒）時だけ。
    //   上の 11/17 の人（東で斬り合い続ける）は刃を当て、11/18 の人（谷の南を迷う）や地形に引っかかって着けない人は足を押しているので掛かる。何もしない人は済まず、共通の打ち切り（pacingCap 三十分・battle_pacing.js。下の pacingWait）へ
    if (K1225KJ) {
      const d = Math.hypot(p.x - q.x, p.z - q.z), kills = rt.stats?.kills || 0;
      if (F.homeActAt !== F.returnT) { F.homeActAt = F.returnT; F.homeD0 = d; F.homeK0 = kills; F.homeAct = false; F.homePush = 0; F.homeAt = rt.t; }
      if (rt.player.inX || rt.player.inZ) F.homePush += Math.min(0.5, rt.t - F.homeAt);
      F.homeAt = rt.t;
      if (F.homeD0 - d >= 10 || kills > F.homeK0 || F.homeHitT > F.returnT || F.homePush >= 10) F.homeAct = true;
    }
    const late = rt.player.u.alive && rt.t - F.returnT > 120 && (!K1225KJ || SH.flip || F.homeAct);   // i10（今川の側）の shPos は本人でなく代わりの者なので前のまま
    if (late && F.o15) F.o15.kaeriDone = true;
    const arrived = late || Math.hypot(p.x - q.x, p.z - q.z) <= 7 &&
      Math.abs(p.y - rt.world.heightAt(q.x, q.z)) < 3 &&
      !rt.army.wallBetween(p, -1, q) && !rt.army.terrainBlocks(p, q);
    // 帰路の残兵は討取りの九秒後に寄せる。先に旗へ着いても、この場面を飛ばして締めない。
    if (!arrived || rt.t - F.returnT < 8 || !F.o15?.kaeriDone) return;
    // 勝ちの印（tracker.main）は締めの homeEnd で立てる。先に立てると、続きの段の合間に共通の「札が全部済」で締まった（battle.js 3413）
    F.returnDone = arrived; F.homeCalled = true;
    rt.objDone('return'); rt.unmark('genpachi');
    if (arrived && !rt.G.lord) rt.say('組頭 源八', SH.flip ? '皆、よう戦った。首を持って清洲へ帰るぞ！' : '皆、よう戦った。だが、まだ今川の兵が残っておる', 3);
    okehazama.homeEnd(rt);   // K674：続きの段（oda_more_oke.js）が済んでから、ここへ戻って締める
  },
  // 締め：勝鬨と元康の退き（okehazama/yoin.js）。K674 の続きの段は moreSteps がこの前に挟む
  homeEnd(rt) {
    const F = rt.flags;
    if (F.ending) return;
    if (jikanBefore(rt, () => okehazama.homeEnd(rt))) return;   // テスターA の A3：逆寄せは勝鬨の前に
    // 帰路では残兵の刃が届く。旗へ戻り、迎撃を終えた後の勝鬨だけ命を守る。
    if (!SH.flip) rt.player.u.invuln = true;
    F.ending = true; rt.tracker.main = true;
    O15.ending(rt, () => rt.finish({ scriptedEnd: true }, 4));
  },
  onPlayerHit(rt, t) {
    if (rt.flags.victory && t.team !== rt.player.u.team) rt.flags.homeHitT = rt.t;
  },
  onKill(rt, v, k) {
    // 討った相手の▼を、その本人の最後の頭上で閉じてから消す。
    if (v.team !== rt.player.u.team && k?.isPlayer) v.okeDefeatUntil = rt.t + .8;
    // 討った本人だけを覚える。味方の働きを自分の手柄にはしない。
    if (v.team === SH.ima && k?.isPlayer && !rt.flags.victory &&
        (rt.flags.road.includes(v.group) || (v.group === rt.flags.hatamoto && v !== rt.flags.yoshimoto)))
      v.group.okePlayerHelp = true;
    if (v.team === SH.ima) rt.flags.ek = (rt.flags.ek || 0) + 1;
    else rt.flags.ak = (rt.flags.ak || 0) + 1;
    // 名のある敵将の討死は大きく短く（五3）。義元は returnHome で出す。
    if (v === rt.flags.matsui) {
      rt.banner('松井宗信 討ち取ったり', '');
      localSay(rt, rt.hostGroup, '組頭', '松井の先手が崩れたぞ。本陣の幕はあの上じゃ！', 3);
    }
  },
  onHead(rt) {
    if (!rt.G.lord) rt.violation('分捕りを禁じる下知に背いた', ['組頭', '首を置け。敵を突き崩せ！']);
  },
  onFinish(rt, info) {
    // 義元討取りと⑥の帰還を両方果たしてから勝ちにする。
    const mainDone = rt.flags.victory === true && rt.flags.returnDone === true;
    rt.tracker.main = mainDone;
    if (mainDone) {
      rt.tracker.minimumGrade = '乙';
      delete info.failureReason;
    }
    // 共通処理が味方の首袋を自動で数えても、討ち捨ての戦では証言だけを採る。
    for (const record of rt.meritKills || []) { record.head = false; record.carrier = null; }
    rt.meritFirstHead = null;
    // 首実検はこの呼び出しの後。次の更新で巻物の文を整え、得点や証言の判定は保つ。
    rt.after(0, () => {
      const t = rt.tracker;
      for (const sp of t.specials) {
        sp.label = sp.label.replace(/討ち取りの証：首袋で0人分、味方の証言で(\d+)人分を確かめた/, '討ち捨ての働き：味方の証言で$1人分を確かめた');
      }
      if (rt.flags.victory) t.specials.unshift({ label: '今川義元を毛利新介が討ち取った', pts: 0 });
      // 共通の勝ちの一行「義元討取りの大手柄を挙げた」は、足軽の手柄に毛利新介の首を数える。誰が討ったかを言う
      if (mainDone && rt.result) rt.result.outcomeReason = '毛利新介が今川義元を討ち取った';
    });
    // 減点があっても討取りの戦功を残し、合流の二十点はその上に足す。
    const meritLines = rt.tracker.lines;
    rt.tracker.lines = function () {
      const lines = meritLines.call(this);
      if (mainDone) {
        const minimum = Math.ceil(this.battle.cap * .45) + (rt.flags.returnDone ? 20 : 0);
        const raw = lines.reduce((sum, line) => sum + line.pts, 0);
        lines.unshift({ label: '義元の本陣を破った戦の働き', detail: '毛利新介が義元を討ち取り、織田勢が勝った', pts: Math.max(0, minimum - raw), cat: '任', big: true });
      }
      const i = lines.findIndex((line) => line.label === '今川義元を毛利新介が討ち取った');
      if (i > 0) lines.unshift(lines.splice(i, 1)[0]);
      return lines;
    };
  },
};

// 12/25 JPjoy（⑨の四）：終の逆寄せ（侍大将を討て）の間も、済んだ引き揚げの旗が行き先に残り、着いても何も起きなかった。
//   ほかの戦と同じく新手（jikanPin）を指し、波の間は出さない。?k1225okp=0 で前
const okePin0 = okehazama.missionPin;
okehazama.missionPin = function (rt) { return K1225OKP && jikanOn(rt) ? jikanPin(rt) : okePin0.call(this, rt); };

// 史料にない迂回の選択や、一人の足軽による全軍指揮を入れない。
okehazama.rts = true;
// 討ち捨ての下知（信長公記）。首を袋へ促す知らせを出さない。足軽へ他の隊の居場所を使番で知らせない。
okehazama.uchisute = true;
okehazama.noAllyReports = true;
// 信長はこの戦の馬廻で扱う。共通の手傷による退場・本陣襲撃を重ねない。
okehazama.taisho = { a: { name: '織田信長', def: true } };
okehazama.sides = { a: { name: '織田の軍', mon: 'oda' }, b: { name: '今川の軍', mon: 'imagawa' } };
// 参戦者は開始時の馬廻・旗本へ置いた。後から名前のある兵を足さない。
okehazama.date = (rt) => `永禄３年（１５６０年）５月１９日　仲夏・${sky(rt)}`;
// 見える局地戦の数。本陣から離れた大高・鳴海などの兵をここへ合算しない。
// 損害一人を何十人へ水増しせず、出陣時の目安を示す。
// 残りの人数（kaito 10/23 稲生 21）。戦う実兵の討たれ方で、目安の総数を減らす。
//   一人を何十人へ水増しせず、割合だけを使う。数え直しは一秒に一度。入れ物は使い回す。
//   12/25 K1325：前は「倒れた累計÷始めの兵」の割合だったので、後から来た新手の討死も足されてすぐ下限に着き、900 のまま動かなかった
//     （K358 と同じ型）。新しく n 人倒れるたび、出している数の下限より上の分の n÷(H＋倒れた累計) を引く（H＝それまでに一度に立っていた一番多い数）。
//     増えない・幾ら倒れても下限に着かない。H と同じだけ倒れると下限より上の半分が減る。内の値は丸めず、出す時だけ 10 で丸める。
//     「今立っている数」で割る形は、一つの波を討ち切るたびに残りがほとんど消え、三波目で下限に着いて止まるので使わない
function remainingForce(rt, a0, b0, aKeep, bKeep, out) {
  const F = rt.flags, c = F.forceCount || (F.forceCount = {
    at: -9, a: a0, b: b0, lostA: 0, lostB: 0, ha: 1, hb: 1, units: [], seen: new WeakSet(),
    nin: !(typeof location !== 'undefined' && /[?&]ninzu2=0\b/.test(location.search)), re: false,   // ?ninzu2=0 で前
  });
  // K1325（12/25）：途中の保存は flags の素の数しか残さない（物の控えは消え、続けると始めの数へ戻った）。出している数と倒れた累計は flags にも置いて
  //   そこから読む（戻す順に依らない・古い控えや壊れた値は今の数のまま）
  if (c.nin) {
    // 続けた時は兵の控えを一度だけ作り直す：保存の数へ片付けた兵は倒れたに数えない。もう倒れた・逃げた兵は数え済みにする
    if (rt.resumedFrom && !c.re) { c.re = true; c.units.length = 0; c.seen = new WeakSet(); for (const u of rt.army.units) if (!u.alive || u.gone || u.fleeing || u.woundOut) c.seen.add(u); }
    if (Number.isFinite(F._ninA) && F._ninA >= 0) c.a = Math.max(a0 * aKeep, Math.min(a0, F._ninA));
    if (Number.isFinite(F._ninB) && F._ninB >= 0) c.b = Math.max(b0 * bKeep, Math.min(b0, F._ninB));
    if (Number.isFinite(F._ninLa) && F._ninLa >= 0) c.lostA = F._ninLa;
    if (Number.isFinite(F._ninLb) && F._ninLb >= 0) c.lostB = F._ninLb;
    if (Number.isFinite(F._ninHa) && F._ninHa >= 1) c.ha = F._ninHa;
    if (Number.isFinite(F._ninHb) && F._ninHb >= 1) c.hb = F._ninHb;
  }
  if (rt.t - c.at >= 1) {
    c.at = rt.t;
    for (const u of rt.army.units) {
      if (u.isPlayer || u.civ || u.isStruct || u.type === 'dummy' || u.type === 'porter') continue;
      // 集計の間に討たれた新手や、手当てで狙いから外れた将も損失に含める。
      // 初めから戦わない見物の者は、これまでどおり数えない。
      if (u.isCourier || u.group?.name === '使番') continue;   // 使番は軍勢の人数に入れない（作り置きの alive=false の騎馬を損失に数え、始まってすぐ右上が減った）
      if (u.noTarget && u.alive && !u.woundOut) continue;
      if (u.team !== SH.oda && u.team !== SH.ima) continue;   // K661：a は織田・b は今川（i10 は側を入れ替えて読む）
      if (c.seen.has(u)) continue;
      c.seen.add(u); c.units.push(u);
    }
    // 戦場から取り除かれた兵も覚え、一人の討死・負傷・離脱を重ねて数えない。無傷で遠景へ戻した兵（_shrunk）は討たれていない
    let n = 0, sa = 0, sb = 0, na = 0, nb = 0;
    for (const u of c.units) {
      if (u._shrunk || (u._k153Leave && c.nin && (rt._cpWatch || K1886OKE))) continue;   /* K1886（12/30）：始めの兵の上限の詰めで歩いて去る「退く者」も同じ。討死に数え、始まって二秒で 6000→5530 に減っていた（?k1886oke=0 で前） */   // _cpWatch：続けた後の詰めで歩いて去らせた兵も討たれていない
      if (!u.alive || u.gone || u.fleeing || u.woundOut || u.noTarget) {
        if (u.team === SH.oda) na++; else nb++;
      } else { c.units[n++] = u; if (u.team === SH.oda) sa++; else sb++; }
    }
    c.units.length = n;
    const sh = rt.army._shedN; if (sh) { sa += sh[SH.oda] || 0; sb += sh[SH.ima] || 0; }
    c.ha = Math.max(c.ha, sa + na); c.hb = Math.max(c.hb, sb + nb);
    if (na) { c.lostA += na; c.a -= (c.a - a0 * aKeep) * na / (c.ha + c.lostA); }
    if (nb) { c.lostB += nb; c.b -= (c.b - b0 * bKeep) * nb / (c.hb + c.lostB); }
    if (c.nin) { F._ninA = c.a; F._ninB = c.b; F._ninLa = c.lostA; F._ninLb = c.lostB; F._ninHa = c.ha; F._ninHb = c.hb; }
  }
  out.a = Math.min(a0, Math.round(c.a / 10) * 10); out.a0 = a0;
  out.b = Math.min(b0, Math.round(c.b / 10) * 10); out.b0 = b0;
  return out;
}
const OKE_A = fujinForce('okehazama')?.a || 2000;   // 攻め手は布陣の表の織田の数（K292）。今川は本陣の周りの六千
const OKE_FORCE = { a: OKE_A, a0: OKE_A, b: 6000, b0: 6000, aCaption: '攻め手 約', bCaption: '本陣周辺 約' };
// 11/17 K358（桶狭間の写真）：下限（織田 85%・今川 45%）に戦の三段目で張り付き、1,700 対 2,700 が終わりまで動かなかった。下限を 60%・15% に（討った分が最後まで減って見える）
okehazama.force = (rt) => rt?.army && rt.player?.u ? remainingForce(rt, OKE_A, 6000, .6, .15, OKE_FORCE) : OKE_FORCE;
okehazama.history = '義元のねらいは上洛ではなく、国境で信長を押さえ、大高・鳴海の城を助けることだったと見る説がある。昼までに丸根・鷲津を落とし、今川は優勢だった。『信長公記』は、信長勢が近づいた後に石や氷を投げつけるような雨が降り、空が晴れてから攻めたと記す。義元の背後へ迂回したという記述はない。信長本人が攻めに出ることが今川の計算になかったために崩れた、と見る説もある。義元の旗本は囲みを保って退き、何度も向き直って戦った。服部小平太が手傷を負い、毛利新介が義元を討ち取った。義元が自ら刀を抜き、服部の膝を斬ったと後世の本に伝わる。義元を討った織田勢は、来た道をたどって帰った。尾張を守った信長は、やがて美濃へ進む。織田の攻撃兵は二千に足らずという。本陣周辺の今川六千は後世の推定を参考にした目安で、全軍の数ではない。今川全軍は二万五千ともいい、公記の数とは異なる。両軍の備えの割り振り、細かな配置、小川、砦の形、短い待ち時間は推定復元。本陣は桶狭間山説に置いた。北東の田楽窪と東の高い丘は別の場所として残した。戦場の位置と接近路にも諸説がある。';

// 自分の組へ続く。物陰越しの敵・遠い敵を追わず、帰陣では旗へ戻る。
okehazama.botKyuu = okehazama.botNoCover = okehazama.botDuel = (b) => O15.kyuu(b);
okehazama.botBrain = (b, inp, ctx) => {
  const { goTo, patientStrike, strikeTarget } = ctx;
  const F = b.flags, p = b.player, u = p.u;
  if (!u.alive) return;
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
  inp.guardHold = false;
  inp.leftPressed = false; inp.chargeHold = false;
  inp.runHeld = false;
  // 手綱を取る間は止まる。組への追従で走り抜けると、手綱取りが取り消される。
  if (p.catching || p.mountT > 0) return;
  // 首を持って戻る先は固定の旗。同行の組が全滅・離脱しても帰路を止めない。
  if (F.victory && F.returnPin) {
    const q = honjinWay(b.army, u, F.returnPin);
    goTo(p, inp, q.x, q.z, q === F.returnPin ? 4 : .1);
    return;
  }
  // 後から定義するこの処理でも、林・麓・井伊・弓組の段を引き受ける。
  if (O15.bot(b, inp, ctx)) return;
  if (b.phase === 'brief' && !F.briefed && !b.G.lord) {
    const q = F.genpachi.pos; goTo(p, inp, q.x, q.z, 2);
    if (Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 3) inp.e.add('KeyE');
    return;
  }
  // 帰る旗と同じ、生きて戦列に残る組へ寄る。手負いの兵を含む中心では待たない。
  const returning = F.victory ? returnCenter(b) : null;
  const host = F.victory ? F.returnGroup : b.hostGroup.count ? b.hostGroup : F.attackers.find((g) => g.count && !g.routed);
  if (!host || !host.count) return;
  // 行軍中も目の前の見張りには応戦する。旗から離れて本陣へは追わない。
  if ((b.phase === 'march' || b.phase === 'wait') && F.scoutStarted) {
    const e = strikeTarget(b, 8), q = F.guidePos || host.anchor;
    if (e && e.group === F.road[0] && Math.hypot(e.pos.x - q.x, e.pos.z - q.z) <= 16 &&
        !b.army.wallBetween(u.pos, -1, e.pos)) {
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z), reach = p.weapon === 'sword' ? 1.9 : 2.8;
      if (d > reach * 0.85) goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
      patientStrike(p, inp, e, d);
      return;
    }
  }
  if (b.phase === 'assault' && (!F.victory || F.pursuitUntil > b.t)) {
    // 討ち取れない義元の一撃も受ける。攻める相手だけを探すと、構えずに打たれる。
    const threat = b.army.nearestEnemy(u, 10, (o) =>
      ((o.atk && !o.atk.bow && o.atk.target === u) ||
       (o.swing && !o.swing.done && o.swing.target === u) ||
       (o.charging && o.cv === 'in' && o.target === u)) &&
      Math.abs(o.pos.y - u.pos.y) < 3 &&
      Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z) <= (o.reach || 2.8) + 0.6 &&
      !b.army.wallBetween(u.pos, -1, o.pos));
    // 囲みを開いた後も、別の備えや深手の義元だけを追い続けない。
    const guard = F.entered && b.army.nearestEnemy(u, 10, (o) => o.group === F.hatamoto &&
      (o !== F.yoshimoto || !F.yoshiDown) && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos));
    // 深手の義元は毛利が討つ。通常の敵探しへ戻っても連打の相手にしない。
    // 深手の後は義元から離れた敵を追わず、討取りを見届ける場所へ戻る。
    const closing = F.yoshiDown && !F.victory &&
      (Math.hypot(u.pos.x - F.yoshimoto.pos.x, u.pos.z - F.yoshimoto.pos.z) > 10 ||
       Math.abs(u.pos.y - F.yoshimoto.pos.y) >= 3 ||
       b.army.wallBetween(u.pos, -1, F.yoshimoto.pos) || b.army.terrainBlocks(u.pos, F.yoshimoto.pos));
    if (closing && !threat) {
      const q = honjinWay(b.army, u, F.yoshimoto.pos);
      // 平面では近くても斜面の下からは見届けられない。同じ足場まで歩いて寄る。
      const sameHeight = Math.abs(u.pos.y - F.yoshimoto.pos.y) < 3;
      goTo(p, inp, q.x, q.z, q === F.yoshimoto.pos && sameHeight ? 8 : .1);
      return;
    }
    const e = threat || guard || (F.yoshiDown && !F.victory ? b.army.nearestEnemy(u, 10, (o) =>
      o !== F.yoshimoto && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, -1, o.pos)) : strikeTarget(b, 10));
    if (e) {
      if (p.lock && p.lock !== e) inp.e.add('KeyQ');
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z), reach = p.weapon === 'sword' ? 1.9 : 2.8;
      // 打ち込み中は回り道で背を向けず、その場で受ける。
      if (!threat && d > reach * 0.85) goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
      // 不死身の義元へ連打せず、周りの旗本の隙を突く。構えを解き、届く時だけ突く。
      patientStrike(p, inp, e, d);
      return;
    }
    // 組の中心で待つだけでは、前列が戦っていても十歩先の敵に届かない。
    // 前列が狙う敵へ道をたどる。味方の背で止まると、幕の向こうの敵へ届かない。
    let front = null, frontDist = Infinity;
    for (const mate of host.units) {
      const foe = mate.target;
      if (mate === u || !mate.alive || mate.fleeing || mate.woundOut || mate.noTarget ||
          !foe || !foe.alive || foe.fleeing || foe.woundOut || foe.noTarget || foe.isStruct ||
          Math.abs(mate.pos.y - u.pos.y) >= 3 ||
          Math.hypot(foe.pos.x - mate.pos.x, foe.pos.z - mate.pos.z) > 6) continue;
      const d = Math.hypot(mate.pos.x - u.pos.x, mate.pos.z - u.pos.z);
      if (d < frontDist) { front = mate; frontDist = d; }
    }
    if (front) {
      const foe = front.target;
      const q = honjinWay(b.army, u, foe.pos);
      goTo(p, inp, q.x, q.z, q === foe.pos ? p.weapon === 'sword' ? 1.6 : 2.4 : 1);
      return;
    }
    // 敵が目の前にいない時だけ、組の近くの空馬へ寄る。帰陣の下知では寄り道しない。
    if (!p.mounted && b.army.looseHorses && !b.army.nearestEnemy(u, 6)) {
      const q = host.center();
      let horse = null, near = 15;
      for (const o of b.army.looseHorses) {
        if (!o.from || !o.h.parent || o.mode === 'fled') continue;
        const hp = o.h.position, d = Math.hypot(hp.x - u.pos.x, hp.z - u.pos.z);
        if (d < near && Math.hypot(hp.x - q.x, hp.z - q.z) < 16 && !b.army.wallBetween(u.pos, -1, hp)) { horse = o; near = d; }
      }
      if (horse) {
        goTo(p, inp, horse.h.position.x, horse.h.position.z, 2.5);
        if (near < 3.2) inp.k.add('KeyE');
        return;
      }
    }
  }
  if (b.phase === 'assault' && !F.victory) {
    const block = F.road[F.roadStep];
    // 幕と手盾を横切らず、本陣の口を回って義元へ寄る（幕の外で198秒止まった。10/7）。
    const q = block ? block.anchor : honjinWay(b.army, u, F.yoshimoto.pos);
    goTo(p, inp, q.x, q.z, block ? 3 : 5);
    return;
  }
  const q = F.victory && F.returnPin || returning || host.center(); goTo(p, inp, q.x, q.z, 4);
};

// 味方の鉄砲の一斉射：敵の組が鉄砲の前へ寄せた所で一度だけ「放て」。当たった組の士気を落とし、崩れやすくする
export function volleyAt(rt, key, guns, foes, o = {}) {
  const F = rt.flags; F.vol = F.vol || {};
  if (F.vol[key] || gone(guns)) return false;
  const gc = guns.center(), r = o.r || 32;
  const near = foes.filter((g) => !gone(g) && Math.hypot(g.center().x - gc.x, g.center().z - gc.z) < r);
  if (!near.length && !(o.until && rt.t > o.until)) return false;
  F.vol[key] = true;
  const hit = near.length ? near : foes.filter((g) => !gone(g));
  guns.order = 'attack'; guns.seekRange = r + 10;
  rt.say(o.who || '鉄砲頭', o.text || '今じゃ、放て！', 3);
  rt.banner(o.title || '鉄砲、放て', o.sub || '味方の鉄砲が一斉に火を噴く');
  rt.army.play('volley', gc, 1.8);
  rt.after(0.5, () => rt.army.play('volley', gc, 1.2));
  // 11/18 cloud-31：札と音だけの一斉射だった。込め終えた鉄砲衆が音に合わせて本当に撃つ（火・硝煙・弾）
  rt.army.scriptSalvo?.(guns, hit, 8);
  rt.after(0.5, () => rt.army.scriptSalvo?.(guns, hit, 6));
  for (const g of hit) { g.morale -= o.hit || 28; if (o.unpin) g.noRout = false; }
  rt.after(2.5, () => { if (o.then) rt.say(o.then[0], o.then[1], 3); });
  return true;
}

// 武将の名簿（bushou_roster.js）から、この戦に出てまだ場にいない武将を足す（10/31 bushou_1_16）。敵の大将は討たれない（名簿で討死の人だけ討たれる）。
// 千秋季忠・佐々政次は正午ごろ中島砦の前へ先駆けして討死した（信長公記）。雨の後の攻めには出さず、行軍の語りで伝える。
okehazama.bushou = [{ name: '由比正信', g: /今川|旗本|本陣/, horse: true }];   // 11/15 K338：旗本の名のある将は山田新右衛門と同じく馬上（徒の義元は輿を捨てた史実のまま）
// 12/16 01 UTC クラウドし（Opus・重さ・_f19_hikkakari ADDLOG 描かず iPhone 見なし SEED=1 155秒）：布陣の表の塊の頭の将（鷲津の朝比奈泰朝・馬上）の
//   一人目の作りが 75.2秒に 44ms。姉川と同じく、支度で布陣の表の大将を温める共通の口（army_reserve.js warmNamedLater の F21 の狭い版）を桶狭間で既定に。姿・数・出る刻は同じ。?f21late=0 で前
if (!(typeof location !== 'undefined' && /[?&]f21late=0(&|$)/.test(location.search))) okehazama.fujinWarm = 2;
okehazama.depth = (rt) => { const d = depthOkehazama(rt); return d && SH.flip ? { ...d, A: { ...d.A, team: SH.oda }, B: { ...d.B, team: SH.ima } } : d; };   // K661：i10（今川の側）は奥の層の側も入れ替える（元の戦は前と同じ）   // 11/9 軍勢の厚み（docs/army_depth_spec_1108.md）
okeMore(okehazama);   // K674（11/26 クラウドか）：首を持って引き揚げた後の続きの段（oda_more_oke.js）
export { okehazama };

// 林の株ごとの色を設営時に一度だけ替える。見える株を詰め直す時の元の色（cullList の orig.col）も同じに替え、詰め直しで元の色へ戻らないようにする。
// 濡れた布の色（生成りが雨を吸って灰茶に沈む）。
const OKE_WET_TINT = new THREE.Color(0.92, 0.9, 0.86);
function okeTintTrees(W, fn) {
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

// K651（kaito 11/25「立場を入れ替えるだけでできるやつはそうしよう」）：桶狭間の戦場を建てる所。織田の setup も、今川家編の i10（b_i10_okehazama.js）も同じ所から建てる。
//   兵・組・台詞・段・遊びの旗は作らない（見た目と地面だけ）。ほかの家の同じ戦は okeField(rt) 一つを呼び、遊ぶ側・備・行き先・勝ち負けだけ入れ替える（docs/k651_howto.md）
export const OKE_FIELD = {
  *ground(rt) {
  rainPuddles(rt);
  // 12/19 11 UTC クラウドわ：「かかれ」で置く水たまり（world_ground.js addPuddles）の描き方を支度で組ませる
  rt.world.wantPuddleSample = true;
  yield 1; yield* okeTerracesK(rt);
  // 豪雨のぬかるみが空を映して鈍く照るよう、地面の映りだけを強める（材質は一つのまま）。
  yield 1; rt.world.terrain.material.envMapIntensity = 0.95;
  // 雨に濡れた土は暗く、色が沈み、少しだけ照る（10/29：乾いた赤土の明るさのままだった）。この戦の地面だけ。
  rt.world.terrain.material.color.setHex(0xc9c6bf); rt.world.terrain.material.roughness = 0.8;
  // 足もとの追従する草も、この戦の房と同じ色にする。材質はこの世界の専用品。
  if (rt.world.nearGrass) rt.world.nearGrass.material.color.setHex(okehazama.world.tuftTint);
  // 坂を壁と同じように抜くと、下の無地の遠景が白い破れに見える。
  // この戦の地面は残し、視点の潜り込みは既存の地形判定で防ぐ。
  rt.world.terrain.material.userData.camNearSolid = true;
  // 濡れた土の下地を褐色へ。既存の草・泥・踏み跡の絵と凹凸はそのまま使う。
  rt.world.terrain.material.color.setHex(0xc4b69d);
  // 空の照り返しで濡れ土の色を消さず、草・踏み跡の濃淡を残す。
  rt.world.terrain.material.envMapIntensity = 0.5;
  // 浅い泥の窪みは共通の照り抑えから外れるため、曇天を白く映しやすい。
  // この戦の裸地だけ上限を設ける。田の水・草・既存の土粒と踏み跡は残す。
  const soilMaterial = rt.world.terrain.material;
  const soilCompile = soilMaterial.onBeforeCompile;
  const soilKey = soilMaterial.customProgramCacheKey();
  soilMaterial.onBeforeCompile = function (shader, renderer) {
    soilCompile.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader
      .replace('roughnessFactor = mix(roughnessFactor, 0.26, pool);',
        `roughnessFactor = mix(roughnessFactor, 0.3, pool);
        // 雨の間は泥と裸の土に水の膜を張り、曇り空を鈍く照り返させる。
        roughnessFactor = mix(roughnessFactor, 0.36, clamp(w.z + w.y * 0.5, 0.0, 1.0) * uWet * 0.75);`)
      .replace('reflectedLight.directSpecular *= 1.0 - wat * 0.6;', `
        reflectedLight.directSpecular *= 1.0 - wat * 0.6;
        float okeBareSoil = clamp(w.y + w.z, 0.0, 1.0) * (1.0 - wat);
        reflectedLight.indirectSpecular = mix(reflectedLight.indirectSpecular,
          min(reflectedLight.indirectSpecular, diffuseColor.rgb * 0.38 + vec3(0.012)), okeBareSoil);
        reflectedLight.directSpecular *= 1.0 - okeBareSoil * 0.15;
      `);
  };
  soilMaterial.customProgramCacheKey = () => soilKey + '|okeWetSoil';
  yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
  soilMaterial.needsUpdate = true;
  // 設営と荷運びで既に荒れた筋。直線の帯を敷かず、既存の踏み跡へ刻む。
  // 草の房も同じ跡で倒れ、戦闘中は兵の足でさらに泥が広がる。
  for (const side of [-1, 1]) {
    rt.world.stampTrail([[-18 + side * 0.8, -28], [-9 + side * 0.8, -48],
      [5 + side * 0.8, -69], [17 + side * 0.8, -91], [18 + side * 0.8, -105]]
      .map(fieldPathPoint), 0.85, 105);
    rt.world.stampTrail([[side * 43, -74], [side * 29, -88],
      [side * 18, -98], [18, -106]].map(fieldPathPoint), 2.1, 55);
  }
  },
  rain(rt) {
  // 未の刻ごろの豪雨。鉛色の雲の下でも、顔・具足・旗に昼の散乱光を回す。
  const rainWorld = rt.world, lookOf = rainWorld.lookOf;
  rainWorld.lookOf = function (key) {
    const look = lookOf.call(this, key);
    if (key === 'storm') {
      look.sky.setHex(0x858f94); look.fog.setHex(0x909b9d); look.top.setHex(0x68777f);
      // 雲越しの方向光と暗い地面からの反射で、草鞋と具足の陰を残す。
      // 雨上がりと同じ午後の方角にし、晴れる間に影が反対へ回るのも防ぐ。
      look.sunDir.set(-65, 100, 45).normalize();
      // 11/6：厚い雨雲の下では日の影がくっきり落ちない（写真）。方向光を弱め、空の散乱光で顔と具足を照らす。
      // 11/6 critic60：雨待ちの最中に兵の影がくっきり落ち、もう晴れて見えた。豪雨の間の日の光はさらに絞る（影はほぼ消える）。
      look.sun.setHex(0xe2e4de); look.sunI = 0.16;
      look.hemiSky.setHex(0xd2d9da); look.hemiGround.setHex(0x777064);
      look.hemiI = 2.1;
      look.cloudDark = 0.35;
    } else if (key === 'after') {
      // 公記の攻撃は未の刻。仲夏の午後の高い南西の光とし、低い夕日の色を避ける。
      // 細かな太陽の位置は復元。既存の光の入れ物を使い、形や描画数は増やさない。
      look.sunDir.set(-65, 100, 45).normalize();
      look.sun.setHex(0xfff0d8); look.glowK = 0;
    }
    return look;
  };
  // 配列の窓を開戦時に縮める。雨量・雷・ぬかるみは保ち、毎コマ動かす雨筋を減らす。
  rainWorld.rainData = rainWorld.rainData.subarray(0, 720 * 3);
  // 描画側も同じ長さにし、使わない雨粒まで毎コマ転送しない。入れ物は設営時だけ作る。
  const rainPosition = rainWorld.rain.geometry.attributes.position.array.subarray(0, 720 * 6);
  rainWorld.rain.geometry.setAttribute('position', new THREE.BufferAttribute(rainPosition, 3).setUsage(THREE.DynamicDrawUsage));
  // 跳ねも既存の配列の先頭だけを使う。地面を白い印で埋めず、更新も減らす。
  rainWorld.splash = rainWorld.splash.subarray(0, 160 * 3);
  rainWorld.splashT = rainWorld.splashT.subarray(0, 160);
  rainWorld.splashLine = rainWorld.splashLine.subarray(0, 160 * 18);
  rainWorld.splashPts.geometry.setAttribute('position', new THREE.BufferAttribute(rainWorld.splashLine, 3).setUsage(THREE.DynamicDrawUsage));
  rainWorld.splashPts.geometry.setDrawRange(0, 160 * 6);
  rainWorld.splashPts.material.opacity = 0.55;
  rainWorld.rain.material.color.setHex(0xdde4e8);
  // 近い雨は細いまま通し、画面全体を覆う雨の板は重ねない。
  // 11/6 critic60：描いて遊ぶと谷の雨筋がほとんど見えなかった（細い雨が少し見えただけ）。手前の太い筋は全部使い、濃さも共通の上限まで。
  const nearRainUpdate = rainWorld.updateNearRain;
  rainWorld.updateNearRain = function (dt, r, wdx, wdz) {
    nearRainUpdate.call(this, dt, r, wdx, wdz);
    this.rainNear.material.uniforms.op.value = r * 0.36;
  };
  },
  surroundings: fieldSurroundings,
  *camp(rt) {
  const scenery = fieldScenery(rt);
  const W = scenery.world;
  // 今川本陣：陣幕の内に床几と馬印、脇に旗竿・兵糧・馬の杭（義元と旗本は戦う兵で置く）
  yield 1; const camp = KIT.honjin(scenery, HONJIN.x, HONJIN.z, { mon: 'imagawa', w: 26, d: 18, gap: 10, people: false, tate: false });
  yield 1; for (const [a, b] of [[4, 11.8], [24.2, 32]]) scenery.scene.add(okePalisade(W, a, b));
  okeCloth(camp, W);
  // 今川の陣幕と大きな旗印は義元の本陣の一か所だけ（kaito 11/2 T：幕がたくさんあって義元の居所が分からない）。前備の幕・幟は置かない。
  // 11/6 critic60：本陣の西（井伊の備えの後ろ）と坂道の脇の茅葺きの家が、本陣が農家に見える元だった。戦う範囲の家は谷の下の村の側だけに。
  for (const [x, z, r] of [[10, 28, 0.5], [-42, 46, 1.9], [49, -1, -0.4]]) scenery.scene.add(hut(W, x, z, 6.5, 4.4, r));
  // （-41, -30）の家は谷の出口の丘の肩で宙に浮いて写った（11/6 描いて遊ぶ）。置かない。
  // 本陣の脇に兵糧の俵
  scenery.scene.add(tawara(W, HONJIN.x - 16, HONJIN.z + 4, 0.3, 6), tawara(W, HONJIN.x + 16, HONJIN.z - 3, -0.5, 5));
  const supplyCloth = okeSupplyCovers(scenery);
  const okeWetFlag = new Map();
  { const dispose = rt.world.dispose.bind(rt.world);   // 戦場の小物の布と濡れた幟の材質は、戦場を建てた所で手放す
    rt.world.dispose = () => { supplyCloth.dispose(); for (const m of okeWetFlag.values()) m.dispose(); dispose(); }; }
  okeCampTools(scenery);
  for (const [x, z] of [[6, -106], [30, -106]]) scenery.scene.add(nobori(W, x, z, 'imagawa', 5.5));
  // 今川の赤鳥の幟（kaito 12/24「旗は白地に黒の二引両と赤鳥の紋」）：絵は textures.js の BOOK_FLAG.akadori（白地・黒の二引両・朱の赤鳥）。本陣の奥に混ぜる
  for (const [x, z] of [[12, -132], [26, -132]]) scenery.scene.add(nobori(W, x, z, 'akadori', 5.5));
  // 谷の林が晴れの日の明るい黄緑の板に見えた（10/29 点付け：手本は雨に濡れた濃い青緑の杉と広葉樹）。
  // 株ごとの色だけを濡れた深い緑へ沈め、株ごとに濃淡を散らす（設営時に一度だけ。形・本数・当たりは変えない）。
  okeTintTrees(W, (i, r, g, b) => {
    const k = 0.82 + ((i * 0.6180339) % 1) * 0.3;
    // 雨空と葉房の陰影でも暗くなる。掛け色を重ねすぎて黒い切り絵にしない。
    return [r * 0.62 * k, g * 0.72 * k, b * 0.68 * k];
  });
  // 雨の谷では奥の林ほど雨霧に沈む（10/29 点付け：谷の木が霧に薄れない）。共通の林の霞は葉の霧を六〜八割に弱めるので、
  // この戦の林の材質だけ、その弱めを外して地面と同じ霧の掛かり方にする（材質はこの戦の林の物。色・形・本数は変えない）。
  for (const m of new Set((W.treeMeshes || []).map((t) => t.material).flat())) {
    if (!m?.onBeforeCompile || m.userData.okeMist) continue;
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.userData.okeMist = true;
    m.onBeforeCompile = function (sh, r) {
      prev.call(this, sh, r);
      sh.fragmentShader = sh.fragmentShader.replace('fogFactor *= mix(mix(0.58, 0.78, smoothstep(30.0, 100.0, fogD)), 1.0, smoothstep(105.0, 145.0, fogD));',
        'fogFactor = min(1.0, fogFactor * mix(0.9, 1.12, smoothstep(14.0, 60.0, fogD)));');
      // 幹だけでなく、目の前の枝葉も透かす。奥の林・木の当たり・影は保つ。
      // 材質の準備時だけ差し込み、毎コマの探索や透過の重ね描きを増やさない。
      if (!this.bumpMap) {
        sh.vertexShader = 'varying vec3 vOkeLeafView;\n' + sh.vertexShader.replace('#include <logdepthbuf_vertex>',
          '#include <logdepthbuf_vertex>\nvOkeLeafView = mvPosition.xyz;');
        sh.fragmentShader = 'varying vec3 vOkeLeafView;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        { float leafDistance = length(vOkeLeafView);
          if (leafDistance < 5.0) {
            vec2 cell = floor(gl_FragCoord.xy);
            float threshold = fract((cell.x * 2.0 + cell.y * 3.0) * 0.2 + fract(cell.y * 0.5) * 0.5);
            if (smoothstep(0.7, 5.0, leafDistance) < threshold) discard;
          }
        }`);
      }
    };
    m.customProgramCacheKey = () => key + '|okeMistNearLeaves';
    m.needsUpdate = true;
  }
  // 雨に濡れた幟は白い板に光らない。この戦で立てた幟の布だけを濡れた生成りへ沈める（材質は戦の中で使い回す）。
  scenery.scene.traverse((o) => {
    const f = o.userData?.flag;
    if (!f?.material?.color) return;
    const src = f.material;
    if (!okeWetFlag.has(src)) {
      const m = src.clone(); m.onBeforeCompile = src.onBeforeCompile; m.customProgramCacheKey = src.customProgramCacheKey;
      m.color.setHex(0x9a978d); m.userData.okeWet = true; okeWetFlag.set(src, m);
    }
    f.material = okeWetFlag.get(src);
  });
  // 隊の中心へ攻め寄せた兵が焚火の当たりで止まらないよう、火は備えの脇に置く。
  // 円陣の中心（18, -114）と退く口も空ける。
  for (const [x, z] of [[-10, -96], [50, -92], [-32, -118], [10, -116]]) { scenery.scene.add(campfire(W, x, z)); rt.world.addFire(fieldX(x, z), fieldZ(x, z)); }
  // 義元の塗輿：本陣の幕の内、床几の脇に据えてある
  const koshi = rt.flags.koshi = okeKoshi(W, HONJIN.x + 5, HONJIN.z - 3, 0.3);
  yield;   // K626：読み込みの一続きの止まりを割る（描く支度はここで一コマ返す・K112 の段分け）
  scenery.scene.add(koshi);
    return { scenery };
  },
};
// 戦場を一続きで建てる（ground → rain → 外周 → 本陣の小物）。小物の当たりの回しもここで済ませる
export function* okeField(rt) {
  yield* OKE_FIELD.ground(rt);
  OKE_FIELD.rain(rt);
  OKE_FIELD.surroundings(rt);
  yield;
  const { scenery } = yield* OKE_FIELD.camp(rt);
  scenery.finish();
}
// 戦場の地形と見た目の決まり（高さ・雨・田・道・林）。他家の戦は descriptor ごと写して同じ地面を使う
export const OKE_WORLD = okehazama.world;
// 行き先を置く物差し：織田の戦場の内の座標（x・z）を世界の座標へ。本陣・幕の口・谷の出口・松井の坂・馬の道
export const OKE_AT = { point: fieldPoint, turn: FIELD_TURN, honjin: FIELD_HONJIN, mouth: fieldPoint(18, -100), exit: fieldPoint(-8, -46), matsui: fieldPoint(-6, -62), horse: fieldPoint(-44, -30) };

// 12/16 大合戦の押し寄せ（kaito「数人殺しただけなのになんで引くの　プレイヤーは大合戦を楽しみたい」・oogassen.js・docs/status/big_battle_1216.md・?oog=0 で前）
bigPushOn(okehazama, { when: byMission(/幕の前で義元の旗本/), title: '大合戦', sub: '雨の中、今川の旗本と馬廻が幕の前に押し寄せる',
  names: ['義元の旗本', '今川の馬廻', '松井宗信の残りの手', '井伊直盛の手', '今川の騎馬', '由比正信の手', '義元の近習', '今川の後の手'],
  say: [['組頭', '今川の旗本が総出じゃ！　義元はすぐそこじゃ！', 3.2]] });
