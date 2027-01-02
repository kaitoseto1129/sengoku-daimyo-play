import { ROOT1227 } from './root_soldiers.js';
import { heichouSeen } from './heichou_army.js';
import { K1686, dressSkip } from './k1686_skip.js';   // K1686 飛ばす釦の共通の部品
import { keepSpaced } from './guide_1218.js';
// ======================================================================
// 進軍の序（kaito 12/08「進軍する所から入れたい。全ての戦で、自分も1分ぐらい進軍、戦闘配置につく所。出発して進軍からスタート。
//   もちろんスキップできる。どういう人たちが一緒についてきたのか見えたらいい。笛や音を鳴らす人、兵糧を運んでいる人、騎馬武者も。みんな隊列で」）
//
// 戦の定義に一行足すだけで動く（鍵は shingun。march は戦ごとの段の名に使われているので別の名にした）：
//   shingun: true                                   … 道は敵と反対の向きへ自分で引く（約九十m）。天気はその戦のまま
//   shingun: { from: [x, z], via: [[x, z], …], to: [x, z], weather: { time, rain, mist, keep }, column: [...], speed }
//     from  … 出発の所（無ければ自分で引く）。to … 配置の所（無ければその戦の始まりの持ち場＝本人の今の所）
//     weather.time … 'storm'・'morning'・'after'・'dusk'・'night'（world の setTime）。rain … 0〜1。mist … 秒（朝霧が晴れるまで）
//     weather.keep … 着いた後もその天気のまま（無ければ着いた時に元の空へ戻す）
//     column … 隊列（前から順）。[{ role, type, n, o }]。無ければ史実の行軍の順（下の COLUMN）
// 序の間は戦の時計（rt.t）・筋書き（def.update・after）・大将の頭（AI）・敵味方の隊を止め、列だけが道を歩く。
// 本人は列の中ほど（長柄の組の中）。手を離せば列の歩みに付いて歩き、押せば自分の足で歩く。配置の所に着く・右下の印を押す・百二十秒で、
// そのまま今の戦の始まりへ繋がる（読み込みの切れ目なし）。着いた列は道の脇に横へ開いて並び、画面の外で静かに外す（本物の兵の上限を守る）。
// 字は出さない（Simple の決まり）。飛ばす印は ▶▶ の絵だけ。
// ======================================================================
import { yomichiStart, yomichiEnd } from './yomichi.js';
import { allyGroup } from './bhelp.js';
import { SOLIDS } from './props.js';
import { MEM_TIGHT } from './settings.js';
import { marchSound, sfx } from './audio.js';

// 史実の行軍の順（『雑兵物語』・『甲陽軍鑑』の押し前の列。先手の物見 → 旗・馬印 → 貝と太鼓 → 鉄砲 → 弓 → 長柄 → 騎馬 → 大将と近習 → 小荷駄 → 後備え）
//   本人の組は長柄の所（me: true の前に入る）。携帯は数を約七割に（本物の兵の上限）
const COLUMN = [
  { role: 'scout', type: 'cavalry', n: 2 },
  { role: 'flags', type: 'ashigaru', n: 3, o: { flagScale: 2.6, weapon: 'none', dmg: 0 } },
  { role: 'music', type: 'ashigaru', n: 2, o: { flag: null, weapon: 'none', dmg: 0 } },   // 法螺貝と陣太鼓（音はこの二人の所から）
  { role: 'gun', type: 'gun', n: 6, era: 1555 },
  { role: 'bow', type: 'bow', n: 4 },
  { role: 'spear', type: 'ashigaru', n: 8 },
  { role: 'me' },
  { role: 'spear2', type: 'ashigaru', n: 6 },
  { role: 'horse', type: 'cavalry', n: 4 },
  { role: 'lord', type: 'busho', n: 1, extra: [{ type: 'ashigaru', n: 1, std: true }, { type: 'samurai', n: 3 }] },
  { role: 'baggage', type: 'porter', n: 6 },
  { role: 'rear', type: 'ashigaru', n: 5 },
];
const GAP = 3.2;        // 組と組の間（m）
const ROW = 1.15;       // 列の一人の奥行き（二列で歩く）
const SPEED = 1.55;     // 行軍の歩み（m/秒。甲冑と荷で一刻に一里半ほど）

const on = () => typeof window === 'undefined' || !window.__noMarch;
function yearOf(rt) { const y = rt.army?.hooks?.year; return Number.isFinite(y) ? y : 1575; }
function inSolid(x, z) { for (const o of SOLIDS) if (x > o.x0 - 1.2 && x < o.x1 + 1.2 && z > o.z0 - 1.2 && z < o.z1 + 1.2) return true; return false; }

