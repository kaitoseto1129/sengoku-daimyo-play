// 12/29 K1756-37（文句表「行き先のピンに着けない」24戦）：▼は行き先へ真っ直ぐ向くので、間に塀・堀・切岸・深い川があると、印の通りに歩いた人が塀の前で止まる
//   （墨俣：砦の外から中の印 (22,22) へ歩くと 135m 手前の (27,-113) で動けない）。戦ごとの曲がり角（def.goalSignVia）を持たない戦は、ここが
//   歩いて行ける道を引き、本人から見通せる一番先の曲がりへ▼を置く。山中城の yamaWay（b_t09_yamanaka.js）と同じ手を全戦の形にした物。
//   変えるのは案内の点だけ。行き先・着いた判定・段の進み・兵は触らない。小さな回り込み（一・五m 未満。人一人）では何もしない。?k1756p=0 で前
import { groundAt } from './floors.js';
const ON = !(typeof location !== 'undefined' && /[?&]k1756p=0(&|$)/.test(location.search));
const G = 2;            // 升（m）
const MS = 0.6;         // 一コマに道を引く時間の上限（ミリ秒）
const WIN = 211;        // 広い戦場の窓（升の数）
const HIDE = 0.6;       // 曲がり角の印は本人がこの近さまで来ても消さない（2m で消すと、体が角を曲がり切る前に▼が元の行き先へ戻り、二つの間を行き来した：伏見 (8,61)・太田 (-4,-26)）
const SIDE = 1.5;       // 真っ直ぐの線からこれより外れない道なら、人が自分で回れる
const DX = [1, 1, 0, -1, -1, -1, 0, 1], DZ = [0, 1, 1, 1, 0, -1, -1, -1];
const WAYS = new WeakMap();
const hyp = (x, z) => Math.sqrt(x * x + z * z);
const clock = () => (typeof performance !== 'undefined' ? performance.now() : 0);

function make(rt) {
  const half = Math.min(rt.world.half || 176, rt.world.def?.moveLim || 1e9), all = Math.floor(half / G) * 2 + 1, far = all > 420, n = far ? WIN : all;   // 広い戦場（設楽原 half 780・関ヶ原）は、出る所と行き先を囲む四百二十 m 四方の窓で引く
  return { rt, half, n, o: (n - 1) / 2, cx: 0, cz: 0, far, big: !(all > 8), pass: null, sig: -1,
    probe: { pos: { x: 0, y: 0, z: 0 }, mounted: false, isPlayer: true, camD: 0 }, a: { x: 0, y: 0, z: 0 }, b: { x: 0, y: 0, z: 0 },
    pin: { x: 0, z: 0, via: true, route: true, label: '', hideDistance: HIDE }, at: -9, blockT: null, direct: true, job: false, path: null, gx: 0, gz: 0, look: -9, k: 0, quiet: -9, hs: 0, mx: undefined, mz: 0, mt: 0, slow: -9 };
}
function alloc(S) {
  const c = S.n * S.n;
  S.pass = new Int8Array(c); S.H = new Float32Array(c); S.know = new Uint8Array(c); S.open = new Uint8Array(c);
  S.g = new Float32Array(c); S.f = new Float32Array(c); S.from = new Int32Array(c); S.done = new Uint8Array(c); S.heap = new Int32Array(c * 2);
}
// 立っている塀と門が変わったら（門が開いた・柵を倒した）、覚えた升を捨てる
function signature(A) { let k = A.solids?.length || 0; for (const s of A.structs || []) if (s.alive && !s.opened) k += 1000; return k; }

