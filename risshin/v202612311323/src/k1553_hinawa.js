// K1553（kaito 12/26「火縄銃っぽくして、これじゃただの銃」「狙いを定める時の一人称視点こんな感じに」・手本 docs/kaito_refs_all/k1553_tehon1〜3_1226.png）
//   狙撃銃の丸い窓をやめ、火縄銃に頬を付けて筒の上から覗く絵にする。鉄砲は兵が持つ本物の形（asset_weapons の Tanegasima）、
//   手は置き場の MakeHuman の手を握りの姿に曲げた物（k1553_te.js）。全部を一つの形に束ね、兵と同じ材質で一回で描く（新しい描き方を増やさない）。
//   足した小物は目当の板・筒の真鍮の帯だけ。目当の形の手本は docs/k1553_meate.md。?try=1 の裏・?k1553=0 で前
import * as THREE from 'three';
import { P, merge, MK, MAT, EMBER_GEO, EMBER_MAT, UNIT_NIGHT_SKY } from './units_model.js';
import { weaponMesh } from './units.js';
import { reduceMotion } from './settings.js';
import { uttaGunCam } from './k1889_utta.js';
import TE from './k1553_te.js';
export const K1553 = typeof window !== 'undefined' && !(window.__k71off ? window.__k71off('k1553') : true);
// 覗く目の所（鉄砲の座標。+x＝右・+y＝上・+z＝筒先）と、先目当の先
export const EYE = [0, 0.066, -0.235], TIP = [0, 0.0585, 0.985];
// 構えるまでの姿（右下から奥へ伸びる）：カメラから見た鉄砲のずれと傾き
export const LOW = { p: [0.15, -0.15, -0.1], r: [0.1, 0.3, -0.12] };
const u8 = (s) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
function handGeo(k) {
  const D = TE[k], q = new Int16Array(u8(D.P).buffer), C = u8(D.C), n = q.length / 3, pos = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) pos[i] = q[i] / 40000;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.5), 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(u8(D.I).buffer), 1));
  g.computeVertexNormals();
  P(g, 0xb58c68, { mk: MK.skin, dirt: 0.2 });
  const c = new THREE.Color(), a = g.attributes.color, b = g.attributes.col2;
  for (let i = 0; i < n; i++) { c.setRGB(C[i * 3] / 255 * 0.86, C[i * 3 + 1] / 255 * 0.8, C[i * 3 + 2] / 255 * 0.74, THREE.SRGBColorSpace); a.setXYZ(i, c.r, c.g, c.b); b.setXYZ(i, c.r, c.g, c.b); }
  return g;
}
// 籠手の袖：手首から肘へ広がる布の筒（皺は輪ごとの太さの揺れ）。絵は兵の籠手と同じ升
function sleeve(k) {
  const D = TE[k], w = new THREE.Vector3(...D.wrist), f = new THREE.Vector3(...D.fore), a = new THREE.Vector3(0, 1, 0).cross(f).normalize(), b = f.clone().cross(a), NU = 18, NV = 14, pos = [], uv = [], ix = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
    const v = j / NV, t = i / NU * Math.PI * 2, r = (j === 0 ? 0.021 : j === 1 ? 0.03 : 0.032 + 0.024 * v) * (1 + 0.05 * Math.sin(v * 21 + Math.sin(t) * 1.5)), d = (k === 'R' ? -0.012 : 0.012) + v * 0.3;
    pos.push(w.x + f.x * d + (a.x * Math.cos(t) + b.x * Math.sin(t)) * r, w.y + f.y * d + (a.y * Math.cos(t) + b.y * Math.sin(t)) * r, w.z + f.z * d + (a.z * Math.cos(t) + b.z * Math.sin(t)) * r);
    uv.push(i / NU, v);
  }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const q = j * (NU + 1) + i, e = q + NU + 1; ix.push(q, q + 1, e, q + 1, e + 1, e); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  return P(g, 0x26303f, { mk: MK.cloth, reg: 'kote', c2: 0x3a3e42, mk2: MK.iron, dirt: 0.25 });
}
// 兵の鉄砲の形を写し、雨覆の板を外し、間近で見る色に：台木は木目の茶・筒は黒い鉄（元の金具の真鍮はそのまま）
function gunGeo() {
  const g = weaponMesh('gun').geometry, A = g.attributes, ix = g.index, NV = WEAPONS_N, q = new THREE.BufferGeometry();
  const n = Math.min(NV, A.position.count), pos = A.position, mtl = A.mtl;
  for (const k of ['position', 'normal', 'uv', 'mtl', 'color', 'col2']) { const a = A[k], w = a.itemSize, o = new Float32Array(n * w); for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) o[i * w + j] = a.getComponent(i, j); q.setAttribute(k, new THREE.BufferAttribute(o, w)); }
  const I = []; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), c = ix.getX(i + 2); if (a < n && b < n && c < n) I.push(a, b, c); }
  q.setIndex(I);
  const col = q.attributes.color, c2 = q.attributes.col2, uv = q.attributes.uv, m = q.attributes.mtl;
  for (let i = 0; i < n; i++) {
    const kind = Math.round((mtl.getX(i) - 0.2) / 9), r = col.getX(i), gr = col.getY(i), x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (kind === MK.iron && z > 0.14 && Math.abs(x) < 0.0165) { for (const c of [col, c2]) c.setXYZ(i, 0.016, 0.015, 0.0155); }
    else if (r > 0.3 && z > -0.12) { const l = r * 0.72; for (const c of [col, c2]) c.setXYZ(i, l, l * 0.66, l * 0.24); m.setX(i, MK.gold * 9 + 0.35); }   // 地板・火挟み・ばねは真鍮
    else if (kind !== MK.gold && kind !== MK.iron && r > gr * 2) {
      col.setXYZ(i, 0.115, 0.046, 0.017); c2.setXYZ(i, 0.05, 0.018, 0.007); m.setX(i, MK.wood * 9 + 0.25);
      // 木目の升（兵の絵の一枚の中の wood）を台木の長さに沿って敷く
      uv.setXY(i, (256 + 6 + 244 * (z + 0.21) / 1.25) / 2048, 1 - (896 + 8 + 112 * Math.min(1, Math.max(0, (x + 0.022) / 0.044 * 0.6 + (0.06 - y) / 0.11 * 0.4))) / 1024);
    }
  }
  return q;
}
const WEAPONS_N = 3014;   // 元の鉄砲の頂点の数（この後ろは兵の鉄砲に焼き込んだ雨覆の板）
// 筒と台木をとめる真鍮の帯（薄い八角の輪）
const band = (z) => { const g = new THREE.CylinderGeometry(1, 1, 0.011, 8, 1, false); g.rotateY(Math.PI / 8); g.rotateX(Math.PI / 2); g.scale(0.0192, 0.0275, 1); g.translate(0, 0.0215, z); return P(g, 0xa8893f, { mk: MK.gold, dirt: 0.2 }); };
export function hinawaGeometry() {
  return merge([gunGeo(), band(0.42), band(0.62), band(0.84), handGeo('R'), handGeo('L'), sleeve('R'), sleeve('L')]);
}
let V = null;
const _m = new THREE.Matrix4(), _a = new THREE.Vector3(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _t = new THREE.Vector3(), _r = new THREE.Matrix4(), _one = new THREE.Vector3(1, 1, 1);
const FLIP = new THREE.Matrix4().makeScale(1, 1, -1);
export function hinawaMake() {
  if (V) return V;
  const root = new THREE.Group(); root.matrixAutoUpdate = false; root.visible = false; root.name = 'k1553';
  // 兵の材質の写し（描き方の組は兵と同じ物を使い回す＝足さない）。夜は目の前の筒と手だけが明るく浮かないよう、色を夜の深さで沈める
  const mat = MAT.clone(); mat.onBeforeCompile = (sh, r) => { MAT.onBeforeCompile(sh, r); for (const k of ['uNightContour', 'uNearContour']) if (sh.uniforms[k]) sh.uniforms[k] = { value: 0 }; };   // 遠目の兵を夜に浮かせる縁の補光は、目の前の鉄砲には掛けない
  mat.customProgramCacheKey = () => MAT.customProgramCacheKey();
  const gun = new THREE.Mesh(hinawaGeometry(), mat); gun.frustumCulled = false; gun.castShadow = gun.receiveShadow = false;
  root.add(gun);
  // 火縄の火（火挟みの先で小さく赤く光る）・狙いが敵に乗った時だけ先目当の先に灯る小さな印
  const em = new THREE.Mesh(EMBER_GEO, EMBER_MAT); em.position.set(0.0258, 0.0625, 0.176);
  const dot = new THREE.Mesh(EMBER_GEO, EMBER_MAT); dot.position.set(TIP[0], TIP[1] + 0.0005, TIP[2]);
  EMBER_GEO.computeBoundingSphere(); const R = EMBER_GEO.boundingSphere.radius; em.userData.s = 0.0045 / R; dot.scale.setScalar(0.0042 / R); dot.visible = false;
  // 火縄の細い煙：一枚の細い板（絵はここで一度だけ描く）
  const c = document.createElement('canvas'); c.width = 32; c.height = 128; const x = c.getContext('2d');
  for (let i = 0; i < 128; i++) { const v = i / 127, w = 2 + 9 * (1 - v), cx = 16 + Math.sin(v * 9) * 5 * (1 - v); const g = x.createLinearGradient(cx - w, 0, cx + w, 0), a = 0.5 * Math.min(1, v * 2.2) * (v > 0.97 ? 0.4 : 1); g.addColorStop(0, 'rgba(225,225,222,0)'); g.addColorStop(0.5, `rgba(225,225,222,${a})`); g.addColorStop(1, 'rgba(225,225,222,0)'); x.fillStyle = g; x.fillRect(0, i, 32, 1); }
  const sg = new THREE.PlaneGeometry(0.03, 0.12); sg.translate(0, 0.06, 0); sg.scale(1, 1, -1);
  const sm = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0.6, side: THREE.DoubleSide, fog: false }));
  sm.position.set(0.0258, 0.064, 0.177); sm.renderOrder = 8;
  for (const o of [em, dot, sm]) { o.frustumCulled = false; root.add(o); }
  return (V = { root, gun, em, dot, sm });
}
// 鉄砲の置き方：k＝0 構えるまで（右下）・1 頬付け。kick＝放った反動
export function hinawaPlace(cam, k, kick, t = 0) {
  const s = k * k * (3 - 2 * k), l = 1 - s, tilt = Math.atan2(EYE[1] - TIP[1], TIP[2] - EYE[2]);
  // 先目当の先が画面の真ん中（弾の行く所）に来る傾き
  _q.setFromEuler(_e.set(tilt + LOW.r[0] * l + kick * 0.012, LOW.r[1] * l, LOW.r[2] * l, 'YXZ'));
  _t.set(LOW.p[0] * l, LOW.p[1] * l + kick * 0.006, LOW.p[2] * l + kick * 0.035);
  _m.compose(_t, _q, _one).multiply(FLIP).multiply(_r.makeTranslation(-EYE[0], -EYE[1], -EYE[2]));
  V.em.scale.setScalar(V.em.userData.s * (1 + 0.14 * Math.sin(t * 7.3) + 0.08 * Math.sin(t * 17)));
  V.sm.scale.set(1 + 0.18 * Math.sin(t * 1.7), 1 + 0.08 * Math.sin(t * 2.3), 1); V.sm.rotation.z = 0.12 * Math.sin(t * 0.9) - 0.08;
  V.root.matrix.multiplyMatrices(cam.matrixWorld, _m);
  V.root.matrixWorldNeedsUpdate = true;
}
// 毎コマの構えの進み（player_ranged.js rangedUpdate）。0 下げた姿 → 1 頬付け。一人称でない間は下げた姿から
export function hinawaStep(p, dt) {
  hinawaMake();
  const aim = (p.aiming && p.gunLoaded) || !!p.shot || p.gunSightUntil > p.rt.t;
  p._k53k = p.fpK < 0.3 ? 0 : Math.max(0, Math.min(1, (p._k53k || 0) + (aim ? 1 : -1) * dt / 0.28));
  // 放った時：筒が跳ね、肩へ押される（動きを減らす設定では三割）
  p._k53kick = p._k53load && !p.gunLoaded ? (reduceMotion() ? 0.3 : 1) : (p._k53kick || 0) * Math.exp(-dt * 7);
  p._k53load = p.gunLoaded;
}
// 描く直前に呼ぶ（player_view.js fpHide）。出したら true（込めの間は出さず、今までの体の手と筒を見せる）
export function hinawaShow(p, cam) {
  if (!V || !(p.gunLoaded || p._k53k > 0)) return false;
  if (V.root.parent !== p.rt.scene) p.rt.scene.add(V.root);
  const o = p.stickTo || p.flightTarget;
  V.dot.visible = p._k53k > 0.95 && p.gunLoaded && !!(o && o.alive);
  hinawaPlace(uttaGunCam(p, cam), p._k53k, p._k53kick, p.rt.t);
  V.gun.material.color.setScalar(1 - 0.3 * Math.min(1, UNIT_NIGHT_SKY.value));
  V.root.updateMatrixWorld(true);
  return (V.root.visible = true);
}
export function hinawaHide() { if (V) V.root.visible = false; }
