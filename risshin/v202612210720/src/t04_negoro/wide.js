// 12/09 クラウドす K834（kaito 12/08「全ての合戦場を広く」）：根来寺の広げ方。
//   地面は国土地理院の標高の谷（dem_negoro）で、坊舎・大門・大塔・菩提川の橋・参道（SANDO）・子院の雛壇は全部この谷の絵図（手書きの座標 lx, lz を ROT で回す）に付く。
//   谷と寺を倍にすると縄張りが崩れる（金ヶ崎・山中城と同じ訳）ので、谷の内（lx −104〜104＝北山と前山の尾根まで・lz −140〜140＝始めの陣から奥の院まで）は絵図のまま。
//   地面を 180→252（格子 144→202 で一目 2.5m のまま）・動ける端 176→248 にし、谷の口の外（紀の川の平地へ西）と奥の院の裏の野だけ 1.4 倍で、羽柴の後ろの備と後詰を谷の口の外へ出す。
//   ?k824=0 か ?k824=t04_negoro で前
import { wideOf, wideBox } from '../field_wide.js';
const ROT = Math.atan2(0.849, -0.529), CR = Math.cos(ROT), SR = Math.sin(ROT);
export const NGW = wideBox(wideOf('t04_negoro') === 1 ? 1 : 1.4, { x0: -104, x1: 104, z0: -140, z1: 140 });
export const NG_WORLD = NGW.k > 1 ? { groundHalf: 252, moveLim: 248, groundSeg: 202 } : {};
export const NG_AREA = NGW.k > 1 ? (252 / 180) ** 2 : 1;   // 木と草の数（森の濃さは前のまま）
export const NG_PADDY_Z = NGW.k > 1 ? -300 : -240;        // 大門の外の田の西の端（谷の口の外へ伸ばす）
// 布陣の表の行（戦場の座標）→ 谷の座標へ戻し、箱の外だけ伸ばして戦場の座標へ。動ける端の十二歩内に収める
export function ngWideRow(r) {
  const q = NGW.fw(r.x * CR - r.z * SR, r.x * SR + r.z * CR);
  let x = q.x * CR + q.z * SR, z = -q.x * SR + q.z * CR;
  const m = (NG_WORLD.moveLim || 176) - 12, s = Math.max(Math.abs(x), Math.abs(z));
  if (s > m) { x *= m / s; z *= m / s; }
  return { x: Math.round(x), z: Math.round(z) };
}
