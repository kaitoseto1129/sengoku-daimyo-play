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
import { farFireDots } from './props.js';
import { seenClear } from './front_fill.js';
const FIRE1206 = typeof location === 'undefined' || !/[?&]fire1206=0(&|$)/.test(location.search);

// 12/06 kaito（関ヶ原の写真に丸）「配置したことになってるけど実際の戦に反映されてない・近づいたら消える」：本人の周りに出す作り物の翼は既定で入れない（?k781sayu=1 で入れる）
const OFF = () => !/[?&]k781sayu=1\b/.test(globalThis.location?.search || '');
const MAX_SETS = 5;
// 戦ごとの口 def.sayu.me（12/07 クラウドわ K781 本能寺）：翼の本人の側の人数の割合（0〜1）。本能寺の織田方は信長の供百人ほど（kaito AQ・AT）で、
//   明智一万三千と同じ数の織田の備を翼に出さない。0.5 より小さい時は味方の二線も立てない。無い戦は前のまま（1）
const ME_K = (rt) => (rt.def.sayu?.me ?? 1);
const FOG_K = 0.5;   // 霧の掛かり方を半分に（長 12/06「霧で灰色の薄い帯」。50m の塊の漆黒と旗の色が読める。army_batch.js の表）
const FAKE_N = 35;   // 作り物を描かない輪（K285・AP9：本人とカメラの 35m の内には描かない。全戦の 60m だと携帯の霧 77m の内に一人も出ない）
const ANG = [50, 60, 42, 70, 80, 35, 95, 110];   // 左右の翼の向き（前から何度）。真横に置くと前線の列を端から見て一塊の点になる（長 12/06「ぱらぱら」）ので、斜め前を先に。列の幅が見る向きに広がる
const N_CLASH = MEM_TIGHT ? 170 : 260, N_BACK = MEM_TIGHT ? 50 : 100, W_CLASH = MEM_TIGHT ? 44 : 64;   // 幅を詰めて奥行き 4 列ほどの厚い塊に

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

