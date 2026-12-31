// K1419（kaito 12/24「案AとCで作る」）：武将登用ガチャの見た目
//   案A 登用の広間：目当ての武将を左に大きく（肖像・格・名）、後ろに光の筋。右に幕・天井の棒・登用の札。
//   案C 十人の結果：一番良い一人を左に大きく、右に十人の札（格の色の枠・「新」・持っている→武将印）、下に新しい人数と武将印の数。
//   ?k1419=0 で前の見た目
import { portraits, portraitSrc } from './portrait_art.js';

export const K1419 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1419') : /[?&]k1419=0/.test(location.search));
const RC = { SSR: '#f0b430', SR: '#e07a30', R: '#7aa8e0', N: '#9a9080' };
const RV = { SSR: 4, SR: 3, R: 2, N: 1 };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `
.toyo.k19{background:radial-gradient(ellipse at 22% 50%,var(--iro-shu-5,#5a2a10) 0%,var(--iro-sumi,#1a0f08) 46%,var(--iro-sumi-0,#0d0805) 75%)}
.toyo.k19:before{content:"";position:absolute;left:-40vw;top:-60vh;width:120vw;height:200vh;pointer-events:none;background:repeating-conic-gradient(from 0deg at 50% 50%,transparent 0 8deg,rgba(var(--iro-kin-2-c,243,214,138),0.11) 9deg 11deg,transparent 12deg 20deg);-webkit-mask:radial-gradient(circle,#000 8%,transparent 55%);mask:radial-gradient(circle,#000 8%,transparent 55%);animation:k19spin 90s linear infinite;z-index:0}
@keyframes k19spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.toyo.k19:before{animation:none}}
.toyo.k19>:not(.ty-ov){position:relative;z-index:1}
.k19 .ty-main{display:grid;grid-template-columns:minmax(0,36%) minmax(0,1fr);gap:20px}
.k19 .ty-right{display:none}
.k19h{position:relative;min-height:0;border:3px solid var(--rc);box-shadow:0 0 0 3px var(--iro-sumi-0,#0d0805),0 0 46px color-mix(in srgb,var(--rc) 55%,transparent);background:var(--iro-sumi,#1a110a) center 18%/cover no-repeat;overflow:hidden}
.k19h:after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(var(--iro-sumi-0-c,13,8,5),0.941))}
.k19h .rk{position:absolute;right:12px;top:12px;z-index:2;padding:3px 12px;font:900 26px/1.1 var(--iro-ji,) serif;color:var(--iro-sumi-2,#2a1408);background:linear-gradient(var(--iro-kin-1,#fff3b0),var(--rc));border:2px solid var(--iro-sumi-2,#2a1408)}
.k19h .nm{position:absolute;left:18px;right:12px;bottom:16px;z-index:2;font-size:clamp(28px,4.2vw,52px);font-weight:900;line-height:1.1;color:var(--iro-washi-0,#fff3d0);text-shadow:0 3px 0 var(--iro-sumi-2,#2a1408),0 0 16px var(--rc)}
.k19h .nm small{display:block;font-size:clamp(13px,1.3vw,18px);font-weight:400;color:var(--iro-kin-2,#f3d68a);letter-spacing:.3em;margin-bottom:4px}
.k19h .more{position:absolute;right:10px;bottom:12px;z-index:3;min-height:44px;padding:4px 14px;background:#000b;border:1px solid var(--iro-kin,#c9a24a);color:var(--iro-kin-2,#f3d68a);font:inherit;border-radius:4px}
.k19 .ty-banner{border:0;background:none;padding:4px 0}
.k19 .ty-banner b{font-size:clamp(26px,3.4vw,46px);background:linear-gradient(var(--iro-washi-0,#fff),var(--iro-kin-2,#f3d68a) 50%,var(--iro-kin,#c08020));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 var(--iro-sumi-2,#2a1408))}
.k19f{display:flex;gap:10px;margin:6px 0 2px;flex-wrap:wrap}
.k19f button{width:clamp(64px,7vw,108px);aspect-ratio:4/5;padding:0;border:2px solid var(--rc);background:var(--iro-sumi,#1a110a) center 18%/cover;box-shadow:0 0 12px color-mix(in srgb,var(--rc) 45%,transparent);position:relative;cursor:pointer}
.k19f button span{position:absolute;left:0;right:0;bottom:0;font-size:12px;color:var(--iro-washi-0,#fff);background:linear-gradient(transparent,#000c);padding:8px 2px 2px;text-align:center}
.k19f button.on{outline:2px solid var(--iro-kin-1,#fff3b0);outline-offset:2px}
.k19 .ty-pity{font-size:16px}.k19 .ty-pbar{width:min(260px,30vw);height:10px}
.k19 .ty-btn{min-height:64px;font-size:19px}
.k19r{display:grid;grid-template-columns:minmax(0,30%) minmax(0,1fr);gap:18px;flex:none;height:clamp(220px,calc(100vh - 200px),700px);margin-top:6px}
.k19r .best{position:relative;border:3px solid var(--rc);box-shadow:0 0 40px color-mix(in srgb,var(--rc) 60%,transparent);background:var(--iro-sumi,#1a110a) center 18%/cover;overflow:hidden;cursor:pointer}
.k19r .best:after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(var(--iro-sumi-0-c,13,8,5),0.941))}
.k19r .best .rk{position:absolute;left:10px;top:10px;z-index:2;padding:2px 10px;font:900 20px var(--iro-ji,) serif;color:var(--iro-sumi-2,#2a1408);background:linear-gradient(var(--iro-kin-1,#fff3b0),var(--rc))}
.k19r .best p{position:absolute;left:14px;right:10px;bottom:12px;z-index:2;font-size:clamp(24px,3vw,40px);font-weight:900;color:var(--iro-washi-0,#fff3d0);text-shadow:0 0 14px var(--rc);margin:0;line-height:1.15}
.k19r .best p small{display:block;font-size:clamp(12px,1.2vw,17px);font-weight:400;color:var(--iro-kin-2,#f3d68a);letter-spacing:.2em}
.k19r .grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:10px;min-height:0}
.k19r .c{position:relative;border:3px solid var(--rc);background:var(--iro-sumi,#1a110a) center 18%/cover;min-height:0;cursor:pointer;padding:0;font:inherit;color:inherit;overflow:hidden}
.k19r .c.hi{box-shadow:0 0 16px color-mix(in srgb,var(--rc) 70%,transparent)}
.k19r .c .nm{position:absolute;left:0;right:0;bottom:0;padding:10px 4px 4px;background:linear-gradient(transparent,#000e);font-size:clamp(12px,1.1vw,16px);text-align:center}
.k19r .c em{position:absolute;top:4px;right:4px;font:900 13px var(--iro-ji,) serif;padding:0 6px;background:var(--iro-washi,#f1e9d6);color:var(--iro-sumi-2,#2a1408);font-style:normal}
.k19r .c .nw{position:absolute;top:4px;left:4px;padding:0 7px;background:var(--iro-shu-4,#b0200e);color:var(--iro-washi-0,#fff);font-size:13px;border:1px solid var(--iro-kin-2,#f3d68a)}
.k19r .c .dup{position:absolute;top:30px;left:4px;right:4px;padding:1px;background:#000b;font-size:12px;text-align:center;color:var(--iro-washi-2,#d8c49a)}
.k19s{font-size:17px;margin:8px 0 0;color:var(--iro-washi,#e8dcc4)}.k19s b{color:var(--iro-kin-2,#f3d68a)}
@media (max-height:500px){.k19h .nm{font-size:26px}.k19h .more{left:10px;top:10px;right:auto;bottom:auto}.k19h .rk{font-size:20px}.k19r .grid{gap:6px}.k19r .c .dup{top:22px;font-size:11px}.k19 .ty-btn{min-height:48px;font-size:16px}.k19f button{width:54px}}
`;
const css = () => { if (!document.getElementById('k1419-css')) { const s = document.createElement('style'); s.id = 'k1419-css'; s.textContent = CSS; document.head.appendChild(s); } };

