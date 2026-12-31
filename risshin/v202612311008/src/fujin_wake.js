// 11/20 クラウド（K457・K395 kaito「後ろで待つだけの塊を無くす。遠くにいて襲ってこない部隊も、殺し合いなので襲いかかる」・全戦共通）：
//   布陣の表が立てた塊（fujin_layout.js の blk・行。rt.flags._fj）は realFromLight が stay・fixed・hold で立てるので、
//   十八m 内に敵が来ない限り（engageNear）開戦から終わりまで持ち場に立つだけだった。
//   段（済ませた任務の数）と開戦からの時が進むごとに、敵に近い塊から順に起こし、待ちを解いて「かかれ」で前へ出す。
//   起きた塊は ai.js の「かかれ」（見えない相手の隊へ詰める・味方は遊び手の方へ寄る）で動き、ここでも十秒止まれば相手の塊の手前へ持ち場を移す。
//   携帯の重さ：休ませ（idle_far.js）は持ち場で待つ（hold）塊だけなので、起きた塊だけが本気で考える。起こす数は段と時で少しずつ増やす。
//   起こさない：わざわざ待たせると書いた行（blk の { noEngage: true }・blk でない行の noEngage＝本能寺の明智など）・moves を歩く間・崩れた塊・戦の def.noFujinWake。?k457=0 で切る（前後の比べ用）
import { wakeHold } from './fujin_leash.js';
const FR_ON = typeof location === 'undefined' || !/[?&]k1216fr=0(&|$)/.test(location.search);   // 12/16 備ごとの正面の相手・全部を起こす
const WAKE_T0 = 10;      // 開戦から最初に起こすまで（秒）
const PER_STAGE = 4;     // 段が一つ進むごとに、両軍それぞれ起こす塊の数
const PER_SEC = 1 / 5;   // 時が進むごとに（五秒に一つ）

function stageOf(rt) {
  let n = 0; for (const o of rt.objectives || []) if (o && o.state === 'done') n++;
  return n;
}
function centerOf(g) {
  let x = 0, z = 0, n = 0;
  for (const u of g.units) if (u.alive && !u.gone) { x += u.pos.x; z += u.pos.z; n++; }
  return n ? { x: x / n, z: z / n, n } : null;
}

