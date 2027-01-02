// K1916（ui_1231.md の2・戦の係 b9・?k1916b=0 で前）：町と問屋と登城の札の見にくい所。字も釦も足さない。
if (typeof document !== 'undefined' && document.head && !/[?&]k1916b=0(&|$)/.test(globalThis.location?.search || '')) {
  const s = document.createElement('style');
  s.id = 'k1916-machi';
  s.textContent = `
/* 携帯の武具屋：姿が場所を取り、開いた画面に品が一つも映らなかった → 姿は左に小さく、品を右に */
@media (max-height: 500px) and (orientation: landscape) {
  #screen .base .tw-content #tw-panel:has(> canvas#pv) { display: grid; grid-template-columns: 132px minmax(0, 1fr); column-gap: 12px; align-content: start; }
  #screen .base #tw-panel:has(> canvas#pv) > * { grid-column: 2; }
  #screen .base #tw-panel > canvas#pv { grid-column: 1; grid-row: 1 / span 12; width: 132px; height: 180px; margin: 0; position: sticky; top: 0; align-self: start; }
  #screen .base #tw-panel > canvas#pv + p.note { display: none; }
}
/* パソコンの武具屋：姿と案内で一画面が埋まり、品は下の端にかかるだけ → 姿を左に、品を右に */
@media (min-height: 501px) and (min-width: 1000px) {
  #screen .base #tw-panel:has(> canvas#pv) { display: grid; grid-template-columns: 220px minmax(0, 1fr); column-gap: 16px; align-content: start; }
  #screen .base #tw-panel:has(> canvas#pv) > * { grid-column: 2; }
  #screen .base #tw-panel > canvas#pv { grid-column: 1; grid-row: 1 / span 12; width: 220px; height: 380px; margin: 0; position: sticky; top: 0; align-self: start; }
  #screen .base #tw-panel > canvas#pv + p.note { display: none; }
}
/* 大きいパソコンの城下：中身が幅の六割で字が小さい → 幅八割・本文 18px 以上（zoom 一つ） */
@media (min-width: 1500px) and (min-height: 800px) {
  #screen .base { zoom: 1.39; max-width: 920px; grid-template-columns: 190px minmax(0, 1fr); gap: 20px; padding-block: 8px; }
  #screen .base:has(canvas#pv) .th { display: none; }   /* 武具屋は町の絵を畳んで、品を初めから見せる */
  #screen .base:has(canvas#pv) .tw-tabg .gl { display: none; }
  #screen .base .nx { font-size: 13px; }
}
/* 城下の札の間 7px → 8px 以上 */
#screen .base .tw-tabg, #screen .base .tw-tabg .grp { row-gap: 9px; column-gap: 9px; }
/* パソコンの問屋：品の札が小さく下半分が空く → 札を大きく */
@media (min-height: 800px) and (min-width: 1200px) { html body .tny.k2.k1860 .tny-list { zoom: 1.4; } }
/* 問屋：選んだ部類の札の字の比 2.9 → 5 前後。札の間 4px → 8px */
html body .tny.k2 .tny-tabs button[aria-selected=true] { background: linear-gradient(#9a5208, #7a3f06); color: #fff8e8; }
html body .tny.k2.k1860 .tny-tabs, html body .tny.k2 .tny-tabs { gap: 8px; }
html body .tny.k2 .tny-row2 { gap: 8px; }
@media (max-height: 500px) { html body .tny.k2 .tny-main { padding-top: 3px; } }
html body .tny.k2 .tny-stamp { background: #f4efe3; }
@media (min-height: 700px) { html body .tny.k2.k1860 .tny-note { -webkit-line-clamp: 4; } }
/* 登城の札：まだの日の数字の比 4.1 → 5 以上 */
html body .tj .tj-c:not(.on):not(.big) { color: #5f4c30; }
`;
  document.head.appendChild(s);
}
