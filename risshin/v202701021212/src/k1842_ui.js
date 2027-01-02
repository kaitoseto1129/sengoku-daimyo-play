// K1842：能力カードを選ぶ画面（戦の前の一枚 hub.js preCard の一段と、五枚の札）。字は型の名・武将の名・効き目の一言だけ。
//   位が武将で一枚・大名で三枚。それより下の位では何も出さない。武将の絵は登用の札と同じ絵（読み込みを足さない）。?k1842=0 で前
import { K1842, KATA5, cardStep, slotsOf, fitPicks, setPicks, setNow, seenOnce, markSeen } from './k1842_cards.js';
import { isEn } from './i18n.js';
import { sfx } from './audio.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const J = (ja, en) => (isEn() ? en : ja);
// 効き目の絵：金＝自分の側・赤＝敵。人は丸い頭と肩だけの形
const P = (x, y, c = '#e8c77a', k = 1) => `<g transform="translate(${x} ${y}) scale(${k})" fill="${c}"><circle cx="0" cy="-6" r="3.4"/><path d="M-5.5 6v-3.5a5.5 5 0 0 1 11 0V6z"/></g>`;
const FOE = '#d4604c', GOLD = '#e8c77a', PALE = '#f1e9d6';
const E = {
  chi: `${P(34, 13, FOE)}${P(46, 13, FOE)}${P(58, 13, FOE)}${P(34, 29, FOE)}${P(46, 29, FOE)}${P(58, 29, FOE)}<path d="M4 38c-1-7 3-9 4-14 2 5 1 8 3 14z" fill="#7f9a5c"/>${P(12, 24)}<path d="M18 22h7v-4l6 6-6 6v-4h-7z" fill="${PALE}"/>`,
  dou: `${P(12, 26)}${P(26, 26)}${P(40, 26)}<g opacity=".95">${P(19, 13, PALE, 0.8)}${P(33, 13, PALE, 0.8)}</g><path d="M53 13h5v6h6v5h-6v6h-5v-6h-6v-5h6z" fill="${PALE}"/>`,
  bu: `<path d="M8 34C26 30 44 18 54 3c3 14-12 32-44 35z" fill="${PALE}"/><path d="M8 34l-5 4 3 2 6-3z" fill="${GOLD}"/><path d="M46 28l3 5 6-1-4 5 3 5-6-2-4 4-1-6-6-2 6-3z" fill="${FOE}"/>`,
  tou: `<path d="M11 3v36" stroke="${GOLD}" stroke-width="2.4"/><path d="M12.5 4h15v20h-15z" fill="${GOLD}"/><path d="M44 5l14 4v11c0 9-7 14-14 17-7-3-14-8-14-17V9z" fill="none" stroke="${PALE}" stroke-width="2.6"/>${P(44, 23, GOLD, 1.15)}`,
  waza: `<path d="M4 38V12l5-3v-4h5v4h9v-4h5v4l5 3v26h-9V26a5.5 5.5 0 0 0-11 0v12z" fill="none" stroke="${PALE}" stroke-width="2.4"/><path d="M36 33l24-15 2 3-22 14-3 5-4-2z" fill="${GOLD}"/><path d="M60 8l1 5 5-1-4 4 3 4-5-1z" fill="${FOE}"/>`,
};
const pic = (k, w) => `<svg viewBox="0 0 68 42" width="${w}" aria-hidden="true">${E[k]}</svg>`;
const KBY = Object.fromEntries(KATA5.map((k) => [k.id, k]));