// 12/28 T12（K1226n・docs/specs/k1226n_ushirozume_1228.md）：味方の列に集まる任務の間は、行き先から 90m 内の味方の備を行き先の敵の側の輪で構えさせる（任務の字を見ずに 80m 先まで敵を追っていた）。
//   任務が替わる・敵が尽きる時は元の下知へ戻す。斬り合いの最中・遠い備・筋書きの備（noAI・focus）は触らない。兵の出し入れはしない
const NW = typeof location === 'undefined' || !/[?&]t12ushi=0(&|$)/.test(location.search);   // 12/29 K1794（kaito「普段にも入れて」）：既定で入。?t12ushi=0 で前（?k1226nw=0 は real_focus.js・denrei.js の別の直しの口なので使わない）
let MPT = null, MGD = null; if (NW) { import('./mission_pin_target.js').then((m) => { MPT = m; }); import('./mission_guide.js').then((m) => { MGD = m; }); }
const GUARD_TASK = /列に(?:入れ|並べ|加われ)|列へ(?:入れ|戻れ)|(?:に|へ)集まれ/;   // 本人が味方の列に集まる段だけ。守る段でも引き留めると敵が削れずに溜まって志賀で本人が倒れ、逆歩きも減らなかった（深追いするな の段 269→293・列に入れ の段は 505→11）
export const nwStat = { hold: 0, back: 0 };
function guardTask(rt) {
  const F = rt.flags, A = rt.army, me = rt.player?.u;
  if (!MPT || !MGD || !me || (F._nwT || 0) > rt.t) return; F._nwT = rt.t + 1;
  const text = MGD.currentObjective(rt)?.text || '', pin = !rt.over && !F.ending && me.alive && GUARD_TASK.test(text) ? MPT.missionTarget(rt, true) : null;
  const S = F._nw || (F._nw = { x: 0, z: 0, a: 0, on: false });
  if (pin && (!S.on || Math.hypot(pin.x - S.x, pin.z - S.z) > 20)) { S.x = pin.x; S.z = pin.z; S.on = true; S.ver = (S.ver || 0) + 1; }
  if (!pin) S.on = false;
  let ex = 0, ez = 0, bd = 140;
  if (S.on) for (const g of A.groups) { if (g.team === me.team || g.team > 1 || g.routed || g.hidden || g.civ || g.count < 2) continue; const c = centerOf(g); if (!c) continue; const d = Math.hypot(c.x - S.x, c.z - S.z); if (d > 3 && d < bd) { bd = d; ex = c.x - S.x; ez = c.z - S.z; } }
  if (ex || ez) S.a = Math.atan2(ex, ez);
  let k = 0;
  for (const g of A.groups) {
    if (g.team !== me.team || g.isPlayerSquad || !g.count) continue;
    const n = g._nw;
    if (n) {
      if (g.order !== 'hold' || g.anchor !== n.a) { g._nw = null; continue; }   // 筋書きが下知か持ち場を替えた
      if (S.on && n.ver === S.ver) { k++; continue; }
      if (!S.on) { g._nw = null; g.order = 'attack'; g.stay = n.stay; g.seekRange = n.seek; nwStat.back++; continue; }
    } else if (!S.on || g.order !== 'attack' || !(g._fjWoke || g.isReserve || g._rsv) || g.noAI || g.focus || g.routed || g.civ || g.hidden || g.siegeAI) continue;
    const c = centerOf(g); if (!c || Math.hypot(c.x - S.x, c.z - S.z) > 90) continue;
    let e = 0; for (const u of g.units) if (u.alive && (u.atk || u.target?.alive && u.target.pos && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 8)) e++;
    if (e > c.n * 0.3) continue;
    let q = null;
    for (let i = k; i < k + 14 && !q; i++) { const w = i % 7, a = S.a + (w % 2 ? 1 : -1) * Math.ceil(w / 2) * 0.42, r = 14 + Math.floor(i / 7) * 6, x = S.x + Math.sin(a) * r, z = S.z + Math.cos(a) * r; if (rt.world.walkable?.(x, z) !== false && !A.wallBetween({ x: S.x, y: rt.world.heightAt(S.x, S.z), z: S.z }, -1, { x, y: rt.world.heightAt(x, z), z })) q = { x, z }; }
    k++; if (!q) continue;
    g._nw = { a: q, ver: S.ver, stay: n ? n.stay : g.stay, seek: n ? n.seek : g.seekRange };
    g.anchor = q; g.dest = null; g.path = null; g.onArrive = null; g.order = 'hold'; g.stay = true; g.seekRange = 28; g.facing = S.a; if (!n) nwStat.hold++;
  }
}
if (NW && typeof window !== 'undefined') window.__t12 = nwStat;

