import { dressSkip } from './k1686_skip.js';   // K1686 飛ばす釦の共通の部品
import { kanZeni } from './screens.js';
import { isEn, addEn } from './i18n.js';
import { winTrail } from './audio.js';
import { RANKS } from './state.js';
// 12/05 K516：首実検の褒美の幕（「褒美」の札だけ英語で、中の二行が日本語のまま残っていた）
if (isEn()) addEn([['感状と、あつい褒美', 'A letter of commendation and a generous reward'], ['感状と、褒美', 'A letter of commendation and a reward'], ['褒美を取らせる', 'You are rewarded']]);
// 首実検の場面：勝った後、結果の画面の前。陣幕の中で大将が床几に座り、旗本が並ぶ前で、討った将の名と手柄が読み上げられ、褒美と出世が言い渡される。
// 首そのものは見せず、首桶と白布だけ。10〜15秒で、触れば飛ばせる。全60戦の共通。保存には触れない（読み上げは結果 r の中身だけ）。
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const quiet = () => typeof window === 'undefined' || window.__autoplay || window.__norender === true || /[?&](autoplay|norender|bot)/.test(location.search);

const CSS = `<style>
.kj{position:fixed;inset:0;z-index:9000;background:var(--iro-sumi-0,#0b0907);color:var(--iro-washi,#ece4d2);font-family:inherit;overflow:hidden;cursor:pointer;touch-action:manipulation;opacity:0;transition:opacity .6s}
.kj.on{opacity:1}
.kj .sky{position:absolute;inset:0 0 62% 0;background:linear-gradient(var(--iro-sumi,#1a1410),var(--iro-sumi-3,#2b2018))}
.kj .floor{position:absolute;inset:38% 0 0 0;background:linear-gradient(var(--iro-sumi-3,#3a2d1f),var(--iro-sumi,#150f0a))}
.kj .maku{position:absolute;left:0;right:0;top:0;height:30%;display:flex}
.kj .maku i{flex:1;background:linear-gradient(var(--iro-washi,#e9e2cf),var(--iro-washi-2,#c9c0a8));border-right:2px solid #0006;box-shadow:inset 0 -14px 18px #0005;animation:kjw 6s ease-in-out infinite}
.kj .maku i:nth-child(odd){background:linear-gradient(var(--iro-sumi-2,#1c1814),var(--iro-sumi-0,#0e0c0a));border-right:2px solid rgba(var(--iro-kin-c,194,162,90),0.333)}
.kj .maku i:nth-child(2){animation-delay:-1s}.kj .maku i:nth-child(3){animation-delay:-2s}.kj .maku i:nth-child(4){animation-delay:-3s}
.kj .men{position:absolute;left:0;right:0;top:12%;bottom:27%}
.kj .men svg{position:absolute;inset:0;width:100%;height:100%}
.kj .box{position:absolute;left:4%;right:4%;bottom:5%;min-height:21%;background:rgba(var(--iro-sumi-c,20,18,15),0.902);border:1px solid var(--iro-kin,#c2a25a);border-radius:6px;padding:12px 20px;box-sizing:border-box;display:flex;align-items:center;gap:16px}
.kj .box .t{flex:1;font-size:max(16px,calc(18px * var(--text-scale,1)));line-height:1.6;letter-spacing:.08em;transition:opacity .35s}
.kj .box .t b{display:block;font-size:max(20px,calc(24px * var(--text-scale,1)));letter-spacing:.14em}
.kj .box .k{background:var(--iro-shu-5,#7a1b16);border:1px solid var(--iro-kin,#c2a25a);padding:4px 14px;font-size:max(15px,calc(16px * var(--text-scale,1)));letter-spacing:.2em;white-space:nowrap}
.kj .box .t.off{opacity:0}
.kj .sk{position:absolute;right:12px;top:12px;min-height:44px;min-width:76px;background:rgba(var(--iro-sumi-c,20,18,15),0.8);color:var(--iro-washi,#ece4d2);border:1px solid var(--iro-kin,#c2a25a);border-radius:4px;font-size:max(15px,calc(15px * var(--text-scale,1)));cursor:pointer}
@keyframes kjw{50%{transform:translateX(3px) skewX(.6deg)}}
@media (prefers-reduced-motion:reduce){.kj,.kj .box .t{transition:none}.kj .maku i{animation:none}}
</style>`;

