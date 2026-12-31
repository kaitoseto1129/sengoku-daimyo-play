// 12/18 kaito：遊んだ人の声（PC とスマホ）を共通の部品で一度に直す（?v1218=0 で前）。
//   ① カメラが本人の体の中に入ると、画面の下に黒い塊（自分の兜・胴の裏）が映った → カメラが体の筒・頭の近くに入ったら本人を描かない（player_view.js）
//   ② 任務の札が上で行き先を隠す → 行き先が札の下に来た時は札を薄くし、行き先の印を札の上に出す（mission_pin.js の cardThru）
//      黄色い矢印（画面の端の行き先の印）の向きが跳ねる → 端の印を画面の楕円の上で、なめらかに回す（mission_pin.js の edgeTurn）
//   ③ 最初に歩き方が分からない → 指の端末にも、戦の始めから操作の絵（左で歩く・右で見回す）を出す（touchCoachTick）。左を引く・右を払うと、その絵だけ消える
//   ④ カメラの上下 → 携帯の横持ちでも上下に見回せる幅を広げる（player_camera.js）
//   ⑤ ホームへ戻る釦が無い → 戦の左上の釦の並びに「ホーム」（押すと確かめの札）を足す（hud_side_buttons.js）
//   ⑥ 画面が白や赤になって操作できなくなる → 固まりの見張り（stuckGuard）：止めていないのに戦の時が進まない・倒れたまま札が出ない時に、
//      赤い膜・白い膜を外し、「戦に戻る・この戦を始めからやり直す・ホームへ」の札を出す
//   DOM は一度だけ作って使い回し、毎コマは数を比べるだけ（重さを増やさない）。字は使わず絵で示す（釦の字は何が起きるかだけ）。
import { isTouch } from './touch.js';
import { S, HIDARI, KASANARI, hintSeen, markHint } from './settings.js';

if (typeof location !== 'undefined' && /[?&]k1253=0\b/.test(location.search)) document.documentElement.classList.add('k1253-off');
export const V1218 = typeof location === 'undefined' || !/[?&]v1218=0\b/.test(location.search);

const CSS = `
#v18-coach { position:fixed; inset:0; z-index:27; pointer-events:none; }
#v18-coach[hidden], #v18-coach .pane[hidden] { display:none !important; }
#v18-coach .pane { position:absolute; width:150px; height:150px; transform:translate(-50%,-50%); transition:opacity .5s; }
#v18-coach .pane.out { opacity:0; }
#v18-coach .pane.on-stick .ring { display:none; }
#v18-coach svg { width:100%; height:100%; display:block; overflow:visible; filter:drop-shadow(0 2px 6px rgba(0,0,0,.7)); }
#v18-coach .thumb { animation:v18thumb 2.2s ease-in-out infinite; }
#v18-coach .swipe { animation:v18swipe 2.2s ease-in-out infinite; }
@keyframes v18thumb { 0%,15% { transform:translate(0,0); } 45%,70% { transform:translate(0,-30px); } 100% { transform:translate(0,0); } }
@keyframes v18swipe { 0%,10% { transform:translate(-34px,0); } 45%,60% { transform:translate(34px,0); } 95%,100% { transform:translate(-34px,0); } }
body.rm #v18-coach :is(.thumb,.swipe), html.reduce-motion #v18-coach :is(.thumb,.swipe) { animation:none; }
@media (prefers-reduced-motion:reduce) { #v18-coach :is(.thumb,.swipe) { animation:none; } }
/* K1253（12/20 全戦の遊び H8）：口上の札（#intro）・止めた札・地図の間は指の教えの絵を隠す（札の字に目と⇔が重なり「林美作守」が読めなかった。戦が止まると見張りが回らず絵が残った）。?k1253=0 で前 */
html:not(.k1253-off) body:has(:is(#intro:not([hidden]), #pause:not([hidden]), #screen:not([hidden]))) #v18-coach { display:none !important; }
.v18-thru { opacity:.22 !important; transition:opacity .25s; }
#v18-stuck { position:fixed; inset:0; z-index:90; display:grid; place-items:center; background:rgba(var(--iro-sumi-0-c,10,9,7),.55); }
#v18-stuck[hidden] { display:none !important; }
#v18-stuck .box { display:flex; flex-direction:column; gap:10px; width:min(320px, calc(100vw - 32px)); padding:16px; box-sizing:border-box;
  background:var(--iro-sumi,#14120f); border:2px solid var(--iro-kin,#c2a25a); border-radius:8px; }
#v18-stuck .btn { min-height:48px; margin:0; }
`;
let styled = false;
export const v18css = () => { if (styled || typeof document === 'undefined') return; styled = true; const st = document.createElement('style'); st.id = 'v18-css'; st.textContent = CSS; document.head.appendChild(st); };

