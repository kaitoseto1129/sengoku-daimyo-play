// 人の処理：骨の姿勢。外部向けの入口は humans.js。
import * as THREE from 'three';
import { m0, m1, q0, v0, v1, v2, v3, SRC } from './humans_shared.js';
import { mulMW, F18F64, f64 } from './mat_mul.js';

const _wq = new THREE.Quaternion();
function rotWorld(bone, axis, ang) {
  if (!ang) return;
  _wq.setFromAxisAngle(axis, ang);
  applyWorldRot(bone, _wq);
}
const _K1212WR = !(typeof location !== 'undefined' && /[?&]k1212wr=0(&|$)/.test(location.search));
const _cm = new THREE.Matrix4();
if (F18F64) f64(_cm);   // 12/12 F18：骨を回す一時の行列も Float64Array（?f18f64=1・既定は切）
// q0 ＝ L⁻¹·R(q)·L の回り（L＝pe の左上の三×三）。L の行列式が 0 の時は false（前の道へ）
function conjRot3(pe, q) {
  const l00 = pe[0], l10 = pe[1], l20 = pe[2], l01 = pe[4], l11 = pe[5], l21 = pe[6], l02 = pe[8], l12 = pe[9], l22 = pe[10];
  const c00 = l11 * l22 - l12 * l21, c01 = l02 * l21 - l01 * l22, c02 = l01 * l12 - l02 * l11;
  const det = l00 * c00 + l10 * c01 + l20 * c02;
  if (!det || !isFinite(det)) return false;
  const id = 1 / det;
  const i00 = c00 * id, i01 = c01 * id, i02 = c02 * id;
  const i10 = (l12 * l20 - l10 * l22) * id, i11 = (l00 * l22 - l02 * l20) * id, i12 = (l02 * l10 - l00 * l12) * id;
  const i20 = (l10 * l21 - l11 * l20) * id, i21 = (l01 * l20 - l00 * l21) * id, i22 = (l00 * l11 - l01 * l10) * id;
  const x = q.x, y = q.y, z = q.z, w = q.w, x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  const r00 = 1 - (yy + zz), r01 = xy - wz, r02 = xz + wy;
  const r10 = xy + wz, r11 = 1 - (xx + zz), r12 = yz - wx;
  const r20 = xz - wy, r21 = yz + wx, r22 = 1 - (xx + yy);
  // A ＝ R·L
  const a00 = r00 * l00 + r01 * l10 + r02 * l20, a01 = r00 * l01 + r01 * l11 + r02 * l21, a02 = r00 * l02 + r01 * l12 + r02 * l22;
  const a10 = r10 * l00 + r11 * l10 + r12 * l20, a11 = r10 * l01 + r11 * l11 + r12 * l21, a12 = r10 * l02 + r11 * l12 + r12 * l22;
  const a20 = r20 * l00 + r21 * l10 + r22 * l20, a21 = r20 * l01 + r21 * l11 + r22 * l21, a22 = r20 * l02 + r21 * l12 + r22 * l22;
  const te = _cm.elements;   // setFromRotationMatrix が読むのは左上の三×三だけ
  te[0] = i00 * a00 + i01 * a10 + i02 * a20; te[4] = i00 * a01 + i01 * a11 + i02 * a21; te[8] = i00 * a02 + i01 * a12 + i02 * a22;
  te[1] = i10 * a00 + i11 * a10 + i12 * a20; te[5] = i10 * a01 + i11 * a11 + i12 * a21; te[9] = i10 * a02 + i11 * a12 + i12 * a22;
  te[2] = i20 * a00 + i21 * a10 + i22 * a20; te[6] = i20 * a01 + i21 * a11 + i22 * a21; te[10] = i20 * a02 + i21 * a12 + i22 * a22;
  q0.setFromRotationMatrix(_cm);
  return true;
}
// 世界での回転を骨に掛ける。親に鏡（前後を返した）が入っていても正しく回るよう、行列で挟む
// 親の行列だけを新しくしてから回し、その骨の行列だけを直す（子の骨は、使う時に親から辿って直す）
function applyWorldRot(bone, q) {
  bone.parent.updateWorldMatrix(true, false);
  const P = bone.parent.matrixWorld;
  // 12/12 クラウドか（重さ）：回りの向きに要るのは P⁻¹·R·P の左上の三×三だけ（＝L⁻¹·R·L・L は P の三×三）。
  //   四×四の逆と掛け算二つをやめ、三×三だけで同じ値を出す（鏡・大きさ違いも同じ式）。?k1212wr=0 で前の通り
  if (!(_K1212WR && conjRot3(P.elements, q))) {
    // 11/16 K314：掛け算は一つの形の関数で（mat_mul.js。左が出力と同じでも正しい）。計算は前と同じ P⁻¹·R·P
    mulMW(mulMW(m0.copy(P).invert(), m0, m1.makeRotationFromQuaternion(q)), m0, P);
    q0.setFromRotationMatrix(m0);
  }
  bone.quaternion.premultiply(q0);
  bone.updateMatrix();
  mulMW(bone.matrixWorld, P, bone.matrix);
  bone._wst = ++globalThis.__f18wst;   // 12/05 F18：世界の行列を直した印（humans_animate.js の ?f18ik）
}
// 骨の向きを変えて、その子の関節を狙いの点へ向ける（世界の座標）
function aimBone(bone, childPos, target) {
  bone.getWorldPosition(v0);
  v1.copy(childPos).sub(v0).normalize();
  v2.copy(target).sub(v0).normalize();
  if (v1.lengthSq() < 1e-8 || v2.lengthSq() < 1e-8) return;
  _wq.setFromUnitVectors(v1, v2);
  applyWorldRot(bone, _wq);
}
// 二つの骨の腕（肩・肘・手首）で手首を狙いの点へ。pole は肘を向ける向き
const _S = new THREE.Vector3();
const _E = new THREE.Vector3();
const _W = new THREE.Vector3();
const _T = new THREE.Vector3();
const _P = new THREE.Vector3();
const _E2 = new THREE.Vector3();
function ik2(upper, lower, hand, target, pole) {
  upper.getWorldPosition(_S); lower.getWorldPosition(_E); hand.getWorldPosition(_W);
  const a = _S.distanceTo(_E), b = _E.distanceTo(_W);
  _T.copy(target);
  let d = _T.distanceTo(_S);
  const maxD = (a + b) * 0.999;
  if (d > maxD) { _T.sub(_S).setLength(maxD).add(_S); d = maxD; }
  d = Math.max(d, Math.abs(a - b) + 0.01);
  // 肘の位置：肩から狙いへの線の上で、肘の出る向き（pole）へ
  const cosA = (a * a + d * d - b * b) / (2 * a * d);
  const ang = Math.acos(Math.min(1, Math.max(-1, cosA)));
  const dir = v3.copy(_T).sub(_S).normalize();
  _P.copy(pole).sub(v0.copy(dir).multiplyScalar(pole.dot(dir))).normalize();
  _E2.copy(_S).add(v1.copy(dir).multiplyScalar(Math.cos(ang) * a)).add(v2.copy(_P).multiplyScalar(Math.sin(ang) * a));
  aimBone(upper, _E, _E2);
  lower.getWorldPosition(_E); hand.getWorldPosition(_W);
  aimBone(lower, _W, _T);
}

