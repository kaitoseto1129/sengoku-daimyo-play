// ======================================================================
// 伏見城　寄せ手の厚みと城の崩れ（docs/toku15_plan_1108.md の 1）
//  ・寄せ手の厚みは戦の本体の陣・幟で示す。見せかけの兵は足さない
//  ・6〜9分：寄せ手の梯子が石垣に掛かる。三の丸の東の櫓が焼け落ち、城の内に火が回る
//  ・9〜12分：曲輪ごとに梯子が増え、本丸へ段々に退く（使番の知らせ）
//  ・終わり：「伏見城　落城」の後に「任務達成　徳川軍の時間を稼いだ」（落城＝負けではない）
// 本物の兵は足さない。呼び方：setup で install(rt, ctx)、update で ctx.tick(dt)、win で ctx.ending()
// ======================================================================
import { hashigo } from '../props.js';
import { sfx } from '../audio.js';
import { onceWhen } from '../k_toku_a/sonae.js';
import { allyGroup } from '../bhelp.js';
import { fireVolley } from '../fire_volley.js';
import { FB } from './wide.js';   // 12/09 クラウドわ K834：寄せ手の備の野だけ伸ばす
import { drainSteps } from '../setup_steps.js';
import { allyGroupK } from '../bhelp.js';

// 梯子：[曲輪の段（D.i がこれ以上で掛かる）, x, 足もとの z, 石垣の上の z]
// 11/10 十五分の籠城に組み直した段の番号：① 東の隅櫓 ⑤ 二の丸 ⑨ 本丸
const LADDERS = [
  [1, -19, 49.2, 45.6], [1, -11, 49.2, 45.6], [1, 12, 49.2, 45.6], [1, 20, 49.2, 45.6],
  [5, -17, 7.2, 3.6], [5, -10, 7.2, 3.6], [5, 11, 7.2, 3.6], [5, 18, 7.2, 3.6],
  [9, -11, -30.6, -34.4], [9, 11, -30.6, -34.4],
];

