// K1488（kaito 12/25「右の地図がわかりにくい」）：一時停止の戦場の地図。全戦共通・止めた時に一度だけ描く（毎コマの重さは増えない）。
//   自分（金の矢じり）と今の任務の行き先（ピン）を一番大きく、間を点線で結ぶ。隊は近い物を一つの塊にまとめ、向きは鼻先の一つだけ。
//   名札は今の任務の字に出てくる物だけ・重なれば出さない。?try=1 の裏・?k1488=0 で前の地図（hud_map.js の drawMap）
import { isEn, tr } from './i18n.js';
import { goalTarget } from './goals5.js';
import { missionTarget } from './mission_pin.js';
import { currentObjective } from './mission_guide.js';
import { stageRows } from './war_progress.js';
import { jkState } from './hud_jk.js';
import { ENEMY_MON } from './hud_common.js';
import { calmPhase, knownName } from './battle_sight.js';
import { sitesOf, drawCastleMark } from './map_sites.js';
import { mapCastles } from './map_castle.js';
import { S } from './settings.js';

export const k1488On = () => typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1488');

const INK = '#1b1510', PAPER = '#f6edd6', GOLD = '#f2bd2e', PIN = '#fffaf0';
const colors = () => (S.colorAssist ? ['#0a6fa8', '#c25a00'] : ['#2559a8', '#c8321e']);
const ok = (p) => !!p && Number.isFinite(p.x) && Number.isFinite(p.z);
const tryGet = (f) => { try { return f(); } catch (e) { return null; } };

// 今の任務の行き先：右上の小さな地図・頭上の▼と同じ点
function goalOf(rt) {
  const j = jkState(), g = tryGet(() => goalTarget(rt));
  for (const p of [rt.hud?.goalSignPoint, rt.hud?.actionGuideUnit?.pos, g, j?.rt === rt ? j.mapGoal : null, tryGet(() => missionTarget(rt))]) if (ok(p)) return { x: p.x, z: p.z, unit: p.unit || g?.unit || null };
  return null;
}

// 出す敵は右上の小さな地図と同じ（隠した組と静かな段は出さない）
// 隊と遠くの大軍を { x, z, n, fx, fz, foe } に
function bodies(rt, team, calm) {
  const out = [], F = rt.def.sides || {};
  for (const g of rt.army.groups || []) {
    const foe = g.team !== team;
    if (g.hidden || (foe && g.ambush) || g.routed || g.name === 'player' || (calm && foe)) continue;
    let n = 0, x = 0, z = 0;
    for (const u of g.units || []) if (u.alive && !u.gone && !u.fleeing && !u.isPlayer && !u.civ && !u.isStruct && !u.noTarget) { n++; x += u.pos.x; z += u.pos.z; }
    if (!n) continue;
    const c = { x: x / n, z: z / n };
    const f = g.forward?.() || { x: 0, z: 0 };
    out.push({ ...c, n, fx: f.x * n, fz: f.z * n, foe });
  }
  for (const A of rt.world?.armies || []) {
    const n = (A.n || 0) - (A.took || 0);
    if (!A.mesh?.visible || A.rout || A.hidden || !A.off || n < 6) continue;
    const at = A.team !== undefined ? A.team : F.b && A.mon === F.b.mon ? 1 : F.a && A.mon === F.a.mon ? 0 : ENEMY_MON.has(A.mon) ? 1 : 0, foe = at !== team;
    if (calm && foe) continue;
    const e = A.mesh.matrixWorld.elements, ox = A.cx + A.off.x, oz = A.cz + A.off.z, h = A.facing || 0;
    out.push({ x: e[0] * ox + e[8] * oz + e[12], z: e[2] * ox + e[10] * oz + e[14], n, fx: Math.sin(h) * n, fz: Math.cos(h) * n, foe });
  }
  // まだ立っていない敵の備（前の地図の薄い駒と同じ出所）
  if (!calm) for (const r of [...(tryGet(() => rt.def.mapPlan?.(rt)) || []), ...(rt.flags._fjPend || []).filter((q) => q.side !== 0), ...(rt.def.fujinHoldOnMap ? rt.flags._fjHeld || [] : []).filter((q) => q.side !== 0)]) if (ok(r)) out.push({ x: r.x, z: r.z, n: 20, fx: Math.sin(r.facing || 0) * 20, fz: Math.cos(r.facing || 0) * 20, foe: true });
  return out;
}

