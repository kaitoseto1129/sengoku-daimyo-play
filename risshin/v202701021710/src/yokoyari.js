// ======================================================================
// 逆寄せの四波目「味方を連れて敵の横を突け」（1/02 客10・docs/specs/k0102_yokoyari.md・?k0102yy=1 の時だけ）
//  近くの味方の組へ寄る → 組が本人の足跡をなぞって付いて来る → 新手の脇（印）まで連れて行く → 半分以上が揃えば組が横から突っ込み、新手が浮き足立つ
//  足軽の弥五郎が下知するのではない：組頭に「案内せよ」と頼まれて先に立つ（どの立場でも合う）。兵は足さない・消さない
// ======================================================================
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const SIDE = [26, 20, 32], AHEAD = [18, 32, 4], NEAR = 9, WITH = 15, MAX_T = 90, MEN = 5;
const inUse = (u) => u.alive && !u.gone && !u.fleeing && !u.downed;

// 新手 c の脇：本人から見た新手の向きに直角な二つの側で、本人から歩いて届く所。組に近い側から
function sideSpot(rt, c, from, side) {
  const P = rt.player.u.pos, W = rt.world, lim = Math.min(rt.def?.moveLim || 1e9, (W?.half || 1e9) - 4) - 6;
  const dx = c.x - P.x, dz = c.z - P.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, y0 = W.heightAt(P.x, P.z);
  const l = (from.x - P.x) * -uz + (from.z - P.z) * ux, s0 = side || (l >= 0 ? 1 : -1);
  for (const f of AHEAD) for (const s of side ? [side] : [s0, -s0]) for (const k of SIDE) {
    const b = Math.min(f, L * 0.4), q = { x: c.x - ux * b - uz * k * s, z: c.z - uz * b + ux * k * s, y: 0, s };   // 新手は寄せて来るので、少し手前の脇
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || W.walkable?.(q.x, q.z) === false) continue;
    q.y = W.heightAt(q.x, q.z); if (Math.abs(q.y - y0) > 8) continue;
    let ok = true; for (let j = 1; j < 14 && ok; j++) if (W.walkable?.(q.x + (P.x - q.x) * j / 14, q.z + (P.z - q.z) * j / 14) === false) ok = false;
    if (ok && !rt.army.wallBetween?.(P, -1, q, false)) return q;
  }
  return null;
}
// 連れる者：本人から 6〜60m・新手から 24m より遠い名無しの徒の味方。一番近い一人の 24m 内から八人まで（どの組からも半分より多くは抜かない）。五人に足りなければ null（一秒後にまた見る）
//   味方の組はどれも騎馬・弓・将が混ざる（稲生・三方ヶ原で数えた）ので、組ごとではなく人で選び、一時の一組にして、終われば元の組へ返す
export function yyPick(rt, foe) {
  const pu = rt.player.u, P = pu.pos, L = [];
  for (const g of rt.army.groups || []) {
    if (g.team !== pu.team || g.civ || g.people || g.hidden || g.routed || g.noAI || g.isPlayerSquad || g.trailFollow || g.retreatOnly) continue;
    for (const u of g.units) {
      if (!inUse(u) || u.isPlayer || u.name || u.mounted || u.isStandard || u.stdHeld || u.perch || u.noTarget || (u.type !== 'ashigaru' && u.type !== 'samurai')) continue;
      const d = d2(u.pos, P); if (d > 76 || Math.abs(u.pos.y - P.y) > 5 || d2(u.pos, foe) < 24) continue;
      L.push({ u, d });
    }
  }
  L.sort((a, b) => a.d - b.d);
  let k = 0; for (const e of L) {
    if (e.d < 6) continue; if (e.d > 60 || k++ > 5) break;
    if (rt.army.wallBetween?.(P, -1, e.u.pos, false)) continue;
    const near = L.map((q) => ({ u: q.u, d: d2(q.u.pos, e.u.pos) })).filter((q) => q.d < 24).sort((a, b) => a.d - b.d), us = [], per = new Map();
    for (const q of near) { const g = q.u.group, n = per.get(g) || 0; if (n + 1 > Math.ceil(g.units.filter(inUse).length / 2)) continue; per.set(g, n + 1); us.push(q.u); if (us.length >= 8) break; }
    if (us.length < MEN) continue;
    const to = sideSpot(rt, foe, e.u.pos, 0); if (to) return { us, to };
  }
  return null;
}
export function yyStart(rt, pick) {
  const us = pick.us, a = us[0], g = rt.army.addGroup({ team: a.group.team, faction: a.group.faction, name: '横槍の組', order: 'hold', anchor: { x: a.pos.x, z: a.pos.z }, facing: a.group.facing, formation: 'column', colW: 2, width: 4, morale: 90, aggro: 8, seekRange: 10, noRout: true });
  g.noRelief = true; g.directOrders = true; g.stay = false;
  const was = us.map((u) => u.group), inv = [];
  for (let i = 0; i < us.length; i++) { const u = us[i], o = was[i]; o.units.splice(o.units.indexOf(u), 1); o.initial = Math.max(1, o.initial - 1); if (o.leader === u) o.leader = o.units.find((q) => q.alive) || null; u.group = g; u.slot = i; g.units.push(u); inv.push(!!u.invuln); u.invuln = true;   // 連れて行く間は討たれない（主の戦の残りの敵の中を通る。着いて突っ込めば普通に戻す）
    u.target = null; u.atk = null; u.swing = null; u.aiT = 0; }
  for (const o of new Set(was)) for (let i = 0; i < o.units.length; i++) o.units[i].slot = i;
  g.initial = us.length; g.leader = a;
  return { g, was, inv, us: us.slice(), x: pick.to.x, z: pick.to.z, s: pick.to.s, ph: 0, t: 0, chk: 0, n: 0, done: false, ok: false };
}
const withMe = (T, P) => { let n = 0; for (let i = 0; i < T.g.units.length; i++) { const u = T.g.units[i]; if (inUse(u) && d2(u.pos, P) < WITH) n++; } return n; };
// 毎コマ。終われば true
export function yyTick(rt, T, foe, dt) {
  if (T.done) return true;
  T.t += dt; if ((T.chk -= dt) > 0) return false; T.chk = 0.25;
  const g = T.g, pu = rt.player.u, P = pu.pos;
  if (g.routed || !(g.count >= 3) || T.t > MAX_T || !foe) { yyEnd(rt, T, false); return true; }
  if (T.ph === 0) {
    if (!(withMe(T, P) >= 3)) return false;
    T.ph = 1; rt.say('味方の兵', '心得た！　後に続くぞ', 2.6);
  }
  // 付き方は本人の組と同じ共通の口（army_think.js trailFollow＝足跡をなぞる・遅れたら駆ける）
  const h = pu.heading || 0;
  g.trailFollow = true; g.directOrders = true; g.order = 'follow'; g.anchor.x = P.x - Math.sin(h) * 3.5; g.anchor.z = P.z - Math.cos(h) * 3.5; g.facing = h; g.dest = null; g.path = null; g.catchUp = true; g.formation = 'column';
  // 新手が動けば脇の所も動く（四秒ごと・初めに決めた側のまま・本人が 45m 内に来たら動かさない＝追っても逃げる点にしない）
  if (!(T.mv > rt.t)) { T.mv = rt.t + 4; if (d2(T, P) > 45) { const q = sideSpot(rt, foe, P, T.s); if (q) { T.x = q.x; T.z = q.z; } } }
  T.n = withMe(T, P);
  if (T.n < Math.max(3, Math.ceil(g.count / 2)) || d2(T, P) > NEAR && d2(foe, P) > 13) return false;   // 脇に着くか、もう新手に触れる近さなら、そこから突く
  yyEnd(rt, T, true); return true;
}
// ok：横から突っ込ませる。だめな時は元の下知に戻す
export function yyEnd(rt, T, ok) {
  if (T.done) return;
  T.done = true; T.ok = !!ok;
  const g = T.g; g.trailFollow = false; g.noRout = false;
  for (let i = 0; i < T.us.length; i++) { const u = T.us[i]; u.invuln = T.inv[i]; u._sqCatch = false; if (u._sqRun0 != null) u.run = u._sqRun0; }
  if (ok) { g.order = 'attack'; g.seekRange = 50; g.aggro = 24; g.path = null; g.dest = null; } else yyBack(T);
}
// 生きている者を元の組へ返す（波が終わった時・連れて行けなかった時）。元の組が崩れて居なければ、そのまま一組で残る
export function yyBack(T) {
  if (T.back) return; T.back = true;
  for (let i = 0; i < T.us.length; i++) {
    const u = T.us[i], o = T.was[i]; if (!inUse(u) || u.group !== T.g || !o || o.routed || !(o.count > 0)) continue;
    T.g.units.splice(T.g.units.indexOf(u), 1); u.group = o; u.slot = o.units.length; o.units.push(u); o.initial++; u.target = null; u.aiT = 0;
  }
  const g = T.g; g.focus = null; if (g.units.length) { for (let i = 0; i < g.units.length; i++) g.units[i].slot = i; g.leader = g.units.find((u) => u.alive) || null; g.order = 'attack'; }
}
// 印：組に声を掛けるまでは組の真ん中、付いて来てからは新手の脇
export function yyPin(T) { if (T.ph) return T; const c = T.g.center?.(); return c || T; }
