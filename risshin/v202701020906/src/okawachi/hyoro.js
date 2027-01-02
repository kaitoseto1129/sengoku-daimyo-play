// ======================================================================
// 大河内城 15分の構成（docs/oda15_plan_1108.md 7）　③「夜襲・補給遮断・城外の兵糧拠点を潰す」（6〜9分）
// 搦手の夜攻めが押し返され、陣へ退いた後。同じ夜のうちに、城へ兵糧を運び込む北畠の荷置き場を襲う。
// 荷を守る番を払い、俵に火を掛ける（火は共通の addFire）。済んだら翌朝の封鎖（siegeDays）へ。
// 時間で決まる後の段は、この段に使った秒だけ後ろへずらす（F.k15Shift）。
// 呼び方：b_okawachi.js の siegeDays() の頭で start(rt, ctx, done)。
// ======================================================================
import * as DP from '../b_depth.js';
import { depthStart } from '../b_depth.js';
import { viaMove, closeFar, enter, comeToMe } from './k15ord.js';
// 12/29 K1756-86：荷置き場の番が二百五十 m 先 (-168,-187) に隠し直され、味方に討たれながら出直して、荷置き場 (0,-24) の本人へ来るまで 227秒 掛かった（印の通りに歩く試し）。
//   段3（kakoi.js）と同じく、段の終わりまで本人へ向かわせる（出所は共通の隠し＝K712 の百二十m 先のまま）。兵の数は同じ。?k1756b=0 で前
const K1756B = typeof location === 'undefined' || !/[?&]k1756b=0(&|$)/.test(location.search);

export function start(rt, ctx, done) {
  const F = rt.flags;
  if (!enter(rt, 'k15Hyoro', done)) return;
  const t0 = rt.t;
  const { DEPOT, speaker } = ctx;
  // 12/08 K823（15分設計 M4）：ctx.pre＝夜討ちの前の兵糧攻め（b_okawachi.js の OK15ORD）。字と敵の出所（ctx.near）だけ替え、陣へ退いた印は立てない
  const pre = !!ctx.pre, near = ctx.near;
  const at = (dx, dz, a) => (near ? near(DEPOT, 12, 18, a) : { x: DEPOT.x + dx, z: DEPOT.z + dz });
  const near1 = K1756B && pre && ctx.near, yose = (x) => (near1 ? comeToMe(closeFar(x), true) : x);
  depthStart(rt, ctx, [
    DP.rest({ dur: 5, heal: 0.35, banner: pre ? ['九月の初め', '城へ運ぶ兵糧を断つ'] : ['夜のうちに', '城へ運ぶ兵糧を断つ'],
      say: [[speaker, pre ? '鹿垣の外の荷置き場を襲え。城へ運ぶ米を焼くのじゃ' : '力攻めはやめじゃ。声を潜め、城へ運ぶ米の荷置き場を焼け', 4]] }),
    yose(viaMove({
      to: DEPOT, r: 7, label: '北畠の荷置き場', obj: pre ? '東の道を進み、北畠の荷置き場へ' : '暗い道を進み、北畠の荷置き場へ', max: 110, ...(near1 ? { limit: 480, noHardCap: true } : {}),   // 同上（はじめての中学生が荷置き場の六十五 m 手前で 225 秒 迷って負けた）
      ambush: { d: 9, title: '荷置き場の番', sub: '俵の山を守る北畠の兵', say: ['足軽', '松明じゃ、荷の番が気付いたぞ！'],
        foes: () => [{ name: '荷置き場の番', from: at(10, -8, 0.6), list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], mass: 0, hunt: pre, ...(pre ? { queue: false } : {}) }] },
    }, ctx.via)),
    (near1 ? yose : pre ? closeFar : (x) => x)(DP.fight({
      at: DEPOT, title: '荷を守る北畠勢', sub: '城から駆け付けた手', obj: '荷を守る北畠勢を払え', max: 130, noRefill: true,
      foes: () => [{ name: '荷を守る北畠勢', from: at(-16, -12, 3.1), list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }, { type: 'bow', n: 2 }], mass: 0, hunt: pre, ...(pre ? { queue: false } : {}) }],
      reward: '北畠の荷置き場を焼いた',
      onEnd: (rt2) => {
        // 俵の山に火を掛ける（三つの火。城の者にも見える）
        F.k15DepotFires = [[0, 0], [3, 2], [-3, 1.5]].map(([dx, dz]) => rt2.world.addFire(DEPOT.x + dx, DEPOT.z + dz, { h: 2.2, size: 2 }));
        rt2.banner('兵糧の荷が燃える', '城の者は山の上から見ている');
        rt2.say('足軽', '俵が燃える！　これで城の米は細るぞ', 3.2);
      },
    })),
    DP.rest({ dur: 6, heal: 0.3, say: [[speaker, pre ? '竹束の陰へ戻れ。九月八日の夜は搦手へ攻めるぞ' : 'よし、退け。夜明けから南の鹿垣で囲みを続ける', 3.6]] }),
  ], () => {
    // 夜の荷置き場の働きを終えて味方の陣へ戻った（陣へ退く務めを果たした事にする）
    if (!pre && rt.player.u.alive) F.campReached = true;
    F.k15Hyoro = 'done'; F.k15Shift = (F.k15Shift || 0) + (rt.t - t0); done(); });
}
