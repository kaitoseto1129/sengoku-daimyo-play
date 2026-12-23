// K736（12/04 iMac 段3 重さ【難】）：中ほどの距離の骨入りの馬を、骨の動きを絵に焼いた InstancedMesh で描く（馬の VAT）。
//   d11 設楽原（武田側）の測り：重いコマ（95%）は近い骨入りの馬（携帯で16頭・40m の内）で膨らみ、馬を0頭にすると描く 95% が 74→46ms・骨入りの描きが 29→9回。
//   骨入りの馬は一頭ごとに 100本の骨の動きの混ぜ（AnimationMixer に足運び十二）と骨の行列・骨の絵の送り・体の描き（影も）をしていた。
//   ここでは足運び（立つ・並足・速歩・駆歩・襲歩）の一回りを一度だけ焼き、各コマは「どの行（足運びとその拍子）を何割混ぜるか」を一頭に三つの数で渡すだけにする。
//   描くのは毛色の材質ごとに一つの InstancedMesh（骨の行列は GPU が焼いた絵から引く）。形・材質・毛色・泥・濡れは骨入りの馬の遠めの形（体と鬣を一つにした形）と同じ。
//   馬具（鞍・胸繋・尻繋・面繋）は焼いた骨の行列で毎コマ置き、骨入りの馬と同じ束（army_human_batch.js の batchHorseTack）で描く。
//   乗り手の鞍（H.seat）も焼いた鞍の骨から出す（乗り手は今まで通り鞍に乗る）。
//   使う所：携帯の、鐙・房の絹が描かれなくなる 24m より先（パソコンは 48m＝骨入りの馬の範囲の外なので使わない）。本人・60m 内の名のある将・倒れる・棹立ち・驚く馬は骨入りのまま。
//   描かない分：曲がる時の傾き・止まりの踏ん張り・息の荒さ・鬣と尾の風のなびき（24m より先の携帯の画面で数画素）。
//   K576（新しい物は実機の動画まで出さない）により、今は ?hvat=1 の時だけ入る（携帯で使う。既定は前の通り全部骨入り）。外の手の型：Vertex Animation Texture／骨の行列を絵に焼く（crowd_vat.js の人の VAT と同じ考え）
import * as THREE from 'three';
import { HR, HORSE, SEAT_B, CHEST_B, HIP_B, HEAD_B } from './humans_horse_model.js';
import { makeRealHorse, TACK_GLOSS, TACK_MATTE, tackGeometry, RAIL } from './humans_horse_tack.js';
import { horseMaterials } from './humans_horse_materials.js';
import { MEM_TIGHT } from './settings.js';

const QS = typeof location !== 'undefined' ? location.search : '';
export const HVAT = { on: /[?&]hvat=1/.test(QS) || (typeof window !== 'undefined' && !!window.__apx?.hvat), near: MEM_TIGHT ? 24 : 48, ready: false, err: null, n: 0, set: 0, groups: 0, bakeMs: 0 };

const GA = ['idle1', 'walk', 'trot', 'gallop', 'run'], NF = [40, 32, 32, 32, 32];
const TB = [SEAT_B, CHEST_B, HIP_B, HEAD_B];
let BK = null;   // 焼いた物：{ tex, rowOf, bonesR（行ごとに四つの骨の行列・馬の根元の座標）, MR（体の形→馬の根元）, geo }

