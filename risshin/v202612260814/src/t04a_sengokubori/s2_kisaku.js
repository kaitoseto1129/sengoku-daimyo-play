// 千石堀城 ② 3〜6分「外の木柵」：丸太の組が土橋の木戸を打ち、梯子の組が堀端に梯子を渡す。
// 塀の上から鉄砲が降り、堀端から根来衆が回り込んで担ぎ手を狙う。担ぎ手を守るのが自分の役目。木戸は時と手で破れる（体力では伸ばさない）。
import { P, NEGORO, breakStruct } from './scene.js';
import { SW } from './wide.js';   // 12/09 K834 城の外の野だけ倍
import { troops, reports, move, living, near } from '../toyo15/kit.js';
import { makeRam } from '../hajo.js';
import { allyGroup } from '../bhelp.js';

const porters = (rt, name, at) => {
  const g = allyGroup(rt, { faction: 'oda', name, anchor: at, width: 5, fixed: true, fullStrength: true, aggro: 0, seekRange: 0 },
    [{ type: 'porter', n: 6, o: { armor: 0x4a4034, flag: null } }]);
  g.noAI = true; return g;
};
export default {
  goal: '外の木柵で、丸太と梯子の組を守れ',
  pin: { x: 0, z: -50, label: '土橋の木戸' },
  enter(rt, F) {
    F.ramG = porters(rt, '丸太の組', SW.fw(-3, -92));
    // 12/12 11:25 UTC クラウド紀州（引っかかり）：丸太と梯子の担ぎ手十二人を同じコマで作り 113秒 56ms→梯子の組は〇・二秒後に作る（数・置き場は同じ・?apx k1212sgld=0 で前）
    const mkLadder = () => { if (F.ladder) return; F.ladder = porters(rt, '梯子の組', SW.fw(6, -94)); move(F.ladder, { x: -14, z: -40 }); };
    move(F.ramG, { x: 0, z: -40 });
    if (typeof window !== 'undefined' && window.__apx?.k1212sgld === 0) mkLadder(); else rt.after(0.2, mkLadder);
    // 移動だけでは丸太は木戸を打たない。中央へ寄せてから木戸を狙わせる。
    // 舞台の仮の耐久99999を残すと、丸太を届かせても時間の救済まで撃たれ続ける。
    // 虎口の門と同じ二十打を上限にし、担ぎ手を守った働きで先へ進める。
    F.kido.hp = Math.min(F.kido.hp, 960);
    F.kido.maxHp = 960;
    F.kido.noTarget = false;
    const approaches = [{ x: -0.6, z: -40 }, { x: 0.6, z: -40 }];
    F.ramG.senRam = true;
    F.ramG.formation = 'column'; F.ramG.colW = 2;
    F.ramG.order = 'assault';
    F.ramG.assault = (u) => {
      if (!F.kido.alive) return null;
      // 経由点の手前で持ち場に着いたと判定されても、門を狙える幅を残す。
      if (Math.abs(u.pos.x) > 2.8) return approaches[u.slot % 2];
      return F.kido;
    };
    F.ramG.assault.gateOnly = true;
    F.ram = makeRam(rt, { group: F.ramG, gate: { struct: F.kido, get breached() { return !F.kido.alive; } }, kind: '丸太' });
    move(F.friends, { x: 2, z: -48 }, true);
    F.work = 0; F.kidoIdle = 0; F.kidoHp = F.kido.hp;
    rt.say('羽柴秀次', '丸太で木戸を破る。梯子の組は堀端へ。担ぎ手を撃たせるな', 4);
    reports(rt, [
      [24, '組頭', null, () => waveA(rt, F)],
      [70, '使番', '積善寺城の寄せ手、外曲輪を取りました！'],
      // 木戸を早く破った時は、古い段の予約で虎口の背後に敵を足さない。
      [88, '組頭', null, () => waveB(rt, F)],
      [130, '人夫頭', null, () => {
        if (F.step === 2 && F.kido.alive) rt.say('人夫頭', 'もう少しじゃ！　木戸の閂が割れかけておる！', 4);
      }],
    ]);
  },
  tick(rt, dt, t) {
    const F = rt.flags;
    if (F.ram) F.ram.tick(dt);
    // 11/22 クラウド 紀州の持ち主：act bot 125秒★★「木戸の印に着いて6秒なにも起きない」＝印に早く着くと西の堀端の根来衆（24秒）を待つだけになる。
    //   本人が木戸の印の十四m 内に着いたら、同じ組を早めに出す（数と刃は同じ）
    if (!F.waveA && t > 6 && near(rt, { x: 0, z: -50 }, 14)) waveA(rt, F);
    // 11/22 07:20 クラウド 紀州の持ち主：act bot 143秒★★ 同じ「木戸の印で6秒なにも起きない」＝西の組を討ち切った後、東の組（88秒）を待つ間が空く。
    //   西の組が尽きて本人が印の十四m 内にいれば、東の組を早めに出す（数と刃は同じ）
    // 12/05 14:20 UTC クラウド 紀州の持ち主：act bot --mobile 106秒★★ 同じ印「木戸を打つ所」で6秒何も起きない（西の組を三十秒より前に討ち、残り二人以下が遠くにいる間）
    //   →段の十二秒から、西の組の戦える者が二人以下なら東の組を出す（数と刃は同じ）
    else if (F.waveA && !F.waveB && t > 12 && fighting(F.waveA) <= 2 && near(rt, { x: 0, z: -50 }, 14)) waveB(rt, F);
    // 11/29 07:30 UTC クラウド紀州（K582 関所 --mobile 125秒・段2 の止まり・探り AB_PROBE）：西の組の残り二人が歩みの下知のまま (-11,-55) で三十秒立ち、
    //   組の真ん中が持ち場に着かないので攻めに替わらず、本人も木戸の印で待つだけになった→歩みの下知のまま六秒真ん中が一歩も動かない組は、その場から攻めに替える（数と刃は同じ）
    if ((F.wvStuckT = (F.wvStuckT || 0) - dt) <= 0) {
      F.wvStuckT = 3;
      for (const g of [F.waveA, F.waveB]) {
        if (!g || g.order !== 'move' || !living(g)) continue;
        const c = g.center(); if (!c) continue;
        const w = g._wvAt; g._wvAt = { x: c.x, z: c.z, n: w && Math.hypot(w.x - c.x, w.z - c.z) < 1 ? w.n + 1 : 0 };
        if (g._wvAt.n >= 2) { toAttack(g); g._wvAt = null; }
      }
      // 11/29 08:10 UTC クラウド紀州（07:35 の残り）：西の組の残り二人が攻めの下知・狙い持ちのまま本人の三〜五m 先（木柵の向こう）で三十秒動かず、
      //   本人も斬れずに止まった→組の残りが二人以下で、十五秒だれも討たれない時は、残りが崩れて堀端へ逃げる（数と刃は同じ・逃げた者は討ち取りに数えない）
      for (const g of [F.waveA, F.waveB]) {
        if (!g || g.routed) continue;
        const n = fighting(g);
        if (n !== g._wvN) { g._wvN = n; g._wvNT = t; continue; }
        if (n > 0 && n <= 2 && t - g._wvNT >= 15) { g.noRally = true; g.routed = true; g.order = 'flee'; }
      }
    }
    const n = living(F.ramG);
    F.work += dt * (n >= 3 ? 1 : n > 0 ? 0.6 : 0.35);   // 担ぎ手が減ると遅れる（自分が守った分だけ早い）
    // 11/28 08:30 クラウド 紀州の持ち主：act bot 107秒★★（2回）「木戸を打つ所の印で6秒なにも起きない」＝東西の組を討ち切った後、丸太の働き（百十五）を待つだけになる。
    //   両方を討ち切って本人が木戸の十四m 内にいれば、本人も丸太に手を貸した事にして働きを三倍で進め、人夫頭が声を上げる（敵の数と刃は同じ）
    // 11/29 01:20 UTC クラウド紀州：関所の bot が 103〜123秒に東の組を討った所 (17,-44) で二十秒立った＝木戸（z−37）の脇でも印 (0,-50) の十四m の外で手を貸せず、
    //   丸太が木戸に届かない回は六十秒の救済まで何も起きなかった→木戸の前 (0,-42) の二十二m 内なら手を貸せる。遠くにいても討ち切って八秒で人夫頭が閂を割る（敵の数と刃は同じ）
    // 11/29 08:15 UTC クラウド紀州（探り）：残りの一人が降参（膝をつき狙われない）・深手で倒れたまま立ち、討ち切りに数えられず百十五秒の働きまで待った→戦える者だけを数える
    // 木戸の前で守り続けても残兵が柵に詰まる場合、別の寄せ手が押し返す。
    if (t > 150 && near(rt, { x: 0, z: -42 }, 30)) {
      for (const g of [F.waveA, F.waveB]) if (g && !g.routed) { g.noRally = true; g.routed = true; g.order = 'flee'; }
    }
    const cleared = F.waveA && F.waveB && fighting(F.waveA) === 0 && fighting(F.waveB) === 0;
    F.clearT = cleared ? (F.clearT || 0) + dt : 0;
    if (cleared && (near(rt, { x: 0, z: -42 }, 22) || F.clearT > 8)) {
      F.work += dt * 2;
      // 11/28 08:55 クラウド 紀州の持ち主：それでも act bot 150秒★★（働き七十台で手を貸すと、残り十秒余り何も起きない）→手を貸した時に働きを百五まで寄せ、三秒余りで木戸が割れる
      if (!F.helpSaid) { F.helpSaid = true; F.work = Math.max(F.work, 105); rt.say('人夫頭', 'かたじけない！　共に丸太を押してくだされ。閂が割れかけておる！', 4); }
    }
    // 担ぎ手が生きていても、木戸を打てず止まることがある。
    // 虎口の門と同じく、六十秒傷が付かなければ別の寄せ手が突破を補う。
    F.kidoIdle = F.kido.hp < F.kidoHp ? 0 : F.kidoIdle + dt;
    F.kidoHp = F.kido.hp;
    // 木戸が破れた時や作業が済んだ時は、最低時間まで待たせない。
    if (F.kido.alive && (F.work > 115 || F.kidoIdle >= 60 || t > 180)) breakStruct(rt, F.kido);
    // 12/05 18:30 UTC クラウド 紀州の持ち主（せっかち bot --mobile 134秒 ★★「70秒、任務札が変わらず敵もいない」＝段2 の七十五秒、右上の一行が一度も変わらなかった）：
    //   太田の段1〜4 と同じく、右上の一行に木戸までの道のり・堀端の根来衆の残り・木戸の打ち破りの進み（一割ごと）を出す（数・強さ・段の締めは同じ）
    if (rt.objProgress) {
      const me = rt.player.u.pos, left = fighting(F.waveA) + fighting(F.waveB);
      rt.objProgress('main', left ? `堀端の根来衆 あと${left}人`
        : !F.waveA && !near(rt, { x: 0, z: -42 }, 22) ? `木戸まで あと${Math.max(10, Math.round(Math.hypot(me.x, me.z + 42) / 10) * 10)}m`
        : `木戸の打ち破り ${F.kido.alive ? Math.min(9, Math.floor(Math.max((F.work || 0) / 115, 1 - F.kido.hp / (F.kido.maxHp || 960)) * 10)) : 10}割`);
    }
    // 木戸が先に破れても、担ぎ手を狙う東西の組を退けてから土橋へ進む。
    if (!F.kido.alive && cleared) {
      rt.say('羽柴秀次', '木戸が破れた！　土橋へ押し出せ！', 3);
      return true;
    }
    return false;
  },
  foes: (rt) => [rt.flags.waveA, rt.flags.waveB],
  leave(rt, F) {
    // 次の段で丸太を作り直す前に、古い丸太と担ぎ手の手の固定を解く。
    breakStruct(rt, F.kido);
    if (F.ram) F.ram.tick(0);
  },
  max: Infinity,
};
// 12/26 07:15 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 0654・0704 の三戦とも段2 の本人の討0・二戦は段2 が百五十秒・K780/K1497）：
//   描かずの当て（_sen_s67trace の写し）で、東西の堀端の根来衆（十一・十人）は兵の上限で二人に削られ、共通の隠しで (-112,8)・(-54,8) へ移されて
//   六十秒歩き、木戸に着く前に百五十秒の押し返しで崩れていた＝本人の前に敵が来ない。段3・6・7 と同じく、その場から出し（popOk）上限で削らず（capKeep）、
//   本人でない者の刃は三割だけ受ける（takeNonPlayer）。数・強さ・刻限は同じ。?k1226sg2=0 で前
const SG2_OFF = /[?&]k1226sg2=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '');
const keep2 = (n) => (SG2_OFF ? {} : { capKeep: n });
const firm2 = (g) => { if (g && !SG2_OFF) { g.popOk = true; for (const u of g.units) u.takeNonPlayer = 0.3; } return g; };
function waveA(rt, F) {
  if (F.waveA || F.step !== 2) return;
  rt.say('組頭', '堀端から根来衆が回り込んで来る！　担ぎ手を狙っておるぞ！', 4);
  F.waveA = troops(rt, false, '西の堀端の根来衆', { x: -34, z: -46 }, [{ type: 'ashigaru', n: 9 }, { type: 'gun', n: 2 }], NEGORO, { free: true, aggro: 16, ...keep2(11) }); firm2(F.waveA);
  move(F.waveA, { x: -6, z: -44 }, true); F.waveA.onArrive = toAttack;
}
function waveB(rt, F) {
  if (F.waveB || F.step !== 2) return;
  rt.say('組頭', '東からも来るぞ！', 4);
  F.waveB = troops(rt, false, '東の堀端の根来衆', { x: 34, z: -46 }, [{ type: 'ashigaru', n: 8 }, { type: 'samurai', n: 2 }], NEGORO, { free: true, aggro: 16, ...keep2(10) }); firm2(F.waveB);
  // 11/19 07:25 クラウド 紀州の持ち主：act bot 226秒★「東の堀端の根来衆 号令 move」の足軽が本人のそばで六秒立った（着いた後も歩みの下知のまま③へ残る）。着いたら攻めに替える
  move(F.waveB, { x: 4, z: -44 }, true); F.waveB.onArrive = toAttack;
}
function fighting(g) { return g && !g.routed ? g.units.reduce((n, u) => n + (u.alive && !u.gone && !u.fleeing && !u.noTarget && !u.surrender && !u.downed && !u.woundOut ? 1 : 0), 0) : 0; }
function toAttack(q) { q.onArrive = null; q.order = 'attack'; q.dest = null; q.seekRange = Math.max(q.seekRange || 0, 24); }
