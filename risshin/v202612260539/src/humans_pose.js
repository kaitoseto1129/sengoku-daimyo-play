// 人の処理：骨の姿勢。外部向けの入口は humans.js。
import * as THREE from 'three';
import { m0, m1, q0, v0, v1, v2, v3, SRC } from './humans_shared.js';
import { mulMW, F18F64, f64, F63BONE, composeMul, F63ONCE, ONCE } from './mat_mul.js';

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
// 12/18 K365 F41（重さ e09 松川・込みの上位＝馬の尾・鬣の rotWorld の連なりで、骨ごとに親を根元まで辿り直していた）：
//   chainBegin〜chainEnd の間（呼ぶ側が rotWorld だけを続ける所＝尾・鬣・息の首）は、すぐ前に回した骨（LAST）か、その時に辿った親（LASTP）を親に持つ骨なら、
//   親の世界の行列はもう正しい（LAST はその場で掛け直し済み・LASTP は子を回しただけで変わらない）ので辿りを省く。掛ける値は同じ。?f41bone=1 で入（既定は切）
//   ?f41bonechk=1 で省いた時も辿り、親の行列の十六の数が一つでも違えば __f41bone.bad を数える（照らし）
let F41BONE = typeof location !== 'undefined' && /[?&]f41bone=1(&|$)/.test(location.search);
export function __f41boneSet(v) { const was = F41BONE; F41BONE = !!v; return was; }   // 確かめ用（同じ頁で切と入を交互に測る）
const F41CHK = typeof location !== 'undefined' && /[?&]f41bonechk=1(&|$)/.test(location.search);
const F41S = { skip: 0, walk: 0, bad: 0, chk: 0, msOn: 0, msOff: 0, nOn: 0, nOff: 0, outOn: 0, outOff: 0 };
const F41T = typeof location !== 'undefined' && /[?&]f41bonet=1(&|$)/.test(location.search);   // 照らし：applyWorldRot の時間を旗ごとに足す
if (typeof window !== 'undefined') window.__f41bone = F41S;
// 区間の中で世界の行列が正しいと分かっている骨の表（VALID）：辿った親と回した骨を入れ、骨を回したらその子孫を表から外す（兄弟・先祖は変わらない）。
//   すぐ前の骨だけでなく、左右の腿のように兄弟を交互に回す所も省ける。区間の中は rotWorld だけ（ほかの書き替えを挟まない）
let CHAIN = 0, VN = 0;
// 12/26 クラウド F63（?f63bone2=1・既定は切・姿は同じ）：骨の人の一コマの姿（humans_animate.js driveHuman0）の、rotWorld だけが続く所（踏ん張り・向きの遅れ・倒れ・這う・担ぐ）にも
//   F41 の区間（chainBegin〜chainEnd・site 8〜14）を張り、同じ骨の親の世界の行列を回すたびに根元まで辿り直すのを省く（掛ける値は同じ・?f41bonechk=1 で照らせる）
export const F63BONE2 = typeof location !== 'undefined' && /[?&]f63bone2=1(&|$)/.test(location.search);
const VALID = new Array(24).fill(null);
const _f41e = new Float64Array(16);
let INR = 0, ABX = 0, HALF = 0, ABR = 0x9e3779b9 | 0;   // 照らし（?f41bonet=1）：区間ごとに切と入を交互にし、区間の中の呼びの時間だけを足す
// 12/19 F41（箕作の逆転）：区間の場所（site）ごとに省けた割合を数え、四割未満の場所は表を使わず元の道へ（表の手間が省きを上回る）。
//   元の道に戻した場所も六十四回に一度は表で量り直す（戦の場面が替われば戻る）。二百五十六回ごとに数え直す。?f41bonead=0 で目安なし（いつも表）
const F41AD = !(typeof location !== 'undefined' && /[?&]f41bonead=0(&|$)/.test(location.search));
const S_DONE = new Uint8Array(16), S_SK = new Uint32Array(16), S_WK = new Uint32Array(16), S_OFF = new Uint8Array(16), S_PR = new Uint8Array(16);
let CS = 0;
export function chainBegin(site = 0) {
  if (F41T) { INR = 1; ABR ^= ABR << 13; ABR ^= ABR >>> 17; ABR ^= ABR << 5; ABX = ABR & 1; HALF = ABX; if (!ABX) return; }   // 切／入は自前の乱数で選ぶ（交互だと区間の並びに偏る・遊びの乱数は使わない）
  if (!(F41BONE || F41T || F63BONE2)) return;
  if (F41AD && S_OFF[site] && ((S_PR[site] = (S_PR[site] + 1) & 63) !== 0)) return;
  CHAIN = 1; VN = 0; CS = site;
}
export function chainEnd() {
  INR = 0; HALF = 0;
  if (CHAIN) {
    CHAIN = 0; for (let i = 0; i < VN; i++) VALID[i] = null; VN = 0;
    const n = S_SK[CS] + S_WK[CS]; if (n >= (S_DONE[CS] ? 256 : 64)) { S_DONE[CS] = 1; S_OFF[CS] = S_SK[CS] < n * 0.4 ? 1 : 0; S_SK[CS] = S_WK[CS] = 0; }
  }
}
export function __f41boneSites() { return { off: [...S_OFF.slice(0, 8)] }; }   // 確かめ用
function vHas(o) { for (let i = 0; i < VN; i++) if (VALID[i] === o) return true; return false; }
// 12/26 クラウド F72（重さ k06 関ヶ原・?f72vd=1・既定は切・答えは同じ）：vDropUnder は表の一つ一つについて根元まで親を辿り、回した骨 b の子孫かを見ていた
//   （k06 30〜120 秒・CPU 4 倍落としで一歩 0.57ms）。表に入れる時に根元からの深さを覚え、b より深い物だけを「深さの差の段だけ」上って b と比べる（b の子孫なら必ずその段に b がいる）。
//   区間の中は骨の親子を付け替えないので深さは変わらない。外す物・残す物と並びは前と同じ。?f72vdchk=1 で前の辿りと照らし、違えば __f72vd.bad を数える
const F72VD = typeof location !== 'undefined' && /[?&]f72vd=1(&|$)/.test(location.search);
const F72VDCHK = typeof location !== 'undefined' && /[?&]f72vdchk=1(&|$)/.test(location.search);
const F72VS = { n: 0, chk: 0, bad: 0 };
if (typeof window !== 'undefined') window.__f72vd = F72VS;
const VD = new Int32Array(24);
function depthOf(o) { let d = 0; for (let n = o.parent; n; n = n.parent) d++; return d; }
function vAdd(o) { if (vHas(o)) return; if (VN < VALID.length) { if (F72VD) VD[VN] = depthOf(o); VALID[VN++] = o; } }
function underOld(o, b) { let n = o.parent; while (n) { if (n === b) return true; n = n.parent; } return false; }
function vDropUnder(b) {   // b の子孫（b 自身は残す）を外す
  if (F72VD) {
    F72VS.n++;
    const db = depthOf(b); let w = 0;
    for (let i = 0; i < VN; i++) {
      const o = VALID[i], k = VD[i] - db; let under = false;
      if (k > 0) { let n = o; for (let j = 0; j < k; j++) n = n.parent; under = n === b; }
      if (F72VDCHK) { F72VS.chk++; if (under !== underOld(o, b)) F72VS.bad++; }
      if (!under) { VALID[w] = o; VD[w] = VD[i]; w++; }
    }
    for (let i = w; i < VN; i++) VALID[i] = null; VN = w;
    return;
  }
  let w = 0;
  for (let i = 0; i < VN; i++) { const o = VALID[i]; let n = o.parent, under = false; while (n) { if (n === b) { under = true; break; } n = n.parent; } if (!under) VALID[w++] = o; }
  for (let i = w; i < VN; i++) VALID[i] = null; VN = w;
}
function applyWorldRot(bone, q) {
  if (F41T && INR) { const t0 = performance.now(); applyWorldRot0(bone, q); const d = performance.now() - t0; if (d > 1) { if (HALF) F41S.outOn++; else F41S.outOff++; return; } if (HALF) { F41S.msOn += d; F41S.nOn++; } else { F41S.msOff += d; F41S.nOff++; } return; }   // 1ms を越えた一回（GC の止まりが入った等）は外れ値として数えるだけ（performance.now は 0.1ms 刻みなので、足した値は刻みの数え＝標本）
  applyWorldRot0(bone, q);
}
function applyWorldRot0(bone, q) {
  const par = bone.parent;
  if (CHAIN && vHas(par)) {
    F41S.skip++; S_SK[CS]++;
    if (F41CHK) { const e = par.matrixWorld.elements; for (let i = 0; i < 16; i++) _f41e[i] = e[i]; par.updateWorldMatrix(true, false); F41S.chk++; for (let i = 0; i < 16; i++) if (!Object.is(_f41e[i], e[i])) { F41S.bad++; break; } }
  } else { par.updateWorldMatrix(true, false); if (CHAIN) { F41S.walk++; S_WK[CS]++; vAdd(par); } }
  const P = par.matrixWorld;
  // 12/12 クラウドか（重さ）：回りの向きに要るのは P⁻¹·R·P の左上の三×三だけ（＝L⁻¹·R·L・L は P の三×三）。
  //   四×四の逆と掛け算二つをやめ、三×三だけで同じ値を出す（鏡・大きさ違いも同じ式）。?k1212wr=0 で前の通り
  if (!(_K1212WR && conjRot3(P.elements, q))) {
    // 11/16 K314：掛け算は一つの形の関数で（mat_mul.js。左が出力と同じでも正しい）。計算は前と同じ P⁻¹·R·P
    mulMW(mulMW(m0.copy(P).invert(), m0, m1.makeRotationFromQuaternion(q)), m0, P);
    q0.setFromRotationMatrix(m0);
  }
  bone.quaternion.premultiply(q0);
  if (F63BONE) composeMul(bone, P); else { bone.updateMatrix(); mulMW(bone.matrixWorld, P, bone.matrix); }   // 12/25 F63 ?f63bone：三つの呼びを一つに（式は同じ）
  if (F63ONCE && ONCE.stamp !== null) ONCE.stamp(bone);   // 12/25 F63 ?f63once：回した骨はその場で求め直した（上の親は辿り済み）＝直し済み
  bone._wst = ++globalThis.__f18wst;   // 12/05 F18：世界の行列を直した印（humans_animate.js の ?f18ik）
  if (CHAIN) { vDropUnder(bone); vAdd(bone); }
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
