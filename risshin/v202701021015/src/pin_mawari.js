// K1756-65・66（紙 docs/specs/k1756_tsumi_a_1229.md）：印の通りに歩いているのに塀・幕・囲い・崖に当たって進めない人へ、通れる道の次の角を指す（全戦の一か所。mission_pin_target.js の target が通す）。
//   戦ごとの回り道（fortWay・ariHouseDetour・routeSignPoint など）が書かれていない所で、印が障害物の向こうをまっすぐ指したまま、人だけが詰んでいた
//   （長島の始めの堤 500 秒・野田福島の井楼の板囲い 370 秒。自動の遊び手は自分の回り道を持つので勝ち、数に出なかった）。
//   ・働くのは、移動の操作を続けて三秒 印へ近づけない時だけ（ふだんは距離を一つ引くだけ）。道は一コマに少しずつ探す（引っかからせない）
//   ・人は動かさない・段の判定にも触らない・字や印を足さない。印の点だけを替える。道が無ければ元の印のまま
//   ・同じ任務で印が二つの所を行ったり来たりする時（有岡の本丸の口：一秒に三度）は、着くか八秒たつまで片方に決める
//   ?k1756mw=0 で前
import { groundAt } from './floors.js';
import { onBattleExit } from './f63_leak.js';
export const MAWARI = typeof location === 'undefined' || !/[?&]k1756mw=0(&|$)/.test(location.search);
const K2003MW = typeof location === 'undefined' || !/[?&]k2003mw=0(&|$)/.test(location.search);
// 01/01 iMac JPjoy 六十七本目（K2003 の墨俣＝柵の在る戦の残り）：引いた道で六秒 進めず道を捨てた後、次の道を探し終えるまでの一〜数コマだけ元の印（墨俣の運びの段では 60m 先の外周の隅）へ戻り、
//   すぐ足もとの次の角へ返る「行って戻る跳ね」が八秒ごとに出た（墨俣 321 秒で五度＝替わり 44 回のうち 10 回）。探している間（二秒まで）は前の角を指したままにする。道が無い・まっすぐ歩ける・行き先が替わった時はすぐ元の印。?k0101mk=0 で前
const K0101MK = typeof location === 'undefined' || !/[?&]k0101mk=0(&|$)/.test(location.search);
const WAIT = 3, SPAN = 60, PER = 90, MAX = 9000;   // 近づけない秒・探す広さ（m）・一コマに開く升・升の上限
const fresh = () => ({ rt: null, t: 0, x: 0, z: 0, d: 0, stuck: 0, find: null, path: null, k: 0, noT: -99, best: 0, bestT: 0, keep: 0 });
let S = fresh();
const Y = { rt: null, t: 0, a: null, b: null, n: 0, n0: 0, hold: null, holdT: 0 };
const out = {}, yout = {}, A = { x: 0, z: 0 }, B = { x: 0, z: 0 };
onBattleExit(() => { BAD.length = 0; S = fresh(); Y.rt = null; Y.a = Y.b = Y.hold = null; for (const k in out) delete out[k]; for (const k in yout) delete yout[k]; });