// 肖像の絵（描いた肖像 → 無ければ顔の札）。無い時は空のまま（地の色）
const srcOf = async (b) => {
  try { if ((await portraits()).has(b.id)) return portraitSrc(b.id); } catch (e) { /* 次へ */ }
  try { const M = await import('../busho_portrait.js'); return (await Promise.race([M.portrait(b.name), new Promise((r) => setTimeout(r, 1500))])) || ''; } catch (e) { return ''; }
};
const paint = (root) => { for (const n of root.querySelectorAll('[data-k19p]:not([data-k19d])')) { n.dataset.k19d = '1'; const b = JSON.parse(n.dataset.k19p); srcOf(b).then((s) => { if (s && n.isConnected) n.style.backgroundImage = `url("${s}")`; }); } };
const pj = (b) => esc(JSON.stringify({ id: b.id, name: b.name }));

// 案A：本画面（home の後に呼ぶ）。pick＝目当ての武将、faces＝並べる武将（focus なら押して切り替え）
export function heroHome(el, { pick, faces = [], focus = [], houseName = '' }) {
  if (!pick) return false;
  css(); el.classList.add('k19');
  const main = el.querySelector('.ty-main'); if (!main) return false;
  const h = document.createElement('div'); h.className = 'k19h'; h.style.setProperty('--rc', RC[pick.rank] || RC.R); h.dataset.k19p = JSON.stringify({ id: pick.id, name: pick.name });
  h.innerHTML = `<span class="rk">${esc(pick.rank)}</span><div class="nm"><small>目当ての武将${houseName ? `・${esc(houseName)}` : ''}</small>${esc(pick.name)}</div><button class="more" data-a="fdetail" type="button">詳細を見る</button>`;
  main.prepend(h);
  // 右の札（持っている武将・券）は左の欄の終わりへ
  const right = el.querySelector('.ty-right'), left = el.querySelector('.ty-left');
  if (right && left) for (const t of right.querySelectorAll('.ty-tk')) left.appendChild(t);
  // 顔の列（幕の下）
  const ban = el.querySelector('.ty-banner');
  if (ban && faces.length) {
    const row = document.createElement('div'); row.className = 'k19f';
    row.innerHTML = faces.map((b) => `<button type="button" ${focus.includes(b.id) ? `data-a="focus" data-id="${esc(b.id)}"` : 'tabindex="-1"'} class="${b.id === pick.id ? 'on' : ''}" style="--rc:${RC[b.rank] || RC.R}" data-k19p="${pj(b)}" aria-label="${esc(b.name)}"><span>${esc(b.name)}</span></button>`).join('');
    ban.after(row);
    const old = ban.querySelector('.ty-focus'); if (old && focus.length) old.remove();
  }
  paint(el);
  return true;
}

