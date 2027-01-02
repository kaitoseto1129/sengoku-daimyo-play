// 12/28 あいみ「城も全部正確に描いて欲しい、これから頻繁に実際の画像を送っていくから全部治してね」（犬山城の写真二枚・docs/kaito_refs_all/shiro_inuyama_*_1228.webp）
//   数：戦を選ぶ地図の城 135 が、四つの形（大小×山平）の使い回しで、皆同じ灰色の段々だった。
//   根：形が k1426_towns.js の castle() 一つ。城ごとの形を持つ所が無い。
//   直し：天守を「重ね（階）・屋根・破風・廻縁・壁の色」の表で組む器を一つ作り、城の名で引く。写真が届いたら下の TEN に一行足す・直すだけ。
//   表に無い城は、残る形の種類で分ける：寺（石山本願寺ほか）・館・山城・平城。?k1228shiro=0 で前
//   写真と照らした城は photo:1。ほかは現存・復元の天守の広く知られた姿から（写真が届いたら照らし直す）。
import * as THREE from 'three';
export const SHIRO28 = typeof location === 'undefined' || !/[?&]k1228shiro=0(&|$)/.test(location.search);
const C = (h) => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
const K = { w: C(0xf3efe4), tile: C(0x596068), tile2: C(0x6d747b), ridge: C(0x3a3f45), under: C(0x4b4640), dark: C(0x1b1a19), board: C(0x25221f), wood: C(0x5a4632), rail: C(0x3b2f25), stone: C(0x9a917d), stone2: C(0x857c69), soil: C(0xb09b72), green: C(0x47682f), green2: C(0x365526), green3: C(0x5d7a36), moat: C(0x2b5a72), red: C(0x9c2f22), hiwada: C(0x5b4634), thatch: C(0x80694a), rtile: C(0x7d4636), gold: C(0xd0a544), shade: C(0x10160f) };

// 面の種類（寄り切った景色で、瓦の筋・石の目・板の線を出すため）：1 瓦・2 石・3 板・4 茅と檜皮・5 土
for (const [k, l] of [[1, ['tile', 'tile2', 'rtile']], [2, ['stone', 'stone2']], [3, ['board', 'wood']], [4, ['hiwada', 'thatch']], [5, ['soil', 'green', 'green2', 'green3']]]) for (const q of l) K[q].k = k;
const DAN = Object.assign(C(0x8f9c4c), { k: 5 }), KIRI = Object.assign(C(0x8a6844), { k: 5 }), KIRI2 = Object.assign(C(0x65492f), { k: 5 });   // 段の草地・切岸の赤土・竪堀
function pot() {
  const p = [], n = [], c = [], o = [], kd = [];
  // ref＝内の点。面の向きは必ず外へ
  const tri = (a, b, d, col, ref, al = 1) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...N); if (l < 1e-6) return; N = N.map((q) => q / l);
    if ((a[0] - ref[0]) * N[0] + (a[1] - ref[1]) * N[1] + (a[2] - ref[2]) * N[2] < 0) N = N.map((q) => -q); for (const q of [a, b, d]) { p.push(...q); n.push(...N); c.push(...col, al); o.push(0, 0); kd.push(col.k || 0); } };
  const quad = (a, b, d, e, col, ref, al) => { tri(a, b, d, col, ref, al); tri(a, d, e, col, ref, al); };
  const geo = () => { const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', p, 3], ['normal', n, 3], ['aC', c, 4], ['aO', o, 2], ['aK', kd, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); return g; };
  return { tri, quad, geo };
}
// 置き場：(ox, oz) へ動かし ang だけ回した座標
const place = (up, ox, oz, ang) => { const cs = Math.cos(ang), sn = Math.sin(ang); return (x, y, z) => up(ox + x * cs + z * sn, y, oz - x * sn + z * cs); };
const SIDE = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };   // s＝南（手前）