// 道の長さと、道の上の距離 s の所
function roadLen(R) { let L = 0; for (let i = 1; i < R.length; i++) L += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); return L; }
function roadAt(R, s) {
  if (s <= 0) { const [a, b] = R, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: a[0] + (b[0] - a[0]) / l * s, z: a[1] + (b[1] - a[1]) / l * s, h: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
  for (let i = 1; i < R.length; i++) {
    const a = R[i - 1], b = R[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (s <= l || i === R.length - 1) { const k = l ? s / l : 0; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, h: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
    s -= l;
  }
  return { x: R[0][0], z: R[0][1], h: 0 };
}
function roadProj(R, x, z) {
  let best = 1e9, bs = 0, acc = 0;
  for (let i = 1; i < R.length; i++) {
    const [ax, az] = R[i - 1], [bx, bz] = R[i], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, l = Math.sqrt(l2);
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < best) { best = d; bs = acc + t * l; }
    acc += l;
  }
  return { s: bs, d: best };
}

// 敵の重心（序の道を引く向きと、着いた後に向く向き）
function foeCenter(rt, P) {
  let sx = 0, sz = 0, n = 0;
  for (const g of rt.army.groups) {
    if (g.team !== 1 || g.hidden || g.ambush || g.civ || g.people || g.peaceful) continue;
    for (const q of g.units) if (q.alive && Math.hypot(q.pos.x - P.x, q.pos.z - P.z) < 420) { sx += q.pos.x; sz += q.pos.z; n++; }
  }
  return n >= 4 ? { x: sx / n, z: sz / n } : null;
}

// from が無い戦：配置の所から敵と反対へ、歩ける・建物の無い・段差の小さい真っすぐな道を探す（九十 → 七十二 → 五十六m、左右へ振る）
function autoFrom(rt, to, foe) {
  const W = rt.world, lim = (W.def?.moveLim || rt.def.moveLim || 176) - 10;
  const base = foe ? Math.atan2(to.x - foe.x, to.z - foe.z) : (rt.player.u.heading + Math.PI);
  const ok = (x, z) => Math.abs(x) < lim && Math.abs(z) < lim && Number.isFinite(W.heightAt(x, z)) && W.walkable(x, z) && !inSolid(x, z);
  for (const D of [92, 74, 58, 44]) for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) {
    const a = base + da, bx = to.x + Math.sin(a) * D, bz = to.z + Math.cos(a) * D;
    if (!ok(bx, bz)) continue;
    let good = true, prevH = W.heightAt(bx, bz);
    for (let s = 3; s <= D - 3 && good; s += 3) {
      const x = bx + (to.x - bx) * s / D, z = bz + (to.z - bz) * s / D, h = W.heightAt(x, z);
      if (!ok(x, z) || Math.abs(h - prevH) > 1.6) good = false; prevH = h;
    }
    // 後ろの組が歩き出す所（出発の所の更に後ろ）も歩けるか
    for (let s = 6; s <= 40 && good; s += 6) { const x = bx + Math.sin(a) * s, z = bz + Math.cos(a) * s; if (!(Math.abs(x) < lim + 6 && Math.abs(z) < lim + 6) || !Number.isFinite(W.heightAt(x, z))) good = false; }
    if (good) return [bx, bz];
  }
  return null;
}

function columnList(rt, M) {
  const yr = yearOf(rt), tight = MEM_TIGHT ? 0.7 : 1;
  const src = Array.isArray(M.column) ? M.column : COLUMN;
  const out = [];
  for (const c of src) {
    if (c.role === 'me') { out.push(c); continue; }
    if (c.era && yr < c.era) continue;   // 鉄砲の伝来より前は鉄砲の組を抜く
    if (rt.def.noHorse && (c.type === 'cavalry' || c.role === 'lord')) continue;
    const n = Math.max(1, Math.round((c.n || 1) * (c.role === 'scout' || c.role === 'music' || c.role === 'lord' ? 1 : tight)));
    const list = [{ type: c.type, n, o: { ...(c.o || {}), keep: true } }];
    for (const e of c.extra || []) {
      if (e.std) list.push({ type: 'ashigaru', n: 1, o: { standard: rt.def?.sides?.a?.mon || 'oda', flag: null, weapon: 'none', dmg: 0, keep: true } });
      else list.push({ type: e.type, n: Math.max(1, Math.round(e.n * tight)), o: { ...(e.o || {}), keep: true } });
    }
    out.push({ ...c, list, count: list.reduce((a, e) => a + e.n, 0) });
  }
  return out;
}

function moveSquad(rt, x, z, h) {
  for (const q of rt.squadGroups || []) {
    const c = q.center?.(); if (!c) continue;
    const tx = x - Math.sin(h) * 3.5, tz = z - Math.cos(h) * 3.5, dx = tx - c.x, dz = tz - c.z;
    if (q.anchor) { q.anchor.x += dx; q.anchor.z += dz; }
    for (const u of q.units) if (u.alive) { u.pos.x += dx; u.pos.z += dz; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.mesh?.position.copy(u.pos); u.moveTo = null; u.target = null; u.warpedOnce = true; }
  }
}
const K1402H = typeof location === 'undefined' || !/[?&]k1402h=0/.test(location.search);
function placeMe(rt, x, z, h) {
  const u = rt.player.u, dx = x - u.pos.x, dz = z - u.pos.z;
  for (const t of rt.tomoUnits || []) if (t.alive && !t.gone && !t.woundOut) { t.pos.x += dx; t.pos.z += dz; t.pos.y = rt.world.heightAt(t.pos.x, t.pos.z); t.mesh.position.copy(t.pos); t.moveTo = null; t.target = null; }
  u.heading = h; rt.player.yaw = h;
  u.pos.set(x, rt.world.heightAt(x, z), z); u.mesh.position.copy(u.pos); u.moveTo = null; u.target = null;
  if (u._rvP) u._rvP[0] = u._rvP[1] = NaN;
  // K1402（12/23 クラウドさ・kaito「走り方もおかしい」）：乗っている間の馬は本人の体（u.mesh）の子で位置は 0。ここで世界の位置を書くと、馬だけ数十 m 離れた所に立ち、
  //   本人は馬の無いまま乗った形（膝を曲げて跳ねる）で駆けて見えた（姉川の行軍の後・馬は 27m 先）。体の子の時は書かない。?k1402h=0 で前
  const L = rt.player.horse?.userData?.horse; if (rt.player.mounted && rt.player.horse) { if (!(K1402H && rt.player.horse.parent === u.mesh)) rt.player.horse.position.set(x, u.pos.y, z); if (L) { L.x = x; L.z = z; } }
  moveSquad(rt, x, z, h);
}

// 着いた後の組の立ち所：配置の所の左右へ横に開く（前の組ほど前、後ろの組ほど後ろ）。歩けない所は道の上へ戻す
function deploySpot(rt, end, eh, i, k, n) {
  const W = rt.world, lim = (W.def?.moveLim || rt.def.moveLim || 176) - 8;
  const fx = Math.sin(eh), fz = Math.cos(eh), rx = Math.cos(eh), rz = -Math.sin(eh);
  const side = i % 2 ? 1 : -1, lat = 9 + Math.floor(i / 2) * 7, fwd = k < 0 ? -10 - Math.floor(i / 2) * 3 : 2 - Math.floor(i / 2) * 2;
  for (const s of [1, 0.7, 0.45, 0.25]) {
    const x = end.x + fx * fwd + rx * side * lat * s, z = end.z + fz * fwd + rz * side * lat * s;
    if (Math.abs(x) < lim && Math.abs(z) < lim && W.walkable(x, z) && !inSolid(x, z)) return [x, z];
  }
  return [end.x - fx * (12 + i * 4), end.z - fz * (12 + i * 4)];
}

// 全戦の一行の表（戦の id → true か { weather, from, to, … }）。戦の定義に shingun があればそちらが先。
//   ここに足す前に、描かずの通し（序が始まり・着き・戦の時計が進み・誤り0）を通す
export const SHINGUN = {
  // 12/08 描かずの通しで序が着き、戦の時計が進み、誤り0だった織田家編の戦（越前・三木は列の中で詰まったので外した。道が引けない戦も外れる）
  inou: true,
  moribe: true,
  sunomata: true,
  inabayama: true,
  kanegasaki: true,
  anegawa: true,
  nodafukushima: true,
  shiga: true,
  // 12/11 kaito_play_1211 の5・15（始まる前の敵・急に動く）：道を自動で引くと出発の所が琵琶湖の中（x231・岸は x198）になり、本人が岸へ押し戻されて
  //   南の石段の僧兵の塊（160,52）の十二m 脇（169,44）に立ったまま序が八十一秒続いた。坂本の道（z7）の岸の内から出る（?k1211hi=0 で前）
  hieizan: typeof location !== 'undefined' && /[?&]k1211hi=0(&|$)/.test(location.search) ? true : { from: [195, 7] },
  mikatagahara: true,
  tonezaka: true,
  odani: true,
  nagashima: true,
  iwamura: true,
  saika: true,
  tedorigawa: true,
  arioka: true,
  iga: true,
  tottori: true,
  takato: true,
};

export function prologueStart(rt, id) {
  const def = rt.def, own = def?.shingun && typeof def.shingun === 'object' || def?.shingun === true ? def.shingun : null;
  const M0 = own ?? (id && SHINGUN[id]) ?? (typeof window !== 'undefined' && window.__marchAll && !def.town && !def.dojo && !def.mapCastle && !def.noMarch ? true : null);
  if (!M0 || !on() || def.town || def.dojo || def.mapCastle || rt.tut || rt.G?.lord) return false;
  const M = M0 === true ? {} : M0;
  const u = rt.player?.u; if (!u) return false;
  const W = rt.world;
  const to = M.to ? { x: M.to[0], z: M.to[1] } : { x: u.pos.x, z: u.pos.z };
  const toH = M.to ? (M.facing ?? u.heading) : u.heading;
  const foe = foeCenter(rt, to);
  const from = M.from || autoFrom(rt, to, foe);
  if (!from) { rt.flags.prologueWhy = '道が引けず'; return false; }
  const R = [[from[0], from[1]], ...(M.via || []).map((q) => [q[0], q[1]]), [to.x, to.z]];
  const L = roadLen(R); if (L < 25) return false;
  const speed = M.speed || SPEED;
  const cols = columnList(rt, M);
  // 列を道の上に並べる：本人（me）を s=0（出発の所）に置き、前の組は前へ、後ろの組は後ろへ
  const meI = cols.findIndex((c) => c.role === 'me');
  const ahead = cols.slice(0, meI < 0 ? cols.length : meI), behind = meI < 0 ? [] : cols.slice(meI + 1);
  const P = { id, R, L, speed, to, toH, t: 0, groups: [], held: [], heads: [], done: false, endH: Math.atan2(R[R.length - 1][0] - R[R.length - 2][0], R[R.length - 1][1] - R[R.length - 2][1]) };
  const lenOf = (c) => Math.ceil(c.count / 2) * ROW;
  let s = 4.5;
  const plan = [];
  for (let i = ahead.length - 1; i >= 0; i--) { const c = ahead[i], l = lenOf(c); plan.push({ c, s0: s + l / 2, k: 1 }); s += l + GAP; }
  s = -3.5;
  for (const c of behind) { const l = lenOf(c); plan.push({ c, s0: s - l / 2, k: -1 }); s -= l + GAP; }
  const face = foe ? Math.atan2(foe.x - to.x, foe.z - to.z) : P.endH;
  let di = 0;
  for (const p of plan) {
    const q = roadAt(R, p.s0);
    let g;
    try {
      g = allyGroup(rt, { fixed: true, name: '行軍の列', fullStrength: true, anchor: { x: q.x, z: q.z }, facing: q.h, width: 2, aggro: 0, seekRange: 0, order: 'hold', noAI: true, noRout: true }, p.c.list);
    } catch (e) { console.error(e); continue; }
    g.marchDeco = true; g.prologue = true; g.arriveNoncombat = true; g.ai = false; g.guard = false; g.stay = false; g.noRing = true;
    for (const x of g.units) { x.noTarget = true; x.marchDeco = true; }
    g.roadColumn = true; g.formation = 'column'; g.colW = 2; g.spacing = ROW;
    g.speed = speed;
    // 道の残り（この組の今の所より先の点）→ 配置の所の脇
    const stop = deploySpot(rt, to, face, di++, p.k, plan.length);
    const pts = []; let acc = 0;
    for (let i = 1; i < R.length; i++) { acc += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); if (acc > p.s0 + 1 && i < R.length - 1) pts.push(R[i]); }
    if (p.k > 0) pts.push([to.x + Math.sin(P.endH) * 2, to.z + Math.cos(P.endH) * 2]);
    pts.push(stop);
    g._proPath = pts; g._proStop = stop; g._proFace = face; g._proS0 = p.s0;
    g.path = pts.map((v) => [v[0], v[1]]); g.pathIdx = 0; g.order = 'path';
    g.onArrive = (gg) => { gg._marchDone = true; gg.order = 'hold'; gg.formation = gg.units.some((x) => x.type === 'ashigaru') ? 'yari' : 'line'; gg.yariRanks = 2; gg.facing = face; if (gg.anchor) { gg.anchor.x = stop[0]; gg.anchor.z = stop[1]; } };
    P.groups.push(g);
    if (p.c.role === 'music' || p.c.role === 'lord') P.heads.push({ g, role: p.c.role });
  }
  if (!P.groups.length) return false;
  // 本人と組を出発の所へ（開戦の二秒の内。飛んだと分からない）
  placeMe(rt, from[0], from[1], Math.atan2(R[1][0] - from[0], R[1][1] - from[1]));
  for (const q of rt.squadGroups || []) { P.held.push({ g: q, order: q.order, aggro: q.aggro, anchor: q.anchor && { ...q.anchor }, squad: true }); q.order = 'follow'; }
  P.Wt = M.weather || {};   // 天気は最初のコマで掛ける（組み立ての残りが空を戻す戦がある。桶狭間の『出る時は曇り』）
  P.cap = Math.max(60, L / speed * 1.7);
  rt._prologue = P;
  P.lead = (me) => lead(rt, P, me);
  skipIcon(rt, P);
  return true;
}

