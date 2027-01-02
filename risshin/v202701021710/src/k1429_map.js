// K1429（kaito 12/24「地図もチープだから」・手本＝信長の野望の地図）：天下の地図の平らな方（japan.js の 2D）を、実の日本の地形の絵にする。
//   地：assets/map3d/kuni/（国土地理院の標高・写真・水域から tools/k1429_map/ が焼いた、山の陰・田・森・川・海の深さ・白波）。
//   国の色は薄い塗りと縁の線、城は小さな城の絵（tools/build_k1429_castles.mjs）、街道は谷を縫う道、名の札は重ならない所だけ。
//   城の位置は実の所在地（place.json）。押せる所・情報・操作は前と同じ。描くのは動かした時だけ。?k1429=0 で前
import { K1429 } from './k1429_face.js';
import { isEn, tr } from './i18n.js';
// K1474：英語の時は地図の城・家・国の名も英語で（?try=1 の裏・?k1474=0 で前）
const EN = isEn() && typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1474'), nm = (n) => (EN ? tr(n).replace(/ (Castle|clan)$/, '') : n);
export { K1429 };
const BASE = typeof document === 'undefined' ? '' : new URL('../assets/map3d/kuni/', import.meta.url).href;
export const GW = 1037, GH = 1080;                 // 地図の広さ（単位。前の升と同じ）
const RW = 519, RH = 540;                          // 受け持ちの地の絵（二単位で一画素）
const LV = { a: { un: 48, px: 12 }, b: { un: 144, px: 4 } };
const SERIF = '"Shippori Mincho B1", "Hiragino Mincho ProN", serif', SANS = '"Hiragino Sans", "Noto Sans JP", sans-serif';
const img = (n) => new Promise((ok, ng) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = () => ng(new Error(n)); im.src = BASE + n; });
let BASEP = null;
export const loadBase = () => BASEP || (BASEP = Promise.all([fetch(BASE + 'place.json').then((r) => { if (!r.ok) throw new Error('place.json'); return r.json(); }), img('near.webp'), img('sea.webp'), img('all.webp'), img('castles.webp'), img('hgt.webp')]).then(([place, near, sea, all, cas, hgt]) => {
  const c = document.createElement('canvas'); c.width = RW; c.height = RH; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(near, 0, 0);
  const d = g.getImageData(0, 0, RW, RH).data, R = [0, 1, 2].map((k) => { const a = new Uint8Array(RW * RH); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + k]; return a; });
  return { place, ras: { hoi: R[0], nagashino: R[1] }, prov: R[2], sea, all, cas, hgt, wave: wavePat() };
}).catch((e) => { BASEP = null; throw e; }));
// さざ波の目（継ぎ目の無い 256 の一枚）
function wavePat() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.lineCap = 'round';
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 260; i++) { const x = r() * 256, y = r() * 256, w = 5 + r() * 15, h = 1 + r() * 2.2; g.strokeStyle = r() < 0.6 ? `rgba(205,232,240,${0.05 + r() * 0.10})` : `rgba(4,22,42,${0.06 + r() * 0.12})`; g.lineWidth = 0.7 + r() * 0.8;
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { if (x + dx > 280 || x + dx < -40 || y + dy > 270 || y + dy < -14) continue; g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + w / 2, y + dy - h, x + dx + w, y + dy); g.stroke(); } }
  return c;
}
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

