// ======================================================================
// 根来寺：押して歩く竹束六つを一つの束（InstancedMesh）で描く（12/12 クラウド根来の持ち主・重さ＝全アカウント最優先）
//   前は束が一つずつ別の網で、見える数だけ描く回数が増えていた（描かずの数え 64秒：同じ形 4308 三角を四回）。
//   束は押す衆について動くので、毎コマ元の網の行列を写す（六つだけ・軽い）。形・材質・置き場・向き・影は今のまま。
//   元の網は描く層を外すだけ（当たり・玉止め・カメラの当たり・刺さった矢の子は今のまま）。
//   押してほしい束が光る（材質が替わる）間は、その束だけ元の網で描く。?ngtaba1212=0 で前。
// ======================================================================
import * as THREE from 'three';

const HIDE_LAYER = 7;   // 本のカメラが見ない層

export function install(rt, tabas) {
  if (typeof location !== 'undefined' && /[?&]ngtaba1212=0/.test(location.search)) return null;
  const items = (tabas || []).filter((tb) => tb && tb.m && tb.m.isMesh && !tb.m.isInstancedMesh);
  if (items.length < 2 || !rt.scene) return null;
  const geo = items[0].m.geometry, mat = items[0].m.material;
  const list = items.filter((tb) => tb.m.geometry === geo && tb.m.material === mat);
  if (list.length < 2) return null;
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  im.count = 0; im.frustumCulled = false; im.matrixAutoUpdate = false;
  im.castShadow = list[0].m.castShadow; im.receiveShadow = list[0].m.receiveShadow;
  im.userData.noFreeze = true; im.userData.noBatch = true; im.userData.ngTabaInst = true;
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rt.scene.add(im);
  const st = { im, list, mat };
  rt.flags._ngTabaInst = st;
  sync(rt);
  rt.cleanupTasks?.add(() => { im.removeFromParent(); im.dispose(); });
  return st;
}

// 毎コマ（placeTaba の後）：元の網の行列を束へ写す。光る束・見えない束は束から外す
export function sync(rt) {
  const st = rt.flags && rt.flags._ngTabaInst;
  if (!st) return;
  const { im, list, mat } = st;
  let n = 0;
  for (const tb of list) {
    const m = tb.m;
    const own = m.material !== mat || !m.visible || !m.parent;
    if (own) { if (m.layers.mask !== 1) m.layers.set(0); continue; }
    if (m.layers.mask === 1) m.layers.set(HIDE_LAYER);
    m.updateMatrix();
    if (m.parent !== rt.scene) { m.updateMatrixWorld(true); im.setMatrixAt(n++, m.matrixWorld); } else im.setMatrixAt(n++, m.matrix);
  }
  im.count = n; im.instanceMatrix.needsUpdate = true;
  im.castShadow = list[0].m.castShadow;
}