function box(P, T, x, y, z, w, h, d, col, w2 = w, d2 = d, top = col) {
  const q = (sx, sz, W, D, Y) => T(x + sx * W / 2, Y, z + sz * D / 2), r = T(x, y + h / 2, z), S = [[-1, -1], [1, -1], [1, 1], [-1, 1]], B = S.map(([a, b]) => q(a, b, w, d, y)), U = S.map(([a, b]) => q(a, b, w2, d2, y + h));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; P.quad(B[i], B[j], U[j], U[i], col, r); } P.quad(U[0], U[1], U[2], U[3], top, r);
}
// 裾の屋根：反りのある四方の流れ。軒の裏は暗く、軒先は白い漆喰の線
function skirt(P, T, y, w, d, w2, d2, h, tile, eave = K.w) {
  const ref = T(0, y - h * 3, 0), up = Math.min(w, d) * 0.035;
  for (const [s, W, D, W2, D2] of [['s', w, d, w2, d2], ['n', w, d, w2, d2], ['e', d, w, d2, w2], ['w', d, w, d2, w2]]) {
    const L = place(T, 0, 0, SIDE[s]), lv = [[W / 2, D / 2, 0, up], [(W * 0.55 + W2 * 0.45) / 2, (D * 0.55 + D2 * 0.45) / 2, h * 0.34, up * 0.3], [W2 / 2, D2 / 2, h, 0]];
    for (let i = 0; i < 2; i++) { const [a, z, b, u] = lv[i], [a2, z2, b2, u2] = lv[i + 1]; for (const k of [-1, 1]) P.quad(L(0, y + b, z), L(k * a, y + b + u, z), L(k * a2, y + b2 + u2, z2), L(0, y + b2, z2), tile, ref); }
    for (const k of [-1, 1]) { P.quad(L(0, y, W ? D / 2 + 0.03 : 0), L(k * W / 2, y + up, D / 2 + 0.03), L(k * W / 2, y + up - 0.55, D / 2 - 0.1), L(0, y - 0.55, D / 2 - 0.1), eave, ref); }
    P.quad(L(-W / 2, y - 0.5, D / 2 - 0.1), L(W / 2, y - 0.5, D / 2 - 0.1), L(W2 / 2, y - 0.2, D2 / 2), L(-W2 / 2, y - 0.2, D2 / 2), K.under, T(0, y + 90, 0));
  }
}
// 入母屋：裾の流れ＋切妻。ridge＝棟の向き（x＝東西・z＝南北）
function iri(P, T, y, w, d, h, ridge, tile, gable = K.w, lattice = false, shachi = true) {
  const R = ridge === 'x' ? T : place(T, 0, 0, Math.PI / 2), U = ridge === 'x' ? w : d, V = ridge === 'x' ? d : w, u2 = U * 0.36, v2 = V * 0.30, y1 = y + h * 0.36, y2 = y + h;
  skirt(P, T, y, w, d, ridge === 'x' ? u2 * 2 : v2 * 2, ridge === 'x' ? v2 * 2 : u2 * 2, h * 0.36, tile);
  const ref = R(0, y - h, 0), e = u2 + U * 0.035;
  for (const k of [-1, 1]) {
    const m = [v2 * 0.46, y1 + (y2 - y1) * 0.45];   // 切妻の反り
    P.quad(R(-e, y1 - 0.1, k * (v2 + 0.4)), R(e, y1 - 0.1, k * (v2 + 0.4)), R(e, m[1], k * m[0]), R(-e, m[1], k * m[0]), tile, ref); P.quad(R(-e, m[1], k * m[0]), R(e, m[1], k * m[0]), R(e, y2, 0), R(-e, y2, 0), tile, ref);
    const g = k * u2, out = R(0, y1, 0); for (const s of [-1, 1]) { P.quad(R(g, y1, 0), R(g, y1, s * v2), R(g, m[1] - 0.2, s * m[0]), R(g, m[1] - 0.2, 0), gable, out); P.tri(R(g, m[1] - 0.2, 0), R(g, m[1] - 0.2, s * m[0]), R(g, y2 - 0.3, 0), gable, out); }
    if (lattice) { const q = g + k * 0.12; for (const s of [-1, 1]) P.tri(R(q, y1 + 0.35, 0), R(q, y1 + 0.35, s * v2 * 0.72), R(q, y1 + (y2 - y1) * 0.72, 0), K.dark, out); }
    if (shachi) box(P, R, k * (e - 0.35), y2 + 0.4, 0, 0.7, 1.6, 0.5, K.ridge, 0.25, 0.25);
  }
  box(P, R, 0, y2 - 0.25, 0, e * 2, 0.85, 0.9, K.ridge);
}
// 千鳥破風（三角の飾り屋根）
function chidori(P, T, side, y, z, w, h, dep, tile, at = 0) {
  const L = place(T, 0, 0, SIDE[side]), out = L(at, y, z - dep * 2), ref = L(at, y - h * 2, z - dep / 2);
  for (const s of [-1, 1]) { P.quad(L(at, y + h, z + 0.4), L(at + s * w / 2, y, z + 0.4), L(at + s * w / 2, y, z - dep), L(at, y + h, z - dep), tile, ref); P.tri(L(at, y + 0.1, z), L(at + s * w * 0.42, y + 0.1, z), L(at, y + h * 0.84, z), K.w, out); }
  box(P, L, at, y + h - 0.2, z - dep / 2 + 0.2, 0.7, 0.6, dep + 0.5, K.ridge);
}
// 唐破風（丸くうねる屋根）と、その下の白い出窓
function kara(P, T, side, y, z, w, h, dep, tile, at = 0, body = 0) {
  const L = place(T, 0, 0, SIDE[side]), N = 12, f = (t) => { const q = Math.abs(t); return h * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, q * 1.12))) + h * 0.16 * Math.max(0, q - 0.8) * 5; }, ref = L(at, y - h * 4, z - dep / 2), out = L(at, y, z - dep * 2);
  if (body) { box(P, L, at, y - body, z - dep / 2 - 0.4, w * 0.62, body + h * 0.45, dep, K.w); box(P, L, at, y - body * 0.62, z - 0.35, w * 0.36, body * 0.6, 0.12, K.dark); }
  for (let i = 0; i < N; i++) { const a = -1 + i * 2 / N, b = a + 2 / N, X = (t) => at + t * w / 2, A = y + f(a), B = y + f(b);
    P.quad(L(X(a), A, z + 0.3), L(X(b), B, z + 0.3), L(X(b), B, z - dep), L(X(a), A, z - dep), tile, ref); P.quad(L(X(a), A - 0.1, z + 0.32), L(X(b), B - 0.1, z + 0.32), L(X(b), B - 0.95, z + 0.32), L(X(a), A - 0.95, z + 0.32), K.w, out); }
  box(P, L, at, y + h - 0.1, z - dep / 2 + 0.2, 0.7, 0.7, dep + 0.6, K.ridge);
}
function windows(P, T, side, y, w, z, n, ww, hh, col = K.dark) { const L = place(T, 0, 0, SIDE[side]); for (let i = 0; i < n; i++) box(P, L, (i - (n - 1) / 2) * w / n, y, z, ww, hh, 0.16, col); }
// 天守。t.f＝下の階から { w, d, h, wall:'w'|'b'|'s', low, win, roof:[…], hafu:[…], ver }
//   wall：w＝白い漆喰・b＝黒い下見板・s＝柱と長押の見える真壁　low＝下から何割が下見板か
function tenshu(P, T, y, t) {
  const tile = t.tile || K.tile;
  for (const [i, f] of t.f.entries()) {
    const wall = f.wall === 'b' ? K.board : K.w; box(P, T, 0, y, 0, f.w, f.h, f.d, wall);
    if (f.low) box(P, T, 0, y, 0, f.w + 0.3, f.h * f.low, f.d + 0.3, K.board);
    if (f.wall === 's') for (const [s, W, D] of [['s', f.w, f.d], ['n', f.w, f.d], ['e', f.d, f.w], ['w', f.d, f.w]]) { const L = place(T, 0, 0, SIDE[s]); for (let k = 0; k < 5; k++) box(P, L, (k / 4 - 0.5) * (W - 0.4), y, D / 2, 0.42, f.h, 0.3, K.rail); box(P, L, 0, y + f.h * 0.62, D / 2, W, 0.36, 0.28, K.rail); box(P, L, 0, y + f.h * 0.05, D / 2 + 0.05, W * 0.3, f.h * 0.6, 0.24, K.dark); }
    else for (const [s, W, D] of [['s', f.w, f.d], ['n', f.w, f.d], ['e', f.d, f.w], ['w', f.d, f.w]]) if (f.win) windows(P, T, s, y + f.h * (f.low ? Math.max(0.45, f.low + 0.06) : 0.36), W * 0.9, D / 2 + 0.04, f.win, W * 0.085 + 0.4, f.h * 0.3, f.wall === 'b' ? K.w : K.dark);
    if (f.ver) { const e = 1.5; box(P, T, 0, y - 0.2, 0, f.w + e * 2, 0.5, f.d + e * 2, f.red ? K.red : K.wood); for (const [s, W, D] of [['s', f.w, f.d], ['n', f.w, f.d], ['e', f.d, f.w], ['w', f.d, f.w]]) { const L = place(T, 0, 0, SIDE[s]), rc = f.red ? K.red : K.tile2; for (const hy of [0.9, 1.6]) box(P, L, 0, y + hy, D / 2 + e - 0.12, W + e * 2, 0.22, 0.2, rc); for (let k = 0; k < 8; k++) box(P, L, (k / 7 - 0.5) * (W + e * 2 - 0.3), y + 0.3, D / 2 + e - 0.12, 0.22, 1.5, 0.2, rc); } }
    y += f.h; const nx = t.f[i + 1], ov = f.ov ?? 1.7, W = f.w + ov * 2, D = f.d + ov * 2;
    if (f.roof === 'none') continue;
    if (f.roof === 'x' || f.roof === 'z') { iri(P, T, y, W, D, f.rh, f.roof, tile, K.w, f.lat); }
    else skirt(P, T, y, W, D, (nx?.w ?? f.w * 0.8), (nx?.d ?? f.d * 0.8), f.rh ?? 1.8, tile);
    for (const [ty, side, w, h, at = 0, body = 0, lift = 0] of f.hafu || []) { const D2 = (side === 's' || side === 'n' ? D : W) / 2; if (ty === 'kara') kara(P, T, side, y + (f.rh || 2) * 0.3 + lift, D2 - ov * 1.3, w, h, D2 * 0.55, tile, at, body); else chidori(P, T, side, y + 0.4 + lift, D2 - ov * 0.7, w, h, D2 * 0.6, tile, at); }
    y += nx ? (f.roof === 'x' || f.roof === 'z' ? f.rh * (f.sink ?? 0.62) : (f.rh ?? 1.8) - 0.15) : 0;
  }
  return y;
}
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
// 小山：頂は平ら。木をまばらに
function hill(P, T, R0, R1, h, seed, trees, squash = 0.86) {
  const r = rnd(seed), N = 26, ring = (R, y, j) => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, q = R * (1 + j * (0.5 - r())); return T(Math.cos(a) * q, y, Math.sin(a) * q * squash); });
  const V = [ring(R0 * 1.12, -12, 0.1), ring(R0, 1, 0.14), ring((R0 + R1) / 2 + 1.5, h * 0.62, 0.12), ring(R1, h, 0.03)], ref = T(0, -30, 0);
  for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N; P.quad(V[k][i], V[k][j], V[k + 1][j], V[k + 1][i], (i + k) % 3 ? K.green2 : K.green, ref); }
  for (let i = 0; i < N; i++) P.tri(V[3][i], V[3][(i + 1) % N], T(0, h, 0), K.soil, ref);
  for (let i = 0; i < trees; i++) { const a = r() * Math.PI * 2, t = Math.sqrt(r()), R = R1 + 1.4 + (R0 - R1) * t, x = Math.cos(a) * R, z = Math.sin(a) * R * squash, y = h * (1 - t) * (1 - 0.25 * t) - 1, s = 2.1 + r() * 1.5; tree(P, T, x, y, z, s, [K.green, K.green2, K.green3][i % 3]); }
}
function tree(P, T, x, y, z, s, col) { const N = 6, ref = T(x, y + s, z), rg = (r, h) => Array.from({ length: N }, (_, i) => T(x + Math.cos(i * 1.047 + s) * r * s, y + h * s, z + Math.sin(i * 1.047 + s) * r * s)), A = rg(0.62, 0.35), B = rg(1, 0.95), D = rg(0.68, 1.65), t = T(x, y + s * 2, z), b = T(x, y - 0.6, z);
  for (let i = 0; i < N; i++) { const j = (i + 1) % N; P.tri(A[i], A[j], b, K.green2, ref); P.quad(A[i], A[j], B[j], B[i], K.green2, ref); P.quad(B[i], B[j], D[j], D[i], col, ref); P.tri(D[i], D[j], t, col, ref); } }
