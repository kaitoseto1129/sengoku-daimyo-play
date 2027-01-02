// 12/05 F18（重さ・全戦共通・司令塔の頼み）：場の端から端まで一つの動かない形（雪の斑・岩・川石・道の石・草の束など）を、
//   画面の外まで毎コマ全部送っていた（d15 天目山の終盤で 98,740三角。docs/status/f18_d15_omosa.md）。
//   戦が始まって形が落ち着いた後に一度だけ舞台の直の子を見て、同じ根の物に今ある二つの仕組みを当てる：
//     束（InstancedMesh）＝ world.viewCull（全戦の草木と同じ「見える物だけ詰めて送る」・間引かない）
//     一つの形（Mesh）   ＝ terrain_view.js の viewCull（地面と同じ「画面に入る升だけ送る」）
//   形・色・置き場・数は変えない（画は変えない）。動く物・影を落とす一つの形・兵・束ねた兵は触らない。
//   ?apx の nofieldcull=1 で前の通り（前後の比べ用）。
import * as THREE from 'three';
import { viewCull as meshViewCull } from './terrain_view.js';

const MIN_TRIS = 8000, MIN_SPAN = 120, MAX_N = 48;
const MIN_SPAN_IM = 80;   // 12/05 三つ目：束は 80m から（d07 三方ヶ原の野の草の株 1,459個・4.4万三角は 110m に広がり、120m の線で外れていた。束は一つずつ詰めるので升の粗さの心配が無い）
const EMPTY_FN = /^(function\s*\w*\s*\(\)\s*\{\s*\}|\(\)\s*=>\s*\{\s*\})$/;
const IDENT = new THREE.Matrix4();
// 12/05 二つ目（司令塔「残る12戦」）：舞台の直の子だけでなく、組（Group・城・塀）の中の動かない形も見る。兵・人形の中には入らない
function walk(node, units, cb) {
  for (const o of node.children) {
    if (!o.visible || units.has(o) || o.userData.unit || o.isSkinnedMesh || o.isBone || o.name === 'Character') continue;
    cb(o);
    if (o.children.length) walk(o, units, cb);
  }
}
const onStage = (o, sc) => { for (let q = o; q; q = q.parent) { if (q === sc) return true; if (!q.visible) return false; } return false; };
const ver = (o) => o.isInstancedMesh ? o.instanceMatrix.version + ':' + o.count : (o.geometry.attributes.position.version + ':' + (o.geometry.index?.version ?? -1));
function span(o) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  const m = o.matrixWorld.elements;
  if (o.isInstancedMesh) {
    const a = o.instanceMatrix.array;
    for (let i = 0; i < o.count; i++) {
      const x = a[i * 16 + 12], y = a[i * 16 + 13], z = a[i * 16 + 14];
      const wx = m[0] * x + m[4] * y + m[8] * z + m[12], wz = m[2] * x + m[6] * y + m[10] * z + m[14];
      if (wx < x0) x0 = wx; if (wx > x1) x1 = wx; if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
    }
  } else {
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox;
    for (const [x, z] of [[b.min.x, b.min.z], [b.max.x, b.max.z], [b.min.x, b.max.z], [b.max.x, b.min.z]]) {
      const wx = m[0] * x + m[8] * z + m[12], wz = m[2] * x + m[10] * z + m[14];
      if (wx < x0) x0 = wx; if (wx > x1) x1 = wx; if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
    }
  }
  return Math.max(x1 - x0, z1 - z0);
}
function eligible(o, W, inCull) {
  if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.visible || o.frustumCulled === false) return false;
  if (inCull.has(o) || Array.isArray(o.material)) return false;
  const u = o.userData;
  // 12/05 二つ目：noFreeze（行列を固めない印）は外す理由にしない（動く物は 2秒の版の比べで外れる）
  if (u.unit || u.viewCullDeep || u.terrainFaceCull || u.scCell || u.noFieldCull || /Batch|vatCrowd/.test(o.name || '')) return false;
  if (o.onBeforeRender !== o.constructor.prototype.onBeforeRender && !EMPTY_FN.test(o.onBeforeRender.toString())) return false;   // 描く前に自分で何かする物（揺れ・水・形の切り替え）は触らない（中身の無い関数だけは同じ扱い）
  const g = o.geometry, p = g?.attributes?.position;
  // 12/05 F20：手放した形（_gpuRef 等）は array に触ると GPU から読み戻して描き終わりを待つので、触る前に外す（有岡・伏見で一戦に二〜六回・最大 2.2MB）
  if (!p || p._gpuRef || p._poolRef || p._sbLean || !p.array || p.array.length === 0) return false;   // 頂点を GPU だけに手放した形は升を作れない
  if (!o.isInstancedMesh && (o.castShadow || g.groups.length > 1)) return false;
  if (o.isInstancedMesh && !o.count) return false;
  if (o.isInstancedMesh && o.parent && o.parent.parent) { o.updateWorldMatrix(true, false); if (!o.matrixWorld.equals(IDENT)) return false; }   // 束の詰めは置き場の行列だけで見るので、動かした組の中の束は外す
  const ic = Math.min(g.index ? g.index.count : p.count, g.drawRange.count);
  if (ic / 3 * (o.isInstancedMesh ? o.count : 1) < MIN_TRIS) return false;
  o.updateWorldMatrix(true, false);
  return span(o) >= (o.isInstancedMesh ? MIN_SPAN_IM : MIN_SPAN);
}
// 動かない束を「画面に入る物だけ詰めて送る」へ（間引かない・遠さで切らない）。影を落とす束は 40m 内を画面の外でも残す（草木と同じ）
export function cullBundle(W, o) {
  W.viewCull([o], o.castShadow ? 40 : 0, Infinity, false);
  const e = W.cullList?.[W.cullList.length - 1];
  if (e && e.orig[0]?.m === o) e.far2 = Infinity;   // 草木の 140m の打ち切りは使わない（パソコンの遠くの塀・家・岩を消さない）＝画面の外だけ送らない
}
export function fieldCull(battle) {
  if (!battle || battle._fcDone) return;
  const W = battle.world, sc = battle.scene;
  if (!W || !sc || !((battle.t || 0) > 2)) return;
  if (typeof window !== 'undefined' && window.__apx?.nofieldcull) { battle._fcDone = true; return; }
  const inCull = new Set();
  for (const e of W.cullList || []) for (const o of e.orig) inCull.add(o.m);
  if (!battle._fcList) {
    // 一度目：候補と、その時の形の版を覚える（次に見る時まで変わらなかった物だけ当てる＝動く物を外す）
    battle._fcList = [];
    const units = new Set(); for (const un of battle.army?.units || []) if (un.mesh) units.add(un.mesh);
    walk(sc, units, (o) => { if (battle._fcList.length < MAX_N && eligible(o, W, inCull)) battle._fcList.push({ o, v: ver(o), mw: o.matrixWorld.elements.slice() }); });
    battle._fcT = battle.t;
    if (!battle._fcList.length) battle._fcDone = true;
    return;
  }
  if (battle.t - battle._fcT < 2) return;
  battle._fcDone = true;
  const done = [];
  for (const { o, v, mw } of battle._fcList) {
    o.updateWorldMatrix(true, false);
    if (!onStage(o, sc) || ver(o) !== v || o.matrixWorld.elements.some((x, i) => x !== mw[i]) || inCull.has(o)) continue;
    if (o.isInstancedMesh) cullBundle(W, o);
    else { if (window.__apx?.fcmeasure && o.geometry.index) o.userData.fcIdx = o.geometry.index.array.slice(); o.userData.fullReach = true; meshViewCull(o, 48, sc); }   // fcmeasure：前後の画素の比べ用に元の索引を残す（測る時だけ）
    done.push(o);
  }
  battle._fcList = null;
  battle._fcDoneList = done;   // 測り用（何に当てたか）
}
