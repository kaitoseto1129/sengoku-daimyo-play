// おかしい所 408 比叡山（12/10 クラウドす）：「燃える堂」「東塔も西塔も燃えておる」「煙で前が見えぬ」と言うのに、携帯の画面に火も煙も映らなかった。
//   描かずの探り（_k408_fire_probe.mjs・携帯）で 113〜402 秒に灯る炎 12〜21・煙の柱 18 本があっても、視野に入る物は 0（炎は堂の棟の上、
//   携帯のカメラは本人の後ろ上から地面を見下ろすので空も棟も入らない）。
//   段②〜⑥の間、視野の 70m 内に炎が一つも無い時だけ、本人の前（カメラの向き）十四〜二十m の道の脇に、焼け落ちた材木と下草の小さな火を置く。
//   火は五つを使い回し（作り直さない・煙の柱の枠を食わない）、六秒に一度まで。?k408=0 で前。
import * as THREE from 'three';

export const K408 = !(typeof location !== 'undefined' && /[?&]k408=0\b/.test(location.search));

const MAX = 5, fr = new THREE.Frustum(), M = new THREE.Matrix4(), v = new THREE.Vector3();

function moveFire(W, f, x, z) {
  const y = W.heightAt(x, z) + 0.15;
  f.x = x; f.z = z; f.base = y + f.size * 0.35;
  f.flame.position.set(x, f.base, z);
  f.inner.position.set(x, f.base - f.size * 0.08, z);
  if (f.glow) f.glow.position.set(x, W.heightAt(x, z) + 0.025, z);
  if (f.smoke != null) W.moveSmokeColumn(f.smoke, x, f.base + f.size * 0.5, z);
  W.fireLightT = 0;
}

export function hieiNearFire(rt, dt) {
  if (!K408) return;
  const F = rt.flags, W = rt.world, cam = W.camRef, u = rt.player?.u;
  if (!cam || !u?.alive || F.ending || rt.over) return;
  const step = F.step || 0;
  if (step < 2 || step > 6) return;
  if ((F._k408T || 0) > rt.t) return;
  F._k408T = rt.t + 1;
  cam.updateMatrixWorld();
  fr.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  for (let i = 0, a = W.fires; i < a.length; i++) {
    const f = a[i];
    if (!f.lit || f.torch || f.x > 5e4) continue;
    v.set(f.x, f.base, f.z);
    if (v.distanceTo(cam.position) < 70 && fr.containsPoint(v)) return;
  }
  if ((F._k408PutT || -99) + 6 > rt.t) return;
  // カメラの向き（地面の上）
  const fx = u.pos.x - cam.position.x, fz = u.pos.z - cam.position.z, l = Math.hypot(fx, fz) || 1;
  const dx = fx / l, dz = fz / l;
  let spot = null;
  for (let k = 0; k < 10 && !spot; k++) {
    const ahead = 14 + Math.random() * 6, side = (Math.random() < 0.5 ? -1 : 1) * (3.5 + Math.random() * 4);
    const x = u.pos.x + dx * ahead - dz * side, z = u.pos.z + dz * ahead + dx * side;
    if (Math.abs(W.heightAt(x, z) - u.pos.y) > 8) continue;
    v.set(x, W.heightAt(x, z) + 0.8, z);
    if (!fr.containsPoint(v)) continue;
    // 道の真ん中には置かない（脇の下草・焼けた材木）
    if (W.onRoad && W.onRoad(x, z) && k < 7) continue;
    spot = { x, z };
  }
  if (!spot) return;
  const pool = F._k408 || (F._k408 = []);
  let f;
  if (pool.length < MAX) {
    f = W.addFire(spot.x, spot.z, { size: 1.5, blackSmoke: true, quietFill: true });
    if (!f) return;
    pool.push(f);
  } else {
    // 一番遠い物を持って来る
    let best = -1, bi = 0;
    for (let i = 0; i < pool.length; i++) { const d = Math.hypot(pool[i].x - u.pos.x, pool[i].z - u.pos.z); if (d > best) { best = d; bi = i; } }
    f = pool[bi];
    moveFire(W, f, spot.x, spot.z);
  }
  F._k408PutT = rt.t;
}
