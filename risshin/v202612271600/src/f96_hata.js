// 12/27 F96（K1226c・K1226j kaito「旗の大きさが揃っていない。でっかく統一して」）：旗の布の大きさを身分ごとの一つの表で決める（全戦共通）。
//   根＝背の指物は戦ごとの flagScale・兵種ごとの形の倍率・units.js の 0.85 戻しが重なり、同じ身分で 0.61〜1.03m・背の幟は 1.39〜3.35m と散っていた。
//   表（布の縦×横 m）は『雑兵物語』の足軽の指物（一〜一・五m）・幟の定寸（一丈二尺×二幅＝約3.6×0.76m）に寄せ、大きい側で揃える。紙＝docs/specs/f96_hata_1227.md
//   既定は切（?f96hata=1 で入れる）。旗が無ければ何も変えない。ほかの部品は import しない
const Q = typeof location !== 'undefined' && /[?&]f96hata=1\b/.test(location.search);
export const f96On = () => Q || !!(globalThis.__apx && globalThis.__apx.f96hata);
export const F96_HYO = {
  ashigaru: [1.15, 0.42],   // 足軽（槍・鉄砲・弓）の背の指物
  samurai: [1.3, 0.5],      // 侍・騎馬・名のある将の背の指物
  nobori: [2.6, 0.6],       // 背の幟（幟の帯・組の旗持ち）
  kumi: [3.2, 0.6],         // 組頭の隊旗（幟）
  teppo: [1.5, 1.0],        // 鉄砲組の隊旗（四半＝縦三・横二）
  honjin: [3.6, 0.8],       // 本陣の大旗（一丈二尺×二幅）
};
const GH = 0.72, GW = 0.36, TOP = 2.74;   // 指物の布の元の形（units_model.js flagGeo）と、背の竿の先（2.8）のすぐ下
// 背の指物（u.flag）。本人の指物は触らない（背のすぐ後ろのカメラを塞がない）。小さい指物は竿の先に上の端を合わせ、背の幟は下の端を動かさない
export function f96Sashi(u, look) {
  const f = u && u.flag; if (!f96On() || !f || !look || look.hero) return;
  const big = (look.flagScale || 1) >= 1.8;
  const samurai = !!(u.name || look.horse || u.mounted || u.type === 'cavalry' || u.type === 'busho' || u.type === 'samurai');
  const [h, w] = F96_HYO[big ? 'nobori' : samurai ? 'samurai' : 'ashigaru'];
  const bottom = f.position.y - (GH / 2) * f.scale.y, sy = h / GH;
  f.scale.set(w / GW, sy, f.scale.z);
  f.position.y = big ? bottom + (GH / 2) * sy : TOP - (GH / 2) * sy;
  f.updateMatrix();
}
