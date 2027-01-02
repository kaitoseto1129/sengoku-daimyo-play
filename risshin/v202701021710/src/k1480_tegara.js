// K1480（kaito 12/25「具体的に何をすれば30点が稼げるのか、足軽になれるのはどのくらい、何をすればいいか」「次のレベルに上がれるのかを書いておくか、詳細見れるようにして」）
//   ホーム：「次の位まで あと○点」に点の取り方（印と数）と目安の一行。押すと位の表が開く。
//   結果の札：この戦で取った点の内訳（前の内訳 merit.js の tegaraHtml は「くわしい記録」の中で、K1339 から画面に出ていなかった）。
//   点の決まりは merit.js のまま（ここは見せるだけ）。?try=1 の裏・?k1480=0 で前。
import { TEGARA_LADDER, tegaraSeed, tsugi, tariru } from './merit.js';
import { isEn } from './i18n.js';

export const K1480 = !(globalThis.__k71off ? globalThis.__k71off('k1480') : true);
const PT = { zako: 1, named: 3, big: 20 };        // merit.js の tegaraSettle と同じ点
const PER = 35;          // 一戦の目安：任務20＋雑兵15（merit.js の位の点を決めた時の、一戦の中央値 約35点）
const EN = { 雑兵: 'Foot soldier', 足軽: 'Ashigaru', 足軽大将: 'Ashigaru captain', 侍大将: 'Samurai commander', 武将: 'Warlord', 大名: 'Daimyo' };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = (ja, en) => (isEn() ? en : ja);
const nm = (n) => T(n, EN[n] || n);
// K1860 Y18（aimi 12/30「＋1 ＋3 ＋20 が何の点か分からない」）：字を足さず、何をすると増えるかを絵で（交わる刀＝討つ・旗に✓＝任務を果たす）。?k1860=0 で前
const K1860 = typeof location === 'undefined' || !/[?&]k1860=0(&|$)/.test(location.search);
// 印：雑兵＝陣笠、名のある侍・武将＝角の立った兜、任務＝旗
const svg = (d) => `<svg class="t8i" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${d}</svg>`;
const IC = {
  zako: svg('<path d="M12 4 23 14.5q-11 3.6-22 0z"/><path d="M7.5 17h9l-1.5 4H9z" opacity=".75"/>'),
  named: svg('<path d="M3 2q1 8 7 9h4q6-1 7-9 3 9-5 12H8Q0 11 3 2z"/><path d="M6.5 13q0-4 5.5-4.500T17.500 13l3 6h-5l-1-3h-5l-1 3h-5z"/>'),
  big: svg('<path d="M4 2h2.200v20H4z"/><path d="M7.500 3H21l-3.500 4.500L21 12H7.500z"/>'),
  utsu: svg('<path d="M3 2l4 1 10 11 2-1 1.500 1.500-2 2 3 4-1.500 1.500-4-3-2 2L12.500 18l1-2L3.500 6z"/><path d="M21 2l-4 1-4 4.500 3 3L20.500 6z"/><path d="M8.500 12.500l3 3-1 2 1.500 2-1.500 1.500-2-2-4 3L3 20.500l3-4-2-2L5.500 13l2 1z"/>'),
  hata: svg('<path d="M3 2h2.200v20H3z"/><path d="M6.500 3H22v11H6.500zM9 8.500l3.500 3.500L20 5.800 18.300 4l-5.800 4.800L10.700 7z" fill-rule="evenodd"/>'),
};
// 絵が増えた分、行は切らずに折り返す（字は 14px 以上）
const CSS1860 = `<style>.hub.k1480 .hub-growth.k1860{font-size:max(14px,1em)!important}.hub.k1480 .hub-growth.k1860 .t8r{flex-wrap:wrap!important;letter-spacing:0!important;gap:0 8px!important}@media (max-width:700px){.hub.k1480 .hub-growth.k1860{padding:2px!important}.hub.k1480 .hub-growth.k1860 .t8r{line-height:1.3}.hub.k1480 .hub-growth.k1860 .t8d{display:none}.hub.k1480 .hub-growth.k1860 .t8r b{letter-spacing:-.04em}.hub.k1480 .hub-growth.k1860 .t8r b::after{content:'›';margin-left:2px}}@media (min-width:1000px) and (min-height:600px){#screen .hub.k1480 .hub-growth.k1860{font-size:max(18px,calc(18px * var(--text-scale,1)))!important}}</style>`;
// 成長の行だけ：何をするか（絵）→ 何点。交わる刀＝討つ
const gain = (k, t) => `<span class="t8c">${k === 'big' ? IC.hata : `${IC.utsu}${IC[k]}`}${t}</span>`;
const CSS = `<style>
.t8i{width:1.35em;height:1.35em;vertical-align:-.3em;flex:none}
.t8c{display:inline-flex;align-items:center;gap:2px;white-space:nowrap;color:var(--washi,#ece4d2)}.t8c .t8i{color:#e4b951}
.hub.k1480 .hub-growth{display:block;box-sizing:border-box;border:1px solid rgba(194,162,90,.55);border-radius:6px;background:rgba(20,18,15,.86);color:var(--washi,#ece4d2);min-height:46px;padding:3px 4px;cursor:pointer;pointer-events:auto;line-height:1.5;text-align:center;-webkit-tap-highlight-color:transparent}
.hub.k1480 .hub-growth .t8r{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:0 10px}
.hub.k1480 .hub-growth b{display:inline;color:var(--kin)}
.hub.k1480 .hub-growth .t8m{display:inline-flex;align-items:center;gap:3px;color:#e6c879;white-space:nowrap}.hub.k1480 .hub-growth .t8d{color:var(--washi,#ece4d2);text-decoration:underline;text-underline-offset:3px;white-space:nowrap}
@media (max-height:500px){.hub.k1480 .hub-growth .t8c{gap:0;letter-spacing:-.04em}.hub.k1480 .hub-growth .t8r{gap:0 6px}.hub.k1480 .hub-growth .t8m{gap:1px}}
.hub.k1480 .hub-stairs i.now::before{display:none}
.hub.k1480.k1270 .hub-me canvas{height:calc(100% - var(--stair-h) - 52px)}
@media (hover:hover){.hub.k1480 .hub-growth:hover{border-color:#e8c77a}}
@media (min-height:501px){.hub.k1480 .hub-growth{font-size:17px;padding:6px 10px}.hub.k1480.k1270 .hub-me canvas{height:calc(100% - var(--stair-h) - 74px)}}
.t8s{position:fixed;inset:0;z-index:9998;background:rgba(8,6,4,.78);display:flex;align-items:center;justify-content:center;padding:8px max(12px,env(safe-area-inset-right,0px)) 8px max(12px,env(safe-area-inset-left,0px))}
.t8s .bx{box-sizing:border-box;width:min(720px,100%);max-height:100%;overflow:auto;background:#1a1510;border:1px solid #b8963e;border-radius:10px;padding:10px 16px 14px;color:#f1e9d8;font:600 15px/1.5 var(--ui,system-ui,sans-serif)}
.t8s .hd{display:flex;align-items:center;gap:14px;margin-bottom:6px}.t8s h2{margin:0;font:800 20px/1.3 var(--display,serif);color:#e8c77a}
.t8s .hd span{flex:1}.t8s button{min-height:44px;min-width:88px;border-radius:8px;border:1px solid #b8963e;background:#2a241b;color:#f1e9d8;font:700 16px var(--ui,system-ui,sans-serif);cursor:pointer}
.t8s .co{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px}
.t8s ol,.t8s ul{margin:0;padding:0;list-style:none}
.t8s ol li{display:flex;justify-content:space-between;padding:4px 10px;border-bottom:1px solid rgba(194,162,90,.25);color:#b9b09c}
.t8s ol li.past{color:#ece4d2}.t8s ol li.now{background:linear-gradient(90deg,#7a5c24,#4a3716);color:#fff;border-radius:4px}
.t8s ol li.now span:first-child::before{content:'▶ ';font-size:.8em}
.t8s ul.w li{display:flex;align-items:center;gap:10px;padding:4px 0;font-size:16px}.t8s ul.w .t8i{width:26px;height:26px;color:#e4b951}.t8s ul.w b{margin-left:auto;color:#e8c77a;font-size:19px;white-space:nowrap}
.t8s ul.n{margin-top:6px;padding-top:6px;border-top:1px solid rgba(194,162,90,.4);font-size:14px}.t8s ul.n li{padding:1px 0 1px 1em;text-indent:-1em}.t8s ul.n li::before{content:'・'}
@media (max-width:560px){.t8s .co{grid-template-columns:1fr}}
.t8g{display:flex;align-items:center;flex-wrap:wrap;gap:4px 14px;margin:6px 0 0;padding:4px 12px;border:1px solid rgba(194,162,90,.4);border-radius:4px;background:rgba(8,6,4,.55);font-size:15px}
.t8g .off{opacity:.45}.t8g .sum{color:#f0d890;font-size:18px;font-weight:700;white-space:nowrap}
.t8g .lv{flex:1 1 200px;display:flex;align-items:center;gap:8px;white-space:nowrap}.t8g .lv em{font-style:normal;color:#f0d890}
.t8g .br{flex:1;min-width:40px;height:8px;border-radius:4px;background:rgba(255,255,255,.14);overflow:hidden}.t8g .br i{display:block;height:100%;background:#c2a25a}
@media (max-height:500px){.ev2 .t8g{margin-top:4px;padding:1px 10px;font-size:14px}.ev2 .rs-card:has(.t8g) .rs-rew li:has([data-rs-self]){display:none}}
</style>`;

