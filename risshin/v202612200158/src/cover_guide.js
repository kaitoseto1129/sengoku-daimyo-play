// 遮蔽の案内だけを選ぶ。兵・弾・被害の判定は変えない。
import { groundAt } from './floors.js';
import { localClear } from './army_local_way.js';
import { projectileCover, PLAYER_FENCE_REACH } from './projectile_cover.js';
import { CollisionGrid } from './collision_grid.js';

const EMPTY = [];
export function clearFoot(rt, q) {
  if (!rt.world.walkable(q.x, q.z, q.y)) return false;
  // 建物・置き物は、兵の当たり（army_move の solidBlocked）と同じ升の表で近くの物だけ見る（升は 0.7m・引きは 2m の余裕を含むので、
  //   0.55m の内の物は必ず入る）。全部を順に見ると、退き先の旗探しで雑賀の一コマ 7ms ほどになっていた（11/17 K365）
  const A = rt.army, SO = A.solids || [];
  const WG = A.solidCollision || (A.solidCollision = new CollisionGrid());
  if (SO.length) WG.update(SO, A.time, false);
  // 12/01 K738 stall_kick 係 Mac（比叡山 alloc_prof の next ← clearFoot 52KB・coverGuide 152KB）：この紙の配列の for…of は番号読みに（同じ順・同じ答え）
  const ids = SO.length ? WG.query(q.x, q.z) : EMPTY;
  for (let k = 0; k < ids.length; k++) {
    const w = SO[ids[k]];
    if ((w.struct && (!w.struct.alive || w.struct.opened)) ||
        q.x < w.x0 - .55 || q.x > w.x1 + .55 || q.z < w.z0 - .55 || q.z > w.z1 + .55 ||
        (w.yTop != null && q.y >= w.yTop - .05) || (w.yBot != null && q.y + (w.bodyOverlap ? 1.7 : 0) < w.yBot)) continue;
    if (w.k === 'r') {
      const dx = q.x - w.x, dz = q.z - w.z, x = dx * w.c - dz * w.s, z = dx * w.s + dz * w.c;
      if (Math.hypot(x - Math.max(-w.hw, Math.min(w.hw, x)), z - Math.max(-w.hd, Math.min(w.hd, z))) < .55) return false;
    } else if (w.k === 'c') {
      if (Math.hypot(q.x - w.x, q.z - w.z) < w.r + .55) return false;
    } else {
      const dx = w.bx - w.ax, dz = w.bz - w.az;
      const t = Math.max(0, Math.min(1, ((q.x - w.ax) * dx + (q.z - w.az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(q.x - w.ax - dx * t, q.z - w.az - dz * t) < (w.r || 0) + .55) return false;
    }
  }
  const hot = rt.flags.heatZone;
  if (hot && rt.t >= rt.flags.heatAt && q.x > hot.x0 - 1 && q.x < hot.x1 + 1 && q.z > hot.z0 - 1 && q.z < hot.z1 + 1) return false;
  for (let k = 0, F = rt.world.fires; k < F.length; k++) {
    const f = F[k];
    if (f.torch || f.lit === false || (f.base != null && f.base > q.y + 2)) continue;
    if (Math.hypot(q.x - f.x, q.z - f.z) < (f.size || 1) + 1.5) return false;
  }
  return true;
}

function sheltered(rt, g, sources) {
  for (let k = 0; k < sources.length; k++) {
    const u = sources[k];
    const ranged = !u.sidearm && (u.type === 'gun' || u.type === 'bow') || u.atk?.bow || u.atk?.ranged;
    if (!ranged) continue;
    // 弾と同じ当たりで、胸と頭へ向かう射線を確かめる。破れた襖は遮蔽にならない。
    const q = g.probe.pos;
    for (let h = 0; h < 2; h++) {
      const height = h ? 1.7 : 1.2;
      const hit = projectileCover(rt.army, u.pos.x, u.pos.y + 1.46, u.pos.z, q.x, q.y + height, q.z, u, PLAYER_FENCE_REACH);   // K743：本人を狙う弾と同じく撃ち手の二十m 内の自分の柵は隠れ場所にならない
      if (hit.q > 1 || hit.object?.tatake) return false;
      // 戦ごとに、遠い城壁で遮られただけの野原を隠れ場所から外せる。
      if (rt.def.coverHitAllowed && !rt.def.coverHitAllowed(rt, hit, q, u)) return false;
    }
  }
  return true;
}

function usable(rt, g, sources, q) {
  const p = rt.player.u.pos;
  if (Math.abs(q.y - p.y) > .6 || !clearFoot(rt, q) || !localClear(rt.army, p, q)) return false;
  if (!sheltered(rt, g, sources)) return false;
  if (rt.army.nearestEnemy(g.probe, 4, (u) => !rt.army.wallBetween(q, -1, u.pos))) return false;
  const n = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / .4));
  for (let i = 1; i <= n; i++) {
    const a = g.step;
    a.x = p.x + (q.x - p.x) * i / n; a.z = p.z + (q.z - p.z) * i / n;
    a.y = groundAt(rt.world, a.x, a.z, p.y);
    if (!clearFoot(rt, a)) return false;
  }
  return true;
}

export function coverGuide(rt, sources) {
  const p = rt.player.u;
  const g = rt.coverGuide || (rt.coverGuide = { at: -1, valid: false,
    pos: { x: 0, y: 0, z: 0 }, mark: { x: 0, y: 0, z: 0 }, label: '物かげへ', step: { x: 0, y: 0, z: 0 },
    probe: { pos: { x: 0, y: 0, z: 0 }, team: p.team, naka: p.naka } });
  // 射手がいなければ、根拠のない隠れ場所を案内しない。
  const shooter = sources.find(u => u.alive && (!u.sidearm && (u.type === 'gun' || u.type === 'bow') || u.atk?.bow || u.atk?.ranged));
  if (!shooter) { g.valid = false; g.scan = false; return null; }
  // 半秒ごとに再確認し、まだ使える場所は動かさない。
  if (rt.t < g.at && !g.scan) return g.valid ? g.pos : null;
  const q = g.probe.pos;
  if (!g.scan) {
    g.at = rt.t + .5; g.probe.naka = p.naka;
    if (g.valid) {
      Object.assign(q, g.pos);
      if (Math.hypot(q.x - p.pos.x, q.z - p.pos.z) <= 10 && usable(rt, g, sources, q)) return g.pos;
    }
    g.valid = false;
    const cols = g.cols || (g.cols = []); cols.length = 0;
    for (let k = 0, S = rt.army.solids; k < S.length; k++) { const w = S[k]; if (w.k === 'c' && !w.nat && w.r <= .4 && Math.hypot(w.x - p.pos.x, w.z - p.pos.z) <= 9) cols.push(w); }
    g.scan = true; g.k = 0;
  }
  // 候補は一コマに数か所ずつ調べる（比叡山で百か所を一度に調べ、一コマ130ms 止まっていた。11/1）
  for (let n = 0; n < 6; n++) {
    const k = g.k++;
    if (k < g.cols.length) {
      // 柱の根元から射手と反対側へ。実際の射線と通れる道が保たれる場所だけ使う。
      const w = g.cols[k];
      const dx = w.x - shooter.pos.x, dz = w.z - shooter.pos.z, len = Math.hypot(dx, dz) || 1;
      q.x = w.x + dx / len * (w.r + .65); q.z = w.z + dz / len * (w.r + .65);
      q.y = groundAt(rt.world, q.x, q.z, p.pos.y);
      if (!usable(rt, g, sources, q)) continue;
      Object.assign(g.pos, q); g.mark.x = w.x; g.mark.z = w.z; g.mark.y = q.y; g.scan = false;
      g.label = rt.def.coverGuideLabel || (rt.def.fenceUseOK ? 'しるしまで さがろう' : '柱のうしろへ'); g.valid = true; return g.pos;
    }
    const j = k - g.cols.length;
    if (j >= 96) { g.scan = false; return null; }
    const r = 1.5 * (1 + Math.floor(j / 16)), a = (j % 16) * Math.PI / 8;
    q.x = p.pos.x + Math.sin(a) * r; q.z = p.pos.z + Math.cos(a) * r;
    q.y = groundAt(rt.world, q.x, q.z, p.pos.y);
    if (!usable(rt, g, sources, q)) continue;
    Object.assign(g.pos, q); Object.assign(g.mark, q); g.scan = false;
    g.label = rt.def.coverGuideLabel || (rt.def.fenceUseOK ? 'しるしまで さがろう' : '物かげへ'); g.valid = true; return g.pos;
  }
  return null;
}
