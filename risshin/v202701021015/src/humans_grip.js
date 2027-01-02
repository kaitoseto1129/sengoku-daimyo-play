// 人の処理：装備の動き。外部向けの入口は humans.js。
import * as THREE from 'three';
import { applyWorldRot, ik2, clamp01 } from './humans_pose.js';

// 一人称で手を見える所へ寄せる量 [上へ, 前へ]（体の座標）。目から前へ 0.5m より近ければ前へ、目から約十六度より下なら上へ
const _fl = [0, 0];
// 武器の上の二点 a→b（武器の座標）を世界へ移し、肩から腕の長さで届く所まで a を b の方へ寄せる（結果は a に入る）
const _frS = new THREE.Vector3();
const _frE = new THREE.Vector3();
const _frH = new THREE.Vector3();
function fpReach(B, sd, a, b, gw) {
  gw.localToWorld(a); gw.localToWorld(b);
  B[sd + 'Arm'].getWorldPosition(_frS); B[sd + 'ForeArm'].getWorldPosition(_frE); B[sd + 'Hand'].getWorldPosition(_frH);
  const reach = (_frS.distanceTo(_frE) + _frE.distanceTo(_frH)) * 0.97;
  for (let i = 0; i < 8 && a.distanceTo(_frS) > reach; i++) a.lerp(b, 0.25);
  return a;
}
function fpLift(y, z, eyeY, k, capY = 0.34, capZ = 0.4) {
  const dz = Math.min(capZ, Math.max(0, 0.5 - (z - 0.1)));
  const ahead = z + dz - 0.1, drop = eyeY - y;
  const dy = Math.min(capY, Math.max(0, drop - 0.28 * ahead) * 0.9);
  _fl[0] = dy * k; _fl[1] = dz * k;
  return _fl;
}
// 一人称の本人：手のひらの真ん中を柄に当て、指が柄に巻き付く向きに手首を回す（柄が拳の中を通る。指が開いたまま・柄を貫く・隙間を作らない）
// axis：柄の先の向き（人差し指の側）。fing：指の付け根を向けたい向き（柄に直角へならす）。kf：前腕の向きとの混ぜ（0 で fing のまま）
const _gga = new THREE.Vector3();
const _ggf = new THREE.Vector3();
const _ggn = new THREE.Vector3();
const _ggw = new THREE.Vector3();
const _ggm = new THREE.Vector3();
const _ggp = new THREE.Vector3();
const _ggta = new THREE.Vector3();
const _ggtf = new THREE.Vector3();
const _ggtn = new THREE.Vector3();
const _ggpole = new THREE.Vector3();
const _ggm0 = new THREE.Matrix4();
const _ggm1 = new THREE.Matrix4();
const _ggq = new THREE.Quaternion();
let _ggs = 1;
// 手の今の向き：f 手首→中指の付け根、a 人差し指の付け根→小指の付け根、n 手のひらの側。手首は _ggw、返すのは手のひらの長さ
function handFrame(B, sd, f, a, n) {
  B[sd + 'Hand'].getWorldPosition(_ggw);
  B[sd + 'HandMiddle1'].getWorldPosition(_ggm);
  f.copy(_ggm).sub(_ggw); const L = f.length() || 1e-4; f.multiplyScalar(1 / L);
  B[sd + 'HandPinky1'].getWorldPosition(a); B[sd + 'HandIndex1'].getWorldPosition(_ggp); a.sub(_ggp); a.addScaledVector(f, -a.dot(f)).normalize();
  n.crossVectors(f, a);
  // 手のひらの側＝曲げた中指の先のある側
  B[sd + 'HandMiddle3'].getWorldPosition(_ggp); _ggp.sub(_ggm);
  _ggs = _ggp.dot(n) < 0 ? -1 : 1;
  n.multiplyScalar(_ggs);
  return L;
}
// 12/31（docs/specs/kyou4_tekubi_1231.md）：手首の人の限り。前は手の向きを柄へ合わせ切り、前腕がどこを向いていても構わなかったので、手首が 100〜174 度折れていた。
//   得物の向き・握りの点は変えず、人が握ったまま動かせる三つで受ける：①拳を柄の周りで回す ②柄を掌の中で斜めに持つ（TK_NANAME まで）③肘を肩と手首の線の周りへ回す（±TK_HIJI）。
//   肩・腕の長さ・握りの点から、出来上がりの前腕を先に計算して（骨は触らない）、一番無理の無い持ち方を選ぶ。選んだ方へは一コマ TK_HAYA まで（まだ折れている時だけ、同じ歩みを続ける・TK_HO まで）＝手が一コマで裏返らない。毎コマ new 0。?tekubi=0 で前
const TEKUBI0 = typeof location !== 'undefined' && /[?&]tekubi=0(&|$)/.test(location.search);
const TK_KIBUN = 0.7, TK_MAGE = 1.05, TK_NANAME = 0.56, TK_HIJI = 0.7, TK_HAYA = 0.25, TK_N = 14, TK_MAGEC = Math.cos(TK_MAGE), TK_HO = 6;   // 楽な曲がり 40 度・ここから先は強く避ける 60 度・斜めの握り 32 度・肘 40 度
const _tkS = new THREE.Vector3(), _tkE = new THREE.Vector3(), _tkW = new THREE.Vector3(), _tkD = new THREE.Vector3(), _tkO = new THREE.Vector3(), _tkQ = new THREE.Vector3(), _tkF = new THREE.Vector3(), _tkN = new THREE.Vector3(), _tkP = new THREE.Vector3(), _tkR = new THREE.Vector3();
const TK = { a: 0, b: 0, lf: 0, ln: 0, g: 0, c: 1, s: 0 };
const tkMaru = (x) => Math.atan2(Math.sin(x), Math.cos(x));
// 拳を m、肘を h 回した時の手首の曲がり（度でなく rad）。TK.g に掌の中の斜め、_tkP に肘の向き
function tkBend(P, f, ax, pole, m, h) {
  _tkF.copy(f).multiplyScalar(Math.cos(m)).addScaledVector(_tkQ, Math.sin(m));
  _tkN.crossVectors(_tkF, ax).multiplyScalar(_ggs);
  _tkW.copy(P).addScaledVector(_tkF, -TK.lf).addScaledVector(_tkN, -TK.ln);
  _tkD.subVectors(_tkW, _tkS); let d = _tkD.length() || 1e-3; _tkD.multiplyScalar(1 / d);
  d = Math.max(Math.abs(TK.a - TK.b) + 0.01, Math.min((TK.a + TK.b) * 0.999, d));
  const x = (TK.a * TK.a + d * d - TK.b * TK.b) / (2 * d), r = Math.sqrt(Math.max(0, TK.a * TK.a - x * x));
  _tkP.copy(pole).addScaledVector(_tkD, -pole.dot(_tkD)).normalize();
  if (h) { _tkR.crossVectors(_tkD, _tkP); _tkP.multiplyScalar(Math.cos(h)).addScaledVector(_tkR, Math.sin(h)); }
  _tkE.copy(_tkD).multiplyScalar(d - x).addScaledVector(_tkP, -r).multiplyScalar(1 / TK.b);   // 肘から手首
  const c = _tkE.dot(_tkF), s = _tkE.dot(ax), b0 = Math.acos(Math.max(-1, Math.min(1, c))), t = Math.max(0, Math.min(TK_NANAME, b0 - TK_KIBUN * 0.8, Math.abs(Math.atan2(s, c))));
  TK.g = Math.sign(s) * t; TK.c = c; TK.s = s;
  return Math.acos(Math.max(-1, Math.min(1, c * Math.cos(TK.g) + s * Math.sin(TK.g))));
}
const tkTsurai = (b) => (b > TK_KIBUN ? (b - TK_KIBUN) * (b - TK_KIBUN) : 0) + (b > TK_MAGE ? 4 * (b - TK_MAGE) : 0);
// 指の向き f・柄の向き ax・肘の向き pole を、人の限りの内へ書き換える
function tekubi(B, sd, P, f, ax, pole, L, go) {
  let A = B.tkK; if (!A) A = B.tkK = { Right: { m: 0, h: 0, n: 0, on: 0, tm: 0, th: 0, k: 0 }, Left: { m: 0, h: 0, n: 0, on: 0, tm: 0, th: 0, k: 0 } };   // 人ごとに一度だけ
  const K = A[sd];
  _tkS.setFromMatrixPosition(B[sd + 'Arm'].matrixWorld); _tkE.setFromMatrixPosition(B[sd + 'ForeArm'].matrixWorld); _tkW.setFromMatrixPosition(B[sd + 'Hand'].matrixWorld);
  TK.a = _tkS.distanceTo(_tkE); TK.b = _tkE.distanceTo(_tkW); TK.lf = L * (0.8 + (go ? go.f : 0)); TK.ln = L * (0.3 + (go ? go.n : 0));
  _tkQ.crossVectors(ax, f);
  // 前に選んだ持ち方が楽なら 8 回に一度、辛ければ 3 回に一度だけ選び直す（毎回全部は量らない）
  const b1 = K.on ? tkBend(P, f, ax, pole, K.tm, K.th) : 9, v = TK_HAYA;
  if (!K.on || ++K.k >= (b1 > TK_MAGE ? 1 : b1 > TK_KIBUN + 0.1 ? 3 : 8)) {   // 選んだ持ち方が折れるようになったら、待たずにその場で選び直す（前は三コマ折れたまま待った）
    K.k = 0; let best = 1e9; const hn = _tkS.distanceTo(P) < 0.36 ? 2 : 1, m1 = K.tm, h1 = K.th;   // 担いだ槍など、握りが肩に近い時は肘を倍まで回す（腕を畳んだ形は肘を開かないと手首が折れる）
    for (let i = -1; i < TK_N; i++) {
      const m = i < 0 ? m1 : tkMaru(i * 2 * Math.PI / TK_N);
      for (let j = -hn; j <= hn; j++) {
        const h = i < 0 && j === -hn ? h1 : j * TK_HIJI, b = tkBend(P, f, ax, pole, m, h);
        const c = tkTsurai(b) + 0.06 * m * m + 0.1 * h * h + (K.on ? 0.12 * Math.abs(tkMaru(m - K.m)) : 0);   // 回す量・今からの動きが小さい方
        if (c < best) { best = c; K.tm = m; K.th = h; }
      }
    }
  }
  const bm = K.tm, bh = K.th;
  if (!K.on) { K.m = bm; K.h = bh; tkBend(P, f, ax, pole, bm, bh); K.n = TK.g; K.on = 1; } else for (let i = 0; i < TK_HO; i++) {
    K.m = tkMaru(K.m + Math.max(-v, Math.min(v, tkMaru(bm - K.m)))); K.h += Math.max(-v, Math.min(v, bh - K.h));
    tkBend(P, f, ax, pole, K.m, K.h); K.n += Math.max(-v, Math.min(v, TK.g - K.n));
    const c = TK.c * Math.cos(K.n) + TK.s * Math.sin(K.n);
    if (c >= TK_MAGEC || i > 1 && c > 0) break;   // 今の手が限り（60 度）の内なら一歩、直角の内なら三歩で止める。直角より折れている間だけ歩みを続ける
  }
  pole.copy(_tkP);
  const c = Math.cos(K.n), n = Math.sin(K.n);
  f.copy(_tkF).multiplyScalar(c).addScaledVector(ax, n); ax.multiplyScalar(c).addScaledVector(_tkF, -n);
}
const _tkf0 = new THREE.Vector3(), _tka0 = new THREE.Vector3();
function gripHand(B, sd, P, axis, fing, kf, pole) {
  const H = B[sd + 'Hand'];
  if (!B[sd + 'HandPinky1'] || !B[sd + 'HandIndex1'] || !B[sd + 'HandMiddle3']) return;
  _ggpole.copy(pole);
  const tk = !TEKUBI0 && globalThis.__apx?.tekubi !== 0;
  for (let it = 0; it < 2; it++) {
    const L = handFrame(B, sd, _ggf, _gga, _ggn);
    _ggta.copy(axis).negate();
    // 指の向き：前腕の向き（今の f）と望む向きを混ぜ、柄に直角へ
    _ggtf.copy(fing).lerp(_ggf, kf);
    _ggtf.addScaledVector(_ggta, -_ggtf.dot(_ggta));
    if (_ggtf.lengthSq() < 1e-6) return;
    _ggtf.normalize();
    if (tk) { if (it === 0) { tekubi(B, sd, P, _ggtf, _ggta, _ggpole, L, B.gripOff); _tkf0.copy(_ggtf); _tka0.copy(_ggta); } else { _ggtf.copy(_tkf0); _ggta.copy(_tka0); } }
    _ggtn.crossVectors(_ggtf, _ggta).multiplyScalar(_ggs);
    _ggm0.makeBasis(_ggf, _gga, _ggn).transpose();
    _ggm1.makeBasis(_ggtf, _ggta, _ggtn).multiply(_ggm0);
    _ggq.setFromRotationMatrix(_ggm1);
    applyWorldRot(H, _ggq);
    if (it === 1) break;
    // 手のひらの真ん中（指の付け根の少し手前、手のひらの側へ柄の太さだけ）が柄の点に来るよう、手首を動かす
    const go = B.gripOff;   // 12/16 夜：具足の武将の拳（K705 の手を握りへ曲げた形・k705_bushou.js curlInv）は指の輪が手のひらより前にある。その輪に柄を通す
    _ggp.copy(_ggw).addScaledVector(_ggtf, L * (0.8 + (go ? go.f : 0))).addScaledVector(_ggtn, L * (0.3 + (go ? go.n : 0)));
    _ggp.subVectors(P, _ggp).add(_ggw);
    ik2(B[sd + 'Arm'], B[sd + 'ForeArm'], H, _ggp, _ggpole);
  }
}

