// ======================================================================
// 第二次木津川口 ①の段：大筒で寄る小早を払う（約2分40秒〜5分40秒）
// 構成：docs/oda15_plan_1108.md の 25（3〜6 遠距離砲撃・鉄砲・船団接触）。
// 段の中ほどで、村上の小早が南へ回り、鉄砲船が撃ちかける。終わりに焙烙の煙が見え、②（火）への伏線にする。
// 段の長さは HOUGEKI_LEN（敵の体力は増やさない。寄せる船の数と間合いで埋める）。
// ======================================================================
// 11/28 クラウド 木津川口の持ち主（K652「全部の戦を10分ぐらいに」）：①を百八十→百四十秒へ。斬り込み三艘と鉄砲船・焙烙の伏線は残し、間を詰める。
export const HOUGEKI_LEN = 140;
// 12/12 13:40 UTC クラウド 木津川口の一時間の持ち主（act bot 1327 POSLOG：①の抜け駆け三艘は乗り口 z0・z8 に着き、z−8〜−12 の大筒に立つ本人から十m 離れた所で
//   甲板の味方に先に討たれた＝①の本人の討ち取り0・②も2）：抜け駆けの舟は、本人の今いる所に一番近い乗り口（−8・0・8）へ着ける（数・強さは同じ）。?k1212kzr=0 で前
const K1212KZR = !/[?&]k1212kzr=0(&|$)/.test(globalThis.location?.search || '');
const K1219KZR = !/[?&]k1219kzr=0(&|$)/.test(globalThis.location?.search || '');
export function raidDock(rt, fallback) {
  const p = rt.player?.u?.pos;
  if (!K1212KZR || !p || Math.abs(p.x) > 6) return fallback;
  return [-8, 0, 8].reduce((a, z) => Math.abs(z - p.z) < Math.abs(a - p.z) ? z : a, 0);
}

export function tick(rt, ctx, elapsed) {
  const F = rt.flags;
  const S = F.kzHou || (F.kzHou = { a: false, b: false });
  // 11/18 クラウド持ち主（act bot：開幕と①の二百七十秒、本人の討ち取り0）：①の四十秒で、村上の小早が一艘、
  //   引き付ける間を待たずに抜け駆けし、西の乗り口へ斬り込む（小競り合い・K306）。船と兵は沖の控えの物を使う。
  //   百十秒にもう一艘（焙烙の伏線の前・二度目の小競り合い）。
  //   11/19 クラウド持ち主（act bot 889秒：①215秒で本人の討ち取り0）：百六十秒に三艘目（段の終わり際の斬り込み・二艘目と同じ西の口の手前）。
  const raidN0 = elapsed >= 125 ? 3 : elapsed >= 88 ? 2 : elapsed >= 35 ? 1 : 0;
  // 12/19 クラウド 木津川口の一時間の持ち主（天王寺の関所 ✕：①の百四十秒は本人の百m 内の斬り合い 0・敵が少ない 38%）：
  //   村上の小早は大船を取り囲んで次々に斬り込んだ（公記）。抜け駆けを二十秒から二十二秒おきに六艘まで出し、①の間ずっと乗り口で斬り合いが続くようにする
  //   （一艘の人数・強さは同じ。舟の作りは一コマ一艘のまま）。?k1219kzr=0 で前
  const raidN = K1219KZR ? Math.min(6, elapsed >= 20 ? 1 + Math.floor((elapsed - 20) / 22) : 0) : raidN0;
  // 12/05 19:45 UTC クラウド 木津川口の持ち主（act bot 1933：①の百七十五秒で本人の討ち取り0・★「斬り合う相手が少なくて退屈」）：
  //   乗り口が前の小早で塞がっている・数の上限などで舟が出せないと、その抜け駆けは出さずに数だけ進み、二度と来なかった。
  //   出せなかった抜け駆けは二秒おきに出し直す（出せた時だけ数を進める）
  // 12/19 10:50 UTC 同じ持ち主（六艘の後 POSLOG：①の間ずっと本人の二十五m 内に抜け駆けの兵が十五〜二十人・命が二割まで削れた）：
  //   前の抜け駆けの兵が八人以上まだ戦っている間は、次の舟を出さない（数は進めず、減ってから出す）。?k1219kzw=0 で前
  let raidLive = 0;
  if (K1219KZR && !/[?&]k1219kzw=0(&|$)/.test(globalThis.location?.search || '')) for (const b of rt.flags.boats || []) if (b.raid && b.alive) for (const u of b.group?.units || []) if (u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut) raidLive++;
  if ((S.raid || 0) < raidN && raidLive < 8 && ctx.raid && !(rt.t < (S.raidRetry || 0))) {
    S.raidRetry = rt.t + 2;
    const n = (S.raid || 0) + 1;
    if (ctx.raid(rt, 'w', raidDock(rt, n === 2 ? 8 : 0)) && (S.raid = n)) rt.after(3, () => { if (rt.flags === F && F.step === 1 && rt.player.u.alive && !F.ending && !rt.over) rt.say('物見', '小早が船べりへ！　乗り口で敵を迎えよ！', 3.5); });
  }
  if (!S.a && elapsed >= 62) {
    S.a = true;
    rt.say('物見', '敵の小早が南へ回るぞ！　鉄砲船も来る！', 3.5);
    rt.army.playFar('sig_kakari_taiko', { x: -40, z: 70 }, 0.8);
    ctx.surge(rt);
    // 鉄砲の音は舟上の射手が実際に撃った時に鳴らす。退く船や沈み始めた船から空の銃声を出さない。
  }
  if (!S.b && elapsed >= 110) {
    S.b = true;
    // 退いた舟や空の舟から焙烙の予告を出さない。実際に投げられる乗員が残る舟だけ。
    for (const b of F.boats) if (b.alive && !b.big && !b.supply && !b.damageStage && !b.withdrawing && !b.group?.routed &&
      b.group?.units.some((u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && u.shipBoat === b && !u.shipTransit?.active)) {
      rt.say('九鬼嘉隆', '焙烙が来るぞ！　船べりに水桶を用意せよ！', 4);
      rt.army.smoke(b.x, 1.5, b.z, 0, 0, 0.4); break;
    }
  }
  return elapsed >= HOUGEKI_LEN && F.cannonHits >= 1;
}