// 本人の肩越しのカメラ（3.2m 上）から、その所の兵の胸が見えるか（川の堤・坂の峰の陰に置かない。姉川：堤の向こうに置いて一人も見えなかった）
function seen(W, P, x, z, rt = null) {
  if (rt) {
    // 家・塀・堤の置物の陰も見る（front_fill.js の seenClear。幅の三か所のうち二か所が見えれば見える）
    const d = Math.hypot(x - P.x, z - P.z) || 1;
    try { if (!seenClear(rt, P, (x - P.x) / d, (z - P.z) / d, x, z, W_CLASH, 2)) return false; } catch (e) { /* 測れなければ地形だけで見る */ }
  }
  const cy = W.heightAt(P.x, P.z) + 3.2, ty = W.heightAt(x, z) + 1.4;
  for (let i = 1; i < 16; i++) {
    const t = i / 16, px = P.x + (x - P.x) * t, pz = P.z + (z - P.z) * t;
    if (W.heightAt(px, pz) > cy + (ty - cy) * t - 0.2) return false;
  }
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

// 布陣の表の名のある隊を、本人から見た向きで選ぶ（両軍それぞれ）。翼の向きに一番近い名のある隊の旗（関ヶ原なら右手に宇喜多・大谷…）。
//   名のある隊＝台本の本物の隊のうち「〜の隊・本陣・手・旗本」と、布陣の表の行（大将の名の備）。物見・留守・列・前の備などは後回し
const NAMED = (n) => /の(隊|本陣|手|旗本|備)$/.test(n || '') && !/物見|留守|列|前の備|麓|後備え|控え|鉄砲|遠く|名は伝わらない|右の備|左の備/.test(n || '');
function picker(rt, meTeam) {
  const me = rt.player.u.pos, cand = [];
  let rows = [];
  try { if (FUJIN_TABLE[rt.def.key]) rows = rt._sayuRows || (rt._sayuRows = buildRows(rt)); } catch (e) { rows = []; }
  for (const r of rows) if (r.flag) cand.push({ x: r.x, z: r.z, team: r.team, flag: r.flag, name: r.name, n: r.count || 0 });
  // 布陣の表の行のうち台本の本物の隊が受け持つ物（関ヶ原の大谷・宇喜多・小西・石田…）は、その隊の場所と旗で（本人の 50m の内の任務の隊は除く）
  for (const g of rt.army?.groups || []) {
    if (g.isPlayerSquad || g.civ || g.people || g.hidden || g.ambush || g.routed || !(g.count >= 2)) continue;
    const u = g.units.find((q) => q.alive && q.look?.flag);
    if (!u || Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 50 || /^sashi:/.test(u.look.flag)) continue;
    cand.push({ x: u.pos.x, z: u.pos.z, team: g.team, flag: u.look.flag, name: g.name || '', n: 0 });
  }
  // 戦ごとの口 def.sayu（12/06 クラウドわ K781 関ヶ原）：first＝翼で先に出す家の名（正規表現）・still(name, rt, flag)＝その日動かなかった家（斬り合わせず二線・後詰に立たせる）。
  //   先に出す家の将が霧の向こう・陣の奥にいて上の数えに入らない時は、その将の場所と布陣の表の家紋で候補に足す（関ヶ原の大谷・小西・石田・宇喜多の本陣）
  const SY = rt.def.sayu || null;
  if (SY?.first) {
    const monOf = new Map();
    for (const S of FUJIN_TABLE[rt.def.key]?.sides || []) for (const r of S.rows || []) if (r.mon) for (const nm of `${r.taisho || ''}・${r.tai || ''}`.split(/[・、（）()\s]/)) if (nm) monOf.set(nm, r.mon);
    const seenN = new Set(cand.map((c) => c.name));
    for (const u of rt.army?.units || []) {
      if (!u.alive || !u.name || u.isPlayer || u.isStruct || !SY.first.test(u.name) || seenN.has(u.name)) continue;
      const flag = monOf.get(u.name) || u.look?.flag || null;
      if (!flag) continue;
      seenN.add(u.name);
      cand.push({ x: u.pos.x, z: u.pos.z, team: u.team, flag, name: `${u.name}の備`, n: 0 });
    }
  }
  // 戦ごとの口 def.sayu.flag(name, flag)（12/06 クラウドわ K781 設楽原）：布陣の表で同じ家紋の家（武田の諸将は皆 takeda）を、屏風の旗で分ける（山県の赤備え）
  if (SY?.flag) for (const r of cand) r.flag = SY.flag(r.name || '', r.flag) || r.flag;
  const still = (c) => !!(SY?.still && SY.still(c.name || '', rt, c.flag || ''));
  const def = (team) => rt.def.sides?.[team === 0 ? 'a' : 'b']?.mon || null;
  const used = SY ? (rt._sayuUsed ||= new Set()) : new Set();   // def.sayu の戦は組を跨いで覚える（次の組は別の家）
  // bearing：本人から見た向き。stand：動かなかった家（def.sayu.still）を選ぶ時。同じ旗は二度使わない
  return (team, bearing, stand = false) => {
    let best = null, bs = Infinity;
    for (const pass of SY ? [true, false] : [false]) {
      for (const c of cand) {
        if (c.team !== team || used.has(c.flag)) continue;
        if (pass && still(c) !== stand) continue;   // 一の手：斬り合う翼に動かなかった家を出さない（二線・奥はその家を先に）
        const b = Math.atan2(c.x - me.x, c.z - me.z), da = Math.abs(Math.atan2(Math.sin(b - bearing), Math.cos(b - bearing)));
        const sc = da + (NAMED(c.name) ? 0 : 1.2) - (SY?.first?.test(c.name || '') ? 1 : 0);
        if (sc < bs) { bs = sc; best = c; }
      }
      if (best) break;
    }
    if (best) { used.add(best.flag); return best; }
    return { flag: def(team), name: '' };
  };
}

function buildSet(rt, me, S) {
  const W = rt.world, { f, d } = front(rt, me);
  rt.flags.k781f = f;
  const fx = Math.sin(f), fz = Math.cos(f);
  const ahead = Math.max(20, Math.min(60, d * 0.5));
  const M = { x: me.pos.x + fx * ahead, z: me.pos.z + fz * ahead };
  const meT = me.team === 1 ? 1 : 0, foeT = 1 - meT;
  const WK = !!rt.def.wakeSwap;   // 12/07 kaito「近づいたら消えたら許さない」：wakeSwap の戦は翼も近づけば本物になる（35m の輪で消さない）
  const pick = picker(rt, meT);
  const set = { x: M.x, z: M.z, clashes: [], backs: [], names: [], dust: [], fire: [], fireMesh: null, shown: true };
  const seed0 = 7810 + S.sets.length * 37;
  // 霧の端の手前（作り物を描かない輪 35m＋ずらしの外〜霧の 0.82）に置く。携帯の霧は 70m 台なので帯は狭い（本人の周りに極で探す）
  const D0 = S.D0 = Math.max(44, Math.min(54, (rt.scene?.fog?.far || 90) * 0.65));   // 35m の輪（ずらし 6m）の外・霧に溶けない 44〜58m（長 12/06「霧で灰色に溶ける」）
  const P = me.pos, at = (ang, dd) => ({ x: P.x + Math.sin(f + ang) * dd, z: P.z + Math.cos(f + ang) * dd });
  const DD = [D0, D0 - 5, D0 - 10];   // 44〜54m の内だけ（長 12/07「関ヶ原の左の地平の細い列」）
  for (const sd of [-1, 1]) {
    const k = sd < 0 ? 'L' : 'R';
    let done = false;
    // 一の手：家・塀・柵の陰も避ける。二の手：地形の陰だけ避ける（設楽原：柵の内から見ると全部の向きが柵の陰になった）
    for (const strict of [true, false]) for (const deg of strict ? ANG : [...ANG, 150, 35]) for (const dd of strict ? DD : [...DD, D0 - 12, D0 + 14]) {
      if (done) break;
      const a0 = -sd * deg * Math.PI / 180, { x, z } = at(a0, dd);   // 左は向きの ＋（x = sin(f + a)。右の手は player.js の rx = −cos f の向き）
      if (!land(rt, x, z) || covered(W, x, z) || !seen(W, P, x, z, strict ? rt : null)) continue;
      done = true;
      const bear = f - sd * Math.PI / 2, a = pick(meT, bear), b = pick(foeT, bear);   // 旗は真横の向きで選ぶ（置き場が前後へずれても、布陣の表の左右の隊）
      // 備＝数百人の塊が横に長く組み合う（携帯 片側 150・幅 64m。遠い列は world_army の束で粗く描く）
      const C = /[?&]k781nocl=1\b/.test(globalThis.location?.search || '') ? { x, z, mesh: { visible: true, children: [], traverse() {} }, stat: () => null, go() {} } : W.addClash({ x, z, facing: f, w: W_CLASH, bw: 6, gap0: 14, closeSpeed: 1.2, seed: seed0 + (sd > 0 ? 5 : 0),
        noWake: !WK, noRout: true, killRate: 0, maxDrift: 6, nearHide: WK ? 0 : 35, sayu: true, fakeNear: WK ? 6 : FAKE_N, fakeStag: WK ? 4 : 6, fogK: FOG_K,
        ...(WK ? { rt, play: (k, p, v) => rt.army.play(k, p, v) } : {}),
        A: { flag: a.flag, count: Math.max(12, Math.round(N_CLASH * ME_K(rt))), flagRate: 1, ...(WK ? { team: meT } : {}) },
        B: { flag: b.flag, count: N_CLASH, flagRate: 1, ...(WK ? { team: foeT } : {}) } });
      C._sayu = true; C._side = k;
      C.go?.();
      set.clashes.push(C);
      set.names.push(`${k}${Math.round(bear * 57.3)}°:${a.name || a.flag}×${b.name || b.flag}`);
      set.dust.push({ x, z });
      // 暗い朝・夜：両軍の前の列に松明（遠くの篝火の点。夜と夕暮れだけ灯り、霧に消えない。一組で一つの束）
      for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
        const l = (i / 8 - 0.5) * W_CLASH * 0.9, bk = side * (9 + (i % 3) * 5);
        const tx = x + Math.cos(f) * l + Math.sin(f) * bk, tz = z - Math.sin(f) * l + Math.cos(f) * bk;
        set.fire.push([tx, W.heightAt(tx, tz) + 2.7, tz]);
      }
      // 二線：両軍の翼の後ろに一備ずつ（味方は翼の手前・敵は翼の奥。同じ霧の手前の帯で、本人の周りに 20° ずらす）
      for (const [team, s2] of [[meT, 1], [foeT, -1]]) {
        if (team === meT && ME_K(rt) < 0.5) continue;   // 味方が小勢の戦（本能寺）は味方の二線を立てない
        const b2 = at(a0 + (s2 > 0 ? 1 : -1) * (a0 >= 0 ? 0.35 : -0.35), dd);
        const bx = b2.x, bz = b2.z;
        if (!land(rt, bx, bz) || covered(W, bx, bz, C)) continue;
        const p = pick(team, Math.atan2(bx - P.x, bz - P.z), team === foeT && !!rt.def.sayu);
        const g = W.addDistantArmy({ x: bx, z: bz, w: 44, d: 14, count: N_BACK, facing: team === meT ? f : f + Math.PI, kind: 'spear',
          flag: p.flag, mon: p.flag, flagRate: 1, seed: seed0 + 11 + team + (sd > 0 ? 3 : 0), host: false, farFill: true, team, sayu: true, fakeNear: WK ? 6 : FAKE_N, fakeStag: WK ? 4 : 6, fogK: FOG_K });
        if (g?.army) { g.army.noWake = !WK; g.army._sayu = true; if (WK) g.army.wakeOn = true; }
        set.backs.push(g);
        set.names.push(`${k}${team === meT ? '二線' : '敵の二線'}:${p.name || p.flag}`);
      }
    }
  }
  // 奥：敵の後詰を左右の斜め前の霧の手前に一備ずつ（真っ直ぐ前は任務の敵がいる）。旗はその向きの名のある隊
  for (const sg of [1, -1]) for (const deg of [18, 25, 12, 30]) {
    const ang = sg * deg * Math.PI / 180, { x, z } = at(ang, D0);
    if (!land(rt, x, z) || covered(W, x, z) || !seen(W, P, x, z)) continue;
    const p = pick(foeT, f + ang, !!rt.def.sayu);
    const g = W.addDistantArmy({ x, z, w: 48, d: 16, count: N_BACK + 20, facing: f + Math.PI, kind: 'mixed',
      flag: p.flag, mon: p.flag, flagRate: 1, seed: seed0 + 29 + (sg > 0 ? 0 : 4), host: false, farFill: true, team: foeT, sayu: true, fakeNear: WK ? 6 : FAKE_N, fakeStag: WK ? 4 : 6, fogK: FOG_K });
    if (g?.army) { g.army.noWake = !WK; g.army._sayu = true; if (WK) g.army.wakeOn = true; }
    set.backs.push(g);
    set.names.push(`奥${Math.round((f + ang) * 57.3)}°:${p.name || p.flag}`);
    break;
  }
  // 夜と暗い夕暮れだけ（昼の空の下に橙の点を浮かせない）。灯る時は一つの束で一回だけ描く
  // 12/06 kaito「オレンジが出てる」（山崎の雨の夕方）：夕暮れの灰色の空にも大きな橙の玉が浮いた。夜だけにする（?fire1206=0 で前）
  const dark = FIRE1206 ? (W.nightAmount?.() || 0) > 0.5 : (W.nightAmount?.() || 0) > 0.3 || (W.duskAmount?.() || 0) > 0.5;
  if (dark && set.fire.length && rt.scene) { try { set.fireMesh = farFireDots(set.fire); rt.scene.add(set.fireMesh); } catch (e) { set.fireMesh = null; } }
  set.x = P.x; set.z = P.z;
  S.sets.push(set);
  return set;
}