// 弓の手（u.hand）：引く間は顔の前、終われば脇へ戻す
function bowHold(h, dt) {
  const u = h.u, hd = u.hand;
  if (!h.bow0) h.bow0 = { x: hd.position.x, y: hd.position.y, z: hd.position.z };
  const drawing = u.atk && u.atk.ranged;
  const want = drawing ? 1 - clamp01(u.atk.t / Math.max(0.2, u.windup || 0.5)) : 0;
  // 構えて打ち起こし（手を上げる）→ 引き分け（弦を引く）
  h.bowUp = (h.bowUp || 0) + ((drawing ? 1 : 0) - (h.bowUp || 0)) * Math.min(1, dt * (drawing ? 6 : 3));
  h.bowK = (h.bowK || 0) + (want * h.bowUp - (h.bowK || 0)) * Math.min(1, dt * 10);
  if (!drawing && h.bowUp < 0.01 && !h.bowMoved) return;
  const k = h.bowUp, o = h.bow0;
  hd.position.set(o.x + (-0.02 - o.x) * k, o.y + (1.45 - o.y) * k, o.z + (0.5 - o.z) * k);
  hd.rotation.z = 0.12 * k;
  h.bowMoved = k > 0.01;
}

export { fpReach, fpLift, _ggw, handFrame, gripHand, bowHold, TEKUBI0, TK_MAGEC };
