// 12/27 クラウド F95（文句の束3「骸の並び」(b)・?f95mukuro=1・既定は切）：亡骸の終わりの姿を型ごとに三つ（今の姿＋二つ）に散らす。
//   同じ倒れの型の亡骸が同じ形で何十も並ぶのを止める。どの姿かは倒れ始めに兵の番号で決め（D.f95v＝0・1・2）、途中で替えない。
//   角の表は Blender（tools/f95_mukuro.py）が K697 の骨で確かめて書いた f95_mukuro_kaku.js。上腕・腿・頭を、付け根を通る地面に立てた軸の周りに開くだけ
//   （＝手首・足首の高さは変わらない。宙に立たない・沈まない）。倒れの終わりの 0.8 秒で今の姿から滑らかに開く。
//   骨の人（humans_animate.js の終わり）も束（crowd_vat.js の倒れの焼きの後ろに足す二行）も、この同じ一か所を通る。
import * as THREE from 'three';
import { F95M_KAKU } from './f95_mukuro_kaku.js';
export const F95M_T1 = 1.3, F95M_T2 = 2.1;   // 倒れの秒（DEATH_END 2.2 の内）
const LIMB = [['LeftArm', 'LeftForeArm'], ['RightArm', 'RightForeArm'], ['LeftUpLeg', 'LeftLeg'], ['RightUpLeg', 'RightLeg'], ['Head', null]];
const DEG = Math.PI / 180, _qP = new THREE.Quaternion(), _qY = new THREE.Quaternion(), _qI = new THREE.Quaternion(), _Y = new THREE.Vector3(0, 1, 0);
const _a = new THREE.Vector3(), _d = new THREE.Vector3(), _j = new THREE.Vector3(), _c = new THREE.Vector3(), _p = new THREE.Vector3();
export function f95mW(t) { const k = Math.min(1, Math.max(0, ((t || 0) - F95M_T1) / (F95M_T2 - F95M_T1))); return k * k * (3 - 2 * k); }
// 倒れ始めに決める（兵の番号から。三つに一つは今の姿のまま）
export function f95mPick(u) { const s = Math.sin(((+u.id || 0) + 1) * 12.9898) * 43758.5453; return Math.floor((s - Math.floor(s)) * 3) % 3; }
// 外の向き（+1／-1）：正の角で骨の先（肘・膝）が体の線（腰→首）から離れる向き。体が寝ていなければ null
function sides(B) {
  if (!B.Hips || !B.Neck) return null;
  B.Hips.getWorldPosition(_a); B.Neck.getWorldPosition(_d).sub(_a); _d.y = 0; let L = _d.length();
  if (L < 0.3 && B.Head) { B.Head.getWorldPosition(_d).sub(_a); _d.y = 0; L = _d.length(); if (L < 0.22) return null; }   /* 丸まって崩れた体は腰→頭で測る */
  else if (L < 0.3) return null;
  _d.multiplyScalar(1 / L);
  const sg = {};
  for (const [nm, ch] of LIMB) { const bn = B[nm]; if (!bn) continue; if (!ch || !B[ch]) { sg[nm] = 1; continue; }
    bn.getWorldPosition(_j); B[ch].getWorldPosition(_c);
    _p.copy(_c).sub(_a); _p.y = 0; _p.addScaledVector(_d, -_p.dot(_d));
    if (_p.lengthSq() < 0.0009) { _p.copy(_j).sub(_a); _p.y = 0; _p.addScaledVector(_d, -_p.dot(_d)); }
    const vx = _c.x - _j.x, vz = _c.z - _j.z; sg[nm] = vz * _p.x - vx * _p.z >= 0 ? 1 : -1; }
  return sg;
}
const fresh = (c) => { c.updateWorldMatrix(true, false); };
function turn(bn, rad) { bn.parent.getWorldQuaternion(_qP); _qY.setFromAxisAngle(_Y, rad); _qI.copy(_qP).invert(); bn.quaternion.premultiply(_qP).premultiply(_qY).premultiply(_qI); bn.updateMatrix(); }   /* 骨の行列は自動で作り直されない（humans_animate と同じく回したら updateMatrix） */
// 骨を全部動かし終えた後に呼ぶ（倒れた徒の人だけ）。前のコマに当てた分を覚え、骨が作り直されていれば当て直す（重ね掛けしない）
export function f95Mukuro(h, B, u) {
  const D = u.death, K = F95M_KAKU[(D.f95v | 0) - 1]; if (!K) return;
  const S = h.f95m && h.f95m.D === D ? h.f95m : (h.f95m = { D, q: {}, r: {}, sg: null, t0: 0 });
  if ((D.t || 0) < F95M_T1) return;
  // 体が寝てから外の向きを測る（膝から崩れる倒れは寝るのが遅い）。測れたコマから開き始める
  if (!S.sg) { S.sg = sides(B); if (S.sg) S.t0 = Math.max(F95M_T1, D.t || 0); }
  if (!S.sg || D.f95dry) return;
  const w = S.t0 > F95M_T1 ? ((k) => k * k * (3 - 2 * k))(Math.min(1, Math.max(0, (D.t - S.t0) / Math.max(0.2, F95M_T2 - S.t0)))) : f95mW(D.t);
  let any = false;
  for (const [nm] of LIMB) { const bn = B[nm]; if (!bn || !bn.parent) continue;
    const q = S.q[nm], cur = q && q.x === bn.quaternion.x && q.y === bn.quaternion.y && q.z === bn.quaternion.z && q.w === bn.quaternion.w ? S.r[nm] : 0;
    const tgt = K[nm] * S.sg[nm] * w * DEG;
    if (Math.abs(tgt - cur) > 1e-5) { turn(bn, tgt - cur); bn.traverse(fresh); any = true; }   /* 回した骨から先の世界の行列をこの場で直す（束の焼きは描く前の更新を通らずに骨を読む） */
    (q || (S.q[nm] = new THREE.Quaternion())).copy(bn.quaternion); S.r[nm] = tgt; }
  return any;   // true＝骨を回した（呼ぶ側が描く骨へ写し直す）
}
// 焼きの後、当てた分を戻す（束を焼く借りの人が次の動きへ持ち越さない）
export function f95MukuroUndo(h, B) { const S = h.f95m; if (!S) return; for (const [nm] of LIMB) { const bn = B[nm], q = S.q[nm]; if (bn && q && S.r[nm] && q.x === bn.quaternion.x && q.y === bn.quaternion.y && q.z === bn.quaternion.z && q.w === bn.quaternion.w) turn(bn, -S.r[nm]); } h.f95m = null; }
