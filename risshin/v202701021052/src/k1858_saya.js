// K1858（1/02 雲O3）：行軍の間、足軽の長柄の穂に鞘を掛ける（『雑兵物語』：戦の前に外す）。入れる：?k1858m=1（既定は切）
//   始まりに敵の組から 90m より遠い味方と敵の足軽の長柄だけに掛け、組と敵の組の間が 70m を切るか槍を構えたら、一人ずつ 0〜1.6 秒ずらして外す。一度外したら掛け直さない
import { K1858M } from './k1858_kodogu.js';
import { setSaya } from './units_model.js';
export function sayaTick(b) {
  if (!K1858M || !b.army) return;
  const F = b.flags, S = F._saya || (F._saya = { t: -9, on: new Map(), seen: new WeakSet(), off: [] }); if (S.end || b.t - S.t < 0.5) return; S.t = b.t;
  const us = b.army.units, C = S.c || (S.c = new Map()); C.clear();
  for (const u of us) { if (!u.alive || !u.group) continue; const c = C.get(u.group) || C.set(u.group, { x: 0, z: 0, n: 0, team: u.team }).get(u.group); c.x += u.pos.x; c.z += u.pos.z; c.n++; }
  for (const c of C.values()) { c.x /= c.n; c.z /= c.n; }
  const near = (c) => { let d = 1e9; for (const e of C.values()) if (e.team !== c.team) d = Math.min(d, Math.hypot(e.x - c.x, e.z - c.z)); return d; };
  const D = S.d || (S.d = new Map()); D.clear();
  for (const u of us) {
    if (!u.wpn || u.isPlayer || u.type !== 'ashigaru' || S.seen.has(u)) continue; const F2 = u.wpn.userData.flex; if (!F2 || !(F2.G.sp.L >= 4.4)) continue;
    if (!D.has(u.group)) D.set(u.group, C.has(u.group) ? near(C.get(u.group)) : 0);
    const d = D.get(u.group);
    if (!S.on.has(u)) { if (d > 90 && !u.target && u.alive) { S.on.set(u, 0); setSaya(u.wpn, true); } else S.seen.add(u); }   // 始めに近い者・後から近くに出た者は掛けない
  }
  for (const [u, t] of S.on) {
    if (!u.alive || !u.wpn) { if (u.wpn) setSaya(u.wpn, false); S.on.delete(u); S.seen.add(u); continue; }
    if (!t) { if ((D.get(u.group) ?? 0) < 70 || u.target && u.pos.distanceTo(u.target.pos) < 45) S.on.set(u, b.t + (u.id * 0.37 % 1) * 1.6 + 1e-3); } else if (b.t >= t) { setSaya(u.wpn, false); S.on.delete(u); S.seen.add(u); }
  }
}
