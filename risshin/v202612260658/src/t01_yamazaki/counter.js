// ======================================================================
// 山崎の戦い　④の段「光秀本隊の反撃」（戦況の転換。8〜10分）
//   斎藤の隊を崩した直後、御坊塚から桔梗の大旗が前へ出る（「光秀本隊、前進！」）。
//   溝尾茂朝・伊勢の残りの旗本の先手が中央へ突きかかり、川の南の岸まで押し返す。大返しが成ったから楽に勝つ、にしない（11/10 指示書）。
//   前の中川・高山も押されて下がる（遠くの天王山の取り合いも明智が押す）。主人公は自分の備を入れて、崩れた中央を立て直す。
//   食い止める時は限りがある（敵の体力で伸ばさない）：九十秒持ちこたえるか、先手を崩せば、斎藤の横を突く段へ。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { wideOf } from '../field_wide.js';
const WD = wideOf('t01_yamazaki');   // K834 共通の倍（field_wide.js）
import { nobori } from '../props.js';
import { report } from './far.js';
// 12/23 18:10 UTC クラウド 山崎の持ち主（act bot 666秒 倒れ＝段3〜4 溝尾茂朝の旗本の侍の刃 251・一太刀 24〜28）：本人に当たる時だけの倍を 1→0.6（松田・阿閉の隊と同じ。味方との斬り合いは今のまま。?k1223mzo=0 で前）
const K1225BES = !/[?&]k1225bes=0/.test(globalThis.location?.search || '');   // 12/25 四m 内の侍は狙いを放さない
// 12/25 19:40 UTC クラウド 山崎の持ち主（act bot 1916 の一戦目：段4 で命が半分を切った本人が西へ退くと、溝尾の旗本（attack・seekRange 44）が百九十m も追い、
//   岸の印から離れた野で討0 のまま百二十秒の保険で段が進み、段5 は阿閉の持ち場まで七十秒歩いた）：旗本は岸を押し返しに来た兵。印から四十五m より先へは追わず、岸へ戻って本人を待つ。?k1225cls=0 で前
const K1225CLS = !/[?&]k1225cls=0/.test(globalThis.location?.search || '');
const K1225CNW = !/[?&]k1225cnw=0/.test(globalThis.location?.search || '');   // 12/25 22:10 段4 岸に立つ本人へ旗本を寄せる
// 12/26 02:20 UTC クラウド 山崎の持ち主（K1497・act bot 0040・0053 の四戦に二つ：段4 が本人の討0 のまま百二十秒の保険で明けた。
//   足跡＝二陣は (48,-134) に出て速 3.8 で岸の本人から百六十八m→七十六m と寄るだけで段4 の間に届かず、岸へ呼ぶ手 K1225CNW も百六十m より遠い隊は呼ばない）：
//   02:45 足跡（0230）：二陣は K712 の決まりで本人から百二十m 先の見えない所に出て、坂で毎秒二・七m ほど＝四十五秒かかる（出所を寄せても同じ）。
//   二陣を早く（先手が半ばを切れば八秒から・さもなくば十八秒）、御坊塚の下 (29,-106) から速 4.6 で出し、岸へ呼ぶ手の届く遠さを二百m に（数と強さは同じ・?k1226ym2j=0 で前）
const K1226YM2J = !/[?&]k1226ym2j=0/.test(globalThis.location?.search || '');
const K1226YM4K = !/[?&]k1226ym4k=0/.test(globalThis.location?.search || '');   // 12/26 段4 の岸が尽きても『明智の残り』を一度出してから明ける
const K1223MZO = !/[?&]k1223mzo=0/.test(globalThis.location?.search || '');

