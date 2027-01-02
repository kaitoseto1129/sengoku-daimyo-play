// 1/02 kaito「一個一個解禁していく感じ。マップ上で、織田編でも 600 円とかで解禁」「地図にしてから見せて」（docs/specs/tenka_tensho_0102.md の末・docs/specs/shop_map_0102.md）
//   織田編の地図の上で、章（国・地域の区切り）を一つずつ解禁する形の「絵」。?shop_map の旗の陰でだけ読まれる（旗が無ければこの紙は読まれない）。
//   ・開いた章（尾張）は明るく、まだの章は暗く、錠前の印と「600円」だけ（字は最小）
//   ・墨俣を勝った後に一度だけ「美濃を取りに行く 600円」の札
//   ・店に「織田編まとめ 1,200円」
//   店の品はまだ無い（1.18 の案・kaito の決め待ち）。買う釦は、この画面の間だけ章を明るくして見せるだけで、お金も戦の鍵も動かさない。
//   旗の形：?shop_map=1（戦選びの地図と墨俣の後の札に挟む）・?shop_map=map / fuda / mise（開いてすぐその一枚を出す）
import { PROVINCES } from './japan_data.js';
import { provinceShapes } from './campaign_map.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 章と戦（戦の場所は実の経度・緯度）。北陸の「ほか」は決め待ちなので、今は越前の二戦だけ
const CH = [
  { k: 'owari', name: '尾張', kuni: ['尾張'], b: [['inou', '稲生', 136.88, 35.205], ['okehazama', '桶狭間', 136.97, 35.053], ['moribe', '森部', 136.66, 35.325], ['sunomata', '墨俣', 136.688, 35.366]] },
  { k: 'mino', at: 0, name: '美濃', go: '美濃を取りに行く', kuni: ['美濃'], b: [['inabayama', '稲葉山', 136.782, 35.434], ['mitsukuri', '箕作', 136.175, 35.135], ['okawachi', '大河内', 136.466, 34.497]] },
  { k: 'omi', at: 1, name: '近江と越前', go: '近江と越前へ進む', kuni: ['近江'], b: [['kanegasaki', '金ヶ崎', 136.075, 35.664], ['anegawa', '姉川', 136.335, 35.417], ['nodafukushima', '野田福島', 135.475, 34.693], ['shiga', '志賀', 135.86, 35.034]] },
  { k: 'hiei', at: 0, name: '比叡山と浅井', go: '比叡山と浅井を攻める', kuni: [], b: [['hieizan', '比叡山', 135.841, 35.07], ['odani', '小谷', 136.277, 35.459], ['nagashima', '長島', 136.698, 35.09]] },
  { k: 'takeda', at: 2, name: '武田', go: '武田と戦いに行く', kuni: ['三河', '遠江'], b: [['mikatagahara', '三方ヶ原', 137.72, 34.76], ['tonezaka', '刀根坂', 136.13, 35.615], ['shitaragahara', '設楽原', 137.52, 34.92], ['iwamura', '岩村', 137.451, 35.36]] },
  { k: 'hokuriku', at: 1, name: '北陸', go: '北陸を取りに行く', kuni: ['越前'], b: [['echizen', '越前', 136.19, 35.73], ['echizen_ikko', '越前一向一揆', 136.25, 35.905]] },
];
const YEN = '600円', MATOME = { name: '織田編まとめ', price: '1,200円', was: '3,000円' }, SANPEN = { name: '三編まとめ', price: '2,800円' };
const open = new Set(['owari']);   // 開いた章。この画面の間だけ（保存しない）
const LOCK = '<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M6 9V6.5a4 4 0 0 1 8 0V9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><rect x="3.5" y="9" width="13" height="9" rx="2" fill="currentColor"/></svg>';
const SWORDS = '<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><g fill="none" stroke-linecap="round"><path d="M6 6 L23 23 M26 6 L9 23 M20 26 L26 20 M6 20 L12 26" stroke="#120d06" stroke-width="6.5"/><path d="M6 6 L23 23 M26 6 L9 23" stroke="currentColor" stroke-width="3"/><path d="M20 26 L26 20 M6 20 L12 26" stroke="currentColor" stroke-width="3.4"/></g></svg>';
const CSS = `<style id="smp-css">
.smp{position:fixed;inset:0;z-index:70;background:#05121f;color:var(--iro-washi,#efe6d2);font:15px/1.45 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif;overflow:hidden}
.smp *{box-sizing:border-box}.smp button{font:inherit;color:inherit;cursor:pointer;min-height:44px}
.smp canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.smp-back{position:absolute;top:max(8px,env(safe-area-inset-top));left:max(8px,env(safe-area-inset-left));width:44px;border-radius:50%;border:2px solid var(--iro-washi-0,#f4efe3);background:var(--iro-sumi,#0d1420);font-size:18px;padding:0;z-index:3}
.smp-mise{position:absolute;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));padding:0 20px;border-radius:4px;border:1px solid var(--iro-kin,#c9a95a);background:rgba(20,26,30,.86);font-size:16px;z-index:3}
.smp-dot{position:absolute;transform:translate(-50%,-22px);width:46px;padding:0;border:0;background:none;display:grid;justify-items:center;color:#f3d68a;z-index:2}
.smp-dot i{width:44px;height:44px;display:grid;place-items:center;font-style:normal}
.smp-dot b{font-size:12px;line-height:1.2;font-weight:700;color:#fff5e1;white-space:nowrap;text-shadow:0 0 3px #000,0 1px 2px #000,0 0 6px #000;margin-top:-8px}
.smp-dot.smp-done{color:#b89a5c}.smp-dot i{position:relative}.smp-dot.smp-next i::before{content:"";position:absolute;inset:0;width:44px;height:44px;border-radius:50%;background:radial-gradient(#ffe9a0cc,#ffc84a55 45%,#ffc84a00 70%);z-index:-1;animation:smp-p 1.6s ease-in-out infinite}
@keyframes smp-p{50%{transform:scale(1.25)}}
body.rm .smp-dot.smp-next i::before{animation:none}
.smp-lock{position:absolute;transform:translate(-50%,-50%);padding:0 6px;border:0;background:none;z-index:2;display:grid;place-items:center}
.smp-lock span{display:flex;align-items:center;gap:5px;height:30px;padding:0 10px 0 8px;border-radius:15px;border:1px solid #8a7350;background:rgba(9,12,16,.9);color:#f4efe3;font-size:15px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px #000c}
.smp-lock svg{color:#d9bd78}
.smp-veil{position:fixed;inset:0;z-index:9100;display:flex;align-items:center;justify-content:center;background:rgba(10,8,6,.78);padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(12px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));color:var(--iro-washi,#efe6d2);font:15px/1.5 var(--iro-ji,) "Noto Serif JP","Hiragino Mincho ProN",serif}
.smp-veil *{box-sizing:border-box}.smp-veil button{font:inherit;color:inherit;cursor:pointer;min-height:48px}
.smp-card{display:flex;gap:16px;align-items:stretch;width:min(620px,100%);max-height:100%;overflow:auto;padding:16px;border:1px solid #8a7350;border-radius:6px;background:linear-gradient(#1c1712,#0f0c09);box-shadow:0 8px 30px #000}
.smp-pics{flex:1.15;min-width:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:center}
.smp-pics img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:4px;background:#000}
.smp-pics img:first-child{grid-column:1/3}
.smp-say{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;justify-content:center}
.smp-say h2{margin:0;font-size:22px;line-height:1.3;color:#fff5e1}
.smp-say p{margin:0;font-size:15px;color:#d8cbb0}
.smp-buy{border:1px solid #e8c77a;border-radius:4px;background:#8a1f17;font-size:16px;font-weight:700;padding:6px 14px;margin-top:8px}
.smp-buy em{font-style:normal;margin-left:.6em;color:#ffe9a8}
.smp-later{border:1px solid #6d6558;border-radius:4px;background:none;font-size:16px;padding:6px 14px;color:#d8cbb0}
.smp-shop{width:min(760px,100%);max-height:100%;overflow:auto;display:grid;grid-template-columns:1fr 1.1fr;gap:12px 16px;padding:14px 16px;border:1px solid #8a7350;border-radius:6px;background:linear-gradient(#1c1712,#0f0c09);box-shadow:0 8px 30px #000}
.smp-shop header{grid-column:1/3;display:flex;align-items:center;gap:12px}
.smp-shop header h2{margin:0;font-size:20px;color:#fff5e1}
.smp-shop header button{margin-left:auto;width:44px;min-height:44px;border-radius:50%;border:1px solid #6d6558;background:none;font-size:18px;padding:0}
.smp-col{display:flex;flex-direction:column;gap:8px;min-width:0}
.smp-big{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;padding:12px 14px;border:1px solid #e8c77a;border-radius:6px;background:#8a1f17;flex:1;justify-content:center}
.smp-big b{font-size:18px}.smp-big em{font-style:normal;font-size:24px;font-weight:700;color:#ffe9a8;line-height:1.2}
.smp-big s{font-size:13px;color:#e6cfc6}
.smp-row{display:flex;align-items:center;gap:8px;text-align:left;padding:4px 12px;border:1px solid #5a4a32;border-radius:4px;background:#17130e;font-size:16px;width:100%}
.smp-row svg{color:#d9bd78;flex:none}.smp-row em{font-style:normal;margin-left:auto;font-weight:700;color:#ffe9a8;white-space:nowrap}
.smp-row.got{border-color:#3d362b;color:#b9b09c}.smp-row.got em{color:#b9b09c;font-weight:400}
@media (max-width:560px){.smp-card{flex-direction:column}.smp-shop{grid-template-columns:1fr}.smp-shop header{grid-column:1}}
</style>`;
function css() { if (!document.getElementById('smp-css')) document.head.insertAdjacentHTML('beforeend', CSS); }

