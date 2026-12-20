// 南宮山（慶長五年〔1600〕九月十五日・関ヶ原の東）の共通の地形と陣（12/14 同じ戦は同じ型・docs/same_battle_templates_1214.md）。
//   毛利家編 m15_nangu と長宗我部家編 c10_sekigahara は同じ山の別の陣から遊ぶ戦。前は二つが別々の丘と道を手で書いていた。
//   今は丘・道・林・吉川の陣の柵と幟をここ一つにし、二つの戦が同じ物を建てる。座標は m15 の置き場（南が＋・東が＋）の元の値（広げる倍 k は呼ぶ側で掛ける）：
//   毛利秀元の本陣（山上）80,−90／吉川広家の陣（山腹）20,−40／麓 −10,50／尾根 −36,−24／伊勢路への退き口 160,−110／
//   長宗我部盛親の陣（栗原・東の麓）178,−36（m15 の布陣の表 ngM2 の所）。関ヶ原の本戦は西（−x）の遠く
import { nobori, palisade } from './props.js';

export const NANGU_AT = { mori: { x: 80, z: -90 }, kikkawa: { x: 20, z: -40 }, fumoto: { x: -10, z: 50 }, one: { x: -36, z: -24 }, exit: { x: 160, z: -110 }, choso: { x: 178, z: -36 } };
// 丘 [x, z, 半径, 高さ]・道・林（m15 の前の値に、長宗我部の陣から吉川の口と伊勢路へ出る道を足した）
export const NANGU_HILLS = [[80, -100, 60, 30], [20, -50, 46, 18], [-60, -30, 40, 10], [140, 10, 50, 10], [-140, 40, 50, 8]];
export const NANGU_PATHS = [
  { pts: [[80, -90], [20, -40], [-20, 10], [-10, 50]], w: 2.8 }, { pts: [[80, -90], [160, -110]], w: 2.6 },
  { pts: [[178, -36], [140, -37], [100, -38], [20, -40]], w: 3 }, { pts: [[178, -36], [217, -92], [243, -176]], w: 2.8 },
];
export const NANGU_GROVES = [{ x: -100, z: 70, r: 30, n: 26 }, { x: 110, z: 40, r: 32, n: 28 }, { x: 30, z: 90, r: 28, n: 22 }];
// world の丘・道・林（倍 k を掛けた物）
export function nanguWorld(k = 1) {
  return {
    hills: NANGU_HILLS.map(([x, z, r, h]) => [x * k, z * k, r * k, h]),
    paths: NANGU_PATHS.map((p) => ({ ...p, pts: p.pts.map(([x, z]) => [x * k, z * k]) })),
    groves: NANGU_GROVES.map((g) => ({ ...g, x: g.x * k, z: g.z * k, r: g.r * k })),
  };
}
// 吉川広家の陣の柵と幟（前は m15 だけが建てていた）
export function nanguScene(rt, k = 1) {
  const W = rt.world, J = NANGU_AT.kikkawa;
  try {
    rt.scene.add(palisade(W, [(J.x - 30) * k, (J.z + 12) * k, (J.x + 30) * k, (J.z + 12) * k], { solid: true, h: 2.4 }));
    for (const [dx, dz] of [[-6, -6], [8, -4]]) rt.scene.add(nobori(W, (J.x + dx) * k, (J.z + dz) * k, 'mori', 5.5));
  } catch (e) { /* 小道具が無くても戦は続ける */ }
}
// 長宗我部の前の置き場（c10 の元の座標・陣 0,−40・吉川の口 −26,34）を、この山の置き場へ移す。
//   陣を 178,−36 に、陣→吉川の口の向きを真西（吉川の陣の方）に回す（鏡にはしない・長さはそのまま）
const C10_TH = Math.atan2(0, -1) - Math.atan2(74, -26), C10_C = Math.cos(C10_TH), C10_S = Math.sin(C10_TH);
export function c10ToNangu(x, z) { const dx = x, dz = z + 40; return { x: 178 + dx * C10_C - dz * C10_S, z: -36 + dx * C10_S + dz * C10_C }; }
