// ======================================================================
// 姉川の戦い　始まりの段「両軍の布陣と物見」（0〜3分。docs/oda15_plan_1108.md の 9）
// - 森可成の備の脇、南岸の物見の高みへ上がると、川向こうの浅井の陣立て（磯野の先手・二の手・三の手・長政の本陣）が見える。
//   着いたら必ず何か起きる（kaito_k15_play_1108）：浅井の将の名が頭上に出る・手柄・浅井の太鼓・物見の小勢が瀬を渡って来る。
// - 物見の小勢と岸で最初の槍合わせ（敵前衛との最初の接触）。
// - その間も西では徳川と朝倉の一番合戦の銃声、使番の知らせ、本陣の法螺（移動も出来事にする）。
// - 物見の高みへ着き、小勢と槍を合わせて追い返したら、磯野員昌の渡河へ渡す。
// 本物の兵は物見の小勢十一人だけ足す（上限の内）。字は任務の一行と名と台詞だけ（五1）。
// ======================================================================
import { sfx } from '../audio.js';
import { revealName } from '../battle_intel.js';

export const MISSIONS = ['南岸の物見の高みから、浅井の陣立てを見よ', '瀬を渡って来た浅井の物見を、岸で追い返せ'];
// 12/30 K1756-46（始めの数分、敵と当たらない）：本物の上限 150（K1270）で戦場が埋まり、物見 十一人が下限の二人に削られ、「残り三人以下＝追い返した」で六秒ごとに
//   引いては呼び直され、135 秒の見切りまで岸に敵が来なかった。筋書きの隊なので capKeep で書いた人数を出し（将なしの空の呼びで使い切らないよう capKeepWait）、組み立ての間（anePending）は残りを数えない。?k1756sc=0 で前
const K1756SC = typeof location === 'undefined' || !/[?&]k1756sc=0(&|$)/.test(location.search);
// 01/02 K1689d（味方 25,000 なのに始めの 60 秒は河原に本人一人・kaito2 フル）：物見の高みへ行く間、森の川前の先手（組頭の組・二十人）は本人の後ろから
//   歩いて付いて来るので、東を向いて走るカメラには一人も写らなかった（自動の目 15 秒 0 人・45 秒 2 人）。足軽は組頭の背を追って走る＝先手を本人より先に
//   駆けさせ（小谷の K358 と同じ u._catchRun・g.footRunCap）、高みの前の岸に並ばせる。兵は足さず・消さず・出し入れに触らない。?k0102kumi=0 で前
const K0102KUMI = typeof location === 'undefined' || !/[?&]k0102kumi=0(&|$)/.test(location.search);
const LEAD_V = 6;
const MIN_T = 90;      // 11/18 夜50-16：物見が十四秒で斬り込むようになり、追い返して六十秒余り待った→90。磯野の渡河はこの秒より前には来ない（布陣を見せる間）。11/13 K106：150 では二分半川前で待つだけ→105 で二分ごろに岸でぶつかる（仕様の 0:00〜2:00）

