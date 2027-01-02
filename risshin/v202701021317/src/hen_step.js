// K1833（kaito 12/29「みんな足軽スタートだからね」・K1830「このゲームのテーマは足軽から成り上がる」）：編ごとの出世の段を一か所に。
//   根：織田家編の本編のほかの編は「侍大将で出陣」の試し（main.js startAsSamurai）で始まり、武田・上杉ほか八つの編は一つ目の戦から侍大将（馬・三十人・陣羽織）だった。
//        武田編の要件書（docs/chapter_takeda.md 5 行「主人公は武田の足軽から出世する」）と一つ目の戦の台詞（「わしら足軽は館の門の内にも入れぬ」）に合わない。
//   手：徳川編の tokuStep と同じ通り道（G.trialStep＝姿・呼ばれ方・馬・札）に、編の何番目の戦かで段を渡す。戦のファイルは触らない。
//   豊臣編・徳川編・もしも編・織田家編の試しは話の続き（もう侍大将）なので変えない。
//   既定は切（?try=1 の端末か ?k1833=1・?k1833=0 で前）。紙：docs/specs/k1833_hen_ashigaru_0102.md
import { SCENARIOS, RANKS, newGame } from './state.js';

const Q = typeof location === 'undefined' ? '' : location.search || '';
export const K1833 = (() => {
  if (/[?&]k1833=0(&|$)/.test(Q)) return false;
  if (/[?&]k1833=1(&|$)/.test(Q)) return true;
  try { return typeof window !== 'undefined' && typeof window.__k71off === 'function' ? !window.__k71off('k1833') : false; } catch (e) { return false; }
})();

// 足軽から始める編（一つの家で十五戦）。出世の道の段（state.js LADDER：1 足軽・2 足軽大将・3 侍大将・4 武将・5 大名）
export const HEN_ASHIGARU = ['takeda', 'uesugi', 'date', 'shimazu', 'mori', 'hojo', 'imagawa', 'chosokabe'];
// 十五戦の段：足軽で三戦 → 足軽大将で三戦 → 侍大将で四戦 → 武将で三戦 → 大名で二戦（前半の上限 4・後半 5＝武田編の要件書）
const STEPS = [1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5];
// 段 → 保存の位（組の人数 RANKS[].squad）。足軽は十五人の組（bot の通しと同じ位 2）・足軽大将は二十人・侍大将から三十人
const RANK_OF = [0, 2, 3, 4, 4, 4];

// その編のその戦の段。表に無い編・戦は null（前のまま）
export function henStep(k, id) {
  if (!K1833 || !HEN_ASHIGARU.includes(k)) return null;
  const L = (SCENARIOS[k]?.battles || []).filter((b) => !b.hidden && !b.bangai && !b.secret);
  const i = L.findIndex((b) => b.id === id);
  if (i < 0) return null;
  return STEPS[Math.min(STEPS.length - 1, Math.round(i * (STEPS.length - 1) / Math.max(1, L.length - 1)))];
}

// startAsSamurai・bot の支度が侍大将の持ち物を入れた後に呼ぶ。段が侍大将より下の戦だけ、位・馬・持ち物をその段へ下げる
export function henApply(G, k, id) {
  const st = henStep(k, id);
  if (st == null) return false;
  G.trialStep = st;
  G.rank = RANK_OF[st];
  G.merit = Math.max(RANKS[G.rank].min, st >= 3 ? 400 : 0);
  if (st <= 2) {
    const B = newGame(G.name, 'normal', k);
    // 足軽：御貸具足（陣笠・桶側胴）と数打の槍・腰の刀。足軽大将：侍の具足のまま陣羽織だけ脱ぐ
    if (st <= 1) { G.owned = [...new Set([...B.owned, 'katana'])]; G.equip = { ...B.equip }; }
    else G.equip = { ...G.equip, coat: B.equip.coat };
  }
  return true;
}

// bot の支度（autoplay.js・playbot.js）：本陣から出陣した時（main.js startAsSamurai）と同じ持ち物を入れてから段へ下げる。旗が切・表に無い編は何もしない
export function henSetup(G, k, id) {
  if (henStep(k, id) == null) return false;
  G.rank = 4; G.merit = 400; G.stats = { spear: 3, vit: 3, lead: 3 };
  G.owned = [...new Set([...G.owned, 'spear2', 'spear4', 'teppo', 'yumi', 'hat3', 'body2', 'kote', 'haidate', 'suneate', 'haori', 'katana'])];
  Object.assign(G.equip, { weapon: 'spear4', hat: 'hat3', body: 'body2', arm: 'kote', thigh: 'haidate', shin: 'suneate', coat: 'haori' });
  return henApply(G, k, id);
}
