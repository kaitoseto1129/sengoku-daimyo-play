// 11/21 K564：Math.hypot は平方根の十倍遅い（箕作で一更新に三万五千回）。よく通る所は二つの数の平方根で同じ距離を出す
const hyp2 = (a, b) => Math.sqrt(a * a + b * b);
// ======================================================================
// 床の層（floors.js）… docs/castle-design.md 4章
// 地面の上に重ねる「床」：櫓の中・石垣の上・塀の武者走り・天守の階など、
// world.heightAt だけでは表せない高さに人が立てる・登れるようにする土台。
// 戦ごとに FL.reset() で作り直す（稲葉山などの城の戦の setup の頭で呼ぶ）。
// 床の無い戦（大半の野戦）は decks が空のまま＝ groundAt は heightAt を返すだけで、重さは変わらない。
// ======================================================================

const GRID = 8;   // 探しを速くする升目の一辺（m）

export const FL = {
  decks: [],    // 平らな床：{ id, x0, x1, z0, z1, rot, cx, cz, y, name }
  ramps: [],    // 坂・石段：{ ax, az, bx, bz, w, ya, yb, step }
  ladders: [],  // 梯子：{ id, x, z, rot, y0, y1, deck, hp, team, name, speed }
  walls: [],    // 高さのある当たり：{ ax, az, bx, bz, r, y0, y1 }
  grid: null,   // Map('gx,gz' -> [deck idx...])
};

export function reset() {
  FL.decks.length = 0; FL.ramps.length = 0; FL.ladders.length = 0; FL.walls.length = 0;
  FL.grid = new Map();
}

// 11/25 Sanae K564：鍵を字でなく数に（足元を引くたびに字を作って捨てていた。沢山・箕作で一コマの上位）
function gridKey(x, z) { return Math.floor(x / GRID) * 65536 + Math.floor(z / GRID); }
const NO_DECKS = [];
function gridPut(d) {
  // 床は cx,cz を中心にした矩形（inDeck と同じ見方）。cx を渡した床（櫓・天守・御殿）の x0..x1 は中心からの値なので、
  // 前のように x0..x1 をそのまま升目にすると原点の近くにしか載らず、離れた所の床が拾えなかった（10/1）
  const hx = Math.abs(d.x1 - d.x0) / 2, hz = Math.abs(d.z1 - d.z0) / 2;
  const rx = d.rot ? Math.hypot(hx, hz) : hx, rz = d.rot ? Math.hypot(hx, hz) : hz;
  const gx0 = Math.floor((d.cx - rx - 0.4) / GRID), gx1 = Math.floor((d.cx + rx + 0.4) / GRID);
  const gz0 = Math.floor((d.cz - rz - 0.4) / GRID), gz1 = Math.floor((d.cz + rz + 0.4) / GRID);
  for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) {
    const k = gx * 65536 + gz;
    if (!FL.grid.has(k)) FL.grid.set(k, []);
    FL.grid.get(k).push(d);
  }
}

// 床を足す。四角（x0..x1, z0..z1）、rot があれば cx,cz を中心に回した矩形として当たりを取る
export function addDeck(o) {
  const d = { id: FL.decks.length, x0: o.x0, x1: o.x1, z0: o.z0, z1: o.z1, rot: o.rot || 0, cx: o.cx ?? (o.x0 + o.x1) / 2, cz: o.cz ?? (o.z0 + o.z1) / 2, y: o.y, name: o.name || '', roof: o.roof, pad: o.pad ?? .4, _r: 0, _c: 1, _s: 0 };
  FL.decks.push(d);
  gridPut(d);
  return d.id;
}
export function addRamp(o) {
  // inner：建物の中の階段（naka.js）。足の高さに近い段だけ拾う（下の階から、上を通る階段の下をくぐれる。階段の重なりも分ける）
  FL.ramps.push({ ax: o.ax, az: o.az, bx: o.bx, bz: o.bz, w: o.w || 2, ya: o.ya, yb: o.yb, step: o.step || 0, steps: o.steps || 0, inner: !!o.inner });
  return FL.ramps.length - 1;
}
export function addLadder(o) {
  const l = { id: FL.ladders.length, x: o.x, z: o.z, rot: o.rot || 0, y0: o.y0, y1: o.y1, deck: o.deck, hp: o.hp ?? 30, team: o.team, name: o.name || '梯子', speed: o.speed || 1.6 };
  FL.ladders.push(l);
  return l.id;
}
export function addWall(o) {
  FL.walls.push({ ax: o.ax, az: o.az, bx: o.bx, bz: o.bz, r: o.r || 0.4, y0: o.y0, y1: o.y1 });
  return FL.walls.length - 1;
}