function bake() {
  const t0 = performance.now();
  const geo = HR.lo?.bodyHair;
  if (!geo) throw new Error('体と鬣の形が無い');
  const R = makeRealHorse();
  try {
    const body = R.meshes.body, sk = body.skeleton, nb = sk.bones.length;
    const rows = NF.reduce((a, b) => a + b, 0), W = nb * 4;
    const data = new Float32Array(W * rows * 4), bonesR = new Float32Array(rows * TB.length * 16);
    const rowOf = [], inv = new THREE.Matrix4(), m = new THREE.Matrix4();
    const B = R.bones, root = B.BN_Root_01_01;
    let row = 0;
    for (let g = 0; g < GA.length; g++) {
      rowOf[g] = row;
      const clip = HR.clips[GA[g]];
      for (let f = 0; f < NF[g]; f++, row++) {
        for (const k of RAIL) { const a = R.act[k]; if (!a) continue; a.enabled = k === GA[g]; a.setEffectiveWeight(a.enabled ? 1 : 0); }
        R.act[GA[g]].time = clip.duration * f / NF[g];
        root.quaternion.copy(R.root0.q); root.position.copy(R.root0.p);
        R.mixer.update(0);
        R.holder.updateMatrix(); R.holder.matrixWorld.copy(R.holder.matrix);
        R.sc.updateMatrixWorld(true);
        sk.update();
        inv.copy(body.matrixWorld).invert();
        for (let i = 0; i < nb; i++) { m.fromArray(sk.boneMatrices, i * 16).premultiply(inv).multiply(body.bindMatrix); m.toArray(data, (row * W + i * 4) * 4); }
        for (let j = 0; j < TB.length; j++) B[TB[j]].matrixWorld.toArray(bonesR, (row * TB.length + j) * 16);
      }
    }
    for (let i = 0; i < data.length; i++) if (!Number.isFinite(data[i])) throw new Error('焼いた骨に数でない値');
    const tex = new THREE.DataTexture(data, W, rows, THREE.RGBAFormat, THREE.FloatType);
    tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
    tex.name = 'horseVat';
    BK = { tex, rowOf, bonesR, MR: body.matrixWorld.clone(), geo, skel: new VatSkel(tex) };
  } finally {
    for (const k of RAIL) { if (!R.act[k]) continue; R.act[k].enabled = false; R.act[k].setEffectiveWeight(0); }
    HR.pool.push(R);   // 焼いた見本の馬は、骨入りの馬の置き場へ返して使い回す
  }
  HVAT.bakeMs = Math.round(performance.now() - t0);
  HVAT.ready = true;
}

// three の骨入りの描き方（USE_SKINNING）を使うための骨組の代わり。骨の絵は焼いた物で、毎コマ直さない
class VatSkel {
  constructor(tex) { this.boneTexture = tex; this.bones = []; this.boneInverses = []; this.boneMatrices = null; this.uuid = THREE.MathUtils.generateUUID(); }
  update() {}
  computeBoneTexture() { return this; }
  dispose() {}
}
// 骨入りでもあり束でもある形（three は USE_SKINNING と USE_INSTANCING の両方で組む）
class HVMesh extends THREE.InstancedMesh {
  constructor(geo, mat, n) {
    super(geo, mat, n);
    this.isSkinnedMesh = true;
    this.skeleton = BK.skel;
    this.bindMatrix = new THREE.Matrix4();
    this.bindMatrixInverse = new THREE.Matrix4();
    this.bindMode = 'attached';
    this.frustumCulled = false;
    this.castShadow = true; this.receiveShadow = true;   // 骨入りの馬（humans_horse_tack.js の体）と同じ
    this.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.name = 'horseVat';
  }
}

