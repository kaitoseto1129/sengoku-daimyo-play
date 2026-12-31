// 12/09 クラウドさ K834（kaito 12/08「全ての合戦場を広く」）：箕作の広げ方（雑賀・小谷・野田福島と同じ型）。
//   城山の曲輪・切岸・大手と谷の道・柵・観音寺の段・和田山・麓の陣と稲田・愛知川の水筋は段の筋と台詞の座標に付くので一つも動かさない。
//   地面の端だけを 180→230 へ外へ伸ばし（格子の数も 144→184 で一目 2.5m のまま）、動ける端は前の 230 のまま（前は地面の外まで歩けた）。
//   山の高さは手書きの山（gauss）と標高の細かな凹凸なので、外は麓の平らな野がそのまま続く。
//   布陣の表（FUJIN.mitsukuri）は城と麓の陣の箱（x ±100・z −150〜90）の外だけ 1.6 倍（木下の後備えが稲田の奥へ）。
//   木と草の数は広げた面積の分だけ増やし、林の濃さを変えない。?k824=0 か ?k824=mitsukuri で前
import { wideOf, wideBox } from '../field_wide.js';
export const MK = wideOf('mitsukuri');
export const MB = wideBox(MK, { x0: -100, x1: 100, z0: -150, z1: 90 });
export const MI_HALF = MK === 1 ? undefined : 230;
export const MI_SEG = MK === 1 ? undefined : Math.round(230 * 2 / 2.5);
export const MI_AREA = MK === 1 ? 1 : (230 / 180) ** 2;