let RIMG = null, RIMG_P = null;
function relief() {
  if (!RIMG_P) RIMG_P = new Promise((res) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { RIMG = im; res(im); }; im.onerror = () => res(null); im.src = new URL('../assets/map3d/relief_ll.webp', import.meta.url).href; });
  return RIMG_P;
}

// 地図の見方：尾張〜越前〜遠江が入る寄り。x＝経度×0.8・y＝−緯度（campaign_map.js の point と同じ）
function view(W, H) {
  const sc = Math.min(H / 1.95, W / 3.2), cx = 136.62 * 0.8, cy = -35.2;
  return { sc, X: (lon) => W / 2 + (lon * 0.8 - cx) * sc, Y: (lat) => H / 2 + (-lat - cy) * sc, ox: W / 2 - cx * sc, oy: H / 2 - cy * sc };
}
const kid = (name) => PROVINCES.find((p) => p.name === name)?.id;
// 国の形（升目の集まり）を小さく塗ってから引き伸ばし、濃さの境で切って角を丸める。開いた時に一度だけ
const ANA = [[137.66, 35.42, 0.12], [137.52, 35.36, 0.08], [137.82, 35.4, 0.09]];   // 国の表の穴（木曽の南。実には陸）
function mask(W, H, v, ids, ana) {
  const F = 8, s = document.createElement('canvas'); s.width = Math.ceil(W / F); s.height = Math.ceil(H / F);
  const g = s.getContext('2d'), P = provinceShapes();
  g.setTransform(v.sc / F, 0, 0, v.sc / F, v.ox / F, v.oy / F); g.fillStyle = '#fff';
  for (const id of ids) if (P[id]) g.fill(P[id]);
  if (ana) for (const [lon, lat, r] of ANA) { g.beginPath(); g.arc(lon * 0.8, -lat, r, 0, 7); g.fill(); }
  const m = document.createElement('canvas'); m.width = W; m.height = H;
  const q = m.getContext('2d', { willReadFrequently: true }); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high';
  q.drawImage(s, 0, 0, s.width * F, s.height * F);
  const im = q.getImageData(0, 0, W, H), d = im.data;
  for (let i = 3; i < d.length; i += 4) { const a = (d[i] / 255 - 0.4) / 0.2; d[i] = a <= 0 ? 0 : a >= 1 ? 255 : a * 255; }
  q.putImageData(im, 0, 0);
  return m;
}
const layer = (W, H, dpr) => { const c = document.createElement('canvas'); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; return [c, g]; };

