// 今の目標一件を大きく示し、一覧は開いた時だけ見せる。兵数も同じ札へ収める。
// 達成条件と採点は goals5.js のまま。並びを保ち、字が変わる時だけ書く。
import { SHUIN, SUMI1 } from './shuin.js';
import { S } from './settings.js';
import { kokugenTick } from './kokugen.js';
import { fiveGoals, ownCount, mawari } from './goals5.js';
import { currentObjective } from './mission_guide.js';
import { stageNow } from './stages.js';
import { screenWords } from './screen_words.js';
import { ninmuMap, K1848, oreme } from './ninmu10.js';
import { isEn, tr } from './i18n.js';
import { pressWords } from './speech_clean.js';
import { siegePathStrip, hasSiegePath } from './siege_path.js';
import { jikanOn, jikanText, jikanSwap, jikanCount } from './k780_jikan.js';
import { stampTick, G1218 } from './guide_1218.js';
import { fudaShime, fudaBan } from './fuda_shime_1227.js';
import { K1825 } from './k1756_c1.js';
import { VIEW } from './viewport.js';   // 11/17 K365：innerWidth を毎コマ読まない（札を書き換えた後の配置のやり直しを避ける）

const CSS = `
html:root body #hud #h-prog.goal-mode.goal-mode { padding:9px 14px 10px 12px; background:rgba(var(--iro-sumi-0-c,14,12,10),.66); border:none; border-radius:6px;
 box-shadow:0 2px 10px rgba(0,0,0,.35); width:max-content; min-width:220px; max-width:min(420px, calc(100vw - 140px)); animation:none; transform:none; }
/* 折れる時は「〜で／〜を」の語の切れ目だけで折り、「討て」「柴／田勢」のように語の途中で落ちないように（t05 critic60「攻め入／る」） */
#hud #h-prog .pg-goals li span { white-space:normal; word-break:keep-all; overflow-wrap:anywhere; text-wrap:balance; line-break:strict; min-width:0; flex:1 1 auto; }   /* 11/8 critic60 本能寺：「守／る」と一字だけ次の行へ落とさない */
html:root body #hud#hud #h-prog.goal-mode > :not(.pg-goals) { display:none !important; }
html:root body #hud#hud #h-prog.goal-mode > .pg-goals { display:block !important; }
#hud #h-prog .pg-goals { display:none; color:var(--iro-washi-0,#fff); text-align:left; text-shadow:0 1px 2px rgba(0,0,0,.8); }
#hud #h-prog.goal-mode .pg-goals { display:block; }
#hud #h-prog .pg-goals h3 { display:flex; align-items:baseline; gap:12px; margin:0 0 6px; font-size:max(17px, calc(17px * var(--text-scale, 1))); font-weight:700; letter-spacing:.08em; color:var(--iro-washi-0,#fff); line-height:1.3; }
#hud #h-prog .pg-goals h3 b { margin-left:auto; font-size:15px; font-weight:700; letter-spacing:.02em; color:var(--iro-washi,#f3e2b4); font-variant-numeric:tabular-nums; }
#hud #h-prog .pg-goals h3 b[hidden] { display:none; }
#hud #h-prog .pg-goals h3 b.warn { color:var(--iro-kin-2,#f0c060); }
#hud #h-prog .pg-goals h3 b.crit { color:var(--iro-shu-1,#ff8a70); }
#hud #h-prog .pg-goals h3 b.over { color:var(--iro-washi-4,#a39a8a); text-decoration:line-through; }
#hud #h-prog .pg-goals ul { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:5px; }
#hud #h-prog .pg-goals li { display:flex; align-items:center; gap:10px; font-size:max(15px, calc(15px * var(--text-scale, 1))); line-height:1.3; white-space:nowrap; color:var(--iro-washi,#e6dfd2); }
/* 携帯では今する一件だけ。兵数と同じ札に収める。 */
#hud #h-prog .pg-goals li:not(.now) { display:none; }
#hud #h-prog.goals-all-rows .pg-goals li { display:flex; }
#hud #h-prog .pg-goals .goals-toggle, #hud #h-prog .pg-goals li em.tm { display:none !important; }
#hud #h-prog .pg-goals li i { flex:none; position:relative; width:16px; height:16px; border:2px solid var(--iro-washi-0,#f3efe6); border-radius:2px; box-sizing:border-box; }
#hud #h-prog .pg-goals li em { font-style:normal; font-size:13px; color:var(--iro-washi,#f3e2b4); font-variant-numeric:tabular-nums; }
#hud #h-prog .pg-goals li em.tm { margin-left:auto; padding-left:10px; }
#hud #h-prog .pg-goals li em.tm.warn { color:var(--iro-kin-2,#f0c060); }
#hud #h-prog .pg-goals li em.tm.crit { color:var(--iro-shu-1,#ff8a70); }
#hud #h-prog .pg-goals li.now { color:var(--iro-washi-0,#fff); font-weight:800; font-size:max(17px, calc(17px * var(--text-scale, 1))); background:rgba(var(--iro-shu-c,224,38,26),.28); border-radius:4px; margin:0 -5px; padding:2px 5px; }
#hud #h-prog .pg-goals li.now i { border-color:var(--iro-shu-2,#ff5a46); box-shadow:0 0 6px rgba(var(--iro-shu-2-c,255,70,50),.8); }
#hud #h-prog .pg-goals li.now i::before { content:""; position:absolute; left:3px; top:3px; width:6px; height:6px; border-radius:50%; background:var(--iro-shu-2,#ff5a46); }
/* 12/22 遊んだ人の声「ミッション済みの印が小さい」：済みは緑に塗った箱と太い白の✓（箱から上へはみ出す大きさ） */
#hud #h-prog .pg-goals li.done i { width:21px; height:21px; margin:-3px 0 -2px -2px; border-color:var(--iro-moegi-2,#9fe08a); background:var(--iro-moegi,#2f7d43); border-radius:4px; box-shadow:0 0 0 1px rgba(0,0,0,.5), 0 0 8px rgba(var(--iro-moegi-2-c,159,224,138),.55); }
#hud #h-prog .pg-goals li.done i::after { content:""; position:absolute; left:5px; top:-6px; width:7px; height:16px; border:solid var(--iro-washi-0,#fff); border-width:0 4px 4px 0; transform:rotate(40deg); filter:drop-shadow(0 1px 1px rgba(0,0,0,.6)); }
${SHUIN ? `/* 12/28：済みは朱の角印に「功」の一字（shuin.js と同じ朱） */
#hud #h-prog .pg-goals li.done:not(.quiet) i { border-color:var(--iro-washi,#f6ead2); background:var(--iro-shu,#b3261a); border-radius:3px; box-shadow:0 0 0 1px var(--iro-sumi,#14120f); transform:rotate(-4deg); }
#hud #h-prog .pg-goals li.done:not(.quiet) i::after { content:"${SUMI1}"; left:0; top:0; width:100%; height:100%; border:0; transform:none; filter:none; display:grid; place-items:center; font:900 15px/1 var(--iro-ji,) "Yuji Syuku","Hiragino Mincho ProN","Noto Serif JP",serif; font-style:normal; color:var(--iro-washi,#f6ead2); }
` : ''}#hud #h-prog .pg-goals li.done span { color:var(--iro-washi-2,#cfc9bc); }
/* 12/27 K1227Q：本人が一人も討たずに済んだ行（歩くだけの段）は緑の ✓ を出さず、細い線の箱と薄い字で残す */
#hud #h-prog .pg-goals li.done.quiet i { width:14px; height:14px; margin:0; background:transparent; border-color:var(--iro-washi-5,#8a8476); box-shadow:none; }
#hud #h-prog .pg-goals li.done.quiet i::after { content:none; }
#hud #h-prog .pg-goals li.done.quiet span { color:var(--iro-washi-3,#a8a294); }
#hud #h-prog .pg-goals li.fail { color:var(--iro-washi-5,#8f887c); }
#hud #h-prog .pg-goals li.fail span { text-decoration:line-through; }
#hud #h-prog .pg-goals li.fail i { border-color:var(--iro-shu-2,#ff6a50); background:rgba(var(--iro-shu-2-c,255,90,70),.22); }
#hud #h-prog .pg-goals li.fail i::before, #hud #h-prog .pg-goals li.fail i::after { content:""; position:absolute; left:5px; top:0; width:3px; height:12px; background:var(--iro-shu-1,#ff8a70); transform:rotate(45deg); }
#hud #h-prog .pg-goals li.fail i::after { transform:rotate(-45deg); border:0; }
#hud #h-prog .pg-goals li.pop i { animation:goal-pop .45s ease-out 1; }
@keyframes goal-pop { 0% { transform:scale(1); } 40% { transform:scale(1.45); } 100% { transform:scale(1); } }
html:root body #hud#hud#hud#hud #h-prog#h-prog#h-prog.goals-empty { visibility:hidden !important; }
body.rm #hud #h-prog .pg-goals, body.rm #hud #h-prog .pg-goals * { animation:none !important; transition:none !important; }
@media (prefers-reduced-motion:reduce) { #hud #h-prog .pg-goals, #hud #h-prog .pg-goals * { animation:none !important; transition:none !important; } }
/* 稲生だけにあった上の真ん中の時の棒は、目標の見出しの残り時間と二重になる */
#tl-bar { display:none !important; }
@media (max-height:500px) {
 html:root body #hud #h-prog.goal-mode.goal-mode { padding:6px 10px 7px 9px; min-width:180px; }
 #hud #h-prog .pg-goals h3 { font-size:14px; margin-bottom:3px; }
 #hud #h-prog .pg-goals h3 b { font-size:13px; }
 #hud #h-prog .pg-goals ul { gap:2px; }
 #hud #h-prog .pg-goals li { font-size:13px; gap:7px; }
 #hud #h-prog .pg-goals li em { font-size:12px; }
 #hud #h-prog .pg-goals li i { width:13px; height:13px; }
 #hud #h-prog .pg-goals li.now i::before { left:2px; top:2px; width:5px; height:5px; }
 #hud #h-prog .pg-goals li.done i { width:18px; height:18px; margin:-3px 0 -2px -2px; }
 #hud #h-prog .pg-goals li.done i::after { left:4px; top:-5px; width:6px; height:14px; border-width:0 3px 3px 0; }
 #hud #h-prog .pg-goals li.fail i::before, #hud #h-prog .pg-goals li.fail i::after { left:4px; height:10px; }
}
html:root body #hud #h-prog.goal-mode.goal-mode {
 box-sizing:border-box; width:min(320px,36vw); min-width:0; max-width:calc(100vw - 16px);
 max-height:none; padding:8px 10px; background:var(--iro-sumi,#14120f); text-align:left;
}
#hud #h-prog .pg-goals h3 { display:none; }
html:root body #hud#hud#hud #h-prog#h-prog.current-action .pg-goals :is(h3,.battle-progress) { display:none !important; }
#hud #h-prog .pg-st span { text-shadow:0 1px 2px #000, 0 0 4px #000; }
html:root body #hud #h-prog .pg-goals li.now {
 gap:8px; margin:0; padding:4px 0; background:none;
 font-size:max(22px,calc(22px * var(--text-scale,1))); line-height:1.35;
}
#hud #h-prog .pg-goals li.now i { display:none; }
#hud #h-prog .pg-goals li.now::before { content:'●'; flex:none; color:var(--iro-kin-1,#fff3ba); font-size:14px; /* 今の目標は向きを持たない丸印一つ。 */ }
#hud #h-prog .pg-goals li.now em { font-size:18px; }
html:root body #hud #h-prog.goals-all-rows .pg-goals li.now { font-size:inherit; }
/* 田野は五目標を残す。携帯横で現在行だけ大きく継承して札が膨らむのを防ぐ。 */
@media (max-height:500px) {
 html:root body #hud #h-prog[data-battle="tano"].goals-all-rows .pg-goals li,
 html:root body #hud #h-prog[data-battle="tano"].goals-all-rows .pg-goals li.now {
  font-size:max(15px,calc(15px * var(--text-scale,1))); line-height:1.3; gap:6px; padding:0;
 }
 html:root body #hud #h-prog[data-battle="tano"] .pg-goals ul { gap:3px; }
}
/* 11/10 iPhone 横 874×402 の見回り：五つを並べる戦（小田原・山崎など）で、済んでいない段が二行ずつ折れて札が画面の四割近くを覆い、
   右下の「守る」「突く」に被った。携帯の背の低い画面では、今の段の他は一行に詰めて末を「…」にする（①から全部並べる決まりは残す）。 */
@media (max-height:500px) {
 html:root body #hud#hud#hud#hud #h-prog#h-prog#h-prog.goals-all-rows .pg-goals li:not(.now) {
  font-size:13px !important; line-height:1.25 !important; gap:6px !important; padding:0 !important; white-space:nowrap !important;
 }
 html:root body #hud#hud#hud#hud #h-prog#h-prog#h-prog.goals-all-rows .pg-goals li:not(.now) span {
  white-space:nowrap !important; overflow:hidden !important; text-overflow:ellipsis !important; min-width:0;
 }
 html:root body #hud#hud#hud#hud #h-prog#h-prog#h-prog.goals-all-rows .pg-goals li:not(.now) i { width:13px; height:13px; }
 html:root body #hud#hud#hud#hud #h-prog#h-prog#h-prog.goals-all-rows .pg-goals ul { gap:2px !important; }
}
/* 田野の五番目は三人の最期までが任務。省略で場所や行いを欠かさず枠内へ折る。 */
html:root body #hud#hud#hud#hud #h-prog#h-prog#h-prog[data-battle="tano"].goals-all-rows .pg-goals li span {
 min-width:0; flex:1; white-space:normal !important; overflow:visible !important; text-overflow:clip !important;
}
#hud #h-prog.goals-all-rows .pg-goals li.now i { display:block; }
/* 11/14 司令塔 束C：右上の任務札は全戦で一行。今の目標も折らずに末を「…」へ（三行で画面を塞いだ） */
/* K360（11/17 kaito・長篠「大宮前の柵の内で、寄せる武田の物見…」）：一行で末を「…」で切ると、何をするかが読めない。
   字は増やさず、収まらない時だけ二行まで折る（三行以上にはしない）。折り目は語の切れ目（上の決まり） */
html:root body #hud#hud#hud#hud #h-prog#h-prog#h-prog .pg-goals li span[data-clamp] { white-space:normal !important; overflow:hidden !important; text-overflow:clip !important; min-width:0; display:-webkit-box !important; -webkit-box-orient:vertical; -webkit-line-clamp:2; line-clamp:2; flex:1 1 auto; word-break:normal !important; overflow-wrap:anywhere !important; line-break:strict; }   /* 語の塊が一行より長いと番号だけが一行目に残った（長篠）。この一行は字の間でも折る */
html:root body #hud#hud#hud#hud #h-prog#h-prog#h-prog .pg-goals li { white-space:normal !important; min-width:0; }
html:root body #hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode { max-width:min(46vw, 520px) !important; }
html:root body #hud#hud#hud#hud #h-prog#h-prog#h-prog .pg-goals li span[data-clamp] em { display:inline; }
/* K516（11/21 クラウド29・司令塔「英語の字が任務の札から切れる」）：英語は同じ意味で字が長く、二行で末が切れた（三木「Climb the Hirata watchtower and look…」）。
   英語の時だけ札を少し広げ、字を一段小さく（19px・最小12pxの決まりの内）、三行まで折る。日本語の二行の決まりはそのまま */
html:root[lang="en"] body #hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode { width:min(400px,46vw) !important; }
html:root[lang="en"] body #hud#hud#hud#hud #h-prog#h-prog#h-prog .pg-goals li.now { font-size:max(19px,calc(19px * var(--text-scale,1))) !important; line-height:1.3 !important; }
html:root[lang="en"] body #hud#hud#hud#hud #h-prog#h-prog#h-prog .pg-goals li span[data-clamp] { -webkit-line-clamp:3; line-clamp:3; overflow-wrap:break-word !important; }
/* 11/14 束C（クラウドC）：右上は「両軍の人数＋任務一行」だけ。「目標 あとNこ」の字の行は出さず、城攻めの区画の帯も背の低い携帯では出さない（稲葉山の札が三段で画面の四割） */
#hud #h-prog .pg-goals .battle-progress { display:none !important; }
@media (max-height:500px) { html:root body #hud #h-prog .pg-goals .siege-path { display:none !important; } }
#hud #h-prog.goals-all-rows .pg-goals li.now::before { content:none; }
html:root body #hud #h-prog .pg-goals #armybar {
 position:static !important; width:100% !important; max-width:none !important;
 min-width:0 !important; margin:0 0 6px !important; transform:none !important;
 background:none !important; box-shadow:none !important;
}

/* 数の補足は目標の下へ。本文と同じ大きさで場所を奪わない。 */
#hud #h-prog .pg-goals li em.goal-count { display:block; font-size:max(13px,calc(13px * var(--text-scale,1))); line-height:1.4; }
#hud #h-prog .battle-progress { font-size:max(20px,calc(20px * var(--text-scale,1))) !important; gap:8px !important; margin-top:3px !important; font-variant-numeric:tabular-nums; }
#hud #h-prog .battle-progress > span:last-child { display:none !important; }
/* 墨俣は短い一行と進み具合に収める。拡大時は省略せず折り返す。 */
html:root body #hud#hud#hud.battle-order #h-prog#h-prog[data-battle="sunomata"].goal-mode {
 width:min(320px,calc(100vw - 24px)) !important; max-width:calc(100vw - 24px) !important; padding:6px 10px !important;
}
html:root body #hud#hud#hud.battle-order #h-prog#h-prog[data-battle="sunomata"].goal-mode .pg-goals li.now {
 font-size:max(20px,calc(20px * var(--text-scale,1))) !important; line-height:1.3 !important; gap:4px !important; padding:2px 0 !important;
}
#hud #h-prog[data-battle="sunomata"] .battle-progress > span:last-child { min-width:32px !important; max-width:48px !important; }
#hud #h-prog[data-battle="sunomata"] .pg-goals li.now::before { content:none; }
html:root body #hud#hud#hud.battle-order #h-prog#h-prog[data-battle="sunomata"] .pg-goals #armybar#armybar { margin-bottom:3px !important; gap:3px !important; }
html:root body #hud#hud#hud.battle-order #h-prog#h-prog.goal-mode .pg-goals li em.goal-count { font-size:max(20px,calc(20px * var(--text-scale,1))) !important; }
html:root body #hud#hud#hud.battle-order #h-prog#h-prog.goal-mode .pg-goals h3:has(b:not([hidden])) { display:flex !important; margin:0; }

`;

