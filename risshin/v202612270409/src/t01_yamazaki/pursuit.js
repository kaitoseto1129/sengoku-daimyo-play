// ======================================================================
// 山崎の戦い　⑦の段「追撃と光秀の敗走」（13〜15分）と戦の後の余韻
//   御牧の殿が破れると日が暮れかかる。光秀は少ない近習と勝竜寺城へ退く（討たせない）。
//   主人公は池田勢と、道に残る明智の後ろの兵を払いながら勝竜寺城の門の前まで追う。
//   着くと門が閉じ、城の奥から松明の小勢が北へ抜けていく（夜のうちに坂本へ）。
//   見出し「明智光秀、山崎より敗走」→ 使番の後の知らせ（小栗栖）→ 秀吉「上様の仇は討った」→「柴田勝家、北国にあり」。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { wideOf } from '../field_wide.js';
const WD = wideOf('t01_yamazaki');   // K834 共通の倍（field_wide.js）
import { report } from './far.js';

export const GATE = { x: 62 * WD, z: -164 * WD };   // 勝竜寺城の門の前（堀の手前）
const near = (p, q, r) => Math.hypot(p.x - q.x, p.z - q.z) < r;

export function retreatToCastle(rt) {
  const F = rt.flags, g = F.mitsuG;
  if (!g || F.mitsuRetreat) return;
  F.mitsuRetreat = true;
  // 本陣から城内へ直進すると西の板塀に当たる。門の南で揃えてから土橋と門を通す。
  // 旗本は討てない兵なので、通常の到着判定では全員が除かれてしまう。
  g.fixed = false; g.arriveNoncombat = true; g.order = 'retreat'; g.speed = 3;
  // 11/18 クラウド（山崎の持ち主）描かずの通し：本陣（18,−158）から東へ直に退くと、馬上の光秀が陣幕の東の幕（x 26）に当たり、
  //   (25,−163) の奥の隅から一歩も出ないまま旗本だけが城へ入った（818〜960秒）。陣幕の口（北・x 15〜21）から出て、
  //   楯の並びの間を抜け、楯の東の端を回ってから門の南へ向かう。
  const legs = [{ x: 18 * WD, z: -144 * WD }, { x: 31 * WD, z: -143 * WD }, { x: 64 * WD, z: -168 * WD }, { x: 64 * WD, z: -200 * WD }];
  const go = (i) => { g.order = 'retreat'; g.dest = { ...legs[i] }; g.onArrive = i + 1 < legs.length ? () => { if (F.mitsuG === g && g.order === 'retreat') go(i + 1); } : null; };
  go(0);
}

