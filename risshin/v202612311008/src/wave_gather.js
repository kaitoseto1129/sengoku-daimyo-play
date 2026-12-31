// K781 ①（kaito 12/06「目の前の敵はいるが、ちょびちょびしか湧かないので大変な感じがしない」）：敵はまとまった波で来る。
//   戦の途中（開戦20秒の後）に enemyGroup で立てた寄せの組のうち、小さい組（二十人に足りない）を出所で待たせ、
//   待つ組の合わせて二十人以上になるか、一番古い組が二十四秒待ったら、まとめて一度に放つ（一備ずつ間を置いて押し寄せる）。
//   兵は増やさない（待たせるだけ）ので、本物の兵の上限 250 と描く回数・記憶は変わらない。倒れた分の新手（refill）も enemyGroup を通るので、まとめて来る。
//   待たせない組：伏兵・筋書きが動かす組（noAI）・持ち場で構える組（hold・stay・控え）・本人の 55m 内の組・二十人以上の組（来れば待つ組も一緒に放つ）。
//   待つ組に本人が 50m 内へ寄った・待つ組が斬られた時は、すぐ皆を放つ。?k781nami=0・def.k781Off で前の湧き方。
import { k712March } from './bhelp.js';
const OFF = typeof location !== 'undefined' && /[?&]k781nami=0\b/.test(location.search);
const HW_OFF = typeof location !== 'undefined' && /[?&]k1223wg=0\b/.test(location.search);
const WAVE_N = 20, WAIT_MAX = 24, NEAR_MIN = 55, NEAR_GO = 50, T_FROM = 20;
const MOVES = new Set(['attack', 'yari', 'move']);
// 12/19 クラウド 設楽原の持ち主（act bot --mobile・原昌胤の隊が柳田前の口へ来ず 1308秒 時切れ）：spawn_hide.js の walk() が筋書きの path・onArrive を
//   預かって持ち場へ歩かせた組を、ここで待たせると、walkTick が「move でない」と見て預かりを捨て、放つ時は move（持ち場の行き先）だけが戻って、
//   path・onArrive が消えたまま持ち場に立ち続けた。待たせる時に預かりも写し、放つ時に歩きを戻す（着けば筋書きの path へ戻る）。?k1219wh=0 で前
const WH_OFF = typeof location !== 'undefined' && /[?&]k1219wh=0\b/.test(location.search);

function st(rt) { return rt.flags._k781w || (rt.flags._k781w = { held: [], waves: 0, gathered: 0, run: false }); }
function size(g) { return Math.max(g.count || 0, g._k781N || 0); }
function dist(rt, g) {
  const P = rt.player?.u?.pos; if (!P) return Infinity;
  const c = g.count && g.center ? g.center() : g.anchor; if (!c) return Infinity;
  return Math.hypot(c.x - P.x, c.z - P.z);
}

// enemyGroup が組を立てた直後に呼ぶ。作り手が下知（order・anchor・focus）を書き終えた一拍後に、待たせるかを決める
export function waveGate(rt, g, n) {
  if (OFF || !rt || !g || !rt.after || !rt.flags || rt.def?.k781Off) return;
  if ((rt.t || 0) < T_FROM || g.team === rt.player?.u?.team) return;
  g._k781N = n;
  rt.after(0.3, () => consider(rt, g));
}

