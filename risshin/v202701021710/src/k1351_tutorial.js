// K1351（kaito 12/23「チュートリアルは、最初は数人の敵しかいない状況で焦らず、操作を練習できるように。一個一個動作は止めながら確認できるように」
//   「本物の戦いの画面で教える」「出陣の心得も示した上で、練習するボタンを押してチュートリアルが始まる感じに」）
//   初めての出陣の前に「出陣の心得」の三枚の絵（走る・突く・ピンへ行く）→［練習する］で稽古場（本物の戦の画面）へ。
//   一つの動きごとに戦を止め、使う丸だけを明るく抜いて指の絵で示す→［やってみる］→できたら止めて「できた」→［次へ］。
//   最後に三人だけの敵を倒すと［出陣する］で本来の出陣へ。とばしても出陣できる。一度済ませた（とばした）人には出さない。?k1351=0 で前
import { SHUIN, shuin } from './shuin.js';
import { enemyGroup } from './bhelp.js';
import { K1395, K1551, K1675, kunrenDef, tehodokiTitle } from './k1395_kunren.js';
import { sfx } from './audio.js';
import { isEn, addEn } from './i18n.js';
import { dispName, setDispName, myId } from './net_invite.js';
import { usesTouchControls } from './touch.js';

// K1503（kaito 12/25「チュートリアル、実際にゲームアプリに出せて欲しい」）：?try=1 の裏から表へ。初めて遊ぶ人は稲生の前に通り、ホームの［手ほどき］でいつでも遊べる。?k1503=0 で前
const W = (now, old) => (K1675 ? now : old);   // K1675：札と一言を武家の口調に（?k1675=0 で前）
export const K1503 = typeof location !== 'undefined' && !/[?&](k1503|k1351)=0(&|$)/.test(location.search);
export const K1351 = K1503 || !(typeof location !== 'undefined' && (globalThis.__k71off ? globalThis.__k71off('k1351') : /[?&]k1351=0/.test(location.search)));
const KEY = 'risshin_tut_k1351';
export const tutDone = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } };
const markDone = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* 覚えられなくても進む */ } };
// 指の絵は描いて作る（外の絵は使わない）：握りこぶしから人差し指・太い黒線・指先に黄の線
export const HAND = 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20150%22%3E%3Cg%20stroke%3D%22%23111%22%20stroke-width%3D%227%22%20stroke-linejoin%3D%22round%22%20fill%3D%22%23f8dcc2%22%3E%3Cpath%20d%3D%22M30%2012c0-9%2015-9%2015%200v58h-15z%22/%3E%3Cpath%20d%3D%22M24%2066c-4-10%208-16%2016-12%206-8%2018-6%2022%202%208-6%2020-2%2022%208%2010-2%2018%206%2016%2016l-4%2030c-2%2016-14%2026-30%2026H50c-16%200-26-12-28-26z%22/%3E%3Cpath%20d%3D%22M40%2058v20M62%2058v18M84%2066v14%22%20fill%3D%22none%22/%3E%3C/g%3E%3Cg%20stroke%3D%22%23111%22%20stroke-width%3D%225%22%20fill%3D%22%23ffe600%22%3E%3Cpath%20d%3D%22M8%208l12%2010-4%204L4%2014z%22/%3E%3Cpath%20d%3D%22M22%200l4%2014-6%201-3-14z%22/%3E%3C/g%3E%3C/svg%3E';

