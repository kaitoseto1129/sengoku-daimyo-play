import * as THREE from 'three';
import { f94yOn } from './f94_yari.js';
// 12/28 F94（K1226g kaito「槍が体を横に貫く」の残り・?f94yari=1 の中・既定は切・docs/specs/f94_yari_1227.md「胴」）：
//   九家の流しで、柄が持ち主の胴の芯（腰・胸・その間）の 9cm 内を通るコマが延べの 0.6% 残った（PC 40／6,410・iPhone 12／2,070・主に突き）。
//   根＝槍の束は骨を動かす前に兵の根から置かれ（army_anim.js poseSpear）、その後で録った体（突きで 20〜43 度前へ傾き握りの線へ踏み込む）が動く。
//     束の行列を留めているコマ（携帯の骨の間引き・gripHold）は、置く時の握りの直しも届かない。＝置く時には体の居所がまだ決まっていない。
//   一か所＝描く直前（骨が決まった後・units.js の f85TeDraw の後）。柄の線が胴の三点の 0.13m 内を通る時だけ、得物を右の掌の所を軸に少し回して胴の外を通す
//     （掌は柄の上のまま・回すのは最大 0.3rad・足りない分は 0 から滑らかに増える。胴の芯が掌のすぐ横の時だけ束を横へ最大 0.11m ずらす。三度まで量り直す）。一コマ限り：次のコマの初め（f85TeDraw の前）に、誰も書き直していなければ元へ戻す。
//   骨を動かさないコマ（遠めの兵は 1/12 秒おき）も、束は毎コマ動くので同じく量る（h.drove は見ない）。
//   形・色・当たり・振りの時刻は変えない。馬上・一人称の本人・倒れる途中は前のまま
const OWN_OFF = typeof location !== 'undefined' && /[?&]f94own=0(&|$)/.test(location.search);   // この回しだけ切る口（前後の比べ）
const R = 0.13, MAXA = 0.3;
const _O = new THREE.Vector3(), _D = new THREE.Vector3(), _P = new THREE.Vector3(), _M = new THREE.Vector3(), _C = new THREE.Vector3(), _X = new THREE.Vector3(), _E = new THREE.Vector3(), _N = new THREE.Vector3(), _Q = new THREE.Vector3();
const _h = new THREE.Vector3(), _s = new THREE.Vector3(), _mid = new THREE.Vector3(), _bestE = new THREE.Vector3();
const _acc = new THREE.Matrix4(), _step = new THREE.Matrix4(), _rot = new THREE.Matrix4(), _t1 = new THREE.Matrix4(), _t2 = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _qt = new THREE.Quaternion();
const KEEP = new WeakMap();   // 兵ごとの前のコマの回し（on＝回している・wp＝得物・auto＝自動だったか・m＝自動でなかった時の元の行列）。兵の形 UnitShape に字を足さない
// 骨の世界の所を、骨の人の根の親から local を掛け直して求める（携帯の骨の間引きのコマは骨の matrixWorld の控えが前の場所に残る＝それを軸にすると束を大きく振ってしまう）
const _wm = new THREE.Matrix4(), _chain = [];
function boneAt(h, bone, out) {
  _chain.length = 0; const top = h.root.parent;
  for (let q = bone; q && q !== top; q = q.parent) _chain.push(q);
  _wm.copy(top.matrixWorld);
  for (let i = _chain.length - 1; i >= 0; i--) { const q = _chain[i]; if (q.matrixAutoUpdate) q.updateMatrix(); _wm.multiply(q.matrix); }
  return out.setFromMatrixPosition(_wm);
}
export const F94O_STAT = { n: 0, fix: 0, near: 0, calls: 0 };
// 次のコマの初め：前のコマの回しを、行列が書き直されていなければ取り消す（f85TeDraw の取り消しより前に呼ぶ）
export function f94OwnRestore(army) {
  if (!army || !f94yOn()) return;
  const U = army.units;
  for (let i = 0, n = U.length; i < n; i++) {
    const u = U[i], k = KEEP.get(u); if (!k || !k.on) continue;
    k.on = false;
    // 動かしたのは得物そのもの（束の子）の行列だけ。自動へ戻せば、次に描く時に position／quaternion から作り直される（束の行列は触っていないので、留め・寄せの書き手と取り合わない）
    k.wp.matrixAutoUpdate = k.auto; if (k.auto) k.wp.updateMatrix(); else k.wp.matrix.copy(k.m); k.wp.matrixWorldNeedsUpdate = true;
  }
}
export function f94OwnDraw(army) {
  if (!army || OWN_OFF || !f94yOn() || (typeof window !== 'undefined' && window.__f94ownOff)) return;
  const U = army.units; F94O_STAT.calls++;
  for (let i = 0, n = U.length; i < n; i++) {
    const u = U[i], h = u.human, hd = u.hand, wp = u.wpn;
    if (!h || !hd || !wp || u.mounted || !u.alive || u.dying || !(u.camD < 46) || (u.wpnKind || u.lookWeapon) !== 'spear') continue;   // 46m：量りの幅（本人から 40m）を覆う
    if (!h.bones || !h.root || h.poseReady === false || h.poseHidden || h.root.visible === false || !hd.parent || wp.parent !== hd || wp.visible === false) continue;
    if (u.isPlayer && (u.fpk || 0) > 0.01) continue;
    const B = h.bones; if (!B.Hips || !B.Spine2 || !B.RightHand) continue;
    F94O_STAT.n++;
    const e = wp.matrixWorld.elements, ud = wp.userData;
    _O.set(e[12], e[13], e[14]); _D.set(e[8], e[9], e[10]); const sc = _D.length() || 1; _D.multiplyScalar(1 / sc);
    const t0 = (ud.butt ?? -1.25) * sc, t1 = (ud.tip ?? 2) * sc;
    h.root.parent.updateWorldMatrix(true, false);
    boneAt(h, B.Hips, _h);
    // 手早い見切り：腰が柄の線から 0.6m より遠ければ胴は通らない
    { const t = _C.copy(_h).sub(_O).dot(_D); if (_X.copy(_O).addScaledVector(_D, Math.max(t0, Math.min(t1, t))).distanceToSquared(_h) > 0.36) continue; }
    boneAt(h, B.Spine2, _s); _mid.copy(_h).lerp(_s, 0.5);
    boneAt(h, B.RightHand, _P); if (B.RightHandMiddle1) _P.lerp(boneAt(h, B.RightHandMiddle1, _M), 0.8);
    // 掌が柄から 0.3m より離れている（握っていないコマ）は、掌を軸に回さない（横ずらしだけ）
    const grip = (() => { const t = _C.copy(_P).sub(_O).dot(_D); return _X.copy(_O).addScaledVector(_D, t).distanceToSquared(_P) < 0.09; })();
    // 三度まで：一番近い胴の点から離す→柄の線を直した所で量り直す（腰から離すと胸に寄る事がある）。足した動きは _acc に重ねる
    let did = 0, tr = 0; _acc.identity();
    for (let it = 0; it < 3; it++) {
      let need = 0, bt = 0;
      for (let k = 0; k < 3; k++) {
        const C = k === 0 ? _h : k === 1 ? _s : _mid;
        const t = _C.copy(C).sub(_O).dot(_D); if (t <= t0 || t >= t1) continue;
        _X.copy(_O).addScaledVector(_D, t); _E.copy(C).sub(_X); const d = _E.length();
        if (d < R && R - d > need) { need = R - d; bt = t; if (d > 1e-4) _bestE.copy(_E).multiplyScalar(1 / d); else _bestE.set(_D.z, 0, -_D.x).normalize(); }
      }
      if (!(need > 0)) break;
      if (!it) F94O_STAT.near++;
      // 胴から離れる向き m＝−ê（柄に直角な成分）
      _E.copy(_bestE).multiplyScalar(-1); _E.addScaledVector(_D, -_E.dot(_D)); if (_E.lengthSq() < 1e-6) break; _E.normalize();
      const sp = _C.copy(_P).sub(_O).dot(_D), s = bt - sp;
      if (Math.abs(s) < 0.25 || !grip) {
        // 胴の芯が掌のすぐ横（体が握りの上へ踏み込んだコマ）：回しでは離せない＝束を横へ足りない分だけずらす（最大 0.11m＝胴の芯から 9cm は必ず離れ、掌と柄の離れは 0.18m の内）
        const nt = Math.min(need, 0.11 - tr); if (nt <= 0) break; tr += nt;   // 横ずらしは三度合わせて 0.11m まで（掌と柄の離れを 0.2m の内に保つ）
        _step.makeTranslation(_E.x * nt, _E.y * nt, _E.z * nt);   // 12/30：この一行が上の注の後ろに続いて効いておらず、前の兵の回しをそのまま掛けていた
      } else {
        // 軸 n＝d×m を右の掌の所（柄の線の上へ落とした点）に通して φ 回すと、掌から s の所が φ·s·m 動く（掌は柄の上のまま）
        _Q.copy(_O).addScaledVector(_D, sp); _N.crossVectors(_D, _E).normalize();
        _qt.setFromAxisAngle(_N, Math.max(-MAXA, Math.min(MAXA, need / s))); _rot.makeRotationFromQuaternion(_qt);
        _step.makeTranslation(_Q.x, _Q.y, _Q.z).multiply(_rot).multiply(_t2.makeTranslation(-_Q.x, -_Q.y, -_Q.z));
      }
      _acc.premultiply(_step); _O.applyMatrix4(_step); _D.transformDirection(_step); did++;
    }
    if (!did) continue;
    // 束（u.hand）の行列は留め（gripHold）・寄せ（F12・F85）が同じコマに書くので触らない。得物そのもの（束の子）の行列だけを動かす
    const wasAuto = wp.matrixAutoUpdate; if (wasAuto) wp.updateMatrix();
    let k = KEEP.get(u); if (!k) KEEP.set(u, k = { on: false, wp: null, auto: true, m: new THREE.Matrix4() });   // 12/30：入れ物は兵に一度だけ作り、毎コマ使い回す
    k.on = true; k.wp = wp; k.auto = wasAuto; if (!wasAuto) k.m.copy(wp.matrix);
    _t1.multiplyMatrices(_acc, wp.matrixWorld);            // 動かした後の得物の世界の行列
    _inv.copy(hd.matrixWorld).invert(); wp.matrix.multiplyMatrices(_inv, _t1);
    wp.matrixAutoUpdate = false; wp.matrixWorldNeedsUpdate = true; wp.updateMatrixWorld(true);
    F94O_STAT.fix++;
  }
}