export function start(rt, ctx) {
  const F = rt.flags;
  // 追撃を途中からやり直す時、前の門前戦や終幕の進みを持ち越さない。
  F.pStep = 0; F.sortie = 0; F.ringCastle = false; F.ringCastleT = 0; F.rearGatherT = 0;
  for (const g of [F.hori, F.taka, F.naka]) if (g) g._ymRingCastle = false;
  F.finaleT = 0; F.finaleIndex = 0;
  F.rearPressT = 0; F.rearPressLeft = null; F.rearGateT = 0; F.rearNearT = 0;
  // 追撃も雨雲の下。晴れた夕焼けへ替えると、朱い日差しと晴れ間が戻ってしまう（critic60 四6）。
  try { const W = rt.world; W.dayClock = null; W.setTime('storm'); if (W.fade) W.fade.dur = 24; } catch (e) { /* 空はそのまま */ }
  if (rt.world.setRainTarget) rt.world.setRainTarget(0.3);
  // 光秀と近習は勝竜寺城へ（もう退き始めている）
  retreatToCastle(rt);
  // 道に残る明智の後ろの兵（追う道の途中）
  // 12/05 クラウド 山崎の持ち主（act bot 827秒で倒れた：⑦の始め (47,-142) で、この組の鉄砲二挺が二秒の間に25・28を当て、刃と合わせて命100→10）：
  //   崩れて退く途中の後ろの兵で、筒を揃えて撃つ構えは無い。鉄砲は一挺にし、その分を足軽に（人数と刃の強さは同じ）
  F.rear = enemyGroup(rt, { name: '明智の後ろの兵', faction: 'akechi', anchor: { x: 40 * WD, z: -132 * WD }, facing: 0.6, width: 10, formation: 'line', order: 'hold', aggro: 18, seekRange: 26, morale: 80, dmgMult: 0.45 },
    ctx.ak([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 7, o: { flagScale: 1 } }, { type: 'gun', n: 1 }]));
  // 門へ近づいた瞬間に兵を作らず、追撃が始まる時から門前で待たせる。
  F.gateG = enemyGroup(rt, { name: '勝竜寺城の守り', faction: 'akechi', anchor: { x: 64 * WD, z: -178 * WD }, facing: 0, width: 8, formation: 'line', order: 'hold', aggro: 8, seekRange: 12, morale: 85, dmgMult: 0.45 },
    ctx.ak([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 5, o: { flagScale: 1 } }, { type: 'gun', n: 2 }]));
  F.gateG.stay = true;
  // 11/18 クラウド（山崎の持ち主）⑥写真：勝竜寺の板塀と櫓が空で、城に人の気が無かった。
  //   塀の裏の武者走り（地面＋1.55）に鉄砲と弓を六人、左右の井楼櫓の床（8.8）に二人ずつ。肩から上を塀と櫓の囲いの上に出して門前を撃ち下ろす。
  //   門前の務め（rearGs）には数えない。本人を倒しすぎないよう刃は弱く（0.3）、門が閉じたら撃つのを止める。
  if (!ctx.live(F.wallGs)) {
    const W = rt.world, spots = [], ox = 64 * WD - 64, oz = -186 * WD + 186;   // 城の門は広げた持ち場の勝竜寺（城そのものの大きさは前のまま）
    for (const x of [44, 50, 56, 72, 78, 84]) spots.push({ x: x + ox, z: -187.4 + oz, h: 1.55 });
    for (const x of [46, 82]) for (const d of [-0.6, 0.6]) spots.push({ x: x + d + ox, z: -192.2 + oz, h: 8.82 });
    const g = enemyGroup(rt, { name: '勝竜寺城の塀の鉄砲', faction: 'akechi', anchor: { x: 64 * WD, z: -190 * WD }, fixed: true, facing: 0, width: 6, order: 'hold', aggro: 0, seekRange: 0, noRout: true, morale: 90, dmgMult: 0.3 },
      ctx.ak([{ type: 'gun', n: 6 }, { type: 'bow', n: 4 }]));
    g.units.forEach((u, k) => {
      const q = spots[k % spots.length], y = W.heightAt(q.x, q.z) + q.h;
      u.pos.set(q.x, y, q.z); u.perch = { x: q.x, y, z: q.z }; u.heading = 0; u.speed = u.run = 0;
      if (u.mesh) u.mesh.position.copy(u.pos);
    });
    F.wallGs = g;
  }
  F.rearGs = [F.rear, F.gateG];
  // 11/18 夜50-18 K281：追撃の始めの一分、本人の三十〜六十 m に敵が二人だけで、崩れた明智勢が城へ逃げ込む流れが見えなかった。
  //   本人の四十 m 先を、勝竜寺城へ退く明智の兵の群れが歩く（傷ついた足で遅い）。門前に着いた者は城へ入った事にして去る（追い首は取れる）。
  //   門前の務め（rearGs）には数えない
  // 12/12 クラウド 山崎の持ち主（重さ・全アカウント最優先：_f19 描かず・iPhone 横の真似で ⑦の始め 780秒 67ms＝後ろの兵・門の守り・塀の鉄砲・退く群れ 45人を一コマで組む）：
  //   退く群れ 16人は一コマ二人ずつ（queue 'rest'・務めに数えない組なので数えに障らない）。数・並び・行き先は同じ。?apx の ymFleeQ0 で前
  {
    const P = rt.player.u.pos, gx = 58 * WD - P.x, gz = -164 * WD - P.z, gl = Math.hypot(gx, gz) || 1, k = Math.min(40, gl * 0.6);
    const g = F.fleeStream = enemyGroup(rt, { name: '城へ退く明智の兵', faction: 'akechi', anchor: { x: P.x + gx / gl * k, z: P.z + gz / gl * k }, facing: Math.atan2(gx, gz), width: 10, formation: 'column', order: 'retreat', aggro: 4, seekRange: 6, morale: 80, noRout: true, dmgMult: 0.3 , ...(!(typeof window !== 'undefined' && window.__apx?.ymFleeQ0) ? { queue: 'rest' } : {})},
      ctx.ak([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 10, o: { flagScale: 1 } }, { type: 'gun', n: 4 }]));
    g.arriveNoncombat = true; g.speed = 2.2; g.dest = { x: 58 * WD, z: -164 * WD };
    g.onArrive = (q) => { for (const u of [...q.units]) if (u.alive && !u.gone) rt.army.despawn(u); };
  }
  // 中央の殿を破っても山手の松田勢は健在の場合がある。遠景の敗走も実際の崩壊に合わせる。
  try { const Y = F.yfar || {}; Y.akRes?.rout?.({ hideAfter: 30 }); if (F.matsudaBroken) Y.tenno?.rout?.('B', { minFight: 2, hideAfter: 30 }); } catch (e) { /* 遠景 */ }
  // 二巡 11/9：御坊塚の陣幕（18, −158）の手前を避ける（池田・堀が陣幕に突っかかって二十秒止まった）
  // 11/18 クラウド（山崎の持ち主）：高山・中川の隊は御坊塚の前で「かかれ」のまま敵の無い野に立ち、追撃の間ずっと動かなかった（act bot 890〜930秒の止まり）。追う道の西の脇へ続かせる
  for (const [g, d] of [[F.ikeda, { x: 52 * WD, z: -128 * WD }], [F.kato, { x: 70 * WD, z: -146 * WD }], [F.hori, { x: 34 * WD, z: -130 * WD }], [F.taka, { x: 26 * WD, z: -122 * WD }], [F.naka, { x: 14 * WD, z: -116 * WD }]]) {
    if (!ctx.live(g)) continue;
    g.order = 'move'; g.dest = d; g.speed = 3.6; g.onArrive = (q) => { q.order = 'attack'; q.aggro = 24; q.seekRange = 30; };
  }
  // 門を閉じた後や同じ段の再開後に、前の追撃の下知を流さない。
  const rear = F.rear;
  const after = (sec, fn) => rt.after(sec, () => {
    if (rt.flags !== F || F.rear !== rear || F.stage !== 7 || F.pStep || rt.over || rt.retryOpen || !rt.player.u.alive) return;
    fn();
  });
  // 津田勢の損耗は中央の任務と別。健在の右翼まで崩れたと知らせない。
  after(1, () => report(rt, F.tsudaBroken ? '津田の隊と御牧の殿を破りました！　明智勢を追え！' : '御牧の殿を破りました！　明智勢を追え！'));
  after(5, () => rt.say('堀秀政', '明智勢、勝竜寺へ退く！　追え、追え！', 3));
  after(16, () => rt.say('足軽', '日が暮れる……桔梗の旗が城へ入っていくぞ', 3));
  after(30, () => { if (F.mitsuRetreat) report(rt, '光秀、勝竜寺城へ退いておりまする！'); });
}

