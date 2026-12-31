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
  okiH: 6,                  // 場に立てた置き幟の竿の高さ（布は元から一つの形。竿の高さ 4.5〜7.5m と一本ごとの一割の伸び縮みを止める）
};
const GH = 0.72, GW = 0.36;   // 指物の布の元の形（units_model.js flagGeo）
// 背の指物（u.flag）。本人の指物も侍の段へ（12/28・近い旗の透かしは units.js の今の仕組みのまま）
export function f96Sashi(u, look, flag) {
  const f = flag || (u && u.flag); if (!f96On() || !f || !look) return;
  const big = !look.hero && (look.flagScale || 1) >= 1.8;
  const ty = u && u.type, samurai = !!(look.hero || (u && (u.name || u.mounted)) || look.horse || ty === 'cavalry' || ty === 'busho' || ty === 'samurai');
  const [h, w] = F96_HYO[big ? 'nobori' : samurai ? 'samurai' : 'ashigaru'];
  const bottom = f.position.y - (GH / 2) * f.scale.y, sy = h / GH;
  const first = !f.userData.f96o, top0 = f.position.y + (GH / 2) * f.scale.y; if (look.hero && !first) return;   // 二度目の呼び（units.js）で本人の布をもう一度上げない
  if (first) f.userData.f96o = [f.scale.x, f.scale.y, f.position.y];   // 前の大きさ（同じコマの前後を撮る道具 _f96_run.mjs が戻して描く）
  f.scale.set(w / GW, sy, f.scale.z);
  // 本人の指物は寄りのカメラの上の縁に収める：上へは 0.2m だけ、残りは下へ（稲生 874 で元の上の端から画面の上まで約 0.29m。幟の段 2.6m は上の端が画面から切れた）
  //   12/30（既定へ上げる時）：下へも伸ばすと、布がカメラから敵・行き先への視線を塞いで player_view.js の「視線を塞ぐ旗は隠す」に掛かり、姉川・天王寺で本人の旗が消えて竿だけになった。下の端は元の所のまま、縦は入る分だけ（布の下に視線を残す）
  if (look.hero) { const h1 = Math.min(h, top0 + 0.2 - bottom); f.scale.y = h1 / GH; f.position.y = bottom + h1 / 2; f.updateMatrix(); return; }
  f.position.y = bottom + (GH / 2) * sy;   // 下の端（頭の上）は動かさず上へ大きくする（下へ伸ばすと頭と体の陰に隠れ、前からは大きく見えなかった）。背の竿は units_model.js で 3.3 まで伸ばす
  f.updateMatrix();
}
