// k1756c4.js … 文句表のまとめ 1-6「終わりの札」の 8 件を、終わりの札の一か所で直す（docs/specs/k1756_c4_owari_fuda_1228.md）。?k1756c4=1 の時だけ（既定は切。1.14 の切り出しの後に既定へ）。
import { addEn } from './i18n.js';

// 12/29 K1794（kaito「普段にも入れて欲しい」「許す」）：既定で入。?k1756c4=0 で前（司令塔の頼みで C3 が替えた）
export const K1756C4 = typeof location !== 'undefined' && !/[?&]k1756c4=0(&|$)/.test(location.search);

// ③ 題と下の一行が「合戦に勝利／敵を退けた」になる戦の、結末の言葉。[題, 下の一行, 英語の題, 英語の一行]
export const OWARI = {
  // 12/29 本物の終わりまで流して分かった残り（決まり文句のままの 12 戦）
  okehazama: ['桶狭間の勝ち', '今川義元を討ち取った', 'Victory at Okehazama', 'Imagawa Yoshimoto was slain'],
  anegawa: ['姉川の勝ち', '浅井・朝倉の勢を追い崩した', 'Victory at Anegawa', 'The Azai and Asakura were routed'],
  shitaragahara: ['設楽原の勝ち', '武田勝頼の勢は総崩れになった', 'Victory at Shitaragahara', "Takeda Katsuyori's army was routed"],
  tennoji: ['天王寺の勝ち', '本願寺の囲みを破った', 'Victory at Tennōji', 'The Honganji siege was broken'],
  t01_yamazaki: ['山崎の勝ち', '明智光秀の勢を追い崩した', 'Victory at Yamazaki', "Akechi Mitsuhide's army was routed"],
  t08_nejirozaka: ['根白坂の勝ち', '島津の夜討ちを退けた', 'Victory at Nejirozaka', 'The Shimazu night attack was beaten back'],
  k02_kawada: ['米野の戦い　勝ち', '織田秀信は岐阜城へ退いた', 'Victory at Komeno', 'Oda Hidenobu fell back to Gifu Castle'],
  k06_sekigahara: ['関ヶ原の勝ち', '石田三成の勢は総崩れになった', 'Victory at Sekigahara', "Ishida Mitsunari's army was routed"],
  k12_kashii: ['樫井の勝ち', '塙団右衛門の勢を破った', 'Victory at Kashii', "Ban Dan'emon's men were beaten"],
  k13_domyoji: ['道明寺の勝ち', '後藤又兵衛の勢を破った', 'Victory at Dōmyōji', "Gotō Matabei's men were beaten"],
  k14_yao_wakae: ['八尾・若江の勝ち', '木村・長宗我部の勢を破った', 'Victory at Yao and Wakae', 'The Kimura and Chōsokabe were beaten'],
  x15_sanada: ['天王寺口の勝ち', '家康を討ち取った', 'Victory at Tennōjiguchi', 'Ieyasu was slain'],
  inou: ['稲生の勝ち', '信勝方は総崩れになった', 'Victory at Inō', "Nobukatsu's army was routed"],
  moribe: ['森部の勝ち', '斎藤方の将を討ち取った', 'Victory at Moribe', 'Saitō captains were slain'],
  sunomata: ['墨俣の砦、成る', '寄せ手を退け、柵を守り抜いた', 'The Sunomata fort stands', 'The stockade held against the attackers'],
  echizen: ['木ノ芽峠、突破', '一揆の砦を落とし、越前へ入った', 'Kinome Pass is taken', 'The rebel forts fell and the way into Echizen opened'],
  kinome: ['木ノ芽峠の砦、落つ', '一揆の砦を奪った', 'The Kinome forts fall', "The rebels' forts were taken"],
  shigisan: ['信貴山城、落城', '松永久秀は城に火をかけ果てた', 'Shigisan Castle falls', 'Matsunaga Hisahide died in the flames'],
  kizugawa: ['木津川口の勝ち', '大船で毛利の水軍を破った', 'Victory at Kizugawa', 'The great ships broke the Mōri fleet'],
  t02_shizugatake: ['賤ヶ岳の勝ち', '佐久間盛政の勢を追い崩した', 'Victory at Shizugatake', 'Sakuma Morimasa was routed'],
  t04a_sengokubori: ['千石堀城、落城', '城は火に包まれて落ちた', 'Sengokubori Castle falls', 'The castle went down in flames'],
  t04_negoro: ['根来寺、炎上', '根来衆の坊舎が焼け落ちた', 'Negoroji burns', 'The temple halls burned down'],
  t04b_ota: ['太田城、開城', '水攻めに城方が降った', 'Ōta Castle surrenders', 'The flood forced the garrison to yield'],
  t05_ichinomiya: ['一宮城、開城', '城方は城を明け渡した', 'Ichinomiya Castle opens its gates', 'The garrison handed over the castle'],
  k01_fushimi: ['務めを果たした', '城は落ちたが、最後まで戦った', 'Duty done', 'The castle fell, but you fought to the end'],
  k03_gifu: ['岐阜城、開城', '織田秀信は城を開いて降った', 'Gifu Castle surrenders', 'Oda Hidenobu opened the gates'],
  k08_osaka_kizu: ['木津川口の砦、奪う', '大坂方の水の道を断った', 'The Kizugawa fort is taken', "Osaka's water route was cut"],
  k09_imafuku: ['今福の勝ち', '大坂方を城へ押し返した', 'Victory at Imafuku', 'The Osaka troops were driven back to the castle'],
  k10_shigino: ['鴫野の勝ち', '柵を守り、大坂方を押し返した', 'Victory at Shigino', 'The stockade held and Osaka was pushed back'],
  k17_shuumaku: ['天下静謐', '城下に静けさが戻った', 'The realm is at peace', 'Quiet returns to the town'],
};

