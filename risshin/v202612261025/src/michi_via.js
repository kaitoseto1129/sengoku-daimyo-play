// 12/25 michi2：金の▼（直線で指す）が扉・柵・塀・建物の向こうを指す時に、途中の曲がり角を一つ指す（諏訪原・小谷・大岩山）。
//   変えるのは案内の点だけ。行き先・段の進み・到着の判定・兵の動きは変えない。?michi2=0 で前
export const MICHI2 = !(typeof location !== 'undefined' && /[?&]michi2=0(&|$)/.test(location.search));
const hyp = (x, z) => Math.sqrt(x * x + z * z);

// 本人の体の幅（左右 0.45m の三本）で a→b が塀・柵・建物に掛からないか。short＝行き先の手前は見ない長さ（塀際に立つ相手・門そのもの）
const A = { x: 0, z: 0 }, B = { x: 0, z: 0 };
export function clearLine(army, u, a, b, short = 0) {
  const dx = b.x - a.x, dz = b.z - a.z, L = hyp(dx, dz);
  if (L <= short + 0.05) return true;
  const k = (L - short) / L, sx = -dz / L * 0.45, sz = dx / L * 0.45;
  for (let i = -1; i <= 1; i++) {
    A.x = a.x + sx * i; A.z = a.z + sz * i; B.x = a.x + dx * k + sx * i; B.z = a.z + dz * k + sz * i;
    if (army.wallBetween(A, -1, B) || army.solids?.length && army.solidCrossed(u, A.x, A.z, B.x, B.z)) return false;
  }
  return true;
}

// 曲がり角の網：行き先から逆にたどり、本人から真っすぐ行ける角のうち行き先まで一番短い物の番号を返す。道が無ければ -1。
//   角どうしの見通しは覚えて使う（sig＝立っている塀と門の数。変わった時だけ測り直す）。入れ物は使い回す
export function viaState(n) { return { n, edge: new Int8Array(n * n), d: new Float64Array(n), done: new Uint8Array(n), P: { x: 0, z: 0 }, Q: { x: 0, z: 0 }, sig: null, last: -1 }; }
export function viaNode(S, nodes, p, aim, clear, sig = 0, short = 0) {
  const n = S.n, d = S.d, P = S.P, Q = S.Q;
  if (S.sig !== sig) { S.sig = sig; S.edge.fill(0); S.last = -1; }
  const at = (o, i) => { o.x = nodes[i][0]; o.z = nodes[i][1]; return o; };
  for (let i = 0; i < n; i++) { S.done[i] = 0; d[i] = clear(at(P, i), aim, short) ? hyp(aim.x - P.x, aim.z - P.z) : Infinity; }
  for (;;) {
    let i = -1;
    for (let j = 0; j < n; j++) if (!S.done[j] && d[j] < Infinity && (i < 0 || d[j] < d[i])) i = j;
    if (i < 0) break;
    S.done[i] = 1;
    for (let j = 0; j < n; j++) {
      if (S.done[j]) continue;
      const c = d[i] + hyp(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]);
      if (c >= d[j]) continue;
      let e = S.edge[j * n + i];   // 見通しは歩く向き（遠い角 j → 行き先に近い角 i）で見る。段の上り下りは向きで違う
      if (!e) e = S.edge[j * n + i] = clear(at(P, j), at(Q, i), 0) ? 1 : -1;
      if (e > 0) d[j] = c;
    }
  }
  const total = (j) => { const r = hyp(nodes[j][0] - p.x, nodes[j][1] - p.z); return r < 0.5 ? Infinity : r + d[j]; };
  for (let j = 0; j < n; j++) S.done[j] = 0;
  let best = -1;
  for (;;) {
    let i = -1, v = Infinity;
    for (let j = 0; j < n; j++) if (!S.done[j]) { const t = total(j); if (t < v) { v = t; i = j; } }
    if (i < 0) break;
    S.done[i] = 1;
    if (clear(p, at(P, i), 0)) { best = i; break; }
  }
  // 角の間で印が行ったり来たりしないよう、今の角がまだ通れて遠回りが 3m 以内なら替えない
  const k = S.last;
  if (k >= 0 && k !== best && best >= 0 && total(k) < total(best) + 3 && clear(p, at(P, k), 0)) return k;
  return (S.last = best);
}

// ▼の途中の点（戦の def.goalSignVia から呼ぶ）。pick(rt, p, aim) が {x,z} を返せばそこを指し、null なら行き先のまま。0.4秒ごとに選び直す
export function viaGoal(rt, aim, pick) {
  if (!MICHI2 || !aim || aim.hideAfterArrival || !Number.isFinite(aim.x) || !Number.isFinite(aim.z)) return null;
  const u = rt.player?.u;
  if (!u?.alive) return null;
  const p = u.pos, S = rt._michi || (rt._michi = { t: -1e9, x: 0, z: 0, ax: 0, az: 0, on: false, pin: { x: 0, z: 0, via: true, route: true, hideDistance: 0, label: '' } });
  if (Math.abs(rt.t - S.t) < 0.4 && hyp(p.x - S.x, p.z - S.z) < 1 && hyp(aim.x - S.ax, aim.z - S.az) < 2) return S.on ? S.pin : null;
  S.t = rt.t; S.x = p.x; S.z = p.z; S.ax = aim.x; S.az = aim.z;
  // 行き先の輪の内に居る時は口へ戻さない
  const q = hyp(aim.x - p.x, aim.z - p.z) < 2 ? null : pick(rt, p, aim);
  S.on = !!q;
  if (q) { S.pin.x = q.x; S.pin.z = q.z; }
  return q ? S.pin : null;
}

// 曲がり角の網を持つ戦の pick：真っすぐ行ければ null。塀と門の数が変わったら角の見通しを測り直す
export function graphPick(nodes) {
  const states = new WeakMap(), out = { x: 0, z: 0 };
  let army = null, u = null;
  const clear = (a, b, short) => clearLine(army, u, a, b, short);
  return (rt, p, aim) => {
    army = rt.army; u = rt.player.u;
    if (clear(p, aim, 1.2)) return null;
    let S = states.get(rt);
    if (!S) states.set(rt, S = viaState(nodes.length));
    let sig = 0;
    for (const s of army.structs) if (s.alive && !s.opened) sig++;
    const i = viaNode(S, nodes, p, aim, clear, sig, 1.2);
    if (i < 0) return null;
    out.x = nodes[i][0]; out.z = nodes[i][1];
    return out;
  };
}
