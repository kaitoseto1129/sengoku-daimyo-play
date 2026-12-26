// 途中の記録（battle_checkpoint.js）に、この戦で本人がもう挙げた数（討ち取り・手柄）を持たせて戻す（12/25・docs/status/jpjoy/tsuzuki_uchi_1225.md）。?k1225seiseki=0 で前
//   前は「途中から続ける」と討ち取りが 0 に戻り、戦功の元（首・証人の記録 meritKills・戦功の記録 tracker）も空から数え直していた。
//   - 記録に入れるのは数と短い名前だけ（兵や形は入れない）。戻す時は足さずに置き換える＝同じ記録から何度続けても同じ数
//   - 古い記録（欄が無い）・壊れた欄は、読める物だけ戻して、あとは今の値のまま
//   - 結果の札まで進んで精算した戦の記録からは数を外す（seisekiDrop。G.life・戦功・銭へ二度入らないように）
import { fiveGoals } from './goals5.js';

const ON = !/[?&]k1225seiseki=0(&|$)/.test(globalThis.location?.search || '');

const INTS = ['commands', 'kills', 'blocks', 'parries', 'thirds', 'guarded', 'cavStops'];
const REALS = ['taken', 'dist', 'fireTaken'];
const COUNTS = ['ashigaru', 'samurai', 'heads', 'subKills', 'flank', 'rescue', 'denrei', 'flag', 'point', 'capture'];
const BIG = 1e5, HUGE = 1e8;

const num = (v, max = BIG) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? v : undefined);
const int = (v, max) => { const n = num(v, max); return n === undefined ? undefined : Math.floor(n); };
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const str = (v) => typeof v === 'string' && v.length > 0 && v.length <= 80;
const strs = (v, n = 40) => (Array.isArray(v) ? v.filter(str).slice(0, n) : []);
const here = (u) => !!u && u.alive && !u.fled && !u.fleeing;

// ---------------- 書く ----------------
// 首・証人の記録（battle_merit.js）を、今の時点で手柄になる物だけ [身分, 名, 首袋, 証人, 誰, 人数] の行にまとめる
//   首袋 0 無し・1 味方が持つ・2 本人が持つ。誰 0 本人・1 組の者
function meritRows(list) {
  const by = new Map();
  for (const r of list || []) {
    const who = r.src?.isPlayer ? 0 : r.src?.isSub ? 1 : -1;
    if (who < 0 || !r.foe) continue;
    const t = r.foe.type === 'busho' ? 'b' : r.foe.type === 'samurai' ? 's' : 'a';
    const name = String(r.foe.name || '').slice(0, 40);
    const bag = r.head && here(r.carrier) ? (r.carrier.isPlayer ? 2 : 1) : 0;
    const wit = r.witnesses?.some(here) ? 1 : 0;
    if (!bag && !wit && !(who === 0 && t === 'b' && name)) continue;   // まだ手柄にならない（亡骸は続けた後には無い）
    const key = JSON.stringify([t, name, bag, wit, who]);
    by.set(key, (by.get(key) || 0) + 1);
  }
  return [...by].slice(0, 120).map(([k, n]) => [...JSON.parse(k), n]);
}

