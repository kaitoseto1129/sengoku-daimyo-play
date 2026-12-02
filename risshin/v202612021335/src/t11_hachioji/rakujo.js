// ======================================================================
// 八王子城の戦い　終幕「落城」（13〜15分）　docs/toyo15_plan_1108.md の 14
// 史実：中山勘解由・大石信濃守らが討死し、城は一日で落ちた。城兵の討死は千余と伝わり、城の女たちは御主殿の滝に身を投げ、
//   城山川は三日赤く流れたと言い伝えられる。寄せ手は討ち取った首と捕らえた妻子を小田原の城の前に晒し、籠もる北条方の心を折った。
// 遊び：本丸に火が回る。最後まで残った城兵が本丸の奥から斬り掛かる。崩れると戦の音が止み、山のあちこちから煙が上がる。
//   爽快な勝鬨ではなく重い余韻：滝の知らせ、利家の言葉、「八王子城　陥落」「氏照の本拠、失われる」。小田原へ知らせを送って終わる。
// 入れ方：b_t11_hachioji.js の depthStart の段の並びの最後（中山勘解由の後）に step(H) を置く。済むと戦の win。
// ======================================================================
import { enemyGroup, nm } from '../bhelp.js';
import { sfx } from '../audio.js';
import { retreat, live } from './retreat.js';

export function step(H) {
  return {
    kind: 'fight', max: 150, key: 'rakujo', idleAdvance: false,
    start(rt, C) {
      const F = rt.flags, W = rt.world;
      C.at = H.LAST; C.goal = H.LAST; C.groups = [];
      rt.obj('dp', '本丸の奥で、最後まで残る城兵を討つ', 'main');
      // 本丸と尾根の曲輪に火が回る（灰の煙。山のあちこちから）
      // 11/19 クラウド持ち主（⑥写真 420秒：本丸の奥の火が柵と木の上に浮いた）：建物の無い土の曲輪では、火を地面の焚き口（柵・小屋の燃え残り）に置く。
      //   御主殿だけは屋形の屋根の高さで燃やす
      for (const [x, z, sz, h] of [[H.HON.x - 8, H.HON.z - 8, 2.6, 0.3], [H.HON.x + 6, H.HON.z - 10, 2.2, 0.3], [H.MATSUKI.x + 6, H.MATSUKI.z - 4, 2, 0.3], [H.TAKA.x + 3, H.TAKA.z - 4, 1.8, 0.3], [H.GOSHU.x - 2, H.GOSHU.z - 8, 2.4, 3]])
        W.addFire(x, z, { size: sz, h, smoke: true, blackSmoke: false });
      rt.say('前田の侍', '本丸に火がかかったぞ！　……まだ奥に残っておる！', 3.2);
      // 最後まで残った城兵：降らずに本丸の奥から斬り掛かる
      C.last = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '最後の城兵', anchor: { x: H.LAST.x - 6, z: H.LAST.z - 4 }, facing: Math.PI * 0.25, width: 4, aggro: 16, morale: 100, noRout: true, order: 'attack', seekRange: 24 },
        H.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 4 }], H.HOJO));
      C.last.dmgMult = 0.4;
      C.groups.push(C.last);
      rt.after(2.6, () => rt.say('北条の侍', '氏照様の城じゃ！　一人でも多く道連れにせよ！', 3.2));
      C.say = 0;
    },
    tick(rt, C, m, ctx, el) {
      // 最後の目標も本人が本丸の奥へ着いてから果たす。味方だけが城兵を崩しても、
      // 本人が離れた所にいるまま落城の余韻と勝利へ進めない。
      const P = rt.player.u.pos;
      if (Math.hypot(P.x - H.LAST.x, P.z - H.LAST.z) < 10) C.entered = true;
      // 奥まで攻めて守兵の大半を崩した後は、柵際に残った二人を延々と追わせない。
      const left = live(C.last);
      // 11/14 クラウド：act bot が本丸の奥の十歩へ着けず、終幕が310秒続いて戦が上限で切れた。四分を過ぎ本人が本丸の四十歩の内なら、着かなくても崩す
      // 11/18 16時 クラウド持ち主：act bot で終幕が百二十五秒（本人が残兵を追って本丸の四十歩の外へ出た）→五十五秒を過ぎれば場所を問わず崩す
      const late = (el >= 25 && Math.hypot(P.x - H.LAST.x, P.z - H.LAST.z) < 40) || el >= 55;   // 11/18 一戦を短く：四分→七十五秒→二十五秒（終幕の台詞三十七秒は残す）
      if (C.quiet == null && (C.entered || late) && (left <= 1 || (el >= 20 && left <= C.last.units.length * 0.5) || late)) {
        C.quiet = el;
        retreat(C.last);
        // 城方は崩れ、戦の音が止む（残りの城兵の組も崩す）
        for (const g of rt.army.groups || []) if (g.team === 1 && g !== rt.flags.yokochi && g.count) retreat(g);
        // 11/28 17:20 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot「真田昌幸の手が落城の後に棒立ち」）：搦手の上杉勢・真田の手は寄せの号令のまま、
        //   崩れて逃げる城兵の脇に立っていた→落城の後は、いる所で槍を揃えて構え（hold）、近くへ来た敵とだけ斬り合う（数・強さは同じ）
        for (const g of [rt.flags.uesugi, rt.flags.sanada]) if (g?.count && !g.routed) { const c = g.center(); g.order = 'hold'; g.path = null; g.roadColumn = false; g.followColumnRoad = false; g.formation = 'yari'; g.onArrive = null; g._t11Stuck = null; g.seekRange = 14; g.stay = true; if (c) g.anchor = { x: c.x, z: c.z }; }
        // 11/28 18:25 UTC クラウド 八王子の持ち主（歴史好き bot ★★ 550秒 続きの段「上杉勢[attack]8・真田昌幸の手[attack]8 が止まったまま」）：構えた後も
        //   共通の頭（ai.js の「敵が来た・隣が斬り合う」）で寄せの号令に戻り、本丸の柵の向こうの物見へ届かず立った→ g.stay で持ち場に残す（十四m 内の敵とは斬り合う）
        sfx('horagai', 0.6);
      }
      if (C.quiet == null) { rt.objProgress('dp', ''); return false; }
      const t = el - C.quiet, me = nm(rt);
      const line = (at, f) => { if (t >= at && C.say < at) { C.say = at; f(); } };
      line(1, () => rt.say('前田の侍', '……城方、崩れた。斬り合いの音が、止んだ', 3.2));
      line(5, () => rt.banner('八王子城　陥落', '天正十八年六月二十三日　一日で落ちる'));
      line(9, () => rt.say(me, '城の中には、女や子が多うございました', 3.4));
      line(13, () => rt.say('前田の侍', '御主殿の滝に、城の女たちが身を投げたと……川が赤く流れておる', 4));
      line(18, () => rt.say('前田利家', '……これが戦よ。忘れるな', 3.6));
      line(22.5, () => rt.banner('氏照の本拠、失われる', '城代の横地監物は西へ落ちのびた'));
      line(27, () => rt.say('前田利家', '討ち取った首と捕らえた者を、小田原の城の前に並べよ。籠もる者どもの心が折れよう', 4.4));
      line(32, () => rt.say(me, '山のあちこちから、まだ煙が上がっておる……', 3));
      return t > 37;
    },
    end(rt) {
      rt.objDone('dp');
    },
  };
}
