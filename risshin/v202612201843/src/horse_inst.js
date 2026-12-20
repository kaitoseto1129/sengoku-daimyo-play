// K809c（12/07 クラウド・関ヶ原 任務5 の携帯の描く回数）：近い骨入りの馬（humans_horse_tack.js の makeRealHorse）の体と鬣を、
//   同じ形・同じ毛色の材質が二頭より多く並ぶ時は、馬ごとの骨の行列を一つの DataTexture に詰め、一つの InstancedMesh で描く（影も同じ）。
//   今までは一頭ごとに体と鬣を一回ずつ・影も一回ずつ描いていた（同じ毛色の五頭なら本描き 10・影 10 → 本描き 2・影 2）。
//   骨の行列は three が骨入りの皮を描く時と同じ物（Skeleton.update の boneMatrices に、その皮の bindMatrixInverse と bindMatrix を掛けた物）を
//   一頭一行に置くだけで、形・材質・毛色・動き・遠めの形の選び方（体の onBeforeRender）・影の形（main.js の影の描き込みの horseShadowLod）は前と同じ。
//   本描きの束は画面の内の馬だけ・影の束は影を落とす馬を全部（元の皮も影は画面の外の馬を描いていた）。一頭だけの組は元の皮のまま。
//   元の皮は描く間だけ layers を空にして隠し（tiny_cull.js と同じ手）、描き終わりに戻す。?k809c=0 で前の通り（window.__apx.k809coff でも）
import * as THREE from 'three';
import { deferBlocks } from './compile_defer.js';
import { f72Mark } from './f72_rows.js';

const QS = typeof location !== 'undefined' ? location.search : '';
export const HINST = { on: !/[?&]k809c=0/.test(QS), horses: null, n: 0, main: 0, shadow: 0, groups: 0, rows: 0, wait: 0, err: null };
const MIN = () => (typeof window !== 'undefined' && window.__apx?.k809c1 ? 1 : 2);   // 測り（道具）：一頭の組も束にして描き方を確かめる
const off = () => !HINST.on || !!(typeof window !== 'undefined' && window.__apx?.k809coff) || !!HINST.err;
// 12/12 F12（1.11・関ヶ原 k06「味方の騎馬の馬の体が消え、鞍・房・面繋だけが宙に浮く」・三回に一回ほど）：画面の内で本描きの束に入らなかった馬
//   （同じ形・毛色の馬が画面に一頭だけ＝元の皮で描く馬）を、影の束が束ねて元の皮を隠すと、その馬の体が本描きに出ないコマがあった（同じコマで K809c を切ると出る）。
//   画面の内で元の皮のまま描く馬は影も元の皮で描く（影の束に入れない）。形・色・大きさは変えない。既定は入（12/12）・?f12hs=0 で前の通り
const F12HS_Q = !/[?&]f12hs=0(&|$)/.test(QS);   // 12/12 司令塔：関所 --all 通（218 戦）の後に既定入り。?f12hs=0 で前
const f12hs = () => F12HS_Q || !!(typeof window !== 'undefined' && window.__apx?.f12hs);   // 測り（道具）：同じコマで入・切を比べる
const ONSOLO = new Set();   // F12HS：このコマ、画面の内で元の皮のまま描く体と鬣

// three の骨入りの描き方（USE_SKINNING）を使うための骨組の代わり（骨の絵は下の一枚・毎コマここで詰める）
class InstSkel {
  constructor() { this.boneTexture = null; this.bones = []; this.boneInverses = []; this.boneMatrices = null; this.uuid = THREE.MathUtils.generateUUID(); }
  update() {}
  computeBoneTexture() { return this; }
  dispose() {}
}
const SKEL = new InstSkel();
class HIMesh extends THREE.InstancedMesh {
  constructor(geo, mat, n) {
    super(geo, mat, n);
    this.isSkinnedMesh = true;
    this.skeleton = SKEL;
    this.bindMatrix = new THREE.Matrix4();
    this.bindMatrixInverse = new THREE.Matrix4();
    this.bindMode = 'attached';
    this.frustumCulled = false;
    this.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.matrixAutoUpdate = false;
    this.userData.noTinyCull = true;
    this.name = 'horseInst';
  }
}