export const STAND = { x: -12 * WD, z: 6 * WD };    // 中央の南の岸（押し返された味方を立て直す所。11/10）
// 11/18 クラウド 山崎の持ち主：一戦が13〜17分（決まりは4〜7分・指示書15分）。中の食い止めを110→85秒、二陣まで七割崩した時の床を80→60秒に
const HOLD_SEC = 65;   // 11/19 K358 iMac n-k15：85→65秒（段2〜7を7分前後に）

// 終えた段や再開前の場面の声・下知を、今の戦況へ持ち越さない。
function after(rt, sec, fn) {
  const F = rt.flags, group = F.counter;
  rt.after(sec, () => {
    if (rt.flags !== F || F.counter !== group || F.stage !== 4 || rt.over || rt.retryOpen || !rt.player.u.alive) return;
    fn();
  });
}

export function start(rt, ctx) {
  const F = rt.flags;
  // 途中からやり直した時も二陣を出し直す。前の段の印が残ると、
  // 二陣が来ないまま反撃を終えられてしまう。
  F.cntHoldT = 0; F.cntOffT = 0; F.cntArrSaid = false; F.cnt2 = false;
  rt.army.play('horagai', { x: 18 * WD, z: -120 * WD }, 1.2);
  report(rt, '光秀本隊、前進！　桔梗の大旗が御坊塚を下りまする！');
  // 桔梗の大旗（光秀の馬印が前へ出る。目で分かる反撃）
  try { F.bigFlag = nobori(rt.world, 30, -96, 'akechi', 8); rt.scene.add(F.bigFlag); F.bigFlagZ = -96; } catch (e) { F.bigFlag = null; }
  // 11/18 クラウド 山崎の持ち主（史実）：溝尾茂朝は山崎の野を生きて退き、その夜 小栗栖で光秀の最期に付き従った。野では傷で下がる（mustLive）
  // 11/19 02:05 クラウド 山崎の持ち主：描かずの数え（段4 443〜483秒）で本人の二十五歩内に旗本の侍0・本人を狙う敵0が四十秒続いた
  //   ＝旗本が御坊塚の下 (36,-92) から岸 (-12,6) まで百十 m を歩いて三十秒余り。斎藤の崩れた跡のすぐ後ろ (14,-50) から駆け足で突きかかる（御坊塚の大旗は遠くに残す）
  // 11/28 13:25 UTC クラウド 山崎の持ち主（K175・act bot 522・546秒：段4 の十二〜十五秒目に岸の印に着いても旗本はまだ二十m より遠く、六秒なにも起きない）：
  //   出る所を (14,-50) から円明寺川の北の岸の際 (6,-30) へ（岸まで四十 m・十秒足らず。兵の数・強さは同じ）
  //   13:45：497秒（段4 の六秒目）にまだ一度出た。川の北の際 (0,-22) へ（岸まで三十 m）
  // 12/12 12:25 UTC クラウド 山崎の持ち主（重さ）：_f19_hikkakari で 561〜574秒に旗本 21人を一コマで組み 36〜46ms→将だけその場・残りは一コマ二人ずつ（queue 'rest'・?apx ymCntQ0 で前）。
  //   数え（cntN）は組む前の列の長さで持つ（段の終わりの数えは二十五秒より後なので、組み終わる一秒足らずの間は使わない）
  const cntList = ctx.ak(ctx.knot(24, [{ type: 'busho', n: 1, o: { name: '溝尾茂朝', mustLive: true, horse: true } }]));
  const cntQ = !(typeof window !== 'undefined' && window.__apx?.ymCntQ0);
  F.counter = enemyGroup(rt, { name: '溝尾茂朝の旗本', faction: 'akechi', anchor: { x: 0, z: -22 * WD }, facing: 0.5, width: 14, formation: 'line', order: 'move', aggro: 30, seekRange: 44, morale: 92, dmgMult: 0.55, dmgMultPlayer: K1223MZO ? 0.6 : 1, speed: 4.3, ...(cntQ ? { queue: 'rest' } : {}) },
    cntList);
  F.counter.dest = { x: STAND.x - 4, z: STAND.z - 2 };
  F.counter.onArrive = (g) => { g.order = 'attack'; };
  F.cntGs = [F.counter];
  F.cntN = cntQ ? Math.max(ctx.allN(F.cntGs), cntList.length) : ctx.allN(F.cntGs);
  // 前の味方は押されて少し下がる（押し返される場面）
  for (const [g, d] of [[F.taka, { x: -40 * WD, z: 30 * WD }], [F.naka, { x: -72 * WD, z: 32 * WD }], [F.hori, { x: -20 * WD, z: 34 * WD }]]) {
    if (!ctx.live(g)) continue;
    g.order = 'move'; g.dest = d; g.onArrive = (q) => { q.order = 'hold'; };
  }
  try { F.yfar?.tenno?.push('B', 0.4); } catch (e) { /* 遠くの合戦 */ }
  // 池田勢は北の岸で踏みとどまる
  if (ctx.live(F.ikeda)) { F.ikeda.order = 'move'; F.ikeda.dest = { x: STAND.x + 2, z: STAND.z + 4 }; F.ikeda.onArrive = (g) => { g.order = 'attack'; g.aggro = 20; g.seekRange = 26; }; }
  after(rt, 2, () => rt.say('堀秀政', '日向の旗本が来るぞ！　中が割れる、踏みとどまれ！', 3.6));
  after(rt, 10, () => rt.say('高山右近', '押される……下がれ、下がって槍を揃えよ！', 3));
  after(rt, 24, () => {
    // 先の戦いで松田勢が退いた後に、時刻だけで盛り返したと知らせない。
    const g = F.matsuda;
    if (g && !g.routed && ctx.aliveN(g) > ctx.allN(g) * 0.3) report(rt, '天王山の手、松田勢がなお踏みとどまっておりまする！');
  });
  after(rt, 46, () => rt.say('溝尾茂朝', '筑前の寄せ集めなど、ひと押しで川へ落とせ！', 3));
  // 11/17 K355（センゴク一統記6巻）：押された中川は馬も旗も捨てて退きかけ、秀吉が床几を立って自ら前へ出ると兵が続いた。足の速い者を集めた加藤光泰の組は葦原を水に浸かって回り込んだ
  after(rt, 16, () => rt.say('中川清秀', '割に合わぬと兵が下がる……旗を捨てても一度退くか', 3.2));
  after(rt, 30, () => rt.say('羽柴秀吉', '床几を払え！　わしが前へ出る。皆、わしに続け！', 3.4));
  after(rt, 34, () => {
    if (ctx.live(F.kato) && !F.kato.routed) {
      F.kato.stay = false; F.kato.order = 'move'; F.kato.dest = { x: STAND.x + 18, z: STAND.z - 4 };
      F.kato.onArrive = (g) => { if (!g.routed) { g.order = 'attack'; g.aggro = 24; g.seekRange = 34; } };
    }
    report(rt, '加藤光泰の足の速い組が、葦原を膝まで浸かって明智の横へ回りまする！');
  });
  after(rt, 40, () => {
    // 下がったまま待機していた堀の後詰も、知らせに合わせて中央を支える。
    // 退く時の到着処理を残すと、前へ出た後で再び待機してしまう。
    if (ctx.live(F.hori)) {
      F.hori.order = 'move'; F.hori.dest = { x: STAND.x - 8, z: STAND.z + 8 };
      F.hori.onArrive = (g) => { g.order = 'attack'; g.aggro = 24; g.seekRange = 34; };
    }
    report(rt, '池田様・堀様の手、前へ出まする！　中を支えよとの仰せ！');
  });
  after(rt, 62, () => report(rt, '神戸信孝様・丹羽様の備え、後ろに着到！'));
  after(rt, 64, () => { try { F.yfar?.nobutaka?.moveTo(20, 70, 50); F.yfar?.tenno?.push('B', 0); F.yfar?.tenno?.push('A', 0.35); } catch (e) { /* 遠景 */ } });
}