export function install(...a) { return drainSteps(installK(...a)); }
export function* installK(rt, ctx) {
  const F = rt.flags, W = rt.world, T = { ladders: [] };
  F.k01y = T;
  const di = () => F.dp?.i ?? -1;
  const ladder = (x, z0, z1) => {
    try {
      const foot = { x, y: W.heightAt(x, z0), z: z0 }, top = { x, y: Math.max(W.heightAt(x, z1 - 1.5), W.heightAt(x, z1)) + 1.1, z: z1 };
      const m = hashigo(foot, top); rt.scene.add(m); T.ladders.push(m);
    } catch (e) { /* 掛けられない所は飛ばす */ }
  };
  const ladders = (k) => { for (const [i, x, z0, z1] of LADDERS) if (i === k) ladder(x, z0, z1); };

  // 家康の出陣（generals_toyo_toku 1：家康は戦前の別れに必ず）：大手の曲輪で元忠と別れ、旗本と大手門から東へ発つ。
  //   別れの台詞（戦の setup）の間は主人公の脇に立ち、言い終えると大手門を出て、城の外で消える（会津へ）
  yield 1; try {
    const TK = { flag: 'tokugawa' };
    T.ieyasu = yield* allyGroupK(rt, { faction: 'tokugawa', name: '徳川家康の旗本', anchor: { x: -9, z: 74 }, facing: Math.PI / 2, width: 5, aggro: 0, order: 'hold', fixed: true, noRout: true, fullStrength: true, peaceful: true },
      [{ type: 'busho', n: 1, o: { ...TK, name: '徳川家康', invuln: true, onWound: () => {}, horse: true } }, { type: 'samurai', n: 7, o: { ...TK, invuln: true } }]);
    T.ieyasu.civ = true; for (const u of T.ieyasu.units) u.civ = true;   // 数（城方千八百の割合）に入れない・狙わせない
    // K364 ④：前夜の本丸の場（戦の setup）が済んでから、朝の出立を始める（setup が T.ieyasuGo を呼ぶ）
    T.ieyasuGo = () => {
      rt.after(11.5, () => {
        const g = T.ieyasu; if (!g) return;
        g.order = 'move'; g.dest = { x: 0, z: 96 }; g.speed = 3.2; g.keepMoveOrder = true;
        g.onArrive = (q) => { q.order = 'move'; q.dest = FB.fw(90, 130); q.onArrive = null; };
      });
      rt.after(40, () => { for (const u of (T.ieyasu?.units || []).slice()) if (u.alive) rt.army.despawn(u); });
    };
  } catch (e) { T.ieyasu = null; }

  yield 1; T.tick = onceWhen(rt, [
    // 三の丸の虎口の段：石垣に梯子が掛かる
    [() => di() >= 1, () => ladders(1)],
    // 小早川・島津・毛利が着く：西・東の奥にも旗が並ぶ
        // 八月一日昼の内応から三の丸にも火が回る。
    // 七月二十九日の移動中に燃やすと、松の丸の内応より先に城内が炎上する。
    [() => di() >= 6, () => {
      // 11/20 P6（K428）：火は前触れなく立てない。南の寄せ手から三の丸の櫓へ火矢が弧を描いて飛び、着いてから燃え出す（fire_volley.js）
      fireVolley(rt, { from: [{ x: 30, z: 68 }, { x: 16, z: 70 }], at: [{ x: 24, z: 42, h: 6 }, { x: 22, z: 38, h: 3 }, { x: 14, z: 32, h: 2 }], n: 9, over: 1.6, max: 0, fromSpread: 10 });
      rt.after(2.2, () => {
        if (rt.over) return;
        if (W.addFire) for (const [x, z, s, h] of [[24, 42, 2.8, 6], [22, 38, 2.2, 3], [14, 32, 1.6, 2]]) W.addFire(x, z, { size: s, h, blackSmoke: h > 2 });
        if (W.addSmokeColumn) W.addSmokeColumn(24, W.heightAt(24, 42) + 10, 42, { size: 3, black: true });
      });
      sfx('thunder', 0.9);
      rt.after(0.6, () => rt.say('使番', '三の丸の櫓が燃えております！', 3));
    }],
    // 二の丸の段：二の丸の石垣にも梯子
    [() => di() >= 5, () => ladders(5)],
    // 本丸の段：本丸の口の脇にも梯子。本丸の外はもう寄せ手のもの
    [() => di() >= 9, () => ladders(9)],
  ]);

  // 落城の締め：炎上 → 自刃 → 「伏見城　落城」 → 「任務達成　徳川軍の時間を稼いだ」。勝鬨は上げない
  // 結果：伏見城 落城／鳥居元忠 討死／守備隊 壊滅／徳川本隊 退避時間確保／任務 達成（負けの札は出さない）
  T.ending = () => {
    rt.after(13, () => { sfx('taiko', 0.5); rt.banner('伏見城　落城', '鳥居元忠 討死　守備隊 壊滅'); });
    rt.after(18, () => rt.banner('任務達成', '徳川本隊の退く時を稼いだ'));
  };
  ctx.tick = (dt) => T.tick(dt);
  ctx.ending = () => T.ending();
  ctx.ieyasu = T.ieyasu; ctx.ieyasuGo = () => T.ieyasuGo?.();   // K364 ④：前夜の場の後に朝の出立を始める
  return ctx;
}