// 一頭ごとの aIB.w＝骨の絵の行。骨の行列はその行の「骨の番号×4」の所
const GLSL_BM = `
#ifdef USE_SKINNING
attribute vec4 aIB;
mat4 hiBM(const in float i) {
  int x = int(i) * 4, y = int(aIB.w);
  return mat4(texelFetch(boneTexture, ivec2(x, y), 0), texelFetch(boneTexture, ivec2(x + 1, y), 0), texelFetch(boneTexture, ivec2(x + 2, y), 0), texelFetch(boneTexture, ivec2(x + 3, y), 0));
}
#endif`;
const SKB = '#ifdef USE_SKINNING\nmat4 boneMatX = hiBM(skinIndex.x);\nmat4 boneMatY = hiBM(skinIndex.y);\nmat4 boneMatZ = hiBM(skinIndex.z);\nmat4 boneMatW = hiBM(skinIndex.w);\n#endif';
function instShader(sh) {
  if (!sh.vertexShader.includes('#include <skinbase_vertex>')) throw new Error('骨の所が無い');
  sh.vertexShader = sh.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + GLSL_BM).replace('#include <skinbase_vertex>', SKB);
}
const MM = new WeakMap();
function instMat(src) {
  let v = MM.get(src);
  if (v) return v;
  v = src.clone();
  const pre = src.onBeforeCompile, key = src.customProgramCacheKey();
  v.onBeforeCompile = (sh, r) => {
    pre.call(v, sh, r);
    instShader(sh);
    // 鬣・尾の曲げと毛の向き（humans_horse_materials.js）は一つの皮の行列（modelMatrix）だけを見ていた。束では一頭ずつの行列（instanceMatrix）も掛ける。
    //   鏡写しの束は modelMatrix が x 反転・instanceMatrix にも同じ反転が入る（掛けると元の皮の行列と同じ）
    sh.vertexShader = sh.vertexShader
      .split('mat3(modelMatrix) * (skinMatrix').join('mat3(modelMatrix * instanceMatrix) * (skinMatrix')
      .split('modelMatrix[3].x * 1.7 + modelMatrix[3].z * 1.3').join('(modelMatrix * instanceMatrix)[3].x * 1.7 + (modelMatrix * instanceMatrix)[3].z * 1.3')
      .split('viewMatrix * (modelMatrix * vec4(transformed, 1.0) + vec4(hairDW, 0.0))').join('viewMatrix * (modelMatrix * instanceMatrix * vec4(transformed, 1.0) + vec4(hairDW, 0.0))')
      .split('vHT = normalize(normalMatrix * hT)').join('vHT = normalize(normalMatrix * mat3(instanceMatrix) * hT)');
    // 毛色ごとの値（材質の色・鬣の色の比・葦毛や脚先の印・白斑）は一頭ずつの値（aIA・aIB・aIFx・aIMane）から読む。毛色の違う馬も同じ束へ
    sh.vertexShader = 'attribute vec4 aIA, aIFx;\nattribute vec3 aIMane;\nvarying vec4 vIA, vIFx;\nvarying vec3 vIPR, vIMane;\n' + sh.vertexShader.replace('void main() {', 'void main() {\n vIA = aIA; vIFx = aIFx; vIPR = aIB.xyz; vIMane = aIMane;');
    let f = 'varying vec4 vIA;\n' + sh.fragmentShader;
    const swap = (a, b) => { if (!f.includes(a)) throw new Error('毛色の所が無い：' + a.slice(0, 24)); f = f.replace(a, b); };
    // 材質の値（uniform）だった所は、同じ名の普通の変数にして main の頭で一頭ずつの値を入れる
    let set = 'diffuse = vIA.rgb;';
    swap('uniform vec3 diffuse;', 'vec3 diffuse;');
    if (f.includes('uniform vec3 uPR;')) { swap('uniform vec3 uPR;\nuniform vec4 uFx;\nuniform float uPts, uGrime, uWet;\n', 'uniform float uGrime, uWet;\nvarying vec4 vIFx;\nvarying vec3 vIPR;\nvec3 uPR;\nvec4 uFx;\nfloat uPts;\n'); set += ' uPR = vIPR; uFx = vIFx; uPts = vIA.a;'; }
    if (f.includes('uniform vec3 uMane;')) { swap('uniform vec3 uMane;\n', 'varying vec3 vIMane;\nvec3 uMane;\n'); set += ' uMane = vIMane;'; }
    swap('void main() {', 'void main() {\n ' + set);
    sh.fragmentShader = f;
  };
  v.customProgramCacheKey = () => 'k809c|' + key;
  MM.set(src, v);
  return v;
}
let depthMat = null;
function instDepth() {
  if (!depthMat) {
    depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depthMat.onBeforeCompile = (sh) => instShader(sh);
    depthMat.customProgramCacheKey = () => 'k809cDepth';
  }
  return depthMat;
}

