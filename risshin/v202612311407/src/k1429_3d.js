// K1429（kaito 12/24「地図もチープだから」）：立体の地図（japan3d.js）の地形を、平らな地図と同じ実の日本の地形の絵にする。
//   高さ＝assets/map3d/kuni/hgt.webp（国土地理院の標高。tools/k1429_map/7_hgt.py）、地の絵＝all.webp・sea.webp、城＝castles.webp の小さな絵を一度の描きで。
import * as THREE from 'three';
import { GRID } from './japan_data.js';
const S = GRID.step, GC = GRID.gc, GR = GRID.gr, RW = 519;
export const SEA29 = [14, 48, 82];
const mix = (a, b, t) => a + (b - a) * t;
export const toLonLat = (x, z) => { const px = (877 + (x * 12.7 + 30) / 256) / 1024, py = (375 + (z * 12.7 - 2010) / 256) / 1024; return [px * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * py))) * 180 / Math.PI]; };
const pick = (ras) => { const o = new Int16Array(GC * GR).fill(-1); for (let r = 0; r < GR; r++) for (let q = 0; q < GC; q++) { const v = ras[Math.min(539, (r * S + 1) >> 1) * RW + Math.min(RW - 1, (q * S + 1) >> 1)]; if (v < 255) o[r * GC + q] = v; } return o; };
function hook(FB) {
  if (FB.at) return; const nr = {};
  FB.at = (scn, c) => (FB.place[scn] || FB.place.hoi).pos[c.id] || [c.c, c.r];
  FB.near = (scn) => nr[scn] || (nr[scn] = pick(FB.ras[scn] || FB.ras.hoi));
}
// 高さの升・海岸・国境
export function ground3D(FB, { contours, blur, tx, tz }) {
  hook(FB); const N = GC * GR, c = document.createElement('canvas'); c.width = GC; c.height = GR; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(FB.hgt, 0, 0); const d = g.getImageData(0, 0, GC, GR).data;
  const H = new Float32Array(N), L = new Float32Array(N), LF = new Float32Array(N); let x0 = GC, z0 = GR, x1 = 0, z1 = 0;
  for (let r = 0; r < GR; r++) for (let q = 0; q < GC; q++) { const i = r * GC + q, e = d[i * 4] / 255, l = d[i * 4 + 1] / 255; LF[i] = l; L[i] = l > 0.4 ? 1 : 0; H[i] = l > 0.02 ? 0.25 + e * e * 15 : -0.35; if (L[i] && r > 78) { x0 = Math.min(x0, q); x1 = Math.max(x1, q); z0 = Math.min(z0, r); z1 = Math.max(z1, r); } }
  const w2 = GC + 2, h2 = GR + 2, F = new Float32Array(w2 * h2), line = (fill, box) => { F.fill(0); for (let r = 0; r < GR; r++) for (let q = 0; q < GC; q++) { const v = fill(r * GC + q); if (v) F[(r + 1) * w2 + q + 1] = v; } return contours(box ? blur(F, w2, h2) : F, w2, h2, 0.5, box); };
  const X = (p) => tx((p[0] - 1) * S + 1.5), Z = (p) => tz((p[1] - 1) * S + 1.5), add = (path, Q, closed) => { Q.forEach((p, i) => (i ? path.lineTo(X(p), Z(p)) : path.moveTo(X(p), Z(p)))); if (closed) path.closePath(); };
  const coast = new Path2D(); for (const { P, closed } of line((i) => LF[i])) if (P.length > 2) add(coast, P, closed);
  const pv = pick(FB.prov), box = new Map(), borders = new Path2D(); for (let i = 0; i < N; i++) if (pv[i] >= 0) { const q = i % GC + 1, r = Math.floor(i / GC) + 1, b = box.get(pv[i]); if (!b) box.set(pv[i], [q, r, q, r]); else { b[0] = Math.min(b[0], q); b[1] = Math.min(b[1], r); b[2] = Math.max(b[2], q); b[3] = Math.max(b[3], r); } }
  const inl = (p) => { const q = Math.round(p[0]) - 1, r = Math.round(p[1]) - 1; return [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => L[(r + b) * GC + q + a]); };
  for (const [v, b] of box) for (const { P } of line((i) => (pv[i] === v ? 1 : 0), [Math.max(0, b[0] - 3), Math.max(0, b[1] - 3), Math.min(w2 - 1, b[2] + 3), Math.min(h2 - 1, b[3] + 3)])) { let cur = []; for (const p of P) { if (inl(p)) cur.push(p); else { if (cur.length > 1) add(borders, cur); cur = []; } } if (cur.length > 1) add(borders, cur); }
  return { k29: true, H, L, riv: [], coast, borders, bounds: [x0 * S, Math.max(238, z0 * S), (x1 + 1) * S, (z1 + 1) * S], base: {} };
}
// 季節の地の絵：海の深さ＋陸。縁は沖の色へ溶かす
export function seasonBase(FB, season, { X0, Z0, K, TW, TH, MOBILE }) {
  const c = document.createElement('canvas'); c.width = TW; c.height = TH; const g = c.getContext('2d'), put = (g2, im) => { g2.imageSmoothingQuality = 'high'; const k = im.width / 1037; g2.drawImage(im, X0 * k, Z0 * k, TW / K * k, TH / K * k, 0, 0, TW, TH); };
  put(g, FB.sea);
  const sea = `rgb(${SEA29.join(',')})`, fade = (x0, y0, x1, y1, w, h) => { const q = g.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, sea); q.addColorStop(1, `rgba(${SEA29.join(',')},0)`); g.fillStyle = q; g.fillRect(Math.min(x0, x1 === x0 ? 0 : x1), Math.min(y0, y1 === y0 ? 0 : y1), w, h); };
  const e = 60 * K; g.save();
  { const q = g.createLinearGradient(0, 0, e, 0); q.addColorStop(0, sea); q.addColorStop(1, `rgba(${SEA29.join(',')},0)`); g.fillStyle = q; for (const [m, w] of [[[1, 0, 0, 1, 0, 0], TH], [[-1, 0, 0, 1, TW, 0], TH], [[0, 1, 1, 0, 0, 0], TW], [[0, -1, 1, 0, 0, TH], TW]]) { g.setTransform(...m); g.fillRect(0, 0, e, w); } } g.restore();
  const l = document.createElement('canvas'); l.width = TW; l.height = TH; const h = l.getContext('2d'); put(h, FB.all);
  h.globalCompositeOperation = 'source-atop'; const ss = { 春: 'rgba(255,214,222,.05)', 秋: 'rgba(196,112,38,.15)', 冬: 'rgba(236,243,250,.26)' }[season]; if (ss) { h.fillStyle = ss; h.fillRect(0, 0, TW, TH); }
  g.drawImage(l, 0, 0); l.width = 0; return c;
}
// 家の色：薄い塗りと、境の内側の帯（平らな地図と同じ考え）
export function clanFill(g, paths, ink, P, K) {
  const lite = (id, a) => { const c = new THREE.Color(ink(id) || '#777'), q = {}; c.getHSL(q); c.setHSL(q.h, Math.min(0.62, q.s), 0.54); return `rgba(${[c.r, c.g, c.b].map((v) => Math.round(new THREE.Color(v, v, v).convertLinearToSRGB().r * 255)).join(',')},${a})`; };
  g.lineJoin = 'round';
  for (const [id, path] of paths) { g.fillStyle = lite(id, id === P ? 0.17 : 0.13); g.fill(path, 'evenodd'); g.save(); g.clip(path, 'evenodd'); for (const [w, a] of [[10, 0.14], [6, 0.22], [3, 0.4]]) { g.lineWidth = w * K; g.strokeStyle = lite(id, a); g.stroke(path); } g.restore(); }
}
// 街道：実の道の折れ線を、長さで割り振った 0〜1 の動き
export function roadCurves(FB, scn) {
  hook(FB); const M = new Map(); for (const [a, b, L] of (FB.place[scn] || FB.place.hoi).road) M.set(a + '_' + b, L);
  return (a, b) => { let L = M.get(a.id + '_' + b.id), rev = false; if (!L) { L = M.get(b.id + '_' + a.id); rev = true; } if (!L) return null;
    const p = [], len = [0]; for (let i = 0; i < L.length; i += 2) { p.push([Math.abs(L[i]), L[i + 1]]); const n = p.length; if (n > 1) len.push(len[n - 2] + Math.hypot(p[n - 1][0] - p[n - 2][0], p[n - 1][1] - p[n - 2][1])); }
    const T = len[len.length - 1] || 1; return (t) => { const v = Math.max(0, Math.min(1, rev ? 1 - t : t)) * T; let i = 1; while (i < len.length - 1 && len[i] < v) i++; const f = (v - len[i - 1]) / ((len[i] - len[i - 1]) || 1); return [mix(p[i - 1][0], p[i][0], f), mix(p[i - 1][1], p[i][1], f)]; }; };
}
// 城：小さな城の絵を、いつもこちらを向く板で（全部で一度の描き）
export function castles3D(FB, list, at, grade) {
  const KI = { hira: 1, yama: 2, toride: 3 }, L = [...list].sort((a, b) => at(a)[2] - at(b)[2]), n = L.length, pos = new Float32Array(n * 12), cor = new Float32Array(n * 8), uv = new Float32Array(n * 8), ix = [];
  L.forEach((c, i) => { const [x, y, z] = at(c), gr = grade(c), s = gr === 'hq' ? 9 : gr === 'tr' ? 6 : 7, k = c.hq && c.type !== 'yama' ? 0 : KI[c.type] ?? 1;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], j) => { pos.set([x, y, z], (i * 4 + j) * 3); cor.set([a * s, b * s + s * 0.12], (i * 4 + j) * 2); uv.set([(k + 0.004 + (a + 1) * 0.496) / 4, 0.004 + (b + 1) * 0.496], (i * 4 + j) * 2); }); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('corner', new THREE.BufferAttribute(cor, 2)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
  const map = new THREE.CanvasTexture(FB.cas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const m = new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'attribute vec2 corner; varying vec2 vUv; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); p.xy += corner * clamp(-p.z / 430.0, 0.42, 1.0); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = texture2D(map, vUv); if (gl_FragColor.a < 0.02) discard;\n#include <colorspace_fragment>\n}' });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 2; g.addEventListener('dispose', () => map.dispose()); return o;
}
