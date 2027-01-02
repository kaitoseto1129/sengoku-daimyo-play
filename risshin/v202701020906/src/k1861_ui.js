// K1861：大名の兜を好きに作る画面。四つの札（形・飾り・色・筆）と、三つの置き場・一つ戻す・始めから。説明の字は出さない
//   飾りは兜の上の三つの取っ手（高さ・大きさ・傾き）か、二本の指（つまむ・ひねる・上下）で動かす。触っている間は形と色の表だけを替え、離した時に組み直す
import { BOWLS, FUKI, LACS, LACES, choices, setTrying, myKabuto, firstKabuto, jiyuKabuto, saveKabuto, tana, saveTana } from './kabuto_jisaku.js';
import { kabutoPic } from './kabuto_ui.js';
import { BASHO, EGAKU, FUTO, GIN, HANI, KIN, MAE_DAKE, PT, SEN_MAX, mabiku, maeOf, nameraka, newTachi, senCode, senRead } from './k1861_jiyu.js';
import { K1856, KUMI, ownKumi, kumiPic } from './tojo_kabuto.js';
import { GAZOU, GN, K1863, gazouOf, hozonGazou, iroAt, modosuGazou, nuku, tsukuruGazou, yomuFile } from './k1863_gazou.js';
import { TEHON, tehonKabuto, tehonPic } from './k1863_tehon.js';
import { save } from './state.js';
import { isEn } from './i18n.js';
import { sfx } from './audio.js';

const en = () => (isEn() ? 1 : 0), css = (h) => '#' + h.toString(16).padStart(6, '0'), cl = (v, a, b) => Math.max(a, Math.min(b, v));
const PIC_KEY = 'risshin_kabuto_tana_e';
// 兜の小さな印（正面）。塗る所だけ色を変える
const MIR = (d) => `<path d="${d}"/><path d="${d}" transform="translate(40 0) scale(-1 1)"/>`;
const SH = { hachi: '<path d="M10 20A10 11 0 0 1 30 20Z"/>', mabi: '<path d="M9 21Q20 25 31 21L32 24Q20 30 8 24Z"/>', fuki: MIR('M8.500 16L2.500 12.500L2 20L8 22Z'), san: MIR('M7.500 24.500L4 36L12 37L12.500 27.500Z'),
  fuku: '<path d="M8 24.500Q20 30.500 32 24.500" fill="none" stroke="currentColor" stroke-width="2.600"/>', o: '<path d="M13.500 28Q14.500 35 20 36Q25.500 35 26.500 28M20 36L17.500 39.500M20 36L22.500 39.500" fill="none" stroke="currentColor" stroke-width="2.200"/>',
  mae: '<path d="M20 17L11 3M20 17L29 3" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>', waki: '<path d="M8 17L2 3M32 17L38 3" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round"/>',
  zu: '<path d="M20 10L16 1H24Z"/>', ushiro: '<path d="M20 14L6 5M20 14L13 1M20 14L27 1M20 14L34 5" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>' };
