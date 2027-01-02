// 競4-2b（1/02 iMac JPjoy 七十本目・紙 docs/specs/k0102_suno_deban.md）：出番の組の足し。
//   開戦の上限 150 は早い者勝ちなので、後で出番の来る組（noAI で待つ控え・舟）が二人前後に削られ、削りの覚えにも入らない（units.js spawnSteps）。
//   後から席を探し続ける共通の立て直しは 16 戦で効かなかった（docs/specs/k0102_dan_seki.md：席は本人の近くの敵味方で一杯）。
//   ここは「出番の一度だけ」：書いた人数に足りない分を、その時の空き席（足りなければ遠く画面の外の組を眠らせた席）の内で、組の後ろの見えない所に立てて組に混ぜる。
//   上限 150 は越えない・書いた人数も越えない・名のある将は足さない。呼ぶのは筋書きの出番（一戦に数度）だけで、毎コマは何もしない。?k0102db=0 で前
import { REALCAP_Q, K0101_ALLY_SEAT } from './device_tier.js';
import { sleepFarFor } from './real_focus.js';
import { seenSpot } from './spawn_sight.js';

export const DEBAN = !/[?&]k0102db=0(&|$)/.test(globalThis.location?.search || '');

// 書いた表と今居る兵の差（型ごと・名のある者は数えない）
export function debanShort(g, list) {
  const have = {};
  for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.name) have[u.type] = (have[u.type] || 0) + 1;
  const out = [];
  for (const sp of list) {
    if (sp.o?.name || sp.name) continue;
    const n = sp.n ?? 1, h = Math.min(n, have[sp.type] || 0);
    have[sp.type] = (have[sp.type] || 0) - h;
    if (n > h) out.push({ ...sp, n: n - h });
  }
  return out;
}

// 開戦の上限で一人も居ない組か（無傷で外した兵は g.initial も減る＝units.js despawn。討たれた兵は減らない＝討たれて居なくなった組は呼び戻さない）
export const debanKara = (g) => !!g._banList && !g.units.length && !g.initial;

