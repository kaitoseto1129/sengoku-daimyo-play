// 12/29 K1818：城攻めの共通の部品（siege1227.js・siege_assault.js・見上げの城・水堀の角）の旗を読む一か所。
// 既定で入なのは DEF_IDS の戦だけ＝旗あり・なしを同じ箱の bot で何本も比べて、難しさ（本人の損）と長さが前と同じくらいと確かめた戦（数は docs/specs/k1818_shiro_1229.md）。
//   岐阜（損の真ん中 321→671）と墨俣（終わり 929→1098 秒）は悪くなるので入れていない。確かめた戦から id を足す。
// ?siege1227=0 で全部 前の形・?siege1227=1 で全部の戦に入。頁の無い試し（node）は切。実機の比べは __apx.siege1227（真・偽）
// 12/31 K1722：信貴山を足した（旗あり・なしの act bot 二本ずつ・達成・長さ 783〜834 秒・命の最低 99・99% 対 95・92%・近づく試し 消え 0・
//   携帯の真似の重さ 二回ずつで描く回数 +0〜3・一コマは一回目 +12%・二回目 −10% で揺れの内。docs/specs/k1722_shiro_1231.md）。
//   有岡（三角 +7%・二回目 一コマ95% +40%）・三木（描く回数 +15・一コマ95% +42%）・高遠（一コマ95% 二回とも +6〜12%）は bot と近づく試しは通ったが重くなるので入れない。
//   八王子も足した（bot 二本ずつ達成・近づく試し KIERU_AT=300 で消え 0・重さ三回ずつの平均 描く回数 +1.1%・三角 +0.4%・一コマ中央 −1%・95% −7%）。
//   岩石城は近づく試しは通ったが重さ三回ずつの平均で一コマ中央 +19%・95% +15%（一回の外れが大きい）＝重くならないと言えないので入れない。
//   鳥取は損が増える・伏見は両方倒れで比べられないので入れない。?k1722=0 で前
const K1722 = typeof location === 'undefined' || !/[?&]k1722=0(&|$)/.test(location.search);
const DEF_IDS = new Set(['k05_ueda', 'odani', 'nodafukushima', 'd02_minowa', ...(K1722 ? ['shigisan', 't11_hachioji'] : [])]);
const Q = typeof location === 'undefined' ? '0' : (/[?&]siege1227=([01])(&|$)/.exec(location.search) || [])[1];
// def＝戦の定義（rt.def・world.def）。書かずに呼ぶのは、自分の戦の中だけで使う所（上田）
export function siege1227On(def) {
  const a = globalThis.__apx?.siege1227;
  if (a != null) return !!a;
  if (Q) return Q === '1';
  return !def || DEF_IDS.has(def.battleKey) || DEF_IDS.has(def.key) || DEF_IDS.has(def.id);
}
