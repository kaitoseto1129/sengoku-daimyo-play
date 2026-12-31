// ======================================================================
// 越前一向一揆・木ノ芽峠　戦況の変わり目（6〜9分）「尾根道で前田・佐々・不破と合流」（docs/oda15_plan_1108.md 18）
//   観音丸が落ちると、峠口の先手（明智の配下）は郭の斬り合いで崩れて退く。そのままでは本人一人で次の木戸へ向かう事になり、
//   二つ目の木戸の前で進みが止まっていた（docs/allbattle_1108.md・11/9 の流しで観音丸の後に先手が〇人）。
//   本道の後ろから前田利家・佐々成政・不破光治（後の府中三人衆・docs/generals_oda_1108.md 18）の手が上がって来て、
//   尾根道で本人と並び、木ノ芽峠城の木戸を打ち破りに掛かる。木戸が開けば本体の段（郭の守兵・奥の曲輪・本陣）へ。
// 兵は三つの手で三十人ほど。字は台詞と名札だけ。
// ======================================================================
import { allyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';
import { ROAD, KZ, GATE_KINOME } from '../castles/kinome.js';

export const HANDS = [
  ['前田利家', 'maeda', 'spear', -3],
  ['佐々成政', 'sassa', null, 3],
  ['不破光治', 'oda', null, 0],
];

// 郭の口は本道の芯にある。斜めの直進や古い持ち場へ戻さず、口を順に通る。
export function toCourt(rt, g, z) {
  if (!g.count || g.routed) return;
  if (g.echCourt === z.id && g.order === 'path' && g.path?.[g.pathIdx]) return;
  const c = g.center();
  g.anchor.x = c.x; g.anchor.z = c.z;
  g.echCourt = z.id; g.assault = null; g.focus = null; g.dest = null;
  g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g.followColumnRoad = true;
  g.pathIdx = 0; g.speed = 4.5; g._fitAt = 0;
  const mouths = [-30, -6, -4, 18, 20].map(KZ);
  // 手前の郭に残敵が戻った時も、北から南へ口を逆順に通る。
  // 登り専用の絞り込みでは、援軍が副郭・木戸内の塀へ直進していた。
  const forward = z.pos.z >= c.z;
  const between = mouths.filter(v => forward ? v > c.z && v < z.pos.z : v < c.z && v > z.pos.z);
  if (!forward) between.reverse();
  // 木戸が先に開いた時は、援軍がまだ九十九折りの途中にいる。
  // 横に本道の軸へ寄せると山肌を横切るので、今いる高さの道へ戻り、
  // 残る折れ角を順に通ってから郭の口へ入る。
  let roadX = 0;
  if (c.z < GATE_KINOME.z) {
    for (let i = 1; i < ROAD.length; i++) {
      const a = ROAD[i - 1], b = ROAD[i];
      if (c.z < a[1] || c.z > b[1] || b[1] === a[1]) continue;
      roadX = a[0] + (b[0] - a[0]) * (c.z - a[1]) / (b[1] - a[1]);
      break;
    }
  }
  const bends = ROAD.filter(p => p[1] < GATE_KINOME.z &&
    (forward ? p[1] > c.z && p[1] < z.pos.z : p[1] < c.z && p[1] > z.pos.z));
  const way = [...bends, ...between.map(v => [0, v])];
  way.sort((a, b) => forward ? a[1] - b[1] : b[1] - a[1]);
  g.path = [[c.x, c.z], [roadX, c.z], ...way, [z.pos.x, z.pos.z]];
  g.onArrive = q => { q.order = 'attack'; q.seekRange = 40; q.aggro = 30; };
}

// ctx：{ gate: () => 木ノ芽峠城の木戸の struct, kannonIn: 観音丸の郭の中の点, kannonGate: 観音丸の木戸の前の点 }
// 観音丸の寄せが長引いた時（先手が郭の中で減った時）に呼ぶ。三つの手は本道を上がって観音丸の郭へ入り、郭を押さえる助けをする。
// 観音丸が落ちたら onKannonFell で尾根道を木ノ芽峠城の木戸へ向かう。
export function start(rt, ctx) {
  const F = rt.flags;
  if (F.echGoryu) return F.echGoryu;
  // 道の点の並びで、観音丸の木戸（KZ(-120)）から木ノ芽峠城の木戸の手前までを辿る（九十九折りの点を飛ばさない）
  // ROAD は南→北の並び（castles/kinome.js）。観音丸の北口（KZ(-96)）から木ノ芽峠城の木戸（KZ(-30)）の手前まで
  const i0 = ROAD.findIndex((p) => p[1] === KZ(-96)), i1 = ROAD.findIndex((p) => p[1] === KZ(-30));
  const route = i0 >= 0 && i1 > i0 ? ROAD.slice(i0, i1) : [];
  route.push([GATE_KINOME.x, GATE_KINOME.z - 8]);
  const G = F.echGoryu = { at: rt.t, ctx, groups: [], route };
  const from = [ctx.kannonGate.x, ctx.kannonGate.z], inK = ctx.kannonIn;
  HANDS.forEach(([name, flag, weapon, dx], i) => {
    const g = allyGroup(rt, { faction: 'oda', name: name + 'の手', fixed: true, fullStrength: true, noGuard: true, ...(globalThis.__apx?.ecGoryuQ0 ? {} : { queue: 'rest' }),   // 12/12 越前の持ち主：将だけその場・足軽と侍は一コマ二人ずつ（?apx ecGoryuQ0 で前）
     
      anchor: { x: from[0] + dx, z: from[1] - 22 - i * 6 }, facing: 0, width: 5, aggro: 8, formation: 'column' },
      [{ type: 'busho', n: 1, o: { name, invuln: true, horse: true, flag, ...(weapon ? { weapon } : {}) } }, { type: 'samurai', n: 3, o: { flag } }, { type: 'ashigaru', n: 6, o: { flag } }]);
    g.noRout = true;
    // 11/18 18:30 クラウド echizen 持ち主（act bot 1814・1819・1825：前田・不破の手が観音丸の北口の内 (-20,-440) で古い道のまま百秒余り重なる）：
    //   この手の下知も総大将の使番が運ぶ決まり（script_orders.js）で、見張り（follow・unstickHands・kannonNorthWall）が六秒ごとに道を出し直すたび
    //   使番が出直して着かず、手は「観音丸の郭の中」へ戻る初めの道のままだった。手は前田・佐々・不破が馬上で率いるので、その場の将が自ら下知する
    g.directOrders = true;
    // 観音丸の木戸を通って郭の中へ入り、守兵と斬り合う
    g.order = 'path'; g.formation = 'column'; g.colW = 2; g.pathIdx = 0; g.dest = null; g.speed = 4.5;
    g.path = [[from[0] + dx * 0.4, from[1] + 2], [inK.x + dx, inK.z]];
    g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 30; q.aggro = 20; };
    G.groups.push(g);
  });
  try { sfx('horagai', 0.6); } catch (e) { /* 音が無くても進む */ }
  rt.say('使番', '先手に損害！　前田殿・佐々殿・不破殿の手が参ります！', 4);
  rt.after(5, () => { if (!F.ending) rt.say('前田利家', '先手に代わる！　観音丸を押さえ、尾根伝いに木ノ芽峠城へ！', 3.8); });
  return G;
}