function snapshot(rt) {
  const S = {}, s = rt.stats || {};
  S.s = {};
  for (const k of INTS) if (s[k]) S.s[k] = s[k];
  for (const k of REALS) if (s[k]) S.s[k] = Math.round(s[k] * 10) / 10;
  if (s.by) S.s.by = { ...s.by };
  const t = rt.tracker;
  if (t) {
    const c = {};
    for (const k of COUNTS) if (t.c?.[k]) c[k] = t.c[k];
    S.t = {
      c, busho: strs(t.busho), side: strs(t.side), violations: strs(t.violations),
      specials: (t.specials || []).filter((x) => x && str(x.label) && !x.goalSteps).slice(0, 40).map((x) => ({ label: x.label, pts: x.pts })),
      pursuits: t.pursuits || 0, boldWins: t.boldWins || 0,
    };
    if (t.tegara) S.t.tegara = { zako: t.tegara.zako, named: t.tegara.named, boss: !!t.tegara.boss };
  }
  const first = rt.meritFirstSpear;
  S.m = {
    rows: meritRows(rt.meritKills), bag: rt.meritBagCount || 0, br: rt.meritBreaks?.length || 0, st: rt.meritStops || 0,
    fs: !first ? 0 : first.src?.isPlayer && first.witnesses?.some(here) ? 1 : 2,
    fh: !rt.meritFirstHead ? 0 : rt.meritFirstHead.src?.isPlayer ? 1 : 2,
  };
  if (rt._pur) S.p = { kills: rt._pur.kills || 0, flag: !!rt._pur.flag };
  const g = rt._g5;
  if (g) S.g = { own: strs([...(g.own || [])], 60), dead: strs([...(g.dead || [])], 60), deep: !!g.deep };
  return S;
}

// writeCheckpoint の記録へ足す欄。続ける前（rt.resumeCp が残る間）の書き足しは、読んだ記録の数をそのまま持ち越す
export function seisekiOf(rt) {
  if (!ON) return undefined;
  try {
    const se = rt.resumeCp ? rt.resumeCp.se : snapshot(rt);
    return se ? { se } : undefined;
  } catch (e) { return undefined; }
}

// ---------------- 戻す ----------------
function putStats(rt, s) {
  if (!isObj(s) || !rt.stats) return;
  // 書く時は 0 の欄を省く。欄ごと無い古い記録とは se の有無で分かれるので、ここでは無い欄は 0
  for (const [keys, read] of [[INTS, int], [REALS, (v) => num(v, HUGE)]]) {
    for (const k of keys) {
      const v = s[k] === undefined ? 0 : read(s[k]);
      if (v !== undefined && (v > 0 || rt.stats[k] !== undefined)) rt.stats[k] = v;
    }
  }
  if (isObj(s.by)) {
    const by = {};
    for (const [k, v] of Object.entries(s.by).slice(0, 12)) if (/^[a-z][a-z0-9_]{0,15}$/.test(k) && int(v) !== undefined) by[k] = int(v);
    rt.stats.by = by;
  }
}

// 中身を入れ替える（入れ物は同じまま）
function fill(list, items) { list.length = 0; for (const x of items) Array.prototype.push.call(list, x); }
// 戻した働きと同じ名の物は、続けた後にもう一度やっても足さない（段を始めからやり直すので、済んだ脇の働きがまた起きる事がある）
function once(list, keyOf) {
  const had = new Set(list.map(keyOf));
  Object.defineProperty(list, 'push', { configurable: true, writable: true, enumerable: false, value(...xs) { return Array.prototype.push.apply(this, xs.filter((x) => !had.has(keyOf(x)))); } });
}

function putTracker(rt, T) {
  const t = rt.tracker;
  if (!isObj(T) || !t) return;
  if (isObj(T.c) && t.c) for (const k of COUNTS) { const v = T.c[k] === undefined ? 0 : int(T.c[k]); if (v !== undefined && k in t.c) t.c[k] = v; }
  for (const k of ['busho', 'side', 'violations']) if (Array.isArray(T[k]) && Array.isArray(t[k])) fill(t[k], strs(T[k]));
  if (Array.isArray(t.side)) once(t.side, (x) => x);
  if (Array.isArray(T.specials) && Array.isArray(t.specials)) {
    fill(t.specials, T.specials.filter((x) => isObj(x) && str(x.label) && typeof x.pts === 'number' && Number.isFinite(x.pts) && Math.abs(x.pts) <= 1000).slice(0, 40).map((x) => ({ label: x.label, pts: x.pts })));
    once(t.specials, (x) => x?.label);
  }
  for (const k of ['pursuits', 'boldWins']) { const v = int(T[k], 100); if (v !== undefined) t[k] = v; }
  if (isObj(T.tegara)) t.tegara = { zako: int(T.tegara.zako) || 0, named: int(T.tegara.named) || 0, boss: T.tegara.boss === true };
}

