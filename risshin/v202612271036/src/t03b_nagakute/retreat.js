// ======================================================================
// 小牧・長久手 二　⑦の段「羽柴勢を退かせる」（12〜15分）
//   仏ヶ根で崩れた池田勢の落ち武者が、赤備えに追われて西の細ヶ根へ逃げる。主人公はその後ろについて追手を払いながら退く。
//   落ち武者が細ヶ根の堀の旗まで着く（か、時が経つ）と退き切った事になる。主人公一人が先に駆け抜けても締めない。
// ======================================================================
import { allyGroup } from '../bhelp.js';
import { wideOf } from '../field_wide.js';
const WD = wideOf('t03b_nagakute');   // K834 共通の倍（field_wide.js）

// 終戦後は、遅れて予約の撤退命令や助けを求める声を出さない。
function laterSay(rt, delay, who, line, sec) {
  rt.after(delay, () => { if (!rt.flags.ending && !rt.over && rt.player?.u?.alive !== false && rt.flags.stage === 6) rt.say(who, line, sec); });
}

export function start(rt, K) {
  const F = rt.flags, P = rt.player.u.pos;
  // 池田の落ち武者（傷を負って逃げる）。主人公の少し西から細ヶ根へ
  // 12/19 クラウド 長久手の持ち主：天王寺の関所で「指物無し 9（池田勢の落ち武者）」＝指物を捨てた姿（flag: null）だった。
  //   kaito 12/04「指物の無い兵は無しに」・K483「その家の指物を全員に」に合わせ、池田の揚羽の指物を背負わせる。?k1219ochi=0 で前
  const noSashi = /[?&]k1219ochi=0/.test(globalThis.location?.search || '') ? { flag: null } : {};
  F.ochi = allyGroup(rt, { name: '池田勢の落ち武者', fullStrength: true, anchor: { x: P.x - 8, z: P.z - 4 }, facing: -Math.PI / 2, width: 4, formation: 'column', aggro: 6, seekRange: 6, speed: 2.6, order: 'move', march: true, noAI: true, noRout: true, dmgMult: 0.5 },
    K.fl([{ type: 'samurai', n: 2, o: { ...noSashi } }, { type: 'ashigaru', n: 8, o: { ...noSashi } }], 'ageha'));
  F.ochi.dest = { x: K.EXIT.x + 6, z: K.EXIT.z };
  F.ochi.onArrive = (q) => { q.march = false; q.order = 'hold'; };
  // 11/18 17:22 歴史好き bot 500秒（★★ 2回）：落ち武者六人が行く手に出た赤備えの前で移動の下知のまま棒立ちした→ 六歩内に来た追手には振り向いて打ち合う（aggro 2→6）
  for (const u of F.ochi.units) { u.hp = Math.min(u.hp, u.maxHp * 0.6); u.invuln = false; }
  F.ochiN0 = F.ochi.units.length;
  // 11/18 23:15 act bot 536秒：細ヶ根の信吉の馬廻九人が、迫る赤備えを前に持ち場で二十秒立った（aggro 1〜2 のまま）→ 持ち場は動かず、十歩内の追手とは打ち合う
  if (K.live(F.hideG)) { F.hideG.aggro = 10; F.hideG.seekRange = 10; }
  laterSay(rt, 4, '池田の足軽', 'お助けを……！　足が、もう……', 2.8);
  laterSay(rt, 18, '堀秀政', '細ヶ根で鉄砲を揃えて待つ！　生きておる者を連れて参れ！', 3.2);
  laterSay(rt, 40, '使番', '家康の本隊は追わず、小幡城へ引く様子にござる', 3.2);
}
// 退き切ったか（主人公が細ヶ根に着き、落ち武者も着くか散るか、時が経った）
function canChase(u) {
  return u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget;
}
export function chasing(g) {
  return g && !g.routed && g.order !== 'retreat' && g.order !== 'flee' &&
    g.units.some((u) => canChase(u));
}
function reachedRetreaters(rt, u) {
  const P = rt.player.u.pos;
  if ((u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < 18 * 18) return true;
  // 追手は主人公だけでなく、遅れて退く池田の兵にも掛かる。
  // 主人公が先に細ヶ根へ着いても、実際に落ち武者へ迫った追撃を見落とさない。
  const g = rt.flags.ochi;
  if (g) for (const v of g.units) {
    if (v.alive && !v.gone && (u.pos.x - v.pos.x) ** 2 + (u.pos.z - v.pos.z) ** 2 < 18 * 18) return true;
  }
  return false;
}
export function done(rt, K, atGoal, el) {
  const F = rt.flags;
  // 出しただけの遠い追手は数えず、主人公か逃げる池田の兵への接近を覚える。
  // 追撃終了の判定より先に記録し、この刻みに迫った追手にも撤退の下知を渡す。
  if (!F.pursuitMet) for (const g of F.pursuit || []) {
    if (chasing(g) && g.units.some((u) => canChase(u) && reachedRetreaters(rt, u))) {
      F.pursuitMet = true;
      break;
    }
  }
  // 追手が迫った後は百五十秒で追撃を終える。まだ遠方の追手だけなら接近を待つ。
  // 時間だけで達成にせず、追手が実際に退く下知と、主人公の到着をそろえる。
  // 倒れたまま生きている追手や退いた組は、もう追えない。生存だけで接近を待つと退路で刻限まで止まる。
  // 戦場から去った追手は戻らないため、健在でも追撃には数えない。
  const pursuitEnded = F.pursuit?.length && !F.pursuit.some(chasing);
  // 11/18 クラウド（長久手の持ち主）：細ヶ根に着いた後、追手が六十 m 内に二〜四人まで減っても刻限まで二十秒ほど待つだけだった（描かずの通し 689〜711秒・写真 patrol22_480s）。
  //   追手が迫った後、着いて七十秒を過ぎ、六十 m 内に生きた追手が四人以下なら追撃は尽きたと見る
  const P = rt.player.u.pos;
  if (atGoal) F.exitSeen = true;
  let nearby = 0;
  if (atGoal && el >= 48 && F.pursuitMet && !F.pursuitClosed) {
    for (const g of F.pursuit) if (chasing(g)) for (const u of g.units) {
      if (canChase(u) && (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2 < 3600) nearby++;
    }
  }
  // 崩れた組や退却を命じられた組は追手に数えず、毎コマ一時の配列も作らない。
  const thin = atGoal && el >= 48 && F.pursuitMet && nearby <= 4;
  // 追手が地形や他の兵に阻まれて近づけない場合も、細ヶ根に着いて十分待てば追撃を打ち切る。
  // 一手も現れていない場合は引き続き出現を待つ。
  // 一度到着して敵に押し戻された場合も、細ヶ根の近くで待っていれば追撃を終える。
  const stranded = F.exitSeen && Math.hypot(P.x - K.EXIT.x, P.z - K.EXIT.z) < 60 && el >= 150 && F.pursuit?.length > 0;
  // 出た五手を全て退けた後は、接近の記録がなくても空の戦場で刻限を待たせない。
  const defeated = atGoal && el >= 52 && F.pursuit?.length >= 5 && pursuitEnded;
  // 兵の枠が空かず追手を一手も出せない場合も、細ヶ根に着いて十分待てば撤退できる。
  const noPursuit = F.exitSeen && !F.pursuit?.length && el >= 150 && Math.hypot(P.x - K.EXIT.x, P.z - K.EXIT.z) < 60;
  if ((el >= (K.RETREAT_T || 150) || thin || defeated) && (F.pursuitMet || pursuitEnded || stranded || noPursuit) && !F.pursuitClosed) {
    F.pursuitClosed = true;
    // 枠不足で既存の徳川勢を追手にした場合、その組は waves に入っていない。
    for (const groups of [F.waves, F.pursuit]) for (const g of groups) if (K.live(g)) {
      g.noAI = true; g.focus = null; g.order = 'retreat';
      // 回り込みの到着時に攻撃へ戻す下知も取り消し、退却先で追撃を再開させない。
      g.onArrive = null;
      g.dest = { x: 145 * WD, z: 60 * WD }; g.aggro = 0; g.seekRange = 0;
      for (const u of g.units) { u.target = null; u.watch = null; }
    }
    // 追手を全て討ち取った場合もここへ来る。生きた追手の撤退と決めつけない。
    rt.say('使番', noPursuit ? '細ヶ根まで退かれよ！' : '赤備えの追撃が止まりました！　西の細ヶ根まで退かれよ！', 3);
  }
  // 11/19 クラウド（長久手の持ち主）：一戦 8〜9分を7分へ。退く段の最短 75→52秒・刻限待ち 110→90秒
  // 12/05 10:20 UTC クラウド 長久手の持ち主：追撃が締まった後に本人が追手の残りを追って細ヶ根の印から三十〜六十歩離れ、
  //   印へ戻るまで段が締まらず百秒余り延びた（描かずの数え 490〜594秒）。一度着いた後は、締まった時に印の三倍の内なら退き切った事にする
  if (F.pursuitClosed && F.exitSeen && el >= 52 && Math.hypot(rt.player.u.pos.x - K.EXIT.x, rt.player.u.pos.z - K.EXIT.z) < 60) return true;
  if (!atGoal || el < (F.pursuitClosed ? 52 : 90)) return false;
  if (F.pursuitClosed) return true;
  if (!F.pursuit?.length) return false;
  // 堀の殿などが追手を全て討ち取った場合も退き切れる。
  // 一度迫っただけでは追撃は終わっていない。落ち武者が先に着いても、
  // 健在の追手が残る間は追撃終了の下知まで殿を続ける。
  if (!pursuitEnded) return false;
  const c = K.live(F.ochi) ? F.ochi.center() : null;
  return !c || Math.hypot(c.x - K.EXIT.x, c.z - K.EXIT.z) < 24 || el > 150;
}
// 生きているだけで遠くに残った兵を「細ヶ根まで連れて退いた」人数に入れない。
export function saved(rt, K) {
  let n = 0;
  for (const g of [rt.flags.men, rt.flags.ochi]) if (g) for (const u of g.units) {
    if (u.alive && !u.gone && Math.hypot(u.pos.x - K.EXIT.x, u.pos.z - K.EXIT.z) < 24) n++;
  }
  return n;
}
