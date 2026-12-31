// 12/28 T7 K1720（kaito 12/27 23:10「後ろの画面が寂しい」＝岐阜城の始めの札の後ろ）・既定で入（12/29 K1794）・?t7kao=0 で前
//   始めの札（戦いを始めるの前）の間だけ、カメラを「戦の顔」の引き＝味方の軍勢の後ろの上から、的の城か敵の備を望む所に置く。全戦が通る main.js の draw の一か所で、
//   描く間だけ置いて描いたら元へ戻す（戦の中のカメラ・兵の数・出し入れ・当たりには触らない。札が閉じたら何も残らない）。
//   場所は布陣図（intro_map.js の introLayout＝全戦の駒と城の印）から決める。戦ごとの数は無し。
import { t7def } from './t7_flag.js';
import * as THREE from 'three';
import { introLayout } from './intro_map.js';

export const T7KAO = t7def('t7kao');
const eye = new THREE.Vector3(), aim = new THREE.Vector3(), p0 = new THREE.Vector3(), q0 = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);
const FAR = 420;   // 札の間だけの霧の奥（m）

// 的：相手の城（城の印の所）＞ 相手の一番近い大きな備
function pose(rt) {
  const W = rt.world, me = rt.player.u.pos, L = introLayout(rt, { paper: true, castles: true });
  const foes = L.units.filter((u) => u.side === 1), cas = L.castles.filter((c) => c.side === 1);
  const d = (o) => Math.hypot(o.x - me.x, o.z - me.z);
  let T = cas.sort((a, b) => d(a) - d(b))[0] || foes.sort((a, b) => b.n / (40 + d(b)) - a.n / (40 + d(a)))[0] || L.pin;
  if (!T || d(T) < 8) { const own = L.castles[0]; T = own && d(own) > 8 ? own : { x: me.x + Math.sin(rt.player.heading || 0) * 80, z: me.z + Math.cos(rt.player.heading || 0) * 80 }; }
  const D = d(T), fx = (T.x - me.x) / D, fz = (T.z - me.z) / D, top = W.heightAt(T.x, T.z) + (T.polys ? 8 : 2);
  // 目：本人の後ろ 16m・左へ 9m・地面から 9m（札が画面の真ん中にあるので、的は札の左・味方の軍勢は札の右の手前に分ける）。目と的の間の地面が目より高ければ、見えるまで上げる（34m まで）
  let best = null;
  for (const [bk, sd, up] of [[16, -9, 9], [18, -11, 13], [22, -14, 18], [26, -17, 26], [30, -20, 34]]) {
    const x = me.x - fx * bk - fz * sd, z = me.z - fz * bk + fx * sd, y = Math.max(W.heightAt(x, z), W.heightAt(me.x, me.z)) + up;
    let hide = 0; for (let k = 1; k < 16; k++) { const t = k / 16, h = W.heightAt(x + (T.x - x) * t, z + (T.z - z) * t); hide = Math.max(hide, h + 1 - (y + (top - y) * t)); }
    if (!best || hide < best.hide - 0.5) best = { x, y, z, hide };
    if (hide <= 0) break;
  }
  return { ...best, tx: T.x, ty: top, tz: T.z, D };
}
export function kaoBegin(rt, camera) {
  let P = rt._t7kao;
  if (P === undefined) { try { P = pose(rt); } catch (e) { console.warn('戦の顔の引きを作れない', e); P = null; } rt._t7kao = P; }
  if (!P) return null;
  const fog = rt.scene.fog, back = { far: camera.far, fogFar: fog?.far, fogNear: fog?.near };
  p0.copy(camera.position); q0.copy(camera.quaternion);
  eye.set(P.x, P.y, P.z); aim.set(P.tx, P.ty, P.tz);
  camera.position.copy(eye); camera.lookAt(aim);
  // 札は画面の真ん中（幅の四割）を塞ぐ：的が札の左（画面の幅の二割の所）に来るだけ右へ向け、味方を手前の下に入れるため 5 度だけ下げる
  if (!P.mid) camera.rotateOnWorldAxis(UP, -Math.atan(0.6 * camera.aspect * Math.tan(camera.fov * Math.PI / 360)));
  camera.rotateX(-0.09);
  const far = Math.min(FAR, P.D + 160);
  if (fog && fog.far < far) { fog.far = far; if (fog.near !== undefined) fog.near = Math.max(fog.near, far * 0.35); }
  camera.far = Math.max(camera.far, far + 40); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  return back;
}
export function kaoEnd(rt, camera, back) {
  const fog = rt.scene.fog;
  if (fog && back.fogFar !== undefined) { fog.far = back.fogFar; fog.near = back.fogNear; }
  camera.position.copy(p0); camera.quaternion.copy(q0); camera.far = back.far; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
}
