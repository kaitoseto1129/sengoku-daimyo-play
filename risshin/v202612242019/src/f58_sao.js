import * as THREE from 'three';
// 12/19 F58（1.11「持ち手の無い旗と竿」の続き・本人のカメラ 0.5〜6m）：orphan_flags.js が兵に持たせた場の幟・馬印（k2Holder）は、持ち手の体の根の横（0.32m）に
//   竿を立てるだけで、どの手も竿に触れていない（三方ヶ原の持ち手の 9 割が 0.1m 超・0.25〜0.75m）。F66 の隊旗（f66_std.js）と同じ形で、
//   空いた手（得物を持つ手の逆・届かなければもう一方）の真下へ竿の根（x・z）だけを寄せる（竿は縦＝根を手の真下に置けば手のひらを通る）。形・色・大きさ・兵の体は変えない。
//   骨の人は骨の手、焼いた動き（vat）の兵は crowd_vat.js の今のコマの手（vatHandAt）。焼いた動きの旗持ちの隊旗（battle.js attachStd）も同じく寄せる（骨の旗持ちは F66 の ?f66std）。
//   置く所は三つ：orphan_flags.js の付いて歩く所（手の体の根からの差を今の u.pos へ足す）・腕を動かし終えた所（humans_animate.js）・描く直前（units.js の vatDraw の後）。既定は切（?f58sao=1 で入れる）
// 読み込みの輪を作らないよう、ほかの部品は import しない（焼いた動きの手は crowd_vat.js が setF58VatHand で渡す・持たれた竿は付いて歩く所で覚える）
const F58_SAO_Q = typeof location !== 'undefined' && /[?&]f58sao=1\b/.test(location.search);
// 12/24：実行時の口（globalThis.__apx.f58sao）も URL と OR（F60 の同じコマの前後の道具が切り替える）
export const f58SaoOn = () => F58_SAO_Q || !!(globalThis.__apx && globalThis.__apx.f58sao);
const F59_F66 = typeof location !== 'undefined' && /[?&]f66std=1\b/.test(location.search);   // 12/23 F59：F66 の隊旗の寄せが入っている時（下の _std）
let vatHandAt = () => null; export function setF58VatHand(fn) { vatHandAt = fn; }
// 手が体の根（竿の元の根）からこれより遠い時は寄せない（倒れ・引きずりの途中）。焼いた動きの歩き・構えで手が 0.8〜0.95m 前に出る姿があり 0.8 では届かなかった（上杉 八幡原）
const REACH = 1.0;
// 12/24：焼いた動きの旗持ちの隊旗は、竿の根の寄せの量（手の高さで竿の軸が手を通る根の所と元の根の差）で測る。竿が傾き手が高い時は、手が竿から 0.75〜0.9m でも寄せの量が 1m を越え、
//   寄せずに元の根へ戻していた（沼尻 h14 22 秒・足軽 21）。腕の届き（体の根から 0.8m）と元の根の横（0.34m）と傾きの分を見て 1.4m まで寄せる
const REACH_STD = 1.4;
const HELD = new Set(), _V = new THREE.Vector3(), _M = new THREE.Vector3(), _R = new THREE.Vector3(), _I = new THREE.Matrix4();
// 焼いた動きで描く印（vatOn）が立っていれば、骨の人が見える印が残っていても描く体は焼いた動き（上杉 八幡原の画面の外寄りの旗持ちで両方が立っていた）
const humShown = (u) => { const h = u.human; return !u.vatOn && !!(h && h.bones && h.root && h.root.visible !== false && h.drove && !h.poseHidden); };
const freeOf = (u, w) => { w = w || u.wpnKind || u.lookWeapon; const busy = w && w !== 'none' && (!u.wpn || u.wpn.visible !== false); return busy ? (w === 'bow' ? 'Right' : 'Left') : 'Right'; };
// 持ち手の手のひらの場の座標を _V へ（骨の人＝手と中指の根の間・焼いた動き＝今のコマ）。根（骨の人は体の根・焼いた動きは描く体の行列の位置）を _R へ。手が無ければ偽
function handOf(u, sd) {
  if (u.vatOn && u.vat && !humShown(u)) { if (!vatHandAt(u, sd, _V) || !u.mesh) return false; const e = u.mesh.matrixWorld.elements; _R.set(e[12], e[13], e[14]); return true; }
  if (!humShown(u)) return false;
  const B = u.human.bones, Hb = B[sd + 'Hand'], Mb = B[sd + 'HandMiddle1']; if (!Hb) return false;
  Hb.updateWorldMatrix(true, false); Hb.getWorldPosition(_V); if (Mb) { Mb.updateWorldMatrix(true, false); _V.lerp(Mb.getWorldPosition(_M), 0.8); }
  u.human.root.getWorldPosition(_R); return true;
}
// 竿の根を置く所（abs＝手の真下そのまま・偽＝手の根からの差を今の u.pos へ足す）。手が根から 0.8m より遠い（倒れ・引きずり）・手が読めない時は null＝今まで通り 0.32m の横
export function f58SaoAt(g, u, abs) {
  if (!f58SaoOn()) return null;
  HELD.add(g);
  const free = freeOf(u);
  for (const sd of [free, free === 'Right' ? 'Left' : 'Right']) {
    if (!handOf(u, sd)) return null;
    const ox = _V.x - _R.x, oz = _V.z - _R.z; if (ox * ox + oz * oz > REACH * REACH) continue;
    return abs ? { x: _V.x, z: _V.z } : { x: u.pos.x + ox, z: u.pos.z + oz };
  }
  return null;
}
function _redo(g) {
  const u = g.userData.k2Holder; if (!u || !u.alive) { HELD.delete(g); return; }
  if (!g.visible || !g.parent) return; const q = f58SaoAt(g, u, true); if (!q) return;
  const p = g.position; if (Math.abs(p.x - q.x) + Math.abs(p.z - q.z) < 0.005) return; p.x = q.x; p.z = q.z; g.updateMatrixWorld(true);
}
// humans_animate.js の腕を動かし終えた所が呼ぶ（骨の手が今のコマに決まった直後）
export function f58Sao(u) { const g = u._k2Flag; if (g && g.userData.k2Holder === u) _redo(g); }
// 隊旗：体の根の子。骨の旗持ちは F66 の持ち場なので、寄せたままの置き場は元へ戻すだけ
function _std(u) {
  let s = u._f58s; if (!s || s.parent !== u.mesh || s.userData.carrier !== u) { s = u._f58s = u.mesh && u.mesh.children.find((c) => c.userData && c.userData.std && c.userData.carrier === u) || null; if (!s) return; }
  const d = s.userData.std; if (!d || d.down || !s.visible) return;
  if (d.x0 == null) { d.x0 = s.position.x; d.z0 = s.position.z; }
  // 12/23 F59（?f66std=1 と一緒の時だけ）：焼いた動きから骨の体へ替わったコマは、F66（f66StdDraw・この前に呼ぶ）が骨の手へ寄せた竿をここで元の根（体の横 0.34m）へ戻し、
  //   その一コマだけ竿が手から 0.17〜0.35m 離れて描かれていた（九つの家の iPhone 844×390・描いた後の行列で数えて 43 戦に 200 回余り・蓑輪・八幡原・八流など）。骨の旗持ちは F66 の持ち場なので印だけ下ろす
  if (humShown(u)) { if (d.f58) { d.f58 = false; if (!F59_F66) { s.position.x = d.x0; s.position.z = d.z0; s.updateMatrixWorld(true); } } return; }
  if (!u.vatOn || !u.vat) return;
  s.updateMatrix(); const e = s.matrix.elements; if (e[5] < 0.2) return;
  const sc = Math.abs(u.mesh.scale.x) || 1, free = freeOf(u);
  _I.copy(u.mesh.matrixWorld).invert();
  for (const sd of [free, free === 'Right' ? 'Left' : 'Right']) {
    if (!vatHandAt(u, sd, _V)) break; _V.applyMatrix4(_I);   // 手と体の根を同じ行列で測る（行列が数歩前の物でも差はずれない）
    const t = (_V.y - s.position.y) / e[5], x = _V.x - e[4] * t, z = _V.z - e[6] * t;
    if (Math.hypot(x - d.x0, z - d.z0) * sc > REACH_STD) continue;
    s.position.x = x; s.position.z = z; d.f58 = true; s.updateMatrixWorld(true); return;
  }
  // どちらの手も届かない時は元の根へ戻す（F66 が前に骨の手へ寄せたままの所に残さない）
  if (d.f58 || s.position.x !== d.x0 || s.position.z !== d.z0) { d.f58 = false; s.position.x = d.x0; s.position.z = d.z0; s.updateMatrixWorld(true); }
}
// humans_animate.js の腕の所（F66 の f66Std の直後）が呼ぶ：焼いた動きで描かれている旗持ちでも骨の人が裏で動かされ、F66 が見えない骨の手へ竿を寄せ直す
//   （上杉 八幡原の画面の外寄りの旗持ちで 0.17〜0.46m）。焼いた動きの手へ置き直して、描く体の手と揃える
export function f58Std(u) { if (f58SaoOn() && u.vatOn && u.vat && u.mesh && !humShown(u)) _std(u); }
let _army = null;
// 12/24 F51（?f51leak=1 の時だけ）：_army（前の戦の軍）と HELD（前の戦の竿の組）が次の戦の一コマ目まで残り、Army.lethal.rt・組の onArrive から前の戦（Battle）が
//   題へ戻った後も丸ごと残った（旗の全部入り・携帯の道で毎戦。?f58sao 一本で出る・写しの根からの道はこの二本）。戦の片付けで忘れる（次の戦の一コマ目で忘れるのと同じ）
if (f58SaoOn() && typeof location !== 'undefined' && /[?&]f51leak=1(&|$)/.test(location.search)) (globalThis.__f51leakHooks ||= []).push(() => { _army = null; HELD.clear(); });
export function f58SaoDraw(army) {
  if (!f58SaoOn()) return; if (army !== _army) { _army = army; HELD.clear(); return; }   // 戦が替われば前の戦の竿を忘れる
  if (HELD.size) for (const g of HELD) _redo(g);
  const U = army.units; for (let i = 0, n = U.length; i < n; i++) { const u = U[i]; if (u.stdHeld && u.alive && u.mesh) _std(u); }
}