// 点 (x,z) が矩形の床の内かどうか（rot 対応）
// 12/26 クラウド K1665（重さ・比叡山の更新の約 7% がここ）：同じ升の床を一枚ずつ、回した床は毎回 cos・sin から求めていた。
//   先に円（半分の幅＋余白の対角）の外を捨て、cos・sin は床ごとに一度だけ求める（回しが変われば求め直す）。答えは同じ。?k1665=0 で前
const K1665 = !(typeof location !== 'undefined' && /[?&]k1665=0(&|$)/.test(location.search));
function inDeck(d, x, z) {
  if (!K1665 || globalThis.__k1665off) return inDeck0(d, x, z);
  const dx = x - d.cx, dz = z - d.cz, hx = (d.x1 > d.x0 ? d.x1 - d.x0 : d.x0 - d.x1) / 2, hz = (d.z1 > d.z0 ? d.z1 - d.z0 : d.z0 - d.z1) / 2, ex = hx + d.pad, ez = hz + d.pad;
  if (!d.rot) return dx >= -hx - d.pad && dx <= ex && dz >= -hz - d.pad && dz <= ez;
  if (dx * dx + dz * dz > (ex * ex + ez * ez) * 1.000001 + 1e-6) return false;
  if (d._r !== d.rot) { d._r = d.rot; d._c = Math.cos(d.rot); d._s = Math.sin(d.rot); }
  const lx = dx * d._c - dz * d._s, lz = dx * d._s + dz * d._c;
  return lx >= -hx - d.pad && lx <= ex && lz >= -hz - d.pad && lz <= ez;
}
function inDeck0(d, x, z) {
  let lx = x - d.cx, lz = z - d.cz;
  // 置く側（castle_parts・props の P(lx,lz) ＝ x + lx·cos + lz·sin, z − lx·sin + lz·cos）の逆。前は向きが逆で、斜めの床がずれていた（10/2）
  if (d.rot) { const c = Math.cos(d.rot), s = Math.sin(d.rot); const rx = lx * c - lz * s, rz = lx * s + lz * c; lx = rx; lz = rz; }
  const hx = Math.abs(d.x1 - d.x0) / 2, hz = Math.abs(d.z1 - d.z0) / 2;
  return lx >= -hx - d.pad && lx <= hx + d.pad && lz >= -hz - d.pad && lz <= hz + d.pad;
}
export const inDeckPair = [inDeck, inDeck0];   // 確かめの道具（_k1665_ab.mjs）だけが使う
function nearbyDecks(x, z) {
  if (!FL.grid) return FL.decks;
  const k = gridKey(x, z);
  return FL.grid.get(k) || NO_DECKS;
}

// 床の上か：床の id（無ければ null）。y を渡せば、その床に「乗っている」高さの物だけ拾う
export function deckAt(x, z, y) {
  const list = nearbyDecks(x, z);
  let best = null;
  for (const d of list) {
    if (!inDeck(d, x, z)) continue;
    if (y != null && Math.abs(y - d.y) > 1.2) continue;
    if (!best || d.y > best.y) best = d;
  }
  return best ? best.id : null;
}

