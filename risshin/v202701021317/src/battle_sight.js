// 画面の知らせ用の見通し。戦う兵の判断や保存には触れない。
import { weatherSight, weatherSees } from './weather_gameplay.js';
import { onBattleExit } from './f63_leak.js';
import { smokeDepth, smokeOpacity } from './wind_smoke.js';
import { terrainSees } from './terrain_tags.js';
import { VIEW } from './viewport.js';
// 11/18 K364：引き表は戦そのものでなく、戦ごとの小さな印（sightKey）を覚える（兵や形が戦をまたぐと、終わった戦が記憶に残った）
const sk = (rt) => rt.sightKey || (rt.sightKey = {});
const cache = new WeakMap();
function cross(ax, az, bx, bz) { return ax * bz - az * bx; }
function cuts(a, b, x0, z0, x1, z1) {
  const dx = b.x - a.x, dz = b.z - a.z, ex = x1 - x0, ez = z1 - z0;
  const den = cross(dx, dz, ex, ez);
  if (Math.abs(den) < 0.00001) return false;
  const t = cross(x0 - a.x, z0 - a.z, ex, ez) / den;
  const s = cross(x0 - a.x, z0 - a.z, dx, dz) / den;
  return t > 0.001 && t < 0.999 && s >= 0 && s <= 1;
}
function boxCuts(ax, az, bx, bz, hw, hd, ay, by, bottom, top) {
  let lo = 0.001, hi = 0.999;
  const dx = bx - ax, dz = bz - az;
  if (Math.abs(dx) < 0.00001) { if (Math.abs(ax) > hw) return false; }
  else { const a = (-hw - ax) / dx, b = (hw - ax) / dx; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); }
  if (Math.abs(dz) < 0.00001) { if (Math.abs(az) > hd) return false; }
  else { const a = (-hd - az) / dz, b = (hd - az) / dz; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); }
  const dy = by - ay;
  const y0 = bottom ?? -Infinity, y1 = top ?? Infinity;
  if (Math.abs(dy) < 0.00001) { if (ay < y0 || ay > y1) return false; }
  else { const a = (y0 - ay) / dy, b = (y1 - ay) / dy; lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b)); }
  return lo <= hi;
}
// 描いている煙の位置・高さ・濃さから、視線上の重なりを数える。
// 既存の入れ物と数値だけを使い、呼ぶたびに物を作らない。
const VEIL_OLD = typeof location !== 'undefined' && /[?&]k0101veil=0(&|$)/.test(location.search);
function veilDepth(H, a, p, ay, by, d) {
  if (!H || d < 0.01) return 0;
  const dx = p.x - a.x, dz = p.z - a.z, d2 = d * d;
  let depth = 0;
  for (let i = 0; i < H.list.length; i++) {
    const q = H.list[i], size = q.size || q.s0, r = size * 0.8;
    const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / d2));
    const ex = a.x + dx * t - q.x, ez = a.z + dz * t - q.z;
    const side2 = ex * ex + ez * ez;
    if (side2 >= r * r) continue;
    const cy = H.ctr[i * 3 + 1], y = ay + (by - ay) * t;
    const height = size * (H.low ? 0.25 : 0.275);
    if (Math.abs(y - cy) >= height) continue;
    // 1/01 クラウドさ（稲生 40 秒：20〜40m の乱戦の林勢がはっきり映るのに▼が消えた・訳は土埃）：dat の濃さは絵札一枚の不透明さで、一m あたりの濃さではない。
    //   前は道の長さ（m）を掛けていたので、不透明さ 0.1 の薄い一枚でも 8m 横切れば 0.8 になり、映る兵を「土埃の奥」として印・帯から外していた。
    //   絵札の径に対する横切りの割合を掛けて、不透明さの重なり（0〜1 に近い値）として数える。?k0101veil=0 で前
    depth += H.dat[i * 3 + 1] * (VEIL_OLD ? Math.min(d, 2 * Math.sqrt(r * r - side2)) : Math.min(d, 2 * Math.sqrt(r * r - side2)) / (2 * r))
      * (1 - Math.abs(y - cy) / height);
  }
  return depth;
}
// 同じ地点と視点の見通しを短時間だけ覚える。戦ごとに64枠を一度作り、古い枠から使い回す。
const pointCache = new WeakMap();
const sightTurn = Math.cos(Math.PI / 180);
export const SIGHT_POINT_STAT = { calls: 0, hits: 0 };
export function sightPoint(rt, p, limit = 170, distant = false, targetHeight = 1.6) {
  SIGHT_POINT_STAT.calls++;
  if (!p) return false;
  let table = pointCache.get(rt);
  if (!table) {
    table = { rows: Array.from({ length: 64 }, () => ({ t: -Infinity })), next: 0 };
    pointCache.set(rt, table);
  }
  const cam = rt.camera, q = cam?.quaternion, cp = cam?.position;
  const a = cam && (distant || rt.def?.sightFromCamera) ? cp : rt.player.u.pos;
  const y = p.y ?? null, t = rt.t, yaw = rt.player.yaw;
  // 12/01 K738 stall_kick 係 Mac（比叡山 alloc_prof の next ← sightPoint 284KB）：表の巡りを番号読みに（同じ順・同じ答え）
  for (let i65 = 0, i65A = table.rows; i65 < i65A.length; i65++) { const c = i65A[i65];
    if (t < c.t || t - c.t >= 0.25 || c.limit !== limit || c.distant !== distant || c.height !== targetHeight || c.cam !== cam) continue;
    if ((p.x - c.x) ** 2 + (p.z - c.z) ** 2 + (y === null || c.y === null ? (y === c.y ? 0 : Infinity) : (y - c.y) ** 2) > 0.25) continue;
    if ((a.x - c.ax) ** 2 + (a.y - c.ay) ** 2 + (a.z - c.az) ** 2 >= 1) continue;
    if (cam) {
      if ((cp.x - c.cx) ** 2 + (cp.y - c.cy) ** 2 + (cp.z - c.cz) ** 2 >= 1 ||
          Math.abs(q.x * c.qx + q.y * c.qy + q.z * c.qz + q.w * c.qw) <= sightTurn ||
          cam.fov !== c.fov || cam.aspect !== c.aspect || cam.zoom !== c.zoom || cam.near !== c.near || cam.far !== c.far) continue;
    } else if (Math.cos(yaw - c.yaw) <= Math.cos(Math.PI / 90)) continue;
    SIGHT_POINT_STAT.hits++;
    return c.seen;
  }
  const c = table.rows[table.next]; table.next = (table.next + 1) % 64;
  c.t = t; c.x = p.x; c.y = y; c.z = p.z; c.limit = limit; c.distant = distant; c.height = targetHeight;
  c.cam = cam; c.ax = a.x; c.ay = a.y; c.az = a.z; c.yaw = yaw;
  if (cam) {
    c.cx = cp.x; c.cy = cp.y; c.cz = cp.z; c.qx = q.x; c.qy = q.y; c.qz = q.z; c.qw = q.w;
    c.fov = cam.fov; c.aspect = cam.aspect; c.zoom = cam.zoom; c.near = cam.near; c.far = cam.far;
  }
  c.seen = sightPointNow(rt, p, limit, distant, targetHeight);
  return c.seen;
}
function sightPointNow(rt, p, limit, distant, targetHeight) {
  if (!p) return false;
  const fromCamera = !!rt.camera && (distant || rt.def?.sightFromCamera);
  const a = fromCamera ? rt.camera.position : rt.player.u.pos, W = rt.world;
  const dx = p.x - a.x, dz = p.z - a.z;
  if (rt.camera) {
    // 見えるかは、画面に映る範囲で決める（三人称ではカメラと体の向きが違う。体の向きで決めると、映っている兵を「姿なし」と数えていた）
    const e = rt.camera.matrixWorldInverse.elements, y = (p.y ?? W.heightAt(p.x, p.z)) + targetHeight;
    const vx = e[0] * p.x + e[4] * y + e[8] * p.z + e[12];
    const vy = e[1] * p.x + e[5] * y + e[9] * p.z + e[13];
    const vz = e[2] * p.x + e[6] * y + e[10] * p.z + e[14];
    const pe = rt.camera.projectionMatrix.elements;
    if (vz >= -rt.camera.near || Math.abs(vx * pe[0]) > -vz || Math.abs(vy * pe[5]) > -vz) return false;
  } else if (dx * Math.sin(rt.player.yaw) + dz * Math.cos(rt.player.yaw) < 0) return false;
  const d = Math.hypot(dx, dz);
  // カメラがある時は上の投影で判定済み。兵の印ごとに使わない三角関数を計算しない。
  if (!rt.camera && !distant && d > 0.2) {
    const forward = dx * Math.sin(rt.player.yaw) + dz * Math.cos(rt.player.yaw);
    const side = dx * Math.cos(rt.player.yaw) - dz * Math.sin(rt.player.yaw);
    const halfView = Math.atan(Math.tan(60 * Math.PI / 360) * 1.8);
    if (Math.abs(Math.atan2(side, forward)) > halfView) return false;
  }
  // 遠景も朝霧と距離で隠れる。描画を止める遠さを「見える遠さ」にしない。
  if (d > Math.min(limit, weatherSight(W), W.vis ?? 680) || !weatherSees(W, a, p)) return false;
  const ay = a.y + (fromCamera || distant ? 0 : 1.6), by = (p.y ?? W.heightAt(p.x, p.z)) + targetHeight;
  // 戦固有の細い柱も、画面の印から透視させない。兵の移動や攻撃の当たりは変えない。
  if (rt.def?.sightBlocked?.(rt, a, p, ay, by)) return false;
  // 描画の霧と同じ距離・高さの減衰。谷の兵が霞に沈んだら帯にも数えない。
  const fogVis = Math.max(20, Math.floor(W.scene?.fog?.far ?? W.vis ?? 680));
  const fogD = Math.hypot(d, by - ay), fogH = Math.exp(-Math.max(-30, Math.min(120, by - ay)) * 0.024);
  const ft = Math.max(0, Math.min(1, (fogD - 3) / 25));
  if ((1 - Math.exp(-fogD / fogVis * 1.9 * fogH)) * (0.3 + 0.7 * ft * ft * (3 - 2 * ft)) > 0.72) return false;
  if (smokeDepth(W, a, p, ay, by) + veilDepth(W.dustVeil, a, p, ay, by, d) > 0.45) return false;
  const steps = Math.max(2, Math.min(24, Math.ceil(d / 6)));
  for (let i = 1; i < steps; i++) {
    const t = i / steps, x = a.x + (p.x - a.x) * t, z = a.z + (p.z - a.z) * t;
    if (W.heightAt(x, z) > ay + (by - ay) * t - 0.3) return false;
    // 遠くの旗は木の間からも見える。林の円全体を壁にしない。
    if (!distant) for (const gv of W.def.groves || []) if (d > 25 && Math.hypot(x - gv.x, z - gv.z) < gv.r) return false;
  }
  for (const s of rt.army.structs || []) {
    if (!s.alive || !s.seg || /柵|逆茂木/.test(s.name || '')) continue;
    if (cuts(a, p, ...s.seg)) return false;
  }
  return !cameraWallBlocked(rt, a, p, ay, by, false);
}

