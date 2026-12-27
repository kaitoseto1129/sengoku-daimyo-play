import { assetOwner } from './asset_registry.js';
const F24SEEN = typeof location === 'undefined' || !/[?&]f24seen=0(&|$)/.test(location.search);   // 12/12 司令塔の許しで既定入り・?f24seen=0 で前の通り
// 戦の片付け時だけ使う。共有素材を先に集め、同じ物を二度返さない。
function collect(root, resources, seen = new Set()) {
  if (!root || typeof root !== 'object' || seen.has(root) || ArrayBuffer.isView(root) || root instanceof ArrayBuffer) return;
  seen.add(root);
  if (root.isTexture || root.isBufferGeometry || root.isWebGLRenderTarget || root.isSkeleton || (root.boneMatrices && Array.isArray(root.bones) && typeof root.dispose === 'function')) {
    resources.add(root); return;
  }
  if (root.isMaterial) {
    resources.add(root);
    for (const v of Object.values(root)) if (v?.isTexture) collect(v, resources, seen);
    collect(root.uniforms, resources, seen);
    collect(root.userData, resources, seen);
    return;
  }
  if (root.isObject3D) {
    if (root.isInstancedMesh || root.isBatchedMesh) resources.add(root);
    // 一括描画の形と内部の行列用画像は、本体の dispose がまとめて返す。
    for (const k of ['geometry', 'material', 'customDepthMaterial', 'customDistanceMaterial', 'skeleton', 'background', 'environment', 'children', 'userData']) {
      if (k === 'geometry' && root.isBatchedMesh) continue;
      collect(root[k], resources, seen);
    }
    collect(root.shadow?.map, resources, seen);
    collect(root.shadow?.mapPass, resources, seen);
    return;
  }
  if (root instanceof Map) {
    for (const [k, v] of root) { collect(k, resources, seen); collect(v, resources, seen); }
  } else if (root instanceof Set || Array.isArray(root)) {
    // lodSwapLazy の [近い形, 遠い形, 距離] は、近い形をまだ作っていなければ作らずに飛ばす（片付けの為に作ると小谷で1.2秒かかった）
    if (typeof root.peekHi === 'function') { const h = root.peekHi(); if (h) collect(h, resources, seen); for (let i = 1; i < root.length; i++) collect(root[i], resources, seen); return; }
    for (const v of root) collect(v, resources, seen);
  } else if (Object.hasOwn(root, 'value')) {
    collect(root.value, resources, seen);
  } else if (Object.getPrototypeOf(root) === Object.prototype || Object.getPrototypeOf(root) === null) {
    // 12/12 F24（?f24seen=1）：Object.entries は物ごとに [鍵, 値] の配列を作り、片付けのたびに数万のごみになる。for…in で同じ鍵を同じ順に見る
    //   （ここに来るのは素の物か null を元にした物だけ＝受け継ぐ鍵は無い）。既定は入（?f24seen=0 で前）
    if (F24SEEN) { for (const k in root) if (Object.hasOwn(root, k) && k !== 'rt' && k !== 'game' && k !== 'hud' && k !== 'G') collect(root[k], resources, seen); }
    else for (const [k, v] of Object.entries(root)) if (!['rt', 'game', 'hud', 'G'].includes(k)) collect(v, resources, seen);
  }
}
// 重さ（12/04 F02）：残す物の集めを数コマに分けて先に済ませる時の口（humans_lifecycle.js の返した人の片付け）。集め方は collect そのまま
export function collectInto(root, keep, seen) { collect(root, keep, seen); }
// preKeep：先に集めておいた「残す物」（あれば足す。無ければ前と同じ）
export function battleResources(shared, cacheOwner = null, preKeep = null) {
  const keep = new Set(), owned = new Set();
  collect(shared, keep);
  if (preKeep) for (const r of preKeep) keep.add(r);
  cacheOwner?.sync(keep);
  const owner = assetOwner();
  return {
    add(root) {
      const found = new Set(); collect(root, found);
      for (const resource of found) if (!owned.has(resource)) {
        owned.add(resource);
        if (cacheOwner || !keep.has(resource)) owner.add(resource);
      }
    },
    protect(shared) {
      keep.clear();
      collect(shared, keep);
      cacheOwner?.sync(keep);
      if (cacheOwner) for (const resource of keep) owner.add(resource);
    },
    dispose() {
      try { owner.dispose(); } finally { owned.clear(); keep.clear(); }
    },
  };
}
