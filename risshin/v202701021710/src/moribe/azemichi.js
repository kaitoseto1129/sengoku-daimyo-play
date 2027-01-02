// ======================================================================
// 森部 5〜7分：北岸の田の畦（足場の悪さ・小隊長の撃破）
//   斎藤の先手が畦から退くと、組は前備の槍の列へ向かってぬかるむ田を渡る。田の畦の稲の陰に、斎藤の物頭と足軽が伏せて待つ。
//   組と一緒に物頭を討てば、頭を失った伏兵は背を向けて逃げる。済んだら本体の「前備の槍の列で受け止めよ」へ。
//   柴田の前備も物頭へ向かい、実際に討たれてから次へ進む。
// ======================================================================
import { sfx } from '../audio.js';
const K1211M = !/[?&]k1211m=0(&|$)/.test(globalThis.location?.search || '');   // 12/11 kaito 17「自分は何もしていないのに勝手に済む」：本人が来るまで味方だけで討たせない（?k1211m=0 で前）
// 客11 の残り C（1/02・?k0102az=0 で前）：先手との斬り合いの間に、段の前の物頭を討つ者が居ると、段が始まった時には相手が無く、
//   本人が十六m 内へ寄った印（azeNear）も付かないので、『物頭を討て』の札だけが印も▼も無いまま百五十秒続いた
const K0102AZ = !/[?&]k0102az=0(&|$)/.test(globalThis.location?.search || '');

const ready = (u) => !!u && u.alive && u.hp > 0 && !u.dying && !u.downed && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.noTarget;

export function prepare(rt, C) {
  const F = rt.flags, v = F.m15;
  if (v.azeGs) return;
  // 北岸の畦に初めから伏せる。本人の移動先へ途中で兵を作らない。
  v.azeGs = [[34, 46, true], [49, 40, false]].map(([x, zz, head]) => {
    const g = C.enemyGroup(rt, { faction: 'saito', name: '斎藤の伏兵', fixed: true, anchor: { x, z: zz }, facing: 0, fleeDir: { x: -0.2, z: -1 }, aggro: 0, speed: 2.2,
      noRout: true, formation: 'line', ambush: true },
    head ? [{ type: 'samurai', n: 1, o: { name: '斎藤の物頭' } }, { type: 'ashigaru', n: 5 }] : [{ type: 'ashigaru', n: 5 }, { type: 'bow', n: 1 }]);
    g.order = 'hold'; g.noAI = true;
    return g;
  });
  v.azeBoss = v.azeGs[0].units.find((u) => u.name === '斎藤の物頭');
  // 本人のための伏兵：味方の刃には固く（本人の刃はそのまま・army_combat.js defMultNpc）
  if (K1211M) for (const g of v.azeGs) { g.defMultNpc = 3; for (const u of g.units) u.keepReal = true; }
  // 本人が寄るまでは、味方の刃・矢玉で物頭を削らない（共通の takeNonPlayer。本人の刃はそのまま）。寄った後は tick が外す
  if (K0102AZ && K1211M && v.azeBoss) v.azeBoss.takeNonPlayer = 0;
}

export function start(rt, def, C) {
  const F = rt.flags, v = F.m15;
  if (v.azeT) return;
  v.azeT = rt.t; v.ph = 'aze';
  prepare(rt, C);
  { const B = v.azeBoss; v.azeEarly = !!B && (!B.alive || B.hp <= 0 || !!B.dying); }   // 段の前にもう倒れている
  rt.marker('aze', () => (ready(v.azeBoss) ? v.azeBoss.pos : null), '田の畦の物頭', { red: true, group: v.azeGs[0] });
  rt.say('組頭 源八（げんぱち）', '先手は退いた。田を渡り、前備の列へ続け！', 3.6);
}

