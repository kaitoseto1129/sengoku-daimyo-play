import { UX } from './unit_x.js';
import { doomStand } from './k708_real_death.js';
import { NE_OPEN, NE_OPEN_TEAM, NE_STAND_OPEN, NE_STAND_OPEN_TEAM, NE_FOE, NE_FOE_UP, NE_FOE_STAND, NE_FOE_LIVE, NE_FOE_LEVEL2, NE_FOE_NOPL_LEVEL2, NE_FOE_CLOSE, NE_FOE_CLOSE_OPEN, NE_FOE_STAND_OPEN, NE_FOE_RANK2 } from './near_filters.js';
import { siegeRangedFocus } from './siege_common.js';   // K150 城攻めの射手は近づく本人を狙う（共通）
import { horseThreatTick, horseExhausted } from './horse_reality.js';
import { cavalryDismountTick } from './cavalry_tactics.js';
import { officerThink } from './officer.js';
import { weatherSees } from './weather_gameplay.js';
// Army の手法：兵一人の判断と行い（think・act・騎馬の突撃・槍衾）
// （units.js から分けた。中身は元のまま。外の係は今までどおり units.js から import してよい）
import { TOFF, distToSeg, angleDiff, WOUND_FLOOR } from './units.js';
// 11/20 K397：?k397off で名のある武将の攻めを元に戻す（前後の数え比べ用）
const hyp = (x, z) => Math.sqrt(x * x + z * z);   // 12/07 重さ：Math.hypot より軽い（比べる値は同じ）
const K1228SW1 = !(typeof location !== 'undefined' && /[?&]k1228sw1=0\b/.test(location.search));
const TOFF_K397 = typeof location !== 'undefined' && /[?&]k397off/.test(location.search);
// 12/5 クラウドわ（renraku 12/04 kaito 宇佐山⑦「森可成など名のある将は待機せず前線で槍を振るう。武将も敵を斬る」全戦）：?bushofrontoff で元に戻す（前後の数え比べ用）
const TOFF_FRONT = typeof location !== 'undefined' && /[?&]bushofrontoff/.test(location.search);
// 12/27 F41（?f41mae=1・既定は切・docs/specs/f41_mae_1227.md）：待つ構え（hold・yari）の隊でも、敵が寄って来たら、組の全部（後ろの段も）が持ち場から 60m 内の敵へ詰める。
//   （12/27 改：斬り合いの有無でなく、80m 内に立つ敵が居れば・持ち場から 60m まで詰める）武将は組の兵が斬り合えばその真ん中へ出る今の決まりで前へ運ばれる。敵の見は組ごと 2 秒に一度
const F41MAE = typeof location !== 'undefined' && /[?&]f41mae=(1|all)(&|$)/.test(location.search);
const SF0102 = !(typeof location !== 'undefined' && /[?&]k0102sf=0(&|$)/.test(location.search));   // 1/02 クラウドさ：的へ歩く「かかれ」の組は並びの形のまま寄る
const SF_P = { x: 0, z: 0 };
const K1231NT = typeof location === 'undefined' || !/[?&]k1231nt=0(&|$)/.test(location.search);   // 狙えない敵兵に相手を取らせない（下の engage）
const F41MAE_FOE = (o) => !o.fleeing && !o.isStruct && !o.downed && !o.noTarget;
// 全 65 戦の描かずの通し（__det=1・旗なし／入）で、入にすると勝ちが負け・時切れになる・家康が討たれる・負けが早まる戦は詰めない（旗なしと全歩同じ）。
//   docs/status/k727/f41_mae_64_1227.md の表。?f41mae=all で除かずに全戦
const F41MAE_OFF = new Set(typeof location !== 'undefined' && /[?&]f41mae=all(&|$)/.test(location.search) ? [] : ['okehazama', 'inabayama', 'kanegasaki', 'mikatagahara', 'arioka', 'tano', 't03_komaki', 't04a_sengokubori', 't06_hetsugi', 'k01_fushimi', 'x15_sanada']);
function f41MaeOn(A, g, u) {
  if (g.guardOn || g.stay || g.scriptWatch || g.noEngage || g.hidden || g.ambush || g.peaceful || g.people || g.civ || g.isPlayerSquad || g.marching || g.march || g.routed) return false;
  if (!(g._f41maeT > A.time)) { g._f41maeT = A.time + 2; g._f41mae = !F41MAE_OFF.has(A.world.def.battleId) && !!A.nearestEnemy(u, 80, F41MAE_FOE); }
  return g._f41mae;
}
// 12/27 kaito「馬がクルクル回転することがある」（docs/specs/uma_kururu_1227.md）：騎馬の向きを一コマに二度回す（行き先へ・回り道へ）と回る量が倍になり、
//   行き先と回り道の向きが一コマごとに逆へ入れ替わると三秒で一回りした。騎馬は一コマに一度だけ回し（二度目はそのコマの始めの向きからやり直す）、
//   0.3 秒内に 115 度より大きく逆へ飛んだ向きは前の向きを保つ。?uma1227=0 で前
const UMA1227 = typeof location === 'undefined' || !/[?&]uma1227=0(&|$)/.test(location.search);
import { moraleThink, moraleAct, yariHolds } from './army_morale.js';
import { desperateThink } from './army_desperate.js';
import { F93, f93Busho, f93Watch, f93Leash } from './f93_hisshi.js';
import { K5IDOSHI, idoshiTick, idoshiFoe } from './k5_idoshi.js';
import { T14, t14Rush } from './t14_hisshi.js';   // K1226p ?f93=1&t14=1：持ち場で立つだけの兵も走って加わる・押す・声を上げる
import { enduranceTick, reliefThink, reliefRows } from './army_endurance.js';
import { kickSpear } from './units_model.js';
import { signalWait } from './army_signals.js';
import { assistCd } from './battle_assist.js';
import { longYari, yariLineThink } from './yari_awase.js';
import { interiorShotClear } from './shironaka.js';
import { localClear, localPoint } from './army_local_way.js';
import { frontlineStep, frontlineMelee } from './frontline_density.js';
import { playerPressureTick } from './player_pressure.js';
import { foeLullStep } from './foe_lull.js';
import { S } from './settings.js';
import { pacingOrderActive } from './battle_pacing.js';
import { retinueThink } from './army_retinue.js';
import { ATARU, ATARU_REACH } from './ataru_foe.js';
import { huTick, huThink } from './hei_ugoki_1223.js';   // 12/23 K1352 遊んだ人の声①：立つ兵・歩き去る敵を相手へ寄せる網（全戦共通・?hu1223=0 で前）
import { duelHush } from './army_duel.js';   // k1227dl：自動の一騎打ちの間も、敵の兵は本人を狙う
const DW_OFF = typeof location !== 'undefined' && /[?&]k1212dw=0(&|$)/.test(location.search);   // 12/12 設楽原 K582 名乗った将は本人だけを相手に
const RT1212_OFF = typeof location !== 'undefined' && /[?&]k1212rt=0(&|$)/.test(location.search);
const V1TE = typeof location === 'undefined' || !/[?&]v1te=0(&|$)/.test(location.search);
const K789 = typeof location === 'undefined' || !/[?&]k789=0(&|$)/.test(location.search);   // 12/06 kaito 戦闘動作の要件書（docs/kaito_motion_1206.md）。?k789=0 で前
// K789 残り（12/07 クラウド・?k789b=0 で前）：鍔迫りから組討ちへ（Blender の骨の kumiA・kumiB）・騎射の騎馬・通過突きの後の引き
const K789B = typeof location === 'undefined' || !/[?&]k789b=0(&|$)/.test(location.search);
const K1883W_OFF = typeof location !== 'undefined' && /[?&]k1883w=0(&|$)/.test(location.search);   // 12/31 K1883：?k1883w=0 で前（回り込みの組が壊す柵に位置を持たせない）
// 12/11 kaito_play_1211 の23「敵武将の攻撃が遅い」：本人の前の敵の武将は、構えて待つ・半歩下がる・二段の溜めを減らして続けて斬る（全戦共通・?k1211_23=0 で前）
const K1211_23 = typeof location === 'undefined' || !/[?&]k1211_23=0(&|$)/.test(location.search);
const K1227TO = typeof location === 'undefined' || !/[?&]k1227to=0(&|$)/.test(location.search);   // 関ヶ原の崩れの段の止まり（下の noEngage の枝）
const IK1227T = typeof location !== 'undefined' && /[?&]death1227=1(&|$)/.test(location.search) && !/[?&]death1227ik=0(&|$)/.test(location.search);
const KUMI_DUR = 2.6, KUMI_HIT = 2.0, KUMI_MAX = 3;
// 12/30 kaito「市販のモーションデータを買おう」：買った二人組の組討ち（Fab「Grab & Throw Takedown」の地味な 8 組。箱 mocap_gt・tools/mocap.mjs --gt）。?mcgt=1 の時だけ（既定は切＝前のまま）
//   n：組の番号（録りの名 gtA<n>・gtB<n>）／back：受け手の背後から掛ける組／d：二人の間（m）／dur：長さ（秒）／hit：受け手が地に着く時刻（秒）
//   ae・be：終わった時の腰の位置 [右, 前]（m。掛け手・受け手それぞれ自分の向きで）。終わりに兵の置き場をここへ写す（録りは腰の横の動きをそのまま持つ）
const MCGT = typeof location !== 'undefined' && /[?&]mcgt=1(&|$)/.test(location.search);
const GT = [
  { n: 1, d: 1.13, dur: 3.23, hit: 1.47, ae: [0.07, 2.0], be: [0.8, -0.36] },     // 腕を取って引き倒す
  { n: 2, d: 0.93, dur: 2.2, hit: 1.67, ae: [0, 1.18], be: [-1.77, -0.52] },      // 首を抱えて膝を入れ、横へ倒す
  { n: 3, d: 1.13, dur: 1.77, hit: 1.07, ae: [0.13, 0.31], be: [0.3, 1.86] },     // 組んで後ろへ引き落とす
  { n: 4, d: 0.93, dur: 3.23, hit: 2.5, ae: [0, 0.67], be: [0.11, -2.27] },       // 腰に乗せて投げる
  { n: 5, d: 0.82, dur: 3.0, hit: 2.3, ae: [0, 0.01], be: [0.03, -1.56], back: 1 },   // 背後から膝裏を崩して引き倒す
  { n: 6, d: 1.13, dur: 4.77, hit: 0.9, ae: [-0.1, 2.85], be: [0.03, -1.57] },    // 押し倒して組み伏せ、胸を打つ
  { n: 7, d: 1.03, dur: 2.63, hit: 1.77, ae: [-0.67, 2.8], be: [0.11, -1.98] },   // 頭を押さえて地へ伏せさせる
  { n: 8, d: 1.03, dur: 3.67, hit: 0.7, ae: [0.15, 2.84], be: [0.06, -2.33] },    // 押し倒して馬乗りに打つ
];
const gtAt = (u, h, e) => [u.pos.x + Math.cos(h) * e[0] + Math.sin(h) * e[1], u.pos.z - Math.sin(h) * e[0] + Math.cos(h) * e[1]];
// 長い得物（槍・鉄砲・弓）は組み付く時に足もとへ落とし、組討ちが済んだら拾い直す（掴み合う手に付けたままだと振り回され、隠すと映っている物が消える）。刀は握ったまま
const gtLong = (w) => !!w && (!!w.userData.flex || !!w.userData.gunMade || !!w.userData.bow);
function gtDrop(army, u) {
  const w = u.wpn;
  if (!w || !w.parent || w.parent !== u.hand || u.dropped || u.isPlayer || !gtLong(w) || w.userData.standard) return;
  const mats = []; w.traverse((m) => { if (m.isMesh) mats.push(m, m.material); });
  u._gtKit = { w, hand: w.parent, p: w.position.clone(), q: w.quaternion.clone(), s: w.scale.clone(), kind: u.wpnKind, mats, ember: !!(w.userData.ember && w.userData.ember.visible) };
  army.dropWeapon(u);
}
function gtPick_(army, u) {
  const K = u._gtKit;
  if (!K) return;
  u._gtKit = null;
  const w = K.w;
  if (u.wpn !== w || !K.hand || !K.hand.parent) return;   // 途中で別の得物に替わった・手の骨が無い時は触らない
  if (w.parent) w.parent.remove(w);
  const L = army.litter; if (L) { const i = L.indexOf(w); if (i >= 0) L.splice(i, 1); }
  w.userData.groundKept = false; w.userData.groundAt = undefined; w.userData.groundFadeAt = undefined; w.userData.groundSpear = false;
  for (let i = 0; i < K.mats.length; i += 2) K.mats[i].material = K.mats[i + 1];
  w.position.copy(K.p); w.quaternion.copy(K.q); w.scale.copy(K.s); w.visible = true;
  K.hand.add(w);
  if (K.ember && w.userData.ember) w.userData.ember.visible = true;
  u.wpnKind = K.kind; if (u.dropped === w) u.dropped = null;
}
// 組を選ぶ：掛け手が受け手の背後にいれば背後の組、ほかは向き合う組。終わりの位置が歩けない所（壁・水）になる組は選ばない。無ければ null（前の組討ちのまま）
function gtPick(army, A, B) {
  if (!MCGT || !globalThis.__mcgt || A.isPlayer || B.isPlayer) return null;
  if (A.wpn?.userData.standard || B.wpn?.userData.standard) return null;   // 幟を持つ旗持ちは、幟を振り回す事になるので前の組討ちのまま
  if (globalThis.__gtForce) return GT[globalThis.__gtForce - 1] || null;   // 確かめ用（tools/kumi_gt_shot.mjs）：組を名指しする
  const f = Math.atan2(B.pos.x - A.pos.x, B.pos.z - A.pos.z), W = army.world;
  const back = !!(army.behindOf && army.behindOf(B, A));
  const ok = GT.filter((g) => {
    if (!!g.back !== back) return false;
    if (!W.walkable) return true;
    const bx = A.pos.x + Math.sin(f) * g.d, bz = A.pos.z + Math.cos(f) * g.d, hb = g.back ? f : f + Math.PI;
    const a = gtAt(A, f, g.ae), b = gtAt({ pos: { x: bx, z: bz } }, hb, g.be);
    return W.walkable(a[0], a[1]) && W.walkable(b[0], b[1]) && W.walkable(bx, bz);
  });
  return ok.length ? ok[Math.floor(Math.random() * ok.length)] : null;
}
const KISHA_ANG = 1.1;   // 騎射の馬の向き：的の向きから右へ（＝的は馬の左前〜左横。正の向きは右回り）   // 組討ちの長さ・崩す時刻（Blender の動きの印と同じ）・同時に組む組の上限（要件書 54：2〜4組）
// 組討ちに入れる人：徒歩・本人でない・倒れていない・近景（要件書 53 の A＝近くの質の対象）
const kumiOk = (army, u) => u.alive && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed && !u.climb && !u.perch && !u.dragging && !u.kumi789 &&
  !(u.pinT > army.time) && u.camD < 40 && (u.wpnKind || u.lookWeapon) !== 'gun' && (u.wpnKind || u.lookWeapon) !== 'bow';
