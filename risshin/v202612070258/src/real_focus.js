// ======================================================================
// K749（kaito 12/05「関ヶ原やってみたけど、全然天王寺レベルじゃないね・兵もいないし」）：本物の兵の枠を本人の周りへ寄せる（共通・戦の def.realFocus で入れる）
//   天王寺（ほめた物・物差し）は戦場が狭く、本物の兵 250 の全部が本人の 80m 内にいる（描かずの数え 始め 176・60秒 163）。
//   広い戦場（関ヶ原 k06：東西 2.6km）は同じ 250 が布陣の通り遠くの陣に散り、本人の 80m 内は始め 32・敵 0 だった（docs/status/k749/README.md）。
//   noFake（K285「本物の兵しか映したらいけない」）なので遠くを絵の兵で見せる手は使えない。
//   そこで：
//   ① 眠らせる：本人とカメラから sleepR（既定 150m）より遠く・画面の外・持ち場で待つ（hold・stay）・誰とも斬り合っていない組は、名の無い兵を keep 人まで外し、
//      外した兵の型と旗・具足を組に覚えておく（名のある将・旗持ち・馬・将の供は残す。組は消えない＝筋書きの alive(g) はそのまま）。
//   ② 起こす：本人かカメラが wakeR（既定 130m）の内へ来た組・画面に seeR（230m）内で映った組・持ち場を離れて動き出した組は、覚えた兵を同じ組へ出し直す（見える所には湧かせない＝battle.js の guardSpawn）。
//   ③ 詰める：空いた枠で、本人の nearR（既定 70m）の内の組（味方・o.foeOk が許す敵）を、その組が一番多かった時の topUp 倍まで足して厚くする。
//   本物の兵の総数は端末の上限（realCapOf）の margin 手前まで＝重さは今と同じ（数は増やさない・置き場だけ本人の周りへ）。
//   止める：?k749off（前後の写真）・def.realFocus を書かない戦は何もしない。
// ======================================================================
import * as THREE from 'three';
import { realCapOf } from './device_tier.js';
const FR = new THREE.Frustum(), M4 = new THREE.Matrix4(), V3 = new THREE.Vector3();

