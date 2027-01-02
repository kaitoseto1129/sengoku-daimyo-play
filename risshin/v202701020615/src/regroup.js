// 11/21 cloud-26（K466・kaito「部隊ごと動く」・司令塔：③の戦の組のばらけ＝稲葉山の味方19%・桶狭間16%）：
//   攻めの組（order 'attack'）は斬り合いで相手を追って散り、斬り合いが終わっても散った所に立った（組の真ん中から二十五m より遠い兵が三割余り）。
//   二秒ごとに、本人の百五十m 内の攻めの組で、組の誰も三十m 内の敵と斬り合っていない時、旗持ち（いなければ将、無ければ兵の真ん中）から
//   十五m より離れた兵を、旗の三m 内へ寄り直させる。敵味方とも。本人の組・崩れた組・道を歩く組・待つ組は触らない。窓の __rgOff で切れる
export function regroupTick(rt) {
  if (typeof window !== 'undefined' && window.__rgOff) return;
  const F = rt.flags, me = rt.player?.u;
  if (!me || rt.over || (F._rgT || 0) > rt.t) return;
  F._rgT = (rt.t || 0) + 2;
  holdLeadTick(rt, me);
  leadEscortTick(rt, me);
  for (const g of rt.army.groups) {
    if (!g.units || g.order !== 'attack' || g.routed || g.civ || g.isPlayerSquad || g.isRunner || g.focus) continue;
    const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound);
    if (al.length < 5) continue;
    let cx = 0, cz = 0; for (const u of al) { cx += u.pos.x; cz += u.pos.z; } cx /= al.length; cz /= al.length;
    if (Math.hypot(cx - me.pos.x, cz - me.pos.z) > 150) continue;
    let busy = false;
    for (const u of al) { const t = u.target; if ((t && t.alive && (!t.pos || Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < 30)) || u.atk) { busy = true; break; } }
    if (busy) continue;
    const head = al.find((u) => u.stdHeld) || al.find((u) => u.type === 'busho' && u.name) || null;
    const fx = head ? head.pos.x : cx, fz = head ? head.pos.z : cz;
    for (const u of al) {
      if (u === head || Math.hypot(u.pos.x - fx, u.pos.z - fz) <= 15) continue;
      const a = ((u.id ?? 0) * 2.399) % (Math.PI * 2);
      u.target = null; u.moveTo = { x: fx + Math.cos(a) * 3, z: fz + Math.sin(a) * 3 }; u.aiT = 2;
    }
  }
}

// 12/05 kaito2 毎時二（K466 の残り・三方ヶ原の佐脇藤八）：持ち場で待つ組（order 'hold'）は、兵が寄って来た敵へ前に出て斬り合い、
//   将だけが持ち場の印に残った（描かずの数え：佐脇の組 14人の真ん中が将の十五m 前・将の十m 内の兵は二人）。
//   二秒ごとに、本人の百五十m 内の待つ組で、名のある将が持ち場に着いて立ち（行き先まで三m 内）、兵の真ん中から十二m より離れ、
//   十m 内の兵が三人より少ない時、将を兵の真ん中の手前（将の側へ四m）へ寄せる。将が斬り合い中・総大将・逃げ・本人の組・崩れた組は触らない。窓の __hlOff で切れる。全戦・敵味方とも
function holdLeadTick(rt, me) {
  if (typeof window !== 'undefined' && window.__hlOff) return;
  for (const g of rt.army.groups) {
    if (!g.units || g.order !== 'hold' || g.routed || g.civ || g.isPlayerSquad || g.isRunner) continue;
    const L = g.leader;
    if (!L || !L.alive || !L.name || L === me || L.isTaisho || L.fleeing || L.gone || L.woundOut) continue;
    if (L.target && L.target.alive && (!L.target.pos || Math.hypot(L.target.pos.x - L.pos.x, L.target.pos.z - L.pos.z) < 4)) continue;
    if (L.moveTo && Math.hypot(L.moveTo.x - L.pos.x, L.moveTo.z - L.pos.z) > 3) continue;
    const al = g.units.filter((u) => u !== L && u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound);
    if (al.length < 5) continue;
    let cx = 0, cz = 0, near = 0;
    for (const u of al) { cx += u.pos.x; cz += u.pos.z; if (Math.hypot(u.pos.x - L.pos.x, u.pos.z - L.pos.z) < 10) near++; }
    cx /= al.length; cz /= al.length;
    if (Math.hypot(cx - me.pos.x, cz - me.pos.z) > 150) continue;
    const d = Math.hypot(cx - L.pos.x, cz - L.pos.z);
    if (d <= 12 || near >= Math.min(5, al.length / 3)) continue;
    L.moveTo = { x: cx + (L.pos.x - cx) / d * 4, z: cz + (L.pos.z - cz) / d * 4 }; L.aiT = 2;
  }
}

