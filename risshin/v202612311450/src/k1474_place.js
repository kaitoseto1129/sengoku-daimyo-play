// K1474（kaito 12/25「タイトル画面からここの画面に切り替わって、戦いがどこで起こったのかを示したい」・手本 docs/kaito_refs_all/k1474_tenka_map_1225.webp）：
//   天下の地図（japan.js の平らな地図・K1429）の上に、戦の場所を絵の印だけで示す。
//   次の戦＝その戦の絵の丸に交えた刀（押すと戦の札へ）・終えた戦＝勝ちは金に立つ旗／負けは暗い朱に倒れた旗・前に勝った戦＝小さな金の交えた刀。
//   戦の場所は布陣図のデータの経緯度（k1426_spots.js の BATTLE_LL）。地図は tools/k1429_map/4_place.py と同じ写しで単位へ直す。?try=1 の裏・?k1474=0 で前
import { BATTLE_LL } from './k1426_spots.js';
import { isEn, tr } from './i18n.js';
export const K1474 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1474') : true);
// K1858（あいみ 12/30「地図が近づく前にカクカクなるからそれやめて」）：寄る間、毎コマ地図を丸ごと描き直し、地の絵もその最中に仕上げていたので引っかかった。
//   寄る前に「引いた絵」と「寄った絵」を一枚ずつ描いておき、寄る間はその二枚を画面の部品（GPU）が動かすだけにする。?k1858=0 で前
const K1858 = typeof location === 'undefined' || !/[?&]k1858=0(&|$)/.test(location.search);
export function placeXY(id) {
  const p = BATTLE_LL[id]; if (!p) return null;
  const r = p[1] * Math.PI / 180, px = ((p[0] + 180) / 360 * 1024 - 877) * 256, py = ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 1024 - 375) * 256;
  const x = (px - 30) / 12.7, y = (py + 2010) / 12.7;
  return x > 20 && x < 830 && y > 200 && y < 1078 ? [x, y] : null;   // 海の向こう（泗川など）は地図に無い
}

