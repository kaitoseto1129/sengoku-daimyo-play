// K1504（kaito 12/25「ここの二つ理解して組み込んでみて」UX の本 図4.7・4.8）：操作を覚えさせず、要る時に要る所だけ押す物を絵で見せる。
//   ① 話せる人・取れる物・空馬・門などの届く内に入った時だけ、その物の横に押す鍵の絵を一つ。離れたら消す（長押しの物は縁の輪が満ちる）
//   ② 斬り合いの最中だけ、右下に今使える手を二つまで（突く＋、狙われている時は守る／そうでなければ持ち替え）。戦っていない時は消す
//   パソコン＝鍵盤とマウスの絵、操作器＝四つの釦のうち押す一つと引き金の絵、指の端末＝今ある釦の縁が静かに光る（点滅はしない）。字は使わない。
//   指の端末で押せる釦がどこにも出ていない時だけ、物の横の札を指の絵にして、その札を押せるようにする（首・馬は今の決まりのまま足さない）。
//   近付きの判定は今ある E の判定（nearestInteract）をそのまま使う。?try=1 の裏（?k1504=0 で前）。
import { S } from './settings.js';
import { isTouch } from './touch.js';
import { groundAt } from './floors.js';

export const K1504 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1504') : true);

const INK = '#14120f', PAPER = '#ece4d2', GOLD = '#e8c77a';
const CSS = `
#k04-near, #k04-hand { position:fixed; z-index:27; pointer-events:none; opacity:0; visibility:hidden; transition:opacity .16s, visibility 0s .16s; }
#k04-near.on, #k04-hand.on { opacity:1; visibility:visible; transition:opacity .16s; }
#k04-near { left:0; top:0; width:46px; height:46px; margin:-23px 0 0 -23px; will-change:transform; }
#k04-near > i { position:absolute; inset:0; border-radius:12px; background:rgba(12,9,6,.78); border:1.5px solid var(--iro-kin, #c2a25a); box-sizing:border-box; }
#k04-near.hold > i { border-radius:50%; border:0; padding:3px; background:conic-gradient(var(--iro-kin-1, #fff0bd) calc(var(--p, 0) * 1turn), rgba(194,162,90,.5) 0); }
#k04-near.hold > i::before { content:''; display:block; width:100%; height:100%; border-radius:50%; background:rgba(12,9,6,.92); }
#k04-near > b, #k04-hand .k { display:flex; align-items:center; justify-content:center; }
#k04-near > b { position:absolute; inset:0; }
#k04-near kbd, #k04-hand kbd { display:flex; align-items:center; justify-content:center; min-width:27px; height:27px; padding:0 5px; box-sizing:border-box;
  font:700 16px/1 sans-serif; color:var(--iro-sumi, ${INK}); background:var(--iro-washi, ${PAPER}); border-radius:5px; box-shadow:0 3px 0 #8a7a5a; }
#k04-near svg { width:32px; height:32px; display:block; }
#k04-hand { right:calc(22px + env(safe-area-inset-right, 0px)); bottom:calc(26px + env(safe-area-inset-bottom, 0px)); display:flex; gap:10px; }
#k04-hand .k { gap:5px; height:46px; padding:0 9px; border-radius:10px; background:rgba(12,9,6,.72); border:1px solid rgba(194,162,90,.6); }
#k04-hand svg { width:30px; height:30px; display:block; }
html.touch body #tc#tc [data-k04="1"], html.touch #hud #prompt[data-k04="1"], html.touch #mission-goal[data-k04="1"] { box-shadow:0 0 0 3px var(--iro-kin-1, #fff0bd), 0 0 16px 5px rgba(232,199,122,.75) !important; }
html.touch #k04-near { width:54px; height:54px; margin:-27px 0 0 -27px; }
html.touch #k04-near.on { pointer-events:auto; touch-action:none; }
html.touch #k04-near svg { width:36px; height:36px; }
body.rm :is(#k04-near, #k04-hand), html.reduce-motion :is(#k04-near, #k04-hand) { transition:none; }
`;
const svg = (s) => `<svg viewBox="0 0 40 40" aria-hidden="true">${s}</svg>`;
const mouse = (right) => svg(`<rect x="9" y="4" width="22" height="32" rx="11" fill="${PAPER}"/><path d="${right ? 'M20 5V16H30V15A10 10 0 0 0 20 5Z' : 'M20 5V16H10V15A10 10 0 0 1 20 5Z'}" fill="#c98a2c"/><path d="M20 4V17M9 17H31" stroke="${INK}" stroke-width="2"/>`);
// 操作器の右の四つの釦：押す一つだけ金に満たす（0 下・1 右・2 左・3 上）。どの会社の操作器でも場所は同じ
const pad4 = (n) => svg([[20, 31], [31, 20], [9, 20], [20, 9]].map(([x, y], i) => i === n ? `<circle cx="${x}" cy="${y}" r="7.5" fill="${GOLD}"/>` : `<circle cx="${x}" cy="${y}" r="5" fill="none" stroke="${PAPER}" stroke-width="2" opacity=".7"/>`).join(''));
const TRIG = svg(`<path d="M11 32V17C11 9 17 5 25 5C29 5 31 8 30 12L28 32Z" fill="${GOLD}" stroke="${INK}" stroke-width="1.5"/><path d="M6 36H34" stroke="${PAPER}" stroke-width="3" stroke-linecap="round"/>`);
const SPEAR = svg(`<path d="M5 35L29 11" stroke="${PAPER}" stroke-width="3.4" stroke-linecap="round"/><path d="M27 7L37 3L33 13L28 14Z" fill="${PAPER}"/>`);
// 受ける：横に構えた柄に、上から来る刃が当たって止まる
const GUARD = svg(`<path d="M4 27L36 21" stroke="${PAPER}" stroke-width="4" stroke-linecap="round"/><path d="M27 4L20 19" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/><path d="M13 13L16 18M29 15L25 18" stroke="${GOLD}" stroke-width="2" stroke-linecap="round"/>`);
// 押す指：指先の下に小さな輪
const TAP = svg(`<circle cx="17" cy="11" r="8" fill="none" stroke="${GOLD}" stroke-width="2.4"/><path d="M15 25V11A2.500 2.500 0 0 1 20 11V20L29 22C32 23 33 25 32 28L30 36H18L11 28C9 25 12 23 15 26Z" fill="${PAPER}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`.replaceAll('2.500', '2.5'));
const ARMS = {
  spear: SPEAR,
  sword: svg(`<path d="M12 28C20 23 29 15 35 5C24 10 15 18 9 25Z" fill="${PAPER}"/><path d="M7 22L15 30" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/><path d="M10 27L4 35" stroke="${PAPER}" stroke-width="4" stroke-linecap="round"/>`),
  gun: svg(`<path d="M4 32L10 22L36 8" fill="none" stroke="${PAPER}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 22L19 27" stroke="${GOLD}" stroke-width="3" stroke-linecap="round"/>`),
  bow: svg(`<path d="M12 4C30 9 31 30 12 36" fill="none" stroke="${PAPER}" stroke-width="3" stroke-linecap="round"/><path d="M12 4V36" stroke="${PAPER}" stroke-width="1.2"/><path d="M5 20H34M29 15L35 20L29 25" fill="none" stroke="${GOLD}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>`),
};
const ARM_KEY = { spear: '1', sword: '2', gun: '3', bow: '4' };
const cap = (code) => String(code || '').replace(/^(Key|Digit|Arrow)/, '').replace(/^Shift(Left|Right)$/, 'Shift');

