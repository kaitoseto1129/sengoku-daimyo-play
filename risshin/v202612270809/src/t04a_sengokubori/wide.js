// 12/09 クラウドす K834（kaito 12/08「全ての合戦場を広く」）：千石堀の広げ方。城（外の木柵・虎口・二の丸・本丸・東の二重堀・西の堀・火矢の射手 x44）と
//   竹束の並ぶ寄せ口（z −82 まで）は絵図のまま、その外の羽柴の野（始め・秀吉の本陣・行軍の道・左右の備・南の根来の外の備）だけを倍（field_wide.js の wideBox）。
//   城の中の道案内（scene.js の route）と段の持ち場は箱の内なので前の数のまま。?k824=0 か ?k824=t04a_sengokubori で前
import { wideOf, wideBox } from '../field_wide.js';
export const SW = wideBox(wideOf('t04a_sengokubori'), { x0: -48, x1: 48, z0: -82, z1: 56 });
// 前の座標の地面の端（180）を広げた所。地面と動ける端はこの外まで
export const SW_HALF = Math.ceil(Math.max(-SW.wz(-180), SW.wz(180), SW.wx(180), -SW.wx(-180)));
