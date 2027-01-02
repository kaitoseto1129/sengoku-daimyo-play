// 12/26 八王子の継ぎ足しの新手（b_t11_hachioji.js keepFoes）の出る所選び。画の内の 12〜14m に組が急に立っていた（tameshi_1226_l #2）。
//   ここは式だけ（three を読まない）：候補の並びと、地面の起伏の陰の見立て。画面の枠と霧は呼ぶ側（spawn_sight.js の inFrameSpot。建物の陰は数えない）。
// 候補は本人の先（段の行き先の方 ±40度）だけ。横・後ろからは出さない（kaito 11/3「敵が横や後ろから湧くのはおかしい」・battle.js guardSpawn と同じ決まり）。
//   近い所から霧の奥まで。どこも隠れない時は、大手の道を行き先の方へ先に行った点（木戸・塀の向こうから道どおりに歩いて来る）
const ANG = [0, 0.35, -0.35, 0.7, -0.7];
const RAD = [30, 24, 18, 38, 46, 56, 66, 78, 90];
export const NEAR_MIN = 16;   // これより近くには立てない
export function pickSpot(P, d0, first, ok, hidden, path = null, to = null) {
  for (const r0 of RAD) {
    const r = r0 === 30 ? Math.min(30, Math.max(NEAR_MIN, first)) : r0;
    for (const da of ANG) {
      const x = P.x + Math.sin(d0 + da) * r, z = P.z + Math.cos(d0 + da) * r;
      if (ok(x, z) && hidden(x, z)) return { x, z, way: false };
    }
  }
  return path && to ? alongPath(path, P, to, hidden) : null;
}
// 道の上の位置（点の番 + 端数）
function sOn(path, x, z) {
  let best = Infinity, s = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const ax = path[i][0], az = path[i][1], dx = path[i + 1][0] - ax, dz = path[i + 1][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; s = i + t; }
  }
  return s;
}
// 本人の所から行き先の方へ、道を 16〜110m 先へたどって、隠れている最初の点
export function alongPath(path, P, to, hidden) {
  let s = sOn(path, P.x, P.z);
  const e = sOn(path, to.x, to.z), dir = e >= s ? 1 : -1;
  let x = P.x, z = P.z, run = 0, next = 16;
  for (let i = dir > 0 ? Math.floor(s) + 1 : Math.ceil(s) - 1; i >= 0 && i < path.length && run < 110; i += dir) {
    const dx = path[i][0] - x, dz = path[i][1] - z, L = Math.hypot(dx, dz);
    for (; next <= run + L && next <= 110; next += 4) {
      const t = (next - run) / L, qx = x + dx * t, qz = z + dz * t;
      if (hidden(qx, qz)) return { x: qx, z: qz, way: true };
    }
    run += L; x = path[i][0]; z = path[i][1];
  }
  return null;
}
// from（目）から (x, y, z) への線が、途中の地面に遮られるか
export function terrainHides(heightAt, from, x, y, z) {
  const dx = x - from.x, dy = y - from.y, dz = z - from.z, L = Math.sqrt(dx * dx + dz * dz), n = Math.ceil(L);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (heightAt(from.x + dx * t, from.z + dz * t) > from.y + dy * t + 0.2) return true;
  }
  return false;
}
// 組の広がり（横5人・12人）の真ん中と四方
export const FOOT = [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]];
