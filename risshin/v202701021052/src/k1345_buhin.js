// K1345（12/23・kaito 12/06・12/09・12/19「角ばった陣笠・平らな顔・板の胴の古い体は二度と見たくない」）：
//   部品の体（units_look.js buildModel の胴・頭・腿・脛・腕＝コードで組んだ古い体）を、Blender の K697 の形（足軽 K697・侍 K697S・小袖 K697T。
//   同じ絵＝顔の目鼻口も絵のまま）を、録った立ち姿（idle）の骨で一度だけ曲げた写しへ替える。新しく形は組まない（読んだ形の頂点を骨で動かすだけ）。
//   骨の人・束（VAT）の枠が埋まった時の控え・焼き待ち・倒れた兵・会話や陣の場面の人など、部品の体が見える所の全部がこの一か所で K697 になる。
//   馬上は腿を前へ・膝を下へ曲げた座り姿で写す。?k1345b=0 で前（コードで組んだ部品の体）
import * as THREE from 'three';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { K697, K697S, K697T, K697_ON, loadK697S, loadK697, K1538, K0101Y } from './k697_body.js';
export { K0101Y };
export const K1345B = typeof location === 'undefined' || !/[?&]k1345b=0(&|$)/.test(location.search || '');
export const K1345_STAT = { made: 0, ms: 0, used: 0, notReady: 0 };
const CACHE = new Map();
// 12/24 F73 ?f73kgeo=1（既定は切・形は同じ）：d11 設楽原 iPhone 874 の描かずで、途中の援軍の一歩が 293〜336ms（その内 k1345Geo の写しが 223ms）。
//   写しの点ごと・重みごとに、骨の行列を _M へ写し（copy）、その法線の行列を逆行列から解き直し（getNormalMatrix）、点を一つずつ getX で読んでいた。
//   法線の行列は骨ごとに一度だけ作り、点と法線は配列を直に読んで、three の式と同じ順で足す（答えは一桁も変わらない・作る物の数も同じで乱数も引かない）
// 1/01 一コマの山（?k0101y=0 で前）：途中で出る人夫・小荷駄の一人目がこの写しを遅い式で作り 50〜75ms 止まっていた。答えが同じ速い式を全戦の既定に
const F73KGEO = () => K0101Y || typeof location !== 'undefined' && (/[?&]f73(kgeo|d15)=1(&|$)/.test(location.search) || (typeof window !== 'undefined' && window.__f73kgeo === 1));
// 確かめの口：作った写しの点と法線の指紋（鍵ごと）。?f73kgeo の前後で同じか見る
export function k1345Geos() { return [...CACHE.values()].filter(Boolean); }   // 12/24 F73 ?f73fall：作った写しの全部（倒れた形の作り置き用）
export function k1345Sig() { const o = {}; for (const [k, g] of CACHE) { if (!g) continue; let h = 2166136261; for (const nm of ['position', 'normal']) { const a = new Uint32Array(g.attributes[nm].array.buffer, g.attributes[nm].array.byteOffset, g.attributes[nm].array.length); for (let i = 0; i < a.length; i++) h = Math.imul(h ^ a[i], 16777619) >>> 0; } o[k] = h.toString(16); } return o; }
const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _a = new THREE.Vector3(), _an = new THREE.Vector3(), _M = new THREE.Matrix4(), _N3 = new THREE.Matrix3();
// どの形にするか：足軽・雑兵＝K697・侍と兜の人＝K697S・小袖と僧＝K697T（どれも Blender の形と絵＝顔の目鼻口は絵のまま）。
//   kacchu7 の具足の材質は骨の無い形では顔の升が黒く出た（12/23 の試し撮り）ので使わない。返すのは { key, src, clips, lod, bind, f, mat }
export function k1345Kind(look, u) {
  const L = look || {};
  const base = (K) => K && K.ready && K.src ? { key: K.samurai ? 's' : K.tachi ? 't' : 'a', K, src: K.src, clips: K.clips, lod: K.lod, bind: null, f: K.f, mat: K.baseMat } : null;
  if (L.kosode || L.monk || L.sohei) return base(K697T) || base(K697);
  const sam = (L.tier ?? 0) >= 1 || (L.hat && String(L.hat).startsWith('kabuto')) || u && (u.type === 'samurai' || u.type === 'busho' || u.type === 'cavalry');
  return base(sam ? K697S : K697) || base(K697);
}
function turn(b, axis, ang) {
  // 骨を世界の軸のまわりに回す（親の向きで局所へ直す）
  const pq = new THREE.Quaternion(); b.parent.getWorldQuaternion(pq);
  const q = new THREE.Quaternion().setFromAxisAngle(axis, ang);
  const ql = pq.clone().invert().multiply(q).multiply(pq);
  b.quaternion.premultiply(ql); b.updateMatrixWorld(true);
}
// lv：K.lod の段。sit：馬上の座り姿
export function k1345Geo(D, lv, sit = false) {
  if (!K1345B || !D || !D.src || !D.lod) return null;
  const L = Math.min(lv, D.lod.length - 1), key = D.key + L + (sit ? 'q' : '');
  if (CACHE.has(key)) { if (PRE.size && PRE.has(key)) { const n = PRE.get(key); PRE.delete(key); for (let i = 0; i < n; i++) Math.random(); } return CACHE.get(key); }
  const t0 = performance.now();
  let g = null;
  try {
    const root = skClone(D.src); let sm = null; root.traverse((o) => { if (o.isSkinnedMesh) sm = o; });
    if (!sm) return null;
    const bones = sm.skeleton.bones, hips = bones.find((b) => /Hips$/.test(b.name)), hp = hips ? hips.position.clone() : null;
    const restQ = new Map(bones.map((b) => [b, b.quaternion.clone()]));
    const clip = D.clips && D.clips.idle;
    if (clip) { const mx = new THREE.AnimationMixer(root); mx.clipAction(clip).play(); mx.update(0.4); }
    // 録った立ち姿は別の体の腰の高さで膝が曲がり、首も深く垂れる → 腕を下ろす所（肩・腕・手）だけ録った立ち姿、ほかは体の立ち姿（真っ直ぐ）のまま
    if (hips && hp) { hips.position.copy(hp); hips.quaternion.copy(restQ.get(hips)); }
    for (const b of bones) if (!/(Shoulder|Arm|ForeArm|Hand)$/.test(b.name)) b.quaternion.copy(restQ.get(b));   // 腕（肩・上腕・前腕・手首）だけ録った姿
    root.updateMatrixWorld(true);
    if (sit) {
      const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
      for (const [nm, s] of [['LeftUpLeg', 1], ['RightUpLeg', -1]]) { const b = bones.find((o) => o.name.endsWith(nm)); if (b) { turn(b, X, 1.35); turn(b, Z, 0.28 * s); } }
      for (const nm of ['LeftLeg', 'RightLeg']) { const b = bones.find((o) => o.name.endsWith(nm)); if (b) turn(b, X, -1.3); }
      root.updateMatrixWorld(true);
    }
    const inv = sm.skeleton.boneInverses, BM = bones.map((b, k) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, inv[k]).multiply(D.bind || sm.bindMatrix));
    const g0 = D.lod[L], P = g0.attributes.position, N = g0.attributes.normal, SI = g0.attributes.skinIndex, SW = g0.attributes.skinWeight;
    const pos = new Float32Array(P.count * 3), nrm = new Float32Array(P.count * 3);
    const NM = F73KGEO() ? BM.map((m) => new THREE.Matrix3().getNormalMatrix(m)) : null;
    // ?f73kgeo：点と法線の配列を直に読み、骨の行列・骨ごとに先に作った法線の行列で、three の Vector3.applyMatrix4・applyMatrix3・addScaledVector・normalize と同じ式・同じ順で足す
    const raw = NM && !P.isInterleavedBufferAttribute && !N.isInterleavedBufferAttribute && !P.normalized && !N.normalized;
    if (raw) { const pa = P.array, na = N.array, ps = P.itemSize, ns = N.itemSize, BE = BM.map((m) => m.elements), NE = NM.map((m) => m.elements);
      for (let q = 0; q < P.count; q++) {
        const px = pa[q * ps], py = pa[q * ps + 1], pz = pa[q * ps + 2], qx = na[q * ns], qy = na[q * ns + 1], qz = na[q * ns + 2];
        let ax = 0, ay = 0, az = 0, nx = 0, ny = 0, nz = 0;
        for (let k = 0; k < 4; k++) {
          const w = SW.getComponent(q, k); if (!(w > 0)) continue;
          const j = SI.getComponent(q, k), e = BE[j], f = NE[j];
          const iw = 1 / (e[3] * px + e[7] * py + e[11] * pz + e[15]);
          ax += ((e[0] * px + e[4] * py + e[8] * pz + e[12]) * iw) * w; ay += ((e[1] * px + e[5] * py + e[9] * pz + e[13]) * iw) * w; az += ((e[2] * px + e[6] * py + e[10] * pz + e[14]) * iw) * w;
          nx += (f[0] * qx + f[3] * qy + f[6] * qz) * w; ny += (f[1] * qx + f[4] * qy + f[7] * qz) * w; nz += (f[2] * qx + f[5] * qy + f[8] * qz) * w;
        }
        const s = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1); nx *= s; ny *= s; nz *= s;
        pos[q * 3] = ax; pos[q * 3 + 1] = ay; pos[q * 3 + 2] = az; nrm[q * 3] = nx; nrm[q * 3 + 1] = ny; nrm[q * 3 + 2] = nz;
      } }
    for (let q = raw ? P.count : 0; q < P.count; q++) {
      _a.set(0, 0, 0); _an.set(0, 0, 0);
      for (let k = 0; k < 4; k++) {
        const w = SW.getComponent(q, k); if (!(w > 0)) continue;
        _M.copy(BM[SI.getComponent(q, k)]);
        _v.fromBufferAttribute(P, q).applyMatrix4(_M); _a.addScaledVector(_v, w);
        _n.fromBufferAttribute(N, q).applyMatrix3(_N3.getNormalMatrix(_M)); _an.addScaledVector(_n, w);
      }
      _an.normalize();
      pos[q * 3] = _a.x; pos[q * 3 + 1] = _a.y; pos[q * 3 + 2] = _a.z; nrm[q * 3] = _an.x; nrm[q * 3 + 1] = _an.y; nrm[q * 3 + 2] = _an.z;
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    g.setAttribute('uv', g0.attributes.uv);
    for (const k of ['k6ft']) if (g0.attributes[k]) g.setAttribute(k, g0.attributes[k]);
    g.setIndex(g0.index);
    // K1538（?k1538=1）：頬かむりを足した小袖の男の形（k697_tachi2）は、頬かむりの升 (0,3) と巻き上げた袖の輪の升 (3,2) の面を材質が人ごとに捨てる。ここは絵の色のままの材質なので、面ごと外す
    if (K1538 && D.K === K697T && g0.index) { const U = g0.attributes.uv, ix = g0.index.array, keep = [];
      for (let q = 0; q < ix.length; q += 3) { const a = ix[q]; { const tx = Math.floor(U.getX(a) * 4), ty = Math.floor(U.getY(a) * 4); if (!(tx === 0 && ty === 3) && !(tx === 3 && ty === 2) && !(tx === 2 && ty === 2)) keep.push(ix[q], ix[q + 1], ix[q + 2]); } }
      if (keep.length !== ix.length) g.setIndex(new THREE.BufferAttribute(new (ix.constructor)(keep), 1)); }
    // 向き：K697 は -z を向く（兵の部品の体は +z）。大きさは骨の人と同じ f
    const f = D.f || 0.935;
    g.rotateY(Math.PI); g.scale(f, f, f);
    g.computeBoundingBox();
    if (sit) { const hy = (hp ? hp.y : 0.98) * f; g.translate(0, 0.74 - hy, 0); g.computeBoundingBox(); }   // 馬上：腰の高さを部品の体の腿の付け根（0.74）へ
    else g.translate(0, -g.boundingBox.min.y, 0);
    g.computeBoundingSphere(); g.computeBoundingBox();
    g.userData.k697 = true; g.userData.k1345 = true;
    K1345_STAT.made++;
  } catch (e) { g = null; K1345_STAT.err = String(e && e.message || e).slice(0, 120); }
  K1345_STAT.ms += performance.now() - t0;
  CACHE.set(key, g);
  return g;
}
// 何も描かない形（K697 の体に入った部品：頭・腿・脛・腕）
export const K1345_EMPTY = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([], 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 0); g.boundingBox = new THREE.Box3(); return g; })();
// 12/23 重さ（賤ヶ岳 開戦 1.6秒・『高山右近の備』の騎馬の将の一人目が 145〜169ms＝K697S の座り姿の写し（三万二千の三角を骨で曲げる）を戦の中で初めて作っていた）：
//   読み込みの間（戦の作りの yield の口）に、読めている形（K697S・K697）の立ち姿と座り姿の近い形・遠い形を先に作っておく。形・見た目は同じ（CACHE に先に入るだけ）
export function* k1345WarmSteps(sits = [false, true]) {
  if (!K1345B) return;
  for (const K of [K697S, K697]) {
    if (!K.ready || !K.src || !K.lod) continue;
    const D = k1345Kind(K.samurai ? { tier: 1 } : {}, null);
    if (!D || D.K !== K) continue;
    let far = D.lod.length - 1;
    for (let i = 1; i < D.lod.length; i++) { const g = D.lod[i]; if ((g.index ? g.index.count : g.attributes.position.count) / 3 <= 3500) { far = i; break; } }
    for (const sit of sits) for (const lv of new Set([0, far])) if (!CACHE.has(D.key + Math.min(lv, D.lod.length - 1) + (sit ? 'q' : ''))) { k1345Geo(D, lv, sit); yield; }
  }
}
// 12/23 クラウド F63（?f63ui=1・既定は切）：稲葉山の重いコマ（騎馬の将が馬に乗る一歩・k1345Geo の座り姿の写し 35ms）を読み込みの札の裏（battle.js warmStep）へ。
//   作る形は k1345WarmSteps と同じ（K697S・K697 の立ち姿と座り姿の近い形・遠い形）。形を作ると three の名札（generateUUID）が Math.random を引くので、
//   先に作る間は別の乱数で回し、引いた回数を形ごとに覚える。戦の中で初めてその形を使う時（元はそこで作っていた）に同じ回数だけ Math.random を空引きし、
//   乱数の並び（＝戦の答え）を前と同じに保つ。形・見た目は同じ（CACHE に先に入るだけ）。使われない形は空引きもしない
const PRE = new Map();
export const K1345_PRE = PRE;
// 12/24 F82（?f82pre）：sitKinds を渡すと、座り姿はその形（'s'・'a'・'t'）だけ作る（使わない足軽の座り姿を作らない＝読み込みを延ばさない）。渡さない時は今のまま
// K1360（12/26）：前倒しの組み立てで、本人・一人目の兵の前に立ち姿の写しを一つずつ別のコマで作る（作る形・乱数の空引きは下の k1345Prewarm と同じ）
export function* k1345PrewarmSteps() {
  if (!K1345B) return;
  for (const K of [K697S, K697]) {
    if (!K.ready || !K.src || !K.lod) continue;
    const D = k1345Kind(K.samurai ? { tier: 1 } : {}, null);
    if (!D || D.K !== K) continue;
    let far = D.lod.length - 1;
    for (let i = 1; i < D.lod.length; i++) { const g = D.lod[i]; if ((g.index ? g.index.count : g.attributes.position.count) / 3 <= 3500) { far = i; break; } }
    for (const lv of new Set([0, far])) {
      const key = D.key + Math.min(lv, D.lod.length - 1);
      if (CACHE.has(key)) continue;
      yield 1;
      const orig = Math.random; let n = 0, x = 0x2545f491;
      Math.random = () => { n++; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
      try { k1345Geo(D, lv, false); } finally { Math.random = orig; }
      if (CACHE.has(key)) PRE.set(key, n);
    }
  }
  yield 1;
}
// 1/01 一コマの山（?k0101y=0 で前）：小袖の男（K697T＝途中で出る人夫・小荷駄・金掘り衆）の立ち姿の写しを、出る前に一つずつ別のコマで作る（crowd_vat.js preKonTick が呼ぶ）。形・乱数の空引きは上と同じ
export function* k1345WarmT() {
  const D = k1345Kind({ kosode: 1 }, null); if (!D || D.K !== K697T) return;
  let far = D.lod.length - 1;
  for (let i = 1; i < D.lod.length; i++) { const g = D.lod[i]; if ((g.index ? g.index.count : g.attributes.position.count) / 3 <= 3500) { far = i; break; } }
  for (const lv of new Set([0, far])) {
    const key = D.key + lv; if (CACHE.has(key)) continue;
    const orig = Math.random; let n = 0, x = 0x2545f491;
    Math.random = () => { n++; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
    try { k1345Geo(D, lv, false); } finally { Math.random = orig; }
    if (CACHE.has(key)) PRE.set(key, n);
    yield 1;
  }
}
export function k1345Prewarm(sitKinds = null) {
  if (!K1345B) return 0;
  const orig = Math.random; let x = 0x2545f491, made = 0;
  for (const K of [K697S, K697]) {
    if (!K.ready || !K.src || !K.lod) continue;
    const D = k1345Kind(K.samurai ? { tier: 1 } : {}, null);
    if (!D || D.K !== K) continue;
    let far = D.lod.length - 1;
    for (let i = 1; i < D.lod.length; i++) { const g = D.lod[i]; if ((g.index ? g.index.count : g.attributes.position.count) / 3 <= 3500) { far = i; break; } }
    for (const sit of [false, true]) for (const lv of new Set([0, far])) {
      if (sit && sitKinds && !sitKinds.has(D.key)) continue;
      const key = D.key + Math.min(lv, D.lod.length - 1) + (sit ? 'q' : '');
      if (CACHE.has(key)) continue;
      let n = 0; Math.random = () => { n++; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
      try { k1345Geo(D, lv, sit); } finally { Math.random = orig; }
      if (CACHE.has(key)) { PRE.set(key, n); made++; }
    }
  }
  return made;
}
// 侍の形（K697S）が読み込みの後に読めた時：戦の前の札（introWaiting・戦は止まっている）の間か開戦一秒より前なら、その場で写しを作る（札を読む間の止まりは見えない）
export function k1345WarmLate(rt) {
  if (!K1345B || !K697_ON.sam || K697S.err) return;
  const go = () => { if (!rt || rt.over || !(rt.hud?.introWaiting || (rt.t || 0) < 1.0)) return; try { for (const _ of k1345WarmSteps()) { /* 一度に作る */ } } catch (e) { /* 戦の中で作る */ } };
  // 12/24 11:35 クラウド 賤ヶ岳の持ち主（重さ・開戦 1.6秒『高山右近の備』の足軽の作り 30〜40ms）：足軽の形（K697）も読み込みの後に読める事があり、
  //   侍の形だけ待つと足軽の写し（a0・a1）を戦の中で初めて作っていた。読めている分を先に作り、足軽の形も読めた時にもう一度（形・数・場所は同じ）。?k13a=0 で前
  if (typeof location !== 'undefined' && /[?&]k13a=0(&|$)/.test(location.search || '')) {
    if (K697S.ready) return go();
    try { Promise.resolve(loadK697S()).then(go, () => {}); } catch (e) { /* 戦の中で作る */ }
    return;
  }
  const need = [];
  try { if (!K697S.ready) need.push(loadK697S()); if (K697_ON.on && !K697.ready) need.push(loadK697()); } catch (e) { /* 戦の中で作る */ }
  if (K697S.ready) go();
  if (need.length) Promise.allSettled(need).then(go, () => {});
}
