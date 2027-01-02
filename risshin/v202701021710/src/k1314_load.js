// K1314（kaito 12/22 写真4枚目「ロード中の時に」：読み込みの間に武将の大きな絵・名前・紹介と、下に長い読み込みの棒）
//   その戦にいた武将（図鑑 zukan_people の戦の欄）のうち、武者絵の肖像（assets/portrait・K635）がある人を一人。その戦だけに出る人を先に。
//   絵は自前の肖像（手本の絵は見るだけ）。棒は #loading の --ld-progress（main.js が段ごとに書く）をなぞる。?k1314=0 で前
// K1316（kaito 12/22「戦いの準備中に武将の紹介か、戦う場所の紹介をうまく流して、待ち時間も学べる、まぎれる楽しいものに」）：
//   一人の絵で止めず、①戦う場所（その戦を 3D で撮った絵・年・両軍・話の一文）→ ②その戦に出る武将（肖像のある人を最大六人・生没年・紹介）を
//   六秒ごとに静かに入れ替えて流す。下に今どの札かの点。動きを減らす設定では切り替えだけ。?k1316=0 で前（一人の絵のまま）
export const K1316 = typeof location === 'undefined' || !/[?&]k1316=0/.test(location.search);
// K1320（kaito 12/22「武将の豆知識動画も欲しい、ステージの紹介動画も作って」）：K1316 の札を、動く短い動画に。
//   戦の動画＝その戦の絵（3D で撮った語りの絵・サムネ）の上をゆっくり寄り・流し、年と場所・両軍・話を字幕で一行ずつ。
//   武将の動画＝肖像を具足から顔へ見上げるように寄せ、豆知識（k1320_mame.js）を字幕で一つずつ。上下の黒帯と、動画ごとの進みの線。
//   動きを減らす設定では寄り・流しを止めて字幕だけ替える。外の動画ファイルは読まない（重さを増やさない）。?k1320=0 で前（K1316 の札）
export const K1320 = typeof location === 'undefined' || !/[?&]k1320=0/.test(location.search);