// ---- 骨の絵（一頭一行・幅＝骨の数×4） ----
let tex = null, data = null, texW = 0, texH = 0, nRow = 0, RR = null;
const rowOf = new Map();   // 骨組 → 行（このコマ）
const _a = new THREE.Matrix4();
function rowFor(B) {
  const sk = B.skeleton;
  let row = rowOf.get(sk);
  if (row !== undefined) return row;
  const nb = sk.bones.length, W = nb * 4;
  if (!tex || texW !== W || nRow >= texH) {
    const H = Math.max(16, texH * (texW === W ? 2 : 1));
    const nd = new Float32Array(W * H * 4);
    if (data && texW === W) nd.set(data);
    if (tex) tex.dispose();
    data = nd; texW = W; texH = H;
    tex = new THREE.DataTexture(data, W, H, THREE.RGBAFormat, THREE.FloatType);
    tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.name = 'horseInstBones';
    SKEL.boneTexture = tex;
  }
  row = nRow++;
  rowOf.set(sk, row);
  // three が骨入りの皮を描く前と同じ（projectObject の skeleton.update）。目・蹄の皮も同じ骨組なので、このコマはもう直させない
  sk.update();
  if (RR) sk.frame = RR.info.render.frame;
  const bm = sk.boneMatrices, L = B.bindMatrixInverse, BM = B.bindMatrix, id = B._k809id;
  for (let i = 0; i < nb; i++) {
    _a.fromArray(bm, i * 16).premultiply(L);
    if (!id) _a.multiply(BM);
    _a.toArray(data, (row * W + i * 4) * 4);
  }
  tex.needsUpdate = true;
  f72Mark(data, W, texH, row);   // 12/19 F72（?f72rows=1 の時だけ）：このコマに書いた行までだけ送る（f72_rows.js）
  HINST.rows = nRow;
  return row;
}