// 小さな小屋（板壁と茅の切妻）
function koya(P, T, x, y, z, w, d, a = 0) { const L = place(T, x, z, a), r = L(0, y, 0); box(P, L, 0, y - 1, 0, w, 2.7, d, K.wood); const e = w / 2 + 0.5, f = d / 2 + 0.8, h = y + 1.5, t = h + d * 0.48; for (const k of [-1, 1]) { P.quad(L(-e, h, k * f), L(e, h, k * f), L(e, t, 0), L(-e, t, 0), K.thatch, r); P.tri(L(k * w / 2, h, -d / 2), L(k * w / 2, h, d / 2), L(k * w / 2, t - 0.3, 0), K.wood, r); } }
// 段々に削った山城（皆川城の鳥瞰図）：切岸の土と、草の平らな段が麓から頂まで重なる。竪堀が段を縦に割り、段の縁に柵、段の上に小屋
//   o：n 段の数・R 麓の半径・h 高さ・top 頂の半径・cx,cz 頂のずれ・sq 奥行きの縮み・tate 竪堀の向き・seed
function danjo(P, T, o) {
  const r = rnd(o.seed), N = 36, wob = Array.from({ length: N }, () => r()), W = (i) => 1 + 0.07 * (wob[i] + wob[(i + 1) % N] - 1) + 0.09 * Math.sin(i / N * Math.PI * 4 + o.seed) + 0.05 * Math.sin(i / N * Math.PI * 6 + o.seed * 2) + (o.kata ? o.kata[1] * Math.exp(-(((i / N * Math.PI * 2 - o.kata[0]) / 0.6) ** 2)) : 0);   // kata＝張り出す肩の向きと量
  const cut = (i) => (o.tate || []).some((q) => Math.abs(i / N * Math.PI * 2 - q) < 0.11), ref = T(0, -60, 0);
  const ring = (t, y, g = 0) => Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, R = (o.R + (o.top - o.R) * t) * (t > 0.99 ? 1 : W(i)) * (cut(i) && t < 0.9 ? 0.9 : 1) - g; return T(o.cx * t + Math.cos(a) * R, y, o.cz * t + Math.sin(a) * R * o.sq); });
  let lo = ring(-0.02, -10), y = 0; const Y = [];
  for (let k = 0; k < o.n; k++) {
    const t0 = k / o.n, t1 = (k + 0.3) / o.n, y1 = o.h * Math.pow((k + 1) / o.n, 0.92), a = ring(t0, y), b = ring(t1, y1), f = ring(t1, y1 + 1.2), last = k === o.n - 1, c = last ? null : ring((k + 1) / o.n, y1); if (!k) lo.forEach((_, i) => P.quad(lo[i], lo[(i + 1) % N], a[(i + 1) % N], a[i], KIRI, ref));
    for (let i = 0; i < N; i++) { const j = (i + 1) % N, q = cut(i); P.quad(a[i], a[j], b[j], b[i], q ? KIRI2 : KIRI, ref); if (last) P.tri(b[i], b[j], T(o.cx * t1, y1, o.cz * t1), DAN, ref); else P.quad(b[i], b[j], c[j], c[i], q ? KIRI2 : DAN, ref); if (!q && (i + k) % 7) P.quad(b[i], b[j], f[j], f[i], K.wood, ref); }
    Y.push([t1, y1]); y = y1;
  }
  const at = (k, a, g = 2.4) => { const [t, h] = Y[k], R = (o.R + (o.top - o.R) * t) * W(((Math.round(a / Math.PI / 2 * N) % N) + N) % N) - g; return [o.cx * t + Math.cos(a) * R, h, o.cz * t + Math.sin(a) * R * o.sq]; };
  for (let k = 0; k < o.n - 1; k++) for (let i = 0; i < (o.huts ?? 3); i++) { const a = 0.25 + r() * 2.6; if ((o.tate || []).some((q) => Math.abs(a - q) < 0.22)) continue; const [x, h, z] = at(k, a); koya(P, T, x, h, z, 3.4 + r(), 2.2, Math.PI / 2 - a); }
  for (let i = 0; i < 26; i++) { const k = Math.floor(r() * (o.n - 1)), a = r() * Math.PI * 2, [x, h, z] = at(k, a, 1.4); if (!(o.tate || []).some((q) => Math.abs(a - q) < 0.2)) tree(P, T, x, h, z, 0.9 + r() * 0.6, i % 2 ? K.green : K.green3); }
  return { y, x: o.cx * Y[o.n - 1][0], z: o.cz * Y[o.n - 1][0], at };
}
// 物見の櫓（柱と板・茅の屋根）
function monomi(P, T, x, y, z, s = 1) { const L = place(T, x, z, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) box(P, L, a * 1.7 * s, y, b * 1.5 * s, 0.45, 5 * s, 0.45, K.wood); box(P, L, 0, y + 4.4 * s, 0, 4.8 * s, 1.5 * s, 4.2 * s, K.wood); box(P, L, 0, y + 7 * s, 0, 6 * s, 2.2 * s, 5.4 * s, K.thatch, 3 * s, 0.3); for (const a of [-1, 1]) for (const b of [-1, 1]) box(P, L, a * 1.9 * s, y + 5.6 * s, b * 1.6 * s, 0.35, 1.5 * s, 0.35, K.wood); }
// 皆川城（あいみ 12/28 の鳥瞰図・栃ナビ：標高 147m・形から法螺貝城・中腹の井戸・南の竪堀・南麓の横堀・公民館の辺りが館跡で土塁と堀）
//   頂の 1郭は右の奥・左の肩に 2郭・南に竪堀が二本・麓の南に居館と池・右に長屋の並ぶ郭・全体を外郭堀が囲む。天守は無い
function minagawa(P, T, fl) {
  const r = T(0, -60, 0), poly = (V, y, col) => { const c = V.reduce((a, v) => [a[0] + v[0] / V.length, a[1] + v[1] / V.length], [0, 0]); V.forEach((v, i) => { const w = V[(i + 1) % V.length]; P.tri(T(v[0], y, v[1]), T(w[0], y, w[1]), T(c[0], y, c[1]), col, r); }); }, big = (V, k) => V.map(([x, z]) => [x * k, z * k]);
  const V = [[-46, -14], [-44, 16], [-18, 37], [12, 42], [46, 22], [50, -4], [30, -32], [-20, -34]];
  poly(big(V, 1.13), 0.9, KIRI); poly(big(V, 1.09), 1.2, K.moat); V.forEach((v, i) => { const w = V[(i + 1) % V.length]; P.quad(T(v[0] * 1.02, -8, v[1] * 1.02), T(w[0] * 1.02, -8, w[1] * 1.02), T(w[0], 2.6, w[1]), T(v[0], 2.6, v[1]), KIRI, r); P.quad(T(v[0], 2.6, v[1]), T(w[0], 2.6, w[1]), T(w[0], 4, w[1]), T(v[0], 4, v[1]), K.wood, r); }); poly(V, 2.6, DAN);
  const h = fl ? 17 : 25, H = place((x, y, z) => T(x - 2, y + 2.6, z - 7), 0, 0, 0), q = danjo(P, H, { n: 9, R: 37, top: 5, h, cx: 7, cz: -6, sq: 0.8, seed: 5, tate: [1.32, 1.74], huts: 4, kata: [3.5, 0.2] });
  goten(P, H, q.x, q.z, q.y, 5, 3.4, K.thatch, K.wood); { const [x, y, z] = q.at(6, 3.5, 3); monomi(P, H, x, y, z, 0.8); }
  for (const [x, z, w, d] of [[2, 32, 11, 6.4], [-8, 30, 8, 5], [11, 34, 7, 4.6]]) goten(P, T, x, z, 2.6, w, d, K.hiwada, K.wood); poly([[-11, 35], [-4, 37], [-6, 34], [-12, 33]], 2.8, K.moat);
  for (let i = 0; i < 6; i++) koya(P, T, 25 + (i % 3) * 6.4 - (i > 2 ? 2 : 0), 2.8, 27 - (i % 3) * 5.4 - (i > 2 ? 6.5 : 0), 6, 2.6, 0.7);
  for (const [x, z, a] of [[-2, 42.5, 0.15], [30, 34.5, 0.55]]) box(P, place(T, x, z, a), 0, 2.2, 0, 2.6, 0.6, 8, K.wood);
  const s = rnd(77); for (let i = 0; i < 46; i++) { const a = s() * 6.283, R = 1.22 + s() * 0.2; tree(P, T, Math.cos(a) * 50 * R, 0, Math.sin(a) * 40 * R, 1.7 + s(), i % 2 ? K.green : K.green2); }
}
function wallRing(P, T, w, d, y, gate = true, tile = K.tile) { for (const [s, W, D] of [['s', w, d], ['n', w, d], ['e', d, w], ['w', d, w]]) { const L = place(T, 0, 0, SIDE[s]); const seg = s === 's' && gate ? [[-W * 0.29, W * 0.42], [W * 0.29, W * 0.42]] : [[0, W]]; for (const [x, l] of seg) { box(P, L, x, y, D / 2, l, 2.6, 0.8, K.w); box(P, L, x, y + 2.6, D / 2, l + 0.5, 1.1, 2, tile, l, 0.2); } } if (gate) { box(P, T, 0, y, d / 2, w * 0.15, 4, 3, K.board); iri(P, place(T, 0, d / 2, 0), y + 4, w * 0.15 + 3, 5.6, 3, 'x', tile, K.w, false, false); } }
const yagura = (P, T, x, z, y, w = 6.5, tile = K.tile) => { const L = place(T, x, z, 0); box(P, L, 0, y, 0, w, 4.4, w * 0.86, K.w); windows(P, L, 's', y + 1.8, w * 0.8, w * 0.43 + 0.05, 2, 1, 1.1); iri(P, L, y + 4.4, w + 2.6, w * 0.86 + 2.6, 3.4, 'x', tile, K.w, false, false); };
const ishi = (P, T, w, d, y0, h, bat = 1.2) => box(P, T, 0, y0, 0, w * bat, h, d * bat, K.stone, w, d, K.soil);
const goten = (P, T, x, z, y, w, d, roof = K.tile2, wall = K.w) => { const L = place(T, x, z, 0); box(P, L, 0, y, 0, w, 3, d, wall); box(P, L, 0, y, 0, w + 0.2, 1.4, d + 0.2, K.rail); iri(P, L, y + 3, w + 2.4, d + 2.4, 4.2, w >= d ? 'x' : 'z', roof, K.w, false, false); };
const lvl = (w, d, h, x = {}) => ({ w, d, h, win: 3, ...x });

