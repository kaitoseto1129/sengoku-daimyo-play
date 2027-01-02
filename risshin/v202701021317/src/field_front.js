// 12/18 Kaito（姉川を遊んで「ある程度時間が経つと、真ん中・川のあたりで戦いが起こらなくなる。前線でちょこちょこしか戦わず、本陣めがけて行く・塊で突き崩す事が無い。
//   攻撃が途切れず、まとまってしっかり攻撃し続けるのが大事」）：野戦の全部に効く共通の部品。にらみ合いで固まる備を無くし、備ごとに押す・押し返される前線を持たせる。
//   二秒ごとに全備を見て、①今斬り合っていない（_wasEng が 6 秒より古い）攻める側の備（徒・槍・刀が主）は、いちばん近い敵の備へ塊のまま寄せる
//   （order=attack・focus＝その備の兵。倒れたら次の敵の備、近くの備が尽きたら敵の本陣へ＝押し勝ったら突き崩して進む）。
//   ②寄せ始めから三分の一以上の人数を失い、近くの敵の人数がこちらの1.8倍を超えた備は、十秒だけ味方の後ろへ下がって立て直し（士気を戻し）、また寄せ直す＝前線が行き来する。
//   触らない物：城攻め（塀・櫓のある戦）・町・道場・鉄砲弓が主の備・本陣・大将の備・使番・伏兵・守り・筋書きの行き先（move/path）を持つ備・本人の組・
//   立ち番（stay）の備は戦が 300 秒を過ぎ、60 秒動かず、敵の備が 120m 内にいる時だけ起こす。敵の数・強さは変えない（兵は足さない）。
//   ?front=0 で前の通り・戦の def.noFieldFront で戦ごとに切れる。
const OFF = typeof location !== 'undefined' && /[?&]front=0\b/.test(location.search);
const FORCE = typeof location !== 'undefined' && /[?&]front=1\b/.test(location.search);   // ?front=1：どの野戦でも入れる（全戦の関所の前の確かめ用）
const ON_IDS = new Set(['anegawa']);   // 既定で入れる戦（通った戦を壊さない：全戦の関所を通ったら足していく）
const RELAY = typeof location !== 'undefined' && /[?&]relay=1\b/.test(location.search);   // ?relay=1：後備え・脇備えの立ち番を、前線が斬り合い始めたら早く（60 秒から）出して前線の近くへ継ぐ（新手を前線の近くに）
const NEAR = 260, STAY_T = RELAY ? 60 : 240, IDLE = 6, REST = 10;

