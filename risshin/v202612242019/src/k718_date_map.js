// K718（kaito 11/26 伊達編の紙 ⑧須賀川「見せ場：城を落とした直後、地図上で伊達領が最大になる」）：
//   須賀川の戦の締めの立て直し（流れ⑩）の間だけ、南奥羽の地図を画面の真ん中に小さく出し、家督の頃（米沢・伊達・信夫）の伊達の色から
//   天正十七年の一番広い領へ、米沢から輪が広がるように塗り広げる。須賀川に赤い輪。字は出さない（絵だけ）。一度描き終えたら止まる（毎コマの重さ無し）。
//   領の形は国の升（japan_data の国）を緯度・経度で切った目安（置賜・会津・仙道・刈田・名取・亘理・伊具・田村・石川・白河。相馬・岩城の浜は外す）。?k718map=0 で前
import { PROVINCES } from './japan_data.js';
import { provinceShapes } from './campaign_map.js';

const OFF = typeof location !== 'undefined' && /[?&]k718map=0/.test(location.search);
const B = [138.75, 36.75, 141.95, 39.3];   // 経度・緯度の枠（西・南・東・北）
const P = (lon, lat) => [lon * 0.8, -lat];
const YONEZAWA = [140.116, 37.922], SUKAGAWA = [140.372, 37.286];
const BIG = 9;
// [国, 経度・緯度の切り（無ければ国の全部）]
const BEFORE = [['羽前', [[139.5, 37.6], [140.45, 37.6], [140.45, 38.15], [139.5, 38.15]]], ['岩代', [[140.25, 37.62], [140.9, 37.62], [140.9, 38.2], [140.25, 38.2]]]];
const MAX = [['岩代', null], ['羽前', [[139.5, 37.6], [140.5, 37.6], [140.5, 38.3], [139.5, 38.3]]], ['陸前', [[140.3, 37.7], [141.2, 37.7], [141.2, 38.28], [140.3, 38.28]]],
  ['磐城', [[139.9, 36.8], [140.72, 36.8], [140.72, 37.75], [139.9, 37.75]]]];

