// K1843（kaito 12/29「自分で自ら攻撃することもできるようにしたい」）：大名の城攻めの、戦の中の決まり。
//   軍配の先が門か城の内なら、その隊は門攻めへ。本人が門の前へ出ても先手は続く。どちらも無ければ誰も門へ行かない。?k1843=0 で前
export const K1843 = globalThis.__k71off ? globalThis.__k71off('k1843') : !/[?&]k1843=0(&|$)/.test(globalThis.location?.search || '');

// 家臣の参陣（?k1843sj=0 で前）：領地を持つ家臣が自分の手勢を連れて来る。後詰の一組の代わりなので、兵の総数は増えない
export const SANJIN = K1843 && !/[?&]k1843sj=0(&|$)/.test(globalThis.location?.search || '');

const GUARD = { drop: 4, gun: 2.6, shot: 0.35, bleed: 0.0004, hp: 2.6 };
const GATE_SEC = { 2: 260, 3: 155 };   // 丸太で門一つを破るまでの秒（門の数ごと）。戦の全部で 12〜18 分になるように
// 戦の手綱。P＝城の形、route＝門の道、goalPt＝本丸の目当て
export function daimyoCommand(rt, P, route, goalPt) {
  const F = rt.flags, N = P.N;
  const K = { go: 0, by: '', orders: 0, sorties: 0, nextSortie: 0, t: 0, after: [] };
  F.k43 = K;
  const tough = new WeakSet();   // 体力を増した兵
  const can = (v) => v.alive && !v.fleeing && !v.downed && !v.woundOut && !v.rearWound && !v.dragging, carry = (v) => can(v) && !v.stdHeld && v.type !== 'busho' && (v.sidearm || v.type !== 'bow' && v.type !== 'gun');
  // 丸太を担げる者の数。深手の者のほか、門へ行かない者（旗持ちは将のそばへ戻る・弓と鉄砲はその場で撃つ・将は隊の後ろ）も数えない。数えると残り三人のまま次の組へ渡らず日暮れになった
  const able = (g) => { let n = 0; for (const v of g.units) if (carry(v)) n++; return n; };
  const lead = () => P.gates.find((g) => g.st.alive);
  // 許された曲輪（K.go）までの道。先は下知か本人の先駆けを待つ
  K.path = (u) => {
    const go = Math.min(N, K.go);
    if (go > 0) {
      const c = go >= N ? goalPt() : P.regs[go].c || P.gates[go - 1].inP, q = { x: c.x, z: c.z }, t = route(P, u.pos, go, q);
      if (t.isStruct || t === q) return t;
      // 通り道の点：army_think.js が一人ずつ番号の順に丸く散らす（番号の大きい者は 4m 外れ、門の筋に入れず門の手前で立ち尽くした）。その分を引いて筋に乗せる
      const m = Math.max(0, u.slot || 0) + 1, a = m * 2.39996, r = 0.88 * Math.sqrt(m);
      return { x: t.x - Math.sin(a) * r, z: t.z - Math.cos(a) * r };
    }
    return { x: u.pos.x, z: u.pos.z };
  };
  // 丸太の組は門だけを見る（真田丸・諏訪原・根来と同じ gateOnly）。印が無いと、塀の内の敵（14〜25m 先）を的に取った担ぎ手が塀の外で足を止め、
  //   三人だけ残って次の組へも渡らず、柏原城で十回に一回ほど日暮れになった（丸太が門に着かない時 744 秒）
  K.ramPath = (u) => {
    const go = Math.min(N, K.go);
    if (go <= 0) return { x: u.pos.x, z: u.pos.z };
    const c = go >= N ? goalPt() : P.regs[go].c || P.gates[go - 1].inP;
    return route(P, u.pos, go, { x: c.x, z: c.z });
  };
  K.ramPath.gateOnly = true;
  K.pathOf = (g) => (g === F.ram ? K.ramPath : K.path);
  const troops = () => [...F.vans, ...K.after, ...new Set(F.rams)].filter((g) => g.count && !g.routed);
  const send = (g) => { g.assault = K.pathOf(g); g.order = 'assault'; g.dest = null; g.onArrive = null; g.seekRange = 12; g.aggro = 7; };
  K.send = send;
  const open = (by) => { const g = lead(), to = g ? g.i + 1 : N; if (to > K.go) { K.go = to; K.by = by; } };
  K.tick = (dt) => {
    if ((K.t -= dt) > 0) return;
    K.t = 0.4;
    // 参陣：始めから陣の奥の道に居て、法螺が鳴ったら歩いて来る。着いたら先手に加わる（途中で軍配を受けたら、そこから加わる）
    const S = K.san;
    if (S && !S.in && F.step >= 1 && S.g.count) {
      const c = S.g.center();
      if (S.g.lordPend || Math.hypot(c.x - S.to.x, c.z - S.to.z) < 9) {
        S.in = true; S.t = rt.t; F.vans.push(S.g);
        S.g.formation = 'line'; S.g.width = 7;
        if (!S.g.lordPend) { S.g.order = 'hold'; S.g.dest = null; S.g.anchor = { x: S.to.x, z: S.to.z }; }
        rt.say(S.name, `殿！　${S.name}、手勢を率いて参陣つかまつった！`, 3.5);
        rt.army.play('shout', c, 1.2);
      } else if (S.g.order !== 'move' || S.g.dest !== S.to) { S.g.order = 'move'; S.g.dest = S.to; S.g.speed = 2.6; S.g.onArrive = null; }
    }
    // 塀の素登り（army_move.js の、押し当たった兵が勝手によじ登る仕組み）は止める：開戦 20 秒から自分の組が三人四人と塀を越え、門の内で一人ずつ討たれていた
    for (const s of rt.army.structs) if (s.team === 1 && !s.noClimb) s.noClimb = true;
    // 門破りの組が尽きたら、始めから陣にいる後詰が丸太を引き継ぐ
    if (F.step >= 1 && (able(F.ram) < 3 || F.ram.routed || K.idle > 30)) {   // K.idle：担ぎ手は残っているのに門へ誰も着けない秒
      const n0 = K.idle > 30 ? 2 : able(F.ram), fit = (x) => able(x) > n0 && !x.routed && x !== F.ram;
      const g = [...K.after, ...F.vans].filter(fit).sort((x, y) => (x === K.san?.g) - (y === K.san?.g) || able(y) - able(x))[0];   // 後詰が尽きれば先手の組、最後に家臣の手が担ぐ
      K.alone = !g; K.idle = 0;   // 渡す組がもう無い：下の「本人の組が打つ」へ（残った三人が門の手前で止まったまま日暮れになった）
      if (g) { for (const L of [K.after, F.vans]) if (L.includes(g)) L.splice(L.indexOf(g), 1); if (g !== K.san?.g) g.name = '門破りの組'; g.formation = 'column'; F.ram = g; F.rams.push(g); if (F.step >= 2 && K.go) send(g); else if (rt.k43fill) rt.k43fill(g); }
    }
    // 塀の上からの石と矢・鉄砲の傷を割る（siege_feel.js の dropGuard・高遠と同じ手）。割らないと一分で自分の組が皆倒れた。殿の目の前なので備は崩れて逃げない（先手 27 人のうち 16 人が逃げて消えていた）
    for (const g of rt.army.groups) if (g.team === 0 && !g.k43g) { g.k43g = true; g.dropGuard = GUARD.drop; g.gunGuard = GUARD.gun; if (!g.isPlayerSquad) { g.stay = true; g.noRout = true; } }
    for (const g of F.shooters) if (!g.k43g) { g.k43g = true; g.dmgMult = (g.dmgMult ?? 1) * GUARD.shot; }   // 塀と櫓の射手：石・矢とも弱める
   
    // 味方の踏ん張り：石は当たるたびに決まった傷が入り、割るだけでは二分で六割が倒れた（芥川山城 107→34）。門を三つ抜く長さに合わせて体力を増し、浅手の血を止める
    for (const u of rt.army.units) if (u.team === 0 && u.alive && !u.isPlayer && !u.isStruct) {
      if (!tough.has(u)) { tough.add(u); u.maxHp *= GUARD.hp; u.hp *= GUARD.hp; }
      if (u.wounds && u.wounds.bleed > GUARD.bleed) u.wounds.bleed = GUARD.bleed;
    }
    // 軍配の下知（gunbai.js が付ける lordPend・lordDest）が届いたら、行き先で門攻めか、その場の下知かを分ける
    for (const g of troops()) {
      const pd = g.lordPend;
      if (pd) { g.k43pend = pd; continue; }
      if (!g.k43pend) continue;
      const id = g.k43pend.ord, d = id === 'move' ? g.lordDest : id === 'attack' ? g.anchor : null, gate = lead();
      g.k43pend = null; K.orders++;
      const toward = F.step >= 2 && d && (P.regionOf(d.x, d.z) > 0 || gate && Math.hypot(d.x - gate.c.x, d.z - gate.c.z) < 14);
      g.k43held = id === 'form' ? g.k43held : !toward;
      if (toward) { open('軍配'); send(g); }
    }
    if (F.step < 2) return;
    // 本人が門の前へ出たら、先手と門破りの組が続く（軍配で止めた隊は止まったまま）
    const g = lead(), u = rt.player.u;
    if (g && u.alive && K.go < g.i + 1 && Math.hypot(u.pos.x - g.c.x, u.pos.z - g.c.z) < 17 && P.regionOf(u.pos.x, u.pos.z) === g.i) open('先駆け');
    // 門攻めに出た隊が、近くの斬り合いに呼ばれた後は、また門へ戻す
    if (K.go) for (const v of [...F.vans, F.ram]) if (v.count && !v.routed && !v.k43held && v.order !== 'assault' && (v === F.ram || !(F.sallyG && F.sallyG.count && !F.sallyG.routed))) send(v);
    if (!g) open('門');
    // 丸太：門破りの組が門に取り付いている間、一定の間で打つ（城ごとに 70 秒〜12 分とばらついていた）
    if (g && K.go > g.i) {
      const near = (v) => can(v) && Math.hypot(v.pos.x - g.c.x, v.pos.z - g.c.z) < 7;
      let at = F.rams.flatMap((r) => r.units.filter(near)), pace = 1;   // 前の組の残りも、門に居れば打つ
      if (!at.length && (able(F.ram) < 3 || K.alone)) { at = rt.squad.filter((v) => can(v) && Math.hypot(v.pos.x - g.c.x, v.pos.z - g.c.z) < 12); pace = 0.9; }   // 担ぐ者が尽きたら、本人が門の前へ連れて来た組が打つ
      K.at = at.length;
      K.idle = at.length || F.ram.k43held ? 0 : (K.idle || 0) + 0.4;
      if (at.length && (K.hit = (K.hit || 0) - 0.4) <= 0) { K.hit = 2.4; rt.army.damage(g.st, g.st.maxHp * pace * 2.4 / (globalThis.__k43sec || GATE_SEC[N] || 150), at[0], { kind: 'blunt', k43ram: true }); }
    }
    // 先手が減ったら、陣の後詰が前へ出る
    if (K.go && F.vans.reduce((a, v) => a + (v.routed ? 0 : v.count), 0) < 24) {
      const q = K.after.find((x) => x.count && !x.routed && x.order === 'hold');
      if (q) { K.after.splice(K.after.indexOf(q), 1); F.vans.push(q); send(q); }
    }
  };
  K.dbg = () => ({ go: K.go, by: K.by, ord: K.orders, sortie: K.sorties, sal: F.sallyG?.count ? [F.sallyG.count, ...(() => { const L = F.sallyG.units.filter((u) => u.alive); return [Math.round(L.reduce((a, u) => a + u.pos.x, 0) / L.length), Math.round(L.reduce((a, u) => a + u.pos.z, 0) / L.length)]; })(), F.sallyG.order] : 0, ram: F.ram.count, at: K.at, rp: F.ram.order + ' ' + F.ram.units.filter((v) => v.alive).slice(0, 4).map((v) => [Math.round(v.pos.x), Math.round(v.pos.z), P.regionOf(v.pos.x, v.pos.z)].join(',')).join(' '), after: K.after.length });
  return K;
}
