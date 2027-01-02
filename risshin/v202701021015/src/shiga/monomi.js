// ======================================================================
// 志賀の陣・宇佐山城　始まりの段「湖の道の物見」（0〜3分。docs/oda15_plan_1108.md の 11）
// - 宇佐山城の麓の坂本の町で森可成の隊と合流する前に、北の湖の道の物見の辻へ出て、下って来る浅井・朝倉の大軍を見る。
//   着いたら必ず何か起きる：敵将の名が頭上に出る・手柄・朝倉の物見の小勢が辻へ寄せる。
// - 辻で旗を見て、物見を追い払い町口へ戻ると十六日の町口の戦へ進む。
// ======================================================================
import { sfx } from '../audio.js';
import { revealName } from '../battle_intel.js';

const K835T = !/[?&]k835t=0(&|$)/.test(globalThis.location?.search || '');
export const MISSIONS = ['北の湖の道の辻で、浅井・朝倉の旗を見よ', '湖の道の辻で、朝倉の物見を森隊と追い払え'];
// 11/17 K358（長の頼み・4〜7分）：辻から町口へ戻った後も、最初の段が 135 秒たつまで次へ進まない待ちがあった。待つだけの間を 135→90・上限 195→150 に（辻の物見と森隊の追い払いは削らない）
// 12/29 K1756-46 m1：朝倉の物見と本当に会うまで「追い払った」にしない。?k1756i=0 で前
export const K1756I = !/[?&]k1756i=0(&|$)/.test(globalThis.location?.search || '');
const MIN_T = 70, MAX_T = 110, SCOUT_WAIT = 45;
const scoutActive = (u) => u.alive && !u.gone && !u.fleeing && !u.downed && !u.woundOut && !u.rearWound &&
  !u.dying && !u.evacuatedWound && !u.noTarget && !u.farSim && !u.isStruct &&
  !u.group?.hidden && !u.group?.routed && !u.group?.butai?.captured && !u.group?.civ &&
  u.group?.order !== 'flee' && u.group?.order !== 'retreat';

