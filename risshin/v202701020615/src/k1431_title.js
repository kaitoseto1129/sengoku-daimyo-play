// K1431（kaito 12/24「案Aで作る」・K1425 の案A docs/review/zensen_1220/fix/k1425_title_A.png）：開始画面を武将の看板絵に。
//   右に大きな織田信長の絵（assets/portrait/nobunaga.webp）、背は燃える本能寺の3Dの一枚（assets/story/honnoji.webp）を夕焼けの色に、
//   左に金の筆の題字（Yuji Boku・SIL OFL 1.1・題の字だけを抜いた assets/fonts/yuji_boku_title.woff2）と一行の煽り、左下に［始める］。
//   今の釦・操作はそのまま（場所と見た目だけを変える）。英語の時と ?k1431=0 では前の画面
const FONT = new URL('../assets/fonts/yuji_boku_title.woff2', import.meta.url).href;
const BG = new URL('../assets/story/honnoji.webp', import.meta.url).href;
const HERO = new URL(globalThis.__k71off?.('k1672') ?? /[?&]k1672=0/.test(globalThis.location?.search || '') ? '../assets/portrait/nobunaga.webp' : '../assets/gacha/busho/nobunaga_h_z.webp', import.meta.url).href;   // K1672：AI の絵でなく 3D の写し

export const K1431 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1431') : /[?&]k1431=0/.test(location.search));

const CSS = `
@font-face{font-family:var(--iro-ji,) "Risshin Brush";src:url("${FONT}") format("woff2");font-display:block}
#k31bg{position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;background:var(--iro-sumi-0,#0a0503)}
#k31bg .bg{position:absolute;inset:0;background:url("${BG}") center/cover;filter:saturate(1.25) brightness(.7) sepia(.35) hue-rotate(-12deg)}
#k31bg .bg::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 72% 28%,rgba(var(--iro-shu-2-c,255,122,42),0.333),transparent 52%),linear-gradient(90deg,var(--iro-sumi-0,#0a0503) 0%,rgba(var(--iro-sumi-0-c,10,5,3),0.816) 30%,transparent 62%),linear-gradient(transparent 58%,var(--iro-sumi-0,#0a0503) 100%)}
#k31bg .hero{position:absolute;right:-3vw;bottom:0;width:min(58vw,112vh);height:100%;background:url("${HERO}") center 12%/cover;-webkit-mask:linear-gradient(90deg,transparent,#000 24%);mask:linear-gradient(90deg,transparent,#000 24%)}
#k31bg .ember{position:absolute;inset:0;background:radial-gradient(circle,var(--iro-kin-2,#ffb04a) 0 1px,transparent 2px) 0 0/90px 120px,radial-gradient(circle,var(--iro-shu-2,#ff7a2a) 0 1px,transparent 2px) 40px 60px/130px 160px;opacity:.5;animation:k31e 9s linear infinite}
@keyframes k31e{to{background-position:0 -240px,40px -260px}}
@media (prefers-reduced-motion:reduce){#k31bg .ember{animation:none}}
html.k1431 #screen .wrap.title-simple{position:relative;z-index:1}
html.k1431 #screen .wrap.title-simple:has(#tt-home:not([hidden])){max-width:none!important;padding-top:0!important}html.k1431 #screen #tt-home .tt-hero{text-align:left!important;align-items:flex-start!important;max-width:none!important;width:auto!important;margin:clamp(8px,7vh,80px) 0 0!important;padding-left:max(6vw,env(safe-area-inset-left,0px))!important}
html.k1431 #screen #tt-home h1.title.tt-brush{font-family:var(--iro-ji,) "Risshin Brush",var(--title)!important;font-weight:400!important;font-size:clamp(64px,9vw,150px)!important;display:inline-block!important;letter-spacing:.02em!important;line-height:1!important;margin:0!important;text-indent:0!important;filter:drop-shadow(0 6px 0 var(--iro-sumi-2,#2a1408)) drop-shadow(0 0 26px #000)!important;color:transparent!important;background:linear-gradient(var(--iro-washi-0,#fff6d0),var(--iro-kin-2,#f0c050) 45%,var(--iro-kin-4,#a06a10))!important;-webkit-background-clip:text!important;background-clip:text!important;text-shadow:none!important;position:relative}
html.k1431 #screen #tt-home h1.title.tt-brush small{display:none!important}
html.k1431 #screen #tt-home .tt-hero{position:relative!important}
html.k1431 #k31b3{position:absolute;display:inline-block;font-family:var(--title);font-weight:900;color:var(--iro-washi-0,#fff);background:var(--iro-shu-4,#b0201a);border:2px solid var(--iro-kin-2,#f3d68a);padding:2px 10px;font-size:clamp(16px,2.2vw,32px);line-height:1.2}
html.k1431 #k31cp{display:block;margin:clamp(10px,3vh,28px) 0 0;font-family:var(--title);font-weight:800;font-size:clamp(18px,2.6vw,40px);letter-spacing:.3em;color:var(--iro-washi-0,#f4efe3);text-shadow:0 2px 10px #000,0 0 2px #000}
html.k1431 #k31cp small{display:block;margin-top:6px;font-size:.5em;letter-spacing:.45em;color:var(--iro-washi-2,#e8d4a8)}
html.k1431 #screen #tt-home .title-act{justify-content:flex-start!important}
@media (min-height:501px){html.k1431 #screen #tt-home .title-act{position:fixed!important;left:max(6vw,env(safe-area-inset-left,0px))!important;right:auto!important;top:auto!important;bottom:15vh!important;margin:0!important;padding:0!important;background:none!important;z-index:3}}
html.k1431 #screen #tt-home .title-act>.btn.primary{flex:0 0 auto!important;min-width:min(340px,80vw);min-height:60px;font-size:clamp(18px,2vw,24px);letter-spacing:.5em;color:var(--iro-washi-0,#fff3d0);background:linear-gradient(var(--iro-shu-4,#b0281a),var(--iro-shu-5,#6a120a))!important;border:2px solid var(--iro-kin-2,#f3d68a)!important;box-shadow:0 0 30px rgba(var(--iro-shu-2-c,224,80,42),0.533)}
@media (max-height:500px){html.k1431 #screen #tt-home .title-act{position:fixed!important;left:max(6vw,env(safe-area-inset-left,0px))!important;right:auto!important;top:auto!important;bottom:max(14px,env(safe-area-inset-bottom,0px))!important;margin:0!important;padding:0!important;background:none!important;z-index:3}html.k1431 #screen #tt-home .title-act>.btn.primary{min-height:48px!important}html.k1431 #screen #tt-home .tt-hero{margin-top:clamp(12px,8vh,40px)!important}html.k1431 #screen #tt-home h1.title.tt-brush{font-size:clamp(52px,16vh,96px)!important}#k31bg .hero{width:min(52vw,120vh)}}
`;

