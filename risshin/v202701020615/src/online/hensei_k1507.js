// K1507（kaito 12/25「ごちゃごちゃしててわかりにくいからシンプルに、この画面を見て何ができるのか一目でわかるぐらいに」→ 四案から「案A」）：軍団の画面は地図が主役
//   ?try=1 の端末だけ・?k1507=0 で前の画面（hensei_ui.js）。直す前と後の写真は docs/review/k1507/
//   する事は三つだけ：①下の顔から誰を出すか ②地図のどこに置くか ③出陣。Cost は数を出さず、入らない武将を暗くするだけ。変えた度に保存する（［この軍で決める］は無くした）
//   おまかせ・登用・全員を外す・枠と型は右上の［≡］に畳む（枠と型は前の画面を開く）。保存の形は前の画面と同じ（army・slots・defaultFujin）
import { RARITY, bushoOf, costOf, loadOnline, saveOnline, face, root, esc } from './house.js';
import { unitOf, unitIcon } from './unit_type.js';
import { portraits, portraitSrc, portraitIdOf } from './portrait_art.js';
import { terrainOf } from './match_terrain.js';
import { slotLayout, slotOfPos, clampDeploy } from './fujin_ui.js';
import { isEn, tr } from '../i18n.js';
import { K1554, k1554Css, k1554Back } from './k1554_back.js';   // K1554：大きい［＜ 戻る］（?k1554=0 で前）

/** この画面を使うか（使わない時は前の画面） */
// Y24（K1860・aimi 12/30「丸が四つあるだけで何をする所か分からない」）：誰も置いていない時は、札から丸へ置く動きを薄い絵で一度見せる。
//   灰色の［出陣］を押すと、足りない丸が光る。字は足さない。?y24=0 で前
const Y24 = typeof location === 'undefined' || !/[?&]y24=0(&|$)/.test(location.search);
export const k1507 = () => { try { return !!window.__k71off && !window.__k71off('k1507'); } catch (e) { return false; } };

const W2 = (j, e) => (isEn() ? e : j);
const nm = (n) => (isEn() ? tr(n) : n);
const ROLE = ['本陣', '左翼', '右翼', '後詰', '中央', '左中'];
const ROLE_E = ['HQ', 'Left', 'Right', 'Rear', 'Center', 'Mid-left'];
const roleOf = (i) => (isEn() ? ROLE_E[i] : ROLE[i]) || '';

