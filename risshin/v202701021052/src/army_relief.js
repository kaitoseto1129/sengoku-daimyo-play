// 崩れた隊を助けに、次の隊が来る（kaito 11/2 Q「柴田が崩れたら林が助けに来る、のような当たり前の動き」）。全戦共通。
// 隊が崩れた（敗走・兵が半分を切った・下がり始めた）時、同じ側の手の空いた隊を一つ、その隊の居た前へ押し出す。
//   兵は足さず、消さない。動かすのは助けに行く隊の要（anchor）・向き・下知だけ。
//   筋書きで動かす隊（noAI・任務の隊・本陣・大将・伏兵・守り）は動かさない（frontline_density の movable と同じ見方）。
//   味方が助けに来る時・敵の新手が来る時は、声の届く所（120m 内）でだけ一言の知らせ（12 秒に一度まで）。
// def.relief = false でその戦だけ止める。
import { movable } from './frontline_density.js';

// 12/12 F53（d14 高遠 40 秒の一歩の山・decoColumn 自分 12ms）：崩れた隊ごとに全部の隊を巡り、そのたびに兵を巡る見方（真ん中・斬り合い・荷運び・大将）を繰り返していた。
//   一秒の巡りの中で隊ごとに一度だけ見て控える（答えは同じ・選ぶ順も同じ）。?f53relief=1 で入る（既定は切）
const F53RELIEF = typeof location !== 'undefined' && /[?&]f53relief=1(&|$)/.test(location.search);
const RELIEF_OLD = typeof location !== 'undefined' && /[?&]relief0=old(&|$)/.test(location.search);
const SCAN = 1;          // 一秒に一度だけ見る
const FAR = 110;         // 助けに行ける隊の遠さ
const NEAR = 12;         // これより近い隊は、もう同じ所で戦っている
const WEAK = 0.5;        // 兵が始めのこの割合を切ったら崩れたとみなす
const c0 = { x: 0, z: 0 }, c1 = { x: 0, z: 0 };

// 12/01 K738（6章の手3）：巡りは for…of でなく番号で読む（入れ物を作らない・同じ順・同じ値）
function engaged(g) {
  let n = 0, e = 0;
  for (let _a = g.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
    if (!u.alive || u.fleeing) continue;
    n++;
    const t = u.target;
    if (t?.alive && t.pos && t.team !== u.team && Math.hypot(t.pos.x - u.pos.x, t.pos.z - u.pos.z) < 7) e++;
  }
  return n ? e / n : 1;
}

function chiefName(g) {
  const u = g.units.find((o) => o.alive && o.name && !o.isStandard);
  return u ? u.name.replace(/^.*\s/, '') : '';
}

// 12/05 クラウドさ：進軍の飾りの列（march_open.js の marchDeco・兵は noTarget で狙われず斬り合わない）は加勢に出さない。
//   稲葉山の放火の段で、陣の後ろで待つ行軍の列十八人が九十二秒に崩れた手の加勢へ送られ、東の山腹 (92,60) で一点に重なって止まった（act bot --mobile 121秒）。
//   戦の筋書きが列を本物の兵に替えた（noTarget を外した）後は、ふつうの隊と同じに扱う
function decoColumn(h) {
  if (!h.marchDeco) return false;
  for (let _a = h.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive && u.noTarget) return true;
  return false;
}

function broken(rt, g) {
  if (g.routed || g._ai?.mode === 'withdraw') return true;
  return g.count < Math.max(3, (g._reliefMax || 0) * WEAK);
}

// 崩れた隊の居た所（今の兵の真ん中。皆逃げた後なら覚えた持ち場）
function frontOf(g, out) {
  if (g.count > 0) return g.center(out);
  out.x = g.anchor.x; out.z = g.anchor.z;
  return out;
}

