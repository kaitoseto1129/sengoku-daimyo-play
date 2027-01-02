// 人の処理：人の動作。外部向けの入口は humans.js。
const K1402 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1402') : /[?&]k1402=0/.test(location.search));
import { GAIT } from './k1475.js';
import { f66StdOn, F66_UMA, f66Std } from './f66_std.js';
const K1305G = typeof location === 'undefined' || !/[?&]k1305=0\b/.test(location.search);   // K1289・K1305：離れた人の手も握りの形に
import { f58SaoOn, f58Sao, f58Std } from './f58_sao.js';
import * as THREE from 'three';
import { ARMY, WORLD } from './humans_context.js';
import { mulMW, F63BONE, composeMul, F63ONCE, ONCE } from './mat_mul.js';
import { clamp01, _right, _fwd, rotWorld, _up, ease, _tgt, _tgt2, aimBone, _pole, spreadTwist, _T, _P, chainEnd, chainBegin, F63BONE2 } from './humans_pose.js';
const cb2 = (site) => { if (F63BONE2) chainBegin(site); }, ce2 = () => { if (F63BONE2) chainEnd(); };   // 12/26 F63 ?f63bone2：rotWorld だけが続く所の区間
import { HUM, SRC, _fq, isNamed, v0, curlFingers, HSTAT } from './humans_shared.js';
// 12/17 MacBook Kaito（重さの選択肢①）：iPhone の Safari で driveHuman が一人 1.8ms。中のどこが重いかを区ごとに数える（HSTAT.sub の d.*・数えるだけ）
let _dmT = 0;
function dm(k) { const n = performance.now(), S = HSTAT.sub || (HSTAT.sub = {}); S[k] = (S[k] || 0) + n - _dmT; _dmT = n; }
import { reduceMotion } from './settings.js';
import { RIDE } from './units.js';
import { vitals, lowerBody, gaitWeight, idleLife, deathBody, hitReact, plantFeet, footPlant, noSink, lookAround, faceExpr, cmdPose, cmdOff, groundLimbs, sitLegs, kneelLegs, sitHands, GUN22, TIRE24, AAA41, K34, AAA34 } from './humans_motion.js';
const K742FAR = typeof location === 'undefined' || !/[?&]k742far=0/.test(location.search);   // 12/05 遠い膝つきの足の沈み（下の noSink）。?k742far=0 で前
const BAKE_GND = typeof location !== 'undefined' && /[?&]bakegnd=1(&|$)/.test(location.search);   // 12/04 クラウドさ：1 で前（焼く人も地面に合わせる）
import { k697Pose, K744S } from './k697_body.js';
import { zaFan, zaPose } from './k697_za.js';
import { rideHuman, attackBody, guardBody, GOU_TECH, TECH_OF, pickTech, startTech, TECH, techBody, sway } from './humans_combat.js';
import { armsPose, reinPose, straightWrist, fpShoulderReset } from './humans_arms.js';
import { syncBones, refreshSocks } from './humans_bones.js';
import { mcHandCarry } from './humans_gt.js';
import { mocapStep, mocapDeath, MOCAP, K789B, V1SB, runVK, walkVK, WALK_OFF } from './humans_mocap.js';
import { ik2 } from './humans_pose.js';
import { lowPosture, postureLimit, M1227BACK, M1227KEI, flag1227, t3On, t3Side, twoHands, gripStat, GRIP_POINT, REACH } from './motion1227.js';
import { F95MUKURO } from './f95_hero.js';
import { f95Mukuro } from './f95_mukuro.js';   // 12/27 F95（?f95mukuro=1・既定は切）：亡骸の終わりの姿を型ごとに散らす
import { F84DOM } from './f84_leak.js';
// K789 15 組討ち：攻め手の左手は相手の武器の腕（右の前腕〜手首）を押さえ、崩す所では胴（右の胸）を押す。得物の右手は armsPose のまま
const _kuP = new THREE.Vector3(), _kuQ = new THREE.Vector3(), _kuPole = new THREE.Vector3();
function kumiHand(h, B, u) {
  const K = u.kumi789, o = K.o;
  if (K.role !== 'kumiA' || !o || !o.pos || h.far) return;
  const p = K.t / K.dur, on = clamp01((p - 0.08) / 0.12) * (p < 0.9 ? 1 : clamp01((1 - p) / 0.1));
  if (on <= 0.01) return;
  const OB = o.human && o.human.bones;
  if (OB && OB.RightForeArm && OB.RightHand) { OB.RightForeArm.getWorldPosition(_kuP); OB.RightHand.getWorldPosition(_kuQ); _kuP.lerp(_kuQ, 0.6); }
  else _kuP.set(o.pos.x, o.pos.y + 1.15, o.pos.z);
  // 胸へ入って崩す所（0.6〜）は、手首から相手の右の胸へ移す
  if (OB && OB.Spine2 && p > 0.6) { OB.Spine2.getWorldPosition(_kuQ); _kuP.lerp(_kuQ, clamp01((p - 0.6) / 0.15)); }
  B.LeftHand.getWorldPosition(_kuQ);
  _kuP.lerp(_kuQ, 1 - on);
  ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _kuP, _kuPole.copy(_right).multiplyScalar(-0.7).addScaledVector(_up, -1));
}
const FLS = typeof location === 'undefined' || !/[?&]fls=0/.test(location.search);
const K705HOHA = typeof location === 'undefined' || !/[?&]k705hoha=0(&|$)/.test(location.search);   // K705 遅い歩きの歩幅（下の slow705）
// motion_aaa 8・9 横移動・後退（12/4 クラウドし）。?k89=0 で前
export const K89 = typeof location === 'undefined' || !/[?&]k89=0/.test(location.search);
// 12/31 クラウド aimi v1（足の滑り）：兵の駆けへ混ぜる録った駆け（runG・runFlee）は人ごとの籤の時刻のまま回り、土台の走りと足が合わず、互いの脚の振りを消し合って歩幅が縮んでいた。
//   担ぎの走り（K34）と同じ歩みの時計へ揃える。?v1sb=0 で前
const SYNC_K34 = ['walkHold', 'runHold', 'runLegsP'], SYNC_V1 = ['walkHold', 'runHold', 'runLegsP', 'runG', 'runFlee'];
const RUN10 = typeof location === 'undefined' || !/[?&]run10=0/.test(location.search);   // motion_aaa 10 後ろへの駆けは後ずさりで（12/4 クラウドさ）
// motion_aaa 47 Ragdoll（12/4 クラウドか）：近い（16m 内）・名のある者・本人の倒れだけ、短い物理で手足と首を動かし、倒れ切る前に固める。?rd47=0 で前
// motion_aaa 34・35 足Phase（12/4 クラウドか）：録った動きごとに、左の腿が一番前へ出る時刻（左足の着く頃・0〜1）を腿の回りの軌跡から一度だけ量る。
//   量り（_k34_phase_probe.mjs）：歩き0.27・走り0.16・担ぎの歩き（walkHold）0.91・担ぎの走り（runHold）0.23。
//   前は走りが歩きより一割ずれ、担ぎの二つは人ごとの籤の時刻のまま回り、旗を持って歩く・仲間を担いで退く者の足が混ぜた土台の足と逆に出て、歩きと走りの間で足が入れ替わった
const _legPh = new WeakMap();
export function legPhase(clip) {
  let v = _legPh.get(clip);
  if (v !== undefined) return v;
  v = 0;
  const L = clip.tracks.find((t) => /LeftUpLeg\.quaternion$/.test(t.name)), R = clip.tracks.find((t) => /RightUpLeg\.quaternion$/.test(t.name));
  if (L && R && clip.duration > 0) {
    const iL = L.createInterpolant(), iR = R.createInterpolant(), fz = (q) => 2 * (q[1] * q[2] + q[3] * q[0]);   // 腿の向き（骨の +Y）の前後
    let best = -Infinity;
    for (let i = 0; i < 64; i++) { const t = i / 64 * clip.duration, d = fz(iL.evaluate(t)) - fz(iR.evaluate(t)); if (d > best) { best = d; v = i / 64; } }
  }
  _legPh.set(clip, v);
  return v;
}
const RD47 = typeof location === 'undefined' || !/[?&]rd47=0/.test(location.search);
const RD47_MAX = 8;            // 同時に物理で動かす亡骸の数（携帯の重さを増やさない）
const _rdStarts = [];          // 物理を始めた時刻（2.4 秒で抜ける）
const _rdU = new THREE.Vector3(), _rdC = new THREE.Vector3(), _rdW = new THREE.Vector3(), _rdA = new THREE.Vector3(), _rdD = new THREE.Vector3(), _rdX = new THREE.Vector3();
// 鎖ごと：骨・つながる下の骨と量・ばね・粘り・回る遅れの効き・押しの効き・向き（体の上へ +1・下へ -1）
const RD_CHAINS = [
  ['LeftArm', 'LeftForeArm', 0.45, 42, 5, 0.75, 0.55, -1],
  ['RightArm', 'RightForeArm', 0.45, 42, 5, 0.75, 0.55, -1],
  ['Neck', 'Head', 0.35, 80, 9, 0.5, 0.35, 1],
  ['LeftUpLeg', 'LeftLeg', 0.3, 95, 12, 0.32, 0.25, -1],
  ['RightUpLeg', 'RightLeg', 0.3, 95, 12, 0.32, 0.25, -1],
];
const rdNamed = (u) => !!(u.isPlayer || u.name || u.isSub || u.type === 'busho' || u.look && (u.look.hero || u.look.officer || isNamed(u.look)));
// 根元（army_anim.js animDeath が倒す兵の根元）の回りの速さと胴の真ん中の速さの変わりを、手足の遅れ（慣性）として骨のばねへ入れる。
//   体が地を打って急に止まると、腕と首は勢いのまま先へ振れ、ばねと粘りで戻りながら DEATH_END の手前で止まって固まる（以後は humans_runtime の h.still）
function ragdoll47(h, B, u, dt, m) {
  const D = u.death;
  let R = h.rd47;
  if (!R || R.D !== D) {
    const now = ARMY?.time ?? 0;
    while (_rdStarts.length && now - _rdStarts[0] > 2.4) _rdStarts.shift();
    const ok = !h.far && HUM.fx && !reduceMotion() && !D.aid && !(D.carry > 0) && !(D.crawl > 0) && (D.t || 0) < 0.5
      && (rdNamed(u) || (u.camD ?? 99) < 16) && _rdStarts.length < RD47_MAX;
    R = h.rd47 = { D, ok, init: false, th: new Float32Array(RD_CHAINS.length * 2), om: new Float32Array(RD_CHAINS.length * 2),
      r: new THREE.Vector3(), f: new THREE.Vector3(), up: new THREE.Vector3(), c: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(), peak: 0 };
    if (ok) _rdStarts.push(now);
  }
  if (!R.ok) return;
  _rdU.set(m[4], m[5], m[6]).normalize();
  _rdC.set(m[12], m[13], m[14]).addScaledVector(_rdU, 0.9);
  if (!R.init || dt <= 1e-4) { R.init = true; R.r.copy(_right); R.f.copy(_fwd); R.up.copy(_rdU); R.c.copy(_rdC); R.v.set(0, 0, 0); R.w.set(0, 0, 0); return; }
  // 根元の回る速さ（三つの軸の前のコマとの外積から）と、胴の真ん中の速さ
  _rdW.crossVectors(R.r, _right).add(_rdX.crossVectors(R.f, _fwd)).add(_rdX.crossVectors(R.up, _rdU)).multiplyScalar(0.5 / dt);
  _rdA.copy(_rdC).sub(R.c).divideScalar(dt);
  // 回りの変わり（角の加速）と押しの変わり（加速）。地を打つ一コマの跳ねを抑える
  _rdX.copy(_rdW).sub(R.w).divideScalar(dt).clampLength(0, 90);
  const ax = _rdX.dot(_right), az = _rdX.dot(_fwd);
  R.w.copy(_rdW); R.r.copy(_right); R.f.copy(_fwd); R.up.copy(_rdU); R.c.copy(_rdC);
  _rdW.copy(_rdA).sub(R.v).divideScalar(dt).clampLength(0, 45);
  R.v.copy(_rdA);
  // 倒れ切る手前（1.75 秒）から粘りを強めてその場で止め、DEATH_END（2.2 秒）の姿で固める
  const freeze = ease(1.75, 2.05, D.t || 0);
  const n = Math.max(1, Math.ceil(dt / (1 / 60))), sdt = dt / n;
  for (let i = 0; i < RD_CHAINS.length; i++) {
    const [, , , k0, c0, kRot, kLin, dir] = RD_CHAINS[i];
    // 手足の向き（体の上・下）に掛かる慣性の力 -a のねじり＝(向き × -a)・軸
    _rdD.copy(_rdU).multiplyScalar(dir);
    _rdA.crossVectors(_rdD, _rdW).negate();
    const fx = -kRot * ax + kLin * _rdA.dot(_right), fz = -kRot * az + kLin * _rdA.dot(_fwd);
    const k = k0 * (1 - freeze), c = c0 * (1 + 10 * freeze);
    for (let j = 0; j < 2; j++) {
      const q = i * 2 + j, f = j === 0 ? fx : fz;
      let th = R.th[q], om = R.om[q];
      for (let s = 0; s < n; s++) { om += (f * (1 - freeze) - k * th - c * om) * sdt; th += om * sdt; }
      if (th > 0.7) { th = 0.7; om = Math.min(0, om); } else if (th < -0.7) { th = -0.7; om = Math.max(0, om); }
      R.th[q] = th; R.om[q] = om;
      R.peak = Math.max(R.peak, Math.abs(th));
    }
  }
  if (typeof window !== 'undefined' && window.__rd47) window.__rd47.peak = Math.max(window.__rd47.peak || 0, R.peak);
  for (let i = 0; i < RD_CHAINS.length; i++) {
    const [b0, b1, k1] = RD_CHAINS[i], tx = R.th[i * 2], tz = R.th[i * 2 + 1];
    if (Math.abs(tx) + Math.abs(tz) < 1e-3 || !B[b0]) continue;
    rotWorld(B[b0], _right, tx); rotWorld(B[b0], _fwd, tz);
    if (B[b1]) { rotWorld(B[b1], _right, tx * k1); rotWorld(B[b1], _fwd, tz * k1); }
  }
}


