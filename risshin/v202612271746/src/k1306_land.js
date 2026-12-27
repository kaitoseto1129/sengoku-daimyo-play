// K1306（kaito 12/22「信長の野望の地図を参考に、もっとリアルに。アップして近づいたら、その場所にいるような風景が待っているように」）
//   天下の地図（japan3d.js）で一番近くまで寄ってさらに寄せると、その場所の実の地形（標高 z9・約300m ごと＋細かな起伏）の上に降りる。
//   空・霞・水（海と湖）・森の木・田・城を置き、指で見回す・寄る・引く。引き切ると地図へ戻る。
//   描くのは動かした時だけ（止まっている間は描かない）。?k1306=0 で前（降りない）
import * as THREE from 'three';

const DEM = new URL('../assets/map3d/dem/', import.meta.url).href;
const Z = 9, NT = 2 ** Z;
const MOBILE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
export const hash2 = (x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, o) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += a * vnoise(x * f + i * 31.7, y * f - i * 17.3); n += a; a *= 0.5; f *= 2.07; } return s / n; }

// ---------------- 標高のタイル ----------------
let INDEX = null;
const tiles = new Map();
const loadIndex = () => INDEX || (INDEX = fetch(DEM + 'index.json').then((r) => r.json()).catch(() => ({ tiles: {} })));
function loadImg(src) {
  return new Promise((res) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); res(g.getImageData(0, 0, im.width, im.height).data); };
    im.onerror = () => res(null);
    im.src = src;
  });
}
export async function tile(key) {
  if (tiles.has(key)) return tiles.get(key);
  const p = (async () => {
    const ix = await loadIndex(); const e = ix.tiles[key];
    if (!e) return null;
    const [lo, hi, lv] = e;
    const d = await loadImg(DEM + key + '.webp'); if (!d) return null;
    const h = new Float32Array(256 * 256);
    for (let i = 0; i < h.length; i++) { const v = d[i * 4] / 255; h[i] = lo + v * v * (hi - lo); }
    let w = null;
    if (lv) {
      const m = await loadImg(DEM + key + '_w.png');
      if (m) { w = new Float32Array(256 * 256).fill(-1e4); for (let i = 0; i < w.length; i++) { const k = m[i * 4]; if (k > 0) { w[i] = lv[k - 1]; h[i] = lv[k - 1]; } } }
    }
    return { h, w };
  })();
  tiles.set(key, p);
  return p;
}
const mx = (lon) => (lon + 180) / 360 * NT;
const my = (lat) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * NT; };

// 寄った所を中心に、東西南北の実の m の地形を組む
async function field(lon, lat, half) {
  const mPerDegLat = 110540, mPerDegLon = 111320 * Math.cos(lat * Math.PI / 180);
  const lon0 = lon - half / mPerDegLon, lon1 = lon + half / mPerDegLon, lat0 = lat - half / mPerDegLat, lat1 = lat + half / mPerDegLat;
  const tx0 = Math.floor(mx(lon0)), tx1 = Math.floor(mx(lon1)), ty0 = Math.floor(my(lat1)), ty1 = Math.floor(my(lat0));
  const T = new Map();
  await Promise.all([...Array((tx1 - tx0 + 1) * (ty1 - ty0 + 1)).keys()].map(async (i) => {
    const x = tx0 + (i % (tx1 - tx0 + 1)), y = ty0 + Math.floor(i / (tx1 - tx0 + 1));
    T.set(x + '_' + y, await tile(x + '_' + y));
  }));
  const pix = (gx, gy) => {
    const tx = Math.floor(gx / 256), ty = Math.floor(gy / 256), t = T.get(tx + '_' + ty);
    if (!t) return [-30, -1e4];
    const i = ((gy - ty * 256) * 256 + (gx - tx * 256)) | 0;
    return [t.h[i], t.w ? t.w[i] : -1e4];
  };
  // 実の m（東＝+x・南＝+z）→ 標高（m）と湖の水面
  const raw = (x, z) => {
    const lo = lon + x / mPerDegLon, la = lat - z / mPerDegLat;
    const px = mx(lo) * 256 - 0.5, py = my(la) * 256 - 0.5;
    const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy;
    const a = pix(ix, iy), b = pix(ix + 1, iy), c = pix(ix, iy + 1), d = pix(ix + 1, iy + 1);
    const h = (a[0] * (1 - fx) + b[0] * fx) * (1 - fy) + (c[0] * (1 - fx) + d[0] * fx) * fy;
    const w = Math.max(a[1], b[1], c[1], d[1]);
    return [h, w];
  };
  return { raw, mPerDegLat, mPerDegLon };
}

