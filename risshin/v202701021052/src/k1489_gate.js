// K1489・K1497（kaito 12/25「自分が関与してクリアしてないのに、急にクリアしたみたいになる」「走っただけでミッションクリアされる…全部治して」）
//   段の部品（b_depth.js）を使わない戦の全部に一度に効く関。筋書きの時計や味方の働きで段が替わった時、その段の間に本人が一人も討っていなければ、
//   筋書き（def.update と rt.after の刻）をそこで止め、近い敵を本人が二人討つまで次へ進ませない。兵と本人は動いたまま（逆寄せの jikanFrozen と同じ止め方）。
//   近くに敵が居ない段（行軍・語り）では止めず、貸しとして次の段替わりへ持ち越す。右上に数と残りの刻（k1489_task.js）。刻が尽きたら負け。
//   ?try=1 の裏・?k1489=0 か ?k89gate=0 で前
import { K1489, ownTask, ownStop, tried, idle } from './k1489_task.js';
import { cpStep } from './battle_checkpoint.js';
import { stageNow } from './stages.js';
import { jikanOn } from './k780_jikan.js';
import { reach } from './need_cue.js';

const ON = K1489 && !(typeof location !== 'undefined' && /[?&]k89gate=0\b/.test(location.search));
// 12/29 K1756（天王寺・岡山：関が閉じた間に見た 25 回、矢印が関の敵を指したのは 0 回）：関が閉じている間は、行き先の矢印（mission_pin_target.js missionTarget）へ関の敵を渡す（rt.gatePin）。
//   指すのは真っ直ぐ歩いて行ける敵一人。倒れるか行けなくなるまで替えない（十秒近づけず、半分より近い敵が居る時だけ替える）。行ける敵が八秒居なければ関を開き、貸しは残す。
//   兵の数・出し入れ・筋書きは触らない。字も札も足さない。?k1229seki=0 で前
const PIN = !(typeof location !== 'undefined' && /[?&]k1229seki=0(&|$)/.test(location.search));
export const GATE_SEC = 240;
const NEAR = 90;
// 12/30 K1756（信貴山：本人の討ち 0 のまま四段・三百六十秒が進み、関は一度も閉じない）：fleeSet は「逃げた隊」ではなく「逃げる向き（fleeDir）を戦の定義が書いた隊」の印（units_group.js）。
//   向きを書いた隊を全部「逃げている」と読んで数えず、目の前に敵が居ても「敵が居ない」と見ていた。本当に退いている隊（order・retreatOnly・routed）だけを外す。?k1756u=0 で前
const K1756U = !(typeof location !== 'undefined' && /[?&]k1756u=0(&|$)/.test(location.search));

const keyOf = (rt) => { let a = null, b = null; try { a = cpStep(rt); } catch (e) { /* 段が読めない戦 */ } try { b = stageNow(rt)?.i ?? null; } catch (e) { /* 同じ */ } return a + '|' + b; };
const real = (u) => u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.invuln && !u.isStruct && u.type !== 'dummy';
function foes(rt) {
  const P = rt.player.u, out = [];
  for (const g of rt.army.groups) {
    if (!g || g.team === P.team || g.team > 1 || g.civ || g.people || g.routed || g.hidden || (K1756U ? g.order === 'flee' || g.order === 'retreat' || g.retreatOnly : g.fleeSet) || !g.count) continue;
    if (g.units.some((u) => real(u) && Math.abs(u.pos.y - P.pos.y) < 4 && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < NEAR && !rt.army.wallBetween(u.pos, u.team, P.pos))) out.push(g);
  }
  return out;
}
export const gateFrozen = (rt) => !!rt._g89?.on;