// 坂の陰と川・堀。粗い升で一度だけ拾う
function terrain(g, rt, view, W) {
  const N = 96, w = rt.world, H = new Float32Array(N * N), cv = document.createElement('canvas'); cv.width = cv.height = N;
  const t = cv.getContext('2d'), im = t.createImageData(N, N), d = im.data, st = view.R * 2 / N;
  const X = (i) => view.x - view.R + (i + .5) * st, Z = (j) => view.z - view.R + (j + .5) * st;
  if (w.heightAt) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = w.heightAt(X(i), Z(j));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = (j * N + i) * 4, wd = w.waterDepthAt ? w.waterDepthAt(X(i), Z(j)) : 0;
    if (wd > .05) { d[o] = 84; d[o + 1] = 140; d[o + 2] = 178; d[o + 3] = wd > .45 ? 210 : 80; continue; }
    const hx = H[j * N + Math.min(N - 1, i + 1)] - H[j * N + Math.max(0, i - 1)], hz = H[Math.min(N - 1, j + 1) * N + i] - H[Math.max(0, j - 1) * N + i];
    d[o] = 96; d[o + 1] = 78; d[o + 2] = 48; d[o + 3] = Math.max(0, Math.min(105, (hx + hz) / (st * 2) * 85 + Math.hypot(hx, hz) / st * 26));
  }
  t.putImageData(im, 0, 0);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, W, W);
}