const CSS = `<style id="k1351-css">
.k51{position:fixed;inset:0;z-index:9500;color:var(--iro-washi,#f1e6c8);font:15px/1.5 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif}
.k51.kk{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;background:linear-gradient(#000b,#000d),url(assets/story/okehazama.webp) center/cover;padding:10px}
.k51 h2{margin:0;font-size:24px;letter-spacing:.32em;color:var(--iro-kin-2,#f3d68a);font-weight:900;text-shadow:0 0 16px rgba(var(--iro-kin-c,201,118,42),0.6)}
.k51 .cards{display:flex;gap:12px;justify-content:center;width:min(820px,100%)}
.k51 .cd{flex:1;max-width:250px;background:linear-gradient(var(--iro-sumi-2,#241a10),var(--iro-sumi-0,#0d0905));border:1px solid var(--iro-kin,#c9a24a);border-radius:8px;overflow:hidden;text-align:center;padding-bottom:8px}
.k51 .cd .pic{position:relative;height:120px;background:var(--iro-sumi,#14100a);display:grid;place-items:center}
.k51 .cd h3{margin:6px 0 0;font-size:20px;letter-spacing:.2em;color:var(--iro-kin-1,#ffe08a)}
.k51 .cd p{margin:2px 6px 0;font-size:13px;color:var(--iro-washi-2,#d8c9a4)}
.k51 .bt{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.k51 button{min-height:48px;min-width:170px;padding:4px 18px;border-radius:6px;font:inherit;font-weight:900;letter-spacing:.15em;cursor:pointer;color:var(--iro-washi-0,#fff)}
.k51 .pri{background:linear-gradient(var(--iro-shu,#c8301f),var(--iro-shu-5,#6e0f08));border:2px solid var(--iro-kin-2,#f3d68a);box-shadow:0 4px 14px #000,0 0 16px rgba(var(--iro-shu-c,200,48,31),0.4)}
.k51 .sec{background:#0009;border:1px solid var(--iro-kin-4,#8a7350);font-weight:700;letter-spacing:.05em}
.k51 .ring{position:absolute;width:62px;height:62px;border-radius:50%;border:3px dashed rgba(var(--iro-washi-3-c,205,185,138),0.533)}
.k51 .knob{position:absolute;width:30px;height:30px;border-radius:50%;background:var(--iro-washi,#f1e6c8)}
.k51 .spear{position:absolute;width:58px;height:58px;border-radius:50%;border:3px solid var(--iro-kin,#c9a24a);display:grid;place-items:center;font-size:12px;color:var(--iro-washi,#f1e6c8);background:#000a}
.k51 .pin{position:absolute;width:26px;height:36px;background:var(--iro-kin-2,#ffd77a);clip-path:path('M13 0C5 0 0 6 0 13c0 9 13 23 13 23s13-14 13-23C26 6 21 0 13 0z')}
.k51 .fg{position:absolute;width:52px;height:auto;filter:drop-shadow(0 3px 4px #000);pointer-events:none}
.k51.st{background:none}
.k51 .hole{position:fixed;border-radius:50%;box-shadow:0 0 0 3000px rgba(0,0,0,.66),0 0 0 4px var(--iro-kin-2,#ffd77a),0 0 30px var(--iro-kin-2,#ffd77a);pointer-events:none}
.k51 .msg{position:fixed;left:50%;top:26%;transform:translateX(-50%);text-align:center;width:min(520px,80vw)}
.k51 .msg b{display:block;font-size:24px;font-weight:900;color:var(--iro-washi-0,#fff);text-shadow:0 2px 8px #000,0 0 2px #000;margin-bottom:12px}
.k51 .steps{position:fixed;left:50%;top:10px;transform:translateX(-50%);display:flex;gap:8px}
.k51 .steps i{width:34px;height:6px;border-radius:3px;background:rgba(var(--iro-washi-0-c,255,255,255),0.267)}.k51 .steps i.on{background:var(--iro-kin-2,#ffd77a)}
.k51 .ok{font-size:64px;line-height:1;color:var(--iro-moegi-2,#7adf6a);text-shadow:0 0 20px var(--iro-moegi,#3a9a2a);margin-bottom:6px}
.k51 .msg b.k1551b{font:900 20vh/1.2 var(--iro-ji,) "Yuji Syuku","Hiragino Mincho ProN","Noto Serif JP",serif;white-space:nowrap;color:var(--iro-kin-2,#ffd96a);-webkit-text-stroke:.035em var(--iro-sumi,#1a1206);paint-order:stroke fill;text-shadow:.03em .05em 0 var(--iro-sumi,#1a1206),0 0 .35em #000c}
.k51 .msg small.jp89d{display:block;margin:-8px 0 12px;font-size:18px;font-weight:700;line-height:1.3;color:var(--iro-washi-0,#fff);text-shadow:0 2px 8px #000,0 0 2px #000}
.k51 .skip{position:fixed;left:12px;top:58px;min-width:0;min-height:44px;font-size:13px;letter-spacing:0}
.k51 .nm{display:flex;flex-direction:column;align-items:center;gap:10px;width:min(460px,92vw)}.k51 .nm p{margin:0;color:var(--iro-washi,#e8dcc0);font-size:15px}.k51 .nm input{width:100%;box-sizing:border-box;min-height:58px;border-radius:8px;border:2px solid var(--iro-kin,#c9a95a);background:rgba(var(--iro-sumi-0-c,15,13,10),0.8);color:var(--iro-washi-0,#fff);font:900 26px var(--iro-ji,) system-ui,sans-serif;text-align:center;letter-spacing:.12em}.k51 .nm input::placeholder{color:var(--iro-washi-5,#8a7d66);font-size:18px;letter-spacing:.05em}
${/[?&]k1860=0(&|$)/.test(globalThis.location?.search || '') ? '' : '@media (min-width:1100px) and (min-height:650px) and (not (pointer:coarse)){.k51 .fg{display:none}.k51 .cd{max-width:300px}.k51 .cd h3{font-size:26px}.k51 .cd p{font-size:18px}.k51.kk .pri,.k51.kk .sec,.k51.st .skip,.k51.st .pri{font-size:18px!important}}'}
@media (max-height:430px){.k51 .nm input{min-height:50px;font-size:22px}.k51 .cd .pic{height:96px}.k51 h2{font-size:20px}}
</style>`;
// K1862（aimi 12/30「文字が多すぎて見づらい・シンプルに」）：手ほどきは、その段で使う釦だけを出す。走る・印の段＝左の丸だけ／突くの段から＝突く／仕上げの段＝左上の五つも。
//   指図・持替・槍へ・守る・武器の四つは手ほどきで使わないので出さない（場所は取ったまま隠す＝並びは動かない）。html の data-k1862 一か所。?k1862t=0 で前
// K1865（aimi 12/30「守るボタン、たたかうボタン消して、機能してない」）：手ほどきにも戦と同じ印（k1675）を渡す。?k1865=0 で前
export const K1865 = !(typeof location !== 'undefined' && /[?&]k1865=0(&|$)/.test(location.search));
export const K1862T = !(typeof location !== 'undefined' && /[?&]k1862t=0(&|$)/.test(location.search));
const CSS62 = `<style id="k1862t-css">
html[data-k1862] [data-weapon],html[data-k1862] #tc [data-b]:not([data-b="atk"]),html[data-k1862="run"] body #tc#tc [data-b="atk"],
html[data-k1862]:not([data-k1862="fight"]) :is(#tc-pause,#tc-view,#tc-sound,#tc-aud,#tc-home,#tc-set,#side-ctl){visibility:hidden!important;pointer-events:none!important}
html[data-k1862]:not([data-k1862="fight"]) .k51 .skip{top:calc(8px + env(safe-area-inset-top,0px))}
</style>`;
const dan = (id) => { const h = document.documentElement; if (!K1862T || !id) delete h.dataset.k1862; else h.dataset.k1862 = id; };
const K1886T = !/[?&]k1886t=0(&|$)/.test(globalThis.location?.search || '');
// K1886：説明の札の間は戦を止めるので #tc が隠れ、光らせた丸の中が空だった（左の丸・「突く」とも）。その段の説明の札の間だけ出し直す。
//   左の丸は平時の薄さ .18 も「駆ける」の段では濃くする
const CSSM = '<style id="k1886-tm">html.touch:is([data-k1862="run"],[data-k1862="atk"]):has(.k51.st [data-a="t"]) #tc#tc{display:block !important;visibility:visible !important}'
  + 'html.touch[data-k1862="run"]:has(.k51.st [data-a="t"]) #tc#tc #tc-stick{display:block !important}html.touch[data-k1862="atk"]:has(.k51.st [data-a="t"]) #tc#tc [data-b="atk"]{display:flex !important}'
  + 'html.touch[data-k1862="run"] #tc .stick.idle{opacity:.95 !important}.k51 .spear.spear{font-size:18px}</style>';
