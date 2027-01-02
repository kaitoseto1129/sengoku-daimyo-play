// K1395（kaito 12/23「『戦国立身』出陣前チュートリアル・訓練場の実装」）：出陣の前の訓練場（五段）。
//   稽古場（b_dojo.js の dojo：柵・巻藁・槍立て・射場の小屋・稽古の者・幟）をそのまま借り、本物の操作と斬り合いで一つずつ覚える。
//   第一 移動 → 第二 基本の動き → 第三 剣術（巻藁）→ 第四 実戦（弱い順に三組）→ 第五 最終試験（師範と一対一）→ 修了。
//   今のゲームに無い動き（避け・狙いの固定・溜めの強打）は足さない（「操作は少なく」の決まり）。ある操作だけで組む。
//   済ませた段は覚え、目録からいつでもやり直せる。途中でやめて出陣もできる。?k1395=0 で前の四つの稽古（k1351_tutorial.js）
import { enemyGroup, allyGroup } from './bhelp.js';
import { sfx } from './audio.js';
import { isEn } from './i18n.js';
import { isTouch } from './touch.js';
import { reduceMotion } from './settings.js';

// K1921（aimi 12/31「手ほどきのミッションが、進まない」）：お試しの印（?try=1）を覚えた端末だけ、皆と違う古い五段の訓練場が出ていた。
//   そこは「駆けよ」で Shift と W を一緒に 12m 押し続けないと進まない。手ほどきは皆と同じ四つの一本にし、五段は ?k1395=1 と書いた時だけ
export const K1395 = typeof location !== 'undefined' && /[?&]k1395=1(&|$)/.test(location.search);
// K1551（kaito 12/26「できた、の言葉が大きく出してほしい」）：段を一つ済ませた時の「できた」を画面の真ん中に大きく（高さの二割・約一秒）。?k1551=0 で前の小さい字
export const K1551 = !(typeof location !== 'undefined' && /[?&]k1551=0(&|$)/.test(location.search));
// K1675（kaito 12/27「このミッションの意味がわからない、できたも武将が言いそうな言葉にして、子供っぽい」）：
//   ①構えの段（構え・受け・打ち返し・相手を見て構える）は外す。戦の中は敵に向いていれば前からの斬りを自動で受け、指の端末の戦には守るの丸も無い（kaito 12/17「守るは外そう」）。
//     稽古場も戦と同じ（自動の受け・守るの丸なし・徒歩）。②札と一言を武家の口調に、「できた」は「見事！」（kaito 12/27 1:15）。?k1675=0 で前
export const K1675 = !(typeof location !== 'undefined' && /[?&]k1675=0(&|$)/.test(location.search));
const W = (now, old) => (K1675 ? now : old);
// 12/28（「チュートリアルで人が全く動いていない。敵は絶対動かして、攻撃してきてもいい」）：①稽古の者の突きの型が update の上書きで止まっていたのを動かす。
//   ②相手の出ない課題（移動・打ち込み・巻藁）の間も、敵の足軽と稽古の者が場の中で斬り合い、敵は本人にも打ちかかる（本人の命は半分より減らない）。?k1228ugoku=0 で前
export const UGOKU = !(typeof location !== 'undefined' && /[?&]k1228ugoku=0(&|$)/.test(location.search));
const SKEY = 'risshin_kunren_k1395';
const loadCleared = () => { try { return JSON.parse(localStorage.getItem(SKEY) || '[]'); } catch (e) { return []; } };
const saveCleared = (a) => { try { localStorage.setItem(SKEY, JSON.stringify(a)); } catch (e) { /* 覚えられなくても進む */ } };

const T_ = isTouch;
// 巻藁の場所（b_dojo.js dojoGrounds と同じ並び）
const MAKI = []; for (let i = 0; i < 6; i++) MAKI.push([-24 + (i % 2) * 3, -12 + Math.floor(i / 2) * 6]);

