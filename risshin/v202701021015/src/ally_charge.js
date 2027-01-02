// 一緒に突っ込む（kaito 11/3 AP5・13・16・全戦共通。battle.js が毎コマ呼ぶ）
//   本人が敵へ寄った（敵が 16m の内）ら、自分の組と、本人の 45m の内で控えている味方の備が「かかれ」で一緒に駆け込む。
//   向こうの 45m の内で構えて待つ敵の備も迎えに出て、大勢どうしが一気にぶつかる（小勢対小勢・一対一にしない）。
//   兵は足さず、消さない。筋書きで動く隊・持ち場を守る隊・伏兵・大将の隊・鉄砲と弓の隊は動かさない。def.noAllyCharge で止める。
//   12 秒敵がいなければ、自分の組と手勢・村の兵（kind tegei）だけ「ついて来い」へ戻す（ほかの備は大将の頭 ai.js に任せる）。
const NEAR = 45;
const K1860SQ = !/[?&]k1860sq=0(&|$)/.test(globalThis.location?.search || '');

// 12/05 クラウド 本能寺の持ち主（act bot 1039-3 ★：建物の中の守り interiorHold の供が、本人の斬り合いに合わせて塀越しの門へ突っ込み二十秒立った）：
//   櫓・建物の中の守りは all_out・ai.js の起こしと同じく、ここでも一緒に突っ込ませない
//   noCharge：戦わない荷運びの隊（墨俣の人足・b_sunomata.js ?ninC=0 で前）
const free = (rt, g) => g.count > 0 && !g.routed && !g.civ && !g.hidden && !g.ambush && !g.stay && !g.guard && !g.guardOn && !g.reserve &&
  !g.noAI && !g.interiorHold && !g.siegeAI && !g._massOwn && !g.noCharge && !g.dispatch && !g.isGun && !g.garrison && !(g.focus && g.focus.alive) &&
  !g.units.some((u) => u.alive && (u.isTaisho || u.isLord || u.oTaisho)) && (g.order === 'hold' || g.order === 'follow');

export function allyChargeTick(rt, dt) {
  const def = rt.def, A = rt.army, P = rt.player?.u;
  if (!A || !P || !P.alive || rt.over || rt.aftermath || def.noAllyCharge || def.dojo || def.town) return;
  if ((rt._acT = (rt._acT || 0) - dt) > 0) return;
  rt._acT = 0.5;
  // 12/30 K1860（Y22「組が 40m 以上離れて残る」）：自動で出た攻め（下の一緒に突っ込む・player_hurt.js の救援。印 g._selfAtk）の本人の組は、
  //   本人から 40m 離れたら「ついて来い」へ戻す。本人の号令（待て・狙え）は触らない。?k1860sq=0 で前
  if (K1860SQ && def.squadLeash) for (const g of A.groups) {
    if (!g.isPlayerSquad || !g._selfAtk) continue;
    if (g.order !== 'attack') { g._selfAtk = false; continue; }
    const c = g.center(); if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 40) { g.order = 'follow'; g.focus = null; g._selfAtk = false; g._apCharge = false; }
  }
  const foe = A.nearestEnemy(P, 16, (o) => !o.fleeing && !o.isStruct && !o.civ && !o.noTarget && !o.downed);
  if (foe) rt._acFight = rt.t;
  if (rt._acFight == null) return;
  if (rt.t - rt._acFight > 12) {
    for (const g of A.groups) if (g._apCharge) { g._apCharge = false; if ((g.isPlayerSquad || g.kind === 'tegei') && g.order === 'attack') g.order = 'follow'; }
    rt._acFight = null;
    return;
  }
  if (!foe) return;
  for (const g of A.groups) {
    if (g._apCharge) continue;
    const mine = g.team === P.team;
    if (g.isPlayerSquad) {
      if (!g.count || g.routed || g.pending || (g.order !== 'follow' && g.order !== 'hold')) continue;
      // 11/17 クラウド kaito2（配下の振る舞い）：本人が「待て」と命じた組は、一緒に突っ込ませない（数えでは「待て」の4秒後にここで『かかれ』に替わっていた）
      if (g.order === 'hold' && g._heldByCmd != null) continue;
    } else if (!free(rt, g)) continue;
    const c = g.center(), ref = mine ? P.pos : foe.pos;
    if (Math.hypot(c.x - ref.x, c.z - ref.z) > NEAR) continue;
    // 12/05 クラウド 本能寺の持ち主（act bot 1539：『馬廻と中間』が本人の斬り合いに呼ばれ、塀の向こう (-41,82) で attack のまま百秒立った）：
    //   本人との間に塀・建物の壁を挟む味方の備は呼ばない（持ち場で戦わせる。sideGuard の skipGroup と同じ見方・全戦共通）
    if (mine && !g.isPlayerSquad && A.wallBetween && A.wallBetween(c, -1, P.pos)) continue;
    // 弓・鉄砲だけの備は撃ち続ける
    if (!g.units.some((u) => u.alive && (u.sidearm || u.type !== 'gun' && u.type !== 'bow'))) continue;
    g._apCharge = true;
    g.order = 'attack';
    if (g.isPlayerSquad) g._selfAtk = true;
    g.seekRange = Math.max(g.seekRange || 0, 30);
    for (const u of g.units) if (u.alive && !u.fleeing) u.aiT = Math.min(u.aiT ?? 0, 0.1 + Math.random() * 0.4);
  }
}