const css = () => { if (!document.getElementById('k1351-css')) document.head.insertAdjacentHTML('beforeend', CSS + (K1862T ? CSS62 : '') + (K1886T ? CSSM : '')); };
// K1886：端の近くで先へ出すと、半径の内へ引き戻されて本人の脇に敵や印が出た。向きを回して、同じ隔たりを保つ
function aim(p, d, R) {
  const a = p.yaw + (p.camYawOff || 0), at = (b) => ({ x: p.u.pos.x + Math.sin(b) * d, z: p.u.pos.z + Math.cos(b) * d, a: b });
  if (!K1886T) { const q = at(a), e = Math.hypot(q.x, q.z); if (e > R) { q.x *= R / e; q.z *= R / e; } return q; }
  let q = null;
  for (const k of [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4]) { const t = at(a + k); if (Math.hypot(t.x, t.z) <= R) { q = t; break; } }
  q = q || at(Math.atan2(-p.u.pos.x, -p.u.pos.z));
  if (q.a !== a) { p.yaw = q.a; p.camYawOff = 0; p.u.heading = q.a; }   // 回して出した敵・印が画面に映るように、目と体も向ける
  return q;
}

// K1378（kaito 12/23「出陣前に名前を設定する画面を設けたい」）：初めての出陣の前に名を決める（決めた名は友の部屋の席などに出る。ID は変えない）。一度出したら二度は出さない
const NKEY = 'risshin_name_asked';
export const needName = () => { try { return !dispName() && localStorage.getItem(NKEY) !== '1'; } catch (e) { return false; } };
export function nameScreen(onDone) {
  css();
  const el = document.createElement('div'); el.className = 'k51 kk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'k78h');
  el.innerHTML = `<div class="nm"><h2 id="k78h">名を名乗れ</h2><p>戦や友の部屋で呼ばれる名（八文字まで）</p>
    <input id="k78n" maxlength="8" placeholder="例：弥五郎" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="自分の名前">
    <div class="bt"><button type="button" class="pri" data-a="ok">この名で出陣</button><button type="button" class="sec" data-a="later">あとで決める</button></div></div>`;
  document.body.appendChild(el);
  const inp = el.querySelector('#k78n'), ok = el.querySelector('[data-a=ok]');
  const upd = () => { ok.disabled = !inp.value.trim(); ok.style.opacity = ok.disabled ? 0.5 : 1; }; upd();
  const done = (save) => { if (save) { if (!setDispName(inp.value)) return; } try { localStorage.setItem(NKEY, '1'); } catch (e) { /* 覚えられない */ } sfx?.('ui'); el.remove(); onDone(); };
  inp.addEventListener('input', upd);
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && inp.value.trim()) { e.preventDefault(); done(true); } });
  ok.onclick = () => done(true);
  el.querySelector('[data-a=later]').onclick = () => done(false);
  setTimeout(() => inp.focus(), 50);
  return el;
}