// 手を離した本人を、列の中の自分の所（出発の所から列の歩みで進む点）へ付いて歩かせる
function lead(rt, P, me) {
  if (P.done) return null;
  const pr = roadProj(P.R, me.pos.x, me.pos.z);
  const slot = Math.min(P.L, P.t * P.speed);
  if (pr.s >= P.L - 1.5 && pr.d < 4) return null;
  const q = roadAt(P.R, Math.min(P.L, pr.s + 3.5));
  const dx = q.x - me.pos.x, dz = q.z - me.pos.z, d = Math.hypot(dx, dz) || 1;
  const want = Math.max(0, Math.min(3.6, P.speed + (slot - pr.s) * 0.6 + (pr.d > 2 ? 1 : 0)));
  if (want < 0.15) return null;
  return { x: dx / d, z: dz / d, ml: Math.max(0.3, want / 3.7) };
}

// K1225MP（12/25 kaito「映っている兵が近づくと消える」は一切禁止）：行軍の列の片付けは「体（mesh）が見えていない」者も外していたが、遠い兵は軽い描き（焼いた動き・束）で
//   映っているので、画面の中でその場で消えた（金ヶ崎の近づく試し 描く・TOUCH=1：行軍の列の足軽・鉄砲 7 人が本人 36〜44m・カメラ 49〜54m で外し）。
//   外すのは画面の外か霧の果ての九割より奥の者だけ。?k1225mp=0 で前
const K1225MP = typeof location === 'undefined' || !/[?&]k1225mp=0(&|$)/.test(location.search);
// 12/26 F12：列の片付けは前のコマの「画面の外」の印（u.offscreen）で外していた。カメラを振った直後に映った列の兵（桶狭間 40m 先・画面の真ん中）が消えた。
//   外す前に今のカメラで画面に入るかを測り直し、入る者は外さない。
// 1/02 雲C16（K1882 の残り）：印は一つ前のカメラで作られ、時計（片付け）はカメラが動いた後に回る。長島の近づく試しで 43m の味方が映ったまま外れた → 既定を入に（?f12rel=0 で前）
const F12REL = typeof location === 'undefined' || !/[?&]f12rel=0(&|$)/.test(location.search);
let f12Sweep = 0;
let f12M = null, f12C = null, f12F = -1;   // 12/26 F12：行列は掃き一回に一度だけ作る（前は兵ごとに clone・答えは同じ）
function f12InView(cam, v) {
  if (!cam || !cam.projectionMatrix) return false;
  if (f12C !== cam || f12F !== f12Sweep) { cam.updateMatrixWorld(); (f12M ??= cam.projectionMatrix.clone()).multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); f12C = cam; f12F = f12Sweep; }
  const e = f12M.elements;
  const x = v.pos.x, y = v.pos.y + 1, z = v.pos.z, w = e[3] * x + e[7] * y + e[11] * z + e[15];
  if (w <= 0.1) return false;
  const nx = (e[0] * x + e[4] * y + e[8] * z + e[12]) / w, ny = (e[1] * x + e[5] * y + e[9] * z + e[13]) / w;
  return Math.abs(nx) < 1.2 && Math.abs(ny) < 1.3;
}
const K1223_WAIT = !(typeof location !== 'undefined' && /[?&]k1223wait=0(&|$)/.test(location.search));
const WAIT_IDS = new Set(['inou', 'moribe', 'sunomata']); // 桶狭間は重さの帳で一コマ中央ms が旧の約2倍（12/24 二度測り）なので外す
// 待つのは無料の四戦だけ（初めての人が手を離して見る戦）。関ヶ原など列の長い戦は、列が本人の近くに残ると描く回数が上限を越えた（budget 12/24：k06 90／50）
const K1211_5_OFF = typeof location !== 'undefined' && /[?&]k1211_5=0(&|$)/.test(location.search);
// 01/01 iMac JPjoy 三十二本目（K0101PRO・自動の目 1/1「森部 段2 横一列の槍が無い」・紙 docs/specs/k0101_jo_tome.md）：留めるのは序の始めの一度だけで、
//   その後に出来た組（布陣の表の塊＝森部「織田の旗本の後ろ 一〜三」は川の中 z77・斎藤の先手の 18m 前）は寄せ 15・探し 16 のまま序の間に先手へ掛かり、
//   序が明けた 0〜19 秒に「柴田勝家の先手」21 人のうち 18 人が討たれて、本人の入る横一列が無くなっていた（描かずの数え）。
//   序の間は半秒ごとに、まだ留めていない組も同じ形で留める（明けたら元へ・releaseAll は前のまま）。?k0101pro=0 で前
const K0101PRO = !(typeof location !== 'undefined' && /[?&]k0101pro=0(&|$)/.test(location.search));
function holdAll(rt, P) {
  for (const g of rt.army.groups) {
    if (g.prologue || g.isPlayerSquad || g.isRunner || !g.units || !(g.count > 0)) continue;
    if (g._proHeld) continue;   // K0101PRO：二度留めない（元の下知を上書きしない）。始めの一度は誰も留まっていないので前と同じ
    const c = g.center?.(); if (!c) continue;
    P.held.push({ g, order: g.order, aggro: g.aggro, anchor: g.anchor, speed: g.speed, holdFire: g.holdFire, fire: g.fire, seekRange: g.seekRange });
    g.order = 'hold'; g.aggro = 0; g.anchor = { x: c.x, z: c.z }; g._proHeld = true;
    // K0101PRO その二：留めた組の兵も「近い敵とは号令に関わらず打ち合う」（army_think.js 持ち場 15m・一人二人の組 32m・F41 前へ 60m）で相手を持ち、序の間に前へにじり出ていた
    //   （森部：留めた斎藤の先手 40 人のうち 19〜23 人が相手持ち・z71→83）。序の間は今ある noEngage の印で止め、明けたら外す（元から noEngage の組は触らない）
    if (K0101PRO && !g.noEngage) { g.noEngage = true; g._proNoEng = true; }
    // 12/11 kaito_play_1211 の5「始まりから両軍の数が減る」：序の間（戦の時計 0）に鉄砲・弓が撃ち合い、開戦の前に両軍が傷を負い倒れていた
    //   （描かずの数え：雑賀・手取川で序の百秒に傷2〜5人・倒れ数人ずつ）。序の間は撃たせず、探しにも行かせない。着いたら元へ戻す。?k1211_5=0 で前
    if (!K1211_5_OFF) { g.holdFire = true; g.fire = false; g.seekRange = 0; g._proQuiet = true; for (const u of g.units) { u.target = null; u.atk = null; } }
  }
}
function releaseAll(rt, P) {
  for (const h of P.held) {
    const g = h.g;
    if (h.squad) { if (g.order === 'follow') { g.order = h.order; g.aggro = h.aggro; } continue; }
    if (g._proQuiet) { g._proQuiet = false; if (g.holdFire === true) g.holdFire = h.holdFire; if (g.fire === false) g.fire = h.fire; if (g.seekRange === 0) g.seekRange = h.seekRange; }
    if (g._proHeld && !g.routed && g.order === 'hold' && g.aggro === 0) { g.order = h.order; g.aggro = h.aggro; g.anchor = h.anchor; }
    if (g._proNoEng) { g._proNoEng = false; g.noEngage = false; }
    g._proHeld = false;
  }
  P.held.length = 0;
}

