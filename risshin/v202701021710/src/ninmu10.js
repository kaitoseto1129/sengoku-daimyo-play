// K669 任務の字を kaito の直した紙（ninmu10_words.js）の言葉に。画面に出す時だけ。判定・合図・bot・英語の表は元の字のまま。
// 今の段の字に一番近い行（二文字ずつの重なり）を、その戦の紙から選ぶ。近い行が無ければ替えない（旗印・台詞は触らない）。
import { NINMU10 } from './ninmu10_words.js';
import { NINMU10_MAP_ODA } from './ninmu10_map_oda.js';
import { NINMU10_MAP_ODA2 } from './ninmu10_map_oda2.js';
import { NINMU10_MAP_HIGASHI } from './ninmu10_map_higashi.js';
import { NINMU10_MAP_NISHI } from './ninmu10_map_nishi.js';
import { NINMU10_MAP_NOKORI } from './ninmu10_map_nokori.js';   // K1891 乙16：四つの表に無い長い行（任務の係）
import { isEn } from './i18n.js';
import { onajiNinmu } from './ninmu10_awase.js';
const AWASE = !(typeof location !== 'undefined' && /[?&]k0101nm=0(&|$)/.test(location.search || ''));   // 違う所・違う役目の行には言い換えない（ninmu10_awase.js）
let cur = null, map = null, deta = null;   // deta：表で直した後の字
// K1848（12/29 aimi「何をすればいいかすぐわかるか」）：元の字の完全一致の表。右上の札（hud_goals.js goalWords）・行き先の字（fieldLabel）・終わりの札・戦の前の一枚が、みなこの ninmuMap を通る。?k1848=0 で前
export const K1848 = typeof location === 'undefined' || !/[?&]k1848=0(&|$)/.test(location.search);
const base = (s) => String(s).replace(/^\s*[\u2460-\u2473]\s*/, '').replace(/^\d+[\s　]+/, '').trim();
const noHe = (s) => s.replace(/^[^。、]{1,14}へ。(?=.)/, '');
const press = (s) => s.replace(/押し(?:返|戻)(せ|す)/, (m, e) => e === 'せ' ? '迎え撃て' : '迎え撃つ');   // 押されていない間の言い換え（speech_clean.js pressWords）の後の字でも引く
const built = new Map();
function mapFor(key) {
  if (built.has(key)) return built.get(key);
  const src = { ...NINMU10_MAP_NOKORI[key], ...NINMU10_MAP_ODA[key], ...NINMU10_MAP_ODA2[key], ...NINMU10_MAP_HIGASHI[key], ...NINMU10_MAP_NISHI[key] }, m = new Map(), short = new Map();
  for (const [k, v] of Object.entries(src)) {
    const b = base(k); m.set(b, v); if (press(b) !== b && !(press(b) in src)) m.set(press(b), press(v));
    for (const [x, y] of [[noHe(b), v], [press(noHe(b)), press(v)]]) short.set(x, short.has(x) && short.get(x) !== y ? null : y);   // 頭を外すと二つの段が同じ字になる時は替えない（嘘の札にしない）
  }
  for (const [k, v] of short) if (v && !m.has(k)) m.set(k, v);
  const r = m.size ? m : null; built.set(key, r); return r;
}
export function ninmuMap(t, key) {
  const m = key ? mapFor(key) : map;
  if (!K1848 || !t || isEn()) return t;
  if (!key) { const c = hikae.get(t); if (c !== undefined) return c; if (hikae.size > 400) hikae.clear(); const r = hiku(t, m); hikae.set(t, r); return r; }   // 札は毎コマ引くので、一度引いた字は控える
  return hiku(t, m);
}
const hikae = new Map();
function hiku(t, m) {
  t = String(t).replace(/（戦の終わりまで\d+秒）$/, '');   // 戦全体の残り時間は札に出さない（守る段の残りだけ）
  if (!m) return t;
  const b = base(t); return m.get(b) ?? m.get(noHe(b)) ?? t;
}
const grams = (s) => { const a = new Set(); for (let i = 0; i < s.length - 1; i++) a.add(s.slice(i, i + 2)); return a; };
const cache = new Map();
// 競4-2c：段ごとの字の表がある戦では、似た字で選ぶのは「ほとんど同じ文」（語の終わりだけ違う・0.75 から）だけにする。表で直した字はもう替えない。
//   前は 0.3 で選び、上杉の本庄「臥牛山の西の谷へ回り」が別の段の「三面川を渡り」に、大坂の密命「酒井家次の備を退かせる」が「伊達政宗を退かせる」に化けた。?k0102kt=0 で前
const KT = typeof location === 'undefined' || !/[?&]k0102kt=0(&|$)/.test(location.search);
export function ninmuBattle(scn, id) { cur = NINMU10[scn + ':' + id] || null; map = mapFor(scn + ':' + id); deta = new Set(map ? map.values() : []); cache.clear(); hikae.clear(); }
export function ninmuText(t) {
  const m = ninmuMap(t); if (m !== t) return m;
  if (!cur || isEn() || !t || t.length < 7 || !/[。、]|[るれけろえせめべよ]$|[らうく]$/.test(t)) return t;
  let r = cache.get(t); if (r !== undefined) return r;
  const clean = t.replace(/[①-⑳]/g, ''); r = t;
  if (cur.includes(clean) || (KT && map && deta.has(clean))) { cache.set(t, t); return t; }
  const g = grams(clean); let best = 0, pick = null;
  for (const m of cur) { const h = grams(m); let n = 0; for (const x of g) if (h.has(x)) n++; const s = 2 * n / (g.size + h.size); if (s > best) { best = s; pick = m; } }
  if (pick && best >= 0.3 && (!AWASE || onajiNinmu(clean, pick, best)) && !(KT && map && best < 0.75)) r = pick;
  // テスターA の A10（12/25）：幕の前・幕の中・追い打ちの札が、紙の「谷の出口で義元の旗本を破れ」に寄り、今いる所と違う場所を言っていた。
  //   紙の行だけが「谷の出口」を言う時は替えない。?try=1 で入・?k1444a10=0 で前
  if (r !== t && r.startsWith('谷の出口で') && !clean.includes('谷の出口') && !(globalThis.__k71off ? globalThis.__k71off('k1444a10') : true)) r = t;
  cache.set(t, r); return r;
}

