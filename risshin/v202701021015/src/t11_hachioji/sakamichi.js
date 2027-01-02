// ======================================================================
// 八王子城の戦い　「急な山道」の段（6〜9分）　docs/toyo15_plan_1108.md の 14
// 史実：御主殿を取った寄せ手は、尾根の曲輪（金子丸・高丸・小宮曲輪）へ急な山道を登った。道は狭く、上の曲輪から弓・鉄砲・石が降った。
// 遊び：御主殿の裏から金子丸の下まで、尾根の細い坂を登る。坂の途中に北条の槍が踏み止まり、上の段から矢（石は金子丸の段から）。
//   竹束の陰で息を整え、坂の伏兵を討って金子丸の下に着くと、次の段（金子丸）へ。
// 入れ方：b_t11_hachioji.js の depthStart の段の並び（御主殿の後）に step(H) を置く。
// ======================================================================
import { enemyGroup, nm } from '../bhelp.js';
import { addTaba } from '../taketaba.js';
import { retreat, live } from './retreat.js';

export function step(H) {
  return {
    kind: 'fight', max: 160, key: 'sakamichi',
    start(rt, C, m, ctx) {
      C.at = H.SLOPE_MID; C.goal = H.SLOPE_MID; C.groups = [];
      rt.banner('尾根の山道', '上の曲輪から矢が降る');
      rt.obj('dp', '御主殿の裏の急な坂を、金子丸の下まで登る', 'main');
      // 11/19 クラウド29（中学生 bot 464秒：この段は戦の def.dpNoMark で組の赤い印も出ず、行き先の印が一つも無いまま三十秒迷った）：
      //   段の行き先（坂の半ば→坂の上）にピンを一本立てる。段の終わりで外す
      rt.marker('dp', () => C.at, () => (C.at === H.SLOPE_TOP ? '金子丸の下' : '尾根の坂'), { h: 3 });
      // 坂の途中の踊り場に竹束（寄せ手が担いで上げた物）。12/31 クラウドせ（K1756-112 文句21）：本人が束の台の下へ入り柱に埋まった→当たりを持たせる（中の道は三m 余り空く）
      for (const [x, z] of [[68, -13], [73, -15], [69, -27], [75, -28]]) addTaba(rt, x, z, 0, { fixed: true, rot: Math.PI, solid: true });
      // 坂に踏み止まる北条の槍と、上の段の弓
      // 12/19 クラウド 八王子の持ち主（03:50 の行・act bot ★★「尾根の坂で敵も寄って来ない」）：共通の spawn_hide が坂の槍・坂の先の槍・駆け下りる新手を
      //   布陣の表の北条の群れ (259,-103)(-102,-81) へ移し、さらに波の待ち（wave_gather）が歩きを止め、坂に一人も居なかった。
      //   坂の守りは坂の持ち場に伏せて置く（ambush・屈み＝spawn_hide も波の待ちも外す）。半秒で立ち上がって構える。?k1219t11=0 で前
      const FUSE = !(typeof location !== 'undefined' && /[?&]k1219t11=0/.test(location.search));
      const spring = (g) => { if (FUSE && g) rt.after(0.5, () => { g.ambush = false; for (const u of g.units) u._crouch = false; }); };
      C.spring = spring; C.FUSE = FUSE;
      C.spear = enemyGroup(rt, { ambush: FUSE, fixed: true, faction: 'hojo', name: '坂の槍', anchor: { ...H.SLOPE_MID }, facing: 0, width: 6, formation: 'yari', aggro: 10, morale: 92, noRout: true, order: 'hold', seekRange: 12 },
        H.dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 5 }], H.HOJO));
      C.spear.dmgMult = 0.42;
      // 11/19 06時 クラウド持ち主（⑥写真 260秒：段の初めに本人の前の斜面に敵が見えず、槍も弓も尾根の向こう）：
      //   坂の槍のうち足軽四人を、御主殿の裏から見える下の踊り場（竹束の手前）へ出す。兵の数は前と同じ十一
      C.front = enemyGroup(rt, { ambush: FUSE, fixed: true, faction: 'hojo', name: '坂の先の槍', anchor: { x: 63, z: -15 }, facing: 0, width: 4, formation: 'yari', aggro: 12, morale: 90, noRout: true, order: 'hold', seekRange: 14 },
        H.dress([{ type: 'ashigaru', n: 4 }], H.HOJO));
      C.front.dmgMult = 0.42;
      spring(C.spear); spring(C.front);
      // 金子丸の段を待たず、出た時から曲輪の内に留める。坂へ追い下りて射座を空けない。
      // 木戸の二歩内では九人の射手が入口を埋める。射座は曲輪の奥に置く。
      C.bow = enemyGroup(rt, { fixed: true, faction: 'hojo', name: '上の段の弓', anchor: { x: H.SLOPE_TOP.x, z: H.SLOPE_TOP.z - 8 }, facing: 0, width: 5, aggro: 34, morale: 90, noRout: true, order: 'hold',
        stay: true, noAI: true, t11Kuruwa: H.KANEKO_GUARD },
        H.dress([{ type: 'bow', n: 4 }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 3 }], H.HOJO));
      C.bow.dmgMult = 0.3;
      // 金子丸へ退いた射手も、曲輪が落ちた時に守りと一緒に崩す。
      rt.flags.slopeBow = C.bow;
      C.groups.push(C.spear, C.front, C.bow);
      C.n0 = C.spear.units.length + C.front.units.length;
      ctx.friends(rt).forEach((g, k) => H.marchTo(rt, g, { x: H.SLOPE_MID.x, z: H.SLOPE_MID.z + 10 }, k));
      rt.say('前田の侍', '坂が細い！　二人並べぬ。竹束の陰を伝って登れ', 3.4);
      rt.after(6, () => rt.say(nm(rt), '上の段から矢が降ってくる……', 2.6));
      C.t2 = 0;
    },
    tick(rt, C, m, ctx, el) {
      const P = rt.player.u.pos;
      if (Math.hypot(P.x - H.SLOPE_MID.x, P.z - H.SLOPE_MID.z) < 14) C.entered = true;
      // 坂の半ばで、上の段から新手が駆け下りる（一度だけ）
      if (!C.down && (live(C.spear) + live(C.front) <= C.n0 * 0.5 || el > 25)) {   // 11/18 クラウド持ち主：一戦を4〜7分に（坂の段が act bot で106秒）。新手を五十五→三十五→二十五秒で（行き先を坂の上へ移すのも九十→七十秒）
        C.down = el;
        C.spear2 = enemyGroup(rt, { ambush: C.FUSE, fixed: true, faction: 'hojo', name: '駆け下りる新手', anchor: { ...H.SLOPE_TOP }, facing: 0, width: 4, formation: 'yari', aggro: 12, morale: 95, noRout: true, order: 'attack', seekRange: 20 },
          H.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], H.HOJO));
        C.spear2.dmgMult = 0.42; C.spring(C.spear2);
        C.groups.push(C.spear2);
        rt.army.play('eshout', H.SLOPE_TOP, 1.3);
        rt.say('前田の侍', '上から駆け下りて来るぞ！　踏ん張れ、押し返せ！', 3);
        rt.after(5, () => rt.say('使番', '搦手、上杉勢が水の手の曲輪を破ったと！', 3.2));
      }
      // 11/18 クラウド持ち主（act bot：坂の段百秒で本人の討ち取り0＝味方の背の後ろを登るだけ）：駆け下りる新手は本人を目がけて来る。命が四割を切れば外す
      const S2 = C.spear2, PU = rt.player.u;
      if (S2 && S2.count) {
        const want = !C.withdrawn && !S2.routed && PU?.alive && PU.hp >= PU.maxHp * 0.4 && Math.hypot(P.x - H.SLOPE_MID.x, P.z - H.SLOPE_MID.z) < 40;
        if (want && S2.focus !== PU) S2.focus = PU;
        else if (!want && S2.focus === PU) { S2.focus = null; for (const u of S2.units) if (u.target === PU) { u.target = null; u.aiT = 0; } }
      }
      // 11/28 19:20 UTC クラウド 八王子の持ち主（K582 携帯 歴史好き bot ★★ 坂の段で46秒なにも起きない）：坂を登る間、新手の前と後に一つずつ（落石・利長の下知・金子丸の柵）
      { const k = C.fill || 0, at = k === 0 ? 14 : k === 1 ? 44 : k === 2 ? 62 : null;
        if (at != null && el > at) {
          C.fill = k + 1;
          if (k === 0) { rt.army.play('eshout', H.SLOPE_TOP, 1); rt.say('前田の侍', '石が転げ落ちて来る！　脇へ避けて登れ', 3); }
          else if (k === 1) rt.say('前田利長', '息を継ぐな。上の曲輪に弓を揃える間を与えるな', 3.2);
          else rt.say('前田の侍', '金子丸の柵が見えた！　あと一息じゃ', 3);
        } }
      rt.objProgress('dp', '');
      const left = live(C.spear) + live(C.front) + live(C.spear2);
      // 坂の脇で敵と戦い、半ばの十四m をかすめて通った場合も、
      // 守りを半数まで崩していれば坂へ取り付いた事にする。
      // 12/25 17時 UTC クラウド 八王子の持ち主（act bot --mobile 描かず 1722：坂の段が百九十一秒・「尾根の坂」の印へ百八十秒で最も近づけたのは二十三m＝坂の脇の竹束と踊り場に塞がれ、
      //   半ばの二十二m の輪に一m 届かず、取り付いた事にならないまま待った）：百秒戦った後の取り付きは二十六m の輪で見る（五十五秒の方は同じ・?k1225t11sk=0 で前）
      const SK26 = el >= 100 && !(typeof location !== 'undefined' && /[?&]k1225t11sk=0/.test(location.search));
      if (!C.entered && C.down && Math.hypot(P.x - H.SLOPE_MID.x, P.z - H.SLOPE_MID.z) < (SK26 ? 26 : 22) &&
          ((el >= 55 && left <= (C.n0 + C.spear2.units.length) * 0.5) || el >= 100)) C.entered = true;
      // 踊り場の脇で守兵に道を塞がれた時も、押し上げて戦い続ければ退路を開く。
      // 坂の槍と駆け下りた新手を崩し、金子丸の下まで登ると次の段へ（上の段の弓は金子丸の段で一緒に落ちる）
      const top = Math.hypot(P.x - H.SLOPE_TOP.x, P.z - H.SLOPE_TOP.z) < 12;
      // 半ばの判定を脇から通り過ぎても、坂の上まで来た本人を待たせない。
      if (top || (el > 75 && Math.hypot(P.x - H.SLOPE_MID.x, P.z - H.SLOPE_MID.z) < 22 &&
          Math.hypot(P.x - H.SLOPE_TOP.x, P.z - H.SLOPE_TOP.z) < 24)) C.entered = true;
      // 二巡 11/9：坂の槍がほぼ崩れたら、行き先を坂の上（金子丸の下）へ移す（行き先が坂の半ばのままで、上へ登らずに止まった）
      // 坂に取り付く前に印を上へ移すと、坂の半ばを通らず守兵を退かせられない。
      if (C.entered && C.down && (left <= 4 || el > 70) && C.at !== H.SLOPE_TOP) {
        C.at = H.SLOPE_TOP; C.goal = H.SLOPE_TOP;
        // 本人の印だけを動かすと、味方は坂の十歩手前に残る。旗と列も坂の上へ送る。
        ctx.friends(rt).forEach((g, k) => H.marchTo(rt, g, H.SLOPE_TOP, k));
      }
      // 二巡 11/9：坂の脇の崖へ逃げた数人を討てず、十五分止まった。長引けば残りが少なくなった所で進む（味方が残りを払う）
      const total = C.n0 + (C.spear2?.units.length || 0);
      // 半ばを崩した攻防、または坂で二分戦っても動けない時は守備を退かせる（11/18 クラウド持ち主：駆け下りる新手と五十秒打ち合って進めない回があった）。
      if (!C.withdrawn && C.entered && C.down && (el > 75 || (el >= 55 && left <= total * 0.6))) {   // 11/21 12時 クラウド持ち主（K582 せっかちの見なしで坂の段が百秒の打ち切り・一戦600秒で切れた）：九十五→七十五秒   // 11/18 19時 クラウド持ち主：act bot 550秒の回で坂の段が百十秒の打ち切り（討12）。退く下知を百二十→九十五秒・半ば→六割
        C.withdrawn = true;
        // 坂の主力を崩したら残兵を退かせ、本人が上り切る道を空ける。
        // 離れた場所で待つだけでは坂の突破にしない。
        for (const g of [C.spear, C.front, C.spear2]) retreat(g);
      }
      // 退く下知が出た組は、その直前に数えた残兵数では待たない。
      // 11/18 18時 クラウド持ち主：act bot 6回のうち2回 坂の段が98〜108秒。守りが退いた後は、七十五秒を過ぎ坂の上の二十四m 内なら次へ
      // 長引いた時も、坂に来ていない本人の目標を時間だけで済ませない。
      // 半ばまで来ていれば退いた残兵を待たず先へ進め、上の印へ導く。
      // 坂へ取り付いて守兵を退かせた後、木戸や味方に塞がれて上の印へ届かない時は、
      // 坂の上へ押し上げた位置から金子丸の攻防へ進む。離れたままの待機では進めない。
      const pushedUp = C.entered && C.withdrawn && el > 120 && (Math.hypot(P.x - H.SLOPE_TOP.x, P.z - H.SLOPE_TOP.z) < 30 || Math.hypot(P.x - H.SLOPE_MID.x, P.z - H.SLOPE_MID.z) < (SK26 ? 26 : 22));
      return !!C.down && (pushedUp || (top && (C.withdrawn || left <= 2 || (el > 70 && left <= 5) || (el > 140 && left <= total * 0.4) || el > 200)) || (el > 70 && C.withdrawn && Math.hypot(P.x - H.SLOPE_TOP.x, P.z - H.SLOPE_TOP.z) < 24));
    },
    end(rt, C) {
      for (const g of [C.spear, C.front, C.spear2]) retreat(g);
      // 上の段の弓は金子丸の守りへ退く
      if (C.bow) {
        C.bow.order = 'hold'; C.bow.path = null;
        C.bow.anchor = { x: H.SLOPE_TOP.x, z: H.SLOPE_TOP.z - 8 }; C.bow.onArrive = null;
      }
      rt.unmark('dp');
      rt.objDone('dp');
      rt.award((t) => t.side.push('尾根の急な坂を登り切った'), '尾根の坂を登り切った');
    },
  };
}