// 段数のある入口は水平な踏面へ載せる。絵・歩行・出入りの札で同じ段割りを使う。
// 段数を指定しない既存の坂は、これまでどおり連続した斜面。
export function rampSurface(ya, yb, t, steps = 0) {
  const tc = Math.max(0, Math.min(1, t));
  const level = steps > 0 ? Math.min(steps, Math.floor(tc * steps) + 1) / steps : tc;
  return ya + (yb - ya) * level;
}

// 坂の上にいるか：戻り値は足場の高さ、無ければ null
// 坂を8m の区画に置いた表（坂の数か末尾が変わった時だけ作り直す）。区画の中は FL.ramps の順のまま
// 比叡山は寺の階段が何百もあり、足元の高さを引くたびに全部を見て一コマ数十ms かかっていた（11/1）
const RG = { n: -1, last: null, grid: new Map(), x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity }, RG_NONE = [];
function rampsNear(x, z) {
  const R = FL.ramps;
  if (RG.n !== R.length || RG.last !== R[R.length - 1]) {
    RG.n = R.length; RG.last = R[R.length - 1]; RG.grid.clear(); RG.x0 = Infinity; RG.x1 = -Infinity; RG.z0 = Infinity; RG.z1 = -Infinity;
    for (const r of R) {
      const pad = (r.w || 2) / 2 + 0.3 + 0.05 * Math.hypot(r.bx - r.ax, r.bz - r.az);
      RG.x0 = Math.min(RG.x0, Math.min(r.ax, r.bx) - pad); RG.x1 = Math.max(RG.x1, Math.max(r.ax, r.bx) + pad); RG.z0 = Math.min(RG.z0, Math.min(r.az, r.bz) - pad); RG.z1 = Math.max(RG.z1, Math.max(r.az, r.bz) + pad);
      for (let cx = Math.floor((Math.min(r.ax, r.bx) - pad) / 8); cx <= Math.floor((Math.max(r.ax, r.bx) + pad) / 8); cx++)
        for (let cz = Math.floor((Math.min(r.az, r.bz) - pad) / 8); cz <= Math.floor((Math.max(r.az, r.bz) + pad) / 8); cz++) {
          const k = cx * 8192 + cz; let a = RG.grid.get(k); if (!a) RG.grid.set(k, a = []); a.push(r);
        }
    }
  }
  return RG.grid.get(Math.floor(x / 8) * 8192 + Math.floor(z / 8)) || RG_NONE;
}
// 12/19 F24（重さ d15・?f24ramp=1 の時だけ・既定は切）：足場の高さ（groundAt）を読むたびに坂の升を引いていた（天目山 60 秒で rampsNear 自分 203ms）。
//   どの坂の条件（線の上 −5%〜105%・幅の半分＋0.3m）も、坂ごとの余白（pad＝幅の半分＋0.3m＋長さの 5%）を足した囲いの内でしか満たされないので、
//   全部の坂の囲いの外は升を引かずに「無し」を返す（答えは同じ）
const F24RAMP = typeof location !== 'undefined' && /[?&]f24ramp=1(&|$)/.test(location.search);
export function rampAt(x, z, y) {
  if (F24RAMP) { const R = FL.ramps; if (RG.n === R.length && RG.last === R[R.length - 1] && (x < RG.x0 || x > RG.x1 || z < RG.z0 || z > RG.z1)) { if (F24RAMPCHK) { RAMP_CHK.n++; if (rampAt0(x, z, y) !== null) RAMP_CHK.diff++; } return null; } }
  return rampAt0(x, z, y);
}
// 確かめ用（?f24rampchk=1）：囲いの外で「無し」と返す時に、元の道でも求めて違いを数える
const F24RAMPCHK = typeof location !== 'undefined' && /[?&]f24rampchk=1(&|$)/.test(location.search);
export const RAMP_CHK = globalThis.__f24ramp = { n: 0, diff: 0 };
function rampAt0(x, z, y) {
  let inBest = null;
  const ramps = rampsNear(x, z);
  for (let i = 0; i < ramps.length; i++) {
    const r = ramps[i];
    const dx = r.bx - r.ax, dz = r.bz - r.az, len = hyp2(dx, dz);
    if (len < 0.01) continue;
    const t = ((x - r.ax) * dx + (z - r.az) * dz) / (len * len);
    if (t < -0.05 || t > 1.05) continue;
    // 踏面の外へ段の高さを延ばさず、最下段の手前は地面へ下ろす。
    if (r.steps > 0 && (t < 0 || t > 1)) continue;
    const px = r.ax + dx * t, pz = r.az + dz * t;
    if (Math.hypot(x - px, z - pz) > (r.w || 2) / 2 + 0.3) continue;
    const ry = rampSurface(r.ya, r.yb, t, r.steps);
    if (!r.inner) return ry;
    if (y != null && ry <= y + 1.0 && (inBest == null || ry > inBest)) inBest = ry;
  }
  return inBest;
}

