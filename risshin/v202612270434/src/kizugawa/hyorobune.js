// ======================================================================
// 第二次木津川口 ⑤の後半：兵糧船を止める（約11分〜13分半）
// 構成：docs/oda15_plan_1108.md の 25（12〜15 毛利船団撤退・補給船撃破・本願寺補給路遮断）。
// 大将船が崩れて船団が退く陰から、荷を積んだ関船が二艘、大坂（東）へ抜けようとする。
// 自分は西の大筒で撃つ。味方の大船も漕ぎ出して追う（九十秒たっても動く船は味方が止める＝負けにしない）。
// 船と兵は既存の物（沖の関船・九鬼の大船）を使い、増やさない。
// ======================================================================
import { sfx } from '../audio.js';

// 11/19 クラウド持ち主（act bot 889秒・⑤＋兵糧船＋余韻で212秒・討ち取り2）：二艘目と味方の援護を早め、段を百五十秒→百二十秒の刻限へ（船の数と斬り込みは減らさない）。
// 11/28 クラウド持ち主（K652・K673 評価の紙「16分で長め・10〜15分」：act bot 932〜992秒）：二艘目を二十秒・味方の撃ち止めを六十秒・刻限を百秒へ詰める。
// kaito_play_1211 の7（待つだけの時間をやめる）：荷船が大筒の届く所へ来るまで本人が三十五秒立つだけだった（journey_trace 481〜517秒）。
//   遠い間（大筒から六十m より先）だけ荷船の櫓を早める（出る所・道・数は同じ・急に湧かせない）。?k1211k=0 で前
const G1225KZ = typeof location === 'undefined' || !/[?&]g1225kz=0(&|$)/.test(location.search);
const K1223KZG = typeof location === 'undefined' || !/[?&]k1223kzg=0(&|$)/.test(location.search);
const K1223KZR = typeof location === 'undefined' || !/[?&]k1223kzr=0(&|$)/.test(location.search);
const K1211K = typeof location === 'undefined' || !/[?&]k1211k=0(&|$)/.test(location.search);
const K1226KZHY = !/[?&]k1226kzhy=0(&|$)/.test(globalThis.location?.search || '');
export const HYORO_LEN = 75;   // 11/28 18時台（K652）百→七十五秒。   // 未処理の船への援護を始める刻限（命中後の八秒は見届ける）

export function start(rt, ctx) {
  const F = rt.flags;
  if (F.step >= 6) return;
  F.step = 6; F.stepT = rt.t;
  const S = (F.kzHyoro = { t0: rt.t, ships: [], second: false, ally: false, done: false, pk0: F.pk || 0 });
  rt.setPhase('supply'); rt.objProgress('main', '');
  rt.objDone('main');
  rt.obj('main', '西の大筒で大坂行きの兵糧船を止めよ', 'main');
  rt.army.playFar('sig_kakari', { x: -90, z: 60 }, 0.7);
  rt.say('物見', '退く船の陰に兵糧船じゃ！　大坂へ向かうぞ！', 3.5);
  rt.after(4, () => { if (rt.flags === F && rt.player.u.alive && !F.ending && !rt.over && F.kzHyoro === S && !S.done) rt.say('九鬼嘉隆', '兵糧船を通すな！　大筒で横腹を撃て！', 3.5); });
  const b = ctx.launchSupply(rt);
  if (b) S.ships.push(b);
  ctx.armCannons(rt);
}

function sinkByAlly(rt, b) {
  const F = rt.flags;
  b.damageStage = 1; b.hitAt = rt.t; b.leak = true; b.rudderLost = true; b.stopping = true; b.smashed = true;
  rt.army.play('volley', { x: b.x + 30, z: b.z - 30 }, 1.2);
  rt.army.smoke(b.x, 1, b.z, 0, 0, 3);
  rt.army.burst?.(b.x, 1.4, b.z, 14, 'dust', 1, 0, 0, true, 2);
  if (F.cannonSplash) { F.cannonSplash.at = rt.t; F.cannonSplash.mesh.position.set(b.x + 1.5, 0.5, b.z); }
}

