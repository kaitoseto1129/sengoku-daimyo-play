// ======================================================================
// 岩石城　④二の丸の曲輪（9〜12分）：門を抜けた先の狭い曲輪で城兵と乱戦。小屋に火が回り、煙の中で斬り合う
//   城兵（二の丸の城兵）は始めから曲輪の奥で構えている（setup の foe）。段に入ると打って掛かり、少しして矢倉の下から新手。
// 呼び方：go(4) で start(rt, K)、update の段4で update(rt, K) が true を返したら go(5)。
// ======================================================================
import { sfx } from '../audio.js';
import { hut } from '../props.js';

export const NINO = { x: -32, z: 32 };   // 二の丸の曲輪の中ほど（門の内と本丸の口の間）
// 11/19 クラウド持ち主 ⑥（段4 170秒の写真：「火の中の城兵」の火が草の上に浮く炎だけで、燃える物が無かった）：
//   曲輪の両脇（門から本丸への筋 x+z=0 から十一〜十三m 外）に掘立の小屋四つを建て、段4でその屋根に火を掛ける
const K1223GAN33_OFF = typeof location !== 'undefined' && /[?&]k1223gan33=0\b/.test(location.search);
const K1224GAN45_OFF = typeof location !== 'undefined' && /[?&]k1224gan45=0\b/.test(location.search);   // 12/24 11時 クラウド t07：曲輪で十四m 内に城兵がいないまま四秒なら残りを寄せる
const K1224GAN44_OFF = typeof location !== 'undefined' && /[?&]k1224gan44=0\b/.test(location.search);   // 12/24 11時 クラウド t07：段4 の済みの筋の全部を本人の一討ち（か九十秒・打ち切り）と合わせる
const K1224GAN43_OFF = typeof location !== 'undefined' && /[?&]k1224gan43=0\b/.test(location.search);   // 12/24 08時 クラウド t07：段4 の城兵が尽き本人が一人討っていれば、曲輪に入った印が無くても済
const K1224GAN41_OFF = typeof location !== 'undefined' && /[?&]k1224gan41=0\b/.test(location.search);   // 12/24 04時 クラウド t07：段4 の『大半を討ち払った』は本人の一討ちと合わせて
const HUTS = [[-30, 46, 4.4, 3.2, 2.6], [-46, 30, 4.8, 3.4, 2.4], [-20, 36, 4, 3, 2.1], [-36, 18, 4.2, 3, 2]];
export function build(rt) {
  for (const [x, z, w, d] of HUTS) { try { rt.scene.add(hut(rt.world, x, z, w, d, -Math.PI / 4)); } catch (e) { console.warn(e); } }
}

export function make(rt, K) {
  // 野戦の回り込みで本丸の塀へ集まらず、二の丸の持ち場から寄せ手と戦う。
  const g = K.foe('二の丸の城兵', NINO, [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 10 }], { aggro: 5, width: 5, noAI: true, ...(/[?&]k1223gan36=0\b/.test(typeof location !== 'undefined' ? location.search : '') ? {} : { capKeep: 13 }) });   // 12/24 クラウド t07 K1223GAN36：本物の兵の上限を味方が埋めても書いた人数を出す
  // 11/18 持ち主（act bot）：煙の曲輪で城兵に囲まれ、一突きの床三十余りが続いて倒れた（二の丸の城兵70の傷）。小屋が燃え浮き足立つ守りなので打ち込みを七割半に（床もこの倍に従う）
  g.dmgMult = Math.min(g.dmgMult ?? 1, 0.75);
  // 12/12 12時 クラウド t07（act bot --mobile 1233 の297秒 段4 倒れ：曲輪の城兵の足軽が二m から一突き二十四を三秒ごとに重ね、受けた傷の一番（二の丸の城兵72））：
  //   本人への倍を、同じ曲輪の矢倉の下の新手（六割）と揃える（兵の数・味方への打ち込みは同じ・?k1212gan17=0 で前）
  if (!/[?&]k1212gan17=0\b/.test(typeof location !== 'undefined' ? location.search : '')) g.dmgMultPlayer = 0.6;
  return g;
}

