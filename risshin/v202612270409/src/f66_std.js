import * as THREE from 'three';
// 12/19 F66（1.11「旗竿が手から浮く」・九つの家の全戦の数え）：隊旗（battle.js attachStd）は旗持ちの体の根の横（0.34m）に立つだけで、手が竿に届かず
//   近い旗持ちの手と竿の芯が 0.11〜0.6m 離れていた（伊達 相馬 738 回に 612 回）。腕を動かし終えた所で、竿の傾きはそのまま、空いた手（得物を持つ手の逆）の高さで竿の芯が手のひらを通るように
//   竿の根の置き場（x・z）だけを寄せる（形・色・大きさ・兵の体は変えない）。既定は切（?f66std=1 で入れる）
//   呼ぶ所は二つ：humans_animate.js（腕を動かし終えた所）と battle.js（隊旗の傾き・振り〔下知の振り・dip〕を付けた後。腕を動かすのが一コマおきの兵でも、傾きの変わったコマで外れない）
const F66_STD_Q = typeof location !== 'undefined' && /[?&]f66std=1\b/.test(location.search);
// 12/24：実行時の口（globalThis.__apx.f66std）も URL と OR（F60 の同じコマの前後の道具が切り替える）
export const f66StdOn = () => F66_STD_Q || !!(globalThis.__apx && globalThis.__apx.f66std);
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
  // 12/27 F58（?f66std の中・既定は切）：士気の下がった隊の旗（battle.js の d.low＝0.3・0.8・崩れて 1.3m）は竿を地へ沈めて下げるため、手へ寄せても竿の根が地面より 0.7〜1.0m 下に
  //   潜り、背へ差す姿では体の中を通った（PC 1600・野田 d08・手取川 u12 の 120 秒）。持たれた竿は下げずに根を地面の上（baseY）に置く。下げの見せ方は傾き（d.lean）のまま
  const y0 = d.baseY ?? 0.1; s.position.y = y0;
  // 空いた手を先に、届かなければ（0.8m より遠い）もう一方の手へ
  for (const sd of [free, free === 'Right' ? 'Left' : 'Right']) {
    const Hb = B[sd + 'Hand'], Mb = B[sd + 'HandMiddle1']; if (!Hb) continue;
    Hb.getWorldPosition(_f66H); if (Mb) _f66H.lerp(Mb.getWorldPosition(_f66M), 0.8);
    s.parent.worldToLocal(_f66H);
    const t = (_f66H.y - s.position.y) / _f66D.y, x = _f66H.x - _f66D.x * t, z = _f66H.z - _f66D.z * t;
    if (Math.hypot(x - d.x0, z - d.z0) * sc > 0.8) continue;
    d.back = false;
    s.position.x = x; s.position.z = z; s.updateMatrix(); s.matrixWorldNeedsUpdate = true; return;
  }
  // 12/23 F59（?f66std の中・既定は切）：どちらの手も届かない姿（弓を引く旗持ち・手が竿の根から 0.8m より遠い構え）では、前は元の置き場（体の根の横 0.34m）へ戻し、
  //   竿が手から 0.58〜0.86m 離れて独りで立っていた（八流 c11・郡山 m01）。その姿の間だけ、背の受け筒（背骨 Spine2 の 0.16m 後ろ・竿の根を腰の高さへ上げる）へ差す。
  //   手が届く姿へ戻れば上の寄せで手へ戻す。馬上（受け筒は鞍の側）は前のまま
  const Sp = !u.mounted && (B.Spine2 || B.Spine1 || B.Spine);
  if (Sp) {
    Sp.getWorldPosition(_f66H); s.parent.worldToLocal(_f66H);
    d.back = true; s.position.y = y0 + 0.75 / sc;
    s.position.x = _f66H.x; s.position.z = _f66H.z - 0.16 / sc; s.updateMatrix(); s.matrixWorldNeedsUpdate = true; return;
  }
  if (d.back) { d.back = false; s.position.y = (d.baseY ?? 0.1) - (d.low || 0); }
  s.position.x = d.x0; s.position.z = d.z0;
}
// 12/23 F59（F66 の引き取り・?f66std の中・既定は切）：上の寄せは腕を動かし終えた所と隊旗の傾きを付けた所で掛けるが、同じコマの後の方で手の骨がもう一度動く兵がいて、
//   描く時には竿が手の横 0.1〜0.36m に残った（iPhone 844×390・伊達 相馬・小手森・摺上原の骨の旗持ち・止まった足軽）。その場で寄せ直すと 0.00m になる＝寄せた後に手が動いた。
//   一コマの終わり（battle.js の update の最後・描く前）に、骨で描く旗持ちだけもう一度寄せる。形・色・大きさ・兵の体は変えない
export function f66StdFinal(battle) {
  if (globalThis.__f66NoFinal) return;   // 確かめの道具が前（寄せ直しなし）を数える時だけ立てる
  const us = battle.army && battle.army.units; if (!us) return;
  for (let i = 0; i < us.length; i++) {
    const u = us[i]; if (!u.stdHeld || !u.alive || !u.human) continue;
    const h = u.human; if (!h.bones || !h.drove || h.poseHidden || (h.root && h.root.visible === false)) continue;
    f66Std(u, h.bones, u.wpnKind || u.lookWeapon);
  }
}

// 12/23 F58（F66 の続きを引き取り・?f66std の中）：骨の旗持ちは腕を一コマおきに動かすと、動かさないコマには上の寄せが掛からず、竿が元の置き場（体の根の横 0.34m）で描かれた
//   （九つの家 135 戦の 844×390 で 13 コマ・874×402 で引田・掛川の 2 コマ・0.11〜0.28m）。描く直前（units.js の束ねの前）に、今の骨の手（＝描く姿）でもう一度寄せる
export function f66StdDraw(army) {
  if (!f66StdOn() || !army) return;
  const U = army.units;
  for (let i = 0, n = U.length; i < n; i++) {
    const u = U[i]; if (!u.stdHeld || !u.alive || u.vatOn || !u.mesh) continue;
    const h = u.human; if (!h || !h.bones || !h.drove || h.poseHidden || !h.root || h.root.visible === false) continue;
    f66Std(u, h.bones, u.wpnKind || u.lookWeapon);
    const s = u._f66s; if (s && s.parent === u.mesh) s.updateMatrixWorld(true);
  }
}
