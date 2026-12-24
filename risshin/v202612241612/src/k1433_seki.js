// K1433（kaito 12/24「残りのやり残したことも直して」・天王寺の関所の不通）：本物の兵の上限 150（K1270）は変えず、席の配りを直す。
//   本人の100m内の敵の本物が少ない時は、遠くて画面の外の味方を眠らせて（real_focus.js sleepFarFor）、眠り・上限で待っている近い敵の組を起こす。
//   ?try=1 の裏（?k1433seki=0 で前）。realFocus の回る戦（rt.flags._rf・関ヶ原）はそちらに任せる。
import { sleepFarFor } from './real_focus.js';
import { REALCAP_Q, K1433_SEKI_IDS } from './device_tier.js';

const OFF = globalThis.__k71off ? globalThis.__k71off('k1433seki') : true;
const NEED = 36;   // 天王寺の物差し：本人の100m内の敵の本物 約42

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
