// 11/16 クラウドし（台帳 K340 長篠「討ち取り0で勝つ」）：段の終わりに武田の名のある将がまだ生きていると、
//   すぐ rt.army.kill(lord, null) で討死させていた（act bot：名のある将7人とも段の終わりの kill・本人0）。
//   本人が30m内に居る時だけ、将は最後に本人へ向かって来る（最長二十秒・体力は半ばまで）。本人が討てばその手柄、
//   討てなければ今まで通り討死にして段を進める。離れていれば今まで通りすぐ討死。
// 呼び方：段の終わりの判定の後、`if (lordGrace(rt, S, lord)) return 続ける値;` を kill の前に置く。
// 11/29 クラウド設楽原（K582 流れ・K564）：時切れの将の討死を毎コマ army.kill で呼ぶと、K708 の関所が討ちを止めて
//   本物の鉄砲へ撃たせる頼みを毎コマ積み、鉄砲が毎コマ撃ち直し・本人の討ち取りの数が三千を越えた（act bot --mobile 0545）。
//   まだ倒れない将への頼みは六秒に一度まで（K708 の頼み直しと同じ間）。
export function shKillLord(rt, lord, src = null) {
  if (!lord?.alive) return;
  if (lord._shKillT != null && rt.t - lord._shKillT < 6) return;
  lord._shKillT = rt.t;
  rt.army.kill(lord, src);
}
// ⑰の十（12/25・?k1225h2=0 で前）：締めの知らせは将の生死に合わせる。締めの kill は K708 の関所で本物の一撃に替わり、その場では倒れない
//   → 撃たせた時（shot）は二秒半待って生死を見る。tell(dead)
const K1225H2 = !(typeof location !== 'undefined' && /[?&]k1225h2=0(&|$)/.test(location.search));
export function shLordNews(rt, lord, shot, tell) {
  if (!K1225H2) tell(true);
  else if (shot && lord?.alive) rt.after(2.5, () => tell(!lord.alive));
  else tell(!lord?.alive);
}
const ST_ON = !(typeof location !== 'undefined' && /[?&]k1212st=0/.test(location.search));
const LW_ON = !(typeof location !== 'undefined' && /[?&]k1227lw=0/.test(location.search));
const LG_OFF = typeof location !== 'undefined' && /[?&]k1212lg=0/.test(location.search);
export function lordGrace(rt, S, lord, r = 30, sec = 20, wait = 30) {
  if (!lord?.alive || lord.fleeing && S.graceT == null) return false;
  const P = rt.player?.u;
  if (!P?.alive || P.noTarget || P.invuln) return false;
  const d = Math.hypot(lord.pos.x - P.pos.x, lord.pos.z - P.pos.z);
  if (S.graceT == null) {
    if (d > r) return false;
    S.graceT = rt.t;
    lord.invuln = false; lord.noTarget = false; lord.cover = null; lord.fleeing = false;
    lord.hp = Math.min(lord.hp, lord.maxHp * 0.5);
    rt.say(lord.name, lord.name === '馬場信春' ? '馬場美濃守、ここにあり！　手柄にしたい者は掛かって来い！' : 'まだ終わらぬ！　そこの者、勝負じゃ！', 2.6);   // 11/17 K354：本の馬場の名乗り
  }
  // 11/16 iMac n-nagashino：二十秒は将が本人の八m内へ来てから数える（退き口の六十m の輪では歩く間に時切れになり、
  //   bot も人も討ち切れず遠くの討死になっていた）。寄るまでは最長三十秒
  if (S.closeT == null && d < 8) { S.closeT = rt.t; lord.hp = Math.min(lord.hp, lord.maxHp * 0.18); }   // 寄り合ったら手負いの二割弱（三〜四太刀で討てる。三割では一人に七〜八突き・act bot「何度も突かされる」）
  if ((S.closeT == null ? rt.t - S.graceT > wait : rt.t - S.closeT > sec) || d > r + 20) {
    // 時切れでも、本人が残りの半ば（最大の一割弱）を斬っていれば本人の手柄で倒れる（寄り合えば二割弱に減るので四分の一の物差しでは届かない）
    if ((lord.heroDmg || 0) >= lord.maxHp * 0.09 && d < 12) { lord.invuln = false; shKillLord(rt, lord, P); }
    // 12/27 19:55 UTC クラウド 設楽原の持ち主（17:55 の行の【次】②・act bot 1733-2・1747-2）：時切れの後、締めの倒し（shKillLord）は K708 の関所で
    //   撃ち手が近くに居ないと倒れず、馬場は命一割のまま百六十秒本人ひとりを追い続けて倒した（g660 c660）。時切れの後は本人を追わず、
    //   本人の四十m 内に居る間は本人と逆へ歩いて離れる（隣の二m半の敵とは斬り合う・倒れるのは K708 の本物の当たりのまま）。?k1227lw=0 で前
    if (LW_ON && S.closeT != null && d < 40) {
      const k = 1 / Math.max(d, 0.5);
      lord.cover = { t: rt.army.time + 0.6, x: lord.pos.x + (lord.pos.x - P.pos.x) * k * 20, z: lord.pos.z + (lord.pos.z - P.pos.z) * k * 20 };
      if (lord.target === P) lord.target = null;
    }
    return false;
  }
  // 旗本の割って入り（army_think の cover）と同じ道で、将の足を本人へ向ける（持ち場・下知に上書きされない）。
  //   柵越しなら柵の口・破れ目を回る歩みは歩き方の側のまま。二m半の内の敵には斬りかかる
  lord.fleeing = false; lord.watch = null; lord.graceT = rt.t; lord.rearWound = null; lord.woundOut = null;   // 手傷の退き（army_think）が cover より先に効き、名乗った将が本人から離れて行った   // bot（b_shitaragahara の botBrain）が名乗った将へ向かう印
  lord.cover = { t: rt.army.time + 0.6, x: P.pos.x, z: P.pos.z, duel: true };
  // 12/12 16:15 UTC クラウド 設楽原の持ち主（K582・破れ目の山県が名乗っても本人へ来ない）：隊が三人を割った名のある将は K468 の退き（army_think の _loneTo）が
  //   cover より先に効き、名乗った山県が本人と逆の東（六十m 先）へ下がっていた（act bot の跡 155〜181秒）。名乗りの間はその退きを止める（?k1212lg=0 で前）
  if (!LG_OFF) { lord._loneTo = null; lord._loneT = rt.army.time + 1; }
  // 12/12 20:00 UTC クラウド 設楽原の持ち主（K582・名乗った山県が本人の十三〜十九m で止まる）：一秒ごとの跡で、名乗りの間の山県はほぼ毎秒よろめき（stagger）か竿立ちで足が0、
  //   破れ目の味方の槍と鉄砲に打たれ続けて本人の八m へ寄れなかった（三本とも本人が自分から寄った時だけ斬り合った）。寄り合うまでは、よろめきで足を止めない（?k1212st=0 で前）
  if (ST_ON && S.closeT == null && d >= 8 && lord.stagger > 0) lord.stagger = 0;
  // 手負いの将は一太刀ごとに息を継ぐ（振り終えて〇・九秒は次を振らない）。隙が無く、構えて待つ遊び手も bot も二十秒で一太刀も返せなかった
  if (S.closeT != null) {
    const busy = !!lord.atk || !!(lord.swing && !lord.swing.done);
    if (busy) S.swung = true;
    else if (S.swung) { S.swung = false; lord.cd = Math.max(lord.cd || 0, 0.9); }
  }
  return true;
}
