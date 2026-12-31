// 12/29 T7 K1714（kaito 12/27 21:55「本陣の幕は城の側を開け、本陣から城が見える並びに」）・全戦の本陣（props.js jinCampK）・既定で入・?t7maku=0 で前。紙 docs/specs/t7_maku_1229.md
//   設営が全部済んだ所（battle.js setupTail）で一度だけ、寄せ手の本陣の幕のうち的の城の側の布を開けて掛け直す。
//   前は幕の口が南の一つだけで、城より先に本陣を組む戦では、組む時に城の場所もまだ無かった。当たり・人の通り道は変えない（布と手楯の絵だけ）。
import { t7def } from './t7_flag.js';
import { introLayout } from './intro_map.js';

const T7MAKU = t7def('t7maku');
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
export function makuAke(rt) {
  const J = []; rt.scene.traverse((o) => { if (o.userData.madoAke) J.push(o); });
  if (!J.length) return;
  try {
    if (!T7MAKU || !rt.player?.u) return;
    const my = rt.player.u.team, L = introLayout(rt, { paper: true, castles: true }), log = rt._t7maku = [];
    for (const o of J) {
      const c = o.userData.commandPost;
      // この本陣の側：幕の 25m 内に一番多く居る組
      const n = [0, 0]; for (const g of rt.army?.groups || []) { const p = g.anchor || g.center?.(); if (p && !g.routed && Math.hypot(p.x - c.x, p.z - c.z) < 25) n[g.team === my ? 0 : 1] += g.units?.length || 1; }
      const side = n[1] > n[0] ? 1 : 0;
      // 的：相手の側の一番近い城。城の内・60m より近い・600m より遠い本陣は変えない
      let T = null, D = 1e9; for (const k of L.castles) { if (k.side === side) continue; const d = Math.hypot(k.x - c.x, k.z - c.z); if (d < D) { D = d; T = k; } }
      if (!T || D < 60 || D > 600 || T.polys.some((p) => inPoly(p, c.x, c.z))) { log.push([Math.round(c.x), Math.round(c.z), side, T ? Math.round(D) : null, '-']); continue; }
      const dx = T.x - c.x, dz = T.z - c.z, to = Math.abs(dx) / c.w > Math.abs(dz) / c.d ? (dx < 0 ? 'W' : 'E') : dz < 0 ? 'N' : 'S';
      if (to !== 'S') o.userData.madoAke(to);   // 南はもとから口が開いている
      log.push([Math.round(c.x), Math.round(c.z), side, Math.round(D), to]);
    }
  } catch (e) { console.warn('本陣の幕を開けられない', e); }
  finally { for (const o of J) delete o.userData.madoAke; }
}
