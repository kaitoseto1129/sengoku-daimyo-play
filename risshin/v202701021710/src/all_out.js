import { scriptedAlly } from './ally_orders.js';
import { onF44Exit } from './f44_leak.js';
// 敵も味方も全力（kaito 11/9 天王寺二回目「5. 敵も味方も全力を出す」・docs/army_depth_spec_1108.md）。全戦共通。battle.js が毎コマ呼ぶ。
//   半秒に一度だけ、両軍の備を見て、次の五つを下知する（兵は足さず、消さない。動かすのは下知・要・探す広さだけ）。
//   ① 見える敵へ：戦っていない敵の備は、140m の内に相手の備が見えれば「かかれ」で寄せる。突っ立たせない（味方は ai.js・ally_goal.js が出す）。
//   ② 前が戦えば後ろも：150m の内で同じ側の備が斬り合っていれば、後ろの備もその斬り合いへ加わる（くすぶらせない）。
//   ③ 本陣を救う：総大将の 30m の内に敵が三人より多く来たら、同じ側の近い備を二つまで本陣へ駆けつけさせる。
//   ④ 追い討ち：敵の備が崩れたら、90m の内の手の空いた備が 20 秒追う（殿に意味を持たせる）。
//   ⑤ 後詰：戦える兵が一番多かった時の四割を切った側は、控え（g.reserve）を一つずつ出す（小勢どうしにしない）。
//   敵の備は、戦っていない間は走って寄せる（g.allOutRun。army_think.js・ai.js が見る）。
//   筋書きで動く隊（行軍・道・退き・城攻め・大軍の寄せ・伏兵・隠れ・持ち場 stay・本人の組・大将の隊）は動かさない。
//   def.allOut = false でその戦だけ止める。
const T15B = !/[?&]t15b=0\b/.test(globalThis.location?.search || '');
// 12/31 K341-1（綱引き・全戦共通・iMac JPjoy 十三本目）：総がかりが「かかれ」にした備を、戦の筋書きが毎コマ「待て」へ戻す組があった（金ヶ崎の木下の鉄砲組：半秒ごとに 40 回超）。
//   下知は戻るが、加勢・本陣の救いで動かした持ち場（anchor）は遠い斬り合いの所に残り、兵が「待て」のまま百 m 先の持ち場を向いて立った。
//   寄せて 1.5 秒の内に他の手が下知を戻した事が三度続いた備は、筋書きの物とみて 60 秒は寄せず、動かす前の持ち場へ返す。?k1231tug=0 で前
const TUG = typeof location === 'undefined' || !/[?&]k1231tug=0\b/.test(location.search);
const TG = new WeakMap();   // 備 → { on, t, n, own, ax, az（動かす前の持ち場）, bx, bz（寄せた時の持ち場） }
export function tugTick(g, t, A) {
  let k = TG.get(g); if (!k) { k = { on: false, t: -9, n: 0, own: -1, ax: NaN, az: NaN, bx: NaN, bz: NaN }; TG.set(g, k); }
  if (k.on && g.order !== 'attack') {
    k.on = false; k.n = t - k.t < 1.5 && (g.order === 'hold' || g.order === 'yari') ? k.n + 1 : 0;
    if (k.n >= 3) {
      if (A) { const N = A._k1231tug || (A._k1231tug = {}), q = (g.name || '名無し') + '/' + g.team; N[q] = (N[q] || 0) + 1; }
      if (TUG) { const an = g.anchor; if (an && Number.isFinite(k.ax) && Math.hypot(an.x - k.bx, an.z - k.bz) < 1) { an.x = k.ax; an.z = k.az; } k.own = t + 60; }
      k.n = 0;
    }
  } else if (k.on && t - k.t > 2) { k.on = false; k.n = 0; }   // 寄せたまま続いた＝筋書きは触っていない
  if (!k.on && !k.n && g.anchor && g.order !== 'attack') { k.ax = g.anchor.x; k.az = g.anchor.z; }
  return k;
}
const TICK = 0.5;
const VIEW_FOE = 140, JOIN = 150, HELP = 260, CHASE = 90;

const OFF = typeof location !== 'undefined' && /[?&]aooff\b/.test(location.search);
// K1248（kaito 12/19 姉川「兵が勝手な向きにばらばらに動く」・全戦共通）：待つ備の ⑧ の向き直しが、近さの競る二つの敵の備（姉川＝川向こうの浅井と瀬の朝倉）の間で
//   行き来し、そのたびに列の全員が持ち場を取り直して勝手な向きへ歩いていた（坂井の一の段 100 秒に六度・一度に 130 度）。今の向きの先に別の敵の備がいる間は直さず、
//   向きを直したら十秒は直さない。?k1248face=0 で前
const K1248F = typeof location === 'undefined' || !/[?&]k1248face=0(&|$)/.test(location.search);   // 試し：全力を切って比べる
const ST = new WeakMap();   // 備 → 半秒ごとの集計（入れ物は使い回す）。弱く持つ：Map だと閉じた戦の備が増え続け、備の手順（onArrive）を通して戦が丸ごと残った（11/17 記憶の測り）

