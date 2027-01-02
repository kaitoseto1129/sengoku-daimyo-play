// K1508（kaito 12/25「デザインをもっとリアルに、シンプルすぎるためにプレイヤーはまた引こうと思わない、修正」）：登用の書状の画面
//   本物の折り封の書状（和紙の繊維・折り目・上包みの重ね・筆の宛名・組紐・家紋の封蝋）を、灯りの揺れる広間の畳に並べる。
//   封は中の武将の格のまま（N＝墨の蝋と麻紐／R＝朱の蝋と紅白の紐／SR＝朱に金の縁と金の砂子／SSR＝金の蝋・光の筋・火の粉・かすかな震え）。紋はその武将の家の紋。
//   開く：蝋が割れる → 紐が解け落ちる → 上包みが左右に開く → 肖像（約0.65秒）。一括開封は左から順に流れる（画面を押すと一度に開く）。
//   絵は全部 Canvas で一度だけ焼いて使い回す（動くのは transform と opacity だけ）。?try=1 の裏・?k1508=0 で前の画面
import { portraits, portraitSrc } from './portrait_art.js';
import { drawBlurred } from '../canvas_filter.js';

export const K1508 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1508') : /[?&]k1508=0/.test(location.search));
const still = () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const FONT = new URL('../../assets/fonts/yuji_boku_ate.woff2', import.meta.url).href;   // Yuji Boku（SIL OFL 1.1）から宛名の字だけ
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rngOf = (seed) => { let s = (seed * 7919 + 13) >>> 0 || 1; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, k) => a + (b - a) * k;

// 値の雑音（紙の雲・畳のむら・絵のむら）
const NS = 256, NOISE = (() => { const r = rngOf(5), a = new Float32Array(NS * NS); for (let i = 0; i < a.length; i++) a[i] = r(); return a; })();
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), m = NS - 1;
  const p = (i, j) => NOISE[((j & m) * NS) + (i & m)];
  return mix(mix(p(xi, yi), p(xi + 1, yi), a), mix(p(xi, yi + 1), p(xi + 1, yi + 1), a), b);
};
const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1 + 9, y * 2.1 + 4) * 0.3 + noise(x * 4.3 + 3, y * 4.3 + 7) * 0.2;