// ---- 束（形×材質の種類×鏡写し。毛色は一頭ずつの値） ----
let groups = new Map(), poolScene = null;
// 材質の種類（描き方が同じ物）：毛色だけ違う材質は一つの束の材質（最初に出た物の写し）で描く
const KIND = new Map();
function kindOf(src) {
  const k = src.type + '|' + src.customProgramCacheKey() + '|' + src.side + '|' + (src.map ? src.map.id : 0) + '|' + (src.normalMap ? src.normalMap.id : 0) + '|' + src.roughness + '|' + src.metalness + '|' + src.envMapIntensity + '|' + src.transparent + '|' + src.opacity;
  let c = KIND.get(k);
  if (!c) KIND.set(k, c = { k, src });
  return c;
}
// 毛色ごとの値：材質の色と、onBeforeCompile が渡す uniforms（uPR・uPts・uFx・uMane）。一度だけ空の描き方で呼んで受け取る
const VALS = new WeakMap();
function valsOf(src) {
  let v = VALS.get(src);
  if (v) return v;
  const sh = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  src.onBeforeCompile(sh, RR);
  const U = sh.uniforms, c = src.color, pr = U.uPR?.value, fx = U.uFx?.value, mn = U.uMane?.value;
  v = { a: [c.r, c.g, c.b, U.uPts ? U.uPts.value : 0], b: pr ? [pr.x, pr.y, pr.z] : [0, 0, 0], fx: fx ? [fx.x, fx.y, fx.z, fx.w] : [0, 0, 0, 0], mane: mn ? [mn.r, mn.g, mn.b] : [0, 0, 0] };
  VALS.set(src, v);
  return v;
}
const ATT = [['aIA', 4], ['aIB', 4], ['aIFx', 4], ['aIMane', 3]];
function setAtts(G, cap) {
  for (const [nm, sz] of ATT) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * sz), sz);
    a.setUsage(THREE.DynamicDrawUsage);
    G.im.geometry.setAttribute(nm, a);
    G[nm] = a;
  }
}
function groupFor(map, src, geo, neg, scene, shadow) {
  const K = kindOf(src);
  const gk = geo.id + ':' + K.k + (neg ? 'm' : '') + (shadow ? 's' : '');
  let G = map.get(gk);
  if (G) return G;
  const cap = 16;
  const g = new THREE.BufferGeometry();
  if (geo.index) g.setIndex(geo.index);
  for (const name in geo.attributes) g.setAttribute(name, geo.attributes[name]);
  g.drawRange = geo.drawRange;
  g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox;
  const im = new HIMesh(g, instMat(K.src), cap);
  im.customDepthMaterial = instDepth();
  im.castShadow = shadow; im.receiveShadow = true;   // 元の皮（体・鬣）は影を受ける
  im.count = 0; im.visible = false;
  if (neg) im.matrix.makeScale(-1, 1, 1);
  im.matrixWorld.copy(im.matrix);
  scene.add(im);
  G = { im, cap, n: 0, list: [], shadow };
  setAtts(G, cap);
  map.set(gk, G);
  HINST.groups = map.size;
  return G;
}
function grow(G, need) {
  if (need <= G.cap) return;
  const cap = Math.max(need, G.cap * 2), im = G.im;
  setAtts(G, cap);
  const mi = new THREE.InstancedBufferAttribute(new Float32Array(cap * 16), 16);
  mi.setUsage(THREE.DynamicDrawUsage);
  im.instanceMatrix = mi;
  G.cap = cap;
}
const _S = new THREE.Matrix4().makeScale(-1, 1, 1), _M = new THREE.Matrix4();
function det3(e) { return e[0] * (e[5] * e[10] - e[9] * e[6]) - e[4] * (e[1] * e[10] - e[9] * e[2]) + e[8] * (e[1] * e[6] - e[5] * e[2]); }
function fill(G) {
  const n = G.list.length;
  grow(G, n);
  const ma = G.im.instanceMatrix.array, A = G.aIA.array, B = G.aIB.array, F = G.aIFx.array, M = G.aIMane.array;
  for (let i = 0; i < n; i++) {
    const m = G.list[i], v = valsOf(m.material);
    _M.copy(m.matrixWorld);
    if (G.neg) _M.premultiply(_S);
    _M.toArray(ma, i * 16);
    A[i * 4] = v.a[0]; A[i * 4 + 1] = v.a[1]; A[i * 4 + 2] = v.a[2]; A[i * 4 + 3] = v.a[3];
    B[i * 4] = v.b[0]; B[i * 4 + 1] = v.b[1]; B[i * 4 + 2] = v.b[2]; B[i * 4 + 3] = rowFor(m._k809b);
    F[i * 4] = v.fx[0]; F[i * 4 + 1] = v.fx[1]; F[i * 4 + 2] = v.fx[2]; F[i * 4 + 3] = v.fx[3];
    M[i * 3] = v.mane[0]; M[i * 3 + 1] = v.mane[1]; M[i * 3 + 2] = v.mane[2];
  }
  G.im.count = n;
  G.im.instanceMatrix.needsUpdate = true;
  for (const [nm] of ATT) G[nm].needsUpdate = true;
}

// ---- 隠した元の皮（描き終わりに戻す） ----
const HID = [];
function hide(m) { if (m.layers.mask) { HID.push(m, m.layers.mask); m.layers.mask = 0; } }
function unhide(m) { for (let i = 0; i < HID.length; i += 2) if (HID[i] === m) { m.layers.mask = HID[i + 1]; HID.splice(i, 2); return; } }
function restoreAll() { for (let i = 0; i < HID.length; i += 2) HID[i].layers.mask = HID[i + 1]; HID.length = 0; }

// この馬の体と鬣は束にできるか（骨組と行列が同じ・一度だけ調べる）
function okR(R) {
  if (R._k809ok !== undefined) return R._k809ok;
  const B = R.meshes.body, Hm = R.meshes.hair;
  let ok = !!(B && Hm && B.isSkinnedMesh && Hm.isSkinnedMesh && B.skeleton && Hm.skeleton === B.skeleton && Hm.parent === B.parent &&
    Hm.matrix.equals(B.matrix) && Hm.bindMatrix.equals(B.bindMatrix) && B.bindMode === 'attached' && Hm.bindMode === 'attached');
  if (ok) for (const m of [B, Hm]) { m._k809b = B; }
  if (ok) B._k809id = B.bindMatrix.equals(_I);
  R._k809ok = ok;
  return ok;
}
const _I = new THREE.Matrix4();
function shownIn(o, scene) {
  let top = o;
  for (let p = o; p; p = p.parent) { if (!p.visible) return false; top = p; }
  return top === scene;
}