function consider(rt, g) {
  if (rt.over || rt.flags.ending || g.routed || g.ambush || g.hidden || g.noAI || g.stay || g.peaceful || g.isReserve || g._rsv || g._far || g.k781solo) return;
  // 12/23 Kaito（本編65戦の通し・設楽原）：端の群れから持ち場へ歩かせている組（spawn_hide.js の _hideWalk・下知は move に見える）を
  //   ここで待たせると、spawn_hide が「筋書きが下知を替えた」と見て預かった元の下知（path・onArrive）を返さずに手放し、放った後は
  //   持ち場に着いても move のまま立ち尽くした（原昌胤隊が柵の口へ寄せず、柳田前の段が千二百秒進まない）。
  //   歩かせている組は元の下知で待たせるかを決め、待たせる時は歩きを預かって、放つ時に歩きごと返す（?k1223wg=0 で前）
  const HW = !HW_OFF && g._hideWalk ? g._hideWalk : null;
  if (!MOVES.has(HW ? HW.keep.order : g.order)) return;
  const S = st(rt);
  if (size(g) >= WAVE_N) { if (S.held.length) release(rt, S, 'big'); return; }
  if (dist(rt, g) < NEAR_MIN) { if (S.held.length) release(rt, S, 'near'); return; }
  // 待たせる：下知を写して、出所で構えさせる（k712 の行軍も止める）
  g._k781Hold = { order: g.order, dest: g.dest, anchor: g.anchor ? { x: g.anchor.x, z: g.anchor.z } : null, focus: g.focus, seek: g.seekRange, k712: !!g._k712Walk, k712Ord: g._k712Ord, k712Dest: g._k712Walk ? g._k712To || g.dest : null, t: rt.t || 0, n0: g.count, hide: !WH_OFF && g._hideWalk ? { keep: g._hideWalk.keep, to: g._hideWalk.to } : null };
  g._k712Walk = false;
  if (HW) { g._k781Hold.hideWalk = HW; g._hideWalk = null; }
  g.order = 'hold'; g.dest = null; g.focus = null; g.stay = true;
  const c = g.count && g.center ? g.center() : g.anchor; if (c) g.anchor = { x: c.x, z: c.z };
  S.held.push(g); S.gathered++;
  if (S.held.reduce((a, q) => a + size(q), 0) >= WAVE_N) { release(rt, S, 'full'); return; }
  if (!S.run) { S.run = true; rt.after(1, () => tick(rt)); }
}

function tick(rt) {
  const S = st(rt);
  S.held = S.held.filter((g) => g._k781Hold && !g.routed && (g.count || 0) + (g._dpFill ? 1 : 0) > 0);
  if (!S.held.length) { S.run = false; return; }
  const now = rt.t || 0;
  const old = S.held.some((g) => now - g._k781Hold.t >= WAIT_MAX);
  const hit = S.held.some((g) => g.order !== 'hold' || !g.stay || (g._k781Hold.n0 && g.count < g._k781Hold.n0 && !g._dpFill) || dist(rt, g) < NEAR_GO);
  if (rt.over || rt.flags.ending || old || hit) release(rt, S, old ? 'wait' : 'hit');
  if (!S.held.length) { S.run = false; return; }
  rt.after(1, () => tick(rt));
}

function release(rt, S, why) {
  const L = S.held; S.held = [];
  if (!L.length) return;
  S.waves++; S.last = why; S.lastL = L; S.lastT = rt.t || 0;   // lastL：放った波（写真の向き合わせ・数え用。次の波で替わる）
  // 一つの波は同じ速さで寄せる（足の速い組だけ先に着いて一組ずつ斬られない）。騎馬の組は別
  const foot = L.filter((g) => !g.cav && g.speed > 0), sp = foot.length > 1 ? Math.min(...foot.map((g) => g.speed)) : 0;
  for (const g of L) {
    const H = g._k781Hold; g._k781Hold = null;
    if (!H) continue;
    if (g.order === 'hold') {
      g.stay = false; g.focus = H.focus; if (H.seek != null) g.seekRange = H.seek;
      if (H.anchor) g.anchor = H.anchor;   // 待つ間だけ今の所に構えさせた持ち場を、元の寄せる先へ戻す
      if (sp && !g.cav && g.speed > sp) g.speed = Math.max(sp, g.speed * 0.85);
      if (H.hideWalk) { const W = H.hideWalk; g.order = 'move'; g.dest = { x: W.to.x, z: W.to.z }; g.onArrive = null; g._hideWalk = { keep: W.keep, to: W.to, t0: rt.t || 0 }; (rt.army._hideG || (rt.army._hideG = new Set())).add(g); }
      else if (H.k712 && H.k712Dest) { g.order = H.k712Ord || 'attack'; k712March(rt, g, H.k712Dest); }
      else {
        g.order = H.order; g.dest = H.dest;
        if (H.hide && g.order === 'move' && !g._hideWalk && rt.army) { g._hideWalk = { keep: H.hide.keep, to: H.hide.to, t0: rt.t || 0 }; (rt.army._hideG || (rt.army._hideG = new Set())).add(g); }
      }
    } else g.stay = false;
  }
}

export function waveStat(rt) { const S = rt.flags?._k781w; return S ? { waves: S.waves, gathered: S.gathered, held: S.held.length } : null; }
