// 関ヶ原（b_k06_sekigahara.js・zenmen1218.js）の人数の刈り込みで、映っている兵を外さない（kaito の一番の禁止。docs/status/jpjoy/seki_utsuri.md）。
//   映っているかは battle_checkpoint.js の cpSeen（画面の中・霧の手前）。映る兵は残し、次の見直しで画面の外か霧の奥へ出ていれば外す。?k06utsuri=0 で前
import { cpSeen } from '../battle_checkpoint.js';
export const UTSURI = !/[?&]k06utsuri=0(&|$)/.test(globalThis.location?.search || '');
// 途中から続ける作り直しの間（rt.resumingCp）は読み込みの札の裏で画が無いので、前と同じに外す（カメラが本人の所へ来る前の見え方で残すと、
//   外す組がずれ、減った備を続きの足し直しが後から組んで目の前に現れた）
const look = (rt) => UTSURI && !rt.resumingCp;
export const hidden = (rt, u) => !look(rt) || !cpSeen(rt, u);
// 外せたら true。映っていれば外さず false（despawn が敵を歩いて去らせる道にも入れない）
export function drop(rt, u) {
  if (look(rt)) { rt.camera?.updateMatrixWorld?.(); if (cpSeen(rt, u)) return false; }
  try { rt.army.despawn(u); return true; } catch (e) { return false; }
}
// list の順に、映っていない兵から n 人まで外す。外した数を返す
export function shed(rt, list, n) {
  let k = 0;
  for (let i = 0; i < list.length && k < n; i++) if (drop(rt, list[i])) k++;
  return k;
}
