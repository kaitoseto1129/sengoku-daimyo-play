// K1426（kaito 12/24「この海クオリティー高いから、他の山とかも全部同じクオリティーに。どこをアップしてもずっと海しか見えない」）
//   天下の地図（japan3d.js）から降りた景色の作り直し。k1306_land.js の空・霞・海はそのまま使い、陸を国土地理院の約60m の標高・衛星の色・水域から描く。
//   形：カメラを中心にした入れ子の格子（近く 16m〜遠く 1km）を頂点の shader で標高の絵から持ち上げる。CPU は見回す間なにも作り直さない。
//   森：近くは木の絵の札（杉・松・広葉）、遠くは樹冠の陰。里：田の区画・茅葺きの家・城下の町家。川・湖・海の際は水域の形から。
//   降りる所：海の上なら一番近い陸へ寄せ、山と里が正面に見える向きを選ぶ。素材は tools/build_k1426_land.py・build_k1426_trees.mjs（assets/map3d/land/）
//   描くのは動かした時と、近くに水が見える時のさざ波だけ。?k1426=0 で前の景色（k1306_land.js）
import * as THREE from 'three';
import { SHIRO28, shiroGeo, kindOf } from './k1228_shiro3d.js';   // 12/28 あいみ：どの城も清洲城の天守の使い回しだった → 城ごとの形
import { SKY_GLSL, NOISE_GLSL, FOG_GLSL, SUN, skyMat, solidMat, keepGeo, merge, paint, hip, tile as tile9, hash2 } from './k1306_land.js';

const DIR = new URL('../assets/map3d/land/', import.meta.url).href;
const TEX = new URL('../assets/tex/', import.meta.url).href;
const MOBILE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const mix = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const Z = 19;                          // z11 のタイルの一画素＝世界 2^19 画素
const mx = (lon) => (lon + 180) / 360 * 2 ** Z;
const my = (lat) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** Z; };
const iLon = (x) => x / 2 ** Z * 360 - 180;
const iLat = (y) => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 2 ** Z))) * 180 / Math.PI;
const NM = 768, NF = 512;              // 近い絵（約60m×768＝48km 四方）・遠い絵（約250m×512＝128km 四方）

// ---------------- 素材 ----------------
let META = null;
const meta = () => META || (META = (async () => {
  const [ix, base] = await Promise.all([fetch(DIR + 'index.json').then((r) => r.json()), fetch(DIR + 'base.bin').then((r) => r.arrayBuffer())]);
  return { ...ix, base: new Int16Array(base) };
})().catch((e) => { META = null; throw e; }));
const image = (src) => new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
const pixels = (im, x = 0, y = 0, w = im.width, h = im.height) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, -x, -y); return g.getImageData(0, 0, w, h).data; };
const LAND = new Map();                // 読んだ一枚（標高・水ぎわ・色）。使い終えた物から捨てる
function landTile(M, k) {
  if (LAND.has(k)) { const p = LAND.get(k); LAND.delete(k); LAND.set(k, p); return p; }
  const p = (async () => {
    const e = M.tiles[k]; if (!e) return null;
    const [gi, ci] = await Promise.all([image(DIR + k + 'g.webp'), image(DIR + k + 'c.webp')]); if (!gi || !ci) return null;
    const g = pixels(gi), c = pixels(ci), h = new Float32Array(512 * 512), o = e[0] * 289, R = e[1], B = M.base;
    const lut = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = (i - 128) / 127; lut[i] = Math.sign(v) * Math.pow(Math.abs(v), 1 / 0.75) * R; }
    for (let y = 0; y < 512; y++) { const v = (y + 0.5) / 32, j = v | 0, fy = v - j;
      for (let x = 0; x < 512; x++) { const u = (x + 0.5) / 32, i = u | 0, fx = u - i, q = o + j * 17 + i;
        h[y * 512 + x] = (B[q] * (1 - fx) + B[q + 1] * fx) * (1 - fy) + (B[q + 17] * (1 - fx) + B[q + 18] * fx) * fy + lut[g[(y * 512 + x) * 4]]; } }
    return { h, g, c };
  })();
  LAND.set(k, p); while (LAND.size > 9) LAND.delete(LAND.keys().next().value);
  return p;
}
// 起伏の襞と斑の元（256×256・継ぎ目なし）。R＝高さ GB＝傾き A＝細かな斑。CPU（足元の高さ）と shader が同じ物を読む
let NOISE = null;
function noise() {
  if (NOISE) return NOISE;
  const N = 256, a = new Float32Array(N * N), f = new Float32Array(N * N);
  const lat = (p, s) => { const L = new Float32Array(p * p); for (let i = 0; i < L.length; i++) L[i] = hash2(i, s); return L; };
  const oct = (out, p, amp, s, ridge) => { const L = lat(p, s), q = p / N; for (let y = 0; y < N; y++) { const v = y * q, j = v | 0; let t = v - j; t = t * t * t * (t * (t * 6 - 15) + 10); const j1 = (j + 1) % p;
    for (let x = 0; x < N; x++) { const u = x * q, i = u | 0; let r = u - i; r = r * r * r * (r * (r * 6 - 15) + 10); const i1 = (i + 1) % p;
      let n = (L[j * p + i] * (1 - r) + L[j * p + i1] * r) * (1 - t) + (L[j1 * p + i] * (1 - r) + L[j1 * p + i1] * r) * t; if (ridge) n = 1 - Math.abs(n * 2 - 1); out[y * N + x] += n * amp; } } };
  oct(a, 5, 0.40, 3, 1); oct(a, 11, 0.30, 5, 1); oct(a, 23, 0.17, 7, 1); oct(a, 47, 0.09, 9, 1); oct(a, 96, 0.04, 12);
  oct(f, 32, 0.4, 13); oct(f, 64, 0.3, 17); oct(f, 128, 0.3, 19);
  let lo = 9, hi = -9; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  const d = new Uint8Array(N * N * 4), w = N - 1;
  for (let i = 0; i < a.length; i++) a[i] = Math.round((a[i] - lo) / (hi - lo) * 255) / 255;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x;
    d[k * 4] = a[k] * 255; d[k * 4 + 1] = clamp(128 + (a[y * N + ((x + 1) & w)] - a[y * N + ((x - 1) & w)]) * 400, 0, 255); d[k * 4 + 2] = clamp(128 + (a[((y + 1) & w) * N + x] - a[((y - 1) & w) * N + x]) * 400, 0, 255); d[k * 4 + 3] = f[k] * 255; }
  return (NOISE = { a, d });
}
// 上から見た樹冠（継ぎ目なし 160m 四方）。RG＝向き B＝高さと陰 A＝木ごとの色
let CANOPY = null;
function canopy() {
  if (CANOPY) return CANOPY;
  const N = 512, C = 21, s = N / C, d = new Uint8Array(N * N * 4), cx = [], cy = [], cr = [], ch = [];
  for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { cx.push((i + 0.15 + hash2(i, j * 7 + 1) * 0.7) * s); cy.push((j + 0.15 + hash2(i + 91, j * 5) * 0.7) * s); cr.push(s * (0.52 + hash2(i, j + 400) * 0.42)); ch.push(hash2(i + 33, j + 77)); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const ci = (x / s) | 0, cj = (y / s) | 0; let bh = 0, bx = 0, by = 0, bt = 0.5;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = ((cj + j + C) % C) * C + ((ci + i + C) % C);
      let dx = x - cx[k], dy = y - cy[k]; if (dx > N / 2) dx -= N; if (dx < -N / 2) dx += N; if (dy > N / 2) dy -= N; if (dy < -N / 2) dy += N;
      const r = Math.hypot(dx, dy) / cr[k]; if (r >= 1) continue; const h = Math.sqrt(1 - r * r) * (0.6 + ch[k] * 0.4); if (h > bh) { bh = h; bx = dx / cr[k]; by = dy / cr[k]; bt = ch[k]; } }
    const q = (y * N + x) * 4, j1 = (hash2(x, y) - 0.5) * 0.5, j2 = (hash2(y, x + 7) - 0.5) * 0.5;
    d[q] = 128 + clamp(bx * 0.85 + j1, -1, 1) * 127; d[q + 1] = 128 + clamp(by * 0.85 + j2, -1, 1) * 127; d[q + 2] = clamp(bh * 0.85 + 0.15 * hash2(x >> 1, y >> 1), 0, 1) * 255; d[q + 3] = bt * 255; }
  return (CANOPY = d);
}
function boxBlur(a, n, r) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length), k = 1 / (2 * r + 1);
  for (let y = 0; y < n; y++) { let s = 0; for (let i = -r; i <= r; i++) s += a[y * n + clamp(i, 0, n - 1)]; for (let x = 0; x < n; x++) { t[y * n + x] = s * k; s += a[y * n + Math.min(n - 1, x + r + 1)] - a[y * n + Math.max(0, x - r)]; } }
  for (let x = 0; x < n; x++) { let s = 0; for (let i = -r; i <= r; i++) s += t[clamp(i, 0, n - 1) * n + x]; for (let y = 0; y < n; y++) { o[y * n + x] = s * k; s += t[Math.min(n - 1, y + r + 1) * n + x] - t[Math.max(0, y - r) * n + x]; } }
  return o;
}

