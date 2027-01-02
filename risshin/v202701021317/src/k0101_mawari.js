// 01/01 iMac JPjoy（K341-1 の続き・全戦共通）：段の敵が、山に三方を囲まれた袋で「かかれ」のまま立ち尽くし、段が進まない。
//   金ヶ崎の峠道：疋田の新手の残り 8 人が (111,-47) に三分より長く居た。本人まで真っ直ぐは山に 80〜98m 塞がれ、兵は回り道を探さない。
//   本人の足もとから広げた塗り（k1231_ji.js の reachTick）が元から在るので、その表の上だけで道を一度引いて、止まった組にだけ渡す。
//   着いたら元の「かかれ」に戻す。地形は測り直さない。?k0101mw=0 で前
import { wayOn } from './k1231_ji.js';
const ON = typeof location === 'undefined' || !/[?&]k0101mw=0\b/.test(location.search);
const ST = new WeakMap();   // 組 → { x, z, t（最後に 4m 進んだ所と刻）, n（道を渡した回数） }
const STILL = 8, FAR = 45, WALL = 8, BIGWALL = 30, TRY = 3;

// a から b までの真っ直ぐで、続けて歩けない長さ（m）の一番長い所
export function blockLen(W, ax, az, bx, bz) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2)); let run = 0, mx = 0;
  for (let i = 1; i < n; i++) { if (W.walkable(ax + (bx - ax) * i / n, az + (bz - az) * i / n) === false) { if ((run += 2) > mx) mx = run; } else run = 0; }
  return mx;
}
export const onWay = (g) => !!ST.get(g)?.path;   // 道を歩かせている組か（k1489_task.js の call が本人へ向け直さない）
// 道を渡した組は、着くまで毎コマ道を保つ（段の部品が残りの組を毎コマ「かかれ」で本人へ向け直し、一瞬で消えていた）。
//   本人の 30m 内・味方と 12m で当たった・九十秒・崩れた時は返して、今まで通り戦わせる
function keep(rt, C) {
  const P = rt.player?.u?.pos; if (!P) return;
  for (let i = 0; i < C.groups.length; i++) {
    const g = C.groups[i], s = g && ST.get(g); if (!s?.path) continue;
    if (!g.count || g.routed || g.order === 'flee' || g.order === 'retreat') { s.path = null; continue; }
    if (g.pathIdx >= s.path.length) { s.back(g); continue; }
    let end = rt.t - s.t0 > 90;
    if (!end && !(s.chk > rt.t)) { s.chk = rt.t + 0.5; const c = g.center(); end = Math.hypot(c.x - P.x, c.z - P.z) < 30 || !!rt.army.nearestEnemy?.(g.units.find((u) => u.alive), 12);
      if (!end) for (const u of g.units) if (u.alive && u.target?.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) > 14) u.target = null; }   // 山越しの本人を的に持ったままだと道を歩かない
    if (end) { s.back(g); continue; }
    g.order = 'path'; g.focus = null; g.seekRange = 0; g.path = s.path; g.onArrive = s.back;
  }
}
export function mawariTick(rt, C) {
  if (!ON || !C?.at || !C.groups?.length) return;
  keep(rt, C);
  if ((C._mwT || 0) > rt.t) return;
  C._mwT = rt.t + 1;
  const W = rt.world, P = rt.player?.u; if (!W?.walkable || !P) return;
  for (let i = 0; i < C.groups.length; i++) {
    const g = C.groups[i];
    if (!g?.count || g.team === P.team || g.routed || g.order !== 'attack' || g.stay || g.garrison || g.interiorHold || g.ambush || g.path?.length && g.pathIdx < g.path.length) { continue; }
    const c = g.center(); if (!c) continue;
    let s = ST.get(g); if (!s) {   // 出たばかりの組：前が山に大きく塞がれていれば、袋へ入る前に道を渡す（斜面の際に入ってからでは抜け出せなかった）
      ST.set(g, s = { x: c.x, z: c.z, t: rt.t, n: 0 });
      if (Math.hypot(c.x - C.at.x, c.z - C.at.z) < 60 || blockLen(W, c.x, c.z, C.at.x, C.at.z) < BIGWALL) continue;
      s.t = -99;
    }
    if (Math.hypot(c.x - s.x, c.z - s.z) > 4) { s.x = c.x; s.z = c.z; s.t = rt.t; continue; }
    if (rt.t - s.t < STILL || s.n >= TRY || Math.hypot(c.x - C.at.x, c.z - C.at.z) < FAR || Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < FAR) continue;
    if (rt.army.nearestEnemy?.(g.units.find((u) => u.alive), 14)) { s.t = rt.t; continue; }   // 斬り合っている間は止まりでない
    s.t = rt.t;
    if (blockLen(W, c.x, c.z, C.at.x, C.at.z) < WALL) continue;
    const way = wayOn(rt, c, C.at); if (!way) continue;
    s.n++; give(rt, C, g, s, way, c);
    rt.army._k0101mw = (rt.army._k0101mw || 0) + 1;
  }
}
function give(rt, C, g, s, path, c) {
  const f = g.formation, w = g.colW, sk = g.seekRange, at = C.at;
  g.anchor = { x: c.x, z: c.z };   // 道は持ち場が先に進んで引く。今の所から始める
  g.path = path; g.pathIdx = 0; g.dest = { x: at.x, z: at.z }; g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g._fitAt = 0;
  s.path = path; s.t0 = rt.t; s.chk = 0;
  s.back = (q) => { s.path = null; s.t = rt.t; q.onArrive = null; q.path = null; q.roadColumn = false; q.formation = f; q.colW = w; q.order = 'attack'; q.seekRange = sk; q.anchor = { x: at.x, z: at.z }; };
  g.onArrive = s.back;
  for (const u of g.units) if (u.alive && !u.fleeing) { u.aiT = Math.min(u.aiT ?? 0, 0.3); u.settled = false; }
}
