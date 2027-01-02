// K1412（kaito 12/24「ガチャの画面の改善したくて、開封した後の開封した感が欲しい、喜び」）：書状を開いた直後に、
//   金の光が放射に回り、火の粉が舞い、武将の絵が大きく飛び込み、格に合わせた大きな字（SSR 天下無双！・SR 大当たり！・R 当たり！・N 登用！）と
//   「新」の印が弾む。格ごとに色と光の強さを変える。押すか約3秒で閉じ、元の札へ戻る。動きを減らす設定では光と火の粉を止める。?k1412=0 で前
import { portraits, portraitSrc } from './portrait_art.js';
import { HOUSE_NAME } from './bushou_online.js';
export const K1412 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1412') : /[?&]k1412=0/.test(location.search));
const TXT = { SSR: '天下無双！', SR: '大当たり！', R: '当たり！', N: '登用！' };
const COL = { SSR: ['#fff3b0', '#f0b430', '#b0300a'], SR: ['#ffe0c0', '#e07a30', '#7a1a0a'], R: ['#e8f0ff', '#7aa8e0', '#1a3a6a'], N: ['#f1e9d6', '#b8a070', '#3a2a18'] };
const CSS = `.k1412{position:fixed;inset:0;z-index:9800;display:grid;place-items:center;overflow:hidden;background:radial-gradient(circle at 50% 45%,color-mix(in srgb,var(--c2) 40%,transparent),rgba(var(--iro-sumi-0-c,13,8,5),0.949) 62%);cursor:pointer;animation:k1412f .25s ease-out both}
.k1412 .ray{position:absolute;left:50%;top:45%;width:240vmax;height:240vmax;margin:-120vmax 0 0 -120vmax;background:repeating-conic-gradient(from 0deg,transparent 0deg 7deg,color-mix(in srgb,var(--c1) 28%,transparent) 9deg 11deg,transparent 13deg 20deg);animation:k1412r 14s linear infinite;mask:radial-gradient(circle,#000 0,#000 18%,transparent 55%);-webkit-mask:radial-gradient(circle,#000 0,#000 18%,transparent 55%)}
.k1412 .flash{position:absolute;inset:0;background:var(--iro-washi-0,#fff);animation:k1412x .5s ease-out both;pointer-events:none}
.k1412 .pic{position:relative;top:-5%;width:min(38vw,40vh);aspect-ratio:3/4;border:3px solid var(--c2);box-shadow:0 0 0 2px var(--iro-sumi-0,#0d0805),0 0 40px var(--c2),0 0 120px var(--c3);background:var(--iro-sumi,#1a110a) center/cover no-repeat;animation:k1412p .7s cubic-bezier(.2,1.5,.4,1) .1s both}
.k1412 .pic i{position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(var(--iro-washi-0-c,255,255,255),0.533) 50%,transparent 65%);background-size:300% 100%;animation:k1412s 1.6s ease-in-out .7s both}
.k1412 .big{position:absolute;top:max(6px,calc(45% - min(38vw,40vh)*0.667 - 1.15em));transform-origin:50% 60%;left:0;right:0;text-align:center;font:900 clamp(40px,9vmin,92px)/1 "Noto Serif JP","Hiragino Mincho ProN",serif;letter-spacing:.06em;color:var(--c1);background:linear-gradient(var(--iro-washi-0,#fff) 10%,var(--c1) 45%,var(--c2) 70%,var(--c3));-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 3px 0 var(--iro-sumi-2,#2a1408)) drop-shadow(0 0 14px var(--c2));animation:k1412t .55s cubic-bezier(.2,1.8,.4,1) .35s both}
.k1412 .nm{position:absolute;top:calc(45% + min(38vw,40vh)*0.667 + 14px);left:0;right:0;text-align:center;color:var(--iro-washi,#f1e9d6);font:700 clamp(20px,4.2vmin,34px)/1.3 "Noto Serif JP",serif;text-shadow:0 2px 6px #000;animation:k1412f .4s ease-out .8s both}
.k1412 .nm small{display:block;font-size:.55em;color:var(--c1);letter-spacing:.2em}
.k1412 .rk{position:absolute;right:-14px;bottom:-14px;padding:4px 10px;background:linear-gradient(var(--c1),var(--c2));color:var(--iro-sumi-2,#2a1408);font:900 24px/1 var(--iro-ji,) serif;border:2px solid var(--iro-sumi-2,#2a1408);transform:rotate(-6deg)}
.k1412 .new{position:absolute;z-index:2;left:-18px;top:-18px;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:var(--iro-shu-4,#b0200e);color:var(--iro-washi-0,#fff2dc);font:900 26px/1 var(--iro-ji,) serif;border:2px solid var(--iro-kin-2,#f3d68a);box-shadow:0 0 14px var(--iro-shu,#e04020);animation:k1412n .5s cubic-bezier(.2,2,.4,1) 1s both}
.k1412 b.sp{position:absolute;left:50%;top:45%;width:6px;height:6px;border-radius:50%;background:var(--c1);box-shadow:0 0 8px var(--c2);animation:k1412k var(--d) ease-out var(--w) both}
.k1412 .tap{position:absolute;bottom:calc(14px + env(safe-area-inset-bottom,0px));left:0;right:0;text-align:center;color:rgba(var(--iro-washi-c,241,233,214),0.667);font:14px var(--iro-ji,) serif;animation:k1412f .4s 1.4s both}
@keyframes k1412f{from{opacity:0}}@keyframes k1412x{from{opacity:.9}to{opacity:0}}@keyframes k1412r{to{transform:rotate(360deg)}}
@keyframes k1412p{from{opacity:0;transform:scale(.3) rotate(-8deg)}}@keyframes k1412t{from{opacity:0;transform:scale(2.4)}}@keyframes k1412n{from{opacity:0;transform:scale(0)}}
@keyframes k1412s{from{background-position:100% 0}to{background-position:-100% 0}}
@keyframes k1412k{from{transform:translate(0,0) scale(1.4);opacity:1}to{transform:translate(var(--x),var(--y)) scale(.3);opacity:0}}
@media (prefers-reduced-motion:reduce){.k1412 .ray,.k1412 b.sp,.k1412 .pic i{display:none}.k1412 *{animation-duration:.01s!important}}`;
export async function joy(b, { isNew = false } = {}) {
  if (!K1412 || !b) return;
  if (!document.getElementById('k1412-css')) { const s = document.createElement('style'); s.id = 'k1412-css'; s.textContent = CSS; document.head.appendChild(s); }
  const rk = TXT[b.rank] ? b.rank : 'N', [c1, c2, c3] = COL[rk];
  let src = '';
  try { if ((await portraits()).has(b.id)) src = portraitSrc(b.id); } catch (e) { /* 絵が無ければ札の地のまま */ }
  if (!src) try { const M = await import('../busho_portrait.js'); src = (await Promise.race([M.portrait(b.name), new Promise((r) => setTimeout(r, 700))])) || ''; } catch (e) { /* 無ければ無地 */ }
  const el = document.createElement('div'); el.className = 'k1412'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `${TXT[rk]} ${b.name}`);
  el.style.cssText = `--c1:${c1};--c2:${c2};--c3:${c3}`;
  const n = rk === 'SSR' ? 46 : rk === 'SR' ? 30 : rk === 'R' ? 16 : 8;
  let sp = '';
  for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 45; sp += `<b class="sp" style="--x:${(Math.cos(a) * r).toFixed(1)}vmin;--y:${(Math.sin(a) * r).toFixed(1)}vmin;--d:${900 + Math.random() * 900 | 0}ms;--w:${Math.random() * 500 | 0}ms"></b>`; }
  el.innerHTML = `${rk !== 'N' ? '<div class="ray"></div>' : ''}${sp}<div class="pic" style="${src ? `background-image:url('${src}')` : ''}"><i></i>${isNew ? '<span class="new">新</span>' : ''}<span class="rk">${rk}</span></div><div class="big">${TXT[rk]}</div><div class="nm"><small>${esc(HOUSE_NAME?.[b.house] || b.house || '')}</small>${esc(b.name)}</div><div class="tap">押して進む</div><div class="flash"></div>`;
  document.body.appendChild(el);
  try { navigator.vibrate?.(rk === 'SSR' ? [60, 40, 120] : rk === 'SR' ? [50, 30, 80] : 30); } catch (e) { /* 無い端末 */ }
  import('../audio.js').then((A) => A.sfx?.('otaiko', rk === 'SSR' ? 0.9 : rk === 'SR' ? 0.7 : 0.45)).catch(() => {});
  return new Promise((res) => {
    let done = false; const end = () => { if (done) return; done = true; el.style.transition = 'opacity .25s'; el.style.opacity = '0'; setTimeout(() => { el.remove(); res(); }, 250); };
    setTimeout(() => { el.onclick = end; }, 450);
    setTimeout(end, rk === 'SSR' ? 4200 : 3000);
  });
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