// ---------------- 絵の決まり（空・霞・光） ----------------
export const SUN = new THREE.Vector3(-0.55, 0.42, -0.72).normalize();
export const SKY_GLSL = `
uniform vec3 uSun;
vec3 skyCol(vec3 d) {
  float y = max(d.y, 0.0);
  vec3 zen = vec3(0.24, 0.42, 0.68), hor = vec3(0.74, 0.80, 0.84);
  vec3 c = mix(hor, zen, pow(y, 0.55));
  float s = max(dot(d, uSun), 0.0);
  c += vec3(1.0, 0.86, 0.62) * (pow(s, 6.0) * 0.32 + pow(s, 900.0) * 3.0);
  c = mix(c, vec3(0.70, 0.74, 0.74), smoothstep(0.0, -0.25, d.y));
  return c;
}`;
export const NOISE_GLSL = `
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p) { return vn(p) * 0.5 + vn(p * 2.03 + 7.1) * 0.25 + vn(p * 4.1 - 3.3) * 0.125 + vn(p * 8.3 + 1.7) * 0.0625; }`;
export const FOG_GLSL = `
uniform float uFog;
vec3 aerial(vec3 col, vec3 wp) {
  vec3 v = wp - cameraPosition; float d = length(v);
  float hf = exp(-max(wp.y, 0.0) / 1400.0) * 0.75 + 0.25;
  float f = 1.0 - exp(-pow(d * uFog, 1.25) * hf);
  return mix(col, skyCol(normalize(v)), clamp(f, 0.0, 1.0));
}`;
function mat(vs, fs, extra = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uSun: { value: SUN }, uFog: { value: 1 / 26000 }, uT: { value: 0 }, ...extra.uniforms },
    vertexShader: vs, fragmentShader: SKY_GLSL + NOISE_GLSL + FOG_GLSL + fs, ...extra.opts,
  });
}
// 地面：頂点の色（草・森・岩・雪・砂・田）と、画素ごとの細かな斑（寄っても絵がぼやけない）
const groundMat = () => mat(`
attribute vec4 aKind; varying vec3 vC; varying vec4 vK; varying vec3 vN; varying vec3 vW;
void main() { vC = color; vK = aKind; vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, `
varying vec3 vC; varying vec4 vK; varying vec3 vN; varying vec3 vW;
void main() {
  vec3 n = normalize(vN);
  float dist = length(vW - cameraPosition);
  float near = 1.0 - smoothstep(1500.0, 9000.0, dist);
  float g1 = fb(vW.xz / 38.0), g2 = fb(vW.xz / 7.0), g3 = vn(vW.xz / 1.6);
  vec3 c = vC * (0.82 + 0.36 * g1);
  c *= mix(1.0, 0.86 + 0.28 * g2 * (0.6 + 0.4 * g3), near);
  // 田：平らな低地に区画（畦の線と、水の張った田・稲の田の違い）
  if (vK.x > 0.01) {
    vec2 q = vW.xz / vec2(34.0, 22.0); vec2 id = floor(q), f = fract(q);
    float r = h21(id);
    vec3 pc = mix(vec3(0.47, 0.58, 0.27), vec3(0.62, 0.64, 0.33), r);
    pc = mix(pc, vec3(0.50, 0.58, 0.50), step(0.93, r));
    float ridge = (1.0 - smoothstep(0.0, 0.05, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)))) * near;
    pc = mix(pc, vec3(0.52, 0.48, 0.33), ridge * 0.8);
    c = mix(c, pc * (0.9 + 0.2 * g2), vK.x * (0.35 + 0.65 * smoothstep(9000.0, 2500.0, dist)));
  }
  // 森：木の冠の陰（遠くでは森がまとまって濃く）
  if (vK.y > 0.01) { float cr = smoothstep(0.35, 0.75, vn(vW.xz / 11.0) * 0.6 + g3 * 0.4); c = mix(c, c * (0.62 + 0.55 * cr), vK.y * near); }
  float l = max(dot(n, uSun), 0.0);
  vec3 lin = pow(c, vec3(2.2));
  vec3 amb = mix(vec3(0.30, 0.29, 0.26), vec3(0.42, 0.50, 0.62), n.y * 0.5 + 0.5) * 0.55;
  lin = lin * (amb + vec3(1.0, 0.94, 0.84) * l * 1.25);
  vec3 o = pow(lin, vec3(1.0 / 2.2));
  gl_FragColor = vec4(aerial(o, vW), 1.0);
}`, { opts: { vertexColors: true } });
export const waterMat = () => mat(`
varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, `
uniform float uT; varying vec3 vW;
void main() {
  vec3 v = normalize(vW - cameraPosition);
  vec2 p = vW.xz;
  float wx = fb(p / 60.0 + vec2(uT * 0.02, 0.0)) - 0.5, wz = fb(p / 60.0 + vec2(5.2, uT * 0.017)) - 0.5;
  float fx = fb(p / 9.0 + uT * 0.05) - 0.5, fz = fb(p / 9.0 - uT * 0.04 + 3.0) - 0.5;
  float near = 1.0 - smoothstep(300.0, 4000.0, length(vW - cameraPosition));
  vec3 n = normalize(vec3((wx + fx * near) * 0.35, 1.0, (wz + fz * near) * 0.35));
  vec3 r = reflect(v, n); r.y = abs(r.y);
  float fr = 0.04 + 0.96 * pow(1.0 - max(dot(-v, n), 0.0), 5.0);
  vec3 deep = vec3(0.10, 0.22, 0.27);
  vec3 c = mix(deep, skyCol(r), clamp(fr, 0.0, 1.0));
  c += vec3(1.0, 0.9, 0.7) * pow(max(dot(r, uSun), 0.0), 300.0) * 1.5;
  gl_FragColor = vec4(aerial(c, vW), 1.0);
}`);
export const skyMat = () => mat(`
varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`, `
varying vec3 vD; void main() { vec3 d = normalize(vD); vec3 c = skyCol(d);
  // 薄い雲
  vec2 q = d.xz / max(d.y, 0.06) * 1.4; float cl = smoothstep(0.52, 0.85, fb(q * 1.3 + 4.0)) * smoothstep(0.02, 0.2, d.y);
  c = mix(c, vec3(0.97, 0.96, 0.94), cl * 0.75);
  gl_FragColor = vec4(c, 1.0); }`, { opts: { side: THREE.BackSide, depthWrite: false } });