function draw(cv, pos) {
  const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), v = view(W, H);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sea = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.6);
  sea.addColorStop(0, '#0c2f50'); sea.addColorStop(0.6, '#08203a'); sea.addColorStop(1, '#040d18'); ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);
  const land = mask(W, H, v, PROVINCES.map((p) => p.id), true);
  const img = (g) => { if (RIMG) g.drawImage(RIMG, v.X(128), v.Y(46), 18 * 0.8 * v.sc, 16 * v.sc); else { g.fillStyle = '#5f7350'; g.fillRect(0, 0, W, H); } };
  // 浅い海：海岸の外へ薄い青
  ctx.save(); ctx.shadowColor = '#3f86ad'; ctx.shadowBlur = 14; ctx.globalAlpha = 0.55; ctx.drawImage(land, 0, 0, W, H); ctx.restore();
  // 暗い地（まだ開いていない所）
  const [dc, dg] = layer(W, H, dpr);
  dg.drawImage(land, 0, 0, W, H); dg.globalCompositeOperation = 'source-in'; img(dg);
  dg.globalCompositeOperation = 'source-atop'; dg.fillStyle = 'rgba(5,9,15,.8)'; dg.fillRect(0, 0, W, H);
  ctx.drawImage(dc, 0, 0, W, H);
  // 明るい地（開いた章の国と、その戦の周り）
  const lit = mask(W, H, v, CH.filter((c) => open.has(c.k)).flatMap((c) => c.kuni.map(kid)).filter((x) => x != null));
  const lg0 = lit.getContext('2d');
  for (const c of CH) if (open.has(c.k)) for (const [, , lon, lat] of c.b) {
    const x = v.X(lon), y = v.Y(lat), r = v.sc * 0.2, g = lg0.createRadialGradient(x, y, r * 0.35, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); lg0.fillStyle = g; lg0.beginPath(); lg0.arc(x, y, r, 0, 7); lg0.fill();
  }
  lg0.globalCompositeOperation = 'destination-in'; lg0.drawImage(land, 0, 0);
  ctx.save(); ctx.shadowColor = '#ffd980'; ctx.shadowBlur = 18; ctx.globalAlpha = 0.8; ctx.drawImage(lit, 0, 0, W, H); ctx.restore();
  const [lc, lg] = layer(W, H, dpr);
  lg.drawImage(lit, 0, 0, W, H); lg.globalCompositeOperation = 'source-in'; img(lg);
  lg.globalCompositeOperation = 'source-atop'; lg.fillStyle = 'rgba(255,236,170,.1)'; lg.fillRect(0, 0, W, H);
  ctx.drawImage(lc, 0, 0, W, H);
  // 印：開いた章は金の道と点、まだの章は錠前から戦の場所へ細い線と暗い点
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const c of CH) {
    const on = open.has(c.k), pts = c.b.map(([, , lon, lat]) => [v.X(lon), v.Y(lat)]);
    if (on) {
      ctx.strokeStyle = 'rgba(18,13,6,.8)'; ctx.lineWidth = 4; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
      ctx.strokeStyle = '#e8c77a'; ctx.lineWidth = 2; ctx.setLineDash([1, 6]); ctx.stroke(); ctx.setLineDash([]);
      c.b.forEach(([id], i) => { const p = pos[id]; if (!p) return; const [x, y] = pts[i]; if (Math.hypot(p.x - x, p.y - y) > 6) { ctx.strokeStyle = 'rgba(255,245,225,.75)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(p.x, p.y); ctx.stroke(); } ctx.fillStyle = '#fff5e1'; ctx.strokeStyle = '#120d06'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 7); ctx.fill(); ctx.stroke(); });
    } else {
      const p = pos[c.k]; if (!p) continue;
      ctx.strokeStyle = 'rgba(217,189,120,.34)'; ctx.lineWidth = 1.2;
      for (const [x, y] of pts) { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x, y); ctx.stroke(); }
      for (const [x, y] of pts) { ctx.fillStyle = '#8b8577'; ctx.strokeStyle = '#05090f'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); ctx.stroke(); }
    }
  }
}

