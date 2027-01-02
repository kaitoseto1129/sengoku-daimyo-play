// 12/09 クラウドか K834（kaito 12/08「全ての合戦場を広く」）：諏訪原城の広げ方。
//   城（本曲輪・枡形・空堀・丸馬出・三日月堀・搦手の口）と、寄せの坂の持ち場（大久保・先手・門破りの組・本人の出る所 z≦42）は絵図のまま（箱の内：|x|≦48・−100≦z≦42）。
//   その外＝東西の台地・南の坂の下（大久保の陣幕・家康の本陣）・北の崖・大井川・東の村・西の果ての武田の騎馬だけを伸ばす（field_wide.js の wideBox）。
//   倍は 1.4。地面の格子の数を広さに合わせて増やし（def.groundSeg 144→188）、一目の幅は前と同じ 2.5m のまま＝堀と土塁と馬出の細かさは崩さない。
//   地面の広さ 180→235・動ける端 176→231。?k824=0 か ?k824=suwahara で前
import { wideOf, wideBox } from '../field_wide.js';
export const SWB = wideBox(wideOf('suwahara') === 1 ? 1 : 1.4, { x0: -48, x1: 48, z0: -100, z1: 42 });
export const SW_WORLD = SWB.k > 1 ? { groundHalf: 235, moveLim: 231, groundSeg: 188 } : {};
