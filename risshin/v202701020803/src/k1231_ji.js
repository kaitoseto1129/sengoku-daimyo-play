// 12/31 K341-1（全戦共通・iMac JPjoy 十三本目）：生まれた兵を、道の無い所（切岸の途中・山の頂の狭い平ら）に立たせない。
//   置き場を選ぶ所（布陣の表の並べ・後詰・援軍の出所）は「その点が歩けるか」しか見ず、並べた後の一人ずつの足もとは見ていない。
//   切岸や、周りを切岸で囲まれた狭い平ら（島）に立った兵は、寄せの下知が出ても降りられず立ち尽くす（金ヶ崎：441 人中 45 人）。
//   どの作りから出た兵も通る spawn_hide.js の終わりで一度だけ、そのコマに生まれた兵を見て、一番近い地続きの升へ寄せる（描く前なので飛んで見えない）。
//   地続きか：2m の升の地形だけの塗りつぶし。広さ BIG 升に届けば「陸」、届かずに尽きれば「島」。答えは升に覚え、次の兵は塗らない。
//   動かさない：塀・櫓・城の守り・据えた備・伏兵・筋書きの列・本人の組・映る所の兵（遠くて少しのずれの時は寄せる）・REACH m 内に陸が無い時。?k1231ji=0 で前
import { seenSpot } from './spawn_sight.js';

const ON = typeof location === 'undefined' || !/[?&]k1231ji=0\b/.test(location.search);
const G = 2, BIG = 1500, REACH = 44, WALLMAN = /塀の上|塀の裏|櫓|石垣の上|狭間|枡形の上|井楼|土塁の上|門の上/;
const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function landMap(W, lim) {
  const L = Math.floor(lim / G), N = 2 * L + 1, big = N > 460, arr = big ? new Map() : new Uint8Array(N * N), get = big ? (k) => arr.get(k) || 0 : (k) => arr[k], set = big ? (k, v) => (arr.set(k, v), v) : (k, v) => (arr[k] = v);   // 広い戦（桶狭間は端 4500m＝二千万升）は見た升だけ覚える。0＝まだ・1＝歩けない・2＝島・3＝陸
  const inside = (i, j) => Math.abs(i) <= L && Math.abs(j) <= L, id = (i, j) => (j + L) * N + i + L;
  const dry = (i, j) => W.walkable(i * G, j * G) !== false && !(W.waterDepthAt?.(i * G, j * G) > 0.5);
  const at = (i, j) => {
    if (!inside(i, j)) return 1;
    const k = id(i, j), v = get(k); if (v) return v;
    if (!dry(i, j)) return set(k, 1);
    const Q = [[i, j]], seen = new Set([k]); let land = false;
    for (let h = 0; h < Q.length && !land; h++) for (const [a, c] of NEAR) {
      const x = Q[h][0] + a, z = Q[h][1] + c; if (!inside(x, z)) continue;
      const n = id(x, z); const v = get(n); if (seen.has(n) || v === 1) continue;
      if (v === 3) { land = true; break; }
      if (!dry(x, z)) { set(n, 1); continue; }
      seen.add(n); Q.push([x, z]); if (Q.length >= BIG) { land = true; break; }
    }
    for (const n of seen) set(n, land ? 3 : 2);
    return land ? 3 : 2;
  };
  // 兵の足もと：周りの一升まで見て陸があれば陸（升の粗さで端の兵を島と数えない）
  const onLand = (x, z) => { const i = Math.round(x / G), j = Math.round(z / G); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (at(i + a, j + c) === 3) return true; return false; };
  // 一番近い陸の升（used＝もう使った升・ok＝その升でよいか。外れが 160 回で諦める）
  const near = (x, z, used, ok) => {
    const i = Math.round(x / G), j = Math.round(z / G), R = Math.ceil(REACH / G); let best = null, bd = REACH * REACH, no = 0;
    for (let r = 1; r <= R && !(best && (r * G) ** 2 > bd); r++) for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c += Math.abs(a) === r ? 1 : 2 * r) {
      const p = i + a, q = j + c; if (used?.has(p + ',' + q)) continue;
      const d = (p * G - x) ** 2 + (q * G - z) ** 2; if (d >= bd || at(p, q) !== 3) continue;
      if (ok && !ok({ x: p * G, z: q * G })) { if (++no > 160) return best; continue; }
      bd = d; best = { x: p * G, z: q * G, k: p + ',' + q };
    }
    return best;
  };
  return { at, onLand, near };
}

