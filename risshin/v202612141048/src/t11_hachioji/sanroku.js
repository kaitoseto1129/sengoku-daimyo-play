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
      F.sanroku = C;
    },
    tick(rt, C, m, ctx, el) {
      const F = rt.flags, P = rt.player.u.pos;
      // 台詞と知らせ：搦手の上杉の鬨・別の戦場（同じ朝、関東のあちこちで何万もの兵が戦っている）
      const line = (t, f) => { if (el >= t && C.say < t) { C.say = t; f(); } };
      line(4, () => rt.say('前田の侍', '前の兵の背も見えぬ。旗を見失うな、声を掛け合え', 3.4));
      line(9, () => { rt.army.play('toki', H.KARAMETE, 1.6); rt.say(nm(rt), '北の山の陰から鬨の声……', 2.8); });
      line(22, () => rt.say('前田利長', '上杉殿じゃ。搦手の水の手へ回られた。大手と搦手、二つの口から同時に攻める', 3.8));
      // 伏兵：谷の北の杉の中から、北条の物見が斬り掛かる
      // 12/12 22:00 UTC クラウド 八王子の持ち主（天王寺の関所：段0 の始めの十四秒、本人の百m 内の敵0・斬り合い0＝『少ない』の半ば）：
      //   伏兵は十四→六秒で斬り掛かる（本人が伏せ場から遠ければ道の先の脇に湧く 19:15 の直しがあるので、早めても百m の外に湧かない）。?k1212amb6=0 で前
      const ambT = (typeof location !== 'undefined' && /[?&]k1212amb6=0/.test(location.search)) ? 14 : 6;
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
        C.ambush = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '谷の伏兵', anchor: AP, facing: Math.PI, width: 5, noGuard: !(typeof location !== 'undefined' && /[?&]k1212ambg=0/.test(location.search)), aggro: 14, morale: 90, noRout: true, order: 'attack', seekRange: 30 },
          H.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 4 }], H.HOJO));   // 23:55 携帯は八割（scaleTight）で十四人＝関所の『少ない』の十五人に届かず→足軽 十四→十八・鉄砲 三→四（携帯で十八）   // 12/12 クラウド 八王子の持ち主：ちょびちょびの六人→まとまった十三人（関所 段0 の敵の少なさ）。20:40 十三→十八（関所の『少ない』は百m 内に十五人未満＝十三人では伏兵の間ずっと少ないに数えた）
        C.ambush.dmgMult = 0.4;
        // 12/12 08:50 UTC クラウド 八王子の持ち主（関所 段0 の七十秒、本人の百m 内の敵の中央2＝伏兵・柵の守りが前田の大軍に十秒で討たれる）：
        //   夜の霧で敵味方の見分けがつかず、名の無い兵どうしの刃は浅い（本人の刃は今のまま）。設楽原の defMultNpc と同じ型
        C.ambush.defMultNpc = 3;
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
      if (C.ambush && !C.ambushDone && (live(C.ambush) <= 2 || el - ambT > 20)) {
        C.ambushDone = el;
        retreat(C.ambush);
        if (C.friends().some((g) => g?._t11Ambush)) { C.friends().forEach((g) => { if (g) g._t11Ambush = false; }); C.march(); C.gateHold(); }
        // 12/12 04:40 UTC クラウド 八王子の持ち主（天王寺の関所 ✕ 点55・段0 の六十八秒、本人の百m 内の敵0＝伏兵の後、霧の谷を独り歩く）：
        //   伏兵が退くと、木戸の外の柵の守り（近藤出羽守の組の外の備）が谷の道の先の斜面から列へ打ち掛かる。始めから木戸の前に置くと先手の大道寺勢に二秒で討たれ、本人の前に残らなかった
        //   置き場は本人から木戸へ向かう道の二十五m 先の北の脇（決めた所に置くと、本人が谷の途中にいる間に先手の大軍に討たれ、本人の七十m の霧の内に入らなかった）
        const gx = H.GATE_FRONT.x - P.x, gz = H.GATE_FRONT.z - P.z, gl = Math.hypot(gx, gz) || 1, ga = Math.min(25, Math.max(8, gl - 6));
        const OP = { x: P.x + gx / gl * ga + gz / gl * 7, z: P.z + gz / gl * ga - gx / gl * 7 };
        C.outpost = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '柵の外の守り', anchor: OP, facing: Math.atan2(-gx, -gz), width: 6, noGuard: !(typeof location !== 'undefined' && /[?&]k1212ambg=0/.test(location.search)), aggro: 20, morale: 90, noRout: true, order: 'attack', seekRange: 34 },
          H.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 16 }, { type: 'gun', n: 2 }, { type: 'bow', n: 2 }], H.HOJO));   // 20:40 十五→十八（伏兵と同じ訳）。23:55 携帯は名の無い兵が八割（scaleTight）で十五人＝『少ない』の際→足軽 十三→十六（携帯で十八）・伏兵と同じく noGuard
        C.outpost.dmgMult = 0.35; C.outpost.defMultNpc = 3;
        C.groups.push(C.outpost);
        rt.army.play('eshout', OP, 1.3);
        rt.say('前田の侍', '伏兵が退いた！　前の斜面から柵の守りが降りて来るぞ', 3);
        rt.after(3.6, () => rt.say('使番', '小田原より！　忍城は石田殿が水攻めの最中、韮山はなお抵抗。小田原は殿下の大軍が囲んでおる', 4));
        rt.after(8.2, () => rt.say('前田利家', 'この城が落ちれば、小田原に籠もる者の心が折れる。今日のうちに落とせ', 3.8));
        rt.after(12.4, () => rt.say('前田の侍', '先手の大道寺勢が木戸へ寄せたぞ！　上から石が落ちてくる', 3.4));
      }
      // 12/12 クラウド 八王子の持ち主（関所：柵の外の守り十五人が先手の大軍に十秒で討たれ、木戸までの四十秒また敵0）：守りが四人を割ったら、木戸から新手が一度だけ打って出る（同じ十五人）
      if (C.outpost && !C.outpost2 && live(C.outpost) <= 4) {
        const gx = H.GATE_FRONT.x - P.x, gz = H.GATE_FRONT.z - P.z, gl = Math.hypot(gx, gz) || 1, ga = Math.min(22, Math.max(8, gl - 4));
        const OP = { x: P.x + gx / gl * ga - gz / gl * 5, z: P.z + gz / gl * ga + gx / gl * 5 };
        C.outpost2 = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '木戸の新手', anchor: OP, facing: Math.atan2(-gx, -gz), width: 6, aggro: 20, morale: 90, noRout: true, order: 'attack', seekRange: 34 },
          H.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 11 }, { type: 'gun', n: 3 }], H.HOJO));
        C.outpost2.dmgMult = 0.35; C.outpost2.defMultNpc = 3;
        C.groups.push(C.outpost2);
        rt.army.play('eshout', OP, 1.3);
        rt.say('前田の侍', '木戸が開いた！　新手が打って出たぞ、槍を揃えよ', 3);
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
      C.friends().forEach((g, k) => {
        if (!jamOn || !g?.count || g.routed || !g._t11JamHold || g.order !== 'hold') return;
        if (g.units.some((u) => u.alive && rt.army.nearestEnemy(u, 30))) { g._t11JamHold = el; return; }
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
        if (!g.units.some((u) => u.alive && rt.army.nearestEnemy(u, 30))) continue;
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
          else rt.say('前田の侍', '霧が薄れた。木戸の柵が見えるぞ、急げ', 3);
        }
        rt.objProgress('dp', '');
        // 本人が木戸の前へ着いてから進む。待った時間だけでは到着扱いにしない。
        { const dG = Math.hypot(P.x - H.GATE_FRONT.x, P.z - H.GATE_FRONT.z); if ((dG < 12 && el - C.ambushDone > 16) || (dG < 30 && el - C.ambushDone > 45)) return true; }   // 11/21 12時 クラウド持ち主（K582 携帯の見なし・中学生：霧の谷が百十二秒）：伏兵の後四十五秒たてば木戸の三十m 内で先へ   // 11/19 k41：伏兵の後の使番・利家・前田の侍（16秒）を言い終えてから木戸の段へ（木戸の段の二言と重なり字幕が14〜20秒遅れた）
      } else if (C.ambush) rt.objProgress('dp', '');
      return false;
    },
    end(rt, C) {
      // 目の前の生き残りを消さず、城の方へ敗走させる。
      if (C.ambush) {
        retreat(C.ambush);
      }
      if (C.outpost) retreat(C.outpost);
      if (C.outpost2) retreat(C.outpost2);
      rt.unmark('dp');
      rt.objDone('dp');
    },
  };
}