// 先手・一の手・寄せ手は戦の言葉のまま（kaito も「先手 18／30」と使う。「林勢の先手」が「林勢の敵」になっていた）
const goalWords = (s0) => plainGoal(ninmuMap(s0));   // K1848：段ごとの字の表（ninmu10_map_*.js）。段の行・続きの一行のどちらもここを通る
const plainGoal = (s) => s.includes('たおせ') ? screenWords(s).replace(/倒せ/g, 'たおせ') : screenWords(s);

// 12/25 任務の札の二行目が右で切れ、数（9/39）が読めない（試し遊び 渡川・田原・七尾・鉢形）。根は三つ：①今の行に inline で keep-all＋overflow-wrap:normal を付け、
//   読点の後の長い塊が折れずに右へはみ出して切れた ②携帯の横（高さ500px以下）と data-clamp の二・三行止めで残りが「…」になり、末の数が消えた
//   ③読点のある文は読点の後だけが折れ目で、後ろの塊が長いと行に入らない。今の行は全部の行を見せ、長い塊は語の切れ目でも折る（字の大きさは変えない・?fudamigi=0 で前）
const FUDAMIGI = !(typeof location !== 'undefined' && /[?&]fudamigi=0\b/.test(location.search));
const FUDA_CSS = `
html:root body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode .pg-goals li.now { white-space:normal !important; overflow:visible !important; text-overflow:clip !important; }
html:root body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode .pg-goals li.now span[data-clamp] {
 display:block !important; -webkit-line-clamp:unset !important; line-clamp:unset !important; white-space:normal !important; overflow:visible !important; text-overflow:clip !important;
}`;
// 語の切れ目（で・を・へ・に・と・の・から・まで の後）にだけ折れ目を置く。残りが三字より短い所では折らない
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// K087（11/13 司令塔）：「幕の／口から」のように、二字までの語の「の」の後では折らない（幕の口・寺の門は一語に読む）
// K516 英語の時は折れ目を入れず一文のまま訳す（<wbr> で字が切れ『3　真田丸の』『西へ』が日本語で残った・クラウド 11/21）
const phraseBreaks = (s) => {
  if (isEn()) return esc(tr(s));
  const t = esc(s);
  /* 11/18 owner-1 桶狭間の写真：「組に／合流し、雨の谷を下る」と行をそろえる働きで語の途中寄りに折れた。読点が中ほどにある文は読点の後だけで折る */
  const ci = t.indexOf('、');
  if (ci >= 4 && t.length - ci > 4) {
    const parts = t.replace(/、(?![、。」）])/g, '、<wbr>').split('<wbr>');
    return (FUDAMIGI ? parts.map((p) => p.length > 10 ? wordBreaks(p) : p) : parts).join('<wbr>');
  }
  return wordBreaks(t);
};   // 11/9 iPhone 874×402：「斜面で、」の「で」の後で折れて行の頭が「、」になった。句読点の前では折らない
const wordBreaks = (t) => {
  let last = 0;
  return t.replace(/(から|まで|[でをへにとの、])(?![、。」）])(?=[^\s]{3,})/g, (m, p, off) => {
    if (p === 'の' && t.slice(last, off).split(/[\s　]/).pop().length < 3) return m;
    last = off + m.length; return m + '<wbr>';
  });
};
// K1848：札の折り方は ninmu10.js の oreme（終わりの札と同じ関数）。札の一行は約 14.8 字ぶん（どの画面でも同じ割合）。?k1848=0 で前
const fold = (s, num) => { const r = K1848 && K1825 && !isEn() ? oreme(s, num) : null; return r && r.map(esc).join('<br>'); };
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
let styled = false;
// 一件の表示と一覧の開閉を共有する。達成・時間切れの判定は元の目標表のまま。
// 済んだ目標の数と棒を同じ札に示す。経過時間を達成と混ぜない。
// 11/19 クラウド kaito2（見た目の見回り・高遠の城攻め 874×402）：戦が自分で①〜⑥の時の順の番号を付けた任務（kaito 三1・三3）は、
//   ここで足す行の番号と重なり「1　④　二の丸の…」と二つ並び、先の「1」は段が進んでも変わらなかった。字が丸の番号で始まる時は行の番号を足さない
// 11/28 K516 クラウド 樫井（英語の act bot --mobile）：今でない行は esc だけで書くため、番号つきの「5　村の北の口で…」が画面の見張りの訳まで日本語のまま出た。英語は番号を付ける前に訳す
const goalNo = (i, text) => { const w = isEn() ? tr(String(text)) : goalWords(text); return i == null || /^[\u2460-\u2473]/.test(String(w).trim()) ? w : `${i + 1}${isEn() ? ' ' : '　'}${w}`; };
// 根5（12/09 クラウドし）：表の後の任務の一行。戦の見出し→主の任務の一文目→段の一行の順に取り、頭の番号は外す
const K5KEEP = () => !/[?&]k5keep=0/.test(globalThis.location?.search || '');
function tailText(rt) {
  let t = '';
  try { t = rt.def.missionHeading?.(rt) || ''; } catch (e) { t = ''; }
  if (!t) t = String(currentObjective(rt)?.text || '').replace(/^使番「|」$/g, '').split(/[。／]/)[0].trim();
  if (!t) t = stageNow(rt)?.line || '';
  return pressWords(rt, String(t).replace(/^[\u2460-\u2473]\s*/, '').replace(/^\d+[\s　]*/, '').trim());
}
export function battleProgress(parent, rt, done, total) {
  let pg = parent._pg;
  if (!pg || pg.parentNode !== parent) {
    pg = parent._pg = document.createElement('div'); pg.className = 'battle-progress'; pg.setAttribute('role', 'status');
    pg.style.cssText = 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:6px;color:var(--iro-washi-0,#fff3df);font:700 max(18px,calc(18px * var(--text-scale,1)))/1.4 sans-serif';
    const label = document.createElement('span'); pg.appendChild(label); pg._label = label;
    const f = document.createElement('i'); f.style.cssText = 'display:block;height:100%;width:0;background:var(--iro-kin-2,#e0b84c);border-radius:2px'; const track = document.createElement('span'); track.style.cssText = 'flex:1;min-width:64px;max-width:120px;height:8px;background:var(--iro-sumi-5,#514a40)'; track.setAttribute('aria-hidden', 'true'); track.appendChild(f); pg.appendChild(track); pg._f = f;
    parent.appendChild(pg);
  }
  const remaining = Math.max(0, total - done);
  // 手順の数を倒す人数に見せない。戦が示す人数は、実際の敵から数える。
  const detail = rt.def.missionProgress?.(rt);
  pg.style.display = detail === '' ? 'none' : 'flex';
  pg.lastChild.style.display = detail != null ? 'none' : '';
  const label = detail ?? (remaining ? `手順 あと${remaining}件` : '目標 すべて達成');
  const shown = rt.def.key === 'sunomata' ? `${label}・制限時間なし` : label;
  if (pg._label.textContent !== shown) pg._label.textContent = shown;
  const w = Math.round(total ? done / total * 100 : 0);
  if (pg._w !== w) { pg._w = w; pg._f.style.width = w + '%'; }
}
// 12/10 試し遊びの人（iPhone 横）：右上の目標の枠が横幅の三分の一を越えて視野をふさいだ。携帯の横（高さ500px以下）では、
//   「目標」の見出しを消し、今の一行だけを小さな字（13px）で一行に詰め、枠の幅を画面の四分の一ほどにする（全戦共通・?k1210goal=0 で前）
if (typeof location !== 'undefined' && /[?&]k1254wrap=0\b/.test(location.search)) document.documentElement.classList.add('k1254wrap-off');
const SMALL_GOAL = !(typeof location !== 'undefined' && /[?&]k1210goal=0\b/.test(location.search));
const SMALL_CSS = `
@media (max-height: 500px) {
  html:root body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode { max-width:min(240px, 27vw) !important; padding:4px 8px !important; }
  html:root body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode .pg-goals h3 { display:none !important; }
  html:root body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode .pg-goals li { white-space:nowrap !important; overflow:hidden !important; text-overflow:ellipsis !important; font-size:13px !important; line-height:1.35 !important; }
  html:root body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode .pg-goals li:not(.now) { display:none !important; }
  html:root body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode .pg-goals li span { font-size:13px !important; }
  /* K1254（12/20 全戦の遊び B21・杭瀬川「刈田の島左近の兵に槍を入れ、…」）：今の一行は「…」で切らず二行まで折る（?k1254wrap=0 で前） */
  html:not(.k1254wrap-off) body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode .pg-goals li.now { white-space:normal !important; text-overflow:clip !important; }
  html:not(.k1254wrap-off) body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode .pg-goals li.now span { white-space:normal !important; display:-webkit-box !important; -webkit-box-orient:vertical; -webkit-line-clamp:3; line-clamp:3; overflow:hidden !important; overflow-wrap:anywhere !important; line-break:strict; }
}`;
// 12/23 F75（英語の iPhone 844×390：右上の今の一行が二行で切れる＝英語は日本語の二倍ほど長い。九つの家 135 戦の 124 戦で『.now>span 切れ 縦』）：
//   ?f64mis=1（旧 ?f75goal3=1・既定は切）の時だけ、英語で今の一行の箱を広げ（27vw→36vw・上限 240→300px）三行まで折る。日本語は変えない。
const F75_GOAL3 = typeof location !== 'undefined' && /[?&](?:f64mis|f75goal3)=1\b/.test(location.search);   // 12/23 司令塔：旗は ?f64mis=1 一本（hud_cards.js の三行と合わせる）。?f75goal3=1 は別名として残す
const SMALL_CSS_F75 = F75_GOAL3 ? `
@media (max-height: 500px) {
  html[lang="en"] body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode { max-width:min(300px, 36vw) !important; }
  html[lang="en"]:not(.k1254wrap-off) body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog.goal-mode .pg-goals li.now span { -webkit-line-clamp:3 !important; line-clamp:3 !important; }
}` : '';
// 12/27 文句表の束4（携帯の画面・docs/specs/monku_taba4_1227.md）：iPhone 横で「味方 29,994人」が二行に折れ、敵の数と高さがずれ、右上の枠が縦に伸びた（15 件）。
//   根＝人数の字は 16px・字間 .08em のまま、枠だけ 12/10 に 27vw へ狭めた。そこへ hud_common.js の tension-css が折り返しを許した（white-space:normal・anywhere）。
//   携帯の横（高さ 500px 以下）では人数の字を 13px・字間 0・折らない、に一か所で決める（全戦共通・?try=1 か ?mk1227d=1 で入・?mk1227d=0 で前）
export const MK4 = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('mk1227d');   /* 12/29：皆の既定へ（index.html の MK・?mk1227d=0 で前） */
const MK4_CSS = MK4 ? `
@media (max-height: 500px) {
  html:root body #hud#hud#hud#hud#hud #armybar#armybar#armybar .side .nm { font-size:13px !important; letter-spacing:0 !important; gap:4px !important; flex-wrap:nowrap !important; white-space:nowrap !important; }
  html:root body #hud#hud#hud#hud#hud #armybar#armybar#armybar .side .nm :is(.n,.army-side-label) { white-space:nowrap !important; overflow-wrap:normal !important; word-break:keep-all !important; }
  html:root body #hud#hud#hud#hud#hud #h-prog#h-prog#h-prog #armybar#armybar#armybar { margin-bottom:4px !important; }
}` : '';
// 12/12 11:00 UTC クラウド k02 持ち主（河田 act bot の足跡：続きの段の休みの間、札が「5 木曽川を渡り、米野と新加納の織田勢を破れ」＝戦全体の大将の任務（id 'main'）を
//   続きの番号で出し、次の段から 6・7 と一つずれた）：続きの段の休みに戦全体の任務を一行として数えない（前の続きの一行のまま・?k1212mo=0 で前）
const K1225KF = !(typeof location !== 'undefined' && /[?&]k1225om=0\b/.test(location.search));   // 締めの空の帯を出さない（下の goals-empty）
const K1212MO = !(typeof location !== 'undefined' && /[?&]k1212mo=0\b/.test(location.search));
const K1211_19 = !(typeof location !== 'undefined' && /[?&]k1211_19=0\b/.test(location.search));
const tailOwn = (rt) => (K1848 && ownCount(rt)) || null;   // K1848：表の後の続きの段にも、段を閉じる決めと同じ数を
// 01/01 iMac JPjoy 五十五本目（五十一本目 15:13 の残り・森部＝無料の三戦目で勝鬨と首実検の 38 秒、札が済んだ「…侍大将を討て／…新手を迎え撃て」のまま。稲生も 6 秒）：
//   勝ちの締め（flags.ending と勝ちの印）に入った後、表の行が全部済んでいるのに、締めの前から出ていた続きの一行・退け終えた逆寄せの一行を、表の後の一行として出し続けない。
//   出さないのは「その字の開いている任務の札（rt.objectives）がもう無い」時だけ。戦が締めの間に立てた任務（桶狭間「組の旗へ戻れ」・一宮 k780AfterText）と負けの締めは前の通り。
//   外した後は前からの決まり（全部済んだら最後の行・締めの間は空の帯ごと出さない K1325）に任せる。字は足さない・判定と段の進みは触らない。?k0101kf=0 で前
const K0101KF = !(typeof location !== 'undefined' && /[?&]k0101kf=0\b/.test(location.search));
const kfLine = (rt, s) => goalWords(pressWords(rt, String(s || '').replace(/^使番「|」$/g, '').split(/[。／]/)[0].replace(/^[\u2460-\u2473]\s*/, '').replace(/^\d+[\s　]*/, '').trim()));
function kfStale(rt, P, t) {
  const O = rt.objectives || [];
  let open = 0; for (let i = 0; i < O.length; i++) if (!O[i].state && O[i].kind !== 'note') open++;
  if (P.kfT === t && P.kfN === O.length && P.kfO === open) return P.kfS;   // 字と札の数が同じ間は決め直さない（毎コマ字を作らない）
  P.kfT = t; P.kfN = O.length; P.kfO = open;
  const w = goalWords(t), J = rt._k780j, T = J?.done ? J.fuda : null;
  let stale = w === P.kfPre || (!!T && (w === kfLine(rt, T.kill) || w === kfLine(rt, T.rest)));
  if (stale) for (let i = 0; i < O.length; i++) if (!O[i].state && O[i].kind !== 'note' && kfLine(rt, O[i].text) === w) { stale = false; break; }
  return (P.kfS = stale);
}
export function goalsTick(el, rt, stg, always) {
  const f0 = rt.def.goalsList === false ? null : fiveGoals(rt);
  // K467（cloud-21）：押されていない間は、右上の目標の行にも「押し返せ」と出さない（字だけ・判定は変えない）
  let f = f0 && f0.rows.some((g) => /押し(?:返|戻)[せす]/.test(g.text)) ? { ...f0, rows: f0.rows.map((g) => ({ ...g, text: pressWords(rt, g.text) })) } : f0;
  // おかしい所 根5（12/09 クラウドし・okashii_1000 の477・512・793・812・964・983）：目標の札（箱）を一度出した戦で、表の目標が全部済んだ・果たせなくなった後も
  //   戦が続くと、箱が消えて細い帯の札に替わり、番号も段の番号（②など）へ戻っていた。一度出した箱は戦の終わりまで残し、
  //   表の後の任務は表の続きの番号（6 の次は 7）で同じ箱に一行で出す。任務の字が新しくなる度に番号を一つ進め、戻さない（?k5keep=0 で前）
  const P = el._goals && el._goals.rt === rt ? el._goals : null;
  const fB = f;   // 表の後の一行を足す前（K0101KF）
  if (P && P.everOn && f && !rt.over && f.now < 0 && f.rows.length > 0 && f.rows.every((g) => g.done || g.fail) && K5KEEP()) {
    const T = P.tail || (P.tail = { seen: new Set(), n: 0, text: '' });
    const t = tailText(rt);
    if (t && !f.rows.some((g) => goalWords(g.text) === goalWords(t))) {
      if (t !== T.text) { if (!T.seen.has(t)) { T.seen.add(t); T.n++; } T.text = t; }
      const no = f.rows.length + Math.max(1, T.n) - 1;
      f = { ...f, rows: [...f.rows, { text: t, done: false, fail: false, count: null, left: null, no, ...tailOwn(rt) }], now: f.rows.length, shown: f.rows.length };
    }
  }
  // kaito 12/11（kaito_play_1211.md 19「任務と中身の不一致」・okashii_1000_tokugawa T55 河田・T120 岐阜・T154 道明寺・T188 杭瀬川・T219 八尾若江・T251 天王寺岡山 根5）：
  //   表の最後の行が済まないまま（数え 3/4・締めの印待ち）、勝った後の続きの段（tokugawa_more.js の k652m）と終の逆寄せ（k780_jikan.js）が始まる戦は、
  //   その間 220〜440 秒、札が前の任務のまま残った。続きの段と逆寄せの間は、今の任務の一行を表の続きの番号（5 の次は 6）で同じ箱に出す（全戦共通・?k1211_19=0 で前）
  if (P && P.everOn && f && !rt.over && K1211_19 && K5KEEP() && (jikanOn(rt) || (rt._k780j?.done && P.tail?.raw) || rt.flags?.k652m === 'on' || (rt.flags?.k652m === 'done' && P.tail?.raw && P.tail.now0 === f.now)) && !f.rows.some((g) => g.no != null) && !rt.def.k780TailOff?.(rt)) {   // def.k780TailOff（01/01 有岡 ?k0101oj）：逆寄せの後に表の行（⑤）へ戻る戦は、済んだ逆寄せの一行を今の行に残さない（決めない戦は前の通り）。続きの段の後に表の次の行へ進んだ戦（天王寺・岡山の葵の旗）は表へ戻す
    const T = P.tail || (P.tail = { seen: new Set(), n: 0, text: '' });
    let raw = '';
    // 12/24 クラウド 一宮の持ち主：逆寄せを退けた後に戦が締めの間の今の一行を決める時（def.k780AfterText・一宮の開城）は、済んだ逆寄せの一行でなくそれを出す（決めない戦は前の通り）
    const after = rt._k780j?.done && !jikanOn(rt) ? (() => { try { return rt.def.k780AfterText?.(rt) || ''; } catch { return ''; } })() : '';
    if (after) raw = after;
    else if (jikanOn(rt) || rt._k780j?.done) raw = jikanText(rt);   // K1251：戦の敵の名で（?k1251=0 で前の一文）。逆寄せを退けた後、締めまでの数秒に前の番号（8）へ戻さない
    else if (rt.flags?.k652m === 'done') raw = '';   // 続きの段が済んで締め・逆寄せへ移る合間は、前の続きの一行のまま
    else { try { const co = currentObjective(rt); raw = K1212MO && co?.id === 'main' ? '' : String(co?.text || '').replace(/^使番「|」$/g, '').split(/[。／]/)[0].replace(/^[\u2460-\u2473]\s*/, '').replace(/^\d+[\s　]*/, '').trim(); } catch (e) { raw = ''; } }
    // 段の合間（次の段の字がまだ無い・表の行と同じ字に戻る数秒）は、前の続きの一行のまま（番号が 8→7→9 と戻らない）。番号は元の字で数える（「迎え撃て／押し返せ」の言い換えで進めない）
    if (!raw || f.rows.some((g) => goalWords(g.text) === goalWords(raw))) raw = T.raw || '';
    if (raw) {
      const mid = f.now >= 0 && f.now < f.rows.length - 1;
      if (raw !== T.raw) { if (!T.seen.has(raw)) { T.seen.add(raw); if (!mid && !jikanSwap(rt, raw, T.seen)) T.n++; } T.raw = raw; }   // 番号の無い（表の途中の）続きは数えない（天王寺・岡山 8→11 と飛んだ）
      const t = pressWords(rt, raw); T.text = t; if (rt.flags?.k652m !== 'done') T.now0 = f.now;
      const no = f.rows.length + Math.max(1, T.n) - 1;   // 表の途中に挟まる続きの段（天王寺・岡山の石の鳥居）は番号を付けない（7→9→8 と飛ばさない）
      f = { ...f, rows: [...f.rows, { text: t, done: false, fail: false, count: jikanOn(rt) ? jikanCount(rt) : null, left: null, no, bare: mid, ...tailOwn(rt) }], now: f.rows.length, shown: f.rows.length };
    }
  }
  if (K0101KF && P && f && !rt.over) {
    const g = f !== fB ? f.rows[f.rows.length - 1] : null, t = g && g.no != null ? String(g.text || '') : '';
    if (!(rt.flags?.ending && rt.tracker?.main === true) || jikanOn(rt) || rt.flags?.k652m === 'on') { if (P.kfPre !== undefined || t) P.kfPre = t ? goalWords(t) : ''; P.kfT = undefined; }
    else if (t && fB.now < 0 && fB.rows.every((q) => q.done || q.fail) && !(rt._k780j?.done && rt.def.k780AfterText?.(rt)) && kfStale(rt, P, t)) f = fB;
  }
  // 根5（okashii_1000 の793・12/09 クラウドし二）：戦が「今はこの一行だけ」と決める間（本能寺の前夜・静かな寺）も、帯でなく同じ箱の形で、その一行を番号なしで今の行に（?k5keep=0 で前）
  if (f && !rt.over && K5KEEP() && rt.def.goalsHeadOnly?.(rt)) { const t = String(el.querySelector(':scope > .pg-st')?.lastChild?.textContent || '').replace(/\u200b/g, '').replace(/^[\u2460-\u2473]\s*/, '').trim();   /* 帯に出ていた一行そのまま */ if (t) f = { ...f, rows: [{ text: t, done: false, fail: false, count: null, left: null, bare: true }], now: 0, shown: 0 }; }
  // 12/18 人の意見「途中で任務が消え、何をすればいいか分からなくなる」：一度出した箱は、段の合間（今の行が決まらない・表が一時に空く）も戦の終わりまで残し、
  //   まだ済んでいない最初の行（無ければ前に出した表）を今の行として見せる（guide_1218.js・?g1218=0 で前）
  if (G1218 && P && P.everOn && !rt.over && rt.def.goalsList !== false) {
    if (!f || !f.rows || !f.rows.length) f = P.lastF || f;
    else if (f.now < 0 && !f.rows.every((g) => g.done || g.fail)) { const i = f.rows.findIndex((g) => !g.done && !g.fail); f = { ...f, now: i, shown: i }; }
  }
  if (G1218 && P && f && f.rows && f.rows.length) P.lastF = f;
  // 12/18 人の意見「任務を済ませた時の印が小さく、達成した感じが無い」：済んだ行が増えた瞬間に、画面の上の真ん中へ大きな金の印（guide_1218.js・?g1218=0 で前）
  if (f && f.rows) { let dn = 0; for (const g of f.rows) if (g.done && !g.quiet) dn++; stampTick(rt, dn, f.rows); }   // K1227Q：静かな済（本人の討ち 0）は大きな印を押さない
  // 全達成後も締めが続く戦は、一覧を閉じて兵数だけ外へ移さない。
  const on = !!((always || !rt.def.missionSingleLine || rt.def.goalsAllRows) && f &&
    (f.now >= 0 || ((rt.def.goalsKeepCompleted || P?.everOn && K5KEEP()) && f.rows.length > 0 && f.rows.every(g => g.done || g.fail && !rt.def.goalsKeepCompleted))) && !rt.over);
  el.classList.toggle('goal-mode', on);
  const currentAction = rt.def.goalsCurrentAction ? rt.def.missionHeading?.(rt) || '' : '';
  el.classList.toggle('current-action', !!currentAction);
  // 右上のミッションは同時に三つまで（kaito 11/9 夜 K184）。全部を並べる戦も、今の目標を含む三件に絞る
  // 11/14 司令塔（束C）：三行の札が画面を塞いだ。全戦で今の目標の一行だけにする（戦ごとの goalsVisibleRows・goalsAllRows の指定より先）
  const visibleRows = 1;
  el.classList.toggle('goals-all-rows', visibleRows > 1);
  if (!on) {
    el.classList.remove('goals-empty');
    const army = document.getElementById('armybar');
    if (army && el.contains(army)) el.parentNode.appendChild(army);
    if (el._goals?.wide) { el.style.removeProperty('width'); el.style.removeProperty('max-width'); el._goals.wide = el._goals.wideKey = ''; }   // 広げた幅は目標の札を畳む時に戻す
    return false;
  }
  // K1848：十七の戦（天王寺・雑賀・小谷・長篠の頃の組）の CSS が札の数（li em）を隠していた。段を閉じる決めと同じ数だけになったので、全戦で見せる
  if (K1848 && !styled) { const c = document.createElement('style'); document.documentElement.classList.add('k1848'); c.textContent = 'html.k1848:root body #hud#hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog .pg-goals li.now span > em:not(.tm):not(:empty) { display:inline !important; visibility:visible !important; }'; document.head.appendChild(c); }
  if (!styled) { styled = true; const st = document.createElement('style'); st.textContent = CSS + (SMALL_GOAL ? SMALL_CSS + SMALL_CSS_F75 : '') + MK4_CSS + (FUDAMIGI ? FUDA_CSS : ''); document.head.appendChild(st); }
  let box = el.querySelector('.pg-goals');
  if (!box) {
    box = makeGoalsBox();
    el.appendChild(box);
  }
  const army = document.getElementById('armybar');
  if (army && army.parentNode !== box) box.prepend(army);
  // 城攻めは区画の帯（山麓✓ › 鹿垣✓ › 七曲り● …・siege_path.js）を達成の棒の代わりに出す
  if (hasSiegePath(rt)) { if (box._pg) box._pg.style.display = 'none'; siegePathStrip(box, rt, f.rows); }
  else { if (box._pg) box._pg.style.display = 'flex'; if (box._sp) { box._sp.remove(); box._sp = null; } battleProgress(box, rt, f.rows.filter(g => g.done).length, f.rows.length); }
  const G = el._goals && el._goals.rt === rt ? el._goals : (el._goals = { rt, key: '', clock: '' });
  G.everOn = true;   // 根5：一度出した箱は戦の終わりまで残す
  if (!G.key) {
    box.classList.remove('goals-expanded');
    const toggle = box.querySelector('button');
    toggle.setAttribute('aria-expanded', 'false'); toggle.textContent = '目標を開く';
  }
  const still = !!S.reduceMotion;
  // 今の一件を表示し、ほかの目標は一覧を開いた時だけ見せる。
  const now = f.now >= 0 ? (f.shown ?? f.now) : f.rows.findIndex(g => !g.done && !g.fail);   // K473：行き先に着いた行は見せる上で次へ（goals5 の shown）
  // 六段以上の戦でも、今の目標を含む五件までを順番どおりに残す。
  // K360（11/17 n-hetsugi の再検品・樫井）：全部済んだ後の余韻で、札が済んだ①だけに戻っていた。全部済んだら最後の段（済の印つき）を残す
  const allDone = now < 0 && f.rows.length > 0 && f.rows.every(g => g.done || g.fail && K5KEEP());   // 根5：果たせなかった行が混じっても①へ戻さず最後の行を残す
  const firstRow = allDone ? Math.max(0, f.rows.length - visibleRows) : rt.def.goalsVisibleRows || rt.def.goalsAllRows ? Math.min(Math.max(0, now), Math.max(0, f.rows.length - visibleRows)) : rt.def.goalRowsAhead ? Math.min(Math.max(0, now), Math.max(0, f.rows.length - visibleRows)) : Math.max(0, now - visibleRows + 1);
  f = fudaShime(G, f, firstRow, rt, goalWords);   // 12/27 束9：見せる一行の番号・行き来・分母を整える（fuda_shime_1227.js・?try=1 の陰）
  // K1848（b11 稲生）：進軍の序の間（戦の時計は止まり、隊列に付いて歩くだけ）は、まだ始まっていない一つ目の段の字と数を出さず、今する事だけを出す
  if (K1848 && !isEn() && rt._prologue && !rt._prologue.done && f.rows[now] && !f.rows[now].done) f = { ...f, rows: f.rows.map((g, i) => i === now ? { ...g, text: '列について進め', bare: true, count: null, ato: null, left: null } : g) };
  let mae = false;
  if (K1848 && !isEn() && f.rows[now] && !f.rows[now].done && f.rows[now].text !== '列について進め') {   // 一つの字の中の二つ目の務めに自分の字（goals5.js futatsume）・将を討つ字に数が出る間は「周りの兵」（mawari）
    const r0 = f.rows[now], ma = mawari(rt, G, now, r0.ni ? { ...r0, text: r0.ni } : r0), ni = ma || r0.ni; mae = !!ma;
    if (ni) f = { ...f, rows: f.rows.map((g, i) => i === now ? { ...g, text: pressWords(rt, ni) } : g) };
  }
  if (f.rows[now]) { const r1 = fudaBan(G, f.rows[now], rt, goalWords, mae); if (r1 !== f.rows[now]) f = { ...f, rows: f.rows.map((g, i) => i === now ? r1 : g) }; }
  rt._fudaJi = f.rows[now] ? goalWords(String(f.rows[now].text || '')) : '';   // 今の札の字（goal_sign.js がピンの名と照らす・K1860 Y1）
  // 携帯の横向きへ変えた時も折り返しを作り直す。目標の字だけを比べると、前の <wbr> が残って一行に収まらない。
  const compactRows = VIEW.h <= 500;
  const key = currentAction + '@' + now + ':' + compactRows + '@' + f.rows.map((g, i) => (g.done ? '1' : g.fail ? 'x' : i === now ? 'n' : '0') + (isEn() ? tr(String(g.text)) : goalWords(g.text)) +   /* K516 12/01：戦の英語の表は後から読む。訳が届いたら並びを作り直す（「1 三の郭へ攻め上る」が残った） */ (g.count ? g.count.join('/') : '') + (g.ato ? 'あ' + g.ato : '') + (g.left != null ? 't' : '') + (g.no != null ? '#' + g.no : '') + (g.bare ? 'b' : '')).join('|');
  // 残り時間は今の目標の行だけ。秒が変わる時だけ書き、並びは作り直さない
  const time = box.querySelector('h3 b');
  // 11/17 K358（稲生の写真）：限りの無い目標（残り 99 万秒など）が「残り 16666:38」と出ていた。一時間を超える残りは時の札を出さない
  const left0 = f.rows[now]?.left, left = left0 != null && left0 < 3600 ? left0 : null;
  time.parentNode.style.display = left == null ? '' : 'flex';
  time.hidden = left == null;
  if (left != null) time.textContent = `残り ${clock(left)}`;
  kokugenTick(box.parentNode, rt);   // 刻限で負ける段の残り 60 秒
  const tm = box.querySelector('li.now .tm');
  if (tm) {
    const r = f.rows[f.now], s = '';
    if (s !== tm.textContent) { tm.textContent = s; tm.className = 'tm' + (!s ? '' : r.left <= 30 ? ' crit' : r.left <= 60 ? ' warn' : ''); }
  }
  // 12/25 K1325（試し遊び #11 忍城 874秒）：締め（.ending）は両軍の棒を隠し（hud_cards.js）、済んだ一行も「今の行だけ」の決まりで隠れるので、
  //   右上に中身の無い黒い帯だけが残った。締めの間で中身の高さが 0 の時は帯ごと出さない（中身があれば今まで通り）。?k1225om=0 で前
  el.classList.toggle('goals-empty', K1225KF && !!rt.flags?.ending && box.offsetHeight === 0);
  if (key === G.key) { fitGoalLine(box, G); widenTall(box, G); return true; }
  const ul = box.querySelector('ul'), before = G.key ? G.key.split('@').pop().split('|') : [];
  G.key = key;
  // 人数が一人変わるたびに札を捨てない。見せる一行と人数欄を作り置きし、字だけ替える。
  let shownRows = 0;
  f.rows.forEach((g, i) => {
    if (i < firstRow || i >= firstRow + visibleRows) return;
    let li = ul.children[shownRows++];
    if (!li) {
      li = document.createElement('li');
      li.innerHTML = '<i aria-hidden="true"></i><span></span>';
      li._goalCount = document.createElement('em');
      li._goalCount.style.cssText = 'color:var(--iro-shu-2,#ff6a58);font-weight:800';
      ul.appendChild(li);
    }
    const sp = li.lastChild, em = li._goalCount;
    li.className = i === now ? 'now' : g.done ? (g.quiet ? 'done quiet' : 'done') : g.fail ? 'fail' : '';
    // 今まで済んでいなかった物が済んだ時だけ弾ませる（静かな済は弾ませない・K1227Q）
    if (g.done && !g.quiet && before[i] && before[i][0] !== '1' && !still) li.classList.add('pop');
    // 携帯の背の低い画面では、今の段の他は一行に詰める（CSS の @media と同じ境目）。<wbr> は nowrap でも折れるので入れない（11/10 関ヶ原 874×402）
    // 今の一行も折り返さず、枠に収まらない末は「…」（全文は aria-label に残す。11/14 一行化）
    const oneRow = true;
    const line = goalNo(g.bare ? null : g.no ?? i, g.text), num = g.done ? '' : g.count && g.count[0] < g.count[1] && g.count[1] > 1 ? ` ${g.count[0]}/${g.count[1]}` : g.ato > 0 ? ` あと${g.ato}秒` : '';
    const html = (i === now && fold(line, num)) || (i === now || !oneRow ? phraseBreaks : esc)(line);
    if (li._goalHtml !== html) { sp.innerHTML = html; li._goalHtml = html; }
    // 11/18 クラウド04（伊賀の200秒 874×402「登／り」）：今の段の行は二行に折れて語の途中で切れた。今の行だけ語の切れ目で折る
    if (i === now) { sp.style.setProperty('word-break', 'keep-all', 'important'); sp.style.setProperty('overflow-wrap', 'anywhere', 'important'); }   // テスターB 12/25：切れ目の無い長い句（大滝寺）は枠で切れるので、収まらない時だけ途中で折る
    else { sp.style.removeProperty('word-break'); sp.style.removeProperty('overflow-wrap'); }
    // 携帯で今でない段を一行に詰めて「…」にするのはわざと（全文は aria-label と今の段で出る）。audit の「枠から切れ」に数えない（11/11 設楽原 act 160回）
    if (oneRow) li.lastChild.setAttribute('data-clamp', '');
    const countText = g.count ? (rt.def.goalCountLabel && !K1848 && /[?&]k1756b5=0\b/.test(globalThis.location?.search || '')   // K1848・K1756 12/29：長い赤い前置き（「退けた兵 0人／14人」）は出さず、進捗は全戦で同じ「0/14」。?k1848=0&k1756b5=0 で前
      ? `${rt.def.goalCountLabel}${g.count[0]}人／${g.count[1]}人`
      : `${g.count[0]}/${g.count[1]}`) : '';   // 11/17 K358（稲生の写真）：「28分の1」が二十八分の時の様に読めた。数は 1/28 の形に
    // 11/18 クラウド（岐阜城の写真 203秒）：倒す数を満たした後も持ち場へ着くまで段が明けず「13/13」が赤いまま残り、まだ何か足りないように見えた。満ちた数は出さない（行き先はピンで分かる）
    // 12/16 Kaito（kaito の写真「0/1」）：的が一つ（一人・一隊）の段の「0/1」は何も伝えないので出さない。倒す数が二つ以上の時だけ（K358・AV16 の数はそのまま）
    if (g.count && !g.done && !(g.count[0] >= g.count[1]) && g.count[1] > 1) {   // 敵の隊は赤い字・倒した数が一人ごとに上がる（kaito 11/3 AV16）
      em.textContent = ` ${countText}`; em.dataset.short = ` ${g.count[0]}/${g.count[1]}`;   // K358（桶狭間の写真）：括弧の分だけ一行が溢れ、数が「1…」と欠けた
      // 数は目標の字の後ろへ続けて置く（横の別の列に置くと、844×390 で目標の字が四行に押し込まれ「討／つ」と語の途中で折れた・11/8 天王寺の通し）
      // 12/30 Kaito 係（K1756-94 田野「任務の札の字が全部赤い。失敗の知らせに見える」）：倒す数のある段は札の字まで赤にしていた。
      //   赤は数（敵の数・AV16）だけに残し、字は他の段と同じ色に。?k1756aka=0 で前
      sp.style.color = typeof location !== 'undefined' && /[?&]k1756aka=0(&|$)/.test(location.search) ? '#ff8a78' : ''; if (em.parentNode !== sp) sp.appendChild(em);
      // テスターA の A14（12/25・金ヶ崎 844×390）：倒す数「0/16」が札の右端で「0/」に切れた。数は丸ごと次の行へ折れるようにして、その時だけ三行まで出す。?try=1・?k1444a14=0 で前
      if (!(globalThis.__k71off ? globalThis.__k71off('k1444a14') : true)) {
        if (!document.getElementById('a14-css')) { const c = document.createElement('style'); c.id = 'a14-css'; c.textContent = 'html body #hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog .pg-goals li span.a14 { -webkit-line-clamp:3 !important; line-clamp:3 !important; } html body #hud #h-prog .pg-goals li span.a14 em { display:inline-block !important; white-space:nowrap !important; }'; document.head.appendChild(c); }
        sp.classList.add('a14'); if (em.previousSibling?.nodeName !== 'WBR') sp.insertBefore(document.createElement('wbr'), em);
      }
    } else if (g.ato > 0 && !g.done && i === now) { em.textContent = isEn() ? ` ${g.ato}s` : ` あと${g.ato}秒`; em.dataset.short = em.textContent; sp.style.color = ''; if (em.parentNode !== sp) sp.appendChild(em);   // K1848：守る段の残り
    } else { em.remove(); sp.style.color = ''; }
    { const lab = (isEn() ? (i === now ? 'Now: ' : g.done ? 'Done: ' : g.fail ? 'Failed: ' : 'Goal: ') : (i === now ? '今：' : g.done ? '達成：' : g.fail ? '失敗：' : '目標：')) + (isEn() ? tr(g.text) : goalWords(g.text)) + (countText ? ` ${countText}` : '');
      // 11/21 K516：英語の表が読み込み前の一コマは日本語のまま読み上げに出ていた（賤ヶ岳）→日本語が残る間は付けない（見える字の方は英語になる）
      if (!(isEn() && /[぀-ヿ㐀-鿿]/.test(lab))) li.setAttribute('aria-label', lab); else li.removeAttribute('aria-label'); }
    // 残り時間の字は出さない（画面の字は名前・人数・目標・命だけ）
  });
  while (ul.children.length > shownRows) ul.lastChild.remove();
  G.fitAt = 0; fitGoalLine(box, G); widenTall(box, G);
  return true;
}
// 全部の行を見せると、狭い携帯の横（667×375・英語の長い任務）で札の下端が右の釦（指図・降りる＝下から204px）に掛かる。
//   その時だけ札を横へ20pxずつ広げて行を減らす（上限は幅の四割・300px）。測るのは字（数を除く）か画面が変わった時だけ
function widenTall(box, G) {
  const el = box.parentNode, sp = FUDAMIGI && box.querySelector('li.now span');
  if (!sp) return;
  const key = sp.textContent.replace(/\d+/g, '') + '@' + VIEW.w + 'x' + VIEW.h;
  if (G.wideKey === key && el.style.maxWidth === G.wide) return;
  if (!el.offsetWidth) return;   // 札を畳んでいる間は測れない（出てから測る）
  el.style.removeProperty('width'); el.style.removeProperty('max-width');
  if (VIEW.h <= 500) {
    const cap = Math.min(300, Math.floor(VIEW.w * 0.4));
    for (let w = el.offsetWidth; w < cap && el.getBoundingClientRect().bottom > VIEW.h - 206;) {
      w = Math.min(cap, w + 20);
      el.style.setProperty('width', w + 'px', 'important'); el.style.setProperty('max-width', w + 'px', 'important');
    }
  }
  G.wideKey = key; G.wide = el.style.maxWidth;
}
// 一行に収まらない時は字を一段ずつ小さく（13px まで）。それでも余る末だけ「…」（11/14 一行化：動詞が切れて何をするか分からなくなった）
//   札が隠れている間（開始の札）は幅が0で測れないので、半秒ごとに測り直す
function fitGoalLine(box, G) {
  const t = performance.now();
  if (t < (G.fitAt || 0)) return;
  G.fitAt = t + 500;
  const sp = box.querySelector('li span[data-clamp]');
  if (!sp) return;
  // 同じ札・同じ字・同じ画面の幅なら、前に合わせた大きさのまま（字の大きさを外して測り直すと、半秒ごとに配置を二度やり直していた。11/17 K365）
  const sameText = G.fitTxt === sp.textContent;
  if (G.fitDone === sp && sameText && G.fitVW === innerWidth) return;
  G.fitTxt = sp.textContent; G.fitVW = innerWidth;
  sp.style.removeProperty('font-size');
  const w = sp.clientWidth;
  // 11/18 クラウド k365-cloud-13（樫井 874×402：札が16px のまま二行の末「…」で切れた）：同じ札の中で字（数）が替わっても幅だけで「測り済み」とし、前の字の大きさを使い回していた。字が同じ時だけ使い回す
  if (w < 60 || (G.fitDone === sp && G.fitW === w && sameText)) { if (G.fitDone === sp && G.fitFs) sp.style.setProperty('font-size', G.fitFs, 'important'); return; }
  let fs = parseFloat(getComputedStyle(sp).fontSize) || 17;
  // 11/17 iMac の検品（三木 874×402）：二行に折る札は横に溢れず、縦に溢れて「別所勢を…」と動詞が切れていた。縦の溢れも測る
  const over = () => sp.scrollWidth > sp.clientWidth + 1 || sp.scrollHeight > sp.clientHeight + 1;
  // 溢れる時は、まず数を「討ち取り0人／36人」から「0/36」に詰める
  const em = sp.querySelector('em[data-short]');
  if (em && over() && em.textContent !== em.dataset.short) em.textContent = em.dataset.short;
  for (let n = 0; n < 12 && over() && fs > 13; n++) { fs -= 1; sp.style.setProperty('font-size', fs + 'px', 'important'); }
  // 13px でも溢れる時は、数を括弧なしの「0/31」に詰める（「分の」の二字で動詞が「…」に切れた・11/16 長篠 874×402）
  if (em && over() && em.textContent !== em.dataset.short) em.textContent = em.dataset.short;
  G.fitDone = sp; G.fitW = sp.clientWidth; G.fitTxt = sp.textContent; G.fitFs = sp.style.getPropertyValue('font-size');
}

// 目標の札の入れ物。開く釦の聞き手を戦の更新（rt を持つ関数）の中で作ると、閉包が最初の戦をつかみ続けた（11/8 docs/crash_1108.md）
function makeGoalsBox() {
  const box = document.createElement('div'); box.className = 'pg-goals';
  box.innerHTML = '<h3><span>目標</span><b hidden></b></h3><ul id="battle-goal-list"></ul><button type="button" class="goals-toggle" aria-expanded="false" aria-controls="battle-goal-list">目標を開く</button>';
  const toggle = box.querySelector('button');
  toggle.addEventListener('click', event => {
    event.stopPropagation();
    const expanded = box.classList.toggle('goals-expanded');
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? '目標を閉じる' : '目標を開く';
  });
  return box;
}
