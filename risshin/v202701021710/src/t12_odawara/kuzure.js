// ======================================================================
// 小田原征伐　「城の心が折れる」の段（12〜14分）　docs/toyo15_plan_1108.md の 15
// 史実：六月二十六日に石垣山の城が姿を見せると、籠もる北条方の心は大きく揺れた。同じ頃、関東の支城は次々に落ち（山中は三月、
//   鉢形は六月十四日、八王子は二十三日、韮山は二十四日に開城）、城から逃げ出す者や内通する者が出始めた。忍城はなお囲みの中。
// 遊び：石垣山の城が現れた朝、総構えの土塁の上の北条の兵が騒ぐ。使番が支城の落城を次々に伝える。
//   山王口から逃げ出した北条の兵が山王川の岸へ降りに来る。追って出た北条の追っ手を岸で討ち、逃げて来た者を迎える。
// 入れ方：b_t12_odawara.js の depthStart の段の並び（城が現れる段の後・包囲の陣を回る段の前）に step(H) を置く。
// ======================================================================
import { enemyGroup, nm } from '../bhelp.js';
import { sfx } from '../audio.js';
import { inFrameSpot } from '../spawn_sight.js';

// 12/30 クラウド aimi（K1756-113）：追っ手の生まれ所。描かずの記録で、木戸の前（本人の十m 先）に組むと、共通の「目の前に湧かせない」（bhelp.js K1228①）が
//   百m 先の東の浜 (196,13) へ移し、城の追っ手が海の側から来た。しかも書いた 9〜11 人が上限と間引きで二〜三人になり、岸の本人は百秒余り待つだけだった。
//   → 本丸の側の道（本人から八十m より遠く・画面に映らない所）に組み、山王口・篠曲輪の木戸を通って岸へ駆けさせる。書いた人数は外させない。数・強さは同じ。?k1756od=0 で前
export const K1756OD = !(typeof location !== 'undefined' && /[?&]k1756od=0(&|$)/.test(location.search));
export const odKeep = (g) => { if (g && K1756OD) { g.noMemCut = true; g.noSleepFar = true; g._rfNoSleep = true; } return g; };
const OD_FROM = [[80, -150], [78, 6], [80, -162], [74, 14], [52, -100], [44, -104], [58, -24], [52, -14], [20, -84], [4, -80], [-14, -78], [-30, -74]], OD_WAY = [[84, -62], [96.5, -62], [110, -64], [116, -64], [122, -64]];
function odFrom(rt) {
  const P = rt.player.u.pos;
  for (const [x, z] of OD_FROM) if (Math.hypot(x - P.x, z - P.z) >= 80 && rt.world.walkable?.(x, z) !== false && !inFrameSpot(rt, x, z, 14)) return { x, z };
  return null;
}

