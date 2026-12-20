// 12/09 クラウドさ K834（kaito 12/08「全ての合戦場を広く」）：鳥取城の広げ方（織田家編 tottori・毛利家編 m14 は同じ戦場）。
//   久松山の城（山上・山腹・木戸の曲輪・東の控え）・千代川と岸の兵糧舟・囲みの柵・栗谷の付城・雁金山・丸山（x≦70）は絵図のまま。
//   その東＝太閤ヶ平の秀吉の本陣と本陣前の付城・東の囲みの備・東の付城の輪だけを東へ伸ばす（前は城から太閤ヶ平まで142m に縮んでいた）。
//   太閤ヶ平そのもの（内陣・土塁・空堀・櫓台・窪地）は形を崩さず、中心だけを動かす（TAIKO.x を写す）。
// 倍は 1.6 でなく 1.36（地面の格子の数は全戦共通なので、地面 250→315・格子 3.5→4.4m に留め、切岸と城道を粗くし過ぎない）。
//   ?k824=0 か ?k824=tottori（m14_tottori）で前
import { wideOf, wideBox } from '../field_wide.js';
const ON = wideOf('tottori') !== 1 && wideOf('m14_tottori') !== 1;
export const TTW = wideBox(ON ? 1.36 : 1, { x0: -1e5, x1: 70, z0: -1e5, z1: 1e5 });
export const ttx = (x) => TTW.wx(x);
// [x, z, ...] の頭の x を写す
export const ttp = (p) => [TTW.wx(p[0]), ...p.slice(1)];
export const TT_HALF = ON ? 315 : 250;
