// 12/18 kaito が人に PC で遊んでもらった意見（案内と画面の束）を、任務の札と案内の共通の部品で一度に直す（?g1218=0 で前）。
//   手本：Fortnite（任務を済ませた瞬間に画面の真ん中へ大きな「完了」の知らせ・押す所に押すキーの絵）と、
//         Ghost of Tsushima（字の札を出さず、世界の中の印で示す）。決まりは Simple・字でなく絵。
//   ① 任務を済ませた時：画面の上の真ん中へ大きな金の印（丸に✓）を一度だけ押す。字は出さない。
//   ② パソコンの操作の説明：戦の始めに手元のキーとマウスの絵（歩く・突く・取る）を下の真ん中へ。歩いて突いたら消える。
//   どちらも DOM の札一枚を作って使い回し、毎コマは数を比べるだけ（重さを増やさない）。
import { K1495, HAN } from './k1495_iro.js';
import { S, KASANARI } from './settings.js';
import { K1915, keiken, keikenOboeru } from './k1915_keiken.js';
import { isTouch } from './touch.js';
import { isEn } from './i18n.js';
import { safeInsets } from './viewport.js';
import { sfx } from './audio.js';
import { K1348, MEDAL_CSS, missionKind } from './mission_icons.js';
import { SHUIN, shuin } from './shuin.js';

export const G1218 = typeof location === 'undefined' || !/[?&]g1218=0\b/.test(location.search);

