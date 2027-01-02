// 12/28 T7 K1710（kaito 12/27 21:20・手本 docs/kaito_refs_all/ueda_hori_1227_1〜3.jpg）：上田城の百間堀と西虎口。既定で入・?t7ueda=0 で前。紙 docs/specs/t7_ueda_1228.md
//   百間堀＝城の北の堀を岸から岸まで 23m の水面に（東の堀と土橋は今のまま＝門前の戦の場に水を入れない）。
//   西虎口＝櫓門を二基の二重櫓が挟み、左右の堀の間の細い土橋が西へ延びる。櫓と門は今ある共通の形（castle_parts.js・props.js）だけ。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { t7def } from './t7_flag.js';
import { yaguramon, dobei, nobori } from './props.js';
import { miageKoguchi } from './castle_parts.js';
import { wallLineK } from './bhelp.js';

export const T7UEDA = t7def('t7ueda');   // 12/29 K1794：既定で入・?t7ueda=0 で前
// 12/30 K1708・K1709・K1710 の残り（尼ヶ淵の崖・東の堀・城の広さ）：既定で入・?k6ueda=0 で前。紙 docs/specs/kyou6_shiro_1230.md
//   崖＝城の南で 3.4m しか落ちなかったのを西へ行くほど深く 8.2m まで（門前から荷駄へ戻る道 x 23〜40 は 0.4m までしか変えない）。
//   堀＝東の堀の北の角（門前の戦の場の外）を百間堀とひと続きの広い水面に。　城＝西虎口の外に小泉曲輪の塀（110×62m）。
export const K6UEDA = t7def('k6ueda');
const nm = (v) => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
export const gakeFukasa = (x, z) => (K6UEDA && T7UEDA && z > 9 && x < 32 ? 4.8 * nm((32 - x) / 42) * nm((z - 9) / 8.5) : 0);
const KOI = { x0: -60, x1: -170, z0: -60, z1: 2 };   // 小泉曲輪（上田城の本丸の西の外曲輪）
// KB＝城の土塀の束（戦が作る一つ）。同じ束に積むので、塀で描く回数は増えない
export function* koizumiK(rt, KB) {
  const W = rt.world, K = KOI, lim = -((W.half || 200) - 12), x1 = Math.max(K.x1, lim);
  // 東は西虎口の土橋（z -41〜-19）へ開く。西の口は幅 8m
  yield* wallLineK(rt, [[K.x0, -44], [K.x0, K.z0], [x1, K.z0], [x1, -34]], { team: 1, hp: 1e9, name: '小泉曲輪の土塀', mesh: dobei, meshOpt: { batch: KB }, segLen: 5, h: 2.4 });
  yield* wallLineK(rt, [[x1, -26], [x1, K.z1], [K.x0, K.z1], [K.x0, -16]], { team: 1, hp: 1e9, name: '小泉曲輪の土塀', mesh: dobei, meshOpt: { batch: KB }, segLen: 5, h: 2.4 });
  for (const [x, z] of [[-64, -52], [-64, -8], [-100, -56], [-100, -3], [-135, -56], [-135, -3]]) rt.scene.add(nobori(W, x, z, 'sanada', 7));
}
const NISHI = { x: -40, z: -30 };   // 西の塀の真ん中（塀は x -40・z -60〜0）
// 堀の線を差し替える：E＝東の堀の北半分、N＝百間堀、W＝西虎口の左右
// 堀の水の色：流れの無い堀は青みの緑へ（手本 ueda_hori_1227_1 の百間堀）。共通の川の灰緑のままだと白茶けた板に見えた
const MIZU = K6UEDA ? { waterColor: [0x5c7a4e, 0x1f4032], k6hori: true } : {};
export const horiMizu = (st) => Object.assign(st, MIZU);
// 頂点の色だけでは寝た目線で空の映りに負けて灰色の板のままだった（12/30 の写真）。流れない堀は対岸の土手の緑を映すので、映りを六割にし、映る空を青緑へ寄せる。
//   杭瀬川と同じ水の上塗りの口（surfacePatch）。組みは堀の全部で一つ、読み込みの間に組む
export function horiIro(W) {
  for (const st of W.def.streams || []) {
    const m = st.k6hori && st.mesh?.material; if (!m || m.userData.surfacePatch) continue;
    m.userData.surfacePatch = (f) => f.replace('sfFres * 1.00 * sfFacet', 'sfFres * 0.6 * sfFacet').replace('float sfReflW = clamp(', 'sfSky *= vec3(0.6, 0.84, 0.72); float sfReflW = clamp(');
    m.userData.surfacePatchKey = 'k6hori'; m.needsUpdate = true;
  }
}
export const uedaHori = (gx) => [
  // 12/30 東の堀も広く：門の脇（はしごを掛け、土俵で埋める z -47.5 の所）は 9m のまま、その北から外の岸を東へ開いて 17m で百間堀へつなぐ。内の岸（塀の裾 x 24.5）は動かさない
  K6UEDA ? { pts: [[gx + 7, -37.5], [gx + 7, -50.5], [gx + 9.2, -55], [gx + 11, -61]], w: 4.5, wAt: (x, z) => 4.5 + 4 * Math.min(1, Math.max(0, (-50.5 - z) / 9)), depth: 1.9, ...MIZU }
    : { pts: [[gx + 7, -37.5], [gx + 7, -64]], w: 4.5, depth: 1.9, ...MIZU },
  { pts: [[K6UEDA ? 41 : 21, -72], [-36, -72]], w: 11.5, depth: 2.2, ...MIZU },
  { pts: [[NISHI.x - 10, -72], [NISHI.x - 10, NISHI.z - 11]], w: 7, depth: 1.9, ...MIZU },
  { pts: [[NISHI.x - 10, NISHI.z + 11], [NISHI.x - 10, 2]], w: 7, depth: 1.9, ...MIZU },
];
// 同じ材質の動かない形を一つにまとめる（櫓二基と門で描く回数が二十ほど増えていた・12/29）。まとめられない物はそのまま返す
function matome(rt, list) {
  const G = new Map(), rest = [];
  for (const root of list) {
    root.updateMatrixWorld(true); let ok = true; const ms = [];
    root.traverse((o) => { if (o.isMesh) { if (o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.children.length || o.geometry.morphAttributes?.position) ok = false; else ms.push(o); } else if (o.isLight || o.isSprite || o.isPoints || o.isLOD) ok = false; });
    if (!ok) { rest.push(root); continue; }
    for (const o of ms) { if (!o.visible) continue; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld); const k = o.material.uuid + '|' + Object.keys(g.attributes).sort().map((a) => a + g.attributes[a].itemSize + g.attributes[a].array.constructor.name).join(); if (!G.has(k)) G.set(k, { mat: o.material, gs: [] }); G.get(k).gs.push(g); }
  }
  for (const { mat, gs } of G.values()) { const g = gs.length > 1 ? mergeGeometries(gs) : gs[0]; if (!g) continue; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = false; m.name = '西虎口'; rest.push(m); }
  return rest;
}
export function nishiKoguchi(rt) {
  const W = rt.world, out = miageKoguchi(rt, NISHI.x, NISHI.z, { face: Math.PI, half: 10.5, out: 2.4, dai: 4.6, shadow: false });
  try { out.push(yaguramon(W, NISHI.x, NISHI.z, 6, -Math.PI / 2, { noKit: true })); } catch (e) { console.warn(e); }
  try { return matome(rt, out); } catch (e) { console.warn(e); return out; }
}