// ctx：{ south(x), north(x), enemyGroup(rt, o, list), dress, AZAI, AZAI_FLEE, post, charge() }
export function install(rt, ctx) {
  const F = rt.flags, S = F.aneJin = { k: 0, t0: rt.t, done: false, post: ctx.post };
  const MI = { x: 30, z: ctx.south(30) + 9 };
  S.at = MI;
  // 物見が渡る間も、迎撃する足軽の行き先は南岸に保つ。
  S.shore = { x: MI.x - 4, z: ctx.south(MI.x) + 3 };
  const live = () => !S.done && !F.ending && !rt.over && rt.player?.u?.alive && F.step === 0;
  rt.say('森可成', '浅井の陣立てを見て来い。岸の高みから川向こうがよう見える', 4);
  rt.after(4.5, () => live() && rt.say('組頭', '旗をよく見よ。どの隊が先に渡るか見極めよ', 3.5));
  // 西の一番合戦：徳川と朝倉の銃声と使番（物見に行く間の出来事）
  rt.after(14, () => {
    if (!live()) return;
    try { sfx('gun', 0.7); sfx('horagai', 0.5); } catch (e) { /* 音が無くても進む */ }
    rt.say('使番', '西の三田村口、徳川殿が朝倉と槍を合わせ申した！', 3.5);
  });
  rt.after(30, () => live() && rt.say('足軽', '西は朝から鉄砲の音が止まぬ……こっちはまだか', 3));
  // 待つ間も戦場は動く：段の厚み・川向こうの旗・太鼓の変わり目
  rt.after(55, () => live() && rt.say('柴田勝家', '前は坂井と池田、後ろは我らと森の備じゃ。敵は通さぬ', 4));
  rt.after(70, () => { if (!live()) return; rt.say('足軽', '川向こうの旗がまた増えた……水際まで寄って来るぞ', 3.4); F.clash?.[0]?.push?.('A', 0.1); });
  rt.after(MIN_T - 12, () => { if (!live() || S.drumSaid) return; S.drumSaid = true; try { sfx('taiko', 1); } catch (e) { /* 音が無くても進む */ } rt.say('森可成', '浅井の太鼓が変わった。来るぞ、槍を揃えよ！', 3.4); });

  function seen() {
    if (S.k !== 0) return;
    S.k = 1; S.seenT = rt.t;
    rt.unmark('aneMi');
    for (const n of ['磯野員昌', '浅井政澄', '阿閉貞征', '浅井長政']) { try { revealName(rt, n); } catch (e) { /* 名の無い将は飛ばす */ } }
    rt.award((t) => { t.side.push('物見の高みで浅井の陣立てを見届けた'); t.special = { label: '浅井の陣立てを見届けた', pts: 10 }; }, '浅井の陣立てを見届けた', MI);
    rt.say('森可成', '先手は磯野。後ろに二の手、三の手、奥に長政の本陣じゃ', 4);
    try { sfx('taiko', 0.8); } catch (e) { /* 音が無くても進む */ }
    // 川向こうの浅井の手が、旗を揃えて水際へ寄る（突っ立たせない）
    try { F.azDA?.[0]?.m.moveTo(24, -50, 30); F.jinMasazumi?.m.moveTo(18, -30, 30); } catch (e) { /* 遠景が無くても進む */ }
    rt.after(K1756SC ? 3 : 6, () => scouts());
  }

  function scouts() {
    if (!live() || S.g) return;
    // 枠の空かない間は空の隊を撃退済みにせず、全員が出られるまで待つ。
    if (!ctx.canDeploy(11)) { rt.after(1, scouts); return; }
    const x = MI.x + 6;
    // K712（kaito 11/26「兵が近くでループしてくるのはやめて」・クラウドわ 三回目）：前は北岸の十歩先（本人の 40m ほど前）に湧いた。
    //   本人から 80m 以上の北（浅井の陣の側・見えない川向こうの奥）に立てて、瀬まで歩かせる。?k712off で前の所。
    let z = ctx.north(x) - 10;
    const P0 = rt.player?.u?.pos, off = typeof location !== 'undefined' && /[?&]k712off\b/.test(location.search);
    if (P0 && !off) for (let k = 0; k < 12 && Math.hypot(x - P0.x, z - P0.z) < 82; k++) {
      const z2 = z - 8; if (rt.world?.walkable?.(x, z2) === false) break; z = z2;
    }
    const walkT = Math.max(0, (ctx.north(x) - 10 - z) / 3.2);   // 遠くなった分、瀬へ着いた事にする秒を延ばす
    const g = ctx.enemyGroup(rt, { faction: 'azai', name: '浅井の物見', anchor: { x, z }, facing: 0, fleeDir: ctx.AZAI_FLEE, aggro: 14, width: 10, morale: 70, speed: 3.2, ...(K1756SC ? { capKeep: 11, capKeepWait: true } : {}) },
      ctx.dress([{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 4 }], ctx.AZAI));
    S.g = g; S.k = 2; S.scoutT = rt.t;
    g.order = 'move'; g.dest = { ...S.shore };
    g.onArrive = (q) => {
      // 退却中にも到着判定は走る。古い渡河の命令で、追い返した物見を攻撃へ戻さない。
      if (!live() || S.k !== 2 || S.g !== q || q.order !== 'move' || q.routed || !q.count) return;
      q.order = 'attack'; q.seekRange = 30;
    };
    // 11/18 夜50-16（描かずの通し：物見は岸の行き先へ着いた事にならず、川の中で move のまま十〜二十五歩先に止まり、
    //   味方の鉄砲に削られて三度出し直し、始まりの段が毎回百五十秒の見切りまで続いた）：十四秒で着いた事にして本人の方へ斬り込ませる。
    rt.after(14 + walkT, () => { if (live() && S.k === 2 && S.g === g && g.order === 'move' && g.onArrive) g.onArrive(g); });
    rt.marker('aneScout', () => { if (!scoutTarget(g)) return null; const c = g.center(); return { x: c.x, z: c.z }; }, '浅井の物見', { red: true, group: g });
    rt.army.play('eshout', { x, z }, 1.2);
    rt.say('足軽', '浅井の物見が瀬を渡って来るぞ！　鉄砲を持っておる！', 3);
    rt.after(3.5, () => {
      // 先に追い返した物見や、入れ替わった前の隊への下知を遅れて出さない。
      if (!live() || S.k !== 2 || S.g !== g || g.routed || g.order === 'retreat' || g.order === 'flee' ||
          !g.units.some(scoutActive)) return;
      rt.say('森可成', '岸へ上げるな。槍で追い返せ！', 3);
    });
  }

  // 12/30 K1756-46 の残り：物見は川の中で味方の先手と組み合い、本人が槍を合わせる前に倒れて波が終わっていた。本人が合わせるまで
  //   物見に味方の一撃は通らず（本人の一撃は通る）、途中の味方に足を止めず本人の前まで歩く。合わせた後は元へ戻す。味方の号令は触らない。?k1756sc=0 で前
  let seek = null;
  function scoutSeek(g, on, p) {
    if (!K1756SC || !g) return;
    if (on) {
      if (seek?.g !== g) seek = { g, aggro: g.aggro, speed: g.speed, at: 0, held: [] };
      // 味方の一撃は通さない（本人の一撃は通る）。合わせたら外す
      for (const u of g.units) if (!u.invuln) { u.invuln = true; seek.held.push(u); }
      if (rt.t < seek.at) return;
      seek.at = rt.t + 1;
      const c = g.center?.();
      if (!c) return;
      if (Math.hypot(c.x - p.x, c.z - p.z) > 7) { g.aggro = 3; g.speed = 4.2; g.order = 'move'; g.dest = { x: p.x, z: p.z - 3 }; }
      else { g.aggro = seek.aggro; g.order = 'attack'; g.seekRange = 12; }
    } else if (seek?.g === g) { for (const u of seek.held) u.invuln = false; g.aggro = seek.aggro; g.speed = seek.speed; seek = null; }
  }

  // 01/02 K1689d：森可成の下知を聞いたら、先手（組頭の組）は本人より先に高みの前の岸へ駆け、川へ向いて槍を揃える。下知は一度だけ（行き先を毎コマ書き替えると
  //   合図の待ち army_signals.js で足が止まる）。組頭がその場で下知する組なので、総大将の使番を待たせない（script_orders.js の directOrders）。
  //   岸に着いた・段が替わった・ほかの下知が出た・倒れた時は、足並みと使番の扱いを必ず元へ戻す
  let lead = null;
  function leadOff() {
    if (!lead) return;
    const g = lead.g;
    g.speed = lead.speed; g.footRunCap = lead.cap; g.directOrders = lead.direct;
    for (const [u, r, c] of lead.saved) { u.run = r; u._catchRun = c; }
    if (g.order === 'move' && g.dest === lead.dest && !g.routed) { g.order = 'hold'; g.onArrive = null; g.facing = Math.PI; }
    lead = null; S.leadDone = true;
  }
  function leadTick() {
    const g = F.vanguard;
    if (!(K0102KUMI && !S.leadDone && !S.done && F.step === 0 && !F.ending && !rt.over && rt.player?.u?.alive && g && !g.routed && g.count >= 3)) { leadOff(); return; }
    if (!lead) {
      if (rt.t - S.t0 < 1.5) return;   // 森可成の「見て来い」を聞いてから走り出す
      lead = { g, speed: g.speed, cap: g.footRunCap, direct: g.directOrders, dest: { x: MI.x - 2, z: ctx.south(MI.x - 2) + 4 }, saved: [], t0: rt.t, at: 0, c: {} };
      g.directOrders = true; g.speed = Math.max(g.speed || 0, LEAD_V); g.footRunCap = LEAD_V;
      for (const u of g.units) if (u.alive && !u.isPlayer) { lead.saved.push([u, u.run, u._catchRun]); u._catchRun = LEAD_V; u.run = Math.max(u.run || 0, LEAD_V); }
      g.order = 'move'; g.dest = lead.dest; g.onArrive = null;
      return;
    }
    // ほかの下知（退き・かかれ）が出たら手を離す。兵の真ん中が岸に着いたら（要だけ先に着いても兵が追い付くまでは駆けのまま・長くて三十秒）足並みを戻して構える
    if (g.order !== 'move' || g.dest !== lead.dest || rt.t - lead.t0 > 30) { leadOff(); return; }
    if (rt.t < lead.at) return;
    lead.at = rt.t + 0.5;
    const c = g.center(lead.c);
    if (Math.hypot(c.x - lead.dest.x, c.z - lead.dest.z) < 5) leadOff();
  }

  // 毎コマ（b_anegawa.js の update から）
  S.tick = () => {
    leadTick();
    // 時間切れ・段の終わりでは、物見の無敵と足並みを必ず戻す（退く者に残さない）
    if (seek && !(S.k === 2 && S.g === seek.g && !S.done && !S.fought && F.step === 0 && rt.t - S.scoutT < 100)) scoutSeek(seek.g, false);
    if (S.done || rt.over || F.ending || !rt.player?.u?.alive) return;
    if (F.step !== 0) { S.done = true; return; }
    const p = rt.player.u.pos, el = rt.t - S.t0;
    if (S.k === 0 && Math.hypot(p.x - MI.x, p.z - MI.z) < 7) seen();
    if (S.k === 2 && S.g && !(K1756SC && S.g.anePending)) {
      const g = S.g;
      // 生きていても戦場を去った者や戦えない負傷兵は、物見の残勢に数えない。
      let left = 0;
      for (const u of g.units) if (scoutActive(u)) left++;
      // 退く下知が出た時点で交戦は終わる。敗走の動きや退場まで待たせない。
      // 物見の波は百秒まで（同じ決まりの7・8）。過ぎたら残りは退く。
      const long = rt.t - S.scoutT >= 100;
      scoutSeek(g, !S.fought && !long && left > 3 && !g.routed && g.order !== 'retreat' && g.order !== 'flee', p);
      if (left <= 3 || long || g.routed || g.order === 'retreat' || g.order === 'flee') {
        // 味方だけの撃退や時間切れでは本人の任務を果たさない。
        // 各波は退かせ、本人が槍を合わせられる次の物見を呼ぶ。
        if (!S.fought) {
          g.noRout = false; g.morale = 0; g.order = 'retreat';
          S.g = null; S.k = 1; rt.unmark('aneScout');
          rt.after(6, scouts);
          return;
        }
        S.k = 3; S.backT = rt.t;
        rt.unmark('aneScout');
        if (!g.routed) { g.noRout = false; g.morale = 0; g.order = 'retreat'; }
        rt.say('森可成', 'よし、追い返した。次は本手が来るぞ。持ち場へ戻り、槍を揃えよ！', 4);
        rt.after(5, () => live() && rt.say('使番', '殿より！　浅井が渡れば、岸で受け止めよとの下知！', 3.5));
        try { sfx('horagai', 0.6); } catch (e) { /* 音が無くても進む */ }
      }
    }
    if (S.k === 3 && el >= MIN_T && rt.t - S.backT > 12) finish();
    // 11/18 夜50-16（せっかち bot：物見を37秒で追い返した後、渡河の90秒まで五十秒なにも起きなかった）：
    //   追い返して十五秒たち、太鼓の合図を聞かせてから渡らせる（一分より前には渡らない）
    else if (S.k === 3 && el >= 60 && rt.t - S.backT > 15) {
      if (!S.drumSaid) {
        S.drumSaid = true; S.drumT = rt.t;
        try { sfx('taiko', 1); } catch (e) { /* 音が無くても進む */ }
        rt.say('森可成', '浅井の太鼓が変わった。来るぞ、槍を揃えよ！', 3.4);
      } else if (rt.t - (S.drumT ?? -99) > 6) finish();
    }
    // 11/13 K106（クラウドせ）：物見と槍を合わせないまま岸の新手と斬り合い続けると、段が進まず六分 brief のまま倒れた（bot 1757）。
    //   布陣の間を過ぎて四十五秒経てば、物見の勝ち負けに関わらず磯野が渡る（戦を止めない）。
    else if (el >= MIN_T + 45) finish();
    // 枠待ちは scouts が再試行する。未出現の物見を撃退済みにしない。
  };

  function finish() {
    if (S.done || F.step !== 0 || rt.over || F.ending) return;
    S.done = true; S.k = 3;
    if (seek) scoutSeek(seek.g, false);
    rt.unmark('aneMi'); rt.unmark('aneScout');
    if (S.g && !S.g.routed) { S.g.noRout = false; S.g.morale = 0; S.g.order = 'retreat'; }
    ctx.charge();
  }

  rt.marker('aneMi', MI, '物見の高み');
}

