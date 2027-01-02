// 戦の定義で使う共通の道具（battles.js と、戦ごとの b_*.js から使う）
import * as THREE from 'three';
import { palisade, stumps, makeSimpleBatch, finalizeSimpleBatch } from './props.js';
import { GENERALS } from './units_data.js';
import { scenario } from './state.js';
import { mixFor, C1_OFF } from './army_mix.js';
import { MEM_TIGHT } from './settings.js';
import { k712FarSpot, inFrameSpot, inViewSpot } from './spawn_sight.js';
import { waveGate } from './wave_gather.js';
import { marchWay } from './michi_auto.js';
import { jikanScale } from './k780_jikan.js';
import { rangedList } from './yari_mae.js';
import { vatPreLook } from './crowd_vat.js';
import { COATS, buildHorse } from './units_model.js';   // 12/09 kaito 関ヶ原「弓・鉄砲を今の3倍に」（?yarimae=0 で前）
import { softSteps } from './setup_steps.js';
import { drainSteps } from './setup_steps.js';
import { REALCAP_Q } from './device_tier.js';
import { finalizeSimpleBatchK } from './props.js';

export const gauss = (x, z, cx, cz, s) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / s);

// 数を日本語の数詞に（1500→千五百、15000→一万五千）。兵力の差の札で使う
const KANJI_D = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
export function jpNum(n) {
  n = Math.round(n);
  if (n <= 0) return '0';
  const man = Math.floor(n / 10000), rest = n % 10000;
  const four = (x) => {
    if (x <= 0) return '';
    const sen = Math.floor(x / 1000), hya = Math.floor(x / 100) % 10, ju = Math.floor(x / 10) % 10, ichi = x % 10;
    let s = '';
    if (sen) s += (sen > 1 ? KANJI_D[sen] : '') + '千';
    if (hya) s += (hya > 1 ? KANJI_D[hya] : '') + '百';
    if (ju) s += (ju > 1 ? KANJI_D[ju] : '') + '十';
    if (ichi) s += KANJI_D[ichi];
    return s;
  };
  return (man ? four(man) + '万' : '') + four(rest);
}
// 兵力の差を数の札で見せる（長篠城で始めた物を、戦の定義の兵数から共通で出す。kaito 10/2）
// ally・enemy は戦の定義が持つ数（実際に出す本物の数ではなく、史実・設定の総数）
export function strengthBanner(rt, ally, enemy) {
  rt.banner('兵力の差', `味方 ${jpNum(ally)}、敵 ${jpNum(enemy)}`);
}

// 深手の大将はこの戦の間、奥で手当てを続ける。短時間で傷を治して戦列へ戻さない。
// 史実の接触を進行条件にしている者だけ、呼び出し側で例外を明示する。
export function guardRecover(rt, u, dt, o = {}) {
  if (!u || !u.alive || !u.invuln || !u.woundOut) return;
  if (!u._recov) {
    u._recov = true;
    if (o.line) rt.say(o.line[0], o.line[1], o.line[2] ?? 3);
  }
  if (!o.historicalReturn) return;
  const heal = o.heal ?? 0.04, back = o.back ?? 0.85;
  u.hp = Math.min(u.maxHp, u.hp + u.maxHp * heal * dt);
  if (u.hp >= u.maxHp * back && u.noTarget) {
    u._recov = false; u.noTarget = false; u.woundOut = null;
    if (o.backLine) rt.say(o.backLine[0], o.backLine[1], o.backLine[2] ?? 2.5);
  }
}

// 近い（20m 以内）・傷ついた本物の兵の頭上に、小さな体力の棒を出す（InstancedMesh 一つ。kaito 10/2）
// 味方は青、敵は赤。設定 K.hpBars が false の時は呼び出し側で update を止めれば消える
export function hpBarSystem(rt, cap = 48) {
  const geo = new THREE.PlaneGeometry(0.8, 0.1);
  geo.translate(0.4, 0, 0);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: true, transparent: true, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(geo, mat, cap);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
  mesh.count = 0;
  mesh.frustumCulled = false;
  rt.scene.add(mesh);
  const dummy = new THREE.Object3D();
  const ALLY = new THREE.Color(0x4fd0ff), ENEMY = new THREE.Color(0xff5a3c);
  const NEAR2 = 400;   // 20m
  return {
    mesh,
    dispose() { rt.scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); },
    update(groups) {
      const P = rt.player.u.pos;
      const yaw = (rt.player.yaw || 0) + (rt.player.camYawOff || 0);
      const rx = Math.cos(yaw), rz = -Math.sin(yaw);
      let n = 0;
      for (let gi = 0; gi < groups.length && n < cap; gi++) {
        const g = groups[gi];
        if (!g || !g.units) continue;
        for (let i = 0; i < g.units.length && n < cap; i++) {
          const u = g.units[i];
          if (!u.alive || u.hp >= u.maxHp || u.hp <= 0 || u.type === 'dummy' || u.type === 'porter') continue;
          const dx = u.pos.x - P.x, dz = u.pos.z - P.z;
          if (dx * dx + dz * dz > NEAR2) continue;
          const ratio = Math.max(0.03, u.hp / u.maxHp);
          dummy.position.set(u.pos.x - rx * 0.4, (u.pos.y || 0) + 2.05, u.pos.z - rz * 0.4);
          dummy.rotation.set(0, yaw, 0);
          dummy.scale.set(ratio, 1, 1);
          dummy.updateMatrix();
          mesh.setMatrixAt(n, dummy.matrix);
          const c = u.team === 0 ? ALLY : ENEMY;
          mesh.instanceColor.setXYZ(n, c.r, c.g, c.b);
          n++;
        }
      }
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
  };
}