const SWORDS = '<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M4 3.5Q12 9 18.2 17.2M20 3.5Q12 9 5.8 17.2" stroke="#fff6df" stroke-width="2.3"/><path d="M15.6 18.6l4.4-3.4M8.4 18.6L4 15.2" stroke="#ffd772" stroke-width="2"/><path d="M18.4 17.4l2.4 3.2M5.6 17.4l-2.4 3.2" stroke="#ffd772" stroke-width="2.4"/></g></svg>';
const FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2.5v19" stroke="#2a1c08" stroke-width="2.2" stroke-linecap="round"/><path d="M8 3.5h10l-2.6 4 2.6 4H8z" fill="#c8301a" stroke="#2a1c08" stroke-width="1"/></svg>';
const FALLEN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18" stroke="#d9a79a" stroke-width="1.6" stroke-linecap="round"/><path d="M4 18.5L20 10" stroke="#f0d9c8" stroke-width="2.2" stroke-linecap="round"/><path d="M19 10.4l-8 4.3-3-5.4 3.4.1 1.3-3.6 3.4-.2z" fill="#8d8078" stroke="#2a1410" stroke-width="1"/></svg>';
const CSS = `
#screen .jp.k74p{display:block}
.jp.k74p .jp-map{position:absolute;inset:0}
.jp.k74p :is(.jp-side,.jp-tools,.jp-season,.jp-moves,.jp-legend,.jp-hint,.jp-power,.jp-ringhint){display:none!important}
.k74l{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3}
.k74l>*{position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:none;will-change:transform}
.k74l svg{display:block;width:100%;height:100%}
.k74d i{position:absolute;left:-9px;top:-9px;width:18px;height:18px;box-sizing:border-box;padding:2px;border-radius:50%;background:#7a5a16;border:1px solid #ffe39a;box-shadow:0 1px 4px #000a}
.k74w{position:absolute;left:0;top:0;pointer-events:none}
.k74w i{position:absolute;left:-64px;top:-38px;width:128px;height:76px;border-radius:50%;border:5px solid #ff4a2a;box-sizing:border-box;box-shadow:0 0 0 2px #fff0c8,0 0 18px #ff5a3a,inset 0 0 14px #ff5a3a;animation:k74w 2s ease-out infinite}
.k74w i+i{animation-delay:1s}
@keyframes k74w{from{transform:scale(.15);opacity:1}60%{opacity:.85}to{transform:scale(1.25);opacity:0}}
.k74n{pointer-events:auto;cursor:pointer;width:0;height:0;-webkit-tap-highlight-color:transparent}
.k74n>span{position:absolute;left:-46px;top:-112px;width:92px;height:112px;transform-origin:50% 100%;transition:transform .35s cubic-bezier(.2,1.5,.4,1),opacity .25s;transform:scale(0);opacity:0}
.k74n.on>span{transform:none;opacity:1}
.k74n>span::after{content:"";position:absolute;left:36px;top:86px;border:10px solid transparent;border-top:22px solid #ffd772;border-bottom:0}
.k74n img,.k74n b{position:absolute;left:0;top:0;width:92px;height:92px;box-sizing:border-box;border-radius:50%;border:4px solid #ffd772;background:#2a2017;object-fit:cover;box-shadow:0 4px 14px #000b,0 0 0 2px #1a120a}
.k74n em{position:absolute;left:28px;top:62px;width:36px;height:36px;box-sizing:border-box;padding:5px;border-radius:50%;background:#b8301b;border:2px solid #ffe7a8;box-shadow:0 2px 6px #000a;z-index:1;animation:k74b 1.6s ease-in-out infinite}
@keyframes k74b{50%{transform:scale(1.16)}}
.k74n:hover img{filter:brightness(1.14)}.k74n:active>span{transform:scale(.95)}
#screen .k74n:focus-visible{outline:none!important;box-shadow:none!important}.k74n:focus-visible img{outline:3px solid #ffe7a8;outline-offset:3px}
.k74r span{position:absolute;left:-38px;top:-38px;width:76px;height:76px;box-sizing:border-box;padding:13px;border-radius:50%;border:4px solid;transition:transform .5s,opacity .3s;animation:k74s .45s cubic-bezier(.2,1.4,.4,1) both}
.k74r.win span{background:radial-gradient(#ffe9a6,#d29a26);border-color:#fff3c4;box-shadow:0 0 26px #ffcf5acc,0 3px 10px #000a}
.k74r.lose span{background:radial-gradient(#6b2a20,#2c1210);border-color:#b8432f;box-shadow:0 3px 10px #000a}
.k74r.past span{animation:none;transform:scale(.45)}
@keyframes k74s{from{transform:scale(2.4);opacity:0}}
body.rm .k74l *{animation:none!important;transition:none!important}
body.rm .k74w i+i{display:none}
@media (prefers-reduced-motion:reduce){.k74l *{animation:none!important;transition:none!important}.k74w i+i{display:none}}
@media (min-height:700px){.k74n.on>span{transform:scale(1.25)}}
@media (max-height:500px){.k74n>span{transform:scale(0)}.k74n.on>span{transform:scale(.86)}}
`;
// h：japan.js の地図（mapEl・view・W・H・still・dirty）。o：{ next:{id,name,img}, last:{id,name,won}, done:[id], go }
export function placeMarks(h, o) {
  if (!document.getElementById('k74-css')) { const st = document.createElement('style'); st.id = 'k74-css'; st.textContent = CSS; document.head.appendChild(st); }
  const zoom = (s) => s * Math.max(1, Math.min(1.45, Math.pow(h.W() / 874, 0.6)));   // 広い画面は、その分だけ寄る
  const layer = document.createElement('div'); layer.className = 'k74l'; h.mapEl.appendChild(layer);
  const marks = [], add = (el, xy) => { layer.appendChild(el); marks.push([el, xy]); return el; };
  const N = o.next && placeXY(o.next.id), L = o.last && placeXY(o.last.id), same = N && L && o.next.id === o.last.id;
  for (const id of new Set(o.done || [])) { const p = placeXY(id); if (!p || id === o.next?.id || id === o.last?.id) continue; const e = document.createElement('div'); e.className = 'k74d'; e.innerHTML = `<i>${SWORDS}</i>`; add(e, p); }
  let wave = null, res = null, btn = null, gone = false;
  const go = () => { if (gone) return; gone = true; o.go(); };
  if (N) wave = add(Object.assign(document.createElement('div'), { className: 'k74w', innerHTML: '<i></i><i></i>', hidden: true }), N);
  if (L) { res = document.createElement('div'); res.className = `k74r ${o.last.won ? 'win' : 'lose'}`; res.setAttribute('role', 'img'); res.setAttribute('aria-label', `${o.last.name}・${o.last.won ? '勝ち' : '負け'}`); res.innerHTML = `<span>${o.last.won ? FLAG : FALLEN}</span>`; add(res, L); }
  if (N) {
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'k74n'; btn.setAttribute('aria-label', isEn() ? `Go to battle: ${tr(o.next.name)}` : `${o.next.name}へ出陣する`);
    btn.innerHTML = `<span><img src="${o.next.img}" alt="" decoding="async"><em>${SWORDS}</em></span>`; btn.onclick = go; add(btn, N);
    btn.querySelector('img').onerror = (e) => { e.target.replaceWith(document.createElement('b')); };
  } else if (res) { res.style.pointerEvents = 'auto'; res.style.cursor = 'pointer'; res.onclick = go; }
  // カメラ：初めは引いた地図から（戦の後は終えた戦から）次の戦へ寄る。触ったら止めて本人に任せる
  const end = N || L, view = h.view;
  const look = (x, y, s) => { view.s = s; view.ox = h.W() / 2 - x * s; view.oy = h.H() * (N ? 0.58 : 0.5) - y * s; h.dirty(); };
  let t0 = 0, raf = 0, free = false, ready = false;
  const HOLD = L && N ? 1500 : 350, MOVE = 1500;
  const arrive = () => { if (wave) wave.hidden = false; if (btn) { btn.classList.add('on'); if (!('ontouchstart' in window)) btn.focus({ preventScroll: true }); } if (res && N) { res.classList.add('past'); if (same) res.hidden = true; } };
  const step = (now) => {
    raf = 0; if (free) return;
    const from = L || N, k = Math.max(0, Math.min(1, (now - t0 - HOLD) / MOVE)), e = k * k * (3 - 2 * k), hop = L && N && !same ? Math.min(0.55, Math.hypot(N[0] - L[0], N[1] - L[1]) / 400) : 0;
    const NEAR = zoom(3.4), s0 = L ? NEAR : zoom(1.4);
    look(from[0] + (end[0] - from[0]) * e, from[1] + (end[1] - from[1]) * e, s0 * Math.pow(NEAR / s0, e) * (1 - hop * Math.sin(Math.PI * e)));
    if (k < 1) raf = requestAnimationFrame(step); else arrive();
  };
  // K1858：道のりを先に数で出す（前と同じ道）→ 絵を描いておく → 動かす → 本物の地図に替える
  const NF = 45, WAIT = 4000; let run = null;
  const finish = (stop) => { const r = run; if (!r) return; run = null; for (const a of r.an) { a.onfinish = null; a.cancel(); } for (const c of r.cs) { c.remove(); c.width = 0; }
    if (stop) { const q = r.path && r.t ? r.path[Math.round(Math.max(0, Math.min(1, (performance.now() - r.t) / MOVE)) * NF)] : r.path?.[0]; if (q) { view.s = q.s; view.ox = q.x; view.oy = q.y; } } else { const q = r.path[NF]; view.s = q.s; view.ox = q.x; view.oy = q.y; arrive(); }
    h.dirty(); };
  const glide = async () => {
    const me = run = { cs: [], an: [], path: [], t: 0 }, F = h.flat(), alive = () => run === me && layer.isConnected, t0 = performance.now(), until = t0 + WAIT;
    const from = L || N, W = h.W(), H = h.H(), NEAR = zoom(3.4), s0 = L ? NEAR : zoom(1.4), hop = L && N && !same ? Math.min(0.55, Math.hypot(N[0] - L[0], N[1] - L[1]) / 400) : 0;
    for (let i = 0; i <= NF; i++) { const k = i / NF, e = k * k * (3 - 2 * k); look(from[0] + (end[0] - from[0]) * e, from[1] + (end[1] - from[1]) * e, s0 * Math.pow(NEAR / s0, e) * (1 - hop * Math.sin(Math.PI * e))); F.clamp(); me.path.push({ s: view.s, x: view.ox, y: view.oy }); }
    const P = me.path, at = (q) => { view.s = q.s; view.ox = q.x; view.oy = q.y; }, dpr = Math.min(2, window.devicePixelRatio || 1); at(P[0]);
    const pic = async (x0, y0, x1, y1, s, d) => { const w = Math.ceil((x1 - x0) * s), hh = Math.ceil((y1 - y0) * s), k = Math.min(1, Math.sqrt(9e6 / (w * hh * d * d))), c = await F.picture(x0, y0, s, w, hh, d * k, until, alive); if (!c) return null;
      c.setAttribute('aria-hidden', 'true'); c.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${hh}px;z-index:2;pointer-events:none;transform-origin:0 0;will-change:transform,opacity;transform:translate(${P[0].x + x0 * P[0].s}px,${P[0].y + y0 * P[0].s}px) scale(${P[0].s / s})`;
      h.mapEl.insertBefore(c, layer); me.cs.push(c); return { c, x0, y0, s }; };
    const box = (q, m = 0) => [-q.x / q.s - W / q.s * m, -q.y / q.s - H / q.s * m, (W - q.x) / q.s + W / q.s * m, (H - q.y) / q.s + H / q.s * m];
    // 引いた絵＝道のりの全部が入る広さで、一番引いた時の細かさ
    let lo = P[0]; const U = box(P[0]); for (const q of P) { if (q.s < lo.s) lo = q; const b = box(q); for (const i of [0, 1]) { U[i] = Math.min(U[i], b[i]); U[i + 2] = Math.max(U[i + 2], b[i + 2]); } }
    const far = await pic(...U, lo.s, dpr); if (!far) return;
    draws();
    const old = hop ? await pic(...box(P[0]), P[0].s, dpr) : null; if (hop && !old) return;
    const near = await pic(...box(P[NF], 0.08), P[NF].s, dpr); if (!near) return; near.c.style.opacity = '0';
    at(P[NF]); F.draw(); at(P[0]);   // 着いた時の本物の地図も、下に描いておく
    await new Promise((ok) => setTimeout(ok, Math.max(60, HOLD - (performance.now() - t0)))); if (!alive()) return;
    const opt = { duration: MOVE, easing: 'linear', fill: 'both' };
    for (const p of [far, old, near]) if (p) me.an.push(p.c.animate(P.map((q) => ({ transform: `translate(${q.x + p.x0 * q.s}px,${q.y + p.y0 * q.s}px) scale(${q.s / p.s})` })), opt));
    me.an.push(near.c.animate([{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.84 }, { opacity: 1 }], opt));
    if (old) me.an.push(old.c.animate([{ opacity: 1 }, { opacity: 0, offset: 0.3 }, { opacity: 0 }], opt));
    for (const [el, p] of marks) me.an.push(el.animate(P.map((q) => ({ transform: `translate3d(${q.x + p[0] * q.s}px,${q.y + p[1] * q.s}px,0)` })), opt));
    me.t = performance.now(); me.an[0].onfinish = () => { if (alive()) finish(false); };
  };
  const draws = () => { for (const [el, p] of marks) el.style.transform = `translate3d(${(view.ox + p[0] * view.s).toFixed(1)}px,${(view.oy + p[1] * view.s).toFixed(1)}px,0)`; layer.style.visibility = ready ? '' : 'hidden'; };
  return {
    moving: () => !!run,
    start() { if (ready) return; ready = true; if (h.still()) { look(end[0], end[1], zoom(3.4)); arrive(); return; }
      if (K1858 && layer.animate && h.flat?.()?.picture) { glide().catch(() => { if (run) finish(false); }); return; }
      t0 = performance.now(); step(t0); },
    touch() { if (free || !ready) return; free = true; finish(true); cancelAnimationFrame(raf); arrive(); },
    resize() { if (run) finish(false); if (ready && !free && !raf) look(end[0], end[1], zoom(3.4)); },
    draw: draws,
    go, dispose() { gone = true; free = true; const r = run; run = null; if (r) for (const c of r.cs) { c.remove(); c.width = 0; } cancelAnimationFrame(raf); layer.remove(); },
  };
}
