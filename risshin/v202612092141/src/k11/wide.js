// 12/09 クラウドか K834（kaito 12/08「全ての合戦場を広く」）：真田丸の広げ方。
//   丸（塀・段々の空堀・柵・櫓・口）と丸の後ろの惣構・城下は絵図のまま（z ≦ 10 は前のまま）。
//   地面はもう 260（格子 3.6m）で、倍の 1.6 を地面ごと掛けると格子が 5.8m に粗くなり、ほめられた丸の空堀と段が崩れる。
//   そこで地面の広さと格子はそのままにし、丸の前の寄せ手の野（丸の柵から本人の始め・竹束の陣の先まで＝z 10〜130、|x| 56〜150）を 1.6 倍に伸ばし、
//   その外の縁（遠くの大名の陣・秀忠の岡山）は縁の 260 までに詰めて収める（見渡しの並びと向きは同じ）。左右の伸びは丸の柵の南で 30 かけて立ち上げる。
//   ?k824=0 で全部前の広さ・?k824=k11_sanadamaru でこの戦だけ前。
import { wideOf } from '../field_wide.js';
const ON = wideOf('k11_sanadamaru') !== 1;
const K = ON ? 1.6 : 1, Z1 = 10, ZM = 130, ZE = 260, X1 = 56, XM = 150, XE = 260, TB = 30;
const ZIN = Z1 + (ZM - Z1) * K, ZO = (ZE - ZIN) / (ZE - ZM);
const wz = (z) => (z <= Z1 ? z : z <= ZM ? Z1 + (z - Z1) * K : ZIN + (z - ZM) * ZO);
const uz = (z) => (z <= Z1 ? z : z <= ZIN ? Z1 + (z - Z1) / K : ZM + (z - ZIN) / ZO);
const mOf = (z) => 1 + (K - 1) * Math.max(0, Math.min(1, (z - Z1) / TB));   // z は前の物差し
const wx = (x, z) => {
  const a = Math.abs(x), m = mOf(z), xin = X1 + (XM - X1) * m, xo = (XE - xin) / (XE - XM);
  return Math.sign(x) * (a <= X1 ? a : a <= XM ? X1 + (a - X1) * m : xin + (a - XM) * xo);
};
const ux = (x, z) => {
  const a = Math.abs(x), m = mOf(z), xin = X1 + (XM - X1) * m, xo = (XE - xin) / (XE - XM);
  return Math.sign(x) * (a <= X1 ? a : a <= xin ? X1 + (a - X1) / m : XM + (a - xin) / xo);
};
// fw：前の座標→広げた座標。fu：その逆（地面の高さ・色・木の式は前の物差しで引く）。z だけの写しは wz。
export const KW = {
  on: ON, k: K, wz, uz,
  fw: (x, z) => ({ x: ON ? wx(x, z) : x, z: ON ? wz(z) : z }),
  fu: (x, z) => { if (!ON) return { x, z }; const z0 = uz(z); return { x: ux(x, z0), z: z0 }; },
  fp: ([x, z]) => (ON ? [wx(x, z), wz(z)] : [x, z]),
};