// 段と小さな課題。key＝操作の書き付け（携帯と PC）
const STAGES0 = [
  { name: '移動', tasks: [
    { id: 'walk', say: '歩いてみよ', key: T_ ? '左の丸をなぞる' : 'W A S D' },
    { id: 'run', say: '走ってみよ', key: T_ ? '左の丸を外まで倒す' : 'W と Shift を一緒に押す' },
    { id: 'cam', say: 'ぐるりと見回せ', key: T_ ? '画面の右をなぞる' : 'マウスを動かす' },
    ...(T_ ? [] : [{ id: 'view', say: '視点を替えてみよ', key: 'V（もう一度で戻る）' }]),
    { id: 'pin', say: '光る印まで走れ', key: T_ ? '左の丸' : 'W A S D ＋ Shift', pin: [0, -20] },
  ] },
  { name: '基本の動き', tasks: [
    { id: 'atk', say: '三度、打ってみよ', key: T_ ? '右の「突く」' : '左クリック' },
    { id: 'guard', say: '構えてみよ', key: T_ ? '「構え」を押したまま' : '右クリックを押したまま' },
    { id: 'block', say: '構えたまま、相手の一撃を受けよ', key: T_ ? '「構え」を押したまま' : '右クリックを押したまま', foe: [['ashigaru', 1]], soft: true },
    { id: 'mix', say: '受けたらすぐ打ち返し、相手を倒せ', key: T_ ? '構え → 離して「突く」' : '右で受け → 左で打つ', foe: [['ashigaru', 1]], soft: true },
  ] },
  { name: '剣術', tasks: [
    { id: 'maki', say: '巻藁を三度打て', key: T_ ? '巻藁の前で「突く」' : '巻藁の前で左クリック', pin: 'maki' },
    { id: 'combo', say: '三つ続けて打て（続け打ち）', key: T_ ? '「突く」を間を空けず三度' : '左クリックを間を空けず三度', pin: 'maki' },
    { id: 'suki', say: '打ち終えた後は隙。三つ打ったら、すぐ構えよ', key: T_ ? '三度「突く」→「構え」' : '左を三度 → すぐ右', pin: 'maki' },
    { id: 'watch', say: '相手が振りかぶるのを見て構え、二度受けてから倒せ', key: T_ ? '振りかぶりを見て「構え」' : '振りかぶりを見て右クリック', foe: [['samurai', 1]], soft: true },
  ] },
  { name: '実戦', tasks: [
    { id: 'w1', say: '足軽一人を討て', key: '打つ・構える・離れる', foe: [['ashigaru', 1]], far: true },
    { id: 'w2', say: '足軽二人を討て', key: '囲まれぬよう、下がりながら一人ずつ', foe: [['ashigaru', 2]], far: true },
    { id: 'w3', say: '侍と足軽を討て', key: '侍は受けがうまい。受けてから打て', foe: [['samurai', 1], ['ashigaru', 1]], far: true },
  ] },
  { name: '最終試験', tasks: [
    { id: 'exam', say: '師範と一対一。覚えた技で勝て', key: '構えて受け、隙に打つ', foe: [['samurai', 1, '稽古の師範']], far: true, exam: true },
  ] },
];
const STAGES1 = [
  { name: '移動', tasks: [
    { id: 'walk', say: '歩を進めよ', key: T_ ? '左の丸をなぞる' : 'W A S D' },
    { id: 'run', say: '駆けよ', key: T_ ? '左の丸を外まで倒す' : 'W と Shift を一緒に押す' },
    { id: 'cam', say: '四方を見渡せ', key: T_ ? '画面の右をなぞる' : 'マウスを動かす' },
    ...(T_ ? [] : [{ id: 'view', say: '見る位置を替えよ', key: 'V（もう一度で戻る）' }]),
    { id: 'pin', say: '光る印へ駆けよ', key: T_ ? '左の丸' : 'W A S D ＋ Shift', pin: [0, -20] },
  ] },
  { name: '基本の動き', tasks: [
    { id: 'atk', say: '三度、打ち込め', key: T_ ? '右の「突く」' : '左クリック' },
    { id: 'first', say: '寄せ来る足軽を討て', key: '敵を正面に据えて打て', foe: [['ashigaru', 1]], soft: true },
  ] },
  { name: '剣術', tasks: [
    { id: 'maki', say: '巻藁に三度打ち込め', key: T_ ? '巻藁の前で「突く」' : '巻藁の前で左クリック', pin: 'maki' },
    { id: 'combo', say: '三打、続けて浴びせよ', key: T_ ? '「突く」を間を空けず三度' : '左クリックを間を空けず三度', pin: 'maki' },
  ] },
  { name: '実戦', tasks: [
    { id: 'w1', say: '足軽一人を討て', key: '敵を正面に据えて打て', foe: [['ashigaru', 1]], far: true },
    { id: 'w2', say: '足軽二人を討て', key: '囲まれるな。退きつつ一人ずつ討て', foe: [['ashigaru', 2]], far: true },
    { id: 'w3', say: '侍と足軽を討て', key: '侍は手強い。振りの後を突け', foe: [['samurai', 1], ['ashigaru', 1]], far: true },
  ] },
  { name: '最終試験', tasks: [
    { id: 'exam', say: '師範と立ち合え。技を尽くして勝て', key: '正面に据え、隙を突け', foe: [['samurai', 1, '稽古の師範']], far: true, exam: true },
  ] },
];
export const STAGES = K1675 ? STAGES1 : STAGES0;
const KANJI = ['第一', '第二', '第三', '第四', '第五'];

