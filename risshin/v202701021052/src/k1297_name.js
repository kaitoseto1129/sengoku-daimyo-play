// K1297（kaito 12/21「対戦している時でも、なんの戦いかがすぐにわかるように下などに名前を記すべき」）：
//   戦の間、画面の下の真ん中に戦の名（例「長島一向一揆」）を小さく出す。命の棒・指の輪・右下の釦に重ならない下の真ん中。
//   戦が終わった後・止めた画面・地図・写真の時は隠す。毎コマは見えるかどうかを比べるだけ。?k1297=0 で前
import { BATTLES } from './state.js';
import { F72LEAK } from './f72_rows.js';
const ON = typeof location === 'undefined' || !/[?&]k1297=0(&|$)/.test(location.search);
// K1379（kaito 12/23「何の戦いかをどこかわかりやすく、邪魔にならない所に」）：下の真ん中の小さな札では気づかない→左上の釦の列のすぐ下に、大きめの札（金の縁・家紋の点）で出す。?k1379=0 で前
const K79 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1379') : /[?&]k1379=0/.test(location.search));
let el = null, shownFor = null, vis = false, nextT = 0, lastRt = null;
function make() {
  if (el || typeof document === 'undefined') return el;
  const css = document.createElement('style');
  css.textContent = '#k1297-name{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 8px);transform:translateX(-50%);z-index:30;pointer-events:none;'
    + 'padding:3px 14px;border-radius:4px;background:rgba(var(--iro-sumi-c,20,18,15),.62);border:1px solid rgba(var(--iro-kin-2-c,230,199,122),.45);color:var(--iro-washi,#f1e6c8);font:700 13px/1.4 var(--display,serif);letter-spacing:.14em;white-space:nowrap;text-shadow:0 1px 2px #000}'
    + '#k1297-name[hidden]{display:none}'
    // 12/25 kasanari：長押しの作業の釦（大筒など）が下の真ん中の戦の名に乗った。作業の釦が出ている間は名を引っ込める。
    //   切り欠きのある画面では作業の釦が命の札の右端に乗ったので、左の切り欠きの幅の分だけ右へ寄せる（切り欠きの無い画面は動かない）。?kasanari=0 で前
    + 'html.tc-kasanari body:has(#prompt.work-action:not([hidden])) #k1297-name{visibility:hidden}'
    + 'html.touch.tc-kasanari body:not(:has(#tc .mzone.sw)) #hud#hud > #prompt.work-action:not([hidden]):not(.door-work){left:max(var(--door-work-x,16px),calc(34vw + 8px + env(safe-area-inset-left,0px) * .45)) !important}';
  if (K79) css.textContent += '#k1297-name.k79{left:max(12px,env(safe-area-inset-left,0px));bottom:auto;top:64px;transform:none;padding:5px 14px 5px 12px;font-size:17px;letter-spacing:.16em;color:var(--iro-kin-1,#f6e3a8);background:linear-gradient(90deg,rgba(var(--iro-sumi-c,20,16,10),.82),rgba(var(--iro-sumi-c,20,16,10),.5));border:0;border-left:3px solid var(--iro-kin,#c9a95a);border-radius:2px}'
    + '@media (max-height:430px){#k1297-name.k79{font-size:15px;padding:3px 12px 3px 10px}}';
  document.head.appendChild(css);
  el = document.createElement('div'); el.id = 'k1297-name'; el.hidden = true; if (K79) el.className = 'k79'; el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
  return el;
}
const open = (id) => { const e = document.getElementById(id); return !!e && !e.hidden && e.offsetParent !== null; };
export function nameTick(rt) {
  if (!ON || typeof document === 'undefined') return;
  // 12/23 念のための軽くする直し（測ると一コマ 0.02ms ほどで、姉川 +17% の元ではない）：下の open の offsetParent は読むたびに画面の並べ直しを強いるので、毎コマでなく四分の一秒に一度だけ見る
  const now = performance.now(); if (now < nextT && lastRt === rt) return; nextT = now + 250; lastRt = rt;
  const name = rt?.def?.town || rt?.def?.dojo ? '' : (rt._k1297n ?? (rt._k1297n = (BATTLES[rt.index]?.name || rt?.def?.name || '')));
  const want = !!name && !rt.over && !rt._prologue && !rt.hud?.introWaiting && !open('pause') && !open('bigmap') && !open('intro') && !(rt.hud?.root && /\bphoto\b/.test(rt.hud.root.className));
  if (!want && !vis) return;
  if (!make()) return;
  if (want && shownFor !== name) { el.textContent = name; shownFor = name; }
  if (want !== vis) { el.hidden = !want; vis = want; }
  if (K79 && want) { // 左上の釦（途中保存・音・止める…）の一番下に合わせる。四分の一秒に一度だけ測る
    let b = 0; for (const id of ['side-ctl', 'tc-sound', 'tc-set', 'tc-home']) { const e = document.getElementById(id); if (e && !e.hidden) { const r = e.getBoundingClientRect(); if (r.height && r.left < innerWidth / 2 && r.top < innerHeight / 2) b = Math.max(b, r.bottom); } }
    const t = Math.round((b || 56) + 8) + 'px'; if (el.style.top !== t) el.style.top = t;
  }
}
// 12/23 クラウド F72（K564・?f72leak=1 の時だけ）：上の四分の一秒の控えの lastRt が、戦を出た後も前の戦（rt）を丸ごと掴んでいた（本能寺の出入りのヒープの写しで Battle を掴む道＝ここ）。
//   戦を出る時（battle.js の dispose が nameHide を呼ぶ）に放す。次の戦の一コマ目は控えが無いので、すぐ求め直す（見た目は同じ）
export function nameHide() { if (el && vis) { el.hidden = true; vis = false; } if (F72LEAK) { lastRt = null; nextT = 0; } }
