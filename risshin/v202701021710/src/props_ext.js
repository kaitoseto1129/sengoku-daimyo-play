// 外の素材の小道具（桶・樽・荷車・箱・俵袋・行灯・農具・木器）の読み込み口。
// 素材：assets/props_ext/props.glb（Sketchfab の CC BY 4.0 の小物を軽くしてまとめた物。出所は docs/CREDITS.md）を
// base64 にした asset_props_ext.js（tools/glb2js.mjs で作る）。必要になった時だけ遅れて読む（最初の題の画面までには読まない）。
// 使い方：
//   extScatter(parent, 'barrel', [{ x, z, rot, s }], world)   // 同じ形を InstancedMesh で並べる（読めるまでは何も出ない）
//   extReplace(旧い手作りの Mesh, 'cart', { rot0, s })        // 読めたら旧い物を隠して、同じ場所に素材の形を出す
// 形は名前で呼ぶ：bucket barrel tub sack cart box_a box_b crate andon tool0〜tool4 woodtub basin woodpot（高さは m。足元が y=0）
import * as THREE from 'three';
import { assetBytes } from './bin_assets.js';
import { S as SETTINGS } from './settings.js';
import { GLTFLoader } from './glb_loader.js';   // K736：GLB の中の絵を ASTC で読む口
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { drainSteps } from './setup_steps.js';

let LIB = null;          // 名前 -> [{ geo, mat }]
let loading = null;
const waiting = [];

// 画質「低」では外の素材を使わない（携帯の重さを増やさない。手作りの軽い形のまま）
const low = () => false;
const off = () => typeof window !== 'undefined' && (window.__norender === true || (typeof location !== 'undefined' && /[?&]norender/.test(location.search)));

// 量子化された（整数の）属性を普通の浮動小数にする
function toFloat(a) {
  if (a.array instanceof Float32Array) return a;
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = [a.getX, a.getY, a.getZ, a.getW][k].call(a, i);
  return new THREE.BufferAttribute(out, a.itemSize);
}

// 12/12 クラウド F54 続き（1.11 黒い三角・三方ヶ原 d07 の寺・手取川 u12 ほか素材の寺の屋根・小道具の全戦）：素材の中に
//   巻き（三角の頂点の順）と法線が逆の三角があった（寺の大屋根 8124 のうち 2135・鏡写しの節を applyMatrix4 で写すと順が裏返る）。
//   材質は両面なので、その三角は見る側で法線が裏へ返り、屋根の上が黒い鋸の歯の三角と市松の穴に写った。
//   読み込みの時に一度だけ、法線と逆を向く三角の順を入れ替える（法線・形・数・材質は同じ。毎コマの手間は無し）。?f54tri=0 で前
const FIX_WIND = !(typeof location !== 'undefined' && /[?&]f54tri=0/.test(location.search));
const _wa = new THREE.Vector3(), _wb = new THREE.Vector3(), _wc = new THREE.Vector3(), _wn = new THREE.Vector3(), _wm = new THREE.Vector3();
function fixWinding(g) {
  const P = g.attributes.position, N = g.attributes.normal;
  if (!P || !N) return 0;
  let I = g.index;
  if (!I) { const a = new (P.count > 65535 ? Uint32Array : Uint16Array)(P.count); for (let i = 0; i < P.count; i++) a[i] = i; g.setIndex(new THREE.BufferAttribute(a, 1)); I = g.index; }
  const ix = I.array; let n = 0;
  for (let i = 0; i + 2 < I.count; i += 3) {
    const a = ix[i], b = ix[i + 1], c = ix[i + 2];
    _wa.fromBufferAttribute(P, a); _wb.fromBufferAttribute(P, b).sub(_wa); _wc.fromBufferAttribute(P, c).sub(_wa);
    _wm.crossVectors(_wb, _wc);
    const L = _wm.length(); if (L < 1e-12) continue;
    _wn.fromBufferAttribute(N, a); _wa.fromBufferAttribute(N, b); _wn.add(_wa); _wa.fromBufferAttribute(N, c); _wn.add(_wa);
    const nl = _wn.length(); if (nl < 1e-6) continue;
    if (_wm.dot(_wn) < -0.3 * L * nl) { ix[i + 1] = c; ix[i + 2] = b; n++; }
  }
  if (n) I.needsUpdate = true;
  return n;
}