// 色は K1495 の色の元（prototype/iro.css）から。まだ無い頁では同じ値で
// K1916 UI 画面7（aimi 12/31「ui全部今日中に改善して」）：見え方だけ。?k1916u7=0 で前
const U7 = !/[?&]k1916u7=0(&|$)/.test(globalThis.location?.search || '');
// 新・≡・［登用］の札を大きく。パソコンは地図の名前と出陣も大きく
const U7CSS = `.k7 .new{font-size:16px;line-height:24px;padding:0 8px}.k7 .hd .btn.mn{font-size:30px;min-width:56px}.k7 .cd.add .nm{font-size:16px;font-weight:700}
@media (min-width:1100px) and (min-height:600px){.k7 .hd .btn{min-height:56px;font-size:22px}.k7 .pt .nm{font-size:18px;line-height:26px}.k7 .cd .nm{font-size:17px;line-height:22px}.k7 .go{min-height:76px;min-width:220px;font-size:32px}}`;
const CSS = `
.olh.k7{--sumi0:var(--iro-sumi-0,#0c0906);--sumi:var(--iro-sumi,#14120f);--sumi2:var(--iro-sumi-2,#211a13);--sumi4:var(--iro-sumi-4,#43382a);--sumi5:var(--iro-sumi-5,#5f5648);--washi:var(--iro-washi,#ece4d2);--washi2:var(--iro-washi-2,#d4c9b0);--washi3:var(--iro-washi-3,#b9b09c);--kin:var(--iro-kin,#c2a25a);--kin2:var(--iro-kin-2,#e8c77a);--shu:var(--iro-shu,#b83824);--shu4:var(--iro-shu-4,#8e2f1f);--shu2:var(--iro-shu-2,#ea846e);
 padding:0;background:var(--sumi);color:var(--washi);user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
.k7 *{box-sizing:border-box}
.k7 button{border:0;background:none;padding:0}
.k7 button:focus-visible{outline:3px solid var(--kin2);outline-offset:2px}
.k7 .btn{min-height:48px;min-width:48px;padding:0 18px;border:1px solid var(--kin);border-radius:6px;background:var(--sumi);font-size:16px}
.k7 .go{min-height:60px;min-width:148px;padding:0 26px;border:1px solid var(--kin2);border-radius:6px;background:linear-gradient(180deg,var(--shu),var(--shu4));color:#fff8ec;font:700 24px/1 "Hiragino Mincho ProN",serif;letter-spacing:.2em;text-indent:.2em}
.k7 .go:disabled{opacity:.38}
.k7 .hd{position:absolute;z-index:6;top:max(10px,env(safe-area-inset-top));display:flex;gap:8px;align-items:center}
.k7 .hd.l{left:max(12px,env(safe-area-inset-left))}.k7 .hd.r{right:max(12px,env(safe-area-inset-right))}
.k7 .hd .btn{font-size:20px;padding:0 12px}
.k7 .map{position:relative;flex:1;min-height:0;overflow:hidden;background:#cdbb93}
.k7 .map>canvas{position:absolute;inset:0;width:100%;height:100%}
.k7 .foe{position:absolute;top:12px;left:50%;transform:translateX(-50%);display:flex;gap:14px;align-items:flex-start;pointer-events:none}
.k7 .foe i{width:14px;height:34px;background:var(--shu);border-left:3px solid var(--sumi);box-shadow:0 2px 3px #0005}
.k7 .foe b{font:700 18px/34px "Hiragino Mincho ProN",serif;color:var(--shu4)}
/* 陣の丸 */
.k7 .pt{position:absolute;width:var(--d);height:var(--d);margin:calc(var(--d)/-2) 0 0 calc(var(--d)/-2);border-radius:50%;touch-action:none;cursor:grab;display:block}
.k7 .pt .pic{position:absolute;inset:0;border-radius:50%;overflow:hidden;border:3px solid var(--kin2);box-shadow:0 0 0 2px var(--sumi),0 4px 8px #0007;background:var(--sumi2)}
.k7 .pt.hq .pic{border-color:var(--shu)}
.k7 .pt .nm{position:absolute;top:calc(100% - 7px);left:50%;transform:translateX(-50%);padding:2px 8px;border-radius:3px;background:var(--sumi);color:var(--washi);font-size:13px;line-height:18px;white-space:nowrap;display:flex;gap:4px;align-items:center}
.k7 .pt .fl{position:absolute;left:calc(100% - 12px);bottom:62%;width:3px;height:40px;background:var(--sumi);pointer-events:none}
.k7 .pt .fl::after{content:"";position:absolute;left:3px;top:0;width:15px;height:24px;background:var(--shu)}
.k7 .pt.empty{border:3px dashed var(--sumi4);background:rgba(251,244,228,.55);color:var(--sumi4);font-size:30px;line-height:1;display:grid;place-items:center}
.k7 .pt.empty small{position:absolute;top:calc(100% + 1px);left:50%;transform:translateX(-50%);font-size:13px;line-height:18px;font-weight:700;color:var(--sumi);white-space:nowrap}
.k7 .pt.sel .pic,.k7 .cd.sel{box-shadow:0 0 0 4px var(--kin2),0 0 18px 6px rgba(232,199,122,.7)}
.k7 .pt.want{border-color:var(--shu);color:var(--shu);animation:k7want 1.3s ease-in-out infinite}
.k7 .pt.over .pic,.k7 .pt.over{box-shadow:0 0 0 5px var(--shu)}
@keyframes k7want{50%{box-shadow:0 0 0 8px rgba(184,56,36,.28)}}
.k7 .rm{position:absolute;right:-16px;top:-16px;width:44px;height:44px;display:grid;place-items:center;z-index:2}
.k7 .rm::before{content:"✕";width:28px;height:28px;border-radius:50%;background:var(--shu);color:#fff8ec;font:700 15px/28px sans-serif;text-align:center;border:2px solid var(--washi);line-height:24px}
/* 絵の顔 */
.k7 .pic img{width:100%;height:100%;object-fit:cover;object-position:50% 14%;display:block}
.k7 .pic{display:grid;place-items:center}.k7 .pic .ol-face{width:100%;height:100%;border:0;border-radius:0}
/* K1681（12/27）：3D の写し（K1672）は兜の先まで入った全身寄りなので、丸と札では胸から上に寄せる（前立ては切らない。明るさは写しを撮る明かりの方で出す） */
/* K1709（12/27 あいみの手本）：顔にもう一段寄り、地は手本と同じ、左上がほのかに明るい暗い茶 */
.k7 .pic:has(img[src*="gacha/busho/"]){background:radial-gradient(ellipse at 30% 28%,#3d372c,#26231c 55%,#15130f)}
.k7 .pic img[src*="gacha/busho/"]{position:absolute;inset:0;transform:scale(1.38);transform-origin:70% 30%;object-position:50% 65%}
.k7 .pt .pic img[src*="gacha/busho/"]{transform:scale(1.5);transform-origin:68% 28%;object-position:50% 58%}
/* 手持ちの札 */
.k7 .shelf{display:flex;gap:10px;overflow-x:auto;overscroll-behavior:contain;padding:8px 2px;min-width:0;flex:1;touch-action:pan-x;scrollbar-width:none}.k7 .shelf::-webkit-scrollbar{display:none}
.k7 .cd{position:relative;flex:none;width:var(--w);height:calc(var(--w)*1.3);border-radius:6px;overflow:hidden;border:2px solid var(--kin);background:var(--sumi2);cursor:grab}
.k7 .cd .pic{position:absolute;inset:0}
.k7 .cd .nm{position:absolute;left:0;right:0;bottom:0;padding:14px 2px 4px;background:linear-gradient(180deg,transparent,rgba(12,9,6,.92) 45%);font-size:13px;line-height:18px;text-align:center;white-space:nowrap;color:var(--washi)}
.k7 .un{position:absolute;top:4px;left:4px;width:24px;height:24px;border-radius:50%;background:var(--sumi);color:var(--kin2);display:grid;place-items:center}
.k7 .cd.no{filter:grayscale(1) brightness(.4)}
.k7 .new{position:absolute;top:4px;right:4px;padding:0 6px;border-radius:3px;background:var(--shu);color:#fff8ec;font-size:13px;line-height:20px;font-weight:700}
.k7 .cd.add{border-style:dashed;display:grid;place-items:center;font-size:32px;color:var(--kin2)}
.k7 .bar{flex:none;display:flex;gap:14px;align-items:center;padding:0 max(14px,env(safe-area-inset-right)) max(2px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));background:var(--sumi);border-top:2px solid var(--kin)}
.k7 .ghost{position:fixed;z-index:20;width:76px;height:76px;margin:-52px 0 0 -38px;border-radius:50%;overflow:hidden;border:3px solid var(--kin2);box-shadow:0 10px 16px #0008;pointer-events:none}
.k7 .hint{position:absolute;inset:0;z-index:5;pointer-events:none;width:100%;height:100%}
.k7 .hint path{fill:none;stroke:var(--shu);stroke-width:5;stroke-linecap:round;stroke-dasharray:2 13;animation:k7dash 1s linear infinite}
.k7 .hint polygon{fill:var(--shu)}
@keyframes k7dash{to{stroke-dashoffset:-15}}
.k7 .say{position:absolute;z-index:9;left:50%;bottom:calc(100% + 10px);transform:translateX(-50%);padding:8px 16px;border-radius:6px;background:var(--sumi);border:2px solid var(--shu);font-size:15px;white-space:nowrap}
.k7 .say:empty{display:none}
.k7 .ov{position:absolute;inset:0;z-index:12;background:rgba(12,9,6,.72);display:flex;align-items:center;justify-content:center}
.k7 .menu{display:flex;flex-direction:column;gap:10px;width:min(320px,80vw);padding:16px;background:var(--sumi);border:1px solid var(--kin);border-radius:8px}
/* Y24 */
.k7 .go[aria-disabled=true]{opacity:.38}
.k7 .pt.lack,.k7 .cd.lack{animation:k7lack .5s ease-in-out 3;box-shadow:0 0 0 6px var(--kin2),0 0 22px 10px rgba(232,199,122,.85)}
.k7 .ghost.demo{margin:0;left:0;top:0;opacity:0;border-style:dashed;background:var(--sumi2)}
@keyframes k7lack{50%{box-shadow:0 0 0 12px rgba(232,199,122,.35),0 0 30px 16px rgba(232,199,122,.9)}}
@media (prefers-reduced-motion:reduce){.k7 .pt.lack,.k7 .cd.lack{animation:none}}
@media (max-height:500px){.k7 .go{min-height:52px;font-size:21px}}
@media (prefers-reduced-motion:reduce){.k7 .pt.want,.k7 .hint path{animation:none}}
`;

