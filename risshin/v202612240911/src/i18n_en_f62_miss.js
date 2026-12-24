// K516 12/24 F62：F60 の抜けの表（k516_miss.mjs）— 関ヶ原の数え字・台詞。英語だけの表（regex 後勝ち）。
const ok = (s) => typeof s === 'string' && s && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(s);
// 12/24 司令塔：訳している途中の字をもう一度訳さない（en_map_names_k516 の『字＋城』と下の『城城→城』が呼び合い RangeError になった・F51 の知らせ）
const busy = new Set();
const nm = (t, s) => { if (busy.has(s)) return null; busy.add(s); try { const r = t(s); return ok(r) ? r : null; } finally { busy.delete(s); } };
export default [
  [/^守る あと(\d+)秒・敵 (\d+)人$/, (m) => `Hold: ${m[1]}s left · ${m[2]} foes`],
  [/^守る あと(\d+)秒$/, (m) => `Hold: ${m[1]}s left`],
  [/^(.{1,6})の隊 (\d+)人・(.{1,6})の隊 (\d+)人$/, (m, t) => { const a = nm(t, m[1]), b = nm(t, m[3]); return a && b ? `${a}'s unit ${m[2]} · ${b}'s unit ${m[4]}` : undefined; }],
  [/^(.{1,6})の隊 (\d+)人$/, (m, t) => { const a = nm(t, m[1]); return a ? `${a}'s unit ${m[2]}` : undefined; }],
  [/^残りの敵 (\d+)分の(\d+)$/, (m) => `Enemies left: ${m[2]} of ${m[1]}`],
  [/^あと(\d+)m$/, (m) => `${m[1]} m to go`],
  [/^(.{1,6})城{2,}$/, (m, t) => { const a = nm(t, m[1] + '城'); return a || undefined; }],
  [/^(.{1,6})勢城{2,}$/, (m, t) => { const a = nm(t, m[1] + '勢'); return a || undefined; }],
  ['藤堂高虎の手に加わり、大谷吉継の隊に備えよ', 'Join Todo Takatora and brace for Otani Yoshitsugu\'s unit'],
  ['霧の中、平塚・戸田の隊を押しとどめよ', 'In the fog, hold back the Hiratsuka and Toda units'],
  ['藤堂の手と並び、大谷勢の押し返しを凌げ', 'Stand beside Todo\'s men and weather Otani\'s counterattack'],
  ['大谷吉継の隊に備えよ', 'Brace for Otani Yoshitsugu\'s unit'],
  ['藤堂高虎の手に加わり', 'Join Todo Takatora'],
  ['勝つには', 'To win'],
  ['勝つには：藤堂高虎の手に加わり', 'To win: join Todo Takatora'],
  ['勝つには：霧の中、平塚', 'To win: in the fog, Hiratsuka'],
  ['勝つには：藤堂の手と並び', 'To win: stand beside Todo\'s men'],
  ['首を袋に納める（敵の兵）', 'Bag the head (enemy soldier)'],
  [/^Hold to 首を袋に納める（敵の兵）$/, () => 'Hold to Bag the head (enemy soldier)'],
  ['その場で待とう', 'Wait right here'],
  ['手傷じゃ。者ども、持ち場を支えよ！', 'A mere scratch. Men, hold your posts!'],
  ['寄れ！', 'Close in!'],
  ['「感想の欄を閉じる」で閉じられます', 'Close it with “Close feedback box”'],
  ['送りました。「感想の欄を閉じる」で閉じられます', 'Sent. Close it with “Close feedback box”'],
];
