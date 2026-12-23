// 12/16 Kaito（全217戦の報告 2章「兵が一息で飛んだ（6m 超）」26戦・8章「6m 超の瞬間移動を0件」）：
//   戦の筋書き・新手の置き直し・押し合いの端の留め・散らしなど、どこかで兵の位置（u.pos）を直に書き換えると、見える所で兵が一コマに十〜三十m 跳んだ。
//   これまでは跳ばせた所を一つずつ直していた（depth_reserve・depth_real・army_move の端の留め…）。ここは一コマの終わり（battle.update の後・描く前）に全員を一度見て、
//   前のコマから 5.5m より動いた兵は元の所へ戻し、書かれた行き先へ速足（11m/秒）で寄せる。行き先は消さないので、筋書きの意図（そこに立たせる）は数秒遅れて叶う。
//   跳ばしてよい物：本人・建物・去った兵・櫓や梯子の上・使番・高さが 2.5m 以上変わる（塀の上・中へ）・間に塀や柵がある・本人から 150m より遠い所どうし・
//   筋書きが warpedOnce を新しく立てた一度・暗転や場面替えの間（scene を隠す・cutT）。?wg=0 で前の通り
import { groundAt } from './floors.js';

const OFF = typeof location !== 'undefined' && /[?&]wg=0\b/.test(location.search);
// 12/16 二つ目（kaito「急激な移動はやめてほしい」・四つの見張り pop_watch.js で if02 に一コマ 1.1〜2m の押し出し 28回）：上限を 5.5m から
//   「一コマ 1m か、15m/秒で動ける長さの大きい方」へ下げる（走り・馬の駆けは 15m/秒より遅いので触らない）。寄せる速さも 14m/秒に
const CAP0 = 1.0, VMAX = 15, SPEED = 14, FAR = 150;
// 12/23 クラウドせ（もしも編 if15・if06 で味方が一息で 70〜170m 飛んだ）：「間に塀がある」の跳ばしてよいは、塀を越える・中へ入る短い跳び（20m まで）だけにする。
//   町や城の戦は塀が多く、遠い置き直しが塀の抜け道で全部通っていた。?wg23=0 で前の通り
const WALL_OK = typeof location !== 'undefined' && /[?&]wg23=0\b/.test(location.search) ? Infinity : 20 * 20;

export function warpGuard(rt) {
  if (OFF) return;
  const A = rt && rt.army, P = rt && rt.player && rt.player.u;
  if (!A || !P || !A.units || rt.disposed) return;
  const t = rt.t || 0, dt = Math.min(0.25, Math.max(0, t - (rt._wgT ?? t))); rt._wgT = t;
  const CAP = Math.max(CAP0, VMAX * dt), CAP2 = CAP * CAP;
  const free = rt.scene?.visible === false || (rt.cutT != null && t - rt.cutT < 1.5);
  const px = P.pos.x, pz = P.pos.z;
  for (let i = 0, U = A.units; i < U.length; i++) {
    const u = U[i];
    if (!u.alive || u.gone || u.isPlayer || u.isStruct) { if (u._wg) u._wg = null; continue; }
    const L = u._wg;
    if (!L) { if (!Number.isFinite(u.pos.x) || !Number.isFinite(u.pos.z)) continue; u._wg = { x: u.pos.x, y: u.pos.y, z: u.pos.z, ap: u.appearance, w: !!u.warpedOnce, gx: 0, gz: 0, g: false, gT: 0 }; continue; }
    const pp = u.pos, dx = pp.x - L.x, dz = pp.z - L.z;
    if (!L.g && dx * dx + dz * dz <= CAP2) { L.x = pp.x; L.y = pp.y; L.z = pp.z; L.w = u.warpedOnce === true; continue; }   // ふつうの一コマ（ほとんどの兵）はここで終わる
    if (!free && dx * dx + dz * dz > CAP2 && L.ap === u.appearance) {
      const far = Math.hypot(u.pos.x - px, u.pos.z - pz) > FAR && Math.hypot(L.x - px, L.z - pz) > FAR;
      // 12/19：二人遊びの相手の分身（net_coop の netRemote）は相手の画面の本人の位置そのもの。寄せ方は net_coop の glide が持つので止めない（倒れて戻る・段の替わりの大きな移りが届かなかった）
      const skip = far || (u.warpedOnce && !L.w) || (u.group && u.group.netRemote) || u._netWarp || u.perch || u.climb || u.isCourier || u.onLadder || Math.abs(u.pos.y - L.y) > 2.5
        || (dx * dx + dz * dz <= WALL_OK && A.wallBetween && A.wallBetween(L, -1, u.pos));
      if (!skip) {
        L.gx = u.pos.x; L.gz = u.pos.z; L.g = true; L.gT = t + 12;
        u.pos.x = L.x; u.pos.z = L.z; u.pos.y = L.y;
        // 歩かせる向きも同じ所へ（足が動く。筋書きが hold の持ち場を書いていれば、そのまま持ち場へ歩く）
        if (!u.moveTo || Math.hypot(u.moveTo.x - L.gx, u.moveTo.z - L.gz) > 3) { u.moveTo = { x: L.gx, z: L.gz }; u.aiT = Math.max(u.aiT || 0, 1.5); }
      }
    }
    if (L.g) {
      const ex = L.gx - u.pos.x, ez = L.gz - u.pos.z, d = Math.hypot(ex, ez);
      if (d < 0.4 || t > L.gT) L.g = false;
      else {
        const s = Math.min(d, SPEED * dt, CAP * 0.9), nx = u.pos.x + ex / d * s, nz = u.pos.z + ez / d * s;
        if (A.wallBetween && A.wallBetween(u.pos, -1, { x: nx, z: nz })) L.g = false;
        else { u.pos.x = nx; u.pos.z = nz; u.pos.y = groundAt(rt.world, nx, nz, u.pos.y); }
      }
    }
    L.x = u.pos.x; L.y = u.pos.y; L.z = u.pos.z; L.ap = u.appearance; L.w = !!u.warpedOnce;
    if (u._netWarp) u._netWarp = false;
  }
}
