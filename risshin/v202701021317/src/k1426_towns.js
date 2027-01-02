// K1426（kaito 12/24「寄ると城下町・村の家並み・街道まで鮮明に」・手本 1224_map/nobunaga_ref1〜4）：戦を選ぶ立体の地図に載せる城・城下・街道
//   城と家は地図の印（実の大きさより大きい）。形は一度だけ組み、どの城も同じ形を使い回す（城ひとつ＝描く一回）。寄った時だけ出す。
import * as THREE from 'three';
import { SHIRO28, keyOf, shiroGeo } from './k1228_shiro3d.js';   // 12/28 あいみ：城ごとの形
const C = (hex) => [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
// 形を足し込む器：p＝所 n＝向き c＝色と濃さ o＝地の高さを見る中心（家ごと）
function pot() { const p = [], n = [], c = [], o = []; const tri = (a, b, d, col, al, cx, cz) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...N) || 1; N = N.map((q) => q / l); for (const q of [a, b, d]) { p.push(...q); n.push(...N); c.push(...col, al); o.push(cx, cz); } };
  const quad = (a, b, d, e, col, al, cx, cz) => { tri(a, b, d, col, al, cx, cz); tri(a, d, e, col, al, cx, cz); };
  const rot = (x, z, a, X, Z) => { const cs = Math.cos(a), sn = Math.sin(a); return [x + X * cs - Z * sn, z + X * sn + Z * cs]; };
  // 台形の箱（下 w×d・上 w2×d2）。w2=0 で寄棟の屋根
  const box = (x, y, z, w, h, d, w2, d2, a, col, cx = x, cz = z, top = col) => { const q = (sx, sz, W, D, Y) => { const [X, Z] = rot(x, z, a, sx * W / 2, sz * D / 2); return [X, Y, Z]; }, B = [q(-1, -1, w, d, y), q(1, -1, w, d, y), q(1, 1, w, d, y), q(-1, 1, w, d, y)], T = [q(-1, -1, w2, d2, y + h), q(1, -1, w2, d2, y + h), q(1, 1, w2, d2, y + h), q(-1, 1, w2, d2, y + h)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(B[j], B[i], T[i], T[j], col, 1, cx, cz); } if (w2 * d2 > 0.01) quad(T[3], T[2], T[1], T[0], top, 1, cx, cz); };
  const flat = (x, z, w, d, a, y, col, al, cx = x, cz = z) => { const q = (sx, sz) => { const [X, Z] = rot(x, z, a, sx * w / 2, sz * d / 2); return [X, y, Z]; }; quad(q(-1, 1), q(1, 1), q(1, -1), q(-1, -1), col, al, cx, cz); };
  const geo = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 4)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 2)); return g; };
  return { box, flat, geo, rot };
}
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const WALL = C(0xe9e2d2), TILE = C(0x4a5058), TILE2 = C(0x5b636c), STONE = C(0x8d8676), THATCH = C(0x7d6743), WOOD = C(0x6b5138), SOIL = C(0xa8946c), MOAT = C(0x24506a), SHADE = C(0x10160f);
function hall(P, x, y, z, w, h, d, a, wall, roof, cx, cz) { P.box(x, y, z, w, h, d, w, d, a, wall, cx, cz); P.box(x, y + h, z, w * 1.22, Math.min(w, d) * 0.42, d * 1.26, w * 0.62, 0, a, roof, cx, cz); }
// 城：堀・石垣・白い塀と櫓・御殿・天守。山城は曲輪を段に重ねる
function castle(big, yama) {
  const P = pot(), a = 0.18, k = big ? 1 : 0.76, W = 62 * k, D = 50 * k;
  P.flat(9, 9, W * 1.5, D * 1.5, a, 0.7, SHADE, 0.30, 0, 0);
  if (!yama) { P.flat(0, 0, W * 1.42, D * 1.46, a, 1.4, SOIL, 0.9, 0, 0); P.flat(0, 0, W * 1.32, D * 1.36, a, 1.9, MOAT, 1, 0, 0); }
  const tier = (w, d, y, h) => { P.box(0, y - 14, 0, w * 1.08, h + 14, d * 1.08, w, d, a, STONE, 0, 0, SOIL); const t = 1.7, hh = 4.2; for (const [x, z, ww, dd] of [[0, -d / 2, w, t], [0, d / 2, w, t], [-w / 2, 0, t, d], [w / 2, 0, t, d]]) { const [X, Z] = P.rot(0, 0, a, x, z); P.box(X, y + h, Z, ww, hh, dd, ww, dd, a, WALL, 0, 0); P.box(X, y + h + hh, Z, ww + 1.2, 1.6, dd + 1.6, ww, 0.3, a, TILE, 0, 0); }
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [X, Z] = P.rot(0, 0, a, sx * w / 2, sz * d / 2); hall(P, X, y + h, Z, 7 * k, 8 * k, 6.4 * k, a, WALL, TILE, 0, 0); } return y + h; };
  let y = tier(W, D, 0, yama ? 6 : 5); if (yama) y = tier(W * 0.66, D * 0.66, y, 9); if (big || yama) y = tier(W * (yama ? 0.38 : 0.5), D * (yama ? 0.4 : 0.52), y, 8);
  const inner = big ? [[-22, 14, 13, 8], [-20, -15, 9, 12], [21, 15, 14, 8], [22, -14, 9, 11], [2, 20, 13, 6]] : [[-15, 11, 11, 7], [15, 11, 10, 7], [-15, -10, 8, 10]];
  if (!yama) for (const [x, z, w, d] of inner) { const [X, Z] = P.rot(0, 0, a, x * (big ? 1 : 0.95), z * (big ? 1 : 0.95)); hall(P, X, 5, Z, w * k, 4.5, d * k, a, WALL, TILE2, 0, 0); }
  const n = big ? 4 : yama ? 2 : 3; let w = (big ? 21 : 15), d = w * 0.82; P.box(0, y, 0, w * 1.35, 6, d * 1.38, w * 1.1, d * 1.12, a, STONE, 0, 0); y += 6;   // 天守
  for (let i = 0; i < n; i++) { const h = (big ? 7 : 6) * (1 - i * 0.08); P.box(0, y, 0, w, h, d, w, d, a, WALL, 0, 0); const top = i === n - 1; P.box(0, y + h, 0, w * 1.26, top ? 6 : 2.8, d * 1.3, top ? w * 0.7 : w * 0.72, top ? 0 : d * 0.72, a, TILE, 0, 0); y += h + (top ? 0 : 2.6); w *= 0.76; d *= 0.76; }
  return P.geo();
}
// 城下：通りを挟んで向かい合う町家、はずれに茅葺きの百姓家と田の畔
function town(big, seed) {
  const P = pot(), R = rnd(seed), B = big ? 7 : 5, N = big ? 15 : 10, a = -0.12;
  for (let j = 0; j < B; j++) { const v = (j - (B - 1) / 2) * 17; const [X, Z] = P.rot(0, 0, a, 0, v); P.flat(X, Z, N * 9.4 * (1 - Math.abs(v) / (B * 24)), 5, a, 1.0, SOIL, 0.85); }
  for (const u of [-0.24, 0.2]) { const [X, Z] = P.rot(0, 0, a, u * N * 9, 0); P.flat(X, Z, 5, B * 17, a, 1.05, SOIL, 0.85); }
  for (let j = 0; j < B; j++) for (let i = 0; i < N; i++) for (const s of [-1, 1]) {
    const u = (i - (N - 1) / 2) * 8.6 + (R() - 0.5) * 1.5, v = (j - (B - 1) / 2) * 17 + s * 6.1, e = Math.hypot(u / (N * 4.6), v / (B * 9)), r = R(); if (e > 1.12 || r < 0.05 + e * e * 0.4 || Math.abs(u + 0.24 * N * 9) < 5 || Math.abs(u - 0.2 * N * 9) < 5) continue;
    const [X, Z] = P.rot(0, 0, a, u, v), far = e > 0.8 && r > 0.6, w = 6 + r * 2.2; P.flat(X + 1.8, Z + 1.8, w * 1.3, 7.4, a, 0.8, SHADE, 0.32, X, Z); hall(P, X, -2, Z, w, 5.6 + R() * 1.3, 5.6, a + (far ? R() - 0.5 : 0), far ? WOOD : R() < 0.55 ? WALL : WOOD, far ? THATCH : R() < 0.7 ? TILE2 : TILE, X, Z); }
  return P.geo();
}
const BVS = `
uniform sampler2D tH; uniform vec2 uWH, uAt; uniform float uEx, uS; attribute vec4 aC; attribute vec2 aO; varying vec4 vC; varying float vD;
void main() { vec2 q = uAt + aO * uS; float e = texture2D(tH, q / uWH).r; vec3 w = vec3(uAt.x + position.x * uS, e * e * 0.1203 * uEx + (position.y + 0.6) * uS, uAt.y + position.z * uS);
  float l = max(dot(normal, normalize(vec3(-0.62, 0.72, -0.35))), 0.0); vC = vec4(aC.rgb * (0.46 + 0.72 * l + 0.10 * normal.z), aC.a); vec4 m = viewMatrix * vec4(w, 1.0); vD = -m.z; gl_Position = projectionMatrix * m; }`;
