// ======================================================================
// 夏の陣の前哨戦（樫井・道明寺・八尾若江）で使う小さな決まり（kaito 11/8 樫井を遊んだ声）
//   guard ：家臣（手勢・自分の組）が主君を守る。斬りかかる敵がいれば、その敵へ皆で掛かる
//   wake  ：棒立ちの兵をなくす。持ち場で構えたままの味方の隊も、敵が十四歩まで寄れば槍を合わせる
//   volley：味方の鉄砲が撃つのが見えるように、寄せる敵へ揃えて放つ（音と煙。敵の気を少し落とす）
// 入れ方：各戦の update から tick(rt, dt, opt) を呼ぶ。opt.guards()・opt.keepHold(g)・opt.guns() で戦ごとに絞る。
// ======================================================================
// 退く下知は護衛や揃い撃ちより優先する。道明寺側の追従が守っても、その前の護衛で攻撃に戻していた。
const ok = (g) => g && g.count > 0 && !g.routed && g.order !== 'retreat' && g.order !== 'flee';
const active = (u) => u.alive && !u.fleeing && !u.gone && !u.woundOut &&
  !u.rearWound && !u.downed && !u.noTarget;
const shootable = (u) => active(u) && !u.isStruct;
// 12/25 ③の九：兵に u.weapon は無く（種類は u.type）、味方の鉄砲の揃い撃ちが一度も出なかった。?k1225tg=0 で前
const K1225TG = !/[?&]k1225tg=0\b/.test(globalThis.location?.search || '');

export function tick(rt, dt, opt = {}) {
  const F = rt.flags, K = F._kerai || (F._kerai = { gT: 0, wT: 0, vT: 4 });
  const P = rt.player && rt.player.u;
  if (!P || !P.alive || rt.over || F.ending) return;
  // 家臣が主君を守る（半秒ごと）
  if ((K.gT -= dt) <= 0) {
    K.gT = 0.5;
    // 止めだけ主人公に任せる団右衛門には、味方も手傷を負わせられる。
    // 控えの将は除いたまま、斬り込んだ将からも家臣が主君を守る。
    const threat = rt.army.nearestEnemy(P, 8, (o) => !o.fleeing && !o.noTarget && !o.isStruct && (!o.invuln || o.allyOk));
    const gs = [...(opt.guards ? opt.guards(rt) : []), ...(rt.squadGroups || [])].filter(ok);
    for (const g of gs) {
      if (threat) {
        const c = g.center();
        if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 22) continue;   // 遠くの組は呼び戻さない（戦の流れを壊さない）
        g.calm = false; g.order = 'attack'; g.focus = threat; g.seekRange = Math.max(g.seekRange || 0, 12);
        g.anchor = { x: P.pos.x, z: P.pos.z };
      } else if (g.focus && (!g.focus.alive || g.focus.fleeing)) g.focus = null;
    }
  }
  // 棒立ちをなくす（一秒半ごと）。わざと構えさせている隊（keepHold）は除く
  if ((K.wT -= dt) <= 0) {
    K.wT = 1.5;
    for (const g of rt.army.groups) {
      if (g.team !== 0 || !ok(g) || g.order !== 'hold' || g.isPlayerSquad || (opt.keepHold && opt.keepHold(g))) continue;
      const c = g.center(), foe = rt.army.nearestEnemy({ pos: c, team: 0, id: -1 }, 14, (o) => !o.fleeing && !o.noTarget && !o.isStruct);
      if (!foe) continue;
      g.calm = false; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 18); g.aggro = Math.max(g.aggro || 0, 14);
    }
  }
  // 味方の鉄砲の揃い撃ち（八秒に一度まで）
  if (opt.guns && (K.vT -= dt) <= 0) {
    K.vT = 1;
    for (const g of opt.guns(rt).filter(ok)) {
      if ((g._vNext || 0) > rt.t) continue;
      // 槍兵だけが残った列や後送された鉄砲兵から、架空の斉射を出さない。
      let gunner = null, foe = null;
      for (const u of g.units) {
        if (!active(u) || (K1225TG ? u.type : u.weapon) !== 'gun' || u.sidearm || u.mounted || (u.gunAmmo ?? 20) <= 0) continue;
        const target = rt.army.nearestEnemy(u, 42, shootable);
        if (!target || Math.hypot(target.pos.x - u.pos.x, target.pos.z - u.pos.z) < 6) continue;
        if (rt.army.coverBetween(u.pos, target.pos, u.team) <= 0 || rt.army.shotBlocked(u, target.pos)) continue;
        gunner = u; foe = target; break;
      }
      if (!gunner) continue;
      g._vNext = rt.t + 8 + Math.random() * 3;
      rt.army.play('volley', gunner.pos, 1.1);
      const fg = foe.group;
      if (fg && !fg.noRout) fg.morale = Math.max(0, (fg.morale ?? 100) - 4);
    }
  }
}