// 毎コマ。序の間 true（呼び出し側は戦の時計・筋書き・AI を止める）
// 12/24 直し2（K313「直前からやり直すが毎回バグる」）：序が終わった後、戦が始まってすぐ討たれて「この任務からやり直す」を押すと、戻る先は
//   開戦の時の写し（序の最中）になり、進軍の序がもう一度流れた（戦の時計も任務も止まったまま）。一度終えた戦は、戻った所で序を飛ばす。
//   終えた印は写しに入らない所に持つ。?try=1&off=k313pro（globalThis.__k71off('k313pro')）で前の通り
const ENDED = new WeakSet();
// 12/26 K1541（有岡「つづき」が終わりまで通らない）：頁が落ちて段の途中から続けた時（battle_checkpoint.js applyCheckpoint）も、開戦の序が始めから流れ、
//   終わりに本人が段の所から出陣の配置の所へ引き戻されていた（有岡 段3：(-364,-107)→(-451,-106)）。続けた戦は序を流さず、段の所へ置いた本人は動かさない。?k1541cp=0 で前
const K1541CP = typeof location === 'undefined' || !/[?&]k1541cp=0(&|$)/.test(location.search);
const K1886_M = !/[?&]k1886=0(&|$)/.test(globalThis.location?.search || '');
export function prologueTick(rt, dt) {
  const P = rt._prologue;
  if (!P) return false;
  if (P.done) return false;
  if (ENDED.has(rt) && !globalThis.__k71off?.('k313pro')) { prologueSkip(rt); return false; }
  if (K1541CP && rt.resumedFrom !== undefined && rt.resumedFrom !== null) { prologueSkip(rt, !!rt._cpPlaced); return false; }   // 段の所へ置いていない時（段0から・置き場の無い段）は、前の通り配置の所へ
  if (!P.started) {
    P.started = true; holdAll(rt, P);
    if (rt.army && !/[?&]k1211_5=0/.test(globalThis.location?.search || '')) rt.army._proCalm = true;   // 12/11 クラウドし：序の間は兵が倒れない（army_combat.js damage）
    const W = rt.world, Wt = P.Wt;
    P.wx = { time: W.timeKey, rain: W.targetRain, keep: !!Wt.keep };
    if (Wt.time && Wt.time !== W.timeKey) { try { W.setTime(Wt.time, true); } catch (e) { console.error(e); } }
    yomichiStart(rt, P, P.id);   // K306 夜道の序（yomichi.js・?try=1 だけ）
    if (Wt.rain != null) { W.setRainTarget(Wt.rain); if (Wt.rain > 0.3) W.rainLevel = Math.max(W.rainLevel || 0, Wt.rain * 0.8); }
    if (Wt.mist) { W.marchMistT = Wt.mist; W.marchMistAt = W.time || 0; }
    marchSound(true, { k: 0.85 });
    rt.after(0.6, () => { if (!P.done) sfx('horagai', 0.5); }, false, true);   // 出陣の法螺
  }
  P.t += dt;
  const u = rt.player?.u;
  if (!u?.alive || rt.over) { prologueEnd(rt, false); return false; }
  // 列の歩み：道を外れて止まった組を掛け直す（戦の支度が列を止めても歩き続ける）
  if ((P.kT = (P.kT || 0) - dt) <= 0) {
    P.kT = 0.5;
    if (K0101PRO) holdAll(rt, P);   // 序の途中で出来た組も留める（上の K0101PRO）
    // 12/23 無料4戦の通し（docs/status/muryou4_1223.md）：手を離した本人を列が置き去りにし、三十秒で見渡す所に兵がいなくなっていた（桶狭間・墨俣）。
    //   本人は動かさず（kaito 12/11 の1）、列の自分の持ち場より十m 先へ出た組は、本人が寄るまで道の上で待つ。?k1223wait=0 で前
    const wait = K1223_WAIT && WAIT_IDS.has(P.id), meS = wait ? roadProj(P.R, u.pos.x, u.pos.z).s : 0;
    for (const g of P.groups) {
      if (g._marchDone || !g.units.some((x) => x.alive)) continue;
      if (wait && g._proS0 != null) {
        const c = g.center?.(), ahead = c ? roadProj(P.R, c.x, c.z).s - meS - g._proS0 : 0;
        if (ahead > 10) { if (!g._proWait) { g._proWait = true; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; } continue; }
        if (g._proWait && ahead > 4) continue;
        g._proWait = false;
      }
      if (g.order !== 'path') { g.order = 'path'; g.formation = 'column'; if (!g.path || g.pathIdx >= g.path.length) { g.path = g._proPath.map((v) => [v[0], v[1]]); g.pathIdx = 0; } }
      g.hidden = false; g.ai = false;
    }
    // 道の音：貝と太鼓の組の所から、間をあけて法螺・馬の鼻息
    const mu = P.heads.find((h) => h.role === 'music')?.g.units.find((x) => x.alive);
    if (mu && P.t >= (P.hornT ??= 14)) { P.hornT = P.t + 18 + Math.random() * 6; sfx('horagai', 0.35); }
    if (P.t >= (P.snortT ??= 5)) {
      P.snortT = P.t + 6 + Math.random() * 5;
      const h = P.groups.flatMap((g) => g.units).find((x) => x.alive && x.mounted && Math.hypot(x.pos.x - u.pos.x, x.pos.z - u.pos.z) < 30);
      if (h) rt.army.play?.('snort', h.pos, 0.4);
    }
  }
  // 着いた・時間切れ
  const pr = roadProj(P.R, u.pos.x, u.pos.z);
  // K1886 乙①（aimi 12/30 の試し遊び）：序の間は行き先の印が地面に一つも出ず、列を外れると戻る先が分からなかった。道から 8m 外れた時だけ、道の少し先を地面の矢印に渡す（k1268_arrow.js）。?k1886=0 で前
  if (K1886_M) { if (pr.d > 8) { const q = roadAt(P.R, Math.min(P.L, pr.s + 8)), t = P.lostAt || (P.lostAt = { x: 0, z: 0, route: true, key: 'k1886' }); t.x = q.x; t.z = q.z; P.lost = t; } else P.lost = null; }
  if ((pr.s >= P.L - 3 && pr.d < 6) || Math.hypot(u.pos.x - P.to.x, u.pos.z - P.to.z) < 5 || P.t > P.cap) { prologueEnd(rt, false); return false; }
  return true;
}

