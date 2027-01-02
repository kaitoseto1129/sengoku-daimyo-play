// K1842（kaito 12/29「知略、動員力など能力がそれぞれあるから、能力を取り入れて合戦に有利になるなど、メリットが欲しい。能力カードできなのを作ったら」）
//   一人用の合戦に持って行く能力カードの表（型・効き目・誰がどの型か・持っている札・選んだ札）。戦の中の効きは k1842_kiku.js、武将の型の表は k1842_who.js（支度の画面だけが読む）、選ぶ画面は k1842_ui.js。
//   数はこの一つの表だけ。型は登用の武将 619 人の七つの能力（statsOf）と戦法から導く。登用の率・値段・保存（state.js）は触らない。?k1842=0 で前。
//   紙：docs/specs/k1842_nouryoku_1229.md
import { SCENARIOS, ladderStep, scenarioKey } from './state.js';
import { TEGARA_LADDER } from './merit.js';
import { tokuStep } from './tokugawa_line.js';

const Q = typeof location === 'undefined' ? '' : location.search || '';
export const K1842 = !/[?&]k1842=0(&|$)/.test(Q);
const FORCE_STEP = +(/[?&]k1842step=([1-5])(&|$)/.exec(Q)?.[1] || 0);            // 確かめ用：位
const FORCE_KATA = /[?&]k1842card=([a-z,]+)(&|$)/.exec(Q)?.[1]?.split(',') || null;   // 確かめ用：型（chi,dou,bu,tou,waza）

// ---- 効き目の表（どれも 10〜20%。強さは型だけで決まり、武将の格では変わらない＝登用で引いた者が有利にならない） ----
export const KIKU = {
  chi: { men: 10, morale: 15, near: 30, hiru: 0.2, sec: 60, far: 80 },   // 伏せていた味方の人数・敵の隊の士気を下げる点（百点のうち）・一緒に揺れる近さ m・ひるんだ敵の隊の与える傷を減らす分・ひるむ秒・指図の届く遠さ m
  dou: { men: 0.2 },                               // 始まりの自分の組の人数
  bu: { me: 0.15, kumi: 0.15 },                    // 自分の一撃・組の押し
  tou: { hold: 0.2, order: 0.2 },                  // 味方の備の士気の減り・指図の届く遅れ
  waza: { gate: 0.15, reload: 0.15 },               // 門・柵・船の構えを壊す力・鉄砲の込めの時
};
export const KATA5 = [
  { id: 'chi', ja: '知略', en: 'Wits', kiku: '敵がひるみ力が落ちる', kikuEn: 'Foes falter', num: '伏兵一度', numEn: 'Ambush' },
  { id: 'dou', ja: '動員', en: 'Muster', kiku: '組の人数', kikuEn: 'Your squad', num: '+20%' },
  { id: 'bu', ja: '武勇', en: 'Valor', kiku: '一撃の強さ', kikuEn: 'Striking power', num: '+15%' },
  { id: 'tou', ja: '統率', en: 'Command', kiku: '味方が崩れにくい', kikuEn: 'Allies hold firm', num: '+20%' },
  { id: 'waza', ja: '技', en: 'Craft', kiku: '鉄砲と城攻め', kikuEn: 'Guns and siege', num: '+15%' },
];