// 右上の札と終わりの札の折り方（皆が通る一か所）。番号・字・数が line 字に入れば一行、入らなければ「場所の句／する事」の切れ目（を・で・に・へ・、・から・まで の後ろ）で二行に。
//   そこで二行に入らない時だけ の・と・が の後ろを使う。返り：[一行目, 二行目] か [全部] か null（二行に入らない）
const wide = (s) => { let n = 0; for (const c of s) n += /[ -~\u00a0]/.test(c) ? 0.55 : 1; return n; };
export function oreme(s, num = '', line = 14.8) {
  const t = String(s).replace(/^(\d+)　/, '$1\u00a0'), nw = wide(num);
  if (wide(t) + nw <= line) return [t];
  for (const re of [/、|から|まで|[をでにへ]/g, /[のとがも]/g]) {
    let best = null;
    for (const m of t.matchAll(re)) {
      const k = m.index + m[0].length, rest = t.slice(k); if (k < 3 || rest.length < 2 || /^[、。」）をのにがはとへでもまかっんゃゅょー]/.test(rest)) continue;
      const a = wide(t.slice(0, k)), b = wide(rest) + nw; if (a > line || b > line) continue;
      const c = Math.max(a, b) - (m[0] === '、' ? 0.7 : 0); if (!best || c < best.c) best = { c, k };
    }
    if (best) return [t.slice(0, best.k), t.slice(best.k)];
  }
  return null;
}
