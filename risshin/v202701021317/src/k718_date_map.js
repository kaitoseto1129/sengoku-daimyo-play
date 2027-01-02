// K718（kaito 11/26 伊達編の紙 ⑧須賀川「見せ場：城を落とした直後、地図上で伊達領が最大になる」）：
//   須賀川の戦の締めの立て直し（流れ⑩）の間だけ、南奥羽の地図を画面の真ん中に小さく出し、家督の頃（米沢・伊達・信夫）の伊達の色から
//   天正十七年の一番広い領へ、米沢から輪が広がるように塗り広げる。須賀川に赤い輪。字は出さない（絵だけ）。一度描き終えたら止まる（毎コマの重さ無し）。
//   領の形は国の升（japan_data の国）を緯度・経度で切った目安（置賜・会津・仙道・刈田・名取・亘理・伊具・田村・石川・白河。相馬・岩城の浜は外す）。?k718map=0 で前
import { PROVINCES } from './japan_data.js';
import { provinceShapes } from './campaign_map.js';
import { drawBlurred, drawImageColored } from './canvas_filter.js';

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
// 地図の箱を開ける（須賀川・松川で同じ物）：画面の真ん中に小さな箱・海と陸（起伏の絵）・国の升を塗る層の作り・閉じる
function openBox(rt, dur) {
  if (cur) cur.close();
  loadRelief();
  const shapes = provinceShapes();
  const byName = (n) => PROVINCES.find((p) => p.name === n);
  const el = document.createElement('div');
  el.setAttribute('aria-hidden', 'true');
  el.style.cssText = 'position:fixed;left:50%;top:12%;transform:translateX(-50%);z-index:40;pointer-events:none;opacity:0;transition:opacity .8s ease;'
    + 'width:min(44vh,34vw);aspect-ratio:1/1;border:2px solid var(--iro-kin,#c9a95a);border-radius:6px;box-shadow:0 4px 18px #000b;overflow:hidden;background:var(--iro-ai-6,#13283a)';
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
  const box = { el, ctx, px, sx, toMap, raf: 0, dead: false };
  const blur = Math.max(1.5, px / 160);
  box.layer = (list, col) => {
    const L = document.createElement('canvas'); L.width = L.height = px; const c = L.getContext('2d'); toMap(c);
    for (const [n, cut] of list) { const pr = byName(n); if (!pr) continue; c.save(); c.clip(shapes[pr.id]); if (cut) c.clip(poly(cut)); c.fillStyle = col; c.fillRect(x0, y0, x1 - x0, y1 - y0); c.restore(); }
    // 国の升の横筋が出ないよう、ぼかした写しにする
    const S = document.createElement('canvas'); S.width = S.height = px; const g = S.getContext('2d'); drawBlurred(g, blur, (q) => q.drawImage(L, 0, 0)); return S;
  };
  // 地（一度だけ）：海・陸（K1387 の起伏の絵 relief_ll を海岸で切る。読めていなければ緑の塗り）
  const land = box.land = document.createElement('canvas'); land.width = land.height = px;
  const paintLand = () => {
    const c = land.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
    const gr = c.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px * 0.75); gr.addColorStop(0, '#1d4a72'); gr.addColorStop(1, '#0a1a2c');
    c.fillStyle = gr; c.fillRect(0, 0, px, px);
    const M = document.createElement('canvas'); M.width = M.height = px; const m = M.getContext('2d'); toMap(m); m.fillStyle = '#fff';
    for (const pr of PROVINCES) m.fill(shapes[pr.id]);
    const K = document.createElement('canvas'); K.width = K.height = px; const k = K.getContext('2d'); drawBlurred(k, blur, (q) => q.drawImage(M, 0, 0));
    k.globalCompositeOperation = 'source-in';
    if (RIMG) { toMap(k); drawImageColored(k, [['contrast', 1.25], ['brightness', 0.9]], RIMG, 128 * 0.8, -46, 18 * 0.8, 16); } else { k.fillStyle = '#4d5a45'; k.fillRect(0, 0, px, px); }
    c.drawImage(K, 0, 0);
  };
  paintLand();
  if (!RIMG) RIMG_P.then((im) => { if (im && !box.dead) paintLand(); });
  box.rm = document.body.classList.contains('rm');
  const close = () => { if (box.dead) return; box.dead = true; cancelAnimationFrame(box.raf); el.style.opacity = '0'; setTimeout(() => el.remove(), 900); if (cur === me) cur = null; };
  const me = { close }; cur = me; box.close = close;
  requestAnimationFrame(() => { el.style.opacity = '1'; });
  rt?.after?.(Math.max(4, dur - 1.5), close);
  setTimeout(close, (dur + 6) * 1000);   // 戦を抜けて rt の時計が止まっても残さない
  return box;
}
export function dateMaxMap(rt, dur = 15) {
  if (OFF || typeof document === 'undefined' || !document.body) return;
  const box = openBox(rt, dur), { ctx, px, sx, toMap, land, layer } = box;
  const before = layer(BEFORE, '#2f55d0'), after = layer(MAX, '#2f55d0');
  const rm = box.rm;
  const ym = P(...YONEZAWA), sk = P(...SUKAGAWA);
  const t0 = performance.now(), GROW = 5200, LAG = 1400;
  function draw(now) {
    if (box.dead) return;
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
    if (k < 1 || (now - t0) < GROW + LAG + 2500) box.raf = requestAnimationFrame(draw);
  }
  draw(t0);
}