// 降りる所のまわりの標高・水・色を一枚に組む
async function region(lon, lat) {
  const M = await meta();
  const cx = Math.round(mx(lon)), cy = Math.round(my(lat)), mpp = 40075016.7 * Math.cos(lat * Math.PI / 180) / 2 ** Z;
  const H = new Float32Array(NM * NM).fill(-30), SD = new Float32Array(NM * NM).fill(-254), C = new Uint8Array(NM * NM * 4), FO = new Uint8Array(NM * NM), TW = new Uint8Array(NM * NM);
  const x0 = cx - NM / 2, y0 = cy - NM / 2;
  // 遠く：z9 の標高（250m ごと）
  const f0x = Math.floor(cx / 4) - NF / 2, f0y = Math.floor(cy / 4) - NF / 2, FH = new Float32Array(NF * NF).fill(-20), jobs = [];
  for (let ty = Math.floor(f0y / 256); ty * 256 < f0y + NF; ty++) for (let tx = Math.floor(f0x / 256); tx * 256 < f0x + NF; tx++) jobs.push(tile9(tx + '_' + ty).then((t) => {
    if (!t) return; for (let y = Math.max(0, f0y - ty * 256); y < 256 && ty * 256 + y < f0y + NF; y++) for (let x = Math.max(0, f0x - tx * 256); x < 256 && tx * 256 + x < f0x + NF; x++) { const h = t.h[y * 256 + x]; FH[(ty * 256 + y - f0y) * NF + tx * 256 + x - f0x] = h <= 0.8 ? -20 : h; } }));
  const holes = [];
  for (let ty = Math.floor(y0 / 512); ty * 512 < y0 + NM; ty++) for (let tx = Math.floor(x0 / 512); tx * 512 < x0 + NM; tx++) {
    const xa = Math.max(0, x0 - tx * 512), xb = Math.min(512, x0 + NM - tx * 512), ya = Math.max(0, y0 - ty * 512), yb = Math.min(512, y0 + NM - ty * 512);
    jobs.push(landTile(M, tx + '_' + ty).then((t) => {
      if (!t) { holes.push([tx * 512 - x0, ty * 512 - y0, xa, xb, ya, yb]); return; }
      for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) { const k = (ty * 512 + y - y0) * NM + tx * 512 + x - x0, i = y * 512 + x, m = (512 + (y >> 1)) * 512 + (x >> 1);
        H[k] = t.h[i]; SD[k] = (t.g[(512 * 512 + i) * 4] - 128) * 2; C[k * 4] = t.c[i * 4]; C[k * 4 + 1] = t.c[i * 4 + 1]; C[k * 4 + 2] = t.c[i * 4 + 2]; FO[k] = t.c[m * 4]; TW[k] = t.c[(m + 256) * 4]; } })); }
  const farIm = image(DIR + 'far.webp');
  await Promise.all(jobs);
  // 細かい標高の無い所（蝦夷地など）：z9 の標高で埋める
  for (const [ox, oy, xa, xb, ya, yb] of holes) for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
    const X = ox + x, Y = oy + y, u = clamp((X + x0) / 4 - f0x - 0.5, 0, NF - 1.01), v = clamp((Y + y0) / 4 - f0y - 0.5, 0, NF - 1.01), i = u | 0, j = v | 0, fx = u - i, fy = v - j, q = j * NF + i, k = Y * NM + X;
    const h = (FH[q] * (1 - fx) + FH[q + 1] * fx) * (1 - fy) + (FH[q + NF] * (1 - fx) + FH[q + NF + 1] * fx) * fy; H[k] = h; SD[k] = clamp(h * 12, -254, 254);
    const s = Math.hypot(FH[q + 1] - FH[q], FH[q + NF] - FH[q]) / 250, fo = clamp(s * 7 + (h - 60) / 300, 0, 1); FO[k] = fo * 255; C[k * 4] = mix(120, 62, fo); C[k * 4 + 1] = mix(128, 84, fo); C[k * 4 + 2] = mix(66, 44, fo); }
  // 低い陸は水の上へ、川と湖は岸より下へ
  for (let k = 0; k < H.length; k++) { if (SD[k] > 0) H[k] = Math.max(H[k], 1.6 + Math.min(1.5, SD[k] / 60)); else if (H[k] > -1) H[k] = Math.max(H[k], 1.2); if (SD[k] < -16 && H[k] < 1) H[k] = Math.min(H[k], -5); H[k] -= 2.6 * sstep(12, -24, SD[k]); }
  return { M, cx, cy, mpp, H, SD, C, FO, TW, FH, f0x, f0y, x0, y0, farIm: await farIm,
    toXZ: (lo, la) => [(mx(lo) - cx) * mpp, (my(la) - cy) * mpp], toLL: (x, z) => [iLon(cx + x / mpp), iLat(cy + z / mpp)] };
}
const idx = (R, x, z) => clamp(Math.floor(z / R.mpp + NM / 2), 0, NM - 1) * NM + clamp(Math.floor(x / R.mpp + NM / 2), 0, NM - 1);
// 一番近い陸（岸から 150m より内。平らな所を先に）
function nearestLand(R, x, z) {
  const px = Math.floor(x / R.mpp + NM / 2), py = Math.floor(z / R.mpp + NM / 2); let best = null, bd = 1e9;
  for (let y = 4; y < NM - 4; y += 2) for (let xx = 4; xx < NM - 4; xx += 2) { const k = y * NM + xx; if (R.SD[k] < 150) continue;
    const s = Math.abs(R.H[k + 2] - R.H[k - 2]) + Math.abs(R.H[k + 2 * NM] - R.H[k - 2 * NM]), d = Math.hypot(xx - px, y - py) + Math.min(30, s * 0.4) - R.TW[k] * 0.03; if (d < bd) { bd = d; best = [(xx + 0.5 - NM / 2) * R.mpp, (y + 0.5 - NM / 2) * R.mpp]; } }
  return best;
}

// ---------------- 絵の決まり ----------------
const HGT_GLSL = `
uniform highp sampler2D tH, tFH, tN, tC, tNo; uniform float uMpp;
float cr(vec4 p, float t) { return p.y + 0.5 * t * (p.z - p.x + t * (2.0 * p.x - 5.0 * p.y + 4.0 * p.z - p.w + t * (3.0 * (p.y - p.z) + p.w - p.x))); }
float bic(highp sampler2D s, vec2 px, int n) { px -= 0.5; vec2 f = fract(px); ivec2 b = ivec2(floor(px)); vec4 r;
  for (int j = 0; j < 4; j++) { vec4 q; for (int i = 0; i < 4; i++) q[i] = texelFetch(s, clamp(b + ivec2(i - 1, j - 1), ivec2(0), ivec2(n - 1)), 0).r; r[j] = cr(q, f.x); }
  return cr(r, f.y); }
vec2 nuv(vec2 p) { return p / uMpp / ${NM}.0 + 0.5; }
float farK(vec2 p) { vec2 a = abs(p) / (uMpp * ${NM / 2}.0); return smoothstep(0.84, 0.95, max(a.x, a.y)); }
float rough(vec4 n) { vec2 g = n.xy * 2.0 - 1.0; return smoothstep(0.10, 0.45, length(g)) * smoothstep(0.51, 0.56, n.z); }
float hgt(vec2 p) { float k = farK(p), h = 0.0;
  if (k < 1.0) { h = bic(tH, p / uMpp + ${NM / 2}.0, ${NM}); vec4 n = textureLod(tN, nuv(p), 0.0); h += (textureLod(tNo, p / 2048.0, 0.0).r - 0.45) * 46.0 * rough(n); }
  if (k > 0.0) h = mix(h, bic(tFH, p / (uMpp * 4.0) + ${NF / 2}.0 + uFO, ${NF}), k);
  return h; }`;
const WATER_GLSL = `
uniform float uT;
vec3 waterCol(vec3 w, float sd, float sea) {
  vec3 v = normalize(w - cameraPosition); vec2 p = w.xz; float ds = length(w - cameraPosition);
  float wx = fb(p / 60.0 + vec2(uT * 0.02, 0.0)) - 0.5, wz = fb(p / 60.0 + vec2(5.2, uT * 0.017)) - 0.5;
  float near = 1.0 - smoothstep(300.0, 4000.0, ds), fx = 0.0, fz = 0.0;
  if (near > 0.0) { fx = fb(p / 9.0 + uT * 0.05) - 0.5; fz = fb(p / 9.0 - uT * 0.04 + 3.0) - 0.5; }
  float calm = mix(0.45, 1.0, sea) * 0.35;
  vec3 n = normalize(vec3((wx + fx * near) * calm, 1.0, (wz + fz * near) * calm));
  vec3 r = reflect(v, n); r.y = abs(r.y);
  float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-v, n), 0.0), 5.0), shal = smoothstep(-190.0, -5.0, sd);
  vec3 deep = mix(vec3(0.10, 0.22, 0.27), vec3(0.22, 0.38, 0.36), shal * 0.8);
  vec3 c = mix(deep, skyCol(r), clamp(fr, 0.0, 1.0));
  c += vec3(1.0, 0.9, 0.7) * pow(max(dot(r, uSun), 0.0), 300.0) * 1.5 * mix(0.5, 1.0, sea);
  float fo = smoothstep(-16.0, -2.0, sd + (wx + wz) * 14.0 + 5.0 * sin(sd * 0.30 + uT * 0.8 + wx * 9.0)) * sea * (1.0 - smoothstep(2500.0, 6000.0, ds));
  return mix(c, vec3(0.90, 0.93, 0.92), fo * (0.3 + 0.7 * vn(p / 3.0)) * 0.7);
}`;
const GROUND_VS = `
uniform vec2 uFO, uC; uniform float uS, uHalf; ${HGT_GLSL}
varying vec3 vW;
void main() {
  vec2 p = position.xz * uS + uC; vec2 a = abs(p - cameraPosition.xz) / uHalf;
  float m = smoothstep(0.72, 0.93, max(a.x, a.y)); p -= mod(position.xz, 2.0) * uS * m;
  vW = vec3(p.x, hgt(p), p.y); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const GROUND_FS = `