export function fujinWakeTick(rt, stayPut = false) {
  if (NW) guardTask(rt);
  rt._fjStay = stayPut;
  const F = rt.flags, list = F && F._fj;
  if (F && !list?.length && !rt.over && !F.ending && !F.beforeWar && !rt.def?.noFujinWake) rearPush(rt);
  if (!list || !list.length || rt.over || F.ending || F.beforeWar) return;
  strandedMove(rt, list);
  if (rt.def?.noFujinWake) return;
  rearPush(rt);
  if ((F._fwT || 0) > rt.t) return; F._fwT = rt.t + 2;
  if (typeof location !== 'undefined' && /[?&]k457=0\b/.test(location.search)) return;
  if (F._fwT0 == null) F._fwT0 = rt.t;   // 表の塊が立った時を開戦とする
  const since = rt.t - F._fwT0; if (since < WAKE_T0) return;
  let allow = 2 + stageOf(rt) * PER_STAGE + Math.floor((since - WAKE_T0) * PER_SEC);
  // 12/16 kaito（山崎「敵の数部隊しか動いてないから真ん中に集中する・他の隊が戦ってない」）：起こす数は段と時で少しずつ増やすだけで、十数の備のうち数隊しか動かなかった。
  //   十秒目から三十秒かけて、両軍の備を全部起こす（戦線の端から端まで同時に斬り合う）。起こした備は自分の正面の相手の備へ向かう（下の frontOf）。?k1216fr=0 で前
  if (FR_ON) allow = Math.max(allow, Math.ceil(list.length * Math.min(1, (since - WAKE_T0) / 30)));
  // 動ける敵の中心（側ごと）。生きている兵のいる組の中心を集める
  const foeC = [[], []];
  for (const g of rt.army.groups) {
    if (!g.units || g.routed || g.civ || !(g.count > 0) || g.team > 1) continue;
    const c = centerOf(g); if (c && c.n >= 2) foeC[g.team].push(c);
  }
  const nearFoe = (team, c) => { let best = null, bd = 1e9; for (const o of foeC[1 - team] || []) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d < bd) { bd = d; best = o; } } return best ? { c: best, d: bd } : null; };
  // 表の stayPut（設楽原の柵の内・鳥取の囲み）は味方（遊び手の側）の塊を持ち場から出さない（柵・囲みを守るのが筋）。寄せる側だけ起こす
  //   ただし本人が柵・囲みの味方の塊から五十 m より前へ出たら（設楽原の追い討ち）、味方の塊も起こして本人の周りの敵へ出す
  const me = rt.player?.u, my = me?.team ?? 0;
  let ahead = false;
  if (rt._fjStay && me) { let bd = 1e9; for (const g of list) if (g && g.team === my && !g._fjWoke && g.stay) { const c = centerOf(g); if (c) bd = Math.min(bd, Math.hypot(c.x - me.pos.x, c.z - me.pos.z)); } ahead = bd > 50 && bd < 1e9; }
  for (const team of (rt._fjStay && !ahead ? [1 - my] : [0, 1])) {
    let woke = 0; const sleep = [];
    for (const g of list) {
      if (!g || g.team !== team || !g.units) continue;
      if (g._fjWoke) { woke++; pushOn(rt, g, nearFoe); continue; }
      const r = g._fjR; if (!r || (r.noEngage && (r._neHold || !r.blocks)) || g.routed || g._fjMoving || !(g.count > 0) || !g.stay || g.order !== 'hold') continue;
      // 11/20 cloud-41（戸次川の主）：def.fujinWakeHold(rt, g)＝筋書きが「まだ伏せて待つ」塊は起こさない（戸次川：島津の本隊は包みの段まで尾根の奥）
      if (wakeHold(rt, g)) continue;   // K815：戦の def.fujinWakeHold と、遠い持ち場の塊（fujin_leash.js farHold）
      const c = centerOf(g); if (!c) continue;
      const f = nearFoe(team, c); if (!f) continue;
      sleep.push({ g, d: f.d });
    }
    if (woke >= allow || !sleep.length) continue;
    sleep.sort((a, b) => a.d - b.d);
    for (let i = 0; i < sleep.length && woke < allow; i++, woke++) wake(rt, sleep[i].g);
  }
}

function wake(rt, g, keep = true) {
  g._fjWoke = true; g._fwAt = rt.t; g.noEngage = false;
  g.stay = false; g.fixed = false; g.order = 'attack'; g.aggro = Math.max(g.aggro || 0, 22); g.seekRange = Math.max(g.seekRange || 0, 40);
  g.dest = null; g.path = null; g.speed = Math.max(g.speed || 0, 3.4);
  // 休ませていた兵（idle_far・idle_park）は起こす
  for (const u of g.units) {
    if (u._kyk) { u._kyk = false; u.idleSkip = false; if (u.mesh && !u.mesh.parent && u._kyParent) { u._kyParent.add(u.mesh); u._kyParent = null; } }
    if (keep) u.keepReal = true;
  }
}