export function landBorn(rt, B) {
  if (!ON || !B || !B.length || !rt.world?.walkable || rt.def?.dojo || rt.def?.town || rt.def?.noLandBorn) return;
  const A = rt.army, W = rt.world, P = rt.player?.u?.pos;
  const M = rt._k1231M || (rt._k1231M = landMap(W, (W.def?.moveLim || rt.def?.moveLim || 176) - 1)), used = new Set();
  const why = (k) => { const Y = A._k1231y || (A._k1231y = {}); Y[k] = (Y[k] || 0) + 1; };   // 寄せなかった訳の数え（描かずの道具が読む）
  for (const u of B) {
    const g = u.group;
    if (!u.alive || u.isPlayer || u.isStruct || u.civ || !g || g.isPlayerSquad || g.garrison || g.interiorHold || g.noAI || g.ambush || u._crouch || u.perch || u.tower || u.climb || u.naka || WALLMAN.test(g.name || '')) continue;
    if (M.onLand(u.pos.x, u.pos.z)) continue;
    // 布陣の表の備は皆 fixed で立つ（depth_reserve の realFromLight）。据えた備は、歩ける平らの上（天筒山の頂のように、わざと置いた島）ならそのまま、歩けない切岸の上なら寄せる
    if ((g.fixed || g.popOk) && W.walkable(u.pos.x, u.pos.z) !== false && !(W.waterDepthAt?.(u.pos.x, u.pos.z) > 0.9)) continue;   // 海・深い川の中（金ヶ崎の北の海 (-23,-202) 高 -7m）は据えた備でも寄せる
    A._k1231isl = (A._k1231isl || 0) + 1;
    // 塀を越えて移さない：その兵から塀越しでない升か、組の持ち場（歩ける所の時）から塀越しでない升だけ
    const c = g.anchor && Number.isFinite(g.anchor.x) && M.onLand(g.anchor.x, g.anchor.z) ? { x: g.anchor.x, z: g.anchor.z } : null;
    let blocked = 0;
    const q = M.near(u.pos.x, u.pos.z, used, (p) => { const ok = !A.wallBetween?.(u.pos, -1, p) || !!c && !A.wallBetween?.(c, -1, p); if (!ok) blocked++; return ok; });
    if (!q) { why(blocked ? '塀' : '陸が遠い'); continue; }
    // 映る所：元か先が画面に入る兵は、本人から 80m より遠く、ずれが 14m までの時だけ（軽い描きと入れ替わる兵が横へ飛んで見えない）
    const dP = P ? Math.hypot(u.pos.x - P.x, u.pos.z - P.z) : 1e9;
    if (dP < 190 && (rt.t || 0) > 1 && !(dP > 80 && Math.hypot(q.x - u.pos.x, q.z - u.pos.z) <= 14) && (seenSpot(rt, u.pos.x, u.pos.z, 1) || seenSpot(rt, q.x, q.z, 1))) { why('映る'); continue; }
    used.add(q.k);
    u.pos.x = q.x; u.pos.z = q.z; u.pos.y = W.heightAt?.(q.x, q.z) ?? u.pos.y; u.mesh?.position.copy(u.pos);
    if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
    A._k1231n = (A._k1231n || 0) + 1;
  }
}

