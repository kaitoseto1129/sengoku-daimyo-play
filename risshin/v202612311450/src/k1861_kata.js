// K1861：自由な兜の形。①鉢・眉庇・吹返し・錣の頂点に色の番号（kbPt）を付ける ②四か所の飾りを一つの形にまとめる（一回で描く）③指で描いた線を厚みのある板にする
//   形は全部、置き場に在る物（k1840_hachi.js・k1844_maedate.js・前からの前立）と、本人が描いた線だけ
import * as THREE from 'three';
import { hachiGeo, hachiKosu, maeGeo, maeMon, kabuse } from './k1840_kata.js';
import { simplifyIndex } from './qem_index.js';
import { GAZOU, GN, gazouOf } from './k1863_gazou.js';
import { PT, NC, EGAKU, KIN, FUTO, senRead, mabiku, nameraka, maeOf } from './k1861_jiyu.js';

export const KAGIRI = 6000, KUMIHIMO = 456;   // 本人の兜の三角の上限（鉢・飾り・緒の合計）と、緒の分
const cache = new Map(), tri = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
// 鉢の形に色の番号を付けた物。錣の段は、つながった板ごとに高い順
export function iroHachi(kind, fuki) {
  const g0 = hachiGeo(kind, fuki); if (cache.has(g0)) return cache.get(g0);
  const P = g0.attributes.position, W = g0.attributes.kbFlat, I = g0.index.array, n = P.count, [nm, nf] = hachiKosu(fuki), pr = Int32Array.from({ length: n }, (_, i) => i), f = (x) => { while (pr[x] !== x) x = pr[x] = pr[pr[x]]; return x; };
  for (let i = 0; i < I.length; i += 3) { pr[f(I[i])] = f(I[i + 1]); pr[f(I[i + 1])] = f(I[i + 2]); }
  const top = new Map(); for (let i = nm; i < nm + nf; i++) if (W.getX(i) > 2.9) { const r = f(i); top.set(r, Math.max(top.get(r) ?? -9, P.getY(i))); }
  const dan = [...top.keys()].sort((a, b) => top.get(b) - top.get(a)), a = new Float32Array(n);
  for (let i = 0; i < n; i++) { const w = W.getX(i); a[i] = w > 2.9 ? PT.san + Math.min(4, dan.indexOf(f(i))) : w > 2.3 ? PT.fuku : i < nm ? PT.mabi : i < nm + nf ? PT.fuki : PT.hachi; }
  const g = g0.clone(); g.setAttribute('kbPt', new THREE.BufferAttribute(a, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); cache.set(g0, g); return g;
}
// K1863：添付した画像の絵。抜いた縁の外は、内の色を少しだけ滲ませておく（板の縁に背景の色が出ない）
let shiro = null; const gazT = new Map();
function gazouE(id) {
  shiro ||= Object.assign(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), { needsUpdate: true }); const r = id && gazouOf(id); if (!r) return shiro; if (gazT.has(id)) return gazT.get(id);
  const c = document.createElement('canvas'); c.width = c.height = GN; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4;
  r.ok.then(() => { const g = c.getContext('2d'), I = r.cv.getContext('2d').getImageData(0, 0, GN, GN), p = I.data, in0 = r.m.slice(); for (let n = 0; n < 6; n++) { const was = in0.slice(); for (let q = 0; q < was.length; q++) if (!was[q]) { const x = q % GN; for (const b of [x > 0 ? q - 1 : -1, x < GN - 1 ? q + 1 : -1, q - GN, q + GN]) if (b >= 0 && b < was.length && was[b]) { p[q * 4] = p[b * 4]; p[q * 4 + 1] = p[b * 4 + 1]; p[q * 4 + 2] = p[b * 4 + 2]; in0[q] = 1; break; } } } g.putImageData(I, 0, 0); t.needsUpdate = true; });
  if (gazT.size > 5) { const k = gazT.keys().next().value; gazT.get(k).dispose(); gazT.delete(k); } gazT.set(id, t); return t;
}
// 色の表（材質へ渡す値）。選ぶ間（id 'try'）は同じ入れ物の中身だけ替える＝材質を作り直さない
let palN = 0; const pals = new Map(), Cc = new THREE.Color();
export function iroHyo(j, id) {
  let p = pals.get(id); if (!p) { if (pals.size > 8) for (const k of pals.keys()) if (k !== 'try' && k !== id) { pals.delete(k); break; } pals.set(id, p = { id, n: ++palN, c: Array.from({ length: NC }, () => new THREE.Color()), q: new THREE.Vector3(), gaz: { value: null } }); }
  p.gaz.value = gazouE(j.g); p.lace = p.c[PT.o]; j.c.forEach((h, i) => p.c[i].set(h)); p.q.set(j.q[0], j.q[1], j.q[2]); return p;
}
// ---- 飾り ----
const KEY_MK = { gold: 0, black: 6, silver: 7, red: 8, white: 11 };
let oldCrest = () => null; export const setOldCrest = (f) => { oldCrest = f; };   // 前からの前立の形（humans_armor.js が渡す：[形, 材質の鍵, 置き場] の並び）
const blank = (n) => ({ p: [], u: [], m: [], ix: [], n: 0 });
function put(o, g, mk, mx) {
  const P = g.attributes.position, U = g.attributes.uv, M = g.attributes.mk, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (mx) v.applyMatrix4(mx); o.p.push(v.x, v.y, v.z); o.u.push(M && U ? U.getX(i) : 0, M && U ? U.getY(i) : 0); o.m.push(M ? M.getX(i) : mk); }
  const I = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i); for (const k of I) o.ix.push(k + o.n); o.n += P.count;
}
function weld(o) {   // 角の法線を保つため、向きの同じ面どうしだけを束ねる（前からの前立は板の面ばかり）
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); g.setAttribute('mk', new THREE.Float32BufferAttribute(o.m, 1)); g.setIndex(o.ix); return g;
}
function moto(kind, j) {   // 一つの形（兜の座標のまま・絵の座標と塗り分けの印つき）
  const id = 'k.' + kind + (kind === EGAKU ? j.e : kind === GAZOU ? j.g : ''); if (cache.has(id)) return cache.get(id);
  let g = kind === EGAKU ? itaGeo(j.e) : kind === GAZOU ? gazouGeo(j.g) : maeGeo(kind);
  if (!g) { const L = oldCrest(kind); if (!L?.length) return null; const o = blank(); let nor = []; for (const [q, key, mx] of L) { put(o, q, KEY_MK[key] ?? 0, mx); const N = q.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(mx), v = new THREE.Vector3(); for (let i = 0; i < q.attributes.position.count; i++) { v.set(0, 0, 1); if (N) v.fromBufferAttribute(N, i); v.applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); } } g = weld(o); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); }
  if (kind === EGAKU || kind === GAZOU) for (const k of cache.keys()) if (typeof k === 'string' && k.startsWith('k.' + kind)) cache.delete(k);
  cache.set(id, g); return g;
}
const karui = new WeakMap();
function herasu(g, n) {   // 三角を n まで減らした面の並び（頂点はそのまま）
  if (tri(g) <= n * 1.05) return g.index.array; let m = karui.get(g); if (!m) karui.set(g, m = new Map()); const k = Math.round(n / 50) * 50; if (m.has(k)) return m.get(k);
  const J = simplifyIndex(Float32Array.from(g.attributes.position.array), null, Array.from(g.index.array), k) || g.index.array; m.set(k, J); return J;
}
// 置き場：形の根元（前立の自然な置き場 y 0.2・z 0.135）を、その所の根元へ移してから 大きさ・高さ・傾き
const NE = [0, 0.2, 0.135], TOP = { suji: 0.29, hoshi: 0.295, zunari: 0.28, momo: 0.345, toppai: 0.345, eboshi: 0.385, zukin: 0.335, nagaebo: 0.63, kara: 0.36 };
export function okiba(t, bowl, side = 1) {
  const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), at = t.p === 'waki' ? [side * 0.128, 0.2, 0.02] : t.p === 'zu' ? [0, TOP[bowl] ?? 0.29, -0.01] : t.p === 'ushiro' ? [0, 0.2, -0.145] : NE;
  const M = T(at[0], at[1] + t.y, at[2]).multiply(new THREE.Matrix4().makeRotationZ(side * -t.r)).multiply(new THREE.Matrix4().makeScale(side * t.s, t.s, t.s));
  return M.multiply(T(-NE[0], -NE[1], -NE[2]));
}
// 四か所を一つに。戻り：形と、画面の取っ手のための所ごとの箱
export function tachiGeo(j, bowl, hachiTri) {
  const L = []; for (const t of j.k) { const g = moto(t.k, j); if (g) for (const s of t.p === 'waki' ? [-1, 1] : [1]) L.push([t, g, okiba(t, bowl, s), s]); }
  if (!L.length) return null;
  const room = KAGIRI - KUMIHIMO - hachiTri, sum = L.reduce((a, x) => a + tri(x[1]), 0), per = L.map(([, g]) => tri(g)); let cut = per;
  const kiru = (r) => { let hi = Math.max(...per); while (per.reduce((q, v) => q + Math.min(v, hi), 0) > r && hi > 80) hi -= 10; return per.map((v) => Math.min(v, hi)); };
  let JS = null; for (let r = sum > room ? room * 0.97 : sum, n = 0; n < 8; n++, r *= 0.92) { if (sum > room) cut = kiru(r); JS = L.map(([, g], q) => herasu(g, cut[q])); if (JS.reduce((q, J) => q + J.length / 3, 0) <= room) break; }   // 減らす道具は頼んだ数まで落ちない形がある。出来た数で確かめて、収まるまで
  let nv = 0; for (const x of L) nv += x[1].attributes.position.count; const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), mk = new Float32Array(nv), kc = new Float32Array(nv * 4), ix = [], bs = {}; let o = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  const rg = {}; L.forEach(([t, g, M, s], q) => {
    (rg[t.p] ||= []).push([o, g.attributes.position.count]);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.mk, b = bs[t.p] ||= new THREE.Box3(); nm.getNormalMatrix(M); if (t.c >= 0) Cc.set(t.c);
    for (let i = 0; i < P.count; i++) { const a = o + i; v.fromBufferAttribute(P, i).applyMatrix4(M); b.expandByPoint(v); v.toArray(pos, a * 3); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, a * 3); uv[a * 2] = U.getX(i); uv[a * 2 + 1] = U.getY(i); mk[a] = K.getX(i); if (t.c >= 0) { kc[a * 4] = Cc.r; kc[a * 4 + 1] = Cc.g; kc[a * 4 + 2] = Cc.b; } kc[a * 4 + 3] = t.c >= 0 ? 1 + t.q : -1 - t.q; }
    const J = JS[q]; for (let i = 0; i < J.length; i += 3) ix.push(J[i] + o, J[i + (s < 0 ? 2 : 1)] + o, J[i + (s < 0 ? 1 : 2)] + o); o += P.count;
  });
  const g = new THREE.BufferGeometry(); g.userData.rg = rg; g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('mk', new THREE.BufferAttribute(mk, 1)); g.setAttribute('kc', new THREE.BufferAttribute(kc, 4));
  g.setIndex(ix); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData.bs = bs; return g;
}
// 紋の丸のある前立の紋の板の置き場
export function monBan(j, bowl) { const t = j.k.find((x) => x.p === 'mae'), m = t && maeMon(t.k); if (!m) return null; const M = okiba(t, bowl); return { p: m.p.clone().applyMatrix4(M), n: m.n.clone(), w: m.w * t.s }; }
export const bowlOf = (o) => (kabuse(maeOf(o.j)) === 'kara' ? 'kara' : kabuse(maeOf(o.j)) || o.bowl);
// ---- 描いた線 → 板 ----
const HEN = 0.32, Y0 = 0.185, GM = 80;   // 描く四角は一辺 32cm・下の端は眉庇の上
export function itaGeo(e) {
  const L = senRead(e); if (!L.length) return null;
  const seg = []; for (const s of L) { const w = FUTO[s.w] / 2; for (const m of s.m ? [0, 1] : [0]) { const q = nameraka(s.p).map(([x, y]) => [m ? 1 - x / 63 : x / 63, 1 - y / 63]); if (q.length < 2) seg.push([...q[0], ...q[0], w]); for (let i = 1; i < q.length; i++) seg.push([...q[i - 1], ...q[i], w]); } }
  // 線からの隔たりの升 → 0 の所を結ぶ（端は外）
  const GN = GM, N = GN + 1, D = new Float32Array(N * N).fill(9), xy = (i) => i / GN * 1.3 - 0.15;
  for (const [ax, ay, bx, by, w] of seg) { const k = GN / 1.3, lo = (v) => Math.max(0, Math.floor((v - w - 0.03 + 0.15) * k)), hi = (v) => Math.min(GN, Math.ceil((v + w + 0.03 + 0.15) * k)), dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    for (let j = lo(Math.min(ay, by)); j <= hi(Math.max(ay, by)); j++) for (let i = lo(Math.min(ax, bx)); i <= hi(Math.max(ax, bx)); i++) { const x = xy(i), y = xy(j), t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0, d = Math.hypot(x - ax - t * dx, y - ay - t * dy) - w; if (d < D[j * N + i]) D[j * N + i] = d; } }
  return ban(D, GN, xy, 170, 0);
}
// 画像の残す所（128 の目・縁を少しならす）→ 同じ板
function gazouGeo(id) {
  const r = gazouOf(id); if (!r) return null; let s = Float32Array.from(r.m); for (let n = 0; n < 2; n++) { const t = s.slice(); for (let y = 0; y < GN; y++) for (let x = 0; x < GN; x++) { let a = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const u = x + i, v = y + j; if (u >= 0 && v >= 0 && u < GN && v < GN) a += t[v * GN + u]; } s[y * GN + x] = a / 9; } }
  const M = 132, N = M + 1, D = new Float32Array(N * N).fill(0.5), xy = (i) => (i - 2) / GN; for (let j = 1; j < M; j++) for (let i = 1; i < M; i++) { const x = i - 2.5, y = GN - 1 - (j - 2.5), a = Math.floor(x), b = Math.floor(y), f = x - a, g = y - b, p = (u, v) => (u >= 0 && v >= 0 && u < GN && v < GN ? s[v * GN + u] : 0); D[j * N + i] = 0.5 - ((p(a, b) * (1 - f) + p(a + 1, b) * f) * (1 - g) + (p(a, b + 1) * (1 - f) + p(a + 1, b + 1) * f) * g); }
  return ban(D, M, xy, 260, -5);
}
function ban(D, GN, xy, TEN, MKO) {   // 升の 0 の所を結んで板にする。TEN 縁の点の上限・MKO 塗り分けの印（−5＝画像）
  const N = GN + 1, at = (i, j) => D[j * N + i];
  const next = new Map(), pt = new Map(), E = (i, j, h) => (j * N + i) * 2 + h, cr = (i, j, h) => { const id = E(i, j, h); if (!pt.has(id)) { const a = at(i, j), b = h ? at(i, j + 1) : at(i + 1, j), t = Math.max(0.02, Math.min(0.98, a / (a - b))); pt.set(id, h ? [xy(i), xy(j + t)] : [xy(i + t), xy(j)]); } return id; };
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) {
    const c = (at(i, j) < 0 ? 1 : 0) | (at(i + 1, j) < 0 ? 2 : 0) | (at(i + 1, j + 1) < 0 ? 4 : 0) | (at(i, j + 1) < 0 ? 8 : 0); if (!c || c === 15) continue;
    const b = () => cr(i, j, 0), r = () => cr(i + 1, j, 1), t = () => cr(i, j + 1, 0), l = () => cr(i, j, 1), go = (p, q) => next.set(p, q);   // 内を左に見る向き（外の輪は反時計回り）
    if (c === 1) go(b(), l()); else if (c === 2) go(r(), b()); else if (c === 3) go(r(), l()); else if (c === 4) go(t(), r()); else if (c === 5) { go(b(), r()); go(t(), l()); } else if (c === 6) go(t(), b()); else if (c === 7) go(t(), l()); else if (c === 8) go(l(), t()); else if (c === 9) go(b(), t()); else if (c === 10) { go(r(), t()); go(l(), b()); } else if (c === 11) go(r(), t()); else if (c === 12) go(l(), r()); else if (c === 13) go(b(), r()); else go(l(), b());
  }
  const loops = []; while (next.size) { let a = next.keys().next().value; const q = [], s = a; for (let n = 0; n < 9999 && next.has(a); n++) { q.push(pt.get(a)); const b = next.get(a); next.delete(a); a = b; if (a === s) break; } if (q.length > 5) loops.push(q); }
  const area = (q) => q.reduce((s, p, i) => { const r = q[(i + 1) % q.length]; return s + p[0] * r[1] - r[0] * p[1]; }, 0) / 2;
  let R = [], eps = 0.0035; do { R = loops.filter((q) => Math.abs(area(q)) > 0.0006).map((q) => { const h = q.length >> 1; return [...mabiku(q.slice(0, h + 1), eps).slice(0, -1), ...mabiku([...q.slice(h), q[0]], eps).slice(0, -1)]; }).filter((q) => q.length > 2); eps *= 1.35; } while (R.reduce((a, q) => a + q.length, 0) > TEN && eps < 0.1);
  const sg = Math.sign(R.reduce((m, q) => (Math.abs(area(q)) > Math.abs(m) ? area(q) : m), 0)) || 1, out = R.filter((q) => area(q) * sg > 0), ana = R.filter((q) => area(q) * sg < 0); if (sg < 0) for (const q of R) q.reverse();
  const inside = (p, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > p[1]) !== (q[j][1] > p[1]) && p[0] < (q[j][0] - q[i][0]) * (p[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
  const V = [], NV = [], MK = [], ix = [], X = (p) => (p[0] - 0.5) * HEN, Y = (p) => Y0 + p[1] * HEN, Z = 0.146, T = 0.0045, B = 0.0028, add = (x, y, z, a, b, c, k = MKO) => { V.push(x, y, z); NV.push(a, b, c); MK.push(k); return V.length / 3 - 1; };
  let low = null; const naka = [];
  for (const q of out) {
    const hs = ana.filter((h) => inside(h[0], q)), v2 = (a) => a.map((p) => new THREE.Vector2(X(p), Y(p))), F = THREE.ShapeUtils.triangulateShape(v2(q), hs.map(v2)), all = [q, ...hs], of = [], ob = [];
    for (const c of all) { const n = c.length; for (let i = 0; i < n; i++) { const a = c[(i + n - 1) % n], p = c[i], b = c[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], w = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u) || 1, lw = Math.hypot(...w) || 1; let nx = u[1] / lu + w[1] / lw, ny = -u[0] / lu - w[0] / lw; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; c[i].n = [nx, ny]; of.push(add(X(p) - nx * B, Y(p) - ny * B, Z + T, 0, 0, 1)); ob.push(add(X(p), Y(p), Z - T, 0, 0, -1)); } }
    for (const [a, b, c] of F) { ix.push(of[a], of[b], of[c], ob[a], ob[c], ob[b]); }
    for (const c of all) { const n = c.length, r = c.map((p) => { const [nx, ny] = p.n, x = X(p), y = Y(p), h = Math.SQRT1_2; return [add(x - nx * B, y - ny * B, Z + T, nx * h, ny * h, h), add(x, y, Z + T - B, nx * h, ny * h, h), add(x, y, Z + T - B, nx, ny, 0), add(x, y, Z - T, nx, ny, 0)]; }); for (let i = 0; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; for (const s of [0, 2]) ix.push(a[s], a[s + 1], b[s + 1], a[s], b[s + 1], b[s]); } }
    let m = q[0]; for (const p of q) if (p[1] < m[1] - 1e-4 || Math.abs(p[1] - m[1]) < 1e-4 && Math.abs(p[0] - 0.5) < Math.abs(m[0] - 0.5)) m = p; naka.push([X(m), Y(m)]); if (!low || Y(m) < low) low = Y(m);
  }
  // 板を立てる黒い棒：真ん中の一本と、離れた島へ後ろから渡す細い棒
  const bo = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0); if (l < 0.004) return; const nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w, z = Z - T - 0.0005, c = [[x0 - nx, y0 - ny, z], [x0 + nx, y0 + ny, z], [x1 + nx, y1 + ny, z], [x1 - nx, y1 - ny, z]], f = (a, b, d, e, n) => { const i = [a, b, d, e].map((p) => add(...p, ...n, 6)); ix.push(i[0], i[1], i[2], i[0], i[2], i[3]); }, q = c.map((p) => [p[0], p[1], p[2] - 0.005]); f(c[0], c[3], c[2], c[1], [0, 0, 1]); f(q[0], q[1], q[2], q[3], [0, 0, -1]); f(c[1], c[2], q[2], q[1], [nx / w, ny / w, 0]); f(c[0], q[0], q[3], c[3], [-nx / w, -ny / w, 0]); };
  if (low != null) { bo(0, 0.165, 0, low + 0.02, 0.006); for (const [x, y] of naka) if (Math.abs(x) > 0.01 || y > low + 0.02) bo(0, Math.max(0.17, low), x, y + 0.008, 0.0035); }
  if (!ix.length) return null;
  // 飾りの座標は x が見る人の左向き。描いた絵・画像が裏返しに見えないよう、ここで左右を返す（面の回りも直す）
  const U0 = MKO < 0 ? MK.flatMap((_, i) => [V[i * 3] / HEN + 0.5, (V[i * 3 + 1] - Y0) / HEN]) : new Float32Array(MK.length * 2);
  for (let i = 0; i < V.length; i += 3) { V[i] = -V[i]; NV[i] = -NV[i]; } for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(NV, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U0, 2)); g.setAttribute('mk', new THREE.Float32BufferAttribute(MK, 1)); g.setIndex(ix); return g;
}