// g＝出番の組、list＝書いた人数の表、back＝{x,z} 組の後ろ（出所の側）の向き。opt.at＝置く所を決めて渡す（舟の上など・見えるかは見ない）。足した人数を返す
export function debanTasu(rt, g, list, back, opt = {}) {
  const A = rt?.army;
  if (!DEBAN || !A || !g || g.routed || rt.over || !(g.units.some((u) => u.alive && !u.gone) || debanKara(g))) return 0;
  const want = debanShort(g, list).filter((s) => !opt.types || opt.types.includes(s.type)); let need = want.reduce((a, s) => a + s.n, 0), al = 0;
  for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) al++;
  need = Math.min(need, list.reduce((a, s) => a + (s.n ?? 1), 0) - al);   // 将の旗本（共通の足し）で型が替わっていても、組の人数は書いた数まで
  if (opt.max != null) need = Math.min(need, opt.max);
  if (need <= 0) return 0;
  // 置く所を先に決める：見えない所が無いのに席だけ空けると（sleepFarFor）、眠らせた味方の席をほかの敵の組が取り、味方が減っていく（信貴山）
  const c = g.center(), W = rt.world, L = Math.hypot(back.x, back.z) || 1, bx = back.x / L, bz = back.z / L;
  let at = opt.at || null;
  if (!at) for (const k of [8, 20, 35, 50, 65, 4, 0]) {   // 4・0＝狭い曲輪（奥行き八m）で後ろがどれも塀の外の時は、見えていない持ち場の中
    const q = { x: c.x + bx * k, z: c.z + bz * k };
    if (W?.walkable?.(q.x, q.z) !== false && !(W?.waterDepthAt?.(q.x, q.z) > 0.25) && !seenSpot(rt, q.x, q.z) && !A.wallBetween?.(c, -1, q)) { at = q; break; }
  }
  if (!at) return 0;   // 見えない所が無ければ足さない（目の前に湧かせない）
  let free = Infinity;
  if (REALCAP_Q) {
    let thin = 0;   // 味方が三割に足りない数。その間は空いている席だけを使い、遠い組を眠らせない（眠らせた席は味方の分で、足す組には回らない）
    free = A.realFree(g.team) - (A.pendingSpawn || 0);
    // 敵の組を足す時は、味方の後詰（depth_reserve.js）が立つ席を残す：味方が上限の三割に足りない分は使わない（device_tier.js K0101_ALLY_SEAT と同じ割合）
    if (g.team !== 0) { let ally = 0; for (const u of A.units || []) if (u.alive && !u.gone && !u.isPlayer && u.team === 0) ally++; thin = Math.max(0, Math.round(REALCAP_Q * K0101_ALLY_SEAT) - ally); free -= thin; }
    if (free < need && !thin) { const keep = g.noSleepFar; g.noSleepFar = true; free += sleepFarFor(rt, need - Math.max(0, free), 90); g.noSleepFar = keep; }
  }
  need = Math.min(need, free);
  if (need <= 0) return 0;
  const out = []; let i = 0;
  for (const sp of want) for (let k = 0; k < sp.n && i < need; k++, i++) {
    out.push({ ...sp, n: 1, o: { ...(sp.o || {}), x: at.x + (i % 4 - 1.5) * 1.4 * -bz + bx * Math.floor(i / 4) * 1.4, z: at.z + (i % 4 - 1.5) * 1.4 * bx + bz * Math.floor(i / 4) * 1.4 } });
  }
  // 眠り・削りの覚えに同じ兵が残っていれば、足した分だけ引く（後で起こされて書いた人数を越えない）
  for (const F of ['_rfBank', '_ntBank']) { const B = g[F]; if (!B?.m) continue; let k = out.length; for (const [key, v] of B.m) { const n = Math.min(v.n, k); v.n -= n; B.n -= n; k -= n; if (!v.n) B.m.delete(key); if (!k) break; } if (B.n <= 0) g[F] = null; }
  g.capKeep = out.length;   // 席は上で数えた。spawnSteps に二度削らせない（一度きりの印）
  A.queueSpawn(g, out, opt.done || null);   // 一コマ二人ずつ（出番のコマを重くしない）
  return out.length;
}

// 段の替わり目に立つ組の足し（1/02 五件目・稲生の林勢・森部の旗本）：前の段の兵で席が一杯の時に立つと二人に削られ、席が空いても戻らない。
//   gap 秒おきに times 回まで debanTasu を呼ぶ。足す合計は、呼んだ時に足りなかった人数まで（討たれた分は補わない＝敵が湧き続けない）。毎コマの見張りは足さない
//   wrap＝兵を組む間だけ包む関数（設楽原の黒い具足の差し替え shBlackArmy のように、組む時の色替えが要る戦）
//   types＝足す兵の型（数を任務に使う型を外す時）・max＝足す合計の天井（手強くしすぎない時）
export function debanAto(rt, g, list, back, { gap = 5, times = 4, done = null, types = null, now = false, max = Infinity, wrap = null } = {}) {
  if (!DEBAN || !g || !list?.length) return;
  const al = g.units.filter((u) => u.alive && !u.gone && !u.fleeing).length;
  let left = Math.min(max, debanShort(g, list).reduce((a, s) => a + (!types || types.includes(s.type) ? s.n : 0), 0), list.reduce((a, s) => a + (s.n ?? 1), 0) - al), k = 0;
  const go = () => {
    if (left <= 0 || rt.over || rt.flags?.ending || g.routed || g.routing || !(g.units.some((u) => u.alive && !u.gone) || debanKara(g))) return;
    const add = () => debanTasu(rt, g, list, back, { done, types, max: left });
    left -= wrap ? wrap(add) : add();
    if (++k < times && left > 0) rt.after(gap, go);
  };
  if (left <= 0) return;
  if (now) go(); else rt.after(gap, go);
}