// 陣幕の中：奥に大将（床几）、左右に旗本、手前に首桶（白布をかけたまま）。顔は描かず、影の形だけ
function hallSvg() {
  const man = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-12 0 L-9 -34 Q0 -42 9 -34 L12 0 Z"/><circle cx="0" cy="-44" r="8"/><path d="M-10 -48 Q0 -62 10 -48 L12 -44 L-12 -44Z" fill="var(--iro-sumi-0,#0d0b09)"/><rect x="-1.5" y="-70" width="3" height="40" fill="var(--iro-sumi,#1a1612)"/></g>`;
  const row = [[70, 150], [140, 160], [210, 150], [610, 150], [680, 160], [750, 150]].map(([x, y], i) => man(x, y, i % 2 ? 1.05 : 1, '#2c2620')).join('');
  const back = [[110, 118], [180, 120], [650, 118], [720, 120]].map(([x, y]) => man(x, y, .8, '#211c17')).join('');
  const lord = `<g transform="translate(420 140)"><path d="M-30 0 L-24 -26 H24 L30 0Z" fill="var(--iro-kin-5,#5b4326)"/><path d="M-26 -26 L-18 -62 Q0 -72 18 -62 L26 -26Z" fill="var(--iro-sumi-2,#2a1f18)"/><path d="M-28 -50 L-48 -26 L-30 -22Z M28 -50 L48 -26 L30 -22Z" fill="var(--iro-sumi-2,#241a14)"/><circle cx="0" cy="-74" r="9" fill="var(--iro-sumi-2,#2a1f18)"/><path d="M-16 -78 Q0 -104 16 -78 L10 -70 H-10Z" fill="var(--iro-sumi,#14100c)"/><path d="M0 -104 L-9 -118 M0 -104 L9 -118" stroke="var(--iro-kin,#c2a25a)" stroke-width="3"/><rect x="-3" y="-4" width="6" height="26" fill="var(--iro-sumi-4,#4a3a28)"/></g>`;
  const tubs = [[330, 185], [420, 195], [510, 185]].map(([x, y]) => `<g transform="translate(${x} ${y})"><ellipse cx="0" cy="22" rx="26" ry="7" fill="#0006"/><path d="M-22 -8 L-26 22 H26 L22 -8Z" fill="var(--iro-kin-5,#6b4a28)"/><path d="M-24 6 H24" stroke="var(--iro-sumi-2,#2a1a0c)" stroke-width="2"/><path d="M-24 -10 Q0 -28 24 -10 L22 -4 Q0 -16 -22 -4Z" fill="var(--iro-washi,#efe9d8)"/></g>`).join('');
  return `<svg viewBox="0 20 840 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${back}${row}${lord}${tubs}</svg>`;
}

// 読み上げる段：討った名のある将ごと → 手柄 → 褒美 → 出世
export function kubijikkenSteps(r) {
  const lines = r.lines || [];
  const heads = [...new Set(lines.filter((l) => l.label === '敵武将撃破' && l.detail).map((l) => String(l.detail).trim()).filter(Boolean))];
  const special = lines.find((l) => l.big && l.label !== '敵武将撃破' && l.pts > 0);
  const steps = [];
  for (const n of heads.slice(0, 3)) steps.push({ k: '首', b: n, x: '討ち取り、見事である' });
  if (heads.length > 3) steps.push({ k: '首', b: `ほか${heads.length - 3}人`, x: 'いずれも確かに改めた' });
  if (special) steps.push({ k: '手柄', b: String(special.label).replace(/。.*$/, ''), x: '功、抜きん出たり' });
  else if (!heads.length) {
    // 11/19 k365-cloud-48：名のある将を討たなかった時も、討った侍・足軽の数を読み上げる（「戦場での働き」だけでは何をしたか分からなかった）
    const cnt = (lb) => { const l = lines.find((x) => x.label === lb); return l ? parseInt(String(l.detail), 10) || 0 : 0; };
    const sam = cnt('敵侍撃破'), ash = cnt('敵足軽撃破');
    const did = [sam ? `侍${sam}人` : '', ash ? `足軽${ash}人` : ''].filter(Boolean).join('・');
    steps.push({ k: '手柄', b: did ? `${did}を討つ` : '戦場での働き', x: '皆が見ておった' });
  }
  // 褒美：討った将・特別な手柄・戦功の大きさで変わる（このあとの評定でも褒美を賜る）
  const score = heads.length * 2 + (special ? 2 : 0) + ((r.total || 0) >= 150 ? 2 : (r.total || 0) >= 110 ? 1 : 0);
  steps.push({ k: '褒美', b: score >= 5 ? '感状と、あつい褒美' : score >= 3 ? '感状と、褒美' : '褒美を取らせる', x: r.reward > 0 ? (isEn() ? `${+(+r.reward).toFixed(1)} kan` : `金${kanZeni(r.reward)}`) : '' });   // 11/19 k365-cloud-48：戦功の札の金と同じ額を読み上げる
  // 12/23 F62：北条・毛利などの家は rankNameAfter が空で「に取り立てる」だけになる。?f62rank=1 の時だけ、画面のほかの所（screens.js）と同じく RANKS の名で埋める（既定は切）
  const f62rank = typeof location !== 'undefined' && /[?&]f62rank=1/.test(location.search);
  const rkA = r.rankNameAfter || (f62rank ? RANKS[r.rankAfter]?.name : '') || '', rkB = r.rankNameBefore || (f62rank ? RANKS[r.rankBefore]?.name : '') || '';
  if (r.promoted) steps.push({ k: '出世', b: `${rkA}に取り立てる`, x: rkB ? `${rkB}より、これよりは${rkA}じゃ` : '' });
  return steps.slice(0, 5);
}

export function kubijikken(r, done, o = {}) {
  if (typeof document === 'undefined' || quiet() || !r || !r.mainDone || r.downInfo || o.skip) return done();
  winTrail('首実検');
  const steps = kubijikkenSteps(r);
  const per = Math.min(3000, Math.max(2200, 13000 / steps.length));
  const el = document.createElement('div');
  el.className = 'kj'; el.setAttribute('role', 'dialog'); el.tabIndex = -1;
  // 11/8 九5・四1（戸次川）：平たい黒い人影と茶色の箱の切り絵は「板の兵」に見えた。人と首桶の影は描かず、陣幕と札だけ
  // 11/8 critic60 八王子（四1・八1）：白い幕と黒い幕の縞も切り絵に見えた。後ろはその戦を 3D で撮った絵（assets/story）を暗く敷き、描いた幕は出さない
  // 11/18 k365-cloud-48：class を shot にすると index.html の .shot（fixed・z-index:60）が効き、読み上げの札と「飛ばす」の上に被さって字が見えなかった（全戦）。名を kj-shot に分ける
  const shot = o.shot || (r.shotId ? new URL(`../assets/story/${String(r.shotId).replace(/_shisha$/, '')}.webp`, import.meta.url).href : '');
  el.innerHTML = `${CSS}<div class="sky"></div><div class="floor"></div>${shot ? `<div class="kj-shot" style="position:absolute;inset:0;background:var(--iro-sumi-0,#0b0907) url('${shot}') center/cover no-repeat;filter:brightness(.42) saturate(.8)"></div>` : '<div class="maku"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>'}
    <div class="box"><span class="k"></span><p class="t" aria-live="polite"></p></div><button type="button" class="sk">飛ばす</button>`;
  document.body.appendChild(el);
  const kEl = el.querySelector('.k'), tEl = el.querySelector('.t');
  requestAnimationFrame(() => el.classList.add('on'));
  let i = 0, over = false, timer = 0;
  const end = () => { if (over) return; over = true; clearTimeout(timer); document.removeEventListener('keydown', onKey, true); el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => { el.remove(); done(); }, 300); };
  const show = () => {
    const s = steps[i];
    tEl.classList.add('off');
    setTimeout(() => { if (over) return; kEl.textContent = s.k; tEl.innerHTML = `<b>${esc(s.b)}</b>${s.x ? esc(s.x) : ''}`; tEl.classList.remove('off'); }, i ? 300 : 0);
    timer = setTimeout(() => { if (++i >= steps.length) end(); else show(); }, per);
  };
  function onKey(e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); } }
  document.addEventListener('keydown', onKey, true);
  el.onclick = end;
  dressSkip(el.querySelector('.sk'));
  el.querySelector('.sk').onclick = (e) => { e.stopPropagation(); end(); };
  show();
}
