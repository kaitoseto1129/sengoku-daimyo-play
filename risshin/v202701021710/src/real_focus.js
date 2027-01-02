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
import { realCapOf, rootCapExtra } from './device_tier.js';
import { hideList } from './k1433_seki.js';
const FR = new THREE.Frustum(), M4 = new THREE.Matrix4(), V3 = new THREE.Vector3();

const OFF = typeof location !== 'undefined' && /[?&]k749off\b/.test(location.search);
// 12/07 K794 続き（kaito「近くが大事 携帯も」・本人の目の前 15〜45m が空き）：本物の枠を、本人の向く前（カメラの向き）15〜45m の斬り合いへ先に配る共通の決め。
//   frontOf＝本人の位置と向き（カメラ→本人。無ければ本人の向き）。frontCost＝前の帯（15〜45m・左右 60° の内）なら 0、外は帯からの遠さ（後ろは 60m 遠い扱い）。
//   realFocus の詰める順・battle_army_kit.js の wake（入れ替えの順と取る兵の真ん中）・sleepFarFor（前の帯は眠らせない）が同じ物差しで並べる。止める：?k1207mae=0
export const FRONT_ON = !(typeof location !== 'undefined' && /[?&]k1207mae=0\b/.test(location.search));
export function frontOf(rt) {
  const u = rt.player?.u, P = u?.pos; if (!P) return null;
  const cam = rt.camera?.position; let fx, fz;
  const cd = cam ? Math.hypot(P.x - cam.x, P.z - cam.z) : 0;
  if (cd > 0.5) { fx = (P.x - cam.x) / cd; fz = (P.z - cam.z) / cd; }
  else { const y = rt.player.yaw ?? u.heading ?? 0; fx = Math.sin(y); fz = Math.cos(y); }
  return { x: P.x, z: P.z, fx, fz };
}
export function frontCost(F, x, z) {
  if (!F) return 0;
  const dx = x - F.x, dz = z - F.z, d = Math.hypot(dx, dz);
  const cos = d > 0.1 ? (dx * F.fx + dz * F.fz) / d : 1;
  return (d < 15 ? 15 - d : d > 45 ? d - 45 : 0) + (cos >= 0.5 ? 0 : (0.5 - cos) * 40);
}
// 12/12 クラウドわ（K365 重さ）：ANON0＝ANON から供（officerGuard）の項だけ抜いた物。下の眠らせで供を『officerGuard を外したら名の無い兵か』と見るのに
//   兵を丸ごと写していた（{ ...u, officerGuard: null }＝兵の字 九百ほどの写しを供一人ごとに・関ヶ原 iPhone 横の真似で一歩 77KB の作り捨ての多く）。答えは同じ。?k1212rf=0 で前
const ANON0 = (u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.mounted && !u.stdHeld && !u.isStandard && !u.keepReal && !u.banner
  && u.type !== 'busho' && u.type !== 'cavalry' && u.type !== 'porter';
const ANON = (u) => ANON0(u) && !(u.officerGuard && u.officerGuard.alive);
const K1212RF = typeof location === 'undefined' || !/[?&]k1212rf=0\b/.test(location.search);
const K468RF = typeof location === 'undefined' || !/[?&]k468rf=0/.test(location.search);
const LOOSE = (u) => !u.name && !u.isPlayer && !u.isSub && !u.invuln && !u.isStandard && !u.stdHeld && !u.isStruct && u.type !== 'busho' && u.type !== 'porter';
// 12/22 K1330（遊んだ人の doc・越前一向「兵の服装が途中で変わる」）：眠らせた兵の覚え（lookOf）は旗・具足の色・紋だけで、起こした兵は
//   小袖・鉢巻・僧の裹頭・袈裟を失い、並の足軽（陣笠・桶側胴）の姿で戻っていた（越前一向の門徒・衆徒）。姿の項も覚えて同じ姿で起こす。?k1330=0 で前
const K1231SW = typeof location === 'undefined' || !/[?&]k1231sw=0(&|$)/.test(location.search);
const K1330 = typeof location === 'undefined' || !/[?&]k1330=0\b/.test(location.search);
const LOOK_K = ['kosode', 'kosodeCol', 'sohei', 'soheiV', 'monk', 'hat', 'kato', 'kesa', 'cloth', 'kote', 'sode', 'menpo', 'tenugui', 'haramaki', 'doStyle', 'lace', 'hachi', 'kazuki', 'bozu', 'obi', 'honnoCloth', 'dirt', 'tier', 'hakCol'];
const lookOf = (u) => { const L = u.look || {}, o = {}; if (L.flag != null) o.flag = L.flag; if (L.armor != null) o.armor = L.armor; if (L.mon != null && L.mon !== 'none') o.mon = L.mon; if (K1330 && (L.kosode || L.sohei || L.monk)) for (const k of LOOK_K) if (L[k] != null && L[k] !== false) o[k] = L[k]; return o; };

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
  const hard = Math.min(o.cap ?? 250, realCapOf(rt.def) - (rootCapExtra.rw || 0)), cap = hard - (o.margin ?? 6);
  let real = A.pendingSpawn || 0;
  for (const u of A.units) if (u.alive && !u.gone && u.type !== 'porter' && !u.isStruct && !u.group?._capOut) real++;   // 12/18：枠を別に取り分けた組（g._capOut・関ヶ原の前線）は数えない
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
      if (!ANON(u) && !(o.sleepGuards && u.officerGuard && (K1212RF ? ANON0(u) : ANON({ ...u, officerGuard: null })))) continue;
      const lo = lookOf(u), key = u.type + '|' + JSON.stringify(lo);
      const e = B.m.get(key) || { type: u.type, n: 0, o: lo }; e.n++; B.m.set(key, e);
      try { A.despawn(u); B.n++; left--; real--; S.slept++; } catch (e2) { e.n--; }
    }
    if (!B.n) g._rfBank = null;
  }
  // ③ 詰める：本人の近くの組を厚くする
  // 12/14 kaito「突然敵が生まれるのはやめて、ちゃんと布陣図通りに布陣」：戦の途中で組に兵を足して厚くする補充は止める（眠らせた兵を起こす②は入れ替えなので残す）。?k1214edge=0 で前
  if (!/[?&]k1214edge=0/.test(typeof location !== 'undefined' ? location.search : '')) return;
  let room = cap - real;
  if (room < 4) return;
  const near = [], FF = frontOf(rt);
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
    if (want >= 2) near.push({ g, d, want, fc: FRONT_ON ? frontCost(FF, c.x, c.z) : d });
  }
  // 12/07 K794 続き：本人の前 15〜45m の組から先に厚くする（同じ物差しなら近い順。毎回同じ順）
  near.sort((a, b) => a.fc - b.fc || a.d - b.d);
  for (const { g, want } of near) {
    if (room < 2) break;
    const n = Math.min(want, room, o.perTick ?? 8);
    const base = g.units.find((u) => u.alive && !u.gone && ANON(u) && u.type === 'ashigaru') || g.units.find((u) => u.alive && !u.gone && ANON(u));
    if (!base) continue;
    A.queueSpawn(g, [{ type: base.type === 'gun' || base.type === 'bow' ? base.type : 'ashigaru', n, o: lookOf(base) }]);
    room -= n; S.filled += n;
  }
}

