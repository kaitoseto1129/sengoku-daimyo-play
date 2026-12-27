// ======================================================================
// 雑賀攻め・小雑賀川　対陣の中の段「川下の堤の鉄砲陣」（約10〜12分。b_saika.js の hold の後、parley の前に入れる）
// 史実：川を挟む対陣は半月に及び、雑賀衆は夜ごとに小勢で渡っては鉄砲を撃ち掛けた（信長公記巻十の対陣の記事を、遊びの局地に縮めた補完）。
// 遊び：川上・川下の寄せを払った後、川下の堤の陰に雑賀の鉄砲衆が入り込み、竹束の列の横から撃ち掛ける。
//   堀の先手と堤へ寄せ、鉄砲陣を取る。取ると堤の小屋に火を掛けて潰す。本人が堤へ寄り、取り返しも払ってから和議（parley）へ。
// 字は出さない：堤の上の硝煙・赤い印・燃える小屋で分からせる。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';

// 本筋の残兵判定とそろえ、倒れた者・後送された者・敗走した組を追わせない。
const ready = (u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.group?.routed;

const DIKE = { x: -4, z: 58 };   // 川下の堤の陰（東岸）
// 12/19 18:40 UTC クラウド 雑賀の持ち主（17:52 の★★「357秒 川下の堤で札も台詞も変わらず敵も寄らない」・描かずの跡 _saika_tstrace 中学生 二本）：
//   堤の守り手も取り返しの組も、端の群れ（spawn_hide）から出されて堤の百四十五m 北 (-47,203)・(39,203) に生まれ、守り手が堤へ着くまで八十秒、
//   本人は堤に着いてから二十秒余り誰もいない堤に立った（取り返しは一本で北の端のまま数から消え、一本で五十秒歩いた）。
//   守り手は段の始めに堤の陰から撃って来る組（入り込んで潜んでいた）、取り返しは杭列の北の浅瀬から渡る組なので、どちらもその場の見えない所に出す
//   （popOk＝端の群れから歩かせない。出る所の縛り spawnPointOK と battle.js の見えない所選びはそのまま。数・強さ・道は同じ）。?k1219ts=0 で前
const K1219TS_OFF = typeof location !== 'undefined' && /[?&]k1219ts=0(&|$)/.test(location.search);
const K1225TR_OFF = typeof location !== 'undefined' && /[?&]k1225tr=0(&|$)/.test(location.search);
const K1227TM_OFF = typeof location !== 'undefined' && /[?&]k1227tm=0(&|$)/.test(location.search);   // 取り返しの刃の一・五倍は本人の命が三割五分を割ったら一倍に（下の update）   // 堤を取った後の取り返しの寄せ出しを一・五秒後に（下の rt.after）

export function install(rt, ctx) {
  const F = rt.flags;
  const { dress, SAIKA, moveGroup, next, missionText } = ctx;
  let done = false, tick = 0, fire = null, R = null, takenT = 0, raidAt = 0, defenderEngagedAt = null, raidEngagedAt = null;
  const startedAt = rt.t;
  rt.setPhase('tsutsumi');
  // 画面外へずらす時も堤の側に収める。杭列の西や高岸の上からは堤へ直進できない。
  const G = enemyGroup(rt, { faction: 'saika', fixed: true,
    spawnPointOK: (x, z) => x >= -10 && x <= 2 && z >= 44 && z <= 76,
    name: '川下の堤の雑賀鉄砲衆', anchor: { x: DIKE.x, z: DIKE.z },   // 11/18 クラウド 雑賀の持ち主：DIKE をそのまま渡すと、退く時（withdraw の anchor 書き換え）に堤の点ごと川の向こう（-32,111）へ動き、本人が堤に着けず段が終わらなかった（act bot 1080秒で失敗）
    facing: 0, width: 10, order: 'hold', guard: true, guardLeash: 6, aggro: 22, seekRange: 40, morale: 85, fleeDir: { x: -1, z: 0.3 } },
    dress([{ type: 'samurai', n: 1, o: { hat: 'jingasa' } }, { type: 'gun', n: 5 }, { type: 'ashigaru', n: 4 }], SAIKA));
  G.fixed = false;
  if (!K1219TS_OFF) G.popOk = true;
  // 11/18 夜50-30（act bot：本人が堤へ着いた六秒の内に八人が一度に逃げ散り、④の本人の討ち取り0〜2）：守り手は士気の崩れで背を向けず、
  //   八割を失うか三分経った時の「浅瀬へ退く」（withdraw）まで堤で斬り合う（兵は足さない）
  G.noRout = true;
  F.tsutsumiG = G;
  F.tsutsumiAt = DIKE;
  const live = () => { let n = 0; if (!G.tsRouted) for (const u of G.units) if (ready(u)) n++; return n; };
  // 抜いていない杭を横切らず、川下の浅瀬から西岸へ退く。
  const withdraw = (g) => {
    const c = g.center();
    g.tsRouted = true; g.noRout = true; g.focus = null; g.retreatOnly = true;
    g.pending = null; g._gather = false;
    g.noAI = true; g.guard = false; g.guardOn = false;
    g.holdFire = true; g.fire = false; g.fixed = false;
    g.order = 'path'; g.formation = 'column'; g.colW = 2;
    // 先頭だけ浅瀬を回すと後列が杭へ斜めに戻る。出発点から全列を道へ沿わせる。
    g.anchor.x = c.x; g.anchor.z = c.z;
    g.roadColumn = true; g.followColumnRoad = true;
    // 高岸の急斜面へ登り直さず、杭列の西の法尻を川下へ抜ける。
    // 渡り始める前に退く組は西側のまま川下へ。東岸経由へ戻すと、
    // 川中から東岸への斜めの道が、まだ残る杭列を横切ってしまう。
    g.path = c.x < -19 ?
      [[c.x, c.z], [-28, 78], [-32, DIKE.z + 36]] :
      [[c.x, c.z], [-8, 78], [-28, 78], [-32, DIKE.z + 36]];
    g.pathIdx = 0;
    g.onArrive = (q) => { q.order = 'hold'; q.facing = Math.PI / 2; };
  };
  sfx('volley', 0.9);
  rt.army.play?.('volley', DIKE, 1.1);
  rt.say('見張り', '川下の堤の陰から撃って来る！　竹束の横を狙われておるぞ！', 4);
  rt.after(5, () => rt.say('堀秀政', '堤の鉄砲陣を取れ！　横から回って、玉込めの間に寄せよ！', 4));
  rt.obj('main', missionText, 'main', true);
  rt.objProgress('main', '');
  rt.marker('tsutsumi', () => (live() ? G.center() : DIKE), '堤の鉄砲陣', { red: true, group: G });
  let sent = 0;
  const assaultOrders = [];
  // 11/18 15:55 UTC クラウド雑賀の持ち主（描かずの数え：堤の段の六十秒、堀の先手が退きの道（path）の続きのまま東岸を x 12 で
  //   這うように進み、本人だけが堤へ着いた）：もう東岸へ戻った組は退きの道を捨て、普通の進み（本人が先へ出れば駆け足で追う）で堤へ寄せる
  const toDike = (g, to, facing) => {
    if (g.order === 'path' && g.center().x > -6) { g.path = null; g.pathIdx = 0; g.retreatOnly = false; g.roadColumn = false; g.followColumnRoad = false; g.order = 'hold'; }
    moveGroup(g, to, facing);
  };
  // 11/18 15:40 UTC クラウド雑賀の持ち主（描かずの数え：堤の段の始めに堀の先手六人が崩れたまま東の x 69 で逃げ続け、
  //   堤へ寄せる組が無く、本人が一人で堤へ向かう道中の三十歩内の味方 3〜8）：崩れた先手は法螺で呼び戻して堤へ寄せる（兵は足さない）
  //   東岸の鉄砲衆も、竹束の段で崩れて堤の向こうへ逃げ抜ける回があったので同じく呼び戻す
  for (const g of new Set([F.hori, ...(F.escorts || []), F.teppo])) {
    if (!g || !g.count || !(g.routed || g.order === 'flee')) continue;
    let back = 0;
    for (const u of g.units) {
      if (u.alive && !u.gone && !u.dying && !u.woundOut && !u.rearWound && !u.downed) back++;
    }
    // 三人に満たない組は呼び戻さず、残った兵も退き続ける。
    if (back < 3) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.dying || u.woundOut || u.rearWound || u.downed) continue;
      u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined;
      u.target = null; u.atk = null; u.confused = 0; u.fleePathIdx = 0; u.moveTo = null; u.aiT = 0.3 + Math.random();
      if (!u.wpn || !u.wpn.parent) rt.army.drawSidearm?.(u);   // 逃げる間に槍を捨てた者は脇差を抜いて戻る
    }
    g.routed = false; g.wavered = false; g.rallied = true; g.noRout = true;
    g.morale = Math.max(g.morale || 0, 65);
    g.focus = null; g.path = null; g.marching = false;
    if (g.order === 'flee') g.order = 'hold';
  }
  if (F.hori?.rallied) sfx('horagai', 0.5);
  for (const g of new Set([F.hori, ...(F.escorts || [])])) if (g && !g.routed && g.count) {
    // 二組を一点へ重ねず、堤の東側から間を空けて寄せる。
    // 堤を取る下知の間は、射手の盾になる判断で竹束の前へ戻らせない。
    // 兵ごとの移動と応戦は続け、堤を守り終えたら元の判断へ戻す。
    assaultOrders.push({ g, noAI: g.noAI, guard: g.guard });
    g.noAI = true; g.guard = false; g.guardOn = false;
    const to = { x: DIKE.x + 8 + sent * 6, z: DIKE.z - 10 - sent * 8 };
    assaultOrders[assaultOrders.length - 1].to = to;
    toDike(g, to, Math.PI);
    g.onArrive = (q) => { q.order = 'attack'; q.retreatOnly = false; q.guard = false; q.formation = 'yari'; q.aggro = 26; q.seekRange = 30; };
    assaultOrders[assaultOrders.length - 1].arrive = g.onArrive;
    // 11/18 23:40 JST クラウド雑賀の持ち主（描かずの数え：堤の段 370〜420秒に本人の三十歩内の味方13人＝野がまばら）：
    //   竹束で前へ出た後陣の槍（escorts の三つ目）も三列目として寄せる（兵は足さない）
    if (++sent >= 3) break;
  }
  // 同じく：東岸の鉄砲衆は竹束の陰に残らず、堤の北二十歩で堤へ向けて構える。本人が堤へ寄るまでは放たない（守り手を先に討ち切らない）
  const teppo = F.teppo;
  if (teppo && !teppo.routed && teppo.count) {
    teppo.holdFire = true; teppo.guard = false; teppo.guardOn = false;
    toDike(teppo, { x: DIKE.x + 16, z: DIKE.z - 22 }, Math.atan2(-16, 22));
    teppo.onArrive = (q) => { q.order = 'hold'; q.facing = Math.atan2(-16, 22); q.formation = 'line'; };
  }

  let dfT = 6;
  const dikeFire = (dt) => {
    const P = rt.player?.u;
    if (G.tsRouted || F.bankCeasefire || (dfT -= 0.5) > 0) return;
    dfT = 7 + Math.random() * 3;
    if (!P?.alive || P.hp < P.maxHp * 0.75) return;
    const ready2 = [];
    for (const u of G.units) {
      if (!ready(u) || u.reload || u.type !== 'gun' || u.sidearm) continue;
      const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
      if (d > 18 && d < 70) ready2.push([d + Math.random() * 10, u]);
    }
    ready2.sort((a, c) => a[0] - c[0]);
    ready2.slice(0, 1 + (Math.random() < 0.4 ? 1 : 0)).forEach(([, u], k) => rt.after(k * 0.3, () => {
      if (!ready(u) || !P.alive || P.hp < P.maxHp * 0.75) return;
      const fl = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) / 160, v = P.vel || { x: 0, z: 0 };
      const aim = { x: P.pos.x + v.x * fl, y: P.pos.y, z: P.pos.z + v.z * fl };
      u.gunAmmo = Math.max(u.gunAmmo ?? 20, 1);
      u.heading = Math.atan2(aim.x - u.pos.x, aim.z - u.pos.z);
      if (u.mesh) u.mesh.rotation.y = u.heading;
      if (rt.army.fireGun(u, P, null, aim)) rt.army.startReload(u);
    }));
  };
  return {
    update(dt) {
      if (done || F.ending || rt.over) return;
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      // 11/18 19:30 UTC クラウド雑賀の持ち主（act bot「歯ごたえがない・20人を無傷で討った」が毎回・堤の段で討ち取り13）：
      //   堤の雑賀鉄砲衆は竹束の横を狙い撃つ組なのに、寄せて来る本人を一発も撃っていなかった。
      //   本人が堤から18〜70歩にいる間、玉込めの済んだ一、二挺が七〜十秒おきに本人を狙って撃つ（数・強さは変えない。
      //   命が七割五分を切ったら撃たない＝傷で斬り合いから退かせない。長篠城の seiroFire と同じ形）
      dikeFire(dt);
      // 12/27 02:50 UTC クラウド 雑賀の持ち主（act bot 0117・速さ1 の跡：堤の段で守り手の鉄砲と取り返しの刃に七十一ずつ受けて倒れた＝6本に1本）：
      //   取り返しの刃の一・五倍（11/19「十九人を無傷」の手当て）は、本人の命が三割五分を割った間だけ一倍に戻す（数・強さ・道・味方への刃は同じ・?k1227tm=0 で前）
      if (R && !K1227TM_OFF) { const P = rt.player?.u; R.dmgMultPlayer = P && P.hp < (P.maxHp || 100) * 0.35 ? 1 : 1.5; }
      if (teppo && teppo.holdFire && !F.bankCeasefire) {
        const me = rt.player.u.pos;
        if (Math.hypot(me.x - DIKE.x, me.z - DIKE.z) <= 24 || rt.t - startedAt >= 60) teppo.holdFire = false;
      }
      // 後尾一人が持ち場へ届かなくても、着いた主力まで移動のまま待たせない。
      // 道の最後まで要が進んだ時だけ引き継ぎ、川の退き道や竹束の迂回は省かない。
      // 11/18 17:50 UTC クラウド雑賀の持ち主（描かずの数え・堤の段 300〜440秒）：堀の先手九人が東の x 60〜77 で hold のまま
      //   動かず、一度は堤の二十歩まで来ても東へ戻され、本人の三十歩内の味方は 8〜17 だった。
      //   着く前の組が hold に戻され持ち場から十二歩より遠ければ、五秒ごとに堤へ寄せ直す（兵は足さない）
      for (const o of assaultOrders) {
        const g = o.g;
        // 道が消えたまま道順の号令だけ残ると、持ち場へ寄せ直せず段の更新も止まる。
        if (g.order === 'path' && !g.path?.length) { g.order = 'hold'; g.onArrive = null; }
        if (!o.to || !o.arrive || g.routed || !g.count || g.order === 'move' || g.order === 'path' || g.order === 'attack') continue;
        const c = g.center();
        // 持ち場に着いた先手も、取り返しの敵が近づけば構えたまま待たずに迎え撃つ。
        if (Math.hypot(c.x - o.to.x, c.z - o.to.z) < 12 && g.units.some((u) => ready(u) && rt.army.nearestEnemy?.(u, 20))) {
          g.pending = null; g.focus = null; g.onArrive = null; g.retreatOnly = false;
          g.order = 'attack'; g.formation = 'yari'; g.aggro = 26; g.seekRange = 30;
          continue;
        }
        if (Math.hypot(c.x - o.to.x, c.z - o.to.z) < 12 || rt.t < (o.resendAt || 0)) continue;
        o.resendAt = rt.t + 5;
        g.noAI = true; g.guard = false; g.guardOn = false;
        toDike(g, o.to, Math.PI); g.onArrive = o.arrive;
      }
      for (const { g } of assaultOrders) {
        if (g.routed || !g.count || !g.onArrive) continue;
        const end = g.order === 'path' && g.path?.length && g.pathIdx >= g.path.length - 1 ? g.path[g.path.length - 1] : null;
        const at = g.order === 'move' ? g.dest : null;
        if (!end && !at) continue;
        const x = end ? end[0] : at.x, z = end ? end[1] : at.z;
        if (Math.hypot(g.anchor.x - x, g.anchor.z - z) >= 1) continue;
        const c = g.center();
        // 11/18 夜50-30（act bot の討ち取りの時刻：④の 240〜290秒は本人の15歩内に敵0、堤に着くと守り手は味方に討たれ済み）：
        //   先手は寄せの持ち場で本人を待ち、本人が堤から二十四歩に入ってから一緒に打ちかかる（九十秒で待ちをやめる・兵は足さない）
        const me = rt.player.u.pos;
        if (!G.tsRouted && live() && Math.hypot(me.x - DIKE.x, me.z - DIKE.z) > 24 && rt.t - startedAt < 60) continue;
        if (Math.hypot(c.x - x, c.z - z) < 8) {
          const arrive = g.onArrive; g.onArrive = null; arrive(g);
        }
      }
      // 八割を失った守り手や、二分攻め続けた隊は退く。
      // 11/28 11:50 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分：携帯 act bot で堤の段が368→573秒の約二百秒）：守り手の刻限を三分→二分、取り返しの刻限を三分→九十秒、取り返しの出る間を十八→十二秒に（兵の数・強さは変えない）残る一人の全滅待ちにしない。
      const defenders = live();
      // 11/28 18:50 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分：act bot 携帯 1831 で堤の段 263→396秒＝133秒・全体567秒）：守り手の刻限を二分→九十秒、取り返しの刻限を九十→六十秒に（数・強さは同じ）
      // 11/29 06:40 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分：携帯のせっかち bot 0622 で堤の段 221→390秒＝169秒・全体572秒）：守り手の刻限を九十→七十五秒、取った後の取り返しの間を十二→六秒、取り返しの刻限を六十→四十五秒に（数・強さ・道は同じ）
      // 本人が堤へ寄る前に刻限だけで守り手が消えないよう、接近してから攻防の時間を数える。
      // 12/12 05:50 UTC クラウド 雑賀の持ち主（携帯・描かず act bot 0450 の堤の段四百七十秒・描かずの跡 _saika_tstrace.mjs）：本人は堤の三十〜四十五m で
      //   守り手の鉄砲に撃たれて避け続け、三十二m に入れないまま守り手の刻限の時計が動かず、段が終わらなかった。四十五m（撃ち合いの間合い）に入るか、段の始めから九十秒で時計を動かす（数・強さ・道は同じ）
      if (defenderEngagedAt === null && (Math.hypot(rt.player.u.pos.x - DIKE.x, rt.player.u.pos.z - DIKE.z) < 45 || rt.t - startedAt >= 90)) defenderEngagedAt = rt.t;
      if (!G.tsRouted && defenders && (defenders <= Math.floor(G.units.length * .2) || defenderEngagedAt !== null && rt.t - defenderEngagedAt >= 60)) {
        withdraw(G);
        rt.say('見張り', '堤の鉄砲衆が引くぞ。堤へ寄せて守りを固めよ！', 4);
      }
      // 堤を取った後、雑賀が川下の浅瀬から取り返しに来る。取り返しを払えば済む
      // 味方だけで敵を払っても、本人が堤へ着くまでは占拠・放火を進めない。
      // 守り手が退いたら敵隊の印を外し、本人が着くまで堤そのものを案内する。
      if (!live() && !F.tsutsumiPlaceMarked) {
        F.tsutsumiPlaceMarked = true;
        rt.marker('tsutsumi', DIKE, '川下の堤', { h: 3 });
        // 守り手が射程の外へ退くと、攻め手は手前の集合地点で止まってしまう。
        // 堤の東へ列を進め、杭列を越えずに川下からの取り返しを迎える。
        for (let i = 0; i < assaultOrders.length; i++) {
          const g = assaultOrders[i].g;
          if (g.routed || !g.count) continue;
          const to = { x: DIKE.x + 8 + i * 6, z: DIKE.z };
          toDike(g, to, 0);
          g.onArrive = (q) => {
            q.order = 'hold'; q.retreatOnly = false; q.facing = 0;
            q.formation = 'yari'; q.aggro = 18;
          };
          // 11/19 06:50 クラウド 雑賀の持ち主（act bot 三回とも「佐久間勢の組頭の旗本 ord=attack n=8 at(10,41)」が止まり）：
          //   上の「五秒ごとに寄せ直す」が古い寄せの持ち場（堤の北東）を覚えたままで、堤の東へ移した組を呼び戻し、敵のいない野で攻めの号令のまま立たせた。持ち場を新しい所へ替える
          assaultOrders[i].to = to; assaultOrders[i].arrive = g.onArrive;
        }
      }
      // 12/05 17:35 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分・携帯の中学生 bot 1726＝625秒で堤の段 304→433秒の百二十九秒）：
      //   守り手が退いた後も、本人が堤の十二m 内へ着くまで取った事にならず、寄り道する本人を待った。
      //   味方の先手が堤の十m 内に立っていれば、本人が二十六m 内に来た所で取った事にする（数・強さ・道は同じ）
      const dP = Math.hypot(rt.player.u.pos.x - DIKE.x, rt.player.u.pos.z - DIKE.z);
      const held = dP < 26 && assaultOrders.some(({ g }) => !g.routed && g.units.some((u) => ready(u) && Math.hypot(u.pos.x - DIKE.x, u.pos.z - DIKE.z) < 10));
      if (!live() && !takenT && (dP < 12 || held)) {
        takenT = rt.t;
        // 敵が尽きても堤の行き先を残す。取り返しを払った後もここへ戻れる。
        rt.marker('tsutsumi', DIKE, '川下の堤', { h: 3 });
        fire = rt.world.addFire?.(DIKE.x - 3, DIKE.z + 2, { size: 1.6, blackSmoke: true });
        rt.say('堀秀政', '堤の陣は取った！　小屋を焼け。川から取り返しに来るぞ、構えよ！', 4);
        // 12/05 クラウド 雑賀の持ち主（K582 一戦4〜7分・せっかち bot 478秒）：取り返しの寄せを六→四秒後に
        // 12/25 13:05 UTC クラウド 雑賀の持ち主（テスターC の18「川下の堤に着いて六秒、札も台詞も敵も変わらない」docs/status/tester_aimi_1225_c.md）：
        //   取り返しの組は堤の北三十五〜五十m の浅瀬から駆けて来るので、四秒待つと着いてから十秒余り何も来なかった。寄せ出しを四→一・五秒後に（数・強さ・道は同じ・?k1225tr=0 で前）
        rt.after(K1225TR_OFF ? 4 : 1.5, () => {
          if (done || F.ending || rt.over) return;
          // 川下の川床から浅瀬へ寄せる。隠すために西の急岸や杭の反対側へ移さない。
          // 道順は守り、堤へ着いて攻めに移った後は本筋の本人への寄せも使う。
          // 除外すると味方の先手とだけ戦い、堤を守る本人に打ちかからない。
          R = enemyGroup(rt, { faction: 'saika', noAI: true, noFrontline: true,
            // 12/12 14:35 UTC クラウド 雑賀の持ち主（描かずの跡 _saika_tstrace act：取り返しの組が (-32,66) から出て、杭列（x -19・z 22〜70）の西で
            //   堤の味方の先手へ杭越しに寄って (-22〜-26,63) に三十五秒止まり、十人のうち四人を先手に討たれて退いた＝本人の討ち0）：
            //   寄せ口を杭列の北の端の外（z 92〜110）へ移し、道中の寄りを十二m に絞る（着いた後は今まで通り三十。数・強さ・刻限は同じ）
            spawnPointOK: (x, z) => x >= -32 && x <= -27 && z >= DIKE.z + 34 && z <= 110,
            name: '堤を取り返す雑賀衆', anchor: { x: -30, z: DIKE.z + 38 }, facing: 0, formation: 'column', colW: 2, width: 2, order: 'hold', aggro: 12, seekRange: 14, morale: 85, fleeDir: { x: -1, z: 0 } },
            dress([{ type: 'samurai', n: 1, o: { hat: 'jingasa' } }, { type: 'ashigaru', n: 7 }, { type: 'gun', n: 2 }], SAIKA));   // 11/18 クラウド雑賀の持ち主（act bot「8分で7人」・④の110秒で本人の討ち取り2）：六人→十人
          if (!K1219TS_OFF) { R.popOk = true; R._rfNoSleep = true; }
          raidAt = rt.t;
          // 11/18 22:58 UTC クラウド 雑賀の持ち主（act bot 四回に一回「19人を無傷」・討ち取りの多い④）：取り返しの組は本人に当たる刃だけ三割増し（数と味方への強さは同じ・共通の g.dmgMultPlayer）
          // 11/19 02:00 UTC：まだ三回に一回「二十一人を無傷」→ 一・五倍へ（数・味方への強さは同じ）
          R.dmgMultPlayer = 1.5; R.dmgMultPlayerMelee = true;
          // 堤の正面には抜いていない杭列が七十歩まで続く。端を回って東岸へ寄せる。
          const c = R.center();
          R.fixed = false; R.order = 'path'; R.formation = 'column'; R.colW = 2;
          R.anchor.x = c.x; R.anchor.z = c.z;
          // 後尾が川で戦って遅れても、先頭が浅瀬を回って堤へ届くようにする。
          R.roadColumn = true; R.followColumnRoad = true; R.tailTol = 20;
          // 12/12 03:55 UTC クラウド 雑賀の持ち主（携帯の中学生 bot 0342 の303秒★★「川下の堤」に着いて六秒なにも起きない）：
          //   取り返しの組は浅瀬を回る五十m 余りを歩きで寄せ、堤を取った本人が待っていた。取り返しは駆け足で寄せる（数・強さ・道は同じ）
          R.speed = 4.4;
          R.path = [[c.x, c.z], [-24, 86], [-9, 80], [DIKE.x, DIKE.z]]; R.pathIdx = 0;
          // 堤へ着いたら、堤に立つ本人へ打ちかかる（前は味方の先手とだけ斬り合い、本人の前に敵が来なかった）
          R.onArrive = (q) => {
            // 道中だけ隊の判断を止める。到着後も止めたままだと、本人が離れた時に敵を探せず立ち尽くす。
            q.noAI = false; q.tailTol = 0; q.order = 'attack'; q.aggro = 30; q.seekRange = 34; q.formation = 'yari';
            const me = rt.player.u;
            if (me.alive && Math.hypot(me.pos.x - DIKE.x, me.pos.z - DIKE.z) < 30) q.focus = me;
          };
          rt.army.play?.('eshout', { x: -30, z: 80 }, 1.3);
          rt.say('見張り', '川を渡って堤を取り返しに来る！', 3.5);
          rt.marker('tsutsumiR', () => (R && R.units.some((u) => ready(u)) ? R.center() : null), '取り返しに来る雑賀衆', { red: true, group: R });
        });
      }
      // 堤へ届いた主力は攻めに移る。川の中の後尾一人の到着を待たない。
      // 11/29 03:00 UTC クラウド 雑賀の持ち主（携帯の歴史好き bot 0235 の350秒★★「堤を取り返す雑賀衆[path]9」が本人の三十五m 内で止まったまま）：
      //   道の途中で八秒に二m も進まない時は、道の残りを待たず攻めに移す（着いた時と同じ onArrive）
      if (R && !R.routed && !R.tsRouted && R.order === 'path' && R.onArrive) {
        const c = R.center(), S = R._tsStill || (R._tsStill = { x: c.x, z: c.z, t: rt.t });
        if (Math.hypot(c.x - S.x, c.z - S.z) > 2) { S.x = c.x; S.z = c.z; S.t = rt.t; }
        // 杭の西で攻めに替えると、敵を追って杭に遮られたままになる。
        // 浅瀬を回って東へ渡ってから、足止まりや接敵で攻めに移す。
        else if (c.x > -17.5 && rt.t - S.t >= 8) { const arrive = R.onArrive; R.onArrive = null; arrive(R); }
        // 11/29 03:40 UTC クラウド 雑賀の持ち主（歴史好き bot 0330 の350秒★★ まだ「[path]9」が三十m 内の敵を前に止まる＝八秒の見張りより前）：
        //   寄せる道の途中でも、敵（本人・味方の先手）が二十m 内に来たらその場で攻めに移る
        else if (c.x > -17.5 && R.units.some((u) => ready(u) && rt.army.nearestEnemy?.(u, 20))) { const arrive = R.onArrive; R.onArrive = null; arrive(R); }
        // 12/05 16:50 UTC クラウド 雑賀の持ち主（携帯の歴史好き bot 1621 の310秒★★ まだ「[path]9」が止まる）：本人が杭の西（浅瀬の側）まで
        //   下りて取り返しの組の十四m 内に立つと、杭の東の見張りに掛からず、道（noAI）のまま本人と体で押し合って動かなかった。
        //   杭を挟まない同じ西の側で本人が十四m 内なら、その場で本人へ打ちかかる（数・強さ・道は同じ）
        else {
          const me = rt.player.u;
          if (me.alive && me.pos.x < -18 && Math.hypot(me.pos.x - c.x, me.pos.z - c.z) < 14) { const arrive = R.onArrive; R.onArrive = null; arrive(R); R.focus = me; }
        }
      }
      // 同じ（0252 の405秒★★ 直した後も「[path]9」が止まる＝退く道で止まる）：退く道で八秒に二m も進まない時は、次の道の点へ進め、終わりなら構えにする
      // 堤の守り手も同じ浅瀬を退くため、取り返しの組と同じ止まりの見張りを使う。
      for (const g of [G, R]) if (g && g.tsRouted && !g.routed && g.order === 'path' && g.path?.length) {
        const c = g.center(), S = g._tsBack || (g._tsBack = { x: c.x, z: c.z, t: rt.t });
        if (Math.hypot(c.x - S.x, c.z - S.z) > 2) { S.x = c.x; S.z = c.z; S.t = rt.t; }
        else if (rt.t - S.t >= 8) {
          S.t = rt.t;
          if ((g.pathIdx || 0) >= g.path.length - 1) { const f = g.onArrive; g.onArrive = null; g.order = 'hold'; g.anchor.x = c.x; g.anchor.z = c.z; g.path = null; f?.(g); }
          else g.pathIdx = (g.pathIdx || 0) + 1;
        }
      }
      if (R && !R.routed && !R.tsRouted && R.order === 'path' && R.path?.length && R.pathIdx >= 3 && R.onArrive) {
        const c = R.center();
        // 12/05 13:30 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分・せっかち bot の描かずの跡）：道の要は堤へ着いた（pathIdx 4）のに、
        //   体は川の東の端 (-19〜-23,70〜77) で味方の先手と斬り合ったまま道の続き（noAI）に縛られ、本人の十m 先で二十秒動かず、退く刻限の三十五秒まで待った。
        //   要が道を歩き終えて四秒たてば、体が遅れていても着いた時と同じ攻め（堤の三十m 内の本人を狙う）に移す（数・強さ・道は同じ）
        const end = R.path[R.path.length - 1];
        if (R._tsEndT == null && (R.pathIdx >= R.path.length ||
            Math.hypot(R.anchor.x - end[0], R.anchor.z - end[1]) < 1)) R._tsEndT = rt.t;
        if (Math.hypot(c.x - DIKE.x, c.z - DIKE.z) < 12 || (R._tsEndT != null && rt.t - R._tsEndT >= 4)) {
          const arrive = R.onArrive; R.onArrive = null; arrive(R);
        }
      }
      let rl = 0;
      if (R) for (const u of R.units) if (ready(u)) rl++;
      // 取り返しの手は半ばを失うか三分経てば浅瀬へ退く。川の中の鉄砲一人を待ち続けない。
      // 浅瀬を回る時間は攻防の刻限に入れない。道で詰まった場合にも退ける上限を残す。
      // 12/12 14:50 UTC クラウド 雑賀の持ち主（描かずの跡 ts2：杭の北の端で味方の先手と触れた所から三十五秒を数え、本人の十m 先へ来る前に退いた）：
      //   三十五秒は本人と十四m 内で触れてから数え、全体の上限は寄せてから七十五→百秒（数・強さ・道は同じ）
      const me = rt.player.u;
      if (R && raidEngagedAt === null && me.alive && R.units.some((u) => ready(u) && Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) < 14)) raidEngagedAt = rt.t;
      // 12/12 16:10 UTC クラウド 雑賀の持ち主（描かずの跡 _saika_tstrace act の二本：取り返しの組は杭の北の端 (-12,75) で羽柴の手・佐久間の旗本と斬り合い、
      //   本人（堤 (2,52)）の十四m に入る前に十人のうち五人を味方に討たれ「半ばを失った」で退いた＝本人の討ち0）：
      //   半ばを失って退くのは本人と触れてから（触れる前は刻限 百秒だけ。数・強さ・道は同じ）
      if (R && !R.tsRouted && rl && (raidEngagedAt !== null && rl <= Math.ceil(R.units.length / 2) || raidEngagedAt !== null && rt.t - raidEngagedAt >= 35 || rt.t - raidAt >= 100)) {   // 12/05 同じ持ち主：退く刻限 四十五→三十五秒（数・強さ・道は同じ）
        // 残兵を数から外すだけでは退かない。来た浅瀬へ戻し、残る杭列を横切らせない。
        withdraw(R);
        rt.say('見張り', '堤を攻めた敵が退くぞ！　川下の浅瀬へ向かっておる！', 3);
      }
      // 渡河中の取り返しも数える。遠いだけで「払った」とせず、討つか退くまで続ける。
      // 半数を失って退く下知が出た組は、川の中の残兵を追わせない。
      const n = live() + (R?.tsRouted ? 0 : rl);
      // 払った組の印を残して、川の中や退く残兵へ追わせない。
      if (R && !R.tsMarkerCleared && (R.tsRouted || !rl)) {
        R.tsMarkerCleared = true; rt.unmark('tsutsumiR');
      }
      rt.objProgress('main', `堤の雑賀衆 ${G.units.length + (R?.units.length || 0)}人中 残り${n}人`);
      const p = rt.player.u.pos;
      // 12/05 04:40 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分：携帯のせっかち bot 0420 で 508秒・★7分越え、描かずの通しで取り返しを
      //   堤の南三十二m まで追い払った本人が、払い終えてから堤の十二m 内へ歩いて戻るまで十二秒、和議まで更に二十秒）：取り返しを払い終えたら
      //   堤の三十二m 内で済みに。守り手の待ちの刻限を七十五→六十秒、和議までの間を二十→十五秒に（数・強さ・道は同じ）
      if (R && !n && Math.hypot(p.x - DIKE.x, p.z - DIKE.z) < 32) {
        done = true; F.tsutsumiDone = true;
        for (const order of assaultOrders) { order.g.noAI = order.noAI; order.g.guard = order.guard; }
        rt.unmark('tsutsumi'); rt.unmark('tsutsumiR');
        // 11/18 夜50-30（戦略家 bot：堤で組頭が討たれた自分の組が崩れたまま和議まで逃げ続け、号令が効かなかった）：
        //   堤を取った法螺で、自分の組の逃げた者を呼び戻して本人に付ける（傷で下がった者・討たれた者は戻さない）
        for (const g of rt.squadGroups || []) if (g.count) {
          if (g.routed) { g.routed = false; g.rallied = true; }
          for (const u of g.units) {
            if (!u.alive || u.gone || u.dying || u.isPlayer || !u.fleeing || u.woundOut || u.rearWound) continue;
            u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined;
            u.target = null; u.moveTo = null; u.aiT = 0;
          }
          g.morale = Math.max(g.morale || 0, 60);
          if (g.order === 'flee') g.order = 'follow';
        }
        sfx('horagai', 0.6);
        rt.award((t) => t.side.push('川下の堤の雑賀の鉄砲陣を取り、取り返しも払った'), '堤の鉄砲陣を取った');
        rt.say('堀秀政', '堤は守った。……だが、川の向こうはまだ抜けぬ', 4);
        // 雑賀が退き、川が静まる間（和議の前の二十秒余り）
        // 12/05 13:50 UTC クラウド 雑賀の持ち主（K582 一戦4〜7分）：堤の後の静まりは台詞が四秒・四秒・三秒半で切れ目なく続くよう 五・十・十五秒 → 四・七秒半・十一秒（台詞・鐘は同じ）
        rt.after(4, () => { if (!F.ending) { F.bankCeasefire = true; for (const g of rt.army.groups) { g.fire = false; g.holdFire = true; for (const u of g.units) u.cd = 1e9; } sfx('kane', 0.4); rt.say('見張り', '向こう岸の鉄砲が止んだ……。こちらも撃つな', 4); } });
        rt.after(7.5, () => { if (!F.ending) rt.say('堀秀政', '撃ち返すな。何か言うて来るつもりじゃ', 3.5); });
        rt.after(11, () => { if (!F.ending && !rt.over) next(); });
      }
    },
    fire: () => fire,
  };
}