// 印の置き場：重なる印を押し離す（押せる所 44px・間 8px）
function place(W, H) {
  const v = view(W, H), it = [];
  for (const c of CH) {
    if (open.has(c.k)) for (const [id, , lon, lat] of c.b) it.push({ id, x: v.X(lon), y: v.Y(lat) + 8, rx: 27, ry: 33, hx: v.X(lon), hy: v.Y(lat) + 8 });
    else { const a = c.b[c.at], x = v.X(a[2]), y = v.Y(a[3]) - 24; it.push({ id: c.k, x, y, rx: 52, ry: 26, hx: x, hy: y }); }   // 錠前は章の名の元の戦のすぐ上
  }
  for (let n = 0; n < 80; n++) {
    for (let i = 0; i < it.length; i++) for (let j = i + 1; j < it.length; j++) {
      const a = it[i], b = it[j], dx = b.x - a.x, dy = b.y - a.y, px = a.rx + b.rx - Math.abs(dx), py = a.ry + b.ry - Math.abs(dy);
      if (px <= 0 || py <= 0) continue;
      if (px / (a.rx + b.rx) < py / (a.ry + b.ry)) { const s = (dx < 0 ? -1 : 1) * px / 2; a.x -= s; b.x += s; } else { const s = (dy < 0 ? -1 : 1) * py / 2; a.y -= s; b.y += s; }
    }
    for (const a of it) {
      a.x += (a.hx - a.x) * 0.04; a.y += (a.hy - a.y) * 0.04;
      a.x = Math.max(a.rx + 4, Math.min(W - a.rx - 4, a.x)); a.y = Math.max(a.ry + 4, Math.min(H - a.ry - 4, a.y));
      if (a.y < 62 + a.ry && (a.x < 62 + a.rx || a.x > W - 100 - a.rx)) a.y = 62 + a.ry;
    }
  }
  const pos = {}; for (const a of it) pos[a.id] = { x: a.x, y: a.y };
  return pos;
}