// 12/23 F62：英語の時は物語の段落を丸ごと英語にしてから文に分ける（日本語の「。」で先に切ると、一文ずつの英訳が表に無く日本語が残る）
let I18 = null;   // skP の中で i18n.js を読む（日本語の時は使わない）
const kanaHouse = (g) => (I18 && I18.LANG === 'en' ? I18.tr(g.house) : `${g.kana}・${g.house}`);   // 英語の時は読み仮名を出さず家だけ
// 12/23 F62：英語の時の武将の豆知識。表（MAME）の人は一文ごとの英訳、それ以外は online/bushou_history の英文（en）か、図鑑の一行の英訳を文に分けて出す（日本語の一文ずつでは英訳が表に無い）
const mameLines = (M, row, hist) => {
  if (!(I18 && I18.LANG === 'en') || M.MAME[row[0]]) return M.mameOf(row, hist);
  const cutE = (s) => String(s || '').split(/(?<=[.!?”])\s+/).map((y) => y.trim()).filter(Boolean);
  const out = [];
  const add = (e) => { if (e && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(e)) for (const x of cutE(e)) if (!out.some((y) => y.slice(0, 12) === x.slice(0, 12))) out.push(x); };
  add(row[6] && I18.tr(row[6])); add(hist && hist.en);
  const n = String(row[5] || '').split(/\s+/).filter(Boolean).length;
  if (out.length < 3 && n > 1) out.push('Appears in ' + n + ' battles in this game.');
  return out.slice(0, 3);
};
const yrsEn = (g) => ((g.born || g.died) ? `${g.born || '?'}–${g.died || '?'}` : '');
const storySentences = (text) => {
  const t = String(text || '');
  if (I18 && I18.LANG === 'en') { const e = I18.tr(t); if (e && e !== t && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(e)) return e.split(/(?<=[.!?”])\s+/).map((y) => y.trim()).filter(Boolean); }
  return t.split(/(?<=。)/).map((y) => y.trim()).filter(Boolean);
};
// K1323（kaito 12/22「稲生の戦いのステージ紹介動画を作ってほしい、nobunaga.blog/?p=1350 これ参考に。他の戦いも全部作って」）：
//   戦の動画を、記事の流れ（背景 → 両軍の顔ぶれと兵の数 → 布陣図 → 進軍と経過）の短い動画に。布陣図は国土地理院の空中写真（assets/senki・白黒を古地図の茶に染める）に、
//   両軍の陣の印・地名・動きの矢印を一つずつ出す。データは布陣図の道具と同じ（prototype/tools/k1323_senki.py → k1323_senki_data.js）。?k1323=0 で前（戦の絵二枚と字幕）
export const K1323 = typeof location === 'undefined' || !/[?&]k1323=0/.test(location.search);
// K1324（kaito 12/22「秒数とかは小さくして下の方に出せばいいよ。動画は全画面で」）：読み込みの動画を画面いっぱいに。進みの棒・戻る釦・出陣は下の黒帯に小さく。
//   話の札（screens.js の loadingStory）は隠し、下の［出陣する］で札の残りを送って札の『出陣する』を押す（支度が済むまで押せない）。?k1324=0 で前
export const K1324 = typeof location === 'undefined' || !/[?&]k1324=0/.test(location.search);
// K1886 甲10（試し遊び 12/30・長）：1556年の戦の布陣図の下に今の町の空中写真が出た（198 戦のうち 196）→同じ範囲から家並みと道を落とした古地図の絵（assets/senki_e・tools/k1886_kochizu.py）。?k1886=0 で前
export const K1886 = typeof location === 'undefined' || !/[?&]k1886=0(&|$)/.test(location.search);
export const K1314 = typeof location === 'undefined' || !/[?&]k1314=0/.test(location.search);
// K389（kaito 11/20「始めの布陣図が空っぽに見え、旗だけ動いている。戦の人数がいる感じを出す（駒に兵の塊を見せる）」）：K1323 の新しい図でも、陣の印のまわりに家の色の兵の塊（点の群れ）を敷く。?k389=0 で前
const K389 = typeof location === 'undefined' || !/[?&]k389=0\b/.test(location.search);
const CSS389 = !K389 ? '' : `#k1314 .vid .ju::before{content:'';position:absolute;left:-21px;top:-10px;width:42px;height:20px;transform:rotate(var(--r));border-radius:45%;background:radial-gradient(circle,var(--c) 1.15px,transparent 1.6px) 0 0/5px 5px,radial-gradient(circle,var(--iro-washi-0,#fff6e0) .7px,transparent 1.1px) 2.5px 2.5px/5px 5px}
#k1314 .vid .ju.big::before{left:-31px;top:-15px;width:62px;height:30px}
#k1314 .vid .ju::before{z-index:0;opacity:.8}#k1314 .vid .ju i{z-index:1}#k1314 .vid .ju b{z-index:3}
`;
// K465（kaito 12/1・読み込みの布陣の札で兵の数の字幕が陣の札に重なる）：布陣・経過の場だけ図を字幕の上で切り、字幕は下の帯に出す。?try=1 の端末だけ・?k465sub=0 で前
const K465SUB = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k465sub') : true);
const CSS465 = !K465SUB ? '' : `#k1314.k24 .vid.k23m .mp{bottom:30%}
#k1314.k24 .vid.k23m .mp .cr{top:13%}
`;
// 止まりの札（main.js の .ld-stall）の下地と枠は消さない。紹介の字と重なって読めなかった（?shippai=0 で前）
const NOSTALL = typeof location !== 'undefined' && /[?&]shippai=0(&|$)/.test(location.search) ? '' : ':not(.ld-stall)';
// K1886 甲18：紹介の動画（k24）の間、両軍の一行の札（#ld-context）が隠す一覧から漏れ、日付が二度・試しの戦の一行が両軍の札と題に重なった。
//   札の中身は動画にあるので隠し、試しの戦の一行だけを上の黒帯の右に残す。?k1886t=0 で前
const CSS1886 = /[?&]k1886t=0(&|$)/.test(globalThis.location?.search || '') ? '' : `#loading:has(#k1314.k24) #ld-context{position:fixed !important;top:0;right:calc(8px + env(safe-area-inset-right,0px));height:7%;display:flex;align-items:center;margin:0 !important;max-width:none !important;width:auto !important;font-size:0 !important;z-index:6}
#loading:has(#k1314.k24) #ld-context>:not(.st-trial){display:none}#loading:has(#k1314.k24) #ld-context .st-trial{margin:0 !important;font-size:12px !important;line-height:1.2 !important}
/* 甲10：戦中の左上の札の名 .tl が進みの線にも効き（top）、下の線が上へ出て題を横切っていた */
#k1314 .vid .tl{top:auto !important}#k1314.k24 .vid .tl{bottom:calc(15% - 6px)}
`;
// K1916（12/31）：パソコンの読み込みの小さい字（12〜14px）と［ホームへ戻る］（13px）を 18px に。携帯の大きさは変えない。?k1916p=0 で前
const CSS1916P = /[?&]k1916p=0(&|$)/.test(globalThis.location?.search || '') ? '' : `@media (min-width:1100px) and (min-height:600px){#k1314.k24 .bar{font-size:18px;left:calc(210px + env(safe-area-inset-left,0px))}#loading:has(#k1314.k24) .ld-cancel.ld-cancel{font-size:18px !important}#k1314.k24 .vid .ttl .kind,#k1314.k24 .vid .ttl small{font-size:18px !important}}`;
// K2002（テスター 1/1 桶狭間「『桶狭間 永禄三年〜増えません』の文字がずっと残り続けていて、被っている」・docs/specs/jp89_tester_0101.md）：
//   K1886 甲18 で上の右へ寄せた試しの一行は、動画の右上の「今川方 25,000」と出所の字（.cr）に乗っていた（874×402 で重なり 2 か所）。
//   動画も字も来ない下の黒帯の右（進みの棒の右の 150px・出陣の釦は K1502 で出ない）へ二行で置く。?jp89t=0 で前
export const JP89T = !/[?&]jp89t=0(&|$)/.test(globalThis.location?.search || '');
const CSSJP89T = !JP89T || !CSS1886 ? '' : `#loading:has(#k1314.k24) #ld-context{top:auto !important;bottom:calc(4px + env(safe-area-inset-bottom,0px));height:38px !important;width:134px !important;justify-content:flex-end}
#loading:has(#k1314.k24) #ld-context .st-trial{white-space:normal !important;text-align:right !important;letter-spacing:0 !important;line-height:1.35 !important;text-wrap:balance}
`;
const CSS = CSS389 + CSS1886 + CSSJP89T + `#loading.k1314{background:radial-gradient(ellipse at 72% 40%,var(--iro-sumi-4,#3a3328) 0,var(--iro-sumi,#15120e) 70%) !important}
#loading>#k1314{position:absolute;inset:0;pointer-events:none;z-index:0;max-width:none !important;width:auto !important;text-align:left}
#k1314 .pic{position:absolute;right:2vw;top:0;bottom:44px;aspect-ratio:2/3;max-width:42vw;background:center top/cover no-repeat;-webkit-mask-image:radial-gradient(ellipse 72% 80% at 50% 40%,#000 55%,transparent 78%);mask-image:radial-gradient(ellipse 72% 80% at 50% 40%,#000 55%,transparent 78%);opacity:0;transition:opacity .8s}
#k1314 .pic.on{opacity:1}
#k1314 .tx{position:absolute;right:2vw;bottom:58px;width:min(40vw,440px);z-index:2;box-sizing:border-box;padding:12px 16px;background:linear-gradient(90deg,rgba(var(--iro-sumi-0-c,15,12,9),.0),rgba(var(--iro-sumi-0-c,15,12,9),.82) 18%);color:var(--iro-washi,#f1e8d6);text-align:left;opacity:0;transition:opacity .6s}
#k1314 .tx.on{opacity:1}
#k1314 h2{margin:0 0 6px;font-family:var(--display);font-size:clamp(22px,4.4vh,38px);letter-spacing:.18em;font-weight:700;color:var(--iro-washi-0,#fff6e0);text-align:left}
#k1314 h2 small{font-size:13px;letter-spacing:.1em;color:var(--iro-washi-2,#cfc4ad);font-weight:400;margin-left:10px}
#k1314 p{margin:0 !important;font-size:clamp(13px,2.2vh,16px) !important;line-height:1.75 !important;color:var(--iro-washi,#e8dfcc) !important;max-width:none !important;letter-spacing:.03em;text-align:left}
#k1314 .bar{position:absolute;left:6vw;right:6vw;bottom:calc(12px + env(safe-area-inset-bottom,0px));display:flex !important;align-items:center;gap:12px;color:var(--iro-washi,#e8dfcc);font-size:14px;letter-spacing:.1em}
#k1314 .bar span{white-space:nowrap}
#k1314 .bar i{flex:1;display:block;height:10px;border:1px solid var(--iro-kin,#b8913f);background:var(--iro-sumi,#1a1510);box-shadow:inset 0 0 0 2px var(--iro-sumi-0,#0f0d0a)}
#k1314 .bar i b{display:block;height:100%;width:var(--ld-progress,0%);background:linear-gradient(var(--iro-washi,#f3e2b4),var(--iro-kin,#c9a24e));transition:width .3s}
#loading.k1314>div:not(#k1314){position:relative;z-index:1;justify-self:start;margin-left:3vw;width:min(52vw,620px);max-width:min(52vw,620px);margin-bottom:40px}
#loading.k1314>div:not(#k1314) *{max-width:100%;box-sizing:border-box}
#loading.k1314 #ld-story,#loading.k1314 #ld-context{max-width:100% !important;margin-left:0 !important;margin-right:0 !important}
#loading.k1314 #ld-story.reading{right:auto !important;width:min(54vw,640px) !important;max-height:calc(100dvh - 60px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px)) !important}
#loading.k1314 #ld-slides{opacity:.25}
#k1314 .pic.wide{aspect-ratio:auto;left:auto;width:min(54vw,760px);top:6vh;bottom:auto;height:min(52vh,360px);-webkit-mask-image:radial-gradient(ellipse 70% 70% at 50% 50%,#000 60%,transparent 100%);mask-image:radial-gradient(ellipse 70% 70% at 50% 50%,#000 60%,transparent 100%)}
#k1314 .kind{display:inline-block;margin-bottom:6px;padding:1px 10px;border:1px solid var(--iro-kin,#b8913f);border-radius:10px;font-size:12px;letter-spacing:.2em;color:var(--iro-kin-2,#e7c873)}
#k1314 .yr{font-size:13px;color:var(--iro-washi-2,#d9c79c);margin:0 0 4px;letter-spacing:.08em}
#k1314 .dots{position:absolute;right:2vw;bottom:42px;width:min(40vw,440px);display:flex;justify-content:center;gap:7px}
#k1314 .dots i{width:7px;height:7px;border-radius:50%;background:var(--iro-kin-5,#5a4c33)}#k1314 .dots i.on{background:var(--iro-kin-2,#e7c873)}
#k1314 .vid{position:absolute;right:2vw;top:calc(50% - 22px);transform:translateY(-50%);width:min(calc(45vw - 26px),820px);aspect-ratio:16/9;max-height:calc(100% - 110px);overflow:hidden;border:1px solid var(--iro-kin-4,#8a7348);border-radius:6px;background:var(--iro-sumi-0,#0c0a08);box-shadow:0 6px 30px rgba(0,0,0,.6);opacity:0;transition:opacity .5s}
#k1314 .vid.on{opacity:1}
#k1314 .vid .sh{position:absolute;inset:-2%;background:center/cover no-repeat;opacity:0;transition:opacity 1s;will-change:transform}
#k1314 .vid .sh.on{opacity:1}
#k1314 .vid .sh.kbA{animation:k20a var(--d,9s) linear both}#k1314 .vid .sh.kbB{animation:k20b var(--d,9s) linear both}
#k1314 .vid .sh.kbP{background-size:cover;animation:k20p var(--d,9s) ease-in-out both}
/* 肖像は縦長の頭と肩の絵。横長の画面に cover で敷くと顔だけになる（兜と肩が切れる）ので、帯の間に丸ごと収める。?k1314p=0 で前 */
#k1314 .vid .sh.kbF{inset:8% 0 15%;background-size:contain;background-position:84% 100%;transform-origin:84% 100%;animation:k20f var(--d,9s) ease-out both}
@keyframes k20f{from{transform:scale(1)}to{transform:scale(1.03)}}
/* 肖像の回：文は人の左の空いた所で折り返す（体に重ねない）。字は 844×390 と同じ見え方の割合を大きい画面でも保つ。横長だけ。?k1314t=0 で前 */
@media (min-aspect-ratio:1/1){#k1314.k24 .vid.kF .sub{left:4%;right:44%;bottom:21%;text-align:left;text-wrap:balance;font-size:max(15px,3.8vh)}#k1314.k24 .vid.kF .ttl b{font-size:max(20px,5.1vh)}#k1314.k24 .vid.kF .ttl .kind,#k1314.k24 .vid.kF .ttl small{font-size:max(12px,3.1vh) !important}}
@keyframes k20a{from{transform:scale(1.02) translate(-2%,1%)}to{transform:scale(1.16) translate(2%,-1%)}}
@keyframes k20b{from{transform:scale(1.18) translate(2%,0)}to{transform:scale(1.04) translate(-2%,0)}}
@keyframes k20p{from{transform:scale(1.2);background-position:50% 14%}to{transform:scale(1.02);background-position:50% 42%}}
#k1314 .vid::before,#k1314 .vid::after{content:'';position:absolute;left:0;right:0;height:9%;background:#000;z-index:2}
#k1314 .vid::before{top:0}#k1314 .vid::after{bottom:0}
#k1314 .vid .ttl{position:absolute;left:4%;top:12%;z-index:3;color:var(--iro-washi-0,#fff6e0);text-shadow:0 2px 8px #000,0 0 2px #000;text-align:left}
#k1314 .vid .ttl .kind{margin:0 0 4px}
#k1314 .vid .ttl b{display:block;font-family:var(--display);font-size:clamp(20px,4.2vh,34px);letter-spacing:.16em;font-weight:700}
#k1314 .vid .ttl small{display:block;font-size:clamp(12px,2vh,14px);color:var(--iro-washi-2,#e5d6b2);letter-spacing:.08em;margin-top:2px}
#k1314 .vid .sub{position:absolute;left:5%;right:5%;bottom:12%;z-index:3;text-align:center;font-size:clamp(14px,2.5vh,18px);line-height:1.55;color:var(--iro-washi-0,#fff);text-shadow:0 1px 3px #000,0 0 8px #000,0 0 2px #000;opacity:0;transition:opacity .45s}
#k1314 .vid .sub.on{opacity:1}
#k1314 .vid .sub em{font-style:normal;color:var(--iro-kin-2,#e7c873);margin-right:.5em;font-size:.85em;letter-spacing:.1em}
#k1314 .vid .tl{position:absolute;left:0;bottom:0;height:3px;z-index:4;background:var(--iro-kin-2,#e7c873);width:0}
#k1314 .vid .tl.run{animation:k20t var(--d,9s) linear both}@keyframes k20t{from{width:0}to{width:100%}}
#k1314.k20 .dots{width:min(calc(45vw - 26px),820px);bottom:40px}
#k1314 .vid .sh.dim{filter:brightness(.42) blur(1px)}
#k1314 .vid .mp{position:absolute;inset:0;opacity:0;transition:opacity .8s;z-index:1;overflow:hidden}
#k1314 .vid .mp.on{opacity:1}
#k1314 .vid .mp .mz{position:absolute;inset:0;transform-origin:50% 50%}
#k1314 .vid .mp.on .mz{animation:k23z var(--d,12s) linear both}@keyframes k23z{from{transform:scale(1)}to{transform:scale(1.07)}}
#k1314 .vid .mp .mw{position:absolute;inset:0}
#k1314 .vid .mp .mi{position:absolute;inset:0;background:var(--iro-sumi-4,#3a3226) center/cover no-repeat;filter:sepia(.6) brightness(.8) contrast(1.08)}
#k1314 .vid .mp .mi::after{content:'';position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 55%,rgba(var(--iro-sumi-c,20,12,4),.55))}
#k1314 .vid .mp svg{position:absolute;inset:0;width:100%;height:100%}
#k1314 .vid .mp path{fill:none;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;opacity:.92;stroke-dasharray:1;stroke-dashoffset:1}
#k1314 .vid .mp path.go{transition:stroke-dashoffset 1.3s ease-out;stroke-dashoffset:0}
#k1314 .vid .ju{position:absolute;width:0;height:0;opacity:0;transform:scale(.3);transition:opacity .35s,transform .35s cubic-bezier(.3,1.6,.6,1)}
#k1314 .vid .ju.on{opacity:1;transform:none}
#k1314 .vid .ju i{position:absolute;left:-6px;top:-2px;width:12px;height:4px;background:var(--c);box-shadow:0 0 0 1px var(--iro-washi-0,#fff);transform:rotate(var(--r));transform-origin:50% 50%}
#k1314 .vid .ju i::before,#k1314 .vid .ju i::after{content:'';position:absolute;top:4px;width:3px;height:4px;background:var(--c)}#k1314 .vid .ju i::before{left:1px}#k1314 .vid .ju i::after{right:1px}
#k1314 .vid .ju.big i{left:-9px;top:-3px;width:18px;height:6px}#k1314 .vid .ju.big i::before,#k1314 .vid .ju.big i::after{top:6px;height:5px;width:4px}
#k1314 .vid .ju b{position:absolute;left:11px;top:-9px;white-space:nowrap;font-size:12px;line-height:1.2;padding:1px 4px;background:var(--c);color:var(--iro-washi-0,#fff);border:1px solid var(--iro-washi-0,#fff);font-weight:700}
#k1314 .vid .ju b small{display:block;font-size:12px;font-weight:400;opacity:.95}
#k1314 .vid .ju.lf b{left:auto;right:11px}
#k1314 .vid.k23m .ttl .kind{display:none}#k1314 .vid.k23m .ttl b{font-size:clamp(14px,2.4vh,18px)}#k1314 .vid.k23m .ttl{top:11%;background:rgba(var(--iro-sumi-0-c,10,8,6),.55);padding:2px 8px;border-radius:3px}
#k1314 .vid .pl{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font-size:12px;color:var(--iro-washi-0,#fff6e0);text-shadow:0 0 3px #000,0 0 2px #000;opacity:0;transition:opacity .6s}
#k1314 .vid .pl.on{opacity:.9}
#k1314 .vid .cr{position:absolute;right:6px;top:10%;z-index:3;font-size:12px;color:var(--iro-washi-2,#d8c9a6);text-shadow:0 0 3px #000;opacity:.8}
#k1314 .vid.k23s .ttl{opacity:0;transition:opacity .4s}
#k1314 .vid .sd{position:absolute;left:4%;right:4%;top:13%;bottom:13%;z-index:3;display:flex;align-items:stretch;gap:3%;opacity:0;transition:opacity .6s}
#k1314 .vid .sd.on{opacity:1}
#k1314 .vid .sd>div{flex:1;min-width:0;border-top:4px solid var(--c);background:rgba(var(--iro-sumi-0-c,10,8,6),.62);padding:6px 8px;display:flex;flex-direction:column;gap:3px;overflow:hidden}
#k1314 .vid .sd h4{margin:0;font-size:clamp(14px,2.6vh,19px);color:var(--iro-washi-0,#fff6e0);font-family:var(--display);letter-spacing:.08em}
#k1314 .vid .sd h4 em{font-style:normal;display:block;font-size:clamp(12px,2vh,14px);color:var(--c2);letter-spacing:.04em}
#k1314 .vid .sd p{margin:0;font-size:12px;line-height:1.35;color:var(--iro-washi,#e8dcc0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#k1314 .vid .sd p small{font-size:12px;color:var(--iro-kin,#b8a77f);margin-left:4px}
#k1314 .vid .sd .vs{flex:none;align-self:center;background:none;border:0;padding:0;font-family:var(--display);font-size:clamp(18px,3.4vh,26px);color:var(--iro-kin-2,#e7c873)}
#loading:has(#k1314.k24) #ld-slides,#loading:has(#k1314.k24) .ldmon,#loading:has(#k1314.k24) #ld-battle,#loading:has(#k1314.k24) .ld,#loading:has(#k1314.k24) .ldbar,#loading:has(#k1314.k24) #tip,#loading:has(#k1314.k24) #ld-story,#loading:has(#k1314.k24) #ld-stage{display:none !important}
#loading:has(#k1314.k24)>div:not(#k1314)${NOSTALL}{border:0 !important;background:none !important;box-shadow:none !important}
#loading:has(#k1314.k24) .ld-cancel{position:fixed !important;left:calc(10px + env(safe-area-inset-left,0px));bottom:calc(6px + env(safe-area-inset-bottom,0px));z-index:6;min-height:44px;margin:0 !important;padding:0 12px;font-size:13px;background:rgba(var(--iro-sumi-0-c,10,8,6),.6)}
#k1314.k24 .vid{position:fixed;inset:0;width:auto;height:auto;max-height:none;aspect-ratio:auto;transform:none;border:0;border-radius:0;box-shadow:none;z-index:1}
#k1314.k24 .vid::before{height:7%}#k1314.k24 .vid::after{height:15%}
#k1314.k24 .vid .sub{bottom:18%;font-size:clamp(15px,3.2vh,22px)}
#k1314.k24 .vid .ttl{top:10%}
#k1314.k24 .vid .tl{bottom:15%}
#k1314.k24 .vid .cr{top:9%}
/* 12/25 布陣図の場：左上の題と下の字幕が地図の名札に重なり、下の名札が黒帯に切れた。地図を黒帯と字幕の間に収め、題は上の黒帯へ。下の端の名札は上へ出す（?engamen=0 で前） */
html.engamen #k1314.k24 .vid.k23m .mp{top:7%;bottom:24%}
html.engamen #k1314.k24 .vid.k23m .ttl{top:0;left:2%;height:7%;display:flex;align-items:center;gap:10px;background:none;padding:0}
html.engamen #k1314.k24 .vid.k23m .ttl b{font-size:clamp(14px,2.8vh,24px);line-height:1.2}
html.engamen #k1314.k24 .vid.k23m .ttl small{margin:0;font-size:clamp(12px,2vh,16px);line-height:1.2}
html.engamen #k1314.k24 .vid.k23m .sub{bottom:15%;left:2%;right:2%;font-size:clamp(13px,3.6vh,22px);line-height:1.35}
html.engamen #k1314.k24 .vid .mp .cr{top:2px}
html.engamen #k1314.k24 .vid .ju.up b{top:auto;bottom:-9px}
/* 両軍の札の人の行が「…」で切れた（林美作守 約七百・討死 ほか）。折り返し、英語は役を次の行へ */
html.engamen #k1314 .vid .sd p{white-space:normal;overflow:visible;overflow-wrap:anywhere}
html.engamen:lang(en) #k1314 .vid .sd p small{display:block;margin-left:0}
#k1314.k24 .vid .sd{top:16%;bottom:auto;left:12%;right:12%}#k1314.k24 .vid .sd>div{padding:10px 14px;gap:6px}#k1314.k24 .vid .sd p,#k1314.k24 .vid .sd p small{font-size:clamp(13px,2.6vh,17px)}
#k1314.k24 .bar{z-index:5;left:calc(150px + env(safe-area-inset-left,0px));right:calc(150px + env(safe-area-inset-right,0px));bottom:calc(19px + env(safe-area-inset-bottom,0px));font-size:12px;gap:8px;opacity:.85}
#k1314.k24 .bar i{height:5px;box-shadow:none}
#k1314.k24 .dots{position:fixed;left:0;right:0;width:auto;bottom:calc(42px + env(safe-area-inset-bottom,0px));z-index:4}
#k1314 .k24go.k1410in{animation:k1410in .6s cubic-bezier(.2,1.4,.4,1) both,k1410p 1.8s ease-in-out .6s infinite}@keyframes k1410in{from{opacity:0;transform:translateY(16px) scale(.9)}to{opacity:1;transform:none}}@keyframes k1410p{50%{box-shadow:0 0 0 3px rgba(var(--iro-kin-2-c,243,214,138),0.533),0 0 22px rgba(var(--iro-shu-2-c,224,80,42),0.667)}}@media (prefers-reduced-motion:reduce){#k1314 .k24go.k1410in{animation:none}}
#k1314 .k24go{position:fixed;right:calc(10px + env(safe-area-inset-right,0px));bottom:calc(6px + env(safe-area-inset-bottom,0px));z-index:6;min-height:44px;padding:0 18px;border:1px solid var(--iro-kin,#e0a070);border-radius:4px;background:linear-gradient(180deg,var(--iro-shu,#c0482e),var(--iro-shu-4,#8e2a1e));color:var(--iro-washi-0,#fff3d4);font-size:15px;letter-spacing:.12em}
#k1314 .k24go:disabled{opacity:.4}
#k1314 .k24go[hidden]{display:none}
@media (max-aspect-ratio:1/1){#k1314.k24 .vid{left:0;right:0;width:auto;top:0}}
@media (prefers-reduced-motion:reduce){#k1314 .vid .sh,#k1314 .vid .tl,#k1314 .vid .mp .mz{animation:none !important}#k1314 .vid .mp path{transition:none}}
@media (max-aspect-ratio:1/1){#k1314 .vid{left:4vw;right:4vw;width:auto;top:16px;transform:none}}
@media (max-height:500px){#loading.k1314 #ld-story figure.ill{max-height:22vh;overflow:hidden}#loading.k1314 #ld-story{padding:6px 8px !important}}
@media (max-aspect-ratio:1/1){#k1314 .pic{left:0;right:0;margin:auto;max-width:none;opacity:.4}#k1314 .tx{left:4vw;right:4vw;width:auto}}` + CSS465;
const CSS86 = K1886 ? '#k1314 .vid .mp .mz.k86{background:#c2ae86}#k1314 .vid .mp .mz.k86 .mi::after{display:none}#k1314 .vid .mp:has(.k86)::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 60%,rgba(20,12,4,.45))}#k1314 .vid .mp .mz.k86 .pl{color:#2a2114;text-shadow:0 0 3px #efe2c0,0 0 3px #efe2c0}' : '';   // K1886 紙の下絵：図の外の空きも紙の色で、縁の陰は図でなく枠に・地名は墨の字
let timer = 0;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function pick(id) {
  const [{ ZUKAN_ROWS }, P] = await Promise.all([import('./zukan_people.js'), import('./online/portrait_art.js')]);
  const have = await P.portraits();
  const c = ZUKAN_ROWS.filter((r) => String(r[5] || '').split(/\s+/).includes(id)).map((r) => ({ r, pid: P.portraitIdOf(r[0]) })).filter((x) => x.pid && have.has(x.pid));
  if (!c.length) return null;
  c.sort((a, b) => String(a.r[5]).split(/\s+/).length - String(b.r[5]).split(/\s+/).length);
  const x = c[0];
  return { name: x.r[0], kana: x.r[1], house: x.r[4], note: x.r[6], src: P.portraitSrc(x.pid) };
}
// K1316：その戦に出る肖像のある人を、その戦らしい人（出る戦の少ない人）から最大六人
async function pickAll(id) {
  const [{ ZUKAN_ROWS }, P] = await Promise.all([import('./zukan_people.js'), import('./online/portrait_art.js')]);
  const have = await P.portraits();
  const c = ZUKAN_ROWS.filter((r) => String(r[5] || '').split(/\s+/).includes(id)).map((r) => ({ r, pid: P.portraitIdOf(r[0]) })).filter((x) => x.pid && have.has(x.pid));
  c.sort((a, b) => String(a.r[5]).split(/\s+/).length - String(b.r[5]).split(/\s+/).length);
  const seen = new Set();
  return c.filter((x) => !seen.has(x.pid) && seen.add(x.pid)).slice(0, 6).map((x) => ({ name: x.r[0], kana: x.r[1], born: x.r[2], died: x.r[3], house: x.r[4], note: x.r[6], src: P.portraitSrc(x.pid) }));
}
let story = null, onStory = null, K81T = null;
// main.js が読み込みの話（年・戦の名・両軍・本文）を決めた後に渡す
export function loadStory(st) { story = st || null; onStory?.(); }
const RM = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
function firstLine(st) {
  const t = String((st?.text || [])[0] || '').split(/(?<=。)/)[0] || '';
  return t.length > 90 ? t.slice(0, 88) + '…' : t;
}
// 読み込みの札が出た時に呼ぶ（battleId・戦の名）
export function loadArt(battleId, battleName) {
  const ld = document.getElementById('loading'); if (!K1314 || !ld) return;
  if (ld.classList.contains('failed') && !/[?&]shippai=0(&|$)/.test(location.search)) return;   // 読む前に支度が失敗した時は、後から紹介を足して失敗の字と釦を隠さない
  if (!document.getElementById('k1314-css')) { const s = document.createElement('style'); s.id = 'k1314-css'; s.textContent = CSS + CSS86 + CSS1916P + (/[?&]f62nen=1/.test(location.search) ? '#loading.k1314 #ld-context{display:none !important}#k1314 .vid .sd p{white-space:normal;overflow:visible;text-overflow:clip}#k1314 .vid .sd p small{display:block;margin-left:0}' : ''); document.head.appendChild(s); }   // 12/23 F62：旧い「戦の名・年・両軍」の行は動画が同じ事を出すので、?f62nen=1 の時だけ隠す（重なりの直し・既定は切）
  document.getElementById('k1314')?.remove();
  const el = document.createElement('div'); el.id = 'k1314'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<div class="tx"></div><div class="pic"></div><div class="bar"><span>読み込み中 <b class="pc">0</b>%</span><i><b></b></i></div>`;
  ld.prepend(el); ld.classList.add('k1314');
  const tx = el.querySelector('.tx'), pic = el.querySelector('.pic'), pc = el.querySelector('.pc');
  clearInterval(timer);
  timer = setInterval(() => {
    if (!el.isConnected || ld.hidden && !ld.classList.contains('k94')) { clearInterval(timer); el.remove(); ld.classList.remove('k1314'); return; }
    pc.textContent = String(Math.round(parseFloat(ld.style.getPropertyValue('--ld-progress')) || 0));
  }, 200);
  if (K1316 && K1320) { video(el, tx, pic, battleId, battleName); return; }
  if (K1316) { flow(el, tx, pic, battleId, battleName); return; }
  pick(battleId).then((g) => {
    if (!el.isConnected) return;
    if (!g) { tx.innerHTML = `<h2>${esc(battleName)}</h2>`; tx.classList.add('on'); return; }
    tx.innerHTML = `<h2>${esc(g.name)}<small>${esc(kanaHouse(g))}</small></h2><p>${esc(g.note)}</p>`;
    const im = new Image(); im.onload = () => { if (!el.isConnected) return; pic.style.backgroundImage = `url('${g.src}')`; pic.classList.add('on'); tx.classList.add('on'); };
    im.onerror = () => tx.classList.add('on'); im.src = g.src;
  }).catch(() => {});
}

// K1316：場所の札 → 武将の札を六秒ごとに流す
function flow(el, tx, pic, battleId, battleName) {
  story = null;
  const dots = document.createElement('div'); dots.className = 'dots'; el.appendChild(dots);
  let cards = [], i = -1, tm = 0;
  const placeCard = () => ({ place: true, title: story?.title || battleName, year: story?.year || '', sides: typeof story?.sides === 'string' ? story.sides : '', line: firstLine(story), src: new URL(`../assets/story/${cleanStory(battleId)}.webp`, import.meta.url).href });
  const yrs = (g) => (I18 && I18.LANG === 'en') ? yrsEn(g) : ((g.born || g.died) ? `${g.born || '？'}〜${g.died || '？'}年` : '');
  const html = (c) => c.place
    ? `<span class="kind">戦う場所</span><h2>${esc(c.title)}</h2>${c.year ? `<div class="yr">${esc(c.year)}</div>` : ''}${c.sides ? `<p>${esc(c.sides)}</p>` : ''}${c.line ? `<p>${esc(c.line)}</p>` : ''}`
    : `<span class="kind">この戦の武将</span><h2>${esc(c.name)}<small>${esc(kanaHouse(c))}</small></h2>${yrs(c) ? `<div class="yr">${esc(yrs(c))}</div>` : ''}<p>${esc(c.note)}</p>`;
  const show = () => {
    if (!el.isConnected) { clearTimeout(tm); return; }
    if (!cards.length) return;
    i = (i + 1) % cards.length;
    const c = cards[i];
    dots.innerHTML = cards.length > 1 ? cards.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('') : '';
    const put = () => { if (!el.isConnected) return; tx.innerHTML = html(c); pic.classList.toggle('wide', !!c.place); pic.style.backgroundImage = `url('${c.src}')`; tx.classList.add('on'); pic.classList.add('on'); };
    tx.classList.remove('on'); pic.classList.remove('on');
    const im = new Image(); let done = false;
    const go = () => { if (done) return; done = true; setTimeout(put, RM() ? 0 : 650); };
    im.onload = go; im.onerror = () => { pic.style.backgroundImage = ''; go(); }; im.src = c.src;
    tm = setTimeout(show, 6000);
  };
  const start = (gs) => { cards = [placeCard(), ...gs]; show(); };
  pickAll(battleId).then((gs) => {
    if (!el.isConnected) return;
    // 話（年・両軍）が届けば場所の札を作り直す（届く前に始まっても、次に回ってきた時に新しい字で出る）
    onStory = () => { if (!cards.length) return; cards[0] = placeCard(); if (i === 0 && el.isConnected) tx.innerHTML = html(cards[0]); };
    start(gs);
  }).catch(() => start([]));
}

const K0102E = typeof location === 'undefined' || !/[?&]k0102e=0(&|$)/.test(location.search);
// K1320：戦の動画 → 武将の豆知識の動画を順に流す
async function people(id) {
  try { I18 = I18 || await import('./i18n.js'); } catch (e) { /* 日本語のまま */ }   // 12/23 F62：英語の豆知識を組むのに要る
  const [{ ZUKAN_ROWS }, P, M, BH] = await Promise.all([import('./zukan_people.js'), import('./online/portrait_art.js'), import('./k1320_mame.js'), import('./online/bushou_history.js').catch(() => ({}))]);
  const have = await P.portraits();
  const c = ZUKAN_ROWS.filter((r) => String(r[5] || '').split(/\s+/).includes(id)).map((r) => ({ r, pid: P.portraitIdOf(r[0]) })).filter((x) => x.pid && have.has(x.pid));
  // その戦らしい人（出る戦の少ない人）と、豆知識の多い有名な人を混ぜる：豆知識の表にある人を先に二人、残りは出る戦の少ない順
  const nb = (x) => String(x.r[5]).split(/\s+/).length;
  c.sort((a, b) => nb(a) - nb(b));
  const known = c.filter((x) => M.MAME[x.r[0]]), rest = c.filter((x) => !M.MAME[x.r[0]]);
  const order = [...rest.slice(0, 2), ...known.slice(0, 3), ...rest.slice(2), ...known.slice(3)];
  const seen = new Set(), H = BH.BUSHOU_HISTORY || {};
  return P.onePic(order.filter((x) => !seen.has(x.pid) && seen.add(x.pid)), P.portraitSrc).slice(0, 6)   // K1316：同じ絵は一度だけ（portrait_art.js onePic・?k0102e=0 で前）
    .map((x) => ({ name: x.r[0], kana: x.r[1], born: x.r[2], died: x.r[3], house: x.r[4], lines: mameLines(M, x.r, H[x.pid]), src: P.portraitSrc(x.pid) }))
    .filter((g) => g.lines.length);
}
// K1409（kaito 12/24「読み込み中の時に流れる動画が繰り返しすぎだから、新たに動画作って」）：戦の紹介と武将の豆知識の後に、
//   戦国の暮らしと戦の豆知識の動画（足軽・槍・鉄砲・旗・兵糧・城・馬・陣太鼓…）を混ぜて流す。戦ごとに並びを変え、同じ動画が続かない。
//   戦の紹介は初めの一度だけ。絵は自前の戦の 3D の絵（assets/story）。?k1409=0 で前
import { K1424, playYokoku } from './k1424_yokoku.js';   // K1424 戦の予告編
import { K1481, preloadFude, tategaki } from './k1481_tategaki.js';   // K1481 一枚絵と筆の縦書き
import { cleanStory } from './illust.js';   // K1502
import { SMOV } from './k1557_shoukai_list.js';
import { scenarioKey } from './state.js';
import { S as V4S } from './settings.js';
// v4 1/1 K1900（aimi 12/31「おだ、豊臣、徳川の戦い全部…出陣前のロード中に流れる左の動画を修正して」）：動く地図の紹介の動画（assets/shoukai/<id>.mp4・約 1MB）は、
//   縦書きの読み込みの画面（K1481・?try=1 の裏）の中でしか流れず、普通の端末には出ていなかった。普通の読み込みの「戦の紹介」の回にだけ、絵の代わりに流す。
//   織田・豊臣・徳川の編だけ。動画が届くまで・無い戦・読めない時・「動きを減らす」・通信の節約では今の絵のまま。読み込みが消えたら動画を放す。?v4mv=0 で前
const V4MV = typeof location !== 'undefined' && !/[?&]v4mv=0(&|$)/.test(location.search);
const v4mvOk = (id) => V4MV && SMOV.has(id) && ['oda', 'toyotomi', 'tokugawa'].includes(scenarioKey())
  && !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) && !V4S.reduceMotion && !navigator.connection?.saveData;
const CSS_V4MV = '#k1314 .vid .v4mv{position:absolute;inset:0;width:100%;height:calc(100% - 46px - env(safe-area-inset-bottom,0px));object-fit:contain;background:#0d0b09;z-index:3;opacity:0;transition:opacity .5s}#k1314 .vid.v4on .v4mv{opacity:1}#k1314 .vid.v4on .mp,#k1314 .vid.v4on .sd,#k1314 .vid.v4on .sub{visibility:hidden}';
const K1409 = typeof location === 'undefined' || !(globalThis.__k71off ? globalThis.__k71off('k1409') : /[?&]k1409=0/.test(location.search));
// K1410（kaito 12/24「出陣の準備ができたら、出陣のボタンが出てきて欲しい」）：下の［出陣する］は支度が済むまで出さず、済んだら浮かび上がる。?k1410=0 で前
const K1410 = typeof location === 'undefined' || !(globalThis.__k71off ? globalThis.__k71off('k1410') : /[?&]k1410=0/.test(location.search));
const K1409_MAME = [
  ['足軽', 'moribe', ['足軽は ふだんは田畑を耕す百姓だった。', '戦になると村から集められ、槍や鉄砲を持たされた。', '手柄を立てれば侍に取り立てられる事もあった。']],
  ['長槍', 'anegawa', ['織田の槍は三間半（約6.3m）と、ほかの家より長かった。', '足軽は槍を突くより、上から叩いて押し合った。', '槍ぶすまで並ぶと、騎馬も近づけなかった。']],
  ['鉄砲', 'shitaragahara', ['鉄砲は1543年、種子島に伝わった。', '一発撃つと、次の弾をこめるまで二十秒ほどかかった。', '雨の日は火縄がしけって撃てなかった。']],
  ['旗指物', 'okehazama', ['背中の旗は 指物（さしもの）という。', '乱戦の中で、敵と味方を見分ける目印だった。', '旗の色と紋で、どの家の誰の隊か分かった。']],
  ['兵糧', 'tottori', ['兵は一日に米を五合ほど食べた。', '干した飯（ほしいい）や味噌を腰に下げて歩いた。', '鳥取城は兵糧を断たれ、四か月で降った。']],
  ['城', 'inabayama', ['戦国の城の多くは、石垣でなく土を盛った山の城だった。', '堀と土塁で守り、門の前は曲がりくねらせた。', '天守のある城は、信長の安土城から広まった。']],
  ['馬', 'mikatagahara', ['戦国の馬は今の馬より小さく、背の高さ130cmほど。', '蹄鉄は無く、わらじを履かせた。', '騎馬武者は馬上で槍を振るった。']],
  ['陣太鼓と法螺貝', 'k06_sekigahara', ['合図は太鼓・法螺貝・鐘で送った。', '太鼓は進め、鐘は退け、が多かった。', '声の届かない広い戦場で、音が命令だった。']],
  ['首実検', 'honnoji', ['戦の後、取った首を大将が見て手柄を決めた。', '名のある武将の首ほど、褒美は大きかった。', '首は洗って化粧をし、丁寧に扱われた。']],
  ['夜討ち', 'k01_fushimi', ['夜の戦は、たいまつの明かりで動いた。', '声を立てず、馬の口を縛って近づいた。', '敵の陣に火を放ち、混乱させた。']],
  ['具足', 'k15_tennoji_okayama', ['鎧は 鉄や革の小さな板を紐で綴って作った。', '一揃いの重さは 20kg ほどあった。', '戦国の鎧は 当世具足（とうせいぐそく）と呼ばれる。']],
  ['一向一揆', 'nagashima', ['一向宗の門徒は、大名にも負けない兵を集めた。', '「進めば極楽、退けば地獄」と書いた旗を掲げた。', '信長と十年にわたって戦い続けた。']],
];
function k1409Clips(battleId, base) {
  let h = 0; for (const ch of String(battleId || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const a = K1409_MAME.map((m, j) => ({ m, k: ((h ^ (j * 2654435761)) >>> 0) % 1000 })).sort((x, y) => x.k - y.k).map((x) => x.m);
  return a.slice(0, 8).map(([title, img, lines]) => ({ kind: '戦国の豆知識', title, small: '', lines: lines.map((t, j) => ({ t, n: `其の${'一二三'[j]}` })), shots: [base(`../assets/story/${cleanStory(img)}.webp`)] }));
}
function video(el, tx, pic, battleId, battleName) {
  story = null; tx.remove(); pic.remove(); el.classList.add('k20');
  if (K1324 && globalThis.CSS?.supports?.('selector(:has(a))')) {
    el.classList.add('k24');
    // 下の［出陣する］：話の札があれば（読み込みを閉じるのは札の『出陣する』）、支度が済んでから押せる。押すと札の残りの行を送って札の釦を押す
    const go = document.createElement('button'); go.type = 'button'; go.className = 'k24go'; go.textContent = '出陣する'; go.hidden = true; go.disabled = true;
    // K1502（kaito 12/25「ロード中の場合、出陣ボタンはいらない」）：済めば押さずに戦へ入るので釦は出さない（?k1502=0 で前）
    const K1502 = !/[?&]k1502=0(&|$)/.test(globalThis.location?.search || '');
    if (!K1502 && /[?&]k1517=0(&|$)/.test(location.search)) el.appendChild(go);   // K1517：try の外でも釦は出さない
    const tick = K1502 ? 0 : setInterval(() => {
      if (!el.isConnected) { clearInterval(tick); return; }
      const ls = document.getElementById('ld-story'), rd = !!ls?.classList.contains('ready'); go.hidden = K1410 ? !rd : !ls; go.disabled = !rd; if (K1410 && rd && !go._k1410) { go._k1410 = true; go.classList.add('k1410in'); }
    }, 300);
    const press = (b) => { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); };
    go.addEventListener('click', () => {
      const ls = document.getElementById('ld-story'); if (!ls || !ls.classList.contains('ready')) return;
      for (let k = 0; k < 40 && !ls.querySelector('[data-go]'); k++) { const nb = ls.querySelector('[data-nv-next]'); if (!nb) break; press(nb); }
      const b = ls.querySelector('[data-go]'); if (b) { b.disabled = false; press(b); b.click(); }
      else { const o = ls.querySelector('[data-read-open]'); o?.click(); }   // 話の行が無い札は［話を閉じる］で読み込みを閉じる
    });
  }
  // K1481（kaito 12/25）：動画の代わりに、戦の一枚絵の上へ筆の縦書きで物語を流す（予告編 K1424 と紹介の動画は出さない）。?k1481=0 で前
  if (K1481 && el.classList.contains('k24')) {
    preloadFude();
    let SK1 = null, gs1 = [], got = null; const stP = new Promise((r) => { got = r; });
    onStory = () => got(); setTimeout(got, 1500);
    const ready = Promise.all([stP, people(battleId).then((g) => { gs1 = g; }).catch(() => {}), import('./k1323_senki_data.js').then((m) => { SK1 = m.SENKI?.[battleId] || null; }).catch(() => {}), import('./i18n.js').then((m) => { I18 = m; }).catch(() => {}), import('./k1481_text.js').then((m) => { K81T = m.KATARI; }).catch(() => {})]);
    tategaki(el, { battleId, battleName, ready, story: () => story, senki: () => SK1, gens: () => gs1, katari: () => K81T?.[battleId] || null, mame: () => k1409Clips(battleId, (x) => x), en: () => !!(I18 && I18.LANG === 'en'), tr: (t) => I18.tr(t), sentences: storySentences });
    return;
  }
  const v = document.createElement('div'); v.className = 'vid';
  v.innerHTML = '<div class="sh"></div><div class="sh"></div><div class="mp"></div><div class="sd"></div><div class="ttl"></div><div class="sub"></div><i class="tl"></i>';
  const mp = v.querySelector('.mp'), sd = v.querySelector('.sd');
  let SK = null;   // K1323 の戦のデータ（無ければ前の戦の動画）
  el.appendChild(v);
  const dots = document.createElement('div'); dots.className = 'dots'; el.appendChild(dots);
  // v4 K1900：動く地図の動画。届いて映せる時だけ .vid に足し、「戦の紹介」の回（v4st）の間だけ見せる
  let mv = null, mvU = '';
  const mvDrop = () => { v.classList.remove('v4on'); if (mv) { mv.pause(); mv.removeAttribute('src'); mv.load(); mv.remove(); mv = null; } if (mvU) { URL.revokeObjectURL(mvU); mvU = ''; } };
  const mvShow = (on) => { if (!mv) return; v.classList.toggle('v4on', on); if (on) { try { mv.currentTime = 0; } catch (e) { /* まだ頭 */ } mv.play().catch(mvDrop); } else mv.pause(); };
  if (v4mvOk(battleId)) {
    if (!document.getElementById('v4mv-css')) { const st = document.createElement('style'); st.id = 'v4mv-css'; st.textContent = CSS_V4MV; document.head.appendChild(st); }
    const gone = setInterval(() => { if (!el.isConnected || document.getElementById('loading')?.hidden) { clearInterval(gone); mvDrop(); } }, 500);   // 読み込みが消えたら（戦が始まったら）必ず放す
    // kaito2 1/02 K1900：動画の字（両軍の名と数・地名・下の一行）は日本語の焼き込み。英語の画面では流さず、英語の字の出る今の絵のまま（K516・動画も取りに行かない）。?v4mven=0 で前
    const enP = /[?&]v4mven=0(&|$)/.test(location.search) ? Promise.resolve(false) : import('./i18n.js').then((m) => m.LANG === 'en', () => false);
    enP.then((en) => (en ? Promise.reject(new Error('en')) : fetch(new URL(`../assets/shoukai/${battleId}.mp4`, import.meta.url)))).then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status))))).then((b) => {
      if (!el.isConnected) return;
      mvU = URL.createObjectURL(b); const x = document.createElement('video'); x.className = 'v4mv'; x.muted = x.defaultMuted = x.playsInline = x.loop = true; x.setAttribute('playsinline', ''); x.setAttribute('muted', ''); x.setAttribute('aria-hidden', 'true'); x.tabIndex = -1; x.disablePictureInPicture = true;
      x.addEventListener('canplay', () => { if (!el.isConnected || mv) return; mv = x; v.appendChild(x); mvShow(v.classList.contains('v4st')); }, { once: true });
      x.addEventListener('error', mvDrop, { once: true }); x.src = mvU; x.load();
    }).catch(() => {});
  }
  const [s0, s1] = v.querySelectorAll('.sh'), ttl = v.querySelector('.ttl'), sub = v.querySelector('.sub'), tl = v.querySelector('.tl');
  // K1389（kaito 12/23「上にも下にもロード中の線があるとよくない、どっちかにして」）：紹介の流れの細い線（上に出ていた）はやめ、下の読み込み中の棒だけにする。?k1389=0 で前。12/30 K1886：__k71off は遊び手の端末で「切り」と答え、一週間 線が残っていた（題に重なった）→番地の印だけで決める
  if (tl && !(!K1886 && globalThis.__k71off ? globalThis.__k71off('k1389') : /[?&]k1389=0/.test(location.search))) tl.style.display = 'none';
  const base = (p) => new URL(p, import.meta.url).href;
  const yrs = (g) => (I18 && I18.LANG === 'en') ? yrsEn(g) : ((g.born || g.died) ? `${g.born || '？'}〜${g.died || '？'}年` : '');
  let clips = [], i = -1, tms = [], front = 0, played = false;
  const later = (f, ms) => tms.push(setTimeout(() => { if (el.isConnected) f(); }, ms));
  const stageClip = () => {
    const st = story || {};
    const lines = [];
    if (st.year) lines.push({ t: st.year });
    if (typeof st.sides === 'string' && st.sides) lines.push({ t: st.sides });
    for (const x of storySentences((st.text || [])[0]).slice(0, 3)) lines.push({ t: x.length > 70 ? x.slice(0, 68) + '…' : x });
    if (!lines.length) lines.push({ t: battleName });
    const c = { stage: true, kind: '戦の動画', title: st.title || battleName, small: '', lines, shots: [base(`../assets/story/${cleanStory(battleId)}.webp`), base(`../assets/thumbs/${battleId}.webp`)] };
    if (SK) { c.senki = SK; c.title = SK.name || c.title; c.kind = '戦の紹介'; }
    return c;
  };
  // K1323：戦の紹介を四つの場に分けて流す（背景 → 両軍 → 布陣 → 経過）。場ごとに絵・字幕・印を替える。全部の長さを返す
  const C = { r: '#e60012', b: '#40b6c4' }, C2 = { r: '#ff8a7a', b: '#8fe0ea' };
  const split2 = (t) => { const m = String(t || '').split(/[\u3000 ]+/); return [m[0] || '', m.slice(1).join(' ')]; };
  const senkiPlan = (c) => {
    const K = c.senki, st = story || {};
    const sent = storySentences((st.text || [])[0]).slice(0, 2).map((x) => (x.length > 70 ? x.slice(0, 68) + '…' : x));
    const rs = K.u.filter((u) => u[0] === 'r'), bs = K.u.filter((u) => u[0] === 'b');
    const S = [];
    S.push({ k: 'haikei', lines: [K.date || st.year || '', ...sent].filter(Boolean) });
    S.push({ k: 'ryogun', lines: [], dur: 5200 });
    // K516：英語で一行のままだと訳の形に当たらず日本語が残る戦がある（関ヶ原など）。その時だけ、軍の名と数を分けて訳してつなぐ
    let vs = `${split2(K.r).join('　')}　対　${split2(K.b).join('　')}`;
    if (I18 && I18.LANG === 'en' && /[\u3040-\u30ff\u4e00-\u9fff]/.test(I18.tr(vs))) vs = [K.r, K.b].map((t) => split2(t).filter(Boolean).map((x) => I18.tr(x)).join(', ')).join(' vs ');
    S.push({ k: 'fujin', lines: [vs], dur: 5600 });
    if ((K.notes || []).length || K.m.length) S.push({ k: 'keika', lines: (K.notes || []).map((t, j) => ({ t, n: `其の${'一二三四五六'[j] || j + 1}` })), dur: 2200 });
    for (const s of S) s.d = Math.max(s.dur || 0, 900 + s.lines.length * 3100);
    return { S, rs, bs, d: S.reduce((a, s) => a + s.d, 0) + 400 };
  };
  const jinHTML = (K) => {
    // 陣の集まる所へ寄せる（布陣図は札を置く広さで撮ってあり、小さな動画では陣が真ん中に固まる）。地図と矢印は同じ寄せ（transform）、印と字は寄せた先の位置に置いて大きさは変えない
    const xs = K.u.map((q) => q[3]), ys = K.u.map((q) => q[4]);   // 寄せは陣だけで量る（矢印の先は枠の外へ出てよい）
    const x0 = Math.max(0, Math.min(...xs)), x1 = Math.min(1, Math.max(...xs)), y0 = Math.max(0, Math.min(...ys)), y1 = Math.min(1, Math.max(...ys));
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + 0.02, sc = Math.max(1, Math.min(2.2, 0.62 / Math.max(0.05, x1 - x0), 0.5 / Math.max(0.05, y1 - y0)));
    const T = (x, y) => [0.5 + sc * (x - cx), 0.5 + sc * (y - cy)];
    const mwT = `transform-origin:${cx * 100}% ${cy * 100}%;transform:translate(${(0.5 - cx) * 100}%,${(0.5 - cy) * 100}%) scale(${sc.toFixed(3)})`;
    const many = K.u.length > 4, cl = (x) => Math.max(0.03, Math.min(0.97, x));
    const u = K.u.map((q) => {
      const big = q[1].includes('★'), nm = q[1].replace('★', ''), lab = nm && (big || !many), [x, y] = T(q[3], q[4]);
      return `<div class="ju${big ? ' big' : ''}${x > 0.7 ? ' lf' : ''}${cl(y) > 0.86 ? ' up' : ''}" data-s="${q[0]}" style="left:${cl(x) * 100}%;top:${cl(y) * 100}%;--c:${C[q[0]]};--r:${q[5]}deg">${'<i></i>'}${lab ? `<b>${esc(nm)}${q[2] && big ? `<small>${esc(q[2])}</small>` : ''}</b>` : ''}</div>`;
    }).join('');
    // 地名：寄せた後に枠の内で、左上の題と重ならない物だけ（三つまで）
    const p = (K.p || []).map((q) => [q[0], ...T(q[1], q[2])]).filter((q) => q[1] > 0.06 && q[1] < 0.94 && q[2] > 0.14 && q[2] < 0.84 && !(q[1] < 0.48 && q[2] < 0.34)).slice(0, 3)
      .map((q) => `<span class="pl" style="left:${q[1] * 100}%;top:${q[2] * 100}%">${esc(q[0])}</span>`).join('');
    const m = (K.m || []).map((q) => `<path pathLength="1" vector-effect="non-scaling-stroke" stroke="${C[q[0]]}" marker-end="url(#k23${q[0]})" d="M${q[1].map((xy) => `${(xy[0] * 1600).toFixed(0)} ${(xy[1] * 900).toFixed(0)}`).join(' L')}"/>`).join('');
    return `<div class="mz${K1886 ? ' k86' : ''}"><div class="mw" style="${mwT}"><div class="mi"${K.nophoto ? ' style="background:var(--iro-sumi-5,#5a6050)"' : ` style="background-image:url('${base(`../assets/senki${K1886 ? '_e' : ''}/${battleId}.webp`)}')"`}></div>
      <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>${['r', 'b'].map((sd2) => `<marker id="k23${sd2}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${C[sd2]}" style="stroke:none;stroke-dashoffset:0"/></marker>`).join('')}</defs>${m}</svg></div>${p}${u}</div>${K.nophoto ? '' : '<span class="cr"' + (K1886 ? ' style="color:#3a2f1c;opacity:1;text-shadow:none"' : '') + '>' + (K1886 ? '国土地理院の空中写真を加工' : '空中写真：国土地理院（今の地形）') + '</span>'}`;
  };
  const sidesHTML = (K, rs, bs) => {
    const col = (sd2, tot, us) => { const [nm, n] = split2(tot); const ls = us.filter((q) => q[1]).sort((a, b) => b[1].includes('★') - a[1].includes('★')).slice(0, 3);
      return `<div style="--c:${C[sd2]};--c2:${C2[sd2]}"><h4>${esc(nm)}<em>${esc(n)}</em></h4>${ls.map((q) => `<p>${esc(q[1].replace('★', ''))}<small>${q[1].includes('★') ? '大将' : esc(q[2] || '')}</small></p>`).join('')}</div>`; };
    return col('r', K.r, rs) + '<div class="vs">対</div>' + col('b', K.b, bs);
  };
  // 12/25 地図を黒帯の間に狭めた分、名札どうしが重なる。布陣の場に入る時に一度だけ、空いた側へずらす（大将の札が先。毎コマはしない・?engamen=0 で前）
  const spread = () => {
    if (!el.classList.contains('k24') || !document.documentElement.classList.contains('engamen')) return;
    const W = mp.clientWidth, H = mp.clientHeight, got = [], cr = mp.querySelector('.cr');
    if (cr) got.push([cr.offsetLeft, cr.offsetTop, cr.offsetWidth, cr.offsetHeight]);
    const area = (x, y, w, h) => got.reduce((n, b) => n + Math.max(0, Math.min(x + w, b[0] + b[2]) - Math.max(x, b[0])) * Math.max(0, Math.min(y + h, b[1] + b[3]) - Math.max(y, b[1])), 0);
    for (const e of [...mp.querySelectorAll('.ju.big b'), ...mp.querySelectorAll('.ju:not(.big) b'), ...mp.querySelectorAll('.pl')]) {
      const pl = e.className.startsWith('pl'), a = pl ? e : e.parentElement, w = e.offsetWidth, h = e.offsetHeight, px = a.offsetLeft, py = a.offsetTop;
      const x0 = pl ? px - w / 2 : px + e.offsetLeft, y0 = pl ? py - h / 2 : py + e.offsetTop;
      let best = null;
      for (const x of pl ? [x0, x0 - w / 2, x0 + w / 2] : [x0, 2 * px - x0 - w]) {
        for (const y of [y0, ...(pl ? [] : [py - h + 9, py - 9]), y0 - h - 1, y0 + h + 1, y0 - 2 * h - 2, y0 + 2 * h + 2]) {
          const X = Math.max(1, Math.min(W - w - 1, x)), Y = Math.max(1, Math.min(H - h - 1, y)), cost = area(X, Y, w, h) * 100 + Math.abs(X - x0) + Math.abs(Y - y0);
          if (!best || cost < best[0]) best = [cost, X, Y];
        }
      }
      const [, X, Y] = best; got.push([X, Y, w, h]);
      if (pl) { e.style.marginLeft = `${X - x0}px`; e.style.marginTop = `${Y - y0}px`; }
      else { e.style.left = `${X - px}px`; e.style.right = 'auto'; e.style.top = `${Y - py}px`; e.style.bottom = 'auto'; }
    }
  };
  const playSenki = (c, P) => {
    const K = c.senki; let t = 0;
    mp.classList.remove('on'); sd.classList.remove('on'); mp.innerHTML = jinHTML(K); mp.style.setProperty('--d', P.d + 'ms');
    const say = (ln, at) => later(() => { sub.classList.remove('on'); later(() => { sub.innerHTML = `${ln.n ? `<em>${esc(ln.n)}</em>` : ''}${esc(ln.t || ln)}`; sub.classList.add('on'); }, 300); }, at);
    for (const s of P.S) {
      const t0 = t;
      if (s.k === 'haikei') { shot(c.shots[0], 'kbA', s.d + 800); later(() => { sub.classList.remove('on'); }, t0); }
      if (s.k === 'ryogun') later(() => { const sh = front ? s1 : s0; sh.classList.add('dim'); sd.innerHTML = sidesHTML(K, P.rs, P.bs); sd.classList.add('on'); v.classList.add('k23s'); sub.classList.remove('on'); }, t0);
      if (s.k === 'fujin') later(() => {
        sd.classList.remove('on'); v.classList.remove('k23s'); v.classList.add('k23m'); mp.classList.add('on'); ttl.querySelector('small') && (ttl.querySelector('small').textContent = '布陣');
        spread();
        const us = [...mp.querySelectorAll('.ju')]; us.sort((a, b) => (a.dataset.s === 'r') - (b.dataset.s === 'r'));   // 相手から、次に味方
        us.forEach((e2, j) => later(() => e2.classList.add('on'), 250 + j * Math.min(180, 2600 / us.length)));
        mp.querySelectorAll('.pl').forEach((e2, j) => later(() => e2.classList.add('on'), 400 + j * 300));
      }, t0);
      if (s.k === 'keika') later(() => {
        ttl.querySelector('small') && (ttl.querySelector('small').textContent = '経過');
        const ps = [...mp.querySelectorAll('svg > path')], n = Math.max(1, s.lines.length);
        ps.forEach((e2, j) => later(() => e2.classList.add('go'), 200 + Math.floor(j * n / Math.max(1, ps.length)) * 3100));
      }, t0);
      s.lines.forEach((ln, j) => say(ln, t0 + 500 + j * 3100));
      t += s.d;
    }
  };
  const genClip = (g) => ({ kind: '武将の豆知識', title: g.name, small: I18 && I18.LANG === 'en' ? `${I18.tr(g.house)}${yrs(g) ? ' · ' + yrs(g) : ''}` : `${g.kana}・${g.house}${yrs(g) ? '　' + yrs(g) : ''}`, lines: g.lines.map((t, j) => ({ t, n: `其の${'一二三'[j]}` })), shots: [g.src], face: !/[?&]k1314p=0(&|$)/.test(globalThis.location?.search || '') });
  const shot = (src, cls, d) => {
    const sh = front ? s0 : s1; front ^= 1;
    const old = front ? s0 : s1;
    const im = new Image();
    im.onload = () => { if (!el.isConnected) return; sh.className = 'sh'; sh.style.transition = ''; void sh.offsetWidth; sh.style.backgroundImage = `url('${src}')`; sh.style.setProperty('--d', d + 'ms'); sh.className = `sh on ${cls}`; old.classList.remove('on'); };
    im.src = src;
  };
  const play = () => {
    if (!el.isConnected) return;
    tms.forEach(clearTimeout); tms = [];
    if (!clips.length) return;
    i = (i + 1) % clips.length;
    if (K1409 && i === 0 && played && clips.length > 1) i = 1;   // K1409：戦の紹介は初めの一度だけ。二周目からは豆知識の動画を回す
    played = true;
    const c = clips[i] = i === 0 && clips[0].stage ? stageClip() : clips[i];
    const P = c.senki ? senkiPlan(c) : null;
    const per = 3200, lead = 1400, d = P ? P.d : lead + c.lines.length * per + 600;
    dots.innerHTML = clips.length > 1 ? clips.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('') : '';
    ttl.innerHTML = `<span class="kind">${esc(c.kind)}</span><b>${esc(c.title)}</b>${c.small || P ? `<small>${esc(c.small || '背景')}</small>` : ''}`;
    mp.classList.remove('on'); sd.classList.remove('on'); v.classList.remove('k23s', 'k23m'); v.classList.toggle('kF', !!c.face && !/[?&]k1314t=0(&|$)/.test(globalThis.location?.search || '')); s0.classList.remove('dim'); s1.classList.remove('dim');
    sub.classList.remove('on');
    tl.classList.remove('run'); void tl.offsetWidth; tl.style.setProperty('--d', d + 'ms'); tl.classList.add('run');
    v.classList.add('on');
    v.classList.toggle('v4st', !!c.stage); mvShow(!!c.stage);   // v4 K1900：戦の紹介の回だけ動画
    if (P) { playSenki(c, P); later(play, d); return; }
    if (c.stage) {
      // 戦の絵二枚を半分ずつ（二枚目が無ければ一枚のまま流す）
      shot(c.shots[0], 'kbA', d);
      const im2 = new Image(); im2.onload = () => later(() => shot(c.shots[1], 'kbB', Math.round(d / 2)), Math.round(d / 2)); im2.src = c.shots[1];
    } else {
      // 01/02 kaito2 T5（K1316）：名と豆知識が先に替わり、前の人の絵が次の絵の読み終わりまで残って別の人の名の下に見えた。武将の札は前の絵を先に引き、次の人の絵は一つ前の札の間に読んでおく。?k0102e=0 で前
      if (K0102E && c.face) for (const q of [s0, s1]) { q.style.transition = 'opacity .15s'; q.classList.remove('on'); }
      shot(c.shots[0], c.face ? 'kbF' : 'kbP', d);
    }
    if (K0102E) { const nx = clips[(i + 1) % clips.length]; if (nx && nx.face) { const pre = new Image(); pre.src = nx.shots[0]; } }
    c.lines.forEach((ln, j) => {
      later(() => { sub.classList.remove('on'); later(() => { sub.innerHTML = `${ln.n ? `<em>${esc(ln.n)}</em>` : ''}${esc(ln.t)}`; sub.classList.add('on'); }, 300); }, lead + j * per - 300);
    });
    later(play, d);
  };
  // 話（年・両軍・本文）が届いてから戦の動画を始める（届かなければ 1.5 秒で戦の名だけで始める）。流している最中に届いたら戦の動画を始めからやり直す
  let ready = false, waitT = 0;
  // K1424：初めに一度だけ、映画の予告のような戦の予告編（k1424_yokoku.js）を流してから紹介へ。英語の時と ?k1424=0 では出さない
  let gens0 = [], yk = false;
  const begin = () => { if (ready || !clips.length) return; ready = true; clearTimeout(waitT);
    if (K1424 && !yk && !(I18 && I18.LANG === 'en')) { yk = true; const st = story || {}; const pv = document.getElementById('k1304'); if (pv && pv.isConnected) { ready = false; yk = false; waitT = setTimeout(begin, 400); return; }   // 出陣の予告（K1304）が上に流れている間は待ち、終わってから読み込みの予告を流す
      playYokoku(el, { title: (SK && SK.name) || st.title || battleName, year: String(st.year || '').split(/[（(]/)[0], place: st.place || '', sides: typeof st.sides === 'string' ? st.sides : '', pics: [base(`../assets/story/${cleanStory(battleId)}.webp`), base(`../assets/thumbs/${battleId}.webp`)], gens: gens0 }, play); return; }
    play(); };
  onStory = () => { if (!ready) { if (clips.length) begin(); return; } if (i === 0 && clips[0]?.stage) { i = -1; played = false; play(); } };
  const skP = K1323 ? import('./k1323_senki_data.js').then((m) => { SK = m.SENKI?.[battleId] || null; }).catch(() => {}) : Promise.resolve();
  const i18P = import('./i18n.js').then((m) => { I18 = m; }).catch(() => {});   // 12/23 F62
  Promise.all([people(battleId), skP, i18P]).then(([gs]) => { if (!el.isConnected) return; gens0 = (gs || []).map((g) => ({ name: g.name, house: g.house, src: g.src })); clips = [{ stage: true }, ...gs.map(genClip), ...(K1409 && !(I18 && I18.LANG === 'en') ? k1409Clips(battleId, base) : [])]; if (story) begin(); else waitT = setTimeout(begin, 1500); })
    .catch(() => { clips = [{ stage: true }]; begin(); });
}
