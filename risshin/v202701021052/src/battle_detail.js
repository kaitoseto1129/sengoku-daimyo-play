// 戦の詳しい事の札（kaito 12/14「戦をクリックしたら、詳細が出るように」）。
//   どんな戦か・自分の立場・両軍（家・紋・総大将・主な武将・人数）・上から見た布陣の小さな絵。
//   字と位置は battle_detail_data.js（布陣図のデータ fujin_sat_data.py と各戦の定義から自動で作る表）。絵は SVG で描く（画像を足さない・軽い）。
//   表は札を開く時に読む（本陣の読み込みを重くしない）。英語の時は出さない（日本語を混ぜない）。
import { isEn } from './i18n.js';
import { versusHtml } from './battle_mon.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let DATA = null;
export async function detailOf(id) {
  if (isEn() || !id) return null;
  try { if (!DATA) DATA = (await import('./battle_detail_data.js')).BATTLE_DETAIL; } catch (e) { return null; }
  return DATA[id] || null;
}
const RED = '#e0453a', BLUE = '#45b4c8';

// 上から見た布陣（北が上）：赤＝自分の側・青＝相手。総大将は大きな印と名
export function mapSvg(d) {
  const W = d.w, H = d.ht, P = 9;
  const parts = [];
  parts.push(`<defs><marker id="bd-ar0" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L6 3L0 6z" fill="${RED}"/></marker><marker id="bd-ar1" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L6 3L0 6z" fill="${BLUE}"/></marker></defs>`);
  for (const [s, pts] of d.m || []) if (pts.length >= 4) parts.push(`<polyline points="${pts.join(' ')}" fill="none" stroke="${s ? BLUE : RED}" stroke-width="1" stroke-dasharray="2.5 1.5" opacity=".85" marker-end="url(#bd-ar${s})"/>`);
  for (const [n, x, y] of d.p || []) parts.push(`<text x="${x}" y="${y}" class="bd-pl">${esc(n)}</text>`);
  const big = [];
  for (const [s, x, y, k, n] of d.u) {
    if (k) { big.push([s, x, y, n]); continue; }
    parts.push(`<rect x="${x - 2}" y="${y - 1.3}" width="4" height="2.6" fill="${s ? BLUE : RED}" stroke="var(--iro-sumi,#14120f)" stroke-width=".35"/>`);
  }
  const boxes = [];   // 総大将の名札どうしが重ならないよう、重なる時は下へずらす
  for (const [s, x, y, n] of big) {
    parts.push(`<circle cx="${x}" cy="${y}" r="2.6" fill="${s ? BLUE : RED}" stroke="var(--iro-washi,#f3ead6)" stroke-width=".7"/>`);
    const left = x > W * 0.62, tw = n.length * 4.7, bx = left ? x - 4 - tw : x + 4;
    let ty = y + 1.6;
    for (let k = 0; k < 6 && boxes.some((q) => bx < q[0] + q[2] && q[0] < bx + tw && Math.abs(ty - q[1]) < 5.4); k++) ty += 5.6;
    boxes.push([bx, ty, tw]);
    parts.push(`<text x="${left ? x - 4 : x + 4}" y="${ty}" class="bd-nm" text-anchor="${left ? 'end' : 'start'}">${esc(n)}</text>`);
  }
  return `<svg class="bd-map" viewBox="${-P} ${-P} ${W + P * 2} ${H + P * 2}" role="img" aria-label="上から見た両軍の布陣。赤が自分の側、青が相手">${parts.join('')}</svg>`;
}

