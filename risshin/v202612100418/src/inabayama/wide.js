// 12/09 クラウドし K834（kaito 12/08「全ての合戦場を広く」）：稲葉山の広げ方。
//   金華山（曲輪・七曲り・百曲り・裏道・鹿垣）と井口の町・麓の番所・瑞龍寺山の本陣の尾根は地形と縄張りに付くので座標は一つも変えない（金ヶ崎・山中城と同じ訳）。
//   地面の端だけを 180→230 へ外へ伸ばし（格子の数も 144→184 で一目 2.5m のまま＝山の段と切岸を粗くしない）、動ける端を 176→226 に。
//   長良川は北と南西の端を新しい地面の端まで伸ばし、布陣の表の織田の外の備（町の南・東の野）だけを箱の外へ 1.6 倍で押し出す。
//   木と草の数は広げた面積の分だけ増やし、金華山の森の濃さを変えない。?k824=0 か ?k824=inabayama で前
import { wideOf, wideBox } from '../field_wide.js';
export const IK = wideOf('inabayama');
export const IB = wideBox(IK, { x0: -110, x1: 115, z0: -200, z1: 115 });
export const IB_HALF = IK === 1 ? 180 : 230;
export const IB_SEG = IK === 1 ? undefined : Math.round(IB_HALF * 2 / 2.5);
export const IB_LIM = IK === 1 ? undefined : IB_HALF - 4;
export const IB_AREA = (IB_HALF / 180) ** 2;
