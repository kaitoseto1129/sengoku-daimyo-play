// ======================================================================
// K781②（kaito 12/06「見渡すと左右にあまりいない。自分の任務の所だけ軍勢がいる。関ヶ原なら大谷隊などが左右に見えない。局地だけの再現は良くない」）
//   全戦共通：本人の任務の所の左右と奥に、布陣図（docs/fujin/<戦>.md → fujin_table.js）の両軍の備を軽い作りで置き、ぶつかって戦わせる。
//   1. 前の向き：本人の 260m の内の敵の真ん中へ（居なければ持ち場の向き）。前線の真ん中は本人の前 20〜60m
//   2. 左右の翼：前線の左と右の、霧の手前（軽い兵を描かない 60m の外〜霧の端）に addClash を一つずつ。両軍が寄せて組み合い、崩れない
//      旗は布陣の表の行（wide_field.js の buildRows）を左右の向きで分け、左の翼には表で左にいる家・右には右の家を立てる（関ヶ原の大谷・宇喜多・小西…）
//   3. 二線・後詰：各翼の両軍の後ろに一備ずつ（addDistantArmy）、敵の奥（前線の先）に後詰を一備
//   4. 本人が 120m より遠くへ移れば、その先でもう一組（全部で三組まで）。220m より離れた組は描かない
//   本物の兵・勝ち負け・任務・bot には入れない（本物に替えない：noWake・noRout・killRate 0）。兵の上限 250 は別（ここは軽い兵だけ）。
//   重さ：三秒に一度だけ見る。形は始めに一度作り、毎コマ new しない。携帯は人数を減らす。?k781sayu=0 で入れない（見比べ用）
// ======================================================================
import { MEM_TIGHT } from './settings.js';
import { covered } from './distant_battle.js';
import { buildRows } from './wide_field.js';
import { FUJIN_TABLE } from './fujin_table.js';

const OFF = () => /[?&]k781sayu=0\b/.test(globalThis.location?.search || '');
const MAX_SETS = 5;
const FAKE_N = 16;   // 作り物を描かない輪（全戦の 60m＋兵ごとのずらし 30m では携帯の霧 77m の内に一人も出ない）。ずらしを足しても 46m の内で描き切る
const ANG = [90, 75, 105, 60, 120, 50, 135];   // 左右の翼の向き（前から何度。真横を先に・本物の兵の 24m の内・水・崖を避けて前後へずらす）
const N_CLASH = MEM_TIGHT ? 44 : 90, N_BACK = MEM_TIGHT ? 22 : 44;

// 置ける所：海・急斜面・建物の上は避け、本物の兵の 12m の内は空ける（軽い兵は本物の立つ所を描かない・uRealPts）
function land(rt, x, z) {
  const W = rt.world, L = (W.half || 200) - 24;
  if (Math.abs(x) > L || Math.abs(z) > L || W.inWaterAt?.(x, z)) return false;
  const y = W.heightAt(x, z);
  for (const [dx, dz] of [[12, 0], [-12, 0], [0, 12], [0, -12]]) if (W.inWaterAt?.(x + dx, z + dz) || Math.abs(W.heightAt(x + dx, z + dz) - y) > 7) return false;
  for (const o of rt.army?.solids || []) if (x >= o.x0 - 12 && x <= o.x1 + 12 && z >= o.z0 - 12 && z <= o.z1 + 12) return false;
  for (const u of rt.army?.units || []) if (u.alive && u.pos && !u.isStruct && Math.abs(u.pos.x - x) < 12 && Math.abs(u.pos.z - z) < 12) return false;
  return true;
}

function front(rt, me) {
  let x = 0, z = 0, n = 0;
  for (const g of rt.army?.groups || []) {
    if (g.team === me.team || g.civ || g.people || g.routed) continue;
    for (const u of g.units) {
      if (!u.alive || u.isStruct || u.fleeing) continue;
      if (Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > 260) continue;
      x += u.pos.x; z += u.pos.z; n++;
    }
  }
  if (n >= 3) {
    x /= n; z /= n;
    const d = Math.hypot(x - me.pos.x, z - me.pos.z);
    if (d > 6) return { f: Math.atan2(x - me.pos.x, z - me.pos.z), d };
  }
  const h = rt.flags.k781f ?? rt.def.spawn?.heading ?? me.heading ?? 0;
  return { f: h, d: 80 };
}

