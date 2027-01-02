// 1/1 自動の目「本来の場面との違い」根①（docs/status/me_findings.md・65 戦のうち約 40 戦）：
//   守る札（守れ・防げ・食い止めよ・待て）と走る札（退け・運べ・届けよ・渡れ・向かえ）の間、本人の周りに味方の組も寄せ手も来ず、ひとりで野を歩く・立つ。
//   皆が通る一か所＝右上の札（mission_guide.js currentObjective）の字で、守る・走る札の間だけ一秒ごとに見る：
//   ① 本人の 25m 内に味方（本人の組の外）が六人に満たなければ、150m 内の近い味方の組を二つまで本人の左右へ付ける（k652_escort.js と同じ付け方）。
//      札が替われば付けた組の下知と持ち場を元へ返す（筋書きの組・持ち場の組・大将の組・行軍の途中の組は付けない）。
//   ② 札が十秒より長く続き、本人の 30m 内に戦える敵の居ない時が十五秒続いたら、寄せ手を一度だけ寄せる：
//      先に 30〜220m に居る名の無い敵の組（all_out.js の movable と同じ物差し）を十二人まで「的は本人」でかからせ、無ければ見えない所（spawn_sight.js）から
//      名の無い新手を一組（十二人まで・上限 250 の空きの内・一戦に六組まで）。次の寄せまで四十秒あける。
//   戦う札（討て・崩せ…）・休みの段・幕間・選びの札の間は何もしない。段は進めない（本人が動かないと進まない K780 はそのまま）。
//   ?k0101tsure=1 の時だけ（既定は切。良い手本の田野・根白坂が濃くなりすぎないかを天王寺の関所で見てから既定に）。
import { currentObjective } from './mission_guide.js';
import { combatTask } from './mission_pin_target.js';
import { allOutMovable, allOutCharge } from './all_out.js';
import { enemyGroup, k712March } from './bhelp.js';
import { k830WaveSpot } from './spawn_sight.js';
import { JIKAN } from './k780_jikan.js';

const ON = typeof location !== 'undefined' && /[?&]k0101tsure=1\b/.test(location.search);
const GUARD = /守れ|守る|守り抜|守り通|守りきれ|防げ|防ぐ|防ぎ|食い止め|支えよ|支えろ|支える|持ちこたえ|持ち堪え|踏みとどま|踏み止ま|止めよ|止めろ|止める|待て|固めよ/;
const RUN = /退け(?!よ)|退き|退く|引け|逃げ|落ち延|運べ|運ぶ|届け|渡れ|向かえ|駆けつけ|駆け付け|急げ|戻れ|走れ|抜けよ|抜けろ|合流/;
// 走る札のうち寄せ手を寄せてよいのは退き・運び・落ち延びだけ（本陣へ向かう・合流するなどの陣中の道は味方を付けるだけで敵は寄せない）
const RUN_FOE = /退け(?!よ)|退き|退く|引け|逃げ|落ち延|運べ|運ぶ|届け|抜けよ|抜けろ/;
const T = { ALLY_R: 25, ALLY_MIN: 6, ALLY_FAR: 150, FOE_R: 30, FOE_FAR: 220, ALONE: 15, AGE: 10, GAP: 40, SPAWN_MAX: 6, N: 12 };
const OFF = [[-6, 2], [6, 2]];

export function tsureKind(rt) {
  const o = currentObjective(rt), t = o?.text || '';
  if (!t || combatTask(rt)) return null;
  if (GUARD.test(t)) return 'guard';
  if (RUN.test(t)) return 'run';
  return null;
}

function st(rt) { return rt._k0101 || (rt._k0101 = { key: '', t0: 0, alone: 0, last: -99, sp: 0, esc: [], log: [], tick: 0 }); }

function release(S) {
  for (const e of S.esc) {
    const g = e.g;
    g.order = e.order; g.fixed = e.fixed; g.dest = e.dest; g.onArrive = e.onArrive; g.stay = e.stay; g.speed = e.speed; g.seekRange = e.seekRange;
    if (e.anchor) g.anchor = e.anchor; else g.anchor = null;
    g._k0101 = false;
  }
  S.esc = [];
}

