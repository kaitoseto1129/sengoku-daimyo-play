// 忍城の畦道（浅瀬の土手：佐間口の門 → 浅瀬の手前 → 堤の区の際）の足場。
// 12/25 K1325 試し遊び #1：開城の段と続きの段で道が水の上の切れ切れの草の板になり、本人も兵も約 1m 沈んだ。
//   訳：土手の天端が「一面の湖の水位の 0.35m 下」（-0.95＝開城の段の水面と同じ高さ）で、そこに地面の細かなうねり（±0.35m）が乗り、
//   しかも地面の升目は 4m なのに天端の半幅は 3m で、斜めの道では角の点の多くが沼の底へ落ちていた（板の切れ目）。
//   直し：道（半幅 MICHI_W）が通る描きの三角形の角の点を、残らず天端 MICHI_TOP へ上げる（升目の角そのものを決めるので切れ目が出ない）。
//   斬り合いの場（城の外の柵・佐間口の門の前）も水の中だったので、そこだけ踏み場を広げる。
//   点の数・描く回数は変えない。沼も水面もそのまま（史実の忍城は沼の城）。?k1225om=0 で前
export const MICHI_LINE = [[-72, -84], [-30, -34], [-8, -8]];   // b_t10_oshi.js の GATE・FORD・KU-8 と同じ
export const MICHI_W = 2.5;      // 隊（二列）が通る半幅
export const MICHI_TOP = -0.3;   // 天端。いちばん高い水位（一面の湖 -0.6）より 0.3m 上

// 浅瀬の手前から門へ向かう線の上の、手前から d m の点
const onRoad = (d) => {
  const [g, f] = MICHI_LINE, L = Math.hypot(g[0] - f[0], g[1] - f[1]);
  return [f[0] + (g[0] - f[0]) / L * d, f[1] + (g[1] - f[1]) / L * d];
};
// 足場の一覧 [端, 端, 半幅]：道と、斬り合いになる二つの踏み場
export const MICHI_PARTS = [
  [MICHI_LINE[0], MICHI_LINE[1], MICHI_W], [MICHI_LINE[1], MICHI_LINE[2], MICHI_W],
  [onRoad(14), onRoad(29), 11],                 // 城の外の柵（浅瀬の手前から 22m・柵は左右 7m・脇へ回って斬り合う所まで：t10_oshi/chikara.js）
  [onRoad(42), MICHI_LINE[0], 9],               // 佐間口の門の前（開城の列・名代・続きの段の斬り合い。門から 23m まで）
];

function segD(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
}
// 足場の縁からの距離（内側は 0 以下）
export function michiOut(x, z, parts = MICHI_PARTS) {
  let d = Infinity;
  for (const [a, b, w] of parts) d = Math.min(d, segD(x, z, a, b) - w);
  return d;
}

// half・step は地面の格子（world.js：格子の点は -half + i*step、升は b–c の斜めで二つの三角に割る）
export function makeMichi(half, step, parts = MICHI_PARTS) {
  const n = Math.round(half * 2 / step) + 1, verts = new Set();
  const mark = (i, j) => verts.add(j * n + i);
  const at = (x, z) => {
    const fx = (x + half) / step, fz = (z + half) / step, i = Math.floor(fx), j = Math.floor(fz);
    if (fx - i + (fz - j) <= 1) mark(i, j); else mark(i + 1, j + 1);
    mark(i + 1, j); mark(i, j + 1);
  };
  for (const [a, b, w] of parts) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;
    for (let t = 0; t <= L + 0.2; t += 0.25) for (let o = -w; o <= w; o += 0.25) at(a[0] + ux * t - uz * o, a[1] + uz * t + ux * o);
  }
  // 足場か（格子の点なら印を付けた点、それ以外は半幅の内）
  const on = (x, z) => {
    const fx = (x + half) / step, fz = (z + half) / step, i = Math.round(fx), j = Math.round(fz);
    if (Math.abs(fx - i) < 1e-6 && Math.abs(fz - j) < 1e-6) return verts.has(j * n + i);
    return michiOut(x, z, parts) <= 0;
  };
  return { on, lift: (x, z, h) => (h < MICHI_TOP && on(x, z) ? MICHI_TOP : h) };
}
