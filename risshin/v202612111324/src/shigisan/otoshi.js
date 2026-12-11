// ======================================================================
// 信貴山城の戦い　登りの段の出来事「尾根道の石落とし」（約3〜5分。b_shigisan.js の climb から入れる）
// 史実：信貴山城は尾根に曲輪を連ねた山城で、寄せ手は細い尾根道を登るしかなかった（城の縄張り）。石落としの細かな場所は遊びの補完。
// 遊び：伏兵を退けて登る途中、上の切岸から松永の足軽が石と丸太を落として来る。上の段の石落としの組を払うまで、大手の木戸の段（tower）へ進まない。
//   払うか約百秒で先へ。字は出さない：落ちる音・赤い印で分からせる。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';
import { siegeFighter } from '../siege_zones.js';

const K1211S = typeof location === 'undefined' || !/[?&]k1211s=0(&|$)/.test(location.search);
// 開戦の時に切岸の上へ立たせる（b_shigisan.js climb の頭から一度だけ）
export function placeOtoshi(rt, ctx) {
  if (!K1211S) return null;
  const { dress, MATSU, ROAD, CLIMB_END } = ctx;
  const a = ROAD[Math.max(0, CLIMB_END - 1)], b = ROAD[CLIMB_END];
  const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
  const ahead = Math.min(8, len * 0.4);
  const P = rt.player.u.pos, x = a[0] + dx / len * ahead, z = a[1] + dz / len * ahead;
  if (Math.hypot(P.x - x, P.z - z) < 40) return null;   // 途中から続けた時など、本人の間近には立てない（前の通り二十秒後）
  return enemyGroup(rt, { fixed: true, noAI: true, faction: 'matsunaga', name: '切岸の石落としの組', anchor: { x, z }, facing: Math.atan2(-dx, -dz), formation: 'column', colW: 2, width: 2, order: 'hold', guard: true, guardLeash: 6, aggro: 20, seekRange: 26, morale: 80, fleeDir: { x: 0, z: -1 } },
    dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }, { type: 'bow', n: 1 }], MATSU));
}
export function install(rt, ctx) {
  const F = rt.flags;
  const { dress, MATSU, ROAD, CLIMB_END } = ctx;
  const t0 = rt.t;
  let G = null, done = false, tick = 0;
  // kaito_play_1211 の15（目の前に敵が急に湧く）：描かずの通しで、登りの段の二十秒後に本人の二〜四m へ五人が湧いた（本人は麓の段でもう切岸の下にいる）。
  //   組は開戦の時から切岸の上に立たせ（placeOtoshi・遠くから見える）、ここは石の音と札だけ。?k1211s=0 で前
  if (F.otoshiG && rt.army.groups.includes(F.otoshiG)) G = F.otoshiG;
  rt.after(20, () => {
    if (done || F.ending || rt.over || !rt.player.u.alive) return;
    // 開戦から立っていた組が、札の前に討たれ尽くしていれば、札も印も出さずに済ませる
    if (G && !G.units.some(siegeFighter)) { done = true; F.otoshiDone = true; return; }
    const a = ROAD[Math.max(0, CLIMB_END - 1)], b = ROAD[CLIMB_END];
    const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz) || 1;
    const ahead = Math.min(8, len * 0.4);
    // 折り返しの横へ広がる五人横隊は切岸に詰まる。道の上で麓を向く二列にする。
    // 隊の自動判断で向きや持ち場を変えず、各兵の迎撃と射撃は続ける。
    if (!G) G = enemyGroup(rt, { fixed: true, noAI: true, faction: 'matsunaga', name: '切岸の石落としの組', anchor: { x: a[0] + dx / len * ahead, z: a[1] + dz / len * ahead }, facing: Math.atan2(-dx, -dz), formation: 'column', colW: 2, width: 2, order: 'hold', guard: true, guardLeash: 6, aggro: 20, seekRange: 26, morale: 80, fleeDir: { x: 0, z: -1 } },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }, { type: 'bow', n: 1 }], MATSU));
    sfx('crash', 0.9); rt.after(1.4, () => { if (!F.ending && !rt.over && rt.player.u.alive) sfx('crash', 0.7); });
    rt.say('足軽', '上から石じゃ！　丸太も落として来よる！', 3.5);
    rt.after(4, () => { if (!F.ending && !rt.over && rt.player.u.alive) rt.say('組頭', '上の切岸の石落としを払え！　あれを黙らせねば木戸へ寄れぬ！', 4); });
    rt.obj('otoshi', '尾根道の上の、石落としの組を払え', 'order');
    rt.marker('otoshiG', () => (G.units.some(siegeFighter) ? G.center() : null), '石落としの組', { red: true, group: G });
  });
  return {
    update(dt) {
      if (done || F.otoshiDone || F.ending || rt.over || !rt.player.u.alive) return;   // F.otoshiDone：途中から続けた時は済んだ物（b_shigisan.js tower）
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      const el = rt.t - t0;
      if (!G || el < 20) return;
      let n = 0;
      for (const u of G.units) if (siegeFighter(u)) n++;
      rt.objProgress('otoshi', n ? `石落としの組 ${n}人` : '');
      // 11/29 クラウド 信貴山の持ち主（K582 一戦の長さ）：act bot 0137 で伏兵を払い本人も先手も門前に揃ってから、この組の六十五秒の床と百二十秒の刻を
      //   五十四秒待って木戸の段へ進めなかった（尾根道の段 45→146秒・一戦で一番長い）。払えばすぐ（三十秒の床）、本人が門前（二十歩内）に十五秒立てば、組は切岸の上へ退いて先へ
      const gg = F.gateGather, P = rt.player.u.pos;
      // 12/05 16:5x クラウド 信貴山の持ち主（K582 一戦4〜7分）：act bot 携帯 1634 の3本とも尾根道の段が六十秒の刻いっぱい（本人は門前の二十二〜二十三歩で木戸の弓と斬り合い、二十歩の内に十五秒続けて立たず）
      //   → 門前の広さを二十六歩に（木戸の弓の届く辺りまで。四十秒の床と十五秒はそのまま）
      F._otoGateT = gg && Math.hypot(P.x - gg.x, P.z - gg.z) < 26 ? (F._otoGateT || 0) + 0.5 : 0;
      // 12/05 クラウド 信貴山の持ち主（K582 一戦の長さ）：act bot 0424 で本人が門前の三十〜四十歩で小勢と石落としの組を追い続け、尾根道の段が百二十秒の刻まで続いた（41→161秒・743秒の戦で一番長い段）。刻を八十秒に
      // 12/05 12:4x クラウド 信貴山の持ち主（K582 一戦4〜7分）：act bot 携帯 1233-2 で尾根道の段が八十秒の刻いっぱい（50→130秒・ほかの二本は30〜39秒）。刻を六十秒に
      if ((!n && el > 30) || el > 60 || (F._otoGateT >= 15 && el > 40)) {
        done = true; F.otoshiDone = true;
        rt.unmark('otoshiG');
        if (!n) { rt.objDone('otoshi'); rt.award((t) => t.side.push('尾根道の上の石落としの組を払った'), '石落としの組を払った'); }
        else { rt.objRemove('otoshi'); for (const u of G.units) if (u.alive) { u.fleeing = true; u.moraleFleeDir = { x: 0, z: -1 }; } }
      }
    },
  };
}