// ctx：{ at（物見の辻）, home（町口）, enemyGroup, dress, look（朝倉の具足）, ready() }
export function install(rt, ctx) {
  const F = rt.flags, MI = ctx.at, S = F.shigaMonomi = { k: 0, t0: rt.t, done: false, at: MI };
  const live = () => !S.done && !F.ending && !rt.over && !F.step;
  rt.marker('shigaMi', MI, '湖の道の辻');
  // 11/19 クラウド13（せっかち bot：始まりの61秒、任務札が「森隊の槍の列に入り」のまま変わらない）：森可成の下知どおり、札も物見の段に合わせて替える
  const card = (text) => { if (live()) rt.obj('main', text, 'main'); };
  card(MISSIONS[0]);
  rt.after(5, () => live() && rt.say('森可成', 'まず北の湖の道の辻へ出よ。敵の旗を見て、数を確かめて来い', 4.2));
  rt.after(20, () => live() && rt.say('足軽', '湖沿いに敵の旗が続いとる……あれが皆、敵か', 3));
  rt.after(SCOUT_WAIT, () => { if (live() && S.k === 0) rt.say('森可成', '北の湖の道の辻へ出よ。敵の旗を見届けて来い！', 3.5); });
  rt.after(78, () => live() && rt.say('織田信治', '兄上は摂津。ここはわしらで支えるほかない', 3.4));
  rt.after(MAX_T, () => { if (live()) rt.say('森可成', S.k === 3 ? '坂本の町口へ戻れ。槍の列を組むぞ！' : S.k === 0 ? '北の湖の道の辻へ出て、敵の旗を見届けよ！' : '湖の道の辻で、朝倉の物見を追い払え！', 3.5); });

  // 始めから辻の三十歩北に伏せて控えさせる（途中で立てると、兵の上限で二人だけになり、見えない所へずらされて百三十 m 北に出た）。出るまで狙われない
  if (K1756I) {
    const g = S.pre = ctx.enemyGroup(rt, { faction: 'asakura', name: '朝倉の物見', capSeat: 10, anchor: { x: MI.x + 14, z: MI.z - 30 }, facing: 0, order: 'hold', seekRange: 0, aggro: 0, fire: false, morale: 70, fleeDir: { x: 0, z: -1 } },
      ctx.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }, { type: 'gun', n: 2 }], ctx.look));
    for (const u of g?.units || []) { u._mi = true; u.noTarget = true; u.keepReal = true; }
  }
  function seen(arrived) {
    if (S.k !== 0) return;
    S.k = 1;
    rt.unmark('shigaMi');
    for (const c of [F.campA, F.campB]) {
      if (c?.general?.name) { try { revealName(rt, c.general.name); } catch (e) { /* 名の無い将は飛ばす */ } }
    }
    if (arrived) rt.award((t) => { t.side.push('湖の道で浅井・朝倉の軍勢を見届けた'); t.special = { label: '敵の軍勢を見届けた', pts: 10 }; }, '敵の軍勢を見届けた', MI);
    try { sfx('horagai', 0.6); } catch (e) { /* 音が無くても進む */ }
    rt.say('森可成', '三万はおるか……。朝倉が湖の道、浅井が山側じゃ。十倍の敵ぞ', 4);
    rt.after(6, () => scouts());
  }
  function scouts() {
    if (!live() || S.g) return;
    const g = S.pre?.count && !S.pre.routed ? S.pre : ctx.enemyGroup(rt, { faction: 'asakura', name: '朝倉の物見', capSeat: 10, anchor: { x: MI.x - 4, z: MI.z - 34 }, marchTo: MI, facing: 0, order: 'attack', seekRange: 60, aggro: 14, morale: 70, fleeDir: { x: 0, z: -1 } },
      ctx.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 7 }, { type: 'gun', n: 2 }], ctx.look));
    // 兵数の上限でまだ出せない時も、敵を追い払った扱いにしない。
    // 11/18 クラウドす（act bot：始まりの段が227・382秒続き、10分で3〜4人）：兵数の上限で物見が出せないまま三秒ごとに待ち続け、辻で止まっていた。二十五秒出せなければ町口へ戻す
    if (!g || !g.count) {
      S.waitT ??= rt.t;
      if (rt.t - S.waitT > 25) { S.k = 3; S.backT = rt.t; rt.say('森可成', 'よし。町口へ戻れ、槍の列を組むぞ！', 3.2); card('町口で森可成の槍の列に入れ'); return; }
      rt.after(3, scouts); return;
    }
    if (g === S.pre) { g.order = 'move'; g.dest = { x: MI.x, z: MI.z }; g.speed = 2.8; g.aggro = 14; g.seekRange = 60; g.fire = true; g.onArrive = (q) => { q.order = 'attack'; }; }
    S.g = g; S.k = 2; S.gT = rt.t;
    if (K1756I) for (const u of g.units) if (u._mi) { u._mi = false; u.noTarget = false; }   // 控えの盾を外す（ここから狙える）
    card(MISSIONS[1]);
    rt.marker('shigaScout', () => { const u = g.units.find((v) => v.alive); return u ? { x: u.pos.x, z: u.pos.z } : null; }, '朝倉の物見', { red: true, group: g });
    rt.army.play('eshout', { x: MI.x - 4, z: MI.z - 34 }, 1.3);
    rt.say('足軽', '朝倉の物見が辻へ来るぞ！', 2.8);
    rt.after(3, () => live() && rt.say('森可成', '辻の物見を追い払え！　町口へ近づけるな！', 3));
  }
  S.tick = () => {
    if (S.done || rt.over || F.ending) return;
    if (F.step) { S.done = true; return; }
    const p = rt.player.u.pos;
    if (S.k === 0 && Math.hypot(p.x - MI.x, p.z - MI.z) < 8) seen(true);
    if (S.k === 2) {
      const left = S.g.units.filter(scoutActive).length;
      // 辻か本人の二十五 m 内へ来た・崩れた・一分たっても来ない、のどれかまで数えない（遠くに居るだけの物見を討ち払った扱いにしない）
      if (K1756I && !S.met) S.met = S.g.routed || rt.t - S.gT > 60 || S.g.units.some((u) => u.alive && !u.gone && u.pos && (Math.hypot(u.pos.x - MI.x, u.pos.z - MI.z) < 25 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 25));
      // K835 の19番（任務と中身の不一致）：兵の上限で物見が二、三人しか立たない回は「二人以下」が初めから成り立ち、誰も追い払わずに段が済んだ。
      //   五人より少ない組は皆が居なくなるまで（寄せて来ないまま九十秒たてば前の条件で締める）。?k835t=0 で前
      const need = !K835T || S.g.units.length > 4 || rt.t - S.gT > 90 ? 2 : 0;
      if ((!K1756I || S.met) && rt.t - S.gT > 10 && (left <= need || S.g.routed)) {
        S.k = 3; S.backT = rt.t;
        rt.unmark('shigaScout');
        if (!S.g.routed) { S.g.noRout = false; S.g.morale = 0; S.g.order = 'retreat'; }
        rt.say('森可成', 'よし。町口へ戻れ、槍の列を組むぞ！', 3.2); card('町口で森可成の槍の列に入れ');
      }
    }
    if (S.k === 3 && rt.t - S.t0 >= MIN_T && rt.t - S.backT > 8 &&
        Math.hypot(p.x - ctx.home.x, p.z - ctx.home.z) < 8) finish();
  };
  function finish() {
    if (S.done || F.step || rt.over || F.ending) return;
    S.done = true;
    rt.unmark('shigaMi'); rt.unmark('shigaScout');
    if (S.g && !S.g.routed) { S.g.noRout = false; S.g.morale = 0; S.g.order = 'retreat'; }
    ctx.ready();
  }
}
export function stageOf(rt) {
  const S = rt.flags.shigaMonomi;
  if (!S || S.done || rt.flags.step) return null;
  return S.k >= 2 ? 1 : 0;
}
export function bot(b, goTo, p, inp, strike, home) {
  const S = b.flags.shigaMonomi;
  if (!S || S.done || b.flags.step) return false;
  // 敵の到着待ちも辻に留まり、撃退前に町口へ戻らない。
  if (S.k <= 1) { goTo(p, inp, S.at.x, S.at.z, 3); return true; }
  const u = p.u;
  if (S.k === 2 && S.g) {
    // 物見を追って北の本隊へ入り込まず、辻で寄せ手を受ける。
    if (Math.hypot(u.pos.x - S.at.x, u.pos.z - S.at.z) > 40) {
      goTo(p, inp, S.at.x, S.at.z, 3); return true;
    }
    let e = null, best = Infinity;
    for (const v of S.g.units) if (scoutActive(v) && Math.hypot(v.pos.x - S.at.x, v.pos.z - S.at.z) <= 40) { const d = Math.hypot(v.pos.x - u.pos.x, v.pos.z - u.pos.z); if (d < best) { best = d; e = v; } }
    if (e) {
      p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
      if (best > 2.2) goTo(p, inp, e.pos.x, e.pos.z, 2); else strike(p, inp, e, best);
      return true;
    }
    goTo(p, inp, S.at.x, S.at.z, 3); return true;
  }
  goTo(p, inp, home.x, home.z, 3);
  return true;
}
