// 長宗我部家編 十一「戸次川の戦い」（天正十四年〔1586〕十二月・豊後国 戸次川）。K647（docs/house_chosokabe.md ②'）
//   史実：軍監の仙石秀久は元親の止めるのを聞かず戸次川を渡った。島津家久は退くと見せて伏兵で挟み（釣り野伏せ）、豊臣の四国勢は崩れた。
//   長宗我部信親は中津留の河原で七百ほどの兵と踏みとどまって討ち死にした（『長元記』B・『元親記』B・docs/kaito_hetsugi_common_1120.md）。
// 11/30 K661（kaito 11/25「戦場は交換できているが、兵の布陣とか仕組みを全部コピーしないと。立場を交換している戦は全部」）：
//   前の作り（K651）は豊臣編の戸次川の地面（hetsugiField）だけを借り、兵は軽い型で別に置いていた。
//   豊臣編 t06 の本人はもともと長宗我部信親の隊の横に付く者で、側も同じ豊臣方の四国の衆（側の入れ替えは要らない）。
//   なので t06（b_t06_hetsugi.js）の setup・update・段（渡り→伊集院の釣り→信親の横で包みを受ける→浅瀬を戻る→鏡城の下へ）・
//   両軍の備（仙石・十河・信親・元親の備、伊集院・新納・豊久・家久の伏せ）・続きの段（toyotomi_more）を丸ごと使う。
//   key は t06_hetsugi のまま（布陣の表・新手の決まり・元親の守り・塊の押し合いの表は key で引く）。勝ちの記録は戦の並びの id（c07_hetsugi）で残る。
//   変えるのは本人の組の装束（長宗我部の旗と具足）・始まりの札・歴史の文だけ。t06 は読むだけで変えない。
import { t06_hetsugi as t06 } from './b_t06_hetsugi.js';
import { CHOSO } from './chosokabe_kit.js';

const D = Object.defineProperties({}, Object.getOwnPropertyDescriptors(t06));
export const c07_hetsugi = Object.assign(D, {
  id: 'c07_hetsugi',
  intro: '島津を討つため、四国の衆が豊後へ渡った。軍監の仙石秀久は、元親様の止めるのも聞かず、川を渡ると言う。',
  introText: () => '島津に囲まれた鶴賀城を救いに、信親様の隊の横で戸次川を渡る。元親様を守り、西の岸へ生きて戻れ。',
  history: '天正十四年（1586）十二月、豊臣方の四国の衆は豊後の戸次川で島津家久と戦った。軍監の仙石秀久は元親の止めるのを聞かずに川を渡り、島津の伏兵に挟まれて崩れた。元親の嫡男 信親は中津留の河原で踏みとどまり、二十二歳で討ち死にした。元親は伊予へ逃れ、この後は人が変わったように気を落としたと伝わる（兵の数は諸説ある）。',
  sides: { a: { name: '長宗我部の軍（四国の衆）', mon: 'chosokabe' }, b: { name: '島津勢', mon: 'shimazu' } },
  *setup(rt) {
    // 本人の組は長宗我部の旗と具足（信親・元親の備と同じ）
    const army = rt.army, sp0 = army.spawn;
    army.spawn = function (g, list, ...r) {
      if (g?.isPlayerSquad && Array.isArray(list)) list = list.map((e) => ({ ...e, o: { ...(e.o || {}), armor: CHOSO.armor, flag: CHOSO.flag } }));
      return sp0.call(this, g, list, ...r);
    };
    rt.cleanupTasks?.add(() => { army.spawn = sp0; });
    const r = t06.setup.call(this, rt);
    if (r && typeof r.next === 'function') yield* r;
    // K355（12/05 iMac）：開戦の見出し。出所：センゴク権兵衛9巻（戸次川の渡り・対岸の葦原は静か）
    yield 1; rt.after(2, () => rt.banner('冬の戸次川', '向こう岸の葦原は、静まりかえる'));
  },
});
export default c07_hetsugi;