// 12/01 K738 stall_kick 係 Mac（比叡山 alloc_prof の next ← allOutTick 56KB）：この紙の配列の for…of は番号読みに（同じ順・同じ答え）
function stat(g) {
  let s = ST.get(g);
  if (!s) { s = { g, x: 0, z: 0, n: 0, eng: 0, lord: null, fx: 0, fz: 0 }; ST.set(g, s); }
  let x = 0, z = 0, n = 0, e = 0, ex = 0, ez = 0, lord = null;
  for (let i22 = 0, i22A = g.units; i22 < i22A.length; i22++) { const u = i22A[i22];
    if (!u.alive || u.fleeing) continue;
    n++; x += u.pos.x; z += u.pos.z;
    if (u.isTaisho || u.oTaisho) lord = u;
    const t = u.target;
    if (t?.alive && t.pos && t.team !== u.team && !t.isStruct && Math.abs(t.pos.x - u.pos.x) + Math.abs(t.pos.z - u.pos.z) < 9) { e++; ex += t.pos.x; ez += t.pos.z; }
  }
  s.n = n; s.x = n ? x / n : 0; s.z = n ? z / n : 0; s.eng = n ? e / n : 0; s.lord = lord;
  s.fx = e ? ex / e : s.x; s.fz = e ? ez / e : s.z;
  return s;
}

// 下知を変えてよい備か（筋書き・守り・隠れは触らない）。fixed（持ち場の形を保つ印）の隊も、見える敵には出る
// 1/02 クラウド今福の持ち主（紙 docs/specs/k09_iu_histstay_0102.md）：布陣の表で stayPut かつ noEngage（持ち場で待つだけ）と決めた行の組も、histStay が無いと既定の前進で送っていた
//   （今福の上杉の鉄砲の備が大和川の中を五百秒歩いた・12/19 の今福村と同じ根の二度目）。表の行の印を一か所で見る（?k0102ao=0 で前）
// 01/02 立身（岩村 白旗の使者・号令の足跡）：道の途中で三十秒動かない備を「行き詰まり」と見て道を取り上げ、着いた事にする下の決まりが、
//   本人を待って山道に立つ使者（戦わない組）にも当たり、使者が道を失って本陣へ真っすぐ切岸と柵へ向かっていた（使者の段 89〜411 秒）。戦わない組は前線に入れない。?k0102pc=0 で前
const K0102PC = !(typeof location !== 'undefined' && /[?&]k0102pc=0(&|$)/.test(location.search));
const K0102AO_OFF = typeof location !== 'undefined' && /[?&]k0102ao=0(&|$)/.test(location.search);
//   1/02 06:10 同：敵の行まで止めると信貴山の『松永の東の斜面の備』が前へ出ず本人の相手が減った（討24→10）ので、味方（本人の側）の行だけにする
const fjHold = (rt, g) => !K0102AO_OFF && g.team === (rt.player?.u?.team ?? 0) && !!(g._fjR && g._fjR.stayPut && g._fjR.noEngage);
function movable(rt, g, s) {
  if (!g.count || g.routed || g.histStay || fjHold(rt, g) || g.civ || g.people || g.hidden || g.stay || g.reserve || g.noAI || g.siegeAI || g._massOwn || g._pacing) return false;
  if (g.isPlayerSquad || g.retreatOnly || g.garrison || g.guard || g.guardOn || g.holdFire || g.dispatch || g.onArrive || g.interiorHold || g.campGuard) return false;
  if (g.ambush && !g._ai?.ambushDone) return false;
  if (TUG && TG.get(g)?.own > (rt.t || 0)) return false;   // 筋書きが待てと言い続ける備（上の綱引き）
  if (g.focus && g.focus.alive) return false;
  // T15b（docs/specs/t15b_nagashima_1228.md・既定で入・?t15b=0 で前）：全員が味方から狙えない敵の組（舟に乗った終盤の隊・塀の内の控えなど）を
  //   「攻め」にしない。本人から手を出せない相手が一方的に斬る。狙える様になれば今まで通り寄せる
  if (T15B && g.team !== rt.player?.u?.team && g.units.every((u) => !u.alive || u.noTarget)) return false;
  if (g.order !== 'hold' && g.order !== 'yari' && g.order !== 'attack' && g.order !== 'follow') return false;
  if (g.path?.length && !(g.pathIdx >= g.path.length)) return false;
  const A = g._ai;
  if (A && (A.walled || A.fort || A.garrison)) return false;
  if (s.lord || g === rt.hostGroup) return false;
  // 戦が名で外す備（布陣図の囲み・控えなど。def.allOutSkip(rt, g) が真なら全力の寄せに使わない。def に無い戦は今のまま）
  if (rt.def?.allOutSkip && rt.def.allOutSkip(rt, g)) return false;
  if (g.team === rt.player?.u?.team && scriptedAlly(g)) return false;
  for (let i46 = 0, i46A = g.units; i46 < i46A.length; i46++) { const u = i46A[i46]; if (u.alive && (u.isTaisho || u.oTaisho)) return false; }
  return true;
}

