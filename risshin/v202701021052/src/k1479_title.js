// K1479（kaito 12/25「画質が悪すぎる、高画質にして正式なタイトル画面にしたいから」・写真 docs/kaito_refs_all/k1479_title_gashitsu_1225.webp）：
//   K1446 の題の画面の作り（置き場・釦の働き）はそのまま、ぼけていた物だけを差し替える。
//   字：絵に焼かず、本物の字（Shippori Mincho B1 太さ800・この画面の字だけに絞った同梱の字 約7KB）を金の色で重ねる＝どの倍率の画面でも縁がくっきり。
//   背：見本の絵の拡大でなく、ゲームの本物の戦場を 7680×4320 で描いて 3840×2160 に縮めた一枚（携帯は 2796×1290＝iPhone 3倍の画面の実寸）。
//   K1500（kaito 12/25「タイトル名をまっすぐにして」）：題と添え字は傾けず水平に
//   ?try=1 の裏・?k1479=0 で K1446 のまま
import { sfx } from './audio.js';
const BG = new URL('../assets/story/title_k1479.webp', import.meta.url).href;
const BG_SP = new URL('../assets/story/title_k1479_sp.webp', import.meta.url).href;
const FONT = new URL('../assets/fonts/shippori_b1_800_k1479.woff2', import.meta.url).href;

export const K1479 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1479') : true);

const H = 'html.k1446.k1479';
const CSS = `
@font-face{font-family:"Risshin K1479";src:url("${FONT}") format("woff2");font-weight:100 900;font-display:block}
${H} #k31bg .bg{background:#07090a url("${BG}") 64% 40%/cover;filter:none}
${H} #k31bg .bg::after{background:radial-gradient(ellipse 34% 20% at 20% 91%,#07090ab0,transparent 100%)}
@media (max-height:500px){${H} #k31bg .bg{background-image:url("${BG_SP}")}}
#k79t{display:none}
${H} #k79t{--fs:min(12.4vw,27vh);display:block;position:absolute;left:max(6.2vw,env(safe-area-inset-left,0px));top:10vh;font-family:"Risshin K1479",var(--title);font-weight:800;white-space:nowrap}
${H} #k79t .t{position:relative;display:block;font-size:var(--fs);line-height:1.12;letter-spacing:.01em;filter:drop-shadow(0 .03em .02em #000c) drop-shadow(0 .05em .16em #000)}
${H} #k79t .t i{font-style:normal;display:block}
${H} #k79t .t i+i{position:absolute;left:0;top:0}
${H} #k79t .e{color:#4a2c08;-webkit-text-stroke:.03em #4a2c08}
${H} #k79t .h{color:#fff4c4;transform:translate(-.006em,-.009em)}
${H} #k79t .g{color:transparent;background:linear-gradient(180deg,#fbe9ac 14%,#e8c263 30%,#b67d22 45%,#94601a 50%,#f6dc8c 53%,#e2b551 66%,#a86f1c 80%,#6f430e 92%);-webkit-background-clip:text;background-clip:text}
${H} #k79t .s{display:block;margin:calc(var(--fs)*.10) 0 0 .2em;font-size:calc(var(--fs)*.235);line-height:1.3;letter-spacing:.3em;color:#f8f3e6;text-shadow:0 .04em .06em #000,0 0 .5em #000,0 0 .2em #000}
${H}.k1446 #screen #tt-home .title-act>.btn,${H}.k1446 #screen #tt-home .title-act>.btn.primary.primary{font-family:"Risshin K1479",var(--title)!important}
`;

// K1885（aimi 12/30「タイトル画面の文字、真ん中にしたらどうなる？」→「ど真ん中に」）：題と添え字を画面のど真ん中、釦も下の真ん中へ。
//   絵は左に陣笠の足軽（弥五郎）・右に兜の敵将・後ろに合戦と刀の跡（ゲームの中の形と戦場だけで描いた一枚。組み立ては docs/evidence_now/k1885/kumitate.py）。?k1885=0 で左寄せと前の絵
export const K1885 = typeof location !== 'undefined' && !/[?&]k1885=0(&|$)/.test(location.search || '');
const M = H + '.k1885';
const BG5 = new URL('../assets/story/title_k1885.webp', import.meta.url).href;
const BG5_SP = new URL('../assets/story/title_k1885_sp.webp', import.meta.url).href;
const CSS2 = `
${M} #k31bg{overflow:hidden}
${M} #k31bg .bg{background:#07090a url("${BG5}") 50% 32%/cover}
@media (max-height:500px){${M} #k31bg .bg{background-image:url("${BG5_SP}")}}
${M} #k31bg .bg::after{background:none}
${M} #k31bg::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse 46% 34% at 50% 48%,#07090a9c,transparent 100%),radial-gradient(ellipse 40% 22% at 50% 92%,#07090ab0,transparent 100%)}
${M} #k79t{z-index:1;left:50%;top:48%;transform:translate(-50%,-50%);text-align:center}
${M} #k79t .s{margin-left:.3em}
${M}.k1446 #screen #tt-home .title-act{left:50%!important;right:auto!important;transform:translateX(-50%)}
`;

