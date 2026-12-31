// F93（kaito 12/26〜27・K1226l・K1226o・K1226p・連絡帳 12/27 23:55「武将が城攻めの真っ最中に突っ立ってる」）：戦いの段の「隊と将の考え」を一か所に。
//   根＝名のある将と後ろの隊は、筋書きが据えた印（fixed・stay・noAI）で今までの「起きる決まり」（ai.js の wake・help、army_think の下知の将）から全部外れ、
//       戦いの段でも待機の姿（空を見る・話す・膝をつく・刀を下げて立つ）のままだった（描かずの数え：志賀 将 5/5・岐阜城 将 8/10 が 10 秒以上の棒立ち）。
//   一か所＝ここ。一秒に一度、隊ごとに「戦いの段か・一番近い敵の備はどこか」を帳（g._f93）に付け、兵の判断（army_think）・待つ姿（army_move idleFx）・大将の頭（ai.js）が読む。
//   持ち場（anchor）・下知（order）・兵の出し入れには触らない（筋書きを壊さない・兵を消さない）。旗 ?f93=1 が無ければ何も付けない＝今までと全く同じ。
//   ① 待つ隊：戦いの段の間は、一番近い敵の備へ体を向けて腰を落として構える（空を見る・話す・膝をつくをしない）
//   ② 名のある将（総大将・大名・二線の将でない）：自分の隊の前の列の中（敵の備へ将より近い兵が三人以上）まで出て、列まで来た敵へ自ら斬り込む。敵が届かない間は前の列で敵を指して采配を振る
//   ③ 総大将・大名・二線の将・筋書きが相手を決めた隊（focus）の将：持ち場のまま、敵の方を向いて采配を振り続ける（前へは出ない＝討たれて筋が壊れない）
//   ④ 筋書きに据えられていない待つ隊：百六十m 内の味方が斬り合えば出て加わる（ai.js・今までは八十m）
//   ⑤ 声：斬り合う隊から鬨と喚き（目の六十m 内・二〜三秒に一声）
import { flag1227 } from './motion1227.js';   // 12/28 動きの旗は束の一か所（BUNDLE）を読む
export const F93 = flag1227('f93');
const F93ROW = F93 && /[?&]f93row=1(&|$)/.test(location.search);
// 12/29 kaito2 毎時二（K1721「武将が城攻めの真っ最中に突っ立ってる」岐阜城・福島正則）：筋書きが「穏やか」（g.peaceful＝刃も鉄砲も止めて待たせる）にした隊は、下の帳から丸ごと外れ、
//   戦いの段の真っ最中でも名のある将が棒立ちだった（描かずの足跡・岐阜城③ 束：映る 93 秒のうち立つ 83 秒・采配 0・一番近い敵まで平均 10m）。
//   穏やかの隊の将は、戦いの段で六十m 内に敵の備が居て自分が歩いていない間だけ、持ち場のまま敵を向いて采配を振る。相手は付けない・動かさない・下知と印は触らない＝筋書きは変わらない。?f93pe=0 で前
const F93PE = F93 && !/[?&]f93pe=0(&|$)/.test(location.search);
const PE = [], PE_R = 60;
const hyp = Math.hypot;
const DBG = F93 && typeof window !== 'undefined' && /[?&]f93dbg=1/.test(location.search) ? (window.__f93Dbg = {}) : null;   // 探り用（?f93dbg=1）
// 将ごとの覚え（兵の字を増やさない＝兵の形を変えない）：cmd＝下知・斬り込みの最中の時刻・seek＝次に相手を探す時刻・p＝前の列の行き先
const ST = new WeakMap();
const st = (u) => ST.get(u) || (ST.set(u, { cmd: 0, seek: 0, x: 0, z: 0, t: -1, rowT: 0 }), ST.get(u));
if (F93 && typeof window !== 'undefined') window.__f93St = ST;
const LIVE = 15;        // 斬り合いが切れても、この秒は戦いの段とみなす
const ALERT = 160;      // この内に敵の備が居れば構える
const engU = (u) => { const t = u.target; return !!(u.atk || u.swing || t && t.alive && t.team !== u.team && !t.isStruct && Math.abs(t.pos.x - u.pos.x) + Math.abs(t.pos.z - u.pos.z) < 9); };

