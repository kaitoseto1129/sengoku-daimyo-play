// K1473（旅の紙 12/25）：引田・花倉・八王子（北条）で、任務の途中に「持ち場の務めを果たせず」で負けていた。描かずの測りで出た根は四つ：
//   ① 戦場を 1.6倍に広げた時（K834）に段の上限を延ばしておらず、足した段の順も戦場を行き来していて、上限の六〜九割を走るだけで使っていた
//   ② 段が済んでも前の段の敵が崩れず本人に付いて来て（引田 330秒で敵 121・味方 16）、本人は気力が尽きたまま次の段の場へ行けなかった
//   ③ 味方が先に走って段の敵を討ち切り、本人が着く頃には相手が居なかった
//   ④ 八王子は布陣の表の前田勢が一の段で皆寄せて兵の上限を使い切り、段の敵が一〜二人しか立たなかった
// 直し（戦の表に k1473: {…} と書いた戦だけ・?try=1 の裏・?k1473=0 で前）：
//   ① order で段を道なりに並べ替え、上限は本人が場へ着いてから数える（着くまでの分は道のりの秒まで＝動かない本人は先送りされない）
//   ② 段が済んだら、その段の敵の残りを本人から離れる向きへ崩れて退かせる
//   ③ 味方は場の手前で待ち、本人が近づいたら攻めに出る
//   ④ 布陣の表の敵は持ち場で待ち（def.fujinWakeHold）、段の敵の出所に近い備をそのまま段の敵として起こす（新しく湧かせない・兵は増えない）
//   任務は本人がやって進む決まり（depthDid）は変えない。
//   （この紙は他を import しない。戦の表の頭で K1473 を読むので、輪になると読み込みが止まる）
export const K1473 = !(globalThis.__k71off ? globalThis.__k71off('k1473') : true);

let RT = null;   // 今の戦（遊び手の相手選びだけが見る）
const NEAR = 44;   // 段の場（b_depth の nearT と同じ輪）
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// 段の表を道なりの順に（order は元の番号の並び。書いていない番号はその戦から外す）
export function k1473Steps(S) {
  return K1473 && S.k1473?.order ? { ...S, steps: S.k1473.order.map((i) => S.steps[i]).filter(Boolean) } : S;
}

// 上限から引く、場へ着くまでの秒。道のり（まっすぐ）を毎秒二・二mで割った秒。塀や堀を回る分を含む（多くて九十秒）まで
export function k1473Walk(rt, C, dt, keep) {
  RT = rt;
  if (keep && rt.t >= (rt._k14keep || 0)) { rt._k14keep = rt.t + 0.5; k1473Keep(rt, C); }
  if (rt._k14left?.size && rt.t >= (rt._k14leftT || 0)) { rt._k14leftT = rt.t + 0.5; k1473Left(rt); }
  if (!C.at || C.k14came) return;
  const d = dist(rt.player.u.pos, C.at);
  if (C.k14max == null) C.k14max = Math.min(rt.t > 600 ? 50 : 90, Math.max(0, d - NEAR) / 2.2);   // 十分を過ぎた後の段は五十秒まで（花倉が十八分の打ち切りに掛かった）
  if (d <= NEAR || (C.k14walk || 0) >= C.k14max) { C.k14came = true; return; }
  C.k14walk = (C.k14walk || 0) + dt;
}

// 持ち場で待つ備（段の敵でない組）は深追いしない：持ち場から二十五m より先まで本人を追った兵は、狙いを外して戻る
//   （八王子：控えの前田の備が、御主殿へ退く本人を六十m 追って九割の傷を負わせた）。寄って来た本人とは今まで通り斬り合う
function k1473Keep(rt, C) {
  const me = rt.player.u;
  for (const g of rt.army.groups) {
    if (g.team === me.team || g._k14used || g.routed || !g.count || C.groups?.includes(g)) continue;
    // 表の備の持ち場は付いた大将と一緒に動き、待つ間に本人の退き道（曳橋の袂）を塞いでいた→段の敵になるまで始めの持ち場に留める
    if (g._fjR && !g._k14home) { g._k14home = { x: g._fjR.x, z: g._fjR.z }; g._fjR = { ...g._fjR, _gu: null, stayPut: true, fixedPos: true, moves: null }; }
    if (g._k14home && g.order === 'hold' && g.anchor && dist(g.anchor, g._k14home) > 4) { g._fjR.x = g._k14home.x; g._fjR.z = g._k14home.z; g.anchor = { ...g._k14home }; g.dest = null; }
    const H = g._fjR || (g.order === 'hold' ? g.anchor : null);   // 戦の側で立てた守りの組（前田利長の旗本など）は組の立ち位置
    if (!H) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.target !== me || dist(u.pos, H) < 25 || dist(me.pos, H) < 28) continue;
      u.target = null; u.atk = null; u.watch = null; u.moveTo = { x: H.x, z: H.z }; u.aiT = 0.6;
    }
  }
}

