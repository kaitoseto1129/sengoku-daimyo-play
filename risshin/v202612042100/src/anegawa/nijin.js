// ======================================================================
// 姉川の戦い　中の段「段崩し」（3〜9分。docs/oda15_plan_1108.md の 9）
// - 磯野員昌の渡河（anegawa.charge）から始まる。浅井の先鋒が強く押し、坂井・池田の段が下がる（3〜6分）。
// - 磯野が段を次々に破って本陣へ迫る（6〜9分。姉川で一番名高い場面）。浅井の新手が川向こうから続けて渡り、兵が空にならない。
// - 徳川の別手（榊原）と美濃三人衆の横槍は、この段の終わり（九分ごろ）まで出さない。敵の命は増やさない。
// 本の筋書き（b_anegawa.js）の時計を F.aneExtra 秒だけ延ばし、横槍の早さの下限 F.aneYokoAt・徳川の動きの下限 F.aneTkAt を置く。
// ======================================================================
import { hiddenSpot } from '../spawn_sight.js';
import { sfx } from '../audio.js';

// 三巡の記録は全九段を766秒で達成。後続を分散し、押し合いを二分半延ばす。
// 横槍だけ遅らせず、徳川の別手と長引いた時の見切りも同じ幅で動かす。
// 11/18 クラウド k365-cloud-13（全戦の一枚表：姉川 1052秒＝指示書の十五分を越える「長」）：押し合いの延ばしと横槍・新手の時計を七割ほどに詰める（段の順と兵の数は同じ）
export const EXTRA = 260;   // 本の押し合いの時計（下限・見切り）をこれだけ延ばす
const TK_AT = 320;          // 渡河からこの秒で西の徳川の別手が動く
const YOKO_AT = 360;        // 渡河からこの秒より前には稲葉の横槍は駆け出さない
// 浅井の新手（渡河からの秒・名・兵）。川向こうの控えから同じ瀬を渡り、前の塊に続く
// 11/17 owner-3（③・司令塔の決め：浅井の波は owner-3 が持つ）：五段目の筋（稲葉の横槍待ち）は変えず、一波の足軽を 12→18（旗本は 10→15）に、渡河から 190秒・330秒に二波を足す。
//   枠は徳川の備を減らして空ける（b_anegawa.js）。
const WAVES = [
  // 11/18 クラウド k365-cloud-13：owner-3 の六波と人数はそのまま、出る時刻だけ詰めた横槍（渡河から360秒）の前に収める
  [60, '浅井の新手・浅井政澄の手', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 18 }, { type: 'gun', n: 3 }]],
  [95, '浅井の新手・磯野の後続', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 18 }]],
  [200, '浅井の新手・阿閉の手', [{ type: 'samurai', n: 2 }, { type: 'cavalry', n: 2 }, { type: 'ashigaru', n: 18 }]],
  [250, '浅井の新手・浅井井規の手', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 18 }]],
  [290, '浅井の新手・新庄の手', [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 18 }, { type: 'bow', n: 3 }]],
  [330, '浅井の新手・長政の旗本', [{ type: 'samurai', n: 3 }, { type: 'cavalry', n: 2 }, { type: 'ashigaru', n: 15 }]],
];