const CSS = `
#g18-stamp { position:fixed; left:50%; top:22%; z-index:60; pointer-events:none; width:min(132px, 22vh); height:min(132px, 22vh);
  transform:translate(-50%,-50%) scale(.6); opacity:0; }
#g18-stamp svg { width:100%; height:100%; display:block; filter:drop-shadow(0 4px 14px rgba(0,0,0,.55)); }
#g18-stamp.on { animation:g18stamp 1.7s ease-out forwards; }
@keyframes g18stamp { 0% { opacity:0; transform:translate(-50%,-50%) scale(1.7); } 14% { opacity:1; transform:translate(-50%,-50%) scale(.94); }
  22% { transform:translate(-50%,-50%) scale(1); } 72% { opacity:1; transform:translate(-50%,-50%) scale(1); } 100% { opacity:0; transform:translate(-50%,-60%) scale(1); } }
/* K1348（遊んだ人の声 P7・N6「チェックが小さく、達成感がない」）：印を大きくし、金の光の筋を後ろに開き、下に任務の丸の並び（済んだ丸に✓が入る）を見せる */
#g18-stamp.k1348 { top:27%; width:min(190px, 36vh); height:min(190px, 36vh); }
#g18-stamp.k1348.on { animation-duration:2.3s; }
html.k95 #g18-stamp.k1348 { top:22%; width:min(88px, 17vh); height:min(88px, 17vh); }
html.k95 #g18-stamp.k1348.on, html.k95 #g18-stamp.k1348.on .rays { animation-duration:1.2s; }
html.k95 #g18-stamp.k1348 .mi-row { zoom:.75; }
body.g18-stamping #mission-goal { opacity:0 !important; }
#g18-stamp .rays { position:absolute; inset:-34%; width:168%; height:168%; z-index:-1; opacity:.8; filter:none; }
#g18-stamp.on .rays { animation:g18rays 2.3s ease-out forwards; }
@keyframes g18rays { 0%, 8% { transform:scale(.3) rotate(-14deg); opacity:0; } 26% { transform:scale(1) rotate(0); opacity:.95; } 100% { transform:scale(1.12) rotate(10deg); opacity:0; } }
#g18-stamp .mi-row { position:absolute; left:50%; top:calc(100% + 8px); transform:translateX(-50%); flex-wrap:nowrap; width:max-content; padding:6px 12px; border-radius:30px; background:rgba(var(--iro-sumi-0-c,14,12,9),.72); }
/* 12/28 F91（K1697・?k1697b=1・既定切）：✓の印を任務の札の字に重ならない所（札と丸の並びの下）へ小さく置く。置き場と大きさは fillStamp が札から決める */
#g18-stamp.k1697b { z-index:60; }
#g18-stamp.k1697b .rays { inset:-14%; width:128%; height:128%; opacity:.6; }
#g18-stamp.k1697b .mi-row { top:calc(100% + var(--row-top, 8px)); padding:4px 10px; }
#g18-stamp.on .mi.fresh { animation:g18pop .9s .25s ease-out both; }
@keyframes g18pop { 0% { transform:scale(.2); } 45% { transform:scale(1.55); } 100% { transform:scale(1); } }
body.rm #g18-stamp :is(.rays,.mi), html.reduce-motion #g18-stamp :is(.rays,.mi) { animation:none !important; }
#hud:is(.photo,.ending) ~ #g18-stamp { display:none; }
body.rm #g18-stamp.on, html.reduce-motion #g18-stamp.on { animation:g18fade 1.7s linear forwards; }
@keyframes g18fade { 0%, 75% { opacity:1; transform:translate(-50%,-50%) scale(1); } 100% { opacity:0; transform:translate(-50%,-50%) scale(1); } }
#g18-keys { position:fixed; left:50%; bottom:calc(24px + env(safe-area-inset-bottom, 0px)); transform:translateX(-50%); z-index:28; pointer-events:none;
  display:flex; gap:22px; align-items:center; padding:10px 16px; background:rgba(var(--iro-sumi-0-c,14,12,9),.82); border:1px solid rgba(var(--iro-kin-c,214,176,92),.55); border-radius:8px;
  transition:opacity .5s; }
#g18-keys[hidden] { display:none !important; }
#g18-keys.out { opacity:0; }
#g18-keys .it { display:flex; align-items:center; gap:8px; }
#g18-keys .ks { display:grid; grid-template-columns:repeat(3, 30px); grid-template-rows:30px 30px; gap:3px; }
#g18-keys kbd { display:flex; align-items:center; justify-content:center; min-width:30px; height:30px; box-sizing:border-box; padding:0 6px;
  font:700 15px/1 var(--iro-ji,) sans-serif; color:var(--iro-sumi,#14120f); background:var(--iro-washi,#ece4d2); border-radius:5px; box-shadow:0 3px 0 var(--iro-washi-5,#8a7a5a); }
#g18-keys .ks kbd:first-child { grid-column:2; }
#g18-keys .ks kbd:not(:first-child) { grid-row:2; }   /* 12/18 遊んだ人の声：W の下に A S D を一段で（A が W の右に乗っていた） */
#g18-keys svg { width:34px; height:34px; display:block; }
.g18-key { display:inline-flex; align-items:center; justify-content:center; min-width:28px; height:28px; padding:0 6px; box-sizing:border-box;
  font:700 15px/1 var(--iro-ji,) sans-serif; color:var(--iro-sumi,#14120f); background:var(--iro-washi,#ece4d2); border-radius:5px; box-shadow:0 3px 0 var(--iro-washi-5,#8a7a5a); margin-right:6px; }
`;
const SEAL = K1495 ? HAN : '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="var(--iro-kin,#c9a24a)" stroke="var(--iro-sumi,#14120f)" stroke-width="6"/>' +
  '<circle cx="50" cy="50" r="36" fill="none" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="3"/><path d="M29 52L44 67L72 35" fill="none" stroke="var(--iro-sumi,#14120f)" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M29 52L44 67L72 35" fill="none" stroke="var(--iro-kin-1,#fff3ba)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// 光の筋（十二本）。絵は一枚を使い回す
