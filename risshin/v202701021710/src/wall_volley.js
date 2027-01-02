// P7（K427・kaito 11/20「塀の上から明智の鉄砲隊が一斉に撃つ」「鉄砲を持って何もしない者を無くす」・全戦共通）
//   城と寺の塀・櫓の射手の一斉射と、塀の全周に並ぶ攻め手の旗をまとめた部品。
//   手本は真田丸の撃ってくる所（b_k11_sanadamaru.js：塀の裏の台・櫓に据えた撃ち手＝u.perch/u.tower・keepReal）。
//   ① wallShooters(rt, o)：決めた塀の線の上に撃ち手（鉄砲と弓）を据える（動かず・間引かれず、その場で撃つ）
//   ② wallVolleyTick(rt, dt, walls)：塀の上・櫓・塀ぎわ七m の鉄砲と弓の組を「構え」→「放て」で揃えて撃たせる。
//      弓は構えの声で一斉に番え、二秒余り後の鉄砲の放ちと同じ一瞬に離す（煙と音が塀の線にそろって上がる）
//   ③ wallFlagRing(rt, walls, faction)：塀の外の全周（塀から六〜九m）に攻め手の幟を二〜四本の組で立てる（描く回数+2）
//   城攻め共通（siege_feel.js）から毎コマ呼ぶ。def.noWallVolley の戦（真田丸＝ほめた物の撃ち方を変えない）は②を止め、
//   def.noWallFlagRing の戦（本能寺＝K425 の桔梗の幟が先にある）は③を立てない。
import * as THREE from 'three';
import { enemyGroup, allyGroup } from './bhelp.js';
import { nobori, castleMat } from './props.js';
import { groundAt } from './floors.js';
import { realHit } from './k708_real_death.js';
const VR_OFF = /[?&]osk1228vr=0(&|$)/.test(globalThis.location?.search || '');
// 12/12 F18（重さ d11・若い世代の作り捨ての一位）：撃ち手の置き直し（下の o.follow）は 6 秒ごとに塀の通しの位置を 3m おきに at(L) で引く。
//   設楽原は同じ柵（369 区画・3,172m）を九つの組が別々に引き、三コマ続けて一コマ 1,000〜5,300 回・3〜11ms、呼ぶたびに [区画, 割合] の並びを作り、
//   区画を引き算で進む輪の数も箱になっていた（6 秒で 17MB）。同じ式・同じ順の引き算のまま、モジュールの一つの関数（最適化が組の間で共に効く）と
//   使い回しの入れ物で答える（答えの区画と割合は前と同じ数）。既定入り（?f18wv=0 で前）
const F18WV = typeof location === 'undefined' || !/[?&]f18wv=0(&|$)/.test(location.search);   // 12/12 司令塔の認めで既定入り（?f18wv=0 で前）
const _wvAt = { s: null, f: 0 };
function wvAt(segs, lens, L) {
  for (let i = 0, n = segs.length; i < n; i++) { if (L <= lens[i] || i === n - 1) { _wvAt.s = segs[i]; _wvAt.f = Math.min(1, L / lens[i]); return _wvAt; } L -= lens[i]; }
  _wvAt.s = undefined; _wvAt.f = 0; return _wvAt;
}
import { inViewSpot } from './spawn_sight.js';
const RS26OWN = !(typeof location !== 'undefined' && /[?&]rs26own=0(&|$)/.test(location.search));
const F91IE = typeof location !== 'undefined' && /[?&]f91ie=1(&|$)/.test(location.search);   // 12/28 F91 K1687：家の決まらない城方の鉄砲衆が織田の紋になる→戦の側の家に（既定切）
// 12/11 JPjoy mission_match（kaito_play_1211 の15・19「目の前で湧く」）：据え直し・継ぎ足しの撃ち手を、今の画面に見えている塀の上には出さず、見えている者は消さない。?k1211wv=0 で前
const K1211WV = !(typeof location !== 'undefined' && /[?&]k1211wv=0(&|$)/.test(location.search));
const seenAt = (rt, x, z) => K1211WV && inViewSpot(rt, x, z, 1.5);

const K1212WQ_OFF = typeof location !== 'undefined' && /[?&]k1212wq=0\b/.test(location.search);
// 12/12 F41（司令塔：小田原の塀に梯子なしで張り付く足軽）：④ の撃ち手は塀の内 0.7m・天端の一m 下に据えるが、足もとに床が無く、
//   板塀・柵の所では地面から一〜二m 上の宙に立つ（城の内から見ると塀の板に張り付いて浮く）。12/13 既定入り（?f41wall=0 で前の通り）：
//   ①描いた足もと（地面・土塁の盛り・桟敷）が足の高さの〇・五m 下より低い塀の区画には据えず、足もとのある区画（土塁・櫓の所）へ寄せる（人数は同じ）。
//   ②城が本人の側の戦（withCastle の team が本人の側・北条 h02 の小田原など）は、塀の裏でなく城の外の寄せ手の列（塀から八m 外・城を向く）に同じ人数を据える。
//   撃つ数・据える回数・時刻は変えない。
const F41WALL_OFF = typeof location !== 'undefined' && /[?&]f41wall=0\b/.test(location.search);
const F41WALL = () => (typeof window !== 'undefined' && window.__apx && 'f41wall' in window.__apx) ? !!window.__apx.f41wall : !F41WALL_OFF;   // 12/13 既定入り（K582 関所 8022dd9b6e7 で 218 戦通）・?f41wall=0 で前の通り
// 足もとの高さ：地面と床の層（floors.js の deck・坂）。前は画面の形へ下向きに当てていたが、城の大きな束に当てると一度に一〜三秒掛かった（箕作・小谷の関所）
function drawnFloorY(rt, x, z, y) { const g = groundAt(rt.world, x, z, y); return g > y + 0.05 ? rt.world.heightAt(x, z) : g; }   // 足より上の床（塀の天端の床など）は足もとに数えない（12/13 根来の築地塀）
const FUMI_G = {}, _fm2 = new THREE.Matrix4(), _fq2 = new THREE.Quaternion(), _fe2 = new THREE.Euler(), _fp2 = new THREE.Vector3(), _fs2 = new THREE.Vector3();
const rr = (x, z, k) => { const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.7) * 43758.5453; return v - Math.floor(v); };
const segDist = (x, z, s) => {
  const [ax, az, bx, bz] = s, dx = bx - ax, dz = bz - az;
  const f = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * f, z - az - dz * f);
};
const K487RF_OFF = typeof location !== 'undefined' && /[?&]k487rf=0\b/.test(location.search);
const shooter = (u) => u.alive && !u.isStruct && !u.sidearm && !u.fleeing && (u.type === 'gun' || u.type === 'bow');