function charge(g, seek, why, rt) {
  { const k = TG.get(g); if (k) { k.on = true; k.t = rt.t || 0; k.bx = g.anchor?.x; k.bz = g.anchor?.z; } }
  const was = g.order;
  g.order = 'attack';
  g.seekRange = Math.max(g.seekRange || 0, Math.min(110, seek));
  g.aggro = Math.max(g.aggro || 0, 20);
  g._allOut = why; g._allOutT = rt.t;
  if (was !== 'attack') for (let i56 = 0, i56A = g.units; i56 < i56A.length; i56++) { const u = i56A[i56]; if (u.alive && !u.fleeing) { u.aiT = Math.min(u.aiT ?? 0, 0.1 + Math.random() * 0.5); u.settled = false; } }
}

// K1756 C3（12/28）：k780_jikan.js の「独りの時に寄せる」が同じ物差しを使う（二つ作らない）
export { movable as allOutMovable, charge as allOutCharge };

export function allOutTick(rt, dt) {
  const def = rt.def, A = rt.army, P = rt.player?.u;
  if (OFF || !A || !P || rt.over || rt.aftermath || def.allOut === false || def.dojo || def.town || rt.flags?.ending) return;
  if ((rt._aoT = (rt._aoT || 0) - dt) > 0) return;
  rt._aoT = TICK;
  const t = rt.t, me = P.team;
  const L = [];
  for (let i66 = 0, i66A = A.groups; i66 < i66A.length; i66++) { const g = i66A[i66];
    if (!g.count || g.civ || g.people) continue;
    tugTick(g, t, A);
    const s = stat(g);
    if (s.n) L.push(s);
  }
  // 敵は戦っていない間は走る（味方は本人の歩みに合わせるので、寄せる時だけ）
  for (let i72 = 0, i72A = L; i72 < i72A.length; i72++) { const s = i72A[i72];
    const g = s.g;
    // T15b の残り（?t15b=0 で前）：寄せた後に残りが全員狙えなくなった敵の組（討てない守将が一人残る・深手の者だけ）は持ち場の構えへ戻す
    if (T15B && g.team !== me && g._allOut != null && g.order === 'attack' && g.units.every((u) => !u.alive || u.noTarget)) {
      g.order = 'hold'; g._allOut = null; g.pursuing = false; g.aggro = 0; g.seekRange = 0; g.allOutRun = false; continue;
    }
    g.allOutRun = !g.routed && s.eng < 0.3 && (g.team !== me || g._allOut != null) && (g.order === 'attack' || g.pursuing);
    if (g._aoPursueT != null && t > g._aoPursueT) { g._aoPursueT = null; g.pursuing = false; }
  }
  // 味方の備で、全力で出たのに 70m 内に敵の備がいないまま 15 秒たてば、その場の持ち場（hold）へ戻す（本人と一緒に進む仕組みへ返す）
  for (let i78 = 0, i78A = L; i78 < i78A.length; i78++) { const o = i78A[i78];
    const g = o.g;
    if (g.team !== me || g._allOut == null || g.order !== 'attack' || g.pursuing || o.eng > 0) { if (g._allOut != null) g._aoQuiet = null; continue; }
    // ⑥ 前線へ向かっている間（相手の備が残る間・60 秒まで）は戻さない
    if ((g._allOut === 'front' || g._allOut === 'corps') && g._aoTgt && g._aoTgt.count > 0 && !g._aoTgt.routed && t - g._allOutT < 60) { g._aoQuiet = null; continue; }
    let near = false;
    for (let i82 = 0, i82A = L; i82 < i82A.length; i82++) { const q = i82A[i82]; if (q.g.team !== me && !q.g.routed && q.n >= 2 && Math.hypot(q.x - o.x, q.z - o.z) < 70) { near = true; break; } }
    if (near) { g._aoQuiet = null; continue; }
    if (g._aoQuiet == null) g._aoQuiet = t;
    else if (t - g._aoQuiet > 15) { g.order = 'hold'; g.anchor.x = o.x; g.anchor.z = o.z; g._allOut = null; g._aoQuiet = null; g.allOutRun = false; }
  }
  // ⑧ 敵の方を向いて待つ（kaito 12/14 関ヶ原⑥「上を向いているのはおかしい」）：待っている備は、一番近い敵の備（600m 内）の方へ向きを直す（二秒に一度・40 度より外れた時だけ）
  if (def.faceFoe !== false && !(rt._aoFaceT > t)) {
    rt._aoFaceT = t + 2;
    for (const o of L) {
      const g = o.g;
      if (g.order !== 'hold' || o.eng > 0 || g.routed || g.isPlayerSquad || g.focus || g.noFace || g.hidden) continue;
      let best = null, bd = 360000;
      for (const q of L) if (q.g.team !== g.team && !q.g.routed && !q.g.hidden && q.n >= 2) { const d = (q.x - o.x) ** 2 + (q.z - o.z) ** 2; if (d < bd) { bd = d; best = q; } }
      if (!best) continue;
      const f = Math.atan2(best.x - o.x, best.z - o.z), cur = g.facing ?? f;
      let df = Math.abs(f - cur) % (Math.PI * 2); if (df > Math.PI) df = Math.PI * 2 - df;
      // K1248：今の向きの先（50 度の内）に、一番近い備の倍までの間合いで別の敵の備がいれば、もう敵を向いているので直さない。直したら十秒は直さない
      let keep = false;
      if (K1248F && df > 0.7) {
        if (g._aoFaceAt > t) keep = true;
        else for (const q of L) if (q.g.team !== g.team && !q.g.routed && !q.g.hidden && q.n >= 2 && q !== best) {
          const qx = q.x - o.x, qz = q.z - o.z; if (qx * qx + qz * qz > bd * 4) continue;
          let dq = Math.abs(Math.atan2(qx, qz) - cur) % (Math.PI * 2); if (dq > Math.PI) dq = Math.PI * 2 - dq;
          if (dq < 0.9) { keep = true; break; }
        }
      }
      if (df > 0.7 && !keep) { g.facing = f; g._aoFaceAt = t + 10; }
      // ⑨ 持ち場へ戻る後ずさりを止める（kaito 12/14「退く下知が無いのに敵から遠ざかって歩く」）：開戦の後、斬り合いの後に持ち場（anchor）へ戻ろうとする備は、
      //   持ち場の方が今の所より敵（120m 内）から遠ければ、今の所を持ち場にする（前へ出た所で構える）。守り・城の隊・持ち場を保つ備（stay・fixed・stayFirm）・g.noFace は外す
      const an = g.anchor;
      if (rt._aoOpen != null && an && !g.stay && !g.fixed && !g.stayFirm && !g.guard && !g.garrison && !g._ai?.walled && !g._ai?.fort && !g.campGuard && bd < 14400) {
        const da = Math.hypot(an.x - o.x, an.z - o.z);
        if (da > 10 && Math.hypot(best.x - an.x, best.z - an.z) > Math.sqrt(bd) + 6) { an.x = o.x; an.z = o.z; g._aoHold = t; }
      }
    }
  }
  const safe = Math.max(12, def.openingSafe || 0) + 4;
  if (t < safe) return;
  const advanceOff = def.enemyTactics === false || def.enemyTactics && def.enemyTactics.advance === false;
  // ③ 本陣を救う
  for (let i91 = 0, i91A = L; i91 < i91A.length; i91++) { const s = i91A[i91];
    const lord = s.lord;
    if (!lord || lord.isPlayer || s.g.routed) continue;
    let foes = 0;
    A.forNear(lord.pos.x, lord.pos.z, 30, (o) => { if (o.alive && !o.fleeing && o.team !== lord.team && !o.isStruct && !o.civ) foes++; });
    if (foes < 4) { s.g._aoThreat = null; continue; }
    if (s.g._aoThreat && t - s.g._aoThreat < 12) continue;
    s.g._aoThreat = t;
    const pick = [];
    for (let i100 = 0, i100A = L; i100 < i100A.length; i100++) { const o = i100A[i100];
      const g = o.g;
      if (g.team !== lord.team || o === s || o.eng > 0.5 || !movable(rt, g, o)) continue;
      const d = Math.hypot(o.x - lord.pos.x, o.z - lord.pos.z);
      if (d < HELP) pick.push([d, o]);
    }
    pick.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < Math.min(2, pick.length); i++) {
      const [d, o] = pick[i];
      o.g.anchor.x = lord.pos.x; o.g.anchor.z = lord.pos.z;
      charge(o.g, d + 25, 'honjin', rt);
      o.g.allOutRun = true;
    }
  }
  // ④ 追い討ち
  for (let i115 = 0, i115A = L; i115 < i115A.length; i115++) { const s = i115A[i115];
    const r = s.g;
    if (!r.routed || r._aoChased) continue;
    r._aoChased = t;
    for (let i119 = 0, i119A = L; i119 < i119A.length; i119++) { const o = i119A[i119];
      const g = o.g;
      if (g.team === r.team || g.noPursue || o.eng > 0.3 || !movable(rt, g, o)) continue;
      if (g.team !== me && advanceOff) continue;
      if (Math.hypot(o.x - s.x, o.z - s.z) > CHASE) continue;
      charge(g, 70, 'pursue', rt);
      g.pursuing = true; g._aoPursueT = t + 20; g.allOutRun = true;
    }
  }
  // ①② 見える敵へ・前が戦えば後ろも
  for (let i129 = 0, i129A = L; i129 < i129A.length; i129++) { const o = i129A[i129];
    const g = o.g;
    if (o.eng >= 0.2 || !movable(rt, g, o)) continue;
    const foeSide = g.team !== me;
    if (foeSide && advanceOff) continue;
    if (g.order === 'attack' && g._allOut != null) continue;   // もう寄せている
    let nd = Infinity, nq = null;
    for (let i136 = 0, i136A = L; i136 < i136A.length; i136++) { const q = i136A[i136]; if (q.g.team !== g.team && !q.g.routed && !q.g.hidden && q.n >= 2) { const d = Math.hypot(q.x - o.x, q.z - o.z); if (d < nd) { nd = d; nq = q; } } }
    // 味方の見える敵への寄せは ai.js（70m で出る）と ally_goal.js（本人と一緒に進む）に任せる。ここは前の斬り合いへの加勢だけ
    if (foeSide) {
      const dp = P.alive ? Math.hypot(P.pos.x - o.x, P.pos.z - o.z) : Infinity;
      nd = Math.min(nd, dp);
      if (nd < VIEW_FOE) { charge(g, nd + 20, 'see', rt); continue; }
    }
    for (let i143 = 0, i143A = L; i143 < i143A.length; i143++) { const q = i143A[i143];
      if (q === o || q.g.team !== g.team || q.eng < 0.25 || q.g.routed) continue;
      const d = Math.hypot(q.fx - o.x, q.fz - o.z);
      // 一番近い敵（150m 内）に背を向けて加勢へ歩かない（kaito 12/14「逆向きに歩く」）
      if (nq && nd < 150 && (q.fx - o.x) * (nq.x - o.x) + (q.fz - o.z) * (nq.z - o.z) < 0) continue;
      if (d < JOIN) { g.anchor.x = q.fx; g.anchor.z = q.fz; charge(g, d + 25, 'join', rt); break; }
    }
  }
  // ⑥ 前線を張る（kaito 12/14「ぶつかるのが真ん中だけ・北側の備が戦っていない」・全戦共通）：
  //   どこかで斬り合いが始まって 6 秒たったら、まだ立っているだけの備を、相手の備のうち「近くて、まだ寄せ手の少ない物」へ向ける。
  //   一つの所に寄せ手が重なるほど遠く見なし、前線の何か所にも散らす。1.5 秒に一側二つずつ（一度に全部を動かさない）。
  //   筋書き・守り・控え（reserve）・大将の隊・伏兵は movable が外す。def.frontSpread = false でその戦だけ止める。
  if (def.frontSpread !== false) { corpsCharge(rt, L, t, me, advanceOff); frontSpread(rt, L, t, me, advanceOff); }
  // ⑤ 後詰：戦える兵が一番多かった時の四割を切った側は、控えを一つずつ出す（十五秒に一度）
  if (!(rt._aoResT > t)) {
    rt._aoResT = t + 15;
    const live = [0, 0], peak = rt._aoPeak || (rt._aoPeak = [0, 0]);
    for (let i153 = 0, i153A = L; i153 < i153A.length; i153++) { const s = i153A[i153]; if (!s.g.routed && !s.g.reserve && !s.g.hidden) live[s.g.team === me ? 0 : 1] += s.n; }
    for (let k = 0; k < 2; k++) {
      peak[k] = Math.max(peak[k], live[k]);
      if (t < 60 || live[k] >= peak[k] * 0.4) continue;
      let best = null, bd = Infinity;
      for (let i158 = 0, i158A = L; i158 < i158A.length; i158++) { const s = i158A[i158];
        const g = s.g;
        if (!g.reserve || g.routed || g.hidden || (g.team === me ? 0 : 1) !== k || g.noAI || g.siegeAI) continue;
        const d = Math.hypot(s.x - P.pos.x, s.z - P.pos.z);
        if (d < bd) { bd = d; best = g; }
      }
      if (best) { best.reserve = false; charge(best, 90, 'gozume', rt); best.allOutRun = true; }
    }
  }
}