// 布陣の表の行の旗を、前線から見た左右に分ける（両軍それぞれ）。表の無い戦は戦の定義の旗
function flagsBySide(rt, M, f, meTeam) {
  const fx = Math.sin(f), fz = Math.cos(f);
  const out = { [meTeam]: { L: [], R: [] }, [1 - meTeam]: { L: [], R: [] } };
  let rows = [];
  try { if (FUJIN_TABLE[rt.def.key]) rows = rt._sayuRows || (rt._sayuRows = buildRows(rt)); } catch (e) { rows = []; }
  const me = rt.player.u.pos, cand = rows.filter((r) => r.flag).map((r) => ({ x: r.x, z: r.z, team: r.team, flag: r.flag, name: r.name }));
  // 布陣の表の行のうち、台本の本物の隊が受け持つ物（関ヶ原の大谷・宇喜多・小西…）は、その本物の隊の場所と旗で数える（本人の 50m の内の任務の隊は除く）
  for (const g of rt.army?.groups || []) {
    if (g.isPlayerSquad || g.civ || g.people || g.hidden || g.ambush || g.routed || !(g.count >= 6)) continue;
    const u = g.units.find((q) => q.alive && q.look?.flag);
    if (!u || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 50) continue;
    cand.push({ x: u.pos.x, z: u.pos.z, team: g.team, flag: u.look.flag, name: g.name || '' });
  }
  // 戦ごとの口 def.sayu.first（12/06 クラウドわ K781）：先に出す家の名のある将が、霧の向こう・陣の奥にいて上の数えに入らない時は、
  //   その将の場所と布陣の表の家紋で候補に足す（関ヶ原の大谷・小西・石田・宇喜多の本陣）
  const SY0 = rt.def.sayu;
  if (SY0?.first) {
    const monOf = new Map();
    for (const S of FUJIN_TABLE[rt.def.key]?.sides || []) for (const r of S.rows || []) if (r.mon) for (const nm of `${r.taisho || ''}・${r.tai || ''}`.split(/[・、（）()\s]/)) if (nm) monOf.set(nm, r.mon);
    const seen = new Set(cand.map((c) => c.name));
    for (const u of rt.army?.units || []) {
      if (!u.alive || !u.name || u.isPlayer || u.isStruct || !SY0.first.test(u.name) || seen.has(u.name)) continue;
      const flag = monOf.get(u.name) || u.look?.flag || null;
      if (!flag) continue;
      seen.add(u.name);
      cand.push({ x: u.pos.x, z: u.pos.z, team: u.team, flag, name: `${u.name}の備` });
    }
  }
  for (const r of cand) {
    if (!out[r.team]) continue;
    const lat = (r.x - M.x) * fz - (r.z - M.z) * fx;
    (lat > 0 ? out[r.team].L : out[r.team].R).push({ flag: r.flag, lat: Math.hypot(r.x - M.x, r.z - M.z), name: r.name });
  }
  for (const t of [0, 1]) for (const k of ['L', 'R']) out[t][k].sort((a, b) => a.lat - b.lat);
  const def = (team) => rt.def.sides?.[team === 0 ? 'a' : 'b']?.mon || null;
  // 戦ごとの口（12/06 クラウドわ K781 関ヶ原）：def.sayu = { still(name, rt) 真＝その場で動かなかった家（斬り合わせず二線・後詰に立たせる）,
  //   first: 正規表現＝翼で先に出す家（kaito「大谷・小西・島津など」） }。無い戦は前のまま（近い順）
  const SY = rt.def.sayu || null;
  const still = (r) => !!(SY?.still && SY.still(r.name || '', rt, r.flag || ''));
  const rank = (r) => (SY?.first && SY.first.test(r.name || '') ? 0 : 1);
  const used = SY ? (rt._sayuUsed ||= new Set()) : new Set();   // 組を跨いで覚える（次の組は別の家：宇喜多→大谷→小西→石田）
  const pick = (team, k, i = 0, stand = false) => {
    const S = out[team];
    let l = S[k].length ? S[k] : S[k === 'L' ? 'R' : 'L'];
    if (SY) {
      // 先に出す家（同じ側→向こうの側）・ほか（同じ側→向こう）の順。左右の翼で同じ家を二度使わない
      const o = k === 'L' ? 'R' : 'L', m = (a) => a.filter((r) => still(r) === stand);
      const ord = [...m(S[k]).filter((r) => !rank(r)), ...m(S[o]).filter((r) => !rank(r)), ...m(S[k]).filter((r) => rank(r)), ...m(S[o]).filter((r) => rank(r))];
      const fresh = ord.filter((r) => !used.has(r.name + r.flag));
      const q = fresh.length ? fresh : ord;
      if (q.length) { const r = q[0]; used.add(r.name + r.flag); return r; }
      if (stand) return pick(team, k, i, false);
    }
    return l.length ? l[Math.min(i, l.length - 1)] : { flag: def(team), name: '' };
  };
  return pick;
}