let cur = null;
// K1387 の起伏の絵（日本地図の選び場と同じ物。経度 128〜146・緯度 30〜46）。須賀川の戦の時だけ読む
let RIMG = null, RIMG_P = null;
const loadRelief = () => RIMG_P || (RIMG_P = typeof Image === 'undefined' ? Promise.resolve(null) : new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { RIMG = im; res(im); }; im.onerror = () => res(null); im.src = new URL('../assets/map3d/relief_ll.webp', import.meta.url).href; }));
export function dateMaxMap(rt, dur = 15) {
  if (OFF || typeof document === 'undefined' || !document.body) return;
  if (cur) cur.close();
  loadRelief();
  const shapes = provinceShapes();
  const byName = (n) => PROVINCES.find((p) => p.name === n);
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:fixed;left:50%;top:12%;transform:translateX(-50%);z-index:40;pointer-events:none;opacity:0;transition:opacity .8s ease;'
    + 'width:min(44vh,34vw);aspect-ratio:1/1;border:2px solid #c9a95a;border-radius:6px;box-shadow:0 4px 18px #000b;overflow:hidden;background:#13283a';
  const cv = document.createElement('canvas');
  cv.style.cssText = 'width:100%;height:100%;display:block';
  el.appendChild(cv); document.body.appendChild(el);
  const px = Math.max(160, Math.round((el.getBoundingClientRect().width || 300) * Math.min(2, window.devicePixelRatio || 1)));
  cv.width = cv.height = px;
  const ctx = cv.getContext('2d');
  const [x0, y0] = P(B[0], B[3]), [x1, y1] = P(B[2], B[1]);
  const sx = px / (x1 - x0), sy = px / (y1 - y0);
  const toMap = (c) => { c.setTransform(sx, 0, 0, sy, -x0 * sx, -y0 * sy); };
  const poly = (pts) => { const p = new Path2D(); pts.forEach(([lo, la], i) => (i ? p.lineTo(...P(lo, la)) : p.moveTo(...P(lo, la)))); p.closePath(); return p; };
  let raf = 0, dead = false;
  const blur = Math.max(1.5, px / 160);
  const layer = (list, col) => {
    const L = document.createElement('canvas'); L.width = L.height = px; const c = L.getContext('2d'); toMap(c);
    for (const [n, cut] of list) { const pr = byName(n); if (!pr) continue; c.save(); c.clip(shapes[pr.id]); if (cut) c.clip(poly(cut)); c.fillStyle = col; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.restore(); }
    // 国の升の横筋が出ないよう、ぼかした写しにする
    const S = document.createElement('canvas'); S.width = S.height = px; const g = S.getContext('2d'); g.filter = `blur(${blur}px)`; g.drawImage(L, 0, 0); return S;
  };
  // 地（一度だけ）：海・陸（K1387 の起伏の絵 relief_ll を海岸で切る。読めていなければ緑の塗り）
  const land = document.createElement('canvas'); land.width = land.height = px;
  const paintLand = () => {
    const c = land.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
    const gr = c.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px * 0.75); gr.addColorStop(0, '#1d4a72'); gr.addColorStop(1, '#0a1a2c');
    c.fillStyle = gr; c.fillRect(0, 0, px, px);
    const M = document.createElement('canvas'); M.width = M.height = px; const m = M.getContext('2d'); toMap(m); m.fillStyle = '#fff';
    for (const pr of PROVINCES) m.fill(shapes[pr.id]);
    const K = document.createElement('canvas'); K.width = K.height = px; const k = K.getContext('2d'); k.filter = `blur(${blur}px)`; k.drawImage(M, 0, 0); k.filter = 'none';
    k.globalCompositeOperation = 'source-in';
    if (RIMG) { toMap(k); k.filter = 'contrast(1.25) brightness(0.9)'; k.drawImage(RIMG, 128 * 0.8, -46, 18 * 0.8, 16); } else { k.fillStyle = '#4d5a45'; k.fillRect(0, 0, px, px); }
    c.drawImage(K, 0, 0);
  };
  paintLand();
  if (!RIMG) RIMG_P.then((im) => { if (im && !dead) paintLand(); });
  const before = layer(BEFORE, '#2f55d0'), after = layer(MAX, '#2f55d0');
  const rm = document.body.classList.contains('rm');
  const ym = P(...YONEZAWA), sk = P(...SUKAGAWA);
  const t0 = performance.now(), GROW = 5200, LAG = 1400;
  function draw(now) {
    if (dead) return;
    const k = rm ? 1 : Math.min(1, Math.max(0, (now - t0 - LAG) / GROW)), e = 1 - (1 - k) ** 3;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(land, 0, 0); ctx.globalAlpha = 0.62; ctx.drawImage(before, 0, 0);
    if (e > 0) { ctx.save(); toMap(ctx); ctx.beginPath(); ctx.arc(ym[0], ym[1], 0.02 + e * 1.6, 0, Math.PI * 2); ctx.clip(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(after, 0, 0); ctx.restore(); }
    ctx.globalAlpha = 1;
    toMap(ctx);
    const r = px / 60 / sx;
    ctx.fillStyle = '#e8c35a'; ctx.strokeStyle = '#1b1408'; ctx.lineWidth = r * 0.35;
    ctx.beginPath(); ctx.arc(ym[0], ym[1], r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const pulse = rm ? 0 : (Math.sin(now / 260) + 1) / 2;
    ctx.strokeStyle = '#ff3b24'; ctx.lineWidth = r * 0.5;
    ctx.beginPath(); ctx.arc(sk[0], sk[1], r * (1.4 + pulse * 0.6), 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ff3b24'; ctx.beginPath(); ctx.arc(sk[0], sk[1], r * 0.6, 0, Math.PI * 2); ctx.fill();
    if (k < 1 || (now - t0) < GROW + LAG + 2500) raf = requestAnimationFrame(draw);
  }
  draw(t0);
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  const close = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); el.style.opacity = '0'; setTimeout(() => el.remove(), 900); if (cur === me) cur = null; };
  const me = { close }; cur = me;
  rt?.after?.(Math.max(4, dur - 1.5), close);
  setTimeout(close, (dur + 6) * 1000);   // 戦を抜けて rt の時計が止まっても残さない
}
