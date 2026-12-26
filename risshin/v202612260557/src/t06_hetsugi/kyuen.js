import { wideOf } from '../field_wide.js';
const RM_ON = () => !(typeof location !== 'undefined' && /[?&]k1226rm=0(&|$)/.test(location.search));
const TX_ON = () => !(typeof location !== 'undefined' && /[?&]k1226tx=0(&|$)/.test(location.search));
const WD = wideOf('t06_hetsugi');   // K834 共通の倍（field_wide.js）
// ======================================================================
// 戸次川　③の段（6〜12分）：釣り野伏せ → 自分の周りを防ぐ → 信親の隊を救いに行く（救えない）
//   a（伏せの始め）：信親は西の新納勢へ斬り込んで離れ、本人の所へは豊久・家久の手が寄せる。行き先の▼は防戦する河原
//   b：十河存保の討死の知らせ → 「信親様の隊が囲まれた」→ ▼は信親。着いて少しすると鈴木大膳が斬り込み（本体の lastStand）
//   c（11/9 夜 kaito）：元親の使番「信親を退かせろ」→ 横から新手 →「長宗我部元親を退かせろ」。本人は元親の所へ走り、
//     元親を浅瀬へ退かせる間に、振り返ると信親の旗が倒れる（本体の closeRing）→ ④へ。十河は④で殿として残る（別の死）
// 呼び方：install(rt, K)（本体の ambush の始め）・update(rt, K, el)・pin(rt)・sogoFall(rt, K)。
// ======================================================================
const live = (g) => g && g.count > 0;
const fighting = (u) => u?.alive && !(u.hp <= 0) && !u.gone && !u.dying && !u.woundOut && !u.rearWound && !u.noTarget && !u.fleeing;
// 倒れた攻め手に残る古い結果は除く。相手を討ち取った今の一太刀は数える。
const landed = (a, b) => b && fighting(a) && a.swing?.target === b && (a.swing.res === 'hit' || a.swing.res === 'armor' || a.swing.res === 'block');
const NOBU_SPOT = { x: -24 * WD, z: -104 * WD };   // 信親が斬り込んで囲まれる所（西の林の縁）
const DEFEND_CENTER = { x: 22 * WD, z: -100 * WD };
const NB_OLD = typeof location !== 'undefined' && /[?&]k1212nb=0(&|$)/.test(location.search);   // 12/12 21時：信親の持ち場を本人の方へ寄せる前
const DEFEND_SPOT = { x: DEFEND_CENTER.x, z: DEFEND_CENTER.z + 6 };   // 追撃の先と同じ河原で防ぐ。救援の知らせまでは信親を追わせない。
const defendingAt = (p) => Math.hypot(p.x - DEFEND_CENTER.x, p.z - DEFEND_CENTER.z) < 60;

// 刃の結果は次の見回りまで残るとは限らないため、毎コマ記録する。
export function contact(rt) {
  const F = rt.flags, S = F.s3;
  if (!S || F.ringClosed) return;
  const p = rt.player.u, target = p.swing?.target;
  // 河原の防戦中は、包囲の外で合わせた槍を持ち込ませない。
  // 戦功・被害の見回りと同じ、中津留の河原から六十 m の内で数える。
  const defending = S.st !== 0 || defendingAt(p.pos);
  if (defending && target && target.team !== p.team && landed(p, target)) S.fought = true;
  // 敵の槍を受け続けて無傷でも防戦。討ち取りや負傷を進行のために強いない。
  // 新手など伏兵の一覧に入らない敵の攻撃も、防戦中に受ければ交戦に数える。
  if (defending && !S.fought) for (const u of rt.army.units) {
    if (u.team !== p.team && landed(u, p)) { S.fought = true; break; }
  }
  if (crossed(rt) && Math.hypot(F.nobuU.pos.x - p.pos.x, F.nobuU.pos.z - p.pos.z) < 14 &&
    (landed(F.nobuU, F.suzukiU) || landed(F.suzukiU, F.nobuU))) S.bladesMet = true;
  // 最期の乱戦は二人の一騎打ちだけに頼らない。本人のそばで信親の隊が戦った記録を残す。
  const n = F.nobuU;
  if (!S.ls || !fighting(n) || Math.hypot(n.pos.x - p.pos.x, n.pos.z - p.pos.z) >= 14) return;
  if (target && target.team !== p.team && landed(p, target) && Math.hypot(target.pos.x - n.pos.x, target.pos.z - n.pos.z) < 18) S.standFought = true;
  if (n.swing?.target?.team === 1 && landed(n, n.swing.target)) S.standFought = true;
  if (!S.standFought) for (const g of F.foes) for (const u of g.units) {
    if (landed(u, n)) { S.standFought = true; return; }
  }
}