// 12/12 クラウド 上田の持ち主（K-k05 11:25 の［未］・段1の真田の小隊十七人のうち十四人が命を残して消え、本人が田へ着いた時に敵六人）：
//   下の sleepFarFor は「本人が近づけば realFocus が起こす」前提だが、realFocus を回すのは関ヶ原だけで、布陣の部品（fujin_place.js freeRoom）から
//   眠らせた組は他の戦では二度と起きなかった。realFocus の回らない戦でも、眠らせた組（_wkSlept）は本人かカメラが 75m に来れば・画面に入れば、
//   上限の内で組の覚えから起こす（realFocus の ② と同じ決まり・一秒に一度・?wk0 で前）
// 12/26 K1226NW：眠らせた組の持ち場（anchor）が本人の四十m 内だと、起こした兵は持ち場の並び＝本人の足元に急に現れた（設楽原 殿の段の馬場隊・2〜8m）。
//   その時は k1433_seki.js と同じく本人から見えない所に出して持ち場まで歩かせる（数と型は同じ）。見えない所が無い時は覚えたまま次の回へ。?k1226nw=0 で前
const K1226NW = !(typeof location !== 'undefined' && /[?&]k1226nw=0(&|$)/.test(location.search));
const WK0 = typeof location !== 'undefined' && /[?&]wk0\b/.test(location.search);
function nearPost(g, P, list) {
  const near = (x, z) => Math.hypot(x - P.x, z - P.z) < 40;
  return near(g.anchor.x, g.anchor.z) || list.some((e) => e.o?.x != null && e.o?.z != null && near(e.o.x, e.o.z));
}
// 12/26 kaito2 毎時（K1342・kaito 12/22「急に敵が現れるのとか」「これたくさん言ってるのに治ってない」）：眠らせた組を起こす枠（本物の兵の上限）が、本人が遠い間は空かず、
//   寄って斬り合いが始まってから空くと、本人の 7〜35m・画面の中の組へ一度に兵が立った（act bot 描かず 874×402：利根坂『山崎吉家と旗本』7〜12m に四〜六人・
//   三方ヶ原『平手汎秀の手』32〜35m。出所は全部この wakeSlept）。カメラの 60m 内で画面に入っている組は起こさず待ち、画面から外れた時（振り向いた・通り過ぎた）か
//   60m より離れた時に起こす（出し入れは画面の外だけ）。数は A._k1342w。?k1342w=0 で前
const K1342W = typeof location !== 'undefined' && !/[?&]k1342w=0(&|$)/.test(location.search);   // 1/02 雲C5：?try=1 の陰から皆の既定へ（docs/specs/k1342w_kitei_0102.md）
const SP = new THREE.Sphere();
export function wakeSlept(rt) {
  if (OFF || WK0 || rt.over || !rt.army || !rt.player?.u || rt.flags._rf) return 0;   // realFocus の回る戦（関ヶ原）はそちらが起こす
  const A = rt.army, P = rt.player.u.pos, cam = rt.camera?.position;
  let any = false; for (const g of A.groups) if (g._wkSlept && g._rfBank?.n) { any = true; break; }
  if (!any) return 0;
  const C = rt.camera; let seen = () => false;
  if (C && C.projectionMatrix) { C.updateMatrixWorld?.(); FR.setFromProjectionMatrix(M4.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); seen = (c) => { V3.set(c.x, rt.world?.heightAt ? rt.world.heightAt(c.x, c.z) + 1 : 1, c.z); return FR.containsPoint(V3) && Math.hypot(c.x - P.x, c.z - P.z) < 140; }; } let inFrame = () => false;
  if (K1342W && C && C.projectionMatrix && cam) inFrame = (c, g) => { let r2 = 81; for (const u of g.units) if (u.alive && !u.gone) { const q = (u.pos.x - c.x) ** 2 + (u.pos.z - c.z) ** 2; if (q > r2) r2 = q; } const r = Math.min(40, Math.sqrt(r2) + 3);   // 備の広がり（兵は備のどの席にも立つ）
    if (Math.hypot(c.x - cam.x, c.z - cam.z) - r > 60) return false; SP.center.set(c.x, rt.world?.heightAt ? rt.world.heightAt(c.x, c.z) + 1 : 1, c.z); SP.radius = r; return FR.intersectsSphere(SP); };
  const hard = realCapOf(rt.def) - (rootCapExtra.rw || 0);   // 12/27 根の直し②四段目：休ませた遠い兵で空いた席は、遠い組を起こすのに使わず視界の行（fujin_place.js）へ残す（旗なしは 0）
  let real = A.pendingSpawn || 0;
  for (const u of A.units) if (u.alive && !u.gone && u.type !== 'porter' && !u.isStruct && !u.group?._capOut) real++;   // 12/18：枠を別に取り分けた組（g._capOut・関ヶ原の前線）は数えない
  let woke = 0;
  for (const g of A.groups) {
    const B = g._rfBank; if (!g._wkSlept || !B || !B.n || g.routed) continue;
    const c = center(g); if (!c) { g._rfBank = null; g._wkSlept = false; continue; }
    if (Math.hypot(c.x - P.x, c.z - P.z) > 75 && (!cam || Math.hypot(c.x - cam.x, c.z - cam.z) > 75) && !seen(c)) continue;
    if ((rt.t || 0) > 20 && inFrame(c, g)) { A._k1342w = (A._k1342w || 0) + 1; continue; }   // K1342：映っている近い組は、画面から外れるまで起こさない
    let free = hard - real; if (free <= 0) break;
    const take = [];
    for (const [k, v] of B.m) { if (free <= 0) break; const n = Math.min(v.n, free); take.push({ k, v, n }); free -= n; }
    let list = take.map(({ v, n }) => ({ type: v.type, n, o: { ...v.o } }));
    if (list.length && K1226NW && nearPost(g, P, list)) list = hideList(rt, g, list);
    if (!list) continue;
    for (const { k, v, n } of take) { v.n -= n; B.n -= n; real += n; woke += n; if (!v.n) B.m.delete(k); }
    if (list.length) { A.queueSpawn(g, list); g._rfAwake = rt.t + 20; }
    if (!B.n) { g._rfBank = null; g._wkSlept = false; }
  }
  return woke;
}