let near = null, hand = null, ring = null, face = null, seen = 0, slowAt = 0, dup = false, nearKey = '', handKey = '', stick = 0, second = '', px = -1, py = -1, pct = -1;
let hudRef = null, tapId = '';
let lit = [];   // 指の端末で縁を光らせている釦
const pt = { x: 0, y: 0, behind: false };
const on = (el, v) => { if (el._on !== v) { el._on = v; el.classList.toggle('on', v); } };
const build = () => {
  const s = document.createElement('style'); s.id = 'k04-css'; s.textContent = CSS; document.head.appendChild(s);
  near = document.createElement('div'); near.id = 'k04-near'; near.setAttribute('aria-hidden', 'true'); near.innerHTML = '<i></i><b></b>'; ring = near.firstChild; face = near.lastChild;
  hand = document.createElement('div'); hand.id = 'k04-hand'; hand.setAttribute('aria-hidden', 'true');
  document.body.append(near, hand);
  if (isTouch) {
    // 押した時に近い物が札の物と同じ時だけ動かす。長押しは作業の札と同じ道（workHoldId）
    const up = () => { if (hudRef && hudRef.workHoldId === tapId) hudRef.workHoldId = null; };
    near.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const rt = hudRef?.rt, it = rt?.nearestInteract();
      if (!rt || rt.over || rt.choice || rt.game?.paused || !rt.player?.u.alive || !it || it.id !== tapId) return;
      if (it.hold) { hudRef.workHoldId = it.id; try { near.setPointerCapture(e.pointerId); } catch (x) { /* 合成の指は掴めない */ } } else rt.interact();
    });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) near.addEventListener(t, up);
    for (const t of ['touchstart', 'touchend', 'click']) near.addEventListener(t, (e) => e.stopPropagation());
    window.addEventListener('blur', up);
  }
  setInterval(() => { if (near && performance.now() - seen > 700) clear(); }, 700);   // 戦を出た・止めた時は残さない
};
const light = (want) => {
  for (const el of lit) if (!want.includes(el)) el.removeAttribute('data-k04');
  for (const el of want) if (!lit.includes(el)) el.setAttribute('data-k04', '1');
  lit = want;
};
const NONE = [];
function clear() { on(near, false); on(hand, false); if (lit.length) light(NONE); }
// 見えているか（親の透け・隠しも見る。古い iPhone にも在る命令だけで。0.2秒に一度しか呼ばない）
const shown = (el) => {
  if (!el || el.hidden || !el.getClientRects().length) return false;
  if (getComputedStyle(el).visibility !== 'visible') return false;
  for (let e = el; e && e !== document.body; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.05) return false;
  return true;
};
const tcBtn = (id) => document.querySelector(`#tc [data-b="${id}"]`);

