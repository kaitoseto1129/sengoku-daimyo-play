// K516 英語版（12/23 F64）：読み込みの動画（K1314〜K1324・k1323_senki_data.js）の「日付の形」と携帯の視点の釦の字だけ（F62 の i18n_en_senki*.js・F75 の i18n_en_f75_senki*.js と重なる軍勢・兵の字・読み込みの札・人名・地名は、あちらを正にして外した）。
//   [正規表現, (m, tr) => 英語]。同じ日付の字が F75 の表に一語で在れば、そちら（正確な字）が先に引かれる。
import { dayEn, monthEn, monthsEn, daysEn } from './i18n_en_lunar.js';
const ordn = (n) => { n = +n; return n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th'); };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const mon = (n) => MON[(+n - 1) % 12] || String(n);
const num = (s) => String(s).replace(/,/g, '');
// 日付：「天正10年（1582）3月11日」「慶長5年（1600）9月」「天正18年（1590）4〜7月」「永禄11〜12年（1568〜69）」「もしも：…」「… 午剋」など
function date(m) {
  const what = m[1] ? 'What if: ' : '', y = m[2] + (m[3] ? '–' + m[3] : ''), rest = (m[4] || '').trim();
  let out = '';
  let r;
  if (!rest) out = y;
  else if ((r = /^閏(\d+)月$/.exec(rest))) out = `Intercalary ${ordn(r[1])} month, ${y}`;
  else if ((r = /^(\d+)月(\d+)日(.*)$/.exec(rest))) out = dayEn(y, r[1], r[2]) + tail(r[3]);
  else if ((r = /^(\d+)月(\d+)〜(\d+)日$/.exec(rest))) out = daysEn(y, r[1], r[2], r[3]);
  else if ((r = /^(\d+)〜(\d+)月$/.exec(rest))) out = monthsEn(y, r[1], r[2]);
  else if ((r = /^(\d+)月下旬$/.exec(rest))) out = monthEn(y, r[1], true);
  else if ((r = /^(\d+)月$/.exec(rest))) out = monthEn(y, r[1]);
  else if (rest === '春') out = `Spring ${y}`;
  else return null;
  return what + out;
}
const tail = (t) => { t = (t || '').trim(); if (!t) return ''; if (t === '午剋') return ' (around noon)'; if (t === '朝') return ' (morning)'; const r = /^午後(\d+)時ごろ$/.exec(t); return r ? ` (around ${r[1]} pm)` : ''; };
export default [
  ['首を袋に納める', 'bag the head'],
  ['うごく', 'Move'],   // 携帯（iPad の広い画面）の待機の輪の字（touch.js:1198）   // 「長押しで首を袋に納める」の釦の aria-label（長押しで〜 の規則が tr で引く。F62・F75 の表に無かった）
  [/^(もしも：)?(?:[^\d（]*?)(?:\d+|元)(?:〜\d+)?年（(\d{4})(?:〜(\d{2}))?）(.*)$/, (m) => date(m) || m[0]],
  [/^視点を替える（今は(.+)の視点）$/, (m) => `Change view (now: ${({ 普通: 'normal', 近い: 'close', 遠い: 'far', 高い: 'high', 本人: 'first-person' })[m[1]] || m[1]})`],
];
