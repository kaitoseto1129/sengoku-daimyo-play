import * as THREE from 'three';
// 12/19 F66（1.11「旗竿が手から浮く」・九つの家の全戦の数え）：隊旗（battle.js attachStd）は旗持ちの体の根の横（0.34m）に立つだけで、手が竿に届かず
//   近い旗持ちの手と竿の芯が 0.11〜0.6m 離れていた（伊達 相馬 738 回に 612 回）。腕を動かし終えた所で、竿の傾きはそのまま、空いた手（得物を持つ手の逆）の高さで竿の芯が手のひらを通るように
//   竿の根の置き場（x・z）だけを寄せる（形・色・大きさ・兵の体は変えない）。既定は切（?f66std=1 で入れる）
//   呼ぶ所は二つ：humans_animate.js（腕を動かし終えた所）と battle.js（隊旗の傾き・振り〔下知の振り・dip〕を付けた後。腕を動かすのが一コマおきの兵でも、傾きの変わったコマで外れない）
export const F66_STD = typeof location !== 'undefined' && /[?&]f66std=1\b/.test(location.search);
// 馬印・手持ちの幟の竿を右の拳へ寄せる（humans_animate.js の F12 の寄せと同じ形）。既定は切（?f66uma=1 で入れる）
export const F66_UMA = typeof location !== 'undefined' && /[?&]f66uma=1\b/.test(location.search);
const _f66H = new THREE.Vector3(), _f66M = new THREE.Vector3(), _f66D = new THREE.Vector3();
export function f66Std(u, B, w) {
  let s = u._f66s;
  if (!s || s.parent !== u.mesh || s.userData.carrier !== u) { s = u._f66s = u.mesh && u.mesh.children.find((c) => c.userData && c.userData.std && c.userData.carrier === u) || null; if (!s) return; }
  const d = s.userData.std; if (!d || d.down || !s.visible) return;
  if (d.x0 == null) { d.x0 = s.position.x; d.z0 = s.position.z; }
  const busy = u.wpn && u.wpn.visible !== false && w && w !== 'none' && u.hand && u.wpn.parent === u.hand;
  const free = busy ? (w === 'bow' ? 'Right' : 'Left') : 'Right';
  s.parent.updateWorldMatrix(true, false); s.updateMatrix(); const e = s.matrix.elements; _f66D.set(e[4], e[5], e[6]); if (_f66D.y < 0.2) return;
  const sc = Math.abs(s.parent.scale.x) || 1;
  // 空いた手を先に、届かなければ（0.8m より遠い）もう一方の手へ
  for (const sd of [free, free === 'Right' ? 'Left' : 'Right']) {
    const Hb = B[sd + 'Hand'], Mb = B[sd + 'HandMiddle1']; if (!Hb) continue;
    Hb.getWorldPosition(_f66H); if (Mb) _f66H.lerp(Mb.getWorldPosition(_f66M), 0.8);
    s.parent.worldToLocal(_f66H);
    const t = (_f66H.y - s.position.y) / _f66D.y, x = _f66H.x - _f66D.x * t, z = _f66H.z - _f66D.z * t;
    if (Math.hypot(x - d.x0, z - d.z0) * sc > 0.8) continue;
    s.position.x = x; s.position.z = z; s.updateMatrix(); s.matrixWorldNeedsUpdate = true; return;
  }
  s.position.x = d.x0; s.position.z = d.z0;
}