// 城の表。hill：[裾の半径, 頂の半径, 高さ]（無ければ平地に堀）　stone：天守台の高さ　f：下の階から
export const TEN = {
  // 犬山城（国宝。文化遺産オンライン 200169：三重四階・地下二階・南面と西面に附櫓・本瓦葺）。写真二枚と照らした：木の茂る丘の上・野面の石垣・一階の下は黒い板・一階と二階の間に細い庇・
  //   東西に大きな入母屋の妻・南の真ん中に白い唐破風の出窓・上に廻縁と高欄・柱の見える望楼・最上の屋根は妻を南へ向け格子・右手前に妻を見せる附櫓
  犬山城: { photo: 1, hill: [33, 15.5, 17], stone: 4.2, f: [lvl(21, 17.5, 4.2, { low: 0.42, rh: 1.1, ov: 1.1, win: 0 }), lvl(20.4, 17, 4.2, { win: 3, roof: 'x', rh: 9.4, ov: 2.3, sink: 0.66, hafu: [['kara', 's', 11, 2.5, 0, 3.2, 1.5], ['kara', 'n', 11, 2.5, 0, 3.2, 1.5]] }), lvl(11.4, 10.4, 4.8, { wall: 's', ver: 1, roof: 'z', rh: 6.4, ov: 2.7, lat: 1 })], tsuke: [[11.4, 9.6, 6.4, 7, 5.4]] },
  姫路城: { hill: [34, 21, 9], stone: 6, f: [lvl(23, 18, 4.6, { win: 5, hafu: [['chi', 's', 8, 3, -5], ['chi', 's', 8, 3, 5]] }), lvl(21, 16.4, 4.4, { win: 5, roof: 'x', rh: 6.4, sink: 0.55, hafu: [['kara', 's', 10, 2, 0, 1.6, 0.6]] }), lvl(16.4, 13, 4, { win: 4, hafu: [['chi', 's', 9, 4]] }), lvl(13, 10.2, 3.8, { win: 3, hafu: [['kara', 's', 6, 1.7]] }), lvl(10, 8, 4, { win: 3, roof: 'x', rh: 5 })], tsuke: [[-17, 6, 7, 7, 9], [-17, -7, 7, 7, 9], [-5, -13, 7, 6, 8]] },
  深志城: { stone: 3, f: [lvl(19, 17, 4, { low: 0.62, win: 4, rh: 1.4 }), lvl(18, 16, 4, { low: 0.62, win: 4 }), lvl(15, 13.4, 3.8, { low: 0.62, win: 3, hafu: [['chi', 's', 8, 3.4], ['chi', 'e', 8, 3.4]] }), lvl(12.4, 11, 3.6, { low: 0.62, win: 3, hafu: [['kara', 's', 6.4, 1.7]] }), lvl(10, 9, 3.6, { low: 0.62, win: 3, roof: 'z', rh: 5 })], tsuke: [[13.5, 5, 8, 9, 7], [-13, -7, 8, 8, 10]], dark: 1 },
  備中松山城: { hill: [34, 15, 21], stone: 4, f: [lvl(17, 12.6, 4.8, { low: 0.5, win: 3, hafu: [['kara', 's', 8, 2]] }), lvl(12, 9, 4.6, { low: 0.45, win: 3, roof: 'x', rh: 5.6 })], tsuke: [[-10.5, 0, 5.6, 8, 4.6]] },
  岐阜城: { hill: [36, 13.5, 25], stone: 4, f: [lvl(16.5, 14, 5, { win: 3, roof: 'x', rh: 6.6, sink: 0.55 }), lvl(12, 10.4, 4, { win: 3 }), lvl(8.6, 7.6, 4, { win: 2, ver: 1, roof: 'z', rh: 4.8 })] },
  小田原城: { stone: 6, f: [lvl(22, 18, 5.4, { win: 5, hafu: [['chi', 's', 10, 4]] }), lvl(18, 14.6, 5, { win: 4, hafu: [['chi', 's', 8, 3.4], ['chi', 'e', 8, 3.6]] }), lvl(13, 11, 5, { win: 3, ver: 1, roof: 'x', rh: 6 })], tsuke: [[14, 5, 9, 9, 5]] },
  浜松城: { hill: [32, 17, 8], stone: 5.4, f: [lvl(15.4, 13.4, 5, { low: 0.4, win: 3, roof: 'x', rh: 6.2, sink: 0.55 }), lvl(9.6, 8.6, 4.6, { win: 2, ver: 1, roof: 'z', rh: 4.8 })] },
  岡崎城: { hill: [32, 18, 5], stone: 5, f: [lvl(17, 15, 4.6, { win: 3 }), lvl(16, 14, 4.4, { win: 3, roof: 'x', rh: 6.6, sink: 0.55, hafu: [['chi', 's', 7, 3]] }), lvl(10.6, 9.4, 4.6, { win: 3, ver: 1, roof: 'z', rh: 5 })], tsuke: [[11, 5, 7, 7, 4.6]] },
  清洲城: { stone: 4, f: [lvl(18, 15, 4.6, { low: 0.4, win: 4 }), lvl(16.4, 13.6, 4.4, { win: 4, roof: 'x', rh: 6.8, sink: 0.55, hafu: [['chi', 's', 7, 3.2]] }), lvl(10.4, 9, 4.8, { wall: 's', ver: 1, red: 1, roof: 'z', rh: 5.4 })], tsuke: [[-12, 4, 7, 7, 5]] },
  掛川城: { hill: [31, 14, 13], stone: 3.6, f: [lvl(14, 11.6, 4.8, { win: 3, hafu: [['chi', 's', 6, 2.6]] }), lvl(11, 9.4, 4.4, { win: 3, hafu: [['kara', 's', 5.4, 1.5]] }), lvl(7.6, 6.6, 4.2, { win: 2, ver: 1, roof: 'x', rh: 4.6 })], tsuke: [[8.6, 3.6, 5, 5.4, 4]] },
  隈本城: { stone: 9, f: [lvl(23, 19, 4.6, { low: 0.72, win: 5, hafu: [['chi', 's', 11, 4.6]] }), lvl(20, 16, 4.6, { low: 0.72, win: 4, hafu: [['chi', 's', 9, 3.8], ['chi', 'e', 8, 3.8]] }), lvl(12, 10, 4, { low: 0.72, win: 3, hafu: [['kara', 's', 6.4, 1.7]] }), lvl(8.6, 7.4, 4, { low: 0.6, win: 3, ver: 1, roof: 'x', rh: 5 })], tsuke: [[-17, 2, 10, 9, 8]], dark: 1 },
  黒川城: { stone: 7.5, tile: K.rtile, f: [lvl(21, 18, 4.6, { win: 4 }), lvl(18, 15.4, 4.2, { win: 4, hafu: [['chi', 's', 7, 3]] }), lvl(15, 12.8, 4, { win: 3 }), lvl(12, 10.2, 3.8, { win: 3, hafu: [['chi', 'e', 5, 2.4]] }), lvl(9, 7.8, 4, { win: 2, ver: 1, roof: 'x', rh: 4.8 })], tsuke: [[-14, 5, 10, 6, 4.4]] },
};
const TERA = new Set(['石山本願寺', '長島願証寺', '尾山御坊', '鳥越城']);
const YAKATA = new Set(['躑躅ヶ崎館', '駿府館', '府内館', '二条御所', '徳山館', '田名部館', '内城', '一乗谷城', '館山城']);
TERA.delete('鳥越城'); YAKATA.delete('館山城'); YAKATA.delete('一乗谷城');
// 地図の印の山・平は地の高さから自動で付けた物で、実の城と違う所がある。知られた物は名で正す
const YAMA = new Set('芥川山城 天神山城 大河内城 鳥越城 皆川城 飛騨松倉城 高嶺城 山吹城 猿掛城 勝山城 一乗谷城 滝山城 成羽城 勝瑞城'.split(' ')), HIRA = new Set('海津城 富山城 宇都宮城 米沢城 山形城 厩橋城 魚津城 越前府中城 谷村城 湊城'.split(' ')); YAMA.delete('勝瑞城');
export const kindOf = (name, yama) => name === '皆川城' ? 'minagawa' : TEN[name] ? 'ten' : TERA.has(name) ? 'tera' : YAKATA.has(name) ? 'yakata' : YAMA.has(name) || (yama && !HIRA.has(name)) ? 'yama' : 'hira';
// 形の鍵：名のある天守は城ごと、ほかは種類と大小と三つの並び
export const keyOf = (c) => { const k = kindOf(c.name, c.yama); return k === 'ten' || k === 'minagawa' ? 'q' + c.name : 'q' + k + (c.kind === 2 ? 2 : 1) + (k === 'yama' || k === 'hira' ? c.i % 3 : 0); };

