// 12/18 kaito が人に PC で遊んでもらった意見（案内と画面の束）を、任務の札と案内の共通の部品で一度に直す（?g1218=0 で前）。
//   手本：Fortnite（任務を済ませた瞬間に画面の真ん中へ大きな「完了」の知らせ・押す所に押すキーの絵）と、
//         Ghost of Tsushima（字の札を出さず、世界の中の印で示す）。決まりは Simple・字でなく絵。
//   ① 任務を済ませた時：画面の上の真ん中へ大きな金の印（丸に✓）を一度だけ押す。字は出さない。
//   ② パソコンの操作の説明：戦の始めに手元のキーとマウスの絵（歩く・突く・取る）を下の真ん中へ。歩いて突いたら消える。
//   どちらも DOM の札一枚を作って使い回し、毎コマは数を比べるだけ（重さを増やさない）。
import { S } from './settings.js';
import { isTouch } from './touch.js';

export const G1218 = typeof location === 'undefined' || !/[?&]g1218=0\b/.test(location.search);

const CSS = `
#g18-stamp { position:fixed; left:50%; top:22%; z-index:60; pointer-events:none; width:min(132px, 22vh); height:min(132px, 22vh);
  transform:translate(-50%,-50%) scale(.6); opacity:0; }
#g18-stamp svg { width:100%; height:100%; display:block; filter:drop-shadow(0 4px 14px rgba(0,0,0,.55)); }
#g18-stamp.on { animation:g18stamp 1.7s ease-out forwards; }
@keyframes g18stamp { 0% { opacity:0; transform:translate(-50%,-50%) scale(1.7); } 14% { opacity:1; transform:translate(-50%,-50%) scale(.94); }
  22% { transform:translate(-50%,-50%) scale(1); } 72% { opacity:1; transform:translate(-50%,-50%) scale(1); } 100% { opacity:0; transform:translate(-50%,-60%) scale(1); } }
body.rm #g18-stamp.on, html.reduce-motion #g18-stamp.on { animation:g18fade 1.7s linear forwards; }
@keyframes g18fade { 0%, 75% { opacity:1; transform:translate(-50%,-50%) scale(1); } 100% { opacity:0; transform:translate(-50%,-50%) scale(1); } }
#g18-keys { position:fixed; left:50%; bottom:calc(24px + env(safe-area-inset-bottom, 0px)); transform:translateX(-50%); z-index:28; pointer-events:none;
  display:flex; gap:22px; align-items:center; padding:10px 16px; background:rgba(14,12,9,.82); border:1px solid rgba(214,176,92,.55); border-radius:8px;
  transition:opacity .5s; }
#g18-keys[hidden] { display:none !important; }
#g18-keys.out { opacity:0; }
#g18-keys .it { display:flex; align-items:center; gap:8px; }
#g18-keys .ks { display:grid; grid-template-columns:repeat(3, 30px); grid-template-rows:30px 30px; gap:3px; }
#g18-keys kbd { display:flex; align-items:center; justify-content:center; min-width:30px; height:30px; box-sizing:border-box; padding:0 6px;
  font:700 15px/1 sans-serif; color:#14120f; background:#ece4d2; border-radius:5px; box-shadow:0 3px 0 #8a7a5a; }
#g18-keys .ks kbd:first-child { grid-column:2; }
#g18-keys .ks kbd:not(:first-child) { grid-row:2; }   /* 12/18 遊んだ人の声：W の下に A S D を一段で（A が W の右に乗っていた） */
#g18-keys svg { width:34px; height:34px; display:block; }
.g18-key { display:inline-flex; align-items:center; justify-content:center; min-width:28px; height:28px; padding:0 6px; box-sizing:border-box;
  font:700 15px/1 sans-serif; color:#14120f; background:#ece4d2; border-radius:5px; box-shadow:0 3px 0 #8a7a5a; margin-right:6px; }
`;
const SEAL = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" fill="#c9a24a" stroke="#14120f" stroke-width="6"/>' +
  '<circle cx="50" cy="50" r="36" fill="none" stroke="#fff3ba" stroke-width="3"/><path d="M29 52L44 67L72 35" fill="none" stroke="#14120f" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<path d="M29 52L44 67L72 35" fill="none" stroke="#fff3ba" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const WALK = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="22" cy="7" r="4" fill="#ece4d2"/><path d="M21 13L15 24L9 26M21 13L24 23L31 27M20 22L16 33M24 23L27 36M21 14L28 18" fill="none" stroke="#ece4d2" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const MOUSE = '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="4" width="22" height="32" rx="11" fill="#ece4d2"/><path d="M20 4V17M9 17H31" stroke="#14120f" stroke-width="2"/><path d="M20 5V16H10V15A10 10 0 0 1 20 5Z" fill="#e6a23a"/></svg>';
const SPEAR = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5 35L30 10" stroke="#ece4d2" stroke-width="3.4" stroke-linecap="round"/><path d="M28 6L36 4L34 12L29 13Z" fill="#ece4d2"/></svg>';
const HAND = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13 21V9A2.5 2.5 0 0 1 18 9V19M18 17V6A2.5 2.5 0 0 1 23 6V18M23 18V8A2.5 2.5 0 0 1 28 8V20M28 19V13A2.5 2.5 0 0 1 33 13V24C33 31 28 36 21 36C15 36 12 33 9 27L6 21A2.5 2.5 0 0 1 10 19L13 23" fill="none" stroke="#ece4d2" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

