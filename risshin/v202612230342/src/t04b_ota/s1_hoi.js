// 太田城 ① 0〜3分「巨大な包囲陣」：平地の城を、羽柴の大軍が輪になって囲む。正面からは攻めない。
// 秀吉の本陣の脇を抜け、築堤の場へ。人夫が土俵を運び始め、城から雑賀衆が様子見に打って出る。
import { P, SAIKA, HASHIBA, porters, setMound, OTA1219_OFF, sortieAt, sortie } from './scene.js';
import { OB } from './wide.js';   // 12/09 K834
import { blockLook } from '../fujin_place.js';
import { troops, host, reports, near, move, broken, living } from '../toyo15/kit.js';

// 12/08 クラウド（K823）：15分に満たない分の刻限の延ばし（?ota4=0 で前）
const OTA4_OFF = typeof location !== 'undefined' && /[?&]ota4=0\b/.test(location.search || '');
const OTA1212_OFF = typeof location !== 'undefined' && /[?&]ota1212=0\b/.test(location.search || '');
const OTA1219E_OFF = typeof location !== 'undefined' && /[?&]ota1219e=0\b/.test(location.search || '');
// 12/19 23:40 UTC クラウド 紀州の一時間の持ち主（?ota1219p=0 で前）：三組目を築堤の場の四十五m 手前から出す（下の s1Pre）
const OTA1219P_OFF = typeof location !== 'undefined' && /[?&]ota1219p=0\b/.test(location.search || '');
const OTA1220W_OFF = typeof location !== 'undefined' && /[?&]ota1220w=0\b/.test(location.search || '');
const OTA1220M_OFF = typeof location !== 'undefined' && /[?&]ota1220m=0\b/.test(location.search || '');
// 城の門から本人へ駆ける組（三組目・四組目）を立てる
function s1Sally(rt, me, name, comp) {
  // 城の内から出すと木戸を回って本人へ着くまでに護衛に討ち切られた（12/12 bot 4戦とも段1 討0）。本人から城の方へ九m の所に出し、
  //   味方の刃では浅手だけ（takeNonPlayer・千石堀の頭と同じ）にして本人の手で討たせる
  // 12/19 04 UTC クラウド 紀州の一時間の持ち主：12/14〜16 の全戦共通の湧き（spawn_hide.js「目の前に湧かせず陣・端の群れから歩かせる」）で、
  //   九m 先に立てた三組目が南東の端の群れ (112,202) へ移され、さらに K781 の波の待ち（wave_gather）で出所に留まり、段1 の本人の討0・段3 で任務失敗（act bot 0353 2戦とも）。
  //   城の北の門の内（塀の陰・見えない所）に立て、門を出て本人へ駆けさせる（popOk＝その場に出す・k781solo＝波を待たない）。数・強さ・浅手は同じ。?ota1219=0 で前
  const p = me.pos, d = Math.hypot(p.x, p.z) || 1, k = Math.min(9, d - 26) / d;
  let at = OTA1219_OFF ? (k > 0 ? { x: p.x - p.x * k, z: p.z - p.z * k } : { x: -12, z: -10 }) : sortieAt(null, rt);
  // 12/19 23:45 UTC（act bot --mobile 描かず 2332 の2戦・POSLOG 半秒）：段1 は持ち場の印が無く sortieAt が本人の真裏（城の北 (17,41)）を選び、
  //   三組目は城を半周して四十秒かけて本人の前へ来た。築堤の場から見て城の脇（四十四m の輪・本人から三十五m より遠い所）に出す（?ota1219p=0 で前）
  if (!OTA1219_OFF && !OTA1219P_OFF) {
    const aT = Math.atan2(P.work.x, P.work.z);
    for (const da of [1.0, -1.0, 1.3, -1.3]) {
      const x = Math.sin(aT + da) * 44, z = Math.cos(aT + da) * 44;
      if (rt.world?.walkable?.(x, z) === false || Math.hypot(x - p.x, z - p.z) < 35) continue;
      at = { x, z }; break;
    }
  }
  const g = troops(rt, false, name, at, comp, SAIKA, { free: true, aggro: 18 });
  // 12/12 05:35 UTC 描かずの探り：二十八m 先（堤の輪の内の低み (-15,-35)）に立てると、狙いの間合い（十六歩）の外で三十秒立ち尽くし、本人は堤の上で討0 のまま百秒で締まった。
  //   九m 先（堤の内の肩）に立て、狙いの間合いを三十歩に広げて本人へ寄せる（数・強さは同じ）
  g.focus = me; g.order = 'attack'; g.dest = null; g.seekRange = 30; g.aggro = 30;
  for (const u of g.units) u.takeNonPlayer = 0.12;   // 05:40 の探り：0.35 では起きた秀長の築堤の北の備に九秒で六人討たれ、本人の前に来なかった
  sortie(g, rt, true);   // 12/19：城の北の門の内から出て、囲みの輪を抜けて本人へ（scene.js sortie）
  // 12/20 03:20 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 描かず 0300・POSLOG 一秒）：四組目は 71〜96秒 本人の十六〜二十m で
  //   三・五m 内の護衛（味方）と斬り合い続けて本人へ来ず（狙い f が六人とも）、三組目の残りも本人の二m で護衛を狙っていた＝本人の討 6→7 のまま三十秒。
  //   本人が三十m 内（塀を挟まない）なら近い護衛より本人へ打ち込む（army_think の focusMeFirst・数・強さ・浅手は同じ）。?ota1220m=0 で前
  if (!OTA1220M_OFF) { g.focusMeFirst = true; g.focusMeRange = 30; }
  return g;
}
// 12/12 17:10 UTC クラウド 紀州の一時間の持ち主（天王寺の関所 段1 斬り合う数の中央0・敵100m 31＝ちょびちょび湧き）：
//   様子見の衆（十二秒）と二組目（四十五秒）を十二秒に一度に出し、北の木戸と大手から同時に築堤の場へ押し寄せる（数・強さは同じ）。?ota1212d=0 で前
const OTA1212D_OFF = typeof location !== 'undefined' && /[?&]ota1212d=0\b/.test(location.search || '');
const scout2 = (rt, F) => {
  F.scout2 = troops(rt, false, '二組目の雑賀衆', { x: 20, z: -8 }, [{ type: 'ashigaru', n: 12 }, { type: 'gun', n: 4 }, { type: 'samurai', n: 2 }], SAIKA, { free: true, aggro: 16 });
  move(F.scout2, P.work, true);
};
export default {
  goal: '築堤の場へ行き、土を運ぶ人夫を守れ',
  pin: { ...P.work, label: '出水の堤' },
  enter(rt, F) {
    // 同じ段から再開した時、前の予約で敵が二重に出ないようにする。
    const run = F.hoiRun = {};
    F.scout = null; F.scout2 = null; F.crewsOff = false; F.scoutDownAt = 0; F.scoutToMe = false; F.scoutGone = false; F.s1EmptyT = 0;
    // 城を遠巻きに囲む備（秀長・中村・小西・浅野・仙石・蜂須賀）は depth.js の陣立てが置く。ここは北の本隊の後ろだけ
    F.hosts = [host(rt, { ...OB.fw(0, -150), w: 70 * OB.k, d: 22, count: 600, facing: 0, seed: 4101 })];
    F.workers = porters(rt, '築堤の人夫', P.pile, 10);
    // 11/18 クラウド 紀州の持ち主（⑥ 10秒の写真）：味方十万なのに、築堤の場から城を見ると堤の輪に人ひとりいない。
    //   堤の左右にも人夫の組を置き、輪の内の土取り場と堤の上を行き来させる（数万の人夫が昼も夜も土を運ぶ）
    F.crews = CREWS.map((c, i) => { const g = porters(rt, '築堤の人夫', c.out, 9); move(g, c.out); return g; });
    // 11/19 クラウド 紀州の持ち主（04:40 の残り：始まりの絵で城までの野に味方の兵が見えない。K285 で遠くの大軍は描かれない）：
    //   ②で立てていた堤の後詰（本物の槍組と幟）を始まりから据える
    gozume(rt, F);
    // 11/28 クラウド 紀州の持ち主：人夫の往復の印を F.carry にしていたため、本人の「担いでいる間は突けない」（player.js の rt.flags.carry）と取り違え、
    //   ①の終わりに 1 のまま残ると本人が最後まで突けなかった（act bot 3回に2回 討3〜4・突き3〜4・受け流し112〜148）。名を分けた
    F.s1K0 = rt.stats?.kills || 0; F.s1More = null; F.s1Fourth = null;   // 12/12 K780：この段で本人が討った数の基
    F.otaCarry = 0; F.workT = 0; F.dug = 0; F.workVisited = false; F.workGuard = 0;
    move(F.friends, { x: P.work.x - 4, z: P.work.z - 8 }, true);
    rt.say('羽柴秀長', '城へ斬り込むな。堤で囲み、紀の川の水で城を浮かせるのじゃ', 4);
    reports(rt, [
      [20, '使番', '堤は城を一回りする。人夫は数万、昼も夜も土を運びます'],
      // 始まりから一分も待たせず、護衛が着く頃に最初の打ち出しを見せる。
      [12, '使番', OTA1212D_OFF ? '雑賀の衆が城から打って出ます！　築堤の場を狙っておる！' : '雑賀の衆が大手と北の木戸から打って出ます！　築堤の場を狙っておる！', () => {
        if (F.step !== 1 || F.hoiRun !== run) return;
        F.scout = troops(rt, false, '様子見に出た雑賀衆', { x: 0, z: -6 }, [{ type: 'ashigaru', n: 10 }, { type: 'gun', n: 3 }], SAIKA, { free: true, aggro: 16 });
        move(F.scout, P.work, true);
        if (!OTA4_OFF && !OTA1212D_OFF) scout2(rt, F);
      }],
      [45, '使番', OTA1212D_OFF ? '城の北の木戸からも出た！　もう一組、築堤の場へ来るぞ！' : '雑賀の衆が築堤の場へ寄せて来る！　人夫を守れ！', () => {
        if (OTA4_OFF || !OTA1212D_OFF || F.step !== 1 || F.hoiRun !== run || F.scout2) return;
        scout2(rt, F);
      }],
      [35, '人夫頭', '土俵は一つ五貫。一人が一日に何十も運ぶのじゃ'],
      [50, '使番', '南の堤も、宇喜多の人夫が半ばまで積み上げました'],
    ]);
  },
  tick(rt, dt, t) {
    const F = rt.flags;
    if (near(rt, P.work, 26)) { F.workVisited = true; F.workGuard += dt; }
    // 12/05 08:30 UTC クラウド 紀州の持ち主：中学生 bot（--mobile・POSLOG）が陣の脇で回り道をし、73〜103秒 敵も印も無く歩くだけ（「30秒なにも無い」）。
    //   四十秒を過ぎても築堤の場へ着かず三十m より遠ければ、様子見の衆が本人の方へ出て来る（数・強さは同じ・一度だけ）
    if (!F.workVisited && !F.scoutToMe && t > 40 && F.scout && !broken(F.scout, 0.35) && !near(rt, P.work, 30)) {
      F.scoutToMe = true;
      const p = rt.player.u.pos;
      move(F.scout, { x: (p.x + P.work.x) / 2, z: (p.z + P.work.z) / 2 }, true);
      F.scout.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.seekRange = Math.max(q.seekRange || 0, 35); };
      rt.say('組頭', '雑賀の衆がこちらへ来るぞ！　堤の手前で迎え撃て！', 3.5);
    }
    workTick(rt, dt);
    // 12/05 07:05 UTC クラウド 紀州の持ち主（中学生 bot 67秒「任務のまま30秒、印も無い、近くに敵もいない」）：様子見の衆を早く討ち払うと、
    //   六十秒の刻限まで堤で立ち尽くした。討ち払って六秒で次の段へ（刻限の六十秒は討ち払えない時だけ）
    // 12/05 16:10 UTC クラウド 紀州の持ち主（せっかち bot --mobile 62秒「61秒 任務札が変わらず敵もいない」・POSLOG 64〜85秒 本人は築堤の場で敵0・速さ0）：
    //   様子見の衆の残り五〜六人が三十m の外に散って「崩れ」に届かず、段が八十五秒まで延びた。築堤の場に着いた後、本人の三十m 内に敵の無いまま八秒たてば打ち払った事にする（数・強さは同じ）
    if ((F.s1ChkT = (F.s1ChkT || 0) - dt) <= 0) {
      F.s1ChkT = 1;
      const me = rt.player.u;
      F.s1EmptyT = F.workVisited && t > 30 && F.scout && me.alive && !rt.army.nearestEnemy(me, 30) ? (F.s1EmptyT || 0) + 1 : 0;
      if (F.s1EmptyT >= 8) F.scoutGone = true;
      // 12/19 23:40 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 描かず 2322：本人は 55秒に築堤の場へ着き、三組目が来たのは 86秒＝三十秒 本人の三十m 内に敵0）：
      //   八秒の空きを待ってから城の門を出すと、着くまでの二十秒余りも本人が立ち尽くす。築堤の場の四十五m 内に入って二秒、本人の三十m 内に敵が無ければ
      //   その時に三組目を出し、本人が着く頃に門から寄せて来るようにする（数・強さ・出所・浅手は同じ）
      F.s1Pre = !OTA1219P_OFF && t > 30 && F.scout && me.alive && near(rt, P.work, 45) && !rt.army.nearestEnemy(me, 30) ? (F.s1Pre || 0) + 1 : 0;
    }
    // 12/05 17:35 UTC クラウド 紀州の持ち主（せっかち bot --mobile 63秒 ★★「62秒、任務札が変わらず敵もいない」・段1 の討0＝右上の一行が一度も変わらない）：
    //   段2・3 と同じく、右上の一行に様子見の衆の残り・人夫を守り切るまでを出す（一人・十秒ごとに変わる）
    let down = F.scout && (broken(F.scout, 0.35) || F.scoutGone) && (!F.scout2 || broken(F.scout2, 0.35) || t > 150);
    // 12/12 UTC クラウド 紀州の一時間の持ち主（K780「任務は本人がやらないと進まない」）：act bot --mobile で段1 の本人の討ち取り0（打って出た衆を
    //   護衛が先に討ち切り、本人は築堤の場で立ったまま百秒で次へ）。打ち払えても本人の討ち取りが二に満たない時は、三組目を本人へ寄せ、
    //   それが崩れるまで段を締めない（数・強さは二組目より少ない）。?ota1212=0 で前
    // 12/19 20:55 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 描かず 2045 の2戦：本人は 53〜55秒に築堤の場へ着き、97秒に三組目が来るまで四十秒余り
    //   本人の二十五m 内に敵0＝★「30秒なにも無い」。様子見の衆・二組目は護衛と三十m より先で斬り合い、両方崩れるまで三組目を出していなかった）：
    //   築堤の場で本人の三十m 内に敵の無いまま八秒（F.scoutGone）なら、二組目の崩れを待たずに三組目を本人へ出す（数・強さ・出所は同じ）。?ota1219e=0 で前
    const s1Early = (F.s1Pre || 0) >= 2;
    const s1Go = down || (!OTA1219E_OFF && F.scoutGone) || s1Early;
    if (!OTA1212_OFF && s1Go && (F.workVisited || s1Early) && (rt.stats?.kills || 0) - (F.s1K0 || 0) < 2) {
      const me = rt.player.u;
      if (!F.s1More && me.alive) {
        // 城の内から出すと木戸を回って本人へ着くまでに護衛に討ち切られた（12/12 bot 4戦とも段1 討0）。本人から城の方へ九m の所に出し、
        //   味方の刃では浅手だけ（takeNonPlayer・千石堀の頭と同じ）にして本人の手で討たせる
        // 12/19 04 UTC クラウド 紀州の一時間の持ち主：12/14〜16 の全戦共通の湧き（spawn_hide.js「目の前に湧かせず陣・端の群れから歩かせる」）で、
        //   九m 先に立てた三組目が南東の端の群れ (112,202) へ移され、さらに K781 の波の待ち（wave_gather）で出所に留まり、段1 の本人の討0・段3 で任務失敗（act bot 0353 2戦とも）。
        //   城の北の門の内（塀の陰・見えない所）に立て、門を出て本人へ駆けさせる（popOk＝その場に出す・k781solo＝波を待たない）。数・強さ・浅手は同じ。?ota1219=0 で前
        F.s1More = s1Sally(rt, me, '三組目の雑賀衆', [{ type: 'ashigaru', n: 8 }, { type: 'samurai', n: 1 }]);
        rt.say('使番', '城からまた一組、こちらへ駆けて来る！', 3.5);
      }
      if (F.s1More && !broken(F.s1More, 0.35)) down = false;
      else if (!OTA1219E_OFF && F.s1More && F.scoutGone) down = true;   // 三組目を崩せば、遠くで斬り合う二組目を待たずに段を締める
    }
    // 12/20 01:40 UTC クラウド 紀州の一時間の持ち主（12/19 23:10 の【残り】act bot 2347：三組目を 62秒に崩した後、百秒の刻限まで本人の前に敵0 が四十秒余り
    //   ＝★「30秒なにも無い」。二組目・様子見の衆はその時には護衛に崩されて寄せる組が無い）：三組目が八十秒より前に崩れたら、
    //   同じ城の脇から四組目（三組目より少ない七人）を一度だけ本人へ出し、それが崩れるまで段を締めない。?ota1220w=0 で前
    if (!OTA1220W_OFF && !F.s1Fourth && F.s1More && broken(F.s1More, 0.35) && t < 80 && F.workVisited && rt.player.u.alive) {
      F.s1Fourth = s1Sally(rt, rt.player.u, '四組目の雑賀衆', [{ type: 'ashigaru', n: 6 }, { type: 'samurai', n: 1 }]);
      rt.say('組頭', '門がまた開いたぞ！　堤へ寄せさせるな！', 3.5);
    }
    if (F.s1Fourth && !broken(F.s1Fourth, 0.35)) down = false;
    else if (F.s1Fourth && F.s1More) down = true;
    if (down && !F.scoutDownAt) F.scoutDownAt = t;
    if (rt.objProgress) {
      const left = (F.scout && !F.scoutGone && !broken(F.scout, 0.35) ? living(F.scout) : 0) + (F.s1More && !broken(F.s1More, 0.35) ? living(F.s1More) : 0)
        + (F.scout2 && !broken(F.scout2, 0.35) ? living(F.scout2) : 0) + (F.s1Fourth && !broken(F.s1Fourth, 0.35) ? living(F.s1Fourth) : 0);
      const wait = Math.max((OTA4_OFF ? 12 : 40) - F.workGuard, (OTA4_OFF ? 60 : 100) - t,
        down ? 6 - (t - F.scoutDownAt) : (OTA4_OFF ? 100 : 140) - t);
      rt.objProgress('main', !F.workVisited ? `出水の堤まで あと${Math.round(Math.hypot(rt.player.u.pos.x - P.work.x, rt.player.u.pos.z - P.work.z) / 10) * 10}m`
        : left ? `打って出た雑賀衆 あと${left}人` : `人夫を守り切るまで あと${Math.max(0, Math.ceil(wait / 10) * 10)}秒`);
    }
    return (t > (OTA4_OFF ? 60 : 100) || (down && t - F.scoutDownAt > 6 && t > (OTA4_OFF ? 30 : 100))) && (down || t > (OTA4_OFF ? 100 : 140)) && F.workVisited && F.workGuard >= (OTA4_OFF ? 12 : 40);
  },
  leave(rt, F) {
    if (F.scout2) {
      const g = F.scout2; g.noRout = false; g.morale = 0; g.focus = null;
      for (const u of g.units || []) { u.target = null; u.atk = null; u.aiT = 0; }
      move(g, { x: P.gate.x, z: P.gate.z - 8 }); g.order = 'retreat';
    }
    if (F.scout) {
      F.scout.noRout = false; F.scout.morale = 0; F.scout.focus = null;
      // 退く前の狙いや振りを残すと、次の段でも人夫を追い続ける。
      for (const u of F.scout.units || []) { u.target = null; u.atk = null; u.aiT = 0; }
      move(F.scout, { x: P.gate.x, z: P.gate.z - 8 }); F.scout.order = 'retreat';
    }
  },
  // 12/12 05:45 UTC：三組目（F.s1More）を段の敵に入れていず、bot も頭上の印も九m 先の三組目を見ずに立っていた（描かずの探り 段1 討0）
  foes: (rt) => [rt.flags.scout, rt.flags.scout2, rt.flags.s1More, rt.flags.s1Fourth].filter(Boolean),
  max: Infinity, // 未到着のまま次の持ち場に替えない。残敵の刻限は上で保つ。
};
// 堤の左右の人夫の組（輪の内の土取り場 out と堤の上 on）。築堤の場から城を見た時、画面の左右（前から30〜45度）に入る所
const CREWS = [{ on: { x: -42, z: -50 }, out: { x: -33, z: -40 }, off: { x: -58, z: -66 } }, { on: { x: -16, z: -63 }, out: { x: -12, z: -47 }, off: { x: -14, z: -84 } }];
// 堰の段からは輪の外で休ませ、堰の斬り合いへ入れない
// 11/19 06:25 クラウド 紀州の持ち主：act bot の止まり「築堤の人夫 ord=move mv=false」が (-34,-80)・(-57,-66) で四十秒＝働きの終わった人夫が着いた後も歩みの下知のまま。
//   着いたら休み（hold）に戻す
const rest = (q) => { q.order = 'hold'; q.dest = null; };
export function crewsOff(F) { if (!F.crews || F.crewsOff) return; F.crewsOff = true; F.crews.forEach((c, i) => { move(c, CREWS[i].off); c.onArrive = rest; });
  if (F.workers) { move(F.workers, P.pile); F.workers.onArrive = rest; } }
