// ======================================================================
// 雑賀攻め・小雑賀川　渡河の中の段「孫一の手、高岸を下る」（約5〜8分。b_saika.js の cross から入れる。この戦の一番の場面）
// 史実：渡った堀の先手は、馬も上がれない高岸と鉄砲に阻まれ、武者数人を失って引いた（信長公記巻十）。
//   雑賀の鉄砲衆を率いたのは鈴木孫一ら（孫一本人は平井の居館の方。ここに来るのは孫一の手の者）。
// 遊び：西岸の坂の下に取り付くと、高岸の上の柵が一斉に火を噴き、孫一の手の鉄砲衆と槍が坂を下って先手を川へ押し落としに来る。
//   坂の下の足場を保って払う（対岸の確保）。払うか約二分半で退き太鼓（b_saika.js の retreat はこの段が済むまで待つ）。
// 字は出さない：八咫烏の旗・一斉の硝煙・坂を下る列で分からせる。
// ======================================================================
import { enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';
// 12/11 kaito 紙15「目の前に敵が急に湧く」（描かずの通し 141秒：足場の本人の十五〜二十四歩に孫一の手の十一人が一度に現れた）：
//   孫一の手は法尻の筋の三十八歩先（川上・川下）に立て、法尻を駆けて足場へ寄せる（出る所の縛り spawnPointOK の内・数と強さは同じ）。?k1211sk=0 で前
const K1211_SK_OFF = typeof location !== 'undefined' && /[?&]k1211sk=0(&|$)/.test(location.search);
// 12/19 クラウド 雑賀の持ち主（携帯 act bot 0316・0320・0416 の三回とも渡河の段の討ち0・「斬り合う相手が少なくて退屈」）：
//   描かずの通し（prototype/tools/_saika_magotrace.mjs）で、12/14 の端の群れの作り（spawn_hide.js）が孫一の手を布陣の陣 (-49,197) へ移し、
//   法尻から二百m を百秒かけて歩かせていた（九人中六人はその場で消え、三人だけが段の終わり近くに着く・槍の組は六人とも消えて0人）。
//   孫一の手は高岸の法尻の筋（出る所の縛り spawnPointOK・画面に見えない所は battle.js の guardSpawn が選ぶ）から駆け下りる組なので、端の群れへ移さない（g.popOk）。数と強さは同じ。?f19mago=0 で前
const F19_OFF = typeof location !== 'undefined' && /[?&]f19mago=0(&|$)/.test(location.search);
// 12/23 クラウド 雑賀の持ち主（携帯 act bot 0652 の★「斬り合う相手が少なくて退屈」・描かずの跡 _saika_crossfoe.mjs：本人が足場へ着いた144秒から
//   孫一の手が届く192秒まで四十八秒、本人の十五m 内の敵0。三十八歩を一秒〇・八m で歩いていた＝12/14 の隊列の待ち（marchPace の遅れ待ち 十二秒）で要が止まった）：
//   法尻を駆け下る組なので遅れた兵を待たず駆けて寄せる（g.paceFree・数と強さと道は同じ）。?k1223mp=0 で前
const K1223MP = !(typeof location !== 'undefined' && /[?&]k1223mp=0(&|$)/.test(location.search));
// 12/26 クラウド 雑賀の持ち主（K1497・描かずの跡 _saika_magotrace.mjs：渡河の段で孫一の手の鉄砲衆は 1/1（名の頭だけ）・槍は 2/2 しか出ていなかった。
//   K1270 の生きた兵の上限 150 が渡河の始めに埋まっていて、名の無い兵が削られた＝足場の本人の段の討ちが 0〜2 の訳）：筋書きの組なので書いた人数を出す（units.js の capKeep・小谷の大野木屋敷と同じ手）。
//   孫一の手の鉄砲衆 11・槍 6 は前からの数のまま。?k1226mk=0 で前
const K1226MK = !(typeof location !== 'undefined' && /[?&]k1226mk=0(&|$)/.test(location.search));

// 本筋の残兵判定とそろえ、倒れた者・後送された者・敗走した組を追わせない。
const ready = (u) => u.alive && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.group?.routed;

export function install(rt, ctx) {
  const F = rt.flags;
  const { dress, SAIKA, SHORE } = ctx;
  // 画面外へ出現位置をずらす時も法尻に収める。高岸の上へ移すと、
  // 歩ける所に出ても足場までの途中の急斜面で止まり、移動のままになる。
  const spawnPointOK = (x, z) => x >= SHORE.x - 2 && x <= SHORE.x + 1 && Math.abs(z - SHORE.z) < 100;
  let G = null, G2 = null, done = false, tick = 0, startT = 0, awayT = 0;
  const cnt = (g) => { let n = 0; if (g) for (const u of g.units) if (ready(u)) n++; return n; };
  const live = () => cnt(G) + cnt(G2);
  // 二の寄せ：川上の坂から槍の組が回り込む（一の寄せから約五十五秒。足場を保つ間を、時間でなく寄せで作る）
  const second = () => {
    G2 = enemyGroup(rt, { faction: 'saika', ...(K1226MK ? { capKeep: 6 } : {}), popOk: !F19_OFF, noAI: true, noHunt: true, noFrontline: true, spawnPointOK, name: '孫一の手の槍', anchor: { x: SHORE.x - 1, z: SHORE.z - (K1211_SK_OFF ? 16 : 38) }, facing: 0, formation: 'column', colW: 2, width: 2, order: 'hold', aggro: 26, seekRange: 30, morale: 90, fleeDir: { x: 0, z: -1 } },
      dress([{ type: 'samurai', n: 1, o: { hat: 'jingasa' } }, { type: 'ashigaru', n: 5 }], SAIKA));
    // 11/18 クラウド 雑賀の持ち主：孫一の手は雑賀の精兵。二人三人討たれただけで組ごと崩れて逃げ、本人の段の斬り合いが0になっていた→組では崩れず、八割を討たれた所で退く（下の update）。
    G2.noRout = true; G2.dmgMultPlayer = 0.6;
    if (!F19_OFF) G2.defMultNpc = 2.5;   // 12/19：法尻を駆ける間に堀の先手・杭抜き組の刃で尽きず、本人の足場まで届く（本人の刃・本人が受ける刃は同じ。設楽原の瀬の退き残りと同じ g.defMultNpc）   // 下の G と同じ（本人に当たる刃だけ六割）
    if (K1223MP) G2.paceFree = true;
    G2.fixed = false; G2.order = 'move'; G2.dest = { x: SHORE.x, z: SHORE.z - 2 }; G2.formation = 'column'; G2.colW = 2;
    G2.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.aggro = 30; };
    sfx('volley', 0.9);
    rt.army.play?.('eshout', { x: SHORE.x - 6, z: SHORE.z - 14 }, 1.4);
    rt.say('組頭', '川上の坂からも来るぞ！　川へ追い詰められるな！', 3.5);
    rt.marker('mago2', () => (cnt(G2) ? G2.center() : null), '孫一の手の槍', { red: true, group: G2 });
  };

  const start = () => {
    startT = rt.t;
    // 高岸の上の柵が一斉に撃つ
    sfx('volley', 1); rt.after(1.2, () => sfx('volley', 0.9)); rt.after(2.6, () => sfx('volley', 0.8));
    for (const g of F.gunPosts || []) for (const u of g.units) u.cd = Math.min(u.cd || 0, 0.2 + Math.random() * 0.8);
    // 高岸の急斜面（横位置−三十六）を下らせると足が止まる。法尻の狭い列から足場へ寄せる。
    G = enemyGroup(rt, { faction: 'saika', ...(K1226MK ? { capKeep: 11 } : {}), popOk: !F19_OFF, noAI: true, noHunt: true, noFrontline: true, spawnPointOK, name: '鈴木孫一の手の鉄砲衆', anchor: { x: SHORE.x - 1, z: SHORE.z + (K1211_SK_OFF ? 14 : 38) }, facing: Math.PI, formation: 'column', colW: 2, width: 2, order: 'hold', aggro: 26, seekRange: 30, morale: 90, fleeDir: { x: 0, z: 1 } },
      dress([{ type: 'samurai', n: 1, o: { hat: 'jingasa', name: '孫一の手の鉄砲頭' } }, { type: 'gun', n: 4 }, { type: 'samurai', n: 1, o: { hat: 'jingasa' } }, { type: 'ashigaru', n: 5 }], SAIKA));
    // 11/28 14:50 UTC クラウド 雑賀の持ち主（K582・携帯 act bot 1441 の★★：本人が足場 (-31,-5) に着いた213・216秒、坂を下った孫一の手の侍に背から42ずつ二太刀で倒れた。
    //   段の案内は「川へ向き直って構えよ」で、孫一の手は背の高岸から来る）：本人に当たる刃だけ六割に（兵の数・味方との斬り合いの強さは同じ・army_combat の dmgMultPlayer）
    G.noRout = true; G.dmgMultPlayer = 0.6;
    if (!F19_OFF) G.defMultNpc = 2.5;   // 12/19：上の G2 と同じ
    if (K1223MP) G.paceFree = true;
    G.fixed = false; G.order = 'move'; G.dest = { x: SHORE.x, z: SHORE.z + 2 }; G.formation = 'column'; G.colW = 2;
    G.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.aggro = 30; };
    F.magoG = G;
    rt.banner('孫一の手、高岸を下る', '八咫烏の旗が坂を下って来る');
    rt.army.play?.('eshout', { x: SHORE.x - 14, z: SHORE.z }, 1.6);
    rt.after(2, () => rt.say('孫一の手の鉄砲頭', '織田の者を川へ追い落とせ！　一人も上げるな！', 3.5));
    rt.after(6, () => rt.say('堀秀政', '坂の下の足場を守れ！　下りて来る敵を払え！', 4));
    rt.obj('mago', '坂の下の足場を保ち、下りて来る孫一の手を払え', 'order');
    // 後の槍の組には mago2 の印がある。先の組が尽きたら、その持ち場の印を残さない。
    rt.marker('mago', () => (cnt(G) ? G.center() : null), '孫一の手', { red: true, group: G });
    // 堀の先手も坂の下へ寄せて共に受ける
    if (F.hori && !F.hori.routed && F.hori.count) {
      // 本人が先に渡っても、後続の中央の口を通る道を直進で上書きしない。
      F.hori.fixed = false;
      if (F.hori.order !== 'path') { F.hori.order = 'move'; F.hori.dest = { x: SHORE.x + 2, z: SHORE.z + 3 }; }
      // 守る隊のまま attack にすると、守備も前進も選ばれず旗が止まる。
      // 開いた口を渡り切ってから、坂の下を持ち場にして寄せを受ける。
      F.hori.onArrive = (q) => { q.order = 'hold'; q.guard = true; q.aggro = 18; q.facing = -Math.PI / 2; q.formation = 'yari'; };
    }
  };

  return {
    update(dt) {
      if (done || F.ending || rt.over) return;
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      // 渡河前に寄せを終わらせず、本人が西岸へ着いてから迎え撃つ。
      if (!startT) { if (F.reached) start(); return; }
      // 12/05 クラウド 雑賀の持ち主（K582 一戦4〜7分・描かずの通し：せっかち bot は足場で一の寄せの射手と十八歩を隔てて四十秒あまり向き合い、
      //   二の寄せが五十五秒まで出ず渡河の段が七十六秒に延びた）：二の寄せを五十五→三十五秒に（数・強さ・道は同じ）
      if (!G2 && (rt.t - startT > 35 || cnt(G) <= Math.floor(G.units.length * .2))) second();
      // 射手や後尾一人の到着待ちで、足場に届いた槍まで移動のまま止めない。
      for (const g of [G, G2]) if (g && !g.routed && g.order === 'move' && g.dest && !g.retreatOnly && g.onArrive) {
        const c = g.center();
        const pq = rt.player.u.pos;
        if (Math.hypot(c.x - g.dest.x, c.z - g.dest.z) < 6 || (!F19_OFF && Math.hypot(c.x - pq.x, c.z - pq.z) < 14)) {
          const arrive = g.onArrive; g.onArrive = null; arrive(g);
        }
      }
      // 12/05 19:50 UTC クラウド 雑賀の持ち主（K582・中学生 bot の描かずの跡：本人が足場を離れて東岸の (3,11) まで戻り、
      //   孫一の手は坂の下で堀の先手とだけ斬り合い、本人の三十m 内の敵0のまま二十秒あまり段が進まなかった）：
      //   本人が足場から二十五m 外に十秒いたら、足場は保てなかったとして孫一の手は岸へ退き、退き太鼓へ（褒美は出さない）
      const pp = rt.player.u.pos, away = Math.hypot(pp.x - SHORE.x, pp.z - SHORE.z) > 25;
      awayT = away ? awayT + 0.5 : 0;
      const n = live(), held = rt.t - startT;
      if (awayT >= 10 && n) {
        done = true; F.magoDone = true;
        rt.unmark('mago'); rt.unmark('mago2'); rt.objRemove('mago');
        for (const g of [G, G2]) if (g) {
          g.focus = null; g.retreatOnly = true;
          g.order = 'move'; g.formation = 'column'; g.colW = 2;
          g.dest = { x: SHORE.x - 1, z: g.anchor.z > 0 ? SHORE.z + 28 : SHORE.z - 28 };
          g.onArrive = (q) => { q.order = 'hold'; };
        }
        F.bankWaitAt = rt.t - 16;
        return;
      }
      rt.objProgress('mago', `孫一の手 ${(G?.units.length || 0) + (G2?.units.length || 0)}人中 残り${n}人`);
      // 二組の八割を払えば残兵は退く。攻めが続く時の刻限は保つ。
      if ((G2 && n <= Math.floor((G.units.length + G2.units.length) * .2)) || held > 180) {
        done = true; F.magoDone = true;
        rt.unmark('mago'); rt.unmark('mago2');
        if (!n) {
          rt.objDone('mago');
          rt.award((t) => t.side.push('高岸を下った孫一の手を、坂の下で払った'), '孫一の手を坂の下で払った');
          rt.say('堀秀政', '払ったか。だが上の柵は抜けぬ……。この岸は高すぎる', 4);
        } else {
          rt.objRemove('mago');
          for (const g of [G, G2]) if (g) {
            g.focus = null; g.retreatOnly = true;
            g.order = 'move'; g.formation = 'column'; g.colW = 2;
            g.dest = { x: SHORE.x - 1, z: g.anchor.z > 0 ? SHORE.z + 28 : SHORE.z - 28 };
            g.onArrive = (q) => { q.order = 'hold'; };
          }
        }
        // 退き太鼓の合図を少し後に（b_saika.js の retreat）
        F.bankWaitAt = rt.t - 10;
      }
    },
  };
}