// base64 の glb を読んで、名前 -> 部品 の表にする
async function readLib(buf) {
  const gl = await new GLTFLoader().parseAsync(buf.buffer, '');
  gl.scene.updateMatrixWorld(true);
  const lib = {}, mats = new Map();
  for (const grp of gl.scene.children) {
    const parts = [];
    grp.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.clone();
      for (const k of Object.keys(g.attributes)) g.setAttribute(k, toFloat(g.attributes[k]));
      g.applyMatrix4(o.matrixWorld);
      if (FIX_WIND) fixWinding(g);
      g.computeBoundingSphere();
      let m = mats.get(o.material);
      if (!m) {
        const src = o.material;
        m = new THREE.MeshLambertMaterial({ map: src.map || null, color: src.map || src.vertexColors ? 0xffffff : src.color, vertexColors: !!src.vertexColors, side: THREE.DoubleSide, alphaTest: src.alphaMode === 'MASK' ? 0.5 : 0 });
        if (m.map) { m.map.anisotropy = 1; m.map.colorSpace = THREE.SRGBColorSpace; }
        mats.set(o.material, m);
      }
      parts.push({ geo: g, mat: m });
    });
    lib[grp.name] = parts;
  }
  return lib;
}

// 12/24 fps-c（kaito 12/24「全部やろう」・全戦共通・本陣の行灯と荷車）：小道具の素材は GLB の部品（mesh）ごとに形を分けて持ち、
//   置く時（extScatter）に部品ごとの InstancedMesh を作っていた。行灯は 13 部品・荷車は 5 部品が同じ一つの材質（同じ絵）なので、
//   本陣（jinCamp）を一つ映すと行灯だけで 13 回（影に入ればさらに 13 回）描いていた（裏の Chrome：三方ヶ原 10.6 回／コマ・鳥取 8.2 回）。
//   読み込みの時に一度だけ、同じ材質・同じ属性の部品の頂点をそのまま一つの形に並べる（頂点の値・三角・材質は同じ。小道具 17 種の部品 33→17）。
//   画面の外・一画素未満の省きは部品ごとから小道具ごとになる。建物（bldg）・清洲の天守は部品ごとの手があるので触らない。?extmerge=0 で前
const EXTMERGE = !(typeof location !== 'undefined' && /[?&]extmerge=0(&|$)/.test(location.search));
export const EXT_MERGE = { before: 0, after: 0, failed: 0 };
if (typeof window !== 'undefined') window.__extMerge = EXT_MERGE;
function partSig(g) {
  let s = g.index ? 'i' : '-';
  if (g.morphAttributes && Object.keys(g.morphAttributes).length) return null;
  for (const k of Object.keys(g.attributes).sort()) {
    const a = g.attributes[k];
    if (!a || a.isInterleavedBufferAttribute || !a.array) return null;   // まとめられない持ち方は前の通り部品ごと
    s += '|' + k + ':' + a.itemSize + (a.normalized ? 'n' : '') + a.array.constructor.name;
  }
  return s;
}
function mergeSameMat(parts) {
  EXT_MERGE.before += parts.length;
  if (parts.length < 2) { EXT_MERGE.after += parts.length; return parts; }
  const by = new Map(), order = [], out = [];
  for (const p of parts) {
    const sig = partSig(p.geo), k = sig === null ? null : p.mat.uuid + '|' + sig;
    let l = k === null ? null : by.get(k);
    if (!l) { l = []; order.push(l); if (k !== null) by.set(k, l); }
    l.push(p);
  }
  for (const l of order) {
    let g = null;
    if (l.length > 1) { try { g = mergeGeometries(l.map((p) => p.geo), false); } catch (e) { g = null; } if (!g) EXT_MERGE.failed++; }
    if (!g) { for (const p of l) out.push(p); continue; }
    g.computeBoundingSphere();
    for (const p of l) p.geo.dispose();
    out.push({ geo: g, mat: l[0].mat });
  }
  EXT_MERGE.after += out.length;
  return out;
}

export function loadPropsExt() {
  if (loading) return loading;
  if (off()) return (loading = Promise.resolve(null));
  loading = (async () => {
    LIB = await readLib(await assetBytes('props_ext'));
    if (EXTMERGE && LIB) for (const name of Object.keys(LIB)) LIB[name] = mergeSameMat(LIB[name]);
    for (const f of waiting.splice(0)) { try { f(); } catch (e) { /* 一つの失敗で他を止めない */ } }
    return LIB;
  })().catch(() => { loading = null; waiting.length = 0; return null; });
  return loading;
}

// 清洲城の天守（遠景用・約3万面。画質「低」では使わない）。読めていれば今すぐ並べて true、まだなら読み込みを始めて false
let KIYOSU = null, kLoading = null;
export function extKiyosu(parent, x, z, rot, s, world) {
  if (low()) return false;
  if (KIYOSU) {
    for (const { geo, mat } of KIYOSU.kiyosu) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, world.heightAt(x, z) - 0.2, z); m.rotation.y = rot; m.scale.setScalar(s);
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = !window.__apx?.noextcull; m.userData.ext = true;
      parent.add(m);
    }
    return true;
  }
  if (!kLoading && !off()) kLoading = assetBytes('kiyosu').then(readLib).then((l) => { KIYOSU = l; }).catch(() => {});
  return false;
}

