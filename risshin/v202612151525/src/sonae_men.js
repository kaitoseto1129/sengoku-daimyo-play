// 備の人数の札（kaito 12/14「わずかな人数の組が多い」・全戦共通）。
//   本物の兵（250 人まで）は戦場の何十分の一しか居ないので、組の本物の数をそのまま札にすると「わずか」「数人」ばかりになる。
//   札には、その組が背負う備の名目の人数（数百〜数千）を出す。本物の兵・勝ち負け・bot には何も足さない（見せる札だけ）。
//   ① 陣立ての表（def.depth・army_depth）の備に結んだ組は、その備の men（減った分も）。
//   ② それ以外は、その側の総勢（army_scale.js の ARMY_STRENGTH、無ければ def.force の始めの数）を、始めの本物の数の割合で分ける。
//      一つの組の下限は二百（備の小さい物でも数百）。始めの数に対して減った割合だけ減らす。
//   大将の名の無い組は、同じ側の一番近い名のある将の手（「〇〇の手」）として名を出す（gunbai.js）。
import { ARMY_STRENGTH } from './army_scale.js';
import { jpNum } from './bhelp.js';

const MIN_MEN = 200;
const LIGHT_W = 1 / 3;
const C = new WeakMap();   // rt → { base: Map(g → 始めの本物の数), side: [総勢, 総勢], real: [本物, 本物], bound: Map(g → 備) }

function setup(rt) {
  let S = C.get(rt);
  if (S && S.units === rt.army?.units) return S;
  S = { units: rt.army?.units, base: new WeakMap(), side: [0, 0], real: [0, 0], bound: new WeakMap(), lightBase: new WeakMap() };
  C.set(rt, S);
  const key = rt.def?.key;
  const st = ARMY_STRENGTH[key];
  let f = null;
  try { f = rt.def?.force?.(rt) || null; } catch (e) { f = null; }
  for (const g of rt.army?.groups || []) {
    if (!g.count || g.civ || g.people || g.isRunner) continue;
    const k = g.team === 0 ? 0 : 1;
    S.base.set(g, g.count); S.real[k] += g.count;
  }
  // 遠くの軽い大軍も同じ側の総勢を分け合う（見た目の兵の数の三分の一を重みに。本物の兵は一人で備の前の列を背負う）
  for (const A of rt.world?.armies || []) {
    const n = (A.n || 0) * LIGHT_W;
    if (n <= 0) continue;
    S.lightBase.set(A, n);
    S.real[lightSide(rt, A)] += n;
  }
  for (let k = 0; k < 2; k++) {
    const fromForce = f ? (k ? f.b0 ?? f.b : f.a0 ?? f.a) : 0;
    const n = (st && st[k]) || (fromForce > S.real[k] * 3 ? fromForce : 0) || S.real[k] * 40;
    S.side[k] = Math.max(n, MIN_MEN);
  }
  // 陣立ての表で本物の隊に結んだ備
  const V = rt.flags?.depth;
  if (V) for (const D of [V.A, V.B]) for (const s of D?.sonae || []) {
    if (!s.o?.bind) continue;
    let g = null;
    try { g = s.o.bind(rt); } catch (e) { g = null; }
    if (g && typeof g === 'object') S.bound.set(g, s);
  }
  return S;
}

// 組（本物の兵の隊）の名目の人数
export function groupMen(rt, g) {
  if (!g || !rt?.army) return 0;
  const alive = g.count || 0;
  if (alive <= 0) return 0;
  const B = g.butai || g.sonae?.b;
  if (B && B.aliveNominal) return Math.max(alive, Math.round(B.aliveNominal()));
  const S = setup(rt);
  const s = S.bound.get(g);
  if (s && s.men > 0) return Math.max(alive, Math.round(s.men));
  let base = S.base.get(g);
  if (!base) { base = alive; S.base.set(g, base); S.real[g.team === 0 ? 0 : 1] += base; }
  const k = g.team === 0 ? 0 : 1;
  const share = Math.max(MIN_MEN, S.side[k] * base / Math.max(1, S.real[k]));
  return Math.max(alive, Math.round(share * Math.min(1, alive / base)));
}

function lightSide(rt, A) {
  if (A.team !== undefined) return A.team === 0 ? 0 : 1;
  const sd = rt.def?.sides || {};
  return sd.b && A.mon === sd.b.mon ? 1 : 0;
}
// 遠くの軽い大軍の名目の人数（n は今の見た目の兵の数）
export function armyMen(rt, A, n) {
  if (!A || !(n > 0)) return 0;
  const S = setup(rt);
  let base = S.lightBase.get(A);
  if (!base) { base = Math.max(n, A.n || 0) * LIGHT_W; S.lightBase.set(A, base); S.real[lightSide(rt, A)] += base; }
  const k = lightSide(rt, A);
  const share = Math.max(MIN_MEN, S.side[k] * base / Math.max(1, S.real[k]));
  return Math.max(n, Math.round(share * Math.min(1, n * LIGHT_W / base)));
}

// 名目の人数の札：約三百・約千五百・約二万（数の大きさが一目で分かる短い字）
export function menHint(n) {
  n = Math.round(n || 0);
  if (n <= 0) return '—';   // 12/15 kaito「『姿なし』という字は出さない」
  if (n < 100) return '数十';
  let r;
  if (n < 1000) r = Math.round(n / 100) * 100;
  else if (n < 2000) r = Math.round(n / 500) * 500;
  else if (n < 10000) r = Math.round(n / 1000) * 1000;
  else if (n < 20000) r = Math.round(n / 5000) * 5000;
  else r = Math.round(n / 10000) * 10000;
  return '約' + jpNum(r);
}