// おかしい所「印」（256 稲葉山・524 設楽原・130・164・292・371・406・497・544・581・818・838：赤い×・交差刀が空に浮く）：
//   近い敵（十八m 内）の頭上の印は壁しか見ず、坂の向こう・白い煙や霧の中で体の見えない敵にも印だけが浮いていた。
//   頭と胴の両方が地面に隠れた時、または煙・土埃・霧が濃い時だけ印を伏せる（片方が見えていれば残す・ちらつかせない）。?k256=0 で前。
export const K256 = typeof location === 'undefined' || !/[?&]k256=0(&|$)/.test(location.search);
function groundCuts(W, a, p, ay, by, d) {
  const steps = Math.max(2, Math.min(12, Math.ceil(d / 2)));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    if (W.heightAt(a.x + (p.x - a.x) * t, a.z + (p.z - a.z) * t) > ay + (by - ay) * t - 0.2) return true;
  }
  return false;
}
export function nearSignVeiled(rt, a, p, ay, headY, bodyY) {
  const W = rt.world;
  if (!W || !p) return false;
  const d = Math.hypot(p.x - a.x, p.z - a.z);
  if (W.heightAt && d > 0.5 && groundCuts(W, a, p, ay, headY, d) && groundCuts(W, a, p, ay, bodyY, d)) return true;
  if (smokeDepth(W, a, p, ay, bodyY) + veilDepth(W.dustVeil, a, p, ay, bodyY, d) > 0.45) return true;
  const fog = W.scene?.fog;
  if (fog && fog.far > 0) {
    const fogD = Math.hypot(d, bodyY - ay), fogVis = Math.max(20, Math.floor(fog.far));
    if (1 - Math.exp(-fogD / fogVis * 1.9) > 0.72) return true;
  }
  return !weatherSees(W, a, p);
}