const CSS = `
.k42r{display:flex;align-items:stretch;gap:8px;width:100%;min-height:52px;margin:6px 0;padding:4px 6px;box-sizing:border-box;border:1px solid var(--line,#8a7350);border-radius:4px;background:#0004;color:inherit;font:inherit;cursor:pointer;text-align:left}
.k42r>span{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:6px;font-size:14px;line-height:1.2}
.k42r img{width:42px;height:42px;object-fit:cover;object-position:50% 12%;border-radius:3px;border:1px solid #c9ad6b;flex:none}
.k42r i{font-style:normal;display:flex;align-items:center;justify-content:center;width:42px;height:42px;border:1px dashed #c9ad6b;border-radius:3px;color:#e8c77a;font-size:22px;flex:none;box-sizing:border-box}
.k42r b{display:block;font-weight:600;color:var(--iro-kin-2,#e8c77a)}
.k42r em{font-style:normal;white-space:nowrap}.k42r u{text-decoration:none}.k42r u+u{margin-left:1em}
.k42{position:fixed;inset:0;z-index:9400;display:flex;flex-direction:column;gap:clamp(8px,2vh,24px);justify-content:center;background:#0d0a08f5;color:var(--iro-washi,#f1e9d6);box-sizing:border-box;font-family:var(--iro-ji,"Noto Serif JP","Hiragino Mincho ProN",serif);
  padding:max(10px,env(safe-area-inset-top)) max(clamp(16px,4vw,90px),env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(clamp(16px,4vw,90px),env(safe-area-inset-left))}
.k42 *{box-sizing:border-box}
.k42-h{display:flex;align-items:center;gap:14px;flex:none}
.k42-h h2{margin:0;font-size:clamp(18px,3.2vh,32px);font-weight:600;color:#e8c77a}
.k42-dots{display:flex;gap:7px;flex:1}.k42-dots i{width:13px;height:18px;border:1.5px solid #e8c77a;border-radius:2px}.k42-dots i.on{background:#e8c77a}
.k42-h .btn{min-height:44px;min-width:120px;margin:0}
.k42-l{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(8px,1.3vw,24px);flex:0 1 min(640px,72vh);min-height:0;height:min(640px,calc(100vh - 86px))}
.k42-c{position:relative;min-width:0;min-height:0;border:2px solid #6d5b3f;border-radius:6px;overflow:hidden;background:#1c1813;display:flex;flex-direction:column}
.k42-c>button.k42-p{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;text-align:center}
.k42-f{flex:1 1 0;min-height:0;width:100%;position:relative;overflow:hidden;background:#2a231b}
.k42-f img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 10%}
.k42-f::after{content:'';position:absolute;inset:86% 0 0;background:linear-gradient(transparent,#1c1813)}
.k42-n{flex:none;padding:0 4px;font-size:clamp(15px,2.2vh,21px);line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.k42.en .k42-n{font-size:clamp(13px,2vh,19px);letter-spacing:-.02em}
.k42-k{position:absolute;z-index:2;left:0;top:0;padding:3px 9px 4px;background:#8c2f22;color:#fff;font-size:clamp(16px,2.5vh,24px);font-weight:600;border-radius:0 0 6px 0}
.k42-e{flex:none;display:flex;align-items:center;justify-content:center;gap:4px;padding:2px 4px 0}
.k42-e svg{width:clamp(62px,7vw,120px);height:auto}.k42-e b{font-size:clamp(17px,2.6vh,28px);color:#e8c77a;font-weight:600;white-space:nowrap}
.k42-t{flex:none;font-size:clamp(13px,1.9vh,18px);line-height:1.25;padding:0 4px clamp(5px,1vh,12px)}
.k42-c.on{border-color:#ffd97a;box-shadow:0 0 0 2px #ffd97a,0 0 22px #ffcf6a66}
.k42-c.on::after{content:'';position:absolute;z-index:3;right:6px;top:6px;width:26px;height:26px;border-radius:50%;pointer-events:none;background:#ffd97a url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 26 26'%3E%3Cpath d='M7 13.5l4 4 8-9' fill='none' stroke='%231c1813' stroke-width='3'/%3E%3C/svg%3E") center/26px}
.k42-c.no{opacity:.62}.k42-c.no .k42-f{display:flex;align-items:center;justify-content:center}
.k42-a{position:absolute;z-index:4;top:42%;width:44px;height:48px;border:0;background:none;color:#fff;font-size:26px;cursor:pointer;text-shadow:0 0 5px #000,0 0 2px #000;padding:0}.k42-a.l{left:0}.k42-a.r{right:0}
.k42 :is(button):focus-visible,.k42r:focus-visible{outline:2px solid #ffd97a;outline-offset:-3px}
@media (max-height:500px){.k59 .k42r{min-height:44px;margin:2px 0 0;padding:1px 6px}.k59 .k42r :is(img,i){width:38px;height:38px}}
/* 携帯の横：右の列に積むと任務の字が巻き送りになるので、動画の左上に重ねる（家紋と年は右上）。くわしくの形（k62）は右の列に場所がある */
@media (max-height:500px) and (orientation:landscape){.k59:not(.k62,.k42in) .k42r{position:absolute;z-index:5;left:calc(max(var(--g),env(safe-area-inset-left,0px)) + 6px);top:calc(max(8px,env(safe-area-inset-top,0px)) + var(--k42t,82px));width:auto;margin:0;padding:3px 5px;gap:5px;background:rgba(12,10,7,.8);border-color:#c9ad6b99}
.k59:not(.k62,.k42in) .k42r>span{flex-direction:column;gap:1px;min-width:40px;text-align:center}.k59:not(.k62,.k42in) .k42r u{display:none}.k59:not(.k62,.k42in) .k42r b{font-size:13px}.k59:not(.k62,.k42in) .k42r :is(img,i){width:36px;height:36px}}
.k59 .k42r{flex:none}
@media (min-width:1100px) and (min-height:620px){.k42r.m3{gap:6px;padding:5px 6px}.k42r.m3>span{gap:6px;flex-basis:auto}.k42r.m3 :is(img,i){width:44px;height:44px}}
@media (max-height:500px){.k42r.m3>span{flex-direction:column;justify-content:center;gap:0;text-align:center}.k42r.m3 u{display:none}.k42r.m3 b{font-size:13px;line-height:1.15}.k59 .k42r.m3 :is(img,i){width:28px;height:28px}}
.k59go>.k42r{width:auto;min-width:0;margin:0;padding:1px 4px;gap:4px}.k59go>.k42r em{display:none}.k59 .k59go>.k42r.m3{gap:3px;padding:1px 3px}.k59 .k59go>.k42r.m3 :is(img,i){width:26px;height:36px}#screen .k59go>.k42r~.btn{padding-left:3px;padding-right:3px;letter-spacing:0;font-size:15px}
/* パソコンの窓：字は 18px から */
@media (min-width:1100px) and (min-height:620px){.k42r{min-height:66px;padding:5px 10px;gap:12px}.k42r>span{font-size:18px;gap:10px}.k42r :is(img,i){width:54px;height:54px}
.k42-h h2{font-size:clamp(28px,4vh,44px)}.k42-dots i{width:20px;height:27px}.k42-h .btn{min-height:56px;min-width:170px;font-size:22px}
.k42-l{flex-basis:min(820px,80vh);height:min(820px,calc(100vh - 120px))}
.k42-k{font-size:clamp(22px,3vh,32px);padding:5px 13px 6px}.k42-n{font-size:clamp(20px,2.8vh,30px)}.k42.en .k42-n{font-size:clamp(18px,2.4vh,25px)}.k42-e b{font-size:clamp(24px,3.4vh,36px)}.k42-t{font-size:clamp(18px,2.4vh,26px)}.k42.en .k42-t{font-size:clamp(18px,2.2vh,22px)}
.k42-a{width:56px;height:64px;font-size:36px}.k42-c.on::after{width:36px;height:36px;background-size:36px}}
@media (orientation:portrait){.k42-l{grid-template-columns:repeat(2,minmax(0,1fr));overflow:auto;height:auto;flex:1 1 0;grid-auto-rows:minmax(250px,1fr)}}`;
const css = () => { if (!document.getElementById('k42-css')) { const s = document.createElement('style'); s.id = 'k42-css'; s.textContent = CSS; document.head.appendChild(s); } };