// 題の画面を作った後に一度呼ぶ。scr＝#screen の中身
export function k1431Title(scr) {
  if (!K1431 || !scr) return;
  try { if (document.documentElement.lang === 'en') return; } catch (e) { return; }
  if (!document.getElementById('k1431-css')) { const st = document.createElement('style'); st.id = 'k1431-css'; st.textContent = CSS; document.head.appendChild(st); }
  document.documentElement.classList.add('k1431');
  const home = scr.querySelector('#tt-home'); if (!home) return;
  if (!document.getElementById('k31bg')) {
    const bg = document.createElement('div'); bg.id = 'k31bg'; bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML = '<div class="bg"></div><div class="hero"></div><div class="ember"></div>';
    scr.prepend(bg);
  }
  const h1 = home.querySelector('h1.title');
  if (h1 && !document.getElementById('k31b3')) { const b3 = document.createElement('span'); b3.id = 'k31b3'; b3.setAttribute('aria-hidden', 'true'); b3.textContent = '3D'; h1.after(b3); }
  const b3 = document.getElementById('k31b3');
  const putB3 = () => { if (!b3 || !b3.isConnected) return; b3.style.left = `${h1.offsetLeft + h1.offsetWidth + 6}px`; b3.style.top = `${h1.offsetTop + h1.offsetHeight * 0.08}px`; };
  putB3(); requestAnimationFrame(putB3); document.fonts?.ready?.then(putB3); addEventListener('resize', putB3);
  if (h1 && !document.getElementById('k31cp')) { const cp = document.createElement('p'); cp.id = 'k31cp'; cp.innerHTML = '名も無き足軽が、天下を獲る。<small>乱世、出頭す</small>'; (document.getElementById('k31b3') || h1).after(cp); }
  // 題の画面を離れたら背を外す（#tt-home が消えたら）
  const mo = new MutationObserver(() => { if (!document.getElementById('tt-home') || document.getElementById('tt-home').hidden) { document.getElementById('k31bg')?.remove(); document.documentElement.classList.remove('k1431'); mo.disconnect(); } });
  mo.observe(document.getElementById('screen') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
}
