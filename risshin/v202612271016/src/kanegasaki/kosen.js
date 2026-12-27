// ======================================================================
// 金ヶ崎の退き口 15分の構成（docs/oda15_plan_1108.md 8）　①「朝倉方拠点攻略・優勢・前進」（0〜3分）
// 金ヶ崎の城は開いた。木ノ芽峠へ進む先手として、峠道を下りて来た朝倉の残りを押し返し、峠の手前の柵を取る。
// 味方は優勢（奥の押し合いは織田が押す・軽い作り）。柵を取った所で浅井離反の急報（betrayed）へ渡す。
// 呼び方：b_kanegasaki.js の setup で start(rt, ctx, done)。done で離反と追手（wave1）が始まる。
// ======================================================================
import { K1489 } from '../k1489_task.js';
import * as DP from '../b_depth.js';
import { depthStart } from '../b_depth.js';
import { clash } from '../b_sekigahara.js';
import { TIER } from '../device_tier.js';

// K1489：遊び手の bot が追って峠の奥（z −95 より北）へ迷い込み、柵の木戸（x 8・z −58）を見つけられず持ち場へ戻れなかった（四百秒）。木戸の道へ寄ってから下る
export function kgBotSteer(b, inp) {
  const p = b.player, u = p.u, q = u.pos, D = b.flags.dp;
  if (!K1489 || q.z > -60 || b.army.nearestEnemy(u, 7, (o) => !o.fleeing && !o.noTarget && !o.isStruct)) return;
  if (q.z > -95 && D?.cur?.s.kind !== 'hold') return;
  const x = 8, z = Math.abs(q.x - 8) > 2.5 ? q.z : -48;
  p.yaw = Math.atan2(x - q.x, z - q.z);
  for (const k of ['KeyS', 'KeyA', 'KeyD']) inp.k.delete(k);
  inp.k.add('KeyW'); inp.guardHold = false; inp.runHeld = p.sta > p.maxSta * 0.4;
}
// 12/27 金ヶ崎の持ち主（K582・act bot 三本とも失敗）：峠の寄せが 120m 先（k712）の山の斜面に立ち、本人へ直行の呼び出し（k1489 call）で山に
//   引っ掛かって六百秒 来ず、段1が本人の討ち取り0のまま時切れた。下の「x 8 を下らせる」道も z −92 より北は歩けない山だった。
//   寄せは峠道（b_kanegasaki.js の ROAD）の上に立て、着くまで道を歩かせる。?kgrd=0 で前
export const KGRD = !(typeof location !== 'undefined' && /[?&]kgrd=0\b/.test(location.search));
const PASS = [[-6, -176], [2, -110], [8, -50]];   // b_kanegasaki.js の ROAD の北の三点
const passX = (z) => {
  for (let i = 1; i < PASS.length; i++) if (z <= PASS[i][1] || i === PASS.length - 1) {
    const [ax, az] = PASS[i - 1], [bx, bz] = PASS[i];
    return ax + (bx - ax) * Math.min(1, Math.max(0, (z - az) / (bz - az)));
  }
  return 8;
};
// 段の更新（depthTick）の後に毎コマ呼ぶ：共通の呼び出しが attack に替えても、着くまでは道へ戻す（兵の位置は動かさない）
export function roadHold(rt) {
  const C = rt.flags.dp?.cur, at = C && (C.at || C.goal), P = rt.player?.u?.pos;
  if (!KGRD || rt.flags.k15Kosen !== 'on' || !at || !P) return;
  for (const g of C.groups || []) {
    if (!g?.count || g.routed || g.order === 'flee' || g._kgRoad === false || /^疋田/.test(g.name || '')) continue;
    if (!(g._kgAt > rt.t)) {
      g._kgAt = rt.t + 0.5;
      const c = g.center(); if (!c) continue;
      const near = Math.hypot(c.x - at.x, c.z - at.z) < 24 || Math.hypot(c.x - P.x, c.z - P.z) < 18 || c.z > at.z - 8;
      if (near || c.z > -40) {
        if (g._kgRoad) { g.path = null; g.onArrive = null; g.order = 'attack'; g.anchor = { x: at.x, z: at.z }; g.roadColumn = false; g._k712Walk = false; g.formation = g._kgForm || g.formation; }
        g._kgRoad = false; continue;
      }
      if (!g._kgRoad) {
        g._kgRoad = true; g._kgForm = g.formation;
        const end = at.z - 10;
        g._kgPath = [[passX(c.z), c.z], ...PASS.filter((p) => p[1] > c.z + 4 && p[1] < end - 4), [passX(end), end]];
        g.path = g._kgPath; g.pathIdx = 0; g.dest = { x: passX(end), z: end }; g.anchor = { x: passX(c.z), z: c.z };
        g.formation = 'column'; g.colW = 2; g.roadColumn = true; g._fitAt = 0;
      }
    }
    if (!g._kgRoad) continue;
    g.order = 'path'; g.focus = null; g.noAI = false; g.stay = false; g._k712Walk = true; g.onArrive = null;
    if (g.path !== g._kgPath) { g.path = g._kgPath; g.pathIdx = 0; }
  }
}
export function start(rt, ctx, done) {
  const F = rt.flags;
  if (F.k15Kosen) return;
  F.k15Kosen = 'on';
  const { LINE0, ARMOR } = ctx;
  const n = (k) => Math.round(k * (TIER.weak ? 0.6 : 1));
  const A1 = { x: LINE0.x - 2, z: LINE0.z - 14 };   // 一の備のすぐ先の坂
  const A2 = { x: LINE0.x - 4, z: LINE0.z - 30 };   // 峠道の手前の柵
  const stages = [
    DP.fight({
      at: A1, title: '峠道の朝倉勢', sub: '城を捨てた兵が峠から押し返して来る', obj: '峠道で朝倉勢を押し返せ', max: 70, limit: 80,   /* K365 クラウド 11/19 司令塔「12分以内に」：90→70 */ noRefill: true,   // 11/10 kanegasaki_spec_1109：異変は二分ほどで（四分の攻めは長かった）
      say: [['木下藤吉郎', '朝倉勢が坂を下りて来るぞ！　峠へ押し戻せ！', 3.6]],
      foes: () => [{ name: '峠から下りた朝倉勢', from: KGRD ? { x: passX(-170), z: -170 } : { x: A1.x + 2, z: A1.z - 26 }, list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }, { type: 'bow', n: 2 }], mass: 140, dmg: 0.3 }]   /* K358 act bot：始まり53秒で、この組の足軽の一太刀 14〜38 が重なって倒れた（0.45→0.3）。11/18 K358 クラウド kaito2：坂を下りる足軽も五人→三人（一人で八人に向かい42〜64秒で倒れた・二つの枝を合わせた） */,
      // 11/19 夜50-03：c6ffb2f8f4（峠の朝倉の後詰11人・dmg 0.2）を戻した。組の打ち込みの倍率は本人には効かず（player_hurt.js は八割より軽くしない）、開戦82秒で本人がこの組の傷76で倒れた
      later: [{ t: 30, say: ['足軽', '東の疋田の道からも来るぞ！'], foes: () => [{ name: '疋田の朝倉勢', from: { x: A1.x + 26, z: A1.z - 8 }, list: [{ type: 'ashigaru', n: 6 }, { type: 'gun', n: 1 }], mass: 60, dmg: 0.3 /* K358 act bot：87秒、疋田の足軽に囲まれ一太刀 40 前後で倒れた */ }] }],
      reward: '峠道の朝倉勢を押し返した',
      onEnd: (rt2, m, won) => {
        if (!won) return;
        try {
          // 近くの戦いは本物の兵だけ。絵の軍勢はほかの遠景と同じ九十メートルの外へ限る。
          F.k15KosenClash = clash(rt2, { x: A2.x + 22, z: A2.z - 6, facing: Math.PI, w: 24, gap0: 8, seed: 157101, noRout: false, noWake: true, nearHide: 90, killRate: 0.02,
            A: { flag: 'oda', armor: ARMOR.oda, count: n(170), team: 0, faction: 'oda', flagRate: 0.4 },
            B: { flag: 'asakura', armor: ARMOR.asakura, count: n(90), team: 1, faction: 'asakura', flagRate: 0.4 } });
          F.k15KosenClash?.go?.();
          F.k15KosenClash?.push?.('A', 0.7);
        } catch (e) { F.k15KosenClash = null; }
      },
    }),
    DP.move({
      to: A2, r: 7, label: '峠道の柵', obj: '峠道の手前の柵へ進め', max: 30,
      say: [['木下藤吉郎', '押せ！　柵を取り、木ノ芽峠へ進むぞ！', 3.2]],
      ambush: { d: 12, say: ['足軽', '柵の陰に敵が残っておるぞ！'], foes: () => [{ name: '柵の守り', from: { x: A2.x - 6, z: A2.z - 14 }, list: [{ type: 'ashigaru', n: 2 }], mass: 0, dmg: 0.35 }] },
      // 11/10 関所：act の bot が峠の朝倉勢と柵の守りに囲まれ、五度の流しで四度、開戦一〜二分半で倒れた（森の手は後ろ）。
      //   始めの攻めは優勢の段なので、峠の朝倉勢と柵の残りは少なく弱く（押し合いの厚みは奥の軽い乱戦で見せる）。
      onEnd: (rt2, m, arrived) => { F.k15FenceTaken = arrived; },
    }),
    DP.rest({ dur: 6, heal: 0.25, banner: ['峠道の柵を取った', '朝倉勢は峠の奥へ退く'],
      say: [['足軽', '柵を取ったぞ！　次は木ノ芽峠じゃ！', 3], ['木下藤吉郎', '今宵は峠の下に陣を張る。……早馬か？', 3.6]] }),
  ];
  // 移動の期限で次へ進んでも、着いていない柵を取ったとは告げない。
  const report = stages[2], reportStart = report.start;
  const delayedReport = DP.rest({ dur: 6, heal: 0.25,
    banner: ['峠道の攻めが止まる', '木下の手と一の備へ戻る'],
    say: [['足軽', 'まだ柵まで進めておらぬ！', 3], ['木下藤吉郎', '一の備へ戻れ。……早馬か？', 3.6]] });
  report.start = (rt2, C, m, context) =>
    (F.k15FenceTaken ? reportStart : delayedReport.start)(rt2, C, m, context);
  for (const stage of stages) {
    // 目標に沿って待つ間に、共通の放置判定で戦いを打ち切らない。
    stage.idleAdvance = false;
    if (stage.kind !== 'fight' && stage.kind !== 'move') continue;
    // K1489：百二十m 先に立った寄せが峠の北の柵や山の塊に引っ掛かり、七百秒 来なかった（bot 744秒）。八秒 近づかない組は、川の砦の寄せと同じく峠道（x 8）を下らせる。?k1489=0 で前
    if (K1489 && !KGRD) {
      const tick0 = stage.tick;
      stage.tick = (rt2, C, m, context, el, dt) => {
        if (!(C.road89 > rt2.t)) {
          C.road89 = rt2.t + 4;
          const at = stage.kind === 'fight' ? A1 : A2;
          for (const g of C.groups || []) {
            if (!g?.count || g.routed || g.order === 'flee') continue;
            const c = g.center?.(); if (!c) continue;
            const d = Math.hypot(c.x - at.x, c.z - at.z), w = g._ks89 || (g._ks89 = { d, t: rt2.t });
            if (d < w.d - 4) { w.d = d; w.t = rt2.t; }
            if (d < 32 || rt2.t - w.t < 8 || g.order === 'path' && rt2.t - w.t < 24) continue;
            w.d = d; w.t = rt2.t;
            g.anchor = { x: 8, z: c.z }; g.path = [[8, c.z], [8, at.z - 16], [at.x, at.z - 4]]; g.pathIdx = 0; g.dest = { x: at.x, z: at.z - 4 };
            g.noAI = false; g.stay = false; g.focus = null; if (g.formation !== 'column') g._fm89 = g.formation; g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g._fitAt = 0; g._k712Walk = true;
            g.onArrive = (gr) => { gr._k712Walk = false; gr.roadColumn = false; gr.formation = gr._fm89 || gr.formation; gr.path = null; gr.onArrive = null; gr.order = 'attack'; gr.anchor = { x: at.x, z: at.z }; };
          }
        }
        return tick0?.(rt2, C, m, context, el, dt);
      };
    }
    const start = stage.start;
    stage.start = (rt2, C, m, context) => {
      start(rt2, C, m, context);
      const g = context.aidG;
      if (!g || g.routed || !g.count) return;
      // 横長の攻めの持ち場は木戸脇の斜面へ掛かる。森の手は道の二列で
      // 木戸の開口を通り、目標へ着いてから打ち合う。兵の位置は飛ばさない。
      const c = g.center(), at = C.at || C.goal;
      if (!at) return;
      // 11/15 クラウドせ（K294 金ヶ崎・act bot で森の手が20秒止まる）：持ち場は前の段の目標に残っていて、道の一歩目 (8, c.z) へ
      //   持ち場が後ろへ歩き戻り、兵が坂を行き来した。持ち場を今の兵の真ん中から歩かせる（兵の位置は飛ばさない）。
      // 11/15 クラウドせ（NORENDER の probe）：峠道の東 (16,−53) に固まった手の持ち場を兵の真ん中に置くと、西の道へ折れる縦隊の後ろが
      //   東の山の塊（x 12〜26・z −46〜−29 は歩けない）へ伸び、兵が (26,−38)・(28,−37) の山の中で行き先を失って四十秒止まった。
      //   持ち場は同じ高さの峠道（x 8）に置き、縦隊の後ろを道の上へ伸ばす。
      g.anchor = { x: Math.abs(c.x - 8) > 3 ? 8 : c.x, z: c.z };
      g.path = [[8, c.z], [8, at.z], [at.x, at.z]];
      g.pathIdx = 0; g.dest = { x: at.x, z: at.z };
      g.order = 'path'; g.formation = 'column'; g.colW = 2; g.roadColumn = true; g._fitAt = 0;
      g.onArrive = (group) => {
        group.order = 'attack'; group.path = null; group.onArrive = null;
        group.roadColumn = false; group.seekRange = 45;
      };
    };
  }
  const dctx = { ...ctx, scale: 1.2, botSteer: kgBotSteer };
  depthStart(rt, dctx, stages, () => {
    F.k15Kosen = 'done';
    // 11/10 関所：森可成の手が攻めの号令のまま一の備の北に残り、殿の段で川の砦へ来るはずの朝倉の寄せを川の北で崩していた
    //   （砦に追手が届かず期限で負け）。浅井の離反で全軍が退くので、森の手も若狭への道を先に退く（遠くの味方の旗になる）。
    const a = dctx.aidG;
    if (a?.count) {
      a.aggro = 0; a.seekRange = 0; a.noRout = true;
      // 11/13 K103「味方が何もせず」：退く列は手の届く追手（1.8m）だけ払って進む（aggro 0 のままだと、道で当たった敵と押し合って立ち尽くした）
      a.retreatOnly = true;
      // 11/15 クラウドせ：峠道の柵（z −58・木戸は x 8）の北に残った手は、真っすぐ南へ向かうと木戸の西の柵に当たって20秒止まった
      //   （act bot で森可成が (2,−62)）。柵の北にいる時は先に木戸の前へ寄り、木戸を抜けてから退く。
      const ac = a.center();
      a.anchor = { x: ac.x, z: ac.z };
      // 11/15 クラウドせ（act bot 11:54）：柵の南でも峠道の東 (16,−43)・(20,−40) にいた手は、(8,12) へ真っすぐ向かって崖の帯 (16〜24,−36〜−38) に当たり20秒止まった（9回）。
      //   道の外にいる時は、先に同じ高さで峠道（x 8）へ寄ってから道を下る。
      // 11/15 クラウドせ（act bot 13:57・145秒）：疋田の道の急な帯（(8,−47) から (50,−24) へ斜めに上がる・その外の東は歩けない）にいた手は、
      //   同じ高さの (8,−37) へ真西に向かって帯の西の山に当たり、森可成が (26,−37) で20秒止まった（5回）。帯の上では、帯を北西へ下って峠道へ入る。
      const HIKIDA_STRIP = [[44, -27], [34, -33], [24, -39], [16, -44], [9, -47]];
      const onStrip = ac.x > 11 && ac.z > -50 && ac.z < -20;
      const offRoad = onStrip ? HIKIDA_STRIP.filter(p => p[0] < ac.x - 2)
        : ac.z >= -55 && ac.z < 8 && Math.abs(ac.x - 8) > 3 ? [[8, ac.z]] : [];
      a.path = [...(ac.z < -55 ? [[8, Math.min(ac.z, -62)], [8, -52]] : offRoad), [8, 12], [-10, 60], [-26, 104], [-54, 150], [-66, 170]];
      a.pathIdx = 0; a.dest = { x: -66, z: 170 };
      a.order = 'path'; a.formation = 'column'; a.colW = 2; a.roadColumn = true; a._fitAt = 0;
      a.onArrive = (group) => { group.order = 'hold'; group.path = null; group.onArrive = null; group.facing = 0; group.retreatOnly = false; };
      dctx.aidG = null;
    }
    F.k15KosenClash?.rout?.('A', { hideAfter: 30, from: 0 });
    done();
  });
}
