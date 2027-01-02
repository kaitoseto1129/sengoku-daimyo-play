// K1433（kaito 12/24「残りのやり残したことも直して」・天王寺の関所の不通）：本物の兵の上限 150（K1270）は変えず、席の配りを直す。
//   本人の100m内の敵の本物が少ない時は、遠くて画面の外の味方を眠らせて（real_focus.js sleepFarFor）、眠り・上限で待っている近い敵の組を起こす。
//   ?try=1 の裏（?k1433seki=0 で前）。realFocus の回る戦（rt.flags._rf・関ヶ原）はそちらに任せる。
import { sleepFarFor } from './real_focus.js';
import { REALCAP_Q, K1433_SEKI_IDS, K1231MIX } from './device_tier.js';
import { isTouch } from './touch.js';
import { hiddenSpot, seenSpot } from './spawn_sight.js';

const OFF = globalThis.__k71off ? globalThis.__k71off('k1433seki') : true;
const NEED = 36;
// 12/25 08 UTC クラウドせ：携帯（isTouch）では入れ替えの組が初めから 16〜19 人で立つ（軽い描き 24）ので起こし直しは要らず、かえって本人の 21m 先で弓四人が湧き・
//   軽い描き 48 を隠し・画面の兵 40→26 にしていた（姉川 森可成の中の段・TOUCH=1 描くまま）。携帯は切り、パソコンの値だけで回す。?k1225nt=1 で携帯も入る
const NEARTOP = !(typeof location !== 'undefined' && /[?&]k1225nt=0\b/.test(location.search)) && (!isTouch || (typeof location !== 'undefined' && /[?&]k1225nt=1\b/.test(location.search)));   // 天王寺の物差し：本人の100m内の敵の本物 約42

export function sekiTick(rt, dt) {
  const MIX = typeof K1231MIX !== 'undefined' && K1231MIX && rt?.army?._k1231mix;   // 12/31 K1231MIX（軽い型の戦だけ）
  if ((OFF && !MIX) || !REALCAP_Q || !rt || !(K1433_SEKI_IDS.has(rt.world?.def?.battleId) || MIX) || rt.over || !rt.army || !rt.player?.u?.alive || rt.flags?._rf || rt.flags?.ending || rt.def?.dojo || rt.def?.town) return;
  if ((rt._k1433s = (rt._k1433s ?? 1) - dt) > 0) return;
  rt._k1433s = 3;
  const A = rt.army, me = rt.player.u, P = me.pos;
  let near = 0, real = A.pendingSpawn || 0;
  for (const u of A.units) {
    if (!u.alive || u.gone || u.isStruct || u.type === 'porter') continue;
    real++;
    if (u.team !== me.team && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 100) near++;
  }
  if (near >= NEED) return;
  const cand = [];
  for (const g of A.groups) {
    if (g.team === me.team || g.routed || !g._rfBank?.n) continue;
    const c = g.count ? g.center() : g.anchor; if (!c) continue;
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d < 150) cand.push({ g, d });
  }
  if (!cand.length) return;
  cand.sort((a, b) => a.d - b.d);
  let need = NEED - near;
  let free = REALCAP_Q - real;
  if (free < need) free += sleepFarFor(rt, need - free, 90);
  for (const { g } of cand) {
    if (need <= 0 || free <= 0) break;
    const B = g._rfBank, take = [], need0 = need, free0 = free;
    for (const [k, v] of B.m) {
      const n = Math.min(v.n, need, free); if (n <= 0) break;
      take.push({ k, v, n }); need -= n; free -= n;
    }
    let list = take.map(({ v, n }) => ({ type: v.type, n, o: { ...v.o } }));
    // 下の nearTopTick と同じ：寄せの組の持ち場（行き先）が本人の四十m 内なら、見えない所から歩かせる。所が無ければ覚えたまま次の回（?k1225us=0 で前）
    if (list.length && K1225US && needHide(rt, g, P, list)) list = fromHidden(rt, g, list);
    if (!list) { need = need0; free = free0; continue; }
    for (const { k, v, n } of take) { v.n -= n; B.n -= n; if (!v.n) B.m.delete(k); }
    if (list.length) { A.queueSpawn(g, list); g._rfAwake = rt.t + 20; }
    if (!B.n) { g._rfBank = null; g._wkSlept = false; }
  }
}

