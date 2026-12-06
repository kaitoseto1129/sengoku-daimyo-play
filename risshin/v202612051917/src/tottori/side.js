// ======================================================================
// 鳥取城の両軍の側（K661・11/29 stall_kick 係。手本は t08_nejirozaka/side.js）
//   元の戦（b_tottori.js・本人は舟を焼く羽柴の足軽）と、毛利家編 m14（本人は舟を守る毛利の兵）が、
//   同じ布陣（TOTTORI_ARMY：羽柴の川岸と柵の組・柵の内の鉄砲・太閤ヶ平と付城の本陣・浅野の手・
//   経家の本陣と城将・丸山の奈佐・舟の番・木戸の城兵・陣立ての表）を使う。
//   SH.oda：羽柴方の team（元の戦 0・m14 では 1）。SH.mori：毛利方の team（元の戦 1・m14 では 0）。
// ======================================================================
import { allyGroup as allyGroup0, enemyGroup as enemyGroup0 } from '../bhelp.js';

export const SH = { flip: false, oda: 0, mori: 1 };
export function shSide(flip) {
  SH.flip = !!flip; SH.oda = flip ? 1 : 0; SH.mori = flip ? 0 : 1;
  return SH.flip;
}
export const allyGroup = (rt, o, list) => allyGroup0(rt, SH.flip ? { faction: 'oda', ...o, team: SH.oda } : o, list);   // 家を書かない組は既定で本人の側の家になるので、羽柴（織田）を渡す
export const enemyGroup = (rt, o, list) => enemyGroup0(rt, SH.flip ? { ...o, team: SH.mori } : o, list);