export function gateTick(rt, dt, held) {
  if (!ON || rt.def?.town || rt.def?.dojo || rt.def?.tutorial || rt.def?.k780off || rt.G?.lord || !rt.player?.u?.alive) return;
  const G = rt._g89 || (rt._g89 = { key: null, k: 0, t: 0, n: 0, scan: 0, on: false, left: 0, face: 0, wait: 0, timers: null, log: [] });
  const k = rt.stats?.kills || 0;
  if (G.on) {
    G.held = (G.held || 0) + dt;
    if (rt.over || rt.flags.ending || rt.tracker?.main != null || jikanOn(rt)) return open(rt, G, '締');
    if (!held && !rt.choice && !rt.player.cine) G.left -= dt;
    // 関が筋書きの時を止めている間に、終わりの刻を待つ見せ場・選ぶ札が掛かると、互いに待って永久に止まった（小牧 五条川：六百五十秒）。八秒で開き、貸しは残す
    G.blk = held || rt.choice || rt.player.cine ? (G.blk || 0) + dt : 0;
    if (G.blk > 8 || G.held - (G.held0 || 0) > 300) { open(rt, G, '塞'); G.debt = true; G.wait = rt.t + 20; return; }
    // 12/27 23:20 UTC 上田の持ち主：閉じた後に一番近い敵が塀の内へ替わると「敵」の印が城の内を指し、本人が塀の外を回って城の脇の備に囲まれた（act 2307 202秒）。
    //   戦の側が def.k89Open を書いた時だけ、それが真ならその場で開き貸しを持ち越す（書かない戦は前のまま）
    if (rt.def.k89Open?.(rt)) { open(rt, G, '外'); G.debt = true; G.wait = rt.t + 20; return; }
    if (rt.t >= G.scan) { G.scan = rt.t + 1; G.gs = foes(rt); if (mark(rt, G) < 15) G.face++;
      G.noWay = !PIN || G.u || held || rt.choice || rt.player.cine ? 0 : (G.noWay || 0) + 1; }
    if (PIN && G.u) { G.pin.x = G.u.pos.x; G.pin.z = G.u.pos.z; }
    // 八秒 行ける敵が居なければ、時間で開かずに先ず近い一組を本人へ寄せる（k1489_task.js ownTask の寄せを早める）。三十秒たっても誰も来られない時だけ開く
    if (G.noWay >= 8 && G.pull !== G.n && rt._own89?.key === 'g89-' + G.n) { G.pull = G.n; rt._own89.at = rt.t - 30; G.log.push(`${rt.t | 0}:寄`); }
    if (G.noWay >= 30) { open(rt, G, '行けない'); G.debt = true; const re = K1756U && G.noKey === G.key; G.noKey = G.key; G.wait = rt.t + (re ? 90 : 20); return; }   // 12/30 K1756：同じ段の二度目からは九十秒空ける（小谷：塀の向こうの敵で二十秒の空振りが五度続いた）。貸しは残す
    tried(rt, G, G.gs);
    if (ownTask(rt, 'g89-' + G.n, 2, G.gs)) { const did = k > G.k || rt._own89?.have > 0; open(rt, G, did ? '討' : '居ない'); if (!did) { G.debt = true; G.wait = rt.t + 15; } return; }   // 味方が討ち尽くして開いた時は貸しを残す（桶狭間を歩くだけで松井の先手を抜けた）
    // 塀の上・堀の向こうなど、本人の十五m 内へ来られない敵しか居ない時は負けにせず開く（箕作：四人が届かず四分待って負けた）。貸しは残す。この戦で一人でも討った本人も、関の時切れでは負けにしない（天王寺）
    if (G.face < 5 && (G.sec || GATE_SEC) - G.left > Math.min(90, (G.sec || GATE_SEC) * 0.6) || G.left <= 0 && (k > 0 || !idle(rt, G))) { open(rt, G, '届かず'); G.miss = G.missKey === G.key ? G.miss + 1 : 1; G.missKey = G.key; G.debt = !(G.miss >= 2 && k > 0); G.wait = rt.t + 60; return; }   // 同じ段で二度届かなければ、この戦で討っている本人の貸しは消す（墨俣：三度閉じて千五百秒）
    if (G.left <= 0) { open(rt, G, '負'); lose(rt); }
    return;
  }
  if (rt.t < G.scan) return;
  G.scan = rt.t + 0.25;
  const D = rt.flags.dp, K = D?.on ? D.cur?.s?.kind : null;
  if (rt.over || rt.flags.ending || D?.on && (!D.cur || D.cur.k89 || K !== 'fight' && K !== 'hold')) { G.key = null; return; }   // 段の部品の段は taskStep が見る（田野の本編のように自分で回す段はここで見る）
  const key = keyOf(rt);
  if (G.key === null) { G.key = key; G.k = k; G.t = rt.t; return; }
  if (k > G.k) { G.k = k; G.t = rt.t; G.debt = false; G.key = key; return; }   // 一人討てば貸しは無い
  if (key !== G.key) { G.key = key; if (rt.t >= 40 && rt.t - G.t >= 20 && !G.debt) { G.debt = true; G.log.push(`${rt.t | 0}:貸 ${key}`); } }
  if (!G.debt || rt.t < G.wait || rt.def.k89Skip?.(rt)) return;   // k89Skip：関を閉じず、貸しを次の段へ持ち越す段（戦の側が書く）   // 討たずに段が替わった貸しがある間は、敵が近くに来た所で止める（替わった瞬間に敵が居ないと、その後も取り立てずに十二段まで進んだ）
  if ( rt.tracker?.main != null || jikanOn(rt) || rt.choice || rt.player.cine || held || (rt.prelude && rt.prelude !== 'done') || rt.phase === 'brief') return;
  const gs = foes(rt); let n = 0;
  for (const g of gs) for (const u of g.units) if (real(u)) n++;
  if (n < 3) return;
  G.debt = false; G.blk = 0; G.held0 = G.held || 0; G.face = 0; G.u = null; G.noWay = 0; G.near6 = G.tries = 0; G.on = true; G.n++; G.sec = k > 0 ? 75 : GATE_SEC; G.left = G.sec;   // この戦で討っている本人は七十五秒まで（千石堀：二百四十秒を三度 閉じて十八分を使い切った）
  G.gs = gs; G.timers = rt.timers.splice(0);
  G.log.push(`${rt.t | 0}:止 ${key} 敵${n}`);
  mark(rt, G);
}
// 指す敵を一人に決める
function pick(rt, G) {
  const me = rt.player.u, P = me.pos, ok = (u) => u && real(u) && !u.dying && !u.downed && !u.woundOut && !u.rearWound && Math.abs(u.pos.y - P.y) < 4;
  const d = (u) => Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
  const list = []; for (const g of G.gs) for (const u of g.units) if (ok(u) && d(u) < NEAR) list.push(u);
  list.sort((a, b) => d(a) - d(b));
  let o = ok(G.u) && d(G.u) < NEAR * 1.2 ? G.u : null;
  if (o) { G.ublk = reach(rt, me, o.pos.x, o.pos.z) ? 0 : (G.ublk || 0) + 1; if (G.ublk > 3) o = null; }   // 三秒までは人や柵が間に入っただけと見て替えない
  if (o) {
    if (d(o) < G.ud - 1) { G.ud = d(o); G.ut = rt.t; }
    if (rt.t - G.ut < 10 || !list.length || d(list[0]) > d(o) * 0.5) return;
  }
  let n = null, c = 0;
  for (const u of list) { if (u === o || ++c > 12) break; if (reach(rt, me, u.pos.x, u.pos.z)) { n = u; break; } }   // 近い十二人まで見る（一秒に一度）
  G.u = n || o; if (!G.u) { rt.gatePin = null; return; }
  if (n) { G.ud = d(n); G.ut = rt.t; G.ublk = 0; }
  G.pin = { x: G.u.pos.x, z: G.u.pos.z, r: 2, unit: G.u, enemy: true, destinationName: '', label: '', hideDistance: undefined };
  rt.gatePin = G.pin;
}
function mark(rt, G) {
  if (PIN) pick(rt, G);
  const P = rt.player.u.pos; let b = null, bd = 1e9;
  for (const g of G.gs) for (const u of g.units) if (real(u) && Math.abs(u.pos.y - rt.player.u.pos.y) < 4) { const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z); if (d < bd) { bd = d; b = u; } }
  if (PIN && G.u) rt.marker('g89', () => G.u?.pos || b?.pos || P, '敵', { red: true, guidePriority: 300 });
  else if (b && !PIN) rt.marker('g89', { x: b.pos.x, z: b.pos.z }, '敵', { red: true, guidePriority: 300 }); else rt.unmark('g89');
  return bd;
}
function open(rt, G, why) {
  rt.pacingBonus = (rt.pacingBonus || 0) + Math.min(240, Math.max(0, (G.held || 0) - (G.held0 || 0)));   // 関で止めた分は、戦の打ち切り（十八分）も同じだけ延ばす
  ownStop(rt, 'g89-' + G.n);
  G.on = false; G.k = rt.stats?.kills || 0; G.t = rt.t; G.key = keyOf(rt);
  if (G.timers) rt.timers.push(...G.timers);
  G.timers = null; G.gs = null; G.u = null; G.noWay = 0; rt.gatePin = null; rt.unmark('g89');
  G.log.push(`${rt.t | 0}:開 ${why}`);
}
function lose(rt) {
  if (rt.over || rt.flags.ending) return;
  const text = '持ち場で一人も討たず、味方の備が崩れた';
  rt.flags.k780Lost = Math.round(rt.t);
  try { rt.objFail('main'); } catch (e) { /* 札が無ければそのまま */ }
  rt.banner(text, ''); rt.tracker.main = false;
  rt.finish({ failureReason: text, timeUp: true, scriptedEnd: true }, 4);
}