// 本人が物見と槍を合わせた事だけを記録する。討ち取りも同じ入口を通る。
export function hit(rt, u) {
  const S = rt.flags.aneJin;
  const g = S?.g;
  // 退く下知の後の追い打ちを、岸で物見を受け止めた手柄にしない。
  // 討ち取りの通知は命が尽きた後にも来るため、alive・hp では外さない。
  // 11/13 K106：物見の高みの近くで渡って来た浅井の兵（新手）と槍を合わせても、岸で受けた働きに数える。
  if (S && !S.done && S.k === 2 && g && u?.team === 1 && u.group !== g && S.at && u.pos &&
      Math.hypot(u.pos.x - S.at.x, u.pos.z - S.at.z) < 25 && !u.fleeing && !u.group?.routed) S.fought = true;
  if (S && !S.done && S.k === 2 && g && u?.group === g &&
      !g.routed && g.order !== 'retreat' && g.order !== 'flee' && !u.gone && !u.fleeing) S.fought = true;
}

// 右上の一行（def.missionOf）：始まりの段の番号。済んだら null
export function stageOf(rt) {
  const S = rt.flags.aneJin;
  if (!S || S.done || S.k === 3 || rt.flags.step !== 0) return null;
  // 撃退後は次の「森の備で迎え撃て」へ。退いた物見への攻撃を指示し続けない。
  // 陣立てを見た直後は、六秒後の出現待ちや兵の枠待ちがある。
  // 実際に物見が出るまでは「追い返せ」を現在の任務にしない。
  return S.k >= 2 ? 1 : 0;
}