export function start(rt, K) {
  const F = rt.flags, W = rt.world;
  F.n4 = { t0: rt.t };
  rt.obj('s4', K.TEXT[3], 'main');
  rt.marker('t07', NINO, '二の丸', { h: 3 });
  // 曲輪の小屋に火（攻め手が火を掛け、一気に畳みかけた伝え）
  for (const [i, [x, z, , , s]] of HUTS.entries()) rt.after(i * 2.5, () => { try { W.addFire(x, z, { size: s, h: 2.2, blackSmoke: true }); } catch (e) { /* 飾り */ } });
  const g = F.nino;
  // 11/18 クラウド（K358）：門を抜けた本人が蒲生勢より先に曲輪へ入り、城兵十三が一人の本人へ打って出て act bot が倒れた（15m 内の味方0）。打って出るのは味方が寄ってから（update）
  if (g && g.count) g.noRout = true;
  rt.say('蒲生郷成', '二の丸じゃ！　小屋に火を掛けよ、煙に紛れて討ち払え！', 3.2);
  rt.after(6, () => { if (F.stage === 4) rt.say('蒲生の侍', '火が回るぞ！　煙を吸うな、低く進め！', 2.8); });
  // 新手は三十秒前に声と物音で知らせる（全戦共通の後詰の予告）。
  rt.after(10, () => {
    if (F.stage !== 4 || F.ending || F.nino2) return;
    rt.army.play('eshout', { x: -22, z: 22 }, 0.9);
    rt.say('蒲生の侍', '矢倉の下に城兵が集まっておる！', 2.8);
  });
  // 矢倉の下から新手（四十秒。曲輪の城兵が先に討ち減れば update で早める）
  rt.after(40, () => spawn2(rt, K));
  sfx('taiko', 0.7);
}

// 矢倉の下の新手。一度だけ出す
function spawn2(rt, K) {
  const F = rt.flags;
  if (F.stage !== 4 || F.ending || F.nino2) return;
  F.nino2 = K.foe('矢倉の下の新手', { x: -22, z: 22 }, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 8 }], { aggro: 16, width: 4, noAI: true, noGuard: true });
  // 11/21 17:20 持ち主 K582（POSLOG：新手の十人は矢倉の下 (-22,22) でなく本丸の東の外 (27,3)〜(31,3) に出ていた＝共通の「見える所に湧かせない」（battle.js guardSpawn）が
  //   本人の目の先の矢倉の下を避けて本丸の向こうへずらし、曲輪へ戻る綱で本丸の東の塀 (27,14) に固まった。11/19 の (27,14) の重なりも同じ元）：
  //   「矢倉の下から新手じゃ」の声と一緒に、矢倉の下に出す（noGuard。本能寺の味方の新手と同じ）
  // 11/21 17:10 持ち主 K582（act bot 3本とも：新手は出て十秒で本丸の内 (-9,12)・(-16,0)・(-17,-17) まで攻めの寄せ（seekRange 30）で追って行き、
  //   二十八m の綱で曲輪へ戻されても本丸の塀に阻まれて一点に固まり、曲輪の本人は誰とも斬り合えず段4が百二十秒動かなかった）：
  //   新手は曲輪の持ち場の兵。持ち場（矢倉の下と曲輪の中ほどの間）で構え、十八m 内へ来た寄せ手に打って掛かる
  F.nino2.order = 'hold'; F.nino2.anchor = { x: (NINO.x - 22) / 2, z: (NINO.z + 22) / 2 }; F.nino2.aggro = 18; F.nino2.seekRange = 18; F.nino2.noFrontline = true; F.nino2.noRout = true; F.nino2.dmgMultPlayer = 0.6;
  // 曲輪の新手も城兵と同じ打ち込みにする。本人への倍率だけでは近接の一太刀の下限に効かない。
  F.nino2.dmgMult = Math.min(F.nino2.dmgMult ?? 1, 0.75);
  F.foes.push(F.nino2);
  F.n4.n2At = rt.t;
  rt.army.play('eshout', { x: -22, z: 22 }, 1.4);
  rt.say('蒲生の侍', '矢倉の下から新手じゃ！', 2.6);
}