const OFF = typeof location !== 'undefined' && /[?&]k749off\b/.test(location.search);
const ANON = (u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && !u.keepReal && !u.banner
  && u.type !== 'busho' && u.type !== 'cavalry' && u.type !== 'porter' && !(u.officerGuard && u.officerGuard.alive);
const LOOSE = (u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.isStandard && !u.stdHeld && !u.isStruct && u.type !== 'busho' && u.type !== 'porter';
const lookOf = (u) => { const L = u.look || {}, o = {}; if (L.flag != null) o.flag = L.flag; if (L.armor != null) o.armor = L.armor; if (L.mon != null && L.mon !== 'none') o.mon = L.mon; return o; };

function center(g) {
  let x = 0, z = 0, n = 0;
  for (const u of g.units) if (u.alive && !u.gone) { x += u.pos.x; z += u.pos.z; n++; }
  return n ? { x: x / n, z: z / n, n } : null;
}
function busy(g) {
  for (const u of g.units) if (u.alive && !u.gone && (u.atk || u.swing || u.bind || u.charging || u.fleeing)) return true;
  return false;
}

export function realFocus(rt, o = {}) {
  if (OFF || rt.over || !rt.army || !rt.player?.u?.alive) return;
  const F = rt.flags, S = F._rf || (F._rf = { t: 0, slept: 0, woke: 0, filled: 0 });
  if (S.t > rt.t) return;
  S.t = rt.t + (o.every ?? 1);
  const A = rt.army, me = rt.player.u, P = me.pos, cam = rt.camera?.position;
  const sleepR = o.sleepR ?? 150, wakeR = o.wakeR ?? 130, seeR = o.seeR ?? 230, keep = o.keep ?? 3, nearR = o.nearR ?? 70, topUp = o.topUp ?? 2;
  // 画面の中（カメラの視錐台）にある組は、seeR まで起きたまま（霞の端 280m の手前）。画面の外の組だけ眠らせる
  const C = rt.camera; let seen = () => false;
  if (C && C.projectionMatrix) { C.updateMatrixWorld?.(); FR.setFromProjectionMatrix(M4.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); seen = (c) => { V3.set(c.x, rt.world?.heightAt ? rt.world.heightAt(c.x, c.z) + 1.5 : 1.5, c.z); return FR.containsPoint(V3) && Math.hypot(c.x - (cam?.x ?? P.x), c.z - (cam?.z ?? P.z)) < seeR; }; }
  const hard = Math.min(o.cap ?? 250, realCapOf(rt.def)), cap = hard - (o.margin ?? 6);
  let real = A.pendingSpawn || 0;
  for (const u of A.units) if (u.alive && !u.gone && u.type !== 'porter' && !u.isStruct) real++;
  const far = (c, R) => Math.hypot(c.x - P.x, c.z - P.z) > R && (!cam || Math.hypot(c.x - cam.x, c.z - cam.z) > R) && !seen(c);
  const groups = A.groups.filter((g) => g.units && !g.isPlayerSquad && !g.isTomo && !g.routed && (!g.marchDeco || o.fillMarch));
  // ② 起こす（先に。起こす枠が無ければ、遠い別の組を眠らせて空ける）
  for (const g of groups) {
    const B = g._rfBank; if (!B || !B.n) continue;
    const c = center(g); if (!c) { g._rfBank = null; continue; }
    if (g._wkSlept && far(c, 75)) continue;   // 12/06 sleepFarFor で眠らせた組は、本人が近づくまで起こさない（動く組でも）
    const moving = g.order === 'move' || g.order === 'attack' || g.order === 'path' || g.order === 'retreat' || (o.wakeIf && o.wakeIf(rt, g));
    if (!moving && far(c, wakeR)) continue;
    g._rfAwake = rt.t + (o.awake ?? 20);   // 起こした組は二十秒は眠らせない（カメラを振るたびに出し入れしない）
    // 12/05 クラウド k06 持ち主：起こすのも端末の上限（hard）の内まで。入り切らない分は覚えたまま、次の一秒に枠が空けば出す
    //   （前は上限を見ずに全部出し、関ヶ原の十秒で本物の兵が 252＝上限250 を二越した）
    let free = hard - real; if (free <= 0) continue;
    const list = [];
    for (const [k, v] of B.m) { if (free <= 0) break; const n = Math.min(v.n, free); list.push({ type: v.type, n, o: { ...v.o } }); v.n -= n; B.n -= n; free -= n; real += n; S.woke += n; if (!v.n) B.m.delete(k); }
    if (list.length) A.queueSpawn(g, list);
    if (!B.n) { g._rfBank = null; g._wkSlept = false; }
  }
  // ① 眠らせる
  for (const g of groups) {
    if (g.marchDeco || g._noShed || g._rfNoSleep || (o.sleepOk && !o.sleepOk(rt, g))) continue;
    if (!(g.order === 'hold' || g.stay || g.fixed) || g.order === 'move' || g.order === 'attack') continue;
    if ((g._rfAwake || 0) > rt.t) continue;
    const c = center(g); if (!c || c.n <= keep || !far(c, sleepR) || busy(g)) continue;
    const us = g.units.filter((u) => u.alive && !u.gone);
    let left = us.length;
    const B = g._rfBank || (g._rfBank = { n: 0, m: new Map() });
    for (const u of us.slice().reverse()) {
      if (left <= keep) break;
      // o.sleepGuards（関ヶ原 k06）：将の供（officerGuard）も名の無い兵なら眠らせる（起こせば lord_retinue が近い順に供へ戻す。遠く画面の外の組だけ）
      if (!ANON(u) && !(o.sleepGuards && u.officerGuard && ANON({ ...u, officerGuard: null }))) continue;
      const lo = lookOf(u), key = u.type + '|' + JSON.stringify(lo);
      const e = B.m.get(key) || { type: u.type, n: 0, o: lo }; e.n++; B.m.set(key, e);
      try { A.despawn(u); B.n++; left--; real--; S.slept++; } catch (e2) { e.n--; }
    }
    if (!B.n) g._rfBank = null;
  }
  // ③ 詰める：本人の近くの組を厚くする
  let room = cap - real;
  if (room < 4) return;
  const near = [];
  for (const g of groups) {
    if (g._rfBank?.n || (g.noAI && !o.fillNoAI && !g.marchDeco)) continue;
    const c = center(g); if (!c) continue;
    g._rfPeak = Math.max(g._rfPeak || 0, c.n);
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d > nearR) continue;
    if (g.team !== me.team && !(o.foeOk && o.foeOk(rt, g))) continue;
    if (g.team === me.team && o.allyOk && !o.allyOk(rt, g)) continue;
    // 行軍の列（飾り・狙われない）は始めの道で本人の前を歩く大軍の芯：組の上限まで足す（始めの一枚から『兵がいる』）
    const want = (g.marchDeco ? (o.maxGroup ?? 48) : Math.min(o.maxGroup ?? 48, Math.round(g._rfPeak * topUp))) - c.n;
    if (want >= 2) near.push({ g, d, want });
  }
  near.sort((a, b) => a.d - b.d);
  for (const { g, want } of near) {
    if (room < 2) break;
    const n = Math.min(want, room, o.perTick ?? 8);
    const base = g.units.find((u) => u.alive && !u.gone && ANON(u) && u.type === 'ashigaru') || g.units.find((u) => u.alive && !u.gone && ANON(u));
    if (!base) continue;
    A.queueSpawn(g, [{ type: base.type === 'gun' || base.type === 'bow' ? base.type : 'ashigaru', n, o: lookOf(base) }]);
    room -= n; S.filled += n;
  }
}

// 12/06 kaito「近くは必ず生きていないと」：近づいた備を本物へ替える枠（battle_army_kit.js wake）が足りない時、
//   本人とカメラから farR より遠く・画面の外・斬り合っていない組の名の無い兵を眠らせて n 人まで空ける（組は消えない。数は組の覚えに残り、本人が近づけば realFocus が起こす）
// 12/07 K794（長：K801 と一つの枠の配り）：o.attackOk＝140m より先・画面の外で斬り合う組（order attack）も眠らせる（その場で戦っている組なので起こしても行き先では湧かない）。既定は前のまま
export function sleepFarFor(rt, n, farR = 90, o = {}) {
  if (OFF || n <= 0 || !rt.army || !rt.player?.u) return 0;
  const A = rt.army, me = rt.player.u, P = me.pos, cam = rt.camera?.position, C = rt.camera;
  let seen = () => false;
  if (C && C.projectionMatrix) { C.updateMatrixWorld?.(); FR.setFromProjectionMatrix(M4.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); seen = (c) => { V3.set(c.x, rt.world?.heightAt ? rt.world.heightAt(c.x, c.z) + 1.5 : 1.5, c.z); return FR.containsPoint(V3) && Math.hypot(c.x - P.x, c.z - P.z) < 140; }; }   // 140m より先は霞と描いた兵の中（眠らせても見た目は変わらない）
  const cand = [];
  for (const g of A.groups) {
    // kaito 12/06「眠らせればいいじゃん 全部こっちが優先だよ。あとで起こせばいい」：台本の眠らせない印（_noShed・_rfNoSleep・行軍の列）も眠らせる。本人が 75m に来れば起こす
    if (!g.units || g.isPlayerSquad || g.isTomo || g.routed) continue;
    // 12/06 kaito「敵本陣近くで味方がスポーンしてる」：動いている組を眠らせると、残した数人が歩き続け、起こした時に行き先（敵の陣の近く）で一度に湧いた。持ち場で待つ組だけ眠らせる
    if (g.order === 'move' || (g.order === 'attack' && !o.attackOk) || g.order === 'path' || g.order === 'retreat' || g.order === 'follow') continue;
    const c = center(g); if (!c || c.n <= 3) continue;
    if (g.order === 'attack' && Math.hypot(c.x - P.x, c.z - P.z) < 140) continue;
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d < farR || (cam && Math.hypot(c.x - cam.x, c.z - cam.z) < farR) || seen(c) || (busy(g) && d < 140)) continue;   // 140m より先の斬り合いも眠らせる（勝ち負けは台本の数えが決める戦だけ＝wakeSwap）
    cand.push({ g, d });
  }
  cand.sort((a, b) => b.d - a.d);   // 遠い組から
  let freed = 0;
  for (const { g } of cand) {
    if (freed >= n) break;
    const us = g.units.filter((u) => u.alive && !u.gone);
    let left = us.length;
    const B = g._rfBank || (g._rfBank = { n: 0, m: new Map() });
    for (const u of us.slice().reverse()) {
      if (left <= 3 || freed >= n) break;
      if (!LOOSE(u)) continue;   // 名の無い兵なら、騎馬・供・台本の印の付いた兵も眠らせる（kaito「全部こっちが優先」）
      const lo = lookOf(u), key = u.type + '|' + JSON.stringify(lo);
      const e = B.m.get(key) || { type: u.type, n: 0, o: lo }; e.n++; B.m.set(key, e);
      try { A.despawn(u); B.n++; left--; freed++; } catch (e2) { e.n--; }
    }
    if (B.n) g._wkSlept = true; else g._rfBank = null;
  }
  (rt.flags._sfDbg ||= { calls: 0, freed: 0 }); rt.flags._sfDbg.calls++; rt.flags._sfDbg.freed += freed; rt.flags._sfDbg.cand = cand.length; rt.flags._sfDbg.groups = A.groups.length;
  return freed;
}