const _up = new THREE.Vector3(0, 1, 0);
const _right = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _tgt = new THREE.Vector3();
const _tgt2 = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _dir = new THREE.Vector3();
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
// 一人ぶんの動き：速さで立つ・歩く・走るを混ぜ、その上に構え・突き・受け・よろめき・倒れる・鉄砲・弓・待つ間のしぐさを骨に重ねる
// fine：近い人（草摺の揺れ）。arms：腕を武器に合わせる
// 手首・肘の捻りを分ける（下の spreadTwist）
const _twA = new THREE.Vector3();
const _twD = new THREE.Quaternion();
const _twT = new THREE.Quaternion();
const _twI = new THREE.Quaternion();
// 骨の、立ち姿からのねじれ（その骨の向き＝親から見た位置の軸まわり）を out に。小さい（約 11 度まで）時は false
function twistOf(bone, R0, out) {
  _twA.copy(bone.position).normalize();
  _twD.copy(R0.quaternion).invert().premultiply(bone.quaternion);
  const d = _twD.x * _twA.x + _twD.y * _twA.y + _twD.z * _twA.z;
  out.set(_twA.x * d, _twA.y * d, _twA.z * d, _twD.w);
  const l = Math.hypot(out.x, out.y, out.z, out.w);
  if (l < 1e-6) { out.identity(); return false; }
  out.x /= l; out.y /= l; out.z /= l; out.w /= l;
  if (out.w < 0) { out.x = -out.x; out.y = -out.y; out.z = -out.z; out.w = -out.w; }
  return out.w <= 0.995;
}
// 捻りの骨（tools/mhbody.mjs：二の腕と前腕の中ほど。皮の先の半分が付く）がある体：
//   手の捻り（前腕から見て）の半分を前腕の中ほどへ、前腕の捻り（二の腕から見て。腕を狙いへ向けた時に出る）の半分を二の腕の中ほどへ。
//   骨の向き・手の位置は変えず、皮だけが肘から手首まで少しずつ捻れる（本物の前腕の、橈骨が尺骨の上を回る捻れ）
function spreadTwist(B, sd) {
  const T = SRC.template && SRC.template.bones;
  if (!T) return;
  const H = B[sd + 'Hand'], F = B[sd + 'ForeArm'], FT = B[sd + 'ForeArmTwist'], AT = B[sd + 'ArmTwist'];
  if (!H || !F) return;
  if (FT && AT && T[sd + 'Hand'] && T[sd + 'ForeArm']) {
    twistOf(H, T[sd + 'Hand'], _twT); FT.quaternion.copy(_twI).slerp(_twT, 0.5);
    twistOf(F, T[sd + 'ForeArm'], _twT); AT.quaternion.copy(_twI).slerp(_twT, 0.5);
    FT.updateMatrix(); AT.updateMatrix();
    return;
  }
  // 捻りの骨の無い体（見本の体）：手の捻りの半分を前腕の骨へ移す（前腕の骨は録った動き（mixer）が毎コマ置き直すので、積み重ならない）
  const R0 = T[sd + 'Hand'];
  if (!R0 || !twistOf(H, R0, _twT)) return;
  _twT.slerp(_twI, 0.5);
  F.quaternion.multiply(_twT);
  H.quaternion.premultiply(_twT.invert());
  F.updateMatrix(); H.updateMatrix();
}

export { rotWorld, applyWorldRot, aimBone, _T, _P, ik2, _up, _right, _fwd, _tgt, _tgt2, _pole, _dir, clamp01, ease, spreadTwist };