function show(set, on) {
  if (set.shown === on) return;
  set.shown = on;
  for (const C of set.clashes) if (C.mesh) C.mesh.visible = on;
  for (const g of set.backs) if (g) g.visible = on;
  if (set.fireMesh) set.fireMesh.visible = on;
}

export function sayuTick(rt) {
  const d = rt.def, me = rt.player?.u;
  if (!d || !me || !rt.world?.addClash || d.town || d.dojo || d.duel || d.mapCastle || d.flatOnlineOk || d.noSayu || rt.world.def?.flatOnlineOk) return;
  if (OFF()) return;
  // 戦ごとの口 def.sayu.on(rt)（12/07 クラウドか K781 山崎）：翼を立て始める時（山崎は中国大返しの道行き＝段の前に斬り合いを立てない）。無い戦は前のまま
  if (d.sayu?.on && !d.sayu.on(rt)) return;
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
  // 組み合う所の土煙（暗い朝・霧の中でも塊が分かるように。三秒に一度・見える組の翼だけ・雨では立てない）
  if (!(rt.world.rainLevel > 0.4 || (rt.world.wetness || 0) > 0.5) && !(rt.prelude && rt.prelude !== 'done')) {
    for (const s of S.sets) if (s.shown) for (const q of s.dust) { try { rt.world.dustCloud?.(q.x + (Math.random() - 0.5) * W_CLASH * 0.6, q.z + (Math.random() - 0.5) * 6, true, true); } catch (e) { /* 煙が無くても戦は続く */ } }
  }
  if (near < Math.max(40, (S.D0 || 90) * 0.6) || S.sets.length >= MAX_SETS || rt.flags.quiet) return;
  try { buildSet(rt, me, S); } catch (e) { if (!S.err) { S.err = 1; console.warn('K781 左右の軍勢', e); } }
}
