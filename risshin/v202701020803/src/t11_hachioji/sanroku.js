// ======================================================================
// 八王子城の戦い　始めの段「山麓」（0〜3分）　docs/toyo15_plan_1108.md の 14
// 史実：六月二十三日の丑の刻、前田利家・利長の勢は濃い霧の中を城山川の谷から大手へ、上杉景勝の勢（藤田信吉）は北の搦手へ回った。
//   城主の北条氏照は小田原に籠もり、城には城代の横地監物ら家臣と、領内から集めた女や子が残っていた。
//   同じ頃、忍城は石田三成の水攻めの最中、韮山城はなお抵抗し、小田原は秀吉の大軍に囲まれていた。
// 遊び：霧の谷を前田勢の列と進む。谷の脇の杉の中から北条の物見の伏兵が斬り掛かる。搦手の方から上杉勢の鬨の声。
//   使番が別の戦場の様子を伝え、山下曲輪の木戸の前に着くと次の段（山下曲輪）へ。
// 入れ方：b_t11_hachioji.js の depthStart の段の並びの頭に step(H) を置く（b_depth.js の段の形：start・tick・end）。
// ======================================================================
import { enemyGroup, nm } from '../bhelp.js';
import { sfx } from '../audio.js';
import { retreat, live } from './retreat.js';