// 12/25 kaito2 毎時二（K466「部隊ごと動く：武将だけ・数人だけが前に出て討たれるのを無くす」・全204戦の描かずの数え直し）：
//   攻めの組（order 'attack'。本人を追う focus の組も）の名のある将が、兵の真ん中の二十〜四十五m 先へ一人で出ていた
//   （蒲原の清水＝兵三十四人が三十七m 後ろ、杭瀬川の島左近、戸次川の島津豊久、八尾の増田盛次、今福の矢野・飯田＝十m 内の兵が0〜2人）。
//   二秒ごとに、本人の百五十m 内の攻めの組で、将が兵の真ん中から十四m より離れ、十m 内の兵が少ない時、
//   ①手の空いた兵（六m 内の相手と斬り合っていない者）を近い順に六人まで将の周り（三m 半の輪）へ駆け付けさせる
//   ②将がまだ斬り合っていなければ（相手が四m より遠い）、将は兵の方へ少し戻って待つ（一度に十二秒まで。その後二十秒は待たせない＝
//     兵が塀や川で来られない時に将が行き来し続けない）。
//   本人の組・崩れた組・伏せた組・道を歩く組・待つ組は触らない。敵味方とも。?k466le=0 か窓の __leOff で切れる
const LE_WAIT = new WeakMap();
const LE_OFF = typeof location !== 'undefined' && /[?&]k466le=0(?:&|$)/.test(location.search || '');   // 前に戻す旗（?k466le=0）
function leadEscortTick(rt, me) {
  if (LE_OFF || (typeof window !== 'undefined' && window.__leOff)) return;
  const now = rt.t || 0;
  for (const g of rt.army.groups) {
    if (!g.units || g.order !== 'attack' || g.routed || g.civ || g.isPlayerSquad || g.isRunner || g.hidden || g.ambush) continue;
    const L = g.leader;
    if (!L || !L.alive || !L.name || L === me || L.fleeing || L.gone || L.woundOut) continue;
    if (Math.hypot(L.pos.x - me.pos.x, L.pos.z - me.pos.z) > 150) continue;
    const al = g.units.filter((u) => u !== L && u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound);
    if (al.length < 5) continue;
    let cx = 0, cz = 0, near = 0; const D = new Map();
    for (const u of al) { cx += u.pos.x; cz += u.pos.z; const q = Math.hypot(u.pos.x - L.pos.x, u.pos.z - L.pos.z); D.set(u, q); if (q < 10) near++; }
    cx /= al.length; cz /= al.length;
    const d = Math.hypot(cx - L.pos.x, cz - L.pos.z);
    if (d <= 14 || near >= Math.min(5, al.length / 3)) continue;
    const free = al.filter((u) => D.get(u) >= 10 && !u.atk && !(u.target && u.target.alive && (!u.target.pos || Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 6))).sort((a, b) => D.get(a) - D.get(b));
    const n = Math.min(free.length, 6);
    for (let i = 0; i < n; i++) {
      const u = free[i], a = ((u.id ?? i) * 2.399) % (Math.PI * 2);
      u.target = null; u.moveTo = { x: L.pos.x + Math.cos(a) * 3.5, z: L.pos.z + Math.sin(a) * 3.5 }; u.aiT = 2;
    }
    if (L.atk || (L.target && L.target.alive && (!L.target.pos || Math.hypot(L.target.pos.x - L.pos.x, L.target.pos.z - L.pos.z) < 4))) continue;
    let w = LE_WAIT.get(L); if (!w) LE_WAIT.set(L, w = { from: -1e9, free: -1e9 });
    if (now < w.free) continue;
    if (now - w.from > 14) w.from = now;                 // 新しい待ちの始まり
    if (now - w.from > 12) { w.free = now + 20; continue; }
    const k = Math.min(6, d - 8) / d;
    L.target = null; L.moveTo = { x: L.pos.x + (cx - L.pos.x) * k, z: L.pos.z + (cz - L.pos.z) * k }; L.aiT = 2;
  }
}
