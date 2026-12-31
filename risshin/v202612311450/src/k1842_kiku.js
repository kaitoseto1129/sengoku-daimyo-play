// K1842：能力カードの戦の中の効き（全戦共通の一か所）。表と選びは k1842_cards.js。
//   戦ごとのファイルは触らない。battle.js から三つだけ呼ぶ：組を作る時（k1842Squad）・組み上がった時（k1842Init）・毎コマ（k1842Tick）。
//   釦・札・字は足さない。知略の伏兵は今ある［指図］の「かかれ」で一度だけ出る（指図の無い位・組の無い戦では、初めに大勢と斬り合った時）。
//   札の無い戦では何も包まず、毎コマも一つの比べで戻る。
import { K1842, KIKU, battleCards, recordBattle } from './k1842_cards.js';
import { cmdTier } from './command_rank.js';
import { inFrameSpot } from './spawn_sight.js';
import { kakareNow } from './kakare.js';
import { load, BATTLES } from './state.js';
import { S } from './settings.js';
import { REALCAP_Q } from './device_tier.js';
import { sfx } from './audio.js';

const NOW = typeof location !== 'undefined' && /[?&]k1842now=1(&|$)/.test(location.search || '');   // 確かめ用：指図を待たずに伏兵（近づく試し kieru_gate.mjs は指図を出さないため）
const _a = {}, _b = {}, _c = {};   // 居場所の使い回しの溜め（一秒に四度の見回りで新しく作らない）
const cardsOf = (rt) => {
  if (rt._k42c) return rt._k42c;
  let c = [];
  if (K1842) { try { const s = rt.G?.practice || rt.G?.trialStep != null ? load(S.slot) : null; c = battleCards(rt, BATTLES[rt.index]?.id || rt.def?.id, s && !s.lord ? s : null); } catch (e) { console.warn('k1842', e); } }
  return (rt._k42c = new Set(c));
};

// 動員：始まりの自分の組だけ、人数を二割多く組む（戦が始まった後の組み直し・補充では増やさない）
export function k1842Squad(rt, list) {
  if (!K1842 || rt.ready || (rt.t || 0) > 1 || !cardsOf(rt).has('dou')) return list;
  let add = 0;
  const out = list.map((s) => { if (!(s.n > 0) || s.members) return s; const n = Math.max(s.n + (s.n >= 3 ? 1 : 0), Math.round(s.n * (1 + KIKU.dou.men))); add += n - s.n; return { ...s, n }; });
  rt._k42add = (rt._k42add || 0) + add;
  return out;
}

export function k1842Init(rt) {
  const C = cardsOf(rt); if (!C.size) return;
  const A = rt.army, P = rt.player, U = P.u, me = U.team;
  rt._k42 = { C, st: { add: rt._k42add || 0, men: 0, foe: 0, at: null, hold: 0 }, t: 0, gr: null, pend: 0, tries: 0, W: null };
  const bu = C.has('bu') ? 1 + KIKU.bu.me : 1, gate = C.has('waza') ? 1 + KIKU.waza.gate : 1;
  if (bu > 1 || gate > 1) {
    const dmg = A.damage;
    A.damage = function (t, a, src, ...r) {
      if (src && t && src.team === me) { if (t.isStruct) a *= gate; else if (src === U) a *= bu; }
      return dmg.call(this, t, a, src, ...r);
    };
  }
  if (C.has('waza')) {
    const re = A.startReload;
    A.startReload = function (u) { const v = re.call(this, u); if (u.team === me && !u.isPlayer) { const k = 1 - KIKU.waza.reload; u.cd *= k; if (u.reload) u.reload.dur *= k; } return v; };
  }
  if (C.has('tou')) { const od = rt.orderDelay; rt.orderDelay = function (...a) { return od.apply(this, a) * (1 - KIKU.tou.order); }; }
  if (C.has('chi')) {
    const cmd = P.command;
    P.command = function (id, ...a) { const v = cmd.call(this, id, ...a); if (id === 'attack' || id === 'focus' || id === 'fire') { const K = rt._k42; if (K && !rt.flags.k1842u && !(K.pend > rt.t)) { K.pend = rt.t + 20; K.tries++; } } return v; };
  }
  // 自分の組が無い戦（組を持たせない筋書き）の動員：一番近い味方の隊を、始まりの前に二割増やす
  if (C.has('dou') && !rt._k42add && !rt.squad?.length) {
    let g = null, d = 1e9; const c = {};
    for (const q of A.groups) { if (q.team !== me || q.isTomo || q.civ || !(q.count >= 5) || !q.units.some((u) => u.type === 'ashigaru')) continue; q.center(c); const e = Math.hypot(c.x - U.pos.x, c.z - U.pos.z); if (e < d) { d = e; g = q; } }
    if (g) { const n = Math.max(2, Math.round(g.count * KIKU.dou.men)); g.capKeep = makeRoom(rt, n).men || 2; const n0 = g.count; try { A.spawn(g, [{ type: 'ashigaru', n }]); rt._k42.st.add = g.count - n0; } catch (e) { console.warn('k1842', e); } }
  }
}