// 観音丸が落ちたら、三つの手は尾根道を木ノ芽峠城の木戸へ（着いたら木戸を打ち破りに掛かる）
export function onKannonFell(rt, ctx) {
  const F = rt.flags;
  const G = F.echGoryu || start(rt, ctx);
  if (G.up) return;
  G.up = true;
  G.groups.forEach((g) => {
    if (!g.count || g.routed) return;
    g.directOrders = true;   // 並べて上げる二陣（滝川・蜂屋）も、自分の将の下知で尾根道を歩く（上の start の訳）
    g.order = 'path'; g.formation = 'column'; g.colW = 2; g.pathIdx = 1; g.dest = null; g.speed = 4.5; g.roadColumn = true; g.followColumnRoad = true;
    const c = g.center();
    g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0;
    // 郭の北口を通り、後列も九十九折りの道の芯をたどる。
    g.path = [[c.x, c.z], [0, G.ctx.kannonIn.z], ...G.route.map(([x, z]) => [x, z])];
    g.onArrive = (q) => { q.order = 'assault'; q.assault = () => { const s = G.ctx.gate(); return s && s.alive ? s : null; }; q.seekRange = 40; q.aggro = 20; };
  });
  rt.say('佐々成政', '観音丸は押さえた。尾根を登り、木ノ芽峠城へ続け！', 3.6);
  // 二十二秒後の座標の書き替えは行わず、本人と組の者も尾根道を歩く。
}