// 道を引いたのに体が進めなかった所（道探しに見えない物・人だかり）。四十秒は避けて引き直す（大河内の兵糧の荷の手前 (4,-19) で同じ道を引き直し続けた）
const BAD = [];
const badAt = (rt, me, q) => { const L = Math.hypot(q.x - me.x, q.z - me.z) || 1, k = Math.min(1.2, L); BAD.push({ x: me.x + (q.x - me.x) / L * k, z: me.z + (q.z - me.z) / L * k, t: (rt.t || 0) + 40 }); if (BAD.length > 8) BAD.shift(); };
// 一歩（〜1.5m）通れるか：斜面・建物・柵を、本人の歩きと同じ物で見る。通れた先の高さを返す（通れなければ null）
function step(rt, ax, az, ay, bx, bz, half = 0.5) {
  const P = rt.player, u = P.u, army = rt.army, W = rt.world;
  for (let i = 0; i < BAD.length; i++) if (Math.hypot(BAD[i].x - bx, BAD[i].z - bz) < 0.9) return null;
  if (W.walkable && !W.walkable(bx, bz, ay)) return null;
  const y = groundAt(W, bx, bz, ay);
  if (Math.abs(y - ay) > 1.6 || P.canStep && !P.canStep(ax, az, bx, bz, ay)) return null;
  const L = Math.hypot(bx - ax, bz - az) || 1;
  if (army.solids?.length) for (let i = 1, n = Math.ceil(L / 0.35); i <= n; i++) if (army.solidBlocked(u, ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return null;   // 薄い板（長島の堤の塀）を升の間で跨がない
  const ox = (bz - az) / L * half, oz = (ax - bx) / L * half;   // 体の幅の両側
  for (let s = -1; s <= 1; s += 2) { A.x = ax + ox * s; A.z = az + oz * s; B.x = bx + ox * s; B.z = bz + oz * s; if (army.wallBetween(A, -1, B)) return null; }
  return y;
}
// まっすぐ歩けるか（0.7m ごと）
function clear(rt, ax, az, ay, bx, bz) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 0.7) || 1; let y = ay, x = ax, z = az;
  for (let i = 1; i <= n; i++) { const nx = ax + (bx - ax) * i / n, nz = az + (bz - az) * i / n, ny = step(rt, x, z, y, nx, nz); if (ny == null) return false; x = nx; z = nz; y = ny; }
  return true;
}
// 段の「残り」の寄せ（b_depth.js task89More）の出所：場から元の向きに一番近く、本人までまっすぐ歩いて来られる所。無ければ null（川・堀の向こうから出すと来られず、務めが永久に満ちない）
export function reachFrom(rt, at, a0) {
  const p = rt.player.u.pos;
  if (!rt.army?.wallBetween) return null;
  for (const r of [50, 40, 30]) for (let i = 0; i < 16; i++) {
    const a = a0 + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 8, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r;
    if (Math.hypot(x - p.x, z - p.z) < 24) continue;
    if (clear(rt, p.x, p.z, p.y, x, z)) return { x, z };
  }
  return null;
}
// 1m の升の A*（二分の山）。本人から行き先へ。何コマかに分けて進める
function begin(rt, gx, gz, r) {
  for (let i = BAD.length - 1; i >= 0; i--) if (BAD[i].t < (rt.t || 0)) BAD.splice(i, 1);
  const p = rt.player.u.pos, F = { ox: p.x, oz: p.z, gx, gz, d0: Math.hypot(gx - p.x, gz - p.z), r: Math.max(1.5, Math.min(r || 2, 4)), heap: [], node: new Map(), n: 0 };
  const s = { i: 0, j: 0, y: p.y, g: 0, f: Math.hypot(gx - p.x, gz - p.z), from: null, done: false };
  F.node.set(0, s); F.heap.push(s); return F;
}
function push(h, n) { let i = h.length; h.push(n); while (i) { const q = (i - 1) >> 1; if (h[q].f <= n.f) break; h[i] = h[q]; i = q; } h[i] = n; }
function pop(h) { const top = h[0], n = h.pop(); if (h.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= h.length) break; if (c + 1 < h.length && h[c + 1].f < h[c].f) c++; if (h[c].f >= n.f) break; h[i] = h[c]; i = c; } h[i] = n; } return top; }
// 返り：undefined＝まだ・null＝道が無い・[点]＝道
const wayTo = (F, a) => { const way = []; for (let q = a; q; q = q.from) way.push({ x: F.ox + q.i, z: F.oz + q.j, y: q.y }); return way.reverse(); };
function search(rt, F) {
  for (let c = 0; c < PER; c++) {
    if (!F.heap.length || F.n > MAX) return F.near && F.nearH < F.d0 - 3 ? wayTo(F, F.near) : null;   // 行き先そのものに着けない（深みの中・塀の内）時は、着ける中で一番近い所まで（野田福島の深みの柵 (48,-27) で六百秒）
    const a = pop(F.heap); if (a.done) { c--; continue; } a.done = true; F.n++;
    const ax = F.ox + a.i, az = F.oz + a.j;
    const h = Math.hypot(ax - F.gx, az - F.gz);   // 遠い行き先（五十 m より先）は、二十五 m 近づける所までの道
    if (h <= F.r || F.d0 > 50 && h < F.d0 - 25) return wayTo(F, a);
    if (!(h >= F.nearH)) { F.nearH = h; F.near = a; }
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const i = a.i + di, j = a.j + dj; if (Math.abs(i) > SPAN || Math.abs(j) > SPAN) continue;
      const key = (i + 512) * 1024 + j + 512 - (512 * 1024 + 512), g = a.g + (di && dj ? 1.414 : 1); let b = F.node.get(key);
      if (b && (b.done || b.g <= g)) continue;
      const y = step(rt, ax, az, a.y, F.ox + i, F.oz + j, a.from ? 0.5 : 0.1);   // 初めの一歩は塀に張り付いている事がある 
      if (y == null) continue;
      if (!b) F.node.set(key, b = { i, j, y, g: 0, f: 0, from: null, done: false });
      else { b.done = true; F.node.set(key, b = { i, j, y, g: 0, f: 0, from: null, done: false }); }   // 山の中の古い方は捨てる
      b.y = y; b.g = g; b.from = a; b.f = g + Math.hypot(F.ox + i - F.gx, F.oz + j - F.gz); push(F.heap, b);
    }
  }
  return undefined;
}
// 見通せる一番先の道の点（十二 m 先まで）
function ahead(rt, me) {
  const P = S.path; let k = S.k;
  while (k < P.length - 1 && Math.hypot(P[k].x - me.x, P[k].z - me.z) < 1.4) k++;
  for (let j = Math.min(P.length - 1, k + 12); j > k; j--) if (clear(rt, me.x, me.z, me.y, P[j].x, P[j].z)) { k = j; break; }
  S.k = k; return P[k];
}
export function mawariPin(rt, p) {
  const P = rt.player, u = P?.u, me = u?.pos;
  if (!MAWARI || !p || !me || !u.alive || u.mounted || u.perch || u.climb || rt.over || !rt.army?.wallBetween || !Number.isFinite(p.x)) return p;
  const now = rt.t || 0, d = Math.hypot(p.x - me.x, p.z - me.z);
  if (S.rt !== rt || now < S.t) { S = fresh(); S.rt = rt; S.t = now; S.x = p.x; S.z = p.z; S.d = d; }
  const dt = Math.min(0.25, now - S.t); S.t = now;
  if (Math.hypot(p.x - S.x, p.z - S.z) > 6) {   // 行き先が替わった：回り道の途中なら新しい行き先へ引き直す
    S.x = p.x; S.z = p.z; S.d = d; S.stuck = S.path ? WAIT : 0; S.path = null; S.find = null; S.noT = -99; S.keep = 0;
  }
  if (dt > 0) {
    if (d < S.d - 1) { S.d = d; S.stuck = 0; }
    else if (!S.path && (P.inX || P.inZ) && d > (p.unit ? 4 : Math.max(2.5, Math.min(p.r || 0, 4))) && !(P.swing || u.swing)) S.stuck += dt;
    // K2003（テスターの声 1/1 桶狭間「黄色い矢印の向きがすぐ変わって一貫性がない」）：野の斬り合いで人だかりに押されて三秒 近づけないだけでも道を引き、
    //   足もと 1〜3m の升（八方の刻み）を指しては 10〜20m 先へ飛ぶ、を繰り返していた（桶狭間 423 秒で 44 回）。印までまっすぐ歩ける時（塀・崖・囲いが間に無い）は
    //   回り道は要らない＝道を引かず元の印のまま。引くのは間に通れない物が在る時だけ。確かめは近づけない三秒ごとに一度（八秒は引き直さない）。?k2003mw=0 で前
    if (K2003MW && !S.path && !S.find && S.stuck >= WAIT && now - S.noT > 8) {
      const L = Math.min(d, SPAN), k = L / (d || 1);
      if (clear(rt, me.x, me.z, me.y, me.x + (p.x - me.x) * k, me.z + (p.z - me.z) * k)) { S.noT = now; S.stuck = 0; S.d = d; S.keep = 0; }
    }
    if (!S.path && !S.find && S.stuck >= WAIT && now - S.noT > 8) S.find = begin(rt, p.x, p.z, p.r);
    if (S.find) { const w = search(rt, S.find); if (w !== undefined) { S.find = null; if (w && w.length > 2) { S.path = w; S.k = 0; S.best = 1e9; S.bestT = now; S.cut = 0; rt.mawariN = (rt.mawariN || 0) + 1; } else { S.noT = now; S.keep = 0; } } }
    if (S.path && now >= (S.cut || 0)) {
      S.cut = now + 0.25;
      S.q = ahead(rt, me);
      const left = S.path.length - S.k + Math.hypot(S.q.x - me.x, S.q.z - me.z);
      if (left < S.best - 1) { S.best = left; S.bestT = now; }
      // 着いた・道からそれた・六秒進めない時は、元の印へ戻す（要ればまた引き直す）
      const slow = now - S.bestT > 6 && (P.inX || P.inZ);
      if (slow || S.k >= S.path.length - 1 && Math.hypot(S.q.x - me.x, S.q.z - me.z) < 1.6) { if (slow) badAt(rt, me, S.q); S.path = null; S.d = d; S.stuck = slow ? WAIT : 0; S.noT = -99; S.keep = slow ? now + 2 : 0; }
    }
  }
  if (!S.q || !S.path && !(K0101MK && S.keep > now && (S.find || S.stuck >= WAIT))) return p;
  for (const k in out) delete out[k];
  Object.assign(out, p);
  out.x = S.q.x; out.z = S.q.z; out.y = undefined; out.unit = null; out.enemy = false; out.route = true; out.passage = true; out.waiting = false; out.arrived = false; out.r = 2; out.mawari = true;
  return out;
}
// 同じ任務の間に、印が離れた二つの所を二十秒に三度 行き来したら、片方に決める（本人に近い方。着くか、その所が八秒 出て来なくなったら放す。箕作の後詰：東と西の敵を八秒ごとに二百五十秒 往復した）
export function yurePin(rt, p, text) {
  const me = rt.player?.u?.pos; if (!MAWARI || !p || !me) return p;
  const now = rt.t || 0;
  if (Y.rt !== rt || now < Y.t || Y.text !== text) { Y.rt = rt; Y.text = text; Y.a = Y.b = Y.hold = null; Y.n = 0; }
  Y.t = now;
  const near = (q) => q && Math.hypot(q.x - p.x, q.z - p.z) < 18;
  if (Y.hold) {
    if (now > Y.holdT || Math.hypot(Y.hold.x - me.x, Y.hold.z - me.z) < 4 || !near(Y.a) && !near(Y.b)) { Y.hold = null; Y.a = Y.b = null; Y.n = 0; }
    else { if (near(Y.hold)) { Object.assign(Y.hold, p); Y.holdT = now + 8; return p; } for (const k in yout) delete yout[k]; Object.assign(yout, Y.hold); return yout; }
  }
  if (near(Y.a)) { Object.assign(Y.a, p); return p; }
  if (near(Y.b)) {   // 戻った
    const q = Y.a; Y.a = { ...p }; Y.b = q;
    if (now - Y.n0 > 20) { Y.n0 = now; Y.n = 0; }
    if (++Y.n >= 3) { const da = Math.hypot(Y.a.x - me.x, Y.a.z - me.z), db = Math.hypot(Y.b.x - me.x, Y.b.z - me.z); Y.hold = da <= db ? Y.a : Y.b; if (Y.hold.unit) Y.hold.unit = null; Y.holdT = now + 8; }
    return p;
  }
  Y.b = Y.a; Y.a = { ...p }; return p;
}
