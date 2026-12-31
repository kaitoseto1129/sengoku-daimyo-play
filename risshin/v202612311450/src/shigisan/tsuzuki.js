// 信貴山 K1756-90：城に火の回った後の続きの三段（天守下の曲輪・土橋の殿・松永屋敷）の寄せを、本丸へ通じる道の上に組み、道を歩かせて本人へ寄せる。
//   根（12/29 描かずの記録 三本）：寄せは「本人から百二十m 先」の共通の決まりで城の外の斜面（(-26,21)・(88,-59)・(78,-18)・(105,-28)）に組まれ、
//   切岸と柵で本丸へ入れず、その場で足踏みしていた。段は本人の討ちでしか進まないので、本人は敵の居ない南口で一段百五十〜三百二十秒待った（文句「敵が来ない・何をすればいいか分からない」）。
//   直し：組む所を、西の帯道と南口をつなぐ本丸への道（flags.castleRoute）の上の「本人から六十m より遠く・画面に見えない」一番近い点にし、道の角をたどって来させる。
//   数・装い・強さ・台詞・任務・刻限は同じ。兵は増やさず、消さない。?k1756sg=0 で前
import { inViewSpot } from '../spawn_sight.js';
import { ROUTES } from '../castles/shigisan.js';

const near = (route, p) => { let b = 0, bd = Infinity; for (let i = 0; i < route.length; i++) { const d = Math.hypot(route[i][0] - p.x, route[i][1] - p.z); if (d < bd) { bd = d; b = i; } } return b; };

// 組む所を探す道：北の屋敷から尾根を下り、下の曲輪・西の帯道を経て南口まで（本人が道の途中に居て六十m 先がみな見える時に、北の尾根の陰から来させる）
function road(F) {
  if (F._sgRoadAll?.src === F.castleRoute) return F._sgRoadAll;
  const y = ROUTES.find((r) => r.id === 'yashiki')?.pts || [], out = [];
  for (let i = Math.min(4, y.length - 1); i > 0; i--) {
    const a = y[i], b = y[i - 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
    for (let k = 0; k < n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  out.push(...F.castleRoute); out.src = F.castleRoute;
  return (F._sgRoadAll = out);
}

export function born(rt, from, spec) {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (!F.castleRoute?.length || !P || !spec?.name) return null;
  const R = road(F);
  const pi = near(R, P);
  let best = -1, bd = Infinity;
  for (let i = 0; i < R.length; i++) {
    if (Math.hypot(R[i][0] - P.x, R[i][1] - P.z) < 60 || rt.world.walkable?.(R[i][0], R[i][1]) === false) continue;
    const d = Math.abs(i - pi);
    if (d < bd && !inViewSpot(rt, R[i][0], R[i][1], 8)) { bd = d; best = i; }
  }
  if (best < 0) return null;
  (F._sgRoad || (F._sgRoad = [])).push({ name: spec.name, i: best, t: rt.t });
  return { x: R[best][0], z: R[best][1] };
}

// 一秒に一度：道の上に組んだ寄せを、道の角の順に本人の所まで歩かせる。着くか本人の十六m 内へ来たら斬り掛かる
export function tick(rt, march) {
  const F = rt.flags, L = F._sgRoad;
  if (!L?.length || rt.t < (F._sgRoadT || 0)) return;
  F._sgRoadT = rt.t + 1;
  const R = road(F), P = rt.player.u.pos, gs = F.dp?.cur?.groups;
  for (let k = L.length - 1; k >= 0; k--) {
    const e = L[k];
    if (!e.g) { e.g = gs?.find((g) => g && g.name === e.name && !g._sgRd); if (!e.g) { if (rt.t - e.t > 20) L.splice(k, 1); continue; } e.g._sgRd = true; }
    const g = e.g;
    if (!g.count || g.routed || rt.t - e.t > 120) { L.splice(k, 1); continue; }
    if (g._dpFill) continue;
    const c = g.center(), go = () => { g.order = 'attack'; g.anchor.x = c.x; g.anchor.z = c.z; g.seekRange = Math.max(g.seekRange || 0, 40); g.focus = rt.player.u; g.onArrive = null; };
    if (Math.hypot(c.x - P.x, c.z - P.z) < 16) { go(); L.splice(k, 1); continue; }
    if (g.order === 'path' && e.to === near(R, P)) continue;
    // 初めと、本人が道の別の所へ移った時と、共通の促しで下知が替わった時だけ、道を引き直す
    const a = near(R, c), b = near(R, P);
    if (a === b) { go(); L.splice(k, 1); continue; }
    e.to = b; g._k712Walk = false; g.dest = null; g.speed = 3.4;
    march(rt, g, a < b ? R.slice(a, b + 1) : R.slice(b, a + 1).reverse());
    g.onArrive = (q) => { q.order = 'attack'; q.seekRange = Math.max(q.seekRange || 0, 40); q.focus = rt.player.u; };
  }
}
