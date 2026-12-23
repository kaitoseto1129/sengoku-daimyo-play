// 12/09 クラウドし K834（kaito 12/08「全ての合戦場を広く」）：岐阜城の広げ方。金華山の曲輪（居館・中腹の砦・二の丸・上台所・本丸）・百曲りの道・
//   城下の総門と町家の並び（総門の回り込みの道案内は一歩ずつ合わせてある）・二の丸の脇の備は絵図のまま（箱 x −210〜50・z ±50 の内）、
//   その外の池田の本陣・西の田・長良川・北の米野の側・南の瑞龍寺山と七曲りの麓・東の山の裏だけを倍（field_wide.js の wideBox）。
//   地形は国土地理院の高さを逆の写しで引く（箱の外は実の起伏を引き伸ばす）。?k824=0 か ?k824=k03_gifu で前
import { wideOf, wideBox } from '../field_wide.js';
export const GB = wideBox(wideOf('k03_gifu'), { x0: -210, x1: 50, z0: -50, z1: 50 });
const edge = (v) => Math.ceil(Math.max(-GB.wx(-v), GB.wx(v), GB.wz(v), -GB.wz(-v)));
export const GB_HALF = edge(290);   // 前の地面の端 290
export const GB_LIM = edge(250);    // 前の動ける端 250