// 一頭ごとの aVat＝（行 A, 行 B, B の割合）。骨の行列は焼いた絵の「行」の「骨の番号×4」の所
const GLSL_BM = `
#ifdef USE_SKINNING
mat4 hvBM(const in float i, const in float r) {
  int x = int(i) * 4, y = int(r);
  return mat4(texelFetch(boneTexture, ivec2(x, y), 0), texelFetch(boneTexture, ivec2(x + 1, y), 0), texelFetch(boneTexture, ivec2(x + 2, y), 0), texelFetch(boneTexture, ivec2(x + 3, y), 0));
}
mat4 hvB(const in float i) { if (aVat.z < 0.001) return hvBM(i, aVat.x); return hvBM(i, aVat.x) * (1.0 - aVat.z) + hvBM(i, aVat.y) * aVat.z; }
#endif`;
// 骨の所（three の描き方を作る下ごしらえで、骨の無い形でも一度組まれる事があるので、骨のある時だけ）
const SKB = '#ifdef USE_SKINNING\nmat4 boneMatX = hvB(skinIndex.x);\nmat4 boneMatY = hvB(skinIndex.y);\nmat4 boneMatZ = hvB(skinIndex.z);\nmat4 boneMatW = hvB(skinIndex.w);\n#endif';
function vatShader(sh) {
  if (!sh.vertexShader.includes('#include <skinbase_vertex>')) throw new Error('骨の所が無い');
  sh.vertexShader = 'attribute vec3 aVat;\n' + sh.vertexShader.replace('#include <skinning_pars_vertex>', '#include <skinning_pars_vertex>\n' + GLSL_BM).replace('#include <skinbase_vertex>', SKB);
}
const VM = new WeakMap();
function vatMat(src) {
  let v = VM.get(src);
  if (v) return v;
  v = src.clone();
  const pre = src.onBeforeCompile, key = src.customProgramCacheKey();
  v.onBeforeCompile = (sh, r) => {
    pre.call(v, sh, r);
    vatShader(sh);
    // 体と鬣を一つにした形の鬣の曲げ・毛の向きは、一つの形の行列（modelMatrix）だけを見ていた。束では一頭ずつの行列（instanceMatrix）も掛ける
    sh.vertexShader = sh.vertexShader
      .replace('mat3(modelMatrix) * (skinMatrix', 'mat3(modelMatrix) * mat3(instanceMatrix) * (skinMatrix')
      .replace('modelMatrix[3].x * 1.7 + modelMatrix[3].z * 1.3', 'instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 1.3')
      .replace('viewMatrix * (modelMatrix * vec4(transformed, 1.0) + vec4(hairDW, 0.0))', 'viewMatrix * (modelMatrix * instanceMatrix * vec4(transformed, 1.0) + vec4(hairDW, 0.0))')
      .replace('vHT = normalize(normalMatrix * hT)', 'vHT = normalize(normalMatrix * mat3(instanceMatrix) * hT)');
  };
  v.customProgramCacheKey = () => 'hvat|' + key;
  VM.set(src, v);
  return v;
}
let depthMat = null;
function vatDepth() {
  if (!depthMat) {
    depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depthMat.onBeforeCompile = (sh) => vatShader(sh);
    depthMat.customProgramCacheKey = () => 'hvatDepth';
  }
  return depthMat;
}

