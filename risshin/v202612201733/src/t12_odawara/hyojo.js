// ======================================================================
// 小田原征伐　「北条が揺れる」の段（12:00〜13:30）　docs/odawara_spec_1109.md
// 史実：城の中では籠城を続ける・打って出る・和を結ぶで評定が割れた（後に「小田原評定」と言われる）。支城は落ち、援けは来ない。
//   氏規（韮山を開き家康と旧知）や官兵衛・滝川雄利らの説きで、氏直は和睦（降る）を考え始める。
// 遊び：主人公はその場にいない。井伊の陣から城内の評定の声を聞く短い敵方の場面。漫画のように誇張しない。
//   北条は弱いのでなく、選ぶ道が無くなったと伝える。済むと七月の初め（官兵衛の段）へ。
// 入れ方：b_t12_odawara.js の段の並び（城が現れる段の後・七月の官兵衛の段の前）に step(H) を置く。
// ======================================================================
import { sfx } from '../audio.js';

export function step(H) {
  return {
    kind: 'rest', key: 'hyojo', max: 30,
    start(rt, C) {
      C.groups = []; C.goal = H.II_JIN; C.at = H.II_JIN; C.say = 0;
      rt.unmark('dp');
      rt.obj('dp', '井伊の陣で、北条の評定が和睦へ向かう成り行きを聞く', 'main');
      // 城内の評定を聞く間も、次に使いと合流する陣の印を保つ。
      rt.marker('dp', () => C.goal, '井伊の陣', { h: 3 });
      // 通し確認で暗幕が目標と台詞まで覆った。評定の声を聞く間も
      // 戦場・行き先・台詞を見せ、主人公は陣の中で動けるままにする。
      sfx('taiko', 0.3);
      rt.banner('小田原城の中', '評定');
    },
    tick(rt, C, m, ctx, el) {
      // 追っ手を木戸の内まで追った時も、塀を避けて陣へ戻れるようにする。
      if (C.arrived == null && rt.t >= (C.wayT ?? 0)) {
        C.wayT = rt.t + 0.5;
        const p = rt.player.u.pos;
        C.goal = H.wayTo ? H.wayTo(rt, p, H.II_JIN) : H.II_JIN;
      }
      if (C.arrived == null && Math.hypot(rt.player.u.pos.x - H.II_JIN.x, rt.player.u.pos.z - H.II_JIN.z) < 12) {
        C.arrived = el;
        rt.objProgress('dp', '井伊の陣に到着。北条氏直が和睦を決める評定を聞く');
      }
      if (C.arrived == null) return false;
      const heard = el - C.arrived;
      const line = (t, who, text, d = 3.6) => { if (heard >= t && C.say < t) { C.say = t; rt.say(who, text, d); } };
      line(1.5, '北条氏照', '兵はまだ五万。総構えは一度も破られておらぬ。打って出るべし', 3.8);
      line(5.6, '北条氏政', '謙信も信玄も、この城は落とせなんだ。籠もれば、いずれ上方の兵は退く', 3.8);
      // 六月十六日に内通が露見した憲秀は、城が現れた後の評定では発言させない。
      line(9.8, '北条の重臣', '……忍城を除き、支城は落ちました。援けは、どこからも来ませぬ', 3.6);
      line(13.8, '北条氏規', '殿下は徳川殿も伊達も、海も味方にした。外は全部、敵でござる', 3.8);
      line(18, '北条氏直', '戦えぬのではない。……戦うて守れる者が、もう無いのだ', 3.8);
      line(22.2, '北条氏直', '城の者と領民を守る道を探る。黒田殿の話を聞こう', 3.6);
      if (C.say >= 22.2 && !C.dn) { C.dn = true; rt.flags.keisen = Math.max(0, (rt.flags.keisen ?? 100) - 20); }
      return heard > 26.5;
    },
    end(rt) {
      rt.objDone('dp');
    },
  };
}