function crossed(rt) {
  const F = rt.flags, n = F.nobuU, s = F.suzukiU;
  return F.s3?.ls && fighting(n) && fighting(s) &&
    Math.hypot(n.pos.x - s.pos.x, n.pos.z - s.pos.z) < 6 && Math.abs(n.pos.y - s.pos.y) < 3 &&
    !rt.army.wallBetween(n.pos, n.team, s.pos) && !rt.army.terrainBlocks(n.pos, s.pos);
}

export function install(rt, K) {
  const F = rt.flags, B = F.blk;
  F.s3 = { st: 0, near: 0, held: 0, tickT: rt.t, kills0: rt.stats.kills, taken0: rt.stats.taken };
  // 信親は西の新納勢へ馬を入れ、本人から離れる
  rt.after(6, () => {
    if (F.step !== 3) return;
    K.go(B.nobu, NOBU_SPOT, 2.2, { charge: true });
    rt.say('長宗我部信親', '新納の備へ斬り込む。続け！', 2.8);
  });
  rt.after(20, () => { if (F.step === 3 && !F.s3.st) rt.say('手勢の侍', `東の林からも来るぞ！　ここで防げ！`, 2.8); });
  rt.after(40, () => { if (F.step === 3 && !F.s3.st) rt.say('仙石の侍', '追え！……いや、止まれ！　立て直せ！', 2.6); });
  rt.after(58, () => { if (F.step === 3 && !F.s3.st) rt.say('使番', '後ろの浅瀬にも島津の手が回りました！', 2.8); });
  rt.after(76, () => { if (F.step === 3 && !F.s3.st) rt.say('土佐の足軽', '戻れ！　島津だ！', 2.4); });
}

function toB(rt, K) {
  const F = rt.flags, S = F.s3;
  S.st = 1; S.tB = rt.t;
  if (S.ringPin) { S.ringPin = false; rt.unmark('go'); }
  // 救援先が敵を追って遠ざからないよう、林際の備で踏みとどまる。
  // 塊への追従は解き、鈴木の斬り込みまではこの持ち場で戦う。
  const g = F.nobu;
  if (live(g)) {
    F.follow = F.follow.filter(([q]) => q !== g);
    g.order = 'hold'; g.anchor = { x: NOBU_SPOT.x, z: NOBU_SPOT.z };
    g.dest = null; g.onArrive = null; g.focus = null;
    g.aggro = 6; g.seekRange = 8;
    // 12/12 21時 クラウド 戸次川の持ち主（描かずの数え・三本に二本：救援の段の三十〜四十秒で旗本が三人を切ると、共通の K468（一人の将は八人より多い味方の隊の後ろへ・army_think.js）が
    //   信親を百 m 北の元親の旗本 (6,−33) へ歩かせ、本人から百四十 m・斬り合いの外で最期を迎えた）：信親は囲まれて斬り死にする筋書きなので、救援の段からは退かせない（?k1212nb=0 で前）
    if (!NB_OLD) { g.noLone = true; if (F.nobuU) { F.nobuU._loneTo = null; F.nobuU._loneHome = null; } }
  }
  F.mText = '信親隊を救援せよ'; rt.obj('main', F.mText, 'main', true);
  rt.after(3.4, () => {
    rt.say('使番', '信親様の隊、新納勢に囲まれた！　お救いせよ！', 3);
    rt.marker('nobu', () => (F.nobuU?.alive ? { x: F.nobuU.pos.x, z: F.nobuU.pos.z } : NOBU_SPOT), '長宗我部信親');
  });
  // 11/19 k365-cloud-41（描かずの通し：救援の下知から信親の「退かぬ」まで六十五秒無言）：走る間に暮れる様と、信親の馬印を二言
  rt.after(18, () => { if (F.s3?.st === 1) rt.say('土佐の足軽', '日が落ちる……暗うなっては、敵も味方も分からぬぞ！', 3); });
  rt.after(34, () => { if (F.s3?.st === 1) rt.say('手勢の侍', '若殿の馬印がまだ立っておる！　あそこじゃ、急げ！', 3); });
  // 夜へ移ろう（信親を救いに走る間に暮れる）
  if (!F.nightGo) { F.nightGo = true; rt.world.setTime?.('night'); if (rt.world.fade) rt.world.fade.dur = 60; }
  if (F.blk.nobu) F.blk.nobu.morale = Math.min(F.blk.nobu.morale ?? 50, 40);
}

export function pin(rt) {
  const S = rt.flags.s3, F = rt.flags;
  if (!S || S.st < 1) return DEFEND_SPOT;
  if (S.st >= 3 || (S.st === 2 && S.motoOrdered)) return motoAt(rt);
  return F.nobuU?.alive ? F.nobuU.pos : NOBU_SPOT;
}

