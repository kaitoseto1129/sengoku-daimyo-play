// K1490（kaito 12/25「操作説明のところもキーボードのイラストを入れたり、実さいに動かしているところを見せることでわかりやすさが増える」）
//   操作説明を開いた時だけ読む部品。左に鍵盤とマウス（携帯は横に持った画面と指・手持ち操作器はその絵）を SVG で描き、押す所が順に光る。
//   右に、その操作を稲生の場で撮った短い動き（assets/k1490/<名>.webp・撮る道具は tools/k1490_clips.mjs）。下の釦を押すとその操作だけを見られる。
//   「動きを減らす」では順送りをやめ、止まった絵（<名>_s.webp）にする。?k1490=0 で前の字の表（screens.js）
import { S, K, reduceMotion } from './settings.js';
import { isEn } from './i18n.js';

const T = (ja, en) => (isEn() ? en : ja);
const url = (f) => new URL('../assets/k1490/' + f + '.webp', import.meta.url).href;
const ACTS = [
  { id: 'walk', ja: '移動', en: 'Move' },
  { id: 'run', ja: '走る', en: 'Run' },
  { id: 'stab', ja: '突く', en: 'Thrust' },
  { id: 'look', ja: '視点', en: 'Look' },
  { id: 'talk', ja: '話す・取る', en: 'Talk / take' },
  { id: 'pause', ja: '一時停止', en: 'Pause' },
];
const STEP = 3000;   // 一つの操作を見せる長さ（動きの一回り）

const CSS = `<style>
.k90{color:var(--washi);max-width:880px}
.k90-top{display:grid;grid-template-columns:minmax(0,1.32fr) minmax(0,1fr);gap:14px;align-items:center}
.k90-dev svg{display:block;width:100%;height:auto;max-height:46vh}
.k90-clip{position:relative;aspect-ratio:16/9;max-height:46vh;width:100%;background:#0d0b09;border:1px solid var(--gold-line);overflow:hidden}
.k90-clip img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.k90-clip b{position:absolute;left:0;bottom:0;padding:4px 14px;background:rgba(14,11,8,.82);font:600 max(15px,calc(16px*var(--text-scale,1)))/1.5 var(--ui);color:#fff3d0}
.k90-clip svg{position:absolute;inset:0;margin:auto;width:64px;height:64px;display:none}
.k90[data-act=pause] .k90-clip img{filter:brightness(.45)}
.k90[data-act=pause] .k90-clip .pz{display:block}
.k90[data-act=talk] .k90-clip .tk{display:block;inset:12% 22% auto auto;width:56px;height:56px;animation:k90t .3s 1.6s both}
@keyframes k90t{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}}
.k90-acts{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-top:12px}
.k90-acts button{min-height:52px;padding:5px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:rgba(20,18,15,.6);border:1px solid var(--line);color:var(--washi);font:500 max(14px,calc(15px*var(--text-scale,1)))/1.3 var(--ui);cursor:pointer}
.k90-acts button small{font-size:max(12px,calc(13px*var(--text-scale,1)));color:var(--kin);white-space:nowrap}
.k90-acts button[aria-pressed=true]{border-color:var(--kin);background:rgba(194,162,90,.24)}
.k90-acts button:focus-visible{outline:2px solid var(--kin);outline-offset:2px}
.k90 .o{fill:#1d1914;stroke:rgba(236,228,210,.3);stroke-width:1.2}
.k90 .u{fill:#3a3226;stroke:#c2a25a;stroke-width:1.6}
.k90 text{fill:#f3e6c4;font:600 13px var(--ui);text-anchor:middle;dominant-baseline:central;pointer-events:none}
.k90 .ln{fill:none;stroke:#f3e6c4;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.k90 .arw{opacity:.28}
.k90 [data-a]{transition:opacity .15s}
.k90 g[data-on] .u{fill:#e0b64e;stroke:#fff3ce;stroke-width:2.4}
.k90 g[data-on] text{fill:#1a140c}
.k90 g[data-on] .arw{opacity:1}
.k90 g[data-on] .ln{stroke:#ffe08a}
.k90 .fg{opacity:0}
.k90 g[data-on] .fg{opacity:1}
.k90 .fg path{fill:#e9cfae;stroke:#3a2a1a;stroke-width:1.6;stroke-linejoin:round}
.k90.go g[data-on] .press{animation:k90p 1.07s ease-in-out infinite}
.k90.go g[data-on] .slide{animation:k90s 1.6s ease-in-out infinite}
@keyframes k90p{0%,100%{transform:translateY(0)}45%,60%{transform:translateY(3px)}}
@keyframes k90s{0%,100%{transform:translateX(-14px)}50%{transform:translateX(14px)}}
@media (max-height:500px){.k90-acts{margin-top:8px;gap:6px}.k90-acts button{min-height:46px}.k90-dev svg,.k90-clip{max-height:44vh}}
</style>`;

