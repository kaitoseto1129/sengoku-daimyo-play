// 行き先が柵・塀の向こうの時、印と矢印を通れる口（曲輪の切れ目・門）へ出す（k07 佐和山の viaGate と同じ手を、縄張りから口を拾う形に）。
//   使い方：縄張り（castles/<城>.js）に pinVia: true（light_castle.js の withCastle が def.castlePlan に置き、mission_pin_target.js の target が通す）。
//   本人から行き先へのまっすぐの線が柵に当たる時だけ、口（と曲輪の角の外）を辿る一番短い道を引き、その一つ目の点を指す。当たらなくなれば元の行き先のまま。
//   道が引けなければ元の行き先。行き先の点だけを差し替え、段の判定は戦の側の場所のまま。
const PASS = 3.5;   // 口の真ん中からこの内へ来たら、次の点が見えれば次を指す
const TURN = 1.2;   // 角の外の点は、すぐそばまで寄ってから次へ（早いと塀の端に引っかかる）
const AGAIN = 0.3;  // 道を引き直す間隔（秒）
const OUT = 3;      // 曲輪の角を回る点：角から外へ（塀を回り込む道。塀と逆茂木の間を通る）
const state = new WeakMap();

// 道の点：縄張りの口（虎口と gapAt。1m 内の重なりは一つ）と、曲輪の角の外（歩ける所だけ）
function points(plan, world) {
  const out = [];
  const add = (x, z, pass) => { if (!out.some((q) => Math.hypot(q.x - x, q.z - z) < 1) && (!world?.walkable || world.walkable(x, z))) out.push({ x, z, y: 0, pass }); };
  for (const g of plan.koguchi || []) if (g.at) add(g.at[0], g.at[1], PASS);
  for (const k of plan.kuruwa || []) if (k.gapAt) for (const g of (Array.isArray(k.gapAt[0]) ? k.gapAt : [k.gapAt])) add(g[0], g[1], PASS);
  for (const k of plan.kuruwa || []) {
    const P = k.poly || [];
    const cx = P.reduce((t, p) => t + p[0], 0) / P.length, cz = P.reduce((t, p) => t + p[1], 0) / P.length;
    for (const [x, z] of P) { const d = Math.hypot(x - cx, z - cz) || 1; add(x + (x - cx) / d * OUT, z + (z - cz) / d * OUT, TURN); }
  }
  return out;
}
function init(rt) {
  const nodes = points(rt.def.castlePlan, rt.world);
  const n = nodes.length + 2;
  return { nodes, dist: new Float64Array(n), next: new Int16Array(n), done: new Uint8Array(n), at: -1, x: 0, z: 0, via: null, out: {} };
}
// 行き先（番号 n+1）から本人（番号 n）へ向けて引き、本人の次の点を返す
function route(army, S, me, goal) {
  const N = S.nodes, n = N.length, ME = n, GOAL = n + 1, { dist, next, done } = S;
  const pt = (i) => (i === ME ? me : i === GOAL ? goal : N[i]);
  dist.fill(Infinity); done.fill(0); next.fill(-1); dist[GOAL] = 0;
  for (;;) {
    let i = -1;
    for (let k = 0; k < n + 2; k++) if (!done[k] && dist[k] < Infinity && (i < 0 || dist[k] < dist[i])) i = k;
    if (i < 0 || i === ME) break;
    done[i] = 1;
    const b = pt(i);
    for (let k = 0; k <= n; k++) {
      if (done[k]) continue;
      const a = pt(k), d = dist[i] + Math.hypot(a.x - b.x, a.z - b.z);
      if (d >= dist[k] || army.wallBetween(a, -1, b)) continue;
      dist[k] = d; next[k] = i;
    }
  }
  let j = next[ME];
  if (j >= 0 && j !== GOAL && Math.hypot(N[j].x - me.x, N[j].z - me.z) < N[j].pass && !army.wallBetween(me, -1, pt(next[j]))) j = next[j];
  return j >= 0 && j !== GOAL ? N[j] : null;
}
export function wallPinVia(rt, p) {
  const me = rt.player?.u?.pos, army = rt.army;
  if (!p || !me || !army?.wallBetween || !rt.def.castlePlan || p === rt.userDest || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return p;
  let S = state.get(rt);
  if (!S) state.set(rt, S = init(rt));
  const now = rt.t || 0;
  if (now < S.at || now - S.at >= AGAIN || Math.hypot(p.x - S.x, p.z - S.z) > 4) {
    S.at = now; S.x = p.x; S.z = p.z;
    S.via = army.wallBetween(me, -1, p) ? route(army, S, me, p) : null;
  }
  if (!S.via) return p;
  const o = S.out;
  for (const k in o) delete o[k];
  Object.assign(o, p);
  o.x = S.via.x; o.z = S.via.z; o.y = undefined; o.r = 1.5;
  o.unit = null; o.enemy = false; o.waiting = false; o.arrived = false; o.area = false; o.doorFrame = null; o.route = true;
  return o;
}