const CSS = `<style id="k1395-css">
.k95p{position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:60;width:min(380px,46vw);pointer-events:none;color:var(--iro-washi,#f2ead6);font:14px/1.45 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif;text-align:center}
.k95p .bx{background:linear-gradient(rgba(var(--iro-sumi-0-c,13,11,9),0.902),rgba(var(--iro-sumi-0-c,13,11,9),0.769));border:1px solid var(--iro-sumi-5,#6d5a36);border-top:2px solid var(--iro-kin,#b8933f);padding:6px 12px 7px;box-shadow:0 6px 18px #0008}
.k95p .hd{display:flex;align-items:center;justify-content:center;gap:8px;font-size:12px;letter-spacing:.3em;color:var(--iro-kin,#c9a95a)}
.k95p .hd i{display:inline-block;width:9px;height:9px;border:1px solid var(--iro-kin-4,#8a7348);transform:rotate(45deg);margin:0 1px}
.k95p .hd i.on{background:var(--iro-kin,#c9a95a);border-color:var(--iro-kin-2,#e9cf86)}.k95p .hd i.now{background:var(--iro-shu-4,#a8281c);border-color:var(--iro-kin-2,#f0c070)}
.k95p .say{font-size:17px;font-weight:900;letter-spacing:.06em;margin-top:2px;text-shadow:0 1px 4px #000}
.k95p .key{display:inline-block;margin-top:3px;font-size:13px;color:var(--iro-washi,#e6dcc0);border:1px solid rgba(var(--iro-washi-c,242,234,214),0.2);padding:1px 10px;background:rgba(var(--iro-washi-0-c,255,255,255),0.051)}
.k95p .sub{font-size:12px;color:var(--iro-washi-4,#a99a7a);margin-top:2px;letter-spacing:.1em}
.k95p .hp{margin:6px auto 0;width:86%;display:none}.k95p .hp.on{display:block}
.k95p .hp b{display:block;font-size:12px;color:var(--iro-shu-1,#e0b0a0);letter-spacing:.2em;text-align:left}
.k95p .hp s{display:block;height:7px;background:var(--iro-sumi-2,#2a1a14);border:1px solid var(--iro-shu-4,#6a3a2a)}.k95p .hp s u{display:block;height:100%;background:linear-gradient(90deg,var(--iro-shu-4,#7e1d12),var(--iro-shu,#c8402a));transition:width .2s}
.k95p .ok{position:absolute;left:0;right:0;top:100%;margin-top:6px;font-size:22px;font-weight:900;color:var(--iro-kin-2,#f3d68a);letter-spacing:.4em;text-shadow:0 0 14px var(--iro-kin,#c9762a);opacity:0;transition:opacity .3s}
.k95p .ok.on{opacity:1}
.k1551{position:fixed;left:50%;top:48%;transform:translate(-50%,-50%);z-index:62;pointer-events:none;white-space:nowrap;font:900 20vh/1.2 var(--iro-ji,) "Yuji Syuku","Hiragino Mincho ProN","Noto Serif JP",serif;letter-spacing:.08em;text-indent:.08em;color:var(--iro-kin-2,#ffd96a);-webkit-text-stroke:.035em var(--iro-sumi,#1a1206);paint-order:stroke fill;text-shadow:.03em .05em 0 var(--iro-sumi,#1a1206),0 0 .35em #000c;animation:k1551 1s ease both}
@keyframes k1551{0%{opacity:0;transform:translate(-50%,-50%) scale(1.35)}18%{opacity:1;transform:translate(-50%,-50%) scale(1)}78%{opacity:1}100%{opacity:0;transform:translate(-50%,-50%) scale(1)}}
.k1551.still{animation:none}
.k95m{position:fixed;left:50%;top:8px;transform:translateX(calc(min(190px,23vw) + 8px));z-index:61;min-width:58px;min-height:44px;background:rgba(var(--iro-sumi-0-c,13,11,9),0.847);border:1px solid var(--iro-sumi-5,#6d5a36);color:var(--iro-kin-2,#e8d6a6);font:700 13px var(--iro-ji,) "Noto Serif JP",serif;letter-spacing:.2em;cursor:pointer}
html[lang=en].k1444en .k95m{left:calc(12px + env(safe-area-inset-left,0px));top:calc(62px + env(safe-area-inset-top,0px));transform:none}
.k95d{position:fixed;inset:0;z-index:9600;display:flex;align-items:center;justify-content:center;background:radial-gradient(#000a,#000e);color:var(--iro-washi,#f2ead6);font:15px/1.5 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif}
.k95d .pn{width:min(560px,94vw);max-height:94vh;overflow:auto;background:linear-gradient(var(--iro-sumi,#17130e),var(--iro-sumi-0,#0b0907));border:1px solid var(--iro-sumi-5,#6d5a36);border-top:3px solid var(--iro-kin,#b8933f);padding:14px 18px;box-shadow:0 10px 40px #000}
.k95d h2{margin:0 0 8px;text-align:center;font-size:22px;letter-spacing:.45em;color:var(--iro-kin-2,#f3d68a);font-weight:900}
.k95d .row{display:flex;align-items:center;gap:10px;padding:6px 4px;border-bottom:1px solid rgba(var(--iro-washi-0-c,255,255,255),0.078)}
.k95d .row .n{width:46px;color:var(--iro-kin,#c9a95a);letter-spacing:.1em}.k95d .row .t{flex:1;font-weight:700;letter-spacing:.15em}
.k95d .row .st{font-size:12px;color:var(--iro-washi-4,#9a8a6a);min-width:40px}.k95d .row.lock .t{color:var(--iro-kin-4,#776a55)}
.k95d button{min-height:44px;min-width:110px;padding:2px 14px;font:inherit;font-weight:900;letter-spacing:.15em;cursor:pointer;color:var(--iro-washi-0,#fff);background:#0009;border:1px solid var(--iro-kin-4,#8a7350);border-radius:4px}
.k95d button.pri{background:linear-gradient(var(--iro-shu,#b02a1c),var(--iro-shu-5,#5e0e07));border:1px solid var(--iro-kin-2,#f3d68a)}
.k95d .bt{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px}
.k95d table{width:100%;border-collapse:collapse;font-size:14px}.k95d td{padding:5px 6px;border-bottom:1px solid rgba(var(--iro-washi-0-c,255,255,255),0.078)}.k95d td:first-child{color:var(--iro-kin-2,#e6d39a);white-space:nowrap}
.k95d .big{text-align:center;font-size:15px;color:var(--iro-washi-2,#d8c9a4)}
.k95f{position:fixed;inset:0;z-index:9700;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:#000;color:var(--iro-washi,#f2ead6);font-family:var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif;animation:k95in 1.2s ease}
@keyframes k95in{from{background:#0000;opacity:0}to{opacity:1}}
.k95f .fu{font-size:clamp(56px,13vw,120px);font-weight:900;letter-spacing:.2em;color:var(--iro-washi-0,#f4efe2);text-shadow:0 0 2px var(--iro-washi-0,#fff),3px 4px 0 var(--iro-sumi-2,#222);animation:k95brush 1.6s ease both}
@keyframes k95brush{from{clip-path:inset(0 100% 0 0);filter:blur(3px)}to{clip-path:inset(0 0 0 0);filter:none}}
.k95f .seal{width:74px;height:74px;border:4px solid var(--iro-shu,#b3261a);color:var(--iro-shu,#b3261a);display:grid;place-items:center;font-size:20px;font-weight:900;line-height:1.05;text-align:center;transform:rotate(-8deg);opacity:0;animation:k95seal .4s 1.5s ease forwards}
@keyframes k95seal{from{opacity:0;transform:scale(1.8) rotate(-8deg)}to{opacity:1;transform:scale(1) rotate(-8deg)}}
.k95f p{margin:0;font-size:16px;color:var(--iro-washi-2,#cbbd9c);letter-spacing:.2em}
.k95f button{min-height:52px;min-width:200px;font:900 18px var(--iro-ji,) "Noto Serif JP",serif;letter-spacing:.3em;color:var(--iro-washi-0,#fff);background:linear-gradient(var(--iro-shu,#b02a1c),var(--iro-shu-5,#5e0e07));border:2px solid var(--iro-kin-2,#f3d68a);cursor:pointer;opacity:0;animation:k95seal .4s 2s ease forwards}
</style>`;
const css = () => { if (!document.getElementById('k1395-css')) document.head.insertAdjacentHTML('beforeend', CSS
  // K1675：［目録］は左上の［止める］の下へ（真ん中の札の右に置くと、874幅で右上の任務の字に重なる）
  + (K1675 ? '<style>.k95m{left:calc(12px + env(safe-area-inset-left,0px));top:calc(62px + env(safe-area-inset-top,0px));transform:none}</style>' : '')); };

