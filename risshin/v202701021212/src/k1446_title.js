// K1446（あいみ 12/24 夜「この画像をタイトル画面にして。始める、と新しく、を作って」・手本 docs/kaito_refs_all/20261224/title_aimi_1224.webp）：
//   題の画面の背を、送られた一枚（金の「戦国立身」・「乱戦を、斬り抜けろ。」・姉川の乱戦・光の筋）にする。写真の上の帯（設定・ホームの印と任務の札）と
//   版の字は切り、焼き込みの［出陣する］は消して、その場所に本物の釦［始める］［新しく始める］を置く。題の字は絵の中にあるので、字の要素は見えなくする（読み上げには残す）。
//   釦の働きは今のまま（始める＝続きから・保存が無ければ新しく、新しく始める＝今の確認札 K1436 を出す）。英語の時と ?k1446=0 では前（K1431）の画面
const BG = new URL('../assets/story/title_k1446.webp', import.meta.url).href;

export const K1446 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1446') : true);

const CSS = `
html.k1446 #screen::before,html.k1446 #screen::after{display:none!important}
html.k1446 #k31bg{background:var(--iro-sumi-0,#07090a)}
html.k1446 #k31bg .bg{background:url("${BG}") left top/cover;filter:none}
html.k1446 #k31bg .bg::after{background:radial-gradient(ellipse 34% 22% at 17% 90%,rgba(var(--iro-sumi-0-c,7,9,10),0.816),transparent 100%),linear-gradient(transparent 70%,rgba(var(--iro-sumi-0-c,7,9,10),0.8) 100%)}
html.k1446 #k31bg .hero,html.k1446 #k31bg .ember{display:none}
html.k1446 #screen #tt-home h1.title,html.k1446 #k31b3,html.k1446 #k31cp{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important;margin:0!important;padding:0!important}
html.k1446 #screen #tt-home .title-act{position:fixed!important;left:max(6.5vw,env(safe-area-inset-left,0px))!important;right:auto!important;top:auto!important;bottom:max(6vh,env(safe-area-inset-bottom,0px))!important;margin:0!important;padding:0!important;background:none!important;display:flex!important;flex-direction:row!important;gap:12px!important;flex-wrap:nowrap!important;align-items:stretch!important;width:auto!important;max-width:none!important;justify-content:flex-start!important}
html.k1446.k1446 #screen #tt-home .title-act>.btn,html.k1446.k1446 #screen #tt-home .title-act>.btn.primary.primary{flex:0 0 auto!important;width:auto!important;max-width:none!important;min-width:min(260px,38vw)!important;min-height:clamp(52px,7.2vh,72px)!important;padding:0 24px!important;font-family:var(--title)!important;font-weight:800!important;font-size:clamp(17px,1.7vw,26px)!important;letter-spacing:.35em!important;color:var(--iro-washi-0,#fff3d6)!important;background:linear-gradient(var(--iro-shu-4,#a8241a),var(--iro-shu-5,#5e0f09))!important;border:2px solid var(--iro-kin-2,#e9c77a)!important;border-radius:2px!important;box-shadow:0 4px 18px #000a,inset 0 1px 0 rgba(var(--iro-washi-0-c,255,255,255),0.188)!important;text-shadow:0 1px 2px #000!important}
html.k1446 #screen #tt-home .title-act>.btn:not(.primary){background:linear-gradient(rgba(var(--iro-sumi-3-c,43,35,32),0.933),rgba(var(--iro-sumi-c,18,13,11),0.933))!important;border-color:var(--iro-kin,#c9a860)!important}
html.k1446 #screen #tt-home .title-act>.btn:focus-visible{outline:3px solid var(--iro-kin-1,#ffe7a8)!important;outline-offset:3px!important}
@media (max-height:500px){html.k1446.k1446 #screen #tt-home .title-act>.btn,html.k1446.k1446 #screen #tt-home .title-act>.btn.primary.primary{min-height:46px!important;min-width:min(200px,36vw)!important;font-size:16px!important}}
`;

// k1431Title の後に一度呼ぶ。scr＝#screen の中身
export function k1446Title(scr) {
  if (!K1446 || !scr) return;
  try { if (document.documentElement.lang === 'en') return; } catch (e) { return; }
  if (!document.documentElement.classList.contains('k1431')) return;   // K1431 の背の上に置く（K1431 が切れている時は前のまま）
  if (!document.getElementById('k1446-css')) { const st = document.createElement('style'); st.id = 'k1446-css'; st.textContent = CSS; document.head.appendChild(st); }
  document.documentElement.classList.add('k1446');
  const cont = scr.querySelector('#b-cont'), nw = scr.querySelector('#b-new');
  if (cont) cont.textContent = '始める';
  if (nw) nw.textContent = cont ? '新しく始める' : '始める';
  const mo = new MutationObserver(() => { if (!document.getElementById('tt-home') || document.getElementById('tt-home').hidden) { document.documentElement.classList.remove('k1446'); mo.disconnect(); } });
  mo.observe(document.getElementById('screen') || document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
}