uniform vec2 uFO; uniform highp sampler2D tN, tC, tNo, tCa, tFN, tFC, tGr, tRo; uniform float uMpp; varying vec3 vW;
${WATER_GLSL}
void main() {
  vec2 p = vW.xz, a = abs(p) / (uMpp * ${NM / 2}.0); float far = smoothstep(0.84, 0.95, max(a.x, a.y));
  vec2 uv = p / uMpp / ${NM}.0 + 0.5, fuv = (p / (uMpp * 4.0) + uFO) / ${NF}.0 + 0.5;
  vec4 N = texture2D(tN, uv), C = texture2D(tC, uv);
  if (far > 0.0) { N = mix(N, texture2D(tFN, fuv), far); C = mix(C, texture2D(tFC, fuv), far); }
  float dist = length(vW - cameraPosition), sd = (N.z * 255.0 - 128.0) * 2.0, fw = max(length(dFdx(p)), length(dFdy(p)));
  if (vW.y < 0.2 && sd < 0.0) sd = min(sd, -1.0);
  vec4 n0 = texture2D(tNo, p / 2048.0), n1 = texture2D(tNo, p / 311.0), n2 = texture2D(tNo, p.yx / 47.0), big = texture2D(tNo, p / 21000.0 + 0.3);
  sd += (n1.a - 0.5) * 5.0 + (n0.a - 0.5) * 9.0;
  vec2 g = N.xy * 2.0 - 1.0; float slope = length(g), ro = smoothstep(0.10, 0.45, slope) * (1.0 - far);
  vec2 dt = (n0.yz * 255.0 - 128.0) / 400.0 / 16.0 * 46.0 * ro;             // 形（頂点の襞）と同じ傾き
  vec2 fn = (n1.yz - 0.5) * (0.35 * ro + 0.05) + (n2.yz - 0.5) * 0.10 * (1.0 - smoothstep(2.0, 12.0, fw));
  vec3 n = normalize(vec3(-g.x * 1.6 - dt.x - fn.x, 1.0, -g.y * 1.6 - dt.y - fn.y));
  float fo = N.w, sh = C.w; C.rgb = mix(vec3(dot(C.rgb, vec3(0.3, 0.59, 0.11))), C.rgb, 0.76) * vec3(1.05, 0.99, 0.97); vec3 c = C.rgb; float spec = 0.0;
  c *= 0.86 + 0.28 * n1.a;
  float open = 1.0 - smoothstep(0.12, 0.5, fo);
  // 田と畑：平らな里を区画に割る（字ごとに向きが違う・畦・水の張った田・畑の畝）
  float paddy = open * (1.0 - smoothstep(0.05, 0.11, slope)) * (1.0 - smoothstep(700.0, 1100.0, vW.y)) * smoothstep(18.0, 45.0, sd) * (1.0 - far);
  if (paddy > 0.01) {
    vec2 w = p + (n0.ar - 0.5) * vec2(20.0, 34.0), bl = floor(w / 420.0); float an = floor(h21(bl) * 4.0) * 0.38 + 0.1, cs = cos(an), sn = sin(an);
    vec2 q = mat2(cs, sn, -sn, cs) * w / vec2(46.0, 21.0); q.x += floor(q.y) * 0.37; vec2 id = floor(q), f = fract(q), r2 = vec2(h21(id), h21(id + 17.0));
    vec3 pc = c * mix(vec3(0.84, 0.95, 0.80), vec3(1.14, 1.07, 0.96), r2.x) * (0.94 + 0.12 * step(0.5, r2.y));
    float hata = step(0.84, r2.x) * step(r2.y, 0.6); pc = mix(pc, vec3(0.43, 0.345, 0.235) * (0.9 + 0.2 * r2.y), hata * 0.45);
    float vis = 1.0 - smoothstep(6.0, 22.0, fw), row = 0.5 + 0.5 * sin(f.y * 6.2832 * mix(16.0, 9.0, hata)); pc *= 1.0 - (0.10 + 0.22 * hata) * row * (1.0 - smoothstep(0.35, 1.0, fw));
    float wet = step(0.965, r2.y) * (1.0 - hata); vec3 v = normalize(vW - cameraPosition);
    pc = mix(pc, mix(vec3(0.33, 0.36, 0.28), skyCol(reflect(v, vec3(0.0, 1.0, 0.0))), 0.35 + 0.5 * pow(1.0 - max(-v.y, 0.0), 3.0)), wet * 0.8);
    vec2 e = min(f, 1.0 - f) * vec2(46.0, 21.0); float az = 1.0 - smoothstep(0.7, 1.3 + fw, min(e.x, e.y)); az *= min(1.0, 1.6 / max(fw, 0.6));
    vec2 be = min(fract(w / 420.0), 1.0 - fract(w / 420.0)) * 420.0; float road = (1.0 - smoothstep(1.6, 2.6 + fw, min(be.x, be.y))) * min(1.0, 3.0 / max(fw, 1.0));
    pc = mix(pc, vec3(0.40, 0.44, 0.22), az * 0.75); pc = mix(pc, vec3(0.60, 0.52, 0.38), road * 0.85);
    c = mix(c, pc, paddy * mix(0.25, 1.0, vis));
  }
  // 草地：近くは草の絵
  float nearD = 1.0 - smoothstep(0.15, 1.2, fw);
  if (nearD > 0.0) { float gr = texture2D(tGr, p / 5.0).g; c *= 0.88 + 0.24 * n2.a; c *= mix(1.0, 0.62 + 0.80 * gr, nearD * (1.0 - paddy * 0.4)); }
  // 森：樹冠（木ごとの丸みと陰と色）
  float wood = smoothstep(0.25, 0.6, fo + (n1.a - 0.5) * 0.5) * (1.0 - far * 0.6);
  if (wood > 0.01) { vec4 k = texture2D(tCa, p / 160.0), k2 = texture2D(tCa, p.yx / 419.0 + 0.37);
    float cl = 1.0 - smoothstep(40.0, 160.0, fw);
    vec2 kn = (k.xy * 2.0 - 1.0) + (k2.xy * 2.0 - 1.0) * 0.6; n = normalize(n + vec3(kn.x, 0.0, kn.y) * 0.8 * wood * cl);
    vec3 fc = C.rgb * mix(vec3(0.80, 0.90, 0.84), vec3(1.20, 1.10, 0.95), k.w) * (0.80 + 0.40 * k2.w) * mix(1.0, 0.42 + 0.95 * k.z, cl) * (0.72 + 0.32 * n0.a);
    c = mix(c, fc, wood); }
  // 岩：急な斜面の地肌
  float rock = smoothstep(0.52, 0.80, slope + (n1.r - 0.5) * 0.5) * (1.0 - far) * (1.0 - wood * 0.55);
  if (rock > 0.01) { vec3 rt = texture2D(tRo, vec2(p.x + p.y, vW.y * 1.3) / 34.0).rgb * 0.6 + texture2D(tRo, p / 150.0).rgb * 0.4; c = mix(c, rt * vec3(0.95, 0.98, 1.02) * (0.75 + 0.5 * n1.r), rock * 0.8); }
  // 河原・浜：水ぎわの砂利と砂
  float bank = (1.0 - smoothstep(1.0, 16.0, sd)) * (1.0 - far); c = mix(c, vec3(0.66, 0.62, 0.52) * (0.8 + 0.4 * n2.a), bank * 0.85);
  // 雪
  float snow = smoothstep(2650.0, 3050.0, vW.y + (n0.r - 0.5) * 500.0 - slope * 420.0); c = mix(c, vec3(0.93, 0.94, 0.97), snow);
  float cloud = 1.0 - 0.42 * smoothstep(0.42, 0.62, big.a * 0.6 + big.r * 0.4);
  float l = max(dot(n, uSun), 0.0) * sh * cloud;
  vec3 lin = pow(max(c, 0.0), vec3(2.2)), amb = mix(vec3(0.30, 0.29, 0.26), vec3(0.42, 0.50, 0.62), n.y * 0.5 + 0.5) * 0.62;
  lin *= amb + vec3(1.0, 0.94, 0.84) * l * 1.75;
  vec3 o = pow(lin, vec3(1.0 / 2.2));
  float wa = 1.0 - smoothstep(-1.5 - fw * 0.5, 1.5 + fw * 0.5, sd);
  if (wa > 0.0) o = mix(o, waterCol(vW, sd, vW.y < 1.0 ? 1.0 : 0.0), wa);
  gl_FragColor = vec4(aerial(o, vW), 1.0);
}`;
const SEA_FS = `
uniform sampler2D tN; uniform float uMpp; varying vec3 vW; ${WATER_GLSL}
void main() { vec2 uv = vW.xz / uMpp / ${NM}.0 + 0.5; float sd = -254.0; if (max(abs(uv.x - 0.5), abs(uv.y - 0.5)) < 0.45) { sd = (texture2D(tN, uv).z * 255.0 - 128.0) * 2.0; if (sd > -3.0) sd = -24.0; }
  gl_FragColor = vec4(aerial(waterCol(vW, sd, 1.0), vW), 1.0); }`;
// 木：格子の番号から置き場・種類・大きさを決める（CPU は何も持たない）。札はカメラへ向く
const TREE_VS = `
uniform vec2 uFO, uTC; uniform float uSp, uR0, uR1, uSh; uniform int uN; uniform vec3 uSun; ${HGT_GLSL}
varying vec3 vW; varying vec2 vU; varying vec3 vC; varying float vL;
uint hs(uvec2 q) { q = q * uvec2(1597334677u, 3812015801u); uint n = (q.x ^ q.y) * 1597334677u; n ^= n >> 15; return n * 2246822519u; }
void main() {
  vec2 c0 = floor(uTC / uSp); ivec2 g = ivec2(gl_InstanceID % uN, gl_InstanceID / uN) - uN / 2 + ivec2(c0);
  uint h = hs(uvec2(g + 100000)); float r1 = float(h & 1023u) / 1023.0, r2 = float((h >> 10) & 1023u) / 1023.0, r3 = float((h >> 20) & 1023u) / 1023.0, r4 = fract(r1 * 7.13 + r2 * 3.7);
  vec2 p = (vec2(g) + vec2(r1, r2)) * uSp; vec4 n = textureLod(tN, nuv(p), 0.0), c = textureLod(tC, nuv(p), 0.0); vec4 nn = textureLod(tNo, p / 311.0, 0.0);
  float sd = (n.z * 255.0 - 128.0) * 2.0, d = length(p - cameraPosition.xz);
  float fo = smoothstep(0.15, 0.48, n.w + (nn.a - 0.5) * 0.4), grove = smoothstep(0.80, 0.86, textureLod(tNo, p / 1400.0 + 0.2, 0.0).a) * step(sd, 250.0) * 0.5;
  float on = step(r3, max(fo, grove)) * step(14.0, sd) * smoothstep(uR0, uR0 * 1.12 + 1.0, d) * (1.0 - smoothstep(uR1 * 0.82, uR1, d));
  gl_Position = vec4(0.0, 0.0, -2.0, 1.0); vW = vec3(0.0); vU = vec2(0.0); vC = vec3(1.0); vL = 1.0;
  if (on < 0.02) return;
  float y = hgt(p); if (y < 1.0 || y > 2500.0) return;
  float hi = smoothstep(500.0, 1300.0, y), k = r4 < mix(0.42, 0.85, hi) ? 0.0 : r4 < mix(0.52, 0.86, hi) ? 1.0 : r4 < 0.8 ? 2.0 : 3.0;
  float s = (k < 0.5 ? 19.5 : k < 1.5 ? 14.0 : 15.0) * (0.72 + 0.55 * r2) * mix(0.35, 1.0, on) * mix(1.0, 0.62, smoothstep(1500.0, 2400.0, y));
  vec3 base = vec3(p.x, y - 0.6 - s * 0.10 * fo, p.y), v = normalize(base - cameraPosition), rt = normalize(vec3(-v.z, 0.0, v.x)), up = normalize(mix(vec3(0.0, 1.0, 0.0), cross(rt, v), 0.45));
  if (up.y < 0.0) up = -up;
  if (uSh > 0.5) { vec2 sd2 = -normalize(uSun.xz), q = p + vec2(-sd2.y, sd2.x) * position.x * s + sd2 * (position.y - 0.04) * s * 1.25; vW = vec3(q.x, hgt(q) + 0.5, q.y); vU = vec2((k + 0.5 + position.x * 0.98) / 4.0, position.y); vL = c.a * (1.0 - fo) * (1.0 - smoothstep(uR1 * 0.5, uR1 * 0.8, d)); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0); return; }
  vW = base + rt * position.x * s + up * position.y * s; float fl = r1 > 0.5 ? position.x : -position.x;
  vU = vec2((k + 0.5 + fl * 0.98) / 4.0, position.y); vC = mix(vec3(1.0), c.rgb / vec3(0.24, 0.32, 0.16), 0.75) * (0.80 + 0.45 * r3); vL = c.a * mix(0.45, 1.05, smoothstep(0.05, 0.65, dot(normalize(vec3(-(n.x * 2.0 - 1.0) * 1.6, 1.0, -(n.y * 2.0 - 1.0) * 1.6)), uSun))) * (1.0 - 0.42 * smoothstep(0.42, 0.62, textureLod(tNo, p / 21000.0 + 0.3, 0.0).a * 0.6 + textureLod(tNo, p / 21000.0 + 0.3, 0.0).r * 0.4));
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
const TREE_FS = `
uniform sampler2D tT; varying vec3 vW; varying vec2 vU; varying vec3 vC; varying float vL;
void main() { vec4 t = vec4(texture2D(tT, vec2(vU.x, 0.502 + vU.y * 0.497)).rgb, texture2D(tT, vec2(vU.x, 0.002 + vU.y * 0.496)).g); vec2 q = vU * vec2(2048.0, 512.0); float lod = max(0.0, log2(max(length(dFdx(q)), length(dFdy(q)))));
  if (t.a * (1.0 + lod * 0.28) < 0.45) discard;
  vec3 tc = t.rgb * vC; tc = mix(vec3(dot(tc, vec3(0.3, 0.59, 0.11))), tc, 0.80); tc = mix(tc, vC * vec3(0.27, 0.32, 0.19), 0.22);
  vec3 lin = pow(tc * 1.18, vec3(2.2)) * vec3(1.05, 1.0, 0.80) * mix(vec3(0.44, 0.50, 0.60), vec3(1.16, 1.09, 0.98), vL) * mix(0.55, 1.15, smoothstep(0.1, 0.9, vU.y));
  gl_FragColor = vec4(aerial(pow(lin, vec3(1.0 / 2.2)), vW), 1.0); }`;