export function f93Tick(A) {
  if (A.time < (A._f93T || 0)) return;
  A._f93T = A.time + 1;
  const L = A._f93L || (A._f93L = []); let k = 0, fight = 0;
  for (let i = 0, GA = A.groups; i < GA.length; i++) {
    const g = GA[i];
    if (!g.count || g.civ || g.people || g.peaceful || g.isRunner) { if (g._f93) g._f93.on = false; if (F93PE && g.peaceful && g.count && !g.civ && !g.people && !g.isRunner) PE.push(g); continue; }
    let n = 0, x = 0, z = 0, e = 0, rep = null;
    for (let j = 0, UA = g.units; j < UA.length; j++) {
      const u = UA[j];
      if (!u.alive || u.gone || u.fleeing || u.isStruct || u.type === 'dummy' || u.civ) continue;
      n++; x += u.pos.x; z += u.pos.z; if (!rep && !u.noTarget) rep = u; if (engU(u)) e++;
    }
    if (!n) { if (g._f93) g._f93.on = false; continue; }
    const s = L[k] || (L[k] = {}); k++;
    s.g = g; s.x = x / n; s.z = z / n; s.n = n; s.e = e; s.rep = rep; s.hid = !!(g.hidden || g.ambush || g.routed);
    fight += e;
  }
  L.length = k;
  if (fight >= 6) A._f93On = A.time + LIVE;
  const live = A._f93On > A.time;
  if (F93PE) {
    if (live) for (let i = 0; i < PE.length; i++) {
      const g = PE[i]; if (g.hidden || g.ambush || g.routed || g.order === 'flee' || g.order === 'retreat') continue;
      for (let j = 0, UA = g.units; j < UA.length; j++) {
        const u = UA[j];
        if (!u.name || !u.alive || u.gone || u.isPlayer || u.civ || u.fleeing || u.downed || u.isStruct || u._crouch || u.jinchu || u.perch || u.bind || u.escort || u.dragging || u.atk || u.swing || u.target) continue;
        if (!(u.type === 'busho' || u.isOfficer || u.isTaisho || u.isLord || u.mounted)) continue;
        const S = st(u), first = S.px === undefined, mv = first ? 9 : hyp(u.pos.x - S.px, u.pos.z - S.pz); S.px = u.pos.x; S.pz = u.pos.z;
        if (mv > 0.5) continue;     // 歩いている間は付けない
        let bd = PE_R * PE_R, bo = null;
        for (let q = 0; q < k; q++) { const o = L[q]; if (o.g.team === g.team || o.hid || !o.rep || o.n < 2) continue; const d = (o.x - u.pos.x) ** 2 + (o.z - u.pos.z) ** 2; if (d < bd) { bd = d; bo = o; } }
        if (!bo) continue;
        if (!(u.watch && u.watch.alive)) u.watch = bo.rep;
        if (!(u.cheerT > A.time)) { u.cheerT = A.time + 2.5 + Math.random() * 2; u.cheer = 1; }
        S.cmd = A.time + 6;
      }
    }
    PE.length = 0;
  }
  let cry = null, cryD = 60;
  for (let i = 0; i < k; i++) {
    const s = L[i], g = s.g, R = g._f93 || (g._f93 = { on: false, foe: null, fx: 0, fz: 0, d: 0, cx: 0, cz: 0, r: 0, e: 0 });
    R.on = false;
    if (!live || s.hid) continue;
    let bd = ALERT * ALERT, bo = null;
    for (let j = 0; j < k; j++) { const o = L[j]; if (o.g.team === g.team || o.hid || !o.rep || o.n < 2 && !o.rep.isPlayer) continue; const d = (o.x - s.x) ** 2 + (o.z - s.z) ** 2; if (d < bd) { bd = d; bo = o; } }
    if (!bo) continue;
    let r = 0; for (let j = 0, UA = g.units; j < UA.length; j++) { const u = UA[j]; if (u.alive && !u.fleeing && !u.gone) { const d = (u.pos.x - s.x) ** 2 + (u.pos.z - s.z) ** 2; if (d > r) r = d; } }
    R.on = true; R.foe = bo.rep; R.fx = bo.x; R.fz = bo.z; R.d = Math.sqrt(bd); R.cx = s.x; R.cz = s.z; R.r = Math.min(30, Math.sqrt(r)); R.e = s.e;
    if (s.e >= 2 && s.rep && s.rep.camD < cryD) { cryD = s.rep.camD; cry = s; }
  }
  // ⑤ 声：斬り合う一番近い隊から（全体で二〜三秒に一声・十五秒ほどに一度は鬨）
  if (cry && A.time > (A._f93CryT || 0) && A.play) {
    A._f93CryT = A.time + 2 + Math.random() * 1.2;
    const toki = A.time > (A._f93TokiT || 0);
    if (toki) A._f93TokiT = A.time + 14 + Math.random() * 6;
    try { A.play(toki ? 'toki' : cry.g.team === (A.playerUnit?.team ?? 0) ? 'shout' : 'eshout', { x: cry.x, y: cry.rep.pos.y, z: cry.z }, toki ? 0.4 : 0.45); } catch (e) { /* 音が無ければ鳴らさない */ }
  }
}