// ---------------- 書状 ----------------
const LW = 240, LH = 800, SEAM = 0.66;   // 紙の大きさ・上包みの重ねの線（右が上）
const GR = {
  N: { paper: [226, 208, 170], gold: 0, wax: [44, 40, 38], rim: null, cord: ['#8f7a55', '#6f5c3c'] },
  R: { paper: [252, 238, 204], gold: 0, wax: [168, 40, 26], rim: null, cord: ['#c23a28', '#efe6d2'] },
  SR: { paper: [255, 240, 200], gold: 150, wax: [160, 32, 22], rim: '#e8c77a', cord: ['#d9b25c', '#8e2f1f'] },
  SSR: { paper: [255, 222, 138], gold: 760, wax: [206, 156, 58], rim: '#fff0bd', cord: ['#f0cc74', '#b83824'] },
};
const PAPER = {};
// 和紙の地：雲・楮の繊維・簀の目・（SR 以上）金の砂子と切箔
function paperOf(rank) {
  if (PAPER[rank]) return PAPER[rank];
  const g0 = GR[rank], c = cv(LW, LH), g = c.getContext('2d'), im = g.createImageData(LW, LH), d = im.data, r = rngOf(rank.length * 31 + rank.charCodeAt(0));
  for (let y = 0, i = 0; y < LH; y++) for (let x = 0; x < LW; x++, i += 4) {
    const k = 0.88 + fbm(x / 46, y / 46) * 0.2 + (r() - 0.5) * 0.045 + (y % 4 === 0 ? -0.012 : 0) + (fbm(x / 7, y / 7) - 0.5) * 0.07;
    d[i] = g0.paper[0] * k; d[i + 1] = g0.paper[1] * k; d[i + 2] = g0.paper[2] * (k - 0.01); d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  g.lineCap = 'round';
  for (let n = 0; n < 420; n++) {   // 楮の繊維（明るい物と暗い物）
    const x = r() * LW, y = r() * LH, a = r() * 6.283, l = 10 + r() * 34, b = (r() - 0.5) * 18;
    g.strokeStyle = r() < 0.55 ? `rgba(255,250,232,${0.1 + r() * 0.24})` : `rgba(96,72,38,${0.06 + r() * 0.17})`; g.lineWidth = 0.5 + r() * 0.8;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l / 2 + b, y + Math.sin(a) * l / 2 - b, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let n = 0; n < g0.gold; n++) {   // 砂子・切箔：上と下に厚く、宛名の所は薄く
    const t = r(), y = (r() < 0.5 ? t * t * 0.42 : 1 - t * t * 0.42) * LH, x = r() * LW, s = r() < 0.86 ? 1 + r() * 2.4 : 4 + r() * 6, h = r();
    g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = h < 0.3 ? '#fff0bd' : h < 0.7 ? '#d8ac4c' : '#a87c2c'; g.globalAlpha = 0.55 + r() * 0.4; g.fillRect(-s / 2, -s / 2, s, s * (0.6 + r() * 0.4)); g.restore();
  }
  return (PAPER[rank] = c);
}
const ATE = [['進上', '御屋形様', '人々御中'], ['謹上', '御屋形様', '御宿所'], ['進上', '御屋形様', '御陣所'], ['', '御屋形様', '参人々御中'], ['謹上', '御屋形様', '参御中']];
// 筆の縦書き：一字ずつ、墨の濃さ・かすれ・傾きを変えて置く
function brush(g, txt, x, y, size, r, ink = 0.9) {
  const S = Math.ceil(size * 1.3), t = cv(S, S), q = t.getContext('2d');
  let py = y;
  for (const ch of txt) {
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, S, S); q.fillStyle = '#17110c'; q.font = `${size}px "Risshin Ate","Risshin Brush",serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(ch, S / 2, S / 2);
    q.globalCompositeOperation = 'destination-out'; q.lineWidth = 0.8;   // かすれ
    for (let n = 0; n < 26; n++) { q.strokeStyle = `rgba(0,0,0,${0.12 + r() * 0.4})`; const a = r() * S, b = r() * S; q.beginPath(); q.moveTo(a, b); q.lineTo(a + size * 0.12 * (r() - 0.5), b + size * 0.5 * r()); q.stroke(); }
    g.save(); g.translate(x + (r() - 0.5) * size * 0.06, py); g.rotate((r() - 0.5) * 0.05); g.globalAlpha = ink * (0.86 + r() * 0.14); g.drawImage(t, -S / 2, -S / 2); g.restore();
    py += size * 1.02;
  }
}
// 一通の表：紙 → 宛名 → 上包みの重ねの陰・折り目・端の丸み
function faceOf(rank, i) {
  const r = rngOf(i + 3), c = cv(LW, LH), g = c.getContext('2d'), sx = SEAM * LW;
  // 手漉きの耳（端のゆらぎ）
  g.beginPath(); g.moveTo(3, 4);
  for (let x = 3; x <= LW - 3; x += 9) g.lineTo(x, 3 + noise(x / 11, i * 7) * 4);
  for (let y = 4; y <= LH - 4; y += 9) g.lineTo(LW - 3 - noise(y / 13, i * 7 + 2) * 3, y);
  for (let x = LW - 3; x >= 3; x -= 9) g.lineTo(x, LH - 3 - noise(x / 11, i * 7 + 4) * 4);
  for (let y = LH - 4; y >= 4; y -= 9) g.lineTo(3 + noise(y / 13, i * 7 + 6) * 3, y);
  g.closePath(); g.clip();
  g.save(); if (i % 2) { g.translate(LW, 0); g.scale(-1, 1); } if (i % 3 === 1) { g.translate(0, LH); g.scale(1, -1); } g.drawImage(paperOf(rank), 0, 0); g.restore();
  const [a, b, w] = ATE[i % ATE.length];
  brush(g, a, LW * 0.36, 78, 34, r, 0.8); brush(g, b, LW * 0.36, a ? 168 : 116, 72, r); brush(g, w, LW * 0.24, LH * 0.755, 32, r, 0.82);
  // 重ねの線：右の紙が上。左に落ちる陰と、縁の光
  const sh = (x0, y0, x1, y1, st, x, y, ww, hh) => { const q = g.createLinearGradient(x0, y0, x1, y1); st.forEach(([p, col]) => q.addColorStop(p, col)); g.fillStyle = q; g.fillRect(x, y, ww, hh); };
  sh(sx - 26, 0, sx, 0, [[0, 'rgba(48,30,10,0)'], [0.7, 'rgba(48,30,10,.16)'], [1, 'rgba(40,24,8,.5)']], sx - 26, 0, 26, LH);
  g.fillStyle = 'rgba(255,250,230,.75)'; g.fillRect(sx, 0, 1.6, LH);
  sh(sx, 0, sx + 30, 0, [[0, 'rgba(255,248,224,.26)'], [1, 'rgba(255,248,224,0)']], sx, 0, 30, LH);
  // 折り目：谷と山を対に
  for (const [y, k] of [[LH * 0.075, 1], [LH * 0.335, 0.5], [LH * 0.63, 0.5], [LH * 0.925, 1]]) {
    sh(0, y - 20, 0, y, [[0, 'rgba(60,38,14,0)'], [1, `rgba(60,38,14,${0.3 * k})`]], 0, y - 20, LW, 20);
    g.fillStyle = `rgba(255,250,232,${0.7 * k})`; g.fillRect(0, y, LW, 1.6);
    sh(0, y, 0, y + 26, [[0, `rgba(255,250,230,${0.24 * k})`], [1, 'rgba(255,250,230,0)']], 0, y, LW, 26);
  }
  if (GR[rank].gold) {   // SR 以上：金の縁取り（筆で引いた細い金）
    const w = rank === 'SSR' ? 7 : 4; g.lineWidth = w; const q = g.createLinearGradient(0, 0, LW, LH); [[0, '#fff0bd'], [0.2, '#c2933a'], [0.42, '#f3d68a'], [0.6, '#a87c2c'], [0.8, '#f0cc74'], [1, '#9a7c42']].forEach(([a0, col]) => q.addColorStop(a0, col)); g.strokeStyle = q;
    g.strokeRect(11, 13, LW - 22, LH - 26); if (rank === 'SSR') { g.lineWidth = 1.6; g.strokeRect(20, 22, LW - 40, LH - 44); }
  }
  // 紙の丸み（左から灯り）と下の陰
  sh(0, 0, LW, 0, [[0, 'rgba(50,30,10,.34)'], [0.07, 'rgba(255,246,220,.2)'], [0.3, 'rgba(255,246,220,0)'], [0.86, 'rgba(50,30,10,.06)'], [1, 'rgba(50,30,10,.42)']], 0, 0, LW, LH);
  sh(0, 0, 0, LH, [[0, 'rgba(255,240,200,.12)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(50,28,8,.24)']], 0, 0, LW, LH);
  return c;
}
// 組紐：斜めの編み目を持つ太さのある線
function cordLine(g, pts, w, [a, b]) {
  const path = () => { g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 4) g.lineTo(pts[2], pts[3]); else for (let k = 2; k < pts.length; k += 6) g.bezierCurveTo(pts[k], pts[k + 1], pts[k + 2], pts[k + 3], pts[k + 4], pts[k + 5]); };
  g.lineCap = 'round'; g.setLineDash([]);
  g.strokeStyle = 'rgba(30,14,4,.45)'; g.lineWidth = w + 3; g.save(); g.translate(0, 4); path(); g.stroke(); g.restore();
  g.strokeStyle = '#2a160a'; g.lineWidth = w + 1.5; path(); g.stroke();
  g.strokeStyle = a; g.lineWidth = w; path(); g.stroke();
  g.lineCap = 'butt'; g.strokeStyle = b; g.setLineDash([w * 0.42, w * 0.5]); g.lineWidth = w * 0.92; path(); g.stroke();
  g.setLineDash([]); g.strokeStyle = 'rgba(255,248,225,.42)'; g.lineWidth = w * 0.2; g.save(); g.translate(0, -w * 0.24); path(); g.stroke(); g.restore();
  g.strokeStyle = 'rgba(30,12,2,.32)'; g.lineWidth = w * 0.24; g.save(); g.translate(0, w * 0.32); path(); g.stroke(); g.restore();
}
const CW = 280, CH = 340;   // 紐の絵の大きさ（紙の幅240＋左右20）
const CORDS = {};
function cordOf(rank) {
  if (CORDS[rank]) return CORDS[rank];
  const c = cv(CW, CH), g = c.getContext('2d'), k = GR[rank].cord, m = CW / 2, y = 120, w = rank === 'N' ? 8 : 11;
  cordLine(g, [18, y - 8, CW - 18, y - 6], w, k); cordLine(g, [18, y + 8, CW - 18, y + 9], w, k);
  // 房：芯の下から垂れる二本
  for (const s of [-1, 1]) {
    const tx = m + s * 34, ty = y + 128;
    cordLine(g, [m, y, m + s * 12, y + 50, tx + s * 4, y + 70, tx, ty], w * 0.85, k);
    for (let n = -7; n <= 7; n++) { g.strokeStyle = n % 2 ? k[0] : k[1]; g.lineWidth = 2.2; g.beginPath(); g.moveTo(tx + n * 0.6, ty + 6); g.quadraticCurveTo(tx + n * 1.1, ty + 30, tx + n * 1.7, ty + 58 + (n * n % 5)); g.stroke(); }
    g.fillStyle = k[1]; g.fillRect(tx - 7, ty - 4, 14, 13); g.fillStyle = 'rgba(255,240,200,.4)'; g.fillRect(tx - 7, ty - 2, 14, 3);
    if (rank !== 'N') cordLine(g, [m, y, m + s * 40, y - 66, m + s * 108, y - 50, m + s * 96, y - 4, m + s * 86, y + 30, m + s * 40, y + 26, m, y], w * 0.9, k);   // 蝶の輪
  }
  return (CORDS[rank] = c);
}
const half = (src, l, seam) => { const x = Math.round(src.width * seam), c = cv(l ? x : src.width - x, src.height); c.getContext('2d').drawImage(src, l ? 0 : -x, 0); return c; };
// 封蝋：紋の浮き彫りを高さの面にして、灯りを当てる。縁は流れた蝋の丸み
const SS = 176;
function sealOf(rank, mon, i) {
  const m = cv(SS, SS), q = m.getContext('2d', { willReadFrequently: true });
  if (mon) { const s = SS * 0.56; drawBlurred(q, 1, (g) => g.drawImage(mon, (SS - s) / 2, (SS - s) / 2, s, s)); }   // iOS Safari は canvas の filter が無い→皆が通る canvas_filter.js で
  const md = q.getImageData(0, 0, SS, SS).data, H = new Float32Array(SS * SS), A = new Float32Array(SS * SS), C = SS / 2, g0 = GR[rank];
  for (let y = 0; y < SS; y++) for (let x = 0; x < SS; x++) {
    const dx = x - C, dy = y - C, r = Math.hypot(dx, dy) / C, th = Math.atan2(dy, dx);
    const R = 0.86 + (noise(Math.cos(th) * 2.2 + i * 5 + 20, Math.sin(th) * 2.2 + 20) - 0.5) * 0.17, t = r / R;   // 流れて歪んだ縁
    A[y * SS + x] = clamp((1 - t) * 26);
    let h = Math.sqrt(clamp(1 - Math.pow(clamp(t), 7))) * 11;
    h -= 5.2 * clamp((0.735 - r) * 22);                       // 印の当たった窪み
    h += 1.6 * Math.exp(-Math.pow((r - 0.66) * 34, 2));       // 印の輪
    h += (md[(y * SS + x) * 4 + 3] / 255) * 3.6;              // 浮いた紋
    H[y * SS + x] = h + (fbm(x / 13 + i, y / 13) - 0.5) * 1.3;
  }
  const c = cv(SS, SS), g = c.getContext('2d'), im = g.createImageData(SS, SS), d = im.data, L = [-0.48, -0.62, 0.62], gold = rank === 'SSR';
  for (let y = 1; y < SS - 1; y++) for (let x = 1; x < SS - 1; x++) {
    const k = y * SS + x; if (!A[k]) continue;
    const nx = (H[k - 1] - H[k + 1]) * 0.5, ny = (H[k - SS] - H[k + SS]) * 0.5, n = 1 / Math.hypot(nx, ny, 1), X = nx * n, Y = ny * n, Z = n;
    const df = Math.max(0, X * L[0] + Y * L[1] + Z * L[2]), hz = Math.max(0, X * -0.27 + Y * -0.345 + Z * 0.9), sp = Math.pow(hz, gold ? 18 : 40) * (gold ? 0.75 : 0.5);
    const r = Math.hypot(x - C, y - C) / C, on = md[k * 4 + 3] / 255; let base = g0.wax;
    if (g0.rim && !gold && (Math.abs(r - 0.67) < 0.045 || on > 0.5)) base = [214, 166, 74];   // SR：輪と紋に金を差す
    const v = 0.34 + df * 0.95, o = k * 4;
    d[o] = Math.min(255, base[0] * v + 255 * sp); d[o + 1] = Math.min(255, base[1] * v + 236 * sp); d[o + 2] = Math.min(255, base[2] * v + 200 * sp); d[o + 3] = A[k] * 255;
  }
  g.putImageData(im, 0, 0);
  return c;
}
// 割れ目に沿って左右に
const CRACK = [[0.52, 0], [0.44, 0.17], [0.57, 0.33], [0.46, 0.5], [0.58, 0.66], [0.47, 0.83], [0.53, 1]];
const crack = (src, l) => { const c = cv(SS, SS), g = c.getContext('2d'), o = l ? 0.6 : 0; g.beginPath(); g.moveTo(l ? 0 : SS, 0); CRACK.forEach(([x, y]) => g.lineTo(x * SS + o, y * SS)); g.lineTo(l ? 0 : SS, SS); g.closePath(); g.clip(); g.drawImage(src, 0, 0); return c; };

// ---------------- 広間（畳・襖・行灯）：一度だけ光を計算して焼く ----------------
let HALL = null;
function fusuma() {   // 金箔の襖に松
  const W = 1680, H = 330, c = cv(W, H), g = c.getContext('2d'), r = rngOf(77), P = W / 6;
  g.fillStyle = '#b08a3e'; g.fillRect(0, 0, W, H);
  for (let y = -10; y < H; y += 52) for (let x = 0; x < W; x += 52) { g.fillStyle = `rgba(${r() < 0.5 ? '255,226,150' : '96,62,16'},${r() * 0.2})`; g.fillRect(x, y, 52, 52); g.strokeStyle = 'rgba(92,60,18,.35)'; g.strokeRect(x + 0.5, y + 0.5, 52, 52); }
  g.lineCap = 'round';
  for (const [x0, s] of [[330, 1], [1350, -1]]) {   // 幹と枝
    for (let n = 0; n < 26; n++) { const o = (n - 13) * 1.7; g.strokeStyle = `rgba(${40 + r() * 46 | 0},${26 + r() * 22 | 0},14,.8)`; g.lineWidth = 3 + r() * 4; g.beginPath(); g.moveTo(x0 + o * 1.6, H); g.bezierCurveTo(x0 + 30 * s + o, 230, x0 - 50 * s + o, 150, x0 + 40 * s + o, 60); g.stroke(); g.beginPath(); g.moveTo(x0 - 6 * s, 190 + o * 0.6); g.bezierCurveTo(x0 + 80 * s, 150 + o * 0.4, x0 + 150 * s, 176, x0 + 250 * s, 130 + o * 0.3); g.stroke(); }
    for (const [dx, dy, w] of [[40, 40, 120], [-90, 86, 92], [150, 120, 96], [250, 116, 84], [90, 176, 70], [-60, 160, 66], [320, 40, 80]]) {
      const cx = x0 + dx * s, cy = dy;
      for (let n = 0; n < w * 5; n++) { const a = r() * 6.283, q = Math.sqrt(r()), x = cx + Math.cos(a) * q * w, y = cy + Math.sin(a) * q * w * 0.34, up = -Math.PI / 2 + (r() - 0.5) * 2.4, l = 7 + r() * 7, lit = clamp((cy - y) / (w * 0.34) * 0.5 + 0.5); g.strokeStyle = `rgba(${mix(18, 84, lit) | 0},${mix(36, 104, lit) | 0},${mix(24, 48, lit) | 0},.85)`; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(up) * l, y + Math.sin(up) * l); g.stroke(); }
    }
  }
  for (let k = 0; k <= 6; k++) { const x = k * P; g.fillStyle = 'rgba(20,10,2,.35)'; g.fillRect(x - 12, 0, 24, H); g.fillStyle = '#120c08'; g.fillRect(x - 6, 0, 12, H); g.fillStyle = 'rgba(255,220,160,.2)'; g.fillRect(x - 5, 0, 1.5, H); }
  for (let k = 0; k < 6; k++) { const x = k * P + (k % 2 ? 26 : P - 26), y = H * 0.42; g.fillStyle = '#1a100a'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.strokeStyle = '#d8ac4c'; g.lineWidth = 2.5; g.stroke(); }
  g.fillStyle = '#120c08'; g.fillRect(0, H - 20, W, 20); g.fillStyle = 'rgba(255,214,150,.25)'; g.fillRect(0, H - 20, W, 2);
  return { w: W, h: H, d: g.getImageData(0, 0, W, H).data };
}
function* bakeHall(asp) {
  const H = 560, W = Math.min(1300, Math.round(H * asp)), c = cv(W, H), g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data, F = fusuma(); yield;
  const cy = 1.32, pitch = 0.74, tv = Math.tan(0.44), cs = Math.cos(pitch), sn = Math.sin(pitch), ZW = 2.62, WW = 3.3, WH = 0.64;
  const lx = Math.min(1.62, tv * asp * 1.62), LP = [[-lx, 0.42, ZW - 0.42], [lx, 0.42, ZW - 0.42]];
  const lit = (x, y, z, nx, ny, nz) => { let s = 0; for (const [a, b, e] of LP) { const dx = a - x, dy = b - y, dz = e - z, q = dx * dx + dy * dy + dz * dz; s += Math.max(0.06, (dx * nx + dy * ny + dz * nz) / Math.sqrt(q)) / (q + 0.16); } return s; };
  for (let py = 0; py < H; py++) {
    if (py % 28 === 27) yield;
    const v = (1 - 2 * (py + 0.5) / H) * tv, ry = v * cs - sn, rz = v * sn + cs;
    for (let px = 0; px < W; px++) {
      const rx = (2 * (px + 0.5) / W - 1) * tv * asp, o = (py * W + px) * 4; let R, G, B, L;
      const tf = ry < 0 ? -cy / ry : 1e9, z = rz * tf;
      if (z < ZW) {   // 畳：互い違いの敷き方・い草の目・縁
        const x = rx * tf, dist = tf, row = Math.floor((z + 0.35) / 0.88), u = x + (row & 1 ? 0.88 : 0) + 0.44, col = Math.floor(u / 1.76), mu = u - col * 1.76, mv = z + 0.35 - row * 0.88;
        const fade = clamp(1.5 - dist * 0.42), h = NOISE[((row * 37 + col * 91) & 255) * 7], e = Math.min(mv, 0.88 - mv), ends = Math.min(mu, 1.76 - mu);
        if (e < 0.036) { const p = Math.sin(mu * 74) * Math.sin(e * 170), t = 0.72 + noise(x * 90, z * 90) * 0.4; R = 34 * t; G = 34 * t; B = 26 * t; if (p > 0.5) { R += 62 * fade; G += 46 * fade; B += 16 * fade; } if (e < 0.004) { R *= 0.35; G *= 0.35; B *= 0.35; } }
        else {
          const st = Math.floor(mu / 0.0085), rib = Math.sin((mu / 0.0085) * 6.283 + (Math.floor(mv / 0.014) & 1) * 3.14), id = NOISE[((st * 13 + row * 57 + col * 7) & 65535)];
          const t = 0.8 + (id - 0.5) * 0.24 * fade + rib * 0.13 * fade + (fbm(x * 3.1 + 40, z * 3.1 + 9) - 0.5) * 0.34 + (h - 0.5) * 0.14 + (noise(x * 9, z * 80) - 0.5) * 0.1 - (ends < 0.006 ? 0.4 : 0) - (e < 0.046 ? 0.18 : 0);
          R = 186 * t; G = 164 * t; B = 104 * t;
        }
        L = lit(x, 0, z, 0, 1, 0) * 1.5 + 0.2 + 0.62 * Math.exp(-((x * x) * 0.55 + (z - 1.15) * (z - 1.15) * 1.1)); L *= 0.45 + 0.55 * clamp((ZW - z) * 5);
      } else {   // 襖
        const t = ZW / rz, x = rx * t, y = cy + ry * t, U = clamp((((x / WW + 0.5) % 1) + 1) % 1 * F.w, 0, F.w - 2), V = clamp((1 - y / WH) * F.h, 0, F.h - 2), ui = U | 0, vi = V | 0, fu = U - ui, fv = V - vi, k = (vi * F.w + ui) * 4, q = F.w * 4, D = F.d, sm = (e) => mix(mix(D[k + e], D[k + 4 + e], fu), mix(D[k + q + e], D[k + q + 4 + e], fu), fv);
        R = sm(0); G = sm(1); B = sm(2); L = lit(x, y, ZW, 0, 0, -1) * 0.82 + 0.1; L *= 0.35 + 0.65 * clamp(y * 9);
      }
      L *= 1 - 0.32 * Math.pow(Math.abs(2 * px / W - 1), 3) - 0.2 * Math.pow(py / H, 3);
      const tm = (v0, k) => { const q = (v0 / 255) * L * k; return 255 * (q * (1 + q * 0.25)) / (1 + q * 0.62); };
      d[o] = tm(R, 1.32); d[o + 1] = tm(G, 1.04); d[o + 2] = tm(B, 0.7); d[o + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  // 行灯：木の枠と、火の透ける和紙
  const pr = (x, y, z) => { const Y = y - cy, dz = z * cs - Y * sn, dy = z * sn + Y * cs; return [W / 2 * (1 + x / dz / tv / asp), H / 2 * (1 - dy / dz / tv)]; };
  const spots = [];
  for (const [x, , z] of LP) {
    const w = 0.13, zz = z, [mx, my] = pr(x, 0.26, zz), wd = (pr(x + w, 0.26, zz)[0] - pr(x - w, 0.26, zz)[0]) / 2, a = [mx - wd, pr(x, 0, zz)[1]], b = [mx + wd, pr(x, 0.5, zz)[1]];
    const L0 = a[0], T = b[1], Ww = b[0] - a[0], Hh = a[1] - b[1]; spots.push([mx / W * 100, my / H * 100]);
    let q = g.createRadialGradient(mx, my, 4, mx, my, Hh * 1.7); q.addColorStop(0, 'rgba(255,206,124,.55)'); q.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = q; g.fillRect(mx - Hh * 2, my - Hh * 2, Hh * 4, Hh * 4);
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(mx, a[1], Ww * 0.75, Ww * 0.17, 0, 0, 7); g.fill();
    q = g.createRadialGradient(mx, my + Hh * 0.1, 2, mx, my, Hh * 0.62); q.addColorStop(0, '#fffbe4'); q.addColorStop(0.4, '#ffe09a'); q.addColorStop(1, '#d98a3a'); g.fillStyle = q; g.fillRect(L0, T, Ww, Hh * 0.9);
    g.strokeStyle = 'rgba(90,40,8,.35)'; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(L0, T + Hh * 0.225 * k); g.lineTo(L0 + Ww, T + Hh * 0.225 * k); g.stroke(); } g.beginPath(); g.moveTo(mx, T); g.lineTo(mx, T + Hh * 0.9); g.stroke();
    g.fillStyle = '#1c0f08'; const p = Math.max(3, Ww * 0.07); g.fillRect(L0 - p, T - p, p, Hh + p); g.fillRect(L0 + Ww, T - p, p, Hh + p); g.fillRect(L0 - p * 1.6, T - p, Ww + p * 3.2, p); g.fillRect(L0 - p, a[1] - Hh * 0.12, Ww + p * 2, p * 1.4);
  }
  return { node: c, spots };
}
let baking = null;
function hallNow(asp) {
  if (HALL && Math.abs(HALL.asp - asp) < 0.12) return HALL;
  const it = baking && Math.abs(baking.asp - asp) < 0.12 ? baking.it : bakeHall(asp); let s; do s = it.next(); while (!s.done); baking = null;
  return (HALL = { ...s.value, asp });
}
const aspect = () => clamp(innerWidth / Math.max(1, innerHeight), 0.5, 2.35);
// 登用の画面を開いた時に、裏で少しずつ焼いておく（一度に 28 行ずつ。引いた時に待たせない）
export function warm() {
  if (!K1508) return; css(); font(); const asp = aspect(); if (HALL || baking) return;
  const b = baking = { asp, it: bakeHall(asp) }; const step = () => { if (baking !== b) return; const s = b.it.next(); if (s.done) { HALL = { ...s.value, asp }; baking = null; for (const k of ['N', 'R', 'SR', 'SSR']) setTimeout(() => paperOf(k), 30); return; } setTimeout(step, 12); }; setTimeout(step, 250);
}
let FP = null;
const font = () => FP || (FP = (async () => { try { css(); await document.fonts.load('72px "Risshin Ate"', '御屋形様'); } catch (e) { /* 無い時は明朝 */ } })());

// ---------------- 見た目 ----------------
const CSS = `
@font-face{font-family:"Risshin Ate";src:url("${FONT}") format("woff2");font-display:block}
.ty-ov.jo.k8{background:#0c0906}.ty-ov.jo.k8::before,.ty-ov.jo.k8::after{content:none}
.ty-ov.k8 h2{font-size:16px;letter-spacing:.24em;color:var(--iro-kin-2,#e8c77a);text-shadow:0 1px 6px #000,0 0 2px #000}
.ty-ov.jo.k8>.k8bg{position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none}
.k8bg canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.k8bg i{position:absolute;width:62vmin;height:62vmin;margin:-31vmin;border-radius:50%;background:radial-gradient(circle,#ffb95a66,#ff9a3a22 42%,transparent 68%);opacity:.6}
.k8bg::after{content:"";position:absolute;inset:0;background:linear-gradient(#0c0906c0,transparent 13%,transparent 78%,#0c0906d0)}
.k8desk{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;gap:var(--gap);--h:min(calc(100vh - 118px),70vh,calc((100vw - 70px)/var(--n)*3.12));--w:calc(var(--h)*.3);--gap:calc((100vw - 48px - var(--w)*var(--n))/var(--n)*.86);padding-top:4px}
.k8desk.few{--h:min(calc(100vh - 122px),66vh);--gap:calc(var(--h)*.1)}
.toyo .k8l{position:relative;flex:none;width:var(--w);height:var(--h);padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;perspective:900px;-webkit-tap-highlight-color:transparent}
.k8desk.few .k8l{width:calc(var(--h)*.6)}
.k8t{position:absolute;top:0;bottom:0;left:50%;width:var(--w);margin-left:calc(var(--w)*-.5);transform:rotate(var(--r)) translateY(var(--dy))}
.k8t canvas{position:absolute;display:block;pointer-events:none}
.k8s{position:absolute;inset:3% -3% -2.5% 4%;background:#0008;border-radius:4px;box-shadow:0 0 14px 7px #0008,0 10px 26px 4px #0009}
.k8f{top:0;height:100%}.k8f.l{left:0;width:${SEAM * 100}%;transform-origin:0 50%}.k8f.r{right:0;width:${(1 - SEAM) * 100}%;transform-origin:100% 50%}
.k8c{top:47%;height:auto;width:${CW / 2 / LW * 100}%}.k8c.l{left:${-(CW - LW) / 2 / LW * 100}%}.k8c.r{right:${-(CW - LW) / 2 / LW * 100}%}
.k8w{left:21%;width:58%;height:auto;top:calc(47% + var(--w)*.21);filter:none}
.k8wd{position:absolute;left:25%;width:52%;aspect-ratio:1;top:calc(47% + var(--w)*.27);border-radius:50%;background:#0007;box-shadow:0 0 6px 3px #0006}
.k8p{position:absolute;inset:0;visibility:hidden;overflow:hidden;background:#1a110a center 12%/cover no-repeat;border:calc(var(--w)*.035) solid #e9dcbc;outline:1px solid #6a4c22;box-shadow:0 8px 20px 4px #000a}
.k8p::before{content:"";position:absolute;inset:0;border:2px solid var(--rc);box-shadow:inset 0 0 calc(var(--w)*.14) #000a}
.k8p::after{content:"";position:absolute;left:0;right:0;bottom:0;height:52%;background:linear-gradient(transparent,#0c0906f2 88%)}
.k8p b{position:absolute;z-index:2;right:8%;bottom:5%;width:1em;font:900 calc(var(--w)*.185)/1.08 "Noto Serif JP","Hiragino Mincho ProN",serif;color:#fbf4e4;text-shadow:0 1px 3px #000,0 0 8px #000}.k8p b span{display:block}
.k8p b.en{width:auto;left:6%;right:6%;white-space:normal;font-size:max(11px,calc(var(--w)*.13));text-align:center}.k8p b.en~u{left:0;right:0;text-align:center;bottom:15%}
.k8p u{position:absolute;z-index:2;left:7%;bottom:5.4%;text-decoration:none;font:900 max(13px,calc(var(--w)*.17))/1 serif;color:var(--rc);text-shadow:0 1px 2px #000,0 0 6px #000}
.k8p em{position:absolute;z-index:2;left:6%;top:2.4%;min-width:max(20px,calc(var(--w)*.24));aspect-ratio:1;display:grid;place-items:center;border-radius:50%;font:900 max(12px,calc(var(--w)*.14))/1 serif;font-style:normal;color:#fbf4e4;background:#b83824;border:1px solid #f0cc74}
.k8desk.few .k8l.on .k8p{outline:3px solid #ffe08a}.k8l.op.r-SSR .k8p{box-shadow:0 0 0 2px #5a3a10,0 0 34px 10px #ffca5acc}.k8l.op.r-SR .k8p{box-shadow:0 0 0 2px #5a3a10,0 0 18px 4px #e8924a99}.k8l.off .k8p{filter:brightness(.42) saturate(.6)}
.k8p .pickb{position:absolute;z-index:3;left:8%;right:8%;bottom:4%;min-height:44px;display:grid;place-items:center;background:#8e2f1f;border:1px solid #e8c77a;color:#fbf4e4;font-size:16px}.k8p.pk b{bottom:calc(4% + 54px)}.k8p.pk u{bottom:calc(4% + 58px)}
.k8desk.few .k8l.op .k8t{left:0;width:100%;margin-left:0}
.k8l.op .k8p{visibility:visible}.k8l:not(.go) :is(.k8f,.k8c,.k8w,.k8wd){display:none}.k8l.op :is(.k8z,.k8b){display:none}
.k8z{top:0;height:100%;left:${-(CW - LW) / 2 / LW * 100}%;width:${CW / LW * 100}%}
.k8r{position:absolute;left:50%;top:50%;width:calc(var(--h)*1.5);height:calc(var(--h)*1.5);margin:calc(var(--h)*-.75);pointer-events:none;border-radius:50%;background:radial-gradient(circle,#ffb84877,transparent 46%),repeating-conic-gradient(from 0deg,transparent 0 7deg,#ffe49a99 11deg 12deg,transparent 16deg 24deg);-webkit-mask:radial-gradient(circle,#000 12%,transparent 62%);mask:radial-gradient(circle,#000 12%,transparent 62%)}
.k8g{position:absolute;inset:-7% -22%;pointer-events:none;border-radius:12px;background:radial-gradient(ellipse,var(--gc) 32%,transparent 70%)}
.k8b{position:absolute;inset:-9%;pointer-events:none}
.k8b i{position:absolute;left:var(--x);bottom:4%;width:4px;height:4px;border-radius:50%;background:#fff0bd;box-shadow:0 0 5px 2px #ff9a3acc;opacity:0}
.k8x{position:absolute;inset:-12% -46%;pointer-events:none;opacity:0;z-index:5;background:radial-gradient(ellipse,#fffbe8 0,var(--gc) 34%,transparent 68%)}
.toyo .k8l{z-index:1}.toyo .k8l.r-SSR{z-index:2}.k8l.r-SSR .k8t{scale:1.07}.k8l.r-SSR.op:not(.go) .k8r,.k8l.op:not(.go) .k8g{display:none}.k8desk.pre{opacity:.002}.k8desk:is(.pre,.in) :is(.k8r,.k8g,.k8b,.k8x,.k8p){display:none}.toyo .k8l.go,.toyo .k8l.tame{z-index:3}
.ty-ov.k8 .ty-foot button:not(.sec){background:linear-gradient(#a83a26,#5a1f17 55%,#43140e);border:1px solid var(--iro-kin-2,#e8c77a);box-shadow:0 0 0 2px #14120f,0 3px 12px #000c,inset 0 1px 0 #ffcfa055;color:#fff3d8;letter-spacing:.16em;font-weight:700}
@media (max-height:500px){.k8desk{--h:min(calc(100vh - 96px),calc((100vw - 60px)/var(--n)*3.2))}.k8desk.few{--h:calc(100vh - 100px)}.ty-ov.k8 h2{font-size:14px}}
@media (prefers-reduced-motion:no-preference){
.k8bg i{animation:k8fl 3.1s infinite}.k8bg i:last-child{animation-duration:4.3s;animation-delay:-1.7s}
@keyframes k8fl{0%,100%{opacity:.62}13%{opacity:.5}21%{opacity:.7}34%{opacity:.55}48%{opacity:.76}57%{opacity:.6}73%{opacity:.48}86%{opacity:.72}}
.k8desk.in .k8l{animation:k8in .5s cubic-bezier(.2,.9,.3,1) both;animation-delay:calc(var(--i)*55ms)}
@keyframes k8in{from{opacity:0;transform:translateY(-34vh) rotate(9deg) scale(1.16)}70%{opacity:1}}
.k8l.r-SR:not(.op) .k8g{animation:k8gl 2.6s ease-in-out infinite}.k8l.r-SSR:not(.op) .k8g{animation:k8gl 1.5s ease-in-out infinite}
@keyframes k8gl{50%{opacity:.45}}
.k8r{animation:k8ro 38s linear infinite}@keyframes k8ro{to{transform:rotate(360deg)}}
.k8l.r-SSR:not(.op):not(.go){animation:k8sh 2.2s linear infinite}.k8desk.in .k8l.r-SSR:not(.op){animation:k8in .5s cubic-bezier(.2,.9,.3,1) both;animation-delay:calc(var(--i)*55ms)}
@keyframes k8sh{0%,52%,100%{transform:none}56%,64%,72%,80%,88%{transform:translate(-1.2px,.6px) rotate(-.55deg)}60%,68%,76%,84%,92%{transform:translate(1.2px,-.6px) rotate(.55deg)}}
.k8l.tame{animation:k8ta .09s linear infinite!important}@keyframes k8ta{0%,100%{transform:translate(-2px,1px) rotate(-.9deg) scale(1.05)}50%{transform:translate(2px,-1px) rotate(.9deg) scale(1.05)}}
.k8b i{animation:k8em var(--d) linear var(--dl) infinite}@keyframes k8em{0%{opacity:0;transform:none}12%{opacity:1}70%{opacity:.8}100%{opacity:0;transform:translate(var(--sx),calc(var(--h)*-1.05)) scale(.4)}}
.k8l.go .k8w.l{animation:k8wl .34s cubic-bezier(.3,.1,.7,1) both}.k8l.go .k8w.r{animation:k8wr .34s cubic-bezier(.3,.1,.7,1) both}
@keyframes k8wl{25%{transform:translate(-5%,0) rotate(-5deg);opacity:1}to{transform:translate(-75%,95%) rotate(-64deg);opacity:0}}
@keyframes k8wr{25%{transform:translate(5%,0) rotate(5deg);opacity:1}to{transform:translate(75%,110%) rotate(58deg);opacity:0}}
.k8l.go .k8wd{animation:k8fo .12s both}@keyframes k8fo{to{opacity:0}}
.k8l.go .k8c.l{animation:k8cl .32s ease-in .09s both}.k8l.go .k8c.r{animation:k8cr .32s ease-in .09s both}
@keyframes k8cl{40%{transform:translate(-7%,3%) rotate(-7deg);opacity:1}to{transform:translate(-60%,55%) rotate(-40deg) scaleX(.5);opacity:0}}
@keyframes k8cr{40%{transform:translate(7%,3%) rotate(7deg);opacity:1}to{transform:translate(60%,62%) rotate(40deg) scaleX(.5);opacity:0}}
.k8l.go .k8f.r{animation:k8fr .4s cubic-bezier(.45,0,.4,1) .2s both}.k8l.go .k8f.l{animation:k8fl2 .4s cubic-bezier(.45,0,.4,1) .27s both}
@keyframes k8fr{70%{opacity:1}to{transform:rotateY(112deg);opacity:0}}@keyframes k8fl2{70%{opacity:1}to{transform:rotateY(-112deg);opacity:0}}
.k8l.go .k8p{animation:k8pi .5s cubic-bezier(.2,.8,.3,1) .22s both}@keyframes k8pi{from{filter:brightness(2.1) sepia(.8);transform:scale(.95)}to{filter:none;transform:none}}
.k8l.go .k8x{animation:k8fx .55s ease-out .3s both}@keyframes k8fx{0%{opacity:0;transform:scale(.4)}25%{opacity:var(--fo)}100%{opacity:0;transform:scale(1.5)}}
}`;
const css = () => { if (!document.getElementById('k1508-css')) { const s = document.createElement('style'); s.id = 'k1508-css'; s.textContent = CSS; document.head.appendChild(s); } };

const RC = { SSR: '#f0b430', SR: '#e07a30', R: '#8fb0d8', N: '#b9b09c' }, GC = { SSR: '#ffb648cc', SR: '#e89a4488', R: '#ffe0a033', N: '#ffe0a022' }, FO = { SSR: 1, SR: 0.8, R: 0.35, N: 0.12 };
const srcOf = async (b) => {
  try { if ((await portraits()).has(b.id)) return portraitSrc(b.id); } catch (e) { /* 次へ */ }
  try { const M = await import('../busho_portrait.js'); return (await Promise.race([M.portrait(b.name), wait(1500)])) || ''; } catch (e) { return ''; }
};
const sfx = (n, v) => import('../audio.js').then((A) => A.sfx?.(n, v)).catch(() => {});

// 書状の並び。set＝武将の列。返す node は一度だけ作り、画面を描き直しても同じ物を置き直す（紙も紋も焼き直さない）
export function createDesk(set, { name = (b) => b.name, en = false, owned = () => false } = {}) {
  css();
  const N = set.length, desk = document.createElement('div'), open = set.map(() => false); let hurry = false;
  desk.className = `k8desk pre${N <= 3 ? ' few' : ''}`; desk.style.setProperty('--n', N);
  desk.innerHTML = set.map((b, i) => {
    const r = rngOf(i * 17 + N), hi = b.rank === 'SR' || b.rank === 'SSR';
    return `<button type="button" class="k8l r-${b.rank}" data-a="card" data-i="${i}" aria-label="書状 ${i + 1}" style="--i:${i};--r:${((r() - 0.5) * (N > 3 ? 3.4 : 2)).toFixed(2)}deg;--dy:${((r() - 0.5) * (N > 3 ? 5 : 1)).toFixed(1)}%;--rc:${RC[b.rank]};--gc:${GC[b.rank]};--fo:${FO[b.rank]}">
      <span class="k8t">${b.rank === 'SSR' ? '<span class="k8r"></span>' : ''}${hi ? '<span class="k8g"></span>' : ''}<span class="k8s"></span><span class="k8p"><b${en ? ' class="en"' : ''}>${en ? esc(name(b)) : [...name(b)].map((c) => `<span>${esc(c)}</span>`).join('')}</b><u>${b.rank}</u>${owned(b) ? '' : '<em>新</em>'}</span>
      ${b.rank === 'SSR' ? `<span class="k8b">${Array.from({ length: 9 }, () => `<i style="--x:${(r() * 100).toFixed(0)}%;--sx:${((r() - 0.5) * 50).toFixed(0)}px;--d:${(1.6 + r() * 1.8).toFixed(2)}s;--dl:-${(r() * 3).toFixed(2)}s"></i>`).join('')}</span>` : ''}<span class="k8x"></span></span></button>`;
  }).join('');
  const L = [...desk.querySelectorAll('.k8l')];
  const put = (i, c, cls) => { c.className = cls; L[i].querySelector('.k8t').insertBefore(c, L[i].querySelector('.k8b') || L[i].querySelector('.k8x')); return c; };
  // 紙と紐は先に、宛名の字と紋は読めてから（字は小さく、ほぼ待たない）
  const ready = (async () => {
    await Promise.race([font(), wait(900)]);
    const A = await import('../bushou_card_art.js').catch(() => null);
    for (let i = 0; i < N; i++) {
      const b = set[i]; await wait(0);   // 一通ずつ息を継ぐ
      const f = faceOf(b.rank, i); put(i, half(f, true, SEAM), 'k8f l'); put(i, half(f, false, SEAM), 'k8f r');
      const c = cordOf(b.rank); put(i, half(c, true, 0.5), 'k8c l'); put(i, half(c, false, 0.5), 'k8c r');
      const wd = document.createElement('span'); wd.className = 'k8wd'; L[i].querySelector('.k8t').insertBefore(wd, L[i].querySelector('.k8b') || L[i].querySelector('.k8x'));
      let mon = cv(128, 128); try { if (!A || !A.drawCardMon(mon, b.name)) mon = null; } catch (e) { mon = null; }
      const s = sealOf(b.rank, mon, i); put(i, crack(s, true), 'k8w l'); put(i, crack(s, false), 'k8w r');
      // 置いてある間は、紙・紐・蝋を一枚にまとめた絵だけを出す（層を減らして軽く）。割れる所からだけ部品に替わる
      const z = cv(CW, LH), g = z.getContext('2d'), ox = (CW - LW) / 2, sy = LH * 0.47 + LW * 0.21, sw = LW * 0.58;
      g.drawImage(f, ox, 0); g.drawImage(c, 0, LH * 0.47); g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 12; g.shadowOffsetY = 7; g.shadowOffsetX = 3; g.drawImage(s, ox + LW * 0.21, sy, sw, sw); g.restore(); put(i, z, 'k8z');
    }
    // 焼き終えて一度描いてから、舞い落ちる動きを始める（動きの途中で焼かない＝カクつかせない）
    //   コマが続けて三つ軽くなるまで待つ（長くても0.9秒）
    await new Promise((r) => { const t = setTimeout(r, 900); let p = performance.now(), ok = 0; const g = () => { const n = performance.now(); ok = n - p < 30 ? ok + 1 : 0; p = n; if (ok >= 3) { clearTimeout(t); r(); } else requestAnimationFrame(g); }; requestAnimationFrame(g); });
    desk.classList.replace('pre', 'in'); sfx('step', 0.25); setTimeout(() => desk.classList.remove('in'), 560 + N * 55);
  })();
  set.forEach((b, i) => { srcOf(b).then((s) => { if (!s) return; const im = new Image(); im.src = s; (im.decode ? im.decode() : Promise.resolve()).catch(() => {}).then(() => { L[i].querySelector('.k8p').style.backgroundImage = `url("${s}")`; }); }); });
  const one = async (i) => {
    if (open[i]) return; open[i] = true; const el = L[i], rk = set[i].rank; await ready;
    if (still()) { el.classList.add('op'); return; }
    if (rk === 'SSR' && !hurry) { el.classList.add('tame'); sfx('heart', 0.7); await wait(420); el.classList.remove('tame'); }   // SSR：開く前の溜め
    sfx('crack', rk === 'SSR' ? 0.6 : 0.35); if (rk === 'SSR' || rk === 'SR') setTimeout(() => sfx('otaiko', rk === 'SSR' ? 0.9 : 0.55), 230);
    el.classList.add('go', 'op'); await wait(720); el.classList.remove('go');
  };
  return {
    node: desk, open: one, isOpen: (i) => open[i],
    // 一括開封：左から順に。SSR の前では一息ためる。途中で画面を押すと残りを一度に
    async all() {
      const h = () => { hurry = true; }; const root = desk.closest('.ty-ov') || desk; await ready; root.addEventListener('pointerdown', h);
      const ps = []; for (let i = 0; i < N; i++) { if (open[i]) continue; const p = one(i); ps.push(p); if (hurry) continue; await wait(set[i].rank === 'SSR' ? 900 : set[i].rank === 'SR' ? 240 : 150); }
      await Promise.all(ps); root.removeEventListener('pointerdown', h);
    },
    // 選んだ印・選べる釦を札に写す
    sync({ opened, sel = () => false, dim = () => false, pick = () => false }) {
      set.forEach((b, i) => {
        const el = L[i], o = opened[i]; if (o) open[i] = true; el.classList.toggle('op', o); el.classList.toggle('on', o && sel(i)); el.classList.toggle('off', o && dim(i));
        el.setAttribute('aria-label', o ? `${b.rank} ${name(b)}${sel(i) ? '（選んだ）' : ''}` : `書状 ${i + 1}`); if (o) el.setAttribute('aria-pressed', String(!!sel(i)));
        const p = el.querySelector('.k8p'), pb = p.querySelector('.pickb'), want = o && pick(i); p.classList.toggle('pk', !!want);
        if (want && !pb) p.insertAdjacentHTML('beforeend', `<span class="pickb" role="button" data-a="pick" data-i="${i}">登用する</span>`); else if (!want && pb) pb.remove();
      });
    },
    // 広間を画面の一番後ろに敷く
    lay(ov) {
      const h = hallNow(aspect()), bg = document.createElement('div'); bg.className = 'k8bg'; bg.setAttribute('aria-hidden', 'true'); bg.appendChild(h.node);
      for (const [x, y] of h.spots) { const l = document.createElement('i'); l.style.cssText = `left:${x}%;top:${y}%`; bg.appendChild(l); }
      ov.prepend(bg);
    },
  };
}