// ③ 指の端末の操作の絵：左に歩く棒（親指が上へ動く・歩く人）、右に見回す指（左右に滑る・目）。字は出さない。
const STICK = '<svg viewBox="-75 -75 150 150" aria-hidden="true"><circle class="ring" r="54" fill="rgba(14,11,8,.35)" stroke="var(--iro-washi,#ece4d2)" stroke-width="3" stroke-dasharray="7 6"/>' +
  '<path d="M0-66L-9-56H9Z" fill="var(--iro-washi,#ece4d2)"/><g class="thumb"><circle r="24" fill="rgba(236,228,210,.85)" stroke="var(--iro-sumi,#14120f)" stroke-width="3"/>' +
  '<g transform="translate(-9 -14) scale(.45)" fill="none" stroke="var(--iro-sumi,#14120f)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><circle cx="22" cy="7" r="4" fill="var(--iro-sumi,#14120f)"/><path d="M21 13L15 24L9 26M21 13L24 23L31 27M20 22L16 33M24 23L27 36M21 14L28 18"/></g></g></svg>';
const LOOK = '<svg viewBox="-75 -75 150 150" aria-hidden="true"><path d="M-58 0H58M-58 0L-46-10M-58 0L-46 10M58 0L46-10M58 0L46 10" fill="none" stroke="var(--iro-washi,#ece4d2)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
  '<g transform="translate(0 -38)"><path d="M-22 0Q0-18 22 0Q0 18-22 0Z" fill="var(--iro-washi,#ece4d2)" stroke="var(--iro-sumi,#14120f)" stroke-width="3"/><circle r="7" fill="var(--iro-sumi,#14120f)"/></g>' +
  '<g class="swipe"><path transform="translate(-14 2) scale(.9)" d="M13 21V9A2.5 2.5 0 0 1 18 9V19M18 17V6A2.5 2.5 0 0 1 23 6V18M23 18V8A2.5 2.5 0 0 1 28 8V20M28 19V13A2.5 2.5 0 0 1 33 13V24C33 31 28 36 21 36C15 36 12 33 9 27L6 21A2.5 2.5 0 0 1 10 19L13 23" fill="var(--iro-washi,#ece4d2)" stroke="var(--iro-sumi,#14120f)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>';
