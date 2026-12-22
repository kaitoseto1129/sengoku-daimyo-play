// 近い歩き先を確かめ、山城の追従は既存の道へ回す。
import { groundAt } from './floors.js';
// 11/21 K564：Math.hypot は平方根の十倍遅い（箕作で一更新に三万五千回）。よく通る所は二つの数の平方根で同じ距離を出す
const hyp2 = (a, b) => Math.sqrt(a * a + b * b);
const TURNS = [0, 0.52, -0.52, 1.05, -1.05, 1.57, -1.57];
const MOUNTAIN_BATTLES = new Set(['shigisan', 'odani', 'inabayama', 'mitsukuri', 'iwamura', 'takato', 'takato_siege', 'tottori', 'iga', 'miki']);
// 12/17 クラウドし（重さ・山の戦：箕作 mitsukuri ほか MOUNTAIN_BATTLES）：素の walkable（戦が差し替えていない）で、山の決まり（noClimb か def.climbTan）があり
//   平場の定め（def.walkFloor）の無い戦は、walkable の最後が同じ「坂が climbTan 以下か道の上」を確かめ済み＝同じ点の坂（heightAt 三回）と道をもう一度読まない（答えは同じ・?k1217mf=0 で前）
const K1217MF = !(typeof location !== 'undefined' && /[?&]k1217mf=0(&|$)/.test(location.search));
function mountainFoot(W, x, z, y) {
  if (!W.walkable(x, z, y)) return false;
  if (K1217MF && !Object.prototype.hasOwnProperty.call(W, 'walkable') && (W.noClimb || W.def.climbTan != null) && !W.def.walkFloor) return true;
  return !W.slopeTan || W.slopeTan(x, z) <= (W.def.climbTan ?? 0.70) || W.onRoad(x, z);
}
// 12/12 F15（重さ d15 のごみ集め：localClear は一コマに約 250 回・そのうち 22% は同じコマの同じ線の確かめ直し。中の地面の読みが数の箱のごみの元の一つ）：
//   同じコマ（army.frameNo）・同じ from・to・mountain の答えを数の表（512 升・文字列を作らない）に控えて返す。升が埋まっていれば上書き（答えは同じ）。?f15lc=1 の時だけ（既定は切）
const F15LC = typeof location !== 'undefined' && /[?&]f15lc=1(&|$)/.test(location.search);
const LC_N = 512, LC_K = new Float64Array(LC_N * 4), LC_F = new Int32Array(LC_N).fill(-1), LC_R = new Uint8Array(LC_N), LC_YS = new Float64Array(LC_N);
export function localClear(army, from, to, mountain = false) {
  let lcAt = -1;
  if (F15LC && army.frameNo != null) {
    const k = ((from.x * 3.1 + from.z * 7.7 + to.x * 13.3 + to.z * 17.9) * 16 + (mountain ? 7 : 0)) & (LC_N - 1), q = k * 4;
    if (LC_F[k] === (army.frameNo << 1 | (mountain ? 1 : 0)) && LC_K[q] === from.x && LC_K[q + 1] === from.z && LC_K[q + 2] === to.x && LC_K[q + 3] === to.z && from.y === LC_YS[k]) return LC_R[k] === 1;
    lcAt = k;
  }
  const res = localClear0(army, from, to, mountain);
  if (lcAt >= 0) { const q = lcAt * 4; LC_F[lcAt] = army.frameNo << 1 | (mountain ? 1 : 0); LC_K[q] = from.x; LC_K[q + 1] = from.z; LC_K[q + 2] = to.x; LC_K[q + 3] = to.z; LC_YS[lcAt] = from.y; LC_R[lcAt] = res ? 1 : 0; }
  return res;
}
function localClear0(army, from, to, mountain) {
  if (army.wallBetween(from, -1, to)) return false;
  const dx = to.x - from.x, dz = to.z - from.z;
  const steps = Math.max(1, Math.ceil(hyp2(dx, dz) / 0.75));
  const lim = army.world.def.moveLim || 176;
  if (Math.abs(to.x) > lim || Math.abs(to.z) > lim) return false;
  let y = from.y;
  // 押し合いで道の外へ出た者は、登らずに低い側の道へ戻れる。
  let escaping = mountain && !mountainFoot(army.world, from.x, from.z, y);
  for (let i = 1; i <= steps; i++) {
    const x = from.x + dx * i / steps, z = from.z + dz * i / steps;
    const nextY = groundAt(army.world, x, z, y);
    const clear = mountain ? mountainFoot(army.world, x, z, y) : army.world.walkable(x, z, y);
    if (!clear && !(escaping && army.world.walkable(x, z, y) && nextY <= y + 0.02)) return false;
    if (clear) escaping = false;
    y = nextY;
  }
  return true;
}
// 入れ物は呼び手の兵が持つ。壁や深みを越えて輪へ集まらない。
export function localPoint(army, u, out, x, z, frontline = false) {
  out.x = x; out.z = z; out.y = u.pos.y;
  const road = mountainWay(army, u, out, frontline);
  if (road !== out) return road;
  if (localClear(army, u.pos, out)) return out;
  const h = Math.atan2(x - u.pos.x, z - u.pos.z), r = Math.min(4, Math.hypot(x - u.pos.x, z - u.pos.z));
  for (let scale = 1; scale >= 0.25; scale *= 0.5) for (const turn of TURNS) {
    out.x = u.pos.x + Math.sin(h + turn) * r * scale;
    out.z = u.pos.z + Math.cos(h + turn) * r * scale;
    if (localClear(army, u.pos, out)) return out;
  }
  out.x = u.pos.x; out.z = u.pos.z;
  return out;
}