// K1426：天下の地図から降りた景色の城。天守の部品（{ geo, mat }）を渡す（読めない時は null）
export async function kiyosuParts() {
  if (KIYOSU) return KIYOSU.kiyosu;
  if (off()) return null;
  if (!kLoading) kLoading = assetBytes('kiyosu').then(readLib).then((l) => { KIYOSU = l; }).catch(() => {});
  await kLoading; return KIYOSU ? KIYOSU.kiyosu : null;
}

// 読めたら f を呼ぶ（もう読めていればすぐ）。読めない時は何もしない（旧い手作りの形のまま）
function whenReady(f) {
  if (LIB) { f(); return; }
  // 読まない時（描かない流し）は待たせない。待ちの表が戦（world・rt）をつかんだまま溜まった（11/8 docs/crash_1108.md）
  if (off()) return;
  waiting.push(f);
  loadPropsExt();
}

export const extHas = (name) => !!(LIB && LIB[name]);

// list：[{ x, z, rot = 0, s = 1, y? }]（y が無ければ world.heightAt）。parent に InstancedMesh を足す
export function extScatter(parent, name, list, world, o = {}) {
  if (!list.length || low()) return;
  whenReady(() => {
    const parts = LIB[name];
    if (!parts) return;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const { geo, mat } of parts) {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach((e, i) => {
        const s = e.s ?? 1;
        p.set(e.x, e.y ?? ((world ? world.heightAt(e.x, e.z) : 0) + (e.dy || 0)), e.z);
        q.setFromAxisAngle(up, e.rot || 0);
        im.setMatrixAt(i, m4.compose(p, q, sc.set(s, s, s)));
      });
      im.castShadow = o.shadow !== false; im.receiveShadow = true;
      // 置いた物の囲みで画面の外を省く（frustumCulled を切ると、画面の外の陣の行灯・木箱・樽まで部品ごとに毎コマ描いていた。11/17 K365 野田・福島）
      im.computeBoundingSphere(); im.frustumCulled = !window.__apx?.noextcull; im.userData.ext = true;
      parent.add(im);
    }
  });
}

// 旧い手作りの Mesh（position・rotation.y を持つ）を、読めたら隠して素材の形に替える
export function extReplace(old, name, o = {}) {
  whenReady(() => {
    if (!LIB[name] || !old.parent) return;
    old.visible = false; old.userData.extOld = true;
    const c = Math.cos(old.rotation.y + (o.rot0 || 0)), s0 = Math.sin(old.rotation.y + (o.rot0 || 0));
    const dx = o.dx || 0, dz = o.dz || 0;
    extScatter(old.parent, name, [{ x: old.position.x + dx * c + dz * s0, y: old.position.y, z: old.position.z - dx * s0 + dz * c, rot: old.rotation.y + (o.rot0 || 0), s: o.s ?? 1 }], null, o);
  });
}

// 旧い物（Mesh でも Group でも）を、読めたら隠して、list の位置に素材の形を並べる。name が配列なら、list の e.n で形を選ぶ
export function extSwap(old, list, world, o = {}) {
  whenReady(() => {
    const names = [...new Set(list.map((e) => e.n))];
    if (!names.every((n) => LIB[n])) return;
    old.visible = false; old.userData.extOld = true;
    for (const n of names) extScatter(old.parent || old, n, list.filter((e) => e.n === n), world, o);
  });
}