function escortable(rt, g, me, why) {
  if (g.team !== me.team || g.isPlayerSquad || g.isRunner || g.civ || g.people || g.routed || g.count < 3 || !g.center) return false;
  const W = (k) => { if (why) why[k] = (why[k] || 0) + 1; return false; };
  if (g._fjR?.stayPut) return W('表');
  if (g.stay) return W('据');   // fixed（持ち場の形を保つ印）は付けてよい（all_out.js の movable と同じ）。札が替われば持ち場へ返す
  if (g.garrison || g.guard || g.guardOn || g.onArrive || g.dispatch || g.retreatOnly || g.histStay || g.noAI || g.siegeAI) return W('筋');
  if (g === rt.hostGroup || g === rt.tomoGroup) return W('供');
  // 守る相手（堤の人夫・荷駄・使者など戦わない組）は持ち場から動かさない（忍：堤の人夫を本人の脇へ連れ出していた）
  if (g.aggro === 0 || /人夫|荷駄|使者|百姓|普請|運び|舟手/.test(g.name || '')) return W('守');
  if (g.path?.length && !(g.pathIdx >= g.path.length)) return W('道');
  for (const u of g.units) if (u.alive && (u.isTaisho || u.oTaisho)) return W('将');
  return true;
}

function escortTick(rt, S, me) {
  let near = 0;
  for (const u of rt.army.units) {
    if (!u.alive || u.team !== me.team || u === me || u.civ || u.fleeing || u.group?.isPlayerSquad) continue;
    if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < T.ALLY_R && ++near >= T.ALLY_MIN) break;
  }
  const p = me.pos, yaw = rt.player.yaw ?? 0, cs = Math.cos(yaw), sn = Math.sin(yaw);
  if (near < T.ALLY_MIN && S.esc.length < 2) {
    const have = new Set(S.esc.map((e) => e.g));
    const why = S.whyDone === S.key ? null : {};
    const gs = rt.army.groups.filter((g) => !have.has(g) && escortable(rt, g, me, why))
      .map((g) => { const c = g.center(); return { g, d: Math.hypot(c.x - p.x, c.z - p.z) }; }).filter((o) => o.d < (S.key.startsWith('run') ? 70 : T.ALLY_FAR)).sort((a, b) => a.d - b.d).slice(0, 2 - S.esc.length);
    if (why && !gs.length) { S.whyDone = S.key; S.log.push(`${rt.t | 0}:付無[${Object.entries(why).map(([k, v]) => k + v).join('')}]`); }
    for (const { g } of gs) {
      S.esc.push({ g, fixed: g.fixed, order: g.order, dest: g.dest, onArrive: g.onArrive, stay: g.stay, speed: g.speed, seekRange: g.seekRange, anchor: g.anchor ? { x: g.anchor.x, z: g.anchor.z } : null });
      g._k0101 = true;
      S.log.push(`${rt.t | 0}:付${g.name || '組'}${g.count}`);
    }
  }
  S.esc = S.esc.filter((e) => { if (e.g.routed || !e.g.count) { e.g._k0101 = false; return false; } return true; });
  S.esc.forEach((e, k) => {
    const g = e.g, c = g.center(), d = Math.hypot(c.x - p.x, c.z - p.z);
    const [ox, oz] = OFF[k], x = p.x + ox * cs + oz * sn, z = p.z - ox * sn + oz * cs;
    // 走る札は本人（駆けて 6〜7m/s）に追いつけるよう速め、守る札は元の歩み
    g.speed = d > 10 ? Math.max(e.speed || 3, S.key.startsWith('run') ? 7.5 : 5.4) : (S.key.startsWith('run') ? Math.max(e.speed || 3, 5.5) : (e.speed || 3));
    g.order = 'attack'; g.fixed = false; g.dest = null; g.onArrive = null; g.stay = false;
    g.seekRange = 14; g.aggro = Math.max(g.aggro || 0, 10);
    if (!g.anchor) g.anchor = { x, z }; else { g.anchor.x = x; g.anchor.z = z; }
  });
}

function foeOk(o) { return o.alive && !o.fleeing && !o.isStruct && !o.noTarget && !o.civ; }

