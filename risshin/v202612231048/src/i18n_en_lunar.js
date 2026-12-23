// 12/23 F75：和暦の「月・日」は旧暦。英語の月名にそのまま写すと季節が 1 か月ほどずれる（長篠 5月21日＝Jun 29）。
//   新暦（ja.wikipedia の記事の新暦併記＝ユリウス暦）の対応が取れた月だけ新暦の日付に、取れない月は「21st day of the 5th month, 1575」と旧暦のまま書く。
//   ANCH：[旧暦の年（西暦）, 旧暦の月, その月の一日にあたる新暦の年, 月, 日]。出所は docs/status/f75_en_1219.md「旧暦の出所」。
const ANCH = [
  [1556, 8, 1556, 9, 4], [1560, 5, 1560, 5, 25], [1561, 9, 1561, 10, 9], [1570, 4, 1570, 5, 5], [1570, 6, 1570, 7, 3],
  [1575, 5, 1575, 6, 9], [1577, 9, 1577, 10, 12], [1578, 3, 1578, 4, 7], [1582, 3, 1582, 3, 24], [1582, 6, 1582, 6, 20],
  [1584, 4, 1584, 5, 10], [1586, 12, 1587, 1, 9], [1590, 6, 1590, 7, 2], [1590, 7, 1590, 7, 31], [1589, 6, 1589, 7, 13],
];
const MON = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ord = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th');
function greg(y, M, D) {
  y = +y;
  const a = ANCH.find((x) => x[0] === +y && x[1] === +M);
  if (!a) return null;
  const t = new Date(Date.UTC(a[2], a[3] - 1, a[4] + (+D || 15) - 1));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
// 一日： "Jun 29, 1575" または "29th day of the 5th month, 1575"
export function dayEn(y, M, D) { const g = greg(y, M, D); return g ? `${MON[g.m]} ${g.d}, ${g.y}` : `${ord(+D)} day of the ${ord(+M)} month, ${y}`; }
// 月だけ： "Jun 1575" または "5th month, 1575"（late＝下旬）
export function monthEn(y, M, late) { const g = greg(y, M); return g ? `${late ? 'Late ' : ''}${MON[g.m]} ${g.y}` : `${late ? 'Late in the ' : ''}${late ? ord(+M) + ' month' : ord(+M) + ' month'}, ${y}`; }
// 月の範囲： "Apr–Jul 1590" または "4th–7th month, 1590"
export function monthsEn(y, M1, M2) { const a = greg(y, M1), b = greg(y, M2); return a && b ? `${MON[a.m]}–${MON[b.m]} ${a.y}` : `${ord(+M1)}–${ord(+M2)} month, ${y}`; }
// 同じ月の日の範囲： "Jun 22–23, 1575" または "22nd–23rd day of the 5th month, 1575"
export function daysEn(y, M, D1, D2) { const a = greg(y, M, D1), b = greg(y, M, D2); if (!a || !b) return `${ord(+D1)}–${ord(+D2)} day of the ${ord(+M)} month, ${y}`; return a.m === b.m ? `${MON[a.m]} ${a.d}–${b.d}, ${a.y}` : `${MON[a.m]} ${a.d} – ${MON[b.m]} ${b.d}, ${a.y}`; }
// 月をまたぐ範囲： "Jun 22 – Jul 3, 1575" または "22nd day of the 5th month – 3rd day of the 6th month, 1575"
export function spanEn(y, M1, D1, M2, D2) { const a = greg(y, M1, D1), b = greg(y, M2, D2); if (!a || !b) return `${ord(+D1)} day of the ${ord(+M1)} month – ${ord(+D2)} day of the ${ord(+M2)} month, ${y}`; return `${MON[a.m]} ${a.d} – ${MON[b.m]} ${b.d}, ${a.y}`; }