// 画面で触っている間だけ：本人を組み直さず、色の表と飾りの形だけを入れ替える（毎コマの組み直しをしない）
export function sawari(mesh, o) {
  iroHyo(o.j, 'try'); if (!mesh) return; const b = bowlOf(o), c = mesh.children.find((x) => x.userData.kbJ === 'k'), g = tachiGeo(o.j, b, tri(mesh.geometry));
  if (c && g) { c.geometry.dispose(); c.geometry = g; c.userData.kbBase = g; }
}
// 選んだ部分を光らせる（s 0〜1・0 で元へ）。色の表と、飾りはその所の頂点の色だけを書く＝描く回数も shader も同じ
export function hikaru(mesh, o, w, s) {
  const p = iroHyo(o.j, 'try'); if (w.i) { for (const i of w.i) { const c = p.c[i]; c.r += 1.6 * s; c.g += 1.15 * s; c.b += 0.45 * s; } return; }
  const g = mesh?.children.find((x) => x.userData.kbJ === 'k')?.geometry, a = g?.attributes.kc, R = g?.userData.rg?.[w.p]; if (!a || !R) return;
  const m = g.userData.kc0 ||= a.array.slice(), t = o.j.k.find((x) => x.p === w.p); Cc.set(t && t.c >= 0 ? t.c : KIN);
  for (const [i0, n] of R) for (let i = i0 * 4; i < (i0 + n) * 4; i += 4) { if (s) { a.array[i] = Cc.r + 1.9 * s; a.array[i + 1] = Cc.g + 1.5 * s; a.array[i + 2] = Cc.b + 0.8 * s; a.array[i + 3] = Math.abs(m[i + 3]); } else for (let k = 0; k < 4; k++) a.array[i + k] = m[i + k]; }
  a.needsUpdate = true;
}