let mapEl = null, mapOpt = null;
function render() {
  if (!mapEl) return;
  const W = mapEl.clientWidth, H = mapEl.clientHeight, pos = place(W, H), o = mapOpt;
  const won = new Set((o.G?.history || []).filter((h) => h?.won && h.battleId).map((h) => h.battleId));
  let next = null;
  for (const c of CH) if (open.has(c.k)) for (const [id] of c.b) if (!next && !won.has(id)) next = id;
  mapEl.querySelectorAll('.smp-dot,.smp-lock').forEach((e) => e.remove());
  let h = '';
  for (const c of CH) {
    if (open.has(c.k)) for (const [id, nm] of c.b) { const p = pos[id]; h += `<button type="button" class="smp-dot${won.has(id) ? ' smp-done' : ''}${id === next ? ' smp-next' : ''}" data-b="${id}" style="left:${p.x.toFixed(1)}px;top:${(p.y - 8).toFixed(1)}px"><i>${SWORDS}</i><b>${esc(nm)}</b></button>`; }
    else { const p = pos[c.k]; h += `<button type="button" class="smp-lock" data-c="${c.k}" aria-label="${esc(c.name)}の章を開く ${YEN}" style="left:${p.x.toFixed(1)}px;top:${p.y.toFixed(1)}px"><span>${LOCK}${YEN}</span></button>`; }
  }
  mapEl.insertAdjacentHTML('beforeend', h);
  const cv = mapEl.querySelector('canvas');
  draw(cv, pos);
  if (!RIMG) relief().then((im) => { if (im && mapEl && cv.isConnected) draw(cv, pos); });
}

// 地図：開いた章は明るく、まだの章は暗く錠前と値段
export function openShopMap(o = {}) {
  css(); closeShopMap();
  mapOpt = o;
  mapEl = document.createElement('div'); mapEl.className = 'smp'; mapEl.setAttribute('role', 'dialog'); mapEl.setAttribute('aria-label', '織田編の地図');
  mapEl.innerHTML = '<canvas role="img" aria-label="尾張は開いている。ほかの章は錠前の印を押すと開ける"></canvas><button type="button" class="smp-back" aria-label="戻る">←</button><button type="button" class="smp-mise">店</button>';
  (o.mount || document.body).appendChild(mapEl);
  mapEl.addEventListener('click', (e) => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.classList.contains('smp-back')) { closeShopMap(); o.onBack?.(); }
    else if (t.classList.contains('smp-mise')) openMise();
    else if (t.dataset.c) openFuda(t.dataset.c);
    else if (t.dataset.b) { const r = (o.rows || []).find((r) => r.b?.id === t.dataset.b); if (r && o.onPick) { closeShopMap(); o.onPick(r); } }
  });
  const rs = () => render(); window.addEventListener('resize', rs); mapEl.__rs = rs;
  render();
  return closeShopMap;
}
export function closeShopMap() { if (mapEl) { window.removeEventListener('resize', mapEl.__rs); mapEl.remove(); mapEl = null; } }