function isRanged(g) {
  let r = 0, n = 0;
  for (const u of g.units) { if (!u.alive || u.gone) continue; n++; if (u.type === 'gun' || u.type === 'bow') r++; }
  return n === 0 || r / n >= 0.5;
}
function stuck(g) {   // 歩く下知なのに、兵の七割が行き先も的も無く立っている（着いた・阻まれた）
  let n = 0, q = 0;
  for (const u of g.units) { if (!u.alive || u.gone) continue; n++; if (!(u.target && u.target.alive) && !u.moveTo) q++; }
  return n >= 3 && q >= n * 0.7;
}
function usable(g) {
  return g && !g.routed && g.count >= 3 && !g.civ && !g.hidden && !g.ambush && !g.peaceful && !g.people;
}
function pickUnit(g, from) {
  let best = null, bd = 1e9;
  for (const u of g.units) {
    if (!u.alive || u.gone || u.fleeing || u.isStruct || u.noTarget) continue;
    const d = Math.hypot(u.pos.x - from.x, u.pos.z - from.z);
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}

const HJ0102 = !(typeof location !== 'undefined' && /[?&]k0102hj=0(&|$)/.test(location.search));   // 1/02 クラウドさ：名が『本陣』で終わる組も本陣として寄せない（ai.js と同じ）
export function fieldFrontTick(rt, dt, id) {
  if (OFF || !(FORCE || ON_IDS.has(id || rt.def?.id)) || !rt || rt.over || rt.disposed || rt.def?.noFieldFront || rt.def?.town || rt.def?.dojo || rt.firstFights) return;
  const A = rt.army, P = rt.player?.u;
  if (!A || !P || !P.alive) return;
  const t = rt.t || 0;
  const S = rt._fieldFront || (rt._fieldFront = { next: 0, n: 0, rest: 0, push: 0, log: [] });
  if (t < S.next) return;
  S.next = t + 2;
  if (t < 12 || rt.flags?.beforeWar || rt._prologue || (rt.prelude && rt.prelude !== 'done') || rt.hud?.introWaiting || rt.phase === 'brief' || rt.paused) return;
  if ((rt._siegeFeel?.p7walls?.length || 0) >= 4) return;   // 城攻めは siege_*.js の持ち場
  const gs = A.groups.filter(usable);
  if (gs.length < 2) return;
  const cen = new Map();
  for (const g of gs) { const c = g.center(); if (c && Number.isFinite(c.x)) cen.set(g, { x: c.x, z: c.z }); }
  const teamC = [null, null];
  for (const k of [0, 1]) { let x = 0, z = 0, n = 0; for (const g of gs) if ((g.team === 0 ? 0 : 1) === k && cen.has(g)) { const c = cen.get(g); x += c.x * g.count; z += c.z * g.count; n += g.count; } if (n) teamC[k] = { x: x / n, z: z / n }; }
  let started = 0;
  for (const g of gs) {
    const c = cen.get(g); if (!c) continue;
    if (g.isPlayerSquad || g.isTaisho || g.honjin || HJ0102 && /本陣$/.test(g.name || '') || g.guard || g.interiorHold || g.siegeAI || g.retreatOnly || g.noFront || g.noEngage || g.holdFire || g.marching || g.march || g.keepMoveOrder && g.order !== 'hold') continue;
    if (g.order === 'path' || g.order === 'move' && !g._frRest && !g._fr && !stuck(g) || g.order === 'retreat' || g.order === 'flee' || g.order === 'assault' || g.order === 'follow') continue;
    if (isRanged(g)) continue;
    if (t < 45 && !(g.order === 'hold' && g.stay === false)) { /* 始めの 45 秒は、敵が 70m 内の備だけ（下で測る） */ }
    const mine = g.team === 0 ? 0 : 1, foeC = teamC[1 - mine];
    // ② 立て直し中は触らない（十秒たったら寄せ直す）
    if (g._frRest) { if (t >= g._frRest) { g._frRest = 0; g._fr = null; g.order = 'attack'; g.dest = null; g.path = null; g.onArrive = null; g.morale = Math.max(g.morale || 0, 70); } else continue; }
    const eng = g._wasEng && A.time - g._wasEng < IDLE;
    // 近くの敵の備と人数
    let foe = null, fd = 1e9, foeN = 0, hq = null;
    for (const h of gs) {
      if (h.team === g.team || (h.team === 0 ? 0 : 1) === mine) continue;
      const hc = cen.get(h); if (!hc) continue;
      const d = Math.hypot(hc.x - c.x, hc.z - c.z);
      if (d < 70) foeN += h.count;
      const sc = d - ((h.isTaisho || h.honjin) ? 40 : 0);
      if (sc < fd && d < 600) { fd = sc; foe = h; }
    }
    if (!foe) continue;
    const rd = Math.hypot(cen.get(foe).x - c.x, cen.get(foe).z - c.z);
    // ② 押し負け：寄せ始めから三分の一以上減り、近くの敵がこちらの1.8倍を超える
    if (g._fr && eng && g._fr.n0 && g.count < g._fr.n0 * 0.67 && foeN > g.count * 1.8 && teamC[mine]) {
      const bx = c.x + (teamC[mine].x - c.x) * 0.0, bz = c.z + (teamC[mine].z - c.z) * 0.0;
      const vx = (foeC ? c.x - foeC.x : 0), vz = (foeC ? c.z - foeC.z : 0), vl = Math.hypot(vx, vz) || 1;
      g.focus = null; g.order = 'move'; g.dest = { x: bx + vx / vl * 45, z: bz + vz / vl * 45 }; g.path = null; g.onArrive = null;
      g._frRest = t + REST; g.morale = Math.max(g.morale || 0, 60); S.rest++;
      continue;
    }
    if (eng && g.order === 'attack' && g.focus && g.focus.alive && !g.focus.gone) continue;   // 押している最中
    if (eng && !g._fr) continue;   // 元の動きで斬り合っている備はそのまま
    if (t < 45 && rd > 70) continue;   // 始めの 45 秒は筋書きの出だしを守る（敵が 70m 内の備だけ早く当てる）
    if (rd > NEAR && !g._fr) continue;   // 遠すぎる備は元の動きのまま（走って渡る事はしない）
    if (g.stay && !(g._rsv || g.isReserve || g._far)) {
      if (rd > (RELAY ? 260 : 150) || t < STAY_T && rd > 60) continue;
      g._frIdle0 = g._frIdle0 || t;
      if (t - g._frIdle0 < (rd > 60 ? (RELAY ? 12 : 60) : 8)) continue;
    }
    if (g._frAt && t < g._frAt) continue;
    if (g.order !== 'attack' && g.order !== 'hold' && g.order !== 'yari' && g.order !== 'move') continue;
    if (g.order === 'move' && !g._fr && !stuck(g)) continue;
    if (started >= 4) break;
    const tgt = pickUnit(foe, c);
    if (!tgt) continue;
    if (!g._fr) { g._fr = { n0: g.count, t0: t }; S.n++; }
    else if (g.count > g._fr.n0) g._fr.n0 = g.count;
    g.stay = false; g.fixed = false; g.keepMoveOrder = false; g._fjGo = true; g.order = 'attack'; g.focus = tgt; g.march = false; g.marching = false; g.dest = null; g.path = null; g.onArrive = null; g._far = false;
    g.seekRange = Math.max(g.seekRange || 0, 40); g.aggro = Math.max(g.aggro || 0, 14);
    g.allOutRun = rd > 40; g._frAt = t + 2;   // 遠い寄せは駆け足（長く歩く兵を減らす） started++;
    if (S.log.length < 400) S.log.push([Math.round(t), g.name, foe.name, Math.round(rd)]);
  }
}
