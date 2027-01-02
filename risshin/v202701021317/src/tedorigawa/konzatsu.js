// ======================================================================
// 手取川の戦い　退き口の段「雨・増水・渡り口の混雑」（3〜6分。b_tedorigawa.js の retreat の後、rearguard の前に入れる）
// 史実：折からの雨で手取川は増水し、渡る織田勢は多くが溺れたと伝わる（謙信書状写「数多川へ追い籠め」）。
// 遊び：①濁流に足を取られた足軽が下流へ流される。水際へ走って引き上げる（着くと足軽が岸へ上がる）
//   ②渡り口に詰まった列へ、上杉の物見の騎馬が横から突っ込む。払う → 北岸の殿の段（rearguard）へ。
//   救助と騎馬は刻限で次の下知へ移るが、崩れた荷は本人が着いてから除く。
// ======================================================================
import { allyGroup, enemyGroup } from '../bhelp.js';
import { sfx } from '../audio.js';

// kaito_play_1211 の16・17「何もしないのに勝手に済む」：救いの七十秒・騎馬の百十秒の刻限は、本人が水際・渡り口へ来ている時だけ（?k1211tw=0 で前）
const K1211TW = typeof location === 'undefined' || !/[?&]k1211tw=0(&|$)/.test(location.search);
const DROWN = { x: 22, z: -16 };   // 流された足軽（渡り口の下流の水際）。11/18：z -14 は深さ1.1m の歩けない地面で、ピンへ歩けなかった（bot）。腿までの水際へ
// 後送・転倒・消えた兵を「払うべき騎馬」に残さず、印も実際の追手へ付ける。
const pursuing = (u) => u.alive && !u.dying && !u.gone && !u.fleeing && !u.woundOut &&
  !u.rearWound && !u.downed && !u.noTarget && !u.group?.routed;

// 12/31 K1756（クラウド K1843 の係・全戦の出所の数え）：この二組を段の始め（21秒）に本人の 54〜69m 前へ組むと、共通の「見える所に湧かせない」が本人から 134・137m の後ろの端へ移し、
//   水際のピンに着いても足軽も仲間も居なかった。戦の支度で先に水際へ立たせ、始めの一枚から居る形にする（人数は前と同じ・上限の間引き・遠い眠り・皆の寄せ〔all_out・ally_charge〕から外す）。?k1756td=0 で前
const PRE = typeof location === 'undefined' || !/[?&]k1756td=0(&|$)/.test(location.search);
const keep = (n) => (PRE ? { fullStrength: true, capKeep: n, capKeepWait: true, noSleepFar: true, histStay: true, stay: true } : {});
function parties(rt, { dress, ODA }) {
  const W = allyGroup(rt, { fixed: true, ...keep(3), name: '流された足軽', anchor: DROWN, facing: 0, width: 3, aggro: 0, noRout: true, order: 'hold' },
    dress([{ type: 'ashigaru', n: 3 }], ODA));
  for (const u of W.units) u.hp = Math.min(u.hp, u.maxHp * 0.5);
  const H = allyGroup(rt, { fixed: true, ...keep(8), name: '岸の組の仲間', anchor: { x: 22, z: -22.5 }, facing: 0, width: 16, formation: 'line', ranks: 1, aggro: 0, noRout: true, order: 'hold' },
    dress([{ type: 'ashigaru', n: 8 }], ODA));
  return { W, H };
}
// b_tedorigawa.js の支度（setup）で呼ぶ
export function prep(rt, ctx) { if (PRE) rt.flags.konPre = parties(rt, ctx); }