const FRONT_MAX = 520, FRONT_NEAR = 50;
// 相手の所へ隊のまま歩いて寄り（order 'move'。攻めの号令は近い敵しか探さないので遠くへは進まない）、着けば攻めに替える
function sendFront(rt, g, o, x, z, t, why = 'front') {
  const dest = { x, z };
  g.calm = false; g.focus = null;
  if (g.stay) { g.stay = false; g._aoStay = true; }
  g.order = 'move'; g.dest = dest; g._aoDest = dest; g.speed = g.speed || 3; g.aggro = Math.max(g.aggro || 0, 20);
  g.facing = Math.atan2(x - o.x, z - o.z);
  g.onArrive = (gg) => { gg.onArrive = null; gg.order = 'attack'; gg.anchor = { x: dest.x, z: dest.z }; gg.seekRange = Math.max(gg.seekRange || 0, 45); gg.aggro = Math.max(gg.aggro || 0, 20); gg._allOutT = rt.t; };
  g._allOut = why; g._allOutT = t;
  for (const u of g.units) if (u.alive && !u.fleeing) { u.aiT = Math.min(u.aiT ?? 0, 0.1 + Math.random() * 0.5); u.settled = false; }
}
// 部隊（一人の大将に属する備）：大将の名（姓名か、側に一人だけの姓）が組の名に入る組を、その大将の部隊とみなす
const sur = (nm) => String(nm || '').replace(/^.* /, '').slice(0, 2);
export function corpsOf(rt) {
  const C = rt._aoCorps;
  if (C && C.n === rt.army.groups.length && rt.t - C.t < 5) return C;
  const lords = [];
  for (const g of rt.army.groups) {
    if (!g.count) continue;
    for (const u of g.units) if (u.alive && u.name && !u.isPlayer && (u.type === 'busho' || u.isTaisho || u.oTaisho || g.leader === u)) { lords.push({ g, u, team: g.team, full: String(u.name).replace(/^.* /, '') }); break; }
  }
  const surN = new Map();
  for (const L of lords) { const k = L.team + sur(L.full); surN.set(k, (surN.get(k) || 0) + 1); }
  const of = new Map();
  for (const g of rt.army.groups) {
    if (!g.count || !g.name) continue;
    for (const L of lords) {
      if (L.team !== g.team || L.g === g) continue;
      const s2 = sur(L.full);
      if (g.name.includes(L.full) || (s2.length === 2 && surN.get(L.team + s2) === 1 && g.name.startsWith(s2))) { of.set(g, L); break; }
    }
  }
  return (rt._aoCorps = { n: rt.army.groups.length, t: rt.t, lords, of });
}
// ⑦ 部隊で掛かる（kaito 12/14「その部隊の大将が戦っているなら、その部隊の軍勢は全員戦うように」）
function corpsCharge(rt, L, t, me, advanceOff) {
  const C = corpsOf(rt);
  const st = rt._aoSt || (rt._aoSt = new Map());
  st.clear(); for (const o of L) st.set(o.g, o);
  for (const o of L) {
    const g = o.g, Lr = C.of.get(g);
    if (!Lr || o.eng >= 0.05 || g._allOut === 'corps' || (g.team !== me && advanceOff)) continue;
    const ls = st.get(Lr.g);
    const fighting = ls && !Lr.g.routed && (ls.eng >= 0.15 || (Lr.u.target && Lr.u.target.alive && Lr.u.target.team !== Lr.u.team));
    if (!fighting) continue;
    if (g.order !== 'hold' && g.order !== 'attack' && g.order !== 'follow' && !(g.order === 'move' && g._allOut === 'front')) continue;
    const was = g.stay; if (g.stay && !g.stayFirm && !g._v1Firm) g.stay = false;
    const ok = movable(rt, g, o) || (g.order === 'move' && g._allOut === 'front' && !rt.def?.allOutSkip?.(rt, g));
    if (!ok) { g.stay = was; continue; }
    g._aoTgt = Lr.g;
    sendFront(rt, g, o, ls.fx, ls.fz, t, 'corps');
  }
}
// 大将の投入の順（kaito 12/14）：備の名（先手・二の手・後備え）か、名で分からなければ同じ側の中で敵からの近さの三つ割り（近い三分の一が先手）
const WAVE_DELAY = [0, 30, 60];
const RANK_NAME = [[/先手|先鋒|先陣|一番手|前備|一の手|一陣/, 0], [/二の手|二陣|二番手|二の備|中備|脇備/, 1], [/後備|後詰|予備|控え|三の手|三陣|旗本|馬廻/, 2]];
const rankMap = new Map();
onF44Exit(() => rankMap.clear());   // 12/19 F44（?f44leak=1）：組（Group）を鍵に持ち、組から前の戦（_atFoT）を掴んでいた（五戦続けの写し・window.__corpsOf の閉包から）
function waveRanks(L, me) {
  rankMap.clear();
  for (const k of [0, 1]) {
    const own = [];
    for (const o of L) {
      if ((o.g.team === me ? 0 : 1) !== k || o.g.routed) continue;
      let nd = Infinity;
      for (const q of L) if (q.g.team !== o.g.team && !q.g.routed && !q.g.hidden && q.n >= 2) nd = Math.min(nd, Math.hypot(q.x - o.x, q.z - o.z));
      o.nd = nd; own.push(o);
    }
    own.sort((a, b) => a.nd - b.nd);
    own.forEach((o, i) => {
      const nm = o.g.name || '';
      let r = -1; for (const [re, v] of RANK_NAME) if (re.test(nm)) { r = v; break; }
      rankMap.set(o.g, r >= 0 ? r : Math.min(2, Math.floor(i * 3 / Math.max(1, own.length))));
    });
  }
  return rankMap;
}

