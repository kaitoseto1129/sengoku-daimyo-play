// K1686（あいみ 12/27）飛ばす釦の共通の部品：右下の決まった所・高さ 56px・金の縁と墨の下地・「▶▶ 飛ばす」。?k1686=0 で前
//   新しく飛ばせる場面を作る時は dressSkip(釦) を一度呼ぶ。置き場と見た目はここだけで直す。
export const K1686 = typeof location === 'undefined' || !/[?&]k1686=0(&|$)/.test(location.search);
export const skipHtml = (label = '飛ばす') => `<span aria-hidden="true">▶▶</span><b>${label}</b>`;

const P = 'right:calc(14px + env(safe-area-inset-right,0px))!important;bottom:calc(14px + env(safe-area-inset-bottom,0px))!important;left:auto!important;top:auto!important;transform:none!important;';
const BOX = 'box-sizing:border-box!important;display:flex!important;align-items:center!important;justify-content:center!important;gap:10px!important;'
  + 'width:auto!important;height:56px!important;min-width:132px!important;max-width:none!important;min-height:56px!important;margin:0!important;padding:0 20px!important;'
  + 'background:#17120c!important;color:#fff1c4!important;border:2px solid #e8c468!important;border-radius:8px!important;'
  + 'box-shadow:0 0 0 2px #0b0806,0 0 0 4px rgba(232,196,104,.6),0 4px 16px rgba(0,0,0,.75)!important;'
  + 'font:700 max(18px,calc(18px * var(--text-scale,1)))/1 sans-serif!important;letter-spacing:.08em!important;white-space:nowrap!important;text-shadow:none!important;cursor:pointer;touch-action:manipulation;';
// 戦の中の札（#skiphint）は戦ごとの様式が多いので、id を重ねて必ず勝たせる。止めている間・選ぶ札の間は隠すまま
const HUD = 'html:root body:not(:has(#pause:not([hidden]))) #hud#hud#hud#hud#hud#hud:not(:has(#choice:not([hidden]))) #skiphint#skiphint#skiphint#skiphint.k1686-skip:not([hidden])';

// K1813（あいみ 12/29「出陣ボタン押して始まっても右下に飛ばすの文字が残されてるから、それ削除して、ロード中画面にしか飛ばすを出さないで」）：
//   戦の中の二つ（進軍の序 .march-skip・待ちの場面 #skiphint）は見せない。Enter の鍵と試しの道具の click はそのまま効く。?k1229tobasu=0 で前
const NAKA0 = typeof location === 'undefined' || !/[?&]k1229tobasu=0(&|$)/.test(location.search);
const KESU = NAKA0 ? `html:root body .march-skip.k1686-skip.k1686-skip.k1686-skip.k1686-skip.k1686-skip,html:root body #hud#hud#hud#hud#hud#hud#hud#hud#hud #skiphint#skiphint#skiphint#skiphint#skiphint#skiphint{display:none!important}` : '';

function css() {
  if (document.getElementById('k1686-css')) return;
  const s = document.createElement('style'); s.id = 'k1686-css';
  s.textContent = `.k1686-skip.k1686-skip.k1686-skip:not([hidden]){${BOX}${P}position:fixed!important;z-index:60!important}
.k1686-skip.k1686-skip>b{font:inherit;color:inherit}.k1686-skip>span{font-size:.85em;color:#e8c468}
.k1686-skip:focus-visible{outline:3px solid #fff!important;outline-offset:5px}
${HUD}{${BOX}${P}position:fixed!important;z-index:60!important;visibility:visible!important;opacity:1!important;pointer-events:auto!important}
html.touch #skiphint.k1686-skip::before{content:none!important}
/* 指の端末で「突く」の丸が出ている間は、同じ右端で丸の上へ（重ねない） */
html.touch body:has(#tc:not([hidden]) [data-b="atk"]:not([hidden])) :is(.march-skip.k1686-skip,#skiphint#skiphint#skiphint#skiphint#skiphint#skiphint#skiphint#skiphint#skiphint#skiphint#skiphint#skiphint.k1686-skip){bottom:calc(128px + env(safe-area-inset-bottom,0px))!important}
@media (max-height:520px){#ld-story [data-nv-next]{margin-right:150px!important}}
html .tk .nx.nx{right:calc(150px + env(safe-area-inset-right,0px))}
.k1686-row.k1686-row{position:fixed!important;${P}z-index:60!important;display:flex!important;gap:14px!important}
.k1686-row.k1686-row>.k1686-skip.k1686-skip.k1686-skip{position:static!important}
${KESU}`;
  document.head.appendChild(s);
}

/* 釦一つを共通の形にする。label は「飛ばす」の字（二つ並ぶ所だけ変える） */
export function dressSkip(el, label = '飛ばす') {
  if (!K1686 || !el || typeof document === 'undefined') return el;
  css(); el.classList.add('k1686-skip'); el.innerHTML = skipHtml(label);
  return el;
}
/* 二つ並ぶ所（飛ばす・全部飛ばす）：入れ物を右下に置く */
export function dressSkipRow(box) {
  if (!K1686 || !box) return;
  box.classList.add('k1686-row');
  for (const b of box.children) dressSkip(b, b.textContent.trim());
}
/* 押すと飛ぶだけで釦が無かった場面に足す */
export function addSkip(parent, onSkip) {
  if (!K1686 || !parent || typeof document === 'undefined') return null;
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', '飛ばす');
  dressSkip(b);
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); onSkip(); });
  parent.appendChild(b);
  return b;
}