// 隊の塊の形：味方は丸、敵は角。どちらも鼻先が向き（色だけに頼らない）
function body(g, x, y, r, a, foe, fill, u) {
  g.save(); g.translate(x, y); if (a != null) g.rotate(a);
  g.beginPath();
  if (foe) { const q = r * .84; g.moveTo(-q, -q); if (a != null) g.lineTo(0, -r * 1.7); g.lineTo(q, -q); g.lineTo(q, q); g.lineTo(-q, q); }
  else if (a != null) { g.arc(0, 0, r, -Math.PI * .28, Math.PI * 1.28); g.lineTo(0, -r * 1.7); }
  else g.arc(0, 0, r, 0, Math.PI * 2);
  g.closePath(); g.lineJoin = 'round';
  g.strokeStyle = PAPER; g.lineWidth = 3.6 * u; g.stroke();
  g.fillStyle = fill; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.1 * u; g.stroke();
  g.restore();
}
function meMark(g, x, y, s, a, u) {
  g.save(); g.translate(x, y); g.rotate(a); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .78, s * .8); g.lineTo(0, s * .38); g.lineTo(-s * .78, s * .8); g.closePath();
  g.strokeStyle = INK; g.lineWidth = 5 * u; g.stroke(); g.strokeStyle = '#fff8e2'; g.lineWidth = 2.2 * u; g.stroke();
  g.fillStyle = GOLD; g.fill(); g.restore();
}
// (x, y) は針の先。頭は上に h
function pinMark(g, x, y, h, u) {
  const r = h * .4, cy = y - h * .95;
  g.save(); g.lineJoin = 'round';
  g.beginPath(); g.ellipse(x, y, r * .6, r * .24, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(27,21,16,.45)'; g.fill();
  g.beginPath(); g.arc(x, cy, r, Math.PI * .85, Math.PI * .15); g.quadraticCurveTo(x + r * .5, cy + r * 1.1, x, y); g.quadraticCurveTo(x - r * .5, cy + r * 1.1, x - r * .89, cy + r * .45); g.closePath();
  g.strokeStyle = PAPER; g.lineWidth = 5.5 * u; g.stroke(); g.strokeStyle = INK; g.lineWidth = 3 * u; g.stroke();
  g.fillStyle = PIN; g.fill();
  g.beginPath(); g.arc(x, cy, r * .46, 0, Math.PI * 2); g.fillStyle = INK; g.fill(); g.restore();
}

export function drawPauseMap(cv, rt, hud) {
  const css = cv.clientWidth || 260, u = Math.min(3, Math.max(1.5, globalThis.devicePixelRatio || 1)), W = Math.round(css * u);
  cv.width = cv.height = W;
  const g = cv.getContext('2d'), P = rt.player.u, team = P.team, calm = calmPhase(rt), goal = goalOf(rt), [ALLY, FOE] = colors();
  // 寄せ方：行き先を真ん中寄りに。自分も必ず入る広さまで
  const dx = goal ? goal.x - P.pos.x : 0, dz = goal ? goal.z - P.pos.z : 0;
  const view = { x: P.pos.x + dx * .56, z: P.pos.z + dz * .56, R: Math.max(42, Math.max(Math.abs(dx), Math.abs(dz)) * .56 / .72) };
  // 近くに見える敵の塊が一つは入る広さに（遠すぎる敵には合わせない）
  const all = bodies(rt, team, calm), near = Math.min(...all.filter((b) => b.foe && b.n > 3).map((b) => Math.max(Math.abs(b.x - view.x), Math.abs(b.z - view.z)) / .82));
  view.R = Math.max(view.R, 60, near <= 120 ? near : 0);
  const k = W / 2 / view.R, mx = (x) => W / 2 + (x - view.x) * k, my = (z) => W / 2 + (z - view.z) * k;
  const inside = (x, y, m = 0) => x > m && y > m && x < W - m && y < W - m;

  g.fillStyle = hud?.washi ? hud.washi(g) : '#e8ddc2'; g.fillRect(0, 0, W, W);
  g.fillStyle = 'rgba(243,234,212,.55)'; g.fillRect(0, 0, W, W);
  terrain(g, rt, view, W);
  g.lineCap = g.lineJoin = 'round';
  const line = (pts, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(mx(q[0]), my(q[1])) : g.moveTo(mx(q[0]), my(q[1])))); g.stroke(); };
  for (const s of rt.world?.def?.streams || []) if (s?.pts?.length > 1) line(s.pts, 'rgba(84,140,178,.8)', Math.max(2 * (s.w || 3) * k * .5, 3 * u));
  for (const p of tryGet(() => rt.def.mapPaths?.(rt, false)) || rt.world?.def?.paths || []) { const q = Array.isArray(p) ? p : p?.pts; if (q?.length > 1) line(q, 'rgba(150,112,62,.5)', 3 * u); }
  g.lineCap = 'butt';
  for (const s of rt.army.structs || []) if (s.seg && s.alive) line([[s.seg[0], s.seg[1]], [s.seg[2], s.seg[3]]], 'rgba(60,48,32,.6)', 1.8 * u);

  const taken = [];   // 名札が避ける所 [x0, y0, x1, y1]
  const take = (x, y, r) => taken.push([x - r, y - r, x + r, y + r]);
  const sites = [...sitesOf(rt), ...(mapCastles(rt) || [])], c0 = rt.def.castle;
  if (ok(c0) && !sites.some((o) => Math.hypot(o.x - c0.x, o.z - c0.z) < 30)) sites.push(c0);

  // 塊：同じ側で触れ合う物は一つに。敵味方と、自分・ピンの所は少し離して潰れないように
  const px = mx(P.pos.x), py = my(P.pos.z), gx = goal && mx(goal.x), gy = goal && my(goal.z), pinH = 30 * u, meS = 15 * u;
  const rad = (n) => Math.min(17, 6.5 + Math.sqrt(n) * .95) * u;
  const L = all.map((b) => ({ ...b, sx: mx(b.x), sy: my(b.z), r: rad(b.n) })).filter((b) => inside(b.sx, b.sy));
  // 触れ合う物から順にまとめ、それでも片側が五つを越える時は近い二つずつ寄せて五つまでに
  for (;;) {
    let bi = -1, bj = -1, bd = Infinity;
    const cnt = [0, 0]; for (const b of L) cnt[+b.foe]++;
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j]; if (a.foe !== b.foe) continue;
      const d = Math.hypot(a.sx - b.sx, a.sy - b.sy) - (cnt[+a.foe] > 5 ? 0 : (a.r + b.r) * 1.25);
      if ((cnt[+a.foe] > 5 || d < 0) && d < bd) { bd = d; bi = i; bj = j; }
    }
    if (bi < 0) break;
    const a = L[bi], b = L[bj], n = a.n + b.n;
    a.sx = (a.sx * a.n + b.sx * b.n) / n; a.sy = (a.sy * a.n + b.sy * b.n) / n; a.n = n; a.r = rad(n); a.fx += b.fx; a.fz += b.fz;
    L.splice(bj, 1);
  }
  const fixed = [{ sx: px, sy: py, r: meS }];
  if (goal) fixed.push({ sx: gx, sy: gy - pinH * .8, r: pinH * .5 });
  for (let t = 0; t < 24; t++) for (let i = 0; i < L.length; i++) for (const b of [...fixed, ...L.slice(i + 1)]) {
    const a = L[i], ex = a.sx - b.sx, ey = a.sy - b.sy, d = Math.hypot(ex, ey) || .01, gap = a.r * 1.15 + b.r * 1.15 + 3 * u - d;
    if (gap <= 0) continue;
    const still = fixed.includes(b), m = still ? gap : gap / 2, nx = d > .1 ? ex / d : 0, ny = d > .1 ? ey / d : 1;
    a.sx += nx * m; a.sy += ny * m; if (!still) { b.sx -= nx * m; b.sy -= ny * m; }
  }
  // 端で切れないように縁の内へ
  for (const b of L) { const m = b.r * 1.5; b.sx = Math.max(m, Math.min(W - m, b.sx)); b.sy = Math.max(m, Math.min(W - m, b.sy)); }
  for (const s of sites) {
    const x = mx(s.x), y = my(s.z);
    if (!inside(x, y, 6 * u)) continue;
    drawCastleMark(g, x, y, 9 * u, '#efe2c2', '#3b2f20', 1.1 * u); s.k1488 = [x, y];
  }
  // 自分から行き先への点線
  if (goal && Math.hypot(gx - px, gy - py) > 30 * u) {
    g.lineCap = 'round'; g.setLineDash([.1, 9 * u]);
    for (const [c, w] of [[INK, 6.4], [GOLD, 4]]) { g.strokeStyle = c; g.lineWidth = w * u; g.beginPath(); g.moveTo(px, py); g.lineTo(gx, gy); g.stroke(); }
    g.setLineDash([]); g.lineCap = 'butt';
  }
  for (const b of L) {
    const a = Math.hypot(b.fx, b.fz) > b.n * .25 ? Math.atan2(b.fx, -b.fz) : null;
    body(g, b.sx, b.sy, b.r, a, b.foe, b.foe ? FOE : ALLY, u); take(b.sx, b.sy, b.r * 1.3);
  }
  if (goal) { pinMark(g, gx, gy, pinH, u); take(gx, gy - pinH * .7, pinH * .72); }
  meMark(g, px, py, meS, Math.PI - (P.heading ?? rt.player.yaw ?? 0), u); take(px, py, meS * 1.1);

  // 北の印（小さく・縁に）
  const na = rt.def.mapNorth || 0, nr = W / 2 - 15 * u, nx = na ? W / 2 + Math.sin(na) * nr : 14 * u, ny = na ? W / 2 - Math.cos(na) * nr : 19 * u;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${12 * u}px serif`; g.lineJoin = 'round';
  g.strokeStyle = PAPER; g.lineWidth = 3 * u; g.strokeText(isEn() ? 'N' : '北', nx, ny); g.fillStyle = INK; g.fillText(isEn() ? 'N' : '北', nx, ny);
  g.save(); g.translate(nx, ny); g.rotate(na); g.beginPath(); g.moveTo(0, -14 * u); g.lineTo(3.5 * u, -8 * u); g.lineTo(-3.5 * u, -8 * u); g.closePath(); g.fillStyle = '#8a2a18'; g.fill(); g.restore();
  take(nx, ny, 15 * u);

  // 名札：今の任務の字に出てくる人・所だけ、二つまで
  const st = tryGet(() => stageRows(rt)), text = st?.rows[st.i]?.text || tryGet(() => currentObjective(rt)?.text) || '';
  const tags = [], add = (name, x, y, r, col) => { if (name && name.length > 1 && !tags.some((t) => t[0] === name) && inside(x, y)) tags.push([name, x, y, r, col]); };
  if (goal?.unit?.alive) add(knownName(goal.unit), gx, gy - pinH * .7, pinH * .6, goal.unit.team === team ? ALLY : FOE);
  for (const s of sites) if (s.k1488) { if (s.name && text.includes(s.name)) add(s.name, s.k1488[0], s.k1488[1], 11 * u, INK); delete s.k1488; }
  for (const o of rt.army.units) if (o.alive && !o.gone && !o.isPlayer && o.name?.length > 1 && text.includes(o.name) && (o.team === team || !calm)) add(knownName(o), mx(o.pos.x), my(o.pos.z), 14 * u, o.team === team ? ALLY : FOE);
  g.font = `700 ${13 * u}px "Hiragino Sans","Noto Sans JP",sans-serif`; g.textAlign = 'left';
  for (const [name, x, y, r, col] of tags.slice(0, 2)) {
    const s = tr(name), w = g.measureText(s).width, h = 15 * u;
    for (const [lx, ly] of [[x + r + 3 * u, y], [x - r - 3 * u - w, y], [x - w / 2, y + r + h * .7], [x - w / 2, y - r - h * .7]]) {
      const q = [lx, ly - h / 2, lx + w, ly + h / 2];
      if (q[0] < 4 * u || q[1] < 4 * u || q[2] > W - 4 * u || q[3] > W - 4 * u || taken.some((t) => q[0] < t[2] && q[2] > t[0] && q[1] < t[3] && q[3] > t[1])) continue;
      g.strokeStyle = PAPER; g.lineWidth = 4 * u; g.strokeText(s, lx, ly); g.fillStyle = col; g.fillText(s, lx, ly); taken.push(q); break;
    }
  }
}

// 地図の下の凡例（絵の印と短い字）。絵は地図と同じ描き方
export function pauseMapLegend(cv) {
  cv.setAttribute('aria-label', '戦場の地図（自分は金、行き先はピン、味方は青、敵は朱）');
  const box = document.createElement('div'); box.className = 'k1488-leg';
  const [ALLY, FOE] = colors(), u = 2;
  for (const [t, f] of [['自分', (g) => meMark(g, 18, 18, 11, 0, 1)], ['行き先', (g) => pinMark(g, 18, 32, 23, 1)], ['味方', (g) => body(g, 18, 21, 10, 0, false, ALLY, 1)], ['敵', (g) => body(g, 18, 21, 10, 0, true, FOE, 1)]]) {
    const s = document.createElement('span'), c = document.createElement('canvas'); c.width = c.height = 18 * u; f(c.getContext('2d'));
    s.append(c, t); box.append(s);
  }
  const css = document.createElement('style');
  css.textContent = `#pause .k1488-leg { display:flex; flex-wrap:wrap; justify-content:center; gap:2px 10px; margin-top:6px; font-size:12px; line-height:18px; color:#e8dfcc; }
#pause .k1488-leg span { display:inline-flex; align-items:center; gap:3px; white-space:nowrap; }
#pause .k1488-leg canvas { width:18px !important; height:18px !important; border:0 !important; }
#pause .btns .k1488 { gap:0 !important; }
#pause .btns .k1488-leg { display:grid; grid-template-columns:auto auto; gap:2px 14px; }
#pause .wp-mapslot.k1488::after { content:none; }
#pause .wp-mapslot.k1488 #pm-map { max-width:340px; }
@media (max-width: 760px), (max-height: 500px) { #pause .wp-mapslot.k1488 #pm-map { max-width:250px; } }`;
  box.append(css);
  cv.after(box); cv.parentElement.classList.add('k1488');
}