export function update(rt, K, el) {
  const F = rt.flags, S = F.s3, P = rt.player.u.pos;
  if (!S) return;
  // 見回りの間隔はコマの刻みで変わる。滞在時間は実際の戦の秒で数える。
  const dt = Math.max(0, rt.t - (S.tickT ?? rt.t));
  S.tickT = rt.t;
  if (S.st === 0) {
    // 11/19 04:30 持ち主（中学生 bot：包みが閉じた 332秒に本人が浅瀬の北の口 (8,-23) にいて、河原まで七十 m なのに印が一つも無かった）：
    //   防ぐ段は河原の上では印を出さない（守る所に立っている）が、河原から四十五 m より離れたら河原の印を出し、二十五 m 内へ戻ったら消す
    const dD = Math.hypot(P.x - DEFEND_SPOT.x, P.z - DEFEND_SPOT.z);
    // 行き先の印は河原の中でも出るため、遠くから戻った場合だけでなく初めて着いた時も防戦を知らせる。
    if (!S.defendArrived && dD < 6) {
      S.defendArrived = true;
      // 12/26 クラウド 戸次川の持ち主（act bot：304秒『河原の包囲を突破せよ』→309秒『中津留の河原で…』と五秒で一行が替わる・K1497）：
      //   ③が始まって十二秒の内に着いた時は一行を替えず、声だけで守る所と知らせる。?k1226tx=0 で前
      if (!(TX_ON() && rt.t - (F.stepT ?? -99) < 12)) {
        F.mText = '中津留の河原で島津を食い止めよ';
        rt.obj('main', F.mText, 'main', true);
      }
      rt.say('手勢の侍', '河原を守れ！　島津が寄せて来るぞ！', 2.6);
    }
    if (!S.ringPin && dD > 45) { S.ringPin = true; rt.marker('go', DEFEND_SPOT, '中津留の河原'); }
    else if (S.ringPin && dD < 25) {
      S.ringPin = false; rt.unmark('go');
      // 11/28 クラウド 戸次川の持ち主（act bot：河原の印に着いて六秒なにも起きない・252秒）：戻った時に、近い島津の組を一つ本人へ寄せ、一言で守る所と分からせる
      rt.say('手勢の侍', '河原を守れ！　島津が寄せて来るぞ！', 2.6);
      let best = null, bd = 90;
      for (const g of F.foes || []) {
        if (!g.units || g.siegeHold || g.routed || g.order === 'flee') continue;
        const c = g.units.find(fighting); if (!c) continue;
        const d = Math.hypot(c.pos.x - P.x, c.pos.z - P.z); if (d < bd) { bd = d; best = g; }
      }
      if (best && bd > 10) { best.order = 'attack'; best.focus = rt.player.u; best.seekRange = Math.max(best.seekRange || 0, 40); }
    }
    // 河原を離れて待つだけでは防戦を果たさない。包みの内で二分持ちこたえ、本人も敵と当たってから救援へ進む。
    if (defendingAt(P)) {
      S.held = (S.held || 0) + dt;
      // 流れ矢・鉄砲も防戦に数えるが、包囲の外で増えた戦功や被害を持ち込まない。
      if (rt.stats.kills > S.kills0 || rt.stats.taken > S.taken0) S.fought = true;
      // 受けや甲冑に止められた一撃も交戦。傷や討ち取りが増えなくても防戦を認める。
      if (!S.fought) {
        const pu = rt.player.u, swing = pu.swing;
        const landed = (s) => s && (s.res === 'hit' || s.res === 'armor' || s.res === 'block');
        if (landed(swing) && swing.target?.team !== pu.team && swing.target?.team != null) S.fought = true;
        if (!S.fought) for (const g of F.foes || []) {
          if (g.units.some((u) => u.swing?.target === pu && landed(u.swing))) { S.fought = true; break; }
        }
      }
      // 近くに敵がいても味方との交戦に引かれると、本人は戦えず確保もできない。
      // 届く敵の一組を本人へ向け、防戦の条件を自分の行動で果たせるようにする。
      if (!S.fought && S.held >= 15 && rt.t >= (S.drawT ?? 0)) {
        S.drawT = rt.t + 8;
        let best = null, bestD = 24;
        for (const g of F.foes || []) {
          if (!g.units || g.siegeHold || g.routed || g.order === 'flee') continue;
          for (const u of g.units) {
            if (!fighting(u)) continue;
            const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
            if (d >= bestD || Math.abs(u.pos.y - P.y) > 3 || rt.army.wallBetween(P, rt.player.u.team, u.pos) || rt.army.terrainBlocks(P, u.pos)) continue;
            best = g; bestD = d;
          }
        }
        if (best) { best.stay = false; best.order = 'attack'; best.focus = rt.player.u; best.aggro = Math.max(best.aggro || 0, 14); best.seekRange = Math.max(best.seekRange || 0, 30); }
      }
      // 12/05 11:40 UTC クラウド 戸次川の持ち主（傷の数え _hetsugi_hurt.mjs：河原に着いた 168〜213秒、本人の四 m 内の島津は0のまま四十五秒。
      //   本人を狙う島津の足軽・侍は三十五〜五十五 m 先＝上の寄せは二十四 m 内しか探さず、流れ弾で fought が立つと止まっていた）
      //   → 河原に立つ間、十 m 内に島津の近接の兵が十二秒いなければ、六十 m 内の一番近い島津の近接の組を本人へ寄せる（十秒ごと・数と強さは同じ）
      let near10 = false;
      for (const g of F.foes || []) { if (!g.units || g.routed) continue; for (const u of g.units) if (fighting(u) && u.type !== 'gun' && u.type !== 'bow' && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 10) { near10 = true; break; } if (near10) break; }
      // 12/05 12:00 UTC 同じ持ち主（直した後の数え：寄せた組が着くまでの三十秒、153〜183秒は本人の四 m 内の島津0）：
      //   河原に初めて立った時は十二秒を待たず、すぐ一組を寄せる（着いた時に島津がもう向かって来ている）
      if (!S.pull0) { S.pull0 = true; if (!near10) S.emptyT = 12; }
      S.emptyT = near10 ? 0 : (S.emptyT || 0) + dt;
      if (S.emptyT >= 12 && rt.t >= (S.pullT ?? 0)) {
        S.pullT = rt.t + 10;
        let best = null, bestD = 60;
        for (const g of F.foes || []) {
          if (!g.units || g.siegeHold || g.routed || g.order === 'flee' || g.gunLine) continue;
          for (const u of g.units) {
            if (!fighting(u) || u.type === 'gun' || u.type === 'bow' || u.name) continue;
            const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
            if (d < bestD && Math.abs(u.pos.y - P.y) <= 4) { best = g; bestD = d; }
          }
        }
        if (best) { best.stay = false; best.order = 'attack'; best.focus = rt.player.u; best.aggro = Math.max(best.aggro || 0, 14); best.seekRange = Math.max(best.seekRange || 0, 62); }
      }
    } else S.emptyT = 0;
    S.kills0 = rt.stats.kills; S.taken0 = rt.stats.taken;
    // 押し合いで河原の外へ出されても救援の下知を止めない。一分以上守って戦った者は三分半で救援へ。
    // 河原での交戦と滞在は必須とし、遠くで待つだけでは進めない。
    // 味方が敵を退けた時も、本人が河原を守り続ければ救援へ進める。
    // 敵が手近に残る間や、河原を離れている間は安全な確保時間を数えない。
    if (!S.fought && S.held >= 120 && defendingAt(P)) {
      let contested = false;
      for (const g of F.foes || []) {
        // 壁や高低差の向こうの兵は、この河原を守る本人とは戦えない。
        // 届かない敵だけが残っても、確保の時間を止め続けない。
        for (const u of g.units) if (fighting(u) && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 24 &&
          Math.abs(u.pos.y - P.y) <= 3 && !rt.army.wallBetween(P, rt.player.u.team, u.pos) && !rt.army.terrainBlocks(P, u.pos)) { contested = true; break; }
        if (contested) break;
      }
      S.secured = contested ? 0 : (S.secured || 0) + dt;
    } else S.secured = 0;
    // 11/18 クラウド持ち主（長さ：act bot 721〜730秒・司令塔の決め 600秒以内）：防戦の段が百四十五秒あった。包みの怖さは残し、百十五秒・河原で九十五秒に詰める
    // 11/18 15:00 持ち主（act bot 648秒）：百十五秒→百秒・河原で八十秒
    // 11/18 18:20 持ち主（act bot 588〜647秒・平均620秒）：百秒→九十秒・河原で七十二秒
    // 11/18 23:10 持ち主（せっかち bot 514〜600秒・一戦が長いで失敗）：九十秒→七十五秒・河原で六十秒
    // 敵が近くで味方に足止めされ、本人との交戦も確保も成立しない場合の行き詰まりを防ぐ。
    // 河原で三分守り、なお持ち場にいる時だけ救援へ進む。
    if ((S.fought && ((el > 75 && S.held >= 60) || (el > 150 && S.held >= 50))) || S.secured >= 15 || (S.held >= 180 && defendingAt(P))) toB(rt, K);
  }
  if (S.st < 1) return;
  const bEl = rt.t - S.tB;
  // 11/17 K352 kaito「信親の体力が減らず死ぬ感じがしない」：信親は筋書きで生かす（討てない）が、救援の段の間に命の棒を目に見えて削る。
  //   救援の下知から百二十秒で二割まで、最期の斬り込みの後は一割五分まで。島津の刃を受けて傷が増えていく様を見せる（倒れるのは最期の段だけ）
  if (F.nobuU?.alive && S.st <= 2) {
    const floor = S.ls ? 0.15 : 0.2, want = Math.max(floor, 1 - bEl / 88) * F.nobuU.maxHp;
    if (F.nobuU.hp > want) F.nobuU.hp = want;
    // 11/18 持ち主（K352⑤ 未・n-tennoji の照らし「頭上は名札だけ、命の棒が無い」）：味方の棒は深手かつ十秒内に打たれた時だけ出る。
    //   削りは打たれた事にならず棒が出なかった→救援の段の間、深手の信親は打たれたばかりと同じに扱い頭上の棒を出し続ける（0.6 より下＝止まりの絵を乱さない）
    if (F.nobuU.hp < F.nobuU.maxHp * 0.6 && F.nobuU.lastHitT > 3) F.nobuU.lastHitT = 3;
  }
  // 11/18 22:10 持ち主（act bot 3回に1回：信親の備が一人に減り、持ち場 (−24,−102) の八 m に敵が無く救援の段で立った）：
  //   四秒ごとに、備の誰も刃を合わせていなければ、持ち場の二十二 m 内の島津まで手を伸ばす（持ち場は動かさない）。居なければ八 m に戻す
  if (S.st <= 2 && live(F.nobu) && F.nobu.order === 'hold' && (S.nobuPushT = (S.nobuPushT || 0) - dt) <= 0) {
    S.nobuPushT = 4;
    const g = F.nobu, u0 = g.units.find((u) => u.alive && !u.gone);
    if (u0 && !g.units.some((u) => u.alive && (u.target || u.atk))) {
      const e = rt.army.nearestEnemy(u0, 30, (o) => !o.noTarget && !o.isStruct && !o.fleeing && Math.hypot(o.pos.x - (g.anchor || NOBU_SPOT).x, o.pos.z - (g.anchor || NOBU_SPOT).z) < 22);
      if (e) { g.aggro = 22; g.seekRange = 24; } else { g.aggro = 6; g.seekRange = 8; }
    }
  }
  // 12/12 21時 クラウド 戸次川の持ち主（描かずの数え kyu_dist：救援の下知 272秒から最期 342秒まで、本人は河原 (44,−155) で
  //   十五 m 内の島津六十人に囲まれて動けず、信親は (−18,−141) の持ち場で四十〜七十 m 先＝信親の斬り合いが画面に入らない。18時45分の写真 411秒の②）：
  //   最期の前に本人が四十 m より離れて十二秒たてば、信親の備の持ち場を本人の方へ寄せ、二十六 m 先に立たせる（六秒ごと・数と強さは同じ。?k1212nb=0 で前）
  if (!NB_OLD && S.st === 1 && !S.ls && live(F.nobu) && F.nobu.order === 'hold' && F.nobuU?.alive && rt.player.u?.alive) {
    const n = F.nobuU.pos, dN = Math.hypot(n.x - P.x, n.z - P.z);
    S.farN = dN > 40 ? (S.farN || 0) + dt : 0;
    if (S.farN >= 12 && rt.t >= (S.nbShiftT ?? 0)) {
      S.nbShiftT = rt.t + 6;
      const k = (dN - 26) / dN, a = { x: n.x + (P.x - n.x) * k, z: n.z + (P.z - n.z) * k };
      if (!rt.army.terrainBlocks?.(n, a)) F.nobu.anchor = a;
    }
  }
  // 12/05 18:10 UTC クラウド 戸次川の一時間の持ち主（_hetsugi_hurt.mjs：救援の段 183〜303秒、本人を狙う島津 4〜9 なのに四 m まで寄る者0・打ち掛かる者0。
  //   __hgOff で味方の守りを外すと打ち掛かる者3・当たり 2→13＝守りの厚い手勢の輪が寄せを奪っていた）：
  //   守りはそのまま、救援の段の間は本人の八 m 内に島津の近接が二十秒いなければ、五十 m 内の一番近い島津の近接の組を本人へ寄せる（十二秒ごと・数と強さは同じ）
  if (S.st >= 1 && S.st <= 2 && rt.player.u?.alive) {
    let near8 = false;
    for (const g of F.foes || []) { if (!g.units || g.routed) continue; for (const u of g.units) if (fighting(u) && u.type !== 'gun' && u.type !== 'bow' && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 8) { near8 = true; break; } if (near8) break; }
    // 19:20 同じ持ち主：F.foes に入らない小さな組（尾根の西の備・後備え）が本人へ向かって八 m 内に来ている時も、寄せは足りている
    if (!near8) for (const u of rt.army.units) if (u.target === rt.player.u && fighting(u) && u.type !== 'gun' && u.type !== 'bow' && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 8) { near8 = true; break; }
    S.empty8 = near8 ? 0 : (S.empty8 || 0) + dt;
    if (S.empty8 >= 20 && rt.t >= (S.pull8T ?? 0)) {
      S.pull8T = rt.t + 12;
      let best = null, bestD = 50;
      for (const g of F.foes || []) {
        if (!g.units || g.siegeHold || g.routed || g.order === 'flee' || g.gunLine || g === F.suzuki) continue;
        for (const u of g.units) {
          if (!fighting(u) || u.type === 'gun' || u.type === 'bow' || u.name) continue;
          const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
          if (d < bestD && Math.abs(u.pos.y - P.y) <= 4) { best = g; bestD = d; }
        }
      }
      if (best) { best.stay = false; best.order = 'attack'; best.focus = rt.player.u; best.aggro = Math.max(best.aggro || 0, 14); best.seekRange = Math.max(best.seekRange || 0, 52); }
      // 12/05 19:20 UTC クラウド 戸次川の一時間の持ち主（_hetsugi_hurt の携帯の見なし：救援の段 233〜293秒、八 m 内0のまま八十六秒・寄せた組の focus は一度も本人に付かず。
      //   本人の十〜三十 m に居る島津は『尾根の西の備』『薩摩勢』『後備え』の一〜二人の組で F.foes に入らず、皆味方の手勢と斬り合っていた）：
      //   組の向きに頼らず、四十 m 内の一番近い島津の近接の兵を三人まで（組を問わず・名のある将と鈴木の手は除く）本人へ向ける。数と強さは同じ
      const P0 = rt.player.u, cand = [];
      for (const u of rt.army.units) {
        if (u.team === P0.team || !fighting(u) || u.type === 'gun' || u.type === 'bow' || u.name || u.isStruct || u.perch) continue;
        const g = u.group; if (g && (g === F.suzuki || g.siegeHold || g.routed || g.order === 'flee')) continue;
        if (u.target === P0) continue;
        const d = Math.hypot(u.pos.x - P.x, u.pos.z - P.z);
        if (d < 40 && Math.abs(u.pos.y - P.y) <= 4 && !rt.army.wallBetween(P, P0.team, u.pos)) cand.push([d, u]);
      }
      cand.sort((a, b) => a[0] - b[0]);
      for (const [d, u] of cand.slice(0, 3)) {
        u.target = P0; u.moveTo = null; u.aiT = 2;
        const g = u.group; if (g) { g.stay = false; if (g.order === 'hold') g.order = 'attack'; g.aggro = Math.max(g.aggro || 0, 14); g.seekRange = Math.max(g.seekRange || 0, Math.ceil(d) + 6); }
      }
    }
  }
  // 乱戦で包囲に呑まれる経路も、一騎打ちと同じく戦える信親を本人が見届けた時だけ進める。
  const near = fighting(F.nobuU) && Math.hypot(F.nobuU.pos.x - P.x, F.nobuU.pos.z - P.z) < 14;
  if (near) S.near += dt;
  // 本人が信親の側へ救援に来てから斬り込む。離れたまま最期を済ませない。
  if (!S.ls && near && S.near > 20 && bEl > 90) { S.ls = rt.t; K.lastStand(rt); }
  // 11/14 クラウドゆ act bot：二度とも救援の段が四百秒余り終わらず時切れ（信親が斬り合いの外にいると near が貯まらない）。
  //   本人が信親（倒れていればその場）の 30m 内に来て百五十秒たてば最期へ、最期から百二十秒で元親の段へ（詰まらない決まり）
  const nq = F.nobuU?.alive ? F.nobuU.pos : NOBU_SPOT, near30 = Math.hypot(nq.x - P.x, nq.z - P.z) < 30;
  if (!S.ls && near30 && bEl > 110) { S.ls = rt.t; K.lastStand(rt); }   // 11/17 クラウド持ち主：150→110（救援の段が二百四十秒続き、戦が十三分に延びた）
  // 11/16 クラウドさ bot：信親の印の真上に着いても六秒何も起きなかった（戦の声は字幕が無く見えない）。信親の十二 m 内へ着いたら三秒で尾根の陰から鈴木大膳の手が斬り込む
  const atNobu = F.nobuU?.alive && Math.hypot(F.nobuU.pos.x - P.x, F.nobuU.pos.z - P.z) < 12;
  if (atNobu) S.arrN ??= rt.t;
  else S.arrN = null;
  if (!S.ls && S.arrN != null && rt.t - S.arrN >= 3 && bEl > 20) { S.ls = rt.t; K.lastStand(rt); }
  if (S.st === 1 && S.ls && near30 && rt.t - S.ls > 120) toMoto(rt, K);
  // 11/16 iMac act bot：信親の印に着いても声が届かない回は六秒何も起きなかった（410秒）。信親のそば（十二 m）にいる間はピンを消し、二十五 m 離れたらまた出す
  if (S.st === 1 && F.nobuU?.alive) {
    const dN = Math.hypot(F.nobuU.pos.x - P.x, F.nobuU.pos.z - P.z);
    if (!S.nobuHid && dN < 12) { S.nobuHid = true; rt.unmark('nobu'); }
    else if (S.nobuHid && dN > 25) { S.nobuHid = false; rt.marker('nobu', () => (F.nobuU?.alive ? { x: F.nobuU.pos.x, z: F.nobuU.pos.z } : NOBU_SPOT), '長宗我部信親'); }
  }
  // 11/16 K340 iMac act bot：最期の斬り込みの後、信親の印にもう一度着いても六秒何も起きなかった（463・476秒）。
  //   着き直したら信親が振り向いて声を掛け、最期から三十秒たっていれば元親の使番が来る（指示書：押し返す→横からまた島津→元親を退かせろ）
  // 12/05 15:20 UTC クラウド 戸次川の持ち主（act bot 1509 の326秒：一度着いて声を聞き、離れて六秒内に着き直すと十五秒の間を待ち、336秒の使番まで十秒なにも起きなかった）：
  //   最期から三十秒たっていれば間を待たずに使番を来させ、声の間は十五秒→六秒に
  if (S.st === 1 && S.ls && F.nobuU?.alive && (!(S.reArrT > rt.t) || rt.t - S.ls > 30) && Math.hypot(F.nobuU.pos.x - P.x, F.nobuU.pos.z - P.z) < 12) {
    S.reArrT = rt.t + 6;
    if (rt.t - S.ls > 30) toMoto(rt, K);
    else rt.say('長宗我部信親', (S.reArrN = (S.reArrN || 0) + 1) % 2 ? 'ここはわしが食い止める。父上の側へ戻れ！' : 'まだ退かぬ。土佐の槍を見せてやれ！', 2.4);
  }
  //   それでも本人が囲みの斬り合いから抜けられず信親へ近づけない時（act bot：信親まで最も近くて94〜188m のまま四百秒）、
  //   百八十秒で信親の最期・二百三十秒で元親の段へ。元親の所へも六十秒で着けなければ退きへ
  //   11/17 クラウド持ち主 act bot：救援の段が 318→558 秒の二百四十秒（信親まで最も近くて47m のまま）。百十秒で最期・百六十秒で元親の段へ縮める
  //   11/18 クラウド持ち主（長さ）：救援の段が百七十秒（325→495秒）。最期を九十五秒・元親の段を百四十秒へ（信親の命の削りも 150→120 で割り、最期の時に二割ほどまで減って見える）
  //   11/18 15:00 持ち主（act bot 648秒・救援の段百五十秒）：最期を八十五秒・元親の段を百二十五秒へ
  //   11/18 18:20 持ち主（act bot 平均620秒）：最期を七十八秒・元親の段を百十五秒へ
  //   11/18 23:10 持ち主（せっかち bot 一戦が長い）：最期を七十秒・元親の段を百秒へ
  if (!S.ls && bEl > 70) { S.ls = rt.t; K.lastStand(rt); }
  if (S.st === 1 && S.ls && bEl > 100 && rt.t - S.ls > 30) toMoto(rt, K);
  // 11/19 08:05 持ち主（中学生 bot 二戦続けて 403・434秒に倒れた＝どちらも救援の段の百秒目、元親の使番の数秒前。
  //   最期の後の斬り合いで新手と旗本の侍の一太刀11〜19が四〜五秒ごとに続き、命が四割を切っても囲みから抜ける下知が無かった）：
  //   最期の後、本人の命が四割五分を切ったら使番を早めに来させる（元親の所へ退く下知で囲みの外へ出る。打つ数と一太刀は変えない）
  const PU = rt.player.u;
  if (S.st === 1 && S.ls && rt.t - S.ls > 15 && PU && PU.hp < PU.maxHp * 0.45) toMoto(rt, K);
  // 鈴木大膳が旗本に阻まれている間は、遠くから信親を討った事にしない。
  // 深手で戦列を離れている信親のそばに敵が来ても、斬り結んだ事にはしない。
  const meeting = crossed(rt);
  if (meeting && near) S.clash = (S.clash || 0) + dt;
  // 六 m 内にいるだけでは、刀も長刀も届かないまま最期が進んでしまう。
  // 本人の見ている所で、二人のどちらかの刃が相手へ届いた事を確かめる（受け・甲冑で止まる時も含む）。
  contact(rt);
  // 一度押し返した後、元親の使番と横からの新手 →「元親を退かせろ」。斬り結ぶ所を見届けたか、救援が長引いたら（詰まらない決まり）
  if (S.st === 1 && S.ls && ((meeting && near && S.bladesMet && S.clash >= 4 && S.near > 40 && rt.t - S.ls > 30) || (near && S.standFought && rt.t - S.ls > 100))) toMoto(rt, K);
  if (S.st === 2) {
    const m = motoAt(rt);
    if (S.motoOrdered && (Math.hypot(P.x - m.x, P.z - m.z) < 12 || rt.t - S.tM > 60)) { S.st = 3; S.tR = rt.t; retreatMoto(rt, K); }
  }
  // 元親と浅瀬へ退く間に、後ろで信親の旗が倒れる
  // 11/16 クラウドし bot：退きの段で元親の印に着いても六秒何も起きなかった（497秒）。着いたら元親が振り返り、二秒で信親の旗が倒れる
  if (S.st === 3 && !S.arrM) { const m = motoAt(rt); if (Math.hypot(P.x - m.x, P.z - m.z) < 11) {   // 11/16 iMac：bot は印の十 m で着いた扱い。八 m では声が出ず六秒何も起きなかった（465秒）
    S.arrM = rt.t; rt.say('長宗我部元親', '弥三郎……許せ。川へ退くぞ', 2.6); } }
  if (S.st === 3 && (rt.t - S.tR > 12 || (S.arrM && rt.t - S.arrM >= 2))) K.closeRing(rt);
}

