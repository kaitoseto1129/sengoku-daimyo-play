// 12/11 クラウド（kaito_play_1211 の30・31「味方は大将ばかりで兵が少なくかわいそう」「織田勢が後ろに残り自分一人」）・戦の間で使い回す部品。
//   布陣の表の味方の塊（rt.flags._fj・側0）は、持ち場が本人から七十五m より遠くなると起きず（fujin_leash の farHold）、本人が川・門・坂を越えて進むと
//   後ろの持ち場に残ったままになる。敵の塊は近いので起きる → 本人の三十m 内が 味方1・敵148（長島の在所の段）・味方0・敵24〜59（大滝寺の山門の段）。
//   ① allyFollowTick：本人の四十五m 内の味方が少なければ、近い味方の塊から順に、戦の決めた道（o.via）を歩かせて本人の後ろへ付ける（湧かせない・歩いて来る）。着いたら「かかれ」。
//   ② foeWakeHold：敵の表の塊を起こすのは、起きている敵（と本人の四十五m 内の敵）が近くの味方の数を越えない間だけ（戦の def.fujinWakeHold から呼ぶ）。
const NEAR = 45;

function spot(rt, at, k, back) {
  const W = rt.world;
  // 本人の来た側（back の向き）を先に、輪を広げて歩ける・水でない所を探す
  for (const r of [10, 16, 22, 28]) for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
    const b = back + a + (k % 3 - 1) * 0.3, x = at.x + Math.sin(b) * r, z = at.z + Math.cos(b) * r;
    if (!W.walkable(x, z)) continue;
    if (W.waterFootDepthAt && W.waterFootDepthAt(x, z) > 0.25) continue;
    if (W.slopeTan && W.slopeTan(x, z) > 0.7) continue;
    return { x, z };
  }
  return null;
}