// 毎コマ。木戸が開いたら手を郭の中の斬り合いへ回す
export function tick(rt, dt) {
  const F = rt.flags, G = F.echGoryu;
  if (!G || !G.up) return;
  // 11/18 クラウド kinome 持ち主：木戸が開いた後（done）も、郭の口へ向かう道で前田の手が (-23,-440) に八人重なって止まった（act bot 356・386秒・段 hon）。開いた後も置き直しを続ける
  unstickHands(rt, G);
  staleHands(rt, G, dt);
  if (G.done) { idleHands(rt, G); return; }
  const s = G.ctx.gate();
  // 道の途中を高さ（南北の座標）だけで選び直すと、折れ角を飛ばして
  // 山肌へ直進する。歩いている列の道順と通った角を保つ。
  if (s && s.alive) return;
  G.done = true;
  for (const g of G.groups) toCourt(rt, g, F.SZ.byId.kinome_sou);
  rt.say('不破光治', '木戸が開いた！　郭の中へ押し入れ！', 3);
}

// 11/18 18:20 クラウド echizen 持ち主（act bot 1810 の 371秒・1814 の 286秒：不破光治の手・前田利家の手 九〜十三人が観音丸の北口の内 (-20,-445) で path のまま百秒余り重なる）：
//   位置の記録で、場面替えで峠道の上 (z−250) へ運ばれた後も、手の道が初めの「観音丸の郭の中 (-21,-510)」のままで、二百m 坂を引き返し、
//   北口の内の塀で道の終わりに着けず止まっていた（道の終わりで path のままなので idleHands も toCourt も効かない）。
//   道の終わりが手の真ん中より三十m 後ろ（南）か、道を歩き終えて着かないまま三秒たてば、木戸が開く前は木戸へ・開いた後は今の郭へ引き直す
function staleHands(rt, G, dt) {
  const F = rt.flags;
  if (F.echAdv) return;   // 殿の段は b_echizen.js の echizenAdvance が回す
  const courts = ['kinome_sou', 'kinome_fuku', 'kinome_hon'].map((id) => F.SZ?.byId?.[id]).filter((q) => q?.pos);
  for (const g of G.groups) {
    if (!g.count || g.routed || g.order !== 'path' || !g.path) { g._echBackT = 0; continue; }
    const c = g.center(), last = g.path[g.path.length - 1];
    const back = last && last[1] < c.z - 30 && g.path !== g._echNewPath;   // 自分で引き直した道（郭が後ろの時）は戻りに数えない
    if (!back && g.path[g.pathIdx]) { g._echBackT = 0; continue; }
    if ((g._echBackT = (g._echBackT || 0) + dt) < 3) continue;
    g._echBackT = 0; g.echCourt = null;
    if (G.done) {
      const z = courts.find((q) => q.owner !== 'friend') || courts[courts.length - 1];
      if (z) { toCourt(rt, g, z); g._echNewPath = g.path; }
      continue;
    }
    g.anchor.x = c.x; g.anchor.z = c.z; g._fitAt = 0; g.pathIdx = 0; g.dest = null;
    g.path = g._echNewPath = [[c.x, c.z], ...G.route.filter(([, z]) => z > c.z + 2)];
    g.onArrive = (q) => { q.order = 'assault'; q.assault = () => { const s = G.ctx.gate(); return s && s.alive ? s : null; }; q.seekRange = 40; q.aggro = 20; };
  }
}

// 後で上がる柴田らの手（b_echizen.js の echizenAdvance）と重ねない
export const NAMES = HANDS.map((h) => h[0]);