// K789 48 負傷：命が半分を切った者ほど手が遅い（0〜1）
const wound789 = (u) => K789 && u.maxHp > 0 && u.hp < u.maxHp * 0.5 ? Math.min(1, (0.5 - u.hp / u.maxHp) / 0.4) : 0;
// 12/04 クラウドか（kaito 長篠の続き(1)「真田信綱が背を向けて横へ歩いて行く＝ありえない。名のある将は討たれるまで背を向けない」）：
//   筋書きが討つと決めた名のある将（K708 で本物の一撃を待つ _k708Doom）は、崩れた組と一緒に背を向けて歩き去っていた（設楽原 d11 126秒：
//   「真田信綱・昌輝、討死」の札の後も二人とも生きて東へ。撃ち手から離れるので一撃も来ず、討死の札のまま野をさまよった）。
//   全戦共通：討つと決めた名のある将は逃げず、最寄りの敵（百二十m 内）へ向かって斬り込み、本物の当たりで倒れる。?k708stand=0 で前
function doomStandThink(army, u) {
  if (!doomStand(army, u)) return false;
  u.fleeing = false; u.routIn = undefined; u.lastStand = true; u.confused = 0; u.moraleFleeDir = null;
  const foe = army.nearestEnemy(u, 120, NE_FOE_LIVE);
  if (!foe) return false;
  const d = hyp(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
  u.watch = null;
  // 12/05 クラウド suwahara の持ち主：戦ごとの行き先（u.doomGoal）を持つ将は、遠い敵を追わずにその行き先へ（諏訪原の浄閑が退く本人を追って城の外 (-14,-10) へ出た）
  // 12/23 23:40 UTC クラウド 有岡の持ち主：u.doomGoalFirst を立てた将は、近くに他の敵が居ても行き先（doomGoal）を先に取る（有岡の侍大将が三十m 先の本人へ寄らず周りの味方と斬り合い続けた）
  const dg = (d >= (u.mounted ? 9 : 6) || u.doomGoalFirst) && u.doomGoal ? u.doomGoal(u, foe) : null;
  if (dg) { u.target = null; u.atk = null; u.moveTo = localPoint(army, u, u.moralePoint, dg.x, dg.z); }
  else if (d < (u.mounted ? 9 : 6)) { u.target = foe; u.moveTo = null; }
  else { u.target = null; u.atk = null; u.moveTo = localPoint(army, u, u.moralePoint, foe.pos.x, foe.pos.z); }
  u.aiT = Math.min(u.aiT ?? 0.3, 0.3);
  return true;
}
const MELEE_TEMPO = 0.75;
// 12/07 kaito K829「一人殺すのに0.3秒・1秒に5人倒せるくらいに」：兵どうし（本人が絡まない）の打ち合いの間を詰める。死んだ分の重さが空き、次の兵を立てられる。?k829=0 で前
const K210R = typeof location === 'undefined' || !/[?&]k210r=0\b/.test(location.search);
const K829 = typeof location === 'undefined' || !/[?&]k829=0\b/.test(location.search);
// 12/16 kaito「兵とか武将の攻撃スピード、モーションを今のスピードの２倍に」：足軽・武将（本人以外）の振り・突き・射る・撃つの時計（振りかぶり・振り抜き）を ATK_X 倍の速さで進め、
//   次の一撃までの間（u.cd）を 1/ATK_X に詰める。一つの数。時計の割合（当たる瞬間 at・動きの割合）は変わらず、当たりの判定は動きと同じ瞬間のまま。鉄砲の込め直しの時間は変えない。?atkx=1 で前（?atkx=3 のように数も変えられる）
const ATK_X = (() => { const m = typeof location !== 'undefined' && /[?&]atkx=([0-9.]+)/.exec(location.search); return m ? Math.max(0.5, Math.min(4, +m[1])) : 2; })();
const NPC_TEMPO = K829 ? 0.6 : 1;   // 12/08 kaito「早くしたやつの半分に」0.35→0.6   // K500：打ち合いの間の倍率（1 が 11/20 までの速さ）

// 11/18 K365：本人の足跡（1.5m ごと・八十まで・輪は切り詰める）。組が柵・門・切岸で詰まった時に、本人の通った道をたどらせる
// 後送の兵が五秒ごとに行き先へ一m 寄れているかを見る。寄れていなければ true
function stuckRear(u, now) {
  const rw = u.rearWound, d = hyp(rw.to.x - u.pos.x, rw.to.z - u.pos.z);
  if (d < 1.5) return false;
  if (rw.ct == null) { rw.ct = now + 5; rw.cd = d; return false; }
  if (now < rw.ct) return false;
  if (d > rw.cd - 1) return true;
  rw.ct = now + 5; rw.cd = d; return false;
}
function trailTick(A) {
  const P = A.playerUnit, T = A._pTrail || (A._pTrail = []);
  const l = T[T.length - 1];
  const d = l ? hyp(P.pos.x - l.x, P.pos.z - l.z) : 9;
  if (d > 10) T.length = 0;   // 筋書きで運ばれた（飛んだ）時は前の足跡を捨てる
  if (!T.length || d > 1.5) {
    // 本人が同じ所へ戻ってきたら、その間の輪は切り詰める（外で歩き回っても、門を通った足跡を押し出さない。墨俣で一度、足跡が外の足跡で埋まった）
    for (let i = T.length - 2; i >= 0; i--) if (hyp(T[i].x - P.pos.x, T[i].z - P.pos.z) < 2 && Math.abs(T[i].y - P.pos.y) < 2) { T.length = i; break; }
    T.push({ x: P.pos.x, y: P.pos.y, z: P.pos.z }); if (T.length > 80) T.shift();
  }
}
// 11/18 K365：持ち場が歩けない所（船べりの外の海・切岸の外）にある時は、本人から持ち場へ向けて歩ける一番先の所に置き直す
//   （木津川口の船の上で、縦隊の持ち場が海の上に並び、組が船べりに押し付けられて重なって止まった）。半秒ごとに一人ずつ調べる
function footHome(A, u, home) {
  const W = A.world, P = A.playerUnit;
  if (!W?.walkable || !P) return home;
  if (u._fhT > A.time && u._fhK === ((home.x * 4) | 0) * 9973 + ((home.z * 4) | 0)) return u._fh || home;
  u._fhT = A.time + 0.5; u._fhK = ((home.x * 4) | 0) * 9973 + ((home.z * 4) | 0); u._fh = null;
  if (W.walkable(home.x, home.z, P.pos.y)) return home;
  const dx = home.x - P.pos.x, dz = home.z - P.pos.z, d = hyp(dx, dz);
  if (d < 0.5) return home;
  let lx = P.pos.x, lz = P.pos.z;
  for (let k = 0.5; k < d; k += 0.5) {
    const x = P.pos.x + dx / d * k, z = P.pos.z + dz / d * k;
    if (!W.walkable(x, z, P.pos.y)) break;
    lx = x; lz = z;
  }
  u._fh = { x: lx, z: lz };
  return u._fh;
}
function trailPoint(A, u, home) {
  if (u._trailT > A.time) return u._trailP;
  u._trailT = A.time + 0.5; u._trailP = null;
  const T = A._pTrail; if (!T?.length) return null;
  // 自分に一番近い足跡より新しい足跡だけをたどる（本人の通った順に進む。古い足跡へ逆に歩かない）。
  //   門から一度外へ出て回る道（墨俣の砦の南の口）は、持ち場から一時遠ざかっても足跡の順で通す
  let near = 0, nd = Infinity;
  for (let i = 0; i < T.length; i++) { const d = hyp(T[i].x - u.pos.x, T[i].z - u.pos.z); if (d < nd) { nd = d; near = i; } }
  // 新しい足跡から古い方へ。見通せて四十 m の内の一番新しい所（調べるのは十二か所まで）。見通しは切岸の急さも数える（金ヶ崎で十三m 上の足跡へ崖を登ろうとした）
  const step = Math.max(1, Math.floor((T.length - near) / 12));
  for (let i = T.length - 1; i > near || (i === near && nd > 2); i -= step) {
    const c = T[i];
    if (hyp(c.x - u.pos.x, c.z - u.pos.z) < 40 && localClear(A, u.pos, c, true)) { u._trailP = c; break; }
  }
  return u._trailP;
}


// 旗の追従先を調べる時だけ使う。兵ごとの検索用の関数を作らない。
// 槍列（yari）は隊の厚みで持ち場の手前に詰まるので、塞がれて待つ幅を少し広げる（11/17 クラウドハ三：姉川の池田の段が行き先3〜4m手前で20秒止まった）
const JAMR = (g) => g && g.formation === 'yari' ? 3.8 : 2.6;
function standardCompanion(army, g, o) {
  for (const a of g.units) {
    if (a !== o && a.alive && !a.fleeing && !a.woundOut && !a.rearWound &&
        Math.abs(a.pos.y - o.pos.y) < 1.8 && hyp(a.pos.x - o.pos.x, a.pos.z - o.pos.z) < 6 &&
        !army.wallBetween(a.pos, -1, o.pos)) return true;
  }
  return false;
}

// 数える条件も関数も使い回す。近接中は遠景用の記録を読み書きしない。
function countNearCandidate(o, c) {
  const u = c.u, center = c.center, army = c.army;
  if (!o.alive || o.fleeing) return;
  if (c.key === 'crowd') {
    if (o.team !== u.team && o.type !== 'dummy') c.count++;
    return;
  }
  if (o === u || o.team !== u.team || o.woundOut || o.rearWound || o.target !== center) return;
  if (c.key === 'boss') {
    if (localClear(army, center.pos, o.pos)) c.count++;
  } else if (!o.dropped && army.distTo(o, center) < Math.max(1.6, Math.min(6, o.reach + 0.5)) &&
      Math.abs(o.pos.y - center.pos.y) < 1.8 && !army.wallBetween(o.pos, -1, center.pos)) c.count++;
}
// 遠い非交戦兵の人数だけを短く覚える。近接戦の割り当ては常に現状を数える。
function nearCount(army, u, key, center, radius) {
  const active = !(Math.min(u.focusD ?? u.camD, u.camD) > 30) || u.target || u.atk || u.swing || u.bind || u.charging ||
    u.hit || u.fleeing || u.group.routed || u.stagger > 0 ||
    Math.abs(u.push.x) + Math.abs(u.push.z) > 0.1 ||
    center !== u && (center.pos.x - u.pos.x) ** 2 + (center.pos.z - u.pos.z) ** 2 < 196;
  let c;
  if (!active) {
    const cache = u.nearCounts || (u.nearCounts = Object.create(null));
    c = cache[key] || (cache[key] = { until: 0, count: 0 });
    if (c.center === center && c.team === u.team && c.until > army.time &&
        (u.pos.x - c.x) ** 2 + (u.pos.z - c.z) ** 2 < 1 &&
        (center.pos.x - c.cx) ** 2 + (center.pos.z - c.cz) ** 2 < 1) return c.count;
  } else if (u.nearCounts?.[key]) u.nearCounts[key].until = 0;
  const work = army._nearCountWork || (army._nearCountWork = {});
  work.army = army; work.u = u; work.center = center; work.key = key; work.count = 0;
  army.forNear(center.pos.x, center.pos.z, radius, countNearCandidate, work);
  const count = work.count;
  work.u = work.center = null;
  if (c) {
    c.center = center; c.team = u.team; c.x = u.pos.x; c.z = u.pos.z;
    c.cx = center.pos.x; c.cz = center.pos.z;
    c.count = count; c.until = army.time + 0.2;
  }
  return count;
}
// 狙いと構えが同じ相手なら、森と煙の見通しを二重に調べない。
// 発射直前・相手の変更・一歩以上の移動は待たずに調べ直す。
function targetSees(army, u, target, fire = false) {
  const p = u.pos, q = target.pos;
  if (fire || u._seeT !== target || !(u._seeAt > army.time) ||
      (p.x - u._seeX) ** 2 + (p.z - u._seeZ) ** 2 > 1 ||
      (q.x - u._seeTX) ** 2 + (q.z - u._seeTZ) ** 2 > 1 ||
      Math.abs(p.y - u._seeY) > 0.3 || Math.abs(q.y - u._seeTY) > 0.3) {
    u._seeT = target; u._seeAt = army.time + 0.1;
    u._seeX = p.x; u._seeZ = p.z; u._seeY = p.y;
    u._seeTX = q.x; u._seeTZ = q.z; u._seeTY = q.y;
    u._seeOk = weatherSees(army.world, p, q) || u.group?.fogBlind > army.time;   // fogBlind：筋書きが霧越しに谷の灯りを撃たせる組だけ（八王子 尾根の鉄砲 ?t2one=1）。ほかの組には付かない
  }
  return u._seeOk;
}
// 束22：馬防柵（noCharge）。army.structs は多いので、noCharge を持つ物だけを1コマに一度だけ拾い直す
function nochargeFences(army) {
  const fences = army._nochargeCache || (army._nochargeCache = []);
  if (army._nochargeT === army.time) return fences;
  army._nochargeT = army.time; fences.length = 0;
  for (const s of army.structs || []) if (s.alive && !s.opened && s.noCharge && s.seg) fences.push(s);
  return fences;
}
// 防御区画の鉄砲は正面の射界を守る。組が向き直る途中も発砲しない。
function gunArcAllows(army, g, u, target) {
  // 狙いを限定する下知は、近い本人への応射や射線が塞がれた時の的替えより優先する。
  if (g.focusOnly && (!g.focus || target !== g.focus)) return false;
  if (!(g.fireArc > 0)) return true;
  if (g.gunTurnUntil > army.time) return false;
  const p = target.pos || target;
  return Math.abs(angleDiff(g.facing || 0, Math.atan2(p.x - u.pos.x, p.z - u.pos.z))) <= g.fireArc / 2;
}
// 一人へ矢玉を重ねず、ほかの射手は近い味方の兵へ狙いを分ける。
// 構え始めだけ調べる。射手の支度と弾込め、味方への一斉射は変えない。
// 撃つなの下知（g.fire === false・号令待ち）の隊でも、45 歩の内へ寄った本人には撃つ（十四8・BV 続き kaito 11/6「真田丸の前や中に一人で立っても撃ってこない」）
const K644_OLD = typeof location !== 'undefined' && /[?&]k644old\b/.test(location.search);   // 測り比べ用（前の鉄砲）
const TEPPO1205_OLD = typeof location !== 'undefined' && /[?&]teppo1205=0\b/.test(location.search);   // 測り比べ用（12/05 構えて待つ・五十m の前）
// 12/15 kaito「鉄砲の射撃が少ない」「実際の鉄砲隊から離れている」（docs/teppo_real_1215.md）：①野の鉄砲組は敵兵が約百m（九十五m）に入れば物頭の「放て」で揃えて撃ち始める
//   （前は五十m まで引きつけて黙り、寄る敵へ一斉射が一〜二度で終わっていた。五十m の外は弾が散るので当たりは少ない＝遠矢の脅し、五十m の内が本番）。
//   ②込め直しの間に刃の敵が十二m の内へ寄ったら（込めが六秒より多く残る時）、近くの味方の槍・侍の組の後ろ（敵から見て奥）へ退き、そこで込める（槍が守る）。?teppo1215=0 で前
const TEPPO1215 = !(typeof location !== 'undefined' && /[?&]teppo1215=0\b/.test(location.search));
const TEPPO1215B = TEPPO1215 && !(typeof location !== 'undefined' && /[?&]teppo1215b=0\b/.test(location.search));   // ②だけを止める測り比べ
// ②の退き先：組ごとに一秒に一度、四十五m 内の味方の徒の組（槍・侍・足軽、六人以上・崩れていない）で一番近いもの
function yariScreen(army, g) {
  if ((g._yrT ?? -9) > army.time) return g._yr;
  g._yrT = army.time + 1; g._yr = null;
  const c = g.anchor || g.units?.[0]?.pos; if (!c) return null;
  let bd = 45;
  for (const o of army.groups) {
    if (o === g || o.team !== g.team || o.isGun || o.routed || !o.units?.length || (o.count || 0) < 6 || o.isPlayerSquad) continue;
    const u0 = o.units[0]; if (!u0 || u0.mounted || u0.type === 'gun' || u0.type === 'bow' || u0.civ) continue;
    const q = o.anchor || u0.pos; const d = hyp(q.x - c.x, q.z - c.z);
    if (d < bd) { bd = d; g._yr = o; }
  }
  return g._yr;
}
const K826_OFF_T = typeof location !== 'undefined' && /[?&]k826=0\b/.test(location.search);
const K714_OLD = typeof location !== 'undefined' && /[?&]k714old\b/.test(location.search);   // 測り比べ用（K714 の前：柵の鉄砲は本人も三十m まで）
const K653_OLD = typeof location !== 'undefined' && /[?&]k653old\b/.test(location.search);   // 測り比べ用（K653 鉄砲の持ち場・近い間合い）
const K1219BPB = typeof location === 'undefined' || !/[?&]k1219bpb=0(&|$)/.test(location.search);   // 引いた後に一・五m 内へ詰められた弓は離さず脇差（12/19 伏見）
const K1212PB = typeof location === 'undefined' || !/[?&]k1212pb=0(&|$)/.test(location.search);   // 構えた後に一・五m 内へ詰められた鉄砲は放たず脇差（12/12 小牧）
const KAGE_OLD = typeof location !== 'undefined' && /[?&]kkage=old\b/.test(location.search);   // 測り比べ用（12/05 クラウドか：射線の空いた敵を十四人→三十二人まで探す前）
// K653①：鉄砲が持ち場・柵ぎわの点へ向かって一・五秒の間に〇・三m も縮まないか（柵・杭・人に阻まれて押し続けている）
function gunPostStuck(u, d, time) {
  const s = u._gpS || (u._gpS = { d: 0, t: -9, at: -9 });
  if (time - s.at > 0.6 || Math.abs(s.d - d) > 0.3) { s.d = d; s.t = time; }
  s.at = time;
  return time - s.t > 1.5;
}
// K653⑦（kaito 11/25「敵が近いと鉄砲隊が棒立ちになる。間合いがあれば撃つ」）：込め終えた筒は、敵が一・八m より遠ければ下がらずその場で放つ
//   （前は四m の内では撃てず、柵ぎわ・持ち場で下がれないと構えたまま立っていた）。込めていなければ今まで通り下がる・三歩半で刀を抜く
function gunPointBlank(u, d) {
  return !K653_OLD && u.type === 'gun' && !u.sidearm && d > 1.8 && !u.reload && u.gunAmmo !== 0 && !(u.cd > 0.3);
}
const K645_OLD = typeof location !== 'undefined' && /[?&]k645old\b/.test(location.search);
const HORSE63 = !(typeof location !== 'undefined' && /[?&]k63horse=0/.test(location.search));   // 測り比べ用（前の崩れ・隊の起こし・鉄砲）
// K644（kaito 11/23「一部隊の一斉射で相当な数の敵がバタバタ倒れるべき」）：段を組まない鉄砲組の「放て」を、四十m 四方の区ごとに一つの時計で揃える。
//   区の中の鉄砲（的のある者）の七割五分が込め終えたら（十秒で三人・十六秒で一人でも）、区の組みな同じ時に放つ。皆が同じ時に撃てば込めも同じ時に終わり、
//   次の一斉射も揃う（前は八挺の小組が別々に四発ずつ放ち、込めの間がずれたまま一斉射が平均九発だった）。数えるのは〇・二五秒に一度
function sectorGo(army, g) {
  const c = g.anchor || g.units?.[0]?.pos; if (!c) return true;
  const key = g.team * 1e6 + Math.floor(c.x / 40) * 1000 + Math.floor(c.z / 40);
  const SV = army._sectVol || (army._sectVol = new Map());
  let S = SV.get(key); if (!S) SV.set(key, S = { chk: 0, first: 0, seen: 0, go: false, until: 0 });
  const t0 = army.time;
  if (S.go && t0 < S.until) return true;
  if (S.chk > t0) return S.go;
  S.chk = t0 + 0.25; S.go = false;
  let n = 0, rdy = 0; const gs = [];
  for (const o of army.groups) {
    if (o.team !== g.team || !o.isGun || o.isPlayerSquad || o.salvoOnly || o.p7 || o.fire === false || o.routed || !o.units?.length || (o.count || 0) < 4) continue;
    const q = o.anchor || o.units[0].pos;
    if (Math.floor(q.x / 40) * 1000 + Math.floor(q.z / 40) !== key - g.team * 1e6) continue;
    gs.push(o);
    for (const u of o.units) {
      if (!u.alive || u.type !== 'gun' || u.fleeing || u.woundOut || u.sidearm || u.gunAmmo === 0 || !u.target?.alive || u.target.team === u.team) continue;
      n++; if (!u.reload && !(u.cd > 0)) rdy++;
    }
  }
  if (!n) return false;
  if (!(S.first > 0) || t0 - S.seen > 1) S.first = t0;
  S.seen = t0;
  const w = t0 - S.first;
  // K645③（kaito 11/23「一斉でなくてよい・届く敵がいる間は撃ち続ける」）：揃い待ちを短く。半分で放つ・二秒半で二人でも・五秒で一人でも放つ（前は七割五分・十秒・十六秒）
  if (rdy >= Math.max(2, Math.ceil(n * 0.5)) || w > 2.5 && rdy >= 2 || w > 5 && rdy >= 1) {
    S.go = true; S.until = t0 + 1.2; S.first = 0; S.n = (S.n || 0) + 1; S.last = rdy; S.lastN = n; S.lastW = Math.round(w * 10) / 10;
    const call = t0 + 0.8;
    for (const o of gs) if (!(o.vCall > t0 - 0.25)) { o.vCall = call; o._mvGo = true; }
  }
  if (SV.size > 400) for (const [k, v] of SV) if (t0 - v.seen > 30) SV.delete(k);
  return S.go;
}
function closeShot(army, u, t) {
  if (u.group?.focusOnly && t !== u.group.focus) return false;
  // 打って出た味方を守る城攻めでは、近い主人公にも射撃停止の下知を守る。
  const P = army.playerUnit;
  // 山中城：目の前（6m以内）まで来られた射手は、下知を待たず撃つ（87秒に2.4mで6秒立ち尽くした）
  const nearYield = army.world?.def?.strictFireYieldM > 0 && P && Math.abs(P.pos.x - u.pos.x) + Math.abs(P.pos.z - u.pos.z) < army.world.def.strictFireYieldM;
  if (army.world?.def?.strictFireOrders && u.group?.fire === false && !nearYield) return false;
  return !!t && t === P && P.alive && P.team !== u.team && Math.abs(P.pos.x - u.pos.x) + Math.abs(P.pos.z - u.pos.z) < 45;
}
// 12/08 kaito K826「柵の前にいるのに全然打たれない・城攻めは鉄砲と矢が無数に撃ち合う・鉄砲が主力の戦は全部その設定」：
//   鉄砲の戦（def.gunHeavy、無ければ 塀・柵・櫓のある戦か、本人の敵の鉄砲・弓が十二人以上の戦を十秒ごとに見る）では、
//   射手は 80m の内の見える本人を狙い、組ごとの間を詰め、構える人数を増やす。?k826=0 で前
const K826 = typeof location === 'undefined' || !/[?&]k826=0\b/.test(location.search);
// 鉄砲の戦では、隊の撃ち方の札（g.fire＝false：筋書きの「この組は今は撃たない」）があっても、本人へは撃つ（holdFire・和議は守る）
function fireOK(army, g, t) { return g.fire !== false || !!(t && t.isPlayer && !g.holdFire && !g.peaceful && gunHeavy(army)); }
export function gunHeavy(army) {
  if (!K826) return false;
  const D = army.world?.def; if (D && D.gunHeavy != null) return !!D.gunHeavy;
  if ((army._ghT ?? -99) > army.time) return !!army._gh;
  army._ghT = army.time + 10;
  const P = army.playerUnit; let n = 0, st = false;
  if (P) for (const o of army.units) { if (o.isStruct) { st = true; break; } if (o.alive && o.team !== P.team && !o.sidearm && (o.type === 'gun' || o.type === 'bow') && ++n >= 12) break; }
  return (army._gh = st || n >= 12);
}
function playerShotAllows(army, u, target, vol = false) {
  if (!target.isPlayer || u.isPlayer || u.sidearm) return true;
  if (gunHeavy(army)) {
    const close = Math.abs(target.pos.x - u.pos.x) + Math.abs(target.pos.z - u.pos.z) < 55;
    if (!(vol && close) && (u.group.playerAimAt ?? -99) + (close ? 0.5 : 0.9) > army.time) return false;
    let aiming = 0;
    for (const o of army.playerShotAimers) {
      if (o === u || !o.alive || o.team !== u.team || o.fleeing || o.group?.routed) continue;
      if ((o.atk?.ranged || o.atk?.bow) && o.atk.target === target && ++aiming >= (close ? 10 : 6)) return false;
    }
    return true;
  }
  // 45m の内まで寄った本人には、組ごとの間を詰め、構える人数も増やす（十四8「近づいたら死ぬと思うほど」）
  const close = Math.abs(target.pos.x - u.pos.x) + Math.abs(target.pos.z - u.pos.z) < 55;
  const gap = u.type === 'gun' ? (close ? 2.2 : 8) : (close ? 1 : 4);
  // 11/18 cloud-31：組頭の「放て」の一斉射（vol）は、組ごとの間で一人に絞らない。間があると二秒半の構えの後に一挺だけが鳴り、
  //   一斉射が一発になっていた（道明寺の小松山で段1の六十秒に発砲3）。同時に構えるのは四人まで（下の数え）
  if (!(vol && close) && (u.group.playerAimAt ?? -99) + gap > army.time) return false;
  let aiming = 0;
  // 全兵を射手ごとに探さず、今構えている射手だけを見る。同じコマの構えも追加する。
  for (const o of army.playerShotAimers) {
    if (o === u || !o.alive || o.team !== u.team || o.fleeing || o.group?.routed) continue;
    if ((o.atk?.ranged || o.atk?.bow) && o.atk.target === target && ++aiming >= (close ? (vol ? 4 : 6) : 2)) return false;
  }
  return true;
}
// 騎馬が馬防柵の3m内にいるか（束22）
function nearNochargeFence(army, u) {
  const fences = nochargeFences(army);
  for (let i = 0; i < fences.length; i++) if (distToSeg(u.pos.x, u.pos.z, fences[i].seg) < 3) return true;
  return false;
}

// 突っ立ちの禁止：本人の六十歩ほどの内で、足も手も数秒止まった兵（騎馬・武将・旗持ちも）は、持ち場のまわりで
// 半歩〜一歩踏み直し、敵の方へ向き直る。騎馬は馬を小さく回して落ち着かせる。持ち場（home）からは離れない。
function millTick(army, u, dt, want) {
  const P = army.playerUnit, t = u.target;
  const M = u._mill || (u._mill = { t: 0, on: 0, wait: 0.6 + (u.id % 7) * 0.18, x: 0, z: 0, y: 0, hx: u.pos.x, hz: u.pos.z, face: null });
  // 12/16 試遊の足止まり：未到着の行き先を構えで上書きすると、steer の回り込みが途切れる。
  // 構え中でも新しい行き先が離れていれば、すぐ歩きへ戻す。
  const quiet = !u.isPlayer && P && (!want || hyp(want.x - u.pos.x, want.z - u.pos.z) < 0.9) && !u.atk && !(u.swing && !u.swing.done) && !u.bind && !u.fleeing && !(u.stagger > 0) &&
    !u.reload && !u.climb && !u.downed && !u.perch && !u.duelW && !u.isStruct && !u.civ && u.type !== 'dummy' &&
    !(u.idl?.sit > 0.5) && !(u.woundRest > 0.5) && !(u.pinT > army.time) && !(army.duel && army.duel.foe === u) &&
    !u.group?.hidden && !u._crouch && !(t?.alive && !t.isStruct && hyp(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < Math.max(3, (u.reach || 2) + 1)) &&
    Math.abs(u.pos.x - P.pos.x) + Math.abs(u.pos.z - P.pos.z) < 115;   // 11/7：八十m の内の敵も固まらない（④）
  if (!quiet) { M.t = 0; M.on = 0; return null; }
  if (M.on > 0) {
    M.on -= dt;
    if (hyp(M.x - u.pos.x, M.z - u.pos.z) > 0.2) return M;
    M.on = 0;
  }
  M.t += dt;
  if (M.t < M.wait) return null;
  M.t = 0; M.wait = 0.8 + Math.random() * 1.2;
  if (hyp(M.hx - u.pos.x, M.hz - u.pos.z) > 3) { M.hx = u.pos.x; M.hz = u.pos.z; }
  // 11/5 kaito BQ「味方の兵がぐちゃぐちゃに動き回る」：足は運ばず、その場で敵へ向き直って構える（隊の並びを崩さない）
  M.x = u.pos.x; M.z = u.pos.z; M.y = u.pos.y;
  M.on = u.mounted ? 3.2 : 1.6;
  // 徒歩は敵（近くに無ければ組の向き）を見たまま足を運ぶ。騎馬は馬の向きごと変える。
  const foe = u.mounted ? null : t?.alive && !t.isStruct ? t : army.nearestEnemy(u, 40, NE_FOE_LEVEL2);
  M.face = foe ? Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z) : u.mounted ? null : (u.group?._face ?? u.group?.facing ?? u.heading);
  // 11/7 共通（一3「見える兵は必ず何かしている」・auto60 の④）：持ち場で待つ徒歩の兵も、彫像のように固まらない。
  //   持ち場（M.hx・hz）から三十cm の内で足を踏みかえ、向きも少し振る（敵を見張る・隣を見る）。隊の並びは崩さない
  // 11/20 K469（kaito「何も起きていないのに陣の兵がゴキブリのようにもじゃもじゃ動く。前へ出る時だけ動く」・11/7 の「固まらない」より新しい頼み）：
  //   待つ兵は足を運ばず、その場で敵か組の向きへ少し向き直るだけにする（三方ヶ原の測り：十秒で二〜五m その場をうろつく兵 83〜93人→27人）
  if (!u.mounted && !u.stay && M.face != null) M.face += (Math.random() - 0.5) * 0.25;
  return M;
}

// 11/18 クラウドす（高遠の見回り）：城の中で逃げ場を失い、二歩の内に敵がいるまま立ち尽くす者（三の丸の鉄砲・搦手の弓が八十秒）は、
//   三秒動けなければ脇差を抜いて目の前の敵と斬り合う（窮鼠）。八秒たつか、また走れるようになれば逃げに戻る
const K808T = typeof location === 'undefined' || !/[?&]k808=0/.test(location.search);
function cornerFight(army, u, g) {
  if (u.isPlayer || u.mounted || u.civ || g.civ || u.woundOut || u.downed || u.wpnKind === 'none') return false;
  if (u._fsT === undefined || hyp(u.pos.x - u._fsx, u.pos.z - u._fsz) > 1) { u._fsx = u.pos.x; u._fsz = u.pos.z; u._fsT = army.time; }
  // 12/08 kaito 12/04⑦「退く武田の将の真後ろに主人公がいても見向きもせず、斬ってもすり抜けて逃げる→退く兵も近い敵（主人公）には振り向いて斬りかかる」：
  //   本人が二・四m 内に来た退く兵は、六秒に一度の籤（五割・名のある将は必ず）で振り向き、六秒ほど本人と斬り合ってから又退く（全戦共通・?k808=0 で前）
  if (K808T && !(u.cornerUntil > army.time) && !(u._k808T > army.time)) {
    const P = army.playerUnit;
    if (P && P.alive && P.team !== u.team && hyp(P.pos.x - u.pos.x, P.pos.z - u.pos.z) < 2.4 && Math.abs(P.pos.y - u.pos.y) < 1.8) {
      // 12/12 クラウド 有岡の持ち主（act bot 1031：崩した『荒木久左衛門の手』の侍大将が、本人の背から二〜三m で 284〜300秒の十六秒、一太刀42を五回）：
      //   籤の間（六秒）が斬り合いの六秒と同じ時に切れ、本人が二・四m 内に居るかぎり切れ目なく振り向き直していた（逃げに戻らない）。
      //   斬り合いの六秒の後に、八秒は背を向けて退く間を取る（「六秒ほど斬り合ってから又退く」の通り）。?k808=0 で前
      u._k808T = army.time + 14;
      if ((u.name || Math.random() < 0.5) && !army.wallBetween(u.pos, -1, P.pos)) { u.cornerUntil = army.time + 6; u.cornerFoe = P; u._fsT = army.time; }
    }
  }
  if (!(u.cornerUntil > army.time) && army.time - u._fsT > 3) {
    const e = army.nearestEnemy(u, 2.5, NE_FOE_CLOSE_OPEN);
    if (e) { u.cornerUntil = army.time + 8; u.cornerFoe = e; u._fsT = army.time; }
  }
  if (u.cornerUntil > army.time && u.cornerFoe?.alive && !u.cornerFoe.fleeing) {
    if ((u.type === 'gun' || u.type === 'bow') && !u.sidearm) army.drawSidearm(u);
    u.target = u.cornerFoe; u.watch = null; u.moveTo = null; u.charging = false;
    return true;
  }
  u.cornerFoe = null;
  return false;
}

// Army の手法（units.js の class Army に足す）
// 名のある敵を囲む時の、組頭（本人）の側から見た回り込みの角（本人の正面は空け、左右・斜め後ろ・真後ろへ）
const RING_OFF = [-1.9, -0.95, 0.95, 1.9, Math.PI];
// 12/30 b7：塀の向こうの敵を的に持ったまま塀で足が止まる（前は天王寺だけの直し b_tennoji k1212wa・k1224wa）を全戦の一か所で。
//   一秒に一度だけ見て、六秒続けて動かなければその的を十五秒外す（拾い直しは crowdOk が弾く）。槍・刀の者だけ。塀の内で槍を出す守り（wallGuard）・梯子・一騎討ちは除く。?k1756wt=0 で前
const K1756WT = !/[?&]k1756wt=0(&|$)/.test(globalThis.location?.search || '');
function wallStare(A, u) {
  u._wtT = A.time + 1;
  const t = u.target;
  if (!t || !t.pos || t.isStruct || t.isPlayer || u.isPlayer || u.fleeing || u.climb || u.perch || u.downed || u.duelW || u.group?.wallGuard || u.type === 'gun' || u.type === 'bow') { u._wtN = 0; return; }
  const still = Math.abs(u.pos.x - u._wtX) < 0.4 && Math.abs(u.pos.z - u._wtZ) < 0.4;
  u._wtX = u.pos.x; u._wtZ = u.pos.z;
  if (!still || hyp(t.pos.x - u.pos.x, t.pos.z - u.pos.z) <= 4 || !A.wallBetween(u.pos, -1, t.pos)) { u._wtN = 0; return; }
  if ((u._wtN = (u._wtN || 0) + 1) >= 6) { u.crowdSkip = t; u.crowdSkipT = A.time + 15; u.target = null; u.atk = null; u.moveTo = null; u.aiT = 0; u._wtN = 0; }
}

export const ArmyThink = {
  // 01/01 iMac JPjoy 六十六本目（K0101TF・紙 docs/specs/k0101_inaba_tomo2.md）：本人の足跡（自分の組の付き方が使う物・1.5m ごと・八十点まで）を戦の側へ渡す口。
  //   戦が本人の供を足跡の上（画面の外）に立てる時に使う。呼ぶたびに一点 足すだけ（新しい配列は作らない）
  playerTrail() { if (this.playerUnit?.alive) trailTick(this); return this._pTrail || null; },

  // 振り始める時だけ周りを調べる。横に味方・塀があれば長い槍を払わず、狭い所は突きと石突きで押し返す
  meleeKind(u, t, d) {
    const w = u.wpnKind || u.lookWeapon, g = u.group, r = Math.random();
    if (w === 'sword') {
      let kind = r < 0.32 ? 'kesa' : r < 0.56 ? 'gyaku' : r < 0.8 ? 'yoko' : 'tsuki';
      if (kind === u.lastMeleeKind) kind = kind === 'kesa' ? 'gyaku' : kind === 'gyaku' ? 'yoko' : kind === 'yoko' ? 'tsuki' : 'kesa';
      // K789 10・43・49 横の大振りは乱戦で選ばない：脇（横へ二m 内）に味方が居る・塀や柵のそば・曲輪の内では、突きか袈裟に替える
      if (K789 && kind === 'yoko' && !u.isPlayer && !u.mounted) {
        let tight = !!(g && g.interiorHold) || !!u.perch;
        if (!tight) {
          const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
          this.forNear(u.pos.x, u.pos.z, 2.2, (o) => {
            if (tight || o === u || !o.alive || o.team !== u.team) return;
            const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z;
            if (Math.abs(dx * fx + dz * fz) < 1.2 && Math.abs(dx * fz - dz * fx) < 2) tight = true;
          });
        }
        if (!tight) for (const s of this.structs) if (s.alive && !s.opened && s.seg && distToSeg(u.pos.x, u.pos.z, s.seg) < 2.2) { tight = true; break; }
        if (tight) kind = d < 1.3 || r < 0.65 ? 'tsuki' : 'kesa';
      }
      return kind;
    }
    if (w !== 'spear') return w === 'gun' || w === 'bow' ? 'butt' : 'thrust';
    if (u.mounted || t.isStruct) return 'thrust';
    const back = g && (g.formation === 'line' || g.formation === 'yari') && u.aiRow > 0;
    // 『雑兵物語』（槍担ぎ小頭の語り）：人数の揃った合戦では、長柄は穂先の拍子を揃えて上から打ち、突かない。
    //   前列の長柄は叩きを主にし（打ち下ろしの時は隊の拍子に合わせる＝下の atk）、後ろの列と短い槍は突きのまま。
    const kumiSlam = (g.formation === 'line' || g.formation === 'yari') && longYari(u) && !back && !t.mounted && d >= 1.25;
    if ((g.formation === 'line' || g.formation === 'yari') && !longYari(t) && d >= 1.25 && !kumiSlam) return 'thrust';
    const matching = longYari(u) && longYari(t) && !back && d >= 1.5;
    let sweep = !back, slam = !back;
    const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
    this.forNear(u.pos.x, u.pos.z, 2.8, (o) => {
      if (o === u || !o.alive || o.team !== u.team) return;
      const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z;
      if (dx * dx + dz * dz > 7.84) return;
      const along = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
      if (Math.abs(along) < 1.8 && side > 0.35) sweep = false;
      // 叩き槍は手元を上げて縦に振る。後列がいるだけでは禁じず、すぐ背の手元が重なる時だけ避ける。
      if (along < 0 && along > (matching ? -0.8 : -1.6) && side < 0.8) slam = false;
    });
    // 柵と塀のそばも大振りを避ける（形や材質は増やさない）
    if (sweep || slam) for (const s of this.structs) {
      if (s.alive && !s.opened && s.seg && distToSeg(u.pos.x, u.pos.z, s.seg) < 2.4) { sweep = slam = false; break; }
    }
    const close = d < 1.25;
    if (matching && slam) return r < 0.88 ? 'slam' : 'thrust';
    if (kumiSlam) return slam && r < 0.8 ? 'slam' : 'thrust';
    let kind = close ? 'butt' : r < 0.55 && slam ? 'slam' : r < 0.72 && sweep ? 'sweep' : 'thrust';
    // 同じ技を続けず、列の後ろでは突きを保つ。使える技が一つの時は無理に振り回さない
    if (kind === u.lastMeleeKind) {
      if (close) kind = 'thrust';
      else if (kind !== 'thrust') kind = 'thrust';
      else if (slam) kind = 'slam';
      else if (sweep) kind = 'sweep';
    }
    return kind;
  },

  think(u) {
    if (this.budgetThinking) { this.thinkWork.add(u); return; }
    this.thinkNow(u);
  },

  thinkNow(u) {
    if (u.coopUntil > this.time) return;   // K316⑤：二人目の携帯が受け持つ相棒の兵は、動かしている間（3秒）兵の判断を休む（coop_phone.js）
    // 11/18 クラウド k365-26（見回り・野田福島の act bot で退く下知の兵が討たれて去った相手を六度狙い続けた）：倒れた相手の狙いは考える前に外す
    if (u.target && u.target.alive === false && !u.target.isStruct) { u.target = null; u.atk = null; }
    this.thinkBody(u);
    if (K1756WT && u.target && this.time >= (u._wtT || 0)) wallStare(this, u);
    if (F93 && u.name && u.group?._f93) f93Leash(this, u, u.group);   // F93：名のある将は自分の隊の前の列の中まで（K468）
    if (F93 && !u.target && !u.watch && u.group?._f93) u.watch = f93Watch(u, u.group);   // F93 ?f93=1：考えの出口（全部の枝の後）で、戦いの段の待つ兵に見張る相手を付ける（途中の枝が毎回消していた）
    if (T14 && !u.target && u.group?._f93) t14Rush(this, u, u.group);   // K1226p ?t14=1（t14_hisshi.js）
    // 12/12 クラウド 関ヶ原の持ち主（act bot 携帯 関ヶ原 3本に3本「崩れた部隊が、また戦っている」237〜269秒・号令 flee の組）：崩れた組の兵は背を向けるまで（army_groups.js routStep の routIn の間）
    //   斬りかからない決まりなのに、ここで相手を拾い直し、routStep が次のコマで外すまで一コマずつ斬りかかっていた。背を向ける前の兵は考えた後に相手を外す（全戦共通・?k1212rt=0 で前）
    if (!RT1212_OFF && u.routIn !== undefined && !u.fleeing && !u.isPlayer && !u.lastStand && u.group?.routed && (u.target || u.atk)) { u.target = null; u.atk = null; }
    // 11/17 クラウドら（野田福島の act bot・33回）：考えた後に倒れた・去った相手を新しく狙いに入れた物も、その場で外す
    if (u.target && (u.target.alive === false || u.target.gone) && !u.target.isStruct && !u.target.isPlayer) { u.target = null; u.atk = null; }
    // 大将（taisho_guard.js の u.oTaisho）：足軽と斬り合わない。間近の敵だけ払い、あとは組の持ち場の少し後ろに構える（kaito_play O）
    // 12/5 クラウドわ（kaito 宇佐山⑦）：大名（isLord）・総大将（isTaisho）でない味方の名のある将（森可成・織田信治など。taisho_guard.js が oTaisho を付ける）は、
    //   狙いを消して列の後ろへ下げない（2.2m より遠い敵を狙うたびに消され、宇佐山の描かず 360秒で森可成・信治の斬りかかり 0 回だった）
    const frontU = !TOFF_FRONT && !u.isLord && !u.isTaisho;
    if (u.oTaisho && !frontU && u.alive && !u.fleeing && u.target && !u.target.isStruct && !(u.duelW || u === this.duel?.foe) &&
      hyp(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > (u.mounted ? 2.8 : 2.2)) {
      const g = u.group, f = g.forward(), s = g.slotPos(u.slot, g.initial);
      u.target = null; u.atk = null; u.watch = null;
      const back = u.isLord ? 2.5 : 6;   // 与力の将は隊の列の後ろ（足軽の群れの中に立たない）
      u.moveTo = localPoint(this, u, u.moralePoint, s.x - f.x * back, s.z - f.z * back);
    } else if (u.oTaisho && !frontU && u.alive && !u.fleeing && u.target && !u.target.isStruct && !u.target.isPlayer && !(u.duelW || u === this.duel?.foe) && this.lordCovered(u)) {
      // 間近でも、そばに旗本が二人いれば大将は打ち合わず、敵から一歩下がって旗本に任せる（o_all60_1102）
      const t = u.target, dx = u.pos.x - t.pos.x, dz = u.pos.z - t.pos.z, d = hyp(dx, dz) || 1;
      u.target = null; u.atk = null; u.watch = null;
      u.moveTo = localPoint(this, u, u.moralePoint, u.pos.x + dx / d * 3, u.pos.z + dz / d * 3);
    }
  },

  // 大将のそば 6m に、戦える味方（旗本・同じ組）が二人いるか
  lordCovered(u) {
    let n = 0;
    for (const list of [u.oGuardG?.units, u.group?.units]) {
      if (!list) continue;
      for (const o of list) {
        if (o === u || !o.alive || o.fleeing || o.isPlayer) continue;
        if (Math.abs(o.pos.x - u.pos.x) < 6 && Math.abs(o.pos.z - u.pos.z) < 6 && ++n >= 2) return true;
      }
    }
    return false;
  },

  thinkBody(u) {
    const g = u.group;
    u.pressBack = null; u.combatRetreat = false;
    if (this.duel && (u.duelW || u === this.duel.foe) && !u.fleeing && !g.routed) {
      // 11/18 K365：見物の輪の者も、輪の外から来た敵が間近（3.5m）に来たら輪を抜けて迎える（本能寺で組の兵が鉄砲・侍に二m まで寄られても棒立ちだった）。一騎打ちの本人は数えない（敵の輪が本人へ斬りかからない）
      if (u.duelW && u !== this.duel.foe) {
        const D = this.duel, intr = this.nearestEnemy(u, 3.5, (o) => !o.duelW && o !== D.foe && !o.isPlayer && !o.fleeing && !o.noTarget && !o.isStruct && !this.wallBetween(u.pos, -1, o.pos));
        if (intr) {
          u.duelW = false;
          const w = D.ring?.find((r) => r.unit === u);
          if (w) u.noTarget = w.noTarget;
          u.target = intr; u.watch = null; return;
        }
      }
      u.target = u === this.duel.foe ? this.playerUnit : null;
      u.watch = null; return;
    }
    moraleThink(this, u);
    desperateThink(this, u);
    if (doomStandThink(this, u)) return;   // 討つと決めた名のある将は背を向けない（上の DOOM_STAND）
    if (F93 && u.name && u.group._f93 && f93Busho(this, u, u.group, !!UX(u)._shiniRear)) return;   // F93 ?f93=1：戦いの段の名のある将は前の列で斬り込むか采配（f93_hisshi.js）   // F93 ?f93=1：戦いの段の名のある将は前の列で斬り込むか采配（f93_hisshi.js）
    if (UX(u)._huGo && huThink(this, u)) return;   // 12/23 K1352：寄せの網に掛かった兵は相手へ（hei_ugoki_1223.js）
    // 守り手も攻め手も、射手は近づいた本人を狙って激しく撃つ（十四8・BV kaito 11/6「近づいたら『死ぬ』と思うほど撃ってくる」）。
    //   45m の内の鉄砲・弓は、一秒半ごとに十人に七人ほどが本人へ筒を向ける（塀に隠れて見えない時・逃げ・伏せの隊は除く）
    {
      const PP = this.playerUnit;
      if (PP && PP.alive && PP.team !== u.team && !PP.noTarget && !PP.invuln && !duelHush(this) && (u.type === 'gun' || u.type === 'bow') && !u.sidearm &&
          !u.fleeing && !g.routed && !g.hidden && !g.ambush && !g.peaceful && !g.civ && !g.people && !g.focusOnly && !u.civ && !u.noTarget && !u.mounted &&
          (fireOK(this, g, PP) || closeShot(this, u, PP)) && !(u.atk && u.atk.target !== PP) && u.target !== PP && !(u._pAimT > this.time)) {
        u._pAimT = this.time + 1.5;
        const dp = hyp(PP.pos.x - u.pos.x, PP.pos.z - u.pos.z);
        const gh = gunHeavy(this);
        if (dp < (gh ? 80 : Math.min(45, (u.range || 40) * 0.95)) && dp > 1 && (gh || (u.id % 10) < 7 || dp < 4) &&   // 11/18 クラウドを：三割の射手は遊び手を狙わず、すぐそば(4m内)で6秒立つ★（山崎786秒・高遠）→近くでは全員狙う
           Math.abs(PP.pos.y - u.pos.y) < 12 && (dp < 35 || weatherSees(this.world, u.pos, PP.pos)) && !this.hiddenBehind(u, PP)) {
          u.target = PP; u.watch = null; u.moveTo = null; return;
        }
      }
    }
    // 自分の組も、今の陣形と持ち場で前列・後列を決める。
    const ranked = !g.marching && (g.formation === 'line' || g.formation === 'yari');
    const cols = ranked ? g.layout(g.initial).cols : Math.max(1, g._stepCols || g.initial);
    u.aiRow = ranked ? Math.floor(u.slot / cols) : 0;
    // 槍の横の持ち場は判断の時に求め、毎コマの持ち場作成を増やさない。
    u.meleeSide = -(u.slot % cols - (cols - 1) / 2) * g.spacing;
    u.row = g.formation === 'yari' ? u.aiRow : 0;
    // 深手の無名兵は本陣の外へ後送。追いつかれれば身を守る（無敵にはしない）。
    if (u.rearWound) {
      if (u.fleeing || g.routed || u.rearWound.t <= this.time) u.rearWound = null;
      // 11/29 K582 手取川：後送の行き先へ五秒で一m も寄れない（味方の列に押し戻されその場で行き来）なら後送を解き、組へ戻す
      else if (stuckRear(u, this.time)) u.rearWound = null;
      else {
        const near = this.nearestEnemy(u, 1.8, NE_OPEN);
        u.target = near; u.watch = null;
        u.moveTo = u.rearWound.to;
        if (!near) u.atk = null;
        return;
      }
    }
    // 11/20 K468（kaito「武将は単騎で前に出ない。隊の中・馬に乗る」全戦）：旗本が討たれて隊に二人も残らない名のある将は、
    //   一人で陣の前に立たず、近くの味方の隊（八人より多い）の後ろへ入る（三方ヶ原の内藤・馬場・勝頼が一人で野に残った）。手傷で控える将も、守る旗本がいなければ同じ所へ退く。筋書きの動き（path・move・退き）は除く
    if (!TOFF && u.name && u.type === 'busho' && !u.isPlayer && !u.isTaisho && !g.isPlayerSquad && !u.fleeing && !g.routed && !g.hidden && !g.ambush && !g.stay &&
      !g.march && !g.marching && !g.civ && !g.noLone && g.order !== 'path' && g.order !== 'move' && g.order !== 'retreat' && !u.climb && !u.perch) {
      if (!(u._loneT > this.time)) {
        u._loneT = this.time + 2; u._loneTo = null;
        if (g.count <= 3) {
          let best = null, bd = 150;
          for (const h of this.groups) {
            if (h === g || h.team !== u.team || h.routed || h.isPlayerSquad || h.civ || h.hidden || h.ambush || (h.count ?? 0) < 8) continue;
            const c = h.center(), d = hyp(c.x - u.pos.x, c.z - u.pos.z);
            if (d < bd) { bd = d; best = h; }
          }
          if (best) { const c = best.center(), f = best.forward(); u._loneTo = { x: c.x - f.x * 6, z: c.z - f.z * 6 }; }
          // 12/05 kaito2 毎時 K459（姉川の描かずの数え：味方の本物の隊が近くに無い家康が、六十m 内に敵もいないのに四十m 後ろの一所へ向かい、
          //   着けずに本陣で二秒ごとに一〜四m 足踏みし続けた）：六十m 内に敵がいない間は退かず、その場で控える
          else if (!u._loneHome && !this.nearestEnemy(u, 60, NE_FOE_STAND)) u._loneTo = null;
          else {
            // 近くに味方の本物の隊が無い（大軍は遠景の絵）：敵から離れて四十m 後ろの一所へ退き、そこで控える
            if (!u._loneHome) {
              let dx = g.fleeDir?.x, dz = g.fleeDir?.z;
              if (!(hyp(dx || 0, dz || 0) > 0.1)) { const e = this.nearestEnemy(u, 60, NE_FOE); if (e) { dx = u.pos.x - e.pos.x; dz = u.pos.z - e.pos.z; } else { const f = g.forward(); dx = -f.x; dz = -f.z; } }
              const dl = hyp(dx, dz) || 1, lim = (this.world.def.moveLim || 176) - 4;
              u._loneHome = { x: Math.max(-lim, Math.min(lim, u.pos.x + dx / dl * 40)), z: Math.max(-lim, Math.min(lim, u.pos.z + dz / dl * 40)) };
            }
            u._loneTo = u._loneHome;
          }
        } else u._loneHome = null;
      }
      const PP = this.playerUnit;
      // 11/21 K582 岩石城：筋書きが将の行き先を握る間（u.officerHold・officer.js）は K468 の退きで引き戻さない（熊井が北の外へ退き、本丸の本人へ来ず時切れ）
      if (u._loneTo && !u.officerHold && (u.woundOut || !(PP && PP.alive && PP.team !== u.team && hyp(PP.pos.x - u.pos.x, PP.pos.z - u.pos.z) < 8))) {
        const close = u.woundOut ? null : this.nearestEnemy(u, 2.5, NE_STAND_OPEN);
        u.target = close || null; u.watch = null; if (!close) { u.atk = null; u.charging = false; }
        u.moveTo = localPoint(this, u, u.moralePoint, u._loneTo.x, u._loneTo.z);
        return;
      }
    }
    // 手傷を負った武将：退いている間も、退いた後も戦わない（隊の奥に控える）。筋書きが invuln を解いたら元に戻す
    // 11/20 K468（kaito「武将の HP が刺しても減らない」）：史実で生き延びる将（mustLive）も手傷の後は退いて控える。
    //   前は invuln だけを見て mustLive の woundOut をすぐ解き、命の下限（35％）のまま前で斬り合い続けた（三方ヶ原の内藤・馬場が徒で一人、命28％のまま百秒）
    if (u.woundOut) {
      if (!u.invuln && !u.mustLive) { u.woundOut = null; u.noTarget = false; }
      else if (!u.fleeing && !g.routed) {
        u.target = null; u.atk = null; u.watch = null;
        if (u.woundOut.t > this.time || u.woundOut.stay) u.moveTo = u.woundOut.to;
        else { const f = g.forward(), s = g.slotPos(u.slot, g.initial); u.moveTo = localPoint(this, u, u.moralePoint, s.x - f.x * 10, s.z - f.z * 10); }
        return;
      }
    }
    // 旗本：手傷の武将の前に割って入り、打った者を迎える
    if (u.cover) {
      if (u.cover.t > this.time && !u.fleeing && (!g.routed || u.cover.duel)) {   // duel：名乗って本人へ来る将（shitaragahara/saigo.js）は崩れた隊に引かれない
        // 12/12 17:40 UTC クラウド 設楽原の持ち主（K582・破れ目の山県が本人へ来ない）：名乗った将（duel）が二m半の内の味方の足軽と斬り合い続け、
        //   本人の八m へ入らないまま名乗りの三十秒が切れていた。duel の将は本人だけを相手にし、ほかの敵は払わず本人へ歩く（?k1212dw=0 で前）
        const pl = u.cover.duel && !DW_OFF ? this.playerUnit : null;
        u.target = pl ? (pl.alive && Math.hypot(pl.pos.x - u.pos.x, pl.pos.z - u.pos.z) < 2.6 ? pl : null) : this.nearestEnemy(u, 2.6, NE_OPEN);
        u.watch = null;
        if (!u.target) { u.atk = null; u.moveTo = u.cover; }
        return;
      }
      u.cover = null;
    }
    // 手傷の武将に肩を貸して退く旗本：武将の左右 0.6m に付いて歩く（間近の敵だけは払う）。武将が退き終えれば元の持ち場へ
    if (u.escort) {
      const w = u.escort.u;
      const wound = w.woundOut || w.rearWound;
      if (w.alive && wound && wound.t > this.time && !u.fleeing && !w.fleeing && !g.routed) {
        const near = this.nearestEnemy(u, 1.8, NE_OPEN);
        if (near) { u.target = near; return; }
        const rx = Math.cos(w.heading), rz = -Math.sin(w.heading);
        u.target = null; u.atk = null; u.watch = null; u.confused = 0;
        u.moveTo = localPoint(this, u, u.moralePoint, w.pos.x + rx * 0.62 * u.escort.s, w.pos.z + rz * 0.62 * u.escort.s);
        u.aiT = Math.min(u.aiT, 0.12);
        return;
      }
      u.escort = null;
    }
    // 逃げる者は戦わない（混乱・一呼吸・深手の下がりより先に見る。崩れた隊がまた斬りかかって見えないように）
    if (u.fleeing) {
      if (cornerFight(this, u, g)) return;
      u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null; u.charging = false; u.confused = 0;
      if (u.loopP) this.freeSama(u);
      if (u.squadRallyTo && !g.routed) {
        u.moveTo = localPoint(this, u, u.moralePoint, u.squadRallyTo.x, u.squadRallyTo.z);
        return;
      }
      // 塀の内外に分かれた兵には、その兵の退路を優先する。
      const retreatPath = u.fleePath || g.fleePath;
      if (retreatPath?.length) {
        let i = u.fleePathIdx || 0;
        const path = retreatPath;
        while (i < path.length - 1 && hyp(u.pos.x - path[i][0], u.pos.z - path[i][1]) < 3) i++;
        u.fleePathIdx = i;
        let x = path[i][0], z = path[i][1];
        // 指定した戦だけ、道幅の内で退路を半歩ずらす。毎回の乱数や行き先の作り直しはしない。
        const spread = this.world.def.fleePathSpread || 0;
        if (spread && path.length > 1) {
          const a = path[Math.max(0, i - 1)], b = path[i || 1];
          const dx = b[0] - a[0], dz = b[1] - a[1];
          const offset = ((u.id * 0.61803398875) % 1 - 0.5) * 2 * spread / Math.max(0.01, hyp(dx, dz));
          x += dz * offset; z -= dx * offset;
        }
        u.moveTo = localPoint(this, u, u.moralePoint, x, z);
        return;
      }
      const f = u.moraleFleeDir || g.fleeDir;
      // 逃げる向きは兵ごとに ±14° ほど違うが、走っている間は変えない（重ならないが、隊としてまとまって退く。散って他の隊と混ざらないように幅を狭めた）
      const a = ((u.id * 0.618) % 1 - 0.5) * 0.49, ca = Math.cos(a), sa = Math.sin(a);
      const ox = f.x * ca - f.z * sa, oz = f.z * ca + f.x * sa;
      const q = u.moralePoint;
      let fx = ox, fz = oz;
      // 逃げる先に塀があれば、横へ振って壁沿いに抜ける（11/18 キ五：小谷の逃げる足軽が塀の前で20秒止まった）
      if (this.wallBetween(u.pos, -1, { x: u.pos.x + ox * 4, z: u.pos.z + oz * 4, y: u.pos.y })) {
        const side = (u.id & 1) ? 1 : -1;
        for (const ang of [0.9 * side, -0.9 * side, 1.6 * side, -1.6 * side]) {
          const c = Math.cos(ang), s2 = Math.sin(ang), tx = ox * c - oz * s2, tz = oz * c + ox * s2;
          if (!this.wallBetween(u.pos, -1, { x: u.pos.x + tx * 4, z: u.pos.z + tz * 4, y: u.pos.y })) { fx = tx; fz = tz; break; }
        }
      }
      // 逃げる先が坂・崖・人垣で塞がり三秒動けない時は、逃げる向きを横へ九十度振る（11/18 cloud-21：八王子426秒、退く味方の侍が (70,4) で20秒止まった）
      const fs = u._fleeSt || (u._fleeSt = { x: u.pos.x, z: u.pos.z, t: this.time });
      if (hyp(u.pos.x - fs.x, u.pos.z - fs.z) > 0.6) { fs.x = u.pos.x; fs.z = u.pos.z; fs.t = this.time; }
      else if (this.time - fs.t > 3) { const sd = (u.id & 1) ? 1 : -1; u.moraleFleeDir = { x: -fz * sd, z: fx * sd }; fs.t = this.time; fx = u.moraleFleeDir.x; fz = u.moraleFleeDir.z; }
      localPoint(this, u, q, u.pos.x + fx * 4, u.pos.z + fz * 4);
      u.moveTo = q;
      return;
    }
    // 崩れた隊で、まだ背を向けていない者（ほつれの遅れの間）：斬りかからず、前を向いたまま後ずさる
    if (g.routed) {
      if (cornerFight(this, u, g)) return;
      u.target = null; u.atk = null; u.swing = null; u.bind = null; u.watch = null; u.charging = false;
      const q = u.moralePoint;
      q.x = u.pos.x - Math.sin(g.facing) * 2; q.z = u.pos.z - Math.cos(g.facing) * 2;
      u.moveTo = q;
      return;
    }
    // 浅瀬を渡る将と、実際に肩を並べる旗本。深みへ近道せず歩いて渡る。
    if (u.fordEscort?.active) {
      const e = u.fordEscort;
      const close = this.nearestEnemy(u, 1.8, NE_OPEN);
      u.target = close || null; u.watch = null;
      if (!close) {
        const home = g.slotPos(u.slot, g.initial);
        e.at.x = 2 + (e.lord?.alive ? e.side * 0.7 : 0);
        e.at.z = e.lord?.alive && hyp(u.pos.x - e.lord.pos.x, u.pos.z - e.lord.pos.z) < 6 ? e.lord.pos.z - 0.8 : home.z;
        u.atk = null; u.moveTo = e.nudgeUntil > this.time && e.nudge ? e.nudge : e.at;   // 詰まった将の一度のよけ（b_tedorigawa.js）
      }
      return;
    }
    // 退き道を持つ列は、手の届く追手だけ支え、遠い敵へ戻らない。
    if (g.retreatOnly && g.order === 'path') {
      let close = this.nearestEnemy(u, g.retreatReach ?? 1.8, NE_OPEN);
      // 12/24 クラウド 信貴山の持ち主：退く列が本人の三歩横を素通りし六秒なにもしなかった（act bot 0755 242秒★）。
      //   組に retreatPlayerReach がある時だけ、その内の本人（塀を挟まない）にだけ向き直る。味方の兵には向かない（今までの間合いはそのまま）
      const rpr = g.retreatPlayerReach ?? (ATARU && !u.name && u.type !== 'busho' && !u.civ ? ATARU_REACH : 0);
      if (!close && rpr > 0) {
        const P = this.playerUnit;
        if (P?.alive && P.team !== u.team && !P.noTarget && Math.hypot(P.pos.x - u.pos.x, P.pos.z - u.pos.z) < rpr &&
          Math.abs(P.pos.y - u.pos.y) < 2 && !this.wallBetween?.(u.pos, -1, P.pos)) close = P;
      }
      u.target = close || null; u.watch = null;
      if (!close) {
        u.atk = null; u.swing = null;
        const at = g.slotPos(u.slot, g.initial);
        u.moveTo = localPoint(this, u, u.moralePoint, at.x, at.z);
      }
      return;
    }
    // 倒れた馬の下敷き（horseShot）：抜け出すまで何もできない
    if (u.pinT > this.time || u.downed) { u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null; return; }
    // 12/31 クラウド 関ヶ原 K1227TO：斬り合わず歩かせている組（noEngage）の、狙えない兵（noTarget）は、付けた狙いを毎コマ消される（下の「狙えない敵兵は打ち込まない」）。
    //   だから下のどの枝でも、狙いを付けて行き先を消して終わると立ち尽くす（五m の内の味方へ寄る枝・的の六十m 内の枝。元気な五人が百三十秒）。枝ごとに塞がず、ここで狙わずに的へ歩かせる。?k1227to=0 で前
    if (K1227TO && u.noTarget && g.noEngage && g.order === 'attack' && g.focus?.alive && !g.focus.isStruct && !g.focus.noTarget && g.focus.team !== u.team) {
      const fp = this.targetPoint(g.focus, u, u._focusPoint || (u._focusPoint = { x: 0, z: 0 })), q = u.moralePoint;
      u.target = null; u.atk = null; u.watch = null;
      q.x = fp.x; q.z = fp.z;
      const via = this.doorVia && !u.mounted ? this.viaDoor(u, q) : null;
      if (via) { q.x = via.x; q.z = via.z; }
      u.moveTo = q;
      return;
    }
    // 主を守る配下：主に斬りかかる敵を先に討ち、主の相手へ加勢し、そばの敵へ自分から掛かる。手が空けば主の身の回りに立つ（army_retinue.js）
    if ((g.isPlayerSquad || g.isTomo) && retinueThink(this, u)) return;
    // 敵の名のある将も、六歩の内に来た本人には向き直って斬りかかる（十四8・BV kaito 11/6「信繁が真後ろにいても攻めてこない」）
    {
      const PP = this.playerUnit;
      // 11/18 K365（kaito「何もしないで突っ立つ将がいる・敵がもっと本人を攻めて」全戦）：史実で生き延びる将（mustLive）も間近の本人へは打ち掛かる。
      //   討たれはしない（手傷で退く）。本人への一太刀は army_combat の生き延びる将の上限で削りすぎない。寄る間合いを六→八歩に
      if (u.name && u.type === 'busho' && PP && PP.alive && PP.team !== u.team && !PP.noTarget && !PP.invuln && !this.duel && !u.fleeing && !u.woundOut && !u.noTarget && !u.civ &&
          !g.peaceful && !g.hidden && !g.ambush &&
          !u.isCourier && u.target !== PP && Math.abs(PP.pos.y - u.pos.y) < 1.8 && hyp(PP.pos.x - u.pos.x, PP.pos.z - u.pos.z) < 8 &&
          !this.wallBetween(u.pos, u.team, PP.pos)) {
        u._crouch = false; u.target = PP; u.watch = null; u.moveTo = null; return;
      }
      // 名のある敵将は、十六歩の内に来た本人へ自ら馬（足）を向けて挑み、一騎打ちになる（十八の3・BZ「薄田兼相が攻めてこない」）。
      //   総大将・本陣の守り・伏せ・持ち場に留まる隊・使番は除く。挑むのは一度に一人（一番近い将）
      const ch = this._challenger;
      if (ch && (!PP || !ch.alive || ch.fleeing || ch.team === PP.team || hyp(PP.pos.x - ch.pos.x, PP.pos.z - ch.pos.z) > 22)) this._challenger = null;
      //   11/18 K365：生き延びる将（mustLive）も挑む（討たれず手傷で退く。一太刀は army_combat で本人の命の二割まで）
      if (u.name && u.type === 'busho' && PP && PP.alive && PP.team !== u.team && !PP.noTarget && !PP.invuln && !this.duel && !u.fleeing && !u.woundOut && !u.noTarget && !u.civ &&
          !u.isCourier && !u.isTaisho && !g.guardOn && !g.stay && !g.hidden && !g.ambush && !g.peaceful && g.order !== 'retreat' && g.order !== 'flee' && g.order !== 'path' &&
          (u.hp >= u.maxHp * 0.45 || u.lastStand) && (!this._challenger || this._challenger === u) && Math.abs(PP.pos.y - u.pos.y) < 1.8 &&
          hyp(PP.pos.x - u.pos.x, PP.pos.z - u.pos.z) < 16 && !this.wallBetween(u.pos, u.team, PP.pos)) {
        this._challenger = u;
        u._crouch = false; u.target = PP; u.watch = null; u.moveTo = null; return;
      }
    }
    // 間の寄せ（foe_lull.js）：本人のまわりが二十秒空いた時に近い組から呼んだ三人は、本人へ向かう
    if (foeLullStep(this, u)) return;
    // 合図を聞き分ける間は、前の歩みと持ち場を保つ。目の前の敵には応戦する。
    if (signalWait(this, g, u)) {
      const close = this.nearestEnemy(u, Math.max(1.8, Math.min(u.reach, 3)), NE_OPEN_TEAM);
      if (close) u.target = close;
      else if (u.target && (!u.target.alive || g.signalFrom === 'hold' || g.signalFrom === 'yari')) u.target = null;
      u.aiT = Math.min(u.aiT, 0.08);
      return;
    }
    // 敵は本人を多く狙う（kaito 10/31）：手の届く間合い（playerReach）に本人がいれば、近くの味方より本人を選ぶ。
    //   選ぶ数は playerPullMax まで。一度に斬りかかるのは player_pressure の playerAtkMax 人までで、残りは周りで順を待つ。
    {
      const PP = this.playerUnit;
      if (PP && PP.alive && PP.team !== u.team && !PP.noTarget && (!PP.invuln || PP.allyOk) && !duelHush(this) &&
          (!PP.soloFor || PP.soloFor === u || !PP.soloFor.alive) &&
          !u.name && !u.isLord && !u.stdHeld && !u.banner && !u.fleeing && !g.guardOn && !g.noEngage && !g.hidden && !g.ambush && !g.peaceful && !g.people && !g.civ &&
          u.type !== 'busho' && u.type !== 'porter' && u.type !== 'dummy' && !u.civ && !u.noTarget && !u.mounted && !g.interiorHold &&
          g.order !== 'retreat' && g.order !== 'assault' && g.order !== 'path' && g.order !== 'flee' && !g.routed && !g.retreatOnly &&
          // 11/19 kaito「大軍の中にいるのに全然攻撃を食らわない」：持ち場の備（stay・fujin_layout と depth_reserve の厚い備）も、本人が八歩の内に来たら近い者から持ち場を離れて斬りかかる。
          //   呼ばれた者は十二歩までは追い、本人が離れれば呼びが切れて持ち場へ戻る（遠くの者は寄せない）
          (!g.stay || hyp(PP.pos.x - u.pos.x, PP.pos.z - u.pos.z) < (u.pullUntil > this.time ? 12 : 8)) &&
          // 11/18 ウ四・難（K362 真田丸 act bot：本人の四歩内で本人を狙わない敵の考えの九割が「隊が退き・立て直しの型」で、一歩先の味方とだけ斬り合い、すぐ横の本人には一度も振らなかった）
          //   退く隊・立て直す隊の兵も、三歩半の内（下の「槍の届く相手には応戦」と同じ間合い）に立つ本人には向き直って斬る。遠い本人は今まで通り追わない。
          !g._ai?.ambushWait && (g._ai?.mode !== 'withdraw' && g._ai?.mode !== 'rally' || hyp(PP.pos.x - u.pos.x, PP.pos.z - u.pos.z) < 3.5) &&
          (u.sidearm || u.type !== 'bow' && u.type !== 'gun') && !u.woundOut && !u.rearWound && !u.downed && !u.climb && !u.perch &&
          !(u.atk && u.atk.target !== PP) && !(u.swing && !u.swing.done) && !u.bind) {
        const pull = !(u.mwOffUntil > this.time) && (u.pullUntil > this.time || (this.playerPullN || 0) < (this.playerPullMax || 3));
        // 11/2 c_rush：本人の枠が埋まった者は、本人のまわり（9m）の組・味方へ斬りかかる（数は playerRushMax まで）
        const rush = !pull && (u.rushUntil > this.time || (this.playerRushN || 0) < (this.playerRushMax || 0));
        const dd = (pull || rush) && hyp(PP.pos.x - u.pos.x, PP.pos.z - u.pos.z);
        if ((pull || rush) && dd < (this.playerReach || 14) && Math.abs(PP.pos.y - u.pos.y) < 2 && weatherSees(this.world, u.pos, PP.pos) &&
            !this.wallBetween(u.pos, u.team, PP.pos, (u.wpnKind || u.lookWeapon) === 'spear')) {
          if (pull) {
            if (!(u.pullUntil > this.time)) this.playerPullN = (this.playerPullN || 0) + 1;
            u.pullUntil = this.time + 2.5; u.target = PP; u.watch = null; u.moveTo = null; return;
          }
          const cur = u.rushUntil > this.time && u.target?.alive && u.target.team === PP.team && !u.target.isStruct &&
            hyp(u.target.pos.x - PP.pos.x, u.target.pos.z - PP.pos.z) < 12 ? u.target : null;
          let foe = cur;
          if (!foe) {
            const c = this.cell, area = this._rushArea || (this._rushArea = { x0: 0, x1: 0, z0: 0, z1: 0 });
            area.x0 = Math.floor((PP.pos.x - 9) / c); area.x1 = Math.floor((PP.pos.x + 9) / c);
            area.z0 = Math.floor((PP.pos.z - 9) / c); area.z1 = Math.floor((PP.pos.z + 9) / c);
            foe = this.nearestEnemy(u, 50, (o) => !o.isPlayer && !o.fleeing && !o.civ && !o.isStruct && !o.noTarget && !o.isLord && Math.abs(o.pos.y - u.pos.y) < 2 &&
              hyp(o.pos.x - PP.pos.x, o.pos.z - PP.pos.z) < 9 && this.crowdOk(u, o) && !this.wallBetween(u.pos, u.team, o.pos), area);
          }
          if (foe) {
            if (!(u.rushUntil > this.time)) this.playerRushN = (this.playerRushN || 0) + 1;
            if (foe !== u.target) foe._tgtN = (foe._tgtN || 0) + 1;
            u.rushUntil = this.time + 2.5; u.target = foe; u.watch = null; u.moveTo = null; return;
          }
        }
      }
    }
    // 近ければ必ずぶつかる（kaito 10/23 稲生 9・17・24）。隊の下知（待て・控え・筋書きの止め）に関わらず、
    //   手の届く所の敵（本人も含む）には向き直って打ち合う。今の相手が近くにいる間は選び直さない。
    if ((u.sidearm || u.type !== 'bow' && u.type !== 'gun') && !u.civ && !u.stdHeld && !u.stdPickup && u.type !== 'porter' && u.type !== 'dummy' &&
        g.order !== 'retreat' && g.order !== 'path' && g.order !== 'flee' && !u.climb && !u.perch && !g.peaceful && !u.isLord) {
      const cur = u.target;
      const curD = cur && cur.alive && !cur.fleeing && !cur.isStruct ? hyp(cur.pos.x - u.pos.x, cur.pos.z - u.pos.z) : Infinity;
      // 11/18 K362・K365（kaito「敵がもっと本人を攻めて」）：本人へ呼ばれた者（pullUntil）は、本人が九歩の内なら手前の味方の兵へ乗り換えない。
      //   持ち場の組（stay）は下の呼び（1060行あたり）で本人へ向いても、次の考えでここが五歩内の味方を選び直し、本人へ刃が届かなかった
      //   （真田丸 act bot：本人の六歩内で本人から外れた者の八割がここ）。一歩半の内に立ちはだかる者だけは払う
      if (curD > 4.5 && cur === this.playerUnit && u.pullUntil > this.time && curD < 9 &&
          !this.nearestEnemy(u, 1.5, NE_FOE_NOPL_LEVEL2)) {
        u.watch = null; u.moveTo = null; return;
      }
      if (curD > 4.5) {
        const near = (o) => !o.fleeing && !o.civ && !o.isStruct &&
          Math.abs(o.pos.y - u.pos.y) < 2 && !this.wallBetween(u.pos, u.team, o.pos);
        // 一人の敵に群がらない（kaito 10/24）：もう三人が向かう敵は避けて別の敵へ。ほかに誰もいなければ、その敵と打ち合う。
        const r = u.type === 'busho' ? 3.2 : 5;
        const close = this.nearestEnemy(u, r, (o) => near(o) && this.crowdOk(u, o)) || this.nearestEnemy(u, r, (o) => near(o) && !(u.crowdSkip === o && u.crowdSkipT > this.time));
        if (close) { if (close !== u.target) close._tgtN = (close._tgtN || 0) + 1; u.target = close; u.watch = null; u.moveTo = null; return; }
      }
      // 全員ぶつかり合う（kaito 10/23 稲生 43・17・28・32）。
      //   ① 本人が斬り合っている時、近く（25m）の味方は組の者でなくても、本人のまわり（7m）の敵へ加勢する。
      //   ② 向かい合うだけにしない：隠れ・伏兵・守りの持ち場・行軍でなければ、後ろの列の者も 22m 内の敵へ自分から寄せる。
      if (!g.hidden && !g.noEngage && !g.ambush && !g._ai?.ambushWait && !g.people && !g.civ && !g.retreatOnly && !u.noTarget && !u.woundOut && !u.rearWound) {
        const ok = (o) => !o.fleeing && !o.civ && !o.isStruct && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 2 && !this.wallBetween(u.pos, u.team, o.pos);
        const P = this.playerUnit;
        if (P?.alive && P.team === u.team && P !== u && hyp(P.pos.x - u.pos.x, P.pos.z - u.pos.z) < 25) {
          // 本人の 7m の内の敵だけが候補なので、本人のまわりの升だけを調べる（30m の升を全部開かない。候補と順は同じ）。
          const c = this.cell, area = this._playerFoeArea || (this._playerFoeArea = { x0: 0, x1: 0, z0: 0, z1: 0 });
          area.x0 = Math.floor((P.pos.x - 7) / c); area.x1 = Math.floor((P.pos.x + 7) / c);
          area.z0 = Math.floor((P.pos.z - 7) / c); area.z1 = Math.floor((P.pos.z + 7) / c);
          const foe = this.nearestEnemy(u, 30, (o) => ok(o) && hyp(o.pos.x - P.pos.x, o.pos.z - P.pos.z) < 7 && this.crowdOk(u, o), area);
          if (foe) { if (foe !== u.target) foe._tgtN = (foe._tgtN || 0) + 1; u.target = foe; u.watch = null; u.moveTo = null; return; }
        }
        if (curD > 6 && !g.guardOn && !g.stay && !g.march && !g.marching && !(g.regroupT > 0) && !u.name && u.type !== 'busho' && !u.mounted && !u.isPlayer) {
          // 11/9 全力：手の空いた敵が三人の枠で埋まっていても、10m 内の敵の前で突っ立たない（六人までは一緒に掛かる）
          const foe = this.nearestEnemy(u, 22, (o) => ok(o) && !o.isPlayer && this.crowdOk(u, o)) || this.nearestEnemy(u, 10, (o) => ok(o) && !o.isPlayer && (o._tgtN || 0) < 6);
          if (foe) { if (foe !== u.target) foe._tgtN = (foe._tgtN || 0) + 1; u.target = foe; u.watch = null; u.moveTo = null; return; }
        }
        // 11/13 クラウドほ（台帳 K014「本陣近くの武将・兵が止まっている」）：守りの持ち場・名のある者・騎馬も、
        //   目の前（12m・騎馬は 14m）まで寄られたら突っ立たない。間合いを短くして持ち場から離れすぎないようにする。
        if (curD > 6 && !u.isPlayer && !u.stdHeld && !u.stdPickup && !g.march && !g.marching && !(g.regroupT > 0) &&
            (g.guardOn || g.stay || u.name || u.type === 'busho' || u.mounted)) {
          const foe = this.nearestEnemy(u, u.mounted ? 14 : 12, (o) => ok(o) && !o.isPlayer && this.crowdOk(u, o));
          if (foe) { if (foe !== u.target) foe._tgtN = (foe._tgtN || 0) + 1; u.target = foe; u.watch = null; u.moveTo = null; return; }
        }
        // 11/13 クラウドぬ（K074）：行軍・移動の号令の隊も、8m に敵が寄ったら歩き続けず斬り合う（敵7mで止まって見える先手）。
        if (curD > 6 && !u.isPlayer && !u.stdHeld && !u.stdPickup && !u.name && u.type !== 'busho' && !u.mounted && (g.march || g.marching) && !(g.regroupT > 0)) {
          const foe = this.nearestEnemy(u, 8, (o) => ok(o) && !o.isPlayer && this.crowdOk(u, o));
          if (foe) { if (foe !== u.target) foe._tgtN = (foe._tgtN || 0) + 1; u.target = foe; u.watch = null; u.moveTo = null; return; }
        }
      }
    }
    if (g.pursuing && g.order === 'attack' && !u.dropped && !u.woundOut && !u.stdHeld && !u.stdPickup) {
      // 殿が届く所にいれば先に応戦。逃げる背は備の旗へ戻らず追う。
      const melee = u.sidearm || u.type !== 'gun' && u.type !== 'bow';
      const enemy = this.nearestEnemy(u, u.mounted ? 65 : 45, (o) =>
        weatherSees(this.world, u.pos, o.pos) && (!melee || !this.wallBetween(u.pos, u.team, o.pos)) &&
        (u.type !== 'gun' || !this.hiddenBehind(u, o)) && (!melee || this.crowdOk(u, o)));
      u.target = enemy || null; u.watch = null;
      if (enemy) { u.moveTo = null; return; }
    }
    // 落ちた隊旗を拾う者は、その場所まで歩く。逃げる時や目の前の敵への備えを優先する。
    if (u.stdPickup) {
      const close = this.nearestEnemy(u, 1.8, NE_OPEN);
      u.target = close || null; u.watch = null;
      if (!close) { u.atk = null; u.moveTo = u.stdPickup; }
      return;
    }
    if (!u.stdHeld && officerThink(this, u, g)) return;
    // 勝鬨（celebrate）：旗の下へ寄って輪になる（目の前の敵だけは払う）
    if (g.victory && this.time - g.victory.t < 14 && !u.isPlayer) {
      const near = this.nearestEnemy(u, 2.5, NE_STAND_OPEN);
      if (near) { u.target = near; return; }
      u.target = null; u.atk = null; u.watch = null;
      const V = g.victory;
      if (u === V.by) { u.moveTo = null; return; }
      const a = u.slot * 2.39996, r = 1.6 + Math.sqrt(u.slot + 1) * 0.75;
      u.moveTo = localPoint(this, u, u.walkPoint || (u.walkPoint = { x: 0, z: 0 }), V.at.x + Math.sin(a) * r, V.at.z + Math.cos(a) * r);
      return;
    }
    if (u.pauseT > this.time && !u.fleeing) {
      const near = this.nearestEnemy(u, Math.max(1.8, Math.min(u.reach, 3.5)), NE_STAND_OPEN_TEAM);
      u.target = near || null; if (!near) u.moveTo = null;
      return;
    }
    if (u.confused > 0) {
      // 部隊長を失った混乱：隊旗の下へ集まろうとして詰まる（旗が無ければ、あてもなく歩く）。行き先はたまにしか変えない
      const fb = g.units.find((o) => o.alive && o.stdHeld && o !== u) || g.units.find((o) => o.alive && o.banner && o !== u);
      if (!u.moveTo || hyp(u.moveTo.x - u.pos.x, u.moveTo.z - u.pos.z) < 1 || Math.random() < 0.05) {
        const x = fb ? fb.pos.x : u.pos.x, z = fb ? fb.pos.z : u.pos.z, spread = fb ? 3 : 6;
        u.moveTo = localPoint(this, u, u.walkPoint || (u.walkPoint = { x: 0, z: 0 }), x + (Math.random() - 0.5) * spread, z + (Math.random() - 0.5) * spread);
      }
      // 混乱していても、目の前（3m）に来た敵には身を守って打ち返す（すぐそばで棒立ちにしない）
      const close = this.nearestEnemy(u, 3, NE_STAND_OPEN);
      u.target = close || null;
      return;
    }
    if (g.regroupT > 0) {
      // 立て直し：はっきり退いて旗の下に集まり直す（持ち場を 10m 後ろへ詰めた形に並び直す）。その間は斬りかからない
      //   （ただし、すぐそば（2.6m）に付いてきた敵とは打ち合いながら下がる）
      const close = this.nearestEnemy(u, Math.max(2.6, Math.min(u.reach, 3.5)), NE_STAND_OPEN_TEAM);
      const f = g.forward(), sp = g.slotPos(u.slot, g.initial), c = g.anchor;
      u.target = close || null; u.watch = null; u.combatRetreat = true;
      if (!close) u.atk = null;
      const q = u.moralePoint;
      localPoint(this, u, q, c.x + (sp.x - c.x) * 0.6 - f.x * 10, c.z + (sp.z - c.z) * 0.6 - f.z * 10);
      u.moveTo = q;
      return;
    }
    // 全ての戦で、四歩以内の本人を先に迎える。前線の寄せ先を待って本人を見落とさない。
    // 逃亡・手傷・護衛の判断は先に守り、隠れた隊や退却中の隊は持ち場を保つ。
    const player = this.playerUnit;
    if (player?.alive && player.team !== u.team && !player.noTarget && (!player.invuln || player.allyOk) &&
        (!player.soloFor || player.soloFor === u || !player.soloFor.alive) &&
        !u.fleeing && !g.routed && !g.hidden && !g.people && !g.civ && g.order !== 'retreat' &&
        !u.noTarget && !u.civ && !u.dropped && !u.stdHeld && u.type !== 'dummy' && u.type !== 'porter' &&
        (u.sidearm || u.type !== 'bow' && u.type !== 'gun') &&
        !(u.coveredUntil > this.time && u.target?.alive && u.target !== player) &&   // 味方の盾（ally_cover.js）が受け持つ四秒は、その味方と斬り結び続ける
        Math.abs(player.pos.y - u.pos.y) < 1.8 && hyp(player.pos.x - u.pos.x, player.pos.z - u.pos.z) <= 4 &&
        weatherSees(this.world, u.pos, player.pos) &&
        !this.wallBetween(u.pos, u.team, player.pos, (u.wpnKind || u.lookWeapon) === 'spear')) {
      u.target = player; u.watch = null; return;
    }
    // 前線の小勢は自分の足で寄せる。囲みの外側は少し退いて列を立て直す。
    const front = frontlineStep(this, u);
    if (front && !u.atk && !u.swing && !u.bind) {
      const close = this.nearestEnemy(u, front.spread ? 1.8 : 3.5, (o) => !o.fleeing && (!front.foe || !o.isPlayer) && this.crowdOk(u, o) && !this.wallBetween(u.pos, -1, o.pos));
      u.target = close || null; u.watch = null;
      // 寄せる先は一人ずつずらす（相手の決まらない寄せも、全員が同じ一点へ重ならない。kaito 10/27）
      const k = Math.max(0, u.slot);
      if (!close) { u.atk = null; u.moveTo = localPoint(this, u, u.moralePoint, front.x + (k % 5 - 2) * 1.3, front.z + (front.foe ? 0 : (Math.floor(k / 5) % 3 - 1) * 1.3)); }
      return;
    }
    // 大将が伏兵を待たせる・退かせる・横へ回す間は、各兵も隊を離れて追わない。
    // 明示した下知・指定の敵・城攻めを優先。目の前の敵には身を守る。
    const A = g._ai;
    if (A && !g.noAI && !g.siegeAI && !g.focus && !g.isPlayerSquad &&
      (g.order === 'hold' || g.order === 'yari' || g.order === 'attack') &&
      (A.ambushWait || A.discipline && (A.mode === 'withdraw' || A.mode === 'rally' || A.mode === 'flank'))) {
      // 回り込み中も槍の届く相手には応戦する。塀越しの相手は追わない。
      const close = this.nearestEnemy(u, 3.5, NE_OPEN);
      u.target = close || null; u.watch = null;
      u.combatRetreat = A.mode === 'withdraw' || A.mode === 'rally';
      if (u.combatRetreat) u.moveTo = g.slotPos(u.slot, g.initial);
      if (!close) {
        u.atk = null; u.moveTo = g.slotPos(u.slot, g.initial);
        // 隊の中心が通れても端の兵が柵に掛かることがある。回り込み中は、
        // 立ち位置までの道を塞ぐ敵の柵を打ち破る（退く時や壊せない塀は除く）。
        if (A.mode === 'flank') {
          const wall = this.wallAt(u.pos, u.team, u.moveTo);
          if (wall && !wall.opened && !wall.noTarget && wall.maxHp < 1e8) {
            u.target = wall;
            // K1883：攻め手でない組（attack・hold）の兵にも柵が狙いに入る。戦ごとの「狙いの pos.x を読む」約百行が落ちるので、ここで一度だけ区画の真ん中を持たせる
            if (!K1883W_OFF && !wall.pos && wall.seg) { const x = (wall.seg[0] + wall.seg[2]) / 2, z = (wall.seg[1] + wall.seg[3]) / 2; wall.pos = { x, y: this.world.heightAt(x, z), z }; }
          }
        }
      }
      return;
    }
    // 前へ出た武将の左右後ろへ旗が集まり、手の空いた兵も押し出す。
    const chief = g.commanderPush;
    if (chief && chief !== u && chief.alive && !chief.fleeing && !chief.woundOut && g.commanderPushUntil > this.time &&
      !g.routed && !g.focus && !g.isPlayerSquad && !g.keepMoveOrder && (g.order === 'attack' || g.order === 'move') &&
      !u.isPlayer && !u.name && !u.mounted && u.type !== 'busho' && u.type !== 'gun' && u.type !== 'bow' &&
      hyp(u.pos.x - chief.pos.x, u.pos.z - chief.pos.z) < 35) {
      const close = this.nearestEnemy(u, u.stdHeld ? 1.8 : 4, NE_OPEN);
      if (!close && !u.atk && !u.swing) {
        const q = u.stdHeld ? (u._stdMove || (u._stdMove = { x: u.pos.x, z: u.pos.z })) : u.moralePoint, h = chief.group._face ?? chief.group.facing;
        const side = (u.id % 5 - 2) * 1.8, back = u.stdHeld ? 4 : 2 + u.id % 3;
        q.x = chief.pos.x + Math.cos(h) * side - Math.sin(h) * back;
        q.z = chief.pos.z - Math.sin(h) * side - Math.cos(h) * back;
        u.target = null; u.watch = null; u.moveTo = q;
        return;
      }
    }
    // 旗持ちは敵を追わず備に付く。移動・退却・城攻めの行き先は元の号令どおり。
    if (u.stdHeld && !u.isPlayer && u.type !== 'busho' && !u.name) {
      const close = this.nearestEnemy(u, 1.8, NE_OPEN);
      u.target = close || null; u.watch = null;
      if (close) return;
      u.atk = null;
      // 11/18 K363 cloud-14：戦の中の「直前から再開」で巻き戻した兵は _stdMove を失い、旗持ちの思考で落ちた（木津川 二度目の再開）。無ければ作る
      const home = g.slotPos(u.slot, g.initial), q = u._stdMove || (u._stdMove = { x: u.pos.x, z: u.pos.z });
      q.x = home.x; q.z = home.z;
      // K353①（11/17 n-atsumi）：行軍の縦隊では、旗は列の先頭（要の一歩半前）に立てて進む。二本・三本は横に並べる
      if (g.marching) {
        const h = g._face ?? g.facing, side = (Math.max(0, u.slot) % 3 - 1) * 1.2;
        q.x = g.anchor.x + Math.sin(h) * 1.5 + Math.cos(h) * side;
        q.z = g.anchor.z + Math.cos(h) * 1.5 - Math.sin(h) * side;
      }
      if (g.isPlayerSquad && g.order === 'attack' && this.playerUnit?.alive) {
        // 組の旗は古い持ち場に残さず、前進する組頭の後ろへ運ぶ。
        const p = this.playerUnit, back = p.mounted ? 6 : 3;
        q.x = p.pos.x - Math.sin(p.heading) * back;
        q.z = p.pos.z - Math.cos(p.heading) * back;
      } else if ((g.order === 'attack' || this.frontlineDensity?.on && g.frontlineMeleeUntil > this.time) && !g.isPlayerSquad && !g.marching) {
        // 指定した敵へ向かう隊の旗も、進む仲間の後ろに付く。
        let x = 0, z = 0, n = 0;
        // 相手のいない兵は先に外す。待機・行軍中の全員どうしの検索を省き、旗の行き先は保つ。
        for (const o of g.units) if (o.alive && !o.stdHeld && !o.fleeing && !o.rearWound && !o.woundOut && !o.dropped &&
            ((g.focus && g.focus.alive) || (o.target && o.target.alive && !o.target.isStruct)) && standardCompanion(this, g, o)) {
          x += o.pos.x; z += o.pos.z; n++;
        }
        if (n) {
          const h = g._face ?? g.facing;
          // 元気な備は前線のすぐ後ろへ、押された備は後ろへ旗を下げる。
          const back = g.morale < 55 ? 7 : 3, side = (Math.max(0, u.slot) % 3 - 1) * 1.6;   // 旗が二本・三本ある備は横へ並べる（一点に重ねない）
          q.x = x / n - Math.sin(h) * back + Math.cos(h) * side;
          q.z = z / n - Math.cos(h) * back - Math.sin(h) * side;
        }
      } else if (g.order === 'assault' && g.assault && !g.isPlayerSquad && !g.marching) {
        // 11/18 クラウド kaito2（鳶ヶ巣山 act bot POSLOG）：城攻め（assault）の旗持ちは持ち場（寄せる前の集まり場）に残り、
        //   隊が砦を攻め落とす間ずっと出発の地 (37,56)・(45,4) に一人で立っていた。仲間の真ん中から九歩より離れたら攻め口の道を辿って追い、四歩まで寄ったらその場に立つ
        let x = 0, z = 0, n = 0;
        for (const o of g.units) if (o.alive && !o.stdHeld && !o.fleeing && !o.isPlayer && !o.woundOut && !o.dropped) { x += o.pos.x; z += o.pos.z; n++; }
        if (n) {
          const d = hyp(x / n - u.pos.x, z / n - u.pos.z);
          if (d > 9) u._stdChase = true; else if (d < 4) u._stdChase = false;
          q.x = u.pos.x; q.z = u.pos.z;
          if (u._stdChase) {
            const st = g.assault(u), sx = st && (st.pos ? st.pos.x : st.x), sz = st && (st.pos ? st.pos.z : st.z);
            if (st && !st.isStruct && Number.isFinite(sx) && Number.isFinite(sz)) { q.x = sx; q.z = sz; } else { q.x = x / n; q.z = z / n; }
          }
        } else if (K1228SW1) {
          // K1228SW1（12/28 クラウド suwahara）：組の残りが旗持ち一人（仲間0）だと、持ち場（寄せる前の集まり場）に一人で立ち尽くした。
          //   仲間がいなければ攻め口の点へ進む（近くに敵が来れば上の close で戦う）。?k1228sw1=0 で前
          const st = g.assault(u), sx = st && (st.pos ? st.pos.x : st.x), sz = st && (st.pos ? st.pos.z : st.z);
          if (st && !st.isStruct && Number.isFinite(sx) && Number.isFinite(sz)) { q.x = sx; q.z = sz; }
        }
      }
      u.moveTo = q;
      return;
    }
    if (reliefThink(this, u)) return;
    // 深手の者は一度だけ隊の後ろへ下がり、しばらく息をつく（後ろの元気な者と持ち場を替わる）
    // （自分の組も同じ：深手の者は後ろの元気な者と替わる）
    // 11/5 kaito BQ：削られた敵が戦いの最中に歩いて去って見えるので、深手の下がりは戦の定義が woundAid を立てた時だけ
    if (this.world.def.woundAid && !u.isPlayer && !u.name && !u.stdHeld && u !== g.leader && u.type !== 'busho' && !u.mounted && u.type !== 'cavalry' && u.hp < u.maxHp * 0.25 && !u.backDone && g.count >= 5 && (g.order === 'hold' || g.order === 'attack' || g.order === 'yari' || g.order === 'follow')) {
      u.backDone = true; u.backT = this.time + 8 + Math.random() * 4;
      const { cols } = g.layout(g.initial);
      if (u.slot < cols && !g.isGun && !(g.cavShare > 0.1)) {
        let best = null, bestScore = Infinity;
        for (const o of g.units) if (o !== u && o.alive && !o.fleeing && !o.isPlayer && o.slot >= cols && !o.name && o !== g.leader && !o.stdHeld && !o.mounted && !o.woundOut && !o.rearWound && !o.climb && !o.perch && !o.atk && !o.swing && !o.bind && o.type !== 'gun' && o.type !== 'bow' && o.type !== 'porter' && o.hp > o.maxHp * 0.6 && !o.dropped && !o.downed && !(o.pinT > this.time) && !(o.stagger > 0) && Math.abs(o.pos.y - u.pos.y) < 1.8) {
          const score = hyp(o.pos.x - u.pos.x, o.pos.z - u.pos.z) + (o.slot % cols === u.slot % cols ? 0 : 12);
          // 距離と並びで選ばれない者には、壁と足場を調べない。交代する相手は同じ。
          if (score < 24 && (!best || score < bestScore) && localClear(this, u.pos, o.pos)) { best = o; bestScore = score; }
        }
        if (best) { const s0 = u.slot; u.slot = best.slot; best.slot = s0; reliefRows(g, u, best); }
      }
    }
    if (u.backT > this.time) {
      const near = this.nearestEnemy(u, 2, NE_OPEN);
      if (near) { u.target = near; return; }
      const f = g.forward(), c = g.center();
      u.target = null; u.atk = null; u.watch = null;
      u.moveTo = localPoint(this, u, u.moralePoint, c.x - f.x * 6, c.z - f.z * 6);
      return;
    }
    // 守る隊（g.guard）の大将：敵に気づいたら旗本の後ろへ下がる（間近に来た敵だけを払う）
    if (g.guardOn && u === g.leader && u.type === 'busho' && g.count > 3 && (g.order === 'hold' || g.order === 'yari')) {
      const near = this.nearestEnemy(u, 2.6, NE_OPEN);
      if (near) { u.target = near; return; }
      u.target = null; u.watch = null;
      const f = g.forward(), s = g.slotPos(u.slot, g.initial);
      // 円陣（ai.js）の間は、輪の真ん中に立つ
      u.atk = null;
      u.moveTo = localPoint(this, u, u.moralePoint, g.formation === 'ring' ? g.anchor.x : s.x - f.x * 7, g.formation === 'ring' ? g.anchor.z : s.z - f.z * 7);
      return;
    }
    // 名のある武将（味方は誰でも、敵は大名・名将＝u.isLord だけ。本陣を守る隊＝guardOn は除く）：
    //   隊が斬り合っている間は突っ立たず、斬り合う兵の少し後ろへ馬を進めて下知する。間近の敵には刀を抜く
    // 自ら門を破る下知の将は、野戦の「旗本の後ろへ退く」判断で門攻めを止めない。
    // 11/20 クラウドせ K468（kaito「武将が一人で陣の前に出て討てる。武将は隊の中」）：進む・寄せる隊の将は、馬の速さで兵の列より前へ出て
    //   一人で野に立った（三方ヶ原 描かず 140秒：小山田・馬場が隊の真ん中より13〜15m 前・8m 内0人）。間近の敵を払う上の間合いの外では、
    //   兵の真ん中より四m 前へ出たら、真ん中の少し後ろへ戻って兵と一緒に進む（持ち場の slot は最前列の真ん中なので、そこを目指さない）
    //   大名（isLord）でない敵の部将（馬場・内藤など）も同じ（下の下知の将の決まりは大名と味方の将だけ）
    if (!TOFF && u.name && u.type === 'busho' && u === g.leader && !u.isPlayer && !g.isPlayerSquad && !g.guardOn && !u.fleeing && !u.woundOut &&
        (g.order === 'move' || g.order === 'attack' || g.order === 'assault' && !g.leaderAssault) && g.count > 3 && !u.lastStand && !u.taishoFront &&
        !this.nearestEnemy(u, u.mounted ? 5.5 : 4.2, NE_STAND_OPEN)) {
      const c = g.center(), f = g.forward(), ahead = (u.pos.x - c.x) * f.x + (u.pos.z - c.z) * f.z;
      if (ahead > 4 || g.order === 'move' && hyp(u.pos.x - c.x, u.pos.z - c.z) > 6) {
        u.target = null; u.atk = null; u.watch = null;
        u.moveTo = localPoint(this, u, u.moralePoint, c.x - f.x * 2.5, c.z - f.z * 2.5); return;
      }
    }
    if (!TOFF && (g.team === 0 || u.isLord || UX(u)._shiniRear) && u === g.leader && u.type === 'busho' && u.name && !g.guardOn && !g.isPlayerSquad && g.count > 3 && !u.fleeing && g.order !== 'retreat' && !(g.order === 'assault' && g.leaderAssault)) {
      // 危ない時（深手・三人より多くの敵に寄られた）は、隊の後ろ（8m）へ下がって下知を続ける。すぐそば（1.8m）の敵だけは払う
      // 大名・名将は、本人（遊び手）が間近（6m）へ寄っただけでも退く：自分から斬り合いに出ない
      const crowd = nearCount(this, u, 'crowd', u, 5);
      const P = this.playerUnit;
      // 11/9 全力：寄せている敵の名将（総大将でない）は本人から退かず、自ら斬り込む（勝永・真田が馬上で回るだけにしない）
      const fierce = u.isLord && !u.isTaisho && g.team !== P?.team && g.order === 'attack';
      const playerNear = u.isLord && !fierce && P && P.alive && P.team !== u.team && hyp(P.pos.x - u.pos.x, P.pos.z - u.pos.z) < 6;
      // 道を進む下知では隊列を優先する。近い敵を見て後ろへ戻ると、退く旗本の輪から大将だけが取り残される。
      // 11/18 道明寺 持ち主：死に物狂いの将（u.lastStand。薄田兼相の最後の斬り込み）は深手でも囲まれても隊の後ろへ下がらない
      if (g.order !== 'path' && g.order !== 'move' && !u.lastStand && (u.hp < u.maxHp * 0.45 || crowd >= 3 || playerNear)) {
        const close = this.nearestEnemy(u, 1.8, NE_OPEN);
        if (close) { u.target = close; return; }
        const f = g.forward(), c = g.center();
        u.target = null; u.atk = null; u.watch = null;
        u.moveTo = localPoint(this, u, u.moralePoint, c.x - f.x * 8, c.z - f.z * 8);
        if (!(u.backSayT > this.time) && this.hooks.onGeneralBack) { u.backSayT = this.time + 20; this.hooks.onGeneralBack(u); }
        return;
      }
      // 11/20 K397：寄せている（攻める）隊の将は払うだけでなく間合いを広く取って自ら斬りかかり、崩れた敵も目の前なら見逃さず追い討つ
      const pushing = !TOFF_K397 && (g.order === 'attack' || g.pursuing || g._wasEng && this.time - g._wasEng < 4); // 敵の将：待つ構え（hold・yari）でも隊が斬り合いに入っていれば同じく攻める
      const near = this.nearestEnemy(u, u.mounted ? (pushing ? 5.5 : 3.4) : (pushing ? 4.2 : 2.6), (o) => !this.wallBetween(u.pos, -1, o.pos) && (pushing || !o.fleeing));
      if (near) { u.target = near; u.bushoFightT = this.time + 3; return; }
      // 自分を狙って寄ってくる敵（7m 内）と、隊が減って前に立つ兵が少ない時の近い敵（6m 内）には、自ら刀を抜いて迎える
      // 11/6 共通（本陣が近い・大将が前に出る）：大名・名将と、十人より多い隊を率いる味方の大将は、自ら斬り合いに入らない。
      //   間近（上の 2.6〜3.4m）の敵だけ払い、隊の斬り合いの 9m 後ろで下知する（足軽と同じ所で槍を振るわない）
      // 12/5 クラウドわ（kaito 宇佐山⑦）：味方の十人より多い隊を率いる将でも、大名（isLord）・総大将（isTaisho）でない名のある将（森可成・織田信治など）は
      //   待つ構え（hold・yari）でも後ろ九m に控えず、隊の斬り合いの少し後ろから自ら斬りかかる（討死するほど前で戦った）。大名と総大将は今まで通り後ろで下知
      const chief = u._chief = u.isLord && !fierce && !(g.order === 'attack' && !u.isTaisho && !TOFF_K397) || g.team === 0 && (g.initial || g.count) > 10 && !(g.order === 'attack' && !TOFF_K397) && (TOFF_FRONT || u.isLord || u.isTaisho)
        // 12/23 kaito「史実で死んでいない武将は前にはそこまで出ない」：討ち死にしない将（猛将でない・busho_shini.js の _shiniRear）は、隊の斬り合いの後ろ（二線）から下知する
        || !!UX(u)._shiniRear;
      const hunter = chief ? null : this.nearestEnemy(u, 7, (o) => o.target === u && !o.fleeing && !this.wallBetween(u.pos, -1, o.pos));
      if (hunter) { u.target = hunter; return; }
      let guards = 0;
      // 十二歩の外の味方は旗本に数えないので、道の細かな検査も省く。
      for (const o of g.units) if (o !== u && o.alive && !o.fleeing && !o.woundOut && !o.rearWound && !o.dropped && !o.downed && !(o.pinT > this.time) && hyp(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 12 && localClear(this, u.pos, o.pos)) guards++;
      // 12/03 kaito2 毎時二（K469 三方ヶ原「名のある将が20m 先へ行き来する」）：大将を囲む輪（taisho_guard の oGuardG）の侍も旗本に数える。
      //   数えずにいると、家康が本陣の兵二人で「旗本が少ない」と八m 後ろへ下がり、着くと持ち場へ戻り…を十秒ごとにくり返し、輪ごと 21↔30m を往き来した。
      //   一度下がったら、旗本が五人を越えるか十二秒経つまで下がった所に留まる（数の出入りで行き来しない）
      const og = u.oGuardG;
      if (og && og !== g && og.taishoGuard === u) for (const o of og.units) if (o.alive && !o.fleeing && !o.downed && hyp(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < 12) guards++;
      if ((guards <= 2 || guards <= 5 && u._fewBackT > this.time) && g.order !== 'path' && g.order !== 'move') {
        if (guards <= 2 && !(u._fewBackT > this.time)) u._fewBackT = this.time + 12;
        const f = g.forward(); u.target = null; u.atk = null;
        u.moveTo = localPoint(this, u, u.moralePoint, g.anchor.x - f.x * 8, g.anchor.z - f.z * 8); return;
      }
      if (guards <= 5 && !chief) { const n6 = this.nearestEnemy(u, 6, NE_STAND_OPEN); if (n6) { u.target = n6; return; } }
      // 11/1：武将・馬上の武者も立って見ているだけでなく、旗本と斬り合う敵へ自分から斬りかかる・槍を振るう。
      //   隊の真ん中から離れすぎない敵だけ（旗本と一緒に動く。一人で深追いしない）
      if (g.order !== 'path' && g.order !== 'move' && !chief) {
        const c = g.center(), reach = u.mounted ? 10 : 8;
        const foe = this.nearestEnemy(u, reach, (o) => !o.fleeing && !o.isStruct && !o.downed && !(u.isLord && o.isPlayer) &&
          hyp(o.pos.x - c.x, o.pos.z - c.z) < 11 && !this.wallBetween(u.pos, -1, o.pos));
        if (foe) { u.target = foe; u.bushoFightT = this.time + 3; return; }
        // 11/20 K397：斬り合う敵がいない時は、崩れて逃げる敵を追い討つ（馬上は 16m・徒は 11m。隊の中心から 22m まで）
        if (g.order === 'attack' || g.pursuing) {
          const run = this.nearestEnemy(u, u.mounted ? 16 : 11, (o) => o.fleeing && !o.isStruct && !o.downed && !(u.isLord && o.isPlayer) &&
            hyp(o.pos.x - c.x, o.pos.z - c.z) < 22 && !this.wallBetween(u.pos, -1, o.pos));
          if (run) { u.target = run; u.bushoFightT = this.time + 3; u._k397Chase = this.time; return; }
        }
      }
      // 行軍中は古い戦場で撃ち続ける兵の後ろへ戻らず、下知された隊列を追う。
      if (!(u.target && u.target.alive) && g.order !== 'path' && g.order !== 'move') {
        let cx = 0, cz = 0, k = 0;
        for (const o of g.units) if (o !== u && o.alive && o.target && o.target.alive && !o.target.isStruct) { cx += o.pos.x; cz += o.pos.z; k++; }
        if (k >= 2) {
          const f = g.forward();
          u.target = null;
          // 12/05 kaito2 毎時 K459（姉川の描かずの数え：信長の行き先が斬り合う兵の真ん中に合わせて二秒ごとに左右三〜七m 跳び、馬の将が本陣の中を行き来し続けた）：
          //   斬り合いの真ん中が前の行き先から馬は四m・徒は三m より動くまで、行き先を変えない
          const nx = cx / k - f.x * (chief ? 9 : 3.5), nz = cz / k - f.z * (chief ? 9 : 3.5), fa = u._fightMid || (u._fightMid = { x: nx, z: nz, t: -1 });
          if (fa.t < 0 || hyp(nx - fa.x, nz - fa.z) > (u.mounted ? 4 : 3)) { fa.x = nx; fa.z = nz; fa.t = this.time; }
          u.moveTo = localPoint(this, u, u.moralePoint, fa.x, fa.z);
          // ときどき采配を振り、敵の方を向いて下知する（数秒に一度。突っ立ったままに見せない）
          if (!(u.cheerT > this.time)) { u.cheerT = this.time + 4 + Math.random() * 5; u.cheer = 1; }
          return;
        }
        // 隊が敵に寄っていく間（進む・攻める）は、兵の群れの中ほどを一緒に進む（取り残されて立ち尽くさない）
        if ((g.order === 'attack' || g.order === 'assault') && g.count > 3) {
          const c = g.center(), f = g.forward();
          if (hyp(u.pos.x - c.x, u.pos.z - c.z) > 9) { u.target = null; u.moveTo = localPoint(this, u, u.moralePoint, c.x - f.x * 2.5, c.z - f.z * 2.5); return; }
        }
        // 11/5 kaito BQ「馬に乗った武将が動かない」：持ち場を守る間も、馬上の将は列の後ろを左右へ乗り回して下知する（突っ立たない）
        if (u.mounted && (g.order === 'hold' || g.order === 'yari' || g.order === 'follow') && g.count > 3 && !(u.pinT > this.time) && !u.perch && !u._crouch) {
          // 12/05 kaito2 毎時 K459・K469（kaito 11/20「後ろで何もないのに兵がゴキブリのように動く・前へ出る時だけ動く」。姉川の描かずの数え：
          //   本陣の信長・家康が敵の四十m 外でも七〜十一秒ごとに列の後ろの左右七m を乗り替え、止まった隊で一番動く者だった）：
          //   四十m 内に敵がいない間は乗り回さず、その場で采配だけ振る（敵が寄れば今まで通り左右へ乗って下知する）
          if (!(u._rideChkT > this.time)) { u._rideChkT = this.time + 1 + (u.id % 5) * 0.1; u._rideFoe = !!this.nearestEnemy(u, 40, NE_FOE_STAND); }
          if (!u._rideFoe && g.order !== 'follow') {
            u.target = null; u.moveTo = null;
            if (!(u.cheerT > this.time)) { u.cheerT = this.time + 5 + Math.random() * 5; u.cheer = 1; }
            return;
          }
          if (!(u.cmdRideT > this.time)) { u.cmdRideT = this.time + 7 + Math.random() * 4; u.cmdSide = u.cmdSide > 0 ? -1 : 1; u.cheerT = Math.min(u.cheerT || 0, this.time); }
          const c = g.center(), f = g.forward(), half = Math.min(7, Math.max(2.5, Math.sqrt(g.count) * 1.1));
          u.target = null;
          u.moveTo = localPoint(this, u, u.moralePoint, c.x - f.x * 4.5 + f.z * half * u.cmdSide, c.z - f.z * 4.5 - f.x * half * u.cmdSide);
          if (!(u.cheerT > this.time)) { u.cheerT = this.time + 5 + Math.random() * 5; u.cheer = 1; }
          return;
        }
      }
    }
    // 11/1：上の下知の将に入らない名のある武将（敵の部将など）と馬上の武者も、旗本の近くの敵へ自分から斬りかかる
    if (!TOFF && u.name && !u.isPlayer && !(u._chief && u === g.leader) && (u.type === 'busho' || u.mounted) && !g.guardOn && !g.isPlayerSquad && !u.fleeing && !u.woundOut &&
      !g.hidden && !g.ambush && !g.stay && g.order !== 'retreat' && g.order !== 'path' && g.order !== 'move' && u.hp >= u.maxHp * 0.45 &&
      !(u.target && u.target.alive && !u.target.fleeing)) {
      const c = g.center(), reach = u.mounted ? 10 : 8;
      const foe = this.nearestEnemy(u, reach, (o) => !o.fleeing && !o.isStruct && !o.downed && !(u.isLord && o.isPlayer) &&
        hyp(o.pos.x - c.x, o.pos.z - c.z) < 12 && !this.wallBetween(u.pos, -1, o.pos));
      if (foe) { u.target = foe; u.watch = null; u.bushoFightT = this.time + 3; return; }
    }
    // 「ついて来い」で持ち場から離れた者は合流を先にする。
    // 遠い敵や射撃の狙いを毎回拾い直すと、号令で外しても歩き出せない。
    if ((g.isPlayerSquad || g.trailFollow) && g.order === 'follow' && this.playerUnit?.alive) {   // K0101TF：戦が名指しした本人の供（g.trailFollow）も同じ付き方
      trailTick(this);
      const home = footHome(this, u, g.slotPos(u.slot, g.initial));
      const lagD = hyp(home.x - u.pos.x, home.z - u.pos.z);
      // 11/18 K358：本人の駆け足（約5m/秒）に足軽の駆け足が追いつけず、本人が先へ出ると組が後ろに残り、前が空の野に見えた（山崎・小牧・長久手・越前の写真）。
      //   持ち場から十 m より遅れた間だけ本人と同じ速さで駆ける
      if (!u.mounted) { if (u._sqRun0 == null) u._sqRun0 = u.run; u.run = lagD > 25 ? Math.max(u._sqRun0 || 0, 9) : lagD > 10 ? Math.max(u._sqRun0 || 0, 5) : u._sqRun0; }   // 11/19 K365：25m を越えて離れたら全力で駆ける（馬の本人に徒が追いつかない）
      // 11/18 K365：坂で遅れた者は疲れで足が四割落ち、本人だけが坂の上に出た（小谷の清水谷）。追いつく間は疲れで鈍らせない（army_move.js の steer）
      u._sqCatch = lagD > 10;
      if (lagD > 2.5) {
        const close = this.nearestEnemy(u, 2.5, NE_STAND_OPEN_TEAM);
        u.target = close || null; u.watch = null;
        if (!close) {
          u.atk = null; u.charging = false;
          // 11/18 K365：柵・門・切岸で持ち場へまっすぐ行けない時は、本人が歩いた足跡のうち見通せる一番新しい所へ向かう（墨俣の砦の柵に組が張り付いた）
          //   ふだんは今までどおり。持ち場へ二秒近づけていない時だけ足跡を使う（金ヶ崎は足跡の見通しを誤って崖下に詰まった）
          if (!(u._sqBest < lagD + 0.5) || this.time - (u._sqBestT || 0) > 6) { u._sqBest = lagD; u._sqBestT = this.time; }
          else if (lagD < u._sqBest - 0.5) { u._sqBest = lagD; u._sqBestT = this.time; }
          const via = lagD > 6 && this.time - u._sqBestT > 2 && !localClear(this, u.pos, home) ? trailPoint(this, u, home) : null;
          u.moveTo = this.world.def.battleKey === 'shigisan' && !via ? home : localPoint(this, u, u.moralePoint, via ? via.x : home.x, via ? via.z : home.z);
        }
        return;
      }
    }
    let engage;
    // 徒歩の兵が備を離れて一人で深追いしたら旗へ戻る。指定の敵・騎馬・城攻めは元の判断を守る。
    if (g.order === 'attack' && !g.focus && !g.isPlayerSquad && !u.mounted && u.type !== 'busho' && u.type !== 'gun' && u.type !== 'bow') {
      const fb = g.units.find((o) => o.alive && o.stdHeld && !o.fleeing);
      const far = Math.max(24, g.halfWidth() * 2 + 8);
      // 自分の持ち場のそばにいる者は深追いではない（旗の方が離れている）。持ち場からも旗からも遠い者だけ戻す。
      //   戻る先は旗の真上の一点にせず、旗の後ろへ一人ずつ違う所を割り当てる（一点に重なって止まらない。kaito 10/27）。
      if (fb && hyp(u.pos.x - fb.pos.x, u.pos.z - fb.pos.z) > far) {
        const home = g.slotPos(u.slot, g.initial, u._homeProbe || (u._homeProbe = { x: 0, z: 0 }));
        if (hyp(u.pos.x - home.x, u.pos.z - home.z) > far) {
          const close = this.nearestEnemy(u, 2.6, NE_OPEN);
          u.target = close || null;
          if (!close) {
            const h = g._face ?? g.facing, k = Math.max(0, u.slot), side = (k % 5 - 2) * 1.6, back = 2 + (Math.floor(k / 5) % 4) * 1.5;
            u.moveTo = localPoint(this, u, u.moralePoint, fb.pos.x + Math.cos(h) * side - Math.sin(h) * back, fb.pos.z - Math.sin(h) * side - Math.cos(h) * back);
            u.watch = null;
          }
          return;
        }
      }
    }
    switch (g.order) {
      // K360④（11/17 n-atsumi・kaito「乱戦じゃない時に兵がごちゃごちゃしているのはおかしい」）：隊の 38m 内に敵が来るまでは、兵は 14m 内の敵にだけ寄り、
      //   遠い敵へ一人ずつ駆け出して並びを崩さない（隊ごとの寄せは大将の頭 ai.js が持ち場ごと進める）。自分の組・的を指した隊・遊び手の組は今のまま
      case 'attack': engage = g.marching ? 6 : (g._foeNear || g.focus || g.isPlayerSquad || g._foeT === undefined) ? g.seekRange : Math.min(g.seekRange, 14); break;   // K353①：縦隊で進む間は列を離れて遠い敵へ寄らない（60m 内に敵が来れば開く）
      case 'retreat': engage = 1.8; break;
      case 'path': engage = Math.max(g.aggro * 0.6, u.isPlayer ? 0 : 4); break;   // 11/18 マ三 桶狭間 act bot：号令 path で aggro 0 の本陣の兵が、本人が 3.5m 内に来ても6秒なにもしない→四歩内の敵には構える
      case 'move': engage = Math.min(g.aggro, (!g.marching && !u.moveTo && !u.isPlayer) ? 20 : 6); break;   // K074 11/13 な：行き先に着いて立つ兵は、7〜20m の敵へ出る（号令 move で敵7mなのに止まる）
      case 'follow': engage = g.aggro; break;
      case 'assault': engage = 4.5; break;
      default: engage = g.aggro;
    }
    // 近い敵とは、隊の号令（待て・構え・段の待ち＝aggro 0 など）に関わらず、前の列から必ず打ち合う（kaito 10/23「向かい合ってるだけ」）。
    //   退く・道を進む・逃げる者と、門・塀の向こうは除く（後ろの段は下の列の決まりが短くする）。
    if (!g.noEngage && !g.scriptWatch && g.order !== 'retreat' && g.order !== 'path' && g.order !== 'flee' && !g.marching && !u.fleeing && (u.sidearm || u.type !== 'bow' && u.type !== 'gun')) engage = Math.max(engage, (g.order === 'hold' || g.order === 'yari') ? 15 : 10);   // K074 11/13：持ち場の者も15m内の敵とは斬り合う
    if (g.count <= 2 && !g.noEngage && !g.marching && !g.scriptWatch && g.order === 'hold' && !u.mounted && u.type !== 'bow' && u.type !== 'gun' && !u.isPlayer) engage = Math.max(engage, 32);   // K074 11/13 ち：生き残り一人二人の持ち場の兵は、近い敵（32m内）へ自分で斬りに出る
    // 11/17 須（忍びの戦）：g.scriptWatch の隊（筋書きが動かす松明の見張り）は、上の二つの「近い敵へ必ず出る」を使わない。見つけるのは戦の筋書き（扇の目）に任せる
    if (!u.sidearm && (u.type === 'bow' || u.type === 'gun') && g.fire !== false && g.order !== 'retreat') engage = Math.max(engage, u.range * (u.type === 'bow' ? 1 - 0.35 * (this.rain || 0) : 1));
    if (!u.sidearm && (u.type === 'bow' || u.type === 'gun') && g.fire === false && !closeShot(this, u, u.target)) engage = Math.min(engage, 3);
    if (!u.sidearm && (u.type === 'bow' || u.type === 'gun') && closeShot(this, u, u.target)) engage = Math.max(engage, 45);
    let f41m = false;
    if (F41MAE && (g.order === 'hold' || g.order === 'yari') && !u.isPlayer && !u.fleeing && !u.perch && u !== g.leader && u.type !== 'busho' && (u.sidearm || u.type !== 'bow' && u.type !== 'gun') && f41MaeOn(this, g, u)) { engage = Math.max(engage, 60); f41m = true; }   // 12/27 F41 ?f41mae（後ろの段の短い間合いも外す）
    // 遠い相手も見つけるが、撃ち始める距離は下の shotRange で分ける。
    // 横陣の後ろの段は列に残る：打ち合うのは前の段、二段目はすぐ前の敵だけ、三段目より後ろは目の前に来た敵だけ（一騎打ちの集まりにしない）
    if (u.type !== 'bow' && u.type !== 'gun' && u.type !== 'cavalry' && (g.formation === 'line' || g.formation === 'yari') && !g.marching && (g.order === 'hold' || g.order === 'yari' || g.order === 'attack' || g.order === 'follow')) {
      const row = u.aiRow;
      // 一緒に突っ込む備（ally_charge.js）は後ろの段も列に残らず駆け込む（11/3 AP13「大勢が一気に出てぶつかる」）
      if (row >= 1 && !frontlineMelee(this, u) && !g._apCharge && !f41m) engage = Math.min(engage, row === 1 ? 6 : 3);
    }
    // 12/31 K1756-41：狙えない印（noTarget）の敵兵が取った相手は、act の側が毎コマ消す。ここで取ると歩く先の無いまま、敵のそばで足だけ止まる（稲葉山の打って出・野田福島の竹束の槍）→ 初めから取らず、行き先へ歩かせる。?k1231nt=0 で前
    const nt1231 = K1231NT && u.noTarget && !u.isPlayer && !!this.playerUnit && u.team !== this.playerUnit.team;
    if (nt1231) engage = 0;
    // 「敵を狙え」の指定目標
    if (g.focus && g.focus.alive && !g.focus.gone && !g.focus.noTarget && !g.focus.opened && g.focus.team !== u.team && g.order !== 'retreat') {   // 11/17 K358 iMac n-kiba：場から去った（gone）的は狙わない
      const fp = this.targetPoint(g.focus, u, u._focusPoint || (u._focusPoint = { x: 0, z: 0 }));
      const d = this.distTo(u, g.focus);
      // 指定した敵が柵の向こうでも、手前で迫る敵には先に応戦する。
      const meleeFocus = (u.type !== 'gun' && u.type !== 'bow') || u.sidearm;
      const near = this.nearestEnemy(u, 3.5, NE_OPEN_TEAM);
      // 11/18 クラウドケ四 田野：g.focusMeFirst の組は、本人が8m内なら近い先手より本人へ打ち込む（本人の傷0の対策）
      //   11/18 道明寺 持ち主：g.focusMeRange で八歩より広く取れる（死ぬ気で本人へ斬り込む名のある将の手）
      //   12/23 天王寺砦 持ち主：u.meFirst で組の中の選んだ兵だけにも効かせる（三人ずつ本人へ・残りは手前の味方と斬り合う）
      if (near && !((g.focusMeFirst || u.meFirst) && g.focus.isPlayer && meleeFocus && d < (g.focusMeRange || 8) && !this.wallBetween(u.pos, u.team, fp))) { u.target = near; u.watch = null; return; }
      if (d < 60 && weatherSees(this.world, u.pos, fp) && (meleeFocus ? (g.focus.isStruct || !this.wallBetween(u.pos, u.team, fp)) : (u.type !== 'gun' || !this.hiddenBehind(u, g.focus) && !this.shotBlocked(u, fp) && (g.focus.isStruct || !this.terrainBlocks(u.pos, g.focus.pos))) && (g.focus.isStruct || interiorShotClear(u, g.focus)))) {
        u.target = g.focus;
        return;
      }
      // 指定の敵は、遠さや見通しで狙いが付かなくても歩いて寄る。
      // 味方の組も同じ。見通しが悪い時に古い持ち場へ戻ると、城の道から外れて止まる。
      if (g.order === 'attack') {
        u.target = null; u.watch = null;
        const q = u.moralePoint;
        q.x = fp.x; q.z = fp.z;
        // 1/02 クラウドさ（姉川 act bot --mobile AB_SEED=7 ?fawhy=1：隊列の崩れの上位「味方の新手」attack・yari・遅れ 8〜13m・要の速さ 0）：
        //   的が六十m より遠い・見えない間、近い兵は皆「的の一点」へ歩き、並びが一本の流れに潰れた（遠景の兵は持ち場＋的の向きの差で並んだまま歩く＝units.js 遠景）。
        //   近い兵も遠景と同じく、的の点に自分の持ち場の並びの差を足した所へ歩かせる（十二m 内へ来たら今まで通り的そのものへ）。?k0102sf=0 で前
        if (SF0102 && (g.count ?? 0) >= 4 && !g.isPlayerSquad && u.slot != null && Math.hypot(fp.x - u.pos.x, fp.z - u.pos.z) > 12) {
          const sp = g.slotPos(u.slot, g.initial, SF_P);
          q.x = fp.x + sp.x - g.anchor.x; q.z = fp.z + sp.z - g.anchor.z;
        }
        const via = this.doorVia && !u.mounted && !g.focus.isStruct ? this.viaDoor(u, q) : null;
        if (via) { q.x = via.x; q.z = via.z; }
        u.moveTo = q;
        return;
      }
    } else if (g.focus && (!g.focus.alive || g.focus.gone || g.focus.opened || g.focus.noTarget || g.focus.team === u.team)) {
      g.focus = null;
      if (g.isPlayerSquad && this.hooks.onFocusDone) this.hooks.onFocusDone(g);
    }
    // 一時の寄せは八人まで。近くの敵には応戦し、残りは元の持ち場に残す。
    if (u._pacing === g._pacing && pacingOrderActive(g, this) && !u.mounted) {
      const close = this.nearestEnemy(u, 6, o => !o.isStruct && !o.fleeing &&
        !this.wallBetween(u.pos, -1, o.pos) && this.crowdOk(u, o));
      u.target = close; u.watch = null;
      if (!close) {
        const P = g._pacing.target, q = u.moralePoint;
        const a = Math.atan2(P.pos.x - u.pos.x, P.pos.z - u.pos.z);
        const side = (u.slot % 3 - 1) * 1.2;
        u.moveTo = localPoint(this, u, q, P.pos.x - Math.sin(a) * 2.5 + Math.cos(a) * side,
          P.pos.z - Math.cos(a) * 2.5 - Math.sin(a) * side, true);
      }
      return;
    }
    // 長柄が向かい合う所は列を優先する。刀の侍は、叩き合いで開いた所へ踏み込む。
    if (!f41m && yariLineThink(this, u, engage)) return;   // 12/27 F41 ?f41mae：詰める間は槍衾の列に留めない
    // 自分の組は、組頭（プレイヤー）に斬りかかる敵を優先して迎え撃つ
    // 本人が囲まれている（二人より多くに狙われている）時は、20m 先からでも駆け寄って、本人に打ちかかる敵の背を突く
    if (g.isPlayerSquad && (g.order === 'follow' || g.order === 'hold' || g.order === 'attack') && this.playerUnit && this.playerUnit.alive) {
      const pu = this.playerUnit;
      const dp = hyp(pu.pos.x - u.pos.x, pu.pos.z - u.pos.z);
      let press = 0;
      for (const o of this.threats || []) if (o.alive && (o.sidearm || o.type !== 'gun' && o.type !== 'bow') && hyp(o.pos.x - pu.pos.x, o.pos.z - pu.pos.z) < 6 && localClear(this, pu.pos, o.pos)) press++;
      if (dp < (press >= 2 ? 20 : 14)) {
        // まず振りかぶっている敵（threats）から、次に本人を狙う敵を
        let foe = null, fd = 1e9;
        for (const o of this.threats || []) { if (!o.alive || o.team === u.team || (!o.sidearm && (o.type === 'gun' || o.type === 'bow')) || hyp(o.pos.x - pu.pos.x, o.pos.z - pu.pos.z) > 6 || !localClear(this, u.pos, o.pos)) continue;
          let assigned = 0; for (const a of g.units) if (a !== u && a.alive && !a.fleeing && a.target === o) assigned++;
          const home = g.slotPos(u.slot, g.initial);
          const d = hyp(o.pos.x - home.x, o.pos.z - home.z) + assigned * 8; if (d < fd) { fd = d; foe = o; } }
        if (!foe) foe = this.nearestEnemy(pu, 6, (o) => (o.sidearm || o.type !== 'gun' && o.type !== 'bow') && (o.target === pu || (o.atk && o.atk.target === pu)) && localClear(this, u.pos, o.pos) && !g.units.some(a => a !== u && a.alive && !a.fleeing && a.target === o));
        if (foe) { u.target = foe; return; }
      }
      // 本人を狙う鉄砲・弓（30m 内）がいれば、ついて来い・かかれの間は、槍・刀の者のうち二人が駆けて行って黙らせる
      if (g.order !== 'hold' && u.type !== 'bow' && u.type !== 'gun' && !u.mounted && dp < 25) {
        const sh = this.nearestEnemy(pu, 30, (o) => (o.type === 'gun' || o.type === 'bow') && (o.target === pu || (o.atk && o.atk.target === pu)) && !this.wallBetween(u.pos, u.team, o.pos));
        if (sh) {
          let n = 0;
          for (const o of g.units) if (o !== u && o.alive && o.target === sh) n++;
          if (n < 2 || u.target === sh) { u.target = sh; return; }
        }
      }
    }

    let t = null;
    // 本人が近くにいる敵の槍・刀は、隊の受け持ちに関わらず本人へ寄って囲む（打つのは前の二〜三人。後ろは player_pressure が待たせる）
    {
      const PP = this.playerUnit;
      // 11/18 クラウド17（cloud-34 の写真：須根の30秒で、止まっている本人へ気づいていない松明の見張りが30m歩いて来て斬り、負傷の札）：筋書きが動かす見張り（g.scriptWatch・須根だけ）は寄せない
      if (PP && PP.alive && PP.team !== u.team && !PP.noTarget && !duelHush(this) && !u.name && !u.isLord && !u.stdHeld && !u.banner && !u.fleeing && !g.guardOn && !g.scriptWatch && !nt1231 &&
          u.type !== 'busho' && u.type !== 'porter' && u.type !== 'dummy' && !g.interiorHold && g.order !== 'retreat' && g.order !== 'assault' && g.order !== 'path' &&
          (u.sidearm || u.type !== 'bow' && u.type !== 'gun') && !u.woundOut && !u.rearWound && !u.downed && !u.climb && !u.perch) {
        const dx = PP.pos.x - u.pos.x, dz = PP.pos.z - u.pos.z, dd = hyp(dx, dz);
        if (dd < (this.playerReach || 14) && Math.abs(PP.pos.y - u.pos.y) < 2 && (u.pullUntil > this.time || (this.playerPullN || 0) < (this.playerPullMax || 3)) &&
            !this.wallBetween(u.pos, u.team, PP.pos, (u.wpnKind || u.lookWeapon) === 'spear')) {
          if (!(u.pullUntil > this.time)) this.playerPullN = (this.playerPullN || 0) + 1;
          u.pullUntil = this.time + 2.5; u.target = PP; u.watch = null; return;
        }
      }
    }
    // 槍・刀の者は、塀・柵の向こうで届かない敵を狙わない（弓・鉄砲は越えて撃てる）
    const melee = u.sidearm || u.type !== 'bow' && u.type !== 'gun';
    // 門破り専任は目の前の敵だけを払い、遠い城兵を追わず門と道順を優先する。
    // 曲がる口へ向かう途中の座標も、そのまま使う。
    if (melee && !u.mounted && g.order === 'assault' && g.assault?.gateOnly) {
      const st = g.assault(u);
      const close = this.nearestEnemy(u, 2, NE_STAND_OPEN_TEAM);
      if (close) { u.target = close; u.watch = null; return; }
      if (st && (!st.isStruct || st.alive && !st.opened && !st.noTarget && st.team !== u.team && st.maxHp < 1e8)) {
        u.target = st.isStruct ? st : null; u.watch = null;
        u.moveTo = st.isStruct ? null : st;
        return;
      }
    }
    // 自分の組の槍・刀の者は、近く（持ち場から届く所）に名のある敵（武将・侍大将）がいれば、四人まで寄ってたかって囲む
    if (g.isPlayerSquad && melee && engage > 0 && g.order !== 'retreat' && !u.mounted) {
      const boss = this.nearestEnemy(u, engage + 4, (o) => !!o.name && !o.fleeing && (o.type === 'busho' || o.type === 'samurai') && !this.wallBetween(u.pos, u.team, o.pos));
      if (boss) {
        const n = nearCount(this, u, 'boss', boss, 8);
        if (n < 4) { u.target = boss; u.watch = null; return; }
      }
    }
    // 鉄砲は、塀の向こうで見えない者（狭間にも塀の上にもいない者）を狙わない
    // 攻める徒歩も近くの敗走兵を追う。持ち場を守る隊は隊列の範囲を越えない。
    const ok = (o) => (!melee || !this.wallBetween(u.pos, u.team, o.pos, (u.wpnKind || u.lookWeapon || u.weapon) === 'spear')) && (u.type !== 'gun' || !this.hiddenBehind(u, o))
      && (u.type !== 'gun' || u.sidearm || !o.isPlayer || this.time >= 12 + (u.id % 5) * 0.7)
      && (melee || interiorShotClear(u, o) && playerShotAllows(this, u, o))
      && (!o.fleeing || u.type === 'cavalry' || u.mounted || g.isPlayerSquad || hyp(o.pos.x - u.pos.x, o.pos.z - u.pos.z) < (g.order === 'attack' ? 14 : 5))
      && (!melee || this.crowdOk(u, o));
    // 11/6 kaito BX「突っ立っていれば危ない」：本人が足を止めている間（player_pressure の playerIdle）は、射程の内の鉄砲・弓の三人に一人が本人を狙う
    // 志賀では移動中も狙う。射程・塀・同時に構える人数の制限は共通の判定を通す。
    if (!melee && (this.playerIdle || siegeRangedFocus(this.world?.def)) && u.id % 3 === 0 && u.range && !g.hidden && !g.ambush && !g.peaceful && !g.routed && g.order !== 'retreat' && g.order !== 'flee') {
      const PP = this.playerUnit;
      if (PP && PP.alive && PP.team !== u.team && hyp(PP.pos.x - u.pos.x, PP.pos.z - u.pos.z) < u.range * 0.85 && ok(PP)) { u.target = PP; u.watch = null; return; }
    }
    // K714 11/26 kaito「馬防柵に近づいても全然鉄砲隊に俺が撃たれない」：柵のすぐ内の鉄砲は、射程（100m）に入った本人も狙う（三人に一人・動いていても）。
    //   弾の当たり・傷は今のまま（竹束・伏せで防げる）。同時に構える数と組ごとの間は playerShotAllows が決める
    if (!melee && u.type === 'gun' && !u.sidearm && u.id % 3 === 1 && u.range && !g.hidden && !g.ambush && !g.peaceful && !g.routed && g.order !== 'retreat' && g.order !== 'flee') {
      const PP = this.playerUnit;
      if (PP && PP.alive && PP.team !== u.team && !PP.noTarget && !PP.invuln && hyp(PP.pos.x - u.pos.x, PP.pos.z - u.pos.z) < Math.min(100, u.range)) {
        let nf = u._k714F;
        // K826（12/07 kaito「城攻めは今は敵から鉄砲が来ない」）：塀・櫓の上に据えた撃ち手（u.perch・u.tower）も、柵の内の鉄砲と同じく本人を狙う（三人に一人）。?k826=0 で前
        if (!(u._k714T > this.time)) { u._k714T = this.time + 2; nf = !K826_OFF_T && !!(u.perch || u.tower);
        for (const s of this.structs || []) if (s.alive && !s.opened && (s.noCharge || s.horse) && s.seg && s.team === u.team && distToSeg(u.pos.x, u.pos.z, s.seg) < 12) { nf = true; break; }
        u._k714F = nf; }
        if (nf && ok(PP)) { u.target = PP; u.watch = null; return; }
      }
    }
    // 持ち場から外れても、槍の届く相手には応戦する。
    // 本人への同時攻撃数は act 側で制限し、余る兵も向き直って機をうかがう。
    if (melee && engage > 0) t = this.nearestEnemy(u, Math.min(engage, 3.5), ok);
    // 12/05 20:25 UTC クラウド 忍城の持ち主（19:40 の【次の持ち主】：筋書きが区の足軽へ付けた寄せの狙いを、次の考えが「持ち場の十五歩内の敵だけ」で外していた）：
    //   筋書きが u.keepTgtUntil を付けた間だけ、手の届く敵がいなければ付けた狙いを保つ（付けない戦は今まで通り）
    if (!t && u.keepTgtUntil > this.time) { const k = u.target; if (k && k.alive && !k.gone && !k.fleeing && !k.noTarget && k.team !== u.team) { u.watch = null; return; } }
    if (!t && (g.order === 'hold' || g.order === 'follow' || g.order === 'yari')) {
      // 持ち場から離れすぎない
      const home = g.slotPos(u.slot, g.initial);
      t = this.nearestEnemy(u, engage, (o) => hyp(o.pos.x - home.x, o.pos.z - home.z) < engage + 2 && ok(o));
    } else if (!t && engage > 0) {
      t = this.nearestEnemy(u, engage, ok);
      // 届く敵がいない時も、閉じた塀の内の敵を追わない。門攻めは assault の下知で扱う。
    }
    // 『雑兵物語』（K056）：鉄砲足軽は、射程の内に敵の騎馬がいれば、徒歩の敵より先に騎馬（の馬）を撃つ。十人に七人
    // K210（12/11 クラウド・?k210r=0 で前）：敵方に騎馬が一騎も居ない間は、この探しを呼ばない（答えは同じ。0.5秒に一度だけ数え直す）
    if (K210R && !(this._k210T > this.time)) {
      this._k210T = this.time + 0.5; const m = this._k210M || (this._k210M = {}); for (const k in m) m[k] = 0;
      for (const o of this.units) if (o.alive && o.mounted && !o.isPlayer) m[o.team] = (m[o.team] || 0) + 1;
      let all = 0; for (const k in m) all += m[k]; this._k210All = all;
    }
    if (t && !t.mounted && u.type === 'gun' && !u.sidearm && u.id % 10 < 7 && engage > 4 && (!K210R || this._k210All - (this._k210M[u.team] || 0) > 0)) {
      const rider = this.nearestEnemy(u, engage, (o) => o.mounted && !o.fleeing && !o.isPlayer && ok(o));
      if (rider) t = rider;
    }
    if (t) { u.target = t; u.watch = null; return; }
    // 火矢の弓（g.fireArrows）：射る敵がいなければ、射程の内の敵方の柵・門・小屋へ火矢を射込む
    if (u.type === 'bow' && !u.sidearm && g.order !== 'retreat' && g.fireArrows && g.fire !== false) {
      let st = null, sd = u.range * 1.4;
      for (const s of this.structs) {
        if (!s.alive || s.opened || s.noTarget || s.team === u.team || s.maxHp > 1e8 || s.fireF || s.fireProof) continue;
        const d = this.distTo(u, s);
        if (d < sd) { sd = d; st = s; }
      }
      if (st) { u.target = st; u.watch = null; return; }
    }
    u.target = null;
    // 持ち場を守る者は、少し先（30m 以内）の敵を見張る（そちらへ体を向ける）
    if (g.order === 'hold' || g.order === 'yari' || g.order === 'attack' || g.order === 'follow') {
      if (!(u.watchT > this.time) || (u.watch && !u.watch.alive)) { u.watch = this.nearestEnemy(u, 30, NE_OPEN); u.watchT = this.time + 1 + Math.random(); }
    } else u.watch = null;
    if (g.order === 'assault' && g.assault) {
      const st = g.assault(u);
      if (st && st.isStruct && st.alive && !st.opened && !st.noTarget && st.team !== u.team && st.maxHp < 1e8) { u.target = st; return; }
      // 柵ごしの目の前（3.2m）に遊び手がいれば、その前の柵を打ち破りにかかる（柵の外で棒立ちにしない）
      if (st && !st.isStruct) {
        const pf = this.playerUnit;
        if (pf && pf.alive && pf.team !== u.team && hyp(pf.pos.x - u.pos.x, pf.pos.z - u.pos.z) < 3.2) { const ws = this.wallAt(u.pos, u.team, pf.pos); if (ws && !ws.noTarget && ws.maxHp < 1e8) { u.target = ws; return; } }
        // 11/18 クラウド29（越前 act bot 531秒：不破光治の手8人が assault のまま (0,-163) の一点に重なった）：
        //   門でない攻め先へは全員が同じ一点を行き先にしていた。一人ずつ攻め先のまわり（ひまわりの種の並び・1.1m 間）へ散らして寄せる
        const sx = st.pos ? st.pos.x : st.x, sz = st.pos ? st.pos.z : st.z;
        if (Number.isFinite(sx) && Number.isFinite(sz)) {
          const m = Math.max(0, u.slot || 0) + 1, a = m * 2.39996, r = 1.1 * Math.sqrt(m), q = u._asPt || (u._asPt = { x: 0, y: 0, z: 0 });
          q.x = sx + Math.sin(a) * r; q.z = sz + Math.cos(a) * r; q.y = st.pos ? st.pos.y : (st.y || 0);
          u.moveTo = q; return;
        }
        u.moveTo = st; return;
      }
    }
    // 狭間・柵ぎわで撃っていた者は、しばらくそこに留まる（敵が見えなくなるたびに持ち場へ戻らない）
    if (u.loopP && g.order === 'hold' && u.loopT > this.time - 8) { u.moveTo = u.loopP; return; }
    if (u.loopP) this.freeSama(u);
    // 開く途中：後ろの者は、先の者が開くまで少し待ってから持ち場へ（全員が一度に動かない）
    if (!(g.isPlayerSquad && g.order === 'attack') && g._deployT > this.time - 3 && this.time - g._deployT < (u.slot / Math.max(1, g.initial)) * 2.4) { u.moveTo = null; return; }
    // 狙う枠が埋まった後列も敵の手前へ進む。組頭の後ろへ戻して突撃を止めない。
    if (g.isPlayerSquad && g.order === 'attack' && melee) {
      const ahead = this.nearestEnemy(u, g.seekRange + g.halfWidth(), (o) => !o.fleeing &&
        Math.abs(o.pos.y - u.pos.y) < 3 && !this.wallBetween(u.pos, u.team, o.pos));
      if (ahead) {
        const h = Math.atan2(ahead.pos.x - g.anchor.x, ahead.pos.z - g.anchor.z);
        const side = Math.max(-4, Math.min(4, -u.meleeSide));
        const back = Math.max(4, u.reach + 1.5), q = u.moralePoint;
        u.watch = ahead; u.pressBack = null;
        u.moveTo = localPoint(this, u, q, ahead.pos.x - Math.sin(h) * back + Math.cos(h) * side,
          ahead.pos.z - Math.cos(h) * back - Math.sin(h) * side);
        return;
      }
    }
    // 自分の組が「かかれ」のまま討つ敵がいない時は、その場で立ち尽くさず組頭（遊び手）の後ろへ寄って次を待つ
    const P = this.playerUnit;
    // 馬上の組頭の時も同じ（馬の後ろ足に掛からないよう、少し後ろへ）
    if (g.isPlayerSquad && g.order === 'attack' && P && P.alive) {
      // 12/31 クラウド v1：討つ相手が無く本人の後を追うだけの間は、「ついて来い」と同じ追いつきの足にする（坂の疲れで足が四割落ち、健やかな兵も毎秒二m で離され続けた）。?v1te=0 で前
      if (V1TE && !u.mounted) { u._sqCatch = (u.pos.x - P.pos.x) ** 2 + (u.pos.z - P.pos.z) ** 2 > 225; if (u._sqRun0 == null) u._sqRun0 = u.run; }
      const sp = g.slotPos(u.slot, g.initial), a = g.anchor, bk = P.mounted ? 8 : 6.5;   // 視点の真下を避ける（10/28）
      const q = u.moralePoint;
      q.x = P.pos.x + (sp.x - a.x) - Math.sin(P.heading) * bk; q.z = P.pos.z + (sp.z - a.z) - Math.cos(P.heading) * bk;
      // 近くでも同じ持ち場へ寄る。古い要へ戻すと二つの行き先の間で止まる。
      u.moveTo = localPoint(this, u, q, q.x, q.z); return;
    }
    // 押し合いの後ろの段：前の段が斬り合っている間は、同じ列の前の者の背（1m 後ろ）につき、槍を立てて押す（u.pressBack）
    u.pressBack = null;
    if (melee && u.type !== 'cavalry' && !u.mounted && !g.isPlayerSquad && !g.isGun && !(g.cavShare > 0.1) && g.formation === 'line' && !g.marching
      && (g.order === 'hold' || g.order === 'attack') && g._wasEng && this.time - g._wasEng < 3) {
      const { cols } = g.layout(g.initial);
      if (u.slot >= cols) {
        const fr = g.units.find((o) => o.slot === u.slot - cols);
        if (fr && fr.alive && !fr.fleeing && fr.target && fr.target.alive && !fr.target.isStruct) {
          const f = g.forward();
          u.pressBack = fr;
          u.moveTo = localPoint(this, u, u.moralePoint, fr.pos.x - f.x * 1.05, fr.pos.z - f.z * 1.05);
          return;
        }
      }
    }
    // 「攻めよ」の号令で、狙いの間合いの外（10〜35m）に敵が居るのに持ち場へ戻って立つ者は、その敵へ歩み寄る（K074 突っ立つ兵）
    if (g.order === 'attack' && !g.isPlayerSquad && !g.marching && !u.fleeing && !u.mounted && u.type !== 'gun' && u.type !== 'bow' && u.type !== 'busho' && !g.keepMoveOrder) {
      const nx = this.nearestEnemy(u, Math.min(60, Math.max(35, g.seekRange || 0)), NE_FOE_STAND_OPEN);   // 11/15 ナ三 K302：近い敵が33〜38m で号令 attack・seekRange45 なのに立つ兵（稲葉山搦手）。35m 固定を seekRange まで広げた
      // 11/14 クラウドせ K287：厚い四角の備（blockForm）は一人ずつ自分の一番近い敵へ歩くと、上から見て備が点の散らばり（天王寺 60秒で
      //   秋田・真田信吉の備 44人が持ち場から平均22m・幅40m）になった。備の中で一人の敵を分け合い（0.6秒ごと）、横の並びと後ろの列を
      //   保ったまま備ごと敵の前へ寄せる（前の列が敵の 1.2m 手前）。6m 内に敵が来た者は今まで通りその敵へ
      if (nx && g.blocky && hyp(nx.pos.x - u.pos.x, nx.pos.z - u.pos.z) > 6) {
        let foe = g._blkFoe;
        if (!(g._blkFoeT > this.time) || !foe?.alive || foe.fleeing || foe.downed || hyp(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z) > 40) { foe = g._blkFoe = nx; g._blkFoeT = this.time + 0.6; }
        const s = g.slotPos(u.slot, g.initial, u._homeProbe || (u._homeProbe = { x: 0, z: 0 }));
        const ax = foe.pos.x - g.anchor.x, az = foe.pos.z - g.anchor.z, ad = hyp(ax, az) || 1, dx = ax / ad, dz = az / ad;
        const ox = s.x - g.anchor.x, oz = s.z - g.anchor.z, side = ox * dz - oz * dx, back = Math.max(0, 4 - (ox * dx + oz * dz));
        u.moveTo = localPoint(this, u, u.moralePoint, foe.pos.x - dx * (1.2 + back) + dz * side, foe.pos.z - dz * (1.2 + back) - dx * side); u.watch = foe; return;
      }
      // 11/18 クラウド21：組の皆が同じ敵の足元の一点へ歩くと、門・堀の前で着けずに一点に重なった（小田原 688秒 新手12人 (53,-7)・241秒 井伊勢19人 (129,-75)）。
      //   持ち場の順で敵の周りの輪（1.2〜2.7m）へ分けて歩かせる。遠い間は敵の足元へ（木戸の口を真っすぐ通る筋を外さない）。
      //   遠くても足が止まった者（一息 jamT）は輪へ散らす（堀や塀の際で着けずに一点に溜まる・小田原 597秒 (51,-7)）
      if (nx) { const k = u.slot ?? u.id ?? 0, a = k * 2.4, d = hyp(nx.pos.x - u.pos.x, nx.pos.z - u.pos.z), r = (1.2 + (k % 4) * 0.5) * (u.jamT > 1.5 || u.jammed ? 1 : Math.min(1, Math.max(0, (14 - d) / 6))); const o = u._ringP || (u._ringP = { x: 0, y: 0, z: 0 }); o.x = nx.pos.x + Math.cos(a) * r; o.z = nx.pos.z + Math.sin(a) * r; o.y = u.pos.y;
        // 輪の点へ真っすぐ行けない時（木戸の柱・柵の向こう）は敵の足元へ（口を通る筋）
        const ok = r > 0 && localClear(this, u.pos, o);
        // 11/18 長篠城の持ち主（act bot 146秒：北の塀の西の槍の組5人が塀の外の寄せ手の足元へ向かい、塀ぎわ (-23,-24) の一点に重なって止まる）：
        //   塀に付いて守る組（g.wallGuard）は、輪の点も敵の足元も塀の向こうなら、塀の内の自分の持ち場で槍を出す（塀越しに届く）
        if (!ok && g.wallGuard && !localClear(this, u.pos, nx.pos)) { u.moveTo = g.slotPos(u.slot, g.initial); u.watch = nx; return; }
        // 11/18 クラウド21：足が止まり、輪の点も敵の足元も堀・柵の向こうの時は、その際に沿って持ち場の順に横へ並ぶ（小田原 222秒 新手12人が堀際 (101,-71) の一点に重なった）
        if (!ok && (u.jamT > 1.5 || u.jammed) && !localClear(this, u.pos, nx.pos)) {
          const ex = nx.pos.x - u.pos.x, ez = nx.pos.z - u.pos.z, el = hyp(ex, ez) || 1, sd = ((k % 5) - 2) * 1.3;
          u.moveTo = localPoint(this, u, u.moralePoint, u.pos.x - ez / el * sd, u.pos.z + ex / el * sd); u.watch = nx; return;
        }
        u.moveTo = localPoint(this, u, u.moralePoint, ok ? o.x : nx.pos.x, ok ? o.z : nx.pos.z); u.watch = nx; return; }
    }
    const home = g.slotPos(u.slot, g.initial);
    // 組の持ち場が畦や列の向こうでも、通れる足場を小刻みに歩く。
    u.moveTo = (g.isPlayerSquad || g.trailFollow) && g.order === 'follow'
      && this.world.def.battleKey !== 'shigisan' ? localPoint(this, u, u.moralePoint, home.x, home.z) : home;
  },

  // 乱戦すぎ対策：徒歩の槍・刀は、一つの的に一度に斬りかかれる人数を前線の幅ぶんに絞る（既に本人が狙っている的は数えない）。
  // 囲まれる迫力は残すため、的ごとに3人（正面＋両脇）までは許す。溢れた分は列を保って待つ（think の末尾の pressBack・slotPos）
  // 戦の側の doorVia（建物の口をたどる道）を、一人ずつ 0.4 秒に一度だけ聞く
  viaDoor(u, to) {
    if (!(u.doorT > this.time)) { u.doorT = this.time + 0.4; u.doorPt = this.doorVia(u, to); }
    return u.doorPt;
  },

  // 戦が進むほど、敵（本人の敵方）の打つ間が詰まる（最大二割）
  // K500（kaito 11/20「攻撃し合う速さをもう少し速く。ばたばた倒れる方が面白い」・K396 の続き）：兵どうしの打ち合いの間を全戦で 0.75 倍（両軍とも。本人は別の道）
  tierCd(u) { const P = this.playerUnit; return MELEE_TEMPO * (P && u.team !== P.team ? 1 - 0.1 * (this.tier || 0) : 1) * assistCd(this, u); },   // 負けが続いた時の手当て（battle_assist.js）

  crowdOk(u, o) {
    if (o.isStruct || o.isPlayer || u.target === o || u.type === 'cavalry' || u.mounted) return true;
    // 寄せて行く途中の者も数える（units.js が毎コマ数える _tgtN）。一人の敵に向かうのは三人まで（kaito 10/24）。
    // 名の有る武将にはたかる（kaito 11/11 天王寺 23）：名の有る敵は五人まで。
    const lim = o.type === 'busho' && o.name ? 5 : 3;
    if ((o._tgtN || 0) >= lim || u.crowdSkip === o && u.crowdSkipT > this.time) return false;
    const n = nearCount(this, u, 'attackers', o, 6);
    return n < lim;
  },

  distTo(u, t) {
    if (t.isStruct) {
      if (t.seg) return distToSeg(u.pos.x, u.pos.z, t.seg) - 0.2;
      return hyp(t.x - u.pos.x, t.z - u.pos.z) - (t.r || 1);
    }
    // 同じコマでも移動・押し出しがあれば求め直す。入れ物は作らない。
    if (u.distanceAt === this.time && u.distanceTarget === t &&
        u.distanceX === u.pos.x && u.distanceZ === u.pos.z &&
        u.distanceTX === t.pos.x && u.distanceTZ === t.pos.z) return u.distanceValue;
    u.distanceAt = this.time; u.distanceTarget = t;
    u.distanceX = u.pos.x; u.distanceZ = u.pos.z;
    u.distanceTX = t.pos.x; u.distanceTZ = t.pos.z;
    return u.distanceValue = hyp(t.pos.x - u.pos.x, t.pos.z - u.pos.z);
  },

  targetPoint(t, u = null, out = null) {
    const p = out || { x: 0, z: 0 };
    if (t.isStruct) {
      if (t.seg) {
        const s = t.seg, dx = s[2] - s[0], dz = s[3] - s[1];
        const k = u ? Math.max(0, Math.min(1, ((u.pos.x - s[0]) * dx + (u.pos.z - s[1]) * dz) / (dx * dx + dz * dz || 1))) : 0.5;
        p.x = s[0] + dx * k; p.z = s[1] + dz * k;
      } else { p.x = t.x; p.z = t.z; }
    } else { p.x = t.pos.x; p.z = t.pos.z; }
    return p;
  },
  faceTo(u, t) { const p = this.targetPoint(t, u, u._facePoint || (u._facePoint = { x: 0, z: 0 })); return Math.atan2(p.x - u.pos.x, p.z - u.pos.z); },

  // 向きを変える：なめらかに、ただし一度に回れる速さ（rad/s）には限りがある
  turn(u, h, dt, rate) {
    if (u._talkUntil > this.time && !u.atk) h = u._talkFace;   // 12/09 本人へ話しかける将は本人の方へ（busho_hanashi.js・?bhanashi=0 で前）
    if (UMA1227 && u.mounted && !u.isPlayer) {
      if (u._turnAt === this.time) { u.heading = u._turnBase; u._goalH = h; }   // 同じコマの二度目（回り道）は一度目を取り消して上書き
      else {
        u._turnAt = this.time; u._turnBase = u.heading;
        if (u._goalH != null && this.time - u._goalAt < 0.3 && Math.abs(angleDiff(u._goalH, h)) > 2.0) h = u._goalH; else { u._goalH = h; u._goalAt = this.time; }
      }
    }
    u._turnH = h; u._turnR = rate;   // 判断を休むコマも同じ向きへ回し続ける（units.js の間引き）
    const d = angleDiff(u.heading, h);
    // K629 ⑧（kaito 11/22「何もしていない兵がガチャガチャ動く」・docs/status/k629_measure.md：込め中の鉄砲の向きが毎コマ左右へ行き来）：
    //   込め中（逃げていない）の鉄砲は、小さな向き直し（0.15 未満＝約九度）をしない。的が大きく回った時だけ向く
    if (u.reload && !u.fleeing && !u.isPlayer && Math.abs(d) < 0.15) return;
    const winding = u.atk && !u.atk.gun && !u.atk.bow;
    const tracking = winding && u.atk.target?.isPlayer && this.world.def.closeCombatAssist;
    const cap = (winding ? Math.min(rate, tracking ? 3 : (u.wpnKind || u.lookWeapon) === 'spear' ? 0.85 : 1.4) : rate) * dt;
    // 道を選び直しても向きを飛ばさず、約0.15秒の追従と旋回速度の上限を保つ。
    u.heading += Math.max(-cap, Math.min(cap, d * (1 - Math.exp(-dt / 0.15))));
  },

  // 騎馬：助走をつけて突っ込み、当てたら駆け抜けて離れ、向きを変えてまた寄せる
  // K789 5・6・7 組討ちの始め（A＝攻め手・B＝受け手）。脇（1.2m 内）に人が詰まっていれば組まない（要件書 14「まわりに空きがある」）
  kumiStart(A, B) {
    let crowd = 0;
    this.forNear(A.pos.x, A.pos.z, 1.0, (o) => { if (o !== A && o !== B && o.alive && o.pos && hyp(o.pos.x - A.pos.x, o.pos.z - A.pos.z) < 1.0) crowd++; });
    if (crowd > 3) return false;
    const S = this._kumi789 || (this._kumi789 = new Set());
    const g = gtPick(this, A, B);   // ?mcgt=1：買った二人組の録り（無ければ null＝前のまま）。投げの途中で振りほどかない（tried）
    A.kumi789 = { o: B, role: 'kumiA', t: 0, dur: g ? g.dur : KUMI_DUR, hit: false, tried: !!g, gt: g };
    B.kumi789 = { o: A, role: 'kumiB', t: 0, dur: g ? g.dur : KUMI_DUR, gt: g };
    if (g) { gtDrop(this, A); gtDrop(this, B); A._gtLie = B._gtLie = null; }
    S.add(A);
    for (const x of [A, B]) { x.atk = null; x.swing = null; x.bind = null; x.stagger = 0; x.bindPoseT = 0; x.target = x === A ? B : A; }
    A.heading = A.kumi789.h = Math.atan2(B.pos.x - A.pos.x, B.pos.z - A.pos.z);
    // 無敵にしない（要件書 15）：受け手の近くの手の空いた味方は、組み付いた攻め手へ打ちかかる（割り込み）
    this.forNear(B.pos.x, B.pos.z, 7, (o) => {
      if (o === B || !o.alive || o.team !== B.team || o.isPlayer || o.fleeing || o.mounted || o.kumi789 || o.atk || o.swing || o.downed || Math.random() > 0.5) return;
      if (o.type === 'gun' || o.type === 'bow' || o.type === 'porter') return;
      o.target = A; o.aiT = 0;
    });
    if (A.camD < 40) this.play('swing', A.pos, 0.35);
    return true;
  },
  // K789 14 組討ちへ移る条件（鍔迫りの外）：とても近い（1.3m 内）所で受け合った・相手がよろめいた時に、ときどき組み付く
  kumiTry(u, t, p) {
    if (!t || t.isStruct || !t.pos || t.team === u.team || (this._kumi789?.size || 0) >= KUMI_MAX || !kumiOk(this, u) || !kumiOk(this, t)) return false;
    if (this.distTo(u, t) > 1.3 || Math.random() > p || this.wallBetween(u.pos, -1, t.pos)) return false;
    return this.kumiStart(u, t);
  },
  // 組討ちの時計を進める。組んだままなら true（その間は歩かず・打たない）
  kumiTick(u, dt) {
    const K = u.kumi789, o = K.o, oK = o && o.kumi789;
    if (!u.alive || u.gone || u.fleeing || u.downed || !o || !o.alive || o.gone || o.fleeing || !oK || oK.o !== u) { this.kumiEnd(u, null); return false; }
    if (K.role === 'kumiB') {
      // 受け手は攻め手の胸の前（0.78m）へ寄せ、向き合わせる（二人の根元を合わせる。要件書 41）
      const g = K.gt, kd = g ? g.d : 0.78;   // g：?mcgt=1 の買った組（間と向きは組ごと）
      const f = oK.h ?? o.heading, tx = o.pos.x + Math.sin(f) * kd, tz = o.pos.z + Math.cos(f) * kd;
      if (!this.world.walkable || this.world.walkable(tx, tz)) { const k = oK.t < 0.25 ? Math.min(1, dt * 10) : 1; u.pos.x += (tx - u.pos.x) * k; u.pos.z += (tz - u.pos.z) * k; }
      u.heading = g && g.back ? f : f + Math.PI;
      return true;
    }
    K.t += dt; oK.t = K.t;
    if (K.h != null) u.heading = K.h;
    // 本人が解く：受け手が力で勝れば、胸へ入られる前に突き放す
    if (!K.tried && K.t > 0.9) { K.tried = true; if (o.hp / o.maxHp > u.hp / u.maxHp * 1.25 && Math.random() < 0.35) { this.kumiEnd(u, 'shake'); return false; } }
    // 崩す（腰を入れて足を刈る）：受け手に重い一撃（倒し技）
    if (!K.hit && K.t >= (K.gt ? K.gt.hit : KUMI_HIT)) { K.hit = true; const kb = o.maxHp * 0.22 + (u.dmg || 10) * 0.5; this.damage(o, kb, u, { kind: 'blunt', raw: kb }); if (!o.alive) { this.kumiEnd(u, null); return false; } }
    if (K.t >= K.dur) { this.kumiEnd(u, 'done'); return false; }
    return true;
  },
  // 組討ちの終わり。done：受け手は膝をついたまま崩れ、攻め手はすぐ打つ／cut・shake：割り込まれた・解かれた＝二人は離れる
  kumiEnd(u, why) {
    const K = u.kumi789;
    if (!K) return;
    const o = K.o;
    u.kumi789 = null;
    if (o && o.kumi789 && o.kumi789.o === u) o.kumi789 = null;
    const A = K.role === 'kumiA' ? u : o, B = K.role === 'kumiA' ? o : u;
    if (A) this._kumi789?.delete(A);
    if (!A || !B) return;
    if (K.gt) {
      // 買った組：録りは腰の横の動きをそのまま持つ。終わりまで流れた時は、二人の置き場を録りの終わりの所へ写す。どの終わり方でも録りの重みはすぐ切る（humans_mocap.js u._gtEnd）
      if (why === 'done') for (const [x, e] of [[A, K.gt.ae], [B, K.gt.be]]) {
        const p = gtAt(x, x.heading, e);
        if (!this.world.walkable || this.world.walkable(p[0], p[1])) {
          x.pos.x = p[0]; x.pos.z = p[1]; if (this.world.heightAt) x.pos.y = this.world.heightAt(p[0], p[1]);
          // 体は録りでもうそこに在る（見える跳びではない）。瞬間移動の見張り（warp_guard.js）が元の所へ戻して滑らせないよう、見張りの覚えも同じ所へ
          if (x._wg) { x._wg.x = x.pos.x; x._wg.y = x.pos.y; x._wg.z = x.pos.z; x._wg.g = false; }
        }
      }
      gtPick_(this, A); gtPick_(this, B);
      // 受け手は寝た姿のまま 1.2 秒伏せ、0.5 秒で起き上がる（膝立ちの姿へ飛ばさない）。その間は動けない
      if (why === 'done' && B.alive) { B._gtLie = { n: 'gtL' + K.gt.n, A: this, t0: this.time, dur: 1.7 }; B.pinT = Math.max(B.pinT || 0, this.time + 1.7); }
      A._gtEnd = B._gtEnd = true;
    }
    if (why === 'done') {
      if (B.alive && !K.gt) { B.stagger = 1.1; B.lastKneelT = this.time; }
      if (A.alive) { A.cd = Math.min(A.cd || 0, 0.15); if (B.alive) A.target = B; }
    } else if (why === 'cut' || why === 'shake') {
      for (const [x, y] of [[A, B], [B, A]]) {
        if (!x.alive) continue;
        const dx = x.pos.x - y.pos.x, dz = x.pos.z - y.pos.z, dl = hyp(dx, dz) || 1;
        x.push.x += dx / dl * 1.4; x.push.z += dz / dl * 1.4;
        x.stagger = Math.max(x.stagger || 0, why === 'shake' && x === B ? 0.1 : 0.4);
      }
    }
  },
  // K789 23 騎射：馬上の弓は、的を馬の左（右へ 1.1 の向き＝左前から左横）に置いて常歩で流しながら射る。寄られたら離れ、遠ければ寄る
  kisha(u, t, d, tp, dt) {
    const r = u.ksResult || (u.ksResult = { want: null, speed: 0, face: null });
    const P = u.ksPoint || (u.ksPoint = { x: 0, z: 0 });
    const fa = this.faceTo(u, t);
    if (d > 38) { r.want = tp; r.speed = u.speed * 1.2; r.face = null; return r; }
    if (d < 9) { P.x = u.pos.x - (tp.x - u.pos.x) / Math.max(0.1, d) * 8; P.z = u.pos.z - (tp.z - u.pos.z) / Math.max(0.1, d) * 8; r.want = P; r.speed = u.run * 0.7; r.face = null; return r; }
    const hd = fa + KISHA_ANG;
    P.x = u.pos.x + Math.sin(hd) * 6; P.z = u.pos.z + Math.cos(hd) * 6;
    r.want = P; r.speed = u.speed * 0.45; r.face = hd;
    if (u.cd <= 0 && !u.atk && !(u.stagger > 0) && (u.arrowAmmo ?? 1) !== 0 && !this.wallBetween(u.pos, -1, t.pos)) {
      const dur = 2.1 + Math.random() * 0.3;
      u.atk = { t: dur, dur, target: t, bow: true, far: d > (u.range || 30) };
      u.bowElev = d > 24 ? 0.3 : 0.06;
    }
    return r;
  },
  cavalryHome(u) {
    const q = u._cvHome || (u._cvHome = { x: 0, z: 0 });
    if (!(u._cvHomeAt > this.time)) {
      u._cvHomeAt = this.time + 0.3;
      const home = u.group.slotPos(u.slot, u.group.initial); q.x = home.x; q.z = home.z;
    }
    return q;
  },
  cavalry(u, t, d, tp, dt, near) {
    if (u.stagger > 0) { const r = u.cvResult || (u.cvResult = { want: null, speed: 0 }); r.want = null; r.speed = 0; return r; }   // 止められて竿立ち
    const result = u.cvResult || (u.cvResult = { want: null, speed: 0 });
    const point = u.cvPoint || (u.cvPoint = { x: 0, z: 0 });
    if (u.cv === 'out') {
      u.cvT -= dt;
      // 十分に離れたら、向きを変えてまた寄せる
      if (u.cvT > 0 || (d < 9 && u.cvT > -2.5)) { point.x = u.pos.x + u.cvDir.x * 10; point.z = u.pos.z + u.cvDir.z * 10; result.want = point; result.speed = u.run * 0.9; return result; }
    }
    const g = u.group;
    if (u.cv === 'out' || u.cv === 'rally') {
      u.cv = 'rally'; u.charging = false;
      const home = this.cavalryHome(u);
      localPoint(this, u, point, home.x, home.z);
      if (hyp(u.pos.x - home.x, u.pos.z - home.z) > 3) { result.want = point; result.speed = u.speed * 1.4; return result; }
      if (!(g.cavRallySay > this.time - 8)) { g.cavRallySay = this.time; this.play('eshout', u.pos, 0.7); }
    }
    u.cv = 'in';
    // 騎馬の隊（三騎より多い）は、並足から早足で寄せ、号令（鬨の声）で一斉に駆け出す。一騎ずつばらばらに駆け出さない
    let hold = false;
    if (g && !(g.cavCountAt > this.time)) {
      g.cavCountAt = this.time + 0.3; g.cavReady = 0; g.cavAligned = 0;
      for (const o of g.units) if (o.alive && o.mounted && !o.fleeing && !o.noTarget && !o.woundOut && !o.rearWound && !o.downed && !(o.pinT > this.time) && !(o.stagger > 0)) {
        g.cavReady++; const home = g.slotPos(o.slot, g.initial);
        if (o.cv !== 'out' && o.cv !== 'rally' && hyp(o.pos.x - home.x, o.pos.z - home.z) < 4 && Math.abs(angleDiff(o.heading, g._face ?? g.facing)) < 0.45 && hyp(o.mv.x, o.mv.z) < o.speed * 2) g.cavAligned++;
      }
    }
    if (d > 7 && g && !u.charging && !(u.chargeCd > this.time) && g.cavReady > 3) {
      if (!(g.cavGo > this.time - 2.5) && g.cavAligned >= Math.ceil(g.cavReady * 0.7) && g.leader?.alive && !g.leader.fleeing && !g.leader.woundOut && !g.leader.rearWound && !g.leader.downed) {
        g.cavGo = this.time + 1.4;
        const L = g.leader && g.leader.alive ? g.leader : u;
        if (L.camD < 90) { this.play('eshout', L.pos, 1.1); this.play('neigh', L.pos, 0.6); }   // 駆け出す前の気配：鬨の声・いななき
      }
      hold = !Number.isFinite(g.cavGo) || this.time >= g.cavGo + 2.5 || this.time < g.cavGo;
    }
    if (d > 7 && !hold) this.startCharge(u, near);
    // 12/4 youken A7・motion_aaa 63「騎馬が来れば周囲の兵が先に反応する」クラウドわ：前は駆けて来る騎馬を、当たる瞬間まで周りの徒の兵が
    //   誰も見ず（籤の見回しのまま）、ぶつかってから初めて崩れていた。カメラの近く（45m 内）を駆けている騎馬だけ、0.6秒に一度、
    //   前寄りの18m 内の斬り合っていない徒の兵が、目→首→胸の順（lookAround の evLook）で馬の方へ振り向く（敵は七割・味方は三割。
    //   一度向いた者は馬が駆ける間その馬を追って見る）。遠くの騎馬・止まった騎馬は調べない。?k63horse=0 で前
    if (HORSE63 && u.charging && !u.offscreen && u.camD < 45 && !(u._k63T > this.time) && hyp(u.mv.x, u.mv.z) >= 3.5) {
      u._k63T = this.time + 0.6;
      const hx = u.pos.x, hz = u.pos.z, cx = hx + Math.sin(u.heading) * 6, cz = hz + Math.cos(u.heading) * 6, tm = this.time;
      this.forNear(cx, cz, 18, (o) => {
        if (o === u || !o.alive || o.isPlayer || o.mounted || o.fleeing || o.atk || o.swing || o.hit || o.downed) return;
        if (o._k63Src === u && o.evLookLeft > 0) { o.evLookX = hx; o.evLookZ = hz; o.evLookLeft = Math.max(o.evLookLeft, 0.8); return; }
        if (o.evLookCd > tm || Math.random() >= (o.team !== u.team ? 0.7 : 0.3)) return;
        if (o.target && o.target.alive && o.target.pos && o.target !== u && this.distTo(o, o.target) < 3) return;
        o._k63Src = u; o.evLookX = hx; o.evLookZ = hz; o.evLookLeft = 0.9 + Math.random() * 0.5; o.evLookCd = tm + 3;
      });
    }
    if (u.stagger > 0) { result.want = null; result.speed = 0; return result; }
    if (hold) { const home = this.cavalryHome(u); result.want = localPoint(this, u, point, home.x, home.z); result.speed = u.speed; return result; }
    if ((!t.isPlayer || (u.playerMeleeUntil > this.time || this.playerAttackers < (this.playerAtkMax || 2)) && !(this.playerCounterUntil > this.time)) && d <= u.reach + (u.charging ? 0.9 : 0.4) && (u.charging || u.cd <= 0) && !t.isStruct && !this.wallBetween(u.pos, u.team, t.pos)) {
      // 駆け足（4.5m/秒）に届かない当たりは突撃にしない（並足で触れただけの者を吹き飛ばさない）
      const was = u.charging && hyp(u.mv.x, u.mv.z) >= 4.5;
      // 疲れた馬（u.horseStam が低い）の突撃は弱い：満タンで1.8倍、尽きると1.35倍まで下がる
      const chargeMult = was ? (1 + Math.min(1.2, this.horseMomentum(u, hyp(u.mv.x, u.mv.z)) / 10)) * (0.75 + 0.25 * (u.horseStam ?? 1)) : 1;
      // 駆けながらの突きは、構えた槍がそのまま当たる（振りかぶらない）
      u.swing = { kind: was ? 'charge' : 'thrust', t: 0, dur: 0.32, at: 0, done: true, target: t, res: null, d, side: u.id % 2 ? 1 : -1 };
      if (t.isPlayer) { if (!(u.playerMeleeUntil > this.time)) this.playerAttackers++; u.playerMeleeUntil = this.time + 1.2; }
      this.strike(u, t, near, chargeMult, u.swing);
      u.strikeT = 0.2;
      u.cd = u.cdBase * (0.85 + Math.random() * 0.3) * this.tierCd(u) * (u.cdMul || 1) / (u.isPlayer ? 1 : ATK_X);
      u.charging = false; u.chargeCd = this.time + (was ? 3 : 1.5);
      // 駆け抜ける：突いたらそのまま前へ抜け、止まって斬り合わない
      let h = u.heading + (was ? 0 : (u.id % 2 ? 0.8 : -0.8));
      // K789 21 通過突き：馬は敵の真上へ突っ込まず横を通る（的の横へ 0.35 振って抜ける）。突いた後は槍を引いて手綱を取り直す（hiki）
      if (K789B) {
        if (was) { const lat = (t.pos.x - u.pos.x) * Math.cos(u.heading) - (t.pos.z - u.pos.z) * Math.sin(u.heading); h -= (Math.abs(lat) > 0.05 ? Math.sign(lat) : (u.id % 2 ? 1 : -1)) * 0.35; }
        if (!u.isPlayer) u.hiki789 = { t: 0, dur: 1.0 };
      }
      u.cv = 'out'; u.cvT = was ? 1.8 : 2.2;
      const dir = u.cvDir || (u.cvDir = { x: 0, z: 0 }); dir.x = Math.sin(h); dir.z = Math.cos(h);
      point.x = u.pos.x + dir.x * 10; point.z = u.pos.z + dir.z * 10;
      result.want = point; result.speed = u.run; return result;
    }
    result.want = tp; result.speed = u.charging || d > 5 ? u.run : u.speed * 1.4; return result;
  },
  // 駆け出す（蹄の音）。駆けている間に槍衾や柵に当たると止められる
  startCharge(u, near) {
    if (!u.mounted || u.horseBattle === 'foot') return;
    if (u.charging || u.fleeing || u.group?.routed || u.chargeCd > this.time || u.stagger > 0 || u._bandCut || nearNochargeFence(this, u)) return;
    // 疲れた馬（u.horseStam が低い）は駆け出しの立ち上がりが鈍る
    const stam = u.horseStam ?? 1;
    if (stam < 0.4) {
      if (u._chargeWait == null) u._chargeWait = this.time + (0.4 - stam) * 1.2;
      if (u._chargeWait > this.time) return;
    }
    u._chargeWait = null;
    // 敵が五歩内にいる乱戦の中では駆け出さない（駆け出して0.1秒で隣の敵に並足で触れるだけの『突撃』になる・桶狭間 11/18）。半秒に一度だけ調べる
    if (!(u._crowdChkAt > this.time)) { u._crowdChkAt = this.time + 0.5; u._crowded = !!this.nearestEnemy(u, 5, NE_FOE_UP); }
    if (u._crowded) return;
    u.charging = true; u.chargeT = this.time;
    if (near && hyp(u.vel.x, u.vel.z) > 6 && !(u.hoovesAt > this.time)) {
      // 浅瀬の駆け出しは水を蹴る音。岸の泥と川の中を耳でも分ける。
      const sound = this.world.inWaterAt(u.pos.x, u.pos.z) ? 'hoovesWadeQuick' : 'hooves';
      u.hoovesAt = this.time + 4; this.play(sound, u.pos, 1.2);
    }
  },
  // 馬の重さと実際の速さ。大きな馬・馬鎧は重く、疲れて遅ければ勢いも落ちる。
  horseMomentum(u, speed) {
    const st = u.horse && u.horse.userData.style;
    const mass = 420 + (st && st.big ? 80 : 0) + (st && st.armor ? 60 : 0);
    return Math.max(0, speed) * mass / 420;
  },
  // 胸前の当たりだけ拾う。近くの兵を間引いて調べ、巻き込むのは隣の二人まで。
  trample(u, speed) {
    if (!u.mounted || speed <= 4 || u.fleeing || u.stagger > 0 || u._trampleAt > this.time) return 1;
    u._trampleAt = this.time + 0.08;
    const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
    // 11/11 爽快感：本人が乗る馬は列を割って抜ける（広く・多く・勢いを失いにくい）。
    const me = !!u.isPlayer, maxHit = me ? 6 : 3, wide = me ? 1.7 : 0.95, reach = me ? 2.6 : 2, minLoss = me ? 0.92 : 0.78;
    let loss = 1, hits = 0;
    this.forNear(u.pos.x, u.pos.z, me ? 3.2 : 2.2, (t) => {
      if (hits >= maxHit || t === u || !t.alive || t.isStruct || t.mounted || t.invuln || t.team === u.team || t.type === 'dummy' || Math.abs(t.pos.y - u.pos.y) > 1.8 || t.group?.civ || t.__trampleT > this.time) return;
      const dx = t.pos.x - u.pos.x, dz = t.pos.z - u.pos.z;
      const ahead = dx * fx + dz * fz, lat = dx * fz - dz * fx;
      if (ahead < 0 || ahead > reach || Math.abs(lat) > wide || this.wallBetween(u.pos, u.team, t.pos)) return;
      const force = this.horseMomentum(u, speed * loss);
      t.__trampleT = this.time + 2.2;
      // 大将は固い（無双にしない）：武将は蹴倒されず、傷も浅い。馬はそこで大きく勢いを失う。
      const boss = t.type === 'busho';
      // 11/18 クラウド戸次川の持ち主：本人を踏む時は、戦が決めた本人だけの倍（g.dmgMultPlayer）で和らげる（上げはしない）。戸次川の退きで騎馬の踏み当たり48が倍を通らず倒れた
      const pm = t.isPlayer && u.group?.dmgMultPlayer != null ? Math.min(1, u.group.dmgMultPlayer) : 1;
      this._k708R = (this._k708R || 0) + 1; try { const kd = (4 + force * 1.1) * (boss ? 0.35 : 1) * pm; this.damage(t, kd, u, { pierce: true, kind: 'thrust', raw: kd }); } finally { this._k708R--; }   // K708：本物の騎馬の当たり
      this.cavalryImpact(u, t, boss ? Math.min(force * 0.5, 6) : force, lat >= 0 ? 1 : -1);
      if (boss) { loss *= 0.6; hits = maxHit; return; }
      let n = 0;
      if (force >= 7) this.forNear(t.pos.x, t.pos.z, me ? 2.3 : 1.5, (o) => {
        if (n >= (me ? 4 : 2) || o === t || o.type === 'busho' || !o.alive || o.isStruct || o.mounted || o.invuln || o.team !== t.team || o.type === 'dummy' || Math.abs(o.pos.y - t.pos.y) > 1.8 || o.group?.civ || o.__trampleT > this.time) return;
        const rx = o.pos.x - t.pos.x, rz = o.pos.z - t.pos.z;
        if (rx * rx + rz * rz > (me ? 5.3 : 2.25) || rx * fx + rz * fz < -0.4 || this.wallBetween(t.pos, t.team, o.pos)) return;
        o.__trampleT = this.time + 2.2;
        this.cavalryImpact(u, o, force * 0.7, rx * fz - rz * fx >= 0 ? 1 : -1);
        n++;
      });
      loss *= Math.max(minLoss, 1 - 1.2 / Math.max(4, force)); hits++;
      if (u.camD < 60) this.play('thud', t.pos, Math.min(1, force / 10));
      // 土煙：蹄の後ろへ、間引いて一つずつ（新しい物は作らない。既存の dustCloud を使う）
      if (force >= 6 && !(u._trDustT > this.time) && this.world.dustCloud && (u.camD ?? 0) < 70) { u._trDustT = this.time + 0.35; this.world.dustCloud(u.pos.x - fx * 1.2, u.pos.z - fz * 1.2, false, true); }
    });
    return loss;
  },
  // 既存の押し合い・被弾の入れ物を使い、強い当たりでは倒れてから起き上がる。
  cavalryImpact(u, t, force, side) {
    if (!t.alive || !t.push) return;
    const fx = Math.sin(u.heading), fz = Math.cos(u.heading), k = Math.min(8, force * 0.65);
    t.push.x += (fx * 0.8 + fz * side * 0.5) * k;
    t.push.z += (fz * 0.8 - fx * side * 0.5) * k;
    if (!t.isPlayer) {
      const down = force >= 7.5, dur = down ? 1.8 : 0.65;
      t.hit = { kind: down ? 'trample' : 'side', t: 0, dur, side, heavy: down, wkind: 'charge' };
      t.lastHit = t.hit; t.lastHitT = 0;
      t.stagger = Math.max(t.stagger || 0, dur); t.atk = null; t.swing = null;
      t.cd = Math.max(t.cd || 0, dur);
      t.mv.x *= 0.2; t.mv.z *= 0.2;
      if (t.group) {
        t.group._reformT = Math.max(t.group._reformT || 0, this.time + dur);
        t.group.formLoose = this.time; t.group._looseT = this.time;
      }
    }
  },
  // 槍衾に正面（±60°）から当たると止められる。横や後ろから突っ込めば止められない
  checkYari(u, player = null) {
    let stopped = null;
    this.forNear(u.pos.x, u.pos.z, 3.8, (o) => {
      if (stopped || !o.alive || o.dropped || o.downed || o.pinT > this.time || o.woundOut || Math.abs(o.pos.y - u.pos.y) > 1.8 || o.isStruct || o.mounted || o.fleeing || o.stagger > 0.3 || !o.group || o.group.routed || (o.wpnKind || o.lookWeapon) !== 'spear' || o.team === u.team || !yariHolds(this, o.group)) return;
      const dx = u.pos.x - o.pos.x, dz = u.pos.z - o.pos.z, d = hyp(dx, dz) || 1;
      if (d > 3.8 || (dx * Math.sin(o.heading) + dz * Math.cos(o.heading)) / d < 0.5) return;
      if ((-dx * Math.sin(u.heading) - dz * Math.cos(u.heading)) / d < 0.4 || this.wallBetween(u.pos, u.team, o.pos)) return;
      stopped = o;
    });
    if (!stopped) return false;
    // 槍衾の者が穂先を揃えて突き出し、柄が撓む
    stopped.swing = { kind: 'thrust', t: 0, dur: 0.2, at: 0, done: true, target: u, res: 'hit', d: hyp(u.pos.x - stopped.pos.x, u.pos.z - stopped.pos.z) };
    stopped.strikeT = 0.2; kickSpear(stopped.wpn, 2.5);
    // 受け止めた者は石突を地に立てて踏ん張る（1.2 秒：穂先を馬の胸の高さへ上げ、柄を大きく撓ませ、半歩押し下げられる）
    stopped.planted = this.time + 1.2; kickSpear(stopped.wpn, 3.5);
    { const f = hyp(u.pos.x - stopped.pos.x, u.pos.z - stopped.pos.z) || 1; stopped.push.x -= (u.pos.x - stopped.pos.x) / f * 2.2; stopped.push.z -= (u.pos.z - stopped.pos.z) / f * 2.2; }
    this.bleed(u, stopped, 'thrust', 1.4, 'flesh');
    if (player) {
      // 槍衾に止められても竿立ちにせず、止まるのは半秒だけ（自分の馬はスペースの時だけ竿立ち。kaito 11/6 CA）
      player.hspd = 0; player.horseStopUntil = player.rt.t + 0.5;
      player.pending = null; player.buffer = 0; player.chargeT = 0; u.swing = null; u.pAtk = null;
      u.vel.x = u.vel.z = u.mv.x = u.mv.z = 0;
      player.horseHurt(30 * (player.yariResist || 1));
      if ((player.yariWarnT ?? -99) + 8 <= player.rt.t) {
        player.yariWarnT = player.rt.t; player.rt.bark('槍衾に止められた！　横か後ろへ回れ', true);
      }
      this.play('neigh', u.pos, 0.8);
    } else this.cavalryStopped(u, stopped.pos.x, stopped.pos.z, 35);
    if (!player && this.hooks.onCavalryStopped) this.hooks.onCavalryStopped(u, stopped);
    if (u.hp <= 0) { this._k708R = (this._k708R || 0) + 1; try { this.kill(u, stopped); } finally { this._k708R--; } }   // K708：槍衾の本物の穂先
    return true;
  },
  // 騎馬が止められた：馬が竿立ちになり、しばらく動けず、そのあと退いて寄せ直す
  cavalryStopped(u, bx, bz, hurt) {
    u.charging = false; u.chargeCd = this.time + 6; u.stagger = 1.6; u.lastHitT = 0;
    // 討たれない武将は下限（WOUND_FLOOR）より下がらない
    u.hp = u.invuln ? Math.max(Math.min(u.hp, u.maxHp * WOUND_FLOOR), u.hp - hurt) : u.hp - hurt;
    const dx = u.pos.x - bx, dz = u.pos.z - bz, d = hyp(dx, dz) || 1;
    // 士気の落ちた隊の馬は怯えて、長く退いてからでないと寄せ直さない
    const gm = u.group ? u.group.morale : 100;
    u.cv = 'out'; u.cvT = 2.2 + (gm < 55 ? (55 - gm) / 12 : 0);
    const dir = u.cvDir || (u.cvDir = { x: 0, z: 0 }); dir.x = dx / d; dir.z = dz / d;
    u.mv.x = u.mv.z = u.vel.x = u.vel.z = 0;
    u.push.x = u.push.z = 0; u.atk = null; u.swing = null;
    if (u.horse && u.horse.userData.horse) u.horse.userData.horse.rear = 0.8;
    this.spark(u.pos.x, u.pos.y + 1.6, u.pos.z, 10);
    this.play('neigh', u.pos, 0.8);
  },

  act(u, dt, near) {
    u._turnH = undefined;   // このコマの判断で回した向きだけを、休むコマへ持ち越す
    const g = u.group;
    const order = signalWait(this, g, u) ? g.signalFrom : g.order;
    enduranceTick(this, u, dt);
    playerPressureTick(this);
    huTick(this);
    if (u.playerOpeningBlocked) {
      if (u.target?.isPlayer) { u.target = null; u.aiT = 0; }
      if (u.atk?.target?.isPlayer) u.atk = null;
      if (u.swing?.target?.isPlayer) u.swing = null;
      if (u.bind?.o?.isPlayer) u.bind = null;
    }
    // 戦ごとに指定された後続は、刃が当たる前に外側へ回る。指定のない戦は従来どおり。
    if (!u.isPlayer && !u.fleeing && !g.routed && !u.woundOut && !u.downed && !(u.pinT > this.time) && !u.climb && !(u.stagger > 0)) {
      const space = this.world.def.combatSpace?.(this, u);
      if (space) {
        u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = space;
        this.steer(u, dt, space, u.speed, u.heading);
        return;
      }
    }
    // 受け流しの間は、支度中の横槍もいったん引く。
    if (this.playerCounterUntil > this.time) {
      if (u.atk?.target?.isPlayer && !u.atk.ranged && !u.atk.bow) { u.atk = null; u.cd = Math.max(u.cd || 0, 0.75); }
      if (u.swing?.target?.isPlayer && !u.swing.done) { u.swing = null; u.cd = Math.max(u.cd || 0, 0.75); }
    }
    // 11/18 クラウド k365-cloud-38（野田福島の act bot：夜の段で味方が討たれて去った鉄砲を3秒以上狙った・9回）：判断の間引きを待たず外す
    if (u.target && !u.isPlayer && (u.target.alive === false || u.target.gone) && !u.target.isStruct) { u.target = null; u.aiT = 0; }
    // 下知や的の状態が変わったら、古い狙いをやめて判断し直す。
    if (u.atk && (!u.atk.target?.alive || u.atk.target.opened || u.atk.target.team === u.team ||
      !u.atk.target.isStruct && u.atk.target.noTarget ||
      (u.atk.ranged || u.atk.bow) && !(K789B && u.kisha789) && !closeShot(this, u, u.atk.target) && (!fireOK(this, g, u.atk.target) || u.atk.ranged && (this.gunHold(g, u, u.atk.target) || !gunArcAllows(this, g, u, u.atk.target))))) {
      u.atk = null; u.aiT = 0; u.cd = Math.min(u.cd, 0.2);
    }
    if (!u.isPlayer && !u.fleeing && !g.routed && !u.sidearm && !u.mounted && ((u.type === 'gun' && u.gunAmmo === 0) || (u.type === 'bow' && u.arrowAmmo === 0))) this.drawSidearm(u);
    // 11/18 クラウドす（高遠の見回り）：持ち場（hold・狭間）を守る射手は寄られても下がれず、四m 内では撃てない（d>4 の時だけ放つ）。
    //   搦手の備えの弓が二〜三歩の敵を前に八十秒立ち尽くした。二歩半の内に敵が二秒居続けたら脇差を抜いて斬り合う（半秒に一度だけ調べる）
    if (!u.isPlayer && !u.fleeing && !g.routed && !u.sidearm && !u.mounted && (!u.atk || u.__besideT > 3) && (u.type === 'gun' || u.type === 'bow') && !((u._closeChkT = (u._closeChkT || 0) - dt) > 0)) {
      u._closeChkT = 0.5;
      // K639 ⑤（kaito 11/22「鉄砲隊は詰められたら刀を抜いて戦う」）：三歩半の内に敵が一秒居たら脇差を抜く（前は二歩半・二秒で、斬られるまで筒を抱えていた）
      const e = this.nearestEnemy(u, 3.5, NE_FOE_CLOSE_OPEN);
      if (!e) u._closeT = 0;
      else if ((u._closeT = (u._closeT || 0) + 0.5) >= 1) { this.drawSidearm(u); u.target = e; u.watch = null; }
    }
    // K645③：脇差を抜いた鉄砲足軽は、六m 内に敵がいないまま三秒たてば、足もとの筒を拾って撃ち戻る（弾の尽きた者・逃げる者は拾わない）
    if (!K645_OLD && u._gunKit && u.sidearm && !u.isPlayer && !u.fleeing && !g.routed && !u.mounted && u.gunAmmo !== 0 && !u.swing && !u.bind && !(u.atk && !u.atk.ranged) &&
      !((u._pickChkT = (u._pickChkT || 0) - dt) > 0)) {
      u._pickChkT = 0.5;
      const e = this.nearestEnemy(u, 6, NE_FOE_CLOSE);
      if (e) u._pickT = 0;
      else if ((u._pickT = (u._pickT || 0) + 0.5) >= 3) { u._pickT = 0; if (!this.pickGun(u)) u._gunKit = null; }
    }
    // 判断の間引きを待たず、崩れた瞬間から斬撃と一騎討ちをやめる。
    if (!u.isPlayer && (g.routed || u.fleeing) && !(u.cornerUntil > this.time && u.cornerFoe?.alive) && (u.target || u.atk || u.swing || u.bind)) {
      u.target = null; u.atk = null; u.swing = null; u.bind = null;
      this.think(u);
    }
    // 狙えない（隠れて待つ）敵兵は打ち込まない。打ち返せない一撃で遊び手を削らない。
    if (!u.isPlayer && u.noTarget && !u.isStruct && !u.dying && this.playerUnit && u.team !== this.playerUnit.team &&
        (u.target || u.atk || u.swing || u.bind)) {
      u.target = null; u.atk = null; u.swing = null; u.bind = null;
    }
    if (u.target && (!u.target.alive || u.target.opened || u.target.noTarget || u.target.team === u.team)) { u.target = null; u.aiT = 0; }
    let want = null, face = null;
    let speed = u.speed;
    let k466sp = 0;   // K466：組の要に付いて駆ける馬の将の速さ（下の馬の上限 u.run を越えてよい分）
    // 狙っている間に霧へ隠れた相手は撃たず、近くの敵を探し直す。
    //   同じ相手の見通しは 0.1 秒ごとに調べ直す（斬り合う間も毎コマ煙の粒を全てたどらない）
    if (u.target && !u.target.isStruct) {
      if (!targetSees(this, u, u.target)) { u.target = null; u.aiT = 0; }
    }
    if (u.atk && (u.atk.ranged || u.atk.bow) && !u.atk.target.isStruct &&
        !targetSees(this, u, u.atk.target, u.atk.t <= dt)) { u.atk = null; u.cd = 0.4; }
    if (u.stagger > 0) u.stagger = Math.max(0, u.stagger - dt);
    if (u.hiki789 && (u.hiki789.t += dt) > u.hiki789.dur) u.hiki789 = null;
    if (u.fallenLookLeft > 0) u.fallenLookLeft = Math.max(0, u.fallenLookLeft - dt);
    if (u.evLookLeft > 0) u.evLookLeft = Math.max(0, u.evLookLeft - dt);
    // 鍔迫り合いの決着：力（残りの体力）と運で押し勝った方が、相手を大きく崩す（膝をつかせる）
    if (u.bind && (u.bind.t -= dt) <= 0) {
      const o = u.bind.o; u.bind = null;
      if (o && o.alive && u.alive && o.team !== u.team && !o.fleeing && !o.group?.routed &&
          this.distTo(u, o) < 2.5 && !this.wallBetween(u.pos, -1, o.pos)) {
        const win = u.hp / u.maxHp * (0.6 + Math.random()) > o.hp / o.maxHp * (0.6 + Math.random());
        const lo = win ? o : u, hi = win ? u : o;
        // K789 5 鍔迫りから組討ちへ：近い（1.6m 内）・二人とも組める・周りに空き（味方が脇に詰まっていない）時の半分は、押し勝った方が武器の腕を押さえて組み付く
        if (K789B && this.distTo(u, o) < 1.6 && kumiOk(this, u) && kumiOk(this, o) && (this._kumi789?.size || 0) < KUMI_MAX && Math.random() < 0.7 && this.kumiStart(hi, lo)) { /* 組討ちへ */ }
        else {
        lo.stagger = 1.0; lo.lastKneelT = this.time; hi.stagger = 0; hi.cd = Math.min(hi.cd, 0.1);
        const dx = lo.pos.x - hi.pos.x, dz = lo.pos.z - hi.pos.z, dl = hyp(dx, dz) || 1;
        lo.push.x += dx / dl * 3; lo.push.z += dz / dl * 3;
        }
      }
    }
    // 組討ちの間は二人を合わせた所に置き、歩かず・打たず（kumiTick が時計を進め、崩し・解けを決める）
    if (u.kumi789 && this.kumiTick(u, dt)) {
      u.atk = null; u.swing = null; u.bind = null; u.moveTo = null;
      u.mv.x = u.mv.z = u.vel.x = u.vel.z = 0; u.push.x = u.push.z = 0; u.moving = 0; return;
    }
    if (u.pinT > this.time || u.downed) {
      u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null;
      u.mv.x = u.mv.z = u.vel.x = u.vel.z = 0;
      u.push.x = u.push.z = 0; u.moving = 0; return;
    }
    if (u.relT > 0) u.relT = Math.max(0, u.relT - dt);
    if (u.hit) { u.hit.t += dt; if (u.hit.t > u.hit.dur) u.hit = null; }
    // 群がる後続は、前の敵の背で待つ。本人の背へ回って退き口を塞がない。
    const front = u.playerQueueFront;
    if (u.playerQueue && u.target?.isPlayer && front?.alive && !u.fleeing && !g.routed &&
        !u.woundOut && !u.climb && !(u.stagger > 0)) {
      // 前の打ち手の後ろの扇で待ち、味方の向き（退き口）の90°は空ける。角度と間合いは player_pressure.js が決める。
      const p = u.target, a = u.playerQueueA ?? Math.atan2(front.pos.x - p.pos.x, front.pos.z - p.pos.z);
      const r = u.playerQueueR ?? 5.2;
      const q = localPoint(this, u, u.moralePoint, p.pos.x + Math.sin(a) * r, p.pos.z + Math.cos(a) * r);
      if (u.atk?.target === p && !u.atk.ranged && !u.atk.bow) u.atk = null;
      if (u.swing?.target === p) u.swing = null;
      u.charging = false; u.cd = Math.max(u.cd || 0, 0.3); u.guarding = Math.max(u.guarding || 0, 0.3);
      this.steer(u, dt, q, u.speed, this.faceTo(u, p));
      return;
    }
    // 一騎打ち：見届ける者は輪になって見守り、名乗りと鍔迫り合いの間は敵将も足を止める
    if (this.duel && (u.duelW || u === this.duel.foe) && !u.fleeing && !g.routed) {
      const r = this.duelAct(u);
      if (r) { this.steer(u, dt, r.want, r.speed, r.face); return; }
    }
    // 振り出した武器：穂先・刃が届いた時に当たりを決める（振る前・届く前には当たらない）
    if (u.swing) {
      const s = u.swing;
      s.t += u.isPlayer ? dt : dt * ATK_X;
      // 振りの加速に一度だけ音を添える。中断やコマ飛びの後に古い風切り音を残さない。
      if (s.soundTimed && !s.soundDone && s.t >= Math.max(0, s.dur * s.at - 0.08)) {
        s.soundDone = true;
        if (!s.done && s.t <= s.dur * s.at + 0.06 && !u.hit && !(u.stagger > 0) && !u.downed)
          this.swingSound(u, s.kind);
      }
      // 突きは力を込める短い息、斬りは振り下ろす息。兵ごとに間を少しずらす。
      // コマが飛んで既に刃が届く時を過ぎたら、遅れて打ち込みの声だけを出さない。
      if (this.world.def.individualMeleeCalls && !s.callDone &&
          s.t >= Math.max(0, s.dur * s.at - Math.min(
            (s.kind === 'thrust' || s.kind === 'tsuki' ? 0.07 : 0.1) + u.id % 4 * 0.012,
            s.dur * s.at * 0.4))) {
        s.callDone = true;
        if (!s.done && s.t <= s.dur * s.at + 0.06) this.meleeCall(u, s.kind, s.target);
      }
      if (!s.done && s.t >= s.dur * s.at) { s.done = true; this.landSwing(u, s, near); }
      if (s.t >= s.dur + 0.3) u.swing = null;
    }
    if (moraleAct(this, u, dt)) return;
    if (cavalryDismountTick(this, u, dt)) return;
    // 鉄砲が狙っていた的が（味方の手で）倒れた：死んだ者を撃たず、筒を下ろして次の的を探す
    if (u.atk && u.atk.ranged && !u.atk.target.isStruct && !u.atk.target.alive) {
      if (u.target === u.atk.target) u.target = null;
      u.atk = null; u.cd = Math.min(u.cd, 0.2);
    }
    if (u.atk) {
      const a = u.atk;
      a.t -= u.isPlayer ? dt : dt * ATK_X;
      if (a.ranged) {
        // 鉄砲：火蓋を切り、台尻を頬に付けて狙い、引き金を落とす（火皿の口薬が先に光り、すぐ筒の薬に移る）
        // 引き金を引く〇・八秒前から狙いを固定する。横への回避を追わない。
        // 既存の攻撃の入れ物へ座標を残し、毎コマ新しい物を作らない。
        if (a.t <= 0.8 && a.x === undefined) { a.x = a.target.pos.x; a.y = a.target.pos.y; a.z = a.target.pos.z; }
        if (a.t <= 0.1 && !a.pan) { a.pan = true; this.panFlash(u, near); }
        // 11/18 cloud-31：塀の調べは構える前（targetPoint・高さ無し）と同じ点で。的の足元の高さで調べると、低い所の的へ向けた狭間の筒が
        //   毎回放つ時に塞がれ（長島の城の鉄砲 百二十秒に発砲0）、構えては下ろすを繰り返していた
        // 12/12 10時 UTC クラウド 小牧の持ち主（K639「鉄砲隊は詰められたら刀を抜いて戦う」・act bot 0954 の681秒：続きの段の『後を追う鉄砲組』が一・二 m から
        //   背・横へ 20 ずつ撃ち続け本人が倒れた）：構えた後に的が一・五 m の内へ詰めて来たら、放たずに筒を置いて脇差を抜く（塀越しは今まで通り）。?k1212pb=0 で前
        if (K1212PB && a.t <= 0 && !u.isPlayer && !u.sidearm && a.target.alive && !a.target.isStruct && a.target.team !== u.team &&
            hyp(a.target.pos.x - u.pos.x, a.target.pos.z - u.pos.z) < 1.5 && !this.wallBetween(u.pos, -1, a.target.pos)) {
          u.atk = null; u.cd = 0.4; u.aiT = 0; this.drawSidearm(u); u.target = a.target; u.watch = null;
        } else if (a.t <= 0 && a.target.alive && !a.target.isStruct && (a.target.team === u.team || this.shotBlocked(u, a.flat || (a.flat = { x: a.x, z: a.z })) || this.allyInLine(u, a.target, hyp(a.x - u.pos.x, a.z - u.pos.z), a))) {
          // 構えた後に味方や塀が射線へ入ったら、弾を使わず筒を下ろす。
          u.atk = null; u.cd = 0.4; u.aiT = 0;
        } else if (a.t <= 0) {
          u.atk = null;
          const ok = this.fireGun(u, a.target, null, a);
          // 不発でも口薬と火縄を整える時間を取る。雨の間は次も撃てない
          this.startReload(u);
          this.gunRotate(u);
          // 11/18 cloud-31：筒先が塀・竹束に当たって放てなかった時（muzzle・弾も火薬も使わない）は二十秒の込め直しをせず、三秒で構え直す
          //   （鳶ヶ巣で三十五発のうち八発、撃たないまま二十秒の込め直しをしていた）
          // 11/19 cloud-31：雨で火縄が濡れて二度続けて不発なら、構えを繰り返さず脇差に持ち替える（越前・越前一向一揆で撃つ真似の九割が不発だった）
          if (!ok && this.lastGun?.u === u && this.lastGun.reason === 'wet' && !u.isPlayer && (u._wetN = (u._wetN || 0) + 1) >= 2) this.drawSidearm(u);
          else if (ok) u._wetN = 0;
          if (!ok && this.lastGun?.u === u && this.lastGun.reason === 'muzzle') { u.cd = Math.min(u.cd, 3); if (u.reload) u.reload.dur = Math.min(u.reload.dur, 3); u.aiT = 0; }
          // 敵の鉄砲組が揃えて放った直後は、弾込めの間（遊び手に知らせる。組ごとに 20 秒に一度）
          if (g.isGun && g.vCall > this.time - 1 && g.team !== (this.playerUnit ? this.playerUnit.team : 0) && !(g.reloadCallT > this.time - 20) && this.hooks.onFoeReload) { g.reloadCallT = this.time; this.hooks.onFoeReload(g); }
        } else face = a.x === undefined ? this.faceTo(u, a.target) : Math.atan2(a.x - u.pos.x, a.z - u.pos.z);
      } else if (a.bow) {
        // 弓：番えて、打ち起こし、引き分け、会で狙いを定めて離れ
        const tg = a.target.alive && !a.target.noTarget ? a.target : null;
        // 離れの〇・六秒前から的を固定する。倒れた的から別の人へ飛び移らない。
        if (tg && tg.isPlayer && a.t <= 0.6 && a.x === undefined) { a.x = tg.pos.x; a.y = tg.pos.y; a.z = tg.pos.z; }
        // 引く間は体を横に開く（左の肩を的へ）ので、向きを少し右へ
        if (tg) face = this.faceTo(u, tg) + (K789B && u.kisha789 && u.mounted ? KISHA_ANG : a.dur - a.t > 0.8 ? 0.3 : 0);
        // 12/19 15 UTC クラウド 伏見の持ち主（act bot の⑥：長束勢の弓三が本人の一m 内で射て、斬り合いの最中に矢の傷が重なった）：
        //   鉄砲（K1212PB）と同じく、引いた後に的が一・五m の内へ詰めて来たら離さずに弓を置いて脇差を抜く（塀越し・馬の上は今まで通り）。?k1219bpb=0 で前
        if (K1219BPB && a.t <= 0 && tg && !u.isPlayer && !u.sidearm && !u.mounted && !tg.isStruct && tg.team !== u.team &&
            hyp(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < 1.5 && !this.wallBetween(u.pos, -1, tg.pos)) {
          u.atk = null; u.cd = 0.4; u.aiT = 0; this.drawSidearm(u); u.target = tg; u.watch = null;
        } else if (a.t <= 0) {
          u.atk = null; u.relT = 0.55;
          if (tg) this.shoot(u, tg, null, a.x === undefined ? null : a);
          u.cd = u.cdBase * (0.8 + Math.random() * 0.5) * (a.far ? 1.7 : 1) / (u.isPlayer ? 1 : ATK_X);   // 遠矢は引きが重く、間を空けて射る
        }
      } else if (a.t <= 0) {
        u.atk = null;
        u.cd = u.cdBase * (0.85 + Math.random() * 0.45) * this.tierCd(u) * (g.morale < 40 ? 1.35 : 1) * (1 + 0.35 * (u.fat || 0)) * (1 + 0.3 * wound789(u)) * (a.target?.isPlayer ? 0.5 : 1) * (a.target && !a.target.isPlayer ? NPC_TEMPO : 1) * (K1211_23 && a.target?.isPlayer && u.name && (u.type === 'busho' || u.isOfficer || u.isTaisho) ? 0.6 : 1) * (u.cdMul || 1) / (u.isPlayer ? 1 : ATK_X);   // 12/12 関ヶ原 E1：戦が武将ごとに間を詰める（既定 1）   // 12/11 kaito_play_1211 の23：敵武将は本人へ続けて打つ   // 疲れた者は手が遅い。本人を相手にする者は間を詰めて続けて打つ（K360⑦）。12/04 youken C2（kaito「敵が自分をあまり攻撃してこない。攻撃の間を短く」）：0.75→0.5
        this.startSwing(u, u.forceKind || a.kind || 'thrust', a.target);
        if (u.swing) { u.swing.heavy = !!a.heavy; u.swing.fast = !!a.fast; }
        if (a.fast && u.swing) u.swing.dur *= 0.7;
      } else face = this.faceTo(u, a.target);
    } else if (u.target && u.target.alive) {
      const t = u.target;
      const d = this.distTo(u, t);
      // K291：通常の撃ち合いは三十メートル前後まで引きつける。
      // 届く上限とは分け、矢合わせの遠矢と櫓・狭間の射撃は残す。
      const shotRange = u.type === 'gun' || u.type === 'bow'
        ? (t.isPlayer && gunHeavy(this) ? Math.max(u.range || 0, 80) : u.perch || g.interiorHold || this.atLoop(u) ? u.range
          : Math.min(u.range, g.longShot || (u.type === 'bow' && u.openingShot ? 60 : t.isPlayer && u._k714F && !K714_OLD ? 100 : t.isPlayer && gunHeavy(this) ? 80 : u.type === 'gun' && !t.isPlayer && !TEPPO1205_OLD ? (TEPPO1215 && !g.isPlayerSquad ? 130 : 50) : 30))) : 0;   // 12/05 kaito「鉄砲隊が目の前にいても撃っていない」：平地の鉄砲は敵兵へ五十m（有効の届き）から撃つ（三十m では寄る敵が六m の内へ入るまでの間が短く、ほとんど撃たなかった。本人へは三十m のまま）   // K714（12/1 iMac JPjoy）：柵のすぐ内の鉄砲が本人を狙った時は三十m に縛らず射程（百m まで）で撃つ（前は本人を的にしても三十m の外では一発も撃たなかった）。11/18 cloud-31：g.longShot＝高みから撃ち下ろす組（道明寺の小松山）は遠くから撃つ
      const tp = this.targetPoint(t, u, u.cvTarget || (u.cvTarget = { x: 0, z: 0 }));
      const fa = Math.atan2(tp.x - u.pos.x, tp.z - u.pos.z);
      const mixing = !t.isPlayer && !t.isStruct && frontlineMelee(this, u) && (u.aiRow > 0 || t.yariOpenUntil > this.time || u.yariOpenUntil > this.time);
      // 11/21 クラウド（K431 本能寺）：def.playerReachPlus＝本人へ打ちかかる間合いを足す（刃が届く上限は army_combat の reach+0.6 のまま）。
      //   本能寺の寺内では侍（reach 1.8 → 1.66m）が本人の一・七〜二・四m で回り込みを繰り返し、狙うのに振らなかった
      const meleeReach = mixing ? Math.min(u.reach * 0.92, 1.15 + u.id % 3 * 0.45) : t.isPlayer && !u.mounted ? (!t.mounted && this.world.def.playerSpearReach && (u.wpnKind || u.lookWeapon || u.weapon) === 'spear' ? this.world.def.playerSpearReach : Math.min(u.reach * 0.92 + (this.world.def.playerReachPlus || 0), this.world.def.closeCombatAssist ? 3.5 : t.mounted && (u.wpnKind || u.lookWeapon || u.weapon) === 'spear' ? 3.3 : 2.6)) : u.reach * 0.92;
      // 12/05 クラウド 道明寺の持ち主（K582 通しの三回に一回『無傷で25〜39人』）：def.playerSpearReach＝徒の槍が徒の本人へ突く間合い（置けばその長さで突く。置かない戦は今まで通り u.reach×0.92 と 2.6m の小さい方）。
      //   道明寺の bot の数え（三本・〇・三秒ごと）で、本人の三m 内で本人を狙い打つ間の空いた敵の多くが 2.6〜3m で寄り続けて振らず、受けた刃の傷は足軽0だった。槍の届き（spearReach 約2.9m＋0.7）の内なので当たりは変えない
      // 11/18 クラウド イ四・難（K362 真田丸「馬上の本人に足軽の刃が当たらない」）：徒の槍は馬上の者へ槍の長さいっぱい（三・三m）から突き上げる。
      //   二・六m まで詰める決まりのままでは、駆ける馬（足 6.6）に徒（4.3）が追い付けず、act bot 420秒で本人へ届いた刃は二つ（受け・具足）だった
      const spear = (u.wpnKind || u.lookWeapon || u.weapon) === 'spear';
      // 打ち終わりも二人の枠を保つ。後続は槍先の外へ回り、反撃の間には踏み込まない。
      const meleeWait = t.isPlayer && (u.sidearm || u.type !== 'gun' && u.type !== 'bow') &&
        (!(u.playerMeleeUntil > this.time) && this.playerAttackers >= (this.playerAtkMax || 2) || this.playerCounterUntil > this.time);
      if (meleeWait && !u.swing) {
        // 11/21 K469（kaito「意味のない動きを止める」・戸次川 act bot 248秒：伊集院久宣の旗本が本人の四m 内で六秒なにもしない）：
        //   本人の枠を三秒待っても空かない者は、本人のそば（六m 内）の本人の組・味方へ斬りかかる（四秒は本人へ呼び戻さない）。そばに味方が無ければ今まで通り待つ
        if (!(u._mwL > this.time - 0.6)) u._mwS = this.time;
        u._mwL = this.time;
        if (this.time - u._mwS > 3 && !u.name && u.type !== 'busho') {
          u._mwS = this.time;
          const o = this.nearestEnemy(u, 6, NE_FOE_RANK2);
          if (o) { u.target = o; u.pullUntil = 0; u.mwOffUntil = this.time + 4; u.watch = null; u.moveTo = null; return; }
        }
        let base = Math.atan2(u.pos.x - tp.x, u.pos.z - tp.z);
        // 11/18 有岡（def.flankWaiters）：順を待つ者の三人に一人は、本人の構えの正面を外して脇へ回り込む（町筋の斬り合いで正面だけを受けていれば済む形を崩す）
        if (t.isPlayer && this.world.def.flankWaiters && u.id % 3 === 0 && t.heading != null) { const fl = this.world.def.flankAng || 1.75; base = t.heading + (u.id % 2 ? fl : -fl); }   // def.flankAng：脇へ回る角（八王子は背へ回らぬよう浅く）
        const a = base + (u.id % 2 ? 1 : -1) * 0.22;
        // 順を待つ者も遠巻きに構えて待たず、すぐ打てる間合いまで駆け寄って囲む（kaito 11/1 C）
        const r = Math.max(2.8, Math.min(3.6, u.reach + 0.6));
        want = localPoint(this, u, u.moralePoint, tp.x + Math.sin(a) * r, tp.z + Math.cos(a) * r);
        u.charging = false;
        this.steer(u, dt, want, hyp(want.x - u.pos.x, want.z - u.pos.z) > 2 ? u.run : u.speed, fa);
        return;
      }
      // 近い敵から目を離さず、回り込みも引き足も行う。
      if (!u.mounted && !t.isStruct && d < 12) face = fa;
      if (u.mounted && u.type === 'cavalry' && t.isStruct && u.cv === 'out' && !u.fleeing && !(u.stagger > 0) && (u.cvT -= dt) > 0) {
        // 柵に止められた騎馬は、いったん退いてから寄せ直す
        want = u.cvPoint || (u.cvPoint = { x: 0, z: 0 });
        want.x = u.pos.x + u.cvDir.x * 10; want.z = u.pos.z + u.cvDir.z * 10; speed = u.run * 0.8;
        if (u.cvT <= dt) u.cv = 'in';
      } else if (K789B && u.kisha789 && u.mounted && !t.isStruct && !u.fleeing) {
        const r = this.kisha(u, t, d, tp, dt);
        want = r.want; speed = r.speed; if (r.face != null) face = r.face;
      } else if (u.mounted && u.type === 'cavalry' && !t.isStruct && !u.fleeing) {
        const r = this.cavalry(u, t, d, tp, dt, near);
        want = r.want; speed = r.speed;
        if (!want) face = null;
      } else if (u.type === 'gun' && !u.sidearm && !t.isStruct && d < 2.2 && !u.isPlayer && !u.mounted && !(u.sideTry > 0) && (u.sideTry = 1) && Math.random() < 0.35) {
        // 寄られた鉄砲足軽の三人に一人ほどは、鉄砲を置いて脇差を抜く（台尻で殴り合わない）
        this.drawSidearm(u);
      } else if (spear && u.type === 'ashigaru' && !u.sidearm && !t.isStruct && d < 1.3 && !u.isPlayer && !u.mounted && !u.perch &&
          (g?.integrity ?? 100) < 40 && !(u.spearTry > 0) && (u.spearTry = 1) && Math.random() < 0.3) {
        // 11/11 要件12：戦列が崩れ（整い40未満）懐へ入られた槍足軽は、長い槍を捨てて脇差を抜く（長槍は乱戦で万能にしない）
        this.drawSidearm(u);
      } else if (TEPPO1215B && u.type === 'gun' && !u.mounted && !u.sidearm && !u.isPlayer && !t.isStruct && g && !g.isPlayerSquad && !g.interiorHold && !u.perch && !this.atLoop(u) &&
          !this.gunGated(g) && d > 2.2 && (d < 12 || u._yrBack && d < 20) && t.type !== 'gun' && t.type !== 'bow' && u.reload && u.reload.dur - u.reload.t > 6 && (u._yrS = yariScreen(this, g))) {   // 刃で寄る敵だけ・込めが六秒より多く残る時だけ（込め終える者はその場で撃つ）
        // ②込め直しの間に寄られた鉄砲は、味方の槍の組の奥（敵から見て後ろ・六m）へ退いて込める
        const o = u._yrS, q = o.anchor || o.units[0].pos, dq = Math.max(0.1, hyp(q.x - t.pos.x, q.z - t.pos.z));
        u._yrBack = true; u.rangedBack = false;
        want = localPoint(this, u, u.moralePoint, q.x + (q.x - t.pos.x) / dq * 6 + ((u.id % 5) - 2) * 1.6, q.z + (q.z - t.pos.z) / dq * 6);
        speed = u.run; face = null;
      } else if (!u.mounted && !u.sidearm && (u.type === 'gun' || u.type === 'bow') && !t.isStruct &&
          !g.interiorHold && !u.perch && !this.atLoop(u) && (d < 6 || u.rangedBack && d < 10) && !gunPointBlank(u, d)) {
        // 射手は組の下知にかかわらず間合いを取り直す。狭間・塀上の持ち場は保つ。
        u.rangedBack = true;
        const dl = Math.max(0.1, d);
        want = localPoint(this, u, u.moralePoint, u.pos.x - (tp.x - u.pos.x) / dl * 6, u.pos.z - (tp.z - u.pos.z) / dl * 6);   // K629 ③③：切り込まれたら六m 下がる（前は四m）
        speed = u.run; face = fa;
      } else if (u.type === 'gun' && !u.sidearm && !t.isStruct && (d > 4 || gunPointBlank(u, d)) && d <= shotRange) {
        u.rangedBack = false; if (!u.reload && !(u.cd > 2)) u._yrBack = false;
        // K644：鉄砲の弾を同じ敵へ重ねない（設楽原の柵の一斉射は十六発が同じ四人へ集まった）。他の鉄砲が狙っている敵なら、届く内で誰も狙っていない近い敵へ替える（〇・五秒に一度・十人まで）
        if (!K644_OLD && !t.isPlayer && !u.isPlayer && g && !g.isPlayerSquad) {
          const AM = this._aimed || (this._aimed = new Map());
          const rec = AM.get(t);
          if (rec && rec.u !== u && rec.u.alive && rec.until > this.time) {
            if (!(u.spreadT > this.time)) {
              u.spreadT = this.time + 0.5; let n = 0;
              const alt = this.nearestEnemy(u, shotRange, (o) => o !== t && !o.isStruct && !o.civ && !o.noTarget && !o.isPlayer && n++ < 10 &&
                !((AM.get(o)?.until || 0) > this.time) && Math.abs(o.pos.y - u.pos.y) < 6 && !this.hiddenBehind(u, o));
              if (alt) { u.target = alt; AM.set(alt, { u, until: this.time + 1.6 }); }
            }
          } else AM.set(t, { u, until: this.time + 1.6 });
          // K643：討たれた兵を600人まで抱えていた（金ヶ崎 10分で290）。二秒に一度、切れた狙いと死んだ敵を外す
          if (AM.size > 32 && !(this._aimedSweep > this.time)) { this._aimedSweep = this.time + 2; for (const [k, v] of AM) if (v.until < this.time || !k.alive) AM.delete(k); }
        }
        // 鉄砲：足を止めて狙いを定め、撃つ（撃てば長い装填）。段を組んだ隊は、前の段の者だけが撃つ
        face = fa;
        let ready = !t.isPlayer || this.time >= 12 + (u.id % 5) * 0.7;
        // 持ち場に据えた撃ち手（u.perch：櫓・塀の足場・舟）は、そこが段の場所。隊の段の並びへ歩かせず、その場で撃つ（11/6 根来の頼み・全戦）
        if (this.gunGated(g) && !this.atLoop(u) && !u.perch) {
          const sp = g.slotPos(u.slot, g.initial);
          const ds = hyp(sp.x - u.pos.x, sp.z - u.pos.z);
          // K653①：持ち場の点が柵・杭と重なって着けない時（一・五秒の間に〇・三m も縮まない）は、押し続けずその場で止まって構える
          const stuck = ds > 0.45 && !K653_OLD && gunPostStuck(u, ds, this.time);
          if (ds > 0.45 && !stuck) { want = sp; speed = ds > 3 ? u.run : u.speed; }
          ready = (ds < 1.1 || stuck && ds < 4) && this.gunFront(u);
        }
        // 自分の方の塀・柵が撃つ線をさえぎる時は撃たない。狭間の後ろや柵のすぐ後ろへ寄って、そこから撃つ
        const wb = this.shotBlocked(u, tp);
        if (wb) {
          ready = false;
          const p = this.loopPost(u, tp, wb);
          const dp = p ? hyp(p.x - u.pos.x, p.z - u.pos.z) : 0;
          if (dp > 0.12 && !(K653_OLD || !gunPostStuck(u, dp, this.time))) ready = true;   // K653①：柵ぎわへ寄り切れない時は、寄った所から杭の間を撃つ
          else if (dp > 0.12) { want = p; speed = dp > 3 ? u.run : u.speed; }
          else if (!p && !u.isPlayer && wb.seg && !/柵/.test(wb.name || '')) {
            // 11/18 長篠城の持ち主：狭間が皆ふさがった鉄砲は塀ぎわへ押し寄せて重ならず、三〜七m 後ろで横に散って順を待つ（二の手）
            const [ax, az, bx, bz] = wb.seg, sx = bx - ax, sz = bz - az, l2 = sx * sx + sz * sz || 1, L = Math.sqrt(l2);
            //   基は組の並びの持ち場（人ごとに間が空いている）。塀から三m 内に入る持ち場だけ、塀から離して置き直す
            const nx = -sz / L, nz = sx / L, sd = (u.pos.x - ax) * nx + (u.pos.z - az) * nz > 0 ? 1 : -1;
            const w = u._waitPt || (u._waitPt = { x: 0, z: 0 });
            if (g && g.slotPos && u.slot != null) { const sp = g.slotPos(u.slot, g.initial); w.x = sp.x; w.z = sp.z; }
            else { w.x = u.pos.x; w.z = u.pos.z; }
            const off = (w.x - ax) * nx * sd + (w.z - az) * nz * sd;
            if (off < 3.2) { const k = off >= 0 ? 3.2 : 3.2 - off + (u.id % 3) * 1.2; w.x += nx * sd * k; w.z += nz * sd * k; }
            const dw = hyp(w.x - u.pos.x, w.z - u.pos.z);
            if (dw > 0.6 && this.world.walkable(w.x, w.z)) { want = w; speed = u.speed; }
          }
        } else if (this.atLoop(u)) u.loopT = this.time;
        // 塀の向こうに隠れた者（狭間にも塀の上にも見えない者）は撃たない
        if (ready && this.hiddenBehind(u, t)) {
          ready = false;
          // 11/8 critic60 山中 11「構えたまま撃たない」：塀の陰の的を構えて待ち続けず、二秒で見える別の敵へ筒を向け直す
          u.hidBlk = (u.hidBlk || 0) + dt;
          if (u.hidBlk > 2 && !(u.hidSeekT > this.time)) {
            u.hidSeekT = this.time + 2; let n = 0;
            const alt = this.nearestEnemy(u, u.range, (o) => o !== t && !o.isStruct && !o.civ && !o.noTarget && n++ < 6 && Math.abs(o.pos.y - u.pos.y) < 6 && !this.hiddenBehind(u, o) && !this.shotBlocked(u, o.pos));
            if (alt) { u.target = alt; u.hidBlk = 0; }
          }
        } else if (ready) u.hidBlk = 0;
        if (t.isPlayer && this.time < 12 + (u.id % 5) * 0.7) ready = false;
        // 一斉射の下知を受けた時点で、弾込め済みだった射手だけが一発放つ。
        if (g.salvoOnly && u.salvoAt !== g.salvoAt || !gunArcAllows(this, g, u, t)) ready = false;
        // 的の先も含め、弾の通り道に味方がいれば撃たずに待つ
        if (ready && u.cd <= 0 && this.allyInLine(u, t, d)) {
          ready = false;
          // 11/6 kaito 九-4「鉄砲隊は構えたら必ず撃つ」：段に据えた列で前の味方に射線を塞がれ続ける者は、射線の空いた別の敵へ筒を向け直す（一秒半に一度・六人まで調べる）
          u.lineBlk = (u.lineBlk || 0) + dt;
          if (u.lineBlk > 0.5 && !(u.lineSeekT > this.time)) {   // K645③：射線が味方に塞がれたら、0.5秒で射線の空いた別の敵へ筒を向け直す（前は1.5秒・六人まで）
            u.lineSeekT = this.time + 0.5; let n = 0;
            const alt = this.nearestEnemy(u, u.range, (o) => o !== t && !o.isStruct && !o.civ && !o.noTarget && n++ < (KAGE_OLD ? 14 : 32) && Math.abs(o.pos.y - u.pos.y) < 6 &&
              !this.allyInLine(u, o, hyp(o.pos.x - u.pos.x, o.pos.z - u.pos.z)) && !this.hiddenBehind(u, o));
            if (alt) { u.target = alt; u.lineBlk = 0; }
          }
          // 構えたまま立ち尽くさない：射線が空く横へずれる（段に据えた列も、二秒塞がれ続けたら持ち場を離れて横へ。狭間・櫓は保つ）。
          //   ずれても塞がれたままなら、次は逆の横へ大きく出る（同じ所を行き来して立ち尽くさない）
          if ((!this.gunGated(g) || u.lineBlk > 2) && !this.atLoop(u) && !u.perch) {
            if (!(u.lineStepT > this.time)) { u.lineStepT = this.time + 2.5; u.lineSide = u.lineSide ? -u.lineSide : Math.random() < 0.5 ? -1 : 1; u.lineFar = Math.min(4.5, (u.lineFar || 1.5) + 1); }
            const s = (u.lineSide || 1) * (u.lineFar || 2);
            want = localPoint(this, u, u.moralePoint, u.pos.x + (tp.z - u.pos.z) / Math.max(0.1, d) * s, u.pos.z - (tp.x - u.pos.x) / Math.max(0.1, d) * s);
            speed = u.speed;
          }
        }
        // 号令を待つ鉄砲組（holdFire）は、込めたまま「放て」を待つ
        // 段を組んだ隊は、組頭の「放て」で前の段がそろって撃つ（最初の者が構えてから 0.8 秒待って号令。0.25 秒の間に構えている者だけが撃つ）
        let vol = false;
        // 自分（プレイヤー）の近くの敵の鉄砲組（6 挺より多い）も、段を組んでいなくても「構え」から揃えて放つ。構えから放つまでの間を長く取る（食らう前の一瞬の間）
        const P0 = this.playerUnit;
        const foeLine = !TOFF && !g.p7 && g.isGun && g.count >= 6 && P0 && P0.alive && g.team !== P0.team && Math.abs(P0.pos.x - u.pos.x) + Math.abs(P0.pos.z - u.pos.z) < u.range + 20;
        const cs = closeShot(this, u, t);
        { const dg = this.gStat(u).dg; dg.n++; if (!ready) dg.notReady++; if (u.cd > 0) dg.cd++; if (this.gunHold(g, u, t) && !cs) dg.hold++; if (g.fire === false && !cs) dg.nofire++; if (wb) dg.wb++; }
        // K246（kaito 11/11「鉄砲は撃ちまくらず一斉射」）：段を組まない鉄砲組（四人以上・自分の組でない）も、込め終えた者が組の四割そろうまで待って揃えて放つ（八秒待って二人、十二秒で一人でも放つ）。
        //   近すぎる敵（closeShot）と、筋書きの一斉射（salvoOnly）・段の号令（gunGated）はそのまま
        const massVolley = !TOFF && !cs && !g.salvoOnly && !g.isPlayerSquad && g.isGun && g.count >= 4 && !this.gunGated(g) && !foeLine;
        if (massVolley && ready && u.cd <= 0 && !(u.stagger > 0) && !this.gunHold(g, u, t) && g.fire !== false) {
          if (!K644_OLD) g._mvGo = sectorGo(this, g);
          else if (!(g._mvChkT > this.time)) {
            g._mvChkT = this.time + 0.25;
            let n = 0, rdy = 0;
            for (const o of g.units) if (o.alive && o.type === 'gun' && !o.fleeing && !o.woundOut && !o.sidearm && o.gunAmmo !== 0) { n++; if (!o.reload && !(o.cd > 0)) rdy++; }
            if (!(g._mvFirst > 0) || this.time - (g._mvSeen || 0) > 1) g._mvFirst = this.time;   // 込めの間（誰も構えない間）が空いたら待ちの始まりを取り直す
            g._mvSeen = this.time;
            const w = this.time - g._mvFirst;
            // K644（kaito 11/23「一部隊の一斉射で相当な数の敵がバタバタ倒れるべき」）：四割で放つと八挺の組が四発ずつばらばらに鳴っていた（設楽原の柵）。七割そろうまで待つ
            g._mvGo = rdy >= Math.max(3, Math.ceil(n * (K644_OLD ? 0.4 : 0.7))) || w > 8 && rdy >= 2 || w > 12;
          }
          if (!g._mvGo) ready = false;
        }
        if (ready && u.cd <= 0 && !(u.stagger > 0) && (cs || !this.gunHold(g, u, t) && fireOK(this, g, t)) && (this.gunGated(g) || foeLine || massVolley)) {
          if (!(g.vCall > this.time - 0.25)) {
            const wait = foeLine ? 2.5 : 0.8;
            g.vCall = this.time + wait;
            const L = g.leader && g.leader.alive ? g.leader : u;
            // 戦固有の知らせが声まで受け持つ時は、共通の組頭の声を重ねない。
            const called = foeLine && this.hooks.onFoeVolleyCall?.(g, L, wait) === true;
            if (!called && L.camD < 70) this.play(this.world.def.gunReadySound || (this.world.def.scriptedBattleCries ? 'soldier_fire' : 'eshout'), L.pos, 0.5);
          }
          if (this.time < g.vCall) ready = false; else vol = true;
        }
        // P7（K427）：塀の上・櫓の一斉射（wall_volley.js の「放て」で弾込め済みの者に渡した一発）は、組ごとに一人ずつへ絞らず揃って放つ（構えの声で既に二秒待った）
        if (g.p7 && g.salvoOnly && u.salvoAt === g.salvoAt) vol = true;
        if (ready && playerShotAllows(this, u, t, vol) && u.cd <= 0 && !(u.stagger > 0) && (cs || !this.gunHold(g, u, t) && fireOK(this, g, t)) && Math.abs(angleDiff(u.heading, fa)) < 0.5) {
          // 一挺は二秒半前に予告。一斉射は既に列の予告で待ったので、号令後に放つ。
          const aimMe = t.isPlayer;
          const dur = aimMe ? (vol ? 0.9 : d < 45 ? 1.2 : 2.5) : (vol && !aimMe ? 0.12 + Math.random() * 0.16 : 0.45 + u.windup * (0.8 + Math.random() * 0.4));
          if (aimMe) u.shotWarnUntil = Math.max(u.shotWarnUntil || 0, this.time + dur);
          if (aimMe && !vol && this.hooks.onGunAtPlayer && !(u.aimWarnT > this.time - 3)) { u.aimWarnT = this.time; this.hooks.onGunAtPlayer(u); }
          if (aimMe) g.playerAimAt = this.time;
          u.atk = { t: dur, dur, target: t, ranged: true };
          u.lineBlk = 0; u.lineFar = 0;
          if (aimMe && !this.playerShotAimers.includes(u)) this.playerShotAimers.push(u);
          // 火縄の煙を先に見せる。発射直前の火皿の火とは分ける。
          if (near) this.smoke(u.pos.x, u.pos.y + 1.5, u.pos.z, 0, 0, 0.35);
        }
      } else if (u.type === 'gun' && !u.sidearm && !t.isStruct && d > shotRange) {
        // 11/18 cloud-31：込め直しの間は歩かずその場で込める（歩くと込めが進まず、長島の城の鉄砲は狭間と前を行き来して二百四十秒に一発だった）
        // 12/05 kaito「敵が来るまでは鉄砲を構えて待ち、射程に入った瞬間に一斉に撃つ」：届きの外でも三十五m 先までの敵へは走り寄らず、その場で筒を向けて待つ（構えの姿）。
        //   十秒待っても入って来ない時だけ、歩いて四秒寄って、また待つ（寄らない敵の前で立ち尽くさない）
        const gWait = !TEPPO1205_OLD && !u.isPlayer && !g.isPlayerSquad && !g.marching && order !== 'move' && d <= shotRange + 35;
        if (u.reload && u.cd > 0) face = fa;
        else if (gWait && (u._gwT = (u._gwT || 0) + dt) < 10) face = fa;
        else if (gWait) { want = tp; speed = u.speed; face = fa; if (u._gwT > 14) u._gwT = 0; }
        else { want = tp; speed = u.run; }
      } else if (u.type === 'bow' && !u.sidearm && t.isStruct && g.fireArrows && g.fire !== false) {
        // 火矢：届く所（射程の 0.9）まで寄り、足を止めて射込む
        if (d > u.range * 0.9) { want = tp; speed = u.run; }
        else {
          face = fa;
          if (u.cd <= 0 && Math.abs(angleDiff(u.heading, fa)) < 0.6 && !(u.stagger > 0)) { const dur = 1.9 + Math.random() * 0.4; u.atk = { t: dur, dur, target: t, bow: true }; u.bowElev = d > 20 ? 0.35 : 0.12; }
        }
      } else if (u.type === 'bow' && !u.sidearm && !t.isStruct && (d < 4 || u.bowBack && d < 9) && order !== 'hold' && order !== 'yari') {
        // 弓兵は間合いを詰められたら、背を向けて走って下がり（9m 離れるまで振り返らない）、離れてから向き直って番える
        u.bowBack = true;
        const dl = Math.max(0.1, d);
        want = localPoint(this, u, u.moralePoint, u.pos.x - (tp.x - u.pos.x) / dl * 4, u.pos.z - (tp.z - u.pos.z) / dl * 4); speed = u.run;
      } else if (u.type === 'bow' && !u.sidearm && !t.isStruct && d > 4 && (g.fire !== false || closeShot(this, u, t))) {
        u.bowBack = false; u.rangedBack = false;
        const farShot = !!u.openingShot && d <= Math.min(u.range, 60) && !(this.rain > 0.5);
        if (d <= shotRange * (1 - 0.35 * (this.rain || 0)) || farShot) {
          face = fa;
          // 自分の方の塀・柵が前にある時：近くの狭間へ寄って射る。狭間が無ければ塀の上越しに高く射上げる（塀のすぐ後ろからは射ない）
          let clear = true;
          const wb = this.shotBlocked(u, tp);
          if (wb) {
            const p = this.loopPost(u, tp, wb);
            const dp = p ? hyp(p.x - u.pos.x, p.z - u.pos.z) : 0;
            if (p && dp > 0.12) { want = p; speed = dp > 3 ? u.run : u.speed; clear = false; }
            else if (distToSeg(u.pos.x, u.pos.z, wb.seg) < 2.5) clear = false;
          } else if (this.atLoop(u)) u.loopT = this.time;
          // 組の弓は支度が終わった者から揃えて引く
          const volley = g.bowT > this.time - 0.9 && u.cd <= 0;   // 一斉射でも手の支度を省かない
          // P7（K427・11/20）：塀の上・櫓の弓（g.p7）は wall_volley.js の「構え」の号令でだけ番え、鉄砲の放ちと同じ一瞬に離す
          if (clear && (!g.p7 || volley) && playerShotAllows(this, u, t) && (u.cd <= 0 || volley) && Math.abs(angleDiff(u.heading, fa)) < 0.6 && !(u.stagger > 0)) {
            // 番える 0.8・打ち起こし 0.5・引き分け 0.7・会。組の一斉射では、先に番えた者の離れにそろえる（0.1 秒の内に放つ＝矢の雨）
            if (!(g.bowT > this.time - 0.9)) g.bowT = this.time;
            const dur = Math.max(1.4, g.bowT + 2.3 - this.time) + Math.random() * 0.1;
            if (t.isPlayer) g.playerAimAt = this.time;
            u.atk = { t: dur, dur, target: t, bow: true, far: d > u.range };
            if (t.isPlayer && !this.playerShotAimers.includes(u)) this.playerShotAimers.push(u);
            u.bowElev = d > 24 ? Math.min(0.75, 0.3 + (d - 24) / 50) : wb ? 0.5 : 0.04;
          }
        } else { want = tp; speed = u.run; }
      } else if (u.combatRetreat && !u.mounted && (d > meleeReach || u.cd > 0 || u.stagger > 0)) {
        want = u.moveTo; face = fa; speed = u.speed * 0.75;
      } else if (d > meleeReach || (u.charging && t.isStruct)) {
        // （本人へは 2.6m まで詰めてから打つ。長柄の間合いの外から一方的に打たれて、本人の突きが届かないことが無いように）
        // 本人へは走って向かう（kaito 11/1 C：のろのろ歩いて寄らない）
        want = tp; speed = d > 6 || order === 'attack' || t.isPlayer ? u.run : u.speed;
        // 槍は組の向きと持ち場の幅を保って踏み込む。刀は横へ回る。
        if (spear && !mixing && !t.isStruct && !u.mounted && d < 12 && !g.isPlayerSquad && !u.combatRetreat) {
          const h = g._face ?? g.facing, fx = Math.sin(h), fz = Math.cos(h);
          const side = Math.max(-meleeReach * 0.4, Math.min(meleeReach * 0.4, (g.anchor.x - tp.x) * fz - (g.anchor.z - tp.z) * fx + (u.meleeSide || 0)));
          // 敵が備の後ろへ抜けた時は、列へ戻らずその場で向き直る。
          if ((tp.x - u.pos.x) * fx + (tp.z - u.pos.z) * fz > 0)
            want = localPoint(this, u, u.moralePoint, tp.x - fx * meleeReach * 0.85 + fz * side, tp.z - fz * meleeReach * 0.85 - fx * side);
        }
        // 行き先は兵の入れ物を使い回す。
        if (!t.isStruct && !u.mounted && !spear && d < 8 && !u.combatRetreat && !(this.duel && this.duel.foe === u)) {
          const a = t.heading + (u.id % 3 === 1 ? 1 : -1) * (1.25 + (u.id % 2) * 0.85);
          const r = meleeReach * 0.88;
          want = localPoint(this, u, u.moralePoint, t.pos.x + Math.sin(a) * r, t.pos.z + Math.cos(a) * r);
        }
        // 自分の組が名のある敵を囲む：真正面へ団子にならず、組頭（本人）の側から左右と背へ回り込んで間合いに入る
        if (g && g.isPlayerSquad && t.name && !t.isStruct && (t.type === 'busho' || t.type === 'samurai') && d < 9 && !u.mounted && this.playerUnit) {
          const P = this.playerUnit, base = Math.atan2(P.pos.x - t.pos.x, P.pos.z - t.pos.z);
          const a = base + RING_OFF[u.slot % 5], r = u.reach * 0.85;
          const q = localPoint(this, u, u.moralePoint, t.pos.x + Math.sin(a) * r, t.pos.z + Math.cos(a) * r);
          // 回り込む先がもうすぐ目の前なら、そのまま打ちかかる
          if (hyp(q.x - u.pos.x, q.z - u.pos.z) > 0.8) want = q;
        }
        // 加勢は本人の左右から入る。背へ戻る本人と正面でぶつからない。
        // 11/14 クラウド：相手が門・柵（struct）だと t.pos が無く TypeError で戦が落ちた（木津川口・大坂冬の大手門）
        if (u.playerHelpUntil > this.time && this.playerUnit?.alive && !u.mounted && d < 9 && t.pos) {
          const p = this.playerUnit, a = Math.atan2(p.pos.x - t.pos.x, p.pos.z - t.pos.z) + u.playerHelpSide * 1.1;
          const r = meleeReach * 0.85;
          want = localPoint(this, u, u.moralePoint, t.pos.x + Math.sin(a) * r, t.pos.z + Math.cos(a) * r);
        }
        // 建物の中：相手との間に壁・襖があれば、戦の側が教える口（戸・襖の開き）を通って回る（doorVia）。
        //   まっすぐ寄るだけだと、壁の向こうの相手へ向いたまま突っ立っていた（本能寺の御殿。10/10 kaito「敵勢攻めてこない」）
        if (this.doorVia && !u.mounted && !t.isStruct && want) {
          const via = this.viaDoor(u, want);
          if (via) { want = via; speed = u.run; }
        }
        // 騎馬は柵へも駆けて当たる（正面から当たると止められる）
        if (u.type === 'cavalry' && d > 7) this.startCharge(u, near);
        if (u.charging) speed = u.run;
      } else if (t.isPlayer && u.guarding > 0) {
        // 槍先を合わせて半歩退く。相手が打ち終えた隙には構えから突き返す。
        face = fa;
        if ((t.swing && t.swing.done || t.guard && u.cd <= 0) && u.cd <= 0) u.guarding = 0;
        if (d < meleeReach * 0.65 && !u.mounted) {
          const q = u.moralePoint;
          q.x = u.pos.x - Math.sin(fa) * 0.8; q.z = u.pos.z - Math.cos(fa) * 0.8;
          want = q; speed = u.speed * 0.45;
        }
      } else if (t.isPlayer && !(u.playerMeleeUntil > this.time) && this.playerAttackers >= (this.playerAtkMax || 2) && !u.stagger) {
        // 二人が打つ間も、ほかの兵は近い間合いで槍を支え、刀は横の隙を探す。
        const base = Math.atan2(u.pos.x - tp.x, u.pos.z - tp.z);
        const a = base + (u.id % 2 ? 1 : -1) * (spear ? 0.12 : 0.38);
        const r = meleeReach + 0.45;
        want = localPoint(this, u, u.moralePoint, tp.x + Math.sin(a) * r, tp.z + Math.cos(a) * r);
        face = fa; speed = hyp(want.x - u.pos.x, want.z - u.pos.z) > 2 ? u.run : u.speed;
      } else {
        face = fa;
        // 武将は足軽ひとりと延々打ち合わない：手の空いた旗本（同じ隊の者）を二人まで前へ呼び、自分は半歩下がる
        if (u.type === 'busho' && t.isPlayer && !u.mounted && !(this.duel && this.duel.foe === u) && !(u.callT > this.time)) {
          u.callT = this.time + 3;
          let k = 0;
          this.forNear(u.pos.x, u.pos.z, 8, (o) => { if (k < 2 && o !== u && o.alive && o.group === g && !o.fleeing && !(o.target && o.target.alive) && o.type !== 'gun' && o.type !== 'bow') { o.target = t; k++; } });
          if (k) { u.stepBackT = this.time + 1.2; if (u.camD < 30) this.play('eshout', u.pos, 0.6); }
        }
        if (u.stepBackT > this.time && u.cd > 0.2 && !(K1211_23 && u.type === 'busho' && t.isPlayer && u.hp > u.maxHp * 0.5)) { want = localPoint(this, u, u.moralePoint, u.pos.x - Math.sin(fa) * 1.5, u.pos.z - Math.cos(fa) * 1.5); speed = u.speed * 0.5; }
        // 侍と武将は、打つ間の空いた時に相手の周りを小さく回り込み、間合いを測る（足軽のように棒立ちで打ち合わない）
        if (!g.interiorHold && (u.type === 'ashigaru' || u.type === 'samurai' || u.type === 'busho') && t.isPlayer && !u.mounted && u.cd > 0.4 && !(u.guarding > 0) && !(u.stepBackT > this.time)) {
          const side = u.id % 2 ? 1 : -1, r = meleeReach * 0.95;
          let a0 = Math.atan2(u.pos.x - t.pos.x, u.pos.z - t.pos.z) + side * (spear ? 0.1 : 0.5);
          // 伊賀の夜討ちの出だしだけ、侍の回り込み先を本人の前の半円に収める。
          if (g.faction === 'iga' && this.igaRaidFrontUntil > this.time)
            a0 = t.heading + Math.max(-1.15, Math.min(1.15, angleDiff(t.heading, a0)));
          const q = u.moralePoint;
          q.x = t.pos.x + Math.sin(a0) * r; q.z = t.pos.z + Math.cos(a0) * r;
          want = q; speed = u.speed * 0.55;
        }
        // 崩れかけ（士気 32 未満）の者は、打ち終えると前を向いたまま小さな歩幅で後ずさる
        if (g.morale < 32 && !g.noRout && u.cd > 0.3 && !u.mounted) { want = localPoint(this, u, u.moralePoint, u.pos.x - Math.sin(fa) * 1.1, u.pos.z - Math.cos(fa) * 1.1); speed = u.speed * 0.3; }
        // 一騎打ちの敵将：打つ間の空いた時は、間合いを測って左右へ回り、ときどき踏み込むふり（誘い）を見せる
        if (this.duel && this.duel.foe === u && t.isPlayer && u.cd > 0.15 && !(u.stagger > 0)) {
          const D = this.duel;
          if (this.time > D.sideT) {
            D.sideT = this.time + 1.4 + Math.random() * 1.8; D.side = Math.random() < 0.5 ? 1 : -1; D.rr = u.reach + 0.8 + Math.random() * 1.3;
            if (Math.random() < 0.3) { D.feintT = this.time + 0.4; if (near) this.play('eshout', u.pos, 0.5); }
          }
          const fe = D.feintT > this.time, r = fe ? u.reach * 0.75 : D.rr;
          const a0 = Math.atan2(u.pos.x - t.pos.x, u.pos.z - t.pos.z) + D.side * 0.42;
          D.want.x = t.pos.x + Math.sin(a0) * r; D.want.z = t.pos.z + Math.cos(a0) * r;
          want = D.want; speed = u.speed * (fe ? 1.2 : 0.55);
        }
        // 自分（プレイヤー）を前にした侍・足軽は、ときどき構えの姿勢をとる
        //   （kaito 11/1 C：ゆっくり構えて待つのをやめる。構えは稀にして、すぐ斬りかかる）
        if (t.isPlayer && u.cd > 0.2 && !(u.guardCd > this.time) && u.type !== 'bow' && Math.random() < dt * (u.isOfficer ? (K1211_23 && u.type === 'busho' && u.team !== this.playerUnit?.team ? 0.15 : 0.6) : 0.2)) {
          u.guarding = 0.45 + Math.random() * 0.4; u.guardCd = this.time + 2.2;
        }
        if (u.cd <= 0 && !(u.stagger > 0) && !u.swing && Math.abs(angleDiff(u.heading, fa)) < 0.6 && (!this.hooks.beforeMelee || this.hooks.beforeMelee(u, t))) {
          const D = this.duel && this.duel.foe === u ? this.duel : null;
          const heavy = D ? this.time >= D.heavyT : !!(u.isOfficer && !(u.officerHeavyT > this.time));
          const kind = heavy ? ((u.wpnKind || u.lookWeapon) === 'sword' ? 'kesa' : u.mounted ? 'thrust' : 'slam') : this.meleeKind(u, t, d);
          // 侍と武将は三度に一度、二段の拍子：長く溜めてから速く振る（拍子を読ませない）
          const two = (u.type === 'samurai' || u.type === 'busho') && Math.random() < (K1211_23 && u.type === 'busho' && t.isPlayer ? 0.12 : 0.3);
          let dur = heavy ? Math.max(1.15, u.windup * 1.8) : u.windup * (kind === 'slam' ? 1.4 : 1) * (0.9 + Math.random() * 0.3) * (two ? 1.5 : 1);   // 11/17 K360⑦：本人へだけ足していた振りかぶりの〇・一二秒を外す
          // K789 47・48 疲れと手傷は溜めに出る（振りかぶりが重い。重い一撃の長さは変えない）
          if (K789 && !heavy) dur *= 1 + 0.2 * Math.max(0, (u.fat || 0) - 0.3) / 0.7 + 0.25 * wound789(u);
          // 12/11 kaito_play_1211 の23「敵武将の攻撃が遅い」：本人へ打つ敵の名のある武将は、溜めを三割短く（?k1211_23=0 で前）
          if (K1211_23 && t?.isPlayer && u.name && (u.type === 'busho' || u.isOfficer || u.isTaisho)) dur *= 0.7;
          if (IK1227T && !u.name && !heavy) dur = Math.max(dur, 1 + Math.random() * 0.6);   // 12/27 kaito「一振り・一突きに 1〜2 秒かかる（刀も槍も重い）」：名の無い兵の振りかぶり〜当たり（?death1227=1 の陰・docs/specs/death_root_1227.md）
          u.guarding = 0;
          // 組の長柄の叩きは、隊で一つの拍子（1.4秒ごと）に打ち下ろしを揃える（『雑兵物語』穂先の拍子を揃えて打つ）。
          //   溜めを次の拍子まで延ばすだけ（振り上げて待つ）。本人を狙う一撃と重い一撃は揃えない。
          if (kind === 'slam' && !heavy && !t.isPlayer && g && (g.formation === 'line' || g.formation === 'yari') && !u.mounted) {
            if (g._slamBeat0 == null) g._slamBeat0 = Math.random() * 1.4;
            const land = this.time + dur, k = Math.ceil((land - g._slamBeat0) / 1.4);
            dur += Math.max(0, g._slamBeat0 + k * 1.4 - land);
          }
          u.atk = { t: dur, dur, target: t, kind, slam: kind === 'slam', fast: heavy || two, heavy };
          if (heavy) { if (D) D.heavyT = this.time + 6; else u.officerHeavyT = this.time + 7; if (near) this.play('eshout', u.pos, 0.8); }
          // 11/20 K463 クラウド k365-cloud-40：振り終えた後も一・四秒枠を握り、同時に斬る四人の枠が空かず振りが少なかった（姉川の真ん中で四十人が狙い三十秒に二十六太刀）。振り終えたら〇・五秒で次に譲る（同時に斬る数は今のまま）
          if (t.isPlayer) { if (!(u.playerMeleeUntil > this.time)) this.playerAttackers++; u.playerMeleeUntil = this.time + dur + 0.3; if (near) this.play('tick', u.pos, 0.8); }
          if (near && this.hooks.onWindup) this.hooks.onWindup(u, t);
        }
      }
      u.settled = false;
    } else if (u.moveTo) {
      // 11/20 K452（全戦の棒立ち・足踏み）：待つ備（stay・hold）の兵が、歩けない所・人垣の向こうの持ち場へ4秒で0.6m も進めない時は、
      //   下知と行き先が変わらない間、立つ所を持ち場にして落ち着く（田野の滝川の後備えが持ち場の5〜13m 手前で20秒以上足踏みした）。遠い兵は units.js の u._farPin
      const NP = u._nearPin;
      //   12/25 クラウド 信貴山：sc の印の留め（b_shigisan.js K1225NP の輪への置き直し）は stay でない組でも効かせる。印は信貴山だけが付ける
      if (NP) { if (NP.o === order && NP.s === g.signalSerial && (g.stay || NP.sc) && !u.target && !u.fleeing && hyp(u.moveTo.x - NP.qx, u.moveTo.z - NP.qz) < 3) u.moveTo = NP.pt; else u._nearPin = null; }
      const dx = u.moveTo.x - u.pos.x, dz = u.moveTo.z - u.pos.z;
      const d = hyp(dx, dz);
      {
        const PC = u._nearPinChk || (u._nearPinChk = { x: u.pos.x, z: u.pos.z, t: 0 });
        if (g.stay && order === 'hold' && !u.target && !u.fleeing && !u._nearPin && !u.isPlayer && d > 1.6) {
          if ((PC.t += dt) > 4) {
            if (hyp(u.pos.x - PC.x, u.pos.z - PC.z) < 0.6 && !(this.solids?.length && this.solidBlocked(u, u.pos.x, u.pos.z))) u._nearPin = { pt: { x: u.pos.x, z: u.pos.z }, qx: u.moveTo.x, qz: u.moveTo.z, o: order, s: g.signalSerial };
            PC.t = 0; PC.x = u.pos.x; PC.z = u.pos.z;
          }
        } else { PC.t = 0; PC.x = u.pos.x; PC.z = u.pos.z; }
      }
      // 敵へ寄せる途中の詰まりは到着ではない。止めると moving が戻らず、jammed が解けなくなる。
      // 11/5 kaito BQ「ぐちゃぐちゃに動き回る」：かかれの隊も、持ち場が止まっていて的の無い者は持ち場で落ち着く（足踏みで列を崩さない）
      const busy = u.fleeing || order === 'retreat' || order === 'attack' && (g.anchorSpeed >= 0.3 || d > (u.jammed ? JAMR(g) : 1.6) || u.target?.alive) ||
        u._pacing === g._pacing && pacingOrderActive(g, this) ||
        (g.focus && g.focus.alive) || u.confused > 0 || g.regroupT > 0;
      // 持ち場に着いたら落ち着く（隊が止まっている間は、少しずれても歩き直さない）
      // 持ち場のすぐそば（1.6m）まで来て、人や柵に塞がれて 3 秒ほど進めなければ、そこで着いたと見なす（持ち場の前で足踏みし続けない）
      u.nearT = d < 1.6 && (u.moving < 0.25 || g.anchorSpeed < 0.3 && !u.target) ? (u.nearT || 0) + dt : 0;
      // 持ち場のそばで詰まった時だけ一息待つ。遠い行き先は着いたと見なさず、回り込みを続ける。
      u.jamT = u.moving < 0.25 ? (u.jamT || 0) + dt : 0;
      // 遠い行き先では止まり続けず、steer の回り込みを続ける。
      // 混んだ持ち場で休む場合も二秒後には通れるか試し直す。
      if (u.jamT > 10) { u.jamT = 0; u.jammed = false; }
      else if (u.jamT > 8 && d < JAMR(g)) u.jammed = true;   // 11/15 クラウドわ：天王寺の浅野隊の足軽が持ち場の 2.2m 手前で味方に塞がれ、かかれの間ずっと押し続けて20秒止まった（act bot）→ 2.6m 内の詰まりは持ち場に着いたと見なす
      else if (u.moving > 0.4) u.jammed = false;
      const stopRow = Math.floor(u.slot / Math.max(1, g._stepCols || 1));
      const closing = stopRow > 0 && !g.marching && !u.mounted && !g.isGun && !g.cav && !g.routed && !(g.cavShare > 0.1) && (g.formation === 'line' || g.formation === 'yari') &&
        g._stopT != null && this.time - g._stopT < Math.min(0.65, stopRow * 0.18) + 0.25;
      // 11/23 K639 ①（kaito「止まっている隊は整列（形を整える）」）：止まって三秒の隊（g._tidy。諸大名戦の general_ai.js が立てる）は、
      //   持ち場の 1.2〜1.6m 手前で『着いた』と見なさず、0.3m まで寄せて列を揃える（塞がれて四秒進めなければ今まで通りそこで止まる）
      const tidy = g._tidy && !u.target && !u.mounted && !u.isPlayer;
      const stay = !closing && !busy && g.anchorSpeed < 0.3 && ((u.jammed && d < JAMR(g)) || (tidy ? (u.settled ? d < 0.45 : d < 0.3 || u.nearT > 4) : (u.settled ? d < 1.2 : d < 0.6 || u.nearT > 1)));   // 11/5 BQ：押し合いで持ち場の前を揺れ続けない
      // 11/13 K074 く：止まって重なる者は持ち場に着いていなくても、同じ点に重なって立つ味方（旗本など）は、横へ少しずつずれて重なりを解く
        if ((stay || (u.moving < 0.25 && !busy)) && !u.mounted && this.time >= (u._ovT || 0)) {
          u._ovT = this.time + 0.5;
          let ox = 0, oz = 0, on = 0;
          this.forNear(u.pos.x, u.pos.z, 0.5, (o) => {
            if (o === u || !o.alive || o.team !== u.team || o.mounted || (u.pos.x - o.pos.x) ** 2 + (u.pos.z - o.pos.z) ** 2 > 0.25) return;   // 11/14 K103：forNear は升（6m）ごとに返すので、0.5m の内だけを重なりに数える（升の全員を数え、密な備が0.5秒ごとに0.4m跳ねて揺れ続けた）
            ox += u.pos.x - o.pos.x; oz += u.pos.z - o.pos.z; on++;
          });
          if (on) {
            const m = hyp(ox, oz) || 1, a = on > 0 && m < 0.01 ? ((u.id ?? 0) * 2.4) : 0;
            const nx = m < 0.01 ? Math.cos(a) : ox / m, nz = m < 0.01 ? Math.sin(a) : oz / m;
            if (!(this.solids?.length && (this.solidBlocked(u, u.pos.x + nx * 0.4, u.pos.z + nz * 0.4) || this.solidCrossed(u, u.pos.x, u.pos.z, u.pos.x + nx * 0.4, u.pos.z + nz * 0.4)))) { u.pos.x += nx * 0.4; u.pos.z += nz * 0.4; }   // 11/18 K168：重なりをほどく一押しで建物・壁へ入れない
          }
        }
      if (stay) {
        u.settled = true; face = g._face ?? g.facing;
        // 円陣の者は輪の外を向く
        if (g.formation === 'ring' && u !== g.leader) face = Math.atan2(u.pos.x - g.anchor.x, u.pos.z - g.anchor.z);
        // 勝鬨の輪の者は旗の方を向く
        if (g.victory && this.time - g.victory.t < 14) face = Math.atan2(g.victory.at.x - u.pos.x, g.victory.at.z - u.pos.z);
        const w = u.watch;
        if (w && w.alive) {
          face = Math.atan2(w.pos.x - u.pos.x, w.pos.z - u.pos.z);
          // 11/5 kaito BQ：見張る者は足を踏みかえて歩き回らず、向きだけを敵へ合わせる
        }
        u.stepT = 0;
        // 着いた兵には古い行き先を残さない。次の下知では think が付け直す。
        if (!want) u.moveTo = null;
      } else if (d > 0.05) {
        u.settled = false; u.stepT = 0;
        want = u.moveTo;
        speed = d > 4 || busy || g.anchorSpeed > u.speed * 0.85 || (g.allOutRun && d > 1.5) || (u.frontlineStep?.until > this.time && !u.frontlineStep.spread) ? u.run : u.speed;
        // 12/09 kaito2 毎時二（K466「部隊ごと動く」・長篠の描かずの数え：武田の馬の将（信廉・土屋・小幡・信豊）の駆けは秒速4で、
        //   秒速10で寄せる組の兵から四十〜七十 m 後ろに一人で取り残された＝一人で前の割合 0.30）：組の要が将の駆けより速く進む間は、
        //   馬の将は組の要の速さ（九まで）で付いて行く。窓の __k466spOff で直す前に戻る
        //   組が止まった後も、組の真ん中から十二 m より遅れていれば駆け足（七）で追い付く
        if (u === g.leader && u.mounted && u.name && !u.isPlayer && !u.fleeing && !u.woundOut && d > 4 && !g.routed && !g.guardOn &&
            (order === 'move' || order === 'attack' || order === 'path') && !(typeof window !== 'undefined' && window.__k466spOff)) {
          let fast = g.anchorSpeed > speed ? Math.min(9, g.anchorSpeed + 0.5) : 0;
          if (fast < 7 && g.count > 5) { const c = g.center(u._k466c || (u._k466c = {})); if (hyp(c.x - u.pos.x, c.z - u.pos.z) > 12) fast = 7; }
          if (fast > speed) k466sp = speed = fast;
        }
        // 騎馬の隊が駆けて寄せるとき（逃げるときは除く）。逆茂木の帯・馬防柵の3m内では突撃を始めない（束22）
        if (u.type === 'cavalry' && !busy && d > 12 && g.anchorSpeed > 2.5 && (g._foeNear || g.order === 'attack') && !u._bandCut && !nearNochargeFence(this, u)) this.startCharge(u, near);
      }
    }
    if (u.pressBack?.target?.alive) face = this.faceTo(u, u.pressBack.target);
    // 追手へ応戦しても退く下知を捨てない。突き終えるまで立ち止まらず組へ下がる。
    if (u.combatRetreat && !u.mounted && !u.fleeing && u.moveTo) {
      want = u.moveTo; speed = Math.min(speed, u.speed * 0.75);
      if (u.target?.alive) face = this.faceTo(u, u.target);
      else face = g._face ?? g.facing;
    }
    // 駆けている騎馬：槍衾に当たれば止められる。足が止まれば駆けるのをやめる
    // 行軍する隊の足もとに低い土ぼこり（乾いた日だけ・近くの兵だけ。雨の後は出さない）
    // 11/19 K365 k365-cloud-33（司令塔：行軍の土ぼこりも軽い形で）：burst の土（命中以外）は 11/2 から出さず、def.muddy（ほとんどの戦が 0.1〜0.3）でも止まり、
    //   行軍の足もとに何も立たなかった。乾いた地（muddy 0.35 以下）だけ、低い土煙（見通しに数えない足もとの印・膝から腰）を騎馬の蹄の土煙と同じ上限（全体で0.5秒に3つ）の内で
    if (!u.mounted && g && g.marching && u.camD < 35 && !S.reduceMotion && !(this.rain > 0.1) && !((this.world.def.muddy || 0) > 0.35) && this.world.dustCloud && u.moving > 0.4 && Math.random() < dt * 0.35 && !this.world.inWaterAt(u.pos.x, u.pos.z)) {
      if (this.time >= (this._hoofVeilReset || 0)) { this._hoofVeilReset = this.time + 0.5; this._hoofVeilN = 0; }
      if ((this._hoofVeilN || 0) < 3) {
        this._hoofVeilN = (this._hoofVeilN || 0) + 1;
        const p = this.world.dustCloud(u.pos.x, u.pos.z, false, false, true);
        if (p) { p.s0 = 0.8; p.s1 = 3.8; p.a = 0.26; p.life = 3.5 + Math.random(); }
      }
    }
    // 既存の粒を使い回す。全騎合計で0.1秒に通常24粒・低画質8粒・動きを減らす時4粒まで。
    const hoofCalm = S.reduceMotion, hoofLow = false, hoofCap = hoofCalm ? 4 : hoofLow ? 8 : 24;
    if (u.mounted && u.camD < (hoofCalm ? 24 : hoofLow ? 36 : 60) && this.world.dustP && hyp(u.mv.x, u.mv.z) > 4.5 &&
      !(this.rain > 0.3) && !(this.world.rainLevel > 0.3) && !(this.world.wetness > 0.5) &&
      !this.world.def.muddy && !this.world.inWaterAt(u.pos.x, u.pos.z) && this.time >= (u._hoofDustAt || 0)) {
      u._hoofDustAt = this.time + (hoofCalm ? 0.4 : hoofLow ? 0.28 : 0.18);
      if (this.time >= (this._hoofDustReset || 0)) { this._hoofDustReset = this.time + 0.1; this._hoofDustN = 0; }
      const n = Math.max(0, Math.min(hoofCalm ? 1 : hoofLow ? 2 : u.camD < 18 ? 6 : 3, hoofCap - (this._hoofDustN || 0)));
      this._hoofDustN = (this._hoofDustN || 0) + n;
      const D = this.world.dustP, fx = Math.sin(u.heading), fz = Math.cos(u.heading);
      const bx = u.pos.x - fx * 1.1, bz = u.pos.z - fz * 1.1, y = this.world.heightAt(bx, bz) + 0.1;
      for (let j = 0; j < n; j++) {
        const i = D.i = (D.i + 1) % D.life.length, k = i * 3;
        D.pos[k] = bx + (Math.random() - 0.5) * 0.9; D.pos[k + 1] = y; D.pos[k + 2] = bz + (Math.random() - 0.5) * 0.9;
        const drift = hoofCalm ? 0.25 : 1;
        D.vel[k] = (-fx * 0.7 + (Math.random() - 0.5) * 0.8) * drift;
        D.vel[k + 1] = (0.4 + Math.random() * 0.5) * drift;
        D.vel[k + 2] = (-fz * 0.7 + (Math.random() - 0.5) * 0.8) * drift;
        D.life[i] = D.max[i] = hoofCalm || hoofLow ? 0.8 + Math.random() * 0.6 : 1.4 + Math.random() * 1.2;
      }
    }
    // 11/18 K365 cloud-33（司令塔：設楽原は前夜の雨でぬかるみ。土煙の代わりに蹄の泥はね）：def.hoofMud の戦だけ、駆ける騎馬の後ろ足へ低く跳ねる黒い泥の粒（使い回しの mudP・全騎で0.1秒に6粒まで）
    // 11/19 K365 k365-cloud-33（司令塔：土煙の見た目を一段・軽いまま）：騎馬の土煙の粒（dustP）は全戦で作らず、上の蹄の土煙は def.muddy（0.1〜0.3 を持つ戦が
    //   ほとんど）でも止まり、乾いた野を8m/秒で駆ける騎馬の後ろに何も立たなかった。駆ける騎馬（5.5m/秒超・40m 内・乾いた地）の後ろへ、低い土煙
    //   （足もとの印＝見通しに数えない）を0.3秒に一つ。全騎で0.5秒に3つまで（生きている数は二十ほど・土煙の枠64の内で古い物から使い回す）
    if (u.mounted && !this.world.def.hoofMud && this.world.dustCloud && !S.reduceMotion && u.camD < 40 && hyp(u.mv.x, u.mv.z) > 5.5 && this.time >= (u._hoofVeilAt || 0) &&
      !(this.rain > 0.3) && !(this.world.rainLevel > 0.3) && !(this.world.wetness > 0.5) && !((this.world.def.muddy || 0) > 0.35) && !this.world.inWaterAt(u.pos.x, u.pos.z)) {
      u._hoofVeilAt = this.time + 0.3;
      if (this.time >= (this._hoofVeilReset || 0)) { this._hoofVeilReset = this.time + 0.5; this._hoofVeilN = 0; }
      if ((this._hoofVeilN || 0) < 3) {
        this._hoofVeilN = (this._hoofVeilN || 0) + 1;
        const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
        const p = this.world.dustCloud(u.pos.x - fx * 1.6, u.pos.z - fz * 1.6, false, false, true);
        if (p) { p.s0 = 1.2; p.s1 = 5.5; p.a = 0.32; p.life = 4.5 + Math.random() * 1.5; p.rise = 0.05; }   // 馬の腹の高さまで立つ土色の帯
      }
    }
    if (u.mounted && this.world.def.hoofMud && this.world.mudP && !S.reduceMotion && u.camD < 40 && hyp(u.mv.x, u.mv.z) > 4.5 && this.time >= (u._hoofMudAt || 0) && !this.world.inWaterAt(u.pos.x, u.pos.z)) {
      u._hoofMudAt = this.time + 0.22;
      if (this.time >= (this._hoofMudReset || 0)) { this._hoofMudReset = this.time + 0.1; this._hoofMudN = 0; }
      const n = Math.max(0, Math.min(u.camD < 18 ? 3 : 2, 6 - (this._hoofMudN || 0)));
      if (n) { this._hoofMudN = (this._hoofMudN || 0) + n; const fx = Math.sin(u.heading), fz = Math.cos(u.heading); this.world.kick(u.pos.x - fx * 1.1, u.pos.z - fz * 1.1, fx, fz, n, hyp(u.mv.x, u.mv.z)); }
    }
    // 12/10 クラウドせ（renraku 12/09 kaito 関ヶ原「雨上がりのぬかるみ。足が重くなり、泥がはねる」）：def.footMud の戦だけ、カメラの十四m 内を駆ける徒（3.2m/秒超）の
    //   足もとから低く跳ねる泥の粒を0.35秒に一粒（使い回しの mudP・全員で0.1秒に4粒まで・新しい物は作らない）。?k1210mud=0 で前
    if (!u.mounted && this.world.def.footMud && this.world.mudP && !S.reduceMotion && u.camD < 14 && hyp(u.mv.x, u.mv.z) > 3.2 && this.time >= (u._footMudAt || 0) && !this.world.inWaterAt(u.pos.x, u.pos.z)) {
      u._footMudAt = this.time + 0.35;
      if (this.time >= (this._footMudReset || 0)) { this._footMudReset = this.time + 0.1; this._footMudN = 0; }
      if ((this._footMudN || 0) < 4) { this._footMudN = (this._footMudN || 0) + 1; const sp = hyp(u.mv.x, u.mv.z), fx = u.mv.x / sp, fz = u.mv.z / sp; this.world.kick(u.pos.x - fx * 0.3, u.pos.z - fz * 0.3, fx, fz, 1, sp); }
    }
    if (u.mounted && !u.fleeing && !(u.stagger > 0) && hyp(u.mv.x, u.mv.z) > 4) this.checkYari(u);
    if (u.charging && u.type === 'cavalry') {
      // 逆茂木の帯に入った・馬防柵の3m内に来たら、突撃を切ってその場で止まる（束22）
      if (u.charging && (u._bandCut || nearNochargeFence(this, u))) {
        u.charging = false; u.chargeCd = this.time + 2; u.stagger = Math.max(u.stagger || 0, 1.5);
        u.mv.x *= 0.2; u.mv.z *= 0.2; this.play('neigh', u.pos, 0.6);
      }
      // 玉突き：前で止められた味方の馬（竿立ち）にぶつかり、後ろの騎馬も詰まって止まる
      if (u.charging) {
        const fx = Math.sin(u.heading), fz = Math.cos(u.heading);
        let jam = null;
        this.forNear(u.pos.x, u.pos.z, 2.6, (o) => {
          if (jam || o === u || !o.alive || !o.mounted || o.team !== u.team || !(o.stagger > 0.5)) return;
          const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, dd = hyp(dx, dz);
          if (dd < 2.6 && (dx * fx + dz * fz) / (dd || 1) > 0.6) jam = o;
        });
        if (jam) { u.charging = false; u.chargeCd = this.time + 3; u.stagger = 0.7; u.mv.x *= 0.3; u.mv.z *= 0.3; this.play('neigh', u.pos, 0.6); }
      }
      if (u.charging && this.time - (u.chargeT || 0) > 2.5 && hyp(u.mv.x, u.mv.z) < 2.5) u.charging = false;
    }
    if (u.mounted && !(u.stagger > 0)) {
      const loss = this.trample(u, hyp(u.mv.x, u.mv.z));
      u.mv.x *= loss; u.mv.z *= loss; speed *= loss;
    }
    // 手負いは鈍り、縦陣は速く、槍衾の前では足が止まる
    if (u.hp < u.maxHp * 0.3) speed *= 0.75;
    // 手傷で退く徒歩の武将は、肩を借りて歩く速さ（走らない）
    if (u.woundOut && !u.mounted && u.woundOut.t > this.time && !u.fleeing) speed = Math.min(speed, u.speed * 0.6);
    // 休息と走りの疲れは、早く戻る処理より先に数える。
    if (!u.isPlayer) {
      // 11/18 K365：組頭に追いつく間は疲れの鈍りを一割までに（八尾若江で走り続けた組が疲れで四分の三の足になり、本人に離され続けた）
      const fatK = 0.3 * Math.max(0, (u.fat || 0) - 0.2) / 0.8;
      speed *= 1 - (u._sqCatch && (g?.isPlayerSquad && (g.order === 'follow' || V1TE && g.order === 'attack' && !u.target) || g?.catchUp) ? Math.min(0.1, fatK) : fatK);   // catchUp：戦の定義が本人の脇へ連れる隊（八尾若江の手勢）も同じ
      if (u.mounted) speed *= 1 - 0.4 * Math.max(0, (u.hfat || 0) - 0.15) / 0.85;
    }
    if (g.formation === 'column') speed *= 1.15;
    if (u.target && u.target.group && u.target.group.formation === 'yari' && !u.target.isStruct && u.team !== u.target.team && u.type !== 'cavalry' && this.distTo(u, u.target) < 4.5) speed *= 0.4;
    if (u.fleeing) speed = u.run * (0.9 + ((u.id * 0.377) % 1) * 0.3)
      * (1 - 0.35 * (u.fat || 0)) * (u.mounted ? 1 - 0.4 * (u.hfat || 0) : 1)
      * (u.hp < u.maxHp * 0.3 ? 0.75 : 1);   // 逃げても疲れや手傷は消えない
    else if (u.woundOut && u.woundOut.t > this.time) speed = Math.min(speed, u.mounted ? u.speed : u.speed * 0.6);   // 手傷の武将は歩いて退く
    if (u.rearWound && !u.fleeing && !u.swing && !(u.stagger > 0)) {
      want = u.rearWound.to; speed = u.speed * 0.45;
      if (u.target?.alive) face = this.faceTo(u, u.target);
    }
    if (u.confused > 0) speed = u.speed * 0.6;
    if (u.hit?.kind === 'trample') { want = null; speed = 0; }
    if (u.mounted && u.stagger > 0) { want = null; speed = 0; }   // 竿立ちの間は動けない
    // 逃げる時も馬の傷・疲れと深手は消えない。上の走りへの上書きの後に制限する。
    if (u.mounted && !u.isPlayer) {
      const health = u.horseMax ? u.horseHp / u.horseMax : 1;
      const fatigue = Math.max(0, (u.hfat || 0) - 0.15) / 0.85;
      const exhausted = horseExhausted(u.horse?.userData.horse, u.hfat || 0);
      const cap = (exhausted ? Math.min(2.2, u.speed) : health < 0.3 ? u.speed : Math.max(u.run, k466sp)) * Math.max(0.3, Math.min(1, health / 0.6)) * (1 - 0.4 * fatigue);
      speed = Math.min(speed, cap);
      if (health < 0.3 || exhausted) u.charging = false;
    }
    // 12/31 クラウド v1（小谷：自分の組八人の真ん中が四十m より離れる時間が六〜七割）：矢玉の傷を負った自分の組の兵は毎秒〇・五〜一m でしか歩けず、追いつきの駆け足（上の _sqRun0）もここで消えていた。
    //   本人から十五m より離れ、相手も無く後を追う間だけ、足を引きずっても普通の歩み（u.speed）は出す（駆けはしない・戦う間の鈍りは同じ）。?v1te=0 で前
    if ((u.rangedWound > 0 || u.woundSlow > 0) && !u.mounted) speed = Math.min(speed, u.speed * (V1TE && g.isPlayerSquad && want && !u.target && !u.atk && !u.fleeing && !u.woundOut && !u.rearWound && this.playerUnit?.alive &&
      (u.pos.x - this.playerUnit.pos.x) ** 2 + (u.pos.z - this.playerUnit.pos.z) ** 2 > 225 && (g.order === 'follow' || g.order === 'attack') ? 1 : 1 - Math.max(u.rangedWound || 0, u.woundSlow || 0)));
    if (u.mounted && !u.isPlayer && horseThreatTick(this, u, dt)) {
      // 槍の列・柵の前で三秒立ち止まった騎馬は、そのまま立ち続けない（kaito 11/11「目の前で騎馬隊が止まって動かない」）。五秒は構わず進む
      if (!(u._refuseGraceT > this.time)) {
        u._refuseT = (u._refuseT || 0) + dt;
        if (u._refuseT > 3) { u._refuseGraceT = this.time + 5; u._refuseT = 0; }
        else {
          // 11/12 遊び5-26：その場で棒立ちにせず、槍先・柵を横へ避けて回り込む（左右は兵ごとに決める。入れ物は使い回す）
          const sd = (u.id & 1) ? 1 : -1, fx = Math.sin(u.heading), fz = Math.cos(u.heading);
          const sw = u._sideW || (u._sideW = { x: 0, y: 0, z: 0 });
          sw.x = u.pos.x + fz * sd * 6 - fx * 1.5; sw.y = u.pos.y; sw.z = u.pos.z - fx * sd * 6 - fz * 1.5;
          want = sw; speed = Math.min(speed, u.speed * 0.8); face = null;
        }
      }
    } else {
      u._refuseT = 0;
      // 11/13 K074 く：行き先を持たず止まっている者も、同じ点に重なっていれば横へずれて解く
      if (!u.mounted && !u.fleeing && this.time >= (u._ovT || 0)) {
        u._ovT = this.time + 0.5;
        let ox = 0, oz = 0, on = 0;
        this.forNear(u.pos.x, u.pos.z, 0.5, (o) => {
          if (o === u || !o.alive || o.team !== u.team || o.mounted || (u.pos.x - o.pos.x) ** 2 + (u.pos.z - o.pos.z) ** 2 > 0.25) return;   // 11/14 K103：forNear は升（6m）ごとに返すので、0.5m の内だけを重なりに数える（升の全員を数え、密な備が0.5秒ごとに0.4m跳ねて揺れ続けた）
          ox += u.pos.x - o.pos.x; oz += u.pos.z - o.pos.z; on++;
        });
        if (on) {
          const m = hyp(ox, oz), a = (u.id ?? 0) * 2.4;
          u.pos.x += (m < 0.01 ? Math.cos(a) : ox / m) * 0.4; u.pos.z += (m < 0.01 ? Math.sin(a) : oz / m) * 0.4;
        }
      }
    }
    if (u.mounted && u.stagger > 0) { want = null; speed = 0; }
    // 11/7 共通（総大将は前に出ない）：総大将（taisho.js の isTaisho）は、自分から本陣の床几を十m より離れて敵へ出ない。
    //   退く・逃げる・道を行く下知と、戦が決めた先駆け（u.taishoFront）だけは動く
    if (u.isTaisho && !u.isPlayer && !u.fleeing && !u.taishoFront && want && g.order !== 'retreat' && g.order !== 'flee' && g.order !== 'path' && g.order !== 'move') {
      const seat = u._seat || (u._seat = { x: g.anchor.x, y: u.pos.y, z: g.anchor.z });
      if (hyp(want.x - seat.x, want.z - seat.z) > 10 && hyp(want.x - seat.x, want.z - seat.z) > hyp(u.pos.x - seat.x, u.pos.z - seat.z) - 0.5) {
        want = seat; if (u.target?.alive && !u.target.isStruct) face = this.faceTo(u, u.target);
      }
    }
    const mill = millTick(this, u, dt, want);
    if (mill) { want = mill; speed = u.speed * (u.mounted ? 0.45 : 0.4); face = mill.face; }
    if (K5IDOSHI && g) { const st = idoshiTick(this, u, g); if (st) { want = st; speed = u.speed * 0.7; const f = idoshiFoe(u); if (f?.pos) face = this.faceTo(u, f); } }   // 12/30 K1756-36：届かない敵の前で立ち続けず、一歩詰めて戻る（k5_idoshi.js）
    this.steer(u, dt, want, speed, face);
  }
};