// 11/18 クラウド k365-cloud-38（act bot 839秒：光秀の旗本14人が門前 (47,-166) に重なり止まる★★）：退きは御坊塚の段（段6）の終わりに始まるのに、
//   重なった旗本を去らせる見張りは追撃の段（段7）の tick の中だけだった。段6からも呼ぶ。
export function mitsuUnstick(rt, dt) {
  const F = rt.flags, P = rt.player.u.pos;
  // 11/16 iMac act bot：光秀の旗本が陣幕の内 (25,-163) で城への退きの道に掛かり、二十秒立った（949秒 4回）。
  //   八秒動かない旗本（光秀その人は除く）は、本人から三十五 m より遠ければ城へ入った事にして去らせる
  if (F.mitsuRetreat && F.mitsuG && (F.mitsuStuckT = (F.mitsuStuckT || 0) - dt) <= 0) {
    F.mitsuStuckT = 1;
    for (const u of [...F.mitsuG.units]) {
      if (!u.alive || u.gone || u.name) continue;
      // 11/18 夜50-18：城の奥（-202）へ抜ける旗本の列の後ろが移動限界（210）の外へはみ出た（act bot 842秒 敵の侍 (81〜83,-211)）。塀の内の奥（-203 より北）に入った者は城へ入った事にして去らせる
      if (u.pos.z < -203 * WD) { rt.army.despawn(u); continue; }
      // 11/18 クラウド（山崎の持ち主）：塀の前で重なった旗本は押し合って少しずつ揺れ、「動いた」に数えられて去らなかった（act bot 799秒・14人が (42,-165) で重なり）。
      //   行き先へ一 m 近づいた時だけ「進んだ」と数える
      const dg = F.mitsuG.dest || GATE, dd = Math.hypot(u.pos.x - dg.x, u.pos.z - dg.z);
      const k = u._ymStay || (u._ymStay = { d: dd, t: rt.t, g: dg });
      if (k.g !== dg || dd < k.d - 1) { k.d = dd; k.t = rt.t; k.g = dg; continue; }
      const dP = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
      // 11/18 ホ三：門前（64,-168）の十二 m の内で四秒動かない旗本は、重なって見えるので城へ入った事にして去らせる（本人から十五 m 以上）
      const atGate = Math.hypot(u.pos.x - 56, u.pos.z + 172) < 22;   // 11/18 ナ三：(44,-166) の手前で止まった組も門前に数える
      if ((rt.t - k.t > 8 && dP > 35) || (atGate && rt.t - k.t > 4 && dP > 15) || (atGate && rt.t - k.t > 12 && dP > 8)) rt.army.despawn(u);   // 11/18 ナ三：本人が十五 m 内に居続けても、十二秒動かず重なる旗本は去らせる
    }
    // 11/18 クラウド 山崎の持ち主：act bot「明智光秀の旗本 15/14・14/12 が初めより多い（17回）」。無傷で去らせた分だけ初めの数が減り、生きた数より下になる→初めの数を今の数より下げない（賤ヶ岳と同じ）
    for (const g of rt.army.groups) if (g.name === '明智光秀の旗本' && g.units && g.initial < g.count) g.initial = g.count;
  }
}