// 武将に付いた備の持ち場（fujin_place.js slotRow：武将の今の所＋前後・左右のずれ）は、足もとを見ずに足すだけで、山裾を行く武将の脇・後ろの備が切岸の途中や山の頂に置かれていた。
//   武将の側からずれの線を 3m ごとに外へ見て、歩けない所が 6m 続いたらそこで止め、その手前の歩ける所（並びの幅の両脇も歩ける所を先に）へ引き寄せる。?k1231ji=0 で前
export function slotFoot(W, ux, uz, x, z, w = 20) {
  if (!ON || !W?.walkable) return null;
  const ok = (a, b) => W.walkable(a, b) !== false && !(W.waterDepthAt?.(a, b) > 0.5);
  const L = Math.hypot(x - ux, z - uz); if (L < 6 || L > 400) return null;
  const dx = (x - ux) / L, dz = (z - uz) / L, h = Math.min(8, w * 0.35), n = Math.ceil(L / 3);
  let bad = ok(ux, uz) ? 0 : -9, wide = null, thin = null;   // 武将の足もとが歩けない所（橋・舟・石垣の上）の時は、初めの歩けない間を数えない
  for (let i = 1; i <= n; i++) {
    const d = i === n ? L : i * 3, a = ux + dx * d, b = uz + dz * d;
    if (!ok(a, b)) { if (++bad >= 2) break; continue; }
    bad = 0; thin = d; if (ok(a - dz * h, b + dx * h) && ok(a + dz * h, b - dx * h)) wide = d;
  }
  const d = wide != null && (thin - wide < 12 || wide > L * 0.6) ? wide : thin;
  if (d == null || d === L || d < 6) return null;   // 元のままでよい・寄せる所が無い
  return { x: ux + dx * d, z: uz + dz * d };
}

// 布陣の表（埋めの行も）の置き場そのものが切岸の上の行（金ヶ崎「朝倉景健の西の追手」(23,-164) 高 60m）は、並べる前に一番近い陸の升へ寄せる。軽い描きも本物も同じ行から立つので、入れ替えで跳ばない
export function footRow(rt, r) {
  const W = rt.world; if (!ON || !r || r.fixedPos || r.stayPut || !W?.walkable || !Number.isFinite(r.x) || W.walkable(r.x, r.z) !== false && !(W.waterDepthAt?.(r.x, r.z) > 0.9)) return r;
  const M = rt._k1231M || (rt._k1231M = landMap(W, (W.def?.moveLim || rt.def?.moveLim || 176) - 1)), f = { x: r.x, z: r.z };
  const q = M.near(r.x, r.z, null, (p) => !rt.army?.wallBetween?.(f, -1, p));
  return q ? { ...r, x: q.x, z: q.z } : r;
}