// ---- 布陣図（docs/fujin/k01_fushimi.md）：寄せ手およそ四万が城の南・西・東を囲む。陣立ての表（docs/army_depth_howto.md） ----
// 城方（千八百）は本物の隊に結ぶ。寄せ手は軽い備（本物の兵は段ごとの寄せだけ）。各家の兵の分け方は推定（総数四万は諸書）。
const Fk = (k) => (rt) => rt.flags[k];
export const depthPlan = {
  byMen: true,   // 布陣図どおりの兵数の比で軽い兵を配る（docs/fujin/）
  bindTail: true,   // 本物の隊に結んだ備の後ろに、兵数の比の軽い列（army_depth_view.js の buildTail。クラウド厚み係 11/10）
  A: { name: '徳川勢', facing: 0, honjin: { x: -2, z: -48 }, mpu: 4, formation: '方円', terrain: 'castle', flag: 'tokugawa', armor: 0x1f1e1c, openAt: 9999, attrition: 0,
    sonae: [
      { id: 'mototada', layer: 'honjin', wing: 'center', men: 600, taisho: '鳥居元忠', bind: Fk('motochika'), hold: true },
      { id: 'ietada', layer: 'sakite', wing: 'center', men: 400, taisho: '松平家忠', bind: Fk('ie') },
      { id: 'chikamasa', layer: 'ichi', wing: 'right', men: 300, taisho: '松平近正', bind: Fk('chika') },
      { id: 'naito', layer: 'ichi', wing: 'left', men: 300, taisho: '内藤家長', bind: Fk('nai'), hold: true },
      { id: 'chikuan', layer: 'ni', wing: 'left', men: 100, taisho: '上林竹庵', bind: Fk('chikuan'), hold: true },
      // 松の丸の守兵も城方千八百に含む。寝返り後は既存の隊の消滅に従う。
      { id: 'koka', layer: 'ichi', wing: 'right', men: 100, taisho: '深尾清十郎', bind: Fk('koka'), hold: true },
    ] },
  B: { name: '寄せ手', facing: Math.PI, honjin: FB.fw(0, 236), mpu: 4, formation: '鶴翼', terrain: 'castle', flag: 'ukita', armor: 0x2a2622, openAt: 9999, attrition: 0,
    sonae: [
      // 南（大手）：宇喜多秀家（総大将）・鍋島勝茂・長宗我部盛親・長束正家
      { id: 'ukita1', layer: 'sakite', wing: 'center', men: 4000, taisho: '', flag: 'ukita', at: FB.fw(0, 140), hold: true },
      { id: 'ukita2', layer: 'ichi', wing: 'center', men: 4000, taisho: '', flag: 'ukita', at: FB.fw(-8, 196), hold: true },
      { id: 'ukita', layer: 'hatamoto', wing: 'center', men: 2000, taisho: '宇喜多秀家', flag: 'ukita', at: FB.fw(0, 222), hold: true },
      { id: 'nabeshima', layer: 'ichi', wing: 'right', men: 6000, taisho: '鍋島勝茂', flag: 'otomo', at: FB.fw(62, 176), hold: true },
      { id: 'chosokabe', layer: 'ni', wing: 'right', men: 2000, taisho: '長宗我部盛親', flag: 'chosokabe', at: FB.fw(40, 222), hold: true },
      // 各家への配分は推定。控えの五百を含め、寄せ手の内訳も表示と同じ四万にそろえる。
      { id: 'natsuka', layer: 'ni', wing: 'left', men: 2000, taisho: '長束正家', flag: 'toyotomi', at: FB.fw(-62, 214), hold: true },
      { id: 'konishi', layer: 'ichi', wing: 'left', men: 3000, taisho: '小西行長', flag: 'konishi', at: FB.fw(-112, 128), hold: true },
      // 西：小早川秀秋
      { id: 'koba1', layer: 'sakite', wing: 'left', men: 3000, taisho: '', flag: 'kobayakawa', at: FB.fw(-118, 22), hold: true },
      { id: 'koba', layer: 'ichi', wing: 'left', men: 5000, taisho: '小早川秀秋', flag: 'kobayakawa', at: FB.fw(-150, 60), hold: true },
      // 東・南東：毛利秀元・吉川広家・島津義弘
      { id: 'mori', layer: 'ichi', wing: 'right', men: 5000, taisho: '毛利秀元', flag: 'mori', at: FB.fw(136, 12), hold: true },
      { id: 'kikkawa', layer: 'ni', wing: 'right', men: 3000, taisho: '吉川広家', flag: 'mori', at: FB.fw(158, -36), hold: true },
      { id: 'shimazu', layer: 'sakite', wing: 'right', men: 1000, taisho: '島津義弘', flag: 'shimazu', at: FB.fw(112, 112), hold: true },
    // 本物の陣と同じ日に着く。開戦前から四万を並べない。
    ].map((s) => ({ ...s, arrive: Infinity })) },
  honjinView: { A: false, B: false },   // 本陣は着陣日に本体の camps が作る
};
