// 12/28 あいみ（桶狭間）「敵がこんなにいるのに一人も動かない、動かして」
// 数：桶狭間 64 秒、本人の 30m 内の敵 486 人のうち 464 人が見せの兵（ghost_depth.js）で、1.5 秒の間に動いた者 0。
// 根：見せの兵の動きは「待つ」と「歩く」の二つだけで、隊が止まっていれば全員が同じ姿で立ち続けた。
// 直し：隊の中の持ち場（q.x・q.z）は変えず、描く所と動きだけを一人ずつずらす（構える→踏み込む→打つ→下がる）。近い敵は本人へ向き直る。
//   本人の刃が届けば倒れ、そのまま残る（当たりの無い兵を斬っても何も起きない、をなくす）。
//   兵の数・形・材質は増やさず、毎コマ物も作らない。?k1228ghugo=0 で前
import { CLIP_G } from './crowd_vat.js';
import { F84DOM } from './f84_leak.js';
const qs = typeof location !== 'undefined' ? location.search : '';
export const GHU = { on: !/[?&]k1228ghugo=0(&|$)/.test(qs), n: 0, fell: 0, ms: 0 };
const NEAR = 34, FACE = 22;
let lastSw = null;
(globalThis.__f18leakHooks ||= []).push(() => { if (F84DOM) lastSw = null; });   // 12/28 F84 ?f84dom=1：戦を出る時に外す（最後の振り lastSw.target→兵→組→戦を題でも次の戦でも掴んでいた。null なら次の振りで置き直すだけ）
const turn = (a, b, m) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-m, Math.min(m, d)); };

export function ghostUgoki(rt, dt, list) {
  if (!GHU.on || !(dt > 0)) return;
  const me = rt.player?.u;
  if (!me || !me.alive || rt.over || rt.ending || rt.army?.duel || rt.army?.aftermath) return;
  const t0 = performance.now(), px = me.pos.x, pz = me.pos.z, h = Math.min(dt, 0.1);
  // 本人が振った（突いた）瞬間だけ、刃の届く見せの敵を一人倒す
  const sw = me.swing, cut = !!sw && sw !== lastSw && sw.t >= sw.dur * 0.3; if (cut) lastSw = sw;
  const hx = Math.sin(me.heading), hz = Math.cos(me.heading);
  let hit = null, hd = 3.3, n = 0;
  for (let i = 0; i < list.length; i++) {
    const q = list[i], u = q.tpl;
    if (q.fell > 0) { q.fell += h; continue; }
    const dx = px - q.x, dz = pz - q.z, d = Math.hypot(dx, dz);
    if (d > NEAR || !u) { if (q.gs) { q.gs = 0; q.gx = q.gz = 0; q.clip = -1; q.yw = undefined; } continue; }
    n++;
    const foe = u.team !== me.team, near = foe && d < FACE, w = near ? Math.atan2(dx, dz) : q.yaw;
    q.yw = turn(q.yw ?? q.yaw, w, h * 4);
    if (q.sp > 0.5) { q.gs = 0; q.clip = -1; q.gx = (q.gx || 0) * Math.max(0, 1 - h * 4); q.gz = (q.gz || 0) * Math.max(0, 1 - h * 4); continue; }   // 隊が動く間は歩みに任せる
    if (!q.gs) { q.gs = 1; q.gt = q.seed * 2.4; q.go = 0; q.gn = 0; }
    q.gt -= h; q.ct = (q.ct || 0) + h;
    const shot = u.type === 'gun' || u.type === 'bow';
    if (q.gs === 1) {   // 構えて間合いを計る
      q.clip = near || q.seed > 0.4 ? CLIP_G.guard : -1;
      if (q.gt <= 0) {
        q.gn++; const r = (q.seed * 7.3 + q.gn * 0.618) % 1;
        q.gl = Math.min(near ? 0.5 + r * 1.3 : 0.35 + r * 0.5, near ? Math.max(0, d - 1.9) : 1); q.gs = 2; q.gv = near ? 1.9 : 1;
      }
    } else if (q.gs === 2) {   // 踏み込む
      q.clip = CLIP_G.walk; q.go = Math.min(q.gl, q.go + q.gv * h);
      if (q.go >= q.gl) { q.gs = 3; q.ct = 0; q.gt = near && !shot ? 0.95 : 0.5 + q.seed; }
    } else if (q.gs === 3) {   // 打つ（鉄砲・弓は構えたまま）
      q.clip = near && !shot ? CLIP_G.atk : CLIP_G.guard;
      if (q.gt <= 0) q.gs = 4;
    } else {   // 下がって構え直す
      q.clip = CLIP_G.walk; q.back = true; q.go = Math.max(0, q.go - 1.3 * h);
      if (q.go <= 0) { q.gs = 1; q.back = false; q.gt = (near ? 0.5 : 1.4) + ((q.seed * 5.1 + q.gn * 0.37) % 1) * (near ? 1.6 : 3); }
    }
    q.gx = Math.sin(q.yw) * q.go; q.gz = Math.cos(q.yw) * q.go;
    if (cut && foe) {
      const ex = q.x + q.gx - px, ez = q.z + q.gz - pz, e = Math.hypot(ex, ez);
      if (e < hd && ex * hx + ez * hz > e * 0.7) { hit = q; hd = e; }
    }
  }
  if (hit && !sw.target && !sw.res) { hit.fell = 0.001; hit.clip = CLIP_G.dieB; hit.ct = 0; hit.yw = Math.atan2(px - hit.x, pz - hit.z); GHU.fell++; rt.army.play?.('hit', me.pos, 0.6); }
  GHU.n = n; GHU.ms += performance.now() - t0;
}
if (typeof window !== 'undefined') window.__ghu = GHU;
