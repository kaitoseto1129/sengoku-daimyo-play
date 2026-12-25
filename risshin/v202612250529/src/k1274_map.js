// K1274・K1291（kaito 12/21「日本地図を用いて、実際にリアルな地図の中から選べるように。どこで行われたものなのか示し、全て地図に落とし込む。
//   戦いの映像やステージのドローンで撮ったようなシーン。プルダウンで徳川・毛利・島津など地図の部分を変えられるように」）
//   戦を選ぶ画面（hub.js pickScreen）の上に、日本地図の選び場を重ねる。点を押すと右の札にその戦の絵（ゆっくり流れる空撮のような動き）・年・場所・両軍。
//   ［この戦を選ぶ］は今の札を押したのと同じ（錠・買う・支度の流れは今のまま）。［一覧］で今の並びへ。?k1274=0 で前（地図を出さない）
import { PROVINCES } from './japan_data.js';
import { SPOTS, point, provinceShapes } from './campaign_map.js';
import { GRID } from './japan_data.js';
const K1303 = !/[?&]k1303=0/.test(location.search);
import { sfx } from './audio.js';
// 12/24 F61 ?f61hit=1（既定は切・日英とも・画は一画素も変えない）：丸（.k74-dot）の当たりを「いちばん近い丸の 44×44」に。
//   丸の見た目は 34〜42px だが ::after（inset -6px）で 46px 前後の当たりは既にある。足りないのは ①隣の丸と当たりが重なる所（大きい選び中の丸 z-index:2 が
//   隣の近い丸の点を取る）②丸の間の隙間（canvas に落ちる）。押された点（clientX/Y）からいちばん近い丸（中心が 22px 以内）を選び、その丸へ渡す。
const F61HIT = typeof location !== 'undefined' && /[?&]f61hit=1/.test(location.search);
function f61HitBind(root) {
  if (!F61HIT || root.__f61hit) return; root.__f61hit = true;
  let busy = false;
  root.addEventListener('click', (e) => {
    if (busy) return;
    const tg = e.target;
    const t = tg && tg.closest ? tg.closest('.k74-dot') : null;
    if (!t && !(tg && (tg.tagName === 'CANVAS' || tg.classList.contains('k74-dots') || tg.classList.contains('k74-map')))) return;   // 脇の釦（戻る・一覧・選ぶ）は取らない
    let near = null, nd = 1e9;
    for (const b of root.querySelectorAll('.k74-dot')) {
      const q = b.getBoundingClientRect(); const dx = e.clientX - (q.left + q.width / 2), dy = e.clientY - (q.top + q.height / 2); const d = Math.hypot(dx, dy);
      if (d < nd) { nd = d; near = { b, dx, dy }; }
    }
    if (!near || Math.abs(near.dx) > 22 || Math.abs(near.dy) > 22) return;   // 44×44 の外はそのまま
    if (t === near.b) return;
    e.stopImmediatePropagation(); e.preventDefault();
    busy = true; try { near.b.click(); } finally { busy = false; }
  }, true);
}
// K1426 追記（kaito 12/24「寄ると鮮明に街や海が見えるように、信長の野望を参考に」）：下絵を実の標高の立体の地に（src/k1426_bmap.js）。指や輪で寄れて、寄せ切るとその場所の景色へ降りる。
//   ?try=1 の端末だけ・?k1426=0 で前。素材が読めない時は前の平らな地図のまま
const K1426 = typeof window !== 'undefined' && !!window.__k71off && !window.__k71off('k1426');

