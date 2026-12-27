// ======================================================================
// もしも編の濃さ（kaito 12/14「織田・豊臣・徳川以外も、濃い戦になってる？ if 含めて」）
//   もしも編の軽い型（light_battle.js）の戦は、段ごとの敵の手が十四人ほどで、天王寺の関所（tennoji_gate.mjs）で
//   本人の 100m の内の敵が 5〜16 人・敵が少ない時間が 43〜90%（12/08）だった。織田・徳川編の濃い戦と同じく、大軍の只中で戦うように、
//   一戦ずつ直さず、この共通の手で十三戦を一度に厚くする（CLAUDE.md「同じ根の直しは共通の部品で」）。
//   1. 敵の手の足軽・鉄砲・弓（三人以上の並び）を foeMul 倍（既定 3・軽い型の既定は 1.7）。一撃の重さは light_battle が倍で割るので難しさは据え置き
//   2. thick：受けの段に三の手、激突の段に四十五秒目の新手（light_battle の thickWaves・thickLater）。自分で厚みを書いた戦は o.thick:false
//   3. 移る段（move）の道の途中に、敵の横槍の一手（ambush）。移る間に敵が一人もいない時間（関所の few）を埋める。
//      出所は前の持ち場から次の持ち場への道の九割の所の横 28m・本人が行き先の四十m 内に来た時（向きは敵の段の出所の側）。待ち伏せを書いてある段・短い道（50m 未満）は足さない
//   4. 味方の組の足軽を allyMul 倍（既定 1.6）。本人の脇の備が数人で前に出ない（「わずかな組を作らない」）
//   5. 本人の脇に付いて回る味方の備（escort）を一つ。friendsSend で味方の組の多くが前の持ち場に残る戦（山崎・賤ヶ岳・高松…）で、本人の 100m の内の味方が
//      数十人に落ちていた。二秒ごとに本人の斜め後ろ八m を持ち場にし、寄る敵とは打ち合う（hold・aggro）。o.escort に名と将を書ける（無ければ側の名の「後備え」）
//   勝ち負け・任務の札・台詞の流れは変えない（もしもの戦は遊びで決まる）。?ifkosa=0 で前（見比べ用）
// ======================================================================
import { uS, uA, dress } from './b_k_help.js';
import { allyGroup } from './bhelp.js';
import { isTouch } from './touch.js';
import { lightBattle } from './light_battle.js';
import { FUJIN } from './fujin_layout.js';

const OFF = typeof location !== 'undefined' && /[?&]ifkosa=0\b/.test(location.search);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const firstFoe = (s) => [...(s.foes || []), ...(s.waves || []).flatMap((w) => w.foes || []), ...(s.later || []).flatMap((w) => w.foes || [])].find((f) => f?.from && typeof f.from.x === 'number');
const thickList = (L, k) => L.map((u) => (u && u.type !== 'busho' && u.n >= 3 ? { ...u, n: Math.round(u.n * k) } : u));