// 真っ直ぐ歩けるか（歩ける地面・体の幅で置き物に当たらない・塀を挟まない）。行き先の手前 near m は見ない（塀際の敵・門そのもの）
function clear(S, u, bx, bz, near = 0) {
  const W = S.rt.world, A = S.rt.army, ax = u.pos.x, az = u.pos.z, L = hyp(bx - ax, bz - az), d = L - near;
  if (d < 1) return true;
  const P = S.probe, ux = (bx - ax) / L, uz = (bz - az) / L, n = Math.ceil(d / 1);
  P.mounted = !!u.mounted; let y = u.pos.y, px = ax, pz = az;
  // 足元（〇・四m から）も見る。角にもたれて立つ人（今の足元が既に塀や坂に掛かる）だけは一m 先から
  for (let k = 0; k <= n; k++) {
    const t = Math.min(k || 0.4, d), x = ax + ux * t, z = az + uz * t;
    y = groundAt(W, x, z, y); P.pos.x = x; P.pos.y = y; P.pos.z = z;
    if (W.walkable(x, z, y) !== false && !A.solidAt?.(P, x, z) && !(k > 1 && A.solidCrossed?.(P, px, pz, x, z))) { px = x; pz = z; continue; }   // 薄い柵・幕は一m おきの点では抜けるので、間の線でも見る
    if (k < 2) { P.pos.x = ax; P.pos.y = u.pos.y; P.pos.z = az; if (W.walkable(ax, az, u.pos.y) === false || A.solidAt?.(P, ax, az)) { P.pos.x = ax; P.pos.y = u.pos.y; P.pos.z = az; if (!A.solidCrossed?.(P, ax, az, ax + ux * Math.min(2, d), az + uz * Math.min(2, d))) continue; } }
    return false;
  }
  S.a.x = ax; S.a.y = u.pos.y; S.a.z = az; S.b.x = ax + ux * d; S.b.y = y; S.b.z = az + uz * d;
  return !A.wallBetween(S.a, -1, S.b);
}
const X = (S, i) => ((i / S.n | 0) - S.o) * G + S.cx, Z = (S, i) => (i % S.n - S.o) * G + S.cz;
const cell = (S, x, z) => { const i = Math.round((x - S.cx) / G) + S.o, j = Math.round((z - S.cz) / G) + S.o; return i < 0 || j < 0 || i >= S.n || j >= S.n ? -1 : i * S.n + j; };
function ok(S, i, y) {   // 升に立てるか。一度見たら覚える
  let v = S.pass[i];
  if (!v) {
    const x = X(S, i), z = Z(S, i), P = S.probe, h = groundAt(S.rt.world, x, z, y);
    P.pos.x = x; P.pos.y = h; P.pos.z = z; S.H[i] = h;
    v = S.pass[i] = S.rt.world.walkable(x, z, h) !== false && !S.rt.army.solidAt?.(P, x, z) ? 1 : -1;
  }
  return v > 0;
}
function pass(S, i, k, j) {   // 隣の升 j へ歩けるか（間の点・塀・置き物の跨ぎ）。一度見たら覚える
  const bit = 1 << k;
  if (S.know[i] & bit) return !!(S.open[i] & bit);
  S.know[i] |= bit;
  if (!ok(S, j, S.H[i])) return false;
  const W = S.rt.world, A = S.rt.army, ax = X(S, i), az = Z(S, i), bx = X(S, j), bz = Z(S, j), mx = (ax + bx) / 2, mz = (az + bz) / 2, P = S.probe;
  if (W.walkable(mx, mz, groundAt(W, mx, mz, S.H[i])) === false) return false;
  P.pos.x = ax; P.pos.y = S.H[i]; P.pos.z = az;
  if (A.solidCrossed?.(P, ax, az, bx, bz)) return false;
  S.a.x = ax; S.a.y = S.H[i]; S.a.z = az; S.b.x = bx; S.b.y = S.H[j]; S.b.z = bz;
  if (A.wallBetween(S.a, -1, S.b)) return false;
  S.open[i] |= bit;
  return true;
}
function push(S, i) { const h = S.heap, f = S.f; let k = S.hs++; while (k) { const p = (k - 1) >> 1; if (f[h[p]] <= f[i]) break; h[k] = h[p]; k = p; } h[k] = i; }
function pop(S) {
  const h = S.heap, f = S.f, top = h[0], q = h[--S.hs];
  let k = 0; for (;;) { let c = k * 2 + 1; if (c >= S.hs) break; if (c + 1 < S.hs && f[h[c + 1]] < f[h[c]]) c++; if (f[h[c]] >= f[q]) break; h[k] = h[c]; k = c; }
  h[k] = q; return top;
}
function begin(S, u, gx, gz, own = 0) {
  S.own = own;   // 0＝本人の▼・1＝組の行軍（marchWay）
  if (!S.pass) alloc(S);
  if (S.far) {   // 両方が窓の内（縁から 20m）に入っていれば、覚えた升をそのまま使う
    const w = S.o * G - 20, inW = (x, z) => Math.abs(x - S.cx) < w && Math.abs(z - S.cz) < w;
    if (!inW(u.pos.x, u.pos.z) || !inW(gx, gz)) { S.cx = Math.round((u.pos.x + gx) / 2 / G) * G; S.cz = Math.round((u.pos.z + gz) / 2 / G) * G; S.sig = -1; }
  }
  const sig = signature(S.rt.army);
  if (sig !== S.sig) { S.sig = sig; S.pass.fill(0); S.know.fill(0); S.open.fill(0); }
  S.g.fill(Infinity); S.done.fill(0); S.hs = 0; S.gx = gx; S.gz = gz; S.job = true;
  S.sx = u.pos.x; S.sz = u.pos.z; S.h0 = hyp(gx - S.sx, gz - S.sz); S.bh = Infinity; S.best = -1; S.goal = -1;
  // 本人の足元の升が塀や坂に掛かる事があるので、まわり三m の立てる升からも始める
  const c = cell(S, S.sx, S.sz);
  // 角に挟まれて、どの升へも体の幅では通せない時（太田の堰の柵 (-4,-26)）は、塀と柵の線だけを見て始める
  for (let t = 0; t < 2 && !S.hs; t++) for (let k = -1; k < 8; k++) {
    const x = S.sx + (k < 0 ? 0 : DX[k] * G), z = S.sz + (k < 0 ? 0 : DZ[k] * G), i = k < 0 ? c : cell(S, x, z);
    if (i < 0 || !ok(S, i, u.pos.y)) continue;
    if (!t) { if (!clear(S, u, X(S, i), Z(S, i))) continue; }
    else {
      const P = S.probe, A = S.rt.army; P.pos.x = S.sx; P.pos.y = u.pos.y; P.pos.z = S.sz; S.a.x = S.sx; S.a.y = u.pos.y; S.a.z = S.sz; S.b.x = X(S, i); S.b.y = S.H[i]; S.b.z = Z(S, i);
      if (A.solidCrossed?.(P, S.sx, S.sz, S.b.x, S.b.z) || A.wallBetween(S.a, -1, S.b)) continue;
    }
    S.g[i] = hyp(X(S, i) - S.sx, Z(S, i) - S.sz); S.f[i] = S.g[i] + hyp(X(S, i) - gx, Z(S, i) - gz); S.from[i] = -1; push(S, i);
  }
}
function trace(S, e) { const path = []; for (let i = e; i >= 0; i = S.from[i]) path.push([X(S, i), Z(S, i)]); return path.reverse(); }
function sideOf(S, path) {   // 真っ直ぐの線からどれだけ外れるか
  let side = 0; const ux = (S.gx - S.sx) / S.h0, uz = (S.gz - S.sz) / S.h0;
  for (const p of path) side = Math.max(side, Math.abs((p[0] - S.sx) * uz - (p[1] - S.sz) * ux), -((p[0] - S.sx) * ux + (p[1] - S.sz) * uz));
  return side;
}
function step(S) {
  const end = clock() + MS;
  for (let c = 0; S.hs && S.goal < 0; c++) {
    if (c && clock() > end) return;   // 初めて見る升は塀と坂の読みで重いので、一升ごとに時計を見る
    const i = pop(S); if (S.done[i]) continue; S.done[i] = 1;
    const x = X(S, i), z = Z(S, i), h = hyp(x - S.gx, z - S.gz);
    if (h < S.bh) { S.bh = h; S.best = i; }
    if (h <= G * 1.5) { S.a.x = x; S.a.y = S.H[i]; S.a.z = z; S.b.x = S.gx; S.b.y = S.H[i]; S.b.z = S.gz; if (!S.rt.army.wallBetween(S.a, -1, S.b)) { S.goal = i; break; } }
    const ci = i / S.n | 0, cj = i % S.n;
    for (let k = 0; k < 8; k++) {
      const a = ci + DX[k], b = cj + DZ[k]; if (a < 0 || b < 0 || a >= S.n || b >= S.n) continue;
      const j = a * S.n + b; if (S.done[j]) continue;
      const g = S.g[i] + (k & 1 ? G * Math.SQRT2 : G);
      if (g >= S.g[j] || !pass(S, i, k, j)) continue;
      S.g[j] = g; S.from[j] = i; S.f[j] = g + hyp(X(S, j) - S.gx, Z(S, j) - S.gz); if (S.hs < S.heap.length) push(S, j);
    }
  }
  S.job = false;
  if (S.own) return;
  S.path = null; S.k = 0; S.look = -9;
  // 着けない行き先（閉じた門・塀の内）は、歩いて寄れる一番近い所まで。半分も寄れなければ案内しない（前のまま）
  const e = S.goal >= 0 ? S.goal : S.bh < S.h0 * 0.5 ? S.best : -1;
  S.reach = S.goal >= 0;
  if (e < 0) { S.quiet = S.rt.t + 6; return; }
  const path = trace(S, e);
  if (sideOf(S, path) < SIDE || path.length < 3) { S.quiet = S.rt.t + 4; return; }
  S.path = path;
}
// aim＝▼の元の点。曲がり角を指すべき時だけ {x,z,via,route} を返す（同じ入れ物）。そうでなければ null
export function autoVia(rt, aim) {
  const u = rt.player?.u;
  if (!ON || rt.def.michiAuto === false || !u?.alive || !aim || aim.via || aim.route || aim.passage || aim.doorFrame || aim.y != null || aim.hideAfterArrival || rt.def.town || rt.def.dojo || rt.def.castlePlan?.pinVia || u.naka != null || !rt.army?.wallBetween || !Number.isFinite(aim.x) || !Number.isFinite(aim.z)) return null;
  if (aim.unit && aim.unit.team === u.team) return null;   // 人に付いて行く印は、その人の頭上のまま
  let S = WAYS.get(rt);
  if (!S) WAYS.set(rt, S = make(rt));
  if (S.big) return null;
  const now = rt.t || 0, d = hyp(aim.x - u.pos.x, aim.z - u.pos.z);
  if (now < S.at) { S.at = S.look = S.quiet = S.slow = -9; S.mx = undefined; S.blockT = null; }
  if (now - S.at > 0.4) {
    S.at = now;
    S.direct = d < 6 || clear(S, u, aim.x, aim.z, 3);
    if (S.direct) S.blockT = null; else S.blockT ??= now;
  }
  // 物に触れて立つ所では、半歩ずれるだけで「真っ直ぐ行ける」と「行けない」が入れ替わる（伏見の大手 (8,61)）。道を出している間は、二秒続けて行ける時だけ元の印へ戻す（門が開いた時はすぐ戻す）
  if (S.direct) S.dirT ??= now; else S.dirT = null;
  if (S.direct && !(S.path && now - S.dirT < 2 && d > 6 && signature(rt.army) === S.sig)) { if (!S.own) S.job = false; S.path = null; return null; }
  if (!S.direct && now - S.blockT < 0.8) return S.path ? S.pin : null;
  if (S.frame !== now) {   // 一コマに一度だけ引く
    S.frame = now;
    const P = S.path, moved = hyp(aim.x - S.gx, aim.z - S.gz) > 8;
    if ((!S.job || S.own) && now > S.quiet && (!P || moved || S.off)) { S.off = false; begin(S, u, aim.x, aim.z); }
    if (S.job && !S.own) step(S);
  }
  const P = S.path;
  if (!P) return null;
  if (now - S.look > 0.4) {
    S.look = now;
    let near = 0, nd = Infinity;
    for (let k = 0; k < P.length; k++) { const q = hyp(P[k][0] - u.pos.x, P[k][1] - u.pos.z); if (q < nd) { nd = q; near = k; } }
    if (nd > 8) S.off = true;
    const gap = (k) => hyp(P[k][0] - u.pos.x, P[k][1] - u.pos.z);
    let k = Math.min(P.length - 1, near + 25);
    while (k > near && !clear(S, u, P[k][0], P[k][1])) k -= k - near > 8 ? 2 : 1;
    while (k < P.length - 1 && gap(k) < 2.5 && (gap(k) < 0.8 || clear(S, u, P[k + 1][0], P[k + 1][1]))) k++;   // 足元の印では動けない：道の上を先へ送る
    // 印へ向かっているのに二秒進めない（角に掛かった）：先を見ず、道の上の次の升へ
    if (S.mx === undefined || hyp(u.pos.x - S.mx, u.pos.z - S.mz) > 0.6) { S.mx = u.pos.x; S.mz = u.pos.z; S.mt = now; }
    const stuck = now - S.mt > 2;
    if (now - S.mt > 4) { S.off = true; S.mt = now; }   // 四秒進めない：道の線から外れて置き物の陰に居る → 今の足元から引き直す（伏見 (16,59)）
    if (stuck) { k = Math.min(P.length - 1, nd > 0.8 ? near : near + 1); S.slow = now + 2; }
    if (!stuck && now > (S.slow || -9) && k < S.k && S.k < P.length && gap(S.k) > 2.5 && clear(S, u, P[S.k][0], P[S.k][1])) k = S.k;   // 印を手前へ戻さない
    S.k = k; S.pin.x = P[k][0]; S.pin.z = P[k][1];
    if (k === P.length - 1 && gap(k) < 3) return (S.path = null);   // 寄れる所まで来た：元の印へ
  }
  return S.path ? S.pin : null;
}