const W = {
  quiet: '（戦わずに済んだ）',
  skip: '飛ばして次の戦へ',
  trial: '試しの戦なので、金と戦功は増えません',
};
addEn([...Object.values(OWARI).flatMap(([w, c, we, ce]) => [[w, we], [c, ce]]),
  [W.quiet, '(no fighting needed)'], [W.skip, 'Skip to next battle'], [W.trial, 'Trial battle: no money or merit is earned'], ['働き', 'Your deeds']]);
export const K1756W = W;

// ④ 星：本人が敵を討って果たした任務の数（goals5.js の starsOf と同じ割り方）
export const ownStars = (rows, won) => Math.max(won ? 1 : 0, Math.min(5, Math.round(rows.filter((r) => r.on).length * 5 / Math.max(5, rows.length))));

// ② 目標の表（goals5）を全部果たした後の任務（続きの段・逆寄せ）も結果の札に載せる。battle.js の objDone から
export function doneLog(rt, o) {
  if (!K1756C4 || o?.kind !== 'main' || !o.text) return;
  const G = rt._g5;
  if (!G?.goals?.length || !G.goals.every((g, i) => g.kind !== 'stage' || G.done[i])) return;
  (rt._k1756done || (rt._k1756done = [])).push(o.text);
}
export function lateRows(rows, log) {
  const key = (t) => String(t || '').replace(/[0-9０-９／/（）()\s]/g, '');
  const seen = new Set(rows.map((r) => key(r.t)));
  return (log || []).filter((t) => !seen.has(key(t)) && seen.add(key(t))).map((t) => ({ t, on: true }));
}

// K1886 丙8（12/30）：勝ちの札が 844×390・667×375 で下の釦の帯に切れた（賤ヶ岳 13 行で巻き 105px・586px、三方ヶ原 5 行で 34px・403px）。
//   背の低い横の画面では任務を全幅の三列にし、下に褒美・上官・位の三つを並べる。字は足さない。?k1886r=0 で前
const K1886R = !(typeof location !== 'undefined' && /[?&]k1886r=0(&|$)/.test(location.search));
const K1886CSS = !K1886R ? '' : `<style>
@media (max-height: 500px) and (orientation: landscape) {
 html body #screen .eval.ev2 .rs-card.k1756 { padding-top: 2px; padding-bottom: 4px; text-align: center; }
 html body #screen .eval.ev2 .k1756 > .rs-title { font-size: 22px; margin: 0; line-height: 1.1; }
 html body #screen .eval.ev2 .k1756 > .rs-clear, html body #screen .eval.ev2 .k1756 > .rs-stars, html body #screen .eval.ev2 .k1756 > .rs-note { display: inline-block; vertical-align: middle; margin: 0 6px 1px; font-size: 12px; letter-spacing: .02em; line-height: 1.2; }
 html body #screen .eval.ev2 .k1756 > .rs-stars i { display: inline-block; width: 14px; height: 14px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 { display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 3px 6px; text-align: left; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 > .rs-goals { display: grid; grid-column: 1 / -1; grid-template-columns: repeat(3, minmax(0,1fr)); gap: 0 8px; padding: 1px 6px; align-content: start; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-goals li { min-height: 0; gap: 4px; font-size: 12px; line-height: 1.15; padding: 1px 0; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-star { width: 12px; height: 12px; flex: none; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 > .rs-mid { grid-column: 1 / 3; display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1.1fr); gap: 6px; align-items: start; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 > .rs-rest { grid-column: 3; display: flex; flex-direction: column; gap: 2px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 > .rs-rest > *, html body #screen .eval.ev2 .rs-card.k1756 .rs-3 > .rs-mid > * { margin: 0; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-rew { padding: 2px 6px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-rew h3 { margin: 0; font-size: 12px; line-height: 1.2; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-rew li { min-height: 0; gap: 4px; font-size: 12px; line-height: 1.25; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-ic { width: 13px; height: 13px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-after { display: flex; flex-direction: column; gap: 2px; margin: 0; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-after .rs-af { padding: 2px 6px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-after * { white-space: normal; font-size: 12px; line-height: 1.2; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-after dd { display: flex; flex-wrap: wrap; gap: 0 6px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .t8g { padding: 1px 6px; font-size: 12px; gap: 1px 6px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .t8g .sum { font-size: 12px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .t8g .lv { flex-basis: 100%; min-width: 0; flex-wrap: wrap; gap: 1px 6px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-fate { margin: 0; padding: 1px 6px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-fate :is(ul, .rs-new) { gap: 0 6px; margin: 0; font-size: 12px; line-height: 1.2; }
 html body #screen .eval.ev2 .rs-card.k1756 > .fb-note { position: absolute; top: 0; right: 6px; margin: 0 !important; max-width: 150px; z-index: 2; }
 html body #screen .eval.ev2 .rs-card.k1756 > .rs-btns { margin-top: 3px; }
}
@media (max-height: 400px) and (orientation: landscape) and (max-width: 720px) {
 html body #screen .eval.ev2 .rs-card.k1756 > .rs-title { font-size: 19px; }
 html body #screen .eval.ev2 .rs-card.k1756 > .fb-note { top: -12px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-goals li { line-height: 1.1; padding: 0; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-rew li { line-height: 1.15; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-after * { line-height: 1.15; }
}
html body #screen .eval.ev2 .rs-wrap:has(> .k1756) { margin-top: 0; margin-bottom: 0; }
html body #screen .eval.ev2 .rs-card.k1756 #ev-actions { box-shadow: none; }
</style>`;