// 飛ばす：本人と組は配置の所へ、列は横へ開いた立ち所へ一度に置く
export function prologueSkip(rt, stay = false) {
  const P = rt._prologue; if (!P || P.done) return;
  if (!stay) { rt.warpOk = true; placeMe(rt, P.to.x, P.to.z, P.toH); }
  for (const g of P.groups) {
    const [x, z] = g._proStop, c = g.center?.(); if (!c) continue;
    for (const v of g.units) if (v.alive) { v.pos.x += x - c.x; v.pos.z += z - c.z; v.pos.y = rt.world.heightAt(v.pos.x, v.pos.z); v.mesh?.position.copy(v.pos); v.warpedOnce = true; v.moveTo = null; }
    g.onArrive?.(g);
  }
  prologueEnd(rt, true);
}

function prologueEnd(rt, skipped) {
  const P = rt._prologue; if (!P || P.done) return;
  P.done = true; P.skipped = skipped; ENDED.add(rt);
  if (rt.army) rt.army._proCalm = false;
  for (const g of P.groups) if (g._proWait) { g._proWait = false; if (!g._marchDone) g.order = 'path'; }   // 12/23：本人を待っていた組も配置の所へ歩き終える
  releaseAll(rt, P);
  marchSound(false);
  P.icon?.remove(); P.icon = null;
  const W = rt.world;
  if (P.wx && !P.wx.keep) {
    if (yomichiEnd(rt, P, skipped)) { /* 夜が明ける（yomichi.js） */ }
    else if (P.wx.time && W.timeKey !== P.wx.time) { try { W.setTime(P.wx.time, true); } catch (e) { console.error(e); } }
    if (P.wx.rain != null) W.setRainTarget(P.wx.rain);
  }
  rt.flags.prologue = { t: +P.t.toFixed(1), skipped, L: Math.round(P.L), n: P.groups.reduce((a, g) => a + g.units.length, 0) };
  rt._prologue = null;
  rt._prologueDone = P;
  // 列の兵は配置に着いて並ぶ。画面の外で四十m より遠くなった者から静かに外す（本物の兵の上限を守る）
  const sweep = () => {
    if (rt.over) return;
    let left = 0; f12Sweep++;
    for (const g of P.groups) for (const v of g.units.slice()) {
      if (!v.alive || v.gone) continue;
      left++;
      if (ROOT1227 && heichouSeen(rt.army, v)) continue;   // 12/28 kaito2 T1（?root1227=1 の時だけ）：帳の「映っている」（余りつき）の内なら外しに行かない（一秒後にまた見る）。桶狭間で映る縁の列の兵を外し、体だけが影で立ち残っていた
      if ((v.offscreen || (K1225MP ? (v.camD ?? 0) > (rt.scene?.fog?.far || rt.world?.scene?.fog?.far || 150) * 0.9 : !v.mesh?.visible)) && (v.camD ?? 0) > 40 && !(F12REL && (v.camD ?? 0) < (rt.scene?.fog?.far || 150) && f12InView(rt.camera, v) && (globalThis.__f12relMp = (globalThis.__f12relMp || 0) + 1))) { try { rt.army.despawn(v); } catch (e) { /* 外せなければ残す */ } }
    }
    if (left) rt.after(1, sweep, true, true);
  };
  rt.after(4, sweep, true, true);
}