// 稽古場の定義を借りて、訓練場の定義を作る。onDone＝出陣へ（修了・やめる）
// K1904（aimi 12/31「はじめに手ほどき、と中央に示しておいて」）：始まりに中央へ大きく 2.5 秒、その後は上の真ん中に小さく、稽古の間だけ。
//   字は同梱の Yuji Syuku（8 字とも入っているのはこの書体だけ）。?k1904=0 で前
export const K1904 = !(typeof location !== 'undefined' && /[?&]k1904=0(&|$)/.test(location.search));
const CSS1904 = `<style id="k1904-css">@font-face{font-family:"Tehodoki Fude";src:url("assets/fonts/yuji_syuku_load.woff2") format("woff2");font-display:swap}
.k1904{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%);z-index:9501;pointer-events:none;white-space:nowrap;font:400 clamp(40px,13vh,104px)/1.2 "Tehodoki Fude","Hiragino Mincho ProN",serif;color:var(--iro-washi-0,#fff6e0);-webkit-text-stroke:.09em var(--iro-sumi,#1a1206);paint-order:stroke fill;text-shadow:0 0 .3em #000}
.k1904.sm{top:calc(20px + env(safe-area-inset-top,0px));transform:translateX(-50%);font-size:clamp(17px,4.6vh,30px)}</style>`;
export function tehodokiTitle(rt, then) {
  if (!K1904) return rt.after(0.6, then);
  if (!document.getElementById('k1904-css')) document.head.insertAdjacentHTML('beforeend', CSS1904);
  document.querySelector('.k1904')?.remove();
  const el = document.createElement('div'); el.className = 'k1904'; el.textContent = isEn() ? 'First, a tutorial' : 'はじめに手ほどき';
  let shown = false;
  // 戦の時は読み込みの画面の裏でも進むので、読み込みが消えてから出し、題と最初の札はそこから数える
  const watch = setInterval(() => {
    if (window.__game?.battle !== rt || rt.over || rt.ended) { clearInterval(watch); el.remove(); return; }
    if (shown || !(document.getElementById('loading')?.hidden ?? true)) return;
    shown = true; document.body.appendChild(el);
    // v4 1/1：実時間の 2.5 秒は、始まりの重いコマ（箱で 0.8 秒の止まり）の間に過ぎて、大きい字が 0〜2 コマしか描かれなかった。
    //   描けたコマの時間だけを数える（一コマは 0.25 秒まで）。輪は題の間の約 3 秒だけ。?v4tt=0 で前
    if (/[?&]v4tt=0(&|$)/.test(location.search)) {
      setTimeout(() => el.classList.add('sm'), 2500);   // 実時間で数える（戦の時は重い端末で遅く進む）
      setTimeout(() => { if (window.__game?.battle === rt && !rt.over) rt.after(0, then); }, 2700);
      return;
    }
    let acc = 0, last = 0, sm = false;
    const lp = (t) => {
      if (!el.isConnected) return;
      if (last) acc += Math.min(250, t - last);
      last = t;
      if (!sm && acc >= 2500) { sm = true; el.classList.add('sm'); }
      if (acc >= 2700) { if (window.__game?.battle === rt && !rt.over) rt.after(0, then); return; }
      requestAnimationFrame(lp);
    };
    requestAnimationFrame(lp);
  }, 100);
}