const K817 = typeof location === 'undefined' || !/[?&]k817=0(&|$)/.test(location.search);
const K1212RG = !/[?&]k1212rg=0\b/.test(globalThis.location?.search || '');
// 本人の r m 内に戦える敵が一人でもいるか（三秒ごとにだけ呼ぶ）
function foeNear(rt, P, r) {
  const my = rt.player.u.team;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.fleeing && u.team !== my && !u.isStruct && !u.civ && Math.abs(u.pos.x - P.x) < r && Math.abs(u.pos.z - P.z) < r && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < r) return true;
  return false;
}
export function tick(rt, dt, ctx) {
  const F = rt.flags, P = rt.player.u.pos, el = rt.t - F.st0;
  if (!rt.player.u.alive || rt.retryOpen) return;
  mitsuUnstick(rt, dt);
  // 11/28 クラウド山崎の持ち主（K582・act bot 1005秒）：門前から三十五 m 退いた深手の本人を、塀の弓と鉄砲が四ずつ削り切って倒した。
  //   本人の命が四割五分を切ったら塀の刃を弱める（城から撃たれているのは見えるまま・倒し切らない）
  if (F.wallGs) { const pu = rt.player.u; F.wallGs.dmgMult = pu.maxHp > 0 && pu.hp / pu.maxHp < 0.45 ? 0.08 : 0.3; }
  // 11/29 06:20 UTC クラウド山崎の持ち主（K582・act bot --mobile 789秒 倒れ）：御牧の殿の矢で七割に減った本人を、追撃の始め二十六秒で
  //   後ろの兵の鉄砲（28・20）と退く兵の騎馬（16）・足軽が削り切った。塀と同じく、本人の命が四割五分を切ったら道の兵の本人への刃だけ弱める
  //   （味方の組との斬り合い・数・寄せ方は同じ）
  {
    const pu = rt.player.u, low = pu.maxHp > 0 && pu.hp / pu.maxHp < 0.45;
    for (const g of [F.rear, F.gateG, F.fleeStream]) if (g) g.dmgMultPlayer = low ? 0.15 : null;
    // 12/05 11:25 UTC クラウド山崎の持ち主（K582・act bot --mobile 854秒 倒れ）：門前で打って出た守りの足軽に囲まれ、八割三分から四秒で
    //   13・13・20・20 と四太刀受けて倒れた（四割五分の下限に届く前に削り切られた）。門の守りだけ、七割を切ったら本人への刃を一段弱める
    if (F.gateG && !low && pu.maxHp > 0 && pu.hp / pu.maxHp < 0.7) F.gateG.dmgMultPlayer = 0.28;
    // 12/10 JPjoy（act bot --mobile 922秒・1242秒 倒れ：門前で『備の兵』『溝尾茂朝の旗本』の足軽26が三秒に重なり98→29）：
    //   ⑦は道と門の組だけでなく、本人に刃を向ける敵の組すべてを、七割を切ったら一段・四割五分を切ったら二段弱める（?k817=0 で前）
    if (K817) {
      const r = pu.maxHp > 0 ? pu.hp / pu.maxHp : 1;
      for (const g of rt.army.groups) {
        if (g.team !== 1 || g === F.rear || g === F.gateG || g === F.fleeStream) continue;
        if (r < 0.7) { if (!g._ymP7) g._ymP7 = { v: g.dmgMultPlayer }; g.dmgMultPlayer = r < 0.45 ? 0.15 : 0.3; }
        else if (g._ymP7) { g.dmgMultPlayer = g._ymP7.v; g._ymP7 = null; }
      }
    }
  }
  if (F.pStep) {
    // 倒れている間は呼ばれない更新で余韻を進め、やり直しの札の裏で勝たせない。
    F.finaleT = (F.finaleT || 0) + dt;
    finaleTick(rt, ctx);
    return;
  }
  // 門の前に着くと、城の中から守りの兵が打って出る（光秀が抜ける時を稼ぐ）。払えば門が閉じる
  // 11/19 03:10 クラウド 山崎の持ち主：act bot の一回で⑦が358秒＝門前の十八 m に味方と守りが詰まり本人が届かず、打って出が始まらなかった→五十秒過ぎたら門から三十二 m で始める
  if (!F.sortie && ((near(P, GATE, 18) && el > 20) || (near(P, GATE, 32) && el > 50) || (near(P, GATE, 45) && el > 130))) {
    F.sortie = rt.t;
    // 遠くから守兵を破った場合も門前への到着は数えるが、死者や敗走兵に応戦させない。
    if (ctx.live(F.gateG) && !F.gateG.routed) {
      F.gateG.stay = false;
      F.gateG.order = 'attack'; F.gateG.aggro = 26; F.gateG.seekRange = 34;
      rt.army.play('toki', { x: 64 * WD, z: -176 * WD }, 1.0);
      rt.say('明智の侍', '殿が落ちられるまで、門は渡さぬ！', 2.8);
    }
    // 11/18 クラウド（山崎の持ち主）：act bot が門前で侍に囲まれ倒れた（1159秒）。池田・加藤の隊は門の手前二十〜三十 m に止まり、
    //   本人ひとりが打って出た守りを受けていた。門前へ着いたら、池田勢と加藤の組も門の脇へ寄せて共に当たる（本を読むと池田勢と追う）
    for (const [g, d] of [[F.ikeda, { x: GATE.x - 8 * WD, z: GATE.z - 4 * WD }], [F.kato, { x: GATE.x + 8 * WD, z: GATE.z - 2 * WD }]]) {
      if (!ctx.live(g)) continue;
      g.order = 'move'; g.dest = d; g.speed = 4.2; g.onArrive = (q) => { q.order = 'attack'; q.aggro = 26; q.seekRange = 34; };
    }
  }
  // 11/19 クラウド 山崎の持ち主：act bot の「止まり」に毎回、高山・中川・堀の隊が御坊塚の前 (22,-121) に「かかれ」のまま残り（743〜920秒）、
  //   本人ひとりが勝竜寺の門へ向かっていた。追撃の四十五秒（か門前の打って出）で、三つの隊も城の南の野へ詰め、城を囲む形にする（陣幕の東を回る）
  if (!F.ringCastle && (F.sortie || el > 45) && (F.ringCastleT -= dt) <= 0) {
    F.ringCastleT = 3;
    let pending = false;
    for (const [g, d] of [[F.hori, { x: GATE.x - 18 * WD, z: GATE.z + 12 * WD }], [F.taka, { x: GATE.x - 30 * WD, z: GATE.z + 18 * WD }], [F.naka, { x: GATE.x + 4 * WD, z: GATE.z + 20 * WD }]]) {
      if (!ctx.live(g) || g.routed || g._ymRingCastle) continue;
      // 迂回中の隊は下知を壊さず、迂回が終わってから追撃に加える。
      if (g._tateRe) { pending = true; continue; }
      g._ymRingCastle = true;
      g.stay = false; g.order = 'move'; g.dest = d; g.speed = 3.6;
      g.onArrive = (q) => { q.order = 'attack'; q.aggro = 20; q.seekRange = 26; };
    }
    F.ringCastle = !pending;
  }
  // 道の途中に残った健在の兵で門前の務めが止まらないよう、守りに合流させる。
  // 時間だけでは退かせず、門前で実際に戦ってから締める。
  // 11/18 21:20 クラウド山崎の持ち主：act bot の一回で⑦が355秒（一戦1153秒）→呼び寄せは門から四十歩の内で斬り合う間も（十八歩の内だけだと塀の下の斬り合いの間に呼ばれない）
  // 12/12 18:25 UTC クラウド 山崎の持ち主（act bot --mobile 918秒★★：⑦の五十三秒、門前の印に着いても敵は四十五m へ退き、六秒なにも起きない）：
  //   打って出から六秒たち、本人の二十五m 内に敵が一人もいなければ、百秒を待たずに道の兵を門前へ呼ぶ（数・強さは同じ）。?k1212rg=0 で前
  if (F.sortie && near(P, GATE, 40) && (el > 100 || K1212RG && rt.t - F.sortie > 6) && (F.rearGatherT = (F.rearGatherT || 0) - dt) <= 0 && (el > 100 || !foeNear(rt, P, 25) || (F.rearGatherT = 3, false))) {
    F.rearGatherT = 3;
    for (const g of F.rearGs) {
      if (!ctx.live(g) || g.routed) continue;
      const c = g.center();
      if (!c || near(c, GATE, 24)) continue;
      // 同じ下知を繰り返して、塀を避ける途中の行き先と到着処理を消さない。
      if (g.order === 'move' && (g._tateRe || g.dest && near(g.dest, GATE, 1))) continue;
      g.stay = false; g.order = 'move'; g.dest = { x: GATE.x, z: GATE.z };
      g.onArrive = (q) => { q.order = 'attack'; q.aggro = 26; q.seekRange = 34; };
    }
  }
  // 六割を破った後、門前を一分押さえれば残兵は城へ退く。
  // 健在の守兵や、門から離れて過ごした時刻では締めない。
  const left = ctx.aliveN(F.rearGs), total = ctx.allN(F.rearGs);
  const pressing = F.sortie && near(P, GATE, 18);
  if (pressing) F.rearGateT += dt;
  if (F.sortie && near(P, GATE, 45)) F.rearNearT += dt;
  if (!pressing || !total || left > total * 0.4) F.rearPressT = 0;
  else F.rearPressT = (F.rearPressT || 0) + dt;
  F.rearPressLeft = left;
  // 主力の八割を破れば従来どおり直ちに残兵が退く。
  // 11/18 クラウド 山崎の持ち主：一戦が長いので、六割を破った後の門前の押さえを60→45秒に
  // 11/18 クラウド 山崎の持ち主（16:00 act bot 833秒）：門前の守りを一人残らず崩しても、本人が門の脇の塀の下（門から二十八 m）へ追い込んでいると
  //   「門前を押さえた」に数えず、締めまで八十五秒なにも起きなかった。守りが崩れ切ったら門から四十 m の内で締める
  const swept = F.sortie && left <= Math.max(2, total * 0.2) && near(P, GATE, 40);
  //   門前で打って出た守りと百五十秒戦い続けたら（門から四十歩の内）、残りは城へ退いて門が閉じる（⑦を長くて三分ほどに）
  // 11/19 03:00 クラウド 山崎の持ち主：act bot で⑦が155〜173秒（一戦830〜900秒）で段の中で一番長い→打って出から長くて九十五秒・六割を破った後の門前の押さえ三十秒（余韻35秒は残す）
  // 門前で戦って守兵を減らした後、残兵を追って門から離れても待ち続けない。
  const long = F.sortie && rt.t - F.sortie > 95 && F.rearNearT >= 30 && total > 0 && left <= total * 0.6;
  // 門前で十分戦って主力を破った後は、残兵を遠くまで追っても空の門へ戻らせない。
  const clearedAway = F.sortie && total > 0 && (left === 0 && F.rearGateT >= 10 || F.rearNearT >= 30 && left <= Math.max(2, total * 0.2));
  // 12/10 JPjoy（おかしい所 817「12分で終わらない」・act bot --mobile 1225秒：⑦が237秒、門の二十m で『備の兵』と斬り合い続け倒れた）：
  //   打って出から百五十秒、門の四十五m 内で六十秒戦った後は、残りの数によらず門を閉じて締める（?k817=0 で前）
  const capped = K817 && F.sortie && rt.t - F.sortie > 150 && F.rearNearT >= 60;
  // 12/12 18:30 UTC クラウド 山崎の持ち主（act bot --mobile 913・918秒★★：⑦で門前の印に着いても敵は三十〜四十m 先へ退いて寄らず、六秒なにも起きない）：
  //   打って出から八秒たち、門の十八m 内の本人の三十m 内に敵が五秒続けて一人もいなければ、門前を押さえた事にして門を閉じる。?k1212rg=0 で前
  let empty = false;
  if (K1212RG && F.sortie && rt.t - F.sortie > 8 && near(P, GATE, 18) && (F.gateEmptyChkT = (F.gateEmptyChkT || 0) - dt) <= 0) {
    F.gateEmptyChkT = 1;
    F.gateEmptyN = foeNear(rt, P, 30) ? 0 : (F.gateEmptyN || 0) + 1;
    empty = F.gateEmptyN >= 5;
  }
  if (empty || capped || ((pressing || swept) && (left <= Math.max(2, total * 0.2) || F.rearPressT >= 30)) || long || clearedAway) {
    F.pStep = 1;
    finale(rt, ctx);
  }
}