// ---- 毎コマの足運び（units_model.js の animateHorse から。骨入りの馬の driveHorse と同じ速さの区切りと拍子） ----
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const _w = [0, 0, 0, 0, 0], _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _M = new THREE.Matrix4(), _S = new THREE.Matrix4().makeScale(-1, 1, 1);
function lerpM(out, arr, oA, oB, t) {
  const e = out.elements;
  if (t < 0.001 || oA === oB) { for (let i = 0; i < 16; i++) e[i] = arr[oA + i]; return out; }
  for (let i = 0; i < 16; i++) e[i] = arr[oA + i] + (arr[oB + i] - arr[oA + i]) * t;
  return out;
}
const rowAt = (H, g) => BK.rowOf[g] + Math.min(NF[g] - 1, Math.floor((g === 0 ? H.vid / HR.clips.idle1.duration : H.vph) * NF[g]));
export function hvatDrive(h, dt, speed) {
  const H = h.userData.horse, C = HR.clips;
  H.speed = speed;
  const mv = sm(0.12, 0.45, speed), tro = sm(1.4, 2.1, speed), gal = sm(4.2, 5.0, speed), full = sm(7.0, 8.0, speed), w = _w;
  w[0] = 1 - mv; w[1] = mv * (1 - tro); w[2] = mv * tro * (1 - gal); w[3] = mv * gal * (1 - full); w[4] = mv * full;
  const ts = (v, lo, hi) => Math.max(lo, Math.min(hi, speed / v));
  const gs = w[1] + w[2] + w[3] + w[4];
  const g1 = ts(0.88, 0.55, 2.4) / C.walk.duration;
  // 足運びを組み直した時（humans_horse_gait.js）は、速さ ÷ その歩幅で回す（蹄が滑らない）
  const sr = (k) => speed / C[k].userData.stride;
  const rate = C.planted ? (gs > 1e-4 ? (w[1] * sr('walk') + w[2] * sr('trot') + w[3] * sr('gallop') + w[4] * sr('run')) / gs : sr('walk'))
    : gs > 1e-4 ? (w[1] * g1 + w[2] * ts(1.0, 1.2, 5.2) / C.trot.duration + w[3] * ts(3.55, 1.1, 2.4) / C.gallop.duration + w[4] * ts(4.3, 1.5, 3.4) / C.run.duration) / gs : g1;
  H.vph = ((H.vph ?? Math.random()) + dt * rate) % 1;
  H.vid = ((H.vid ?? Math.random() * C.idle1.duration) + dt) % C.idle1.duration;
  let a = 0, b = -1;
  for (let i = 1; i < 5; i++) if (w[i] > w[a]) a = i;
  for (let i = 0; i < 5; i++) if (i !== a && (b < 0 || w[i] > w[b])) b = i;
  const ra = rowAt(H, a), rb = rowAt(H, b), s = w[a] + w[b];
  H.vatA = ra; H.vatB = rb; H.vatM = s > 1e-6 ? w[b] / s : 0;
  // 速歩の弾み（骨入りの馬の liftWorld と同じ）：体・馬具・乗り手の鞍ごと上下する
  H.vatLift = -0.03 * Math.cos(4 * Math.PI * (H.vph - 0.45)) * w[2];
  lerpM(_m, BK.bonesR, ra * TB.length * 16, rb * TB.length * 16, H.vatM);
  H.seat.multiplyMatrices(_m, HR.seatInv || HR.restInv[SEAT_B]);
  H.seat.elements[13] += H.vatLift;
}

