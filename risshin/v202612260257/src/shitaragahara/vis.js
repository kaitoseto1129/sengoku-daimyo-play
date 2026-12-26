// 12/25 12:25 UTC クラウド 設楽原の持ち主（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」）：
//   兵を外す前に「今の画面に映っているか」を軽く見る（カメラの視錐台・霧の手前）。建物の陰の見分けはしない（陰でも映るとみなして外さない＝安全な側）。
//   一コマに一度だけ視錐台を作る。上限の間引きは一度に二百人ほどを見るので、spawn_sight.js の inViewSpot（建物の陰を一人ごとに辿る）より軽くした。
import * as THREE from 'three';
const fr = new THREE.Frustum(), M = new THREE.Matrix4(), S = new THREE.Sphere(new THREE.Vector3(), 1.5);
let frT = -1, frCam = null;
export const K1225VIS = !/[?&]k1225vis=0\b/.test(globalThis.location?.search || '');
export function shVisXZ(rt, x, z, r = 1.5) {
  if (!K1225VIS) return false;
  const cam = rt.camera;
  if (!cam) return false;
  const far = Math.min(rt.scene?.fog?.far || 170, cam.far || 170);
  const dx = x - cam.position.x, dz = z - cam.position.z;
  if (dx * dx + dz * dz > (far + r) * (far + r)) return false;   // 霧の奥
  if (frT !== rt.t || frCam !== cam) { frT = rt.t; frCam = cam; cam.updateMatrixWorld(); fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); }
  S.center.set(x, (rt.world?.heightAt?.(x, z) ?? 0) + 1.2, z); S.radius = r;
  return fr.intersectsSphere(S);
}
export const shVis = (rt, p) => shVisXZ(rt, p.x, p.z);
