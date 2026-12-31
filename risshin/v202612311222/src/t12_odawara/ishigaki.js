// ======================================================================
// 小田原征伐　「石垣山の夜の普請」の段（9〜12分）　docs/toyo15_plan_1108.md の 15
// 史実：秀吉は小田原城の南西の笠懸山（石垣山）に、およそ八十日かけて石垣の城を築いた。小田原の側の林を残して普請を隠し、
//   出来上がると一夜で木を伐り払って、城が一夜で現れたように見せた（六月二十六日）。
// 遊び：六月二十五日の夜、石垣山へ歩く。火を焚かずに材木と石を運ぶ人夫の列。北条の物見が山の北の林から忍び寄る。
//   普請を見られないよう物見を退け、翌朝は井伊の陣へ歩いて戻る（城が現れる段へ）。
// 入れ方：b_t12_odawara.js の depthStart の段の並び（夜討ちから退いた後・石垣山の城が現れる段の前）に step(H) を置く。
// ======================================================================
import { K1756OD, odKeep } from './kuzure.js';
import { allyGroup, enemyGroup, nm } from '../bhelp.js';
import { tawara } from '../props.js';
import { sfx } from '../audio.js';
import { k15Fade } from '../oda15_kit.js';
import { OB } from './wide.js';
import { seenSpot } from '../spawn_sight.js';

// 12/25 03 UTC クラウド nan4（K1471）：枝 odawara-1224-2300 の物見の直しは ?try=1 の端末だけで効かせる（?k1224isn=0 で前）
// 12/25 04:40 UTC クラウド nan4（K1471・石垣の段の討0 の根）：下の _leashT は普請場の三十m 外の物見に noTarget を付ける。army_think.js は noTarget の敵の狙いを毎コマ消すので、
//   三十二m で本人へ打ち掛かりに替わった物見が、狙っては消されて行き先の無いまま本人の二十三〜三十m 先に立ち尽くし、時が尽きて退いていた（狙いの付け外しを数えて確かめた）。
//   → 物見は本人の二十六m まで道の下知（path＝脇の味方に掛からず歩く）で寄り、そこで印を外して打ち掛かる。打ち掛かる組は脇の味方より本人を先に狙う（focusMeFirst）。
//   味方は印の付いた物見に手を出さない。数・強さは同じ。?k1225nt=0 で前
const TRY_NT = !(globalThis.__k71off ? globalThis.__k71off('k1225nt') : true);
const TRY_ISN = !(globalThis.__k71off ? globalThis.__k71off('k1224isn') : true);
const WAVES = K1756OD ? [[4, 1], [26, 0], [48, 1], [70, 2]] : [[4, 0], [26, 1], [48, 2], [70, 1]];   // 12/30 K1756-113：早川を渡らず早く着く東の道の組を先に出す（組の数・人数・刻は同じ）
//   // 11/18 cloud-21（司令塔：長さを指示書の15分へ）：物見の間を三十二秒→二十二秒に（数と強さはそのまま）   // [段の始めからの秒, 来る所の番]