// 11/17 クラウド echizen 持ち主（act bot 261秒：佐々成政の手 8人が観音丸の北口の脇 (-15,-440) で道の途中のまま重なって止まり、
//   木戸に二つの手しか着かず、本人が木戸前で九百秒余り詰まって時切れ）。
//   道を歩く手が十秒で二歩も進まず、本人から七十m より遠い（見えない）時だけ、道の次の点へ列で置き直す（飛びに数えない一度きりの置き直し）
// 11/28 20:45 クラウド 越前の持ち主（K582 act bot --mobile 2028-2 の★ 199秒 fuku：不破光治の手が (1,-32)→(3,-145)。位置の跡＝この置き直しで塀をよじ登る途中（siege_ladder.js u.climb）の者を
//   木戸の内へ移した次のコマに、登りの続きが塀の上 (z -145) へ戻していた）：登る途中の者は置き直さない
function unstickHands(rt, G) {
  const me = rt.player?.u?.pos, W = rt.world;
  for (const g of G.groups) {
    // 12/05 20:50 道を歩き終えて着いた事にならないまま path で立つ手（act bot 2036 の 176秒 蜂屋頼隆の手 (1,-147)）も下の止まりの見張りに入れる
    // 12/26 20:35 UTC クラウド 越前の一時間の持ち主（act bot --mobile 2013 の 151秒：不破光治の手 七人が木戸 (2,-147) で path のまま道（g.path）が無く「行き先無し」で二十秒）：
    //   道の無い path の手も着いた事にならない手と同じ見張りに入れ、六秒動かなければ木戸を打つかその場の敵へ掛かる（?k1226egn=0 で前）
    const noWay = g.order === 'path' && !g.path && !/ecgate=old/.test(globalThis.location?.search || '') && !/[?&]k1226egn=0\b/.test(globalThis.location?.search || '');
    const ended = noWay || g.order === 'path' && g.path && !g.path[g.pathIdx] && !/ecgate=old/.test(globalThis.location?.search || '');
    if (!g.count || g.routed || g.order !== 'path' || (!g.path?.[g.pathIdx] && !ended)) { g._echStuck = null; continue; }
    const c = g.center();
    // 11/18 08:35 クラウド echizen 持ち主（act bot 259秒 kinome：不破光治の手の足軽一人が観音丸の北口 (-14,-440) で行き先のあるまま二十秒止まる。
    //   組の真ん中は動くので組の置き直しが効かない）：一人で十五秒動かず、組の真ん中から八m より離れ、本人から七十m より遠い者は組の真ん中へ寄せる
    if (me) for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.woundOut || u.isPlayer || u.downed || u.climb) continue;
      const q = u._echSt;
      if (!q || Math.hypot(u.pos.x - q.x, u.pos.z - q.z) > 2) { u._echSt = { x: u.pos.x, z: u.pos.z, t: rt.t }; continue; }
      if (rt.t - q.t < 15 || Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 8 || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 70 || W?.walkable?.(c.x, c.z) === false) continue;
      u.pos.x = c.x + (Math.random() - 0.5) * 2; u.pos.z = c.z + (Math.random() - 0.5) * 2; u.pos.y = W.heightAt(u.pos.x, u.pos.z);
      u.vel && (u.vel.x = u.vel.z = 0); u.moveTo = null; u.target = null; u.aiT = 0; u.warpedOnce = true;
      u.mesh?.position.copy(u.pos); u._echSt = null;
    }
    const S = g._echStuck;
    if (!S || Math.hypot(c.x - S.x, c.z - S.z) > 2) { g._echStuck = { x: c.x, z: c.z, t: rt.t }; continue; }
    // 11/19 03:40 クラウド echizen 持ち主（act bot 0329 の 186秒：前田利家の手 五人が木ノ芽峠城の木戸の内 (0,-143) で path のまま塀に塞がれ二十秒立つ。
    //   本人が七十m 内にいると下の置き直しが効かない）：本人の目の前では跳ばさず、十秒動かなければ道の次の点を一つ飛ばし（終わりなら着いた事に）て向け直す
    // 12/12 23:20 クラウド 越前の持ち主（act bot --mobile 2302 の 171秒：前田利家の手 五人が木戸の口 (1,-146) で path のまま塀に塞がれ二十秒＝
    //   飛ばし十秒＋捨てる十秒で、見張りの二十秒に間に合わない）：本人の目の前では六秒ずつ（合わせて十二秒）で道を飛ばし・捨てる（?k1212egw=0 で前）
    const nearT = /k1212egw=0/.test(globalThis.location?.search || '') ? 10 : 6;
    if (rt.t - S.t >= nearT && me && Math.hypot(c.x - me.x, c.z - me.z) < 70) {
      // 12/05 20:40 クラウド 越前の持ち主（act bot 2022 の 166秒：前田利家の手 六人が木ノ芽峠城の木戸の口 (1,-147) で path のまま塀に塞がれ二十秒・
      //   道の点を一つ飛ばしても次の点も塀の向こうで動けなかった）：飛ばしても十秒動かなければ道を捨て、木戸が立つ間は木戸を打ち、開いた後はその場の敵へ掛かる
      //   （?ecgate=old で前）
      if ((S.bumped || noWay) && !/ecgate=old/.test(globalThis.location?.search || '')) {
        const s = G.ctx.gate?.();
        g.path = null; g.onArrive = null; g.echCourt = null; g.dest = null; g.focus = null;
        if (s && s.alive) { g.order = 'assault'; g.assault = () => { const t = G.ctx.gate(); return t && t.alive ? t : null; }; }
        else { g.order = 'attack'; g.assault = null; }
        g.seekRange = 40; g.aggro = Math.max(g.aggro || 0, 20); g._echStuck = null; continue;
      }
      if (g.pathIdx < g.path.length - 1) g.pathIdx++;
      else if (g.onArrive) { const f = g.onArrive; g.onArrive = null; g.path = null; f(g); }
      g._echStuck = { x: c.x, z: c.z, t: rt.t, bumped: true }; continue;
    }
    if (rt.t - S.t < 10 || !me || Math.hypot(c.x - me.x, c.z - me.z) < 70 || ended) continue;
    const [nx, nz] = g.path[g.pathIdx];
    if (W?.walkable?.(nx, nz) === false) continue;
    let i = 0;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.woundOut || u.isPlayer || u.climb) continue;   // 塀をよじ登る途中の者は移さない（次のコマに登りの続きが塀へ戻し「一息で飛んだ」）
      const x = nx + ((i % 2) ? 1 : -1) * 0.9, z = nz - Math.floor(i / 2) * 1.4; i++;
      u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z);
      u.vel && (u.vel.x = u.vel.z = 0); u.moveTo = null; u.target = null; u.aiT = 0; u.warpedOnce = true;
      u.mesh?.position.copy(u.pos);
    }
    g.anchor.x = nx; g.anchor.z = nz; g._fitAt = 0;
    if (g.pathIdx < g.path.length - 1) g.pathIdx++;
    g._echStuck = { x: nx, z: nz, t: rt.t };
  }
}