// 木・家・城（頂点の色＋場所ごとの色合い）
export const solidMat = () => mat(`
varying vec3 vC; varying vec3 vN; varying vec3 vW;
void main() {
  vec3 c = color;
#ifdef USE_INSTANCING_COLOR
  c *= instanceColor;
#endif
  vC = c;
  mat4 m = modelMatrix;
#ifdef USE_INSTANCING
  m = modelMatrix * instanceMatrix;
#endif
  vN = normalize(mat3(m) * normal); vec4 w = m * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, `
varying vec3 vC; varying vec3 vN; varying vec3 vW;
void main() { vec3 n = normalize(vN); float l = max(dot(n, uSun), 0.0);
  vec3 lin = pow(vC, vec3(2.2)); vec3 amb = mix(vec3(0.28, 0.27, 0.24), vec3(0.40, 0.48, 0.60), n.y * 0.5 + 0.5) * 0.6;
  lin = lin * (amb + vec3(1.0, 0.94, 0.84) * l * 1.2);
  gl_FragColor = vec4(aerial(pow(lin, vec3(1.0 / 2.2)), vW), 1.0); }`, { opts: { vertexColors: true } });

// 形に色を付ける（頂点の色）
export const paint = (g, hex) => { const c = new THREE.Color(hex); const n = g.attributes.position.count; const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export function merge(list) {
  let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), I = new Uint32Array(m);
  let o = 0, k = 0;
  for (const g0 of list) {
    const g = g0.index ? g0 : g0;
    P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3);
    if (g.index) for (let i = 0; i < g.index.count; i++) I[k++] = g.index.array[i] + o; else for (let i = 0; i < g.attributes.position.count; i++) I[k++] = i + o;
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3)); out.setIndex(new THREE.BufferAttribute(I, 1));
  return out;
}
export const hip = (r, h) => { const g = new THREE.ConeGeometry(r, h, 4); g.rotateY(Math.PI / 4); return g; };
export const at = (g, x, y, z, sx = 1, sz = 1) => { g.scale(sx, 1, sz); g.translate(x, y, z); return g; };
// 天守（石垣・白壁・黒い屋根）。大きさは実の m
export function keepGeo(big) {
  const s = big ? 1.25 : 1;
  const L = [
    paint(at(new THREE.CylinderGeometry(19 * s, 25 * s, 12 * s, 4, 1).rotateY(Math.PI / 4), 0, 6 * s, 0), 0x8f897b),
    paint(at(new THREE.BoxGeometry(24 * s, 9 * s, 19 * s), 0, 16.5 * s, 0), 0xebe5d6),
    paint(at(hip(19 * s, 6 * s), 0, 23.5 * s, 0, 1.1, 0.88), 0x34373d),
    paint(at(new THREE.BoxGeometry(16 * s, 8 * s, 13 * s), 0, 30 * s, 0), 0xebe5d6),
    paint(at(hip(13.5 * s, 6 * s), 0, 37 * s, 0, 1.1, 0.9), 0x34373d),
  ];
  if (big) L.push(paint(at(new THREE.BoxGeometry(10 * s, 7 * s, 8 * s), 0, 43 * s, 0), 0xebe5d6), paint(at(hip(9 * s, 7 * s), 0, 50 * s, 0, 1.1, 0.9), 0x34373d));
  // 二の丸の塀と櫓
  for (const [x, z] of [[-48, -40], [48, -40], [-48, 40], [48, 40]]) L.push(paint(at(new THREE.BoxGeometry(9, 9, 9), x * s, 4.5, z * s), 0xe3ddcf), paint(at(hip(8, 4), x * s, 11, z * s), 0x34373d));
  for (const [x, z, w, d] of [[0, -40, 96, 2], [0, 40, 96, 2], [-48, 0, 2, 80], [48, 0, 2, 80]]) L.push(paint(at(new THREE.BoxGeometry(w * s, 3.5, d * s), x * s, 1.75, z * s), 0xd9d2c2));
  return merge(L.map((g) => g.index ? g.toNonIndexed() : g).map((g) => { g.computeVertexNormals(); return g; }));
}

// ---------------- 開く ----------------
let cur = null;
export function landOpen({ lon, lat, name = '', sub = '', points = [], mount = document.body, onClose }) {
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
  const canvas = el.querySelector('canvas');
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOBILE, powerPreference: 'high-performance' }); } catch (e) { el.remove(); onClose?.(); return null; }
  renderer.setPixelRatio(Math.min(MOBILE ? 1.6 : 2, devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 3, 160000);
  const disposeList = [];
  let disposed = false, need = true, raf = 0, F = null, groundH = null;
  const cam = { x: 0, z: 0, d: 9000, yaw: 0, pitch: 0 }, goal = { x: 0, z: 0, d: 420, yaw: 0.35 };
  const labels = el.querySelector('.lbs');
  const close = (now) => {
    if (disposed) return; disposed = true; cancelAnimationFrame(raf);
    window.removeEventListener('resize', size); window.removeEventListener('keydown', key);
    el.classList.remove('on');
    const fin = () => { for (const o of disposeList) o.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); el.remove(); };
    if (now) fin(); else setTimeout(fin, 460);
    if (cur && cur.el === el) cur = null;
    onClose?.();
  };
  el.querySelector('.bk').onclick = () => close();
  const size = () => { const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); need = true; };
  window.addEventListener('resize', size); size();

  const HALF = 21000;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(100000, 32, 16), skyMat()); scene.add(sky); disposeList.push(sky.geometry, sky.material);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(400000, 400000).rotateX(-Math.PI / 2), waterMat()); water.position.y = 0.5; scene.add(water); disposeList.push(water.geometry, water.material);

  (async () => {
    F = await field(lon, lat, HALF + 2000);
    if (disposed) return;
    // 細かな起伏（実の 300m ごとの間を、尾根と谷の襞で埋める）
    const detail = (x, z, h) => {
      const m = sstep(20, 500, h);
      return (fbm(x / 900, z / 900, 4) - 0.5) * 70 * m + (fbm(x / 160, z / 160, 3) - 0.5) * 16 * (0.25 + m) + (fbm(x / 40, z / 40, 2) - 0.5) * 3;
    };
    const hraw = (x, z) => { const [h, w] = F.raw(x, z); if (w > -1e3) return [w, w]; if (h <= 0.5) return [Math.min(h, -2), -1e4]; return [Math.max(1.2, h + detail(x, z, h)), -1e4]; };
    groundH = (x, z) => hraw(x, z)[0];
    // 板：近くは細かく、遠くは粗く（二枚の輪）。近い板 n×n、遠い板は外の輪だけ
    const mk = (half, n, hole) => {
      const step = half * 2 / (n - 1);
      const pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), kind = new Float32Array(n * n * 4);
      const HH = new Float32Array(n * n), WW = new Float32Array(n * n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = -half + i * step, z = -half + j * step, [h, w] = hraw(x, z); HH[j * n + i] = h; WW[j * n + i] = w; }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const k = j * n + i, x = -half + i * step, z = -half + j * step, h = HH[k];
        const hx = (HH[j * n + Math.min(n - 1, i + 1)] - HH[j * n + Math.max(0, i - 1)]) / (2 * step), hz = (HH[Math.min(n - 1, j + 1) * n + i] - HH[Math.max(0, j - 1) * n + i]) / (2 * step);
        const sl = Math.hypot(hx, hz), nz = fbm(x / 700, z / 700, 3), nf = fbm(x / 230 + 9, z / 230 - 4, 2);
        pos[k * 3] = x; pos[k * 3 + 1] = hole && Math.abs(x) < hole && Math.abs(z) < hole ? h - 40 : h; pos[k * 3 + 2] = z;
        // 色：平地の草→田、丘の森（杉の濃い緑・広葉の明るい緑）、高い所の岩と這松、雪、浜
        let r = 0.55, g = 0.60, b = 0.36;
        const paddy = WW[k] > -1e3 ? 0 : (1 - sstep(0.06, 0.13, sl)) * (1 - sstep(150, 420, h)) * sstep(2, 6, h) * sstep(0.35, 0.55, nz + 0.1);
        const forest = WW[k] > -1e3 ? 0 : clamp(sstep(0.08, 0.2, sl + (nz - 0.5) * 0.18) * 0.9 + sstep(250, 600, h) * 0.6, 0, 1) * (1 - sstep(2300, 2700, h + nz * 200));
        const fr = mix(0.27, 0.20, nf), fg = mix(0.38, 0.31, nf), fb = mix(0.20, 0.19, nf);
        r = mix(r, fr, forest); g = mix(g, fg, forest); b = mix(b, fb, forest);
        const rock = clamp(sstep(0.55, 0.95, sl) * 0.7 + sstep(2400, 2900, h) * 0.8, 0, 1);
        r = mix(r, 0.50, rock); g = mix(g, 0.47, rock); b = mix(b, 0.42, rock);
        const snow = sstep(2750, 3050, h + (nz - 0.5) * 300 - sl * 250);
        r = mix(r, 0.93, snow); g = mix(g, 0.94, snow); b = mix(b, 0.96, snow);
        const beach = (1 - sstep(1.5, 5, h)) * (WW[k] > -1e3 ? 0 : 1);
        r = mix(r, 0.74, beach); g = mix(g, 0.70, beach); b = mix(b, 0.56, beach);
        if (h < 0) { r = 0.36; g = 0.38; b = 0.33; }
        col[k * 3] = r; col[k * 3 + 1] = g; col[k * 3 + 2] = b;
        kind[k * 4] = paddy; kind[k * 4 + 1] = forest;
      }
      const idx = new Uint32Array((n - 1) * (n - 1) * 6); let o = 0;
      for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
        const a = j * n + i, b2 = a + 1, c = a + n, d = c + 1;
        if (hole) { const cx = -half + (i + 0.5) * step, cz = -half + (j + 0.5) * step; if (Math.abs(cx) < hole - step && Math.abs(cz) < hole - step) continue; }
        idx[o++] = a; idx[o++] = c; idx[o++] = b2; idx[o++] = b2; idx[o++] = c; idx[o++] = d;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(kind, 4));
      g.setIndex(new THREE.BufferAttribute(idx.subarray(0, o), 1)); g.computeVertexNormals();
      const m = new THREE.Mesh(g, groundMat()); m.frustumCulled = false; scene.add(m); disposeList.push(g, m.material);
      return { HH, WW, n, step, half };
    };
    const nearN = MOBILE ? 257 : 385;
    const near = mk(9000, nearN, 0);
    mk(HALF, MOBILE ? 161 : 225, 8600);
    // 木：森の所に杉（細い円錐）と広葉樹（丸い冠）。近い所に多く
    const NTREE = MOBILE ? 9000 : 18000;
    const cone = paint(new THREE.ConeGeometry(3.2, 16, 6, 1).translate(0, 9, 0), 0x4f7040); cone.computeVertexNormals();
    const ball = paint(new THREE.IcosahedronGeometry(5.2, 1).scale(1, 0.85, 1).translate(0, 8, 0), 0x6f8f4c); ball.computeVertexNormals();
    const ims = [new THREE.InstancedMesh(cone, solidMat(), NTREE), new THREE.InstancedMesh(ball, solidMat(), NTREE)];
    const cnt = [0, 0]; const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3(), c4 = new THREE.Color(), yA = new THREE.Vector3(0, 1, 0);
    const hAtN = (x, z) => { const gx = clamp((x + near.half) / near.step, 0, near.n - 1.001), gz = clamp((z + near.half) / near.step, 0, near.n - 1.001), i = Math.floor(gx), j = Math.floor(gz), fx = gx - i, fz = gz - j, k = j * near.n + i, H = near.HH;
      return (H[k] * (1 - fx) + H[k + 1] * fx) * (1 - fz) + (H[k + near.n] * (1 - fx) + H[k + near.n + 1] * fx) * fz; };
    const isWater = (x, z) => { const gx = Math.round((x + near.half) / near.step), gz = Math.round((z + near.half) / near.step); return near.WW[clamp(gz, 0, near.n - 1) * near.n + clamp(gx, 0, near.n - 1)] > -1e3; };
    for (let t = 0; t < NTREE * 4 && (cnt[0] < NTREE || cnt[1] < NTREE); t++) {
      // 中心ほど多く（半径の二乗で散らす）
      const a = hash2(t, 11) * Math.PI * 2, rr = Math.pow(hash2(t, 23), 1.6) * 8800;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = hAtN(x, z);
      if (h < 3 || isWater(x, z)) continue;
      const hx = hAtN(x + 30, z) - hAtN(x - 30, z), hz = hAtN(x, z + 30) - hAtN(x, z - 30), sl = Math.hypot(hx, hz) / 60;
      const nz = fbm(x / 700, z / 700, 3);
      const forest = clamp(sstep(0.08, 0.2, sl + (nz - 0.5) * 0.18) * 0.9 + sstep(250, 600, h) * 0.6, 0, 1) * (1 - sstep(2200, 2600, h));
      const grove = h < 150 && sl < 0.1 ? sstep(0.72, 0.8, fbm(x / 120, z / 120, 2)) * 0.8 : 0;   // 平地の鎮守の森・屋敷林
      if (hash2(t, 37) > Math.max(forest, grove)) continue;
      const kind = h > 900 || hash2(t, 41) < 0.55 ? 0 : 1;
      if (cnt[kind] >= NTREE) continue;
      const sc = 0.7 + hash2(t, 53) * 0.75;
      q4.setFromAxisAngle(yA, hash2(t, 61) * 6.28); s4.set(sc, sc * (0.85 + hash2(t, 67) * 0.4), sc); p4.set(x, h - 1.2, z);
      m4.compose(p4, q4, s4); ims[kind].setMatrixAt(cnt[kind], m4);
      const v = 0.78 + hash2(t, 71) * 0.4; c4.setRGB(v, v * (0.95 + hash2(t, 73) * 0.1), v); ims[kind].setColorAt(cnt[kind], c4);
      cnt[kind]++;
    }
    for (let k = 0; k < 2; k++) { ims[k].count = cnt[k]; ims[k].frustumCulled = false; if (ims[k].instanceColor) ims[k].instanceColor.needsUpdate = true; scene.add(ims[k]); disposeList.push(ims[k].geometry, ims[k].material); }
    // 村：平らな低地の小さな家の集まり（茅葺きの屋根）
    const house = merge([paint(new THREE.BoxGeometry(9, 3.6, 6).translate(0, 1.8, 0), 0xc2ae8c), paint(hip(7.4, 5.2).scale(1, 1, 0.75).translate(0, 6.2, 0), 0x9a8660)].map((g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; }));
    const NH = MOBILE ? 600 : 1000; const hm = new THREE.InstancedMesh(house, solidMat(), NH); let nh = 0;
    for (let v = 0; v < 140 && nh < NH; v++) {
      const a = hash2(v, 101) * 6.28, rr = Math.pow(hash2(v, 103), 1.3) * 8000, vx = Math.cos(a) * rr, vz = Math.sin(a) * rr, h = hAtN(vx, vz);
      if (h < 3 || h > 400 || isWater(vx, vz)) continue;
      const k = 5 + Math.floor(hash2(v, 107) * 12);
      for (let i = 0; i < k && nh < NH; i++) {
        const x = vx + (hash2(v * 31 + i, 109) - 0.5) * 90, z = vz + (hash2(v * 31 + i, 113) - 0.5) * 90, y = hAtN(x, z);
        if (y < 3 || isWater(x, z) || Math.abs(y - h) > 12) continue;
        q4.setFromAxisAngle(yA, Math.round(hash2(v, 127) * 4) * Math.PI / 2 + (hash2(v * 7 + i, 131) - 0.5) * 0.3); s4.set(1, 1, 1); p4.set(x, y - 0.6, z);
        m4.compose(p4, q4, s4); hm.setMatrixAt(nh, m4); const c = 0.85 + hash2(i, v) * 0.3; c4.setRGB(c, c, c); hm.setColorAt(nh, c4); nh++;
      }
    }
    hm.count = nh; hm.frustumCulled = false; scene.add(hm); disposeList.push(hm.geometry, hm.material);
    // 城・場所の印（地図の上の城）
    const kg = keepGeo(false), kgb = keepGeo(true); disposeList.push(kg, kgb);
    const kmat = solidMat(); disposeList.push(kmat);
    for (const p of points) {
      const x = (p.lon - lon) * F.mPerDegLon, z = -(p.lat - lat) * F.mPerDegLat;
      if (Math.abs(x) > 8500 || Math.abs(z) > 8500) continue;
      p.x = x; p.z = z; p.y = hAtN(x, z);
      if (p.kind === 'castle' || p.kind === 'hq') { const m = new THREE.Mesh(p.kind === 'hq' ? kgb : kg, kmat); m.position.set(x, p.y - 3, z); m.rotation.y = hash2(Math.round(x), Math.round(z)) * 1.5; scene.add(m); p.top = p.y + (p.kind === 'hq' ? 70 : 52); }
      else p.top = p.y + 30;
      const d = document.createElement('div'); d.className = 'lb'; d.textContent = p.name; labels.appendChild(d); p.el = d;
    }
    el.querySelector('.wt').remove();
    // 寄った所（中心）の高さから降りる
    goal.d = 420; cam.d = 7000; need = true;
  })();

  // ---------------- 見回す・寄る ----------------
  const pitchOf = (d) => THREE.MathUtils.degToRad(mix(6, 58, sstep(250, 9000, d)));
  const place = () => {
    const gy = groundH ? Math.max(0, groundH(cam.x, cam.z)) : 0;
    const p = pitchOf(cam.d) + cam.pitch, hd = cam.d * Math.cos(p);
    let cy = gy + cam.d * Math.sin(p) + 25;
    const px = cam.x + hd * Math.sin(cam.yaw), pz = cam.z + hd * Math.cos(cam.yaw);
    if (groundH) cy = Math.max(cy, groundH(px, pz) + 22);
    camera.position.set(px, cy, pz);
    camera.lookAt(cam.x, gy + 15, cam.z);
    sky.position.copy(camera.position);
  };
  const ptr = new Map(); let pinch = null, drag = null;
  const zoomBy = (k) => {
    goal.d = goal.d * k;
    if (goal.d > 12000) { close(); return; }   // 引き切ったら地図へ
    goal.d = clamp(goal.d, 70, 12000); need = true;
  };
  const panBy = (dx, dy) => {
    const s = cam.d * 0.0022 + 0.6, c = Math.cos(cam.yaw), sn = Math.sin(cam.yaw);
    goal.x = clamp(goal.x - (dx * c + dy * sn) * s, -8000, 8000); goal.z = clamp(goal.z - (-dx * sn + dy * c) * s, -8000, 8000); need = true;
  };
  canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture?.(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag = { b: e.button }; if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; } });
  canvas.addEventListener('pointermove', (e) => {
    const p = ptr.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (ptr.size >= 2 && pinch) {
      const [a, b] = [...ptr.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x);
      if (pinch.d > 0) zoomBy(pinch.d / Math.max(1, d)); goal.yaw += an - pinch.a; pinch.d = d; pinch.a = an; need = true;
    } else if (drag && (drag.b === 2 || e.shiftKey)) { goal.yaw -= dx * 0.005; need = true; }
    else if (cam.d < 900) { goal.yaw -= dx * 0.005; cam.pitch = clamp(cam.pitch + dy * 0.002, -0.08, 0.5); need = true; }   // 地に近い時は見回す
    else panBy(dx, dy);
  });
  const up = (e) => { ptr.delete(e.pointerId); if (ptr.size < 2) pinch = null; if (!ptr.size) drag = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))); }, { passive: false });
  const key = (e) => { if (e.key === 'Escape') close(); else if (e.key === '+' || e.key === '=') zoomBy(1 / 1.3); else if (e.key === '-') zoomBy(1.3); else if (e.key === 'ArrowLeft') { goal.yaw += 0.12; need = true; } else if (e.key === 'ArrowRight') { goal.yaw -= 0.12; need = true; } };
  window.addEventListener('keydown', key);

  let last = performance.now(), tw = 0;
  const v3 = new THREE.Vector3();
  const loop = (now) => {
    if (disposed) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const k = 1 - Math.exp(-dt * 3.2);
    const moving = Math.abs(cam.d - goal.d) > 0.5 || Math.abs(cam.x - goal.x) > 0.3 || Math.abs(cam.z - goal.z) > 0.3 || Math.abs(cam.yaw - goal.yaw) > 0.0005;
    // 水のさざ波：地に近い時だけ（ゆっくり、毎秒十二コマ）
    tw += dt; const ripple = cam.d < 2500 && tw > 1 / 12;
    if (!moving && !need && !ripple) return;
    if (ripple) { tw = 0; water.material.uniforms.uT.value = now / 1000; }
    cam.d += (goal.d - cam.d) * k; cam.x += (goal.x - cam.x) * k; cam.z += (goal.z - cam.z) * k; cam.yaw += (goal.yaw - cam.yaw) * k;
    place(); need = false;
    renderer.render(scene, camera);
    // 名の札
    const W = el.clientWidth, H = el.clientHeight;
    for (const p of points) {
      if (!p.el) continue;
      v3.set(p.x, p.top, p.z).project(camera);
      const on = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05 && camera.position.distanceTo(v3.set(p.x, p.top, p.z)) < 14000;
      p.el.hidden = !on;
      if (on) { v3.set(p.x, p.top, p.z).project(camera); p.el.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px,${((1 - v3.y) / 2 * H).toFixed(1)}px) translate(-50%,-100%)`; }
    }
  };
  raf = requestAnimationFrame(loop);
  cur = { el, close };
  window.__k1306 = { cam, goal, close, ready: () => !!groundH };
  return close;
}
export const landOn = () => cur != null;