// 毎コマ。段が終わったら true。
export function tick(rt, dt, ctx) {
  const F = rt.flags, S = F.kzHyoro;
  if (!S || S.done) return false;
  const t = rt.t - S.t0;
  // 玉込め中も操作札を残し、発砲側で待つ理由を伝える。①④の大筒と同じ扱い。
  // 12/25 ⑤の九：ここが前の 2.6 のままで、この段だけ打つ釦の出る幅が毎コマほかの段（3.4）より狭くなっていた。幅は戦の側（ctx.btnR）から（?g1225kz=0 で前）
  for (const c of F.guns || []) if (c.interact) c.interact.r = (G1225KZ && ctx.btnR) || 2.6;
  // 出航できなかった荷船は二秒後に呼び直す。刻限を過ぎたら、残る船の処理を優先する。
  if (S.ships.length < (t >= 20 ? 2 : 1) && t < HYORO_LEN + 20 && rt.t >= (S.supplyRetryAt || 0)) {
    S.supplyRetryAt = rt.t + 2;
    const b = ctx.launchSupply(rt);
    if (b) {
      S.ships.push(b);
      if (S.ships.length === 2) { S.second = true; rt.say('物見', 'もう一艘、南の沖から来るぞ！', 3); }
    }
  }
  if (K1211K) for (const b of S.ships) if (b.alive && !b.damageStage && !b.passed) {
    const c = F.guns?.[1]; if (c) b.sp = Math.hypot(b.x - c.x, b.z - c.z) > 60 ? 6.5 : 3.2;
  }
  // 11/18 クラウド持ち主（act bot「斬り合う相手が少なくて退屈」・この段の百四十秒は討ち取り0）：
  //   荷船を通すため、守りの小早が一艘、西の大筒を黙らせに乗り口へ斬り込む（大筒の前で斬り合ってから撃つ）。船と兵は沖の控えの物を使う。
  if (!S.guard && t >= 8 && rt.t >= (S.guardRetryAt || 0) && ctx.rear) {
    const g = ctx.rear(rt, 'w', 0);
    if (g) {
      S.guard = true;
      rt.after(3, () => { if (rt.flags === F && F.kzHyoro === S && !S.done && rt.player.u.alive && !F.ending && !rt.over) rt.say('物見', '兵糧船の護衛が来るぞ！　西の大筒を守れ！', 3); });
    } else S.guardRetryAt = rt.t + 2;
  }
  // 12/23 クラウド持ち主（12/20 04:55 の [未]「退屈」の揺れ：この段の百秒余り甲板の敵が0・まとめて寄せると逆寄せと重なり溜まる）：
  //   一艘目の後、甲板の敵がいなくなったら二十秒おきに一艘ずつ護衛の小早を小出しにする（四艘まで・段の百五十秒まで・海の逆寄せが始まったら出さない）。
  //   船と兵は沖の控えの物（rear と同じ）で増やさない。?k1223kzg=0 で前
  if (K1223KZR) for (const b of F.boats || []) if (b.alive && b.rear && b.kzSeenAt === undefined) b.kzSeenAt = rt.t;
  if (K1223KZG && S.guard && (S.guardN || 1) < 4 && t < 150 && !F.kzGy && rt.t >= (S.guardNextAt || (S.guardNextAt = rt.t + 20)) &&
      (F.deckAttackers || 0) < 1 && ctx.rear && !F.ending) {
    let g = ctx.rear(rt, (S.guardN || 1) % 2 ? 's' : 'w', 0);
    // 甲板に敵がいないのに乗り口を空の舟（乗員を下ろし切った舟）がふさいで出せない時は、その舟を退かせて口を空ける（⑤では乗り移れない前の段の舟も含む・描かずの写し 12/23：乗り口が埋まり三艘目が出ず）。
    if (!g) {
      for (const b of F.boats || []) if (b.alive && b.landed && (!b.remaining || !b.rear) && !b.big && !b.supply && !b.ranged && !b.withdrawing) b.withdrawing = true;
      // 12/23 13:05 クラウド持ち主（描かずの三秒ごとの写し 1255：w-8 の rear の舟が乗り口へ着かずに百三十秒浮いたまま口をふさぎ、三艘目が出なかった）：
      //   段に入って四十五秒を越えても着かない rear の舟は、乗員を乗せたまま沖へ退かせて口を空ける（舟と兵は増やさない）。?k1223kzr=0 で前
      if (K1223KZR) for (const b of F.boats || []) if (b.alive && !b.landed && b.rear && !b.withdrawing && !b.damageStage && !b.big && !b.supply && !b.ranged && rt.t - (b.kzSeenAt ?? rt.t) > 45) {
        b.withdrawing = true; b.remaining = 0; b.approach = null; b.hold = null;
        if (b.group) b.group.reserveCount = 0;
        b.t = { x: F.bigSunk ? -45 : -350, z: F.bigSunk ? 180 : 220 };
      }
      g = ctx.rear(rt, (S.guardN || 1) % 2 ? 's' : 'w', 0);
    }
    S.guardNextAt = rt.t + (g ? 20 : 3);
    if (g) S.guardN = (S.guardN || 1) + 1;
  }
  // 味方の大船が漕ぎ出して荷船を追う（九鬼の船団の動き）
  if (!S.ally && t >= 24) {
    S.ally = true;
    // 下知を受けた二番・三番船だけを出す。残る三艘は川口をふさぐ持ち場に残す。
    for (let i = 0; i < Math.min(2, F.escorts?.length || 0); i++) {
      const e = F.escorts[i];
      if (e.group?.routed) continue;
      e.sortie = true; e.nextSortie = rt.t + 999; e.t.x = e.homeX - 40; e.t.z = e.homeZ + 20;
    }
    rt.say('九鬼嘉隆', '二番・三番船、漕ぎ出せ！　兵糧船の行く手を塞げ！', 3);
    sfx('horagai', 0.5);
  }
  // 12/26 13:58 UTC クラウド 木津川口の一時間の持ち主（kaito 12/06「何もしなくても段が進むのは不可」・K1226KZHY）：本人が大筒へ来ず一人も討たないでも、
  //   味方の大船が荷船を撃ち止めて段が済んでいた。味方の手伝いは本人が大筒へ来るか、この段で討った後だけ。何もせず締まりの刻に来たら兵糧船を通した負け（?k1226kzhy=0 で前）
  const kzMe = rt.player?.u; // 試しの rt には本人が居ない事がある（関所の kizugawa-flow・t1225_goals1）
  if (K1226KZHY && !S.own && kzMe?.alive && ((F.pk || 0) > (S.pk0 ?? 0) || (F.guns || []).some((c) => c.post && ctx.dist(kzMe, c.post) <= 3))) S.own = true;
  const allyOk = !K1226KZHY || S.own;
  // 七十五秒たっても動く荷船は、追った味方の大船が撃ち止める（主人公の手柄にはしない）。
  // 二艘目の到着が遅れても、刻限で未処理の船を残して締めず、命中後の八秒まで見届ける。
  for (const b of S.ships) if (b.alive && !b.damageStage && !b.passed &&
      allyOk && (rt.t - (b.bornAt ?? S.t0) >= 48 || t >= HYORO_LEN)) {
    sinkByAlly(rt, b);
    rt.say('九鬼嘉隆', '味方の砲撃が兵糧船に当たったぞ！', 3);
  }
  // 寄せられる関船が尽きた場合も、存在しない船を待ち続けない。
  const settled = S.ships.every((b) => !b.alive || b.passed || b.stopped);
  // 命中時刻が失われた手負いの船も、もう一度八秒かけて止まる。
  // 止まっていない船を残したまま、刻限だけで任務を終えない。
  for (const b of S.ships) if (b.alive && !b.passed && !b.stopped && b.damageStage && !Number.isFinite(b.hitAt)) b.hitAt = rt.t;
  const stopping = S.ships.some((b) => b.alive && !b.passed && !b.stopped && b.damageStage);
  // 刻限間際に出た船も、味方の砲撃と着弾後の八秒を見届ける。
  const active = S.ships.some((b) => b.alive && !b.passed && !b.stopped && !b.damageStage);
  if (!allyOk && t >= HYORO_LEN + 20 && ctx.lose) { ctx.lose(rt, '兵糧船を大坂へ通した。持ち場を立て直せ！'); if (F.ending || rt.over) { S.done = true; return false; } }   // 負けにできない時は今の締めへ
  if (S.second && settled && t >= 45 || t >= HYORO_LEN + 20 && !stopping && !active) {
    S.done = true;
    const mine = S.ships.filter((b) => b.hitByPlayer && b.stopped).length;
    if (mine > 0) rt.award((t2) => { t2.special = { label: '大坂へ向かう兵糧船を大筒で止めた', pts: 6 * mine }; }, '兵糧船を止めた');
    return true;
  }
  return false;
}

export function pin(rt) {
  const F = rt.flags;
  return F.step === 6 && !F.kzHyoro?.done ? (F.cannonPost || F.guns?.[1])?.post : null;
}