// S：lightBattle に渡す表。o：{ foeMul, allyMul, thick, road（横槍の名の並び）, roadSay（[話し手, 叫び]）, foeLook（横槍の兵の o） }
export function ifKosa(S, o = {}) {
  if (OFF) return S;
  S.foeMul = Math.max(S.foeMul ?? 1.7, o.foeMul ?? 3);
  if (o.thick !== false && S.thick == null) S.thick = true;
  const am = o.allyMul ?? 1.6;
  if (am !== 1) S.allies = (S.allies || []).map((a) => ({ ...a, list: thickList(a.list || [], am) }));
  if (o.escort !== false) escort(S, o.escort || {});
  if (!SEED_OFF) seedTpl(S);
  const foeName = S.sides?.b?.name || '敵';
  const names = o.road || [`${foeName}の横槍`, `${foeName}の物見の手`, `${foeName}の遊軍`];
  let prev = S.spawn, k = 0;
  S.steps = S.steps.map((s, i) => {
    let out = s;
    if (s.kind === 'move' && !s.ambush && prev && s.at && !s.noRoad && dist(prev, s.at) >= 50) {
      const d = dist(prev, s.at), ux = (s.at.x - prev.x) / d, uz = (s.at.z - prev.z) / d;
      // 横の向き：次の敵の段の出所のある側（無ければ右）
      const nx = S.steps.slice(i + 1).map(firstFoe).find(Boolean);
      // 12/14 act bot（金ヶ崎 朽木谷の口）：道の六割の所に出すと、本人が行き先の遠くで横槍と斬り合い続け、着かずに刻限で負けた → 行き先の手前（九割）に、着く四十m 前で出す
      const mx = prev.x + ux * d * 0.9, mz = prev.z + uz * d * 0.9;
      let sx = -uz, sz = ux;
      if (nx?.from && ((nx.from.x - mx) * sx + (nx.from.z - mz) * sz) < 0) { sx = -sx; sz = -sz; }
      const fx = mx + sx * 28, fz = mz + sz * 28;
      const name = names[k++ % names.length];
      const say = o.roadSay || ['組頭', '横から敵の手じゃ！　道を開けさせるな！'];
      const list = [uS(2), uA(12)].map((e) => (o.foeLook ? { ...e, o: { ...o.foeLook, ...(e.o || {}) } } : e));
      out = { ...s, max: Math.max(s.max || 100, 120), ambush: { t: 999, d: 40, if: (rt) => roadOk(rt, { x: fx, z: fz }, s.at) && !ownGround(rt, { x: fx, z: fz }), say: [say[0], say[1], 3], foes: [{ name, from: { x: fx, z: fz }, list }] } };
    }
    if (s.at) prev = s.at;
    return out;
  });
  return S;
}
// 軽い型の戦の口：もしも編の各戦は lightBattle の代わりにこれを呼ぶ（import { ifLight as lightBattle } from './if_kosa.js'）
// 12/14 17 UTC クラウドか（重さ・もしも編 if07 高松 15.1秒 道の横槍の初めての侍 35ms・騎馬 24ms）：段の途中で湧く名の無い兵の姿の形を支度で温める（army_reserve.js warmWaveLooks）。?k1214iw=0 で前
const IW_OFF = typeof location !== 'undefined' && /[?&]k1214iw=0(&|$)/.test(location.search);
export const ifLight = (S, o) => { const def = lightBattle(ifKosa(S, o)); if (!OFF && !SEED_OFF) introFromFujin(def); if (!OFF && !IW_OFF && def.waveWarm == null) def.waveWarm = true; return def; };

// 12/14 kaito（山崎「敵が増えるはずの戦なのに、出陣前の布陣図で小さな備が十ほどしかない」）：
//   ① 布陣の表（FUJIN[id]）の備は、兵の装束の手本（rt._tpl.E・A）を覚えてから立つ（fujin_place.js）。軽い型は開戦の時に敵の組が居ないので、
//      手本が覚えられる二十秒後まで表の備が一つも立たず、途中から湧いて見えた。手本を始めに置いて、開戦から表の備（近くは本物・遠くは軽い描き）を並べる
//   ② 出陣前の布陣図（intro_map.js）は戦場に居る組しか描かず、表の備が載らなかった。表の全部の行を名と旗の側で載せる（def.introFujin）。
//      人数は戦の総勢（force）を側ごとの行の数で割った分。段の組（本人の組・味方の組）も載せる。?ifseed=0 で前
const ESC_OLD = typeof location !== 'undefined' && /[?&]ifesc=0\b/.test(location.search);
const SEED_OFF = typeof location !== 'undefined' && /[?&]ifseed=0\b/.test(location.search);
function seedTpl(S) {
  const s0 = S.setup;
  S.setup = function (rt) {
    const T = rt._tpl || (rt._tpl = {}), fb = S.sides?.b?.faction || 'enemy', fa = S.sides?.a?.faction || 'oda';
    const L = [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10 }, { type: 'gun', n: 2 }];
    if (!T.E) T.E = { o: { team: 1, faction: fb }, list: dress(L, S.foeLook || {}) };
    if (!T.A) T.A = { o: { team: 0, faction: fa }, list: dress(L, S.allyLook || {}) };
    return s0?.call(this, rt);
  };
}
function introFromFujin(def) {
  def.introFujin = (rt) => {
    const T = FUJIN[def.key || def.id]; if (!T?.rows?.length) return null;
    let f = null; try { f = def.force?.(rt); } catch (e) { f = null; }
    const out = [], nSide = [0, 0];
    for (const r of T.rows) nSide[r.side ? 1 : 0]++;
    const men = [f?.a0 || f?.a || 0, f?.b0 || f?.b || 0];
    for (const r of T.rows) {
      const sd = r.side ? 1 : 0;
      out.push({ team: sd, name: String(r.name || '').replace(/ [一二三四五六七八九十]+$/, ''), x: r.x, z: r.z, men: men[sd] ? Math.round(men[sd] * 0.85 / Math.max(1, nSide[sd])) : r.count || 600 });
    }
    for (const g of rt.army?.groups || []) {
      if (!g || g.isRunner || g.hidden || g.team > 1) continue;
      const us = (g.units || []).filter((u) => u.alive && !u.isPlayer); if (!us.length) continue;
      let x = 0, z = 0; for (const u of us) { x += u.pos.x; z += u.pos.z; } x /= us.length; z /= us.length;
      out.push({ team: g.team, name: null, x, z, men: us.length * 25 });
    }
    return out;
  };
}