// 案C：十人（三人以上）の結果。results＝[{ b, dup, seal }]。押すと data-a="rd" data-i で詳細（前の作りの押し先のまま）
export function resultsHtml(results, house = {}) {
  css();
  let bi = 0; results.forEach((r, i) => { if ((RV[r.b.rank] || 0) > (RV[results[bi].b.rank] || 0) || ((RV[r.b.rank] === RV[results[bi].b.rank]) && !r.dup && results[bi].dup)) bi = i; });
  const best = results[bi].b, nNew = results.filter((r) => !r.dup).length, seal = results.reduce((s, r) => s + (r.dup ? r.seal | 0 : 0), 0);
  return `<div class="k19r"><div class="best" data-a="rd" data-i="${bi}" style="--rc:${RC[best.rank] || RC.R}" data-k19p="${pj(best)}"><span class="rk">${esc(best.rank)}</span><p><small>${esc(house[best.house] || '')}</small>${esc(best.name)}</p></div>
    <div class="grid">${results.map((r, i) => { const b = r.b; return `<button type="button" class="c${RV[b.rank] >= 3 ? ' hi' : ''}" data-a="rd" data-i="${i}" style="--rc:${RC[b.rank] || RC.R}" data-k19p="${pj(b)}" aria-label="${esc(b.rank)} ${esc(b.name)}${r.dup ? '・持っている' : '・新しく登用'}"><em>${esc(b.rank)}</em>${r.dup ? `<span class="dup">持っている → 武将印 +${r.seal | 0}</span>` : '<span class="nw">新</span>'}<span class="nm">${esc(b.name)}</span></button>`; }).join('')}</div></div>
    <p class="k19s">新しい武将 <b>${nNew}人</b>${seal ? `・武将印 <b>+${seal}</b>` : ''}</p>`;
}
export const paintResults = (el) => { el.classList.add('k19'); paint(el); };