export function update(rt, K) {
  const F = rt.flags, el = rt.t - F.n4.t0;
  if (!F.n4.out && !(F.n4.outCheckAt > rt.t)) {
    F.n4.outCheckAt = rt.t + 1;
    const P = rt.player.u; let n = 0;
    for (const q of rt.army.units) if (q.alive && q.team === P.team && q !== P && !q.isStruct && !q.fleeing && Math.hypot(q.pos.x - P.pos.x, q.pos.z - P.pos.z) < 20 && Math.hypot(q.pos.x - NINO.x, q.pos.z - NINO.z) < 30) n++;
    // 門の後ろの味方を数えたり、時だけで出撃すると、先に入った本人が孤立して囲まれる。
    // 本人が曲輪から離れている時は、従来どおり味方との戦いを待たせない。
    if (n >= 8 || (el > 25 && Math.hypot(P.pos.x - NINO.x, P.pos.z - NINO.z) >= 30)) { F.n4.out = true; const g = F.nino; if (g && g.count) { g.order = 'attack'; g.aggro = 16; g.seekRange = 30; } }
  }
  // 11/19 08:10 持ち主（act bot 3本：段4が十五〜二十二秒で、新手の出る四十秒の前に曲輪の十三人を討ち尽くし、矢倉の下の新手が一度も出なかった＝火の曲輪の乱戦が一合で終わる）：
  //   曲輪の城兵が四人以下に減ったら、新手を四十秒を待たず今出す（二の波。新手を討ち払うまで段を済みにしない）
  if (!F.nino2 && el > 6 && (F.nino ? K.fighting(F.nino) : 0) <= 4) spawn2(rt, K);
  // 曲輪の城兵も新手と同じく、追い過ぎて本丸の塀に詰まらないよう持ち場へ戻す。
  if (!(F.n4.leashAt > rt.t)) {
    F.n4.leashAt = rt.t + 1;
    for (const g of [F.nino, F.nino2]) if (g) for (const u of g.units) {
      if (!u.alive || u.fleeing || u.woundOut || Math.hypot(u.pos.x - NINO.x, u.pos.z - NINO.z) < 28) continue;
      u.target = null; u.atk = null; u.swing = null; u.aiT = 2; u.moveTo = { x: NINO.x + 8 + (Math.random() - 0.5) * 8, z: NINO.z - 8 + (Math.random() - 0.5) * 8 };
    }
  }
  const left = (F.nino ? K.fighting(F.nino) : 0) + (F.nino2 ? K.fighting(F.nino2) : 0);
  // 時間だけで「討ち払った」にしない。寄せ手と実際に斬り合ってから撤退の時を数える。
  if (F.n4.fightT == null && !(F.n4.checkAt > rt.t)) {
    F.n4.checkAt = rt.t + 0.5;
    for (const g of [F.nino, F.nino2]) {
      if (!g) continue;
      for (const u of g.units) {
        if (!u.alive || u.fleeing || u.woundOut) continue;
        const target = rt.army.nearestEnemy(u, 6, (v) => !v.noTarget && !v.isStruct && !v.fleeing && Math.abs(v.pos.y - u.pos.y) < 3 && !rt.army.wallBetween(u.pos, -1, v.pos));
        if (target) { F.n4.fightT = rt.t; break; }
      }
      if (F.n4.fightT != null) break;
    }
  }
  // 討ち減らされた時も、長引いた時も、残兵は本丸へ退く。少数だけ曲輪で戦い続けない
  // 全員を討ったら、新手の到着や最低秒数のためだけに空の曲輪で待たせない。
  // 段が進めば、start の予約も新手を出さない。
  // 新手が出る四十秒を過ぎ、大半を討ち払えば残り三人を探し回らせない。
  // 入る前に味方が大半を討った時は、残兵との再接触を要求しない。
  // 味方だけが先に討ち払っても、本人が曲輪へ入る前に目標を済みにしない。
  // 一度入った後は、残兵を追って曲輪の外へ出ても到着を取り消さない。
  const p = rt.player.u.pos;
  // 11/18 15:10 持ち主（act bot 602秒の回：段4が250秒。本人は輪の縁の十四m まで来て止まり、内へ一歩入れなかった）：輪の縁から二m 外までを着いた事にする
  if (Math.hypot(p.x - NINO.x, p.z - NINO.z) < 16) F.n4.entered = true;
  // 門の内で地形や兵に阻まれた時は、長く待った後に曲輪の入口も到着とする。
  // 遠くにいるだけで到着扱いにすると、戦っていない目標まで進んでしまう。
  if (el >= 150 && Math.hypot(p.x - NINO.x, p.z - NINO.z) < 30) F.n4.entered = true;
  // 12/24 04時 クラウド t07（act bot --mobile 描かず 0335 の1遊び目：gan40 の後も段4 が十九秒・本人の討0 で済＝段3 の間に曲輪の城兵が減り、
  //   新手が出て十二秒で残り三人以下の『大半を討ち払った』が本人の一太刀なしに通った。kaito 12/06「任務は本人がやらないと進まない」）：
  //   『大半を討ち払った』は本人が段4 で一人討った後か、段の九十秒の後だけ（敵が尽きた時・静けさ・打ち切りは同じ・K1224GAN41・?k1224gan41=0 で前）
  const ownOk = K1224GAN41_OFF || el > 90 || (rt.stats?.kills ?? 0) - (F.s4K0 ?? 0) >= 1;
  // 12/24 08時 クラウド t07（act bot --mobile 描かず 0831 の1遊び目：段4 が 240→717秒＝四百七十七秒。本人は曲輪の城兵と新手を二人討った後、
  //   本丸の東の袋 (26,9) へ外れ、曲輪の十六m に一度も入らないまま城兵が尽き〔left 0〕、済みの筋はどれも『曲輪に入った』を要して止まった）：
  //   曲輪の城兵も新手も尽き、本人が段4 で一人以上討っていれば、入った印が無くても段の四十五秒の後は済にする（?k1224gan43=0 で前）
  if (!K1224GAN43_OFF && !F.n4.entered && left === 0 && F.nino2 && el > 45 && (rt.stats?.kills ?? 0) - (F.s4K0 ?? 0) >= 1) F.n4.entered = true;
  const secured = (el > 40 || (F.n4.n2At != null && rt.t - F.n4.n2At > 12)) && left <= 3 && ownOk;
  // 接敵できない城兵が岩や塀に残っても、新手の到着から百八十五秒で退かせる。
  // 本人の曲輪への到着は必要とし、麓にいるだけでは済みにしない。
  // 11/18 クラウド（act bot）：札「二の丸の曲輪で…」のまま七十〜百秒なにも起きなかった。待つ上限を百八十五秒から百二十秒へ
  const stalled = el >= 40 + 120;
  // 11/18 持ち主（act bot「札『二の丸の曲輪で…』のまま46〜82秒なにも起きない」）：曲輪に入った後、本人の二十五m 内に戦える城兵が十五秒いなければ、残りは本丸へ退かせて段を進める（新手の出る四十秒の後だけ）
  if (F.n4.entered && Math.hypot(p.x - NINO.x, p.z - NINO.z) >= 30) { F.n4.quietT0 = null; F.n4.farT0 = null; }
  // 12/23 19時 クラウド t07（act bot --mobile 1914 の 190秒★★：段4 の入り十一秒目 184秒に二の丸の印へ着いて六秒、敵も台詞も無い＝曲輪の城兵は先に減り、
  //   新手（二の波）はもう出ていたが、静けさの見張りは段の四十五秒を過ぎるまで回らず寄せも声も無かった）：新手が出た後は四十五秒を待たず見張る（兵の数と強さは同じ・?k1223gan33=0 で前）
  const qOk = el > 45 || (F.n4.n2At != null && !K1223GAN33_OFF);
  if (F.n4.entered && Math.hypot(p.x - NINO.x, p.z - NINO.z) < 30 && qOk && !(F.n4.quietCheckAt > rt.t)) {
    F.n4.quietCheckAt = rt.t + 0.5;
    let near = false, close = false;
    for (const g of [F.nino, F.nino2]) if (g && !close) for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 25 && Math.abs(u.pos.y - p.y) < 3 && !rt.army.wallBetween(p, -1, u.pos)) { near = true; if (Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 14) { close = true; break; } }
    if (near) F.n4.quietT0 = null; else if (F.n4.quietT0 == null) F.n4.quietT0 = rt.t;
    // 12/24 11時 クラウド t07（act bot --mobile 描かず 1057 の1遊び目 324秒★★：二の丸の印 (-32,39) に着いて六秒、敵も台詞も無い＝残る新手一人が
    //   持ち場（十八m の寄せ）で本人の二十一m に立ち、二十五m の『静けさ』に掛からず寄せの声も出なかった）：十四m 内に城兵がいないまま四秒なら寄せる（?k1224gan45=0 で前）
    if (!K1224GAN45_OFF) { if (close) F.n4.farT0 = null; else if (F.n4.farT0 == null) F.n4.farT0 = rt.t; }
  }
  // 12/19 06時 クラウド t07（act bot --mobile 0606 の2遊び目 337秒★★：段4 で二の丸の印の十m 内 (-41,34) に着いて六秒、敵も台詞も無い＝静けさの十五秒を待つ間に何も起きない）：
  //   曲輪に入って本人の二十五m 内に城兵がいないまま四秒経てば、残る曲輪の城兵と新手を本人へ寄せ、一度だけ郷成の声（兵の数と強さは同じ・?k1219gan5=0 で前）
  if (((F.n4.quietT0 != null && rt.t - F.n4.quietT0 > 4) || (F.n4.farT0 != null && rt.t - F.n4.farT0 > 4)) && !F.n4.pull && !/[?&]k1219gan5=0\b/.test(typeof location !== 'undefined' ? location.search : '')) {
    F.n4.pull = true;
    let src = null;
    for (const g of [F.nino, F.nino2]) if (g && g.count && !g.routed) { g.order = 'attack'; g.anchor = { x: p.x, z: p.z }; g.aggro = Math.max(g.aggro || 0, 30); g.seekRange = Math.max(g.seekRange || 0, 40); src = src || g.center?.() || null; }
    if (src) rt.army.play?.('eshout', src, 1.2);
    if (left > 0) rt.say('蒲生郷成', '煙の奥に城兵が残っておる。討ち払え！', 3);
  }
  const quiet = F.n4.quietT0 != null && rt.t - F.n4.quietT0 > 15;
  // 12/24 11時 クラウド t07（act bot --mobile 描かず 1049：段4 が 189→273秒で本人の討0 のまま済＝本人は門の内 (-51,55) に八十秒留まり、
  //   着いた四秒後に『尽きた／斬り合いから百二十秒』の筋が通った。gan41 は『大半を討ち払った』だけを縛っていた）：
  //   段4 の済みは、どの筋も本人が段4 で一人討った後か段の九十秒の後だけ（打ち切りの百六十秒は同じ・?k1224gan44=0 で前）
  const ownAll = K1224GAN44_OFF || ownOk || stalled;
  if (F.n4.entered && ownAll && ((left === 0 && (F.nino2 || el > 40)) || secured || stalled || quiet || (F.n4.fightT != null && rt.t - F.n4.fightT > 120))) {
    // 上限による撤退と、実際に討ち払った戦功を分ける。保存にも残せる真偽の印にする。
    F.ninoRepelled = left <= 3 || F.n4.fightT != null;
    retreat(rt);
    return true;
  }
  return false;
}

// 通常の制圧と、済んだ段を作り直す再開で同じ撤退を使う。
export function retreat(rt) {
  for (const g of [rt.flags.nino, rt.flags.nino2]) if (g && !g.routed) {
    g.fire = false; g.noRout = false; g.order = 'retreat'; g.morale = 0;
    g.fleeSet = true; g.fleeDir = { x: 0.7, z: -0.7 };
  }
}