// ---- どの馬を焼いた馬にするか（humans_horses.js の updateHorses から） ----
const VSET = new Set(), NEXT = new Set();
export function hvatSelect(want, cand) {
  NEXT.clear();
  if (!HVAT.on || !HORSE.ready || HVAT.err) return NEXT;
  if (!BK) { try { bake(); } catch (e) { HVAT.err = String(e && e.message || e).slice(0, 160); console.warn('馬の VAT を焼けませんでした（骨入りの馬のまま）', e); return NEXT; } }
  for (let i = 0; i < cand.length; i++) {
    const c = cand[i], u = c.u, h = c.h;
    if (!want.has(h) || c.dist < HVAT.near || c.d < 0 || !u || u.isPlayer || !u.alive || u.dying || !u.mounted) continue;
    const H = h.userData.horse;
    if (H.dead || H.rear > 0 || H.spook || H.loose || H.real && H.real.oneK) continue;
    want.delete(h); NEXT.add(h);
  }
  return NEXT;
}
// 読み込みの間（primeHorses）に焼いておく
export function hvatPrime() {
  if (!HVAT.on || BK || HVAT.err || !HORSE.ready) return;
  try { bake(); } catch (e) { HVAT.err = String(e && e.message || e).slice(0, 160); console.warn('馬の VAT を焼けませんでした（骨入りの馬のまま）', e); }
}
// 骨入りの馬を外し・付けた後に：焼いた馬の出入り
export function hvatApply(next) {
  for (const h of VSET) if (!next.has(h)) leave(h);
  for (const h of next) if (!VSET.has(h)) enter(h);
  HVAT.set = VSET.size;
}
function enter(h) {
  const H = h.userData.horse;
  H.vat = true; H.pose.visible = false;
  const st = h.userData.style || {};
  const VR = H.vatR && H.vatR.st === st ? H.vatR : (H.vatR = takeTack(st));
  if (VR.grp.parent !== h) h.add(VR.grp);
  // 時が止まっている間（止める・写真の画面）に入った馬も、その場で姿勢を一つ決める（決まるまで消えないよう）
  if (H.vatA === undefined) hvatDrive(h, 0, H.speed || 0);
  VSET.add(h);
}
function leave(h) {
  const H = h.userData.horse;
  VSET.delete(h);
  H.vat = false;
  if (!H.real) H.pose.visible = true;
  const VR = H.vatR;
  if (VR) { VR.grp.removeFromParent(); H.vatR = null; giveTack(VR); }
}
// 馬具：骨入りの馬と同じ形・材質（dressHorse の 24m より先の分＝組んだ鞍と、胸繋・尻繋・面繋。房の絹・鐙・写真の鞍は描かない距離）
const tackPool = new Map();
function tackKey(st) { return [st.saddle, st.rim, st.cushion, st.aori, st.tack, st.tassels, st.big, st.coat, st.mane, st.points].join('|'); }
function takeTack(st) {
  const k = tackKey(st), list = tackPool.get(k);
  if (list && list.length) { const VR = list.pop(); VR.st = st; return VR; }
  const T = tackGeometry(st), grp = new THREE.Group(), parts = [], tack = [];
  grp.name = 'horseVatTack'; grp.matrixAutoUpdate = false;
  [['seat', SEAT_B], ['chest', CHEST_B], ['hip', HIP_B]].forEach(([key, bn], j) => {
    const [g, mt] = T[key] || [];
    for (const [geo, mat] of [[g, TACK_GLOSS], [mt, TACK_MATTE]]) {
      if (!geo) continue;
      const m = new THREE.Mesh(geo, mat);
      m.matrixAutoUpdate = false; m.castShadow = true; m.frustumCulled = false;
      grp.add(m); tack.push(m); parts.push({ mesh: m, j, local: HR.tackInv ? HR.tackInv[bn] : HR.restInv[bn] });
    }
  });
  let bridle = null;
  if (HR.bridle) {
    bridle = new THREE.Mesh(HR.bridle, horseMaterials(st).bridle);
    bridle.matrixAutoUpdate = false; bridle.castShadow = true; bridle.receiveShadow = true; bridle.frustumCulled = false;
    bridle.userData.hbShared = true;
    grp.add(bridle); parts.push({ mesh: bridle, j: 3, local: HR.restInv[HEAD_B] });
  }
  return { on: true, vat: true, holder: grp, grp, tack, stir: [], meshes: { bridle }, parts, key: k, st };
}
function giveTack(VR) {
  let list = tackPool.get(VR.key);
  if (!list) tackPool.set(VR.key, list = []);
  if (list.length < 24) list.push(VR);
}