// 12/19 21:00 UTC クラウド 小田原の持ち主（act bot 1805・この段の本人の討ち取り0・「斬り合う相手が少なくて退屈」）：描かずの照らし（本人が岸 (136,-78) に立ったまま）で、
//   木戸から出た追っ手の四組は山王川の西の縁 (123〜126,-63〜-69) で足が止まり、要（anchor）だけが東の岸へ進んでも兵は川を越えなかった
//   （的を外す・peaceful・駆け足・渡れる深さ 1.05・岸の組を待たせる、を足しても同じ）。追っ手は木戸から打って出て逃げる者を討つ筋なので、
//   討ち合う岸を川の西の岸（木戸の前の南・堀と川の間の乾いた所 (122,-71)）に移し、本人がそこで追っ手を迎え討つ。?k1219kzw=0 で前（東の岸）
const KZL = typeof location === 'undefined' || !/[?&]k1225kzl=0(&|$)/.test(location.search);
const KZD = typeof location === 'undefined' || !/[?&]k1226kzd=0(&|$)/.test(location.search);
const KZW = typeof location === 'undefined' || !/[?&]k1219kzw=0(&|$)/.test(location.search);
export function step(H0) {
  const H = KZW ? { ...H0, BANK: { x: 122, z: -71 } } : H0;
  const live = (g) => { let n = 0; if (g) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing) n++; return n; };
  return {
    kind: 'fight', key: 'kuzure',
    start(rt, C, m, ctx) {
      C.at = H.BANK; C.goal = H.BANK; C.groups = []; C.chasers = []; C.say = 0; C.runners = [];
      rt.obj('dp', '山王川の岸で、逃げて来る兵の追っ手を討て', 'main');
      // 11/18 22:25 UTC クラウド小田原の持ち主：描かずの通しで、追っ手は木戸の前 (112〜118,-67) で井伊の足軽と斬り合ったまま岸へ来ず、
      //   本人は岸 (137,-78) で百秒立つだけ（act bot の段の討ち取り0が二本続いた）。追っ手が本人から十二歩より遠い間は、印を追っ手へ向ける（曲輪の内へは入れない：木戸の前で止める）
      const foe = () => { const pu = rt.player.u; let best = null, bd = 1e9; for (const g of (K1756OD ? C.chasers : C.groups)) { if (!g.chaser || live(g) === 0 || (KSPIN && g.dash)) continue; const c = nearU(g, pu); if (Math.hypot(c.x - H.BANK.x, c.z - H.BANK.z) > 40) continue; const d = Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z); if (d < bd) { bd = d; best = c; } } return best && bd > 12 ? best : null; };
      rt.marker('dp', () => { const c = foe(); return c ? { x: Math.max(H.KIDO_F.x + 1, c.x), z: c.z } : H.BANK; }, () => foe() ? '北条の追っ手' : '山王川の岸', { h: 3 });
      rt.army.play('eshout', H.SANNO_IN, 1.2);
      // 11/18 cloud-21：岸と木戸の間に残る味方の新手が追っ手を本人の十四歩手前で受け止め、描かずの通しで本人の討ち取り0だった。岸の後ろ（東）へ下げて控えさせる
      let k = 0;
      for (const g of rt.army.groups) if (g.team === 0 && g.name === '味方の新手' && g.count && Math.hypot(g.center().x - H.BANK.x, g.center().z - H.BANK.z) < 40) {
        g.order = 'move'; g.dest = { x: H.BANK.x + 16 + (k % 2) * 4, z: H.BANK.z - 8 + k * 6 }; g.aggro = 4; g.seekRange = 4; g.focus = null; k++;
        g.onArrive = (q) => { q.onArrive = null; q.order = 'hold'; };
        for (const u of g.units) { u.target = null; u.atk = null; }
      }
      // 12/19 20:50 UTC クラウド 小田原の持ち主：描かずの照らし（本人が岸に立ったまま）で、岸に布陣した徳川の先手（北 六・持ち場 (130,-82)）が
      //   木戸の前 (124,-66) まで川を越えて出て、木戸を出た追っ手と組み合い、本人の前を通さなかった（本人の討ち取り0）。この段の間だけ岸の組は持ち場で待つ（end で戻す）
      for (const g of rt.army.groups) if (g.team === 0 && g.count && !g.isPlayerSquad && g !== rt.player.u.group && g.name !== '味方の新手' && g._kzSk == null && Math.hypot(g.anchor.x - H.BANK.x, g.anchor.z - H.BANK.z) < 24) {
        g._kzSk = [g.seekRange, g.aggro]; g.seekRange = 4; g.aggro = 4; (C.bankG ||= []).push(g);
        for (const u of g.units) if (u.alive && u.target && u.target.team !== 0) { u.target = null; u.atk = null; }
      }
      // 12/23 18:20 UTC クラウド小田原の一時間の持ち主（K582）：act bot 描かず --mobile 1807 が 471秒にこの段の岸 (126,-70) で倒れた（受けた傷 追っ手81・篠曲輪の二番手43・三番手29）。
      //   打って出の段（103〜178秒）で崩れずに残った篠曲輪の二番手・三番手が二百六十秒たっても木戸の前に立ち、追っ手（本人への刃 0.6 倍）と一緒に本人を囲んでいた。
      //   この段の敵は追っ手だけにする：打って出の組の残りは、本人から八歩より遠ければ城へ退かせ（消す）、近ければ木戸へ逃がす。?k1223kz3=0 で前
      if (typeof location === 'undefined' || !/[?&]k1223kz3=0(&|$)/.test(location.search)) {
        const P = rt.player.u.pos;
        for (const u of rt.army.units.slice()) {
          if (u.team !== 1 || !u.alive || u.gone || !/^篠曲輪の(侍|二番手|三番手)$|^篠曲輪から打って出た北条勢$|^堀の前の北条の番$/.test(u.group?.name || '')) continue;
          // 12/25 17:05 UTC クラウド小田原の一時間の持ち主（K582）：act bot 1654 の一戦目が 593秒にこの段で倒れた（受けた刃 追っ手134・篠曲輪の二番手74）。
          //   八歩内で逃がした二番手は fleeing だけで、組の立て直し（rally）で戻って追っ手と一緒に本人を囲んだ。八歩内の者も共通の退く者（k153Leave：狙われず本人から離れ、画面の外で外す）へ移す。?k1225kzl=0 で前
          if (Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 8) rt.army.despawn(u);
          else if (KZL && rt.army.k153Leave?.(u)) { /* 退く者へ */ }
          else { u.fleeing = true; u.fleeT = rt.army.time; u.target = null; u.atk = null; u.swing = null; u.bind = null; }
        }
      }
      // 11/18 クラウド小田原の持ち主：城が現れる段（castleReveal）の後に置いた。驚きの声と支城の知らせはその段と shijo の段で済んでいるので繰り返さない
      rt.say('井伊の足軽', '山王口が騒がしい……城から人が降りて来るぞ！', 3.4);
    },
    tick(rt, C, m, ctx, el, dt = 1 / 30) {
      C.el = el; H.keep?.(rt);
      const line = (t, f) => { if (el >= t && C.say < t) { C.say = t; f(); } };
      line(4.5, () => rt.say('井伊直政', '山の上の城を見て、城の中の者の心が折れ始めたな', 3.4));
      line(10, () => rt.say('井伊直政', '逃げて来る者は討つな。追って来る城の者だけを岸で討て', 3.6));
      // 逃げ出す北条の兵（降りに来る。槍を伏せる）と、追って出た北条の追っ手
      // 11/18 クラウド小田原の持ち主（13:45 JST）：act bot の討ち取りが流しごとに6〜33とぶれる（低い時は追っ手を井伊の足軽に取られる）→ 一組目の追っ手も岸で本人へ打ち掛かる
      // 11/18 22:20 UTC クラウド小田原の持ち主：act bot 5本のうち2本で本人の討ち取り0。前の段（城が現れた朝）の印が山の上の城を指し、
      //   本人が陣から石垣山の方へ百歩余り歩いた所で段が替わり、岸へ戻る前に一組目が出て、本人を狙う向き（focus）を付けられず井伊の足軽に討たれ尽くした。
      //   一組目は本人が岸の二十五歩内に来てから出す（長くて五十秒待つ）。二組目からは一組目の時から数える
      const pu0 = rt.player.u, atBank = Math.hypot(pu0.pos.x - H.BANK.x, pu0.pos.z - H.BANK.z) < 25;
      // 12/05 06:40 UTC クラウド小田原の持ち主（K582 戦の長さ）：act bot で段の始めの二十秒、岸に着いた本人の前に敵も一言も無かった（538〜559秒）。直政の二言目（十秒）の後に一組目を出す
      if (!C.r1 && el > (K1756OD ? 3 : 11) && (atBank || el > 50)) { C.r1 = el; runners(rt, C, H, 0, true); rt.flags.kuzureLog = { r1: Math.round(el), d0: Math.round(Math.hypot(pu0.pos.x - H.BANK.x, pu0.pos.z - H.BANK.z)), k0: rt.stats?.kills ?? -1 }; }
      const r0 = C.r1 || 1e9;
      // 12/05 07:10 UTC クラウド小田原の持ち主（K582 戦の長さ・崩れの段 130〜146秒）：組の間を二十二秒→十六秒、四組目から済みまでの打ち切りを四十五→三十五秒に（数と強さはそのまま）
      if (!C.r2 && el > r0 + 16) { C.r2 = true; runners(rt, C, H, 1); }
      if (!C.r3 && el > r0 + 32) { C.r3 = true; runners(rt, C, H, 0, true); }
      // 11/18 夜50-43（act bot 6遊びで討ち取り5〜22・「斬り合う相手が少ない」）：城の割れが広がり、四組目の追っ手が岸の本人へ打ち掛かる
      if (!C.r4 && el > r0 + 48)   /* 11/18 cloud-21（司令塔：長さを15分へ）：組の間を三十秒→二十二秒に（数と強さはそのまま） */  { C.r4 = el; runners(rt, C, H, 1, true, true); }
      // 逃げて来た者は岸に着くと座って槍を伏せる
      for (const g of C.runners) if (!g.sat && Math.hypot(g.center().x - H.BANK.x, g.center().z - H.BANK.z) < 7) { g.sat = true; for (const u of g.units) if (u.alive) u._crouch = true; rt.say('逃げて来た北条の兵', 'お助けを……城の中は、もう皆、戦う気がござらぬ', 3.6); }
      const chasers = C.chasers;
      // 11/18 cloud-21：追っ手は岸の手前（木戸の外）で井伊の足軽と斬り合って move のまま着かず、本人へ打ち掛かる onArrive が一度も働かなかった（描かずの通しで四組とも）。岸から十八歩に入れば着いた事にする
      //   描かずの通しで追っ手は木戸の外 (84〜110,-62) で足を止め、岸 (136,-78) の本人から三十〜五十歩離れて斬り合っていた（写真は岸の前が空）→ 出て十二秒で岸へ駆け、本人へ打ち掛かる組は本人を的にする
      // 前の段から残る味方の新手は、この段では打ち込みを三割に（物見・追っ手を本人の手前で討ち切らない。b_t12_odawara の noRsvStep と対）
      for (const g of rt.army.groups) if (g.team === 0 && g.name === '味方の新手' && !g._dpSoft) { g._dpSoft = true; g.dmgMult = Math.min(g.dmgMult ?? 1, 0.3); }
      // 11/19 01:20 UTC クラウド小田原の持ち主：act bot（描かずの位置の記録）で、追っ手が木戸の前 (123〜126,-67) で井伊の足軽と斬り合って討ち切られ、
      //   岸の本人の段の討ち取りが2（もう一本は19）。木戸の三十歩内の味方の組も、この段の間だけ打ち込みを四割に（斬り合いの絵は残す。end で戻す）
      for (const g of rt.army.groups) if (g.team === 0 && g._kzDm == null && g.name !== '味方の新手' && g !== rt.player.u.group && g.count && Math.hypot(g.center().x - H.KIDO_F.x, g.center().z - H.KIDO_F.z) < 30) { g._kzDm = g.dmgMult ?? 1; g.dmgMult = Math.min(g._kzDm, 0.4); (C.soft ||= []).push(g); }
      // 12/19 18:45 UTC クラウド 小田原の持ち主：木戸の前 (119,-66) は岸から二十歩で、十八歩の「着いた」に出て一歩で入り、追っ手は木戸の前で井伊の足軽へ打ち掛かって五秒で七人討たれていた
      //   （描かずの通し FULL=1：本人は岸で九十秒待ち、四組とも岸へ来ない）。?k1219kzw の間は、岸の八歩に入るまで（長くて十二秒）道の味方と斬り合わず駆ける（runners の noTarget）
      for (const q of chasers) if (q.onArrive && (Math.hypot(q.center().x - H.BANK.x, q.center().z - H.BANK.z) < (q.dash ? (q._od ? 12 : 8) : 18) || el - q.bornEl > (q._od ? 60 : 12))) {
        if (q.dash) { q.dash = false; for (const u of q.units) if (u._kzDash) { u._kzDash = false; if (u.alive && !u.dying && !u.woundOut && !u.downed) u.noTarget = false; } }
        q.onArrive = null; q.order = 'attack'; q.seekRange = 40; q.aggro = 14; if (q._od) q.noAI = false; if (!C.groups.includes(q)) C.groups.push(q);
        const pu = rt.player.u; if (q.hunt && pu.alive && Math.hypot(pu.pos.x - H.BANK.x, pu.pos.z - H.BANK.z) < 30) q.focus = pu;
      }
      // 着いた時に本人が遠くて的を付けなかった組も、本人が二十五歩内に来たら本人へ打ち掛かる
      // 12/23 14:35 UTC クラウド小田原の一時間の持ち主（K582）：act bot --mobile 1411 の一戦目が 478秒に倒れた＝本人が東 (162,-84) から命百のまま岸へ戻ると、
      //   先に岸へ着いて的を付けずにいた二組が同じコマに本人を的に取り、囲まれて三秒で命百→0（足軽35・侍42 を一秒に）。二十五歩に入った時に的を付けるのは一組ずつ（前の組が崩れたら次）。?k1223kz1=0 で前
      { const pu = rt.player.u, one = typeof location === 'undefined' || !/[?&]k1223kz1=0(&|$)/.test(location.search);
        if (pu.alive) for (const q of chasers) if (q.hunt && !q.onArrive && !q.focus && live(q) && Math.hypot(pu.pos.x - q.center().x, pu.pos.z - q.center().z) < 25) {
          if (one && chasers.some((o) => o !== q && o.focus === pu && live(o))) break;
          q.focus = pu;
        } }
      // 11/18 23:45 UTC の残り（act bot 791秒：印「北条の追っ手」に着いて6秒なにも起きない）＝印は木戸の前で止め、追っ手は木戸の内で井伊の足軽と斬り合っていた。
      //   印の二歩半の内に一秒半立てば、近い追っ手の組が本人へ打って出る（一言）
      { const pu = rt.player.u, fc = foeAt(C, H, pu, live), mp = fc ? { x: Math.max(H.KIDO_F.x + 1, fc.c.x), z: fc.c.z } : null;
        // 11/19 00:25 UTC：act bot 804秒、本人は岸 (139,-78) に立ったまま、印の追っ手は川向こう (125,-68) で井伊の足軽と斬り合い六秒なにも起きない。
        //   印が追っ手を指す間に本人が三歩の内で四秒動かなければ、同じく追っ手が本人へ打って出る
        const still = C.stillP && Math.hypot(pu.pos.x - C.stillP.x, pu.pos.z - C.stillP.z) < 3;
        if (!still) C.stillP = { x: pu.pos.x, z: pu.pos.z };
        C.stillT = mp && still ? (C.stillT || 0) + dt : 0;
        C.pinT = mp && pu.alive && (Math.hypot(pu.pos.x - mp.x, pu.pos.z - mp.z) < 2.5 || C.stillT > 2.5) ? (C.pinT || 0) + dt : 0;
        // 11/19 04:45 UTC クラウド小田原の持ち主：act bot 794秒 印「北条の追っ手」で六秒なにも起きない＝本人は印の十m内を斬り合いながら動き、二歩半にも「止まって」にも入らなかった。印の十m内に三秒いれば同じく打って出る
        C.pin10T = mp && pu.alive && Math.hypot(pu.pos.x - mp.x, pu.pos.z - mp.z) < 10 ? (C.pin10T || 0) + dt : 0;
        if (C.pin10T > 3) C.pinT = Math.max(C.pinT, 1.6);
        // 11/21 cloud-21（司令塔：着いた時に追っ手が近くにいなければすぐ寄せる。act bot 657秒にまだ一回）：印の十m 内に一秒いて、本人の八歩内に追っ手がいなければ、
        //   近い追っ手を三人まで、組み合いを解いて本人へ走らせる（数と強さは同じ）
        // 12/19 18:30 UTC クラウド 小田原の持ち主（act bot --mobile 1805 でこの段の本人の討ち取り0・「斬り合う相手が少なくて退屈」14分で7人）：描かずの通し（_odawara_kuzure_trace.mjs FULL=1）で、
        //   本人は岸 (135,-82) に止まり、追っ手の四組は本人を的にしたまま木戸の前 (117〜123,-64〜-69) で井伊の足軽と斬り合い、九十秒の間に一人も岸へ来なかった（十五〜十八歩）。
        //   印の十m 内でなくても、本人が印の追っ手を待って止まっている（pinT）間は同じく寄せる。?k1219kzw=0 で前
        const kzw = typeof location === 'undefined' || !/[?&]k1219kzw=0(&|$)/.test(location.search);
        if ((C.pin10T > 1 || (kzw && C.pinT > 1.5)) && pu.alive && el - (C.pullT ?? -9) > 3) {
          const all = [];
          for (const g of C.groups) if (g.chaser) for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.downed) all.push([Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z), u]);
          if (all.length && !all.some(([d]) => d < 8)) {
            C.pullT = el; all.sort((a, b) => a[0] - b[0]);
            for (const [, u] of all.slice(0, 3)) { u.target = pu; u.atk = null; u.bind = null; u.watch = null; if (u.group) { u.group.focus = pu; u.group.order = 'attack'; u.group.seekRange = 40; } }
          }
        }
        if (C.pinT > 1.5 && fc.g.focus !== pu) {
          const q = fc.g; q.onArrive = null; q.order = 'attack'; q.seekRange = 40; q.aggro = 14; q.focus = pu; q.hunt = true;
          for (const u of q.units) if (u.alive && !u.fleeing) { u.target = null; u.atk = null; }
          // 11/21 04:40 UTC クラウド小田原の持ち主：act bot 705秒 印「北条の追っ手」で六秒なにも起きない（六度目）＝本人へ向けた的が毎秒外れ（討たれた兵の的の付け替え）、この枝を繰り返す間の一言が八秒に一度だった。四秒半ごと・交互に
          pinLine(rt, C, el);
        } else if (C.pinT > 1.5 && el - (C.pinRe ?? -9) > 4) {
          // 11/19 05:25 UTC クラウド小田原の持ち主：act bot 690秒 印「北条の追っ手」で六秒なにも起きない（四度目）＝組は前に本人へ向けたまま、兵は井伊の足軽と組み合って来なかった。
          //   印で待つ間は四秒ごとに、本人から六歩より遠い追っ手の組み合いを解いて本人へ寄せる（一言）
          C.pinRe = el;
          for (const u of fc.g.units) if (u.alive && !u.fleeing && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 6) { u.target = null; u.atk = null; }
          // 11/19 07:30 UTC クラウド小田原の持ち主：act bot 715秒 印「北条の追っ手」で六秒なにも起きない（五度目）＝一言が八秒に一度で、六秒の間に何も言わなかった。
          //   二つの一言を交互に四秒半ごと（同じ文は九秒に一度）
          pinLine(rt, C, el);
        } }
      // 11/19 06:35 UTC クラウド小田原の持ち主：act bot 849秒「54人を無傷で討った」（この段で33人・受けた傷0・受け流し11）。
      //   追っ手は本人を的（focus）にしても、兵は横の井伊の足軽と組み合ったままで本人へ振らない。一秒ごとに、本人の八歩内の追っ手のうち
      //   本人へ向いていない者を近い順に三人まで本人へ向ける（侍を先に）。打ちの重さは変えない
      if (el - (C.pressT ?? -9) > 1) {
        C.pressT = el; const pu = rt.player.u;
        if (pu.alive) {
          let on = 0; const cand = [];
          for (const g of chasers) for (const u of g.units) {
            if (!u.alive || u.gone || u.fleeing || u.downed) continue;
            const d = Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z); if (d > 8) continue;
            if (u.target === pu || u.atk?.target === pu) on++; else cand.push([d - (u.type === 'samurai' ? 3 : 0), u]);
          }
          cand.sort((a, b) => a[0] - b[0]);
          const nOn = Math.max(0, 3 - on);
          for (const [, u] of cand.slice(0, nOn)) { u.target = pu; u.atk = null; u.watch = null; }
          // 12/26 05:40 UTC クラウド小田原の一時間の持ち主（K582）：act bot 0407 の509秒、三人の枠の外の追っ手が本人の三・五m 内で的なしに六秒立った（★）。
          //   枠の外の者を皆本人へ向ける形（枝 kzb）は囲みが厚くなり倒れが増え、五m へ退かせる形（kzc）は段が延びて時切れ。
          //   枠の外で三・五m 内の的なしの者は、六m 内の井伊の兵（本人でない）へ打ち掛からせる。井伊の兵が近くにいない時だけ本人へ（四人目まで）。?k1226kzd=0 で前
          if (KZD) {
            let extra = 0;
            for (const [, u] of cand.slice(nOn)) {
              if (u.target || u.atk || Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) > 3.5) continue;
              let best = null, bd = 36;
              for (const o of rt.army.units) {
                if (o.team === u.team || !o.alive || o.gone || o.isPlayer || o === pu || o.isStruct || o.civ || o.noTarget || o.fleeing) continue;
                const dx = o.pos.x - u.pos.x, dz = o.pos.z - u.pos.z, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; best = o; }
              }
              if (best) { u.target = best; u.atk = null; u.watch = null; }
              else if (on + nOn + extra < 4) { extra++; u.target = pu; u.atk = null; u.watch = null; }
            }
          }
        }
      }
      rt.objProgress('dp', '');
      // 追っ手だけを先に討っても、降りに来た三組を岸で迎えるまでは済ませない。
      // 11/18 クラウド小田原の持ち主：降りに来た者が岸に着けない時も段を止めない（act bot で千秒止まった）。出て四十秒で迎えた事にする
      const welcomed = C.runners.length >= 3 && C.runners.every((g) => g.sat || el - g.bornEl > (K1756OD ? 60 : 40));
      // 追っ手が堀の角などに掛かって残っても、三番手から一分半で城へ引き揚げさせて済ませる
      const done = C.r4 && ((welcomed && chasers.length >= 3 && chasers.every((g) => live(g) <= 1)) || el > C.r4 + (K1756OD ? 60 : 35));
      // 11/19 05:40 UTC クラウド小田原の持ち主：act bot 794秒 段の終わり近くで四十五秒だれも討たれず一言も無い（追っ手の残り一人を待つ間・本人が岸から離れている間）。
      //   本人の二十五歩内に追っ手がいない間は、十八秒ごとに岸の様子を一言（終わりの形が揃えば岸へ呼ぶ）。岸は二十四歩の内で迎えた事にする
      { const pu = rt.player.u, foeNear = chasers.some((g) => g.units.some((u) => u.alive && !u.gone && Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z) < 25));
        if (!C.done && C.r4 && !foeNear && el - (C.nudge ?? C.r4) > 18) {
          C.nudge = el;
          const w = done ? ['井伊直政', '追っ手は退いた。岸へ戻り、逃げて来た者を迎えよ'] : [['井伊の足軽', '木戸の陰に、まだ追っ手が残っておる'], ['手勢の侍', '逃げて来た者が岸で震えておる。城の中で何があったのか'], ['井伊の足軽', '城の土塁の上で、北条の者どうしが言い争うておる']][(C.nk = (C.nk || 0) + 1) % 3];
          rt.say(w[0], w[1], 3.4);
        } }
      // 11/19 cloud-21：act bot 4回中1回、本人が木戸の口 (116,-61・岸から二十七歩) で木戸の内に残った追っ手へ斬り掛かり続け、九百秒段が済まず1500秒の時切れ。
      //   済む形が揃って二十五秒たてば、本人が岸から離れていても済ませる（残る追っ手は城へ退く）
      if (done && C.doneSeen == null) C.doneSeen = el;
      if (done && (Math.hypot(rt.player.u.pos.x - H.BANK.x, rt.player.u.pos.z - H.BANK.z) < 24 || el - C.doneSeen > 25) && !C.done) {
        C.done = el;
        const KL = rt.flags.kuzureLog; if (KL) { KL.end = Math.round(el); KL.k1 = rt.stats?.kills ?? -1; KL.left = chasers.reduce((n, g) => n + live(g), 0); }
        for (const g of chasers) { g.noRout = false; g.morale = 0; }
        rt.say(nm(rt), '城から逃げる者を、城の者が討ちに来る……もう城の中は割れておる', 3.6);
        rt.award((t) => t.side.push('城から逃げて来た北条の兵を迎えた'), '逃げて来た兵を迎えた');
      }
      return !!C.done && el - C.done > 6;
    },
    end(rt, C) {
      for (const g of C.soft || []) { g.dmgMult = g._kzDm; g._kzDm = null; }
      for (const g of C.bankG || []) { [g.seekRange, g.aggro] = g._kzSk; g._kzSk = null; }
      for (const g of [...C.groups, ...C.chasers, ...C.runners]) if (g) for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u);
      rt.unmark('dp');
      rt.objDone('dp');
    },
  };
}