const RAYS = '<svg class="rays" viewBox="-50 -50 100 100" aria-hidden="true">' + Array.from({ length: 12 }, (_, i) => `<path d="M-2.600 -26L0 ${i % 2 ? -42 : -49}L2.600 -26Z" fill="var(--iro-kin-1,#ffe08a)" transform="rotate(${i * 30})"/>`).join('') + '</svg>';
const STAMP_MS = K1495 ? 1100 : 2200;   // K1497：印は小さく短く（戦の真ん中を塞がない）
let stampT = -1e9;
export const stampShowing = () => performance.now() - stampT < STAMP_MS;   // 画面の上の大きな矢印（k1268_arrow.js）は、印の間だけ休む
// 12/25 やり直しの後の「前回まで／現在」の札が、大きな✓の印と丸の並びに隠れて読めなかった（田原）。札の出ている二秒は印を引っ込め、出し直しは札が消えた後（?fudasaikai=0 で前）
export const FUDASAIKAI = typeof location === 'undefined' || !/[?&]fudasaikai=0\b/.test(location.search);
export function stampHide() {
  stampT = -1e9;
  if (!stamp) return;
  stamp.classList.remove('on'); clearTimeout(stamp._t); document.body.classList.remove('g18-stamping');
}
const WALK = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="22" cy="7" r="4" fill="var(--iro-washi,#ece4d2)"/><path d="M21 13L15 24L9 26M21 13L24 23L31 27M20 22L16 33M24 23L27 36M21 14L28 18" fill="none" stroke="var(--iro-washi,#ece4d2)" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const MOUSE = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="4" width="22" height="32" rx="11" fill="var(--iro-washi,#ece4d2)"/><path d="M20 4V17M9 17H31" stroke="var(--iro-sumi,#14120f)" stroke-width="2"/><path d="M20 5V16H10V15A10 10 0 0 1 20 5Z" fill="var(--iro-kin,#e6a23a)"/></svg>';
const SPEAR = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 35L30 10" stroke="var(--iro-washi,#ece4d2)" stroke-width="3.4" stroke-linecap="round"/><path d="M28 6L36 4L34 12L29 13Z" fill="var(--iro-washi,#ece4d2)"/></svg>';
const HAND = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 21V9A2.5 2.5 0 0 1 18 9V19M18 17V6A2.5 2.5 0 0 1 23 6V18M23 18V8A2.5 2.5 0 0 1 28 8V20M28 19V13A2.5 2.5 0 0 1 33 13V24C33 31 28 36 21 36C15 36 12 33 9 27L6 21A2.5 2.5 0 0 1 10 19L13 23" fill="none" stroke="var(--iro-washi,#ece4d2)" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

let styled = false, stamp = null, keys = null;
// ③ 画面の共通の直し（全端末・戦の外の画面も）。読み込みの時に一度だけ足す（?g1218=0 で前）
//   ・開戦の札：読み物の箱が空のまま伸び、携帯の横で字と「戦いを始める」の間に大きな黒い隙間が出た（12/18 照らし 932×430）。中身の高さに縮める
const BASE_CSS = `
#hud #intro > .card { height:auto !important; min-height:0 !important; }
#hud #intro > .card > .intro-reading { flex:0 1 auto !important; }
html.touch #tc .stick.idle { opacity:.85 !important; }   /* 初めて歩くまでの待ちの輪（touch.js）は静かな間も薄めない */
body:has(#bigmap:not([hidden])) #g18-keys, body:has(#gunbai:not([hidden])) #g18-keys { display:none !important; }   /* 12/18：地図を開いている間は操作の絵を出さない（地図に重なった） */
`;
if (G1218 && typeof document !== 'undefined' && !document.getElementById('g18-base')) { const b = document.createElement('style'); b.id = 'g18-base'; b.textContent = BASE_CSS; document.head.appendChild(b); }
export const g18css = () => { if (styled) return; styled = true; const st = document.createElement('style'); st.id = 'g18-css'; st.textContent = CSS + MEDAL_CSS; document.head.appendChild(st); };
const seen = new WeakMap();
// K0101MG（1/01 iMac JPjoy 五十七本目・テスターの声 K2001「ただ走っているだけで『見事』・敵を倒した時は出ない事が多く、きっかけが分からない」・?k0101mg=0 で前）：
//   大きな朱印は「済んだ行の数」だけで押していたので、着いただけ・待っただけの段（行く）でも「見事」が出て、討った段は四つの山の決まり（K1497）に呑まれて出なかった。
//   押すのは働き（討つ・守る・破る・火・将）の段と最後の段が済んだ時だけにし、四つの山も働きの段だけで数える。行くだけの段は右上の「済」と着いた所の小さい印のまま。
//   働きの段が一つも無い戦（字から読めない戦）は前のまま。数が変わった時だけ走る（毎コマは数を比べるだけのまま）。
const K0101MG = typeof location === 'undefined' || !/[?&]k0101mg=0(&|$)/.test(location.search);
const seenRows = new WeakMap();
function hataraki(rt, rows) {
  if (!rows || !rows.length) return null;
  let m = seenRows.get(rt); if (!m) { m = { set: new Set(), dd: 0 }; seenRows.set(rt, m); }
  const last = rows[rows.length - 1], isDeed = (g) => g === last || missionKind(g.text) !== 'go';
  let da = 0, dd = 0, fresh = false; const neu = [];
  for (const g of rows) {
    const d = isDeed(g); if (d) da++;
    if (!g.done || g.quiet) continue;
    if (d) dd++;
    if (!m.set.has(g.text)) { m.set.add(g.text); neu.push((d ? '働:' : '行:') + g.text); if (d) fresh = true; }
  }
  const dd0 = m.dd; m.dd = dd;
  return { da, dd, dd0, fresh, neu, plain: da <= 1 };   // 働きの段が最後の一つだけ＝字から読めない戦
}
const K1497 = globalThis.__k71off?.('k1497') === false;
const K1697B = typeof location !== 'undefined' && /[?&]k1697b=1(&|$)/.test(location.search);   // 12/28 F91（K1697）：既定切

// ① 済んだ目標の数が増えた時だけ印を押す（戦の始めの数は覚えるだけ）
export function stampTick(rt, done, rows = null) {
  if (!G1218 || !rt) return;
  const prev = seen.get(rt);
  if (prev === done) return;
  if (K1495 && prev != null && done < prev) return;   // K1497（kaito 12/25「達成の印は任務一つに一回だけ」）：数が一度減って戻っても押し直さない
  if (FUDASAIKAI && document.getElementById('resume-card')) return;   // 覚えは進めない＝札が消えた後の見回りで押す
  seen.set(rt, done);
  // K1497（kaito 12/25「何回もミッションできたチェックマークが頻繁に現れると簡単すぎて…」）：大きな済みの印は一戦に四度まで。
  //   段の多い戦は四つの山に分け、山を越えた時と最後だけ押す（右上の一行はそのまま次へ進む）。?try=1 の時だけ（?k1497=0 で前）
  const all = (rows || []).length, act = (n, m = all) => Math.floor(n * 4 / m + 1e-6);
  const mg = hataraki(rt, rows), use = K0101MG && mg && !mg.plain;
  const skip = use ? (!mg.fresh ? '行くだけ' : K1497 && mg.da > 4 && prev != null && act(mg.dd, mg.da) === act(mg.dd0, mg.da) ? '山の内' : '')
    : K1497 && all > 4 && prev != null && done > prev && act(done) === act(prev) ? '山の内' : '';
  const press = !skip && !(prev == null || done <= prev || rt.over);
  if (globalThis.__mgLog) globalThis.__mgLog.push({ t: Math.round(rt.t || 0), done, prev, all, press, skip, neu: mg ? mg.neu : [], da: mg ? mg.da : 0, dd: mg ? mg.dd : 0, over: !!rt.over });   // 量りの口（_k0101_migoto.mjs が置いた時だけ）
  if (!press) return;
  g18css();
  if (!stamp) { stamp = document.createElement('div'); stamp.id = 'g18-stamp'; stamp.setAttribute('aria-hidden', 'true'); stamp.innerHTML = SHUIN ? shuin() : SEAL; document.body.appendChild(stamp); }
  if (K1348) fillStamp(rt);
  stamp.classList.remove('on'); void stamp.offsetWidth; stamp.classList.add('on');
}

// 任務の丸の並びを作り直すのは済んだ瞬間の一度だけ。丸が多い戦は画面の幅に収まる大きさまで縮める
function fillStamp(rt) {
  stampT = performance.now();
  stamp.classList.add('k1348');
  const small = document.getElementById('mission-arrive-check'); if (small) small.hidden = true;   // 着いた小さい✓・待つ輪の印と二つ重ねない（印の出ている二秒だけ）
  document.body.classList.add('g18-stamping'); clearTimeout(stamp._t); stamp._t = setTimeout(() => document.body.classList.remove('g18-stamping'), STAMP_MS);
  // 12/28 F91（K1697 の続き・?k1697b=1・既定切）：大きな金の✓が任務の札の字（今やる事・敵の人数）に重なって読めない→札と丸の並びの下へ小さく置く。札が無い時は右上の角
  if (K1697B) {
    const hp = document.getElementById('h-prog'), r = hp && hp.offsetParent !== null ? hp.getBoundingClientRect() : null;
    const ok = r && r.width > 40 && r.height > 30 && r.left > innerWidth * 0.4, h = 52;
    stamp.classList.add('k1697b');
    stamp.style.width = stamp.style.height = h + 'px';
    stamp.style.left = Math.round(ok ? r.left + r.width / 2 : innerWidth - 16 - h / 2) + 'px';
    stamp.style.top = Math.round(ok ? r.bottom + 6 + 36 + 8 + h / 2 : 16 + h / 2) + 'px';
  }
  // K1888：印の下に並べていた任務の丸（槍・盾・旗）は出さない。済の印だけ
  stamp.innerHTML = RAYS + (SHUIN ? shuin() : SEAL);
  sfx('taiko', 0.7); sfx('obj', 1);
  rt.game?.vibrate?.(0.6, 160);
}

// 押すキーの絵（パソコンだけ。指の端末と道場は今のまま）
export const keyCap = () => (G1218 && !isTouch ? `<kbd class="g18-key" aria-hidden="true">${cap(S.binds?.use || 'KeyE')}</kbd>` : '');

const cap = (code) => String(code || '').replace(/^Key/, '').replace(/^Digit/, '').replace(/^Shift(Left|Right)$/, 'Shift');
const st = new WeakMap();
// ② パソコンだけ。戦の始めから出し、歩いて（6m）突いたら、または 40 秒で消す
export function pcKeysTick(rt) {
  if (!G1218 || isTouch || !rt || rt.def?.town || rt.def?.dojo || rt.def?.noPcKeys) { if (keys && !keys.hidden) keys.hidden = true; return; }
  // K1889：撃った先へ寄っている間は出さない（本人の体を避け直して下の真ん中へ移り、着いた所に被さった）。?k1889k=0 で前
  if (rt.player?.k89?.on && !/[?&]k1889k=0(&|$)/.test(location.search)) { if (keys && !keys.hidden) keys.hidden = true; return; }
  const u = rt.player?.u;
  let s = st.get(rt);
  if (!s) { s = { x: u?.pos.x || 0, z: u?.pos.z || 0, walked: false, hit: false, t0: rt.t, done: keiken() }; st.set(rt, s); if (s.done && keys) keys.hidden = true; }   // K1915：遊んだ事のある人には出さない
  if (s.done) return;
  if (u && !s.walked && Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 6) s.walked = true;
  if (u && !s.hit && (u.swing || u.pAtk || (rt.stats?.kills || 0) > 0)) s.hit = true;
  // 12/18 メイン「足すより削る」：板は戦の始めの案内だけ。一歩（1.5m）でも動いたら薄れて消え、その戦ではもう出さない（?k1218fit=0 で前の、歩いて突くまで）
  const moved = u && Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 1.5;
  const hide = rt.over || (FIT18 ? moved : s.walked && s.hit) || rt.t - s.t0 > 40;
  if (!keys) {
    g18css(); keys = document.createElement('div'); keys.id = 'g18-keys'; keys.setAttribute('role', 'img');
    keys.setAttribute('aria-label', isEn() ? 'Controls: walk, thrust, pick up' : '操作：歩く・突く・取る');
    const b = S.binds || {};
    keys.innerHTML = `<div class="it"><div class="ks"><kbd>${cap(b.forward || 'KeyW')}</kbd><kbd>${cap(b.left || 'KeyA')}</kbd><kbd>${cap(b.back || 'KeyS')}</kbd><kbd>${cap(b.right || 'KeyD')}</kbd></div>${WALK}</div>` +
      `<div class="it">${MOUSE}${SPEAR}</div><div class="it"><kbd>${cap(S.binds?.use || 'KeyE')}</kbd>${HAND}</div>`;
    // 12/18：戦の札の入れ物（#hud）の中では、右へ寄せた時に右の端が切れた。頁の直下に置き、毎コマの見回りが一秒止まったら（戦を出た）隠す
    if (FIT18) { document.body.appendChild(keys); setInterval(() => { if (keys && !keys.hidden && performance.now() - keysSeen > 1000) keys.hidden = true; }, 1000); }
    else (rt.hud?.root || document.body).appendChild(keys);   // 戦の札の入れ物の中へ（戦を出ると一緒に隠れる）
  }
  keysSeen = performance.now();
  if (hide) { s.done = true; if (K1915) keikenOboeru(); keys.classList.add('out'); setTimeout(() => { if (keys && keys.classList.contains('out')) keys.hidden = true; }, 600); return; }
  if (keys.hidden || keys.classList.contains('out')) { keys.hidden = false; keys.classList.remove('out'); }
  const now = performance.now(); if (FIT18 && now - fitAt > 250) { fitAt = now; fitKeys(rt); }
}
// 12/18 メイン（850×390 の窓）：下の真ん中の板が、左下の主人公の名前と命の棒（#jk-vit）に重なった。
//   板の高さの帯にある釦・札の、左の物の右端と右の物の左端の間に板を置き、入らなければその幅まで縮める（0.6 倍まで）。
//   それでも入らない時は、帯の物の上へ上げる。半秒に一度（?k1218fit=0 で前）
let fitAt = 0, keysSeen = 0;
const FIT18 = typeof location === 'undefined' || !/[?&]k1218fit=0(&|$)/.test(location.search);
const KEYS_AVOID = '#jk-vit, #jk-prog, #h-prog, .march-skip, #net-ring-btn, #hud button, button.tb, #armybar, #tc-pause, #tc-view, #tc-sound, #tc-aud, #tc-set, #side-ctl:not([hidden]) .side-btn, #ff-btn, #h-ff';
function fitKeys(rt) {
  if (!keys || keys.hidden) return;
  keys.style.width = 'max-content';   // 右の端へ寄せても、置いた所から右の残りの幅に縮んで中身が切れないように
  const W = innerWidth, H = innerHeight, w = keys.offsetWidth, h = keys.offsetHeight; if (!w || !h) return;
  const obs = [...document.querySelectorAll(KEYS_AVOID)].filter((e) => e !== keys && !keys.contains(e))
    .map((e) => e.getBoundingClientRect()).filter((q) => q.width > 0 && q.height > 0);
  // 主人公の体と足元の輪（半径 1.3m）を画面へ写した箱も避ける（メイン 12/18「自分の体が板の陰に入るのは一番まずい」）
  const me = bodyBox(rt, W, H); if (me) obs.push(me);
  // 下の端から順に、下の半分にある物の真上の高さも試す。その高さの帯の一番広い空きに置き、入らなければ縮める（0.6 倍まで）。
  //   どの高さでも入らなければ出さない
  const bases = [24, ...obs.filter((q) => q.top > H * 0.5).map((q) => Math.round(H - q.top + 8))].filter((v, i, a) => a.indexOf(v) === i && v + h < H * 0.6).sort((p, q) => p - q);
  let pick = null;
  for (const base of bases) {
    const top = H - base - h - 8, bot = H - base + 8;
    const band = obs.filter((q) => q.bottom > top && q.top < bot).sort((p, q) => p.left - q.left);
    let best = null, x = 8;
    for (const q of band) { if (q.left - 8 > x && (!best || q.left - 8 - x > best[1] - best[0])) best = [x, q.left - 8]; x = Math.max(x, q.right + 8); }
    if (W - 8 > x && (!best || W - 8 - x > best[1] - best[0])) best = [x, W - 8];
    const sc = best ? Math.min(1, (best[1] - best[0]) / w) : 0;
    if (sc >= .75) { pick = { base, best, sc }; break; }
    if (sc >= .6 && (!pick || sc > pick.sc)) pick = { base, best, sc };
  }
  keys.style.visibility = pick ? '' : 'hidden';
  if (!pick) return;
  const { base, best, sc } = pick;
  keys.style.left = Math.round((best[0] + best[1]) / 2) + 'px';
  keys.style.bottom = base + 'px';
  keys.style.transformOrigin = '50% 100%';
  keys.style.transform = `translateX(-50%) scale(${sc.toFixed(3)})`;
}
let _bv = null;
function bodyBox(rt, W, H) {
  const u = rt?.player?.u, cam = rt?.camera; if (!u || !cam?.position) return null;
  const v = _bv || (_bv = cam.position.clone());
  let l = Infinity, r = -Infinity, t = Infinity, b = -Infinity, n = 0;
  for (let i = 0; i < 9; i++) {
    const a = i * Math.PI / 4, head = i === 8;
    v.set(u.pos.x + (head ? 0 : Math.sin(a) * 1.3), u.pos.y + (head ? 2.3 + (u.mounted ? 1.2 : 0) : 0), u.pos.z + (head ? 0 : Math.cos(a) * 1.3)).project(cam);
    if (v.z > 1) continue;
    const sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H; n++;
    l = Math.min(l, sx); r = Math.max(r, sx); t = Math.min(t, sy); b = Math.max(b, sy);
  }
  return n ? { left: l - 12, right: r + 12, top: t - 12, bottom: b + 12, width: r - l + 24, height: b - t + 24 } : null;
}

// 12/18 メイン（指の端末の写真）：左の「音」「設定」の後ろに合図の釦（⊙）、右下の「突」に早送り（▶▶）が重なった。
//   押せる所どうしは 8px 以上離す決まり（ui-guidelines）。後から足す釦を登録し、一秒ごとに見て、重なる時だけ
//   ①prefer の所 ②元の所に近い順の空き、へ移す。重ならない間は何もしない（?g1218=0 で前）
export const LEFT_BTNS18 = '#tc-pause, #tc-view, #tc-sound, #tc-aud, #tc-set, #side-ctl:not([hidden]) .side-btn';
const SPACE_AVOID = LEFT_BTNS18 + ', button.tb, #jk-vit, #tc button, #tc .stick, #tc-top button, #hud button, #h-prog, #minimap, #jk-map, .march-skip, #net-ring-btn, #g18-keys, #intro:not([hidden]) .card';
const spaced = new Set();
let spaceTimer = 0;
function spaceOne(el, prefer) {
  if (!el.isConnected) { spaced.delete(el); return; }
  const r0 = el.getBoundingClientRect(); if (!r0.width) return;
  const w = innerWidth, h = innerHeight, bw = r0.width, bh = r0.height;
  // 12/25 kasanari：右上の目標の札（三方ヶ原の #mk-goals）も避ける・移す先を切り欠きの下にしない（早送りの丸が札の字と切り欠きに掛かった）。?kasanari=0 で前
  const sa = KASANARI ? safeInsets() : { left: 0, right: 0, top: 0, bottom: 0 };
  const av = [...document.querySelectorAll(KASANARI ? SPACE_AVOID + ', #mk-goals' : SPACE_AVOID)].filter((e) => e !== el && !el.contains(e) && !e.contains(el))
    .map((e) => e.getBoundingClientRect()).filter((q) => q.width > 0 && q.height > 0);
  const free = (x, y) => x >= Math.max(4, sa.left) && y >= Math.max(4, sa.top) && x + bw <= w - Math.max(4, sa.right) && y + bh <= h - Math.max(4, sa.bottom) && !av.some((q) => q.left - 8 < x + bw && q.right + 8 > x && q.top - 8 < y + bh && q.bottom + 8 > y);
  if (free(r0.left, r0.top)) return;
  let best = (prefer?.(av, w, h) || []).find(([x, y]) => free(x, y));
  if (!best) {
    const ox = el._g18x ?? r0.left, oy = el._g18y ?? r0.top; let bd = Infinity;
    for (let y = 8; y + bh <= h - 4; y += 8) for (let x = 8; x + bw <= w - 4; x += 8) {
      const d = (x - ox) ** 2 + (y - oy) ** 2; if (d < bd && free(x, y)) { bd = d; best = [x, y]; }
    }
  }
  if (!best) return;
  el._g18x ??= r0.left; el._g18y ??= r0.top;
  Object.assign(el.style, { left: best[0] + 'px', top: best[1] + 'px', right: 'auto', bottom: 'auto' });
}
export function keepSpaced(el, prefer) {
  if (!G1218 || typeof document === 'undefined' || !el) return;
  el._g18prefer = prefer; spaced.add(el); spaceOne(el, prefer);
  if (!spaceTimer) spaceTimer = setInterval(() => { for (const e of spaced) spaceOne(e, e._g18prefer); if (!spaced.size) { clearInterval(spaceTimer); spaceTimer = 0; } }, 1000);
}
