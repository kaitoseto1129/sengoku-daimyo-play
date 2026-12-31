// 12/29 K1818：城攻めの共通の部品（siege1227.js・siege_assault.js・見上げの城・水堀の角）の旗を読む一か所。
// 既定で入なのは DEF_IDS の戦だけ＝旗あり・なしを同じ箱の bot で何本も比べて、難しさ（本人の損）と長さが前と同じくらいと確かめた戦（数は docs/specs/k1818_shiro_1229.md）。
//   岐阜（損の真ん中 321→671）と墨俣（終わり 929→1098 秒）は悪くなるので入れていない。確かめた戦から id を足す。
// ?siege1227=0 で全部 前の形・?siege1227=1 で全部の戦に入。頁の無い試し（node）は切。実機の比べは __apx.siege1227（真・偽）
const DEF_IDS = new Set(['k05_ueda', 'odani', 'nodafukushima', 'd02_minowa']);
const Q = typeof location === 'undefined' ? '0' : (/[?&]siege1227=([01])(&|$)/.exec(location.search) || [])[1];
// def＝戦の定義（rt.def・world.def）。書かずに呼ぶのは、自分の戦の中だけで使う所（上田）
export function siege1227On(def) {
  const a = globalThis.__apx?.siege1227;
  if (a != null) return !!a;
  if (Q) return Q === '1';
  return !def || DEF_IDS.has(def.battleKey) || DEF_IDS.has(def.key) || DEF_IDS.has(def.id);
}