// ---- 地図の絵（和紙に丘・林・道だけ。字は置かない）。見せるのは自陣と敵の側の入り口まで ----
const Z0 = 2, Z1 = -150, R = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const xy = (p) => ({ u: (200 - p.x) / 400, v: (Z0 - p.z) / (Z0 - Z1) });   // 地図の m → 0〜1（敵が上・左翼が左）
const unxy = (u, v) => ({ x: 200 - u * 400, z: Z0 - v * (Z0 - Z1) });
function paintMap(cv) {
  const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = r.width, H = r.height; if (W < 10 || H < 10) return;
  cv.width = W * d; cv.height = H * d; const g = cv.getContext('2d'); g.scale(d, d);
  const T = terrainOf('heigen'), kx = W / 400, ky = H / (Z0 - Z1), P = (p) => { const q = xy(p); return [q.u * W, q.v * H]; };
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#b9a37c'); bg.addColorStop(.35, '#d8c8a2'); bg.addColorStop(1, '#ecdfc0'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const rn = R(7); for (let i = 0; i < 320; i++) { g.strokeStyle = `rgba(120,95,60,${.05 + rn() * .07})`; const x = rn() * W, y = rn() * H, a = rn() * 6.28, l = 6 + rn() * 18; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  for (const h of T.hills) { const [x, y] = P(h), a = h.r * kx, b = h.r * ky * .8; g.fillStyle = 'rgba(60,40,20,.16)'; g.beginPath(); g.ellipse(x + 8, y + 7, a, b, 0, 0, 6.3); g.fill();
    for (let k = 0; k < 3; k++) { g.fillStyle = ['#c9b385', '#d3bf93', '#dccaa1'][k]; g.strokeStyle = 'rgba(67,56,42,.35)'; g.beginPath(); g.ellipse(x, y - k * 7, a * (1 - k * .28), b * (1 - k * .28), 0, 0, 6.3); g.fill(); g.stroke(); } }
  g.strokeStyle = 'rgba(140,96,50,.5)'; g.lineWidth = 6; g.setLineDash([9, 7]); for (const pts of T.roads) { g.beginPath(); pts.forEach(([x, z], i) => { const q = P({ x, z }); i ? g.lineTo(...q) : g.moveTo(...q); }); g.stroke(); } g.setLineDash([]); g.lineWidth = 1;
  const s0 = Math.max(5, Math.min(11, W / 130));
  for (const f of T.forests) { const q = R(Math.abs(Math.round(f.x * 7 + f.z * 13)) + 999), t = []; for (let k = 0; k < f.n * .6; k++) { const a = q() * 6.28, e = Math.sqrt(q()) * .92; t.push([...P({ x: f.x + Math.cos(a) * e * f.r * (f.sx || 1), z: f.z + Math.sin(a) * e * f.r * (f.sz || 1) }), s0 * (.8 + q() * .5), q()]); }
    for (const [x, y, s, c] of t.sort((a, b) => a[1] - b[1])) { g.fillStyle = `rgb(${72 + c * 30 | 0},${98 + c * 30 | 0},${62 + c * 18 | 0})`; g.beginPath(); g.moveTo(x, y - s * 2.4); g.lineTo(x + s, y); g.lineTo(x - s, y); g.fill(); } }
}