// 伏兵の出る所：敵の隊の横（だめなら斜め後ろ）で、画面の外か霧の奥・歩ける・塀や川の向こうでない・ほかの敵から離れた所
function flankSpot(rt, c) {
  const A = rt.army, W = rt.world, P = rt.player.u.pos, me = rt.player.u.team;
  const lim = Math.min(W?.def?.moveLim || rt.def?.moveLim || 176, (W?.half || 400) - 4) - 20;
  const base = Math.atan2(c.x - P.x, c.z - P.z), w = {};
  const ok = (x, z) => {
    if (Math.abs(x) > lim || Math.abs(z) > lim || W.walkable?.(x, z) === false || W.waterDepthAt?.(x, z) > 0.25) return false;
    if (Math.hypot(x - P.x, z - P.z) < 28 || inFrameSpot(rt, x, z, 14)) return false;
    try { if (A.wallBetween?.({ x, z }, -1, c)) return false; } catch (e) { return false; }
    const n = Math.ceil(Math.hypot(c.x - x, c.z - z) / 6); let run = 0;
    for (let i = 1; i < n; i++) { const t = i / n, px = x + (c.x - x) * t, pz = z + (c.z - z) * t; if (W.walkable?.(px, pz) === false || W.waterDepthAt?.(px, pz) > 0.6) { if (++run > 1) return false; } else run = 0; }
    for (const g of A.groups) if (g.team !== me && g.count && !g.civ) { g.center(w); if (Math.hypot(w.x - x, w.z - z) < 24) return false; }
    return true;
  };
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI * 0.35, -Math.PI * 0.35, Math.PI * 0.7, -Math.PI * 0.7]) for (const r of [50, 65, 85, 110]) {
    const x = c.x + Math.sin(base + a) * r, z = c.z + Math.cos(base + a) * r;
    if (ok(x, z)) return { x, z };
  }
  return null;
}
// 狙う敵の隊：近い順。崩れない決まりの隊（noRout）と七人に満たない隊は後回し
function foeGroup(rt, far, P = rt.player.u.pos) {
  const me = rt.player.u.team, c = _c; let best = null, bd = 1e9;
  for (const g of rt.army.groups) { if (g.team === me || g.civ || g.people || g.routed || g.hidden || !(g.count >= 4)) continue; g.center(c); const d = Math.hypot(c.x - P.x, c.z - P.z), s = d + (g.noRout ? 60 : 0) + (g.count < 7 ? 80 : 0); if (d < far && s < bd) { bd = s; best = g; } }
  return best;
}
// 伏兵の席：上限までの空きと、外してよい味方（画面の外か霧の奥・本人から 45m より先・名のある者と筋書きの隊と小さい隊は除く・隊に五人は残す）を遠い順に
function seats(rt) {
  const A = rt.army, U = rt.player.u, P = U.pos; if (!REALCAP_Q) return { room: KIKU.chi.men, go: [] };
  let alive = 0; for (const u of A.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
  const go = [];
  for (const g of A.groups) {
    if (g.team !== U.team || g.isPlayerSquad || g.isTomo || g.civ || g.hidden || g.noAI || g.capKeep || !(g.count > 5)) continue;
    let n = g.count - 5;
    for (let i = g.units.length - 1; i >= 0 && n > 0; i--) { const u = g.units[i];
      if (!u.alive || u.gone || u.name || u.type === 'busho' || u.isStruct || u.isTaisho || u === g.leader || u.fleeing || u.banner || u.look?.uma || u.target) continue;
      const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < 45 || inFrameSpot(rt, u.pos.x, u.pos.z, 3)) continue;
      go.push([d, u]); n--; }
  }
  return { room: Math.max(0, REALCAP_Q - alive), go: go.sort((a, b) => b[0] - a[0]).map((q) => q[1]) };
}
// n 人の席を作る：空きが足りない分だけ外す。足す人数はいつも「空き＋外した人数」まで＝立つ兵の合計は、上限か、足す前の数の大きい方を越えない
function makeRoom(rt, n, seat = seats(rt)) {
  const men = Math.min(n, seat.room + seat.go.length), out = seat.go.slice(0, Math.max(0, men - seat.room));
  for (const u of out) rt.army.despawn(u);
  return { men, out };
}
// 歩いて来る間だけ、席の空け（depth_reserve.js pruneFar・real_focus.js・関ヶ原の shedFar ほか）に外されない印。遠くて映っていないので真っ先に選ばれ、着く前に 10 人とも消えた。
//   敵に当たるか 90 秒経てば外す（席をふさぎ続けない）
const keepOn = (g, on) => { for (const u of g.units) u.keepReal = on; };
function hit(rt, K) {
  const W = K.W; W.done = true; keepOn(W.g, false);
  const c = W.foe.center({}), q = {}, a = W.g.center({});
  for (const g of rt.army.groups) if (g.team !== rt.player.u.team && g.count && !g.civ) { g.center(q); if (g === W.foe || Math.min(Math.hypot(q.x - c.x, q.z - c.z), Math.hypot(q.x - a.x, q.z - a.z)) <= KIKU.chi.near) { g.morale = Math.max(0, (g.morale ?? 70) - KIKU.chi.morale); K.st.foe++; } }
  K.st.hitAt = rt.t;
  sfx('toki', 0.5);
}
// 本人の通った跡（八m ごと・六十点まで）。場所を移された時は消す
function atoTick(rt, K) {
  const P = rt.player.u.pos, L = K.ato || (K.ato = []), q = L[L.length - 1], d = q ? Math.hypot(P.x - q.x, P.z - q.z) : 99;
  if (q && d > 30) { L.length = 0; if (K.W) K.W.i = -1; }
  if (d < 8) return;
  const n = L.length >= 60 ? L.shift() : {}; n.x = P.x; n.z = P.z; L.push(n); if (L.length === 60 && K.W?.i > 0) K.W.i--;
}
// 当てる敵が居ない伏兵は、本人の通った跡を辿って付いて来る（まっすぐ行くと川や崖で詰まる。立ち尽くさない・跳ばない・消さない）。近くに居る時と敵に触れた時は、その場で戦う
function tsuite(rt, K, W) {
  const g = W.g, P = rt.player.u.pos, a = g.center(_a), d = Math.hypot(a.x - P.x, a.z - P.z), L = K.ato || [];
  if (g.routed || d < (g._k42f ? 12 : 20) || rt.army.foeNear?.(g, 9)) { if (g._k42f || g.order !== 'attack') { g._k42f = 0; g.dest = null; g.order = 'attack'; } return; }
  if (!g._k42f || !(W.i >= 0)) { let b = 1e9; W.i = L.length; for (let i = 0; i < L.length; i++) { const e = Math.hypot(L[i].x - a.x, L[i].z - a.z); if (e <= b) { b = e; W.i = i; } } if (d < b) W.i = L.length; }
  while (W.i < L.length && Math.hypot(L[W.i].x - a.x, L[W.i].z - a.z) < 7) W.i++;
  const t = L[W.i] || P;
  g._k42f = 1; g.order = 'move'; if (!g.dest || Math.hypot(g.dest.x - t.x, g.dest.z - t.z) > 5) g.dest = { x: t.x, z: t.z };
  for (const u of g.units) u._catchRun = d > 30 ? 5 : 0;
}
function fuseTick(rt, K) {
  const F = rt.flags, U = rt.player.u;
  if (F.k1842u) {
    if (K.W && !K.W.done && rt.t - K.st.at > 90) keepOn(K.W.g, false);
    const W = K.W; if (!W || !W.g.count) return;
    if (W.done) { if (!foeGroup(rt, 60, W.g.center(_a))) tsuite(rt, K, W); else if (W.g._k42f) { W.g._k42f = 0; W.g.dest = null; W.g.order = 'attack'; } return; }
    if (!W.foe.count || W.foe.routed) { const n = foeGroup(rt, 160, W.g.center(_a)); if (n) { W.foe = n; W.g.order = 'move'; W.g._k42f = 0; } else { tsuite(rt, K, W); return; } }   // 狙いの隊が先に崩れたら、次に近い敵の隊へ
    const a = W.g.center(_a), b = W.foe.center(_b), d = Math.hypot(a.x - b.x, a.z - b.z);
    // 狙いの隊に限らず、初めにぶつかった敵の隊で横を突いた事にする（途中で別の隊に当たる・狙いが動く）
    if (d < 16) for (const u of W.g.units) u._catchRun = 0;
    if (d < 16 || (rt.army.foeNear?.(W.g, 9) && (W.foe = foeGroup(rt, 45, a) || W.foe))) { W.g.dest = null; W.g.order = 'attack'; hit(rt, K); }
    else { if (W.g.order !== 'move') W.g.order = 'move'; if (!W.g.dest || Math.hypot(W.g.dest.x - b.x, W.g.dest.z - b.z) > 5) W.g.dest = { x: b.x, z: b.z }; }
    return;
  }
  // 指図で合図できない戦（組が無い・号令の無い位）：初めて大勢の敵と近くで向き合った時
  if (!(K.pend > rt.t) && rt.t > 30 && (cmdTier(rt) < 1 || !rt.squad?.some((u) => u.alive)) && foeGroup(rt, 26)) { K.pend = rt.t + 20; K.tries++; }
  if (NOW && rt.t > 4) { K.pend = rt.t + 1; K.tries = 9; }
  if (!(K.pend > rt.t)) return;
  const foe = foeGroup(rt, 110); if (!foe || (foe.count < 7 && K.tries < 3)) return;   // 残り数人の隊に使い切らない。三度の合図の後は小さい隊でも出す
  const seat = seats(rt); if (seat.room + seat.go.length < (K.tries >= 3 ? 4 : KIKU.chi.men)) return;
  const s = flankSpot(rt, foe.center({})); if (!s) return;   // 出せる所が無ければ、合図から 20 秒は探し直す。それでも無ければ次の指図で
  const A = rt.army, mate = A.groups.find((g) => g.team === U.team && g.count && !g.isTomo && !g.civ && g.faction) || U.group || {};
  // 兵の上限（REALCAP_Q・既定 150）は越えない：足りない席の分だけ、画面の外・霧の奥に居る味方の名の無い兵を、遠い順に遠景へ戻す（討死には数えない。units.js despawn）
  const { men, out } = makeRoom(rt, KIKU.chi.men, seat);
  const c = foe.center({}), face = Math.atan2(c.x - s.x, c.z - s.z);
  const g = A.addGroup({ team: U.team, faction: mate.faction, name: '伏兵', formation: 'line', order: 'move', facing: face, anchor: { x: s.x, z: s.z }, aggro: 14, seekRange: 40, speed: 4.2, popOk: true, noGuard: true, noRetinue: true });
  g.popOk = g.noGuard = g.noRetinue = true; g.dest = { x: c.x, z: c.z }; g.morale = 95;
  g.capKeep = men;   // 空けた席の分だけを通す（戦がもともと上限を越えている時に、二人に削られない。立つ兵の合計は増えない）
  A.spawn(g, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: men - 2 }]);
  F.k1842u = 1; K.W = { g, foe, done: false }; K.st.at = rt.t; K.st.men = g.count; K.st.out = out.length; K.st.outSeen = out.filter((u) => inFrameSpot(rt, u.pos.x, u.pos.z, 1)).length; K.st.dist = Math.round(Math.hypot(s.x - U.pos.x, s.z - U.pos.z)); K.st.seen = g.units.filter((u) => u.pos && inFrameSpot(rt, u.pos.x, u.pos.z, 1)).length;   // 出た時に画面に映っていた人数（0 の筈。確かめの道具が読む）
  keepOn(g, true);
  g.footRunCap = 4.2; for (const u of g.units) u._catchRun = 5;   // 徒の駆け足（army_groups.js marchPace）
  kakareNow(g);   // 伏兵は歩いて寄せず、初めから駆ける（kakare.js の歩みの上限を外す）
  if (NOW) globalThis.__k1842st = K.st;
  sfx('sig_hora', 0.5);
}

