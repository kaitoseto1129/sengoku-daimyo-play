// 12/28 クラウド T8（K1226h・K1226d「体が割れた欠片のような兵」・?t8jin=1・既定は切）：軍勢の外で動く人（本陣の机の二人＝camp_life.js・本陣の使番＝b_mid.js camp）は、
//   兵の 3D の形（K697）へ替わる道を通らず、古い部品の体（腕と胴が離れた人形）のままだった。
//   同じ陣営の兵の姿・得物・焼いた動きをそのまま借りて、束の一人として描く（形も絵も足さない・考えも当たりも無い）。借りる兵が整うまでは今の形のまま。
import { FACTION } from './units.js';
import { VAT_GHOST, vatGhostReady, vatGhostVar } from './crowd_vat.js';
export const T8JIN = typeof location !== 'undefined' && /[?&]t8jin=1(&|$)/.test(location.search);
const fit = (u, team, type) => u.alive && !u.dying && !u.gone && u.team === team && u.type === type && !u.isPlayer && !u.mounted && !u.name && !u.perch && vatGhostReady(u);
// 家を合わせる（K1688「毛利勝永の部隊が赤備えになったりしてる」）：陣の紋（mon）と同じ家の兵を先に選ぶ。居なければ同じ側の兵（関ヶ原の西軍は皆 豊臣の兵で組まれ、石田の家の兵は 0 人）。
//   赤備え（真田・井伊・武田）の兵だけは、他の家の陣に立たせない
const AKA = /sanada|akazonae|takeda|^ii$|:ii(:|$)/;
const ieOf = (u) => FACTION[u.group?.faction]?.flag || u.group?.faction;
const isAka = (u) => { const c = u.look?.armor, r = c >> 16 & 255; return AKA.test(String(u.look?.flag ?? '')) || AKA.test(String(ieOf(u) ?? '')) || typeof c === 'number' && r > 70 && r > (c >> 8 & 255) * 1.7 && r > (c & 255) * 1.7; };
const kariOk = (u, mon) => !mon || AKA.test(String(mon)) || !isAka(u);
const sameIe = (u, mon) => !mon || ieOf(u) === mon || u.group?.faction === mon;
// at の近くの兵から借りて場に出す。出せたら true（呼んだ側は古い形を隠す）
export function kariShow(rt, A, team, type, at, pose, mon) {
  if (!T8JIN) return false;
  let g = A.kari;
  if (!g?.tpl || !fit(g.tpl, team, g.type)) {
    let best = null, bd = Infinity;
    for (const u of rt.army.units) {
      if (u.team !== team || u.type !== type && u.type !== 'ashigaru' || !kariOk(u, mon) || !fit(u, team, u.type)) continue;
      const d = Math.hypot(u.pos.x - at.x, u.pos.z - at.z) + (sameIe(u, mon) ? 0 : 2000) + (u.type === type ? 0 : 400) + (type !== 'ashigaru' || /spear|yari/.test(String(u.look?.weapon)) ? 0 : 200);
      if (d < bd) { bd = d; best = u; }
    }
    if (!best) { kariHide(A); return false; }
    if (!g) { const n = VAT_GHOST.camp.length; g = A.kari = { ph: 0, seed: 3 + n * 5, var: vatGhostVar(7001 + n), keep: true }; }
    g.tpl = best; g.type = best.type;
  }
  Object.assign(g, pose);   // x・y・z・yaw・sp（歩みの速さ）・run（走る姿）
  if (!VAT_GHOST.camp.includes(g)) VAT_GHOST.camp.push(g);
  return true;
}
export function kariHide(A) { const i = A.kari ? VAT_GHOST.camp.indexOf(A.kari) : -1; if (i >= 0) VAT_GHOST.camp.splice(i, 1); }
export function kariClear() { VAT_GHOST.camp.length = 0; }
