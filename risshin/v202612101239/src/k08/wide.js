// 12/09 クラウドさ K834（kaito 12/08「全ての合戦場を広く」）：木津川口の砦の戦を広げる口。
//   砦（柵・櫓・空堀・大手門・北の口。|x|≤36・-74≤z≤6）は実寸のまま。その外（入り江・岸・本陣・木津川・舟・浅野と池田の手・博労淵）だけを
//   field_wide.js の倍（WIDE_K）で外へ引き伸ばす（続いた形なので、砦の際で地面や道が切れない）。?k824=0／?k824=k08_osaka_kizu で前の広さ。
import { wideOf } from '../field_wide.js';

export const KZK = wideOf('k08_osaka_kizu');
const X0 = 36, ZN = -74, ZS = 6;
const fx = (k, x) => (Math.abs(x) <= X0 ? x : Math.sign(x) * (X0 + (Math.abs(x) - X0) * k));
const fz = (k, z) => (z > ZS ? ZS + (z - ZS) * k : z < ZN ? ZN + (z - ZN) * k : z);
export function kzMap(k, x, z) { return k === 1 ? { x, z } : { x: fx(k, x), z: fz(k, z) }; }
// 前の広さの座標 → 広げた座標
export const kw = (x, z) => kzMap(KZK, x, z);
export const kwx = (x) => fx(KZK, x);
export const kwz = (z) => fz(KZK, z);
export const kwp = (pts) => pts.map(([x, z, ...r]) => [fx(KZK, x), fz(KZK, z), ...r]);
// 広げた座標 → 前の広さの座標（地形・色・木の置き場の関数を前の形のまま引き伸ばすため）
const ix = (x) => (Math.abs(x) <= X0 ? x : Math.sign(x) * (X0 + (Math.abs(x) - X0) / KZK));
const iz = (z) => (z > ZS ? ZS + (z - ZS) / KZK : z < ZN ? ZN + (z - ZN) / KZK : z);
export const kzFn = (f) => (KZK === 1 ? f : (x, z, ...r) => f(ix(x), iz(z), ...r));