// 12/25 JPjoy ⑩の十五（臼井城の試し遊び：上杉の鉄砲衆が本人の 1〜4m に急に現れた・337秒の新手も同じ）：組の持ち場（anchor）は寄せの行き先で、本人の立つ持ち場の事が多い。
//   そこへ起こした兵を足すと目の前に現れた（画面の外へずらす guardSpawn の仮の持ち場は次のコマに戻るので、一コマ二人ずつの残りはやはり持ち場に出る）。
//   起こす兵は本人から見えない所（hiddenSpot）に置き場を決めて出し、組の持ち場へ歩かせる（数と型は同じ）。見えない所が無い時は覚えたまま次の回へ。?k1225us=0 で前
const K1225US = !(typeof location !== 'undefined' && /[?&]k1225us=0\b/.test(location.search));
// 12/26 K1226AW：姉川の台本の備（g.aneSource。b_anegawa.js deploy の浅井の殿など）は寄せでない（fleeDir なし）が、持ち場の備が本人の四十m 内なら、寄せの組と同じく
//   足す兵は備の後ろの見えない所から歩かせる（本人が殿へ斬り込んだ時、削っていた十一人が 2.6〜15m の並びの中に現れた）。?k1226aw=0 で前
const K1226AW = !(typeof location !== 'undefined' && /[?&]k1226aw=0\b/.test(location.search));
//   台本の備は持ち場（anchor）が四十m より遠くても、覚えた兵の置き場（o.x・o.z＝元の陣の並び）が本人の四十m 内なら同じ（浅井の殿：持ち場 (24,-36) は 42〜50m、並びは 11〜18m）
function needHide(rt, g, P, list) {
  const near = (x, z) => Math.hypot(x - P.x, z - P.z) < 40;
  if (K1226AW && g.aneSource) return near(g.anchor.x, g.anchor.z) || list.some((e) => e.o?.x != null && e.o?.z != null && near(e.o.x, e.o.z));
  return !!g.fleeDir && near(g.anchor.x, g.anchor.z);
}
// 12/27 クラウド 鳥取の持ち主（act bot 0.1秒の跡で四本中三本：起こした川岸の組の四人が久松山の上 高さ92m の平らな所に出て、崖で岸の持ち場へ降りられず
//   ★『行き先があるのに20秒動かない兵』）：出す所から組の中心まで、六m おきの点が三つ続けて歩けない線（山・崖）は使わない（spawn_hide.js reachLine と同じ測り・?k1227rl=0 で前）
const K1227RL = !(typeof location !== 'undefined' && /[?&]k1227rl=0\b/.test(location.search));
function reachTo(W, a, b) {
  if (!W?.walkable || !b) return true;
  const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.min(60, Math.max(1, Math.ceil(L / 6)));
  let run = 0;
  for (let i = 1; i < n; i++) { const t = i / n; if (W.walkable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) === false) { if (++run >= 3) return false; } else run = 0; }
  return true;
}
function fromHidden(rt, g, list, side = false) {
  const c = g.count ? g.center() : g.anchor, W = rt.world;
  const ok = (q) => W?.walkable?.(q.x, q.z) !== false && !(W?.waterDepthAt?.(q.x, q.z) > 0.25) && Math.max(Math.abs(q.x), Math.abs(q.z)) <= (W?.def?.moveLim || rt.def?.moveLim || 176) - 12 && (!K1227RL || reachTo(W, q, c));
  // 出た側（fleeDir＝出所の向き。b_depth.js が寄せに書く）の見えない所。先に 65〜95m の見えない所（遠すぎると歩いて来る間に段が延びた）
  const P = rt.player.u.pos;
  let dx = g.fleeDir ? g.fleeDir.x : -Math.sin(g.facing || 0), dz = g.fleeDir ? g.fleeDir.z : -Math.cos(g.facing || 0);   // fleeDir の無い組は備の後ろ
  const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  let q = null;
  for (const k of [65, 80, 95]) for (const sh of [0, 22, -22, 45, -45]) {
    const s = { x: P.x + dx * k - dz * sh, z: P.z + dz * k + dx * sh };
    if (!q && !seenSpot(rt, s.x, s.z) && ok(s) && !rt.army.wallBetween?.(c, -1, s)) q = s;
  }
  // 眠り起こし（side）は、下の百二十m より遠い所は使わない（歩いて着くまで七十秒余りで戦に間に合わなかった）。出た側の左右（本人から八十〜百m）の見えない所を足して探し、
  //   無ければ覚えたまま次の回へ
  if (side) for (const [k, w] of [[50, 65], [35, 80], [15, 90]]) for (const sg of [1, -1]) {
    const s = { x: P.x + dx * k - dz * w * sg, z: P.z + dz * k + dx * w * sg };
    if (!q && !seenSpot(rt, s.x, s.z) && ok(s) && !rt.army.wallBetween?.(c, -1, s)) q = s;
  }
  if (!side) q ||= hiddenSpot(rt, { x: P.x + dx * 10, z: P.z + dz * 10 }, ok, true);
  if (!q) return null;
  let i = 0;
  const out = [];
  for (const e of list) for (let k = 0; k < e.n; k++, i++) out.push({ ...e, n: 1, o: { ...e.o, x: q.x + (i % 4 - 1.5) * 1.4, z: q.z + Math.floor(i / 4) * 1.4 } });
  return out;
}
export const hideList = (rt, g, list) => fromHidden(rt, g, list, true);   // real_focus.js の眠り起こしも同じ置き方（K1226NW）

