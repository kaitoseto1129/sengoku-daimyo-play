// 人の処理：馬の動き。外部向けの入口は humans.js。
import { F63ONCE, ONCE } from './mat_mul.js';   // 12/25 F63 ?f63once
import * as THREE from 'three';
import { HR, HEAD_B, TAIL_B, SEAT_B } from './humans_horse_model.js';
import { WORLD } from './humans_context.js';
import { smooth } from './humans_shared.js';
import { RAIL, _rd, ropeBetween, syncRopes } from './humans_horse_tack.js';
import { rotWorld, clamp01, _up, chainBegin, chainEnd } from './humans_pose.js';
import { freshBegin, freshEnd } from './humans_animate.js';
import { WIND_STATE } from './world.js';
import { RIDE } from './units.js';
import { fistPoint, _rF, _rA } from './humans_arms.js';
import { handFrame, _ggw } from './humans_grip.js';


// ---- 動かす ----
const K1851H = !(typeof location !== 'undefined' && /[?&]k1851h=0(&|$)/.test(location.search));
const _hv = new THREE.Vector3();
const _hv2 = new THREE.Vector3();
const _hq = new THREE.Quaternion();
const _hM = new THREE.Matrix4();
const _hin = new THREE.Vector3();
const _hout = new THREE.Vector3();
const _hv3 = new THREE.Vector3();
const _hv4 = new THREE.Vector3();
const _hv5 = new THREE.Vector3();
// 動きを 1 倍で回した時に、地面を踏む蹄が後ろへ送られる速さ（m/s。録った動きの蹄を測った値）。速さ ÷ これで回すと蹄が滑らない
// 並足 〜2m/s、速歩 〜4.6、駆歩 〜7.5、その先が襲歩
// 9/29 の馬の形（脚を縮めない。humans_horse_shape の SHAPE.on）で測った値
const WALK_V = 0.88;
const TROT_V = 1.0;
const GALLOP_V = 3.55;
const RUN_V = 4.3;
// 組み直した足運び（humans_horse_gait.js）の段の上げ下げ（m/s）：並足→速歩・速歩→駆歩・駆歩→襲歩。下げは少し下で
const GAIT_UP = [2.6, 5.4, 10.2];
const GAIT_DN = [2.1, 4.6, 9.0];
// 12/19 クラウド F63（?f63gc=1・既定は切）：この関数は大きく V8 の最上の最適化に乗らず、決まった名の並びを for…of で回すたびに回し手の答えの物を作って捨てていた（e09 の割り当ての『next < driveHorse0』）。番号で同じ順に回す
const F63GC = typeof location !== 'undefined' && /[?&]f63gc=1(&|$)/.test(location.search);
const PLANTED = ['walk', 'trot', 'trotB', 'gallop', 'gallopB', 'run', 'runB'];
const FORE_KNEE = ['BN_l_Forearm_040_041', 'BN_R_Forearm_045_047'];
const FORE_CANNON = ['BN_L_Hand_041_042', 'BN_R_Hand_046_048'];
const NOSE_B = ['BN_L_Nose_031_030', 'BN_R_Nose_032_031'];
// 世界の上下に骨を動かす（根の骨の弾み）
function liftWorld(bone, dy) { bone.getWorldPosition(_hv); _hv.y += dy; bone.position.copy(bone.parent.worldToLocal(_hv)); if (F63ONCE) ONCE.moved(bone); }
// 竿立ち：倒れる動き（death）の頭の所（前脚を上げて立ち上がる）を使う
const REAR_PEAK = 1.02;
const _hr = new THREE.Vector3();
const _hf = new THREE.Vector3();
const MANE_B = ['BN_Hair_00_08_08', 'BN_Hair_01_09_09', 'BN_Hair_02_010_010', 'BN_Hair_03_013_013', 'BN_Hair_04_014_00', 'BN_Hair_05_015_014', 'BN_Hair_06_033_032', 'BN_Hair_07_034_033', 'BN_Hair_08_035_034', 'BN_Hair_09_036_035', 'BN_Hair_10_037_036'];
// 12/04 F21：骨を回す間だけ「馬の根元より上は辿らない」印を立てる（humans_animate.js freshBegin）。?f21h=0 で前の通り
const F21H = typeof location === 'undefined' || !/[?&]f21h=0/.test(location.search);
let _hFresh = null;
// 骨 bone の行列を、入れ物 holder の座標（＝馬の根元の座標）で求める：holder.matrix に、holder の下から bone までの自分の行列を順に掛ける
const _hL = new THREE.Matrix4();
const _lc = [];
function rootLocal(bone, holder, out) {
  let k = 0;
  for (let n = bone; n && n !== holder; n = n.parent) _lc[k++] = n;
  out.copy(holder.matrix);
  for (let i = k - 1; i >= 0; i--) { const c = _lc[i]; _lc[i] = null; if (c.matrixAutoUpdate) c.updateMatrix(); out.multiply(c.matrix); }
  return out;
}
function driveHorse(h, dt, speed) {
  _hFresh = null;
  try { driveHorse0(h, dt, speed); } finally { chainEnd(); if (_hFresh !== null) { freshEnd(_hFresh); _hFresh = null; } }
}
function driveHorse0(h, dt, speed) {
  const H = h.userData.horse, R = H.real;
  if (window.__apx?.noskin && R.probePoseReady) return;
  R.probePoseReady = true;
  H.speed = speed;
  const clips = HR.clips, B = R.bones, root = B.BN_Root_01_01;
  root.quaternion.copy(R.root0.q); root.position.copy(R.root0.p); if (F63ONCE) ONCE.moved(root);
  // 向きの変わり（曲がる速さ）と、止まりかけ
  const yaw = h.rotation.y + (h.parent ? h.parent.rotation.y : 0);
  let dy = yaw - (R.yaw ?? yaw); while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
  R.yaw = yaw;
  R.turn = (R.turn || 0) + ((dt > 0 ? dy / dt : 0) - (R.turn || 0)) * Math.min(1, dt * 5);
  const decel = dt > 0 ? ((R.prev ?? speed) - speed) / dt : 0;
  R.prev = speed;
  // 速さの変わり（+ で踏み出し、- で踏ん張り）をならす
  if (dt > 0) R.acc = (R.acc || 0) + (Math.max(-12, Math.min(12, -decel)) - (R.acc || 0)) * Math.min(1, dt * 6);
  R.buckle = 0; R.paw = 0;
  // 一度きりの動き：倒れる・竿立ち・驚いて跳ねる・急に止まる
  let one = null;
  // 倒れ方：止まっている時に撃たれた馬は半ばが棹立ちになってから横へ倒れる。駆けていた馬は前の膝から崩れ、勢いでのめって倒れる
  if (H.dead) { if (R.oneK !== 'death') { R.oneK = 'death'; R.oneT = 0; R.dieV = Math.max(speed, (R.hiSpd || 0) * 0.8); R.dieRear = false; /* 11/8 critic60 八尾・若江：棹立ちから倒れる形は、止まった所で立ったままに見えた。いつも膝から崩れる */ } H.deadT += dt; }
  if (!H.dead) {
    // 泥の槍列では、棹立ちと跳ね馬の録った動きで全身を持ち上げない。
    // 指定のある戦だけ、首を引いて踏ん張る。足運び・討死・当たりはそのまま。
    const steady = WORLD?.def.steadyHorseReactions;
    if (steady && (H.rear > 0 || H.spook)) {
      R.flinch = 0.65; H.rear = 0; H.spook = 0;
    }
    if (steady && (R.oneK === 'rear' || R.oneK === 'buck1')) R.oneK = null;
    // 続けて突かれても立ち上がりを巻き戻さない。着地して体勢を戻してから次に驚く。
    R.rearCooldown = Math.max(0, (R.rearCooldown || 0) - dt);
    if (H.rear > (R.lastRear || 0) + 0.05 && !R.oneK && R.rearCooldown <= 0) { R.oneK = 'rear'; R.oneT = 0; R.rearQuick = !!H.rearQuick; H.rearQuick = false; R.rearHold = R.rearQuick ? 0.05 : 0.12 + Math.random() * 0.18; R.rearCooldown = R.rearQuick ? 1 : 3.4; }
    else if (H.spook) { H.spook = 0; if (!R.oneK) { R.oneK = 'buck1'; R.oneT = 0; } }
    else if (!H.mine && !R.oneK && (R.hiSpd || 0) > 4.2 && speed < 3 && decel > 3.5) { R.oneK = 'stop'; R.oneT = 0; }   // 駆けていて急に止まる：尻を沈めて滑り止まる
  }
  R.lastRear = H.rear; H.rear = Math.max(0, H.rear - dt);
  R.hiSpd = Math.max(speed, (R.hiSpd || 0) - dt * 6);
  let oneW = 0;
  if (R.oneK) {
    R.oneT += dt;
    const t = R.oneT;
    if (R.oneK === 'death') {
      one = 'death';
      if (R.dieRear) { R.t.death = Math.min(clips.death.duration - 0.02, t); oneW = Math.min(1, t / 0.2); }
      else {
        // 棹立ちの所を飛ばし、崩れ落ちる所から（駆けていたほど速く）。はじめの一瞬は前の膝が折れて、鼻先から沈む
        R.t.death = Math.min(clips.death.duration - 0.02, 1.3 + t * (1 + Math.min(0.35, R.dieV * 0.04)));
        oneW = smooth(0, 0.45, t);
        R.buckle = (t < 0.28 ? t / 0.28 : Math.max(0, 1 - (t - 0.28) / 1.0)) * Math.min(1, 0.45 + R.dieV * 0.08);
      }
    } else if (R.oneK === 'rear') {
      // 立ち上がって（0.7 秒）、宙で前脚を掻きながら少し留まり、下りる（0.65 秒）。上がり下りは初めと終わりをゆるく
      one = 'death';
      // 乗り手のスペースの竿立ちは短く低く（上がり0.4・下り0.4。kaito 11/6 CA）
      const q = R.rearQuick, up = q ? 0.4 : 0.7, hold = R.rearHold || 0.3, down = q ? 0.4 : 0.65, e = (x) => x * x * (3 - 2 * x);
      const peak = REAR_PEAK * (q ? 0.55 : 0.78);
      R.t.death = t < up ? peak * e(t / up) : t < up + hold ? peak : peak * (1 - e(Math.min(1, (t - up - hold) / down)));
      R.paw = smooth(up * 0.5, up, t) * (1 - smooth(up + hold, up + hold + down * 0.5, t));
      oneW = Math.min(1, t / 0.15) * (1 - smooth(up + hold + down * 0.6, up + hold + down, t));
      if (t > up + hold + down) R.oneK = null;
    } else {
      one = R.oneK;
      const ts = one === 'stop' ? 1.35 : 1.3, dur = clips[one].duration / ts;
      R.t[one] = Math.min(clips[one].duration - 0.02, t * ts);
      oneW = Math.min(1, t / 0.18) * (1 - smooth(dur - 0.35, dur, t));
      if (t > dur || (one === 'stop' && speed > 3.5)) R.oneK = null;
    }
  }
  // 足運び：立つ → 並足（四拍）→ 速歩（対角の二拍）→ 駆歩（三拍）→ 襲歩（四拍の全速）。並足と駆歩は曲がる時に左右へ傾いた動き
  // 12/14 足運びを組み直した時（clips.planted）は、ならした速さで段を決め、上げ下げに幅を持たせる（駆歩と速歩を行き来して脚がもつれない）。
  //   段の幅は kaito 12/12 D4 の本物の速さ（並足 6km/h・速歩 14km/h・駆歩 20〜30km/h・襲歩それ以上）
  if (dt > 0) R.spd = (R.spd ?? speed) + (speed - (R.spd ?? speed)) * Math.min(1, dt * 3);
  const sp = R.spd ?? speed, P = clips.planted;
  if (P) {
    let g = R.gait ?? 0;
    while (g < 3 && sp > GAIT_UP[g]) g++;
    while (g > 0 && sp < GAIT_DN[g - 1]) g--;
    R.gait = g;
    const gw0 = R.gw || (R.gw = [1, 0, 0, 0]);
    for (let k = 0; k < 4; k++) gw0[k] += Math.max(-dt / 0.3, Math.min(dt / 0.3, (k === g ? 1 : 0) - gw0[k]));
    let n = gw0[0] + gw0[1] + gw0[2] + gw0[3]; if (n < 1e-4) { gw0[g] = 1; n = 1; }
    for (let k = 0; k < 4; k++) gw0[k] /= n;
  }
  const mv = smooth(0.12, 0.45, P ? sp : speed);
  // kaito 12/12 D4：本物の足運びの速さ（並足 6km/h・速歩 14km/h・駆歩 20〜30km/h・襲歩それ以上）で切り替える
  const tro = P ? 1 - R.gw[0] : smooth(2.3, 3.0, speed), gal = P ? R.gw[2] + R.gw[3] : smooth(5.0, 5.8, speed), full = P ? R.gw[3] : smooth(9.5, 11, speed);
  // 組み直した時は、録った左右へ傾いた並足・駆歩を使わない（拍子が合わない。曲がる時の傾きは下で全部付ける）
  const tr = P ? 0 : Math.max(-1, Math.min(1, R.turn / 0.9));
  const trL = Math.max(0, tr), trR = Math.max(0, -tr), trC = 1 - Math.abs(tr);
  // 立っている時は、時々前掻き（idle3）や首振り（idle2）
  R.idleT = (R.idleT || 0) + dt;
  if (mv > 0.1) R.idleT = 0;
  // idle3 は首を地面まで下げて草を嗅ぐ動き（頭の高さが半分以下）。乗り手を乗せた戦場の馬には出さない（11/2 関ヶ原で本人の馬が草を食むように見えた）
  if (!R.fidget && R.idleT > 5 && Math.random() < dt * 0.25) { R.fidget = H.loose && Math.random() < 0.5 ? 'idle3' : 'idle2'; R.t[R.fidget] = 0; }
  let fid = 0;
  if (R.fidget) { const d = clips[R.fidget].duration; R.t[R.fidget] += dt; fid = Math.min(1, R.t[R.fidget] / 0.3) * (1 - smooth(d - 0.4, d, R.t[R.fidget])); if (R.t[R.fidget] >= d || mv > 0.1) { R.fidget = null; fid = 0; R.idleT = 0; } }
  const rest = 1 - oneW;
  const W = R.w;
  if (F63GC) { for (let i = 0; i < RAIL.length; i++) W[RAIL[i]] = 0; } else for (const k of RAIL) W[k] = 0;
  W.idle1 = (1 - mv) * (1 - fid) * rest;
  if (R.fidget) W[R.fidget] = (1 - mv) * fid * rest;
  const wk = mv * (P ? R.gw[0] : 1 - tro) * rest, tw = mv * (P ? R.gw[1] : tro * (1 - gal)) * rest, gl = mv * (P ? R.gw[2] : gal * (1 - full)) * rest, rw = mv * full * rest;
  W.walk = wk * trC; W.walkL = wk * trL; W.walkR = wk * trR;
  W.trot = tw;
  W.gallop = gl * trC; W.gallopL = gl * trL; W.gallopR = gl * trR;
  W.run = rw;
  if (one) W[one] = (W[one] || 0) + oneW;
  // 時間：どの足運びも、蹄の送りが地面の速さと同じになるように回す（左右の動きは同じ時間にそろえる）。
  // 足運びの幅の外では使われないので、止めどころはその幅に合わせて広めに
  // 11/17 iMac n-atsumi（台帳 K357③・kaito「長く走っていると馬の歩きがボソボソと妙なステップになる。再開した後も変」）：
  //   足運びの時間を別々に回すと、混ぜる幅（駆歩⇔襲歩 7〜8m/s・疲れた馬の全力がちょうどここ）で拍子の違う二つの足が重なり、蹄が乱れて見えた。
  //   一つの拍子（一完歩の割合 R.gph）を、今の混ぜ具合で重みを付けた速さで回し、どの足運びも同じ割合の所を出す（一つだけの時は前と同じ速さ）
  const gw = [wk, tw, gl, rw];
  // kaito 12/12 D4「脚がボソボソ・パカラとならない」：前は速さ÷固定の数で再生の倍率を決め、速歩が五倍速・襲歩が三倍速で流れていた。
  //   一完歩の回数（毎秒）を本物の歩幅（並足 1.7m・速歩 2.6m・駆歩 3.8m・襲歩 6m）から出し、狭い幅に収める。蹄の音もこの拍子（H.gph）で鳴らす
  const hzOf = (len, lo, hi) => Math.max(lo, Math.min(hi, speed / len));
  const gr = [hzOf(1.7, 0.55, 1.1), hzOf(2.6, 1.15, 1.6), hzOf(3.8, 1.5, 2.1), hzOf(6, 1.9, 2.5)];
  const gs = gw[0] + gw[1] + gw[2] + gw[3];
  const rate = gs > 1e-4 ? (gw[0] * gr[0] + gw[1] * gr[1] + gw[2] * gr[2] + gw[3] * gr[3]) / gs : gr[0];
  R.gph = ((R.gph ?? (R.t.walk / clips.walk.duration || 0)) + dt * rate) % 1;
  H.gph = R.gph; H.gaitK = full > 0.5 ? 3 : gal > 0.5 ? 2 : tro > 0.5 ? 1 : 0;
  R.t.walk = R.gph * clips.walk.duration;
  R.t.trot = R.gph * clips.trot.duration;
  R.t.gallop = R.gph * clips.gallop.duration;
  R.t.run = R.gph * clips.run.duration;
  R.t.walkL = R.t.walkR = R.t.walk; R.t.gallopL = R.t.gallopR = R.t.gallop;
  if (P) {
    // 12/14 組み直した足運び：速くなるほど長い歩幅の動きへ寄せる（本物の馬も速さの多くを歩幅で出す）。同じ拍子で作ってあるので混ぜても脚はそろう。
    //   一回りの拍子（R.gph。0 で左後が着く）は、速さ ÷ 歩幅で回す。着いた蹄が地面で止まって見える（前の幅に収める決め方だと蹄が滑った）
    const bT = smooth(2.6, 5.0, sp), bC = smooth(5.4, 9.5, sp), bR = smooth(10.5, 15, sp);
    W.trotB = W.trot * bT; W.trot *= 1 - bT;
    W.gallopB = W.gallop * bC; W.gallop *= 1 - bC;
    W.runB = W.run * bR; W.run *= 1 - bR;
    const L = (k, b, kb) => clips[k].userData.stride * (1 - b) + clips[kb].userData.stride * b;
    const g4 = R.gw, f = mv > 0.01 ? sp * (g4[0] / clips.walk.userData.stride + g4[1] / L('trot', bT, 'trotB') + g4[2] / L('gallop', bC, 'gallopB') + g4[3] / L('run', bR, 'runB')) : 0;
    R.gph = ((R.gph ?? 0) - dt * rate + dt * Math.max(0, Math.min(3.2, f)) + 1) % 1;
    H.gph = R.gph; H.gaitK = R.gait;
    if (F63GC) { for (let i = 0; i < PLANTED.length; i++) { const k = PLANTED[i], c = clips[k]; R.t[k] = ((R.gph + c.userData.anchor) % 1) * c.duration; } } else for (const k of PLANTED) { const c = clips[k]; R.t[k] = ((R.gph + c.userData.anchor) % 1) * c.duration; }
  }
  R.t.idle1 = (R.t.idle1 + dt) % clips.idle1.duration;
  let sum = 0; if (F63GC) { for (let i = 0; i < RAIL.length; i++) sum += W[RAIL[i]]; } else for (const k of RAIL) sum += W[k];
  if (sum < 1e-4) { W.idle1 = 1; sum = 1; }
  for (let ri = 0, it = F63GC ? null : RAIL[Symbol.iterator](), nx, k; F63GC ? ri < RAIL.length && ((k = RAIL[ri++]), true) : !(nx = it.next()).done && ((k = nx.value), true);) {
    const a = R.act[k], w = W[k] / sum;
    if (!a) continue;
    a.enabled = w > 0.002;
    a.setEffectiveWeight(a.enabled ? w : 0);
    a.time = R.t[k];
  }
  // K1851 12/30：面繋（革紐）が顔から離れて宙に浮き、鼻先の皮もねじれていた。上唇の骨（HEAD_B）は録った動きの値が一定で、three の mixer は前と同じ値を書き直さない。
  //   下で毎コマ足す回し（息の上がった馬の頭を起こす -0.1・棹立ちの首振り）が消えずに溜まり、立ったまま 2〜3 秒で 161 度回った。足す前の値へ戻してから動きを当てる。?k1851h=0 で前
  const h1 = K1851H ? B[HEAD_B] : null; if (h1 && R.h1q) h1.quaternion.copy(R.h1q);
  R.mixer.update(0);
  if (h1) (R.h1q ||= h1.quaternion.clone()).copy(h1.quaternion);
  if (F63ONCE) ONCE.movedRigs(R.rigs);   // 12/25 F63 ?f63once：馬の録った動きが骨を書いた
  _hr.setFromMatrixColumn(h.matrixWorld, 0).normalize();
  _hf.setFromMatrixColumn(h.matrixWorld, 2).normalize();
  if (F21H && !window.__apx?.f21hOff) { h.updateWorldMatrix(true, false); _hFresh = freshBegin(h); }
  if (!H.dead && R.flinch > 0) {
    R.flinch = Math.max(0, R.flinch - dt);
    const k = Math.sin(R.flinch / 0.65 * Math.PI);
    rotWorld(B.BN_Neck_00_06_06, _hr, -0.12 * k);
  }
  if (!H.dead && dt > 0) {
    // 速歩の弾み：対角の脚が踏む真ん中で沈み、宙に浮く所で上がる（一回りに二度）。乗り手も鞍ごと弾む
    if (tw > 0.01) liftWorld(root, -0.03 * Math.cos(4 * Math.PI * (R.t.trot / clips.trot.duration - (P ? 0.06 : 0.45))) * tw);
    // 曲がる時は、速さと曲がりの強さに応じて内へ傾く（足もとを軸に）。傾いた動きの無い速歩・襲歩は全部ここで、並足・駆歩は録った傾きに足す
    const lean = Math.max(-0.26, Math.min(0.26, Math.atan(speed * R.turn / 9.8)));
    R.lean = (R.lean || 0) + (lean - (R.lean || 0)) * Math.min(1, dt * 4);
    rotWorld(root, _hf, -R.lean * (tw + rw + 0.45 * (wk + gl)));
    // 前後：止まる時は尻を沈めて前を起こし（踏ん張り）、首を上げる。駆け出す時は前へ体を預け、首を伸ばす
    const brake = mv * clamp01(-(R.acc || 0) / 7) * rest, push = mv * clamp01((R.acc || 0) / 5) * rest;
    rotWorld(root, _hr, -0.07 * brake + 0.035 * push);
    rotWorld(B.BN_Neck_00_06_06, _hr, -0.28 * brake + 0.12 * push);
    // 曲がる方へ首を向ける
    rotWorld(B.BN_Neck_01_07_07, _up, Math.max(-0.14, Math.min(0.14, R.turn * 0.12)) * mv * rest);
  }
  // 撃たれて崩れる：前の膝が折れて、鼻先から沈む
  if (R.buckle > 0.001) {
    rotWorld(root, _hr, 0.3 * R.buckle);
    for (let i = 0; i < 2; i++) { rotWorld(B[FORE_KNEE[i]], _hr, -0.3 * R.buckle); rotWorld(B[FORE_CANNON[i]], _hr, (1.3 - i * 0.2) * R.buckle); }
  }
  // 棹立ちの宙で、前脚を交互に掻き、首を振る
  if (R.paw > 0.01) {
    const pt = R.oneT * 10;
    for (let i = 0; i < 2; i++) { rotWorld(B[FORE_KNEE[i]], _hr, Math.sin(pt + i * Math.PI) * 0.35 * R.paw); rotWorld(B[FORE_CANNON[i]], _hr, (0.5 + 0.4 * Math.sin(pt + i * Math.PI + 1)) * R.paw); }
    rotWorld(B[HEAD_B], _hr, Math.sin(R.oneT * 6.5) * 0.14 * R.paw);
  }
  // 息が上がった馬：長く駆けると息が上がり（H.blow 0..1）、止まると首を下げて、速い息で首が上下する。だんだん戻る
  H.blow = clamp01((H.blow || 0) + dt * (speed > 3.2 ? 1 / 22 : speed > 1.2 ? -1 / 60 : -1 / 35));
  if (!H.dead && H.blow > 0.05 && oneW < 0.5 && dt > 0) {
    const b = H.blow * (1 - oneW), still = 1 - gal * 0.7;
    H.brPh = (H.brPh || 0) + dt * Math.PI * 2 * (0.45 + b * 1.1);
    const heave = Math.sin(H.brPh) * 0.035 * b;
    _hr.setFromMatrixColumn(h.matrixWorld, 0).normalize();
    const down = (0.34 * b * still + heave);
    chainBegin(0);   // 12/18 F41（?f41bone=1）：rotWorld だけが続く間は、すぐ前に回した骨とその親の辿りを省く（humans_pose.js）
    rotWorld(R.bones.BN_Neck_00_06_06, _hr, down * 0.45);
    rotWorld(R.bones.BN_Neck_01_07_07, _hr, down * 0.35);
    rotWorld(R.bones.BN_Neck_02_011_011, _hr, down * 0.2);
    // 頭は首ほど下げない（鼻先が胸に付かないよう、少し起こす）
    rotWorld(R.bones[HEAD_B], _hr, -0.1 * b * still);
    chainEnd();
  }
  // 息づかい：腹が膨らんで縮み、鼻の穴が開く。駆ける時は一歩に一息、立てば息の荒さ（H.blow）で速く深く
  if (!H.dead) {
    let br;
    if (gl + rw > 0.5) br = Math.sin(Math.PI * 2 * (rw > gl ? R.t.run / clips.run.duration : R.t.gallop / clips.gallop.duration));
    else { R.brPh2 = ((R.brPh2 || 0) + dt * Math.PI * 2 * (0.22 + (H.blow || 0) * 0.9)) % (Math.PI * 2); br = Math.sin(R.brPh2); }
    if (B.BN_Stomach_050_053) { B.BN_Stomach_050_053.scale.setScalar(1 + br * (0.012 + 0.03 * (H.blow || 0) + 0.015 * (gl + rw))); if (F63ONCE) ONCE.moved(B.BN_Stomach_050_053); }
    const fl = 1 + Math.max(0, br) * (0.08 + 0.45 * (H.blow || 0));
    for (const nm of NOSE_B) if (B[nm]) { B[nm].scale.setScalar(fl); if (F63ONCE) ONCE.moved(B[nm]); }
  }
  // 尾と鬣：風下へなびき、突風で震える。駆けると尾は後ろへ持ち上がって流れ、鬣は細かくはためく
  if (!H.dead && dt > 0 && oneW < 0.9) {
    H.clk = (H.clk || 0) + dt;
    const t = H.clk, wg = Math.max(0.25, Math.min(1.8, WIND_STATE.gust ?? 1));
    _hr.setFromMatrixColumn(h.matrixWorld, 0).normalize();
    _hf.setFromMatrixColumn(h.matrixWorld, 2).normalize();
    const wr = WIND_STATE.dirX * _hr.x + WIND_STATE.dirZ * _hr.z, run = smooth(3, 10, speed);
    chainBegin(1);   // 12/18 F41（?f41bone=1）：尾と鬣は rotWorld だけが続く
    for (let k = 0; k < TAIL_B.length; k++) {
      const bn = R.bones[TAIL_B[k]]; if (!bn) continue;
      const fl = Math.sin(t * (2.1 + run * 4) + k * 0.8 + (H.seed || 0)) * (0.04 * wg + 0.05 * run);
      rotWorld(bn, _up, -(wr * 0.1 * wg * (1 - run * 0.6) + fl) * (0.6 + k * 0.2));
      if (k < 3) rotWorld(bn, _hr, run * 0.22);
    }
    for (let k = 0; k < MANE_B.length; k++) {
      const bn = R.bones[MANE_B[k]]; if (!bn) continue;
      // 駆けるほど速く大きくはためき、首の先の毛ほど風を受けて後ろへ寝る
      const fl = (Math.sin(t * (3.3 + run * 8) + k * 1.3) + 0.35 * run * Math.sin(t * 17 + k * 2.1)) * (0.05 * wg + 0.13 * run);
      rotWorld(bn, _hf, wr * 0.12 * wg + fl);
      if (run > 0.05) rotWorld(bn, _hr, run * 0.12 * (0.5 + k / MANE_B.length));
    }
    chainEnd();
  }
  // 鞍の動き：骨の立ち姿からの変わり（馬の根元の座標）を、乗り手の入れ物の行列に
  if (_hFresh !== null) { freshEnd(_hFresh); _hFresh = null; }
  R.holder.updateMatrix();
  R.holder.matrixWorld.copy(R.holder.matrix);
  // 12/04 F21（重さ・k06）：鞍と頭の骨の行列（馬の根元の座標）だけが要るのに、馬の骨 100 本と皮・馬具を全部作り直していた（driveHorse の四分の一）。
  //   その二本の骨から入れ物（holder）までの筋だけを掛ける（同じ順の掛け算＝同じ値）。全部の骨は、今まで通り描く前の更新で親から求め直す（下の印）。?f21h=0 で前の通り
  if (F21H && !window.__apx?.f21sOff) {
    H.seat.multiplyMatrices(rootLocal(B[SEAT_B], R.holder, _hL), HR.seatInv || HR.restInv[SEAT_B]);
    _hM.multiplyMatrices(rootLocal(B[HEAD_B], R.holder, _hL), HR.restInv[HEAD_B]);
  } else {
  R.sc.updateMatrixWorld(true);
  H.seat.multiplyMatrices(B[SEAT_B].matrixWorld, HR.seatInv || HR.restInv[SEAT_B]);
  // 手綱を握る手の置き所：鞍の前輪の上、腰より拳ふたつほど上（胸や顔の高さまで上げない）。馬の頭が前後すると、手もそれに引かれる
  _hM.multiplyMatrices(B[HEAD_B].matrixWorld, HR.restInv[HEAD_B]);         // 頭の骨の、立ち姿からの動き
  }
  _hv2.copy(HR.head0).applyMatrix4(_hM);                                   // 頭の今の位置
  const headRest = _hv.copy(HR.head0).applyMatrix4(H.seat);                // 鞍と一緒に動いた時の頭の位置
  H.hand = (H.hand || new THREE.Vector3()).set(-0.05, 1.28, 0.26).applyMatrix4(H.seat).addScaledVector(_hv2.sub(headRest), 0.4);
  // 銜の位置（手綱の先）
  H.bitL = (H.bitL || new THREE.Vector3()).copy(HR.bitL).applyMatrix4(_hM);
  H.bitR = (H.bitR || new THREE.Vector3()).copy(HR.bitR).applyMatrix4(_hM);
  // 12/01 K715 iMac：上で入れ物（holder）の世界の行列を「馬の根元の座標」に書き換えたまま返していた。
  //   hidden_skip.js は位置も親の行列も変わらない物を計算し直さないので、止まった馬（本人が乗って立ち止まった馬・自分の馬も借りた馬も）は
  //   次の描く前の更新で直らず、骨ごと場の原点（0,0,0）に描かれ、本人は馬の無い乗る姿で地面に写っていた（11/27・11/29 の写真も同じ）。
  //   描く前の更新で親から必ず求め直し、子（骨）にも降ろす（_mwSeen の NaN＝次に比べる時は必ず「変わった」）
  R.holder.matrixWorldNeedsUpdate = true;
  if (R.holder._mwSeen) R.holder._mwSeen[0] = NaN;
}
let _k1225r = null;
const k1225Rein = () => (_k1225r === null ? (_k1225r = !!(globalThis.__k71off && !globalThis.__k71off('k1225rein'))) : _k1225r);
// 鐙・力革・手綱を置く（乗り手の骨が動いた後で。馬の根元の座標）
const _inv = new THREE.Matrix4();
const _fa = new THREE.Vector3();
const _fb = new THREE.Vector3();
const _hand = new THREE.Vector3();
// 12/04 F21（重さ・人の骨の側）：乗り手の足首・拳・指の位置を読むたびに（一頭で十数回）、その骨から場面の根まで全部の行列を作り直していた（この関数の七割）。
//   ここは乗り手の骨を読むだけで書き換えないので、乗り手の根元を先に一度直し、同じ骨の行列を直すのは一回に一度だけにする（値は同じ）。?f21h=0・__apx.f21pOff で前の通り
function placeHorseExtras(h, u) {
  const H = h.userData.horse;
  if (!H.hand) return;
  h.updateWorldMatrix(true, false);
  const hum = F21H && !window.__apx?.f21pOff && u && u.mounted && u.human && u.human.root.visible && u.human.root.parent === u.seat ? u.human : null;
  if (!hum) { placeHorseExtras0(h, u); return; }
  hum.root.updateWorldMatrix(true, false);
  const prev = freshBegin(hum.root, true);
  try { placeHorseExtras0(h, u); } finally { freshEnd(prev); }
}
function placeHorseExtras0(h, u) {
  const H = h.userData.horse, R = H.real;
  _inv.copy(h.matrixWorld).invert();
  const hum = u && u.mounted && u.human && u.human.root.visible && u.human.root.parent === u.seat ? u.human : null;
  for (let i = 0; i < 2; i++) {
    const sd = i ? -1 : 1;       // 0 は +x（乗り手の右）
    // 鐙：乗り手の足首の下。乗り手がいなければ鞍から垂らす
    if (hum) {
      hum.bones[sd > 0 ? 'RightFoot' : 'LeftFoot'].getWorldPosition(_fa).applyMatrix4(_inv);
      // 足首から足裏へ。鞍の上方向に下ろし、舌を踵の下まで延ばす。
      _rd.set(0, -0.085, 0).transformDirection(H.seat).multiplyScalar(0.085);
      _fa.add(_rd);
    } else _fa.set(sd * 0.3, u && u.mounted ? RIDE.y + 0.04 : 0.52, 0.1).applyMatrix4(H.seat);
    const st = R.stir[i];
    st.position.copy(_fa); if (F63ONCE) ONCE.moved(st);
    st.quaternion.setFromRotationMatrix(H.seat);
    // 力革：鞍の脇から鐙の頭へ
    _fb.set(sd * 0.19, 1.3, 0.03).applyMatrix4(H.seat);
    _hv2.set(0, 0.2, 0.05).applyQuaternion(st.quaternion).add(_fa);
    ropeBetween(R.leather[i], _fb, _hv2, 0.012);
    // 手綱：銜から乗り手の左手へ（乗り手がいなければ首の上に掛ける）
    // 乗り手の手：手首ではなく拳の中（手のひらの真ん中）へ通す
    if (hum) { fistPoint(hum.bones, hum.reinTwo && (i ? H.bitR : H.bitL).x > 0 ? 'Right' : 'Left', _hand); _hand.applyMatrix4(_inv); }
    else if (u && u.mounted) _hand.copy(H.hand);
    // 12/25 クラウド直し4（1.11 の見た目の崩れ）：空馬の手綱が地面まで二本の棒に見えた（写真 docs/review/zensen_1220/kuzure/）。鞍の前へ掛ける。?try=1 の端末だけ・?k1225rein=0 で前
    else if (k1225Rein()) _hand.copy(H.hand);
    else {
      // 乗り手のいない馬：手綱は銜から垂れて、胸の前の地面に届く（駆ける空馬は少し後ろへ流れて引きずる）
      const bt = i ? H.bitR : H.bitL, sp = Math.min(1, (H.speed || 0) / 6);
      _hand.set(bt.x * 0.6, 0.04 + sp * 0.25, bt.z - 0.25 - sp * 0.5);
    }
    {
      const bt = i ? H.bitR : H.bitL;
      let sag = 0.02;
      if (hum || (u && u.mounted)) {
        // 手綱の長さはゆっくりしか変わらない：馬が首を伸ばすと張り、首を戻すと緩んで垂れる
        const d = bt.distanceTo(_hand), rl = R.rl || (R.rl = [0, 0]);
        rl[i] = rl[i] ? rl[i] + (d * 1.007 - rl[i]) * 0.03 : d * 1.007;
        sag = Math.min(0.09, Math.max(0.004, 0.5 * Math.sqrt(Math.max(0, rl[i] * rl[i] - d * d))));
        // 曲がる時は内の手綱が張る（0 は +x の側）
        if (hum) sag *= 1 - 0.8 * Math.max(0, Math.min(1, (i ? -1 : 1) * (hum.turn || 0) / 0.8));
      }
      // 張りの強さ（0..1）：拳が引かれる（reinPose が読む）
      if (hum) H.reinTaut = Math.max(i ? H.reinTaut || 0 : 0, clamp01((0.02 - sag) / 0.016));
      // 乗り手の拳：手綱は小指の側から拳に入り、拳の中を通って人差し指と親指の間から出る。親指で押さえ、余りは拳の前へ垂れる
      let inP = _hand, outP = null;
      if (hum && R.reinIn) {
        const sdn = hum.reinTwo && (i ? H.bitR : H.bitL).x > 0 ? 'Right' : 'Left', HB = hum.bones;
        if (HB[sdn + 'HandPinky1'] && HB[sdn + 'HandIndex1']) {
          const L = handFrame(HB, sdn, _rF, _rA, _hv3);
          // 入る所：小指の付け根の外（手のひらの側）。出る所：人差し指の付け根の上（親指の下）
          _hin.copy(_ggw).addScaledVector(_rF, L * 0.85).addScaledVector(_rA, 0.05).addScaledVector(_hv3, L * 0.25).applyMatrix4(_inv);
          _hout.copy(_ggw).addScaledVector(_rF, L * 0.8).addScaledVector(_rA, -0.045).addScaledVector(_hv3, L * 0.3).applyMatrix4(_inv);
          inP = _hin; outP = _hout;
        }
      }
      _fb.copy(bt).lerp(inP, 0.5); _fb.y -= sag;
      ropeBetween(R.rein[i], bt, _fb, 0.0065);
      ropeBetween(R.rein2[i], _fb, inP, 0.0065);
      if (R.reinIn) {
        const show = !!outP;
        R.reinIn[i].visible = R.reinTail[i * 2].visible = R.reinTail[i * 2 + 1].visible = show;
        if (show) {
          ropeBetween(R.reinIn[i], inP, outP, 0.0065);
          // 余り：拳の前から垂れて輪になる（駆けると揺れる）。張ると余りは短く引き込まれる
          const sw_ = Math.sin((H.clk || 0) * 7 + i * 2) * 0.03 * Math.min(1, (H.speed || 0) / 6);
          _hv4.copy(outP); _hv4.y -= 0.11 + 0.05 * (1 - (H.reinTaut || 0)); _hv4.z += 0.06 + sw_; _hv4.x += (i ? 0.03 : -0.03);
          _hv5.copy(_hv4); _hv5.y -= 0.07; _hv5.z -= 0.08; _hv5.x += sw_ * 0.5;
          ropeBetween(R.reinTail[i * 2], outP, _hv4, 0.006);
          ropeBetween(R.reinTail[i * 2 + 1], _hv4, _hv5, 0.006);
        }
      }
    }
  }
  syncRopes(R);
}

export { driveHorse, placeHorseExtras };