// パソコンの絵：四つの鍵（W A S D）と、左の釦が光るねずみ
const K51K = (t, x, y) => `<span style="position:absolute;left:calc(50% + ${x}px);top:${y}px;width:32px;height:32px;box-sizing:border-box;border:2px solid var(--iro-kin,#c9a24a);border-bottom-width:4px;border-radius:5px;background:#000a;display:grid;place-items:center;font:700 15px sans-serif;color:var(--iro-washi,#f1e6c8)">${t}</span>`;
const KEYS = `<div class="pic" aria-hidden="true">${K51K('W', -16, 20)}${K51K('A', -52, 56)}${K51K('S', -16, 56)}${K51K('D', 20, 56)}</div>`;
const MOUSE = '<div class="pic" aria-hidden="true"><svg viewBox="0 0 60 84" width="58" height="82" fill="none" stroke="var(--iro-kin,#c9a24a)" stroke-width="3"><path d="M30 3C14 3 4 14 4 30v4h26z" fill="var(--iro-kin-2,#ffd77a)" stroke="none"/><path d="M4 30C4 14 14 3 30 3s26 11 26 27v24c0 16-10 27-26 27S4 70 4 54zM30 3v31M4 34h52"/></svg></div>';
// 出陣の心得（三枚の絵）＋［練習する］［このまま出陣］
let kokoroeEn = false;   // F91 K516：?try=1 無しの英語でも出陣の心得の札を英語にする（英語だけ・日本語は同じ）
const KOKOROE_EN = [['出陣の心得', 'Before you march'], ['ピンへ行く', 'Go to the pin'], ['右の槍を押す', 'Press the spear on the right'], ['右上の任務をこなす', 'Do the task shown top right'], ['練習する', 'Practice'], ['このまま出陣', 'March now'], ['左の丸をなぞる', 'Drag the left circle'], ['W A S D で動く', 'Move with W A S D'], ['左クリックで突く', 'Left-click to thrust'], ['このまま進む', 'Skip'], ['とばして進む', 'Skip'], ['やめてホームへ進む', 'Stop and go home'], ['ホームへ進む', 'Go to home'], ['印へ向かう', 'Make for the mark'], ['右上の下知を果たせ', 'Carry out the order at top right']];
export function kokoroe(onPractice, onSkip, skipLabel = 'このまま出陣') {
  css();
  if (!kokoroeEn && isEn()) { kokoroeEn = true; try { addEn(KOKOROE_EN); } catch (e) {} }
  const PC = typeof matchMedia === 'function' && !matchMedia('(pointer:coarse)').matches;
  const PCE = PC && !/[?&]k1860=0(&|$)/.test(location.search);   // 12/30 K1860 Y5：パソコンの札は字が WASD・左クリックなのに絵が携帯の丸と指だった
  const el = document.createElement('div'); el.className = 'k51 kk'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '出陣の心得');
  el.innerHTML = `<h2>出陣の心得</h2><div class="cards">
    <div class="cd">${PCE ? KEYS : `<div class="pic"><span class="ring" style="left:calc(50% - 31px);top:28px"></span><span class="knob" style="left:calc(50% - 15px);top:44px"></span><img class="fg" src="${HAND}" alt="" style="left:calc(50% - 2px);top:52px"></div>`}<h3>走る</h3><p>${PC ? 'W A S D で動く' : '左の丸をなぞる'}</p></div>
    <div class="cd">${PCE ? MOUSE : `<div class="pic"><span class="spear" style="left:calc(50% - 29px);top:28px">突く</span><img class="fg" src="${HAND}" alt="" style="left:calc(50% + 4px);top:54px"></div>`}<h3>突く</h3><p>${PC ? '左クリックで突く' : '右の槍を押す'}</p></div>
    <div class="cd"><div class="pic"><span class="pin" style="left:calc(50% - 13px);top:30px"></span><span style="position:absolute;left:calc(50% - 30px);top:74px;width:60px;height:18px;border:2px solid var(--iro-kin-2,#ffd77a);border-radius:50%"></span></div><h3>${W('印へ向かう', 'ピンへ行く')}</h3><p>${W('右上の下知を果たせ', '右上の任務をこなす')}</p></div>
  </div><div class="bt"><button type="button" class="pri" data-a="p">${W('稽古する', '練習する')}</button><button type="button" class="sec" data-a="s">${skipLabel}</button></div>`;
  document.body.appendChild(el);
  el.onclick = (e) => { const b = e.target.closest('[data-a]'); if (!b) return; el.remove(); if (b.dataset.a === 'p') onPractice(); else { markDone(); onSkip(); } };
  return el;
}