const TSH_FS = `
uniform sampler2D tT; varying vec3 vW; varying vec2 vU; varying vec3 vC; varying float vL;
void main() { float a = texture2D(tT, vec2(vU.x, 0.002 + vU.y * 0.496)).g * vL * 0.5; if (a < 0.02) discard; gl_FragColor = vec4(0.05, 0.07, 0.08, a); }`;
// 家と城：頂点の色に、屋根だけ絵を掛ける（uv.x が負の所は壁）
// 城ごとの形：面の種類で瓦の筋・石の目・板の線・茅の目を付ける（絵は読まない）
const SHIRO_VS = 'attribute vec4 aC; attribute float aK; varying vec3 vC, vN, vW, vP; varying float vK; void main() { vC = aC.rgb; vK = aK; vP = position; vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const SHIRO_FS = `
varying vec3 vC, vN, vW, vP; varying float vK;
void main() { vec3 n = normalize(vN), c = vC, t = normalize(vec3(n.z, 0.0, -n.x) + vec3(1e-4, 0.0, 0.0)); float u = dot(vP, t), k = floor(vK + 0.5), fd = clamp(1.6 - length(vW - cameraPosition) / 900.0, 0.0, 1.0);
  if (k == 1.0) { float s = abs(fract(u / 0.62) - 0.5) * 2.0; c *= mix(1.0, 0.70 + 0.55 * s, fd); c *= 0.93 + 0.14 * h21(floor(vec2(u / 0.62, vP.y / 0.5))); }
  else if (k == 2.0) { float r = floor(vP.y / 1.05); vec2 q = vec2(u / 1.7 + h21(vec2(r, 3.0)), vP.y / 1.05), f = abs(fract(q) - 0.5); c *= 0.80 + 0.36 * h21(floor(q)); c *= mix(1.0, 0.55, fd * smoothstep(0.40, 0.49, max(f.x, f.y))); }
  else if (k == 3.0) c *= mix(1.0, 0.72 + 0.5 * step(0.16, fract(vP.y / 0.55)), fd);
  else if (k == 4.0) c *= 0.86 + 0.28 * h21(floor(vec2(u / 0.22, vP.y / 1.3)));
  else if (k == 5.0) c *= 0.84 + 0.32 * vn(vW.xz * 0.35 + vW.y * 0.2);
  vec3 lin = pow(c, vec3(2.2)), amb = mix(vec3(0.30, 0.28, 0.25), vec3(0.44, 0.50, 0.60), n.y * 0.5 + 0.5) * 0.85; lin *= amb + vec3(1.0, 0.94, 0.84) * max(dot(n, uSun), 0.0) * 1.35;
  gl_FragColor = vec4(aerial(pow(lin, vec3(1.0 / 2.2)), vW), 1.0); }`;
const BUILD_VS = `
attribute float aR; varying vec3 vC, vN, vW; varying vec2 vU; varying float vR;
void main() { vec3 c = color;
#ifdef USE_INSTANCING_COLOR
  c *= instanceColor;
#endif
  vC = c; vU = uv; vR = aR; mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
#endif
  vN = normalize(mat3(m) * normal); vec4 w = m * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const BUILD_FS = `
uniform sampler2D tM; uniform float uMap; varying vec3 vC, vN, vW; varying vec2 vU; varying float vR;
void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 c = vC, t = texture2D(tM, vU).rgb;
  if (uMap > 0.5) c *= t; else if (vR > 0.5) c *= mix(vec3(dot(t, vec3(0.33))), t, 0.45) * 3.1; else { float w = 1.0 - smoothstep(0.05, 0.09, abs(fract(vU.x) - 0.5) - 0.0); c *= mix(1.0, 0.42, w) * (vU.y < 0.12 || vU.y > 0.93 ? 0.5 : 1.0); }
  vec3 lin = pow(c, vec3(2.2)), amb = mix(vec3(0.28, 0.27, 0.24), vec3(0.40, 0.48, 0.60), n.y * 0.5 + 0.5) * 0.65; lin *= amb + vec3(1.0, 0.94, 0.84) * max(dot(n, uSun), 0.0) * 1.7;
  gl_FragColor = vec4(aerial(pow(lin, vec3(1.0 / 2.2)), vW), 1.0); }`;

// 家の形：壁の箱と、軒の出た屋根。thatch＝茅葺きの寄棟、そうでなければ板葺きの切妻（町家）
function houseGeo(thatch) {
  const P = [], N = [], C = [], U = [], A = [], I = []; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const quad = (p, col, uv, r) => { const o = P.length / 3; a.set(...p[0]); b.set(...p[1]).sub(a); c.set(...p[2]).sub(a); b.cross(c).normalize(); const k = new THREE.Color(col);
    p.forEach((q, i) => { P.push(...q); N.push(b.x, b.y, b.z); C.push(k.r, k.g, k.b); U.push(...uv[i]); A.push(r); }); I.push(o, o + 1, o + 2); if (p.length > 3) I.push(o, o + 2, o + 3); };
  const wall = (w, d, h, col) => { const x = w / 2, z = d / 2, q = [[-x, z], [x, z], [x, -z], [-x, -z]]; for (let i = 0; i < 4; i++) { const s = q[i], e = q[(i + 1) % 4], n = (i % 2 ? d : w) / 1.9; quad([[s[0], -1.5, s[1]], [e[0], -1.5, e[1]], [e[0], h, e[1]], [s[0], h, s[1]]], col, [[0, 0], [n, 0], [n, 1], [0, 1]], 0); } };
  if (thatch) { wall(10.5, 6.6, 2.7, 0xa8906c); const x = 6.5, z = 4.6, y = 2.2, t = 7.4, r = 2.7, s = 5;
    for (const q of [[[-x, y, z], [x, y, z], [r, t, 0], [-r, t, 0]], [[x, y, -z], [-x, y, -z], [-r, t, 0], [r, t, 0]], [[x, y, z], [x, y, -z], [r, t, 0]], [[-x, y, -z], [-x, y, z], [-r, t, 0]]]) quad(q, 0xa39a86, q.map((v, i) => [(q.length > 3 ? v[0] : v[2]) / s, i < 2 ? 0 : 1.3]), 1);
    quad([[-r - 0.4, t + 0.5, 0.5], [r + 0.4, t + 0.5, 0.5], [r + 0.4, t + 0.5, -0.5], [-r - 0.4, t + 0.5, -0.5]], 0x7d7464, [[0, 0], [1, 0], [1, 0.2], [0, 0.2]], 1);
    for (const k of [1, -1]) quad([[-r * k - 0.4 * k, t - 0.6, 0.8 * k], [r * k + 0.4 * k, t - 0.6, 0.8 * k], [r * k + 0.4 * k, t + 0.5, 0.5 * k], [-r * k - 0.4 * k, t + 0.5, 0.5 * k]], 0x7d7464, [[0, 0], [1, 0], [1, 0.2], [0, 0.2]], 1);
  } else { const w = 7.6, d = 11, h = 3.5; wall(w, d, h, 0xb7a58a); const x = w / 2 + 0.7, z = d / 2 + 0.8, t = h + 2.1, y = h - 0.35;
    quad([[-x, y, z], [0, t, z], [0, t, -z], [-x, y, -z]].reverse(), 0x8d8c8a, [[0, 0], [3, 0], [3, 1], [0, 1]], 1); quad([[x, y, z], [x, y, -z], [0, t, -z], [0, t, z]], 0x8d8c8a, [[0, 1], [3, 1], [3, 0], [0, 0]], 1);
    quad([[-w / 2, h, d / 2], [w / 2, h, d / 2], [0, t - 0.1, d / 2]], 0xd8cfb8, [[0.1, 0.5], [0.1, 0.5], [0.1, 0.5]], 0); quad([[w / 2, h, -d / 2], [-w / 2, h, -d / 2], [0, t - 0.1, -d / 2]], 0xd8cfb8, [[0.1, 0.5], [0.1, 0.5], [0.1, 0.5]], 0); }
  const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2], ['aR', A, 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(v), n)); g.setIndex(I); return g;
}