// 本人に一番近い、岸の四十歩内の追っ手の組と、その真ん中
// 11/21 22:20 UTC クラウド小田原の持ち主：act bot 782秒 印「北条の追っ手」で六秒なにも起きない（七度目）＝四秒半ごとの一言が二つずつの交互で、
//   同じ文は九秒ごとに来るが、台詞の門（battle.js say）は同じ文を二十秒に一度しか通さず、二巡目からは黙っていた。六つの文を順に回す（同じ文は二十七秒ごと）
const PIN_LINES = [
  ['北条の追っ手', '寄せ手の者か！　邪魔立てするな！'],
  ['井伊の足軽', '追っ手がこちらへ向きを変えた！　来るぞ！'],
  ['手勢の侍', '槍を揃えよ！　追っ手を岸へ寄せるな！'],
  ['井伊の足軽', '追っ手が岸へ向かって来る！　槍を揃えよ！'],
  ['北条の追っ手', '逃げる者を返せ！　城の掟じゃ！'],
  ['手勢の侍', '木戸の前で食い止めよ！　一人も通すな！'],
];
function pinLine(rt, C, el) {
  if (el - (C.pinSay ?? -9) <= 4.5) return;
  C.pinSay = el; const [who, text] = PIN_LINES[(C.pinIx = ((C.pinIx ?? -1) + 1) % PIN_LINES.length)];
  rt.say(who, text, 3);
}
// 11/19 03:35 UTC クラウド小田原の持ち主：act bot 721秒「印『北条の追っ手』に着いて6秒なにも起きない」（三度目）。組の真ん中は散った兵の間の空き地を指す事がある→本人に一番近い生きた兵を指す
function nearU(g, pu) { let b = null, bd = 1e9; for (const u of g.units) { if (!u.alive || u.gone || u.fleeing) continue; const d = Math.hypot(u.pos.x - pu.pos.x, u.pos.z - pu.pos.z); if (d < bd) { bd = d; b = u.pos; } } return b ? { x: b.x, z: b.z } : g.center(); }