// 山城の追従は、近い避け足だけでは九十九折りの内側へ戻り続ける。
// 描いた道の交差をつなぎ、閉じた門・切岸を越えない道だけを使う。
function mountainNet(army) {
  const nodes = [], segments = [];
  for (const path of army.world.def.paths) {
    const pts = path.pts || path;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      segments.push({ x: a[0], z: a[1], dx: b[0] - a[0], dz: b[1] - a[1], cuts: [0, 1] });
    }
  }
  for (let i = 0; i < segments.length; i++) for (let j = i + 1; j < segments.length; j++) {
    const a = segments[i], b = segments[j], den = a.dx * b.dz - a.dz * b.dx;
    if (Math.abs(den) < 1e-8) continue;
    const dx = b.x - a.x, dz = b.z - a.z;
    const t = (dx * b.dz - dz * b.dx) / den, s = (dx * a.dz - dz * a.dx) / den;
    if (t >= 0 && t <= 1 && s >= 0 && s <= 1) { a.cuts.push(t); b.cuts.push(s); }
  }
  const point = (x, z) => {
    for (let i = 0; i < nodes.length; i++) if (Math.hypot(nodes[i].x - x, nodes[i].z - z) < 0.05) return i;
    nodes.push({ x, z, y: army.world.heightAt(x, z), links: [] });
    return nodes.length - 1;
  };
  for (const s of segments) {
    s.cuts.sort((a, b) => a - b);
    let prev = point(s.x, s.z);
    for (let i = 1; i < s.cuts.length; i++) {
      const lo = s.cuts[i - 1], hi = s.cuts[i], n = Math.ceil(Math.hypot(s.dx, s.dz) * (hi - lo) / 3);
      for (let k = 1; k <= n; k++) {
        const t = lo + (hi - lo) * k / n, next = point(s.x + s.dx * t, s.z + s.dz * t);
        if (next !== prev) {
          const e = { a: prev, b: next, d: Math.hypot(nodes[next].x - nodes[prev].x, nodes[next].z - nodes[prev].z), at: -1, clear: false };
          nodes[prev].links.push(e); nodes[next].links.push(e);
        }
        prev = next;
      }
    }
  }
  const n = nodes.length;
  return { nodes, dist: new Float64Array(n), prev: new Int32Array(n), queued: new Uint8Array(n), queue: new Int32Array(n + 1) };
}

