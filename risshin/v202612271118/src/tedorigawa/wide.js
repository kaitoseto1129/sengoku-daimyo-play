// 12/09 クラウドし K834（kaito 12/08「全ての合戦場を広く」）：手取川の広げ方（小谷・長島と同じ型）。
//   増水の川・二本の幟の浅瀬・殿の持ち場・刈田の踏み跡・両本陣・在所の道は絵図のまま（座標は一つも変えない）。
//   北の上杉の奥は K458 で前から 1.6 倍（fieldNorth −390・moveLim 360）なので触らない。
//   地面の端だけを東西と南へ 180→230 に伸ばし（格子 144→184 で一目 2.5m のまま）、歩ける東西の幅 ±168→±218。
//   布陣の表（FUJIN.tedorigawa）は東西の外（|x|≧100）の備だけを外へ 1.6 倍（±212 まで）。上杉編 u12 は同じ戦場と同じ表を写すので一緒に広がる。
//   木と草の数は広げた面積の分だけ。?k824=0 か ?k824=tedorigawa で前（u12 も前に戻る）
import { wideOf } from '../field_wide.js';
export const TK = wideOf('tedorigawa');
export const TD_HALF = TK === 1 ? 180 : 230;
export const TD_SEG = TK === 1 ? undefined : Math.round(TD_HALF * 2 / 2.5);
export const TD_AREA = (TD_HALF / 180) ** 2;
export const tdWideMap = (r, k) => (Math.abs(r.x) < 100 ? {} : { x: Math.sign(r.x) * Math.min(212, 100 + (Math.abs(r.x) - 100) * k) });