const chip = (k, t, cls = '') => `<span class="t8c ${cls}">${IC[k]}${t}</span>`;
const capOf = (i) => TEGARA_LADDER[i].cap ?? TEGARA_LADDER[i].rank;
// 次の位が開くまでの戦の数（位の上限 RANK_CEIL は merit.js の capStep と同じ比べ）。この編では開かない時は 0
function openIn(next, o) {
  const at = Math.max(0, Math.min(o.at | 0, o.ceil.length - 1));
  for (let i = at; i < o.ceil.length; i++) if (Math.max(2, o.ceil[i]) >= capOf(next)) return i - at + 1;
  return 0;
}
// 目安の一行。o = { step 今の位, ceil 戦ごとの上限, at 次の戦の番号 }
function guide(G, o) {
  const next = o.step + 1, need = tsugi(o.step, tegaraSeed(G)).need;
  if (o.step === 0) return `<span aria-hidden="true">▶</span> ${T('初陣を終えればなれる', 'Finish one battle')}`;
  const wait = openIn(next, o);
  if (!wait) return next === 5 ? T('大名は豊臣編から', 'Toyotomi chapter') : T('この編で上がれるのはここまで', 'Top rank in this chapter');
  if (need <= 0) return wait === 1 ? T('次の戦を終えればなれる', 'Finish the next battle') : T(`点は足りた。あと${wait}戦でなれる`, `${wait} more battles`);
  const n = Math.max(wait, Math.ceil(need / PER));
  const z = (k) => chip('zako', T(`${k}人`, `×${k}`)), m = chip('big', ''), or = T('か', 'or');
  if (n === 1) return need <= PT.big ? `${m} ${or} ${z(need)}` : `${z(need)} ${or} ${m}＋${z(need - PT.big)}`;
  if (wait > Math.ceil(need / PER)) return T(`あと${n}戦`, `${n} battles`);   // 点より先に、位が開く戦を待つ時
  return K1860 ? T(`あと約${n}戦`, `~${n} battles`) : T(`あと約${n}戦（一戦${PER}点）`, `~${n} battles (${PER} each)`);   // 一戦の点は［詳しく］の中
}
// hub.js の .hub-growth の代わり
export function growthHtml(G, o) {
  const { nx, need, enough } = tsugi(o.step, tegaraSeed(G));
  if (!nx) return `${CSS}<button type="button" class="hub-growth" id="hub-t8"><b>${T('手柄の位は最高に到達', 'Merit rank at maximum')}</b></button>`;
  return `${CSS}${K1860 ? CSS1860 : ''}<button type="button" class="hub-growth${K1860 ? ' k1860' : ''}" id="hub-t8" aria-haspopup="dialog"><span class="t8r"><b>${enough ? T(`次の位「${esc(nx.name)}」 戦功は足りた`, `Ready for ${nm(nx.name)}`) : T(`次の位「${esc(nx.name)}」まで あと${need}点`, `${need} pts to ${nm(nx.name)}`)}</b><span class="t8d">${T('詳しく', 'Details')} ›</span></span><span class="t8r">${(K1860 ? gain : chip)('zako', `＋${PT.zako}`)}${(K1860 ? gain : chip)('named', `＋${PT.named}`)}${(K1860 ? gain : chip)('big', `＋${PT.big}`)}<span class="t8m">${guide(G, o)}</span></span></button>`;
}
export function openTegara(G, o, back) {
  const pts = tegaraSeed(G), top = Math.max(0, ...o.ceil);
  const el = document.createElement('div'); el.className = 't8s';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 't8h');
  el.innerHTML = `<div class="bx"><div class="hd"><h2 id="t8h">${T('手柄と位', 'Merit and rank')}</h2><span>${T(`今 ${pts}点`, `Now ${pts} pts`)}</span><button type="button">${T('閉じる', 'Close')}</button></div>
<div class="co"><ol>${TEGARA_LADDER.map((l, i) => `<li class="${i < o.step ? 'past' : i === o.step ? 'now' : ''}"${i === o.step ? ' aria-current="true"' : ''}><span>${nm(l.name)}</span><span>${l.pt}${T('点', ' pts')}</span></li>`).join('')}</ol>
<div><ul class="w"><li>${IC.zako}<span>${T('雑兵を討つ', 'Defeat a foot soldier')}</span><b>＋${PT.zako}</b></li><li>${IC.named}<span>${T('名のある侍や武将を討つ', 'Defeat a named samurai or warlord')}</span><b>＋${PT.named}</b></li><li>${IC.big}<span>${T('任務を果たすか、敵の大将を討つ（一戦に一度）', 'Complete the mission or defeat the enemy general (once per battle)')}</span><b>＋${PT.big}</b></li></ul>
<ul class="n"><li>${T('足軽には、初陣を終えればなれる', 'You become Ashigaru after your first battle')}</li><li>${T('一つの戦で上がるのは一段まで', 'You can rise one rank per battle')}</li><li>${T(`一戦の目安は${PER}点（任務と雑兵${PER - PT.big}人）`, `About ${PER} pts a battle: mission + ${PER - PT.big} soldiers`)}</li>${top < 5 ? `<li>${T('大名は豊臣編から', 'Daimyo opens in the Toyotomi chapter')}</li>` : ''}</ul></div></div></div>`;
  const x = el.querySelector('button'), close = () => { el.remove(); document.removeEventListener('keydown', key, true); back?.focus?.({ preventScroll: true }); };
  const key = (e) => { if (!el.isConnected) { document.removeEventListener('keydown', key, true); return; } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Tab') { e.preventDefault(); x.focus(); } };
  x.onclick = close; el.addEventListener('click', (e) => { if (e.target === el) close(); });
  document.addEventListener('keydown', key, true);
  document.body.appendChild(el); x.focus({ preventScroll: true });
}
// 客5（1/02 立身の係・docs/specs/k0102_tsugi.md）：「続く訳」を締めの札に一つ。位の点の右に、次の位の立ち姿（ホームの控えの絵の胸から上）を出し、分母の数の代わりに「あと N」。
//   点が足りた時は数を出さず姿だけ。一番上の位と、この編では開かない位（織田編の大名）では出さない。?k0102tn=0 で前
const K0102TN = typeof location === 'undefined' || !/[?&]k0102tn=0(&|$)/.test(location.search);
const MEPIC = [0, 0, 2, 3, 4, 5];   // 位の段 → assets/home/k1449_me?.webp（merit.js の TG_PIC と同じ）
const CSSTN = '<style>.t8g .nx{display:inline-flex;align-items:center;gap:8px;white-space:nowrap;margin-left:auto}.t8g .nx i{display:block;width:44px;height:44px;margin:-4px 0;border-radius:4px;background:var(--me) -17px -12px/80px 120px no-repeat,radial-gradient(#6a5836,#2a2118);box-shadow:0 0 0 1px rgba(194,162,90,.6)}.t8g .nx b{color:#f0d890;font-size:18px;margin-left:2px}@media (max-height:500px){.t8g .nx i{width:30px;height:28px;margin:-1px 0 -2px;background-size:66px 99px,auto;background-position:-15px -12px,0 0}.t8g .nx{gap:5px}.t8g .nx b{font-size:16px}}</style>';   // 立ち姿の絵（480×720）の胸から上だけを見せる。絵が無ければ地の色だけ
function nextHtml(tg) {
  const nx = TEGARA_LADDER[tg.stepAfter + 1]; if (!nx) return '';
  const need = Math.max(0, nx.pt - tg.after), src = new URL(`../assets/home/k1449_me${MEPIC[tg.stepAfter + 1]}.webp`, import.meta.url).href;
  return `${CSSTN}<span class="nx" role="img" aria-label="${need ? T(`次の位「${nx.name}」まで あと${need}点`, `${need} pts to ${nm(nx.name)}`) : T(`次の位「${nx.name}」 点は足りた`, `Ready for ${nm(nx.name)}`)}"><i style="--me:url('${src}')"></i>${need ? `<span>${T('あと', '')}<b>${need}</b>${T('', ' to go')}</span>` : ''}</span>`;
}
// 結果の札の一行：取った点の内訳と、位の進み。tg は merit.js の tegaraSettle の返り
export function resultRow(tg, ceils) {   // ceils＝この後の戦の位の上限（RANK_CEIL の残り）
  if (!K1480 || !tg) return '';
  const k = tg.to ? Math.max(0, Math.min(1, (tg.after - tg.from) / (tg.to - tg.from))) : 1;
  const open = tg.stepAfter + 1 < TEGARA_LADDER.length && (!ceils || Math.max(2, ...ceils) >= capOf(tg.stepAfter + 1));
  const c = (key, n, p) => chip(key, `${n == null ? '' : `×${n} `}＋${p}`, p ? '' : 'off');
  return `${CSS}<div class="t8g" role="group" aria-label="${T(`手柄 ${tg.pts}点`, `Merit ${tg.pts} pts`)}">${c('zako', tg.zako, tg.zako * PT.zako)}${c('named', tg.named, tg.named * PT.named)}${c('big', null, tg.big)}<span class="sum">＝ ${tg.pts}${T('点', ' pts')}</span>${K0102TN && open ? nextHtml(tg) : ''}
<span class="lv">${tg.stepAfter > tg.stepBefore ? `${nm(tg.titleBefore)} → <em>${nm(tg.titleAfter)}</em>` : nm(tg.titleAfter)}<span class="br"><i style="width:${(k * 100).toFixed(1)}%"></i></span>${K0102TN ? (open ? '' : `${tg.after}`) : `${tg.after}${tg.to && !tariru(tg.after, tg.to) ? `／${tg.to}` : ''}`}</span></div>`;
}
