// ======================================================================
// 小田原征伐　「北条が揺れる」の段（12:00〜13:30）　docs/odawara_spec_1109.md
// 史実：城の中では籠城を続ける・打って出る・和を結ぶで評定が割れた（後に「小田原評定」と言われる）。支城は落ち、援けは来ない。
//   氏規（韮山を開き家康と旧知）や官兵衛・滝川雄利らの説きで、氏直は和睦（降る）を考え始める。
// 遊び：主人公はその場にいない。井伊の陣から城内の評定の声を聞く短い敵方の場面。漫画のように誇張しない。
//   北条は弱いのでなく、選ぶ道が無くなったと伝える。済むと七月の初め（官兵衛の段）へ。
// 入れ方：b_t12_odawara.js の段の並び（城が現れる段の後・七月の官兵衛の段の前）に step(H) を置く。
// ======================================================================
import { sfx } from '../audio.js';
// 12/25 クラウド小田原の一時間の持ち主（K582）：act bot 1135 の 632秒、印「井伊の陣」に着いて六秒なにも起きない＝印の足元（経由の点 ENVOY の一つ目・陣から十一・七m）と
//   着いたと数える輪（十二m）がほぼ同じ幅で、陣幕の脇に立つと輪の外に残った。輪を十六m に広げる（?k1225h16=0 で前）。
const HS_OFF = typeof location !== 'undefined' && /[?&]k1225hs=0(&|$)/.test(location.search);
const K1756B = typeof location === 'undefined' || !/[?&]k1756b=0(&|$)/.test(location.search);
const HP_OFF = typeof location !== 'undefined' && /[?&]k1225hp=0(&|$)/.test(location.search);
const H1225_OFF = typeof location !== 'undefined' && /[?&]k1225h16=0(&|$)/.test(location.search);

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
    tick(rt, C, m, ctx, el, dt = 1 / 30) {
      // 追っ手を木戸の内まで追った時も、塀を避けて陣へ戻れるようにする。
      if (C.arrived == null && rt.t >= (C.wayT ?? 0)) {
        C.wayT = rt.t + 0.5;
        const p = rt.player.u.pos;
        C.goal = H.wayTo ? H.wayTo(rt, p, H.II_JIN) : H.II_JIN;
      }
      // 12/25 16:55 UTC クラウド小田原の一時間の持ち主（K582）：輪を十六m にした後も act bot 1644 の一戦目 624秒に印「井伊の陣」に着いて六秒なにも起きない（段に入って十二秒）。
      //   印は経由の点（wayTo）を指し、本人がその点の上に立っても陣は壁越しのまま同じ点を指し続けた。印の十m 内に半秒いれば着いた事にする（1654 で五m・二秒でもまだ出た）（評定は城の中の声を聞く場面で、陣の幕の内に入る要は無い）。?k1225hs=0 で前
      // 12/25 22:20 UTC クラウド小田原の一時間の持ち主（K582）：act bot 2207 の 608〜660秒、本人が篠曲輪の木戸の内 (117〜118,-62〜-65) で五十秒動けず（印は木戸を抜けた外 (128,-64)・十〜十一m）。
      //   木戸の口に逃げ戻る北条の兵と味方が詰まり、十m の輪に入れなかった。評定は城の中の声を聞く場面なので、木戸の口（印から十二m）に着けば聞き始める（?k1225hp=0 で前）
      const pu = rt.player.u.pos, onPin = !HS_OFF && C.goal && Math.hypot(pu.x - C.goal.x, pu.z - C.goal.z) < (HP_OFF ? 10 : 12);
      C.pinT = onPin ? (C.pinT || 0) + dt : 0;
      // 12/29 K1756-113：追っ手を追って木戸の内へ入った本人が陣へ戻れず、三百三十七秒 評定が始まらずに終わらなかった（act bot 一本）。
      //   六十秒の間に自分で八 m は歩いたのに着けない時は、その場で聞き始める（立ったままの本人は前の通り待つ）。?k1756b=0 で前
      if (C.arrived == null && K1756B) {
        if (C.lx != null) C.walk = (C.walk || 0) + Math.min(1, Math.hypot(pu.x - C.lx, pu.z - C.lz));
        C.lx = pu.x; C.lz = pu.z;
      }
      const lost = K1756B && el > 60 && (C.walk || 0) > 8;
      if (C.arrived == null && (Math.hypot(pu.x - H.II_JIN.x, pu.z - H.II_JIN.z) < (H1225_OFF ? 12 : 16) || C.pinT > 0.5 || lost)) {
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
