// 文句表の束10「季節と地面」（kaito2 12/27・紙 docs/specs/monku_taba10_jimen_1227.md）
//   根：地面の草の割合・草の株の色は戦ごとの手書き（tint 79 戦・grassMix 12 戦）と、手で立てる三つの印（winter・autumn・young）で決まり、
//       戦の札の月（並びの year）を誰も見ていなかった。印の無い戦（夏の姉川・梅雨の設楽原）は「乾いた土と枯れ草まじり」の既定の野になる。
//   一か所：battle.js が世界の定義の写し（wdef）を作る所で、札の月から季節の数（wdef.kisetsu）を一度だけ決める。
//           読む所は地面（world_terrain.js の草の割合と uLandSeason）と草の株の色（world_vegetation.js）だけ。戦のファイルは触らない。
//   01/02 載せ直し：12/31 の K1895（k1895_kisetsu.js＝舞う物・空の色・桜・雪国の雪）が wdef.kisetsu（字）を使うので、こちらは wdef.kisetsuJ（数）。K1895 は地面の草の割合・株の色・玉石には触らない＝根は別。
//   ?try=1 か ?mk1227j=1 の陰。?mk1227j=0 で前。形・面・絵・描く回数・兵は増やさない（色と割合の数だけ）。
const Q = typeof location !== 'undefined' ? location.search : '';
export const MK1227J = !/[?&]mk1227j=0(&|$)/.test(Q) && (/[?&]try=1(&|$)/.test(Q) || /[?&]mk1227j=1(&|$)/.test(Q));

const KAN = { 正: 1, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
function kanNum(s) {   // 二十八 → 28・十 → 10・十二 → 12・三十 → 30
  if (!s) return 0;
  const i = s.indexOf('十');
  if (i < 0) return KAN[s] || 0;
  return (i > 0 ? KAN[s.slice(0, i)] || 1 : 1) * 10 + (KAN[s.slice(i + 1)] || 0);
}
// 札の日付（旧暦）→ 今の暦の月（1.0〜12.99・小数は月の中の進み）。目安：旧暦の月の一日は今の暦でおよそ一か月と十日あと（±半月）。
//   読めない札（「永禄九年頃」など月の無い物）は null＝季節を決めない（前のまま）。
export function kisetsuMonth(year) {
  const m = /）\s*閏?(正|十[一二]?|[一二三四五六七八九])月(?:([一二三]?十?[一二三四五六七八九]?)日)?/.exec(String(year || ''));
  if (!m) return null;
  const lm = kanNum(m[1]), day = kanNum(m[2]) || 15;
  if (!lm) return null;
  let s = lm + 1 + (day - 1) / 30 + 0.3;
  while (s >= 13) s -= 12;
  return s;
}
// 月ごとの数（月の真ん中の値。間は真っすぐつなぐ）。
//   green：草の青さ（0＝冬枯れ・1＝夏草）　dry：地面の草を枯れ色へ寄せる量（今までの印＝秋 0.3・冬 0.55 と同じ物差し。夏は負で青く）
const GREEN = [0, 0, 0.1, 0.45, 0.85, 1, 1, 1, 0.8, 0.45, 0.15, 0];
const DRY = [0.55, 0.55, 0.45, 0.2, 0, -0.12, -0.15, -0.12, 0.1, 0.3, 0.42, 0.55];
function at(T, s) {
  const x = s - 1.5, i = Math.floor(x), f = x - i;
  const a = T[((i % 12) + 12) % 12], b = T[(((i + 1) % 12) + 12) % 12];
  return a + (b - a) * f;
}
// 戦の並びの行（row.year）と世界の定義の写しから、季節の数を作る。手で立てた印（雪・冬・秋）は史実照らし済み（docs/reki_sky_1119.md）なので勝たせる。
export function kisetsuOf(row, wdef) {
  const s = kisetsuMonth(row && row.year);
  if (s == null || !wdef || wdef.snow || wdef.snowGround || wdef.kisetsuKeep) return null;
  const flag = wdef.winter ? 'winter' : wdef.autumn ? 'autumn' : '';
  let green = at(GREEN, s), dry = at(DRY, s);
  if (flag === 'winter') { green = 0; dry = 0.55; }
  else if (flag === 'autumn') { green = Math.min(green, 0.5); dry = 0.3; }
  return { m: +s.toFixed(2), green: +green.toFixed(3), dry: +dry.toFixed(3), flag };
}
// battle.js から一度だけ呼ぶ（全戦がここを通る）。定義の元は書き換えない。
export function kisetsuJimen(row, wdef) {
  if (!MK1227J) return;
  try { const k = kisetsuOf(row, wdef); if (k) wdef.kisetsuJ = k; } catch (e) {}
}
// 地面の草の割合（0〜1）を季節で持ち上げる。0（道の真ん中・砂利の川原など、わざと裸にした所）は 0 のまま、半端な所ほど青草へ。
export function kisetsuGrass(ks, grass) {
  if (!ks || !(ks.green > 0) || !(grass > 0)) return grass;
  return 1 - Math.pow(1 - Math.min(1, grass), 1 + 1.6 * ks.green);
}
// 草の株の色（THREE.Color）を季節へ寄せる。株の数・形・置き場・乱数の引きは変えない（色だけ）。
export function kisetsuKusa(ks, c) {
  if (!ks) return;
  const g = ks.green;
  if (g > 0.3) {
    if (c.r > c.g * 0.96) {   // 夏の野の「枯れ色の株」（既定で二〜三割）を夏草へ戻す
      const k = g * 0.85, l = Math.max(c.r, c.g);
      c.setRGB(c.r + (l * 0.68 - c.r) * k, c.g + (l * 0.95 - c.g) * k, c.b + (l * 0.38 - c.b) * k);
    }
    if (!ks.flag) c.setRGB(c.r * (1 - 0.1 * g), c.g * (1 + 0.08 * g), c.b * (1 - 0.06 * g));
  }
  // 印の無い戦が暦では秋の終わり〜早春：株を枯れ色へ（木の姿は印のまま＝ここでは替えない）
  if (!ks.flag && ks.dry > 0.05) { const k = Math.min(0.6, ks.dry * 0.9); c.setRGB(c.r + (0.47 - c.r) * k, c.g + (0.4 - c.g) * k, c.b + (0.24 - c.b) * k); }
}