// 12/31 K1756-113：駆けて来る途中（まだ討てない・木戸の奥）の追っ手を印が指し、木戸の前の印に着いても六秒なにも起きなかった（631 秒）。岸に着くまで印は岸のまま。?k1756kp=0 で前
const KSPIN = !/[?&]k1756kp=0(&|$)/.test(globalThis.location?.search || '');
function foeAt(C, H, pu, live) {
  let best = null, bd = 1e9;
  for (const g of C.groups) { if (!g.chaser || live(g) === 0 || (KSPIN && g.dash)) continue; const c = nearU(g, pu); if (Math.hypot(c.x - H.BANK.x, c.z - H.BANK.z) > 40) continue; const d = Math.hypot(c.x - pu.pos.x, c.z - pu.pos.z); if (d < bd) { bd = d; best = { g, c }; } }
  return best && bd > 12 ? best : null;
}

function runners(rt, C, H, i, hunt = !!i, boss = false) {
  // 11/18 クラウド小田原の持ち主：前は木戸の前の二歩西・五歩脇 (120,-67)(120,-59) から出し、篠曲輪の堀の角に掛かって岸へ着けなかった。
  //   木戸の前の堀の外（堀と山王川の間）から出し、追っ手は木戸の切れ目の真ん中から出す
  const od = K1756OD ? odFrom(rt) : null;
  const from = od ? { x: od.x + 6, z: od.z + (i ? 2 : -2) } : { x: H.KIDO_F.x + 1.5, z: H.KIDO_F.z + (i ? 1.5 : -1.5) };
  // 12/19 08:30 UTC クラウド 小田原の持ち主（act bot --mobile 0812・0819・0820 の三本ともこの段の本人の討ち取り0・「斬り合う相手が少なくて退屈」13分で3〜12人）：
  //   12/14 の共通の部品（spawn_hide.js の端の群れ）が、木戸から出る追っ手と逃げる兵を戦場の端の群れへ移して歩かせ、段の百秒の内に岸へ着かなかった（開城の段の列 kaijo.js と同じ元）。
  //   城の木戸から打って出るのが筋なので popOk（spawn_hide の外し）でその場に出す。?k1219kzp=0 で前
  const popOk = typeof location === 'undefined' || !/[?&]k1219kzp=0(&|$)/.test(location.search);
  const g = enemyGroup(rt, { faction: 'hojo', name: '逃げて来た北条の兵', anchor: from, noGuard: true, popOk, facing: Math.PI / 2, width: 3, aggro: 0, morale: 100, noRout: true, noAI: true,
    order: 'move', dest: { x: H.BANK.x + 2, z: H.BANK.z + (i ? 4 : -4) }, speed: 3.6 },
  H.dress([{ type: 'ashigaru', n: 4 }], H.HOJO));
  g.peaceful = true; g.fire = false;
  if (od) { g.order = 'path'; g.path = [...OD_WAY, [H.BANK.x + 2, H.BANK.z + (i ? 4 : -4)]]; g.pathIdx = 0; g.speed = 4.8; }
  for (const u of g.units) { u.noTarget = true; u.invuln = true; }
  C.runners.push(g);
  g.bornEl = C.el || 0;
  // 12/24 09:45 UTC クラウド小田原の一時間の持ち主（K582）：act bot 0935 でこの段の討ち取りが 2（11/19 は三十）。上限 150（K1270）で追っ手（九〜十一人）が削られて出る。
  //   本人が岸で討つ筋書きの組なので、上限を越えても書いた人数を出す（共通の capKeep・浜の小勢と同じ手）。?k1224kzc=0 で前
  const KZC0 = typeof location !== 'undefined' && /[?&]k1224kzc=0(&|$)/.test(location.search);
  const ch = enemyGroup(rt, { faction: 'hojo', name: '北条の追っ手', anchor: od || { x: H.KIDO_F.x - 3, z: H.KIDO_F.z + (i ? 1 : -1) }, noGuard: true, popOk,   /* 11/18 cloud-21：見える所に湧かせない共通の決まり（guardSpawn）で (66〜91,-35〜-76) の町の中へずらされ、四十〜六十歩を歩く間に味方に止められていた。木戸から打って出る形なので木戸の前から出す */ facing: Math.PI / 2, width: 5, aggro: 12, morale: 95, noRout: true,
    order: 'move', dest: { x: H.BANK.x - 1, z: H.BANK.z + (i ? 4 : -4) }, speed: 3.4, ...(KZC0 ? {} : { capKeep: 11, ...(K1756OD ? { capKeepWait: true } : {}) }) },
  // 11/19 07:40 UTC クラウド小田原の持ち主：act bot 4本とも「43〜49人を無傷で討った」（この段で30人・受けた傷0・受け流し12〜27）。
  //   土塁の鉄砲は夜討ちの後に下げてあるので、二組目と四組目の追っ手に鉄砲二挺（数は同じ十一）。槍の届かない所からの傷を岸でも受ける
  //   11/19 08:50 UTC：それでも鉄砲の傷は三本に一〜二本。一組目・三組目も足軽二人を鉄砲二挺に替える（数は同じ九）
  // 12/05 クラウド小田原の持ち主：act bot「簡単すぎる。もっと強い奴と斬り合いたい」（名のある将 本人0）→ 最後の組は侍一人を追っ手の頭（侍大将・兜）に替える（数は同じ十一）
  H.dress(boss ? [{ type: 'busho', n: 1, o: { name: '追っ手の侍大将', hat: 'kabuto_m' } }, { type: 'samurai', n: 1 }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 7 }] : i ? [{ type: 'samurai', n: 2 }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 7 }] : popOk ? [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 7 }] : [{ type: 'samurai', n: 2 }, { type: 'gun', n: 2 }, { type: 'ashigaru', n: 5 }], H.HOJO));
  // 11/18 クラウド小田原の持ち主（12:20 JST）：act bot「無傷で22人・歯ごたえがない」→ 追っ手は城の侍の一番の手練れ。本人へは 0.55→0.85、味方へは 0.7
  // 12/19 08:40 UTC クラウド 小田原の持ち主：popOk で四組とも岸へ着くようになり、act bot 0824 の一本が鉄砲八挺に撃たれ 582秒で倒れた（鉄砲 140）。
  //   一組目・三組目の鉄砲は追っ手が岸へ着かなかった頃（11/19）に足した物なので、popOk の時は足軽へ戻す（数は同じ九）
  // 12/19 09:50 UTC クラウド 小田原の持ち主（act bot --mobile 0937 の一本目が 579秒で倒れた・受けた傷 鉄砲 241・最後の四つは追っ手の鉄砲 35 ずつ 16〜21m）：
  //   0.85 は刃の手練れのための本人への倍だが、弾には「本人への倍÷隊の倍」（0.85/0.7＝1.21 倍）で掛かり、追っ手の鉄砲だけ本人へ二割増しになっていた。
  //   本人への倍は刃だけにする（army_ranged.js の dmgMultPlayerMelee・今福と同じ）。?k1219kzg=0 で前
  // 12/23 14:45 UTC クラウド小田原の一時間の持ち主（K582）：上の一組ずつの直しの後も act bot 1431 の二戦目が 437秒に命百から五秒で倒れた（追っ手の足軽35・侍42 の二打が囲みの中で）。
  //   本人への刃の倍を 0.85→0.6（35→約25・42→約30。四打は受けられ、構えと退きが間に合う。数と組・味方への打ちは同じ）。?k1223kz2=0 で前
  const kz2 = typeof location === 'undefined' || !/[?&]k1223kz2=0(&|$)/.test(location.search);
  // 12/24 12:40 UTC クラウド小田原の一時間の持ち主（K582）：capKeep 11 で追っ手が書いた人数で岸へ着くようになり、act bot 1232 が段に入って三十七秒（510秒）で倒れた（囲み一〜二m の足軽・侍の刃）。
  //   数と組はそのまま、capKeep の時だけ本人への刃の倍を 0.6→0.45（打つ数が増えた分を一太刀の重さで返す）。?k1224kzd=0 で前
  const kzd = !KZC0 && (typeof location === 'undefined' || !/[?&]k1224kzd=0(&|$)/.test(location.search));
  ch.dmgMult = 0.7; ch.dmgMultPlayer = kz2 ? (kzd ? 0.45 : 0.6) : 0.85; ch.chaser = true; ch._odaKeep = true;   // 12/24 出た後も swapFar に抜かせない（H.keep・?k1224sw=0 で前）
  if (typeof location === 'undefined' || !/[?&]k1219kzg=0(&|$)/.test(location.search)) ch.dmgMultPlayerMelee = true;
  // 12/24 18:50 UTC クラウド小田原の一時間の持ち主（K582）：act bot 1823 が崩れの段で倒れた（受けた傷 鉄砲81＝追っ手の鉄砲一発35・刃は0.45 で浅い）。本人に当たる弾だけ 0.65 倍（35→約23。数と組は同じ）。?k1224kzgm=0 で前
  // 12/26 16:00 UTC クラウド小田原の係（K582）：act bot --mobile 描かずで、ふだんの形（旗なし）は 6戦で 5回倒れ（崩れの段 4）、?try=1 は 7戦とも達成。
  //   下の二つの弾の直し（本人への重さと一発の止めを 0.65 倍）を ?try=1 の陰から出して皆に効かせる。?k1224kzgm=0 で前（二つとも）・?k1225kzgc=0 で止めだけ前
  const gunSoft = kzd && (typeof location === 'undefined' || !/[?&]k1224kzgm=0(&|$)/.test(location.search));
  if (gunSoft) ch.gunMultPlayer = 0.65;
  // 12/25 19:35 UTC クラウド小田原の一時間の持ち主（K582）：act bot 1654 がまた崩れの段で追っ手の鉄砲（十〜十三m・一発35）に倒れた。gunMultPlayer は弾の重さ k に入るだけで、
  //   胴・頭では一発三割五分の止め（player_hurt.js takeBullet）に隠れて効いていなかった。共通の g.gunCapPlayer で止めも 0.65 倍に（35→約23。数と組は同じ）。?k1225kzgc=0 で前
  if (gunSoft && (typeof location === 'undefined' || !/[?&]k1225kzgc=0(&|$)/.test(location.search))) ch.gunCapPlayer = 0.65;
  // 12/19 23:40 UTC クラウド 小田原の持ち主（act bot --mobile 2311 が 667秒に倒れた・最後の傷は侍大将の刃 42・42 を五秒で二つ）：
  //   20:45 の直しで追っ手が岸へ着くようになり、侍大将の一太刀（隊の倍 0.85 に侍大将の素の強さ）が命の四割を削っていた。
  //   手練れのまま三太刀は受けられるよう、侍大将の刃だけ 0.75 倍（42→約32。組のほかの兵は変えない）。?k1219kzb=0 で前
  if (boss && (typeof location === 'undefined' || !/[?&]k1219kzb=0(&|$)/.test(location.search))) for (const u of ch.units) if (u.type === 'busho') u.dmg *= 0.75;
  ch.hunt = hunt; ch.bornEl = C.el || 0;
  // 11/18 クラウド小田原の持ち主：act bot が二本とも一太刀も受けずに38人・21人を討った（追っ手は井伊の足軽とばかり斬り合う）。
  //   二組目（侍2・足軽9）と三組目は岸に着くと、そばの本人へ打ち掛かる（b_domyoji の渡る足軽と同じ focus。三組目は act bot 15分で7〜10人の後に足した）
  // 12/19 18:55 UTC：追っ手の要は 12/14 の隊列の待ち（army_groups.js marchPace：遅れ平均 6.5m 越えで十二秒待つ）に掛かり、木戸の狭い口で持ち場が揃わず毎秒 0.4m しか進まなかった。
  //   木戸から駆け出す追っ手なので paceFree（k02 の「駆けて寄せる」と同じ）で待たせない。逃げる兵も同じ
  const kzw = typeof location === 'undefined' || !/[?&]k1219kzw=0(&|$)/.test(location.search);
  odKeep(ch); ch._od = !!od;
  if (od) { ch.order = 'path'; ch.path = [...OD_WAY, [H.BANK.x - 1, H.BANK.z + (i ? 4 : -4)]]; ch.pathIdx = 0; ch.speed = 4.6; ch.noAI = true; ch.k781solo = true; }   // noAI：岸へ着くまで共通の促し（lull_push・goal_foe・wave_gather）に道を捨てさせない
  if (kzw) g.paceFree = true;
  if (kzw) { ch.paceFree = true; ch.dash = true; ch.aggro = 0; ch.seekRange = 0; for (const u of ch.units) { u.noTarget = true; u._kzDash = true; } }
  ch.onArrive = (q) => { if (q._od) q.noAI = false; if (!C.groups.includes(q)) C.groups.push(q); if (q.dash) { q.dash = false; for (const u of q.units) if (u._kzDash) { u._kzDash = false; if (u.alive && !u.dying && !u.woundOut && !u.downed) u.noTarget = false; } } q.onArrive = null; q.order = 'attack'; q.seekRange = 20; q.aggro = 14; const pu = rt.player.u; if (hunt && pu.alive && Math.hypot(pu.pos.x - q.center().x, pu.pos.z - q.center().z) < 25) q.focus = pu; };
  if (!od) C.groups.push(ch);   // 道を来る組は岸へ着いてから段の組に入れる（先に入れると共通の「本人へ向かえ」が道を捨てさせ、総構えの土塁の内 (91,-72) に突き当たって止まった）
  C.chasers.push(ch);
  rt.army.play('eshout', from, 1.2);
  sfx('taiko', 0.5);
  rt.say('井伊の足軽', i ? 'また逃げて来る！　追っ手も多いぞ！' : '城から逃げて来る者がおる！　後ろに追っ手じゃ！', 3.2);
}