const ALL = ['hachi', 'mabi', 'fuki', 'san'];
// K1863（12/30）兜の画面の光：窓明かり（環境の光）が強く、日の影が埋もれて額が光っていた（three r160 に environmentIntensity は無く、弱めたつもりの行は効いていなかった）。日を強く高くし、その分だけ露出を下げる＝窓明かりが半分弱に。影の枠は上半身だけ（目が細かくなる）。描く回数は同じ。?k1863h=0 で前
const K1863H = typeof location === 'undefined' || !/[?&]k1863h=0(&|$)/.test(location.search);
const kbSvg = (on, col) => { const back = on === 'ushiro' ? SH.ushiro : ''; const c = `color="${col}" fill="${col}" stroke="#f3d68a" stroke-width="1.5" stroke-linejoin="round"`; return `<svg viewBox="0 0 40 40" aria-hidden="true"><g ${c}>${back}</g><g fill="rgba(20,14,8,.85)" stroke="rgba(236,228,210,.55)" stroke-width=".8">${ALL.map((k) => SH[k]).join('')}</g>${back ? '' : `<g ${c}>${on === 'zen' ? ALL.map((k) => SH[k]).join('') : SH[on]}</g>`}</svg>`; };
const IC = {
  kata: `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="currentColor">${ALL.map((k) => SH[k]).join('')}</g></svg>`,
  kazari: `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="currentColor" opacity=".45">${ALL.map((k) => SH[k]).join('')}</g>${SH.mae}</svg>`,
  iro: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="13" r="9" fill="#d8482f"/><circle cx="12" cy="26" r="9" fill="#e9b93c"/><circle cx="28" cy="26" r="9" fill="#3f73c4"/></svg>',
  fude: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M33 4L15 23L18.500 26.500L36 7Z" fill="currentColor"/><path d="M13.500 24.500Q8 27 8.500 36Q17 35 17.500 28Z" fill="currentColor"/></svg>',
  modosu: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 8L6 16L14 24M7 16H24A8.500 8.500 0 0 1 24 33H16" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  hajime: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 9V31M22 11L13 20L22 29M33 11L24 20L33 29" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  nashi: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 28L28 12" stroke="currentColor" stroke-width="3"/></svg>',
  kesu: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 11H31M16 11V7H24V11M12 11L14 34H26L28 11M18 16V29M22 16V29" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  taisho: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4V36" stroke="currentColor" stroke-width="2.400" stroke-dasharray="4 3"/><path d="M15 9L5 31H15ZM25 9L35 31H25Z" fill="currentColor"/></svg>',
  gazou: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 8H34V32H6ZM6 27L15 18L22 25L27 21L34 28" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="26" cy="14.5" r="2.6" fill="currentColor"/></svg>',
  kiri: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 26L31 6M26 26L9 6" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="10.500" cy="30" r="4.500" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="29.500" cy="30" r="4.500" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  ten: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M23 12L28 17M25.500 14.500L12 28L7 33L8 28L21 14.500M24 9L31 16M27 11L31 7Q34 4 35.500 6T33 11L29 14" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  keshi: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 25L22 9L33 18L20 33H14ZM15 17L26 26M20 33H34" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  tasu: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 9V31M9 20H31" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>',
  tsue: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 34L24 17" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><path d="M28 4L30 10L36 12L30 14L28 20L26 14L20 12L26 10ZM11 6L12.500 10L16 11.500L12.500 13L11 17L9.500 13L6 11.500L9.500 10Z" fill="currentColor"/></svg>',
  y: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 5V35M12 13L20 5L28 13M12 27L20 35L28 27" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  s: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 32L32 8M20 8H32V20M20 32H8V20" fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  r: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 27A14 14 0 0 1 33 27M7 27L4 18M7 27L16 25M33 27L36 18M33 27L24 25" fill="none" stroke="currentColor" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const AKI = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9 20A11 14 0 0 1 31 20L38 13L38 23L32 25L36 36L27 37L26 28H14L13 37L4 36L8 25L2 23L2 13Z" fill="none" stroke="rgba(236,228,210,.9)" stroke-width="1.8" stroke-dasharray="4 2.6" stroke-linejoin="round"/></svg>';   // 空きの置き場
const NM = { kata: ['形', 'Shape'], kazari: ['飾り', 'Crests'], iro: ['色', 'Colors'], fude: ['描く', 'Draw'], modosu: ['一つ戻す', 'Undo'], hajime: ['始めから', 'Start over'], zen: ['兜ぜんぶ', 'Whole helmet'], hachi: ['鉢', 'Bowl'], mabi: ['眉庇', 'Visor'], fuki: ['吹返し', 'Side plates'], fuku: ['覆輪', 'Rims'], san: ['錣', 'Neck guard'], o: ['忍緒', 'Cord'], mae: ['前立', 'Front crest'], waki: ['脇立', 'Side crests'], zu: ['頭立', 'Top crest'], ushiro: ['後立', 'Rear crest'], egaku: ['自分で描いた前立', 'My drawing'], nashi: ['付けない', 'None'], y: ['高さ', 'Height'], s: ['大きさ', 'Size'], r: ['傾き', 'Tilt'], taisho: ['左右対称', 'Mirror'], kesu: ['全部消す', 'Clear'], q0: ['漆の艶', 'Gloss lacquer'], q1: ['錆地', 'Rust iron'], q2: ['箔', 'Metal leaf'], wa: ['色の輪', 'Color wheel'], aka: ['明るさ', 'Brightness'], kami: ['前立を描く所', 'Drawing area'], gazou: ['画像を選ぶ', 'Choose a picture'], gkazari: ['画像の飾り', 'My picture'], kiri: ['画像を切り抜く', 'Cut out'], ten: ['画像から色を取る', 'Pick a color'], keshi: ['消す', 'Erase'], tasu: ['足す', 'Restore'], tsue: ['背景を抜く', 'Remove background'], koi: ['下絵の濃さ', 'Picture strength'], tehon: ['手本の兜', 'Famous helmets'] };
const nm = (k) => NM[k][en()], TABS = ['kata', 'kazari', 'iro', 'fude'], KAZARI_C = { mae: 1, waki: 1, zu: 1, ushiro: 1 };
const SW = [...new Set([...LACS.map((x) => parseInt(x.css.slice(1), 16)), ...LACES.map((x) => x.hex), KIN, GIN, 0xf4f1e8, 0x3b86c8, 0x2e9a8c, 0xe8c52e, 0xe07b2c, 0xd9689a])];
const CSS = `<style>
.kj{position:fixed;inset:0;z-index:9000;display:grid;grid-template-columns:minmax(0,1fr) auto;color:var(--iro-washi,#efe6d2);background:radial-gradient(circle at 26% 42%,#8b8272,#4a4238 46%,#1d1712 82%);padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);user-select:none;-webkit-user-select:none}
.kj .v{position:relative;min-width:0;min-height:0;overflow:hidden}.kj .v canvas{width:100%;height:100%;display:block;touch-action:none;cursor:grab}
.kj .r{--c:44px;--g:6px;box-sizing:border-box;width:calc(var(--c)*8 + var(--g)*7 + 20px);display:flex;flex-direction:column;justify-content:center;gap:8px;padding:8px 10px;min-height:0}
.kj button{color:inherit;font:inherit;margin:0;min-height:0;min-width:0}.kj svg{width:100%;height:100%;display:block}
.kj .w{display:flex;gap:var(--g)}.kj .w.f{flex-wrap:wrap}.kj .sp{flex:1}
.kj .r button.q{flex:none;box-sizing:border-box;width:var(--c);height:var(--c);padding:3px;border:2px solid transparent;border-radius:4px;background:rgba(236,228,210,.16);display:grid;place-items:center;cursor:pointer;overflow:hidden;position:relative}
.kj .r button.q:disabled{opacity:.35;cursor:default}.kj .r button.q[aria-checked=true],.kj .r button.q[aria-selected=true],.kj .r button.q[aria-pressed=true]{border-color:var(--iro-kin-2,#f3d68a);background-color:rgba(243,214,138,.26)}
.kj button:focus-visible,.kj [tabindex]:focus-visible{outline:3px solid #fff;outline-offset:1px}
.kj .t{border-bottom:1px solid rgba(236,228,210,.28);padding-bottom:8px}
.kj .bd{flex:none;height:calc(var(--c)*5 + 26px);display:flex;flex-direction:column;gap:8px;min-height:0}
.kj .sc{overflow:auto;scrollbar-width:none;min-height:0;align-content:flex-start}.kj .sc::-webkit-scrollbar{display:none}
.kj .cs{flex:1;-webkit-mask-image:linear-gradient(#000 calc(100% - 22px),rgba(0,0,0,.2));mask-image:linear-gradient(#000 calc(100% - 22px),rgba(0,0,0,.2));padding-bottom:16px}
.kj .sw i{width:30px;height:30px;border-radius:50%;box-shadow:inset 0 2px 5px rgba(255,255,255,.35),0 0 0 1px rgba(236,228,210,.55)}.kj .r .sw button.q{background:none}
.kj .sl{overflow:auto hidden;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 26px),rgba(0,0,0,.2));mask-image:linear-gradient(90deg,#000 calc(100% - 26px),rgba(0,0,0,.2));padding-right:20px}
.kj .hh{flex:1;min-width:0;touch-action:pan-x}
.kj .q i.b{display:block;width:32px;height:32px;border-radius:50%}
.kj .wa{position:relative;flex:none;width:calc(var(--c)*3 + 10px);height:calc(var(--c)*3 + 10px);border-radius:50%;touch-action:none;cursor:crosshair;background:radial-gradient(closest-side,#fff,rgba(255,255,255,0)),conic-gradient(from 90deg,#f00,#f0f,#00f,#0ff,#0f0,#ff0,#f00)}.kj .wa u{position:absolute;inset:0;border-radius:50%;background:#000;pointer-events:none}
.kj .wa b,.kj .ak b{position:absolute;width:20px;height:20px;margin:-10px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000;pointer-events:none}
.kj .ak{position:relative;flex:none;width:var(--c);height:calc(var(--c)*3 + 10px);border-radius:6px;touch-action:none;cursor:ns-resize;border:1px solid rgba(236,228,210,.4);box-sizing:border-box}
.kj .ka{flex:none;height:auto;width:min(calc(100% - var(--c)*3 - var(--g)*3 - 1px),calc(var(--c)*5 + 10px));aspect-ratio:1;align-self:flex-start;background:repeating-conic-gradient(#211a13 0 25%,#292118 0 50%) 0 0/24px 24px;border:1px solid rgba(236,228,210,.5);border-radius:4px;touch-action:none;cursor:crosshair;box-sizing:border-box}
.kj .e{display:flex;gap:8px;align-items:center}.kj .e .btn{min-height:46px;min-width:62px;padding:0 6px;white-space:nowrap;letter-spacing:.04em}.kj .e .ok{flex:1}
.kj .th{flex:none;box-sizing:border-box;width:calc((100% - var(--g)*5)/6);height:calc((100% - 6px)/2);min-height:74px;max-height:116px;padding:2px;border:1px solid rgba(236,228,210,.28);border-radius:4px;background:rgba(236,228,210,.1);display:flex;flex-direction:column;align-items:center;gap:1px;overflow:hidden;cursor:pointer;font-size:12px!important;line-height:15px;white-space:nowrap}.kj .th i{display:block;flex:1;min-height:0;aspect-ratio:1;border-radius:3px}.kj .th:active{border-color:#f3d68a}.kj .tw{flex:1;gap:6px var(--g)}
.kj .hs{position:absolute;top:6px;transform:translateX(-50%);display:flex;gap:6px}
.kj .hd{width:44px;height:44px;padding:9px;border-radius:50%;border:1px solid rgba(243,214,138,.8);background:rgba(20,14,8,.72);color:#f3d68a;touch-action:none;cursor:grab;box-sizing:border-box}.kj .hd[hidden]{display:none}
.kj .tn{display:flex;gap:var(--g)}.kj .tn button,.kj .km button{box-sizing:border-box;width:48px;height:48px;padding:0;border:2px solid rgba(236,228,210,.4);border-radius:4px;background:rgba(20,14,8,.55) center/cover no-repeat;cursor:pointer;display:grid;place-items:center}.kj .tn button{width:46px;height:46px}.kj .tn button[aria-checked=true],.kj .km button[aria-pressed=true]{border-color:var(--iro-kin-2,#f3d68a)}
.kj .tn svg{padding:4px;box-sizing:border-box}
.kj .km{position:absolute;left:8px;top:8px;max-height:calc(100% - 16px);display:flex;flex-direction:column;gap:6px;overflow-y:auto;scrollbar-width:none}.kj .km::-webkit-scrollbar{display:none}.kj .km button{flex:none}.kj .km i{display:block;width:100%;height:100%}
@media (min-width:1200px) and (min-height:700px){.kj .dg{row-gap:5px}.kj .r{--c:64px;--g:8px;gap:16px;padding-right:32px;width:calc(var(--c)*8 + var(--g)*7 + 42px)}.kj .sw i,.kj .q i.b{width:44px;height:44px}.kj .tn button,.kj .km button{width:64px;height:64px}.kj .e .btn{min-height:64px;min-width:96px}.kj .hd{width:52px;height:52px}}
@media (max-height:400px){.kj .dg{row-gap:2px}.kj .r{padding:4px 10px;gap:5px}.kj .t{padding-bottom:4px}.kj .bd{gap:5px;height:calc(var(--c)*5 + 10px)}.kj .wa{width:calc(var(--c)*3);height:calc(var(--c)*3)}.kj .ak{height:calc(var(--c)*3)}}
@media (orientation:portrait){.kj{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}.kj .r{--g:2px;width:100%;min-width:0;padding:8px 5px}.kj .r .w{justify-content:flex-start}}
</style>`;
// K1916（ui_1231.md の 8）：間を 8px に・パソコンは札と字と描く紙を大きく・色の輪は暗い色でも色が見える。?k1916k=0 で前
const K1916K = typeof location === 'undefined' || !/[?&]k1916k=0(&|$)/.test(location.search), OOKI = () => K1916K && innerWidth >= 1500 && innerHeight >= 860;
const CSS16 = !K1916K ? '' : `<style>
.kj .r{--g:8px}.kj .tw{row-gap:8px}.kj .th{font-size:13px!important;height:calc((100% - 8px)/2)}.kj .hs,.kj .tn,.kj .km{gap:8px}.kj .hh+.w{border-left:1px solid rgba(236,228,210,.45);padding-left:7px;margin-left:-8px}
@media (max-height:500px) and (orientation:landscape){.kj .r{gap:8px;padding-block:4px}.kj .bd{gap:8px;height:calc(var(--c)*5 + 32px)}.kj .dg{row-gap:8px}.kj .wa{width:calc(var(--c)*3 + 16px);height:calc(var(--c)*3 + 16px)}.kj .ak{height:calc(var(--c)*3 + 16px)}}
@media (min-width:1200px) and (min-height:700px){.kj .bd{height:calc(var(--c)*6 + 40px)}.kj .dg{row-gap:8px}.kj .th{font-size:15px!important;line-height:20px;height:calc((100% - 16px)/3);max-height:none}.kj .e .btn{font-size:20px}.kj .wa{width:calc(var(--c)*3 + 16px);height:calc(var(--c)*3 + 16px)}.kj .ak{height:calc(var(--c)*3 + 16px)}.kj .sw.sl{flex:1;flex-wrap:wrap;overflow:hidden auto;padding-right:0;-webkit-mask-image:none;mask-image:none}}
@media (min-width:1500px) and (min-height:860px){.kj .r{--c:80px}.kj .th{font-size:18px!important;line-height:25px}.kj .e .btn{min-height:72px;min-width:112px;font-size:23px}.kj .tn button,.kj .km button{width:72px;height:72px}.kj .hd{width:60px;height:60px}.kj .sw i,.kj .q i.b{width:54px;height:54px}}
@media (orientation:portrait){.kj .r{--g:2px}}
</style>`;

function hsv(h) { const r = (h >> 16) / 255, g = ((h >> 8) & 255) / 255, b = (h & 255) / 255, M = Math.max(r, g, b), d = M - Math.min(r, g, b); const u = !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [u / 6, M ? d / M : 0, M]; }
function rgb([h, s, v]) { const f = (n) => { const k = (n + h * 6) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255); }; return (f(5) << 16) | (f(3) << 8) | f(1); }

