// 12/26 クラウド 真田丸の持ち主（docs/specs/far_box_hop_1226.md）：遠い兵が箱（竹束・俵・屋敷の箱）に塞がれ、十二秒一m も進めない時は、
//   画面の枠の外・本人の三十五m より遠い時だけ、行き先の向きへ三〜九m 先の歩ける所（箱の外・塀を跨がない・高さの差二m 内・枠の外）へ一度置き直す。
//   前田編 osk780hop・本能寺 k1225bx と同じ手を全戦共通に（battle.js の毎コマ）。数・強さ・行き先は同じ。映る兵は動かさない。?k1226fbh=0 で前
import { inFrameSpot } from './spawn_sight.js';

const OFF = typeof location !== 'undefined' && /[?&]k1226fbh=0\b/.test(location.search);
const seen = new WeakMap();
const SP = { x: 0, z: 0 };

export function farBoxHopTick(rt) {
  if (OFF || !rt?.army || rt.over) return;
  const me = rt.player?.u?.pos, A = rt.army, W = rt.world;
  if (!me || !W || !A.solids?.length || rt.t < (rt._fbhAt || 0)) return;
  rt._fbhAt = rt.t + 1;
  const us = A.units || [];
  for (let i = 0; i < us.length; i++) {
    const u = us[i], g = u.group;
    if (!u.alive || u.gone || u.isPlayer || u.name || u.isStruct || u.civ || u.atk || !g || g.isPlayerSquad || g.routed || g.civ ||
      !(g.order === 'attack' || g.order === 'move' || g.order === 'path') || !u.qualityAbstract || u._farWhy !== '箱' || u.offscreen !== true) { seen.delete(u); continue; }
    const fw = u._farWant || g.anchor || g.dest;
    if (!fw || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 35) { seen.delete(u); continue; }
    const K = seen.get(u);
    if (!K || Math.hypot(u.pos.x - K.x, u.pos.z - K.z) > 1) { seen.set(u, { x: u.pos.x, z: u.pos.z, t: rt.t }); continue; }
    if (rt.t - K.t < 12) continue;
    seen.delete(u);
    if (inFrameSpot(rt, u.pos.x, u.pos.z, 1.5)) continue;
    const dx = fw.x - u.pos.x, dz = fw.z - u.pos.z, dd = Math.hypot(dx, dz) || 1, ux = dx / dd, uz = dz / dd;
    const h0 = W.heightAt?.(u.pos.x, u.pos.z) ?? 0;
    for (let k = 0; k < 21; k++) {
      const r = 3 + (k % 7), b = (k / 7) | 0, s = b === 1 ? 2.5 : b === 2 ? -2.5 : 0;
      if (r > dd) continue;
      const x = u.pos.x + ux * r - uz * s, z = u.pos.z + uz * r + ux * s;
      SP.x = x; SP.z = z;
      if (W.walkable?.(x, z) === false || A.solidBlocked?.(u, x, z) || Math.abs((W.heightAt?.(x, z) ?? h0) - h0) > 2 ||
        Math.hypot(x - me.x, z - me.z) < 30 || A.wallBetween?.(u.pos, -1, SP) || inFrameSpot(rt, x, z, 1.5)) continue;
      u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt?.(x, z) ?? u.pos.y;
      u.moveTo = null; u.aiT = 0; u.warpedOnce = true; u._cpx = undefined; u._farWhy = null; u._boxT = 0;
      if (rt.stats) rt.stats.farBoxHop = (rt.stats.farBoxHop || 0) + 1;
      break;
    }
  }
}
