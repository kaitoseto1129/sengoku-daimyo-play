// 信貴山 K1756-90：城に火の回った後の続きの三段（天守下の曲輪・土橋の殿・松永屋敷）の寄せを、本丸へ通じる道の上に組み、道を歩かせて本人へ寄せる。
//   根（12/29 描かずの記録 三本）：寄せは「本人から百二十m 先」の共通の決まりで城の外の斜面（(-26,21)・(88,-59)・(78,-18)・(105,-28)）に組まれ、
//   切岸と柵で本丸へ入れず、その場で足踏みしていた。段は本人の討ちでしか進まないので、本人は敵の居ない南口で一段百五十〜三百二十秒待った（文句「敵が来ない・何をすればいいか分からない」）。
//   直し：組む所を、西の帯道と南口をつなぐ本丸への道（flags.castleRoute）の上の「本人から六十m より遠く・画面に見えない」一番近い点にし、道の角をたどって来させる。
//   数・装い・強さ・台詞・任務・刻限は同じ。兵は増やさず、消さない。?k1756sg=0 で前
import { inViewSpot } from '../spawn_sight.js';
import { ROUTES } from '../castles/shigisan.js';

// 道の一番近い角。h（地面の高さ）を渡すと高さの差も数える：本丸の縁に居る者を、真下 15m の帯道の角と取り違えない
const near = (route, p, h) => { let b = 0, bd = Infinity; for (let i = 0; i < route.length; i++) { const d = Math.hypot(route[i][0] - p.x, route[i][1] - p.z) + (h ? 3 * Math.abs(h(route[i]) - h(p)) : 0); if (d < bd) { bd = d; b = i; } } return b; };
const takasa = (rt) => (NARABI ? (q) => (q.x === undefined ? rt.world.heightAt(q[0], q[1]) : rt.world.heightAt(q.x, q.z)) : null);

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

// 12/31 K1756-90 の残り（「家来を討て」の似た並び・?k1756sn=0 で前）：描かずの記録 七本で、三段とも相手が本人の前へ着かないまま百秒の刻切れで進む回が多かった（一本は 240 秒で本人の討ち 1）。
//   根① 道を歩く寄せを、共通の促し（b_depth.js nudge・k1489 の呼び寄せ・sgFarMore）が数秒ごとに「真っ直ぐ斬り掛かれ」へ戻し、本丸の 20〜40m 下の崖の下で足踏みさせていた → 道を歩く間は行軍の印を付けて任せる。
//   根② 三段とも「本丸で待って討つ」＝する事が同じで、相手がつづら道を登り切るまで空く → 討つ／口を守る／道を下って攻める に分ける。段の数・兵の数・強さ・刻限の決まりは同じ
export const NARABI = !/[?&]k1756sn=0(&|$)/.test(globalThis.location?.search || '');
export const KUCHI = { x: -30, z: -90 };    // 西の尾根道の角（本丸へ上がる手前・高さ 91m）
export const OBI = { x: -38, z: -132 };     // 西の帯道の下の角（高さ 79m）
// 続きの段の作りを替える（tokugawa_more.js needAct の spec.remake）。題・任務の一行・台詞は oda_more2.js の表のまま
export function remake(steps, DP) {
  const f = steps.filter((s) => s.kind === 'fight' && s._o);
  if (!NARABI || f.length !== 3) return steps;
  const [utsu, mamoru, kudaru] = f, o = mamoru._o;
  utsu._o.via = viaRoad;
  steps[steps.indexOf(mamoru)] = DP.hold({ at: KUCHI, label: '尾根道の角', r: 12, dur: 45, title: o.title, sub: o.sub, obj: o.obj, say: o.say, reward: o.reward,
    waves: [{ t: 0, foes: o.foes }, ...o.later.map((w) => ({ t: 14, say: w.say, foes: w.foes }))] });
  Object.assign(kudaru._o, { at: OBI, label: '西の帯道', via: viaRoad }); kudaru.limit = kudaru.max = 75;
  return steps;
}
// 本丸と帯道の間は高さ 15m の崖。本人が道の上の方に居る間は、行き先の印を道の次の角へ向ける
function viaRoad(rt, goal) {
  const R = rt.flags.castleRoute, P = rt.player?.u?.pos;
  if (!R?.length || !P || !goal) return null;
  const a = near(R, P, takasa(rt)), b = near(R, goal, takasa(rt));
  if (Math.abs(a - b) < 3 || Math.hypot(goal.x - P.x, goal.z - P.z) < 12) return null;
  // 印は足元でなく九 m より先の角へ
  let i = a; const st = b < a ? -1 : 1;
  do i += st; while (i !== b && Math.hypot(R[i][0] - P.x, R[i][1] - P.z) < 9);
  const q = R[i];
  const V = rt.flags._sgVia || (rt.flags._sgVia = { x: 0, z: 0 }); V.x = q[0]; V.z = q[1];
  return V;
}

export function born(rt, from, spec) {
  const F = rt.flags, P = rt.player?.u?.pos;
  if (!F.castleRoute?.length || !P || !spec?.name) return null;
  const R = road(F);
  const pi = near(R, P, takasa(rt));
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

// 道を歩く間の印：共通の促しに向け直させない
function aruki(g, on, rt) { g.noNudge = on; g._k712Walk = on; if (on) g._k712At = rt.t; }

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
    if (!g.count || g.routed || rt.t - e.t > 120) { if (NARABI) aruki(g, false, rt); L.splice(k, 1); continue; }
    if (g._dpFill) continue;
    const c = g.center(), go = () => { if (NARABI) aruki(g, false, rt); g.order = 'attack'; g.anchor.x = c.x; g.anchor.z = c.z; g.seekRange = Math.max(g.seekRange || 0, 40); g.focus = rt.player.u; g.onArrive = null; };
    if (Math.hypot(c.x - P.x, c.z - P.z) < 16) { go(); L.splice(k, 1); continue; }
    // 斬り合いや列の乱れで道の角を通り過ぎた組は、もう後ろにある角へ戻ろうとし続けて止まる → 今の所に一番近い角まで飛ばす
    if (NARABI && g.order === 'path' && g.path?.length) { const k = near(g.path.map((q) => (q.x === undefined ? q : [q.x, q.z])), c, takasa(rt)); if (k > (g.pathIdx || 0)) g.pathIdx = k; }
    if (g.order === 'path' && e.to === near(R, P, takasa(rt))) continue;
    // 初めと、本人が道の別の所へ移った時と、共通の促しで下知が替わった時だけ、道を引き直す
    const a = near(R, c, takasa(rt)), b = near(R, P, takasa(rt));
    if (a === b) { go(); L.splice(k, 1); continue; }
    e.to = b; g._k712Walk = false; g.dest = null; g.speed = 3.4;
    march(rt, g, a < b ? R.slice(a, b + 1) : R.slice(b, a + 1).reverse());
    if (NARABI) aruki(g, true, rt);
    g.onArrive = (q) => { if (NARABI) aruki(q, false, rt); q.order = 'attack'; q.seekRange = Math.max(q.seekRange || 0, 40); q.focus = rt.player.u; };
  }
}
