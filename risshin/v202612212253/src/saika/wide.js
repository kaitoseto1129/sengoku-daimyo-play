// 12/09 クラウドわ K834（kaito 12/08「全ての合戦場を広く」）：雑賀の広げ方（野田・福島・小谷と同じ型）。
//   川（x −24〜−18）・高岸・柵（x −47）・西岸の家並みと屋敷・東岸の陣と田・弥勒寺山・堀と道は段の筋と台詞の座標に付くので一つも動かさない。
//   地面の端だけを 180→230 へ外へ伸ばし（格子の数も 144→184 で一目 2.5m のまま）、動ける端を 176→226 に。
//   （田と屋敷は前から |z|≦194 まであり地面の端の外に切れていた＝広げるとそのまま見える）。
//   布陣の表（FUJIN.saika）は川と両岸の持ち場の箱（x ±100・z ±90）の外だけを 1.6 倍で押し出す（川上・川下の控え）。
//   木と草の数は広げた面積の分だけ増やし、林の濃さを変えない。?k824=0 か ?k824=saika で前
import { wideOf, wideBox } from '../field_wide.js';
export const SK = wideOf('saika');
export const SB = wideBox(SK, { x0: -100, x1: 100, z0: -90, z1: 90 });
export const SA_HALF = SK === 1 ? 180 : 230;
export const SA_SEG = SK === 1 ? undefined : Math.round(SA_HALF * 2 / 2.5);
export const SA_LIM = SK === 1 ? undefined : SA_HALF - 4;
export const SA_AREA = (SA_HALF / 180) ** 2;