const g = (acts, inner) => `<g data-a="${acts}">${inner}</g>`;
const HAND = 'M0 0c-3 0-5 2-5 5v17l-4-4c-2-2-6-1-6 2 0 1 .4 2 1 3l10 13c2 3 5 4 8 4h6c6 0 10-4 10-10V17c0-5-7-5-7-1 0-5-7-5-7-1 0-5-6-5-6-1V5c0-3-2-5-5-5z';
const finger = (x, y, cls) => `<g class="fg" transform="translate(${x} ${y})"><g class="${cls}"><path d="${HAND}" transform="scale(.95)"/></g></g>`;
const arrowsH = (x, y, d) => `<path class="ln arw" d="M${x - d + 8} ${y - 7}L${x - d} ${y}l8 7M${x - d} ${y}H${x - d + 18}M${x + d - 8} ${y - 7}L${x + d} ${y}l-8 7M${x + d} ${y}H${x + d - 18}"/>`;

// ---------- 鍵盤とマウス ----------
function pcSvg() {
  const U = 34, B = S.binds, use = new Map([['Escape', 'pause'], [B.run, 'run'], [B.use, 'talk']]);
  for (const m of ['forward', 'left', 'back', 'right']) use.set(B[m], m === 'forward' ? 'walk run' : 'walk');
  const rows = [
    [[1.4, 'Escape']],
    [[1.4, 'Tab'], ...'QWERTYUIOP'.split('').map((k) => [1, 'Key' + k])],
    [[1.7, 'CapsLock'], ...'ASDFGHJKL'.split('').map((k) => [1, 'Key' + k])],
    [[2.3, 'ShiftLeft'], ...'ZXCVBNM'.split('').map((k) => [1, 'Key' + k])],
    [[2.3, 'ControlLeft'], [5.2, 'Space']],
  ];
  let out = '';
  const key = (x, y, w, code) => {
    const a = use.get(code), box = `x="${x + 1.5}" y="${y + 1.5}" width="${w - 3}" height="${U - 3}" rx="5"`;
    use.delete(code);
    if (!a) return `<rect class="o" ${box}/>`;
    const t = code === 'Escape' ? 'Esc' : /^Shift/.test(code) ? T('シフト', 'Shift') : label(code);
    return g(a, `<g class="press"><rect class="u" ${box}/><text x="${x + w / 2}" y="${y + U / 2 + 1}">${t}</text></g>`);
  };
  rows.forEach((r, i) => { let x = 8; for (const [w, code] of r) { out += key(x, 8 + i * U, w * U, code); x += w * U; } });
  // 割り当てを変えて絵に無い鍵（矢印など）は、空白の右へ並べる
  let x = 8 + 7.7 * U; for (const code of [...use.keys()]) { if (!code || x > 380) break; out += key(x, 8 + 4 * U, 1.7 * U, code); x += 1.7 * U; }
  const mx = 462, my = 92;
  out += g('look', `<rect class="u" x="${mx - 30}" y="${my - 48}" width="60" height="96" rx="29"/>${arrowsH(mx, my + 66, 40)}`);
  out += `<path class="o" d="M${mx + 1} ${my - 46}c17 0 27 12 27 28v14h-27z"/>` + g('stab', `<path class="u" d="M${mx - 1} ${my - 46}c-17 0-27 12-27 28v14h27z"/>`);
  out += `<rect class="o" x="${mx - 4}" y="${my - 36}" width="8" height="18" rx="4"/>`;
  return `<svg viewBox="0 0 512 186" aria-hidden="true"><rect x="2" y="2" width="404" height="182" rx="10" fill="#12100d" stroke="rgba(194,162,90,.45)"/>${out}</svg>`;
}
const label = (code) => { const m = /^(?:Key|Digit)(.)$/.exec(code); if (m) return m[1]; return { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Space: T('空白', 'Space') }[code] || code.replace(/(Left|Right)$/, '').slice(0, 6); };