// K718（kaito 11/26 伊達編の紙 14 松川「見せ場：摺上原では勝って広げた領土。ここでは同じ奥州で、もう好きなようには国境を動かせない」）：
//   松川の締め（流れ⑩ 旧領奪還を諦める・北目城への道）の間だけ、須賀川と同じ地図の箱を出す。
//   薄い青の縁＝天正十七年（摺上原の後）の一番広い領。濃い青＝慶長五年の伊達の領（陸前・刈田）。旧領の伊達・信夫と置賜は上杉の色。
//   北目城から福島へ青い矢が伸びるが、上杉の境（金の線）で止まり、押し戻されて北目の側へ縮む。境は打たれた所で光る。字は出さない（絵だけ）。?k718map=0 で前
const KITAME = [140.88, 38.21], FUKUSHIMA = [140.47, 37.76];
const KEICHO = [['陸前', [[140.25, 37.86], [141.7, 37.86], [141.7, 39.0], [140.25, 39.0]]], ['陸中', [[140.6, 38.85], [141.7, 38.85], [141.7, 39.3], [140.6, 39.3]]]];
const UESUGI = [['岩代', null], ['羽前', [[139.5, 37.6], [140.5, 37.6], [140.5, 38.3], [139.5, 38.3]]]];
const SAKAI = [[140.25, 37.86], [140.6, 37.86], [140.75, 37.9], [140.9, 37.86]];   // 刈田と伊達郡の間の境（目安）
export function matsukawaMap(rt, dur = 16) {
  if (OFF || typeof document === 'undefined' || !document.body) return;
  const box = openBox(rt, dur), { ctx, px, sx, toMap, land, layer } = box, rm = box.rm;
  const ghost = layer(MAX, '#2f55d0'), mine = layer(KEICHO, '#2f55d0'), foe = layer(UESUGI, '#3f7d4a');
  const km = P(...KITAME), fk = P(...FUKUSHIMA);
  const sk = SAKAI.map((q) => P(...q));
  // 矢の先が境を越える割合（北目→福島の線のうち、境までの所）
  const STOP = 0.52;
  const t0 = performance.now(), LAG = 1200, PUSH = 3200, HOLD = 900, BACK = 2600;
  function draw(now) {
    if (box.dead) return;
    const t = rm ? LAG + PUSH + HOLD + BACK : now - t0;
    // 矢の伸び：押す（0→STOP）・境で止まる・押し戻される（STOP→0.22）
    let f = 0, hit = 0;
    if (t > LAG) { const a = t - LAG;
      if (a < PUSH) f = STOP * (1 - (1 - a / PUSH) ** 2);
      else if (a < PUSH + HOLD) { f = STOP; hit = 1 - (a - PUSH) / HOLD; }
      else { const b = Math.min(1, (a - PUSH - HOLD) / BACK); f = STOP - (STOP - 0.22) * (1 - (1 - b) ** 3); } }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(land, 0, 0);
    ctx.globalAlpha = 0.16; ctx.drawImage(ghost, 0, 0);
    ctx.globalAlpha = 0.55; ctx.drawImage(foe, 0, 0);
    ctx.globalAlpha = 0.66; ctx.drawImage(mine, 0, 0);
    ctx.globalAlpha = 1;
    toMap(ctx);
    const r = px / 60 / sx;
    // 境の金の線（打たれた時に太く光る）
    ctx.strokeStyle = hit > 0 ? '#fff2b0' : '#e8c35a'; ctx.lineWidth = r * (0.45 + hit * 0.9); ctx.lineJoin = 'round';
    ctx.beginPath(); sk.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    // 青い矢（北目→福島）
    if (f > 0.01) {
      const hx = km[0] + (fk[0] - km[0]) * f, hy = km[1] + (fk[1] - km[1]) * f;
      const ang = Math.atan2(fk[1] - km[1], fk[0] - km[0]);
      ctx.strokeStyle = '#7fa6ff'; ctx.lineWidth = r * 0.7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(km[0], km[1]); ctx.lineTo(hx, hy); ctx.stroke();
      ctx.fillStyle = '#7fa6ff'; ctx.beginPath();
      ctx.moveTo(hx + Math.cos(ang) * r * 1.6, hy + Math.sin(ang) * r * 1.6);
      ctx.lineTo(hx + Math.cos(ang + 2.4) * r * 1.4, hy + Math.sin(ang + 2.4) * r * 1.4);
      ctx.lineTo(hx + Math.cos(ang - 2.4) * r * 1.4, hy + Math.sin(ang - 2.4) * r * 1.4);
      ctx.closePath(); ctx.fill();
    }
    // 北目城（伊達の金の点）・福島城（取れない上杉の城＝緑の輪）
    ctx.fillStyle = '#e8c35a'; ctx.strokeStyle = '#1b1408'; ctx.lineWidth = r * 0.35;
    ctx.beginPath(); ctx.arc(km[0], km[1], r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#bfe8c4'; ctx.lineWidth = r * 0.45;
    ctx.beginPath(); ctx.arc(fk[0], fk[1], r * 1.3, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#3f7d4a'; ctx.beginPath(); ctx.arc(fk[0], fk[1], r * 0.6, 0, Math.PI * 2); ctx.fill();
    if (t < LAG + PUSH + HOLD + BACK + 2500) box.raf = requestAnimationFrame(draw);
  }
  draw(t0);
}