const BFS = 'uniform float uCamD; varying vec4 vC; varying float vD; void main() { float hz = smoothstep(1.02, 1.75, vD / uCamD); gl_FragColor = vec4(mix(vC.rgb, vec3(0.47, 0.60, 0.70), hz * 0.5), vC.a); }';
const RVS = `
uniform sampler2D tH; uniform vec2 uWH; uniform float uEx, uPx, uW; attribute vec3 aN; varying float vS, vD;
void main() { vD = (viewMatrix * vec4(position.x, 0.0, position.z, 1.0)).z * -1.0; vec2 p = position.xz + aN.xy * aN.z * max(uW, vD * uPx * 1.5); float e = texture2D(tH, p / uWH).r; vS = aN.z; gl_Position = projectionMatrix * viewMatrix * vec4(p.x, e * e * 0.1203 * uEx, p.y, 1.0); }`;
const RFS = 'uniform float uA, uCamD; varying float vS, vD; void main() { float s = abs(vS); vec3 c = mix(vec3(0.93, 0.78, 0.47), vec3(0.42, 0.32, 0.17), smoothstep(0.52, 0.72, s)); float a = uA * (1.0 - smoothstep(0.86, 1.0, s)) * (1.0 - 0.5 * smoothstep(1.02, 1.75, vD / uCamD)); gl_FragColor = vec4(c, a * 0.92); }';