export function step(H) {
  const live = (g) => (g ? g.units.filter((u) => u.alive && !u.gone && !u.fleeing).length : 0);
  return {
    kind: 'fight', key: 'ishigaki',
    start(rt, C, m, ctx) {
      const F = rt.flags, W = rt.world;
      C.at = H.FUSHIN; C.goal = H.FUSHIN; C.groups = []; C.scouts = []; C.w = 0;
      // 12/25 09:50 UTC クラウド小田原の一時間の持ち主（K582・石垣の段の本人の討0）：act bot 0943 の POSLOG で、本人は普請場の印 (-63,90) に立ったまま、
      //   北条の物見八人が二十五m 内で番と斬り合う三十秒（440〜473秒）一度も刃を合わせず討0。共通の bot の頭は十四m の外の敵を探さない（botSeek 無し）。
      //   人なら番の所へ寄って加わる：この段の間だけ、物見（この段の組）を二十二m まで探して寄る（普請場の二十四m の守りの輪を出ない幅）。?k1225bk=0 で前
      if (ctx && !(typeof location !== 'undefined' && /[?&]k1225bk=0(&|$)/.test(location.search))) { C._bk = [ctx.botSeek]; ctx.botSeek = 22; C._ctx = ctx; }
      k15Fade(rt, () => {
        F.day = 0.5;
        W.setTime('night', true); W.setRainTarget(0); W.rainLevel = 0;
        H.clearFoes(rt);
        // 11/18 cloud-21：前の段の味方の新手が夜の林の縁に残り、物見を本人の三十歩手前で討ち切っていた。暗転の間に外す（普請の番と手勢だけで守る）
        for (const g of rt.army.groups) if (g.team === 0 && g.name === '味方の新手') for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u);
        // 普請の城は林の向こうで出来かけている（小田原からは林に隠れて見えない）
        // 小田原の側の杉の帯（ichiyajo の wood）は普請場の北の縁に並ぶ。山の上では視点が帯の中に入り真っ暗に写ったので、夜の普請の間だけ隠す
        if (F.ichiya) { F.ichiya.castle.visible = true; F.ichiya.wood.visible = false; }
        // 普請場へは現在地から歩く。日付の暗転でも本人と手勢を移さない。
        // 人夫の列：材木と石を背に、山の道を上り下りする
        C.porters = allyGroup(rt, { faction: 'oda', name: '普請の人夫', anchor: { ...H.FUSHIN }, facing: 0, width: 6, aggro: 0, noRout: true, fullStrength: true, order: 'path',
          path: [[H.FUSHIN.x - 6, H.FUSHIN.z + 10], [H.FUSHIN.x + 4, H.FUSHIN.z - 4]], pathIdx: 0, speed: 1.6, arriveNoncombat: true },
        [{ type: 'porter', n: 12, o: { flag: null, hat: 'none', armor: 0x4a4034, lace: 0x5a4e3c, cloth: 0x6a5a44, haori: null, mon: null } }]);
        for (const u of C.porters.units) u.noTarget = true;
        C.porters.onArrive = (q) => { q.path = q.path.slice().reverse(); q.pathIdx = 0; q.order = 'path'; };
        // 普請の番の豊臣の兵（主人公と共に物見を討つ）
        C.guard = allyGroup(rt, { faction: 'oda', name: '普請の番', anchor: K1756OD ? { x: H.FUSHIN.x - 6, z: H.FUSHIN.z + 6 } : { x: H.FUSHIN.x + 4, z: H.FUSHIN.z - 8 },   /* 12/30：物見の来る北東の角に立ち、本人の八〜十三m 先で物見を全部討っていた（三本とも）。本人の後ろで人夫と石を守る */ facing: 0, width: 6, aggro: 12, noRout: true, fullStrength: true, order: 'hold', seekRange: 10 },
          H.dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }], H.TOYO));
        C.guard.dmgMult = 0.5;   // 番が物見を先に討ち尽くさないよう（本人の斬り合いを残す）
        // 12/05 16:30 UTC クラウド小田原の持ち主：act bot 3戦とも、この段の本人の討ち取り0（物見を討ったのは 普請の番 8〜10・堀秀政の備 3〜6・使番 2）。
        //   物見は普請場の東の麓の堀秀政の陣（海蔵寺・(-46,72)）の前を通り、陣の兵と番に討たれて本人の四十〜五十m 先で尽きた。
        //   夜の陣は火を落として眠っている：この段の間だけ堀の陣は物見に手を出さず（打ち込み一割・追わない）、番の打ち込みも二割に
        C.guard.dmgMult = 0.2; C.guard.seekRange = 6;
        C.soft = [];
        for (const g of rt.army.groups) if (g.team === 0 && g.name && g.name.startsWith('堀') && g.count) {
          // 12/24 14:35 UTC クラウド小田原の一時間の持ち主（K582）：act bot 1425 の POSLOG で、物見が普請場の手前 (-47,70) で「堀の二の手」の八m 内に入り、本人の着く前に尽きた（二の手は暗転の時に普請場の四十五m の外で、眠らせる組から漏れていた）。七十五m まで眠らせる。?k1224isb=0 で前
          const isb = typeof location === 'undefined' || !/[?&]k1224isb=0(&|$)/.test(location.search);
          const c = g.center(); if (Math.hypot(c.x - H.FUSHIN.x, c.z - H.FUSHIN.z) > (isb ? 75 : 45)) continue;
          C.soft.push([g, g.dmgMult, g.peaceful, g.seekRange]); g.dmgMult = 0.1; g.peaceful = true; g.seekRange = 0;
        }
        for (const [dx, dz] of [[-8, 4], [6, 6], [-2, -4]]) rt.scene.add(tawara(W, H.FUSHIN.x + dx, H.FUSHIN.z + dz, 0.4, 5));
      }, '六月二十五日の夜　石垣山', '火を焚かず、城を築く');
      // 11/28 20:30 UTC クラウド小田原の持ち主：act bot（携帯）541秒、手勢の足軽が行き先の八歩手前 (-59,80) で人夫と俵に詰まり、二十秒動かず（隊が着いた扱いにならず move のまま）。着いた扱いを六歩の内に
      // 11/18 iMac の検品（段7の林で本人一人）：普請場へ歩く間、本人の手勢も普請場へ連れて行く（前は陣に残り、夜の林を本人一人で歩いた）
      for (const g of [rt.flags.mine, ...(rt.squadGroups || [])]) if (g && g.count && !g.routed) { g.ai = false; g.order = 'move'; g.dest = { x: H.FUSHIN.x - 4, z: H.FUSHIN.z + 6 }; g.arriveRadius = 6; g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; q.aggro = 12; q.seekRange = 16; }; }
      rt.obj('dp', '石垣山の普請場で、北条の物見を退けて普請を守る', 'main');
      rt.marker('dp', H.FUSHIN, '石垣山の普請場', { h: 3 });
      rt.say('普請の奉行', '火は焚くな。声も立てるな。小田原から見られてはならぬ', 3.6);
      rt.after(4.2, () => rt.say(nm(rt), '林の向こうに……石垣と白い壁。もう城が出来ておる', 3.4));
    },
    tick(rt, C, m, ctx, el, dt = 0) {
      const K1224ISN = TRY_ISN;
      // 物見：山の北の林から三度、少しずつ忍び寄る
      // 11/21 cloud-21（act bot 3回とも：印「石垣山の普請場」に着いて六秒なにも起きない・382〜530秒）：本人が普請場の十m 内に着いた時、
      //   近くに物見がいなければ、次の物見をその場で寄せる（物見の数と強さは同じ・早めるだけ）
      { const pu = rt.player.u.pos;
        if (C.waveStart == null && Math.hypot(pu.x - H.FUSHIN.x, pu.z - H.FUSHIN.z) < 30) C.waveStart = el;
        if (!C.arrSeen && Math.hypot(pu.x - H.FUSHIN.x, pu.z - H.FUSHIN.z) < 10) {
          C.arrSeen = true;
          const busy = C.scouts.some((q) => q.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - pu.x, u.pos.z - pu.z) < 35));
          if (!busy && C.w < WAVES.length) C.adv = Math.max(C.adv || 0, WAVES[C.w][0] - (el - C.waveStart));
        } }
      while (C.waveStart != null && C.w < WAVES.length && el - C.waveStart + (C.adv || 0) >= WAVES[C.w][0]) {
        let from = H.SCOUT_FROM[WAVES[C.w][1]];
        // 12/24 18:20 UTC クラウド小田原の一時間の持ち主（K582・石垣の段の討0）：12/09 K834 の野の広げで物見の生まれが普請場の百二十〜百四十m 先になり、
        //   数える四十五m の外を百m 歩く間に番に討たれるか late で退き、本人の刃に掛からなかった。同じ向きのまま普請場の七十m に寄せて生む（?k1224isn=0 で前）
        //   18:35：四十m では見える所なので guardSpawn が百三十m 先へ移し、組が move のまま着かなかった（POSLOG）。カメラの六十二m＋広がりの外の七十m
        //   18:50：七十m でも guardSpawn が百二十m 先へ移した（カメラが本人の後ろで遠い）→ この組だけ noGuard（林の中の七十m なので目の前には湧かない）
        //   19:00：noGuard でも百二十〜百三十m＝bhelp の hiddenFrom（fixed で無い組の持ち場を見えない所へ移す）が元。fixed と k781solo（波の集めで待たせない）も付ける｜bot 未
        // 12/24 22:50 UTC クラウド小田原の一時間の持ち主（K582）：act bot 2237 の POSLOG で、七十m に寄せても物見は本人の百〜百二十m で生まれ（spawn_hide が端の群れへ移す）、
        //   一・二度目の組は一人（swapFar）、三度目は百m 先で動かず、四度目は着く前に退いた（段の討0）。三つの出所を七十m に寄せた中から今の画面に映らない所を選び、
        //   そこから出す組は端へ移さない（popOk・林の中なので急な湧きは見えない）。全部映る時は今まで通り。?k1224isp=0 で前
        let isp = false;
        const clamp70 = (f) => { const fx = f.x - H.FUSHIN.x, fz = f.z - H.FUSHIN.z, fd = Math.hypot(fx, fz); return fd > 70 ? { x: H.FUSHIN.x + fx / fd * 70, z: H.FUSHIN.z + fz / fd * 70 } : f; };
        if (K1224ISN) {
          from = clamp70(from);
          if (!/[?&]k1224isp=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '')) {
            const cand = [from, ...H.SCOUT_FROM.map(clamp70)];
            const hid = cand.find((f) => !seenSpot(rt, f.x, f.z, 6));
            if (hid) { from = hid; isp = true; }
          }
        }
        const g = enemyGroup(rt, { faction: 'hojo', name: '北条の物見', anchor: { ...from }, ...(K1224ISN ? { noGuard: true, fixed: true, k781solo: true } : {}), ...(isp ? { popOk: true, capKeepWait: true } : {}), facing: Math.atan2(H.FUSHIN.x - from.x, H.FUSHIN.z - from.z), width: 3, aggro: 10, morale: 85, noRout: true,
          order: 'move', dest: { x: H.FUSHIN.x, z: H.FUSHIN.z - 6 }, speed: K1756OD ? 3.8 : 2.6, ...(/[?&]k1224isk=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '') ? {} : { capKeep: C.w >= 2 ? 6 : 4 }) },   // 12/24 11:35 UTC クラウド小田原の一時間の持ち主（K582）：act bot 1105 でこの段の討ち取り0。上限150 で物見が削られて出る。本人が討つ組なので書いた人数を出す（共通の capKeep・崩れの追っ手と同じ。?k1224isk=0 で前）
        H.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: C.w >= 2 ? 5 : 3 }], { ...H.HOJO, flag: null }));   // 11/19 cloud-21：二度目からの物見に弓を足したら、退いた後も帰り道の普請場の東 (-47,80) で本人が千秒止まる回が出た（act bot 3回中1回・1500秒の時切れ）。弓は戻した
        odKeep(g); if (K1756OD) { g.noAI = true; g.k781solo = true; g.paceFree = true; }   // noAI：着くまで共通の促し（lull_push・goal_foe・wave_gather）に下知を替えさせない（着いたら外す）
        // 12/30 K1756-113：間引き（tedoMemCap）と眠らせが、本人へ寄せる物見を一戦に八十回余り外していた。?k1756od=0 で前
        if (isp) g.fixed = false;   // 22:55：持ち場を見えない所へ移す測り（hiddenFrom）は組む時だけ。組んだ後は据えず、本人の二十六m で attack のまま立ち止まらせない
        if (K1756OD) { g.defMultNpc = 6; g.missileCover = 6; }   // 物見は三本とも、本人の八〜十三m 先で味方に討たれ尽くしていた。本人以外から受ける傷を六分の一に（本人の刃はそのまま・共通の口）
        g.dmgMult = 0.55; g.dmgMultPlayer = 0.85;   // 本人へは強く（act bot「21人を無傷で討った」11/18）
        // 11/18 クラウド小田原の持ち主（13:00 JST）：act bot「15分で10人・斬り合う相手が少なくて退屈」。物見は普請の番と手勢にばかり討たれ、
        //   本人の刃に掛からなかった。二度目からの物見は着くと本人へ打ち掛かる（kuzure の追っ手と同じ focus）。三度目からは足軽を一人ずつ増やす
        const hunt = C.w >= 1;
        g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.seekRange = 20; q.aggro = 14; const pu = rt.player.u; if (hunt && pu.alive && Math.hypot(pu.pos.x - q.center().x, pu.pos.z - q.center().z) < 25) q.focus = pu; };
        g.bornEl = el; g.hunt = hunt; g._odaKeep = true; if (TRY_NT) { g.focusMeFirst = true; g.focusMeRange = 40; }   // 出た後も swapFar に抜かせない（H.keep）
        C.scouts.push(g); if (!K1756OD) C.groups.push(g);   // 段の組（共通の「本人へ向かえ」の相手）には、本人の前へ着いてから入れる（道の途中で下知が入れ替わり足が止まる）
        rt.say('普請の番', ['林の中に人影！　北条の物見じゃ。生かして帰すな', 'また来た！　東の沢からじゃ', '三方から来る！　一人も城へ戻すな', '夜明け前の最後の物見じゃ！'][C.w], 3.2);
        C.w++;
      }
      // 11/18 cloud-21：物見は普請の番・手勢と林の縁で斬り合って move のまま着かず、本人へ打ち掛かる onArrive が働かなかった（描かずの通しで段の討ち取り0・近い敵平均59m。kuzure の追っ手と同じ）。出て十二秒で寄せる
      // 前の段から残る味方の新手は、この段では打ち込みを三割に（物見・追っ手を本人の手前で討ち切らない。b_t12_odawara の noRsvStep と対）
      H.keep?.(rt);
      for (const g of rt.army.groups) if (g.team === 0 && g.name === '味方の新手' && !g._dpSoft) { g._dpSoft = true; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.3); }
      // 12/05 16:30 UTC：物見は本人の十四m 内に来るまで、本人の今いる所へ歩いて寄る（attack のままでは近い味方の陣へ掛かり、本人の四十m 先で止まった）。
      //   四秒ごとに行き先を本人へ向け直し、十四m 内で本人へ打ち掛かる
      // 最後の物見も、遠くでは本人の所まで歩いてから打ち掛かる。
      if (!C.withdraw && (C._seekT = (C._seekT || 0) - dt) <= 0) {
        C._seekT = 4; const pu = rt.player.u;
        // 12/30 K1756-113：暗転の後に着いた「堀の二の手」「旗本 二の手」は手を出さない組から漏れ、物見を本人の手前で討っていた。本人の手勢のほかは同じ扱いにする（段の終わりに戻す）
        if (K1756OD) for (const g of rt.army.groups) {
          if (g.team !== 0 || !g.count || g === C.guard || g === C.porters || g === pu.group || g === rt.flags.mine || rt.squadGroups?.includes(g) || C.soft.some((q) => q[0] === g)) continue;
          const c = g.center(); if (Math.hypot(c.x - H.FUSHIN.x, c.z - H.FUSHIN.z) > 60) continue;
          C.soft.push([g, g.dmgMult, g.peaceful, g.seekRange]); g.dmgMult = 0.1; g.peaceful = true; g.seekRange = 0;
        }
        if (pu.alive && Math.hypot(pu.pos.x - H.FUSHIN.x, pu.pos.z - H.FUSHIN.z) < 30) for (const q of C.scouts) {
          if (!live(q) || (q._closed && !C.huntAll)) continue;
          const c = q.center(), d = Math.hypot(pu.pos.x - c.x, pu.pos.z - c.z);
          // 物見が六十m 内まで来ている間は、共通の「百秒だれも前へ来なければ済み」（k1489_task.js の lone）を満たさせない（着く寸前に段が閉じていた）。段の始めから二百秒まで
          if (K1756OD && d < 60 && el < 200 && C.k89 && C.k89.lone > 70) C.k89.lone = 70;
          // 12/24 23:10 UTC クラウド小田原の一時間の持ち主（K582）：act bot 2256 の POSLOG で、三十二m で attack に替えた物見が本人の二十一〜三十二m で六十秒立ち止まった（seekRange 二十m の外の focus は追わない）。打ち掛かりの探りを四十m に（?k1224iss=0 で前）
          const ISS0 = /[?&]k1224iss=0(&|$)/.test(typeof location !== 'undefined' ? location.search : '');
          // 12/24 18:50：物見が本人の二十七〜三十一m で move のまま止まった（普請場の俵・石の間・POSLOG）。三十二m 内で打ち掛かる（?k1224isn=0 で前の十四m）
          if (TRY_NT) {
            C._seekT = 1;
            // 12/30 K1756-113：共通の促し（k1489_task.js call）が「打ち掛かれ」に替えた下知を、ここが毎秒「道を行け」へ戻し、下知の合図が五十回余り出直して足が止まっていた。
            //   段の組には十一m 内へ着いてから入れ、そこからは打ち掛からせたままにする
            // 普請場の柵囲い（x-56〜-46・z87〜95）が本人との間にある間は、その北西の角の外 (-60,82) を回る（柵の手前 (-36,85) で的を付けられず立ち止まっていた）
            const saku = K1756OD && rt.army.wallBetween(c, q.team, pu.pos);
            // 番の者と体が当たって三十二m 内で五秒立ち止まった組も、そこから打ち掛からせる（(-47,80) で百秒立っていた）
            if (K1756OD) { const w = q._odAt; if (w && d < 32 && Math.hypot(w.x - c.x, w.z - c.z) < 0.8) q._odStill = (q._odStill || 0) + 1; else { q._odStill = 0; q._odAt = { x: c.x, z: c.z }; } }
            if (K1756OD && (!saku || q._odStill >= 5) && (d < 11 || q._odStill >= 5 || C.groups.includes(q))) {
              if (!C.groups.includes(q)) C.groups.push(q);
              if (!q._closed || q.focus !== pu) { q._closed = true; q._odC ??= el; q.noAI = false; q.onArrive = null; q.order = 'attack'; q.seekRange = 60; q.aggro = 14; q.focus = pu; }
              continue;
            }
            // 行き先を書き直すたびに下知の合図が出直して足が止まるので、本人が六m より動いた時だけ書き直す
            if (d >= 26 || K1756OD) { const w = q._seekTo; if (!w || q.order !== 'path' || Math.hypot(w.x - pu.pos.x, w.z - pu.pos.z) > 6) { q._seekTo = { x: pu.pos.x, z: pu.pos.z }; q.onArrive = null; q.focus = null; q.order = 'path'; q.path = K1756OD && c.x > -56 ? [[-60, 82], [pu.pos.x, pu.pos.z]] : [[pu.pos.x, pu.pos.z]]; q.pathIdx = 0; q.speed = K1756OD ? 3.8 : 3.2; } continue; }
          }
          if (d < (K1224ISN ? 32 : 14)) { q._closed = true; q.onArrive = null; q.order = 'attack'; q.seekRange = K1224ISN && !ISS0 ? 40 : 20; q.aggro = 14; q.focus = pu; continue; }
          q.onArrive = null; q.order = 'move'; q.dest = { x: pu.pos.x, z: pu.pos.z }; q.focus = null;
        }
      }
      // 12/05 18:10 UTC クラウド小田原の持ち主（17:50 の残り）：物見が早川の岸 (-9〜-45,35〜48) で move のまま四十〜六十秒止まった。
      //   普請の番・堀の陣・名無しの味方が物見を岸まで追って斬り合っていた（u.target が味方・間合い1〜3m）。
      //   普請場の三十m の外（かつ本人の十六m の外）にいる物見には、味方は手を出さず（狙いから外す）、物見も味方と斬り合わずに本人の所へ上がる
      if (!C.withdraw && (C._leashT = (C._leashT || 0) - dt) <= 0) {
        C._leashT = 0.5; const pu = rt.player.u;
        // 眠らせるのは暗転の時に近くに居た堀の組だけだったので、後から来た組（堀秀政の備・二の手）が打ち掛かる物見を本人の前で討っていた。段の間は九十m 内の堀の組を眠らせ続ける（end で戻す）
        if (TRY_NT && C.soft) for (const g of rt.army.groups) if (g.team === 0 && g.name && g.name.startsWith('堀') && g.count && !g.isPlayerSquad) {
          if (!C.soft.some((q) => q[0] === g)) { const c = g.center(); if (Math.hypot(c.x - H.FUSHIN.x, c.z - H.FUSHIN.z) > 90) continue; C.soft.push([g, g.dmgMult, g.peaceful, g.seekRange]); }
          g.dmgMult = 0.05; g.peaceful = true; g.seekRange = 0;
        }
        for (const q of C.scouts) for (const u of q.units) {
          if (!u.alive || u.gone) continue;
          const far = K1756OD ? !(q._closed && el - (q._odC ?? el) >= 10) && !(pu.alive && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 5) : (TRY_NT ? !q._closed : Math.hypot(u.pos.x - H.FUSHIN.x, u.pos.z - H.FUSHIN.z) > 30) && !(pu.alive && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < (TRY_NT ? 28 : 16));
          u.noTarget = far;
          if (far && u.target && u.target.team === 0 && !u.target.isPlayer) { u.target = null; u.atk = null; }
        }
        for (const g of rt.army.groups) if (g.team === 0 && g.count && !g.isPlayerSquad && g !== rt.flags.mine) for (const u of g.units) {
          if (u.alive && u.target && u.target.noTarget && u.target.team === 1) { u.target = null; u.atk = null; }
        }
      }
      if (!C.withdraw) for (const q of C.scouts) if (!TRY_NT && q.onArrive && el - q.bornEl > 12) {
        q.onArrive = null; q.order = 'attack'; q.seekRange = 40; q.aggro = 14;
        const pu = rt.player.u; if (q.hunt && pu.alive && Math.hypot(pu.pos.x - H.FUSHIN.x, pu.pos.z - H.FUSHIN.z) < 30) q.focus = pu;
      }
      // 11/29 05:50 UTC クラウド小田原の持ち主：せっかち bot 3戦に1回ずつ、この段の終わり近くで「60秒 札が変わらず三十歩内に敵もいない」（387・419・439・455秒から）。
      //   最後の物見が出て二十秒経てば、残る物見は番と斬り合うのを止め、本人へ寄せる（数と強さはそのまま）
      if (!TRY_NT && !C.withdraw && !C.huntAll && C.w >= WAVES.length && el - C.waveStart + (C.adv || 0) > WAVES[WAVES.length - 1][0] + 20) {
        C.huntAll = true; const pu = rt.player.u;
        if (pu.alive) for (const q of C.scouts) if (live(q) > 0) {
          q.onArrive = null; q._closed = false;
          q.order = 'move'; q.dest = { x: pu.pos.x, z: pu.pos.z }; q.focus = null;
        }
      }
      // 11/19 05:15 UTC クラウド小田原の持ち主：act bot 491〜703秒、普請の人夫が道の端 (-69,90) で「着いて待つ」のまま止まった（列の誰かが石・俵の際で持ち場へ寄り切れず、着いた事にならない）。
      //   道の端に三秒いれば着いた事にして、折り返して歩かせる
      { const P = C.porters; if (P && P.order === 'path' && P.path && P.pathIdx >= P.path.length) { P._endT = (P._endT || 0) + dt; if (P._endT > 3) { P._endT = 0; P.path = P.path.slice().reverse(); P.pathIdx = 0; } } else if (P) P._endT = 0; }
      rt.objProgress('dp', '');
      // 主な物見を退けるか、現地で夜明けまで守れば、残兵には撤退の下知が出る。
      // 命を消して全滅にせず、生きたまま林へ退かせる。
      // 普請場の周囲で物見と戦う間も持ち場を守った時間に含める。
      const near = Math.hypot(rt.player.u.pos.x - H.FUSHIN.x, rt.player.u.pos.z - H.FUSHIN.z) < 24;
      if (near && C.arrivedAt == null) C.arrivedAt = el;
      // 11/21 04:30 UTC クラウド小田原の持ち主：act bot 406・416秒、暗転の間に印の十一歩の外で止まり、明けてから普請場の印に着いても六秒なにも起きなかった（二本とも）。
      //   暗転が明けた後に印の十歩内へ入ったら、物見の来る向きを番が一言告げる（一度だけ）
      if (!C.arrSaid && el > 3.5 && Math.hypot(rt.player.u.pos.x - H.FUSHIN.x, rt.player.u.pos.z - H.FUSHIN.z) < 10) {
        C.arrSaid = true;
        rt.say('普請の番', C.w >= 2 ? '物見は林の縁におる。番と並んで、石場を守れ' : '北の林の道から来る。俵の陰で待ち受けよ', 3.2);
      }
      // 陣を離れて待った時間は、普請を守った時間に含めない。
      if (near && rt.player.u.alive !== false) C.guardHold = (C.guardHold || 0) + dt;
      // 12/24 17:25 UTC クラウド小田原の一時間の持ち主（K582）：act bot 1715 でこの段が五十七秒で閉じ討0（14:40 の二本も五十八秒）。12/09 K834 で野を 1.36 倍に広げてから、
      //   物見の出る所（SCOUT_FROM）が普請場から五十〜五十五m になり、数える四十五m の外で生まれて「残り0」と見なされ、最後の物見が出た途端に段が閉じていた。数える輪を広げた倍に合わせる（?k1224isr=0 で前）
      const remR = !TRY_ISN || /[?&]k1224isr=0(&|$)/.test(location.search) ? 45 : Math.max(200, 45 * OB.k + 8);   // 17:30：POSLOG で物見は普請場の百二十〜百四十m で生まれていた（四十五m も六十九m も外）。林で詰まる残りは下の late（守って六十秒・最後の物見から六十秒で退かせる）が閉じるので、遠くの物見も数える
      let total = 0, remaining = 0;
      for (const g of C.scouts) {
        total += g.units.length;
        for (const u of g.units) {
          if (u.alive && !u.gone && !u.fleeing && Math.hypot(u.pos.x - H.FUSHIN.x, u.pos.z - H.FUSHIN.z) < remR) remaining++;
        }
      }
      // 物見を追って持ち場を離れた時は、守りの残り時間を進められる場所を示す。
      // 遠くで詰まった物見を追い続けても普請を守ったことにはならない。
      // 最後の物見を待つ間も、追い過ぎれば守る時間が進まない。
      // 持ち場を離れて十秒後から戻り先を示し、物見はそのまま攻めて来る。
      C.awayHold = near ? 0 : (C.awayHold || 0) + dt;
      if (!near && ((C.arrivedAt != null && C.awayHold >= 10) || (C.w >= WAVES.length && (remaining === 0 || C.withdraw || el - C.scouts[C.scouts.length - 1].bornEl >= 30)))) {
        C.goal = H.FUSHIN;
        if (!C.returnMarked) {
          C.returnMarked = true;
          rt.unmark('dp');
          rt.marker('dp', H.FUSHIN, '石垣山の普請場', { h: 3 });
        }
        rt.objProgress('dp', '石垣山の普請場へ戻り、普請を守れ');
      } else if (near) C.returnMarked = false;
      // 11/28 クラウド小田原の持ち主：act bot 2戦目で324秒から1500秒までこの段のまま失敗（任務失敗）。描かずの probe で、物見の一部が
      //   普請場から六十〜八十歩離れた林の外 (-18,20)・(-4,75) で move のまま着かずに残り、残りの数が0にならなかった。
      //   普請場の四十五歩内にいる物見だけを数え、最後の物見から百五十秒（段の始めから二百二十秒）経てば、本人の居場所によらず物見を退かせる
      // 11/29 06:15 UTC クラウド小田原の持ち主（K564 の流れ・戦が十五分・せっかち bot のこの段の終わりの六十秒の空き）：最後の物見から九十秒で退かせる（百五十秒→九十秒）・番と並んで守る刻も百→八十秒
      // 最後の物見が出た時刻を基準にする。早着で繰り上げた場合も、
      // それまで守った時間だけで最後の物見を出現直後に退かせない。
      const lastWaveT = C.scouts.length ? C.scouts[C.scouts.length - 1].bornEl : el;
      // 最後の物見からの時間と、実際に普請場を守った時間を数える。
      // 林の外で動けない残兵を待ち続けず、持ち場を守らずに済ませない。
      const late = C.arrivedAt != null && C.guardHold >= 60 && el - lastWaveT >= 60;
      // 12/24 21:10 UTC クラウド小田原の一時間の持ち主（K582・石垣の段の討0）：act bot 2056 でこの段が六十秒（415→475秒）で閉じ討0。
      //   本人が早く着くと波が繰り上がり、守った刻六十秒が先に満ちて、最後の物見が出て二十秒＝七十m を歩き切る前に退いていた。最後の物見から四十秒は待つ（?k1224isw=0 で前の二十秒）
      const wdWait = !TRY_ISN || /[?&]k1224isw=0(&|$)/.test(location.search) ? 20 : 40;
      // 12/30 K1756-113：この段は本人が二人退けるまで進まない（K1489）のに、守って六十秒で物見が全部林へ退き、相手のいない普請場で百秒余り待った。
      //   本人が二人退けるまでは退かせず、本人へ寄せ続ける
      const owed = K1756OD && (C.guardHold || 0) < 180 && (rt.stats?.kills || 0) - (C.k0 || 0) < 2;   // 三分守れば退く（上限。odawara-objectives の試し）
      if (!C.withdraw && C.w >= WAVES.length && ((near && remaining > 0 &&
          (remaining <= total * 0.2 || (!owed && C.guardHold >= 60 && el - lastWaveT >= wdWait))) || (!owed && late))) {
        C.withdraw = true; C.wdEl = el;
        for (const g of C.scouts) {
          g.order = 'move'; g.dest = { ...H.SCOUT_FROM[1] }; g.speed = 3;
          g.onArrive = null; g.aggro = 0; g.seekRange = 0; g.focus = null; g.peaceful = true; g.noAI = true; g.ai = false;
          for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.atk = null; u.swing = null; u.bind = null; }
        }
        rt.say('北条の物見', '夜が明ける。林へ引け！', 3);
      }
      // 物見が到着前に番に討たれても、本人が普請場を守る時間を残す。
      const done = C.arrivedAt != null && C.guardHold >= 20 && C.w >= WAVES.length && (remaining === 0 || C.withdraw);
      // 全ての物見を退けた場合も、追って林へ出たままなら二十秒後に段を閉じる。
      if (done && C.doneSeen == null) C.doneSeen = el;
      if (done && !C.done && (near || el - C.doneSeen > 20)) {
        C.done = el;
        rt.say('普請の番', '物見を退けた。普請は守り通したぞ', 3.6);
        rt.after(4, () => rt.say('普請の奉行', '夜のうちに林を伐る。夜が明けたら、城が姿を見せるぞ', 3.6));
      }
      return !!C.done && el - C.done > 8.5;
    },
    end(rt, C) {
      if (C._bk && C._ctx) C._ctx.botSeek = C._bk[0];
      for (const [g, dm, pc, sr] of C.soft || []) { g.dmgMult = dm; g.peaceful = pc; g.seekRange = sr; }
      rt.objDone('dp');
      rt.unmark('dp');
      rt.award((t) => t.side.push('石垣山の普請を北条の物見から守った'), '石垣山の普請を守った');
      // 日付だけを暗転で進める。城が現れる段では井伊の陣へ歩いて戻る。
      k15Fade(rt, () => {
        // 翌日へ移る暗転の中で退場させ、目の前の生存者を消さない。
        for (const g of [...C.scouts, C.porters, C.guard]) if (g) for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u);
        // 次の段が既に林を伐っている場合もあるため、遅れて林を戻さない。
        // 次の段の行き先の印に従い、井伊の陣へ歩いて戻る。
      });
    },
  };
}