// 退く下知から敗走の動きへ替わる間も、物見を追って持ち場を離れない。
function scoutActive(u) {
  return u.alive && u.hp > 0 && !u.gone && !u.fleeing &&
    !u.dying && !u.downed && !u.woundOut && !u.rearWound && !u.noTarget;
}
function scoutTarget(g) {
  if (!g || g.routed || g.order === 'retreat' || g.order === 'flee') return null;
  return g.units.find(scoutActive) || null;
}

// 渡河中の後列を追わず、岸へ着いた兵から槍を合わせる。
export function target(rt) {
  const S = rt.flags.aneJin, g = S?.g;
  if (!S || S.done || S.k !== 2 || !scoutTarget(g)) return null;
  const p = rt.player?.u?.pos;
  // K1817（?k1817m=1・既定は切）：命令が「攻め」に替わった一瞬、川向こう八十mの組の兵まで条件に入り、矢印が一秒だけ北へ返った。岸より南の兵か、本人の四十m内の兵だけを指す
  return g.units.find((u) => scoutActive(u) && (!S.shore || u.pos.z >= S.shore.z || g.order === 'attack' && (!K1817M || !p || (u.pos.x - p.x) ** 2 + (u.pos.z - p.z) ** 2 < 1600))) || null;
}
const K1817M = /[?&]k1817m=1(&|$)/.test(globalThis.location?.search || '');