// 本人の側と地続きか（川向こう・切岸の上の別の台を見分ける）。新手・援軍の出所は「歩けるか」だけを見て、渡れない川の向こうに置いていた
//   （稲葉山：新手 104 人が長良川の西 (-146,-72) に立ち、一人も来られない）。本人の所から 2m の升を一コマ TICK 升ずつ塗り、塗り終えてから答える（それまでは「地続き」と答える＝前と同じ）。
//   本人が塗っていない所へ移った時（段の移り・橋を渡った時）は、そこから塗り直す。?k1231cut=0 で前
const CUT_ON = ON && (typeof location === 'undefined' || !/[?&]k1231cut=0\b/.test(location.search)), TICK = 500;
export function reachTick(rt) {
  const W = rt.world, P = rt.player?.u?.pos; if (!CUT_ON || !P || !W?.walkable || rt.def?.dojo || rt.def?.town) return;
  const lim = (W.def?.moveLim || rt.def?.moveLim || 176) - 1, g = G, L = Math.floor(lim / g), N = 2 * L + 1;
  if (lim > 460) return;   // 端が広い戦（桶狭間 4500m・越前・森部）は塗らない＝前と同じ（表が数十 MB になる。数えた三戦とも切れた所は 0）
  let R = rt._k1231R;
  const i0 = Math.round(P.x / g), j0 = Math.round(P.z / g), ok = (i, j) => Math.abs(i) <= L && Math.abs(j) <= L && W.walkable(i * g, j * g) !== false && !(W.waterDepthAt?.(i * g, j * g) > 0.9);
  if (!R || R.done && (rt.t || 0) > R.next) {
    if (R) { R.next = (rt.t || 0) + 3; if (touch(R, P.x, P.z) || !ok(i0, j0)) return; }
    if (!ok(i0, j0)) return;
    R = rt._k1231R = { L, N, g, seen: new Uint8Array(N * N), Q: new Int32Array(N * N), n: 1, h: 0, done: false, next: 0 }; R.Q[0] = (j0 + L) * N + i0 + L; R.seen[R.Q[0]] = 1;
  }
  if (R.done) return;
  for (let n = 0; n < TICK && R.h < R.n; n++, R.h++) {
    const k = R.Q[R.h], i = k % N - L, j = Math.floor(k / N) - L;
    for (const [a, c] of NEAR) { const m = (j + c + L) * N + i + a + L; if (Math.abs(i + a) > L || Math.abs(j + c) > L || R.seen[m] || !ok(i + a, j + c)) continue; R.seen[m] = 1; R.Q[R.n++] = m; }
  }
  if (R.h >= R.n) { R.done = true; R.Q = null; R.next = (rt.t || 0) + 3; }
}
function touch(R, x, z) { const i = Math.round(x / R.g), j = Math.round(z / R.g); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) if (Math.abs(i + a) <= R.L && Math.abs(j + c) <= R.L && R.seen[(j + c + R.L) * R.N + i + a + R.L]) return true; return false; }
// p が本人の側と切れているか（塗り終える前・端の外は false）
export function cutOff(rt, p) { const R = rt?._k1231R; if (!CUT_ON || !R?.done || !p || Math.abs(p.x) > R.L * R.g || Math.abs(p.z) > R.L * R.g) return false; return !touch(R, p.x, p.z); }
// 01/01（k0101_mawari.js）：塗った表の上だけで a から b への道を引き、角だけ [[x,z]..] で返す（終わりは b）。地形は測り直さない＝表の升を見るだけ。
//   塗れていない・切れた所・真っ直ぐ行ける時は null
export function wayOn(rt, a, b) {
  const R = rt?._k1231R; if (!CUT_ON || !R?.done || !a || !b) return null;
  const { L, N, g, seen } = R;
  const cell = (p) => { const i = Math.round(p.x / g), j = Math.round(p.z / g); for (let r = 0; r <= 3; r++) for (let u = -r; u <= r; u++) for (let v = -r; v <= r; v++) if (Math.max(Math.abs(u), Math.abs(v)) === r && Math.abs(i + u) <= L && Math.abs(j + v) <= L && seen[(j + v + L) * N + i + u + L]) return (j + v + L) * N + i + u + L; return -1; };
  const s = cell(a), e = cell(b); if (s < 0 || e < 0 || s === e) return null;
  const from = new Uint8Array(N * N), Q = new Int32Array(R.n || N * N); let h = 0, n = 1; Q[0] = e; from[e] = 9;
  while (h < n && !from[s]) { const k = Q[h++], i = k % N, j = Math.floor(k / N); for (let q = 0; q < 4; q++) { const x = i + NEAR[q][0], y = j + NEAR[q][1], m = y * N + x; if (x < 0 || y < 0 || x >= N || y >= N || from[m] || !seen[m]) continue; from[m] = q + 1; Q[n++] = m; } }
  if (!from[s]) return null;
  const C = [s]; for (let k = s; from[k] !== 9;) { const d = NEAR[from[k] - 1]; k -= d[1] * N + d[0]; C.push(k); }
  const see = (p, q) => { const x0 = p % N, y0 = Math.floor(p / N), dx = q % N - x0, dy = Math.floor(q / N) - y0, m = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 1.5)); for (let t = 1; t < m; t++) { if (!seen[Math.round(y0 + dy * t / m) * N + Math.round(x0 + dx * t / m)]) return false; } return true; };
  const out = []; let i = 0;
  while (i < C.length - 1) { let j = C.length - 1; while (j > i + 1 && !see(C[i], C[j])) j--; i = j; out.push([(C[i] % N - L) * g, (Math.floor(C[i] / N) - L) * g]); }
  if (out.length < 2) return null;
  out[out.length - 1] = [b.x, b.z];
  return out;
}