// 行軍中の兵は既に持っている道順を使う。全員に道網の探索を繰り返させない。
function columnWay(army, u, want) {
  const q = u._columnWay || (u._columnWay = { x: 0, z: 0, at: -1, gx: Infinity, gz: Infinity });
  if (q.at > army.time && Math.hypot(want.x - q.gx, want.z - q.gz) < 2) return q;
  q.at = army.time + 0.5; q.gx = want.x; q.gz = want.z;
  q.x = want.x; q.z = want.z;
  if (localClear(army, u.pos, want, true)) return q;
  const g = u.group, path = g.path;
  let from = 1, to = 1, near = Infinity, goal = Infinity, px = u.pos.x, pz = u.pos.z, gx = want.x, gz = want.z;
  for (let i = 1; i <= Math.min(g.pathIdx, path.length - 1); i++) {
    const a = path[i - 1], b = path[i], dx = b[0] - a[0], dz = b[1] - a[1], d2 = dx * dx + dz * dz;
    if (d2 < 0.01) continue;
    const t = Math.max(0, Math.min(1, ((u.pos.x - a[0]) * dx + (u.pos.z - a[1]) * dz) / d2));
    const x = a[0] + dx * t, z = a[1] + dz * t;
    const d = Math.hypot(u.pos.x - x, u.pos.z - z) + Math.abs(u.pos.y - army.world.heightAt(x, z));
    if (d < near) { near = d; from = i; px = x; pz = z; }
    const s = Math.max(0, Math.min(1, ((want.x - a[0]) * dx + (want.z - a[1]) * dz) / d2));
    const wx = a[0] + dx * s, wz = a[1] + dz * s, wd = Math.hypot(want.x - wx, want.z - wz);
    if (wd < goal) { goal = wd; to = i; gx = wx; gz = wz; }
  }
  if (Math.hypot(u.pos.x - px, u.pos.z - pz) > 1.5) { q.x = px; q.z = pz; }
  else if (from !== to) {
    // 折れの角の上では、手前の区間の終わり（＝今いる角）を選びがち。そこを目指すと角で立ち止まり、列が山の途中に残る（11/4 稲葉山の七曲り）。角に着いていれば次の角へ
    let k = from < to ? from : from - 1;
    if (Math.hypot(u.pos.x - path[k][0], u.pos.z - path[k][1]) < 1.5) k = Math.max(0, Math.min(path.length - 1, from < to ? k + 1 : k - 1));
    const p = path[k]; q.x = p[0]; q.z = p[1];
  }
  else { q.x = gx; q.z = gz; }
  return q;
}
export function mountainWay(army, u, want, frontline = false) {
  const W = army.world, g = u.group;
  const front = frontline || u.frontlineStep?.gap && u.frontlineStep.until > army.time;
  // 金ヶ崎の退く列も既存の道順だけを使う。指定のない戦の歩みは変えない。
  if (want && !u.isPlayer && !u.target && !u.fleeing && g &&
      (g.followColumnRoad && g.pathIdx > 0 || g.team === 0 && (W.def.followColumnRoad || W.def.battleKey === 'shigisan' || W.def.battleKey === 'iwamura' && g.pathIdx > 0)) &&
      g.roadColumn && g.order === 'path' && g.path?.length > 1) return columnWay(army, u, want);
  // 寄せる小勢も既存の道を使う。門や崖の向こうへ直進させない。
  if (!want || want === u._mountainWant || u.isPlayer || u.naka || u.climb || u.fleeing || u.target && !front ||
      !front && (!g?.isPlayerSquad || (g.order !== 'follow' && g.order !== 'attack') ||
      (!MOUNTAIN_BATTLES.has(W.def.battleKey) && !W.noClimb && W.def.climbTan == null)) || !W.def.paths?.length) return want;
  const q = u._mountainWant || (u._mountainWant = { x: 0, z: 0, y: 0, path: [], idx: 0, at: -1, gx: Infinity, gz: Infinity });
  // 陣形の端が崖に入った時は、組頭のいる足場へ寄る。登れる傾きは緩めない。
  const goal = !front && !mountainFoot(W, want.x, want.z, u.pos.y) ? g.isPlayerSquad && army.playerUnit?.alive ? army.playerUnit.pos : g.anchor : want;
  if (q.at <= army.time || Math.hypot(goal.x - q.gx, goal.z - q.gz) > 4) {
    q.at = army.time + (front ? 2 : 0.7) + (u.id % 7) * 0.04; q.gx = goal.x; q.gz = goal.z;
    q.path.length = 0; q.idx = 0; q.direct = false;
    if (localClear(army, u.pos, goal, true)) {
      if (goal === want) return want;
      q.x = goal.x; q.z = goal.z; q.y = u.pos.y;
      q.direct = true; return q;
    }
    q.direct = false;
    const net = army._mountainNet || (army._mountainNet = mountainNet(army));
    const { nodes, dist, prev, queued, queue } = net;
    dist.fill(Infinity); prev.fill(-1); queued.fill(0);
    let head = 0, tail = 0;
    // 合流点は自分から歩いて届く道だけ。近くの別の折れへ飛び移らない。
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i], d = hyp2(p.x - u.pos.x, p.z - u.pos.z);
      if (d > 12 || !localClear(army, u.pos, p, true)) continue;
      dist[i] = d; queue[tail] = i; tail = (tail + 1) % queue.length; queued[i] = 1;
    }
    while (head !== tail) {
      const i = queue[head]; head = (head + 1) % queue.length; queued[i] = 0;
      for (const e of nodes[i].links) {
        const j = e.a === i ? e.b : e.a, d = dist[i] + e.d;
        if (d >= dist[j]) continue;
        if (e.at <= army.time) { e.at = army.time + 0.5; e.clear = localClear(army, nodes[e.a], nodes[e.b], true); }
        if (!e.clear) continue;
        dist[j] = d; prev[j] = i;
        if (!queued[j]) { queue[tail] = j; tail = (tail + 1) % queue.length; queued[j] = 1; }
      }
    }
    let end = -1, best = Infinity;
    const gy = W.heightAt(goal.x, goal.z);
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i], d = hyp2(p.x - goal.x, p.z - goal.z);
      if (!Number.isFinite(dist[i]) || d > 24) continue;
      // 崖上の持ち場も、同じ高さの近い道へ収める。近い別の曲輪を選ばない。
      const score = d + Math.abs(p.y - gy) * 2 + dist[i] * 0.002;
      if (score < best) { best = score; end = i; }
    }
    for (let i = end; i >= 0; i = prev[i]) q.path.push(i);
    q.path.reverse();
  }
  if (q.direct) { q.x = goal.x; q.z = goal.z; return q; }
  if (!q.path.length) {
    if (!front) return want;
    q.x = u.pos.x; q.z = u.pos.z; q.y = u.pos.y;
    return q;
  }
  const nodes = army._mountainNet.nodes;
  while (q.idx < q.path.length - 1 && Math.hypot(nodes[q.path[q.idx]].x - u.pos.x, nodes[q.path[q.idx]].z - u.pos.z) < 1.2 &&
    localClear(army, u.pos, nodes[q.path[q.idx + 1]], true)) q.idx++;
  const p = nodes[q.path[q.idx]];
  q.x = p.x; q.z = p.z; q.y = u.pos.y;
  if (q.idx === q.path.length - 1 && localClear(army, u.pos, goal, true)) { q.x = goal.x; q.z = goal.z; }
  return q;
}

