// K150（kaito 11/6「城攻め全般：近づく主人公を必ず狙う」）：城攻め・籠城の戦の共通の決まり（クラウド kaito2 k365-cloud-04・12/04）。
//   守り手の鉄砲・弓は、射程の内（射程の八割五分）に入った本人を、止まっていても動いていても三人に一人が狙う（army_think.js の playerRangedFocus と同じ口）。
//   これまでは戦ごとに world.playerRangedFocus を立てた山中・志賀・八尾若江だけだった。戦の紙が false を書けばその戦は外す。
//   撃つ間・同時に構える数・塀の陰（hiddenBehind・interiorShotClear・playerShotAllows）は共通の判定のまま（弱め・強めはしない）。
export const K150_SIEGE = new Set([
  'odani', 'inabayama', 'nagashima', 'miki', 'arioka', 'tottori', 'takato', 'iwamura', 'shigisan',
  'k01_fushimi', 'k03_gifu', 'k07_sawayama', 'k08_osaka_kizu',
  't04_negoro', 't05_ichinomiya', 't07_ganjaku', 't09_yamanaka', 't10_oshi', 't11_hachioji', 't12_odawara',
  'nodafukushima', 'kanegasaki',
]);
export const siegeRangedFocus = (wdef) => wdef?.playerRangedFocus ?? K150_SIEGE.has(wdef?.battleKey);
