// K1702（あいみ 12/27「右上のボタンとか全部小さくて見えにくいから大きくして、オンラインと諸大名の二つの背景に画像を貼って欲しい」）：
//   ［対戦］の入口の上のボタンを大きくし、二枚の札を正方形にして、あいみ提供の絵（assets/home/k1702_*.webp・800px）を敷く。
//   題と一言は絵の下の墨の帯に白金で（手本 docs/kaito_refs_all/k_taisen_tehon_1227.webp）。既定で効く・?k1702=0 で前
export const K1702 = !/[?&]k1702=0(&|$)/.test(globalThis.location?.search || '');
// K1708（あいみ 12/27 20:55「これにして」・docs/kaito_refs_all/k1708_taisen_e_1227.webp）：札の絵をあいみが決めた二枚（題と一言は絵の中の墨の帯に入っている）に。?k1708=0 で前
export const K1708 = !/[?&]k1708=0(&|$)/.test(globalThis.location?.search || '');
const art = (k) => new URL(`../../assets/home/${K1708 ? 'k1708' : 'k1702'}_${k}.webp`, import.meta.url).href;

const CSS = `
.tz.k1702 .tz-top{min-height:68px;gap:12px}
.tz.k1702 .tz-top h2{font-size:26px}
.tz.k1702 .tz-top .tz-b{flex:none;display:inline-flex;align-items:center;justify-content:center;min-height:56px;min-width:64px;padding:0 22px;font-size:20px;font-weight:700;letter-spacing:.08em;border-width:2px;border-radius:8px;background:#2c2014;color:#fff6e2;touch-action:manipulation}
.tz.k1702 .tz-top .tz-b[aria-label]{font-size:32px}
.tz.k1702 .tz-three{container-type:size;flex:1;min-height:0;align-items:center;gap:16px;padding:4px 0 8px;--s:min(100cqh,calc((100cqw - 16px)/2))}
.tz.k1702 .tz-big{position:relative;flex:none;width:var(--s);height:var(--s);max-width:none;min-width:0;padding:0;overflow:hidden;border:1px solid #c9a46a;border-radius:8px;background:#1a130c;box-shadow:0 8px 24px rgba(0,0,0,.55);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.tz.k1702 .tz-big img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
.tz.k1702 .tz-big .tt{position:absolute;left:4%;right:4%;top:76%;bottom:3%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-shadow:0 1px 4px #000}
.tz.k1702 .tz-big b{font-size:clamp(22px,calc(var(--s) * .09),56px);line-height:1.2;letter-spacing:.12em;color:#f6e7bd;white-space:nowrap}
.tz.k1702 .tz-big .tt span{font-size:clamp(15px,calc(var(--s) * .048),28px);line-height:1.25;opacity:1;color:#fff6e2}
html[lang=en] .tz.k1702 .tz-big b{font-size:clamp(19px,calc(var(--s) * .072),46px);letter-spacing:.03em}
.tz.k1702 .tz-big:disabled{opacity:1 !important;cursor:default;border-color:#6d5c44}
.tz.k1702 .tz-big:disabled img{filter:grayscale(.6) brightness(.65)}
.tz.k1702 .tz-big:not(:disabled):active{transform:scale(.982);border-color:#ffe2a0;box-shadow:0 0 0 2px #ffd88a}
.tz.k1702 .tz-big:focus-visible{outline:3px solid #ffd88a;outline-offset:2px}
.tz.k1702 .mc-strip span{font-size:16px !important}
.tz.k1708 .tz-big:not(:disabled) .tt{opacity:0}   /* K1708：題と一言は絵の中にあるので字を重ねない（読み上げ用に残す） */
.tz.k1708 .tz-big:disabled .tt b{display:none}.tz.k1708 .tz-big:disabled .tt span{background:#0d0a07;padding:2px 12px;border-radius:4px}
.tz.k1702:not(.k1704off) .tz-big:not(:disabled) .tt span{display:none}   /* K1704（あいみ 12/27「下の文字2つ重複してるからなおして」）：題と一言が同じ事を言うので一言を消し、題だけを墨の帯の真ん中に。準備中の札は一言を残す・?k1704=0 で前 */
body.rm .tz.k1702 .tz-big{transform:none}
`;
/** 入口の間だけ着せる。離れたら undress1702 で元へ */
export function dress1702(el) {
  if (!el.querySelector(':scope>.k1702-css')) { const st = document.createElement('style'); st.className = 'k1702-css'; st.textContent = CSS; el.appendChild(st); }
  el.classList.add('k1702'); if (K1708) el.classList.add('k1708'); if (/[?&]k1704=0(&|$)/.test(globalThis.location?.search || '')) el.classList.add('k1704off');
}
export function undress1702(el) { el.classList.remove('k1702'); }
/** 札の中身：絵と、墨の帯の上の題・一言 */
export function face1702(b, k, title, note) {
  b.innerHTML = '';
  const im = new Image(); im.alt = ''; im.draggable = false; im.decoding = 'async'; im.src = art(k === 'online' ? 'online' : 'npc');
  const tt = document.createElement('span'); tt.className = 'tt';
  const t = document.createElement('b'); t.textContent = title; const n = document.createElement('span'); n.textContent = note; tt.append(t, n);
  b.append(im, tt);
}