// 援兵・伏兵の出る位置は戦の定義が決めた場所を保つ。視線で反対側へ移さない。
// K1228（kaito 12/27「敵が急に目の前にスポーン禁止。ちゃんと遠くから進軍してきて軍勢対軍勢の激突したい」「城の外に兵がいるのおかしい」）：
//   foe（{ facing, cas }）を渡した時だけ、pos（持ち場）の代わりに立てる「見えない所」を返す＝敵の組の皆が通る一つの出所（enemyGroupK）。
//   野の組：本人→持ち場の先 120m〜（k712FarSpot）→ 組の背（布陣の奥・敵の本陣の側）・八方の 90〜170m で、本人から 95m より遠く・画面の枠の外か霧の奥・
//   歩ける・持ち場との間に塀が無く道も歩ける所。城の側の組（foe.cas＝その曲輪の多角形）：同じ曲輪の内だけ。無ければ null（元の所）。?k1228spawn=0 で前
const K1228 = !(typeof location !== 'undefined' && /[?&]k1228spawn=0\b/.test(location.search));
const T7ZA = !/[?&]t7za=0(&|$)/.test(globalThis.location?.search || '');   // 12/29：既定で入・?t7za=0 で前。小谷の通し 旗あり 4 勝 0 敗・旗なし 2 勝 2 敗（12/28 の「旗あり 0 勝 2 敗」は二本だけの揺れで、負けた段は銃座が黙った後）
const K1228_NEAR = 80, K1228_CAS = 45;
function k1228In(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi + 1e-9) + xi) c = !c; }
  return c;
}
// 持ち場 p に一番近い、その側（team）の城の曲輪：{ poly, d（縁まで・内なら 0）, x, z（縁の一番近い点） }。城の無い戦・相手の城は null
function k1228Cas(rt, p, team) {
  const L = rt._k1228cas; if (!L || !p) return null;
  let best = null;
  for (const c of L) {
    if (c.team !== team) continue;
    for (const poly of c.polys) {
      if (k1228In(poly, p.x, p.z)) return { poly, d: 0, x: p.x, z: p.z };
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const ax = poly[j][0], az = poly[j][1], dx = poly[i][0] - ax, dz = poly[i][1] - az, t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1e-9)));
        const x = ax + dx * t, z = az + dz * t, d = Math.hypot(p.x - x, p.z - z);
        if (!best || d < best.d) best = { poly, d, x, z };
      }
    }
  }
  return best;
}
// (x, z) が城のどれかの曲輪の内か（縁の外 1.5m まで＝隣り合う曲輪の継ぎ目）
function k1228Any(rt, x, z) {
  for (const c of rt._k1228cas || []) for (const poly of c.polys) {
    if (k1228In(poly, x, z)) return true;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const ax = poly[j][0], az = poly[j][1], dx = poly[i][0] - ax, dz = poly[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 1.5) return true;
    }
  }
  // 三回目：曲輪と曲輪をつなぐ口・通路（向かい合う二つの口が 22m 内・幅 3.5m）も城の内（岐阜の二の丸⇔上台所⇔本丸。奥の曲輪の新手が口を抜けて下りて来る道）
  for (const c of rt._k1228cas || []) { const G = c.gaps || [];
    for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) {
      const ax = G[i][0], az = G[i][1], dx = G[j][0] - ax, dz = G[j][1] - az, L2 = dx * dx + dz * dz; if (L2 > 484) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L2 || 1e-9)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 3.5) return true;
    } }
  return false;
}
function k1228Mid(poly) { let x = 0, z = 0; for (const q of poly) { x += q[0]; z += q[1]; } return { x: x / poly.length, z: z / poly.length }; }
// 曲輪の外の持ち場を、一番近い縁の内（塀・石垣の内側 4m〜）へ
function k1228Into(c) {
  const m = k1228Mid(c.poly), dx = m.x - c.x, dz = m.z - c.z, L = Math.hypot(dx, dz) || 1;
  for (const k of [4, 6, 9, 14]) { if (k > L) break; const q = { x: c.x + dx / L * k, z: c.z + dz / L * k }; if (k1228In(c.poly, q.x, q.z)) return q; }
  return k1228In(c.poly, m.x, m.z) ? m : null;
}
// 持ち場 p から曲輪 c（k1228Cas の返り）の内へ移すと、高さが K1228_H より変わるか
const K1228H = !(typeof location !== 'undefined' && /[?&]k1228h=0\b/.test(location.search)), K1228_H = 8;
function k1228Cliff(rt, p, c) {
  const q = k1228Into(c), H = rt.world?.heightAt ? (o) => rt.world.heightAt(o.x, o.z) : null;
  return !!(q && H && Math.abs(H(q) - H(p)) > K1228_H);
}
// 城の守り手の組の並び（持ち場の一人ずつの立ち所 slotPos）が曲輪の縁の外へはみ出す時、持ち場を曲輪の真ん中へ寄せ（四分の一ずつ）、それでも出るなら間を一割ずつ詰める（1.1m まで）。
//   岐阜の二の丸（20×18m）で「木造長政の隊」27 人の立ち所が南の石垣の外（z −12〜−16）に出ていた。構える組だけ・歩かせている間は触らない
function k1228Fit(g, poly) {
  try {
    if (!g || !g.slotPos || !g.anchor || g.order !== 'hold' || g._k712Walk || g.formation === 'ring') return;
    const n = Math.max(g.count || 0, g.initial || 0); if (n < 2) return;
    const m = k1228Mid(poly), o = {};
    const edge = (x, z) => { let d = 1e9; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const ax = poly[j][0], az = poly[j][1], dx = poly[i][0] - ax, dz = poly[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
    for (let pass = 0; pass < 8; pass++) {
      let out = 0;
      for (let i = 0; i < n; i++) { g.slotPos(i, n, o); if (!k1228In(poly, o.x, o.z) || edge(o.x, o.z) < 1) out++; }
      if (!out) return;
      if (pass % 2 === 0) g.anchor = { x: g.anchor.x + (m.x - g.anchor.x) * 0.25, z: g.anchor.z + (m.z - g.anchor.z) * 0.25 };
      else if (g.spacing > 1.1) g.spacing = Math.max(1.1, g.spacing * 0.9);
    }
  } catch (e) { /* 並びを読めない組はそのまま */ }
}
// 一人ずつの置き場（o.x・o.z）を書いた名簿は、組ごと同じだけずらす（隊列の形はそのまま）
function k1228Shift(list, dx, dz) {
  if (!Array.isArray(list) || !(dx || dz)) return list;
  return list.map((e) => (e && e.o && (Number.isFinite(e.o.x) || Number.isFinite(e.o.z))) ? { ...e, o: { ...e.o, ...(Number.isFinite(e.o.x) ? { x: e.o.x + dx } : {}), ...(Number.isFinite(e.o.z) ? { z: e.o.z + dz } : {}) } } : e);
}
// 敷石の無い曲輪（麓の居館・柵の砦＝floor:false）も含めて、(x, z) が城の塀・柵の内か（縁の外 2m まで。me_gate の数えと同じ）
function k1228All(rt, x, z) {
  for (const c of rt._k1228cas || []) for (const poly of c.all || []) {
    if (k1228In(poly, x, z)) return true;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const ax = poly[j][0], az = poly[j][1], dx = poly[i][0] - ax, dz = poly[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1e-9)));
      if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 2) return true;
    }
  }
  return false;
}
// K1228 三回目：地形の陰（山の肩・一段高い曲輪の縁・石垣の段）。カメラから (x,z) に立つ組の頭（地面+1.9m）までの線が、真ん中と四方 d の五点とも途中の地面の下を通る時だけ「見えない」。
//   spawn_sight.js の inViewSpot は建物の箱の陰だけを見るので、八王子の冠木門の内（曳橋の袂から見上げる石段の上の平場）や尾根の向こうも「映る」と数えていた
function k1228Terr(rt, x, z, d = 6, top = 1.9) {
  const cam = rt.camera, W = rt.world; if (!cam || !W?.heightAt) return false;
  const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z;
  for (const [a, b] of [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]]) {
    const px = x + a, pz = z + b, ty = W.heightAt(px, pz) + top, L = Math.hypot(cx - px, cz - pz);
    let hid = false;
    for (let s = 2; s < L - 1 && !hid; s += 1.5) { const k = s / L; if (W.heightAt(px + (cx - px) * k, pz + (cz - pz) * k) > ty + (cy - ty) * k + 0.3) hid = true; }
    if (!hid) return false;
  }
  return true;
}
export const k1228View = (rt, x, z, r = 10, top = 1.9) => inViewSpot(rt, x, z, r) && !k1228Terr(rt, x, z, r * 0.6, top);   // 建物の陰でも地形の陰でもなく、画面に見える所か
const k1228Tally = (rt) => rt.flags && (rt.flags._k1228 || (rt.flags._k1228 = { calls: 0, n: 0, seen: 0, near: 0, moved: 0, movedN: 0, stay: 0, casIn: 0, casInN: 0, exSeen: 0, exNear: 0, bad: [] }));
export const K1756R = typeof location === 'undefined' || /[?&]k1756r=1(&|$)/.test(location.search);   // 12/29 既定は切：main が進んだ後の比べ（比叡山 main 949・959秒／入 990〜1295秒、伏見の倒れ main 2/4／入 3/3）で得が言えない。?k1756r=1 で入
function footClear(rt, a, b) {
  // 細い水路・溝（足して 6m まで）は兵が自分でよけて渡るので、歩ける道に数える。長島の寄せ手の道は計 0〜3m、比叡山の谷は計 12〜56m（12/29 K1756-41。一点でも塞がると見た版は、長島で寄せ手が遠回りして本人の討ちが 46 → 5）
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 1.5);
  let shut = 0;
  for (let i = 1; i < n; i++) if (rt.world?.walkable?.(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n) === false && (shut += L / n) > 6) return false;
  return true;
}
// 持ち場（15m 内）を通る道を両方へ辿り、道のり 90〜220m・本人から 95m より遠い・画面の枠の外の所（塀・門を越えたらそこまで）
function roadSpot(rt, pos, dP, wall, lim, B) {
  let best = null, bl = Infinity;
  for (const R of rt.world?.def?.paths || rt.def?.paths || []) {   // 道は地形の定め（def.terrain → world.def）にある
    if (!Array.isArray(R) || R.length < 2 || !Array.isArray(R[0])) continue;
    let near = 15, at = -1;
    for (let i = 0; i < R.length; i++) { const d = Math.hypot(R[i][0] - pos.x, R[i][1] - pos.z); if (d < near) { near = d; at = i; } }
    for (let i = 0; i + 1 < R.length; i++) {   // 角と角の間を通る道
      const ax = R[i][0], az = R[i][1], vx = R[i + 1][0] - ax, vz = R[i + 1][1] - az, L2 = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((pos.x - ax) * vx + (pos.z - az) * vz) / L2));
      const d = Math.hypot(ax + vx * t - pos.x, az + vz * t - pos.z); if (d < near) { near = d; at = i; }
    }
    if (at < 0) continue;
    for (const way of [1, -1]) {
      let px = pos.x, pz = pos.z, len = 0, shut = false;
      for (let i = way > 0 ? at + 1 : at; i >= 0 && i < R.length && len < 220 && !shut; i += way) {
        const L = Math.hypot(R[i][0] - px, R[i][1] - pz), n = Math.max(1, Math.ceil(L / 8)), ox = px, oz = pz;
        for (let k = 1; k <= n && !shut; k++) {
          const q = { x: ox + (R[i][0] - ox) * k / n, z: oz + (R[i][1] - oz) * k / n }; len += L / n;
          try { shut = !!rt.army?.wallBetween?.({ x: px, z: pz }, -1, q); } catch (e) { shut = true; }
          px = q.x; pz = q.z;
          const cost = len + (dP(q) < 120 ? 1000 : 0);   // 本人から 120m より遠い所を先に（K712）。無い時だけ 95m まで
          if (shut || len < 90 || len > 220 || cost >= bl) continue;
          if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || (B && !(Math.abs(q.x) <= B.xw && q.z >= B.zn && q.z <= B.zs))) continue;
          if (dP(q) < K1228_NEAR + 15 || rt.world?.walkable?.(q.x, q.z) === false || inFrameSpot(rt, q.x, q.z, 14)) continue;
          best = q; bl = cost;
        }
      }
    }
  }
  return best;
}
// 段の寄せの出所 from から at まで、足元の坂・谷・川で真っ直ぐ歩けない時の替え（at を通る道の先 → at から見えない所 → 元のまま）
export function reachSpot(rt, from, at) {
  if (!K1756R || !rt.player?.u?.pos || (rt.t || 0) < 6 || Math.hypot(from.x - at.x, from.z - at.z) < 25 || footClear(rt, from, at)) return from;
  const q = hiddenFrom(rt, at, {});
  return q || from;
}
export function hiddenFrom(rt, pos, foe = null) {
  if (!foe || !K1228 || !pos) return pos;
  const P = rt.player?.u?.pos; if (!P) return null;
  const dP = (q) => Math.hypot(q.x - P.x, q.z - P.z);
  const wall = (q) => { try { return !!rt.army?.wallBetween?.(pos, -1, q); } catch (e) { return true; } };
  if (foe.cas) {
    // 城の側：同じ曲輪の内で、本人から 80m より遠く・画面の枠の外の所（真ん中・角へ寄せた点を遠い順に）
    const poly = foe.cas.poly, m = k1228Mid(poly), cand = [m];
    for (const v of poly) for (const k of [0.45, 0.75]) cand.push({ x: m.x + (v[0] - m.x) * k, z: m.z + (v[1] - m.z) * k });
    cand.sort((a, b) => dP(b) - dP(a));
    // 80m より遠い所が無い狭い曲輪は、画面の枠の外で 30m より遠い所（背の側・建物の向こうから歩いて来る）
    // 12/28 13:40 UTC クラウド 有岡の持ち主（act bot --mobile 1318：終の逆寄せの波が戦の選んだ出所 (-291,-43) でなく、大きい惣構えの同じ曲輪の一番遠い点＝本人から九百十八m に組まれ、
    //   百五秒歩いて着く前に刻が尽き、二波目も六百三十五m 先から歩いて届かず締まった＝終の段の討5）：戦が def.k1228CasCap（m）を書いた時だけ、同じ曲輪の候補を持ち場からその距離の内に限る。
    //   書かない戦は前のまま（全戦の数は変わらない）
    const capD = rt.def?.k1228CasCap || Infinity;
    for (const near of [K1228_NEAR, 30]) for (const q of cand) if (dP(q) >= near && Math.hypot(q.x - pos.x, q.z - pos.z) <= capD && k1228In(poly, q.x, q.z) && rt.world?.walkable?.(q.x, q.z) !== false && !inFrameSpot(rt, q.x, q.z, 12) && !wall(q)) return q;
    // 同じ曲輪に無ければ、同じ城の別の曲輪（奥の曲輪）で、持ち場との間に塀・門を挟まず道も歩ける所（遠い順）
    const oth = [];
    for (const c of rt._k1228cas || []) for (const p2 of c.polys) { if (p2 === poly) continue; const m2 = k1228Mid(p2); oth.push(m2); for (const v of p2) oth.push({ x: m2.x + (v[0] - m2.x) * 0.6, z: m2.z + (v[1] - m2.z) * 0.6 }); }
    oth.sort((a, b) => dP(b) - dP(a));
    for (const near of [K1228_NEAR, 30]) for (const q of oth) {
      if (dP(q) < near || Math.hypot(q.x - pos.x, q.z - pos.z) > 140 || rt.world?.walkable?.(q.x, q.z) === false || inFrameSpot(rt, q.x, q.z, 12) || wall(q)) continue;
      // 道の全部が城の曲輪の内（石垣は wallBetween に入らないので、曲輪の外の斜面を真っすぐ歩かせると石垣の下に貼り付いて残る＝岐阜「木造長政の隊」が北の石垣の外 (-55,11)・(-52,19) に百秒）
      let walk = true;
      for (let i = 1; i < 16 && walk; i++) { const wx = q.x + (pos.x - q.x) * i / 16, wz = q.z + (pos.z - q.z) * i / 16; if (rt.world?.walkable?.(wx, wz) === false || !k1228Any(rt, wx, wz)) walk = false; }
      if (walk) return q;
    }
    // それも無い狭い城（八王子の御主殿・岐阜の二の丸）：同じ曲輪の内で、画面の枠の中でも建物（御殿・櫓・蔵）の陰に組の頭まで隠れる所（inViewSpot＝門や建物の戸口から歩み出る形・12/05 司令塔）
    for (const k of [0, 12, 20, 30, 42]) for (let i = 0; i < (k ? 12 : 1); i++) cand.push({ x: pos.x + Math.cos(i * Math.PI / 6) * k, z: pos.z + Math.sin(i * Math.PI / 6) * k });
    cand.sort((a, b) => dP(b) - dP(a));
    // 12/28 14:20 UTC クラウド 有岡の持ち主（act bot --mobile 1410：終の三波目が出所 (-268,25) でなく本人から八百六十六m に組まれ百五秒歩いた）：
    //   この最後の候補にも初めの曲輪の遠い点（m・角）が残っていて、上限 capD を見ずに一番遠い点を返していた。同じ上限を掛ける（書かない戦は Infinity で前のまま）
    for (const q of cand) if (dP(q) >= 30 && Math.hypot(q.x - pos.x, q.z - pos.z) <= capD && k1228In(poly, q.x, q.z) && rt.world?.walkable?.(q.x, q.z) !== false && !k1228View(rt, q.x, q.z, 10) && !wall(q)) return q;
    return null;
  }
  const far = k712FarSpot(rt, pos);
  // 12/29 K1756-36・-41（比叡山 横川：後の寄せ手が谷向こう・崖の上に立ち 250〜430 秒着かない）：道の途中は 10m おきにしか見ておらず、間の細い谷・切岸を見落としていた。
  //   見つけた所が一・五m おきでも歩ける時だけ使い、どこも歩けない山の戦は、持ち場を通る道（def.paths）の先の見えない所に立てる。道も無ければ今までの所。?k1756r=1 の時だけ
  let loose = null, left = 12;
  const good = (q) => { if (!K1756R) return true; loose ||= q; return left-- > 0 && footClear(rt, q, pos); };
  if (far && !inFrameSpot(rt, far.x, far.z, 14) && good(far)) return far;
  const half = rt.world?.half || 1e9, lim = Math.min(rt.world?.def?.moveLim || rt.def?.moveLim || 176, half - 4) - 22, B = rt.def?.reserveBox;
  const dirs = [];
  if (Number.isFinite(foe.facing)) dirs.push([-Math.sin(foe.facing), -Math.cos(foe.facing)]);   // 組の背＝布陣の奥
  { const dx = pos.x - P.x, dz = pos.z - P.z, L = Math.hypot(dx, dz); if (L > 3) dirs.push([dx / L, dz / L]); }
  for (let i = 0; i < 8; i++) dirs.push([Math.cos(i * Math.PI / 4), Math.sin(i * Math.PI / 4)]);
  // 遠い所（本人から 95m〜）が塀・川・端で取れない狭い戦場は、画面の枠の外の 45m〜（k が 60・40・25 の段）まで
  for (const k of [110, 140, 90, 170, 60, 40, 25]) for (const [ux, uz] of dirs) {
    const q = { x: pos.x + ux * k, z: pos.z + uz * k };
    if (Math.abs(q.x) > lim || Math.abs(q.z) > lim || (B && !(Math.abs(q.x) <= B.xw && q.z >= B.zn && q.z <= B.zs))) continue;
    if (dP(q) < (k >= 90 ? K1228_NEAR + 15 : 45) || rt.world?.walkable?.(q.x, q.z) === false || wall(q)) continue;
    let walk = true;
    for (let i = 1; i < 12 && walk; i++) if (rt.world?.walkable?.(q.x + (pos.x - q.x) * i / 12, q.z + (pos.z - q.z) * i / 12) === false) walk = false;
    if (!walk || inFrameSpot(rt, q.x, q.z, 14) || !good(q)) continue;
    return q;
  }
  if (loose) return roadSpot(rt, pos, dP, wall, lim, B) || loose;
  // 山の上の狭い曲輪・社の脇（八王子の本丸・八王子権現）：持ち場の周り 15〜60m で、本人から 30m より遠く、画面の枠の外か建物の陰（inViewSpot）の歩ける所（遠い順）
  { const ring = [];
    for (const k of [60, 45, 32, 22, 15]) for (let i = 0; i < 12; i++) ring.push({ x: pos.x + Math.cos(i * Math.PI / 6) * k, z: pos.z + Math.sin(i * Math.PI / 6) * k });
    ring.sort((a, b) => dP(b) - dP(a));
    for (const q of ring) {
      if (dP(q) < 30 || Math.abs(q.x) > lim || Math.abs(q.z) > lim || rt.world?.walkable?.(q.x, q.z) === false || k1228View(rt, q.x, q.z, 10) || wall(q)) continue;
      let walk = true;
      for (let i = 1; i < 8 && walk; i++) if (rt.world?.walkable?.(q.x + (pos.x - q.x) * i / 8, q.z + (pos.z - q.z) * i / 8) === false) walk = false;
      if (walk) return q;
    } }
  return null;
}

