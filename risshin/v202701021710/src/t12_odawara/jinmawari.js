// ======================================================================
// 小田原征伐　始めの段「小田原の陣」（0〜3分）　docs/toyo15_plan_1108.md の 15
// 史実：天正十八年四月から、秀吉はおよそ二十一万で小田原城の総構えを囲んだ。東の酒匂川の側は徳川家康の勢、海には長宗我部・九鬼らの船。
//   秀吉は「城は攻めるな、囲みを保て」と、力攻めをせずに城の心を折る策を取った。
// 遊び：六月の初めの昼。井伊の陣から家康の本陣まで、徳川勢の陣の間を歩いて下知を受けに行く。陣の厚み・海の船・遠くの総構えを見せる。
//   本陣に着くと家康の言葉と、殿下の下知（城は攻めるな）。次の段（北条の打って出）へ。
// 入れ方：b_t12_odawara.js の depthStart の段の並びの頭に step(H) を置く（b_depth.js の段の形）。
// ======================================================================
import { nm } from '../bhelp.js';
import { sfx } from '../audio.js';

export function step(H) {
  return {
    kind: 'move', key: 'jinmawari',
    start(rt, C, m, ctx) {
      const F = rt.flags;
      F.day = -1;
      C.at = H.IE_FRONT; C.goal = H.IE_FRONT; C.groups = [];
      rt.banner('小田原の陣', '二十万の軍勢が、城を囲む');
      rt.obj('dp', '井伊の陣から、家康の本陣へ下知を受けに行く', 'main');
      // 先に川の岸の見張りの土手（総構えが一望できる）、それから家康の本陣へ
      C.at = H.LOOKOUT; C.goal = H.LOOKOUT;
      rt.marker('dp', H.LOOKOUT, '見張りの土手', { h: 3 });
      // 本陣へ歩いて近づく場所には板の軍勢を置かず、既存の旗本・陣幕・幟で厚みを見せる。
      C.say = 0;
      // 陣の組は陣に留まる（昼の囲みの最中。篠曲輪の守りへ勝手に寄せない）
      for (const g of ctx.friends(rt)) { g.ai = false; g.order = 'hold'; g.aggro = 4; g.seekRange = 6; g.onArrive = null; }
    },
    tick(rt, C, m, ctx, el) {
      const P = rt.player.u.pos, me = nm(rt);
      // 陣幕や兵に挟まれた時は、本人が選んで今の行き先へ移れる。
      if (C.stuckAt !== C.at) { C.stuckAt = C.at; C.stuckP = null; C.stuckT = el; C.warpAsked = false; }
      const moved = C.stuckP ? Math.hypot(P.x - C.stuckP.x, P.z - C.stuckP.z) : Infinity;
      if (moved > 4) { C.stuckP = { x: P.x, z: P.z }; C.stuckT = el; }
      else if (!C.arrived && !C.warpAsked && el - C.stuckT > 20 && Math.hypot(P.x - C.at.x, P.z - C.at.z) > 20 && H.warp) {
        C.warpAsked = true;
        const dx = P.x - C.at.x, dz = P.z - C.at.z, d = Math.hypot(dx, dz) || 1;
        H.warp(rt, C.at.x + dx / d * 8, C.at.z + dz / d * 8, Math.atan2(-dx, -dz), '行き先へ移る', { must: true });
      }
      // 11/19 cloud-21：中学生 bot で陣回りが 83〜279秒と揺れた（八歩の印に寄り切れず迷う）。一つの印で三十秒たてば二十歩の内で着いた事にする
      if (C.pinAt !== C.at) { C.pinAt = C.at; C.pinT = el; }
      const R = (base) => (el - C.pinT > 30 ? Math.max(base, 20) : base);
      const line = (t, f) => { if (el >= t && C.say < t) { C.say = t; f(); } };
      line(2, () => rt.say('使番', `${me}殿、家康殿の本陣へ参られよ。道すがら、見張りの土手から城を見ておけ`, 3.8));
      // 見張りの土手：総構えの土塁と、その奥の城を一望する
      // 11/28 13:50 UTC クラウド小田原の持ち主：中学生 bot（携帯）23秒「印『見張りの土手』に着いて6秒なにも起きない」＝印の八歩の外で止まった。土手は十一歩の内で着いた事に
      if (!C.looked && (Math.hypot(P.x - H.LOOKOUT.x, P.z - H.LOOKOUT.z) < R(11))) {
        C.looked = el;
        rt.objProgress('dp', '見張りの土手で総構えを確認。井伊の侍の報告を聞く');
        rt.say(me, '町ごと、堀と土塁で囲んである……あれが総構えか', 3.4);
        rt.after(3.8, () => rt.say('井伊の侍', '総構えは二里余り。城の周りは、東は徳川、北は羽柴秀次殿と蒲生殿、西の早川口は宇喜多殿じゃ', 4.4));
        rt.after(8.6, () => rt.say('井伊の侍', '海には長宗我部と九鬼の船。……二十万が、この一つの城を囲んでおる', 4));
        // 11/17 K355（センゴク権兵衛20巻）：小田原は戦わない戦。囲みの外では百姓が田植えをし、陣には市が立った
        //   11/18 k365-cloud-41：本人の13秒の台詞と0.4秒で重なって消えていた→17.2秒へ
        rt.after(17.2, () => rt.say('井伊の侍', '見よ、陣の外れの田で百姓が苗を植えておる。囲みが長うて、陣には市まで立った', 3.8));
        rt.after(13, () => rt.say(me, '城も大きいが……囲む方が、もっと大きい。殿下は日本中を連れて来られた', 3.6));
        // 11/18 クラウド K315：土手で話を聞く十六秒、任務は「本陣へ行く」なのに▼も地図の印も消えていた。話の間も次の行き先を先に示す
        C.at = H.IE_WAY; C.goal = H.IE_WAY; rt.unmark('dp'); rt.marker('dp', H.IE_WAY, '本陣への道', { h: 3 });
        rt.after(16, () => rt.objProgress('dp', '家康の本陣へ下知を受けに行く'));
      }
      // 康頼の陣の陣幕を回り込んでから本陣の前へ（bot が陣幕に突っかからない）
      if (C.looked && el - C.looked > 16 && C.at === H.IE_WAY && Math.hypot(P.x - H.IE_WAY.x, P.z - H.IE_WAY.z) < R(8)) {
        C.at = H.IE_FRONT; C.goal = H.IE_FRONT;
        rt.unmark('dp'); rt.marker('dp', H.IE_FRONT, '家康の本陣', { h: 3 });
      }
      if (!C.arrived && C.looked && el - C.looked > 16 && Math.hypot(P.x - H.IE_FRONT.x, P.z - H.IE_FRONT.z) < R(14)) {
        C.arrived = el;
        rt.obj('dp', '家康の本陣で、城を囲む下知を聞く', 'main', true);
        sfx('taiko', 0.5);
        rt.say('徳川家康', 'よう来た。殿下は石垣山の向こうの早雲寺におられる。下知は一つじゃ', 3.8);
        rt.after(4.2, () => rt.say('徳川家康', '城は攻めるな。囲みを保て。城の者が自ら折れるまで待つ', 3.8));
        rt.after(8.4, () => rt.say('使番', '関東の北条の城は、一つずつ落ちております。山中は半日、鉢形・八王子へも勢が向かいました', 4.2));
        rt.after(12.8, () => rt.say('徳川家康', '……六年前は、わしも殿下と小牧で睨み合うた。それが今は、この囲みの一手よ', 4));
        // 本から足した（sengoku_gonbee_20：秀吉は京から淀殿や大名の妻を呼び、陣で遊興して囲みの長さを城へ見せつけた）
        //   11/18 k365-cloud-41：土手の上で言わせると本陣に着いた家康の声と重なった（描かずの通し 36秒と37秒）→家康の締めに
        rt.after(17.2, () => rt.say('徳川家康', '殿下は京から淀の御方まで呼ばれた。城の者には、この囲みが祭に見えておろう', 4));
      }
      // 下知を聞く間も今の話を示す。本陣で聞き終えるまで済ませない。
      if (C.arrived) {
        const heard = Math.min(4, Math.floor((el - C.arrived) / 4.2) + 1);
        if (C.heard !== heard) { C.heard = heard; rt.objProgress('dp', `家康の本陣で下知を聞く ${heard}／4`); }
        return (Math.hypot(P.x - H.IE_FRONT.x, P.z - H.IE_FRONT.z) < R(14) || el - C.arrived > 40) && el - C.arrived > 25;   // 聞き終えて本陣から離れても十五秒で次へ
      }
      return false;
    },
    end(rt) {
      H.shinoArm(rt, true);   // 11/10：次の段（総構えの堀へ寄せる）から篠曲輪と土塁の鉄砲が撃つ
      rt.unmark('dp');
      rt.objDone('dp');
    },
  };
}