// ctx：{ enemyGroup, dress, AZAI, AZAI_FLEE, mori:{x}, tokugawa() }
export function install(rt, ctx) {
  const F = rt.flags, t0 = rt.t;
  if (rt.G.lord) return;
  F.aneExtra = EXTRA; F.aneTkAt = t0 + TK_AT; F.aneYokoAt = t0 + YOKO_AT;
  const live = () => F.step === 1 && !F.ending && !rt.over && rt.player?.u?.alive;
  // 11/16 クラウドし K105：本陣前で前が空のまま137秒なにも起きなかった（act bot 1822）。前が空なら次の新手を時計より早く渡らせる（数は同じ）。
  const early = [];
  F.aneWaveEarly = () => { const w = early.find((q) => !q.sent); if (!w) return false; w.sent = true; w.deploy(); return true; };
  // 11/17 owner-3（③・司令塔の決め：枠は増やさず、本人の100m 内の浅井が薄い時に次の波を出す）：
  //   三秒ごとに本人の百歩内の戦える敵を数え、六十人を切っていれば次の新手を時計より早く渡らせる。六波を出し切った後も同じ波をもう一巡（計十二まで）。
  let extra = 0;
  const watch = () => {
    if (!live()) { if (!F.ending && !rt.over) rt.after(3, watch); return; }
    if (F.inabaT) return;
    const me = rt.player.u.pos; let n = 0;
    for (const u of rt.army.units) if (u.team === 1 && u.alive && !u.fleeing && !u.isStruct && !u.civ && Math.hypot(u.pos.x - me.x, u.pos.z - me.z) < 100) n++;
    // 12/04 youken C3 クラウドわ：織田の後備えが北岸へ攻め込まなくなった後も、六波を出し切った 360〜390秒に本人の周りの浅井が七人へ薄れ、段を破る押しが途切れた。
    //   もう一巡の上限を 2→4 に（横槍 F.inabaT で止まる・枠は canDeploy の内）。?c3=0 で前
    const extraMax = typeof location !== 'undefined' && /[?&]c3=0\b/.test(location.search) ? 2 : 4;
    if (n < 60 && !F.aneWaveEarly() && extra < extraMax) { const w = early[extra % early.length]; extra++; w.deploy(); }
    rt.after(3, watch);
  };
  rt.after(20, watch);
  WAVES.forEach(([at, name, list], i) => {
    const count = list.reduce((n, q) => n + q.n, 0);
    const slot = { sent: false, deploy: null };
    early.push(slot);
    const deploy = slot.deploy = () => {
      if (!live() || F.inabaT) return;
      // 上限で空の隊や数人だけを出して、新手を出し終えた事にしない。
      if (!ctx.canDeploy(count)) { rt.after(1, deploy); return; }
      // K712（kaito 11/26「兵が近くでループしてくるのはやめて」・クラウドわ 三回目）：前は六波（多くて十二）が毎回同じ (14,-40)＝本人の 30〜50m 先に湧いた。
      //   本人から 120m 先（本人→瀬の向き＝浅井の陣の奥・見えない所）に立て、瀬の口 (14,-40) を通って歩かせる。置けなければ元の所。?k712off で前の所。
      const lim = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 22, SP = { x: 14, z: -40 };
      const far = hiddenSpot(rt, SP, (c) => Math.abs(c.x) <= lim && Math.abs(c.z) <= lim && c.z < SP.z + 5 && rt.world?.walkable?.(c.x, c.z) !== false, true);
      const from = far || SP;
      const g = ctx.enemyGroup(rt, { faction: 'azai', name, anchor: { x: from.x, z: from.z }, facing: 0, fleeDir: ctx.AZAI_FLEE, aggro: 12, width: 14, morale: 90, speed: 3.4 },
        ctx.dress(list, ctx.AZAI));
      if (!g || !g.count) return;
      g.dmgMult = 1;
      // 後の二手は段を抜けて信長の本陣の前まで押し込む（狙われる本陣の緊張。本陣の前の大軍の押し合い hqClash も動く）
      g.order = 'path'; g.path = i < 2 ? [[10, -14], [8, 14], [ctx.mori.x + 18, F.holdAt.z - 6]] :
        [[10, -14], [8, 14], [ctx.mori.x + 18, ctx.mori.z], [ctx.HQ.x + 8, ctx.HQ.z - 34]]; g.pathIdx = 0;
      if (far && far !== SP) g.path.unshift([SP.x, SP.z]);
      // 11/9 二巡：本陣の前まで来た後の二手は、前の旗本と斬り合う（四十歩の輪で本陣の内へなだれ込み、手当て中の本人の知らぬ間に負けになった）
      g.onArrive = (q) => {
        // 総崩れや退く下知の後に、前の進軍の到着で交戦を始め直さない。
        if (!live() || q.order !== 'path' || q.routed || !q.count) return;
        q.order = 'attack'; q.seekRange = i < 2 ? 40 : 18;
      };
      F.waves.push(g);
      try { sfx('taiko', 0.9); } catch (e) { /* 音が無くても進む */ }
      rt.army.play('eshout', { x: 10, z: -20 }, 1.4);
      F.clash?.[1]?.push?.('B', 0.15);
      if (i === 0) rt.say('組頭', '川向こうから新手じゃ！　浅井はまだ渡って来る！', 3.6);
      // 北岸へ出て四秒では、まだ段を抜けていない。本陣前へ来た兵を見て知らせる。
      // 討ち尽くされた隊や、退く下知を受けた隊の古い急報は出さない。
      if (i >= 2) {
        const report = () => {
          if (!live() || F.inabaT || !g.count || g.routed || g.order === 'retreat' || g.order === 'flee') return;
          const reached = g.units.some((u) => u.alive && u.hp > 0 && !u.gone && !u.fleeing &&
            !u.dying && !u.downed && !u.woundOut && !u.rearWound && !u.noTarget &&
            Math.hypot(u.pos.x - ctx.HQ.x, u.pos.z - ctx.HQ.z) < 65);
          if (reached) rt.say('使番', '浅井の新手が段を抜けて、本陣へ向かう！　本陣の前で止めよ！', 3.6);
          else rt.after(1, report);
        };
        rt.after(4, report);
      }
    };
    rt.after(at, () => { if (!slot.sent) { slot.sent = true; deploy(); } });
  });
  // 時計だけで段の破れや横槍を告げない。本人が寄せを止めた通しでも、声と戦況をそろえる。
  const say = (at, who, line, when, d = 3.6) => rt.after(at, () => {
    if (live() && !F.inabaT && when()) rt.say(who, line, d);
  });
  const pressing = () => F.iso && !F.iso.anePending && F.iso.count > 0 && !F.iso.routed &&
    F.iso.order !== 'retreat' && F.iso.order !== 'flee' &&
    F.iso.units.some((u) => u.alive && u.hp > 0 && !u.gone && !u.fleeing &&
      !u.dying && !u.downed && !u.woundOut && !u.rearWound && !u.noTarget);
  say(95, '足軽', '前の段が押されておる……坂井殿の旗が下がるぞ！', () => F.breach >= 1 && pressing());
  say(190, '森可成', '磯野め、段を次々に破りおる。ここが破れれば本陣じゃ。穴を埋めよ！', () => F.breach >= 2 && pressing(), 4);
  say(300, '足軽', '後ろの段まで押されておる……磯野の旗が止まらぬ！', () => F.breach >= 3 && pressing());
  say(318, '使番', '本陣より！　森の備は退かず、本陣へ抜ける浅井を止めよとの仰せ！', () => !!(F.hqThreat || F.hqDefend), 4);
  rt.after(TK_AT, () => { if (live()) ctx.tokugawa(); });
  say(YOKO_AT - 4, '森可成', '東に稲葉殿の旗！　横から突く備えじゃ、もう少し支えよ！', () =>
    F.inaba && !F.inaba.anePending && F.inaba.count > 0 && !F.inaba.routed &&
    F.inaba.order !== 'retreat' && F.inaba.order !== 'flee', 3.4);
}
