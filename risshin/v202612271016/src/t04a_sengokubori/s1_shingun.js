// 千石堀城 ① 0〜3分「十万の寄せ手」：秀吉の本陣の脇を抜けて先手の竹束へ。左右にも遠くにも羽柴の大軍が動き、
// 使番が別の城（積善寺城・畠中城）の様子を知らせる。着くと土橋の前の根来衆が鉄砲を撃ちながら出て来る。
import { P, HASHIBA, NEGORO, sentries } from './scene.js';
import { troops, troopsK, host, reports, near, move, broken, living } from '../toyo15/kit.js';
import { SW } from './wide.js';   // 12/09 K834 城の外の野だけ倍
import { kStep } from '../setup_steps.js';

export default {
  goal: '先手の竹束まで進み、根来の前衛を退けよ',
  pin: { ...P.rally, label: '先手の竹束' },
  enter: kStep(function* (rt, F) {
    const W = rt.world;
    // 同じ時に、ほかの所でも何万人も動いている（軽い大軍）
    F.hostBack = host(rt, { ...SW.fw(0, -146), w: 56, d: 22, count: 520, facing: 0, seed: 1101 });
    F.hostWest = host(rt, { ...SW.fw(-96, -112), w: 46, d: 30, count: 640, facing: -0.6, seed: 1102 });
    F.hostEast = host(rt, { ...SW.fw(104, -86), w: 52, d: 26, count: 720, facing: 0.9, seed: 1103 });
    F.hostEast.advance(70, 120); F.hostWest.advance(40, 140);
    // 遠くの積善寺城の囲み（東）と、畠中城の煙（西）
    W.addFire(250, 30, { size: 5, h: 6, blackSmoke: true });
    F.front = yield* troopsK(rt, false, '土橋の前の根来衆', { x: 0, z: -48 }, [{ type: 'ashigaru', n: 13 }, { type: 'gun', n: 5 }], NEGORO, { facing: Math.PI });
    F.front.stay = true;
    // 11/18 クラウド 紀州の持ち主（⑥10秒の写真）：本人の右（-x）の野が空っぽ。史実で秀次と並んで寄せた筒井定次の手（本物15人）を、
    //   竹束の右後ろに初めから構えさせる（③の虎口でそのまま寄せ手になる。s3_koguchi.js）
    F.follow = yield* troopsK(rt, true, '筒井の寄せ手', SW.fw(-24, -84), [{ type: 'ashigaru', n: 14 }, { type: 'busho', n: 1, o: { name: '筒井定次', horse: true, invuln: true } }], { ...HASHIBA, flag: 'umebachi' }, { facing: 0 });
    F.follow.stay = true; F.follow.order = 'hold'; F.follow.dest = null;   // 06:35：歩みの下知のまま構えの場で立つ止まり（45秒）を解く
    // 11/19 クラウド 紀州の持ち主（⑥始まりの写真：本人の出る所から竹束までの野に味方が一人も見えない。K285 で遠くの大軍は描かれない）：
    //   ④⑤で入る堀秀政・長谷川秀一の手（本物）を、初めから道の左右に構えさせ、二線・三線の厚みに見せる。数は変えない（s4・s5 は同じ組を使う）
    F.hori = yield* troopsK(rt, true, '堀秀政の手', SW.fw(18, -128), [{ type: 'ashigaru', n: 16 }, { type: 'gun', n: 4 }, { type: 'busho', n: 1, o: { name: '堀秀政', horse: true, invuln: true } }], { ...HASHIBA, flag: 'hori' }, { facing: 0 });
    F.hase = yield* troopsK(rt, true, '長谷川秀一の手', SW.fw(-16, -140), [{ type: 'ashigaru', n: 12 }, { type: 'busho', n: 1, o: { name: '長谷川秀一', horse: true, invuln: true } }], { ...HASHIBA, flag: 'toyotomi' }, { facing: 0 });
    // 11/19 06:20 クラウド 紀州の持ち主：act bot の止まり「堀秀政の手・長谷川秀一の手 ord=move」が構えの場で百四十秒＝歩みの下知のまま立っていた。構えは hold にする
    for (const g of [F.hori, F.hase]) { g.stay = true; g.order = 'hold'; g.dest = null; }
    // 12/05 14:10 UTC クラウド 紀州の持ち主（物差し③・描かずの数え --mobile で始めの一分の城方が 11人＝千五百の籠もる城が空に見えた）：
    //   ③の虎口の守り・⑤の本丸の守り（本物）を初めから城の内の持ち場に立てて待たせる（noAI・stay＝打って出ない）。
    //   ③⑤は同じ組をそのまま使う（数と強さ・段の敵の数えは同じ。段から再開した時は今まで通りその段で立てる）
    if (!F.niGuard) { F.niGuard = troops(rt, false, '虎口の根来衆', { x: 0, z: -22 }, [{ type: 'ashigaru', n: 14 }, { type: 'gun', n: 4 }, { type: 'samurai', n: 1 }], NEGORO); F.niGuard.stay = true; }
    if (!F.hon) { F.hon = troops(rt, false, '本丸の根来衆', { x: 0, z: 22 }, [{ type: 'ashigaru', n: 8 }, { type: 'gun', n: 3 }, { type: 'samurai', n: 2 }, { type: 'busho', n: 1, o: { name: '大谷左大仁' } }], NEGORO, { aggro: 14 }); F.hon.stay = true; }
    move(F.friends, P.rally);
    rt.say('羽柴秀次', '千石堀の根来衆は千五百。鉄砲が何より強い。竹束まで来い', 4);
    reports(rt, [
      [16, '使番', '東の積善寺城、細川・蒲生の勢が取り囲みました！'],
      [48, '使番', '西の畠中城、根来の者が自ら火を放って退きました！', () => W.addFire(-240, -40, { size: 5, h: 5, blackSmoke: true })],
      [125, '使番', '後ろの筒井・堀の勢も着きました。寄せ手は数万でございます'],
    ]);
  }),
  tick(rt, dt, t) {
    const F = rt.flags;
    // 11/16 iMac act bot：接敵の後、秀次の先手の足軽が竹束の前 (-1,-54) で十 m 先の根来衆を前に二十秒立った（88秒・22回）。
    //   八秒その場を動かない者は、十四 m 内の敵へ打ち掛かる（いなければ持ち場を選び直す）
    if (F.contact && F.friends && (F.unstuckT = (F.unstuckT || 0) - dt) <= 0) {
      F.unstuckT = 1;
      for (const u of F.friends.units) {
        if (!u.alive || u.target || u.atk || u.type === 'busho' || u.type === 'gun' && !u.sidearm) { u._sgT = null; continue; }
        if (u._sgT == null || Math.hypot(u.pos.x - u._sgX, u.pos.z - u._sgZ) > 0.8) { u._sgX = u.pos.x; u._sgZ = u.pos.z; u._sgT = t; continue; }
        if (t - u._sgT < 8) continue;
        u._sgT = t;
        const e = rt.army.nearestEnemy(u, 14, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !rt.army.wallBetween(u.pos, u.team, o.pos));
        if (e) { u.target = e; u.moveTo = null; u.aiT = 2; } else { u.moveTo = null; u.aiT = 0; }
      }
    }
    // 11/17 コ四：せっかち bot「66秒、札が変わらない」→ 竹束までの道のりを右上一行に出す（10m ごとに変わる）
    if (rt.objProgress) rt.objProgress('main', F.contact ? `根来の前衛 あと${living(F.front) + living(F.second) + living(F.third)}人` : `竹束まで あと${Math.round(Math.hypot(rt.player.u.pos.x - P.rally.x, rt.player.u.pos.z - P.rally.z) / 10) * 10}m`);
    if (!F.contact && (near(rt, P.rally, 16) || t > 70)) {
      F.contact = t;
      move(F.front, { x: 0, z: -66 }, true); F.front.aggro = 14;
      move(F.friends, { x: 0, z: -68 }, true);
      // 接敵後は移動の下知を終え、槍の間合いで止まった兵も半歩詰めて打ち合う。
      F.friends.order = 'attack';
      F.wallGuns = sentries(rt, '外の塀の鉄砲衆', [{ x: -16, z: -31 }, { x: -9, z: -31 }, { x: 9, z: -31 }, { x: 16, z: -31 }]);
      // 木柵を攻める間ずっと撃てる四挺は、弾込めに三十秒以上かける。
      // 命中・外れのどちらでも間を空け、担ぎ手を守る間に退く隙を残す。
      for (const u of F.wallGuns.units) u.onGunResult = ({ u }) => {
        u.cd = Math.max(u.cd, 30);
        if (u.reload) u.reload.dur = Math.max(u.reload.dur, u.reload.t + u.cd);
      };
      rt.say('組頭', '根来の前衛が土橋から出て来るぞ！　竹束の陰から槍を出せ！', 3.5);
    }
    // 11/18 クラウド K281：八十五秒後では、90秒の竹束の前に敵の厚みが無い。三十秒後に左の畦から出す
    if (F.contact && !F.third && t - F.contact > 30) {
      F.third = troops(rt, false, '竹束を撃つ根来の鉄砲衆', { x: -14, z: -50 }, [{ type: 'gun', n: 4 }, { type: 'ashigaru', n: 4 }], NEGORO, { free: true, dmg: 0.2 });
      move(F.third, { x: -10, z: -60 }, true);
      rt.say('組頭', '左の畦から鉄砲じゃ！　撃ち終わって込める間に寄れ！', 3);
    }
    // 11/18 クラウド K281：四十秒後では前衛が討たれ尽くした後で、90秒に竹束の前が空く。十五秒後に木戸から新手を出す
    if (F.contact && !F.second && t - F.contact > 15) {
      F.second = troops(rt, false, '木戸から出る根来衆', { x: 10, z: -44 }, [{ type: 'ashigaru', n: 8 }, { type: 'samurai', n: 1 }], NEGORO, { free: true });
      move(F.second, { x: 4, z: -66 }, true);
      rt.say('組頭', 'また出て来た！　退くな、押し返せ！', 3);
    }
    // 三つの手を押し返したら木柵へ進む。最低百五十秒の待ちで、
    // 前衛が尽きた後も塀の鉄砲にさらし続けない。新手の数と出る間は変えない。
    return !!F.third && (broken(F.front, 0.35) && broken(F.second, 0.4) && broken(F.third, 0.4) || t > 175) && near(rt, P.rally, 34);
  },
  // 木戸と虎口はまだ閉じている。敗れた前衛は西の堀端へ退き、閉じた門の前で詰まらせない。
  leave(rt, F) {
    for (const g of [F.front, F.second, F.third]) if (g) { g.noRout = false; g.morale = 0; move(g, { x: -34, z: -46 }); }
    // 後ろの二手は③まで初めの所で構えたまま（途中で詰めると一点に重なった・act bot 126秒）。③で竹束の所へ詰める（s3_koguchi.js）
  },
  foes: (rt) => [rt.flags.front, rt.flags.second, rt.flags.third],
  max: Infinity,
};