function wake(rt) {
  const F = rt.flags, v = F.m15;
  if (v.azeUp) return;
  v.azeUp = rt.t;
  for (const g of v.azeGs) { g.noAI = false; g.order = 'attack'; g.aggro = 14; g.seekRange = 24; }
  rt.army.playFar?.('eshout', v.azeGs[0].center(), 1.3);
  sfx('taiko', 0.6);
  rt.say('足軽', '斎藤の伏兵じゃ！　畦の陰におるぞ！', 2.6);
  rt.after(2.8, () => {
    // 予約の間に討たれた物頭へ、もう一度向かわせない。
    if (!rt.over && !F.ending && !v.azeDone && v.ph === 'aze' && ready(v.azeBoss))
      rt.say('組頭 源八（げんぱち）', '楡俣川北岸の畦で物頭を討て！', 3.2);
  });
}

export function tick(rt) {
  const F = rt.flags, v = F.m15;
  if (v.azeDone || rt.over || F.ending) return;
  const P = rt.player.u.pos, t = rt.t - v.azeT;
  // 12/11 kaito 17：時だけで伏兵を起こし、柴田の前備が物頭を討って本人の任務が済んでいた。本人が畦へ寄った時に起こす（来なければ印が待つ）
  if (!v.azeUp && (!K1211M && t > 25 || K1211M && t > 150 || v.azeGs.some((g) => g.units.some((u) => ready(u) && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 12)))) wake(rt);
  const B = v.azeBoss;
  if (ready(B) && Math.hypot(B.pos.x - P.x, B.pos.z - P.z) < 16) v.azeNear = true;
  if (K0102AZ && B?.takeNonPlayer === 0 && (v.azeNear || t > 150)) B.takeNonPlayer = null;
  // 時間だけで遠くの物頭を討たない。前備も実際に近づき、通常の槍で戦う。
  if (v.azeUp && ready(B)) {
    const g = F.A;
    if (g && g.units.some(ready)) {
      g.order = 'attack'; g.dest = B.pos; g.seekRange = 30;
      // 物頭は本人の相手。前備は物頭の周りの足軽へかかる（物頭へ皆で槍を向けて本人の前に討たない）
      if (!K1211M) for (const u of g.units) if (ready(u)) u.target = B;
    }
  }
  const fallen = B && (!B.alive || B.hp <= 0 || B.dying);
  // 物頭が深手で戦列を離れた時も次へ進む。一時の後退や隊の敗走印だけでは済みにしない。
  const defeated = fallen || B && (B.fleeing || B.gone || B.woundOut && B.invuln);
  // 物頭がもう居ない（段の前に本人が討った・討たれた・退いた）のに、印の無い『討て』を続けない。頭の一声（四秒）だけ待って済ませる
  // 本人が寄った・本人の刃が入っていた（heroDmg）・段の前に倒れていた、のどれか。味方だけで討った時は前のまま待つ
  const sumi = K0102AZ && fallen && (v.azeNear || v.azeEarly || B.heroDmg > 0);
  if ((v.azeUp || sumi) && defeated && t > (sumi ? 4 : 20) && (!K1211M || v.azeNear || sumi || t > 150)) {
    v.azeDone = true; v.ph = null;
    rt.unmark('aze');
    // 士気の崩れ判定を待たず、残る伏兵の攻め先と射撃を取り消す。
    // 畦の任務を済みにする下知と同時に、両組へ墨俣への退却を伝える。
    for (const g of v.azeGs) {
      g.noRout = false; g.morale = 0; g.leader = null;
      g.order = 'retreat'; g.dest = null; g.onArrive = null; g.fire = false;
      g.fleeSet = true; g.fleeDir = { x: -0.2, z: -1 };
    }
    rt.say('組頭 源八（げんぱち）', fallen ? '物頭を討った！　前備の列へ戻れ！' : '物頭が退いた！　前備の列へ戻れ！', 3.2);
    const merit = fallen ? '田の畦で斎藤の物頭を討った' : '田の畦で斎藤の物頭を退けた';
    if (t <= 90) rt.award((tr) => tr.side.push(merit), merit);
  }
}
export function target(rt) {
  const v = rt.flags.m15, P = rt.player.u.pos;
  if (ready(v.azeBoss)) return v.azeBoss;
  let best = null, bd = Infinity;
  for (const g of v.azeGs || []) for (const u of g.units) { if (!ready(u)) continue; const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2; if (d < bd) { bd = d; best = u; } }
  return best;
}