// ---- 位と枚数 ----
// その戦に出る時の上限の段（RANK_CEIL・merit.js の capStep と同じ比べ。大名になってから昔の戦を遊び直しても、その年の立場のまま）
const capStep = (ceil) => { let i = 0; while (i + 1 < TEGARA_LADDER.length && (TEGARA_LADDER[i + 1].cap ?? TEGARA_LADDER[i + 1].rank) <= Math.max(2, ceil)) i++; return i; };
function ceilStep(scn, id) {
  const sc = SCENARIOS[scn], L = sc?.battles || [], i = L.findIndex((b) => b.id === id);
  if (i < 0) return 5;
  const j = i > 0 ? i - 1 : 0, c = L[j].ceil ?? sc.ceil?.[sc.ceil.length - L.length + j];
  return c == null ? 5 : capStep(c);
}
// 豊臣編・徳川編は侍大将からの試しの出陣（main.js startAsSamurai）。本編でもっと上の位に着いていれば、その位で数える
export function cardStep(G, scn, id, saved = null) {
  if (FORCE_STEP) return FORCE_STEP;
  if (!G || G.lord) return 0;
  const own = ladderStep({ ...(saved || G), trialStep: null });
  const trial = scn === 'tokugawa' ? tokuStep(id) : 0;
  return Math.min(ceilStep(scn, id), Math.max(own, G.trialStep ?? 0, trial));
}
export const slotsOf = (step) => (step >= 5 ? 3 : step >= 4 ? 1 : 0);

// ---- 持っている札 ----
const KEY = 'risshin_k1842';
export const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
export const box = () => { const o = rd(KEY); return o && typeof o === 'object' ? { pick: [], face: {}, played: [], slain: [], ...o } : { pick: [], face: {}, played: [], slain: [] }; };
const put = (o) => { try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (e) { return false; } };
// 戦を終えた時（勝ち負けを問わない）：遊んだ戦と、討った武将を覚える
export function recordBattle(id, slain) {
  const o = box(); let ch = false;
  if (id && !o.played.includes(id)) { o.played.push(id); ch = true; }
  for (const s of slain || []) { const n = String(s || '').replace(/^.* /, ''); if (n && !o.slain.includes(n) && o.slain.length < 900) { o.slain.push(n); ch = true; } }
  if (ch) put(o);
}
// ---- 選んだ札（一つの型は一枚だけ。[武将の名, 型] で覚える＝戦の側は武将の表を読まない） ----
export function picks() { return box().pick.filter((p) => Array.isArray(p) && KIKU[p[1]]); }
export function setPicks(list) { const o = box(); o.pick = list.slice(0, 3); o.seen = 1; put(o); }
// この戦で見せる・効かせる選び：選んだ人がこの戦の並び（own＝敵の将を除いた物）に居なければ、同じ型の次の人に替える。型に誰も居なければ、その札は付けない。
//   ここでは書き込まない（次の戦では元の人に戻る）
export function fitPicks(own, n) { const out = []; for (const [a, k] of picks()) { const L = own[k] || []; if (out.length < n && L.length) out.push([L.some((q) => q.name === a) ? a : L[0].name, k]); } return out; }
// 支度で見せた型を、その戦に渡す（この戦で付けられなかった型を戦の中だけで効かせない）
export function setNow(id, sel) { const o = box(), now = [id, sel.map((p) => p[1])]; if (JSON.stringify(o.now) !== JSON.stringify(now)) { o.now = now; put(o); } }
export const seenOnce = () => !!box().seen;
export const markSeen = () => { const o = box(); o.seen = 1; put(o); };

// 戦の始めに：この戦で効く型の並び（無ければ空）。対戦・友達の戦・信長で遊ぶ・稽古・天下の地図では効かせない
export function battleCards(rt, id, saved = null) {
  if (!K1842 || !rt?.G || rt.G.lord || rt.def?.dojo || rt.def?.town || rt.def?.onlineMatch || rt.def?.mapCastle || (typeof window !== 'undefined' && window.__coop)) return [];
  if (FORCE_KATA) return FORCE_KATA.filter((k) => KIKU[k]);
  const n = slotsOf(cardStep(rt.G, scenarioKey(), id, saved)), out = [];
  const nw = box().now, L = Array.isArray(nw) && nw[0] === id && Array.isArray(nw[1]) ? nw[1].filter((k) => KIKU[k]) : picks().map((p) => p[1]);
  for (const k of L) if (out.length < n && !out.includes(k)) out.push(k);
  return out;
}
