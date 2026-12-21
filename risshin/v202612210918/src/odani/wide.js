// 12/09 クラウドわ K834（kaito 12/08「全ての合戦場を広く」）：小谷の広げ方（稲葉山 inabayama/wide.js と同じ型）。
//   小谷山の尾根の曲輪（本丸・中丸・京極丸・小丸・山王丸）・大嶽・月所丸・福寿丸・山崎丸・清水谷の屋敷と谷道・登り道は
//   地形と縄張り（保存管理計画の実測）に付くので座標は一つも変えない（金ヶ崎・山中城・稲葉山と同じ訳）。
//   地面の端だけを 180→230 へ外へ伸ばし（格子の数も 144→184 で一目 2.5m のまま＝切岸・堀切・屋敷段を粗くしない）、動ける端を 176→226 に。
//   布陣の表（FUJIN.odani）の備はみな清水谷と尾根の東の下（x −132〜0・z 14〜158）で谷道に付くので動かさない（wideMap で今の座標のまま）。
//   木と草の数は広げた面積の分だけ増やし、山肌の林の濃さを変えない。?k824=0 か ?k824=odani で前
import { wideOf } from '../field_wide.js';
export const OK = wideOf('odani');
export const OD_HALF = OK === 1 ? 180 : 230;
export const OD_SEG = OK === 1 ? undefined : Math.round(OD_HALF * 2 / 2.5);
export const OD_LIM = OK === 1 ? undefined : OD_HALF - 4;
export const OD_AREA = (OD_HALF / 180) ** 2;