// 出す時と、歩けない場所に残った時だけ、同じ側の近い足場へ戻す。
export function recoverGround(army, u, relocate = true) {
  if (u.isPlayer || u.climb || u.perch || u.naka || army.world.walkable(u.pos.x, u.pos.z, u.pos.y)) return false;
  const q = u._groundRecovery || (u._groundRecovery = { x: 0, z: 0 });
  const lim = (army.world.def.moveLim || 176) - 0.3;
  // 11/18 夜50-04（小谷 probe：谷の頭 (-45,-42)・(-52,-35)・九十九折りの下 (-58,-115) は道の外の急な斜面で、道まで八m を越え、
  //   八m 内に足場が見つからない兵が二十秒立ち尽くした）：八m の先は一m 刻みで十四m まで探す
  for (let r = 0.5; r <= 14; r += r < 8 ? 0.5 : 1) for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8; q.x = u.pos.x + Math.sin(a) * r; q.z = u.pos.z + Math.cos(a) * r;
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || !army.world.walkable(q.x, q.z, u.pos.y) || army.wallBetween(u.pos, -1, q) || army.solids?.length && army.solidBlocked?.(u, q.x, q.z)) continue;   // 11/18 K168：足場を探す先が建物の中なら次へ
    // 出現時だけ置き直す。遊んでいる兵は見つけた足場へ歩いて戻る。
    if (!relocate) return q;
    u.pos.x = q.x; u.pos.z = q.z; u.mv.x = u.mv.z = u.push.x = u.push.z = 0; return true;
  }
  return false;
}
