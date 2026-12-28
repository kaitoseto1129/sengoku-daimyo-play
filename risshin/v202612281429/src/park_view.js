// 12/25 JPjoy ③の廿二（kaito「映っている兵が近づくと消えるのは一度でも禁止」）：兵の並びから外して休ませた兵（army.parked）の見え方の決まり。
//   前は外した兵を遠景の束（霧の手前は描かない・flat_rule.js）だけが描き、焼いた束（crowd_vat）の並びにも入らず、遠さ・向きの印も外した時のまま古くなった。
//   設楽原の柵の鉄砲組を見ながら離れると、本人から 92m より先で休んで外れた組が、カメラから 95m の内で丸ごと消えた。
//   休みの軽さ（考え・歩み・押し合いの輪に入れない）は残したまま、見え方だけは並びの兵と同じ決まりで毎コマ付け直し、焼いた束にも入れる。?k1225pk=0 で前
export const PARK_VIEW = !(typeof location !== 'undefined' && /[?&]k1225pk=0(&|$)/.test(location.search));
// dP＝本人からの平らな遠さ。vis＝兵の体を描く遠さ（霧の見通し）。farCap＝焼いた束で描く上限（150m）。
//   see＝体をそのまま描ける遠さ／fogVat＝焼いた束で描ける遠さ（見通しの少し先でも、霧の手前で遠景の束に替わる前までは必ず束で描く＝間に穴を作らない）
export function parkSight(dP, fogFar, vis, flatFar, farCap = 150) {
  const see = dP <= vis;
  const lim = Math.max(vis, Math.min(fogFar * 0.92, farCap), Math.min(flatFar + 10, farCap));
  return { see, fogVat: dP <= lim };
}