// 退く戦（k1473.with）：次の場へ着くまで、味方の組は本人の脇（場と反対の側）に付いて一緒に退く。先に行って待つと、本人が独りで追っ手に囲まれた（八王子）。
//   着いたら true（呼ぶ側で場へ配る）
export function k1473With(rt, C, friends) {
  if (C.k14with === false || !C.at) return false;
  const p = rt.player.u.pos, d = dist(p, C.at);
  if (d < 18) { const w = C.k14with; C.k14with = false; return !!w; }   // 四十mで離すと、曳橋の上の本人を置いて味方が先に渡り、独りで二、三人に七十秒 削られて倒れた
  if (C.k14with && rt.t < C.k14withT) return false;
  C.k14with = true; C.k14withT = rt.t + 0.6;
  const fx = (p.x - C.at.x) / d, fz = (p.z - C.at.z) / d;
  friends.filter((g) => g && g.count && !g.routed).forEach((g, i) => {
    const s = (i % 2 ? -1 : 1) * (4 + (i >> 1) * 4);
    g.calm = false; g.order = 'hold'; g.aggro = 10; g.dest = null; g.path = null; g.focus = null;
    g.anchor = { x: p.x + fx * 3 - fz * s, z: p.z + fz * 3 + fx * s };
  });
  return false;
}

// 味方：本人が遠い間は、場の手前（本人の側へ二十五m）で待つ
export function k1473Friends(rt, at) {
  const p = rt.player?.u?.pos; if (!p) return null;
  const d = dist(p, at);
  if (d < 60) return null;
  return { x: at.x + (p.x - at.x) / d * 25, z: at.z + (p.z - at.z) / d * 25 };
}

// 済んだ段の敵の残りを退かせる
export function k1473Leave(rt, groups) {
  const P = rt.player?.u?.pos; if (!P) return;
  for (const g of groups) {
    if (!g || !g.count) continue;
    const c = g.center(); if (!c) continue;
    let dx = c.x - P.x, dz = c.z - P.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    g.focus = null; g.fixed = false; g.assault = null; g.fire = false; g.noRout = false; g._k712Walk = false; g._dpFill = false;
    g.routed = true; g.order = 'flee'; g.noRally = true; g.fleeSet = true; g.fleeDir = { x: dx, z: dz }; g.dest = null; g.path = null;
    for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing) { u.routIn = Math.random() * 0.8; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null; u.moraleFleeDir = null; (rt._k14left ||= new Map()).set(u, 0); }
  }
}

// 退かせた兵の斬り返し（army_think.js の cornerFight）は一人一度だけ。塀際で詰まった一人が、次の段で待つ本人の横で三十五秒 斬り続けて倒していた（八王子の高丸の下）
function k1473Left(rt) {
  const A = rt.army;
  for (const [u, k] of rt._k14left) {
    if (!u.alive || u.gone) { rt._k14left.delete(u); continue; }
    if (u.cornerUntil > A.time) { if (!k) rt._k14left.set(u, 1); }
    else if (k) { u._k808T = A.time + 60; u._fsT = A.time; }
  }
}

// 布陣の表の敵の備のうち、出所と場に近い物を段の敵に起こす。want 人の六割に届くまで（多くて四組）
export function k1473Adopt(rt, C, at, spec, want) {
  const from = spec.from || at, me = rt.player.u, L = [];
  for (const g of rt.army.groups) {
    if (!g?._fjR || g.team === me.team || g.routed || g._k14used || !(g.count >= 3)) continue;
    const c = g.center(); if (!c || dist(c, at) > 120) continue;
    L.push([dist(c, from), g]);
  }
  L.sort((a, b) => a[0] - b[0]);
  const out = []; let n = 0;
  for (const [, g] of L) {
    if (n >= want * 0.6 || out.length >= 4) break;
    if (g.count > want - n + 3) continue;   // 段に書いた数より大きい備は起こさない（七人の段に二十四人が来て、尾根の道で囲まれて倒れた）
    g._k14used = true; g.ambush = false; g.stay = false; g.fixed = false; g.noAI = false;
    g.order = 'attack'; g.aggro = 14; g.seekRange = spec.seek || 60; g.anchor = { x: at.x, z: at.z }; g.noRout = false;
    out.push(g); n += g.count;
  }
  return out;
}

