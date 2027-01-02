// 千石堀城 ④ 9〜12分「二の丸の火」：東の堀の外から中坊秀行の組が火矢を射込み、二の丸の小屋が次々に燃える。
// 煙で見通しが落ち、本丸から根来衆が下りて来て最後まで抗う。味方も倒れる。
import * as THREE from 'three';
import { P, NEGORO, HASHIBA, breakStruct } from './scene.js';
import { troops, reports, move, broken, fallOne, smoke, living } from '../toyo15/kit.js';
import { komoru } from './s6_kura.js';   // 12/31 K1756-104：本丸の奥に籠る衆を、見えない間に先に就かせる
import { sfx } from '../audio.js';

let ARROW_GEO = null;
const K1224SGHN = !(typeof location !== 'undefined' && /[?&]k1224sghn=0\b/.test(location.search || ''));
export default {
  goal: '二の丸で根来衆と戦え。燃える小屋に寄るな',
  pin: { x: 0, z: -20, label: '二の丸' },
  enter(rt, F) {
    // 再開時にも、二の丸までの寄せ口は突破済み。
    breakStruct(rt, F.kido); breakStruct(rt, F.gate);
    // 11/28 19:10 UTC クラウド紀州：act bot（POSLOG）①の『竹束を撃つ根来の鉄砲衆』の逃げ残り一人が二の丸の手前で三百秒逃げ切れず、
    //   本人がそれを追って (4,-26) で二百二十秒動かず⑤が240秒の控えまで進まなかった→①の前衛の逃げ残りは、ここで戦場から外す
    for (const g of [F.front, F.second, F.third]) if (g) for (const u of g.units) if (u.alive && !u.gone && u.fleeing) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
    // 待つ備から既に出た新手は共通の畳み方の一覧に残っていない。
    // 火が回る二の丸ではそちらも退かせ、段の根来衆との戦いへ引き継ぐ。
    for (const g of rt.army.groups) if (g.team === 1 && g.isReserve) {
      g.noRout = false; g.morale = 0; g.stay = false; g.fire = false; g.focus = null;
      for (const u of g.units) if (u.alive) {
        u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.charging = false;
      }
    }
    // 12/11 kaito_play_1211 の「目の前に敵が多い・味方が少ない」（act bot：二の丸の段の本人の六十m 内に、城の外の布陣の根来の備〔西と東の外の備・畠中・積善寺の手〕が
    //   十余り立ち、引き込まれた味方の先手と筒井が討ち尽くされて味方 170・敵 359＝二の丸で本人の回り 109人）：積善寺・畠中は千石堀とは別の城（史実は千石堀が一手で落ちた）。
    //   二の丸の段に入ったら、城の外の根来の備は自分の城の方へ退き、本人の回りの戦いは二の丸と本丸の根来衆にする。本丸の南の備は残す。?k1211sg=0 で前
    if (!(typeof location !== 'undefined' && /[?&]k1211sg=0\b/.test(location.search))) {
      const OUT = /^sgN[1245]$/;
      let n = 0;
      for (const g of rt.army.groups) {
        const r = g._fjR; if (!r || g.team !== 1 || !OUT.test(r.key || '') || !(g.count > 0) || g.routed) continue;
        const c = g.units.find((u) => u.alive && !u.gone)?.pos; if (!c) continue;
        const d = Math.hypot(c.x, c.z) || 1;
        // 持ち場へ歩かせる下知は布陣の共通の口が毎コマ書き替える（照らし：五秒後に二の丸の真ん中へ向いていた）ので、崩れて自分の城の方へ退く（leave と同じ畳み方）
        g.noEngage = true; g.stay = false; g.fixed = false; g.aggro = 0; g.seekRange = 0; g.focus = null; g.noRout = false; g.morale = 0;
        g.fleeDir = { x: c.x / d, z: c.z / d }; g.noRally = true; g.routed = true; g.order = 'flee';
        for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.charging = false; }
        n++;
      }
      F._sgOut = OUT;
      if (F._fjPend) F._fjPend = F._fjPend.filter((r) => !OUT.test(r.key || ''));
      if (n) rt.after(6, () => rt.say('組頭', '城の外の根来の備が、積善寺と畠中の城へ退いて行くぞ！　二の丸の者だけじゃ！', 3.4));
    }
    F.archers = troops(rt, true, '中坊秀行の火矢の組', P.archer, [{ type: 'bow', n: 6 }], HASHIBA, { facing: -Math.PI / 2 });
    F.archers.stay = true; F.archers.order = 'hold'; F.archers.dest = null;   // 11/19 06:30：歩みの下知のまま射る場で立つ止まりを解く
    // 新手：堀秀政の手が後ろから入る（門前で討たれた分を埋める。戦場を空にしない）
    if (!F.hori || !(F.hori.count > 0)) F.hori = troops(rt, true, '堀秀政の手', { x: 6, z: -70 }, [{ type: 'ashigaru', n: 16 }, { type: 'gun', n: 4 }, { type: 'busho', n: 1, o: { name: '堀秀政', horse: true, invuln: true } }], { ...HASHIBA, flag: 'hori' }, { free: true });
    const niSpots = [{ x: 0, z: -22 }, { x: -7, z: -24 }, { x: 7, z: -24 }];
    [F.friends, F.follow, F.hori].forEach((g, i) => { if (g) {
      move(g, niSpots[i], true);
      // 門を通って着いてから攻める。移動を終えて持ち場で待つだけにしない。
      g.onArrive = (q) => { if (F.step === 4) q.order = 'attack'; };
    } });
    // 11/28 09:00 クラウド 紀州の持ち主：act bot 281〜306秒「長谷川秀一の手 ord=move (-6,-92)」＝③で控えの場 (-6,-84) へ歩む下知のまま八m 手前で止まり、④の間ずっと立っていた。
    //   ④では長谷川の手は二線の控え（布陣図）なので、歩みの下知のままならその場で構えに替える
    if (F.hase && F.hase.count > 0 && F.hase.order === 'move') { F.hase.onArrive = null; F.hase.stay = true; F.hase.order = 'hold'; F.hase.dest = null; }
    rt.after(3, () => rt.say('堀秀政', '堀の手、入るぞ！　討たれた者の分まで押せ！', 3));
    // 二の丸の守備隊は持ち場へ寄りつつ迎撃し、移動先へ揃うまで攻撃を待たない。
    if (F.niGuard) { F.niGuard.stay = false; move(F.niGuard, { x: -2, z: -18 }); F.niGuard.aggro = 14; F.niGuard.order = 'attack'; }
    if (!ARROW_GEO) { ARROW_GEO = new THREE.CylinderGeometry(0.03, 0.03, 1.8, 4); ARROW_GEO.rotateZ(Math.PI / 2); }
    F.arrow = new THREE.Mesh(ARROW_GEO, new THREE.MeshBasicMaterial({ color: 0xff9b32 }));
    F.arrow.visible = false; rt.scene.add(F.arrow);
    // 11/18 クラウド 紀州の持ち主（300秒の写真）：段に入って七十秒余りでも画面に火が見えず「二の丸の火」の段に見えない。最初の火矢を五秒、間を十五秒に
    F.burnN = 0; F.shotAt = 5; F.smokeK = 0; F.fallT = 10; F.niEntered = false;
    rt.say('中坊秀行', '東の堀の外から火矢を射込む！　燃える小屋に寄るでないぞ！', 4);
    rt.after(5, () => { if (F.step === 4) rt.say('羽柴秀次', '三度目は火じゃ。煙で城の目をつぶせ。煙の中を斜面へ取り付け！', 3.4); });
    F.down = null;
    F.spawnDown = () => {
        // 12/24 14:20 UTC クラウド 紀州の一時間の持ち主（13:20 の照らしの【未】：POSLOG 1340 で「本丸から下りた根来衆」の兵が出た直後から二の丸の東六十m 余り (68,0) に立ち、
        //   東の堀端を回って歩いて本人へ着く前に味方に 10→1 人まで討たれ、段4 の本人の討 0・1）：本人の目の前 (2,-12) に組んだので、共通の隠し（spawn_hide.js）が
        //   見える所の湧きとして端の陣へ移していた（描かずの当て _sen_s4down.mjs：頭の組は北の野 (-26,-76) へ飛ばされ、下りた根来衆は上限 150 で十三人が二〜六人に削られていた）。
        //   本丸の門（z 7.8・⑤で焼ける）の口の前 (1,4) から下ろし（popOk＝そのまま組む。門の内 z10 に組むと閉じた門に塞がれ八十秒出られなかった）、上限でも十三人を出し（capKeep）、
        //   着くまでの道で味方に討ち尽くされぬよう、下りた根来衆と頭の組は味方の刃を三割五分だけ受ける（index.js の senPull と同じ数。本人の刃・数・強さは同じ）。?k1224sghn=0 で前
        F.down = troops(rt, false, '本丸から下りた根来衆', K1224SGHN ? { x: 1, z: 4 } : { x: 2, z: -12 }, [{ type: 'ashigaru', n: 10 }, { type: 'gun', n: 3 }], NEGORO, { aggro: 16, ...(K1224SGHN ? { capKeep: 13 } : {}) });
        if (K1224SGHN) F.down.popOk = true;
        move(F.down, { x: 3, z: -16 });
        F.down.order = 'attack';
    };
    F.kashira = null; F.kashiraAt = null;
    F.spawnKashira = () => {
        F.kashiraAt = rt.t;
        F.kashira = troops(rt, false, '根来の頭の組', K1224SGHN ? { x: -3, z: 4.5 } : { x: -6, z: -13 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 6 }, { type: 'busho', n: 1, o: { name: '杉坊の頭' } }], NEGORO, { aggro: 18, ...(K1224SGHN ? { capKeep: 9 } : {}) });
        if (K1224SGHN) F.kashira.popOk = true;   // 上の spawnDown と同じ（本丸の門の口の前から下りる・九人を削らない）
        move(F.kashira, { x: -3, z: -17 });
        F.kashira.order = 'attack';
        // 12/05 14:30 UTC クラウド 紀州の持ち主（act bot --mobile「名のある将 本人0/味方1（杉坊の頭 味方40m 待58）」・「もっと強い奴と斬り合いたい」）：
        //   名のある頭は味方の刃では浅手だけ（天王寺と同じ takeNonPlayer）。本人の手で討つ（数と強さは同じ）
        for (const u of F.kashira.units) if (u.type === 'busho') u.takeNonPlayer = 0.15;
    };
    reports(rt, [
      [45, '組頭', null, () => { if (F.niEntered && !F.down) { rt.say('組頭', '本丸から根来衆が下りて来た！', 4); F.spawnDown(); } }],
      [70, '使番', '積善寺城、なお囲みの中。畠中は焼け落ちました'],
      [100, '組頭', '煙で前が見えぬ！　声を掛け合え、味方を斬るな！'],
      // 11/19 07:15 クラウド 紀州の持ち主：act bot（POSLOG）下りた根来衆が崩れた後（270秒ごろ）から頭の組が出る（317秒）まで、本人の二十五m 内の敵が四〜七人で討ち取り一つ・四十五秒止まった。頭の組を百十二秒→八十五秒に
      [85, '根来の頭', null, () => { if (F.niEntered && F.down && !F.kashira) { rt.say('根来の頭', '根来の者は退かぬ！　ここで死ね！', 4); F.spawnKashira(); } }],
      // 11/19 k365-cloud-41（描かずの通し：頭の組が出てから秀次の下知まで三十八秒無言）：城に籠もった百姓・女子供（史実：城内の六千が討たれ焼けた）
      [124, '堀の侍', '煙の奥から女子供の声が……城には百姓まで籠もっておるのか'],
      [150, '羽柴秀次', '本丸の門が焼けておる。あそこから入れるぞ'],
    ].map(([at, who, text, fn]) => [at, who, null, () => {
      // 本丸へ進んだ後に二の丸の知らせや守備隊を予約から足さない。
      if (F.step !== 4) return;
      if (text) rt.say(who, text, 4);
      if (fn) fn(rt);
    }]));
  },
  tick(rt, dt, t) {
    const F = rt.flags, W = rt.world;
    if (t > 90) komoru(rt, F);
    // 12/11（上の enter）：退いた城の外の根来の備は、遠くで片付いた後も二の丸の回りへ立て直さない
    if (F._sgOut && F._fjPend?.length) F._fjPend = F._fjPend.filter((r) => !F._sgOut.test(r.key || ''));
    // 11/17 コ四：中学生 bot「30秒、札も印も敵も変わらず迷った」→ 二の丸の残りの根来衆を右上一行に出す
    // 11/17 コ四：塀の内（二の丸）へ入らない間は、段が進まない訳が分かるよう二の丸までの距離を出す（中学生 bot が585秒で迷った）
    const pp = rt.player.u.pos;
    // 12/24 08:30 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 0804 の456秒★★「堀秀政の手 26人が (0,6) で attack のまま重なり止まる」・07:01 の 864秒 筒井 (1,7) も同じ形）：
    //   ④の間、本丸の門（z 7.8・⑤で焼け落ちる）はまだ閉じているのに、味方の寄せ手が門の内の根来衆を狙って門の手前 (0,0〜8) に押し付いていた。
    //   門が立つ間、門の前の十m に中心が入った味方の寄せ手は、二の丸の持ち場（niSpots）へ戻して攻めに替える（数と強さは同じ）。?k1224sghg=0 で前
    if (!/[?&]k1224sghg=0\b/.test(globalThis.location?.search || '') && F.honGate?.alive && (F._hgT = (F._hgT || 0) - dt) <= 0) {
      F._hgT = 2;
      [F.friends, F.follow, F.hori].forEach((g, i) => {
        if (!g || g.routed || !(g.count > 0)) return;
        const c = g.center(); if (!c || Math.abs(c.x) > 10 || c.z < -2 || c.z > 8) return;
        const s = [{ x: 0, z: -22 }, { x: -7, z: -24 }, { x: 7, z: -24 }][i];
        move(g, s, true); g.onArrive = (q) => { q.onArrive = null; if (F.step === 4) { q.order = 'attack'; q.seekRange = 18; } };
      });
    }
    // 先に本丸側まで進んだ場合も、二の丸を通過したものとして記録する。
    if (Math.abs(pp.x) < 22 && pp.z > -30 && pp.z < 48) F.niEntered = true;
    // 虎口や小屋の脇で足止めされても、二の丸のすぐ近くで戦い続ければ寄せが届いたとみなす。
    if (!F.niEntered && t > 90 && Math.hypot(pp.x, pp.z + 20) < 30) F.niEntered = true;
    const outside = !F.niEntered;
    if (rt.objProgress) rt.objProgress('main', outside ? `二の丸まで あと${Math.max(10, Math.round(Math.hypot(pp.x, pp.z + 17) / 10) * 10)}m` : `二の丸の根来衆 あと${living(F.niGuard) + living(F.down) + living(F.kashira)}人`);
    // 火矢：十五秒ごとに一本、東から二の丸の小屋へ弧を描いて飛ぶ。当たると小屋が燃える
    if (F.burnN < F.niHuts.length && t > F.shotAt) {
      const h = F.niHuts[F.burnN], k = Math.min(1, (t - F.shotAt) / 2);
      if (!F.arrow.visible) { F.arrow.visible = true; sfx('arrow', 0.7); }
      const a = P.archer;
      F.arrow.position.set(a.x + (h.x - a.x) * k, W.heightAt(a.x, a.z) + 2 + 9 * Math.sin(Math.PI * k), a.z + (h.z - a.z) * k);
      F.arrow.rotation.y = Math.atan2(-(h.z - a.z), h.x - a.x);
      // 矢の先を弧に沿って上げ下げする（水平のまま飛ぶと棒が滑って見える）
      F.arrow.rotation.z = Math.atan(9 * Math.PI * Math.cos(Math.PI * k) / Math.max(1, Math.hypot(h.x - a.x, h.z - a.z)));
      if (k >= 1) { F.arrow.visible = false; W.addBlaze(h.x, h.z, { w: h.w, d: h.d, h: 3.2 }); F.burnN++; F.shotAt = t + 15; }
    }
    F.smokeK = Math.min(0.75, F.smokeK + dt * 0.012 * F.burnN);
    smoke(rt, F.smokeK);
    // 11/28 22:20 UTC クラウド紀州：関所の bot（描かず --mobile）が 268秒・段4 で二十秒止まった＝下りた根来衆が六十秒ほどで崩れ、
    //   頭の組が出る八十五秒まで本人の前に打ちかかる敵がいない（248〜268秒 (1,-12) で立つ）→下りた根来衆が崩れたら、五十五秒からは頭の組を早めて出す（数・強さは同じ）
    // 11/28 22:35 UTC クラウド紀州：関所の bot（AB_PROBE）が段4 の入り 211〜256秒に二の丸 (1,-28) で四十秒立った＝二の丸の守備隊が早く崩れ、
    //   下りた根来衆の出る四十五秒まで打ちかかる敵がいない→二の丸へ入り守備隊が崩れたら、十五秒からは下りた根来衆を早めて出す（数・強さは同じ）
    if (!F.down && F.niEntered && t > 15 && (broken(F.niGuard, 0.3) || t > 45)) { rt.say('組頭', '本丸から根来衆が下りて来た！', 4); F.spawnDown(); }
    if (!F.kashira && F.down && t > 55 && (broken(F.down, 0.35) || t > 85)) { rt.say('根来の頭', '根来の者は退かぬ！　ここで死ね！', 4); F.spawnKashira(); }
    // 頭と護衛が本人に挑む。組全員を一点に向けると、狭い二の丸で囲まれ続ける。
    if ((F.niFocT = (F.niFocT || 0) - dt) <= 0) {
      F.niFocT = 2;
      const me = rt.player.u, nr = me.alive && Math.hypot(me.pos.x, me.pos.z + 18) < 30 && me.hp >= (me.maxHp || 110) * 0.5;
      for (const g of [F.down, F.kashira]) {
        if (!g) continue;
        // 12/24（上の spawnDown）：本丸から歩いて来る間も味方の刃は三割五分（組が後から組まれるので、ここで毎度付ける）
        if (K1224SGHN) for (const u of g.units) if (u.alive && u.takeNonPlayer == null && u.type !== 'busho') u.takeNonPlayer = 0.35;
        if (g.focus === me) g.focus = null;
        for (const u of g.units) {
          if (u._niDuel && (!nr || g.routed || g.order === 'flee')) { if (u.target === me) u.target = null; u._niDuel = false; }
          if (nr && !g.routed && g.order === 'attack' && u.alive && !u.fleeing && u.type === 'busho' && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 25) {
            u.target = me; u._niDuel = true; u.aiT = Math.min(u.aiT || 0, 0.3);
          }
        }
      }
    }
    // 12/24 11:40 UTC クラウド 紀州の一時間の持ち主（act bot --mobile POSLOG 1125 の二戦目：段4 で本人が (2,-23) に百秒近く立ち、二十五m 内の敵 2→0・段4 の本人の討1）：
    //   本人が二の丸に入り命が半分より多い間、本人の二十五m 内に下りた根来衆・頭の組の者が一人もいなければ、三秒ごとに残りの組を本人の方へ寄せて攻めさせる（数・強さは同じ）。?k1224sgnr=0 で前
    if (!/[?&]k1224sgnr=0\b/.test(globalThis.location?.search || '') && F.niEntered && (F._nrT = (F._nrT || 0) - dt) <= 0) {
      F._nrT = 3;
      const me = rt.player.u;
      if (me.alive && me.hp >= (me.maxHp || 110) * 0.5) {
        const gs = [F.down, F.kashira].filter((g) => g && !g.routed && g.order !== 'flee' && living(g) > 0);
        const near = gs.some((g) => g.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 25));
        if (!near) for (const g of gs) { move(g, { x: me.pos.x, z: me.pos.z }, true); g.onArrive = (q) => { q.onArrive = null; if (F.step === 4) { q.order = 'attack'; q.seekRange = 18; } }; }
      }
    }
    const quiet = broken(F.niGuard, 0.3) && broken(F.down, 0.35) && broken(F.kashira, 0.4);
    // 守り手が崩れた後の待ち時間には、演出だけで寄せ手を減らさない。
    if (!quiet && t < 160 && (F.fallT -= dt) <= 0) { F.fallT = 17 + Math.random() * 6; fallOne(rt, [F.follow, F.friends, F.hori], { x: 0, z: -20, r: 16 }); }
    // 火矢で小屋が燃え、最後の手も崩れたら本丸へ。戦い終えた二の丸で
    // 百七十秒まで待たせて味方だけを倒すことはしない。
    // 城外で時を過ごしても段を飛ばさない。二の丸の塀の内まで進めば、
    // 残兵が小屋に引っかかった場合も既存の刻限で本丸へ引き継ぐ。
    // 一度二の丸に入れば、戦いで外へ押し戻されても進行を失わない。
    return F.niEntered && !!F.kashira && (quiet && F.burnN === F.niHuts.length || (t > 195 && rt.t - F.kashiraAt > 45));
  },
  // 12/05 15:20 UTC クラウド 紀州の持ち主（歴史好き bot --mobile ★★★「すぐそばの敵が6秒以上なにもしない」4回・根来の頭の組の残りが
  //   歩みの下知のまま本丸 (0,26) の三十六m 手前で段6・7 の本人のそばに立ち尽くした）→段を出る時、残りは本丸へ歩かせず崩れて逃げる（⑥⑦と同じ・数と強さは同じ）
  leave(rt, F) { for (const g of [F.niGuard, F.down, F.kashira]) if (g) { if (g.focus === rt.player.u) g.focus = null; g.noRout = false; g.morale = 0; if (living(g) > 0) { g.noRally = true; g.routed = true; g.order = 'flee'; } else move(g, { x: 0, z: 26 }); } },
  foes: (rt) => [rt.flags.niGuard, rt.flags.down, rt.flags.kashira],
  max: Infinity,
};