function frontSpread(rt, L, t, me, advanceOff) {
  if (rt._aoOpen == null) {
    for (const s of L) if (s.eng >= 0.25 && !s.g.routed) { rt._aoOpen = t; break; }
    return;
  }
  if (t - rt._aoOpen < 6 || rt._aoFrontT > t) return;
  rt._aoFrontT = t + 1.5;
  // 道（path）の途中で 30 秒動かない備（行き詰まった筋書きの行軍）は、待ちに戻して前線の割り振りへ入れる（g.pathFirm で止める）
  for (const o of L) {
    const g = o.g;
    const pth = g.path, loop = Array.isArray(pth) && pth.length && pth.every((q) => Math.hypot((q[0] ?? q.x) - (pth[0][0] ?? pth[0].x), (q[1] ?? q.z) - (pth[0][1] ?? pth[0].z)) < 15);   // 控えの見張りの往復（志賀の控え）は外す
    if (g.order !== 'path' || g.pathFirm || loop || (K0102PC && (g.peaceful || g.civ)) || g.team === rt.player?.u?.team || o.eng >= 0.05 || g.routed) { g._aoPathAt = null; continue; }
    const at = g._aoPathAt;
    if (!at || Math.hypot(o.x - at.x, o.z - at.z) > 5) { g._aoPathAt = { x: o.x, z: o.z, t }; continue; }
    if (t - at.t < 30) continue;
    g._aoPathAt = null; const cb = g.onArrive; g.path = null; g.onArrive = null; g.order = 'hold'; g.anchor.x = o.x; g.anchor.z = o.z; g._aoStuck = true;
    if (typeof cb === 'function') { try { cb(g); } catch (e) { /* 筋書きの着いた時の手は一度だけ呼ぶ */ } }
  }
  // 前線へ向かわせた備の見回り：相手が動けば行き先を付け直す。着いても相手がいない・筋書きが待たせた時は、次の割り振りへ戻す
  for (const o of L) {
    const g = o.g;
    if (g._allOut !== 'front' && g._allOut !== 'corps') continue;
    const tg = g._aoTgt;
    const lost = !tg || !tg.count || tg.routed;
    if (o.eng >= 0.05) continue;
    if (g.order === 'move' && g._aoDest && g.dest === g._aoDest && !lost) {
      const c = tg.center ? tg.center() : null;
      // 相手の 30m 内まで来たら攻めに替える（行き先の点に着くのを待たない）
      if (c && Math.hypot(c.x - o.x, c.z - o.z) < 30) { const f = g.onArrive; if (f) f(g); g.dest = null; continue; }
      if (c && Math.hypot(c.x - g._aoDest.x, c.z - g._aoDest.z) > 30) { g._aoDest.x = c.x; g._aoDest.z = c.z; }
      continue;
    }
    if (g.order === 'hold' || lost || (g.order === 'attack' && t - g._allOutT > 30)) {
      if (g.order === 'attack') { g.order = 'hold'; g.anchor.x = o.x; g.anchor.z = o.z; }
      g._allOut = null; g._aoTgt = null; g.allOutRun = false;
    }
  }
  // 相手の備ごとの寄せ手の数（斬り合っている・前線へ向かっている備）
  const load = rt._aoLoad || (rt._aoLoad = new Map());
  load.clear();
  for (const s of L) {
    const g = s.g;
    if (g.routed) continue;
    const tg = g._allOut === 'front' ? g._aoTgt : null;
    if (tg) load.set(tg, (load.get(tg) || 0) + 1);
    else if (s.eng >= 0.2) {
      // 斬り合っている相手の一番近い備に一つ数える
      let best = null, bd = Infinity;
      for (const q of L) if (q.g.team !== g.team && !q.g.routed) { const d = (q.x - s.fx) ** 2 + (q.z - s.fz) ** 2; if (d < bd) { bd = d; best = q.g; } }
      if (best) load.set(best, (load.get(best) || 0) + 1);
    }
  }
  const sent = [0, 0];
  // 大勢の備から先に出す（後ろに大勢を残して小さな組だけを前に出さない）
  const order = rt._aoOrd || (rt._aoOrd = []);
  order.length = 0; for (const o of L) order.push(o);
  order.sort((a, b) => b.n - a.n);
  const rank = waveRanks(L, me);
  for (const o of order) {
    const g = o.g, k = g.team === me ? 0 : 1;
    if (sent[k] >= 2 || o.eng >= 0.05 || g._allOut != null || g.histStay || fjHold(rt, g)) continue;
    // 12/23 17時 UTC クラウド 小牧の持ち主（描かずの跡 _komaki_mv.mjs：272〜313秒『羽柴の後備え 10 一・二』が一秒ごとに hold→move〔ここ〕→hold〔fujin_leash.js leashFar〕を四十回繰り返し、
    //   その間ずっと一側二つの枠を食って、ほかの立つだけの備が前線へ出られなかった）→持ち場の綱（leashFar の g._lsh）に留められている備は前線へ出さない（本人が寄れば綱が解け、前の通り出る）。全戦共通・?k1223ls=0 で前
    if (g._lsh && !/[?&]k1223ls=0/.test(globalThis.location?.search || '')) continue;
    // 既定は前進（kaito 12/14「史実で留まった記録が無いなら、基本は前進」）：攻めの下知のまま敵に届かず立つ備（90m 内に敵が居ない）も前線へ出す
    const idleAtk = g.order === 'attack' && t - rt._aoOpen >= 30 && !(o.nd < 55);
    // 布陣の表の備が持ち場へ歩いたまま 45 秒たっても着かない時は、前線へ行き先を替える（持ち場の着き〔onArrive〕は前線の着きに替わる）
    if (g.order === 'move' && g.onArrive && g._fjR) { if (g._aoMvT == null) g._aoMvT = t; } else g._aoMvT = null;
    const fjMove = g._aoMvT != null && t - g._aoMvT > 45 && !(o.nd < 55);
    if (g.order !== 'hold' && !idleAtk && !fjMove) continue;
    // 大将の投入の順（kaito 12/14）：先手 → 二の手（30 秒の後）→ 後備え（60 秒の後）の波で前へ。控え（reserve）も後備えの波で放す（g.reserveFirm・g.histStay は残す）
    const rk = rank.get(g) ?? 0;
    if (t - rt._aoOpen < WAVE_DELAY[rk]) continue;
    // 筋書きが止めた組（noAI）も、開戦 60 秒の後は前へ（城・守り・史実で留まった印・g.noAIFirm は残す）
    const na = g.noAI && !g.noAIFirm && t - rt._aoOpen >= 60 && !g.garrison && !g.guard && !g.campGuard && !g.interiorHold && !g._ai?.walled && !g._ai?.fort && !g.retreatOnly && !g.isPlayerSquad;
    if (na) { g.noAI = false; g._aoNoAI = true; }
    const rs = g.reserve && !g.reserveFirm && rk === 2;
    if (rs) { g.reserve = false; g._aoRes = true; }
    // 持ち場（stay・形を保つ fixed）の備も、開戦から 20 秒たてば前線へ出す。守り・城の隊（movable が外す）と g.stayFirm は残す
    const st = g.stay && !g.stayFirm && !g._v1Firm && t - rt._aoOpen >= 20;
    if (st) g.stay = false;
    const arr0 = fjMove ? g.onArrive : null; if (fjMove) { g.onArrive = null; g.order = 'hold'; }
    const ok = movable(rt, g, o);
    if (fjMove && !ok) { g.onArrive = arr0; g.order = 'move'; }
    if (st && !ok) g.stay = true;
    if (rs && !ok) { g.reserve = true; g._aoRes = false; }
    if (na && !ok) { g.noAI = true; g._aoNoAI = false; }
    if (!ok) continue;
    // 敵の動きを戦が決める戦（enemyTactics.advance=false）も、開戦 2 分の後は立つだけの敵の備を前へ（kaito 12/14 既定は前進）
    if (k === 1 && advanceOff && t - rt._aoOpen < 120) { if (fjMove) { g.onArrive = arr0; g.order = 'move'; } continue; }
    let best = null, bs = Infinity, bd = 0, nd = Infinity, nq = null;
    for (const q of L) {
      const h = q.g;
      if (h.team === g.team || h.routed || h.hidden || q.n < 2 || (h.ambush && !h._ai?.ambushDone)) continue;
      const d = Math.hypot(q.x - o.x, q.z - o.z);
      if (d < nd) { nd = d; nq = q; }
    }
    for (const q of L) {
      const h = q.g;
      if (h.team === g.team || h.routed || h.hidden || q.n < 2 || (h.ambush && !h._ai?.ambushDone)) continue;
      const d = Math.hypot(q.x - o.x, q.z - o.z);
      if (d > FRONT_MAX) continue;
      // 一番近い敵に背を向けて歩く行き先は選ばない（退く下知の無い後ずさり・kaito 12/14「逆向きに歩く」）
      if (nq && q !== nq && (q.x - o.x) * (nq.x - o.x) + (q.z - o.z) * (nq.z - o.z) < 0) continue;
      const sc = d * (1 + 1.0 * (load.get(h) || 0));
      if (sc < bs) { bs = sc; best = q; bd = d; }
    }
    // 近い敵（70m 内）への寄せは ai.js・①に任せる（持ち場から放した備は近くても出す）
    if (!best || (nd < FRONT_NEAR && !st)) { if (st) g.stay = true; if (fjMove) { g.onArrive = arr0; g.order = 'move'; } continue; }
    g._aoTgt = best.g;
    if (st) g._aoStay = true;
    load.set(best.g, (load.get(best.g) || 0) + 1);
    sendFront(rt, g, o, best.x, best.z, t);
    sent[k]++;
  }
}