// 段の敵の席：本物の兵の上限（150・K1270）が布陣の表の遠い備（二人ずつ五十組ほど）で埋まり、段の敵が二人に削られていた。
//   段の敵を立てる前に、本人と場から五十五m より遠く・画面に見えず・斬り合っていない表の備の名の無い兵を、遠い順に下げて席を空ける（上限は変えない）
export function k1473Seats(rt, C, at, want, cap, seen) {
  if (!cap) return;
  const me = rt.player.u, P = me.pos, cur = new Set(C.groups), L = [];
  let real = rt.army.pendingSpawn || 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.isPlayer) real++;
  let need = real + want - cap;
  if (need <= 0) return;
  for (const g of rt.army.groups) {
    if (!g?._fjR || g._k14used || cur.has(g) || !g.count) continue;
    const c = g.center(); if (!c) continue;
    const d = dist(c, P);
    if (d < 55 || dist(c, at) < 40 || seen(rt, c.x, c.z, 8)) continue;
    L.push([d, g]);
  }
  L.sort((a, b) => b[0] - a[0]);
  for (const [, g] of L) {
    for (const u of g.units.slice()) {
      if (need <= 0) return;
      if (!u.alive || u.gone || u.name || u.isTaisho || u.type === 'busho' || u.atk || u.swing) continue;
      try { rt.army.despawn(u); need--; } catch (e) { /* 次へ */ }
    }
  }
}

// 段の敵のうち、場から四十m 内へ寄せて来た組で場に一番近い物（まだ遠ければ null＝段の場で迎える）
//   着いて十二秒待っても寄せが来ない時は、七十五m 内の段の敵を指して迎えに出す（四十五秒で遠さを問わない）
const reach = (C) => (C.k14wait || 0) > 45 && C.k14with === undefined ? 1e9 : (C.k14wait || 0) > 12 ? 75 : 40;   // 退く戦（with）は七十五m まで（八王子で前田の本陣の中まで迎えに出て倒れた）
export function k1473Near(C, groups) {
  const at = C.at;
  let best = null, bd = reach(C);
  for (const g of groups) { const c = g.center(); if (!c) continue; const d = dist(c, at); if (d < bd) { bd = d; best = g; } }
  return best;
}

// 本人が場へ着いたら、まだ遠くで止まっている段の敵を場の本人へ寄せさせる（spec.hunt と同じ手）。三十五m 内まで来たら本人だけを狙うのをやめる
export function k1473Come(rt, C, groups, dt) {
  if (!C.at) return;
  const me = rt.player.u;
  const W = rt.flags.dp?.ctx?.k1473?.with;   // 待つ・迎えに出るのは退く戦だけ（花倉・引田は入れない方が通る：花倉 入れる前 4/4・後 3/7）
  if (!W && !C.k14came) return;
  // 着いた＝本人が場の輪に入った時だけ（道のりの秒が尽きただけの時は寄せない。花倉で本人が城の内に居るまま、敵と印が塀の外まで来て止まった）
  if (W && !C.k14here) { if (dist(me.pos, C.at) > NEAR) return; C.k14here = true; }
  if (W && !C.k14met && groups.length) {
    if (groups.some((g) => g.units.some((u) => u.alive && !u.gone && dist(u.pos, me.pos) < 30))) C.k14met = true;
    else C.k14wait = (C.k14wait || 0) + dt;
  }
  for (const g of groups) {
    if (g.routed || g.fixed) continue;
    const c = g.center(); if (!c) continue;
    const d = Math.min(dist(c, C.at), dist(c, me.pos));
    if (d > 45 && !g.focus) { g.focus = me; g._k14f = true; if (g.order !== 'attack') g.order = 'attack'; }
    else if (d < 35 && g._k14f) { g.focus = null; g._k14f = false; }
  }
}

// 上限が来た時、本人が持ち場（か段の敵の二十五m 内）に居て、段の敵がまだ残っていれば六十秒まで待つ（済みには今まで通り本人の働きが要る）。
//   段の敵は見えない所から歩いて来る（花倉の外曲輪で百六十三m）ので、六十秒の上限では待つ本人が一度も斬り合わずに負けていた
export function k1473Grace(rt, C, elL, lim) {
  if (!C.at || elL > lim + 60 || rt.t > 960) return false;
  const p = rt.player.u.pos, L = (C.groups || []).filter((g) => g && g.count && !g.routed);
  if (!L.length) return false;
  return dist(p, C.at) <= NEAR || L.some((g) => g.units.some((u) => u.alive && !u.gone && dist(u.pos, p) < 25));
}

