// K1518（kaito 12/25「オンライン対戦の画面のクオリティーあげて」・写真 docs/kaito_refs_all/k1518_taisen_gamen_1225.webp）：
//   ［対戦］の入口の二枚の札に、その遊びの絵（賤ヶ岳の 3D の合戦／関ヶ原の 3D の諸将の陣）を敷き、後ろは陣幕と戦場の霞、下の道は今の段が分かる形に。
//   絵は assets/home/k1518_*.webp（撮る道具は tools/k1518_e.mjs）。動きは transform と opacity だけ・「動きを減らす」では止める。?try=1 の裏・?k1518=0 で前の画面
const Q = globalThis.location?.search || '';
// K1520（12/27）：皆の既定へ。入・切は頁の旗の一か所（index.html の __k71off・DEF）で決める。頁の外（試しの node）では前のまま ?try=1 だけ
export const K1518 = typeof globalThis.__k71off === 'function' ? !globalThis.__k71off('k1518') : (/[?&]try=1(&|$)/.test(Q) && !/[?&]k1518=0(&|$)/.test(Q));
const art = (k) => new URL(`../../assets/home/k1518_${k}.webp`, import.meta.url).href;

const CSS = `
.tz.k18{background:#0d0a08}
.k18-bg{position:absolute;inset:0;overflow:hidden;pointer-events:none}
.k18-bg i{position:absolute;display:block}
.k18-bg .h{inset:-4%;background-size:cover;background-position:50% 40%;opacity:.95}
.k18-bg .m{inset:0;background:repeating-linear-gradient(90deg,rgba(255,236,200,.035) 0 3px,transparent 9px 46px,rgba(0,0,0,.16) 58px 62px,transparent 70px 92px),linear-gradient(180deg,rgba(20,12,7,.62),rgba(24,15,8,.34) 34%,rgba(20,12,7,.5) 80%,rgba(10,7,5,.78))}
.tz.k18>div:not(.k18-bg){position:relative}
.k18 .tz-top h2{font-size:22px;text-shadow:0 2px 8px #000}
.k18 .tz-top .tz-b{display:inline-flex;align-items:center;justify-content:center;background:rgba(16,12,9,.78)}
.k18 .tz-three{gap:14px;padding:6px 0 10px;min-height:0;width:100%;max-width:1560px;margin:0 auto}
.k18 .tz-big{position:relative;max-width:none;min-width:0;padding:0;overflow:hidden;border:1px solid #b8935a;border-radius:4px;background:#1a130c;cursor:pointer;justify-content:flex-end;isolation:isolate;box-shadow:0 10px 28px rgba(0,0,0,.55);transition:transform .14s ease-out,border-color .14s,box-shadow .14s;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.k18 .tz-big img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% var(--py,40%);z-index:-3;opacity:0;transition:opacity .35s;transform-origin:var(--ox,50%) 45%;animation:k18z 16s ease-in-out infinite alternate;pointer-events:none}
.k18 .tz-big img.on{opacity:1}
@keyframes k18z{from{transform:scale(1.005)}to{transform:scale(var(--z,1.10))}}
.k18 .tz-big .hz{position:absolute;left:-60%;top:34%;width:220%;height:44%;z-index:-2;background:radial-gradient(ellipse 26% 50% at 28% 50%,rgba(255,222,176,.30),transparent),radial-gradient(ellipse 22% 42% at 66% 58%,rgba(255,214,166,.24),transparent);animation:k18h 22s ease-in-out infinite alternate;pointer-events:none}
@keyframes k18h{from{transform:translateX(-12%)}to{transform:translateX(14%)}}
.k18 .tz-big::before{content:'';position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(8,6,4,.10) 46%,rgba(8,6,4,.62) 74%,rgba(8,6,4,.94));transition:opacity .14s}
.k18 .tz-big::after{content:'';position:absolute;inset:5px;border:1px solid rgba(255,226,160,.34);border-radius:2px;pointer-events:none;transition:border-color .14s}
.k18 .tz-big .tt{opacity:1;display:flex;align-items:center;justify-content:center;gap:.5em;width:100%;box-sizing:border-box;padding:0 18px clamp(14px,3.4vh,34px);text-shadow:0 2px 10px #000,0 0 2px #000}
.k18 .tz-big b{font-size:clamp(23px,2.5vw,40px);line-height:1.2;letter-spacing:.14em;color:#fff6e2}
.k18 .tz-big .go{flex:none;width:.62em;height:.62em;font-size:clamp(20px,2vw,32px);border:solid #ffd88a;border-width:3px 3px 0 0;transform:rotate(45deg);margin-left:-.2em;transition:transform .14s}
.k18 .tz-big small{font-size:15px;color:#f1e7d0}
@media (hover:hover){.k18 .tz-big:not(:disabled):hover{border-color:#ffe2a0;box-shadow:0 0 0 1px #ffe2a0,0 12px 34px rgba(0,0,0,.6)}.k18 .tz-big:not(:disabled):hover::after{border-color:rgba(255,226,160,.8)}.k18 .tz-big:not(:disabled):hover::before{opacity:.8}.k18 .tz-big:not(:disabled):hover .go{transform:translateX(5px) rotate(45deg)}}
.k18 .tz-big:focus-visible{outline:3px solid #ffd88a;outline-offset:2px}
.k18 .tz-big:not(:disabled):active{transform:scale(.982);border-color:#ffe2a0;box-shadow:0 0 0 2px #ffd88a,0 3px 10px rgba(0,0,0,.6)}
.k18 .tz-big:not(:disabled):active::after{border-color:#ffe2a0}
.k18 .tz-big:disabled{opacity:1 !important;cursor:default;border-color:#6d5c44}
.k18 .tz-big:disabled img{filter:grayscale(.85) brightness(.5);animation:none}.k18 .tz-big:disabled .hz,.k18 .tz-big:disabled .go{display:none}
.k18 .tz-big:disabled .tt{flex-direction:column;gap:2px}.k18 .tz-big:disabled b{color:#cfc4ae}
.k18 .mc-strip{gap:10px;min-height:40px;padding:0 0 8px !important;font:600 14px var(--ui,sans-serif);color:#b9b09c;text-shadow:0 1px 4px #000}
.k18 .mc-strip i{width:clamp(28px,7vw,110px);height:2px;background:rgba(230,199,122,.32)}
.k18 .mc-strip .mc-done+i{background:#e6c77a}
.k18 .mc-strip span,.k18 .mc-strip span.mc-done,.k18 .mc-strip span.mc-next{gap:9px;padding:0;border:0;border-radius:0;background:none}
.k18 .mc-strip span::before,.k18 .mc-strip span.mc-done::before{content:'';box-sizing:border-box;flex:none;width:11px;height:11px;border:2px solid #a08c66;border-radius:50%;background:#16110c}
.k18 .mc-strip span.mc-done::before{border-color:#e6c77a;background:#e6c77a}
.k18 .mc-strip span.mc-next{font-size:16px;color:#fff6e2}
.k18 .mc-strip span.mc-next::before{width:16px;height:16px;border:2px solid #ffe2a0;border-radius:2px;background:#c0452e;transform:rotate(45deg);box-shadow:0 0 0 4px rgba(192,69,46,.35)}
@media (max-height:480px){.k18 .tz-three{gap:12px;padding:2px 0 6px}.k18 .mc-strip{min-height:32px;padding-bottom:6px !important}.k18 .tz-top{min-height:48px}}
body.rm .k18 .tz-big,body.rm .k18 .tz-big *{animation:none;transition:none}
@media (prefers-reduced-motion:reduce){.k18 .tz-big,.k18 .tz-big *{animation:none;transition:none}}
`;
/** 入口の間だけ el に着せる。入口を離れたら undress で元へ（家選びの画面は前のまま） */
export function dress(el) {
  if (!el.querySelector(':scope>.k18-bg')) {
    const st = document.createElement('style'); st.textContent = CSS; st.className = 'k18-css';
    const bg = document.createElement('div'); bg.className = 'k18-bg'; bg.setAttribute('aria-hidden', 'true'); bg.innerHTML = '<i class="h"></i><i class="m"></i>'; bg.firstChild.style.backgroundImage = `url("${art('haze')}")`;
    el.prepend(st, bg);
  }
  el.classList.add('k18');
}
export function undress(el) { el.classList.remove('k18'); el.querySelector(':scope>.k18-bg')?.remove(); el.querySelector(':scope>.k18-css')?.remove(); }
/** 札の中身：絵・霞・題。言葉の説明は札の名（aria-label）へ。準備中だけは字で残す */
export function face(b, k, title, note) {
  b.innerHTML = ''; b.setAttribute('aria-label', `${title}　${note}`);
  const im = new Image(); im.alt = ''; im.draggable = false; im.decoding = 'async'; im.onload = () => im.classList.add('on'); im.src = art(k === 'online' ? 'online' : 'npc');
  im.style.setProperty('--py', k === 'online' ? '38%' : '34%'); im.style.setProperty('--ox', k === 'online' ? '56%' : '50%'); im.style.setProperty('--z', k === 'online' ? '1.10' : '1.05');
  const hz = document.createElement('i'); hz.className = 'hz';
  const tt = document.createElement('span'); tt.className = 'tt'; const t = document.createElement('b'); t.textContent = title; tt.appendChild(t);
  const go = document.createElement('i'); go.className = 'go'; tt.appendChild(go);
  b.append(im, hz, tt);
}