export function towns({ data, scene, U, keep }) {
  // 街道：一本に束ねた帯
  const p = [], n = [], ix = []; for (const f of data.roads) { const m = f.length / 2, o = p.length / 3; for (let i = 0; i < m; i++) { const a = Math.max(0, i - 1) * 2, b = Math.min(m - 1, i + 1) * 2, dx = f[b] - f[a], dz = f[b + 1] - f[a + 1], l = Math.hypot(dx, dz) || 1; for (const s of [-1, 1]) { p.push(f[i * 2], 0, f[i * 2 + 1]); n.push(-dz / l, dx / l, s); } if (i) { const q = o + i * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1); } } }
  const rg = keep(new THREE.BufferGeometry()); rg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); rg.setAttribute('aN', new THREE.Float32BufferAttribute(n, 3)); rg.setIndex(ix);
  const uA = { value: 0 }, uW = { value: 0.006 }; const road = new THREE.Mesh(rg, keep(new THREE.ShaderMaterial({ vertexShader: RVS, fragmentShader: RFS, uniforms: { ...U, uA, uW }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -60 }))); road.frustumCulled = false; road.renderOrder = 5; scene.add(road);
  const G = {}, geo = (k, f) => G[k] || (G[k] = keep(f())), uS = { value: 0.001 }, uSc = { value: 0.001 };   // uSc＝城だけの大きさ（12/28：形が見分けられる大きさに）

  const L = data.castles.map(([name, x, z, tx, tz, kind, yama], i) => ({ name, x, z, tx, tz, kind, yama, i, ms: null }));
  const BVS2 = SHIRO28 ? BVS.replace('(0.46 + 0.72 * l + 0.10 * normal.z)', '(0.64 + 0.52 * l + 0.14 * normal.z)') : BVS;   // 南の白壁が灰に沈まない明るさ
  const mk = (g, x, z, s, vs = BVS) => { const m = new THREE.Mesh(g, keep(new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: BFS, uniforms: { ...U, uAt: { value: new THREE.Vector2(x, z) }, uS: s }, transparent: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -60 }))); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; scene.add(m); return m; };
  // 形は開いた後に一コマ一つずつ組んでおく（寄った瞬間にまとめて組むと引っかかる）
  const warm = (SHIRO28 ? [] : [0, 1]).flatMap((b) => [0, 1].map((y) => () => geo('c' + !!b + y, () => castle(!!b, y)))).concat([0, 1].flatMap((b) => [0, 1].map((i) => () => geo('t' + !!b + i, () => town(!!b, 11 + i * 7)))));
  return { castles: L, scale: uS, warm: () => { if (!warm.length) return false; warm.shift()(); if (!warm.length) { const c = L[0]; if (c && !c.ms) build(c); } return true; },
    update(d, seen) {   // 寄り具合で大きさを決め、見えている城だけ出す
      const f = (t) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); }; uA.value = f((15 - d) / 7) * 0.95; road.visible = uA.value > 0.01; uW.value = 0.0042 * Math.pow(Math.max(d, 1.25) / 2.4, 0.5);
      const s = 0.0015 * Math.pow(d / 2.4, 0.42) * f((9.5 - d) / 2.5); uS.value = s; uSc.value = s * 1.5; let made = 0; for (const c of L) { const on = s > 1e-5 && seen(c.x - 0.2, c.z - 0.2, 0.4); if (on && !c.ms && (!SHIRO28 || made++ < 1)) build(c); if (c.ms) for (const m of c.ms) m.visible = on; } return made > 1;   // 城ごとの形は一コマ一つずつ組む（残りは次のコマ）
    } };
  function build(c) { const big = c.kind === 2, r = Math.hypot(c.tx - c.x, c.tz - c.z); let tx = c.tx, tz = c.tz; if (r < 0.13) { tx = c.x + 0.10; tz = c.z + 0.115; } c.ms = [mk(SHIRO28 ? geo(keyOf(c), () => shiroGeo(c)) : geo('c' + big + c.yama, () => castle(big, c.yama)), c.x, c.z, SHIRO28 ? uSc : uS, BVS2)]; if (c.kind) c.ms.push(mk(geo('t' + big + c.i % 2, () => town(big, 11 + c.i % 2 * 7)), tx, tz, uS)); }
}
