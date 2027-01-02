// ======================================================================
// 桶狭間 3〜4分：雨の谷の途中（移動も出来事に）
//   『信長公記』：山際まで寄せた所で急な雨。石氷を投げ打つようで、楠の大木が東へ倒れた。
//   谷を下る途中、雷とともに道の脇の大木が倒れる音がし、雨に紛れて道の脇の藪にうずくまっていた今川の物見五人が飛び出す。
//   主人公が九m に寄るか、二十秒たつと立ち上がって斬りかかる。組の列は止まらず谷の出口へ歩く（本体の行軍）。
// ======================================================================
import { sfx } from '../audio.js';
import { SH, shPos } from './side.js';
import { hiddenSpot } from '../spawn_sight.js';   // K661：i10（今川の側）は元の本人の代わりの所で見る

const ready = (u) => !!u && u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget;

// 甲13（K1886・12/30）：藪の物見五人は、出る時に兵の上限で二人に削られ、画面の外（百二十m 先）へ生まれて四秒で片付けられていた。「藪に物見が潜んでおった！」と
//   「物見を退けた」が同じ秒に鳴り、誰もいない。雨宿りの鉄砲衆（zenei.js の KEEPZ）と同じく、開戦の時から藪に伏せて（狙われず・動かず）置き、削りと片付けから外す。
//   飛び出すのは二十秒でなく十秒（行軍の半ば）。?k1886oke=0 で前
export const K1886OKE = !(typeof location !== 'undefined' && /[?&]k1886oke=0(&|$)/.test(location.search));
const LIST = [{ type: 'ashigaru', n: 4 }, { type: 'samurai', n: 1 }];
export function preStand(rt, C) {
  const v = rt.flags.o15; if (!K1886OKE || !v || v.taniG || v.taniT) return;
  const g = v.taniPre = C.enemyGroup(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '今川の物見', anchor: C.fieldPoint(-30, -14), facing: C.FIELD_TURN + Math.PI * 0.4,
    formation: 'line', width: 3, morale: 60, aggro: 0, seekRange: 0, dmgMult: 0.4, fleeDir: C.fieldVector(0.5, -1), ambush: true, noAI: true, capKeep: 5, capKeepWait: true, noMemCut: true, noSleepFar: true }, LIST);
  g.order = 'hold'; for (const u of g.units) u.noTarget = true;
}

export function tick(rt) {
  const F = rt.flags, v = F.o15, C = v.C;
  if (v.taniDone || rt.over || F.ending) return;
  if (!v.taniT) {
    if (rt.phase !== 'march' || rt.t - (F.marchBegan ?? rt.t) < 6) return;
    v.taniT = rt.t;
    sfx('thunder', 1);
    rt.after(0.7, () => sfx('thunder', 0.9));
    rt.say('弥七', '雷じゃ！　大木が倒れたぞ！', 2.6);
    if (v.taniPre?.units.some((u) => u.alive && !u.gone)) { v.taniG = v.taniPre; return; }
    // 12/10 紙15（kaito_play_1211「目の前に敵が急に湧く」）JPjoy：waku_scan で谷の物見五人が画面の中に急に立った。見えている所なら画面の外に生んで藪へ歩かせる
    const at = C.fieldPoint(-30, -14), lim = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 20;
    const q = hiddenSpot(rt, at, (p) => Math.abs(p.x) < lim && Math.abs(p.z) < lim && rt.world?.walkable?.(p.x, p.z) !== false, true) || at;
    const g = v.taniG = C.enemyGroup(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '今川の物見', anchor: { ...q }, facing: C.FIELD_TURN + Math.PI * 0.4,
      formation: 'line', width: 3, morale: 60, aggro: 0, seekRange: 12, dmgMult: 0.4, fleeDir: C.fieldVector(0.5, -1), ambush: true }, [{ type: 'ashigaru', n: 4 }, { type: 'samurai', n: 1 }]);
    g.order = 'hold';
    if (q !== at) g.anchor = { ...at };   // 藪の持ち場へ歩く
    return;
  }
  const g = v.taniG, P = shPos(rt);
  if (!v.taniUp) {
    const pre = g === v.taniPre, near = g.units.some((u) => (pre ? u.alive && !u.gone : ready(u)) && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 9);
    if (near || rt.t - v.taniT > (pre ? 10 : 20)) {
      v.taniUp = rt.t;
      if (pre) { g.noAI = false; g.seekRange = 40; for (const u of g.units) { u.noTarget = false; u._crouch = false; } }
      g.order = 'attack'; g.aggro = 14; g.focus = !SH.flip && rt.player.u.alive && !rt.G.lord ? rt.player.u : null;
      rt.army.playFar?.('eshout', g.center(), 1.2);
      rt.say('組頭 源八', '藪に物見が潜んでおった！　討て、声を上げさせるな！', 3);
    }
  } else if (!g.units.some(ready) || rt.t - v.taniUp > 60) {
    v.taniDone = true;
    if (g.units.some(ready)) { g.order = 'retreat'; g.noRout = false; g.morale = 0; }
    // 物見との戦いが長引いても、雨待ちや総懸かりから古い谷下りへ戻さない。
    if (rt.t - v.taniUp <= 60) rt.say('組頭 源八', rt.phase === 'march' ?
      '物見を退けた。旗について谷を下れ！' : rt.phase === 'wait' || F.victory ?
      '物見を退けた。谷の出口の旗へ戻れ！' :
      '物見を退けた。組と桶狭間山の本陣へ攻め上れ！', 3);
    // K494 名場面（『信長公記』首巻）：義元は「天魔鬼神も忍ぶべからず。心地はよし」と悦び、緩々と謡をうたわせて陣を据えていた
    if (!SH.flip) rt.after(3.6, () => {
      if (!rt.over && !F.ending && !F.victory && (rt.phase === 'march' || rt.phase === 'wait')) rt.say('組頭 源八', '聞け……山の上から謡じゃ。義元め、勝った気で浮かれておる', 3.2);
    });
  }
}