// 読めていれば今すぐ並べて true（呼んだ側は手作りの形を作らない）。まだなら読み込みを始めて false（今回は手作りの形。次の入りから素材）。
// 町のように、置き物を後でまとめる（mergeStatic）所では、あとから隠せないので、こちらを使う
export function extFirst(parent, name, list, world, o = {}) {
  if (low()) return false;
  if (!LIB || !LIB[name]) { loadPropsExt(); return false; }
  extScatter(parent, name, list, world, o);
  return true;
}
// ---- 建物の素材（asset_bldg.js：城の門の屋根・民家・寺の屋根。Sketchfab の CC BY 4.0。出所は docs/CREDITS.md。tools/bldg.mjs で作る） ----
// 手作りの形を先に作っておき、素材が読めたら手作りの屋根・家を隠して素材に替える（読めない・携帯「低」・?norender は手作りのまま）。
let BLDG = null, bLoading = null;
const bWaiting = [];
export function loadBldg() {
  if (bLoading) return bLoading;
  if (off()) return (bLoading = Promise.resolve(null));
  bLoading = assetBytes('bldg').then(readLib).then((l) => {
    BLDG = l;
    for (const f of bWaiting.splice(0)) { try { f(); } catch (e) { /* 一つの失敗で他を止めない */ } }
    return l;
  }).catch(() => { bLoading = null; return null; });
  return bLoading;
}
function whenBldg(f) { if (BLDG) f(); else { bWaiting.push(f); loadBldg(); } }
const hash01 = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// 材質の色合いの違い（同じ形の家が同じ色に見えないよう三通り。材質は形ごとに使い回す）
const TINT = [[1, 1, 1], [0.86, 0.88, 0.91], [1.07, 1.02, 0.94]];
const tinted = new Map(), TINT_SRC = new WeakMap();
function tintMat(src, v) {
  if (!v) return src;
  let a = tinted.get(src); if (!a) tinted.set(src, (a = []));
  if (!a[v]) { a[v] = src.clone(); a[v].color.setRGB(TINT[v][0], TINT[v][1], TINT[v][2]); TINT_SRC.set(a[v], src); }
  return a[v];
}
// 色合いを頂点の色で持つ材質（元の材質一つに一つ。extMinkaMany の束）
const vcMats = new Map();
function vcMat(src) {
  if (src.vertexColors) return src;
  let m = vcMats.get(src); if (!m) { m = src.clone(); m.vertexColors = true; vcMats.set(src, m); }
  return m;
}
// 大屋根は四メートル角の区画へ。三角を丸ごと振り分け、継ぎ目も細部も変えない。
// 区画で使う頂点だけ一度写し、形を使い回す。三角の重複は作らない。
const roofSections = new WeakMap();
function roofBatch(geo, mat, margin = 0.3) {
  let sections = roofSections.get(geo);
  if (!sections) {
    const cells = new Map(), P = geo.attributes.position, I = geo.index;
    const count = I ? I.count : P.count;
    for (let i = 0; i < count; i += 3) {
      const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, c = I ? I.getX(i + 2) : i + 2;
      const key = Math.floor((P.getX(a) + P.getX(b) + P.getX(c)) / 12) + ',' + Math.floor((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 12);
      let cell = cells.get(key); if (!cell) cells.set(key, cell = []);
      cell.push(a, b, c);
    }
    sections = [];
    const box = new THREE.Box3(), v = new THREE.Vector3();
    for (const indices of cells.values()) {
      const g = new THREE.BufferGeometry();
      const ids = [], remap = new Map(), local = [];
      for (const i of indices) {
        if (!remap.has(i)) { remap.set(i, ids.length); ids.push(i); }
        local.push(remap.get(i));
      }
      for (const name of Object.keys(geo.attributes)) {
        const a = geo.attributes[name], src = a.isInterleavedBufferAttribute ? a.data.array : a.array;
        const stride = a.isInterleavedBufferAttribute ? a.data.stride : a.itemSize, offset = a.isInterleavedBufferAttribute ? a.offset : 0;
        const values = new src.constructor(ids.length * a.itemSize);
        for (let j = 0; j < ids.length; j++) for (let k = 0; k < a.itemSize; k++) values[j * a.itemSize + k] = src[ids[j] * stride + offset + k];
        g.setAttribute(name, new THREE.BufferAttribute(values, a.itemSize, a.normalized));
      }
      g.setIndex(local);
      box.makeEmpty();
      for (const i of indices) box.expandByPoint(v.fromBufferAttribute(P, i));
      g.boundingBox = box.clone(); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      sections.push(g);
    }
    roofSections.set(geo, sections);
  }
  let vertices = 0, indices = 0;
  for (const g of sections) { vertices += g.attributes.position.count; indices += g.index.count; }
  const mesh = new THREE.BatchedMesh(sections.length, vertices, indices, mat);
  // 転送時だけ球を広げ、共有した形は元へ戻す。
  for (const g of sections) {
    const radius = g.boundingSphere.radius;
    g.boundingSphere.radius += margin;
    try { mesh.addGeometry(g); } finally { g.boundingSphere.radius = radius; }
  }
  mesh.perObjectFrustumCulled = true; mesh.sortObjects = false; mesh.frustumCulled = false;
  return mesh;
}
// 12/28 F96（1.11 黒い三角・徳川 終幕の町家の白壁に斜めの黒い三角・PC と 874）：素材の民家の本体の形（2683 枚）のうち 97 枚（面の 15%）で、
//   頂点の法線が面の向きから 60 度以上ずれ（角の頂点を壁と屋根で分け合っている）、壁の四角の半分だけ暗く塗られていた。
//   ずれた三角だけ頂点を写して面の向きの法線にする（形・色・枚数は同じ・頂点が 3×枚 増えるだけ・一つの形を皆が使うので一度だけ）。既定は切（?f96minka=1）
const F96MINKA = typeof location !== 'undefined' && /[?&]f96minka=1\b/.test(location.search);
const F96_FIXED = new WeakSet();
export function f96FixNormals(geo) {
  if (F96_FIXED.has(geo) || !geo.index || !geo.attributes.normal) return 0; F96_FIXED.add(geo);
  const I = geo.index, P = geo.attributes.position, N = geo.attributes.normal, bad = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), v = new THREE.Vector3();
  for (let t = 0; t < I.count; t += 3) {
    a.fromBufferAttribute(P, I.getX(t)); b.fromBufferAttribute(P, I.getX(t + 1)); c.fromBufferAttribute(P, I.getX(t + 2));
    n.crossVectors(b.sub(a), c.sub(a)); const ar = n.length(); if (ar < 1e-7) continue; n.multiplyScalar(1 / ar);
    let mn = 1, mx = -1; for (let k = 0; k < 3; k++) { v.fromBufferAttribute(N, I.getX(t + k)); const d = v.dot(n) / (v.length() || 1); if (d < mn) mn = d; if (d > mx) mx = d; }
    if (mn < 0.5 && mx >= -0.5) bad.push([t, n.x, n.y, n.z]);   // 裏返しの面（三つとも逆）は触らない
  }
  if (!bad.length) return 0;
  const n0 = P.count, add = bad.length * 3;
  for (const k of Object.keys(geo.attributes)) {
    const A = geo.attributes[k], sz = A.itemSize, arr = new A.array.constructor((n0 + add) * sz); arr.set(A.array.subarray(0, n0 * sz));
    bad.forEach(([t], j) => { for (let q = 0; q < 3; q++) { const src = I.getX(t + q) * sz, dst = (n0 + j * 3 + q) * sz; for (let e = 0; e < sz; e++) arr[dst + e] = A.array[src + e]; } });
    const B = new THREE.BufferAttribute(arr, sz, A.normalized); geo.setAttribute(k, B);
  }
  const NN = geo.attributes.normal, idx = (n0 + add > 65535 ? Uint32Array : I.array.constructor).from(I.array);
  bad.forEach(([t, x, y, z], j) => { for (let q = 0; q < 3; q++) { NN.setXYZ(n0 + j * 3 + q, x, y, z); idx[t + q] = n0 + j * 3 + q; } });
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return bad.length;
}
function addParts(parent, name, f, o = {}) {
  const sc = new THREE.Group(); sc.userData.ext = true; sc.name = name;
  if (F96MINKA && name === 'minka') for (const { geo } of BLDG[name]) f96FixNormals(geo);
  for (const { geo, mat } of BLDG[name]) {
    const geometry = f ? f(geo) : geo, material = tintMat(mat, o.tint || 0);
    const m = name === 'temple_roof' ? roofBatch(geometry, material, o.margin) : new THREE.Mesh(geometry, material);
    // 画面の外の家・堂の屋根は描かない（形の囲みは読み込みで計ってある。束の屋根は束の中で一つずつ省く）
    m.castShadow = true; m.receiveShadow = true; if (!m.isBatchedMesh) m.frustumCulled = !window.__apx?.noextcull;
    sc.add(m);
  }
  parent.add(sc);
  return sc;
}