// 雲JP11 12/31（天王寺の数え・織豊徳65戦）：敵の波が出る時に上限150を味方が使い切っていると、敵の組は一人も立たずに削りの覚え（_ntBank）に残ったまま
//   になる（姉川の145秒で削った敵の覚え1777・近くに「新手 0+26」の組が並ぶ）。下の nearTopTick は本人の55m内だけなので起きない。本人の100m内の敵の本物が
//   少ない時に、百二十m内の敵の組の覚えを、本人から見えない所（fromHidden）にだけ起こして歩かせる。上限150は変えない（席は画面の外の遠い組を眠らせて空ける）。
//   席も見えない所も無ければ覚えたまま次の回。?jp11=0 で前
const JP11 = !(typeof location !== 'undefined' && /[?&]jp11=0\b/.test(location.search));
const JP11W = JP11 && !isTouch;   // 波を起こすのはパソコンだけ（携帯の真似の比べで長島が点66→27。携帯は前のまま）
const JP11_NEED = 30;   // 天王寺の物差し（本人の100m内の敵の本物 二十〜四十）
export function waveTick(rt, dt) {
  if (!JP11W || !REALCAP_Q || !rt || rt.over || !rt.army || !rt.player?.u?.alive || rt.flags?._rf || rt.flags?.ending || rt.def?.dojo || rt.def?.town) return;
  if ((rt._jp11 = (rt._jp11 ?? 2) - dt) > 0) return;
  rt._jp11 = 3;
  const A = rt.army, me = rt.player.u, P = me.pos;
  let near = 0, real = A.pendingSpawn || 0;
  for (const u of A.units) {
    if (!u.alive || u.gone || u.isPlayer) continue;
    real++;
    if (u.team !== me.team && !u.fleeing && !u.isStruct && !u.civ && !u.noTarget && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 100) near++;
  }
  if (near >= JP11_NEED) return;
  const cand = [];
  for (const g of A.groups) {
    if (g.team === me.team || g.routed || g.noAI || g.hidden || g.civ || !g._ntBank?.n) continue;
    const c = g.count ? g.center() : g.anchor; if (!c) continue;
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d < 120) cand.push({ g, d });
  }
  if (!cand.length) return;
  cand.sort((a, b) => a.d - b.d);
  let need = Math.min(24, JP11_NEED - near);
  let free = REALCAP_Q - real;
  if (free < need) free += sleepFarFor(rt, need - free, 90);
  for (const { g } of cand) {
    if (need <= 0 || free <= 0) break;
    let al = 0; for (const u of g.units) if (u.alive && !u.gone) al++;
    let k = Math.min(10 - al, need, free);
    if (k <= 0) continue;
    const B = g._ntBank, take = [];
    for (const [, v] of B.m) { const n = Math.min(v.n, k); if (n <= 0) break; take.push({ v, n }); k -= n; }
    let list = take.map(({ v, n }) => ({ type: v.type, n, o: { ...v.o } }));
    if (!list.length) continue;
    list = fromHidden(rt, g, list, true);
    if (!list) continue;
    for (const { v, n } of take) { v.n -= n; B.n -= n; need -= n; free -= n; }
    for (const [key, v] of B.m) if (!v.n) B.m.delete(key);
    g.capKeep = list.length; A.queueSpawn(g, list); g._rfAwake = rt.t + 20;
    if (!B.n) g._ntBank = null;
  }
}