function buildSet(rt, me, S) {
  const W = rt.world, { f, d } = front(rt, me);
  rt.flags.k781f = f;
  const fx = Math.sin(f), fz = Math.cos(f);
  const ahead = Math.max(20, Math.min(60, d * 0.5));
  const M = { x: me.pos.x + fx * ahead, z: me.pos.z + fz * ahead };
  const meT = me.team === 1 ? 1 : 0, foeT = 1 - meT;
  const pick = flagsBySide(rt, M, f, meT);
  const set = { x: M.x, z: M.z, clashes: [], backs: [], names: [], shown: true };
  const seed0 = 7810 + S.sets.length * 37;
  // 霧の端の手前（軽い兵を描かない 60m の外〜霧の 0.85）に置く。携帯の霧は 70m 台なので帯は狭い（本人の周りに極で探す）
  const D0 = S.D0 = Math.max(46, Math.min(130, (rt.scene?.fog?.far || 90) * 0.68));
  const P = me.pos, at = (ang, dd) => ({ x: P.x + Math.sin(f + ang) * dd, z: P.z + Math.cos(f + ang) * dd });
  const DD = [D0, D0 - 6, D0 + 6];
  for (const sd of [-1, 1]) {
    const k = sd < 0 ? 'L' : 'R';
    let done = false;
    for (const deg of ANG) for (const dd of DD) {
      if (done) break;
      const a0 = -sd * deg * Math.PI / 180, { x, z } = at(a0, dd);   // 左は向きの ＋（x = sin(f + a)。右の手は player.js の rx = −cos f の向き）
      if (!land(rt, x, z) || covered(W, x, z)) continue;
      done = true;
      const a = pick(meT, k), b = pick(foeT, k);
      const C = W.addClash({ x, z, facing: f, w: MEM_TIGHT ? 34 : 46, bw: 6, gap0: 16, closeSpeed: 1.2, seed: seed0 + (sd > 0 ? 5 : 0),
        noWake: true, noRout: true, killRate: 0, maxDrift: 6, nearHide: 35, sayu: true, fakeNear: FAKE_N,
        A: { flag: a.flag, count: N_CLASH, flagRate: 0.6 },
        B: { flag: b.flag, count: N_CLASH, flagRate: 0.6 } });
      C._sayu = true;
      C.go?.();
      set.clashes.push(C);
      set.names.push(`${k}:${a.name || a.flag}×${b.name || b.flag}`);
      // 二線：両軍の翼の後ろに一備ずつ（味方は翼の手前・敵は翼の奥。同じ霧の手前の帯で、本人の周りに 20° ずらす）
      for (const [team, s2] of [[meT, 1], [foeT, -1]]) {
        const b2 = at(a0 + (s2 > 0 ? 1 : -1) * (a0 >= 0 ? 0.35 : -0.35), dd);
        const bx = b2.x, bz = b2.z;
        if (!land(rt, bx, bz) || covered(W, bx, bz, C)) continue;
        const p = pick(team, k, 1, team === foeT && !!rt.def.sayu);
        const g = W.addDistantArmy({ x: bx, z: bz, w: 26, d: 10, count: N_BACK, facing: team === meT ? f : f + Math.PI, kind: 'spear',
          flag: p.flag, mon: p.flag, flagRate: 0.5, seed: seed0 + 11 + team + (sd > 0 ? 3 : 0), host: false, farFill: true, team, sayu: true, fakeNear: FAKE_N });
        if (g?.army) { g.army.noWake = true; g.army._sayu = true; }
        set.backs.push(g);
      }
    }
  }
  // 奥：敵の後詰を前の霧の手前に一備（真っ直ぐ前は任務の敵がいるので、斜め前）
  for (const deg of [30, -30, 45, -45, 20, -20]) {
    const { x, z } = at(deg * Math.PI / 180, D0);
    if (!land(rt, x, z) || covered(W, x, z)) continue;
    const p = pick(foeT, deg < 0 ? 'R' : 'L', rt.def.sayu ? 0 : 2, !!rt.def.sayu);
    const g = W.addDistantArmy({ x, z, w: 34, d: 12, count: N_BACK + 8, facing: f + Math.PI, kind: 'mixed',
      flag: p.flag, mon: p.flag, flagRate: 0.5, seed: seed0 + 29, host: false, farFill: true, team: foeT, sayu: true, fakeNear: FAKE_N });
    if (g?.army) { g.army.noWake = true; g.army._sayu = true; }
    set.backs.push(g);
    break;
  }
  set.x = P.x; set.z = P.z;
  S.sets.push(set);
  return set;
}

function show(set, on) {
  if (set.shown === on) return;
  set.shown = on;
  for (const C of set.clashes) if (C.mesh) C.mesh.visible = on;
  for (const g of set.backs) if (g) g.visible = on;
}

export function sayuTick(rt) {
  const d = rt.def, me = rt.player?.u;
  if (!d || !me || !rt.world?.addClash || d.town || d.dojo || d.duel || d.mapCastle || d.flatOnlineOk || d.noSayu || rt.world.def?.flatOnlineOk) return;
  if (OFF()) return;
  const S = rt._sayu || (rt._sayu = { t: 2.5, sets: [] });
  if ((rt.t || 0) < S.t) return;
  S.t = (rt.t || 0) + 3;
  if (rt.over || !me.alive || (rt.prelude && rt.prelude !== 'done')) return;
  let near = Infinity;
  for (const s of S.sets) {
    const dd = Math.hypot(s.x - me.pos.x, s.z - me.pos.z);
    near = Math.min(near, dd);
    show(s, dd < (S.D0 || 90) + 70 && !rt.flags.quiet);
  }
  if (near < Math.max(40, (S.D0 || 90) * 0.6) || S.sets.length >= MAX_SETS || rt.flags.quiet) return;
  try { buildSet(rt, me, S); } catch (e) { if (!S.err) { S.err = 1; console.warn('K781 左右の軍勢', e); } }
}