// 行き先のピン：物見の高み、または物見の小勢
export function pin(rt, q) {
  const S = rt.flags.aneJin;
  if (!S || S.done) return undefined;
  if (S.k <= 1) { q.x = S.at.x; q.z = S.at.z; q.r = 6; q.hide = 6; q.waiting = q.arrived = S.k === 1; return q; }   // K1348：着いた後（物見が来るのを待つ間）は待つ持ち場
  if (S.k === 2 && S.g) {
    const u = target(rt);
    if (u) { q.unit = u; q.enemy = true; q.x = u.pos.x; q.z = u.pos.z; q.r = q.hide = 2; return q; }
    if (S.shore && scoutTarget(S.g)) {
      q.unit = null; q.enemy = false;
      q.x = S.shore.x; q.z = S.shore.z; q.r = q.hide = 2;
      return q;
    }
  }
  // 退く物見を追わせず、次の本手を迎える持ち場へ戻す。
  // 共通の相手探しへ落とすと、西の別戦線の敵を指す事がある。
  const at = S.post || S.at;
  q.unit = null; q.enemy = false;
  q.x = at.x; q.z = at.z; q.r = q.hide = 6;
  return q;
}

// bot：物見の高みへ行き、物見の小勢と槍を合わせる
export function bot(b, goTo, p, inp, strike) {
  const S = b.flags.aneJin;
  if (!S || S.done) return false;
  if (S.k <= 1) { goTo(p, inp, S.at.x, S.at.z, 3); return true; }
  if (S.k === 2 && S.g) {
    const e = target(b);
    if (e) {
      const d = Math.hypot(e.pos.x - p.u.pos.x, e.pos.z - p.u.pos.z);
      p.yaw = Math.atan2(e.pos.x - p.u.pos.x, e.pos.z - p.u.pos.z);
      // 刀は槍より短い。本手と同じく、持つ武器の間合いまで詰める。
      const approach = (p.weapon === 'sword' ? 1.9 : 2.8) * 0.85;
      if (d > approach) goTo(p, inp, e.pos.x, e.pos.z, approach);
      else strike(p, inp, e, d);
      return true;
    }
    if (S.shore && scoutTarget(S.g)) {
      goTo(p, inp, S.shore.x, S.shore.z, 2);
      return true;
    }
  }
  // 撃退後や退く下知の直後は、ピンと同じ持ち場へ戻る。
  // 本手の相手探しに落とすと、別戦線の敵を追って組から離れてしまう。
  const at = S.post || S.at;
  goTo(p, inp, at.x, at.z, 6);
  return true;
}
