// 太田城 ② 3〜6分「築堤の護衛」：城から雑賀衆が何度も打って出て人夫を狙う。人夫を守り切れば堤が積み上がる。
import { P, SAIKA, HASHIBA, porters, setMound, sortie, sortieAt } from './scene.js';
import { troops, reports, move, living, broken, near } from '../toyo15/kit.js';
import hoi, { workTick, crewsOff, gozume } from './s1_hoi.js';

const OTA4_OFF = typeof location !== 'undefined' && /[?&]ota4=0\b/.test(location.search || '');
export default {
  goal: '出水の堤で、打って出る雑賀衆から人夫を守れ',
  pin: { ...P.work, label: '出水の堤' },
  enter(rt, F) {
    // 途中からの再開では前段の leave が呼ばれないため、様子見の兵を残さない。
    hoi.leave(rt, F);
    // 途中から再開した場合も、人夫の往復と築堤の進みを初期化する。
    F.workT = Number.isFinite(F.workT) ? F.workT : 0;
    F.otaCarry = F.otaCarry || 0; F.dug = Number.isFinite(F.dug) ? F.dug : 0;
    F.workGuard = 0; F.workQuietAt = 0; F.waves = []; F.workerReliefs = 0; F.workerReliefAt = 0; F.workWithdrawn = false;
    move(F.friends, { x: P.work.x - 6, z: P.work.z - 4 }, true);   // 盛り土（城の側へ寄せた）の上に立たせない
    // 11/18 クラウド k365-cloud-07（cloud-27 の照らし 200秒 ✕「堤に兵数人」）：護衛は二百秒で半分に減り、堤の上が数人に見えた。
    //   築堤の場と出水の堰の間（堤の外の田）へ、後詰の槍組を厚い塊と幟の林で据える。持ち場で待つだけ（斬り合いには出ず、狙われない）
    gozume(rt, F);   // 11/19：①の初めから立てる（s1_hoi.js）。途中からの再開でも立つ
    rt.say('羽柴秀長', '堤ができれば城は終わりじゃ。雑賀もそれを分かっておる。人夫を一人も討たせるな', 4);
    // 再開前の予約や退却後の予約から、同じ波が増えないようにする。
    // 12/12 13:50 UTC クラウド紀州（K780「任務は本人がやらないと進まない」）：act bot --mobile 1345 の2戦目で段2 の本人の討0（打って出た雑賀衆を護衛と築堤の備が先に討ち切り、本人は立つだけで百七十秒の刻限で次へ）。
    //   打って出た雑賀衆は味方の刃では浅手だけ（s3 の舟の衆と同じ 0.35・数と強さと本人の刃は同じ）。?k1212w=0 で前
    const K1212W = !/[?&]k1212w=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '');
    const waves = F.waves;
    const wave = (name, from, list) => () => { if (F.step !== 2 || F.waves !== waves || F.workWithdrawn || waves.some((w) => w.name === name)) return; const g = troops(rt, false, name, sortieAt(from, rt), list, SAIKA, { free: true, aggro: 18 }); move(g, P.work, true); sortie(g, rt, near(rt, P.work, 40)); if (K1212W) for (const u of g.units) if (u.takeNonPlayer == null) u.takeNonPlayer = 0.35; waves.push(g); };
    reports(rt, [
      // 11/21 クラウド k365-cloud-07（司令塔の判断・K467「十人ほどしか来ない」：始めの四分 本人の三十歩内 最多 11〜13）：城の内の雑賀衆が一度に二十〜三十人で堤へ打って出る。波の間も詰める（50→38秒・90→66秒）
      // 12/05 07:35 UTC クラウド 紀州の持ち主（中学生 bot POSLOG：段2の始め 69〜102秒、本人は堤で速さ0・二十五歩内に敵0＝迷いの一つ）：一の波を12→3秒、二の波を38→30秒に早める
      [3, '組頭', '土橋を渡って来るぞ！　槍を揃えよ！', wave('土橋を渡る雑賀衆', { x: 0, z: -44 }, [{ type: 'ashigaru', n: 16 }, { type: 'samurai', n: 2 }, { type: 'gun', n: 4 }])],
      // 11/18 K306・K355（センゴク権兵衛2巻・第13話）：雇われた人夫が土俵の数で銭と米を受け、六日で堤を巡らせた。浜の道は荷担ぎの列
      [30, '人夫頭', '土俵一つで銭と米が出るぞ！　手を休めるな！'],
      [30, '組頭', '西の田の畦から回り込んで来る！', wave('畦を回る雑賀衆', { x: -56, z: -20 }, [{ type: 'ashigaru', n: 18 }, { type: 'samurai', n: 4 }])],
      [80, '使番', '東の堤では、蜂須賀の手が雑賀の打ち出しを追い返しました'],
      [68, '足軽', '浜の道は兵糧を担ぐ列が途切れぬ。十万の腹を満たす米か'],
      [106, '使番', '湯川の衆は熊野の山へ籠もりました。熊の皮を着た大将とか'],
      // 12/08 クラウド（K823 太田城）：15分に満たない（最長 621秒）ため、三の波の後に四の波「夜の渡し」を足し、段2の刻限を延ばす（?ota4=0 で前）
      [100, '組頭', '堰の向こうの舟から、また上がって来る！　堤を守れ！', () => { if (OTA4_OFF || F.step !== 2 || F.waves !== waves || F.workWithdrawn) return; F.s2Fourth(); }],
      [66, null, null, () => { if (F.step !== 2 || F.workWithdrawn || F.s2Early || F.waves !== waves) return; F.s2Early = true; rt.say('組頭', 'また来た！　人夫を後ろへ下げよ！', 4); F.s2Third(); }],
    ]);
    F.s2EmptyT = 0; F.s2ChkT = 0; F.s2Early = false; F.s2Done = false;
    F.s2Fourth = wave('堰を渡る雑賀衆', { x: 36, z: -42 }, [{ type: 'ashigaru', n: 16 }, { type: 'gun', n: 6 }, { type: 'samurai', n: 4 }]);
    F.s2Third = wave('雑賀の鉄砲衆', { x: 8, z: -46 }, [{ type: 'gun', n: 8 }, { type: 'ashigaru', n: 16 }, { type: 'samurai', n: 2 }]);
  },
  tick(rt, dt, t) {
    const F = rt.flags;
    // 交代は二組まで。残った人夫を資材置き場へ戻し、隊を増やし続けない。
    if (living(F.workers) < 3 && F.workerReliefs < 2 && t >= F.workerReliefAt) {
      move(F.workers, P.pile); F.workers.onArrive = (q) => { q.order = 'hold'; q.dest = null; };
      F.workers = porters(rt, '新しい人夫', P.pile, 8);
      F.workerReliefs++; F.workerReliefAt = t + 30;
      rt.say('人夫頭', '代わりの人夫が来ました。土を運べ！', 2.5);
    }
    if (near(rt, P.work, 26)) F.workGuard += dt;
    workTick(rt, dt);
    gozumeTick(rt, F, rt.t);
    // 持ち場への到着が遅れても、打ち出しの刻限は延ばさない。
    // 任務は護衛した五秒を待つので、離れたまま達成にはならない。
    if (t > (OTA4_OFF ? 165 : 215)) withdraw(F);
    // 12/05 16:05 UTC クラウド 紀州の持ち主（せっかち bot --mobile 131秒「68秒 任務札が変わらず敵もいない」）：段2 は百秒余り同じ札のまま、
    //   波と波の間に本人の三十m 内が空く。堤の近くで六秒空いたら、立つ波の一組を本人へ寄せ、無ければ三の波（鉄砲衆）を早出しする（数・強さは同じ）
    if ((F.s2ChkT -= dt) <= 0 && !F.workWithdrawn) {
      F.s2ChkT = 1;
      const me = rt.player.u, p = me.pos;
      if (me.alive && near(rt, P.work, 40) && !rt.army.nearestEnemy(me, 30)) F.s2EmptyT += 1; else F.s2EmptyT = 0;
      if (F.s2EmptyT >= 6 && t > 12) {
        F.s2EmptyT = 0;
        const g = F.waves.find((w) => !w.s2Pulled && w.order !== 'retreat' && !broken(w, 0.35));
        if (g) { g.s2Pulled = true; move(g, { x: (p.x + P.work.x) / 2, z: (p.z + P.work.z) / 2 }, true); g.onArrive = (q) => { q.onArrive = null; q.order = 'attack'; q.seekRange = Math.max(q.seekRange || 0, 35); }; }
        else if (!F.s2Early && t < 62 && F.s2Third) { F.s2Early = true; rt.say('組頭', 'また来た！　人夫を後ろへ下げよ！', 3); F.s2Third(); }
        // 12/20 03:35 UTC クラウド 紀州の一時間の持ち主（act bot --mobile 描かず 0300・0307：三つの波を段2 の七十秒ほどで討ち払った後、四の波（堰を渡る雑賀衆）は
        //   百十三秒に出て、着く前に二百十五秒の刻限で退き、本人の二十五m 内 敵0 が五十秒＝★「30秒なにも無い」）：三つの波が出て皆崩れ、堤で六秒空いたら、四の波を早出しする（数・強さは同じ）。?ota1220f=0 で前
        else if (!/[?&]ota1220f=0\b/.test(typeof location !== 'undefined' ? location.search || '' : '') && !OTA4_OFF && F.waves.length === 3 && F.s2Fourth) { rt.say('組頭', '堰の向こうの舟から、また上がって来る！　堤を守れ！', 3); F.s2Fourth(); }
        // 16:25：三つの波が出て皆寄せた後も三十m 内が六秒空けば、残りは散った者だけ＝打ち払った事にする（せっかち bot 128〜133秒「68〜73秒 札が変わらず」）
        else if (F.waves.length >= (OTA4_OFF ? 3 : 4) && t > (OTA4_OFF ? 80 : 115)) F.s2Done = true;
      }
    }
    const quiet = F.waves.length >= (OTA4_OFF ? 3 : 4) && (F.s2Done || F.waves.every((g) => broken(g, 0.35)));
    // 12/05 07:40 UTC クラウド 紀州の持ち主：波を早めた後、三つの波を討ち払うと百二十秒の刻限まで四十秒堤で立った（中学生 bot 172秒）。静まって六秒で次の段へ
    if (quiet && !F.workQuietAt) F.workQuietAt = t;
    else if (!quiet) F.workQuietAt = 0;
    // 12/05 17:30 UTC クラウド 紀州の持ち主（せっかち bot --mobile 135秒 ★★「69秒、任務札が変わらず敵もいない」3回＝段2 の間、右上の一行が一度も変わらない）：
    //   段3 と同じく、右上の一行に打って出た衆の残り・堤の積み上がるまでを出す（一人・十秒ごとに変わる）
    if (rt.objProgress) {
      const left = F.waves.reduce((n, g) => n + (g.order === 'retreat' || broken(g, 0.35) ? 0 : living(g)), 0);
      const finishAt = quiet ? Math.max(F.workQuietAt + 6, OTA4_OFF ? 75 : 115) : (OTA4_OFF ? 165 : 215);
      rt.objProgress('main', left ? `打って出た雑賀衆 あと${left}人` : `堤が積み上がるまで あと${Math.max(0, Math.ceil((finishAt - t) / 10) * 10)}秒`);
    }
    return (t > (OTA4_OFF ? 120 : 170) || (quiet && t - F.workQuietAt > 6 && t > (OTA4_OFF ? 75 : 115))) && F.workGuard >= 5 && (quiet || t > (OTA4_OFF ? 165 : 215));
  },
  leave(rt, F) { withdraw(F); gozumeHome(F.otaGozume, F); crewsOff(F); F.dug = Math.max(Number.isFinite(F.dug) ? F.dug : 0, 0.9); setMound(F, F.dug); },
  foes: (rt) => rt.flags.waves,
  max: Infinity,
};
// 11/18 15:10 UTC クラウド 紀州の持ち主（act bot「堤の後詰 敵を前に20秒止まった」131〜151秒）：
//   畦を回る雑賀衆が二十m 先を通っても、後詰の槍組は田に棒立ちだった。寄せる敵が二十四m に入れば
//   その方へ槍を向けて六m 押し出し（槍衾を見せる）、十四m 内の敵とは槍を合わせる。三十二m より離れたら元の持ち場へ戻る（戻れば狙われないのも元のまま）
const GOZUME_HOME = { x: -40, z: -64 }, GOZUME_F = 0.55;
//   この段だけ（③④でも呼ぶと、後詰が堰の小舟を先に討ち取り本人の斬り合いが0になった＝act bot 討ち取り7）。退く敵・使者は数えない
function gozumeTick(rt, F, t) {
  const g = F.otaGozume;
  if (!g || t < (F.gozumeAt || 0)) return;
  F.gozumeAt = t + 1;
  let best = null, bd = 1e9;
  for (const w of rt.army.groups || []) if (w.team === 1 && !w.peaceful && w.order !== 'retreat') for (const u of w.units) {
    if (!u.alive || u.gone || u.fleeing) continue;
    const d = Math.hypot(u.pos.x - GOZUME_HOME.x, u.pos.z - GOZUME_HOME.z);
    if (d < bd) { bd = d; best = u; }
  }
  if (best && bd < 24 && !F.gozumeOut) {
    const dx = best.pos.x - GOZUME_HOME.x, dz = best.pos.z - GOZUME_HOME.z, k = 6 / Math.max(bd, 1);
    // 帰陣途中に再び敵が来た時、帰陣時の「着いたら待つ」を前進先で実行しない。
    g.onArrive = null;
    move(g, { x: GOZUME_HOME.x + dx * k, z: GOZUME_HOME.z + dz * k });
    g.facing = Math.atan2(dx, dz); g.formation = 'yari'; F.gozumeOut = true;
    // 押し出した後は十四m 内へ来た敵と槍を合わせる（立ち尽くさない）。この間は討たれもする
    g.aggro = 14; for (const u of g.units) { u.invuln = false; u.noTarget = false; }
    if (!F.gozumeSaid) { F.gozumeSaid = true; rt.say('組頭', '後詰、槍を揃えて前へ！', 2.5); }
  } else if (F.gozumeOut && (!best || bd > 32)) gozumeHome(g, F);
}
function gozumeHome(g, F) {
  if (!g || !F.gozumeOut) return;
  move(g, GOZUME_HOME); g.facing = GOZUME_F; g.formation = 'yari'; F.gozumeOut = false;
  g.onArrive = (q) => { q.order = 'hold'; q.dest = null; q.stay = true; };   // 11/19 06:35：持ち場へ戻った後も歩みの下知のまま六十秒（止まり）→着いたら構える
  g.aggro = 0; for (const u of g.units) { u.invuln = true; u.noTarget = true; }
}
function withdraw(F) {
  if (F.workWithdrawn) return;
  F.workWithdrawn = true;
  for (const g of F.waves || []) { g.noRout = false; g.morale = 0; g.focus = null; for (const u of g.units || []) { u.target = null; u.atk = null; } move(g, { x: P.gate.x, z: P.gate.z - 8 }); g.order = 'retreat'; }
}
