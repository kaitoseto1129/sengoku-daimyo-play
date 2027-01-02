import { interiorShotClear } from './shironaka.js';
import { projectileCover } from './projectile_cover.js';
// 櫓の中の守り（makeInteriorGuards の射手）が、窓から見えない相手へ撃って己の櫓の壁に弾を止めるのを無くす（K1756-118・1/1 iMac JPjoy 二十一本目）。
//   敵を自分で探す道（army_think の候補）は interiorShotClear で窓を確かめるが、筋書きが fireGun・shoot を直に呼ぶ道は通らず、
//   上田は描かずの一本 441 秒で守りの弾 329 のうち 184 が手元八m 内の櫓の壁に止まり、「隅櫓の守り」は 126 発で当たり 0 だった。
//   直に呼ばれた時も同じ判定を通す：①その相手が窓から見えればそのまま ②見えなければ今の窓から見える近い敵兵へ ③一人も見えなければ、敵の見える空いた窓へ持ち場を移す（画に近い時は移さない）。
//   一発の強さ・込めの間・兵の数は変えない。本人へは振り向けない（本人を狙う間は戦の決まりのまま）。?k0101mado=0 で前
const OFF = typeof location !== 'undefined' && /[?&]k0101mado=0\b/.test(location.search);
const MDW_OFF = typeof location !== 'undefined' && /[?&]k0102mdw=0\b/.test(location.search);
const AWAY = 12, REACH = 70;   // 本人の十二m 内の味方へは振り向けない（外れ弾を増やさない）
const EYE = { naka: 0, team: 0, pos: null };
const open = (o) => o.alive && !o.gone && !o.isStruct && !o.isPlayer && !o.noTarget && !o.gunSpare && !o.invuln && !o.civ;
// p から o へ撃てるか：窓の判定に加え、手元の三・五m を弾と同じ当たり（筒先は体の右へ〇・一m）で確かめる（窓枠・柱に止まる線を落とす）
function through(army, u, p, o) {
  EYE.naka = u.naka; EYE.team = u.team; EYE.pos = p;
  if (!interiorShotClear(EYE, o)) return false;
  const dx = o.pos.x - p.x, dz = o.pos.z - p.z, L = Math.hypot(dx, dz) || 1, k = Math.min(1, 3.5 / L);
  const x = p.x + dz / L * 0.1, z = p.z - dx / L * 0.1, y = p.y + 1.46;
  return projectileCover(army, x, y, z, x + dx * k, y + (o.pos.y + 1.2 - y) * k, z + dz * k, EYE).q > 1;
}
// 窓 p から見える、いちばん近い敵兵
function seen(army, u, p) {
  let best = null, bd = REACH * REACH; const P = army.playerUnit;
  const list = army.units;
  for (let i = 0; i < list.length; i++) { const o = list[i];
    if (o.team === u.team || !open(o)) continue;
    const dx = o.pos.x - p.x, dz = o.pos.z - p.z, d = dx * dx + dz * dz; if (d >= bd) continue;
    if (P && P.team !== u.team && (o.pos.x - P.pos.x) ** 2 + (o.pos.z - P.pos.z) ** 2 < AWAY * AWAY) continue;
    if (!through(army, u, p, o)) continue;
    best = o; bd = d;
  }
  return best;
}
// 窓に据えた守りか（弾を、確かめたのと同じ線＝体の三十cm 前・目の高さから出す）
export const madoGuard = (u) => !OFF && !u.isPlayer && !!u._interiorGuard && !!u.perch && !!u.naka;
// 撃つ相手を返す。撃てなければ null（呼び手は撃たない）
export function madoTarget(army, u, t) {
  if (!madoGuard(u) || !t?.pos || t.isStruct || through(army, u, u.pos, t)) return t;
  if (u._madoT > army.time) return null;   // 見える相手の無い間は一秒に一度だけ探す（筋書きは毎コマ呼ぶ）
  u._madoT = army.time + 1;
  const o = seen(army, u, u.pos);
  if (o) { u.heading = Math.atan2(o.pos.x - u.pos.x, o.pos.z - u.pos.z); u._madoT = 0; return o; }
  if (!u.offscreen && u.camD < 25) return null;   // 目の前で窓から窓へ跳ばせない
  // 1/02 10 UTC クラウド 上田の持ち主（act --mobile 描かず 1000「兵が一息で飛んだ」3 回：隅櫓の守りの鉄砲が (-6,-47)↔(-2,-41) を行き来）：
  //   窓を移ると次の一秒に元の窓の方が見え、二つの窓の間を一息の跳びで往復した。映る所（画に入り六十m 内）では移さず、移した後は八秒 留める。
  //   移す時は筋書きの置き直しの印（warpedOnce）を立てる。?k0102mdw=0 で前
  if (!MDW_OFF && ((!u.offscreen && u.camD < 60) || u._madoMv > army.time)) return null;
  const I = army.interiorRooms?.find((r) => r.id + 1 === u.naka), lv = I?.levels.find((l) => l.shots?.includes(u.perch));
  if (!lv) return null;
  for (const s of lv.shots) {
    if (s === u.perch || army.units.some((x) => x !== u && x.alive && x.perch === s)) continue;
    const q = seen(army, u, s); if (!q) continue;
    u.perch = s; u.pos.set(s.x, s.y ?? u.pos.y, s.z); u.heading = Math.atan2(q.pos.x - s.x, q.pos.z - s.z);
    if (!MDW_OFF) { u._madoMv = army.time + 8; u.warpedOnce = true; }
    if (u.mesh) u.mesh.position.copy(u.pos);
    return null;   // 移った次の一秒から撃つ
  }
  u._madoT = army.time + 3;
  return null;
}
