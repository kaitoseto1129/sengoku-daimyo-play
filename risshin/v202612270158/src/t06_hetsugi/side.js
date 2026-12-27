// ======================================================================
// 戸次川の両軍の側（K661・11/30 stall_kick 係 Mac。手本は t09_yamanaka/side.js）
//   元の戦（b_t06_hetsugi.js・本人は信親の隊の横に付く四国の衆）と、島津家編 s05（本人は伊集院の先手の島津の足軽）が、
//   同じ布陣（HETSUGI_ARMY：仙石・信親・十河・元親の備と旗本・戸次統常の手・四国の槍組・手勢、伊集院の備と先手の組・鶴賀城を囲む島津・城兵）を使う。
//   SH.toyo：豊臣方（四国の衆・大友）の team（元の戦 0・s05 では 1）。SH.shima：島津方の team（元の戦 1・s05 では 0）。
//   合戦の部品箱（docs/battle_kit.md ③兵と布陣）：側の入れ替え。
// ======================================================================
import { allyGroupK, enemyGroup as enemyGroup0 } from '../bhelp.js';
import { kStep } from '../setup_steps.js';

export const SH = { flip: false, toyo: 0, shima: 1 };
export function shSide(flip) {
  SH.flip = !!flip; SH.toyo = flip ? 1 : 0; SH.shima = flip ? 0 : 1;
  return SH.flip;
}
// allyGroup の家の既定は「その戦の a の家」＝s05 では島津になるので、入れ替えた時は豊臣方の家を渡す（旗は fl() の flag のまま）
export const allyGroup = kStep(function* (rt, o, list) { return yield* allyGroupK(rt, SH.flip ? { faction: 'toyotomi', ...o, team: SH.toyo } : o, list); });
export const enemyGroup = (rt, o, list) => enemyGroup0(rt, SH.flip ? { ...o, team: SH.shima } : o, list);
