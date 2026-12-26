// K648（kaito 11/25「コンティニューもゲーム内資金（小判）を使わないとできないように」）：負けた・倒れた後に続けるのは小判だけ。
//   枚数はここ一か所の定数（CONTINUE_KOBAN）。小判の箱は online/house.js と同じ risshin_online_v1 の toyo.kin（state.js の保存には触れない）。
//   減らすのは一回の押しで一度だけ（payContinue は同じ印で二度減らさない）。続けるのに失敗したら refundContinue で戻す。
export const CONTINUE_KOBAN = 50;   // 11/25 窓口：kaito「まかせる」で一回 小判50枚に決まった
const KEY = 'risshin_online_v1';
const box = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null') || {}; } catch (e) { return {}; } };
function put(o) {
  try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { return false; }
  try { window.dispatchEvent(new CustomEvent('risshin-online-saved', { detail: o })); } catch (e) { /* 古い端末 */ }
  return true;
}
// 枚数の読み。有限の数でない物（壊れた字・Infinity）は 0 枚
export const kinNum = (v) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0; };
// ---- 壊れた小判の読み方（12/25 廿五・?k1225koban=0 で前）。小判を読む所はみな、読む前にこの kinFix を通す ----
//   ① 0 以上の整数の数＝そのまま（何も変えない）。欄が無い＝触らない
//   ② 数の字・小数（"120"・120.7）＝数にして切り捨て。前の壊れで出来た "120160" は本物と区別できないので、そのまま 120160 と読む（減らさない方を取る）
//   ③ 字の後ろに数（"abc160"。足し算が字のつなぎになった形）＝買った記録から戻せればその枚数（何回つないでも増えすぎない）、記録が無ければ後ろの数
//   ④ 読めない（null・字だけ・負・無限・大きすぎる値・物）＝買った記録から戻せる枚数、無ければ 0
//   記録＝toyo.bought（品ごとの買った回数）から kobanLog（続ける・銭への両替）で使った分を引く。登用と枠の解放は帳に無いので引けない（買った人に有利な側）
//   数が変わる時は、元の値を toyo.kinWas に残して消さない。一度直した箱は ① になるので、読み直しても増えない
const K1225K = !(typeof location !== 'undefined' && /[?&]k1225koban=0(&|$)/.test(location.search || ''));
// 品ごとの枚数（toyo_rules.js の PACKS と同じ。koban-text.test.mjs が照らす）
export const BOUGHT_KOBAN = { kin_160: [160], kin_800: [800], kin_1600: [1600, 800], kin_3300: [3300], kin_7000: [7000], kin_15000: [15000] };
const whole = (n) => Number.isSafeInteger(n) && n >= 0;
function boughtLeft(t) {
  let got = 0, used = 0;
  for (const [id, [n, first = 0]] of Object.entries(BOUGHT_KOBAN)) { const c = t.bought?.[id]; if (whole(c) && c > 0) got += c * n + first; }
  for (const e of Array.isArray(t.kobanLog) ? t.kobanLog : []) if (Number.isFinite(e?.koban)) used += e.koban;
  const left = Math.floor(got - Math.max(0, used));
  return whole(left) ? left : 0;
}
export function kinFix(t) {
  if (!K1225K || !t || typeof t !== 'object') return t;
  const v = t.kin;
  if (v === undefined || whole(v)) return t;
  const num = typeof v === 'number' || (typeof v === 'string' && v.trim() !== '') ? Number(v) : NaN;
  let n;
  if (whole(Math.floor(num)) && num >= 0) n = Math.floor(num);
  else {
    const tail = typeof v === 'string' && Number.isNaN(num) ? Number(/^\D+(\d+)$/.exec(v)?.[1]) : NaN;
    n = boughtLeft(t) || (whole(tail) ? tail : 0);
  }
  if (n !== num) t.kinWas = [...(Array.isArray(t.kinWas) ? t.kinWas : []), v].slice(0, 10);
  t.kin = n;
  return t;
}
const stored = () => kinNum(kinFix(box().toyo)?.kin);
const paid = new Set();   // 一つの倒れ（印）に一度だけ
let owed = 0;   // 払ったのに満杯で戻せていない枚数（記憶の中だけ）
// 戻せていない分があれば戻す。書けなければ持ち越す
export function giveBackKoban() {
  if (!owed) return;
  const o = box();
  kinFix(o.toyo);
  o.toyo = { ...(o.toyo || {}), kin: kinNum(o.toyo?.kin) + owed };
  o.toyo.kobanLog = [...(o.toyo.kobanLog || []).slice(-30), { t: Date.now(), koban: -owed, use: 'continue-refund' }];
  const n = owed; owed = 0;   // 先に 0 にする（put の知らせの中で小判を読まれても二重に戻さない）
  if (!put(o)) owed = n;
}
export const kobanHave = () => { giveBackKoban(); return stored(); };
export const canContinue = (n = CONTINUE_KOBAN) => owed >= n || kobanHave() >= n;
// 小判を減らす。足りない・保存できない・同じ印で二度目なら false（何も変えない）
export function payContinue(tag, n = CONTINUE_KOBAN) {
  if (paid.has(tag)) return false;
  if (owed >= n) { owed -= n; paid.add(tag); return true; }   // 戻せていない分はもう払ってある：減らさずに一度だけ通す
  const o = box(), have = kinNum(kinFix(o.toyo)?.kin);
  if (have < n) return false;
  o.toyo = { ...(o.toyo || {}), kin: have - n };
  o.toyo.kobanLog = [...(o.toyo.kobanLog || []).slice(-30), { t: Date.now(), koban: n, use: 'continue' }];
  if (!put(o) || stored() !== have - n) return false;   // 書けなかった端末では続けさせない（減らずに続くのを防ぐ）
  paid.add(tag);
  return true;
}
export function refundContinue(tag, n = CONTINUE_KOBAN) {
  if (!paid.delete(tag)) return;
  owed += n; giveBackKoban();
}