const ENT = [];   // このコマの骨入りの馬（本人の馬を除く）
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4();
const MAIN = new Map();   // 鍵 → 皮の並び（使い回す）
function bucket(map, m, scene, shadow) {
  const mat = m.material;
  if (!mat || Array.isArray(mat) || !mat.visible) return;
  const neg = det3(m.matrixWorld.elements) < 0;
  const G = groupFor(groups, mat, m.geometry, neg, scene, shadow);
  G.neg = neg;
  if (!map.has(G)) { map.set(G, G.list); G.list.length = 0; }
  G.list.push(m);
}

// 描く直前（battle.js の scene.onBeforeRender・行列を新しくした後）
export function hinstBefore(r, scene, cam, playerHorse, mainCam) {
  restoreAll();
  for (const G of groups.values()) { G.im.visible = false; G.im.count = 0; G.list.length = 0; }
  ENT.length = 0; rowOf.clear(); nRow = 0; RR = r; ONSOLO.clear();
  HINST.n = HINST.main = HINST.shadow = HINST.wait = HINST.rows = 0;
  const hs = HINST.horses;
  if (off() || !hs || !hs.size || cam !== mainCam || cam.isOrthographicCamera) return;
  try {
    if (poolScene !== scene) { for (const G of groups.values()) { G.im.removeFromParent(); G.im.dispose(); } groups = new Map(); poolScene = scene; }
    _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
    MAIN.clear();
    for (const h of hs) {
      if (h === playerHorse) continue;
      const R = h.userData.horse?.real;
      if (!R || !R.on || R.showWait || !okR(R)) continue;
      const B = R.meshes.body, Hm = R.meshes.hair;
      if (typeof window !== 'undefined' && window.__hinstExpose) (window.__hinstWhy ||= new Map()).set(B, { f: window.__hinstFrame = (window.__hinstFrame || 0), m: B.layers.mask, s: shownIn(B, scene), l: B.layers.test(cam.layers), fr: _fr.intersectsObject(B), w: !!R.showWait, hv: Hm.visible, hm: Hm.layers.mask });   // 測り（道具）
      if (!B.layers.mask || !shownIn(B, scene)) continue;
      ENT.push(R);
      // three の projectObject と同じ：層・画面の内（皮の球）で、描く前の形の選び（onBeforeRender）を先に済ませる
      if (B.layers.test(cam.layers) && (!B.frustumCulled || _fr.intersectsObject(B))) { B.onBeforeRender(r, scene, cam, B.geometry, B.material, null); bucket(MAIN, B, scene, false); }
      if (Hm.visible && Hm.layers.mask && Hm.layers.test(cam.layers) && (!Hm.frustumCulled || _fr.intersectsObject(Hm))) { Hm.onBeforeRender(r, scene, cam, Hm.geometry, Hm.material, null); bucket(MAIN, Hm, scene, false); }
    }
    if (typeof window !== 'undefined' && window.__hinstExpose) window.__hinstFrame = (window.__hinstFrame || 0) + 1;
    if (typeof window !== 'undefined' && window.__hinstExpose) window.__hinstInt = { groups, MAIN, rowOf, tex: () => tex, data: () => data, texW, texH, nRow };   // 測り（道具・12/12 F12 馬の体が消える）：中を見るだけ
    if (typeof window !== 'undefined' && window.__hinstDbg) window.__hinstDbg = { ent: ENT.length, main: [...MAIN].map(([G, l]) => G.im.geometry.attributes.position.count + '/' + G.im.material.id + '/' + new Set(l.map((m) => m.material.id)).size + (G.neg ? 'm' : '') + ' x' + l.length) };   // 測り（道具）
    for (const [G, list] of MAIN) {
      if (list.length < MIN()) { if (f12hs()) for (const m of list) ONSOLO.add(m); list.length = 0; continue; }
      // 束の描き方がまだ組み上がっていない間（compile_defer が裏で組む）は元の皮のまま。束は数0で出して組ませる
      G.im.visible = true;
      if (deferBlocks(G.im)) { if (f12hs()) for (const m of list) ONSOLO.add(m); list.length = 0; HINST.wait++; continue; }
      const pg = r.properties.get(G.im.material).currentProgram;
      if (pg && pg.diagnostics && pg.diagnostics.runnable === false) throw new Error('束の描き方が組めない');   // 組めない時は元の皮へ戻す（下の catch）
      for (const m of list) hide(m);
      fill(G);
      HINST.main += list.length; HINST.n++;
    }
  } catch (e) {
    HINST.err = String(e && e.message || e).slice(0, 160); console.warn('馬の骨の束を止めました（元の皮のまま）', e);
    restoreAll(); for (const G of groups.values()) { G.im.visible = false; G.im.count = 0; }
  }
}
// 影の描き込みの間（main.js の影の包みの中・humans_horses.js の horseShadowLod から）。本描きの並びは描く前に出来ているので、ここで隠し・戻すのは影だけに効く
const SH = new Map();
// 12/11 改修02：戦の終わりに前の戦の場面を掴み続けない
export function hinstRelease() { ENT.length = 0; for (const G of groups.values()) { try { G.im.removeFromParent(); G.im.dispose(); } catch (e) {} } groups = new Map(); poolScene = null; }
export function hinstShadow(on) {
  if (!on) { for (const G of groups.values()) if (G.shadow) { G.im.visible = false; G.im.count = 0; } return; }
  if (!ENT.length || off() || (typeof window !== 'undefined' && window.__apx?.k809cnosh)) return;   // k809cnosh：測り（道具）
  try {
    SH.clear();
    const scene = poolScene;
    for (const R of ENT) {
      for (const m of [R.meshes.body, R.meshes.hair]) {
        unhide(m);   // 本描きで隠した皮も、影は影の組で決め直す
        if (!m.visible || !m.castShadow || !m.layers.mask || !shownIn(m, scene)) continue;
        if (f12hs() && ONSOLO.has(m)) continue;
        bucket(SH, m, scene, true);
      }
    }
    for (const [G, list] of SH) {
      if (list.length < MIN()) { list.length = 0; continue; }
      for (const m of list) hide(m);
      fill(G);
      G.im.visible = true;
      HINST.shadow += list.length;
    }
  } catch (e) {
    HINST.err = String(e && e.message || e).slice(0, 160); console.warn('馬の骨の束（影）を止めました', e);
  }
}
// 描き終わり（battle.js の scene.onAfterRender）
export function hinstAfter() {
  restoreAll();
  for (const G of groups.values()) G.im.visible = false;
}
if (typeof window !== 'undefined') window.__hinst = HINST;