export function tick(rt, dt, ctx) {
  const F = rt.flags;
  // 一度岸へ寄っただけで、離れた所や討たれた間の時間まで守った事にしない。
  const holding = rt.player.u.alive && !rt.retryOpen && F.fieldAt === 4;
  if (holding) F.cntHoldT = (F.cntHoldT || 0) + dt;
  // 11/28 13:05 UTC クラウド 山崎の持ち主（K175・act bot --mobile 519・527秒：岸の印に着いて六秒なにも起きない★★。旗本の先手は六十 m 先から十数秒かけて寄る）：
  //   初めて岸の内に着いた時、高山右近が迎えて槍を揃えさせ、旗本の鬨が上がる（兵・強さ・刻限は同じ）
  //   13:20：三十歩の内に入った時に言うと、印（八歩）に着く頃には台詞が済んでいた（act bot 546秒）。印の十歩内に着いた時に言う
  if (holding && !F.cntArrSaid && Math.hypot(rt.player.u.pos.x - STAND.x, rt.player.u.pos.z - STAND.z) < 10) {
    F.cntArrSaid = true;
    rt.say('高山右近', '来てくれたか！　ここで槍を揃えよ、日向の旗本が寄せるぞ！', 3);
    try { rt.army.play('toki', { x: 14 * WD, z: -40 * WD }, 1); } catch (e) { /* 鬨の音 */ }
  }
  // 大旗はゆっくり南へ（近づく）
  if (F.bigFlag && F.bigFlagZ < -70) { F.bigFlagZ += dt * 0.25; F.bigFlag.position.z = F.bigFlagZ; F.bigFlag.position.y = rt.world.heightAt(30, F.bigFlagZ); }
  const el = rt.t - F.st0, left = ctx.aliveN(F.cntGs);
  // 11/18 クラウド 山崎の持ち主：act bot「簡単すぎる・もっと強い奴と斬り合いたい」（名のある将は本人1〜2）。
  //   光秀の旗本（溝尾茂朝と旗本の侍）は、岸に立つ本人が二十五歩内に居る間、本人へ打ちかかる。足軽は味方と斬り合う。本人の命が半分を切ったら放す（段6 の御牧と同じ型）
  if ((F.cntDuelT = (F.cntDuelT || 0) - dt) <= 0) {
    F.cntDuelT = 0.5;
    const me = rt.player.u, on = me.alive && me.hp >= me.maxHp * 0.5;
    // 11/19 02:15 クラウド 山崎の持ち主：描かずの数えで旗本の侍六人が本人を狙ったまま一太刀も振らなかった（段4 の刃 0回）
    //   ＝隊の号令が move のままだと侍は列の持ち場へ歩き、本人へ寄らない。隊の誰かが本人の二十歩内に来たら、隊ごと掛かる
    for (const g of F.cntGs) if (ctx.live(g) && !g.routed && g.order === 'move' && !(g._clsT && rt.t - g._clsT < 8) && g.units.some((u) => u.alive && !u.fleeing && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 20)) {
      g.order = 'attack'; g.onArrive = null;
    }
    // 11/28 12:25 UTC クラウド 山崎の持ち主（K175・act bot --mobile 527秒：段4 の十一秒目に本人が岸の印に着いても六秒なにも起きず、敵も寄らない★★。
    //   旗本は岸の西 (-16,4) の持ち場へ歩き、印の内の別の所に立つ本人へ向かわなかった）：本人が岸の三十歩内に着いたら、歩いている旗本の行き先を本人の足元へ（数と強さは同じ）
    // 同じ行き先を半秒ごとに置き直すと、隊が何度も行軍の支度をして足を止める。
    if (holding && on) for (const g of F.cntGs) if (ctx.live(g) && !g.routed && g.order === 'move' && (!g._cntTarget || Math.hypot(g._cntTarget.x - me.pos.x, g._cntTarget.z - me.pos.z) > 6)) {
      g._cntTarget = { x: me.pos.x, z: me.pos.z }; g.dest = g._cntTarget;
    }
    if (K1225CLS) for (const g of F.cntGs) {
      if (!ctx.live(g) || g.routed || g.order !== 'attack') continue;
      let sx = 0, sz = 0, n = 0;
      for (const u of g.units) if (u.alive && !u.fleeing) { sx += u.pos.x; sz += u.pos.z; n++; }
      if (n && Math.hypot(sx / n - STAND.x, sz / n - STAND.z) > 45 && Math.hypot(me.pos.x - STAND.x, me.pos.z - STAND.z) > 35) {
        g.order = 'move'; g._clsT = rt.t; g._cntTarget = null; g.dest = { x: STAND.x - 4, z: STAND.z - 2 }; g.onArrive = (q) => { q.order = 'attack'; };
        for (const u of g.units) if (u.target === me) { u.target = null; u.aiT = 0; }
      }
    }
    // 12/25 22:10 UTC クラウド 山崎の持ち主（12/25 19:46 の act bot：段4 の岸の印に本人が百秒立っても旗本が来ず討0＝旗本は岸より北で味方と斬り合ったまま
    //   order 'attack' で、上の行き先の置き直し（move の時だけ）にも kAssist（武将の居ない十人以下だけ）にも乗らなかった）：
    //   本人が岸に立ち命が半分より上で、二十五m 内に旗本の兵が八秒いなければ、本人から一番近い旗本の隊を本人の足元へ歩かせる（十五秒に一度・数と強さは同じ）。?k1225cnw=0 で前
    if (K1225CNW && holding && on) {
      let near = false;
      for (const g of F.cntGs) if (!near && ctx.live(g) && !g.routed) for (const u of g.units) if (u.alive && !u.fleeing && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 25) { near = true; break; }
      F.cntIdleT = near ? 0 : (F.cntIdleT || 0) + 0.5;
      if (F.cntIdleT >= 8 && rt.t - (F.cntCallT || -99) > 15) {
        let best = null, bd = 1e9;
        for (const g of F.cntGs) { if (!ctx.live(g) || g.routed) continue; const c = g.center?.(); if (!c) continue; const d = Math.hypot(c.x - me.pos.x, c.z - me.pos.z); if (d < bd) { bd = d; best = g; } }
        if (best && bd < (K1226YM2J ? 200 : 160)) {
          F.cntCallT = rt.t; F.cntIdleT = 0;
          best.order = 'move'; best._clsT = rt.t; best._cntTarget = { x: me.pos.x, z: me.pos.z }; best.dest = best._cntTarget; best.path = null; best.onArrive = (q) => { q.onArrive = null; if (!q.routed) q.order = 'attack'; };
          for (const u of best.units) if (u.target && u.target !== me && !u.swing) { u.target = null; u.aiT = 0; }
        }
      }
    }
    // 名のある敵と侍の強制的な集中は二人まで。残りは通常の戦いに任せる。
    let challengers = 0;
    for (const g of F.cntGs) for (const u of (ctx.live(g) && !g.routed && g.units) || []) {
      if (!u.alive || u.fleeing || u.woundOut || (u.type !== 'samurai' && u.type !== 'busho')) continue;
      const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (on && d < 25 && challengers < 2) { challengers++; if (u.target !== me) { u.target = me; u.atk = null; u.aiT = Math.min(u.aiT || 0, 0.3); } }
      else if (u.target === me && (!on || challengers >= 2) && !(K1225BES && on && d < 4)) { u.target = null; u.aiT = 0; }
    }
  }
  // 先手を早く崩しても、旗本の二陣が続いて寄せる（食い止める時は寄せの波で作る。体力で伸ばさない）
  if (!F.cnt2 && (K1226YM2J ? (el > 18 || (el > 8 && left <= F.cntN * 0.5)) : (el > 35 || (el > 25 && left <= F.cntN * 0.3)))) {
    F.cnt2 = true;
    const a2 = K1226YM2J ? { x: 18 * WD, z: -66 * WD } : { x: 30 * WD, z: -84 * WD };
    const g = enemyGroup(rt, { name: '明智の旗本の二陣', faction: 'akechi', anchor: a2, facing: 0.5, width: 12, formation: 'line', order: 'move', aggro: 30, seekRange: 44, morale: 90, dmgMult: 0.5, dmgMultPlayer: K1223MZO ? 0.6 : 1, speed: K1226YM2J ? 4.6 : 3.8 },
      ctx.ak(ctx.knot(18)));
    g.dest = { x: STAND.x - 6, z: STAND.z - 4 }; g.onArrive = (q) => { q.order = 'attack'; };
    F.cntGs.push(g); F.cntN = ctx.allN(F.cntGs);
    rt.army.play('toki', a2, 1.1);
    rt.say('堀秀政', '二陣が来る！　まだ退くな！', 2.6);
  }
  // 11/19 K358 iMac n-k15：本人が南岸の持ち場の外で戦い続けて段4が179秒止まった（act bot）。二陣が出て二分たてば旗本の先手は退く
  const late4 = F.cnt2 && el > 120 && F.cntHoldT >= 30;
  // 本人が持ち場に加わり二陣まで退けたら、残兵を追って離れていても空の岸へ戻さない。
  const cleared4 = F.fieldJoined && F.cnt2 && el > 60 && ctx.aliveN(F.cntGs) === 0;
  // 12/25 クラウド 山崎の持ち主（K1225YMK）：本人がこの段で二人討つまで旗本は退かない（百二十秒の保険あり・?k1225ymk=0 で前）
  // 12/26 02:55 UTC クラウド 山崎の持ち主（act bot 0248 一戦目：旗本の先手も二陣も本人に届く前に味方に討たれ、七十二秒で岸の敵が尽きてから四十八秒なにも無いまま百二十秒の保険を待った）：
  //   岸の敵が一人残らず尽き、本人が岸に二十秒立った後は、本人の討の数を待たない（?k1226ym2j=0 で前）
  //   03:10 act bot 0259：遠くを歩く二陣の兵は gone（軽い形）で数えから外れ、まだ寄せている間に尽きた事になった→歩く兵も数える
  //   12/26 05:00 act bot 0439 二戦目（528→588秒）：二陣も本人に届く前に味方に討たれ、本人の討0 のまま六十秒で明けた（kaito 12/06「任務は本人がやらないと進まない」・K1497）
  //   →岸が尽きても、その段の『明智の残り』（kAssist・本人の二十五m 内に敵が六秒いない時に味方の薄い向きから八人）を一度は出し、それが尽きてから明ける（百二十秒の保険は今まで通り・?k1226ym4k=0 で前）
  const empty4 = K1226YM2J && cleared4 && F.cntHoldT >= 20 && (!K1226YM4K || !ctx.kaSpent || ctx.kaSpent()) && !F.cntGs.some((g) => g && !g.routed && g.units.some((u) => u.alive && !u.fleeing && !u.woundOut));
  if (rt.player.u.alive && !rt.retryOpen && (!ctx.kOk || ctx.kOk() || empty4) && (late4 || cleared4 || holding && F.fieldAt === F.stage && F.cnt2 && ((F.cntHoldT > HOLD_SEC) || (el > 60 && ctx.aliveN(F.cntGs) <= F.cntN * 0.3)))) {
    for (const g of F.cntGs) ctx.rout(g);
    rt.say('堀秀政', '旗本の先手が退いたぞ！　中は持った。押し返せ！', 3.2);
    ctx.next();
  }
}
