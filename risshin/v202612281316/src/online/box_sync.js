// K580 持ち物の箱（risshin_online_v1）を持ったまま書く画面が、開いた後に届いた分を消さない部品（?k1226tsu=0 で前＝持っている物を丸ごと書く）。
//   loadOnline が渡した物ごとに「読んだ時の箱」を覚え、書く前と、ほかの所が書いた時に、今の箱へ自分が変えた所だけを当て直す（物はその場で書き換える）。
//   小判などの数は差（使えば減ったまま・届けば足したまま）を当てる。大きい方を取る形にはしない。
import { testQueryOk } from '../platform.js';
const ON = () => !(/[?&]k1226tsu=0(&|$)/.test(globalThis.location?.search || '') && testQueryOk());
const seen = new WeakMap();   // 物 → { raw: 合わせた時の箱の字, snap: その中身の字 }
let live = [];   // 持たれているかもしれない物（弱い参照。無い端末は新しい 40 件）
const hold = (o) => (typeof WeakRef === 'function' ? new WeakRef(o) : { deref: () => o });

export const tracked = (o) => ON() && seen.has(o);
export function track(o, raw, snap) {
  if (!ON() || !o || typeof o !== 'object') return o;
  if (!seen.has(o)) {
    live = live.filter((r) => r.deref());
    if (typeof WeakRef !== 'function') live = live.slice(-39);
    live.push(hold(o));
  }
  seen.set(o, { raw, snap: snap ?? JSON.stringify(o) });
  return o;
}
export const all = () => live.map((r) => r.deref()).filter(Boolean);

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
function eq(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const k = Object.keys(a).filter((x) => a[x] !== undefined), l = Object.keys(b).filter((x) => b[x] !== undefined);
  return k.length === l.length && k.every((x) => eq(a[x], b[x]));
}
const SUM = /^(toyo\.kin|toyo\.seals|bank\.seals|matchBook\.zeni|pvpGames|toyo\.tickets\.[^.]+|toyo\.bought\.[^.]+|matchBook\.record\.[^.]+)$/;   // 差を当てる数
const COUNT = /^(bank|toyo)\.owned\.[^.]+$/;   // 持っている人の数（減らない）
const LIST = /(^|\.)(owned|fav|kobanLog|log|hist|titles|flags|paid|seen|kinWas|days)$/;   // 足し引きする並び
function mergeList(b, m, t) {
  const bag = (a) => a.map((x) => JSON.stringify(x));
  const bs = bag(b), ms = bag(m), out = bag(t);
  const rest = ms.slice();
  for (const x of bs) { const i = rest.indexOf(x); if (i >= 0) rest.splice(i, 1); else { const j = out.indexOf(x); if (j >= 0) out.splice(j, 1); } }   // 自分が外した物
  for (const x of rest) if (!out.includes(x)) out.push(x);   // 自分が足した物
  return out.map((x) => JSON.parse(x));
}
// b＝読んだ時、m＝自分、t＝今の箱
function merge(b, m, t, path) {
  if (eq(m, b)) return t;
  if (eq(t, b)) return m;
  if (typeof m === 'number' && typeof t === 'number') {
    if (SUM.test(path)) return Math.max(0, t + m - (Number(b) || 0));
    if (COUNT.test(path)) return Math.max(t, m);
  }
  if (isObj(m) && isObj(t)) {
    const out = {};
    for (const k of new Set([...Object.keys(t), ...Object.keys(m)])) {
      const v = merge(b?.[k], m[k], t[k], path ? `${path}.${k}` : k);
      if (v !== undefined) out[k] = v;
    }
    return out;
  }
  if (Array.isArray(m) && Array.isArray(t) && LIST.test(path)) return mergeList(Array.isArray(b) ? b : [], m, t);
  return m;
}
export function merged(base, mine, theirs) {
  const out = merge(base, mine, theirs, '');
  // 同じ取引を両方が足していた時は、一度だけにする
  for (const [tx, v] of Object.entries(mine.toyo?.txKin || {})) {
    if (base.toyo?.credited?.[tx] || !theirs.toyo?.credited?.[tx] || !out.toyo) continue;
    out.toyo.kin = Math.max(0, out.toyo.kin - v[0]);
    if (out.toyo.bought?.[v[1]] > 0) out.toyo.bought[v[1]]--;
  }
  // 登用の箱の写し（武将印）は手持ちの帳に合わせる
  if (out.toyo && out.bank && mine.toyo?.seals === mine.bank?.seals) out.toyo.seals = out.bank.seals;
  return out;
}
// 画面が中の箱（toyo・bank）を握っているので、物を替えずに中身を合わせる
function into(a, b) {
  for (const k of Object.keys(a)) if (!(k in b)) delete a[k];
  for (const [k, v] of Object.entries(b)) {
    if (eq(a[k], v)) continue;
    if (isObj(a[k]) && isObj(v)) into(a[k], v);
    else if (Array.isArray(a[k]) && Array.isArray(v)) a[k].splice(0, a[k].length, ...v);
    else a[k] = v;
  }
}
// 今の箱の字 raw を o へ当てる。norm は読んだ時と同じ並べ直し
export function pull(o, raw, norm) {
  if (!ON() || !o) return;
  const r = seen.get(o);
  if (r && r.raw === raw) return;
  let t; try { t = JSON.parse(raw); } catch (e) { return; }
  if (!isObj(t)) return;
  if (!r) {   // 読まずに作った箱（家を選んだ時）：家を選ぶ前に持っていた小判などは引き継ぐ
    if (o.house && !t.house) for (const [k, v] of Object.entries(norm(t))) if (!(k in o)) o[k] = v;
    return;
  }
  const theirs = norm(t), snap = JSON.stringify(theirs);
  into(o, merged(JSON.parse(r.snap), o, theirs));
  seen.set(o, { raw, snap });
}