// ---- 毎コマ（humans_runtime.js の updateHumans の終わり）：束へ一頭ずつの行列と行を入れる ----
let groups = new Map(), poolScene = null;
const _f = new THREE.Vector3();
// 馬の置き場の行列は鏡写し（行列式が負）の事が多く、骨入りの馬は three が面の表裏を返して描く（行列式が負の物は時計回りを表に）。
//   束では一頭ずつの行列（instanceMatrix）しか鏡写しにならず、three は束の行列だけを見て表裏を決めるので、裏の面が写って体が黒く見えた。
//   鏡写しの馬は、束の行列を x 反転にした別の束（key の末尾 m）へ入れ、一頭ずつの行列から同じ反転を除く
function groupFor(src, scene, need, neg) {
  const gk = neg ? src.uuid + 'm' : src.uuid;
  let G = groups.get(gk);
  if (G && G.cap >= need) return G;
  const cap = Math.max(8, G ? G.cap * 2 : 8, need);
  if (G) { G.im.removeFromParent(); G.im.dispose(); }
  const g = new THREE.BufferGeometry();
  g.setIndex(BK.geo.index);
  for (const name in BK.geo.attributes) g.setAttribute(name, BK.geo.attributes[name]);
  g.boundingSphere = BK.geo.boundingSphere; g.boundingBox = BK.geo.boundingBox;
  const av = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  av.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('aVat', av);
  const im = new HVMesh(g, vatMat(src), cap);
  im.customDepthMaterial = vatDepth();
  im.count = 0; im.visible = false;
  scene.add(im);
  if (neg) im.scale.x = -1;
  G = { im, av, cap, n: 0 };
  groups.set(gk, G);
  HVAT.groups = groups.size;
  return G;
}
// 12/11 改修02：戦の終わりに前の戦の場面を掴み続けない（束は場面と一緒に返る）
export function hvatRelease() { for (const G of groups.values()) { try { G.im.removeFromParent(); G.im.dispose(); } catch (e) {} } groups = new Map(); poolScene = null; }
export function horseVatFrame(rt) {
  const scene = rt.scene, cam = rt.camera;
  if (!scene || !cam) return;
  if (poolScene !== scene) { for (const G of groups.values()) { G.im.removeFromParent(); G.im.dispose(); } groups = new Map(); poolScene = scene; }
  for (const G of groups.values()) G.n = 0;
  let n = 0;
  if (BK && VSET.size) {
    cam.getWorldDirection(_f);
    const cx = cam.position.x, cz = cam.position.z;
    for (const h of VSET) {
      const H = h.userData.horse;
      if (!H.vat || H.vatA === undefined) continue;
      let o = h, top = h, shown = true;
      while (o) { if (!o.visible) { shown = false; break; } top = o; o = o.parent; }
      if (!shown || top !== scene) continue;
      h.updateWorldMatrix(true, false);
      _t.makeTranslation(0, H.vatLift || 0, 0);
      // 馬具：焼いた骨の行列で置く（束へは units.js の batchDraw が入れる）
      const VR = H.vatR;
      if (VR) for (const p of VR.parts) { lerpM(_m, BK.bonesR, (H.vatA * TB.length + p.j) * 16, (H.vatB * TB.length + p.j) * 16, H.vatM); p.mesh.matrix.multiplyMatrices(_t, _m).multiply(p.local); }
      const e = h.matrixWorld.elements;
      if ((e[12] - cx) * _f.x + (e[14] - cz) * _f.z < -8) continue;   // カメラの後ろは体を描かない
      const src = horseMaterials(h.userData.style || {}).body;
      _M.multiplyMatrices(h.matrixWorld, _t).multiply(BK.MR);
      const neg = _M.determinant() < 0;
      if (neg) _M.premultiply(_S);
      let G = groups.get(neg ? src.uuid + 'm' : src.uuid);
      if (!G || G.n >= G.cap) { const keep = G ? G.im.instanceMatrix.array.slice(0, G.n * 16) : null, kv = G ? G.av.array.slice(0, G.n * 3) : null, kn = G ? G.n : 0; G = groupFor(src, scene, kn + 1, neg); if (keep) { G.im.instanceMatrix.array.set(keep); G.av.array.set(kv); G.n = kn; } }
      _M.toArray(G.im.instanceMatrix.array, G.n * 16);
      const a = G.av.array, k = G.n * 3;
      a[k] = H.vatA; a[k + 1] = H.vatB; a[k + 2] = H.vatM;
      G.n++; n++;
    }
  }
  for (const G of groups.values()) {
    G.im.count = G.n; G.im.visible = G.n > 0;
    if (G.n) { G.im.instanceMatrix.needsUpdate = true; G.av.needsUpdate = true; }
  }
  HVAT.n = n;
}
if (typeof window !== 'undefined') window.__hvat = HVAT;
