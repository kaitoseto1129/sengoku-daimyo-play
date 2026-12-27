// 12/09 クラウドか K834（kaito 12/08「全ての合戦場を広く」）：鳶ヶ巣の広げ方（長島 nagashima/wide.js と同じ型）。
//   五つの砦・尾根の道（近道・回り道・尾根の筋）・寄せ場・見張り・攻め口の帯・布陣の表（尾根の下の四つの手）は任務の持ち場と案内に付くので座標は一つも変えない。
//   地面の端だけを 180→230 へ外へ伸ばし（格子の数も 144→184 で一目 2.5m のまま＝砦の切岸と土塁を粗くしない）、動ける端を 176→226 に。
//   宇連川（北の東西の帯）は新しい端まで伸ばす。南の森から上がる後続（F.hosts）と尾根の向こうの武田（F.takedaFar）だけ箱（TB）の外を 1.6 倍で外へ。
//   木と草の数は広げた面積の分だけ増やし、森の濃さを変えない。?k824=0 か ?k824=tobinosu で前
import { wideOf, wideBox } from '../field_wide.js';
export const TK = wideOf('tobinosu');
export const TB = wideBox(TK, { x0: -130, x1: 130, z0: -130, z1: 100 });
export const TB_HALF = TK === 1 ? 180 : 230;
export const TB_SEG = TK === 1 ? undefined : Math.round(TB_HALF * 2 / 2.5);
export const TB_LIM = TK === 1 ? undefined : TB_HALF - 4;
export const TB_AREA = (TB_HALF / 180) ** 2;
