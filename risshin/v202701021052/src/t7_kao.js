// 12/28 T7 K1720（kaito 12/27 23:10「後ろの画面が寂しい」＝岐阜城の始めの札の後ろ）・既定で入（12/29 K1794）・?t7kao=0 で前
//   始めの札（戦いを始めるの前）の間だけ、カメラを「戦の顔」の引き＝味方の軍勢の後ろの上から、的の城か敵の備を望む所に置く。全戦が通る main.js の draw の一か所で、
//   描く間だけ置いて描いたら元へ戻す（戦の中のカメラ・兵の数・出し入れ・当たりには触らない。札が閉じたら何も残らない）。
//   場所は布陣図（intro_map.js の introLayout＝全戦の駒と城の印）から決める。戦ごとの数は無し。
import { t7def } from './t7_flag.js';
import * as THREE from 'three';
import { introLayout } from './intro_map.js';

export const T7KAO = t7def('t7kao');
const T2FUDA = typeof location !== 'undefined' && /[?&]t2fuda=1(&|$)/.test(location.search);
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
  // 夜の戦は城が闇に沈む（小谷 176m：札の横が木立だけ）ので、百二十m より遠ければ軍勢へ寄る
  if (T2FUDA && d(T) > (rt.def.world?.time === 'night' || W.def?.time === 'night' ? 120 : 340)) { const q = near(rt, T); if (q) return q; }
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
// 寄せた目の前 11m に建物（屋根・櫓の柱・幕）が在れば寄せない（三方ヶ原・賤ヶ岳・岩石城）。札を出す時に一度だけ、十五の向きへ線を引く（細い柱も拾う）（近くの物だけ先に選ぶ）。兵・草木・遠景（骨入り・使い回しの束・専用の塗り）は数えない
function clear(rt, P) {
  const o = new THREE.Vector3(P.x, P.y, P.z), d = new THREE.Vector3(P.tx - P.x, P.ty - P.y, P.tz - P.z).normalize(), side = new THREE.Vector3().crossVectors(d, UP).normalize(), dir = new THREE.Vector3();
  const ray = new THREE.Raycaster(); ray.far = 11; const hits = [], ball = new THREE.Sphere(), L = [];
  rt.scene.traverseVisible((m) => {
    if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || m.material?.isShaderMaterial || !m.geometry?.attributes?.position) return;
    if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
    if (ball.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld).distanceToPoint(o) <= 11) L.push(m);
  });
  for (let k = 0; k < 15; k++) {
    const u = (k % 5 - 2) * 0.45, v = ((k / 5 | 0) - 1) * 0.22;
    ray.set(o, dir.copy(d).addScaledVector(side, u).addScaledVector(UP, v).normalize());
    for (const m of L) { hits.length = 0; try { m.raycast(ray, hits); } catch (e) { continue; } if (hits.length) { if (globalThis.__kaoHit) globalThis.__kaoHit(m, hits[0]); return false; } }
  }
  return true;
}
// 1/2 クラウド T2（K1720 の続き・docs/specs/t2_fuda_0102.md・?t2fuda=1・既定は切）：的が三百四十m より遠い戦（八王子 364m・山崎 362m）は、城は霧の奥の点で、札の後ろが空の野原になる。
//   その時は味方の軍勢（本人の六十m 内）の真ん中の斜め後ろ（20m・高さ 7m）へ寄り、少し右を向く＝軍勢の旗が札の左に大きく、先の備が札の右に来る。霧は広げない（広げると遠い地面が板に見える）
function near(rt, T) {
  const W = rt.world, me = rt.player.u, A = rt.army.units.filter((u) => u.alive && !u.gone && u.team === me.team && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 60);
  if (A.length < 14) return null;
  let cx = 0, cz = 0; for (const u of A) { cx += u.pos.x / A.length; cz += u.pos.z / A.length; }
  const D = Math.hypot(T.x - cx, T.z - cz) || 1, fx = (T.x - cx) / D, fz = (T.z - cz) / D, g = W.heightAt(cx, cz);
  const few = A.length < 30, bk = few ? 14 : 20, sd = few ? 5 : 8, yaw = few ? -0.6 : -0.35;   // 三十人に足りない時（小牧 18 人）は近く・もっと右を向く（札の裏に隠れない）
  const x = cx - fx * bk + fz * sd, z = cz - fz * bk - fx * sd, y = Math.max(W.heightAt(x, z), g) + (few ? 5 : 7);
  if (y - g > 11 || Math.abs(W.heightAt(x, z) - g) > 5) return null;   // 急な斜面（岩石城・信貴山）：真下か山肌だけの画になる
  const dx = cx - x, dz = cz - z, c = Math.cos(yaw), s = Math.sin(yaw);
  const P = { x, y, z, hide: 0, tx: x + dx * c + dz * s, ty: g + 1.5, tz: z - dx * s + dz * c, D, near: true };
  return clear(rt, P) ? P : null;
}
export function kaoBegin(rt, camera) {
  let P = rt._t7kao;
  if (P === undefined) { try { P = pose(rt); } catch (e) { console.warn('戦の顔の引きを作れない', e); P = null; } rt._t7kao = P; }
  if (!P) return null;
  const fog = rt.scene.fog, back = { far: camera.far, fogFar: fog?.far, fogNear: fog?.near };
  p0.copy(camera.position); q0.copy(camera.quaternion); if (T2FUDA) rt._kaoOn = true;
  eye.set(P.x, P.y, P.z); aim.set(P.tx, P.ty, P.tz);
  camera.position.copy(eye); camera.lookAt(aim);
  // 札は画面の真ん中（幅の四割）を塞ぐ：的が札の左（画面の幅の二割の所）に来るだけ右へ向け、味方を手前の下に入れるため 5 度だけ下げる
  if (!P.mid && !P.near) camera.rotateOnWorldAxis(UP, -Math.atan(0.6 * camera.aspect * Math.tan(camera.fov * Math.PI / 360)));
  if (!P.near) camera.rotateX(-0.09);
  const far = Math.min(FAR, P.D + 160);
  if (fog && fog.far < far && !P.near) { fog.far = far; if (fog.near !== undefined) fog.near = Math.max(fog.near, far * 0.35); }
  camera.far = Math.max(camera.far, far + 40); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
  return back;
}
export function kaoEnd(rt, camera, back) {
  rt._kaoOn = false;
  const fog = rt.scene.fog;
  if (fog && back.fogFar !== undefined) { fog.far = back.fogFar; fog.near = back.fogNear; }
  camera.position.copy(p0); camera.quaternion.copy(q0); camera.far = back.far; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true);
}