// 人夫が土俵の山と堤の間を行き来する。損耗時も後方の人夫が最低限の築堤を続ける。
export function workTick(rt, dt) {
  const F = rt.flags, g = F.workers;
  if (!g) return;
  F.workT -= dt;
  if (F.workT <= 0) {
    F.workT = 9; F.otaCarry = 1 - F.otaCarry; move(g, F.otaCarry ? { x: P.work.x - 2, z: P.work.z - 4 } : P.pile);
    if (F.crews && !F.crewsOff) F.crews.forEach((c, i) => move(c, (F.otaCarry ^ (i & 1)) ? CREWS[i].on : CREWS[i].out));
  }
  const n = g.units.reduce((a, u) => a + (u.alive && !u.gone && !u.fleeing ? 1 : 0), 0);
  F.dug = Math.min(1, F.dug + dt * 0.0016 * Math.max(0.25, Math.min(1, n / 6)));
  setMound(F, F.dug);
}

// 堤の後詰：築堤の場と出水の堰の間（堤の外の田）に、本物の槍組を厚い塊と幟の林で据える（①②で使う）
export function gozume(rt, F) {
  if (!F.otaGozume) {
    const q = { x: -40, z: -64 }, f = 0.55;
    const g = F.otaGozume = troops(rt, true, '堤の後詰', q, [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 16, o: { keep: true } }], HASHIBA, { facing: f, width: 10, aggro: 0, seek: 0 });
    g.order = 'hold'; g.stay = true; g.formation = 'yari';
    for (const u of g.units) { u.invuln = true; u.noTarget = true; }
    try { blockLook(rt, g, { x: q.x, z: q.z, facing: f, flag: HASHIBA.flag, ranks: 4, nobori: true, side: 0 }); } catch (e) { /* 幟が立てられない時は兵だけ */ }
  }
}