export function kagiTick(hud, rt) {
  if (!K1504) return;
  if (!near) build();
  const p = rt?.player, u = p?.u, root = hud.root;
  if (!u || !u.alive || rt.over || rt.game?.paused || rt.game?.photo || rt.flags?.departing || hud.bigmap || hud.openingActive || p.radial || p.cmdOpen || root.classList.contains('ending')) { clear(); return; }
  const now = performance.now(); seen = now;
  const slow = now - slowAt > 200; if (slow) slowAt = now;
  const pad = !!hud.padMode, fight = !rt.def?.town && !rt.def?.dojo && p.inCombatT > 0;
  let it = rt.nearestInteract();
  // 手当ては命の棒、名乗りは名乗りの札が示す。狙われている最中は足元の首より守る手を先に見せる
  if (it && (it.id === 'bandage' || it.id === 'nanori' || fight && (rt.army.threats?.length || 0) > 0 && it.id.startsWith('head'))) it = null;
  // ② 二つ目の手：狙われている時は守る、そうでなければ持ち替え。ちらつかないよう一秒は替えない
  const ranged = p.weapon === 'gun' || p.weapon === 'bow';
  let nx = null;
  if (fight && now - stick > 1000) {
    const L = p.weaponList?.() || NONE; nx = L.length > 1 ? L[(L.indexOf(p.weapon) + 1) % L.length] : null;
    const s2 = !ranged && (rt.army.threats?.length || 0) > 0 && !(pad || isTouch && rt.def.noGuardBtn) ? 'guard' : nx && !pad ? nx : '';
    if (s2 !== second) { second = s2; stick = now; }
  }
  if (isTouch) {
    hudRef = hud;
    if (slow) dup = touchLight(it, fight) || !!it && /^(head|horse)/.test(it.id);   // 光る釦がある・首と馬＝札は足さない
    if (it && !dup) tapId = it.id;
    on(near, place(hud, rt, u, dup ? null : it, false));
    return;
  }
  // ① 物の横の鍵。同じ物に鍵の絵の付いた札がもう出ている時は重ねない
  if (slow) dup = !!it && (shown(document.querySelector('#mission-goal:is(.fire-action,.talk-action) .g18-key')) || shown(document.getElementById('prompt')));
  const vis = place(hud, rt, u, dup ? null : it, pad);
  on(near, vis);
  // 物の札が出ている間は、右下は一つだけにする（同時に二つまで）
  if (fight) {
    const s2 = vis ? '' : second, key = (pad ? 'p' : 'k') + p.weapon + s2;
    if (key !== handKey) {
      handKey = key;
      const one = (k, a) => `<div class="k">${k}${a}</div>`;
      hand.innerHTML = one(pad ? TRIG : mouse(false), ARMS[p.weapon] || SPEAR) + (s2 === 'guard' ? one(mouse(true), GUARD) : s2 ? one(`<kbd>${ARM_KEY[s2]}</kbd>`, ARMS[s2]) : '');
    }
  }
  if (hand._on !== fight) hud.rectsT = 0;   // 行き先の印が避ける四角を測り直す
  on(hand, fight);
}