// 立つ高さ：地面 heightAt と、足の高さ y から 0.9m 以内（歩いて上がれる段差）の床・坂のうち、一番高い物
export function groundAt(world, x, z, y = 0, h0) {
  // h0：呼び手が同じ点の heightAt を既に読んでいれば渡す（11/30 K210・読み直しを省く）
  const base = h0 ?? world.heightAt(x, z);
  if (!FL.decks.length && !FL.ramps.length) return base;
  let best = base;
  // 12/01 K738：毎コマの for…of の使い捨てを外し番号で読む（同じ順・同じ答え）
  const decks = nearbyDecks(x, z);
  for (let i = 0; i < decks.length; i++) {
    const d = decks[i];
    // K1665：高さで足場が替わらない床（今の best 以下・段差が高すぎる）は、内外を求めない（下の条件と同じ＝答えは同じ）
    if (K1665 && !globalThis.__k1665off && !(d.y > best && (d.y <= y + 0.9 + 0.01 || d.y <= best + 0.9 + 0.01))) continue;
    if (!inDeck(d, x, z)) continue;
    if (world.nonWalkSurface?.(x, z, d.y)) continue;
    if (d.y <= y + 0.9 + 0.01 || d.y <= best + 0.9 + 0.01) { if (d.y > best) best = d.y; }
    else if (d.y > y + 2.2) { /* 段差が高すぎる床は無視（下りるのは別の判定で拾う） */ }
  }
  const ry = rampAt(x, z, y);
  if (ry != null && ry > best - 3) best = Math.max(best, ry);
  return best;
}

// 線分 p→q が、y の高さで通れるか（塀・櫓の壁に遮られていないか）
export function blocked(x0, z0, x1, z1, y) {
  for (const w of FL.walls) {
    if (y != null && (y > w.y1 - 0.05 || y < w.y0)) continue;   // その高さより上（塀の上を歩ける）か下は素通り
    const d = segSegDist(x0, z0, x1, z1, w.ax, w.az, w.bx, w.bz);
    if (d < (w.r || 0.4)) return true;
  }
  return false;
}
function segSegDist(ax, az, bx, bz, cx, cz, dx, dz) {
  // ざっくりした線分どうしの最短距離（サンプル）
  let min = Infinity;
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, px = ax + (bx - ax) * t, pz = az + (bz - az) * t;
    const u = Math.max(0, Math.min(1, ((px - cx) * (dx - cx) + (pz - cz) * (dz - cz)) / (Math.hypot(dx - cx, dz - cz) ** 2 || 1)));
    const qx = cx + (dx - cx) * u, qz = cz + (dz - cz) * u;
    const dist = Math.hypot(px - qx, pz - qz);
    if (dist < min) min = dist;
  }
  return min;
}

// 梯子の足もとに近いか（登り始める距離）
export function ladderNear(x, z, r = 1.6, y = null) {
  let best = null, bd = r;
  for (const l of FL.ladders) {
    if (y != null && Math.abs(y - l.y0) > 1.6) continue;   // ほかの階の梯子（天守の中の真ん中の梯子が重なる）は拾わない
    const d = Math.hypot(x - l.x, z - l.z);
    if (d < bd) { bd = d; best = l; }
  }
  return best;
}
