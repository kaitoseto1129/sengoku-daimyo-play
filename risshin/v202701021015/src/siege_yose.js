// 束01（K486・K487・K499・K150・kaito 12/18）：城攻めの寄せ手の共通の部品。?yose=0 で前の通り。
//   ①寄せ手の鉄砲・弓の組は、塀・櫓の射手に撃たれる所（塀から八〜五十m）で、組の前に竹束を据えてその陰から撃ち返す
//     （竹束は taketaba.js の addTaba＝弾と矢を本当に止める。門を攻める組の竹束は siege_feel.js の coverGuns が先に置く）
//   ②命に限りのある敵の柵（hp が一億未満）に取り付いて何もしていない寄せ手の槍・刀は、柵を叩いて壊す（命が無限の柵は触らない＝ほめた物の真田丸は変えない）
// 兵は足さない。竹束は全部で六つ（携帯は四つ）まで。三秒に一度だけ調べる。
import { addTaba, patchGunCover, nearTaba } from './taketaba.js';
import { s27Taba } from './siege1227.js';   // 12/27 ?siege1227=1 の時だけ：土の砦の柵の線・押して寄せる竹束（docs/specs/siege_common_1227.md）
import { yose3dTick } from './siege_yose3d.js';   // kaito 12/18 城攻めの本：寄せ道具の Blender の形・梯子を掛けて登る・井楼と走り櫓・掻楯（?yose3d=0 で前）

const OFF = typeof location !== 'undefined' && /[?&]yose=0\b/.test(location.search);
const segDist = (x, z, s) => {
  const dx = s[2] - s[0], dz = s[3] - s[1], f = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz || 1)));
  const px = s[0] + dx * f, pz = s[1] + dz * f;
  return { d: Math.hypot(x - px, z - pz), x: px, z: pz };
};

// 竹束は天文二十一年（1552）の武田の刈屋原城攻めで米倉丹後が使い始めたと伝わる（甲陽軍鑑）。それより前の戦（花倉・吉田郡山・河越ほか）では、上の見立てで足さない
const tabaYear = (rt) => { const m = /（(1[45]\d\d|16\d\d)）/.exec(rt.def.year || ''); return !m || +m[1] >= 1552; };
const SAKU_OLD = /[?&]s27saku=0\b/.test(typeof location !== 'undefined' ? location.search : '');
export function siegeYoseTick(rt, dt) {
  if (OFF || rt.over || /sanada/.test(rt.def?.battleKey || '') || rt.def?.noSiegeYose || rt.def?.dojo || rt.def?.town || !(dt > 0)) return;
  const sf = rt._siegeFeel;
  if (sf) try { yose3dTick(rt, dt, sf); } catch (e) { /* 寄せ道具が出来なくても戦は進む */ }
  // 12/27 ?siege1227=1：塀の無い土の砦（柵・土塁で囲った墨俣など）は、siege1227.js の見立て（s27.fort）の線と側を使う。s27 は旗の時だけ在る
  const s27 = sf && sf.s27, fort = !!(s27 && s27.fort && s27.walls && (!sf.p7walls || sf.p7walls.length < 4));
  // 12/29 K1818：曲輪の縁だけで囲った城（蒲原・野田・高天神・箕輪ほか＝塀の名の形が四つに足りない）も、寄せ道具の見立て（siege_yose3d.js の y.walls）で竹束を据える。旗の時だけ
  const y3 = s27 && !fort && (!sf.p7walls || sf.p7walls.length < 4) && rt._y3 && rt._y3.castle && tabaYear(rt) ? rt._y3 : null;
  const pWalls = fort ? s27.walls : y3 ? y3.walls : sf && sf.p7walls, pTeam = fort ? s27.team : y3 ? y3.team : sf && sf.p7team;
  if (!sf || !pWalls || pWalls.length < 4 || pTeam == null) return;
  const st = rt._yose || (rt._yose = { t: 0, n: 0, done: new Set(), chip: 0 });
  if ((st.t -= dt) > 0) return;
  st.t = 3;
  const A = rt.army, wallTeam = pTeam, walls = pWalls.filter((s) => s.alive);
  if (!walls.length) return;
  const cap = typeof document !== 'undefined' && document.documentElement.classList.contains('touch') ? 4 : 6;
  // ① 寄せ手の鉄砲・弓の組の前に竹束
  if (st.n < cap) for (let gi = 0, GS = A.groups; gi < GS.length && st.n < cap; gi++) {
    const g = GS[gi];
    if (g.team === wallTeam || g.routed || g.civ || !g.count || st.done.has(g) || !/^(hold|attack|assault)$/.test(g.order)) continue;
    let n = 0, r = 0, x = 0, z = 0;
    for (let ui = 0, US = g.units; ui < US.length; ui++) { const u = US[ui]; if (!u.alive || u.fleeing || u.climb || u.mounted) continue; n++; x += u.pos.x; z += u.pos.z; if (u.type === 'gun' || u.type === 'bow') r++; }
    if (n < 4 || r < n * 0.35) continue;
    x /= n; z /= n;
    let best = null;
    for (const s of walls) { const q = segDist(x, z, s.seg); if (!best || q.d < best.d) best = q; }
    if (!best || best.d < 8 || best.d > 60) continue;
    if (nearTaba(rt, x, z, g.team)) { st.done.add(g); continue; }
    const h = Math.atan2(best.x - x, best.z - z);
    const tb = addTaba(rt, x + Math.sin(h) * 2.4, z + Math.cos(h) * 2.4, g.team, { rot: h, fixed: true });
    tb.m.userData.noFreeze = true;
    if (s27 && !rt.world.def.tabaSolid) s27Taba(sf, tb, g, best.x, best.z);   // 組が進む間は竹束も前について寄せる
    patchGunCover(rt);
    st.done.add(g); st.n++;
  }
  // ② 命に限りのある敵の柵を、取り付いた寄せ手が叩く
  // 12/27 ?siege1227=1：逆茂木も切り開く（命に限りのある物だけ）
  // 12/30 K1818：旗で新しく見立てた砦（fort・y3）を本人の側が守る戦（墨俣）では叩かない。柵は兵の槍でも傷むので二重に壊れ、破れた柵が 3 → 15 か所・普請待ちで終わりが 150 秒延びた。?s27saku=0 で前
  if ((fort || y3) && pTeam === rt.player.u.team && !SAKU_OLD) return;
  const fenceRe = s27 ? /柵|逆茂木/ : /柵/;
  const fences = A.structs.filter((s) => s.alive && !s.opened && s.seg && fenceRe.test(s.name || '') && s.maxHp < 1e8 && s.team !== undefined);
  for (const f of fences) {
    let hit = 0, src = null;
    A.forNear((f.seg[0] + f.seg[2]) / 2, (f.seg[1] + f.seg[3]) / 2, Math.hypot(f.seg[2] - f.seg[0], f.seg[3] - f.seg[1]) / 2 + 3, (u) => {
      if (hit >= 6 || !u.alive || u.isStruct || u.team === f.team || u.fleeing || u.mounted || u.climb || u.atk || u.swing || u.type === 'gun' || u.type === 'bow') return;
      if (segDist(u.pos.x, u.pos.z, f.seg).d > 2.2) return;
      hit++; src = src || u;
    });
    if (hit && src) A.damage(f, hit * 7 * 3, src, { kind: 'slam' });
  }
}
