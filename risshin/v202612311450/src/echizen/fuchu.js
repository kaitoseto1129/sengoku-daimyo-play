// ======================================================================
// 越前一向一揆・木ノ芽峠　峠突破・一揆勢撤退（12〜15分）と戦後の余韻（docs/oda15_plan_1108.md 18・共通の追加要素5）
//   西光寺真敬の殿が崩れた後、すぐ結果へ行かない：峠道を追うと、崩れた一揆勢の一団が念仏を唱えて最後に踏みとどまる。
//   それを崩すと、夜の峠に燃える砦と、府中の方の火。少し遅れて勝鬨、柴田の声、史実の一行で終わる。
// 兵は一揆の残り十二人。字は台詞と任務の一行だけ。行き先は金の▼一つ。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';
import { toCourt } from './goryu.js';

export const LEN = 34;
const EF_CH3_OFF = /[?&]k1226ech3=0\b/.test(globalThis.location?.search || '');

// 狙える兵と残敵の数え方をそろえ、既に戦えない負傷兵を追わせない。
// 史実で生存する味方武将も追手に数える。狙える敵の判定とは無敵の扱いを分ける。
export const pursuer = u => !!u?.alive && !u.gone && !u.dying && !u.downed && !u.woundOut &&
  !u.rearWound && !u.fleeing && !u.noTarget && !u.isStruct && !u.civ &&
  !u.group?.routed && u.group?.order !== 'flee';
export const fighter = u => pursuer(u) && !u.invuln;

// ctx：{ at（踏みとどまる所）, look, win（本体の勝ち） }
export function start(rt, ctx) {
  const F = rt.flags;
  if (F.echFuchu) return;
  const P = F.echFuchu = { s: 0, at: rt.t, ctx, pos: ctx.at, k0: rt.stats?.kills ?? 0 };
  rt.say('柴田勝家', '敵の殿は崩れた！　峠道を進み、残る一揆勢を討て！', 3.6);
  rt.obj('chase', '峠道を進み、残る一揆勢を討て', 'main', true);
  try { sfx('sig_kakari', 0.8); } catch (e) { /* なし */ }
  P.g = enemyGroup(rt, { faction: 'ikko', flag: 'namu', name: '崩れた一揆勢', fixed: true, noGuard: true, anchor: { ...ctx.at }, facing: Math.PI,
    fleeDir: { x: 0, z: 1 }, aggro: 14, seekRange: 16, width: 9, formation: 'line', morale: 100, noRout: true, speed: 3.2 },
  [{ type: 'samurai', n: 2, o: { ...ctx.look } }, { type: 'ashigaru', n: 10, o: { ...ctx.look } }]);
  P.g.order = 'hold';
  // 12/19 10時 クラウド 越前の持ち主（act bot --mobile 1010：「峠道を進み、残る一揆勢を討て」が409〜1303秒 変わらず、印の『崩れた一揆勢』が本人から五百四十七m 先・高さ227）：
  //   踏みとどまる一団は他の組の助け（army_relief.js の送り）に出さない（noRescue）。?k1219efr=0 で前
  if (!/[?&]k1219efr=0/.test(globalThis.location?.search || '')) P.g.noRescue = true;
  P.n0 = P.g.units.length;
  // 先手も将の手も、残る郭の口と九十九折りを通って追いつく。
  // 直進の命令では、遅れた隊が山肌や塀に残り、本人だけが追撃していた。
  const support = new Set([...(F.attackers || []).map(b => b?.real), ...(F.echUp || [])]);
  for (const g of support) {
    if (!g?.count || g.routed || g.order === 'flee') continue;
    toCourt(rt, g, { id: 'echizen_chase', pos: ctx.back || { x: ctx.at.x, z: ctx.at.z - 10 } });
    g.stay = false;
  }
}