// ---------------- 動かす ----------------
// 骨を世界の軸のまわりに回す（動きの後から足す）
const _pq = new THREE.Quaternion();
const MLOOK = typeof location === 'undefined' || !/[?&]mlook=0/.test(location.search);
const _ax = new THREE.Vector3();
const _dgP = new THREE.Vector3(), _dgM = new THREE.Vector3();
const MTHUD = typeof location === 'undefined' || !/[?&]mthud=0/.test(location.search), _thP = new THREE.Vector3();
const DEATH_GRIP = typeof location === 'undefined' || !/[?&]deathgrip=0/.test(location.search);
// K831（kaito 12/07「人の動きをもっと自然に」）：動きのつなぎの跳ね消し（全戦共通）。止まり→歩き・歩き→走り・走り→止まり・構え・振り・倒れの入りで、
//   骨の形が一コマで大きく飛ぶ所（数え：歩き出しの一コマに前腕・上腕が 0.8〜2.4 rad 飛ぶ。docs/status/k831/）を、飛ぶ前の形から 0.2 秒ほどで
//   新しい形へ流す（飛んだ分だけを骨ごとに覚えて、ばねで消す＝慣性のつなぎ）。ふだんの速い振り（前のコマから少しずつ速くなる）は飛びと見ない。
//   骨の数・形・材質・兵の数は変えない。飛んだ骨がある人だけ行列を書き直す。?k831=0 で前
const K831 = typeof location === 'undefined' || !/[?&]k831=0(&|$)/.test(location.search);
const _k831q = new THREE.Quaternion();
function k831Smooth(h, dt) {
  const bs = h.k831b || (h.k831b = h.animB.filter((b) => !/Hand[A-Z]|Thumb|Index|Middle|Ring|Pinky|End$/.test(b.name)));
  const n = bs.length;
  let S = h.k831;
  if (!S || S.n !== n) S = h.k831 = { n, raw: new Float32Array(n * 4), out: new Float32Array(n * 4), off: new Float32Array(n * 4), sp: new Float32Array(n), on: new Uint8Array(n), any: 0, fresh: true };
  const R = S.raw, O = S.out, F = S.off, fresh = S.fresh || dt <= 0 || dt > 0.25;
  const decay = 1 - Math.exp(-dt / 0.075);
  let any = 0;
  for (let i = 0; i < n; i++) {
    const q = bs[i].quaternion, j = i * 4;
    if (fresh) { R[j] = O[j] = q.x; R[j + 1] = O[j + 1] = q.y; R[j + 2] = O[j + 2] = q.z; R[j + 3] = O[j + 3] = q.w; S.sp[i] = 0; S.on[i] = 0; continue; }
    // 前のコマの元の形からの回り（1-|dot| ≒ 角²/8）
    const d = Math.min(1, Math.abs(q.x * R[j] + q.y * R[j + 1] + q.z * R[j + 2] + q.w * R[j + 3]));
    const a = Math.sqrt(8 * (1 - d));
    const lim = Math.max(0.3, S.sp[i] * 2.4 + 8 * dt);
    if (a > lim) {
      // 飛んだ：今の出の形（O）を保つ差を覚える（F = O * q⁻¹）
      _k831q.set(O[j], O[j + 1], O[j + 2], O[j + 3]).multiply(_fq.copy(q).invert());
      F[j] = _k831q.x; F[j + 1] = _k831q.y; F[j + 2] = _k831q.z; F[j + 3] = _k831q.w; S.on[i] = 1;
      S.sp[i] = S.sp[i] * 0.5 + lim * 0.25;
    } else S.sp[i] = S.sp[i] * 0.6 + a * 0.4;
    R[j] = q.x; R[j + 1] = q.y; R[j + 2] = q.z; R[j + 3] = q.w;
    if (S.on[i]) {
      _k831q.set(F[j], F[j + 1], F[j + 2], F[j + 3]);
      if (_k831q.w < 0) _k831q.set(-_k831q.x, -_k831q.y, -_k831q.z, -_k831q.w);
      _k831q.slerp(_fq.identity(), decay);
      if (_k831q.w > 0.99985) S.on[i] = 0;
      else { F[j] = _k831q.x; F[j + 1] = _k831q.y; F[j + 2] = _k831q.z; F[j + 3] = _k831q.w; q.premultiply(_k831q); bs[i].updateMatrix(); any = 1; }
    }
    O[j] = q.x; O[j + 1] = q.y; O[j + 2] = q.z; O[j + 3] = q.w;
  }
  S.fresh = false;
  if (any) syncBones(h);
}
const F12_SNAP = typeof location === 'undefined' || !/[?&]f12snap=0/.test(location.search);
const F12_SNAP2 = typeof location === 'undefined' || !/[?&]f12snap2=0/.test(location.search);
// 12/19 F58（1.11「鉄砲が手から浮く」残り）：込め直し・筒を下ろす間（u.lh あり）の鉄砲は下の寄せが 0.3m までで、歩きながら下ろす兵の右手が台から 0.3〜0.8m 離れるコマ（姉川 576 回に 6 回）は寄せずに残っていた。
//   ほかの得物と同じ 0.9m まで寄せる。既定は切（?f58reload=1 で入れる）
const F58_RELOAD = typeof location !== 'undefined' && /[?&]f58reload=1\b/.test(location.search);
// 12/19 F66：隊旗の竿を空いた手に通す（既定は切・?f66std=1）。中身は f66_std.js
// 12/05 F11：止め（倒れた敵へ槍を下ろす・dragging.death.mercyT）の間も腕は柄を握る形（748 行の armsPose）なのに、寄せが「引きずる人」として外していた（野田福島で 0.3〜0.56m）。?f12drag=0 で前
const F12_DRAG = typeof location === 'undefined' || !/[?&]f12drag=0/.test(location.search);
// 12/23 F24（1.11「槍が手から浮く」・?f24yari=1・既定は切）：仲間を引きずる間（u.dragging・止めの外）は上の寄せの外で、腕は仲間を引くのに槍は手の置き場に残り 55cm 離れた（桶狭間 44.7 秒）。引く間も柄を拳へ寄せる（形・色は変えない）
const F24YARI_D_Q = typeof location !== 'undefined' && /[?&]f24yari=1(&|$)/.test(location.search); const F24YARI_D = () => F24YARI_D_Q || !!(globalThis.__apx && globalThis.__apx.f24yari);   // 12/24 F72：実行時の口（globalThis.__apx.f24yari）も URL と OR（同じコマの切／入の道具が切り替える・既定の動きは不変）
const _snA = new THREE.Vector3(), _snD = new THREE.Vector3();
// 骨の世界の行列を親から辿って直す時（getWorldPosition・applyWorldRot）、動かしている人の根元（h.root）より上は辿らない。
//   根元より上（兵の根元・鞍・馬・場面）は人を動かす間に変わらないので、動かし始めに一度だけ直す。毎回辿ると骨一本ごとに五〜六段ぶん余計に掛け算していた。
//   動かしている間（CUR が正）だけ効き、ほかの時は three の元のまま（根元まで全部辿る）
let PASS = 0;
// 12/25 クラウド F63 ?f63cnt=1（数えるだけ・既定は切）：骨の辿り直し（BP.updateWorldMatrix）の回数・辿った骨・掛け算・省いた数・動かす回（driveHuman・freshBegin）。window.__f63c で読む
const F63CNT = typeof location !== 'undefined' && /[?&]f63cnt=1(&|$)/.test(location.search);
const F63C = { calls: 0, walk: 0, mul: 0, fast: 0, same: 0, ro: 0, zero: 0, drive: 0, fresh: 0, who: {}, chain: {} };
if (F63CNT && typeof window !== 'undefined') window.__f63c = F63C;
let CUR = -1;
let RO = false;
// 12/25 クラウド F63 ?f63once（humans_bones.js onceRig）：直し済みの印を付ける・その骨より下を消す。?f63oncechk=1：止めた骨から根元までを別に求め直し、十六の数が一つでも違えば window.__f63once.bad
const F63ONCHK = F63ONCE && typeof location !== 'undefined' && /[?&]f63oncechk=1(&|$)/.test(location.search);
const F63OS = { stop: 0, chk: 0, bad: 0, badAt: null };
if (F63ONCE && typeof window !== 'undefined') window.__f63once = F63OS;
if (F63ONCE) ONCE.stamp = (c) => { const R = c._f63R; if (R !== undefined && CUR >= 0) R.ok[c._f63i] = CUR; };
function onceOk(c) { const R = c._f63R; if (R !== undefined) R.ok[c._f63i] = CUR; }
function onceNew(c) { const R = c._f63R; if (R !== undefined) { const i = c._f63i; R.ok.fill(0, i + 1, R.end[i]); R.ok[i] = CUR; } }
function onceDirty(c) { const R = c._f63R; if (R !== undefined) { const i = c._f63i; R.ok.fill(0, i, R.end[i]); } }
const _ocA = [], _ocM = new THREE.Matrix4(), _ocW = new THREE.Matrix4(), _ocT = new THREE.Matrix4();
function onceChk(n) {
  F63OS.stop++; F63OS.chk++;
  let k = 0; for (let o = n; o && o._fresh !== CUR; o = o.parent) _ocA[k++] = o;
  const top = _ocA[k - 1]; if (!top || !top.parent) return;
  _ocW.copy(top.parent.matrixWorld);
  for (let i = k - 1; i >= 0; i--) {
    const o = _ocA[i]; _ocA[i] = null;
    if (o.matrixAutoUpdate) _ocT.compose(o.position, o.quaternion, o.scale); else _ocT.copy(o.matrix);
    mulMW(_ocM, _ocW, _ocT); _ocW.copy(_ocM);
  }
  const a = _ocW.elements, e = n.matrixWorld.elements;
  for (let i = 0; i < 16; i++) if (!Object.is(a[i], e[i])) { F63OS.bad++; if (!F63OS.badAt) F63OS.badAt = (n.name || '?') + ' ' + i + ' ' + a[i] + ' ' + e[i]; break; }
}
const _chain = [];
{
  const BP = THREE.Bone.prototype, base = THREE.Object3D.prototype.updateWorldMatrix;
  BP.updateWorldMatrix = function (updateParents, updateChildren) {
    if (CUR < 0 || !updateParents || updateChildren) return base.call(this, updateParents, updateChildren);
    let n = this, k = 0;
    // RO（読むだけの回・12/04 F21）：この回にもう直した骨（_ro）で止める。骨を書き換えない所（鐙・手綱の置き直し）だけで立てる
    if (F63ONCE) {   // 12/25 F63 ?f63once：直し済みの骨（R.ok がこの回）で止める
      if (RO) while (n && n._fresh !== CUR && n._ro !== CUR && !(n._f63R !== undefined && n._f63R.ok[n._f63i] === CUR)) { _chain[k++] = n; n = n.parent; }
      else while (n && n._fresh !== CUR && !(n._f63R !== undefined && n._f63R.ok[n._f63i] === CUR)) { _chain[k++] = n; n = n.parent; }
      if (F63ONCHK && n && n._fresh !== CUR) onceChk(n);
    } else if (RO) while (n && n._fresh !== CUR && n._ro !== CUR) { _chain[k++] = n; n = n.parent; }
    else while (n && n._fresh !== CUR) { _chain[k++] = n; n = n.parent; }
    if (!n) { if (F84DOM) for (let i = 0; i < k; i++) _chain[i] = null; return base.call(this, updateParents, updateChildren); }   // 動かしている人の骨でなければ元のまま（12/28 F84 ?f84dom=1：辿った並びを空けてから戻る。空けないと並びが前の戦の骨→兵→組→戦を題でも掴んでいた）
    if (F63CNT) { const C = F63C; C.calls++; C.walk += k; if (RO) C.ro++; if (k === 0) C.zero++; if (C.calls % 23 === 0) { const st = (new Error().stack || '').split('\n').slice(2, 5).map((l) => (l.match(/(\w+) \(.*\/(\w+\.js):(\d+)/) || []).slice(1).join(':')).filter(Boolean).join(' < '); C.who[st] = (C.who[st] || 0) + 1; C.chain[k] = (C.chain[k] || 0) + 1; } }   // 12/25 F63 ?f63cnt：辿り直しの数え
    for (let i = k - 1; i >= 0; i--) {
      const c = _chain[i];
      _chain[i] = null;
      if (RO) c._ro = CUR;
      // 位置・回転・拡大と親の行列が前に求めた時のままなら、掛け算を省く（IK で根元から何度も辿り直していた。熱の対策 10/28）
      if (c.matrixAutoUpdate && c.parent !== null && c.matrixWorldAutoUpdate === true) {
        // 12/05 F18（?f18ik）：同じ回の中で、親の世界の行列が直されていない（印が同じ）・自分の位置回転拡大が同じなら、42 の数を比べずに省く
        if (FASTIK && c._ikp === CUR && c.parent._wst !== undefined && c._ikps === c.parent._wst && c._ikws === c._wst && ikTrs(c)) { if (F63CNT) F63C.fast++; if (F63ONCE) onceOk(c); const K = globalThis.__f18ikCheck; if (K) { K.fast++; if (!ikSame(c)) K.wrong++; } continue; }   // __f18ikCheck：確かめ（省いた時に前の比べも当てて、食い違いを数える）
        if (ikSame(c)) { if (F63CNT) F63C.same++; if (F63ONCE) onceOk(c); if (FASTIK) ikStamp(c); continue; }
        if (F63CNT) F63C.mul++;
        if (F63BONE) composeMul(c, c.parent.matrixWorld); else { c.updateMatrix(); mulMW(c.matrixWorld, c.parent.matrixWorld, c.matrix); } ikKeep(c);   // 12/25 F63 ?f63bone：三つの呼びを一つに（式は同じ）
        if (FASTIK) { c._wst = ++globalThis.__f18wst; ikStamp(c); }
        if (F63ONCE) onceNew(c);
        continue;
      }
      if (F63ONCE) onceDirty(c);
      if (c.matrixAutoUpdate) c.updateMatrix();
      if (c.matrixWorldAutoUpdate === true) { if (c.parent === null) c.matrixWorld.copy(c.matrix); else mulMW(c.matrixWorld, c.parent.matrixWorld, c.matrix); c._wst = ++globalThis.__f18wst; }
    }
  };
}
// 12/05 F18（K736）：骨の世界の行列を直した時に印（_wst）を進め、同じ回の中では 42 の数でなく印と位置回転拡大の 10 で比べる（既定は入・?f18ik=0 か __apx.f18ik=0 で前の通り）。
//   省く／省かないの決めは前と全く同じ（d15・k06・e09・稲葉山で省いた 206 万回に前の比べを当て、食い違い 0）＝出来る姿は同じ。ik の控えの CPU が約半分（一コマの 1% ほど）
let FASTIK = false;
globalThis.__f18wst = globalThis.__f18wst || 0;
const F18IK_URL = !(typeof location !== 'undefined' && /[?&]f18ik=0/.test(location.search));   // 既定は入（?f18ik=0 で前の 42 の数の比べだけ）
function ikStamp(c) { c._ikp = CUR; c._ikps = c.parent._wst; c._ikws = c._wst; }
function ikTrs(c) {
  const m = c._ikm; if (m === undefined) return false;
  const p = c.position, q = c.quaternion, s = c.scale;
  return m[0] === p.x && m[1] === p.y && m[2] === p.z && m[3] === q.x && m[4] === q.y && m[5] === q.z && m[6] === q.w && m[7] === s.x && m[8] === s.y && m[9] === s.z;
}
// 控え：位置3・回転4・拡大3・親の世界16・自分の世界16（自分の世界も比べ、ほかの所が直に書いた時は求め直す）
function ikSame(c) {
  const m = c._ikm;
  if (m === undefined) return false;
  const p = c.position, q = c.quaternion, s = c.scale;
  if (m[0] !== p.x || m[1] !== p.y || m[2] !== p.z || m[3] !== q.x || m[4] !== q.y || m[5] !== q.z || m[6] !== q.w || m[7] !== s.x || m[8] !== s.y || m[9] !== s.z) return false;
  const a = c.parent.matrixWorld.elements, w = c.matrixWorld.elements;
  for (let i = 0; i < 16; i++) if (m[10 + i] !== a[i] || m[26 + i] !== w[i]) return false;
  return true;
}
function ikKeep(c) {
  const m = c._ikm || (c._ikm = new Float64Array(42));
  const p = c.position, q = c.quaternion, s = c.scale;
  m[0] = p.x; m[1] = p.y; m[2] = p.z; m[3] = q.x; m[4] = q.y; m[5] = q.z; m[6] = q.w; m[7] = s.x; m[8] = s.y; m[9] = s.z;
  const a = c.parent.matrixWorld.elements, w = c.matrixWorld.elements;
  for (let i = 0; i < 16; i++) { m[10 + i] = a[i]; m[26 + i] = w[i]; }
}
// 12/04 F21（重さ・k06 関ヶ原）：馬の骨（humans_horse_animate.js driveHorse）も、動かす間は馬の根元（h）より上を辿らない。
//   前は上の省きが人だけに効き、馬は骨を一本回すたびに場面の根まで全部の行列を作り直していた（driveHorse の四割弱）。
//   根元 o の世界の行列は呼ぶ側が先に直す。返り値（前の印）を freshEnd へ渡して戻す。値は前と同じ（省くのは同じ値になる掛け算だけ）
//   ro＝真：その回の間は骨を書き換えない約束（読むだけ）。同じ骨を何度読んでも、行列を直すのは一度だけにする
function freshBegin(o, ro = false) { if (F63CNT) F63C.fresh++; const prev = CUR; o._fresh = CUR = ++PASS; RO = ro; FASTIK = F18IK_URL && globalThis.__apx?.f18ik !== 0; return prev; }
function freshEnd(prev) { CUR = prev; RO = false; }
function driveHuman(h, dt, fine = true, arms = true) {
  if (window.__apx?.noskin && h.poseReady) return;
  h.skelDirty = true;
  if (F63CNT) F63C.drive++;
  h.root.updateWorldMatrix(true, false);
  h.root._fresh = CUR = ++PASS; FASTIK = F18IK_URL && globalThis.__apx?.f18ik !== 0;
  try { driveHuman0(h, dt, fine, arms); } finally { CUR = -1; chainEnd(); }   // 12/18 F41：途中で落ちても省きの区間を残さない
  if (F78KB.value === 2) { if (h.u && h.u.offscreen && h.u.camD < KB_D) { syncBones(h); refreshSocks(h); for (const k of KB_SKIN) { const o = h.parts[k]; if (o && o.visible) o.updateWorldMatrix(true, false); } } }
  else if (F78KB.value && h.u && h.u.offscreen) { h.root.updateMatrixWorld(true); refreshSocks(h); }
}
// 12/27 F78（?f78kb=1・既定切。1.11 寄りで兜が映らない・頭から外れる武将）：画面の外の印（u.offscreen）の兵は units.js visibleUnitMatrixWorld が根だけ直して
//   頭の受け（sock:Head）へ降りないので、骨（皮）はここで今に動くのに、受けに付いた兜・笠は前に受けを直した所に残った（四万十の福留親政：受けと骨の差 0.32m）。
//   カメラが急に寄ったコマ（印を決めた後にカメラが動く・80m の移し）で、兜が頭の横に描かれるか、古い場所で視錐台に切られて髷の頭だけになる。
//   同じ根で、体と顔の皮（k705・k705b3）の行列も前の所に残り、そこで視錐台に切られて体ごと描かれず、兜だけが宙に残るコマもあった（布施の長尾景虎：受けと骨は合っているのに顔と体が無い）。
//   =1 の時だけ、画面の外の印の兵は骨を動かしたら根から求め直し、受けも骨に合わせる（画面の中の兵は描く前の更新で直るので何もしない）
// 12/27 夜 F78（?f78kb=2）：=1 は根から全部求め直すので、前は描かれなかった兵まで一度描かれ、その分が見せの兵の渡し・見通しの輪で「消え」と数えられた
//   （岩崎 t07 旗なし 7 回で計 1 → =1 で計 26、河越 h01 0 → 3・5）。=2 はカメラから 45m 内（寄りで顔の見える遠さ）の画面の外の印の兵だけ、骨の並び（根から骨の親までの数段・syncBones）と頭の受け（兜・笠）と体の皮（k705・k705b3・k697）の行列だけを今にする
//   （根から下の全部・遠い兵は触らない）。寄りで兜が外れる・兜だけ残って顔と体が無いのを直し、映る兵の数は変えない
const KB_SKIN = ['k705', 'k705b3', 'k697'];
const KB_D = (() => { const m = typeof location !== 'undefined' && /[?&]f78kbd=([\d.]+)/.exec(location.search); return m ? +m[1] : 45; })();   // 確かめ用：?f78kbd=<m> で遠さを替える（0＝何もしない対照）
export const F78KB = { value: typeof location !== 'undefined' ? (/[?&]f78kb=2(&|$)/.test(location.search) ? 2 : /[?&]f78kb=1(&|$)/.test(location.search) ? 1 : 0) : 0 };
globalThis.__f78kbV = F78KB;   // k705_bushou.js の顔の皮の描く前（受けを骨へ合わせる）も同じ旗を読む
const K744ST = typeof location === 'undefined' || !/[?&]k744st=0/.test(location.search);   // ?k744st=0：侍の待ちの腰の落としを外す（比べ用）
const KNEES = ['LeftLeg', 'RightLeg'];
// 12/19 クラウド F63（?f63gc=1・既定は切）：driveHuman0 は大きく V8 の最上の最適化に乗らず、並びを for…of で回すたびに回し手の答えの物を作って捨てていた（e09 の割り当ての『next < driveHuman0』）。番号で同じ順に回す
const F63GC = typeof location !== 'undefined' && /[?&]f63gc=1(&|$)/.test(location.search);
function driveHuman0(h, dt, fine = true, arms = true) {
  _dmT = performance.now();
  const u = h.u, fallen = !u.alive || !!u.dying;
  if (h.settledOffset) {
    h.model.position.x -= h.settledX;
    h.model.position.y -= h.settledY;
    h.model.position.z -= h.settledZ;
    h.settledOffset = false;
  }
  if (!fallen && u.contactFrozen && h.drove && !fine) return;
  const B = h.bones;
  const time = (h.clock = (h.clock || 0) + dt);
  // 速さ（位置の動きから）
  const dx = u.pos.x - h.last.x, dz = u.pos.z - h.last.z;
  h.last.copy(u.pos);
  const inst = u.forceSpd ?? (dt > 0 && !u.perch ? Math.min(12, Math.hypot(dx, dz) / dt) : 0);   // 舟・台の上（perch）は運ばれる分を歩みに数えない
  const prev = h.spd;
  if (fallen && h.deathSpeed === undefined) h.deathSpeed = prev;
  h.spd += (inst - h.spd) * Math.min(1, dt * 6);
  // 曲がる速さと、止まりかけ（馬上の体の傾きに使う）
  const hd0 = h.lastH ?? u.heading; h.lastH = u.heading;
  let dh = u.heading - hd0; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
  h.turn = (h.turn || 0) + ((dt > 0 ? dh / dt : 0) - (h.turn || 0)) * Math.min(1, dt * 4);
  h.decel = (h.decel || 0) + (Math.max(0, dt > 0 ? (prev - h.spd) / dt : 0) * 0.3 - (h.decel || 0)) * Math.min(1, dt * 3);
  // 押されて滑る間は、地面の移動を歩きの速さに数えない。
  const sp = u.mounted || fallen ? 0 : u.slipT > 0 ? Math.hypot(u.mv.x, u.mv.z) : h.spd;
  // 接敵した徒歩は大股の走りから、構えを保った短い足運びへ移る。
  // 今ある相手だけを見る。兵の位置・速さ・攻撃の時計には触れない。
  const gaitWeapon = u.wpnKind || u.lookWeapon;
  const gaitFoe = u.atk?.target || u.swing?.target || u.target || u.poseTarget;
  let closeGait = 0;
  if (!h.far && !fallen && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed && !u.climb
    && !u.dodging && !u.hit && !(u.stagger > 0) && !(u.pinT > (ARMY?.time ?? 0))
    && (gaitWeapon === 'spear' || gaitWeapon === 'sword') && gaitFoe?.alive && gaitFoe.pos && !gaitFoe.isStruct
    && gaitFoe.team !== u.team && Math.abs(gaitFoe.pos.y - u.pos.y) < 1.2) {
    const reach = gaitWeapon === 'spear' ? 5.2 : 3;
    closeGait = clamp01((reach - Math.hypot(gaitFoe.pos.x - u.pos.x, gaitFoe.pos.z - u.pos.z)) / 1.8)
      * (1 - clamp01((sp - 4.2) / 1.8));
  }
  // 後列は敵を直接狙っていなくても、前列から伝わる押し合いに合わせて足を刻む。
  // 脚だけが大股で走り続ける姿を避け、既存の接触量を使う。
  if (!fallen && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed && !u.climb
    && !u.dodging && !u.hit && !(u.stagger > 0) && sp < 3.2) {
    closeGait = Math.max(closeGait, (u.contactBrace || 0) * (1 - clamp01((sp - 1.6) / 1.6)));
  }
  h.closeGait = (h.closeGait || 0) + (closeGait - (h.closeGait || 0)) * Math.min(1, dt * 7);
  const combatGait = !fallen && !u.mounted && !u.isPlayer && !h.far ? h.closeGait : 0;
  // 敵へ胸を向けた横移動は、前へ歩く見本のまま滑らせず、短い送り足へ。
  // 実際の移動を読むだけ。遠い兵・騎馬・回避・被弾には重ねない。
  const travel = Math.hypot(dx, dz);
  let sideWant = combatGait > 0 && closeGait > 0 && sp > 0.25 && travel > 1e-4 && HUM.fx && !reduceMotion()
    ? (dx * Math.cos(u.heading) - dz * Math.sin(u.heading)) / travel * combatGait : 0;
  // motion_aaa 8・9（12/4 クラウドし）：斬り合っていない近い兵（引き足で敵を見たまま下がる・鉄砲や弓が向きを保って寄る・隊の持ち場へ横へ寄る）は、
  //   向きと違う横へ動いても前へ歩く足のまま体ごと横へ滑っていた→横へ動く分が四割を超えれば、得物を問わず斬り合いと同じ送り足（横へ開く足と寄せる足）に。
  //   駆け足（2.8m/秒より上）・騎馬・逃げ・倒れには重ねない。?k89=0 で前
  let sideFree = 0;
  if (K89 && !sideWant && !h.far && !fallen && !u.isPlayer && !u.mounted && !u.fleeing && !u.downed && !u.climb && !u.dodging && !u.hit
    && !(u.stagger > 0) && sp > 0.25 && sp < 2.8 && travel > 1e-4 && HUM.fx && !reduceMotion()) {
    const sd = (dx * Math.cos(u.heading) - dz * Math.sin(u.heading)) / travel;
    sideFree = clamp01((Math.abs(sd) - 0.4) / 0.35) * (1 - clamp01((sp - 2.2) / 0.6));
    sideWant = sd * sideFree;
  }
  h.sideFree = (h.sideFree || 0) + (sideFree - (h.sideFree || 0)) * Math.min(1, dt * 8);
  h.gaitSide = (h.gaitSide || 0) + (sideWant - (h.gaitSide || 0)) * Math.min(1, dt * 8);
  const sideGait = (combatGait > 0 && closeGait > 0 || h.sideFree > 0.01) && HUM.fx && !reduceMotion() ? Math.abs(h.gaitSide) : 0;
  // motion_aaa 24（12/4 クラウドか）：疲れ切った者（u.tire24 が六割より上）は歩幅が縮む（同じ速さなら足を細かく運ぶ＝滑らない）。?k24tire=0 で前
  // 12/5 iMac 見た目の係（K697 女の形）：小袖の裾の女（K697ZW）は歩幅を六割に（裾が脚で二股・天幕に開かない＝小股で運ぶ。拍子は下の timeScale で速める）。?k697wb=0 で前
  const kimonoK = h.k697W ? 0.6 : 1;
  // K705 歩き方（12/19 iMac 見た目の係 JPjoy・窓口の見立て「皆同じ硬い歩き方」）：録った歩き（SRC.vWalk 1.75m/秒の大股）を遅い歩き（隊の行軍 1.3m/秒）では
  //   拍子だけ 0.65〜0.87 倍に落として回していたので、歩幅も膝の上がりも大股のままのスローモーション（跳ぶような足）に見えた。人は遅く歩く時は歩幅も縮める
  //   （歩幅は速さの平方根ほど）。録った速さより遅い間は歩幅を √(速さ/録った速さ) まで縮め（七割二分まで）、その分は拍子が速まる（足は滑らない）。?k705hoha=0 で前
  const slow705 = K705HOHA && !u.mounted && sp > 0.05 && sp < SRC.vWalk ? Math.max(0.72, Math.sqrt(sp / SRC.vWalk)) : 1;
  const shortStride = slow705 * kimonoK * (1 - 0.3 * combatGait) * (1 - 0.65 * sideGait) * (TIRE24 && !u.isPlayer ? 1 - 0.22 * clamp01(((u.tire24 || 0) - 0.6) / 0.4) : 1);
  // motion_aaa 10 Run（12/4 クラウドさ）：向きと逆へ速く下がる兵（2.6m/秒より上）は、前へ駆ける録った走りのまま後ろへ滑っていた（歩きだけ逆回しで、走りの重さは前回し）。
  //   後ろへ真っ直ぐの駆けは使わず、後ずさり（歩きの逆回し）だけで運ぶ。前・斜め・横の駆けは今のまま。?run10=0 で前
  const bk10 = RUN10 && !u.mounted ? clamp01(-(h.backK ?? 1)) : 0;
  const G75 = GAIT.on && u.isPlayer && !u.mounted && !h.far && kimonoK === 1; h.g75 = G75;   // K1475 本人の歩き方・走り方（k1475.js）
  const wRun = Math.max(0, Math.min(1, G75 ? (sp - GAIT.run0) / GAIT.runW : (sp - 2.6) / 1.6)) * (1 - combatGait) * (1 - bk10);
  // youken A1/A7 足の滑りの続き：遅い歩きを待ちと混ぜると歩幅が縮み、拍子の下限0.5で足が体より速く回って地を擦っていた。
  // 中景の兵（crowd_vat.js）と同じく、歩きは早く全部の重さにし、拍子の下限を0.2に下げて体の速さに合わせる。?fls=0 で前
  const wWalk = Math.max(0, Math.min(1, sp / (FLS ? 0.45 : 1.1))) * (1 - wRun);
  const wIdle = Math.max(0, 1 - wWalk - wRun);
  const A = h.act;
  // 録った動き（待つ間の重さの移し・斬る・突く）を土台へ混ぜる分（humans_mocap.js）
  // 12/13：動く向き（体の前・横の割合）も渡す。後ずさり・横歩きは録った動き（humans_mocap.js MSTY）へ
  const mvF = travel > 1e-4 ? (dx * Math.sin(u.heading) + dz * Math.cos(u.heading)) / travel : 1, mvS = travel > 1e-4 ? (dx * Math.cos(u.heading) - dz * Math.sin(u.heading)) / travel : 0;
  dm('d.pre'); const MC = mocapStep(h, u, gaitWeapon, dt, wIdle, wWalk, wRun, sp, !!(u.target?.alive || u.atk || u.poseTarget?.alive || u.contactBrace > 0.2), fallen, mvF, mvS, combatGait);
  A.idle.setEffectiveWeight(wIdle * (1 - MC.ki) * (1 - MC.ka)); A.walk.setEffectiveWeight(wWalk * (1 - Math.min(1, MC.kw + MC.kd)) * (1 - MC.ka)); A.run.setEffectiveWeight(wRun * (1 - Math.max(MC.kw, MC.kf || 0)) * (1 - MC.ka));
  // 12/27 motion1227：立ち姿へ寄せた待ち（A.idle）と元の待ち（A.idle0・この旗の時だけ在る）へ、膝つき・座りの割合で重みを分ける
  if (A.idle0) { const w0 = A.idle.getEffectiveWeight(), lw = fallen ? 0 : lowPosture(h, u); A.idle0.time = A.idle.time; A.idle0.setEffectiveWeight(w0 * lw); A.idle.setEffectiveWeight(w0 * (1 - lw));
    if (M1227KEI) { const on = w0 * lw > 1e-3; if (on !== A.idle0.isRunning()) { if (on) A.idle0.play(); else A.idle0.stop(); } } }   // 12/30 Kaito：使わない間の元の待ちは回さない（?m1227kei=0 で前）
  // 斬られて倒れる：録った倒れ（u.death.mc。army_anim.js が根元を同じ動きの傾きで倒す）を骨の動き全部で使う
  const mcDie = fallen && !u.mounted && mocapDeath(h, u);
  const mcDieRun = mcDie && !(h.mcDieDone && h.poseReady);
  dm('d.mocap');
  if (mcDie && (u.death.mcT || 0) >= MOCAP.clips[u.death.mc].duration) h.mcDieDone = true;
  // 録った動きが地面を送る速さ（SRC.vWalk・vRun）に合わせる（足が滑らない）
  // 歩幅は人ごとに少し違う（背丈・癖）：歩幅の広い人は拍子がゆっくり、狭い人は速い（同じ速さで歩く隊でも、足の運びがそろい過ぎない）
  const strideK = G75 ? 1 : h.strideK || (h.strideK = 0.84 + ((h.seed * 17.3) % 1) * 0.32);
  // 後ずさり：向きと逆へ動く時は、歩みの録った動きを逆に回す（前へ歩く足で後ろへ滑らない）
  const back = sp > 0.25 && Math.hypot(dx, dz) > 1e-4 ? (dx * Math.sin(u.heading) + dz * Math.cos(u.heading)) / Math.hypot(dx, dz) : 1;
  const vRun1 = SRC.vRun * (u.isPlayer || u.mounted || u.fleeing || h.far || !(h.mc?.kr > 0) ? 1 : runVK(sp, SRC.vRun, A.run.getClip().duration));   // 混ぜた駆けの歩幅（v1sb）
  const vWalk1 = SRC.vWalk * (h.mc?.kl > 0 ? walkVK(sp, SRC.vWalk, A.walk.getClip().duration, h.mc.kl) : 1);
  h.backK = (h.backK ?? 1) + ((back < -0.35 ? -1 : 1) - (h.backK ?? 1)) * Math.min(1, dt * 8);
  A.walk.timeScale = Math.min(sideGait > 0.05 ? 2.2 : Infinity, Math.max(FLS ? 0.2 : 0.5, sp / (vWalk1 * strideK * shortStride))) * (h.backK < 0 ? (K89 ? -1 : -0.8) : 1); A.run.timeScale = G75 ? Math.max(0.5, Math.min(GAIT.cap, sp / (SRC.vRun * GAIT.vRun))) : Math.max(0.7, Math.min(kimonoK < 1 ? 1.9 : (K1402 && u.isPlayer ? 1.12 : 1.35), sp / (vRun1 * strideK * kimonoK)));   // 駆け足は録った動きが小走りなので、拍子を速めすぎない（足の回りが漫画のように速くならないよう）
  // 同じ接地の拍子で歩きから走りへつなぐ。足を置く間は少しゆっくり、運ぶ間は速く。
  // 録った骨の動きは保ち、時計だけをずらす。遠い兵の更新回数は増やさない。
  // motion_aaa 34 足の拍子を先に（12/4 クラウドす）：立つ間の歩みの時計は止まった所のまま（片足を宙に上げた途中）で、動き出すと
  //   その途中から歩みの輪へ入り、一歩目の足（startStep の startL・人と時でばらばら）と録った歩みが上げる足が半分の人で食い違っていた。
  //   立つ間（歩みの重みが3%未満＝形は変わらない）に時計を「片足が地を離れる少し前（両足が着いた所）」へ寄せ、動き出しの一コマ目に
  //   横へは行く側の足・前と後ろはその足から歩みを始め、一歩目もその足にそろえる（humans_motion.js startStep が h.lead34 を読む）。?aaa34=0 で前
  if (AAA34 && SRC.walkFeet && !fallen && !u.mounted) {
    const F = SRC.walkFeet, mvW = wWalk + wRun, wrap = (d) => d - Math.round(d);
    if (mvW < 0.03) {
      const dL = wrap(F.Lup - 0.04 - h.gaitPhase), dR = wrap(F.Rup - 0.04 - h.gaitPhase);
      const lead = Math.abs(dL) <= Math.abs(dR) ? 1 : -1;
      h.gaitPhase = ((h.gaitPhase + (lead > 0 ? dL : dR) * Math.min(1, dt * 6)) % 1 + 1) % 1;
      h.lead34 = lead; h.still34 = true;
    } else if (h.still34) {
      h.still34 = false;
      let lead = h.lead34 || 1;
      if (travel > 1e-4 && B?.LeftUpLeg && B.RightUpLeg) {
        const cx = Math.cos(u.heading), cz = -Math.sin(u.heading), sd = (dx * cx + dz * cz) / travel;
        if (Math.abs(sd) > 0.45) {
          const L = B.LeftUpLeg.matrixWorld.elements, R = B.RightUpLeg.matrixWorld.elements;
          lead = ((L[12] - R[12]) * cx + (L[14] - R[14]) * cz >= 0) === (sd > 0) ? 1 : -1;   // 横へは行く側の足から
        }
      }
      // 後ずさり（逆回し）は、着いたすぐ後から戻すと先にその足が上がる
      const t0 = travel > 1e-4 && (dx * Math.sin(u.heading) + dz * Math.cos(u.heading)) / travel < -0.35 ? (lead > 0 ? F.Ldn : F.Rdn) + 0.04 : (lead > 0 ? F.Lup : F.Rup) - 0.04;
      h.gaitPhase = (t0 % 1 + 1) % 1; h.lead34 = lead;
    }
  }
  if (!fallen && !u.mounted) {
    const wd = A.walk.getClip().duration, rd = A.run.getClip().duration;
    const moving = wWalk + wRun;
    const rate = moving > 0.01 ? (wWalk * A.walk.timeScale / wd + wRun * A.run.timeScale / rd) / moving : 0;
    h.gaitPhase = ((h.gaitPhase + dt * rate) % 1 + 1) % 1;
    const phase = h.gaitPhase - Math.sin(h.gaitPhase * Math.PI * 4) * (0.012 * wWalk + 0.005 * wRun);
    // mixer がこの後 dt だけ進む分を引き、二つの足が同じ位置に着くようにする。
    A.walk.time = ((phase * wd - dt * A.walk.timeScale) % wd + wd) % wd;
    const pw = K34 ? legPhase(A.walk.getClip()) : 0;
    A.run.time = (((phase + (K34 ? legPhase(A.run.getClip()) - pw : 0)) * rd - dt * A.run.timeScale) % rd + rd) % rd;
    // K34：旗（馬印）を持つ・仲間を担ぐ者の録った歩き・走りも、同じ足が同じ時に着くよう歩みの時計へ揃える（混ぜ始めで足が入れ替わらない）
    const MA = K34 && h.mc && h.mc.act;
    if (V1SB && MA && MA.walkLegs) { const a = MA.walkLegs, d = a.getClip().duration; a.time = ((phase + WALK_OFF) * d % d + d) % d; }
    if (MA) for (const k of V1SB ? SYNC_V1 : SYNC_K34) {
      const a = MA[k]; if (!a) continue;
      const c = a.getClip(), d = c.duration;
      if (d > 0) a.time = (((phase + legPhase(c) - pw) * d - dt * a.timeScale) % d + d) % d;
    }
  }
  // 同じ値の録画は骨を書き直さない。馬上の待機や徒歩の静止中も、前のコマの
  // 構え・手綱・接地の補正を先に外す。補正済みの骨を次の基準にすると震えが積み重なる。
  if (h.poseReady) for (let i = 0; i < h.animB.length; i++) {
    h.animB[i].quaternion.copy(h.pose[i]);
  }
  // 一人称で前へ寄せた肩の付け根（humans_arms.js fpShoulderReach）を元の位置へ戻す
  if (u.isPlayer && B) fpShoulderReset(B);
  if (!fallen || !h.poseReady || mcDieRun) {
    h.mixer.update(!fallen ? dt : 0);
    if (h.k697T) k697Pose(h);   // K697：録った動きが書いた骨の位置（見本の比）を K697 の比へ戻す
    if (F63ONCE) ONCE.movedRigs(h.rigs);   // 12/25 F63 ?f63once：録った動きが骨の位置を書いた
    const bs = h.animB, P = h.pose;
    for (let i = 0; i < bs.length; i++) P[i].copy(bs[i].quaternion);
    h.poseReady = true;
  }
  // 基準を戻した骨と録画が動かした骨を、まとめて一度だけ行列へ写す。
  if (F63GC) { const AB = h.animB; for (let i = 0; i < AB.length; i++) AB[i].updateMatrix(); } else for (const b of h.animB) b.updateMatrix();
  dm('d.mixer');
  // 速く駆ける時は、録った小走りの拍子を速めすぎない代わりに、腿と膝の振りを大きくして歩幅を広げる（足が地面を滑らない）
  // 人ごとの歩幅（strideK）も、腿と膝の振りの大きさで出す
  if (!fallen && !u.mounted && (wRun > 0.05 || wWalk > 0.05) && SRC.restQ) {
    // K1402（kaito 12/23「走り方もおかしいから治して」）：本人の駆けは、録った小走りの拍子を速めて足がちょこちょこ回っていた。拍子は 1.12 倍までにし、残りは歩幅（腿の振り）で出す。?k1402=0 で前
    const need = G75 ? 0 : Math.max(0, Math.min(0.45, sp / (vRun1 * (K1402 && u.isPlayer ? 1.12 : 1.35) * strideK) - 1)) * wRun;
    // 歩幅を縮めた分は上の時計を進め、足だけが地面を滑らないようにする。
    const amp = (1 + need) * (1 + (strideK - 1) * Math.min(1, wWalk + wRun)) * shortStride;
    if (Math.abs(amp - 1) > 0.01) for (const nm in SRC.restQ) { if (amp > 1 && !nm.endsWith('UpLeg')) continue; const b = h.bones[nm];   // 歩幅は腿で広げ、膝は録った曲がりより深く折らない（蟹走りにしない）
      _fq.copy(SRC.restQ[nm]).slerp(b.quaternion, amp); b.quaternion.copy(_fq); b.updateMatrix(); }
    // 鎧を着た駆け足は腿を腰より上へ振り上げない。録画の脚だけを抑え、
    // この後の踏み込み・受け・坂の足裏補正には制限を重ねない。
    for (const nm in SRC.restQ) {
      const b = B[nm], rest = SRC.restQ[nm];
      const angle = rest.angleTo(b.quaternion);
      // K705（12/19）：遅い歩き（録った歩きより遅い）の膝は、宙を運ぶ間も脛が後ろへ跳ね上がらない所まで（1.1 → 速さに応じ 0.9〜1.1）。?k705hoha=0 で前
      const kneeCap = K705HOHA && wRun < 0.05 && sp < SRC.vWalk ? 0.9 + 0.2 * Math.max(0, sp / SRC.vWalk) : 1.1;
      const limit = nm.endsWith('UpLeg') ? (G75 ? GAIT.thigh : K1402 && (u.isPlayer || vRun1 > SRC.vRun * 1.05) && wRun > 0.5 ? 1.02 : 0.88) - combatGait * 0.2 : G75 && wRun > 0.5 ? GAIT.knee : kneeCap - combatGait * 0.3;
      if (angle > limit) { _fq.copy(rest).slerp(b.quaternion, limit / angle); b.quaternion.copy(_fq); b.updateMatrix(); }
    }
  }
  // 根元の向き（人は兵の根元の子）。倒れる途中は根元がコマごとに大きく回るので、先に今のコマの行列にしておく（前のコマの向きで骨を回すと、体がねじれて跳ねる）
  if (!u.mounted) u.mesh.updateWorldMatrix(false, false);
  dm('d.legs'); syncBones(h); dm('d.sync');
  const m = u.mesh.matrixWorld.elements;
  _right.set(m[0], m[1], m[2]).normalize(); _fwd.set(m[8], m[9], m[10]).normalize();
  // 12/28 F92 ?f92jiku=1（既定は切）：兵の根元が鏡（K697 の体）の人は _right（根元の X の列）が体の左を指し、「_right まわりに＋で前へ屈む」回しが全部 後ろへ反る。軸を作るこの一か所で、向きから見た本当の側へ返す
  if (F92JIKU && !u.mounted && _right.x * Math.cos(u.heading) - _right.z * Math.sin(u.heading) < 0) _right.negate();
  const w = u.wpnKind || u.lookWeapon;
  const engaged = !!(u.target?.alive || u.atk || u.poseTarget?.alive || u.contactBrace > 0.2) && !fallen && !u.fleeing && !u.downed && !(u.pinT > (ARMY?.time ?? 0));
  const ranged = w === 'gun' || w === 'bow';
  // 構え（腰を落とし、左足を前へ）：敵と向き合って立ち止まっている時
  // 遠い相手を選んだだけで全員を同じ構えにしない。実際の間合いで膝を緩める。
  const stanceFoe = u.atk?.target || u.swing?.target || u.target || u.poseTarget;
  const stanceReach = Math.max(1, u.reach || (w === 'spear' ? 4.8 : 2.2));
  const stanceDistance = stanceFoe?.alive && stanceFoe.pos
    ? Math.hypot(stanceFoe.pos.x - u.pos.x, stanceFoe.pos.z - u.pos.z) : Infinity;
  const nearStance = Math.max(u.contactBrace || 0, 1 - ease(stanceReach, stanceReach + 2.5, stanceDistance));
  const wantSt = !fallen && !u.fleeing && !u.downed && !(u.pinT > (ARMY?.time ?? 0)) && !u.dropped
    ? u.guarding > 0 || u.guard ? 1 : engaged && sp < 1.6 && !u.mounted && !ranged ? nearStance : 0 : 0;
  // K744 侍（12/1）：抜き身の刀を持つ徒歩の侍（K697 の侍の体）は、敵が遠くても腰を少し落とした半身で立つ（棒立ちの人形に見えた）。
  //   今ある構え（lowerBody の右足前・膝の曲げ）の六割に、両膝を緩めて腰を落とす分を足す。陣の中で座る・寛ぐ時（u.idl）と走りは今のまま。?k744s=0 で前
  const readySt = K744S && K744ST && h.k697 && !h.k705 && u.type === 'samurai' && w === 'sword' && !u.mounted && !u.isPlayer && !h.far && !fallen && !u.fleeing && !u.downed && !u.climb && !(u.idl && (u.idl.a || u.idl.sit > 0.01))
    && u.wpn && u.wpn.parent && u.wpn.visible !== false ? 0.0001 : 0;   // 12/2 三：前後の半身（右足前・腰のひねり）は膝が交わり後ろ足が爪先立ちに見えた。腰の落としと足の開き（readyK）だけにする
  h.readyK = (h.readyK || 0) + ((readySt > 0 ? 1 - 0.6 * wantSt : 0) - (h.readyK || 0)) * Math.min(1, dt * 4);   // 両膝を緩めて腰を落とす分（humans_motion.js lowerBody）
  const gaitStance = Math.max(wantSt, combatGait * 0.65, readySt);
  h.stance = (h.stance || 0) + (gaitStance - (h.stance || 0)) * Math.min(1, dt * 4);
  const st = h.stance * (1 - wRun) * (h.b3Tachi ? 0.5 : 1);   // 12/16 夜：具足の武将（k705_bushou.js b3Tachi）は斬り合いの構えの腰の落としと膝の曲げを半分に（蟹のように沈んで見えた）
  // 胴の傾き（本編の胴と同じ：のけぞり・踏み込み・走りの前傾・ひねり）
  // 被弾は後段の骨の反応だけで受ける。簡易な胴の崩れまで重ねると、
  // 同じ当たりで胸が二重に折れ、腰と足の支えから外れてしまう。
  const br = u.body && !(u.hit && !fallen && !u.mounted) ? u.body.rotation : null;
  const lk = u.mounted ? 0.3 : 1;
  // 走りの前傾は骨の歩みが自前で持つので、軽い形の前傾（u._runLean）を引く
  const brx = (br?.x || 0) - (br ? u._runLean || 0 : 0);
  rotWorld(B.Spine, _right, brx * 0.6 * lk + st * 0.1); rotWorld(B.Spine1, _right, brx * 0.4 * lk);
  rotWorld(B.Spine1, _up, (br?.y || 0) * 0.6);
  rotWorld(B.Spine, _fwd, -(br?.z || 0));
  // 半身：長柄・刀を構える時は、左の肩を前へ出して胸を右へ開く（顔は前のまま）。人ごとに少し違う
  if (!u.mounted && !fallen && (w === 'spear' || w === 'sword')) {
    const tw = (1 - (h.upK || 0)) * (1 - wRun) * (w === 'spear' ? 0.42 + (h.seed - 0.5) * 0.2 : 0.15 + h.seed * 0.1) * Math.max(st, w === 'spear' ? 0.6 : 0);
    // 刀は右足前の中段：腰を少し右前へ入れ、肩は相手へ真っ直ぐ（剣術は半身にしすぎない）
    if (w === 'sword') { if (tw > 0.01) { rotWorld(B.Hips, _up, -tw * 0.5 * st); rotWorld(B.Spine, _up, tw * 0.4 * st); } }
    else if (tw > 0.01) { rotWorld(B.Hips, _up, tw * 0.15 * st); rotWorld(B.Spine, _up, tw * 0.4); rotWorld(B.Spine1, _up, tw * 0.35); rotWorld(B.Spine2, _up, tw * 0.25); rotWorld(B.Neck, _up, -tw * 0.8); }
  }
  // 腰の上下（膝つき・かわし・息づかい）
  const by = u.body ? u.body.position.y - (u.mounted ? RIDE.y : 0) : 0;
  h.model.position.y = Math.min(0.05, by) * 0.8;
  // ?mcgt=1 買った組討ち：腰の高さは録りが持つ。コードの組討ち・膝つきの腰落としを重ねない
  if (h.mc && h.mc.ka > 0 && (u._gtLie || K789B && u.kumi789 && u.kumi789.gt)) h.model.position.y *= 1 - Math.min(1, h.mc.ka);
  h.model.position.z = 0;
  h.model.position.x = 0;
  // 馬上でも、手負いの胸と肩に息の荒さを出す。
  dm('b.stance');
  if (HUM.fx && !fallen) vitals(h, B, dt, time, sp, wIdle, wWalk, wRun, st);
  dm('b.vitals');
  if (!u.mounted && !fallen) {
    lowerBody(h, B, dt, time, st, wIdle, sp, w);
    if (HUM.fx) gaitWeight(h, B, dt, wWalk, wRun, st);
    // 間合いの内では膝をゆるめて胸を前へ預ける。兵ごとに支える脚を替え、
    // 同じ立ち姿の列にしない。足の接地と得物の握りは後段で合わせる。
    // 膝・腰・胸を別々に合わせるのは、足も接地させる近景の十八人だけ。
    // 中景は既存の contactBrace による構えを使い、骨の親行列を何度も辿らない。
    if (HUM.fx && !h.far && h.groundFeet && WORLD?.def.infantryWeight && !u.isPlayer && !u.hit && !u.downed && !u.fleeing) {
      // 柵は線分、小屋は x・z を持ち、人の pos はない。踏ん張りの間合いは人だけで測る。
      const foe = u.target || u.poseTarget;
      const target = foe?.alive && !foe.isStruct && foe.pos ? foe : null;
      const dx = target ? target.pos.x - u.pos.x : 0, dz = target ? target.pos.z - u.pos.z : 0;
      const front = u._contactFront?.alive || u._lineFront?.alive || u.pressBack?.alive;
      // 直前の味方に付く後列にも踏ん張りを渡す。揺れの拍子だけを人ごとにずらす。
      // 槍先が届く距離から腰を落とす。走り込みの最中は踏ん張りを重ねない。
      const reach = Math.max(1, u.reach || (w === 'spear' ? 4.8 : 2.2));
      const want = Math.max(sp < 1.8 ? u.contactBrace || 0 : 0, target?.alive && sp < 1.8 ? 1 - ease(reach * 0.3, reach, Math.hypot(dx, dz)) : 0,
        front && sp < 1.2 ? 0.45 : 0);
      h.pressWeight = (h.pressWeight || 0) + (want - (h.pressWeight || 0)) * Math.min(1, dt * 5);
      const k = h.pressWeight * (reduceMotion() ? 1 : 0.85 + 0.15 * Math.sin(time * 1.7 + h.seed * 23)), left = h.seed > 0.5;
      if (k > 0.01) {
        // 腰を支える脚と胸の向きを人ごとに変え、同じ人形を並べた列にしない。
        const weight = k * (0.8 + h.seed * 0.4), side = left ? 1 : -1;
        cb2(8);
        rotWorld(left ? B.LeftUpLeg : B.RightUpLeg, _right, -0.2 * weight);
        rotWorld(left ? B.LeftLeg : B.RightLeg, _right, 0.24 * weight);
        rotWorld(left ? B.RightLeg : B.LeftLeg, _right, 0.07 * weight);
        rotWorld(B.Hips, _fwd, side * 0.035 * weight);
        rotWorld(B.Spine, _right, 0.16 * weight); rotWorld(B.Spine1, _up, (h.seed - 0.5) * 0.32 * k);
        // 支える脚の側へ肩も沈める。左右同じ胸と肩の反復を既存の骨だけで崩す。
        rotWorld(B.Spine2, _fwd, -side * 0.065 * weight);
        // 槍の届く間合いでも、相手の突きに合わせて胸と膝を引き、重みを後ろ足へ渡す。
        const receive = reduceMotion() ? 0 : (u.contactLoad || 0) * k;
        rotWorld(B.Spine1, _right, -0.28 * receive);
        rotWorld(left ? B.RightLeg : B.LeftLeg, _right, 0.15 * receive);
        rotWorld(B.Hips, _right, -0.08 * receive);
        ce2();
        h.model.position.y -= 0.02 * weight;
      }
    }
    if (HUM.fx && !h.far && !engaged && wIdle > 0.2 && !u.isPlayer && !(u.idl && (u.idl.a || u.idl.sit > 0.3))) idleLife(h, B, dt, wIdle, st);
    // 向きを変える時は、体が一瞬では回らない：顔と胸が先に向き、腰と脚は遅れて付いて行く（兵の向きは units.js が一度に変える）
    h.turnLag = Math.max(-1.2, Math.min(1.2, ((h.turnLag || 0) - dh) * Math.exp(-dt * (5 + sp))));
    if (HUM.fx && Math.abs(h.turnLag) > 0.01) { cb2(9); rotWorld(B.Hips, _up, h.turnLag); rotWorld(B.Spine1, _up, -h.turnLag * 0.35); rotWorld(B.Neck, _up, -h.turnLag * 0.4); ce2(); }
    // 逃げる兵の振り返り（12/11 JPjoy・人の動き）：本物の敗走は数秒ごとに肩越しに追っ手を見る。胸を少し・首を大きく後ろへ捻る。?mlook=0 で前
    if (MLOOK && HUM.fx && u.fleeing && !h.far && sp > 1.5 && B.Neck) {
      const ph = ((performance.now() * 0.001 + (h.seed || 0) * 9) % 3.4) / 3.4, k = ph < 0.22 ? Math.sin(ph / 0.22 * Math.PI) : 0;
      if (k > 0.01) { const sd = (h.seed || 0) < 0.5 ? 1 : -1; rotWorld(B.Spine2, _up, sd * 0.35 * k); rotWorld(B.Neck, _up, sd * 0.75 * k); rotWorld(B.Spine2, _right, -0.12 * k); }
      // つまずき：敗走の兵は凸凹で時々足を取られ、上体が前へ泳いで腕を張り、すぐ立て直す（7.3秒に一度・0.45秒）
      const pt = ((performance.now() * 0.001 + (h.seed || 0) * 23) % 7.3) / 7.3, kt = pt < 0.062 ? Math.sin(pt / 0.062 * Math.PI) : 0;
      if (kt > 0.01) { rotWorld(B.Spine1, _right, 0.32 * kt); rotWorld(B.Neck, _right, -0.22 * kt); if (B.LeftArm) rotWorld(B.LeftArm, _fwd, 0.5 * kt); if (B.RightArm) rotWorld(B.RightArm, _fwd, -0.5 * kt); }
    }
    // 坂や凸凹の地面：足の裏を、その足の下の地面に合わせる（低い方の足に合わせて腰を落とし、高い方の足は膝を曲げる）
    // 足の補正は構え・被弾・踏み込みを重ねた後に一度だけ行う。
  }
  // 乱戦の横詰め：前進用の歩みを実際の移動方向へ向け、胸と得物は敵へ残す。
  // 後ずさりは上で逆再生しているので、脚の向きもその逆へ合わせる。
  // 既に測った移動量だけを使い、敵の探索・兵の位置・攻撃の間合いは変えない。
  dm('b.lower');
  const sideStep = HUM.fx && !h.far && combatGait > 0.01 && !u.hit && !u.downed
    && !u.dodging && !u.climb && !u.perch && !u.naka && !u.dragging && !u.tech
    && !(u.stagger > 0) && !(u.slipT > 0) && !(u.woundRest > 0.01);
  let stepYaw = 0;
  if (sideStep && sp > 0.25 && dt > 0 && dx * dx + dz * dz > 1e-8) {
    const sn = Math.sin(u.heading), cs = Math.cos(u.heading);
    const forward = dx * sn + dz * cs, side = dx * cs - dz * sn;
    const playback = h.backK < 0 ? -1 : 1;
    stepYaw = Math.max(-1.1, Math.min(1.1, Math.atan2(side * playback, Math.abs(forward))))
      * combatGait * clamp01((sp - 0.25) / 0.65);
  }
  h.meleeStepYaw = (h.meleeStepYaw || 0) + (stepYaw - (h.meleeStepYaw || 0)) * Math.min(1, dt * 9);
  if (sideStep && Math.abs(h.meleeStepYaw) > 0.005) {
    // 腰から両脚を同じ方向へ送り、胸で逆に戻す。足裏は後段の共通の接地補正へ渡す。
    rotWorld(B.Hips, _up, h.meleeStepYaw);
    rotWorld(B.Spine, _up, -h.meleeStepYaw * 0.6);
    rotWorld(B.Spine1, _up, -h.meleeStepYaw * 0.4);
  }
  // かわし：身をかがめ、跳ぶ向きへ体を倒す（位置が滑るだけに見せない）
  h.dodgeK = (h.dodgeK || 0) + ((u.dodging && !fallen && !u.mounted ? 1 : 0) - (h.dodgeK || 0)) * Math.min(1, dt * 14);
  if (h.dodgeK > 0.02) {
    const dk = h.dodgeK, lat = dt > 0 ? (dx * _right.x + dz * _right.z) / dt : 0, lean = Math.max(-1, Math.min(1, lat / 4));
    rotWorld(B.LeftUpLeg, _right, -0.55 * dk); rotWorld(B.RightUpLeg, _right, -0.4 * dk);
    rotWorld(B.LeftLeg, _right, 0.9 * dk); rotWorld(B.RightLeg, _right, 0.75 * dk);
    rotWorld(B.Spine, _right, 0.25 * dk); rotWorld(B.Spine1, _fwd, -0.3 * lean * dk);
  }
  // 崩れて膝をつく
  // 膝をつく・立ち上がるは、一コマで形を切り替えずに滑らかに（崩れる時は速く、起き上がる時は手をつくように遅れて）
  // 舟・台の上に屈む兵（長島の門徒の舟など。u._crouch かつ u.perch）も膝をつく（VAT の kneel と同じ形）
  const perchCrouch = u._crouch && u.perch && u.alive && !u.atk && !u.swing && !u.hit;
  const kwant = ((u.stagger > 0.7 && u.hit?.kind !== 'kneel' && u.hit?.res !== 'block') || perchCrouch) && !u.mounted && !u.isPlayer && !fallen ? 1 : 0;
  h.kneelK = (h.kneelK || 0) + (kwant - (h.kneelK || 0)) * Math.min(1, dt * (kwant ? 9 : 3.2));
  if (h.kneelK > 0.01 && !u.mounted && !u.isPlayer && !fallen) {
    // 人ごとに、つく膝の左右と深さを変える（皆が同じ形で膝をつかない）
    const L_ = h.seed > 0.5, dp = (0.8 + ((h.seed * 23.7) % 1) * 0.35) * (h.kneelK * h.kneelK * (3 - 2 * h.kneelK));
    // 起き上がる途中：上体を前へ倒して重心を膝の上へ運ぶ
    if (!kwant) rotWorld(B.Spine, _right, 0.35 * Math.sin(h.kneelK * Math.PI));
    const fU = L_ ? B.LeftUpLeg : B.RightUpLeg, fL = L_ ? B.LeftLeg : B.RightLeg;
    const bU = L_ ? B.RightUpLeg : B.LeftUpLeg, bL = L_ ? B.RightLeg : B.LeftLeg;
    rotWorld(fU, _right, -1.0 * dp); rotWorld(fL, _right, 1.6 * dp);
    rotWorld(bU, _right, 0.15 * dp); rotWorld(bL, _right, 1.4 * dp);
    h.model.position.y = Math.min(h.model.position.y, -0.3 * dp);
  }
  // 槍を受ける足は人ごとに前後を替え、同じ姿勢の列にしない。
  if (!fallen && !u.mounted && !u.isPlayer && u.contactBrace > 0.01 && h.kneelK < 0.01 && !u.hit && !u.downed) {
    const k = u.contactBrace * (0.75 + ((u.id * 0.618) % 1) * 0.5), left = u.id % 2;
    // 具足が同じでも、腰の据え方と肩の開きで一人ずつ違う輪郭を残す。
    // 見た目の骨だけを動かし、兵の体格・当たりの半径は変えない。
    const set = (0.8 + h.seed * 0.4) * k;
    const spread = (0.035 + h.seed * 0.04) * k;
    rotWorld(B.LeftUpLeg, _fwd, -spread);
    rotWorld(B.RightUpLeg, _fwd, spread);
    rotWorld(B.Spine1, _up, (h.seed - 0.5) * 0.16 * k);

    const load = !u.atk && !u.swing && !reduceMotion() ? (u.contactLoad || 0) * k : 0;
    // 押し合う後列は腰を前へ、受ける前列は後ろ足へ。既存の圧力で姿勢だけを分ける。
    const rear = !!(u.spearRear || u._contactFront?.alive && u._contactFront.team === u.team);
    const weightShift = reduceMotion() ? 0 : Math.sin(time * (1.25 + h.seed * 0.6) + h.seed * 13) * 0.018 * k;
    rotWorld(B.Hips, _right, (rear ? 0.055 : -0.025) * k);
    rotWorld(B.Spine1, _right, (rear ? 0.065 : 0.025) * k + weightShift);
    h.model.position.y -= (0.012 + h.seed * 0.012) * set;

    // 胸と腰も相手へ向け、槍を待つ前列と後ろから支える兵の重さを出す。
    rotWorld(B.Spine, _right, 0.12 * k - 0.16 * load);
    rotWorld(B.Spine2, _fwd, (left ? 1 : -1) * (0.04 * k + 0.05 * load));
    rotWorld(left ? B.LeftUpLeg : B.RightUpLeg, _right, -0.16 * k);
    rotWorld(left ? B.LeftLeg : B.RightLeg, _right, 0.2 * k);
    rotWorld(left ? B.RightUpLeg : B.LeftUpLeg, _right, 0.1 * k);
    rotWorld(left ? B.RightLeg : B.LeftLeg, _right, 0.08 * k);
    // 相手の振りに合わせ、前膝を戻し、後ろ膝で腰を支える。足の接地は後段の共通処理へ。
    if (!h.far && load > 0.001) {
      // 受ける肩を引き、腰は支える脚へ残す。胴・腰が一枚の板のように動くのを防ぐ。
      const side = left ? 1 : -1;
      rotWorld(B.Hips, _up, -side * 0.045 * load);
      rotWorld(B.Spine1, _up, side * 0.12 * load);
      rotWorld(B.Spine2, _right, -0.065 * load);
      rotWorld(left ? B.LeftUpLeg : B.RightUpLeg, _right, 0.16 * load);
      rotWorld(left ? B.RightUpLeg : B.LeftUpLeg, _right, -0.18 * load);
      rotWorld(left ? B.RightLeg : B.LeftLeg, _right, 0.12 * load);
      h.model.position.z -= 0.075 * load;
      h.model.position.y -= 0.01 * load;
      // 柄を寄せる腕だけでなく胸も打ち筋から外し、後ろ膝へ重さを逃がす。
      // 手は後段で同じ武器の握りへ合わせるので、両手と柄が離れない。
      const parry = !reduceMotion() ? (u.contactParry || 0) : 0;
      rotWorld(B.Spine1, _up, (u.contactParrySide || 0) * 0.2 * parry);
      rotWorld(B.Spine, _right, -0.12 * parry);
      rotWorld(B.Neck, _right, 0.08 * parry);
    }
    // 受け止められた突きの反動。相手の受けと同じ衝突時刻で、後ろ脚へ踏み直す。
    const stop = !h.far && !reduceMotion() && !u.dodging ? (u.contactStop || 0) : 0;
    if (stop > 0.001) {
      rotWorld(B.Spine, _right, -0.16 * stop);
      rotWorld(B.Spine1, _up, (left ? 1 : -1) * 0.10 * stop);
      rotWorld(left ? B.RightUpLeg : B.LeftUpLeg, _right, -0.18 * stop);
      rotWorld(left ? B.RightLeg : B.LeftLeg, _right, 0.14 * stop);
      h.model.position.z -= 0.07 * stop;
      h.model.position.y -= 0.015 * stop;
    }
    // 前列と後列で共用する踏み込み。近い骨のある人にも同じ腰・膝の重さを渡す。
    const push = !u.dodging && !reduceMotion() ? (u.contactPush || 0) * u.contactBrace : 0;
    if (!h.far && push > 0.001) {
      rotWorld(left ? B.LeftUpLeg : B.RightUpLeg, _right, -0.16 * push);
      rotWorld(left ? B.LeftLeg : B.RightLeg, _right, 0.1 * push);
      rotWorld(left ? B.RightUpLeg : B.LeftUpLeg, _right, 0.12 * push);
    }
    // 槍を出す拍子に前膝へ重さを移す。骨の接地補正へ渡し、兵の当たりは動かさない。
    const drive = !h.far && !reduceMotion() ? (u.contactDrive || 0) * k : 0;
    if (drive > 0.001) {
      rotWorld(left ? B.LeftUpLeg : B.RightUpLeg, _right, -0.18 * drive);
      rotWorld(left ? B.LeftLeg : B.RightLeg, _right, 0.12 * drive);
      rotWorld(left ? B.RightUpLeg : B.LeftUpLeg, _right, 0.12 * drive);
      h.model.position.y -= 0.015 * drive;
    }
  }
  // 手取川の後列は、腰だけでなく踏み直す側の膝で押す重さを受ける。
  if (!fallen && !u.mounted && !u.isPlayer && u.tedoPushWeight > 0.001 &&
      h.kneelK < 0.01 && !u.hit && !u.downed) {
    const k = u.tedoPushWeight, left = u.id % 2;
    rotWorld(left ? B.LeftUpLeg : B.RightUpLeg, _right, -0.08 * k);
    rotWorld(left ? B.LeftLeg : B.RightLeg, _right, 0.15 * k);
  }
  if (!fallen && !u.mounted && !u.isPlayer && u.woundRest > 0.01 && h.kneelK < 0.01 && !u.hit) {
    const k = u.woundRest;
    rotWorld(B.LeftUpLeg, _right, -0.85 * k); rotWorld(B.LeftLeg, _right, 1.35 * k);
    rotWorld(B.RightUpLeg, _right, 0.12 * k); rotWorld(B.RightLeg, _right, 1.45 * k);
    h.model.position.y = Math.min(h.model.position.y, -0.3 * k);
  }
  // 倒れる途中の膝の折れ（units.js の animDeath が u.deathKneel に 0〜1 で出す）。途中で跳ばないよう、量のまま折る
  dm('b.kneel');
  if (fallen && u.death && !u.mounted && !mcDie) {
    const kn = u.deathKneel || 0;
    if (kn > 0.001) {
      const right = (u.death.side || (h.seed > 0.5 ? 1 : -1)) > 0;
      rotWorld(right ? B.RightUpLeg : B.LeftUpLeg, _right, -1.0 * kn);
      rotWorld(right ? B.RightLeg : B.LeftLeg, _right, 1.6 * kn);
      rotWorld(right ? B.LeftUpLeg : B.RightUpLeg, _right, 0.15 * kn);
      rotWorld(right ? B.LeftLeg : B.RightLeg, _right, 1.4 * kn);
      h.model.position.y = Math.min(h.model.position.y, -0.3 * kn);
    }
  }
  // 討たれて倒れる：膝から崩れ、背を丸め、腕が落ちる（倒れる向きは units.js が根元を回す）
  // （units.js が倒れ方 u.death を動かす時は、膝は上の deathKneel で折り、ここでは力の抜けた腕と首だけ）
  if (fallen && !u.mounted && !mcDie) {
    const dT = u.death ? u.death.t : u.deadT || 0;
    const k = u.death ? 0 : ease(0, 0.5, dT), k2 = ease(0.15, 0.9, dT);
    cb2(10);
    // 倒れ切った後も、脚はまっすぐにせず少し曲げたまま（棒のように寝ない）
    if (u.death && u.death.kind !== 'unhorse' && dT > 0.5) {
      const r = ease(0.5, 1.1, dT) * (0.6 + h.seed * 0.5);
      rotWorld(B.LeftUpLeg, _right, -0.5 * r); rotWorld(B.LeftLeg, _right, 0.9 * r);
      rotWorld(B.RightUpLeg, _right, -0.15 * r * h.seed); rotWorld(B.RightLeg, _right, 0.5 * r);
    }
    const f = u.fall || 1;
    rotWorld(B.LeftUpLeg, _right, -0.75 * k); rotWorld(B.LeftLeg, _right, 1.25 * k);
    rotWorld(B.RightUpLeg, _right, -0.35 * k); rotWorld(B.RightLeg, _right, 0.9 * k);
    rotWorld(B.Spine1, _right, 0.35 * k * f); rotWorld(B.Spine2, _fwd, (h.seed - 0.5) * 0.6 * k);
    // 腕：仰向け・うつ伏せは脇へ投げ出す。横向きに寝る時は、上の腕が宙に立たないよう体の前へ落とす（units.js の軽い形と同じ形に）
    const sideLie = u.death && (u.death.kind === 'side' || u.death.kind === 'unhorse' || (u.death.kind === 'crumple' && !u.death.fwd));
    if (sideLie) { rotWorld(B.LeftArm, _right, -0.8 * k2); rotWorld(B.RightArm, _right, -0.6 * k2); }
    else { rotWorld(B.LeftArm, _fwd, -(u.iwaGrounded || u.tennojiGrounded ? 0.3 : 0.9) * k2); rotWorld(B.RightArm, _fwd, (u.iwaGrounded || u.tennojiGrounded ? 0.25 : 0.7) * k2); }
    rotWorld(B.LeftForeArm, _right, -0.6 * k2); rotWorld(B.RightForeArm, _right, -0.4 * k2);
    rotWorld(B.Neck, _right, 0.4 * k2 * f);
    ce2();
    if (!u.death) h.model.position.y = -0.22 * k;
  }
  // 倒れる途中の体（units.js の u.death.kind。根元の倒れは units.js が回す。ここは骨の形）
  if (fallen && u.death && !u.mounted && HUM.fx && !h.far && !mcDie) deathBody(h, B, u.death);
  // 12/11 人の動き（倒れのばね・部分のラグドールの代わり）：地に着いた瞬間、力の抜けた腕・首・脚が一度跳ねて落ち着く。
  //   腰の高さの落ちる速さが急に止まった時を「着いた」とし、減っていく揺れを骨へ足す（新しい骨・材質は作らない・近い兵だけ）。?mthud=0 で前
  if (MTHUD && fallen && !u.mounted && !h.far && B.Hips) {
    const y = B.Hips.getWorldPosition(_thP).y, vy = dt > 0 && h.thY !== undefined ? (y - h.thY) / dt : 0;
    h.thY = y;
    if (h.thT === undefined && (h.thV || 0) < -1.1 && vy > -0.3) { h.thT = 0; h.thA = Math.min(1, -h.thV / 3); globalThis.__thudN = (globalThis.__thudN || 0) + 1; }
    h.thV = vy;
    if (h.thT !== undefined && h.thT < 1.2) {
      h.thT += dt;
      const t = h.thT, a = h.thA * Math.exp(-t * 5.5) * Math.sin(t * 19), s = h.seed - 0.5;
      cb2(11);
      rotWorld(B.LeftArm, _fwd, -0.35 * a); rotWorld(B.RightArm, _fwd, 0.3 * a);
      rotWorld(B.LeftForeArm, _right, -0.4 * a); rotWorld(B.RightForeArm, _right, -0.3 * a);
      rotWorld(B.Neck, _right, 0.3 * a); rotWorld(B.Head, _fwd, s * 0.4 * a);
      rotWorld(B.LeftLeg, _right, 0.25 * a); rotWorld(B.RightLeg, _right, 0.2 * a * (0.5 + h.seed));
      ce2();
    }
  } else if (!fallen && h.thT !== undefined) { h.thT = undefined; h.thY = undefined; h.thV = 0; }
  // 這う兵と、傷ついた仲間を担いで退く者。新しい骨や材質は作らず、今の骨を動かす。
  if (fallen && u.death?.crawl > 0) {
    const D = u.death, c = D.crawl, a = Math.sin(D.aidT * 4.8 + u.id);
    cb2(12);
    rotWorld(B.LeftArm, _right, -0.55 * c); rotWorld(B.RightArm, _right, -0.55 * c);
    rotWorld(B.LeftForeArm, _right, -(0.55 + 0.2 * a) * c);
    rotWorld(B.RightForeArm, _right, -(0.55 - 0.2 * a) * c);
    rotWorld(B.RightUpLeg, _right, -0.25 * (1 - a) * c); rotWorld(B.RightLeg, _right, 0.45 * (1 - a) * c);
    rotWorld(B.Neck, _right, -0.25 * c);
    ce2();
  }
  // 倒れ切った後の小さな動き（army_anim の animDeath が u.death.thK に 0〜1 で出す）：片腕が地を探り、片脚を引き寄せる
  if (fallen && u.death?.thK > 0.001) {
    const c = u.death.thK, r = h.seed > 0.5;
    cb2(13);
    rotWorld(r ? B.RightArm : B.LeftArm, _right, -0.55 * c); rotWorld(r ? B.RightForeArm : B.LeftForeArm, _right, -0.5 * c);
    rotWorld(r ? B.LeftUpLeg : B.RightUpLeg, _right, -0.45 * c); rotWorld(r ? B.LeftLeg : B.RightLeg, _right, 0.75 * c);
    rotWorld(B.Neck, _right, -0.22 * c);
    ce2();
  }
  if (fallen && u.death?.carry > 0) {
    const c = u.death.carry;
    cb2(14);
    rotWorld(B.Spine1, _right, 0.3 * c);
    rotWorld(B.LeftUpLeg, _right, -0.4 * c); rotWorld(B.RightUpLeg, _right, -0.55 * c);
    rotWorld(B.LeftLeg, _right, 0.7 * c); rotWorld(B.RightLeg, _right, 0.9 * c);
    rotWorld(B.LeftArm, _right, -0.4 * c); rotWorld(B.RightArm, _right, -0.5 * c);
    ce2();
  }
  if (!fallen && u.dragging && u.dragging.death?.mercyT == null) {
    const c = u.dragging.death?.carry || 0;
    rotWorld(B.Spine, _right, 0.4 - 0.2 * c); rotWorld(B.LeftArm, _right, -0.65 - 0.6 * c); rotWorld(B.RightArm, _right, -0.65 - 0.6 * c);
    rotWorld(B.LeftForeArm, _right, -0.4); rotWorld(B.RightForeArm, _right, -0.4);
    h.model.position.y -= 0.14;
  }
  // 当たった時の体の反応（units.js の u.hit）：のけぞる・首が跳ねる・横へ折れる・よろめく
  dm('b.death');
  if (u.hit && !fallen) hitReact(h, B, u.hit);
  // 押し負けた足は踏ん張ったまま滑り、腰を低くして踏み直す。
  if (!fallen && !u.mounted && !u.isPlayer && u.slipT > 0 && HUM.fx && !h.far) {
    const slip = Math.min(1, u.slipT / 0.12);
    rotWorld(B.LeftLeg, _right, 0.22 * slip); rotWorld(B.RightLeg, _right, 0.18 * slip);
    rotWorld(B.Spine, _right, 0.08 * slip); h.model.position.y -= 0.035 * slip;
  }
  // 振りの体の入り（u.swing）：振りかぶりで胸をひねり、振り抜きで戻す
  if (u.swing && !fallen && !u.mounted && w !== 'spear') {
    const q = clamp01(u.swing.t / Math.max(0.05, u.swing.dur));
    const tw = t3Side(u, u.swing.kind) ? 0 : (u.swing.side || 1) * (q < 0.35 ? q / 0.35 : 1 - (q - 0.35) / 0.65) * 0.3;   // 1/02 T3：刀の兵の回しは attackBody の一か所だけ（ここは逆へ回して打ち消していた）
    rotWorld(B.Spine1, _up, -tw); rotWorld(B.Spine, _right, 0.06 * Math.sin(q * Math.PI));
  }
  // 馬上：鞍にまたがる。腰は馬の背の弾みを受け、上体は駆ける波に合わせて揺れる
  if (u.mounted) rideHuman(h, dt);
  // 槍の突き・刀の振りに体を入れる（腰を落とし、後ろ足で押して踏み込む。馬上は鐙に立つ）
  if (!fallen && (w === 'spear' || w === 'sword')) {
    attackBody(h, B, u, w, dt);
    if (!u.mounted && !h.far) guardBody(h, B, u, dt);
  }
  // 技：時を進め、体（胸のひねり・反り・腰の沈み・足の開き）を型に合わせる。技を出すのは武将だけ（足軽・侍は出さない。軽く）
  if (!fallen && !u.mounted && (w === 'spear' || w === 'sword') && !(w === 'spear' && u.look?.spearThrust)) {
    // 豪傑（named_gear.js の gouketsu）：ほぼ毎振り技を出し、槍は頭上で大きく振り回す型を多く
    const gou = u.look?.style === 'gouketsu';
    // 突きの豪傑は頭上回しへ移らず、通常の攻撃に腰と踏み込みを入れる。
    if (!u.isPlayer && u.look?.style !== 'gouketsu_thrust' && u.swing && u.swing !== h.lastSwing && !u.tech && HUM.fx && !h.far && (u.type === 'busho' || (u.look && isNamed(u.look))) && Math.random() < (gou ? 0.85 : 0.35)) {
      startTech(u, pickTech(u, w, gou));
    }
    h.lastSwing = u.swing;
    if (u.tech) { u.tech.t += dt; if (u.tech.t >= TECH[u.tech.k].dur) u.tech = null; else techBody(h, B, u); }
  } else if (u.tech) u.tech = null;
  // 横へ詰める兵も前歩きの脚で滑らせず、運ぶ方向へ腰と草鞋を向ける。
  // 胸は逆に戻して相手と得物へ残す。既存の移動量だけを使い、位置・当たりは変えない。
  dm('b.hit');
  let gaitYaw = 0;
  if (HUM.fx && combatGait > 0.05 && u.camD < 36 && sp > 0.25 && !reduceMotion()
    && !u.atk && !u.swing && !u.tech && !u.hit && !u.dodging && !u.downed && !u.climb
    && !u.perch && !u.naka && !(u.slipT > 0) && !(u.stagger > 0) && !(u.woundRest > 0.01)) {
    const along = dx * _fwd.x + dz * _fwd.z, across = dx * _right.x + dz * _right.z;
    const reverse = h.backK < 0 ? -1 : 1;
    if (Math.hypot(dx, dz) > 0.0001) {
      gaitYaw = Math.max(-1.05, Math.min(1.05, Math.atan2(across * reverse, along * reverse)))
        * combatGait * ease(0.25, 0.7, sp);
    }
  }
  h.gaitYaw = (h.gaitYaw || 0) + (gaitYaw - (h.gaitYaw || 0)) * Math.min(1, dt * 9);
  if (!fallen && !u.mounted && !u.isPlayer && !h.far && HUM.fx && !reduceMotion() && Math.abs(h.gaitYaw) > 0.005) {
    rotWorld(B.Hips, _up, h.gaitYaw);
    rotWorld(B.Spine, _up, -h.gaitYaw);
  } else h.gaitYaw = 0;
  // 立って動く者の腰の落ちは浅く保つ（構え・受け・踏み込みを重ねても蟹のように沈まない）。膝つき・座り・手負いの休み・技は除く
  if (!fallen && !u.mounted && !u.climb && !u.perch && !u.naka && !u.downed && !u.dragging && !u.tech && !u.dodging
    && !(h.kneelK > 0.01) && !(u.woundRest > 0.01) && !(u.idl?.sit > 0.01)) {
    // 足を合わせる近景だけ、実際の圧力と踏み込みを膝へ残す。一律の制限で消さない。
    const support = h.groundFeet && WORLD?.def.infantryWeight && !u.isPlayer
      ? clamp01(Math.max(u.contactLoad || 0, u.contactDrive || 0, h.atkB?.L || 0)) : 0;
    h.model.position.y = Math.max(h.model.position.y, -0.06 - support * 0.03);
    const kneeLimit = 0.5 + support * 0.16;
    // 膝の重ね曲げを制限し、支える力のある時だけ少し深く受ける。駆ける脚は録った動きのまま。
    if (SRC.restQ && wRun < 0.5 && (st > 0.15 || wIdle > 0.5 || combatGait > 0.05)) for (let ki = 0, it = F63GC ? null : KNEES[Symbol.iterator](), nx, nm; F63GC ? ki < KNEES.length && ((nm = KNEES[ki++]), true) : !(nx = it.next()).done && ((nm = nx.value), true);) {
      const b = B[nm], r = SRC.restQ[nm]; if (!b || !r) continue;
      const a = r.angleTo(b.quaternion);
      if (a > kneeLimit) { _fq.copy(r).slerp(b.quaternion, kneeLimit / a); b.quaternion.copy(_fq); b.updateMatrix(); }
    }
  }
  // 構え・突き・斬りの足は地を踏む：止まって戦う者の、浮いた足を地面へ下ろす（前の足を上げたまま宙に浮いて見えないよう）
  dm('b.gait');
  const plantCombat = !fallen && !u.mounted && !(u.woundRest > 0.01) && !(u.slipT > 0) && (w === 'spear' || w === 'sword') && HUM.fx && !h.far && WORLD && (h.spd || 0) < 0.8 && (st > 0.2 || (h.atkB && h.atkB.W + h.atkB.L > 0.02)) && !(u.isPlayer && (u.fpk || 0) > 0.5) && !u.dodging && !(u.hit && u.hit.kind === 'kneel') && !u.climb && !u.downed && !u.perch && !u.naka
    // 11/20 K393：膝をついた者（u.idl.sit）は立った時に覚えた足の場所へ足を引き戻さない（立てた膝が浮き、着いた膝が地から離れていた）
    && !(u.idl?.sit > 0.3);
  // 共通の戦場指定も、近い十八人の足合わせの枠内で働かせる。
  const plantBattle = !(u.idl?.sit > 0.3) && (u.tennojiGrounded || WORLD?.def.meleeGroundedFeet && (u.isPlayer || h.groundFeet)) && HUM.fx && !fallen && !u.mounted && !u.climb && !u.downed && !u.perch && !u.dodging && !u.naka && WORLD && !h.far && (u.atk || u.swing || engaged) && (w === 'spear' || w === 'sword');
  // 被弾の接地も既存の近景の人数枠を使う。交戦相手を失った直後も足で受ける。
  const plantHit = u.hit && u.hit.kind !== 'kneel' && !fallen && !u.isPlayer && !u.mounted
    && !u.climb && !u.downed && !u.perch && !u.dodging && !u.naka && WORLD && HUM.fx && !h.far && h.groundFeet;
  // 駆け寄る間は歩行の支持脚を使う。両足を固定して腰だけ進ませない。
  // 12/4 youken A7・motion_aaa 22 クラウドす：狙う・放つ鉄砲足軽も足を地に留める（反動で体が揺れても足が滑らない）。近い十八人の足合わせの枠の中だけ
  const plantGun = GUN22 && w === 'gun' && (u.gunPh === 'aim' || u.gunPh === 'kiri' || u.gunPh === 'fire') && h.groundFeet && !u.isPlayer && !fallen && !u.mounted && HUM.fx && !h.far && WORLD
    && (h.spd || 0) < 0.3 && !u.climb && !u.downed && !u.perch && !u.dodging && !u.naka && !(u.idl?.sit > 0.3) && !(u.slipT > 0);
  // 12/04 クラウドさ（kaito 写真 zombie_toku・ashi_umaru「近づかないとゾンビの兵」「足が地に埋まる」）：中景の束（crowd_vat.js）の動きを焼く作り物の人（u.bakeRig）は
  //   戦場の原点（0,0,0）に立つが、地面の合わせ（plantFeet・footPlant・noSink）が原点の坂の地面の高さ（三方ヶ原で約9m・傾き）に合わせて腰を最大25cm落とし・骨盤を傾け、
  //   その形が全員の焼いた動きに入って、中景の兵が全員地面に約30cm沈んだ（膝から下が埋まる）。焼く時は地面の合わせをしない（平らな床の上の形）。?bakegnd=1 で前
  const bakeGnd = !(u.bakeRig && !BAKE_GND);
  if (bakeGnd && ((plantCombat && (u.isPlayer || h.groundFeet)) || (plantBattle && (h.spd || 0) < 0.8) || plantHit || plantGun)) plantFeet(h, B, dt);
  else {
    h.combatFeetReady = false;
    // 本人（9/29 の動き：look.hero9）は歩く・走る足を地面へ引き寄せない（録った歩きのまま滑らかに）
    // motion_aaa 41：足合わせの枠へ入る・出る兵は、合わせの重み（gfW）を0.4秒ほどで上げ下げする（入った瞬間に足と腰が跳ねない）
    h.gfW = AAA41 ? (h.gfW || 0) + ((h.groundFeet ? 1 : 0) - (h.gfW || 0)) * Math.min(1, dt * 6) : (h.groundFeet ? 1 : 0);
    if ((h.groundFeet || h.gfW > 0.02 || u.isPlayer && !u.look?.hero9) && HUM.fx && WORLD && !h.far && !fallen && !u.mounted && !u.climb && !u.downed &&
        !u.perch && !u.naka && !u.dodging && !(u.slipT > 0) && !(h.kneelK > 0.01)
        // K443：座った本人（正座・胡坐）は足を地面へ引き寄せない（座りの形は下の seatPose が床に置く。引き寄せると落とした腰の下で膝が後ろへ返った）
        && !(u.idl?.sit > 0.3) && bakeGnd) footPlant(h, B, dt);
  }
  // 足が土に沈まない（前のコマの足の高さで体を持ち上げる。本人・馬上・登り・櫓の上は除く）
  // 11/20 K443：座った人（正座・胡坐）は膝・脛・足の甲を床に置いて腰の高さを決める（noSink の持ち上げは使わない）
  dm('b.plant');
  if (!fallen && !u.mounted && !u.climb && !u.perch && sitLegs(h, B)) { /* 座った脚は sitLegs が床に置いた */ }
  else if (!fallen && !u.mounted && !u.climb && !u.perch && !u.isPlayer && !u.naka && !u.downed && bakeGnd && kneelLegs(h, B, wIdle)) { /* 12/28 F92 ?f92hiza=1：膝つきの脚は kneelLegs が地に置いた */ }
  // 12/05 クラウドす（kaito 12/04 ashi_umaru_mikatagahara「足が地面に埋まる」）：二十八mより先（h.far）は noSink を省いていたので、膝つき（u.idl.sit・槍衾）の腰を
  //   0.3m 落とした形のまま立てた膝の足が地より約二十cm下に沈み、脚を伸ばして腿まで埋まった姿に見えた（三方ヶ原 段① 28〜45m の膝つき 足 −0.18〜−0.21m）。
  //   膝つきの者だけは遠くでも足の沈みを持ち上げる（四つの骨の高さだけ・駆け回る兵には掛けない）。?k742far=0 で前
  else if (!fallen && !u.mounted && !u.isPlayer && (!h.far || K742FAR && u.idl?.sit > 0.3) && WORLD && !u.climb && !u.perch && !u.naka && !u.downed && bakeGnd) noSink(h, B, dt);
  else h.noSink = 0;
  // 12/28 motion1227 姿勢の関守（motion1227.js postureLimit）：体の直しが全部済んだ所で、立って戦う徒歩の兵の後ろ反りを表の数で止める。皆が通る一か所
  if (M1227BACK && h.k697 && !fallen && !h.far && !u.isPlayer && !u.mounted && !u.hit && !u.downed && !u.dodging && !u.climb && !u.dragging && lowPosture(h, u) < 0.3) postureLimit(h, B, u, _right, _fwd, rotWorld, v0, _tgt);
  // 頭：体が傾いても顔は前を見る（首で七割ほど戻す）
  if (B.HeadTop_End && !fallen) {
    B.Head.getWorldPosition(v0); B.HeadTop_End.getWorldPosition(_tgt);
    const up = _tgt2.copy(_tgt).sub(v0); const L = up.length(); up.multiplyScalar(1 / L);
    // 11/5 kaito BL4（AV3）：本人は横へ動くと頭だけ止まり、首が胴から離れて見えた。本人は首で二割だけ戻し、胴と一緒に傾ける。
    up.lerp(_up, u.isPlayer ? 0.2 : 0.7).normalize();
    aimBone(B.Head, _tgt, _pole.copy(v0).addScaledVector(up, L));
  }
  // 見回す：待つ間は時々よそを見、戦う時は敵へ目を向ける
  dm('b.head');
  if (!fallen && !h.far) lookAround(h, B, dt, engaged, wIdle);
  if (h.expr && !h.far) faceExpr(h, u, dt, engaged);
  dm('d.body');
  // 腕：武器の握りへ（本編の手の位置＝ u.hand）
  if (arms && u.hand && !fallen && u._gtLie && h.mc && h.mc.ka > 0.5) { /* 組討ちの後に伏せている間：腕は寝た姿のまま */ }
  else if (arms && u.hand && !fallen && u.wpn && u.wpn.parent && K789B && u.kumi789 && u.kumi789.gt && h.mc && h.mc.ka > 0.5 && mcHandCarry(h, B, u)) { /* ?mcgt=1 買った組討ち：腕は録りのまま・刀は握る手の骨に付いて行く（humans_gt.js） */ }
  else if (arms && u.hand && !fallen && (!u.dragging || u.dragging.death?.mercyT != null) && u.wpn && u.wpn.parent) { if (!cmdPose(h, B, dt, time, w, engaged)) armsPose(h, B, dt, time, w); if (K789B && u.kumi789) kumiHand(h, B, u); }
  else {
    if (h.cmdHid || h.saihai) cmdOff(h);
    // 12/04 F11（1.11「槍・刀が手から浮く」倒れ）：討たれて倒れ始めてから武器を落とすまでの間（army_anim の死に際 t<0.35）、武器は元の構えの所（u.hand）に残り、
    //   崩れる体の手から 0.3〜1.0m 離れて宙に立っていた。落とすまでは武器の束を握る手（弓は左手）の所へ付いて行かせる。落とした後・起き直った時は元へ戻す。?deathgrip=0 で前
    const hd = u.hand;
    // （握る手へ寄せるのは、物理の倒れ・地面への当て・手首の直しが済んだ関数の終わりで＝deathGrip）
    if (h.mtMat && hd) { hd.matrixAutoUpdate = true; h.mtMat = false; }   // 腕を合わせない間（倒れ・得物なし）は、馬上で下げた行列を本編の置き方へ戻す
    // 馬上で武器を持たない（納めた）：両手で手綱を持つ
    if (arms && u.mounted && !fallen) reinPose(h, B, u, u.isPlayer && SRC.fingers ? (u.fpk || 0) : 0, true);
  }
  dm('a.arms');
  // 11/20 K443：座った人は手を腿（胡坐は膝）の上に置く（腕の握りの後に上書き）
  if (h.k697z && !fallen) zaPose(h, B);   // K697 手順5：座る人の胴と首（腕を膝へ置く前に）
  if (!fallen && !u.mounted) sitHands(h, B);
  // K697 手順5：座る人（小袖・袴の K697）の扇（正座は膝の前の畳へ・胡坐と床几は右手に）
  if (h.k697z) zaFan(h, B, dt);
  // 手首のねじれを前腕へ半分分ける（柄を握る手を返すと、手首の皮が飴の包み紙のように細くねじれて帯に見えるので）
  if (!h.far && h.body && h.body.visible !== false) { spreadTwist(B, 'Left'); spreadTwist(B, 'Right'); }
  // 指：武器を持つ手は柄を握り、空いた手は力を抜いて軽く曲げる（開いた人形の手にしない）
  // K1289・K1305：少し離れた人（h.far）も、握りの形が変わった時だけ一度曲げる（指は骨の戻しから外したので曲げたまま残る・毎コマは曲げない）
  const fgFar = K1305G && h.far && SRC.fingers && HUM.fx;
  if (HUM.fx && (!h.far || fgFar) && SRC.fingers) {
    const has = !!(u.wpn && u.wpn.parent && u.wpn.visible !== false) && w && (w !== 'none' || u.look?.standard);
    const alive = !fallen;
    const shouldered = !u.mounted && !(u.isPlayer && (u.fpk || 0) > 0.5) && (w === 'spear' ? (h.upK || 0) > 0.5 : w === 'gun' && u.hand && u.hand.rotation.x < -0.4 && !u.lh);
    // 一人称の本人は柄・手綱を強く握り込む（指先が柄・拳に沈む。緩い鉤の手に見せない）
    const tight = u.isPlayer && (u.fpk || 0) > 0.5 ? 1 : 0;
    // 受けと突きの拍子だけ柄を握り込み、戻す時は指の力をゆるめる。
    const gripLoad = alive && has && !shouldered && !reduceMotion() && (w === 'spear' || w === 'sword')
      ? Math.min(1, Math.max(u.contactLoad || 0, u.contactDrive || 0)) * 0.07 : 0;
    const gR = !alive ? 0.25 : h.saihai && h.saihai.visible ? 1 : has ? (w === 'bow' ? 0.6 : 1 + 0.1 * tight + gripLoad) : u.mounted && alive ? 1.2 : 0.52;
    const spearRun = w === 'spear' && (h.spd || 0) > 2.6;
    const gL = !alive ? 0.2 : u.look?.standard ? 0.2 : u.mounted ? 1.2 + 0.1 * tight : has && (!shouldered || spearRun || (h.ylK || 0) > 0.5) ? 1 + (w === 'bow' ? 0 : 0.1 * tight + gripLoad) : 0.52;   // RS0102-08：止まって立て槍の柄へ添えた左手（h.ylK・humans_arms.js）も握る
    // 毎コマ握り直す：上の録画の戻し（h.pose → 骨）が指の骨も開いた形へ戻すので、変わった時だけ曲げると指が開いたままになる。
    //   槍・刀・鉄砲の柄を握った拳、空いた手の軽い曲げを、戻しの後に毎コマかける（近い人だけ。骨と値は使い回し）
    if (fgFar) { const key = Math.round(gR * 10) * 100 + Math.round(gL * 10); if (h._fgKey !== key) { h._fgKey = key; h.gR = gR; h.gL = gL; curlFingers(h, 'Right', gR); curlFingers(h, 'Left', gL); } }
    else {
    h._fgKey = undefined;
    h.gR = h.gR === undefined ? gR : h.gR + (gR - h.gR) * Math.min(1, dt * 10); curlFingers(h, 'Right', h.gR);
    h.gL = h.gL === undefined ? gL : h.gL + (gL - h.gL) * Math.min(1, dt * 10); curlFingers(h, 'Left', h.gL);
    }
  }
  // 甲冑の遅れた揺れ（草摺・袖）：体の上下と前後の速さの変わりから、ばねで
  // 倒れた人の手足が地面にめり込まないよう持ち上げる
  // 倒れた後の寝姿：人ごとに四通り（身を丸める・胸へ手を寄せる・片膝を折る・腰がねじれる）。頭は横へ落ち、ゆっくり形に落ち着く
  if (fallen && !u.mounted && u.death && u.death.kind !== 'unhorse') {
    const r = ease(0.9, 2.2, u.death.t || 0);
    if (r > 0.01) {
      const vk = Math.floor(((h.seed * 7.77) % 1) * 4), sd = h.seed > 0.5 ? 1 : -1;
      if (vk === 0) { rotWorld(B.LeftUpLeg, _right, -0.5 * r); rotWorld(B.RightUpLeg, _right, -0.45 * r); rotWorld(B.LeftLeg, _right, 0.7 * r); rotWorld(B.RightLeg, _right, 0.8 * r); rotWorld(B.Spine1, _right, 0.25 * r); rotWorld(B.LeftArm, _right, -0.4 * r); rotWorld(B.RightArm, _right, -0.5 * r); }
      else if (vk === 1) { rotWorld(B.LeftArm, _right, -0.45 * r); rotWorld(B.RightArm, _right, -0.65 * r); rotWorld(B.LeftForeArm, _right, -0.55 * r); rotWorld(B.RightUpLeg, _right, -0.4 * r); rotWorld(B.RightLeg, _right, 0.7 * r); }
      else if (vk === 2) { rotWorld(sd > 0 ? B.RightArm : B.LeftArm, _right, -1.1 * r); rotWorld(sd > 0 ? B.RightForeArm : B.LeftForeArm, _right, 0.3 * r); rotWorld(sd > 0 ? B.LeftUpLeg : B.RightUpLeg, _right, -0.6 * r); rotWorld(sd > 0 ? B.LeftLeg : B.RightLeg, _right, 0.9 * r); }
      else { rotWorld(B.Hips, _up, 0.35 * sd * r); rotWorld(B.Spine1, _up, -0.25 * sd * r); rotWorld(B.RightUpLeg, _right, -0.3 * r); rotWorld(B.RightLeg, _right, 0.6 * r); }
      // 首は力が抜けて横へ落ちる
      rotWorld(B.Neck, _up, 0.5 * sd * r); rotWorld(B.Head, _fwd, 0.25 * sd * r);
      // 手首と指も垂れる
      rotWorld(B.LeftHand, _right, 0.4 * r); rotWorld(B.RightHand, _right, 0.35 * r);
    }
  }
  if (fallen && u.tennojiGrounded && !u.mounted && !(u.death?.carry > 0)) {
    // 斬りの最後の肩のひねりを亡骸へ残さない。腕の付け根は元の関節の所へ戻す。
    for (const sd of ['Left', 'Right']) {
      const sh = B[sd + 'Shoulder'], ar = B[sd + 'Arm'], template = SRC.template?.bones;
      if (sh && template?.[sd + 'Shoulder']) {
        sh.position.copy(template[sd + 'Shoulder'].position); if (F63ONCE) ONCE.moved(sh);
        sh.quaternion.copy(template[sd + 'Shoulder'].quaternion);
        sh.updateMatrix();
      }
      if (ar && template?.[sd + 'Arm']) {
        ar.position.copy(template[sd + 'Arm'].position); if (F63ONCE) ONCE.moved(ar);
        ar.quaternion.slerp(template[sd + 'Arm'].quaternion, .45);
        ar.updateMatrix();
      }
    }
    h.model.updateMatrixWorld(true);
  }
  dm('a.post');
  // motion_aaa 47：近い・名のある亡骸だけ、手足と首を短い物理で（地面への当てはこの後の groundLimbs）
  if (RD47 && fallen && u.death && !u.mounted) ragdoll47(h, B, u, dt, m);
  if (fallen && WORLD?.def.settledFalls && !u.mounted && u.death &&
      !u.death.floor && !u.death.aid && !(u.death.carry > 0) && u.death.t > 0.9) {
    // 手足の沈みだけを直すと、胴が宙に残る。胴・腰・頭が土へ触れる高さまで下ろす。
    h.model.updateMatrixWorld(true);
    let drop = 0.35;
    for (let i = 0; i < 3; i++) {
      const bone = i === 0 ? B.Hips : i === 1 ? B.Spine2 : B.Head;
      if (!bone) continue;
      bone.getWorldPosition(_T);
      drop = Math.min(drop, _T.y - WORLD.heightAt(_T.x, _T.z) - 0.16);
    }
    if (drop > 0.01) {
      _P.setFromMatrixPosition(h.model.matrixWorld);
      _P.y -= drop * ease(0.9, 1.5, u.death.t);
      h.model.parent.worldToLocal(_P);
      h.settledX = _P.x - h.model.position.x;
      h.settledY = _P.y - h.model.position.y;
      h.settledZ = _P.z - h.model.position.z;
      h.settledOffset = true;
      h.model.position.copy(_P);
      h.model.updateMatrixWorld(true);
    }
  }
  if (fallen && !u.mounted && !(u.death?.carry > 0)) groundLimbs(h);
  if (fallen && (u.igaGrounded || u.tennojiGrounded) && !u.mounted && !h.far) {
    // 伊賀の近景の亡骸：地面へ腕を戻した後、手首を前腕とつなぐ。
    straightWrist(B.LeftForeArm, B.LeftHand, B.LeftHandMiddle1);
    straightWrist(B.RightForeArm, B.RightHand, B.RightHandMiddle1);
    spreadTwist(B, 'Left'); spreadTwist(B, 'Right');
  }
  // 12/04 F12（1.11「槍が手から浮く」残り・徳川・武田・上杉・伊達編の全戦の測り）：腕を握りへ合わせた後に体へ掛かる動き（倒れの寝姿・短い物理・地面への手足の当て・
  //   馬上のよろけと揺れ・遠い兵の歩み）で、拳が柄から 0.1〜0.66m 離れるコマが残っていた（59,139 回の測りで槍 190 回）。骨を全部動かし終えたここで、
  //   倒れは武器の束をもう一度握る手へ、生きている槍は束の行列だけを柄と直角に寄せて拳の中へ通す（束の位置の値・当たりは変えない。行列は次のコマの腕の合わせで作り直す）。?f12snap=0 で前
  if (K831 && HUM.fx && !h.far && !(u.isPlayer && (u.fpk || 0) > 0.5) && !reduceMotion() && (!fallen || u.death && !u.mounted && u.death.t < 0.7 && !u.death.carry)) k831Smooth(h, dt);
  else if (h.k831) h.k831.fresh = true;
  h.f12on = false;
  if (F92GRIP) h.f92F = globalThis.__f92F || 0;   // 骨を動かしたコマの印（army_anim.js poseGun が、骨の止まっている兵だけ筒を手へ寄せる）
  if (F92GRIP && !fallen && f92Grip(h, B, u, w)) { /* 12/28 F92：握りの一か所（下の寄せの代わり） */ }
  else if (F12_SNAP && u.hand && u.wpn && u.hand.parent && u.wpn.parent === u.hand && u.wpn.visible !== false && !(u.isPlayer && (u.fpk || 0) > 0.5) && (!u.dragging || F12_DRAG && u.dragging.death?.mercyT != null || F24YARI_D()) && !u.ramGrip) {   // 12/05：本人も三人称（馬上の槍など）は寄せる。一人称の手は触らない
    const hd = u.hand;
    if (fallen) { if (h.dg0 && DEATH_GRIP && !u.mounted) { const sd = w === 'bow' ? 'Left' : 'Right', Hb = B[sd + 'Hand'], Mb = B[sd + 'HandMiddle1']; if (Hb) { Hb.getWorldPosition(_dgP); if (Mb) _dgP.lerp(Mb.getWorldPosition(_dgM), 0.8); hd.parent.updateWorldMatrix(true, false); hd.position.copy(hd.parent.worldToLocal(_dgP)); } } }
    // 12/05 F12 の続き：刀（拳と束の点の間）・鉄砲（右手と台木の線）・弓（左手と弓の線）・薙刀も同じ測りで寄せる。?f12snap2=0 で槍だけ（前）
    else if (arms && !h.cmdHid && (w === 'spear' || F12_SNAP2 && (w === 'sword' || w === 'gun' || w === 'bow' || w === 'naginata'))) {
      const sd = w === 'bow' ? 'Left' : 'Right', Hb = B[sd + 'Hand'], Mb = B[sd + 'HandMiddle1'];
      if (Hb) { if (B.teQ) f92Palm(B, sd, _dgP); else { Hb.getWorldPosition(_dgP); if (Mb) _dgP.lerp(Mb.getWorldPosition(_dgM), 0.8); } }
      hd.updateWorldMatrix(true, false);
      const e = hd.matrixWorld.elements; _snA.set(e[12], e[13], e[14]); _snD.set(e[8], e[9], e[10]).normalize();
      _dgM.copy(_dgP).sub(_snA); if (w !== 'sword') _dgM.addScaledVector(_snD, -_dgM.dot(_snD));
      const gap = Hb ? _dgM.length() : 0;
      if (gap > (B.teQ ? 0.006 : 0.07) && gap < (w === 'gun' && u.lh && !F58_RELOAD ? 0.3 : 0.9)) {
        _dgM.multiplyScalar(B.teQ ? 1 : (gap - 0.04) / gap);
        _snD.copy(_snA).add(_dgM); hd.parent.worldToLocal(_snD); hd.parent.worldToLocal(_snA); _snD.sub(_snA);
        if (hd.matrixAutoUpdate) { hd.updateMatrix(); hd.matrixAutoUpdate = false; }
        const me = hd.matrix.elements; me[12] += _snD.x; me[13] += _snD.y; me[14] += _snD.z;
        hd.matrixWorldNeedsUpdate = true; h.mtMat = true; (h.f12d || (h.f12d = new THREE.Vector3())).copy(_snD); h.f12on = true;   // f12d：前後の動画の道具（f12_grip_video.mjs）が同じコマの寄せる前を描く
      }
    }
    // 12/19 F66：馬印・手持ちの幟（得物なし・竿は u.wpn の縦の軸）も同じ寄せで右の拳の中へ通す（九つの家 8,429 回に 16 回・最大 0.16m）。既定は切（?f66uma=1）
    else if (F66_UMA && arms && !h.cmdHid && w === 'none' && u.wpn.userData && u.wpn.userData.standard) {
      const Hb = B.RightHand, Mb = B.RightHandMiddle1;
      if (Hb) {
        if (B.teQ) f92Palm(B, 'Right', _dgP); else { Hb.getWorldPosition(_dgP); if (Mb) _dgP.lerp(Mb.getWorldPosition(_dgM), 0.8); }
        u.wpn.updateWorldMatrix(true, false);
        const e = u.wpn.matrixWorld.elements; _snA.set(e[12], e[13], e[14]); _snD.set(e[4], e[5], e[6]).normalize();
        _dgM.copy(_dgP).sub(_snA); _dgM.addScaledVector(_snD, -_dgM.dot(_snD));
        const gap = _dgM.length();
        if (gap > 0.07 && gap < 0.9) {
          _dgM.multiplyScalar((gap - 0.04) / gap);
          hd.updateWorldMatrix(true, false); _snA.setFromMatrixPosition(hd.matrixWorld);
          _snD.copy(_snA).add(_dgM); hd.parent.worldToLocal(_snD); hd.parent.worldToLocal(_snA); _snD.sub(_snA);
          if (hd.matrixAutoUpdate) { hd.updateMatrix(); hd.matrixAutoUpdate = false; }
          const me = hd.matrix.elements; me[12] += _snD.x; me[13] += _snD.y; me[14] += _snD.z;
          hd.matrixWorldNeedsUpdate = true; h.mtMat = true; (h.f12d || (h.f12d = new THREE.Vector3())).copy(_snD); h.f12on = true;
        }
      }
    }
  }
  if (K1885TE && u.isPlayer && w === 'spear' && !fallen && arms && !(u.fpk > 0.5)) f92Grip(h, B, u, w, true);
  if (u.isPlayer && w === 'sword' && !fallen && arms && t3Side(u, (u.swing || u.pAtk)?.kind)) f92Grip(h, B, u, w, true);   // 1/02 T3：本人の刀も、溜めと振りの間は左手を柄頭の側へ合わせる（得物と右手は動かさない）
  // 倒れて陣笠が落ちた（units.js が地面に笠を置いた）：頭の笠は隠す
  if (u.hatOff && !h.hatOff) { h.hatOff = true; if (h.xb && h.xb.swHat) h.xb.swHat.matrix.makeScale(0, 0, 0); if (h.parts.hat) h.parts.hat.visible = false; }
  // 倒れた人は草摺・袖を揺らさない（寝た体の甲冑がばねで震えないよう、元の形へ戻して止める）
  if (fallen) { if (h.sw) { h.sw.a = h.sw.va = h.sw.b = h.sw.vb = 0; } if (fine || h.sw || u.iwaFlagRig || u.tennojiFlagRig) sway(h, 0); }
  else sway(h, dt);
  // 12/04 F11：倒れる間の武器は、腕の最後の形（物理の倒れ ragdoll47・地面への当ての後）の手へ付ける。途中で付けると、後から動いた腕から 0.2〜0.4m 離れた（天王寺）
  if (F95MUKURO && fallen && u.death && u.death.f95v && !u.mounted) { if (f95Mukuro(h, B, u)) syncBones(h); }   // 12/27 F95（?f95mukuro=1）：倒れの終わりに腕・脚・頭を地面に沿って開く（得物を手へ付ける前）
  deathGrip(h, B, u, w, fallen);
  if (f66StdOn() && u.stdHeld && !fallen) f66Std(u, B, w);
  if (f58SaoOn() && u.stdHeld && !fallen) f58Std(u);   // 12/19 F58：焼いた動きで描く旗持ちは、F66 の骨の手でなく描く体の手へ
  if (f58SaoOn() && u._k2Flag && !fallen) f58Sao(u);   // 12/19 F58：兵に持たせた場の幟・馬印の竿を空いた手へ（?f58sao=1）
}
// 12/28 クラウド F92（K1226e・K1226f・?f92grip=1・既定は切）：得物を握る手の骨へ付ける一か所。骨を全部動かし終えた関数の終わりで、
//   ①得物の束を、握る手（弓は左）の掌が柄の線（刀は束の点）の上に来るまで動かす（前の寄せは 7cm 超〜90cm 未満・込め直しの鉄砲は 30cm まで・腕を合わせた人だけ＝外は浮いたまま）
//   ②両手で持つ間（鉄砲の火蓋・狙う・放つ／刀の構え・振り・受け／槍の構え・突き）は、添える手の腕を柄の線の上へ合わせ直す。
//   束の位置の値（units.js が動かす u.hand.position）・得物の向き・当たりは変えない（行列だけ。次のコマの腕の合わせで作り直す）。形・色・兵の出し入れは触らない
const F92JIKU = typeof location !== 'undefined' && /[?&]f92jiku=1(&|$)/.test(location.search);
const KYOU4_TE = flag1227('f92grip') && !(typeof location !== 'undefined' && /[?&]kyou4te=0(&|$)/.test(location.search));   // 12/30：添える左手の直し（?kyou4te=0 で前）
// 12/30 K1885：本人の徒歩の槍だけ、添える左手を柄の上へ合わせる（下の f92Grip の添える手の段だけを使う・得物と右手は動かさない・既定で入る・?k1885te=0 で前）
const K1885TE = !(typeof location !== 'undefined' && /[?&]k1885te=0(&|$)/.test(location.search));
const F92GRIP = flag1227('f92grip');   // 12/28 束の一か所（motion1227.js BUNDLE）：?motion1227=1 でも入る
const _g92A = new THREE.Vector3(), _g92C = new THREE.Vector3(), _g92P = new THREE.Vector3(), _g92Q = new THREE.Vector3(), _g92D = new THREE.Vector3(), _g92E = new THREE.Vector3(), _g92M = new THREE.Matrix4(), _g92B = new THREE.Box3();
// 得物の軸（元→先・得物の形の中の値）：槍は butt・tip、ほかは形の箱の一番長い向き。得物ごとに一度だけ
function f92Axis(wm) {
  const ud = wm.userData; if (ud._f92ax !== undefined) return ud._f92ax;
  let a, c;
  if (TE1231 && wm.geometry?.userData.tips) { a = new THREE.Vector3(0, -0.08, 0.02); c = new THREE.Vector3(0, 0.1, 0.02); }   // 弓：前は弓全体の箱の真ん中の線で、反りの分（約 5cm）握りから外れていた。握り革（units_model.js bowGeometry）の線を取る
  else if (typeof ud.tip === 'number') { a = new THREE.Vector3(0, 0, ud.butt ?? -1.05); c = new THREE.Vector3(0, 0, ud.tip); }
  else {
    wm.updateWorldMatrix(true, true); _g92B.makeEmpty(); _g92M.copy(wm.matrixWorld).invert();
    wm.traverse((o) => { if (!o.isMesh || !o.geometry || !o.visible) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const g = o.geometry.boundingBox, m = new THREE.Matrix4().multiplyMatrices(_g92M, o.matrixWorld);
      for (let i = 0; i < 8; i++) _g92B.expandByPoint(_g92P.set(i & 1 ? g.max.x : g.min.x, i & 2 ? g.max.y : g.min.y, i & 4 ? g.max.z : g.min.z).applyMatrix4(m)); });
    if (_g92B.isEmpty()) return (ud._f92ax = null);
    const s = _g92B.getSize(new THREE.Vector3()), ct = _g92B.getCenter(new THREE.Vector3()), k = s.x > s.y && s.x > s.z ? 'x' : s.y > s.z ? 'y' : 'z';
    a = ct.clone(); c = ct.clone(); a[k] = _g92B.min[k]; c[k] = _g92B.max[k]; if (Math.abs(a[k]) > Math.abs(c[k])) { const t = a; a = c; c = t; }
  }
  return (ud._f92ax = { a, c });
}
function f92Palm(B, sd, out, old) {   // 12/30：手までの骨の列は一度だけ計算し、指の付け根はその下の一つだけ（前は手と指で根元から二度ずつ計算していた）。old＝もう計算してある
  const Hb = B[sd + 'Hand'], Mb = B[sd + 'HandMiddle1']; if (!old) { Hb.updateWorldMatrix(true, false); if (Mb) Mb.updateWorldMatrix(false, false); }
  if (B.teQ) return out.copy(B.teQ[sd]).applyMatrix4(Hb.matrixWorld);   // T2（?t2te=1）：骨の線（掌の肉の中）でなく、柄の芯が通る掌の点
  out.setFromMatrixPosition(Hb.matrixWorld); if (Mb) out.lerp(_g92E.setFromMatrixPosition(Mb.matrixWorld), 0.8); return out;
}
// 上がったまま宙に残る左の腕を、左の脇へ下ろす（肘は少し外・後ろ）
function f92Orosu(B, u) {
  const l = B.LeftArm.matrixWorld.elements, r = B.RightArm.matrixWorld.elements, sh = Math.sin(u.heading), ch = Math.cos(u.heading), sl = (l[12] - r[12]) * ch - (l[14] - r[14]) * sh >= 0 ? 1 : -1;
  ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _g92E.set(l[12] + ch * sl * 0.09 + sh * 0.1, l[13] - 0.5, l[14] - sh * sl * 0.09 + ch * 0.1), _g92Q.set(ch * sl * 0.6 - sh * 0.8, 0, -sh * sl * 0.6 - ch * 0.8));
}
const TE1231 = !(typeof location !== 'undefined' && /[?&]te1231=0(&|$)/.test(location.search));   // 12/31（docs/specs/kyou4_te_hyou_1231.md）：弓は握り革の所で持つ・鉄砲の添え手は掌が筒に乗るまで合わせる。?te1231=0 で前
// 12/31：鉄砲の添え手。手首は目当てに届いても、腕を回した分だけ手の向きが変わり、掌が 5〜20cm ずれていた（小谷 80 回中 70 が 5cm 超 → 93 回中 0）。もう一度だけ掌で合わせる（t＝筒の上の割合・_g92P＝前の肘の向き）
function f92Awase(B, ax, wm, t) {
  _g92D.copy(_g92P); f92Palm(B, 'Left', _g92Q); _g92A.copy(ax.a).applyMatrix4(wm.matrixWorld).lerp(_g92C, t).sub(_g92Q);
  if (_g92A.lengthSq() < 0.09) { B.LeftHand.getWorldPosition(_g92E); _g92E.add(_g92A); ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _g92E, _g92D); }
}
// 立てた槍で、左の掌が左の肩より上・柄から 0.5m 内（_g92A・_g92C＝柄の元と先）
function f92Agari(B) {
  _g92D.subVectors(_g92C, _g92A); const L = _g92D.length() || 1; if (Math.abs(_g92D.y) < 0.6 * L) return false;
  f92Palm(B, 'Left', _g92P); if (_g92P.y < B.LeftArm.matrixWorld.elements[13]) return false;
  _g92Q.subVectors(_g92P, _g92A); const t = Math.max(0, Math.min(1, _g92Q.dot(_g92D) / (L * L)));
  return _g92Q.addScaledVector(_g92D, -t).lengthSq() < 0.25;
}
// 12/30 K1885：突きの溜めの前半は柄の線そのものが左の肩から 0.53〜0.58m（腕は 0.54m）で、柄のどこを持っても届かない。足りない数 cm だけ左の肩（鎖骨）を柄の方へ出し、
//   握る所は下の「届く所まで寄せる」で柄の上を滑る（本人一人・毎コマ new 0・?k1885kata=0 で前）
const K1885KATA = !(typeof location !== 'undefined' && /[?&]k1885kata=0(&|$)/.test(location.search));
const _k5J = new THREE.Vector3(), _k5A = new THREE.Vector3(), _k5N = new THREE.Vector3(), _k5Q = new THREE.Quaternion(), _k5W = new THREE.Quaternion(), _k5I = new THREE.Quaternion();
function k1885Kata(h, B) {   // _g92A＝柄の元・_g92D＝柄の向き（長さ 1）
  const sh = B.LeftShoulder; if (!sh || !sh.parent) return;
  // 動きの録りが同じ値の間は肩を書き直さないので、前のコマに出した分は先に戻す（出したままにしない）
  const k = h.k5k || (h.k5k = { a: new THREE.Quaternion(), b: new THREE.Quaternion() });
  if (sh.quaternion.equals(k.a)) { sh.quaternion.copy(k.b); if (!sh.matrixAutoUpdate) sh.updateMatrix(); sh.updateWorldMatrix(false, true); }
  k.b.copy(sh.quaternion);
  for (let n = 0; n < 2; n++) {   // 肩の向きに沿う分は回しで寄らないので二度
  _k5A.setFromMatrixPosition(B.LeftArm.matrixWorld); _k5N.subVectors(_k5A, _g92A); _k5N.addScaledVector(_g92D, -_k5N.dot(_g92D));
  const perp = _k5N.length(), over = perp - 0.49; if (over <= 0 || over > 0.11) break;
  _k5N.multiplyScalar(-over / perp); _k5J.setFromMatrixPosition(sh.matrixWorld); _k5A.sub(_k5J); _k5N.add(_k5A);
  _k5Q.setFromUnitVectors(_k5A.normalize(), _k5N.normalize()); sh.parent.getWorldQuaternion(_k5W); _k5I.copy(_k5W).invert();
  sh.quaternion.premultiply(_k5I.multiply(_k5Q).multiply(_k5W)); if (!sh.matrixAutoUpdate) sh.updateMatrix(); sh.updateWorldMatrix(false, true);
  }
  k.a.copy(sh.quaternion);
}
function f92Grip(h, B, u, w, solo) {
  const hd = u.hand, wm = u.wpn;
  if (!hd || !wm || !hd.parent || wm.parent !== hd || wm.visible === false || u.isPlayer && !solo || u.ramGrip || h.cmdHid || u.dragging && u.dragging.death?.mercyT == null) return false;
  if (w !== 'sword' && w !== 'gun' && w !== 'spear' && w !== 'bow' && w !== 'naginata') return false;
  const sd = w === 'bow' ? 'Left' : 'Right'; if (!B[sd + 'Hand']) return false;
  const ax = f92Axis(wm); if (!ax) return false;
  hd.updateWorldMatrix(true, true);
  _g92A.copy(ax.a).applyMatrix4(wm.matrixWorld); _g92C.copy(ax.c).applyMatrix4(wm.matrixWorld);
  f92Palm(B, sd, _g92P);
  // 掌から柄の線へ（刀は束の点＝手の組の元へ）の離れ
  const gpt = GRIP_POINT[w];   // 12/28 六回目：握りの点が表にある得物（弓＝弓束）は、線でなくその点へ掌を合わせる（__m1227off＝撮る道具が同じ兵・同じコマで前の形と比べる）
  if (gpt && !globalThis.__m1227off) { _g92Q.set(gpt[0], gpt[1], gpt[2]).applyMatrix4(wm.matrixWorld); _g92D.subVectors(_g92P, _g92Q); }
  else if (w === 'sword') { const e = hd.matrixWorld.elements; _g92D.set(_g92P.x - e[12], _g92P.y - e[13], _g92P.z - e[14]); }
  else { _g92D.subVectors(_g92C, _g92A); const L2 = _g92D.lengthSq() || 1, t = Math.max(0.04, Math.min(0.96, _g92Q.subVectors(_g92P, _g92A).dot(_g92D) / L2)); _g92Q.copy(_g92A).addScaledVector(_g92D, t); _g92D.subVectors(_g92P, _g92Q); }
  const gap = _g92D.length();
  if (!solo && gap > 0.012 && gap < 3) {
    _g92D.multiplyScalar((gap - 0.008) / gap);
    _g92Q.setFromMatrixPosition(hd.matrixWorld); _g92E.copy(_g92Q).add(_g92D); hd.parent.worldToLocal(_g92E); hd.parent.worldToLocal(_g92Q); _g92E.sub(_g92Q);
    if (hd.matrixAutoUpdate) { hd.updateMatrix(); hd.matrixAutoUpdate = false; }
    const me = hd.matrix.elements; me[12] += _g92E.x; me[13] += _g92E.y; me[14] += _g92E.z;
    hd.matrixWorldNeedsUpdate = true; h.mtMat = true; (h.f12d || (h.f12d = new THREE.Vector3())).copy(_g92E); h.f12on = true;
    hd.updateWorldMatrix(false, true);
    _g92A.copy(ax.a).applyMatrix4(wm.matrixWorld); _g92C.copy(ax.c).applyMatrix4(wm.matrixWorld);
  }
  // 添える手：両手で持つ間だけ
  if (KYOU4_TE && u.camD > 30 && !u.isPlayer) return true;   // 12/30：重さ。30m より遠い兵は右手の握りだけ（iPhone の画面で人の丈が 40 画素ほど・左の腕の合わせ直しは見えない）
  if (w === 'bow' || u.mounted || h.far || !B.LeftHand || !B.LeftArm || !B.LeftForeArm) return true;
  const gp = u.gunPh, sw = u.swing, tg = u.target, near = tg && tg.pos && tg.alive && Math.hypot(tg.pos.x - u.pos.x, tg.pos.z - u.pos.z) < 4.5;
  const k4 = solo || KYOU4_TE;
  const two = solo ? true : twoHands(w, u, near);   // 12/28 四回目：両手で持つ間は表の一か所（motion1227.js twoHands。1/02：main の T9 の控え筒・kyou4 の下げ筒も表へ移した）。直しと物差し（motion_probe・motion_count）が同じ表を読む
  // 12/30 kyou4：立てた槍の待ちでは、土台の形の左手が柄へ届かないまま頭の横・兜の後ろへ上がっていた。左の掌が肩より上で柄の近く（0.5m 内）に居る兵も、両手で持つ兵として柄へ合わせる
  if (!two && !(k4 && w === 'spear' && f92Agari(B))) return true;
  f92Palm(B, 'Left', _g92P); f92Palm(B, 'Right', _g92Q, true);   // 右の骨は上で計算したまま動いていない。左の肩・肘・手もここで計算し終えているので、下は行列から読むだけ
  _g92D.subVectors(_g92C, _g92A); const L = _g92D.length() || 1; _g92D.multiplyScalar(1 / L);
  const tR = _g92E.subVectors(_g92Q, _g92A).dot(_g92D); let tL = _g92E.subVectors(_g92P, _g92A).dot(_g92D);
  // 12/30 kyou4：立てた槍（柄が水平から 37 度より立つ）は、前の左の掌の高さのまま柄へ寄せると左手が頭の上・兜の後ろへ回った（姉川・桶狭間の写真）。
  //   左の肩の前・少し下の点から一番近い柄の所を取り、右手と 20cm 空かない時は右手の 20cm 下を持つ
  if (k4 && w === 'spear' && Math.abs(_g92D.y) > 0.6) {
    _g92E.setFromMatrixPosition(B.LeftArm.matrixWorld); _g92E.x += Math.sin(u.heading) * 0.25; _g92E.z += Math.cos(u.heading) * 0.25; _g92E.y -= 0.12;
    tL = _g92E.sub(_g92A).dot(_g92D); if (Math.abs(tL - tR) < 0.2) tL = tR + (_g92D.y > 0 ? -0.2 : 0.2);
  }
  // 1/02 九回目（motion_root_1227.md）：鉄砲も、左の肩から腕の届く（表 REACH）所の筒だけを持つ。前は「今の左の掌に一番近い筒の所」を目当てにしていたので、立てた下げ筒（弾込めの初め）では
  //   目当てが左の肩から腕の長さの 1.3〜1.5 倍先になり、腕が伸び切ったまま掌が 5〜10cm 超 手前で宙を掴んでいた（天王寺 630 コマ中 587）。槍（上の kyou4）と同じ見方。丸ごと届かない筒は片手のまま
  if (!solo && w === 'gun' && !globalThis.__m1227off) {
    _g92E.setFromMatrixPosition(B.LeftArm.matrixWorld); const s0 = _g92Q.subVectors(_g92E, _g92A).dot(_g92D), q = REACH * REACH - (_g92Q.lengthSq() - s0 * s0);
    if (q < 0) { gripStat('gun 片手（筒が左の腕に届かない）' + u.gunPh); return true; }
    const hb = Math.sqrt(q); if (tL < s0 - hb || tL > s0 + hb) { gripStat('gun 届く所へ寄せ直し ' + u.gunPh); tL = Math.max(s0 - hb, Math.min(s0 + hb, tL)); }
  }
  // 添える手は右手から 12cm 以上離し（刀は柄頭の方・鉄砲と槍は先の方も可）、得物の内に収める
  if (Math.abs(tL - tR) < 0.12) tL = tR + (w === 'sword' ? -0.12 : tL >= tR ? 0.12 : -0.12);
  if (w === 'sword' && (solo || t3On(u))) tL = Math.max(tR - 0.2, Math.min(tR - 0.12, tL));   // 1/02 T3：左手は柄頭の側だけ（刃の側へ行かない）
  tL = Math.max(0.03, Math.min(L - 0.03, tL));
  // 12/30 kyou4：槍は、左の肩から腕の届く（0.54m）所の柄だけを持つ。届かない所へ伸ばすと、手が柄の手前で止まって宙を掴んでいた。柄が丸ごと届かない時は片手のまま
  if (k4 && w === 'spear') {
    if (solo && K1885KATA && Math.abs(_g92D.y) <= 0.6) k1885Kata(h, B);
    _g92E.setFromMatrixPosition(B.LeftArm.matrixWorld); const s0 = _g92Q.subVectors(_g92E, _g92A).dot(_g92D), q = 0.29 - (_g92Q.lengthSq() - s0 * s0); if (q < 0) { gripStat('spear 片手（柄が左の腕に届かない）', u); if (!solo && _g92P.y > B.LeftArm.matrixWorld.elements[13]) f92Orosu(B, u); return true; }
    const hb = Math.sqrt(q); tL = Math.max(s0 - hb, Math.min(s0 + hb, tL));
    if (solo && K1885KATA && Math.abs(_g92D.y) <= 0.6 && tL < tR + 0.1 && tL > tR - 0.1) tL = Math.min(s0 + Math.sqrt(Math.max(0, 0.33 - (_g92Q.lengthSq() - s0 * s0))), tR + 0.1);   // 前の手は後ろの手より 10cm 先で止める（団子にしない。腕の伸び切りで柄との離れは 3cm ほどまで）
  }
  _g92E.copy(_g92A).addScaledVector(_g92D, tL);
  // 12/30 kyou4：立てた槍が胴の真ん中より右の脇にあり、胸の前へ 24cm 出ていない時は、左手で持つと腕が胸の中を通る。片手で立てて持ち、上がっていた左の腕は脇へ下ろす
  if (k4 && w === 'spear' && Math.abs(_g92D.y) > 0.6) {
    const l = B.LeftArm.matrixWorld.elements, r = B.RightArm.matrixWorld.elements, sh = Math.sin(u.heading), ch = Math.cos(u.heading), sl = (l[12] - r[12]) * ch - (l[14] - r[14]) * sh >= 0 ? 1 : -1;
    const dx = _g92E.x - (l[12] + r[12]) * 0.5, dz = _g92E.z - (l[14] + r[14]) * 0.5;
    if ((dx * ch - dz * sh) * sl < 0.02 && dx * sh + dz * ch < 0.24) {
      gripStat('spear 片手（立てた槍が脇・左手は胸を通る）', u, dx * sh + dz * ch, (dx * ch - dz * sh) * sl); if (!solo && _g92P.y > l[13] - 0.25) f92Orosu(B, u);
      return true;
    }
  }
  const d = _g92E.distanceTo(_g92P);
  gripStat(w + (d <= 0.02 ? ' 付いている' : d < 0.8 ? ' 寄せる ' + (d < 0.2 ? '〜20cm' : d < 0.4 ? '〜40cm' : '〜80cm') : ' 遠すぎ 80cm超'));
  if (d > 0.02 && d < 0.8) {
    // 手首の行き先＝今の手首＋（柄の上の点−掌）。肘は今の向きのまま
    _g92Q.setFromMatrixPosition(B.LeftHand.matrixWorld); _g92E.sub(_g92P).add(_g92Q);
    _g92P.setFromMatrixPosition(B.LeftForeArm.matrixWorld); _g92A.setFromMatrixPosition(B.LeftArm.matrixWorld); _g92P.sub(_g92A.add(_g92Q).multiplyScalar(0.5));
    if (_g92P.lengthSq() < 1e-6) _g92P.set(0, -1, 0);
    // 12/30 kyou4（K1226h）：下げた左手が胸を横切って柄へ届く時、肘の向きを「今の向き」のまま取ると肘が胸の中へ入り、腕が肩から無くなって見えた。
    //   立てた槍と、手の先が体の真ん中より右へ来る槍の腕だけ、肘を胴の前へ出す（前腕が胸の板の外を通る。鉄砲は今の向きのままで左手が筒に添う：狙う間の 20 の量りで 8.5cm 超 0）
    let sode = false; if (k4 && w === 'spear') { const sh = Math.sin(u.heading), ch = Math.cos(u.heading), dx = _g92E.x - u.pos.x, dz = _g92E.z - u.pos.z, lx = B.LeftArm.matrixWorld.elements[12] - B.RightArm.matrixWorld.elements[12], lz = B.LeftArm.matrixWorld.elements[14] - B.RightArm.matrixWorld.elements[14], sl = lx * ch - lz * sh >= 0 ? 1 : -1;
      if (Math.abs(_g92D.y) > 0.6 || (dx * ch - dz * sh) * sl < 0.02) sode = true, _g92P.set(sh + ch * sl * 0.3, -0.2, ch - sh * sl * 0.3); }
    ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _g92E, _g92P.normalize());
    // 肘を出すと前腕の向きが変わり掌がずれるので、もう一度だけ合わせる
    if (sode) { _g92D.copy(_g92P); f92Palm(B, 'Left', _g92Q); _g92A.copy(ax.a).applyMatrix4(wm.matrixWorld).lerp(_g92C, tL / L).sub(_g92Q); if (_g92A.lengthSq() < 0.09) { B.LeftHand.getWorldPosition(_g92E); _g92E.add(_g92A); ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _g92E, _g92D); } }
    // 12/30 K1885：本人は近くで見えるので、まだ 2cm を超えてずれていればもう一度だけ合わせる（本人一人分・毎コマ new 0）
    if (solo) { f92Palm(B, 'Left', _g92Q); _g92A.copy(ax.a).applyMatrix4(wm.matrixWorld); _g92D.subVectors(_g92E.copy(ax.c).applyMatrix4(wm.matrixWorld), _g92A); const t = Math.max(0, Math.min(1, _g92E.subVectors(_g92Q, _g92A).dot(_g92D) / (_g92D.lengthSq() || 1))); _g92A.addScaledVector(_g92D, t).sub(_g92Q); const r = _g92A.lengthSq(); if (r > 0.0004 && r < 0.09) { B.LeftHand.getWorldPosition(_g92E).add(_g92A); ik2(B.LeftArm, B.LeftForeArm, B.LeftHand, _g92E, _g92P.setFromMatrixPosition(B.LeftForeArm.matrixWorld).sub(_g92Q.setFromMatrixPosition(B.LeftArm.matrixWorld)).normalize()); } }
  }
  if (TE1231 && w === 'gun' && d > 0.02 && d < 0.8) f92Awase(B, ax, wm, tL / L);
  if (w === 'sword' && d > 0.02 && d < 0.8 && t3On(u)) f92Awase(B, ax, wm, tL / L);   // 1/02 T3：刀の添え手も掌で合わせる（腕を回した分だけ掌がずれていた）
  return true;
}
function deathGrip(h, B, u, w, fallen) {
  const hd = u.hand, wp = u.wpn, held = DEATH_GRIP && fallen && hd && hd.parent && wp && !u.mounted && !u.dragging && (wp.parent === hd || wp.parent && wp.parent.parent === hd);
  if (held) {
    const sd = w === 'bow' ? 'Left' : 'Right', Hb = B[sd + 'Hand'], Mb = B[sd + 'HandMiddle1'];
    if (Hb) {
      if (!h.dg0) h.dg0 = hd.position.clone();
      Hb.getWorldPosition(_dgP); if (Mb) _dgP.lerp(Mb.getWorldPosition(_dgM), 0.8);
      hd.parent.updateWorldMatrix(true, false); hd.position.copy(hd.parent.worldToLocal(_dgP));
    }
  } else if (h.dg0 && hd) { hd.position.copy(h.dg0); h.dg0 = null; }
}

export { driveHuman, freshBegin, freshEnd };