// ① 塀の線の上に撃ち手を据える。
//   o.segs: [[ax,az,bx,bz], ...] 塀の線。o.face(x,z) → 撃つ向き（ラジアン）。o.top(x,z) → 足もとの高さ（塀の上なら地＋塀の高さ）
//   o.skip(x,z) → 真なら据えない所。o.n: 人数（鉄砲と弓を o.bow の割合で混ぜる）。o.team（1＝敵・0＝味方）・o.faction・o.name。o.until() が真になれば消える
export function wallShooters(rt, o) {
  const segs = o.segs.filter((s) => Math.hypot(s[2] - s[0], s[3] - s[1]) > 2);
  if (!segs.length) return null;
  const n = Math.max(2, o.n | 0), nb = Math.round(n * (o.bow ?? 0.3)), ng = n - nb;
  const lk = o.look ? { o: { ...o.look } } : {};   // o.look：その家の具足と旗（佐和山の石田の紺など）
  const list = [{ type: 'gun', n: ng, ...lk }, ...(nb ? [{ type: 'bow', n: nb, ...lk }] : [])];
  const s0 = segs[0], a0 = { x: (s0[0] + s0[2]) / 2, z: (s0[1] + s0[3]) / 2 };
  const go = { team: o.team ?? 1, faction: o.faction, name: o.name || '塀の上の鉄砲衆', anchor: a0, fixed: true, facing: 0, width: 4, aggro: 0, noRout: true };
  // 12/12 クラウドさ（重さ・全戦）：K826 の塀の裏の撃ち手（九〜十二人）を一コマで組み 19〜20ms（越前一向）→一コマ二人ずつ組み、出たその場で塀の上へ据える（units.js queueSpawn・?k1212wq=0 で前）
  //   12/12 クラウド本能寺の持ち主：o.queue でも同じ小分けにする（本能寺の塀の上の鉄砲衆十六人を一コマで組み 403ms・_f19 207秒）
  const wq = !K1212WQ_OFF && (o.k826 || o.queue) && n > 3 && rt.army.queueSpawn;
  let place = null, pend = null;
  const g = (go.team === 1 ? enemyGroup : allyGroup)(rt, wq ? { ...go, queue: (gg) => place && place(gg, true) } : go, list);
  // 塀の長さに比べて人を割り振り、線の上に間を散らして据える（等間に並べると人形の列に見える）
  const lens = segs.map((s) => Math.hypot(s[2] - s[0], s[3] - s[1])), tot = lens.reduce((a, b) => a + b, 0);
  // 塀の長さの通しの位置に、人ごとに少しずつ散らして割り振る（短い区画がたくさんある塀でも全周に散る）
  const at = (L) => { for (let i = 0; i < segs.length; i++) { if (L <= lens[i] || i === segs.length - 1) return [segs[i], Math.min(1, L / lens[i])]; L -= lens[i]; } };
  const put = (u, k, m) => {
    let x, z;
    if (o.spots && o.spots[k]) [x, z] = o.spots[k];   // o.spots：据える所を決めて渡す（follow の入れ替え）
    else {
      let L = tot * (k + 0.3 + rr(k, tot, 3) * 0.4) / m, s, f;
      // o.skip(x,z)：門の上・乗り越え口など、据えない所は線に沿って少しずらす
      for (let tries = 0; tries < 8; tries++, L = (L + 2.5) % tot) { [s, f] = at(L); if (!o.skip || !o.skip(s[0] + (s[2] - s[0]) * f, s[1] + (s[3] - s[1]) * f)) break; }
      x = s[0] + (s[2] - s[0]) * f; z = s[1] + (s[3] - s[1]) * f;
    }
    const y = o.top(x, z);
    u.pos.set(x, y, z); u.perch = { x, y, z }; u.perchVat = true;
    u.heading = o.face(x, z); u.speed = u.run = 0; u.keepReal = true;
  };
  if (wq) {
    // 出た順の k 番目に、散らした番（鉄砲と弓が塀の上で混ざる）の据え場を割る。そろった時は出し終わりの足場の置き直しの後に据え直す
    const m = n, ord = [...Array(m).keys()].sort((a, b) => rr(a, m, 2) - rr(b, m, 2));
    let k = 0;
    g.onEachSpawn = (u) => { put(u, ord[k++ % m], m); };
    place = (gg, done) => {
      if (!done) return;
      gg.onEachSpawn = null;
      for (const u of gg.units) if (u.perch) { u.pos.set(u.perch.x, u.perch.y, u.perch.z); u.heading = o.face(u.perch.x, u.perch.z); u.speed = u.run = 0; }
      if (pend) { pend.pend = false; pend.n0 = gg.units.length; pend.moveT = pend.wantMove ? 0 : 6; }
    };
  } else {
    const us = g.units.slice().sort((a, b) => rr(a.id, 1, 2) - rr(b.id, 1, 2));
    us.forEach((u, k) => put(u, k, us.length));
  }
  g.p7 = true; g.keepReal = true; if (o.k826) g.k826 = true;   // K826：城方の塀の裏の共通の撃ち手（④）
  // o.follow() → 戦の今の所（多くは本人）。塀が長い時は、そこから四十五m より遠い撃ち手を、十二〜四十m の塀の上へ移す（遠い塀の上で的を持たずに立つ者を無くす）
  if (o.until || o.follow) {
    const q = { g, until: o.until || (() => false), o, segs, lens, tot, at, moveT: 6, n0: wq ? 0 : g.units.length, pend: !!wq };
    (rt._p7Until || (rt._p7Until = [])).push(q);
    if (wq) pend = q;
  }
  return g;
}