// 11/18 クラウド（木ノ芽の持ち主・act bot 688秒）：崩れた一揆勢は味方を見ると攻めに出て本人のそばへ寄るのに、着いた・押さえたの判定は
//   百二十m 先の元の踏みとどまる所との距離だけで見ていた。本人は寄って来た十人と百四十秒打ち合っても段が進まなかった。
//   その一団の戦える兵が本人の二十六歩内にいれば、追いついた事にする
const closeTo = (rt, g, p) => (g?.units || []).some(u => fighter(u) && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 26 &&
  !rt.army.wallBetween(p, -1, u.pos, false));

export function pin(rt) { const P = rt.flags.echFuchu; return P && P.s === 0 ? P.pos : null; }

export function tick(rt) {
  const F = rt.flags, P = F.echFuchu;
  if (!P || P.s > 1) return;
  const p = rt.player.u.pos, g = P.g;
  if (P.s === 0) {
    F.echExitAt = P.pos;   // 金の▼と bot の行き先（本体の echExitAt）
    // 先に追いついた味方にも応戦する。本人が遠い間は下知を達成にしない。
    if (g.order === 'hold' && rt.army.units.some(u =>
        u.team === rt.player.u.team && pursuer(u) &&
        Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 26 &&
        !rt.army.wallBetween(u.pos, -1, P.pos, false))) {
      g.order = 'attack'; g.stay = false; g.aggro = 40; g.seekRange = 40;
    }
    // 時間だけでは追撃先へ着いた事にしない。
    if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 26 &&
        !rt.army.wallBetween(p, -1, P.pos, false) || g.order === 'attack' && closeTo(rt, g, p)) {
      P.s = 1; P.at1 = rt.t; F.echExitAt = null;
      g.order = 'attack'; g.stay = false; g.aggro = 40; g.seekRange = 40;
      // 11/10 関所：本人が先に着くと十二人に一人で囲まれ、act の bot が倒れた（808秒）。柴田らの手も一緒に懸かる
      for (const ag of F.echUp || []) {
        if (!ag?.count || ag.routed || ag.order === 'flee' || ag.order === 'path' && ag.path?.[ag.pathIdx]) continue;
        ag.order = 'attack'; ag.stay = false; ag.seekRange = 60; ag.aggro = 60;
      }
      rt.say('一揆の門徒', '南無阿弥陀仏……ここで死ねば極楽じゃ！', 3.2);
    }
    return;
  }
  // 12/19 16時 クラウド 越前の持ち主（act bot 1524 の 416秒：印に着いて六秒・狙の『崩れた一揆勢』が六百十六m 先 高さ198）：
  //   踏みとどまる所からも本人からも百六十m 越えて離れた兵は、追えない者として残りに数えない（?k1219eff=0 で前）
  const farOut = u => !/[?&]k1219eff=0/.test(globalThis.location?.search || '') &&
    Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 160 && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 160;
  const left = g.units.filter(u => fighter(u) && !farOut(u)).length;
  const near = Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 26 &&
    !rt.army.wallBetween(p, -1, P.pos, false) || closeTo(rt, g, p);
  // 味方が先に討ち切った時も、本人を追撃先へ案内してから押さえる。
  F.echExitAt = near ? null : P.pos; F.echExitFoe = false;
  // 12/19 15時 クラウド 越前の持ち主（act bot --mobile 1510 の★★ 494秒：踏みとどまる所に着いたのに、一団は先に寄った味方へ打って出て離れ、
  //   本人の二十六歩内に一人もおらず、任務も台詞も六秒変わらなかった）：本人の近くにも踏みとどまる所にも一団の戦える兵がいない時は、印を一番近い残りの兵へ向け直す（?k1219efc=0 で前）
  if (!closeTo(rt, g, p) && !closeTo(rt, g, P.pos) && !/[?&]k1219efc=0/.test(globalThis.location?.search || '')) {
    let nf = null, nd = 1e9;
    for (const u of g.units) { if (!fighter(u)) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < nd) { nd = d; nf = u; } }
    // 12/23 03時 クラウド 越前の持ち主（act bot --mobile POSLOG 0304 の 428〜516秒：踏みとどまる所 (0,-411) に着いた時、一団は峠道の九十九折りの先 (-2,-261) へずれていて、
    //   印は折れ道の西 (-143,-369) へ本人を八十秒歩かせ、その間に一団は元の所へ戻り、本人は引き返した・二十五m 内の敵0 のまま）：
    //   本人が踏みとどまる所にいて、一団が六十m より遠ければ、九十m より遠い兵を霧と雨の見えない所の移しで踏みとどまる所の二十五m 先（同じ真っすぐな峠道）へ戻し、本人へ懸からせる（数と強さは同じ・?k1223efw=0 で前）
    if (nf && nd > 60 && Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < 26 && rt.t >= (P.warpAt ?? 0) && !/[?&]k1223efw=0/.test(globalThis.location?.search || '')) {
      P.warpAt = rt.t + 20;
      const W = rt.world; let i = 0;
      for (const u of g.units) {
        if (!fighter(u) || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 90) continue;
        const a = i * 2.39996, r = 1.8 * Math.sqrt(i + .5); i++;
        u.pos.x = P.pos.x + Math.cos(a) * r; u.pos.z = P.pos.z + 25 + Math.sin(a) * r * .6;
        if (W?.heightAt) u.pos.y = W.heightAt(u.pos.x, u.pos.z);
        if (u.vel) { u.vel.x = 0; u.vel.z = 0; } u.target = null; u.atk = null; u.path = null; u.aiT = Math.random(); u.warpedOnce = true;
      }
      if (i) {
        g.anchor.x = P.pos.x; g.anchor.z = P.pos.z; g.order = 'attack'; g.stay = false; g.aggro = 40; g.seekRange = 40; g.path = null; g.dest = null;
        nf = null; nd = 1e9;
        for (const u of g.units) { if (!fighter(u)) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < nd) { nd = d; nf = u; } }
      }
    }
    if (nf && nd < 160) { F.echExitAt = { x: nf.pos.x, z: nf.pos.z }; F.echExitFoe = true; }   // 兵を指す時の印（b_echizen.js echExitWay）
  }
  // 主力の四分の三を失い、追手が陣を押さえたら残兵は崩れる。
  // 全滅待ちで斜面や木の陰の一人を探し続けさせない。
  // 時間だけ・主人公が遠くにいる間には追撃を果たした事にしない。
  // 残兵が斜面や木の陰に散った時の六十秒の救済も、本人が追撃先を
  // 押さえている時だけ使う。離れた所や塀越しで待つだけでは達成にしない。
  // 無傷の一揆勢を眺めているだけでは崩さない。本人の命中か実際の損耗を
  // 確認してから、追撃先を押さえ続けた時間を数える。離れた間は数え直す。
  const engaged = P.foughtAt != null || left < P.n0;
  if (near && engaged) P.pressAt ??= rt.t;
  else P.pressAt = null;
  // 11/18 15:40 クラウド echizen 持ち主（長さ：追撃が56秒）：押さえ続けて三十秒で崩す（六十→三十）
  const long = P.pressAt != null && rt.t - P.pressAt > 30;
  if (!near || left > P.n0 * .25 && !long) return;
  // 12/26 11:20 UTC クラウド 越前の持ち主（K1497・act bot --mobile 1109 の 413〜428秒：この段が十五秒・本人の討一つで〔済〕＝味方が先に討ち減らした）：
  //   残りの兵がいる間は、本人がこの段で三人討つか押さえて四十秒たつまで崩さない。〔済〕も本人の討三つから（?k1226ech3=0 で前）
  const myK = (rt.stats?.kills ?? 0) - (P.k0 ?? 0);
  if (!EF_CH3_OFF && left > 0 && myK < 3 && rt.t - (P.at1 ?? rt.t) < 40) return;
  P.s = 2;
  // 12/24 04:00 UTC クラウド 越前の持ち主（act bot --mobile POSLOG 0337-2 の 706〜765秒：続きの段と逆寄せの間ずっと印が (4,-388) に残り、本人が新手の波の四十〜八十m 手前のその点に
  //   六十秒立ち討0・命 105→53）：上の「一番近い残りの兵へ向け直す」が本人の近くでも行き先（echExitAt）を書き、崩れた後に誰も消さず古い点が残っていた→崩れた時に消す（?k1224efx=0 で前）
  if (!/[?&]k1224efx=0/.test(globalThis.location?.search || '')) F.echExitAt = null;
  F.echExitFoe = false;
  g.noRout = false; g.morale = 0; g.routed = true; g.order = 'flee';
  g.focus = null; g.fleeDir = { x: 0, z: 1 };
  for (const u of g.units) if (u.alive) { u.fleeing = true; u.target = null; u.aiT = 0; }
  // 12/26 00:40 UTC クラウド 越前の持ち主（K1497・act bot --mobile 0026：この段が二十秒で味方に片付き、本人の討0 のまま〔済〕が出た）：
  //   本人がこの段で一人も討たずに済んだ時は〔済〕を出さず札を黙って外す（続きの段の timeoutNoMark と同じ・?k1226ech=0 で前）
  // 12/28 08:20 UTC クラウド 越前の持ち主（act bot --mobile 五本みな：『峠道を進み…〔済〕』が外れてから続きの段の最初の激突の一行が出るまで三秒、右上が空＝「任務なし」）：
  //   続きの段（P.ctx.done）がある時は、chase を時で外さず、続きの段の一行（dp）が出た時に外す（右上の一行を切らさない・三十秒で今まで通り外す・?k1228ecg=0 で前）
  const ECG = !!P.ctx.done && !/[?&]k1228ecg=0\b/.test(globalThis.location?.search || '');
  const handOff = () => {
    const t0 = rt.t;
    const poll = () => {
      if (rt.over) return;
      const c = rt.objectives.find((o) => o.id === 'chase');
      if (!c) return;
      if (rt.objectives.some((o) => o.id === 'dp') || rt.t - t0 > 30) { rt.objRemove('chase'); return; }
      rt.after(0.25, poll);
    };
    poll();
  };
  if (!/[?&]k1226ech=0/.test(globalThis.location?.search || '') && myK < (EF_CH3_OFF ? 1 : 3)) { if (ECG) handOff(); else rt.objRemove('chase'); }
  else {
    rt.objDone('chase');
    // 12/26 08:35 UTC クラウド 越前の持ち主（act bot --mobile 0830：『峠道を進み、残る一揆勢を討て〔済〕』が 480秒から終わりの 828秒まで右上の一行目に残った）：
    //   済の印を六秒見せたら札を黙って外す（b_echizen.js の四城・殿の札と同じ・?k1226eom=0 で前）
    if (ECG) rt.after(6, handOff);
    else if (!/[?&]k1226eom=0\b/.test(globalThis.location?.search || '')) rt.after(6, () => { if (rt.objectives.find((o) => o.id === 'chase')?.state === 'done') rt.objRemove('chase'); });
  }
  // K674（11/26 クラウドか）：峠道の殿の後に続きの段（oda_more2.js の echizen）を挟む。段が尽きてから余韻と勝ち
  if (P.ctx.done) P.ctx.done(rt); else yoin(rt);
}

// 戦後の余韻：燃える砦と府中の方の火、遅れて勝鬨。最後に本体の勝ちへ（結果までの待ちは LEN 秒）
export function yoin(rt) {
  const F = rt.flags, P = F.echFuchu;
  try { rt.world.addSmokeColumn?.(P.pos.x + 40, P.pos.z - 260, { size: 3 }); } catch (e) { /* なし */ }
  rt.say('組頭', '一揆勢は府中へ退いた。峠は押さえたぞ', 3.4);
  for (const [t, v] of [[6, 0.9], [9.6, 1], [13.2, 1]]) {
    rt.after(t, () => {
      if (rt.over) return;
      try { rt.army.celebrate(rt.player.u.team); } catch (e) { /* なし */ }
      try { sfx('sig_eiei', v); } catch (e) { /* なし */ }
    });
  }
  P.ctx.win(rt);
}