// 行から首・証人の記録を作り直す（亡骸は無いので「場を去った敵」。証人は結果まで帰って来る者として置く）
function putMerit(rt, m) {
  if (!isObj(m)) return;
  const me = rt.player?.u;
  if (!me) return;
  const witness = { alive: true, fled: false, fleeing: false };
  if (Array.isArray(m.rows)) {
    const out = [];
    for (const row of m.rows.slice(0, 120)) {
      if (!Array.isArray(row)) continue;
      const [t, name, bag, wit, who, n] = row, count = int(n, 3000);
      if (!['a', 's', 'b'].includes(t) || typeof name !== 'string' || name.length > 40 || ![0, 1, 2].includes(bag) || ![0, 1].includes(wit) || ![0, 1].includes(who) || !count) continue;
      for (let i = 0; i < count && out.length < 3000; i++) {
        const foe = { type: t === 'b' ? 'busho' : t === 's' ? 'samurai' : 'ashigaru', name, alive: false, gone: true, team: me.team === 0 ? 1 : 0, id: `cpse${out.length}`, pos: { x: 0, y: 0, z: 0 }, group: null };
        out.push({ foe, src: who === 0 ? me : { isSub: true, kills: 0 }, head: bag > 0, carrier: bag === 2 ? me : bag === 1 ? witness : null, witnesses: wit ? [witness] : [] });
      }
    }
    rt.meritKills = out;
  }
  const bag = int(m.bag, 100), br = int(m.br, 100), st = int(m.st, 100);
  if (bag !== undefined) rt.meritBagCount = bag;
  if (br !== undefined) rt.meritBreaks = Array.from({ length: br }, () => 4);
  if (st !== undefined) rt.meritStops = st;
  if (m.fs === 1) rt.meritFirstSpear = { src: me, witnesses: [witness] };
  else if (m.fs === 2) rt.meritFirstSpear = { src: {}, witnesses: [] };
  if (m.fh === 1) rt.meritFirstHead = { src: me };
  else if (m.fh === 2) rt.meritFirstHead = { src: {} };
}

function putGoals(rt, g) {
  if (!isObj(g) || !Array.isArray(g.own) || !Array.isArray(g.dead)) return;
  if (!rt._g5) fiveGoals(rt);
  const G = rt._g5;
  if (!G) return;
  G.own = new Set(strs(g.own, 60)); G.dead = new Set(strs(g.dead, 60)); G.deep = g.deep === true;
}

// checkpointTick が applyCheckpoint の前と後（after=true）に呼ぶ。数（stats）は段を流し直す前にも入れる：
//   段の始まりで「ここから何人」の元を覚える戦が、0 を元にしないように
export function seisekiResume(rt, cp, after = false) {
  const se = ON && isObj(cp?.se) ? cp.se : null;
  if (!se) return;
  try {
    putStats(rt, se.s);
    if (!after) return;
    putTracker(rt, se.t); putMerit(rt, se.m);
    if (isObj(se.p)) rt._pur = { t: 0, chase: 0, counted: false, turnT: -99, said: -99, n: rt.tracker?.pursuits || 0, kills: int(se.p.kills) || 0, flag: se.p.flag === true };
    putGoals(rt, se.g);
  } catch (e) { console.error('途中の数の戻し', e); }
}

// 結果へ進んで精算した戦の記録は、段の続きに使えても数は持ち越さない（main.js endBattle。記録を消さない時だけ呼ぶ）
export function seisekiDrop(rt, read, adopt) {
  const cp = read();
  if (!cp?.se || cp.id !== (rt.def?.key || rt.def?.id || String(rt.index))) return;
  const next = { ...cp, at: (cp.at || 0) + 1 };
  delete next.se;
  adopt(next);
}