// 稽古の一つずつ（sel＝明るく抜く丸。pin＝前へ何歩に印。enemy＝前に何人）
const STEPS = [
  { id: 'run', sel: '#tc-stick', say: W('左の丸をなぞり、光る印へ駆けよ', '左の丸をなぞって、光る印まで走ろう'), pin: 14, did: '光る印まで駆けた' },
  { id: 'atk', sel: '#tc [data-b="atk"]', say: W('右の「突く」で、▼の敵を突け', '右の「突く」を押して、▼の敵を突こう'), enemy: 1, did: '▼の敵を突いた' },
  { id: 'pin', sel: '#objectives', say: W('右上の下知を見て、印の所へ参れ', '右上の任務を見て、ピンの所へ行こう'), pin: 22, ob: W('印の所へ参れ', 'ピンの所へ行け'), did: '下知の印の所へ着いた' },
  { id: 'fight', sel: null, say: W('仕上げじゃ。敵三人を討ち取れ', '最後に、三人の敵を倒そう'), enemy: 3, ob: W('敵三人を討ち取れ', '三人の敵を倒せ'), did: '敵三人を討ち取った' },
];
// K2001（テスター 1/1「ただ走っているだけだったが『見事』という見出しで功績が認められた。敵兵を殺した時も1度だけ同じようなのが出たが、出ない時も多く、トリガーが不明」・docs/specs/jp89_tester_3_0101.md）：
//   手ほどきの段が済んだ札は朱印と大きな「見事！」だけで、何が出来たのかを言っていなかった（言い付けの札は［いざ］で消えている）。
//   「見事！」のすぐ下に、今 出来た事（段の did）を小さく一行。札は前から在る一枚で、足すのは字の一行だけ。?jp89did=0 で前
export const JP89DID = !(typeof location !== 'undefined' && /[?&]jp89did=0(&|$)/.test(location.search));
const didOf = (st) => (JP89DID && st?.did ? `<small class="jp89d">${st.did}</small>` : '');

