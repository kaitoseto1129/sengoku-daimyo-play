// ======================================================================
// 信貴山城の戦い　曲輪の段「城内の火・松永の逆寄せ・筒井勢との合流」（約6〜9分。b_shigisan.js の interior から入れる）
// 史実：夜攻めで筒井の先手は一度押し返され、城内の三の丸あたりから火の手が上がって守りが乱れた（多聞院日記の猛火）。
// 遊び：門を抜けて曲輪へ寄せる間に、①上の曲輪の小屋に火が回る ②松永の侍衆が逆寄せに打って出る ③麓から筒井の後続が駆け上がり合流する。
//   逆寄せを払うか約二分半で本丸の段へ（b_shigisan.js の honmaru はこの段が済むまで待つ）。字は出さない：火・赤い印・梅鉢の旗で分からせる。
// ======================================================================
import { enemyGroup, allyGroup } from '../bhelp.js';
const K1211S = typeof location === 'undefined' || !/[?&]k1211s=0(&|$)/.test(location.search);
// 12/23 16時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 1455-2 の146秒★★「逆寄せの松永の侍衆」7人が (-86,-158) で path・行き先無のまま十組重なる）：
//   尾根道を下る逆寄せの組が道の途中で詰まって十二秒二m も動かず、刃の届く四m 内に的が無ければ、着いた時と同じく横に広げた攻めに替える（?k1223kk=0 で前）
const K1223KK = typeof location === 'undefined' || !/[?&]k1223kk=0(&|$)/.test(location.search);
// 12/24 03時 クラウド 信貴山の持ち主（act bot 携帯 描かず THREE_LOCAL --speed=4 0330 の252秒★★「逆寄せの松永の侍衆」5人が (-73,-157) で path・行き先無・考えを省いた兵5のまま三組重なる・散らし十秒前）：
//   上の見張りは組の真ん中を退く兵・討たれかけの兵も入れて測っており、退く者が歩くたびに真ん中が二m 動いて十二秒の待ちが消えていた。立っている兵だけで真ん中を測り、
//   考えを省いた兵（qualityAbstract）だけの組は狙いを持っていても斬り合わないので待ちを消さない（?k1224kc=0 で前）
// 12/24 04時 クラウド 信貴山の持ち主（同 0353 の197秒★★「逆寄せの松永の侍衆」7人が (-87,-157) で move・行き先無・考えを省いた兵6のまま四組重なる・散らし七秒前。
//   本人は九十五m 先＝筋書きの道の逆寄せが、前線張り（all_out.js）の寄せ（move）に取られて西の帯道の角で止まっていた見込み）：
//   逆寄せの組は筋書きの組として前線張りから外し（histStay）、寄せ（move）の号令で詰まった時も同じ見張りで広げた攻めに替える（?k1224km=0 で前）
const K1224KM = typeof location === 'undefined' || !/[?&]k1224km=0(&|$)/.test(location.search);
const K1224KC = typeof location === 'undefined' || !/[?&]k1224kc=0(&|$)/.test(location.search);
import { sfx } from '../audio.js';
import { siegeFighter } from '../siege_zones.js';

