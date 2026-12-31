// K1862（aimi 12/30「たたかいの画面、文字が多すぎて見づらい。シンプルかつ必須な情報は入れて欲しい。それか、ここを押してみる」）：
//   指の端末とパソコンの戦で、いつも見える字を「任務の一行・両軍の人数・行き先の名・近い武将の名」に絞る。任務の札の中身（番号の並び・二行目）は、
//   一行を押すと三秒だけ開く。初めての人の手ほどきの間・町・稽古は前のまま。?k1862=0 で前
import { SPEAR, SWORD_ICO, BOW_ICO, GUN_ICO } from './hud_jk.js';
const WPN = { '刀へ': ['sword', SWORD_ICO], '槍へ': ['spear', SPEAR], '弓へ': ['bow', BOW_ICO], '鉄砲へ': ['gun', GUN_ICO] };
const ON = typeof location === 'undefined' || !/[?&]k1862=0(&|$)/.test(location.search);
const MAX = 18;
const CSS = `
html.k1862:root body #hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog#h-prog{ visibility:hidden !important; }
html.k1862:root body #hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog#h-prog :is(*){ visibility:hidden !important; }
html.k1862.k1862-open:root body #hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog#h-prog,
html.k1862.k1862-open:root body #hud#hud#hud#hud#hud#hud#hud #h-prog#h-prog#h-prog#h-prog#h-prog :is(*){ visibility:visible !important; }
html.k1862 #k1862-line{ position:fixed; z-index:6; right:calc(70px + env(safe-area-inset-right, 0px)); top:calc(8px + env(safe-area-inset-top, 0px)); box-sizing:border-box; max-width:216px; min-height:44px;
  padding:4px 8px; border:0; border-right:3px solid var(--kin,#c2a25a); border-radius:6px; background:rgba(14,12,10,.84); color:var(--iro-washi-0,#fff3df);
  font:700 17px/1.3 var(--iro-ji,) "Hiragino Mincho ProN","Yu Mincho",serif; text-align:right; word-break:keep-all; overflow-wrap:anywhere; text-wrap:balance; pointer-events:auto; cursor:pointer; }
html.k1862 #k1862-line[hidden], html:not(.k1862) #k1862-line, html.k1862-open #k1862-line, html.k1862 body:has(#pause:not([hidden])) #k1862-line, html.k1862 body:has(#bigmap:not([hidden])) #k1862-line, html.k1862 body:has(#intro:not([hidden])) #k1862-line{ display:none !important; }
html.k1862 body #hud #jk-vit .jk-name{ display:none !important; }
html.k1862 body #k1514 .r :is(em,.d){ display:none !important; }
html.k1862 body #tc button:has(> svg) > .name{ display:none !important; }
/* 知らせは同時に一つ：大きい札 → 台詞 → 掛け声 → 右の短い知らせ の順 */
html.k1862 body:has(#banner.show) :is(#subtitle,#bark,#toasts,#hint){ display:none !important; }
html.k1862 body:has(#subtitle:not(:empty)) :is(#bark,#toasts,#hint){ display:none !important; }
html.k1862 body:has(#bark:not(:empty)) :is(#toasts,#hint){ display:none !important; }
html.k1862 body #toasts > *:not(:last-child){ display:none !important; }
/* 大きい画面（パソコン）は任務の字と止めるの字を一回り大きく */
@media (min-width:1000px) and (min-height:600px) { html.k1862 #k1862-line{ font-size:19px; max-width:280px; } html.k1862 body #side-pause span{ font-size:16px !important; }
  html.k1862 body #side-pause{ min-width:60px; min-height:60px; }
  html.k1862 body #wpn-icons button{ width:60px !important; min-width:60px !important; height:60px !important; }
  html.k1862 body #wpn-icons button b{ font-size:16px !important; }
  html.k1862 body #g18-keys kbd{ font-size:18px; } }
/* 持ち替えの釦は字の代わりに次の武器の絵 */
html.k1862 body #tc .tb[data-b=wpn][data-k1862] > .name{ display:none !important; }
html.k1862 body #tc .tb[data-b=wpn][data-k1862]::after{ content:""; position:absolute; inset:18%; background:center/contain no-repeat; pointer-events:none; }
${Object.values(WPN).map(([k, u]) => `html.k1862 body #tc .tb[data-b=wpn][data-k1862=${k}]::after{ background-image:url("${u}"); }`).join('\n')}
/* 行き先の名は出て六秒だけ（旗の印と任務の一行は残る。敵の武将の名は残す） */
html.k1862.k1862-nopin body #goal-sign .gs-tag:not(:has(.gs-sword[style*="block"])) > span{ display:none !important; }
`;
let line = null, shown = '', openT = 0, fitW = 0, pin = '', pinT = 0, fitT = 0;
// 長い任務（読点があって十二字超・または十八字超）は、読点で切った一番後ろの「何をするか」を残す
export function k1862Short(s) {
  let t = String(s || '').replace(/^\s*[①-⑳]?[\d０-９]*[\s　]*/, '').trim();
  if (t.length <= (t.includes('、') ? 12 : MAX)) return t;
  const parts = t.split(/[、。]/).filter(Boolean);
  t = parts[parts.length - 1] || t;
  return t.length <= MAX ? t : t.slice(0, MAX - 1) + '…';
}
export function k1862Tick(game) {
  if (!ON || typeof document === 'undefined') return;
  const b = game.battle, hud = document.getElementById('hud');
  const on = !!b && !b.def.town && !b.def.dojo && !b.ended && !!hud && !hud.hidden && !/\b(novice|photo|ending)\b/.test(hud.className);
  const prog = on ? document.getElementById('h-prog') : null;
  const li = prog && !prog.hidden ? prog.querySelector('#battle-goal-list li.now span, .pg-goals li.now span') || prog.querySelector('.pg-st span') : null;
  // 任務の字（数の <em> を除く）。進みは札が今の行に出している数（満ちていない時だけ）か、行き先の距離のどちらか一つ
  const em = li?.querySelector('em'), num = em?.textContent.match(/(\d+)\s*\/\s*(\d+)/);
  let text = li ? k1862Short([...li.childNodes].filter((n) => n !== em).map((n) => n.textContent).join('')) : '';
  if (text) {
    const m = num ? null : document.getElementById('goal-sign')?.textContent.match(/(\d+)\s*m/);
    if (num && +num[1] < +num[2]) text += ' ' + num[1] + '/' + num[2]; else if (m) text += ' あと' + m[1] + 'm';
  }
  document.documentElement.classList.toggle('k1862', !!text);
  if (!text) { if (line) line.hidden = true; return; }
  if (!line) {
    const st = document.createElement('style'); st.id = 'k1862-css'; st.textContent = CSS; document.head.appendChild(st);
    line = document.createElement('button'); line.type = 'button'; line.id = 'k1862-line';
    line.addEventListener('pointerdown', (e) => e.stopPropagation());
    line.addEventListener('click', () => {
      document.documentElement.classList.add('k1862-open'); clearTimeout(openT);
      openT = setTimeout(() => document.documentElement.classList.remove('k1862-open'), 3000);
    });
    document.body.appendChild(line);
    // 開いた札をもう一度押すと閉じる
    document.addEventListener('pointerdown', (e) => {
      if (!document.documentElement.classList.contains('k1862-open')) return;
      const r = document.getElementById('h-prog')?.getBoundingClientRect();
      if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { document.documentElement.classList.remove('k1862-open'); e.stopPropagation(); e.preventDefault(); }
    }, true);
  }
  line.hidden = false;
  const wb = document.querySelector('#tc .tb[data-b=wpn]');
  if (wb) { const k = WPN[wb.firstChild?.textContent]?.[0] || ''; if (wb.dataset.k1862 !== k) { if (k) { wb.dataset.k1862 = k; wb.setAttribute('aria-label', wb.firstChild.textContent); } else delete wb.dataset.k1862; } }
  const pn = document.querySelector('#goal-sign .gs-tag > span')?.textContent || '';
  if (pn && pn !== pin) { pin = pn; pinT = performance.now(); }
  document.documentElement.classList.toggle('k1862-nopin', !!pin && performance.now() - pinT > 6000);
  if (text !== shown || fitW !== innerWidth || performance.now() - fitT > 2000) {
    shown = text; fitW = innerWidth; fitT = performance.now(); line.style.maxWidth = ''; line.textContent = text; line.setAttribute('aria-label', '任務：' + text + '（押すと詳しく）');
    // 両軍の人数の帯に掛からない幅（字が変わる時と画面の向きが変わる時だけ測る）
    const bar = document.querySelector('#k1514 .t')?.getBoundingClientRect();
    // 右上の地図の左に置く（地図の大きさは画面で違う）
    const map = document.getElementById('jk-map')?.getBoundingClientRect();
    line.style.right = map && map.width && map.left > innerWidth / 2 ? Math.round(innerWidth - map.left + 8) + 'px' : '';
    if (bar && bar.width) line.style.maxWidth = Math.max(120, Math.min(280, Math.floor(line.getBoundingClientRect().right - bar.right - 6))) + 'px'; else fitW = 0;
  }
}