// c.fl＝もう山の上に居る（寄り切った景色。小山を盛らず、低い段だけ）
export function shiroGeo(c) {
  const fl = c.fl;
  const P = pot(), T = place((x, y, z) => [x, y, z], 0, 0, -0.16), t = TEN[c.name], k = kindOf(c.name, c.yama), big = c.kind === 2, v = c.i % 3;
  const ground = (w, d) => { const r = T(0, -9, 0), q = (W, D, y, col, al) => P.quad(T(-W / 2, y, D / 2), T(W / 2, y, D / 2), T(W / 2, y, -D / 2), T(-W / 2, y, -D / 2), col, r, al); q(w * 1.5, d * 1.5, 0.7, K.shade, 0.3); q(w * 1.36, d * 1.4, 1.3, K.soil, 0.9); q(w * 1.26, d * 1.3, 1.8, K.moat, 1); };
  if (t) {
    let y; if (t.hill) { const q = fl ? [t.hill[0] * 0.8, t.hill[1] * 1.25, 4] : t.hill; hill(P, T, ...q, 7 + c.i, fl ? 30 : 90); y = q[2]; } else { ground(50, 42); ishi(P, T, 50, 42, -10, 14, 1.06); y = 4; wallRing(P, T, 48, 40, y); for (const [x, z] of [[-24, 20], [24, 20], [24, -20], [-24, -20]]) yagura(P, T, x, z, y); }
    const b = t.f[0]; ishi(P, T, b.w + 1, b.d + 1, y - 1, t.stone + 1, 1.22);
    for (const [x, z, w, d, h] of t.tsuke || []) { const L = place(T, x, z, 0); ishi(P, L, w + 0.8, d + 0.8, y - 1, t.stone * 0.72 + 1, 1.16); tenshu(P, L, y + t.stone * 0.72, { tile: t.tile, f: [lvl(w, d, h, { win: 2, low: t.dark ? 0.62 : 0, roof: 'z', rh: Math.min(w, d) * 0.62, ov: 1.3 })] }); }
    tenshu(P, T, y + t.stone, t);
  } else if (k === 'tera') {   // 御坊：堀と土塁の内に、大きな瓦の御堂二つと太鼓櫓
    ground(56, 46); box(P, T, 0, -10, 0, 58, 13, 48, K.green, 54, 44, K.soil); wallRing(P, T, 53, 43, 3);
    for (const [x, z, w, d, h] of [[-10, -3, 22, 19, 13], [15, -6, 15, 14, 10]]) { const L = place(T, x, z, 0); box(P, L, 0, 3, 0, w + 2, 1.6, d + 2, K.stone); box(P, L, 0, 4.6, 0, w, 5, d, K.wood); windows(P, L, 's', 5, w, d / 2 + 0.06, 5, w * 0.13, 3.6, K.w); iri(P, L, 9.6, w + 6, d + 6, h, 'x', K.tile, K.wood, false, false); }
    yagura(P, T, 22, 17, 3, 6); goten(P, T, -18, 15, 3, 11, 6); goten(P, T, 2, 15, 3, 8, 5);
  } else if (k === 'yakata') {   // 館：四角い堀と土塁、檜皮の屋根の御殿と庭の池
    ground(56, 46); box(P, T, 0, -10, 0, 58, 13.5, 48, K.green, 54, 44, K.soil); wallRing(P, T, 53, 43, 3.5, true, K.hiwada);
    for (const [x, z, w, d] of [[-9, -2, 20, 13], [12, -9, 15, 10], [-14, -15, 13, 8], [15, 8, 10, 12], [-17, 13, 12, 7]]) goten(P, T, x, z, 3.5, w, d, K.hiwada, K.wood);
    P.quad(T(-4, 3.7, 17), T(8, 3.7, 17), T(7, 3.7, 9), T(-3, 3.7, 10), K.moat, T(0, -9, 0)); for (let i = 0; i < 9; i++) tree(P, T, -24 + i * 6, 3.4, -19.5, 1.9, i % 2 ? K.green : K.green2);
  } else if (k === 'minagawa') minagawa(P, T, fl);
  else if (k === 'yama') {   // 山城：天守は無い。段々の曲輪・切岸・竪堀・柵と、頂の主郭に館と物見の櫓。麓に城主の居館
    const h = (big ? 24 : 19) * (fl ? 0.6 : 1), q = danjo(P, T, { n: (big ? 6 : 5) + v % 2, R: 37, top: big ? 11 : 9, h, cx: [-6, 5, 0][v], cz: -5, sq: 0.78, seed: 11 + v * 13, tate: [[1.1], [1.9, 0.5], [1.5]][v], huts: 3 });
    goten(P, T, q.x - 2.6, q.z + 1, q.y, 8, 5, K.hiwada, K.wood); monomi(P, T, q.x + 5, q.y, q.z - 2.4, 1); if (big) { koya(P, T, q.x - 1, q.y, q.z - 5, 7, 2.6); }
    { const L = place(T, 4, 37, 0.06); box(P, L, 0, -8, 0, 30, 9.4, 12, K.green2, 28, 10.4, K.soil); goten(P, L, -5, 0, 1.4, 10, 5.6, K.hiwada, K.wood); goten(P, L, 6, 1, 1.4, 7, 4.6, K.thatch, K.wood); }
  } else {   // 平城：堀・土塁・板の塀、館と隅の櫓、本丸の二重の櫓
    const s = big ? 1 : 0.84; ground(56 * s, 46 * s); box(P, T, 0, -10, 0, 58 * s, 14, 48 * s, K.green, 54 * s, 44 * s, K.soil); wallRing(P, T, 52 * s, 42 * s, 4);
    for (const [x, z] of [[-26, 21], [26, 21], [26, -21], [-26, -21]].slice(0, 2 + v)) yagura(P, T, x * s, z * s, 4, 6);
    goten(P, T, -12 * s, -4, 4, 15 * s, 10 * s, K.hiwada, K.wood); goten(P, T, -13 * s, 11 * s, 4, 11 * s, 6 * s, K.thatch, K.wood); goten(P, T, 14 * s, 12 * s, 4, 9 * s, 6 * s, K.thatch, K.wood);
    const M = place(T, 11 * s, -6 * s, 0); box(P, M, 0, 2, 0, 20 * s, 6, 17 * s, K.stone2, 17 * s, 14 * s, K.soil); tenshu(P, M, 8, { f: [lvl(11 * s, 9.4 * s, 5, { low: 0.5, win: 3, roof: 'x', rh: 5.6 * s, sink: 0.5 }), lvl(7 * s, 6.2 * s, 4.2, { low: 0.3, win: 2, roof: 'z', rh: 4.2 * s })] });
  }
  return P.geo();
}
