// K1858（1/02 雲O3・紙 docs/specs/k1858_hanei_0102.md）：足軽の小道具。形は Blender（tools/k1858_mono.py → k1858_mono.js）。入れる：?k1858m=1（既定は切）
//   早合：鉄砲足軽の体の形の写しへ点を足す（描く回数は同じ）。槍の鞘：units_model.js spearSaya が柄の形へ足す。付け外しは k1858_saya.js
import * as THREE from 'three';
import { MONO } from './k1858_mono.js';
export const K1858M = typeof location !== 'undefined' && /[?&]k1858m=1(&|$)/.test(location.search);
const C = new Map(), by = (s, T) => { const b = Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); return new T(b.buffer); };
function mono(n) {
  if (C.has(n)) return C.get(n);
  const [q, p, d, f, k, w] = MONO[n], r = { P: Float32Array.from(by(p, Int16Array), (v) => v / q), N: Float32Array.from(by(d, Int8Array), (v) => v / 127), I: by(f, Uint16Array), K: by(k, Uint8Array), W: by(w, Uint8Array) };
  C.set(n, r); return r;
}
export function sayaGeo() {
  const m = mono('saya'), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(m.P.slice(), 3)); g.setAttribute('normal', new THREE.BufferAttribute(m.N.slice(), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(m.K.length * 2), 2)); g.setIndex(new THREE.BufferAttribute(m.I.slice(), 1)); return g;
}
// 体の形の写しに早合を足す。lv 2（遠い段）は足さずに元の形のまま
export function hayago(lg, lv, names, uv) {
  const at = ['Spine', 'Spine1', 'Spine2'].map((n) => names ? names.findIndex((b) => b.replace(/^mixamorig:?/, '') === n) : -1);
  if (lv > 1 || at.some((i) => i < 0)) return lg;
  const m = mono('hayago' + lv), n = lg.attributes.position.count, c = m.K.length, g = new THREE.BufferGeometry();
  const src = { ...lg.attributes }; if (!src.k2ks) src.k2ks = new THREE.BufferAttribute(new Float32Array(n), 1);
  for (const k in src) {
    const a = src[k], z = a.itemSize, r = new a.array.constructor((n + c) * z); r.set(a.array.subarray(0, n * z));
    const one = a.normalized ? a.array instanceof Uint8Array ? 255 : a.array instanceof Uint16Array ? 65535 : 1 : 1;
    for (let i = 0; i < c; i++) { const o = (n + i) * z;
      if (k === 'position') for (let j = 0; j < 3; j++) r[o + j] = m.P[i * 3 + j];
      else if (k === 'normal') for (let j = 0; j < 3; j++) r[o + j] = a.normalized ? m.N[i * 3 + j] * (a.array instanceof Int8Array ? 127 : 32767) : m.N[i * 3 + j];
      else if (k === 'uv') { r[o] = uv[0]; r[o + 1] = uv[1]; }
      else if (k === 'skinIndex') for (let j = 0; j < 3; j++) r[o + j] = at[j];
      else if (k === 'skinWeight') { const s = m.W[i * 3] + m.W[i * 3 + 1] + m.W[i * 3 + 2]; for (let j = 0; j < 3; j++) r[o + j] = m.W[i * 3 + j] / s * one; }
      else if (k === 'k2ks') r[o] = m.K[i]; }
    g.setAttribute(k, new THREE.BufferAttribute(r, z, a.normalized));
  }
  const I0 = lg.index.array, I = new (n + c > 65535 ? Uint32Array : Uint16Array)(I0.length + m.I.length); I.set(I0); for (let i = 0; i < m.I.length; i++) I[I0.length + i] = n + m.I[i];
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = lg.boundingSphere; g.boundingBox = lg.boundingBox; g.userData = { ...lg.userData, hayago: c }; return g;
}
