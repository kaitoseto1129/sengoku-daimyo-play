// 12/09 クラウドし K834（kaito 12/08「全ての合戦場を広く」）：長篠城（武田編 d10 も同じ戦場）の広げ方。
//   城（塀・大手門・本丸・兵糧蔵・櫓）・北の坂（竹束・井楼・仕寄り・寄せの列 z −125 まで）・西の崖と寒狭川・南の宇連川と強右衛門の崖道・鳴子・磔の場は
//   絵図のまま（箱の内：−80≦x≦80・−128≦z≦92）。その外＝医王寺山の勝頼の本陣と柵・北の原の後続・大通寺山・有海原・鳶ヶ巣山・西の村・後詰の旗だけを
//   wideBox で 1.4 倍に伸ばす。地面の格子の数も広さに合わせて増やし（def.groundSeg 144→188）、一目 2.5m のまま＝崖と台地の縁を粗くしない。
//   地面の広さ 180→235・動ける端 176→231。地形・色・木の式は前の物差しのまま書き、箱の外は写し（NB.ux/uz）で前の座標に戻して引く。?k824=0 か ?k824=nagashinojo で前
import { wideOf, wideBox } from '../field_wide.js';
export const NB = wideBox(wideOf('nagashinojo') === 1 ? 1 : 1.4, { x0: -80, x1: 80, z0: -128, z1: 92 });
export const NB_WORLD = NB.k > 1 ? { groundHalf: 235, moveLim: 231, groundSeg: 188 } : {};
export const NB_AREA = NB.k > 1 ? (235 / 180) ** 2 : 1;
// 川の筋を写しで置き、端の一点を新しい地面の端の外まで伸ばす（前の広さでは前のまま）
export function nbRiver(pts) {
  if (NB.k === 1) return pts;
  const q = pts.map(NB.fp);
  const ext = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [b[0] + dx / l * 40, b[1] + dz / l * 40]; };
  const out = (p) => Math.max(Math.abs(p[0]), Math.abs(p[1])) > 170;
  if (out(q[0])) q.unshift(ext(q[1], q[0]));
  if (out(q[q.length - 1])) q.push(ext(q[q.length - 2], q[q.length - 1]));
  return q;
}
