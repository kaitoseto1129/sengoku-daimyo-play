// ======================================================================
// 森部 8〜10分：左の畦の斎藤の弓・鉄砲衆（遠い兵の集まり・味方の隊と合流）
//   槍の押し合いが続く間に、斎藤勢は左（西）の畦に弓と鉄砲を集め、前備の列の横を射すくめる。
//   森可成の隊が横から寄るのに合わせて、組を連れて左の畦へ回り、弓・鉄砲衆を討つ。済んだら本体の反撃（両将の旗本へ）。
//   射手が実際に討たれるか退くまで、時間だけで果たした事にしない。
// ======================================================================
import { sfx } from '../audio.js';
const K1211M = !/[?&]k1211m=0(&|$)/.test(globalThis.location?.search || '');   // 12/11 kaito 17「自分は何もしていないのに勝手に済む」：本人が来るまで味方だけで討たせない（?k1211m=0 で前）

const ready = (u) => !!u && u.alive && u.hp > 0 && !u.dying && !u.downed && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.noTarget;
// 転倒・一時の標的除外では済みにしない。深手で退避が確定するか、実際に討たれる・退くまで残す。
const live = (g) => g && g.units.some((u) => u?.alive && u.hp > 0 && !u.dying && !u.gone && !u.fleeing && !(u.woundOut && u.invuln));

export function prepare(rt, C) {
  const v = rt.flags.m15;
  if (v.yumiGs) return;
  // 西の畦の射手も開戦時に置き、下知で射撃を始める。
  const at = [{ x: -40, z: 2 }, { x: -50, z: -6 }];
  v.yumiGs = at.map((q, i) => {
    const g = C.enemyGroup(rt, { faction: 'saito', name: '斎藤の弓・鉄砲衆', fixed: true, anchor: q, facing: 0.5, fleeDir: { x: -0.4, z: -1 }, aggro: 4, speed: 2,
      noRout: true, formation: 'line' }, i ? [{ type: 'gun', n: 4 }, { type: 'ashigaru', n: 2 }] : [{ type: 'samurai', n: 1 }, { type: 'bow', n: 5 }]);
    g.fire = false; g.order = 'hold'; g.noAI = true;
    if (K1211M) { g.defMultNpc = 2.5; for (const u of g.units) u.keepReal = true; }   // 12/11：m15 の中の組は筋書きの組に数えられず（depth_reserve.js scriptedGroups）、開戦の時に遠い兵として外されていた（弓衆の段が来ても相手が0人）   // 本人の相手：味方の刃には固く（本人の刃はそのまま）
    return g;
  });
}

export function tick(rt) {
  const F = rt.flags, v = F.m15, C = v.C;
  if (v.yumiDone || rt.over || F.ending) return;
  if (!v.yumiT) {
    if (F.stage !== 'hold' || rt.t - (F.holdStart ?? rt.t) < 30) return;
    v.yumiT = rt.t; v.ph = 'yumi';
    prepare(rt, C);
    for (const g of v.yumiGs) { g.noAI = false; g.fire = true; g.order = 'hold'; }
    rt.marker('yumi', () => (v.yumiGs.find(live)?.center() || null), '左の畦の弓・鉄砲衆', { red: true });
    sfx('taiko', 0.7);
    rt.say('足軽', '左の畦に斎藤の弓と鉄砲が集まったぞ！　横から射すくめられる！', 3.4);
    rt.after(3.6, () => {
      // 射手が討たれた後や退却した後は、古い攻め先を告げない。
      if (!rt.over && !F.ending && !v.yumiDone && v.ph === 'yumi' && v.yumiGs.some(live))
        rt.say('森可成', '三左衛門の隊が横へ回る！　源八の組も西の畦へ続け、射手を討て！', 3.6);
    });
    // 11/21 クラウド k365-03：森隊が崩れていれば、左の前備（F.B）が代わりに本人と西の畦へ寄る（本人一人で畦へ出さない）
    const Y = F.Y && F.Y.units.some(ready) ? F.Y : F.B; v.yumiAlly = Y;
    // 12/11 kaito 17：森隊が先に射手へかかり、本人が西の畦へ行かないうちに任務が済んでいた（描かずの act：本人は東の端にいたまま済）。
    //   森隊は畦の手前で構え、本人が射手の二十八m 内へ来たら一緒にかかる
    if (Y && Y.units.some(ready)) { Y.order = 'move'; Y.dest = K1211M ? { x: -24, z: 22 } : { x: -36, z: 12 }; Y.speed = 2.6; Y.onArrive = (q) => { if (K1211M && !v.yumiNear) { q.order = 'hold'; q.anchor = { x: -24, z: 22 }; q.seekRange = 8; } else { q.order = 'attack'; q.seekRange = 30; } }; }
    return;
  }
  const t = rt.t - v.yumiT;
  if (K1211M && !v.yumiNear) {
    const P = rt.player.u.pos;
    if (v.yumiGs.some((g) => g.units.some((u) => ready(u) && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 28))) {
      v.yumiNear = true;
      const Y = v.yumiAlly;
      if (Y && Y.units.some(ready)) { Y.order = 'attack'; Y.seekRange = 30; Y.dest = null; Y.onArrive = null; }
    }
  }
  // 本人が来ないまま味方が射手を討ち切った時は、六十秒で次へ（押し合いの最中に本人を百秒余り待たせない）
  // 射手が二人まで減れば崩れたとする（残る一人が東の端まで逃げ回り、本人が五百秒追い続けた・描かずの act）
  const left = K1211M ? v.yumiGs.reduce((n, g) => n + g.units.filter((u) => u?.alive && u.hp > 0 && !u.dying && !u.gone && !u.fleeing).length, 0) : 0;
  if ((!v.yumiGs.some(live) || K1211M && left <= 2 && v.yumiNear) && t > 20 && (!K1211M || v.yumiNear || t > 60)) {
    v.yumiDone = true; v.ph = null;
    rt.unmark('yumi');
    // 射手が皆退いた時は live が偽なので、同じ判定で後始末を飛ばさない。
    for (const g of v.yumiGs) {
      // 接近中の行き先と到着時の攻撃命令を残すと、退却しても古い畦へ戻って攻め直す。
      g.fire = false; g.noRout = false; g.order = 'retreat'; g.morale = 0;
      g.dest = null; g.onArrive = null;
      g.fleeSet = true; g.fleeDir = { x: -0.4, z: -1 };
    }
    rt.say('組頭 源八（げんぱち）', '射手を退けたぞ！　列へ戻れ、反撃の太鼓を待て！', 3.2);
    if (t <= 100) rt.award((tr) => tr.side.push('左の畦で斎藤の弓・鉄砲衆を討ち破った'), '左の畦で斎藤の弓・鉄砲衆を討ち破った');
  }
}
export function target(rt) {
  const v = rt.flags.m15, P = rt.player.u.pos;
  let best = null, bd = Infinity;
  for (const g of v.yumiGs || []) for (const u of g.units) { if (!ready(u)) continue; const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2; if (d < bd) { bd = d; best = u; } }
  return best;
}
