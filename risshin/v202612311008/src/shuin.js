// 12/28（「チェックのデザインが戦国立身のデザインと違うから統一して。済みや見事など褒める言葉を戦国時代っぽく」）：済みの印を朱印ひとつに揃える。
//   大きい印＝二字の褒め言葉（天晴・見事・手柄…）を縦に彫った朱の角印（修了の「免許皆伝」の朱印と同じ朱 #b3261a）。小さい印＝「功」の一字。
//   緑・金の丸に ✓ を手描きしていた所（任務の済み・関門・着いた印・丸の並び・右上の一覧・手ほどき・陣の進み）が全部これを使う。?k1228shu=0 で前
export const SHUIN = !(typeof location !== 'undefined' && /[?&]k1228shu=0(&|$)/.test(location.search));
const FUDE = '&quot;Yuji Syuku&quot;,&quot;Hiragino Mincho ProN&quot;,&quot;Noto Serif JP&quot;,serif';
// K1814（あいみ 12/29「ミッションクリアした時に出るチェックマーク消して、済み、見事にして欲しい」）：言葉を二つに絞る。任務を果たした時＝見事、途中の所に着いた・済んだ時＝済み（小さい印は「済」）。?k1229sumi=0 で前
export const SUMI = !(typeof location !== 'undefined' && /[?&]k1229sumi=0(&|$)/.test(location.search));
export const SUMI1 = SUMI ? '済' : '功';
const HOME = SUMI ? ['見事'] : ['天晴', '手柄', '見事', '武功', '大儀', '誉れ'];
let n = 0;
// 続けて同じ言葉にならないよう順に
export const homeWord = () => HOME[n++ % HOME.length];
// 縁の欠け：手で押した印らしく、少し歪んだ四角と小さなかすれ
const KATA = 'M7 5L52 4L95 6L96 49L94 95L48 96L5 94L4 51Z';
const KASURE = '<g fill="#14120f" opacity=".28"><path d="M4 30l5 2-5 3zM96 66l-6 2 6 4zM30 96l3-5 4 5zM70 4l2 4 4-4z"/><circle cx="16" cy="84" r="1.6"/><circle cx="86" cy="17" r="1.3"/><circle cx="82" cy="80" r="1.1"/></g>';
export function shuin(word = homeWord(), attr = '') {
  const w = [...word], one = w.length === 1, t = (c, y, s) => `<text x="50" y="${y}" font-size="${s}" text-anchor="middle">${c}</text>`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" ${attr}><g transform="rotate(-5 50 50)"><path d="${KATA}" fill="#b3261a" stroke="#14120f" stroke-width="3" stroke-linejoin="round"/><path d="M12 11L88 11L89 88L11 89Z" fill="none" stroke="#f6ead2" stroke-width="${one ? 5 : 3}" stroke-linejoin="round"/>` +
    `<g fill="#f6ead2" style="font-family:${FUDE};font-weight:900">${one ? t(w[0], 75, 70) : t(w[0], 47, 39) + t(w[1], 84, 39)}</g>${KASURE}</g></svg>`;
}