let coach = null, thruCard = null;
// 12/27 文句表の束4（docs/specs/monku_taba4_1227.md）：目・⇔・手の絵が何分も消えない（10 件）。根＝消えるのは「左を 30px 引き、かつ右を一度に 80px 払った」時か実の 45 秒で、
//   しかも戦ごとに一から出し直す。→ 遊べる 20 秒（実の時か戦の時の早い方）で消し、一度済んだらその端末では二度と出さない（保存とは別の、今ある手ほどきの覚え）。?try=1 か ?mk1227d=1 で入・?mk1227d=0 で前
const MK4C = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('mk1227d');   /* 12/29：皆の既定へ（index.html の MK・?mk1227d=0 で前） */
const mk4SeenGet = () => hintSeen('v18coach');   // 覚えは今ある手ほどきの覚え（settings.js の markHint）に乗せる＝設定の「手ほどきをもう一度」で戻る
const mk4SeenSet = () => { if (!hintSeen('v18coach')) markHint('v18coach'); };
const drag = { on: false, move: false, look: false };
const FUDAMIGI = typeof location === 'undefined' || !/[?&]fudamigi=0\b/.test(location.search);
// 待ちの輪の四角（行き先の端の印が輪に重ならないよう mission_pin.js が避ける。毎コマ測り直さず、ここで一度測った物を使う）
export const STICK_RECT = { on: false, left: 0, right: 0, top: 0, bottom: 0 };
const cst = new WeakMap();
// 12/18 K365 F55（重さ e09 松川）：操作の絵の毎コマの DOM の手間を減らす（出る絵・置き場・消える時は同じ）。?f55coach=1 で入（既定 切）
let F55COACH = typeof location !== 'undefined' && /[?&]f55coach=1(&|$)/.test(location.search);
export function __f55coachSet(v) { const was = F55COACH; F55COACH = !!v; return was; }   // 確かめ用
const F55 = { at: -1e9, sr: null, el: Object.create(null), init: false, wOn: false, W: 0, H: 0 };
function f55el(id) { if (!F55COACH) return document.getElementById(id); let e = F55.el[id]; if (!e || !e.isConnected) e = F55.el[id] = document.getElementById(id); return e; }
function f55pos(el, x, y) { if (el._fx !== x) { el._fx = x; el.style.left = x + 'px'; } if (el._fy !== y) { el._fy = y; el.style.top = y + 'px'; } }
export function touchCoachTick(rt) {
  if (!F55.init) { F55.init = true; if (typeof window !== 'undefined' && window.__apx?.f55coach) F55COACH = true; }   // 確かめ用（APX=f55coach）
  // ② 札の薄さは、印の側が四分の一秒触らなければ戻す（印を畳んだ・戦が替わった時に薄いまま残さない）
  if (thruCard && performance.now() - (thruCard._v18t || 0) > 250) { thruCard.classList.remove('v18-thru'); thruCard._v18 = false; thruCard = null; }
  if (!V1218 || !isTouch || !rt || rt.def?.town || rt.def?.dojo) { if (coach && !coach.hidden) coach.hidden = true; return; }
  const P = rt.player, u = P?.u;
  let s = cst.get(rt);
  if (!s) { s = { x: u?.pos.x || 0, z: u?.pos.z || 0, yaw: P?.yaw || 0, walked: false, looked: false, t0: null, done: MK4C && mk4SeenGet(), bt: null }; cst.set(rt, s); }
  if (!coach) {
    v18css(); coach = document.createElement('div'); coach.id = 'v18-coach'; coach.setAttribute('aria-hidden', 'true');
    coach.innerHTML = `<div class="pane mv">${STICK}</div><div class="pane lk">${LOOK}</div>`;
    document.body.appendChild(coach);
    coach._mv = coach.firstChild; coach._lk = coach.lastChild;
  }
  // 12/18 K365 F55（重さ e09 松川・?f55coach=1 で入、既定 切）：済んだ後は毎コマの DOM 探しをしない・四つの要素は控えを使う
  if (F55COACH && s.done) { STICK_RECT.on = false; if (!coach.hidden) coach.hidden = true; return; }
  const scr = f55el('screen'), pause = f55el('pause'), hud = f55el('hud'), intro = f55el('intro');
  const blocked = rt.over || (scr && !scr.hidden) || (pause && !pause.hidden) || (hud && hud.hidden) || (intro && !intro.hidden) || !u?.alive || !!rt.hud?.openingActive || !!rt.game?.photo
    || (MK4C && (!!rt.veiled || (() => { const ld = f55el('loading'); return !!ld && !ld.hidden; })()));   // 束4：暗い幕・読み込みの札の上に絵だけ浮かせない
  if (s.done || blocked) { STICK_RECT.on = false; if (!coach.hidden) coach.hidden = true; return; }
  // 本人の指で動かした時だけ数える（開戦の進軍・カメラの向き直しで消えないように）：画面の左（入れ替え時は右）を 30px 引いた・右を横に 80px 払った
  if (!drag.on) {
    drag.on = true;
    const pts = new Map();
    addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') pts.set(e.pointerId, { x: e.clientX, y: e.clientY, left: (e.clientX < innerWidth / 2) !== !!S.touchSwap }); }, true);
    addEventListener('pointermove', (e) => { const q = pts.get(e.pointerId); if (!q) return;
      if (q.left && Math.hypot(e.clientX - q.x, e.clientY - q.y) > 30) drag.move = true;
      if (!q.left && Math.abs(e.clientX - q.x) > 80) drag.look = true; }, true);
    const up = (e) => pts.delete(e.pointerId); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  }
  // 45 秒は遊べる間だけ数える（開戦の絵・布陣図の間や、遅い端末の始めで先に尽きない）
  const now = performance.now(); if (s.t0 == null) { s.t0 = 0; s.at = now; } s.t0 += Math.min(250, now - s.at); s.at = now;
  if (s.fresh !== false) { s.fresh = false; drag.move = drag.look = false; }
  if (!s.walked && drag.move) s.walked = true;
  if (!s.looked && drag.look) s.looked = true;
  if (MK4C && s.bt == null) s.bt = rt.t || 0;
  const tOut = MK4C ? (s.t0 > 20000 || (rt.t || 0) - s.bt > 20) : s.t0 > 45000;   // 進軍の序では戦の時が止まるので、実の時で数える（束4：遊べる 20 秒・戦の時でも数える）
  if ((s.walked && s.looked) || tOut) { s.done = true; coach.hidden = true; if (MK4C) mk4SeenSet(); return; }
  // F55：画面の幅と高さは毎コマ innerWidth を読まず（前のコマの置き場の書き換えの後に読むと、そのたびに配置の計算をやり直していた＝この関数の手間の九割）、
  //   大きさが変わった時の知らせで覚えた値を使う。hidden も変わる時だけ書く
  if (!F55COACH) coach.hidden = false; else if (coach.hidden) coach.hidden = false;
  if (F55COACH && !F55.wOn) { F55.wOn = true; F55.W = innerWidth; F55.H = innerHeight; const rs = () => { F55.W = innerWidth; F55.H = innerHeight; F55.at = -1e9; }; addEventListener('resize', rs); addEventListener('orientationchange', rs); window.visualViewport?.addEventListener?.('resize', rs); }
  // 置き場：歩く棒は左の下寄り（命の札の上）、見回しは右の真ん中寄り（攻めの丸の上）。左右の入れ替え（touchSwap）に合わせる
  const W = F55COACH ? F55.W : innerWidth, H = F55COACH ? F55.H : innerHeight, swap = !!S.touchSwap;
  const lx = Math.round(Math.max(120, W * 0.16)), ly = Math.round(H * 0.56), rx = Math.round(W - Math.max(150, W * 0.2)), ry = Math.round(H * 0.42);
  const mv = coach._mv, lk = coach._lk;
  // 12/25 右上の任務の札が全部の行を見せて下へ伸びると、目の絵が札の末の数に乗った。下へ下げると⇔と手が「降りる」に真っすぐ乗るので、
  //   札に掛かる時だけ右の空き（小地図の下・札の右）へ少し小さくして置く。絵の幅は中心から左右 60・上 50・下 36（150 の枠の時）。
  //   測るのは半秒に一度。左右の入れ替え（touchSwap）は絵が左なので動かさない（?fudamigi=0 で前）
  if (FUDAMIGI && !(now - coach._fudaAt < 500 && coach._fudaW === W && coach._fudaSwap === swap)) {
    coach._fudaAt = now; coach._fudaW = W; coach._fudaSwap = swap; coach._fuda = null;
    const card = !swap && document.getElementById('h-prog')?.getBoundingClientRect();
    if (card && card.height && card.left < rx + 60 && card.right > rx - 60 && card.bottom > ry - 50) {
      let m = null; for (const id of ['jk-map', 'minimap']) { const q = document.getElementById(id)?.getBoundingClientRect(); if (q && q.width) { m = q; break; } }
      const size = 140, k = size / 150;   // 札の右と画面の端の間（120px）に 112px の絵を入れる
      coach._fuda = { size, x: Math.round(Math.min(W - 60 * k - 2, Math.max(card.right + 60 * k + 2, m ? m.left + m.width / 2 : W))), y: Math.round((m ? m.bottom : 112) + 6 + 50 * k) };
    }
    // 12/25 kasanari：三方ヶ原の右上の目標は別の札（#mk-goals）で、地図の下に右端まで伸びる。目の絵が字に乗るので、札に掛かる時だけ札の左へ（?kasanari=0 で前）
    else if (KASANARI && !swap) {
      const q = document.getElementById('mk-goals')?.getBoundingClientRect(), k = 140 / 150;
      if (q && q.height && q.left < rx + 60 && q.right > rx - 60 && q.bottom > ry - 50 && q.top < ry + 36) coach._fuda = { size: 140, x: Math.round(q.left - 6 - 60 * k), y: Math.round(Math.max(q.top, 70) + 50 * k) };
    }
  }
  // 12/25 左右の入れ替え：目の絵は左の丸（降りる・指図）の上へ、待ちの輪が無い時の歩く絵は右の任務の札の下へ。測るのは半秒に一度（?hidari=0 で前）
  if (HIDARI && swap && !(now - coach._hidAt < 500 && coach._hidW === W && coach._hidH === H)) {
    coach._hidAt = now; coach._hidW = W; coach._hidH = H;
    let top = 1e9;
    for (const e of document.querySelectorAll('#tc .tb')) { const q = e.getBoundingClientRect(); if (q.width && q.top > H * 0.25 && q.left < W / 2) top = Math.min(top, q.top); }
    const card = document.getElementById('h-prog')?.getBoundingClientRect();
    const under = card && card.height && card.left < rx + 60 && card.right > rx - 60;
    // 絵は中心から上へ 50・下へ 36。丸との間は 8px
    coach._hid = { lk: Math.min(ly, Math.floor(top) - 45), mv: under ? Math.max(ly, Math.round(card.bottom) + 76) : ly };
  }
  const hid = HIDARI && swap ? coach._hid : null;
  const fd = FUDAMIGI ? coach._fuda : null;
  const lkX = fd ? fd.x : (swap ? lx : rx), lkY = fd ? fd.y : hid ? hid.lk : (swap ? ly : ry), mvY = hid ? hid.mv : (swap ? ry : ly), lkS = fd ? fd.size + 'px' : '';
  if (lk._size !== lkS) { lk._size = lkS; lk.style.width = lk.style.height = lkS; }
  // 待ちの輪（touch.js・?g1218=0 で前）が出ている時は、その輪の上に親指の動きだけを重ねる（輪を二つ出さない）
  // F55：待ちの輪の四角は毎コマ測らず（測るたびに字の配置の計算を起こす）、四分の一秒ごとに測り直す。間は前の四角を使う
  let sr;
  if (F55COACH && now - F55.at < 250) sr = F55.sr;
  else { const stick = document.querySelector('#tc .stick.idle:not([hidden])'); sr = stick && stick.offsetParent !== null ? stick.getBoundingClientRect() : null; if (F55COACH) { F55.at = now; F55.sr = sr; } }
  const onStick = !!(sr && sr.width > 0);
  STICK_RECT.on = onStick; if (onStick) { STICK_RECT.left = sr.left - 8; STICK_RECT.right = sr.right + 8; STICK_RECT.top = sr.top - 8; STICK_RECT.bottom = sr.bottom + 8; }
  if (mv._on !== onStick) { mv._on = onStick; mv.classList.toggle('on-stick', onStick); }
  if (F55COACH) {   // F55：置き場と薄さは変わった時だけ書く（同じ値を毎コマ書いて配置を汚さない）
    const mx = onStick ? Math.round(sr.left + sr.width / 2) : (swap ? rx : lx), my = onStick ? Math.round(sr.top + sr.height / 2) : mvY;
    f55pos(mv, mx, my); f55pos(lk, lkX, lkY);
    if (mv._out !== s.walked) { mv._out = s.walked; mv.classList.toggle('out', s.walked); }
    if (lk._out !== s.looked) { lk._out = s.looked; lk.classList.toggle('out', s.looked); }
    return;
  }
  if (onStick) { mv.style.left = Math.round(sr.left + sr.width / 2) + 'px'; mv.style.top = Math.round(sr.top + sr.height / 2) + 'px'; }
  else { mv.style.left = (swap ? rx : lx) + 'px'; mv.style.top = mvY + 'px'; }
  lk.style.left = lkX + 'px'; lk.style.top = lkY + 'px';
  mv.classList.toggle('out', s.walked); lk.classList.toggle('out', s.looked);
}