// ---------------- 開く ----------------
let cur = null;
export function landOpen({ lon, lat, name = '', sub = '', points = [], mount = document.body, onClose, onFail }) {
  if (cur) cur.close(true);
  const el = document.createElement('div');
  el.className = 'k1306';
  el.innerHTML = `<style>.k1306{position:fixed;inset:0;z-index:80;background:#9fb3c0;opacity:0;transition:opacity .45s;touch-action:none;font:15px/1.4 "Noto Serif JP","Hiragino Mincho ProN",serif;color:#f4efe3}
.k1306.on{opacity:1}.k1306 canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.k1306 .lb{position:absolute;left:0;top:0;transform:translate(-50%,-100%);padding:2px 8px;background:#1a1510cc;border:1px solid #c9a95a;border-radius:3px;font-size:14px;white-space:nowrap;pointer-events:none}
.k1306 .bk{position:absolute;top:max(10px,env(safe-area-inset-top));left:max(10px,env(safe-area-inset-left));width:48px;height:48px;border-radius:50%;border:2px solid #f4efe3;background:#0d1420cc;color:#f4efe3;font-size:20px;cursor:pointer}
.k1306 .nm{position:absolute;top:max(14px,env(safe-area-inset-top));left:calc(max(10px,env(safe-area-inset-left)) + 60px);text-shadow:0 1px 4px #000,0 0 2px #000;pointer-events:none}
.k1306 .nm b{display:block;font-size:20px;letter-spacing:.12em}.k1306 .nm span{font-size:13px;opacity:.9}
.k1306 .wt{position:absolute;inset:0;display:grid;place-items:center;font-size:16px;text-shadow:0 1px 3px #000;pointer-events:none}</style>
<canvas></canvas><div class="lbs"></div><button type="button" class="bk" aria-label="地図へ戻る">←</button><div class="nm"><b></b><span></span></div><div class="wt">地へ降りています…</div>`;
  el.querySelector('.nm b').textContent = name; el.querySelector('.nm span').textContent = sub;
  mount.appendChild(el);
  requestAnimationFrame(() => el.classList.add('on'));
  const canvas = el.querySelector('canvas'), labels = el.querySelector('.lbs');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { el.remove(); onClose?.(); return null; }
  const PR = Math.min(MOBILE ? 1.6 : 2, devicePixelRatio || 1);
  renderer.setPixelRatio(PR); renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 4, 160000), trash = [], keep = (o) => { trash.push(o); return o; };
  let disposed = false, need = true, raf = 0, G = null, wet = false;
  const cam = { x: 0, z: 0, d: 7000, yaw: 0, pitch: 0 }, goal = { x: 0, z: 0, d: 7000, yaw: 0 };
  const close = (now) => {
    if (disposed) return; disposed = true; cancelAnimationFrame(raf);
    window.removeEventListener('resize', size); window.removeEventListener('keydown', key);
    el.classList.remove('on');
    const fin = () => { for (const o of trash) o.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); el.remove(); };
    if (now) fin(); else setTimeout(fin, 460);
    if (cur && cur.el === el) cur = null;
    onClose?.();
  };
  el.querySelector('.bk').onclick = () => close();
  const size = () => { const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); need = true; };
  window.addEventListener('resize', size); size();
  const U = { uSun: { value: SUN }, uFog: { value: 1 / 24000 }, uT: { value: 0 } };
  const sky = new THREE.Mesh(keep(new THREE.SphereGeometry(100000, 32, 16)), keep(skyMat())); sky.frustumCulled = false; sky.renderOrder = 0.5; scene.add(sky);
  const material = (vs, fs, u = {}, o = {}) => keep(new THREE.ShaderMaterial({ uniforms: { ...U, ...u }, vertexShader: vs, fragmentShader: SKY_GLSL + NOISE_GLSL + FOG_GLSL + fs, ...o }));
  const dtex = (d, w, h, type, fmt, lin, rep, mip) => { const t = keep(new THREE.DataTexture(d, w, h, fmt, type)); t.magFilter = lin ? THREE.LinearFilter : THREE.NearestFilter; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : t.magFilter; t.generateMipmaps = !!mip; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (mip) t.anisotropy = 4; t.needsUpdate = true; return t; };
  const file = async (src, rep = true) => { const im = await image(src); if (!im || disposed) return null; const t = keep(new THREE.Texture(im)); if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; return t; };

  const build = async () => {
    let R = await region(lon, lat); if (disposed) return;
    // 降りる所が海や湖なら、一番近い陸へ
    let [tx, tz] = [0, 0];
    for (let i = 0; i < 3; i++) {
      if (R.SD[idx(R, tx, tz)] > 60) break;
      const q = nearestLand(R, tx, tz); let ll;
      if (q && Math.hypot(q[0], q[1]) < 5000) { [tx, tz] = q; break; }
      if (q) ll = R.toLL(...q); else { const n = points.slice().sort((a, b) => Math.hypot(a.lon - lon, a.lat - lat) - Math.hypot(b.lon - lon, b.lat - lat))[0]; if (!n || i) break; ll = [n.lon, n.lat]; }
      [lon, lat] = ll; R = await region(lon, lat); if (disposed) return; tx = tz = 0;
    }
    const { H, SD, C, FO, TW, FH, mpp } = R, FOx = R.cx / 4 - Math.floor(R.cx / 4), FOy = R.cy / 4 - Math.floor(R.cy / 4);
    // 城の地ならし
    const pts = points.map((p) => { const [x, z] = R.toXZ(p.lon, p.lat); return { ...p, x, z, big: p.kind === 'hq' || p.kind === 'castle' }; }).filter((p) => Math.abs(p.x) < 14000 && Math.abs(p.z) < 14000).filter((p, i, a) => !a.slice(0, i).some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 300));   // 同じ所の城は一つだけ（石山本願寺と大坂城）
    const home = pts.filter((p) => p.big && Math.hypot(p.x, p.z) < 400)[0];   // 名指しで降りた城
    for (const p of pts) {
      // 川や海に掛かる城は、岸から少し離れた一番近い所へ（川を埋めない）
      if (SD[idx(R, p.x, p.z)] < 115) { let b = null, bd = 1e9; for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) { const x = p.x + i * mpp, z = p.z + j * mpp, d = Math.hypot(i, j) + Math.max(0, 115 - SD[idx(R, x, z)]) * 0.2; if (SD[idx(R, x, z)] > 70 && d < bd) { bd = d; b = [x, z]; } }
        if (b) { [p.x, p.z] = b; } }
      if (p === home) { tx = p.x; tz = p.z; }
      const cx = p.x / mpp + NM / 2 - 0.5, cz = p.z / mpp + NM / 2 - 0.5; let top = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (Math.round(cz) + j) * NM + Math.round(cx) + i; top += H[k]; n++; } top = Math.max(top / n, H[Math.round(cz) * NM + Math.round(cx)] - 6);
      for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const X = Math.round(cx) + i, Y = Math.round(cz) + j, k = Y * NM + X, w = 1 - sstep(1.5, 3.2, Math.hypot(X - cx, Y - cz)); if (w <= 0) continue; H[k] = mix(H[k], top, w); FO[k] *= 1 - w; } }
    // 人里：平らで水に近い所に置く。写真の町の濃さ（今も昔も人の住む所）を種にする
    const flat = (x, z) => { const k = idx(R, x, z); return Math.max(Math.abs(H[k + 1] - H[k - 1]), Math.abs(H[k + NM] - H[k - NM])) / (2 * mpp); };
    const villages = []; { const st = 420, cand = [];
      for (let j = -20; j <= 20; j++) for (let i = -20; i <= 20; i++) { const x = tx + (i + hash2(i, j) * 0.8) * st, z = tz + (j + hash2(j, i + 50) * 0.8) * st, k = idx(R, x, z); if (SD[k] < 70 || H[k] > 1100) continue; const f = flat(x, z); if (f > 0.09 || FO[k] > 150) continue;
        cand.push([hash2(i + 7, j + 9) * 0.9 + TW[k] / 255 * 0.7 + (0.09 - f) * 4 - Math.hypot(x - tx, z - tz) / 9000, x, z]); }
      cand.sort((a, b) => b[0] - a[0]); for (const c of cand.slice(0, MOBILE ? 60 : 90)) villages.push([c[1], c[2]]); }
    for (const [x, z] of villages) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const k = idx(R, x + i * mpp, z + j * mpp), r = Math.hypot(i, j); if (r > 0.9 && r < 2.4 && hash2(k, 5) < 0.45) FO[k] = Math.max(FO[k], 95); }   // 屋敷林
    // 城でない所へ降りた時は、近く（5km）の里で、山か水の見える所へ少し寄せる
    if (!pts.some((p) => Math.hypot(p.x - tx, p.z - tz) < 1500)) { let bs = -1e9, b = null; for (const [x, z] of villages) { const d = Math.hypot(x - tx, z - tz); if (d > 6500) continue; let rel = 0, wa = 0; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; for (const r of [500, 1100, 2200]) { const k = idx(R, x + Math.cos(a) * r, z + Math.sin(a) * r); rel = Math.max(rel, (H[k] - H[idx(R, x, z)]) / (r + 500)); if (SD[k] < -60) wa++; } }
        const s = -d / 5000 + Math.min(rel, 0.16) * 5 + Math.min(wa, 9) * 0.12 + TW[idx(R, x, z)] / 255 * 1.0; if (s > bs) { bs = s; b = [x, z]; } } if (b) [tx, tz] = b; }
    // 向き・山の影・谷の陰
    const NT = new Uint8Array(NM * NM * 4), bl = boxBlur(H, NM, 5), sh = new Float32Array(NM * NM), sl = Math.hypot(SUN.x, SUN.z), dx = SUN.x / sl, dz = SUN.z / sl, fall = SUN.y / sl * mpp * 0.8;
    for (let y0 = 0; y0 < NM; y0++) { const y = dz < 0 ? y0 : NM - 1 - y0; for (let q = 0; q < NM; q++) { const x = dx < 0 ? q : NM - 1 - q, k = y * NM + x;
      // 日の来る方の一つ先の影の高さを受け継ぐ
      const s = 1 / Math.max(Math.abs(dx), Math.abs(dz)), u = x + dx * s, v = y + dz * s; let hv = -999; if (u >= 0 && v >= 0 && u < NM - 1 && v < NM - 1) { const i = u | 0, j = v | 0, fx = u - i, fy = v - j, m = j * NM + i; hv = (sh[m] * (1 - fx) + sh[m + 1] * fx) * (1 - fy) + (sh[m + NM] * (1 - fx) + sh[m + NM + 1] * fx) * fy - fall * s; }
      sh[k] = Math.max(H[k], hv); } }
    for (let y = 0; y < NM; y++) for (let x = 0; x < NM; x++) { const k = y * NM + x, gx = (H[k + (x < NM - 1 ? 1 : 0)] - H[k - (x ? 1 : 0)]) / (2 * mpp), gz = (H[k + (y < NM - 1 ? NM : 0)] - H[k - (y ? NM : 0)]) / (2 * mpp);
      NT[k * 4] = clamp(127.5 + gx / 1.6 * 127.5, 0, 255); NT[k * 4 + 1] = clamp(127.5 + gz / 1.6 * 127.5, 0, 255); NT[k * 4 + 2] = clamp(128 + SD[k] / 2, 0, 255); NT[k * 4 + 3] = FO[k];
      const ao = clamp(1 + (H[k] - bl[k]) / 260, 0.72, 1.14); for (let i = 0; i < 3; i++) C[k * 4 + i] = Math.min(255, C[k * 4 + i] * ao); C[k * 4 + 3] = 255 * (1 - 0.86 * sstep(3, 45, sh[k] - H[k])); }
    // 遠く
    const FN = new Uint8Array(NF * NF * 4), FC = new Uint8Array(NF * NF * 4), f = R.M.far; let fp = null, fw = 0, fh = 0; if (R.farIm) { fp = pixels(R.farIm); fw = R.farIm.width; fh = R.farIm.height; }
    for (let y = 0; y < NF; y++) for (let x = 0; x < NF; x++) { const k = y * NF + x, h = FH[k], gx = (FH[k + (x < NF - 1 ? 1 : 0)] - FH[k - (x ? 1 : 0)]) / (8 * mpp), gz = (FH[k + (y < NF - 1 ? NF : 0)] - FH[k - (y ? NF : 0)]) / (8 * mpp), s = Math.hypot(gx, gz);
      FN[k * 4] = clamp(127.5 + gx / 1.6 * 200, 0, 255); FN[k * 4 + 1] = clamp(127.5 + gz / 1.6 * 200, 0, 255); FN[k * 4 + 2] = h < 0 ? 0 : 255; FN[k * 4 + 3] = clamp(s * 6 + (h - 80) / 400, 0, 1) * 255;
      const u = Math.floor((R.f0x + x) / 2 - f[0] * 64), v = Math.floor((R.f0y + y) / 2 - f[1] * 64); let r = 78, g = 96, b = 52; if (fp && u >= 0 && v >= 0 && u < fw && v < fh) { const q = (v * fw + u) * 4; r = fp[q]; g = fp[q + 1]; b = fp[q + 2]; }
      FC[k * 4] = r; FC[k * 4 + 1] = g; FC[k * 4 + 2] = b; FC[k * 4 + 3] = 255; }
    const no = noise(), RGBA = THREE.RGBAFormat, UB = THREE.UnsignedByteType;
    const [tGr, tRo, tT, tTh, tIt] = await Promise.all([file(TEX + 'ground_d_grass.jpg'), file(TEX + 'ground_b_rocky_trail.jpg'), file(DIR + 'trees.webp', false), file(TEX + 'bldg_thatch.jpg'), file(TEX + 'bldg_q_ita_s.jpg')]);
    if (disposed) return;
    const TX = { tH: { value: dtex(H, NM, NM, THREE.FloatType, THREE.RedFormat) }, tFH: { value: dtex(FH, NF, NF, THREE.FloatType, THREE.RedFormat) }, tN: { value: dtex(NT, NM, NM, UB, RGBA, 1) }, tC: { value: dtex(C, NM, NM, UB, RGBA, 1) }, tFN: { value: dtex(FN, NF, NF, UB, RGBA, 1) }, tFC: { value: dtex(FC, NF, NF, UB, RGBA, 1) },
      tNo: { value: dtex(no.d, 256, 256, UB, RGBA, 1, 1, 1) }, tCa: { value: dtex(canopy(), 512, 512, UB, RGBA, 1, 1, 1) }, tGr: { value: tGr }, tRo: { value: tRo }, tT: { value: tT }, uMpp: { value: mpp }, uFO: { value: new THREE.Vector2(FOx, FOy) } };
    // CPU の側の高さ（カメラと家と城）：shader の hgt と同じ式
    const cr = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
    const nz = (x, z) => { const u = x / 8 - 0.5, v = z / 8 - 0.5, i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, q = (a, b) => no.a[(b & 255) * 256 + (a & 255)]; return (q(i, j) * (1 - fx) + q(i + 1, j) * fx) * (1 - fy) + (q(i, j + 1) * (1 - fx) + q(i + 1, j + 1) * fx) * fy; };
    const lin = (ch, x, z) => { const u = clamp(x / mpp + NM / 2 - 0.5, 0, NM - 1.01), v = clamp(z / mpp + NM / 2 - 0.5, 0, NM - 1.01), i = u | 0, j = v | 0, fx = u - i, fy = v - j, k = (j * NM + i) * 4 + ch; return (NT[k] * (1 - fx) + NT[k + 4] * fx) * (1 - fy) + (NT[k + NM * 4] * (1 - fx) + NT[k + NM * 4 + 4] * fx) * fy; };
    const height = (x, z) => { const u = x / mpp + NM / 2 - 0.5, v = z / mpp + NM / 2 - 0.5, i = Math.floor(u), j = Math.floor(v), r = []; if (i < 1 || j < 1 || i > NM - 3 || j > NM - 3) return 0;
      for (let q = -1; q < 3; q++) { const o = (j + q) * NM + i; r.push(cr(H[o - 1], H[o], H[o + 1], H[o + 2], u - i)); }
      return cr(...r, v - j) + (nz(x, z) - 0.45) * 46 * sstep(0.10, 0.45, Math.hypot(lin(0, x, z) / 127.5 - 1, lin(1, x, z) / 127.5 - 1)) * sstep(0.51, 0.56, lin(2, x, z) / 255); };
    const sdAt = (x, z) => (lin(2, x, z) - 128) * 2;

    // 地面：入れ子の格子
    const n = MOBILE ? 144 : 192, LV = 7, S0 = MOBILE ? 18 : 14, vert = new Float32Array((n + 1) * (n + 1) * 3); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = (j * (n + 1) + i) * 3; vert[k] = i - n / 2; vert[k + 2] = j - n / 2; }
    const VB = new THREE.BufferAttribute(vert, 3), ring = (ox, oz, full) => { const I = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { if (!full && i >= n / 4 + ox && i < n * 3 / 4 + ox && j >= n / 4 + oz && j < n * 3 / 4 + oz) continue; const a = j * (n + 1) + i, c = a + n + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', VB); g.setIndex(I); return g; };
    const full = ring(0, 0, true), rings = [ring(0, 0), ring(1, 0), ring(0, 1), ring(1, 1)], lv = [];
    for (let k = 0; k < LV; k++) { const s = S0 * 2 ** k, m = new THREE.Mesh(full, material(GROUND_VS, GROUND_FS, { ...TX, uC: { value: new THREE.Vector2() }, uS: { value: s }, uHalf: { value: s * n / 2 } })); m.frustumCulled = false; scene.add(m); lv.push({ m, s, c: m.material.uniforms.uC.value }); }
    const sea = new THREE.Mesh(keep(new THREE.PlaneGeometry(400000, 400000).rotateX(-Math.PI / 2)), material('varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', SEA_FS, TX)); sea.frustumCulled = false; scene.add(sea);
    // 木
    const quad = keep(new THREE.InstancedBufferGeometry()); quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); quad.setIndex([0, 1, 2, 0, 2, 3]);
    const trees = (MOBILE ? [[9, 130, 0, 560], [17, 200, 540, 1650]] : [[8, 190, 0, 740], [15, 300, 720, 2200]]).map(([sp, N, r0, r1]) => { const g = keep(quad.clone()); g.instanceCount = N * N; const m = new THREE.Mesh(g, material(TREE_VS, TREE_FS, { ...TX, uTC: { value: new THREE.Vector2() }, uSp: { value: sp }, uN: { value: N }, uR0: { value: r0 }, uR1: { value: r1 }, uSh: { value: 0 } }, { side: THREE.DoubleSide })); m.frustumCulled = false; scene.add(m);
      if (!r0) { const w = new THREE.Mesh(g, material(TREE_VS, TSH_FS, { ...m.material.uniforms, uSh: { value: 1 } }, { transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 })); w.frustumCulled = false; m.add(w); }
      return { m, sp, N, r1 }; });
    // 家：村（茅葺き）と城下の町家
    const spots = [[], []];
    const put = (t, x, z, a, s = 1) => { if (sdAt(x, z) < 26 || flat(x, z) > 0.16) return; for (const p of pts) if (Math.hypot(p.x - x, p.z - z) < 95) return; spots[t].push([x, z, a, s]); };
    villages.forEach(([vx, vz], v) => { const a = hash2(v, 127) * 3.14, cs = Math.cos(a), sn = Math.sin(a), k = 9 + Math.floor(hash2(v, 107) * 17);
      for (let i = 0; i < k; i++) { const u = (Math.floor(i / 2) - k / 4) * 24 + (hash2(v * 31 + i, 109) - 0.5) * 14, w = (i % 2 ? 1 : -1) * (13 + hash2(v * 31 + i, 113) * 30) + Math.sin(u / 70 + v) * 14; put(0, vx + u * cs - w * sn, vz + u * sn + w * cs, -a + (hash2(v * 7 + i, 131) - 0.5) * 0.35 + (i % 2 ? Math.PI : 0), 0.8 + hash2(i, v + 3) * 0.35); } });
    pts.filter((p) => p.big).slice(0, 5).forEach((p, q) => { const a = hash2(Math.round(p.x), 3) * 1.5; p.rot = a; const cs = Math.cos(a), sn = Math.sin(a), B = MOBILE ? 7 : 9;
      // 城の足元の平らな所へ、町割り（通りを挟んで向かい合う町家）
      let best = null, bs = 1e9; for (let i = 0; i < 144; i++) { const r = 330 + (i >> 4) * 240, t = i * Math.PI / 8, x = p.x + Math.cos(t) * r, z = p.z + Math.sin(t) * r; let s = r / 700; for (let j = 0; j < 9; j++) { const X = x + (j % 3 - 1) * 130, Z2 = z + ((j / 3 | 0) - 1) * 130; s += flat(X, Z2) * 6 + (sdAt(X, Z2) < 40 ? 1 : 0); } if (s < bs) { bs = s; best = [x, z]; } }
      if (bs > 5.2) return;
      for (let j = 0; j < B; j++) for (let i = 0; i < 40; i++) for (const sd of [-1, 1]) { const row = j - (B - 1) / 2, u = (i - 20) * 9.6 + Math.floor(i / 8) * 9, r = hash2(i * 13 + q, j * 7 + sd), ed = Math.hypot((u - 20) / 190, row / (B / 2 + 0.3)) + (hash2(i >> 2, j * 3 + sd) - 0.5) * 0.55;
        if (r < 0.10 + ed * ed * 0.42 || ed > 1.1) continue; const w = row * 50 + sd * (10.5 + (r > 0.8 ? 12 : 0)) + Math.sin(u / 60 + j * 0.6) * 5; put(r > 0.93 && ed > 0.6 ? 0 : 1, best[0] + u * cs - w * sn, best[1] + u * sn + w * cs, -a + Math.cos(u / 60 + j * 0.6) * 0.08, 0.82 + r * 0.32); }
      for (let i = 0; i < 26; i++) { const x = best[0] + (hash2(i, 61) - 0.5) * 420, z = best[1] + (hash2(i, 67) - 0.5) * 420, k = idx(R, x, z); FO[k] = Math.max(FO[k], 60 + 40 * hash2(i, 71)); } });
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3(), c4 = new THREE.Color(), yA = new THREE.Vector3(0, 1, 0);
    // 家と城の影：日と反対へ伸びた暗い四角（縁をぼかす）
    const shade = (L, rgb = '0.05, 0.06, 0.07', al = 0.55, soft = 0.22) => { const sm = keep(new THREE.InstancedMesh(keep(new THREE.PlaneGeometry(1, 1, 2, 2).rotateX(-Math.PI / 2)), keep(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vU; void main() { vec2 e = min(vU, 1.0 - vU); float a = smoothstep(0.0, ' + soft + ', min(e.x, e.y)); gl_FragColor = vec4(' + rgb + ', a * ' + al + '); }' })), L.length));
      L.forEach(([x, z, a, w, d, r], i) => { const X = x - dx * r * 0.9, Z2 = z - dz * r * 0.9; m4.compose(p4.set(X, height(X, Z2) + (r ? 0.5 : 0.35), Z2), q4.setFromAxisAngle(yA, a), s4.set(w * 1.35 + Math.abs(dx) * r, 1, d * 1.35 + Math.abs(dz) * r)); sm.setMatrixAt(i, m4); }); sm.frustumCulled = false; sm.renderOrder = r0; r0 += 1; scene.add(sm); }; let r0 = 1;
    [[houseGeo(true), tTh], [houseGeo(false), tIt]].forEach(([g, t], k) => { keep(g); const L = spots[k]; if (!L.length) return; const im = keep(new THREE.InstancedMesh(g, material(BUILD_VS, BUILD_FS, { tM: { value: t }, uMap: { value: 0 } }, { vertexColors: true, side: THREE.DoubleSide }), L.length));
      L.forEach(([x, z, a, s], i) => { m4.compose(p4.set(x, height(x, z) + 0.1, z), q4.setFromAxisAngle(yA, a), s4.set(s, s, s)); im.setMatrixAt(i, m4); const c = 0.8 + hash2(i, 77) * 0.4; im.setColorAt(i, c4.setRGB(c, c * 0.98, c * 0.95)); }); im.frustumCulled = false; scene.add(im);
      // 庭と通りの土（家ごとの土が重なって、町では続いた通りになる）
      shade(L.map(([x, z, a, s], i) => [x, z, a, k ? 17 : 22 * s, k ? 26 : 18 * s, 0]), '0.52, 0.46, 0.36', k ? 0.62 : 0.5, 0.34);
      shade(L.map(([x, z, a, s]) => [x, z, a, k ? 8.6 * s : 13 * s, k ? 12.5 * s : 9.5 * s, 5.5 * s])); });
    // 城：石垣と塀と櫓の上に天守（清洲城の形。読めるまでは軽い形）
    const kmat = keep(solidMat()), light = [];
    const smat = SHIRO28 ? material(SHIRO_VS, SHIRO_FS, {}, { side: THREE.DoubleSide }) : null;
    // 城ごとの形（k1228_shiro3d.js）。一つ分が天守で 1.6 倍・段々の山城で 3 倍ほどの m。まわりより高い所に居る城は小山を盛らない
    const own = (p) => { const i = Math.abs(Math.round(p.lon * 100)) , yama = p.y - [0, 1, 2, 3, 4, 5, 6, 7].reduce((s2, k) => s2 + height(p.x + Math.cos(k * 0.785) * 480, p.z + Math.sin(k * 0.785) * 480), 0) / 8, k = kindOf(p.name, yama > 30), g = keep(shiroGeo({ name: p.name, kind: p.kind === 'hq' ? 2 : 1, yama: yama > 30, i, fl: yama > 30 }));
      const S = k === 'yama' || k === 'minagawa' ? [2.6, 2.0] : [1.7, 1.7], m = new THREE.Mesh(g, smat); g.computeBoundingBox(); m.position.set(p.x, p.y - 1, p.z); m.scale.set(S[0], S[1], S[0]); scene.add(m); p.top = p.y + g.boundingBox.max.y * S[1] + 8; };
    for (const p of pts) { p.y = height(p.x, p.z); const big = p.kind === 'hq';
      if (p.big && SHIRO28) own(p); else if (p.big) { const g = keep(keepGeo(big)), m = new THREE.Mesh(g, kmat); m.position.set(p.x, p.y - 1, p.z); m.rotation.y = -(p.rot || 0); scene.add(m); light.push([p, m]); p.top = p.y + (big ? 72 : 56); } else p.top = p.y + 26;
      const d = document.createElement('div'); d.className = 'lb'; d.textContent = p.name; labels.appendChild(d); p.el = d; }
    if (light.length) import('./props_ext.js').then((m) => m.kiyosuParts()).then((parts) => { if (!parts || disposed) return;
      const box = new THREE.Box3(); for (const { geo } of parts) { geo.computeBoundingBox(); box.union(geo.boundingBox); } const hgt = box.max.y - box.min.y;
      const ms = parts.map(({ geo, mat }) => { const g = keep(new THREE.BufferGeometry()); g.setIndex(geo.index); for (const k of ['position', 'normal', 'uv']) if (geo.attributes[k]) g.setAttribute(k, geo.attributes[k]); const n0 = geo.attributes.position.count, col = new Float32Array(n0 * 3), c = mat.color; const vc = geo.attributes.color; for (let i = 0; i < n0; i++) { col[i * 3] = vc ? vc.getX(i) : c.r; col[i * 3 + 1] = vc ? vc.getY(i) : c.g; col[i * 3 + 2] = vc ? vc.getZ(i) : c.b; }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aR', new THREE.BufferAttribute(new Float32Array(n0), 1)); return [g, material(BUILD_VS, BUILD_FS, { tM: { value: mat.map }, uMap: { value: mat.map ? 1 : 0 } }, { vertexColors: true, side: THREE.DoubleSide })]; });
      light.sort((a, b) => Math.hypot(a[0].x - tx, a[0].z - tz) - Math.hypot(b[0].x - tx, b[0].z - tz)).slice(0, MOBILE ? 2 : 4).forEach(([p, m]) => { const s = (p.kind === 'hq' ? 46 : 36) / hgt, g = new THREE.Group(); for (const [ge, ma] of ms) { const q = new THREE.Mesh(ge, ma); q.position.y = -box.min.y * s; q.scale.setScalar(s); g.add(q); } g.position.copy(m.position); g.position.y += 1; g.rotation.y = m.rotation.y; scene.add(g); m.geometry = keep(wallGeo(p.kind === 'hq')); }); need = true; }).catch(() => {});

    // 向き：陸が広く、山が高く見え、手前が遮られない方へ（海だけの向きは選ばない）
    let yaw = 0, bs = -1e9; const ty = height(tx, tz), D0 = pts.some((p) => p.big && Math.hypot(p.x - tx, p.z - tz) < 300) ? 560 : 680;
    for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18, vx = -Math.sin(a), vz = -Math.cos(a), cx = tx - vx * D0, cz = tz - vz * D0, cy = Math.max(ty + 175, height(cx, cz) + 40); let land = 0, wt = 0, water = 0, top = 0, block = 0, open = 0, front = 0; for (const q of [0.25, 0.55, 0.85]) front += FO[idx(R, tx - vx * D0 * q, tz - vz * D0 * q)] / 400;
      for (const r of [500, 1000, 1800, 3000, 4800, 7000, 10000, 14000]) for (const o of [-0.42, -0.2, 0, 0.2, 0.42]) { const dx = vx * Math.cos(o) - vz * Math.sin(o), dz2 = vx * Math.sin(o) + vz * Math.cos(o), k = idx(R, tx + dx * r, tz + dz2 * r), w = r < 6000 ? 1.3 : 0.8, e = (H[k] - cy) / (r + D0); wt += w; if (SD[k] > 0) { land += w; if (r > 700 && FO[k] < 90) open += w; } else water += w; if (r >= 1800) top = Math.max(top, e); else if (e > 0.02) block += e; }
      land /= wt; water /= wt; open /= wt; const s = 2.6 * Math.min(land, 0.88) + 7 * Math.min(top, 0.14) + 1.8 * Math.min(open, 0.45) + 5 * Math.min(water, 0.20) - 0.5 * front - 7 * block - 0.3 * (vx * dx + vz * dz) + (SHIRO28 && home ? 2.2 * Math.cos(a) : 0);   // 名指しの城は、正面（南）の見える向きを先に
        // 日を背にする向きを少し先に
      if (s > bs) { bs = s; yaw = a; } }
    let low = ty; for (let i = 0; i < 12; i++) low = Math.min(low, H[idx(R, tx + Math.cos(i * 0.524) * 1100, tz + Math.sin(i * 0.524) * 1100)]);
    wet = true; Object.assign(cam, { x: tx, z: tz, yaw: yaw - 0.5, d: 7000, pitch: 0.30 * sstep(40, 150, ty - low) });
    Object.assign(goal, { x: tx, z: tz, yaw, d: SHIRO28 && home ? 330 : D0 });   // 名指しの城は、形が見える所まで寄る
    G = { R, height, sdAt, lv, full, rings, n, trees, pts, sky, TX };
    el.querySelector('.wt').remove(); need = true;
  };
  // 天守を差し替えた後に残す、塀と四隅の櫓
  const wallGeo = (big) => { const s = big ? 1.25 : 1, L = []; for (const [x, z] of [[-48, -40], [48, -40], [-48, 40], [48, 40]]) L.push(paint(new THREE.CylinderGeometry(8.5, 10.5, 5, 4, 1).rotateY(Math.PI / 4).translate(x * s, 2, z * s), 0x8f897b), paint(new THREE.BoxGeometry(9, 6, 9).translate(x * s, 7, z * s), 0xe3ddcf), paint(hip(8.6, 4).translate(x * s, 11.8, z * s), 0x3a3d43));
    for (const [x, z, w, d] of [[0, -40, 96, 1], [0, 40, 96, 1], [-48, 0, 1, 80], [48, 0, 1, 80]]) L.push(paint(new THREE.BoxGeometry(w * s + 4, 4, d * s + 4).translate(x * s, 0.6, z * s), 0x8f897b), paint(new THREE.BoxGeometry(w * s, 3, d * s).translate(x * s, 4, z * s), 0xd9d2c2), paint(new THREE.BoxGeometry(w * s + 0.9, 0.6, d * s + 0.9).translate(x * s, 5.7, z * s), 0x3a3d43));
    return merge(L.map((g) => (g.index ? g.toNonIndexed() : g)).map((g) => { g.computeVertexNormals(); return g; })); };
  build().catch((e) => { if (disposed) return; if (onFail) { console.warn('K1426 の素材が読めない → 前の景色', e); onClose = null; close(true); onFail(); } else { console.error(e); close(); } });

  // ---------------- 見回す・寄る ----------------
  const pitchOf = (d) => THREE.MathUtils.degToRad(mix(11, 56, sstep(200, 9000, d)));
  const place = () => {
    const h = G ? G.height : () => 0, gy = Math.max(0, h(cam.x, cam.z)), p = pitchOf(cam.d) + cam.pitch, hd = cam.d * Math.cos(p), px = cam.x + hd * Math.sin(cam.yaw), pz = cam.z + hd * Math.cos(cam.yaw);
    const cy = Math.max(gy + cam.d * Math.sin(p) + 22, h(px, pz) + 30, h(mix(px, cam.x, 0.25), mix(pz, cam.z, 0.25)) + 24);
    camera.position.set(px, cy, pz); camera.lookAt(cam.x, gy + 14 + cam.d * 0.05, cam.z); camera.updateMatrixWorld(); sky.position.copy(camera.position);
    if (!G) return;
    const { lv, n, full, rings } = G, up = cy - gy; let k0 = 0; while (k0 < 3 && up > 420 * 2 ** k0) k0++;
    lv.forEach((l, k) => { l.m.visible = k >= k0; const w = 2 * l.s; l.c.set(Math.floor(px / w) * w, Math.floor(pz / w) * w); if (k <= k0) l.m.geometry = full; else { const b = lv[k - 1]; l.m.geometry = rings[Math.round((b.c.x - l.c.x) / l.s) + 2 * Math.round((b.c.y - l.c.y) / l.s)]; } });
    // 木の格子は、見る先へずらして置く
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw); for (const t of G.trees) { const o = Math.min(t.sp * t.N / 2 * 0.62, t.r1 * 0.62); t.m.material.uniforms.uTC.value.set(px + fx * o, pz + fz * o); t.m.visible = up < 1500; }
    wet = false; for (let r = 60; r < 2600 && !wet; r *= 1.6) for (const o of [-0.4, 0, 0.4]) { const a = cam.yaw + o; if (G.sdAt(px - Math.sin(a) * r, pz - Math.cos(a) * r) < 0) { wet = true; break; } }
  };
  const ptr = new Map(); let pinch = null, drag = null;
  const zoomBy = (k) => { goal.d *= k; if (goal.d > 12000) { close(); return; } goal.d = clamp(goal.d, 90, 12000); need = true; };   // 引き切ったら地図へ
  const panBy = (dx, dy) => { const s = cam.d * 0.0022 + 0.6, c = Math.cos(cam.yaw), sn = Math.sin(cam.yaw); goal.x = clamp(goal.x - (dx * c + dy * sn) * s, -9000, 9000); goal.z = clamp(goal.z - (-dx * sn + dy * c) * s, -9000, 9000); need = true; };
  const two = () => { const [a, b] = [...ptr.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture?.(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag = { b: e.button }; if (ptr.size === 2) pinch = two(); });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptr.size >= 2 && pinch) { const t = two(); let da = t.a - pinch.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; if (pinch.d > 0) zoomBy(pinch.d / Math.max(1, t.d)); goal.yaw += da; panBy(t.x - pinch.x, t.y - pinch.y); pinch = t; }   // 二本の指：寄せ・引き・回し・歩く
    else if (drag && (drag.b === 2 || e.shiftKey)) panBy(dx, dy);
    else if (cam.d < 1100) { goal.yaw -= dx * 0.005; cam.pitch = clamp(cam.pitch + dy * 0.002, -0.08, 0.5); need = true; }   // 地に近い時は見回す
    else panBy(dx, dy);
  });
  const up = (e) => { ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null; if (!ptr.size) drag = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))); }, { passive: false });
  const key = (e) => { if (e.key === 'Escape') close(); else if (e.key === '+' || e.key === '=') zoomBy(1 / 1.3); else if (e.key === '-') zoomBy(1.3); else if (e.key === 'ArrowLeft') { goal.yaw += 0.12; need = true; } else if (e.key === 'ArrowRight') { goal.yaw -= 0.12; need = true; } else if (e.key === 'ArrowUp') panBy(0, 60); else if (e.key === 'ArrowDown') panBy(0, -60); };
  window.addEventListener('keydown', key);

  let last = performance.now(), tw = 0; const v3 = new THREE.Vector3();
  const loop = (now) => {
    if (disposed) return; raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!G) { if (need) { place(); renderer.render(scene, camera); need = false; } return; }
    const k = 1 - Math.exp(-dt * 3.2), moving = Math.abs(cam.d - goal.d) > 0.5 || Math.abs(cam.x - goal.x) > 0.3 || Math.abs(cam.z - goal.z) > 0.3 || Math.abs(cam.yaw - goal.yaw) > 0.0005;
    // 水のさざ波：近くに水が見える時だけ（ゆっくり、毎秒十コマ）
    tw += dt; const ripple = wet && cam.d < 2500 && tw > (MOBILE ? 1 / 8 : 1 / 12);
    if (!moving && !need && !ripple) return;
    if (ripple) tw = 0; U.uT.value = now / 1000 % 3600;
    cam.d += (goal.d - cam.d) * k; cam.x += (goal.x - cam.x) * k; cam.z += (goal.z - cam.z) * k; cam.yaw += (goal.yaw - cam.yaw) * k;
    place(); need = false;
    // 動いている間だけ、遅い機械では画の細かさを少し下げて引っかからせない。止まったら元の細かさで一枚描き直す
    renderer.render(scene, camera);
    const W = el.clientWidth, Hh = el.clientHeight;
    for (const p of G.pts) { v3.set(p.x, p.top, p.z); const near = camera.position.distanceTo(v3) < 14000; v3.project(camera); const on = near && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05; p.el.hidden = !on; if (on) p.el.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px,${((1 - v3.y) / 2 * Hh).toFixed(1)}px) translate(-50%,-100%)`; }
  };
  raf = requestAnimationFrame(loop);
  cur = { el, close };
  window.__k1306 = { cam, goal, close, ready: () => !!G, renderer, scene, camera, get G() { return G; }, redraw: () => { need = true; } };
  return close;
}
export const landOn = () => cur != null;