// 12/06 kaito「近くは必ず生きていないと」：近づいた備を本物へ替える枠（battle_army_kit.js wake）が足りない時、
//   本人とカメラから farR より遠く・画面の外・斬り合っていない組の名の無い兵を眠らせて n 人まで空ける（組は消えない。数は組の覚えに残り、本人が近づけば realFocus が起こす）
// 12/07 K794（長：K801 と一つの枠の配り）：o.attackOk＝140m より先・画面の外で斬り合う組（order attack）も眠らせる（その場で戦っている組なので起こしても行き先では湧かない）。既定は前のまま
export function sleepFarFor(rt, n, farR = 90, o = {}) {
  if (OFF || n <= 0 || !rt.army || !rt.player?.u) return 0;
  const A = rt.army, me = rt.player.u, P = me.pos, cam = rt.camera?.position, C = rt.camera;
  let seen = () => false;
  if (C && C.projectionMatrix) { C.updateMatrixWorld?.(); FR.setFromProjectionMatrix(M4.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); seen = (c) => { V3.set(c.x, rt.world?.heightAt ? rt.world.heightAt(c.x, c.z) + 1.5 : 1.5, c.z); return FR.containsPoint(V3) && Math.hypot(c.x - P.x, c.z - P.z) < 140; }; }   // 140m より先は霞と描いた兵の中（眠らせても見た目は変わらない）
  const cand = [], FF = FRONT_ON ? frontOf(rt) : null;
  for (const g of A.groups) {
    // kaito 12/06「眠らせればいいじゃん 全部こっちが優先だよ。あとで起こせばいい」：台本の眠らせない印（_noShed・_rfNoSleep・行軍の列）も眠らせる。本人が 75m に来れば起こす
    if (!g.units || g.isPlayerSquad || g.isTomo || g.routed) continue;
    // 12/08 設楽原の柵の切れ目ない列（shFill）は、遠い間は army.parked で数に入らず、ここで眠らせると起こす手が無く、本人が来た時に柵の内が空だった（kaito「柵の内にびっしり整列」）
    if (g.shFill) continue;
    // 12/11 クラウド jolly（kaito_play_1211 の17・39）：筋書きが後で本人へ打って出させる組（g.noSleepFar・稲葉山の大手の斎藤勢と新手）は、坂の上で待つ間に三人まで眠らされ、
    //   起こす枠も無いまま三人で鹿垣へ来て、本人が一人も討たないうちに段が済んでいた→眠らせない（印の付いた組だけ）
    if (g.noSleepFar) continue;
    // 12/31 iMac JPjoy（docs/specs/k1231_nami_nemuri.md）：波を集めて出所で待つ組（wave_gather.js・下知は一時 hold）と本人へ行軍中の組は、これから着く寄せなので眠らせない（depth_reserve.js pruneFar と同じ決まり）。
    //   立って 0.3 秒で hold に替わるため、下の「動いている組は除く」を抜け、大河内の「阿坂の殿」は 164m 先で十人が一人になっていた。?k1231sw=0 で前
    if (K1231SW && (g._k781Hold || g._k712Walk)) continue;
    // 12/06 kaito「敵本陣近くで味方がスポーンしてる」：動いている組を眠らせると、残した数人が歩き続け、起こした時に行き先（敵の陣の近く）で一度に湧いた。持ち場で待つ組だけ眠らせる
    if (g.order === 'move' || (g.order === 'attack' && !o.attackOk) || g.order === 'path' || g.order === 'retreat' || g.order === 'follow') continue;
    const c = center(g); if (!c || c.n <= (o.keep ?? 3)) continue;   // 12/24 K1224N4：o.keep＝残す人数（既定三人）
    if (g.order === 'attack' && Math.hypot(c.x - P.x, c.z - P.z) < 140) continue;
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d < farR || (cam && Math.hypot(c.x - cam.x, c.z - cam.z) < farR) || seen(c) || (busy(g) && d < 140)) continue;   // 140m より先の斬り合いも眠らせる（勝ち負けは台本の数えが決める戦だけ＝wakeSwap）
    // 12/07 K794 続き（揺れ）：起こしてから二十秒の組（realFocus の _rfAwake）と、前の帯の組は眠らせない（起こす→すぐ眠らせる の出し入れをやめる）
    if (FF && ((g._rfAwake || 0) > rt.t || frontCost(FF, c.x, c.z) === 0)) continue;
    cand.push({ g, d });
  }
  cand.sort((a, b) => b.d - a.d);   // 遠い組から（同じ遠さは組の並びの順のまま＝毎回同じ）
  let freed = 0;
  for (const { g } of cand) {
    if (freed >= n) break;
    const us = g.units.filter((u) => u.alive && !u.gone);
    let left = us.length;
    // 12/09 kaito2 毎時二 K468（高遠の織田信忠：始めに旗本十五人のうち十二人が眠らされ、台本の道で塀際へ進んだ信忠が二人だけを連れて城兵の前に立った＝単騎の延べ 102/145）：
    //   名のある将の付いた組は六人まで残す（将の十五m 内に味方三人以上＝lone_general.js の単騎の物差しを越える）。?k468rf=0 で前
    const keepN = K468RF && us.some((u) => u.type === 'busho' && u.name) ? 6 : o.keep ?? 3;
    const B = g._rfBank || (g._rfBank = { n: 0, m: new Map() });
    for (const u of us.slice().reverse()) {
      if (left <= keepN || freed >= n) break;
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

// 12/07 K794 続き（任務5 で前の味方 0〜1・斬り合い 1〜5：枠は前の帯の敵 40 で埋まっても、味方の組は本人の 17〜75m 後ろにいて、目の前で敵味方がぶつからない）：
//   本人の 60m 内の敵の真ん中が前にある時、本人の後ろ・横で待つ／攻める味方の組を n 組まで、本人と敵の間（本人の 18m 前・左右に散らす）へ押し出して槍を合わせさせる。
//   名のある将の旗本・本人の組・供・崩れた組・逃げる組・台本の印（g._noPush）は動かさない。3 秒ごと。一つの組は 12 秒に一度まで（行ったり来たりしない）。?k1207mae=0 で前
export function frontPush(rt, o = {}) {
  if (!FRONT_ON || OFF || rt.over || !rt.army || !rt.player?.u?.alive) return 0;
  const F = rt.flags, S = F._fp || (F._fp = { t: 0, n: 0 });
  if (S.t > rt.t) return 0;
  S.t = rt.t + (o.every ?? 3);
  const A = rt.army, me = rt.player.u, P = me.pos, R = o.foeR ?? 60;
  let fx = 0, fz = 0, fn = 0;
  for (const u of A.units) if (u.alive && !u.gone && u.team !== me.team && !u.isStruct && !u.fleeing) { const dx = u.pos.x - P.x, dz = u.pos.z - P.z; if (dx * dx + dz * dz < R * R) { fx += dx; fz += dz; fn++; } }
  if (fn < (o.minFoe ?? 8)) return 0;
  const fl = Math.hypot(fx, fz) || 1; fx /= fl; fz /= fl;
  const ahead = o.ahead ?? 18, list = [];
  for (const g of A.groups) {
    if (!g.units || g.team !== me.team || g.isPlayerSquad || g.isTomo || g.routed || g._noPush || g.kind === 'honjin' || /本陣|旗本/.test(g.name || '')) continue;
    if (g.order !== 'attack' && g.order !== 'hold' && g.order !== 'yari') continue;
    if ((g._fpT || 0) > rt.t || (o.ok && !o.ok(rt, g))) continue;
    const c = center(g); if (!c || c.n < 3) continue;
    const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz);
    if (d > (o.allyR ?? 80)) continue;
    const cos = d > 0.1 ? (dx * fx + dz * fz) / d : 0;
    if (cos > 0.5 && d > 10) continue;   // もう前にいる組はそのまま
    list.push({ g, d });
  }
  list.sort((a, b) => a.d - b.d);
  let k = 0;
  for (const { g } of list) {
    if (k >= (o.n ?? 3)) break;
    const side = (k % 3 - 1) * 12, at = { x: P.x + fx * ahead - fz * side, z: P.z + fz * ahead + fx * side };
    g.order = 'attack'; g.dest = null; g.path = null; g.onArrive = null; g.focus = null; g.anchor = at;
    g.aggro = Math.max(g.aggro || 0, 12); g.seekRange = Math.max(g.seekRange || 0, 26); g._fpT = rt.t + 12;
    k++; S.n++;
  }
  return k;
}