// K1894（aimi 12/31「これに刀の切れ目を入れて欲しい斜めにシャット」→「はじめる、を押したら切れて画面が切り替わるようにして欲しい」・写真 docs/kaito_refs_all/k1894_dai_kirime_1231.webp）：
//   背は写真の合戦の絵（ゲームの中の合戦 home/k1518_online を大きくした物）。題は切れていない形で待ち、［始める］［新しく始める］で題を離れるその時に、
//   刀の光が左下→右上へ走り、題の画面（絵・字・釦）が斜めに二つに切れて、上の半分が切り口に沿ってずり落ち、続けて下の半分も落ちて、後ろから次の画面が現れる（12/31「縦に割れるんじゃなくてスライドして落ちていくように」・約 1.3 秒・transform だけ・済んだら外す）。
//   次の画面は待たせずに下で始まっている（被せは押せる物を遮らない）。「動きを減らす」の人は薄れて替わるだけ。?k1894=0 で前（二人の絵・切れない）
export const K1894 = K1885 && typeof location !== 'undefined' && !/[?&]k1894=0(&|$)/.test(location.search || '');
const X = M + '.k1894', BG4 = new URL('../assets/story/title_k1894.webp', import.meta.url).href;
const VIG = 'radial-gradient(ellipse 46% 34% at 50% 48%,#07090a9c,transparent 100%),radial-gradient(ellipse 40% 22% at 50% 92%,#07090ab0,transparent 100%)';
const CSS3 = `
${X} #k31bg .bg{background:#07090a url("${BG4}") 50% 45%/cover}
#k94o{position:fixed;inset:0;z-index:2147483000;overflow:hidden;pointer-events:none;contain:strict}
#k94o .h{position:absolute;inset:0;will-change:transform}
#k94o .up{clip-path:polygon(0 0,100% 0,100% -2%,0 98%);z-index:1;transform-origin:30% 70%;animation:k94u .95s linear .24s both}
#k94o .lo{clip-path:polygon(0 98%,100% -2%,100% 100%,0 100%);transform-origin:70% 60%;animation:k94l .55s cubic-bezier(.5,0,.9,.6) .74s both}
#k94o .p{position:absolute;inset:0;background:${VIG},#07090a url("${BG4}") 50% 45%/cover}
#k94o .s{position:absolute;z-index:2;left:0;top:98%;height:5px;margin-top:-2.5px;transform-origin:0 50%;will-change:transform,opacity;background:linear-gradient(90deg,#fff0 0,#fff 12%,#fff 88%,#fff0 100%);box-shadow:0 0 16px 3px #ffe3a6,0 0 46px 8px #ffb64899;animation:k94s .17s cubic-bezier(.5,0,.8,.5) both,k94f .32s ease-out .24s forwards}
@keyframes k94u{0%{transform:translate(-0.00vw,0.00vh) rotate(-0.00deg)}5%{transform:translate(-0.11vw,0.11vh) rotate(-0.00deg)}10%{transform:translate(-0.49vw,0.49vh) rotate(-0.00deg)}15%{transform:translate(-1.15vw,1.15vh) rotate(-0.00deg)}20%{transform:translate(-2.11vw,2.11vh) rotate(-0.00deg)}25%{transform:translate(-3.37vw,3.37vh) rotate(-0.00deg)}30%{transform:translate(-4.95vw,4.95vh) rotate(-0.00deg)}35%{transform:translate(-6.84vw,6.84vh) rotate(-0.00deg)}40%{transform:translate(-9.05vw,9.05vh) rotate(-0.00deg)}45%{transform:translate(-11.59vw,11.59vh) rotate(-0.16deg)}50%{transform:translate(-14.46vw,15.29vh) rotate(-0.52deg)}55%{transform:translate(-17.67vw,20.97vh) rotate(-1.03deg)}60%{transform:translate(-21.21vw,28.63vh) rotate(-1.69deg)}65%{transform:translate(-25.09vw,38.29vh) rotate(-2.46deg)}70%{transform:translate(-29.32vw,49.94vh) rotate(-3.36deg)}75%{transform:translate(-33.89vw,63.59vh) rotate(-4.36deg)}80%{transform:translate(-38.80vw,79.23vh) rotate(-5.48deg)}85%{transform:translate(-44.07vw,96.87vh) rotate(-6.69deg)}90%{transform:translate(-49.69vw,116.52vh) rotate(-8.00deg)}95%{transform:translate(-55.67vw,138.17vh) rotate(-9.41deg)}100%{transform:translate(-62.00vw,161.83vh) rotate(-10.91deg)}}
@keyframes k94l{to{transform:translate(4vw,118vh) rotate(5deg)}}
@keyframes k94s{from{transform:rotate(var(--a)) scaleX(0)}to{transform:rotate(var(--a)) scaleX(1)}}
@keyframes k94f{to{opacity:0}}
@media (prefers-reduced-motion:reduce){#k94o .up{animation:none;clip-path:none}#k94o .lo,#k94o .s{display:none}#k94o{animation:k94f .25s ease-out both}}
`;

