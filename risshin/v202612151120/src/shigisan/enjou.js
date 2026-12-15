// ======================================================================
// 信貴山城の戦い　本丸の段の終わり「本丸に火が回る」（約11〜13分。shigisan/kousan.js の後、b_shigisan.js の win の前に入れる）
// 史実：城内から火が上がり（多聞院日記の猛火・和州諸将軍伝の内通）、久秀は天主に籠もって自ら火をかけた（信長公記巻十）。
// 遊び：打って出た組を払うと、本丸の館に火が回り、松永の兵が火から逃げ出して来る。本丸の南口の外で味方と口を固め、
//   火の勢いが天主へ移るのを見届ける（約一分）。済んだら落城の締め（win）へ。字は出さない：火・逃げ出る兵・印で分からせる。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';
import { siegeFighter } from '../siege_zones.js';
import { awaySpot } from './sight1211.js';

export function install(rt, ctx) {
  const F = rt.flags;
  const { dress, MATSU, TOP, postReached, betrayal } = ctx;
  const t0 = rt.t, W = rt.world;
  const POST = { x: TOP.x, z: TOP.z + TOP.r + 7 };
  let done = false, tick = 0, R = null, held = 0, arrived = false;
  const stopped = () => done || F.ending || rt.over || !rt.player.u.alive;
  F.enjouFires = [[TOP.x + 8, TOP.z + 4, 1.8], [TOP.x - 9, TOP.z + 2, 1.5]].map(([x, z, size]) => W.addFire?.(x, z, { size, h: 1.2, blackSmoke: true }));
  sfx('wood', 0.8);
  rt.say('足軽', '本丸の館に火が回ったぞ！　煙で前が見えぬ！', 3.5);
  rt.obj('main', '火の回った本丸の南口の外で、味方と口を固めよ', 'main');
  rt.objProgress('main', '');
  rt.marker('enjou', POST, '本丸の南口の外', { h: 3, guideAlways: true, guidePriority: 450 });
  rt.after(10, () => { if (!stopped() && !F.betrayed) betrayal(); });
  rt.after(18, () => {
    if (stopped()) return;
    // 12/11 kaito_play_1211 の15：本人の十〜十二m に四人が湧いた→本丸の内の奥（本人から二十七m より先・見えない所）から煙を抜けて走り出る
    const rq = awaySpot(rt, { x: TOP.x + 4, z: TOP.z + TOP.r - 4 });
    R = enemyGroup(rt, { faction: 'matsunaga', name: '火から逃げ出た松永の兵', anchor: { x: rq.x, z: rq.z }, facing: 0, width: 4, order: 'attack', focus: rt.player.u, aggro: 20, seekRange: rq.x === TOP.x + 4 ? 22 : 45, morale: 40, fleeDir: { x: 0.6, z: 1 } },
      dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }], MATSU));
    rt.say('組頭', '火の中から逃げ出て来た！　死に物狂いじゃ、気を付けよ！', 3.5);
    rt.marker('enjouR', () => (R.units.some(siegeFighter) ? R.center() : null), '逃げ出た松永の兵', { red: true, group: R });
  });
  // 11/29 03:45 UTC クラウド 信貴山の持ち主（K582 4〜7分）：見届けを三十五秒→二十六秒に詰めたので、天主へ火が移る声も三十秒→二十秒目に（声は残す）
  rt.after(20, () => { if (!stopped()) rt.say('筒井順慶', '久秀は天主に籠もったか……。火が天主へ移るぞ', 4); });
  return {
    update(dt) {
      if (stopped()) return;
      // 本丸を取り返された間や守兵が戻った間は、南口の近くでも守り切った時間に含めない。
      // 落城と同じ持ち場・制圧の判定を使い、離れた時は二十秒を数え直す。
      const atPost = postReached();
      const p = rt.player.u.pos;
      if (!arrived && !rt.player.u.naka && Math.abs(p.y - W.heightAt(p.x, p.z)) < 2.5 &&
          Math.hypot(p.x - POST.x, p.z - POST.z) <= 6) {
        arrived = true;
        sfx('horagai', 0.6);
        rt.say('組頭', '南口に着いた！　火から出る敵をここで食い止めよ！', 3.5);
      }
      // 11/29 03:55 UTC クラウド 信貴山の持ち主（K582）：act bot 携帯 0340 で本人が口の印の十歩先で斬り合い、六歩の輪を出るたびに守る秒が0に戻って
      //   見届けが53秒に延びた（543→596秒）。b_shigisan の口の二十秒（shuT）と同じく、外にいる間は倍の速さで減らすだけにする
      // 12/05 07:45 UTC クラウド 信貴山の持ち主（K582 一戦の長さ）：act bot 携帯 0727-2 で逃げ出た兵を口の外で追う間に守った秒が減り、見届けが64秒（567→631秒・他の回は30秒）。
      //   外にいる間は減らさず止めるだけにする（火から逃げ出た兵を討つのも口を固める内。戻れば続きから数える）
      held = atPost ? held + dt : held;
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      const el = rt.t - t0;
      // 一分の炎上と二十秒の守りを待つ理由を、既存の任務欄へ反映する。
      // 本体の道案内でこの進み具合を上書きしない。
      rt.objProgress('main', atPost
        ? `本丸の南口を守れ（あと${Math.max(0, Math.ceil(Math.max(26 - el, 15 - held)))}秒）`
        : '本丸の南口の敵を退け、南口の外の印で口を固めよ');
      // 11/17 一時間の持ち主：戦が7分を超えた。炎上を見届ける間を六十秒→四十五秒、口を守る間を二十秒→十五秒に（声の30秒の札は残る）。
      // 11/21 クラウド 信貴山の持ち主（K582 携帯の見なし・せっかち 15:25 の二回）：南口に着いてから締めまで四十五秒余りかかり、二回とも本丸の口を守り切る三〜七秒前に十分で切り上げ。
      //   見届けを四十五秒→三十五秒に（天主へ火が移る声の30秒は残る）
      // 11/29 03:45 UTC クラウド 信貴山の持ち主（K582）：act bot 携帯 0327 の2本（642・658秒）で、南口を二十秒守り切った後も見届けの残りを十五秒余り待って
      //   続きの段へ入っていた（506→544秒・489→527秒）。見届けを三十五秒→二十六秒に（口を守る十五秒・寝返りの十秒・逃げ出る兵の十八秒は同じ）
      if (el > 26 && held >= 15) {
        done = true; F.enjouDone = true;
        // 11/10 関所の3：口を固めた後も落城の締めまで十五秒余りある。持ち場の印は消さずに残す（ピンが切れていた）。
        rt.unmark('enjouR');
        if (R) for (const u of R.units) if (u.alive) { u.fleeing = true; u.moraleFleeDir = { x: 0.6, z: 1 }; }
      }
    },
  };
}