// ---------- 横に持った携帯と指 ----------
function touchSvg() {
  const sw = !!S.touchSwap, X = (x) => (sw ? 400 - x : x), sx = X(82), ax = X(334), lx = X(212);
  const ring = `<circle cx="${sx}" cy="128" r="36" fill="rgba(14,11,8,.4)" stroke="#ece4d2" stroke-width="2" stroke-dasharray="6 5"/>`;
  const btn = (x, y, w, h, t) => `<rect class="u" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="7"/><text x="${x}" y="${y + 1}">${t}</text>`;
  return `<svg viewBox="0 0 400 190" aria-hidden="true"><rect x="2" y="2" width="396" height="186" rx="24" fill="#12100d" stroke="rgba(194,162,90,.6)" stroke-width="2"/><rect x="14" y="12" width="372" height="166" rx="14" fill="#262019"/>
  ${ring}${g('walk', `<circle class="u" cx="${sx}" cy="112" r="17"/><path class="ln arw" d="M${sx} 80V62m-7 7l7-8 7 8"/>${finger(sx, 110, 'press')}`)}
  ${g('run', `<path class="ln arw" d="M${sx} 66V44m-7 7l7-8 7 8M${sx - 7} 62l7-8 7 8"/><circle class="u" cx="${sx}" cy="84" r="17" style="opacity:var(--r,0)"/>${finger(sx, 82, 'press')}`)}
  ${g('look', `${arrowsH(lx, 96, 46)}${finger(lx, 106, 'slide')}`)}
  ${g('stab', `${btn(ax, 146, 72, 40, T('つく', 'Thrust'))}${finger(ax + 20, 152, 'press')}`)}
  ${g('talk', `${btn(ax - 16, 98, 58, 32, T('取る', 'Take'))}${finger(ax + 4, 104, 'press')}`)}
  ${g('pause', `${btn(45, 31, 50, 28, T('止める', 'Pause'))}${finger(49, 35, 'press')}`)}</svg>`;
}

// ---------- 手持ち操作器 ----------
function padSvg() {
  const st = (x, y) => `<circle class="o" cx="${x}" cy="${y}" r="25"/>`;
  const face = (x, y, t, a) => { const c = `<circle class="${a ? 'u' : 'o'}" cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y + 1}"${a ? '' : ' style="opacity:.45"'}>${t}</text>`; return a ? g(a, `<g class="press">${c}</g>`) : c; };
  return `<svg viewBox="0 0 400 210" aria-hidden="true">${g('stab', '<g class="press"><path class="u" d="M262 30c4-20 46-20 54 2l3 12h-58z"/></g>')}<path class="o" d="M84 44l3-12c8-22 50-22 54-2l1 14z"/>
  <path d="M96 40H304c34 0 52 22 62 70 10 46 10 88-16 92-24 4-38-34-60-44H110c-22 10-36 48-60 44-26-4-26-46-16-92 10-48 28-70 62-70z" fill="#1a1612" stroke="rgba(194,162,90,.6)" stroke-width="2"/>
  ${st(104, 86)}${g('walk', '<g class="press"><circle class="u" cx="104" cy="86" r="16"/></g><path class="ln arw" d="M104 56V44m-6 6l6-6 6 6M74 86H62m6-6l-6 6 6 6M134 86h12m-6-6l6 6-6 6M104 116v12m-6-6l6 6 6-6"/>')}
  ${g('run', '<g class="press"><circle class="u" cx="104" cy="86" r="16" style="opacity:var(--r,0)"/><path class="ln arw" d="M104 76v18m-7-7l7 7 7-7" style="opacity:var(--r,0)"/></g>')}
  ${st(244, 130)}${g('look', `<g class="slide"><circle class="u" cx="244" cy="130" r="16"/></g>${arrowsH(244, 130, 50)}`)}
  <path class="o" d="M148 116h14v12h12v14h-12v12h-14v-12h-12v-14h12z"/>
  ${face(300, 62, 'Y')}${face(276, 86, 'X', 'talk')}${face(324, 86, 'B')}${face(300, 110, 'A')}
  ${g('pause', '<g class="press"><circle class="u" cx="222" cy="76" r="12"/><path class="ln" d="M216 71h12m-12 5h12m-12 5h12" style="stroke-width:1.8"/></g>')}</svg>`;
}