// ② 揃えた一斉射。walls は守り手の塀・櫓の struct（seg を持つ）の並び。
export function wallVolleyTick(rt, dt, walls) {
  const A = rt.army, st = rt._p7 || (rt._p7 = { scanT: 0, groups: [], next: {}, fire: [] });
  // 役目の済んだ撃ち手を消す（本能寺：寺を出た後に塀の上に残さない）
  if (rt._p7Until && rt._p7Until.length) for (let i = rt._p7Until.length - 1; i >= 0; i--) {
    const q = rt._p7Until[i];
    if (!q.until()) continue;
    for (const u of q.g.units) if (u.alive && !u.gone) { try { A.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
    rt._p7Until.splice(i, 1);
  }
  if (rt._p7Until) for (const q of rt._p7Until) if (q.o.follow && !q.pend && (q.moveT -= dt) <= 0) {
    q.moveT = 6;
    const fp = q.o.follow(); if (!fp) continue;
    const live = q.g.units.filter((u) => u.alive && u.perch);
    // o.refill：撃たれて六割を切ったら、梯子で塀に上がる次の撃ち手を足す（回数まで）
    if (q.o.refill > 0 && live.length < q.n0 * 0.6) { q.o.refill--; const sk = q.o.skip; wallShooters(rt, { ...q.o, n: q.n0 - live.length, refill: 0, skip: (x, z) => (sk && sk(x, z)) || seenAt(rt, x, z) }); }
    const far = live.filter((u) => Math.hypot(u.pos.x - fp.x, u.pos.z - fp.z) > 45 && !seenAt(rt, u.pos.x, u.pos.z));
    if (!far.length) continue;
    const spots = [];
    if (F18WV) {
      // 12/12 F18：同じコマ・同じ柵（区画の物が全部同じ）・同じ起点なら、前の組が引いた塀の上の位置（x・z）をそのまま使う（同じ式・同じ足し算の順で求めた同じ数）
      const L0 = rr(fp.x, fp.z, 4) * 3, M = st.wvM || (st.wvM = { t: NaN, segs: null, tot: NaN, L0: NaN, n: 0, xs: new Float64Array(0), zs: new Float64Array(0) });
      let same = M.t === rt.t && M.tot === q.tot && M.L0 === L0 && M.segs && M.segs.length === q.segs.length;
      if (same && M.segs !== q.segs) for (let i = 0; i < q.segs.length; i++) if (M.segs[i] !== q.segs[i]) { same = false; break; }
      if (!same) {
        const cap = Math.ceil(q.tot / 3) + 2;
        if (M.xs.length < cap) { M.xs = new Float64Array(cap); M.zs = new Float64Array(cap); }
        let k = 0;
        for (let L = L0; L < q.tot; L += 3) { const A = wvAt(q.segs, q.lens, L), sg = A.s, f = A.f; M.xs[k] = sg[0] + (sg[2] - sg[0]) * f; M.zs[k] = sg[1] + (sg[3] - sg[1]) * f; k++; }
        M.t = rt.t; M.segs = q.segs; M.tot = q.tot; M.L0 = L0; M.n = k;
      }
      for (let k = 0; k < M.n; k++) {
        const x = M.xs[k], z = M.zs[k], d = Math.hypot(x - fp.x, z - fp.z);
        if (d < 12 || d > 40 || (q.o.skip && q.o.skip(x, z)) || seenAt(rt, x, z) || live.some((u) => Math.hypot(u.pos.x - x, u.pos.z - z) < 2.5)) continue;
        spots.push([x, z]);
      }
    } else for (let L = rr(fp.x, fp.z, 4) * 3; L < q.tot; L += 3) {
      const [s, f] = q.at(L), x = s[0] + (s[2] - s[0]) * f, z = s[1] + (s[3] - s[1]) * f, d = Math.hypot(x - fp.x, z - fp.z);
      if (d < 12 || d > 40 || (q.o.skip && q.o.skip(x, z)) || seenAt(rt, x, z) || live.some((u) => Math.hypot(u.pos.x - x, u.pos.z - z) < 2.5)) continue;
      spots.push([x, z]);
    }
    spots.sort((a, b) => rr(a[0], a[1], 5) - rr(b[0], b[1], 5));
    // 遠い者を一息に飛ばさず（飛びは bot が見張る）、遠い者は下ろし（消し）、同じ数を近い塀の上に上げる
    const n = Math.min(far.length, spots.length);
    if (n < 2) continue;
    for (const u of far.slice(0, n)) { try { A.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
    wallShooters(rt, { ...q.o, n, refill: 0, spots: spots.slice(-n), bow: far.slice(0, n).filter((u) => u.type === 'bow').length / n });
  }
  // K487（kaito 11/20「攻める側も守る側も鉄砲でバンバン撃ち合う。寄せ手も竹束の陰から撃ち返す。弾が当たれば双方が倒れる」）：
  //   守り手の一斉射と同じ間で、塀へ七十m 内の寄せ手の鉄砲が揃って撃ち返す（真田丸も。ほめた守り手の撃ち方は変えない）
  //   12/19 kaito2 毎時（K487 の続き）：塀の名が「曲輪・丸・館・郭」の城（箕作・八王子・岐阜の居館など）は上の walls が空で、寄せ手が四分の間一度も撃ち返さなかった
  //   （_k487_uchiai.mjs：箕作 据13・撃ち返し0／八王子 据9・0／岐阜 据2・0）。K826 が撃ち手を据えた囲いの線（rt._k826.walls）を守り手の塀として撃ち返す。?k487rf=0 で前
  const rfW = (walls && walls.length) || K487RF_OFF ? walls : ((rt._k826 && rt._k826.walls) || walls);
  if ((st.rfT = (st.rfT ?? 5) - dt) <= 0) { st.rfT = 6 + Math.random() * 2; returnFire(rt, rfW); }
  if (rt.def.noWallVolley) return;
  if ((st.scanT -= dt) <= 0) {
    st.scanT = 10;
    const segs = (walls || []).filter((s) => s.alive && s.seg).map((s) => s.seg);
    st.groups = [];
    for (const g of A.groups) {
      if (g.routed || !g.count || g.isPlayerSquad || g.civ || (g.salvoOnly && !g.p7)) continue;
      let n = 0, near = 0, fixed = 0;
      for (const u of g.units) if (shooter(u)) { n++; if (u.perch || u.tower) fixed++; if (u.perch || u.tower || segs.some((s) => segDist(u.pos.x, u.pos.z, s) < 7)) near++; }
      // 打って出る・退く組は塀の守りに数えない（据えた撃ち手の組は下知に関わらず数える）
      const moving = !fixed && /^(attack|assault|charge|flee|retreat|path|move)$/.test(g.order || '');
      if (n >= 2 && near * 2 >= n && !moving) { g.p7 = true; st.groups.push(g); }
      else if (g.p7 && !rt._p7Until?.some((q) => q.g === g)) { g.p7 = false; g.salvoOnly = false; }
    }
    for (const g of st.groups) if (g.units.some((u) => u.type === 'gun')) g.salvoOnly = true;
  }
  // 放ち（構えから二秒余り後）
  for (let i = st.fire.length - 1; i >= 0; i--) {
    const f = st.fire[i];
    if (A.time < f.at) continue;
    st.fire.splice(i, 1);
    let shots = 0;
    for (const g of f.groups) {
      if (!g.count || g.routed) continue;
      g.salvoAt = (g.salvoAt || 0) + 1;
      for (const u of g.units) {
        const ok = u.alive && u.type === 'gun' && !u.sidearm && !u.reload && !(u.cd > 0) && u.gunAmmo !== 0 && u.target && u.target.alive;
        u.salvoAt = ok ? g.salvoAt : null; if (ok) shots++;
      }
      g.fire = true; g.holdFire = false;
    }
    if (shots >= 3 && f.c) A.play('volley', f.c, Math.min(1.4, 0.7 + shots * 0.06));
  }
  // 構え：組ごとの陣営で、撃てる的を持つ者がいれば号令。弓はここで一斉に番える
  for (const team of [0, 1]) {
    if ((st.next[team] = (st.next[team] ?? 3 + Math.random() * 2) - dt) > 0) continue;
    const gs = st.groups.filter((g) => g.team === team && g.count && !g.routed);
    let x = 0, z = 0, m = 0;
    for (const g of gs) for (const u of g.units) {
      if (!shooter(u)) continue;
      // 的を持たずに立つ撃ち手（持ち場で待つ aggro 0 の組など）には、届いて見える近い敵を渡す（鉄砲を持って何もしない者を無くす・K427）
      if ((!u.target || !u.target.alive || u.target.isStruct) && !u.atk) {
        const r = Math.min(u.range || 60, 70);
        const e = A.nearestEnemy(u, r, (q) => !q.isStruct && !q.noTarget && !q.civ && !q.fleeing && Math.hypot(q.pos.x - u.pos.x, q.pos.z - u.pos.z) > 4 && !A.hiddenBehind(u, q));
        if (e) u.target = e;
      }
      if (!u.target || !u.target.alive || u.target.isStruct) continue;
      const d = Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z);
      if (d > 4 && d < (u.range || 60) * 1.05) { x += u.pos.x; z += u.pos.z; m++; }
    }
    if (!m) { st.next[team] = 1; continue; }
    st.next[team] = 6.5 + Math.random() * 1.5;
    const c = { x: x / m, z: z / m };
    for (const g of gs) if (g.units.some((u) => u.type === 'bow')) g.bowT = A.time;
    const P = rt.player.u;
    if (P && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 90) A.play(rt.def.scriptedBattleCries ? 'soldier_fire' : 'eshout', c, 0.55);
    st.fire.push({ at: A.time + 2.05, groups: gs, c });
  }
}

// K487：寄せ手の撃ち返し。塀・櫓の上に出た守り手（u.perch・u.tower、塀ぎわ三m の撃ち手）へ、塀から七十m 内の寄せ手の鉄砲（十二挺まで）が
//   揃って放つ（筒先の煙・音）。当たりは一斉射ごとに守り手一人まで（六挺からは六割・足りなければ三割の見込み）。守り手の組は半ばより減らさない（撃ってくる所を消さない）
const K0102RK = typeof location === 'undefined' || !/[?&]k0102rk=0(&|$)/.test(location.search);
function returnFire(rt, walls) {
  const A = rt.army, segs = (walls || []).filter((s) => s.alive && s.seg).map((s) => s.seg);
  if (!segs.length || !A || !A.units) return;
  const wt = walls[0].team;
  const D = [], G = [];
  for (const u of A.units) {
    if (!u.alive || u.gone || u.dying || u.isStruct || u.fleeing || u.downed) continue;
    if (u.team === wt) { if (u.perch || u.tower || (shooter(u) && segs.some((q) => segDist(u.pos.x, u.pos.z, q) < 3))) D.push(u); }
    else if (u.type === 'gun' && !u.isPlayer && !u.sidearm && !u.woundOut && !u.mounted) G.push(u);
  }
  if (!D.length || G.length < 2) return;
  const sh = [];
  for (const u of G) {
    if (sh.length >= 12) break;
    let best = null, bd = 70;
    for (const v of D) { const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z); if (d < bd && d > 6) { bd = d; best = v; } }
    if (best) sh.push([u, best]);
  }
  const st = rt._p7 || {}; st.rfG = G.length; st.rfS = sh.length;
  if (sh.length < 2) return;
  st.rfV = (st.rfV || 0) + 1;
  let cx = 0, cz = 0; const P0 = rt.player && rt.player.u;
  for (const [u, v] of sh) {
    const dx = v.pos.x - u.pos.x, dz = v.pos.z - u.pos.z, d = Math.hypot(dx, dz) || 1;
    // 寄せ手の的と向きには触らない（11/21 act bot：真田丸の④で的を持った先手が前線の整理の下知で動かず刻限に）
    // 1/2 kaito2 フル丙（docs/specs/k0102_uchikaeshi_kemuri.md・自動の目 1/2「上田 27 秒 本陣の煙が画の中央を塞ぐ」）：この撃ち返しは見た目だけの一斉射で、
    //   本人の組の鉄砲が選ばれると、幅 6〜8m・十数秒残る煙の幕が本人の 6〜10m（カメラのすぐ前）に立ち、寄せる間の画を塞いだ。
    //   本人の 12m 内の撃ち手だけは火皿ほどの小さな煙（0.35）にする（撃っている事は見える・離れた備の煙の幕は前のまま・本物の弾の煙は触らない）。?k0102rk=0 で前
    const nearP = K0102RK && P0 && Math.hypot(u.pos.x - P0.pos.x, u.pos.z - P0.pos.z) < 12;
    A.smoke(u.pos.x + dx / d * 1.2, u.pos.y + 1.45, u.pos.z + dz / d * 1.2, dx / d, dz / d, nearP ? 0.35 : 0.8);
    cx += u.pos.x; cz += u.pos.z;
  }
  const c = { x: cx / sh.length, z: cz / sh.length }, P = rt.player && rt.player.u;
  if (!P || Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 120) A.play('volley', c, Math.min(1.2, 0.5 + sh.length * 0.05));
  if (Math.random() > (sh.length >= 6 ? 0.6 : 0.3)) return;
  for (let k = 0; k < sh.length; k++) {
    const [u, v] = sh[(k + Math.floor(Math.random() * sh.length)) % sh.length];
    const g = v.group;
    if (!v.alive || v.invuln || v.mustLive || v.name || v.type === 'busho') continue;
    if (g) { g._rfN0 = g._rfN0 || g.units.length; if (g.units.filter((q) => q.alive).length <= g._rfN0 * 0.5) continue; }
    // osk1228vr（12/28 15:05 UTC クラウド b_osaka 持ち主・紙 docs/specs/osk1228vr_1228.md）：撃ち返しは本物の鉄砲（煙と音を出した u）の一発。
    //   K708 の当たりの道の印が無く倒しが止められ、撃つ者のいない櫓の鉄砲が命0のまま立ち続けた（真田丸 act bot 1421：止められた倒し116・うち一人に71）。全戦で本物の当たりに（?osk1228vr=0 で前）
    if (!VR_OFF) realHit(A, () => A.damage(v, v.maxHp * 0.9, u, { kind: 'gun', pierce: true }));
    else A.damage(v, v.maxHp * 0.9, u, { kind: 'gun', pierce: true });
    st.rfK = (st.rfK || 0) + 1;
    break;
  }
}

// ④ K826（kaito 12/07「城攻めは鉄砲と矢が敵味方で無数に撃ち合う。今は敵から鉄砲が来ない」・城攻めの全戦）：
//   城方の塀・櫓・門の線の内側（塀の裏の足場）に、城方の本物の鉄砲衆と弓衆を据える。据える所は本人の十二〜四十m の塀（①の follow）で、
//   本人が城へ寄るにつれて近い塀へ移る。撃つのは②の一斉射と兵の撃ち方のまま（撃ち手のいない所から弾・煙は出ない・K745）。
//   戦が自分で塀の撃ち手を本人の近くに据えている間（真田丸・本能寺・佐和山の枡形など）は足さない。def.noAutoWallGuns の戦も足さない。?k826=0 で前
const K1211WV_OFF = typeof location !== 'undefined' && /[?&]k1211wv=0\b/.test(location.search);
// 12/14 kaito「突然敵が生まれるのはやめて、ちゃんと布陣図通りに布陣」：城方の塀の裏の撃ち手は開戦の時から塀の全周に据えて動かさない（本人の近くへの据え直し＝消して出し直す・撃たれた後の継ぎ足し・据え直しの三度はしない）。?k1214edge=0 で前
const K1214WV = !(typeof location !== 'undefined' && /[?&]k1214edge=0\b/.test(location.search));
export const K826_OFF = typeof location !== 'undefined' && /[?&]k826=0\b/.test(location.search);
// 12/12 クラウド 越前一向の持ち主（重さ・_f19_hikkakari 越前一向 20.3秒＝『塀の裏の城方の鉄砲衆』九人を一コマで作り A.addUnit 21ms・コマ 46ms）：
//   十二人を四人ずつ三コマに分けて据える（二つ目からは前の組の撃ち手の二・五m 内を避ける＝重ならない）。人数・鉄砲と弓の割り・据え直しの回数は同じ。?k826chunk=0 で前
const K826CHUNK = !(typeof location !== 'undefined' && /[?&]k826chunk=0\b/.test(location.search));
export function autoWallGuns(rt, dt, team0, gates = []) {
  const P = rt.player && rt.player.u, A = rt.army;
  if (K826_OFF || rt.def.noAutoWallGuns || rt.def.noWallVolley || !P || !P.alive) return;
  const st = rt._k826 || (rt._k826 = { t: 0, made: 0, scanT: 0, walls: [] });
  if (st.pend) {   // 分けて据える残り（一コマに一組）
    const q = st.pend;
    if (q.left > 0 && !rt.over && q.o.segsAlive()) {
      const n = Math.min(4, q.left); q.left -= n;
      const g2 = wallShooters(rt, { ...q.o, n });
      const r = g2 && rt._p7Until && rt._p7Until.find((x) => x.g === g2); if (r) r.moveT = 0;
    } else q.left = 0;
    if (q.left <= 0) st.pend = null;
  }
  if ((st.t -= dt) > 0) return;
  st.t = 2;
  // 城方の囲いの線：塀・石垣・櫓・柵と、曲輪の縄（名が曲輪・丸・館の線）。門と木戸は撃ち手を据えない（寄せの口）
  if ((st.scanT -= 2) <= 0) {
    st.scanT = 12;
    const team = team0 != null ? team0 : 1 - P.team;
    st.team = team;
    const castle = A.structs.some((s) => s.alive && s.seg && s.team === team && (s.castleWall || /丸|曲輪|郭|塀|石垣|櫓|門/.test(s.name || '')));   // castleWall：曲輪の名で建つ塀（岐阜の居館・砦など・castle_plan）
    // 01/02 RS0102-26（kaito2 フル の claude/k2-0102-Fs-umadashi から、この直しだけを今の main へ・紙 docs/specs/rs0102_26_jijo_teppo.md）：本人が守る城（def.castleTeam が本人の側）の塀は、
    //   共通の作りで持ち主が 1（敵）の線として建つ。そのため守る戦（鉢形・小田原 h02/h04・碓氷 h13 など）でも、本人の城の塀の裏に敵の鉄砲衆が据わり、本人の背へ撃っていた。本人の城には据えない。?rs26own=0 で前
    const ownCastle = RS26OWN && rt.def.castleTeam != null && rt.def.castleTeam === P.team && team !== P.team;
    st.walls = !castle || team === P.team || ownCastle ? [] : A.structs.filter((s) => s.alive && s.seg && s.team === team && !s.noTarget && (s.castleWall || /塀|石垣|櫓|柵|丸|曲輪|郭|館|土塁/.test(s.name || '')) && !/門|木戸/.test(s.name || '') && Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) > 2.5);
  }
  const team = st.team, segs = st.walls.filter((s) => s.alive);
  if (segs.length < 3) return;
  // 据えた組（①の follow で寄せ直すと新しい組になる）が一人でも生きていれば足さない
  if (A.groups.some((g) => g.k826 && g.units.some((u) => u.alive))) return;
  if (st.made >= (K1214WV ? 1 : 3)) return;   // 撃ち倒されたら据え直す（三度まで・K1214 は一度だけ）
  let near = 1e9;
  for (const s of segs) near = Math.min(near, segDist(P.pos.x, P.pos.z, s.seg));
  if (near > 75 && !(K1214WV && (rt.t || 0) < 15)) return;   // K1214：開戦の前（始めの十五秒）は本人が遠くても据える
  // 戦が自分で据えた城方の撃ち手（u.perch・u.tower）が本人の五十m 内に六人いれば足さない
  let own = 0;
  for (const u of A.units) if (u.alive && u.team === team && shooter(u) && (u.perch || u.tower) && !(u.group && u.group.k826) && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 50) own++;
  if (own >= 6) return;
  // 塀の内向き：同じ名の線（一つの曲輪の縄）の真ん中から外へ向く側の逆。足場は線から〇・七m 内、足もとは塀の天端の一m 下（胸から上が塀の上に出る）
  const cen = new Map();
  for (const s of segs) { const k = s.name || ''; const c = cen.get(k) || { x: 0, z: 0, n: 0 }; c.x += (s.seg[0] + s.seg[2]) / 2; c.z += (s.seg[1] + s.seg[3]) / 2; c.n++; cen.set(k, c); }
  const inner = segs.map((s) => {
    const [ax, az, bx, bz] = s.seg, len = Math.hypot(bx - ax, bz - az), c = cen.get(s.name || '');
    let nx = -(bz - az) / len, nz = (bx - ax) / len;
    if (((ax + bx) / 2 - c.x / c.n) * nx + ((az + bz) / 2 - c.z / c.n) * nz > 0) { nx = -nx; nz = -nz; }   // 内向き
    return { s, seg: [ax + nx * 0.7, az + nz * 0.7, bx + nx * 0.7, bz + nz * 0.7], nx, nz };
  });
  // 12/12 F41 ②：本人の城の塀なら、城の外の寄せ手の列へ（塀から八m 外・城を向く）
  //   12/12 夜：決まった種の入切で、外の列（a）は撃った回数・当ては増えたが、倒れた味方が減り（7→5）初めの当てが遅れた（1.7→16.6 秒）＝揃わないので、
  //   本人の城の戦は ?f41wall の対象から外す（前の通り）。外の列は ?f41wallout=1 を足した時だけ（試し用）
  const ownC = rt.def.castleTeam != null && rt.def.castleTeam === P.team;
  const f41out = ownC && F41WALL() && typeof location !== 'undefined' && /[?&]f41wallout=1\b/.test(location.search);
  const f41w = F41WALL() && (!ownC || f41out);   // 12/12 夜五：鉢形の違いは床を作る時の乱数のずれ（three の uuid）と分かり、決まった乱数で作るようにしたので戻した
  //   (a) 12/12 司令塔：外の列は塀から二十〜三十m の、塀越しに撃てる高い所（区画ごとに二十・二十四・二十八・三十m の歩ける所で地面の一番高い所）
  if (f41out) for (const q of inner) { const [ax, az, bx, bz] = q.s.seg, mx = (ax + bx) / 2, mz = (az + bz) / 2; let bo = 20, by = -1e9;
    for (const o of [20, 24, 28, 30]) { const x = mx - q.nx * o, z = mz - q.nz * o, y = rt.world.heightAt(x, z); if (rt.world.walkable && !rt.world.walkable(x, z, y)) continue; if (y > by) { by = y; bo = o; } }
    q.seg = [ax - q.nx * bo, az - q.nz * bo, bx - q.nx * bo, bz - q.nz * bo]; }
  // 12/12 F41 ①：足もとに描いた床の無い区画（板塀・柵の宙）を外す（三つ未満になるなら外さない）
  let use = inner;
  if (f41w && !f41out) {
    const ok = inner.filter((q) => { const [ax, az, bx, bz] = q.s.seg; let good = 0;
      for (const f of [0.25, 0.5, 0.75]) { const x = q.seg[0] + (q.seg[2] - q.seg[0]) * f, z = q.seg[1] + (q.seg[3] - q.seg[1]) * f, y = A.wallTop(q.s, ax + (bx - ax) * f, az + (bz - az) * f) - 1.0; if (y - drawnFloorY(rt, x, z, y) < 0.5) good++; }
      return good >= 2; });
    st.f41 = { segs: inner.length, kept: ok.length };
    // 12/12 夜三：寄せ（足もとのある区画だけに据える）は、木芽で撃った回数 818→476・初めの当て 39→230 秒と敵が弱まったので取りやめ、どの城も据え場はそのままで床を描く
    // 12/12 司令塔（u04）：寄せ先が無い城は、撃ち手が立つ板塀の区画の内側に武者走りの床（幅一m・天端の一m 下）と支えの柱を描く（土塁の上には置かない・一つの Mesh）
    //   形・材を作ると three の uuid（Math.random）を引く＝戦の乱数がずれる。床を作る間は決まった乱数に差し替える（12/12 司令塔：入切で戦の流れをずらさない）
    //   12/13：後から建つ・後から並びに入る塀の区画（根来の築地塀など）にも、並びに入った時に床を足す（区画ごとに一度だけ）
    const built = st.f41built || (st.f41built = new Set()), todo = inner.filter((q) => !built.has(q.s));
    if (todo.length) { const r0 = Math.random; let sx = 20251212 + built.size; Math.random = () => ((sx = (sx * 1103515245 + 12345) >>> 0) / 4294967296); try { st.f41floor = true; const okS = new Set(ok), bM = [], pM = [];
      for (const q of todo) { built.add(q.s); if (okS.has(q)) continue; const [ax, az, bx, bz] = q.s.seg, len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len, rot = Math.atan2(tx, tz);
        for (let d = 0; d < len - 0.2; d += 2.5) { const L = Math.min(2.5, len - d), f = (d + L / 2) / len, wx = ax + (bx - ax) * f, wz = az + (bz - az) * f, y = A.wallTop(q.s, wx, wz) - 1.0;
          const cx = wx + q.nx * 0.7, cz = wz + q.nz * 0.7, gy = rt.world.heightAt(cx, cz);
          // 12/12 夜六：片の真ん中だけで見ると、盛り土の斜面にかかる片が切れて撃ち手が板の外に立った（小谷・木芽）。片の両端と真ん中のどこかが 0.3m 以上浮けば置く
          { let mx = y - gy; for (const e of [-1, 1]) { const ex = cx + tx * e * L / 2, ez = cz + tz * e * L / 2; mx = Math.max(mx, A.wallTop(q.s, wx + tx * e * L / 2, wz + tz * e * L / 2) - 1.0 - rt.world.heightAt(ex, ez)); } if (mx < 0.3) continue; }
          const yA = A.wallTop(q.s, wx - tx * L / 2, wz - tz * L / 2) - 1.0, yB = A.wallTop(q.s, wx + tx * L / 2, wz + tz * L / 2) - 1.0;   // 12/12 夜七：片を天端の傾きに沿わせる（坂の片で撃ち手が板より 0.5m 上に立った・小谷）
          // 12/13 d11 の重さ：片ごとに BoxGeometry を作って一つに束ねていたのを（設楽原の 369 区画で一コマ 72ms）、使い回しの箱一つの InstancedMesh（板・柱の二つ）に。描く形は同じ
          bM.push([cx, (yA + yB) / 2 - 0.04, cz, -Math.atan2(yB - yA, L), rot, L + 0.02]);
          for (const sd of [-1, 1]) { const px = cx + tx * sd * (L / 2 - 0.15) + q.nx * 0.35, pz = cz + tz * sd * (L / 2 - 0.15) + q.nz * 0.35, pg = rt.world.heightAt(px, pz), ph = y - 0.08 - pg + 0.1;
            if (ph > 0.1) pM.push([px, pg - 0.1 + ph / 2, pz, ph]); } } }
      if (bM.length) {
        if (!FUMI_G.box) { const mk = () => { const g = new THREE.BoxGeometry(1, 1, 1), n = g.attributes.position.count, c = new Float32Array(n * 3); for (let k = 0; k < n; k++) { c[k * 3] = 0.2; c[k * 3 + 1] = 0.15; c[k * 3 + 2] = 0.1; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; }; FUMI_G.box = mk(); }   // 城の板（castleMat wood は頂点の色で色を付ける）と同じ古い木の色
        const wm = castleMat('wood') || new THREE.MeshStandardMaterial({ color: 0x6b5238, roughness: 0.9 });
        const mkI = (list, fn) => { const m = new THREE.InstancedMesh(FUMI_G.box, wm, list.length); list.forEach((e, k) => { fn(e); m.setMatrixAt(k, _fm2); }); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.name = 'f41musha'; m.raycast = () => {}; m.userData.noFreeze = true; m.userData.noMerge = true; m.userData.f41skip = true; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); rt.scene.add(m); return m; };
        mkI(bM, (e) => { _fe2.set(e[3], e[4], 0, 'YXZ'); _fq2.setFromEuler(_fe2); _fm2.compose(_fp2.set(e[0], e[1], e[2]), _fq2, _fs2.set(1.0, 0.08, e[5])); });
        if (pM.length) mkI(pM, (e) => { _fm2.compose(_fp2.set(e[0], e[1], e[2]), _fq2.identity(), _fs2.set(0.12, e[3], 0.12)); });
        st.f41floorN = (st.f41floorN || 0) + bM.length + pM.length; } } finally { Math.random = r0; } }
  }
  const near0 = (x, z) => { let b = use[0], bd = 1e9; for (const q of use) { const d = segDist(x, z, q.seg); if (d < bd) { bd = d; b = q; } } return b; };
  const gateAt = [...gates.map((g) => ({ x: g.x, z: g.z })), ...A.structs.filter((s) => s.alive && s.seg && s.team === team && /門|木戸/.test(s.name || '')).map((s) => ({ x: (s.seg[0] + s.seg[2]) / 2, z: (s.seg[1] + s.seg[3]) / 2 }))];
  const foe = A.groups.find((g) => g.team === team && !g.civ && g.faction && g.count);
  const N = 12, n1 = K826CHUNK ? 4 : N;
  // 分けた組どうしが同じ塀の所に重ならない（据える時と、本人の近くへ寄せ直す時の両方で o.skip が見られる）
  const takenBy = (x, z) => K826CHUNK && A.groups.some((g2) => g2.k826 && g2.units.some((u) => u.alive && u.perch && Math.hypot(u.pos.x - x, u.pos.z - z) < 2.5));
  const o826 = {
    team, faction: foe ? foe.faction : (F91IE ? rt.def?.sides?.[team === 1 ? 'b' : 'a']?.faction : undefined), name: '塀の裏の城方の鉄砲衆', n: n1, bow: 0.25, k826: true,
    segs: use.map((q) => q.seg),
    top: (x, z) => { if (f41out) return rt.world.heightAt(x, z); const q = near0(x, z), [ax, az, bx, bz] = q.s.seg; const f = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2 || 1))); return A.wallTop(q.s, ax + (bx - ax) * f, az + (bz - az) * f) - 1.0; },
    face: (x, z) => { const q = near0(x, z); return f41out ? Math.atan2(q.nx, q.nz) : Math.atan2(-q.nx, -q.nz); },
    skip: (x, z) => gateAt.some((p) => Math.hypot(x - p.x, z - p.z) < 6) || seenAt(rt, x, z) || takenBy(x, z) || (f41out && rt.world.walkable && !rt.world.walkable(x, z, rt.world.heightAt(x, z))),
    // 12/11 クラウドせ：深手（命四割未満）の本人が退いても撃ち手が塀を移って背から撃ち続けた（岩石城 段4・act bot 303秒）→深手の間は塀を移らない（据えた所から撃つだけ・退けば届きの外へ出られる）。?k1211wv=0 で前
    follow: K1214WV ? null : () => { const u = rt.player.u; if (!u || !u.alive) return null; if (!K1211WV_OFF && u.maxHp > 0 && u.hp / u.maxHp < 0.4) return null; return u.pos; },
    refill: K1214WV ? 0 : 2,
    until: () => rt.over || !segs.some((s) => s.alive),
  };
  const g = wallShooters(rt, o826);
  if (!g) return;
  st.made = (st.made || 0) + 1;
  if (n1 < N) st.pend = { left: N - n1, o: { ...o826, segsAlive: () => segs.some((s) => s.alive) } };
  // 据えた時は塀の全周に散る。始めの一息で本人の十二〜四十m の塀へ寄せる（①の follow）
  const q = rt._p7Until && rt._p7Until.find((r) => r.g === g); if (q) { q.moveT = 0; q.wantMove = true; }
}