// 起きた塊が四秒持ち場で止まり、誰も斬り合っていなければ、近い相手の塊の六 m 手前へ持ち場を移す（一度に三十 m まで）
function pushOn(rt, g, nearFoe) {
  if (g.routed || !(g.count > 0) || g.order !== 'attack' || g.focus) return;
  const c = centerOf(g); if (!c) return;
  const st = g._fwSt;
  if (!st || Math.hypot(c.x - st.x, c.z - st.z) > 2) { g._fwSt = { x: c.x, z: c.z, t: rt.t }; return; }
  if (rt.t - st.t < 4) return;
  st.t = rt.t;
  if (g.units.some((u) => u.alive && (u.atk || u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6)))) return;
  // 12/02 kaito2 毎時（K495：三方ヶ原の act bot で、起きた『小幡の寄騎』『勝頼の後備え』の遠い兵（qualityAbstract）が、敵の塊の真ん中（後ろの備・退き口の守りも入る）へ持ち場を移され、
  //   前線から二百m 後ろを横へ・後ろへ動くだけで百五十秒斬り合わなかった）：行き先は一番近い戦える敵の兵（前線）にする。いなければ前のとおり塊の真ん中
  let f = null;
  if (FR_ON) { const o = frontOf(rt, g, c); if (o) { const d = Math.hypot(o.x - c.x, o.z - c.z); if (d >= 8) f = { c: { x: o.x, z: o.z }, d }; else return; } }
  if (!f && !(typeof location !== 'undefined' && /[?&]k495=0\b/.test(location.search))) {
    let bd = 1e18, bu = null;
    for (const o of rt.army.units) { if (o.team === g.team || o.team > 1 || !o.alive || o.gone || o.fleeing || o.isStruct || o.civ || o.noTarget) continue; const q = (o.pos.x - c.x) ** 2 + (o.pos.z - c.z) ** 2; if (q < bd) { bd = q; bu = o; } }
    if (bu) f = { c: { x: bu.pos.x, z: bu.pos.z }, d: Math.sqrt(bd) };
  }
  if (!f) f = nearFoe(g.team, c);
  if (!f || f.d < 8) return;
  const k = Math.min(30, f.d - 6), dx = (f.c.x - c.x) / f.d, dz = (f.c.z - c.z) / f.d;
  const lim = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 16;
  g.anchor = { x: Math.max(-lim, Math.min(lim, c.x + dx * k)), z: Math.max(-lim, Math.min(lim, c.z + dz * k)) };
}

// 12/04 クラウド k365-cloud-07（K493・全戦共通「行き先も道も無い『歩け』の表の塊が一点に重なる」）：
//   表の塊が号令 move のまま行き先（dest）も道（path）も着いた時の仕事（onArrive）も無くなると、要（anchor）が動かず、
//   兵は持ち場を探して一点に寄り、二十秒重なって止まっていた（関ヶ原 k06・本能寺・忍城・越前一向で戦ごとに直した形）。
//   四秒続いたら、その場の中心で構え直す：起こした塊（_fjWoke）は「かかれ」へ（斬り合いに戻す）、まだの塊は持ち場で待つ（hold）。
//   筋書きが一コマだけ行き先を外す場合を壊さないよう四秒待つ。?k493=0 で切る（前後の比べ用）
function strandedMove(rt, list) {
  const F = rt.flags;
  if ((F._smT || 0) > rt.t) return; F._smT = rt.t + 1;
  if (typeof location !== 'undefined' && /[?&]k493=0\b/.test(location.search)) return;
  for (const g of list) {
    if (!g || !g.units || g.routed || !(g.count > 0) || g.isPlayerSquad || g.focus) { if (g) g._smAt = null; continue; }
    if (g.order !== 'move' || g.dest || (g.path && g.path.length) || g.onArrive || g._fjMoving) { g._smAt = null; continue; }
    if (g._smAt == null) { g._smAt = rt.t; continue; }
    if (rt.t - g._smAt < 4) continue;
    g._smAt = null;
    const c = centerOf(g); if (!c) continue;
    g.anchor = { x: c.x, z: c.z }; g._fitAt = 0;
    if (g._fjWoke) { g.order = 'attack'; g.stay = false; g.keepMoveOrder = false; }
    else g.order = 'hold';
  }
}