export function openJiyu(G, onClose) {
  if (document.querySelector('.kj')) return;
  const had = document.activeElement, copy = (o) => JSON.parse(JSON.stringify(o)), px = OOKI() ? 70 : innerWidth >= 1200 && innerHeight >= 700 ? 54 : 34;
  let cur = jiyuKabuto(myKabuto() || firstKabuto()), tab = 'kata', ba = 'mae', bui = 'zen', dan = -1, futo = 1, sym = true, H = null; const undo = [], T = tana(); T.v[T.i] = cur;
  let pics = [null, null, null]; try { const p = JSON.parse(localStorage.getItem(PIC_KEY) || 'null'); if (Array.isArray(p)) pics = pics.map((_, i) => (/^data:image\/(webp|png);base64,[\w+/=]+$/.test(p[i]) ? p[i] : null)); } catch (e) { /* 絵が無ければ点の印 */ }
  const el = document.createElement('div'); el.className = 'kj'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', isEn() ? 'Make your helmet' : '兜を作る');
  const B = (d, inner, label, on, role = 'radio') => `<button type="button" class="q" ${Object.entries(d).map(([k, v]) => `data-${k}="${v}"`).join(' ')} ${role === 'radio' ? `role="radio" aria-checked="${!!on}"` : role === 'tab' ? `role="tab" aria-selected="${!!on}"` : role === 'push' ? `aria-pressed="${!!on}"` : ''} aria-label="${label}">${inner}</button>`;
  el.innerHTML = `${CSS}${CSS16}<div class="v"><canvas aria-hidden="true"></canvas><div class="hs">${['y', 's', 'r'].map((k) => `<button type="button" class="hd" data-h="${k}" aria-label="${nm(k)}" hidden>${IC[k]}</button>`).join('')}</div></div>
    <div class="r"><div class="w t" role="tablist">${TABS.map((k) => B({ t: k }, IC[k], nm(k), false, 'tab')).join('')}<span class="sp"></span>${B({ a: 'modosu' }, IC.modosu, nm('modosu'), 0, '')}${B({ a: 'hajime' }, IC.hajime, nm('hajime'), 0, '')}</div><div class="bd"></div>
    <div class="e"><button type="button" class="btn" data-a="x">${isEn() ? 'Back' : '戻る'}</button><div class="tn" role="radiogroup" aria-label="${isEn() ? 'My helmets' : '取っておく兜'}"></div><button type="button" class="btn primary ok" data-a="ok">${isEn() ? 'Wear it' : 'この兜をかぶる'}</button></div></div>`;
  document.body.appendChild(el);
  const v = el.querySelector('.v'), cv = v.querySelector('canvas'), bd = el.querySelector('.bd'), hd = [...v.querySelectorAll('.hd')], tn = el.querySelector('.tn'); cv.style.visibility = 'hidden';
  let pv = null, ready = false, gone = false, seen = null, KT = null, dirty = 0;
  const tachi = (p = ba) => cur.j.k.find((t) => t.p === p), kb = () => pv?.hu?.human?.parts?.kabuto;
  // ---- K1863 添付した画像 ----  ga＝手元の一枚（端末の外へは出さない）
  let ga = null, saku = 'fude', koi = 1, kesu = true, yomi = 0; const KOI = [0.3, 0.55, 0.85], inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.hidden = true; el.appendChild(inp);
  const gT = () => cur.j.k.find((t) => t.k === GAZOU);
  const gaSync = () => { const g = gT() && cur.j.g; if (!g || ga?.id === g || !K1863) return; const n = ++yomi; modosuGazou(g).then((r) => { if (gone || n !== yomi || !r) return; if (ga && ga.d === r.d) { ga.m = r.m; ga.id = g; } else ga = r; if (tab === 'fude') paint(); }); };
  const gaIre = () => { ga.keep = [T.v, cur].flat().map((o) => o?.j.g); cur.j.g = ga.id = tsukuruGazou(ga); if (!gT()) cur.j.k = [...cur.j.k.filter((t) => t.p !== ba), newTachi(ba, GAZOU)]; else ba = gT().p; hanashi(); paint(); };
  inp.onchange = async () => { const f = inp.files?.[0]; inp.value = ''; if (!f) return; const n = ++yomi; el.querySelector('.r').style.opacity = 0.6; const r = await yomuFile(f); if (gone) return; el.querySelector('.r').style.opacity = ''; if (!r || n !== yomi) return; oboe(); ga = r; tab = 'fude'; saku = 'kiri'; sfx('ui'); gaIre(); };
  // 一つ戻す
  const oboe = (s = JSON.stringify(cur)) => { if (undo[undo.length - 1] === s) return; undo.push(s); if (undo.length > 40) undo.shift(); };
  const modori = () => { const s = undo.pop(); if (!s) return; cur = JSON.parse(s); T.v[T.i] = cur; H = null; if (bui === 'k' && !cur.j.k.length) bui = 'zen'; paint(); hanashi(); };
  // 本人を組み直す（形が変わった時・指を離した時だけ）
  const show = () => {
    if (!ready || gone) return; setTrying(cur); try { pv.setLook(G, { rankDress: true, bare: true }); } finally { setTrying(null); }
    pv.scene.environment = pv.envRT?.texture || null; if (K1863H) { const u = pv.scene.children.find((o) => o.isDirectionalLight), c = u.shadow.camera; u.position.set(-1.6, 5.2, 2.4); u.intensity = 9; u.shadow.bias = -0.0004; u.shadow.normalBias = 0.01; if (c.right !== 0.75) { c.left = -0.75; c.right = 0.75; c.top = 1.55; c.bottom = 0.05; c.updateProjectionMatrix(); } pv.renderer.toneMappingExposure = 0.76; } else pv.renderer.toneMappingExposure = 1.6;
    if (pv.hu) { pv.hu.heading = 0; pv.lookModel.rotation.y = 0; const ry = pv.holder.rotation.y;
      if (kb()) for (let i = 0; i < 2; i++) { pv.holder.rotation.y = 0; pv.renderer.render(pv.scene, pv.camera); pv.holder.updateMatrixWorld(true); const e = kb().matrixWorld.elements; pv.lookModel.position.x -= e[12]; pv.lookModel.position.z -= e[14]; pv.holder.rotation.y = ry; } }
  };
  const sawaru = () => { dirty = 1; };   // 触っている間：次のコマで色の表と飾りの形だけ替える
  // 兜を、左の棚と上の取っ手に掛からない四角の真ん中へ。sq＝置き場の小さな絵（真四角）
  const yohaku = () => { const k = v.querySelector('.km'); return [k ? k.offsetLeft + k.offsetWidth + 4 : 0, hd[0].offsetHeight + 10 || 56]; };
  const awase = (rw, rh, wari) => { const b = kb() && seen(kb()), y0 = b ? b.min.y - 0.02 : 1.4, y1 = b ? Math.max(b.max.y, y0 + 0.52) + 0.01 : 2, hw = Math.max(0.27, b ? Math.max(-b.min.x, b.max.x) + 0.03 : 0), y = (y0 + y1) / 2, d = Math.max((y1 - y0) / 2, hw / (rw / rh)) / wari / Math.tan(pv.camera.fov * Math.PI / 360) + 0.16; pv.camera.position.set(0, y + 0.07, d); pv.camera.lookAt(0, y, 0); };
  const frame = () => { if (!pv?.renderer || gone) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; const [L, U] = yohaku(), rw = w - L, rh = h - U; pv.renderer.setSize(w, h, false); awase(rw, rh, 0.86); pv.camera.aspect = rw / rh; pv.camera.setViewOffset(rw, rh, -L, -U, w, h); v.querySelector('.hs').style.left = L + rw / 2 + 'px'; };
  const okuHd = () => { const x = tab !== 'kazari' || !tachi(); for (const h of hd) h.hidden = x; };
  const tick = () => { if (gone) return; requestAnimationFrame(tick); if (!ready) return; if (dirty) { dirty = 0; KT.sawari(kb(), cur); } if (hika) { const t = (performance.now() - hika.t) / 700, end = t >= 1; KT.hikaru(kb(), cur, hika, end ? 0 : Math.sin(Math.PI * t)); if (end) hika = null; } };
  // 選んだ部分を、本物の兜の上で一瞬だけ明るくする
  let hika = null; const terasu = () => { if (!ready) return; if (hika) KT.hikaru(kb(), cur, hika, 0); hika = tab === 'kazari' || (tab === 'iro' || tab === 'fude') && bui === 'k' ? { p: ba, t: performance.now() } : tab === 'iro' || tab === 'fude' ? { i: iroIdx(), t: performance.now() } : null; };
  // 飾りを動かす（取っ手・二本の指・矢印の鍵が同じ所を通る）
  const ugoku = (d) => { const t = tachi(); if (!t) return; for (const k of ['y', 's', 'r']) if (d[k] != null) t[k] = cl(d[k], ...HANI[k]); sawaru(); };
  let eT = 0; const e0 = () => { clearTimeout(eT); eT = setTimeout(() => { if (!gone && !hika && !P.size) utsusu(); else if (!gone) e0(); }, 260); };
  const hanashi = () => { show(); frame(); e0(); };
  // ---- 色 ----
  const iroIdx = () => (bui === 'zen' ? [0, 1, 2, 4, 5, 6, 7, 8] : bui === 'san' ? (dan < 0 ? [4, 5, 6, 7, 8] : [4 + dan]) : [PT[bui]]);
  const iroNow = () => (bui === 'k' ? (tachi()?.c ?? -1) < 0 ? KIN : tachi().c : cur.j.c[iroIdx()[0]]);
  const iroSet = (h) => { hika = null; if (bui === 'k') { const t = tachi(); if (t) t.c = h; } else for (const i of iroIdx()) cur.j.c[i] = h; sawaru(); irodori(); };
  const irodori = () => { const h = iroNow(); if (!H || rgb(H) !== h) H = hsv(h); const a = bd.querySelector('.wa'); if (!a) return; const th = -H[0] * Math.PI * 2 + 0, r = H[1] * 50; a.querySelector('u').style.opacity = ((1 - H[2]) * (K1916K ? 0.45 : 1)).toFixed(3); a.querySelector('b').style.cssText = `left:${50 + Math.cos(th) * r}%;top:${50 + Math.sin(th) * r}%;background:${css(h)}`; const k = bd.querySelector('.ak'); k.style.background = `linear-gradient(${css(rgb([H[0], H[1], 1]))},#000)`; k.querySelector('b').style.cssText = `left:50%;top:${(1 - H[2]) * 100}%;background:${css(h)}`; a.setAttribute('aria-valuetext', css(h)); k.setAttribute('aria-valuenow', Math.round(H[2] * 100));
    for (const b of bd.querySelectorAll('[data-c]')) b.setAttribute('aria-checked', +b.dataset.c === h); const me = bd.querySelector(`[data-b="${bui}"]`); if (me) me.innerHTML = buiPic(bui); for (const b of bd.querySelectorAll('[data-d]')) b.firstElementChild.style.background = css(cur.j.c[4 + +b.dataset.d]); };
  const buiPic = (k) => (k === 'k' ? kbSvg(ba, css((tachi()?.c ?? -1) < 0 ? KIN : tachi().c)) : kbSvg(k, css(cur.j.c[k === 'san' ? 4 : k === 'zen' ? 0 : PT[k]])));
  const qNow = () => (bui === 'k' ? tachi()?.q : ['zen', 'hachi', 'mabi', 'fuki'].includes(bui) ? cur.j.q[PT[bui] || 0] : -1);
  // ---- 描く ----
  const gCv = document.createElement('canvas'); gCv.width = gCv.height = GN; const gaE = (g, n, how) => { const x = gCv.getContext('2d'), I = new ImageData(new Uint8ClampedArray(ga.px), GN, GN), [x0, y0, x1, y1] = ga.r; for (let q = 0; q < GN * GN; q++) { const i = q % GN, j = (q / GN) | 0; I.data[q * 4 + 3] = i < x0 || i >= x1 || j < y0 || j >= y1 ? 0 : how === 'kiri' ? ga.m[q] ? 255 : 38 : how === 'mise' ? ga.m[q] * 255 : 255; } x.putImageData(I, 0, 0); g.globalAlpha = how === 'fude' ? KOI[koi] : 1; g.imageSmoothingQuality = 'high'; g.drawImage(gCv, 0, 0, n, n); g.globalAlpha = 1; };
  const kaki = () => { const c = bd.querySelector('.ka'); if (!c) return; const n = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!n) return; if (c.width !== n) c.width = c.height = n; const g = c.getContext('2d'); g.clearRect(0, 0, n, n); g.strokeStyle = 'rgba(236,228,210,.35)'; g.lineWidth = 2; if (ga) { gaE(g, n, saku); if (saku !== 'fude') { if (ga.p) { g.lineWidth = n / 90; g.strokeStyle = '#000'; g.beginPath(); g.arc(ga.p[0] * n, ga.p[1] * n, n / 24, 0, 7); g.stroke(); g.lineWidth = n / 150; g.strokeStyle = '#fff'; g.stroke(); } return; } }
    g.strokeStyle = 'rgba(236,228,210,.35)'; if (sym) { g.setLineDash([n / 40, n / 50]); g.beginPath(); g.moveTo(n / 2, 0); g.lineTo(n / 2, n); g.stroke(); g.setLineDash([]); }
    const t = cur.j.k.find((x) => x.k === EGAKU); senE(g, n, [...senRead(cur.j.e), ...(ima ? [ima] : [])], css(t && t.c >= 0 ? t.c : KIN)); };
  const senE = (g, n, L, col) => { g.strokeStyle = col; g.fillStyle = col; g.lineCap = g.lineJoin = 'round'; for (const s of L) for (const m of s.m ? [0, 1] : [0]) { g.lineWidth = FUTO[s.w] * n; g.beginPath(); nameraka(s.p).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo']((m ? 1 - x / 63 : x / 63) * n, y / 63 * n)); if (s.p.length < 2) g.lineTo((m ? 1 - s.p[0][0] / 63 : s.p[0][0] / 63) * n + 0.1, s.p[0][1] / 63 * n); g.stroke(); } };
  let ima = null, naoshi = 0;
  const egaita = () => { const s = ima; ima = null; if (!s) return; const L = senRead(cur.j.e); let e = ''; for (let d = 0.5; d < 9; d *= 1.5) { e = senCode([...L, { ...s, p: mabiku(s.p, d) }]); if (e.length <= SEN_MAX) break; } if (e.length > SEN_MAX) { kaki(); return; }   // 一杯になったら足さない
    oboe(); cur.j.e = e; if (!cur.j.k.some((t) => t.k === EGAKU)) { cur.j.k = [...cur.j.k.filter((t) => t.p !== ba), newTachi(ba, EGAKU)]; } sfx('ui'); paint(); hanashi(); };
  // ---- 札の中身 ----
  const paint = () => {
    for (const b of el.querySelectorAll('[data-t]')) b.setAttribute('aria-selected', b.dataset.t === tab); el.querySelector('[data-a=modosu]').disabled = !undo.length;
    const st = [...bd.querySelectorAll('.sc')].map((q) => [q.scrollTop, q.scrollLeft]), stN = bd.dataset.t + ba, bas = `<div class="w" role="radiogroup" aria-label="${nm('kazari')}">${BASHO.map((p) => B({ p }, kbSvg(p, tachi(p) ? css(tachi(p).c < 0 ? KIN : tachi(p).c) : 'rgba(236,228,210,.55)'), nm(p), p === ba)).join('')}</div>`;
    if (tab === 'kata' && K1863) bd.innerHTML = `<div class="w">${[['bowl', choices('bowl')], ['fuki', FUKI]].map(([k, L]) => `<div class="w${k === 'bowl' ? ' sc sl hh' : ''}" role="radiogroup" aria-label="${nm(k === 'bowl' ? 'hachi' : 'fuki')}">${L.map((x) => B({ k, v: x.id }, kabutoPic(k, x.id, px + 6), en() ? x.en : x.name, cur[k] === x.id && !(k === 'bowl' && MAE_DAKE.includes(maeOf(cur.j))))).join('')}</div>`).join('')}</div>
      <div class="w f sc tw" role="group" aria-label="${nm('tehon')}">${TEHON.map((t, i) => (t.k.every((k) => choices('crest').some((x) => x.id === k[1])) ? `<button type="button" class="th" data-w="${i}" aria-label="${en() ? t.en : t.n}">${tehonPic(i)}${en() ? t.en : t.n}</button>` : '')).join('')}</div>`;
    else if (tab === 'kata') bd.innerHTML = [['bowl', choices('bowl')], ['fuki', FUKI]].map(([k, L]) => `<div class="w" role="radiogroup" aria-label="${nm(k === 'bowl' ? 'hachi' : 'fuki')}">${L.map((x) => B({ k, v: x.id }, kabutoPic(k, x.id, px + 6), en() ? x.en : x.name, cur[k] === x.id && !(k === 'bowl' && MAE_DAKE.includes(maeOf(cur.j))))).join('')}</div>`).join('');
    else if (tab === 'kazari') { const t = tachi(), L = choices('crest').filter((x) => x.id !== 'none' && (ba === 'mae' || !MAE_DAKE.includes(x.id)));
      bd.innerHTML = bas + `<div class="w f sc cs" role="radiogroup" aria-label="${nm(ba)}">${B({ e: 'none' }, IC.nashi, nm('nashi'), !t)}${B({ e: EGAKU }, cur.j.e ? '<canvas class="em" width="96" height="96" style="width:100%;height:100%"></canvas>' : IC.fude, nm('egaku'), t?.k === EGAKU)}${K1863 ? B({ e: GAZOU }, ga ? '<canvas class="gm" width="96" height="96" style="width:100%;height:100%"></canvas>' : IC.gazou, nm(ga ? 'gkazari' : 'gazou'), t?.k === GAZOU) : ''}${L.map((x) => B({ e: x.id }, kabutoPic('crest', x.id, px + 6), en() ? x.en : x.name, t?.k === x.id)).join('')}</div>`;
      const c = bd.querySelector('.em'); if (c) senE(c.getContext('2d'), 96, senRead(cur.j.e), '#f3d68a'); const gm = bd.querySelector('.gm'); if (gm) gaE(gm.getContext('2d'), 96, 'mise'); }
    else if (tab === 'iro') { if (bui === 'k' && !tachi()) { const f = cur.j.k[0]; if (f) ba = f.p; else bui = 'zen'; } const q = qNow();
      bd.innerHTML = `<div class="w" role="radiogroup" aria-label="${nm('iro')}">${['zen', 'hachi', 'mabi', 'fuki', 'fuku', 'san', 'o'].map((k) => B({ b: k }, buiPic(k), nm(k), k === bui)).join('')}${cur.j.k.length ? B({ b: 'k' }, buiPic('k'), nm(ba), bui === 'k') : ''}</div>
      <div class="w"><div class="wa" tabindex="0" role="slider" aria-label="${nm('wa')}" aria-valuemin="0" aria-valuemax="360" aria-valuenow="0"><u></u><b></b></div><div class="ak" tabindex="0" role="slider" aria-label="${nm('aka')}" aria-valuemin="0" aria-valuemax="100"><b></b></div><div class="w f" style="align-content:flex-start">
        ${q >= 0 ? ['radial-gradient(circle at 34% 28%,#fff 0 9%,#6b5a48 16%,#17110c 62%)', 'radial-gradient(circle at 40% 34%,#9b7c5e,#4a3527 75%)', 'linear-gradient(135deg,#fff3c4,#c9982f 40%,#fbe6a0 56%,#8c6418)'].map((g, i) => B({ q: i }, `<i class="b" style="background:${g}"></i>`, nm('q' + i), q === i)).join('') : ''}
        ${bui === 'san' ? B({ d: -1 }, kbSvg('san', '#f3d68a'), nm('san'), dan < 0).replace('data-d', 'data-z') + [0, 1, 2, 3, 4].map((i) => B({ d: i }, `<i style="display:block;width:${20 + i * 3}px;height:16px;border-radius:2px 2px 5px 5px;background:${css(cur.j.c[4 + i])};box-shadow:0 0 0 1px rgba(236,228,210,.6)"></i>`, nm('san') + ' ' + (i + 1), dan === i)).join('') : ''}
        ${bui === 'k' && cur.j.k.length > 1 ? cur.j.k.map((t) => B({ kp: t.p }, kbSvg(t.p, '#f3d68a'), nm(t.p), t.p === ba)).join('') : ''}</div></div>
      <div class="w sw sc sl" role="radiogroup" aria-label="${isEn() ? 'Swatches' : '色見本'}">${SW.map((h) => B({ c: h }, `<i style="background:${css(h)}"></i>`, css(h), false)).join('')}</div>`; irodori(); }
    else { const kd = ga && saku === 'kiri' ? GAZOU : EGAKU, t = cur.j.k.find((x) => x.k === kd), c = t ? t.c : -1, q = t ? t.q : 2;
      bd.innerHTML = `<div class="w" style="height:100%"><canvas class="ka" role="img" aria-label="${nm('kami')}"></canvas><div class="w f dg" style="align-content:flex-start;flex:1">${K1863 ? B({ a: 'gazou' }, IC.gazou, nm('gazou'), 0, '') : ''}${ga ? B({ s: 'fude' }, IC.fude, nm('fude'), saku === 'fude') + B({ s: 'kiri' }, IC.kiri, nm('kiri'), saku === 'kiri') + B({ s: 'ten' }, IC.ten, nm('ten'), saku === 'ten') : ''}
        ${ga && saku === 'ten' ? ['hachi', 'mabi', 'fuki', 'fuku', 'san', 'o', ...(cur.j.k.length ? ['k'] : [])].map((k) => B({ b: k }, buiPic(k), nm(k === 'k' ? ba : k), k === bui)).join('') : ''}${ga && saku === 'fude' ? B({ a: 'koi' }, `<i class="b" style="background:currentColor;opacity:${KOI[koi]}"></i>`, nm('koi'), 0, '') : ''}${ga && saku === 'kiri' ? B({ a: 'tsue' }, IC.tsue, nm('tsue'), 0, '') + B({ z2: 1 }, IC.keshi, nm('keshi'), kesu) + B({ z2: 0 }, IC.tasu, nm('tasu'), !kesu) : ''}
        ${ga && saku === 'ten' ? '' : FUTO.map((w, i) => B({ f: i }, `<i style="display:block;width:${8 + i * 9}px;height:${8 + i * 9}px;border-radius:50%;background:currentColor"></i>`, (isEn() ? 'Brush ' : '筆 ') + (i + 1), futo === i)).join('')}${ga && saku !== 'fude' ? '' : B({ a: 'sym' }, IC.taisho, nm('taisho'), sym, 'push') + B({ a: 'kesu' }, IC.kesu, nm('kesu'), 0, '')}
        ${ga && saku === 'ten' ? '' : [...(kd === GAZOU ? [[-1, 2, '', ['元の色', 'Original colors']]] : []), [KIN, 2, '#e0ab48', ['金の板', 'Gold plate']], [GIN, 2, '#dfe4ea', ['銀の板', 'Silver plate']], [0x16120f, 0, '#17110c', ['黒漆の板', 'Black lacquer plate']], [0x8e2416, 0, '#9c2b1a', ['朱漆の板', 'Red lacquer plate']]].map(([h, k, g, n]) => B({ i: h, iq: k }, h < 0 ? '<i class="b" style="background:conic-gradient(#d8482f,#e9b93c,#2e9a8c,#3f73c4,#d9689a,#d8482f)"></i>' : `<i class="b" style="background:linear-gradient(145deg,rgba(255,255,255,.7),rgba(255,255,255,0) 45%,rgba(0,0,0,.35)),${g}"></i>`, n[en()], t && (h < 0 ? c < 0 : q === k && (c < 0 && kd === EGAKU ? KIN : c) === h))).join('')}</div></div>`; { const b = bd.querySelector('[data-a=kesu]'); if (b) b.disabled = !cur.j.e; } kaki(); }
    bd.dataset.t = tab; if (stN === tab + ba) bd.querySelectorAll('.sc').forEach((q, i) => { if (st[i]) [q.scrollTop, q.scrollLeft] = st[i]; });
    okuHd(); gaSync(); tn.innerHTML = [0, 1, 2].map((i) => `<button type="button" role="radio" data-n="${i}" aria-checked="${i === T.i}" aria-label="${isEn() ? 'Helmet' : '兜'} ${i + 1}">${T.v[i] ? IC.kata : AKI}</button>`).join(''); eTn();
    const km = v.querySelector('.km'); if (km) for (const b of km.children) b.setAttribute('aria-pressed', b.dataset.m === kmOn);
  };
  let kmOn = '';
  const eTn = () => { for (const b of tn.children) { const i = +b.dataset.n; if (T.v[i] && pics[i]) { b.style.backgroundImage = `url(${pics[i]})`; b.innerHTML = ''; } } };
  // 今の兜の小さな絵（置き場の印）
  const utsusu = () => { if (!ready || !kb()) return; const ry = pv.holder.rotation.y, cm = pv.camera; pv.holder.rotation.y = 0.35; cm.clearViewOffset(); cm.aspect = 1; awase(1, 1, 0.98); cm.updateProjectionMatrix(); pv.renderer.render(pv.scene, cm); const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#6b6354'; g.fillRect(0, 0, 96, 96); g.drawImage(cv, 0, 0, 96, 96); pics[T.i] = c.toDataURL('image/webp', 0.75); pv.holder.rotation.y = ry; frame(); pv.renderer.render(pv.scene, cm); eTn(); };
  const close = () => { if (gone) return; gone = true; setTrying(null); removeEventListener('resize', onSize); document.removeEventListener('keydown', key, true); pv?.dispose(); el.remove(); (had?.isConnected ? had : null)?.focus?.({ preventScroll: true }); onClose?.(); };
  const ok = () => {
    utsusu(); T.v[T.i] = cur; const gs = T.v.map((o) => o?.j.g).filter(Boolean); if (K1863 && !hozonGazou(gs)) { try { localStorage.removeItem(PIC_KEY); localStorage.removeItem('risshin_kabuto_home'); } catch (e) { /* 空きが作れなければ下で戻る */ } if (!hozonGazou(gs)) return; } if (!saveKabuto(cur)) return; saveTana(T); try { localStorage.setItem(PIC_KEY, JSON.stringify(pics)); } catch (e) { /* 絵は無くてもよい */ }
    if (G.wearPick?.hat) { const { hat, ...rest } = G.wearPick; G.wearPick = Object.keys(rest).length ? rest : null; save(G); }
    sfx('ui'); close();
  };
  const redo = (m = '') => { kmOn = m; H = null; sfx('ui'); paint(); hanashi(); };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.classList.contains('hd')) return; const d = b.dataset;
    if (d.t) { tab = d.t; if (tab === 'iro' && cur.j.k.length && bui === 'k' && !tachi()) ba = cur.j.k[0].p; H = null; sfx('ui'); paint(); }
    else if (d.p) { ba = d.p; sfx('ui'); paint(); terasu(); }
    else if (d.k) { oboe(); cur[d.k] = d.v; if (d.k === 'bowl' && MAE_DAKE.includes(maeOf(cur.j))) cur.j.k = cur.j.k.filter((t) => t.p !== 'mae'); redo(); }
    else if (d.e) { if (d.e === GAZOU) { if (!ga) { inp.click(); return; } oboe(); const o = tachi(); cur.j.k = [...cur.j.k.filter((t) => t.p !== ba && t.k !== GAZOU), o ? { ...o, k: GAZOU, c: -1, q: 2 } : newTachi(ba, GAZOU)]; ga.id = ''; gaIre(); sfx('ui'); return; } if (d.e === EGAKU && !cur.j.e) { tab = 'fude'; sfx('ui'); paint(); return; } oboe(); const o = tachi(), r = cur.j.k.filter((t) => t.p !== ba); cur.j.k = d.e === 'none' ? r : [...r, o ? { ...o, k: d.e } : newTachi(ba, d.e)]; redo(); }
    else if (d.b) { bui = d.b; dan = -1; H = null; sfx('ui'); paint(); terasu(); }
    else if (d.kp) { ba = d.kp; H = null; sfx('ui'); paint(); terasu(); }
    else if (d.z || d.d) { dan = d.d ? +d.d : -1; H = null; sfx('ui'); paint(); terasu(); }
    else if (d.c) { oboe(); H = null; iroSet(+d.c); sfx('ui'); el.querySelector('[data-a=modosu]').disabled = false; e0(); }
    else if (d.q) { oboe(); if (bui === 'k') tachi().q = +d.q; else if (bui === 'zen') cur.j.q = [+d.q, +d.q, +d.q]; else cur.j.q[PT[bui]] = +d.q; sfx('ui'); paint(); sawaru(); e0(); }
    else if (d.f) { futo = +d.f; sfx('ui'); paint(); }
    else if (d.w) { oboe(); cur = T.v[T.i] = tehonKabuto(TEHON[+d.w]); bui = 'zen'; ba = 'mae'; redo(); }
    else if (d.s) { saku = d.s; sfx('ui'); paint(); }
    else if (d.z2) { kesu = d.z2 === '1'; sfx('ui'); paint(); }
    else if (d.a === 'gazou') { sfx('ui'); inp.click(); }
    else if (d.a === 'koi') { koi = (koi + 1) % 3; sfx('ui'); paint(); }
    else if (d.a === 'tsue') { oboe(); ga.lv = (ga.lv + 1) % 4; ga.m = nuku(ga, ga.lv); sfx('ui'); gaIre(); }
    else if (d.i) { const t = cur.j.k.find((x) => x.k === (ga && saku === 'kiri' ? GAZOU : EGAKU)); if (t) { oboe(); t.c = +d.i; t.q = +d.iq; sfx('ui'); paint(); sawaru(); e0(); } }
    else if (d.n) { const i = +d.n; if (i === T.i) return; utsusu(); T.v[T.i] = cur; T.i = i; cur = T.v[i] = T.v[i] ? jiyuKabuto(T.v[i]) : copy(cur); undo.length = 0; kmOn = ''; redo(); }
    else if (d.m) { oboe(); cur = T.v[T.i] = jiyuKabuto({ fuki: 'maru', kane: 'kin', ...KUMI[+d.m] }); redo(d.m); }
    else if (d.a === 'modosu') { sfx('ui'); modori(); } else if (d.a === 'hajime') { oboe(); cur = T.v[T.i] = jiyuKabuto(firstKabuto()); redo(); }
    else if (d.a === 'sym') { sym = !sym; sfx('ui'); paint(); } else if (d.a === 'kesu') { oboe(); cur.j.e = ''; cur.j.k = cur.j.k.filter((t) => t.k !== EGAKU); redo(); }
    else if (d.a === 'ok') ok(); else if (d.a === 'x') { sfx('ui'); close(); }
  });
  // ---- 指 ----
  const drag = (node, down) => node.addEventListener('pointerdown', (e) => { const mv = down(e); if (!mv) return; e.preventDefault(); e.stopPropagation(); try { node.setPointerCapture(e.pointerId); } catch (x) { /* 掴めなくても動かせる */ } const m = (q) => q.pointerId === e.pointerId && mv(q), u = (q) => { if (q.pointerId !== e.pointerId) return; node.removeEventListener('pointermove', m); node.removeEventListener('pointerup', u); node.removeEventListener('pointercancel', u); mv(q, true); }; node.addEventListener('pointermove', m); node.addEventListener('pointerup', u); node.addEventListener('pointercancel', u); });
  for (const h of hd) drag(h, (e) => { const t = tachi(); if (!t) return null; const x = e.clientX, y = e.clientY, o = { ...t }, k = h.dataset.h, m = 0.42 / Math.max(120, cv.clientHeight * 0.75); let go = false; return (q, end) => { if (end) { if (go) { paint(); hanashi(); } return; } if (!go) { if (Math.hypot(q.clientX - x, q.clientY - y) < 3) return; go = true; oboe(); } const dx = q.clientX - x, dy = q.clientY - y; ugoku(k === 'y' ? { y: o.y - dy * m * 1.2 } : k === 's' ? { s: o.s * Math.exp((dx - dy) / 150) } : { r: o.r + (dx - dy) / 130 }); }; });
  // 二本の指：つまむ＝大きさ・ひねる＝傾き・上下＝高さ（その間は本人を回さない）
  const P = new Map(); let two = null;
  cv.addEventListener('pointerdown', (e) => { P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2 && tab === 'kazari' && tachi() && pv) { const [a, b] = [...P.values()]; two = { l: Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, a: Math.atan2(b[1] - a[1], b[0] - a[0]), y: (a[1] + b[1]) / 2, o: { ...tachi() }, ry: pv.holder.rotation.y }; oboe(); } });
  cv.addEventListener('pointermove', (e) => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, [e.clientX, e.clientY]); if (!two || P.size < 2) return; const [a, b] = [...P.values()], d = Math.atan2(b[1] - a[1], b[0] - a[0]) - two.a; ugoku({ s: two.o.s * Math.hypot(b[0] - a[0], b[1] - a[1]) / two.l, r: two.o.r + Math.atan2(Math.sin(d), Math.cos(d)), y: two.o.y - ((a[1] + b[1]) / 2 - two.y) * 0.5 / Math.max(120, cv.clientHeight * 0.75) }); pv.holder.rotation.y = two.ry; });
  const pup = (e) => { P.delete(e.pointerId); if (two && P.size < 2) { two = null; paint(); hanashi(); } }; cv.addEventListener('pointerup', pup); cv.addEventListener('pointercancel', pup);
  const wheelAt = (a, q) => { const r = a.getBoundingClientRect(), x = (q.clientX - r.left) / r.width * 2 - 1, y = (q.clientY - r.top) / r.height * 2 - 1; H[0] = ((-Math.atan2(y, x) / Math.PI / 2) % 1 + 1) % 1; H[1] = Math.min(1, Math.hypot(x, y)); if (H[2] < 0.12) H[2] = 0.75; const h = rgb(H); iroSetH(h); };
  const iroSetH = (h) => { const k = [...H]; iroSet(h); H = k; irodori2(); }, irodori2 = () => { const a = bd.querySelector('.wa b'), th = -H[0] * Math.PI * 2; if (a) { a.style.left = 50 + Math.cos(th) * H[1] * 50 + '%'; a.style.top = 50 + Math.sin(th) * H[1] * 50 + '%'; } };
  bd.addEventListener('pointerdown', (e) => {
    const a = e.target.closest('.wa,.ak,.ka'); if (!a) return; e.preventDefault(); try { a.setPointerCapture(e.pointerId); } catch (x) { /* 掴めなくても動かせる */ } a.focus?.({ preventScroll: true });
    let mv; if (a.classList.contains('ka') && ga && saku !== 'fude') { const r = a.getBoundingClientRect(), pt = (q) => [cl((q.clientX - r.left) / r.width, 0, 1), cl((q.clientY - r.top) / r.height, 0, 1)]; oboe();
      if (saku === 'ten') { mv = (q) => { ga.p = pt(q); iroSet(iroAt(ga, Math.floor(ga.p[0] * GN), Math.floor(ga.p[1] * GN))); kaki(); const b = bd.querySelector(`[data-b="${bui}"]`); if (b) b.innerHTML = buiPic(bui); }; mv(e); }
      else { let l = pt(e), R = FUTO[futo] / 2 * GN * 1.1; naoshi = 1; mv = (q) => { const p = pt(q), n = Math.max(1, Math.ceil(Math.hypot(p[0] - l[0], p[1] - l[1]) * GN / 2)); for (let s = 0; s <= n; s++) { const X = (l[0] + (p[0] - l[0]) * s / n) * GN, Y = (l[1] + (p[1] - l[1]) * s / n) * GN; for (let j = Math.max(ga.r[1], Math.floor(Y - R)); j < Math.min(ga.r[3], Y + R); j++) for (let i = Math.max(ga.r[0], Math.floor(X - R)); i < Math.min(ga.r[2], X + R); i++) if ((i + 0.5 - X) ** 2 + (j + 0.5 - Y) ** 2 < R * R) ga.m[j * GN + i] = kesu ? 0 : 1; } l = p; ga.p = p; kaki(); }; ga.m = ga.m.slice(); mv(e); } }
    else if (a.classList.contains('ka')) { const r = a.getBoundingClientRect(), pt = (q) => [cl(Math.round((q.clientX - r.left) / r.width * 63), 0, 63), cl(Math.round((q.clientY - r.top) / r.height * 63), 0, 63)]; ima = { m: sym, w: futo, p: [pt(e)] }; mv = (q) => { for (const z of q.getCoalescedEvents?.().length ? q.getCoalescedEvents() : [q]) { const p = pt(z), l = ima.p[ima.p.length - 1]; if (p[0] !== l[0] || p[1] !== l[1]) ima.p.push(p); } kaki(); }; kaki(); }
    else { oboe(); el.querySelector('[data-a=modosu]').disabled = false; H = H || hsv(iroNow()); mv = a.classList.contains('wa') ? (q) => wheelAt(a, q) : (q) => { const r = a.getBoundingClientRect(); H[2] = cl(1 - (q.clientY - r.top) / r.height, 0, 1); iroSetH(rgb(H)); }; mv(e); }
    const m = (q) => q.pointerId === e.pointerId && mv(q), u = (q) => { if (q.pointerId !== e.pointerId) return; a.removeEventListener('pointermove', m); a.removeEventListener('pointerup', u); a.removeEventListener('pointercancel', u); if (naoshi) { naoshi = 0; ga.p = null; gaIre(); sfx('ui'); } else if (ima) egaita(); else { if (ga?.p) { ga.p = null; kaki(); paint(); } e0(); } }; a.addEventListener('pointermove', m); a.addEventListener('pointerup', u); a.addEventListener('pointercancel', u);
  });
  const key = (e) => {
    const f = document.activeElement, ar = /^Arrow/.test(e.key), s = /Right|Up/.test(e.key) ? 1 : -1;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (ar && f?.classList.contains('hd')) { e.preventDefault(); const t = tachi(), k = f.dataset.h; if (t) { oboe(); ugoku({ [k]: k === 's' ? t.s * (1 + 0.05 * s) : t[k] + s * (k === 'y' ? 0.006 : 0.05) }); paint(); } }
    else if (ar && f?.matches('.wa,.ak')) { e.preventDefault(); oboe(); H = H || hsv(iroNow()); if (f.classList.contains('ak')) H[2] = cl(H[2] + 0.05 * s, 0, 1); else if (/Up|Down/.test(e.key)) H[1] = cl(H[1] + 0.06 * s, 0, 1); else H[0] = (H[0] + 0.02 * s + 1) % 1; iroSetH(rgb(H)); }
    else if (ar && f?.matches('.kj [role=radio],.kj [role=tab]')) { e.preventDefault(); const L = [...f.parentNode.querySelectorAll('button:not(:disabled)')], i = (L.indexOf(f) + (/Right|Down/.test(e.key) ? 1 : L.length - 1)) % L.length; L[i]?.focus(); }
    e.stopPropagation();
  };
  const onSize = () => { frame(); kaki(); }; document.addEventListener('keydown', key, true); addEventListener('resize', onSize);
  paint();
  if (K1856) import('./online/house.js').then((O) => {
    const own = ownKumi(O.loadOnline?.()); if (gone || !own.length) return; const km = document.createElement('div'); km.className = 'km'; km.setAttribute('role', 'group'); km.setAttribute('aria-label', isEn() ? 'Finished helmets' : '出来た兜');
    km.innerHTML = own.map((i) => `<button type="button" data-m="${i}" aria-pressed="false" aria-label="${isEn() ? 'Helmet' : '兜'} ${i + 1}">${kumiPic(i, 7)}</button>`).join(''); v.appendChild(km); if (ready) { frame(); }
  }).catch(() => {});
  Promise.all([import('./preview.js'), import('./k1861_kata.js')]).then(async ([{ Preview, seenBox }, K]) => {
    if (gone) return; seen = seenBox; KT = K; pv = new Preview(cv); if (!pv.renderer) { pv = null; return; }
    pv.hold = () => !ready; pv.grab(); await pv.loadGeneral().catch(() => {}); if (gone || !pv) return;
    ready = true; pv.holder.rotation.y = 0.1; pv.spin = 0; show(); frame(); pv.renderer.render(pv.scene, pv.camera); cv.style.visibility = ''; cv._pv = pv; requestAnimationFrame(tick); e0();
  }).catch(() => {});
  if (!('ontouchstart' in window)) el.querySelector('[data-t]')?.focus({ preventScroll: true });
}
