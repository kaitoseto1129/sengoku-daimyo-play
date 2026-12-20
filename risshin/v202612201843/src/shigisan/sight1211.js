// 12/11 kaito_play_1211 の15（目の前に敵・味方が急に湧く）：信貴山の筋書きが本人の二十五m 内に立てていた組を、
//   本人から見て奥（本人→持ち場の向きの先）か、見えない所へずらす。立てた後は立てる側が持ち場・本人へ歩かせる。?k1211s=0 で前
import { inViewSpot } from '../spawn_sight.js';
const ON = typeof location === 'undefined' || !/[?&]k1211s=0(&|$)/.test(location.search);
export function awaySpot(rt, at, minD = 27) {
  if (!ON) return at;
  const P = rt.player?.u?.pos, W = rt.world;
  if (!P) return at;
  const d0 = Math.hypot(at.x - P.x, at.z - P.z);
  if (d0 >= minD && !inViewSpot(rt, at.x, at.z, 3)) return at;
  let dx = at.x - P.x, dz = at.z - P.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  const h0 = W.heightAt(at.x, at.z);
  let far = null;
  for (const k of [6, 10, 14, 18, 24, 30, 38]) for (const sh of [0, 6, -6, 12, -12]) {
    const q = { x: at.x + dx * k - dz * sh, z: at.z + dz * k + dx * sh };
    if (Math.hypot(q.x - P.x, q.z - P.z) < minD) continue;
    if (Math.abs(W.heightAt(q.x, q.z) - h0) > 3 || W.walkable?.(q.x, q.z, W.heightAt(q.x, q.z)) === false) continue;
    let wall = false; try { wall = !!rt.army.wallBetween?.(at, -1, q); } catch (e) { wall = false; }
    if (wall) continue;   // 持ち場との間に塀があると歩いて来られない
    if (!inViewSpot(rt, q.x, q.z, 3)) return q;
    far ||= q;
  }
  return far || at;
}
