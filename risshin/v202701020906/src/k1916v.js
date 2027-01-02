// K1916（UI 一巡りの残り 2〜9・11・12・?k1916v=0 で前）。字も釦も足さない。
//   折れ：ページに lang="ja" が無く auto-phrase が効かない（Safari はもともと非対応）→ 語のまとまりの間にだけ <wbr> を置く bun() を通す。
import { isEn } from './i18n.js';
export const K1916V = !/[?&]k1916v=0(&|$)/.test(globalThis.location?.search || '');
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ESC[c]);
let SEG = null;
export function phrases(text) {
  SEG = SEG || new Intl.Segmenter('ja', { granularity: 'word' });
  const out = [];
  for (const { segment: s } of SEG.segment(String(text))) {
    const p = out.length ? out[out.length - 1] : null;
    const tail = /^[\s：:、。，．！？!?）」』】・％%]+$/.test(s) || (/^[ぁ-ゖー]+$/.test(s) && p && !/[、。！？!?）」』】・\s（「『【]$/.test(p));
    if (p !== null && (tail || /[（「『【−+＋\s]$/.test(p))) out[out.length - 1] = p + s; else out.push(s);
  }
  return out;
}
// 生の字を受け取り、そのまま innerHTML に入れられる字を返す。英語の時は訳の表が丸ごとの字を引くので分けない
export function bun(text) {
  if (!K1916V || isEn() || typeof Intl === 'undefined' || !Intl.Segmenter) return esc(text);
  return `<span class="k1916v-w">${phrases(text ?? '').map(esc).join('<wbr>')}</span>`;
}
if (K1916V && typeof document !== 'undefined' && document.head) {
  const s = document.createElement('style');
  s.id = 'k1916v';
  s.textContent = `
.k1916v-w{word-break:keep-all;overflow-wrap:anywhere}
/* 問屋：濃い上の帯の赤字（対比 2.5）と、試着と値段の間 0px */
html body .tny.k2 .tny-top .tny-why{color:#f4b9a4}
html body .tny.k2.k1860:not(.k62) .tny-foot{gap:8px}
/* 兜作り（携帯の横）：三段目が少し見えて、下が続くと分かる高さに */
@media (max-height:500px) and (orientation:landscape){html body .kj .sc.tw .th{height:calc((100% - 12px)/2.35)}}
/* パソコン：ホームの上の帯と戦の一覧の字を 16px 以上に */
@media (min-width:1200px) and (min-height:700px){
  html body #screen .topback,html body #screen .hub-purse .zeni,html body #screen .hub-purse .koban,html body #screen .hub-purse #hub-tut,html body #screen #hub-free,
  html body #screen#screen#screen#screen .pk-c.pk-c .pk-no,html body #screen#screen#screen#screen .pk-c.pk-c .pk-yr,html body #screen#screen#screen#screen .pk-c.pk-c .pk-pl,html body #screen#screen#screen#screen .pk-c.pk-c .pk-vs *,html body #screen#screen#screen#screen .pk-c.pk-c .pk-action{font-size:max(16px,calc(16px * var(--text-scale,1)))!important}
}`;
  document.head.appendChild(s);
}