// 冠木門の屋根：素材の瓦屋根を、棟に沿って横へ伸ばす（両端の形は伸ばさない）。old（手作りの屋根）は隠す。
// m：門の Group（原点が門の真ん中・向きは門に合わせてある）、w：柱の間、H：柱の高さ
const roofCache = new Map();
export function extGateRoof(m, old, w, H) {
  if (off()) return;
  whenBldg(() => {
    if (!BLDG.gate_roof) return;
    const L = w + 2.6, key = L.toFixed(1);
    let geos = roofCache.get(key);
    if (!geos) {
      const half = L / 2, xm = 0.5, sE = 1.15, A = (half - (1.42 - xm) * sE) / xm, sz = 1.3;
      geos = BLDG.gate_roof.map(({ geo, mat }) => {
        const g = geo.clone(), P = g.attributes.position;
        for (let i = 0; i < P.count; i++) {
          const x = P.getX(i), ax = Math.abs(x);
          P.setXYZ(i, Math.sign(x) * (ax <= xm ? ax * A : xm * A + (ax - xm) * sE), P.getY(i) * 1.1, P.getZ(i) * sz);
        }
        g.computeBoundingSphere();
        return { geo: g, mat };
      });
      roofCache.set(key, geos);
    }
    for (const { geo, mat } of geos) {
      const r = roofBatch(geo, mat);
      if (!r.isBatchedMesh) r.frustumCulled = false;
      r.position.y = H + 0.2; r.castShadow = true; r.receiveShadow = true; r.userData.ext = true; r.userData.camBlock = true; r.name = 'gate_roof';
      m.add(r);
    }
    old.visible = false; old.userData.extOld = true;
  });
}