/** h：今の画面（hensei_ui.js）の道具 { N, boss, vassalCost, capOf, okPos, JIN, old（今の画面を開く）, toyo（登用を開く） } */
export function openK1507(o, onDone, onBack, h) {
  const el = root('軍団'); el.classList.add('k7');
  if (K1554) k1554Css();
  const BASE = `${el.innerHTML}<style>${CSS}${U7 ? U7CSS : ''}</style>`;   // 共通の枠の書式（house.js の root）は描き直しても残す
  const N = h.N, cap = h.capOf(N), pieces = new Map((o.defaultFujin?.pieces || []).map((q) => [q.name, q]));
  let army = (o.army || []).slice(0, N); while (army.length < N) army.push(null);
  if (!army.some(Boolean) && h.boss && (o.owned || []).includes(h.boss)) army[0] = h.boss;
  // 並び：前に軍団を開いた後に登用した人（K1322 の「新」）→ 強い順
  let fresh = new Set(); try { const seen = JSON.parse(sessionStorage.getItem(h.SEEN) || 'null'); if (Array.isArray(seen)) fresh = new Set((o.owned || []).filter((n) => !seen.includes(n))); sessionStorage.setItem(h.SEEN, JSON.stringify(o.owned || [])); } catch (e) { /* 覚えられなくても進む */ }
  const RK = { N: 0, R: 1, SR: 2, SSR: 3 }, rk = (n) => RK[bushoOf(n).rare] || 0;
  const owned = (o.owned || []).filter((n) => bushoOf(n)).sort((a, b) => fresh.has(b) - fresh.has(a) || rk(b) - rk(a));
  // 陣の丸の置き場：保存した所 → 決まりの所（人の居ない丸が、置いた人に重なる時は空いた決まりの所へ）
  const DEF = slotLayout(Array.from({ length: N }, (_, i) => ({ id: i, name: `#${i}` }))).map((p) => ({ ...p.pos }));
  let at = army.map((n) => { const p = n && pieces.get(n)?.pos; return h.okPos(p) ? { ...p } : null; });
  const near = (a, b) => Math.hypot(a.x - b.x, (a.z - b.z) * 1.4) < (N > 8 ? 34 : 44);
  const GRID = []; for (let z = -44; z > -140; z -= 25) for (let x = 170; x >= -170; x -= 34) GRID.push({ x, z });   // 人が多くて決まりの所が埋まった時は、前の列から空いた所
  const freeSpot = (i) => [DEF[i], ...DEF, ...GRID].find((d) => !at.some((q) => q && near(q, d))) || DEF[i];
  for (let i = 0; i < N; i++) if (!at[i]) at[i] = { ...freeSpot(i) };
  const fits = (a) => h.vassalCost(a) <= cap;
  const count = () => army.filter(Boolean).length;
  const jinOf = (n) => (h.JIN.includes(pieces.get(n)?.formation) ? pieces.get(n).formation : '横陣');
  const save = () => {
    if (!fits(army)) return;
    o.army = army.slice(); o.slots = N;
    if (!army[0]) { o.defaultFujin = null; saveOnline(o); return; }   // 最後の一人を外した時は空のまま覚える
    o.defaultFujin = { book: o.defaultFujin?.book || '標準', pieces: army.map((n, i) => n && { name: n, slot: slotOfPos(at[i], i, N), formation: jinOf(n), pos: { x: at[i].x, z: at[i].z } }).filter(Boolean) };
    for (const n of army) if (n && o.kata && !o.kata[n]) o.kata[n] = bushoOf(n).fav;
    saveOnline(o);
  };
  let timers = [], ro = null, msg = '';   // msg：描き直しても残る一行の知らせ
  const close = () => { timers.forEach(clearTimeout); ro?.disconnect(); el.remove(); };
  const say = (t) => { const show = (x) => { msg = x; const s = el.querySelector('.say'); if (s) s.textContent = x; }; show(t); timers.forEach(clearTimeout); timers = [setTimeout(() => show(''), 2600)]; navigator.vibrate?.(30); };
  /** 総大将が空なら先頭の人を本陣へ */
  const lead = () => { if (!army[0]) { const k = army.findIndex(Boolean); if (k > 0) { army[0] = army[k]; army[k] = null; } } };
  const setArmy = (next) => { if (!fits(next)) { say(W2('この武将は、今の軍には重すぎて入りません', 'This army cannot carry that general')); return false; } army = next; lead(); save(); return true; };
  const put = (n, i) => { const a = army.slice(), k = a.indexOf(n); if (k === i) return true; if (k >= 0) a[k] = a[i]; a[i] = n; return setArmy(a); };
  const drop = (i) => { const a = army.slice(); a[i] = null; setArmy(a); };
  const canAdd = (n) => { const a = army.slice(), e = a.indexOf(null); if (e < 0) return true; a[e] = n; return fits(a); };
  const sortie = () => { lead(); if (!army[0]) return; o.guide = { ...(o.guide || {}), hensei: 1 }; save(); close(); import('./index.js').then((I) => I.openTaisen(window.__game, onBack || (() => {}))).catch(() => onDone && onDone(o)); };
  /** おまかせ：今いる人を残し、強い順に入るだけ足す */
  const auto = () => {
    const a = army.slice();
    if (!a[0] && h.boss && owned.includes(h.boss) && !a.includes(h.boss)) a[0] = h.boss;
    const pool = owned.filter((n) => !a.includes(n)).sort((x, y) => rk(y) - rk(x));
    const min = Math.min(99, ...pool.map((n) => costOf(n)));
    for (let i = 0; i < N; i++) { if (a[i]) continue; const left = Math.min(a.filter((x) => !x).length, pool.filter((x) => !a.includes(x)).length) - 1; const b = pool.find((n) => !a.includes(n) && h.vassalCost(a) + (i ? costOf(n) : 0) + left * min <= cap); if (b) a[i] = b; }
    return a;
  };

  // ---- 部品 ----
  const pic = (n) => {
    const d = document.createElement('div'); d.className = 'pic'; const id = portraitIdOf(n);
    portraits().then((S) => { if (S.has(id)) { const im = new Image(); im.src = portraitSrc(id); im.alt = ''; im.draggable = false; d.appendChild(im); } else { const f = document.createElement('div'); f.className = 'ol-face'; d.appendChild(f); face(f, n); } });
    return d;
  };
  const uni = (n, s = 15) => unitIcon(unitOf(bushoOf(n)).id, s);
  const card = (n, w) => {
    const c = document.createElement('button'); c.type = 'button'; c.className = 'cd'; c.dataset.n = n; if (w) c.style.setProperty('--w', w + 'px'); c.style.borderColor = RARITY[bushoOf(n).rare]?.color || '';
    c.setAttribute('aria-label', `${nm(n)} ${unitOf(bushoOf(n)).name}`); c.append(pic(n)); c.insertAdjacentHTML('beforeend', `<span class="un">${uni(n)}</span><span class="nm">${esc(nm(n))}</span>`); return c;
  };
  const addCard = () => { const c = document.createElement('button'); c.type = 'button'; c.className = 'cd add'; c.innerHTML = `＋<span class="nm">${W2('登用', 'Recruit')}</span>`; c.setAttribute('aria-label', W2('武将を登用する', 'Recruit')); c.onclick = () => { save(); h.toyo(close); }; return c; };
  const FOE = `<div class="foe" aria-hidden="true"><i></i><i></i><i></i><b>${W2('敵', 'Enemy')}</b><i></i><i></i><i></i></div>`;
  const HEAD = `<div class="hd l">${K1554 ? k1554Back('', 'bk') : `<button type="button" class="btn bk" aria-label="${W2('戻る', 'Back')}">‹</button>`}</div><div class="hd r"><button type="button" class="btn mn" aria-label="${W2('ほかの事', 'More')}">≡</button></div>`;
  const head = () => {
    el.querySelector('.bk').onclick = () => { save(); close(); onBack && onBack(); };
    el.querySelector('.mn').onclick = () => {
      const ov = document.createElement('div'); ov.className = 'ov'; ov.innerHTML = '<div class="menu" role="dialog"></div>'; const m = ov.firstChild;
      const b = (t, f) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn'; x.textContent = t; x.onclick = () => { ov.remove(); f && f(); }; m.appendChild(x); };
      b(W2('おまかせで組む', 'Auto-fill'), () => { if (setArmy(auto())) draw(); });
      b(W2('武将を登用する', 'Recruit'), () => { save(); h.toyo(close); });
      if (count()) b(W2('全員を外す', 'Remove all'), () => {   // K646：確かめてから。武将は手持ちに残る
        const c = document.createElement('div'); c.className = 'ov'; c.innerHTML = `<div class="menu" role="alertdialog"><div style="font-size:16px;line-height:1.6">${W2('全員を地図から外します。武将は手持ちに残ります', 'Take every general off the map. You keep them all')}</div><button type="button" class="btn y">${W2('全員を外す', 'Remove all')}</button><button type="button" class="btn n">${W2('やめる', 'Cancel')}</button></div>`;
        c.querySelector('.n').onclick = () => c.remove(); c.querySelector('.y').onclick = () => { army = Array(N).fill(null); at = DEF.map((q) => ({ ...q })); sel = -1; pieces.clear(); o.army = army.slice(); o.defaultFujin = null; saveOnline(o); draw(); }; el.appendChild(c); c.querySelector('.n').focus({ preventScroll: true });
      });
      b(W2('枠を増やす・くわしい編成', 'More slots · details'), () => { save(); close(); h.old(); });
      b(W2('閉じる', 'Close'));
      ov.onclick = (e) => { if (e.target === ov) ov.remove(); }; el.appendChild(ov); m.firstChild.focus({ preventScroll: true });
    };
  };

  // ---- 地図と陣の丸 ----
  let sel = -1;
  const phone = () => el.clientHeight < 500;
  function mapInto(host) {
    host.innerHTML = `<canvas aria-hidden="true"></canvas>${FOE}`; paintMap(host.firstChild);
    const D = Math.round((phone() || Y24 && host.clientWidth < 500 ? 58 : U7 && host.clientWidth >= 1100 && host.clientHeight >= 600 ? 132 : 92) * (N > 8 ? .72 : 1)), H = host.clientHeight, W = host.clientWidth, next = army.indexOf(null);
    army.forEach((n, i) => {
      const q = xy(at[i]), p = document.createElement('button'); p.type = 'button';
      p.className = 'pt' + (n ? '' : ' empty') + (i ? '' : ' hq') + (i === sel ? ' sel' : '') + (!n && i === next ? ' want' : ''); p.dataset.i = i;
      p.style.cssText = `--d:${D}px;left:${Math.max(D * .6, Math.min(W - D * .6, q.u * W))}px;top:${Math.max(D * .55, Math.min(H - D * .5 - 16, q.v * H))}px`;
      if (n) { p.append(pic(n)); p.insertAdjacentHTML('beforeend', `<span class="nm">${N > 8 && phone() ? '' : uni(n, 14)}${esc(N > 8 && isEn() ? nm(n).split(' ')[0] : nm(n))}</span>`); if (!i) p.insertAdjacentHTML('beforeend', '<i class="fl"></i>'); }
      else p.innerHTML = `＋<small>${roleOf(i)}</small>`;
      p.setAttribute('aria-label', `${roleOf(i)} ${n ? nm(n) : W2('空き', 'empty')}`);
      if (n && i === sel) { const x = document.createElement('span'); x.className = 'rm'; x.setAttribute('role', 'button'); x.setAttribute('aria-label', W2('外す', 'Remove')); x.addEventListener('pointerdown', (e) => e.stopPropagation()); x.addEventListener('click', (e) => { e.stopPropagation(); sel = -1; drop(i); draw(); }); p.appendChild(x); }
      grab(p, { i, n }, host);
      host.appendChild(p);
    });
  }
  // 引く・押す：札と丸のどちらも。丸の上で放す＝入る・入れ替わる／地図の空いた所＝そこへ動かす／丸を地図の外へ＝外す。押すだけでも同じ事ができる
  let held = null;   // 満員の時に押した手持ちの札
  function grab(node, src, host) {
    node.addEventListener('pointerdown', (e) => {
      if (e.button) return; const x0 = e.clientX, y0 = e.clientY; let g = null;
      const hit = (x, y) => [...host.querySelectorAll('.pt')].find((p) => { const r = p.getBoundingClientRect(); return Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2) < r.width * .62; });
      const mv = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        if (!g) { if (!src.n || Math.hypot(ev.clientX - x0, ev.clientY - y0) < 8) return; g = document.createElement('div'); g.className = 'ghost'; g.append(pic(src.n)); el.appendChild(g); node.style.opacity = '.35'; el.querySelector('.hint')?.remove(); }
        g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY + 'px'; const t = hit(ev.clientX, ev.clientY); host.querySelectorAll('.pt').forEach((p) => p.classList.toggle('over', p === t));
      };
      const end = (ev) => {
        if (ev.pointerId !== e.pointerId) return;
        for (const [k, f] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) removeEventListener(k, f);
        node.style.opacity = ''; if (!g) return; g.remove(); node.dataset.dragged = '1'; setTimeout(() => delete node.dataset.dragged, 60);
        if (ev.type === 'pointercancel') return draw();
        const t = hit(ev.clientX, ev.clientY), r = host.getBoundingClientRect(), u = (ev.clientX - r.left) / r.width, w = (ev.clientY - r.top) / r.height, inside = u > 0 && u < 1 && w > 0 && w < 1;
        sel = -1; held = null;
        if (t && +t.dataset.i !== src.i) put(src.n, +t.dataset.i);
        else if (!t && inside) { let i = src.i; if (i == null) { i = army.indexOf(null); if (i < 0) say(W2('満員です。入れ替える武将の上で放してください', 'Full. Drop onto a general to swap')); else if (!put(src.n, i)) i = -1; else i = army.indexOf(src.n); } if (i >= 0) { at[i] = clampDeploy(unxy(u, w)); save(); } }
        else if (!t && src.i != null) drop(src.i);
        draw();
      };
      for (const [k, f] of [['pointermove', mv], ['pointerup', end], ['pointercancel', end]]) addEventListener(k, f);
    });
    node.addEventListener('click', () => {
      if (node.dataset.dragged) return;
      if (src.i == null) {   // 手持ちの札
        const i = sel >= 0 ? sel : army.indexOf(null);
        if (i >= 0) { put(src.n, i); sel = -1; held = null; } else held = held === src.n ? null : src.n;
      } else if (held) { put(held, src.i); held = null; sel = -1; }
      else if (sel >= 0 && sel !== src.i && army[sel]) { const a = army.slice(); [a[sel], a[src.i]] = [a[src.i], a[sel]]; setArmy(a); sel = -1; }
      else sel = sel === src.i ? -1 : src.i;
      draw();
    });
  }
  // 次にする事を絵で：手持ちの先頭から空いた丸へ、朱の点線の矢
  function hint(from, to) {
    if (!from || !to) return; const E = el.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
    const x0 = a.left + a.width / 2 - E.left, y0 = a.top - 2 - E.top, bx = b.left + b.width / 2 - E.left, by = b.top + b.height / 2 - E.top, mx = x0 + (bx - x0) * .12, my = by + (y0 - by) * .25;
    const an = Math.atan2(by - my, bx - mx), R0 = b.width / 2 + 16, x1 = bx - Math.cos(an) * R0, y1 = by - Math.sin(an) * R0, tip = (d, r) => `${x1 + Math.cos(an + d) * r},${y1 + Math.sin(an + d) * r}`;
    el.insertAdjacentHTML('beforeend', `<svg class="hint" aria-hidden="true"><path d="M${x0} ${y0} Q${mx} ${my} ${x1} ${y1}"/><polygon points="${tip(0, 14)} ${tip(2.3, 13)} ${tip(-2.3, 13)}"/></svg>`);
  }

  // Y24：置く動きを薄い絵で一度だけ（手持ちが無い時は［＋登用］の札から）
  function demo() {
    const from = el.querySelector('.cd:not(.no):not(.add)') || el.querySelector('.cd.add'), to = el.querySelector('.pt.want');
    if (!from || !to || count() || matchMedia('(prefers-reduced-motion: reduce)').matches || !el.animate) return;
    const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), g = document.createElement('div'); g.className = 'ghost demo'; g.setAttribute('aria-hidden', 'true');
    if (from.dataset.n) g.append(pic(from.dataset.n));
    el.appendChild(g);
    const at0 = `translate(${a.left + a.width / 2 - 38}px,${a.top + a.height / 2 - 38}px)`, at1 = `translate(${b.left + b.width / 2 - 38}px,${b.top + b.height / 2 - 38}px)`;
    g.animate([{ transform: at0, opacity: 0 }, { transform: at0, opacity: .65, offset: .15 }, { transform: at1, opacity: .65, offset: .8 }, { transform: at1, opacity: 0 }], { duration: 2000, easing: 'ease-in-out' }).onfinish = () => g.remove();
  }
  const lack = () => {
    const t = [...el.querySelectorAll('.pt.empty'), el.querySelector('.cd:not(.no):not(.add)') || el.querySelector('.cd.add')].filter(Boolean);
    for (const x of t) { x.classList.remove('lack'); void x.offsetWidth; x.classList.add('lack'); }
    timers.push(setTimeout(() => t.forEach((x) => x.classList.remove('lack')), 1800)); navigator.vibrate?.(30);
  };

  function draw() {
    const keep = el.querySelector('.shelf')?.scrollLeft || 0, w = phone() ? 70 : 104;
    el.innerHTML = `${BASE}${HEAD}<div class="map"></div><div class="bar" style="position:relative"><div class="say" role="status">${esc(msg)}</div><div class="shelf"></div><button type="button" class="go"${count() ? '' : Y24 ? ' aria-disabled="true"' : ' disabled'}>${W2('出陣', 'March')}</button></div>`; head();
    const map = el.querySelector('.map'), sh = el.querySelector('.shelf');
    for (const n of owned.filter((x) => !army.includes(x))) { const c = card(n, w); if (!canAdd(n)) c.classList.add('no'); if (held === n) c.classList.add('sel'); if (fresh.has(n)) c.insertAdjacentHTML('beforeend', `<span class="new">${W2('新', 'NEW')}</span>`); grab(c, { n }, map); sh.appendChild(c); }
    const ad = addCard(); ad.style.setProperty('--w', w + 'px'); sh.appendChild(ad);
    mapInto(map); sh.scrollLeft = keep; el.querySelector('.go').onclick = () => (Y24 && !count() ? lack() : sortie());
    if (held) map.querySelectorAll('.pt').forEach((p) => p.classList.add('want')); else if (sel < 0) hint([...sh.querySelectorAll('.cd:not(.no):not(.add)')].find((c) => c.offsetLeft + w < sh.scrollLeft + sh.clientWidth) || (Y24 && !owned.length ? sh.querySelector('.cd.add') : null), map.querySelector('.pt.want'));
  }

  draw();
  if (Y24 && !count()) timers.push(setTimeout(demo, 500));
  let sz = `${el.clientWidth}x${el.clientHeight}`; ro = new ResizeObserver(() => { const s = `${el.clientWidth}x${el.clientHeight}`; if (s !== sz) { sz = s; draw(); } }); ro.observe(el);
  return el;
}
