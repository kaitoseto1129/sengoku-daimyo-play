// K1861（aimi 12/30「大名の兜はプレイヤーがこういうデザインにしたいっていうのを全部反映できるように」）：自由な兜の控えの形と、値の守り（three は読まない）。
//   控え（kabuto_jisaku.js の risshin_kabuto）に j を一つ足すだけ。j が無い前の控えは前のまま（六つの値）。?k1861=0 で j を読まない
//   j.c：部品ごとの色（鉢・眉庇・吹返し・覆輪・錣の上から五段・忍緒）／j.q：漆を塗る三つ（鉢・眉庇・吹返し）の質感／j.k：付けた飾り（四か所に一つずつ）／j.e：自分で描いた前立の線
import { GAZOU, gazouOf } from './k1863_gazou.js';
export { GAZOU };
export const K1861 = typeof location === 'undefined' || !/[?&]k1861=0(&|$)/.test(location.search);
export const PT = { hachi: 0, mabi: 1, fuki: 2, fuku: 3, san: 4, o: 9 }, NC = 10;   // 色の番号。錣は 4〜8（上の段から）
export const BASHO = ['mae', 'waki', 'zu', 'ushiro'];   // 前立・脇立・頭立・後立
export const SHITSU = ['urushi', 'sabi', 'haku'];        // 漆の艶・錆地・箔
export const EGAKU = 'egaku';                            // 自分で描いた形の名
// 鉢ごと形の変わる兜は前立の所だけ（ほかの所へは付けられない）
export const MAE_DAKE = ['togari', 'sazae', 'tako', 'hane', 'ougyu', 'ichinotani', 'hinomaru'];
export const HANI = { s: [0.45, 1.7], y: [-0.03, 0.14], r: [-0.75, 0.75] };   // 大きさ・高さ（m）・傾き（rad）
const LAC = { kuro: 0x16120f, shu: 0x8e2416, sabiS: 0x4a3a2e, kin: 0xa8823a, kon: 0x1b2131, sei: 0x223228, tame: 0x3a1a12 };   // humans_armor.js の KB_LAC と同じ色
export const KIN = 0xe0ab48, GIN = 0xcdd3da;
const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : d), hex = (v, d) => (Number.isInteger(v) && v >= 0 && v <= 0xffffff ? v : d);
export const newTachi = (p, k) => ({ p, k, s: p === 'waki' ? 0.6 : p === 'zu' ? 0.7 : 1, y: 0, r: p === 'waki' ? 0.3 : 0, c: -1, q: 2 });   // c -1＝その形の元の色
// 六つの値から始まりの j
export function fromSix(o, laceHex) {
  const lac = LAC[o.lac] ?? LAC.kuro, q = o.lac === 'kin' ? 2 : o.lac === 'sabiS' ? 1 : 0, kane = o.kane === 'gin' ? GIN : KIN;
  return { c: [lac, lac, lac, kane, ...Array(5).fill(laceHex), laceHex], q: [q, q, q], k: o.crest && o.crest !== 'none' ? [{ ...newTachi('mae', o.crest), ...(o.kane === 'gin' ? { c: GIN } : {}) }] : [], e: '' };
}
// 読んだ物を正す。has(形)＝選べる形か（売り物の前立は持っている人だけ）
export function tadasu(j, has = () => true) {
  if (!j || typeof j !== 'object' || !Array.isArray(j.c)) return null;
  const e = typeof j.e === 'string' && /^[A-Za-z0-9+/|]*$/.test(j.e) && j.e.length <= SEN_MAX ? j.e : '', seen = new Set(), k = [];
  for (const t of Array.isArray(j.k) ? j.k : []) {
    if (!t || !BASHO.includes(t.p) || seen.has(t.p) || (t.k === EGAKU ? !e : t.k === GAZOU ? !gazouOf(j.g) : !has(t.k)) || t.p !== 'mae' && MAE_DAKE.includes(t.k)) continue;
    seen.add(t.p); k.push({ p: t.p, k: t.k, s: num(t.s, ...HANI.s, 1), y: num(t.y, ...HANI.y, 0), r: num(t.r, ...HANI.r, 0), c: t.c === -1 ? -1 : hex(t.c, -1), q: [0, 1, 2].includes(t.q) ? t.q : 2 });
  }
  return { c: Array.from({ length: NC }, (_, i) => hex(j.c[i], i === 3 ? KIN : LAC.kuro)), q: Array.from({ length: 3 }, (_, i) => ([0, 1, 2].includes(j.q?.[i]) ? j.q[i] : 0)), k, e, ...(k.some((t) => t.k === GAZOU) ? { g: j.g } : {}) };
}
export const maeOf = (j) => j?.k.find((t) => t.p === 'mae')?.k || 'none';
const r3 = (v) => Math.round(v * 1000) / 1000;
export const tsumeru = (j) => ({ ...j, k: j.k.map((t) => ({ ...t, s: r3(t.s), y: r3(t.y), r: r3(t.r) })) });
// 控えの短い名（顔の絵の鍵に使う）
export function mijikai(j) { const s = JSON.stringify(tsumeru(j)); let a = 0x811c9dc5, b = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = (Math.imul(b, 33) + c) | 0; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); }
// ---- 描いた線。画面の四角を 0〜63 の目で控える（一点二字）。線の頭の一字は太さ、左右対称の線は大文字の M、そうでない線は N ----
export const SEN_MAX = 1400;   // 兜一つ 2KB 以内（色と飾りで 600 字まで）
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export const FUTO = [0.045, 0.075, 0.12];   // 筆の太さ（四角の一辺に対する半径×2）
export const senCode = (L) => L.map((s) => (s.m ? 'M' : 'N') + s.w + s.p.map(([x, y]) => A64[x] + A64[y]).join('')).join('|');
export function senRead(e) {
  if (!e) return [];
  return e.split('|').map((s) => { const p = []; for (let i = 2; i + 1 < s.length; i += 2) p.push([A64.indexOf(s[i]), A64.indexOf(s[i + 1])]); return { m: s[0] === 'M', w: FUTO[s[1]] ? +s[1] : 1, p }; }).filter((s) => s.p.length && s.p.every(([x, y]) => x >= 0 && y >= 0));
}
// 点の間引き（RDP）。d は目の数
export function mabiku(p, d) {
  if (p.length < 3) return p.slice();
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1], l = Math.hypot(bx - ax, by - ay); let m = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) { const v = l < 1e-6 ? Math.hypot(p[i][0] - ax, p[i][1] - ay) : Math.abs((bx - ax) * (p[i][1] - ay) - (by - ay) * (p[i][0] - ax)) / l; if (v > m) { m = v; k = i; } }
  return m <= d ? [p[0], p[p.length - 1]] : [...mabiku(p.slice(0, k + 1), d).slice(0, -1), ...mabiku(p.slice(k), d)];
}
// 折れ線の角を二度落として丸くする（画面の絵と板が同じ所を通る）。長い真っ直ぐの線の端は動かさない
export function nameraka(p) { for (let k = 0; k < 2 && p.length > 2; k++) { const to = Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 2.5, q = to ? [] : [p[0]]; for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i]; if (to || i > 1) q.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25]); if (to || i < p.length - 1) q.push([ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]); } q.push(to ? q[0].slice() : p[p.length - 1]); p = q; } return p; }