// ② 行き先が任務の札の下に来たら札を薄くし、札を避けずに印を出す。毎コマ同じ四角で比べるだけ
// 12/25 mi-d（司令塔「樫井の任務の札の字に、矢印と旗の印が被っている」）：札を薄くして旗の印を字の上に重ねるのをやめ、札はいつも読めるままにする（樫井 47秒：行軍の間ずっと任務の字が読めなかった）。
//   行き先が札の下に来た時は、印を札のすぐ下へ出して上向きの矢印で「この先」と示す（goal_sign.js）。端のピンは札を避ける（mission_pin.js）。全戦共通・?k1225fuda=0 で前
export const K1225FUDA = typeof location === 'undefined' || !/[?&]k1225fuda=0(&|$)/.test(location.search);
export function cardUnder(rect, sx, sy) { return !!rect && sx > rect.left - 30 && sx < rect.right + 30 && sy > rect.top - 70 && sy < rect.bottom + 20; }
export function cardThru(card, rect, sx, sy, on, sign = false) {
  if (!V1218 || !card) return false;
  if (K1225FUDA) { if (card._v18) { card._v18 = false; card.classList.remove('v18-thru'); } return false; }
  // K1348：頭上の▼（goal_sign.js）が札の下に来て薄くしている間は、ピンの側の「戻す」で濃さを行き来させない
  if (!sign && card._gsThru && performance.now() - card._gsThru < 250) return true;
  const under = on && rect && sx > rect.left - 30 && sx < rect.right + 30 && sy > rect.top - 70 && sy < rect.bottom + 20;
  card._v18t = performance.now();
  if (card._v18 !== under) { card._v18 = under; v18css(); card.classList.toggle('v18-thru', !!under); }
  if (under) thruCard = card;
  return !!under;
}