// at：段の持ち場（無ければ本人の所）。o：{ groups(rt) → 付いて来させる組（既定は布陣の表の塊）, hop, via(c, to) → [[x,z]…]（塊の今の所 c から行き先 to までに通る点）, back（本人の来た側の向き・既定 0＝+z）, want（既定 110）, soft（敵の表の塊の刃の倍・無ければ変えない）, speed }
export function allyFollowTick(rt, at, o = {}) {
  const F = rt.flags, P = rt.player?.u?.pos, list = o.groups ? o.groups(rt) : F._fj;   // o.groups：表の塊でなく戦の決めた組（設楽原：川を渡り終えた備）
  if (!P || !list || !list.length || rt.over || F.ending) return;
  if (F._afT > rt.t) return; F._afT = rt.t + 3;
  at = at || P;
  const my = rt.player.u.team ?? 0, want = o.want ?? 110;
  let a = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.fleeing && u.team === my && !u.isPlayer && !u.isStruct && !u.civ && (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < NEAR * NEAR) a++;
  let coming = 0; const cand = [];
  for (const g of list) {
    if (g && o.soft && g.team !== my && g.team <= 1 && !g._afSoft) { g._afSoft = true; g.dmgMult = (g.dmgMult ?? 1) * o.soft; }
    if (!g || g.team !== my || g.routed || !(g.count > 0) || !g.units) continue;
    const c = g.center?.(); if (!c) continue;
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    // 12/19 06:35 UTC クラウド 越前一向の持ち主：o.rehome（m）を書いた戦だけ、歩いている塊の行き先が本人からその距離より離れたら、四十五秒を待たず引き直す（書かない戦は前のまま）
    const far = o.rehome && g._afTo && Math.hypot(g._afTo.x - P.x, g._afTo.z - P.z) > o.rehome;
    if (g._afGo && g.order === 'move' && rt.t - (g._afT0 || 0) < 45 && !far) { coming += g.count; continue; }   // 四十五秒たっても着かない塊（門・塀で詰まった）は数えず、道を引き直す
    if (d < NEAR || g._afGo && d < 54) continue;   // 一度付いた塊も、本人が五十四m より先へ進めばまた歩かせる（七十だと奥の院で四十五〜七十m に残った）
    cand.push({ g, c, d });
  }
  if (a + coming >= want || !cand.length) return;
  cand.sort((p, q) => p.d - q.d);
  const { g, c } = cand[0];
  const to = spot(rt, at, (F._afK = (F._afK || 0) + 1), o.back || 0) || { x: P.x, z: P.z };   // 後ろに歩ける所が無い（山の急な斜面）時は本人の立つ所へ
  for (const u of g.units) { if (u._kyk) { u._kyk = false; u.idleSkip = false; if (u.mesh && !u.mesh.parent && u._kyParent) { u._kyParent.add(u.mesh); u._kyParent = null; } } u.keepReal = true; }
  // o.hop(c, to, P)：持ち場が遠すぎて歩いても届かない戦（越前：五百m 後ろ・間に筋書きで待つ殿）だけ。本人の後ろの見えない所（戦が決める・八十m ほど）へ
  //   塊を移してから、そこから歩かせる（兵は足さず減らさず。目の前には立てない）
  let from = c;
  const h = o.hop && o.hop(c, to, P);
  if (h && Math.hypot(h.x - P.x, h.z - P.z) > 60) {
    const W = rt.world; let k = 0;
    for (const u of g.units) { if (!u.alive) continue;
      const x = h.x + (k % 4 - 1.5) * 1.5, z = h.z + (Math.floor(k / 4) * 1.5) * (h.z < P.z ? -1 : 1); k++;
      if (!W.walkable(x, z)) continue;
      u.pos.x = x; u.pos.z = z; u.pos.y = W.heightAt(x, z); u.mesh?.position.copy(u.pos); u.target = null; u.warpedOnce = true; }   // 12/12 越前の持ち主：見えない所への意図した移し（audit の飛びに数えない）
    from = h;
  }
  const pts = [...(o.via ? o.via(from, to) || [] : []), [to.x, to.z]];
  g._afGo = true; g._afT0 = rt.t; g._afTo = { x: to.x, z: to.z }; g._fjWoke = true; g._fjGo = true; g.noEngage = false; g.fixed = false; g.stay = false;
  g.speed = Math.max(g.speed || 0, o.speed || 5.6); g.keepMoveOrder = true; g.focus = null; g.path = null; g._fjMoving = true;
  if (g._fjR) g._fjR = { ...g._fjR, x: to.x, z: to.z, _gu: null };   // 持ち場ごと本人の後ろへ（遠い持ち場の留め・片付けも新しい所で）
  let i = 0;
  const next = (q) => {
    if (i >= pts.length) {
      q.order = 'attack'; q.anchor = { x: to.x, z: to.z }; q.dest = null; q.onArrive = null; q._fjMoving = false; q.keepMoveOrder = false;
      q.aggro = Math.max(q.aggro || 0, 22); q.seekRange = Math.max(q.seekRange || 0, 40); return;
    }
    const w = pts[i++]; q.order = 'move'; q.dest = { x: w[0], z: w[1] }; q.onArrive = next;
  };
  next(g);
}

// 敵の表の塊 g を今は起こさない＝真。margin：味方より何人少なければ次の塊を起こすか
export function foeWakeHold(rt, g, margin = 30) {
  const F = rt.flags, P = rt.player?.u?.pos, my = rt.player?.u?.team ?? 0;
  if (!P || !g || g.team === my) return false;
  if (!(F._afWkT > rt.t)) {
    F._afWkT = rt.t + 2;
    let a = 0, e = 0, n = 0;
    for (const u of rt.army.units) { if (!u.alive || u.gone || u.fleeing || u.isStruct || u.civ || u.isPlayer || u.team > 1) continue;
      const near = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < NEAR * NEAR;
      if (u.team === my) { if (near) a++; } else { if (u.group?._fjWoke) e++; if (near) n++; } }
    F._afWkA = a; F._afWkE = Math.max(e, n);   // 起きている敵と、本人の四十五m 内の敵（段の寄せも入る）の多い方
  }
  return F._afWkE + margin > F._afWkA;
}