export function k1842Tick(rt, dt) {
  const K = rt._k42; if (!K || rt.over) return;
  const P = rt.player, C = K.C;
  // 技：本人の込めも同じだけ早く
  if (C.has('waza')) { const g = P.gunReload || 0, d = g - (K.gr || 0); if (d > 0 && d < 0.2 && g < 1) P.gunReload = Math.min(0.999, g + d * (1 / (1 - KIKU.waza.reload) - 1)); K.gr = P.gunReload || 0; }
  if ((K.t -= dt) > 0) return;
  K.t = 0.25;
  if (C.has('bu')) for (const g of rt.squadGroups || []) if (!g._k42b) { g._k42b = 1; g.dmgMult = (g.dmgMult ?? 1) * (1 + KIKU.bu.kumi); }
  // 統率：減った士気の二割をその場で戻す。筋書きが一度に大きく下げた分（退く場面）は戻さない
  if (C.has('tou')) for (const g of rt.army.groups) {
    if (g.team !== P.u.team || !g.count) continue;
    const m = g.morale, l = g._k42m;
    if (l != null && m < l && l - m < 25 && !g.routed) { const b = (l - m) * KIKU.tou.hold; g.morale = m + b; K.st.hold += b; }
    g._k42m = g.morale;
  }
  if (C.has('chi')) try { atoTick(rt, K); fuseTick(rt, K); } catch (e) { rt.flags.k1842u = 1; K.W = null; console.warn('k1842', e); }
}

// 戦の終わり（main.js endBattle）：遊んだ戦と討った武将を札の元に覚える
export function k1842Record(G, def, tracker, id) {
  if (!K1842 || !G || G.lord || !def || def.dojo || def.town || def.onlineMatch || def.mapCastle) return;
  recordBattle(id, (tracker?.busho || []).map((q) => (typeof q === 'string' ? q : q?.name || '')));
}