// 確かめ用：今の全力の下知の数
export function allOutStats(rt) {
  const c = { see: 0, join: 0, honjin: 0, pursue: 0, gozume: 0, front: 0, corps: 0 };
  for (const g of rt.army?.groups || []) if (g._allOut && c[g._allOut] != null) c[g._allOut]++;
  return c;
}
// 確かめ用：立っているだけの備が⑥で動かない訳の数（front_audit.mjs が読む）
export function frontWhy(rt) {
  const c = {}, add = (k) => { c[k] = (c[k] || 0) + 1; };
  for (const g of rt.army?.groups || []) {
    if (!g.count || g.civ || g.people || g.routed) continue;
    const s = stat(g);
    if (!s.n || s.eng >= 0.05) continue;
    if (g.order !== 'hold') { add('order:' + g.order); continue; }
    if (g._allOut != null) { add('ao:' + g._allOut); continue; }
    if (!movable(rt, g, s)) {
      const k = ['hidden', 'stay', 'reserve', 'noAI', 'siegeAI', 'isPlayerSquad', 'retreatOnly', 'garrison', 'guard', 'guardOn', 'holdFire', 'dispatch', 'onArrive', 'campGuard', 'ambush'].find((f) => g[f]);
      if (k === 'stay') { add('stay:' + ['fixed', 'stayFirm', 'noAI', 'guard', 'garrison', 'reserve', 'holdFire', 'dispatch', 'campGuard', 'onArrive'].filter((f) => g[f]).join('+') + (s.lord ? '+lord' : '') + (scriptedAlly(g) && g.team === rt.player?.u?.team ? '+scr' : '')); continue; }
      add('fix:' + (k || (s.lord ? 'lord' : g.team === rt.player?.u?.team && scriptedAlly(g) ? 'scripted' : g._ai && (g._ai.walled || g._ai.fort || g._ai.garrison) ? 'fort' : 'other')));
      continue;
    }
    add('free');
  }
  return c;
}
if (typeof window !== 'undefined') window.__frontWhy = frontWhy;
if (typeof window !== 'undefined') window.__corpsOf = corpsOf;