const WATCH_ORDER = { hold: 1, yari: 1, attack: 1, follow: 1 };
// ① 待つ兵が見張る相手（army_think thinkNow の出口＝全員が通る所で付ける。持ち場で待つ兵の多くは「30m の見張り」の口へ着く前に別の枝で返り、付けても後の枝が消していた）（army_think の「30m 以内の敵を見張る」の続き・army_move idleFx の身構え）
export function f93Watch(u, g) {
  const R = g._f93;
  if (!R || !R.on || !R.foe || !R.foe.alive || R.foe.gone || u.isPlayer || u.fleeing || g.routed || !WATCH_ORDER[g.order]) return null;
  return R.foe;
}

const NO_ORDER = { path: 1, move: 1, retreat: 1, flee: 1, follow: 1, assault: 1 };
// ②③ 名のある将。true を返したら、その将の今回の判断はここで決めた（army_think はそこで終わる）
export function f93Busho(A, u, g, rear) {
  const R = g._f93;
  if (DBG) DBG[u.name] = (!R ? 'noR' : !R.on ? 'off' : 'in') + ':' + g.order + ':' + Math.round(A.time) + ':' + ['guardOn', 'focus', 'siegeAI', 'isPlayerSquad'].filter((k) => g[k]).join('+') + '/' + ['fleeing', 'woundOut', 'rearWound', 'downed', 'dropped', 'noTarget', 'civ', 'lastStand', 'taishoFront', 'officerHold', 'perch', 'tower', 'climb', 'bind', 'escort', 'cover', '_crouch', 'dragging', 'jinchu', 'keep'].filter((k) => u[k]).join('+') + (u.pinT > A.time ? '+pin' : '') + (A.duel ? '+duel' : '');
  if (!R || !R.on || u.isPlayer || !u.name || g.isPlayerSquad || NO_ORDER[g.order] || g.guardOn ||
      u.fleeing || u.woundOut || u.rearWound || u.downed || u.dropped || u.noTarget || u.civ || u.lastStand || u.taishoFront || u.officerHold ||
      u.perch || u.tower || u.climb || u.bind || u.escort || u.cover || u._crouch || u.dragging || u.pinT > A.time || u.stagger > 0 || u.confused > 0 ||
      u.hp < u.maxHp * 0.45 || A.duel) return false;
  const busho = u.type === 'busho' || u.isOfficer || u.isTaisho || u.isLord || u.mounted;
  if (!busho) return false;
  const S = st(u);
  const cheer = (lo, hi) => { if (!(u.cheerT > A.time) && !u.atk && !u.swing) { u.cheerT = A.time + lo + Math.random() * (hi - lo); u.cheer = 1; } S.cmd = A.time + 6; };
  // ③ 総大将・大名・二線の将：持ち場で采配（今までの決まりはそのまま続ける）
  // ?f93row=1（K1226l・既定切）：二線の将・筋書きが相手を決めた隊の将も、兵の後ろ（九m）へ下がらず、前の列の中（二列目＝三番目に近い兵の一m 後ろ）に立って采配。自分からは斬り込まない（寄られた敵は今までの決まりで払う）
  const second = F93ROW && (rear || g.focus) && !u.isTaisho && !u.isLord && !g.siegeAI;
  if (!second && (u.isTaisho || u.isLord || rear || g.focus || g.siegeAI)) {
    if (!u.target && !(u.watch && u.watch.alive) && R.foe.alive) u.watch = R.foe;
    cheer(2.5, 4.5);
    return false;
  }
  // ② 斬り込む：将の届く内（徒 12m・馬 15m）の敵へ。ただし自分の隊の前の列の中まで（K468「武将は隊の中」）：
  //   敵の備の真ん中へ、将より近い自分の隊の兵が三人以上いる所までしか出ない（d3＝三番目に近い兵の遠さ）。四人に満たない隊の将は出ない
  let d1 = 1e9, d2 = 1e9, d3 = 1e9;
  for (let k = 0, UA = g.units; k < UA.length; k++) { const o = UA[k]; if (o === u || !o.alive || o.gone || o.fleeing || o.downed) continue; const d = hyp(R.fx - o.pos.x, R.fz - o.pos.z); if (d < d1) { d3 = d2; d2 = d1; d1 = d; } else if (d < d2) { d3 = d2; d2 = d; } else if (d < d3) d3 = d; }
  const few = d3 > 1e8, dU = hyp(R.fx - u.pos.x, R.fz - u.pos.z);
  const inRow = (o) => !few && hyp(R.fx - o.pos.x, R.fz - o.pos.z) >= d3 - 2;     // 相手が前の列まで来ている（列の二m 先まで）
  const t = u.target;
  if (second && t && t.alive) return false;     // 二列目の将：相手が付いている間（寄られた・筋書きが付けた）は今までの決まりに任せる
  if (t && t.alive && !t.fleeing && !t.isStruct && t.team !== u.team) {
    if (inRow(t) || hyp(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < 3) { u.bushoFightT = A.time + 3; S.cmd = A.time + 3; return true; }
    u.target = null; u.atk = null;       // 列の先の相手は追わない
  }
  if (!few && !second && !(S.seek > A.time)) {
    S.seek = A.time + 0.5 + (u.id % 5) * 0.06;
    const foe = A.nearestEnemy(u, u.mounted ? 15 : 12, (o) => !o.fleeing && !o.isStruct && !o.downed && !o.noTarget && Math.abs(o.pos.y - u.pos.y) < 2.5 &&
      inRow(o) && !A.wallBetween(u.pos, -1, o.pos));
    if (foe) { u.target = foe; u.watch = null; u.moveTo = null; u.bushoFightT = A.time + 3; S.cmd = A.time + 3; return true; }
  }
  // 敵が届かない：隊の前の列（敵の側の端）へ出て、敵を指して采配。塀・櫓の内の隊と据えた将は持ち場で采配だけ
  const A0 = g._ai;
  if (g.interiorHold || g.garrison || g.holdFire || g.stay && g.fixed || A0 && (A0.walled || A0.fort) || u.keep) {
    if (!u.target && !(u.watch && u.watch.alive) && R.foe.alive) u.watch = R.foe;
    cheer(2.5, 4.5);
    return false;
  }
  const L = hyp(R.fx - R.cx, R.fz - R.cz) || 1, ux = (R.fx - R.cx) / L, uz = (R.fz - R.cz) / L;
  const P = S;
  if (few) { if (!u.target && !(u.watch && u.watch.alive) && R.foe.alive) u.watch = R.foe; cheer(2.5, 4.5); return false; }
  // 立つ所＝隊の真ん中から敵の備への線の上で、三番目に近い兵の一m 後ろ（前の列の中）。前へ出過ぎていれば、ここへ戻る
  const back = Math.max(0, L - (d3 + 1)), nx = R.cx + ux * back, nz = R.cz + uz * back;
  if (P.t < 0 || hyp(nx - P.x, nz - P.z) > (u.mounted ? 5 : 4)) { P.x = nx; P.z = nz; P.t = A.time; }   // 行き先は大きく動いた時だけ替える（行き来しない・K459）
  u.target = null;
  if ((hyp(P.x - u.pos.x, P.z - u.pos.z) > 2.5 || dU < d3 - 0.5) && !A.wallBetween(u.pos, -1, P)) { u.moveTo = { x: P.x, z: P.z }; u.watch = null; S.cmd = A.time + 3; return true; }
  u.moveTo = null; if (R.foe.alive) u.watch = R.foe;
  cheer(2.5, 4.5);
  return true;
}

// K468 の綱（考えの出口・どの枝で前へ出た将も通る）：名のある将（総大将でない）が、自分の隊の前の列より先（敵の備へ将より近い自分の兵が三人に満たない所）に居て、
//   三m 内に寄った敵が居なければ、相手を外して前の列の中（三番目に近い兵の一m 後ろ）へ戻る。寄られた敵は払う（その場で受ける）。
const LEASH_NO = { path: 1, retreat: 1, flee: 1, follow: 1, assault: 1 };
const ROW_NO = { flee: 1, follow: 1, assault: 1 };
export function f93Leash(A, u, g) {
  const R = g._f93;
  if (!R || !R.on || u.isPlayer || u.type !== 'busho' || u.isTaisho || g.isPlayerSquad || g.guardOn || g.siegeAI ||
      u.fleeing || u.woundOut || u.downed || u.noTarget || u.lastStand || u.taishoFront || u.officerHold || u.perch || u.tower || u.climb || u.bind || u._crouch || u.pinT > A.time || A.duel) return;
  const leash = !LEASH_NO[g.order];
  // ?f93row=1（K1226l）：自分の隊が斬り合っている間（打つ兵が二人以上）は、行軍・退く・据えた持ち場の将も、兵の後ろに居れば二列目まで出る。総大将・大名・崩れた隊・塀や櫓の内・床几の将は除く
  const A0 = g._ai, row = F93ROW && R.e >= 2 && !ROW_NO[g.order] && !g.routed && !u.isLord && !g.interiorHold && !g.garrison && !(A0 && (A0.walled || A0.fort));
  if (!leash && !row) return;
  let d1 = 1e9, d2 = 1e9, d3 = 1e9, n = 0;
  for (let k = 0, UA = g.units; k < UA.length; k++) { const o = UA[k]; if (o === u || !o.alive || o.gone || o.fleeing || o.downed) continue; n++; const d = hyp(R.fx - o.pos.x, R.fz - o.pos.z); if (d < d1) { d3 = d2; d2 = d1; d1 = d; } else if (d < d2) { d3 = d2; d2 = d; } else if (d < d3) d3 = d; }
  if (d3 > 1e8) return;
  const dx = u.pos.x - R.fx, dz = u.pos.z - R.fz, dU = hyp(dx, dz);
  if (dU < 0.01) return;
  const S = st(u);
  const tooFar = leash && dU < d3 - 0.5;                                  // 前の列より先（K468 の綱）
  // 兵の後ろ：三番目に近い兵より 3.5m より後ろ。一度出たら 1.5m の内へ入るまで続ける（行き来しない）
  //   12/28：立つ所を 2.5m 後ろへ深くする版（出る条件 5m・六人に満たない隊は出さない）は試して戻した：将の前に兵 0 人で斬り合う秒が 志賀 24・4・7→56・55・33・岐阜城 21・39・2→5・42・45 で減らなかった（訳は割れていない）
  const behind = row && (dU > d3 + 3.5 || S.rowT > A.time && dU > d3 + 1.5);
  if (!tooFar && !behind) return;
  if (A.nearestEnemy(u, 3, (o) => !o.isStruct && !o.downed)) return;     // 寄られた敵はその場で払う
  const k = (d3 + 1) / dU, P = { x: R.fx + dx * k, y: u.pos.y, z: R.fz + dz * k };
  if (A.wallBetween(u.pos, -1, P)) return;
  u.target = null; u.atk = null; u.charging = false; u.moveTo = { x: P.x, z: P.z };
  S.cmd = A.time + 2; if (behind) S.rowT = A.time + 3;
}
