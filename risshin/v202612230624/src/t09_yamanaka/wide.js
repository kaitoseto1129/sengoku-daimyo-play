// 12/09 クラウドし K834（kaito 12/08「全ての合戦場を広く」）：山中城の広げ方。
//   城（岱崎出丸・障子堀・三の丸・二の丸・本丸・西の丸）と南の坂は国土地理院の標高の実寸のまま動かさない。
//   地面の格子は 3.33m を保つ（障子堀の渡る畝 x=10 と堀の縁 z=90/110 が格子の線に乗る）ため、格子の数を 144→216 に増やして地面を ±240→±360 に
//   （world.js の def.groundSeg）。動ける端は 236→280（東西の尾根の絵の大軍 ±310 には入らない）。布陣の表の豊臣の備だけ、城の箱の外を 1.3 倍で東西と南へ。
//   ?k824=0 か ?k824=t09_yamanaka で前
import { wideOf, wideBox } from '../field_wide.js';
export const YW_ON = wideOf('t09_yamanaka') !== 1;
export const YW = wideBox(YW_ON ? 1.3 : 1, { x0: -100, x1: 100, z0: -250, z1: 215 });
export const YW_GROUND = YW_ON ? { groundHalf: 360, groundSeg: 216, moveLim: 280 } : { groundHalf: 240, moveLim: 236 };
