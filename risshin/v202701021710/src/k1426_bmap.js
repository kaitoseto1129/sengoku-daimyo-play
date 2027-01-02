// K1426 追記（kaito 12/24「寄ると鮮明に街や海が見えるようにしてほしい、信長の野望を参考にしてほしい」）
//   出陣前の戦を選ぶ地図（k1274_map.js）の下絵を、実の標高・土地の色の立体の地にする。引くと全国、寄るほど細かい絵に替わり、寄せ切るとその場所の景色（k1426_land.js）へ降りる。
//   地は三段：全国一枚 far → z8 の一枚 mid（約240m）→ z10 の一枚 near（約60m・降りた景色と同じ素材）。陰は焼いてある（near だけ画素ごとに同じ式で）。
//   素材は tools/build_k1426_bmap.py。止まっている間はさざ波の分だけ描く（携帯 8・PC 12 コマ/秒）。
import { tsugiNoKoma } from './k1912_later.js';
import * as THREE from 'three';
import { towns } from './k1426_towns.js';
const DIR = new URL('../assets/map3d/bmap/', import.meta.url).href, LDIR = new URL('../assets/map3d/land/', import.meta.url).href;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const llToTile = (lon, lat) => [(lon + 180) / 360 * 1024, (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 1024];
export const tileToLL = (x, y) => [x / 1024 * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 1024))) * 180 / Math.PI];
const image = (src) => new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => (im.decode ? im.decode() : Promise.resolve()).then(() => res(im), () => res(im)); im.onerror = () => res(null); im.src = src; });
// 細かい一枚は別の糸で解いてから渡す（<img> のままだと、送る瞬間に主の糸で解いて引っかかる）。使えない端末は <img>
let bmOK = typeof createImageBitmap === 'function';
const bitmap = async (src) => { if (!bmOK) return image(src); let bl; try { const r = await fetch(src); if (!r.ok) return null; bl = await r.blob(); } catch (e) { return null; } try { return await createImageBitmap(bl, { imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch (e) { bmOK = false; return image(src); } };

const VERT = `
uniform sampler2D tH; uniform vec2 uO, uWH; uniform float uS, uEx; varying vec2 vP, vU; varying float vD;
void main() { vU = position.xz; vP = uO + position.xz * uS; float q = texture2D(tH, vP / uWH).r; vec3 w = vec3(vP.x, q * q * 0.1203 * uEx, vP.y);
  vec4 m = viewMatrix * vec4(w, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }`;
// LV：0＝全国一枚　1＝z8　2＝z10
const FRAG = `
#ifdef TER
uniform sampler2D uTer;
#endif
uniform sampler2D tC, tG, tB, tSea, tLine, tLcol, tNo; uniform vec2 uWH; uniform float uT, uPx, uA, uR, uCamD, uLineA; varying vec2 vP, vU; varying float vD;
float dec(float v) { float e = (v * 255.0 - 128.0) / 127.0; return sign(e) * e * e * 40000.0; }
float res(vec2 u) { float e = (texture2D(tG, vec2(u.x, clamp(u.y, 0.001, 0.999) * 0.5)).r * 255.0 - 128.0) / 127.0; return sign(e) * pow(abs(e), 1.3333) * uR; }
float bs(vec2 u) { return texture2D(tB, (u * 16.0 + 0.5) / 17.0).r; }
float shade(vec2 g, float z) { g *= z; return clamp((0.62 * g.x + 0.55 * g.y + 0.56) / sqrt(1.0 + dot(g, g)), 0.0, 1.2) / 0.56; }
void main() {
  vec2 F = vP / uWH; float px = vD * uPx, pm = px * 31600.0;   // 画面の一画素が地の何 m か
  vec3 c; float sd = dec(texture2D(tSea, F).r), inl = 0.0, town = 0.0;
  vec4 n1 = texture2D(tNo, vP * 1.7), n2 = texture2D(tNo, vP * 7.3 + 0.37);
#if LV == 0
  c = texture2D(tC, F).rgb;
#elif LV == 1
  vec2 h = clamp(vU, 0.002, 0.998); c = texture2D(tC, vec2(vU.x, min(vU.y, 0.9985) * 0.66667)).rgb;
  sd = dec(texture2D(tC, vec2(h.x * 0.5, 0.66667 + h.y * 0.33333)).r); inl = texture2D(tC, vec2(0.5 + h.x * 0.5, 0.66667 + h.y * 0.33333)).r;
#else
  vec2 h = clamp(vU, 0.001, 0.999); float e = 1.0 / 512.0, k = 1.0 / (2.0 * 61.8);
  vec2 g = vec2(res(h + vec2(e, 0.0)) - res(h - vec2(e, 0.0)), res(h + vec2(0.0, e)) - res(h - vec2(0.0, e))) * k;
  float q = 1.0 / 16.0; vec2 a = clamp(h - q, 0.0, 1.0), b = clamp(h + q, 0.0, 1.0);
  vec2 G = vec2(bs(vec2(b.x, h.y)) - bs(vec2(a.x, h.y)), bs(vec2(h.x, b.y)) - bs(vec2(h.x, a.y))) / ((b - a) * 31640.0); g += G;
  c = texture2D(tC, vec2(vU.x, min(vU.y, 0.9985) * 0.66667)).rgb; vec2 m = vec2(h.x * 0.5, 0.66667 + h.y * 0.33333);
  float fo = texture2D(tC, m).r; town = texture2D(tC, m + vec2(0.5, 0.0)).r;
  // 森の木立の斑・田の一枚一枚の濃淡（寄るほど出る）
  float cl = smoothstep(120.0, 30.0, pm); vec4 n3 = texture2D(tNo, vP * 41.0);
  c *= 1.0 + cl * (fo * (n3.a - 0.5) * 0.75 + (1.0 - fo) * (n3.r - 0.5) * 0.35);
  // 田の一枚一枚（向きの違う升目）と、寄り集まった里の屋根
  float an = floor(n1.r * 5.0) * 0.6; vec2 fp = mat2(cos(an), -sin(an), sin(an), cos(an)) * vP * vec2(88.0, 130.0), fi = floor(fp), ff = abs(fract(fp) - 0.5); float fh = fract(sin(dot(fi, vec2(41.3, 289.1))) * 4375.85);
  float ta = (1.0 - fo) * smoothstep(0.16, 0.05, length(g)) * smoothstep(110.0, 45.0, pm); c = mix(c, c * mix(vec3(0.82, 0.92, 0.72), vec3(1.2, 1.12, 0.95), fh) * (1.0 - 0.22 * smoothstep(0.40, 0.48, max(ff.x, ff.y))), ta);
  vec2 vc = vP * 17.0, vi = floor(vc), vf = fract(vc) - 0.5; float v1 = fract(sin(dot(vi, vec2(12.99, 78.23))) * 43758.5), v2 = fract(v1 * 57.3), v3 = fract(v1 * 131.7);
  float vil = step(v1, 0.18 + town * 0.5) * (1.0 - fo) * smoothstep(0.17 + 0.12 * v2, 0.05, length(vf - (vec2(v2, v3) - 0.5) * 0.5)) * ta;
  vec2 cell = vP * 260.0 + n2.gb * 1.4, cf = fract(cell) - 0.5; float rn = fract(sin(dot(floor(cell), vec2(12.9898, 78.233))) * 43758.5453);
  c = mix(c, vec3(0.20, 0.27, 0.12), vil * 0.55 * smoothstep(0.35, 0.6, n3.r)); c = mix(c, mix(vec3(0.24, 0.18, 0.13), vec3(0.46, 0.37, 0.26), step(cf.y, 0.0)), step(rn, vil * 0.75) * step(max(abs(cf.x), abs(cf.y) * 1.3), 0.36) * 0.92);
  c *= clamp(0.62 * shade(g, 2.4) + 0.38 * shade(G, 6.0), 0.12, 1.75);
  float s2 = (texture2D(tG, vec2(h.x, 0.5 + clamp(h.y, 0.001, 0.999) * 0.5)).r * 255.0 - 128.0) * 2.0;
  float w2 = smoothstep(14.0, -14.0, s2); float isSea = smoothstep(900.0, 200.0, sd); inl = w2 * (1.0 - isSea); sd = mix(max(sd, 1.0), s2 > -240.0 ? min(s2, sd + 700.0) : min(sd, -240.0), isSea);
  c = mix(c, vec3(0.62, 0.58, 0.46), smoothstep(90.0, 20.0, s2) * isSea * 0.6);   // 砂浜
#endif
  // 海：岸の浅い緑青から沖の濃い青へ。さざ波の光・岸の白波
  float aa = max(pm * 0.8, 6.0), sea = smoothstep(aa, -aa, sd), dp = max(-sd, 0.0);
  vec2 w = vP * 3.1; float t = uT * 0.012;
  vec3 a1 = texture2D(tNo, w + vec2(t, t * 0.6)).gbr, a2 = texture2D(tNo, w * 2.7 - vec2(t * 1.3, -t)).gbr, a3 = texture2D(tNo, vP * 23.0 + vec2(-t * 3.0, t * 2.0)).gbr; float near = smoothstep(400.0, 60.0, pm);
  vec2 nn = (a1.xy + a2.xy - 1.0) * 0.8 + (a3.xy - 0.5) * (0.4 + near);
  vec3 wc = mix(vec3(0.17, 0.42, 0.48), vec3(0.055, 0.225, 0.37), smoothstep(0.0, 6000.0, dp)); wc = mix(wc, vec3(0.025, 0.115, 0.235), smoothstep(5000.0, 38000.0, dp));
  wc *= 1.0 + nn.x * 0.55 + nn.y * 0.35; wc += vec3(0.55, 0.68, 0.75) * pow(clamp(nn.x * 0.9 + nn.y * 0.9 + 0.30, 0.0, 1.0), 5.0) * 0.8;
  float fw = max(70.0, pm * 2.6), fo2 = smoothstep(fw, fw * 0.15, dp) * (0.55 + 0.45 * n2.a) + smoothstep(fw * 0.5, 0.0, abs(dp - fw * (1.5 + 0.35 * sin(uT * 0.7 + n1.r * 9.0)))) * 0.3 * n2.r; wc = mix(wc, vec3(0.86, 0.92, 0.94), clamp(fo2, 0.0, 0.85));
  // 川と湖
#if LV > 0
  vec3 rc = vec3(0.10, 0.27, 0.38) * (1.0 + nn.x * 0.5) + vec3(0.3) * pow(clamp(nn.x + nn.y + 0.25, 0.0, 1.0), 4.0); c = mix(c, rc, clamp(inl * 1.15, 0.0, 1.0));
#endif
  // 国の境：色の違う光る線（陸の内だけ）
  float ld = max(texture2D(tLine, F).r * 255.0 / 16.0 - 0.7, 0.0) / 32.0 / px; vec3 lc = texture2D(tLcol, F).rgb;
  float edge = smoothstep(200.0, 1500.0, sd); c = mix(c, c * 0.45, smoothstep(3.6, 1.2, ld) * 0.5 * uLineA * edge); c = mix(c, lc, (smoothstep(1.7, 0.7, ld) * 0.95 + smoothstep(7.0, 0.0, ld) * 0.28) * uLineA * edge);
#ifdef TER
  // K1843：大名の城攻めの地図だけ。城を持つ家の色を、山や田の明るさを残して地に重ねる
  vec4 tr = texture2D(uTer, F); c = mix(c, tr.rgb * (0.35 + 1.25 * dot(c, vec3(0.3, 0.59, 0.11))), tr.a);
#endif
  c = mix(c, wc, sea);
  // 薄い霞（遠い方だけ）と、地図の端
  float hz = smoothstep(1.02, 1.75, vD / uCamD); c = mix(c, vec3(0.47, 0.60, 0.70), hz * 0.5);
  vec2 ed = min(F, 1.0 - F) * uWH; c = mix(vec3(0.03, 0.12, 0.24), c, smoothstep(0.0, 2.5, min(ed.x, ed.y)));
  gl_FragColor = vec4(c, uA);
}`;

function noiseTex(keep) {   // 継ぎ目の無い斑（R＝大きな波 GB＝傾き A＝細かな粒）
  const N = 256, a = new Float32Array(N * N), d = new Uint8Array(N * N * 4); let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (const [p, amp] of [[8, 0.45], [16, 0.28], [32, 0.17], [64, 0.10]]) { const L = Float32Array.from({ length: p * p }, rnd), q = p / N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x * q, v = y * q, i = u | 0, j = v | 0, r = u - i, t = v - j, fx = r * r * (3 - 2 * r), fy = t * t * (3 - 2 * t), i1 = (i + 1) % p, j1 = (j + 1) % p; a[y * N + x] += amp * mix(mix(L[j * p + i], L[j * p + i1], fx), mix(L[j1 * p + i], L[j1 * p + i1], fx), fy); } }
  const w = N - 1; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, o = k * 4; d[o] = clamp((a[k] - 0.5) * 1.7 + 0.5, 0, 1) * 255; d[o + 1] = clamp(128 + (a[y * N + ((x + 1) & w)] - a[y * N + ((x - 1) & w)]) * 900, 0, 255); d[o + 2] = clamp(128 + (a[((y + 1) & w) * N + x] - a[((y - 1) & w) * N + x]) * 900, 0, 255); d[o + 3] = rnd() * 255; }
  const t = keep(new THREE.DataTexture(d, N, N)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// host：地図の枠（指はここで受ける）。onFrame(project)：描くたびに呼ぶ。onDescend(lon,lat)：寄せ切った時
// free（K1493・kaito 12/25「自由自在にマップでどこへでもいけるように」）：日本の全部が入るまで引ける・端で止めない・二本指のひねり／右ボタン（Shift＋引く）で回す・離した後も少し滑る
export async function mapView({ host, mobile = false, onFrame, onDescend, free = false, terr = false }) {
  const trash = [], keep = (o) => { trash.push(o); return o; };
  const [ix, lix, base, far, sea, hh, line, lcol] = await Promise.all([fetch(DIR + 'index.json').then((r) => r.json()), fetch(LDIR + 'index.json').then((r) => r.json()).catch(() => null), fetch(LDIR + 'base.bin').then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null), ...['far', 'sea', 'h', 'line', 'lcol'].map((n) => image(DIR + n + '.webp'))]), tw3 = await fetch(DIR + 'towns.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (!far || !sea || !hh || !line || !lcol) throw new Error('bmap の素材が無い');
  const B = base ? new Int16Array(base) : null, MID = new Set(ix.mid), W = ix.w, H = ix.h, X0 = ix.x0, Y0 = ix.y0;
  const canvas = document.createElement('canvas'); canvas.className = 'k74-gl'; canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const PR = Math.min(mobile ? 1.6 : 2, window.devicePixelRatio || 1); renderer.setPixelRatio(PR); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.setClearColor(free ? new THREE.Color().setRGB(0.03, 0.12, 0.24, THREE.LinearSRGBColorSpace) : 0x081f3c, 1);
  host.prepend(canvas);
  const tex = (im, red, mip) => { const t = new THREE.Texture(im); t.flipY = false; t.generateMipmaps = !!mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.magFilter = THREE.LinearFilter; if (mip) t.anisotropy = 4; if (red) { t.format = THREE.RedFormat; t.unpackAlignment = 1; } t.needsUpdate = true; return t; };
  const U = { tSea: { value: keep(tex(sea, 1)) }, tH: { value: keep(tex(hh, 1)) }, tLine: { value: keep(tex(line, 1)) }, tLcol: { value: keep(tex(lcol)) }, tNo: { value: noiseTex(keep) }, uWH: { value: new THREE.Vector2(W, H) }, uT: { value: 0 }, uPx: { value: 0.001 }, uEx: { value: 2 }, uCamD: { value: 10 }, uLineA: { value: 1 } }; if (terr) { const e = keep(new THREE.DataTexture(new Uint8Array(4), 1, 1)); e.needsUpdate = true; U.uTer = { value: e }; }
  const farT = keep(tex(far, 0, 1)), dum = keep(new THREE.DataTexture(new Uint8Array(4), 1, 1)); dum.needsUpdate = true;
  const grid = (n) => { const p = new Float32Array((n + 1) * (n + 1) * 3), id = new Uint16Array(n * n * 6); let k = 0; for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) { p[k++] = x / n; p[k++] = 0; p[k++] = y / n; } k = 0; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = y * (n + 1) + x; id[k++] = a; id[k++] = a + n + 1; id[k++] = a + 1; id[k++] = a + 1; id[k++] = a + n + 1; id[k++] = a + n + 2; } const g = keep(new THREE.BufferGeometry()); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(id, 1)); return g; };
  const g64 = grid(64), g16 = grid(16), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.05, 200);
  const mat = (lv, x, y, s, tC, tG = dum, tB = dum, R = 0) => { const m = new THREE.ShaderMaterial({ defines: terr ? { LV: lv, TER: 1 } : { LV: lv }, vertexShader: VERT, fragmentShader: FRAG, transparent: lv > 0, uniforms: { ...U, uO: { value: new THREE.Vector2(x, y) }, uS: { value: s }, uA: { value: lv ? 0 : 1 }, uR: { value: R }, tC: { value: tC }, tG: { value: tG }, tB: { value: tB } } }); if (lv) { m.polygonOffset = true; m.polygonOffsetFactor = -lv; m.polygonOffsetUnits = -lv * 4; } return m; };
  const mesh = (g, m, lv) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = lv; o.matrixAutoUpdate = false; scene.add(o); return o; };
  const cells = []; for (let y = 0; y < H / 4; y++) for (let x = 0; x < W / 4; x++) cells.push({ x, y, k: `${X0 / 4 + x}_${Y0 / 4 + y}`, far: mesh(g64, keep(mat(0, x * 4, y * 4, 4, farT)), 0) });

  const TW = tw3 ? towns({ data: tw3, scene, U, keep }) : null;   // 城・城下・街道
  // 細かい一枚：見えている所を近い順に一度に二枚ずつ読み、使い終えた物から捨てる
  const TL = new Map(); let busy = 0, dead = false, frame = 0; const CAP = mobile ? { m: 18, n: 14 } : { m: 30, n: 30 };
  const jobs = [], sent = (t) => new Promise((res) => { jobs.push(() => { if (!dead) { renderer.initTexture(t); if (t.image?.close) { const { width, height } = t.image; t.image.close(); t.image = { width, height }; } } res(); }); need = true; });   // 絵を GPU へ送るのは一コマに一枚
  const load = async (key, lv, x, y) => {
    const e = { lv, o: null, used: frame, tex: [] }; TL.set(key, e); busy++;
    try {
      if (lv === 1) { const im = await bitmap(DIR + key + '.webp'); if (dead || !im) return; const t = tex(im); e.tex = [t]; await sent(t); if (dead) return; e.o = mesh(g64, mat(1, x * 4, y * 4, 4, t), 1); }
      else {
        const n = `${X0 + x}_${Y0 + y}`, [a, b] = await Promise.all([bitmap(LDIR + n + 'g.webp'), bitmap(LDIR + n + 'c.webp')]); if (dead || !a || !b) return;
        const [i, R] = lix.tiles[n], f = new Uint16Array(289); for (let k = 0; k < 289; k++) f[k] = THREE.DataUtils.toHalfFloat(B[i * 289 + k]);
        const tb = new THREE.DataTexture(f, 17, 17, THREE.RedFormat, THREE.HalfFloatType); tb.unpackAlignment = 1; tb.minFilter = tb.magFilter = THREE.LinearFilter; tb.needsUpdate = true;
        const tg = tex(a, 1, 1), tc = tex(b); e.tex = [tb, tg, tc]; await sent(tg); await sent(tc); if (dead) return; e.o = mesh(g16, mat(2, x, y, 1, tc, tg, tb, R), 2);
      }
      e.t0 = performance.now(); need = true;
    } finally { busy--; }
  };
  const drop = (k, e) => { if (e.o) { scene.remove(e.o); e.o.material.dispose(); } for (const t of e.tex) { t.dispose(); if (t.image && t.image.src) t.image = null; } TL.delete(k); };

  // カメラ：d＝見ている所までの遠さ（z10 の一枚＝1）。引くと上から、寄ると斜めから
  const cam = { x: W / 2, z: H / 2, d: 20, b: 0 }, goal = { ...cam }; let need = true, deep = 0, vw = 1, vh = 1; const DMIN = 1.25; let DMAX = free ? 76 : 40, trip = null, coarse = false;
  const tilt = (d) => mix(0.86, 0.46, sst(3, 18, d)), ex = (d) => mix(1.5, 2.6, sst(2, 14, d));
  const T2 = Math.tan(18 * Math.PI / 180), v3 = new THREE.Vector3(), ray = new THREE.Raycaster();
  const place = (c = cam) => { const p = tilt(c.d); camera.position.set(c.x + c.d * Math.sin(p) * Math.sin(c.b), c.d * Math.cos(p), c.z + c.d * Math.sin(p) * Math.cos(c.b)); camera.lookAt(c.x, 0, c.z); camera.updateMatrixWorld(); };
  const pick = (sx, sy) => { place(); v3.set(sx / vw * 2 - 1, 1 - sy / vh * 2, 0.5).unproject(camera).sub(camera.position); if (v3.y > -1e-4) return null; const t = -camera.position.y / v3.y; return [camera.position.x + v3.x * t, camera.position.z + v3.z * t]; };
  const hc = document.createElement('canvas'); hc.width = hh.width; hc.height = hh.height; const hg = hc.getContext('2d', { willReadFrequently: true }); hg.drawImage(hh, 0, 0); const HP = hg.getImageData(0, 0, hc.width, hc.height).data, hw = hc.width, hhh = hc.height;
  const elev = (x, z) => { const i = clamp(Math.floor(x / W * hw), 0, hw - 1), j = clamp(Math.floor(z / H * hhh), 0, hhh - 1), q = HP[(j * hw + i) * 4] / 255; return q * q * 0.1203 * U.uEx.value; };
  const project = (x, z) => { v3.set(x, elev(x, z), z).project(camera); return [(v3.x + 1) / 2 * vw, (1 - v3.y) / 2 * vh, v3.z < 1]; };
  const lim = () => { if (free) { const f = 0.5 * (1 - 0.92 * sst(32, 66, goal.d)); goal.x = clamp(goal.x, W * (0.5 - f), W * (0.5 + f)); goal.z = clamp(goal.z, H * (0.5 - f), H * (0.5 + f)); return; } /* 引き切ると日本の全部が真ん中に */ goal.x = clamp(goal.x, 3, W - 3); goal.z = clamp(goal.z, 3, H - 3); };
  const zoomAt = (k, sx, sy) => {
    trip = null;
    if (k < 1 && goal.d * k < DMIN) { deep -= Math.log(k) * (goal.d < DMIN * 1.02 ? 1 : 0); if (deep > 0.4 && onDescend) { deep = 0; const p = sx != null ? pick(sx, sy) : null, q = p || [goal.x, goal.z]; onDescend(...tileToLL(X0 + q[0], Y0 + q[1]), () => { goal.d = cam.d = DMIN * 1.7; need = true; }); return; } } else if (k > 1) deep = 0;
    const d = clamp(goal.d * k, DMIN, DMAX), p = sx != null ? pick(sx, sy) : null; if (p) { const r = 1 - d / goal.d; goal.x += (p[0] - goal.x) * r; goal.z += (p[1] - goal.z) * r; } goal.d = d; lim(); need = true;
  };
  const pan = (dx, dy) => { trip = null; const s = 2 * goal.d * T2 / vh, u = dx * s, v = dy * s / Math.cos(tilt(goal.d)), c = Math.cos(goal.b), n = Math.sin(goal.b); goal.x -= u * c + v * n; goal.z -= v * c - u * n; lim(); need = true; };
  const turn = (a, sx, sy) => { trip = null; const p = sx != null ? pick(sx, sy) : null; if (p) { const c = Math.cos(a), n = Math.sin(a), x = goal.x - p[0], z = goal.z - p[1]; goal.x = p[0] + x * c + z * n; goal.z = p[1] - x * n + z * c; } goal.b += a; lim(); need = true; };
  const north = () => { const q = Math.round(goal.b / (2 * Math.PI)) * 2 * Math.PI; goal.b -= q; cam.b -= q; if (Math.abs(goal.b) < 0.14) goal.b = 0; need = true; };   // ほぼ北へ戻したら、ぴたりと北へ
  // 指・マウス：一本で動かし、二本で寄せる。札の上から引いても動く（動かした後の押しは無しに）
  const ptr = new Map(); let moved = false, two = null; const at = (e) => { const r = host.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const T = () => { const [a, b] = [...ptr.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
  let spin = false, tws = 0, vx = 0, vy = 0, vt = 0;
  const down = (e) => { if (e.target.closest('.k74-top')) return; if (!ptr.size) { moved = false; vx = vy = 0; tws = 0; spin = free && (e.button === 2 || e.shiftKey); } ptr.set(e.pointerId, [...at(e), ...at(e)]); two = ptr.size === 2 ? T() : null; };
  const move = (e) => { const p = ptr.get(e.pointerId); if (!p) return; const [x, y] = at(e); if (!moved && Math.hypot(x - p[2], y - p[3]) < 7 && ptr.size < 2) return; if (!moved) { moved = true; try { host.setPointerCapture(e.pointerId); } catch (_) { /* 指が離れた後 */ } }
    const dx = x - p[0], dy = y - p[1]; p[0] = x; p[1] = y; if (ptr.size >= 2 && two) { const t = T(); if (t.d > 1) zoomAt(two.d / t.d, t.x, t.y); pan(t.x - two.x, t.y - two.y); if (free) { let a = t.a - two.a; a -= Math.round(a / (2 * Math.PI)) * 2 * Math.PI; const w = Math.abs(tws) > 0.16; tws += a; if (w) turn(a, t.x, t.y); } two = t; }
    else if (spin) turn(dx * 0.006); else { pan(dx, dy); if (free) { const n = performance.now(), q = Math.max(1, n - vt), r = Math.min(1, q / 50); vt = n; vx += (dx / q - vx) * r; vy += (dy / q - vy) * r; } } };
  const up = (e) => { if (!ptr.delete(e.pointerId)) return; two = null; if (free && !ptr.size) { if (spin || tws) north(); else if (moved && performance.now() - vt < 60 && !document.body.classList.contains('rm')) pan(clamp(vx, -3, 3) * 130, clamp(vy, -3, 3) * 130); spin = false; } };
  const menu = (e) => { if (free && !e.target.closest('.k74-top')) e.preventDefault(); }; host.addEventListener('contextmenu', menu); const click = (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } };
  const wheel = (e) => { e.preventDefault(); zoomAt(Math.exp(e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), ...at(e)); };
  host.addEventListener('pointerdown', down); host.addEventListener('pointermove', move); host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up); host.addEventListener('click', click, true); host.addEventListener('wheel', wheel, { passive: false });
  const key = (e) => { if (e.target.closest?.('select')) return; const k = { '+': 1 / 1.35, '=': 1 / 1.35, '-': 1.35 }[e.key]; if (k) zoomAt(k); else if (e.key === 'ArrowLeft') pan(90, 0); else if (e.key === 'ArrowRight') pan(-90, 0); else if (e.key === 'ArrowUp') pan(0, 90); else if (e.key === 'ArrowDown') pan(0, -90); else if (free && (e.key === 'q' || e.key === 'e')) { turn(e.key === 'q' ? 0.26 : -0.26); north(); } };
  window.addEventListener('keydown', key);
  const size = () => { vw = Math.max(1, host.clientWidth); vh = Math.max(1, host.clientHeight); renderer.setSize(vw, vh, false); camera.aspect = vw / vh; camera.updateProjectionMatrix(); need = true; }; size();

  const box = [], pm4 = new THREE.Matrix4(), fr = new THREE.Frustum(), bb = new THREE.Box3();
  const seen = (x, y, s) => { bb.min.set(x, 0, y); bb.max.set(x + s, 0.3, y + s); return fr.intersectsBox(bb); };
  function tiles(now) {   // どの細かさを出すか
    if (free && coarse !== cam.d > 30) { coarse = !coarse; for (const c of cells) c.far.geometry = coarse ? g16 : g64; }   // 全国まで引いた時は粗い升目の地形で（三角を増やさない）
    fr.setFromProjectionMatrix(pm4.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); box.length = 0; const ppt = vh * PR / (2 * T2); let fade = false;   // 遠さ1で一枚が何画素か
    const dist = (x, y, s) => Math.hypot(clamp(camera.position.x, x, x + s) - camera.position.x, camera.position.y, clamp(camera.position.z, y, y + s) - camera.position.z);
    for (const c of cells) {
      const X = c.x * 4, Y = c.y * 4, on = seen(X, Y, 4); let cover = false;
      if (on && MID.has(c.k)) { const d = dist(X, Y, 4);
        if (ppt / d > 40) { box.push([d, 'm' + c.k, 1, c.x, c.y]); const e = TL.get('m' + c.k); if (e) { e.used = frame; if (e.o && e.o.material.uniforms.uA.value >= 1) cover = true; } }
        if (lix && B && ppt / d > 210) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const n = `${X0 + X + i}_${Y0 + Y + j}`; if (!lix.tiles[n] || !seen(X + i, Y + j, 1)) continue; const q = dist(X + i, Y + j, 1); if (ppt / q > 230) { box.push([q + 0.01, 'n' + n, 2, X + i, Y + j]); const e = TL.get('n' + n); if (e) e.used = frame; } } }
      c.far.visible = on && !cover;
    }
    for (const e of TL.values()) if (e.o) { e.o.visible = e.used === frame; const u = e.o.material.uniforms.uA; if (u.value < 1) { u.value = Math.min(1, (now - e.t0) / 260); fade = true; if (u.value >= 1) e.o.material.transparent = false; } }
    box.sort((a, b) => a[2] - b[2] || a[0] - b[0]); const cnt = { 1: 0, 2: 0 }; let more = false;   // more＝まだ読む物が有る（上限の外の物は数えない。数えると止まっていても描き続ける）
    for (const [, k, lv, x, y] of box) { if (++cnt[lv] > (lv === 1 ? CAP.m : CAP.n)) continue; if (TL.has(k)) continue; if (busy >= 2 || (trip && trip.e < 0.75)) { more = true; break; } load(k, lv, x, y); }
    for (const lv of [1, 2]) { const cap = lv === 1 ? CAP.m : CAP.n; const L = [...TL].filter(([, e]) => e.lv === lv && (e.o || e.used < frame - 600)); if (L.length > cap) { L.sort((a, b) => a[1].used - b[1].used); for (const [k, e] of L.slice(0, L.length - cap)) if (e.used !== frame) drop(k, e); } }
    return fade || (busy < 2 && more);
  }
  let raf = 0, last = performance.now(), tw = 0, warmed = false, paused = false, first = null; const ready = new Promise((r) => { first = r; });
  const loop = (now) => {
    if (dead) return; raf = requestAnimationFrame(loop); if (paused || document.hidden) { last = now; return; }
    const dr = (now - last) / 1000, dt = Math.min(0.05, dr); last = now; if (trip) { const q = trip; q.t = Math.min(1, q.t + Math.min(0.2, dr) / q.T); const e = q.e = q.t * q.t * q.t * (q.t * (q.t * 6 - 15) + 10); goal.d = cam.d = Math.exp(mix(Math.log(q.a.d), Math.log(q.d), e) + q.h * Math.sin(Math.PI * e)); goal.x = cam.x = mix(q.a.x, q.x, e); goal.z = cam.z = mix(q.a.z, q.z, e); goal.b = cam.b = q.a.b * (1 - e); if (q.t >= 1) trip = null; need = true; }
    const moving = Math.abs(cam.b - goal.b) > 0.001 || Math.abs(cam.d - goal.d) > goal.d * 0.001 || Math.abs(cam.x - goal.x) + Math.abs(cam.z - goal.z) > goal.d * 0.0008;
    if (jobs.length) { jobs.shift()(); need = true; } else if (!first && !warmed) { if (TW?.warm()) need = true; else { warmed = true; for (const lv of [1, 2]) mesh(g16, keep(mat(lv, 0, 0, 1, dum)), lv).visible = false; renderer.compile(scene, camera); } }
    tw += dt; const rip = tw > (mobile ? 1 / 8 : 1 / 12) && !document.body.classList.contains('rm'); if (!moving && !need && !rip) return; tw = 0; need = false; frame++;
    const k = 1 - Math.exp(-dt * (ptr.size ? 22 : 7)); cam.d *= Math.pow(goal.d / cam.d, k); cam.x += (goal.x - cam.x) * k; cam.z += (goal.z - cam.z) * k; cam.b += (goal.b - cam.b) * k; if (!moving) Object.assign(cam, goal);
    U.uT.value = now / 1000 % 3600; U.uEx.value = ex(cam.d); U.uCamD.value = cam.d; U.uPx.value = 2 * T2 / (vh * PR); U.uLineA.value = sst(3.5, 9, cam.d); place(); if (tiles(now)) need = true; if (TW?.update(cam.d, seen)) need = true;
    renderer.render(scene, camera); onFrame?.(project, { d: cam.d, b: cam.b, moving }); if (first) { first(); first = null; }
  };
  canvas.addEventListener('webglcontextrestored', () => { for (const [k, e] of [...TL]) if (e.o) drop(k, e); need = true; });   // 送り終えた絵は捨ててあるので読み直す
  raf = requestAnimationFrame(loop);
  const api = {
    cam, goal, ready, renderer, castles: TW ? TW.castles : [], names: ix.names.map(([n, x, y, a]) => ({ n, x: x - X0, z: y - Y0, a })), at: (lon, lat) => { const [x, y] = llToTile(lon, lat); return [x - X0, y - Y0]; }, size, zoom: (k) => zoomAt(k), redraw: () => { need = true; }, idle: () => !trip && !busy && !need && Math.abs(cam.d - goal.d) < goal.d * 0.002,
    dims: [W, H], territory: (cv) => { if (U.uTer) { U.uTer.value = keep(tex(cv)); need = true; } },
    pause: (v) => { paused = v; need = true; },
    fly: (x, z, d) => { goal.x = x; goal.z = z; goal.d = clamp(d, DMIN, DMAX); lim(); need = true; },
    // K1492：今の所から、いったん引いて目当ての所へ寄る（遠いほど高く・1〜1.9秒）。指が触れたらそこで止まる
    go(x, z, d) {
      d = clamp(d, DMIN, DMAX); x = clamp(x, 0, W); z = clamp(z, 0, H); if (document.body.classList.contains('rm')) { Object.assign(goal, { x, z, d, b: 0 }); Object.assign(cam, goal); trip = null; need = true; return; }
      north(); const D = Math.hypot(x - cam.x, z - cam.z), top = Math.min(DMAX, Math.max(cam.d, d, D * 1.1)); trip = { a: { ...cam }, x, z, d, t: 0, e: 0, h: Math.max(0, Math.log(top) - (Math.log(cam.d) + Math.log(d)) / 2), T: clamp(0.8 + Math.log2(1 + D) * 0.2 + Math.abs(Math.log(cam.d / d)) * 0.12, 0.8, 1.9) }; need = true;
    },
    px: (d) => 2 * d * T2 / vh, tilt, pan, turn,
    fit(P, now, fly) {   // 点が全部入る所へ（fly＝いったん引いてから寄る動きで。12/28 あいみ「編を押してもズームされない」）
      trip = null; north();   // K1515：寄っている途中・回した後でも、北を上にして入れ直す
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } const w = Math.max(x1 - x0, 3) * 1.22 + 0.6, h = Math.max(z1 - z0, 2) * 1.25 + 0.6;
      const tp = Math.min(0.3, 78 / vh);   // 上の釦の分を空ける
      let d = 4; for (let i = 0; i < 6; i++) d = Math.max(w / (2 * T2 * camera.aspect), h * Math.cos(tilt(d)) / (2 * T2) / (1 - tp)); goal.d = clamp(d, DMIN, DMAX); goal.x = (x0 + x1) / 2; goal.z = (z0 + z1) / 2 + h * 0.02 - 0.75 * tp * T2 * goal.d / Math.cos(tilt(goal.d)); lim(); if (now) Object.assign(cam, goal); need = true;
      if (fly) { const q = { x: goal.x, z: goal.z, d: goal.d }; if (now) { cam.d = goal.d = Math.min(DMAX, q.d * 2.2); } api.go(q.x, q.z, q.d); }
    },
    dispose() { if (dead) return; dead = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', key); for (const [k, e] of [...TL]) drop(k, e); canvas.remove(); tsugiNoKoma(() => { for (const o of trash) o.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); }); },
  };
  return api;
}
