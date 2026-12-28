// 12/26 一本の道（曲がり角の列）を順にたどって、金の▼が指す点を一つ返す（michi_via.js の viaGoal の pick）。八王子と伏見で使う
import { clearLine } from './michi_via.js';
const OFF = 20;      // 道からこれより離れた本人・行き先は、今まで通り真っすぐ指す
const REACH = 2.5;   // この内まで来た角は、次の角が通れれば次へ
const BEND = 2;      // 道の曲がりがこれより浅い所は、先の角を指す
const at = { s: 0, d: 0 };
function project(path, x, z) {
  at.d = Infinity;
  for (let i = 0; i < path.length - 1; i++) {
    const ax = path[i][0], az = path[i][1], dx = path[i + 1][0] - ax, dz = path[i + 1][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < at.d) { at.d = d; at.s = i + t; }
  }
  return at;
}
function offLine(px, pz, qx, qz, v) {
  const dx = qx - px, dz = qz - pz, t = Math.max(0, Math.min(1, ((v[0] - px) * dx + (v[1] - pz) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(v[0] - px - dx * t, v[1] - pz - dz * t);
}
// viaGoal の pick：道の順に、本人の先の角を一つ返す。要らなければ null。clear は試しで差し替えられる
export function routePick(path, clear = null) {
  const out = { x: 0, z: 0 }, A = { x: 0, z: 0 }, W = { x: 0, z: 0 };
  return (rt, p, aim) => {
    const see = clear || ((a, b, short) => clearLine(rt.army, rt.player.u, a, b, short));
    // 角の際（REACH 内）の見通し：左右の筋は本人の所では 0 で、先で ±0.45m に開く。塀の脇に立つと平行な三本は立った所で塀に触れて▼が角に居座り、
    //   真ん中の一本だけだと塀の端をかすめる先を指して体が引っ掛かる
    const wall = (a, b) => rt.army.wallBetween(a, -1, b) || !!(rt.army.solids?.length && rt.army.solidCrossed(rt.player.u, a.x, a.z, b.x, b.z));
    const near = clear ? () => false : (a, b) => {
      const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, sx = -dz / L * 0.45, sz = dx / L * 0.45;
      for (let i = -1; i <= 1; i++) { W.x = b.x + sx * i; W.z = b.z + sz * i; if (wall(a, W)) return false; }
      // 塀の端をかすめる筋は体が引っ掛かる：先の道を体の当たり（solidAt）でも見る。立った所の 0.3m は飛ばす
      if (rt.army.solidAt) for (let d = 0.3; d < L; d += 0.25) if (rt.army.solidAt(rt.player.u, a.x + dx * d / L, a.z + dz * d / L)) return false;
      return true;
    };
    const to = (i) => { A.x = path[i][0]; A.z = path[i][1]; return A; };
    const give = (i) => { out.x = path[i][0]; out.z = path[i][1]; return out; };
    const P = project(path, p.x, p.z), ps = P.s, pd = P.d, Q = project(path, aim.x, aim.z), as = Q.s;
    if (pd > OFF || Q.d > OFF) return null;
    const dir = as >= ps ? 1 : -1;
    let first = dir > 0 ? Math.floor(ps) + 1 : Math.ceil(ps) - 1;
    const last = dir > 0 ? Math.floor(as) : Math.ceil(as);
    const has = (i) => (dir > 0 ? i <= last : i >= last);
    while (has(first) && Math.hypot(path[first][0] - p.x, path[first][1] - p.z) < REACH && (has(first + dir) ? see(p, to(first + dir), 0) || near(p, to(first + dir)) : see(p, aim, 1.2))) first += dir;
    // 本人がもう先の角の際に居る（塀の脇を回り込んだ）なら、後ろの角へ戻さない
    while (has(first) && has(first + dir) && Math.hypot(path[first + dir][0] - p.x, path[first + dir][1] - p.z) < REACH && near(p, to(first + dir))) first += dir;
    if (!has(first)) return null;   // 間に角が無い：行き先を指す
    // 角の際に居て次の角が塀の陰：次の角への道の途中の、見える一番先の点を指す（角に居座らない）
    if (Math.hypot(path[first][0] - p.x, path[first][1] - p.z) < REACH) {
      const e = has(first + dir) ? path[first + dir] : null, nx = e ? e[0] : aim.x, nz = e ? e[1] : aim.z;
      const dx = nx - path[first][0], dz = nz - path[first][1], L = Math.hypot(dx, dz);
      for (const min of [REACH, 1.2]) for (let k = Math.min(5, L); k >= 0; k -= 0.5) {
        A.x = path[first][0] + dx / L * k; A.z = path[first][1] + dz / L * k;
        if (Math.hypot(A.x - p.x, A.z - p.z) >= min && near(p, A)) { out.x = A.x; out.z = A.z; return out; }
      }
    }
    // 先の角ほど良い（間の角が直線の近くにある間だけ）
    let best = null;
    for (let i = first; has(i); i += dir) {
      let straight = true;
      for (let j = first; j !== i && straight; j += dir) if (offLine(p.x, p.z, path[i][0], path[i][1], path[j]) > BEND) straight = false;
      if (straight && see(p, to(i), 0)) best = i;
    }
    let straight = true;
    for (let j = first; has(j) && straight; j += dir) if (offLine(p.x, p.z, aim.x, aim.z, path[j]) > BEND) straight = false;
    if (straight && see(p, aim, 1.2)) return null;
    if (best !== null) return give(best);
    // 角を越えたばかり（前の角が REACH 内）なら、塀の脇でも戻さない
    const prev = first - dir;
    if (prev >= 0 && prev < path.length && Math.hypot(path[prev][0] - p.x, path[prev][1] - p.z) < REACH && near(p, to(first))) return give(first);
    // 先の角へ真っすぐ行けない（柵の内の隅など）：道を戻って、真っすぐ行ける一番近い角
    for (let i = first - dir; i >= 0 && i < path.length; i -= dir) if (Math.hypot(path[i][0] - p.x, path[i][1] - p.z) >= REACH && see(p, to(i), 0)) return give(i);
    return give(first);
  };
}