// 村の家（茅葺き）：素材の民家（壁・戸・縁・茅の寄棟）。hut() の w×d（身舎）と高さ h に合わせて伸ばし、向き（正面 +z）は hut と同じ。
// 手作りの壁と屋根（olds）は隠す。画質「低」は使わない（家が何軒も並ぶので軽く）
// 11/2 民家の足した土壁（奥・両の妻）が平らな箱に見えたので、柱・貫・桁・縦板の腰板・奥の格子窓を貼る
// （『上杉本洛中洛外図屏風』の町家：土壁の下は板張り、柱と貫が見える）。素材と同じ座標（倍率 0.5 後：間口 ±4.515・奥 -2.01〜前 2.1・軒 2.76）で一度だけ作る。
let DRESS = null;
const DRESS_MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
function minkaDress() {
  if (DRESS) return DRESS;
  const X = 4.515, Z0 = -2.01, Z1 = 2.1, T = 2.76, parts = [], col = new THREE.Color();
  const box = (hex, cx, cy, cz, sx, sy, sz) => {
    const g = new THREE.BoxGeometry(sx, sy, sz).toNonIndexed(); g.translate(cx, cy, cz); g.deleteAttribute('uv');
    col.setHex(hex); const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); parts.push(g);
  };
  // 奥の壁（外の面 z = Z0 - .025）と両の妻（x = ±(X + .01)）。面ごとに [沿う向き, 長さ, 面の位置] で同じ並びを貼る
  const faces = [
    { along: 'x', a0: -X, a1: X, at: Z0 - .045, out: -1 },
    { along: 'z', a0: Z0, a1: Z1, at: X + .03, out: 1 },
    { along: 'z', a0: Z0, a1: Z1, at: -X - .03, out: -1 },
  ];
  for (const f of faces) {
    const len = f.a1 - f.a0, mid = (f.a0 + f.a1) / 2;
    const put = (hex, u, y, su, sy, depth, push = 0) => {
      const p = f.at + f.out * push;
      if (f.along === 'x') box(hex, u, y, p, su, sy, depth); else box(hex, p, y, u, depth, sy, su);
    };
    put(0x3f3326, mid, .58, len, .76, .03);                 // 腰板
    put(0x2f261c, mid, .99, len + .04, .06, .05, .015);     // 腰板の上の見切り
    const nb = Math.max(2, Math.round(len / .38));
    for (let i = 1; i < nb; i++) put(0x55442f, f.a0 + len * i / nb, .58, .045, .74, .03, .015);   // 押縁
    put(0x4a3a2a, mid, 1.72, len + .06, .11, .05, .01);     // 貫
    put(0x3d3023, mid, T - .1, len + .12, .18, .07, .015);  // 桁
    const np = Math.max(2, Math.round(len / 1.8));
    for (let i = 0; i <= np; i++) put(0x4a3a2a, f.a0 + len * i / np, (T - .1) / 2 + .05, .17, T - .1, .06, .01);   // 柱
    if (f.along === 'x') for (const u of [-2.25, 2.25]) {   // 奥の格子窓
      put(0x1e1a14, u, 1.38, .9, .5, .02, .02);
      for (const y of [1.11, 1.65]) put(0x3d3023, u, y, 1.02, .06, .06, .03);
      for (let j = 0; j <= 6; j++) put(0x6a5640, u - .42 + j * .14, 1.38, .035, .5, .035, .04);
    }
  }
  DRESS = mergeGeometries(parts); for (const g of parts) g.dispose();
  return DRESS;
}