// o.fixed は既存の戦の定義との互換のために残す。持ち場はどの隊も動かさない。
// o.ambush: true を付けると、見つかって動き出す（敵に気付く・u.target が付く）までしゃがんで旗を倒した姿で待つ（army_anim.js の u._crouch）
// 兵の割合（kaito 10/28 の表・army_mix.js）：槍だけの大きな組（足軽 8 人から）の一部を、後ろの列の鉄砲と弓に。
//   鉄砲は戦の年で（稲生・桶狭間は少なく、長篠から表どおり）。鉄砲・弓を既に持つ組・名のある者・o.keep・def.keepMix は替えない。人数の合計は変えない
// 11/7 kaito（全戦）：家ごとの兵の作り。島津・伊達・織田・雑賀・明智は鉄砲が多い、武田は騎馬が多い、毛利・細川は弓が多い。
//   家（faction）か旗（flag）の名で引く。戦の定義が鉄砲・弓・騎馬を自分で決めた組はそのまま
const CLAN_MIX = {
  shimazu: { gun: 0.12 }, date: { gun: 0.12 }, oda: { gun: 0.06 }, saika: { gun: 0.25 }, akechi: { gun: 0.1 },
  takeda: { cav: 0.75 }, akazonae: { cav: 0.75 },
  mori: { bow: 0.2 }, hosokawa: { bow: 0.2 },
};
function clanOf(g) { return CLAN_MIX[g?.faction] || CLAN_MIX[g?.flag] || null; }
function mixList(rt, list, ally, g = null) {
  if (!Array.isArray(list) || rt.def?.keepMix || list.some((e) => e && (e.type === 'gun' || e.type === 'bow'))) return list;
  // K291：通常は鉄砲数％・弓三％。家の割合は加算せず下限にし、鉄砲を集めた戦と指定済みの隊を優先する。
  const clan = clanOf(g), m = mixFor(rt.def?.key), gr = Math.max(m.gun * (ally ? 1 : 0.9), clan?.gun || 0), br = Math.max(m.bow, clan?.bow || 0);
  const out = [];
  for (const e of list) {
    if (!e || e.type !== 'ashigaru' || !(e.n >= (C1_OFF ? 8 : 1)) || (e.o && (e.o.name || e.o.keep))) { out.push(e); continue; }
    if (C1_OFF) { const g0 = e.o?.noGun ? 0 : Math.round(e.n * gr), b0 = Math.round(e.n * br); out.push({ ...e, n: e.n - g0 - b0 }); if (g0) out.push({ ...e, type: 'gun', n: g0 }); if (b0) out.push({ ...e, type: 'bow', n: b0 }); continue; }
    // youken C1（kaito 12/03「飛び道具が少ない」）：八人より小さな足軽の行（待つ備の手本は一人ずつの行）と、八〜十二人の組の丸めで、
    //   敵の鉄砲・弓が0人の備ばかりだった（桶狭間の今川の備 四十二人に一人もいない）。端数を同じ側の次の行へ持ち越し、表の割合どおりに混ぜる
    const cr = rt._mixCarry || (rt._mixCarry = [{ g: 0, b: 0 }, { g: 0, b: 0 }]), c = cr[ally ? 0 : 1];
    const fg = e.o?.noGun ? 0 : e.n * gr + c.g, fb = e.n * br + c.b;   // o.noGun：鉄砲を持たせない兵（比叡山の僧兵・kaito 11/9）
    const ng = Math.min(Math.floor(fg + 1e-6), e.n), nb = Math.min(Math.floor(fb + 1e-6), e.n - ng);
    if (!e.o?.noGun) c.g = fg - ng; c.b = fb - nb;
    if (e.n - ng - nb > 0) out.push({ ...e, n: e.n - ng - nb });
    if (ng) out.push({ ...e, type: 'gun', n: ng });
    if (nb) out.push({ ...e, type: 'bow', n: nb });
  }
  return out;
}
// 騎馬隊（十八の7・BZ「騎馬に乗るのが侍大将だけ」）：名の無い侍が三人より多い組は、その四割を騎馬武者に（馬廻・騎馬の組）。
//   城や塀の内では units.js が馬を下りさせる。戦の定義が騎馬を決めている組（cavalry がある）と def.noCavalryMix の戦はそのまま
// 11/8 kaito（樫井・全戦）：敵の騎馬が少ない。兵の割合の表（army_mix.js：騎馬武者4・侍大将組頭1 ＝ 5%）を敵の組の下限にする。
//   侍の少ない組（2〜3人）も、組の人数の5%ほどを馬に乗せる（足で残す侍は一人以上。侍がいなければ槍足軽から一人）。人数の合計は変えない
const ENEMY_CAV = 0.05;
function horseList(rt, list, g = null, enemy = false) {
  // 待つ備・前を埋める新手（depth_reserve.js の「新手」「味方の新手」）は徒のまま（11/14 クラウドゆ act bot：伏見城で新手の騎馬に一太刀六割ずつ斬られ393秒で倒れ、受けた傷230のうち180が新手の騎馬）
  if (!Array.isArray(list) || rt.def?.noCavalryMix || rt.def?.keepMix || g?.isReserveTpl || list.some((e) => e && e.type === 'cavalry')) return list;
  const out = [];
  // 12/12 クラウド 小牧の持ち主：o.noCav の兵（籠城の城兵など徒の組）は騎馬に替えない（ほかの替え・数の縮めは今まで通り）
  const free = (e) => e && !(e.o && (e.o.name || e.o.keep || e.o.ashiTaisho || e.o.noCav));
  for (const e of list) {
    if (!e || e.type !== 'samurai' || !(e.n >= 4) || !free(e)) { out.push(e); continue; }
    const nc = Math.round(e.n * (clanOf(g)?.cav || 0.4));
    out.push({ ...e, n: e.n - nc }, { ...e, type: 'cavalry', n: nc });
  }
  if (!enemy) return out;
  const total = out.reduce((s, e) => s + (e?.n || 0), 0);
  let need = total >= 12 ? Math.round(total * ENEMY_CAV) - out.reduce((s, e) => s + (e?.type === 'cavalry' ? e.n : 0), 0) : 0;
  for (const kind of ['samurai', 'ashigaru']) {
    for (let i = 0; i < out.length && need > 0; i++) {
      const e = out[i];
      if (!free(e) || e.type !== kind || !(e.n >= 2)) continue;
      const k = Math.min(need, kind === 'samurai' ? e.n - 1 : 1);
      if (k <= 0) continue;
      out.splice(i, 1, { ...e, n: e.n - k }, { ...e, type: 'cavalry', n: k });
      need -= k; i++;
    }
  }
  return out;
}
// 侍が多すぎる（kaito 11/9 天王寺の声 11「足軽を増やす。旗本は別」）：旗本・馬廻・本陣・近習・小姓の組と、大将のいる組の外では、
//   名の無い徒歩の侍の三人に二人を槍足軽にする（一人以上は侍のまま。騎馬武者・名のある者・o.keep・足軽大将はそのまま）。人数の合計は変えない
const GUARD_RE = /(旗本|馬廻|本陣|近習|小姓)/;
function footList(rt, list, g) {
  if (!Array.isArray(list) || rt.def?.keepMix || (g && (GUARD_RE.test(g.name || '') || g.lordHere))) return list;
  if (list.some((e) => e && e.o && e.o.name && GENERALS[e.o.name.replace(/^.* /, '')]?.lord)) return list;
  const out = [];
  for (const e of list) {
    if (!e || e.type !== 'samurai' || !(e.n >= 2) || (e.o && (e.o.name || e.o.keep || e.o.ashiTaisho || e.o.horse))) { out.push(e); continue; }
    const keep = Math.max(1, Math.round(e.n / 3));
    const { saya, sode, menpo, hat, ...o } = e.o || {};
    out.push({ ...e, n: keep }, { ...e, type: 'ashigaru', n: e.n - keep, o });
  }
  return out;
}
// 足軽大将（kaito 11/1 の手本 docs/ashigaru_ref_1101 の ref5・6）：武将のいない足軽の組の、名の無い侍の一人目を足軽大将の姿に（units.js の o.ashiTaisho）
function taishoList(list) {
  if (!Array.isArray(list) || list.some((e) => e && e.type === 'busho') || !list.some((e) => e && ['ashigaru', 'gun', 'bow'].includes(e.type))) return list;
  const i = list.findIndex((e) => e && e.type === 'samurai' && e.n >= 1 && !(e.o && (e.o.name || e.o.hat || e.o.armor)));
  if (i < 0) return list;
  const e = list[i], out = list.slice();
  out.splice(i, 1, { ...e, n: 1, o: { ...(e.o || {}), ashiTaisho: 1 } }, ...(e.n > 1 ? [{ ...e, n: e.n - 1 }] : []));
  return out;
}
const K1226AW = !(typeof location !== 'undefined' && /[?&]k1226aw=0\b/.test(location.search));
// 11/13 司令塔 K271：その戦の兵の装束（旗・具足）を覚えておき、depth_reserve.js の自動の待つ備が同じ装束で作る
function tplNote(rt, side, go, list) {
  const foot = (list || []).filter((e) => e && !(e.o && e.o.name) && (e.type === 'ashigaru' || e.type === 'samurai' || e.type === 'gun' || e.type === 'bow') && e.n >= 1);
  if (foot.reduce((a, e) => a + e.n, 0) < 8) return;
  const { anchor, name, leader, ambush, team, ...rest } = go || {};
  // 12/26 K1226AW：覚えるのは装束だけ。一人ずつの置き場（o.x・o.z・heading）まで覚えると、その手本で作る布陣の表の備（depth_reserve.js realFromLight）と
  //   待つ備が、行の持ち場でなく手本を覚えた所に出る（姉川の追いすがる浅井の小勢を覚えた後、遠い備 十数組が本人の 2〜12m に現れた）。?k1226aw=0 で前
  const kit = !K1226AW ? foot : foot.map((e) => { if (!e.o || (e.o.x == null && e.o.z == null && e.o.heading == null)) return e; const { x, z, heading, ...o } = e.o; return { ...e, o }; });
  // K661 11/25：team を渡された組（側を入れ替えた戦・武田編 d11）は、その team の側の装束として覚える（渡さない戦は前のまま）
  (rt._tpl || (rt._tpl = {}))[team === 1 ? 'E' : team === 0 ? 'A' : side] = { o: rest, list: kit };
}
// 11/17 K363（kaito 天王寺・岡山「毛利勝永が2体出てきた」・全戦）：段の作りが名のある将を本物で出した時、布陣図の列の頭に立てた同じ名の将
//   （depth_reserve.js realFromLight の _fjLeader）が生きていれば、そちらの名を外す（名の無い騎馬の侍大将として列に残る。同じ名が二人並ばない）
function dedupeNamed(rt, g) {
  const names = new Set();
  for (const u of g.units) if (u.name && !u._fjLeader) names.add(u.name);
  if (!names.size) return;
  for (const q of rt.army.units) if (q.group !== g && q._fjLeader && q.name && names.has(q.name) && !q.gone) { q.name = null; q._fjLeader = false; q.k363Unnamed = true; }
}
// K712 その四：持ち場と本人の間に塀・門・柵がある（城の門の外・塀の向こうから寄せる筋書き＝見えない所から来る）組は動かさない。
//   伏見の act の流しで、門の外の寄せ手を 120m 先へ移すと門と堀を回れず、段の敵が来ないまま止まった（11/27 kaito2）
const K1228K712 = !(typeof location !== 'undefined' && /[?&]k1228k712=0\b/.test(location.search));
// K712：120m 先に立てた寄せる組（attack は敵が seek の内に入るまで持ち場へ歩かない）を、持ち場へ行軍（move）させ、着いたら元の下知へ戻す（九十秒で必ず戻す）
// 12/29 K1756-36・-41（比叡山 中堂前の段が 1300 秒止まる・三本とも）：目の前に湧かせない K1228 が守りを 110m 先へ立てて歩かせる時、二つの所で歩みが切れていた。
//   ①立てた直後に戦の筋が下知を書く（attackFrom）と行軍（move）が消える → 立てたコマの内に書かれた attack・yari・hold は「着いた後の下知」として覚え、歩みは続ける（fresh の組だけ）
//   ②本人の 70m 手前で元の下知へ戻すが、探す輪（seekRange）が 16m の組は誰も見つけず立ち尽くす → 戻す所を探す輪まで（24m より近くはしない）
//   ③構える組（hold）と持ち場が本人の 55m 内の組は、波の待ち（wave_gather.js・最長 24 秒）に掛けない決まりなのに、歩く間は move・110m 先に見えて待たされた → 持ち場で決める
//   湧く所・数・強さは同じ。?k1756s=1 の時だけ
const K1756S = typeof location === 'undefined' || /[?&]k1756s=1(&|$)/.test(location.search);   // 12/29 既定は切：main が進んだ後の比べ（比叡山 main 949・959秒／入 990〜1295秒、伏見の倒れ main 2/4／入 3/3）で得が言えない。?k1756s=1 で入
export function k712March(rt, g, to, fresh = false) {
  let ord = g.order; const dest = { x: to.x, z: to.z }, born = g.anchor;
  // 12/05 クラウド 関ヶ原の持ち主：行軍の兵は組の速さ（敵の組は 2.2）で一人ずつ歩き、坂とぬかるみ（×0.72）で毎秒一m 余りになって、
  //   要（battlePace の駆け足）に置いて行かれた。関ヶ原の押し返しの段では 120m 先の寄せが六十〜七十秒着かず、段の終わりまで斬り合わなかった。
  //   行軍の間だけ兵も駆け足（3.4m・kaito BX「戦場では兵は走る」）にし、着いたら元の速さへ戻す（わざと遅い組・noRun は今まで通り）
  // 12/29 K1756-41：下の「本人の近くまで歩き続ける」「出たコマの下知を歩みに読み替える」は、間に谷や切岸がある行軍だけ。平らな戦（長島）では寄せ手が歩いたまま味方に討たれ、
  //   本人の討ちが 46・19 → 0〜12 に減った（十本）。平らな所は前と同じ
  const rough = K1756S && !footClear(rt, g.center && g.count ? g.center() : g.anchor || dest, dest);
  const sp0 = g.speed, run = !g.noRun && !g.march && sp0 >= 1.6 && sp0 < 3.4;
  let way = null, wi = 0, leg = null;   // 崖・塀を回る道（marchWay）。曲がり角ごとに g.dest を替える
  // K1228K712（12/29 共通）：戻しが、後から戦の側が付けた道筋（新しい dest と onArrive の両方）を捨てていた（上田の段1 で小隊が刈田へ来ず百五十秒 討0）。
  //   両方とも戦の側の物に替わっていたら、下知と持ち場は触らない（速さだけ戻す）。?k1228k712=0 で前
  const back = (q) => { const mine = !!leg && q.dest === leg; way = null; q._k712To = null; if (K1228K712 && !mine && q._k712Walk && q.order === 'move' && q.dest !== dest && q.onArrive !== back) { const L = rt.flags && (rt.flags._k712keep || (rt.flags._k712keep = { n: 0 })); if (L) L.n++; } else if (q.order === 'move' && q._k712Walk) { q.order = ord; q.dest = null; q.anchor = { x: dest.x, z: dest.z }; } if (q._k712Walk) { q._k712BackAt = rt.t || 0; if (run && q.speed === 3.4) q.speed = sp0; } q._k712Walk = false; };
  g._k712Walk = true; g._k712Ord = ord; g._k712At = rt.t || 0; g.order = 'move'; g.dest = dest; g.onArrive = back;
  if (run) g.speed = 3.4;
  // 本人の 70m 内まで来た・持ち場の 20m 内・九十秒のどれかで元の下知へ（行軍のまま本人の前を素通りして斬り合わない事が無いように。三方ヶ原で倒れが 48→14 に減った）
  const t0 = rt.t || 0; let lim = 90;
  const next = () => {
    if (!way || !g._k712Walk || g.order !== 'move' || (leg && g.dest !== leg)) { way = null; return; }   // 戦の側が行き先を替えたら、それに任せる
    while (wi < way.length && Math.hypot(way[wi][0] - g.anchor.x, way[wi][1] - g.anchor.z) < 3) wi++;
    if (wi >= way.length) { way = null; leg = null; g._k712To = null; g.dest = dest; g.onArrive = back; return; }
    if (!leg || leg.x !== way[wi][0] || leg.z !== way[wi][1]) { leg = { x: way[wi][0], z: way[wi][1] }; g.dest = leg; g.onArrive = () => { wi++; }; }
    rt.after(0.25, next);
  };
  const seekWay = () => { if (!g._k712Walk || !g.count || g.dest !== dest) return; marchWay(rt, g.center ? g.center() : g.anchor, dest, (p) => {
    if (!p || !g._k712Walk || g.order !== 'move' || g.dest !== dest || !g.count) return;
    let L = 0; for (let k = 1; k < p.length; k++) L += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]);
    lim = Math.max(90, Math.min(240, L / 2 + 30)); way = p; wi = 0; leg = null; g._k712To = dest; next();
  }); };
  // 回り道は、間に谷や切岸がある時だけ始めから。それ以外は真っ直ぐ歩かせ、六秒で二m も進めない時に引く
  let px = null, pz = 0, pt = t0;
  if (K1756S && rt.after && !g.noAI) rt.after(0.3, () => { const c = g.center ? g.center() : g.anchor; if (c && !footClear(rt, c, dest)) seekWay(); });
  const tick = () => {
    if (!g._k712Walk) return;
    const P = rt.player?.u?.pos, stop = rough ? Math.min(70, Math.max(24, g.seekRange || 70)) : 70, c = g.center ? g.center() : g.anchor;
    if (!g.count || g.routed || (rt.t || 0) - t0 > lim || (P && Math.hypot(c.x - P.x, c.z - P.z) < (way ? Math.min(stop, 24) : stop)) || Math.hypot(c.x - dest.x, c.z - dest.z) < 20) { back(g); return; }
    if (K1756S && !way && !g.noAI) {
      const now = rt.t || 0;
      if (px === null || Math.hypot(c.x - px, c.z - pz) > 2) { px = c.x; pz = c.z; pt = now; } else if (now - pt > 6) { pt = now + 12; seekWay(); }
    }
    rt.after?.(1, tick);
  };
  rt.after?.(1, tick);
  if (rough && fresh) rt.after?.(0.1, () => {   // ①（波の待ちが下知を見る 0.3 秒より前に）
    if (!g._k712Walk || g.path || g.noAI || g.routed || !(g.order === 'attack' || g.order === 'yari' || g.order === 'hold')) return;
    ord = g._k712Ord = g.order; if (g.anchor && born && Math.hypot(g.anchor.x - born.x, g.anchor.z - born.z) > 6) { dest.x = g.anchor.x; dest.z = g.anchor.z; }
    g.order = 'move'; g.dest = dest; g.onArrive ||= back;
  });
}
function k712Walled(rt, a, p) { try { return !!rt.army?.wallBetween?.(a, -1, p); } catch (e) { return true; } }
// 12/30 K1991（kaito「うってでてこないじゃん」・長篠城の一段目）：戦の途中に立てる「打って出る」組は、体のある兵の上限（device_tier REALCAP_Q・既定 150）を
//   場の兵が越えていると、units.js spawnSteps が名の無い兵を二人まで削り、六〜九人の組が二人だけ出ていた（描かずの足跡：場 170 人・組の名簿 6 人→2 人）。
//   兵を増やさず、同じ側の見えない所で構える兵（名の無い・持ち場で hold の組・本人の四十m 外・画面の枠の外）を、足りない席の分だけ下げてから出す。
//   映っている兵・名のある将・本人の組・崩れた組は触らない。全戦の「打って出」の組が通る一か所（allyGroupK・enemyGroupK）。?k1991so=0 で前
const K1991SO = !(typeof location !== 'undefined' && /[?&]k1991so=0(&|$)/.test(location.search));
const SORTIE_RE = /打って出/;
function sortieSeats(rt, team, list) {
  if (!K1991SO || !REALCAP_Q || !rt?.army) return;
  const A = rt.army, me = rt.player?.u;
  const want = (list || []).reduce((a, e) => a + (e && !(e.o?.name || e.name) ? (e.n ?? 1) : 0), 0);
  if (!want || !me) return;
  let alive = 0; for (const u of A.units) if (u.alive && !u.gone && !u.isPlayer) alive++;
  let need = want - (REALCAP_Q - alive);   // 場が上限を越えている分も空ける（越えたままだと spawnSteps は二人に削る）
  if (need <= 0) return;
  need = Math.min(need, want + 30);
  const cand = [];
  for (const u of A.units) {
    const g = u.group;
    if (!u.alive || u.gone || u.dying || u.isPlayer || u.name || u.keep || u.mustLive || u.isStandard || u.stdHeld || u.mounted || u.isStruct || u.civ) continue;
    //   12/31 種4：開戦三十秒は同じ側の hold の組だけでは二人しか取れず、十六人の組が二人で出た。構え（yari）・考えない組（noAI の鉄砲）と、
    //   見えない所の相手の側（本人の味方の遠い後ろ）も席に数える。同じ側を先に下げる。映る兵・本人の組・名のある将は今まで通り触らない
    if (!g || g.isPlayerSquad || g === rt.player?.squad || g.routed || !(g.order === 'hold' || g.order === 'yari' || g.noAI) || SORTIE_RE.test(g.name || '')) continue;
    const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
    if (d < 40 || inFrameSpot(rt, u.pos.x, u.pos.z, 2)) continue;
    cand.push([d + (u.team === team ? 1e4 : 0), u]);
  }
  cand.sort((a, b) => b[0] - a[0]);
  let n = 0;
  for (const [, u] of cand) { if (need <= 0) break; try { A.despawn(u); need--; n++; } catch (e) { /* そのまま */ } }
  const L = rt.flags && (rt.flags._k1991so || (rt.flags._k1991so = { n: 0, groups: 0 })); if (L) { L.n += n; L.groups++; }
}
export function enemyGroup(...a) { return drainSteps(enemyGroupK(...a)); }
export function* enemyGroupK(rt, o, list) {
  let { ambush, queue, onFull, queueLead, goalAt, ...go } = o;   // goalAt：段の寄せが向かう所（b_depth.js spawnFoes）。隠す出所はここから測る
  let anchor = go.anchor;
  // K712 その四（kaito 11/26「兵が近くでループしてくるのはやめて」・「新しい波は120mより遠くから」）：戦の途中（開戦6秒の後）に立てる敵の組は、
  //   持ち場が本人の 120m 内なら、本人から 120m 先の見えない所に立てて持ち場へ歩かせる。寄せて来る組（order attack・yari）だけ。伏兵・筋書きが動かす組（noAI）・
//   go.fixed（戦の作りが出所を決めた組・城攻めの門の外など）・go.k712here（その場に居る事が筋の組）・持ち場で構える組（hold）は今まで通り。
  //   置ける所が無ければ元の所（狭い戦場・城の内）。
  const P = rt.player?.u;
  let walkTo = null;
  // K1228 ②（城兵は城の内）：敵の城（buildCastlePlan が rt._k1228cas に曲輪の多角形と側を書く）の守り手の組は、持ち場も湧き所も曲輪の内に限る。
  //   曲輪の縁から 45m 内の外に持ち場を書いた構える組（hold）は、一番近い縁の内へ持ち場ごと移す。外に出してよいのは「打って出る」組だけ
  //   （go.sortie・寄せる下知 attack/yari/move・道 path・名に 打って出/出撃/後詰/援/伏 のある組）。45m より遠い組は野の備（出丸・後詰）として触らない
  const foe = !!(P && P.pos && (go.team ?? 1) !== P.team), TL = foe ? k1228Tally(rt) : null;   // 数えは ?k1228spawn=0（前）でも取る（前後を比べる）
  let cas = null, k1228Hit = false, casMark = false;
  if (anchor && foe) {
    // 12/28 T7 K1727・K1689f（小谷の曲輪の外 700 人×秒のうち 72 人中 68 人が「隠し銃座」の鉄砲）：曲輪の外の斜面にわざわざ造った銃座・横矢の座は、それ自体が城の構え（土塁と板の陰）。
    //   持ち場だけを曲輪の内へ移すと、射手は造った銃座を捨てて 20m 上の曲輪へ歩いて戻ろうとし、斜面に立ったまま見えた。座の組は造った所に据える。?t7za=1 の時だけ・既定は切
    const za = T7ZA && /銃座|横矢の座/.test(go.name || '');
    const c = za ? null : k1228Cas(rt, anchor, go.team ?? 1);
    const fujin = !!(go.stay && go.fixed && go.noRout && go.aggro === 15 && go.seekRange === 16);   // 布陣の表から作る備（depth_reserve.js realFromLight・下の swap と同じ形）＝場所は表の升目で、戦が手で書いた所ではない
    const sortie = !!(go.sortie || go.path || go.order === 'attack' || go.order === 'yari' || go.order === 'move' || /打って出|出撃|後詰|援|伏|追/.test(go.name || ''));
    if (c && c.d === 0) { cas = c; casMark = !sortie; }
    // K1228H（12/29・小谷 K1756-85 から）：水平の近さだけで一番近い曲輪へ移すと、崖を越えて 12〜26m 上の別の段へ飛ばしていた（小谷の屋敷の守り・岩村の柵に取り付いた武田勢・伊賀の陣口の伊賀衆・稲葉山の上の段の鉄砲）。
    //   空いた持ち場は務めの相手がいなくなり、移された兵は崖を下りられない。戦が場所を手で書いた組は、高さが K1228_H より違う曲輪へは移さず、書いた所に置く（守り手の印も付けない）。布陣の表の備は今まで通り内へ（岐阜の二の丸の北の備は崖下に残さない）。?k1228h=0 で前
    else if (c && K1228H && !fujin && !sortie && !ambush && !go.noAI && c.d < K1228_CAS && k1228Cliff(rt, anchor, c)) { if (TL) { const n = (list || []).reduce((a, e) => a + (e?.n ?? 1), 0); TL.farN = (TL.farN || 0) + n; (TL.farL || (TL.farL = [])).push([go.name || '?', n, Math.round(anchor.x), Math.round(anchor.z)]); } }
    else if (c && !sortie && !ambush && !go.noAI && c.d < K1228_CAS) {
      casMark = true;   // ?k1228spawn=0（前）でも守り手の印は付ける（曲輪の外に居た 人×秒 を前後で比べる）
      const q = K1228 ? k1228Into(c) : null;
      if (q) { list = k1228Shift(list, q.x - anchor.x, q.z - anchor.z); anchor = q; cas = { ...c, d: 0 }; if (TL) { const n = (list || []).reduce((a, e) => a + (e?.n ?? 1), 0); TL.casIn++; TL.casInN += n; (TL.inL || (TL.inL = [])).push([go.name || '?', n, Math.round(q.x), Math.round(q.z)]); } }
    }
    if (cas && sortie) cas = { ...cas, sortie: true };
    if (!K1228) cas = null;
  }
  // K1228 ①（目の前に湧かせない）：開戦 6 秒の後、持ち場が本人の 80m 内か画面の枠の中（霧の手前）なら、抜け道（fixed・k712here・hold）に関わらず
  //   見えない所（hiddenFrom）に組ませ、持ち場へ隊列で歩かせて着いたら元の下知で構えさせる。伏兵（しゃがんで隠れている組）は今まで通り（数えには ex で出す）
  //   伏兵（ambush）も、開戦の後に本人の 80m 内・画面の枠の中へ立てる物は目の前の湧き（八王子の「城方の新手」「大手の木戸の守り」＝本人の近くに立てて半秒で立ち上がる）なので、
  //   見えない所が取れた時だけ伏せを解いて歩いて来る組にする。開戦の時から潜む伏兵・80m より遠く枠の外に立てる伏兵は今まで通り
  //   見せかけの軍勢（軽い兵）をその場で本物に替える組（depth_reserve.js realFromLight＝stay・fixed・noRout・aggro 15・seekRange 16）は、立っていた兵の差し替えなので歩かせない
  //   （関ヶ原で試すと、替えた組が 120m 先へ行くたびに元の所へまた替えが立ち、九百秒で 1029 組・一万人を立てた。別の係の「一つの帳」の持ち物）
  const swap = !!(go.stay && go.fixed && go.noRout && go.aggro === 15 && go.seekRange === 16);
  if (K1228 && anchor && foe && !swap && !rt.def?.k1228Off && rt.camera && (rt.t || 0) > 6 && (Math.hypot(anchor.x - P.pos.x, anchor.z - P.pos.z) < K1228_NEAR || inFrameSpot(rt, anchor.x, anchor.z, 14))) {
    k1228Hit = true;
    // 12/29 K1756-41（比叡山 鐘楼の段 690 秒）：段の寄せは既に 120m 先に置いてあるのに、枠の中と見て「その出所から」もう 110m 隠し、谷向こうの二百m 先から歩かせていた → 向かう所から測る
    const to = K1756R && goalAt && !cas && !footClear(rt, anchor, goalAt) ? goalAt : anchor, q = hiddenFrom(rt, to, { facing: go.facing, cas });
    if (q) { walkTo = { x: to.x, z: to.z }; list = k1228Shift(list, q.x - anchor.x, q.z - anchor.z); anchor = q; ambush = false; }
  }
  yield 1; if (!walkTo && anchor && !ambush && !go.noAI && !go.k712here && !go.fixed && (go.order === 'attack' || go.order === 'yari') && P && P.pos && (rt.t || 0) > 6 && (go.team ?? 1) !== P.team && Math.hypot(anchor.x - P.pos.x, anchor.z - P.pos.z) < 120 && !k712Walled(rt, anchor, P.pos)) {
    const q = k712FarSpot(rt, anchor);
    if (q) { walkTo = { x: anchor.x, z: anchor.z }; anchor = q; }
  }
  if (SORTIE_RE.test(go.name || '')) sortieSeats(rt, go.team ?? 1, list);
  const g = rt.army.addGroup({ team: 1, order: 'hold', aggro: 8, ...go, ...(anchor ? { anchor } : {}) });
  yield 1; if (walkTo) {
    k712March(rt, g, walkTo, k1228Hit);
    if (goalAt && walkTo.x === goalAt.x && walkTo.z === goalAt.z) g._k712Goal = true;   // 段の場所へ直に歩いている印（b_depth.js spawnFoes が重ねて命じない）
    if (K1756S && k1228Hit && !footClear(rt, anchor, walkTo) && (g._k712Ord === 'hold' || Math.hypot(walkTo.x - P.pos.x, walkTo.z - P.pos.z) < 55)) g.k781solo = true;
    const L = rt.flags && (rt.flags._k712g || (rt.flags._k712g = { n: 0 })); if (L) L.n++;
  }
  if (casMark) g._k1228cas = true;
  // 四回目の根：後から足す兵（兵の上限で削った覚えの立て直し・新手）は、共通の「目の前に湧かせない」ずらし（battle.js guardSpawn）が城を知らず、
  //   城の内に持ち場のある守り手を 20〜130m 先の城の外へ出していた（岐阜の描かずの足跡：119〜237 秒に二の丸・上台所の備の兵 40 人余りが南の斜面 z −62〜−127 に立ち、
  //   石垣の下 z −14〜−16 で内へ歩けず 60 秒／木造長政の隊の鉄砲と近習が北の斜面 (-23〜-29, 36〜43) に立ったまま）。
  //   ずらしが出す所の候補を聞く口（g.spawnPointOK）で、持ち場が城の内か縁から 45m 内にある間は候補を城の内（曲輪・口・通路）に限る。城の内に見えない所が無ければ元の持ち場に出る。
  //   打って出て持ち場が城から 45m より遠くにある間は今まで通り。?k1228spawn=0 で前
  if (K1228 && casMark) { const ok0 = g.spawnPointOK; g.spawnPointOK = (x, z) => { if (ok0 && !ok0(x, z)) return false; if (!g.anchor || k1228Any(rt, x, z)) return true; const c = k1228Any(rt, g.anchor.x, g.anchor.z) ? { d: 0 } : k1228Cas(rt, g.anchor, g.team ?? 1); return !(c && c.d < K1228_CAS); }; }   // 持ち場が城の内か縁から 45m 内（綱が口の先へ寄せた持ち場も）の間は、城の内の候補だけ
  if (cas && !cas.sortie) { const fit = () => k1228Fit(g, cas.poly); fit(); rt.after?.(0.6, fit); rt.after?.(3, fit); }
  // 戦の筋書きが後から持ち場を書き換えて曲輪の外へ出す分（岐阜「木造長政の隊」の持ち場が南の石垣の外 z −12〜−16 へ）：構える守り手は二秒ごとに、立てる時と同じ決まり
  //   （持ち場が曲輪の内なら並びを内へ収める・縁から 45m 内の外なら一番近い縁の内へ）で持ち場を見直す。下知が構え（hold）でない間・歩かせている間・45m より遠くへ出した組は触らない
  if (K1228 && casMark) {
    // 持ち場の書き換えの皆が通る一か所：この組の g.anchor への書き込みを受け、構えの間に曲輪の縁から 45m 内の外を書かれたらその場で縁の内へ直す（二秒の見直しを待つ間に兵が石垣の外へ並びに出ない）
    try {
      let a0 = g.anchor; const tm = g.team ?? 1;
      Object.defineProperty(g, 'anchor', { configurable: true, enumerable: true, get: () => a0, set: (v) => {
        if (v && g.order === 'hold' && !g._k712Walk && Number.isFinite(v.x) && Number.isFinite(v.z)) { const c = k1228Cas(rt, v, tm); if (c && c.d > 0 && c.d < K1228_CAS) { const q = k1228Into(c); if (q) { v = q; if (TL) TL.reIn = (TL.reIn || 0) + 1; } } }
        a0 = v; } });
    } catch (e) { /* 書き込みを受けられない組は二秒の見直しだけ */ }
  }
  if (K1228 && casMark && rt.after) {
    const tk = () => {
      if (rt.over) return;   // 三回目：人が 0 の間（遠くで休ませた・兵の上限で削った覚え＝岐阜「木造長政の隊」）に見直しが止まり、起こされた後は持ち場が曲輪の外でも直らなかった
      if (g.count && !g.routed && g.order === 'hold' && !g._k712Walk && g.anchor) {
        const c = k1228Cas(rt, g.anchor, g.team ?? 1);
        if (c && c.d === 0) k1228Fit(g, c.poly);
        else if (c && c.d < K1228_CAS) { const q = k1228Into(c); if (q) { g.anchor = q; k1228Fit(g, c.poly); if (TL) TL.reIn = (TL.reIn || 0) + 1; } }
      }
      // 四回目：持ち場は曲輪の内なのに、兵だけが石垣の外の斜面に立ったまま動かない分（岐阜の描かずの足跡：73〜103 秒に「織田秀信の近習」の侍三人・「木造長政の隊」の鉄砲三人が
      //   北の斜面 (-23〜-29, 36〜43) に行き先も相手も無く立ち、二百秒そのまま＝kaito の言う「城兵が石垣の外の尾根・斜面に立つ」絵そのもの。置いた手は未だ掴めず）：
      //   構える守り手の兵が、相手も無く城の外（どの曲輪・口・通路の内でもない）に四秒続けて居て、本人から 40m より遠く画面の枠の外なら、枠の外の自分の立ち所（曲輪の内）へ置き直す。
      //   映っている兵は動かさない（消えた・飛んだに見せない）。?k1228spawn=0 で前
      if (g.count && !g.routed && g.order === 'hold' && !g._k712Walk && g.anchor && g.slotPos) {
        const Pp = rt.player?.u?.pos, n = Math.max(g.count || 0, g.initial || 0), o = {};
        for (const u of g.units || []) {
          if (!u.alive || u.gone || u.isPlayer || u.isStruct || u.fleeing || u.climb || u.perch || u.naka || u.target?.alive || k1228Any(rt, u.pos.x, u.pos.z) || k1228All(rt, u.pos.x, u.pos.z)) { u._k1228o = 0; continue; }
          u._k1228o = (u._k1228o || 0) + 1; if (u._k1228o < 2 || !Pp) continue;
          if (Math.hypot(u.pos.x - Pp.x, u.pos.z - Pp.z) < 40 || inFrameSpot(rt, u.pos.x, u.pos.z, 3)) continue;
          g.slotPos(u.slot >= 0 ? u.slot : 0, n, o);
          // 立ち所が城の内ならそこ・無ければ持ち場・それも城の外（通路の先・縁の外へ書かれた持ち場）なら一番近い曲輪の縁の内
          let q = null; const ok = (v) => v && k1228Any(rt, v.x, v.z) && rt.world?.walkable?.(v.x, v.z) !== false;
          if (ok(o)) q = { x: o.x, z: o.z }; else if (ok(g.anchor)) q = { x: g.anchor.x, z: g.anchor.z };
          else { const c = k1228Cas(rt, g.anchor, g.team ?? 1), v = c && c.d < K1228_CAS ? (c.d === 0 ? g.anchor : k1228Into(c)) : null; if (ok(v)) q = { x: v.x, z: v.z }; }
          if (!q || Math.hypot(q.x - Pp.x, q.z - Pp.z) < 30 || k1228View(rt, q.x, q.z, 3)) continue;
          u.pos.x = q.x; u.pos.z = q.z; const y = rt.world?.heightAt?.(q.x, q.z); if (Number.isFinite(y)) u.pos.y = y;
          u.mesh?.position?.copy?.(u.pos); u._cpx = q.x; u._cpz = q.z; u._spawnChkX = undefined; u.warpedOnce = true; u._settled = false; u._k1228o = 0;
          if (TL) TL.back = (TL.back || 0) + 1;
        }
      }
      rt.after(2, tk);
    };
    rt.after(2, tk);
  }   // 籠城の守り手（me_gate が「曲輪の外に居た 人×秒」を数える）
  // K1228 の数え（me_gate.mjs が読む）：開戦 6 秒の後に立てた敵の組の、立てた所が画面の枠の中だった人数（seen）・本人の 80m 内だった人数（near）。伏兵は ex に分ける
  if (TL && anchor && (rt.t || 0) > 6 && rt.camera) {
    const n = (list || []).reduce((a, e) => a + (e?.n ?? 1), 0), ex = !!ambush || swap;
    const sf = inFrameSpot(rt, anchor.x, anchor.z, 14), sn = sf && (!K1228 || (cas ? k1228View(rt, anchor.x, anchor.z, 10) : !k1228Terr(rt, anchor.x, anchor.z, 6))), nr = Math.hypot(anchor.x - P.pos.x, anchor.z - P.pos.z) < K1228_NEAR;
    TL.calls++; TL.n += n;
    if (walkTo && k1228Hit) { TL.moved++; TL.movedN += n; } else if (k1228Hit) TL.stay++;
    if (swap) { TL.swapN = (TL.swapN || 0) + n; if (sn) TL.swapSeen = (TL.swapSeen || 0) + n; }
    else if (ex) { if (sn) TL.exSeen += n; if (nr) TL.exNear += n; if ((sn || nr) && TL.bad.length < 12) TL.bad.push('伏 ' + Math.round(rt.t) + '秒 ' + (go.name || '?') + ' ' + n + '人'); }
    else { if (sf && !sn) TL.kage = (TL.kage || 0) + n; const casWalk = !!(K1228 && cas && k1228Hit && !sn && Math.hypot(anchor.x - P.pos.x, anchor.z - P.pos.z) >= 30);   // 城の内（曲輪の内に限る＝80m 先が無い）で枠の外・建物の陰の 30m〜から歩いて来る組
      if (casWalk) TL.casWalk = (TL.casWalk || 0) + n;
      if (sn) TL.seen += n; if (nr && !casWalk) TL.near += n; if ((sn || nr && !casWalk) && TL.bad.length < 12) TL.bad.push(Math.round(rt.t) + '秒 ' + (go.name || '?') + ' ' + n + '人' + (sn ? '・映' : '') + (nr ? '・近' : '') + (cas ? '・城' : '') + (go.fixed ? '・fixed' : '') + (go.k712here ? '・here' : '') + (go.noAI ? '・noAI' : '') + (walkTo ? '・歩' : '')); }
  }
  list = jikanScale(rt, { ...go, ambush }, list);   // K780 遊び時間：段の歩みが物差しより速い戦だけ、寄せの人を足す（k780_jikan.js）
  const made = taishoList(footList(rt, horseList(rt, rangedList(rt, mixList(rt, scaleTight(list, 0.8), false, g)), g, true), g));
  // 11/27 K582 cloud-06：o.queue は一コマ二人ずつ組み立てる（allyGroup と同じ。段の途中で大きな新手を出す所の跳ねを消す）。数と並びは同じ
  const finish = () => {
    const lead = g.units.find((u) => u.type === 'busho') || g.units.find((u) => u.type === 'samurai');
    if (lead) g.leader = lead;
    if (ambush) { g.ambush = true; for (const u of g.units) u._crouch = true; }
    dedupeNamed(rt, g);
  };
  yield 1; tplNote(rt, 'E', go, list);
  if (queue === 'rest' && rt.army.queueSpawn) {
    // 'rest'：名のある将（o.name）だけその場で作り、残りの兵を一コマ二人ずつ（将の印・持ち場・狙いの外しはすぐ使える）
    const rest = [...(yield* spawnNowK(rt, g, made.filter((e) => e?.o?.name))), ...made.filter((e) => !e?.o?.name)];
    finish();
    if (rest.length) rt.army.queueSpawn(g, rest, () => { if (ambush) for (const u of g.units) u._crouch = true; if (onFull) onFull(g); });
    else if (onFull) onFull(g);
  } else if (queue === 'foot' && rt.army.queueSpawn) {
    // 12/12 山中城の持ち主（重さ・本丸の段の始め 212ms）：'foot'＝将と侍はその場で作り、足軽と鉄砲足軽だけ一コマ二人ずつ（組の数がすぐ零にならない）
    const isFoot = (e) => e?.type === 'ashigaru' || e?.type === 'gun';
    // 12/14 04 UTC クラウドわ（Opus・重さ）：queueLead＝その場で作る将・侍・騎馬を先頭の queueLead 人だけにし、残りの騎馬・侍も足軽の前に並べて一コマ二人ずつ（数・並びは同じ）
    yield 1; let now = made.filter((e) => !isFoot(e)), later = [];
    if (queueLead > 0) {
      let left = queueLead; const n0 = now; now = [];
      for (const e of n0) {
        yield 1; const n = e?.n ?? 1;
        if (left >= n || e?.o?.name) { yield 1; now.push(e); left -= n; }
        else if (left > 0 && e.n > 1) { now.push({ ...e, n: left }); later.push({ ...e, n: n - left }); left = 0; }
        else later.push(e);
      }
    }
    const rest = [...(yield* spawnNowK(rt, g, now)), ...later, ...made.filter(isFoot)];
    finish();
    if (rest.length) rt.army.queueSpawn(g, rest, () => { if (ambush) for (const u of g.units) u._crouch = true; if (later.length && !g.leader) finish(); if (onFull) onFull(g); });
    else if (onFull) onFull(g);
  } else if (queue && rt.army.queueSpawn) { if (ambush) g.ambush = true; yield 1; rt.army.queueSpawn(g, made, () => { finish(); if (typeof queue === 'function') queue(g); }); }
  else { yield* rt.army.spawnK(g, made); finish(); }
  // K781 ①：戦の途中の小さい寄せは出所で集め、まとまった波で放つ（wave_gather.js）
  if (!ambush) waveGate(rt, g, made.reduce((a, e) => a + (e?.n ?? 1), 0));
  return g;
}
// 名のある武将の護衛（同じ隊の侍・騎馬）は、その武将の家の具足の色と威に揃える（馬廻・旗本が大将と同じ色で固まって見えるよう）
// 足軽は家の揃いのまま。list の中で、すでに色を決めてある者（o.armor・o.lace）はそのまま
function escortLook(list) {
  const lead = list.find((e) => e && e.type === 'busho' && e.o && e.o.name && GENERALS[e.o.name.replace(/^.* /, '')]);
  if (!lead) return list;
  const gd = GENERALS[lead.o.name.replace(/^.* /, '')];
  return list.map((e) => (e === lead || !e || (e.type !== 'samurai' && e.type !== 'cavalry')) ? e
    : { ...e, o: { armor: gd.armor, lace: gd.lace, ...(e.o || {}) } });
}
// 本物の味方の兵は、どの戦でも6〜7割ほどに（kaito 10/1「味方が多すぎてごちゃごちゃ。もう少し軽くてもいい」）
//   名のある武将（o.name）・o.keep を付けた兵・o.fullStrength を付けた隊（大殿の旗本など）は減らさない
// 11/13 K073（携帯の 33ms が先）：携帯は本物の兵を 敵は8割・味方はさらに 8割（ALLY_SCALE 0.65 の上）。名のある将・o.keep の兵は減らさない。厚みは軽い大軍の帯と待つ備で補う
const scaleTight = (list, k) => MEM_TIGHT ? list.map((e) => (!e || !(e.n > 2) || (e.o && (e.o.name || e.o.keep))) ? e : { ...e, n: Math.max(2, Math.round(e.n * k)) }) : list;
const ALLY_SCALE = 0.65;
function scaleAllyList(list, full) {
  if (full) return list;
  return list.map((e) => {
    if (!e || !(e.n > 1) || (e.o && (e.o.name || e.o.keep))) return e;
    return { ...e, n: Math.max(1, Math.round(e.n * ALLY_SCALE)) };
  });
}
export function allyGroup(...a) { return drainSteps(allyGroupK(...a)); }
export function* allyGroupK(rt, o, list) {
  const { fullStrength, queue, ...go } = o || {};
  // 味方の新手も、戦の定義が決めた持ち場から進む。
  const anchor = (!go.fixed && go.anchor) ? hiddenFrom(rt, go.anchor) : go.anchor;
  // 11/17 kaito K360③：家を書かない味方の隊を織田にしていた（徳川編・豊臣編の味方に織田の旗）。その戦の自分の側の家にする。
  const g = rt.army.addGroup({ team: 0, faction: rt.def?.sides?.a?.faction || scenario().faction || 'oda', order: 'hold', aggro: 9, ...go, ...(anchor ? { anchor } : {}) });
  const made = taishoList(footList(rt, escortLook(horseList(rt, rangedList(rt, mixList(rt, scaleTight(scaleAllyList(list, fullStrength), fullStrength ? 1 : 0.8), true, g)), g)), g));
  if (SORTIE_RE.test(go.name || '')) sortieSeats(rt, g.team, made);
  // 11/27 K582 cloud-06：o.queue は一コマ二人ずつ組み立てる（queueSpawn）。賤ヶ岳の大返しで三つの隊・57人を一コマで作り 250ms 止まった。
  //   数と並びは同じ。そろった時に o.queue（関数なら）を隊で呼ぶ
  yield 1; if (queue === 'rest' && rt.army.queueSpawn) {
    // 'rest'：名のある将（o.name）だけその場で作り、残りの兵を一コマ二人ずつ（enemyGroup と同じ）
    const rest = [...(yield* spawnNowK(rt, g, made.filter((e) => e?.o?.name))), ...made.filter((e) => !e?.o?.name)];
    if (rest.length) rt.army.queueSpawn(g, rest);
  } else if (queue === 'ashi' && rt.army.queueSpawn) {
    // 1/01 引っかかり：敵の組の 'foot' と同じ分け方（味方の今までの queue の扱いは変えないので別の名）。将と侍はその場で作り（組の数がすぐ零にならない）、足軽と鉄砲足軽は一コマ二人ずつ。そろったら onFull(g)
    const isFoot = (e) => e?.type === 'ashigaru' || e?.type === 'gun';
    // 筋書きが capKeep（上限で削らず残す人数）を付けた隊は、先の侍の呼びで使い切らず後から出す足軽まで残す（units.js spawnSteps の capKeepWait）。付けていない隊は上限の空きに従う
    if (g.capKeep) g.capKeepWait = true;
    const rest = [...(yield* spawnNowK(rt, g, made.filter((e) => !isFoot(e)))), ...made.filter(isFoot)];
    if (rest.length) rt.army.queueSpawn(g, rest, () => { dedupeNamed(rt, g); o.onFull?.(g); });
    else o.onFull?.(g);
  } else if (queue && rt.army.queueSpawn) { rt.army.queueSpawn(g, made, () => { dedupeNamed(rt, g); if (typeof queue === 'function') queue(g); }); }
  else yield* rt.army.spawnK(g, made);
  // 名のある武将の隊は、戦の秒数・合図で動く。自由な判断は g.ai = true で明示する。
  yield 1; tplNote(rt, 'A', go, list);
  g.historicalOrders = list.some((e) => e.o && e.o.name && (e.type === 'busho' || e.type === 'samurai'));
  dedupeNamed(rt, g);
  return g;
}
// 11/27 K582 cloud-06：段の途中で初めて出る名のある将（具足の形・馬・旗の布の描き）は、一人目の作りに 80〜190ms かかる（二人目からは 12ms）。
//   全戦の走査で、小牧の軍議（四将 187ms）・長久手の旗本（193ms）・賤ヶ岳の丹羽・毛受（95〜118ms）がその一コマの止まりだった。
//   読み込みの間に同じ見た目の兵を一度作って消し、作りの覚え（形・布・馬）を先に満たす。rows：[{ team, o（隊の家など）, list }]。
//   消す時は隊から外してから消す（無傷で退いた数・同じ名の将の片付け・名の外しに数えない）。setup が段分け（generator）なら一行ごとに一コマ返す
// 12/12 クラウド k13_domyoji（全アカウント最優先・重さ）：'rest' で名の将だけ今のコマで立てると、共通の旗本の足し（units.js retinueList）が将一人だけを見て
//   侍六・足軽八の十四人を同じコマで作っていた（道明寺の後藤又兵衛の旗本・片倉重綱・伊達政宗の出が 25〜65ms）。足す人数と並び・姿は同じまま、足す分を
//   残りの兵の列（一コマ二人ずつ）の頭へ回す。返すのは列へ足す分。?apx k1212ret0 で前
function spawnNow(...a) { return drainSteps(spawnNowK(...a)); }
function* spawnNowK(rt, g, now) {
  const A = rt.army;
  if (!A.retinueOf || (typeof window !== 'undefined' && window.__apx?.k1212ret0)) { A.spawn(g, now); return []; }
  const full = A.retinueOf(g, now), pre = full.slice(now.length);
  if (!pre.length) { A.spawn(g, now); return []; }
  const nr = g.noRetinue; g.noRetinue = true;
  try { A.spawn(g, now); } finally { g.noRetinue = nr; }
  return pre;
}
export function* prewarmSteps(rt, rows) {
  const A = rt?.army; if (!A || !A.spawnSteps) return;
  for (const r of rows || []) {
    try {
      const team = r.team ?? 0, go = { team, order: 'hold', anchor: { x: 0, z: 0 }, ...(team === 0 ? { faction: rt.def?.sides?.a?.faction || scenario().faction || 'oda' } : {}), ...(r.o || {}), name: '先の作り' };
      const g = A.addGroup(go);
      const made = team === 1 ? taishoList(footList(rt, horseList(rt, mixList(rt, r.list, false, g), g, true), g))
        : taishoList(footList(rt, escortLook(horseList(rt, mixList(rt, r.list, true, g), g)), g));
      // 12/09 クラウド F41（d11 設楽原の重さ・全戦共通）：見本の兵を作って捨てるだけだと、携帯の形の置き場（geoCache・32MB）は読み込みの終わりにもう満ちていて、
      //   捨てた見本の形は戦が始まる前に追い出される（d11：開戦0秒で山県昌景の一人目が 13〜34ms・鐙の形まで作り直し・同じ姿の二人目は 1ms）。
      //   名のある将は作り置き（army_reserve.js の reservedModel・reservedHorse＝名と姿の鍵で取る置き場）にもう一組作って残し、戦の途中で本物が出る時にそれを使う。
      //   姿・数・強さは同じ（同じ addUnit の道で作った物をそのまま渡す）。ただし作り置きは使われるまで戦の間ずっと持つ（d11 で将14人・8.3MB）ので、
      //   携帯の記憶を優先して既定は切。?apx の f41pwres で入る（d11 の湧く名のある将の計 95→51ms・箱）
      const keep = !!(typeof window !== 'undefined' && window.__apx?.f41pwres);
      if (keep && !A.reserve) A.reserve = { model: new Map(), horse: new Map(), hits: 0 };
      const rv0 = A.reserving; if (keep) A.reserving = true;
      try { for (const w = A.spawnSteps(g, made); !w.next().done;) yield 1; } finally { A.reserving = rv0; }
      // 12/12 クラウドせ（全アカウント最優先・重さ・全戦共通）：見本の騎馬の馬は一つの毛色だけ。兵の馬の毛色は三つ（栗毛・鹿毛・黒鹿毛）で、
      //   二騎目に毛色が変わると戦の中で馬の形を作っていた（上野原 12.2秒 二騎目 20ms）。同じ拵えで残りの毛色の形も先に作る（形の置き場へ入れるだけ・見た目と数は同じ）。?k1212coat=0 で前
      if (!(typeof window !== 'undefined' && window.__apx?.k1212coat === 0) && !(typeof location !== 'undefined' && /[?&]k1212coat=0/.test(location.search))) {
        const done = new Set();
        for (const u of g.units) {
          const st = u.type === 'cavalry' && u.horse?.userData?.style;
          if (!st || done.has(st.tack + '|' + st.tassels)) continue;
          done.add(st.tack + '|' + st.tassels);
          for (const C of COATS) if (C.w > 0 && C.coat !== st.coat) { try { buildHorse({ ...st, coat: C.coat, mane: C.mane, points: C.points }); } catch (e) { /* 戦の中で作る */ } }
        }
      }
      for (const u of g.units) vatPreLook(u);   // 12/12 クラウドか：束の姿も支度で（crowd_vat.js PRE_LOOK）
      for (const u of [...g.units]) { u.group = null; u.name = null; A.despawn(u); }
      g.units.length = 0;
      const i = A.groups.indexOf(g); if (i >= 0) A.groups.splice(i, 1);
    } catch (e) { /* 先の作りが出来なくても、その時に作る */ }
    yield;
  }
}
export function prewarmLooks(rt, rows) { const w = prewarmSteps(rt, rows); while (!w.next().done) { /* 一度に */ } }
export function* prewarmLooksK(rt, rows) { yield* softSteps(prewarmSteps(rt, rows)); }
// 家来が遊び手を呼ぶ名。信長で遊ぶ時は「殿」（家来が主君を呼び捨てにしない。lord.js が「殿殿」などを整える）
export const nm = (rt) => (rt.G.lord ? '殿' : rt.G.name);
export const centerOf = (g) => () => { if (!g) return null; const c = g.center(); return { x: c.x, z: c.z }; };
// 兵がまだ出ていない隊（g.units[0] が無い）でも落とさない（11/8 小谷の伏兵で戦の更新が止まった。docs/crash_1108.md）
export const unitPos = (u) => () => (u?.alive ? { x: u.pos.x, z: u.pos.z, y: u.pos.y } : null);

