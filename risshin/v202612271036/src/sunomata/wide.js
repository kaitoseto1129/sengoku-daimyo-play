// 12/09 クラウドせ K834（kaito 12/08「全ての合戦場を広く」）：墨俣の広げ方（稲葉山 inabayama/wide.js と同じ型）。
//   砦（±18）・空堀・舟着き・長良川（x62〜112）・寄せの道・北と西の陣の空き地・南の控えと村は、任務の持ち場と案内に付くので座標は一つも変えない。
//   地面の端だけを 180→230 へ外へ伸ばし（格子の数も 144→184 で一目 2.5m のまま）、動ける端を 176→226 に。
//   端まで来ていた道（南西の道・北の道・村の道）・古木曽川・西の小川・民の逃げ道は新しい端まで伸ばし、
//   布陣の表の外の備（織田の南の後詰・斎藤の北と西の備）だけを箱の外へ 1.6 倍で押し出す（東岸の備は岸のまま）。
//   木と草の数は広げた面積の分だけ増やし、川辺の濃さを変えない。?k824=0 か ?k824=sunomata で前
import { wideOf, wideBox } from '../field_wide.js';
export const SK = wideOf('sunomata');
export const SB = wideBox(SK, { x0: -110, x1: 150, z0: -100, z1: 90 });
export const SB_HALF = SK === 1 ? 180 : 230;
export const SB_SEG = SK === 1 ? undefined : Math.round(SB_HALF * 2 / 2.5);
export const SB_LIM = SK === 1 ? undefined : SB_HALF - 4;
export const SB_AREA = (SB_HALF / 180) ** 2;
export const SB_EDGE = SB_HALF - 2.5;   // 民の逃げ道の終い（前は 177.5）