export function extMinka(grp, olds, w, d, h, seed) {
  if (low() || off()) return;
  whenBldg(() => {
    if (!BLDG.minka) return;
    const r1 = hash01(seed, 1), r2 = hash01(seed, 2), r3 = hash01(seed, 3);
    const sx = (w / 9.03) * (0.94 + r1 * 0.12), sz = (d / 4.1) * (0.94 + r2 * 0.12), sy = (h / 2.76) * (0.96 + r3 * 0.08);
    const g = addParts(grp, 'minka', null, { tint: Math.floor(r1 * 3) % 3 });
    const dress = new THREE.Mesh(minkaDress(), DRESS_MAT); dress.castShadow = true; dress.receiveShadow = true; dress.frustumCulled = !window.__apx?.noextcull; g.add(dress);
    g.scale.set(sx, sy, sz); g.position.y = -0.2;
    for (const o of olds) { o.visible = false; o.userData.extOld = true; }
    if (!window.__apx?.nominkainst) minkaInstance(g);
  });
}
// 11/18 K365（クラウド12・小田原の民家十四軒が一軒三〜四回ずつ描いていた）：同じ形と材質の民家の部品を、場面ごとに一つの InstancedMesh で描く。
//   元の Mesh は場面に残し（当たり・camBlock の印はそのまま）層を 0 にして描かないだけ（static_batch.js と同じ）。行列と見えるかは毎コマ元から写す。
//   ?apx nominkainst で前のまま（一軒ずつ）
const MINKA_INST = new WeakMap();
const _zero = new THREE.Matrix4().makeScale(0, 0, 0), _white = new THREE.Color(1, 1, 1);
function minkaInstance(g, tries = 0) {
  let root = g; while (root.parent) root = root.parent;
  // 戦の支度の途中で作った家は、まだ場面に付いていない。付くまで次のコマで試し直す（十秒まで。付かなければ一軒ずつのまま）
  if (!root.isScene) { if (tries < 600 && typeof requestAnimationFrame === 'function') requestAnimationFrame(() => minkaInstance(g, tries + 1)); return; }
  if (g.userData.minkaInst) return; g.userData.minkaInst = true;
  let byKey = MINKA_INST.get(root); if (!byKey) MINKA_INST.set(root, (byKey = new Map()));
  g.updateWorldMatrix(true, true);
  g.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.isBatchedMesh || Array.isArray(m.material)) return;
    // 12/12 クラウド持ち主 小田原（重さ・携帯 60秒で minka-inst が部品×色合い三通り＝7回）：色合い違いの材質（tintMat の写し）は元の材質の束へ入れ、
    //   色合いは一軒ずつの色（instanceColor＝元の白に TINT を掛けた色・絵は同じ）で持つ。元の材質の色が白の時だけ（白でなければ前の通り材質ごと）。?apx nominkatint で前
    const src = !window.__apx?.nominkatint && TINT_SRC.get(m.material), base = src && src.color.getHex() === 0xffffff ? src : m.material;
    const key = m.geometry.uuid + '|' + base.uuid;
    let B = byKey.get(key);
    if (!B || B.list.length >= B.cap) {
      const old = B, cap = old ? old.cap * 2 : 16;
      const im = new THREE.InstancedMesh(m.geometry, base, cap);
      if (base !== m.material || base.color.getHex() === 0xffffff) { for (let i = 0; i < cap; i++) im.setColorAt(i, _white); }
      im.name = 'minka-inst'; im.frustumCulled = false; im.castShadow = m.castShadow; im.receiveShadow = m.receiveShadow;
      im.userData.noFreeze = true; im.userData.noMerge = true; im.count = 0;
      const list = old ? old.list : [];
      B = { im, list, cap };
      // 12/17 クラウドか（重さ・稲葉山の GL の呼び）：家は動かないのに毎コマ（影の描きでも）行列の全部を送り直していた（bufferSubData 一コマ三回）。
      //   写す前の値と比べ、変わった時（倒壊・隠れた時）だけ送る（?k1217mk=0 で前）
      im.onBeforeRender = () => {
        const A = im.instanceMatrix.array, chk = window.__apx?.k1217mk !== 0 && window.__apx?.k1217mk !== '0';
        let dirty = !chk;
        for (let i = 0; i < B.list.length; i++) {
          const o = B.list[i];
          let vis = true; for (let p = o; p; p = p.parent) if (!p.visible) { vis = false; break; }
          const E = (vis ? o.matrixWorld : _zero).elements, k = i * 16;
          if (!dirty) { for (let j = 0; j < 16; j++) if (A[k + j] !== Math.fround(E[j])) { dirty = true; break; } if (!dirty) continue; }
          for (let j = 0; j < 16; j++) A[k + j] = E[j];
        }
        if (dirty) im.instanceMatrix.needsUpdate = true;
      };
      if (old) { for (let i = 0; i < list.length; i++) { im.setMatrixAt(i, list[i].matrixWorld); if (im.instanceColor) im.setColorAt(i, list[i].material.color); } im.count = list.length; old.im.removeFromParent(); old.im.dispose(); }
      root.add(im); byKey.set(key, B);
    }
    B.list.push(m);
    B.im.count = B.list.length;
    B.im.setMatrixAt(B.list.length - 1, m.matrixWorld); B.im.instanceMatrix.needsUpdate = true;
    if (B.im.instanceColor) { B.im.setColorAt(B.list.length - 1, m.material.color); B.im.instanceColor.needsUpdate = true; }
    m.layers.mask = 0;
  });
}

