// ======================================================================
// 戸次川　④浅瀬の口の殿「島津の侍頭の名乗り」（b_t06_hetsugi.js の④の update から毎コマ）
// 12/12 クラウド 戸次川の持ち主（台帳 12/05 21:45「もっと強い奴と斬り合いたい」：act bot 596秒で討ち取り29・名のある将0）：
//   ④の段に入ってすぐ（北口に着く前から）、新納大膳の手の侍頭（実名は作らない・役目の名だけ）が足軽三人を連れて土手を下り、
//   本人の三十四 m で名乗って一騎打ちを挑む。手取川の上杉の物頭（tedorigawa/monogashira.js）と同じ型。
//   描かずの照らし（12/12）：北口に寄せる島津は日向勢（足軽だけ）で侍がいなかった→侍頭は支度で作り置き（def.reserve）、出る時は置き場から取る（重さ0）。
//   本人が深手（命が四割半を切る）なら挑まない。島津家編 s05（側の入れ替え）では出さない。
// ======================================================================
import { enemyGroup } from './side.js';
export const NAME = '新納の侍頭';
export const RESERVE = { team: 1, faction: 'shimazu', type: 'samurai', o: { name: NAME, keep: true } };
const LINE = (nm) => `長宗我部の殿か！　${nm}、この浅瀬で首を貰い受ける！`;

function walk(rt, u, dx, dz, d, stop, sp, dt) {
  if (d <= stop || !(dt > 0)) return;
  const k = Math.min(d - stop, sp * dt) / d;
  u.pos.x += dx * k; u.pos.z += dz * k;
  rt.army.collide?.(u, dt);
  u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
  u.heading = Math.atan2(dx, dz);
}

export function update(rt, dt = 0) {
  const F = rt.flags, S = F.s4, P = rt.player?.u, A = rt.army;
  if (!S || !P || rt.def?.sideFlip) return;
  const G = S.gashira || (S.gashira = {});
  if (G.done) return;
  const u = G.u;
  const stop = () => {
    G.done = true;
    if (u) { u.duelOpponent = false; const g = u.group; if (g && g.focus === P) g.focus = null; }
  };
  if (!u) {
    if (S.go || A.duel || !P.alive || P.hp < P.maxHp * 0.45 || F.ending || rt.over) return;
    // 北口の北（島津の来る側）三十五 m の土手から下りる
    const at = { x: P.pos.x + 4, z: P.pos.z - 35 };
    const g = enemyGroup(rt, { faction: 'shimazu', name: '新納大膳の手', anchor: at, facing: 0, width: 3, formation: 'line', noRout: true,
      morale: 100, dmgMult: 0.85, order: 'attack', aggro: 20, seekRange: 50, speed: 4.4 },
    [{ type: 'samurai', n: 1, o: { name: NAME, keep: true } }, { type: 'ashigaru', n: 3, o: { flagScale: 1 } }]);
    g.mon = 'shimazu'; F.foes?.push(g);
    const v = g.units.find((x) => x.name === NAME);
    if (!v) { G.done = true; return; }
    G.u = v; G.t0 = rt.t;
    // 並の侍の倍ほど（手取川の物頭と同じ）。この戦の名のある島津の命三倍（_shzBuff）は掛けない（描かずの照らし：四百五十で六十秒の勝負でも討てず、④が長引いた）
    v._shzBuff = true; v.hp = v.maxHp = Math.max(v.maxHp, 150);
    g.focus = P;
    if (g.anchor) { g.anchor.x = P.pos.x; g.anchor.z = P.pos.z; }
    rt.say('手勢の侍', '殿、名のある侍が寄せて来まする！', 2.4);
    return;
  }
  if (!u.alive || u.fleeing || u.woundOut || !u.group || u.group.routed || !P.alive || F.ending || rt.over) { stop(); return; }
  const g = u.group;
  const dx = P.pos.x - u.pos.x, dz = P.pos.z - u.pos.z, d = Math.hypot(dx, dz);
  if (G.on) {
    // 勝負が済めば（討つ・離れる）終わり。渡る下知の後に本人が離れた時・六十秒で付かない時は解く
    if (!A.duel || A.duel.foe !== u) { stop(); return; }
    if ((S.go && d > 24) || rt.t - G.on > 40) { A.duelEnd(false, ''); stop(); return; }
    g.focus = P; u.target = P;
    // 描かずの照らし（12/12）：侍頭は北口の三十二 m で味方の列に止まり、寄れなかった。勝負の間は侍頭だけ本人の六 m まで歩ませる（手取川の物頭と同じ）
    walk(rt, u, dx, dz, d, 6, 2.4, dt);
    return;
  }
  if (rt.t - G.t0 > 75 || (S.go && d > 40) || P.hp < P.maxHp * 0.45) { stop(); return; }
  g.focus = P;
  if (g.anchor) { g.anchor.x = P.pos.x; g.anchor.z = P.pos.z; }
  if (!u.target) u.target = P;
  // 描かずの照らし（12/12）：出る所は共通の湧きの決まりで本人の百十 m 先になり、北口に着いてから出すと隊の歩みでは四十秒で寄り切れなかった（125→72 m）。段の始めに出し、侍頭は先頭を切って駆ける。七十五秒で寄れなければやめる
  walk(rt, u, dx, dz, d, 30, 4.2, dt);
  // 三十四 m で名乗る（間合いは一騎打ちの見せ方と下の歩みが詰める）
  if (d < 34 && !A.duel && A.duelStart && Math.abs((u.pos.y || 0) - (P.pos.y || 0)) < 2.5) {
    G.on = rt.t;
    u.duelOpponent = true; g.noRout = true;
    rt.say(u.name, LINE(u.name), 3.2);
    A.duelStart(u);
  }
}