// K1860：パソコン（指でない）では、左の丸・右の「突く」でなく鍵とマウスで言う
const PCSAY = { run: W('WASDで動き、光る印へ駆けよ', 'WASDで動いて、光る印まで走ろう'), atk: W('左クリックで、▼の敵を突け', '左クリックで、▼の敵を突こう') };
const K1860 = !(typeof location !== 'undefined' && /[?&]k1860=0(&|$)/.test(location.search));   // ?k1860=0 で前の言い方と字の大きさ
const sayOf = (st) => (K1860 && !usesTouchControls() && PCSAY[st.id]) || st.say;

// 稽古場（dojo）の定義を借りて、チュートリアルの定義を作る。onDone＝［出陣する］を押した時
export function tutorialDef(dojo, onDone) {
  if (K1395) return kunrenDef(dojo, onDone, markDone);   // K1395：五段の訓練場
  return {
    ...dojo,
    k1351: true,
    ...(K1865 ? { k1675: true, k1865osu: true } : {}),   // K1865：戦と同じ並び（守るの丸なし・受けは自動）。五段の訓練場（kunrenDef）には前から在った印
    k1351go: onDone,
    date: () => '清洲の稽古場　出陣の稽古',
    ...(/[?&]k1886t=0(&|$)/.test(globalThis.location?.search || '') ? {} : { playerGearStep: 0 }),   // K1886 甲8：手ほどきは雑兵の姿（?k1886t=0 で前）
    missionHeading: () => '',
    setup(rt) {
      const F = rt.flags; F.kills = 0; F.wave = 0; F.k51 = { i: -1, kills: 0 };
      if (rt.player.canRide && rt.player.mounted) rt.player.toggleMount();
      rt.obj('dojo', W('印へ駆けよ', '印まで走れ'), 'main');
      const watch = setInterval(() => { if (window.__game?.battle !== rt || rt.over) { clearInterval(watch); document.querySelector('.k51.st')?.remove(); dan(null); } }, 1000);
      css(); dan('run');
      tehodokiTitle(rt, () => enter(rt, 0));
    },
    next() { /* 押し寄せる陣は出さない */ },
    update(rt) {
      const F = rt.flags, T = F.k51, st = STEPS[T.i], p = rt.player;
      if (p.u.hp < p.u.maxHp * 0.6) p.u.hp = p.u.maxHp * 0.6;   // 練習で倒れない
      if (K1865 && p.sta < p.maxSta) p.sta = p.maxSta;   // K1865：手ほどきの間は息が切れない（押せば必ず突く）
      if (!st || T.wait) return;
      let done = false;
      if (st.pin && T.pin && Math.hypot(p.u.pos.x - T.pin.x, p.u.pos.z - T.pin.z) < 3.4) done = true;
      if (st.enemy === 1 && F.kills > T.kills) done = true;
      if (st.enemy === 1 && !done && !(T.g && T.g.count > 0)) spawn(rt, 1, 7);   // 倒し損ねて相手が消えた時はもう一人
      if (st.enemy === 3 && T.g && T.g.count === 0) done = true;
      if (done) { T.wait = true; try { sfx('merit', 0.6); } catch (e) { /* 音は無くても進む */ } stop(rt, true); }
    },
    onKill(rt, v, k) { if (k?.isPlayer) rt.flags.kills++; v.okeDefeatUntil = rt.t + .7; },
    missionPin(rt) {
      const T = rt.flags.k51, st = STEPS[T?.i];
      if (!st) return null;
      if (st.pin) return T.pin;
      const u = T.g?.units?.find((x) => x?.alive && !x.dying && !x.downed);
      if (!u) return null;
      const pin = T.ep || (T.ep = { x: 0, z: 0, r: 5, enemy: true, unit: null }); pin.x = u.pos.x; pin.z = u.pos.z; pin.unit = u; return pin;
    },
    missionSignTarget(rt) { const pin = this.missionPin(rt); return pin?.unit || null; },
  };

  function spawn(rt, n, d) {
    const p = rt.player, { x, z, a } = aim(p, d, 28);
    rt.flags.k51.g = enemyGroup(rt, { faction: 'saito', fixed: true, noGuard: true, anchor: { x, z }, facing: a + Math.PI, order: 'attack', seekRange: 90, noRout: true, width: n > 1 ? 4 : 2 }, [{ type: 'ashigaru', n, ...(K1886T ? { o: { keep: true } } : {}) }]);   // K1886：指の端末の組を減らす決まり（bhelp scaleTight）で三人が二人になった。keep で外す
  }
  function enter(rt, i) {
    const F = rt.flags, T = F.k51, p = rt.player, st = STEPS[i];
    T.i = i; T.wait = true; T.pin = null; T.kills = F.kills;
    if (!st) return;
    dan(st.id);
    if (st.pin) { const q = aim(p, st.pin, 30); T.pin = { x: q.x, z: q.z, r: 3, enemy: false, unit: null }; }
    if (st.enemy) spawn(rt, st.enemy, st.enemy > 1 ? 12 : 7);
    rt.obj('dojo', st.ob || (st.enemy ? '▼の敵を突け' : W('印へ駆けよ', '印まで走れ')), 'main');
    rt.after(0.35, () => stop(rt, false));   // 釦と任務の欄が一度描かれてから止める（止めると釦が隠れるので、その前に測って写す）
  }
  // 戦を止めて、使う丸だけを抜いて見せる（ok＝できた後）
  function stop(rt, ok) {
    css();
    const G = rt.game, T = rt.flags.k51, st = STEPS[T.i], last = ok && T.i === STEPS.length - 1;
    G.paused = true;
    // K1860（パソコン）：捕まえたマウスを放さないと、札の釦（いざ・とばして進む）が押せない。押して遊びに戻れば、画面の一押しでまた捕まえる
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* 放せなくても進む */ }
    document.querySelector('.k51.st')?.remove();
    const el = document.createElement('div'); el.className = 'k51 st'; el.setAttribute('role', 'dialog');
    const dots = STEPS.map((s, j) => `<i class="${j <= T.i ? 'on' : ''}"></i>`).join('');
    let hole = '';
    let tg = !ok && st.sel && document.querySelector(st.sel);
    // 右上の任務の一行：欄の名が戦により違うので、いまの任務の字を持つ一番小さい見える箱を探す
    if (!ok && st.id === 'pin' && (!tg || !tg.getClientRects().length)) { let best = null; for (const e of document.querySelectorAll('body *')) { if (e.closest('.k51') || !e.getClientRects().length || !(e.textContent || '').includes(st.ob)) continue; const r = e.getBoundingClientRect(); if (r.width > 20 && r.height > 10 && r.width < innerWidth * 0.45 && r.height < innerHeight * 0.3 && (!best || r.width * r.height < best.a)) best = { e, a: r.width * r.height }; } tg = best?.e || tg; }
    if (tg && tg.getClientRects().length) { const r = tg.getBoundingClientRect(), s = Math.max(r.width, r.height) + 24, bw = st.id === 'pin' ? r.width + 16 : s, bh = st.id === 'pin' ? r.height + 16 : s; hole = `<div class="hole" style="left:${r.left + r.width / 2 - bw / 2}px;top:${r.top + r.height / 2 - bh / 2}px;width:${bw}px;height:${bh}px;border-radius:${st.id === 'pin' ? '10px' : '50%'}"></div><img class="fg" src="${HAND}" alt="" style="position:fixed;left:${r.left + r.width / 2 - 6}px;top:${r.top + r.height / 2 - 6}px">`; }
    else if (!ok) hole = '<div class="hole" style="left:50%;top:50%;width:0;height:0"></div>';
    const body = ok
      ? `<div class="ok">${SHUIN ? shuin(last ? '出陣' : '見事', 'width="84" height="84"') : '✔'}</div>${K1551 && !last ? `<b class="k1551b">${W('見事！', 'できた！')}</b>` : `<b>${last ? W('支度は整った！', 'これで支度は整った！') : W('見事！', 'できた！')}</b>`}${didOf(st)}<button type="button" class="pri" data-a="${last ? 'go' : 'n'}">${last ? (rt.game.battle?.def?.k1229t ? 'ホームへ進む' : rt.game.battle?.def?.k1503home ? 'ホームへ戻る' : '出陣する') : '次へ'}</button>`
      : `<b>${sayOf(st)}</b><button type="button" class="pri" data-a="t">${W('いざ', 'やってみる')}</button>`;
    el.innerHTML = `${hole}${ok ? '<div class="hole" style="left:50%;top:50%;width:0;height:0"></div>' : ''}<div class="steps">${dots}</div><div class="msg">${body}</div>${last ? '' : `<button type="button" class="sec skip" data-a="go">${rt.game.battle?.def?.k1229t ? 'とばして進む' : rt.game.battle?.def?.k1503home ? 'やめて戻る' : 'とばして出陣'}</button>`}`;
    document.body.appendChild(el);
    // K1886：任務の一行（#h-prog の中）は札を出す瞬間にはまだ描かれておらず、光が出ないか別の所に出た。描かれた所へ合わせ直す
    if (!ok && st.id === 'pin' && K1886T) {
      const put = () => {
        if (!el.isConnected) return clearInterval(iv);
        const r = (document.querySelector('#h-prog .pg-st') || document.querySelector('#h-prog'))?.getBoundingClientRect(), h = el.querySelector('.hole'), f = el.querySelector('.fg');
        if (!r || !r.width || !h) return;
        Object.assign(h.style, { left: r.left - 8 + 'px', top: r.top - 6 + 'px', width: r.width + 16 + 'px', height: r.height + 12 + 'px', borderRadius: '10px' });
        if (f) Object.assign(f.style, { left: r.left + r.width / 2 - 6 + 'px', top: r.top + r.height / 2 - 6 + 'px' });
      };
      const iv = setInterval(put, 200); put();
    }
    el.onclick = (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      el.remove(); G.paused = false;
      if (b.dataset.a === 't') {
        T.wait = false;
        // K1886（12/31 乙）：札を開く時に放したマウスを、［いざ］の押下のうちに戻す（指の端末は捕まえない）。?k1886=0 で前
        if (!usesTouchControls() && !G.noLock && !/[?&]k1886=0(&|$)/.test(globalThis.location?.search || '')) try { document.getElementById('view')?.requestPointerLock?.()?.catch?.(() => {}); } catch (e) { /* 捕まえられなくても遊べる */ }
        return;
      }
      if (b.dataset.a === 'n') { enter(rt, T.i + 1); return; }
      markDone(); dan(null); rt.ended = true; rt.over = true; G.endBattle(rt);
    };
  }
}
export { markDone as tutMarkDone };
