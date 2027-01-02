// 千石堀城 ⑤ 12〜15分「本丸」：焼けて崩れた本丸の門から、浅くなった堀を渡って入る。根来衆は最後の一人まで撃つ。
// 守りが崩れると火が煙硝蔵へ入り、大きく炎上する（史実：火が煙硝蔵に入って落城）。
import { P, NEGORO, HASHIBA, breakStruct, sentries, silence } from './scene.js';
import { troops, reports, move, broken, smoke, near, living } from '../toyo15/kit.js';
import { komoru } from './s6_kura.js';   // 12/31 K1756-104：本丸の奥に籠る衆を、見えない間に先に就かせる
import { sfx } from '../audio.js';

// 降参や深手で戦えない者を残兵に数えると、討ち切っても炎上を待ち続ける。
// 12/26 07:05 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 0654：段5『本丸へ渡り、最後の根来衆を討て』が 302→388秒の八十六秒で本人の討0＝寄せ手の四組が本丸の衆を討ち切った・K780/K1497）：
//   段6 の籠った根来衆（k1226sgk6）と同じく、本丸の衆と打って出た衆は本人でない者の刃を三割だけ受け、崩れの道（七十秒・三割五分）は本人が二人討つまで取らない（九十五秒の刻限・討ち切りは同じ）。数・強さは同じ。?k1226sgk5=0 で前
const S5T_OFF = /[?&]k1226sgk5=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '');
const tough5 = (g) => { if (g && !S5T_OFF) for (const u of g.units) if (u.type !== 'busho') u.takeNonPlayer = 0.3; return g; };
const fighting = (g) => g && !g.routed ? g.units.reduce((n, u) => n + (u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.surrender && !u.downed && !u.woundOut ? 1 : 0), 0) : 0;

