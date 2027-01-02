// Army の手法：体の動き（歩き・構え・槍・刀・鉄砲・弓・倒れ方）
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
const K1305D = typeof location === 'undefined' || !/[?&]k1305=0\b/.test(location.search);   // K1305：亡骸を足場の縁で宙に上げない
const K1223DN = typeof location === 'undefined' || !/[?&]k1223dn=0\b/.test(location.search);   // 12/23 岐阜城：亡骸を石垣・急坂の縁の下へ引き下ろさない
import { F95MUKURO } from './f95_hero.js';
import { f95mPick } from './f95_mukuro.js';
import { animateHorse, flexSpear, kickSpear, seatLegs, RIDE, poseArms, GUN_MUZ, GUN_BORE, GUN_RAM, setBowDraw, aimArm } from './units_model.js';
import { spearThrustExtension, thrustClass, THRUST_FORM } from './weapon_reality.js';
import { f94yOn, F94Y_STAT, F94Y_PUSH } from './f94_yari.js';   // 12/27 F94（?f94yari=1・既定は切）
import { YUMI } from './yumi.js';
import { JP85MUKI, jp85Yaw } from './jp85_muki.js';   // 1/1 雲JP85：自動の目の根「馬の急な向き替え」（?jp85muki=1 の時だけ）
import { bloodLv } from './units.js';
const K1219SP = typeof location === 'undefined' || !/[?&]k1219sp=0(&|$)/.test(location.search);
const hyp = (x, z) => Math.sqrt(x * x + z * z);   // 12/07 重さ：Math.hypot より軽い（比べる値は同じ）
const K682DRIP = typeof location === 'undefined' || !/[?&]k682drip=0(&|$)/.test(location.search);
const K682POOL = typeof location === 'undefined' || !/[?&]k682pool=0(&|$)/.test(location.search);   // K682 要件書14：血溜まりは十秒倒れていた所だけ・三十〜八十cm
// 12/22 骸の滑り（遊んだ人の声 12/21 天王寺「倒れた人が横向きのまま滑って動く」）：仲間が担ぎ上げる時、寝た骸の位置を一コマで仲間の足もと（〇・六五m 先）へ飛ばし、
//   寝姿のまま横へ滑って見えた→担ぎ上げの一・五秒で元の所から肩へ寄せる。這うのはうつ伏せの者だけ（仰向け・横向きの骸は這わない）。?suberi=0 で前
// 12/22 kaito（夜）「旗だけ浮いてることもある」：背の指物を外すのは army_combat の討ち取り（kill）だけで、戦ごとの討ち取り・焼いた動きの倒れ・担がれた後の息絶えでは
//   体の根（mesh）に付いたまま残った。骨の人・焼いた動きで描く兵は根が立ったまま体だけ倒れるので、背の高さに旗だけが立って浮いた（稲葉山 90 秒で十四本）。
//   倒れた・深手の兵は、どの道でも背の旗を外す（地に残す旗は fallenKit が別に置く）。?k1222flag=0 で前
const UKIHATA = typeof location === 'undefined' || !/[?&]k1222flag=0(&|$)/.test(location.search);
const SUBERI = typeof location === 'undefined' || !/[?&]suberi=0(&|$)/.test(location.search);
const AIDW_OFF = typeof location !== 'undefined' && /[?&]k1225aidw=0(&|$)/.test(location.search);   // 12/25 越前：助け手だけが置き直された時、担がれた者が一息で飛ぶ（moveAid）
const K744YARI = typeof location === 'undefined' || !/[?&]k744yari=0(&|$)/.test(location.search);   // K744 群れ：行進の長柄を人ごとに傾け歩みで揺らす（12/05 iMac 群れの係）
// K744 群れ：立てて運ぶ槍の人ごとの傾き（前へ約6〜18°・左右 ±6°）と、歩く者の自分の歩みの拍子での揺れ（一足ごとに前後・一歩みで左右）。
//   長柄（立てて運ぶ所）と槍衾でない徒歩の槍・槍衾の組の歩き（K490 の続き）で同じ物を使う。返す入れ物は使い回す
const _cs = { lean: 0, side: 0 };
function carrySway(u) {
  const r1 = (u.id * 0.3719) % 1, r2 = (u.id * 0.5813) % 1;
  let lean = -1.26 - r1 * 0.2, side = (r2 - 0.5) * 0.2;
  const mv = reduceMotion() ? 0 : clamp01(((u.moving || 0) - 0.2) / 0.8);
  if (mv > 0) {
    const ph = u.human && Number.isFinite(u.human.gaitPhase) ? u.human.gaitPhase * Math.PI * 2 : (u.anim || 0);
    lean += Math.sin(ph * 2 + r1 * 2) * 0.03 * mv;
    side += Math.sin(ph + r2 * 2) * 0.045 * mv;
  }
  _cs.lean = lean; _cs.side = side; return _cs;
}
const K682POOL_BLUNT = new Set(['charge', 'blunt', 'ram', 'rock', 'trample', 'slam', 'butt', 'fall']);
import { angleDiff, DEATH_END, thrustOut, clamp01, SW_POSE, SW_HASSO, SW_JODAN, RELOAD, GUN_POSE, GUN_KNEEL_AIM, BOW_POSE, _nk, _dUp, _dN, _dQ, _dI } from './units.js';
import { IDLE, muddyFlag } from './units_flags.js';
import { TYPES } from './units_data.js';
import * as THREE from 'three';
const K1225WS = !(typeof location !== 'undefined' && /[?&]k1225ws=0(&|$)/.test(location.search));   // 水の中の長柄を寝かせて運ぶ（poseSpear・def.wadeSpearLow の戦だけ）
const SLOPE49 = !(typeof location !== 'undefined' && /[?&]k49slope=0/.test(location.search));
const AAA23 = typeof location === 'undefined' || !/[?&]aaa23=0/.test(location.search);   // motion_aaa 23 弓兵が箙から矢を取る（poseBow・bowTakeArrow）。?aaa23=0 で前
// 12/4 youken A7・motion_aaa 21「刀兵：納刀状態・抜刀」kaito2 毎時：前は刀の兵が戦の初めから終わりまで抜き身を下げて歩いていた。
//   四秒戦わずにいた徒歩の刀の兵は、右手を左の腰の柄へ運んで刀を鞘に納め（手の刀を隠す・腰の刀はそのまま）、空いた右手を脇へ下ろす。
//   敵が来る（構える・打つ・受ける・打たれる）と、右手を柄へ運んで（0.16 秒）抜き、そのまま構えへ振り出す。逃げる兵・馬上・本人・名のある武将（采配）は今のまま。?aaa21=0 で前
const AAA21 = typeof location === 'undefined' || !/[?&]aaa21=0/.test(location.search);
const GUNR1208 = !(typeof location !== 'undefined' && /[?&]gunr1208=0\b/.test(location.search));
// 12/11 kaito_play_1211 の3「鉄砲隊が何もないのに構えている」：狙う相手（u.target）を持つだけで、百m を越えて霧の向こうの敵にも筒を胸の前へ立てて構えていた。
//   構える（ready）のは、狙う相手が届き＋十m の内にいる時か、三十m の内に敵が来て身構えた（idl.low）時だけ。それより遠い・城や柵だけの時は担いで待つ。
//   放つ・込め・火縄・雨よけ・勝鬨の姿と、撃つ時計・届き・威力には触れない（姿だけ）。本人は前のまま。?k1211_3=0 で前
const GUNIDLE1211 = !(typeof location !== 'undefined' && /[?&]k1211_3=0\b/.test(location.search));
// 12/21 K1264：撃つ姿を止めて撮る確かめ用の旗（?gunpose=aim で全ての鉄砲が狙いの姿のまま。遊びには使わない）
const GUNPOSE_DBG = typeof location !== 'undefined' && /[?&]gunpose=aim\b/.test(location.search);
const SAYA_OLD = typeof location !== 'undefined' && /[?&]saya1208=0\b/.test(location.search);
const BAKESAYA_OLD = typeof location !== 'undefined' && /[?&]bakesaya=0\b/.test(location.search);
const SAYA_HILT = [-0.1, 0.98, 0.2, 1.1, -0.6, 0];
// 12/27 walk1227（docs/specs/walk_mocap_1227.md）：戦っていない刀の兵・武将の「下げ刀」（units.js SWK.sage＝手首が腰より 15cm 上・前へ 25cm・肘 95°）は、
//   肘を曲げて刀を胸の前に浮かせた「物を抱えた」姿に見えた。右腕を下ろして刀を体の横に提げ（手首は腿の付け根の高さ・切っ先は前の下）、歩みに合わせて小さく振る。?walk1227=1 の時だけ
const WALK1227 = flag1227('walk1227');
const SAGE27 = [0.25, 0.8, 0.05, 0.8, 0, 0];
// 12/24 F12（?f12near=1・既定は切・全ての画面）：kaito の嫌う「近くで得物が消える」。納める時に刀を隠さず、柄を握る手（SAYA_HILT）のまま今ある刀を腰の位置に保つ（新しい形は作らない）。戦いに戻れば抜く姿へ戻る
const F12SAYA_Q = typeof location !== 'undefined' && /[?&]f12near=1(&|$)/.test(location.search);
const f12SayaOn = () => F12SAYA_Q || !!(globalThis.__apx && globalThis.__apx.f12near);   // 左の腰の柄を握る手（刃は前の下へ＝鞘から抜き出す向き）
// 返す値：0＝抜いて普通の構え・1＝柄へ手を運ぶ（抜く・納める途中）・2＝納める途中の柄・3＝納めて手は脇（P は下げ刀のまま・刀は隠す）
function sayaPose(u, dt, engaged, a, sw) {
  // 12/08 kaito（杭瀬川「近くの兵が皆手ぶらで腕を前に出している」）：VAT の動きを焼く作り物の兵（u.bakeRig）は、焼く組を行軍（marching）にするので待ち・歩きの間に刀を納め、
  //   見えない刀を大きさ 0 で焼いていた（crowd_vat.js capture の F12）。携帯で本人の周り 2〜10m の侍は VAT で描くので、構えた手に刀が無い姿になった。焼く兵は納めない。?bakesaya=0 で前
  const ok = !u.isPlayer && !u.mounted && !u.noWpn && !u.fleeing && u.wpn && !(u.human && u.human.cmdHid) && !(u.bakeRig && !BAKESAYA_OLD)
    && (u.sayaIn || u.look?.saya)   // 腰に鞘を差す兵だけ（units.js look.saya：侍・武将・騎馬・供回り）
    // 12/08 kaito「近づくと兵が槍とか刀とか持ってない感じ」：静かな四秒で刀を納め、近くの侍が手ぶらに見えた。戦の中は抜いたまま（平時の組と行軍の列だけ納める。?saya1208=0 で前）
    && (SAYA_OLD || !!(u.group && (u.group.peaceful || u.group.civ || u.group.people || u.group.marching || u.group.march)));   // 要件書 7（docs/kaito_motion_1206.md）：行軍は納刀で歩く・戦う組は抜いたまま
  if (!ok) { if (u.sayaIn) { u.sayaIn = false; if (u.wpn && !u.noWpn) u.wpn.visible = true; } u.sayaPh = 0; return 0; }
  const fight = engaged || a || sw || u.hit || u.stagger > 0 || u.guard || u.guardFlash > 0 || u.guarding > 0 || u.contactCover > 0.05 || u.cheer > 0;
  u.sayaCalm = fight ? 0 : (u.sayaCalm || 0) + dt;
  if (u.sayaPh) {
    u.sayaT += dt;
    if (u.sayaPh === 'hold') { if (fight || !f12SayaOn()) { u.sayaPh = 0; return 0; } return 2; }   // 12/24 F12：腰で柄を握ったまま（刀は見せたまま）
    if (u.sayaPh === 'draw') {
      if (u.sayaT < 0.16) return 1;
      if (u.sayaIn) { u.sayaIn = false; u.wpn.visible = true; }
      if (u.sayaT > 0.5) u.sayaPh = 0;
      return 0;
    }
    // 納める：柄の所まで刀を運び（0.45 秒）、鞘へ入れて手を離す
    if (fight) { u.sayaPh = 0; return 0; }
    if (u.sayaT < 0.45) return 2;
    if (f12SayaOn()) { u.sayaPh = 'hold'; return 2; }
    u.sayaIn = true; u.wpn.visible = false; u.sayaPh = 0;
    return 3;
  }
  if (u.sayaIn) {
    if (fight) { u.sayaPh = 'draw'; u.sayaT = 0; return 1; }
    u.wpn.visible = false;
    return 3;
  }
  // 人ごとに納める間合いを少しずらす（隊が一斉に納めない）
  if (u.sayaCalm > 4 + ((u.id * 0.618) % 1) * 2.5) { u.sayaPh = 'noto'; u.sayaT = 0; return 2; }
  return 0;
}
const _tk0 = new THREE.Vector3(), _tk1 = new THREE.Vector3(), _tk2 = new THREE.Vector3(), _tk3 = new THREE.Vector3(), _tkd = new THREE.Vector3(), _tkd0 = new THREE.Vector3(), _tkd1 = new THREE.Vector3();
const _tkz = new THREE.Vector3(0, 0, 1), _tkM = new THREE.Matrix4(), _tkq = new THREE.Quaternion();
const _poolW = new THREE.Vector3();   // 血だまりの置き場（胴の場所）を測る使い回し
import { S as SET, reduceMotion, MEM_TIGHT } from './settings.js';
// 12/27 軽くする28案の4 の残り「手足と得物の構え（animate）を近さで間引く」（一の組・docs/specs/gouri_light_1227.md の 4 の下・?root1227=1 の陰・切るのは ?gouri4=0）：
//   携帯で 18m より先の斬り合う兵の手足と得物の構えは、前から「近い段の次の段（qualityTier 1）だけ二コマに一度」だった。遠い段（qualityTier 2）の斬り合う兵は毎コマのまま残っていた穴を塞ぐ：
//   遠い段も 18m より先は二コマに一度（一秒 15 回）、カメラから 60m より先は四コマに一度（一秒 8 回）。体の位置と向きは毎コマ。打たれた・よろけ・倒れる途中・名のある者・本人・自分の組・武将・騎馬の突きは前のまま。
const GOURI4A = typeof location !== 'undefined' && /[?&]root1227=1(&|$)/.test(location.search) && !/[?&]gouri4=0(&|$)/.test(location.search);
function gouri4aTier(u) { return u.qualityTier === 1 || GOURI4A && u.qualityTier > 1 && u.type !== 'busho' && !(u.mounted && u.charging); }
function gouri4aSkip(frameNo, u) {
  if (GOURI4A && u.camD > 60 && u.type !== 'busho' && !(u.mounted && u.charging)) return ((frameNo + u.id) & 3) !== 0 && (u.qualityAnimDt || 0) < 0.2;
  return ((frameNo + u.id) & 1) === 1 && (u.qualityAnimDt || 0) < 0.12;
}
import { yariHolds } from './army_morale.js';
import { markArmor, syncArmorWear } from './armor_wear.js';
import { groundAt } from './floors.js';
import { MOCAP, tiltAt, dieClock, pickDeath, pickLying, restStand } from './mocap_data.js';
import { WIND_STATE } from './world.js';
import { visRnd } from './f12_rng.js';
import { M1227, flag1227, GUN_KOME, M1227STAT, SPEAR_TATE } from './motion1227.js';
let _f92lt = -1;
const F92GRIP_G = flag1227('f92grip'); const _f92w = new THREE.Vector3();   // 12/28 旗は束の一か所（motion1227.js BUNDLE）を読む
const F92NERAI = flag1227('f92nerai'); const _f92v = new THREE.Vector3();
// 12/18 F18：?f18split=1 で animateBody の代わりに同じ中身を五つに分けた animateBodyS を使う（既定は切・docs/status/f18_anim_1218.md）
const F18SPLIT = typeof location !== 'undefined' && /[?&](f18split|f88gc)=1(&|$)/.test(location.search);
// 12/26 クラウド⑱（kaito 12/25「映っている兵が近づくと消える」は一切禁止）：手負いを担いで十m 運ぶと、画面に映ったままその場で消えていた（八王子で本人のカメラから 8m）。
//   助け手が画面の外へ出るまで担いで歩き続け、出てから外す（救う・数え方は同じ）。?k1226aid=0 で前
const AID_SEEN = typeof location === 'undefined' || !/[?&]k1226aid=0(&|$)/.test(location.search);
const aidUnseen = (h) => h.offscreen !== false || h.camD > 150;
const CARRY_HIDE = typeof location === 'undefined' || !/[?&]carryhide=0/.test(location.search);
// 12/19 F58（1.11「槍が手から浮く」残り・雑賀 38 秒）：手負いの助け手に決まったコマは、得物を隠す所（下の CARRY_HIDE の行＝その兵の動きを付ける時）をもう通り過ぎている事があり、
//   そのコマだけ体は引きずりの形・槍は胸の高さに見えたまま（手から 0.28m）で描かれた。助け手に決めたその場で隠す。既定は切（?f58drag=1 で入れる）
const F58_DRAG = typeof location !== 'undefined' && /[?&]f58drag=1\b/.test(location.search);
// 11/21 K564：Math.hypot は平方根の十倍遅い（箕作で一更新に三万五千回）。よく通る所は二つの数の平方根で同じ距離を出す
const hyp2 = (a, b) => Math.sqrt(a * a + b * b);
const K1212A4 = !/[?&]k1212a4=0(&|$)/.test(globalThis.location?.search || '');

// 風の一吹きは風上から風下へ野を渡る。指物・槍の林・幟が、隣どうし同じ吹きで揃って動く（0〜1.6 ほど）。
function gustAt(army, x, z) {
  const along = x * WIND_STATE.dirX + z * WIND_STATE.dirZ, t = army.time;
  const w = Math.sin(t * 1.1 - along * 0.09) * 0.65 + Math.sin(t * 2.3 - along * 0.17 + 1.3) * 0.35;
  return Math.max(0, w) * Math.min(1.6, 0.5 + (WIND_STATE.gust ?? 1) * 0.5);
}

// 士気や退路の判断は変えず、崩れた小勢の帰城にも逃げる姿を使う。
// 馬印・幟の傾き（x の回り。前＝＋）：進む・退く・頭を失う・乱れ・潰走を竿の傾きだけで見せる
function umaLean(u, time) {
  const g = u.group;
  if (!g) return 0;
  if (u.fleeing || g.routed || g.brokenWithdrawalPose) return -0.75;
  let a = g.order === 'retreat' ? -0.2 : (g.order === 'attack' || g.order === 'assault' || g.order === 'move' || g.marching) ? 0.12 : 0;
  const h = g.leader || g._head, I = g.integrity ?? 100;
  const shaken = (h && h !== u && (!h.alive || h.fleeing) ? 0.6 : 0) + (I < 60 ? (60 - I) / 60 : 0);
  if (shaken > 0) a -= 0.12 * Math.min(1, shaken) - (reduceMotion() ? 0 : Math.sin(time * 2.3 + u.id) * 0.16 * Math.min(1, shaken));
  return a;
}
function routedPose(g) { return g && (g.routed || g.brokenWithdrawalPose); }

// 姿は一人ずつ計算して手へ写すので、一時の目当ては全員で使い回せる。
// 残心で同じ配列を入力と出力にしても、各成分を独立に計算する。
const ramArmPoint = new THREE.Vector3();
const _mcQ = new THREE.Quaternion();   // 録った倒れの根元の回り（使い回し）
const swordPose = [0, 0, 0, 0, 0, 0], bowPose = [0, 0, 0, 0, 0];
// 判定が返った振りの時刻を攻め手・受け手で共用する。技の予定打点と実際の接触を混同しない。
function contactAfter(swing) {
  if (swing.res !== 'block' && swing.res !== 'armor') return -1;
  if (swing.poseContactAt === undefined) swing.poseContactAt = swing.t;
  return swing.t - swing.poseContactAt;
}
// 同じ刻みで動く兵の減衰係数は共用する。姿勢を間引いた兵の刻みにも正確に合わせる。
let contactDt = -1, contactFast = 0, contactSlow = 0, contactParry = 0;
// 肩避けは二人まで分かれば構えが決まる。全兵で同じ関数を使い、探す間だけ兵を渡す。
function spearLaneVisit(other, u) {
  const lane = u._spearLane;
  if (other === u || other === u.target || other === u.poseTarget ||
      !other.alive || other.isStruct || Math.abs(other.pos.y - u.pos.y) > (other.mounted ? 1.5 : .85)) return;
  const dx = other.pos.x - u.pos.x, dz = other.pos.z - u.pos.z;
  const ahead = dx * lane.sin + dz * lane.cos;
  // 横に並ぶ肩も柄に触れる。本人は上で除外済みなので、手元の帯を空白にしない。
  // 馬は中心だけでなく、首から尻までの長さを含めて柄を避ける。
  const bodyLength = other.mounted ? 1.45 : .3;
  if (ahead + bodyLength <= -lane.back || ahead - bodyLength >= lane.length) return;
  const side = Math.abs(dx * lane.cos - dz * lane.sin - lane.handX);
  if (side < (other.mounted ? 1.15 : .6)) {
    if (ahead - bodyLength < .25) lane.rearBlocked = true;
    // 敵の肩は脅威であって味方の背ではない。接敵線で全員が槍を立てるのを防ぐ。
    if (ahead + bodyLength >= .25 && other.team === u.team) { lane.blocked = true; lane.obstacles = Math.min(2, lane.obstacles + 1); if (side < (other.mounted ? .8 : .34)) lane.direct = true; }
  }
}
// 回した長方形が触れる升だけを調べる。前の二人と背後が分かれば残りは同じ構えになる。
const _f94p = new Float32Array(9), _f94s = new Float32Array(3), _f94k = new Float32Array(3); const _f94v = new THREE.Vector3();   // 12/27 F94：胴の芯の測りの作業場（毎コマ new しない）
function scanSpearLane(army, u, center, half, width) {
  const lane = u._spearLane, cell = army.cell;
  const x = u.pos.x + lane.sin * center, z = u.pos.z + lane.cos * center;
  const sn = Math.abs(lane.sin), cs = Math.abs(lane.cos);
  const rx = sn * half + cs * width, rz = cs * half + sn * width;
  const x0 = Math.max(army.gridX0, Math.floor((x - rx) / cell));
  const x1 = Math.min(army.gridX1, Math.floor((x + rx) / cell));
  const z0 = Math.max(army.gridZ0, Math.floor((z - rz) / cell));
  const z1 = Math.min(army.gridZ1, Math.floor((z + rz) / cell));
  const L = army.gList, start = army.gStart;
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    const q = army.gridCell(i, j);
    if (q < 0) continue;
    for (let k = start[q], end = start[q + 1]; k < end; k++) {
      spearLaneVisit(L[k], u);
      if (lane.obstacles >= 2 && lane.rearBlocked) return;
    }
  }
}
// 隊列の参照がない乱戦でも、目の前の味方の受けを後ろの姿へ渡す。
// 近い兵だけ短く覚える。探索の関数と作業場所は全員で共用する。
let braceArmy, braceUnit, braceBest, braceSin, braceCos;
// 後列が支えるのは、同じ向きで実際に目の前に立つ味方だけ。
// 崩れた肩や脇へ抜けた兵の古い参照は、次の探索を待たずにほどく。
function braceSupport(u, o) {
  if (!o?.alive || o.team !== u.team || o.dying || o.fleeing || routedPose(o.group)
    || o.downed || o.woundOut || o.gone || o.dragging || o.dodging || o.climb || o.mounted
    || Math.abs(o.pos.y - u.pos.y) > 0.6) return false;
  const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z;
  const sx = Math.sin(u.heading), sz = Math.cos(u.heading), ahead = dx * sx + dz * sz;
  return ahead > 0.35 && ahead < 2.2 && Math.abs(dx * sz - dz * sx) < 0.75
    && Math.cos(o.heading - u.heading) >= 0.5;
}
// 振り抜いた相手が倒れたら、今いる敵へ肩の備えをつなぐ。
// 攻撃先は変更せず、既存の四つの参照だけを読む。
function braceFoe(u) {
  if (!u) return null;
  for (let i = 0; i < 4; i++) {
    const t = i === 0 ? u.swing?.target : i === 1 ? u.atk?.target : i === 2 ? u.target : u.poseTarget;
    if (t?.pos && t.alive && t.team !== u.team && !t.isStruct && !t.dying && !t.gone &&
      !t.noTarget && !t.downed && !t.woundOut && !t.fleeing && !routedPose(t.group)) return t;
  }
  return null;
}
function braceVisit(o) {
  const u = braceUnit;
  if (o === u || !o.alive || o.dying || o.fleeing || o.mounted || o.isPlayer || o.team !== u.team
    || Math.abs(o.pos.y - u.pos.y) > 0.6) return;
  const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d2 = dx * dx + dz * dz;
  if (d2 >= braceBest || dx * braceSin + dz * braceCos < Math.sqrt(d2) * 0.35) return;
  if (braceArmy.world.def.contactBraceObstacles && !braceSupport(u, o)) return;
  const t = braceArmy.world.def.contactBraceObstacles ? braceFoe(o)
    : o.swing?.target || o.atk?.target || o.target || o.poseTarget;
  if (!t?.alive || t.isStruct || t.team === u.team
    || braceArmy.distTo(o, t) > Math.min(5.4, (o.reach || 2) + 1)
    || braceArmy.wallBetween(u.pos, -1, o.pos)) return;
  braceBest = d2; u._poseFront = o;
}
function braceFront(army, u) {
  if (!army.world.def.livingSpearHedge || u.isPlayer || u.mounted || u.fleeing || u.downed
    || u.camD > 28 || u.moving > 1.2) return null;
  if (!(u._poseFrontAt > army.time)) {
    u._poseFrontAt = army.time + 0.35 + u.id % 4 * 0.03; u._poseFront = null;
    braceArmy = army; braceUnit = u; braceBest = 7.84;
    braceSin = Math.sin(u.heading); braceCos = Math.cos(u.heading);
    army.forNear(u.pos.x, u.pos.z, 2.8, braceVisit);
    braceArmy = braceUnit = null;
  }
  const f = u._poseFront;
  if (army.world.def.contactBraceObstacles && !braceSupport(u, f)) return null;
  return f?.alive && !f.fleeing && army.distTo(u, f) < 1.8 ? f : null;
}
// 斬撃の見た目だけを三種追加する。怯む時間・押される位置・当たりは変えない。
// 11/19 K168：槍の穂先・石突と幟の竿が建物・石垣の箱へ刺さらない。壁の際（4.5m 内）にいる時だけ、刺さる間は手の傾きを立てる向きへ寄せる
const _wT = new THREE.Vector3(), _wB = new THREE.Vector3();
// 箱を 8m の升に分けて持つ。追加された箱だけ登録し、作り直しにも升の配列を使い回す。
const F41GF_W = typeof location !== 'undefined' && /[?&]f41gf=1(&|$)/.test(location.search);   // 12/27 F76：?f76gc からは外した（目の前の関所の b）   // 12/25 F41：wallNear を囲みの写しで選ぶ
function wallGrid(army) {
  const S = army.solids;
  const G = army._wpnGrid || (army._wpnGrid = { src: null, n: 0, built: 0, at: null, m: new Map(), refs: [], bounds: [], pool: [], used: 0, near: [], mi: new Map(), ipool: [], iused: 0, fb: null, mv: null });
  if (G.src !== S || G.n !== S.length) {
    let append = G.src === S && G.n <= S.length;
    if (append) for (let i = 0; i < G.built; i++) {
      const w = S[i], b = i * 5, B = G.bounds;
      if (G.refs[i] !== w || B[b] !== w.x0 || B[b + 1] !== w.x1 || B[b + 2] !== w.z0 || B[b + 3] !== w.z1 || B[b + 4] !== !!w.playerOnly) { append = false; break; }
    }
    if (!append) {
      G.m.clear();
      for (let i = 0; i < G.used; i++) G.pool[i].length = 0;
      if (G.mi) { G.mi.clear(); for (let i = 0; i < G.iused; i++) G.ipool[i].length = 0; G.iused = 0; }
      G.used = G.built = 0; G.refs.length = G.bounds.length = 0;
    }
    G.src = S; G.n = S.length;
  }
  // 初回・作り直し・大量追加も一コマ三十二箱まで。未登録の箱は wallNear が直接見る。
  // 同じコマの全兵で予算を共有し、壁際へ集まっても索引づくりを重ねない。
  if (G.built >= S.length || (G.at === army.time && !G.all)) return G;
  G.at = army.time;
  const m = G.m;
  const end = G.all ? S.length : Math.min(S.length, G.built + 32);   // G.all：札の裏で一度に作り切る（f41WallGridAll）
  for (let at = G.built; at < end; at++) {
    const w = S[at]; G.refs[at] = w;
    const b = at * 5, B = G.bounds;
    B[b] = w.x0; B[b + 1] = w.x1; B[b + 2] = w.z0; B[b + 3] = w.z1; B[b + 4] = !!w.playerOnly;
    if (w.playerOnly || w.nat) continue;   // 12/18 野の岩・木の幹（nature_solids.js）で槍を傾けない（前と同じ）
    if (F41GF_W) {   // 12/25 F41：囲みの写し（動く戸＝ax を持つ物は印を付けて毎回生の値を読む）
      if (!G.fb || G.fb.length < (at + 1) * 4) { const nb = new Float64Array(Math.max(256, (at + 1) * 8)); if (G.fb) nb.set(G.fb); G.fb = nb; const nd = new Uint8Array(nb.length / 4); if (G.mv) nd.set(G.mv); G.mv = nd; }
      G.fb[at * 4] = w.x0; G.fb[at * 4 + 1] = w.x1; G.fb[at * 4 + 2] = w.z0; G.fb[at * 4 + 3] = w.z1; G.mv[at] = w.ax !== undefined ? 1 : 0;
    }
    for (let i = Math.floor((w.x0 - 4.5) / 8); i <= Math.floor((w.x1 + 4.5) / 8); i++)
      for (let j = Math.floor((w.z0 - 4.5) / 8); j <= Math.floor((w.z1 + 4.5) / 8); j++) {
        const k = i * 65536 + j; let a = m.get(k);
        if (!a) { a = G.pool[G.used] || (G.pool[G.used] = []); G.used++; m.set(k, a); }
        a.push(w);
        if (F41GF_W) { let ai = G.mi.get(k); if (!ai) { ai = G.ipool[G.iused] || (G.ipool[G.iused] = []); G.iused++; G.mi.set(k, ai); } ai.push(at); }
      }
  }
  G.built = end;
  return G;
}
// 12/25 F41（?f41gf=1・既定は切）：比叡山（壁 約 9,900）は一コマ 32 箱ずつ升へ入れるので全部入るまで約 15 秒かかり、その間 wallNear が兵ごとに
//   未登録の壁を全部なめて（形が 25 通りの w.x0… を読む度に V8 が数の箱を作る）開戦 3 秒で約 100MB を作り捨てていた。読み込みの札の裏で升を一度に作り切る（選ぶ壁は同じ）
const DROP1227 = typeof location !== 'undefined' && /[?&]death1227=1(&|$)/.test(location.search);   // 12/28 自動の目 十四回目（稲生 60 秒・倒れた兵の槍が空へ立つ）
export function f41WallGridAll(army) { if (!F41GF_W || !army?.solids?.length) return 0; const G = wallGrid(army); G.all = true; try { wallGrid(army); } finally { G.all = false; } return G.built; }
function wallNear(army, u) {
  const G = wallGrid(army), near = G.near;
  // この候補は直後の穂先・石突の確認で読み切る。兵ごとに配列を作り捨てない。
  near.length = 0;
  if (F41GF_W && G.fb) {
    // 12/25 F41（?f41gf=1・既定は切）：比叡山の開戦 3 秒の割り当ての二位（wallNear 98〜109MB）は、形が 25 通りある壁の w.x0・x1・z0・z1 を読む度に
    //   V8 が数の箱を作っていた（collision_grid.js の 12/01 の注と同じ癖）。升に入れた時の囲みの写し（Float64Array）で選ぶ。動く戸（ax を持つ物）は前と同じく生の値で選ぶ。
    //   候補・順は前と同じ（window.__f41gfchk で前の選び方と毎回比べられる）
    const k = Math.floor(u.pos.x / 8) * 65536 + Math.floor(u.pos.z / 8), a = G.m.get(k), ai = G.mi.get(k), FB = G.fb, MV = G.mv, px = u.pos.x, pz = u.pos.z;
    if (a && ai) for (let n = 0; n < ai.length; n++) {
      const at = ai[n], b = at * 4;
      if (MV[at]) { const w = a[n]; if (px < w.x0 - 4.5 || px > w.x1 + 4.5 || pz < w.z0 - 4.5 || pz > w.z1 + 4.5) continue; near.push(w); continue; }
      if (px < FB[b] - 4.5 || px > FB[b + 1] + 4.5 || pz < FB[b + 2] - 4.5 || pz > FB[b + 3] + 4.5) continue;
      near.push(a[n]);
    }
    for (let i = G.built; i < army.solids.length; i++) {
      const w = army.solids[i];
      if (w.playerOnly || w.nat || u.pos.x < w.x0 - 4.5 || u.pos.x > w.x1 + 4.5 || u.pos.z < w.z0 - 4.5 || u.pos.z > w.z1 + 4.5) continue;
      near.push(w);
    }
    if (typeof window !== 'undefined' && window.__f41gfchk) {   // 確かめ：前の選び方と比べる
      const C = window.__f41gfchk, old = []; const a0 = G.m.get(k);
      if (a0) for (const w of a0) { if (u.pos.x < w.x0 - 4.5 || u.pos.x > w.x1 + 4.5 || u.pos.z < w.z0 - 4.5 || u.pos.z > w.z1 + 4.5) continue; old.push(w); }
      for (let i = G.built; i < army.solids.length; i++) { const w = army.solids[i]; if (w.playerOnly || w.nat || u.pos.x < w.x0 - 4.5 || u.pos.x > w.x1 + 4.5 || u.pos.z < w.z0 - 4.5 || u.pos.z > w.z1 + 4.5) continue; old.push(w); }
      C.n = (C.n || 0) + 1; if (old.length !== near.length || old.some((w, i) => w !== near[i])) C.bad = (C.bad || 0) + 1;
    }
    return near.length ? near : null;
  }
  const a = G.m.get(Math.floor(u.pos.x / 8) * 65536 + Math.floor(u.pos.z / 8));
  if (a) for (const w of a) {
    if (u.pos.x < w.x0 - 4.5 || u.pos.x > w.x1 + 4.5 || u.pos.z < w.z0 - 4.5 || u.pos.z > w.z1 + 4.5) continue;
    near.push(w);
  }
  for (let i = G.built; i < army.solids.length; i++) {
    const w = army.solids[i];
    if (w.playerOnly || w.nat || u.pos.x < w.x0 - 4.5 || u.pos.x > w.x1 + 4.5 || u.pos.z < w.z0 - 4.5 || u.pos.z > w.z1 + 4.5) continue;
    near.push(w);
  }
  return near.length ? near : null;
}
function inWallBox(army, list, p) {
  for (const w of list) {
    if (p.x < w.x0 || p.x > w.x1 || p.z < w.z0 || p.z > w.z1) continue;
    if (w.struct && (!w.struct.alive || w.struct.opened)) continue;
    const g = army.world?.heightAt ? army.world.heightAt(w.x, w.z) : 0;
    if (p.y > (w.yTop ?? g + 5.5) - 0.1 || (w.yBot != null && p.y < w.yBot + 0.1)) continue;
    if (w.k === 'r') { const dx = p.x - w.x, dz = p.z - w.z; if (Math.abs(dx * w.c - dz * w.s) < w.hw - 0.1 && Math.abs(dx * w.s + dz * w.c) < w.hd - 0.1) return true; }
    else if (w.k === 'c' && hyp(p.x - w.x, p.z - w.z) < w.r - 0.1) return true;
  }
  return false;
}
function wpnStabs(army, list, u, d) {
  u.wpn.updateWorldMatrix(true, false);
  _wT.set(0, d.tip, 0); u.wpn.localToWorld(_wT);
  if (inWallBox(army, list, _wT)) return true;
  if (!d.butt) return false;
  _wB.set(0, d.butt, 0); u.wpn.localToWorld(_wB);
  return inWallBox(army, list, _wB);
}
function keepWeaponOutOfWalls(army, u) {
  const d = u.wpn?.userData;
  if (!d?.tip || !u.hand || u.wpn.visible === false || !u.mesh || u.mesh.visible === false || !army.solids?.length || u.climb || u.dragging) { u._wpnFix = 0; return; }
  const h = u.hand.rotation, x0 = h.x, z0 = h.z, t = army.time || 0;
  // 重さ：測り直しは 0.25 秒に一度（兵ごとにずらす）。間のコマは前に決めた寄せの割合をそのまま掛ける
  if (u._wpnFixT == null || t - u._wpnFixT > 0.25 || t < u._wpnFixT) {
    u._wpnFixT = t - ((u.id | 0) % 8) * 0.01;
    u._wpnFix = 0;
    const list = wallNear(army, u);
    if (list && wpnStabs(army, list, u, d)) {
      u._wpnFix = 1;
      for (let i = 0; i < 2; i++) { const f = i === 0 ? 0.35 : 0.65; h.x = x0 * (1 - f); h.z = z0 * (1 - f); if (!wpnStabs(army, list, u, d)) { u._wpnFix = f; break; } }
    }
  }
  const f = u._wpnFix || 0;
  h.x = x0 * (1 - f); h.z = z0 * (1 - f);
}

// 攻撃後の戻り（kaito 12/03 youken A7・docs/specs/motion_aaa.md 44）：突き・斬りの終わりで構えへ一度に戻さない。
//   ①体が前へ流れる（外れた一撃ほど深く・長い突きは大きく）②得物を引く（手は poseSpear/poseSword の繰り込み・残心のまま）
//   ③足を戻す（踏み込んだ前足と腰の沈みは胴より遅れて戻る）④次の構え。攻撃の時計・間合い・当たりには触れない。?a44=0 で前
const A44 = typeof location === 'undefined' || !/[?&]a44=0(&|$)/.test(location.search);
// 一振りに一度だけ：戻りの長さ R（秒）と流れの深さ F を、得物・突きの型・当たり方で決める
function rcvForm(u, s, wpn) {
  const tc = wpn === 'spear' ? thrustClass(u, s) : 'mid';
  let R = wpn === 'sword' ? 0.55 : tc === 'long' ? 0.8 : tc === 'near' || tc === 'fusuma' ? 0.38 : 0.6;
  let F = s.res === 'miss' || !s.res ? 0.45 : s.res === 'hit' ? 0.2 : s.res === 'armor' ? 0.1 : 0;
  if (tc === 'long') F *= 1.4; else if (tc === 'fusuma') F *= 0.4;
  if (s.res === 'miss' || !s.res) R += 0.12;
  return { R, F };
}
// 戻りの今の [胴の流れ, 足の踏み込み]：胴は終わりで一度前へ流れてから戻り（R の 15〜60%）、足は遅れて戻る（45〜100%）
const _sm = (x) => x * x * (3 - 2 * x);
function rcvAt(rc) {
  const x = rc.ta / rc.R;
  const body = rc.rise * (1 + rc.F * Math.sin(clamp01(x / 0.3) * Math.PI)) * (1 - _sm(clamp01((x - 0.15) / 0.45)));
  const foot = rc.rise * (1 - _sm(clamp01((x - 0.45) / 0.55)));
  return [body, foot];
}

// 12/31 Kaito 動き（kaito「槍の構え方、弓と鉄砲の構え方、馬上槍、刀さばき…諸々直してって言ったよね」写真 tano_kamae_1231・紙 docs/specs/kamae_1231.md）：槍は、柄の通り道の横 60cm 内に味方の肩が有るだけで「混み」と見て、
//   突く間・溜める間・目の前の敵と向き合う間も柄を真上近くへ立てていた（田野 100〜250 秒：突く・溜める・6m 内で向き合う徒歩の槍 176 例のうち 98 例が 45 度超）。
//   戦う間（溜め・突き・四歩半の内の相手と向き合う）は、味方の胴が柄の筋の真ん中（横 34cm 内）に居る時だけを混みと数え、その時も真上へ立てず前の者の頭越しに突く。待つ・運ぶ間の立て槍は前のまま。?kamae=0 で前
const KAMAE = typeof location === 'undefined' || !/[?&]kamae=0(&|$)/.test(location.search);
const YARI1206 = typeof location === 'undefined' || !/[?&]yari1206=0(&|$)/.test(location.search);   // 12/06 kaito 槍を傾けて駆ける
export const K789 = typeof location === 'undefined' || !/[?&]k789=0(&|$)/.test(location.search);
const K789B = typeof location === 'undefined' || !/[?&]k789b=0(&|$)/.test(location.search);   // K789 残り（組討ち・騎射・馬上の引き）。?k789b=0 で前
// 12/18 K365 F56（重さ d11・?f56q=1 で入・既定は切）：animateBody は胴（u.body.rotation）の x・y・z を一人に十度ほど書き足し（= と +=）、脚・脛も二三度ずつ書く。
//   一度書くたびに three が四元数を組み直していた（onRotationChange→setFromEuler・三角関数六つ）。動きの間はその組み直しを止め、
//   animateBody の終わりに、変わった物だけ一度だけ組み直す。四元数は角度の最後の値から組むので、途中で組んだ時の最後の答えと同じ（同じ絵）。
//   途中で行列を作る所（行列の updateMatrix）が来たら、その前に組み直す（下の Object3D の updateMatrix の見張り）。倒れ方・破城槌（行列を読む）の兵は止めない
// 12/27 F72 ?f72ippo=1（既定切）：画面の外で影も落とさない兵（鉄砲・弓は筒先と矢の出所が腕の形に依るので除く）は、熱い時と同じ粗い姿勢の刻みにする（見えない所だけ・画面に入ったコマで追いつく）
const F72IPPO = typeof location !== 'undefined' && /[?&]f72ippo=1(&|$)/.test(location.search);
const F56Q = typeof location !== 'undefined' && /[?&]f56q=1(&|$)/.test(location.search);
let f56On = false, f56Mask = 0, fE0 = null, fE1 = null, fE2 = null, fE3 = null, fE4 = null;
const f56Bit = (e) => e === fE0 ? 1 : e === fE1 ? 2 : e === fE2 ? 4 : e === fE3 ? 8 : e === fE4 ? 16 : 0;
function f56Flush() {
  if (!f56On) return;
  f56On = false;
  const m = f56Mask; f56Mask = 0;
  if (m & 1) fE0._onChangeCallback(); if (m & 2) fE1._onChangeCallback(); if (m & 4) fE2._onChangeCallback(); if (m & 8) fE3._onChangeCallback(); if (m & 16) fE4._onChangeCallback();
  fE0 = fE1 = fE2 = fE3 = fE4 = null;
}
if (F56Q) {
  // units_look.js の「同じ値は組み直さない」書き口と同じ物に、止めている間の印だけを足す（止めていない物・止めていない時は前と同じ）
  const EP = THREE.Euler.prototype;
  Object.defineProperty(EP, 'x', { get() { return this._x; }, set(v) { if (this._x !== v) { this._x = v; if (f56On) { const k = f56Bit(this); if (k) { f56Mask |= k; return; } } this._onChangeCallback(); } }, configurable: true });
  Object.defineProperty(EP, 'y', { get() { return this._y; }, set(v) { if (this._y !== v) { this._y = v; if (f56On) { const k = f56Bit(this); if (k) { f56Mask |= k; return; } } this._onChangeCallback(); } }, configurable: true });
  Object.defineProperty(EP, 'z', { get() { return this._z; }, set(v) { if (this._z !== v) { this._z = v; if (f56On) { const k = f56Bit(this); if (k) { f56Mask |= k; return; } } this._onChangeCallback(); } }, configurable: true });
  EP.__sameSet = 1;   // units_look.js が後から読まれても上書きさせない
  const up = THREE.Object3D.prototype.updateMatrix;
  THREE.Object3D.prototype.updateMatrix = function () { if (f56On) f56Flush(); return up.call(this); };
}
// 組討ちの刀（要件書 6 甲冑戦の詰めた構え）：攻め手は刀を右の腰へ引き寄せて切っ先を下へ（大きく振らない）、受け手は押さえられた右の腕ごと外へ引き出され、崩れると下げる
const KISHA_HAND = -0.75;   // 騎射の弓の手を鞍の上で回す角（兵の根元は裏返しなので負＝乗り手の左。的は馬の左前。army_think.js KISHA_ANG と合わせる。写真 docs/status/k789/anegawa_kisha_ato.jpg）
const KUMI_SW_A = [0.24, 0.98, 0.16, 0.35, 0.05, 0], KUMI_SW_B = [0.36, 1.18, 0.3, -0.15, -0.35, 0], KUMI_SW_B2 = [0.3, 0.85, 0.28, 0.6, 0, 0];   // 12/06 kaito 戦闘動作の要件書（docs/kaito_motion_1206.md）。?k789=0 で前
export function cutReaction(H, id) {
  if (!H || H.res === 'armor' || H.res === 'block' || H.kind === 'kneel' || H.kind === 'flinch' ||
      !(H.wkind === 'kesa' || H.wkind === 'gyaku' || H.wkind === 'yoko' || H.wkind === 'sweep')) return 0;
  return H.cutPose ?? (H.cutPose = (id + Math.round((H.amp ?? 1) * 100)) % 4);
}
function lerpPose(a, b, k, out) {
  for (let i = 0; i < a.length; i++) out[i] = a[i] + (b[i] - a[i]) * k;
  return out;
}
// 12/28（あいみ「刀を振る時に変な動作になる」・手本 殺陣教室サムライブ第9回 胴斬り・斬り上げ）：斬りと斬りの間で、刀が止まったまま手首だけ 0.1 秒で約 150 度回っていた（三連で 14 コマ）。
//   斬り上げは刀を左の腰の脇へ「つ」の字に落としながら刃を返し、斬り上げた後は右の肩の後ろへ流しながら戻す。本人の三太刀目は、形だけ胴斬り（当たりの種類・速さ・間は袈裟のまま）。?k1228kata=0 で前
const KATA1228 = typeof location === 'undefined' || !/[?&]k1228kata=0(&|$)/.test(location.search);
// 12/28（あいみ「刀の振り翳し方もリアルに」・手本 戦国武器甲冑の描き方の本 26〜27 頁・アニメーション作画 Lesson01）：
//   振りかぶりは両の拳を額の上へ、刀身は背の側へ寝かせる（水平から三十度あまり上）。左手は柄頭、右手は鍔元、刃は外。袈裟は右の肩の上から
const FURI_KESA = [0.13, 1.72, 0.12, -2.4, 0.3, -0.3];
const GYAKU_LOAD = [-0.2, 0.98, 0.1, 0.6, -1.9, 2.15], GYAKU_END = [0.3, 1.56, 0.38, -1.15, 0.75, 2.3], GYAKU_BACK = [0.28, 1.5, 0.08, -2.2, -0.45, 1.2];
function swordKind(u, k) {
  if (KATA1228 && k === 'kesa' && u.kata3 && !u.mounted) return 'yoko';
  return u.mounted && (k === 'kesa' || k === 'gyaku' || k === 'yoko' || k === 'kara') ? 'uma' : k;
}
// 剣術に寄せた構えと太刀筋（手の置き所 [x, y, z, 上下, 左右, 刃の向き]。units.js の SW_POSE に足して上書きする。値だけで記憶は増えない）
//   中段：両の拳を臍の前・正中線へ寄せ、切っ先は相手の喉へ
//   真っ向（本人の「から」）：上段へ振りかぶり（柄頭は額の上、切っ先は背へ倒す）、正中線を真っ直ぐ斬り下ろして切っ先を胸の高さで止める
//   八相：柄を右の肩の高さ・頬の脇に立て、刀身を後ろへ倒す。上段：両拳を額の上、切っ先を後ろ斜め上へ
// units.js と互いに読み合うので、初めて使う時に一度だけ作る
let SWK_ = null;
const swk = () => SWK_ || (SWK_ = Object.assign({}, SW_POSE, KATA1228 ? { gyaku0: GYAKU_LOAD, gyaku1: GYAKU_END, kesa0: FURI_KESA } : null, {
  chudan: [0.07, 1.08, 0.34, -0.42, -0.04, 0],
  kara0: KATA1228 ? [0.05, 1.82, 0.12, -2.55, 0, 0] : [0.05, 1.8, 0.08, -2.3, 0, 0], kara1: [0.03, 1.02, 0.56, 0.1, 0, 0],
}));
const KAMAE_FP_RIDE = [0.16, 1.12, 0.38, -0.5, -0.12, 1.2];
const KAMAE_HASSO = [0.2, 1.4, 0.04, -2.0, 0.3, -0.2], KAMAE_JODAN = KATA1228 ? [0.05, 1.8, 0.14, -2.5, 0, 0] : [0.06, 1.74, 0.14, -2.15, 0, 0];

// 形のならし：目当ての値へ、速さを持ったばねで寄せる（臨界の減衰。行き過ぎず、速さが一コマで跳ばない）。
//   一次のならし（x += (目当て − x)·k）は目当てが変わった瞬間に速さが跳ぶので、技のつなぎで手がカクつく。ばねは速さも続く
//   s[k] が値、s['v' + k] が速さ。w が大きいほど速く追う（w=40 で 0.1 秒ほど）。どんな dt でも崩れない解き方
// K675 Sanae：'v' + k の字を呼ぶたびに作っていた（兵ごと・毎コマ一万五千回。JSC は字を作って引き直す）。鍵ごとに一度作って覚える
const VKEY = Object.create(null);
export function spr2(s, k, to, w, dt) {
  const vk = VKEY[k] || (VKEY[k] = 'v' + k), y = s[k] - to, v = s[vk] || 0, e = Math.exp(-w * dt), c = (v + w * y) * dt;
  s[k] = to + (y + c) * e; s[vk] = (v - w * c) * e;
}

// 歩調だけは重い姿勢の更新から離し、間引き中も同じ時計で進める。
function advanceGait(army, u, dt) {
  // 姿勢を間引く前に実際の移動を測る。時計と脚で同じ逃げ足を使う。
    if (army.world.def.groundedFlightPace && army.world.def.closeBattleWeight && !reduceMotion() && !u.isPlayer && !u.mounted) {
      // 進もうとする速さではなく、仲間に詰まる時間も含む実際の足運びを読む。
      // 初回と配置換えの飛びは走りと数えず、足運びを短くならす。
      const travelled = u._flightX === undefined ? 0 : hyp(u.pos.x - u._flightX, u.pos.z - u._flightZ);
      const speed = travelled < dt * 8 ? travelled / Math.max(0.001, dt) : 0;
      u._flightX = u.pos.x; u._flightZ = u.pos.z;
      u._flightSpeed = (u._flightSpeed || 0) + (speed - (u._flightSpeed || 0)) * Math.min(1, dt * 8);
      // moving は毎秒2.4歩を一とした値。毎秒の距離をそのまま混ぜない。

    }
  const grounded = army.world.def.groundedFlightPace && army.world.def.closeBattleWeight
    && !reduceMotion() && !u.isPlayer && !u.mounted
    && (u.fleeing || army.world.def.routedFlightPose && routedPose(u.group));
  const pace = grounded ? Math.min(u.moving, (u._flightSpeed || 0) / 2.4) : u.moving;
  // 足が滑らない：走る時は実際の速さから歩数を出す（人は毎秒 約2歩＝1.3m/秒の歩き〜約3.2歩＝5m/秒の駆け足）
  const vr = !grounded && !u.mounted && !u.isPlayer && u.mv ? hyp2(u.mv.x, u.mv.z) : 0;
  // 歩みの速さを一人ずつ少し違える（±6％。同じ拍子で揃って脚を振る行進に見せない。11/1）
  u.anim += dt * (vr > 2.4 ? Math.PI * Math.min(3.4, 1.6 + vr * 0.32) : (3 + pace * 6) * (grounded ? Math.min(1, pace / 0.2) : 1)) * (0.94 + ((u.id * 0.618034) % 1) * 0.12);
  const mg = u.group;
  if (mg && !mg.routed && !mg.brokenWithdrawalPose && (mg.marching || mg.formation === 'line' || mg.formation === 'yari' || mg.formation === 'column') && mg.anchorSpeed > 0.3 && u.moving > 0.2 && !u.target && !u.atk && !u.swing && !u.fleeing && !u.confused && !(u.stagger > 0) && !u.mounted && !u.isPlayer) {
    const want = (mg._ph || 0) + (army.world.def.variedMarch !== false ? (u.id * 2.39996) % (Math.PI * 2) : 0);
    let df = (want - u.anim) % (Math.PI * 2);
    if (df > Math.PI) df -= Math.PI * 2; else if (df < -Math.PI) df += Math.PI * 2;
    const disorder = Math.min(0.85, (mg._terrainLoose || 0) * 0.6 + (mg._wob || 0) * 0.25);
    u.anim += df * Math.min(1, dt * 6 * (1 - disorder));
  }
}

// 見えている兵の小さな飛び（持ち場へ一瞬で戻る・押し戻しの跳び）を、走る速さで歩いて詰めて見せる。
// 中身の位置は動かさず、見た目だけを後から追わせる。大きな配置換え（場面の切り替え）はそのまま。
// 12/29 zenbu-v1（K1756-39・天王寺の開戦 6.7 秒に味方の体が一コマで 4.1m 跳ぶ）：画面の外の兵は姿勢の更新を休む（units.js の offscreen）ので、覚えた置き場が古いまま残り、
//   画に入った最初のコマで「休んでいた間に歩いた分」を飛びと読み違え、体を昔の所へ戻してから滑らせていた。前に見た時から間が空いた時は、飛びと数えずそこから覚え直す。?v1suberi=0 で前
const V1SUBERI = typeof location === 'undefined' || !/[?&]v1suberi=0(&|$)/.test(location.search);
function warpGlide(army, u, dt) {
  const lx = u._gX, lz = u._gZ; u._gX = u.pos.x; u._gZ = u.pos.z;
  const gap = army.time - u._gT; u._gT = army.time;
  if (lx === undefined || V1SUBERI && gap > Math.max(0.2, dt * 2) || u.isPlayer || !u.alive || u.dying || u.climb || u.perch || u.downed || !u.mesh || dt <= 0) { u._gox = u._goz = 0; return; }
  const jx = u.pos.x - lx, jz = u.pos.z - lz, j = hyp2(jx, jz);
  const vmax = u.mounted ? 11.5 : 5;   // 15m/秒：寄せて歩かせる速さ（warp_guard.js 14m/秒）で、更新を一、二度休んだ間に進む分は飛びと数えない（稲葉山 347 秒 2.0m）
  if (j > Math.max(1.2, vmax * dt * 2.5, V1SUBERI ? 15 * gap : 0) && j < 6 && !u.offscreen && u.camD < 50) { u._gox = (u._gox || 0) - jx; u._goz = (u._goz || 0) - jz; }
  if (!u._gox && !u._goz) return;
  const r = hyp(u._gox, u._goz), step = vmax * 0.9 * dt;
  if (r <= step || r > 8) { u._gox = u._goz = 0; return; }
  const k = (r - step) / r; u._gox *= k; u._goz *= k;
  u.mesh.position.x = u.pos.x + u._gox; u.mesh.position.z = u.pos.z + u._goz;
  // 詰める間は脚を運ぶ（滑らせない）
  if (!u.mounted && u.legL && u.legR) { u.anim += dt * 9; const sw = Math.sin(u.anim) * 0.6; u.legL.rotation.x = sw; u.legR.rotation.x = -sw; }
}

// Army の手法（units.js の class Army に足す）
export const ArmyAnim = {

  animate(u, dt, near) {
    // K789 組討ち：押し合い・離れの押しで二人の間がずれないよう、受け手を攻め手の胸の前（0.78m）へ描く前に置き直す
    const K = K789B && u.kumi789;
    if (K && K.role === 'kumiB' && K.t > 0.25 && u.alive && K.o?.alive && K.o.kumi789?.h != null) {
      const o = K.o, f = o.kumi789.h, g = K.gt, kd = g ? g.d : 0.78, tx = o.pos.x + Math.sin(f) * kd, tz = o.pos.z + Math.cos(f) * kd;   // g：?mcgt=1 の買った組（間と向きは組ごと）
      if (!this.world.walkable || this.world.walkable(tx, tz)) { u.pos.x = tx; u.pos.z = tz; u.heading = g && g.back ? f : f + Math.PI; }
    }
    if (F56Q && u.body && u.alive && !u.dying && !u.death && !u.ramGrip && !f56On) {
      fE0 = u.body.rotation; fE1 = u.legL ? u.legL.rotation : null; fE2 = u.legR ? u.legR.rotation : null; fE3 = u.shinL ? u.shinL.rotation : null; fE4 = u.shinR ? u.shinR.rotation : null;
      f56Mask = 0; f56On = true;
      try { if (F18SPLIT) this.animateBodyS(u, dt, near); else this.animateBody(u, dt, near); } finally { f56Flush(); }
    } else if (F18SPLIT) this.animateBodyS(u, dt, near); else this.animateBody(u, dt, near);
    if (u.alive && !u.dying) keepWeaponOutOfWalls(this, u);
    warpGlide(this, u, dt);
  },

  animateBody(u, dt, near) {
    if (u.alive && !u.dying) advanceGait(this, u, dt);
    // 中・遠景の細かな姿勢は間引いたまま、軽い脚と腰の歩みだけ毎コマ進める。
    // 大河内の遠い攻防は既存の距離別更新へ戻す。近景の技と被弾は省かない。
    const closeAction = !this.world.def.contactBraceObstacles || u.camD < 28;
    const activeWalk = u.moving > 0.01 && (closeAction && (u.target || u.atk || u.swing || u.bind || u.contactBrace > 0.01)
      || u.hit || u.downed || u.climb || u.dodging || u.dragging || u._crouch || u.stagger > 0 || u.woundRest > 0.01);
    if (u.alive && !u.dying && u.qualityTier > 0 && !u.mounted && !activeWalk && !u.vatWant) {
      u.qualityAnimDt = (u.qualityAnimDt || 0) + dt;
      u.mesh.position.copy(u.pos); u.mesh.rotation.y = u.heading;
      // 画面外で影も落とさない兵は、端末がかなり熱い時だけ姿勢の刻みを粗く（見えないので見た目は同じ。画面に入れば次のコマで追いつく）
      const hidden = u.offscreen && !u.shOn && ((window.__heatBackgroundLevel || 0) >= 2 || F72IPPO && u.type !== 'gun' && u.type !== 'bow');
      const every = u.qualityTier === 1 ? (hidden ? 1 / 4 : 1 / 12) : (hidden ? 1.2 : 0.6);
      if (hidden && u.qualityAnimDt < every) return;
      if (u.qualityAnimDt < every) {
        if (u.moving > 0.01 && !u.downed && !u.climb && !u.dodging && !u.hit && !u.dragging &&
            !u._crouch && !(u.stagger > 0) && !(u.woundRest > 0.01) && !(u.contactBrace > 0.01)) {
          const flight = this.world.def.groundedFlightPace && this.world.def.closeBattleWeight
            && !reduceMotion() && !u.isPlayer && (u.fleeing || this.world.def.routedFlightPose && routedPose(u.group));
          const pace = flight ? Math.min(u.moving, (u._flightSpeed || 0) / 2.4) : u.moving;
          const stride = Math.min(pace, this.world.def.strideLimit ?? Infinity);
          const sw = Math.sin(u.anim) * 0.65 * stride, mv = Math.min(1.4, stride);
          u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
          const knee = (0.35 + mv * 0.5) * Math.min(1, mv * 2);
          if (u.shinL) { u.shinL.rotation.x = Math.max(0, -Math.cos(u.anim)) * knee; u.shinR.rotation.x = Math.max(0, Math.cos(u.anim)) * knee; }
          u.body.position.y = Math.abs(Math.sin(u.anim)) * 0.05 * stride;
        }
        return;
      }
      dt = u.qualityAnimDt; u.qualityAnimDt = 0;
    } else if (MEM_TIGHT && this.midPose && u.alive && !u.dying && gouri4aTier(u) && !u.isPlayer && !u.name && !u.isSub && u.camD > 18 &&
        !u.hit && !u.downed && !u.climb && !u.dragging && !u.dodging && !(u.stagger > 0) && !u._crouch && !u.vatWant &&
        !(u.horse?.userData?.horse?.spook) && gouri4aSkip(this.frameNo, u)) {
      // 11/9 kaito「みんなが集まると動けなくなる」：18m より先で戦う兵の手足と得物の構えは二コマに一度（経過はためて次のコマへ渡す）。
      //   体の位置と向きは毎コマ。近い兵・名のある者・打たれた者・倒れる者は毎コマ。馬の骨は下の lazy と同じ拍子
      u.qualityAnimDt = (u.qualityAnimDt || 0) + dt;
      u.mesh.position.set(u.pos.x, u.pos.y, u.pos.z); u.mesh.rotation.y = u.heading;
      return;
    } else if (u.qualityAnimDt) { dt += u.qualityAnimDt; u.qualityAnimDt = 0; }
    // 画面外から向き直った時も、直前の姿勢と時計を保つ。
    u.animDt = (u.animDt || 0) + dt;
    dt = u.animDt; u.animDt = 0; u.animFrame = 0;
    const m = u.mesh;
    syncArmorWear(u, this.hideBlood);
    if (!u.alive || u.dying) {
      if (UKIHATA && u.flag && u.flag.parent && !u.isPlayer) { u.flag.removeFromParent(); u.flag.visible = false; u.flag.userData.groundDetached = true; }   // 12/22 浮く旗
      // 馬上で討たれた：馬が崩れて倒れ、乗り手は鞍ごと地面へ（馬の倒れ方に任せる）
      if (u.mounted && u.horse && u.horse.userData.horse && u.deadT < 4) {
        u.deadT += dt;
        const H = u.horse.userData.horse;
        H.dead = true;
        if (u.horse.visible !== false) animateHorse(u.horse, dt, 0);
        if (u.seat) { u.seat.matrix.copy(H.seat); if (!u.isPlayer) u.seat.matrix.multiply(RIDE.fit); u.seat.matrixWorldNeedsUpdate = true; }
        return;
      }
      if (u.death && !u.mounted) { if (u.death.t < DEATH_END || u.death.aid || u.death.throe > u.death.th) this.animDeath(u, dt, near); else u.deadT += dt; return; }
      if (u.deadT < 1 && !u.mounted) {
        u.deadT += dt;
        const k = Math.min(1, u.deadT / 0.55);
        // 倒れる向きはさまざま（前後・左右）
        if (u.fallAxis === 'z') m.rotation.z = Math.PI / 2 * k * (u.fall || 1) * (k * k);
        else m.rotation.x = -Math.PI / 2 * k * (u.fall || 1) * (k * k);   // 12/30 Kaito（?nanwatch=1・越前）：u.fall は army_combat の討ち取りでしか決めず、ほかの倒れ方では undefined＝向きが NaN で体が消えていた
        m.position.y = u.pos.y - 0.1 * k;
      }
      return;
    }
    // 突かれた半歩を短く刻む。柵・崖・川へは押し出さない。
    if (u.hit && u.hit.stepX !== undefined) {
      const H = u.hit, k = Math.min(1, H.t / (H.stepDur || 0.28)), e = k * k * (3 - 2 * k), d = e - H.step;
      const x = u.pos.x + H.stepX * d, z = u.pos.z + H.stepZ * d;
      // 半歩が終わった後の怯みでは、動かない足場と全ての柵を調べ直さない。
      if (d !== 0 && this.aidWalkable(u, x, z)) { u.pos.x = x; u.pos.z = z; u.pos.y = groundAt(this.world, x, z, u.pos.y); }
      H.step = e;
    }
    m.position.set(u.pos.x, u.pos.y, u.pos.z);
    m.rotation.y = JP85MUKI ? jp85Yaw(u, dt) : u.heading;   // 1/1 雲JP85：騎馬の見せる向きは回る速さの上限つき（?jp85muki=1・既定は前のまま）
    // 11/17 K169（渡る時の水しぶき）：前は斬り合いの踏み込みでしか水が跳ねず、川を歩いて渡る兵の足もとは静かだった。
    //   近くを動く兵が浅瀬・川を渡る時、一人ずつ間を空けて足の前に飛沫と波の輪を出す（全軍で毎秒十五回まで・使い回しの粒）。
    if (u.camD < 30 && u.moving > 0.3 && !u.isPlayer && !u.isStruct && !u.offscreen && !(this._wadeAt > this.time)
      && !(u._wadeAt > this.time) && this.world?.spray && !reduceMotion()) {
      const W = this.world, fx = u.pos.x + Math.sin(u.heading) * 0.35, fz = u.pos.z + Math.cos(u.heading) * 0.35;
      u._wadeAt = this.time + 0.5 + visRnd() * 0.4;   // 12/24 F12：?f12rng の中は見た目の乱数
      if (W.waterFootDepthAt(fx, fz, u.pos.y) > 0.06) {
        this._wadeAt = this.time + 0.066;
        W.spray(fx, fz, u.mounted || u.type === 'cavalry' ? 6 : u.moving > 0.8 ? 4 : 3);
      }
    }
    // 急な坂を走る徒歩の者は、坂に合わせて体を前へ（下り）・後ろへ（上り）傾け、足が坂から浮かないようにする（B060）
    // 12/4 youken A7・motion_aaa 49（坂道）クラウドか：骨のある近い人は体ごと傾けず（上りで反り・下りで前へ倒れる逆の傾きだった）、
    //   humans_motion.js の slopeGait で上りは胸を前へ・下りは腰を落として重心を後ろへ。足は地面に合わせたまま。?k49slope=0 で前
    if (u.camD < 45 && u.moving > 0.6 && !u.isPlayer && !u.mounted && u.type !== 'cavalry' && !u.isStruct && this.world && this.world.heightAt && !(SLOPE49 && u.human)) {
      const sx = Math.sin(u.heading) * 0.7, sz = Math.cos(u.heading) * 0.7, W0 = this.world;
      const sl = (groundAt(W0, u.pos.x + sx, u.pos.z + sz, u.pos.y) - groundAt(W0, u.pos.x - sx, u.pos.z - sz, u.pos.y)) / 1.4;
      if (Math.abs(sl) > 0.2) { m.rotation.order = 'YXZ'; m.rotation.x = -Math.atan(sl) * 0.55; u._slopeT = true; }
      else if (u._slopeT) { u._slopeT = false; m.rotation.x = 0; }
    } else if (u._slopeT) { u._slopeT = false; m.rotation.x = 0; }
    // 梯子を登っている間（siege_ladder.js。docs C3）：登る形だけ出し、歩き・構えは出さない
    if (u.climb) { this.poseClimb(u, dt); return; }
    // 鞍から引き落とされた者（army_combat の pullOff）：鞍の高さから横へずり落ちて地に伏せ、最後の 0.9 秒で起き上がる
    if (u.downed) {
      const D = u.downed; D.t += dt;
      const e = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
      const tt = Math.min(D.t, 0.62), sl = 1 - e(D.t / 0.55);
      const b = e(D.t / 0.5) * (1 - e((D.t - D.dur + 0.9) / 0.9));
      // 前へ投げ出された者（horseShot の pitch）はうつ伏せに、ほかは横へ
      m.rotation.order = 'YXZ'; m.rotation.set(D.pitch ? Math.PI / 2 * 0.9 * b : 0, u.heading, D.pitch ? 0 : -D.side * Math.PI / 2 * 0.92 * b);
      m.position.set(u.pos.x + D.ox * sl, u.pos.y + Math.max(0, RIDE.y + 0.2 + 0.6 * tt - 4.9 * tt * tt) * (D.t < 0.62 ? 1 : 0) + 0.11 * Math.sin(b * Math.PI / 2), u.pos.z + D.oz * sl);
      u.stagger = Math.max(u.stagger || 0, D.dur - D.t); u.mv && (u.mv.x = u.mv.z = 0);
      if (D.t >= D.dur) { u.downed = null; m.rotation.order = 'XYZ'; m.rotation.set(0, u.heading, 0); }
    }
    // 寝床に仰向けに横になる（本能寺の前夜・要件20「一度横になる」・11/19 クラウドせ）。u.lieWant 0/1 へゆっくり寄せ、頭は背の側へ倒す
    if (u.lieWant !== undefined || u.lieK > 0.001) {
      const want = u.lieWant > 0 ? 1 : 0;
      u.lieK = (u.lieK || 0) + (want - (u.lieK || 0)) * Math.min(1, dt * (reduceMotion() ? 20 : 1.8));
      const k = u.lieK * u.lieK * (3 - 2 * u.lieK);
      if (k > 0.002) {
        m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2 * 0.97 * k;
        m.position.y = u.pos.y + 0.16 * k;
        u.mv && (u.mv.x = u.mv.z = 0);
      } else if (want === 0) { u.lieK = 0; u.lieWant = undefined; m.rotation.x = 0; m.position.y = u.pos.y; }
    }
    if (u.fireT > 0) u.fireT -= dt;
    // 自分（プレイヤー）の振りと崩れの時計（兵は act で進める）
    if (u.isPlayer) { if (u.swing) { u.swing.t += dt; if (u.swing.t > u.swing.dur + 0.3) u.swing = null; } if (u.hit) { u.hit.t += dt; if (u.hit.t > u.hit.dur) u.hit = null; } }
    // 中景の焼いた動き（crowd_vat.js）で描く兵も、遠い兵と同じく手足と得物の構えを計算しない
    if ((!near && !u.jinchu) || u.offscreen || (u.imp && !u.isPlayer) || u.vatWant) {
      if (u.wpn && u.wpn.userData.gunMade) {
        u.wpn.userData.loadPowder.visible = u.wpn.userData.loadBall.visible = false;
      }
      // 12/05 F11：傷んだ仲間を担ぐ・引きずる助け手（u.dragging・介錯でない）は、近い兵だけ得物を隠していた（下の 1171 行）。遠い兵は両腕を担ぎの形へ上げたまま
      //   槍・鉄砲が宙に残った（野田福島で拳から 0.3〜0.56m）。遠くても隠す。戻すのは助けの終わり（finishAid・units.js）。?carryhide=0 で前
      if (CARRY_HIDE && u.dragging && u.dragging.death?.mercyT == null && u.wpn) u.wpn.visible = false;
      // まとめて描いている遠い兵（体を隠してある）は、体の揺れも得物のしなりも見えないので計算しない
      if (u.offscreen || u.imp && !u.isPlayer || u.vatWant) return;
      if (u.wpn) flexSpear(u.wpn, dt, false, 0);
      // 遠くの兵（手足は省く）：体だけ小さく揺らし、ゆっくり見回す（安い動き。一人ずつ時をずらす）
      if (IDLE.on && !u.offscreen && !u.isPlayer && !u.mounted && u.body && u.moving < 0.1 && !u._desp) {
        const p = u.id * 0.618;
        u.body.rotation.z = Math.sin(this.time * (0.9 + (p % 1) * 0.6) + p * 40) * 0.06;
        u.body.rotation.y = Math.sin(this.time * (0.4 + (p * 7 % 1) * 0.3) + p * 17) * 0.4;
        u.body.rotation.x = Math.sin(this.time * 0.7 + p * 9) * 0.04;
        u.body.position.y = Math.sin(this.time * 1.8 + u.id) * 0.015;
      }
      return;
    }
    // 被弾でのけぞる／混乱してふらつく
    if (u.recoil > 0) u.recoil -= dt;
    // 打たれた崩れ（u.hit）：素早く崩れて、ゆっくり戻る
    const H = u.hit;
    let hx = 0, hz = 0, hy = 0;
    if (H) {
      const k = H.t / H.dur, e = (k < 0.18 ? k / 0.18 : Math.max(0, (1 - k) / 0.82)) * (H.amp ?? 1);
      if (H.kind === 'recoil') hx = -0.32 * e;
      else if (H.kind === 'flinch') { hx = -0.1 * e; hz = H.side * 0.05 * e; }
      else if (H.kind === 'side') { hx = -0.08 * e; hz = H.side * 0.3 * e; }
      else if (H.kind === 'stumble') hx = 0.32 * e;
      // 泥・坂で転んだ者：前へ深く崩れて手をつき、ゆっくり起き上がる
      else if (H.kind === 'kneel' && H.tumble) hx = 0.6 * Math.min(1, k / 0.12) * Math.min(1, (1 - k) / 0.45);
      // 刃に引かれる肩、穂先に押される胸を、今ある怯みの時計で動かす。
      if (H.res !== 'block' && H.res !== 'armor') {
        if (H.wkind === 'kesa' || H.wkind === 'gyaku' || H.wkind === 'yoko' || H.wkind === 'sweep') hy = (H.side || 1) * 0.2 * e;
        else if ((H.wkind === 'thrust' || H.wkind === 'tsuki') && H.kind === 'recoil') hx -= 0.06 * e;
      }
      const cut = !u.mounted && !u.isPlayer ? cutReaction(H, u.id) : 0;
      if (cut === 1) { hx += 0.3 * e; hy += (H.side || 1) * 0.22 * e; }
      else if (cut === 2) { hx -= 0.2 * e; hz += (H.side || 1) * 0.22 * e; }
      else if (cut === 3) { hx += 0.16 * e; hz -= (H.side || 1) * 0.25 * e; }
    }
    // のけぞり・突きの踏み込み・走りの前傾
    // 走るほど胸が前へ倒れる（u.moving は 0〜1。骨の人は自前の前傾があるので u._runLean を引いて使う）
    u._runLean = !u.mounted && !u.fleeing ? Math.max(0, u.moving - 0.35) * 0.17 : u.fleeing ? Math.max(0, u.moving - 0.3) * 0.3 : 0;
    u.body.rotation.x = u.recoil > 0 ? -0.28 * (u.recoil / 0.22) : u.strikeT > 0 ? 0.2 * Math.sin((1 - u.strikeT / 0.2) * Math.PI) : u._runLean;
    u.body.rotation.x += hx + (u.mounted ? 0 : u.stanceLean || 0);
    // 鍔迫り合いの間は胸を相手へ寄せる
    if ((u.bindPoseT || 0) > this.time && !u.isPlayer && !u.mounted && !reduceMotion()) u.body.rotation.x += 0.14 * Math.min(1, (u.bindPoseT - this.time) / 0.15);
    // 崩れかけの兵は、ちらちらと後ろを振り返る
    // 隊が崩れた直後も、逃げる肩越しの確認へ渡す。待機の大きな見回しを重ねない。
    const flightPose = this.world.def.routedFlightPose && routedPose(u.group);
    const scared = u.group && (u.group.morale < 32 || (u.group.st5 === 'FALLBACK' || u.group.st5 === 'DISORDER') && !u.atk && !u.swing && !u.target) && !u.isPlayer && !u.fleeing && !flightPose;   // 11/11 備の乱れ・退きでも振り返る
    // 薙ぎのひねり、立ち止まったときの見回し
    u.body.rotation.y = scared && Math.sin(this.time * 0.9 + u.id) > 0.55 ? Math.sign(Math.sin(u.id)) * 0.9 : u.sweepT > 0 ? Math.sin((1 - u.sweepT / 0.35) * Math.PI * 2) * 0.35 : (u.moving < 0.1 && !u.target && !u.isPlayer && !flightPose ? Math.sin(this.time * 0.35 + u.id * 1.7) * 0.22 : 0);
    u.body.rotation.y += hy;
    // 勝鬨・鼓舞で槍を掲げる
    if (u.cheer > 0) u.cheer -= dt;
    u.body.rotation.z = (u.confused > 0 ? Math.sin(this.time * 7 + u.id) * 0.12 : 0) + hz;
    // 敗走は直立の行軍と分ける。肩越しに短く確かめても、進む向きと速さは保つ。
    const weighted = this.world.def.closeBattleWeight && !reduceMotion() && !u.isPlayer && !u.mounted;
    const flightSpeed = this.world.def.groundedFlightPace && weighted
      ? Math.min(u.moving, (u._flightSpeed || 0) / 2.4) : u.moving;
    // 退路で仲間に詰まった時は、肩だけでなく脚と腰も進んだ分だけ動かす。
    // 骨のある人は別に実際の移動を読んでいる。こちらは簡略な体の足運び。
    const groundedFlight = this.world.def.groundedFlightPace && weighted && (u.fleeing || flightPose);
    // 詰まった逃げ足は、加えた前傾だけでなく通常の走りの前傾もほどく。
    // 怯み・反動・突きの姿はそのまま残す。
    if (groundedFlight && !(u.recoil > 0) && !(u.strikeT > 0) && u.moving > 1.1) {
      u.body.rotation.x -= 0.12 * (1 - clamp01((flightSpeed - 0.2) / 0.9));
    }
    const gaitSpeed = groundedFlight ? flightSpeed : u.moving;
    // 11/19 K365 cloud-40：深手で歩く兵（退く手負い・命が三割を切って動く兵）は片足を引きずる。歩く速さに合わせて強まり、止まれば消える
    const limpK = !u.mounted && !u.isPlayer && !u.fleeing && u.hp > 0 && (u.woundOut || u.hp < u.maxHp * 0.3) && !u.atk && !u.swing && !u.hit ? Math.min(1, gaitSpeed * 2) : 0;
    const limpSide = u.id % 2 ? 1 : -1;   // 引きずる脚（1＝右・-1＝左）
    // K682 要件書13（kaito 11/25 流血）：深手で血の止まらない兵（刃・矢の傷で出血のある者）は、歩くと地面へ小さな血の滴を点々と落とす。
    //   Bleed3（命三割）＝一〜二歩に一滴・Bleed4（一割半）＝半〜一m に一滴。打撃・甲冑の傷（出血0）は落とさない。寄り（26m 内）だけ・滴は同時十四まで。?k682drip=0 で前
    if (K682DRIP && limpK > 0 && u.wounds && u.wounds.bleed > 0.0012 && u.camD < 26 && !this.hideBlood && !u.offscreen) {
      u._dripD = (u._dripD || 0) + gaitSpeed * dt;
      const crit = u.hp < u.maxHp * 0.15, gap = u._dripGap || (u._dripGap = crit ? 0.5 + Math.random() * 0.5 : 1 + Math.random());
      if (u._dripD >= gap) {
        u._dripD = 0; u._dripGap = 0;
        let n = 0; for (const q of this.stains || []) if (q.drip && q.m.visible) n++;
        if (n < 14 && bloodLv()) {
          const sd = limpSide * 0.12, c = Math.cos(u.heading || 0), s2 = Math.sin(u.heading || 0);
          const o = this.stain(u.pos.x + c * sd + (Math.random() - 0.5) * 0.08, u.pos.z - s2 * sd + (Math.random() - 0.5) * 0.08, 0.12 + Math.random() * 0.06, 45);   // 染みの絵は縁が淡く、芯は板の四割ほど＝芯で四〜七cm
          if (o) { o.drip = true; o.op = Math.min(0.95, o.op + 0.12); o.m.material.opacity = o.op; }   // 滴は小さく濡れて濃い（土の茶に沈まない）
        }
      }
    }
    const escaping = weighted && (u.fleeing || flightPose) && flightSpeed > 0.2 && !H && !u.atk && !u.swing && !u.downed && !u.climb && !(u.stagger > 0);
    // 長く左右へ揺れ続けず、一瞬だけ肩越しに確かめる。入りと戻りで肩の速さもつなぐ。
    const glanceCycle = (this.time + u.id * 0.618) / (4.8 + (u.id % 7) * 0.4);
    const glancePhase = (glanceCycle % 1) * (4.8 + (u.id % 7) * 0.4) / 0.85;
    const glance = escaping && glancePhase < 1 ? Math.sin(glancePhase * Math.PI) ** 2 : 0;
    // 首も肩と同じ拍子へ。骨の人にもこの値を渡し、独立した見回しで逆を向かせない。
    u.flightLookActive = !!(this.world.def.routedFlightPose && !u.isPlayer && !u.mounted &&
      (u.fleeing || flightPose) && !H && !u.atk && !u.swing && !u.downed && !u.climb && !(u.stagger > 0));
    u.flightLookYaw = u.flightLookActive ? ((u.id + Math.floor(glanceCycle)) % 2 ? -1 : 1) * glance * 0.62 : 0;
    if (escaping) {
      u.body.rotation.x += 0.12 * Math.min(1.4, flightSpeed);
      u.body.rotation.y += ((u.id + Math.floor(glanceCycle)) % 2 ? -1 : 1) * glance * 0.48;
    }
    // 打たれた手応え：のけぞり、大きく崩れたら膝をつく（吹き飛ばしはしない）
    if (u.flinchT > 0) u.flinchT -= dt;
    // 泥地を歩いた分だけ泥はねが付く。本人も敵味方も同じで、一度付けば部品を作り直さない。
    if (!u.mounted && u.moving > 0.15 && !u.armorWear?.mud && (this.world.def.muddy || this.rain > 0.3)) {
      u.mudWalk = (u.mudWalk || 0) + dt * u.moving;
      if (u.mudWalk > 3) markArmor(u, 'mud', null, this.hideBlood);
    }
    // 伏兵（bhelp.js enemyGroup の o.ambush）：動き出す・敵を見つけるまで、しゃがんで旗を倒した姿のまま（合図で立ち上がる）
    if (u._crouch && !u._nest && (u.moving > 0.15 || u.target)) u._crouch = false;
    // 深手でも動く・戦う時は立つ。安全に立ち止まる間だけ、片膝と柄で体を支える。
    // 隊の敗走が先に決まった者も、逃げ始める前に休息の片膝へ戻さない。
    const rest = u.hp > 0 && u.hp < u.maxHp * 0.3 && u.moving < 0.1 && !u.atk && !u.swing && !u.hit && !u.fleeing && !flightPose && !u.dragging && !u.dodging && !u._crouch && !(u.target?.alive && this.distTo(u, u.target) < 3.5) && !u.mounted && !u.isPlayer && !restStand(u);
    u.woundRest = (u.woundRest || 0) + ((rest ? 1 : 0) - (u.woundRest || 0)) * Math.min(1, dt * (rest ? 3 : 8));
    if (rest && !u.armorWear?.mud) markArmor(u, 'mud', null, this.hideBlood);
    // 馬防柵の内の塹壕：柵のすぐ後ろで立ち止まった鉄砲は、膝をついて柵の間から撃つ（『甲冑と戦国の攻城兵器』の図）
    if (u.type === 'gun' && !u.mounted && !u.isPlayer && ((u._trenchT = (u._trenchT || 0) - dt) <= 0)) { u._trenchT = 0.9 + (u.id % 5) * 0.1; u._trench = inTrench(this, u); }
    const trench = !!u._trench && u.type === 'gun' && u.moving < 0.15 && !u.fleeing && !flightPose && !u.mounted && !u.isPlayer;
    const kneel = ((u.stagger > 0.7 && u.hit?.res !== 'block') || u._crouch || trench) && !u.mounted && !u.isPlayer;
    // 相手の間合いへ入った徒歩は腰を落として受ける。攻撃・移動・当たりの値は変えない。
    const braceWeapon = u.wpnKind || u.lookWeapon || TYPES[u.type].weapon;
    const rangedBrace = this.world.def.contactBraceObstacles && (braceWeapon === 'gun' || braceWeapon === 'bow');
    // 大河内の高画質では、無効になった前列を飛ばして今支えられる肩を選ぶ。
    // 既存の候補と間引き探索を使い、兵の位置や斬り合う人数は変えない。
    const checkedFront = this.world.def.contactBraceObstacles;
    const front = rangedBrace ? null : (checkedFront ? braceSupport(u, u._contactFront) : u._contactFront?.alive) ? u._contactFront
      : (checkedFront ? braceSupport(u, u._lineFront) : u._lineFront?.alive) ? u._lineFront
      : (checkedFront ? braceSupport(u, u.pressBack) : u.pressBack?.alive) ? u.pressBack : braceFront(this, u);
    const contactWeapon = u.wpnKind || u.lookWeapon || TYPES[u.type].weapon;
    const frontTarget = checkedFront ? braceFoe(front)
      : front?.swing?.target || front?.atk?.target || front?.target || front?.poseTarget;
    const frontWeapon = front && (front.wpnKind || front.lookWeapon || TYPES[front.type].weapon);
    // 前列の参照が残っても、後ろや脇へ退いた肩を押し続けない。
    // 既存の参照だけを読み、探索・兵の位置・攻撃の間隔は変えない。
    const frontAhead = !this.world.def.contactBraceObstacles || !front ||
      ((front.pos.x - u.pos.x) * Math.sin(u.heading) + (front.pos.z - u.pos.z) * Math.cos(u.heading) > 0.35 &&
        Math.cos(front.heading - u.heading) > 0.5);
    // 列が崩れても、実際に斬り結ぶ前の味方へ肩を寄せた時は踏ん張る。
    const closeFront = frontAhead && front && frontTarget?.alive && !frontTarget.isStruct
      && (frontWeapon === 'spear' || frontWeapon === 'sword') && frontTarget.team !== u.team
      && this.distTo(front, frontTarget) < Math.min(5.4, (front.reach || 2) + 1)
      && u.moving < 1.2 && Math.abs(front.pos.y - u.pos.y) < 0.6;
    // 共通の後列も前の味方の攻防へつなぐ。既にある前列の参照だけを使い、兵を探し直さない。
    const rearPress = frontAhead && front && front.team === u.team && !front.fleeing && !front.dying && !front.mounted
      // 鉄砲・弓の射撃先を、前列が斬り結んでいる相手と取り違えない。
      // 槍の後列は、前列が間合いへ入った時か実際に踏ん張る時だけ支える。
      && (!this.world.def.contactBraceObstacles ||
        (frontWeapon === 'spear' || frontWeapon === 'sword') && (closeFront || front.contactBrace > 0.2))
      // 崩れた前列の残った構えを、後列へ押し合いとして伝えない。
      && !(this.world.def.contactBraceObstacles && (front.downed || front.woundOut || front.dragging || front.dodging || this.world.def.routedFlightPose && routedPose(front.group)))
      && (closeFront || ((front.target?.alive || front.contactBrace > 0.2) && u.moving < 0.8))
      && (contactWeapon === 'spear' || contactWeapon === 'sword')
      ? clamp01(((closeFront && this.world.def.rearSpearSupport ? 3.1 : closeFront ? 2.2 : 2.0) - this.distTo(u, front)) / 1.1) * (closeFront ? 0.95 : 0.8) : 0;
    // 近接の溜め・振り・戻しでも踏ん張りを保つ。攻撃のたびに腰と両膝が伸び切るのを防ぐ。
    // 前列が応戦している間も、見張っている近い敵へ槍を構える。
    // 既存の見張り先だけを使う描画用の間合い。狙い・移動・攻撃の判断は変えない。
    u.poseTarget = null;
    if ((contactWeapon === 'spear' || contactWeapon === 'sword') && !u.isPlayer && !u.mounted
      && !u.fleeing && !u.dropped && !u.downed && !u.dragging && !kneel
      && !u.target && u.watch?.alive && !u.watch.isStruct && u.watch.team !== u.team) {
      const dx = u.watch.pos.x - u.pos.x, dz = u.watch.pos.z - u.pos.z;
      const d = hyp(dx, dz);
      if (d < (contactWeapon === 'spear' ? 6.2 : 3.2) && Math.abs(u.watch.pos.y - u.pos.y) < 2
        && dx * Math.sin(u.heading) + dz * Math.cos(u.heading) > d * 0.65) u.poseTarget = u.watch;
    }
    // 二列目は前列の敵へ備える。攻撃先にはせず、既存の前列の参照だけを借りる。
    const supportFoe = closeFront && rearPress > 0.1 ? frontTarget : null;
    if (supportFoe && contactWeapon === 'spear' && !u.target && !u.isPlayer && !u.mounted
      && !u.fleeing && !u.dropped && !u.dragging && !u.downed && !kneel && u.camD < 32) {
      const dx = supportFoe.pos.x - u.pos.x, dz = supportFoe.pos.z - u.pos.z;
      const d = hyp(dx, dz);
      if (d < 6.2 && dx * Math.sin(u.heading) + dz * Math.cos(u.heading) > d * 0.85) u.poseTarget = supportFoe;
    }
    // 頭越しの構えの高さは槍の処理で前列との段差から一度だけ決める。
    // 前列のすぐ後ろでは、その相手へ構える。独自の見回しで槍列をばらばらにしない。
    // 既存の接触相手だけを読む。標的・位置・攻撃の判断には使わない。
    if (!u.poseTarget && !u.target && !u.atk && !u.swing && rearPress > 0.1
      && !u.isPlayer && !u.mounted && !u.fleeing && !u.dropped && !u.downed
      && !u.dragging && !kneel
      // 接敵した前列への槍は、上で確かめた向きと近景の条件を守る。
      && (contactWeapon !== 'spear' || (!closeFront && u.camD < 32))
      && frontTarget?.alive && !frontTarget.isStruct && frontTarget.team !== u.team) {
      const dx = frontTarget.pos.x - u.pos.x, dz = frontTarget.pos.z - u.pos.z;
      const d = hyp(dx, dz);
      if (d < 6.2 && dx * Math.sin(u.heading) + dz * Math.cos(u.heading) > d * 0.65) u.poseTarget = frontTarget;
    }
    const meleeAction = (contactWeapon === 'spear' || contactWeapon === 'sword')
      && ((u.atk && !u.atk.ranged && !u.atk.bow) ? u.atk : u.swing);
    // 位置を持たない相手は人体の構えに使わない。
    const contactCandidate = checkedFront ? braceFoe(u) : meleeAction?.target || u.target || u.poseTarget;
    const contactTarget = contactCandidate?.pos ? contactCandidate : null;
    let contact = !u.mounted && !u.isPlayer && !u.fleeing && !u.downed && !kneel && !u.hit
      && (!(u.atk || u.swing) || meleeAction)
      ? Math.max(rearPress,
        contactTarget?.alive && !contactTarget.isStruct && contactTarget.team !== u.team && u.moving < 1.8
          ? (1 - clamp01((u.moving - 0.6) / 1.2) * 0.65) * clamp01(((contactWeapon === 'spear' ? 5.4 : 3.2) - this.distTo(u, contactTarget)) / 2.2) * (meleeAction ? 0.75 : 1) : 0) : 0;
    let contactObstructed = false;
    if (contact > 0 && this.world.def.contactBraceObstacles) {
      const t = contactTarget || front;
      // 向き直る途中は肩から押さず、正面を向くにつれて腰を落とす。
      const dx = t.pos.x - u.pos.x, dz = t.pos.z - u.pos.z;
      const facing = (dx * Math.sin(u.heading) + dz * Math.cos(u.heading)) / Math.max(0.01, hyp(dx, dz));
      contact *= clamp01((facing - 0.45) / 0.4);
      // 敵の背や脇を斬る時は、向かい合って柄を押す姿をほどく。
      // 味方の後列が前列を支える姿と、攻撃そのものの時計は保つ。
      const opposing = t.team !== u.team
        ? -(dx * Math.sin(t.heading) + dz * Math.cos(t.heading)) / Math.max(0.01, hyp(dx, dz)) : 1;
      contact *= clamp01((opposing - 0.2) / 0.45);
      // 逃げる相手、木戸を突く時や段の上下では、相手の肩を押す姿にしない。
      // 相手が替わった時はすぐ調べ、同じ相手との壁の調べは間を空ける。
      if (opposing <= 0.2 || !t.alive || this.world.def.routedFlightPose && (t.fleeing || routedPose(t.group)) || t.isStruct || t.downed || t.woundOut || t.dying || t.climb || Math.abs(t.pos.y - u.pos.y) >= 1.4) {
        contact = 0; contactObstructed = true;
      }
      else {
        if (u._braceTarget !== t || this.time >= (u._braceCheckAt || 0)) {
          u._braceTarget = t; u._braceCheckAt = this.time + 0.3 + (u.id % 5) * 0.03;
          u._braceBlocked = this.wallBetween(u.pos, -1, t.pos);
        }
        if (u._braceBlocked) { contact = 0; contactObstructed = true; }
      }
    }
    // 敗走へ移った肩と膝は早めにほどく。隊が崩れてから個人が逃げ始める間も同じ扱い。
    const release = this.world.def.routedFlightPose && (u.fleeing || flightPose);
    // 大河内の斬り合いでは、残った押し姿を敗走・回避・救助へ重ねない。
    // 倒れた相手や救助・回避中の相手へは、残った踏ん張り姿も重ねない。
    // 討死・離脱や遮りで接触が切れた拍子には、残った受けと押し返しもほどく。
    const lostContact = contactObstructed || this.world.def.contactBraceObstacles && contactTarget &&
      (!contactTarget.alive || contactTarget.downed || contactTarget.woundOut || contactTarget.dying || contactTarget.climb || contactTarget.dragging || contactTarget.dodging ||
        this.world.def.routedFlightPose && (contactTarget.fleeing || routedPose(contactTarget.group)));
    const braceInterrupted = rangedBrace || lostContact || release || this.world.def.contactBraceObstacles && (u.downed || u.dragging || u.dodging || u.climb);
    u.braceInterrupted = !!braceInterrupted;
    if (braceInterrupted) contact = 0;
    u.contactBrace = (u.contactBrace || 0) + (contact - (u.contactBrace || 0)) * Math.min(1, dt * (braceInterrupted ? 14 : 7));
    const braceSide = u.id % 2 ? 1 : -1;
    const braceWeight = 0.65 + ((u.id * 0.618) % 1) * 0.7;
    const braceSway = reduceMotion() ? 0 : Math.sin(this.time * (1.6 + (u.id % 5) * 0.17) + u.id * 2.399) * 0.04;
    // 相手の一撃に合わせて後ろ足へ重さを預け、振り終わると前へ戻す。
    // 待つ兵の同じ周期の揺れを避ける。敵の探索や当たりの変更はせず、今の相手の時計だけを読む。
    const foe = contactTarget, wind = foe?.atk;
    // 大河内の鉄砲・弓には、柄で受けて押し返す姿を重ねない。
    const strike = this.world.def.contactBraceObstacles && (foe?.swing?.ranged || foe?.swing?.bow)
      ? null : foe?.swing;
    const weapon = u.wpnKind || u.lookWeapon || TYPES[u.type].weapon;
    let load = 0;
    if (contact > 0 && !reduceMotion() && !u.atk && !u.swing && !u.hit && !u.dodging
      && (weapon === 'spear' || weapon === 'sword') && foe?.alive
      && Math.abs(angleDiff(u.heading, this.faceTo(u, foe))) < 1.1) {
      // 後列も、前の味方へ来た一撃を見て身構える。独立した周期の演技にしない。
      const receiving = rearPress > 0.1 && frontTarget === foe ? front : u;
      if ((wind?.target === u || wind?.target === receiving) && !wind.ranged && !wind.bow) {
        const p = clamp01(1 - wind.t / Math.max(0.05, wind.dur || foe.windup));
        load = 0.65 * p * p * (3 - 2 * p);
      } else if (strike?.target === u || strike?.target === receiving) {
        // 命中する拍子まで受けを強め、振り終わりから手と腰を戻す。
        // 見た目の受けだけ。防御の成否・攻撃の時計・当たりは変えない。
        const at = strike.dur * (strike.at ?? 0.5);
        const into = clamp01(strike.t / Math.max(0.05, at));
        const out = clamp01((strike.t - at) / Math.max(0.12, strike.dur - at + 0.18));
        load = (0.65 + 0.35 * into) * (1 - out * out * (3 - 2 * out));
        // 実際に柄や鎧で止めた拍子を、受け手の後ろ膝にも返す。
        // 攻め手の contactStop と同じ打点を使い、無関係な周期で揺らさない。
        const after = contactAfter(strike);
        if (after >= 0 && after < 0.24)
          load = Math.max(load, Math.sin(after / 0.24 * Math.PI));
      }
      if (load > 0) {
        const incoming = wind?.target === u || wind?.target === receiving ? wind : strike;
        u.contactHigh = incoming.kind === 'slam' || incoming.kind === 'kesa' || incoming.kind === 'gyaku' ? 1 : 0;
        u.contactSide = incoming.side || incoming.dir || braceSide;
      }
    }
    if (!braceInterrupted && contact > 0 && rearPress > 0 && !reduceMotion()) {
      // 前の胸が押し返された分を一拍遅れて受ける。全員を同じ周期で揺らさない。
      const hit = front.hit, swing = front.swing;
      const recoil = hit ? Math.sin(clamp01(hit.t / Math.max(0.05, hit.dur)) * Math.PI) * (hit.amp ?? 1) : 0;
      // 前列の突き戻しも後列へ渡し、受けから押し返しまで腰・膝・槍をつなぐ。
      const recover = swing && !swing.ranged && !swing.bow
        ? Math.sin(clamp01(swing.t / Math.max(0.05, swing.dur)) * Math.PI) * 0.45 : 0;
      load = Math.max(load, Math.min(1, Math.max(front.contactLoad || 0, front.contactStop || 0, recoil, recover)) * rearPress);
    }
    if (contactDt !== dt) {
      contactDt = dt;
      contactFast = 1 - Math.exp(-dt * 22);
      contactSlow = 1 - Math.exp(-dt * 7);
      contactParry = 1 - Math.exp(-dt * 18);
    }
    u.contactLoad = (u.contactLoad || 0) + (load - (u.contactLoad || 0)) * (load > (u.contactLoad || 0) ? contactFast : contactSlow);
    // 自分の突きの出入りを腰と膝へ渡す。判定・移動は触らず、柄だけが往復する姿を避ける。
    const ownStrike = meleeAction && u.swing;
    const strikePhase = ownStrike ? clamp01(ownStrike.t / Math.max(0.05, ownStrike.dur)) : 0;
    const drive = contact > 0 && !reduceMotion() && ownStrike
      ? (ownStrike.kind === 'thrust' || ownStrike.kind === 'charge'
        ? thrustOut(strikePhase, ownStrike.dur)
        // 薙刀の払い・刀の斬り下ろしも、実際の打点へ前膝を沈めて戻す。
        : Math.sin(Math.PI * 0.5 * clamp01(strikePhase / Math.max(0.1, ownStrike.at ?? 0.5)))
          * (1 - clamp01((strikePhase - (ownStrike.at ?? 0.5)) / Math.max(0.1, 1 - (ownStrike.at ?? 0.5))))) : 0;
    u.contactDrive = (u.contactDrive || 0) + (drive - (u.contactDrive || 0)) * contactFast;
    // 実際に柄や鎧へ止められた拍子だけ肩と後ろ膝へ返す。空振りでは揺らさない。
    // 攻撃の結果と時計を読むだけで、判定や移動は変えない。
    let stopped = 0;
    if (contact > 0 && ownStrike && !reduceMotion() && !u.hit && !u.dodging
      && (ownStrike.res === 'block' || ownStrike.res === 'armor')) {
      const after = contactAfter(ownStrike);
      if (after > 0 && after < 0.3) stopped = Math.sin(after / 0.3 * Math.PI) * (ownStrike.res === 'block' ? 1 : 0.6);
    }
    u.contactStop = (u.contactStop || 0) + (stopped - (u.contactStop || 0)) * Math.min(1, dt * 18);
    // 一律に穂先を揺らすだけでなく、目前の敵の打ち筋へ柄を差し入れる。
    // 見た目だけの受け替え。防御の成否・当たり・兵の位置には使わない。
    const incoming = wind?.target === u && !wind.ranged && !wind.bow ? wind : strike?.target === u ? strike : null;
    const parry = incoming && foe.alive && !foe.dying && u.camD < 36 && !u.isPlayer && !u.mounted
      && !u.atk && !u.swing && !u.hit && !u.dodging && !u.downed && !(u.stagger > 0)
      && !(u.cheer > 0) && !u._spearCrowded && !reduceMotion()
      && Math.abs(angleDiff(u.heading, foe.heading + Math.PI)) < 1.1 ? load * contact : 0;
    const high = incoming && (incoming.kind === 'slam' || incoming.kind === 'kesa' || incoming.kind === 'gyaku');
    const parrySide = incoming ? -(incoming.dir || incoming.side || (foe.id % 2 ? 1 : -1)) : 1;
    const parryK = parry > (u.contactParry || 0) ? contactParry : contactSlow;
    u.contactParry = (u.contactParry || 0) + (parry - (u.contactParry || 0)) * parryK;
    u.contactParryHigh = (u.contactParryHigh || 0) + ((high ? parry : 0) - (u.contactParryHigh || 0)) * parryK;
    u.contactParrySide = (u.contactParrySide || 0) + (parrySide * parry - (u.contactParrySide || 0)) * parryK;
    // 鍔迫り合い：刃を胸の高さで合わせ、腰を落として押し合う。押しは二人で交互に寄せては返す。
    // army_combat.js の bindPoseT を読むだけ。勝ち負け・位置・攻撃の時計は変えない。
    if ((u.bindPoseT || 0) > this.time && !u.isPlayer && !u.mounted && !u.downed && !reduceMotion()) {
      const k = Math.min(1, (u.bindPoseT - this.time) / 0.15);
      const push = Math.sin(this.time * 7 + (u.id % 2) * Math.PI) * 0.35 * k;
      u.contactParry += (k - u.contactParry) * contactParry;
      u.contactParryHigh += (k * 0.6 - u.contactParryHigh) * contactParry;
      u.contactParrySide += (push - u.contactParrySide) * contactParry;
      u.contactBrace = Math.max(u.contactBrace, 0.85 * k);
      u.contactLoad = Math.max(u.contactLoad || 0, 0.7 * k);
    }
    const braceRecover = braceInterrupted || reduceMotion() || u.atk || u.swing || u.hit ? 0 : u.contactLoad;
    // 突く前列の踏み込みを後列の腰へ渡す。位置・間合い・攻撃の時計には触れない。
    const pushSwing = u.swing || (rearPress > 0 ? front.swing : null);
    const pushWant = contact > 0 && !reduceMotion() && pushSwing
      && (pushSwing.kind === 'thrust' || pushSwing.kind === 'charge')
      ? thrustOut(pushSwing.t / Math.max(0.05, pushSwing.dur), pushSwing.dur)
      : contact > 0 && rearPress > 0 && !reduceMotion() ? (front.contactPush || 0) * rearPress * 0.75 : 0;
    u.contactPush = (u.contactPush || 0) + (pushWant - (u.contactPush || 0)) * Math.min(1, dt * (u.swing ? 14 : 6));
    const bracePush = !braceInterrupted && !u.hit && !kneel && !u.dodging && !reduceMotion() ? u.contactPush * u.contactBrace : 0;
    // 相手の振りに手元も応じる。防御の判定は作らず、攻撃前の備えだけを見せる。
    // 遠い兵・背後の敵・自分の攻撃中は省き、既存の相手だけを見る。
    const coverAngle = near && !u.offscreen && contact > 0 && braceRecover > 0.01 && foe?.alive && !foe.isStruct && foe.pos
      ? angleDiff(u.heading, Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z)) : Math.PI;
    u.contactCover = near && !u.offscreen && contact > 0 && !u.dropped && !u.dragging && !u.climb
      && !u.perch && !(u.stagger > 0) && !(u.cheer > 0) && Math.abs(coverAngle) < 1.1
      ? braceRecover * u.contactBrace * (1 - Math.abs(coverAngle) / 1.4) : 0;
    if (!braceInterrupted && !u.hit && !kneel) {
      u.body.rotation.x += u.contactBrace * (0.14 * braceWeight + braceSway);
      u.body.rotation.y += u.contactBrace * braceSide * 0.12;
      u.body.rotation.z += u.contactBrace * (braceSide * 0.05 + braceSway);
      // 背へ詰めた後列にも前列の受けを遅らせて返す。位置・攻撃の時計は動かさない。
      const rankLoad = rearPress * braceRecover;
      u.body.rotation.z += rankLoad * braceSide * .04;
      u.body.rotation.x -= rankLoad * .10;
      u.body.rotation.x -= u.contactBrace * braceRecover * 0.2 + (u.contactStop || 0) * 0.16;
      u.body.rotation.y += u.contactBrace * braceRecover * braceSide * 0.13;
      // 後列へ伝わる押しと本人の突きを残し、同じ踏み込みの前傾は重ねない。
      u.body.rotation.x += Math.max(bracePush * 0.16, u.contactBrace * u.contactDrive * 0.18);
      u.body.rotation.y -= u.contactBrace * u.contactDrive * braceSide * 0.08;
      // 待つ胸は接敵相手へ先に向ける。脚の向き・移動・攻撃判定は変えない。
      if (contactTarget?.alive && !contactTarget.isStruct && contactTarget.team !== u.team
        && !u.atk && !u.swing && !u.isPlayer && !u.fleeing && u.contactBrace > 0.01) {
        const face = Math.atan2(contactTarget.pos.x - u.pos.x, contactTarget.pos.z - u.pos.z);
        // 呼吸や受け流しの捻りを足し続けず、実際の相手へ胸を戻す。
        // 見た目の胸だけを合わせ、攻撃方向・足の位置・移動速度は変えない。
        const aim = Math.max(-0.65, Math.min(0.65, angleDiff(u.heading, face)));
        // 相手へ向き直す補正で、受けた肩のひねりまで消さない。
        u.body.rotation.y += aim * u.contactBrace;
      }
    }
    // 近い押し合いの踏み込み。全軍で毎秒四回まで、既存の粒を使う。
    const W = this.world;
    if (W.def.contactFootMud) {
      // 歩行の速さではなく、突き込み・受けで荷重し直す一拍だけを拾う。
      // 兵の更新順で同じ者から出続けないよう、上限に当たっても一拍は消費する。
      const weight = braceInterrupted ? 0 : u.contactBrace * Math.max(u.contactDrive || 0, u.contactLoad || 0);
      const plant = weight > 0.25 && !(u._contactMudWeight > 0.25);
      u._contactMudWeight = weight;
      if (plant && !reduceMotion() && !u.isPlayer && !u.mounted && u.camD < 28
        && !(this._contactDustAt > this.time)
        && Math.abs(u.pos.y - W.heightAt(u.pos.x, u.pos.z)) < 0.18) {
        this._contactDustAt = this.time + 0.25;
        if (W.waterFootDepthAt(u.pos.x, u.pos.z, u.pos.y) > 0.02) W.spray(u.pos.x, u.pos.z, 2);
        else this.burst(u.pos.x, u.pos.y + 0.06, u.pos.z, 3, 'dust',
          -Math.sin(u.heading) * 0.3, -Math.cos(u.heading) * 0.3, u.pos.y);
      }
    }
    if (W.def.contactDust && !W.def.wetFootPuffs && !braceInterrupted && !reduceMotion() && u.contactBrace > 0.3 && u.camD < 28
      && u.moving > 0.1 && !(this._contactDustAt > this.time)
      && Math.abs(u.pos.y - W.heightAt(u.pos.x, u.pos.z)) < 0.18) {
      // 板床・回廊の上から下の庭へ砂埃を落とさない。
      this._contactDustAt = this.time + 0.25;
      const wet = W.def.muddy > 0.35 || W.rainLevel > 0.2 || W.wetness > 0.5;
      if (W.waterFootDepthAt(u.pos.x, u.pos.z, u.pos.y) > 0.02) {
        W.spray(u.pos.x, u.pos.z, 5);
      } else if (wet) {
        W.kick(u.pos.x, u.pos.z, Math.sin(u.heading), Math.cos(u.heading), 3, 4);
        // 飛沫の薄い霞は描画だけに使い、見通しと命中には影響させない。
        const mist = W.dustCloud(u.pos.x, u.pos.z, false, true, true);
        if (mist) { mist.s0 = 0.45; mist.s1 = 1.5; mist.life = 1.5; mist.a = 0.1; mist.fin = 3; }
      } else {
        W.dustCloud(u.pos.x, u.pos.z, false, true, true);
      }
    }
    if (u.flinchT > 0) u.body.rotation.x = -Math.sin(u.flinchT / 0.32 * Math.PI) * 0.28;
    else if (kneel) u.body.rotation.x = trench && !u._crouch && !(u.stagger > 0.7) ? 0.04 : 0.32;
    if (u.flag) u.flag.rotation.x = u._crouch ? 1.15 : 0;
    if (u._lineFront && !u.atk && !u.swing && !kneel && !u.fleeing) u.body.rotation.x += 0.1 + Math.min(0.12, (u._lineRecoil || 0) * 0.15);
    // 後ろの段は隊ごとの寄せ波で揃って前の背を押し、肩は左右に揉まれる（同じ隊は同じ拍子。形も数も増やさない）
    if ((u._lineFront?.alive || u.pressBack?.alive) && u.group && !u.atk && !u.swing && !kneel && !u.fleeing
      && !u.isPlayer && !u.mounted && !(u.stagger > 0) && u.moving < 0.6 && !reduceMotion()) {
      const ph = (u.group.id || 0) * 2.399 + (u.id % 3) * 0.3, surge = Math.sin(this.time * 1.5 + ph);
      u.body.rotation.x += Math.max(0, surge) * 0.07 - 0.02;
      u.body.rotation.z += Math.sin(this.time * 1.05 + ph + u.id * 0.7) * 0.04;
    }
    if (u.mounted) {
      // 馬上：脚は鞍をはさみ、馬は速さに合わせて駆ける
      seatLegs(u);
      const Hh = u.horse && u.horse.userData.horse;
      // 打たれて大きく崩れたら、馬も驚いて跳ねる（竿立ちの最中でなければ）
      if (Hh && !u.isPlayer && u.stagger > 0.5 && !(Hh.rear > 0) && (Hh.spookT || 0) <= 0) { Hh.spook = 1; Hh.spookT = 4; }
      if (Hh) Hh.spookT = (Hh.spookT || 0) - dt;
      // 10/30 iPhone：18m より遠い乗り手の馬の骨は二コマに一度（経過はためて渡す。三方ヶ原で馬の骨が一コマの四分）。近い馬・驚く馬・倒れる馬は毎コマ
      if (u.horse && u.horse.visible !== false) {
        const lazy = MEM_TIGHT && Hh && !u.isPlayer && u.camD > 18 && !Hh.dead && !(Hh.rear > 0) && !Hh.spook && !u.hit && !(u.stagger > 0);
        // 12/15 本人の馬は実際の経過で脚を回す（進む速さは実際の経過で出しているので、戦の時で回すと重いコマで蹄が滑る）
        u._horseDt = (u._horseDt || 0) + (u.isPlayer && this.ctlDt > 0 ? this.ctlDt : dt);
        if (!lazy || ((this.frameNo + u.id) & 1) === 0 || u._horseDt > 0.25) { animateHorse(u.horse, u._horseDt, hyp(u.vel.x, u.vel.z)); u._horseDt = 0; }
      }
      if (u.seat && Hh) { u.seat.matrix.copy(Hh.seat); if (!u.isPlayer) u.seat.matrix.multiply(RIDE.fit); u.seat.matrixWorldNeedsUpdate = true; }
      // 戦前の陣中の馬装備（prelude.js u._chore='tack'）：左へ身を傾けて鞍の下を見、次に前へ乗り出して首をなでる。腹帯を引くと馬が鼻を鳴らして頭を振る
      if (u._chore === 'tack' && u._tackJ && !u._tackJ.standing && !reduceMotion()) {
        const J = u._tackJ, c = ((J.t + u._choreT) % 7) / 7;
        if (c < 0.42) { const k = Math.sin(c / 0.42 * Math.PI); u.body.rotation.z += 0.24 * k; u.body.rotation.x += 0.12 * k; if (Hh && c > 0.18 && !(u._tackSn > J.t - 3)) { u._tackSn = J.t; Hh.snortT = 0; } }
        else if (c > 0.55 && c < 0.85) u.body.rotation.x += 0.2 * Math.sin((c - 0.55) / 0.3 * Math.PI);
      }
      // 駆ける時は上体を前へ起こして乗り出す（手本 ref7_kiba。並足では背筋を立てたまま）
      if (!u.hit && !u.atk && !u.swing && !(u.stagger > 0)) u.body.rotation.x += clamp01((hyp(u.vel.x, u.vel.z) - 3.5) / 5) * 0.17;
      // 止まって交戦する乗り手は鞍へ腰を沈め、手綱側へ体重を戻す。
      if (!u.isPlayer && !u.hit && !u.atk && !u.swing && u.target?.alive && u.moving < 0.8) {
        const k = clamp01((5 - this.distTo(u, u.target)) / 3);
        u.body.rotation.x += k * 0.07;
        u.body.rotation.z += k * (u.id % 2 ? 0.035 : -0.035);
      }
    } else {
      // 指定した戦だけ歩幅を抑える。移動速度を脚の角度へ無制限に掛け、腿を頭まで上げない。
      const stride = Math.min(gaitSpeed, this.world.def.strideLimit ?? Infinity);
      const sw = Math.sin(u.anim) * 0.65 * stride;
      u.legL.rotation.x = sw;
      u.legR.rotation.x = -sw;
      // 前へ振り出す脚は膝を折る。走るほど深く
      // 歩幅を抑えた戦では膝も同じ幅へそろえ、腿だけ小さくして足を蹴り上げない。
      const mv = Math.min(1.4, stride);
      const kneeK = (0.35 + mv * 0.5) * Math.min(1, mv * 2);
      if (u.shinL) { u.shinL.rotation.x = Math.max(0, -Math.cos(u.anim)) * kneeK; u.shinR.rotation.x = Math.max(0, Math.cos(u.anim)) * kneeK; }
      // 引きずる脚は膝を曲げず、振りも半分（棒のように前へ出す）
      if (limpK > 0 && u.shinL) { const bad = limpSide > 0 ? u.legR : u.legL, badShin = limpSide > 0 ? u.shinR : u.shinL; bad.rotation.x *= 1 - 0.5 * limpK; badShin.rotation.x *= 1 - 0.8 * limpK; }
      // 崩れて膝をつく
      if (kneel && u.shinL) { u.legL.rotation.x = -0.9; u.shinL.rotation.x = 1.5; u.legR.rotation.x = 0.2; u.shinR.rotation.x = 1.2; }
      // 前へよろける・のけぞる時は、片足を一歩出して踏みとどまる
      else if (H && (H.kind === 'stumble' || H.kind === 'recoil') && u.moving < 0.3) { const e = Math.sin(Math.min(1, H.t / H.dur) * Math.PI); u.legL.rotation.x = (H.kind === 'stumble' ? -0.45 : 0.3) * e; }
      if (!kneel && u.woundRest > 0.01 && u.shinL) {
        const k = u.woundRest;
        u.legL.rotation.x -= 0.85 * k; u.shinL.rotation.x += 1.35 * k;
        u.legR.rotation.x += 0.12 * k; u.shinR.rotation.x += 1.45 * k;
      }
      if (u.contactBrace > 0.01 && !braceInterrupted && !kneel && !u.hit && u.shinL) {
        const k = u.contactBrace * braceWeight;
        const left = !weighted || braceSide > 0;
        const front = left ? u.legL : u.legR, back = left ? u.legR : u.legL;
        const frontShin = left ? u.shinL : u.shinR, backShin = left ? u.shinR : u.shinL;
        front.rotation.x -= 0.28 * k; frontShin.rotation.x += 0.48 * k;
        back.rotation.x += 0.16 * k; backShin.rotation.x += 0.22 * k;
        front.rotation.x += 0.18 * k * braceRecover;
        back.rotation.x -= 0.2 * k * braceRecover;
        backShin.rotation.x += 0.18 * k * braceRecover;
        front.rotation.x -= bracePush * 0.16; frontShin.rotation.x += bracePush * 0.2;
        back.rotation.x += bracePush * 0.12;
      }
    }
    // 馬上の弾みは鞍の入れ物（u.seat）が馬の背から受けるので、ここでは乗り手の小さな腰の動きだけ
    const bob = u.mounted ? u.moving : Math.min(gaitSpeed, this.world.def.strideLimit ?? Infinity);
    u.body.position.y = (u.mounted ? RIDE.y : 0) + Math.abs(Math.sin(u.anim)) * (u.mounted ? 0.02 : 0.05) * bob;
    if (u.dodging) u.body.position.y -= 0.28;
    if (!braceInterrupted) {
      u.body.position.y -= (u.contactBrace || 0) * (0.09 + braceRecover * 0.045);
      u.body.position.y -= bracePush * 0.035;
    }
    if (kneel) u.body.position.y -= 0.25;
    else if (u.woundRest > 0.01) { u.body.position.y -= 0.3 * u.woundRest; u.body.rotation.x += 0.22 * u.woundRest; }
    // 悪い脚に体重が乗る半歩で、体がその側へ沈んで傾き、前かがみになる
    if (limpK > 0 && !kneel) { const onBad = Math.max(0, Math.sin(u.anim) * -limpSide); u.body.position.y -= 0.07 * onBad * limpK; u.body.rotation.z += limpSide * -0.1 * onBad * limpK; u.body.rotation.x += 0.12 * limpK; }
    // 近い乱戦は手先だけで打たず、後ろ膝へ溜めて前膝で受け止める。
    // 本人の技の時計で動かし、隣同士の突き・斬り・戻しが別々に重なるようにする。
    // 兵の座標・武器の出入り・攻撃の時計には触れず、既存の脚と胴だけを使う。
    if (!u.isPlayer && !u.mounted && u.camD < 36 && !kneel && !H && !u.downed
      && !u.dodging && !u.fleeing && !(u.stagger > 0) && !reduceMotion()
      && (contactWeapon === 'spear' || contactWeapon === 'sword')) {
      const a = u.atk && !u.atk.ranged && !u.atk.bow ? u.atk : null, s = u.swing;
      let coil = 0, drive = 0, turn = 0, step = -1;
      const action = a || s;
      if (action && (action.kind === 'thrust' || action.kind === 'charge' || action.kind === 'tsuki'
        || action.kind === 'kesa' || action.kind === 'gyaku' || action.kind === 'yoko'
        || action.kind === 'slam' || action.kind === 'sweep')) {
        const side = action.kind === 'gyaku' ? -1 : action.dir || 1;
        if (a) {
          const p = clamp01(1 - a.t / Math.max(0.05, a.dur || u.windup));
          coil = p * p * (3 - 2 * p);
          u._rcv = null;
        } else {
          const p = s.t / Math.max(0.05, s.dur);
          const r = clamp01((s.t - s.dur) / 0.3), back = 1 - r * r * (3 - 2 * r);
          coil = 1 - clamp01(p / 0.45);
          drive = thrustOut(p, s.dur) * back;
          // 受けられた一撃は腰まで振り抜かず、後ろ足へ戻す。
          const resK = s.res === 'block' ? 0.45 : s.res === 'armor' ? 0.7 : 1;
          drive *= resK;
          // 攻撃後の戻り（motion_aaa 44）：振り終わりで構えへ一度に戻さず、体が前へ流れ→得物を引き→足を戻し→次の構え
          if (A44) {
            const x = clamp01(p / 0.5), rise = x * x * (3 - 2 * x) * resK;
            const rc = u._rcv && u._rcv.s === s ? u._rcv : (u._rcv = { s, ta: 0, rise: 0, ...rcvForm(u, s, contactWeapon) });
            rc.ta = Math.max(0, s.t - s.dur); rc.rise = rise;
            [drive, step] = rcvAt(rc);
          }
        }
        turn = side * (coil * 0.12 - drive * (contactWeapon === 'sword' ? 0.22 : 0.1));
      } else if (A44 && u._rcv && !action) {
        // 振りが消えた後も、足が戻り切るまで戻りを続ける（次の振りかぶりが来たらそちらへ渡す）
        const rc = u._rcv;
        rc.ta += dt;
        if (rc.ta >= rc.R) u._rcv = null;
        else [drive, step] = rcvAt(rc);
      }
      const weight = 1 - clamp01((u.moving - 0.3) / 1.2);
      const k = Math.min(1, dt * 16);
      u.meleeCoil = (u.meleeCoil || 0) + (coil * weight - (u.meleeCoil || 0)) * k;
      u.meleeDrive = (u.meleeDrive || 0) + (drive * weight - (u.meleeDrive || 0)) * k;
      // 足の踏み込みは胴とは別に戻す（戻りの外では胴と同じ）
      u.meleeStep = (u.meleeStep || 0) + ((step < 0 ? drive : step) * weight - (u.meleeStep || 0)) * k;
      u.meleeTurn = (u.meleeTurn || 0) + (turn * weight - (u.meleeTurn || 0)) * k;
      const c = u.meleeCoil, d = u.meleeDrive, f = u.meleeStep;
      // 刃の届く相手を待つ間も、膝を伸ばして整列しない。
      // 攻撃の間隔・間合いは変えず、本人の相手と実際の距離で構えを深くする。
      const ready = !action && u.target?.alive && !u.target.isStruct
        ? clamp01((u.reach + 2 - this.distTo(u, u.target)) / 2) * weight : 0;
      // 身長や利き足の違いを腰と膝に渡す。攻防の拍子は相手と本人の技に従う。
      const stance = 0.78 + ((u.id * 0.381966) % 1) * 0.44;
      u.body.rotation.x += (-0.1 * c + 0.18 * d) * stance;
      u.body.rotation.y += u.meleeTurn;
      u.body.position.y -= (0.04 * c + 0.055 * f) * stance;
      u.body.position.y -= ready * .045 * stance;
      u.body.rotation.x += ready * .06;
      if (u.shinL && u.shinR) {
        u.legL.rotation.x -= ready * .14 * stance;
        u.shinL.rotation.x += ready * .25;
        u.legR.rotation.x += ready * .09;
        u.shinR.rotation.x += ready * .16 * stance;
        u.legL.rotation.x -= 0.08 * c + 0.2 * f;
        u.shinL.rotation.x += (0.12 * c + 0.34 * f) * stance;
        u.legR.rotation.x -= 0.16 * c - 0.06 * f;
        u.shinR.rotation.x += (0.3 * c + 0.1 * f) * stance;
      }
    } else { u.meleeCoil = 0; u.meleeDrive = 0; u.meleeStep = 0; u.meleeTurn = 0; u._rcv = null; }
    // 馬に押し倒された兵：横に倒れ、脚をたたんでからゆっくり立つ。
    if (H && H.kind === 'trample' && !u.mounted && !u.isPlayer) {
      const k = Math.min(1, H.t / H.dur);
      const down = Math.min(1, k / 0.14) * Math.min(1, (1 - k) / 0.4);
      u.body.rotation.x = -0.25 * down; u.body.rotation.z = H.side * 1.25 * down;
      u.body.position.y = -0.65 * down;
      u.legL.rotation.x = -0.65 * down; u.legR.rotation.x = -0.35 * down;
      if (u.shinL) { u.shinL.rotation.x = 1.2 * down; u.shinR.rotation.x = 0.9 * down; }
    }
    // 軽い形でも、手負いと疲れが息に出る。骨のある人の肩は vitals で動かす。
    const hurt = u.maxHp > 0 ? clamp01((1 - u.hp / u.maxHp) / 0.75) : 0;
    const breathWant = Math.max(hurt, u.fat || 0);
    u.breathHeavy = (u.breathHeavy || 0) + (breathWant - (u.breathHeavy || 0)) * Math.min(1, dt * 1.5);
    u.breathPhase = (u.breathPhase ?? u.id) + dt * (1.8 + u.breathHeavy * 4.5);
    if (!reduceMotion() && (u.moving < 0.1 || u.breathHeavy > 0.15)) {
      u.body.position.y += Math.sin(u.breathPhase) * (0.012 + u.breathHeavy * 0.022) * (1 - Math.min(0.8, u.moving * 0.4));
    }
    // 待つ間の小さな動き（重心・踏みかえ・見回し・話す・持ち替え・手入れ・膝つき・身構え）
    // 本人も座の印（u.jinchu）がある間は動かずにいれば座る（本能寺の前夜の茶席・11/19 クラウドせ。歩けば立つ）
    const idl = (IDLE.on || u._desp || u.jinchu || u.idl?.sit > 0.01) && (!u.isPlayer || u.jinchu || u.idl?.sit > 0.01) && !u.mounted && !kneel ? this.idleFx(u, dt) : null;
    // 立つ兵の構え・受け・踏み込みが重なっても、膝を深く折ったままにしない。
    // 腿と脛を同じ比で戻し、片脚だけ逆に折れた形を避ける。走り・座り・負傷は元の動き。
    if (!u.isPlayer && !u.mounted && !kneel && !H && !u.downed && !u.dragging && !u.climb
      && !u.perch && !u.naka && !u.dodging && !(u.stagger > 0) && !(u.woundRest > 0.01)
      && !(idl?.sit > 0.01) && !(u.idl?.sit > 0.01) && gaitSpeed < 0.8 && u.shinL && u.shinR) {
      const kneeLimit = 0.66;
      if (u.shinL.rotation.x > kneeLimit) {
        u.legL.rotation.x *= kneeLimit / u.shinL.rotation.x;
        u.shinL.rotation.x = kneeLimit;
      }
      if (u.shinR.rotation.x > kneeLimit) {
        u.legR.rotation.x *= kneeLimit / u.shinR.rotation.x;
        u.shinR.rotation.x = kneeLimit;
      }
      u.body.position.y = Math.max(u.body.position.y, -0.09);
    }
    // 片足を段・縁框にかける（戦の側が u.footRestWant 0〜1 を立てた兵だけ。本能寺の縁の信長・要件書10）。止まっている時だけ、ゆっくり上げ下ろし。
    if (u.footRestWant !== undefined || u.footRest > 0.001) {
      const want = u.footRestWant > 0 && !kneel && !H && !u.downed && gaitSpeed < 0.3 && !u.mounted ? u.footRestWant : 0;
      u.footRest = (u.footRest || 0) + (want - (u.footRest || 0)) * Math.min(1, dt * 3);
      if (u.footRest > 0.001 && u.shinL && u.shinR) {
        const k = u.footRest;
        u.legL.rotation.x += (-0.95 - u.legL.rotation.x) * k; u.shinL.rotation.x += (0.85 - u.shinL.rotation.x) * k;
        u.legR.rotation.x += (0.12 - u.legR.rotation.x) * k; u.shinR.rotation.x += (0.06 - u.shinR.rotation.x) * k;
        u.body.rotation.x += 0.07 * k;
      }
    }
    // 矢の雨の下：陣笠を前へ傾けてうつむき、身を低くする
    const dk = u.duckT > this.time ? 1 : 0;
    u.duck = (u.duck || 0) + (dk - (u.duck || 0)) * Math.min(1, dt * 6);
    if (u.duck > 0.01 && !u.isPlayer) { u.body.rotation.x += 0.3 * u.duck; if (u.head && idl) u.head.rotation.x += 0.25 * u.duck; }
    // 前のコマで下げた手の高さを戻す（膝つき・身構えの分）
    if (u.idl && u.idl.hOff) { u.hand.position.y += u.idl.hOff; u.idl.hOff = 0; }
    // 武器の構え（敵が近くて身構えている時も、穂先・筒先を前へ）
    const wType = u.wpnKind || u.lookWeapon || TYPES[u.type].weapon;
    const engaged = !!(u.target || u.atk || u.poseTarget || u.isPlayer && (u.pAtk || u.swing || u.guard || u.guardFlash > 0 || u.strikeT > 0 || u.sweepT > 0)) || !!(idl && idl.low > 0.5);
    u.lh = null;
    if (wType === 'spear') this.poseSpear(u, dt, engaged);
    else if (wType === 'gun') this.poseGun(u, dt, engaged);
    else if (wType === 'sword') this.poseSword(u, dt, engaged);
    else if (wType === 'bow') this.poseBow(u, dt);
    else if (u.look?.standard && u.hand) {
      // 旗持ち：立ち止まると時々幟を左右へ大きく振って隊の在り処を示す。歩く間は風を受けて揺れるだけ
      let z = 0;
      // 布のなびき（SET.flagMotion）は止めたままでも、竿ごと振る動きは安いので残す（kaito 10/28 飛躍の10）
      if (!reduceMotion() && !u.mounted && !u.fleeing && !u.downed && !u.climb) {
        const still = clamp01(1 - (u.moving || 0) * 2), c = (this.time * 0.17 + u.id * 0.37) % 1;
        const wave = c < 0.4 ? Math.sin(c / 0.4 * Math.PI * 2) * Math.sin(c / 0.4 * Math.PI) : 0;
        z = wave * 0.34 * still + (gustAt(this, u.pos.x, u.pos.z) - 0.4) * 0.06;
      }
      u.hand.rotation.z = z;
      // 11/11 要件 P0-8：馬印・幟の傾きで戦況（字なし）。進む＝前へ・退く＝後ろへ・頭が討たれ乱れる＝揺らぐ・潰走＝後ろへ倒れて引きずる
      // 戦前の陣中（prelude.js が u._chore='banner'）：肩に寝かせた幟を、決めた時から起こして立てる
      const jc = u._chore === 'banner' && u.jinchu && !u.jinchu.standing ? u.jinchu : null;
      const lay = jc ? -1.25 * (1 - Math.max(0, Math.min(1, (jc.t - u._choreT) / 2.6))) : 0;
      u.stdLean = (u.stdLean || 0) + (umaLean(u, this.time) + lay - (u.stdLean || 0)) * Math.min(1, (dt || 0.016) * (jc ? 6 : 2.5));
      u.hand.rotation.x = u.stdLean;
    }
    // 膝を着いた鉄砲の頬付け（手本 docs/ashigaru_ref_1101 の ref3）：起こした胸の頬の高さへ筒を前へ・下へ（units.js GUN_KNEEL_AIM）。左手の行き先も同じだけ下げる
    if (idl && wType === 'gun' && idl.sit > 0.01 && !u.mounted && (u.gunPh === 'aim' || u.gunPh === 'fire' || u.gunPh === 'kiri')) { u.hand.position.z += GUN_KNEEL_AIM[0] * idl.sit; u.hand.position.y -= GUN_KNEEL_AIM[1] * idl.sit; if (u.lh) u.lh[1] -= GUN_KNEEL_AIM[1] * idl.sit; }
    if (idl && idl.drop > 0.005) { u.hand.position.y -= idl.drop; idl.hOff = idl.drop; if (u.lh) u.lh[1] -= idl.drop; }
    if (wType === 'spear' && u.woundRest > 0.01 && u.wpn) {
      // 石突きの長さに合わせて拳を置く。地面へ柄を突き通さず、体の右前で杖にする。
      const k = u.woundRest, butt = Math.abs(u.wpn.userData.butt || -1.25);
      u.hand.rotation.x += (-1.42 - u.hand.rotation.x) * k;
      u.hand.rotation.y *= 1 - k;
      u.hand.position.set(0.3, 1.08 - 0.33 * k, 0.18 + 0.25 * k);
      const slide = butt + (0.03 - u.hand.position.y) / Math.max(0.3, Math.sin(-u.hand.rotation.x));
      u.wpn.position.z += (slide - u.wpn.position.z) * k;
    }
    if (near && !u.offscreen) {
      poseArms(u, u.anim);
      if (u.ramGrip && u.armR && u.armL) {
        u.body.updateWorldMatrix(true, false);
        ramArmPoint.copy(u.ramGrip.right); u.body.worldToLocal(ramArmPoint);
        aimArm(u.armR, ramArmPoint.x, ramArmPoint.y, ramArmPoint.z);
        ramArmPoint.copy(u.ramGrip.left); u.body.worldToLocal(ramArmPoint);
        aimArm(u.armL, ramArmPoint.x, ramArmPoint.y, ramArmPoint.z);
      }
      // 11/11 P0-11 戦後の余韻：座り込んだ兵が竹筒を左手で口へ運ぶ（battle_aftermath.js が u._drink を付ける）
      if (u._drink && u._crouch && u.armL) {
        const c = ((this.time + u._drink) % 8) / 8, k = c < 0.35 ? Math.min(1, Math.sin(c / 0.35 * Math.PI) * 1.6) : 0;
        if (k > 0.01) aimArm(u.armL, -0.27 + 0.24 * k, 1.05 + 0.5 * k, 0.3 - 0.16 * k);
      }
      // 11/11 P0-11・4 戦前の陣中（prelude.js が u._chore を付ける）：座って握り飯を口へ・草鞋の紐へ左手を伸ばす
      if (u._chore && u.jinchu && !u.jinchu.standing && u.armL && (u.idl?.sit > 0.5 || u._chore === 'tend')) {
        const T = this.time + u._choreT;
        if (u._chore === 'eat') {
          const c = (T % 4.5) / 4.5, k = c < 0.4 ? Math.min(1, Math.sin(c / 0.4 * Math.PI) * 1.5) : 0;
          aimArm(u.armL, -0.27 + 0.24 * k, 1.0 + 0.55 * k, 0.32 - 0.18 * k);
        } else if (u._chore === 'tend') {
          // 本陣の支度：屈むたびに両手を足もとへ伸ばす（army_move の屈みと同じ周期）
          const c = ((u.jinchu.t + u._choreT) % 5.5) / 5.5, k = c < 0.55 ? Math.sin(c / 0.55 * Math.PI) : 0;
          if (k > 0.05 && u.armR) { aimArm(u.armL, -0.18, 1.0 - 0.55 * k, 0.25 + 0.35 * k); aimArm(u.armR, 0.18, 1.0 - 0.55 * k, 0.25 + 0.35 * k); }
        } else if (u._chore === 'sandal') aimArm(u.armL, -0.12 + 0.05 * Math.sin(T * 5), 0.45, 0.55);
      }
      // 11/11 P0-11・4 残り（馬装備）：馬上の者が身をかがめて左手で腹帯・鐙を確かめ、起きては馬の首をなでる（prelude.js が u._chore='tack'）
      if (u._chore === 'tack' && u.mounted && u._tackJ && !u._tackJ.standing && u.armL) {
        const c = ((u._tackJ.t + u._choreT) % 7) / 7;
        if (c < 0.42) { const k = Math.sin(c / 0.42 * Math.PI); aimArm(u.armL, -0.12 - 0.32 * k, 1.02 - 0.8 * k, 0.36 - 0.12 * k); }
        else if (c > 0.55 && c < 0.85) { const k = Math.sin((c - 0.55) / 0.3 * Math.PI); aimArm(u.armL, -0.12 + 0.06 * k, 1.02 - 0.12 * k + 0.04 * Math.sin(this.time * 6) * k, 0.36 + 0.34 * k); }
      }
    }
    if (u.guardFlash > 0) u.guardFlash -= dt;
    if (u.strikeT > 0) u.strikeT -= dt;
    if (u.slamT > 0) u.slamT -= dt;
    if (u.sweepT > 0) u.sweepT -= dt;
    // 隣の討死へ短く目を向け、終われば普段の見回しへ戻す（軽い兵の首）
    if (u.head && !u.isPlayer && !u.atk && !u.swing) {
      const looking = u.fallenLookLeft > 0 && !u.fleeing && !flightPose && !(u.target && u.target.alive && this.distTo(u, u.target) < 2.5);
      let yaw = looking ? Math.atan2(u.fallenLookX - u.pos.x, u.fallenLookZ - u.pos.z) - u.heading - u.body.rotation.y : 0;
      while (yaw > Math.PI) yaw -= Math.PI * 2; while (yaw < -Math.PI) yaw += Math.PI * 2;
      yaw = Math.max(-0.9, Math.min(0.9, yaw));
      u.fallenLookYaw = (u.fallenLookYaw || 0) + (yaw - (u.fallenLookYaw || 0)) * Math.min(1, dt * 8);
      u.head.rotation.y = (idl ? u.head.rotation.y : 0) + u.fallenLookYaw;
      if (looking) u.head.rotation.x = (idl ? u.head.rotation.x : 0) + 0.12;
      if (u.flightLookActive) { u.head.rotation.y = u.flightLookYaw; u.head.rotation.x = 0.04; }
    }
    if (u.dragging && u.dragging.death?.mercyT == null) {
      u.body.rotation.set(u.dragging.death?.carry > 0 ? 0.18 : 0.42, 0, 0); u.body.position.y -= 0.08;
      const carrying = u.dragging.death?.carry > 0;
      if (u.hand) u.hand.position.set(0.22, carrying ? 1.25 : 0.65, 0.4);
      if (u.armR) { aimArm(u.armR, 0.22, carrying ? 1.25 : 0.65, 0.4); aimArm(u.armL, -0.22, carrying ? 1.25 : 0.65, 0.4); }
      if (u.wpn) u.wpn.visible = false;
    }
    // 指物は風下へなびく
    // 布のなびきは止めたまま、一吹きが渡ると隣の指物も竿ごと揃って煽られ、凪ぐと少しずつ戻る（人ごとの小さなはためきは残す）
    if (u.flag) u.flag.rotation.y = (SET.flagMotion ? this.wind || 0 : 0) - u.heading - Math.PI / 2
      + (reduceMotion() ? 0 : (gustAt(this, u.pos.x, u.pos.z) - 0.4) * 0.3 + Math.sin(this.time * 3.1 + u.id) * 0.1);
    // 11/11 要件 P0-8：指物の傾きで戦況を示す（字なし）。進む＝前へ傾く・下がる＝後ろへ・乱れる＝竿が揺れる・隊の整いが落ちる＝大きく傾く
    if (u.flag) {
      const g = u.group, I = g?.integrity ?? 100;
      let lean = 0;
      if (g && !g.routed && !u.fleeing) lean = g.order === 'retreat' ? -0.16 : (g.order === 'attack' || g.order === 'assault' || g.order === 'move') ? 0.1 : 0;
      if (g?.routed || u.fleeing) lean = -0.5;
      else if (I < 60) lean += (60 - I) / 60 * 0.45 * (u.id % 2 ? 1 : -1);
      const shake = I < 60 && !reduceMotion() ? Math.sin(this.time * 7 + u.id) * (60 - I) / 60 * 0.12 : 0;
      u.flagLean = (u.flagLean || 0) + (lean + shake - (u.flagLean || 0)) * Math.min(1, (dt || 0.016) * 3);
      u.flag.rotation.z = u.flagLean;
    }
    // 12/12 JPjoy t62（関ヶ原 A4 kaito「前を向いているのに馬が別の向き・人が馬と横を向いて座る」）：見回し・怯え(0.9)・相手への向き・斬り合いのひねりが
    //   鞍の上の体（腰ごと）を回し、馬上で横向きに座って見えた。騎乗中は胴のひねりを ±0.3 に収め、人の向きを馬に合わせる（全戦の騎馬・?k1212a4=0 で前）
    if (u.mounted && K1212A4) { const by = u.body.rotation.y; if (by > 0.3) u.body.rotation.y = 0.3; else if (by < -0.3) u.body.rotation.y = -0.3; }
    // 背の馬印（units_look の fixedPart）も同じ物差しで傾ける。変わった時だけ形の行列を作り直す
    if (u.uma) {
      const t = umaLean(u, this.time);
      const v = (u.umaLean || 0) + (t - (u.umaLean || 0)) * Math.min(1, (dt || 0.016) * 2.5);
      if (Math.abs(v - (u.umaLean || 0)) > 0.002) { u.umaLean = v; u.uma.rotation.x = v; u.uma.updateMatrix(); }
    }
  },

  // 12/18 F18（?f18split=1 の時だけ・既定は切＝上の animateBody のまま）：animateBody と同じ中身を五つに分けた版（中身・順は同じ）。
  //   860 行・中身 47KB を越える animateBody は V8 の熱さの物差し（中身の大きさに比例）に届かず殆ど最適化されず、解釈のまま小数の箱を作っていた（docs/status/f18_anim_1218.md）。
  //   上の animateBody を直す時は、ここも同じに直す（作り直す時は animateBodyS〜animatePose を消して python3 prototype/tools/_f18_mksplit.py 入 出）
  animateBodyS(u, dt, near) {
    if (u.alive && !u.dying) advanceGait(this, u, dt);
    // 中・遠景の細かな姿勢は間引いたまま、軽い脚と腰の歩みだけ毎コマ進める。
    // 大河内の遠い攻防は既存の距離別更新へ戻す。近景の技と被弾は省かない。
    const closeAction = !this.world.def.contactBraceObstacles || u.camD < 28;
    const activeWalk = u.moving > 0.01 && (closeAction && (u.target || u.atk || u.swing || u.bind || u.contactBrace > 0.01)
      || u.hit || u.downed || u.climb || u.dodging || u.dragging || u._crouch || u.stagger > 0 || u.woundRest > 0.01);
    if (u.alive && !u.dying && u.qualityTier > 0 && !u.mounted && !activeWalk && !u.vatWant) {
      u.qualityAnimDt = (u.qualityAnimDt || 0) + dt;
      u.mesh.position.copy(u.pos); u.mesh.rotation.y = u.heading;
      // 画面外で影も落とさない兵は、端末がかなり熱い時だけ姿勢の刻みを粗く（見えないので見た目は同じ。画面に入れば次のコマで追いつく）
      const hidden = u.offscreen && !u.shOn && ((window.__heatBackgroundLevel || 0) >= 2 || F72IPPO && u.type !== 'gun' && u.type !== 'bow');
      const every = u.qualityTier === 1 ? (hidden ? 1 / 4 : 1 / 12) : (hidden ? 1.2 : 0.6);
      if (hidden && u.qualityAnimDt < every) return;
      if (u.qualityAnimDt < every) {
        if (u.moving > 0.01 && !u.downed && !u.climb && !u.dodging && !u.hit && !u.dragging &&
            !u._crouch && !(u.stagger > 0) && !(u.woundRest > 0.01) && !(u.contactBrace > 0.01)) {
          const flight = this.world.def.groundedFlightPace && this.world.def.closeBattleWeight
            && !reduceMotion() && !u.isPlayer && (u.fleeing || this.world.def.routedFlightPose && routedPose(u.group));
          const pace = flight ? Math.min(u.moving, (u._flightSpeed || 0) / 2.4) : u.moving;
          const stride = Math.min(pace, this.world.def.strideLimit ?? Infinity);
          const sw = Math.sin(u.anim) * 0.65 * stride, mv = Math.min(1.4, stride);
          u.legL.rotation.x = sw; u.legR.rotation.x = -sw;
          const knee = (0.35 + mv * 0.5) * Math.min(1, mv * 2);
          if (u.shinL) { u.shinL.rotation.x = Math.max(0, -Math.cos(u.anim)) * knee; u.shinR.rotation.x = Math.max(0, Math.cos(u.anim)) * knee; }
          u.body.position.y = Math.abs(Math.sin(u.anim)) * 0.05 * stride;
        }
        return;
      }
      dt = u.qualityAnimDt; u.qualityAnimDt = 0;
    } else if (MEM_TIGHT && this.midPose && u.alive && !u.dying && gouri4aTier(u) && !u.isPlayer && !u.name && !u.isSub && u.camD > 18 &&
        !u.hit && !u.downed && !u.climb && !u.dragging && !u.dodging && !(u.stagger > 0) && !u._crouch && !u.vatWant &&
        !(u.horse?.userData?.horse?.spook) && gouri4aSkip(this.frameNo, u)) {
      // 11/9 kaito「みんなが集まると動けなくなる」：18m より先で戦う兵の手足と得物の構えは二コマに一度（経過はためて次のコマへ渡す）。
      //   体の位置と向きは毎コマ。近い兵・名のある者・打たれた者・倒れる者は毎コマ。馬の骨は下の lazy と同じ拍子
      u.qualityAnimDt = (u.qualityAnimDt || 0) + dt;
      u.mesh.position.set(u.pos.x, u.pos.y, u.pos.z); u.mesh.rotation.y = u.heading;
      return;
    } else if (u.qualityAnimDt) { dt += u.qualityAnimDt; u.qualityAnimDt = 0; }
    // 画面外から向き直った時も、直前の姿勢と時計を保つ。
    u.animDt = (u.animDt || 0) + dt;
    dt = u.animDt; u.animDt = 0; u.animFrame = 0;
    const m = u.mesh;
    syncArmorWear(u, this.hideBlood);
    if (!u.alive || u.dying) {
      if (UKIHATA && u.flag && u.flag.parent && !u.isPlayer) { u.flag.removeFromParent(); u.flag.visible = false; u.flag.userData.groundDetached = true; }   // 12/22 浮く旗
      // 馬上で討たれた：馬が崩れて倒れ、乗り手は鞍ごと地面へ（馬の倒れ方に任せる）
      if (u.mounted && u.horse && u.horse.userData.horse && u.deadT < 4) {
        u.deadT += dt;
        const H = u.horse.userData.horse;
        H.dead = true;
        if (u.horse.visible !== false) animateHorse(u.horse, dt, 0);
        if (u.seat) { u.seat.matrix.copy(H.seat); if (!u.isPlayer) u.seat.matrix.multiply(RIDE.fit); u.seat.matrixWorldNeedsUpdate = true; }
        return;
      }
      if (u.death && !u.mounted) { if (u.death.t < DEATH_END || u.death.aid || u.death.throe > u.death.th) this.animDeath(u, dt, near); else u.deadT += dt; return; }
      if (u.deadT < 1 && !u.mounted) {
        u.deadT += dt;
        const k = Math.min(1, u.deadT / 0.55);
        // 倒れる向きはさまざま（前後・左右）
        if (u.fallAxis === 'z') m.rotation.z = Math.PI / 2 * k * (u.fall || 1) * (k * k);
        else m.rotation.x = -Math.PI / 2 * k * (u.fall || 1) * (k * k);   // 12/30 Kaito（?nanwatch=1・越前）：u.fall は army_combat の討ち取りでしか決めず、ほかの倒れ方では undefined＝向きが NaN で体が消えていた
        m.position.y = u.pos.y - 0.1 * k;
      }
      return;
    }
    // 突かれた半歩を短く刻む。柵・崖・川へは押し出さない。
    if (u.hit && u.hit.stepX !== undefined) {
      const H = u.hit, k = Math.min(1, H.t / (H.stepDur || 0.28)), e = k * k * (3 - 2 * k), d = e - H.step;
      const x = u.pos.x + H.stepX * d, z = u.pos.z + H.stepZ * d;
      // 半歩が終わった後の怯みでは、動かない足場と全ての柵を調べ直さない。
      if (d !== 0 && this.aidWalkable(u, x, z)) { u.pos.x = x; u.pos.z = z; u.pos.y = groundAt(this.world, x, z, u.pos.y); }
      H.step = e;
    }
    m.position.set(u.pos.x, u.pos.y, u.pos.z);
    m.rotation.y = JP85MUKI ? jp85Yaw(u, dt) : u.heading;   // 1/1 雲JP85：騎馬の見せる向きは回る速さの上限つき（?jp85muki=1・既定は前のまま）
    // 11/17 K169（渡る時の水しぶき）：前は斬り合いの踏み込みでしか水が跳ねず、川を歩いて渡る兵の足もとは静かだった。
    //   近くを動く兵が浅瀬・川を渡る時、一人ずつ間を空けて足の前に飛沫と波の輪を出す（全軍で毎秒十五回まで・使い回しの粒）。
    if (u.camD < 30 && u.moving > 0.3 && !u.isPlayer && !u.isStruct && !u.offscreen && !(this._wadeAt > this.time)
      && !(u._wadeAt > this.time) && this.world?.spray && !reduceMotion()) {
      const W = this.world, fx = u.pos.x + Math.sin(u.heading) * 0.35, fz = u.pos.z + Math.cos(u.heading) * 0.35;
      u._wadeAt = this.time + 0.5 + visRnd() * 0.4;   // 12/24 F12：?f12rng の中は見た目の乱数
      if (W.waterFootDepthAt(fx, fz, u.pos.y) > 0.06) {
        this._wadeAt = this.time + 0.066;
        W.spray(fx, fz, u.mounted || u.type === 'cavalry' ? 6 : u.moving > 0.8 ? 4 : 3);
      }
    }
    // 急な坂を走る徒歩の者は、坂に合わせて体を前へ（下り）・後ろへ（上り）傾け、足が坂から浮かないようにする（B060）
    // 12/4 youken A7・motion_aaa 49（坂道）クラウドか：骨のある近い人は体ごと傾けず（上りで反り・下りで前へ倒れる逆の傾きだった）、
    //   humans_motion.js の slopeGait で上りは胸を前へ・下りは腰を落として重心を後ろへ。足は地面に合わせたまま。?k49slope=0 で前
    if (u.camD < 45 && u.moving > 0.6 && !u.isPlayer && !u.mounted && u.type !== 'cavalry' && !u.isStruct && this.world && this.world.heightAt && !(SLOPE49 && u.human)) {
      const sx = Math.sin(u.heading) * 0.7, sz = Math.cos(u.heading) * 0.7, W0 = this.world;
      const sl = (groundAt(W0, u.pos.x + sx, u.pos.z + sz, u.pos.y) - groundAt(W0, u.pos.x - sx, u.pos.z - sz, u.pos.y)) / 1.4;
      if (Math.abs(sl) > 0.2) { m.rotation.order = 'YXZ'; m.rotation.x = -Math.atan(sl) * 0.55; u._slopeT = true; }
      else if (u._slopeT) { u._slopeT = false; m.rotation.x = 0; }
    } else if (u._slopeT) { u._slopeT = false; m.rotation.x = 0; }
    // 梯子を登っている間（siege_ladder.js。docs C3）：登る形だけ出し、歩き・構えは出さない
    if (u.climb) { this.poseClimb(u, dt); return; }
    // 鞍から引き落とされた者（army_combat の pullOff）：鞍の高さから横へずり落ちて地に伏せ、最後の 0.9 秒で起き上がる
    if (u.downed) {
      const D = u.downed; D.t += dt;
      const e = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
      const tt = Math.min(D.t, 0.62), sl = 1 - e(D.t / 0.55);
      const b = e(D.t / 0.5) * (1 - e((D.t - D.dur + 0.9) / 0.9));
      // 前へ投げ出された者（horseShot の pitch）はうつ伏せに、ほかは横へ
      m.rotation.order = 'YXZ'; m.rotation.set(D.pitch ? Math.PI / 2 * 0.9 * b : 0, u.heading, D.pitch ? 0 : -D.side * Math.PI / 2 * 0.92 * b);
      m.position.set(u.pos.x + D.ox * sl, u.pos.y + Math.max(0, RIDE.y + 0.2 + 0.6 * tt - 4.9 * tt * tt) * (D.t < 0.62 ? 1 : 0) + 0.11 * Math.sin(b * Math.PI / 2), u.pos.z + D.oz * sl);
      u.stagger = Math.max(u.stagger || 0, D.dur - D.t); u.mv && (u.mv.x = u.mv.z = 0);
      if (D.t >= D.dur) { u.downed = null; m.rotation.order = 'XYZ'; m.rotation.set(0, u.heading, 0); }
    }
    // 寝床に仰向けに横になる（本能寺の前夜・要件20「一度横になる」・11/19 クラウドせ）。u.lieWant 0/1 へゆっくり寄せ、頭は背の側へ倒す
    if (u.lieWant !== undefined || u.lieK > 0.001) {
      const want = u.lieWant > 0 ? 1 : 0;
      u.lieK = (u.lieK || 0) + (want - (u.lieK || 0)) * Math.min(1, dt * (reduceMotion() ? 20 : 1.8));
      const k = u.lieK * u.lieK * (3 - 2 * u.lieK);
      if (k > 0.002) {
        m.rotation.order = 'YXZ'; m.rotation.x = -Math.PI / 2 * 0.97 * k;
        m.position.y = u.pos.y + 0.16 * k;
        u.mv && (u.mv.x = u.mv.z = 0);
      } else if (want === 0) { u.lieK = 0; u.lieWant = undefined; m.rotation.x = 0; m.position.y = u.pos.y; }
    }
    if (u.fireT > 0) u.fireT -= dt;
    // 自分（プレイヤー）の振りと崩れの時計（兵は act で進める）
    if (u.isPlayer) { if (u.swing) { u.swing.t += dt; if (u.swing.t > u.swing.dur + 0.3) u.swing = null; } if (u.hit) { u.hit.t += dt; if (u.hit.t > u.hit.dur) u.hit = null; } }
    // 中景の焼いた動き（crowd_vat.js）で描く兵も、遠い兵と同じく手足と得物の構えを計算しない
    if ((!near && !u.jinchu) || u.offscreen || (u.imp && !u.isPlayer) || u.vatWant) {
      if (u.wpn && u.wpn.userData.gunMade) {
        u.wpn.userData.loadPowder.visible = u.wpn.userData.loadBall.visible = false;
      }
      // 12/05 F11：傷んだ仲間を担ぐ・引きずる助け手（u.dragging・介錯でない）は、近い兵だけ得物を隠していた（下の 1171 行）。遠い兵は両腕を担ぎの形へ上げたまま
      //   槍・鉄砲が宙に残った（野田福島で拳から 0.3〜0.56m）。遠くても隠す。戻すのは助けの終わり（finishAid・units.js）。?carryhide=0 で前
      if (CARRY_HIDE && u.dragging && u.dragging.death?.mercyT == null && u.wpn) u.wpn.visible = false;
      // まとめて描いている遠い兵（体を隠してある）は、体の揺れも得物のしなりも見えないので計算しない
      if (u.offscreen || u.imp && !u.isPlayer || u.vatWant) return;
      if (u.wpn) flexSpear(u.wpn, dt, false, 0);
      // 遠くの兵（手足は省く）：体だけ小さく揺らし、ゆっくり見回す（安い動き。一人ずつ時をずらす）
      if (IDLE.on && !u.offscreen && !u.isPlayer && !u.mounted && u.body && u.moving < 0.1 && !u._desp) {
        const p = u.id * 0.618;
        u.body.rotation.z = Math.sin(this.time * (0.9 + (p % 1) * 0.6) + p * 40) * 0.06;
        u.body.rotation.y = Math.sin(this.time * (0.4 + (p * 7 % 1) * 0.3) + p * 17) * 0.4;
        u.body.rotation.x = Math.sin(this.time * 0.7 + p * 9) * 0.04;
        u.body.position.y = Math.sin(this.time * 1.8 + u.id) * 0.015;
      }
      return;
    }
    this.animateNear(u, dt, near);
  },

  animateNear(u, dt, near) {
    // 被弾でのけぞる／混乱してふらつく
    if (u.recoil > 0) u.recoil -= dt;
    // 打たれた崩れ（u.hit）：素早く崩れて、ゆっくり戻る
    const H = u.hit;
    let hx = 0, hz = 0, hy = 0;
    if (H) {
      const k = H.t / H.dur, e = (k < 0.18 ? k / 0.18 : Math.max(0, (1 - k) / 0.82)) * (H.amp ?? 1);
      if (H.kind === 'recoil') hx = -0.32 * e;
      else if (H.kind === 'flinch') { hx = -0.1 * e; hz = H.side * 0.05 * e; }
      else if (H.kind === 'side') { hx = -0.08 * e; hz = H.side * 0.3 * e; }
      else if (H.kind === 'stumble') hx = 0.32 * e;
      // 泥・坂で転んだ者：前へ深く崩れて手をつき、ゆっくり起き上がる
      else if (H.kind === 'kneel' && H.tumble) hx = 0.6 * Math.min(1, k / 0.12) * Math.min(1, (1 - k) / 0.45);
      // 刃に引かれる肩、穂先に押される胸を、今ある怯みの時計で動かす。
      if (H.res !== 'block' && H.res !== 'armor') {
        if (H.wkind === 'kesa' || H.wkind === 'gyaku' || H.wkind === 'yoko' || H.wkind === 'sweep') hy = (H.side || 1) * 0.2 * e;
        else if ((H.wkind === 'thrust' || H.wkind === 'tsuki') && H.kind === 'recoil') hx -= 0.06 * e;
      }
      const cut = !u.mounted && !u.isPlayer ? cutReaction(H, u.id) : 0;
      if (cut === 1) { hx += 0.3 * e; hy += (H.side || 1) * 0.22 * e; }
      else if (cut === 2) { hx -= 0.2 * e; hz += (H.side || 1) * 0.22 * e; }
      else if (cut === 3) { hx += 0.16 * e; hz -= (H.side || 1) * 0.25 * e; }
    }
    // のけぞり・突きの踏み込み・走りの前傾
    // 走るほど胸が前へ倒れる（u.moving は 0〜1。骨の人は自前の前傾があるので u._runLean を引いて使う）
    u._runLean = !u.mounted && !u.fleeing ? Math.max(0, u.moving - 0.35) * 0.17 : u.fleeing ? Math.max(0, u.moving - 0.3) * 0.3 : 0;
    u.body.rotation.x = u.recoil > 0 ? -0.28 * (u.recoil / 0.22) : u.strikeT > 0 ? 0.2 * Math.sin((1 - u.strikeT / 0.2) * Math.PI) : u._runLean;
    u.body.rotation.x += hx + (u.mounted ? 0 : u.stanceLean || 0);
    // 鍔迫り合いの間は胸を相手へ寄せる
    if ((u.bindPoseT || 0) > this.time && !u.isPlayer && !u.mounted && !reduceMotion()) u.body.rotation.x += 0.14 * Math.min(1, (u.bindPoseT - this.time) / 0.15);
    // 崩れかけの兵は、ちらちらと後ろを振り返る
    // 隊が崩れた直後も、逃げる肩越しの確認へ渡す。待機の大きな見回しを重ねない。
    const flightPose = this.world.def.routedFlightPose && routedPose(u.group);
    const scared = u.group && (u.group.morale < 32 || (u.group.st5 === 'FALLBACK' || u.group.st5 === 'DISORDER') && !u.atk && !u.swing && !u.target) && !u.isPlayer && !u.fleeing && !flightPose;   // 11/11 備の乱れ・退きでも振り返る
    // 薙ぎのひねり、立ち止まったときの見回し
    u.body.rotation.y = scared && Math.sin(this.time * 0.9 + u.id) > 0.55 ? Math.sign(Math.sin(u.id)) * 0.9 : u.sweepT > 0 ? Math.sin((1 - u.sweepT / 0.35) * Math.PI * 2) * 0.35 : (u.moving < 0.1 && !u.target && !u.isPlayer && !flightPose ? Math.sin(this.time * 0.35 + u.id * 1.7) * 0.22 : 0);
    u.body.rotation.y += hy;
    // 勝鬨・鼓舞で槍を掲げる
    if (u.cheer > 0) u.cheer -= dt;
    u.body.rotation.z = (u.confused > 0 ? Math.sin(this.time * 7 + u.id) * 0.12 : 0) + hz;
    // 敗走は直立の行軍と分ける。肩越しに短く確かめても、進む向きと速さは保つ。
    const weighted = this.world.def.closeBattleWeight && !reduceMotion() && !u.isPlayer && !u.mounted;
    const flightSpeed = this.world.def.groundedFlightPace && weighted
      ? Math.min(u.moving, (u._flightSpeed || 0) / 2.4) : u.moving;
    // 退路で仲間に詰まった時は、肩だけでなく脚と腰も進んだ分だけ動かす。
    // 骨のある人は別に実際の移動を読んでいる。こちらは簡略な体の足運び。
    const groundedFlight = this.world.def.groundedFlightPace && weighted && (u.fleeing || flightPose);
    // 詰まった逃げ足は、加えた前傾だけでなく通常の走りの前傾もほどく。
    // 怯み・反動・突きの姿はそのまま残す。
    if (groundedFlight && !(u.recoil > 0) && !(u.strikeT > 0) && u.moving > 1.1) {
      u.body.rotation.x -= 0.12 * (1 - clamp01((flightSpeed - 0.2) / 0.9));
    }
    const gaitSpeed = groundedFlight ? flightSpeed : u.moving;
    // 11/19 K365 cloud-40：深手で歩く兵（退く手負い・命が三割を切って動く兵）は片足を引きずる。歩く速さに合わせて強まり、止まれば消える
    const limpK = !u.mounted && !u.isPlayer && !u.fleeing && u.hp > 0 && (u.woundOut || u.hp < u.maxHp * 0.3) && !u.atk && !u.swing && !u.hit ? Math.min(1, gaitSpeed * 2) : 0;
    const limpSide = u.id % 2 ? 1 : -1;   // 引きずる脚（1＝右・-1＝左）
    // K682 要件書13（kaito 11/25 流血）：深手で血の止まらない兵（刃・矢の傷で出血のある者）は、歩くと地面へ小さな血の滴を点々と落とす。
    //   Bleed3（命三割）＝一〜二歩に一滴・Bleed4（一割半）＝半〜一m に一滴。打撃・甲冑の傷（出血0）は落とさない。寄り（26m 内）だけ・滴は同時十四まで。?k682drip=0 で前
    if (K682DRIP && limpK > 0 && u.wounds && u.wounds.bleed > 0.0012 && u.camD < 26 && !this.hideBlood && !u.offscreen) {
      u._dripD = (u._dripD || 0) + gaitSpeed * dt;
      const crit = u.hp < u.maxHp * 0.15, gap = u._dripGap || (u._dripGap = crit ? 0.5 + Math.random() * 0.5 : 1 + Math.random());
      if (u._dripD >= gap) {
        u._dripD = 0; u._dripGap = 0;
        let n = 0; for (const q of this.stains || []) if (q.drip && q.m.visible) n++;
        if (n < 14 && bloodLv()) {
          const sd = limpSide * 0.12, c = Math.cos(u.heading || 0), s2 = Math.sin(u.heading || 0);
          const o = this.stain(u.pos.x + c * sd + (Math.random() - 0.5) * 0.08, u.pos.z - s2 * sd + (Math.random() - 0.5) * 0.08, 0.12 + Math.random() * 0.06, 45);   // 染みの絵は縁が淡く、芯は板の四割ほど＝芯で四〜七cm
          if (o) { o.drip = true; o.op = Math.min(0.95, o.op + 0.12); o.m.material.opacity = o.op; }   // 滴は小さく濡れて濃い（土の茶に沈まない）
        }
      }
    }
    const escaping = weighted && (u.fleeing || flightPose) && flightSpeed > 0.2 && !H && !u.atk && !u.swing && !u.downed && !u.climb && !(u.stagger > 0);
    // 長く左右へ揺れ続けず、一瞬だけ肩越しに確かめる。入りと戻りで肩の速さもつなぐ。
    const glanceCycle = (this.time + u.id * 0.618) / (4.8 + (u.id % 7) * 0.4);
    const glancePhase = (glanceCycle % 1) * (4.8 + (u.id % 7) * 0.4) / 0.85;
    const glance = escaping && glancePhase < 1 ? Math.sin(glancePhase * Math.PI) ** 2 : 0;
    // 首も肩と同じ拍子へ。骨の人にもこの値を渡し、独立した見回しで逆を向かせない。
    u.flightLookActive = !!(this.world.def.routedFlightPose && !u.isPlayer && !u.mounted &&
      (u.fleeing || flightPose) && !H && !u.atk && !u.swing && !u.downed && !u.climb && !(u.stagger > 0));
    u.flightLookYaw = u.flightLookActive ? ((u.id + Math.floor(glanceCycle)) % 2 ? -1 : 1) * glance * 0.62 : 0;
    if (escaping) {
      u.body.rotation.x += 0.12 * Math.min(1.4, flightSpeed);
      u.body.rotation.y += ((u.id + Math.floor(glanceCycle)) % 2 ? -1 : 1) * glance * 0.48;
    }
    // 打たれた手応え：のけぞり、大きく崩れたら膝をつく（吹き飛ばしはしない）
    if (u.flinchT > 0) u.flinchT -= dt;
    // 泥地を歩いた分だけ泥はねが付く。本人も敵味方も同じで、一度付けば部品を作り直さない。
    if (!u.mounted && u.moving > 0.15 && !u.armorWear?.mud && (this.world.def.muddy || this.rain > 0.3)) {
      u.mudWalk = (u.mudWalk || 0) + dt * u.moving;
      if (u.mudWalk > 3) markArmor(u, 'mud', null, this.hideBlood);
    }
    // 伏兵（bhelp.js enemyGroup の o.ambush）：動き出す・敵を見つけるまで、しゃがんで旗を倒した姿のまま（合図で立ち上がる）
    if (u._crouch && !u._nest && (u.moving > 0.15 || u.target)) u._crouch = false;
    // 深手でも動く・戦う時は立つ。安全に立ち止まる間だけ、片膝と柄で体を支える。
    // 隊の敗走が先に決まった者も、逃げ始める前に休息の片膝へ戻さない。
    const rest = u.hp > 0 && u.hp < u.maxHp * 0.3 && u.moving < 0.1 && !u.atk && !u.swing && !u.hit && !u.fleeing && !flightPose && !u.dragging && !u.dodging && !u._crouch && !(u.target?.alive && this.distTo(u, u.target) < 3.5) && !u.mounted && !u.isPlayer && !restStand(u);
    u.woundRest = (u.woundRest || 0) + ((rest ? 1 : 0) - (u.woundRest || 0)) * Math.min(1, dt * (rest ? 3 : 8));
    if (rest && !u.armorWear?.mud) markArmor(u, 'mud', null, this.hideBlood);
    // 馬防柵の内の塹壕：柵のすぐ後ろで立ち止まった鉄砲は、膝をついて柵の間から撃つ（『甲冑と戦国の攻城兵器』の図）
    if (u.type === 'gun' && !u.mounted && !u.isPlayer && ((u._trenchT = (u._trenchT || 0) - dt) <= 0)) { u._trenchT = 0.9 + (u.id % 5) * 0.1; u._trench = inTrench(this, u); }
    const trench = !!u._trench && u.type === 'gun' && u.moving < 0.15 && !u.fleeing && !flightPose && !u.mounted && !u.isPlayer;
    const kneel = ((u.stagger > 0.7 && u.hit?.res !== 'block') || u._crouch || trench) && !u.mounted && !u.isPlayer;
    this.animateBrace(u, dt, near, H, flightPose, weighted, gaitSpeed, limpK, limpSide, trench, kneel);
  },

  animateBrace(u, dt, near, H, flightPose, weighted, gaitSpeed, limpK, limpSide, trench, kneel) {
    // 相手の間合いへ入った徒歩は腰を落として受ける。攻撃・移動・当たりの値は変えない。
    const braceWeapon = u.wpnKind || u.lookWeapon || TYPES[u.type].weapon;
    const rangedBrace = this.world.def.contactBraceObstacles && (braceWeapon === 'gun' || braceWeapon === 'bow');
    // 大河内の高画質では、無効になった前列を飛ばして今支えられる肩を選ぶ。
    // 既存の候補と間引き探索を使い、兵の位置や斬り合う人数は変えない。
    const checkedFront = this.world.def.contactBraceObstacles;
    const front = rangedBrace ? null : (checkedFront ? braceSupport(u, u._contactFront) : u._contactFront?.alive) ? u._contactFront
      : (checkedFront ? braceSupport(u, u._lineFront) : u._lineFront?.alive) ? u._lineFront
      : (checkedFront ? braceSupport(u, u.pressBack) : u.pressBack?.alive) ? u.pressBack : braceFront(this, u);
    const contactWeapon = u.wpnKind || u.lookWeapon || TYPES[u.type].weapon;
    const frontTarget = checkedFront ? braceFoe(front)
      : front?.swing?.target || front?.atk?.target || front?.target || front?.poseTarget;
    const frontWeapon = front && (front.wpnKind || front.lookWeapon || TYPES[front.type].weapon);
    // 前列の参照が残っても、後ろや脇へ退いた肩を押し続けない。
    // 既存の参照だけを読み、探索・兵の位置・攻撃の間隔は変えない。
    const frontAhead = !this.world.def.contactBraceObstacles || !front ||
      ((front.pos.x - u.pos.x) * Math.sin(u.heading) + (front.pos.z - u.pos.z) * Math.cos(u.heading) > 0.35 &&
        Math.cos(front.heading - u.heading) > 0.5);
    // 列が崩れても、実際に斬り結ぶ前の味方へ肩を寄せた時は踏ん張る。
    const closeFront = frontAhead && front && frontTarget?.alive && !frontTarget.isStruct
      && (frontWeapon === 'spear' || frontWeapon === 'sword') && frontTarget.team !== u.team
      && this.distTo(front, frontTarget) < Math.min(5.4, (front.reach || 2) + 1)
      && u.moving < 1.2 && Math.abs(front.pos.y - u.pos.y) < 0.6;
    // 共通の後列も前の味方の攻防へつなぐ。既にある前列の参照だけを使い、兵を探し直さない。
    const rearPress = frontAhead && front && front.team === u.team && !front.fleeing && !front.dying && !front.mounted
      // 鉄砲・弓の射撃先を、前列が斬り結んでいる相手と取り違えない。
      // 槍の後列は、前列が間合いへ入った時か実際に踏ん張る時だけ支える。
      && (!this.world.def.contactBraceObstacles ||
        (frontWeapon === 'spear' || frontWeapon === 'sword') && (closeFront || front.contactBrace > 0.2))
      // 崩れた前列の残った構えを、後列へ押し合いとして伝えない。
      && !(this.world.def.contactBraceObstacles && (front.downed || front.woundOut || front.dragging || front.dodging || this.world.def.routedFlightPose && routedPose(front.group)))
      && (closeFront || ((front.target?.alive || front.contactBrace > 0.2) && u.moving < 0.8))
      && (contactWeapon === 'spear' || contactWeapon === 'sword')
      ? clamp01(((closeFront && this.world.def.rearSpearSupport ? 3.1 : closeFront ? 2.2 : 2.0) - this.distTo(u, front)) / 1.1) * (closeFront ? 0.95 : 0.8) : 0;
    // 近接の溜め・振り・戻しでも踏ん張りを保つ。攻撃のたびに腰と両膝が伸び切るのを防ぐ。
    // 前列が応戦している間も、見張っている近い敵へ槍を構える。
    // 既存の見張り先だけを使う描画用の間合い。狙い・移動・攻撃の判断は変えない。
    u.poseTarget = null;
    if ((contactWeapon === 'spear' || contactWeapon === 'sword') && !u.isPlayer && !u.mounted
      && !u.fleeing && !u.dropped && !u.downed && !u.dragging && !kneel
      && !u.target && u.watch?.alive && !u.watch.isStruct && u.watch.team !== u.team) {
      const dx = u.watch.pos.x - u.pos.x, dz = u.watch.pos.z - u.pos.z;
      const d = hyp(dx, dz);
      if (d < (contactWeapon === 'spear' ? 6.2 : 3.2) && Math.abs(u.watch.pos.y - u.pos.y) < 2
        && dx * Math.sin(u.heading) + dz * Math.cos(u.heading) > d * 0.65) u.poseTarget = u.watch;
    }
    // 二列目は前列の敵へ備える。攻撃先にはせず、既存の前列の参照だけを借りる。
    const supportFoe = closeFront && rearPress > 0.1 ? frontTarget : null;
    if (supportFoe && contactWeapon === 'spear' && !u.target && !u.isPlayer && !u.mounted
      && !u.fleeing && !u.dropped && !u.dragging && !u.downed && !kneel && u.camD < 32) {
      const dx = supportFoe.pos.x - u.pos.x, dz = supportFoe.pos.z - u.pos.z;
      const d = hyp(dx, dz);
      if (d < 6.2 && dx * Math.sin(u.heading) + dz * Math.cos(u.heading) > d * 0.85) u.poseTarget = supportFoe;
    }
    // 頭越しの構えの高さは槍の処理で前列との段差から一度だけ決める。
    // 前列のすぐ後ろでは、その相手へ構える。独自の見回しで槍列をばらばらにしない。
    // 既存の接触相手だけを読む。標的・位置・攻撃の判断には使わない。
    if (!u.poseTarget && !u.target && !u.atk && !u.swing && rearPress > 0.1
      && !u.isPlayer && !u.mounted && !u.fleeing && !u.dropped && !u.downed
      && !u.dragging && !kneel
      // 接敵した前列への槍は、上で確かめた向きと近景の条件を守る。
      && (contactWeapon !== 'spear' || (!closeFront && u.camD < 32))
      && frontTarget?.alive && !frontTarget.isStruct && frontTarget.team !== u.team) {
      const dx = frontTarget.pos.x - u.pos.x, dz = frontTarget.pos.z - u.pos.z;
      const d = hyp(dx, dz);
      if (d < 6.2 && dx * Math.sin(u.heading) + dz * Math.cos(u.heading) > d * 0.65) u.poseTarget = frontTarget;
    }
    const meleeAction = (contactWeapon === 'spear' || contactWeapon === 'sword')
      && ((u.atk && !u.atk.ranged && !u.atk.bow) ? u.atk : u.swing);
    // 位置を持たない相手は人体の構えに使わない。
    const contactCandidate = checkedFront ? braceFoe(u) : meleeAction?.target || u.target || u.poseTarget;
    const contactTarget = contactCandidate?.pos ? contactCandidate : null;
    let contact = !u.mounted && !u.isPlayer && !u.fleeing && !u.downed && !kneel && !u.hit
      && (!(u.atk || u.swing) || meleeAction)
      ? Math.max(rearPress,
        contactTarget?.alive && !contactTarget.isStruct && contactTarget.team !== u.team && u.moving < 1.8
          ? (1 - clamp01((u.moving - 0.6) / 1.2) * 0.65) * clamp01(((contactWeapon === 'spear' ? 5.4 : 3.2) - this.distTo(u, contactTarget)) / 2.2) * (meleeAction ? 0.75 : 1) : 0) : 0;
    let contactObstructed = false;
    if (contact > 0 && this.world.def.contactBraceObstacles) {
      const t = contactTarget || front;
      // 向き直る途中は肩から押さず、正面を向くにつれて腰を落とす。
      const dx = t.pos.x - u.pos.x, dz = t.pos.z - u.pos.z;
      const facing = (dx * Math.sin(u.heading) + dz * Math.cos(u.heading)) / Math.max(0.01, hyp(dx, dz));
      contact *= clamp01((facing - 0.45) / 0.4);
      // 敵の背や脇を斬る時は、向かい合って柄を押す姿をほどく。
      // 味方の後列が前列を支える姿と、攻撃そのものの時計は保つ。
      const opposing = t.team !== u.team
        ? -(dx * Math.sin(t.heading) + dz * Math.cos(t.heading)) / Math.max(0.01, hyp(dx, dz)) : 1;
      contact *= clamp01((opposing - 0.2) / 0.45);
      // 逃げる相手、木戸を突く時や段の上下では、相手の肩を押す姿にしない。
      // 相手が替わった時はすぐ調べ、同じ相手との壁の調べは間を空ける。
      if (opposing <= 0.2 || !t.alive || this.world.def.routedFlightPose && (t.fleeing || routedPose(t.group)) || t.isStruct || t.downed || t.woundOut || t.dying || t.climb || Math.abs(t.pos.y - u.pos.y) >= 1.4) {
        contact = 0; contactObstructed = true;
      }
      else {
        if (u._braceTarget !== t || this.time >= (u._braceCheckAt || 0)) {
          u._braceTarget = t; u._braceCheckAt = this.time + 0.3 + (u.id % 5) * 0.03;
          u._braceBlocked = this.wallBetween(u.pos, -1, t.pos);
        }
        if (u._braceBlocked) { contact = 0; contactObstructed = true; }
      }
    }
    // 敗走へ移った肩と膝は早めにほどく。隊が崩れてから個人が逃げ始める間も同じ扱い。
    const release = this.world.def.routedFlightPose && (u.fleeing || flightPose);
    // 大河内の斬り合いでは、残った押し姿を敗走・回避・救助へ重ねない。
    // 倒れた相手や救助・回避中の相手へは、残った踏ん張り姿も重ねない。
    // 討死・離脱や遮りで接触が切れた拍子には、残った受けと押し返しもほどく。
    const lostContact = contactObstructed || this.world.def.contactBraceObstacles && contactTarget &&
      (!contactTarget.alive || contactTarget.downed || contactTarget.woundOut || contactTarget.dying || contactTarget.climb || contactTarget.dragging || contactTarget.dodging ||
        this.world.def.routedFlightPose && (contactTarget.fleeing || routedPose(contactTarget.group)));
    const braceInterrupted = rangedBrace || lostContact || release || this.world.def.contactBraceObstacles && (u.downed || u.dragging || u.dodging || u.climb);
    u.braceInterrupted = !!braceInterrupted;
    if (braceInterrupted) contact = 0;
    u.contactBrace = (u.contactBrace || 0) + (contact - (u.contactBrace || 0)) * Math.min(1, dt * (braceInterrupted ? 14 : 7));
    const braceSide = u.id % 2 ? 1 : -1;
    const braceWeight = 0.65 + ((u.id * 0.618) % 1) * 0.7;
    const braceSway = reduceMotion() ? 0 : Math.sin(this.time * (1.6 + (u.id % 5) * 0.17) + u.id * 2.399) * 0.04;
    // 相手の一撃に合わせて後ろ足へ重さを預け、振り終わると前へ戻す。
    // 待つ兵の同じ周期の揺れを避ける。敵の探索や当たりの変更はせず、今の相手の時計だけを読む。
    const foe = contactTarget, wind = foe?.atk;
    // 大河内の鉄砲・弓には、柄で受けて押し返す姿を重ねない。
    const strike = this.world.def.contactBraceObstacles && (foe?.swing?.ranged || foe?.swing?.bow)
      ? null : foe?.swing;
    const weapon = u.wpnKind || u.lookWeapon || TYPES[u.type].weapon;
    let load = 0;
    if (contact > 0 && !reduceMotion() && !u.atk && !u.swing && !u.hit && !u.dodging
      && (weapon === 'spear' || weapon === 'sword') && foe?.alive
      && Math.abs(angleDiff(u.heading, this.faceTo(u, foe))) < 1.1) {
      // 後列も、前の味方へ来た一撃を見て身構える。独立した周期の演技にしない。
      const receiving = rearPress > 0.1 && frontTarget === foe ? front : u;
      if ((wind?.target === u || wind?.target === receiving) && !wind.ranged && !wind.bow) {
        const p = clamp01(1 - wind.t / Math.max(0.05, wind.dur || foe.windup));
        load = 0.65 * p * p * (3 - 2 * p);
      } else if (strike?.target === u || strike?.target === receiving) {
        // 命中する拍子まで受けを強め、振り終わりから手と腰を戻す。
        // 見た目の受けだけ。防御の成否・攻撃の時計・当たりは変えない。
        const at = strike.dur * (strike.at ?? 0.5);
        const into = clamp01(strike.t / Math.max(0.05, at));
        const out = clamp01((strike.t - at) / Math.max(0.12, strike.dur - at + 0.18));
        load = (0.65 + 0.35 * into) * (1 - out * out * (3 - 2 * out));
        // 実際に柄や鎧で止めた拍子を、受け手の後ろ膝にも返す。
        // 攻め手の contactStop と同じ打点を使い、無関係な周期で揺らさない。
        const after = contactAfter(strike);
        if (after >= 0 && after < 0.24)
          load = Math.max(load, Math.sin(after / 0.24 * Math.PI));
      }
      if (load > 0) {
        const incoming = wind?.target === u || wind?.target === receiving ? wind : strike;
        u.contactHigh = incoming.kind === 'slam' || incoming.kind === 'kesa' || incoming.kind === 'gyaku' ? 1 : 0;
        u.contactSide = incoming.side || incoming.dir || braceSide;
      }
    }
    if (!braceInterrupted && contact > 0 && rearPress > 0 && !reduceMotion()) {
      // 前の胸が押し返された分を一拍遅れて受ける。全員を同じ周期で揺らさない。
      const hit = front.hit, swing = front.swing;
      const recoil = hit ? Math.sin(clamp01(hit.t / Math.max(0.05, hit.dur)) * Math.PI) * (hit.amp ?? 1) : 0;
      // 前列の突き戻しも後列へ渡し、受けから押し返しまで腰・膝・槍をつなぐ。
      const recover = swing && !swing.ranged && !swing.bow
        ? Math.sin(clamp01(swing.t / Math.max(0.05, swing.dur)) * Math.PI) * 0.45 : 0;
      load = Math.max(load, Math.min(1, Math.max(front.contactLoad || 0, front.contactStop || 0, recoil, recover)) * rearPress);
    }
    if (contactDt !== dt) {
      contactDt = dt;
      contactFast = 1 - Math.exp(-dt * 22);
      contactSlow = 1 - Math.exp(-dt * 7);
      contactParry = 1 - Math.exp(-dt * 18);
    }
    u.contactLoad = (u.contactLoad || 0) + (load - (u.contactLoad || 0)) * (load > (u.contactLoad || 0) ? contactFast : contactSlow);
    // 自分の突きの出入りを腰と膝へ渡す。判定・移動は触らず、柄だけが往復する姿を避ける。
    const ownStrike = meleeAction && u.swing;
    const strikePhase = ownStrike ? clamp01(ownStrike.t / Math.max(0.05, ownStrike.dur)) : 0;
    const drive = contact > 0 && !reduceMotion() && ownStrike
      ? (ownStrike.kind === 'thrust' || ownStrike.kind === 'charge'
        ? thrustOut(strikePhase, ownStrike.dur)
        // 薙刀の払い・刀の斬り下ろしも、実際の打点へ前膝を沈めて戻す。
        : Math.sin(Math.PI * 0.5 * clamp01(strikePhase / Math.max(0.1, ownStrike.at ?? 0.5)))
          * (1 - clamp01((strikePhase - (ownStrike.at ?? 0.5)) / Math.max(0.1, 1 - (ownStrike.at ?? 0.5))))) : 0;
    u.contactDrive = (u.contactDrive || 0) + (drive - (u.contactDrive || 0)) * contactFast;
    // 実際に柄や鎧へ止められた拍子だけ肩と後ろ膝へ返す。空振りでは揺らさない。
    // 攻撃の結果と時計を読むだけで、判定や移動は変えない。
    let stopped = 0;
    if (contact > 0 && ownStrike && !reduceMotion() && !u.hit && !u.dodging
      && (ownStrike.res === 'block' || ownStrike.res === 'armor')) {
      const after = contactAfter(ownStrike);
      if (after > 0 && after < 0.3) stopped = Math.sin(after / 0.3 * Math.PI) * (ownStrike.res === 'block' ? 1 : 0.6);
    }
    u.contactStop = (u.contactStop || 0) + (stopped - (u.contactStop || 0)) * Math.min(1, dt * 18);
    // 一律に穂先を揺らすだけでなく、目前の敵の打ち筋へ柄を差し入れる。
    // 見た目だけの受け替え。防御の成否・当たり・兵の位置には使わない。
    const incoming = wind?.target === u && !wind.ranged && !wind.bow ? wind : strike?.target === u ? strike : null;
    const parry = incoming && foe.alive && !foe.dying && u.camD < 36 && !u.isPlayer && !u.mounted
      && !u.atk && !u.swing && !u.hit && !u.dodging && !u.downed && !(u.stagger > 0)
      && !(u.cheer > 0) && !u._spearCrowded && !reduceMotion()
      && Math.abs(angleDiff(u.heading, foe.heading + Math.PI)) < 1.1 ? load * contact : 0;
    const high = incoming && (incoming.kind === 'slam' || incoming.kind === 'kesa' || incoming.kind === 'gyaku');
    const parrySide = incoming ? -(incoming.dir || incoming.side || (foe.id % 2 ? 1 : -1)) : 1;
    const parryK = parry > (u.contactParry || 0) ? contactParry : contactSlow;
    u.contactParry = (u.contactParry || 0) + (parry - (u.contactParry || 0)) * parryK;
    u.contactParryHigh = (u.contactParryHigh || 0) + ((high ? parry : 0) - (u.contactParryHigh || 0)) * parryK;
    u.contactParrySide = (u.contactParrySide || 0) + (parrySide * parry - (u.contactParrySide || 0)) * parryK;
    // 鍔迫り合い：刃を胸の高さで合わせ、腰を落として押し合う。押しは二人で交互に寄せては返す。
    // army_combat.js の bindPoseT を読むだけ。勝ち負け・位置・攻撃の時計は変えない。
    if ((u.bindPoseT || 0) > this.time && !u.isPlayer && !u.mounted && !u.downed && !reduceMotion()) {
      const k = Math.min(1, (u.bindPoseT - this.time) / 0.15);
      const push = Math.sin(this.time * 7 + (u.id % 2) * Math.PI) * 0.35 * k;
      u.contactParry += (k - u.contactParry) * contactParry;
      u.contactParryHigh += (k * 0.6 - u.contactParryHigh) * contactParry;
      u.contactParrySide += (push - u.contactParrySide) * contactParry;
      u.contactBrace = Math.max(u.contactBrace, 0.85 * k);
      u.contactLoad = Math.max(u.contactLoad || 0, 0.7 * k);
    }
    const braceRecover = braceInterrupted || reduceMotion() || u.atk || u.swing || u.hit ? 0 : u.contactLoad;
    // 突く前列の踏み込みを後列の腰へ渡す。位置・間合い・攻撃の時計には触れない。
    const pushSwing = u.swing || (rearPress > 0 ? front.swing : null);
    const pushWant = contact > 0 && !reduceMotion() && pushSwing
      && (pushSwing.kind === 'thrust' || pushSwing.kind === 'charge')
      ? thrustOut(pushSwing.t / Math.max(0.05, pushSwing.dur), pushSwing.dur)
      : contact > 0 && rearPress > 0 && !reduceMotion() ? (front.contactPush || 0) * rearPress * 0.75 : 0;
    u.contactPush = (u.contactPush || 0) + (pushWant - (u.contactPush || 0)) * Math.min(1, dt * (u.swing ? 14 : 6));
    const bracePush = !braceInterrupted && !u.hit && !kneel && !u.dodging && !reduceMotion() ? u.contactPush * u.contactBrace : 0;
    // 相手の振りに手元も応じる。防御の判定は作らず、攻撃前の備えだけを見せる。
    // 遠い兵・背後の敵・自分の攻撃中は省き、既存の相手だけを見る。
    const coverAngle = near && !u.offscreen && contact > 0 && braceRecover > 0.01 && foe?.alive && !foe.isStruct && foe.pos
      ? angleDiff(u.heading, Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z)) : Math.PI;
    u.contactCover = near && !u.offscreen && contact > 0 && !u.dropped && !u.dragging && !u.climb
      && !u.perch && !(u.stagger > 0) && !(u.cheer > 0) && Math.abs(coverAngle) < 1.1
      ? braceRecover * u.contactBrace * (1 - Math.abs(coverAngle) / 1.4) : 0;
    if (!braceInterrupted && !u.hit && !kneel) {
      u.body.rotation.x += u.contactBrace * (0.14 * braceWeight + braceSway);
      u.body.rotation.y += u.contactBrace * braceSide * 0.12;
      u.body.rotation.z += u.contactBrace * (braceSide * 0.05 + braceSway);
      // 背へ詰めた後列にも前列の受けを遅らせて返す。位置・攻撃の時計は動かさない。
      const rankLoad = rearPress * braceRecover;
      u.body.rotation.z += rankLoad * braceSide * .04;
      u.body.rotation.x -= rankLoad * .10;
      u.body.rotation.x -= u.contactBrace * braceRecover * 0.2 + (u.contactStop || 0) * 0.16;
      u.body.rotation.y += u.contactBrace * braceRecover * braceSide * 0.13;
      // 後列へ伝わる押しと本人の突きを残し、同じ踏み込みの前傾は重ねない。
      u.body.rotation.x += Math.max(bracePush * 0.16, u.contactBrace * u.contactDrive * 0.18);
      u.body.rotation.y -= u.contactBrace * u.contactDrive * braceSide * 0.08;
      // 待つ胸は接敵相手へ先に向ける。脚の向き・移動・攻撃判定は変えない。
      if (contactTarget?.alive && !contactTarget.isStruct && contactTarget.team !== u.team
        && !u.atk && !u.swing && !u.isPlayer && !u.fleeing && u.contactBrace > 0.01) {
        const face = Math.atan2(contactTarget.pos.x - u.pos.x, contactTarget.pos.z - u.pos.z);
        // 呼吸や受け流しの捻りを足し続けず、実際の相手へ胸を戻す。
        // 見た目の胸だけを合わせ、攻撃方向・足の位置・移動速度は変えない。
        const aim = Math.max(-0.65, Math.min(0.65, angleDiff(u.heading, face)));
        // 相手へ向き直す補正で、受けた肩のひねりまで消さない。
        u.body.rotation.y += aim * u.contactBrace;
      }
    }
    this.animateStep(u, dt, near, H, flightPose, weighted, gaitSpeed, limpK, limpSide, trench, kneel, front, contactWeapon, braceInterrupted, braceSide, braceWeight, drive, braceRecover, bracePush);
  },

  animateStep(u, dt, near, H, flightPose, weighted, gaitSpeed, limpK, limpSide, trench, kneel, front, contactWeapon, braceInterrupted, braceSide, braceWeight, drive, braceRecover, bracePush) {
    // 近い押し合いの踏み込み。全軍で毎秒四回まで、既存の粒を使う。
    const W = this.world;
    if (W.def.contactFootMud) {
      // 歩行の速さではなく、突き込み・受けで荷重し直す一拍だけを拾う。
      // 兵の更新順で同じ者から出続けないよう、上限に当たっても一拍は消費する。
      const weight = braceInterrupted ? 0 : u.contactBrace * Math.max(u.contactDrive || 0, u.contactLoad || 0);
      const plant = weight > 0.25 && !(u._contactMudWeight > 0.25);
      u._contactMudWeight = weight;
      if (plant && !reduceMotion() && !u.isPlayer && !u.mounted && u.camD < 28
        && !(this._contactDustAt > this.time)
        && Math.abs(u.pos.y - W.heightAt(u.pos.x, u.pos.z)) < 0.18) {
        this._contactDustAt = this.time + 0.25;
        if (W.waterFootDepthAt(u.pos.x, u.pos.z, u.pos.y) > 0.02) W.spray(u.pos.x, u.pos.z, 2);
        else this.burst(u.pos.x, u.pos.y + 0.06, u.pos.z, 3, 'dust',
          -Math.sin(u.heading) * 0.3, -Math.cos(u.heading) * 0.3, u.pos.y);
      }
    }
    if (W.def.contactDust && !W.def.wetFootPuffs && !braceInterrupted && !reduceMotion() && u.contactBrace > 0.3 && u.camD < 28
      && u.moving > 0.1 && !(this._contactDustAt > this.time)
      && Math.abs(u.pos.y - W.heightAt(u.pos.x, u.pos.z)) < 0.18) {
      // 板床・回廊の上から下の庭へ砂埃を落とさない。
      this._contactDustAt = this.time + 0.25;
      const wet = W.def.muddy > 0.35 || W.rainLevel > 0.2 || W.wetness > 0.5;
      if (W.waterFootDepthAt(u.pos.x, u.pos.z, u.pos.y) > 0.02) {
        W.spray(u.pos.x, u.pos.z, 5);
      } else if (wet) {
        W.kick(u.pos.x, u.pos.z, Math.sin(u.heading), Math.cos(u.heading), 3, 4);
        // 飛沫の薄い霞は描画だけに使い、見通しと命中には影響させない。
        const mist = W.dustCloud(u.pos.x, u.pos.z, false, true, true);
        if (mist) { mist.s0 = 0.45; mist.s1 = 1.5; mist.life = 1.5; mist.a = 0.1; mist.fin = 3; }
      } else {
        W.dustCloud(u.pos.x, u.pos.z, false, true, true);
      }
    }
    if (u.flinchT > 0) u.body.rotation.x = -Math.sin(u.flinchT / 0.32 * Math.PI) * 0.28;
    else if (kneel) u.body.rotation.x = trench && !u._crouch && !(u.stagger > 0.7) ? 0.04 : 0.32;
    if (u.flag) u.flag.rotation.x = u._crouch ? 1.15 : 0;
    if (u._lineFront && !u.atk && !u.swing && !kneel && !u.fleeing) u.body.rotation.x += 0.1 + Math.min(0.12, (u._lineRecoil || 0) * 0.15);
    // 後ろの段は隊ごとの寄せ波で揃って前の背を押し、肩は左右に揉まれる（同じ隊は同じ拍子。形も数も増やさない）
    if ((u._lineFront?.alive || u.pressBack?.alive) && u.group && !u.atk && !u.swing && !kneel && !u.fleeing
      && !u.isPlayer && !u.mounted && !(u.stagger > 0) && u.moving < 0.6 && !reduceMotion()) {
      const ph = (u.group.id || 0) * 2.399 + (u.id % 3) * 0.3, surge = Math.sin(this.time * 1.5 + ph);
      u.body.rotation.x += Math.max(0, surge) * 0.07 - 0.02;
      u.body.rotation.z += Math.sin(this.time * 1.05 + ph + u.id * 0.7) * 0.04;
    }
    if (u.mounted) {
      // 馬上：脚は鞍をはさみ、馬は速さに合わせて駆ける
      seatLegs(u);
      const Hh = u.horse && u.horse.userData.horse;
      // 打たれて大きく崩れたら、馬も驚いて跳ねる（竿立ちの最中でなければ）
      if (Hh && !u.isPlayer && u.stagger > 0.5 && !(Hh.rear > 0) && (Hh.spookT || 0) <= 0) { Hh.spook = 1; Hh.spookT = 4; }
      if (Hh) Hh.spookT = (Hh.spookT || 0) - dt;
      // 10/30 iPhone：18m より遠い乗り手の馬の骨は二コマに一度（経過はためて渡す。三方ヶ原で馬の骨が一コマの四分）。近い馬・驚く馬・倒れる馬は毎コマ
      if (u.horse && u.horse.visible !== false) {
        const lazy = MEM_TIGHT && Hh && !u.isPlayer && u.camD > 18 && !Hh.dead && !(Hh.rear > 0) && !Hh.spook && !u.hit && !(u.stagger > 0);
        // 12/15 本人の馬は実際の経過で脚を回す（進む速さは実際の経過で出しているので、戦の時で回すと重いコマで蹄が滑る）
        u._horseDt = (u._horseDt || 0) + (u.isPlayer && this.ctlDt > 0 ? this.ctlDt : dt);
        if (!lazy || ((this.frameNo + u.id) & 1) === 0 || u._horseDt > 0.25) { animateHorse(u.horse, u._horseDt, hyp(u.vel.x, u.vel.z)); u._horseDt = 0; }
      }
      if (u.seat && Hh) { u.seat.matrix.copy(Hh.seat); if (!u.isPlayer) u.seat.matrix.multiply(RIDE.fit); u.seat.matrixWorldNeedsUpdate = true; }
      // 戦前の陣中の馬装備（prelude.js u._chore='tack'）：左へ身を傾けて鞍の下を見、次に前へ乗り出して首をなでる。腹帯を引くと馬が鼻を鳴らして頭を振る
      if (u._chore === 'tack' && u._tackJ && !u._tackJ.standing && !reduceMotion()) {
        const J = u._tackJ, c = ((J.t + u._choreT) % 7) / 7;
        if (c < 0.42) { const k = Math.sin(c / 0.42 * Math.PI); u.body.rotation.z += 0.24 * k; u.body.rotation.x += 0.12 * k; if (Hh && c > 0.18 && !(u._tackSn > J.t - 3)) { u._tackSn = J.t; Hh.snortT = 0; } }
        else if (c > 0.55 && c < 0.85) u.body.rotation.x += 0.2 * Math.sin((c - 0.55) / 0.3 * Math.PI);
      }
      // 駆ける時は上体を前へ起こして乗り出す（手本 ref7_kiba。並足では背筋を立てたまま）
      if (!u.hit && !u.atk && !u.swing && !(u.stagger > 0)) u.body.rotation.x += clamp01((hyp(u.vel.x, u.vel.z) - 3.5) / 5) * 0.17;
      // 止まって交戦する乗り手は鞍へ腰を沈め、手綱側へ体重を戻す。
      if (!u.isPlayer && !u.hit && !u.atk && !u.swing && u.target?.alive && u.moving < 0.8) {
        const k = clamp01((5 - this.distTo(u, u.target)) / 3);
        u.body.rotation.x += k * 0.07;
        u.body.rotation.z += k * (u.id % 2 ? 0.035 : -0.035);
      }
    } else {
      // 指定した戦だけ歩幅を抑える。移動速度を脚の角度へ無制限に掛け、腿を頭まで上げない。
      const stride = Math.min(gaitSpeed, this.world.def.strideLimit ?? Infinity);
      const sw = Math.sin(u.anim) * 0.65 * stride;
      u.legL.rotation.x = sw;
      u.legR.rotation.x = -sw;
      // 前へ振り出す脚は膝を折る。走るほど深く
      // 歩幅を抑えた戦では膝も同じ幅へそろえ、腿だけ小さくして足を蹴り上げない。
      const mv = Math.min(1.4, stride);
      const kneeK = (0.35 + mv * 0.5) * Math.min(1, mv * 2);
      if (u.shinL) { u.shinL.rotation.x = Math.max(0, -Math.cos(u.anim)) * kneeK; u.shinR.rotation.x = Math.max(0, Math.cos(u.anim)) * kneeK; }
      // 引きずる脚は膝を曲げず、振りも半分（棒のように前へ出す）
      if (limpK > 0 && u.shinL) { const bad = limpSide > 0 ? u.legR : u.legL, badShin = limpSide > 0 ? u.shinR : u.shinL; bad.rotation.x *= 1 - 0.5 * limpK; badShin.rotation.x *= 1 - 0.8 * limpK; }
      // 崩れて膝をつく
      if (kneel && u.shinL) { u.legL.rotation.x = -0.9; u.shinL.rotation.x = 1.5; u.legR.rotation.x = 0.2; u.shinR.rotation.x = 1.2; }
      // 前へよろける・のけぞる時は、片足を一歩出して踏みとどまる
      else if (H && (H.kind === 'stumble' || H.kind === 'recoil') && u.moving < 0.3) { const e = Math.sin(Math.min(1, H.t / H.dur) * Math.PI); u.legL.rotation.x = (H.kind === 'stumble' ? -0.45 : 0.3) * e; }
      if (!kneel && u.woundRest > 0.01 && u.shinL) {
        const k = u.woundRest;
        u.legL.rotation.x -= 0.85 * k; u.shinL.rotation.x += 1.35 * k;
        u.legR.rotation.x += 0.12 * k; u.shinR.rotation.x += 1.45 * k;
      }
      if (u.contactBrace > 0.01 && !braceInterrupted && !kneel && !u.hit && u.shinL) {
        const k = u.contactBrace * braceWeight;
        const left = !weighted || braceSide > 0;
        const front = left ? u.legL : u.legR, back = left ? u.legR : u.legL;
        const frontShin = left ? u.shinL : u.shinR, backShin = left ? u.shinR : u.shinL;
        front.rotation.x -= 0.28 * k; frontShin.rotation.x += 0.48 * k;
        back.rotation.x += 0.16 * k; backShin.rotation.x += 0.22 * k;
        front.rotation.x += 0.18 * k * braceRecover;
        back.rotation.x -= 0.2 * k * braceRecover;
        backShin.rotation.x += 0.18 * k * braceRecover;
        front.rotation.x -= bracePush * 0.16; frontShin.rotation.x += bracePush * 0.2;
        back.rotation.x += bracePush * 0.12;
      }
    }
    // 馬上の弾みは鞍の入れ物（u.seat）が馬の背から受けるので、ここでは乗り手の小さな腰の動きだけ
    const bob = u.mounted ? u.moving : Math.min(gaitSpeed, this.world.def.strideLimit ?? Infinity);
    u.body.position.y = (u.mounted ? RIDE.y : 0) + Math.abs(Math.sin(u.anim)) * (u.mounted ? 0.02 : 0.05) * bob;
    if (u.dodging) u.body.position.y -= 0.28;
    if (!braceInterrupted) {
      u.body.position.y -= (u.contactBrace || 0) * (0.09 + braceRecover * 0.045);
      u.body.position.y -= bracePush * 0.035;
    }
    if (kneel) u.body.position.y -= 0.25;
    else if (u.woundRest > 0.01) { u.body.position.y -= 0.3 * u.woundRest; u.body.rotation.x += 0.22 * u.woundRest; }
    // 悪い脚に体重が乗る半歩で、体がその側へ沈んで傾き、前かがみになる
    if (limpK > 0 && !kneel) { const onBad = Math.max(0, Math.sin(u.anim) * -limpSide); u.body.position.y -= 0.07 * onBad * limpK; u.body.rotation.z += limpSide * -0.1 * onBad * limpK; u.body.rotation.x += 0.12 * limpK; }
    // 近い乱戦は手先だけで打たず、後ろ膝へ溜めて前膝で受け止める。
    // 本人の技の時計で動かし、隣同士の突き・斬り・戻しが別々に重なるようにする。
    // 兵の座標・武器の出入り・攻撃の時計には触れず、既存の脚と胴だけを使う。
    if (!u.isPlayer && !u.mounted && u.camD < 36 && !kneel && !H && !u.downed
      && !u.dodging && !u.fleeing && !(u.stagger > 0) && !reduceMotion()
      && (contactWeapon === 'spear' || contactWeapon === 'sword')) {
      const a = u.atk && !u.atk.ranged && !u.atk.bow ? u.atk : null, s = u.swing;
      let coil = 0, drive = 0, turn = 0, step = -1;
      const action = a || s;
      if (action && (action.kind === 'thrust' || action.kind === 'charge' || action.kind === 'tsuki'
        || action.kind === 'kesa' || action.kind === 'gyaku' || action.kind === 'yoko'
        || action.kind === 'slam' || action.kind === 'sweep')) {
        const side = action.kind === 'gyaku' ? -1 : action.dir || 1;
        if (a) {
          const p = clamp01(1 - a.t / Math.max(0.05, a.dur || u.windup));
          coil = p * p * (3 - 2 * p);
          u._rcv = null;
        } else {
          const p = s.t / Math.max(0.05, s.dur);
          const r = clamp01((s.t - s.dur) / 0.3), back = 1 - r * r * (3 - 2 * r);
          coil = 1 - clamp01(p / 0.45);
          drive = thrustOut(p, s.dur) * back;
          // 受けられた一撃は腰まで振り抜かず、後ろ足へ戻す。
          const resK = s.res === 'block' ? 0.45 : s.res === 'armor' ? 0.7 : 1;
          drive *= resK;
          // 攻撃後の戻り（motion_aaa 44）：振り終わりで構えへ一度に戻さず、体が前へ流れ→得物を引き→足を戻し→次の構え
          if (A44) {
            const x = clamp01(p / 0.5), rise = x * x * (3 - 2 * x) * resK;
            const rc = u._rcv && u._rcv.s === s ? u._rcv : (u._rcv = { s, ta: 0, rise: 0, ...rcvForm(u, s, contactWeapon) });
            rc.ta = Math.max(0, s.t - s.dur); rc.rise = rise;
            [drive, step] = rcvAt(rc);
          }
        }
        turn = side * (coil * 0.12 - drive * (contactWeapon === 'sword' ? 0.22 : 0.1));
      } else if (A44 && u._rcv && !action) {
        // 振りが消えた後も、足が戻り切るまで戻りを続ける（次の振りかぶりが来たらそちらへ渡す）
        const rc = u._rcv;
        rc.ta += dt;
        if (rc.ta >= rc.R) u._rcv = null;
        else [drive, step] = rcvAt(rc);
      }
      const weight = 1 - clamp01((u.moving - 0.3) / 1.2);
      const k = Math.min(1, dt * 16);
      u.meleeCoil = (u.meleeCoil || 0) + (coil * weight - (u.meleeCoil || 0)) * k;
      u.meleeDrive = (u.meleeDrive || 0) + (drive * weight - (u.meleeDrive || 0)) * k;
      // 足の踏み込みは胴とは別に戻す（戻りの外では胴と同じ）
      u.meleeStep = (u.meleeStep || 0) + ((step < 0 ? drive : step) * weight - (u.meleeStep || 0)) * k;
      u.meleeTurn = (u.meleeTurn || 0) + (turn * weight - (u.meleeTurn || 0)) * k;
      const c = u.meleeCoil, d = u.meleeDrive, f = u.meleeStep;
      // 刃の届く相手を待つ間も、膝を伸ばして整列しない。
      // 攻撃の間隔・間合いは変えず、本人の相手と実際の距離で構えを深くする。
      const ready = !action && u.target?.alive && !u.target.isStruct
        ? clamp01((u.reach + 2 - this.distTo(u, u.target)) / 2) * weight : 0;
      // 身長や利き足の違いを腰と膝に渡す。攻防の拍子は相手と本人の技に従う。
      const stance = 0.78 + ((u.id * 0.381966) % 1) * 0.44;
      u.body.rotation.x += (-0.1 * c + 0.18 * d) * stance;
      u.body.rotation.y += u.meleeTurn;
      u.body.position.y -= (0.04 * c + 0.055 * f) * stance;
      u.body.position.y -= ready * .045 * stance;
      u.body.rotation.x += ready * .06;
      if (u.shinL && u.shinR) {
        u.legL.rotation.x -= ready * .14 * stance;
        u.shinL.rotation.x += ready * .25;
        u.legR.rotation.x += ready * .09;
        u.shinR.rotation.x += ready * .16 * stance;
        u.legL.rotation.x -= 0.08 * c + 0.2 * f;
        u.shinL.rotation.x += (0.12 * c + 0.34 * f) * stance;
        u.legR.rotation.x -= 0.16 * c - 0.06 * f;
        u.shinR.rotation.x += (0.3 * c + 0.1 * f) * stance;
      }
    } else { u.meleeCoil = 0; u.meleeDrive = 0; u.meleeStep = 0; u.meleeTurn = 0; u._rcv = null; }
    // 馬に押し倒された兵：横に倒れ、脚をたたんでからゆっくり立つ。
    if (H && H.kind === 'trample' && !u.mounted && !u.isPlayer) {
      const k = Math.min(1, H.t / H.dur);
      const down = Math.min(1, k / 0.14) * Math.min(1, (1 - k) / 0.4);
      u.body.rotation.x = -0.25 * down; u.body.rotation.z = H.side * 1.25 * down;
      u.body.position.y = -0.65 * down;
      u.legL.rotation.x = -0.65 * down; u.legR.rotation.x = -0.35 * down;
      if (u.shinL) { u.shinL.rotation.x = 1.2 * down; u.shinR.rotation.x = 0.9 * down; }
    }
    this.animatePose(u, dt, near, H, flightPose, gaitSpeed, kneel);
  },

  animatePose(u, dt, near, H, flightPose, gaitSpeed, kneel) {
    // 軽い形でも、手負いと疲れが息に出る。骨のある人の肩は vitals で動かす。
    const hurt = u.maxHp > 0 ? clamp01((1 - u.hp / u.maxHp) / 0.75) : 0;
    const breathWant = Math.max(hurt, u.fat || 0);
    u.breathHeavy = (u.breathHeavy || 0) + (breathWant - (u.breathHeavy || 0)) * Math.min(1, dt * 1.5);
    u.breathPhase = (u.breathPhase ?? u.id) + dt * (1.8 + u.breathHeavy * 4.5);
    if (!reduceMotion() && (u.moving < 0.1 || u.breathHeavy > 0.15)) {
      u.body.position.y += Math.sin(u.breathPhase) * (0.012 + u.breathHeavy * 0.022) * (1 - Math.min(0.8, u.moving * 0.4));
    }
    // 待つ間の小さな動き（重心・踏みかえ・見回し・話す・持ち替え・手入れ・膝つき・身構え）
    // 本人も座の印（u.jinchu）がある間は動かずにいれば座る（本能寺の前夜の茶席・11/19 クラウドせ。歩けば立つ）
    const idl = (IDLE.on || u._desp || u.jinchu || u.idl?.sit > 0.01) && (!u.isPlayer || u.jinchu || u.idl?.sit > 0.01) && !u.mounted && !kneel ? this.idleFx(u, dt) : null;
    // 立つ兵の構え・受け・踏み込みが重なっても、膝を深く折ったままにしない。
    // 腿と脛を同じ比で戻し、片脚だけ逆に折れた形を避ける。走り・座り・負傷は元の動き。
    if (!u.isPlayer && !u.mounted && !kneel && !H && !u.downed && !u.dragging && !u.climb
      && !u.perch && !u.naka && !u.dodging && !(u.stagger > 0) && !(u.woundRest > 0.01)
      && !(idl?.sit > 0.01) && !(u.idl?.sit > 0.01) && gaitSpeed < 0.8 && u.shinL && u.shinR) {
      const kneeLimit = 0.66;
      if (u.shinL.rotation.x > kneeLimit) {
        u.legL.rotation.x *= kneeLimit / u.shinL.rotation.x;
        u.shinL.rotation.x = kneeLimit;
      }
      if (u.shinR.rotation.x > kneeLimit) {
        u.legR.rotation.x *= kneeLimit / u.shinR.rotation.x;
        u.shinR.rotation.x = kneeLimit;
      }
      u.body.position.y = Math.max(u.body.position.y, -0.09);
    }
    // 片足を段・縁框にかける（戦の側が u.footRestWant 0〜1 を立てた兵だけ。本能寺の縁の信長・要件書10）。止まっている時だけ、ゆっくり上げ下ろし。
    if (u.footRestWant !== undefined || u.footRest > 0.001) {
      const want = u.footRestWant > 0 && !kneel && !H && !u.downed && gaitSpeed < 0.3 && !u.mounted ? u.footRestWant : 0;
      u.footRest = (u.footRest || 0) + (want - (u.footRest || 0)) * Math.min(1, dt * 3);
      if (u.footRest > 0.001 && u.shinL && u.shinR) {
        const k = u.footRest;
        u.legL.rotation.x += (-0.95 - u.legL.rotation.x) * k; u.shinL.rotation.x += (0.85 - u.shinL.rotation.x) * k;
        u.legR.rotation.x += (0.12 - u.legR.rotation.x) * k; u.shinR.rotation.x += (0.06 - u.shinR.rotation.x) * k;
        u.body.rotation.x += 0.07 * k;
      }
    }
    // 矢の雨の下：陣笠を前へ傾けてうつむき、身を低くする
    const dk = u.duckT > this.time ? 1 : 0;
    u.duck = (u.duck || 0) + (dk - (u.duck || 0)) * Math.min(1, dt * 6);
    if (u.duck > 0.01 && !u.isPlayer) { u.body.rotation.x += 0.3 * u.duck; if (u.head && idl) u.head.rotation.x += 0.25 * u.duck; }
    // 前のコマで下げた手の高さを戻す（膝つき・身構えの分）
    if (u.idl && u.idl.hOff) { u.hand.position.y += u.idl.hOff; u.idl.hOff = 0; }
    // 武器の構え（敵が近くて身構えている時も、穂先・筒先を前へ）
    const wType = u.wpnKind || u.lookWeapon || TYPES[u.type].weapon;
    const engaged = !!(u.target || u.atk || u.poseTarget || u.isPlayer && (u.pAtk || u.swing || u.guard || u.guardFlash > 0 || u.strikeT > 0 || u.sweepT > 0)) || !!(idl && idl.low > 0.5);
    u.lh = null;
    if (wType === 'spear') this.poseSpear(u, dt, engaged);
    else if (wType === 'gun') this.poseGun(u, dt, engaged);
    else if (wType === 'sword') this.poseSword(u, dt, engaged);
    else if (wType === 'bow') this.poseBow(u, dt);
    else if (u.look?.standard && u.hand) {
      // 旗持ち：立ち止まると時々幟を左右へ大きく振って隊の在り処を示す。歩く間は風を受けて揺れるだけ
      let z = 0;
      // 布のなびき（SET.flagMotion）は止めたままでも、竿ごと振る動きは安いので残す（kaito 10/28 飛躍の10）
      if (!reduceMotion() && !u.mounted && !u.fleeing && !u.downed && !u.climb) {
        const still = clamp01(1 - (u.moving || 0) * 2), c = (this.time * 0.17 + u.id * 0.37) % 1;
        const wave = c < 0.4 ? Math.sin(c / 0.4 * Math.PI * 2) * Math.sin(c / 0.4 * Math.PI) : 0;
        z = wave * 0.34 * still + (gustAt(this, u.pos.x, u.pos.z) - 0.4) * 0.06;
      }
      u.hand.rotation.z = z;
      // 11/11 要件 P0-8：馬印・幟の傾きで戦況（字なし）。進む＝前へ・退く＝後ろへ・頭が討たれ乱れる＝揺らぐ・潰走＝後ろへ倒れて引きずる
      // 戦前の陣中（prelude.js が u._chore='banner'）：肩に寝かせた幟を、決めた時から起こして立てる
      const jc = u._chore === 'banner' && u.jinchu && !u.jinchu.standing ? u.jinchu : null;
      const lay = jc ? -1.25 * (1 - Math.max(0, Math.min(1, (jc.t - u._choreT) / 2.6))) : 0;
      u.stdLean = (u.stdLean || 0) + (umaLean(u, this.time) + lay - (u.stdLean || 0)) * Math.min(1, (dt || 0.016) * (jc ? 6 : 2.5));
      u.hand.rotation.x = u.stdLean;
    }
    // 膝を着いた鉄砲の頬付け（手本 docs/ashigaru_ref_1101 の ref3）：起こした胸の頬の高さへ筒を前へ・下へ（units.js GUN_KNEEL_AIM）。左手の行き先も同じだけ下げる
    if (idl && wType === 'gun' && idl.sit > 0.01 && !u.mounted && (u.gunPh === 'aim' || u.gunPh === 'fire' || u.gunPh === 'kiri')) { u.hand.position.z += GUN_KNEEL_AIM[0] * idl.sit; u.hand.position.y -= GUN_KNEEL_AIM[1] * idl.sit; if (u.lh) u.lh[1] -= GUN_KNEEL_AIM[1] * idl.sit; }
    if (idl && idl.drop > 0.005) { u.hand.position.y -= idl.drop; idl.hOff = idl.drop; if (u.lh) u.lh[1] -= idl.drop; }
    if (wType === 'spear' && u.woundRest > 0.01 && u.wpn) {
      // 石突きの長さに合わせて拳を置く。地面へ柄を突き通さず、体の右前で杖にする。
      const k = u.woundRest, butt = Math.abs(u.wpn.userData.butt || -1.25);
      u.hand.rotation.x += (-1.42 - u.hand.rotation.x) * k;
      u.hand.rotation.y *= 1 - k;
      u.hand.position.set(0.3, 1.08 - 0.33 * k, 0.18 + 0.25 * k);
      const slide = butt + (0.03 - u.hand.position.y) / Math.max(0.3, Math.sin(-u.hand.rotation.x));
      u.wpn.position.z += (slide - u.wpn.position.z) * k;
    }
    if (near && !u.offscreen) {
      poseArms(u, u.anim);
      if (u.ramGrip && u.armR && u.armL) {
        u.body.updateWorldMatrix(true, false);
        ramArmPoint.copy(u.ramGrip.right); u.body.worldToLocal(ramArmPoint);
        aimArm(u.armR, ramArmPoint.x, ramArmPoint.y, ramArmPoint.z);
        ramArmPoint.copy(u.ramGrip.left); u.body.worldToLocal(ramArmPoint);
        aimArm(u.armL, ramArmPoint.x, ramArmPoint.y, ramArmPoint.z);
      }
      // 11/11 P0-11 戦後の余韻：座り込んだ兵が竹筒を左手で口へ運ぶ（battle_aftermath.js が u._drink を付ける）
      if (u._drink && u._crouch && u.armL) {
        const c = ((this.time + u._drink) % 8) / 8, k = c < 0.35 ? Math.min(1, Math.sin(c / 0.35 * Math.PI) * 1.6) : 0;
        if (k > 0.01) aimArm(u.armL, -0.27 + 0.24 * k, 1.05 + 0.5 * k, 0.3 - 0.16 * k);
      }
      // 11/11 P0-11・4 戦前の陣中（prelude.js が u._chore を付ける）：座って握り飯を口へ・草鞋の紐へ左手を伸ばす
      if (u._chore && u.jinchu && !u.jinchu.standing && u.armL && (u.idl?.sit > 0.5 || u._chore === 'tend')) {
        const T = this.time + u._choreT;
        if (u._chore === 'eat') {
          const c = (T % 4.5) / 4.5, k = c < 0.4 ? Math.min(1, Math.sin(c / 0.4 * Math.PI) * 1.5) : 0;
          aimArm(u.armL, -0.27 + 0.24 * k, 1.0 + 0.55 * k, 0.32 - 0.18 * k);
        } else if (u._chore === 'tend') {
          // 本陣の支度：屈むたびに両手を足もとへ伸ばす（army_move の屈みと同じ周期）
          const c = ((u.jinchu.t + u._choreT) % 5.5) / 5.5, k = c < 0.55 ? Math.sin(c / 0.55 * Math.PI) : 0;
          if (k > 0.05 && u.armR) { aimArm(u.armL, -0.18, 1.0 - 0.55 * k, 0.25 + 0.35 * k); aimArm(u.armR, 0.18, 1.0 - 0.55 * k, 0.25 + 0.35 * k); }
        } else if (u._chore === 'sandal') aimArm(u.armL, -0.12 + 0.05 * Math.sin(T * 5), 0.45, 0.55);
      }
      // 11/11 P0-11・4 残り（馬装備）：馬上の者が身をかがめて左手で腹帯・鐙を確かめ、起きては馬の首をなでる（prelude.js が u._chore='tack'）
      if (u._chore === 'tack' && u.mounted && u._tackJ && !u._tackJ.standing && u.armL) {
        const c = ((u._tackJ.t + u._choreT) % 7) / 7;
        if (c < 0.42) { const k = Math.sin(c / 0.42 * Math.PI); aimArm(u.armL, -0.12 - 0.32 * k, 1.02 - 0.8 * k, 0.36 - 0.12 * k); }
        else if (c > 0.55 && c < 0.85) { const k = Math.sin((c - 0.55) / 0.3 * Math.PI); aimArm(u.armL, -0.12 + 0.06 * k, 1.02 - 0.12 * k + 0.04 * Math.sin(this.time * 6) * k, 0.36 + 0.34 * k); }
      }
    }
    if (u.guardFlash > 0) u.guardFlash -= dt;
    if (u.strikeT > 0) u.strikeT -= dt;
    if (u.slamT > 0) u.slamT -= dt;
    if (u.sweepT > 0) u.sweepT -= dt;
    // 隣の討死へ短く目を向け、終われば普段の見回しへ戻す（軽い兵の首）
    if (u.head && !u.isPlayer && !u.atk && !u.swing) {
      const looking = u.fallenLookLeft > 0 && !u.fleeing && !flightPose && !(u.target && u.target.alive && this.distTo(u, u.target) < 2.5);
      let yaw = looking ? Math.atan2(u.fallenLookX - u.pos.x, u.fallenLookZ - u.pos.z) - u.heading - u.body.rotation.y : 0;
      while (yaw > Math.PI) yaw -= Math.PI * 2; while (yaw < -Math.PI) yaw += Math.PI * 2;
      yaw = Math.max(-0.9, Math.min(0.9, yaw));
      u.fallenLookYaw = (u.fallenLookYaw || 0) + (yaw - (u.fallenLookYaw || 0)) * Math.min(1, dt * 8);
      u.head.rotation.y = (idl ? u.head.rotation.y : 0) + u.fallenLookYaw;
      if (looking) u.head.rotation.x = (idl ? u.head.rotation.x : 0) + 0.12;
      if (u.flightLookActive) { u.head.rotation.y = u.flightLookYaw; u.head.rotation.x = 0.04; }
    }
    if (u.dragging && u.dragging.death?.mercyT == null) {
      u.body.rotation.set(u.dragging.death?.carry > 0 ? 0.18 : 0.42, 0, 0); u.body.position.y -= 0.08;
      const carrying = u.dragging.death?.carry > 0;
      if (u.hand) u.hand.position.set(0.22, carrying ? 1.25 : 0.65, 0.4);
      if (u.armR) { aimArm(u.armR, 0.22, carrying ? 1.25 : 0.65, 0.4); aimArm(u.armL, -0.22, carrying ? 1.25 : 0.65, 0.4); }
      if (u.wpn) u.wpn.visible = false;
    }
    // 指物は風下へなびく
    // 布のなびきは止めたまま、一吹きが渡ると隣の指物も竿ごと揃って煽られ、凪ぐと少しずつ戻る（人ごとの小さなはためきは残す）
    if (u.flag) u.flag.rotation.y = (SET.flagMotion ? this.wind || 0 : 0) - u.heading - Math.PI / 2
      + (reduceMotion() ? 0 : (gustAt(this, u.pos.x, u.pos.z) - 0.4) * 0.3 + Math.sin(this.time * 3.1 + u.id) * 0.1);
    // 11/11 要件 P0-8：指物の傾きで戦況を示す（字なし）。進む＝前へ傾く・下がる＝後ろへ・乱れる＝竿が揺れる・隊の整いが落ちる＝大きく傾く
    if (u.flag) {
      const g = u.group, I = g?.integrity ?? 100;
      let lean = 0;
      if (g && !g.routed && !u.fleeing) lean = g.order === 'retreat' ? -0.16 : (g.order === 'attack' || g.order === 'assault' || g.order === 'move') ? 0.1 : 0;
      if (g?.routed || u.fleeing) lean = -0.5;
      else if (I < 60) lean += (60 - I) / 60 * 0.45 * (u.id % 2 ? 1 : -1);
      const shake = I < 60 && !reduceMotion() ? Math.sin(this.time * 7 + u.id) * (60 - I) / 60 * 0.12 : 0;
      u.flagLean = (u.flagLean || 0) + (lean + shake - (u.flagLean || 0)) * Math.min(1, (dt || 0.016) * 3);
      u.flag.rotation.z = u.flagLean;
    }
    // 12/12 JPjoy t62（関ヶ原 A4 kaito「前を向いているのに馬が別の向き・人が馬と横を向いて座る」）：見回し・怯え(0.9)・相手への向き・斬り合いのひねりが
    //   鞍の上の体（腰ごと）を回し、馬上で横向きに座って見えた。騎乗中は胴のひねりを ±0.3 に収め、人の向きを馬に合わせる（全戦の騎馬・?k1212a4=0 で前）
    if (u.mounted && K1212A4) { const by = u.body.rotation.y; if (by > 0.3) u.body.rotation.y = 0.3; else if (by < -0.3) u.body.rotation.y = -0.3; }
    // 背の馬印（units_look の fixedPart）も同じ物差しで傾ける。変わった時だけ形の行列を作り直す
    if (u.uma) {
      const t = umaLean(u, this.time);
      const v = (u.umaLean || 0) + (t - (u.umaLean || 0)) * Math.min(1, (dt || 0.016) * 2.5);
      if (Math.abs(v - (u.umaLean || 0)) > 0.002) { u.umaLean = v; u.uma.rotation.x = v; u.uma.updateMatrix(); }
    }
  },

  // 梯子を登る形（siege_ladder.js の u.climb）：体を梯子へ傾け、手足を交互に掛け替える
  poseClimb(u, dt) {
    const frac = u.climb ? u.climb.frac : 0;
    const ph = frac * 16 + u.id * 0.618;
    const sw = Math.sin(ph * Math.PI);
    if (u.climb.falling) {
      u.mesh.rotation.x = reduceMotion() ? -0.34 : -0.34 - Math.min(1, u.climb.t / u.climb.fallDur) * 1.1;
      u.body.rotation.set(0, 0, 0);
      if (u.armL) aimArm(u.armL, -0.8, 0.7, 0.3);
      if (u.armR) aimArm(u.armR, 0.8, 0.7, 0.3);
      return;
    }
    u.mesh.rotation.x = -0.34;
    u.body.rotation.set(0.08, 0, 0);
    if (u.legL) { u.legL.rotation.x = -0.75 + 0.5 * sw; u.legR.rotation.x = -0.75 - 0.5 * sw; }
    if (u.shinL) { u.shinL.rotation.x = 1.05 - 0.4 * sw; u.shinR.rotation.x = 1.05 + 0.4 * sw; }
    if (u.armL) aimArm(u.armL, -0.24, 1.35 - 0.25 * sw, 0.3);
    if (u.armR) aimArm(u.armR, 0.24, 1.35 + 0.25 * sw, 0.3);
    if (u.head) u.head.rotation.set(-0.25, 0, 0);
  },

  // 槍：構え・突き（まっすぐ出して引く）・叩き（長柄を振り上げて打ち下ろす）・払い。
  // 相手が近すぎれば柄を手元へ繰り込み、それでも余れば穂先を上げる（穂先が相手の体を突き抜けない）
  poseSpear(u, dt, engaged) {
    const h = u.hand, w = u.wpn, g = u.group;
    // K490（kaito 11/20）：「旗に続け」で進む間など、狙う相手が十歩より遠いうちは構えず槍を立てて運ぶ。
    //   遠くの敵を目当てに歩くだけで穂先を正面へ倒さない。突き・振り・受け・近い見張りは元のまま
    if (engaged && !u.isPlayer && !u.atk && !u.swing && !u.poseTarget && !(u.contactBrace > .1)
      && u.target?.pos && !u.target.isStruct) {
      const dx = u.target.pos.x - u.pos.x, dz = u.target.pos.z - u.pos.z;
      if (dx * dx + dz * dz > 100) engaged = false;
    }
    // 本人（三人称）も、近くに敵がいない時は槍を立てる。一人称は K055 のまま前へ倒す
    let playerCarry = false;
    if (u.isPlayer && !engaged && !u.mounted && !((u.fpk || 0) > 0.5)) {
      if (!(u._carryAt > this.time)) { u._carryAt = this.time + 0.4; u._carryFoe = !!this.nearestEnemy(u, 12); }
      playerCarry = !u._carryFoe;
    }
    const close = !u.mounted && (u.isPlayer || u.focusD <= 15);
    let rx = engaged ? -0.06 : -0.55, ry = 0, ext = 0, slide = 0, lift = 0;
    // 呼吸で構えを揺らしても、斜面の相手へ狙いを合わせる条件を失わない。
    // 近い敵を見張る後列も、敵の胸へ穂先を向ける。探索と攻撃の判断は変えない。
    const watching = !!(this.world.def.livingSpearHedge && u.poseTarget?.alive && !u.isPlayer && !u.fleeing);
    let middleGuard = engaged || watching;
    if (watching) rx = -.06;
    // 一人称の本人は、相手がいなくても穂先を前へ倒して構える（立てた槍は穂先が画面の上の外へ出て見えない。kaito 11/11 天王寺の声10・台帳 K055）
    if (!engaged && u.isPlayer && (u.fpk || 0) > 0.5) rx = u.mounted ? -0.2 : -0.12;
    // 待つ間の長柄は人ごとに ±4° ほど傾きが違う（槍の林が揃いすぎない）。槍衾に構えると一斉に揃う
    if (!engaged && !watching && !u.isPlayer) { rx += ((u.id * 0.3719) % 1 - 0.5) * 0.3; ry += ((u.id * 0.5813) % 1 - 0.5) * 0.36; }   // 11/1：±8°・左右±10°へ広げる（平行な棒の列にしない）
    // 11/19 クラウド k365-cloud-32（騎馬の突撃・Total War の物差し）：駆け出した騎馬は相手が遠いうちも槍を斜め上（-0.55）に立てたまま駆け込んでいた（横からの写真）。
    //   突撃に入ったら穂先を前へ倒し、脇に抱えて水平に構える（当たる時の突きは下の振りがそのまま使う）
    if (u.mounted && u.charging && !u.isPlayer && !u.atk && !u.swing) { rx = -0.05; ry = 0; }
    const hedge = !u.isPlayer && !u.mounted && !u.fleeing && yariHolds(this, g);   // 崩れた槍衾は穂先が揃わない（11/11 P0-3）
    // 槍衾は各段で穂先の高さと向きをそろえる。見回しの胴の回りを槍へ伝えない。
    if (hedge && !engaged && !(u.contactBrace > 0.1) && !u.atk && !u.swing && !(u.stagger > 0)) u.body.rotation.y = 0;
    if (hedge && !engaged) { const row = Math.floor(u.slot / Math.max(1, g._stepCols || 1)); rx = row === 0 ? 0.07 - (g.yariKneel && u.idl ? 0.12 * u.idl.sit : 0) : row === 1 ? -0.1 : -0.45; ry = Math.max(-0.5, Math.min(0.5, angleDiff(u.heading + u.body.rotation.y, g._face ?? g.facing))); }
    // K490 の続き（12/05 kaito2 毎時二・三方ヶ原の描かずの数：近くに敵の無い槍衾の組が穂先を水平に倒したまま歩く）：
    //   槍衾の組でも、近くの敵を見張っていない間に歩いて持ち場へ移る者は柄を立てて運ぶ。止まれば穂先を下ろして揃える（ゆっくり移す）
    if (hedge && !engaged) {
      const walkCarry = u.moving > 0.3 && !watching && !(u.contactBrace > 0.1) ? 1 : 0;
      u._hgW = (u._hgW || 0) + (walkCarry - (u._hgW || 0)) * Math.min(1, dt * 3);
      if (u._hgW > 0.01) { const k = u._hgW; if (K744YARI && !globalThis.__k744yariOff) { const c = carrySway(u); rx += (c.lean - rx) * k; ry += (c.side - ry) * k; } else { rx += (-1.32 + ((u.id * 0.3719) % 1 - 0.5) * 0.2 - rx) * k; ry *= 1 - k; } }
    } else if (u._hgW) u._hgW = 0;   // 膝をついた前の段は、穂先を少し上げて胸の高さに
    // 前の者の背について押す後ろの段は、槍を立て気味にして（前の者に当てないよう）穂先を林のように揃える
    // 11/8 critic60 田野 22：真上近く（60°）に立てた柄が空へ何十本も突き立ち、斬り合いの最中も構えないように見えた。
    //   前の者の背の段は 45° ほどに、相手が八歩より近い時は胸の高さへ下ろして構える
    else if ((u._lineFront?.alive || u.pressBack?.alive) && !engaged && !u.isPlayer) { const tgt = u.poseTarget?.alive ? u.poseTarget : null; const nearFoe = tgt && (tgt.pos.x - u.pos.x) ** 2 + (tgt.pos.z - u.pos.z) ** 2 < 64; rx = (nearFoe ? -0.22 : -0.8) + ((u.id * 0.3719) % 1 - 0.5) * 0.3; ry = ((u.id * 0.5813) % 1 - 0.5) * 0.4; }
    // 12/05 戸次川の持ち主（行軍30秒の写真：槍衾でない組の長柄が三十度ほど前へ倒れたまま歩き、前と横の者の胴を貫いて見える。描かずの数で旗本の歩く者に三十度の柄）：
    //   槍衾でない徒歩の長柄も K490 と同じく、近くの敵を見張らず構えもしない間に歩く者は柄を立てて運ぶ。止まれば元の構えへ（ゆっくり移す）
    if (!hedge && !engaged && !watching && !u.isPlayer && !u.mounted && !u.fleeing && !u.charging && !(u.contactBrace > 0.1) && !u.atk && !u.swing && !(u.jinchu && !u.jinchu.standing)) {
      const walkCarry = u.moving > 0.3 ? 1 : 0;
      u._wcW = (u._wcW || 0) + (walkCarry - (u._wcW || 0)) * Math.min(1, dt * 3);
      if (u._wcW > 0.01) { const k = u._wcW; if (K744YARI && !globalThis.__k744yariOff) { const c = carrySway(u); rx += (c.lean - rx) * k; ry += (c.side - ry) * k; } else { rx += (-1.32 + ((u.id * 0.3719) % 1 - 0.5) * 0.2 - rx) * k; ry *= 1 - k; } }
    } else if (u._wcW) u._wcW = 0;
    // 12/06 kaito（映画の手本「槍をこうやって傾けて進軍突撃」）：徒歩の長柄が敵へ駆ける間（突撃・敵を目がけて走る）は、柄を立てて運ばず、
    //   穂先を前上へ三十五〜四十五度に傾けて揃えて駆ける（一人ずつ少し違える）。歩くだけの行軍は今まで通り立てて運ぶ。?yari1206=0 で前
    if (YARI1206 && !engaged && !u.isPlayer && !u.mounted && !u.fleeing && !u.atk && !u.swing && !(u.contactBrace > 0.1) && !(u.jinchu && !u.jinchu.standing)) {
      const run = u.charging || (u.moving > 0.85 && u.target?.alive) ? 1 : 0;
      u._tiltW = (u._tiltW || 0) + (run - (u._tiltW || 0)) * Math.min(1, dt * 4);
      if (u._tiltW > 0.01) { const k = u._tiltW; rx += (-0.7 + ((u.id * 0.3719) % 1 - 0.5) * 0.24 - rx) * k; ry += (((u.id * 0.5813) % 1 - 0.5) * 0.12 - ry) * k; }
    } else if (u._tiltW) u._tiltW = 0;
    // 座って待つ槍は石突を下に、穂先を真上へ。合図で通常の構えへ戻す。
    if (u.jinchu && !u.jinchu.standing) { rx = -Math.PI / 2; ry = 0; middleGuard = false; }
    // 接敵して待つ間は穂先を小さく受け替える。突き・払いの軌道は元のまま。
    if (u.contactBrace > 0.01 && !u.atk && !u.swing && !u.isPlayer) {
      const k = u.contactBrace;
      rx += (((u.id * 0.3719) % 1 - 0.5) * 0.18 + (reduceMotion() ? 0 : Math.sin(this.time * 2.1 + u.id) * 0.045)) * k;
      ry += ((u.id * 0.5813) % 1 - 0.5) * 0.16 * k;
      if (!reduceMotion()) {
        const recover = u.contactLoad || 0;
        // 上からの打ちには柄を上げ、突きには左右へ穂先を外して受ける。
        // 後ろ足へ重さを戻す拍子と、両手の引きを揃える。
        rx -= recover * k * (u.contactHigh ? 0.62 : 0.18);
        ext -= recover * k * 0.2;
        ry += recover * k * (u.contactSide || 1) * (u.contactHigh ? 0.16 : 0.34);
      }
    }
    const tip = (w && w.userData.tip) || 2;
    // 相手までの前への遠さ（dT）
    const sw = u.swing;
    const tg = (sw && sw.target) || (u.atk && u.atk.target) || u.target || u.poseTarget || u.fitT;
    let dT = 99, sideT = 0;
    if (tg && tg.alive !== false) {
      if (tg.isStruct) dT = this.distTo(u, tg) + 0.2;
      else if (tg.pos) {
        const dx = tg.pos.x - u.pos.x, dz = tg.pos.z - u.pos.z;
        // 胸の向きで前後と左右を測る。突きの伸びは前への距離、横の狙いは手元から求める。
        const face = u.heading + u.body.rotation.y;
        const along = dx * Math.sin(face) + dz * Math.cos(face), lat = dx * Math.cos(face) - dz * Math.sin(face);
        // ?kamae：斜め前（左右およそ 45 度まで）の相手は「横・背後」に数えず、穂先を向ける（槍衾の者が 4m 内の敵の前で 50 度に立てたまま待っていた）
        if (along > 0.3 && Math.abs(lat) < 1.3 + along * (KAMAE && !u.isPlayer && !u.mounted ? 0.9 : 0.35)) { dT = along; sideT = lat; }
        // 肩が触れる距離でも横・背後の扱いへ飛ばさず、柄を繰り込む距離を渡す。
        else if (!u.isPlayer && !u.mounted && along > -.2 && dx * dx + dz * dz < 2.25) {
          dT = Math.max(.45, along); sideT = lat;
        }
      }
    }
    const reach0 = 0.18 + tip;
    // 揺れを足す前の構えで判断する。揺れた角度の完全一致では坂上の相手を狙えない。
    // 列の高さは保ち、各兵の呼吸と押し返しだけをずらす。攻撃の間と当たりは変えない。
    if (this.world.def.livingSpearHedge && hedge && !u.atk && !sw && !(u.stagger > 0) && !reduceMotion()) {
      const ph = this.time * (1.6 + (u.id % 7) * 0.09) + u.id * 2.39996;
      const pressure = u._lineFront?.alive || u.pressBack?.alive || engaged;
      rx += Math.sin(ph) * (pressure ? 0.018 : 0.01);
      ry += Math.sin(ph * 0.73) * 0.012;
      ext -= pressure ? 0.025 * (1 + Math.sin(ph * 1.17)) : 0;
    }
    // 中段の構え：穂先は相手の喉を向く（相手が馬上なら胸、自分が馬上なら徒歩の相手の胸へ見下ろす）。槍衾・後ろの段の形はそのまま
    //   徒歩の兵が騎馬に向かう時は、乗り手でなく馬の腹へ穂先を向ける（『雑兵物語』：馬の腹を突き、落ちた所を仕留める）
    if (middleGuard && dT < 99 && tg.pos && !tg.isStruct) {
      const hy = u.pos.y + (u.mounted ? RIDE.y + 0.9 : 1.08), ty = tg.pos.y + (tg.mounted ? (!u.mounted && !u.isPlayer ? 1.15 : RIDE.y + 1.2) : u.mounted ? 1.2 : 1.42);
      // 山道の高低差にも胸へ穂先を向ける。受け替えのずれは狙いに重ねて残す。
      const slopeLimit = !u.isPlayer && !u.mounted ? 0.65 : 0.35;
      rx += Math.max(-slopeLimit, Math.min(u.isPlayer || u.mounted ? 0.45 : 0.65, -Math.atan2(ty - hy, Math.max(1.2, dT)))) + 0.06;
    }
    // 狙う相手が横・背後にいる乱戦では、向き直るまで長柄を立てる。
    if (engaged && dT === 99 && !u.isPlayer && !u.atk && !sw) rx = -1.05;
    // 止まって押し合う者も味方の背を調べる。移動時だけの印では、門前の後列の槍が寝たままになる。
    // 近景だけ約四分の一秒おき。探す関数と値の入れ物は兵ごとに使い回す。
    // 12/27 F94（K1226g kaito「槍が体を横に貫く」・?f94yari=1・既定は切）：味方の肩・背を調べて柄を立てる下の仕組みは、戦の定義に livingSpearHedge を書いた 30 戦だけで動いていた（232 戦のうち）。
    //   旗ありは全戦で動かす（戦ごとに書き足さない・皆が通るここ一か所）。調べ方・立て方・間（約四分の一秒おき・32m の内）は同じ
    if ((this.world.def.livingSpearHedge || f94yOn()) && !u.isPlayer && !u.mounted && u.camD < 32) {
      const lane = u._spearLane || (u._spearLane = { next: this.time + (u.id % 8) * .025,
        blocked: false, rearBlocked: false, obstacles: 0, sin: 0, cos: 1, length: 0, back: 0, handX: 0 });
      if (this.time >= lane.next) {
        lane.next = this.time + .24 + (u.id % 5) * .017; lane.blocked = lane.rearBlocked = lane.direct = false; lane.obstacles = 0;
        const face = u.heading + u.body.rotation.y + ry;
        lane.sin = Math.sin(face); lane.cos = Math.cos(face);
        // 相手の後ろの味方まで障害にすると、前列も全員立て槍になる。
        // 構えは目前の相手までを調べ、手前の肩と背後の石突きは引き続き避ける。
        lane.length = Math.min(7, tip + .8, dT < 99 ? Math.max(.65, dT - .45) : 7);
        lane.handX = u.hand.position.x;
        // 繰り込んだ柄は後ろへ長く出る。短く握る予定の分も含め、戻す前に背後を測る。
        const drawBack = dT < 99 ? Math.min(Math.max(0, tip - .95), Math.max(0, reach0 - dT + .55)) : 0;
        lane.back = Math.min(6.5, Math.abs(w?.userData.butt || -1.25) + Math.max(drawBack, -(w?.position.z || 0), 0));
        // 前後の柄と馬の幅を含め、横長の余分な升は探さない。
        const half = (lane.length + lane.back) * .5, center = (lane.length - lane.back) * .5;
        scanSpearLane(this, u, center, half + 1.45, 1.15 + Math.abs(lane.handX));
      }
      if (lane.blocked && !u.atk && !sw && !(KAMAE && engaged && dT < 4.5 && !lane.direct)) {
        // 味方の肩へ柄を寝かせず、脇で立てて短く持つ。兵の位置と攻撃は保つ。
        rx = Math.min(rx, -1.36 - ((u.id * 0.618) % 1) * 0.12);
        ry = (u.id % 2 ? 1 : -1) * 0.06; slide = Math.min(slide, -0.35);
      }
    }
    // 混雑の印は移動中の履歴。近景では今そこにいる肩を使い、前列へ出た兵は槍を戻す。
    let crowded = (this.world.def.livingSpearHedge || f94yOn()) && u.camD < 32 && !u.isPlayer && !u.mounted
      ? !!u._spearLane?.blocked : u._spearCrowded;
    // ?kamae：戦う間は、柄の筋の真ん中に味方が居る時だけ混みと数える
    const kmFight = KAMAE && !u.isPlayer && !u.mounted && !!(u.atk && !u.atk.ranged || sw || engaged && dT < 4.5);
    if (kmFight && crowded && u._spearLane && !u._spearLane.direct) crowded = false;
    // 後列は前の味方の肩越しへ柄を立てる。待機中の槍衾と攻撃中は元の軌道を保つ。
    if (crowded && !u.isPlayer && (!hedge || engaged) && !u.atk && !sw) {
      // 背のすぐ後ろでは斜めの棒を交差させず、石突を体の脇へ引き、ほぼ直立させる。
      rx = Math.min(rx, -1.48); ry = 0; slide = Math.min(slide, -0.3);
    }
    const rxAim = rx;   // 穂先を上げる前の狙い（近すぎて上げた槍は、突く時にここへ突き下ろす）
    if ((engaged || watching) && dT < 99) {
      // 構えた穂先は相手の 0.55m 手前。近すぎれば柄を繰り込み、余る分だけ穂先を上げる。
      const over = reach0 - (dT - 0.55);
      if (over > 0) {
        // 徒歩の乱戦は長柄ほど深く短く持つ。一律 1.4m では長槍が皆直立してしまう。
        // 前の手と穂の根元の間を残す。味方が前にいる後列・馬上・本人は従来の持ち方。
        // 同じ握りのばねで溜め・突き・戻しまでつなぎ、攻撃の時刻や当たりは変えない。
        const shortGrip = !u.isPlayer && !u.mounted && !u.fleeing && !crowded
          && !tg.isStruct && tg.team !== u.team;
        const gripLimit = shortGrip ? Math.max(1.4, tip - Math.max(0.95, (w?.userData.spec?.hoL || 0.2) + 0.7)) : 1.4;
        slide = -Math.min(gripLimit, over);
        const rest = over + slide;
        if (rest > 0) rx = Math.min(rx, -Math.acos(Math.max(0.35, (reach0 + slide - rest) / (reach0 + slide))));
      }
    }
    const rxK = rx;   // 構えの傾き（振り抜いた後はここへ戻す）
    if (!sw && !(u.atk && !u.atk.ranged) && !u.pAtk) u.spW = 0;
    const a = u.atk && !u.atk.ranged ? u.atk : u.pAtk;
    if (a) {
      const k0 = Math.min(1, 1 - Math.max(0, a.t) / (a.dur || u.windup)), k = k0 * k0 * (3 - 2 * k0);
      // 振り上げて溜める（叩き）／引いて溜める（突き）／横へ振りかぶる（払い）
      // 本人を狙う一撃は、振りかぶりを大きく見せる（朱の弧に頼らず、構えの形で読めるように）
      const big = a.target && a.target.isPlayer ? 1.35 : 1;
      if (a.kind === 'slam') { rx = Math.min(rx, -0.1) - 1.0 * k * big; ext = -0.15 * k * big; }
      else if (a.kind === 'sweep') { ry = 0.8 * k * big * (a.dir || 1); rx = -0.1; }
      // 払い返しの溜め：柄を短く持ち直し、穂先を腰の高さで横へ引いて構える（頭の上へは差し上げない）
      else if (a.kind === 'spinW') { ry = 0.9 * k * (a.dir || 1); rx = rx * (1 - k) - 0.12 * k; slide = Math.min(slide, -0.7 * k); ext = -0.12 * k; }
      // 石突きの溜め：柄を前へ滑らせ、手元を体の前へ引き寄せる
      else if (a.kind === 'butt') { ext = 0.15 * k; slide = Math.min(slide, 0.5 * k); }
      else {
        // 初陣・森部の敵は突く前に手元を引き、穂先を少し起こす。待機の構えと区別する。
        // 攻撃の時刻・射程は保ち、既存の手と槍のばねだけを動かす。
        const warning = (this.world.def.missionStyle === 'lesson' || this.world.def.missionStyle === 'ford') && !u.isPlayer && !u.mounted && a.target?.isPlayer
          ? Math.sqrt(k) : 0;
        ext = -0.35 * k * big - .16 * warning;
        rx -= .22 * warning;
        u.spW = k * big + .16 / .35 * warning;
      }
      // 馬上の突きは片手：拳を肩の上へ引き上げ、穂先を下へ向けて溜める（上から突き下ろす）
      if (u.mounted && a.kind !== 'slam' && a.kind !== 'sweep' && a.kind !== 'spinW' && a.kind !== 'butt') { lift = 0.3 * k; rx += 0.18 * k; ext = -0.25 * k; }
    }
    if (sw && (sw.kind === 'thrust' || sw.kind === 'charge') && sw.t < sw.dur + 0.3) {
      // 突き：まっすぐ出して、引く。当たれば穂先は相手の所で止まり、外れれば体の脇を抜ける
      const p = sw.t / sw.dur;
      // 侍の素槍（短い柄）は腰を落として真っ直ぐ突き、引きが速い。長柄は繰り込みに間がかかる。
      const suYari = !u.mounted && (w?.userData.spec?.L ?? 9) < 4.2;
      // 突きの型（youken A2）：間で長い突き・短い突き・槍衾の突きを分け、繰り込みの間も型で変える
      const TF = THRUST_FORM[thrustClass(u, sw)];
      const out = thrustOut(p, sw.dur, TF[2] || (suYari ? 0.1 : close ? 0.14 : 0.26));
      // 自分の突きは大きく出して、振りが見えるように（兵は今までどおり）
      let e = spearThrustExtension(u) * out * TF[0];
      // 溜めの無い突き（本人の連打など）は、出だしに手元を一度引いて溜めを見せる（当たる時刻は同じ）
      if (!(u.spW > 0) && p < 0.3 && !reduceMotion()) e -= 0.13 * Math.sin(p / 0.3 * Math.PI) * (1 - out);
      // 伸び切った所で柄がしなって穂先が震え、繰り込みの出だしで返る（当たりの震えは army_combat が足す）
      if (p >= 0.5 && !sw.flexOut) { sw.flexOut = 1; if (sw.res === 'miss' || !sw.res) kickSpear(w, 1.3); }
      if (p >= 0.7 && !sw.flexBack) { sw.flexBack = 1; kickSpear(w, -0.7); }
      const cur = (reach0 + slide) * Math.cos(rx);
      if (sw.res === 'hit') e = Math.min(e, sw.d - 0.1 - cur);
      // 近すぎて穂先を上げていた槍は、突きで相手の胸へ突き下ろす（手元は少しでも前へ押し込む。引くだけの突きにしない）
      if (rx < rxAim - 0.08) { rx += (rxAim + 0.1 - rx) * 0.45 * out; e = Math.max(e, 0.18 * out); }
      else if (sw.res === 'armor' || sw.res === 'block') e = Math.min(e, sw.d - 0.3 - cur + (sw.res === 'block' ? -0.15 : 0));
      else if (sw.res === 'miss') ry = sw.side * 0.22 * out;
      // 溜めて引いた所から突き出す（溜めの引きを突きの出と入れ替える。手元が一コマで前へ跳ばない）
      ext = Math.max(-0.4, e - 0.35 * (u.spW || 0) * (1 - Math.min(1, p / 0.5)));
      if (p >= 0.5) u.spW = 0;
      // 馬上は鐙に立ち、肩の上に引き上げた拳を斜め下へ突き下ろす
      if (u.mounted) { rx += 0.18 * (1 - out) * (p < 0.4 ? 1 : 0) + 0.12 * out; lift = 0.3 * (1 - Math.min(1, p / 0.4)) * (p < 0.4 ? 1 : 0) - 0.05 * out; }
      if (sw.res === 'block' && p > 0.5) rx -= 0.25 * out;   // 受けられて穂先が上へ逸れる
    } else if (sw && sw.kind === 'slam' && sw.t < sw.dur + 0.3) {
      // 叩き：振り上げた長柄を、しなりを利かせて打ち下ろす
      const p = Math.min(1, sw.t / (sw.dur * sw.at));
      // 柄を受けられた叩きは胸前の槍で止まり、反発で跳ね返る。
      const end = -Math.atan2(sw.res === 'block' ? 0.12 : 0.55, Math.max(1, (sw.d || dT) - 0.1));
      const hi = -1.1;
      // 打ち下ろした後は、跳ね返りを受けて中くらいの速さで中段へ構え直す
      const r = clamp01((sw.t - sw.dur) / 0.3), back = r * r * (3 - 2 * r);
      rx = p < 1 ? hi + (end - hi) * p * p : end + Math.min(0.5, (sw.t - sw.dur * sw.at) * 0.6) * (sw.res === 'miss' ? 1 : 0.2);
      if (p >= 1) rx = rx * (1 - back) + rxK * back;
      if (sw.res === 'block' && p >= 1) rx -= 0.2 * Math.sin(clamp01((sw.t - sw.dur * sw.at) / 0.3) * Math.PI);
      ext = -0.1 * (1 - back);
    } else if (sw && sw.kind === 'spin' && sw.t < sw.dur + 0.35) {
      // 囲まれた時の払い返し：頭の上で回さず（ゲームの空回りにしない）、柄を短く持ち直して腰の高さで
      //   右から左へ薙ぎ、手の内で返して左から右へ払い戻す。一往復ごとに一瞬とどめ、振り終えたら中段へ
      const q0 = Math.min(1, sw.t / sw.dur), d = sw.dir || 1;
      const r = clamp01((sw.t - sw.dur) / 0.35), back = r * r * (3 - 2 * r);
      const s1 = clamp01((q0 - 0.08) / 0.38), s2 = clamp01((q0 - 0.56) / 0.38);
      const e1 = s1 * s1 * (3 - 2 * s1), e2 = s2 * s2 * (3 - 2 * s2);
      ry = q0 < 1 ? d * (0.9 - 1.9 * e1 + 1.9 * e2) : d * 0.9 * (1 - back);
      rx = -0.12 * (1 - back) + rxK * back; slide = Math.min(slide, -0.7 * (1 - back)); ext = -0.12 * (1 - back);
      if (q0 > 0.46 && !sw.flexA) { sw.flexA = 1; kickSpear(w, -1.4); }
    } else if (sw && sw.kind === 'butt' && sw.t < sw.dur + 0.3) {
      // 石突き：柄を握ったまま、尻を前（背後の敵なら後ろ）へ鋭く突き出す。前へは柄を手前へ滑らせて穂先を肩の上へ立て、後ろへは両手で引き抜くように
      const p = sw.t / sw.dur, out = thrustOut(Math.min(1, p), sw.dur);
      if (sw.rear) { ext = -0.55 * out; slide = Math.min(slide, -0.9 * out); rx = rx * (1 - out) - 0.25 * out; }
      else { rx = rx * (1 - out) - 1.25 * out; ext = 0.1 * out; slide = Math.max(slide, 1.0 * out); }
    } else if (sw && sw.kind === 'hook' && sw.t < sw.dur + 0.3) {
      // 十文字槍の引き倒し：まっすぐ突き出し（前の三割半）、鎌刃を掛けたまま穂先を下げて手前へ強く引き込み、腰へ引き付けてから中段へ戻す
      const p = sw.t / sw.dur;
      const x = clamp01(p / 0.35), out = x * x * (3 - 2 * x);
      const y = clamp01((p - 0.4) / 0.45), pull = y * y * (3 - 2 * y);
      const r = clamp01((sw.t - sw.dur) / 0.3), back = r * r * (3 - 2 * r);
      let e = 0.55 * out;
      const cur = (reach0 + slide) * Math.cos(rx);
      if (sw.res === 'hit' || sw.res === 'armor') e = Math.min(e, sw.d - 0.05 - cur);
      ext = (e * (1 - pull) - 0.42 * pull) * (1 - back);
      rx = rxK + 0.32 * pull * (1 - back); ry = -0.14 * pull * (1 - back) * (sw.side || 1);
      u.spW = 0;
    } else if (sw && sw.kind === 'sweep' && sw.t < sw.dur + 0.3) {
      // 払い：振りかぶった側から逆の側まで、腰で長柄を横に払い抜け、中くらいの速さで中段へ戻す
      const d = sw.dir || 1;
      if (sw.t < sw.dur) { const q0 = sw.t / sw.dur, q = q0 * q0 * (3 - 2 * q0); ry = d * (0.8 - 1.8 * q); rx = -0.1; }
      else { const r = Math.min(1, (sw.t - sw.dur) / 0.28), e = 1 - r * r * (3 - 2 * r); ry = ry * (1 - e) - d * 1.0 * e; rx = rxK * (1 - e) - 0.1 * e; }
    } else if (u.sweepT > 0) {
      const p = 1 - u.sweepT / 0.35;
      ry = Math.sin(p * Math.PI * 2) * 0.9;
      if (!u.isPlayer && sw && sw.kind === 'sweep') { const q0 = Math.min(1, sw.t / sw.dur), q = q0 * q0 * (3 - 2 * q0); ry = 0.8 - 1.8 * q; rx = -0.1; }
    } else if (u.slamT > 0 && u.isPlayer) { rx = -1.05 + (1 - u.slamT / 0.26) * 1.35; }
    else if (u.strikeT > 0 && u.isPlayer && !sw) ext = Math.sin((1 - u.strikeT / 0.2) * Math.PI) * 0.6;
    // 右手から相手の胸へ向ける。体が向き直る途中も左右のずれを追い、空いた所へ突かない。
    // 払いなどの横の軌道には元の内向きだけを足し、突きと中段だけ相手を追う。
    if (engaged && dT < 99 && !u.mounted) {
      const tracking = !u.isPlayer && tg.pos && !tg.isStruct
        && (!(crowded || u._spearLane?.blocked) || a || sw)
        && (!a || a.kind === 'thrust') && (!sw || sw.kind === 'thrust' || sw.kind === 'charge');
      ry += tracking ? Math.max(-0.45, Math.min(0.45, Math.atan2(sideT - h.position.x, Math.max(0.6, dT - 0.18))))
        : -Math.atan2(0.28, Math.max(1, dT));
    }
    // 構えたまま出した自分の技（叩き下ろし・払い）は、振り終えるまで構えの形で上書きしない（刀の受けと同じ）
    if ((u.guard || u.guardFlash > 0 || u.guarding > 0) && !(u.isPlayer && (u.pAtk || (sw && sw.t < sw.dur + 0.2)))) { rx = -0.9; ry = -0.25; }
    else if (u.contactCover > 0.01 && !a && !sw && !(u.planted > this.time) && !(u.yariOpenUntil > this.time)) {
      // 柄を斜めに起こして胸の前へ引く。穂先を上げ切らず、次の突きへ戻れる形。
      const k = u.contactCover;
      rx += (-0.72 - rx) * k; ry += ((u.id % 2 ? -0.3 : 0.18) - ry) * k;
      ext -= 0.13 * k;
    }
    // 払った柄を横へ送り、胸の高さへ戻す。防御と反撃の時計をそのまま使う。
    if (close && u.yariParryUntil > this.time && !a && !sw) {
      const q = clamp01(1 - (u.yariParryUntil - this.time) / 0.3);
      const beat = Math.sin(q * Math.PI);
      rx = -0.28 - 0.12 * beat; ry = -0.25 + 0.65 * beat; ext -= 0.1 * beat;
    }
    // 歩みと呼吸で穂先だけが小さく遅れる。遠景の更新は増やさない。
    if (close && !a && !sw && !u.hit && !reduceMotion()) {
      const ph = this.time * 2.3 + u.id * 2.39996;
      rx += Math.sin(ph) * 0.008 + Math.sin(this.time * 8.2 + u.id) * Math.min(0.016, (u.moving || 0) * 0.008);
      ry += Math.sin(ph * 0.71) * 0.009;
    }
    // 騎馬を受け止めた槍衾の者（checkYari）：石突を地に着け、穂先を馬の胸へ斜めに上げ、柄を手元へ引き寄せて踏ん張る
    if (u.planted > this.time && !u.isPlayer) { const k = Math.min(1, (u.planted - this.time) / 0.3); rx = rx * (1 - k) - 0.42 * k; ry = 0; ext = -0.25 * k; slide = Math.min(slide, -0.35 * k); }
    if (u.cheer > 0) { rx = -1.35; ext = 0.1 + Math.abs(Math.sin(this.time * 6)) * 0.15; }
    // K789 21 通過突きの後：伸びた槍を脇へ引き寄せ（穂先を起こして手元を引く）、手綱を取り直してから構えへ戻す（u.hiki789。上体は録った hiki）
    if (K789B && u.mounted && u.hiki789 && !u.isPlayer) {
      const p = clamp01(u.hiki789.t / u.hiki789.dur), pull = Math.sin(Math.min(1, p / 0.35) * Math.PI / 2) * (p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35);
      ext = Math.min(ext, -0.34 * pull); rx -= 0.32 * pull; ry *= 1 - pull; lift += 0.05 * pull;
    }
    // 馬上で駆ける時は、槍を脇に抱えて穂先を前へ倒す（駆け込みの構え）。並足へ落とすと立て直す
    if (u.mounted && !engaged && !a && !sw && !(K789B && u.hiki789)) {
      const v = u.isPlayer ? u.vel : u.mv, cs = v ? clamp01((hyp(v.x, v.z) - 7) / 3) : 0;
      if (cs > 0) { rx += (-0.22 - rx) * cs; ry += (-0.1 - ry) * cs; ext += 0.12 * cs; }
    }
    // K789 47 疲労：疲れ切った長柄は構えていても穂先が下がる（u.fat＝戦の疲れ・u.tire24＝斬り合いの長い疲れ。振る間は触らない）
    if (K789 && !u.isPlayer && !a && !sw) { const f = Math.max(u.fat || 0, (u.tire24 || 0) * 0.9); if (f > 0.35) rx += 0.14 * Math.min(1, (f - 0.35) / 0.65); }
    // 崩れた時は穂先が下がる
    if (u.hit && u.hit.kind !== 'flinch') rx += 0.12 * Math.sin(Math.min(1, u.hit.t / u.hit.dur) * Math.PI);
    // 士気が落ちると、槍先が揃わず揺れる
    const gm = g ? g.morale : 100;
    if (gm < 40 && !u.isPlayer) rx += Math.sin(this.time * 1.7 + u.id * 2.3) * (40 - gm) * 0.012;
    // 崩れかけ（士気 32 未満）の隊は、構えていない者から槍先が下がる（腕に力が入らない）
    if (gm < 32 && !u.isPlayer && !engaged && !u.fleeing) rx += (32 - gm) * 0.012;
    // 待つ間の持ち替え・手入れ（idleFx）
    if (u.idl && u.idl.rx && !u.atk && !u.swing && !hedge) rx += u.idl.rx;
    // 押し下げられた柄はすぐには持ち上がらない。立て直すまで穂先を下げ、隙を姿で示す。
    if (u.yariOpenUntil > this.time && !u.mounted && !a && !sw) {
      const k = clamp01((u.yariOpenUntil - this.time) / 1.2);
      rx += (0.35 - rx) * k; ry *= 1 - k; ext = -0.15 * k;
    }
    // 谷の後列は待機中だけ立て気味に持つ。狙い・突き・受けの向きは保つ。
    if (this.world.def.allySpearSpread && u.team === 0 && !u.isPlayer && !u.mounted && !engaged && !a && !sw && !u.fleeing && !(u.stagger > 0) && !u.guard && !(u.guardFlash > 0) && !(u.guarding > 0) && !(u.planted > this.time) && !(u.cheer > 0) && !(u.yariOpenUntil > this.time) && !(u.jinchu && !u.jinchu.standing)) {
      rx = -0.9 - ((u.id * 0.3719) % 1) * 0.45;
      ry += ((u.id * 0.5813) % 1 - 0.5) * 0.24;
    }
    // 敵を見つけただけでは後列の槍を寝かせない。前の味方を越すまでは立てて運ぶ。
    // 攻撃中の軌道・間合い・当たりは保ち、構えの絵だけを整える。
    let front = u.spearFront?.alive ? u.spearFront : u._contactFront?.alive ? u._contactFront : u._lineFront?.alive ? u._lineFront : u.pressBack?.alive ? u.pressBack : u._poseFront?.alive ? u._poseFront : null;
    // 前列が離れた後も古い印だけで立て続けない。実際に柄が触れる肩幅だけを避ける。
    if (front) {
      const dx = front.pos.x - u.pos.x, dz = front.pos.z - u.pos.z;
      const ahead = dx * Math.sin(u.heading) + dz * Math.cos(u.heading);
      const side = Math.abs(dx * Math.cos(u.heading) - dz * Math.sin(u.heading));
      if (front.team !== u.team || ahead <= .2 || ahead > 2.6 || side > .48 || Math.abs(front.pos.y - u.pos.y) > .85) front = null;
    }
    // 近景の槍衾でも二列目を認め、下の頭越しの支えへ渡す。
    // 従来は近景でこの印が消え、前列の攻防へ連なる姿が遠景にしか出なかった。
    u.spearRear = !!(front && (!(this.world.def.livingSpearHedge && u.camD < 32) || crowded || this.world.def.rearSpearSupport) && !u.isPlayer && !u.mounted && !a && !sw && !u.fleeing && !(u.stagger > 0) && !(u.cheer > 0) && !(u.yariOpenUntil > this.time));
    if (u.spearRear) {
      rx = -1.06 - ((u.id * 0.381966) % 1) * 0.32;
      // 柄を一人ずつ左右へ少し開く（後ろから見て平行な棒の列にしない。11/1）
      ry = Math.max(-0.12, Math.min(0.12, ry)) + (((u.id * 0.5813) % 1) - 0.5) * 0.4; slide = 0; ext = -0.28;
    } else if (engaged && dT < 99 && !u.isPlayer && !u.mounted && !a && !sw) {
      // 胴の見回しで槍が敵から外れないよう、手元で向きを戻す。
      ry = Math.max(-0.45, Math.min(0.45, Math.atan2(sideT - h.position.x, Math.max(0.6, dT - 0.18)) - u.body.rotation.y));
    }
    // 攻撃中も味方の背へ柄を通さない。既存の近傍調べの印だけで手元を引き、穂先を立てる。
    if (!u.isPlayer && !u.mounted && (crowded || u.spearRear)) {
      // 肩の上へ穂先を逃がしつつ、全員が垂直の棒にならない角度で支える。
      // 現在の肩の位置を使い、前列へ出た兵は通常の構えへ戻す。
      // 攻撃・受けの間は深く引き起こし、攻撃の時計と当たりは保つ。
      const carry = -1.06 - ((u.id * 0.381966) % 1) * 0.32 - (u.contactLoad || 0) * .1;
      const holding = !a && !sw && !u.guard && !(u.guardFlash > 0) && !(u.guarding > 0)
        && !(u.planted > this.time) && !(u.cheer > 0) && !(u.stagger > 0)
        && !(u.yariOpenUntil > this.time) && !(u.jinchu && !u.jinchu.standing);
      // ?kamae：突く・溜める間は真上へ立てず、拳を上げて前の者の頭越しに突く（穂先は斜め上 25〜35 度）
      const kmOver = KAMAE && (a || sw) && !u.guard && !(u.guardFlash > 0) && !(u.guarding > 0) && !(u.stagger > 0);
      rx = holding ? carry : kmOver ? Math.min(rx, -0.44 - (u.id % 3) * 0.08) : Math.min(rx, -1.38, carry);
      if (kmOver) lift = Math.max(lift, 0.3 + (u.id % 3) * 0.05);
      ry = holding ? (((u.id * 0.5813) % 1) - 0.5) * 0.4 : 0; ext = Math.min(ext, -0.28);
      // 立てた石突きを土へ埋めない。拳を引き、柄は握りの中で上へ送る。
      const gripY = h.position.y - (u.spLift || 0) + u.body.position.y;
      slide = Math.max(0, Math.abs(w?.userData.butt || -1.25) - Math.max(0.15, gripY - 0.06) / Math.max(0.5, Math.sin(-rx)));
    }
    // 乱戦で待つ長柄を一律の水平へ戻さない。間合いを詰められたら穂先を起こし、
    // 相手が引くと中段へ戻す。肩口・胸前・低い構えを分け、同じ高さの棒の列を避ける。
    // 既存の相手と手元のばねだけを使う。技の軌道・当たり・移動・攻撃の時計は保つ。
    if (engaged && dT < 99 && tg?.alive && !tg.isStruct && tg.team !== u.team && u.camD < 32
      && !u.isPlayer && !u.mounted && !u.fleeing && !u.dropped && !u.dragging && !u.climb && !u.perch
      && !u.spearRear && !crowded && !u._spearLane?.blocked && !a && !sw
      && !u.hit && !u.dodging && !u.downed && !(u.stagger > 0) && !(u.cheer > 0)
      && !(u.guard || u.guardFlash > 0 || u.guarding > 0) && !(u.planted > this.time)
      && !(u.yariOpenUntil > this.time) && !(u.jinchu && !u.jinchu.standing)) {
      const close = clamp01((reach0 + 1.6 - dT) / 3.2);
      const level = u.id % 3;
      // 相手の突き戻しに合わせて柄を引き、次の溜めでは受けの構えへ渡す。
      const receive = reduceMotion() ? 0 : u.contactLoad || 0;
      const ready = close * (0.65 + 0.35 * (u.contactBrace || 0));
      // 古い混雑の印で前列の構え直しを止めない。敵の溜めには脇へ払い、手元を引く。
      const threat = tg.atk && !tg.atk.ranged && tg.atk.target === u
        ? clamp01(1 - Math.max(0, tg.atk.t) / Math.max(.1, tg.atk.dur || tg.windup || .6)) : 0;
      rx = Math.min(rx, rxAim - ready * (0.24 + level * 0.24) - threat * .16);
      ry += (u.id % 2 ? 1 : -1) * threat * .18;
      ext -= ready * (0.08 + level * 0.045) + receive * 0.08;
      ext -= threat * .12;
      lift += ready * level * 0.055;
    }
    // 突きには横から柄を寄せ、振り下ろしには穂先と拳を上げる。既存のばねで構えへ戻す。
    // 後列は味方の背へ柄を倒さず、前列だけ目前の打ち筋へ応じる。
    if (!u.spearRear && !crowded && !a && !sw && !u.isPlayer && !u.mounted && !u.hit && !u.dodging && !u.downed
      && !(u.cheer > 0) && !(u.planted > this.time) && !(u.yariOpenUntil > this.time) && !reduceMotion()) {
      const p = u.contactParry || 0, high = u.contactParryHigh || 0;
      rx += (-0.2 - rx) * p - 0.6 * high;
      ry += (u.contactParrySide || 0) * 0.42;
      ext -= 0.16 * p; lift += 0.16 * high;
    }
    // 応戦する味方の後ろでは、頭上を通せる時だけ肩口へ構える。
    // 密着・段差・行軍では立て槍を保つ。既存の前列と攻防の時計だけを使う描画処理。
    u.spearSupport = false;
    const frontFoe = front?.swing?.target || front?.atk?.target || front?.target || front?.poseTarget;
    if (u.spearRear && u.camD < 26 && !u._spearLane?.rearBlocked && !(u._spearLane?.obstacles > 1) && (!hedge || this.world.def.rearSpearSupport) && !u.hit && !u.downed && !u.dropped && !u.climb
      && !u.dodging && !u.guard && !(u.guardFlash > 0) && !(u.guarding > 0)
      && !(u.planted > this.time) && u.moving < 1.6 && front.team === u.team
      && !front.mounted && !front.fleeing && frontFoe?.alive && !frontFoe.isStruct
      && frontFoe.team !== u.team && Math.cos(u.heading - front.heading) > 0.7
      && Math.abs(front.pos.y - u.pos.y) < 0.5
      && this.distTo(front, frontFoe) < Math.min(6, (front.reach || 2) + 1)) {
      const dx = front.pos.x - u.pos.x, dz = front.pos.z - u.pos.z;
      const ahead = dx * Math.sin(u.heading) + dz * Math.cos(u.heading);
      const side = Math.abs(dx * Math.cos(u.heading) - dz * Math.sin(u.heading));
      if (ahead > 0.8 && ahead < 2.2 && side < 0.65) {
        u.spearSupport = true;
        const load = reduceMotion() ? 0 : u.contactLoad || 0;
        const push = reduceMotion() ? 0 : u.contactPush || 0;
        // 後列の段ごとに拳と穂先をずらし、頭上に水平な柄を重ねない。
        lift = 0.34 + (u.id % 3) * 0.08 + 0.06 * (u.contactBrace || 0);
        const gripY = h.position.y - (u.spLift || 0) + u.body.position.y + lift;
        // 笠の上に余白を残す。受けで引き、前列の押し返しで手元を送る。
        // 前列の笠の頂点より高く通す。頭上へ水平に寝かせ、笠と柄を交差させない。
        rx = Math.min(-0.38 - (u.id % 3) * 0.08,
          -Math.atan2(Math.max(0.3, front.pos.y - u.pos.y + 2.25 - gripY), ahead - 0.1)) - load * 0.06;
        // 後列の胸のひねりを柄へ重ねない。前列の向きへそろえ、隣の槍との交差を抑える。
        ry = Math.max(-0.18, Math.min(0.18, angleDiff(u.heading, front.heading))) - u.body.rotation.y;
        ext = -0.22 - 0.1 * load + 0.09 * push;
        slide = Math.max(0, Math.abs(w?.userData.butt || -1.25) - (gripY - 0.1) / Math.max(0.3, Math.sin(-rx)));
      }
    }
    // 逃げる長柄は、後列の構え・敵への向け直しを終えてから脇へ引く。
    // 崩れた隊の古い前列参照で、逃げる背から槍を構え直さない。
    // 密着時は穂先を起こす処理を残し、既存のばねで抱える姿へつなぐ。
    if (this.world.def.closeBattleWeight && !reduceMotion() && (u.fleeing || this.world.def.routedFlightPose && routedPose(u.group)) && !u.isPlayer && !u.mounted && !a && !sw && !u.hit && !(u.stagger > 0)) {
      // 腰と同じ実移動の採寸を使う。詰まって止まる間は長柄を起こし、
      // 走り出す時だけ脇へ倒す。既存のばねでつなぎ、進路と当たりは変えない。
      const pace = this.world.def.groundedFlightGrip
        ? clamp01(Math.min(u.moving, (u._flightSpeed || 0) / 2.4) / 1.1) : 1;
      const carry = -1.42 + (0.47 - (u.id % 5) * 0.055) * pace;
      rx = crowded || u.spearRear ? Math.min(rx, carry, -1.3) : carry;
      ry = (u.id % 2 ? -1 : 1) * (0.06 + 0.1 * pace);
      ext = Math.min(ext, -0.04 - 0.08 * pace);
      if (!crowded && !u.spearRear) slide = -0.2 * pace;
      lift = 0; u.spearSupport = false;
    }
    // 後の受け・支えの処理でも、密集した肩へ柄を寝かせ直さない。
    // 前列一人の頭上を支える姿は保ち、混み合う後列は石突を上へ送って立てる。
    if (crowded && !u.spearSupport && !u.isPlayer && !u.mounted && !(KAMAE && (a || sw) && !u.guard && !(u.guardFlash > 0) && !(u.guarding > 0) && !(u.stagger > 0))) {
      rx = Math.min(rx, -1.43 - (u.id % 4) * 0.025);
      ry = -u.body.rotation.y;
      ext = Math.min(ext, -0.22);
      const gripY = h.position.y - (u.spLift || 0) + u.body.position.y + lift;
      slide = Math.max(0, Math.abs(w?.userData.butt || -1.25)
        - Math.max(0.15, gripY - 0.06) / Math.max(0.5, Math.sin(-rx)));
    }
    // 短く握った長槍の石突きも後ろの人へ通さない。溜め・突きの時刻は保ち、
    // 背後が詰まる時だけ柄を肩の上へ逃がす。近傍調べの結果を使い回す。
    if (u._spearLane?.rearBlocked && this.world.def.livingSpearHedge && u.camD < 32
      && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed && !u.dropped && !u.climb && !(KAMAE && (a || sw))) {   // ?kamae：溜め・突きの間は肩の上へ逃がさない
      rx = Math.min(rx, -1.18 - (u.id % 4) * .055);
      ry = -u.body.rotation.y; ext = Math.min(ext, -.18);
      const gripY = h.position.y - (u.spLift || 0) + u.body.position.y + lift;
      slide = Math.max(0, Math.abs(w?.userData.butt || -1.25)
        - Math.max(.15, gripY - .06) / Math.max(.5, Math.sin(-rx)));
    }
    // 密着時は半身で肩を外す。移動・当たりは変えず、腰と手元の向きだけを合わせる。
    if (this.world.def.livingSpearHedge && close && dT < 1.5 && !u.isPlayer && !u.mounted
      && !a && !sw && !u.hit && !u.downed && !u.dodging && !u.fleeing) {
      const avoid = clamp01((1.5 - dT) / .9), side = sideT >= 0 ? -1 : 1;
      u.body.rotation.y += side * avoid * .22;
      u.body.rotation.z += side * avoid * .07;
      ry -= side * avoid * .22;
      ext = Math.min(ext, -.18 * avoid);
    }
    // 戦っていない徒歩の長柄は立てて運び、通り道を横切る長い線を減らす。
    // 人数・武器の長さ・攻撃と当たりは変えず、構えのばねだけへ渡す。
    if ((!u.isPlayer || playerCarry) && !u.mounted && !engaged && !watching && !hedge && !a && !sw
      && !u.hit && !u.downed && !u.dropped && !u.climb && !u.fleeing
      && !(u.cheer > 0) && !(u.stagger > 0) && !(u.contactBrace > .1)
      && !(u.jinchu && !u.jinchu.standing) && (w?.userData.spec?.L || 0) >= 4.5) {
      if (K744YARI && !globalThis.__k744yariOff) {
        // K744 群れ（12/05 iMac 群れの係）：行進の長柄が皆同じ角度でまっすぐ立ち、平行の棒の列に見えた。
        //   人ごとに前への倒し（約6〜18°）と左右の開き（±6°）を変え、歩く者は自分の歩みの拍子で柄が揺れる
        //   （一足ごとに前後へ小さく・一歩みで左右へ体重の移りにつれて）。立てて運ぶ形と通り道の細さは保つ。?k744yari=0 で前
        const c = carrySway(u);
        rx = Math.min(rx, c.lean);
        ry = -u.body.rotation.y + c.side;
      } else {
        rx = Math.min(rx, -1.42 - (u.id % 3) * .035);
        ry = -u.body.rotation.y;
      }
      const gripY = h.position.y - (u.spLift || 0) + u.body.position.y + lift;
      slide = Math.max(0, Math.abs(w.userData.butt || -1.25)
        - Math.max(.15, gripY - .06) / Math.max(.5, Math.sin(-rx)));
    }
    // 待つ槍の林は、渡る風の一吹きで穂先が隣と揃って傾ぎ、隊ごとの息で一斉に小さく上下する
    if (!engaged && !a && !sw && !u.isPlayer && !u.mounted && !u.fleeing && !(u.cheer > 0) && !(u.stagger > 0)
      && !(u.contactBrace > .1) && !(u.jinchu && !u.jinchu.standing) && !reduceMotion()) {
      const gw = gustAt(this, u.pos.x, u.pos.z), gph = (g?.id || 0) * 2.399;
      rx += (hedge ? 0.025 : 0.045) * Math.sin(this.time * 0.9 + gph) - gw * (hedge ? 0.02 : 0.05);
      ry += gw * 0.03 * Math.sign(WIND_STATE.dirX || 1);
    }
    // 12/25 クラウド sune 持ち主（写真の目：川を潜って下る供と強右衛門が五m の長柄を立てたまま泳ぎ、穂先が画面の上へ突き抜けた）：
    //   戦の def.wadeSpearLow がある時だけ、水の中で構えも突きもしていない長柄は、穂先を少し下げて水面に沿わせ脇へ寄せて運ぶ（得物は隠さない・形も数も同じ）。
    //   水の当たりは兵ごとに〇・三秒に一度だけ見る。他の戦は今のまま。?k1225ws=0 で前
    if (this.world.def.wadeSpearLow && K1225WS && !engaged && !watching && !a && !sw && !u.mounted && !(u.cheer > 0) && u.camD < 45) {
      if (!(Math.abs(u._ws || 0) > this.time)) u._ws = (this.world.inWaterAt?.(u.pos.x, u.pos.z) ? 1 : -1) * (this.time + 0.3);   // 正＝水の中・絶対値＝次に見る時
      if (u._ws > 0) { rx = 0.04 + ((u.id * 0.3719) % 1) * 0.06; ry = (u.id % 2 ? 1 : -1) * 0.22; }
    }
    // 1/02 十二回目：溜め・振りの間に柄が立つ時は、握りを体の前へ出して両手で持てる所に置く（動きの表 motion1227.js SPEAR_TATE・旗の陰）
    if (SPEAR_TATE && (a || sw) && rx < SPEAR_TATE.rx && !u.isPlayer && !u.mounted && !globalThis.__m1227off) ext = Math.max(ext, SPEAR_TATE.z - 0.18);
    // なめらかに（突きの速さは残す）
    const s = u.spr || (u.spr = { rx, ry, sl: slide });
    // 打つ間は速く、振り抜いた後の戻りは中くらい（止まった形へ一コマで跳ばない）
    const hot = a || (sw && sw.t < sw.dur);
    // 速さを持ったばねで寄せる：溜め→突き→戻り→次の突きが、止まらず・跳ばずに一続きの動きになる
    const wk = hot ? 46 : sw ? 26 : 16;
    spr2(s, 'rx', rx, wk, dt); spr2(s, 'ry', ry, wk, dt); spr2(s, 'sl', slide, hot ? 26 : 14, dt);
    // 1/02 十二回目：溜め・突きの間に柄が立つ訳を数える（?m1227stat=1 の量る時だけ字を作る。握りの一か所 f92Grip の数え口 gripStat が読む）
    if (M1227STAT && (a || sw)) { const L = u._spearLane; u._spWhy = ' ' + ((a ? a.kind : sw.kind) || 'thrust') + ' 目当て' + Math.round(-rx * 57.3 / 20) * 20 + ' 今' + Math.round(-s.rx * 57.3 / 20) * 20 + (rxK < rxAim - 0.08 ? ' 近' : '') + (crowded ? ' 混' : '') + (L && L.blocked ? (L.direct ? ' 塞直' : ' 塞') : '') + (L && L.rearBlocked ? ' 後塞' : '') + (hedge ? ' 衾' : ''); }
    // 手の前後も同じばねで（引いて溜めた所から突き出す時に、手が一コマで跳ばない。突きの速さは残す）
    if (s.ex === undefined) s.ex = ext; else spr2(s, 'ex', ext, hot ? 48 : 26, dt);
    h.rotation.x = s.rx; h.rotation.y = s.ry; h.position.z = 0.18 + s.ex;
    // 12/27 F94（K1226g kaito「槍が体を横に貫く」・?f94yari=1・既定は切）：柄を横へ向ける（ry）・短く持って後ろへ長く出す（sl）と、握りより後ろの柄が
    //   自分の胴の芯（体の中心の縦の線・腰〜胸の高さ）を横切っていた（九家の流し 27 戦で 13 回・胴の芯から 2〜9cm。例：布施 34 秒 握り x0.16 z0.33・ry 0.28・繰り込み 1.31m）。
    //   柄の線と胴の芯の横の離れが 0.15m より近く、その所が柄の内・腰〜胸の高さなら、握りを横（握りのある側）へ出して胴の外を通す（最大 0.25m・境目は重みで滑らか）。
    //   足した分は兵ごとに覚えて毎コマ引いてから置き直す（積み重ねない）。振りの時刻・当たり・穂先の向きは変えない。馬上と一人称の本人は前のまま
    if (f94yOn()) {
      const m = F94Y_PUSH.get(u); if (m) { if (h.position.x === m[0]) h.position.x -= m[1]; F94Y_PUSH.delete(u); }
      if (!u.mounted && !(u.isPlayer && (u.fpk || 0) > 0.01) && w) {
        // 胴の芯：骨の人は前のコマの腰・胸の骨の所とその間の三点（録った突き・叩きで体が握りの方へ踏み込み前へ傾くと、体の中心は兵の根から 0.2〜0.3m ずれ、腰と胸でも 0.1m 違う・布施 40〜66 秒）。
        //   骨の無い兵・遠い兵は兵の根の真上の一点。三点とも同じ側へ 0.15m 離れるだけ握りを横へ出す
        const sy = Math.sin(s.ry), cy = Math.cos(s.ry), cx = Math.cos(s.rx), sx = Math.sin(s.rx);
        if (cx > 0.3 && cy > 0.2) {
          const B = u.human && u.human.bones, live = B && B.Hips && B.Spine2 && h.parent && u.camD < 32 && u.human.root && u.human.root.visible !== false && u.human.poseReady !== false;   // drove はコマの頭で偽に戻るので見ない（ここは骨を動かす前＝前のコマの骨）
          let n = 1; _f94p[0] = 0; _f94p[1] = 1.05; _f94p[2] = 0;
          if (live) {
            let e = B.Hips.matrixWorld.elements; _f94v.set(e[12], e[13], e[14]); h.parent.worldToLocal(_f94v);
            if (_f94v.x * _f94v.x + _f94v.z * _f94v.z < 0.64) {
              _f94p[0] = _f94v.x; _f94p[1] = _f94v.y; _f94p[2] = _f94v.z;
              e = B.Spine2.matrixWorld.elements; _f94v.set(e[12], e[13], e[14]); h.parent.worldToLocal(_f94v);
              _f94p[3] = _f94v.x; _f94p[4] = _f94v.y; _f94p[5] = _f94v.z;
              _f94p[6] = (_f94p[0] + _f94p[3]) / 2; _f94p[7] = (_f94p[1] + _f94p[4]) / 2; _f94p[8] = (_f94p[2] + _f94p[5]) / 2; n = 3;
            }
          }
          const t0 = (w.userData.butt ?? -1.25) + s.sl, t1 = (w.userData.tip ?? 2) + s.sl, R = 0.15;
          let sum = 0, hit = 0, kk = 0;
          for (let i = 0; i < n; i++) {
            const px = h.position.x - _f94p[i * 3], pz = h.position.z - _f94p[i * 3 + 2], sd = px * cy - pz * sy, ts = -(px * sy + pz * cy) / cx, dy = h.position.y - sx * ts - _f94p[i * 3 + 1];
            _f94s[i] = sd; _f94k[i] = 0;
            if (ts > t0 && ts < t1 && dy > -0.3 && dy < 0.3) { _f94k[i] = Math.min(1, (ts - t0) / 0.15, (t1 - ts) / 0.15, (dy + 0.3) / 0.1, (0.3 - dy) / 0.1); sum += sd; if (Math.abs(sd) < R) hit = 1; if (_f94k[i] > kk) kk = _f94k[i]; }
          }
          if (hit) {
            const sg = Math.abs(sum) > 0.01 ? Math.sign(sum) : (h.position.x >= _f94p[0] ? 1 : -1);
            let need = 0; for (let i = 0; i < n; i++) if (_f94k[i] > 0) { const d = sg * R - _f94s[i]; if (d * sg > need * sg) need = d; }
            const dx = Math.max(-0.3, Math.min(0.3, need / cy)) * kk * Math.min(1, (cx - 0.3) / 0.15, (cy - 0.2) / 0.15);
            if (dx) { h.position.x += dx; F94Y_PUSH.set(u, [h.position.x, dx]); F94Y_STAT.pushed++; }
          }
        }
      }
    }
    // 馬上の片手突き：拳の上げ下げ（前のコマの分を戻してから置く）
    s.lf = u.mounted || lift || s.lf ? (s.lf || 0) + (lift - (s.lf || 0)) * Math.min(1, dt * (hot ? 24 : 12)) : 0;
    if (!u.mounted && Math.abs(s.lf) < 0.002 && !lift) s.lf = 0;
    h.position.y += s.lf - (u.spLift || 0); u.spLift = s.lf;
    if (w) w.position.z = s.sl;
    // しなり：近くの兵だけ。柄が水平に近いほど先が垂れる
    // 押し合いで柄へ掛かる重さも同じばねへ渡す。新しい形や物理の計算枠は増やさない。
    const pressure = this.world.def.livingSpearHedge && !hot && !u.isPlayer && !reduceMotion()
      ? (u.contactBrace || 0) * Math.sin(this.time * (1.1 + u.id % 4 * 0.13) + u.id * 2.399) * 1.4 : 0;
    // K1219SP（12/19 kaito「槍が曲がって見える」）：一人称の目のすぐ前の自分の槍は、しなりの三つの節の継ぎ目が大きく映り、突いた・当たった揺れで柄が途中で折れて見えた。
    //   一人称の間（u.fpk）は自分の槍を一本の形のまま描く（ほかの兵と三人称の自分は今のまま）。?k1219sp=0 で前
    if (w) flexSpear(w, dt, u.camD < 26 && !(K1219SP && u.isPlayer && u.fpk > 0.3), Math.cos(s.rx) + pressure);
  },

  // 打刀：構え（中段）・袈裟（右上から左下）・逆袈裟（左下から右上）・横に薙ぐ・突き・受け（刃を横にして受ける）
  poseSword(u, dt, engaged) {
    const SWK = swk();
    const h = u.hand, oy = u.mounted ? RIDE.y : 0;
    // [x, y, z, 上下, 左右, 刃の向き]
    // 構えは人ごとに：中段が多く、八相（右肩の上に立てる）・上段も混ぜる
    const C = u.isPlayer || M1227 ? SWK.chudan : u.id % 4 === 2 ? KAMAE_HASSO : u.id % 4 === 3 ? KAMAE_JODAN : SWK.chudan;
    // 馬上の刀は中段に前へ突き出さない（馬の首の上に切っ先が出て変。kaito 11/12 天王寺 13）：右肩の上に立てる八相で構え、
    //   斬る時だけ右の脇へ振り下ろす（下の馬上の斬りの型）。本人も馬上は同じ
    // 一人称で馬上の本人は、八相だと刀が画面の右上の外へ出る（K055）＝やや前・低めに構えて切っ先を画面の右上に入れる
    const K = u.mounted ? (u.isPlayer && (u.fpk || 0) > 0.5 ? KAMAE_FP_RIDE : KAMAE_HASSO) : C;
    // 一人称の本人は、相手がいなくても中段に構える（下げ刀だと切っ先が画面の下へ外れて見えない。kaito 11/11 天王寺の声10）
    let P = engaged || (u.isPlayer && (u.fpk || 0) > 0.5) ? K : SWK.sage;
    //   身構え（30m の内に敵）でも、歩いて寄る間（相手が 4.5m より遠い・打つ・振る・受ける間でない）は提げて歩き、間合いに入ってから構える
    const bw27 = WALK1227 && u.human && u.human.act && u.human.act.walk, wk27 = bw27 ? bw27.getEffectiveWeight() : 0;
    const t27 = u.target || u.poseTarget, far27 = !t27 || !t27.pos || hyp(t27.pos.x - u.pos.x, t27.pos.z - u.pos.z) > 4.5;
    if (WALK1227 && !u.isPlayer && !u.mounted && (P === SWK.sage || wk27 > 0.3 && far27 && !(u.atk && !u.atk.ranged) && !u.pAtk && !u.swing && !u.guard && !(u.guardFlash > 0) && !(u.guarding > 0))) {
      P = SAGE27.slice(); if (wk27 > 0.05) { const ph = Math.sin(bw27.time / bw27.getClip().duration * Math.PI * 2); P[2] += ph * 0.06 * Math.min(1, wk27); P[3] += ph * 0.08 * Math.min(1, wk27); }
    }
    const a = u.atk && !u.atk.ranged ? u.atk : u.pAtk, sw = u.swing;
    // 馬上の斬りは、すれ違う徒歩の相手へ右の脇へ斬り下ろす（袈裟・逆袈裟・横はどれも馬の右の低い所へ）
    if (a && SWK[swordKind(u, a.kind) + '0']) {
      // 溜め：ゆっくり振りかぶり、振りかぶり切った所で一瞬ためる。
      //   前の太刀の残心・戻りの途中から振りかぶる時は、構え（中段）へ戻らず、今の刀の所から次の振りかぶりへ流れる（切り返し）
      const k0 = Math.min(1, 1 - Math.max(0, a.t) / (a.dur || u.windup)), k = k0 * k0 * (3 - 2 * k0);
      if (!u.swFrom || u.swAk !== a.kind || k0 < (u.swK0 ?? 1) - 0.02) { u.swFrom = (u.swp || K).slice(); u.swAk = a.kind; }
      u.swK0 = k0;
      const ka = swordKind(u, a.kind), to = SWK[ka + '0'];
      // 刃の向きは近い方へ回す（遠回りに一回りさせない）
      if (KATA1228 && Math.abs(u.swFrom[5] - to[5]) > Math.PI) { const o = u.swFrom[5] > to[5] ? -2 * Math.PI : 2 * Math.PI; u.swFrom[5] += o; if (u.swp) u.swp[5] += o; }
      P = lerpPose(u.swFrom, to, k, swordPose);
      if (KATA1228 && ka === 'gyaku') P[5] = u.swFrom[5] + (to[5] - u.swFrom[5]) * k * 0.7;   // 残りの三割は斬り出しながら返す
    } else if (sw && SWK[swordKind(u, sw.kind) + '0'] && sw.t < sw.dur + 0.3) {
      // 振り：振りかぶりから加速して一気に斬り抜き（出の 0.85 で振り切る）、当たった所で止まる（受けられれば途中で弾かれ、甲冑なら浅く止まる）
      // 振り出しの 0.1 秒は手元だけが先に動き（腰が切れてから刀が走る）、そこから加速して一気に斬り抜く
      const p = Math.min(1, sw.t / (sw.dur * 0.85));
      let q = p * p * (3.4 - 2.4 * p);
      // K789 12 刀同士が毎回真ん中で止まらない：受けられた三太刀に二つは、相手の刀の上を滑って外へ流れ（止まるのは一つ＝鍔迫りへ）
      if (sw.slip789 === undefined && sw.res) sw.slip789 = K789 && sw.res === 'block' && !u.isPlayer ? ((u.id + (u.swN789 = (u.swN789 || 0) + 1)) % 3 !== 0) : false;
      const slip = !!sw.slip789 && sw.res === 'block';
      const stop = sw.res === 'block' ? (slip ? 0.8 : 0.45) : sw.res === 'armor' ? 0.65 : 1;
      // 手応え：受けられた・金具に当たった刀は止まり、手首に返って小さく跳ね戻り、また押さえる（刃が止まる）
      const over = Math.max(0, q - stop);
      q = Math.min(q, stop);
      if (stop < 1 && over > 0 && !slip) q -= Math.sin(Math.min(1, over * 5) * Math.PI) * (sw.res === 'block' ? 0.1 : 0.06);
      // 刃筋が流れる：斬り抜けた刀は勢いで振り終わりの形の先へ少し流れ、そこで止まる（斬った後に手で止めない）
      else if (stop === 1) q += 0.12 * Math.sin(clamp01((sw.t - sw.dur * 0.85) / (sw.dur * 0.35 + 0.05)) * Math.PI / 2);
      const kd = swordKind(u, sw.kind);
      P = lerpPose(SWK[kd + '0'], SWK[kd + '1'], q, swordPose);
      // 刀は肩を中心に弧を描いて振られる：途中では手が体の前へ張り出す（二つの形をまっすぐ結ぶと、手が胸に寄って縮こまる）
      const arc = Math.sin(Math.min(1, q) * Math.PI);
      if (KATA1228 && kd === 'gyaku') P[5] -= 0.65 * (1 - Math.min(1, p / 0.35));
      P[2] += arc * 0.24; P[1] += arc * 0.05;
      // 滑った刀：受けた刃の上を外へ逸れ、手元が横へ流れて刃の向きも開く（体が一瞬開く）
      if (slip && q > 0.45) { const e = Math.min(1, (q - 0.45) / 0.35), sd = sw.side || (u.id % 2 ? 1 : -1); P[0] += sd * 0.13 * e; P[4] += sd * 0.3 * e; P[1] -= 0.05 * e; }
      // 残心：流れ切った形のまま一呼吸（0.1 秒）とどめ、切っ先を相手へ戻しながら中段へ構え直す（0.2 秒）
      if (KATA1228 && kd === 'gyaku' && !u.mounted) {
        // 斬り上げた刀は止めずに右の肩の後ろへ流し、その動きの中で刃を返して構えへ
        if (sw.t > sw.dur) { const r0 = clamp01((sw.t - sw.dur - 0.02) / 0.28), r = r0 * r0 * (3 - 2 * r0); for (let i = 0; i < 6; i++) P[i] = P[i] * (1 - r) * (1 - r) + 2 * r * (1 - r) * GYAKU_BACK[i] + r * r * K[i]; }
      } else if (sw.t > sw.dur) { const r = clamp01((sw.t - sw.dur - 0.1) / 0.2); P = lerpPose(P, K, r * r * (3 - 2 * r), swordPose); }
    } else if (u.strikeT > 0 && u.isPlayer) {
      P = lerpPose(SWK.kesa0, SWK.kesa1, 1 - u.strikeT / 0.2, swordPose);
    }
    if (!a) u.swFrom = null;
    // 打ち手の振りに合わせて刀を胸の前へ引き上げる。足・腰と同じ受けの時計を使う。
    if (!a && !sw && !u.isPlayer && !u.mounted && !u.hit && !u.dodging && !u.downed && !reduceMotion()) {
      // 腰と連動する受けを残し、近くでは敵の打つ高さと左右へ手元を合わせる。
      const k = Math.max((u.contactLoad || 0) * (u.contactBrace || 0), u.contactParry || 0);
      if (k > 0.001) {
        P = lerpPose(P, SWK.uke, k, swordPose);
        P[1] += 0.12 * (u.contactParryHigh || 0);
        P[4] += 0.3 * (u.contactParrySide || 0);
      }
    }
    if (u.guard || u.guardFlash > 0 || u.guarding > 0) P = SWK.uke;
    else if (u.contactCover > 0.01 && !a && !sw) {
      // 棒立ちで順番を待たず、相手の振りかぶりに刀を胸元へ運んで備える。
      P = lerpPose(P, SWK.uke, u.contactCover * 0.85, swordPose);
      P[5] += (u.id % 2 ? 0.12 : -0.12) * u.contactCover;
    }
    if (u.cheer > 0) P = SWK.cheer;
    // 崩れた刀の兵も、残った標的・受け・勝鬨の姿から下げ刀へ渡す。
    // 斬り終わりと被弾は保ち、攻撃や防御の判定・逃げ足には触れない。
    if (this.world.def.routedFlightPose && (u.fleeing || routedPose(u.group))
      && !u.isPlayer && !u.mounted && !a && !sw && !u.hit && !(u.stagger > 0)) P = SWK.sage;
    if (K789B && u.kumi789 && !u.mounted) P = u.kumi789.role === 'kumiA' ? KUMI_SW_A : u.kumi789.t < 1.7 ? KUMI_SW_B : KUMI_SW_B2;
    const saya = AAA21 ? sayaPose(u, dt, engaged, a, sw) : 0;
    if (saya === 1 || saya === 2) P = SAYA_HILT;
    const s = u.swp || (u.swp = P.slice());
    // 打つ間は速く、残心からの戻りは中くらい、構えの移りはゆっくり
    // 速さを持ったばねで寄せる（袈裟から逆袈裟への切り返しで、刀が一コマで向きを変えない）
    const wk = a || (sw && sw.t < sw.dur) ? 50 : sw ? 26 : saya ? 30 : 16;
    for (let i = 0; i < 6; i++) spr2(s, i, P[i], wk, dt);
    h.position.set(s[0], s[1] + oy, s[2]);
    h.rotation.set(s[3], s[4], s[5]);
  },

  // 鉄砲：担ぐ・構える・火蓋を切る・頬付けで狙う・放つ（反動）・込め直し（筒を立て、火薬・弾・込め矢・口薬・火縄）
  poseGun(u, dt, engaged) {
    const h = u.hand, w = u.wpn, oy = u.mounted ? RIDE.y : 0;
    let ph = engaged ? 'ready' : 'carry', k = 0;
    if (ph === 'ready' && GUNIDLE1211 && !u.isPlayer && !u.atk && !u.poseTarget && !(u.idl && u.idl.low > 0.5)) {
      const t = u.target;
      const near = t && t.alive !== false && !t.isStruct && t.pos && hyp(t.pos.x - u.pos.x, t.pos.z - u.pos.z) <= (u.range || 100) + 10;
      if (!near) ph = 'carry';
    }
    const a = u.atk && u.atk.ranged ? u.atk : null;
    if (a) { const e = a.dur - a.t; if (e < 0.45) { ph = 'kiri'; k = e / 0.45; } else { ph = 'aim'; k = Math.min(1, (e - 0.45) / 0.5); } }
    else if (u.fireT > 0) { ph = 'fire'; k = 1 - u.fireT / 0.45; }
    // 本人（問屋で火縄銃を持った時）も込め直しの姿を見せる（歩く程度なら込めながら歩く）
    else if (u.reload) {
      ph = 'lower';
      if (u.isPlayer || u.moving < 0.5) {
        let f = u.reload.t / u.reload.dur;
        // K738：毎コマなので for…of と分割の使い捨て（next）を作らず番号で読む（同じ順・同じ答え）
        for (let i = 0; i < RELOAD.length; i++) { const len = RELOAD[i][1]; if (f < len) { ph = RELOAD[i][0]; k = f / len; break; } f -= len; }
      }
    }
    if (GUNPOSE_DBG && !u.isPlayer) { ph = 'aim'; k = 1; }
    // 待機中は火縄へ火を移し、火挟みに掛ける。装填や発射の時計は動かさない。
    const jc = u.jinchu, matchT = jc ? jc.t - (0.6 + (u.id % 5) * 0.35) : -1;
    if (jc && !jc.standing && !a && !u.reload && matchT >= 0 && matchT < 2.4) { ph = 'match'; k = matchT / 2.4; }
    // 雨の中で待つ時は、敵を見ていても火縄を胸元へ寄せて袖で庇う。
    const rain = Math.max(this.rain || 0, this.world?.rainLevel || 0);
    if (rain > 0.1 && !u.mounted && !u.fleeing && !a && !u.reload && !(u.fireT > 0) && ph !== 'match') ph = 'cover';
    // 号令への「応」・勝鬨：鉄砲を高く掲げる
    if (u.cheer > 0 && !a && (!this.world.def.rainGunDiscipline || !u.reload && !(u.fireT > 0))) {
      // 雨の列は応えても火縄を露出させない。装填と発射直後の姿を優先する。
      ph = this.world.def.rainGunDiscipline && rain > 0.1 && !u.mounted ? 'cover' : 'cheer'; k = 0;
    }
    // 崩れた鉄砲の列は、足を止めても銃を抱えて退く。発射中の反動だけは終えてから渡す。
    // 姿だけを替え、装填の進み・射撃の間・威力は保つ。
    const escaping = this.world.def.routedFlightPose && !u.isPlayer && !u.mounted && (u.fleeing || routedPose(u.group));
    if (escaping && !a && !(u.fireT > 0)) { ph = 'carry'; k = 0; }
    u.gunPh = ph; u.gunK = k;
    const P = (GUN_KOME && !u.isPlayer && !globalThis.__m1227off && GUN_KOME[ph]) || GUN_POSE[ph] || GUN_POSE.ready;   // 1/02 十回目：弾込めの間の筒の置き所は動きの表（motion1227.js GUN_KOME・旗の陰）
    let [x, y, z, rx] = P;
    if (ph === 'cover') { x = 0.13; y = 1.04; z = 0.13; rx = -0.22; }
    // 12/08 kaito「鉄砲隊の構え方を直して」：構えの前（ready）は筒を腰の高さで水平に前へ突き出して歩き、今の世の小銃の腰だめに見えた。
    //   歩く間は担ぎ（筒先を上）、止まって待つ間は胸の前で筒先を斜め上へ立てて持ち（控え筒）、狙う時に頬へ上げる。?gunr1208=0 で前
    if (ph === 'ready' && GUNR1208) { if ((u.moving || 0) > 0.5) { [x, y, z, rx] = GUN_POSE.carry; } else { x = 0.16; y = 1.26; z = 0.22; rx = -0.62; } }
    // 12/31 ?kamae（kaito 写真 tano_kamae_1231_1「膝をついた鉄砲足軽が銃を腰の横に棒のように持つ」）：口薬を注ぐ・火縄を挟む段は、筒を腰の高さで水平に前へ出していた（仰ぎ 7 度・右肩から台尻 46〜56cm）。
    //   胸の前へ引き寄せ、筒先を斜め上（約 30 度）へ立てて火皿を手元に見る形にする。時計・当たりは変えない
    if (KAMAE && (ph === 'prime' || ph === 'match') && !u.isPlayer) { x = 0.15; y = 1.12; z = 0.2; rx = -0.52; }
    if (ph === 'cheer') { x = 0.3; y = 1.62 + Math.abs(Math.sin(this.time * 6)) * 0.08; z = 0.12; rx = -1.35; }
    // 待つ間の持ち替え・手入れ（idleFx）
    if (ph === 'carry' && !escaping && u.idl && u.idl.rx) rx += u.idl.rx * 0.6;
    if (ph === 'fire') { const e = Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k); z -= 0.08 * e; rx -= 0.16 * e; }
    // 込め矢で突き固める間は、筒を少し揺らす
    if (ph === 'ram') y += Math.max(0, Math.sin(k * Math.PI * 7)) * 0.02;
    // 構えを保つ腕の息づかい。頬付けが済むと小さくし、射撃・装填の時計には触れない。
    if (this.world.def.livingGunHold && !reduceMotion() && u.camD < 36 && !u.isPlayer && !u.mounted
      && !escaping && !u.hit && !(u.stagger > 0) && (ph === 'ready' || ph === 'aim' || ph === 'cover')) {
      const breath = Math.sin(this.time * (1.45 + (u.id % 5) * 0.08) + u.id * 2.39996);
      // 狙いは火蓋を切った後、零から一へ進む。発射直前ほど息を静める。
      // 頬付けへ入る時の息は保ち、止める間へ滑らかにつなぐ。
      const aim = ph === 'aim' ? clamp01(k) : 0;
      const settle = 1 - 0.85 * aim * aim * (3 - 2 * aim);
      y += breath * 0.009 * settle;
      rx += breath * 0.008 * settle;
      // 雨よけの列は、袖へ火縄を寄せ直す間を一人ずつずらす。
      // 手元の姿だけを変え、火蓋・発射・装填の時計はそのまま使う。
      if (ph === 'cover') {
        const period = 6.5 + (u.id % 7) * 0.55;
        const phase = ((this.time + u.id * 2.39996) % period) / 1.4;
        const tuck = phase < 1 ? Math.sin(phase * Math.PI) ** 2 : 0;
        x -= 0.025 * tuck;
        y += 0.035 * tuck + ((u.id % 5) - 2) * 0.006;
        z -= 0.025 * tuck;
        rx -= 0.055 * tuck;
      }
    }
    const s = u.gpr || (u.gpr = [x, y, z, rx]);
    // 12/28 F92 ?f92nerai=1：一斉射の狙いは 0.12〜0.28 秒しか無く、担ぎ・控え筒から頬付けへ上げる速さ（毎秒 7）では筒が上がり切る前に放つ（設楽原 100〜200 秒：狙う・放つ鉄砲 14 人の全員が相手から 15 度超・平均 39.6 度）。狙う間は速く上げる
    const kk = Math.min(1, dt * (ph === 'fire' ? 40 : F92NERAI && a && !u.isPlayer ? 22 : 7));
    s[0] += (x - s[0]) * kk; s[1] += (y - s[1]) * kk; s[2] += (z - s[2]) * kk; s[3] += (rx - s[3]) * kk;
    h.position.set(s[0], s[1] + oy, s[2]);
    h.rotation.set(s[3], 0, 0);
    // 12/28 クラウド F92（K1226e・?f92nerai=1・既定は切）：筒の向きは体の向きと決まった仰ぎだけで、放つ決めは体の向きが相手から 0.5 rad（29 度）内なら通る（army_think.js）＝筒が相手から最大 29 度それ、
    //   坂の上下の相手へも水平のまま＝「あさっての方へ撃つ」。狙う・火蓋・放つ間は、筒（手の組）を相手の胸へ向け直す（左右 0.6・上下 0.45 rad まで・滑らかに）。当たり・時計・体の向きは変えない
    if (F92NERAI && !u.isPlayer && h.parent) {
      const tg = a ? a.target : ph === 'fire' ? (u._f92tg || u.target) : GUNPOSE_DBG ? u.target : null;   // 狙う間に姿を作らなかった兵（画面の外から入った）は、放つ時の相手（u.target）へ
      let wy = 0, wx = 0;
      if (a) u._f92tg = a.target;
      if ((ph === 'aim' || ph === 'kiri' || ph === 'fire') && tg && tg.pos && u.camD < 80) {
        // 得物の束の行列が止まったまま（握りの寄せが matrixAutoUpdate を偽にし、次に腕を合わせるコマまで戻らない）だと、遠い兵（骨の動きを間引く 28m より先）は担ぎの向き（60 度 上）のまま放つ（設楽原 一斉射：後 31 人中 15 度超 6 のうち 5 がこれ）。狙う間は止めを外して今の姿の向きを通す（寄せは次の骨のコマで掛け直る）
        if (!h.matrixAutoUpdate) { h.matrixAutoUpdate = true; if (u.human) u.human.mtMat = false; }
        h.parent.updateWorldMatrix(true, false);   // 親の行列を今の位置と向きで作り直してから向ける（前のコマ・描いていない間の古い行列で量ると、向きを変えた兵・遠い兵で筒がそれた）
        _f92v.set(tg.pos.x, tg.pos.y + (tg.mounted ? 1.7 : 1.1), tg.pos.z); h.parent.worldToLocal(_f92v);
        const lx = _f92v.x - s[0], ly = _f92v.y - (s[1] + oy), lz = _f92v.z - s[2], d = Math.hypot(lx, lz);
        if (d > 1.5) { wy = Math.max(-0.6, Math.min(0.6, Math.atan2(lx, lz))); wx = Math.max(-0.45, Math.min(0.45, -Math.atan2(ly, d) - s[3])); }
      } else if (ph !== 'fire') u._f92tg = null;
      const g = u._f92a || (u._f92a = [0, 0]), q = Math.min(1, dt * 14);
      g[0] += (wy - g[0]) * q; g[1] += (wx - g[1]) * q;
      if (Math.abs(g[0]) > 0.002 || Math.abs(g[1]) > 0.002) h.rotation.set(s[3] + g[1], g[0], 0);
    }
    // 12/28 クラウド F92（K1226e・?f92grip=1・既定は切）：筒の姿は毎コマここで作るが、骨と握りの寄せ（humans_animate.js f92Grip）は兵によって間引かれるコマがある。
    //   放つ瞬間は筒が大きく動くので、骨が動かないコマは手が置いて行かれる（設楽原 一斉射：旗なしで放った瞬間に右手が筒から 5cm 超 22 人中 14 人・平均 22cm）。
    //   狙う・火蓋・放つ間は、筒の姿を作った所で、筒（手の組）を今の右の掌（前に骨を動かしたコマの位置）へ筒の線と直角に寄せる。骨が動くコマは後で f92Grip が掛け直す。向き・当たり・時計は変えない
    if (F92GRIP_G && !u.isPlayer && !u.mounted && h.parent && (ph === 'aim' || ph === 'kiri' || ph === 'fire') && u.camD < 80) {
      if (this.time !== _f92lt) { _f92lt = this.time; globalThis.__f92F = (globalThis.__f92F || 0) + 1; }
      // 骨が毎コマ動いている兵（前のコマに骨を動かした）は寄せない：手は筒へ IK で合わせるので、筒を手へ寄せると互いに追い合って構えへ上がらなくなる。骨が二コマ以上止まっている兵だけ
      const HB = u.human && u.human.bones, RH = HB && HB.RightHand && globalThis.__f92F - (u.human.f92F ?? -9) >= 2 ? HB.RightHand : null;
      if (RH && h.matrixAutoUpdate) {
        h.updateWorldMatrix(true, false);
        const e = h.matrixWorld.elements, pe = RH.matrixWorld.elements, M1 = HB.RightHandMiddle1 && HB.RightHandMiddle1.matrixWorld.elements;
        let px = pe[12], py = pe[13], pz = pe[14]; if (M1) { px += (M1[12] - px) * 0.8; py += (M1[13] - py) * 0.8; pz += (M1[14] - pz) * 0.8; }
        const al = Math.hypot(e[8], e[9], e[10]) || 1, ax = e[8] / al, ay = e[9] / al, az = e[10] / al;
        let dx = px - e[12], dy = py - e[13], dz = pz - e[14]; const t = Math.max(-0.4, Math.min(1.2, dx * ax + dy * ay + dz * az)) ; dx -= ax * t; dy -= ay * t; dz -= az * t;
        const gap = Math.hypot(dx, dy, dz);
        if (gap > 0.05 && gap < 1.2) {
          _f92v.set(e[12] + dx, e[13] + dy, e[14] + dz); h.parent.worldToLocal(_f92v); _f92w.set(e[12], e[13], e[14]); h.parent.worldToLocal(_f92w);
          h.position.x += _f92v.x - _f92w.x; h.position.y += _f92v.y - _f92w.y; h.position.z += _f92v.z - _f92w.z;
        }
      }
    }
    // 左手：腰から火薬入れ・弾を取り、筒口へ運び、注いだら腰へ戻す。
    const bx = Math.sin(s[3]), bc = Math.cos(s[3]);
    const lh = u.gunLeft || (u.gunLeft = [0, 0, 0]);
    if (ph === 'powder' || ph === 'ball') {
      const reach = clamp01(k / 0.3) * (1 - clamp01((k - 0.8) / 0.2));
      const q = reach * reach * (3 - 2 * reach);
      lh[0] = -0.2 + (s[0] + 0.2) * q;
      lh[1] = 0.82 + oy + (s[1] - bx * GUN_MUZ + 0.04 - 0.82) * q;
      lh[2] = 0.1 + (s[2] + bc * GUN_MUZ - 0.1) * q; u.lh = lh;
    } else if (KAMAE && ph === 'ready' && !u.isPlayer && !u.mounted && (u.moving || 0) <= 0.5 && !(u.cheer > 0)) {
      // 12/31 ?kamae：止まって待つ控え筒は右手だけで持ち、左の掌が筒から 50〜62cm 離れていた。左手を台木の先（火皿の前）へ添える
      lh[0] = s[0] - 0.01; lh[1] = s[1] + oy - bx * 0.3 - 0.02; lh[2] = s[2] + bc * 0.3; u.lh = lh;
    } else if (ph === 'prime' || ph === 'kiri' || ph === 'match' || ph === 'cover' || ph === 'lower') {
      // 口薬を注ぐ、火蓋を閉じる、火縄を挟む動きをそれぞれ分ける。
      const lift = ph === 'prime' ? Math.sin(k * Math.PI) * 0.08 : ph === 'match' ? Math.sin(k * Math.PI * 2) * 0.025 : 0;
      lh[0] = s[0] + 0.035; lh[1] = s[1] + oy - bx * 0.06 + (ph === 'cover' ? 0.12 : 0.05) + lift;
      lh[2] = s[2] + bc * 0.06; u.lh = lh;
    }
    // 込め矢：台の下から抜き、筒先から入れて三度ほど突き、戻す
    const R = w && w.userData.ram;
    if (R) {
      if (ph === 'ram') {
        if (k < 0.15) { const q = k / 0.15; R.position.set(0, GUN_RAM[0] + (GUN_BORE - GUN_RAM[0]) * q, GUN_RAM[1] + (1.05 - GUN_RAM[1]) * q); }
        else if (k < 0.85) {
          const q = (k - 0.15) / 0.7, edge = Math.min(1, q / 0.12, (1 - q) / 0.12);
          const stroke = Math.sin(q * Math.PI * 3), depth = edge * (0.52 + 0.3 * stroke * stroke);
          R.position.set(0, GUN_BORE, 1.05 - depth);
        }
        else { const q = (k - 0.85) / 0.15; R.position.set(0, GUN_BORE - (GUN_BORE - GUN_RAM[0]) * q, 1.05 - (1.05 - GUN_RAM[1]) * q); }
      } else R.position.set(0, GUN_RAM[0], GUN_RAM[1]);
      // 骨の入った人が自分の槊杖を出している間は、二本にならないよう隠す
      R.visible = !(u.human && u.human.rod && u.human.rod.visible);
      if (ph === 'ram') {
        // 手は筒口に留めず、抜き差しする棒の頭を握って動かす。
        const rz = R.position.z + 0.9, ry = R.position.y;
        lh[0] = s[0]; lh[1] = s[1] + oy + bc * ry - bx * rz;
        lh[2] = s[2] + bx * ry + bc * rz; u.lh = lh;
      }
    }
    const powder = w && w.userData.loadPowder, ball = w && w.userData.loadBall;
    if (powder && ball) {
      powder.visible = !u.isPlayer && u.camD < 35 && (ph === 'powder' || (ph === 'prime' && k < 0.65));
      ball.visible = !u.isPlayer && u.camD < 35 && ph === 'ball' && k < 0.55;
      if (powder.visible || ball.visible) {
        const tool = ball.visible ? ball : powder, dy = lh[1] - s[1] - oy, dz = lh[2] - s[2];
        tool.position.set(lh[0] - s[0], bc * dy + bx * dz, -bx * dy + bc * dz);
        tool.rotation.x = -s[3];
        if (powder.visible) {
          const tilt = ph === 'prime' ? clamp01(k / 0.35) : clamp01((k - 0.3) / 0.2) * (1 - clamp01((k - 0.7) / 0.1));
          tool.rotation.z = Math.PI * tilt;
          tool.position.y += bc * 0.025; tool.position.z -= bx * 0.025;
        }
      }
    }
    // 火縄の火（雨では消えがち）
    const E = w && w.userData.ember;
    //   夕暮れと朝は火縄の赤い点が遠くからも見え、鉄砲の隊の居場所が伝わる（遠いほど点を大きくして、画面の上で一つの点に保つ）
    if (E) {
      const tk = this.world && this.world.timeKey, dim = tk === 'dusk' || tk === 'morning';
      E.visible = (!jc || jc.standing || matchT >= 1.2) && (this.rain || 0) < 0.5 && u.camD < (dim ? 150 : 60);
      if (E.visible) E.scale.setScalar((SET.reduceMotion ? 1 : 1 + Math.sin(this.time * 2.4 + u.id) * 0.12) * Math.min(dim ? 7 : 3, Math.max(1, u.camD / (dim ? 18 : 24))));
    }
  },

  // 弓：番える → 打ち起こし（弓を頭の上へ）→ 引き分け（押し開いて下ろす）→ 会（狙う）→ 離れ（弦音）→ 残心
  poseBow(u, dt) {
    const h = u.hand, w = u.wpn, oy = u.mounted ? RIDE.y : 0;
    const a = u.atk && u.atk.bow ? u.atk : null;
    let ph = 'rest', k = 0;
    if (a) {
      const e = a.dur - a.t;
      if (e < 0.8) { ph = 'nock'; k = e / 0.8; } else if (e < 1.3) { ph = 'raise'; k = (e - 0.8) / 0.5; } else if (e < 2.0) { ph = 'draw'; k = (e - 1.3) / 0.7; } else { ph = 'kai'; k = 1; }
    } else if (u.relT > 0) { ph = 'zanshin'; k = 1 - u.relT / 0.55; }
    const Q = BOW_POSE;
    let P, draw = 0;
    if (ph === 'nock') P = lerpPose(Q.rest, Q.nock, Math.min(1, k * 1.5), bowPose);
    else if (ph === 'raise') { P = lerpPose(Q.nock, Q.raise, k * (2 - k), bowPose); draw = 0.08 * k; }
    else if (ph === 'draw') { const e = k * k * (3 - 2 * k); P = lerpPose(Q.raise, Q.kai, e, bowPose); draw = 0.08 + 0.92 * e; }
    else if (ph === 'kai') { P = lerpPose(Q.kai, Q.kai, 0, bowPose); draw = 1; P[1] += Math.sin(this.time * 9 + u.id) * 0.002; }
    else if (ph === 'zanshin') P = lerpPose(Q.kai, Q.rest, Math.max(0, k - 0.5) * 2, bowPose);
    else if (u.cheer > 0) { ph = 'cheer'; P = bowPose; P[0] = -0.12; P[1] = 1.86 + Math.abs(Math.sin(this.time * 6)) * 0.08; P[2] = 0.2; P[3] = 0.15; P[4] = 0; }   // 号令への「応」・勝鬨：弓を高く掲げる
    else P = Q.rest;
    // 遠い的へは弓を上へ傾けて射上げる
    const elev = ph === 'draw' || ph === 'kai' ? (u.bowElev || 0) * (ph === 'kai' ? 1 : k) : 0;
    const s = u.bpr || (u.bpr = P.slice());
    const kk = Math.min(1, dt * 14);
    for (let i = 0; i < 5; i++) s[i] += (P[i] - s[i]) * kk;
    h.position.set(s[0], s[1] + oy, s[2]);
    h.rotation.set(s[3] - elev, s[4], 0);
    // K789 23 騎射：馬は的を左に置いて流す（army_think.js kisha）。上体は録った kisha が腰から左へひねり、弓の手もその分だけ鞍の上で左へ回す（体ごとは回さない＝脚は鞍のまま）
    const ks = K789B && u.mounted && u.kisha789 ? (ph === 'nock' ? 0.3 * k : ph === 'raise' ? 0.3 + 0.5 * k : ph === 'draw' || ph === 'kai' ? 0.8 + 0.2 * (ph === 'kai' ? 1 : k) : ph === 'zanshin' ? 1 - k : 0) : 0;
    if (ks > 0) { const an = -KISHA_HAND * ks, c = Math.cos(an), sn = Math.sin(an), x = h.position.x, z = h.position.z; h.position.x = x * c + z * sn; h.position.z = -x * sn + z * c; h.rotation.y += an; }
    // 左の肩を的へ向けるように、上体を右へひねる
    if (ks > 0) u.body.rotation.y = 0;
    else if (ph === 'raise' || ph === 'draw' || ph === 'kai') u.body.rotation.y = 0.45 * (ph === 'raise' ? k : 1);
    // 弦を引く所（弓の手の座標）と、右手の置き所（体の外の座標）
    const B = w && w.userData.bow;
    u.bowPh = ph; u.bowDraw = draw;
    if (!B) return;
    B.near = u.camD < YUMI.near;
    const nock = _nk.set(0.02, 0.015, -0.16 - 0.72 * draw);
    const strung = ph === 'nock' ? k > 0.55 : ph === 'raise' || ph === 'draw' || ph === 'kai';
    setBowDraw(w, draw, ph === 'rest' || ph === 'zanshin' || (ph === 'nock' && k < 0.55) ? null : nock);
    B.ar.visible = strung;
    if (strung) { B.ar.position.set(nock.x, nock.y, nock.z + 0.9); B.ar.rotation.set(0, 0, 0); }
    // 右手：番える時は弦に、引く時は引いた弦と一緒に、離れでは後ろへ開く、ふだんは腰の横
    h.updateMatrix();
    const R = u.bowR || (u.bowR = new THREE.Vector3());
    if (ph === 'zanshin') R.set(0.42, 1.45 + oy, -0.18);
    else if (AAA23 && ph === 'nock' && k < 0.55 && !u.isPlayer && !u.mounted && u.camD < 40) this.bowTakeArrow(u, B, R, k, oy, nock);
    else if (ph === 'rest' || (ph === 'nock' && k < 0.35)) R.set(0.28, 0.95 + oy, 0.12);
    else R.copy(nock).applyMatrix4(h.matrix);
  },

  // motion_aaa 23 弓兵「矢を取る・次の矢を取る」（12/04 クラウドさ）：番える前の右手が腰の前に止まったまま、矢が弦に急に現れていた。
  //   右手を右の腰の後ろの箙（units_model.js の箙：矢羽が右の肩の後ろに立つ）へ回し、矢を一本つまんで上へ抜き、
  //   鏃を前へ倒しながら弓の前へ運んで弦に番える。抜いた矢は手と一緒に動く。近くの徒の弓兵だけ・?aaa23=0 で前
  bowTakeArrow(u, B, R, k, oy, nock) {
    const h = u.hand;
    // 体の座標：箙の矢の羽の下（つまむ所）→ 上へ抜いた所 → 弦の番え所
    const g0 = _tk0.set(0.28, 1.36 + oy, -0.31), g1 = _tk1.set(0.3, 1.66 + oy, -0.2);
    const n = _tk2.copy(nock).applyMatrix4(h.matrix);
    // 矢の向き（鏃の方）：箙では下向きに少し前、抜いて運ぶ間に前へ倒れ、番える時は弓の向きに揃う
    const dDown = _tkd0.set(0, -0.93, 0.37), dBow = _tkd1.set(0, 0, 1).applyQuaternion(h.quaternion);
    let carry = false, off = 0.76;
    if (k < 0.18) { const e = k / 0.18; R.set(0.28, 0.95 + oy, 0.12).lerp(g0, e * e * (3 - 2 * e)); }   // 手を箙へ回す（まだ矢は持たない）
    else if (k < 0.3) { const e = (k - 0.18) / 0.12; R.copy(g0).lerp(g1, e * (2 - e)); carry = true; _tkd.copy(dDown); }   // つまんで上へ抜く
    else { const e = (k - 0.3) / 0.25, s = e * e * (3 - 2 * e); R.copy(g1).lerp(n, s); R.y += Math.sin(Math.PI * s) * 0.06; carry = true; off = 0.76 + 0.14 * s; _tkd.copy(dDown).lerp(dBow, s).normalize(); }   // 前へ運んで番える
    if (!carry) return;
    // 手に持った矢：矢筈の 0.14m 先をつまみ、番える時は矢筈へ持ち替える（弦に掛かった矢と継ぎ目無く）。矢の形は鏃が原点・矢筈が -z へ 0.9m
    const tip = _tk3.copy(_tkd).multiplyScalar(off).add(R);
    _tkM.copy(h.matrix).invert();
    B.ar.position.copy(tip).applyMatrix4(_tkM);
    _tkq.copy(h.quaternion).invert();
    _tkd.applyQuaternion(_tkq);
    B.ar.quaternion.setFromUnitVectors(_tkz, _tkd);
    B.ar.visible = true;
  },

  // 救助は既存の二人だけで進める。障害物に触れたら止まり、時間が来たら静かな亡骸へ戻す。
  aidWalkable(u, x, z, wetOk) {   // wetOk（倒れ先の空き探しだけが渡す・army_combat.js・01/02）：1＝浅瀬に立って討たれた兵は水の中も通す／2＝坂は勾配で高さの差を許す
    const W = this.world, lim = W.def.moveLim || 176;
    if (Math.abs(x) > lim || Math.abs(z) > lim || !W.walkable(x, z) || (!(wetOk & 1) && W.inWaterAt && W.inWaterAt(x, z))) return false;
    if (Math.abs(W.heightAt(x, z) - u.pos.y) > ((wetOk & 2) ? Math.max(0.35, 0.55 * Math.hypot(x - u.pos.x, z - u.pos.z)) : 0.35)) return false;   // 2：坂の倒れ先は歩幅に合わせて高さの差を許す（勾配 0.55 まで・1.3m 先で 0.72m）
    // 既存の柵の升を使う。囲み全周を毎コマ走査せず、足の六十糎以内だけ同じ判定をする。
    const grid = this.segGrid();
    const x1 = Math.floor((x + 0.6) / 16), z1 = Math.floor((z + 0.6) / 16);
    for (let cx = Math.floor((x - 0.6) / 16); cx <= x1; cx++) {
      for (let cz = Math.floor((z - 0.6) / 16); cz <= z1; cz++) {
        const cell = grid.get(cx * 4096 + cz);
        if (!cell) continue;
        for (const s of cell) {
          if (s.alive === false || s.passable) continue;
          const [ax, az, bx, bz] = s.seg, dx = bx - ax, dz = bz - az;
          const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
          if ((x - ax - dx * k) ** 2 + (z - az - dz * k) ** 2 < 0.36) return false;
        }
      }
    }
    // 11/17 K168 クラウド kaito2：手負いを担いで運ぶ・這う歩みは押し戻しを通らない。建物・置き物（army.solids）の内へは運ばない（箕作で担ぎ手と手負いが小屋の中を抜けていた）
    if (this.solids?.length && this.solidBlocked && this.solidBlocked(u, x, z)) return false;
    return true;
  },

  endAid(u) {
    const D = u.death, h = D.helper;
    if (h && h.dragging === u) {
      h.dragging = null; h.vel.x = h.vel.z = 0; h.moving = 0; h.aiT = 0;
      if (h.wpn) h.wpn.visible = true;
      if (D.mercyT != null) h.swing = null;
    }
    D.mercyT = null;
    if (D.helper) { D.dx = Math.sin(u.heading); D.dz = Math.cos(u.heading); }
    D.helper = null; D.aid = false; D.crawl = 0; D.carry = 0;
  },

  seekAid(u) {
    const D = u.death;
    if (!u.group || u.group.routed) return;
    let pairs = 0;
    for (const d of this.dead) if (d.death?.aid && d.death.helper) pairs++;
    if (pairs >= 2) return;
    let helper = null, best = 8;
    for (const o of u.group.units) {
      if (o === u || !o.alive || o.gone || o.isPlayer || (o.name && !o.isSub) || o.stdHeld || o.stdPickup || o.mounted || o.farSim || o.fleeing || o.atk || o.swing || o.reload || o.dragging || o.cover || o.escort || o.climb || o.perch || o.downed || o.woundOut || o.rearWound || o.noTarget || o.type === 'dummy' || o.type === 'porter' || o.hp < o.maxHp * 0.5 || o.stagger > 0 || o.confused > 0 || o.lastHitT < 1 || (o.target?.alive && this.distTo(o, o.target) < 5)) continue;
      const d = hyp(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (d < best && Math.abs(o.pos.y - u.pos.y) < 0.35 && !this.wallBetween(o.pos, -1, u.pos)) { best = d; helper = o; }
    }
    if (helper) { D.helper = helper; D.liftT = 0; D.carry = 0; helper.dragging = u; helper.target = null; helper.vel.x = helper.vel.z = 0; if (F58_DRAG && CARRY_HIDE && helper.wpn) helper.wpn.visible = false; }
  },

  finishAid(u, saved) {
    const D = u.death;
    this.endAid(u); D.carry = 0; u.dying = false;
    if (saved) {
      // 搬送された者は生存したままこの戦を離れ、討死や首取りには数えない。
      u.evacuatedWound = true; u.gone = true;
      this.corpseAt(u, -1); this.scene.remove(u.mesh);
      const i = this.dead.indexOf(u); if (i >= 0) this.dead.splice(i, 1);
      this.retireKit?.(u);   // K1265
    } else {
      u.alive = false; u.hp = 0; u.woundOut = null;
      // 担がれた姿から地へ下ろして、もう一度崩れる途中を描く。
      D.t = Math.min(D.t, 0.55); D.kind = 'crumple'; D.fwd = true;
      if (u.human) u.human.still = false;
      if (this.hooks.onKill) this.hooks.onKill(u, D.source);
    }
  },

  moveAid(u, dt) {
    const D = u.death;
    D.aidT += dt;
    // 11/18 K365 cloud-40：倒れて這う・運ばれる手負いが黙ったままだった。近く（30m 内）の手負いだけ、間を空けて低く呻く
    //   （一人 7〜14 秒に一度・戦の中で同時に呻くのは 2 秒に一人まで。弱るほど間が空く）
    const gv = this._groundView;
    // 設定「戦の声 なし」・声の音量 0・全体の音量 0 なら、呻きの求め自体を出さない（音の側でも 0 だが、数えて確かめられるように手前で止める）
    if (gv && SET.battleVoice !== 'off' && SET.volVoice > 0 && SET.volume > 0 && (u.pos.x - gv.x) ** 2 + (u.pos.z - gv.z) ** 2 < 900 && (D.moanT = (D.moanT ?? 1.5 + Math.random() * 3) - dt) <= 0) {
      D.moanT = 7 + Math.random() * 7 + D.aidT * 0.15;
      if (this.time - (this._aidMoanAt ?? -9) > 2) { this._aidMoanAt = this.time; this.play('umeki', u.pos, 0.45); }
    }
    let h = D.helper;
    if (h && (!h.alive || h.gone || h.dragging !== u || h.fleeing || h.group?.routed || h.stagger > 0 || h.lastHitT < 0.6)) {
      this.endAid(u); D.aid = true; D.carry = 0; D.liftT = 0; h = null;
    }
    // 12/26：もう助かる所（十m）まで担いだ者は、画面の外へ出るのを待つ間に息の刻限で死なせない
    const saved = AID_SEEN && h && D.carry >= 1 && hyp(u.pos.x - D.startX, u.pos.z - D.startZ) >= 10;
    if (D.aidT >= D.aidDur && !saved || u.gone) { this.finishAid(u, false); return; }
    if (!h && D.aidT >= D.seekAt) { D.seekAt = D.aidT + 2; this.seekAid(u); h = D.helper; }
    D.crawl = h || SUBERI && !(D.kind === 'forward' || D.kind === 'crumple' && D.fwd) ? 0 : Math.min(1, D.aidT / 2) * Math.max(0, 1 - D.aidT / 12);
    if (h) {
      const dx = u.pos.x - h.pos.x, dz = u.pos.z - h.pos.z, distance = hyp(dx, dz);
      // 12/25 08:50 UTC クラウド 越前の一時間の持ち主（act bot --mobile 0822 の★★ 66秒「兵が一息で飛んだ」13回＝滝川の手の (-9,-574)→(-6,-342)→(-6,-328)…・跡＝animDeath→moveAid）：
      //   場面替え（暗転の roadCut など）で助け手だけが三百m 先へ置き直され、担がれた者が次のコマに助け手の所へ一息で飛び、続けて十三m ずつ滑っていた。
      //   助け手が八m より離れたら：担いでいれば骸も一度だけ助け手の所へ置き（warpedOnce）、担ぐ前なら助けを止める（三百m 歩いて戻らない）。?k1225aidw=0 で前
      if (distance > 8 && !AIDW_OFF) {
        if (!D.carry) { this.endAid(u); D.aid = true; return; }
        this.corpseAt(u, -1); u.pos.copy(h.pos); u.warpedOnce = true; D.lx = u.pos.x; D.lz = u.pos.z; this.corpseAt(u, 1);
      }
      if (distance > 0.75 && !D.carry) {
        const step = Math.min(distance - 0.65, 1.1 * dt), x = h.pos.x + dx / distance * step, z = h.pos.z + dz / distance * step;
        if (!this.aidWalkable(h, x, z) || this.wallBetween(h.pos, -1, u.pos)) { this.endAid(u); D.aid = true; return; }
        h.heading = Math.atan2(dx, dz); h.pos.set(x, this.world.heightAt(x, z), z); h.moving = 1.1;
        h.mesh.position.copy(h.pos); return;
      }
      // 救い出せぬまま息が尽きる間際、刀を持つ仲間だけが介錯する。
      // 敵が迫る時は助け手も退き、離れた所から一方的に殺す処理にはしない。
      if (D.mercyT != null) {
        D.mercyT += dt; h.moving = 0; h.heading = Math.atan2(dx, dz);
        // 11/18 クラウド kaito2（岐阜城の act bot で落ちた）：介錯の間に助け手の振りが他の処理で消えていたら、振りを掛け直す
        if (!h.swing) h.swing = { kind: 'kesa', t: 0, dur: 1.1, res: 'hit', hit: true, dir: 1, at: 0.85 };
        h.swing.t = D.mercyT;
        if (D.mercyT >= 0.9) { D.mercy = true; this.finishAid(u, false); }
        return;
      }
      if (!D.carry && D.aidT >= 25 && D.aidDur - D.aidT < 5 && (h.wpnKind || h.lookWeapon) === 'sword' && !this.nearestEnemy(h, 5) && !this.aidWalkable(h, h.pos.x + D.dx * 0.7, h.pos.z + D.dz * 0.7)) {
        D.mercyT = 0; D.crawl = 0; h.moving = 0;
        h.swing = { kind: 'kesa', t: 0, dur: 1.1, res: 'hit', hit: true, dir: 1, at: 0.85 };
        if (h.wpn) h.wpn.visible = true;
        return;
      }
      if (SUBERI && !D.liftT) { D.lx = u.pos.x; D.lz = u.pos.z; }   // 担ぎ上げの始めの骸の所
      D.liftT += dt; D.carry = Math.min(1, D.liftT / 1.5);
      h.heading = Math.atan2(D.dx, D.dz);
      h.moving = D.carry >= 1 ? 0.7 : 0;
      const step = h.moving * dt, x = h.pos.x + D.dx * step, z = h.pos.z + D.dz * step;
      if (!this.aidWalkable(h, x, z)) {
        if (saved) { h.moving = 0; h.vel.x = h.vel.z = 0; if (aidUnseen(h) && !this.nearestEnemy(h, 9)) this.finishAid(u, true); return; }   // 行き止まりなら担いだまま待つ（目の前で消さない）
        this.endAid(u); D.aid = true; D.carry = 0; D.seekAt = D.aidT + 4; return; }
      h.vel.x = D.dx * h.moving; h.vel.z = D.dz * h.moving;
      h.pos.set(x, this.world.heightAt(x, z), z); h.mesh.position.copy(h.pos);
      this.corpseAt(u, -1);
      if (SUBERI && D.carry < 1 && D.lx != null) { const c = D.carry, px = D.lx + (h.pos.x - D.lx) * c, pz = D.lz + (h.pos.z - D.lz) * c; u.pos.set(px, this.world.heightAt(px, pz), pz); }
      else u.pos.copy(h.pos);
      this.corpseAt(u, 1);
      if (D.carry >= 1 && hyp(x - D.startX, z - D.startZ) >= 10 && (!AID_SEEN || aidUnseen(h)) && !this.nearestEnemy(h, 9)) { this.finishAid(u, true); return; }
    } else if (D.crawl > 0) {
      const step = 0.12 * Math.max(0, Math.sin(D.aidT * 3 + u.id)) * D.crawl * dt;
      const x = u.pos.x + D.dx * step, z = u.pos.z + D.dz * step;
      if (this.aidWalkable(u, x, z)) { this.corpseAt(u, -1); u.pos.set(x, this.world.heightAt(x, z), z); this.corpseAt(u, 1); }
    }
  },

  // 死：膝から力が抜けて崩れる・後ろへ倒れる・前へ倒れる・横へ倒れる・馬から落ちる
  animDeath(u, dt, near) {
    if (this.k89on && u._k89hold > 0) { if (this.time < u._k89hold) return; u._k89hold = 0; dt = Math.min(dt, 1 / 30); }   // K1889：甲板から撃った一発で倒れる兵は、画が寄り切るまで倒れ始めを待つ（長くて 0.55 秒）
    const m = u.mesh, D = u.death;
    // 12/31：落馬して伏せていた人が討たれる時、立ち直してから倒れない（mocap_data.js pickLying）。?k1889s=0 で前
    if (u.downed && D.mc === undefined && !D.t && !u.mounted && !D.aid && !D.carry && !D.crawl && !u.noMocapDeath) {
      _dUp.set(0, 1, 0).applyQuaternion(m.quaternion); const cur = Math.acos(Math.max(-1, Math.min(1, _dUp.y)));
      if (cur > 0.5) {
        const c = Math.cos(u.heading), s = Math.sin(u.heading), VR = u.vatOn && u.vatR && u.vatR.mc || null, L = pickLying(_dUp.x * c - _dUp.z * s, _dUp.x * s + _dUp.z * c, cur, u.id, VR);
        if (L) { D.mc = L.n; D.t = L.t; D.pace = 1; D.tw = D.sx = D.sz = 0; D.roll = null; D.kind = L.k ? { dieF: 'forward', dieB: 'back', dieS: 'side', dieK: 'crumple' }[L.k] : /^die[BT]/.test(L.n) ? 'back' : /^die[LR]/.test(L.n) ? 'side' : /^dieK/.test(L.n) ? 'crumple' : 'forward'; D.fwd = D.kind === 'forward'; }
      }
      u.downed = null;
    }
    // 最後のコマは DEATH_END ちょうどの姿勢にして、その後は動かさない（humans.js も同じ時に骨を固める）
    if (D.throe > 0 && D.t >= DEATH_END) D.th = Math.min(D.throe, D.th + dt);
    D.t = Math.min(DEATH_END, D.t + dt); u.deadT += dt;
    // 倒れ切った後の小さな動き：二、三度、腕と脚が地を探り、だんだん力が抜ける
    D.thK = D.throe > 0 && D.th > 0 && !reduceMotion() ? (1 - D.th / D.throe) ** 2 * Math.max(0, Math.sin(D.th * (2.1 + (u.id % 5) * 0.3))) : 0;
    if (D.aid && !D.post) this.moveAid(u, dt);   // K786 17：戦の後に運ばれる者（D.post）は battle_aftermath.js が動かす
    if (u.gone) return;
    const paceK = Math.max(0, 1 - D.t / DEATH_END);
    const t = D.t / (1 + ((D.pace || 1) - 1) * paceK);
    const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
    const fall = (x) => { x = Math.min(1, Math.max(0, x)); return x * x; };   // 重さで倒れる（だんだん速く）
    const lie = Math.PI / 2 * 0.96;
    let rx = 0, rz = 0, dy = 0, bodyY = 0, bodyX = 0, bodyTw = 0, kneel = 0, ox = 0, oz = 0, b = 0;
    if (D.kind === 'crumple') {
      const a = ease(t / 0.4); b = fall((t - 0.3) / 0.55);
      kneel = a * (1 - b); bodyY = -0.42 * a * (1 - b); bodyX = 0.45 * a * (1 - b);
      if (D.fwd) rx = lie * b; else rz = -D.side * lie * b;
    } else if (D.kind === 'back') {
      const a = ease(t / 0.22); b = fall((t - 0.16) / 0.6);
      rx = -0.18 * a * (1 - b) - lie * b; kneel = 0.35 * a * (1 - b); bodyX = -0.2 * a * (1 - b);
    } else if (D.kind === 'forward') {
      const a = ease(t / 0.2); b = fall((t - 0.12) / 0.55);
      kneel = 0.6 * a * (1 - b); bodyY = -0.2 * a * (1 - b); rx = lie * b; bodyX = 0.3 * a * (1 - b);
    } else if (D.kind === 'side' && !D.cutTw) {
      const a = ease(t / 0.25); b = fall((t - 0.15) / 0.6);
      kneel = 0.5 * a * (1 - b); bodyY = -0.25 * a * (1 - b); rz = -D.side * lie * b;
    } else if (D.kind === 'side' && D.cutTw) {
      // 横の斬り・払い：肩が回り、片膝から斜めに崩れる。
      const a = ease(t / 0.18); b = fall((t - 0.24) / 0.62);
      kneel = 0.7 * a * (1 - b); bodyY = -0.3 * a * (1 - b);
      bodyTw = D.side * 0.5 * a * (1 - b); bodyX = 0.2 * a * (1 - b);
      // 肩のひねりは倒れる途中だけ。二軸の傾きを途中で固定すると胴が宙に残る。
      // 全ての戦で、最後は肩から地へ横向きに寝かせる。
      rx = lie * 0.45 * b * (1 - b); rz = -D.side * lie * b;
    } else if (D.kind === 'unhorse') {
      // 11/8 critic60（BL7・稲生 f_30）：脛に付けた鐙が亡骸と一緒に地面へ転がった。落ちる時に外す（鐙は馬の側に残る）
      if (u.riderModel && !D.ironsOff) { D.ironsOff = true; for (const i of u.riderModel.irons) i.visible = false; }
      // 11/13 K059「落馬をもっと本物らしく」：鞍の上でまず崩れ（0.18 秒）、鞍の高さから重さで落ち、
      //   落ちる間に肩から横へ回って、地を打った時に寝る。打った所で小さく弾み、馬の勢いのまま少し地を滑る
      const H0 = RIDE.y + 0.2, T0 = 0.18, TF = Math.sqrt(H0 / 4.9), TL = T0 + TF;
      const a = ease(t / T0), tt = Math.min(Math.max(t - T0, 0), TF), p = tt / TF, after = Math.max(0, t - TL);
      dy = Math.max(0, H0 + 0.04 * a * (1 - p) - 4.9 * tt * tt);
      b = p;
      rz = -D.side * (0.3 * a + (lie - 0.3) * p * p); kneel = 0.4 * (1 - p); bodyX = 0.22 * a * (1 - p);
      // 地を打った後の弾み（肩で一度だけ跳ね返る）
      if (after > 0) { const e = Math.exp(-after * 8) * Math.sin(after * 17); rz -= -D.side * 0.09 * e; dy += Math.max(0, e) * 0.05; }
      // 横へは鞍から外れるだけ、前へは馬の勢いで運ばれ、打った後は勢いが抜けながら滑って止まる
      const sd = D.side * (0.25 * a + 0.55 * p), fm = D.fwdMax ?? 0;
      const fw = Math.min(fm, (D.vx || 0) * (Math.min(t, TL) + 0.3 * (1 - Math.exp(-after * 4))));
      ox = Math.cos(u.heading) * sd + Math.sin(u.heading) * fw; oz = -Math.sin(u.heading) * sd + Math.cos(u.heading) * fw;
      // 弾・矢で駆ける馬から落ちた者は、前へ投げ出される（馬の首の先へ 2m ほど、うつ伏せに）
      if (D.throwF) { const f = Math.min(t, TL) * 3.4; ox = Math.sin(u.heading) * f + Math.cos(u.heading) * sd * 0.3; oz = Math.cos(u.heading) * f - Math.sin(u.heading) * sd * 0.3; rx = lie * p * p; rz *= 0.25; }
    }
    // 録った倒れ方（mocap_data.js）：根元（足もと）を、録った体の傾きのとおりに倒す。骨の崩れ方は humans_mocap.js が同じ動きで付ける。
    //   最後の傾きは寝た角（lie）にそろえてあるので、亡骸は必ず寝る。馬から落ちる・担がれる・這う者は今の作りのまま
    if (D.mc === undefined) {
      D.mc = !u.mounted && D.kind !== 'unhorse' && !D.aid && !D.carry && !D.crawl && !u.noMocapDeath && (D.kind === 'back' || D.kind === 'forward' || D.kind === 'crumple' || D.kind === 'side') ? pickDeath(D.kind, u.id, u) : null;
      // 11/25 K622（倒れた体の浮き）：焼いた軽い体（VAT）で描かれる兵は、焼いた時と同じ録った倒れで根元を傾ける（手足は焼いた物・根元はこの傾きなので、違う倒れだと体が宙に浮いた）
      const VR = u.vatOn && u.vatR && u.vatR.mc, ck = D.kind === 'crumple' && VR && 'dieK' in VR ? 'dieK' : D.kind === 'forward' || D.kind === 'crumple' && D.fwd ? 'dieF' : D.kind === 'back' ? 'dieB' : 'dieS';
      if (VR && D.mc && ck in VR && !(typeof window !== 'undefined' && window.__k622same)) D.mc = VR[ck];
    }
    // ?f95mukuro=1（12/27 クラウド F95・文句の束3「亡骸の腕が突き出る・手足が変な形」）：上の K622 の揃えは「倒れ始めた瞬間に束で描かれていた兵」にしか効かない。
    //   骨の人で倒れ始めて後から束に替わる兵は、体の傾きが別の録り・手足は束の焼いた録りのままで食い違い、腕や脚が宙に立った（姉川 874：束の亡骸 36 体のうち 25 体）。
    //   束で描かれている間は、いつでも傾きの元を焼いた録りへ揃える（形が束へ替わるその時に揃うので、映っている亡骸の姿が後から替わる事は足さない）。既定は切
    if (F95MUKURO && D.mc && u.vatOn && u.vatR && u.vatR.mc) {
      const VR2 = u.vatR.mc, ck2 = D.kind === 'crumple' && 'dieK' in VR2 ? 'dieK' : D.kind === 'forward' || D.kind === 'crumple' && D.fwd ? 'dieF' : D.kind === 'back' ? 'dieB' : 'dieS', w2 = VR2[ck2];
      if (w2 && w2 !== D.mc && MOCAP.clips[w2]) D.mc = w2;
    }
    // 12/27 F95（?f95mukuro=1・(b)）：亡骸の終わりの姿（今の姿＋二つ）を倒れ始めに一度だけ決める（途中で替えない）。馬・担がれる・這う者は今のまま
    if (F95MUKURO && D.f95v === undefined) D.f95v = !u.mounted && !D.aid && !D.carry && !D.crawl && (D.kind === 'back' || D.kind === 'forward' || D.kind === 'crumple' || D.kind === 'side') ? f95mPick(u) : 0;
    let mcA = -1;
    if (D.mc && MOCAP.clips[D.mc]) {
      D.mcT = dieClock(D.mc, t);
      mcA = tiltAt(D.mc, D.mcT, _mcQ);
      // 人の骨（ゲームの骨の場面）の座標から兵の根元へ：根元は z が裏返る
      _mcQ.set(-_mcQ.x, -_mcQ.y, _mcQ.z, _mcQ.w);
      rx = 0; rz = 0; kneel = 0; bodyY = 0; bodyX = 0; bodyTw = 0; dy = 0;
      b = Math.min(1, mcA / (lie * 0.97));
    }
    // 倒れながら体がひねれ、半歩よろめく（人ごとに違う向き・所に倒れる）
    let tw = 0;
    if (D.tw !== undefined && D.kind !== 'unhorse') { const k = ease(t / 0.7); tw = D.tw * k; ox += D.sx * k; oz += D.sz * k; }
    // 急な坂では、倒れ切る頃から坂の下へずり落ちる（体も少し回る）
    if (D.roll) {
      let k;
      if (this.world.def.groundedMudSlide) {
        // 倒れ方ごとに違う接地の時刻を使い、空中の胴を坂下へ引かない。
        if (b >= 1 && D.roll.at === undefined) D.roll.at = t;
        const q = D.roll.at === undefined ? 0 : clamp01((t - D.roll.at) / D.roll.duration);
        // 着いた勢いから減速して止まる。接地音と泥は従来どおり一度だけ。
        k = 1 - (1 - q) ** 3;
        tw += D.roll.turn * k;
      } else {
        k = ease((t - 0.5) / 1.6);
        tw += 0.5 * k * (D.side || 1);
      }
      ox += D.roll.x * k; oz += D.roll.z * k;
    }
    // 倒れ切った時の小さな弾み
    if (b >= 1 && D.kind !== 'unhorse') { const tb = D.tb ?? (D.tb = t); const e = Math.exp(-(t - tb) * 9) * Math.sin((t - tb) * 22) * 0.04; if (rx) rx -= Math.sign(rx) * e; if (rz) rz -= Math.sign(rz) * e; }
    m.rotation.order = 'YXZ';
    m.rotation.set(rx, u.heading + tw, rz);
    if (mcA >= 0) m.quaternion.multiply(_mcQ);
    // 寝るほど地面の傾きに沿わせる（坂で頭がめり込んだり、足が浮いたりしないよう）。傾きは体の真ん中の下で測る
    const lk = mcA >= 0 ? Math.sin(Math.min(Math.PI / 2, mcA)) : Math.max(Math.abs(Math.sin(rx)), Math.abs(Math.sin(rz)));
    const W = this.world;
    // 中の階でも、倒れた体と本物の人の根元は同じ板床に置く。
    let gx = u.pos.x + ox, gz = u.pos.z + oz, gy = ox || oz ? groundAt(W, gx, gz, u.pos.y) : u.pos.y;
    // 足元が下がる途中で討たれても、元の高さのまま宙に寝かせない。
    // 志賀の地面だけを対象にし、よろめきの無い倒れ方も接地させる。
    if (W.def.terrainContactFalls && !D.floor) {
      const contact = groundAt(W, gx, gz, u.pos.y);
      gy = u.pos.y + (contact - u.pos.y) * ease(t / 0.6);
    }
    if (D.k89d) gy = u.pos.y;   // K1889：敵の舟の上で討たれた兵は、内へ半歩よろけても同じ板の上へ倒れる
    // よろめきで床の端・階段の穴を越えても、亡骸だけを下の階へ落とさない。
    if (D.floor && Math.abs(gy - u.pos.y) > .9) { gx = u.pos.x; gz = u.pos.z; gy = u.pos.y; }
    if (u.k537) gy = u.pos.y;   // K537（k537_float.js）：水面に浮かせた亡骸は、よろめいた先でも川床へ下ろさない
    if (lk > 0.01) {
      _dUp.set(0, 1, 0).applyQuaternion(m.quaternion);
      const cx = gx + _dUp.x * 0.85, cz = gz + _dUp.z * 0.85, e = 0.6;
      // 板床の端から下の地面を測ると、寝た体が立つほど傾いてしまう。
      if (D.floor) _dN.set(0, 1, 0);
      else if (true) {
        // 胴の下が20cm動くまでは法線を使い回す。止まった亡骸は再計算しない。
        if (!D.groundNormal || Math.abs(cx - D.groundCX) + Math.abs(cz - D.groundCZ) > 0.2) {
          if (!D.groundNormal) D.groundNormal = new THREE.Vector3();
          D.groundNormal.set(groundAt(W, cx - e, cz, gy) - groundAt(W, cx + e, cz, gy), 2 * e,
            groundAt(W, cx, cz - e, gy) - groundAt(W, cx, cz + e, gy)).normalize();
          D.groundCX = cx; D.groundCZ = cz;
        }
        _dN.copy(D.groundNormal);
      } else _dN.set(groundAt(W, cx - e, cz, gy) - groundAt(W, cx + e, cz, gy), 2 * e, groundAt(W, cx, cz - e, gy) - groundAt(W, cx, cz + e, gy)).normalize();
      _dQ.setFromUnitVectors(_dUp.set(0, 1, 0), _dN);
      _dQ.slerp(_dI, 1 - lk);
      m.quaternion.premultiply(_dQ);
      // 高画質は全戦で腰と胸を支える。骨の人もこの根元の回転と高さを共有する。
      if ((true || W.def.slopeContactFalls) && !D.floor && !D.carry) {
        // 胴の厚みだけでなく、体格を掛けた腰と胸の二点を実際の足場へ合わせる。
        // 一点だけの接線では、段の縁で胴が浮いたり肩が土へ沈んだりする。
        let support = -Infinity;
        for (let j = 0; j < 2; j++) {
          _dUp.set(0, (.55 + j * .6) * m.scale.y, 0).applyQuaternion(m.quaternion);
          support = Math.max(support, groundAt(W, gx + _dUp.x, gz + _dUp.z, gy) - _dUp.y);
        }
        // K1300・K1305（kaito 12/21「死んでいて浮いている人がいる」）：腰と胸の下の足場の高い方へ持ち上げるので、亡骸の胸が塀・柵の際・家の床・石垣の縁に
        //   掛かると、その高さまで体ごと宙に上がっていた。持ち上げは三十五cm まで（段の縁の支えは残す・?k1305=0 で前）
        if (K1305D) support = Math.min(support, gy + 0.35);
        // 12/23 クラウド岐阜城（⑥初めての人の目・330秒の上台所）：腰と胸の二点が両方とも石垣・切岸の縁の外へ出ると、下の地面の高さまで体ごと引き下ろし、
        //   根元（足）が二〜三 m 土に埋まって亡骸が半ば沈んで見えた（描かずの照らしで u.pos.y 33.4 に対し絵の根元 31.0）。下ろすのは八十cm まで
        //   （四十五度の坂に伏した腰の下がりは五十cm ほどで、坂の亡骸は今のまま・?k1223dn=0 で前）
        if (K1223DN) support = Math.max(support, gy - 0.8);
        gy += (support - gy) * lk;
      }
    }
    // 寝た体が地面に沈まないよう、倒れた分だけ持ち上げる（地面の向きに）
    // 三木の横倒しは胴の横幅ぶんも支え、土へ埋まって板のように見えるのを防ぐ。
    // 他の戦の厚みと、床・船上で指定した高さは保つ。
    // 録った倒れは体の厚みを骨の位置に含むので、持ち上げは少しだけ
    const lift = mcA >= 0 ? 0.03 * lk : u.corpseLift !== undefined ? u.corpseLift * lk
      : W.def.groundedFalls ? Math.max(0.24 * lk, 0.28 * Math.abs(Math.sin(rz))) : 0.24 * lk;
    m.position.set(gx + (lk > 0.01 ? _dN.x * lift : 0), gy + dy + (lk > 0.01 ? _dN.y * lift : lift), gz + (lk > 0.01 ? _dN.z * lift : 0));
    // 接地の一度だけ鳴らす。戦ごとの接地音と泥粒を保ち、箕作では胴の下へ低い埃を添える。
    if (D.impactPending && b >= (W.def.contactFalls ? 1 : 0.98)) {
      D.impactPending = false;
      _dUp.set(0, 0.8, 0).applyQuaternion(m.quaternion).add(m.position);
      // 膝をついてから伏す体は軽く、背や肩から落ちる体は重く鳴らす。
      // 倒れる速さの個人差も使い、同時の討死を同じ強さの一音にしない。
      const impact = W.def.weightedFallImpact
        ? Math.max(0.45, Math.min(1, (D.kind === 'crumple' || D.aid ? 0.62 : 0.88) / (D.pace || 1))) : 0.8;
      // 飛沫と同じ胴の下で着水を判定し、岸の土を打つ音と分ける。
      // 板床は除き、接地の一度だけ調べる。音を重ねず一組のまま替える。
      const impactGround = W.def.waterFallSplash && !D.floor ? groundAt(W, _dUp.x, _dUp.z, gy) : gy;
      const waterImpact = W.def.waterFallSplash && !D.floor && W.waterFootDepthAt(_dUp.x, _dUp.z, impactGround) > 0.02;
      this.play(waterImpact ? 'bodyWater' : W.def.contactFalls ? 'bodyLand' : 'bodyFall', W.def.contactFalls ? _dUp : m.position, impact);
      if (near && !D.floor && W.def.wetEarthBursts) {
        // 根元の足元ではなく、接地音と同じ胴の下で泥を跳ねさせる。
        // 同時に倒れても泥を一つの噴煙にしない。既存の粒の枠内で接地ごとに配る。
        if (this.time >= (this._fallMudReset || 0)) { this._fallMudReset = this.time + 0.1; this._fallMudN = 0; }
        const n = Math.min(W.def.weightedFallImpact ? Math.ceil(impact * 5) : 5, Math.max(0, 15 - (this._fallMudN || 0)));
        this._fallMudN = (this._fallMudN || 0) + n;
        const y = W.def.waterFallSplash ? impactGround : groundAt(W, _dUp.x, _dUp.z, gy);
        if (n) {
          const dx = _dUp.x - m.position.x, dz = _dUp.z - m.position.z;
          const length = hyp(dx, dz);
          // 大河内の水際は同じ粒数のしぶきへ替え、川底から泥煙を上げない。
          if (waterImpact) {
            const P = W.sprayP, first = P?.i;
            W.spray(_dUp.x, _dUp.z, n);
            // 蹄の高い飛沫を流用せず、肩や背が水を押す低い広がりへ。
            // 今出した粒だけを書き直す。動きを減らす設定で出なかった粒には触れない。
            if (P && P.i !== first) {
              const sx = length > 0.01 ? dx / length : Math.sin(u.heading);
              const sz = length > 0.01 ? dz / length : Math.cos(u.heading);
              for (let j = 0; j < n; j++) {
                const i = (first + j + 1) % P.life.length, k = i * 3;
                const side = (Math.random() - 0.5) * 0.65, push = impact * (0.45 + Math.random() * 0.55);
                P.pos[k] = _dUp.x + sz * side; P.pos[k + 2] = _dUp.z - sx * side;
                // 岸をまたぐ広がりでも、粒の真下の水面から出す。
                // 乾いた岸へは飛沫を置かず、同じ一粒を胴の着水点へ戻す。
                let depth = W.waterDepthAt(P.pos[k], P.pos[k + 2]);
                if (depth <= 0.02) {
                  P.pos[k] = _dUp.x; P.pos[k + 2] = _dUp.z;
                  depth = W.waterDepthAt(P.pos[k], P.pos[k + 2]);
                }
                P.pos[k + 1] = W.heightAt(P.pos[k], P.pos[k + 2]) + depth + 0.025;
                P.vel[k] = sx * push + sz * side;
                P.vel[k + 1] = 0.35 + impact * (0.25 + Math.random() * 0.4);
                P.vel[k + 2] = sz * push - sx * side;
                P.life[i] = P.max[i] = 0.25 + impact * 0.12;
              }
            }
          } else {
            // 体が倒れ込む側へ泥を押す。前・背・横で同じ真上の噴き出しにしない。
            // 接地の一度だけ向きを取り、既存の粒数・寿命・低い跳ね方を使う。
            const push = W.def.directedFallMud && length > 0.01 ? impact * 0.55 / length : 0;
            this.burst(_dUp.x, y + 0.08, _dUp.z, n, 'dust', dx * push, dz * push, y);
          }
        }
      }
      else if (W.def.contactFalls && !D.floor && u.camD < 35 && !(this.rain > 0.1) && !(W.rainLevel > 0.1) &&
        !(W.wetness > 0.5) && !(W.def.muddy > 0.35) && !W.inWaterAt(_dUp.x, _dUp.z) && W.dustP) {
        if (this.time >= (this._fallDustReset || 0)) { this._fallDustReset = this.time + 0.1; this._fallDustN = 0; }
        const P = W.dustP, n = Math.min(reduceMotion() || W.def.muddy ? 1 : 2, 6 - (this._fallDustN || 0));
        this._fallDustN = (this._fallDustN || 0) + n;
        const y = groundAt(W, _dUp.x, _dUp.z, gy) + 0.08;
        for (let j = 0; j < n; j++) {
          const i = P.i = (P.i + 1) % P.life.length, k = i * 3;
          P.pos[k] = _dUp.x; P.pos[k + 1] = y; P.pos[k + 2] = _dUp.z;
          P.vel[k] = (Math.random() - 0.5) * 0.5; P.vel[k + 1] = 0.15; P.vel[k + 2] = (Math.random() - 0.5) * 0.5;
          P.life[i] = P.max[i] = 0.55 + Math.random() * 0.2;
        }
      }
    }
    // 槍を押す肩や、逃げる前傾を直立へ戻さず、膝が抜ける動きへ渡す。
    // 姿勢だけを短くつなぎ、接地の時計・倒れる向き・最後の寝姿は保つ。
    let bodyRoll = 0;
    if (D.startBodyX !== undefined) {
      const keep = 1 - ease(t / (0.24 + (u.id % 5) * 0.025));
      bodyX += (D.startBodyX - bodyX) * keep;
      bodyTw += (D.startBodyY - bodyTw) * keep;
      bodyY += (D.startBodyHeight - bodyY) * keep;
      bodyRoll = D.startBodyZ * keep;
    }
    u.body.position.y = bodyY; u.body.rotation.set(bodyX, bodyTw, bodyRoll);
    if (u.legL) { u.legL.rotation.x = -1.3 * kneel; u.legR.rotation.x = -0.9 * kneel; }
    if (u.shinL) { u.shinL.rotation.x = 2.0 * kneel; u.shinR.rotation.x = 1.8 * kneel; }
    // 骨の入った人（humans.js）は u.deathKneel の量で膝を折る（有り無しで切り替えると体が跳ぶ）
    u.stagger = 0; u.deathKneel = kneel;
    // 力が抜けた手から武器が落ちる
    if (t > (DROP1227 ? 0.15 : 0.35) && !D.dropped) { D.dropped = true; this.dropWeapon(u); u.wpnKind = 'none'; }   // ?death1227=1：体が崩れる間、槍だけ手の高さに立って残る 0.2 秒を詰める（death_root_1227.md 五回目）
    if (near && u.armR) poseArms(u, 0);
    // 寝た体は棒のようにしない：脚を曲げて開き、腕を投げ出す（人ごとに違う形）
    if (b > 0 && u.armR && u.legL) {
      const r = (u.id * 0.618) % 1;
      // 横向きに寝る時は脚を重ね、腕を体の前へ（開くと下の脚・腕が地面にめり込み、上の腕が宙に立つ）。humans.js の骨の体も同じ形
      const sideLie = D.kind === 'side' || D.kind === 'unhorse' || (D.kind === 'crumple' && !D.fwd);
      // 11/8 critic60 山中 27：倒れた兵が皆同じ形で手足を投げ出した板のように並んだ。胴のひねりと寝る向きを人ごとに少し変える
      { const r2 = (u.id * 0.377) % 1; u.body.rotation.z += (r2 - 0.5) * 0.45 * b; u.body.rotation.y += (r2 - 0.5) * 0.6 * b; }
      u.legL.rotation.x = -1.3 * kneel - (0.3 + 0.6 * r) * b; u.legL.rotation.z = sideLie ? 0 : (0.1 + 0.25 * (1 - r)) * b; u.legR.rotation.z = sideLie ? 0 : -(0.08 + 0.2 * r) * b; u.legR.rotation.x = -0.9 * kneel - (0.18 + 0.35 * (1 - r)) * b;
      if (u.shinL) { u.shinL.rotation.x = 2.0 * kneel + (0.5 + 0.9 * r) * b; u.shinR.rotation.x = 1.8 * kneel + (0.4 + 0.7 * (1 - r)) * b; }
      if (sideLie) { aimArm(u.armR, 0.22, 1.37 - 0.55, 0.32 * b); aimArm(u.armL, -0.22, 1.37 - 0.5, 0.38 * b); }
      else { aimArm(u.armR, 0.27 + (0.3 + 0.2 * r) * b, 1.37 - 0.5 + 0.35 * r * b, 0.15 * b); aimArm(u.armL, -0.27 - (0.25 + 0.25 * (1 - r)) * b, 1.37 - 0.5 + 0.4 * (1 - r) * b, 0.2 * r * b); }
    }
    if (D.thK > 0 && u.legR) {
      const c = D.thK;
      u.legR.rotation.x -= 0.45 * c; if (u.shinR) u.shinR.rotation.x += 0.7 * c;
      if (u.armR) u.armR.rotation.x -= 0.5 * c;
      u.body.rotation.x -= 0.06 * c;
    }
    // うつ伏せの深手は肘と片膝で地を押す。終わり際はゆっくり力を抜く。
    if (D.crawl > 0 && u.armR && u.legL) {
      const c = D.crawl, ph = D.aidT * 4.8 + u.id, a = Math.sin(ph);
      aimArm(u.armR, 0.28, 1.0 + 0.12 * a * c, 0.28 * c);
      aimArm(u.armL, -0.28, 1.0 - 0.12 * a * c, 0.28 * c);
      u.legR.rotation.x -= 0.25 * (1 - a) * c;
      if (u.shinR) u.shinR.rotation.x += 0.45 * (1 - a) * c;
      u.body.rotation.x -= 0.08 * c;
    }
    // 肩へ担ぎ上げる。横向きに腹を肩へ預け、手足は下へ垂らす。
    if (D.carry > 0 && D.helper) {
      const c = D.carry, h = D.helper;
      m.rotation.set(Math.PI / 2 * c + rx * (1 - c), h.heading + Math.PI / 2 * c, rz * (1 - c));
      m.position.set(u.pos.x, u.pos.y + 1.1 * c + lift * (1 - c), u.pos.z);
      u.body.rotation.set(0.35 * c, 0, 0);
      u.legL.rotation.x = -0.65 * c; u.legR.rotation.x = -0.8 * c;
      if (u.shinL) { u.shinL.rotation.x = 1.25 * c; u.shinR.rotation.x = 1.4 * c; }
    }
    // 倒れた体の下に、ゆっくり広がる血だまり
    // 陣笠は倒れた拍子に頭から落ち、頭の先の地面に転がる（付けたままだと寝た体の笠の縁が地面にめり込む）
    if (!D.hatQ) { D.hatQ = true; if (t <= 0.9) this.hatWarmQ?.(u); }   // 12/12 クラウドし：笠の形を倒れ終わる前に先に作る（army_combat.js hatWarmTick）
    if (t > 0.9 && !D.hat) { D.hat = true; this.dropHat(u); if (u.flag) { u.flag.material = muddyFlag(u.flagMat || u.flag.material); } }   // 地に落ちた指物は泥で汚れて沈んだ色に
    // 11/19 K365 cloud-40：手負いで倒れた者（這う・運ばれる）は血だまりが無く、倒れた所に何も残らなかった。小さめの溜まりを残す（体は動いて離れていく）
    // K682 要件書14（kaito 11/25 流血「血溜まりは死後同じ所に十秒以上倒れている時だけ。最大三十〜八十cm。巨大は禁止」）：
    //   倒れて〇・九秒で胴の下を測っておき、同じ所に十秒（手負いで這う・運ばれる者は動いたら測り直し）倒れていた時に置く。?k682pool=0 で前のまま
    if (K682POOL && !D.pool && D.poolP && (D.aid || D.carry > 0) && this.time - (D.poolM || 0) > 0.5) { D.poolM = this.time; if (hyp(u.pos.x - D.poolUx, u.pos.z - D.poolUz) > 0.4) D.poolP = false; }
    if (K682POOL && D.poolP && !D.pool && D.t >= DEATH_END - 1e-6 && !D.poolE && !D.aid) { D.poolE = true; D.poolP = false; D.poolKeep = true; }   // 倒れ切った寝姿で一度だけ測り直す
    if (t > 0.9 && !D.pool && !(K682POOL && D.poolP)) {
      if (!K682POOL) D.pool = true;
      // 11/17 K365 cloud-40：0.85m 先だと血だまりが体から離れた赤い丸に見えた（姉川の寄り）。胸の下へ寄せて体に触れさせる
      // 11/18 K365 cloud-40：体の起点は足もと。0.55m だと腿の下で体と陣羽織に隠れ、寄りで見えなかった（測ると体の中ほどから 0.8m ずれ）。
      //   胸・腹の下（足もとから 0.95m）に置き、体の両脇から覗かせる
      const f = D.kind === 'side' || (D.kind === 'crumple' && !D.fwd) || D.kind === 'unhorse' ? 0 : rx > 0 ? 0.95 : -0.95;
      const sd = f ? 0 : D.side * 0.85;
      const hh = u.heading + tw;
      let px = m.position.x + Math.sin(hh) * f + Math.cos(hh) * sd, pz = m.position.z + Math.cos(hh) * f - Math.sin(hh) * sd;
      // 11/18 K365 cloud-40：向きからの見込みは倒れ方によって体と 1m ずれ、血だまりが体の外に離れて落ちた（寄りの写真で確かめた）。
      //   寝姿の胴の本当の場所（立った時の胸の高さ 1.05m の点が、倒れた今どこにあるか）を取り、その下へ置く
      const tor = u.body || m;
      if (tor) { m.updateMatrixWorld(true); const w = tor.localToWorld(_poolW.set(0, tor === m ? 1.05 : 1.05 - (tor.position.y || 0), 0)); px = w.x; pz = w.z; }
      if (K682POOL) { if (!D.poolP) { D.poolP = true; if (!D.poolKeep) D.poolAt = this.time; D.poolKeep = false; } D.poolX = px; D.poolZ = pz; D.poolUx = u.pos.x; D.poolUz = u.pos.z; D.poolM = this.time; }
      else u.stain = this.stain(px, pz, (0.95 + Math.random() * 0.4) * (D.aid ? 0.55 : 1), 150, 1, u.corpseFloorY); // 板床で倒れた者は、その床へ血を置く
    }
    if (K682POOL && D.poolP && !D.pool) this.k682Pool(u, D);
  },
  // K682 要件書14・17・25：十秒倒れていた所へだけ血溜まりを置く。大きさは見える芯で三十〜八十cm（板は縁が淡く芯は四割ほど）。
  //   討ち取りの得物で変える：刀＝今の大きさの上・槍＝少し小さく・矢と鉄砲＝小さく（鉄砲は爆ぜず倒れるだけ）・打撃・馬・転倒＝置かない（頭だけ小さく）
  k682Pool(u, D) {
    if (this.time - (D.poolAt || 0) < 10) return;
    D.pool = true;
    const kw = u._kw || '', blunt = kw && K682POOL_BLUNT.has(kw);
    if (blunt && u._kwPart !== 'head') return;
    const wk = blunt ? 0.45 : kw === 'gun' ? 0.6 : kw === 'arrow' ? 0.62 : u._kwSpear ? 0.82 : 1;
    u.stain = this.stain(D.poolX, D.poolZ, (0.45 + Math.random() * 0.35) * wk * (D.aid ? 0.7 : 1), 150, 1, u.corpseFloorY);
  }
};

// 味方の馬防柵（noCharge・horse の区画）の内の側 0.3〜1.7m（塹壕の中）に立っているか。区画は少ないので、時々だけ調べる
// 12/01 K738 stall_kick 係 Mac：設楽原 alloc_prof の上位（30コマ 1.9MB）。構えの巡り（for…of）と seg の分け取りを番号で読む形に（同じ順・同じ値）
function inTrench(army, u) {
  const SS = army.structs;
  if (!SS) return false;
  const ux = u.pos.x, uz = u.pos.z, team = u.team;
  for (let i = 0; i < SS.length; i++) {
    const s = SS[i];
    if (!s.alive || !(s.noCharge || s.horse) || !s.seg || s.team !== team) continue;
    const g = s.seg, ax = g[0], az = g[1], dx = g[2] - ax, dz = g[3] - az, L2 = dx * dx + dz * dz || 1;
    const t = ((ux - ax) * dx + (uz - az) * dz) / L2;
    if (t < -0.05 || t > 1.05) continue;
    const nx = s.nx || 0, nz = s.nz || 0, nl = hyp(nx, nz) || 1, d = ((ux - ax) * nx + (uz - az) * nz) / nl;
    if (d < -0.3 && d > -1.7) return true;
  }
  return false;
}