export function kunrenDef(dojo, onDone, markDone) {
  const def = {
    ...dojo,
    k1351: true,
    k1395: true,
    k1675: K1675,
    ...(K1675 ? { noHorse: true } : {}),   // 稽古は徒歩（馬の上で構え・巻藁を教えない）
    k1351go: onDone,
    missionHeading: () => '',
    date: () => '清洲城　武者稽古の場',
    setup(rt) {
      dojo.setup.call(this, rt);   // 柵・巻藁・槍立て・射場の小屋・稽古の者・幟（敵は出さない：next は空）
      const F = rt.flags;
      F.kills = 0; F.k95 = { s: 0, t: -1, marks: {}, cleared: loadCleared(), g: null, strikes: [], lastBlock: -9, blocks0: 0, chainEndT: -9 };
      const P = rt.player;
      if (P.canRide && P.mounted) P.toggleMount();
      rt.tutMark = (id) => { const m = F.k95.marks; m[id] = (m[id] || 0) + 1; };
      // 打つたびに数え、前の巻藁に当たったかを見る（巻藁は形だけの物なので、ここで当たりを決める）
      const strike = P.strike.bind(P);
      P.strike = (kind, third, ...rest) => { onStrike(rt, kind); return strike(kind, third, ...rest); };
      css(); panel(rt);
      const watch = setInterval(() => { if (window.__game?.battle !== rt || rt.over) { clearInterval(watch); clearUi(); } }, 1000);
      const start = F.k95.cleared.length >= STAGES.length ? 0 : Math.min(STAGES.length - 1, F.k95.cleared.length);
      tehodokiTitle(rt, () => intro(rt, start));
    },
    next() { /* 押し寄せる陣は出さない */ },
    update(rt, dt) {
      const F = rt.flags, K = F.k95, P = rt.player, u = P.u; if (!K) return;
      if (UGOKU) { dojo.drillTick(rt); sparTick(rt); }
      if (K.due) { const d = K.due; if (rt.t >= d.at) { K.due = null; d.fn(); } }
      const tk = cur(K);
      // 試験のほかは倒れない。試験は二割を切ったら一本取られた
      if (!tk?.exam && u.hp < u.maxHp * 0.5) u.hp = u.maxHp * 0.5;
      if (tk?.exam && !K.wait && u.hp < u.maxHp * 0.2) { u.hp = u.maxHp; K.wait = true; lose(rt); return; }
      foeBar(K);
      if (!tk || K.wait) return;
      const m = K.marks;
      // 移動の量（走りは別に）
      const mv = Math.hypot(u.pos.x - (K.px ?? u.pos.x), u.pos.z - (K.pz ?? u.pos.z)); K.px = u.pos.x; K.pz = u.pos.z;
      if (mv < 2) { if (P.running) K.runD = (K.runD || 0) + mv; else K.walkD = (K.walkD || 0) + mv; }
      const yaw = (P.yaw || 0) + (P.camYawOff || 0); if (K.yaw0 != null) { let d = yaw - K.yaw0; d = Math.atan2(Math.sin(d), Math.cos(d)); K.turn = (K.turn || 0) + Math.abs(d); } K.yaw0 = yaw;
      const view = P.viewNow?.(); if (K.view0 == null) K.view0 = view; if (view !== K.view0) K.viewN = (K.viewN || 0) + 1, K.view0 = view;
      const blocks = rt.stats.blocks || 0; if (blocks > K.bl) { K.lastBlock = rt.t; K.blockN = (K.blockN || 0) + (blocks - K.bl); } K.bl = blocks;
      let done = false;
      switch (tk.id) {
        case 'walk': done = (K.walkD || 0) > 6; break;
        case 'run': done = (K.runD || 0) > 12 || (K.runD || 0) + (K.walkD || 0) > 16; break;   // K1921：走れなくても、進めば次へ
        case 'cam': done = (K.turn || 0) > Math.PI * 1.2; break;
        case 'view': done = (K.viewN || 0) >= 1; break;
        case 'pin': done = Math.hypot(u.pos.x - K.pin.x, u.pos.z - K.pin.z) < 3.4; break;
        case 'atk': done = K.strikeN >= 3; break;
        case 'guard': done = (m.guard || 0) >= 1 && P.guardT > 1; break;
        case 'block': done = (K.blockN || 0) >= 1; break;
        case 'mix': if (K.hitAfterBlock && groupDone(K)) done = true; break;
        case 'maki': done = K.makiN >= 3; break;
        case 'combo': done = K.chainBest >= 3; break;
        case 'suki': done = K.sukiOk; if (!done && K.chainEndT > 0 && P.guard && rt.t - K.chainEndT < 0.9) K.sukiOk = done = true; break;
        case 'watch': done = (K.blockN || 0) >= 2 && groupDone(K); break;
        default: if (tk.foe) done = groupDone(K);
      }
      // 受けの課題で相手が先に倒れた時は、もう一人
      if (!done && tk.foe && tk.soft && groupDone(K)) spawn(rt, tk);
      if (done) { K.wait = true; try { sfx('merit', 0.6); } catch (e) { /* 音は無くても進む */ } nextTask(rt); }
    },
    onKill(rt, v, k) { if (k?.isPlayer) rt.flags.kills++; v.okeDefeatUntil = rt.t + .7; },
    missionPin(rt) {
      const K = rt.flags.k95, tk = cur(K); if (!tk) return null;
      if (K.pin) return K.pin;
      const u = K.g?.units?.find((x) => x?.alive && !x.dying && !x.downed);
      if (!u) return null;
      const pin = K.ep || (K.ep = { x: 0, z: 0, r: 5, enemy: true, unit: null }); pin.x = u.pos.x; pin.z = u.pos.z; pin.unit = u; return pin;
    },
    missionSignTarget(rt) { const pin = this.missionPin(rt); return pin?.unit || null; },
  };
  return def;

  // 次の課題へは、戦の時計で少し待ってから（rt.after は段取りの間に止まる事があるので自前で持つ）
  function later(rt, sec, fn) { rt.flags.k95.due = { at: rt.t + sec, fn }; }
  function cur(K) { return K && K.t >= 0 ? STAGES[K.s]?.tasks[K.t] : null; }
  function groupDone(K) { return !K.g || !(K.g.units || []).some((x) => x?.alive && !x.dying && !x.downed && !x.gone); }
  function onStrike(rt, kind) {
    const K = rt.flags.k95; if (!K) return;
    const P = rt.player, u = P.u, t = rt.t;
    K.strikeN = (K.strikeN || 0) + 1;
    if (K.g && (K.lastBlock > t - 1.6)) { const e = K.g.units?.find((x) => x?.alive && Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z) < 3.4); if (e) K.hitAfterBlock = true; }
    // 前の巻藁（2.9m 内・前の半分）
    const h = u.heading ?? P.yaw ?? 0, fx = Math.sin(h), fz = Math.cos(h);
    let hit = null;
    for (const [x, z] of MAKI) { const dx = x - u.pos.x, dz = z - u.pos.z, d = Math.hypot(dx, dz); if (d < 2.9 && (dx * fx + dz * fz) / (d || 1) > 0.2) { hit = [x, z]; break; } }
    if (!hit) { K.chain = 0; return; }
    K.makiN = (K.makiN || 0) + 1;
    try { rt.army.burst(hit[0], (rt.world.heightAt(hit[0], hit[1]) || 0) + 1.2, hit[1], 6, 'dust', -fx, -fz, 0, true); } catch (e) { /* 埃は無くても進む */ }
    try { sfx('wood', 0.8); } catch (e) { /* 音は無くても進む */ }
    K.chain = t - (K.lastMakiT ?? -9) < 1.1 ? (K.chain || 1) + 1 : 1; K.lastMakiT = t;
    K.chainBest = Math.max(K.chainBest || 0, K.chain);
    if (K.chain >= 3) K.chainEndT = t + 0.35;   // 三つ目の振りが終わる頃から構えを見る
  }
  function spawn(rt, tk) {
    const K = rt.flags.k95, P = rt.player, a = (P.yaw || 0) + (P.camYawOff || 0), d = tk.far ? 16 : 7;
    let x = P.u.pos.x + Math.sin(a) * d, z = P.u.pos.z + Math.cos(a) * d; const e = Math.hypot(x, z); if (e > 30) { x *= 30 / e; z *= 30 / e; }
    const list = tk.foe.map(([type, n, name]) => ({ type, n, ...(name ? { o: { name } } : {}) }));
    K.g = enemyGroup(rt, { faction: 'saito', fixed: true, noGuard: true, anchor: { x, z }, facing: a + Math.PI, order: 'attack', seekRange: 90, noRout: true, width: 3 }, list);
    if (tk.soft) for (const u of K.g.units || []) { u.cd = Math.max(u.cd || 0, 1.2); u.k95soft = true; }
    // 試験の師範：侍に名を付け、命を二倍半に（武将にすると旗本が十四人付いて一対一にならない）
    if (tk.exam) for (const u of K.g.units || []) { u.maxHp = (u.maxHp || 30) * 2.5; u.hp = u.maxHp; }
  }
  // 場の中の斬り合い：敵の足軽三人と稽古の者二人。敵が尽きたら三秒で次の三人。相手の出る課題の間は退かせる（一対一・人数の約束を守る）
  function sparTick(rt) {
    const K = rt.flags.k95, tk = cur(K), S = K.spar || (K.spar = { foe: null, ally: null, at: 0 });
    const live = (g) => (g?.units || []).some((x) => x?.alive && !x.dying && !x.downed && !x.gone);
    if (tk?.foe) { if (S.foe) { dropGroup(rt, S.foe); dropGroup(rt, S.ally); S.foe = S.ally = null; } return; }
    if (live(S.foe)) { S.at = rt.t + 3; return; }
    if (!tk || K.wait || rt.t < S.at) return;
    const p = rt.player.u.pos, a = (rt.player.yaw || 0) + (rt.player.camYawOff || 0) + 0.45;
    let x = p.x + Math.sin(a) * 14, z = p.z + Math.cos(a) * 14; const e = Math.hypot(x, z); if (e > 28) { x *= 28 / e; z *= 28 / e; }
    S.foe = enemyGroup(rt, { faction: 'saito', fixed: true, noGuard: true, anchor: { x, z }, facing: a + Math.PI, order: 'attack', seekRange: 90, noRout: true, width: 3 }, [{ type: 'ashigaru', n: 3 }]);
    for (const u of S.foe.units || []) u.cd = Math.max(u.cd || 0, 1.2);
    if (!live(S.ally)) S.ally = allyGroup(rt, { name: '稽古の者', fixed: true, anchor: { x: x + Math.cos(a) * 5, z: z - Math.sin(a) * 5 }, facing: a, order: 'attack', seekRange: 40, noRout: true, width: 2 }, [{ type: 'ashigaru', n: 2, o: { flag: null } }]);
  }
  function dropGroup(rt, g) { for (const u of g?.units || []) if (u?.alive) try { rt.army.despawn(u); } catch (e) { /* 消せなくても次へ */ } }
  function clearFoes(rt) { const K = rt.flags.k95; for (const u of K.g?.units || []) if (u?.alive) try { rt.army.kill(u, null); } catch (e) { /* 倒せなくても次へ */ } K.g = null; }
  function setTask(rt, s, t) {
    const K = rt.flags.k95, P = rt.player, tk = STAGES[s].tasks[t];
    K.s = s; K.t = t; K.wait = false; K.pin = null; K.walkD = K.runD = K.turn = 0; K.viewN = 0; K.strikeN = 0; K.makiN = 0; K.chain = 0; K.chainBest = 0; K.sukiOk = false; K.chainEndT = -9; K.blockN = 0; K.hitAfterBlock = false; K.marks = {}; K.bl = rt.stats.blocks || 0;
    if (tk.pin === 'maki') { const [x, z] = MAKI[1]; K.pin = { x: x + 2.2, z, r: 2, enemy: false, unit: null }; }
    else if (tk.pin) K.pin = { x: tk.pin[0], z: tk.pin[1], r: 3, enemy: false, unit: null };
    if (tk.foe) { clearFoes(rt); spawn(rt, tk); } else if (!tk.pin || tk.pin !== 'maki') clearFoes(rt);
    rt.obj('dojo', tk.say, 'main');
    panel(rt);
  }
  function nextTask(rt) {
    const K = rt.flags.k95, st = STAGES[K.s];
    okFlash();
    if (K.t + 1 < st.tasks.length) { later(rt, 1.1, () => setTask(rt, K.s, K.t + 1)); return; }
    if (!K.cleared.includes(K.s)) { K.cleared.push(K.s); saveCleared(K.cleared); }
    clearFoes(rt);
    later(rt, 1.2, () => (K.s === STAGES.length - 1 ? finale(rt) : stageCard(rt)));
  }
  // 段の始めの札（止めて、この段で覚える事を並べる）
  function intro(rt, s) {
    const K = rt.flags.k95; K.wait = true; K.s = s; K.t = -1; panel(rt);
    const st = STAGES[s];
    dialog(rt, `<h2>${KANJI[s]}　${st.name}</h2><table>${st.tasks.map((t) => `<tr><td>${t.say}</td><td>${t.key}</td></tr>`).join('')}</table><div class="bt"><button class="pri" data-a="go">${W('参る', '始める')}</button><button data-a="menu">目録</button></div>`, (a) => {
      if (a === 'go') setTask(rt, s, 0); else menu(rt);
    });
  }
  function stageCard(rt) {
    const K = rt.flags.k95, s = K.s;
    dialog(rt, `<h2>${KANJI[s]}　${STAGES[s].name}　修了</h2><p class="big">${W('天晴れ', '見事')}。次は「${STAGES[s + 1].name}」</p><div class="bt"><button class="pri" data-a="n">${W('次へ進む', '次の訓練へ')}</button><button data-a="r">${W('いま一度', 'もう一度')}</button><button data-a="menu">目録</button></div>`, (a) => {
      if (a === 'n') intro(rt, s + 1); else if (a === 'r') intro(rt, s); else menu(rt);
    });
  }
  function lose(rt) {
    clearFoes(rt);
    dialog(rt, `<h2>一本取られた</h2><p class="big">${W('敵を正面に据え、振りの後を突け。', '構えて受け、相手の振りの後に打て。')}</p><div class="bt"><button class="pri" data-a="r">${W('いま一度挑む', 'もう一度挑む')}</button><button data-a="menu">目録</button></div>`, (a) => { if (a === 'r') setTask(rt, STAGES.length - 1, 0); else menu(rt); });
  }
  // 目録：段の一覧（済ませた段はやり直せる）・操作の一覧・やめて出陣
  function menu(rt) {
    const K = rt.flags.k95, open = (s) => s === 0 || K.cleared.includes(s) || K.cleared.includes(s - 1);
    const rows = STAGES.map((st, s) => `<div class="row${open(s) ? '' : ' lock'}"><span class="n">${KANJI[s]}</span><span class="t">${st.name}</span><span class="st">${K.cleared.includes(s) ? '済' : s === K.s ? '途中' : ''}</span>${open(s) ? `<button data-a="s${s}">${K.cleared.includes(s) ? W('いま一度', 'もう一度') : W('参る', '始める')}</button>` : '<span class="st">🔒</span>'}</div>`).join('');
    dialog(rt, `<h2>${W('稽古', '訓練')}の目録</h2>${rows}<div class="bt">${K.t >= 0 && !K.wait ? '<button class="pri" data-a="back">続ける</button>' : ''}<button data-a="keys">操作の一覧</button><button data-a="quit">${rt.def?.k1229t ? 'やめてホームへ進む' : 'やめて出陣'}</button></div>`, (a) => {
      if (a === 'back') return;
      if (a === 'keys') return keys(rt);
      if (a === 'quit') { markDone?.(); leave(rt); return; }
      intro(rt, +a.slice(1));
    });
  }
  function keys(rt) {
    const L = T_ ? [['歩く・走る', '左の丸をなぞる（外まで倒すと走る）'], ['見回す', '画面の右をなぞる'], ['打つ', '右の「突く」（続けて押すと続け打ち）'], ...(K1675 ? [] : [['構えて受ける', '「構え」を押したまま']]), ['止める', '左上の「止める」']]
      : [['歩く', 'W A S D'], ['走る', 'Shift を押しながら'], ['見回す', 'マウス'], ['視点を替える', 'V'], ['打つ', '左クリック（間を空けず押すと続け打ち）'], ['構えて受ける', '右クリックを押したまま'], ['止める', 'Esc']];
    dialog(rt, `<h2>操作の一覧</h2><table>${L.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table><div class="bt"><button class="pri" data-a="m">目録へ戻る</button></div>`, () => menu(rt));
  }
  function finale(rt) {
    markDone?.();
    const G = rt.game; G.paused = true;
    const el = document.createElement('div'); el.className = 'k95f'; el.setAttribute('role', 'dialog');
    el.innerHTML = `<div class="fu">修了</div><div class="seal">免許<br>皆伝</div><p>${W('稽古、すべて成し遂げた。いざ、出陣！', '訓練をすべて終えた。いざ、出陣。')}</p><button type="button">${rt.def?.k1229t ? 'ホームへ進む' : '出陣する'}</button>`;
    document.body.appendChild(el);
    try { sfx('merit', 1); } catch (e) { /* 音は無くても進む */ }
    el.querySelector('button').onclick = () => { el.remove(); G.paused = false; leave(rt); };
  }
  function leave(rt) { clearUi(); rt.ended = true; rt.over = true; rt.game.endBattle(rt); }   // 出陣へは main.js が k1351go（＝onDone）で進める
  function dialog(rt, html, on) {
    const G = rt.game; G.paused = true; css();
    document.querySelector('.k95d')?.remove();
    const el = document.createElement('div'); el.className = 'k95d'; el.setAttribute('role', 'dialog');
    el.innerHTML = `<div class="pn">${html}</div>`;
    document.body.appendChild(el);
    el.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b) return; el.remove(); G.paused = false; on(b.dataset.a); };
  }
  function panel(rt) {
    const K = rt.flags.k95; let el = document.querySelector('.k95p');
    if (!el) {
      el = document.createElement('div'); el.className = 'k95p'; el.innerHTML = '<div class="bx"><div class="hd"></div><div class="say"></div><div class="key"></div><div class="sub"></div><div class="hp"><b></b><s><u></u></s></div></div><div class="ok">' + W('見事！', 'できた') + '</div>'; document.body.appendChild(el);
      const mb = document.createElement('button'); mb.className = 'k95m'; mb.type = 'button'; mb.textContent = '目録'; mb.onclick = () => menu(rt); document.body.appendChild(mb);
    }
    const st = STAGES[K.s], tk = cur(K);
    el.querySelector('.hd').innerHTML = `${STAGES.map((_, s) => `<i class="${K.cleared.includes(s) ? 'on' : ''}${s === K.s ? ' now' : ''}"></i>`).join('')}<span>${KANJI[K.s]}　${st.name}</span>`;
    el.querySelector('.say').textContent = tk ? tk.say : '';
    el.querySelector('.key').textContent = tk ? tk.key : '';
    el.querySelector('.key').style.display = tk ? '' : 'none';
    el.querySelector('.sub').textContent = tk ? `${K.t + 1} / ${st.tasks.length}` : '';
  }
  function foeBar(K) {
    const el = document.querySelector('.k95p .hp'); if (!el) return;
    const u = K.g?.units?.find((x) => x?.alive && !x.dying);
    el.classList.toggle('on', !!u);
    if (!u) return;
    el.querySelector('b').textContent = u.name || ({ ashigaru: '足軽', samurai: '侍', busho: '武将' }[u.type] || '敵');
    el.querySelector('u').style.width = `${Math.max(0, Math.min(100, (u.hp / (u.maxHp || 1)) * 100)).toFixed(0)}%`;
  }
  function okFlash() { const o = document.querySelector('.k95p .ok'); if (!o) return;
    if (K1551) {
      document.querySelector('.k1551')?.remove();
      const b = document.createElement('div'); b.className = reduceMotion() ? 'k1551 still' : 'k1551'; b.setAttribute('role', 'status'); b.textContent = W('見事！', 'できた');
      document.body.appendChild(b); setTimeout(() => b.remove(), 1000); return;
    } o.classList.add('on'); setTimeout(() => o.classList.remove('on'), 900); }
  function clearUi() { document.querySelector('.k95p')?.remove(); document.querySelector('.k95m')?.remove(); document.querySelector('.k95d')?.remove(); document.querySelector('.k1551')?.remove(); }
}