let styled = false, stamp = null, keys = null;
// ③ 画面の共通の直し（全端末・戦の外の画面も）。読み込みの時に一度だけ足す（?g1218=0 で前）
//   ・開戦の札：読み物の箱が空のまま伸び、携帯の横で字と「戦いを始める」の間に大きな黒い隙間が出た（12/18 照らし 932×430）。中身の高さに縮める
const BASE_CSS = `
#hud #intro > .card { height:auto !important; min-height:0 !important; }
#hud #intro > .card > .intro-reading { flex:0 1 auto !important; }
html.touch #tc .stick.idle { opacity:.85 !important; }   /* 初めて歩くまでの待ちの輪（touch.js）は静かな間も薄めない */
`;
if (G1218 && typeof document !== 'undefined' && !document.getElementById('g18-base')) { const b = document.createElement('style'); b.id = 'g18-base'; b.textContent = BASE_CSS; document.head.appendChild(b); }
export const g18css = () => { if (styled) return; styled = true; const st = document.createElement('style'); st.id = 'g18-css'; st.textContent = CSS; document.head.appendChild(st); };
const seen = new WeakMap();

// ① 済んだ目標の数が増えた時だけ印を押す（戦の始めの数は覚えるだけ）
export function stampTick(rt, done) {
  if (!G1218 || !rt) return;
  const prev = seen.get(rt);
  seen.set(rt, done);
  if (prev == null || done <= prev || rt.over) return;
  g18css();
  if (!stamp) { stamp = document.createElement('div'); stamp.id = 'g18-stamp'; stamp.setAttribute('aria-hidden', 'true'); stamp.innerHTML = SEAL; document.body.appendChild(stamp); }
  stamp.classList.remove('on'); void stamp.offsetWidth; stamp.classList.add('on');
}

// 押すキーの絵（パソコンだけ。指の端末と道場は今のまま）
export const keyCap = () => (G1218 && !isTouch ? `<kbd class="g18-key" aria-hidden="true">${cap(S.binds?.use || 'KeyE')}</kbd>` : '');

const cap = (code) => String(code || '').replace(/^Key/, '').replace(/^Digit/, '').replace(/^Shift(Left|Right)$/, 'Shift');
const st = new WeakMap();
// ② パソコンだけ。戦の始めから出し、歩いて（6m）突いたら、または 40 秒で消す
export function pcKeysTick(rt) {
  if (!G1218 || isTouch || !rt || rt.def?.town || rt.def?.dojo || rt.def?.noPcKeys) { if (keys && !keys.hidden) keys.hidden = true; return; }
  const u = rt.player?.u;
  let s = st.get(rt);
  if (!s) { s = { x: u?.pos.x || 0, z: u?.pos.z || 0, walked: false, hit: false, t0: rt.t, done: false }; st.set(rt, s); }
  if (s.done) return;
  if (u && !s.walked && Math.hypot(u.pos.x - s.x, u.pos.z - s.z) > 6) s.walked = true;
  if (u && !s.hit && (u.swing || u.pAtk || (rt.stats?.kills || 0) > 0)) s.hit = true;
  const hide = rt.over || (s.walked && s.hit) || rt.t - s.t0 > 40;
  if (!keys) {
    g18css(); keys = document.createElement('div'); keys.id = 'g18-keys'; keys.setAttribute('role', 'img');
    keys.setAttribute('aria-label', '操作：歩く・突く・取る');
    const b = S.binds || {};
    keys.innerHTML = `<div class="it"><div class="ks"><kbd>${cap(b.forward || 'KeyW')}</kbd><kbd>${cap(b.left || 'KeyA')}</kbd><kbd>${cap(b.back || 'KeyS')}</kbd><kbd>${cap(b.right || 'KeyD')}</kbd></div>${WALK}</div>` +
      `<div class="it">${MOUSE}${SPEAR}</div><div class="it"><kbd>${cap(S.binds?.use || 'KeyE')}</kbd>${HAND}</div>`;
    (rt.hud?.root || document.body).appendChild(keys);   // 戦の札の入れ物の中へ（戦を出ると一緒に隠れる）
  }
  if (hide) { s.done = true; keys.classList.add('out'); setTimeout(() => { if (keys && keys.classList.contains('out')) keys.hidden = true; }, 600); return; }
  if (keys.hidden || keys.classList.contains('out')) { keys.hidden = false; keys.classList.remove('out'); }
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
  const av = [...document.querySelectorAll(SPACE_AVOID)].filter((e) => e !== el && !el.contains(e) && !e.contains(el))
    .map((e) => e.getBoundingClientRect()).filter((q) => q.width > 0 && q.height > 0);
  const free = (x, y) => x >= 4 && y >= 4 && x + bw <= w - 4 && y + bh <= h - 4 && !av.some((q) => q.left - 8 < x + bw && q.right + 8 > x && q.top - 8 < y + bh && q.bottom + 8 > y);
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
