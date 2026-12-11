// 12/09 クラウドわ K834（kaito 12/08「全ての合戦場を広く」）：野田・福島の広げ方（稲葉山・小谷と同じ型）。
//   野田砦・福島砦（縄張り・水堀・乱杭・逆茂木・井楼）・堤と竹束の寄せ口・淀川の浅瀬・村と民の道・織田の本陣は
//   段の筋と台詞の座標に付くので一つも動かさない。地面の端だけを 180→230 へ外へ伸ばし（格子の数も 144→184 で一目 2.5m のまま）、
//   動ける端を 176→226 に。淀川と中洲の奥の川は新しい地面の端まで伸ばす。
//   布陣の表（FUJIN.nodafukushima）は砦と寄せ口の箱（x ±110・z −110〜60）の外だけを 1.6 倍で押し出す（南の野の織田の後備えと西の端）。
//   木と草の数は広げた面積の分だけ増やし、中洲の林の濃さを変えない。?k824=0 か ?k824=nodafukushima で前
import { wideOf, wideBox } from '../field_wide.js';
export const NK = wideOf('nodafukushima');
export const NB = wideBox(NK, { x0: -110, x1: 110, z0: -110, z1: 60 });
export const NF_HALF = NK === 1 ? 180 : 230;
export const NF_SEG = NK === 1 ? undefined : Math.round(NF_HALF * 2 / 2.5);
export const NF_LIM = NK === 1 ? undefined : NF_HALF - 4;
export const NF_AREA = (NF_HALF / 180) ** 2;