// 12/25 クラウドせ（優先1「寄ると兵が別の物に替わる」）：上限 150 で削られた近い組を、本人の 55m 内に来たら席の内で起こし直す（?try に関わらず全戦・?k1225nt=0 で前）
export function nearTopTick(rt, dt) {
  if (!NEARTOP || !REALCAP_Q || !rt || rt.over || !rt.army || !rt.player?.u?.alive || rt.flags?.ending || rt.def?.dojo || rt.def?.town) return;
  if ((rt._k1225nt = (rt._k1225nt ?? 1) - dt) > 0) return;
  rt._k1225nt = 1.5;
  const A = rt.army, P = rt.player.u.pos;
  let real = A.pendingSpawn || 0;
  for (const u of A.units) if (u.alive && !u.gone && !u.isPlayer) real++;
  // 12/25 クラウドせ（優先1「寄ると兵が別の物に替わる」・姉川 パソコンの値）：本人の 55m 内へ入れ替えで立った組が、上限 150 と味方の六割の席で
  //   名の無い兵を削られ二人ずつ（池田・坂井・信長の馬廻・柴田・森ほか）＝軽い描き 48 が本物二人に替わって見えた。削った兵は削りの覚え（units.js の _ntBank）に
  //   入っているので、本人の近い組から十人まで、遠く画面の外の組を眠らせた席（上限 150 の内）で起こす。敵味方とも。?k1225nt=0 で前
    const nc = [];
    for (const g of A.groups) {
      if (g.routed || g.noAI || g.isPlayerSquad || (g.civ && JP11) || !g._ntBank?.n) continue;   // 雲JP11：人夫・民の組は起こし直さない（起こした兵には民の印が付かず、指物の無い足軽になる。刀根坂の人夫）
      const c = g.count ? g.center() : g.anchor; if (!c) continue;
      const d = Math.hypot(c.x - P.x, c.z - P.z);
      if (d < 55) nc.push({ g, d });
    }
    if (nc.length) {
      nc.sort((a, b) => a.d - b.d);
      let want = 0; const plan = [];
      for (const { g } of nc) { if (want >= 24) break; let al = 0; for (const u of g.units) if (u.alive && !u.gone) al++; const k = Math.min(g._ntBank.n, 10 - al, 24 - want); if (k > 0) { plan.push([g, k]); want += k; } }
      let free = REALCAP_Q - real;
      if (want > 0 && free < want) { free += sleepFarFor(rt, want - free, 90); }
      // 01/01 iMac JPjoy 四十五本目（味方の取り分・docs/specs/k0101_mikata_seki_0101.md の続き）：四十本目は units.js spawnSteps に「敵の組は上限の七割まで」を入れたが、
      //   ここの起こし直しは g.capKeep を付けて立てるのでその数えを通らず、森部の描かず一本で 100〜260 秒に 87 回・224 人を敵の組へ立てて、討たれた味方の席を全部埋めていた
      //   （敵 95→133 人・味方 56→14 人・味方の後詰 0 組）。敵の組を起こすのは敵の席（A.realFree(敵)）の内まで。取り分の無い戦は realFree が前と同じ数を返す。?k0101seki=0 で前
      let foeFree = A.allySeat?.() ? A.realFree(1) : Infinity;
      for (const [g, k0] of plan) {
        let k = Math.min(k0, free); if (k <= 0) break;
        if (g.team !== 0) { k = Math.min(k, foeFree); if (k <= 0) continue; foeFree -= k; }
        const B = g._ntBank, take = [];
        for (const [key, v] of B.m) { const n = Math.min(v.n, k); if (n <= 0) break; take.push({ key, v, n }); k -= n; }
        let list = take.map(({ v, n }) => ({ type: v.type, n, o: { ...v.o } }));
        // 直すのは寄せの組（fleeDir あり＝持ち場は行き先で組の居場所でない）の持ち場が本人の四十m 内の時だけ。ほかの組は持ち場が居場所なので前のまま（姉川の台本の備だけは上の needHide で後ろから）
        if (list.length && K1225US && needHide(rt, g, P, list)) list = fromHidden(rt, g, list);
        if (!list) continue;
        for (const { key, v, n } of take) { v.n -= n; B.n -= n; free -= n; real += n; if (!v.n) B.m.delete(key); }
        if (list.length) { g.capKeep = list.reduce((a, e) => a + e.n, 0); A.queueSpawn(g, list); g._rfAwake = rt.t + 20; }
        if (!B.n) g._ntBank = null;
      }
    }
}