// 横槍の出所が歩けて、行き先と高さが離れていない時だけ出す（12/14 act bot 小田原：石垣山の坂で、崖の上の横槍に斬りかかったまま行き先へ着かず刻限で負けた）
function roadOk(rt, a, b) {
  const W = rt.world; if (!W) return true;
  try {
    if (W.walkable && W.walkable(a.x, a.z) === false) return false;
    if (W.inWaterAt?.(a.x, a.z)) return false;
    if (W.heightAt && Math.abs(W.heightAt(a.x, a.z) - W.heightAt(b.x, b.z)) > 5) return false;
  } catch (e) { return false; }
  return true;
}
// 12/15 kaito（西軍の関ヶ原「自軍の奥深くだと思ったら敵がいるの変」）：横槍の出所が自軍の陣の内（布陣の表で一番近い備が味方の側）なら出さない
function ownGround(rt, a) {
  const T = FUJIN[rt.def?.key || rt.def?.id]; if (!T?.rows?.length) return false;
  const me = rt.player?.u?.team ?? 0;
  let best = null, bd = Infinity;
  for (const r of T.rows) { const d = Math.hypot(r.x - a.x, r.z - a.z); if (d < bd) { bd = d; best = r; } }
  return !!best && (best.side || 0) === me;
}
// 本人の脇に付いて回る味方の備（上の 5）
function escort(S, E) {
  const s0 = S.setup, u0 = S.update;
  S.setup = function (rt) {
    s0?.call(this, rt);
    try {
      const P = rt.player?.u?.pos || S.spawn, look = S.allyLook || {};
      const list = E.list || [uS(isTouch ? 3 : 4), uA(isTouch ? 16 : 26)];
      const g = allyGroup(rt, { name: E.name || `${S.sides?.a?.name || '味方'}の後備え`, flag: look.flag, anchor: { x: P.x - 6, z: P.z - 6 }, facing: S.spawn?.heading || 0,
        fullStrength: true, noRout: true, aggro: 18, seekRange: 24, morale: 95, dmgMult: S.allyDmg ?? 0.4, order: 'hold' }, dress(list, look));
      if (g) { g.lbStay = true; g._sepHold = true; rt.flags._ifEsc = g; }   // _sepHold：hold のまま遠い兵の重なりを解く（army_move.js K1223EH）
    } catch (e) { console.warn('ifKosa escort', e); }
  };
  S.update = function (rt, dt) {
    u0?.call(this, rt, dt);
    const F = rt.flags, g = F._ifEsc;
    if (!g || g.routed || !(g.count > 0) || (F._ifEscT = (F._ifEscT || 0) - dt) > 0) return;
    F._ifEscT = 2;
    const u = rt.player?.u; if (!u?.alive) return;
    const h = u.heading ?? 0, bx = u.pos.x - Math.sin(h) * 8 + Math.cos(h) * 5, bz = u.pos.z - Math.cos(h) * 8 - Math.sin(h) * 5;
    if (ESC_OLD) { if (!rt.world?.walkable || rt.world.walkable(bx, bz) !== false) g.anchor = { x: bx, z: bz }; }
    else {
      // 12/23 クラウドせ（act bot if06 本能寺 592秒★★：付いて回る『織田の後備え』9人が号令 hold のまま一点に重なって止まった）：
      //   町の戦は本人の斜め後ろ 8m が家・塀の内や塀の向こうになりやすく、持ち場が箱の内で全員が同じ押し出しの点に寄っていた。
      //   斜め後ろの右・左・真後ろ・本人の足もとの順に、歩けて家の内でなく、本人との間に塀の無い点を持ち場にする（?ifesc=0 で前）
      const A = rt.army, gu = g.units?.find((x) => x?.alive) || u;
      const sh = Math.sin(h), ch = Math.cos(h);
      for (const [bk, sd] of [[8, 5], [8, -5], [7, 0], [3, 0]]) {
        const x = u.pos.x - sh * bk + ch * sd, z = u.pos.z - ch * bk - sh * sd;
        if (rt.world?.walkable && rt.world.walkable(x, z) === false) continue;
        try {
          if (A?.solids?.length && A.solidBlocked?.(gu, x, z)) continue;
          if (A?.structs?.length && A.wallBetween?.(u.pos, -1, { x, z })) continue;
        } catch (e) { /* 判定が出来なければこの点を使う */ }
        g.anchor = { x, z }; break;
      }
    }
    g.order = 'hold'; g.calm = false;
  };
}