// 12/12 F12（?f12hwarm・司令塔の決め）：支度の見本（battle_programs.js）に、束の描き方（体・鬣の Standard と影の k809cDepth）を一頭分出す。
//   開戦の 0〜13 秒に束が初めて描かれる時に組まれていた（d11・k06・d15・稲葉山で一つ 5〜30ms・F20 の数え）。見本は描かない一頭分の束で、
//   元の皮と同じ形（今の形・遠めの形・鬣を合わせた遠めの形）を借りるだけ。描く物は変えない
const K1215HD = !/[?&]k1215hd=0(&|$)/.test(QS);
export function hinstProgramSamples(R, lo, bodyMat = null, hairMat = null) {
  const out = [];
  if (!R || !R.meshes || off() || !okR(R)) return out;
  const B = R.meshes.body, Hm = R.meshes.hair;
  //   材質は毛色ごとの本物（humans_horse_materials.js horseMaterials(拵え).body・hair）を渡す（火の照りを足した後の物。束の材質はその写し）
  const parts = [[B, bodyMat || B.material, [B.geometry, lo && lo.body, lo && lo.bodyHair]], [Hm, hairMat || Hm.material, [Hm.geometry, lo && lo.hair]]];
  for (const [m, mt, gs] of parts) {
    if (!m || !mt || Array.isArray(mt)) continue;
    const K = kindOf(mt);
    for (const geo of new Set(gs.filter(Boolean))) for (const mat of [instMat(K.src), instDepth()]) {
      const g = new THREE.BufferGeometry();
      if (geo.index) g.setIndex(geo.index);
      for (const n in geo.attributes) g.setAttribute(n, geo.attributes[n]);
      g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox;
      const sh = K1215HD && mat === depthMat;
      // 12/15 18 UTC クラウドし：影の k809cDepth を普通の材質として組むと、影の段の鍵（色空間・光・uv）と違い、開戦の 0 秒に影の段で組み直していた（森部 210〜454ms）。
      //   影の見本は体の材質の束に影の材質を持たせ、支度の最後の一枚の影の段で描いて組む（battle_programs.js f12hinstSh・大きさ 0 の一頭で何も映らない・?k1215hd=0 で前）
      const im = new HIMesh(g, sh ? instMat(K.src) : mat, 1), G = { im };
      setAtts(G, 1); im.count = 1; im.receiveShadow = true; im.castShadow = true; im.userData.f12hinst = true;
      if (sh) { im.customDepthMaterial = depthMat; im._armyUnit = { shOn: true, alive: true }; im.userData.f12hinstSh = true; im.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)); }
      out.push(im);
    }
  }
  return out;
}