// 何軒も並ぶ民家（村・まとめて描く町並み）：素材の民家を、色合いと材質ごとに一つの形へ焼いて置く（家の数だけ描く回数を増やさない）。
// list：[{ x, y, z, ry, w, d, h, seed, part? }]（世界の座標・身舎の大きさ・正面 +z。part は束の一軒）。並びの先から cap 軒まで。olds（手作りの Mesh）は全部隠す
const HIDDEN = new THREE.Group();
export function extMinkaMany(...a) { return drainSteps(extMinkaManyK(...a)); }
export function* extMinkaManyK(parent, olds, list, cap = 48) {
  if (low() || off() || !list.length) return;
  whenBldg(() => {
    if (!BLDG.minka) return;
    const by = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (const h of list.slice(0, cap)) {
      const r1 = hash01(h.seed, 1), r2 = hash01(h.seed, 2), r3 = hash01(h.seed, 3), tint = Math.floor(r1 * 3) % 3;
      m4.compose(p.set(h.x, h.y - 0.2, h.z), q.setFromAxisAngle(up, h.ry),
        s.set((h.w / 9.03) * (0.94 + r1 * 0.12), (h.h / 2.76) * (0.96 + r3 * 0.08), (h.d / 4.1) * (0.94 + r2 * 0.12)));
      BLDG.minka.forEach(({ geo, mat }, k) => {
        // 12/11 K365（kaito2 毎時）：三通りの色合いを材質でなく頂点の色へ焼き、一村の描く回数を「色合い×部品」から「部品」の数へ（?apx nominkavc で前）
        const vc = !window.__apx?.nominkavc, key = vc ? 'v:' + k : tint + ':' + k;
        let a = by.get(key); if (!a) by.set(key, (a = { mat: vc ? vcMat(mat) : tintMat(mat, tint), geos: [] }));
        const gg = geo.clone().applyMatrix4(m4);
        if (vc) {
          const T = TINT[tint], n = gg.attributes.position.count, c0 = mat.vertexColors ? gg.attributes.color : null, sz = c0 ? c0.itemSize : 3;
          const arr = new Float32Array(n * sz);
          for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) arr[i * sz + j] = (c0 ? c0.array[i * sz + j] : 1) * T[j]; if (sz === 4) arr[i * 4 + 3] = c0.array[i * 4 + 3]; }
          gg.setAttribute('color', new THREE.BufferAttribute(arr, sz));
        }
        a.geos.push(gg);
      });
      let dr = by.get('dress'); if (!dr) by.set('dress', (dr = { mat: DRESS_MAT, geos: [] }));
      dr.geos.push(minkaDress().clone().applyMatrix4(m4));
    }
    for (const { mat, geos } of by.values()) {
      const g = mergeGeometries(geos); for (const x of geos) x.dispose();
      if (!g) continue;
      const m = new THREE.Mesh(g, mat);
      m.castShadow = true; m.receiveShadow = true; m.userData.ext = true; m.userData.camBlock = true;
      parent.add(m);
    }
    for (const h of list.slice(0, cap)) if (h.part) h.part.setKit(HIDDEN);   // 束の一軒は、その家の壁と屋根だけ隠す
    for (const o of olds) { o.visible = false; o.userData.extOld = true; }
  });
}

// 寺の堂の大屋根：素材の切妻の瓦屋根（両の妻は壁つき）。棟は堂の幅（x）に沿う。olds（手作りの瓦屋根と棟）は隠す。
// w×d は堂の身舎、ey は軒の高さ。画質「低」は使わない
export function extTempleRoof(grp, olds, w, d, ey) {
  // 12/12 クラウド F54 続き（1.11 黒い三角・三方ヶ原 d07・手取川 u12 ほか幅 7m 以上の堂の全戦）：素材の寺の大屋根は、面を 8000 に減らした時に
  //   平瓦の面が抜け、丸瓦の黒い筋と鋸の歯の黒い三角・市松の穴だけが残り、妻壁の三角が屋根の上へ突き出て見えた（瓦の色も 0.03 のほぼ黒）。
  //   巻きを揃えても直らない（素材の作り直し＝Mac の tools/bldg.mjs の仕事）。それまでは手作りの瓦屋根のまま描く（素材を読まないので軽い）。?f54tri=0 で前
  if (FIX_WIND) return;
  if (low() || off()) return;
  whenBldg(() => {
    if (!BLDG.temple_roof) return;
    // 素材は棟 16.7m（x）・奥行き 18.7m（z）・高さ 6.4m。堂の大屋根（軒の出 2.4m）に合わせる
    const sx = (w + 4.8) / 16.7, sz = (d + 4.8) / 18.7;
    const sy = Math.min(0.95, 0.5 + sz * 0.5);
    const g = addParts(grp, 'temple_roof', null, { margin: 0.3 / Math.min(sx, sy, sz) });
    g.scale.set(sx, sy, sz); g.position.y = ey - 0.1;
    for (const o of olds) { o.visible = false; o.userData.extOld = true; }
  });
}

// 小道具は配置する場面からだけ読む。題で待っている間には展開しない。