function nearestFoe(rt, team, x, z) {
  let best = null, bd = 60 * 60;
  for (let _a = rt.army.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) {
    if (!u.alive || u.fleeing || u.team === team || u.team > 1 || u.isStruct || u.noTarget) continue;
    const d = (u.pos.x - x) ** 2 + (u.pos.z - z) ** 2;
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}

function send(rt, g, h) {
  const at = frontOf(g, c0);
  const foe = nearestFoe(rt, h.team, at.x, at.z);
  // 崩れた隊の居た所の少し手前（味方の側）に立ち、敵の方を向く
  const hc = h.center(c1);
  let dx = at.x - hc.x, dz = at.z - hc.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  h.anchor.x = at.x - dx * 3; h.anchor.z = at.z - dz * 3;
  h.facing = foe ? Math.atan2(foe.pos.x - h.anchor.x, foe.pos.z - h.anchor.z) : Math.atan2(dx, dz);
  if (h.guardOn) h.guardOn = false;
  h.order = 'attack';
  h.aggro = Math.max(h.aggro || 0, 14);
  const A = h._ai;
  if (A) { A.home = { x: h.anchor.x, z: h.anchor.z }; A.ax = null; A.spot = null; A.t = Math.min(A.t ?? 0, 0.4); }
  for (let _a = h.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive) u.aiT = 0;
  h._reliefOf = g; g._relievedBy = h;
  rt.army.play?.('eshout', h.anchor, 0.8);
  // 声の届く所でだけ知らせる
  const P = rt.player.u.pos;
  if (Math.hypot(at.x - P.x, at.z - P.z) > 120 || (rt.flags.reliefSayAt ?? -99) + 12 > rt.t) return;
  rt.flags.reliefSayAt = rt.t;
  const who = chiefName(h);
  // 「隊」は明治の言葉。当時の「手」「備」で言う（11/6 刀根坂の頼み）
  if (h.team === rt.player.u.team) rt.bark(who ? `${who}の手が加勢に来たぞ！　前を支えよ` : '後ろの備が加勢に来たぞ！　前を支えよ');
  else rt.bark(who ? `${who}の手が押し出してくるぞ！` : '敵の次の備が押し出してくるぞ！');
}

// 12/12 F53：前の巡り（比べ用・?apx f53reliefCmp）。今の巡りと同じ答えか、同じ一秒の同じ隊で数える
function oldBest(rt, groups, g, ax, az) {
  let best = null, bd = FAR;
  for (let _a = groups, _k = 0, h; _k < _a.length && (h = _a[_k], true); _k++) {
    if (h === g || h.team !== g.team || h._reliefOf || h.count < 6 || broken(rt, h) || h.clash || h.cav || h.isGun || h.noRelief || decoColumn(h)) continue;
    if (!movable(rt, h)) continue;
    if (h.sunoWorkers || h.noRescue || h.units.every((u) => u.type === 'porter' || u.civ)) continue;
    if (h.order === 'retreat' || h._ai?.mode === 'withdraw' || h.units.some((u) => u.isLord && u.alive)) continue;
    const hc = h.center(c1), d = Math.hypot(hc.x - ax, hc.z - az);
    if (d < NEAR || d >= bd || engaged(h) >= 0.25) continue;
    best = h; bd = d;
  }
  return best;
}

export function reliefTick(rt, dt) {
  if (rt.def.relief === false || rt.over || rt.aftermath || rt.def.dojo || rt.def.town || (rt.prelude && rt.prelude !== 'done')) return;
  const R = rt._relief || (rt._relief = { t: 0 });
  R.t += dt;
  if (R.t < SCAN) return;
  R.t = 0;
  const ST = typeof window !== 'undefined' && window.__apx?.f53reliefStat ? (window.__f53rst ||= { n: 0, ms: 0, max: 0 }) : null, st0 = ST ? performance.now() : 0;   // 量り用（?apx f53reliefStat）
  const groups = rt.army.groups;
  try {
  const C = F53RELIEF ? (R.c || (R.c = new Map())) : null; if (C) C.clear();
  const CMP = F53RELIEF && typeof window !== 'undefined' && window.__apx?.f53reliefCmp ? (window.__f53rcmp ||= { n: 0, diff: 0 }) : null;
  for (let _a = groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) {
    if (g.team > 1 || g.civ || g.people || g.isRunner || g.clash || g.hidden || g.isPlayerSquad || g.isTomo || g.isStruct) continue;
    // 始めの兵の数を覚える（戦の途中で兵が加わった時は増やす）
    if (!(g.count <= (g._reliefMax || 0))) g._reliefMax = g.count;
    if (g._relievedBy || (g._reliefMax || 0) < 6 || !broken(rt, g)) continue;
    const at = frontOf(g, c0), ax = at.x, az = at.z;
    // 12/12 15:00 UTC クラウド 鴫野の一時間の持ち主（天王寺の関所 ✕ 斬1）：記憶の予算で後ろの組の兵を減らした（水原 21→6・景勝の本陣 38→6・丹羽の後詰 10→3）のを
    //   崩れと見て、柵へ寄せていた須田・安田の先手を二百m 後ろ（x213）へ呼び戻し、段①の百二十秒は前で斬り合いが0だった（描かずの足跡）。
    //   敵が六十m 内に居ない所で兵が減った組（崩れて逃げる組は除く）は崩れでない。助けを送らない（?relief0=old で前）
    if (!g.routed && !RELIEF_OLD && !nearestFoe(rt, g.team, ax, az)) continue;
    let best = null, bd = FAR;
    if (F53RELIEF) {
      // 12/12 F53：助けに行ける隊の重い見方（兵を巡る物）は、この一秒の巡りの中で隊ごとに一度だけ（C に控える）。軽い見方と順・選び方は前と同じ
      for (let _a = groups, _k = 0, h; _k < _a.length && (h = _a[_k], true); _k++) {
        if (h === g || h.team !== g.team || h._reliefOf || h.count < 6 || broken(rt, h) || h.clash || h.cav || h.isGun || h.noRelief) continue;
        let e = C.get(h);
        if (!e) {
          e = { ok: false, x: 0, z: 0, eng: 0 };
          if (!decoColumn(h) && movable(rt, h) && !(h.sunoWorkers || h.noRescue || h.units.every((u) => u.type === 'porter' || u.civ)) &&
              !(h.order === 'retreat' || h._ai?.mode === 'withdraw' || h.units.some((u) => u.isLord && u.alive))) {
            const hc = h.center(c1); e.ok = true; e.x = hc.x; e.z = hc.z; e.eng = -1;
          }
          C.set(h, e);
        }
        if (!e.ok) continue;
        const d = Math.hypot(e.x - ax, e.z - az);
        if (d < NEAR || d >= bd) continue;
        if (e.eng < 0) e.eng = engaged(h);
        if (e.eng >= 0.25) continue;
        best = h; bd = d;
      }
      if (CMP) { const o = oldBest(rt, groups, g, ax, az); CMP.n++; if (o !== best) CMP.diff++; }
      if (best) { send(rt, g, best); C.delete(best); }
      continue;
    }
    for (let _a = groups, _k = 0, h; _k < _a.length && (h = _a[_k], true); _k++) {
      if (h === g || h.team !== g.team || h._reliefOf || h.count < 6 || broken(rt, h) || h.clash || h.cav || h.isGun || h.noRelief || decoColumn(h)) continue;
      if (!movable(rt, h)) continue;
      // 11/21 cloud-19：戦わない荷運び（墨俣の人足・noRescue）は助けに出さない（crowdRescue と同じ見方）。舟着きで待つ人足が北の寄せ手へ出て討たれ、墨俣の運びの段が五百秒近く延びた
      if (h.sunoWorkers || h.noRescue || h.units.every((u) => u.type === 'porter' || u.civ)) continue;
      // 退いている手・総大将の旗本は前へ出さない（追い討ちの戦で退く大将が助けに出ていた。11/6 刀根坂の頼み）
      if (h.order === 'retreat' || h._ai?.mode === 'withdraw' || h.units.some((u) => u.isLord && u.alive)) continue;
      const hc = h.center(c1), d = Math.hypot(hc.x - ax, hc.z - az);
      if (d < NEAR || d >= bd || engaged(h) >= 0.25) continue;
      best = h; bd = d;
    }
    // 助けが居なければ、次に見る時まで待つ（隊が空くかもしれない）
    if (best) send(rt, g, best);
  }
  } finally { if (ST) { const d = performance.now() - st0; ST.n++; ST.ms += d; if (d > ST.max) ST.max = d; } }
  idleAllies(rt, groups);
  // 助けに行った隊は、着いて敵と斬り合えばふだんの頭へ戻す（崩れた隊は二度は助けない）
  for (let _a = groups, _k = 0, h; _k < _a.length && (h = _a[_k], true); _k++) {
    if (!h._reliefOf) continue;
    if (h.count <= 0 || h.routed) { h._reliefOf = null; continue; }
    const c = h.center(c1);
    if (Math.hypot(c.x - h.anchor.x, c.z - h.anchor.z) < 6 && engaged(h) > 0.25) {
      if (h._ai) { h._ai.home = { x: h.anchor.x, z: h.anchor.z }; }
      h._reliefOf = null;
    }
  }
}

// 味方の後ろでじっとする隊を無くす（十八・BZ「味方の後ろでじっとしている隊がいる」）：
//   本人が斬り合っている間、四十秒より長く敵と当たらずに立つ味方の隊を、二十秒に一つずつ本人の前の敵へ押し出す。
//   層は一度に剥がさず、時間差で前へ出す（二十四の3）。動かすのは movable な隊だけ（本陣・大将・伏兵・任務の隊は動かさない）
const IDLE = 40, IDLE_GAP = 20;
function idleAllies(rt, groups) {
  const P = rt.player.u;
  if (!P?.alive || rt.def.idlePush === false) return;
  const foe = nearestFoe(rt, P.team, P.pos.x, P.pos.z);
  const busy = foe && Math.hypot(foe.pos.x - P.pos.x, foe.pos.z - P.pos.z) < 25;
  let pick = null, pd = 1e9;
  for (let _a = groups, _k = 0, h; _k < _a.length && (h = _a[_k], true); _k++) {
    if (h.team !== P.team || h.civ || h.people || h.isRunner || h.clash || h.hidden || h.isPlayerSquad || h.isTomo || h.isStruct || h._reliefOf || h.count < 4 || h.sunoWorkers || h.noRescue || decoColumn(h)) continue;
    const c = h.center(c1);
    const near = nearestFoe(rt, h.team, c.x, c.z);
    if (near && Math.hypot(near.pos.x - c.x, near.pos.z - c.z) < 35 || engaged(h) >= 0.1) { h._idleT = 0; continue; }
    h._idleT = (h._idleT || 0) + SCAN;
    if (!busy || h._idleT < IDLE || !movable(rt, h) || h.order === 'retreat' || h._ai?.mode === 'withdraw' || h.units.some((u) => u.isLord && u.alive)) continue;
    const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    if (d < 15 || d > FAR || d >= pd) continue;
    pick = h; pd = d;
  }
  if (!pick || (rt.flags.idlePushAt ?? -99) + IDLE_GAP > rt.t) return;
  rt.flags.idlePushAt = rt.t;
  pick._idleT = 0;
  // 本人と敵の間の少し本人寄りへ出て、敵の方を向いて攻める
  pick.anchor.x = P.pos.x + (foe.pos.x - P.pos.x) * 0.6; pick.anchor.z = P.pos.z + (foe.pos.z - P.pos.z) * 0.6;
  pick.facing = Math.atan2(foe.pos.x - pick.anchor.x, foe.pos.z - pick.anchor.z);
  pick.order = 'attack';
  pick.aggro = Math.max(pick.aggro || 0, 14);
  const A = pick._ai;
  if (A) { A.home = { x: pick.anchor.x, z: pick.anchor.z }; A.ax = null; A.spot = null; A.t = Math.min(A.t ?? 0, 0.4); }
  for (let _a = pick.units, _k = 0, u; _k < _a.length && (u = _a[_k], true); _k++) if (u.alive) u.aiT = 0;
  rt.army.play?.('shout', pick.anchor, 0.7);
}