const CSS = `<style id="bd-css">
  .bd-wrap { position: fixed; inset: 0; z-index: 60; background: rgba(var(--iro-sumi-0-c,10,9,7),.78); display: flex; align-items: center; justify-content: center; padding: max(8px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left)); }
  .bd { position: relative; width: min(1080px, 100%); max-height: 100%; overflow: auto; background: var(--iro-sumi-2,#1d1a16); color: var(--washi, var(--iro-washi,#ece4d2)); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.35); padding: 16px 18px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); gap: 16px; align-items: start; overscroll-behavior: contain; }
  .bd h2 { grid-column: 1 / -1; margin: 0; padding-right: 120px; font: 800 22px var(--display, serif); letter-spacing: .08em; display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
  .bd h2 .pk-vs { position: static; display: inline-flex; align-items: center; gap: 6px; margin: 0; font-size: 13px; }
  .bd h2 .pk-vs img { width: 30px; height: 30px; object-fit: contain; }
  .bd h2 .pk-vs b { font-size: 13px; padding: 2px 6px; border: 1px solid rgba(var(--iro-washi-c,236,228,210),.4); }
  .bd-x { position: absolute; top: 10px; right: 10px; min-height: 44px; min-width: 96px; }
  .bd-mapbox { background: var(--iro-sumi-3,#2b2a22); border: 1px solid rgba(var(--iro-washi-c,236,228,210),.2); padding: 4px; }
  .bd-map { display: block; width: 100%; max-height: 52vh; }
  .bd-pl { font: 500 4px var(--ui, sans-serif); fill: var(--iro-washi-2,#d9cfb6); opacity: .85; text-anchor: middle; }
  .bd-nm { font: 700 4.6px var(--ui, sans-serif); fill: var(--iro-washi-0,#fff6df); paint-order: stroke; stroke: var(--iro-sumi,#14120f); stroke-width: 1.1px; }
  .bd-key { display: flex; gap: 14px; flex-wrap: wrap; margin: 6px 2px 0; font-size: 13px; color: var(--iro-washi-2,#d9cfb6); }
  .bd-key i { display: inline-block; width: 11px; height: 11px; margin-right: 5px; vertical-align: -1px; border: 1px solid var(--iro-sumi,#14120f); }
  .bd-tx { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
  .bd-tx h3 { margin: 0 0 2px; font: 700 13px var(--ui, sans-serif); color: var(--iro-kin-2,#e6c77a); letter-spacing: .1em; }
  .bd-tx p { margin: 0; font-size: 15px; line-height: 1.6; }
  .bd-sides { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .bd-side { border-left: 4px solid; padding: 4px 0 4px 10px; font-size: 14px; line-height: 1.55; }
  .bd-side b { font-size: 16px; display: block; }
  .bd-side .n { color: var(--iro-washi-2,#d9cfb6); display: block; }
  .bd-side small { font-size: 13px; color: var(--iro-washi-2,#c9bfa9); display: block; }
  @media (min-width: 1200px) and (min-height: 700px) {
    .bd { padding: 22px 24px; gap: 22px; }
    .bd h2 { font-size: 26px; }
    .bd-tx { gap: 14px; }
    .bd-tx h3 { font-size: 15px; }
    .bd-tx p { font-size: 17px; }
    .bd-side { font-size: 15px; }
    .bd-side b { font-size: 18px; }
    .bd-side small { font-size: 14px; }
    .bd-key { font-size: 14px; }
  }
  @media (max-height: 500px) {
    .bd { padding: 10px 12px; gap: 12px; grid-template-columns: minmax(0, .9fr) minmax(0, 1.3fr); }
    .bd h2 { font-size: 18px; padding-right: 104px; }
    .bd-x { top: 6px; right: 6px; }
    .bd-map { max-height: calc(100dvh - 120px); }
    .bd-tx { gap: 7px; }
    .bd-tx p { font-size: 14px; line-height: 1.5; }
    .bd-side { font-size: 13px; }
    .bd-side b { font-size: 15px; }
  }
  @media (max-width: 640px) and (orientation: portrait) { .bd { grid-template-columns: 1fr; } .bd-sides { grid-template-columns: 1fr; } }
</style>`;

const sideHtml = (s, c) => `<div class="bd-side" style="border-color:${c}"><b>${esc(s.n)}</b><span class="n">${esc(s.c)}</span><small>総大将　${esc(s.k)}</small>${s.g?.length ? `<small>主な武将　${esc(s.g.join('・'))}</small>` : ''}</div>`;

// その場で開く札。閉じたら onClose（押した釦へ戻す）
export async function openDetail(id, name, onClose) {
  const d = await detailOf(id); if (!d) return false;
  document.querySelector('.bd-wrap')?.remove();
  if (!document.getElementById('bd-css')) document.head.insertAdjacentHTML('beforeend', CSS);
  const w = document.createElement('div');
  w.className = 'bd-wrap';
  w.innerHTML = `<div class="bd" role="dialog" aria-modal="true" aria-label="${esc(name)}の詳しい事">
    <h2>${esc(name)}${versusHtml(id)}</h2>
    <button type="button" class="btn bd-x">閉じる</button>
    <div><div class="bd-mapbox">${mapSvg(d)}</div><div class="bd-key"><span><i style="background:${RED}"></i>${esc(d.s[0].n)}（自分の側）</span><span><i style="background:${BLUE}"></i>${esc(d.s[1].n)}</span></div></div>
    <div class="bd-tx">
      <div><h3>どんな戦か</h3><p>${esc(d.h)}</p></div>
      <div><h3>自分の立場</h3><p>${esc(d.me)}</p></div>
      <div><h3>両軍</h3><div class="bd-sides">${sideHtml(d.s[0], RED)}${sideHtml(d.s[1], BLUE)}</div></div>
    </div>
  </div>`;
  const close = () => { w.remove(); removeEventListener('keydown', key, true); onClose?.(); };
  const key = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  addEventListener('keydown', key, true);
  w.addEventListener('click', (e) => { if (e.target === w) close(); });
  w.querySelector('.bd-x').onclick = close;
  document.body.appendChild(w);
  w.querySelector('.bd-x').focus({ preventScroll: true });
  return true;
}