// 12/16 備ごとの正面の相手（kaito 山崎「全ての備が布陣図の自分の正面の相手と当たる・本人の所へ全部が寄らない」）：
//   相手の側の備（兵が四人以上・崩れていない）のうち、自分の備から近く、すでにほかの備が割り当てられていない所を選ぶ（近さ＋一つあたり六十m の混み）。
//   一度決めたら、その相手が崩れるか居なくなるまで変えない。本人の組（isPlayerSquad）も相手の候補の一つで、本人の所に来るのはその正面の備だけになる
function frontOf(rt, g, c) {
  const ok = (o) => o && o.units && !o.routed && !o.civ && o.count > 3 && o.team !== g.team && o.team <= 1;
  let t = g._fjFr;
  if (ok(t)) { const q = centerOf(t); if (q) return q; }
  g._fjFr = null;
  const load = new Map();
  for (const h of rt.army.groups) if (h !== g && h._fjFr && ok(h._fjFr) && h.team === g.team) load.set(h._fjFr, (load.get(h._fjFr) || 0) + 1);
  let best = null, bs = 1e18, bc = null;
  for (const o of rt.army.groups) {
    if (!ok(o) || o.hidden) continue;
    const q = centerOf(o); if (!q || q.n < 4) continue;
    const sc = Math.hypot(q.x - c.x, q.z - c.z) + 60 * (load.get(o) || 0);
    if (sc < bs) { bs = sc; best = o; bc = q; }
  }
  if (best) g._fjFr = best;
  return bc;
}

// 12/24 直し2 K495（kaito「後ろにいるだけの塊は意味が無い」・全戦共通）：表の起こし（stay の塊だけ）に掛からない「待て」のままの手勢
//   （丹羽・柴田・佐久間の手、桑山の手、後詰など）が、敵から百五十 m より遠くで三十秒何もしなければ起こして前へ出す。
//   本陣・旗本・城の守り・列・伏せ（wakeHold・noEngage・focus・reserve）・塀と櫓の撃ち手・柵の内で待つ側は動かさない。12/27 K495：皆の既定（?k495u=0 で前）。12/29 T10：重さを測らずに既定へ入ったので、山崎を重さの帳で測る（雲の箱では三角 +9〜14%・docs/specs/t10_budget_pair_1228.md 8 章）
//   12/27 二：戦の定義が据えた組は前へ出さない。noAI（賤ヶ岳の前田利家＝史実は当たらず陣を払って退く）と garrison（砦の守り。桑山の手が砦を出て二百五十m 歩いていた）
let rpOff;
const RP_KEEP = /本陣|旗本|馬廻|留守|近習|守り|郭|番|列|荷駄/;
function rearPush(rt) {
  if ((rpOff ??= typeof location !== 'undefined' && /[?&](k495u|k495rp)=0(&|$)/.test(location.search))) return;
  const F = rt.flags;
  if ((F._rpT || 0) > rt.t) return; F._rpT = rt.t + 5;
  F._rpT0 ??= rt.t;
  if (rt.t - F._rpT0 < 20) return;
  // 段が進んだら四十秒の間は十秒で出す（遠い予備を次の持ち場へ）
  const st = stageOf(rt);
  if (st > (F._rpSt ?? 0)) { F._rpSt = st; F._rpFast = rt.t + 40; }
  const wait = rt.t < (F._rpFast ?? 0) ? 10 : 30;
  const me = rt.player?.u?.team ?? 0;
  for (const g of rt.army.groups) {
    if (!g.units || g.routed || g.civ || g.team > 1 || !(g.count > 0)) continue;
    if (g._rp) { pushOn(rt, g, () => null); continue; }
    if (g.order !== 'hold' || g.isPlayerSquad || g.noEngage || g.focus || g.guard || g.reserve || g.ai === false || g.noAI || g.garrison || g.honjin || g.k826 || g.dest || g.path?.length || g.onArrive || g._fjMoving || (rt._fjStay && g.team === me) || RP_KEEP.test(g.name || '')) { g._rpAt = null; continue; }
    const c = centerOf(g); if (!c || g.units.some((u) => u.alive && (u.perch || u.tower || u.swing > 0 || u.reload > 0))) { g._rpAt = null; continue; }
    let near = false;
    for (const o of rt.army.units) if (o.team !== g.team && o.team <= 1 && o.alive && !o.gone && !o.fleeing && !o.isStruct && !o.civ && (o.pos.x - c.x) ** 2 + (o.pos.z - c.z) ** 2 < 150 * 150) { near = true; break; }
    if (near || wakeHold(rt, g)) { g._rpAt = null; continue; }
    g._rpAt ??= rt.t;
    if (rt.t - g._rpAt < wait) continue;
    g._rp = true; wake(rt, g, false);   // 後ろから出す手には keepReal を付けない（遠い兵は軽い作りのまま歩く＝重さを増やさない）
  }
}
