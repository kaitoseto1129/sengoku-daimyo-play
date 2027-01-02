// 12/30 b11（K1756 の円すいの木）：戦の仕掛けの並び（伐る・隠れる・当たり）はそのまま、見える形だけを戦場の本物の杉にする共通の口。
//   返すのは InstancedMesh 一つ（葉）で、芯は同じ並び（instanceMatrix）を分け合う子。呼ぶ側は円すいの時と同じに setMatrixAt すれば良い。
//   radius・height は円すいと同じ寸法（中心が原点）。戦場に杉が無い時と ?k1756cone=1 は null（呼ぶ側は円すいのまま）。
import * as THREE from 'three';

const OFF = typeof location !== 'undefined' && /[?&]k1756cone=1(&|$)/.test(location.search);

export function cedarCrowns(world, n, radius, height, cy = 0) {   // cy＝原点から冠の中心までの高さ
  const kit = world.crownKit;
  if (!kit || OFF) return null;
  const box = new THREE.Box3();
  for (const g of [kit.leaves, kit.core]) { if (!g) continue; g.computeBoundingBox(); box.union(g.boundingBox); }
  const sy = height / (box.max.y - box.min.y), sx = radius * 2 / (box.max.x - box.min.x);
  const fit = (g) => { const c = g.clone(); c.translate(0, -(box.min.y + box.max.y) / 2, 0); c.scale(sx, sy, sx); c.translate(0, cy, 0); c.computeBoundingBox(); c.computeBoundingSphere(); return c; };
  const leaf = new THREE.InstancedMesh(fit(kit.leaves), kit.leafMat, n), core = kit.core ? new THREE.InstancedMesh(fit(kit.core), kit.coreMat, n) : null;   // 01/01 k2_ki の杉は芯が葉の形に入っている
  if (core) core.instanceMatrix = leaf.instanceMatrix;
  for (let i = 0; i < n; i++) leaf.setColorAt(i, kit.tint());
  leaf.userData.noFreeze = true;
  if (core) { core.instanceColor = leaf.instanceColor; core.userData.noFreeze = true; }
  leaf.userData.b11crown = true;
  if (core) leaf.add(core);
  return leaf;
}