// 11/18 クラウド kinome 持ち主（act bot r2 の 0127：副郭の段に前田の手 十三人が観音丸の北 (-19,-439) で attack のまま二十秒以上一点に重なり、
//   本人から四百m 余り後ろに置き去り）。木戸が開いた後、斬る相手が三十m 内にいない attack の手が二十秒動かず、本人から七十m より遠い時は、
//   まだ味方の物でない一番手前の郭へ本道を通って向かい直す
function idleHands(rt, G) {
  const F = rt.flags, me = rt.player?.u?.pos;
  if (!me || F.echAdv) return;   // 殿の段は b_echizen.js の echizenAdvance が峠道の殿へ回す
  const courts = ['kinome_sou', 'kinome_fuku', 'kinome_hon'].map((id) => F.SZ?.byId?.[id]).filter((q) => q?.pos);
  // 11/18 03:20 クラウド echizen 持ち主（連絡帳 02:58・act bot 557秒 段 hon：前田の手 8人が (-22,-443) で attack・行き先70m のまま重なる）：
  //   本道の郭が皆 味方の物になると何もせず、観音丸の北口に置き去りだった。その時は残敵のいる郭、無ければ本人に一番近い郭へ上げる
  const z = courts.find((q) => q.owner !== 'friend') || courts.find((q) => q.enemies > 0) ||
    courts.slice().sort((a, b) => Math.hypot(a.pos.x - me.x, a.pos.z - me.z) - Math.hypot(b.pos.x - me.x, b.pos.z - me.z))[0];
  if (!z) return;
  for (const g of G.groups) {
    if (!g.count || g.routed) continue;
    // 向け直し（toCourt）を挟んでも数え直さない長い止まりの時計（三m 動けば数え直す）
    const c = g.center();
    let L = g._echLong;
    if (!L || Math.hypot(c.x - L.x, c.z - L.z) > 3) L = g._echLong = { x: c.x, z: c.z, t: rt.t };
    // 11/18 03:50 クラウド echizen 持ち主（act bot 426秒 hon：idleHands の向け直しの後も前田の手 8人が観音丸の北口 (-20,-445) で attack のまま重なる）：
    //   六十秒動かず本人から百二十m より遠い（見えない）時は、向かう郭の中へ列で置き直す（unstickHands と同じ一度きりの置き直し）
    if (rt.t - L.t >= 60 && Math.hypot(c.x - me.x, c.z - me.z) > 120 && Math.hypot(c.x - z.pos.x, c.z - z.pos.z) > 25) {
      const W = rt.world; let i = 0;
      if (W?.walkable?.(z.pos.x, z.pos.z) !== false) {
        for (const u of g.units) {
          if (!u.alive || u.gone || u.fleeing || u.woundOut || u.isPlayer || u.climb) continue;   // 塀をよじ登る途中の者は移さない（次のコマに登りの続きが塀へ戻し「一息で飛んだ」）
          const x = z.pos.x + ((i % 2) ? 1 : -1) * 0.9, zz = z.pos.z - Math.floor(i / 2) * 1.4; i++;
          u.pos.x = x; u.pos.z = zz; u.pos.y = W.heightAt(x, zz);
          u.vel && (u.vel.x = u.vel.z = 0); u.moveTo = null; u.target = null; u.aiT = 0; u.warpedOnce = true;
          u.mesh?.position.copy(u.pos);
        }
        g.anchor.x = z.pos.x; g.anchor.z = z.pos.z; g._fitAt = 0; g.order = 'attack'; g.echCourt = z.id;
        g._echIdle = null; g._echLong = null; continue;
      }
    }
    if (g.order !== 'attack') { g._echIdle = null; continue; }
    const S = g._echIdle || (g._echIdle = { x: c.x, z: c.z, t: rt.t });
    if (!S || Math.hypot(c.x - S.x, c.z - S.z) > 2) { g._echIdle = { x: c.x, z: c.z, t: rt.t }; continue; }
    // 11/18 夜50-05（act bot 426秒 hon：蜂屋頼隆の手 8人が木ノ芽峠城の木戸の内 (-19,-140) で attack・行き先18m のまま二十秒重なる）：
    //   届かない敵（塀・櫓の上）を追って一点に寄ると、二十秒・四十五秒の待ちの間に重なりが出来た。十二秒動かず、間合いの内（六m）で斬り合っていなければ向け直す
    if (rt.t - S.t < 12 || Math.hypot(c.x - me.x, c.z - me.z) < 70) continue;
    // 11/18 02:20 クラウド echizen 持ち主（act bot 381秒：前田の手 8人が (-23,-442) で attack のまま百五十秒余り一点に重なる）：
    //   三十m 内に届かない敵（塀の上・切岸の上）が残ると、ずっと待っていた。四十五秒動かなければ、近くに敵がいても向け直す
    const near = 6;   // 間合いの内（六m）で斬り合っている時だけ待つ
    if (rt.army.units.some((u) => u.alive && u.team === 1 && !u.fleeing && !u.downed && !u.woundOut && !u.isStruct && Math.abs((u.pos.y ?? 0) - (g.units.find((q) => q.alive)?.pos.y ?? 0)) < 2.5 && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < near)) continue;   // 11/18 夜50-05（act bot 361秒 fuku：前田の手12人が観音丸の北口 (-19,-443) で重なる）：倒れて動けない敵・塀や切岸の上の敵は斬り合いに数えない
    if (Math.hypot(c.x - z.pos.x, c.z - z.pos.z) < 25) { g._echIdle = null; continue; }   // もう着いている郭へは向け直さない
    g._echIdle = null; g.echCourt = null;
    toCourt(rt, g, z);
  }
}