// 狭間（塀の撃つ穴）の並び：長さ len の区画を step ごとに割り、その真ん中（0〜1 の割合）に穴を開ける
// 塀の形（穴の見た目）と、兵が立って撃つ所（units.js の samasOf）は、どちらもこれで決める
export function samaTs(len, step = 1.5) {
  const n = Math.max(1, Math.round(len / step));
  return Array.from({ length: n }, (_, i) => (i + 0.5) / n);
}
// 形の上に描いた穴（{ x, z, y, kind }）を、いちばん近い塀の区画の狭間にする（塀の形を別に描く城で使う）
export function attachSama(segs, holes) {
  for (const s of segs) s.sama = s.sama || [];
  for (const h of holes) {
    let best = null, bd = 0.35;
    for (const s of segs) { const d = segDist(h.x, h.z, s.seg); if (d < bd) { bd = d; best = s; } }
    if (!best) continue;
    const [ax, az, bx, bz] = best.seg, L = Math.hypot(bx - ax, bz - az) || 1;
    best.sama.push({ s: best, x: h.x, z: h.z, y: h.y, kind: h.kind, nx: -(bz - az) / L, nz: (bx - ax) / L, by: null });
  }
}
function segDist(x, z, [ax, az, bx, bz]) {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
}

// 塀・柵の線：点の並び pts（[[x,z],…]）を区画に分けて、当たりと体力のある柵にする
// o: { team = 0, hp = 400, segLen = 6, closed = false, gaps = [区画の番号…], name = '柵', mesh = palisade, tall }
// o.sama：狭間の間合い（m）。塀の形（mesh）には meshOpt.samaStep として渡すので、同じ所に穴を描く。o.h：塀の高さ（上越しに撃てるか・矢が越えるか）
// 区画の外向き（nx, nz）は、点の並びの左手側。閉じた輪を時計回りに並べると外向きになる
export function wallLine(...a) { return drainSteps(wallLineK(...a)); }
export function* wallLineK(rt, pts, o = {}) {
  const { team = 0, hp = 400, segLen = 6, closed = false, gaps = [], name = '柵', side = '' } = o;
  const out = [];
  const P = closed ? [...pts, pts[0]] : pts;
  let k = 0;
  // 普通の柵の線は、区画（壊れる単位）を保ったまま一つの束で描く（区画ごとに一回ずつ描いていた）
  const own = !o.mesh && !(o.meshOpt && o.meshOpt.batch) ? makeSimpleBatch() : null;
  if (own) o = { ...o, meshOpt: { ...(o.meshOpt || {}), batch: own } };
  for (let i = 0; i < P.length - 1; i++) {
    yield 1; const [ax, az] = P[i], [bx, bz] = P[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.round(len / segLen));
    for (let j = 0; j < n; j++, k++) {
      if (gaps.includes(k)) continue;
      const t0 = j / n, t1 = (j + 1) / n;
      const seg = [ax + (bx - ax) * t0, az + (bz - az) * t0, ax + (bx - ax) * t1, az + (bz - az) * t1];
      const nx = -(bz - az) / len, nz = (bx - ax) / len;
      const s = rt.army.addStruct({ seg, side, nx, nz, hp, maxHp: hp, team, name, idx: k });
      if (o.sama) s.samaStep = o.sama;
      if (o.h) s.h = o.h;
      s.mesh = (o.mesh || palisade)(rt.world, seg, o.sama ? { ...(o.meshOpt || {}), samaStep: o.sama } : o.meshOpt || {});
      if (!s.mesh.isBatchedPart) rt.scene.add(s.mesh);
      out.push(s);
    }
  }
  yield 1; if (own) yield* finalizeSimpleBatchK(rt, own);
  return out;
}
// 円い囲い（砦・馬出）。gapAt：口を開ける向き（ラジアン、0 = +z）、gapW：口の幅（ラジアン）
export function ringWall(rt, cx, cz, r, o = {}) {
  const n = Math.max(6, Math.round((2 * Math.PI * r) / (o.segLen || 5)));
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (o.gapAt !== undefined) {
      let d = Math.abs(((a - o.gapAt + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (d < (o.gapW || 0.5) / 2) { pts.push(null); continue; }
    }
    pts.push([cx + Math.sin(a) * r, cz + Math.cos(a) * r]);
  }
  // 口のところで線を切って、いくつかの線にする
  const runs = []; let cur = [];
  const order = o.gapAt !== undefined ? rotateToGap(pts) : [...pts, pts[0]];
  for (const p of order) { if (!p) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(p); }
  if (cur.length > 1) runs.push(cur);
  return runs.flatMap((pp) => wallLine(rt, pp, { ...o, segLen: 999 }));
}
function rotateToGap(pts) {
  const i = pts.indexOf(null);
  return [...pts.slice(i), ...pts.slice(0, i), null];
}
// 壊れた柵の跡（切り株）を置く
export function brokenWall(rt, s) {
  s.stumps = stumps(rt.world, s.seg);
  rt.scene.add(s.stumps);
}
// 柵の破れ目を探す（攻め手が入り込む所）
export function nearestGap(segs, x, z) {
  let gap = null, gd = Infinity;
  for (const s of segs) {
    if (s.alive) continue;
    const d = Math.hypot(x - (s.seg[0] + s.seg[2]) / 2, z - (s.seg[1] + s.seg[3]) / 2);
    if (d < gd) { gd = d; gap = s; }
  }
  return gap;
}