// 題を離れる時の一太刀。釦は押した時の見た目ごと写し取る（離れた後では元が無い）
function kiriArm(home) {
  let snap = null;
  const take = () => {
    const box = document.createElement('div'); box.className = 'p';
    const t = document.getElementById('k79t');
    if (t) { const r = t.getBoundingClientRect(), c = copy(t); c.removeAttribute('id'); put(c, r); box.appendChild(c); }
    for (const b of home.querySelectorAll('.title-act .btn')) { const r = b.getBoundingClientRect(); if (r.width) { const c = copy(b); c.removeAttribute('id'); c.tabIndex = -1; put(c, r); box.appendChild(c); } }
    snap = box;
  };
  const put = (c, r) => { Object.assign(c.style, { position: 'absolute', left: r.left + 'px', top: r.top + 'px', right: 'auto', bottom: 'auto', width: r.width + 'px', height: r.height + 'px', margin: '0', transform: 'none', transition: 'none', animation: 'none', boxSizing: 'border-box' }); };
  const copy = (el) => {   // 見た目を一つずつ書き写す（題の class が外れても崩れない）
    const c = el.cloneNode(false), cs = getComputedStyle(el); let txt = '';
    for (let i = 0; i < cs.length; i++) txt += cs[i] + ':' + cs.getPropertyValue(cs[i]) + ';';
    c.style.cssText = txt;
    for (const n of el.childNodes) c.appendChild(n.nodeType === 1 ? copy(n) : n.cloneNode(true));
    return c;
  };
  // 初めての人は［始める］で動画（#k1851）が題の上に被さり、題は下に残る。その時は押した時に動画の上で切る（待つと心得の後で切れた題がもう一度出ていた）。?k1894v=0 で前
  const early = !/[?&]k1894v=0(&|$)/.test(location.search);
  home.addEventListener('click', (e) => {
    if (!e.target.closest?.('.title-act .btn')) return;
    try { take(); } catch (err) { snap = null; return; }
    let n = 0; const look = () => { if (!snap) return; if (document.getElementById('k1851')) play(); else if (++n < 40) requestAnimationFrame(look); };
    if (early) requestAnimationFrame(look);
  }, true);
  const mo = new MutationObserver(() => {
    if (home.isConnected && !home.hidden) return;
    mo.disconnect(); play();
  });
  function play() {
    if (!snap) return;
    document.getElementById('k94o')?.remove();
    const o = document.createElement('div'); o.id = 'k94o'; o.setAttribute('aria-hidden', 'true');
    const w = innerWidth, h = innerHeight;
    const up = document.createElement('div'), lo = document.createElement('div'), s = document.createElement('div');
    up.className = 'h up'; lo.className = 'h lo'; s.className = 's';
    up.appendChild(snap); lo.appendChild(snap.cloneNode(true)); snap = null;
    s.style.width = Math.hypot(w, h) + 'px'; s.style.setProperty('--a', -Math.atan2(h, w) + 'rad');
    o.append(up, lo, s); document.body.appendChild(o);
    try { sfx('swing', 0.8); sfx('slash', 1); } catch (err) { /* 音が出せない時は黙って切る */ }
    const end = () => o.remove();
    (matchMedia('(prefers-reduced-motion:reduce)').matches ? o : lo).addEventListener('animationend', (e) => { if (e.target === e.currentTarget) end(); });
    setTimeout(end, 3000);   // 念のため：動きの終わりの知らせが来なくても必ず外す
  }
  mo.observe(document.getElementById('screen') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
}

// k1446Title の後に一度呼ぶ。scr＝#screen の中身
export function k1479Title(scr) {
  const root = document.documentElement;
  if (!K1479 || !scr || !root.classList.contains('k1446')) return;   // K1446 の画面の上にだけ重ねる（英語・K1446 が切の時は前のまま）
  const bg = document.getElementById('k31bg'); if (!bg) return;
  if (!document.getElementById('k1479-css')) { const st = document.createElement('style'); st.id = 'k1479-css'; st.textContent = CSS + (K1885 ? CSS2 : '') + (K1894 ? CSS3 : ''); document.head.appendChild(st); }
  root.classList.add('k1479'); root.classList.toggle('k1885', K1885); root.classList.toggle('k1894', K1894);
  if (!document.getElementById('k79t')) {   // 見た目だけの字（読み上げは元の h1 が持つ。#k31bg は aria-hidden で、題を離れる時に K1431 が外す）
    const t = document.createElement('div'); t.id = 'k79t';
    t.innerHTML = '<span class="t"><i class="e">戦国立身</i><i class="h">戦国立身</i><i class="g">戦国立身</i></span><span class="s">乱戦を、斬り抜けろ。</span>';
    bg.appendChild(t);
    if (K1894) { const home = scr.querySelector('#tt-home'); if (home) kiriArm(home); new Image().src = BG4; }
  }
}
