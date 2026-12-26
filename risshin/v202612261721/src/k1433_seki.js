// K1433（kaito 12/24「残りのやり残したことも直して」・天王寺の関所の不通）：本物の兵の上限 150（K1270）は変えず、席の配りを直す。
//   本人の100m内の敵の本物が少ない時は、遠くて画面の外の味方を眠らせて（real_focus.js sleepFarFor）、眠り・上限で待っている近い敵の組を起こす。
//   ?try=1 の裏（?k1433seki=0 で前）。realFocus の回る戦（rt.flags._rf・関ヶ原）はそちらに任せる。
import { sleepFarFor } from './real_focus.js';
import { REALCAP_Q, K1433_SEKI_IDS } from './device_tier.js';
import { isTouch } from './touch.js';
import { hiddenSpot, seenSpot } from './spawn_sight.js';

const OFF = globalThis.__k71off ? globalThis.__k71off('k1433seki') : true;
const NEED = 36;
// 12/25 08 UTC クラウドせ：携帯（isTouch）では入れ替えの組が初めから 16〜19 人で立つ（軽い描き 24）ので起こし直しは要らず、かえって本人の 21m 先で弓四人が湧き・
//   軽い描き 48 を隠し・画面の兵 40→26 にしていた（姉川 森可成の中の段・TOUCH=1 描くまま）。携帯は切り、パソコンの値だけで回す。?k1225nt=1 で携帯も入る
const NEARTOP = !(typeof location !== 'undefined' && /[?&]k1225nt=0\b/.test(location.search)) && (!isTouch || (typeof location !== 'undefined' && /[?&]k1225nt=1\b/.test(location.search)));   // 天王寺の物差し：本人の100m内の敵の本物 約42

export function sekiTick(rt, dt) {
  if (OFF || !REALCAP_Q || !rt || !K1433_SEKI_IDS.has(rt.world?.def?.battleId) || rt.over || !rt.army || !rt.player?.u?.alive || rt.flags?._rf || rt.flags?.ending || rt.def?.dojo || rt.def?.town) return;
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
    const B = g._rfBank, list = [];
    for (const [k, v] of B.m) {
      const n = Math.min(v.n, need, free); if (n <= 0) break;
      list.push({ type: v.type, n, o: { ...v.o } }); v.n -= n; B.n -= n; need -= n; free -= n; if (!v.n) B.m.delete(k);
    }
    if (list.length) { A.queueSpawn(g, list); g._rfAwake = rt.t + 20; }
    if (!B.n) { g._rfBank = null; g._wkSlept = false; }
  }
}

// 12/25 JPjoy ⑩の十五（臼井城の試し遊び：上杉の鉄砲衆が本人の 1〜4m に急に現れた・337秒の新手も同じ）：組の持ち場（anchor）は寄せの行き先で、本人の立つ持ち場の事が多い。
//   そこへ起こした兵を足すと目の前に現れた（画面の外へずらす guardSpawn の仮の持ち場は次のコマに戻るので、一コマ二人ずつの残りはやはり持ち場に出る）。
//   起こす兵は本人から見えない所（hiddenSpot）に置き場を決めて出し、組の持ち場へ歩かせる（数と型は同じ）。見えない所が無い時は覚えたまま次の回へ。?k1225us=0 で前
const K1225US = !(typeof location !== 'undefined' && /[?&]k1225us=0\b/.test(location.search));
function fromHidden(rt, g, list) {
  const c = g.count ? g.center() : g.anchor, W = rt.world;
  const ok = (q) => W?.walkable?.(q.x, q.z) !== false && !(W?.waterDepthAt?.(q.x, q.z) > 0.25) && Math.max(Math.abs(q.x), Math.abs(q.z)) <= (W?.def?.moveLim || rt.def?.moveLim || 176) - 12;
  // 出た側（fleeDir＝出所の向き。b_depth.js が寄せに書く）の見えない所。先に 65〜95m の見えない所（遠すぎると歩いて来る間に段が延びた）
  const P = rt.player.u.pos;
  let dx = g.fleeDir.x, dz = g.fleeDir.z;
  const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  let q = null;
  for (const k of [65, 80, 95]) for (const sh of [0, 22, -22, 45, -45]) {
    const s = { x: P.x + dx * k - dz * sh, z: P.z + dz * k + dx * sh };
    if (!q && !seenSpot(rt, s.x, s.z) && ok(s) && !rt.army.wallBetween?.(c, -1, s)) q = s;
  }
  q ||= hiddenSpot(rt, { x: P.x + dx * 10, z: P.z + dz * 10 }, ok, true);
  if (!q) return null;
  let i = 0;
  const out = [];
  for (const e of list) for (let k = 0; k < e.n; k++, i++) out.push({ ...e, n: 1, o: { ...e.o, x: q.x + (i % 4 - 1.5) * 1.4, z: q.z + Math.floor(i / 4) * 1.4 } });
  return out;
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
      if (g.routed || g.noAI || g.isPlayerSquad || !g._ntBank?.n) continue;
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
      for (const [g, k0] of plan) {
        let k = Math.min(k0, free); if (k <= 0) break;
        const B = g._ntBank, take = [];
        for (const [key, v] of B.m) { const n = Math.min(v.n, k); if (n <= 0) break; take.push({ key, v, n }); k -= n; }
        let list = take.map(({ v, n }) => ({ type: v.type, n, o: { ...v.o } }));
        // 直すのは寄せの組（fleeDir あり＝持ち場は行き先で組の居場所でない）の持ち場が本人の四十m 内の時だけ。ほかの組は持ち場が居場所なので前のまま
        if (list.length && K1225US && g.fleeDir && Math.hypot(g.anchor.x - P.x, g.anchor.z - P.z) < 40) list = fromHidden(rt, g, list);
        if (!list) continue;
        for (const { key, v, n } of take) { v.n -= n; B.n -= n; free -= n; real += n; if (!v.n) B.m.delete(key); }
        if (list.length) { g.capKeep = list.reduce((a, e) => a + e.n, 0); A.queueSpawn(g, list); g._rfAwake = rt.t + 20; }
        if (!B.n) g._ntBank = null;
      }
    }
}