// 壁の見通しをカメラでも共有する。霧・兵の判断・攻撃の判定は含めない。
// 壁（solids）を 24m の升に分け、線の通る升の物だけ調べる（毎回全部の壁を見ていた。見通しの 48 点×0.5 秒で一コマ数 ms。10/21）
let solidGrids = new WeakMap();
onBattleExit(() => { solidGrids = new WeakMap(); });   // 12/19 F63（?f63leak=1）：見通しの升の控えも前の戦の当たり（木の束）を持っていた。次の戦は升を作り直す
export const SIGHT_DBG = { full: false };   // 確かめ用：true で升を使わず全部の壁を見る
const SG_CELL = 24;
let solidStamp = 0;
function solidGrid(solids, frame) {
  let G = solidGrids.get(solids);
  if (!G || solids.length < G.length) {
    G = { n: 0, length: solids.length, map: new Map(), rest: [], frame: null };
    solidGrids.set(solids, G);
  }
  G.length = solids.length;
  if (G.n === solids.length || G.frame === frame) return G;
  G.frame = frame;
  // 増えた壁だけ登録する。同じコマに何本の視線を調べても三十二個・半ミリ秒まで。
  // 未登録の壁も呼び出し側で直接調べ、途中の升で壁を透視させない。
  const end = Math.min(solids.length, G.n + 32), started = performance.now();
  while (G.n < end) {
    if (G.n % 4 === 0 && performance.now() - started >= 0.5) break;
    const w = solids[G.n++];
    if (w.x0 == null || w.x1 == null || w.z0 == null || w.z1 == null) { G.rest.push(w); continue; }
    const cx0 = Math.floor(w.x0 / SG_CELL), cx1 = Math.floor(w.x1 / SG_CELL), cz0 = Math.floor(w.z0 / SG_CELL), cz1 = Math.floor(w.z1 / SG_CELL);
    if ((cx1 - cx0 + 1) * (cz1 - cz0 + 1) > 64) { G.rest.push(w); continue; }   // 広い物は常に調べる
    for (let i = cx0; i <= cx1; i++) for (let j = cz0; j <= cz1; j++) {
      const k = i * 65536 + j;
      let a = G.map.get(k); if (!a) G.map.set(k, a = []); a.push(w);
    }
  }
  return G;
}
function wallCuts(w, a, p, ay, by, curtains = false) {
  if (w.struct && !w.struct.alive) return false;
  // 窓と戸口は既存の壁の切れ目を通す。上下の階の壁も視線の高さで判定する。
  if (w.k === 's' && (w.naka != null || curtains && w.cameraCurtain)) {
    const ex = w.bx - w.ax, ez = w.bz - w.az, len = Math.hypot(ex, ez);
    if (len < 0.001) return false;
    const c = ex / len, sn = ez / len, mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
    const ax = a.x - mx, az = a.z - mz, bx = p.x - mx, bz = p.z - mz;
    return boxCuts(ax * c + az * sn, -ax * sn + az * c, bx * c + bz * sn, -bx * sn + bz * c, len / 2, w.r, ay, by, w.cameraCurtain ? w.cameraBottom : w.yBot, w.cameraCurtain ? w.cameraTop : w.yTop);
  }
  if (w.k !== 'r') return false;
  if (w.yTop != null && Math.min(ay, by) > w.yTop || w.yBot != null && Math.max(ay, by) < w.yBot) return false;
  const ax = a.x - w.x, az = a.z - w.z, bx = p.x - w.x, bz = p.z - w.z;
  return boxCuts(ax * w.c - az * w.s, ax * w.s + az * w.c, bx * w.c - bz * w.s, bx * w.s + bz * w.c, w.hw, w.hd, ay, by, w.yBot, w.yTop);
}
export function cameraWallBlocked(rt, a, p, ay = a.y, by = p.y, custom = true, curtains = false) {
  if (custom && rt.def?.sightBlocked?.(rt, a, p, ay, by)) return true;
  const solids = rt.army.solids;
  if (!solids || !solids.length) return false;
  const G = solidGrid(solids, rt.t);
  const x0 = Math.floor(Math.min(a.x, p.x) / SG_CELL), x1 = Math.floor(Math.max(a.x, p.x) / SG_CELL);
  const z0 = Math.floor(Math.min(a.z, p.z) / SG_CELL), z1 = Math.floor(Math.max(a.z, p.z) / SG_CELL);
  if (!SIGHT_DBG.full && (x1 - x0 + 1) * (z1 - z0 + 1) <= 36) {
    for (let i = G.n; i < solids.length; i++) if (wallCuts(solids[i], a, p, ay, by, curtains)) return true;
    for (const w of G.rest) if (wallCuts(w, a, p, ay, by, curtains)) return true;
    const stamp = ++solidStamp;
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const list = G.map.get(i * 65536 + j);
      if (!list) continue;
      for (let q = 0; q < list.length; q++) {
        const w = list[q];
        if (w._sightStamp === stamp) continue;
        w._sightStamp = stamp;
        if (wallCuts(w, a, p, ay, by, curtains)) return true;
      }
    }
    return false;
  }
  for (const w of solids) {
    if (w.struct && !w.struct.alive) continue;
    // 窓と戸口は既存の壁の切れ目を通す。上下の階の壁も視線の高さで判定する。
    if (w.k === 's' && (w.naka != null || curtains && w.cameraCurtain)) {
      const ex = w.bx - w.ax, ez = w.bz - w.az, len = Math.hypot(ex, ez);
      if (len < 0.001) continue;
      const c = ex / len, sn = ez / len, mx = (w.ax + w.bx) / 2, mz = (w.az + w.bz) / 2;
      const ax = a.x - mx, az = a.z - mz, bx = p.x - mx, bz = p.z - mz;
      if (boxCuts(ax * c + az * sn, -ax * sn + az * c, bx * c + bz * sn, -bx * sn + bz * c, len / 2, w.r, ay, by, w.cameraCurtain ? w.cameraBottom : w.yBot, w.cameraCurtain ? w.cameraTop : w.yTop)) return true;
      continue;
    }
    if (w.k !== 'r') continue;
    if (w.yTop != null && Math.min(ay, by) > w.yTop || w.yBot != null && Math.max(ay, by) < w.yBot) continue;
    const ax = a.x - w.x, az = a.z - w.z, bx = p.x - w.x, bz = p.z - w.z;
    if (boxCuts(ax * w.c - az * w.s, ax * w.s + az * w.c, bx * w.c - bz * w.s, bx * w.s + bz * w.c, w.hw, w.hd, ay, by, w.yBot, w.yTop)) return true;
  }
  return false;
}
export function sightRef(rt, ref, p) {
  if (!ref || !p) return false;
  let c = cache.get(ref);
  // 11/18 K364：戦そのものは持たず、戦ごとの小さな印で見分ける。兵が戦をまたいで残ると（連れの兵など）、ここから終わった戦がまるごと記憶に残った
  const key = rt.sightKey || (rt.sightKey = {});
  if (!c) { c = { rt: null, t: -99, seen: false }; cache.set(ref, c); }
  if (c.rt !== key || rt.t < c.t || rt.t - c.t >= 0.2) {
    c.rt = key; c.t = rt.t; c.seen = sightPoint(rt, p);
  }
  return c.seen;
}
export function sightUnit(rt, u) {
  if (!u.alive || u.offscreen || u.mesh?.visible === false) return false;
  return sightRef(rt, u, u.pos);
}
// 上の帯はカメラから見える体を数える。主人公の背後に見える組も含む。
const screenUnitCache = new WeakMap();
export function sightScreenUnit(rt, u) {
  if (!u.alive || u.gone || u.camHidden || u.mesh?.visible === false) return false;
  let c = screenUnitCache.get(u);
  if (!c) { c = { rt: null, t: -99, seen: false }; screenUnitCache.set(u, c); }
  if (c.rt !== sk(rt) || rt.t < c.t || rt.t - c.t >= 0.2) {
    c.rt = sk(rt); c.t = rt.t;
    c.seen = sightPoint(rt, u.pos, 170, true, u.mounted ? 2.4 : 1.6) ||
      sightPoint(rt, u.pos, 170, true, u.mounted ? 1.6 : 0.8);
  }
  return c.seen;
}
// 1/02 kaito2 T1：近い敵の体が画面に見えているか（▼を出すかだけに使う・?k0102tri=1）。壁・地面・林・描く霧は sightScreenUnit と同じに見て、煙と霞だけを絵に映る濃さで数える
//   （姉川 63 秒：12〜29m の十一人がはっきり映るのに、薄い霞が長さ m の分だけ濃く数えられ▼が一つも無かった）。兵ごとに五分の一秒だけ覚える
const nearBodyCache = new WeakMap();
export function nearBodySeen(rt, u) {
  if (!u.alive || u.gone || u.camHidden || u.mesh?.visible === false || !rt.camera) return false;
  let c = nearBodyCache.get(u);
  if (!c) { c = { rt: null, t: -99, seen: false }; nearBodyCache.set(u, c); }
  if (c.rt !== sk(rt) || rt.t < c.t || rt.t - c.t >= 0.2) { c.rt = sk(rt); c.t = rt.t; c.seen = nearBodyNow(rt, u.pos, u.mounted ? 2.4 : 1.6) || nearBodyNow(rt, u.pos, u.mounted ? 1.6 : 0.8); }
  return c.seen;
}
function nearBodyNow(rt, p, up) {
  const W = rt.world, a = rt.camera.position, d = Math.hypot(p.x - a.x, p.z - a.z), ay = a.y, by = p.y + up;
  if (d > Math.min(weatherSight(W), W.vis ?? 680) || !terrainSees(W, a, p)) return false;
  const fogVis = Math.max(20, Math.floor(W.scene?.fog?.far ?? W.vis ?? 680)), fogD = Math.hypot(d, by - ay);
  if (1 - Math.exp(-fogD / fogVis * 1.9) > 0.72) return false;
  if (smokeOpacity(W, a, p, ay, by) + veilDepth(W.dustVeil, a, p, ay, by, d) > 0.45) return false;
  if (d > 0.5 && groundCuts(W, a, p, ay, by, d)) return false;
  for (const s of rt.army.structs || []) if (s.alive && s.seg && !/柵|逆茂木/.test(s.name || '') && cuts(a, p, ...s.seg)) return false;
  return !cameraWallBlocked(rt, a, p, ay, by);
}
// 稲生の印とピンは同じ見通しを使う。薄い霧や土埃で姿の見える敵の印だけを消さない。
// 壁は透かさず、見通しは兵ごとに五分の一秒だけ覚える。
const inouSignCache = new WeakMap();
// 先端は本人の笠のすぐ上。頭上の印・見通し・ピンで同じ高さを使う。
export const inouSignHeight = (u) => u.mounted ? 3.17 : Math.max(2.1, (u.bodyHeight || 1.72) + .38);
export function inouSignVisible(rt, u) {
  if (!u?.alive || u.hp <= 0 || u.gone || u.dying || u.downed || u.woundOut || u.rearWound || u.fleeing && rt.def.missionStyle !== 'lesson' && rt.def.missionStyle !== 'ford' || u.camHidden || u.mesh?.visible === false) return false;
  // 兵の描画方式を切り替えても所属は変わらない。基本の姿にも同じ▼を残す。
  // 軽い基本の姿へ切り替わっても、見えている敵の所属印を消さない。
  const p = u.pos, cam = rt.camera.position, fog = rt.scene.fog;
  // 兵の姿を描く距離まで所属の印を残す。印だけ先に消して味方に見せない。
  // 森部は姿が読める範囲で▼へ渡し、それまでは行き先のピンを保つ。
  const range = Math.min(rt.def.missionStyle === 'ford' ? 55 : 170, rt.world.vis ?? 170, fog?.far ?? 170);
  let c = inouSignCache.get(u);
  if (rt.def.missionStyle === 'ford') {
    // 頭上だけ見えても、姿を見つけた事にはしない。遠い▼の列の代わりにピンで本人へ導く。
    // 画面上の体の高さを使い、携帯でも兵を見分けられる所で同じ本人の▼へ渡す。
    const e = rt.camera.matrixWorldInverse.elements;
    const depth = -(e[2] * p.x + e[6] * (p.y + .9) + e[10] * p.z + e[14]);
    const height = (u.bodyHeight || 1.72) * VIEW.h * rt.camera.projectionMatrix.elements[5] / (2 * Math.max(.01, depth));
    if (depth <= 0 || height < (c?.rt === sk(rt) && c.on ? 16 : 20) || !sightScreenUnit(rt, u)) {
      if (c) c.on = false;
      return false;
    }
  }
  const radius = range + (c?.rt === sk(rt) && c.on ? 3 : 0);
  if ((p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 >= radius * radius) {
    if (c) c.on = false;
    return false;
  }
  if (!c) { c = { rt: null, t: -99, seen: false }; inouSignCache.set(u, c); }
  if (c.rt !== sk(rt) || rt.t < c.t || rt.t - c.t >= .2 ||
      (cam.x - c.x) ** 2 + (cam.y - c.y) ** 2 + (cam.z - c.z) ** 2 > .25 ||
      (p.x - c.ux) ** 2 + (p.z - c.uz) ** 2 > .25) {
    c.rt = sk(rt); c.t = rt.t; c.x = cam.x; c.y = cam.y; c.z = cam.z; c.ux = p.x; c.uz = p.z;
    // 森部は頭上だけでなく胴が見える相手へ。土手の向こうに▼だけ浮かせない。
    // 体の見通しは使い回し、近くは壁、遠くは地形も胴の高さで調べる。
    const height = rt.def.missionStyle === 'ford' ? u.mounted ? 2 : 1.2 : inouSignHeight(u);
    c.seen = (rt.def.missionStyle !== 'ford' || sightScreenUnit(rt, u)) &&
      (rt.def.missionStyle === 'ford' && (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 > 22 * 22
      ? sightPoint(rt, p, 170, true, height)
      : !cameraWallBlocked(rt, cam, p, cam.y, p.y + height));
  }
  c.on = c.seen;
  return c.seen;
}
const distantCache = new WeakMap();
// 備えの中央と四隅を見る。見える一部があれば軍勢の気配を知らせる。
export function sightDistant(rt, ref, x, z, hw, hd, facing = 0) {
  let c = distantCache.get(ref);
  if (!c) { c = { rt: null, t: -99, seen: false, p: { x: 0, y: 0, z: 0 } }; distantCache.set(ref, c); }
  if (c.rt === sk(rt) && rt.t >= c.t && rt.t - c.t < 0.25) return c.seen;
  c.rt = sk(rt); c.t = rt.t; c.seen = false;
  const sn = Math.sin(facing), cs = Math.cos(facing), W = rt.world;
  for (let i = 0; i < 5; i++) {
    const lx = i ? (i <= 2 ? -hw : hw) : 0, lz = i ? (i % 2 ? -hd : hd) : 0;
    c.p.x = x + lx * cs + lz * sn; c.p.z = z - lx * sn + lz * cs;
    c.p.y = W.heightAt(c.p.x, c.p.z); // 幟だけ丘から出ていても、兵が見えた数にしない
    if (sightPoint(rt, c.p, (W.vis || 230) * 1.5 + 30, true)) { c.seen = true; break; }
  }
  return c.seen;
}
// 描画中の束から気配を読む。最大48か所だけ見通しを調べ、入れ物は使い回す。
// 隠した一人・間引いた列・押し引き・後詰めの網目も同じ条件で数える。
const meshSightCache = new WeakMap();
export function sightArmyMesh(rt, mesh, U, clash = false, budget = null) {
  if (!mesh) return 0;
  let c = meshSightCache.get(mesh);
  if (!mesh.count || !mesh.visible) { if (c) c.active = false; return 0; }
  for (let parent = mesh.parent; parent; parent = parent.parent) if (!parent.visible) { if (c) c.active = false; return 0; }
  if (!c) { c = { rt: null, t: -99, n: 0, active: false, i: 0, seen: 0, count: 0, p: { x: 0, y: 0, z: 0 } }; meshSightCache.set(mesh, c); }
  if (!c.active && c.count === mesh.count && c.rt === sk(rt) && rt.t >= c.t && rt.t - c.t < 0.5) return c.n;
  if (!c.active || c.rt !== sk(rt) || rt.t < c.t || c.count !== mesh.count) {
    c.rt = sk(rt); c.t = rt.t; c.active = true; c.i = c.seen = 0; c.count = mesh.count;
  }
  // 一つの備えに複数の束があっても、呼び出し元の残り地点数を共有する。
  // 負の値は途中。最後まで調べた時だけ人数と覚えた値を渡す。
  if (budget && budget.left <= 0) return -1;
  mesh.updateWorldMatrix(true, false);
  const mat = mesh.instanceMatrix.array, e = mesh.matrixWorld.elements;
  const info = mesh.geometry.attributes.aInfo?.array, host = mesh.geometry.attributes.aHost?.array;
  const slots = clash ? mesh.geometry.attributes.aClash.array : null;
  const count = mesh.count, samples = Math.min(48, count), cam = rt.camera?.position || rt.player.u.pos;
  let seen = c.seen;
  const end = budget ? Math.min(samples, c.i + budget.left) : samples;
  if (budget) budget.left -= end - c.i;
  for (let j = c.i; j < end; j++) {
    const i = Math.floor((j + 0.5) * count / samples), k = i * 16;
    if (mat[k] * mat[k] + mat[k + 2] * mat[k + 2] < 0.000001) continue;
    let ox = 0, oz = 0;
    if (slots) {
      const b = U.uBlk.value[Math.round(slots[i * 4])], b2 = U.uBlk2.value[Math.round(slots[i * 4])];
      if (b2.w > 0.5 || slots[i * 4 + 1] + 0.5 <= b.z) continue;
      const kc = b.z / Math.max(1, b2.z), fr = Math.floor(kc), row = slots[i * 4 + 2];
      oz = U.uSide.value * b.x + (row <= fr + 0.5 ? fr : kc) * 1.15 + U.uApp.value;
    }
    const x = mat[k + 12] + mat[k] * ox + mat[k + 8] * oz;
    const z = mat[k + 14] + mat[k + 2] * ox + mat[k + 10] * oz;
    c.p.x = e[0] * x + e[8] * z + e[12]; c.p.z = e[2] * x + e[10] * z + e[14];
    c.p.y = rt.world.heightAt(c.p.x, c.p.z);
    const d = Math.hypot(c.p.x - cam.x, c.p.z - cam.z);
    if (d < (U.uNearHide?.value || U.uNear?.value || 0)) continue;
    const f = host?.[i] > 0 ? Math.max(0, Math.min(1, (d - 24) / 24)) : 1;
    const cover = f * f * (3 - 2 * f);
    if (cover < 0.15) continue;
    const height = info?.[i * 4 + 1] === 4 ? 4.5 : 1.6;
    if (sightPoint(rt, c.p, (rt.world.vis || 230) * 1.5 + 30, true, height)) seen += cover;
  }
  c.i = end; c.seen = seen;
  if (end < samples) return -1;
  c.active = false; c.t = rt.t;
  c.n = seen ? Math.max(1, Math.round(count * seen / samples)) : 0;
  return c.n;
}
export function numberHint(n) { return n <= 0 ? '—' : n < 5 ? 'わずか' : n < 10 ? '数人' : n < 20 ? '十数人' : n < 60 ? 'ひと群れ' : '大勢'; }
export function woundHint(u) { return u.lastHitT < 10 && u.hp < u.maxHp * 0.35 ? '深手に見える' : u.lastHitT < 5 ? '手傷あり' : '構えている'; }
export function knownName(u) { return u.team === 0 || u.announced ? u.name : ''; }

// 札の人数と構えは、今見通せる組だけから読む。
export function groupSeen(rt, g) {
  for (const u of g.units) if (sightUnit(rt, u)) return true;
  return false;
}

// K696・K699（11/26）：戦が起きていない静かな段か。地図は敵の印を出さず、音は鬨・鉄砲を鳴らさない（全戦共通）。
// 戦の定義が calmStage(rt) を持てば、その段も静かな段に。flags.calm を立てても同じ。
export function calmPhase(rt) {
  const F = rt.flags || {};
  return !!(F.calm || F.k15stage === 'zenya' || F.k15stage === 'shizuka' || rt.def?.calmStage?.(rt));
}