// K1387（kaito 12/23「二枚目みたいにリアルにしてほしい、実際に上から見下ろしている感じで」）：平たい緑の国の形をやめ、実の標高から焼いた
//   起伏の絵（assets/map3d/relief_ll.webp・tools は scratch の mk.py と同じ式：relief.webp を緯経度へ並べ直し、田畑・森・岩・雪の色と北西の光の陰）を海岸の形で切り抜いて貼る。
//   海は深い青、浅い所は明るく。?k1387=0 で前
const K1403 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1403') : /[?&]k1403=0/.test(location.search));
const K1387 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1387') : /[?&]k1387=0/.test(location.search));
let RIMG = null; const RIMG_P = K1387 && typeof Image !== 'undefined' ? new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { RIMG = im; res(im); }; im.onerror = () => res(null); im.src = new URL('../assets/map3d/relief_ll.webp', import.meta.url).href; }) : Promise.resolve(null);
export const K1274 = typeof location === 'undefined' || !/[?&]k1274=0/.test(location.search);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 場所の字に国の名が無い戦（豊臣・徳川の編ほか）
const KUNI = {
  t01_yamazaki: '山城', t02_shizugatake: '近江', t05_ichinomiya: '阿波', t06_hetsugi: '豊後', t07_ganjaku: '豊前', t09_yamanaka: '伊豆', t11_hachioji: '武蔵',
  k01_fushimi: '山城', k03_gifu: '美濃', k04_kuisegawa: '美濃', k05_ueda: '信濃', k06_sekigahara: '美濃', k08_osaka_kizu: '摂津', k09_imafuku: '摂津',
  k10_shigino: '摂津', k11_sanadamaru: '摂津', k13_domyoji: '河内', k14_yao_wakae: '河内', k15_tennoji_okayama: '摂津', k16_secret: '山城', x15_sanada: '摂津',
  e15_hasedo: '羽前', u15_hasedo: '羽前',
};
function spotOf(b) {
  if (SPOTS[b.id]) return SPOTS[b.id];
  const pl = String(b.place || ''), k = KUNI[b.id];
  const p = (k && PROVINCES.find((q) => q.name === k)) || PROVINCES.find((q) => pl.startsWith(q.name)) || PROVINCES.find((q) => pl.includes(q.name))
    || (/出羽/.test(pl) && PROVINCES.find((q) => q.name === '羽前')) || (/京/.test(pl) && PROVINCES.find((q) => q.name === '山城')) || (/大坂/.test(pl) && PROVINCES.find((q) => q.name === '摂津'));
  return p ? [p.c, p.r] : null;
}
const CSS = `<style id="k1274-css">
.k74{position:fixed;inset:0;z-index:60;background:#0b1114;color:#efe6d2;display:flex;font:15px/1.45 "Noto Serif JP","Hiragino Mincho ProN",serif}
.k74 *{box-sizing:border-box}.k74 button,.k74 select{font:inherit;color:inherit;min-height:44px;cursor:pointer}
.k74-map{position:relative;flex:1;min-width:0;overflow:hidden;touch-action:none}
.k74-map canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.k74-top{position:absolute;top:max(8px,env(safe-area-inset-top));left:max(8px,env(safe-area-inset-left));right:8px;display:flex;gap:8px;align-items:center;pointer-events:none}
.k74-top>*{pointer-events:auto}
.k74-top .k74-back{width:44px;border-radius:50%;border:2px solid #f4efe3;background:#0d1420;font-size:18px;padding:0}
.k74-top select{background:#141a1ecc;border:1px solid #c9a95a;border-radius:4px;padding:0 10px;font-size:16px;max-width:52vw}
.k74-top .k74-list{margin-left:auto;background:#141a1ecc;border:1px solid #8a7350;border-radius:4px;padding:0 14px}
.k74-dot{position:absolute;transform:translate(-50%,-50%);width:34px;height:34px;min-height:34px!important;border-radius:50%;border:2px solid #f4efe3;background:#8a1f17;color:#fff;font-size:13px;font-weight:700;display:grid;place-items:center;padding:0;box-shadow:0 2px 6px #000c}
.k74-dot::after{content:"";position:absolute;inset:-6px;border-radius:50%}
.k74-dot.done{background:#a57b25}.k74-dot.lock{background:#4a4a4a;color:#bbb;border-color:#999}
.k74-dot.on{width:42px;height:42px;background:#d23a28;border-color:#fff3ba;z-index:2;box-shadow:0 0 0 4px #fff3ba55,0 2px 8px #000}
.k74-dot.next:not(.on){animation:k74p 1.6s ease-in-out infinite}
@keyframes k74p{50%{box-shadow:0 0 0 7px #fff3ba44,0 2px 6px #000c}}
body.rm .k74-dot.next{animation:none}
.k74-side{flex:none;width:min(320px,40vw);background:linear-gradient(#1a1510,#0d0b08);border-left:1px solid #5a4a32;display:flex;flex-direction:column;padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) 10px;gap:6px;overflow-y:auto}
.k74-art{position:relative;aspect-ratio:16/9;overflow:hidden;border:1px solid #8a7350;flex:none;background:#000}
.k74-art img{position:absolute;inset:-6%;width:112%;height:112%;object-fit:cover;animation:k74d 14s ease-in-out infinite alternate}
@keyframes k74d{from{transform:scale(1) translate(-3%,2%)}to{transform:scale(1.14) translate(3%,-2%)}}
body.rm .k74-art img{animation:none}
.k74-art .k74-lk{position:absolute;inset:0;display:grid;place-items:center;background:#0008;font-size:30px}
.k74-nm{font-size:19px;font-weight:700;margin:2px 0 0;color:#f4efe3}
.k74-sub{font-size:13.5px;color:#cbbd9c}
.k74-h{color:#e6dcc3;font-size:13.5px;line-height:1.5;display:-webkit-box;-webkit-line-clamp:5;-webkit-box-orient:vertical;overflow:hidden}
.k74-go{margin-top:auto;min-height:52px!important;background:#8a1f17;border:1px solid #e8c77a;border-radius:4px;font-size:17px;font-weight:700;flex:none}
.k74-go[aria-disabled=true]{background:#3a3a3a;border-color:#777}
@media (max-height:430px){.k74-side{width:min(270px,38vw)}.k74-nm{font-size:17px}}
.k74.k1423 .k74-dot{width:30px;height:30px;min-height:30px!important;border:0;border-radius:0;background:none;box-shadow:none;animation:none;color:#f3d68a;filter:drop-shadow(0 1px 2px #000) drop-shadow(0 0 3px #000c)}
.k74.k1423 .k74-dot svg{width:100%;height:100%;display:block}
.k74.k1423 .k74-dot::after{inset:-8px;border-radius:0}
.k74.k1423 .k74-dot.done{color:#c9a24a;opacity:.85}.k74.k1423 .k74-dot.lock{color:#9a948a;opacity:.7}
.k74.k1423 .k74-dot.on{width:42px;height:42px;color:#fff3b0;filter:drop-shadow(0 0 6px #f3d68a) drop-shadow(0 1px 2px #000)}
.k74.k1423 .k74-dot.next:not(.on){animation:k1423p 1.6s ease-in-out infinite}
/* テスターA の A20（12/25）：剣の印が 30px で、京の周りは重なって指で選べなかった。44px・間 46px（?try=1・?k1444a20=0 で前） */
.k74.k1423.k1444a20 .k74-dot{width:44px;height:44px;min-height:44px!important;padding:6px}
.k74.k1423.k1444a20 .k74-dot::after{inset:-1px}
.k74.k1423.k1444a20 .k74-dot.on{width:50px;height:50px;padding:4px}
@keyframes k1423p{50%{transform:translate(-50%,-50%) scale(1.18)}}
body.rm .k74.k1423 .k74-dot.next{animation:none}
</style>`;
// K1423（kaito 12/24「地図上の赤い丸は無くしてほしい」）：戦の印を赤い番号の丸から、丸の無い金の交えた刀の印へ。選んだ戦は大きく光る。?k1423=0 で前
const K1423 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1423') : /[?&]k1423=0/.test(location.search));
const SWORDS = '<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M6 6 L23 23" stroke-width="3"/><path d="M26 6 L9 23" stroke-width="3"/><path d="M20 26 L26 20" stroke-width="3.4"/><path d="M6 20 L12 26" stroke-width="3.4"/><path d="M24 24 L28 28 M8 24 L4 28" stroke-width="3"/></g></svg>';
const A20 = typeof location !== 'undefined' && !(globalThis.__k71off ? globalThis.__k71off('k1444a20') : true), GAP = A20 ? 46 : 40;
// rows：hub の pickRows の並び。chapters：[{name,from,to}]。pick(r)：その札を押したのと同じ
let ALL = null;
export function openBattleMap({ rows, chapters, recommended, onPick, onList, onBack, detail, mount = document.body, VS = () => '', thumb, nameOf, yearOf }) {
  if (!document.getElementById('k1274-css')) document.head.insertAdjacentHTML('beforeend', CSS);
  const chs = chapters.filter((c) => c.name && rows.slice(c.from, c.to).some((r) => spotOf(r.b)));
  let ch = Math.max(0, chs.findIndex((c) => recommended && recommended.k >= c.from && recommended.k < c.to));
  const el = document.createElement('div');
  el.className = (K1423 ? 'k74 k1423' : 'k74') + (A20 ? ' k1444a20' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '日本地図で戦を選ぶ');
  el.innerHTML = `<div class="k74-map"><canvas></canvas><div class="k74-dots"></div><div class="k74-top"><button type="button" class="k74-back" aria-label="ホームへ戻る">←</button><select aria-label="編を選ぶ">${chs.map((c, i) => `<option value="${i}">${esc(c.name)}</option>`).join('')}</select><button type="button" class="k74-list">一覧</button></div></div><aside class="k74-side"></aside>`;
  mount.appendChild(el);
  f61HitBind(el);
  const cv = el.querySelector('canvas'), dots = el.querySelector('.k74-dots'), side = el.querySelector('.k74-side'), sel = el.querySelector('select');
  sel.value = String(ch);
  let cur = null, view = null;
  let bm = null, wait3 = K1426, gone = false, off = null, lastD = 0;
  const close = () => { gone = true; el.remove(); window.removeEventListener('resize', draw); bm?.dispose(); bm = null; };
  el.querySelector('.k74-back').onclick = () => { close(); onBack?.(); };
  el.querySelector('.k74-list').onclick = () => { sfx('ui'); close(); onList?.(); };
  sel.onchange = () => { ch = +sel.value; sfx('ui'); cur = null; draw(); };
  // その編の戦の位置（同じ国に重なる点は小さな輪に並べる）
  const placed = () => {
    const c = chs[ch]; const out = []; const byKey = new Map();
    for (const r of rows.slice(c.from, c.to)) {
      const s = spotOf(r.b); if (!s) continue;
      const key = Math.round(s[0] / 4) + ',' + Math.round(s[1] / 4);
      const n = byKey.get(key) || 0; byKey.set(key, n + 1);
      out.push({ r, s, n, key });
    }
    for (const o of out) { const tot = byKey.get(o.key); if (tot > 1) { const a = o.n / tot * Math.PI * 2; o.off = [Math.cos(a), Math.sin(a)]; } }
    return out;
  };
  // 立体の地図：札の位置を描くたびに当て直し、国の名と札の元の点を上の一枚（cv）に描く
  let P3 = [];
  function pins3(fit) {
    P3 = placed().map((o) => { const ll = BLL[o.r.b.id]; let x, z; if (ll) [x, z] = bm.at(...ll); else { const [px, py] = point(...o.s); [x, z] = bm.at(px / .8, -py); } return { ...o, x, z }; });
    off = null; dots.innerHTML = P3.map((o, i) => { const st = o.r.won ? 'done' : (o.r.state === 'lock' || o.r.pay) ? 'lock' : 'next'; return `<button type="button" class="k74-dot ${st}" data-i="${i}" aria-label="${esc(nameOf(o.r.b))}">${K1423 ? SWORDS : o.r.won ? '✓' : st === 'lock' ? '🔒' : (o.r.n ?? i) + 1}</button>`; }).join('');
    for (const [i, b] of [...dots.children].entries()) { P3[i].el = b; b.onclick = () => { sfx('ui'); const o = P3[i]; if (cur === o.r) bm.fly(o.x, o.z, 2.2); else { cur = o.r; mark3(); } }; }   // 選んだ戦をもう一度押すと、そこへ寄る
    if (!cur || !P3.some((o) => o.r === cur)) cur = (P3.find((o) => o.r === recommended) || P3.find((o) => o.r.state === 'next' && !o.r.won) || P3[0])?.r || null;
    if (fit) bm.fit(P3.map((o) => [o.x, o.z]), fit === 2); mark3(); bm.redraw();
  }
  function mark3() { for (const o of P3) o.el.classList.toggle('on', o.r === cur); drawSide(); bm.redraw(); }
  function frame3(project, { d }) {
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1), ctx = cv.getContext('2d'); if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); off = null; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const Q = P3.map((o) => { const [X0, Y0, ok] = project(o.x, o.z); return { X0, Y0, on: ok && X0 > -30 && X0 < W + 30 && Y0 > -30 && Y0 < H + 30 }; });
    // 重なる札を離す：寄り具合が変わった時だけ数え直す（動かしている間は同じ離し方で付いて来る）
    if (!off || Math.abs(Math.log(d / lastD)) > 0.04) {
      lastD = d; const V = Q.map((q, i) => ({ X: q.X0 + Math.cos(i * 2.4) * 2, Y: q.Y0 + Math.sin(i * 2.4) * 2, on: q.on }));
      for (let it = 0; it < 80; it++) { let hit = false; for (let i = 0; i < V.length; i++) if (V[i].on) for (let j = i + 1; j < V.length; j++) if (V[j].on) { const A = V[i], B = V[j], dx = B.X - A.X, dy = B.Y - A.Y, q = Math.hypot(dx, dy) || .01; if (q < GAP) { const m = (GAP - q) / 2 / q; A.X -= dx * m; A.Y -= dy * m; B.X += dx * m; B.Y += dy * m; hit = true; } } if (!hit) break; }
      off = V.map((v, i) => [v.X - Q[i].X0, v.Y - Q[i].Y0]);
    }
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; const fs = clampN(13 + (12 - d) * 0.5, 13, 18); ctx.font = `600 ${fs}px "Noto Serif JP","Hiragino Mincho ProN",serif`;
    const under = (X, Y) => Y < 66 && (X < 215 || X > W - 100);   // 上の釦の下には、名も剣の印も出さない（地図を引けば出る）
    for (const [i, q] of Q.entries()) { q.X = q.X0 + off[i][0]; q.Y = q.Y0 + off[i][1]; if (q.on && q.X0 > -4 && q.X0 < W + 4 && q.Y0 > 0 && q.Y0 < H + 4) { q.X = clampN(q.X, 20, W - 20); q.Y = clampN(q.Y, 20, H - 14); }   // 場所が見えている戦の印は、端で切らない
      if (under(q.X, q.Y - 6)) q.on = false; if (P3[i].el.hidden === q.on) P3[i].el.hidden = !q.on; if (q.on) { P3[i].el.style.left = q.X.toFixed(1) + 'px'; P3[i].el.style.top = q.Y.toFixed(1) + 'px'; } }
    const box = []; for (const n of bm.names) {   // 国の名：大きい国から、重ならない物だけ
      if (n.a * 32 < d * d * 2) continue; const [X, Y, ok] = project(n.x, n.z); if (!ok || X < 20 || X > W - 20 || Y < 14 || Y > H - 8 || under(X, Y)) continue; const nm = (globalThis.__f83ProvEn && globalThis.__f83ProvEn[n.n]) || n.n, w = ctx.measureText(nm).width / 2 + 6;
      if (box.some((b) => Math.abs(b[0] - X) < b[2] + w && Math.abs(b[1] - Y) < fs + 4) || Q.some((q) => q.on && Math.abs(q.X - X) < w + 14 && Math.abs(q.Y - Y + 5) < 24)) continue;
      box.push([X, Y, w]); ctx.strokeStyle = '#0a1410b0'; ctx.lineWidth = 3.5; ctx.strokeText(nm, X, Y); ctx.fillStyle = '#f4ecd6'; ctx.fillText(nm, X, Y);
    }
    if (d < 5.5) { ctx.font = `600 ${d < 3 ? 14 : 13}px "Noto Serif JP","Hiragino Mincho ProN",serif`; for (const c of bm.castles) {   // 寄った時だけ、城の名
      if (c.kind < 1 || (d > 3.6 && c.kind < 2)) continue; const [X, Y0, ok] = project(c.x, c.z), Y = Y0 - 30 - (4 - Math.min(4, d)) * 8; if (!ok || X < 20 || X > W - 20 || Y < 16 || Y > H - 8 || under(X, Y)) continue; const w = ctx.measureText(c.name).width / 2 + 5;
      if (box.some((b) => Math.abs(b[0] - X) < b[2] + w && Math.abs(b[1] - Y) < 20) || Q.some((q) => q.on && Math.abs(q.X - X) < w + 14 && Math.abs(q.Y - Y + 5) < 22)) continue; box.push([X, Y, w]); ctx.fillStyle = '#14100ab8'; ctx.fillRect(X - w, Y - 15, w * 2, 20); ctx.fillStyle = '#f3dca4'; ctx.fillText(c.name, X, Y); } }
    ctx.strokeStyle = '#f4efe3cc'; ctx.lineWidth = 1.2; ctx.fillStyle = '#f4efe3';
    for (const q of Q) if (q.on) { if (Math.hypot(q.X - q.X0, q.Y - q.Y0) > 6) { ctx.beginPath(); ctx.moveTo(q.X0, q.Y0); ctx.lineTo(q.X, q.Y); ctx.stroke(); } ctx.beginPath(); ctx.arc(q.X0, q.Y0, 2.5, 0, Math.PI * 2); ctx.fill(); }
  }
  // 寄せ切った所の景色へ降りる（天下の地図と同じ作り）
  async function descend3(lon, lat, back) {
    bm.pause(true); const done = () => { if (gone || !bm) return; bm.pause(false); back(); };
    try {
      const [m, { MAP_SCENARIOS }, A] = await Promise.all([import('./k1426_land.js'), import('./japan_data.js'), import('./k1306_anchor.js')]); if (gone) return;
      const cs = (MAP_SCENARIOS.hoi || Object.values(MAP_SCENARIOS)[0]).castles, all = cs.map((c) => { const [lo, la] = A.castleLatLon(c, cs); return { name: c.name, lon: lo, lat: la, kind: c.hq ? 'hq' : c.type === 'toride' ? 'fort' : 'castle' }; });
      const far = (p) => Math.hypot((p.lon - lon) * .82, p.lat - lat), pts = all.filter((p) => far(p) < 0.4), nc = pts.slice().sort((a, b) => far(a) - far(b))[0], [tx, tz] = bm.at(lon, lat);
      const near = P3.map((o) => [Math.hypot(o.x - tx, o.z - tz), o]).sort((a, b) => a[0] - b[0])[0], nb = near && near[0] < 0.35 ? near[1].r.b : null, pv = bm.names.slice().sort((a, b) => Math.hypot(a.x - tx, a.z - tz) - Math.hypot(b.x - tx, b.z - tz))[0];
      if (nc && far(nc) < 0.05) { lon = nc.lon; lat = nc.lat; }
      m.landOpen({ lon, lat, name: nb ? nameOf(nb) : pv?.n || '', sub: nc ? nc.name + 'のあたり' : '', points: pts, onClose: done, onFail: done });
    } catch (e) { console.warn(e); done(); }
  }
  function open3() {
    Promise.all([import('./k1426_bmap.js'), import('./k1426_spots.js')]).then(async ([m, sp]) => {
      if (gone) return; BLL = sp.BATTLE_LL; const v = await m.mapView({ host: el.querySelector('.k74-map'), mobile: matchMedia('(pointer:coarse)').matches, onFrame: (p, s) => { if (bm) frame3(p, s); }, onDescend: descend3 });
      if (gone) { v.dispose(); return; } bm = v; window.__k74 = { bm, get P3() { return P3; } }; cv.style.pointerEvents = 'none'; wait3 = false; pins3(2); P3.ch = ch;
    }).catch((e) => { console.warn('K1426 の地図が開けない → 前の地図', e); bm = null; wait3 = false; el.querySelector('.k74-gl')?.remove(); if (!gone) draw(); });
  }
  let BLL = {}; const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
  function draw() {
    if (bm) { bm.size(); if (!P3.length || P3.ch !== ch) { pins3(1); P3.ch = ch; } return; }
    if (wait3) return;
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.max(1, W * dpr); cv.height = Math.max(1, H * dpr);
    const ctx = cv.getContext('2d');
    const P = placed();
    // 点が全部入る範囲（狭すぎれば広げる）
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const o of P) { const [x, y] = point(...o.s); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (!P.length) { x0 = 128 * .8; x1 = 142 * .8; y0 = -41; y1 = -31; }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    let sw = Math.max(x1 - x0, 1.6) * 1.35, sh = Math.max(y1 - y0, 1.2) * 1.35;
    const sc = Math.min(W / sw, H / sh);
    view = { sc, cx, cy, W, H };
    const tx = (x) => (x - cx) * sc + W / 2, ty = (y) => (y - cy) * sc + H / 2;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .7);
    if (K1387 && RIMG && K1403) { g.addColorStop(0, '#0f3d66'); g.addColorStop(.6, '#0b2a4a'); g.addColorStop(1, '#05121f'); } else if (K1387 && RIMG) { g.addColorStop(0, '#1d4a72'); g.addColorStop(.6, '#143656'); g.addColorStop(1, '#0a1a2c'); } else { g.addColorStop(0, '#16232a'); g.addColorStop(1, '#0a1013'); } ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 国の形（緯経度の当てはめ）。国の境を細い線で
    const shapes = provinceShapes();
    if (!ALL) { ALL = new Path2D(); for (const p of shapes) ALL.addPath(p); }
    // K1303：升目の角が出ないよう、海岸を丸い線で描く（パソコンの大きな画面でも升目の角と横筋が出ない）
    const cell = Math.abs(point(GRID.step, 0)[0] - point(0, 0)[0]) * sc;
    if (K1303 && cell > 3) {
      // 升目一つを 1px に塗り → 4 倍になめらかに広げてぼかし → 半分の濃さで切って、海岸を丸い線にする
      const k = 1 / cell, ow = Math.ceil(W * k) + 4, oh = Math.ceil(H * k) + 4;
      const oc = document.createElement('canvas'); oc.width = ow; oc.height = oh;
      const ox = oc.getContext('2d'); ox.fillStyle = '#fff';
      ox.setTransform(k * sc, 0, 0, k * sc, ow / 2 - cx * k * sc, oh / 2 - cy * k * sc); ox.fill(ALL);
      const U = 4, uc = document.createElement('canvas'); uc.width = ow * U; uc.height = oh * U;
      const ux = uc.getContext('2d', { willReadFrequently: true }); ux.imageSmoothingEnabled = true; ux.imageSmoothingQuality = 'high';
      ux.filter = 'blur(2.5px)'; ux.drawImage(oc, 0, 0, uc.width, uc.height); ux.filter = 'none';
      const id = ux.getImageData(0, 0, uc.width, uc.height), d = id.data;
      for (let i = 0; i < d.length; i += 4) { const v = Math.max(0, Math.min(1, (d[i + 3] / 255 - .38) / .24)); d[i] = 0x3d; d[i + 1] = 0x4a; d[i + 2] = 0x3c; d[i + 3] = v * 255; }
      ux.putImageData(id, 0, 0);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      if (K1387 && RIMG) {
        const dx = W / 2 - ow / 2 / k, dy = H / 2 - oh / 2 / k, dw = ow / k, dh = oh / k;
        // 浅い海：海岸の周りを明るい青にぼかす
        const sh = document.createElement('canvas'); sh.width = uc.width; sh.height = uc.height; const sg = sh.getContext('2d'); sg.drawImage(uc, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#4f9cc4'; sg.fillRect(0, 0, sh.width, sh.height);
        ctx.save(); ctx.filter = `blur(${Math.max(8, .45 * sc).toFixed(0)}px)`; ctx.globalAlpha = .6; ctx.drawImage(sh, dx, dy, dw, dh); ctx.globalAlpha = .35; ctx.filter = `blur(${Math.max(3, .15 * sc).toFixed(0)}px)`; ctx.drawImage(sh, dx, dy, dw, dh); ctx.restore();
        const o2 = document.createElement('canvas'); o2.width = Math.round(W * dpr); o2.height = Math.round(H * dpr); const g2 = o2.getContext('2d');
        g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.imageSmoothingEnabled = true; g2.imageSmoothingQuality = 'high';
        g2.drawImage(uc, dx, dy, dw, dh); g2.globalCompositeOperation = 'source-in';
        if (K1403) g2.filter = 'contrast(1.35) saturate(0.92) brightness(0.86)';
        g2.drawImage(RIMG, tx(128 * .8), ty(-46), (146 - 128) * .8 * sc, 16 * sc);
        g2.filter = 'none';
        // K1403（kaito 12/23 手本四枚「全部参考にして」）：国の境を、色の違う光る線で描く（陸の内だけ）。山の陰は濃く、海は深い青に
        if (K1403) {
          // 国ごとに番号の色で塗った下絵から、隣の国と色が違う所だけを境として拾い、国の色で光らせる（升目の線を描かない）
          const bw = Math.round(W / 2), bh = Math.round(H / 2), bc = document.createElement('canvas'); bc.width = bw; bc.height = bh;
          const bx = bc.getContext('2d', { willReadFrequently: true }); bx.imageSmoothingEnabled = false;
          bx.setTransform(sc / 2, 0, 0, sc / 2, bw / 2 - cx * sc / 2, bh / 2 - cy * sc / 2);
          shapes.forEach((p, n) => { bx.fillStyle = `rgb(${(n + 1) & 255},${((n + 1) >> 8) & 255},0)`; bx.fill(p); });
          const src = bx.getImageData(0, 0, bw, bh).data, out = bx.createImageData(bw, bh), od = out.data;
          const COL = [[255, 79, 168], [255, 106, 61], [95, 208, 255], [255, 210, 74], [181, 123, 255], [125, 255, 154]];
          const idAt = (q) => (src[q + 3] === 255 ? src[q] + src[q + 1] * 256 : 0);
          for (let y = 0; y < bh - 2; y++) for (let x = 0; x < bw - 2; x++) {
            const q = (y * bw + x) * 4, a = idAt(q); if (!a) continue;
            const r = idAt(q + 4) || (x < bw - 2 ? idAt(q + 8) : 0), d = idAt(q + bw * 4) || (y < bh - 2 ? idAt(q + bw * 8) : 0);   // 境の目は二つの国の塗りが半ずつ重なって濃さが満ちないので、一つ先も見る
            if ((r && r !== a) || (d && d !== a)) { const c = COL[(Math.min(a, r && r !== a ? r : d) * 7 + 3) % COL.length]; od[q] = c[0]; od[q + 1] = c[1]; od[q + 2] = c[2]; od[q + 3] = 255; }
          }
          bx.setTransform(1, 0, 0, 1, 0, 0); bx.putImageData(out, 0, 0);
          g2.globalCompositeOperation = 'source-atop'; g2.imageSmoothingEnabled = true;
          g2.filter = 'blur(3px)'; g2.globalAlpha = .55; g2.drawImage(bc, 0, 0, W, H);
          g2.filter = 'blur(0.6px)'; g2.globalAlpha = .9; g2.drawImage(bc, 0, 0, W, H);
          g2.filter = 'none'; g2.globalAlpha = 1;
        }
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(o2, 0, 0); ctx.restore();
      } else ctx.drawImage(uc, W / 2 - ow / 2 / k, H / 2 - oh / 2 / k, ow / k, oh / k);
    } else {
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
      // 升目の角が出ないよう、ぼかして塗る（海の縁が丸くなる）
      ctx.filter = `blur(${Math.min(5, Math.max(2, .07 * sc)).toFixed(1)}px)`; ctx.fillStyle = '#3d4a3c'; ctx.fill(ALL); ctx.filter = 'none';
      ctx.restore();
    }
    // 点：本当の位置から、重ならない所まで押し離し（四十 px）、元の所へ細い線を引く
    const Q = P.map((o, i) => { const [x, y] = point(...o.s); const X0 = tx(x), Y0 = ty(y); const a = i * 2.4; return { X0, Y0, X: X0 + Math.cos(a) * 2, Y: Y0 + Math.sin(a) * 2 }; });
    for (let it = 0, IT = K1303 ? 200 : 60; it < IT; it++) for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) {
      const A = Q[i], B = Q[j], dx = B.X - A.X, dy = B.Y - A.Y, d = Math.hypot(dx, dy) || .01;
      if (d < 40) { const m = (40 - d) / 2 / d; A.X -= dx * m; A.Y -= dy * m; B.X += dx * m; B.Y += dy * m; }
      // K1303：画面の端で押し戻した後も離し直す（端の点が重なって番号が隠れない）
      if (K1303 && i === Q.length - 1) for (const q of Q) { q.X = Math.max(22, Math.min(W - 22, q.X)); q.Y = Math.max(q.X < 230 || q.X > W - 140 ? 70 : 24, Math.min(H - 22, q.Y)); }
    }
    for (const q of Q) { q.X = Math.max(22, Math.min(W - 22, q.X)); q.Y = Math.max(K1303 && q.X >= 230 && q.X <= W - 140 ? 24 : 70, Math.min(H - 22, q.Y)); }   // K1303：上の真ん中は釦が無いので上まで使う
    // 国の名（大きい国だけ・字は12px 以上）。K1303：点の下に隠れる名は書かない
    ctx.font = '600 12px "Noto Serif JP",serif'; ctx.fillStyle = '#c9c1a8aa'; ctx.textAlign = 'center';
    if (sc > 60) for (const p of PROVINCES) { const [x, y] = point(p.c, p.r); const X = tx(x), Y = ty(y) + 22; if (X > 0 && X < W && Y > 0 && Y < H && !(K1303 && Q.some((q) => Math.abs(q.X - X) < 34 && Math.abs(q.Y - Y + 4) < 24))) { const nm = (globalThis.__f83ProvEn && globalThis.__f83ProvEn[p.name]) || p.name, hw = globalThis.__f83ProvEn ? ctx.measureText(nm).width / 2 + 4 : 0; ctx.fillText(nm, hw ? Math.max(hw, Math.min(W - hw, X)) : X, Y); } }
    ctx.strokeStyle = '#f4efe3aa'; ctx.lineWidth = 1.2; ctx.fillStyle = '#f4efe3';
    for (const q of Q) { if (Math.hypot(q.X - q.X0, q.Y - q.Y0) > 6) { ctx.beginPath(); ctx.moveTo(q.X0, q.Y0); ctx.lineTo(q.X, q.Y); ctx.stroke(); } ctx.beginPath(); ctx.arc(q.X0, q.Y0, 2.5, 0, Math.PI * 2); ctx.fill(); }
    dots.innerHTML = P.map((o, i) => {
      const X = Q[i].X, Y = Q[i].Y;
      const st = o.r.won ? 'done' : (o.r.state === 'lock' || o.r.pay) ? 'lock' : 'next';
      return `<button type="button" class="k74-dot ${st}${cur === o.r ? ' on' : ''}" data-i="${i}" style="left:${X.toFixed(1)}px;top:${Y.toFixed(1)}px" aria-label="${esc(nameOf(o.r.b))}">${K1423 ? SWORDS : o.r.won ? '✓' : st === 'lock' ? '🔒' : (o.r.n ?? i) + 1}</button>`;
    }).join('');
    dots.querySelectorAll('.k74-dot').forEach((b) => b.onclick = () => { sfx('ui'); cur = P[+b.dataset.i].r; draw(); });
    if (!cur || !P.some((o) => o.r === cur)) cur = (P.find((o) => o.r === recommended) || P.find((o) => o.r.state === 'next' && !o.r.won) || P[0])?.r || null;
    dots.querySelectorAll('.k74-dot').forEach((b) => b.classList.toggle('on', P[+b.dataset.i].r === cur));
    drawSide();
  }
  function drawSide() {
    if (!cur) { side.innerHTML = ''; return; }
    const r = cur, lock = r.state === 'lock' || r.pay;
    side.innerHTML = `<div class="k74-art"><img src="${thumb(r.b.thumb || r.b.id)}" alt="" decoding="async">${lock ? '<span class="k74-lk">🔒</span>' : ''}</div>
      <div class="k74-nm">${esc(nameOf(r.b))}</div><div class="k74-sub">${esc(yearOf(r.b))}${r.b.place ? `　${esc(r.b.place)}` : ''}</div>
      ${r.b.mins ? `<div class="k74-sub">約${esc(r.b.mins)}</div>` : ''}<div class="k74-sub k74-h"></div><button type="button" class="k74-go"${lock ? ' aria-disabled="true"' : ''}>${lock ? '開き方を見る' : 'この戦を選ぶ'}</button>`;
    if (detail) detail(r.b.id).then((d) => { const h = side.querySelector('.k74-h'); if (h && cur === r && d?.h) h.textContent = d.h; }).catch(() => {});
    side.querySelector('.k74-go').onclick = () => { const rr = cur; close(); onPick(rr); };
  }
  window.addEventListener('resize', draw);
  if (K1426) open3(); else requestAnimationFrame(draw);
  if (K1387 && !RIMG) RIMG_P.then((im) => { if (im && el.isConnected) draw(); });
  return close;
}
// K1298（kaito 12/21「出陣までのロードが長い→待ち時間に動画や場所を見せる」）：読み込みの札の絵の隅に、その戦の場所を小さな日本地図で（赤い印）
export function drawPlace(cv, b) {
  const s = spotOf(b); if (!s) return false;
  const W = cv.width, H = cv.height, ctx = cv.getContext('2d');
  const [px, py] = point(...s), span = 11, sc = Math.min(W, H) / span;
  ctx.fillStyle = '#0d1418'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(sc, sc); ctx.translate(-px, -py);
  ctx.filter = `blur(${Math.max(1, .05 * sc).toFixed(1)}px)`; ctx.fillStyle = '#5b6a52';
  if (!ALL) { ALL = new Path2D(); for (const p of provinceShapes()) ALL.addPath(p); } ctx.fill(ALL); ctx.filter = 'none';
  ctx.restore();
  ctx.fillStyle = '#d23a28'; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, W / 60);
  ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#d23a2899'; ctx.beginPath(); ctx.arc(W / 2, H / 2, W / 7, 0, Math.PI * 2); ctx.stroke();
  return true;
}