// 斬り合いの段：寄せが出尽くし、残りが二人か一割半までに減ったら、段の敵は崩れたとする（済みには今まで通り本人の働き・depthDid が要る）。
//   八王子の石段の下で、残り一人が遠くに引っ掛かったまま本人が場で待ち続け、九十秒の刻限で負けていた
export function k1473Few(rt, C, el, left) {
  return el > 25 && !(C.later?.length) && !(rt.army.pendingSpawn > 0) && (C.nTot || 0) >= 6 && left <= Math.max(2, C.nTot * 0.15) &&
    dist(rt.player.u.pos, C.at) <= NEAR;
}

// 自動の遊び手（playbot.js の def.botRetreatWay）：深手でない時の一歩下がりは、遠い味方を追って流れず、段の場の方へ下がる
//   （囲みを外す足は前と同じ。戦・兵・本人の操作は変わらない）。戦場の道（world.def.moveWay）はそのまま通す
export function k1473Back(rt, back) {
  const u = rt.player.u, at = rt.flags.dp?.cur?.at, way = rt.world.def.moveWay;
  if (at && u.hp > u.maxHp * 0.35) {
    const d = dist(at, u.pos), f = d > 26 ? rt.army.nearestEnemy(u, u.hp < u.maxHp * 0.7 ? 12 : 7, (o) => !o.fleeing && !o.noTarget) : null;
    const fd = f ? dist(f.pos, u.pos) || 1 : 1;
    // 傷を受けていて場の側に敵が居る時は、敵の中へ下がらない（八王子の高丸の下で、寄せる尾根の前田の中へ退いて倒れた。命が七割以上でも七m 内は見る＝尾根の道で塞がれて立ったまま囲まれた）
    const into = f && ((f.pos.x - u.pos.x) * (at.x - u.pos.x) + (f.pos.z - u.pos.z) * (at.z - u.pos.z)) / (fd * d) > 0.3;
    if (d > 26 && !into) {   // 場への道に沿って八m（場へまっすぐ取ると、花倉の本曲輪の塀へ向かって足踏みし続けた）
      const q = way ? way(rt.army, u, at) || at : at, L = dist(q, u.pos) || 1, k = Math.min(8, L) / L;
      back.x = u.pos.x + (q.x - u.pos.x) * k; back.z = u.pos.z + (q.z - u.pos.z) * k;
      return back;
    }
  }
  return way ? way(rt.army, u, back) : back;
}

// 自動の遊び手の相手選び：塀越しで斬れない鉄砲衆（wall_volley.js・K826）を追って塀際に立ち止まらない。
//   段の場から遠い間は、道の途中の段でない敵を（四m まで詰められた時のほか）追わず、印の方へ行く
//   （八王子で場から 59m の所で前の段の残りと斬り合い続け、任務に着けずに負けた）
export function k1473Foe(o) {
  if (/^塀の裏の/.test(o.group?.name || '')) return false;
  const D = RT?.flags?.dp, C = D?.cur, u = RT?.player?.u;
  if (u && RT.army.wallBetween(u.pos, -1, o.pos)) return false;   // 塀をはさんだ敵へ向いたまま動かなくならない（花倉の本曲輪の東の塀の外）
  if (!C?.at || !u || RT.over) return true;
  if (C.k14with && dist(u.pos, C.at) > 60) return false;   // 次の場へ退く間は構わず歩く（追っ手は k1473Keep で持ち場へ戻る）
  // 段の場で迎える：段の敵は場から四十m 内、ほかの備（持ち場の旗本・本陣）は二十四m 内へ来た者だけを相手にする。目の前（四m）の者は斬る
  return dist(o.pos, u.pos) < 4 || dist(o.pos, C.at) < (C.groups?.includes(o.group) ? reach(C) : 24);
}

// 本人への刃は三秒ごとに命の上限の二割五分まで（越えた分は一割。振りの数・音・怯み・組どうしの斬り合いは同じ）。
//   同じ城の豊臣編（b_t11_hachioji.js の三秒の窓・?k1223t11y）と同じ物。退き戦で息の切れた本人に、四十の一撃が三秒に三本重なっていた
export function k1473Win(rt) {
  const P = rt.player, td = P?.takeDamage;
  if (!td || P._k14win) return;
  P._k14win = true; const win = [];
  P.takeDamage = function (a, s) {
    const U = this.u;
    if (!(a > 0 && U) || U.hitKind === 'gun' || U.hitKind === 'arrow') return td.call(this, a, s);
    while (win.length && win[0].t < rt.t - 3) win.shift();
    let sum = 0; for (const w of win) sum += w.l;
    const room = Math.max(0, (U.maxHp || 100) * 0.25 - sum);
    let d = td.call(this, a, s);
    if (d > room) d = room + (d - room) * 0.1;
    if (d > 0) win.push({ t: rt.t, l: d });
    return d;
  };
}
