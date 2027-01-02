// 12/30 kaito「市販のモーションデータを買おう」：買った二人組の組討ち（?mcgt=1・Fab「Grab & Throw Takedown」）の間、腕は録りのまま（掴む・投げる）にする。
//   刀は握っている手の骨に付いて行かせる：組討ちに入った時の、手の骨から見た得物の位置と向きを覚え（K.wq・K.wo）、終わりまでそのまま保つ。腕の IK（armsPose）は呼ばない。
//   長い得物（槍・鉄砲・弓）は組み付く時に足もとへ落としてある（army_think.js kumiStart）ので、ここでは触らない
import * as THREE from 'three';
const _r = new THREE.Vector3(), _c = new THREE.Vector3(), _p0 = new THREE.Vector3(), _s0 = new THREE.Vector3();
const _q0 = new THREE.Quaternion(), _q1 = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _m = new THREE.Matrix4(), _mi = new THREE.Matrix4();
export function mcHandCarry(h, B, u) {
  const hd = u.hand, par = hd && hd.parent, K = u.kumi789, bone = B.RightHand;
  if (!par || !bone || !K) return false;
  if (u.wpn.parent !== hd) return true;
  bone.getWorldPosition(_r); bone.getWorldQuaternion(_q1);
  par.updateWorldMatrix(true, false);
  if (!K.wq) {
    if (hd.matrixAutoUpdate) hd.updateMatrix();
    _m.multiplyMatrices(par.matrixWorld, hd.matrix).decompose(_p0, _q0, _s0);
    _pq.copy(_q1).invert();
    K.wq = _pq.clone().multiply(_q0); K.wo = _p0.clone().sub(_r).applyQuaternion(_pq);
    if (K.wo.length() > 0.35) K.wo.setLength(0.35);   // 手から遠い所に置かれていた得物は、手の近くへ寄せる
  }
  _q0.copy(_q1).multiply(K.wq); _c.copy(K.wo).applyQuaternion(_q1).add(_r);
  _mi.copy(par.matrixWorld).invert();
  hd.position.copy(_c).applyMatrix4(_mi);
  par.getWorldQuaternion(_pq).invert(); hd.quaternion.copy(_pq.multiply(_q0));
  hd.updateMatrix(); hd.updateWorldMatrix(false, true);
  return true;
}