// 元親の居所（本物の旗本の将。いなければ塊）
function motoAt(rt) {
  const F = rt.flags, u = F.motoU;
  return u?.alive && !u.gone ? u.pos : { x: 4 * WD, z: -30 * WD };
}

function toMoto(rt, K) {
  const F = rt.flags, S = F.s3;
  S.st = 2; S.tM = rt.t;
  // 斬り結ぶ場面を見届けた後は、鈴木を倒しても進行を妨げない。
  // 最期のための保護を撤退戦の最後まで残さない。
  if (F.suzukiU) { F.suzukiU.invuln = false; F.suzukiU.mustLive = false; }
  rt.say('使番', '元親様より！　信親様を退かせよ！', 2.8);
  // 12/05 クラウド持ち主（中学生 bot 400秒：使番の後も囲みの中で林の縁の鉄砲衆の弾が一発14ずつ当たり、元親の印が出る前に倒れた）：
  //   退く下知の後は、林の縁の鉄砲衆の本人への弾を半分に（撃つ数・味方への弾は変えない）
  for (const g of F.foes || []) if (g?.gunLine && g.name === '島津の鉄砲衆') g.dmgMultPlayer = Math.min(g.dmgMultPlayer ?? g.dmgMult ?? 1, 0.45);
  // 11/17 K352 kaito「将が次々討死→信親だけが最後に残る」：元親を退かせる下知の十二秒後、横の十河存保が先に討死（信親より前）
  rt.after(12, () => { if (F.step === 3) K.sogoFall(rt); });
  rt.after(3, () => rt.say('物見', '横から新手！　島津がまた来るぞ！', 2.6));
  rt.after(6, () => rt.say('長宗我部元親', '弥三郎！　離せ、わしは弥三郎のもとへ行く！', 3));
  rt.after(9.5, () => rt.say('長宗我部の老臣', '殿まで討たれては、長宗我部が絶えまする！', 3));
  rt.after(10, () => {
    if (F.step !== 3) return;
    S.motoOrdered = true;
    F.mText = '長宗我部元親を退かせろ'; rt.obj('main', F.mText, 'main', true);
    rt.unmark('nobu');
    rt.marker('moto', () => motoAt(rt), '長宗我部元親');
  });
  // 元親は信親の方へ馬を向けかけ、家臣に止められる（その場で踏みとどまる）
  if (F.moto?.count) {
    const g = F.moto, at = g.center();
    F.follow = F.follow.filter(([q]) => q !== g);
    // 追従していた古い持ち場へ戻らず、家臣に止められた所で待つ。
    g.order = 'hold'; g.anchor = { x: at.x, z: at.z };
    g.dest = null; g.onArrive = null; g.focus = null;
    g.aggro = 4; g.seekRange = 6;
  }
  // 横からの新手（信親の備の東へ）
  if (F.blk?.honjo) K.go(F.blk.honjo, { x: K.RING.x + 26, z: K.RING.z + 4 }, 3.2, { charge: true });
}