// 支度の一段。枚数の無い位では空の字。中の絵は後から入る（場所は先に取る＝ずれない）
export function cardRowHtml(G, scn, id) {
  if (!K1842 || !G || G.lord || !slotsOf(cardStep(G, scn, id))) return '';
  css();
  return `<button type="button" class="k42r" id="pc-k42" aria-label="${J('能力カードを選ぶ', 'Choose ability cards')}"></button>`;
}
export async function wireCardRow(G, scn, id, { alive, changed }) {
  // 段は［戦いを始める］のすぐ上へ、ここで差し込む。戦の前の一枚の作りが変わっても（K1859 の札には段が写されず、誰も開けなくなっていた）必ず出る
  if (!document.getElementById('pc-k42')) document.getElementById('pc-go')?.parentElement?.insertAdjacentHTML('beforebegin', cardRowHtml(G, scn, id));
  const b = document.getElementById('pc-k42'); if (!b) return;
  const n = slotsOf(cardStep(G, scn, id));
  const W = await import('./k1842_who.js'), { bushoSrc } = await import('./online/k1562_kata.js');
  const own = await W.ownedCards(G, id);
  if (!alive() || !b.isConnected) return;
  const src = (name) => bushoSrc(W.bushoRow(name)?.id) || '';
  const sel = fitPicks(own, n); setNow(id, sel);
  if (n > 2) b.classList?.add('m3');   // 三枚の段は、携帯では絵の下に型の名だけ（数まで並べると隣の絵と枠へはみ出す）
  // 武将の名は一つの箱に名だけ（英語の画面は、字の塊が名と同じ時だけ英語に替わる）
  b.innerHTML = Array.from({ length: n }, (_, i) => { const p = sel[i]; if (!p) return `<span><i>＋</i>${n === 1 ? `<em><b>${J('能力カード', 'Ability card')}</b></em>` : ''}</span>`;
    const k = KBY[p[1]]; return `<span><img src="${src(p[0])}" alt=""><em><b>${J(k.ja, k.en)}</b>${n === 1 ? `<u>${esc(W.cardName(p[0]))}</u>` : ''}<u>${J(k.num, k.numEn || k.num)}</u></em></span>`; }).join('');
  // 携帯の横：動画の左上、家紋と年の札・戦の名（英語は二行三行になる戦がある）のすぐ下へ重ねる。話の字が長くて動画に場所の無い戦は、右の列に戻して字の大きさを選び直す（戻したら行き来しない）
  const card = b.closest('.k59'), kd = card?.querySelector('.k59s'), sum = card?.querySelector('#pc-sum'), dai = card?.querySelector('.k59h');
  if (kd && sum) {
    const put = () => {
      if (!b.isConnected || getComputedStyle(b).position !== 'absolute') return;
      const y = Math.max(kd.getBoundingClientRect().bottom, dai?.getBoundingClientRect().bottom || 0) + 3; card.style.setProperty('--k42t', `${Math.round(y - card.getBoundingClientRect().top - parseFloat(getComputedStyle(card).paddingTop))}px`);
      if (y + b.offsetHeight <= sum.getBoundingClientRect().top + 1) return;
      card.classList.add('k42in');
      import('./hub.js').then(({ fit59 }) => {
        fit59(card); const i = card.querySelector('.k59i'), go = card.querySelector('.k59go');
        if (i && go && (i.scrollHeight > i.clientHeight + 1 || parseFloat(card.style.getPropertyValue('--f')) < 13)) { go.prepend(b); fit59(card); }   // それでも任務の字が入らないか 13px を割る戦（小さい携帯）は［戦いを始める］と同じ行の左へ
      }).catch(() => {});
    };
    const ob = new ResizeObserver(put); ob.observe(kd); ob.observe(sum); if (dai) ob.observe(dai);
  }
  const open = () => { sfx('ui'); openCards({ n, own, src, W, onClose: (ch) => { if (!alive()) return; if (ch) changed(); else b.focus({ preventScroll: true }); } }); };
  b.onclick = open;
  // 武将になって初めての支度で一度だけ開いて見せる（自動の遊び手・確かめの道具では開かない）
  if (!seenOnce() && KATA5.some((k) => own[k.id].length) && !/[?&](bot|autoplay|norender|k1842step)/.test(location.search)) { markSeen(); open(); }
}

