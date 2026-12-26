// 保存本体を変えず、題と持ち込みの入口で記録の形を確かめる。
import { RANKS, SCENARIOS, ITEMS, migrate, clearSave, save as stateSave } from './state.js';
const object = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const number = (v, min = 0, max = Number.MAX_SAFE_INTEGER) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
const list = (g, key, check) => g[key] === undefined || Array.isArray(g[key]) && g[key].every(check);
// 古い保存には無くてよい欄：無い（null も）か、有限の数・字だけを通す。札に挟む欄なので型を見る
const optNum = (v) => v == null || Number.isFinite(v);
const optStr = (v) => v == null || typeof v === 'string';
const SOLDIER_NUMS = ['loyal', 'wound', 'drill', 'woundPen'];
// 直す時は、人や行を捨てずに、型の違う欄だけを落とす（無ければ城下で作り直される）
const dropBad = (o, keys, ok) => { if (object(o)) for (const k of keys) if (!ok(o[k])) delete o[k]; };
// 家臣の札に出る欄の型。無い（null も）欄はそのまま通し、有って型の違う欄だけを直す（家臣の行は捨てない）
const optNums = (v) => v == null || object(v) && Object.values(v).every(optNum);
const KERAI = {
  id: optStr, name: optStr, tr: optStr, from: optStr, gou: optStr, lastGrowth: optStr, left: optStr, role: optStr, arm: optStr,
  loy: optNum, pay: optNum, battles: optNum, kills: optNum, deadAt: optNum, skills: optNums, skillMerit: optNums, dutyCounts: optNums,
  alive: (v) => v == null || typeof v === 'boolean', s: (v) => v == null || Array.isArray(v) && v.every(optNum),
};
const okKerai = (k) => object(k) && Object.keys(KERAI).every((f) => KERAI[f](k[f]));
// 型の違う欄を、家臣の札と戦が壊れない初めの値にする（表に無い欄は落とす）
function fixKerai(k, i) {
  const first = { id: `kr${i}`, name: '名もなき家臣', loy: 50, pay: 0, battles: 0, kills: 0, role: null, alive: !!k.alive,
    s: Array.from({ length: 4 }, (_, j) => (Array.isArray(k.s) && Number.isFinite(k.s[j]) ? k.s[j] : 40)) };
  for (const f of Object.keys(KERAI)) if (!KERAI[f](k[f])) { if (Object.hasOwn(first, f)) k[f] = first[f]; else delete k[f]; }
  return k;
}
// 天下の地図の記録の字（鍵も）から、札の形を崩す三つの字だけを全角にする。正しい記録の字には無いので変わらない
const tame = (s) => s.replace(/[<>"]/g, (c) => ({ '<': '＜', '>': '＞', '"': '”' }[c]));
export function tameText(v) {
  if (typeof v === 'string') return tame(v);
  if (!v || typeof v !== 'object') return v;
  for (const k of Object.keys(v)) {
    const x = tameText(v[k]), nk = Array.isArray(v) ? k : tame(k);
    if (nk !== k) { delete v[k]; v[nk] = x; } else if (x !== v[k]) v[k] = x;
  }
  return v;
}
export const saveKey = (slot) => 'sengoku-risshin-save-v1' + (slot ? `-s${slot}` : '');
// 筋書きの名は、表が自分で持つ物だけ（constructor・toString などを通さない）
const scenarioOf = (g) => { const k = g.scenario || 'okehazama'; return typeof k === 'string' && Object.hasOwn(SCENARIOS, k) ? SCENARIOS[k] : null; };
export function validProgress(g) {
  if (!object(g) || g.practice || typeof g.name !== 'string' || !g.name.trim()) return false;
  const sc = scenarioOf(g);
  if (!sc || !Number.isInteger(g.rank) || !RANKS[g.rank] || !Number.isInteger(g.battle) || g.battle < 0 || g.battle > sc.battles.length) return false;
  if (!['normal', 'easy', 'hard'].includes(g.difficulty || 'normal')) return false;
  for (const key of ['kan', 'merit', 'actions']) if (!number(g[key])) return false;
  if (!number(g.superior, 0, 100) || !object(g.stats) || !['spear', 'vit', 'lead'].every((k) => number(g.stats[k], 1))) return false;
  if (!Array.isArray(g.owned) || !g.owned.every((id) => Object.hasOwn(ITEMS, id)) || !object(g.equip)) return false;
  for (const key of ['weapon', 'hat', 'body', 'arm', 'thigh', 'shin', 'coat']) {
    const id = g.equip[key];
    if (id == null && !['weapon', 'hat', 'body'].includes(key)) continue;
    if (!Object.hasOwn(ITEMS, id) || ITEMS[id].slot !== key || !g.owned.includes(id)) return false;
  }
  if (!list(g, 'roster', (r) => object(r) && typeof r.id === 'string' && typeof r.name === 'string' && ['spear', 'bow', 'gun', 'cavalry'].includes(r.kind) && typeof r.alive === 'boolean' && number(r.battles) && number(r.kills))) return false;
  if (!list(g, 'roster', (r) => SOLDIER_NUMS.every((k) => optNum(r[k])))) return false;
  if (!list(g, 'journal', (r) => object(r) && typeof r.s === 'string' && (r.t === undefined || typeof r.t === 'string') && optStr(r.m))) return false;
  if (!list(g, 'history', (r) => r == null || object(r) && number(r.total) && Number.isInteger(r.rankAfter) && !!RANKS[r.rankAfter] && optStr(r.grade))) return false;
  if (!list(g, 'titles', (v) => typeof v === 'string') || !list(g, 'grades', (v) => v == null || typeof v === 'string') || !list(g, 'best', (v) => v == null || number(v))) return false;
  for (const key of ['rel', 'life', 'talked']) if (g[key] !== undefined && !object(g[key])) return false;
  if (g.life && !Object.values(g.life).every((v) => number(v))) return false;
  if (g.rel && !Object.values(g.rel).every((v) => object(v) && number(v.trust, 0, 100) && number(v.like, 0, 100) && optNum(v.respect) && optNum(v.wary))) return false;
  if (!optStr(g.aijirushi) || !optStr(g.lordTitle)) return false;
  if (g.kerai != null && !(Array.isArray(g.kerai) && g.kerai.every(okKerai))) return false;
  if (g.japan !== undefined && (!object(g.japan) || typeof g.japan.scn !== 'string' || !number(g.japan.turn) || !object(g.japan.own) || !list(g.japan, 'log', (r) => object(r) && typeof r.s === 'string' && number(r.t)) || !list(g.japan, 'moves', object))) return false;
  return true;
}
// 確かめを通った最後の記録（-ok）。state.js の save は「今」と「一つ前（-bak）」しか持たず、
// 一度でも形の崩れた記録を書くと、次の保存で -bak も崩れた物に替わる（10/24 Lancers：Android の森部で落ちた後「記録を読めません」で最初から）。
// そこで確かめを通った時だけ -ok に写し、今と -bak が読めない時の三つ目の戻り先にする。
const OK = '-ok';
export function keepGood(g) {
  try {
    if (!g || g.practice) return;
    const text = JSON.stringify(g);
    if (validProgress(JSON.parse(text))) localStorage.setItem(saveKey(g.slot ?? 0) + OK, text);
  } catch (e) { /* 容量が足りない時も遊びは続ける */ }
}
// 保存を呼ぶ側はこれを使う（state.js の save の後に、確かめを通った写しを残す）
export function safeSave(g) { stateSave(g); keepGood(g); }
// 形の小さな崩れ（数の範囲・知らない品・名簿の一人）だけなら、記録を捨てずに直して読む。
// 名・筋書き・身分・戦の番号が読めない物は直さない（別の記録と取り違えないため）
const clampNum = (v, min, max, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
export function repairProgress(raw) {
  try {
    const g = JSON.parse(JSON.stringify(raw));
    if (!object(g) || g.practice || typeof g.name !== 'string' || !g.name.trim()) return null;
    const sc = scenarioOf(g);
    if (!sc || !Number.isInteger(g.rank) || !RANKS[g.rank] || !Number.isInteger(g.battle) || g.battle < 0 || g.battle > sc.battles.length) return null;
    if (!['normal', 'easy', 'hard'].includes(g.difficulty || 'normal')) g.difficulty = 'normal';
    for (const key of ['kan', 'merit', 'actions']) g[key] = clampNum(g[key], 0, Number.MAX_SAFE_INTEGER, 0);
    g.superior = clampNum(g.superior, 0, 100, 50);
    if (!object(g.stats)) g.stats = {};
    for (const k of ['spear', 'vit', 'lead']) g.stats[k] = clampNum(g.stats[k], 1, Number.MAX_SAFE_INTEGER, 1);
    g.owned = (Array.isArray(g.owned) ? g.owned : []).filter((id) => typeof id === 'string' && Object.hasOwn(ITEMS, id));
    if (!object(g.equip)) g.equip = {};
    const base = { weapon: 'spear0', hat: 'hat0', body: 'body0' };
    for (const key of ['weapon', 'hat', 'body', 'arm', 'thigh', 'shin', 'coat']) {
      const id = g.equip[key];
      if (id == null && !base[key]) { g.equip[key] = null; continue; }
      if (Object.hasOwn(ITEMS, id) && ITEMS[id].slot === key && g.owned.includes(id)) continue;
      g.equip[key] = base[key] || null;
      if (base[key] && !g.owned.includes(base[key])) g.owned.push(base[key]);
    }
    const keep = (key, check, fix) => { if (g[key] === undefined) return; g[key] = Array.isArray(g[key]) ? (fix ? g[key].map((r) => (check(r) ? r : fix)) : g[key].filter(check)) : []; };
    if (Array.isArray(g.roster)) for (const r of g.roster) dropBad(r, SOLDIER_NUMS, optNum);
    if (Array.isArray(g.journal)) for (const r of g.journal) dropBad(r, ['m'], optStr);
    if (Array.isArray(g.history)) for (const r of g.history) dropBad(r, ['grade'], optStr);
    if (!optStr(g.aijirushi)) g.aijirushi = null;
    if (!optStr(g.lordTitle)) delete g.lordTitle;
    if (g.kerai != null) g.kerai = (Array.isArray(g.kerai) ? g.kerai : []).filter(object).map(fixKerai);
    keep('roster', (r) => object(r) && typeof r.id === 'string' && typeof r.name === 'string' && ['spear', 'bow', 'gun', 'cavalry'].includes(r.kind) && typeof r.alive === 'boolean' && number(r.battles) && number(r.kills));
    keep('journal', (r) => object(r) && typeof r.s === 'string' && (r.t === undefined || typeof r.t === 'string'));
    keep('history', (r) => r == null || object(r) && number(r.total) && Number.isInteger(r.rankAfter) && !!RANKS[r.rankAfter], null);
    keep('titles', (v) => typeof v === 'string');
    keep('grades', (v) => v == null || typeof v === 'string', null);
    keep('best', (v) => v == null || number(v), null);
    for (const key of ['rel', 'life', 'talked']) if (g[key] !== undefined && !object(g[key])) g[key] = {};
    if (g.life) for (const k of Object.keys(g.life)) g.life[k] = clampNum(g.life[k], 0, Number.MAX_SAFE_INTEGER, 0);
    if (g.rel) for (const k of Object.keys(g.rel)) { const v = g.rel[k]; dropBad(v, ['respect', 'wary'], optNum); g.rel[k] = object(v) ? { ...v, trust: clampNum(v.trust, 0, 100, 45), like: clampNum(v.like, 0, 100, 50) } : { trust: 45, like: 50 }; }
    if (g.japan !== undefined && (!object(g.japan) || typeof g.japan.scn !== 'string' || !number(g.japan.turn) || !object(g.japan.own) || !list(g.japan, 'log', (r) => object(r) && typeof r.s === 'string' && number(r.t)) || !list(g.japan, 'moves', object))) delete g.japan;
    return validProgress(g) ? g : null;
  } catch (e) { return null; }
}
// どの確かめで落ちたか（直しの手掛かり。題の画面で読めなかった時だけ記す）
function badWhy(raw) {
  const fixed = repairProgress(raw);
  if (!fixed) return 'core';
  return Object.keys(fixed).filter((k) => JSON.stringify(fixed[k]) !== JSON.stringify(raw[k])).join(',').slice(0, 120) || '?';
}
export function readProgress(slot) {
  let bad = false;
  const raws = [];
  try {
    for (const suffix of ['', '-bak']) {
      const text = localStorage.getItem(saveKey(slot) + suffix);
      if (!text) continue;
      bad = true;
      try { const raw = JSON.parse(text); if (validProgress(raw)) return { game: migrate(raw), recovered: !!suffix, bad: false }; raws.push(raw); } catch (e) { /* 控えも確かめる */ }
    }
    // 今と一つ前がどちらも読めない時だけ、形の小さな崩れを直して読み、だめなら確かめを通った最後の写しへ戻る（消した記録は -ok からよみがえらせない）
    if (bad) {
      try { localStorage.setItem('risshin-save-bad', JSON.stringify({ at: Date.now(), slot, why: raws.length ? badWhy(raws[0]) : 'json' })); } catch (e) { /* 記せなくてよい */ }
      for (const raw of raws) { const g = repairProgress(raw); if (g) return { game: migrate(g), recovered: true, bad: false }; }
      const okText = localStorage.getItem(saveKey(slot) + OK);
      if (okText) { try { const raw = JSON.parse(okText); if (validProgress(raw)) return { game: migrate(raw), recovered: true, bad: false }; } catch (e) { /* 次へ */ } }
    } else localStorage.removeItem(saveKey(slot) + OK);
  } catch (e) { return { game: null, bad: true }; }
  return { game: null, bad };
}
export function progressStored(g) {
  try { return localStorage.getItem(saveKey(g.slot)) === JSON.stringify(g); } catch (e) { return false; }
}
export function progressDeleted(slot) {
  try { return localStorage.getItem(saveKey(slot)) === null && localStorage.getItem(saveKey(slot) + '-bak') === null; } catch (e) { return false; }
}
export function validExtra(ex) {
  if (ex == null) return true;
  if (!object(ex)) return false;
  if (ex.dojo != null && !number(Number(ex.dojo))) return false;
  if (ex.zk != null) {
    if (!object(ex.zk)) return false;
    for (const key of ['met', 'ach', 'at']) {
      if (ex.zk[key] !== undefined && !object(ex.zk[key])) return false;
      if (ex.zk[key] && !Object.values(ex.zk[key]).every((v) => key === 'at' ? typeof v === 'string' : number(v))) return false;
    }
    if (ex.zk.n !== undefined && (!object(ex.zk.n) || !Object.values(ex.zk.n).every((v) => number(v)))) return false;
  }
  return true;
}

export function deleteProgress(slot) { clearSave(slot); try { localStorage.removeItem(saveKey(slot) + OK); } catch (e) { /* noop */ } return progressDeleted(slot); }
