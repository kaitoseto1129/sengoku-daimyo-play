// 12/14 kaito（関ヶ原の指摘を全戦に・「急な湧き」「小出し」）：戦の途中（20 秒の後）に、本人の 120m 内のカメラに見えている所へ新しく出た敵の兵は、
//   どの作り（筋書きの enemyGroup・布陣の表・城の打って出る組・逆寄せ）から出ても、同じコマの描く前に、画面の外（横・奥）の歩ける所へ組ごと移し、
//   元の持ち場へ歩かせる（援軍は画面の外から歩いて来る）。units.js が新しい兵を army._born に積み、battle.js の update の終わりにここで見る。
//   外すもの：伏兵（ambush・屈み）・軽い描きとの入れ替え（g._swapIn）・本人の組・g.popOk・塀の向こうでカメラから見えない兵・置き場の無い時（元のまま）。
//   ?k1214hide=0 で前
import { seenSpot, hiddenSpot } from './spawn_sight.js';

const OFF = typeof location !== 'undefined' && /[?&]k1214hide=0\b/.test(location.search);

function seenNow(rt, A, u) {
  if (!seenSpot(rt, u.pos.x, u.pos.z, 1)) return false;
  const cp = rt.camera?.position;
  try { if (cp && A.wallBetween?.({ x: cp.x, z: cp.z }, -1, u.pos)) return false; } catch (e) { /* 塀の測りが無ければ見えるとする */ }
  return true;
}

function moveUnit(u, dx, dz) {
  u.pos.x += dx; u.pos.z += dz;
  if (u.mesh) { u.mesh.position.x = u.pos.x; u.mesh.position.z = u.pos.z; }
  if (u.vel) { u.vel.x = 0; u.vel.z = 0; }
}

// 移した組を持ち場へ歩かせ、着いた（20m）・本人の 70m 内・九十秒のどれかで元の下知へ戻す（筋書きの onArrive・path は預かって返す）
function walk(rt, g, to) {
  const keep = { order: g.order, dest: g.dest, onArrive: g.onArrive, path: g.path, speed: g.speed };
  g._hideWalk = { keep, to, t0: rt.t || 0 };
  g.order = 'move'; g.dest = { x: to.x, z: to.z }; g.onArrive = null;
  if (!g.noRun && g.speed >= 1.6 && g.speed < 3.4) g.speed = 3.4;   // 戦場では兵は走る（bhelp.js k712March と同じ）
}
function walkTick(rt, g) {
  const W = g._hideWalk; if (!W) return;
  const P = rt.player?.u?.pos, c = g.center ? g.center() : g.anchor;
  const done = !g.count || g.routed || (rt.t || 0) - W.t0 > 90 || (c && Math.hypot(c.x - W.to.x, c.z - W.to.z) < 20) || (P && c && Math.hypot(c.x - P.x, c.z - P.z) < 70);
  // 筋書きが歩きの間に下知を替えた時は、その下知に任せる
  if (!done && g.order === 'move' && g.dest && Math.hypot(g.dest.x - W.to.x, g.dest.z - W.to.z) < 1) return;
  if (g.order === 'move' && g.dest && Math.hypot(g.dest.x - W.to.x, g.dest.z - W.to.z) < 1) {
    g.order = W.keep.order; g.dest = W.keep.dest; g.path = W.keep.path; g.onArrive = W.keep.onArrive;
    if (g.speed === 3.4 && W.keep.speed !== 3.4) g.speed = W.keep.speed;
  }
  g._hideWalk = null; g._hideD = null;
}

export function spawnHide(rt) {
  const A = rt.army;
  if (!A) return;
  if (A._hideG) for (const g of A._hideG) walkTick(rt, g);
  if (A._hideG && A._hideG.size) for (const g of A._hideG) if (!g._hideWalk) A._hideG.delete(g);
  const B = A._born;
  if (!B || !B.length) return;
  A._born = [];
  const me = rt.player?.u;
  if (OFF || !me || (rt.t || 0) <= 20 || rt.over || rt.def?.dojo || rt.def?.noSpawnHide) return;
  for (const u of B) {
    const g = u.group;
    if (u._hidMoved) continue;
    if (!u.alive || !g || u.team === me.team || u.isStruct || u.civ || u.isPlayer || g.isPlayerSquad || g._swapIn || g.popOk || g.ambush || u._crouch) continue;
    // 先に移した組の続きの兵（一コマ二人ずつ組む塊）は、同じだけずらす
    if (g._hideD && g._hideWalk) { moveUnit(u, g._hideD.x, g._hideD.z); u._hidMoved = true; continue; }
    if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) >= 120 || !seenNow(rt, A, u)) continue;
    const c = g.anchor && Number.isFinite(g.anchor.x) ? { x: g.anchor.x, z: g.anchor.z } : { x: u.pos.x, z: u.pos.z };
    const ok = (q) => rt.world?.walkable?.(q.x, q.z) !== false && !(rt.world?.waterDepthAt?.(q.x, q.z) > 0.25);
    let q = null;
    try { q = hiddenSpot(rt, c, ok, true); if (!q || q === c) q = hiddenSpot(rt, c, ok, false); } catch (e) { q = null; }
    if (!q || q === c) continue;
    const dx = q.x - c.x, dz = q.z - c.z;
    // この組の今いる兵のうち、このコマに出た者だけ移す（前から居た兵は動かさない）
    for (const v of B) if (v.group === g && v.alive && !v._hidMoved) { moveUnit(v, dx, dz); v._hidMoved = true; }
    g._hideD = { x: dx, z: dz };
    walk(rt, g, c);
    (A._hideG || (A._hideG = new Set())).add(g);
    A._hideN = (A._hideN || 0) + 1;
  }
}
