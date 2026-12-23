// 12/23 F75：和暦の「月・日」は旧暦。英語の月名にそのまま写すと季節が 1 か月ほどずれる（長篠 5月21日＝Jun 29）。
//   新暦（ja.wikipedia の記事の新暦併記＝ユリウス暦）の対応が取れた月だけ新暦の日付に、取れない月は「Jun 29, 1575」と旧暦のまま書く。
//   ANCH：[旧暦の年（西暦）, 旧暦の月, その月の一日にあたる新暦の年, 月, 日]。出所は docs/status/f75_en_1219.md「旧暦の出所」。
const ANCH = [
  [1556, 8, 1556, 9, 4], [1560, 5, 1560, 5, 25], [1561, 9, 1561, 10, 9], [1570, 4, 1570, 5, 5], [1570, 6, 1570, 7, 3],
  [1575, 5, 1575, 6, 9], [1577, 9, 1577, 10, 12], [1578, 3, 1578, 4, 7], [1582, 3, 1582, 3, 24], [1582, 6, 1582, 6, 20],
  [1584, 4, 1584, 5, 10], [1586, 12, 1587, 1, 9], [1590, 6, 1590, 7, 2], [1590, 7, 1590, 7, 31], [1589, 6, 1589, 7, 13], [1600, 9, 1600, 10, 7], [1614, 12, 1614, 12, 31],
];

// 年号つきの旧暦の書き方（「20th day of the 4th month, Tensho 13 (1585)」）。年と月から年号を決める（年の途中で改元した年は月で分ける）
const ERAS = [['Tenbun', 1532, 1554], ['Koji', 1555, 1557], ['Eiroku', 1558, 1569], ['Genki', 1570, 1572], ['Tensho', 1573, 1591], ['Bunroku', 1592, 1595], ['Keicho', 1596, 1614], ['Genna', 1615, 1623]];
function era(y, M) {
  y = +y; M = +M;
  if (!y) return null;
  if (y === 1570) return M >= 4 ? 'Genki 1' : 'Eiroku 13';
  if (y === 1573) return M >= 7 ? 'Tensho 1' : 'Genki 4';
  if (y === 1592) return M >= 12 ? 'Bunroku 1' : 'Tensho 20';
  if (y === 1596) return M >= 10 ? 'Keicho 1' : 'Bunroku 5';
  if (y === 1615) return M >= 7 ? 'Genna 1' : 'Keicho 20';
  const e = ERAS.find((x) => y >= x[1] && y <= x[2]);
  return e ? `${e[0]} ${y - e[1] + 1}` : null;
}
const yr = (y, M) => { const e = era(y, M); return e ? `${e} (${y})` : `${y}`; };
const MON = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ord = (n) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th');
function greg(y, M, D) {
  y = +y;
  const a = ANCH.find((x) => x[0] === +y && x[1] === +M);
  if (!a) return null;
  const t = new Date(Date.UTC(a[2], a[3] - 1, a[4] + (+D || 15) - 1));
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}
// 一日： "Jun 29, 1575" または "Jul 7, 1575"
export function dayEn(y, M, D) { const g = greg(y, M, D); return g ? `${MON[g.m]} ${g.d}, ${g.y}` : `${ord(+D)} day of the ${ord(+M)} month, ${yr(y, M)}`; }
// 月だけ： "Jun 1575" または "5th month, 1575"（late＝下旬）
export function monthEn(y, M, late) { const g = greg(y, M); return g ? `${late ? 'Late ' : ''}${MON[g.m]} ${g.y}` : `${late ? 'Late in the ' : ''}${ord(+M)} month, ${yr(y, M)}`; }
// 月の範囲： "Apr–Jul 1590" または "4th–7th month, 1590"
export function monthsEn(y, M1, M2) { const a = greg(y, M1), b = greg(y, M2); return a && b ? `${MON[a.m]}–${MON[b.m]} ${a.y}` : `${ord(+M1)}–${ord(+M2)} month, ${yr(y, M1)}`; }
// 同じ月の日の範囲： "Jun 22–23, 1575" または "22nd–Jul 1, 1575"
export function daysEn(y, M, D1, D2) { const a = greg(y, M, D1), b = greg(y, M, D2); if (!a || !b) return `${ord(+D1)}–${ord(+D2)} day of the ${ord(+M)} month, ${yr(y, M)}`; return a.m === b.m ? `${MON[a.m]} ${a.d}–${b.d}, ${a.y}` : `${MON[a.m]} ${a.d} – ${MON[b.m]} ${b.d}, ${a.y}`; }
// 月をまたぐ範囲： "Jun 22 – Jul 3, 1575" または "22nd day of the 5th month – 3rd day of the 6th month, 1575"
export function spanEn(y, M1, D1, M2, D2) { const a = greg(y, M1, D1), b = greg(y, M2, D2); if (!a || !b) return `${ord(+D1)} day of the ${ord(+M1)} month – ${ord(+D2)} day of the ${ord(+M2)} month, ${yr(y, M1)}`; return `${MON[a.m]} ${a.d} – ${MON[b.m]} ${b.d}, ${a.y}`; }
