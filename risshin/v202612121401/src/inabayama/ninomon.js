// ======================================================================
// 稲葉山城 15分の構成（docs/oda15_plan_1108.md 5）　③「急斜面・曲輪・虎口」（6〜10分）
// 付け入りで大手の木戸を抜けた後、すぐ本丸へは上がらせない。
// 入口曲輪を登る間に上から石と矢（待ち伏せ）→ 中枢曲輪に弓・鉄砲の守り → 奥の曲輪から新手。
// 段が済んだら本丸の段（signal）へ渡す。山の上なので控えの軽い大軍は付けない（斜面に浮くため）。
// 呼び方：b_inabayama.js の signal() の頭で start(rt, ctx, done)。
// ======================================================================
import * as DP from '../b_depth.js';
import { depthStart } from '../b_depth.js';

const KURUWA = { x: 2, z: -88 };     // 入口曲輪（木戸の内の広場から二つ上の折れ）
const GATE = { x: -10, z: -94 };     // 中枢曲輪への通路。信長期の二ノ門は置かない。

// 12/11 クラウドし（kaito_play_1211 の30・31 の残り）：act bot --mobile が木戸の内の広場で寄せる守りと斬り合う間に
//   「入口曲輪へ登れ」の百五十秒が尽き「持ち場の務めを果たせず」で負けていた。本人が八m 内の敵と斬り合う間は、
//   この段の時計を止める（足すのは九十秒まで・着いた後と遠くに立つだけの間は止めない）。?k1211in13=0 で前
const K1211IN13_OFF = typeof location !== 'undefined' && /[?&]k1211in13=0/.test(location.search);
function k1211in13(mv) {
  if (K1211IN13_OFF) return mv;
  const tick0 = mv.tick;
  mv.tick = function (rt, C, m, ctx, el, dt) {
    const pu = rt.player?.u, p = pu?.pos;
    if (p && !C.arr && (C.k13Held || 0) < 90 && dt > 0) {
      const busy = rt.army.units.some((o) => o.alive && o.team !== pu.team && !o.isStruct && !o.civ && !o.fleeing
        && (o.pos.x - p.x) ** 2 + (o.pos.z - p.z) ** 2 < 64);
      if (busy) { C.t0 += dt; C.k13Held = (C.k13Held || 0) + dt; }
    }
    return tick0.call(this, rt, C, m, ctx, el, dt);
  };
  return mv;
}

export function start(rt, ctx, done) {
  const F = rt.flags;
  if (F.k15Nino) return;
  F.k15Nino = 'on';
  rt.objRemove('main');
  depthStart(rt, { ...ctx, fixedSpawn: true, backing: false, scale: 1.2 }, [
    DP.rest({ dur: 4, heal: 0.5,   // 11/17 クラウド kaito2 K365：0.2→0.5（木戸までの登りで削られたまま入口曲輪の守りに囲まれ act が倒れた）
       banner: ['大手の木戸を抜けた', '上の曲輪にも守り'],
      say: [['木下藤吉郎', '木戸は抜いた。じゃが中枢曲輪にも守りが残る。曲輪を一つずつ取るぞ', 3.6]] }),
    k1211in13(DP.move({
      to: KURUWA, r: 8, label: '入口曲輪', obj: '入口曲輪へ登れ。上からの矢に気を付けよ', max: 150,   // 12/08 釣り合い②：90→150（木戸の外から回り込んで登ると足りず「持ち場の務めを果たせず」で負けた）
      ambush: { d: 16, title: '曲輪の上から', sub: '石と矢が降る', say: ['足軽', '上から石じゃ！　盾の陰へ寄れ！'],
        foes: () => [   // 11/18 ヒ三：一点に8人が重なった→足軽は左右に分け、弓は一段奥へ
          { name: '入口曲輪の守り', from: { x: 8, z: -82 }, list: [{ type: 'ashigaru', n: 3 }], mass: 0 },
          { name: '入口曲輪の守り', from: { x: 16, z: -86 }, list: [{ type: 'ashigaru', n: 2 }], mass: 0 },
          { name: '入口曲輪の弓', from: { x: 12, z: -91 }, list: [{ type: 'bow', n: 3 }], mass: 0 }] },
    })),
    DP.fight({
      // 曲輪の守りと予告した新手を崩せば先へ。共通の四十人討ちまで補充し続けない。
      at: GATE, title: '中枢曲輪', sub: '曲輪の弓と鉄砲', obj: '中枢曲輪の守りを崩せ', max: 160, limit: 160, noRefill: true,
      say: [['木下藤吉郎', '曲輪の脇の鉄砲を先に潰せ。正面から当たるな', 3.4]],
      foes: () => [{ name: '中枢曲輪の守り', from: { x: -22, z: -97 }, formation: 'yari', list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 2 }, { type: 'bow', n: 2 }], mass: 0 }],
      // 11/18 クラウドせ：出所 (-26,-108) は本丸の西の塀の角の陰で、二ノ門 (-10,-81) へ真っすぐ向かうと塀に詰まり20秒止まった（act bot 787秒の回）。中枢曲輪の北の端から出す
      later: [{ t: 45, say: ['使番', '中の曲輪から新手が下りて来る！'], foes: () => [{ name: '中の曲輪の新手', from: { x: -26, z: -100 }, list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }], mass: 0 }] }],
      reward: '中枢曲輪の守りを崩した',
    }),
  ], () => { F.k15Nino = 'done'; done(); });
}