export function install(rt, ctx) {
  const F = rt.flags;
  const { dress, MATSU, TSUTSUI, RIDGE1, RIDGE2, GATE, ROAD, march, next } = ctx;
  const gate = ROAD.findIndex(([x, z]) => x === GATE.x && z === GATE.z);
  const lower = ROAD.findIndex(([x, z]) => x === RIDGE1.x && z === RIDGE1.z + RIDGE1.r);
  const upper = ROAD.findIndex(([x, z]) => x === RIDGE2.x && z === RIDGE2.z + RIDGE2.r);
  const t0 = rt.t, W = rt.world;
  let K = null, T = null, done = false, tick = 0;
  // ① 上の曲輪の小屋に火（夜空を赤く）
  rt.after(8, () => {
    if (done || F.kaeshiDone || F.ending || rt.over || !rt.player.u.alive) return;
    F.kaeshiFire = W.addFire?.(RIDGE2.x + 6, RIDGE2.z - 4, { size: 2.2, h: 1.4, blackSmoke: true });
    sfx('wood', 0.6);
    rt.say('足軽', '上の曲輪から火の手じゃ！　城の中が燃えておる！', 3.5);
  });
  // ② 松永の侍衆の逆寄せ（上の曲輪から下へ）
  // 11/28 クラウド 信貴山の持ち主（K582 一戦4〜7分）：act bot 携帯 2223 で曲輪の段が190秒（全体802秒）→ 火8・逆寄せ18・後続の知らせ14・後続38秒、払って四十秒・上限九十秒に詰める
  rt.after(18, () => {
    if (done || F.kaeshiDone || F.ending || rt.over || !rt.player.u.alive) return;
    K = enemyGroup(rt, { faction: 'matsunaga', name: '逆寄せの松永の侍衆', anchor: { x: ROAD[upper][0], z: ROAD[upper][1] }, facing: Math.PI, width: 8, order: 'hold', aggro: 28, seekRange: 36, morale: 90, fleeDir: { x: 0, z: -1 } },
      dress([{ type: 'samurai', n: 3, o: { hat: 'kabuto_m' } }, { type: 'ashigaru', n: 6 }], MATSU));
    // 曲輪間の切岸を直進せず、南の口と尾根道を通って逆寄せする。
    K.fixed = false;
    if (K1224KM) K.histStay = true;
    march(rt, K, ROAD.slice(lower, upper + 1).reverse());
    K.onArrive = K._sgKArr = (q) => { q.order = 'attack'; q.aggro = 30; q.formation = 'yari'; q.width = Math.max(q.width || 0, 12); };   // 11/18 キ四：打って出た七人が (-45,-194) で一点に重なった（act bot 276秒）→横に広げて出す
    rt.army.play?.('eshout', { x: RIDGE2.x, z: RIDGE2.z + 6 }, 1.5);
    rt.banner('松永勢の逆寄せ', '火を背に、侍衆が打って出る');
    rt.say('松永の侍', '筒井の者どもを追い落とせ！　松永の城を守れ！', 4);
    rt.obj('kaeshi', '曲輪へ打って出た松永の侍衆を押し返せ', 'order');
    rt.marker('kaeshiK', () => (K.units.some(siegeFighter) ? K.center() : null), '松永の侍衆', { red: true, group: K });
  });
  // 後続が現れる二十秒余り前に法螺と使番で知らせる。着到は実際の到着まで待つ。
  rt.after(14, () => {
    if (done || F.kaeshiDone || F.ending || rt.over || !rt.player.u.alive) return;
    sfx('horagai', 0.6);
    rt.say('使番', '筒井の後続が麓を発った！　木戸から曲輪へ駆け上がるぞ！', 3.5);
  });
  // ③ 筒井の後続が麓から駆け上がる（約四十秒後）
  rt.after(38, () => {
    if (done || F.kaeshiDone || F.ending || rt.over || !rt.player.u.alive) return;
    // 出現時から道沿いの二列にする。横陣の後列を門下の切岸に置いてから行軍へ変えない。
    // 12/11 kaito_play_1211 の15（味方が急に湧く）：木戸のすぐ手前（本人の十四〜十七m）に八人が湧いた→尾根道を本人から四十五m より下まで戻った所から駆け上がる。?k1211s=0 で前
    let si = gate - 1;
    if (K1211S) { const P = rt.player.u.pos; while (si > 0 && Math.hypot(ROAD[si][0] - P.x, ROAD[si][1] - P.z) < 45) si--; }
    const start = ROAD[si];
    T = allyGroup(rt, { fixed: true, name: '筒井の後続', anchor: { x: start[0], z: start[1] }, facing: Math.PI, width: 5, aggro: 18, seekRange: 30,
      order: 'path', formation: 'column', roadColumn: true, colW: 2, path: ROAD, pathIdx: si + 1 },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }], TSUTSUI));
    // 後続も木戸と西の帯道を通す。本丸への下知・停滞時の援護の対象に含める。
    // 自由行動は道中の命令を攻撃へ変えてしまう。到着までは尾根道の行軍を保つ。
    T.fixed = false; T.ai = false;
    F.oda.push(T);
    march(rt, T, ROAD.slice(si + 1, lower + 1));
    T.onArrive = (q) => {
      q.order = 'attack'; q.formation = 'yari'; q.width = Math.max(q.width || 0, 12);   // 11/18 キ四：着いた後詰め9人が一点に重なった→横に広げる
      // 門外で出発しただけでは、曲輪への着到を知らせない。
      if (!F.ending && !rt.over && rt.player.u.alive && q.units.some(siegeFighter)) {
        rt.say('筒井の侍', '筒井の後続、ただいま着到！　梅鉢の旗に続け！', 3.5);
      }
    };
    sfx('horagai', 0.6);
    rt.say('筒井の侍', '筒井の後続、木戸から曲輪へ向かうぞ！', 3.5);
  });
  return {
    update(dt) {
      if (done || F.kaeshiDone || F.ending || rt.over || !rt.player.u.alive) return;
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      const el = rt.t - t0;
      if (!K) return;
      if (K1223KK && (K.order === 'path' || K1224KM && K.order === 'move') && K.count && !K.routed) {
        let c = K.center(), lite = false;
        if (K1224KC) {
          let x = 0, z = 0, m = 0, ab = 0;
          for (const u of K.units) if (u.alive && !u.gone && !u.fleeing && !u.downed && !u.woundOut) { x += u.pos.x; z += u.pos.z; m++; if (u.qualityAbstract) ab++; }
          if (m) { c = { x: x / m, z: z / m }; lite = ab === m; }
        }
        const S = K._sgKkSt;
        if (!S || Math.hypot(c.x - S.x, c.z - S.z) > 2) K._sgKkSt = { x: c.x, z: c.z, t: rt.t };
        else if (rt.t - S.t >= 12 && (lite || !K.units.some((u) => u.alive && u.target?.alive && Math.hypot(u.target.pos.x - u.pos.x, u.target.pos.z - u.pos.z) < 4))) {
          K._sgKkSt = null;
          const arrive = K1224KM && K.order === 'move' ? K._sgKArr : K.onArrive;
          if (K1224KM) { K.histStay = true; K._allOut = null; K._lsh = null; K.keepMoveOrder = false; }
          K.path = null; K.pathIdx = 0; K.dest = null; K.marching = false; K.onArrive = null; K.anchor = { x: c.x, z: c.z };
          if (arrive) arrive(K); else { K.order = 'attack'; K.formation = 'yari'; K.width = Math.max(K.width || 0, 12); }
          for (const u of K.units) { u.aiT = 0; u.moveTo = null; }
        }
      }
      let n = 0;
      for (const u of K.units) if (siegeFighter(u)) n++;
      rt.objProgress('kaeshi', n ? `松永の侍衆 ${n}人` : '');
      // 敵を払った後は、予告した後続の出発と声が済めば進める。
      // 百十秒まで待たせると、曲輪を取った本人にも行き先が出ない時間が残る。
      // 11/17 一時間の持ち主：戦が7分を超えた（act bot 674秒・曲輪の段152秒）。払い切れない時の上限を三分→二分に。
      if ((!n && el > 40) || el > 90) {
        done = true; F.kaeshiDone = true;
        rt.unmark('kaeshiK');
        if (!n) { rt.objDone('kaeshi'); rt.award((t) => t.side.push('曲輪へ打って出た松永の侍衆を押し返した'), '松永の逆寄せを押し返した'); }
        else { rt.objRemove('kaeshi'); for (const u of K.units) if (u.alive) { u.fleeing = true; u.moraleFleeDir = { x: 0, z: -1 }; } }
        rt.say('筒井順慶', !n ? '押し返したぞ！　本丸はもう目の前じゃ！'
          : '松永勢が退くぞ！　先手よ、本丸へ寄せよ！', 3.5);
        rt.after(3, () => { if (!F.ending && !rt.over && rt.player.u.alive) next(); });
      }
    },
  };
}