export function step(H) {
  return {
    kind: 'fight', max: 170, key: 'sanroku',
    start(rt, C, m, ctx) {
      const F = rt.flags;
      C.at = H.GATE_FRONT; C.goal = H.GATE_FRONT; C.groups = [];
      rt.banner('城山川の谷', '霧の中を、大手の木戸へ');
      rt.obj('dp', '霧の谷を進み、大手の木戸へ', 'main');
      // 11/21 クラウド 八王子の持ち主（K582 の携帯の見なし・中学生 bot 90秒「印も無い・近くに敵もいない」まま三十秒）：この段だけ行き先のピンが無かった→大手の木戸にピン
      rt.marker('dp', H.GATE_FRONT, '大手の木戸', { h: 3 });
      // 前田の組は谷の道を列で進む（主人公の前後）
      C.march = () => ctx.friends(rt).forEach((g, k) => H.marchTo(rt, g, { x: H.GATE_FRONT.x + 10, z: H.GATE_FRONT.z }, k));
      C.march();
      // 11/28 16:20 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot ★★ 50秒「前田の二の手[attack] 8人が止まったまま」）：木戸の前に着いた組は
      //   寄せの号令 attack のまま、塀の内の木戸の鉄砲へ届かず棒立ちだった→木戸の前では槍を揃えて構えて待ち（hold）、近くへ来た敵とだけ斬り合う。山下曲輪の段で元の寄せに戻る
      C.gateHold = () => ctx.friends(rt).forEach((g) => { const a = g?.onArrive; if (a) g.onArrive = (q) => { a(q); q.order = 'hold'; q.seekRange = 14; }; });
      C.gateHold();
      C.friends = () => ctx.friends(rt);
      // 霧の夜討ち：城方に寄せ口を知らせる篝火は焚かない。
      C.say = 0;
      // 12/31 21 UTC クラウドせ（K1756-112 文句2「札は霧の谷なのに谷の草地が遠くまで見通せる」）：def.mist の朝靄は六十秒で晴れ、しかも mistFar 95m へ寄せるので
      //   夜の見通し 72m より遠くまで見えていた→川中島と同じ口（world.marchMistT）で、この段の間だけ霧の端を def.marchMistFar（28m）へ寄せて保ち、
      //   「霧が薄れた」の台詞か段の終わりで二十五秒かけて晴らす（霧の数字だけ・描く物と兵は同じ・?k1231kiri=0 で前）
      C.kiriOn = !(typeof location !== 'undefined' && /[?&]k1231kiri=0/.test(location.search)) && rt.world;
      if (C.kiriOn) { rt.world.marchMistAt = rt.world.time; rt.world.marchMistT = 1e5; }
      C.kiriClear = () => { if (C.kiriOn && !C.kiriDone) { C.kiriDone = true; rt.world.marchMistAt = rt.world.time; rt.world.marchMistT = 25; } };
      F.sanroku = C;
    },
    tick(rt, C, m, ctx, el) {
      const F = rt.flags, P = rt.player.u.pos;
      // 台詞と知らせ：搦手の上杉の鬨・別の戦場（同じ朝、関東のあちこちで何万もの兵が戦っている）
      const line = (t, f) => { if (el >= t && C.say < t) { C.say = t; f(); } };
      line(0.3, () => rt.say('前田の侍', '前の兵の背も見えぬ。旗を見失うな、声を掛け合え', 3.4));
      line(9, () => { rt.army.play('toki', H.KARAMETE, 1.6); rt.say(nm(rt), '北の山の陰から鬨の声……', 2.8); });
      line(22, () => rt.say('前田利長', '上杉殿じゃ。搦手の水の手へ回られた。大手と搦手、二つの口から同時に攻める', 3.8));
      // 伏兵：谷の北の杉の中から、北条の物見が斬り掛かる
      // 12/12 22:00 UTC クラウド 八王子の持ち主（天王寺の関所：段0 の始めの十四秒、本人の百m 内の敵0・斬り合い0＝『少ない』の半ば）：
      //   伏兵は十四→六秒で斬り掛かる（本人が伏せ場から遠ければ道の先の脇に湧く 19:15 の直しがあるので、早めても百m の外に湧かない）。?k1212amb6=0 で前
      // 12/19 12:30 UTC 同じ持ち主（関所の秒ごとの記録 _t11_gatesec：段0 の始めの六秒 百m 内の敵0＝『少ない』の残りの半ば）：伏兵は六→二秒で斬り掛かる（湧き所は同じ・?k1219t11n=0 で六秒）
      const ambT = (typeof location !== 'undefined' && /[?&]k1212amb6=0/.test(location.search)) ? 14 : (typeof location !== 'undefined' && /[?&]k1219t11n=0/.test(location.search)) ? 6 : 2;
      // 12/19 クラウド 八王子の持ち主（天王寺の関所 ✕ 点0・段0 の敵 百m 内7・斬り合い0）：12/14〜16 の共通の spawn_hide（戦の途中に組んだ備は端の群れ・城の奥から歩かせる）が、
      //   杉に伏せた谷の伏兵を城の奥 (148,132) へ、柵の外の守りを西の端 (-255,-195) へ移し、伏兵は本人へ届かず、守りは段の間に着かなかった。
      //   伏兵・斜面の柵に伏せる守りは筋の伏兵（kaito の決まりの外す物）なので、伏せた姿（ambush・屈み）で湧かせ、半秒で立ち上がって掛かる。?k1219t11=0 で前
      const FUSE = !(typeof location !== 'undefined' && /[?&]k1219t11=0/.test(location.search));
      // 12/19 07:30 UTC クラウド 八王子の持ち主（天王寺の関所 段0 斬り合い0・少77%：探りで伏兵十四人が味方百五十人に十五m 内で囲まれ四秒で尽きた）：
      //   霧の谷の伏兵・柵の守り・木戸の新手は前田の列の刃に三倍→六倍の堅さ（本人への刃・本人からの刃は同じ）。?k1219t11b=0 で前
      const FUSE2 = FUSE && !(typeof location !== 'undefined' && /[?&]k1219t11b=0/.test(location.search));
      const DEFN = FUSE2 ? 6 : 3;
      const spring = (g) => { if (FUSE && g) rt.after(0.5, () => { g.ambush = false; for (const u of g.units) u._crouch = false; }); };
      if (!C.ambush && el > ambT) {   // 11/18 一戦を4〜7分に：伏兵を早めに（前は26秒）
        // 12/12 19:15 UTC クラウド 八王子の持ち主（天王寺の関所 ✕ 点55・段0 の斬り合い0）：本人が杉の伏せ場から四十m より遠ければ、
        //   本人から木戸へ向かう道の十八m 先の北の脇の杉から斬り掛かる（柵の外の守りと同じ置き方）。人数・強さは同じ。?k1212amb=0 で前
        let AP = { x: H.AMBUSH.x, z: H.AMBUSH.z };
        if (Math.hypot(P.x - AP.x, P.z - AP.z) > 40 && !(typeof location !== 'undefined' && /[?&]k1212amb=0/.test(location.search))) {
          const gx = H.GATE_FRONT.x - P.x, gz = H.GATE_FRONT.z - P.z, gl = Math.hypot(gx, gz) || 1, ga = Math.min(18, Math.max(8, gl - 6));
          AP = { x: P.x + gx / gl * ga + gz / gl * 8, z: P.z + gz / gl * ga - gx / gl * 8 };
        }
        C.ambushAt = AP;
        // 12/12 23:50 UTC クラウド 八王子の持ち主（22:12 の行：伏兵が四十m 先に湧き二十秒立ったまま）：元＝共通の guardSpawn が「見える所」として
        //   出所を二十m 奥 (227,32) へずらし、組の考えが動き出すまで八秒その場に立っていた→伏兵は杉の伏せ場に湧くのが筋なので noGuard（四秒で本人へ掛かる）。?k1212ambg=0 で前
        C.ambush = enemyGroup(rt, { ambush: FUSE, fixed: true, faction: 'hojo', name: '谷の伏兵', anchor: AP, facing: Math.PI, width: 5, noGuard: !(typeof location !== 'undefined' && /[?&]k1212ambg=0/.test(location.search)), aggro: 14, morale: 90, noRout: true, order: 'attack', seekRange: 30 },
          H.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 4 }], H.HOJO));   // 23:55 携帯は八割（scaleTight）で十四人＝関所の『少ない』の十五人に届かず→足軽 十四→十八・鉄砲 三→四（携帯で十八）   // 12/12 クラウド 八王子の持ち主：ちょびちょびの六人→まとまった十三人（関所 段0 の敵の少なさ）。20:40 十三→十八（関所の『少ない』は百m 内に十五人未満＝十三人では伏兵の間ずっと少ないに数えた）
        spring(C.ambush);
        C.ambush.dmgMult = 0.4;
        // 12/12 08:50 UTC クラウド 八王子の持ち主（関所 段0 の七十秒、本人の百m 内の敵の中央2＝伏兵・柵の守りが前田の大軍に十秒で討たれる）：
        //   夜の霧で敵味方の見分けがつかず、名の無い兵どうしの刃は浅い（本人の刃は今のまま）。設楽原の defMultNpc と同じ型
        C.ambush.defMultNpc = DEFN;
        C.groups.push(C.ambush);
        // 23:58 本人が谷で立ち止まると、伏兵が二十一m 先で二十秒だれとも斬り合わず退いた（伏兵の考えは十四m 内の敵しか見ない）→湧いて四秒、まだ斬り合っていなければ本人へ組ごと掛かる
        { const A = C.ambush; rt.after(4, () => { if (A.count && !A.routed && A.order === 'attack' && !A.units.some((u) => u.alive && u.target && u.target.alive) && rt.player?.u?.alive) A.focus = rt.player.u; }); }
        C.n0 = C.ambush.units.length;
        rt.army.play('eshout', AP, 1.4);
        sfx('gun', 0.8);
        rt.say('前田の侍', '杉の中から伏兵じゃ！　列を切らすな、迎え撃て！', 3.2);
        // 11/28 16:40 UTC クラウド 八王子の持ち主（歴史好き bot ★★ 35・40秒「前田の二の手[path] 5〜8人が止まったまま」）：伏兵の三十五m 内で縦列のまま詰まって立っていた
        //   →伏兵に近い組は列を解いて槍を揃え、伏兵へ向き直って迎え撃つ。伏兵が退いたら、また列で木戸へ（数・強さは同じ）
        for (const g of C.friends()) {
          if (!g?.count || g.routed) continue;
          const c = g.center(); if (!c || Math.hypot(c.x - AP.x, c.z - AP.z) > 45) continue;
          g.order = 'attack'; g.path = null; g.roadColumn = false; g.followColumnRoad = false; g.formation = 'yari'; g.anchor = { x: c.x, z: c.z }; g.seekRange = 30; g._t11Ambush = true; g._t11JamHold = 0;
        }
      }
      // 12/19 09 UTC クラウド 八王子の持ち主（関所 段0 少59%・描かずの探り：伏兵十八→三人の後も逃げる三人が残る間、柵の守りが出ず、柵の守りも四人を割るまで木戸の新手が出ず、
      //   本人の百m 内の敵が一組ずつ（十五人を割る）だった）：伏兵が六人を割れば柵の守り、柵の守りが八人を割れば木戸の新手を出して、二組を重ねる（数・強さは同じ）。?k1219t11g=0 で前
      const OVL = FUSE && !(typeof location !== 'undefined' && /[?&]k1219t11g=0/.test(location.search));
      if (C.ambush && !C.ambushDone && (live(C.ambush) <= (OVL ? 6 : 2) || el - ambT > 20)) {
        C.ambushDone = el;
        retreat(C.ambush);
        if (C.friends().some((g) => g?._t11Ambush)) { C.friends().forEach((g) => { if (g) g._t11Ambush = false; }); C.march(); C.gateHold(); }
        // 12/12 04:40 UTC クラウド 八王子の持ち主（天王寺の関所 ✕ 点55・段0 の六十八秒、本人の百m 内の敵0＝伏兵の後、霧の谷を独り歩く）：
        //   伏兵が退くと、木戸の外の柵の守り（近藤出羽守の組の外の備）が谷の道の先の斜面から列へ打ち掛かる。始めから木戸の前に置くと先手の大道寺勢に二秒で討たれ、本人の前に残らなかった
        //   置き場は本人から木戸へ向かう道の二十五m 先の北の脇（決めた所に置くと、本人が谷の途中にいる間に先手の大軍に討たれ、本人の七十m の霧の内に入らなかった）
        const gx = H.GATE_FRONT.x - P.x, gz = H.GATE_FRONT.z - P.z, gl = Math.hypot(gx, gz) || 1, ga = Math.min(25, Math.max(8, gl - 6));
        const OP = { x: P.x + gx / gl * ga + gz / gl * 7, z: P.z + gz / gl * ga - gx / gl * 7 };
        C.outpost = enemyGroup(rt, { ambush: FUSE, fixed: true, faction: 'hojo', name: '柵の外の守り', anchor: OP, facing: Math.atan2(-gx, -gz), width: 6, noGuard: !(typeof location !== 'undefined' && /[?&]k1212ambg=0/.test(location.search)), aggro: 20, morale: 90, noRout: true, order: 'attack', seekRange: 34 },
          H.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 16 }, { type: 'gun', n: 2 }, { type: 'bow', n: 2 }], H.HOJO));   // 20:40 十五→十八（伏兵と同じ訳）。23:55 携帯は名の無い兵が八割（scaleTight）で十五人＝『少ない』の際→足軽 十三→十六（携帯で十八）・伏兵と同じく noGuard
        spring(C.outpost); C.outpost.dmgMult = 0.35; C.outpost.defMultNpc = DEFN;
        C.groups.push(C.outpost);
        rt.army.play('eshout', OP, 1.3);
        rt.say('前田の侍', '伏兵が退いた！　前の斜面から柵の守りが降りて来るぞ', 3);
        rt.after(3.6, () => rt.say('使番', '小田原より！　忍城は石田殿が水攻めの最中、韮山はなお抵抗。小田原は殿下の大軍が囲んでおる', 4));
        rt.after(8.2, () => rt.say('前田利家', 'この城が落ちれば、小田原に籠もる者の心が折れる。今日のうちに落とせ', 3.8));
        rt.after(12.4, () => rt.say('前田の侍', '先手の大道寺勢が木戸へ寄せたぞ！　上から石が落ちてくる', 3.4));
      }
      // 12/12 クラウド 八王子の持ち主（関所：柵の外の守り十五人が先手の大軍に十秒で討たれ、木戸までの四十秒また敵0）：守りが四人を割ったら、木戸から新手が一度だけ打って出る（同じ十五人）
      if (C.outpost && !C.outpost2 && live(C.outpost) <= (OVL ? 8 : 4)) {
        const gx = H.GATE_FRONT.x - P.x, gz = H.GATE_FRONT.z - P.z, gl = Math.hypot(gx, gz) || 1, ga = Math.min(22, Math.max(8, gl - 4));
        const OP = { x: P.x + gx / gl * ga - gz / gl * 5, z: P.z + gz / gl * ga + gx / gl * 5 };
        C.outpost2 = enemyGroup(rt, { ambush: FUSE, fixed: true, faction: 'hojo', name: '木戸の新手', anchor: OP, facing: Math.atan2(-gx, -gz), width: 6, noGuard: FUSE2, aggro: 20, morale: 90, noRout: true, order: 'attack', seekRange: 34 },
          H.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 11 }, { type: 'gun', n: 3 }], H.HOJO));
        spring(C.outpost2); C.outpost2.dmgMult = 0.35; C.outpost2.defMultNpc = DEFN;
        C.groups.push(C.outpost2);
        rt.army.play('eshout', OP, 1.3);
        rt.say('前田の侍', '木戸が開いた！　新手が打って出たぞ、槍を揃えよ', 3);
      }
      // 12/19 クラウド 八王子の持ち主（関所 段0：木戸の新手が崩れた後、本人が木戸まで歩く四十秒 百m 内の敵2）：木戸の新手が三人を割り、本人がまだ木戸の三十五m より遠ければ、
      //   大手の木戸の守りがもう一度だけ押し出す（共通の spawn_hide で山下曲輪の奥＝本人の先の大手の道から歩いて来る・波で待たせない）。?k1219t11=0 で前
      // 07:20 同じ持ち主（関所 段0 ✕ 点24・敵 中央2：守りも十秒ほどで前田の大軍に討たれ、本人が木戸まで歩く五十秒また敵が三人ほど）：
      //   守りが三人を割り、本人がまだ木戸の三十五m より遠ければ、木戸の口から次の守りが押し出す（一組十六人・三組まで・一組ごとの数・強さは同じ）
      // 12/19 12:30 UTC 同じ持ち主（関所 T=210 ✕ 点57・段0 少55%：守りの一組が三人を割るまで次が出ず、本人の百m 内が一組ずつ十五人を割った）：
      //   前の組が八人を割れば次の守りが押し出し、二組を重ねて大手の口の守りがまとまって押し寄せる（一組の数・強さは同じ・五組まで）。?k1219t11m=0 で前
      const OVL3 = !(typeof location !== 'undefined' && /[?&]k1219t11m=0/.test(location.search));
      const prevO = C.outpost3 || C.outpost2, O3N = (C.o3n || 0);
      // 12/23 06時 UTC クラウド 八王子の持ち主（関所 T=210 ✕ 点37・段0 少97%：秒ごとの記録 _t11_gatesec2 で、守りが尽きた 29〜58秒、本人が木戸の二十〜三十m 手前に立つ間
      //   百m 内の敵0 が三十秒＝本人が木戸の三十五m 内に入ると次の守りが出ず、五組は前田の大軍に二十秒で尽きた）：木戸の十二m 外なら、組の数で止めず
      //   六秒に一組まで押し出しを続ける（本人が木戸へ着けば段が替わって止む。一組の数・強さは同じ）。?k1223t11w=0 で前
      const W23 = OVL3 && !(typeof location !== 'undefined' && /[?&]k1223t11w=0/.test(location.search));
      if (FUSE && C.outpost2 && (W23 ? el - (C.o3t ?? -99) >= 6 : O3N < (OVL3 ? 5 : 3)) && prevO && live(prevO) <= (OVL3 ? 8 : 3) && Math.hypot(P.x - H.GATE_FRONT.x, P.z - H.GATE_FRONT.z) > (W23 ? 12 : 35)) {
        C.o3n = O3N + 1; C.o3t = el;
        if (C.outpost3 && !OVL3) retreat(C.outpost3);
        if (OVL3 && C.outpost3o) retreat(C.outpost3o);
        C.outpost3o = C.outpost3;
        const gx = H.GATE_FRONT.x - P.x, gz = H.GATE_FRONT.z - P.z, gl = Math.hypot(gx, gz) || 1;
        // 06:55 同じ持ち主：共通の spawn_hide が守りを九十七m 先の群れへ移し、三十五秒歩いて寄る間 百m 内の斬り合い0→木戸の口（霧の奥・本人の三十五m 外）に
        //   伏せた姿（ambush）で湧かせ、半秒で立ち上がって本人へ駆ける（木戸から打って出る筋。数・強さは同じ）
        const OA = Math.max(4, gl - 3);
        const OP = { x: P.x + gx / gl * OA, z: P.z + gz / gl * OA };
        C.outpost3 = enemyGroup(rt, { ambush: true, faction: 'hojo', name: '大手の木戸の守り', anchor: OP, facing: Math.atan2(-gx, -gz), width: 6, aggro: 20, morale: 90, noRout: true, order: 'attack', seekRange: 34 },
          H.dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 12 }, { type: 'gun', n: 2 }], H.HOJO));
        C.outpost3.k781solo = true; C.outpost3.dmgMult = 0.35; C.outpost3.defMultNpc = DEFN;   // 07:20 別の回：堅さ三→六（?k1219t11b=0 で前）
        // 12/19 06:50 UTC 同じ持ち主（描かずの探り _t11_ambst2：守りは共通の spawn_hide で九十七m 先に湧き、歩いて三十五秒かけて寄り、その間 百m 内の斬り合い0）：
        //   湧いた守りは本人を狙い、駆けて寄る（数・強さは同じ・?k1219t11=0 で前＝この組ごと出ない）
        spring(C.outpost3);
        { const G3 = C.outpost3; G3.speed = Math.max(G3.speed || 0, 4.6); rt.after(0.6, () => { if (G3.count && !G3.routed && rt.player?.u?.alive) { G3.focus = rt.player.u; G3.seekRange = 60; } }); }
        C.groups.push(C.outpost3);
        if (C.o3n === 1) rt.after(2, () => rt.say('前田の侍', '木戸の守りがまた押し出して来たぞ！', 3));
        else rt.army.play('eshout', OP, 1.2);
      }
      // 11/28 17:35 UTC クラウド 八王子の持ち主（歴史好き bot ★★ 50秒「前田の二の手[path]5 が止まったまま」・3戦に1回）：伏兵の四十五m の外にいた組は
      //   縦列のまま前の組の背に詰まり、退く伏兵の脇で立っていた→縦列で六秒一m も進めず、三十m 内に敵がいれば、列を解いてその場で槍を揃えて構える（hold）。
      //   本人が木戸へ着いて次の段に入れば、今まで通り道を歩かせ直す（数・強さは同じ）
      if (el >= (C.jamCheckAt || 0)) {
      C.jamCheckAt = el + 0.5;
      // 12/13 00:40 UTC クラウド 八王子の持ち主（act bot --mobile 描かずの位置の記録：伏兵の後 (204,62) で本人の二・二m 内に味方が十七〜二十一人、四十秒ほぼ歩けず。
      //   2026-12-13-0017 の二本目は霧の谷の段が三百十七秒）：列を解いて構えた組（伏兵の脇・詰まり）が、敵がいなくなっても狭い谷の道に立ったままで本人の道を塞いだ
      //   →構えた組は、組の誰の三十m 内にも敵が五秒いなければ、また列で木戸へ歩かせる（数・強さは同じ）。?k1213jam=0 で前
      const jamOn = !(typeof location !== 'undefined' && /[?&]k1213jam=0/.test(location.search));
      // 12/19 クラウド 八王子の持ち主（描かずの探り：伏兵の後 51秒、本人の三m 内に味方三十九人・六m 内に八十一人で二十秒動けず）：崩れて逃げる伏兵の残り二人が三十m 内に
      //   留まり、構えた組が「敵がいる」と見て列へ戻らなかった→逃げる・退く敵は数えない。?k1219t11=0 で前
      const OLDJ = typeof location !== 'undefined' && /[?&]k1219t11=0/.test(location.search);
      const foe30 = (u) => { const e = rt.army.nearestEnemy(u, 30); return !!e && (OLDJ || !(e.fleeing || e.woundOut || e.downed || e.rearWound || e.evacuatedWound || e.noTarget || e.group?.routed || e.group?.order === 'retreat' || e.group?.order === 'flee')); };
      C.friends().forEach((g, k) => {
        if (!jamOn || !g?.count || g.routed || !g._t11JamHold || g.order !== 'hold') return;
        if (g.units.some((u) => u.alive && foe30(u))) { g._t11JamHold = el; return; }
        if (el - g._t11JamHold < 5) return;
        g._t11JamHold = 0; g._t11Ambush = false;
        H.marchTo(rt, g, { x: H.GATE_FRONT.x + 10, z: H.GATE_FRONT.z }, k);
        const a = g.onArrive; if (a && !a._t11Gate) { g.onArrive = (q) => { a(q); q.order = 'hold'; q.seekRange = 14; }; g.onArrive._t11Gate = true; }
      });
      for (const g of C.friends()) {
        if (!g?.count || g.routed || g.order !== 'path') { if (g) g._t11Jam = null; continue; }
        const c = g.center(); if (!c) continue;
        const w = g._t11Jam || (g._t11Jam = { x: c.x, z: c.z, t: el });
        if (Math.hypot(c.x - w.x, c.z - w.z) > 1) { w.x = c.x; w.z = c.z; w.t = el; continue; }
        if (el - w.t < 6) continue;
        // 11/28 19:35 UTC（歴史好き bot ★★ 115秒「前田の二の手[path]12 が止まったまま」）：先頭だけを見て、列の後ろの兵の三十m 内の敵（木戸の鉄砲）を見落としていた→列の誰かの三十m 内で数える
        if (!g.units.some((u) => u.alive && foe30(u))) continue;
        g.order = 'hold'; g.path = null; g.roadColumn = false; g.followColumnRoad = false; g.formation = 'yari'; g.anchor = { x: c.x, z: c.z }; g.seekRange = 14; g._t11Jam = null; g._t11JamHold = el;
      }
      }
      if (C.ambushDone) {
        // 11/28 19:20 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot ★★「霧の谷を進み、大手の木戸へ」のまま45秒なにも起きない＝伏兵の後の台詞が尽き、ゆっくり歩く人は木戸まで七十余秒黙って歩いた）：
        //   木戸へ着くまで、二十秒ごとに木戸の上の鉄砲・道案内の大道寺・霧の晴れ間を一つずつ（三つまで。数・強さは同じ）
        const dG0 = Math.hypot(P.x - H.GATE_FRONT.x, P.z - H.GATE_FRONT.z), k = C.fill || 0;
        if (dG0 >= 12 && k < 3 && el - C.ambushDone > 30 + k * 20) {
          C.fill = k + 1;
          if (k === 0) { sfx('gun', 0.7); rt.army.play('eshout', H.GATE_FRONT, 1.1); rt.say('前田の侍', '木戸の上から鉄砲じゃ！　竹束の陰を伝って寄れ', 3.2); }
          else if (k === 1) rt.say('大道寺の侍', '城の主の氏照殿は小田原じゃ。籠るは留守の侍と、百姓や女子どもが多い', 3.6);
          else { rt.say('前田の侍', '霧が薄れた。木戸の柵が見えるぞ、急げ', 3); C.kiriClear(); }
        }
        rt.objProgress('dp', '');
        // 本人が木戸の前へ着いてから進む。待った時間だけでは到着扱いにしない。
        { const dG = Math.hypot(P.x - H.GATE_FRONT.x, P.z - H.GATE_FRONT.z); if ((dG < 12 && el - C.ambushDone > 16) || (dG < 30 && el - C.ambushDone > 45)) return true;
          // 12/19 12:40 UTC 同じ持ち主（関所の秒ごとの記録：本人が木戸の三十m 内で守りを討ち尽くした後、段が替わるまで十二秒 百m 内の敵3（塀の裏の鉄砲だけ））：
          //   木戸の三十m 内で、押し出した守りが皆二人を割れば、山下曲輪の段へ（本人が木戸まで来て戦った後だけ・?k1219t11o=0 で前）
          if (dG < 30 && el - C.ambushDone > 16 && C.outpost3 && live(C.outpost3) <= 2 && (!C.outpost3o || live(C.outpost3o) <= 2) && !(typeof location !== 'undefined' && /[?&]k1219t11o=0/.test(location.search))) return true; }   // 11/21 12時 クラウド持ち主（K582 携帯の見なし・中学生：霧の谷が百十二秒）：伏兵の後四十五秒たてば木戸の三十m 内で先へ   // 11/19 k41：伏兵の後の使番・利家・前田の侍（16秒）を言い終えてから木戸の段へ（木戸の段の二言と重なり字幕が14〜20秒遅れた）
      } else if (C.ambush) rt.objProgress('dp', '');
      return false;
    },
    end(rt, C) {
      C.kiriClear?.();   // 段の終わり（木戸に着いた・刻限）で霧を晴らす（上の start の 12/31 クラウドせ）
      // 目の前の生き残りを消さず、城の方へ敗走させる。
      if (C.ambush) {
        retreat(C.ambush);
      }
      if (C.outpost) retreat(C.outpost);
      if (C.outpost2) retreat(C.outpost2);
      if (C.outpost3) retreat(C.outpost3);
      if (C.outpost3o) retreat(C.outpost3o);
      rt.unmark('dp');
      rt.objDone('dp');
    },
  };
}