// ② 画面の端の行き先の印：向きを一気に変えず、毎秒およそ 5 の速さで寄せる（行き先が変わった時はすぐ合わせる）
export function edgeTurn(el, a, key) {
  if (!V1218) return a;
  const now = performance.now();
  if (el._v18key !== key || el._v18a == null || now - (el._v18t || 0) > 600) { el._v18key = key; el._v18a = a; el._v18t = now; return a; }
  const dt = Math.min(0.1, (now - el._v18t) / 1000); el._v18t = now;
  let d = a - el._v18a; d = Math.atan2(Math.sin(d), Math.cos(d));
  el._v18a += d * Math.min(1, dt * 5);
  return el._v18a;
}

// ⑥ 固まりの見張り：一秒ごとに見る。止めていない戦で、①戦の時が四秒進まない（描く・動く輪が止まった）②本人が倒れて十二秒たっても
//   やり直しの札も結果も出ない、のどちらかで、赤・白の膜を外して三つの釦の札を出す。押せば必ず抜けられる。
let guard = null;
export function stuckGuard(game, { resume, retry, home }) {
  if (!V1218 || guard || typeof document === 'undefined') return;
  v18css();
  const el = document.createElement('div'); el.id = 'v18-stuck'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = '<div class="box"><button type="button" class="btn primary" data-k="go">戦に戻る</button><button type="button" class="btn" data-k="retry">この戦を始めからやり直す</button><button type="button" class="btn" data-k="home">ホームへ戻る</button></div>';
  document.body.appendChild(el);
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  const close = () => { el.hidden = true; g.lastT = null; g.downAt = null; g.quietUntil = performance.now() + 15000; };
  el.querySelector('[data-k=go]').onclick = () => { close(); try { resume(); } catch (e) { /* 戻れない時は下の二つ */ } };
  el.querySelector('[data-k=retry]').onclick = () => { close(); retry(); };
  el.querySelector('[data-k=home]').onclick = () => { close(); home(); };
  const g = guard = { el, lastT: null, sameN: 0, downAt: null, quietUntil: 0, liveB: null };
  (globalThis.__f56leakHooks ||= []).push((b) => { if (g.liveB === b) { g.liveB = null; g.lastT = null; g.sameN = 0; } });   // 12/19 F56（?f56leak=1 の時だけ）：前の戦を掴まない
  const clearVeils = () => {
    const v = document.getElementById('vignette'); if (v) v.className = '';
    for (const id of ['wipe', 'dmgdir']) { const w = document.getElementById(id); if (w) w.classList.remove('go', 'show'); }
  };
  setInterval(() => {
    const b = game.battle, hud = document.getElementById('hud');
    if (!b || b.ended || b.over || game.paused || document.hidden || !hud || hud.hidden || performance.now() < g.quietUntil ||
      /[?&](bot|norender)\b/.test(location.search) || game.photo || game.helpOpen) { g.lastT = null; g.sameN = 0; g.downAt = null; return; }
    const scr = document.getElementById('screen'), modal = document.querySelector('dialog[open], #pause:not([hidden]), #intro:not([hidden])');
    if ((scr && !scr.hidden) || modal || b.retryOpen) { g.lastT = null; g.sameN = 0; g.downAt = null; return; }
    if (!el.hidden) return;
    const t = game.renderer?.info?.render?.frame;   // 描いた回数（戦の時は進軍の序・会話で止まる事があるので使わない）
    // この戦で一度でも描きが進んだのを見てから数える（読み込み・支度の間の止まりは数えない）
    const ld = document.getElementById('loading');
    if (ld && !ld.hidden) { g.lastT = null; g.sameN = 0; g.liveB = null; return; }
    if (t != null && g.lastT != null && t !== g.lastT) g.liveB = b;
    g.sameN = t != null && g.lastT != null && t === g.lastT && g.liveB === b ? g.sameN + 1 : 0; g.lastT = t;
    const u = b.player?.u;
    if (u && !u.alive) g.downAt = g.downAt ?? performance.now(); else g.downAt = null;
    if (g.sameN >= 4 || (g.downAt != null && performance.now() - g.downAt > 12000)) { clearVeils(); el.hidden = false; el.querySelector('[data-k=go]').hidden = !(u && u.alive); }
  }, 1000);
}