const how = {
  pc: () => ({ walk: [K('forward'), K('left'), K('back'), K('right')].join(' '), run: K('run') + ' ＋ ' + K('forward'), stab: T('左押し', 'Left click'), look: T('マウス', 'Mouse'), talk: K('use'), pause: 'Esc' }),
  touch: () => { const [a, b] = S.touchSwap ? [T('右の円', 'Right circle'), T('画面の左', 'Left side')] : [T('左の円', 'Left circle'), T('画面の右', 'Right side')];
    return { walk: a, run: T('円の外まで', 'Past the circle'), stab: T('「つく」', 'Thrust button'), look: b, talk: T('「取る」', 'Take button'), pause: T('「止める」', 'Pause button') }; },
  pad: () => ({ walk: T('左の棒', 'Left stick'), run: T('左の棒を押し込む', 'Press left stick'), stab: T('右の引き金', 'Right trigger'), look: T('右の棒', 'Right stick'), talk: 'X', pause: T('三本線の釦', 'Menu button') }),
};

export function mountControls(box, kind = 'pc') {
  if (!box || box.dataset.k90) return;
  box.dataset.k90 = kind;
  const still = reduceMotion(), H = how[kind](), svg = { pc: pcSvg, touch: touchSvg, pad: padSvg }[kind]();
  box.innerHTML = `${CSS}<div class="k90${still ? '' : ' go'}"><div class="k90-top"><div class="k90-dev">${svg}</div><div class="k90-clip"><img alt=""><svg class="tk" viewBox="0 0 64 64" aria-hidden="true"><path d="M8 10h48v30H30L18 52V40H8z" fill="#fff6e0" stroke="#1a140c" stroke-width="2"/><path d="M19 25h.1M32 25h.1M45 25h.1" stroke="#1a140c" stroke-width="6" stroke-linecap="round"/></svg><svg class="pz" viewBox="0 0 64 64" aria-hidden="true"><path d="M18 12h10v40H18zM36 12h10v40H36z" fill="#fff3d0"/></svg><b></b></div></div>
    <div class="k90-acts">${ACTS.map((a) => `<button type="button" data-k90="${a.id}" aria-pressed="false">${T(a.ja, a.en)}<small>${H[a.id]}</small></button>`).join('')}</div></div>`;
  const root = box.querySelector('.k90'), img = root.querySelector('img'), cap = root.querySelector('.k90-clip b');
  const file = (id) => url((id === 'pause' ? 'walk' : id) + (still || id === 'pause' ? '_s' : ''));
  let i = -1, timer = 0, hold = 0;
  const go = (n) => {
    i = n % ACTS.length; const a = ACTS[i];
    root.dataset.act = a.id; img.src = file(a.id); cap.textContent = T(a.ja, a.en);
    root.querySelectorAll('[data-a]').forEach((e) => { /* SVG の class を替えると has_shim.js（:has の代わり）が落ちるので、印は data-on */ const on = e.dataset.a.split(' ').includes(a.id); e.toggleAttribute('data-on', on); e.style.setProperty('--r', on ? 1 : 0); });
    root.querySelectorAll('[data-k90]').forEach((e) => e.setAttribute('aria-pressed', String(e.dataset.k90 === a.id)));
    if (!still) new Image().src = file(ACTS[(i + 1) % ACTS.length].id);   // 次の一つだけ先に読む
  };
  root.querySelectorAll('[data-k90]').forEach((b, n) => { b.onclick = (e) => { e.stopPropagation(); hold = 2; go(n); }; });   // 押したら、その操作を三回り見せてから順送りに戻る
  go(0);
  if (still) return;
  timer = setInterval(() => { if (!root.isConnected) { clearInterval(timer); return; } if (!root.offsetParent) return; if (hold > 0) { hold--; return; } go(i + 1); }, STEP);
}
