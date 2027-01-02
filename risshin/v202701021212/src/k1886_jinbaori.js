// K1886（12/30）陣羽織の仕立て直し：秀秋・滝川・勝頼・家康1581 の四領は、陣羽織が肩の下を筒で巻いた一枚の板に見えた（腕が板を突き抜け・升は 70 画素で皺が描けない）。
//   Blender の布の計算で作った、肩に掛かり・袖ぐりが開き・背が割れ・縁を取った一つの形（tools/k1886_jinbaori_bl.py → bin/b3_jinbaori_k1886.bin・約100KB）を、読んだ時に筒と入れ替える。
//   四領とも同じ一つ。色は各領の絵の今の升のまま、縁だけ各領の絵の決めた一点の色。顔と具足は触らない。?k1886jin=0 で前
import * as THREE from 'three';
import { assetBytes } from './bin_assets.js';
export const K1886JIN = typeof location === 'undefined' || !/[?&]k1886jin=0(&|$)/.test(location.search);
const FUCHI = { b3_hideaki_h: [44, 1799], b3_takigawa_h: [983, 313], b3_katsuyori_h: [71, 1878], b3_ieyasu81_h: [11, 1768] };   // 縁の色の点（2048 角の画素）
let LOAD = null;
const load = () => (LOAD ||= assetBytes('b3_jinbaori_k1886').then((b) => {
  const a = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), n = new DataView(a).getUint32(0, true), hd = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, n)));
  return { cut: hd.cut, lod: hd.lod.map((L) => { let o = 4 + n + L.at; const f = (T, k) => { const r = new T(a, o, k); o += r.byteLength; return r; };
    return { n: L.n, pos: f(Float32Array, L.n * 3), nrm: f(Float32Array, L.n * 3), uv: f(Float32Array, L.n * 2), w: f(Float32Array, L.n * 4), j: f(Uint16Array, L.n * 4), idx: f(Uint16Array, L.t * 3) }; }) };
}).catch((e) => { LOAD = null; throw e; }));
export async function k1886Jinbaori(name, gs) {   // gs＝遠近三段の形（同じ物を書き替えて返す）
  if (!K1886JIN || !FUCHI[name]) return gs;
  const D = await load(), F = FUCHI[name];
  gs.forEach((g, li) => {
    const L = D.lod[li], c = D.cut[name][li]; if (!L || !g.index || g.index.count < (c[0] + c[1]) * 3) return;
    const uv = new Float32Array(L.n * 2);
    for (let i = 0; i < L.n; i++) { const e = L.uv[i * 2] < 0; uv[i * 2] = (e ? F[0] : 9 + L.uv[i * 2] * 70) / 2048; uv[i * 2 + 1] = (e ? F[1] : 1733 + L.uv[i * 2 + 1] * 70) / 2048; }
    const add = { position: L.pos, normal: L.nrm, uv, skinIndex: L.j, skinWeight: L.w }, I = g.index.array, a0 = c[0] * 3, a1 = (c[0] + c[1]) * 3;
    // 筒の点（ほかの面が使わない点）を捨てて詰める＝記憶を増やさない
    const n0 = g.attributes.position.count, map = new Int32Array(n0).fill(-1); let k = 0;
    for (let i = 0; i < I.length; i++) if (i < a0 || i >= a1) { const v = I[i]; if (map[v] < 0) map[v] = k++; }
    const idx = new (k + L.n > 65535 ? Uint32Array : Uint16Array)(I.length - (a1 - a0) + L.idx.length); let q = 0;
    for (let i = 0; i < I.length; i++) if (i < a0 || i >= a1) idx[q++] = map[I[i]];
    for (let i = 0; i < L.idx.length; i++) idx[q++] = k + L.idx[i];
    for (const nm in add) {
      const A = g.attributes[nm], s = A.itemSize, T = A.array.constructor, out = new T((k + L.n) * s), src = A.array;
      for (let v = 0; v < n0; v++) if (map[v] >= 0) for (let x = 0; x < s; x++) out[map[v] * s + x] = src[v * s + x];
      out.set(add[nm], k * s); g.setAttribute(nm, new THREE.BufferAttribute(out, s, A.normalized));
    }
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.boundingSphere = null; g.boundingBox = null;
  });
  return gs;
}
