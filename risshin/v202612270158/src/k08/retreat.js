// 砦の塀を越えず、兵のいる側から開いた切れ目と北門を通す。
// 退路の形は共有し、毎コマ作り直さない。
import { kwp } from './wide.js';   // 12/09 クラウドさ K834：博労淵への退き口は砦の外なので倍
const inside = kwp([[0, -54], [0, -66], [0, -164]]);
const east = [[28, -30], [20, -30], ...inside];
const west = [[-28, -30], [-20, -30], ...inside];
const outside = kwp([[0, -164]]);
export function retreatNorth(g) {
  g.fleePath = inside;
  for (const u of g.units) {
    u.perch = null;
    u.fleePath = u.pos.z < -58 ? outside : u.pos.x > 24 ? east : u.pos.x < -24 ? west : inside;
    u.fleePathIdx = 0;
  }
}