// ③ 塀の外の全周に攻め手の幟。walls（守り手の塀の struct）の外へ、塀から六〜九m に二〜四本の組で立てる。
export function wallFlagRing(rt, walls, faction, gates = []) {
  const W = rt.world, segs = walls.filter((s) => s.seg && Math.hypot(s.seg[2] - s.seg[0], s.seg[3] - s.seg[1]) > 3);
  if (!segs.length || !faction) return null;
  let cx = 0, cz = 0;
  for (const s of segs) { cx += (s.seg[0] + s.seg[2]) / 2; cz += (s.seg[1] + s.seg[3]) / 2; }
  cx /= segs.length; cz /= segs.length;
  const pts = [];
  for (const s of segs) {
    const [ax, az, bx, bz] = s.seg, len = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / len, tz = (bz - az) / len;
    let nx = -tz, nz = tx;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }   // 外向き＝塀の真ん中から離れる側
    const h0 = W.heightAt(mx, mz);
    for (let d = 2 + rr(ax, az, 11) * 5; d < len - 2;) {
      const k = 2 + Math.floor(rr(ax + d, az + d, 12) * 3);
      for (let i = 0; i < k && d < len - 1; i++, d += 1.4 + rr(ax + d, az, 13) * 1.8) {
        const off = 6 + rr(ax + d, az + i, 14) * 3;
        const x = ax + tx * d + nx * off, z = az + tz * d + nz * off, y = W.heightAt(x, z);
        if (Math.abs(y - h0) > 4 || (W.walkable && !W.walkable(x, z, y))) continue;   // 崖の下・堀の水・壁の中には立てない
        if (Math.hypot(x - cx, z - cz) < Math.hypot(mx - cx, mz - cz)) continue;
        if (segs.some((q) => q !== s && segDist(x, z, q.seg) < 4)) continue;          // 隣の曲輪の塀の内側には立てない
        if (gates.some((g) => Math.hypot(x - g.x, z - g.z) < 9)) continue;             // 門の前（寄せの道）は空ける
        pts.push([x, z, rr(x, z, 15), Math.atan2(nx, nz)]);
      }
      d += 6 + rr(ax + d, az, 16) * 8;
    }
  }
  if (!pts.length) return null;
  pts.sort((a, b) => rr(a[0], a[1], 17) - rr(b[0], b[1], 17));
  if (pts.length > 120) pts.length = 120;
  // 12/04 F06（K391・K470 の続き・kaito「旗と竿は必ず持つ兵に。兵のいない旗は出さない」）：前は幟の束（InstancedMesh）を地に並べ、持つ兵のいない幟が塀の外に立っていた。
  //   一本ずつ props.js の nobori() で作り、場の幟の一覧（noboriAll）へ入れる＝orphan_flags.js が同じ家の兵に持たせ、持つ兵のいない幟は隠す。描くのは今の幟の束（flagBatchDraw）のまま
  const grp = new THREE.Group();
  for (const [x, z, j, yaw] of pts) {
    const g = nobori(W, x, z, faction, 6.4);
    g.rotation.set((j - 0.5) * 0.12, yaw + (rr(x, z, 18) - 0.5) * 0.7, (rr(x, z, 19) - 0.5) * 0.12);
    grp.add(g);
  }
  rt.scene.add(grp);
  rt._p7ringN = pts.length; return { grp, n: pts.length };
}
// 12/12 F18（?f18wv の確かめ用・戦の中では使わない）：組ごとに、前の形（q.at）と後の形（wvAt）で塀の上の位置の並びを作り、一つずつ比べる
export function __f18wvCheck(rt, fp) {
  let n = 0, diff = 0;
  for (const q of rt._p7Until || []) {
    const L0 = rr(fp.x, fp.z, 4) * 3;
    for (let L = L0; L < q.tot; L += 3) {
      const [s, f] = q.at(L), A = wvAt(q.segs, q.lens, L);
      const x0 = s[0] + (s[2] - s[0]) * f, z0 = s[1] + (s[3] - s[1]) * f, x1 = A.s[0] + (A.s[2] - A.s[0]) * A.f, z1 = A.s[1] + (A.s[3] - A.s[1]) * A.f;
      n++; if (!Object.is(x0, x1) || !Object.is(z0, z1)) diff++;
    }
  }
  return { n, diff };
}