export function prologueOn(rt) { return !!(rt._prologue && !rt._prologue.done); }

// 右下の小さな印（▶▶）。字は使わない。押すと配置の所へ
function skipIcon(rt, P) {
  if (typeof document === 'undefined') return;
  const el = document.createElement('button');
  el.type = 'button'; el.className = 'march-skip'; el.setAttribute('aria-label', '進軍を飛ばす');
  el.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 5l8 7-8 7zM12 5l8 7-8 7z" fill="var(--iro-washi,#efe6d2)"/></svg>';
  const touch = document.documentElement.classList.contains('touch');
  el.style.cssText = 'position:fixed;z-index:40;width:48px;height:48px;border-radius:24px;display:grid;place-items:center;padding:0;cursor:pointer;touch-action:manipulation;'
    + 'background:rgba(var(--iro-sumi-c,20,16,12),.55);border:1.5px solid rgba(var(--iro-kin-c,201,162,75),.8);'
    + (touch ? 'right:calc(18px + env(safe-area-inset-right,0px));top:calc(50% - 24px);' : 'right:18px;bottom:18px;');
  const go = (e) => { e.preventDefault(); e.stopPropagation(); prologueSkip(rt); };
  el.addEventListener('click', go);
  el.addEventListener('touchend', go, { passive: false });
  document.body.appendChild(el); P.icon = el;
  if (K1686) dressSkip(el); else keepSpaced(el);   // 12/18：「突」の丸と重なる時は、近い空きへ（guide_1218.js・?g1218=0 で前）
  const dispose = rt.dispose.bind(rt);
  rt.dispose = (...a) => { el.remove(); return dispose(...a); };
}
