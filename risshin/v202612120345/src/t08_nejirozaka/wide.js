// 12/09 クラウドわ K834（kaito 12/08「全ての合戦場を広く」）：根白坂の広げ方。砦（板塀・空堀・東の堀・陣幕）と塀の前の坂の上（z 40 まで）は
//   絵図のまま、その外の坂の下・田・東西の台地の肩・砦の後ろの本陣の野だけを倍（field_wide.js の wideBox）。
//   斬り合いの持ち場と塀際の閾（z 30 の坂・leash の x 60 など）は箱の内なので前の数のまま。s06（島津編）も同じ戦場なので同じ倍。?k824=0 で前
import { wideOf, wideBox } from '../field_wide.js';
export const NW = wideBox(wideOf('t08_nejirozaka'), { x0: -60, x1: 60, z0: -60, z1: 40 });