export function install(rt, ctx) {
  const F = rt.flags;
  // 討死・決着の後は、予約した下知や次の段で終幕を上書きしない。
  const active = () => !F.ending && !rt.over && rt.player.u.alive;
  const { dress, ODA, UESUGI, FORD, next } = ctx;
  const t0 = rt.t;
  let step = 0, t1 = rt.t, tick = 0, done = false, R = null, R2 = null, fordT = 0;
  F.konzatsu = true;
  // 流された足軽（三人。命は少し減っている）
  // 11/20 クラウド k365-cloud-03（kaito_now ③ 天王寺の出来・主人公を一人にしない）：水際へ走る本人の前に味方が八人しか写らず、川岸に一人の画だった（60秒・874×402）。
  //   流された足軽の組の仲間（足軽八人）が岸 (14〜30,-22.5) に並び、川へ手を伸ばして呼ぶ。引き上げた後は一緒に南岸へ渡る（本物の兵・noFake のまま）
  const { W, H } = F.konPre || parties(rt, ctx);
  // 11/10 指示書：前から戻った使番の「渡れませぬ」で、初めて川の問題が分かる。誰も答えない。
  sfx('messenger', 0.9);
  rt.say('使番', '手取川が増水し、渡れませぬ！', 3.5);
  rt.after(4, () => { if (active() && step === 0) rt.say('足軽', '……渡れるのか？', 2.5); });
  rt.after(7.5, () => { if (!active() || step !== 0) return; sfx('wade', 0.8); rt.say('足軽', '水かさが増した！　流される……助けてくれ！', 3.5); });
  rt.after(11.5, () => { if (active() && step === 0) rt.say('組頭', '下流で流されておる！　水際へ走って引き上げよ！', 4); });
  rt.obj('konzatsu', '下流の水際で、流された足軽を引き上げよ', 'order');
  rt.marker('konzatsuW', DROWN, '流された足軽', { h: 3, guideAlways: true, guidePriority: 420 });

  const saved = (ok) => {
    step = 1; t1 = rt.t;
    rt.unmark('konzatsuW');
    // 川に呑まれた後の空いた水際へ着いても、救助の戦功を与えない。
    ok = ok && W.units.some((u) => u.alive && !u.dying && !u.gone);
    if (ok) {
      rt.objDone('konzatsu');
      rt.award((t) => t.side.push('増水の手取川で、流された足軽を引き上げた'), '流された足軽を引き上げた');
      rt.say('足軽', 'た、助かった……。恩に着る', 3);
    } else rt.objRemove('konzatsu');
    // 引き上げた者は南岸へ渡る列に加わる
    if (PRE) W.histStay = H.histStay = W.stay = H.stay = false;
    W.fixed = false; W.retreatOnly = true; W.order = 'move'; W.dest = { x: 4, z: 30 }; W.speed = 1.6;   // 11/13：'path' だと水際で20秒立ち尽くした（bot）。'move' の歩みで南岸へ
    W.onArrive = (q) => { q.order = 'hold'; };
    H.fixed = false; H.retreatOnly = true; H.order = 'move'; H.dest = { x: 6, z: 32 }; H.speed = 1.8; H.onArrive = (q) => { q.order = 'hold'; };   // 岸の仲間も一緒に南岸へ
    // 12/31 K1756：水際から真っすぐ南へ渡ると深み（(15,-16)・0.8m）で息が続かず、助けた三人が十五秒で溺れていた。渡り口の浅瀬を回って渡る。三人は溺れさせない
    if (PRE) {
      for (const u of W.units) u.tedoNoDrown = true;
      for (const g of [W, H]) {
        const end = g.dest, legs = [{ x: 14, z: -25 }, { x: 2, z: FORD.z }, { x: 2, z: 20 }, end];
        const go = (q) => { const d = legs.shift(); if (!d) { q.order = 'hold'; if (q === W) W.stay = W.histStay = true; /* 助けた三人は南岸に留まる */ return; } q.order = 'move'; q.dest = d; q.onArrive = go; };
        g.speed = 2.4; go(g);
      }
    }
    // 渡り口の詰まりへ、上杉の物見の騎馬が横から（約十五秒後）
    //   11/13 bot：その十五秒の間に北岸の篝火へ着くと、六秒なにも起きなかった。篝火へ着いたら待たせず騎馬を出す（F.konzatsuRiders）。
    const riders = () => {
      F.konzatsuRiders = null;
      if (done || !active() || R) return;
      // 12/05 クラウド 手取川の持ち主（描かずの足跡 _tedo_s1trace.mjs：篝火に着いた 64秒に騎馬が西の六十四歩から出て、
      //   本人の十三歩内に来るまで二十秒なにも起きない＝act bot 段1の討ち取り0）：騎馬は西の三十歩余りの田から駆け足で、徒の物見も三十歩余り寄せる。
      R = enemyGroup(rt, { name: '上杉の物見の騎馬', anchor: { x: -34, z: -46 }, facing: Math.PI / 2, width: 6, order: 'hold', aggro: 30, seekRange: 40, morale: 85, faction: 'uesugi', fleeDir: { x: -1, z: -0.5 } },
        dress([{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'cavalry', n: 3 }], UESUGI));   // 11/10：六騎では川の手前で一人で倒れる事があった。物見の数に
      R.fixed = false; R.speed = 4.2; R.order = 'move'; R.dest = { x: -6, z: -34 }; R.onArrive = (q) => { q.order = 'attack'; q.aggro = 30; };
      // 11/19 クラウド 手取川の持ち主：act bot 4回とも段1（初めの百秒）の本人の討ち取り0〜1（「簡単すぎる・もっと強い奴と」）。
      //   騎馬の物見の後ろから、徒の物見（槍の足軽六人）が田の畦を走って来て、詰まった列の脇で小競り合いになる（K306 の小競り合い）。
      //   騎馬より遅れて着くので、騎馬と一度に本人を囲まない。払う任務の数は騎馬のまま。
      R2 = enemyGroup(rt, { name: '上杉の物見の足軽', anchor: { x: -30, z: -54 }, facing: Math.PI / 2, width: 6, order: 'hold', aggro: 20, seekRange: 26, morale: 70, faction: 'uesugi', fleeDir: { x: -1, z: -0.5 } },
        dress([{ type: 'ashigaru', n: 6 }], UESUGI));
      R2.fixed = false; R2.order = 'move'; R2.speed = 3.2; R2.dest = { x: -10, z: -38 }; R2.onArrive = (q) => { q.order = 'attack'; q.aggro = 20; };
      sfx('hooves', 0.9);
      rt.say('組頭', '西から騎馬じゃ！　列の脇へ槍を向けよ！', 4);
      rt.obj('konzatsu2', '渡り口の列を襲う上杉の騎馬を追い払え', 'order');
      // 11/21 クラウド 手取川の持ち主（せっかち bot：騎馬の印へ列から西へ三十七歩ひとりで駆け出し、騎馬四と徒の物見六に囲まれ七秒・85秒で倒れた）：
      //   印は騎馬が渡り口の列（-6,-34）の三十歩内へ来てから出す。それまでは組頭の声と蹄の音で西を向かせ、列の脇で味方と迎える。
      rt.marker('konzatsuR', () => { const v = R?.units.find(pursuing); return v && Math.hypot(v.pos.x + 6, v.pos.z + 34) < 30 ? v.pos : null; }, '上杉の騎馬', { red: true, group: R });
    };
    F.konzatsuRiders = riders;
    rt.after(15, riders);
  };

  return {
    update(dt) {
      if (done || !active()) return;
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      const p = rt.player.u.pos, el = rt.t - t1;
      if (step === 0) {
        if (el > 9 && Math.hypot(p.x - DROWN.x, p.z - DROWN.z) < 5) saved(true);   // 使番の報せと叫びの後に
        else if (el > 70 && (!K1211TW || Math.hypot(p.x - DROWN.x, p.z - DROWN.z) < 25)) saved(false);
        // 11/29 クラウド手取川（act bot 0848 74秒）：足軽を引き上げずに北岸の篝火 (0,-38) へ着くと、刻限の七十秒まで四十秒なにも起きなかった（K175）。
        //   組頭の呼び（11.5秒）の後、篝火に四秒立てば岸の仲間が引き上げた事にして段を進める（着いた所で b_tedorigawa の F.konzatsuRiders が騎馬をすぐ出す）
        else if (el > 14 && Math.hypot(p.x, p.z + 38) < 8) { if ((fordT += 0.5) >= 4) saved(false); }
        else fordT = 0;
        return;
      }
      if (step === 2) {
        if (el > 2 && Math.hypot(p.x - 8, p.z - (FORD.z - 2)) < 5) this.cargo();
        return;
      }
      if (!R) return;
      let n = 0;
      for (const u of R.units) if (pursuing(u)) n++;
      rt.objProgress('konzatsu2', n ? `上杉の騎馬 ${n}騎` : '');
      if (!n || el > 110 && (!K1211TW || Math.hypot(p.x - FORD.x, p.z - FORD.z) < 35)) {
        rt.unmark('konzatsuR');
        if (!n) { rt.objDone('konzatsu2'); rt.award((t) => t.side.push('渡り口を横から突いた上杉の騎馬を払った'), '上杉の物見の騎馬を払った'); }
        else {
          rt.objRemove('konzatsu2');
          // 刻限で次の段へ移す時は、物見も北西へ引く。古い騎馬の攻撃を
          // 荷をどける本人と、次に寄せる殿の追手へ重ね続けない。
          R.focus = null; R.noHunt = true; R.fixed = false; R.retreatOnly = true;
          R.aggro = 0; R.seekRange = 0; R.order = 'move'; R.dest = { x: -70, z: -64 };
          R.onArrive = (q) => { q.order = 'hold'; q.facing = 0; };
          for (const u of R.units) if (u.alive) {
            u.target = null; u.pullUntil = rt.army.time; u.watch = null; u.moveTo = null;
          }
        }
        // 徒の物見は、騎馬を払った時は二十秒（その間は荷のそばで斬り合う）、刻限の時は六秒の後に北西へ引く。荷をどける本人に残し続けない。
        const foot = R2; R2 = null;
        if (foot) rt.after(n ? 6 : 20, () => {
          if (!foot.count || foot.routed) return;
          foot.focus = null; foot.noHunt = true; foot.fixed = false; foot.retreatOnly = true;
          foot.aggro = 0; foot.seekRange = 0; foot.order = 'move'; foot.dest = { x: -70, z: -70 };
          foot.onArrive = (q) => { q.order = 'hold'; q.facing = 0; };
          for (const u of foot.units) if (u.alive) { u.target = null; u.pullUntil = rt.army.time; u.watch = null; u.moveTo = null; }
        });
        // ③ 渡り口の俵の荷が崩れて列が止まる。荷の所へ行くと、荷を川へ落として口が開く
        step = 2; t1 = rt.t; R = null;
        // 12/05 クラウド 手取川の持ち主（描かずの足跡：荷をどけて殿の段に入った 108秒に謙信の先手がまだ五十〜六十歩北で、着くまで十六秒空いた）：
        //   荷が崩れた時から先手を寄せ始める（荷は渡り口の脇、先手が火に着くのは荷をどけた頃）。
        F.konzatsuPursue?.(); F.konzatsuPursue = null;
        rt.after(2, () => {
          if (done || !active()) return;
          rt.say('組頭', '渡り口が荷で塞がれた！　荷を川へ落とせ！', 4);
          rt.obj('konzatsu3', '渡り口の荷を川へ落とし、味方を通せ', 'order');
          rt.marker('konzatsuC', { x: 8, z: FORD.z - 2 }, '崩れた荷', { h: 3, guideAlways: true, guidePriority: 420 });
        });
      }
    },
    cargo() {
      if (done || F.ending || rt.over || !rt.player.u.alive ||
          Math.hypot(rt.player.u.pos.x - 8, rt.player.u.pos.z - (FORD.z - 2)) >= 5) return;
      done = true; F.konzatsuDone = true;
      rt.unmark('konzatsuC');
      const near = Math.hypot(rt.player.u.pos.x - 8, rt.player.u.pos.z - (FORD.z - 2)) < 6;
      if (F.cargo) F.cargo.visible = false;
      F.cargoCleared = true;
      sfx('wade', 0.7);
      if (near) { rt.objDone('konzatsu3'); rt.award((t) => t.side.push('渡り口の崩れた荷を川へ落とし、渡る列を通した'), '渡り口の荷をどけた'); }
      else rt.objRemove('konzatsu3');
      rt.say('足軽', '荷が流れた！　列が動くぞ！', 3);
      rt.after(4, () => { if (active()) rt.say('柴田勝家', '北岸で上杉を止めよ！　本隊を先に渡すぞ！', 4); });
      rt.after(7, () => { if (active()) next(); });
    },
    since: () => rt.t - t0,
  };
}