export default {
  goal: '本丸へ渡り、最後の根来衆を討て',
  pin: { ...P.hon, label: '本丸' },
  enter(rt, F) {
    // 本丸前から再開した時、後続の味方を閉じた木戸や虎口に残さない。
    breakStruct(rt, F.kido); breakStruct(rt, F.gate);
    F.honEntered = false;
    // 11/28 19:10 UTC クラウド紀州：①の前衛の逃げ残りが本人の後ろで逃げ切れず、本人がそれを追って本丸へ渡らない→ここで外す
    for (const g of [F.front, F.second, F.third]) if (g) for (const u of g.units) if (u.alive && !u.gone && u.fleeing) { try { rt.army.despawn(u); } catch (e) { /* そのまま */ } }
    breakStruct(rt, F.honGate);
    rt.world.addFire(-4, 8.5, { size: 1.6, h: 0.6 }); rt.world.addFire(4, 8.5, { size: 1.4, h: 0.6 });
    if (F.hon && !F.hon.routed && living(F.hon)) F.hon.stay = false; else F.hon = troops(rt, false, '本丸の根来衆', { x: 0, z: 22 }, [{ type: 'ashigaru', n: 8 }, { type: 'gun', n: 3 }, { type: 'samurai', n: 2 }, { type: 'busho', n: 1, o: { name: '大谷左大仁' } }], NEGORO, { aggro: 14 });
    // 11/18 夜50-37：act bot「簡単すぎる・もっと強い奴と斬り合いたい」（侍から受けた傷0・名のある将0）。城主と伝わる大谷左大仁（布陣図の出所）を本丸の守りに立てる
    // 本丸の守りは持ち場を保ちつつ、近づいた寄せ手とは自ら打ち合う。
    F.hon.order = 'attack'; tough5(F.hon); F.s5K0 = rt.stats?.kills || 0;
    for (const u of F.hon.units) if (u.type === 'busho') u.takeNonPlayer = 0.15;   // 12/05 14:30：大谷左大仁も本人の手で討つ（s4 の杉坊の頭と同じ）
    F.honGuns = sentries(rt, '本丸の塀の鉄砲衆', [{ x: -14, z: 9 }, { x: -8, z: 9 }, { x: 8, z: 9 }, { x: 14, z: 9 }], 0.06);
    if (!F.hase || !(F.hase.count > 0)) F.hase = troops(rt, true, '長谷川秀一の手', { x: -4, z: -60 }, [{ type: 'ashigaru', n: 12 }, { type: 'busho', n: 1, o: { name: '長谷川秀一', horse: true, invuln: true } }], { ...HASHIBA, flag: 'toyotomi' }, { free: true });
    // 本丸の門を抜けた寄せ手は持ち場を分け、一点に重なって止まらないようにする。
    const spots = [{ x: 0, z: 16 }, { x: -7, z: 18 }, { x: 7, z: 18 }, { x: 0, z: 22 }];
    [F.friends, F.follow, F.hori, F.hase].forEach((g, i) => { if (g) {
      move(g, spots[i], true);
      g.onArrive = (q) => { if (F.step === 5) { q.order = 'attack'; q.seekRange = Math.max(q.seekRange || 0, 40); } }; // 11/18 夜50-37：着いたまま近い敵（16m）へ20秒動かない侍（act bot 490秒）→ 敵を探す幅を広げる
    } });
    rt.say('羽柴秀次', '本丸の門が焼け落ちた！　堀を越えよ、本丸じゃ！', 3.5);
    reports(rt, [
      [36, '使番', '根来寺から援けは出ませぬ。城の根来衆は、ここで死ぬ気でございます'],
      [55, '組頭', '煙硝蔵がある！　火が入るぞ、蔵に寄るな！'],
      [72, '足軽', '蔵の屋根から煙が出ておる！　皆、離れよ！'],
      // 11/17 コ四：act bot「本丸で45秒なにも起きない」→ 間を埋める声を二つ足す
      [18, '組頭', '本丸の門は抜けた！　残りの根来衆を討て、続け！'],
      [92, '使番', '本丸の守りは、あと少しで崩れまする！'],
      [28, '組頭', '城主の大谷左大仁じゃ！　自ら槍を取って出て来たぞ！'],
    ]);
  },
  tick(rt, dt, t) {
    const F = rt.flags;
    const p = rt.player.u.pos;
    komoru(rt, F);
    // 11/19 06:25 クラウド 紀州の持ち主：act bot の止まり「筒井の寄せ手 ord=move n=1 着いて待つ」(3,-3)＝本丸の前 (0,14) へ歩む下知のまま、
    //   堀と焼けた門の手前で二十秒より長く立った。歩みの下知のまま十秒中心が一歩も動かない寄せ手は、その場から攻めに替える（敵を探す幅四十）
    if ((F.honStuckT = (F.honStuckT || 0) - dt) <= 0) {
      F.honStuckT = 5;
      for (const g of [F.friends, F.follow, F.hori, F.hase]) {
        if (!g || g.order !== 'move' || !(g.count > 0)) continue;
        const c = g.center(); if (!c) continue;
        const w = g._honAt; g._honAt = { x: c.x, z: c.z, n: w && Math.hypot(w.x - c.x, w.z - c.z) < 1 ? w.n + 1 : 0 };
        if (g._honAt.n >= 2) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.seekRange = Math.max(g.seekRange || 0, 40); g._honAt = null; }
      }
    }
    if (p.z > 10 && p.z < 48 && near(rt, P.hon, 20)) F.honEntered = true;
    // 11/17 K358 iMac n-k15：焼けた門の前の瓦礫と堀で本丸の内へ入り切れず、本丸の前で戦い続けて680秒進まなかった（act bot）。150秒を過ぎ、本丸の40m 内で戦っていれば入ったと見る（城外に居るだけでは進まない）
    if (!F.honEntered && t > 150 && near(rt, P.hon, 40)) F.honEntered = true;
    // 11/17 クラウド：外の堀の手前（本丸から46m）で突き続けて600秒止まった（act bot）。240秒を過ぎ、本丸の60m 内まで寄っていれば入ったと見る
    if (!F.honEntered && t > 240 && near(rt, P.hon, 60)) F.honEntered = true;
    // 本丸の足軽が近くの敵を見失って立ち尽くした時は、塀越しを除いて狙い直す。
    if (!F.blown && (F.honIdleT = (F.honIdleT || 0) - dt) <= 0) {
      F.honIdleT = 1;
      for (const u of F.hon.units) {
        if (!u.alive || u.fleeing || u.downed || u.woundOut || u.target?.alive || u.atk || u.type !== 'ashigaru') { u._hiT = null; continue; }
        if (u._hiT == null || Math.hypot(u.pos.x - u._hiX, u.pos.z - u._hiZ) > 0.8) { u._hiX = u.pos.x; u._hiZ = u.pos.z; u._hiT = t; continue; }
        if (t - u._hiT < 6) continue;
        u._hiT = t;
        const e = rt.army.nearestEnemy(u, 30, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !rt.army.wallBetween(u.pos, u.team, o.pos));
        if (e) { u.target = e; u.moveTo = null; u.aiT = 2; }
      }
    }
    // 11/18 クラウド 紀州の持ち主：act bot 542秒★「本丸へ渡り…」のまま45秒なにも起きない（本丸の外で待つと150秒まで何も来ない）。
    //   八十秒を過ぎて本丸へ入っていなければ、本丸の根来衆が一組、本人へ打って出る（史実：最後の一人まで撃って出た）
    if (!F.honEntered && !F.honSally && t > 80) {
      F.honSally = troops(rt, false, '本丸から打って出る根来衆', { x: 0, z: 14 }, [{ type: 'ashigaru', n: 6 }, { type: 'gun', n: 2 }], NEGORO, { free: true, aggro: 20, seek: 30 });
      tough5(F.honSally);
      move(F.honSally, { x: p.x, z: p.z }, true); F.honSally.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; };
      rt.say('組頭', '本丸から打って出て来た！　討って、その足で本丸へ入れ！', 3.5);
    }
    // 打って出た組も門や堀で足を止めたら、その場から敵を探す。
    if ((F.honSallyCheck = (F.honSallyCheck || 0) - dt) <= 0) {
      F.honSallyCheck = 5;
      const g = F.honSally;
      if (g && g.order === 'move' && g.count > 0) {
        const c = g.center();
        if (c) {
          const w = g._honSallyAt;
          g._honSallyAt = { x: c.x, z: c.z, n: w && Math.hypot(w.x - c.x, w.z - c.z) < 1 ? w.n + 1 : 0 };
          if (g._honSallyAt.n >= 2) { g.onArrive = null; g.order = 'attack'; g.dest = null; g.seekRange = Math.max(g.seekRange || 0, 40); g._honSallyAt = null; }
        }
      }
    }
    // 11/18 09:10 クラウド 紀州の持ち主：act bot「簡単すぎる・もっと強い奴と斬り合いたい」（侍から受けた傷0・名のある将0）。
    //   大谷左大仁と本丸の侍は、本人が本丸に入り二十五歩内に居る間、本人へ打ちかかる（足軽は味方と斬り合う）。命が半分を切ったら放す
    if (!F.blown && (F._duelT = (F._duelT || 0) - dt) <= 0) {
      F._duelT = 0.5;
      const me = rt.player.u, on = me.alive && me.hp >= me.maxHp * 0.5;
      for (const u of F.hon?.units || []) {
        if (!u.alive || u.fleeing || u.woundOut || (u.type !== 'samurai' && u.type !== 'busho')) continue;
        const near25 = Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 25;
        if (on && near25) { if (u.target !== me) { u.target = me; u.atk = null; u.aiT = Math.min(u.aiT || 0, 0.3); } }
        else if (u.target === me && !on) { u.target = null; u.aiT = 0; }
      }
    }
    // 11/19 07:10 クラウド 紀州の持ち主：act bot 二戦に一度、本丸の前（1,8）で命四割五分から本丸の塀の鉄砲（八m・一発十三）と本丸の根来衆に重ねて撃たれて440秒で倒れた。
    //   根来寺の物見と同じく、本人の命が三割半を切ったら塀の鉄砲は寄せ手（味方の兵）だけを狙い、命が五割へ戻ったら本人もまた狙う（数・強さは変えない）
    if (F.honGuns && !F.blown) {
      const me = rt.player.u, g = F.honGuns, low = me.alive && me.hp < me.maxHp * 0.35, ok = me.hp > me.maxHp * 0.5;
      if (low && !g.focusOnly) { g.focusOnly = true; for (const u of g.units) if (u.target === me) { u.target = null; u.aiT = 0; } }
      if (g.focusOnly) {
        if (ok || !me.alive) { g.focusOnly = false; g.focus = null; }
        else if (!g.focus?.alive) g.focus = rt.army.nearestEnemy({ pos: { x: 0, z: 9 }, team: 1 }, 30, (o) => !o.isPlayer && !o.isStruct && !o.fleeing) || null;
      }
    }
    smoke(rt, Math.max(0.35, 0.75 - t * 0.004));
    // 11/17 クラウドコ四：本丸の戦いが長く続く間、残りの根来衆の数を右上に出す（act bot「45秒なにも起きない」）
    if (!F.blown && rt.objProgress) rt.objProgress('main', F.honEntered ? `本丸の根来衆 あと${fighting(F.hon) + fighting(F.honSally)}人` : `本丸まで あと${Math.round(Math.hypot(p.x - P.hon.x, p.z - P.hon.z) / 10) * 10}m`);
    // 11/29 07:40 UTC クラウド紀州（K582 関所 --mobile 段5 の止まり 293・335・343秒・探り AB_PROBE）：本丸の根来衆を段の五十四秒で討ち切っても、
    //   八十秒まで蔵の炎上を待ち、本人が本丸で二十秒余り立つだけになった→本丸の衆（打って出た衆も）を討ち切ったら四十秒からでも炎上へ
    let allDown = fighting(F.hon) === 0 && fighting(F.honSally) === 0;
    // 11/29 08:05 UTC クラウド紀州（関所 --mobile 探り）：本丸の衆の一人が焼けた門の外 (1,-22) に離れて立ち、本人は本丸 (0,10) で七十秒待つだけだった→
    //   残りが二人以下で十二秒だれも討たれなければ、討ち切ったと見て炎上へ（残った者は炎上で崩れる・数と刃は同じ）
    { const left = fighting(F.hon) + fighting(F.honSally);
      if (left !== F._honLeft) { F._honLeft = left; F._honLeftT = t; } else if (left <= 2 && t - F._honLeftT >= 12) allDown = true; }
    if (!F.blown && F.honEntered && ((t > 70 && ((broken(F.hon, 0.35) && (S5T_OFF || (rt.stats?.kills || 0) - (F.s5K0 || 0) >= 2)) || t > 95)) || (t > 40 && allDown))) {
      F.blown = t;
      rt.world.addBlaze(P.store.x, P.store.z, { w: 8, d: 6, h: 4, size: 4 });
      rt.world.addFire(P.store.x, P.store.z, { size: 6, h: 3, blackSmoke: true });
      sfx('gun', 1); sfx('taiko', 0.5);
      rt.army.play?.('volley', P.store, 1.6);
      rt.banner('煙硝蔵、炎上', '千石堀城の本丸が崩れる');
      silence(F.honGuns); silence(F.gateGuns); silence(F.wallGuns);
      // 打って出た組も含め、炎上後に残った守り手は崩れる。
      // 門の外に残った組が次の任務まで攻め続け、後ろへ引き戻されるのを防ぐ。
      for (const g of [F.hon, F.honSally]) if (g) {
        g.onArrive = null; g.noRout = false; g.noRally = true;
        g.morale = 0; g.routed = true; g.order = 'flee';
        // 12/12 13:45 UTC クラウド紀州（act bot --mobile 1334 の2戦目「名のある将 本人0/味方1・大谷左大仁 味方78m 待138」）：炎上で崩れて逃げる大谷左大仁を、
        //   本人の八十m 外で味方が四十五秒後にとどめ（army_combat の heroFinishCap）していた。崩れた後の城主は味方の刃では一割五分の手前で止め（手傷で落ちる）、とどめは本人だけ。?k1212otani=0 で前
        if (!/[?&]k1212otani=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '')) for (const u of g.units) if (u.alive && u.type === 'busho') { u.heroReach = 1e4; u.heroWaitS = 1e4; }
      }
      // 11/18 夜50-37（⑥初めての目・401秒の写真）：炎上の時、肩越しの目が味方の幟の林の方を向き、蔵の火が画面に無かった。
      //   本人を一度だけ蔵へ向け（田野の最期の場と同じ手）、勝ちになるまで九秒、火と黒煙を見せる。字は足さない
      { const pl = rt.player, pu = pl.u.pos; pl.yaw = Math.atan2(P.store.x - pu.x, P.store.z - pu.z); pl.camYawOff = 0; pl.lookIdle = 0; }
    }
    return !!F.blown && t - F.blown > 9;
  },
  foes: (rt) => [rt.flags.hon, rt.flags.honSally],
  // 城外に取り残されたまま、刻限だけで勝ちにしない。本丸へ着けば進む。
  max: Infinity,
};