// 元親を北の口へ、そして浅瀬を南へ。本人は付き添い、振り返ると信親の旗が倒れる
function retreatMoto(rt, K) {
  const F = rt.flags, g = F.moto;
  rt.say('手勢の侍', '殿、元親様を川へ！', 2.4);
  // 11/16 クラウドさ bot：元親に着いても札が変わらず六秒何も起きなかった。退きが始まった事を札で見せる
  // 12/26 04時 クラウド（act bot：515秒『長宗我部元親と浅瀬へ退け』→523秒『戸次川の浅瀬まで退け』と八秒で同じ意の一行が替わる・K1497）：
  //   退きの一行は④の頭の一行と同じ字にして、④へ入っても右上は替えない。?k1226rm=0 で前
  if (F.step === 3) { F.mText = RM_ON() ? '戸次川の浅瀬まで退け' : '長宗我部元親と浅瀬へ退け'; rt.obj('main', F.mText, 'main', true); }
  if (g?.count) {
    // 既に浅瀬へ入った元親を敵側の口へ呼び戻さない。渡河済みなら陣へ進める。
    // 古い追撃の狙いと道も解き、撤退の行き先へ向かわせる。
    const at = g.center();
    const camp = (q) => { q.order = 'move'; q.dest = { x: K.CAMP.x + 20, z: K.CAMP.z + 20 }; q.onArrive = null; };
    const cross = (q) => { q.order = 'move'; q.dest = { x: K.FORD.x - 4, z: 40 }; q.onArrive = camp; };
    g.order = 'move'; g.focus = null; g.path = null; g.speed = 3.2; g.aggro = 4; g.seekRange = 4;
    if (at.z > 26 * WD) camp(g);
    else if (at.z > -20 * WD && Math.abs(at.x - K.FORD.x) < K.FORD.w - 6) cross(g);
    else { g.dest = { x: K.FORD.x - 4, z: -20 }; g.onArrive = cross; }
  }
}
