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

// 12/31 K1756-112（文句表 13「本丸が落ちた後も二分半『侍大将を討て』が続き間延びした・本丸の後は首を小田原へ送る締めに」・29「終わりに敵が 776 人残ったまま勝利」）：
//   ここで落城を語り終えた後に、頂に残る城兵の段と終の逆寄せが来ていた。段・敵・刻は同じで、語りだけを戦の一番終わり（b_t11_hachioji.js の winCore）へ移す。?k1756ow=0 で前
export const OWARI = !(typeof location !== 'undefined' && /[?&]k1756ow=0(&|$)/.test(location.search));
const K1223W_OFF = typeof location !== 'undefined' && /[?&]k1223t11w=0/.test(location.search);
// 落城の語り（戦の一番終わり）。終わりまでの秒を返す
export function katari(rt) {
  const me = nm(rt);
  rt.banner('八王子城　陥落', '天正十八年六月二十三日　一日で落ちる');
  // 任務が済むと共通の締め（battle.js の goalsDoneTick）が 2.5 秒＋締めの場で、語り始めの約 16 秒後に結果へ進む。その中に収める
  rt.after(2.5, () => rt.say(me, '城の中には、女や子が多うございました', 3.4));
  rt.after(6, () => rt.say('前田の侍', '御主殿の滝に、城の女たちが身を投げたと……川が赤く流れておる', 4));
  rt.after(10.4, () => rt.say('前田利家', '討ち取った首と捕らえた者を、小田原の城の前に並べよ。籠もる者どもの心が折れよう', 4.4));
  return 16;
}
export function step(H) {
  return {
    // 本丸へ寄せて城兵を崩し、落城の余韻を見届けるまで刻限で飛ばさない。
    kind: 'fight', max: 150, limit: Infinity, noHardCap: true, key: 'rakujo', idleAdvance: false,
    start(rt, C) {
      const F = rt.flags, W = rt.world;
      C.at = H.LAST; C.goal = H.LAST; C.groups = [];
      // 12/25 03時 UTC クラウド 八王子の持ち主（act bot --mobile 描かず 0259 一戦目 530秒 ★★×7「自分のすぐそばの敵が6秒以上なにもしない」＝中山の討死の後に残った
      //   中山勘解由の組の侍が、落城の段で本人の脇を持ち場の三十五m 先へ歩くだけ・二戦目は十人が構えたまま命三十八の本人の脇に立った）：
      //   史実も中山の討死で本丸の守りは尽きた。中山の組の残りは崩れて西へ落ち、本人へ刃を向けない（本丸の段の大石の手と同じ扱い・数は減らさず退くだけ）。?k1225t11nk=0 で前
      const NG = F.nakaG;
      if (NG?.count && !NG.routed && !(typeof location !== 'undefined' && /[?&]k1225t11nk=0\b/.test(location.search))) {
        retreat(NG); NG.routed = true; NG.order = 'flee'; NG.noRout = false; NG.focus = null; rt.army.routStep?.(NG, 0);
        NG.dmgMult = 0; NG.dmgMultPlayer = 0;
        for (const u of NG.units) if (u.target === rt.player?.u) { u.target = null; u.aiT = 0; }
      }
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
      // 12/19 20時 クラウド 八王子の持ち主（act bot --mobile 2007＝673秒 落城の段で『最後の城兵』五人に囲まれ、命55 から侍の一太刀二十四と返しで一秒に倒れた）：
      //   段ごとの城兵の本人への倍は一倍に上げてある（11/19）が、最後の城兵は本丸の奥で五人が一度に囲むので、本人に当たる刃だけ七割（組どうしは 0.4 のまま）。?k1219t11u=0 で前
      if (!(typeof location !== 'undefined' && /[?&]k1219t11u=0/.test(location.search))) C.last.dmgMultPlayer = 0.7;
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
      // 本丸の奥へ寄せたことを記録する。残兵を追って四十歩の外へ出ても
      // 戻らせないが、離れた場所で待つだけでは落城にしない。
      if (Math.hypot(P.x - H.LAST.x, P.z - H.LAST.z) < 40) C.near = true;
      const late = C.near && el >= 55;
      // 奥に着いた後は、生き残った城兵を指す。中央だけを指し続けると、
      // 柵際へ離れた城兵を見つけられず、半数を崩す条件で止まり得る。
      C.goal = H.LAST;
      if (C.near && C.quiet == null && left > C.last.units.length * 0.5) {
        let best = Infinity;
        for (const u of C.last.units) {
          if (!u.alive || u.gone || u.dying || u.fleeing || u.evacuatedWound || u.woundOut || u.rearWound || u.downed || u.noTarget) continue;
          const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
          if (d < best) { best = d; C.goal = u.pos; }
        }
      }
      // 奥へ寄せたのに城兵が味方や柵の向こうに留まれば、半数を崩せず終幕が止まる。
      // 長引いた時は城兵を本人へ向ける。深手で退いた時は追わせない。
      const player = rt.player.u;
      const seekPlayer = C.quiet == null && late && left > C.last.units.length * 0.5 &&
        player.alive && player.hp >= player.maxHp * 0.4 && Math.hypot(P.x - H.LAST.x, P.z - H.LAST.z) < 40;
      if (seekPlayer && C.last.focus !== player) C.last.focus = player;
      else if (!seekPlayer && C.last.focus === player) {
        C.last.focus = null;
        // 深手で退いた本人を、各兵が古い狙いのまま追い続けない。
        for (const u of C.last.units) if (u.target === player) { u.target = null; u.aiT = 0; }
      }
      // 12/23 21時 クラウド 八王子の持ち主（act bot --mobile 2125 の三本目 968秒〔失〕『持ち場の務めを果たせず』）：本人は本丸の奥 (-90,-145) へ着いたが、
      //   最後の城兵は四m 先の柵の向こうに留まり（柵が間＝刃も届かず斬り掛かっても来ない）、本人は四十秒立ち尽くして段が時切れで負けた。
      //   奥へ着いた本人と残りの城兵の間が柵で隔たり、本人が刃を振らない秒が二十秒続けば、城兵は柵の奥で降った（崩れた）とする。?k1223t11w=0 で前
      if (C.quiet == null && C.entered && !K1223W_OFF && el >= 30 && player.alive && !player.swing && rt.army.wallBetween) {
        let cut = left > 0;
        for (const u of C.last.units) if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 30 && !rt.army.wallBetween(P, -1, u.pos)) { cut = false; break; }
        C.wallT = cut ? (C.wallT || 0) + el - (C.wallEl ?? el) : 0;
      } else C.wallT = 0;
      C.wallEl = el;
      // 時間だけでは城兵を崩さない。奥へ寄せた後も、守りの半数を倒すまで戦う。
      if (C.quiet == null && (C.entered || late) && (left <= 1 || (el >= 20 && left <= C.last.units.length * 0.5) || (C.wallT || 0) >= 20)) {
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
      if (OWARI) return t > 6;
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