// 12/29 K1756-36・-41（比叡山 横川：後の寄せ手が崖の上に立ち、持ち場へ真っ直ぐ歩いて崖の縁で止まる。本人は堂の前で 250〜430 秒独り）：
//   組の行軍（bhelp.js k712March）の道。真っ直ぐ歩けない時だけ、同じ升の道引きで曲がり角の並び [[x,z],…] を done へ渡す（歩ける・道が無い時は null）。
//   一度に一組、一コマ MS まで。本人の▼の道引きが要る時は譲り、後で引き直す。?k1756r=1 の時だけ
const MARCH = typeof location === 'undefined' || /[?&]k1756r=1(&|$)/.test(location.search);   // 既定は切（訳は bhelp.js K1756R）
function corners(path) {   // 線から一・二m 以内の点を抜く
  const keep = new Uint8Array(path.length), st = [[0, path.length - 1]]; keep[0] = keep[path.length - 1] = 1;
  while (st.length) {
    const [a, b] = st.pop(), A = path[a], B = path[b], L = hyp(B[0] - A[0], B[1] - A[1]) || 1; let w = 1.2, m = -1;
    for (let k = a + 1; k < b; k++) { const q = Math.abs((path[k][0] - A[0]) * (B[1] - A[1]) - (path[k][1] - A[1]) * (B[0] - A[0])) / L; if (q > w) { w = q; m = k; } }
    if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); }
  }
  return path.filter((_, k) => keep[k]);
}
export function marchWay(rt, from, to, done) {
  if (!MARCH || !rt.after || !rt.world || !rt.army?.wallBetween || rt.def?.town || rt.def?.dojo || !Number.isFinite(from?.x) || !Number.isFinite(to?.x)) return false;
  let S = WAYS.get(rt);
  if (!S) WAYS.set(rt, S = make(rt));
  if (S.big) return false;
  const u = { pos: { x: from.x, y: from.y ?? groundAt(rt.world, from.x, from.z, 0), z: from.z }, mounted: false };
  if (clear(S, u, to.x, to.z, 3)) return false;
  (S.mq ||= []).push({ u, to, done });
  if (!S.mrun) { S.mrun = true; rt.after(0.02, () => marchTick(rt, S), true); }
  return true;
}
// 真っ直ぐは歩けない所か（段の寄せ手の向け直し b_depth.js nudge が、崖下で立つ組を見分ける）
export function wayBlocked(rt, from, to) {
  if (!MARCH || !rt.world || !rt.army?.wallBetween || rt.def?.town || rt.def?.dojo) return false;
  let S = WAYS.get(rt);
  if (!S) WAYS.set(rt, S = make(rt));
  return !S.big && !clear(S, { pos: { x: from.x, y: groundAt(rt.world, from.x, from.z, from.y ?? 0), z: from.z }, mounted: false }, to.x, to.z, 3);
}
function marchTick(rt, S) {
  const J = S.mq[0];
  if (!J || rt.over) { S.mrun = false; S.mq.length = 0; return; }
  if (!S.job || S.own) {   // 本人の道引きが動いている間は待つ
    if (!S.job || S.mj !== J) { S.mj = J; begin(S, J.u, J.to.x, J.to.z, 1); }
    step(S);
    if (!S.job) {
      S.mq.shift(); S.mj = null;
      const e = S.goal >= 0 ? S.goal : S.bh < S.h0 * 0.5 ? S.best : -1, path = e >= 0 ? trace(S, e) : null;
      J.done(path && path.length > 2 && sideOf(S, path) >= 4 ? corners(path) : null, S.goal >= 0);
    }
  }
  rt.after(0.02, () => marchTick(rt, S), true);
}