// 札を物の右の横へ置く。画面に見えていれば true
function place(hud, rt, u, it, pad) {
  const q = it ? (typeof it.pos === 'function' ? it.pos() : it.pos) : null;
  let vis = false;
  if (q) {
    const self = Math.hypot(q.x - u.pos.x, q.z - u.pos.z) < 0.4;
    const g = Number.isFinite(q.y) ? q.y : groundAt(rt.world, q.x, q.z, u.pos.y);
    hud.project(q, g + (/^(head|loot|item)/.test(it.id) ? 0.7 : 1.35), rt, pt);
    const W = innerWidth, H = innerHeight;
    vis = !pt.behind && !self && pt.x > 0 && pt.x < W && pt.y > 0 && pt.y < H;
    if (vis) {
      // 物に重ねず右の横へ。右の端では左へ
      const dx = isTouch ? 60 : 44, side = pt.x + dx + 46 > W ? -dx : dx, x = Math.round(pt.x + side), y = Math.round(Math.max(90, Math.min(H - 110, pt.y)));
      if (x !== px || y !== py) { px = x; py = y; near.style.transform = `translate(${x}px,${y}px)`; }
      const key = (isTouch ? 'tap' : pad ? 'pad' : cap(S.binds?.use || 'KeyE')) + (it.hold ? '+' : '');
      if (key !== nearKey) { nearKey = key; near.classList.toggle('hold', !!it.hold); face.innerHTML = isTouch ? TAP : pad ? pad4(2) : `<kbd>${cap(S.binds?.use || 'KeyE')}</kbd>`; }
      const pc = it.hold ? Math.round((rt.holdPct || 0) * 50) / 50 : 0;
      if (pc !== pct) { pct = pc; ring.style.setProperty('--p', pc); }
    }
  }
  return vis;
}

function touchLight(it, fight) {
  const want = []; let hit = false;
  if (it) {
    const goal = document.querySelector('#mission-goal:is(.fire-action,.talk-action)'), el = [/^horse/.test(it.id) ? tcBtn('mount') : tcBtn('use'), goal, document.getElementById('prompt')].find(shown);
    if (el) { want.push(el); hit = true; }
  }
  if (fight) {   // 突く＋（狙われていて守る釦がある時は守る／無ければ持ち替え）
    const g = second === 'guard' && tcBtn('guard'), atk = tcBtn('atk'), two = shown(g) ? g : tcBtn('wpn');
    if (shown(atk)) want.push(atk);
    if (want.length < 2 && shown(two)) want.push(two);
  }
  light(want);
  return hit;
}