// ① 携帯の横：目標｜得た物｜組と次の事 の三列にして、下の釦の帯の裏に切れないようにする
export const K1756CSS = !K1756C4 ? '' : `<style>
  .ev2 .k1756 .rs-rest { grid-column: 1 / -1; min-width: 0; }
  .ev2 .k1756 .rs-rest > * { margin-top: 0; }
  .ev2 .k1756 .rs-note { margin: 0 0 4px; text-align: center; font-size: 13px; line-height: 1.3; color: #e6c879; }
  .ev2 .k1756 .rs-3 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; align-items: start; }
  .ev2 .k1756 .rs-3 > .rs-goals { justify-content: flex-start; }
  .ev2 .k1756 .rs-goals li small { display: inline-block; font-size: 1em; }
  .ev2 .k1756 .rs-mid { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .ev2 .k1756 .rs-mid > * { margin: 0; }
  @media (min-width: 700px) { html body #screen .eval.ev2 .k1756 .rs-3.many > .rs-goals { display: grid; grid-template-columns: 1fr 1fr; gap: 1px 8px; align-content: start; } }
  @media (max-height: 500px) and (min-width: 700px) {
    html body #screen .eval.ev2 .rs-card.k1756 { padding-top: 2px; text-align: center; }
    html body #screen .eval.ev2 .k1756 > .rs-title { font-size: 24px; margin: 0; line-height: 1.15; }
    html body #screen .eval.ev2 .k1756 > .rs-clear, html body #screen .eval.ev2 .k1756 > .rs-stars, html body #screen .eval.ev2 .k1756 > .rs-note { display: inline-block; vertical-align: middle; margin: 0 8px 2px; font-size: 13px; letter-spacing: .05em; line-height: 1.3; }
    html body #screen .eval.ev2 .k1756 > .rs-stars i { display: inline-block; width: 15px; height: 15px; }
    html body #screen .eval.ev2 .k1756 .rs-3, html body #screen .eval.ev2 .k1756 .t8g, html body #screen .eval.ev2 .k1756 .rs-fate { text-align: left; }
    html body #screen .eval.ev2 .k1756 .rs-3.many { grid-template-columns: minmax(0, 1.9fr) minmax(0, .8fr) minmax(0, 1fr); }
    html body #screen .eval.ev2 .k1756 .rs-3.many > .rs-goals { display: grid; grid-template-columns: 1fr 1fr; gap: 1px 8px; align-content: start; }
    html body #screen .eval.ev2 .rs-card.k1756 .rs-3 { grid-template-columns: minmax(0, 1.25fr) minmax(0, .9fr) minmax(0, 1.05fr); gap: 6px; }
    html body #screen .eval.ev2 .k1756 .rs-goals { gap: 1px; padding: 3px 8px; }
    html body #screen .eval.ev2 .k1756 .rs-goals li { min-height: 17px; gap: 6px; font-size: 12px; line-height: 1.2; }
    html body #screen .eval.ev2 .k1756 .rs-goals li span { -webkit-line-clamp: 2; }
    html body #screen .eval.ev2 .rs-card.k1756 .rs-3.many { grid-template-columns: minmax(0, 1.75fr) minmax(0, .85fr) minmax(0, 1fr); }
    html body #screen .eval.ev2 .k1756 .rs-3.many > .rs-goals li span { -webkit-line-clamp: 3; }
    html body #screen .eval.ev2 .k1756 .rs-star { width: 14px; height: 14px; }
    html body #screen .eval.ev2 .k1756 .rs-rew { padding: 3px 8px; }
    html body #screen .eval.ev2 .k1756 .rs-rew h3 { margin: 0; font-size: 13px; line-height: 1.2; }
    html body #screen .eval.ev2 .k1756 .rs-rew li { min-height: 19px; gap: 6px; font-size: 12px; line-height: 1.2; }
    html body #screen .eval.ev2 .k1756 .rs-ic { width: 15px; height: 15px; }
    html body #screen .eval.ev2 .k1756 .rs-face { width: 24px; height: 24px; }
    html body #screen .eval.ev2 .k1756 .rs-rest { grid-column: auto; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    html body #screen .eval.ev2 .k1756 .rs-rest > * { margin: 0; }
    html body #screen .eval.ev2 .k1756 .rs-fate { padding: 2px 8px; }
    html body #screen .eval.ev2 .k1756 .rs-fate ul { gap: 1px 8px; font-size: 12px; }
    html body #screen .eval.ev2 .k1756 .rs-fate .rs-new { font-size: 12px; margin: 1px 0 0; }
    html body #screen .eval.ev2 .k1756 .t8g { margin: 0; padding: 1px 8px; font-size: 12px; gap: 2px 8px; }
    html body #screen .eval.ev2 .k1756 .t8g .sum { font-size: 13px; }
    html body #screen .eval.ev2 .k1756 .t8g .lv { flex-basis: 100%; min-width: 0; flex-wrap: wrap; gap: 1px 6px; }
    html body #screen .eval.ev2 .k1756 .t8g .br { min-width: 24px; }
    html body #screen .eval.ev2 .k1756 .rs-fate ul, html body #screen .eval.ev2 .k1756 .rs-new { line-height: 1.2; }
    html body #screen .eval.ev2 .k1756 .rs-after { display: flex; flex-direction: column; gap: 2px; margin: 0; font-size: 12px; }
    html body #screen .eval.ev2 .k1756 .rs-after * { white-space: normal; font-size: 12px; line-height: 1.25; }
    html body #screen .eval.ev2 .k1756 .rs-after .rs-boss dd { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 6px; }
    html body #screen .eval.ev2 .k1756 .rs-after .rs-boss dd > b, html body #screen .eval.ev2 .k1756 .rs-after .rs-boss dd > span { white-space: nowrap; }
    html body #screen .eval.ev2 .rs-card.k1756 #ev-actions { box-shadow: none; }
    /* 12/29：釦の下の「感想・不具合を送る」が 844×390 で画面の下に切れた。空いている右上の角へ（k1444a8 と同じ置き場）。押せる高さ 44px はそのまま */
    html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-fate { margin: 0; padding: 1px 6px; }
 html body #screen .eval.ev2 .rs-card.k1756 .rs-3 .rs-fate :is(ul, .rs-new) { gap: 0 6px; margin: 0; font-size: 12px; line-height: 1.2; }
 html body #screen .eval.ev2 .rs-card.k1756 > .fb-note { position: absolute; top: 0; right: 6px; margin: 0 !important; max-width: 150px; z-index: 2; }
  }
  @media (max-width: 699px) { .ev2 .k1756 .rs-3 { grid-template-columns: 1fr; } }
  /* 12/29（野田福島の写真・全戦共通）：任務の行と上官の一言を二行で切り落とす決まり（line-clamp）が残り、パソコンの札で字が枠の縁で切れた（65 戦の全部・最大 39px）。切らずに折って枠を伸ばす。段の多い札は任務の欄を広く */
  html body #screen .eval.ev2 .rs-goals li span .k1848l { font: inherit; color: inherit; word-break: keep-all; overflow-wrap: anywhere; }
  html body #screen .eval.ev2 .rs-card.k1756 .rs-goals li span { display: block !important; -webkit-line-clamp: none !important; overflow: visible !important; }
  html body #screen .eval.ev2 .rs-card.k1756 .rs-after .rs-boss :is(dd, q) { -webkit-line-clamp: none !important; max-height: none !important; overflow: visible !important; white-space: normal !important; }
  html body #screen .eval.ev2 .rs-card.k1756 .rs-after .rs-boss q { display: block; }
  @media (min-width: 900px) and (min-height: 501px) { html body #screen .eval.ev2 .rs-card.k1756 .rs-3.many { grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr); } }
</style>` + K1886CSS;
