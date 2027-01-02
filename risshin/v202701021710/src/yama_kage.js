// 1/02 O1（?k0102yk=1・既定は切・docs/specs/o1_yama_kage_0102.md）：山の陰に丸ごと入った物は描かない（兵＝units.js・動かない置き物＝scenery_cull.js の二か所が呼ぶ）。
//   信貴山の始め：坂の陰の兵・幟・篝火・柵を約十万の三角で描いていたが、画面の画素は一つも変わらなかった。
//   消え・現れを作らない為に見えている側へ倒す：目を lift だけ高くした所から、物の頂（top）までの線を、描く地面が margin 越える時だけ陰と答える。
import { drawGroundAt } from './render_camera.js';
export const K0102YK = typeof location !== 'undefined' && /[?&]k0102yk=1(&|$)/.test(location.search);
export function yamaHid(W, cam, x, top, z, lift = 2, margin = 0.5, n = 16) {
  const dx = x - cam.x, dz = z - cam.z, y0 = cam.y + lift;
  if (dx * dx + dz * dz < 625) return false;   // 25m より近い物は隠さない
  for (let k = 1; k < n; k++) {
    const f = k / n, px = cam.x + dx * f, pz = cam.z + dz * f, line = y0 + (top - y0) * f + margin;
    if (W.heightAt(px, pz) > line && drawGroundAt(W, px, pz) > line) return true;   // 当たりの地面と描く地面の両方が越える所だけ
  }
  return false;
}