// 門が閉じ、光秀は夜のうちに抜けていく。戦の後の知らせと余韻
function finale(rt, ctx) {
  const F = rt.flags;
  for (const g of [F.rear, F.gateG]) ctx.rout(g);
  if (F.wallGs) F.wallGs.fire = false;   // 門を閉じた後は塀の上から撃たない（余韻の間に本人と味方を撃ち続けない）
  rt.army.play('toki', { x: 62 * WD, z: -150 * WD }, 1.4);
  rt.say('堀秀政', '門を閉ざしたか。囲め！　城は小さい、今宵のうちに落ちるわ', 3.4);
  // 光秀は近習と北の裏から抜ける（討たせない。見えるのは松明の小勢だけ）
  F.finaleT = 0;
  F.finaleIndex = 0;
}

const FINALE_AT = [3, 7, 12.5, 17, 21.5, 26, 30.5, 35];
function finaleTick(rt, ctx) {
  const F = rt.flags;
  // 経過と番号だけを戻せる形で持ち、毎コマ関数や配列を作らない。
  while (F.finaleIndex < FINALE_AT.length && F.finaleT >= FINALE_AT[F.finaleIndex]) {
    switch (F.finaleIndex++) {
      case 0:
        // 城へ入る時の到着処理を外す。移動限界（210）の内で北へ抜け（隊の後ろの列まで内に収まるよう −202。11/18 クラウド act bot 1008秒 (81,−211) の外出）、城内へ引き返させない。
        if (F.mitsuG) { F.mitsuG.onArrive = null; F.mitsuG.order = 'retreat'; F.mitsuG.dest = { x: 80 * WD, z: -202 * WD }; F.mitsuG.speed = 3.2; }
        rt.banner('明智光秀、山崎より敗走', '');
        break;
      case 1: rt.say('黒田官兵衛', '日向は夜のうちに城を抜け、坂本へ落ちましょう。道々の郷人が黙ってはおりますまい', 4.4); break;
      // 秀吉の本陣へ勝報→勝鬨。秀吉は本能寺の方（北東の京）を一度見る。すぐ天下人の顔はしない（11/10 指示書）
      case 2: report(rt, '秀吉様の本陣へ勝報！　明智勢、勝竜寺へ逃げ込みました！', 3.8); rt.army.play('toki', { x: -34 * WD, z: 100 * WD }, 1.6); break;
      case 3: rt.say('羽柴秀吉', '……上様。日向は退けましたぞ', 3.6); break;
      // 戦場で光秀を討った扱いにせず、城を抜けた後の最期は戦後の知らせとして伝える。
      case 4: report(rt, '後の知らせにござる。光秀は勝竜寺城を抜け、坂本へ落ちる途中、小栗栖で討たれました', 4); break;
      case 5: report(rt, '柴田勝家様、北国にあり。清須へ向かわれるとの由', 3.6); break;
      case 6: rt.say('羽柴秀吉', 'まだ山崎に勝っただけじゃ。気を緩めるな', 3.6); break;
      case 7: ctx.done(); break;
    }
  }
}

export function botTarget(rt) {
  const F = rt.flags;
  return F.pStep ? null : GATE;
}