function veil(html, label) {
  css(); document.querySelector('.smp-veil')?.remove();
  const el = document.createElement('div'); el.className = 'smp-veil'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', label);
  el.innerHTML = html; document.body.appendChild(el);
  el.addEventListener('click', (e) => { if (e.target === el) el.remove(); });
  return el;
}
// 買う釦：店の品がまだ無いので、章をこの画面の間だけ開いて地図を明るくする（お金も戦の鍵も動かさない）
function unlock(keys) { for (const k of keys) open.add(k); render(); }
const thumb = (id) => new URL(`../assets/thumbs/${id}.webp`, import.meta.url).href;

// 札：「美濃を取りに行く 600円」。章の終わりに一度だけ聞く
export function openFuda(k = 'mino') {
  const c = CH.find((c) => c.k === k) || CH[1];
  const el = veil(`<div class="smp-card"><div class="smp-pics">${c.b.slice(0, 3).map(([id]) => `<img src="${thumb(id)}" alt="" decoding="async">`).join('')}</div>
    <div class="smp-say"><h2>${esc(c.go)}</h2><p>${c.b.map((b) => esc(b[1])).join('・')}</p>
    <button type="button" class="smp-buy" data-buy>${esc(c.go)}<em>${YEN}</em></button><button type="button" class="smp-later" data-x>あとで</button></div></div>`, c.go);
  el.querySelector('[data-buy]').onclick = () => { el.remove(); unlock([c.k]); };
  el.querySelector('[data-x]').onclick = () => el.remove();
  return el;
}
// 墨俣を勝った後に一度だけ（覚えは端末に一つ。旗のある時だけ書く）
export function fudaAfterWin(id) {
  if (id !== 'sunomata') return;
  try { if (localStorage.getItem('risshin_shop_map_mino')) return; localStorage.setItem('risshin_shop_map_mino', '1'); } catch { /* 書けない時も一度は出す */ }
  setTimeout(() => openFuda('mino'), 1200);
}

// 店：織田編まとめ 1,200円・章ごと 600円
export function openMise() {
  const rows = CH.filter((c) => c.go).map((c) => (open.has(c.k)
    ? `<div class="smp-row got"><span>${esc(c.name)}</span><em>開いた</em></div>`
    : `<button type="button" class="smp-row" data-c="${c.k}">${LOCK}<span>${esc(c.name)}</span><em>${YEN}</em></button>`)).join('');
  const el = veil(`<div class="smp-shop"><header><h2>店</h2><button type="button" data-x aria-label="店を閉じる">×</button></header>
    <div class="smp-col"><button type="button" class="smp-big" data-all><b>${MATOME.name}</b><em>${MATOME.price}</em><s>${MATOME.was}</s></button>
    <div class="smp-row"><span>${SANPEN.name}</span><em>${SANPEN.price}</em></div></div>
    <div class="smp-col">${rows}</div></div>`, '店');
  el.querySelector('[data-x]').onclick = () => el.remove();
  el.querySelector('[data-all]').onclick = () => { el.remove(); unlock(CH.map((c) => c.k)); };
  el.querySelectorAll('button[data-c]').forEach((b) => { b.onclick = () => { el.remove(); openFuda(b.dataset.c); }; });
  return el;
}

// ?shop_map=map / fuda / mise：開いてすぐその一枚を出す（見せる用）
export function boot() {
  const m = /[?&]shop_map=(map|fuda|mise)(&|$)/.exec(location.search || ''); if (!m) return;
  openShopMap({}); if (m[1] === 'fuda') openFuda('mino'); if (m[1] === 'mise') openMise();
}