// h：japan.js の中の関数と値（view・sel・hover・家の色・見込み・危うさ など）
export function flatMap(h) {
  const { D, J, P, cv, view } = h; let ctx = cv.getContext('2d'), SN = null;   // SN（K1858）：寄る前に一枚の絵へ描いておく時の広さ
  let B = null, dead = false, pos = {}, clans = [], provPath = null, roads = null, roadOf = new Map(), anchors = [], ver = 0;
  const tint = {};                                  // 家の色：地形の上で見分けやすい、明るい塗り
  for (const [id, css] of Object.entries(D.ink)) { const [H, s] = h.hsl(D.clans[id].name === '島津家' ? '#666' : D.clans[id].color || css); tint[id] = `hsl(${Math.round(H)},${Math.round(Math.max(0.08, Math.min(0.62, s * 0.95)) * 100)}%,54%)`; }
  const raw = new Map(), comp = new Map(), small = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const at = (c) => pos[c.id] || [c.c, c.r];
  const redraw = () => { if (!dead) h.dirty(); };

  // 受け持ちの地の絵から、囲いの線（単位の座標）を作る
  const outline = (hit) => {
    let x0 = RW, y0 = RH, x1 = -1, y1 = -1;
    for (let y = 0, i = 0; y < RH; y++) for (let x = 0; x < RW; x++, i++) if (hit(i)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return null;
    const w = x1 - x0 + 7, hh = y1 - y0 + 7, F = new Float32Array(w * hh); let n = 0, sx = 0, sy = 0;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (hit(y * RW + x)) { F[(y - y0 + 3) * w + x - x0 + 3] = 1; n++; sx += x; sy += y; }
    const p = new Path2D();
    for (const { P: L } of h.contours(h.blur(F, w, hh), w, hh, 0.5)) { L.forEach(([x, y], i) => { const X = (x + x0 - 3 + 0.5) * 2, Y = (y + y0 - 3 + 0.5) * 2; if (i) p.lineTo(X, Y); else p.moveTo(X, Y); }); p.closePath(); }
    return { p, box: [x0 * 2 - 4, y0 * 2 - 4, x1 * 2 + 6, y1 * 2 + 6], n };
  };
  const paint = () => {
    if (!B) return;
    const near = B.ras[J.scn], own = new Int16Array(RW * RH).fill(-1), ids = new Set();
    for (let i = 0; i < near.length; i++) if (near[i] < 255) { const c = D.castles[near[i]]; if (c) { own[i] = J.own[c.id]; ids.add(own[i]); } }
    clans = [...ids].map((id) => ({ id, ...outline((i) => own[i] === id) })).filter((c) => c.p).sort((a, b) => (a.id === P) - (b.id === P));
    if (!provPath) { provPath = new Path2D(); const seen = new Set(B.prov); for (const v of seen) if (v < 255) { const o = outline((i) => B.prov[i] === v); if (o) provPath.addPath(o.p); } }
    // 家の名を置く所：続いた領地の、縁からいちばん深い所
    const dep = new Uint8Array(RW * RH), Q = [];
    for (let i = 0; i < own.length; i++) if (own[i] >= 0) { const x = i % RW; if (x < 1 || x > RW - 2 || own[i - 1] !== own[i] || own[i + 1] !== own[i] || own[i - RW] !== own[i] || own[i + RW] !== own[i]) { dep[i] = 1; Q.push(i); } }
    for (let k = 0; k < Q.length; k++) { const i = Q[k]; for (const j of [i - 1, i + 1, i - RW, i + RW]) if (own[j] === own[i] && !dep[j] && own[i] >= 0) { dep[j] = Math.min(250, dep[i] + 1); Q.push(j); } }
    const best = {}; for (let i = 0; i < own.length; i++) if (own[i] >= 0) { const b = best[own[i]]; if (!b || dep[i] > b[0]) best[own[i]] = [dep[i], i]; }
    anchors = Object.entries(best).map(([id, [d, i]]) => ({ id: +id, d, x: (i % RW) * 2 + 1, y: Math.floor(i / RW) * 2 + 1, n: clans.find((c) => c.id === +id)?.n || 0 })).sort((a, b) => (b.id === P) - (a.id === P) || b.n - a.n);
    for (const c of comp.values()) c.cv.width = 0; comp.clear(); ver++; redraw();
  };
  loadBase().then((b) => {
    if (dead) return; B = b; const q = b.place[J.scn] || b.place.hoi; pos = q.pos;
    roads = { land: new Path2D(), sea: new Path2D() };
    for (const [a, c, L] of q.road) {
      const pts = []; for (let i = 0; i < L.length; i += 2) pts.push([Math.abs(L[i]), L[i + 1], L[i] < 0]);
      roadOf.set(a + '_' + c, pts); roadOf.set(c + '_' + a, pts.slice().reverse());
      for (let i = 1; i < pts.length; i++) { const p = pts[i - 1][2] && pts[i][2] ? roads.sea : roads.land; p.moveTo(pts[i - 1][0], pts[i - 1][1]); p.lineTo(pts[i][0], pts[i][1]); }
    }
    paint(); h.ready();
  }).catch((e) => { console.warn('K1429 の地図の素材が読めない → 前の地図', e); if (!dead) h.fail(); });

  // ---------------- 地の一枚（絵＋国の色＋境の線） ----------------
  const season = () => h.when().season;
  const dress = (g, n, un, px, ux, uy, im, sx, sy, sw) => {
    g.clearRect(0, 0, n, n); g.drawImage(im, sx, sy, sw, sw, 0, 0, n, n);
    g.globalCompositeOperation = 'source-atop'; g.setTransform(px, 0, 0, px, -ux * px, -uy * px); g.lineJoin = 'round';
    const ss = { 春: 'rgba(255,214,222,.05)', 秋: 'rgba(196,112,38,.13)', 冬: 'rgba(236,243,250,.24)' }[season()]; if (ss) { g.fillStyle = ss; g.fillRect(ux, uy, un, un); }
    const share = Math.min(1, (h.count(P) / Math.max(1, D.castles.length)) * 2), hit = clans.filter(({ box: b }) => b[2] > ux && b[0] < ux + un && b[3] > uy && b[1] < uy + un);
    for (const c of hit) { const me = c.id === P;
      g.fillStyle = tint[c.id] || '#888'; g.globalAlpha = me ? 0.15 + 0.1 * share : 0.12; g.fill(c.p);
      g.save(); g.clip(c.p); g.strokeStyle = tint[c.id] || '#888'; for (const [w, a] of [[9, 0.13], [5, 0.2], [2.2, 0.42]]) { g.globalAlpha = a; g.lineWidth = w; g.stroke(c.p); } g.restore(); }
    g.globalAlpha = 0.34; g.strokeStyle = '#f4ecd4'; g.lineWidth = Math.max(0.28, 1 / px); g.setLineDash([1.6, 1.4]); g.stroke(provPath); g.setLineDash([]);
    g.globalAlpha = 0.72; g.strokeStyle = '#17130c'; g.lineWidth = Math.max(0.62, 1.6 / px); for (const c of hit) g.stroke(c.p);
    const me = hit.find((c) => c.id === P); if (me) { g.globalAlpha = 1; g.strokeStyle = '#ffd772'; g.lineWidth = Math.max(0.55, 1.5 / px); g.stroke(me.p); }
    g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over';
  };
  const mk = (n) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  let budget = 0, tick = 0;
  const tileOf = (k) => {   // 仕上がった一枚。まだなら null（読みに行く）
    const e = comp.get(k), key = ver + season();
    if (e && e.key === key) { e.t = tick; return e.cv; }
    let r = raw.get(k);
    if (!r) { r = { im: null, none: false }; raw.set(k, r); if (!TILES || TILES.has(k)) img(k + '.webp').then((im) => { r.im = im; redraw(); }).catch(() => { r.none = true; }); else r.none = true; }
    if (r.none) return false; if (!r.im) return null;
    if (budget <= 0) { redraw(); return null; } budget--;
    const { un, px } = LV[k[0]], [i, j] = k.slice(1).split('_').map(Number), n = un * px, c = e || { cv: mk(n) }; c.key = key; c.t = tick; dress(c.cv.getContext('2d'), n, un, px, i * un, j * un, r.im, 0, 0, n); comp.set(k, c);
    return c.cv;
  };
  const whole = () => {   // 全国の一枚（四つに分けて仕上げる）
    const key = ver + season(); let e = comp.get('all');
    if (!e || e.key !== key) { e = e || { cv: mk(4) }; e.key = key; const c = e.cv; c.width = GW * 2; c.height = GH * 2; const g = c.getContext('2d'), un = 540, t = mk(un * 2);
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { dress(t.getContext('2d'), un * 2, un, 2, i * un, j * un, B.all, i * un * 2, j * un * 2, un * 2); g.drawImage(t, i * un * 2, j * un * 2); } t.width = 0; comp.set('all', e); }
    e.t = 1e9; return e.cv;
  };

  // ---------------- 大きさ ----------------
  const pic = () => view.s >= 1.9;                                   // 城の絵を出す寄り（引いた時は紋の丸）
  const R = (c) => (pic() ? Math.max(15, Math.min(27, view.s * 4.6)) : Math.max(3.6, Math.min(9, 2.4 + view.s * 3.2))) * (c.hq ? 1.25 : 1);
  const xy = (c) => { const [x, y] = at(c); return [view.ox + x * view.s, view.oy + y * view.s]; };
  const clampView = () => { const w = h.W(), hh = h.H(), s = view.s; view.ox = Math.max(w * 0.55 - 800 * s, Math.min(w * 0.45 - 30 * s, view.ox)); view.oy = Math.max(hh * 0.55 - 1075 * s, Math.min(hh * 0.45 - 215 * s, view.oy)); };

  const mon = (id, x, y, r, gold) => {
    const cl = D.clans[id] || {}, mk2 = h.monOf(cl.name);
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = D.ink[id] || '#777'; ctx.fill();
    if (r >= 6.5) { if (mk2) { ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - 1, 0, 7); ctx.clip(); ctx.drawImage(h.monImage(mk2), x - r + 1, y - r + 1, r * 2 - 2, r * 2 - 2); ctx.restore(); } else { ctx.fillStyle = '#fbf3df'; ctx.font = `700 ${Math.round(r * 1.2)}px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(cl.crest || (cl.name || '？')[0], x, y + 0.5); } }
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.lineWidth = gold ? 2 : 1.3; ctx.strokeStyle = gold ? '#ffd772' : 'rgba(12,10,8,.9)'; ctx.stroke();
  };
  const ringAt = (x, y, r, col, w, dash) => { ctx.save(); ctx.lineWidth = w + 2.4; ctx.strokeStyle = 'rgba(0,0,0,.35)'; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.62, 0, 0, 7); ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); ctx.restore(); };
  const RED = '#ff5238', GOLD = '#ffdc7c';

  const draw = () => {
    tick++; const dpr = SN ? SN.dpr : Math.min(2, window.devicePixelRatio || 1), w = SN ? SN.w : h.W(), hh = SN ? SN.h : h.H();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1;
    if (!B) { ctx.fillStyle = '#123a5c'; ctx.fillRect(0, 0, w, hh); return; }
    if (!SN) clampView(); const s = view.s, X = (u) => view.ox + u * s, Y = (v) => view.oy + v * s;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    // 海と、さざ波
    const x0 = X(0), x1 = X(GW), y0 = Y(0), y1 = Y(GH);
    ctx.drawImage(B.sea, x0, y0, x1 - x0, y1 - y0);
    const flip = (x, y, fx, fy) => { ctx.save(); ctx.translate(x, y); ctx.scale(fx, fy); ctx.drawImage(B.sea, 0, 0, x1 - x0, y1 - y0); ctx.restore(); };   // 外は鏡に写して続ける
    if (x0 > 0) flip(x0 + 1, y0, -1, 1); if (x1 < w) flip(x1 * 2 - x0 - 1, y0, -1, 1);
    if (y0 > 0) { ctx.fillStyle = '#bcc8cc'; ctx.fillRect(0, 0, w, y0 + 1); } if (y1 < hh) { const y = y1 * 2 - y0 - 1; flip(x0, y, 1, -1); if (x0 > 0) flip(x0 + 1, y, -1, -1); if (x1 < w) flip(x1 * 2 - x0 - 1, y, -1, -1); }
    if (s > 1.1) { const k = Math.max(0.6, Math.min(1.5, s / 4)); ctx.save(); ctx.globalAlpha = Math.min(1, (s - 1.1) / 1.4); const p = ctx.createPattern(B.wave, 'repeat'); p.setTransform(new DOMMatrix([k, 0, 0, k, view.ox % (256 * k), view.oy % (256 * k)])); ctx.fillStyle = p; ctx.fillRect(0, 0, w, hh); ctx.restore(); }
    // 陸
    const q = s * dpr, lv = q >= 6.4 ? 'a' : q >= 2.3 ? 'b' : null; budget = lv === 'a' ? 5 : 3;
    if (!lv) ctx.drawImage(whole(), x0, y0, x1 - x0, y1 - y0);
    else { const { un } = LV[lv], ia = Math.max(0, Math.floor(-view.ox / s / un)), ib = Math.min(Math.ceil(GW / un) - 1, Math.floor((w - view.ox) / s / un)), ja = Math.max(0, Math.floor(-view.oy / s / un)), jb = Math.min(Math.ceil(GH / un) - 1, Math.floor((hh - view.oy) / s / un));
      for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) { const t = tileOf(`${lv}${i}_${j}`); if (t === false) continue; const ax = Math.round(X(i * un) * dpr) / dpr, ay = Math.round(Y(j * un) * dpr) / dpr, bx = Math.round(X((i + 1) * un) * dpr) / dpr, by = Math.round(Y((j + 1) * un) * dpr) / dpr;
        if (t) ctx.drawImage(t, ax, ay, bx - ax, by - ay); else { const W0 = whole(), a = i * un * 2, b = j * un * 2, ww = Math.min(un * 2, W0.width - a), wh = Math.min(un * 2, W0.height - b); if (ww > 0 && wh > 0) ctx.drawImage(W0, a, b, ww, wh, ax, ay, ww / 2 * s, wh / 2 * s); } }
      const cap = (ib - ia + 1) * (jb - ja + 1) + (small ? 6 : 24); if (comp.size > cap) for (const [k, c] of [...comp].filter(([, c]) => c.t < tick).sort((a, b) => a[1].t - b[1].t).slice(0, comp.size - cap)) { c.cv.width = 0; comp.delete(k); raw.delete(k); } }
    // 街道
    if (s >= 1) { ctx.save(); ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * view.ox, dpr * view.oy); ctx.lineCap = ctx.lineJoin = 'round'; const a = Math.min(1, (s - 0.8) / 1.4), t = Math.max(1, Math.min(2.1, s * 0.42));
      ctx.globalAlpha = 0.55 * a; ctx.strokeStyle = '#2a2114'; ctx.lineWidth = (t + 1.8) / s; ctx.stroke(roads.land); ctx.globalAlpha = 0.95 * a; ctx.strokeStyle = '#e9d6a4'; ctx.lineWidth = t / s; ctx.stroke(roads.land);
      ctx.globalAlpha = 0.6 * a; ctx.strokeStyle = '#d8f0f6'; ctx.lineWidth = Math.max(1, t * 0.8) / s; ctx.setLineDash([5 / s, 5 / s]); ctx.stroke(roads.sea); ctx.restore(); }
    // 攻め口：味方の城から敵の城へ、道なりの朱の線
    const sel = h.sel(), hover = h.hover(), tg = new Map(); for (const c of D.castles) { const f = h.attackable(c); if (f) tg.set(c.id, f); }
    const front = (f, c, on) => { const L = roadOf.get(f.id + '_' + c.id); if (!L) return; const pts = L.map(([u, v]) => [X(u), Y(v)]), end = R(c) * (pic() ? 1.25 : 1.4) + 4; while (pts.length > 2 && Math.hypot(pts[pts.length - 1][0] - X(at(c)[0]), pts[pts.length - 1][1] - Y(at(c)[1])) < end) pts.pop();
      const [ex, ey] = pts[pts.length - 1], [px, py] = pts[pts.length - 2] || pts[0], l = Math.hypot(ex - px, ey - py) || 1, ux = (ex - px) / l, uy = (ey - py) / l; ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
      ctx.strokeStyle = 'rgba(40,6,2,.6)'; ctx.lineWidth = on ? 7 : 4.6; ctx.stroke(); ctx.strokeStyle = on ? '#ff6a4a' : RED; ctx.lineWidth = on ? 4 : 2.4; if (!on) ctx.setLineDash([7, 6]); ctx.stroke(); ctx.setLineDash([]);
      if (s >= 1.6 || on) { const z = on ? 12 : 8; ctx.beginPath(); ctx.moveTo(ex + ux * z, ey + uy * z); ctx.lineTo(ex - uy * z * 0.62, ey + ux * z * 0.62); ctx.lineTo(ex + uy * z * 0.62, ey - ux * z * 0.62); ctx.closePath(); ctx.fillStyle = on ? '#ff6a4a' : RED; ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(40,6,2,.7)'; ctx.stroke(); } ctx.restore(); };
    for (const [id, f] of tg) if (!sel || id !== sel.id) front(f, D.byId[id], false);
    if (sel && tg.has(sel.id)) front(tg.get(sel.id), sel, true);

    // 名の札の置き場を先に決める（大事な城から。どれも重ならない所だけ）
    const vis = D.castles.map((c) => { const [x, y] = xy(c); return { c, x, y, r: R(c), k: h.rank(c, tg) }; }).filter((o) => o.x > -40 && o.y > -40 && o.x < w + 40 && o.y < hh + 40);
    const boxes = [], cross = (b) => boxes.some((a) => b[0] < a[0] + a[2] && b[0] + b[2] > a[0] && b[1] < a[1] + a[3] && b[1] + b[3] > a[1]);
    const P2 = pic(); for (const o of vis) boxes.push(o.b = P2 ? [o.x - o.r * 0.9, o.y - o.r * 1.0, o.r * 1.8, o.r * 1.55] : [o.x - o.r, o.y - o.r, o.r * 2, o.r * 2]);
    const plates = [];
    for (const o of [...vis].sort((a, b) => b.k - a.k || a.y - b.y)) {
      const c = o.c, big = o.k >= 4; if (s < 1.9 && o.k < 3) continue;
      ctx.font = `${big ? 700 : 600} 13px ${SERIF}`; const od = tg.has(c.id) ? h.odds(c) : null, tw = ctx.measureText(nm(c.name)).width; let ow = 0; if (od) { ctx.font = `700 12px ${SANS}`; ow = ctx.measureText(od[0]).width + 10; }
      const pw = 23 + tw + 7 + ow, ph = 20, lo = o.y + o.r * (P2 ? 0.62 : 1.0) + 2, up = o.y - o.r * (P2 ? 1.12 : 1.0) - ph - 2, side = o.r * (P2 ? 1.0 : 1.1) + 2;
      const at4 = [[o.x - pw / 2, lo], [o.x - pw / 2, up], [o.x + side, o.y - ph / 2], [o.x - side - pw, o.y - ph / 2], [o.x - pw * 0.2, lo], [o.x - pw * 0.8, lo], [o.x - pw * 0.2, up], [o.x - pw * 0.8, up]];
      let b = at4.map(([a, d]) => [a, d, pw, ph]).find((q2) => !cross(q2)); if (!b && c === sel) b = [at4[0][0], at4[0][1], pw, ph];
      if (b) { boxes.push(b); plates.push({ o, b, ow, od, tw }); o.named = true; }
    }
    // 国の名・家の名：城の札の無い所へ、地に刷った字のように
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const a of anchors) { const cl = D.clans[a.id], size = Math.sqrt(a.n) * 2 * s; if (!cl || size < (a.id === P ? 40 : 62)) continue; const fs = Math.max(15, Math.min(40, size * 0.155)), sp = fs * 0.28; ctx.font = `800 ${fs}px ${SERIF}`; const tw = ctx.measureText(nm(cl.name)).width + sp * nm(cl.name).length;
      const cx = X(a.x), cy = Y(a.y), rad = a.d * 2 * s; let hitb = null; for (const [i, j] of [[0, 0], [0, -0.35], [0, 0.35], [0, -0.7], [0, 0.7], [-0.5, 0], [0.5, 0], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5], [0, 1], [0, -1]]) { const b = [cx + i * rad - tw / 2, cy + j * rad - fs * 0.6, tw, fs * 1.2]; if (b[0] < 6 || b[0] + b[2] > w - 6 || b[1] < 62 || b[1] + b[3] > hh - 8) continue; if (!cross(b)) { hitb = b; break; } }
      if (!hitb) continue; boxes.push(hitb); ctx.save(); ctx.letterSpacing = sp.toFixed(1) + 'px'; const mx = hitb[0] + tw / 2 + sp / 2, my = hitb[1] + fs * 0.6; ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 6; ctx.lineWidth = Math.max(3, fs * 0.15); ctx.strokeStyle = 'rgba(16,14,8,.62)'; ctx.strokeText(nm(cl.name), mx, my); ctx.shadowBlur = 0; ctx.fillStyle = a.id === P ? '#ffe39a' : '#fbf4e2'; ctx.globalAlpha = 0.94; ctx.fillText(nm(cl.name), mx, my); ctx.restore(); }
    if (s >= 1.9) { const fs = Math.max(13, Math.min(18, s * 3.2)); ctx.font = `600 ${fs}px ${SERIF}`; h.provinces.forEach((p, i) => { const [u, v] = B.place.prov[i], tw = nm(p.name).length * fs * (EN ? 0.62 : 1.25), x = X(u), y = Y(v); for (const dy of [0, -fs * 1.3, fs * 1.3]) { const b = [x - tw / 2, y + dy - fs * 0.6, tw, fs * 1.2]; if (b[0] < 0 || b[1] < 0 || b[0] + tw > w || b[1] + b[3] > hh) return; if (cross(b)) continue; boxes.push(b); ctx.save(); ctx.letterSpacing = (fs * 0.25).toFixed(1) + 'px'; ctx.lineJoin = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,24,12,.5)'; ctx.strokeText(nm(p.name), x, y + dy); ctx.fillStyle = 'rgba(246,240,220,.82)'; ctx.fillText(nm(p.name), x, y + dy); ctx.restore(); break; } }); }

    // 城
    const N = B.cas.height, KI = { hira: 1, yama: 2, toride: 3 };
    for (const o of [...vis].sort((a, b) => (a.c === sel) - (b.c === sel) || a.y - b.y)) { const { c, x, y, r } = o, cl = J.own[c.id], t = tg.has(c.id);
      if (P2) {
        if (t) ringAt(x, y + r * 0.1, r * 1.12, RED, 2.4, [7, 5]); if (c === sel) ringAt(x, y + r * 0.1, r * 1.3, GOLD, 3); else if (c === hover) ringAt(x, y + r * 0.1, r * 1.25, '#fff', 2);
        const z = r * 2.36; ctx.drawImage(B.cas, (c.hq && c.type !== 'yama' ? 0 : KI[c.type] ?? 1) * N, 0, N, N, x - z / 2, y - z * 0.53, z, z);
        if (!o.named) mon(cl, x, y + r * 0.66, 8, c.hq || cl === P);
      } else { if (t) ringAt(x, y, r + 4, RED, 2, [4, 3]); if (c === sel) { ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = GOLD; ctx.stroke(); } mon(cl, x, y, r, c.hq || cl === P); }
    }
    // 名の札：家の紋・名・勝ち目
    for (const { o, b, ow, od } of plates) { const c = o.c, me = J.own[c.id] === P, on = c === sel, [bx, by, bw, bh] = b;
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1; rr(ctx, bx, by, bw, bh, 3); ctx.fillStyle = on ? 'rgba(74,44,10,.96)' : 'rgba(18,16,13,.84)'; ctx.fill(); ctx.restore();
      ctx.fillStyle = D.ink[J.own[c.id]] || '#777'; ctx.fillRect(bx + 2, by + bh - 2, bw - 4, 2); if (on || me || c.hq) { rr(ctx, bx + 0.5, by + 0.5, bw - 1, bh - 1, 3); ctx.lineWidth = on ? 2 : 1; ctx.strokeStyle = on ? GOLD : me ? 'rgba(255,215,114,.85)' : 'rgba(233,214,164,.55)'; ctx.stroke(); }
      mon(J.own[c.id], bx + 11, by + bh / 2, 8, c.hq); ctx.font = `${o.k >= 4 ? 700 : 600} 13px ${SERIF}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = on || me ? '#ffe39a' : '#f7efdc'; ctx.fillText(nm(c.name), bx + 23, by + bh / 2);
      if (od) { ctx.fillStyle = od[1] === 'good' ? '#2f7a34' : od[1] === 'even' ? '#8a6414' : '#a3301c'; ctx.fillRect(bx + bw - ow, by, ow, bh); ctx.fillStyle = '#fff'; ctx.font = `700 12px ${SANS}`; ctx.textAlign = 'center'; ctx.fillText(od[0], bx + bw - ow / 2, by + bh / 2 + 0.5); }
    }
    // 印：守りの固さ・落ちた城・危ない城
    for (const { c, x, y, r } of vis) { const cl = J.own[c.id], ty = y - r * (P2 ? 0.98 : 1) - 4;
      if (cl === P && s >= 2.6) for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - 8 + i * 8, ty, 3, 0, 7); ctx.fillStyle = i < (J.fort[c.id] || 0) ? '#ffd45e' : 'rgba(20,18,14,.55)'; ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#1b1510'; ctx.stroke(); }
      if (J.fallen[c.id] === J.turn && J.turn > 0) { if (P2) for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(30,26,24,${0.42 - i * 0.06})`; ctx.beginPath(); ctx.arc(x + r * 0.2 + i * 3.5, y - r * 0.5 - i * 7, r * 0.22 + i * 2.2, 0, 7); ctx.fill(); } h.stamp(x + r * 0.8, y - r * 0.2, '落', cl === P ? '#b8402a' : '#2a2017'); }
      if (cl === P) { if (J.threats.some((t) => t.to === c.id)) h.stamp(x - r * 0.8 - 16, y - r * 0.2, '急', '#c8301a'); else if (P2 && h.danger(c) >= 2) h.stamp(x - r * 0.8 - 16, y - r * 0.2, '危', '#9b3524', true); } }
    // 軍勢の動き（矢印と駒は前のまま）
    for (const m of J.moves || []) h.drawMove(m);
    if (hover && hover !== sel) h.tip(hover);
    if (SN) return;
    // 方位
    ctx.save(); ctx.translate(w - 40, hh - 50); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 4; ctx.strokeStyle = 'rgba(247,239,220,.9)'; ctx.fillStyle = '#f7efdc'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(4, 0); ctx.lineTo(0, 13); ctx.lineTo(-4, 0); ctx.closePath(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(4, 0); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill(); ctx.font = `600 13px ${SERIF}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(EN ? 'N' : '北', 0, -17); ctx.restore();
  };
  // K1858（あいみ 12/30「地図が近づく前にカクカクなるからそれやめて」）：寄る動きの前に、要る地の絵を全部仕上げて一枚の絵に描いておく。
  //   一枚仕上げるごとに画面へ手を返す。x0・y0＝左上（地図の単位）、s＝倍率、w・hh＝広さ（px）
  const picture = async (x0, y0, s, w, hh, dpr, until, alive) => {
    const lv = s * dpr >= 6.4 ? 'a' : s * dpr >= 2.3 ? 'b' : null, rest = () => new Promise((ok) => setTimeout(ok, 0)), left = () => until - performance.now();
    whole(); await rest();
    if (lv) { const { un } = LV[lv], keys = [];
      for (let j = Math.max(0, Math.floor(y0 / un)); j <= Math.min(Math.ceil(GH / un) - 1, Math.floor((y0 + hh / s) / un)); j++) for (let i = Math.max(0, Math.floor(x0 / un)); i <= Math.min(Math.ceil(GW / un) - 1, Math.floor((x0 + w / s) / un)); i++) { const k = `${lv}${i}_${j}`; if (TILES.has(k)) keys.push(k); }
      budget = 0; for (const k of keys) tileOf(k);
      while (alive() && left() > 0 && keys.some((k) => { const r = raw.get(k); return r && !r.im && !r.none; })) await new Promise((ok) => setTimeout(ok, 16));
      let t0 = performance.now(); for (const k of keys) { if (!alive()) return null; if (left() < 0) break; budget = 1; tileOf(k); if (performance.now() - t0 > 6) { await rest(); t0 = performance.now(); } } budget = 0; }
    if (!alive()) return null;
    const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(hh * dpr);
    const keep = [ctx, view.ox, view.oy, view.s]; ctx = c.getContext('2d'); SN = { w, h: hh, dpr }; view.s = s; view.ox = -x0 * s; view.oy = -y0 * s;
    try { draw(); } finally { SN = null; [ctx, view.ox, view.oy, view.s] = keep; }
    await rest(); return alive() ? c : null;
  };
  return { draw, paint, picture, clamp: clampView, at, R, bounds: [30, 235, 800, 1070], dispose() { dead = true; for (const c of comp.values()) c.cv.width = 0; comp.clear(); raw.clear(); } };
}
// 焼いてある一枚の名（無い所＝海。読みに行かない）
const TILES = new Set('a0_17 a0_18 a0_19 a0_20 a10_12 a10_13 a10_14 a10_15 a10_16 a10_17 a11_11 a11_12 a11_13 a11_14 a11_15 a11_16 a12_10 a12_11 a12_12 a12_13 a12_14 a12_15 a12_16 a12_17 a13_10 a13_11 a13_12 a13_13 a13_14 a13_15 a13_16 a13_17 a13_18 a13_19 a13_4 a13_5 a13_6 a13_7 a13_8 a13_9 a14_10 a14_11 a14_12 a14_13 a14_14 a14_15 a14_16 a14_22 a14_4 a14_5 a14_6 a14_7 a14_8 a14_9 a15_10 a15_11 a15_12 a15_13 a15_3 a15_4 a15_5 a15_6 a15_7 a15_8 a15_9 a16_10 a16_3 a16_4 a16_8 a16_9 a1_16 a1_17 a1_18 a1_19 a1_20 a1_21 a1_22 a2_17 a2_18 a2_19 a2_20 a2_21 a2_22 a3_16 a3_17 a3_18 a3_19 a3_20 a3_21 a3_22 a4_15 a4_16 a4_17 a4_18 a4_19 a5_14 a5_15 a5_16 a5_17 a5_18 a5_19 a6_14 a6_15 a6_16 a6_17 a6_18 a7_15 a7_16 a7_17 a7_18 a8_14 a8_15 a8_16 a8_17 a8_18 a9_12 a9_13 a9_14 a9_15 a9_16 a9_17 a9_18 b0_5 b0_6 b0_7 b1_4 b1_5 b1_6 b1_7 b2_4 b2_5 b2_6 b3_3 b3_4 b3_5 b3_6 b4_1 b4_2 b4_3 b4_4 b4_5 b4_6 b4_7 b5_1 b5_2 b5_3 b5_4'.split(' '));