export function openCards({ n, own, src, W, onClose }) {
  css(); document.querySelector('.k42')?.remove();
  let sel = fitPicks(own, n); const before = JSON.stringify(sel);
  // 型ごとに見せる一人：選んである人、でなければ一番名の知れた人。隣の札と同じ絵の人は後へ回す（登用の絵は何人かで一枚を分け合う）
  const at = {}, used = new Set();
  for (const k of KATA5) { const p = sel.find((q) => q[1] === k.id); if (p) { at[k.id] = own[k.id].findIndex((q) => q.name === p[0]); used.add(src(p[0])); } }
  for (const k of KATA5) if (at[k.id] == null) { const i = own[k.id].findIndex((q) => !used.has(src(q.name))); at[k.id] = Math.max(0, i); if (own[k.id].length) used.add(src(own[k.id][at[k.id]].name)); }
  const w = document.createElement('div'); w.className = isEn() ? 'k42 en' : 'k42'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', J('能力カード', 'Ability cards'));
  const draw = (foc) => {
    w.innerHTML = `<div class="k42-h"><h2>${J('能力カード', 'Ability Cards')}</h2><div class="k42-dots" role="img" aria-label="${sel.length}/${n}">${Array.from({ length: n }, (_, i) => `<i class="${i < sel.length ? 'on' : ''}"></i>`).join('')}</div><button type="button" class="btn primary k42-x">${J('決める', 'Done')}</button></div>
    <div class="k42-l">${KATA5.map((k) => { const L = own[k.id], q = L[at[k.id]], on = sel.some((p) => p[1] === k.id), many = L.length > 1;
      return `<div class="k42-c${on ? ' on' : ''}${q ? '' : ' no'}" data-k="${k.id}"><button type="button" class="k42-p" ${q ? '' : 'disabled'} aria-pressed="${on}"><span class="k42-k">${J(k.ja, k.en)}</span><span class="k42-f">${q ? `<img src="${src(q.name)}" alt="" decoding="async">` : `<svg viewBox="0 0 40 46" width="54" aria-label="${J('まだ居ない', 'Not yet met')}"><circle cx="20" cy="13" r="10" fill="#4a3f30"/><path d="M3 46V37a17 14 0 0 1 34 0v9z" fill="#4a3f30"/></svg>`}</span><span class="k42-n">${q ? esc(W.cardName(q.name)) : '？'}</span><span class="k42-e">${pic(k.id, 68)}<b>${J(k.num, k.numEn || k.num)}</b></span><span class="k42-t">${J(k.kiku, k.kikuEn)}</span></button>${many ? `<button type="button" class="k42-a l" data-d="-1" aria-label="${J('前の武将', 'Previous')}">◀</button><button type="button" class="k42-a r" data-d="1" aria-label="${J('次の武将', 'Next')}">▶</button>` : ''}</div>`; }).join('')}</div>`;
    w.querySelector('.k42-x').onclick = close;
    for (const c of w.querySelectorAll('.k42-c')) { const k = c.dataset.k, L = own[k];
      c.querySelector('.k42-p').onclick = () => { sfx('ui'); const i = sel.findIndex((p) => p[1] === k); if (i >= 0) sel.splice(i, 1); else { if (sel.length >= n) sel.shift(); sel.push([L[at[k]].name, k]); } draw([k, '.k42-p']); };
      for (const a of c.querySelectorAll('.k42-a')) a.onclick = () => { sfx('ui'); at[k] = (at[k] + +a.dataset.d + L.length) % L.length; const p = sel.find((q) => q[1] === k); if (p) p[0] = L[at[k]].name; draw([k, `[data-d="${a.dataset.d}"]`]); };
    }
    const f = foc ? w.querySelector(`[data-k="${foc[0]}"] ${foc[1]}`) : w.querySelector('.k42-x'); f?.focus({ preventScroll: true });
  };
  const close = () => { const ch = JSON.stringify(sel) !== before; sfx('ui'); if (ch) setPicks(sel); w.remove(); removeEventListener('keydown', key, true); onClose?.(ch); };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); };
  addEventListener('keydown', key, true);
  document.body.appendChild(w); draw();
  return w;
}