function pull(rt, S, me) {
  const cand = [];
  for (const g of rt.army.groups) {
    if (g.team === me.team || g.civ || g.routed || !g.count) continue;
    let x = 0, z = 0, n = 0, named = false;
    for (const u of g.units) { if (!u.alive || u.fleeing) continue; n++; x += u.pos.x; z += u.pos.z; if (u.name) named = true; }
    if (n < 2 || named) continue;
    const d = Math.hypot(x / n - me.pos.x, z / n - me.pos.z);
    if (d < T.FOE_R || d >= T.FOE_FAR) continue;
    let ok = false; try { ok = allOutMovable(rt, g, { lord: null }); } catch (e) { ok = false; }
    if (ok) cand.push({ g, d, n });
  }
  cand.sort((a, b) => a.d - b.d);
  let sum = 0; const took = [];
  for (const c of cand) { if (sum >= T.N || took.length >= 3) break; took.push(c); sum += c.n; }
  if (sum >= 6) {
    for (const c of took) { allOutCharge(c.g, c.d + 20, 'k0101', rt); c.g.focus = me; c.g.allOutRun = true; }
    S.log.push(`${rt.t | 0}:寄${took.length}組${sum}人${Math.round(took[0].d)}m`);
    return true;
  }
  if (S.sp >= T.SPAWN_MAX) return false;
  let live = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && u.type !== 'dummy') live++;
  if (rt.def.k780Live) live = rt.def.k780Live(rt, live);
  const n = Math.min(T.N, JIKAN.CAP - live - 2);
  if (n < 6) { S.log.push(`${rt.t | 0}:満${live}`); return false; }
  const at = k830WaveSpot(rt, true);
  if (!at) { S.log.push(`${rt.t | 0}:所無`); return false; }
  let fac;
  for (const u of rt.army.units) if (u.alive && u.team !== me.team && u.faction) { fac = u.faction; break; }
  fac = fac || rt.def?.sides?.b?.faction;
  const sam = Math.max(1, Math.round(n * 0.2));
  const g = enemyGroup(rt, { name: '新手', faction: fac, order: 'attack', anchor: at, popOk: true, capKeep: n, aggro: 30, seekRange: 80, width: 10, morale: 70 },
    [{ type: 'samurai', n: sam }, { type: 'ashigaru', n: n - sam }]);
  if (!g) return false;
  g.capKeep = n; g._k0101new = true; g.allOutRun = true; g.focus = me;
  k712March(rt, g, { x: me.pos.x, z: me.pos.z });
  S.sp++;
  S.log.push(`${rt.t | 0}:出${g.count || n}人${Math.round(Math.hypot(at.x - me.pos.x, at.z - me.pos.z))}m`);
  return true;
}

export function tsureTick(rt, dt) {
  if (!ON || !rt || rt.over || rt.ended || rt.def?.town || rt.def?.dojo || rt.aftermath || rt.flags?.ending) return;
  const me = rt.player?.u;
  if (!me?.alive || !rt.army) return;
  const S = st(rt);
  if ((S.tick -= dt) > 0) return;
  S.tick = 1;
  const stopped = rt.choice || rt.player.cine || (rt.prelude && rt.prelude !== 'done') || rt.tut || rt.tutPause || rt.deployment || rt.hud?.introWaiting || rt.flags?.dp?.cur?.s?.kind === 'rest';
  const kind = stopped ? null : tsureKind(rt);
  const key = kind ? kind + ':' + (currentObjective(rt)?.text || '') : '';
  if (key !== S.key) { release(S); S.key = key; S.t0 = rt.t; S.alone = 0; if (kind) S.log.push(`${rt.t | 0}:${kind === 'guard' ? '守' : '走'}`); }
  if (!kind) return;
  escortTick(rt, S, me);
  const foe = rt.army.nearestEnemy?.(me, T.FOE_R, foeOk);
  S.alone = foe ? 0 : S.alone + 1;
  if (kind === 'run' && !RUN_FOE.test(currentObjective(rt)?.text || '')) return;
  if (rt.t - S.t0 >= T.AGE && S.alone >= T.ALONE && rt.t - S.last >= T.GAP) {
    if (pull(rt, S, me)) { S.last = rt.t; S.alone = 0; } else S.alone = T.ALONE - 10;
  }
}
