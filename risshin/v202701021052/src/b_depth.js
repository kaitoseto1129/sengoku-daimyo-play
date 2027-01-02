// ======================================================================
// 一つの戦を濃くする「段」の流れ（桶狭間・森部・墨俣・姉川・設楽原で使う）
//   戦の途中や勝ったあとに、段を幾つも重ねる：立て直し（rest）→ 判断（pick）→ 激突（fight）→ 持ちこたえ（hold）→ 移る（move）
//   選んだ事は mem に残り、後の段の敵の数・行き先・手柄が変わる。どの段にも時間切れの保険があり、必ず次の段へ進む
// 使い方：depthStart(rt, ctx, [段…], 終わった時) を呼び、戦の update で depthTick(rt, dt) を回す
//   ctx = { faction, flag, armor（敵の控えの旗と具足）, friends: (rt) => [味方の組…], look: (list) => list（敵の見た目）, aid: { name, faction, flag, list }（足りない時に加わる味方）, dmg, scale }
// 敵は小勢をぽつぽつ出さない：一つの波は、近くの本物の兵（足軽を scale 倍）＋後ろに数百の軍勢（backOf の控え）で、大きな塊としてどっと来る。
//   控えに踏み込めば、近い所から本物の兵に替わる（b_nagashinojo.js の wake）
// ======================================================================
import { MAWARI, reachFrom } from './pin_mawari.js';
import { k1473Walk, k1473Friends, k1473Leave, k1473Adopt, k1473Seats, k1473Few, k1473Near, k1473Come, k1473With, k1473Grace } from './k1473_dan.js';
import { enemyGroup, allyGroup, centerOf, hiddenFrom, k712March, reachSpot, K1756R } from './bhelp.js';
import { wayBlocked } from './michi_auto.js';
import { k712FarSpot, inViewSpot, hiddenSpot } from './spawn_sight.js';
const K1211_15 = !(typeof location !== 'undefined' && /[?&]k1211_15=0/.test(location.search));
import { moraleWord } from './hud.js';
import { kataFuda } from './dan_kata.js';
import { sfx } from './audio.js';
import { backOf, ARMOR } from './b_nagashinojo.js';
import { pruneFar } from './depth_reserve.js';
import { cpCue } from './checkpoint_chain.js';
import { goalsArrived } from './goals5.js';
import { realCapOf, REALCAP_Q } from './device_tier.js';
import { seenSpot } from './spawn_sight.js';
import { F44LEAK } from './f44_leak.js';
const F24TOBI = typeof location !== 'undefined' && /[?&]f24tobi=1\b/.test(location.search);
import { K1489, taskStep } from './k1489_task.js';
import { mawariTick } from './k0101_mawari.js';
import { needMe } from './need_cue.js';
import { K1501, whyLost } from './k1501_make.js';

const gone = (g) => !g || (g.count === 0 && !g._dpFill) || g.routed;
// 段の上では、二人以下に減った組・皆が逃げ出した組は「崩れた」とみなす（逃げ惑う数人を探し回らせない）
// 11/29 01:10 UTC クラウド k02 持ち主（K582・K652）：spec.queue の組は組み立ての間（_dpFill）は数が二人以下・兵が空でも崩れたとみなさない。
//   名のある将のいない寄せ（渡し場の槍組など）は始めの一コマが零人で、段が零秒で〔済〕になっていた（河田の続きの段 四つ・act bot 410秒）
const spent = (g) => gone(g) || (!g._dpFill && (g.count <= 2 || g.units.every((u) => !u.alive || u.fleeing)));
const alive = (gs) => gs.filter((g) => !spent(g));
const heads = (gs) => alive(gs).reduce((a, g) => a + g.count, 0);
// K652（11/25 Sanae・窓口の決め）：o.fromArrival の段（軽い型 light_battle.js が渡す）は、寄せ（hold の waves・fight の later）の刻を
//   本人が段の場（at から r＋30m）に着いてから数える。「信長で出陣」で旗本百人を連れて歩くと、着く前の野で寄せに囲まれて倒れた（e15・毛利 m04 ほか）。
//   着かないまま四十秒たてば数え始める（止まった遊び手で段が止まらないように）。持ちこたえる刻（dur）と上限は今のまま
const ARR_WAIT = 40;
const ARR_OFF = typeof location !== 'undefined' && /[?&]k652arr0\b/.test(location.search);   // ?k652arr0：前の数え方（比べる時だけ）
function wavesEl(rt, C, o, el, r) {
  el = C.waveElapsed ?? el;
  if (!o.fromArrival || ARR_OFF) return el;
  if (C.arrEl == null) { const p = rt.player.u.pos; if (el > ARR_WAIT || Math.hypot(p.x - C.at.x, p.z - C.at.z) < r + 30) C.arrEl = el; }
  return C.arrEl == null ? -1 : el - C.arrEl;
}

// 段の持ち場の印と同じ名の印（戦の側が先に出した物）を下げる。同じ名の印が二つ並んでいた（10/2 金ヶ崎の「三の備（狭路）」）
function dropSameMark(rt, label) {
  if (!label || !rt.markers) return;
  for (const m of rt.markers.slice()) if (m.id !== 'dp' && !m.red && m.label === label) rt.unmark(m.id);
}

export const depthOn = (rt) => !!(rt.flags.dp && rt.flags.dp.on);
export const depthMem = (rt) => (rt.flags.dpMem = rt.flags.dpMem || {});

const ringHook = (own) => (r, t, key) => { if (own) own(r, t, key); depthRingDone(r, t); };   // 12/19 F44：戦を閉じ込めない包み（下の depthStart）
export function depthStart(rt, ctx, steps, done) {
  const F = rt.flags;
  F.dp = { ctx, steps: steps.filter(Boolean), i: -1, on: true, done, mem: depthMem(rt) };
  // K473（kaito 11/20「行き先の地面に白い丸。着いたら丸が消えて、その任務は済み」）：段の行き先の白い丸（goal_ring.js）に入ったら、
  //   移る段（move）の一行をその場で済にする。戦が自前の口を持つ時はそちらを先に呼ぶ（11/20 クラウド k365-cloud-03）
  if (rt.def && !rt.def._dpRingHooked) {
    const own = rt.def.goalRingDone;
    // 12/19 F44（?f44leak=1）：この包みを depthStart の中で作ると、閉包がこの場の変数（初めてこの定義で遊んだ戦の rt・ctx・steps）を掴み、
    //   定義（頁の間ずっと生きる）と一緒に、遊んだ戦の種類ごとに一戦ずつ戦が残り続けた（同じ頁の五戦続けの写し：__game.hud.tugMonBattle＝def → goalRingDone の閉包 → rt）。
    //   戦を掴まない作り手（ringHook）で作る。呼ぶ物と順は同じ
    rt.def.goalRingDone = F44LEAK ? ringHook(own) : (r, t, key) => { if (own) own(r, t, key); depthRingDone(r, t); };
    rt.def._dpRingHooked = true;
  }
  if (ctx.preAll && !DP_PRE_OFF && !F._dpPre) rt.after?.(0.5, () => depthPreSteps(rt, ctx, F.dp.steps, Math.max(0, F.dp.i) + 1));
  nextStep(rt);
}
// 12/15 kaito「突然敵が生まれるのはやめて、ちゃんと布陣図通りに布陣」：ctx.preAll の戦（城の内に奥が無い持ち場＝佐和山など）は、
//   後の段（激突）の敵と新手を開戦の時から持ち場に置き、伏せて待たせる（preFoes）。段が来たら同じ名の組を起こす（spawnFoes の preByName）。
//   本物の兵の枠に余りが無くなったら、そこから先は前の通り段で出す（重さを守る）。?k1215dp=0 で前
const KATA_PRE = typeof location !== 'undefined' && /[?&]kata1227=1(&|$)/.test(location.search) && /[?&]kata1227pre=1(&|$)/.test(location.search);   // kata_1227.js の KATA_PRE と同じ（手で書いた戦の道に読み込みを足さないため字で見る）
const DP_PRE_OFF = typeof location !== 'undefined' && /[?&]k1215dp=0/.test(location.search);
export function depthPreSteps(rt, ctx, steps, from = 0) {
  const F = rt.flags; if (DP_PRE_OFF || F._dpPre) return;
  const D = { steps: (steps || []).filter(Boolean) };
  const by = F._dpPre = new Map(), cap = realCapOf(rt.def) - 30;
  const live = () => { let n = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct && !u.group?._fjR) n++; return n; };   // 布陣の塊（_fjR）は自分の上限で減る（伊賀の igaEnemy と同じ数え）
  for (let i = from; i < D.steps.length; i++) {
    const o = D.steps[i]?._o; if (!o) continue;
    let at = null; try { at = typeof o.at === 'function' ? o.at(rt, {}) : o.at; } catch (e) { at = null; }
    if (!at) continue;
    const specs = [];
    try { for (const sp of o.foes?.(rt, {}) || []) specs.push(sp); } catch (e) { /* その段は前の通り */ }
    let later = []; try { later = typeof o.later === 'function' ? o.later(rt, {}) : o.later || []; } catch (e) { later = []; }
    for (const w of later) { try { for (const sp of w.foes?.(rt, {}) || []) specs.push(sp); } catch (e) { /* 前の通り */ } }
    for (const sp of specs) {
      if (!sp || !sp.name || sp.adopt || sp.spawnVia || by.has(sp.name) || !sp.list) continue;
      const n = sp.list.reduce((a, q) => a + Math.round((q.n || 0) * ((q.type === 'ashigaru' || q.type === 'gun' || q.type === 'bow') ? (sp.scale ?? ctx.scale ?? 1.7) : 1)), 0);
      // 枠に余りが無い時は組頭（一番目の一人）だけ本物で持ち場に置き、残りは段が来た時に同じ所で本物にする（遠くは軽く・近くで本物の決まり）
      const lite = live() + n > cap;
      if (lite && live() + 2 > cap) return;
      const g = preFoes(rt, ctx, at, lite ? { ...sp, list: [{ ...sp.list[0], n: 1 }], scale: 1 } : sp);
      if (g) { by.set(sp.name, g); if (lite) g._preRest = { sp, first: sp.list[0] }; else if (KATA_PRE) g._preN0 = g.count; }
    }
  }
}
const K1223HA_OFF = /[?&]k1223ha=0/.test(globalThis.location?.search || '');
function depthRingDone(rt, t) {
  const D = rt.flags.dp, C = D?.cur;
  // K473（11/30 kaito2 毎時二・act bot 118 の多く＝持ち場で「行って守れ」のまま）：守る段（hold）の持ち場の丸に着いたら、
  //   持ち場のピンを外して▼を寄せ手へ渡し、右上の表の行を着いた印に。守りの数え（C.inT）と囲い（zone）はそのまま
  if (D?.on && C && C.s.kind === 'hold' && C.at && !C.ringArr && !C.cue?.mk && Math.hypot(t.x - C.at.x, t.z - C.at.z) <= 3) {
    // 12/23 クラウドさ（K717 木崎原の写真：③林の間で向き直って伏兵を待つ間、右上が次の④「川辺の道で、休む伊東の弓を討つ」になっていた。
    //   今福・真田丸も戦ごとに goalArrOff で止めていた同じ根）：守る段は着いても右上の行を進めない（守り終えた時に段の進みで済になる・?k1223ha=0 で前）
    C.ringArr = true; rt.unmark('dp'); if (K1223HA_OFF) dpArrivedRow(rt, C); return;
  }
  // K1486 の続き（12/27）：道の角を順に通る移る段（okawachi/k15ord.js viaMove）で、今の向かう先が途中の角（C.W）の間は、角の丸に触れても着いた事にしない
  //   （印を角へ立てると、一つ目の角（26,5）で「着いた」になり、阿坂の坂の口（34,38）へ行かないまま迎え撃つ段が始まった）
  if (C && C.W && C.at === C.W && C.P) return;   // C.P は 既定で入（kaito 12/29 K1794・?k1756o2=0 で前）立つ（既定は前）
  if (!D?.on || !C || C.s.kind !== 'move' || !C.at || C.arr || Math.hypot(t.x - C.at.x, t.z - C.at.z) > 3) return;
  // K1497（12/25 クラウド 佐和山の持ち主）：noCheck の移る段は、行き先の丸に触れた時も〔済〕と右上の印を出さない（前は丸の口だけ noCheck を見ず印が出た）
  if (C.s.noCheck) { C.arr = true; C.arrT = rt.t - C.t0; rt.unmark('dp'); rt.unzone('dp'); return; }
  C.arr = true; C.arrT = rt.t - C.t0; rt.unmark('dp'); rt.unzone('dp'); markDone(rt, C);
  dpArrivedRow(rt, C);
}
// 右上の段の表の今の行も済の印へ（goals5.js goalsArrived。呼び名が合う時だけ）
function dpArrivedRow(rt, C) {
  const o = (rt.objectives || []).find((x) => x.id === 'dp');
  try { goalsArrived(rt, [o?.text, C.s?.label, C.label]); } catch (e) { /* 表の無い戦 */ }
}

// 途中の保存から続ける時（battle_checkpoint.js の resumeSteps）：今の段を捨て、k 番目の段の始まりへ飛ぶ（前へは戻らない）
export function depthJump(rt, k) {
  const D = rt.flags.dp;
  if (!D || !D.on || !(k > D.i)) return;
  D.i = k - 1;
  nextStep(rt);
}

// 途中の保存（K363）：段の流れの番号を段として記録し、続ける時は飛ばした段の終わりの出来事（resumeEnd＝各段の onEnd・rest の fn）を音もなく起こして k 番目へ飛ぶ。
//   戦の定義に  checkpointStep: depthCheckpointStep,  resumeSteps: depthResumeSteps,  を足す（段の流れを begin() で始める戦用）
export const depthCheckpointStep = (rt) => { const D = rt.flags.dp; return D && D.on ? D.i : -1; };
export const depthResumeSteps = Array.from({ length: 14 }, (_, i) => i + 1).map((k) => [k, function (rt) {
  if (!rt.flags.dp && this.begin) this.begin(rt);
  const D = rt.flags.dp;
  if (!D || !D.on || k >= D.steps.length) return;
  for (let j = D.i; j < k; j++) D.steps[j]?.resumeEnd?.(rt, D.mem, true);
  depthJump(rt, k);
}]);

// 12/27 クラウド kinome（越前 1900：最後の段『府中へ退く一揆勢の後ろを追い散らせ〔済〕』が 583→803秒 右上に残った）：
//   段の列が尽きると次の札が来ないので、最後の段の〔済〕が戦の終わりまで残っていた。列が尽きた時に〔済〕の dp の行を六秒後に下げる。
//   次の段が dp の行を使わない時（越前 2117：段の列の後ろの『侍大将を討て』の段が別の行で、511→814秒〔済〕が残った）も同じ。
//   六秒の間に同じ行が次の札で使われた（text が替わった・済でなくなった）時は触らない。全戦に効く一か所。?k1227dpe=0 で前
const K1227DPE_OFF = /[?&]k1227dpe=0\b/.test(globalThis.location?.search || '');
function dpEndClear(rt) {
  const o = (rt.objectives || []).find((x) => x.id === 'dp');
  if (!o || !rt.after) return;
  const text = o.text;
  rt.after(6, () => { if (rt.objectives?.includes(o) && o.state === 'done' && o.text === text) rt.objRemove('dp'); });
  const tm = rt.timers?.[rt.timers.length - 1]; if (tm) tm.keepEp = true;   // 逆寄せの預け（k780_jikan.js epStash）に掛けない
}
function nextStep(rt) {
  const D = rt.flags.dp;
  D.i++;
  const s = D.steps[D.i];
  if (!s) { D.on = false; D.cur = null; rt.unmark('dp'); rt.unzone('dp'); if (!K1227DPE_OFF) dpEndClear(rt); if (D.done) D.done(rt, D.mem); return; }
  if (s.skip && s.skip(rt, D.mem)) { nextStep(rt); return; }
  // K1489：本人の手で進む分だけ延びた戦は、十五分を過ぎたら続きの段（moreSteps）を最後の一つだけにする（金ヶ崎：退き口の後の六戦で二十五分になった）。?k1489=0 で前
  // F24（?f24tobi=1・既定は切・司令塔 12/27「任務は本人がやらないと進まない」kaito 12/06）：十五分で続きの段を飛ばすと、本人が何もしないのに段が消える（稲葉山 10→7）。
  //   旗の時は十八分（12〜18 分の上の端）までは段を飛ばさず、十五分を過ぎた続きの段の休み（rest・本人の手の要らない立て直し）だけを四秒に詰める。十八分を過ぎたら前の K1489 と同じ
  const tobi = F24TOBI && rt.flags.k652m === 'on' && rt.t > 900;
  if (K1489 && rt.flags.k652m === 'on' && rt.t > (F24TOBI ? 1080 : 900) && D.i > 0 && D.steps.slice(D.i + 1).some((q) => q.kind !== 'rest')) { nextStep(rt); return; }
  if (tobi && s.kind === 'rest' && !s._f24tobi) { const s0 = s, s2 = Object.create(s0); s2._f24tobi = true; s2.max = Math.min(s0.max ?? 5, 5); s2.tick = function (rt2, C, m, c, el) { return el >= 4 || s0.tick.call(this, rt2, C, m, c, el); }; D.steps[D.i] = s2; nextStep2(rt, D, s2); return; }
  nextStep2(rt, D, s);
}
function nextStep2(rt, D, s) {
  if (!K1227DPE_OFF) dpEndClear(rt);
  D.cur = { s, t0: rt.t, groups: [], goal: null, k0: rt.stats?.kills || 0, specs: [] };
  s.start(rt, D.cur, D.mem, D.ctx);
}

const V1NOKORI = !/[?&]v1nokori=0(&|$)/.test(globalThis.location?.search || '');
export function depthTick(rt, dt) {
  // 味方が数人まで減ったら、新手の組が追いつく（立ちっぱなしで全員が倒れる流れにしない。A029）
  if (!rt.def.noReinforcements && rt.t > 60 && !rt.over && rt.t - (rt._rfT ?? 0) > 4) {
    rt._rfT = rt.t;
    let n = 0;
    for (const u of rt.army.units) if (u.alive && u.team === 0 && !u.isPlayer && u.type !== 'dummy' && u.type !== 'porter') n++;
    if (n < 8 && (rt._rfN || 0) < 3 && rt.t - (rt._rfLast ?? -99) > 40) {
      rt._rfN = (rt._rfN || 0) + 1; rt._rfLast = rt.t;
      const p = rt.player.u.pos;
      allyGroup(rt, { name: '新手の足軽', anchor: { x: p.x, z: p.z + 14 }, facing: 0, order: 'follow', aggro: 12, width: 10, morale: 90 }, [{ type: 'ashigaru', n: 8 }]);
      rt.say('足軽', '新手が追いついたぞ！　お頭、もう一押しじゃ', 3);
    }
  }
  const D = rt.flags.dp;
  if (rt.over && D?.cur?.cue) cueOff(rt, D.cur);   // 戦が終わる時に寄せ手の印を残さない
  if (!D || !D.on || !D.cur || rt.over) return;
  const C = D.cur, s = C.s, el = rt.t - C.t0;
  if (needsHand(rt, s) || needsMark(rt, s)) markHand(rt, C);   // 本人の手は段の tick（中で depthDid を呼ぶ）より先に見る
    if (D.ctx.k1473 && (s.kind === 'fight' || s.kind === 'hold')) { k1473Walk(rt, C, dt, D.ctx.k1473.adopt); if (D.ctx.k1473.with && D.ctx.friends && k1473With(rt, C, D.ctx.friends(rt))) { C.k14hold = false; sendFriends(rt, D.ctx, C.at, s.kind === 'hold' ? 'hold' : 'attack'); } }
    const lel = el - (C.back || 0) - (C.k14walk || 0);   // 段の打ち切りの時計（時切れ負けのやり直しの後は始めから。battle_retry.js depthRetryClock。K1473 の戦は場へ着くまでの秒も引く）
  // 12/30 クラウド aimi v1（K1756-126・紙 docs/specs/k1756_126_1230.md）：K1489 が「本人の働きがまだ足りない」と寄せた残りの組（T.moreG）を、段を済みと見た戦の側が同じコマに
  //   「残兵は退け」（order retreat・士気 0）で帰していた。本人は一人も討てず、佐和山③は十二組続けて退いて 931 秒の刻切れの負け。寄せてから七十秒は、戦の側の退きをその組だけ受けない（?v1nokori=0 で前）
  const mg = V1NOKORI && C.k89 ? C.k89.moreG : null, mgOk = !!mg && mg.count > 0 && !mg.routed && mg.order !== 'retreat' && mg.order !== 'flee' && rt.t - C.k89.moreAt < 70;
  const mgO = mgOk ? mg.order : '', mgM = mgOk ? mg.morale : 0, mgN = mgOk ? mg.noRout : false, mgD = mgOk ? mg.dest : null, mgF = mgOk ? mg.focus : null, mgA = mgOk ? mg.onArrive : null;
  mawariTick(rt, C);   // 01/01：山の袋で止まった段の敵に回り道を渡す（?k0101mw=0 で前）
  let fin = s.tick(rt, C, D.mem, D.ctx, el, dt);
  if (mgOk && !mg.routed && (mg.order === 'retreat' || mg.order === 'flee')) { mg.order = mgO; mg.morale = mgM; mg.noRout = mgN; mg.dest = mgD; mg.focus = mgF; mg.onArrive = mgA; C.k89.modoshi = (C.k89.modoshi || 0) + 1; }
  if (!fin && !s.noTask && D.ctx.k1473 && s.kind === 'fight') fin = C.k14few = C.k14few || k1473Few(rt, C, el, heads(C.groups));   // K1473：遠くに引っ掛かった残り一、二人を待って刻限で負けない
  const fin0 = fin;   // 段そのものの済み（敵が尽きた等）。下の刻限の切りと分ける（12/11）
  // AY5：自分が動かなくても物語は進む。止まって二十秒で味方の組が段の目当てへ攻め出し、四十五秒止まったままなら（目標は果たせなくても）次の段へ移る
  const pp = rt.player.u.pos, ip = (rt._idleP ||= { x: pp.x, z: pp.z, t: rt.t });
  // 持ち場を守る下知での待機は、戦の側が指定した時だけ放置から外す。
  if (Math.hypot(pp.x - ip.x, pp.z - ip.z) > 6 || D.ctx.idleWait?.(rt, C)) { ip.x = pp.x; ip.z = pp.z; ip.t = rt.t; }
  const idle = rt.t - ip.t;
  if (K1225HI) holdCue(rt, C, s, idle);
  // K780：本人が段の場（at の四十四m 内）に居た秒
  // kaito 12/11（kaito_play_1211.md 17「自分は何もしていないのに任務が済む」）：立ち始めの所が段の場の四十四m 内だと、立つだけで斬り合いの段が「場を保った」で済んでいた
  //   （道明寺の小松山など）。二十秒より長く一歩も動かず刃も振らない間は数えない（?k1211_17=0 で前）
  if (C.at && Math.hypot(pp.x - C.at.x, pp.z - C.at.z) < 44 && (K1211_OFF || idle < 20 || rt.player.u.swing)) C.nearT = (C.nearT || 0) + dt;
  // 12/12 20:35 UTC クラウド 山中城の持ち主（せっかち bot --mobile 590秒〔失〕：続きの段「三島へ落ちて行く城兵」は寄せた組が本人へ寄せる（hunt）ので、
  //   本人は出た所（45,-38）の五十m 外で組と十一m で渡り合っていたのに、場（at の四十四m）に数えられず K780 の打ち切りで負けた）：
  //   斬り合いの段は、段の組の生きた兵の二十五m 内に（動くか刃を振って）居た秒も場に数える。?k1212dpnear=0 で前
  else if (s.kind === 'fight' && !K1212DPN_OFF && (idle < 20 || rt.player.u.swing) && C.groups?.length) {
    let hit = false;
    for (const g of C.groups) { if (!g || !g.count || g.routed) continue; for (const u of g.units) if (u.alive && !u.gone && Math.abs(u.pos.x - pp.x) < 25 && Math.abs(u.pos.z - pp.z) < 25 && Math.hypot(u.pos.x - pp.x, u.pos.z - pp.z) < 25) { hit = true; break; } if (hit) break; }
    if (hit) C.nearT = (C.nearT || 0) + dt;
  }
  // K1489：自前の数え方の持ち場の段（realHold）で、槍列が押し出して持ち場から四十〜五十m 先で寄せと斬り合った秒を数える（三方ヶ原：九百秒 戦って「守った」が 0〜9 秒のまま打ち切り）
  if (K1489 && s.kind === 'hold' && s.real89 && (idle < 20 || rt.player.u.swing) && !(C.near89At > rt.t)) {
    C.near89At = rt.t + 0.5;
    for (const g of C.groups || []) if (g?.count && !g.routed && g.units.some((u) => u.alive && !u.gone && !u.fleeing && Math.abs(u.pos.x - pp.x) < 20 && Math.abs(u.pos.z - pp.z) < 20)) { C.near89 = (C.near89 || 0) + 0.5; break; }
  }
  // kaito 12/11（kaito_play_1211.md 19・43「任務の相手が近くにいない」）：本人が遅れている間に味方が段の敵を討ち尽くすと、斬り合いの段は相手が0人のまま
  //   「討った二人」も「場に居た秒が段の半分」も満たせず、刻限の無い戦では十八分の打ち切りまで止まった（道明寺①：五分遅れて着いても「斜面の後藤の鉄砲組を破れ 13/14」のまま・敵0人）。
  //   段の敵が尽きた後に本人が段の場（四十四m 内）へ自分の足で来て十秒いれば、場を取ったと数えて次へ（立ったままの本人は数えない）。全戦共通・?k1211_clear=0 で前
  if (!K1211C_OFF && fin0 && s.kind === 'fight' && C.at && Math.hypot(pp.x - C.at.x, pp.z - C.at.z) < 44 && idle < 20) C.clearT = (C.clearT || 0) + dt;
  // 12/23 15:00 UTC クラウド 木津川口（徳川編）の持ち主（act bot --mobile 描かず 1432・1442 の〔失〕二本：段の組が本人の所〔持ち場のピン〕へ寄せて来て、本人が立ったまま
  //   刃を振って斬り合ううちに味方が組を崩し切ると、本人は既に二十秒その場に居たので上の「自分の足で来て十秒」が数えられず、敵の居ない持ち場に立ったまま刻限で負けた）：
  //   場（四十四m 内）で二十秒内に刃を振っていた本人は、組が崩れた後も場の秒に数える（何もせず立っていた本人は前の通り数えない）。全戦共通・?k1223clr=0 で前
  if (rt.player.u.swing) C.swT = rt.t;
  else if (!K1223CLR_OFF && !K1211C_OFF && fin0 && s.kind === 'fight' && idle >= 20 && C.at && rt.t - (C.swT ?? -99) < 20 && Math.hypot(pp.x - C.at.x, pp.z - C.at.z) < 44) C.clearT = (C.clearT || 0) + dt;
  // 12/23 20 UTC クラウドせ（act bot --mobile もしも編 本能寺 143秒★★「行き先の印『持ち場』に着いても6秒なにも起きない」・前の回も128・696秒）：
  //   段の組を味方が先に崩し切った後、本人が K1219CLR の「持ち場」のピンへ歩いて来て十秒（上の clearT）を数える間、任務の下の字は「敵 n／n人」のまま変わらず、
  //   着いても何が要るか分からなかった。数えている間は「場を固める あと n秒」を出す（一秒ずつ減る）。全戦共通・?k1223clr2=0 で前
  if (!K1223CLR2_OFF && !K1211C_OFF && fin0 && s.kind === 'fight' && C.at && (C.clearT || 0) > 0 && (C.clearT || 0) < 10 && !C.timeout && !(s.needAct && !SAIGO9_OFF && !SAIGO10_OFF && !K780_OFF && !K1489 && !C.acted)) rt.objProgress('dp', `場を固める あと${Math.max(1, Math.ceil(10 - C.clearT))}秒`);
  // 12/08 K780 係：行き先の段は、その時の居場所でなく、段の間に行き先の手前（r＋15m）に居た秒を数える（稲葉山：入口曲輪の十一m 手前で矢を受け、手当てに三十一m 退いた所で時が切れ、居た事が消えて負けた）
  if (C.at && Math.hypot(pp.x - C.at.x, pp.z - C.at.z) <= (s.r || 8) + 15) C.closeT = (C.closeT || 0) + dt;
  if (!fin && s.idleAdvance !== false && idle >= 20 && !C.nudged) {
    C.nudged = true;
    const go = C.goal || C.at;
    // 段の目当ての四十歩内に敵がいない時（持ち場を守る段など）は攻め出させない（敵の無い所で attack のまま立つ。11/6 三方ヶ原）
    const foeNear = go && rt.army.units.some((o) => o.alive && o.team !== rt.player.u.team && !o.isStruct && !o.civ && (o.pos.x - go.x) ** 2 + (o.pos.z - go.z) ** 2 < 1600);
    // 11/28 クラウド 紀州の持ち主：組を皆同じ一点へ向けると着いた所で一つに重なって止まった（千石堀 627秒 筒井の十五人）→sendFriends と同じく組ごとに六歩ずつ横へずらす
    if (go && foeNear && D.ctx.friends) { const fr = D.ctx.friends(rt).filter((g) => g && g.count && !g.routed); fr.forEach((g, i) => { const k = i - (fr.length - 1) / 2; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 40); g.anchor = { x: go.x + k * 6, z: go.z + (i % 2) * 5 }; }); }
  }
  // K492（kaito 11/20 関ヶ原「敵がいても攻めてこない」・11/28 kaito2 毎時二）：K712 で 120m 先に立てて歩かせた寄せが、着く前に段の上限で
  //   退かされ、一度も斬り合わずに帰った（関ヶ原 段A の三度目の押し返し 22人：190秒に出て200秒の上限で退いた）。上限は、行軍中の寄せが
  //   着いて二十五秒斬り合うまで待つ（行軍は出てから六十秒まで・止まって四十五秒の先送りも同じ）
  const k712Grace = (C.groups || []).some((g) => g && g.count >= 4 && !g.routed && (g._k712Walk && (rt.t || 0) - (g._k712At ?? -1e9) < 60 || (g._k712BackAt != null && (rt.t || 0) - g._k712BackAt < 25)))
    || !!(D.ctx.k1473 && (s.kind === 'fight' || s.kind === 'hold') && Number.isFinite(s.limit) && !depthDid(rt, C, s) && k1473Grace(rt, C, lel, s.limit));   // K1473：本人の働きがまだ足りず、持ち場で敵を待つ・斬り合っている間は上限から六十秒まで待つ（足りていれば上限で次へ＝長引かない）
  // K1489：段の進みは本人の働きだけで決める（k1489_task.js）。realHold・rest・pick・戦ごとの段は前のまま
  if (K1489 && !s.noTask && (s.kind === 'fight' || s.kind === 'move' || s.kind === 'hold' && !s.real89)) {   // noTask：戦の側が済みを決める段（根白坂の忠隣）
    // 12/26 18:55 UTC クラウド 手取川の一時間の持ち主（act bot 1711・1719：段4『退き道の旗』が 390〜430秒続いた）：手取川の持ち場（tedoHold）は波を C.waves から抜かず
    //   C.waveIdx で数えるので、波を出し切っても「まだ来る寄せ」が真のまま＝本人が務めを果たしても段が閉じず、負けの刻（420秒）でだけ進んでいた。
    //   C.waveIdx を持つ段は残りの波を waves.length − waveIdx で数える（waveIdx を持たない戦は前のまま）。?k1226tdmore=0 で前
    const wLeft = C.waveIdx != null && !K1226TDM_OFF ? (C.waves?.length || 0) - C.waveIdx : C.waves?.length;
    const more = !!(C.later?.length || C.pend?.length || s.kind === 'hold' && wLeft > 0);
    let r = taskStep(rt, C, s, el, k712Grace ? 0 : dt, fin0, more, dt);
    if (r === 'more') r = task89More(rt, C, D.ctx) ? '' : fin0 && (C.clearT || 0) >= 10 ? 'go' : '';
    if (r === 'lose') { task89Log(rt, C, 'lose'); depthLose(rt, C); return; }
    if (r !== 'go') return;
    C.timeout = false; task89Log(rt, C, fin0 ? 'fin' : 'did');
    // 共通の決めで守ったと認めた段は、戦の側の秒（end の「守れたか」）も満たす。満たさないと段は進むのに「守れず」と残り、後の筋（大河内の和睦・金ヶ崎の退き口）が始まらなかった
    if (s.kind === 'hold' && C.k89?.ok) C.inT = Math.max(C.inT || 0, s.dur89 || s.dur || 40);
    if (s.end) s.end(rt, C, D.mem, D.ctx);
    if (D.ctx.leave89) k1473Leave(rt, C.groups);   // 12/30 kyou6：K1489 の道は下の退かせを通らず、済んだ段の敵が残って追い続けた（岡本：四十m 内に残り五十八人・味方三人）。書いた戦だけ
    nextStep(rt); return;
  }
  // K780（kaito 12/06「ミッション何もしなくても進んでしまう…よくない」）：止まって四十五秒で次の段へ移す AY5 の先送りはやめた（?k780off で前の通り）
  if (K780_OFF && !fin && s.idleAdvance !== false && idle >= 45 && el > 60 && rt.t >= (rt.missionDangerUntil || 0) && !k712Grace) { C.timeout = true; fin = true; }
  // 保険：どの段も、長引けば時間切れで次の段へ（斬り合いの段は AB の新手が尽きるまで待つので、七分まで延ばす）
  //   limit：戦の側が段の長さの上限を決めた時はそれを使う（関ヶ原は段が五つ重なり、七分ずつ延びると15分を超えた。11/8）
  if (!fin && lel > (s.limit ?? (s.kind === 'fight' || s.kind === 'hold' ? Math.max(s.max, AB_LIMIT) : s.max)) && rt.canFailMission() && !k712Grace) { C.timeout = true; fin = true; }
  // 11/17 K358 iMac n-kwatch：戦の側が段の上限（limit）を決めた時は、本人が戦っていない間（canFailMission が偽）も上限で進める。
  //   伏見城で上限150秒の段が、本人が敵から離れている間は四分（下の240）まで延び、戦が十八分の打ち切りで失敗していた
  if (!fin && s.limit != null && Number.isFinite(s.limit) && lel > s.limit && !k712Grace) { C.timeout = true; fin = true; }
  // 12/05 15:40 UTC クラウド 雑賀の持ち主（K582）：s.hardLimit の段は行軍中の寄せの猶予（k712Grace）を待たず上限で切る（続きの段の上限三十秒が、十二秒目に百二十m 先から歩く後の寄せの猶予で八十二秒に延びた・act bot 1459）
  if (!fin && s.hardLimit && s.limit != null && Number.isFinite(s.limit) && lel > s.limit) { C.timeout = true; fin = true; }
  // 11/9 徳川C（見回り）：戦ごとの待ち（本人が段の場へ着く・本人が戦う・limit = Infinity）で、段が十八分の打ち切りまで止まる戦が多かった
  //   （bot 中学生：伏見・道明寺・河田米野・根来寺・一宮城など）。どの段も七分（AB_LIMIT）を越えたら、味方の働きで段が済んだとみなして先へ進める。
  //   s.noHardCap で戦の側が外せる
  //   本人がその段で戦っていない（canFailMission が偽）時は四分で進める。戦っている時は七分まで待つ
  if (!fin && !s.noHardCap && lel > (rt.canFailMission() ? AB_LIMIT : 240)) { C.timeout = true; fin = true; }
  // saigo9（12/25）：勝った後の続きの最後の斬り合い（s.needAct・tokugawa_more.js が印を付ける）は、刻限が四十五秒や三十秒と短く、下の
  //   「一分に満たない段は先へ」で、本人が何もしなくても刻が来れば勝ちになった。刻が来ても本人がまだ何もしていなければ、負けにせず進めずに待つ
  //   （その後に味方が敵を尽くしても同じ）。した時は今までの流れへ（待った段は一分を越えていても負けにしない）。敵が尽きた場では
  //   刃を一度振るか、戦で討った本人が十歩歩けば済む（七尾 b_u11_nanao.js と同じ見分け）。?saigo9=0 で前
  // saigo10（12/25）：上は刻限を過ぎた時だけ待ったので、刻限の前に味方が敵を尽くすと、本人が立っているだけで場の秒（nearT・clearT）が足りて済んだ
  //   （今福・桶狭間を始めから流して出た）。刻限の前でも、本人が何もしていなければ済ませない。した後は前の流れ（刻限・場の秒）のまま。
  //   敵が尽きた場には「持ち場」の印を出し、戦で一人も討っていない本人も、段に入った所から歩いてそこへ着けば済む。?saigo10=0 で前
  if (s.needAct && !SAIGO9_OFF && !K780_OFF) {
    let acted = actedIn(rt, C);
    if (!acted && !SAIGO10_OFF && atPost(rt, C)) acted = C.acted = true;
    if (!SAIGO10_OFF) {
      // need_cue（12/25）：刻限・敵はそろい本人の働きだけを待つ間は共通の知らせ。印へ歩いて着けば済み（?k1226nc=0 で出ない）
      if (!acted && rt.ncWalked === ncKey(D, C)) acted = C.acted = true;
      // 待たせた後に本人がした時は、段の替わり目の見張り（k780_guard.js・手を三秒触れたか）が「一人も討たず」の負けにしない
      if (C.held && acted && rt._k780) rt._k780.act = Math.max(rt._k780.act || 0, 3);
      if (!acted && (fin || C.waited)) { postMark(rt, C); needMe(rt, ncKey(D, C), C.at || C.post || C.actP, s.lbl || s._o?.label || '持ち場', null, !!(C.later?.length || C.pend?.length), null, C.post)?.push(...C.groups); }
      if (!acted && (fin || C.waited)) { C.held = true; postMark(rt, C); if (!(C.timeout || s.limit != null && lel > s.limit)) return; }
    }
    // 味方が先に敵を尽くした時は C.timeout が立たないまま下の K1211T が刻限で立てて進めるので、刻限を過ぎたかはここでも見る（今福の act bot で出た）
    if (fin && !acted && (C.timeout || s.limit != null && lel > s.limit)) C.waited = true;
    if (C.waited) {
      if (!acted) { C.timeout = false; return; }
      // 待った後に刃を一度振って済ませた本人を、段の替わり目の見張り（k780_guard.js・手を三秒触れたか）が「一人も討たず」の負けにしない（今福で勝ちと同時に負けが出た）
      if (rt._k780) rt._k780.act = Math.max(rt._k780.act || 0, 3);
      C.timeout = true; if (s.end) s.end(rt, C, D.mem, D.ctx); nextStep(rt); return;
    }
  }
  // K780：段は本人がその任務をした時だけ進む（敵を討った・場所に着いた・持ち場で守った）。本人が何もしないまま
  //   味方の働きや刻で段が済みそうな時は進めず待ち、時の打ち切りが来たら次の段へ移さず負けにする
  if (fin && !K780_OFF && !depthDid(rt, C, s)) {
    // 12/11 クラウド lucid（kaito_play_1211 の 28「敵が居ないのに任務が終わらない」・千石堀の続きの段 574→1080秒）：寄せた組を味方が先に崩し切ると、
    //   本人が二人討っていない・場に半分居ない時は「待ち」のまま、上の時の打ち切り（!fin の時だけ見る）にも掛からず、敵の居ない場で十八分の打ち切りまで止まって負けた。
    //   寄せた組が皆崩れた後は、本人が一人でも討ったか場に十秒居れば済み。どちらも無ければ段の上限で打ち切る（前の決まり通り負け）。?k1211t=0 で前
    let ok = false;
    if (!C.timeout && !K1211T_OFF && (s.kind === 'fight' || s.kind === 'hold')) {
      const gs = C.groups || [];
      if (C.k14few || gs.length && gs.every((g) => !g || !g.count || g.routed)) {   // C.k14few（K1473）：残り一、二人も崩れた後と同じに見る
        if (((rt.stats?.kills || 0) - (C.k0 || 0) >= 1 || (C.nearT || 0) >= 10 || (C.inT || 0) >= 10) && handOk(rt, C, s)) ok = true;
        else {
          // 12/19 20:15 UTC クラウド 小牧の持ち主（act bot --mobile 1932 の820秒：味方が段の組を崩し切った後、本人が段の場の「持ち場」のピン〔K1219CLR〕へ歩いて着いた六秒後に
          //   段の上限六十秒が来て「持ち場の務めを果たせず」で負けた＝ピンの通りに着いても十秒居る前に切れた）：場の四十四m 内に自分の足で着いて十秒（K1211C）を数えている間は、上限から十五秒まで待つ。全戦共通・?k1219arr=0 で前
          const lim = s.limit != null && Number.isFinite(s.limit) ? s.limit : AB_LIMIT;
          const arriving = !K1219ARR_OFF && C.at && Math.hypot(pp.x - C.at.x, pp.z - C.at.z) < 44 && idle < 20 && (C.clearT || 0) < 10 && lel < lim + 15;
          if (lel > lim && !arriving) C.timeout = true;
        }
      }
    }
    if (ok) { /* 済み */ } else
    if (!C.timeout) { fin = false; if (!handOk(rt, C, s)) C.handWait = true; }
    // 一分に満たない短い刻の段（筋書きのつなぎ・本能寺の辻の三十秒）は、遠くから着けない本人を負けにせず先へ（負けは一分以上の段だけ）
    else if ((rt.t - C.t0) >= 60) { depthLose(rt, C); return; }
  }
  if (fin) {
    // 本人の手を待って済ませた段：替わり目の見張り（k780_guard.js）が「一人も討たず」の負けにしない（saigo9 と同じ）
    if (C.handWait && rt._k780) rt._k780.act = Math.max(rt._k780.act || 0, 3);
    task89Log(rt, C, C.timeout ? 'time' : 'fin');
    if (needsMark(rt, s) && !C.hand) rt.objRemove('dp');   // 本人が何もしなかった段は、時で進むが済の印は付けない
    if (s.end) s.end(rt, C, D.mem, D.ctx);
    if (D.ctx.k1473 || D.ctx.leave89) k1473Leave(rt, C.groups);   // K1473：済んだ段の敵の残りは退く（leave89：書いた戦も。消さない・走って去るだけ）
    nextStep(rt);
  }
}
// K1489：段ごとの記録（種・秒・本人が討った数・場に居た秒・済み方）。確かめの道具（tools/k1489_flow.mjs）が読む
function task89Log(rt, C, how) {
  const k = C.s?.kind; if (k !== 'fight' && k !== 'hold' && k !== 'move') return;
  (rt.flags.k1489Log || (rt.flags.k1489Log = [])).push([rt.flags.dp?.i, k, Math.round(rt.t - C.t0), (rt.stats?.kills || 0) - (C.k0 || 0) + (C.k89?.assist || 0), Math.round(k === 'hold' ? C.inT || 0 : C.nearT || 0), how, C.arr ? 1 : 0, C.k89?.extra || 0]);
}
// K1489：味方が段の寄せを崩し切り、本人の働きがまだ足りない時、同じ家の残りの組を段の場の外から本人へ寄せる（三度まで）
function task89More(rt, C, ctx) {
  const T = C.k89; let sp0 = C.specs?.[C.specs.length - 1];
  // K1756-65（12/29）：終わりの寄せが弓・鉄砲だけの段（長島の堤：葦の鉄砲三人）は、「残り」も遠くで撃つだけで本人の前へ来ず味方に討たれ、討つ数が永久に満ちなかった。一度寄せても足りない時は、同じ段の槍・刀の寄せの家から出す。?k1756mw=0 で前
  const maeni = (sp) => sp?.list?.some((q) => q.type !== 'gun' && q.type !== 'bow' && q.type !== 'busho' && !q.o?.name && !q.o?.invuln);
  if (MAWARI && T.extra > 0 && sp0 && !maeni(sp0)) sp0 = [...C.specs].reverse().find(maeni) || sp0;
  if (rt.t - (T.moreAt ?? -99) < 20) return true;
  // 前に寄せた組がまだ歩いて来る間（七十秒まで）は、次を重ねて出さない
  if (T.moreG && T.moreG.count && !T.moreG.routed && rt.t - T.moreAt < 70) return true;
  if (!sp0 || T.extra >= ((rt.stats?.kills || 0) - (C.k0 || 0) + (T.assist || 0) > 0 ? 3 : 30)) return false;   // 一人も討っていない間は、負けの刻まで寄せ続ける
  T.extra++; T.moreAt = rt.t;
  const list = (sp0.list || []).filter((q) => q.type !== 'busho' && !q.o?.name && !q.o?.invuln).slice(0, 2).map((q) => ({ ...q, n: Math.max(3, Math.min(5, q.n || 3)) }));
  if (!list.length) return false;
  const from = sp0.from || C.at, dx = from.x - C.at.x, dz = from.z - C.at.z, d = Math.hypot(dx, dz) || 1, r = Math.max(34, Math.min(60, d));
  // K1756-65（12/29・docs/specs/k1756_tsumi_a_1229.md）：前の「残り」が三十秒より長く本人の前へ来られなかった（長島の堤：川の向こうの葦の鉄砲を同じ所から五度出し、482 秒止まった）時は、
  //   本人まで歩いて来られる所から出す。数・強さ・出す回数は同じ。?k1756mw=0 で前
  const re = MAWARI && T.extra > 1 && (T.lone || 0) > 30 && rt.player?.u ? reachFrom(rt, C.at, Math.atan2(dx, dz)) : null;
  const g = T.moreG = spawnFoes(rt, C, ctx, C.at, { name: (sp0.name || '寄せ手').replace(/ 残り$/, '') + ' 残り', list, scale: 1, from: re || d > 2 ? re || { x: C.at.x + dx / d * r, z: C.at.z + dz / d * r } : { x: C.at.x, z: C.at.z - 40 }, hunt: true, refill: true, noRout: 70 });
  if (g) g._k89m = true;
  return !!g;
}
// K1756-58：〔済〕の印の上限は battle.js の objDone（段の定義が直に呼ぶ分も通る一か所）
function markDone(rt) { rt.objDone('dp'); }

// 12/26 ⑧の四十三（kaito 12/06「本人がやらないと進まない」）：戦う段に印（s.needHand＝その戦の定義。借りた戦には効かない）を付けた段は、
//   本人がその段で何かする（討つ・敵に一撃を当てる・弓鉄砲を使う）まで済みにしない。手の届く敵が十二m 内に居ない時は、刃を一度振るだけでよい
//   （敵が尽きた場で詰まらない）。何もしないまま刻限の段は、今まで通り持ち場の務めの負け。深手の退き（kind が sanadaRetreat）は成功ではないので、
//   戦で一度でも何かした本人なら退ける。?try=1 の K1489 は自分で本人の働きを見るので重ねない。?matsu=0 で前
const MATSU_OFF = typeof location !== 'undefined' && /[?&]matsu=0(&|$)/.test(location.search);
const needsHand = (rt, s) => !MATSU_OFF && !K1489 && !!s.needHand && (s.needHand === 'light' || s.needHand === rt.def || s.needHand === true && rt.def?.needHandDef === rt.def);
// s.handMark＝時では進めるが、本人の手が無ければ済の印を付けない段（敵に手が届かない事があり、止めると詰まる段・根白坂の段1）
const needsMark = (rt, s) => !MATSU_OFF && !K1489 && !!s.handMark && s.handMark === rt.def;
function markHand(rt, C) {
  const pl = rt.player, u = pl.u, kills = rt.stats?.kills || 0;
  if (C.handBack !== (C.back || 0)) { C.handBack = C.back || 0; C.handK = C.handBack ? kills : C.k0 || 0; C.handH = rt.playerHitN || 0; C.hand = false; }
  if (C.hand) return;
  if (kills > C.handK || (rt.playerHitN || 0) > C.handH || pl.shot || pl.draw > 0) C.hand = true;
  else if ((u.swing || u.atk) && !rt.army.nearestEnemy(u, 12, (o) => !o.fleeing && !o.noTarget && !o.isStruct && !o.civ && !rt.army.wallBetween(u.pos, u.team, o.pos))) C.hand = true;
}
function handOk(rt, C, s) {
  if (!needsHand(rt, s) || C.hand) return true;
  return s.kind === 'sanadaRetreat' && ((rt.stats?.kills || 0) > 0 || (rt.playerHitN || 0) > 0);
}

// 12/25（試し遊び：持ち場の段で印の上に立ったまま、命 100 で時切れの負け・全戦共通）：二十秒より長く動かず振らないと守った秒は数えない
//   （上の idle・hold の K1212H・kaito 12/06「何もしなくても段が進む、は不可」。ここは変えない）。数えが止まった時だけ、声（一段に二度まで）で打ちかかれと言い、
//   行き先の印を一番近い段の敵の上へ移す。振る・動く・秒が増える・敵が居ないで印は元へ戻す。勝ち負け・秒・兵の数は変えない。
//   hold() の段（s.post）だけ＝自前の数えの段と realHold は黙る。戦が自分で置いた印があれば印は譲る。?k1225hi=0 で前
const FB_NEAR = '打ちかかれ！　立っておるだけでは持ち場は守れぬぞ！';
const FB_FAR = '敵はあそこじゃ！　打ちかかって持ち場を守れ！';
const FB_HINT = '持ち場で立ち止まらず、寄せ手に打ちかかろう';
const K1225HI = !/[?&]k1225hi=0\b/.test(globalThis.location?.search || '');
// 移した印を元の姿へ（着いて印が消えていた段なら消す）。戦やほかの仕組みが置き直した後は触らない
function cueOff(rt, C) {
  const Q = C.cue;
  if (!Q) return;
  C.cue = null; C.cueBack = true;   // 戻した後は、秒がまた二十秒止まってから
  if (!Q.mk || !rt.markers?.includes(Q.mk)) return;
  const p = Q.prev;
  if (p && !C.ringArr) rt.marker('dp', p.intelPos, p.label, { h: 3 }); else rt.unmark('dp');
}
function holdCue(rt, C, s, idle) {
  if (s.kind !== 'hold' || !s.post || !C.at) return;
  const grew = C.inT !== C.cueInT;
  if (grew) { C.cueInT = C.inT; C.stopAt = rt.t; }
  const me = rt.player.u;
  if (grew || idle < 20 || me.swing || !me.alive || rt.flags.ending || rt.player.treating) { if (C.cue) cueOff(rt, C); return; }
  if (!C.cue && rt.t - C.stopAt < (C.cueBack ? 20 : 2)) return;
  if (rt.t < (C.cueLook || 0)) return;
  C.cueLook = rt.t + 2;   // 敵探しは二秒に一度
  const r = C.botRadius || 14;
  let best = null, g0 = null, bd = Infinity, was = null, wg = null, wd = 0;
  if (Math.hypot(me.pos.x - C.at.x, me.pos.z - C.at.z) < r + 30 && !depthDid(rt, C, s)) for (const g of C.groups || []) {
    if (!g?.count || g.routed || g.hidden) continue;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing || u.woundOut || Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) > r + 28) continue;
      const d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z);
      if (d < bd) { bd = d; best = u; g0 = g; }
      if (u === C.cue?.u) { was = u; wg = g; wd = d; }
    }
  }
  // 同じくらいの近さの二人の間で印を行き来させない（今の相手がはっきり遠くなるまで指し続ける）
  if (was && wd < bd * 1.5 + 3) { best = was; g0 = wg; bd = wd; }
  if (!best) { cueOff(rt, C); return; }
  const Q = (C.cue ||= { u: null, mk: null, prev: null, keep: false });
  if (Q.mk && !rt.markers?.includes(Q.mk)) { Q.mk = null; Q.keep = true; }   // 置き直された印は譲る
  if (!C.k1486Pin && !Q.keep) {
    if (!Q.mk) {
      const m = rt.markers?.find((x) => x.id === 'dp') || null;
      if (m && !(m.intelPos === C.at && (m.label === s.post || m.label === rt.plainOps?.(s.post)))) Q.keep = true;   // 戦が自分で置いた行き先は譲る
      else Q.prev = m;
    }
    if (!Q.keep && Q.u !== best) {
      const t = best;
      rt.marker('dp', () => t.pos, g0.name || '敵', { h: 3 });
      Q.mk = rt.markers?.find((x) => x.id === 'dp') || null; Q.u = t;
    }
  }
  if ((C.cueSaid || 0) < 2 && rt.t >= (C.cueSayAt || 0)) {
    C.cueSaid = (C.cueSaid || 0) + 1; C.cueSayAt = rt.t + 20;
    rt.say('組頭', bd <= 6 ? FB_NEAR : FB_FAR, 3.5);
  }
}

// saigo9：この段で本人が何かしたか（討った・刃を振った・鉄砲や弓を放とうとした）。倒れてやり直した時（C.back が変わる）は数え直す
const SAIGO9_OFF = typeof location !== 'undefined' && /[?&]saigo9=0\b/.test(location.search);
const ncKey = (D, C) => 'dp' + D.i + ':' + (C.back || 0);   // need_cue の段の鍵（時切れのやり直しの後は別の鍵）
function actedIn(rt, C) {
  const pl = rt.player, u = pl.u, kills = rt.stats?.kills || 0;
  if (C.actBack !== (C.back || 0)) { C.actBack = C.back || 0; C.actK = C.actBack ? kills : C.k0 || 0; C.acted = C.waited = C.held = C.anyWalk = false; C.actP = C.post = null; }
  if (C.acted) return true;
  C.actP ||= { x: u.pos.x, z: u.pos.z };   // 段の始め（やり直し後はそこから）の所
  // saigo11：前の段で深手を負わせた者が遅れて倒れた討ちは、この段の働きに数えない（当てた刻 ownHitT が段の始まり・やり直しより後の時だけ。討ち取りの数・褒美はそのまま）
  const mine = kills > C.actK && (SAIGO11_OFF || rt.ownHitT == null || rt.ownHitT >= C.t0 + (C.back || 0));
  if (mine || u.swing || u.atk || pl.shot || pl.draw > 0) return (C.acted = true);
  // 敵が尽きた場：戦で一人でも討った本人は、この段で十歩歩いていれば済む
  if (kills > 0 && noFoe(C) && Math.hypot(u.pos.x - C.actP.x, u.pos.z - C.actP.z) >= 10) return (C.acted = true);
  return false;
}
const noFoe = (C) => !C.pend?.length && !C.later?.length && !C.groups.some((g) => g && g.count && !g.routed);
// saigo10：敵が尽きた場の「持ち場」の印。段に入った所（actP）から十四歩より近ければ、足元に出さず、歩いて行ける十四歩先へ移す（着けば十歩より歩いた事になる）。
//   行ける向きが一つも無ければ印は移さず、十歩歩けば済む
const SAIGO10_OFF = typeof location !== 'undefined' && /[?&]saigo10=0\b/.test(location.search);
const SAIGO11_OFF = typeof location !== 'undefined' && /[?&]saigo1[01]=0\b/.test(location.search);   // ?saigo11=0 で前
function postMark(rt, C) {
  // 敵が尽きた＝段の運びが「持ち場」の印を出す時と同じ（alive。崩れ切らない一人二人は数えない）。ここに残党がいても印へ着けば済む
  if (C.post || C.anyWalk || C.pend?.length || C.later?.length || alive(C.groups).length) return;
  const a = C.actP, y = rt.player.u.pos.y || 0, at = C.at;
  let q = at && Math.hypot(at.x - a.x, at.z - a.z) >= 14 ? at : null;
  const d0 = at ? Math.atan2(at.x - a.x, at.z - a.z) : 0;
  for (let k = 0; !q && k < 8; k++) {
    const d = d0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI / 4, p = { x: a.x + Math.sin(d) * 14, y, z: a.z + Math.cos(d) * 14 };
    let open = !rt.army.wallBetween?.({ x: a.x, y, z: a.z }, -1, p);
    for (let i = 1; open && i <= 14; i++) if (rt.world?.walkable?.(a.x + Math.sin(d) * i, a.z + Math.cos(d) * i, y) === false) open = false;
    if (open) q = p;
  }
  if (!q) { C.anyWalk = true; return; }
  C.post = { x: q.x, z: q.z };
  rt.marker?.('dp', C.post, C.s.lbl || C.s._o?.label || '持ち場', { h: 3 });
}
function atPost(rt, C) {
  const p = rt.player.u.pos;
  // 戦ごとのピン（越前一向の奥の院）は印と三歩ほどずれるので、六歩まで着いたと数える。段に入った所から十歩より歩いた事は別に見る
  if (!C.post && !C.anyWalk) return false;
  return Math.hypot(p.x - C.actP.x, p.z - C.actP.z) >= 10 && (!C.post || Math.hypot(p.x - C.post.x, p.z - C.post.z) <= 6);
}

// K780：本人がこの段でした事。段の型ごとに「した」の物差しを一つにする（全戦で同じ）
//   fight＝この段で本人が二人以上討った か 段の場（四十四m 内）に段の半分より長く居た（寄せが届かず斬り合えなかった時も、場を保った）／ hold＝持ち場（r＋30m）に守る刻の四割五分より長く居た か 二人以上討った
//   move＝行き先に着いた ／ rest・pick・戦ごとの段＝刻で進む（任務でない立て直し・選び）
const K1211_OFF = typeof location !== 'undefined' && /[?&]k1211_17=0\b/.test(location.search);
const K1212H_OFF = typeof location !== 'undefined' && /[?&]k1212hold=0\b/.test(location.search);
const K1211T_OFF = typeof location !== 'undefined' && /[?&]k1211t=0\b/.test(location.search);
const K1212DPN_OFF = typeof location !== 'undefined' && /[?&]k1212dpnear=0\b/.test(location.search);
const K780_OFF = typeof location !== 'undefined' && /[?&]k780off\b/.test(location.search);
const K1219CLR_OFF = typeof location !== 'undefined' && /[?&]k1219clr=0\b/.test(location.search);
const K1219ARR_OFF = typeof location !== 'undefined' && /[?&]k1219arr=0\b/.test(location.search);
const K1211C_OFF = typeof location !== 'undefined' && /[?&]k1211_clear=0\b/.test(location.search);
const K1223CLR_OFF = typeof location !== 'undefined' && /[?&]k1223clr=0\b/.test(location.search);
const K1223CLR2_OFF = typeof location !== 'undefined' && /[?&]k1223clr2=0\b/.test(location.search);
const K1226TDM_OFF = typeof location !== 'undefined' && /[?&]k1226tdmore=0(&|$)/.test(location.search);
// 12/23 21 UTC クラウドせ：下の k1223wc（先の組が崩れたら次の寄せを刻を待たずに出す）は、早く出た寄せが遠くから来る間 clearT も討ち取りも数えられず、
//   段の上限で負けた（act bot --mobile if06 本能寺 三回とも 173〜343秒で「持ち場の務めを果たせず」・?k1223wc=0 で達成 654秒）。
//   着いても何が要るか分からない所は k1223clr2 の「場を固める あと n秒」で足りるので、既定で切る（?k1223wc=1 で入れる）
const K1223WC_OFF = !(typeof location !== 'undefined' && /[?&]k1223wc=1\b/.test(location.search));
// 12/24 02 UTC クラウドせ（act bot --mobile もしも編 本能寺 三本とも 131〜146秒・335〜374秒 ★★「持ち場に着いても6秒なにも起きない」＝k1223clr2 では足りなかった：
//   先の組が崩れても後の寄せ〔later〕が残る間は段が済まず「場を固める」も出ない）：k1223wc を形を変えて戻す。先の組が皆崩れ本人が持ち場の十八m 内に三秒居たら
//   次の寄せを出し、その寄せが歩いて来る間（本人の二十五m 内に段の敵が居ない間）に持ち場で待った秒も「場に居た秒」に数える（前に負けた訳＝待つ間が数えられず上限で負け、を塞ぐ）。
//   全戦共通・?k1224wc=0 で前（?k1223wc=1 は前の形のまま）
const K1224WC = !(typeof location !== 'undefined' && /[?&]k1224wc=0\b/.test(location.search));
const K1224HL = !(typeof location !== 'undefined' && /[?&]k1224hl=0\b/.test(location.search));
// 12/25 ⑦の二十（田原「門の内」：守る刻 45 秒が過ぎても、残りの敵が塀の向こう・遠くに居て段が終わらず、印は持ち場を指したままで七分の打ち切りまで待った）：
//   縄張りに holdPinFoe のある城は、刻が過ぎて寄せも尽きた後の印を、残りの敵のうち本人に一番近い兵へ移す（敵・刻限・勝ちの決まりは同じ）。?tahara20=0 で前
const HOLDPIN = !/[?&]tahara20=0(&|$)/.test((typeof location !== 'undefined' && location.search) || '');
function holdPinFoe(rt, C) {
  const p = rt.player.u.pos;
  let g = null, bd = Infinity;
  for (const q of C.groups) {
    if (spent(q)) continue;
    for (const u of q.units) {
      if (!u.alive || u.fleeing || u.noTarget) continue;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      if (d < bd) { bd = d; g = q; }
    }
  }
  if (!g) return;
  C.ringArr = false;
  if (rt.markers.some((m) => m.id === 'dp' && m.group === g)) return;
  rt.marker('dp', footOf(rt, g), () => `${g.name || '敵'}・${moraleWord(g.morale)}`, { red: true, group: g });
}
export function depthDid(rt, C, s) {
  if (!rt.player?.u) return true;
  if (!handOk(rt, C, s)) return false;
  if (s.didMission?.(rt, C)) return true;
  const mine = (rt.stats?.kills || 0) - (C.k0 || 0);
  if (s.kind === 'fight') return mine >= AB_MINE || (C.nearT || 0) >= Math.max(15, (rt.t - C.t0 - (C.back || 0) - (C.k14walk || 0)) * 0.5) || (C.clearT || 0) >= 10;
  // 12/08 K780 係：戦の側が持ち場の段の上限を外した（max＝Infinity・伊賀の陣の口・刀根坂の旗本の返し）時は、(max−35)×0.45 が無限になり
  //   持ち場で守っても「した」にならず、段が十八分の打ち切りまで止まっていた（act bot：伊賀 115→1080秒・刀根坂 418→860秒）。上限が無い時は守りの長さ（dur）で見る
  // 12/24 06 UTC クラウドせ（act bot --mobile e03 人取橋 三本とも 段2〜3 の持ち場で負け「守30 max130 limit90」）：守る刻の物差しが max（130）で、段の打ち切り limit（90）より長く、
  //   九十秒の内に四十三秒居ないと「した」にならず、着くのに五十秒かかる持ち場では守っても負けた→打ち切りの方が短い時はそれで測る（全戦共通・?k1224hl=0 で前）
  if (K1489 && s.kind === 'hold' && s.real89 && (mine >= 1 && (C.near89 || 0) >= 30 || (rt.stats?.kills || 0) > 0 && (C.near89 || 0) >= 90)) return true;   // この戦で一人も討っていない本人（歩くだけ）は通さない
  if (s.kind === 'hold') { const cap = K1224HL && Number.isFinite(s.limit) && Number.isFinite(s.max) ? Math.min(s.max, s.limit) : s.max; return (C.inT || 0) >= (Number.isFinite(cap) ? cap - 35 : (s.dur || 40)) * 0.45 || mine >= AB_MINE || (C.arrivedHold || 0) >= 20; }
  // 12/08 K780 係：行き先へ向かう段で、行き先の手前（r＋15m 内）で待ち伏せの敵と斬り合って二人討った時も「した」（稲葉山の入口曲輪：
  //   上からの矢と守りの足軽に取り付かれ、行き先の 16〜18m 手前で戦い続けて、時の打ち切りで毎回負けていた＝人も同じ所で詰まる）。手前に来て一人討つか、手前に居た秒が段の四割（多くて三十秒）あれば足りる（居た秒は段の間ずっと数え、手当てで退いても消さない）
  if (s.kind === 'move') return !!C.arr || mine >= 1 && (C.closeT || 0) > 0 || (C.closeT || 0) >= Math.min(30, (rt.t - C.t0 - (C.back || 0)) * 0.4);
  return true;
}
// K780：時の打ち切りで本人が任務をしていなければ、段を進めず戦を負けで締める（味方の本隊が崩れて退く）
function depthLose(rt, C) {
  if (rt.over || rt.flags.ending || rt.tracker?.main === true) return;
  const D = rt.flags.dp;
  if (K1501 && C.k89) rt.flags.k1501End = { have: C.k89.have || 0, want: C.k89.want || 1, kind: C.k89.kind };   // 負けた時の数（k1489_task.js taskNow）
  D.on = false; D.cur = null; rt.unmark('dp'); rt.unzone('dp');
  rt.objFail('dp');
  // テスターA の A9（12/25）：味方の人数はほぼ残るのに「味方の備が崩れた」と出て、起きた事と合わなかった。?try=1 で入・?k1444a9=0 で前
  const why = K1501 && whyLost(C) ? whyLost(C) : (globalThis.__k71off ? globalThis.__k71off('k1444a9') : true) ? '持ち場の務めを果たせず、味方の備が崩れた' : '持ち場の務めを果たせず、味方は兵を引いた';
  const text = why + (/[?&]k780dbg\b/.test(typeof location !== 'undefined' ? location.search : '') ? `｜段${D.i} ${C.s?.kind} ${Math.round(rt.t - C.t0)}秒 討${(rt.stats?.kills || 0) - (C.k0 || 0)} 場${Math.round(C.nearT || 0)} 守${Math.round(C.inT || 0)} max${C.s?.max} limit${C.s?.limit}` : '');
  rt.flags.k780Lost = { t: Math.round(rt.t), step: D.i, kind: C.s?.kind, ...(C.k89 ? { have: C.k89.have, want: C.k89.want } : {}) };
  if (K1225HI && C.s?.kind === 'hold' && rt._idleP && rt.t - rt._idleP.t >= 20) rt.flags.k780Lost.hint = FB_HINT;   // 二度目の負けに添える一行（battle_retry.js）
  rt.banner(text, '');
  rt.tracker.main = false;
  rt.finish({ failureReason: text, timeUp: true, scriptedEnd: true }, 4);
}

// ---------------- 敵と味方を出す ----------------
// 11/13 K285 MB係三：本物の兵が上限（250）に詰まると、段の寄せが0人で出て持ち場へ敵が来ず、守りの段が刻限まで止まった
//   （三方ヶ原の平手の陣：寄せ六隊が全部0人・act bot が十八分で切り上げ）。足りない分は、前に立って待つ備（depth_reserve の新手）を
//   この段の寄せとして持ち場へ掛からせ、まだ足りなければ本人から百歩より遠い名の無い兵を外して空ける。
function stageRoom(rt, C, at, spec, want) {
  const me = rt.player?.u, cap = K1489 && REALCAP_Q ? Math.min(realCapOf(rt.def), REALCAP_Q) : (rt.def?.realCap ?? 250) - 15;   // K1489：本物の兵の上限は 150（K1270）。前の 235 で測ると空けが働かず、寄せが二人に削られて出た途端に「崩れた」になった
  if (!me || !want) return;
  let n = 0;
  for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) n++;
  let over = n + want - cap;
  if (over <= 0) return;
  const S = rt.flags._dr;
  // 12/12 08:05 UTC クラウド伏見の一時間の持ち主（act bot --mobile POSLOG 4本：②破城隊の段で、城の外の百m 先 (126,11)・(3,168) に待つ新手が段の寄せに取り込まれ、
  //   印がそこを指して本人は大手門の外へ八十秒歩き、討ち取りが動かなかった）：持ち場の七十m より遠い新手は取らず、持ち場に近い新手から取る（遠い分は pruneFar で空ける・?autoplay=x_dproomnear0 で前）
  const ax = at.x + (spec.off ? spec.off.x : 0), az = at.z + (spec.off ? spec.off.z : 0);
  const near = globalThis.__apx?.dproomnear === 0 ? null : (g) => { const c = g.center(); return Math.hypot(c.x - ax, c.z - az); };
  const cand = S ? S.E.map((g, i) => ({ g, i, d: near && g && g.count ? near(g) : 0 })).filter((e) => !near || e.d < 70).sort((a, b) => near ? a.d - b.d : b.i - a.i) : [];
  for (const { g } of cand) {
    if (over <= 0) break;
    if (!g || !g.count || g.routed || !g.stay) continue;
    S.E.splice(S.E.indexOf(g), 1);
    g.stay = false; g.fire = true; g.order = 'attack'; g.seekRange = Math.max(g.seekRange || 0, 60);
    g.anchor = { x: at.x + (spec.off ? spec.off.x : 0), z: at.z + (spec.off ? spec.off.z : 0) };
    C.groups.push(g); C.nTot = (C.nTot || 0) + g.count; over -= g.count;
  }
  if (over <= 0) return;
  pruneFar(rt, me, over);   // 名のある将の備は芯を残す（depth_reserve.js・K324）
}
// 11/20 クラウド（④湧き出し・箕作／佐和山）：spec.adopt＝前もって置いた組（preFoes）を段の敵として起こす。本人の目の前で急に現れない
function spawnFoes(rt, C, ctx, at, spec) {
  let pre = spec.adopt ? spec.adopt(rt) : null;
  const P = !spec._pre && !spec.refill && !pre && spec.name ? rt.flags._dpPre : null;
  if (P && P.has(spec.name)) {
    pre = P.get(spec.name); P.delete(spec.name);
    // 12/28 戦の型③（旗の時だけ）：組頭一人だけ置いた組は、待ちの間に通り掛かりの味方に討たれると段の敵が一人も出ず、段が 2〜3 秒・討ち取り 0 で済んだ（七尾「伏せた城方の弓」）。
    //   その時は置かなかった時と同じ道（段で出す）へ落とす。全部を置いた組が討たれた時は前と同じ（新しく出さない）
    //   全部を置いた組も、待ちの間に味方に削られて六割を切っていたら同じ道へ落とす（箕輪「上泉信綱の手」16→2・「城へ退く長野の兵」19→2 で起き、その段は本人の討ち取り 0 で済んだ）。残った者はその場で起こす
    if (KATA_PRE && pre && (pre._preRest ? (!pre.count || pre.routed) : (pre.routed || pre.count < (pre._preN0 || 0) * 0.6))) {
      if (pre.count && !pre.routed) { pre.ambush = false; for (const u of pre.units) u._crouch = false; pre.stay = false; pre.order = 'attack'; pre.aggro = 14; }
      pre = null;
    } else
    if (!pre || !pre.count || pre.routed) return null;   // 先に置いた組が討たれていたら新しく出さない
    if (pre && pre._preRest) {   // 組頭だけ置いた組：残りを同じ持ち場で本物にする（入れ替え）
      const R = pre._preRest; pre._preRest = null;
      const k = R.sp.scale ?? ctx.scale ?? 1.7;
      const rest = [{ ...R.first, n: (R.first.n || 1) - 1 }, ...R.sp.list.slice(1)].filter((q) => q.n > 0)
        .map((q) => (q.type === 'ashigaru' || q.type === 'gun' || q.type === 'bow' ? { ...q, n: Math.round(q.n * k) } : q));
      // 12/26 クラウド 一宮の持ち主（act bot --mobile 0115 POSLOG：組頭だけ置いた『水の手の番兵』『西の林の伏兵』の残りが上限 150 で削られ、段の間ずっと二人だけ）：
      //   段の組に preCk（人数）を書いた戦だけ、残りを出す時も書いた人数まで上限の外で出す（段で出す組の capKeep と同じ。書かない戦は今まで通り・?k1226preck=0 で前）
      if (rest.length && R.sp.preCk && !/[?&]k1226preck=0(&|$)/.test(globalThis.location?.search || '')) { pre.capKeep = R.sp.preCk; pre.capKeepWait = true; }
      // 12/28 戦の型③（?kata1227=1&kata1227pre=1 の時だけ・紙 ikusa_kata_1227.md 照らし十一）：組頭だけ置いた組は起きた時に一人で、残りは一コマ二人ずつ後から立つ。
      //   段の数え（nTot）が一人のまま・「四人より少ない組は崩す」に掛かり、本人が一人も討たずに段が済んだ（七尾「城下の町を封じ」旗なし 57〜64 秒・討ち取り 3〜6 → ③ 18〜22 秒・0）。
      //   spec.queue の寄せと同じ道にする：組み立ての間は崩さず（_dpFill）、そろった時に残りを数えに足す。段で出す寄せと同じく十人までは上限の外で立てる（K1489 と同じ数）。旗が無ければ前と同じ
      if (rest.length && KATA_PRE) {
        if (!pre.capKeep) { pre.capKeep = 10; pre.capKeepWait = true; }
        pre._swapIn = 'rest'; pre._dpN0 = pre.count; pre._dpFill = true;
        const full = () => { if (!pre._dpFill) return; pre._dpFill = false; pre._dpDone = true; if (pre._dpN0 != null) C.nTot = (C.nTot || 0) + Math.max(0, pre.count - pre._dpN0); };
        rt.army.queueSpawn(pre, ctx.look ? ctx.look(rest) : rest, full);
        rt.after?.(20, full);   // 残りが上限や隠しで立ち切らない時に、組み立て中のまま段が終わらなくなるのを防ぐ（三増峠で三つ目の札のまま 278 秒）
      } else
      if (rest.length) { pre._swapIn = 'rest'; rt.army.queueSpawn(pre, ctx.look ? ctx.look(rest) : rest); }   // 12/16 Kaito：'rest'＝軽い描きの無い所の足し（組頭だけ居た）。spawn_hide.js の最後の関所が見える所なら端から歩かせる
    }
  }
  if (pre && pre.count && !pre.routed) {
    pre.ambush = false; for (const u of pre.units) { u._crouch = false; if (u._preMori) { u._preMori = false; u.noTarget = false; } }   // 12/29 K1756-46：待つ間だけ狙わせない印（_preMori）を外す
    pre.stay = false; pre.order = 'attack'; pre.aggro = 14; pre.seekRange = spec.seek || 60;
    pre.anchor = { x: at.x + (spec.off ? spec.off.x : 0), z: at.z + (spec.off ? spec.off.z : 0) };
    if (spec.hunt && rt.player?.u) pre.focus = rt.player.u;
    if (spec.noRout) { pre.noRout = true; rt.after(spec.noRout, () => { pre.noRout = false; }); }
    C.groups.push(pre); C.nTot = (C.nTot || 0) + pre.count;
    if (!spec.refill) C.specs.push(spec);
    if (spec.say) rt.say(spec.say[0], spec.say[1], spec.say[2] || 3);
    return pre;
  }
  if (ctx.k1473?.adopt && !spec.refill && !spec._pre) {   // K1473：布陣の表の備をそのまま段の敵に起こす（足りなければ下で今まで通り立てる）
    const want = spec.list.reduce((a, q) => a + (q.n || 0), 0), L = k1473Adopt(rt, C, at, spec, want);
    if (L.length) {
      for (const g of L) { C.groups.push(g); C.nTot = (C.nTot || 0) + g.count; }
      C.specs.push(spec);
      if (spec.say) rt.say(spec.say[0], spec.say[1], spec.say[2] || 3);
      return L[0];
    }
  }
  // K153（12/05 司令塔「木津川口は小早から甲板へ乗り移る動きで出す」）：spec.spawnVia(rt) が組を返す戦は、その組（沖から漕ぎ寄せて乗り移る小早の乗り手など）を段の敵にする。
  //   返さない時（舟が尽きた等）は今まで通り出所に立てる
  if (spec.spawnVia && !spec.refill) {
    let g = null; try { g = spec.spawnVia(rt, spec); } catch (e) { g = null; }
    if (g && g.units?.length) {
      if (spec.hunt && rt.player?.u) g.focus = rt.player.u;
      C.groups.push(g); C.nTot = (C.nTot || 0) + g.count; C.specs.push(spec);
      if (spec.say) rt.say(spec.say[0], spec.say[1], spec.say[2] || 3);
      (rt.flags._k153v || (rt.flags._k153v = { n: 0 })).n++;
      return g;
    }
  }
  const from0 = ctx.fixedSpawn ? (spec.from || at) : hiddenFrom(rt, spec.from || at);
  // K712（kaito 11/26「兵が近くでループしてくるのはやめて」）：討った兵の代わり（refill）は必ず、段の寄せも本人の 60m 内に出る時は、
  //   本人から 120m 先（敵の来る向き・見えない所）に立てて段の場所へ歩かせる。置けなければその寄せは出さない（新手の時）／元の所（筋書きの寄せ）
  let from = spec._pre ? from0 : k712From(rt, C, at, from0, spec._k712 === 'refill', !!ctx.fixedSpawn);
  if (!from) return null;
  // 11/28 クラウド根白坂の持ち主（K712）：ctx.k712Far の戦（出所を決めた戦のうち、寄せ手が塀の外の開けた坂から来る所）は、出所が本人の 120m 内なら
  //   出所の向こう（本人→出所の向き）の 120m 先の見えない所に立て、出所の所を通って段の場所へ行軍させる（下の from !== from0 の行軍）
  //   ctx.k712Far が関数の時は、それが真の時だけ（根白坂：本人が砦の内・塀の際に居る守りの段だけ。坂へ打って出た段は元の所＝遠くから歩かせると段の内に届かず〔失〕）
  if (ctx.k712Far && (typeof ctx.k712Far !== 'function' || ctx.k712Far(rt)) && from === from0 && rt.player?.u?.pos && Math.hypot(from0.x - rt.player.u.pos.x, from0.z - rt.player.u.pos.z) < 120) from = k712FarSpot(rt, from0) || from0;
  // 12/24 クラウド今福の持ち主：spec.popOk の寄せ（葦に伏せた鉄砲など、その場から立ち上がる組）も共通の隠しに掛けない
  // 12/19 07:00 UTC クラウド 関ヶ原の持ち主：ctx.foeBorn(rt, from, spec) を書いた戦だけ、寄せをその戦が選んだ所（戦場の端の内の陣）に組み、共通の隠し（spawn_hide）に掛けず（popOk）段の場所へ行軍させる。
  //   書かない戦は前と同じ（関ヶ原の大谷の新手が共通の隠しで端 260 の外の陣 (-282,111) へ移され、端で引き戻されて飛んだ・act bot 携帯 0627）
  const fb = !spec._pre && ctx.foeBorn ? ctx.foeBorn(rt, from, spec) : null;
  if (fb) from = fb;
  else if (!spec._pre && !ctx.fixedSpawn && !spec.popOk && !spec.spawnVia) from = reachSpot(rt, from, at);   // 12/29 K1756-41
  const fl = { x: from.x - at.x, z: from.z - at.z }, L = Math.hypot(fl.x, fl.z) || 1;
  // 足軽・鉄砲・弓は数を増やして、ぎっしりした塊にする
  // K1489：段の敵は上限で削っても十人までは必ず立てる（二人では出た途端に崩れたと数え、戦わずに段が済んだ）。遠い兵を外して席を空ける（stageRoom）
  if (K1489 && !spec._pre && !spec.capKeep) spec = { ...spec, capKeep: 10 };
  const k = spec.scale ?? ctx.scale ?? 1.7;
  const big = spec.list.map((q) => (q.type === 'ashigaru' || q.type === 'gun' || q.type === 'bow' ? { ...q, n: Math.round(q.n * k) } : q));
  if (ctx.k1473) k1473Seats(rt, C, at, big.reduce((a, q) => a + (q.n || 0), 0), REALCAP_Q, seenSpot);
  stageRoom(rt, C, at, spec, big.reduce((a, q) => a + (q.n || 0), 0));   // 戦の look は残りの枠で人数を削る（三方ヶ原は 235 まで）ので、削る前に空ける
  const list = ctx.look ? ctx.look(big) : big;
  // 11/18 23:15 UTC クラウド kaito2（河田の足跡：出る所と着く所が同じ新手は逃げ向きが零になり、崩れても村の中で八十秒立ったまま）。零の時は決めず、崩れた時に敵から離れる向きへ
  // 12/05 F41（1.11 重さ・e09 松川ほか）：戦の途中（開戦6秒の後）の寄せは、spec.queue を書いていない段も同じく、名のある将だけすぐ立て残りを一コマ二人ずつ出す
  //   （湧きの一歩が 100〜300ms に跳ねていた）。数え（nTot）と「組み立ての間は崩さない」（_dpFill）は spec.queue と同じ道。?apx の nof41spread で前の通り
  if (spec.queue == null && (rt.t || 0) > 6 && !(typeof window !== 'undefined' && (window.__apx?.nof41spread || window.__apx?.f41spread === 0))) spec = { ...spec, queue: true };
  const g = enemyGroup(rt, { fixed: !!ctx.fixedSpawn, k712here: true, ...(!K1756R || ctx.fixedSpawn || fb ? {} : { goalAt: spec.off ? { x: at.x + spec.off.x, z: at.z + spec.off.z } : at }), ...(fb || spec.popOk ? { popOk: true } : {}), faction: spec.faction || ctx.faction, name: spec.name, anchor: { x: from.x, z: from.z }, facing: Math.atan2(-fl.x, -fl.z), order: 'attack', seekRange: spec.seek || 60, aggro: 14, width: spec.width || 10, morale: spec.morale || 90, ...(Math.hypot(fl.x, fl.z) > 0.5 ? { fleeDir: { x: fl.x / L, z: fl.z / L } } : {}), formation: spec.formation, ...(spec.noGuard ? { noGuard: true } : {}), ...(spec.capKeep ? { capKeep: spec.capKeep, capKeepWait: true } : {}), ...(spec.queue ? { queue: 'rest', onFull: (q) => { q._dpFill = false; q._dpDone = true; if (q._dpAim) { q.anchor = q._dpAim; q._dpAim = null; } if (q._dpN0 != null) C.nTot = (C.nTot || 0) + q.count - q._dpN0; } } : {}) }, list);
  // 12/24 クラウドさ（K717 根白坂）：spec.capKeep を書いた寄せは共通の capKeep（units.js の上限150 の外・一度きり）で書いた人数まで出す。書いた戦だけ
  // 11/28 クラウド今福の持ち主（K564・K582）：spec.queue の寄せは名のある将だけすぐ立て、残りを一コマ二人ずつ（段の始めの一コマで兵を作る跳ねを分ける）。
  //   段の数え（nTot）は今いる数を足し、そろった時に残りを足す。spec.queue を書いた戦だけ（ほかの戦は今まで通り）
  if (spec.queue) { g._dpN0 = g.count; if (!g._dpDone) g._dpFill = true; }   // 組み立ての間は「残り四人より少ない＝崩す」に掛けない
  // 12/05 クラウド今福の持ち主（act POSLOG 1147：①の待ち伏せの鉄砲十一人の芯が本人の足もと (42,-1) になり、葦の鉄砲が本人の上に湧いた）：
  //   一コマ二人ずつの残り（queueSpawn）は芯の持ち場に立つので、芯を先に段の場所（move の待ち伏せでは本人の居所）へ替えると、残りの兵が出所でなくそこへ湧く。
  //   F41 で戦の途中の寄せは全部 queue になったので全戦の段の寄せに効いていた。そろうまで芯は出所のまま、そろった時（onFull）に段の場所へ替える（queue の前の湧き方と同じ）
  const aim = { x: at.x + (spec.off ? spec.off.x : 0), z: at.z + (spec.off ? spec.off.z : 0) };
  // 12/29 K1756-41：enemyGroup がもう段の場所へ歩かせている組（goalAt）に、ここで重ねて行軍を命じると、二つ目が芯を出所へ書き、一つ目がそれを行き先と読んで出所へ歩いて戻った（長島「小舟から上がる門徒」→ 本人の討ちが 46 → 5）
  const walking = !!g._k712Walk && !!g._k712Goal;
  if (walking) { /* 芯は歩みに任せる。着いた時に段の場所が持ち場になる */ }
  else if (spec.queue && g._dpFill && from === from0) g._dpAim = aim; else g.anchor = aim;
  if (from !== from0 && !walking) { const a = g.anchor; g.anchor = { x: from.x, z: from.z }; k712March(rt, g, a); }   // K712：120m 先に立てた寄せは段の場所へ行軍させる（attack のままだと敵が seek の内に来るまで動かない・伏見）
  g.dmgMult = spec.dmg ?? ctx.dmg ?? 0.62;
  // 11/17 owner-4：spec.hunt＝本人を狙って来る組（長島で味方の大勢が先に組み合い、本人へ刃が一度も届かず易しすぎた）
  if (spec.hunt && rt.player?.u) g.focus = rt.player.u;
  if (spec.seekCap) g.seekCap = spec.seekCap;   // 11/18 クラウド kaito2：nudge が探す広さを90m に広げても、この広さで止める（稲葉山の町の出口）
  if (spec.noRout) { g.noRout = true; rt.after(spec.noRout, () => { g.noRout = false; }); }
  C.groups.push(g);
  C.nTot = (C.nTot || 0) + g.count;
  if (!spec.refill) C.specs.push(spec);
  // 後ろに同じ旗の数百の軍勢（控え）が付いてくる
  const mass = spec.mass ?? ctx.mass ?? 160;
  if (mass > 0 && ctx.backing !== false) backOf(rt, g, { flag: spec.flag || ctx.flag || spec.faction || ctx.faction, armor: spec.armor || ctx.armor || ARMOR[spec.faction || ctx.faction] || 0x33302a, kind: spec.kind || (spec.list.some((q) => q.type === 'cavalry') ? 'cavalry' : 'spear'), w: 20, depth: 12, gap: ctx.backGap, count: mass, seed: 300 + Math.floor(Math.random() * 600) });
  if (spec.say) rt.say(spec.say[0], spec.say[1], spec.say[2] || 3);
  return g;
}
// K712：本人から 120m 以上離れた、置ける所（戦場の端の内・歩ける・段の場所との間に塀や柵が無い・画面に見えない）を、敵の来る向きに探す
const K712_FAR = [125, 140, 160, 185], K712_NEAR = 120;   // 11/27 kaito2：段の寄せも本人の 120m 内に出る時は 120m 先へ（kaito「新しい波は120mより遠くから」・前は 60m）
const k712Off = typeof location !== 'undefined' && /[?&]k712off\b/.test(location.search);   // ?k712off：前の湧き方（比べる時だけ）
function k712Log(rt, d, moved) {
  const L = rt.flags._k712 || (rt.flags._k712 = { n: 0, near: 0, moved: 0, skip: 0, min: Infinity });
  if (d == null) { L.skip++; return; }
  L.n++; if (moved) L.moved++; if (d < K712_NEAR) L.near++; if (d < L.min) L.min = Math.round(d);
}
function k712From(rt, C, at, p0, refill, fixed) {
  const P = rt.player?.u?.pos;
  if (!P || k712Off) return p0;
  const d0 = Math.hypot(p0.x - P.x, p0.z - P.z);
  // 出所を決めた戦（fixedSpawn＝城の門の外など）は元の所（11/27 kaito2：伏見で門の外の寄せ手を 120m 先へ移すと堀と曲輪を回れず、段の敵が来ないまま止まった）
  if (!refill && (fixed || d0 >= K712_NEAR)) { k712Log(rt, d0, false); return p0; }
  if (refill && d0 >= 120) { k712Log(rt, d0, false); return p0; }
  // 向き：元の出所 → 段の場所 → 敵の重心 の順に、本人から見た向き
  let dx = p0.x - P.x, dz = p0.z - P.z;
  if (Math.hypot(dx, dz) < 3 && at) { dx = at.x - P.x; dz = at.z - P.z; }
  if (Math.hypot(dx, dz) < 3) {
    let sx = 0, sz = 0, n = 0;
    for (const u of rt.army.units) if (u.alive && !u.gone && u.team !== rt.player.u.team && !u.isStruct && !u.civ) { sx += u.pos.x; sz += u.pos.z; n++; }
    if (n) { dx = sx / n - P.x; dz = sz / n - P.z; }
  }
  let L = Math.hypot(dx, dz);
  if (L < 3) { const a = (C.refills || 0) * 2.1; dx = Math.sin(a); dz = Math.cos(a); L = 1; }
  dx /= L; dz /= L;
  const LIM = Math.min(rt.world?.def?.moveLim || rt.def?.moveLim || 1e9, rt.world?.half ? rt.world.half - 4 : 1e9) - 22;
  const B = rt.def?.reserveBox;
  const goal = at || p0;
  const ok = (q) => Math.abs(q.x) <= LIM && Math.abs(q.z) <= LIM && (!B || (Math.abs(q.x) <= B.xw && q.z >= B.zn && q.z <= B.zs))
    && rt.world?.walkable?.(q.x, q.z) !== false && !(rt.army.wallBetween && rt.army.wallBetween(goal, -1, q));
  // 11/29 クラウド 根来の一時間の持ち主（K582）：120m 先の出所が建物の箱（根来の大塔の基壇 19.5m 角）の中に当たり、組の兵が箱の中に立って
  //   次のコマに八m 外へ押し出された（act bot --mobile 0255 の559秒★「兵が一息で飛んだ」行人の組 (61,-61)→(53,-61)）。
  //   出所とその周り六m に箱の無い所を先に選ぶ。どこも箱に掛かる時だけ今まで通り（湧かない段を作らない）
  const SA = rt.army?.solidAt?.bind(rt.army), probe = { pos: { y: 0 }, mounted: false };
  const clear = (q) => {
    if (!SA || !rt.army.solids?.length) return true;
    probe.pos.y = rt.world?.heightAt ? rt.world.heightAt(q.x, q.z) : 0;
    for (const [ox, oz] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6]]) if (SA(probe, q.x + ox, q.z + oz)) return false;
    return true;
  };
  let strict = true;
  const tryRing = (ks) => {
    for (const k of ks) for (const sh of [0, 22, -22, 45, -45]) {
      const q = { x: P.x + dx * k - dz * sh, z: P.z + dz * k + dx * sh };
      if (ok(q) && (!strict || clear(q))) return q;
    }
    if (strict) { strict = false; const q = tryRing(ks); strict = true; return q; }
    return null;
  };
  // 段の場所の向こう（段の場所から本人と反対へ）も試す：段の場所が本人の前にある時に、その奥の後詰の方から来る形
  let q = tryRing(K712_FAR);
  if (!q && at) { const ax = at.x - P.x, az = at.z - P.z, al = Math.hypot(ax, az); if (al > 3) { dx = ax / al; dz = az / al; q = tryRing(K712_FAR); } }
  if (!q && !refill) q = tryRing([100, 85, 70].filter((k) => k > d0 + 5));   // 元の所より近くへは寄せない   // 筋書きの寄せ：狭い戦場では 120m 先が無い。せめて 60m の外
  if (!q) { if (refill) { k712Log(rt, null); return null; } k712Log(rt, d0, false); return p0; }
  k712Log(rt, Math.hypot(q.x - P.x, q.z - P.z), true);
  return q;
}
// AB（kaito 11/3「出来事は濃く長く。一つの段でたくさんの敵としっかり数分戦い、敵の数と自分の手柄で段が進む。時間で勝手に次の段へ進めない」）：
//   寄せた敵を崩し切っても、段の決めの数（AB_MIN 人か、最初の寄せの 1.6 倍）を崩し、本人が AB_MINE 人を討つまでは、同じ方から新手が来る。
//   新手は前の組が崩れてから一組ずつ（本物の兵の数を増やさない）。七分（AB_LIMIT）を過ぎたら新手は止める
const REFILL1212_ON = typeof location !== 'undefined' && /[?&]k1212refill=1(&|$)/.test(location.search);
const AB_MIN = 40, AB_MINE = 2, AB_LIMIT = 420, REFILL_MAX = 6;
const REFILL_WORDS = ['新手が来るぞ！　構えよ！', '後ろからまだ寄せて来る！', '敵の新手じゃ！　息を継ぐ間も無いぞ！'];
function refill(rt, C, ctx, el, o) {
  if (o.noRefill || !C.specs.length || el > AB_LIMIT || rt.over) return false;
  // 12/12 物差し4（all_battles_friend_rules_1212）：減った敵が新手で戻らない・遠くから輪で湧かせない＝全戦で継ぎ足しを止める。敵は段の「〇〇隊」の塊で出す。?k1212refill=1 で前の通り
  if (!REFILL1212_ON) return false;
  if ((C.refills || 0) >= REFILL_MAX) return false;   // K712：湧きの回数に限り（一つの段で六組まで）
  const need = Math.max(AB_MIN, Math.round((C.nBase || (C.nBase = C.nTot || 0)) * 1.6));
  const beaten = (C.nTot || 0) - heads(C.groups);
  const mine = (rt.stats?.kills || 0) - (C.k0 || 0);
  if (beaten >= need && mine >= AB_MINE) return false;
  const sp = C.specs[(C.refills || 0) % C.specs.length];
  C.refills = (C.refills || 0) + 1;
  // 名のある武将は二人に増やさない（新手は名の無い兵だけ）
  const list = (sp.list || []).filter((q) => q.type !== 'busho' && !q.o?.name && !q.o?.invuln);
  if (!list.length) return C.refills < C.specs.length * 2 ? refill(rt, C, ctx, el, o) : false;
  // 出る所：元の組の出所。無い時は段の場所から本人と反対へ四十歩（目の前に湧かせない）
  let from = sp.from;
  if (!from) {
    const p = rt.player.u.pos, dx = C.at.x - p.x, dz = C.at.z - p.z, L = Math.hypot(dx, dz);
    const a = L > 3 ? Math.atan2(dx, dz) : (C.refills * 2.1);
    from = { x: C.at.x + Math.sin(a) * 40, z: C.at.z + Math.cos(a) * 40 };  }
  // 新手は名のある将を連れないので、組の名から人の名（「真田大助の隊」の「真田大助の」）を外す（大将が二人いるように聞こえない。11/6 真田丸の頼み）
  const bare = sp.name ? sp.name.replace(/^新手の/, '').replace(/^[^\s、。]{2,8}の(?=隊|備|手|組|衆)/, '') : '';
  const ng0 = spawnFoes(rt, C, ctx, C.at, { ...sp, from, list, refill: true, _k712: 'refill', mass: 0, say: null, name: bare ? '新手の' + bare : '敵の新手' });
  if (!ng0) return false;   // K712：120m 先に置ける所が無い＝新手は出さない（近くで湧かせない）
  rt.bark(REFILL_WORDS[C.refills % REFILL_WORDS.length]);
  const ng = C.groups[C.groups.length - 1];
  if (ng) rt.army.play('eshout', ng.center(), 1.4);
  return true;
}
// 段を自前で締める戦（withstand など）向け：決めの数と本人の手柄に届いたか。届かず寄せが尽きていれば新手を出して false
export function abEnough(rt, C, el, o = {}) {
  const D = rt.flags.dp;
  if (!C || !C.specs) return true;
  if (alive(C.groups).length) {
    const need = Math.max(AB_MIN, Math.round((C.nBase || C.nTot || 0) * 1.6));
    return el > AB_LIMIT || ((C.nTot || 0) - heads(C.groups) >= need && (rt.stats?.kills || 0) - (C.k0 || 0) >= AB_MINE);
  }
  return !refill(rt, C, D?.ctx || {}, el, o);
}
// 11/20 クラウド（④湧き出し）：段の敵を戦の始め（支度）に先に置き、持ち場で伏せて待たせる。段が来たら spec.adopt で起こす
//   見つかるまで狙わない（aggro・seekRange 0）。数と顔ぶれは段で出すのと同じ
const V1MATE = !/[?&]v1mate=0(&|$)/.test(globalThis.location?.search || '');
export function preFoes(rt, ctx, at, spec, o = {}) {
  const C = { groups: [], specs: [] };
  const g = spawnFoes(rt, C, ctx, at, { ...spec, adopt: null, say: null, refill: true, _pre: true });
  if (!g) return null;
  g.order = 'hold'; g.stay = true; g.aggro = 0; g.seekRange = 0; g.focus = null;
  // 12/30 クラウド aimi v1（K1756-126・紙 docs/specs/k1756_126_1230.md）：総掛かり（all_out.js frontSpread・corpsCharge）は開戦の二十秒後から stay を外して前線へ出すので、先の段を持ち場で待つ組が段の前に出て行った
  //   （道明寺の又兵衛は一人で頂を下り、①が長い回は崩れて西へ三百m 逃げ、②に討つ相手がいないまま百〜二百秒）。待つ間（stay の間）だけ前へ出さない印 _v1Firm。stayFirm は起きた後も all_out.js の持ち場の書き直しを止めるので使わない。起きる時は stay が外れるので前の通り動く。?v1mate=0 で前
  if (V1MATE) g._v1Firm = true;
  if (o.crouch) { g.ambush = true; for (const u of g.units) u._crouch = true; }
  return g;
}
// 12/13 クラウド 関ヶ原の持ち主（重さ）：ctx.aidQueue（'rest' など）を書いた戦だけ、援けを一コマ二人ずつ組む（allyGroup の queue。書かない戦は前と同じ）
// 味方の援け（ctx.aid）を作る。ctx.aidFrom(rt) があればそこで出す（本人の脇で急に現れない。箕作の大手道の下）
export function aidNow(rt, ctx, first = false) {
  if (!ctx.aid || (ctx.aidG && !gone(ctx.aidG) && ctx.aidG.count >= (ctx.aidKeep ?? 8))) return ctx.aidG;   // 12/19 越前一向：ctx.aidKeep（兵の上限で八に届かない援けを呼ぶたび作り直さない。書かない戦は八のまま）
  if (ctx.aidG && ctx.aidG._aidQT > (rt.t || 0)) return ctx.aidG;   // 組み立て中（aidQueue）の援けは数が揃う前に二つ目を作らない
  {
    const q = !first && ctx.aidFrom ? ctx.aidFrom(rt) : null, p = q || rt.player.u.pos;
    const fac = ctx.aid.faction || 'oda';
    // 12/10 紙15（kaito_play_1211「後ろに下がったら前に味方が急に出た」）JPjoy：出所の無い援けは本人の 4m 脇に急に立った（金ヶ崎の森可成の手ほか b_depth の全戦）。
    //   見えている所なら画面の外に立てて、本人の脇へ歩かせる。?k1211_15=0 で前
    const want = { x: p.x + 4, z: p.z + 4 }, lim = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 10;
    // 12/19 06:55 UTC クラウド 関ヶ原の持ち主：ctx.aidBorn(rt, want) を書いた戦だけ、援けをその戦が選んだ所（戦場の端の内の陣）に組み、共通の隠し（spawn_hide）に掛けない（popOk）。
    //   書かない戦は前と同じ（関ヶ原の藤堂の新手が共通の隠しで端 260 の外の陣 (281,-16) へ移され、端で引き戻されて飛んだ・act bot 携帯 0621）
    const ab = !q && ctx.aidBorn ? ctx.aidBorn(rt, want) : null;
    const born = ab || (q || K1211_15 === false ? want : (hiddenSpot(rt, want, (s) => Math.abs(s.x) < lim && Math.abs(s.z) < lim && rt.world?.walkable?.(s.x, s.z) !== false) || want));
    ctx.aidG = allyGroup(rt, { faction: fac, ...(ctx.aid.flag ? { flag: ctx.aid.flag } : {}), name: ctx.aid.name, anchor: { ...born }, facing: 0, aggro: 12, width: 12, noRout: true, dmgMult: 0.7, ...(ab ? { popOk: true } : {}), ...(ctx.aidQueue ? { queue: ctx.aidQueue } : {}) }, ctx.aid.list.map((q) => (q.type === 'ashigaru' ? { ...q, n: Math.round(q.n * 1.6) } : q)));
    if (ctx.aidQueue && ctx.aidG) ctx.aidG._aidQT = (rt.t || 0) + 3;
    if (born !== want && ctx.aidG) {
      // ctx.aidBorn の組を一コマ二人ずつ組む間は、残りの兵が本人の脇に急に立たないよう、揃うまで（一秒半）出所を持ち場にしておく
      if (ab && ctx.aidQueue) { const G = ctx.aidG; rt.after(1.5, () => { if (G.count) G.anchor = { ...want }; }); } else ctx.aidG.anchor = { ...want };   // 本人の脇へ歩く
    }
    // 味方も数百の軍勢で押し出す（後ろに控え）
    // ctx.aidBacking = false：味方の後続に軽い控えを付けない（本人のそばを歩く作り物になる。kaito AA）
    if (ctx.backing !== false && ctx.aidBacking !== false) backOf(rt, ctx.aidG, { flag: ctx.aid.flag || fac, armor: ARMOR[fac] || ARMOR.oda, kind: 'spear', w: 20, depth: 10, gap: ctx.backGap, count: 140, seed: 900 + Math.floor(Math.random() * 90) });
    rt.after(40, () => { if (ctx.aidG) ctx.aidG.noRout = false; });
    if (ctx.aidSaid) rt.bark(ctx.aidSaid);
  }
  return ctx.aidG;
}
// 味方の組を段の場所へ（勝手に立ち尽くさない）。足りなければ新手の味方が追いつく
function sendFriends(rt, ctx, at, mode) {
  const fr = (ctx.friends ? ctx.friends(rt) : []).filter((g) => g && g.count);
  aidNow(rt, ctx);
  if (ctx.aidG && ctx.aidG.count) fr.push(ctx.aidG);
  fr.forEach((g, i) => {
    const k = i - (fr.length - 1) / 2;
    g.calm = false;
    g.anchor = { x: at.x + k * 6, z: at.z + (i % 2) * 5 };
    if (mode === 'hold') { g.order = 'hold'; g.aggro = 16; } else { g.order = 'attack'; g.seekRange = 45; }
  });
}
function routAll(C) { for (const g of C.groups) if (!gone(g)) { g.noRout = false; g.morale = 0; } }
// 寄せてこない組（遠くで立ち止まった等）は、段の場所へ向け直す
const K1216FILL_OFF = typeof location !== 'undefined' && /[?&]k1216fill=0\b/.test(location.search);
// 前の見回り（八秒前）から三m も動いていない組か。歩いている組は遮られていない
function stood(g, c) { const m = g._wayAt; g._wayAt = { x: c.x, z: c.z }; return !!m && Math.hypot(c.x - m.x, c.z - m.z) < 3; }
function nudge(C, el, rt) {
  if (!C.at || el - (C.nudgeT || 0) < 8) return;
  C.nudgeT = el;
  for (const g of alive(C.groups)) {
    if (g.noNudge) continue;   // 12/05 b_osaka 持ち主：戦の側で道を決めて歩かせている組（真田丸の伊木の回り道）は向け直さない
    // 12/05 クラウド 関ヶ原の持ち主：K712 で 120m 先に立てて段の場所へ行軍させている組（k712March の move）を八秒目に attack へ替えていた。
    //   attack の兵は組の駆け足（battlePace 3.4m）でなく一人ずつの歩き（坂・ぬかるみで毎秒一m）になり、関ヶ原の押し返しの段では
    //   南へ回る大谷勢・三度目の押し返し（四十九人）が六十〜七十秒かけても着かず、段の終わりまで斬り合わずに崩れた（その間 本人の二十五m 内の敵 0〜4）。
    //   行軍中の組は向け直さない（k712March が着いた時・本人の七十m 内・九十秒で元の下知へ戻す）
    if (g._k712Walk && g.order === 'move' && g.dest) continue;
    if (g._k781Hold) continue;   // K781 ①：波を集めて出所で待つ組（wave_gather.js）は向け直さない（そろえば皆で寄せる）
    // 12/16 Kaito（kaito「急にスポーン、目の前にスポーンは本当に良くない（全ての戦で）」）：組み立ての途中（_dpFill・一コマ二人ずつ出る列の残りがある）組の持ち場を
    //   段の場所へ替えると、残りの兵が出所でなく段の場所（本人の目の前）に湧いた（本能寺 if の二条の門：出所 120m 先の二の手が本人の 1〜8m に湧いた）。
    //   組み立ての間は向け直さない（そろった時に onFull が _dpAim の段の場所へ替える）。全戦共通・?k1216fill=0 で前
    if (g._dpFill && !K1216FILL_OFF) continue;
    const c = g.center();
    // 12/05 クラウドし（Opus・稲葉山 act bot 201秒★★）：探す広さを決めた組（seekCap）が、近くの味方を追い継いで段の場所から
    //   seekCap より遠く（町の出口 (25,44) の新手が東の山 (92,-24)）へ流れ、attack のまま近くの敵を探し直して11人が重なって止まった。
    //   遠く流れた組は行軍（k712March・道中で列を離れない）で段の場所へ戻し、着いてから元の下知へ
    if (rt && g.seekCap && !g._k712Walk && Math.hypot(c.x - C.at.x, c.z - C.at.z) > g.seekCap + 10) { g.anchor = { x: C.at.x, z: C.at.z }; k712March(rt, g, C.at); continue; }
    // 12/29 K1756-36・-41：崖・塀に遮られて誰とも斬り合っていない寄せ手は、かかれで真っ直ぐ向けても崖の縁で立つ → 道を引いて行軍させる（bhelp.js k712March・?k1756r=1 の時だけ）
    if (rt && !g._k712Walk && !g.noAI && !g.path && Math.hypot(c.x - C.at.x, c.z - C.at.z) > 30 && !g.units.some((u) => u.alive && u.target) && stood(g, c) && wayBlocked(rt, c, C.at)) {
      // 三度引き直しても着けない組は、崩れて山へ散った事にする（行軍の猶予 k712Grace が続いて段が閉じない・比叡山の鐘楼の段 400 秒）
      if ((g._wayTry = (g._wayTry || 0) + 1) > 3) { g.noRout = false; g.morale = 0; g.winRout = true; continue; }
      if (g.order !== 'attack' && g.order !== 'yari') g.order = 'attack';
      g.seekRange = Math.min(90, g.seekCap ?? 90); g.anchor = { x: c.x, z: c.z }; k712March(rt, g, C.at); continue;
    }
    if (Math.hypot(c.x - C.at.x, c.z - C.at.z) > 30) { g.order = 'attack'; g.seekRange = Math.min(90, g.seekCap ?? 90); g.anchor = { x: C.at.x, z: C.at.z }; }
  }
}
function footOf(rt, g) {
  const c0 = centerOf(g);
  return () => {
    const p = rt.player.u.pos, W = rt.world;
    let best = null, bd = Infinity;
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.noTarget || W.walkable(u.pos.x, u.pos.z, u.pos.y) === false) continue;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z) + Math.abs(u.pos.y - p.y) * 4;
      if (d < bd) { bd = d; best = u; }
    }
    return best ? { x: best.pos.x, z: best.pos.z } : (rt.def.dpFootFallback?.(rt, g) || c0());
  };
}
function markFirst(rt, C) {
  // def.dpNoMark：段の敵の組に赤い札を立てない（名のある将の名札と二つ出た。11/8 critic60 八王子）。行き先は戦の金の▼一つ
  if (rt.def.dpNoMark) return;
  if (rt.flags.dp?.ctx?.k1473 && C.s?.kind === 'fight' && C.at) {   // K1473：場から遠い敵の備を指さず、寄せて来るまで段の場を指す（八王子で本人が前田の陣の奥まで誘われていた）
    const g = k1473Near(C, alive(C.groups)), k = g || 'at';
    if (k === C.marked) return;
    C.marked = k;
    if (g) rt.marker('dp', centerOf(g), () => `${g.name || '敵'}・${moraleWord(g.morale)}`, { red: true, group: g });
    else rt.marker('dp', C.at, C.s.lbl || C.s._o?.label || '持ち場', { h: 3 });
    return;
  }
  const g = alive(C.groups)[0];
  if (g === C.marked) return;
  C.marked = g;
  // def.dpFootMark：組の真ん中は折り返す山道では登れない切岸の上になる（11/13 クラウドせ・稲葉山 K098「山が急すぎて登れない」：
  //   act bot で中枢曲輪の守りの印が五度、歩けない地面を指した）。歩ける所に立つ、本人に一番近い兵の足元を指す。
  if (g) rt.marker('dp', rt.def.dpFootMark ? footOf(rt, g) : centerOf(g), () => `${g.name || '敵'}・${moraleWord(g.morale)}`, { red: true, group: g });
  // 12/19 15 UTC クラウド 伏見の持ち主（act bot --mobile 1528：⑪の内応の兵を味方が先に崩し切った後、本人は討0・場の三十七m 外に立ったまま
  //   ピンが消え、K780 の「した」を待って四百秒なにも起きず打ち切りで負けた）：斬り合いの段で寄せた敵が皆崩れた後は、段の場へ行き先のピンを立てる
  //   （場へ歩いて十秒居れば K1211C で済む＝人も迷わない）。全戦共通・?k1219clr=0 で前
  else if (!K1219CLR_OFF && C.s?.kind === 'fight' && C.at && (C.nTot || C.n0)) rt.marker('dp', C.at, C.s.lbl || C.s._o?.label || '持ち場', { h: 3 });
  else rt.unmark('dp');
}

// ---------------- 段の形 ----------------
// 立て直し：組を集め直し、手負いの手当て、上役の下知
// 12/31 b7（札の行き来）：立て直しの間、済んだ段の行は右上の数えから外れて戦全体の行（id 'main'）が出て、数秒で次の段の字に替わっていた（根白坂の終わりで 23 まで行き来）。
//   次の段が字を書く段なら、立て直しに入った時からその字を出し、段が替わるまでそのまま。?k1756rn=0 で前
const K1756RN = !(typeof location !== 'undefined' && /[?&]k1756rn=0(&|$)/.test(location.search));
export function rest(o) {
  return {
    resumeEnd: o.fn, kind: 'rest', max: (o.dur || 14) + 1,
    start(rt, C, m, ctx) {
      const u = rt.player.u;
      if (o.heal !== 0) rt.player.treatWounds(o.heal ?? 0.35);
      // 11/18 クラウド関ヶ原（賤ヶ岳・越前に倣う）：ctx.restHp＝立て直しの段で息を整え、命をその割合まで戻す（傷の重さ K360⑦ は変えない。無ければ今まで通り）
      if (ctx.restHp && u?.alive && u.maxHp && o.heal !== 0) u.hp = Math.max(u.hp, u.maxHp * ctx.restHp);
      for (const g of rt.squadGroups || []) if (g.count) { g.order = 'follow'; if (ctx.calmRest !== false) g.morale = Math.min(100, g.morale + 30); }
      for (const g of (ctx.friends ? ctx.friends(rt) : []).filter((q) => q && q.count)) { if (ctx.calmRest !== false) g.morale = Math.min(100, (g.morale || 60) + 20); g.calm = false; g.order = 'hold'; const c = g.center(); g.anchor = { x: c.x, z: c.z }; }
      rt.unmark('dp'); rt.unzone('dp');
      // 12/05 クラウド 有岡の持ち主（act bot --mobile 525秒：続きの段の間の立て直し六秒のうち二秒半、右上の任務が空＝「任務なし」が二度）：
      //   次の段が任務の一行を書く段（fight・hold・move）なら、済の行を消さずに次の段の一行で上書きする（右上の一行を切らさない）
      const nx = rt.flags.dp?.steps?.[(rt.flags.dp.i ?? -1) + 1];
      if (!(nx && (nx.kind === 'fight' || nx.kind === 'hold' || nx.kind === 'move') && !nx.skip)) rt.after(3.5, () => { const q = rt.objectives.find((x) => x.id === 'dp'); if (q && q.state) rt.objRemove('dp'); });
      else if (K1756RN) { try { const q = nx._o?.obj ?? nx._obj, t = typeof q === 'function' ? q(rt, m) : q; if (t) rt.obj('dp', t, 'main'); } catch (e) {} }   // 次の段の字が、まだ無い物を読む形なら出さない
      if (o.banner) rt.banner(o.banner[0], o.banner[1]);
      if (o.bark) rt.bark(o.bark);   // 戦ごとの文だけ（A022）
      let d = 0.5;
      for (const [who, text, dur] of o.say || []) { const w = typeof who === 'function' ? who(rt, m) : who, t = typeof text === 'function' ? text(rt, m) : text; if (t) { rt.after(d, () => rt.say(w, t, dur || 3.5)); d += (dur || 3.5) + 0.3; } }
      if (o.fn) o.fn(rt, m);
    },
    tick(rt, C, m, ctx, el) { return el >= (o.dur || 14); },
  };
}

// 判断：選んだ事は on(rt, m, i) で mem に残す（時間切れは一つ目）
export function pick(o) {
  const T = o.time || 18;
  return {
    kind: 'pick', max: T + 40, skip: o.skip,
    start(rt, C) { C.i = null; },
    tick(rt, C, m, ctx, el) {
      if (!C.shown) {
        if (rt.choice && el < 30) return false;   // 前の判断が済むまで待つ
        C.shown = true; C.t1 = rt.t;
        if (o.pre) o.pre(rt, m);
        rt.choose(typeof o.title === 'function' ? o.title(rt, m) : o.title, o.options, (i) => { C.i = i; }, T);
        return false;
      }
      if (C.i === null && rt.t - C.t1 > T + 3) { if (rt.choice && rt.choice.onPick) rt.pickChoice(0); if (C.i === null) C.i = 0; }
      if (C.i === null) return false;
      o.on(rt, m, C.i);
      return true;
    },
  };
}

// K153（12/05 クラウド F01・司令塔「湧く時刻を画面から外れた時へずらす」）：続きの段の新手で、本人の周りに見えない所が一つも無かった組（sp.waitView）は、
//   出所が画面に見えている間は立てるのを待ち、画面から外れた時に立てる（最長二十秒・待つ間も毎コマ見えない所を探し直す。過ぎたら今まで通り立てる＝段が止まらない）。待つ間も段は終わらない
function holdInView(rt, C, sp) {
  if (!sp.waitView || sp.spawnVia || !sp.from || !rt.camera || !inViewSpot(rt, sp.from.x, sp.from.z, 14)) return false;
  (C.pend || (C.pend = [])).push({ sp, t: rt.t });
  return true;
}

// 激突：敵の組を出して崩す。later で新手・横槍を足す
//   o = { at, title, sub, obj, foes: (rt, m) => [spec…], later: [{ t, foes, say }], max, reward, onEnd(rt, m, won) }
export function fight(o) {
  return {
    _o: o,
    resumeEnd: o.onEnd, kind: 'fight', max: o.max || 150, limit: o.limit, skip: o.skip,
    killAll: true,   // 寄せた組を全部崩せば済む段（stages.js が札に倒す数を出す）
    start(rt, C, m, ctx) {
      const at = typeof o.at === 'function' ? o.at(rt, m) : o.at;
      C.at = at; C.goal = at; C.later = (typeof o.later === 'function' ? o.later(rt, m) : o.later || []).slice();
      if (o.title) rt.banner(o.title, o.sub || '');
      if (o.startSound !== false) sfx('taiko', 0.8);
      for (const [who, text, dur] of o.say || []) { const t = typeof text === 'function' ? text(rt, m) : text; if (t) rt.say(who, t, dur || 3.5); }
      for (const sp of o.foes(rt, m)) if (!holdInView(rt, C, sp)) spawnFoes(rt, C, ctx, at, sp);
      C.n0 = heads(C.groups);
      // 指定した戦では、門前と同じく遠い鬨が距離に応じて遅れて届く。
      rt.obj('dp', kataFuda('fight', o, C) ?? (typeof o.obj === 'function' ? o.obj(rt, m) : o.obj), 'main');   // K1848 段の型の表（?k1848kata=1 の時だけ）
      if (C.groups[0]) {
        if (o.onShout) o.onShout(rt, C, m, C.groups[0]);
        else rt.army[o.farShout ? 'playFar' : 'play']('eshout', C.groups[0].center(), 1.6);
      }
      const w14 = ctx.k1473 ? k1473Friends(rt, at) : null;   // K1473：本人が遠い間、味方は場の手前で待つ（下の tick で攻めに出す）
      if (w14) { C.k14hold = true; sendFriends(rt, ctx, w14, 'hold'); } else sendFriends(rt, ctx, at, 'attack');
      markFirst(rt, C);
    },
    tick(rt, C, m, ctx, el, dt) {
      const we = wavesEl(rt, C, o, el, 14);
      if (C.k14hold && !C.k14with && (el > 60 || Math.hypot(rt.player.u.pos.x - C.at.x, rt.player.u.pos.z - C.at.z) < 50)) { C.k14hold = false; sendFriends(rt, ctx, C.at, 'attack'); }
      // 12/23 20 UTC クラウドせ（act bot --mobile もしも編 本能寺 126・143秒★★「印『持ち場』に着いても6秒なにも起きない」）：先の組を味方が崩し切った後、
      //   本人が場の「持ち場」のピン（K1219CLR）へ着いても、次の寄せ（later）は着いてからの刻（t:36 など）を待って二十秒あまり誰も来なかった。
      //   先の組が皆崩れ、本人が場の十八m 内に三秒居たら、次の寄せ一つを刻を待たずに出す（whenClear と同じ）。全戦共通・?k1223wc=0 で前
      let wcNow = false;
      if ((!K1223WC_OFF || K1224WC) && C.later.length && !C.pend?.length && we >= 0 && !alive(C.groups).length && C.at) {
        const p = rt.player.u.pos;
        if (Math.hypot(p.x - C.at.x, p.z - C.at.z) < 18) { if (C.wcAt == null) C.wcAt = el; if (el - C.wcAt >= 3) wcNow = true; } else C.wcAt = null;
      } else C.wcAt = null;
      let wcK = -1;
      if (wcNow) { let tMin = Infinity; for (let k = 0; k < C.later.length; k++) if (C.later[k].t < tMin) { tMin = C.later[k].t; wcK = k; } C.wcAt = null; }
      if (wcNow && K1224WC && K1223WC_OFF) C.wcRel = true;
      if (C.wcRel && C.at && dt > 0) {
        const p = rt.player.u.pos, ip = rt._idleP, idle = ip ? rt.t - ip.t : 0;
        if (idle >= 20 && !rt.player.u.swing && Math.hypot(p.x - C.at.x, p.z - C.at.z) < 18) {
          let foe = false;
          for (const g of C.groups) { if (!g || !g.count || g.routed) continue; for (const u of g.units) if (u.alive && Math.abs(u.pos.x - p.x) < 25 && Math.abs(u.pos.z - p.z) < 25) { foe = true; break; } if (foe) break; }
          if (!foe) C.nearT = (C.nearT || 0) + dt;
        }
      }
      for (let k = C.later.length - 1; k >= 0; k--) {
        const w = C.later[k];
        // 12/05 クラウド 手取川の持ち主：w.whenClear の寄せは、先の組が皆崩れた時は刻を待たずに出す（先の組を討った後の十五〜二十秒の空き。印の無い戦は今まで通り）
        // 12/26 クラウド 手取川の持ち主：w.clearNoPend の寄せは、先の組がまだ画面の外で立つのを待つ間（C.pend）は whenClear で出さない（二つの寄せが一度に出て段が一太刀で済むのを止める）
        if (we < w.t && !(w.whenClear && we >= 0 && !alive(C.groups).length && !(w.clearNoPend && C.pend?.length)) && k !== wcK) continue;
        // 12/26 14:10 UTC クラウド 佐和山の持ち主：w.waitFew（人）を書いた寄せは、刻が来ても段の組の残りがその人数より多い間は w.waitMax 秒（既定二十）まで待つ
        //   （三つの組に一度に囲まれて段1 の二分で倒れた・act bot 1347）。書いた寄せだけ・数と強さは同じ
        if (w.waitFew != null && k !== wcK && we < w.t + (w.waitMax ?? 20) && heads(C.groups) > w.waitFew) continue;
        C.later.splice(k, 1);
        if (w.if && !w.if(rt, m)) continue;
        if (w.title) rt.banner(w.title, w.sub || '');
        if (w.say) rt.say(w.say[0], typeof w.say[1] === 'function' ? w.say[1](rt, m) : w.say[1], w.say[2] || 3.5);
        for (const sp of w.foes(rt, m)) if (!holdInView(rt, C, sp)) spawnFoes(rt, C, ctx, C.at, sp);
      }
      if (C.pend?.length) for (let k = C.pend.length - 1; k >= 0; k--) {
        const q = C.pend[k];
        // 待つ間もカメラが動くので、毎コマ見えない所を探し直す（見つかればそこに立てて歩かせる）。二十秒見えたままなら元の所に立てる
        if (rt.t - q.t < (q.sp.waitMax ?? 20) && inViewSpot(rt, q.sp.from.x, q.sp.from.z, 14)) {
          const r = rt.t - (q.rt || 0) > 0.5 && q.sp.retryFrom ? (q.rt = rt.t, q.sp.retryFrom()) : null;
          if (!r) continue;
          q.sp = { ...q.sp, from: r };
          (rt.flags._k153w || (rt.flags._k153w = { n: 0, late: 0, sec: 0 })).moved = (rt.flags._k153w.moved || 0) + 1;
        }
        C.pend.splice(k, 1); spawnFoes(rt, C, ctx, C.at, q.sp);
        if (rt.t - q.t >= (q.sp.waitMax ?? 20) && rt.flags._k153t && typeof q.sp.waitView === 'number') rt.flags._k153t.see1 += q.sp.waitView;   // 待ち切れて見えたまま立てた人数
        { const W = rt.flags._k153w || (rt.flags._k153w = { n: 0, late: 0, sec: 0 }); W.n++; W.sec = Math.round(((W.sec || 0) + rt.t - q.t) * 10) / 10; if (rt.t - q.t >= (q.sp.waitMax ?? 20)) W.late++; }   // 待った秒の合計（段の延び）
      }
      for (const g of alive(C.groups)) if (g.count < 4 && !g._dpFill) { g.noRout = false; g.morale = Math.min(g.morale, 15); }
      nudge(C, el, rt);
      markFirst(rt, C);
      if (ctx.k1473) k1473Come(rt, C, alive(C.groups), dt);
      const g0 = ctx.k1473 ? k1473Near(C, alive(C.groups)) : alive(C.groups)[0];
      C.goal = g0 ? g0.center() : C.at;
      // o.via(rt, goal)：敵へ真っ直ぐには行けない所（二俣の崖の上の塀際）に本人が居る間は、行き先の印を降り口へ向ける（新しい印は足さない）
      const way = o.via ? o.via(rt, C.goal) : null;
      if (way) {
        C.goal = way;
        if (!C.viaOn || C.viaOn !== C.marked) { C.viaOn = C.marked || true; rt.marker('dp', () => C.goal, '持ち場', { h: 3 }); }
      } else if (C.viaOn) { C.viaOn = null; C.marked = null; markFirst(rt, C); }
      // 何人中何人を倒したか（十八の2・BZ）
      rt.objProgress('dp', `敵 ${Math.max(0, (C.nTot || 0) - heads(C.groups))}／${C.nTot || 0}人${C.later.length ? '・まだ来る' : ''}`);
      if (!C.later.length && !C.pend?.length && !alive(C.groups).length && !o.preserveFoes && refill(rt, C, ctx, el, o)) return false;
      return !C.later.length && !C.pend?.length && !alive(C.groups).length;
    },
    end(rt, C, m, ctx) {
      // 時間切れでも、寄せた敵の六割より多くを崩していれば勝ちとする
      // o.timeoutWin：刻を区切った続きの段（上田 11/28）は、刻が来たら残りの敵が退いて済みとする（本人の落ち度でない〔失〕を出さない）
      const won = o.timeoutWin ? true : o.preserveFoes ? !C.timeout : !C.timeout || heads(C.groups) <= Math.max(4, (C.nTot || 0) * 0.4);
      if (!o.preserveFoes) routAll(C);
      // 11/28 23:59 UTC クラウド 木津川口（徳川編）の持ち主（K582）：routAll は士気を0にするだけで、兵が二割を切るまで組は崩れない（army_groups の K645①）。
      //   hunt の組は刻切れの後も本人を狙い続け、木津川口の act bot が岸の櫓の守兵に次の段で斬られて倒れた（436秒）。
      //   timeoutWin の段は「残りは退いて済み」の通り、残った組の狙いを解いて本人から百歩離れた方へ歩いて退かせる（戻って来ないよう筋書きの外に置く）
      // 12/27 22:10 UTC クラウド 三木の一時間の持ち主（act bot --mobile 描かず 2157：三木の続きの段『町口の殿』を討ち減らして済んだ後も、崩れかけで数に入らなかった殿の兵が
      //   立ち直って次の段『兵糧の運び手』に混じり、本人の二十五m 内の敵が 20→30 に積もって本人の討0 が百五十秒・命2 まで削られた）：段に wonFlee が付けば、
      //   刻切れでなく討ち減らして済んだ時も、残りの組を刻切れと同じく崩して逃がす（消さない・走って去るだけ・付けない戦は今まで通り・?k1227wf=0 で前）
      const wonFlee = C.s.wonFlee && o.timeoutFlee && !/[?&]k1227wf=0\b/.test(globalThis.location?.search || '');
      if ((o.timeoutWin && C.timeout || wonFlee) && !o.preserveFoes) {
        const P = rt.player?.u?.pos;
        for (const g of C.groups) {
          if (gone(g) || !g.count) continue;
          const c = g.center();
          let dx = P ? c.x - P.x : 0, dz = P ? c.z - P.z : 1;
          // 12/23 12:40 UTC クラウド 真田丸の持ち主：o.timeoutDir(rt, c, g) を書いた戦だけ、退く向きをその戦が決める（真田丸の続きの段②で、本人の北に居た丸の鉄砲組が本人から離れる向き＝南の寄せ手の後ろへ逃げ、戦場の端 240 の外へ出た★★）
          const td = o.timeoutDir ? o.timeoutDir(rt, c, g) : null; if (td) { dx = td.x; dz = td.z; }
          const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
          g.focus = null; g.fixed = false; g.assault = null; g.fire = false;
          // 11/29 05:50 UTC クラウド 信貴山の持ち主（K582）：o.timeoutFlee の段は歩いて退かせず崩れて逃げさせる（army_think の逃げは塀・崖で三秒詰まると横へ振る）。
          //   山の上では百歩先の行き先が崖の向こうになり、noAI の move のまま一点に重なった（信貴山 0351 622秒『尾根の落人』九人 ★★）
          if (o.timeoutFlee) {
            g.routed = true; g.order = 'flee'; g.noRally = true; g.fleeSet = true; g.fleeDir = { x: dx, z: dz }; g.dest = null; g.path = null;
            for (const u of g.units) if (u.alive && !u.isPlayer && !u.fleeing) { u.routIn = Math.random() * 0.8; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null; u.moraleFleeDir = null; }
            continue;
          }
          g.keepMoveOrder = true; g.noAI = true;
          g.order = 'move'; g.dest = { x: c.x + dx * 100, z: c.z + dz * 100 }; g.anchor = { x: c.x, z: c.z };
          for (const u of g.units) { u.target = null; u.moveTo = null; u.aiT = 0; }
        }
      }
      rt.unmark('dp');
      // K1497（12/25 クラウド 河田の持ち主・kaito「チェックマークが頻繁に現れると簡単すぎる」）：段に quietWin が付けば勝っても〔済〕の印を出さず、黙って次の段の札へ替える（付けない戦は今まで通り・?k1225qw=0 で前）
      if (won) { if (C.s.quietWin && !/[?&]k1225qw=0\b/.test(globalThis.location?.search || '')) rt.objRemove('dp'); else markDone(rt, C); if (o.reward) rt.award((t) => (typeof o.reward === 'function' ? o.reward(t, m) : t.side.push(o.reward)), typeof o.rewardLabel === 'string' ? o.rewardLabel : (typeof o.reward === 'string' ? o.reward : '手柄')); }
      else rt.objFail('dp');
      if (o.onEnd) o.onEnd(rt, m, won);
    },
  };
}

// 持ちこたえ：その場を dur 秒守る。waves で寄せが来る
export function hold(o) {
  const dur = o.dur || 90;
  return {
    resumeEnd: o.onEnd, _obj: o.obj, kind: 'hold', max: dur + 35, limit: o.limit, skip: o.skip, dur89: dur, r89: o.r || 14, real89: !!o.realHold, needHand: o.needHand,
    post: o.realHold ? null : o.label || '持ち場',   // 立ったままだと守った秒が止まる段と、その持ち場の印の名（holdCue）
    start(rt, C, m, ctx) {
      const at = typeof o.at === 'function' ? o.at(rt, m) : o.at;
      C.at = at; C.goal = at; C.inT = 0; C.botRadius = o.r || 14;
      C.waves = (typeof o.waves === 'function' ? o.waves(rt, m) : o.waves || []).slice();
      if (o.title) rt.banner(o.title, o.sub || '');
      if (o.startSound !== false && o.startDrum !== false) sfx('taiko', 0.7);
      for (const [who, text, dur2] of o.say || []) { const t = typeof text === 'function' ? text(rt, m) : text; if (t) rt.say(who, t, dur2 || 3.5); }
      rt.obj('dp', kataFuda('hold', o, C) ?? (typeof o.obj === 'function' ? o.obj(rt, m) : o.obj), 'main');   // K1848 段の型の表
      dropSameMark(rt, o.label);
      rt.marker('dp', at, o.label || '持ち場', { h: 3 });
      rt.zone('dp', at.x, at.z, o.r || 14);
      sendFriends(rt, ctx, at, 'hold');
    },
    tick(rt, C, m, ctx, el, dt) {
      if (ctx.k1473) el -= C.k14walk || 0;   // K1473：寄せの波と守る秒は、本人が持ち場へ着いてから（八王子の石段で、着く前の本人の足元へ波が出て一人で倒れていた）
      const we = wavesEl(rt, C, o, el, o.r || 14);
      for (let k = C.waves.length - 1; k >= 0; k--) {
        const w = C.waves[k];
        // 12/26 クラウド 関ヶ原の持ち主（K1226KA）：w.raw の波は fromArrival の段でも段の始めから数える（本人が歩いて来る間に道で出会わせる・書いた波だけ）
        if ((w.raw ? (C.waveElapsed ?? el) : we) < w.t) continue;
        C.waves.splice(k, 1);
        if (w.if && !w.if(rt, m)) continue;
        if (w.say && !o.onShout) rt.say(w.say[0], typeof w.say[1] === 'function' ? w.say[1](rt, m) : w.say[1], w.say[2] || 3.5);
        let group = null, from = C.at;
        for (const sp of w.foes(rt, m)) { group = spawnFoes(rt, C, ctx, C.at, sp); from = sp.from || from; C.k1433sp = sp; }
        if (o.onShout) { if (group) o.onShout(rt, C, m, group); }
        else rt.army[o.farShout ? 'playFar' : 'play']('eshout', from, 1.6);
      }
      // K1433（12/25 旅の紙の照らし・若御子の陣払い）：寄せが持ち場へ着く前に味方に崩されると、本人は相手が無いまま立って待ち、二十秒で守った秒が
      //   止まり（下の K1212H）、七分の上限で負けた。寄せが尽きて皆崩れ、本人がまだ一人も討たず斬り合ってもいない時は、持ち場の近くから一度だけ寄せ直す
      //   （本人が斬り合って守る決まりは変えない）。?try=1 の時だけ（&k1433hb=0 で切る）
      if (globalThis.__k71off?.('k1433hb') === false && !o.realHold && !C.k1433 && !C.waves.length && C.k1433sp && el >= Math.min(45, dur) && !alive(C.groups).some((g) => !g.routed)
          && (rt.stats?.kills || 0) - (C.k0 || 0) < 1 && (C.nearT || 0) < 10) {
        C.k1433 = true;
        const sp = C.k1433sp, dx = (sp.from?.x ?? C.at.x) - C.at.x, dz = (sp.from?.z ?? C.at.z - 1) - C.at.z, d = Math.hypot(dx, dz) || 1, r = Math.min(d, (o.r || 14) + 14);
        const g = spawnFoes(rt, C, ctx, C.at, { ...sp, name: (sp.name || '寄せ手') + ' 残り', from: { x: C.at.x + dx / d * r, z: C.at.z + dz / d * r } });
        if (g) g._k1433 = true;
      }
      for (const g of alive(C.groups)) if (!o.realHold && g.count < 4 && !g._dpFill && !g._k1433) { g.noRout = false; g.morale = Math.min(g.morale, 15); }
      // 持ちこたえる刻が過ぎ、寄せも尽きたら、残りの敵は気が挫けて崩れやすくなる（いつまでも斬り合いが続かない）
      if (!o.realHold && el >= dur && !C.waves.length) for (const g of alive(C.groups)) if (!g._k1433) { g.noRout = false; g.morale = Math.min(g.morale, 30); }
      nudge(C, el, rt);
      const p = rt.player.u.pos;
      // 持ち場の前へ出て戦っている間も、持ち場を守っていることにする（遠く離れて追い回した時だけ外す）
      // 12/12 クラウド 関ヶ原の持ち主（kaito 12/06「何もしなくても段が進む、は不可」・kaito_play_1211 の 17 の続き）：立ち始めの所が持ち場の内だと、
      //   一歩も動かず刃も振らない本人も「持ち場を守った」と数えられ、味方が寄せを討てば段が済んでいた（関ヶ原の捨て奸・大谷勢の前進など）。
      //   二十秒より長く一歩も動かず刃も振らない間は守った秒に数えない（斬り結ぶ・持ち場の中で動く間は今まで通り）。全戦共通・?k1212hold=0 で前
      const idleH = rt._idleP ? rt.t - rt._idleP.t : 0;
      if (Math.hypot(p.x - C.at.x, p.z - C.at.z) < (o.r || 14) + 30 && (K1212H_OFF || idleH < 20 || rt.player.u.swing)) C.inT += dt;
      else if (C.ringArr) { C.ringArr = false; rt.marker('dp', C.at, o.label || '持ち場', { h: 3 }); }   // K473：着いた後に遠く離れたら持ち場のピンを戻す
      if (o.realHold) {
        if (el >= (C.arrivalScanAt || 0)) {
          C.arrivalScanAt = el + 0.5; C.nearCached = 0;
          if (ctx.friends) for (const g of ctx.friends(rt)) if (!g.routed) for (const u of g.units) if (u.alive && !u.fleeing && !u.woundOut && Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z) < (o.r || 14) + 8) C.nearCached++;
        }
        const near = C.nearCached || 0;
        if (near >= 3 && Math.hypot(p.x - C.at.x, p.z - C.at.z) < (o.r || 14) + 8) C.arrivedHold = (C.arrivedHold || 0) + dt;
        const enemies = C.groups.some((g) => !gone(g) && g.units.some((u) => u.alive && !u.fleeing && !u.woundOut));
        rt.objProgress('dp', near < 3 ? '味方三人を持ち場へ集めよ' : (C.arrivedHold || 0) < 20 ? `列が着いてから守る あと${Math.max(0, Math.ceil(20 - (C.arrivedHold || 0)))}秒` : C.waves.length ? '持ち場を守り、次の寄せを討て' : enemies ? '残る寄せを味方と押し返せ' : '持ち場の列を保った');
        C.goal = C.at;
        return !C.waves.length && !enemies && C.arrivedHold >= 20;
      }
      const left = Math.max(0, Math.ceil(dur - el));
      const n = heads(C.groups);
      if (HOLDPIN && left <= 0 && !C.waves.length && rt.def?.castlePlan?.holdPinFoe && globalThis.__k71off?.('k1486') !== false) holdPinFoe(rt, C);   // K1486（下・?try=1）が効く時は任せる（印を取り合わない）
      rt.objProgress('dp', left > 0 ? `守る あと${left}秒${n ? `・敵 ${n}人` : ''}` : `残りの敵 ${n}人`);
      // 守る場所は敵の中心へ動かさない。追うと味方の列を離れてしまう。
      C.goal = C.at;
      // K1486（kaito 12/25「矢印の方へ行ってもクリアできない」・高原城の段2）：寄せが尽きた後に敵が遠くで止まると、矢印は持ち場を指したままで、
      //   着いて待っても段が済まず（止まった本人は二十秒で守った秒も止まる）上限で負けた。寄せが尽き、持ち場の近くに敵が十秒いない時（か守る秒が済んだ時）は
      //   矢印を残った敵へ移す（守った秒が足りるまでは数に入る二十八m先まで・足りた後は九十m）。守る秒が済んで九十m より遠い残りは退いた事にする。?try=1 の時だけ（&k1486=0 で前）
      if (!C.waves.length && globalThis.__k71off?.('k1486') === false && el >= (C.k1486At || 0)) {
        C.k1486At = el + 1;
        const R0 = (o.r || 14), reach = C.inT >= dur * 0.45 ? 90 : R0 + 28;
        let best = null, bd = Infinity, close = false;
        for (const g of alive(C.groups)) {
          let near = Infinity;
          for (const u of g.units) {
            if (!u.alive || u.gone || u.fleeing || u.woundOut) continue;
            const da = Math.hypot(u.pos.x - C.at.x, u.pos.z - C.at.z), d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
            near = Math.min(near, da);
            if (d < bd && da <= reach) { bd = d; best = u; }
          }
          if (near <= R0 + 8) close = true;
          if (el >= dur && near > 90) { g.noRout = false; g.morale = 0; }
        }
        C.k1486Quiet = close ? 0 : (C.k1486Quiet || 0) + 1;
        if (best && (el >= dur || C.k1486Quiet >= 10)) {
          if (!C.k1486Pin || Math.hypot(best.pos.x - C.k1486Pin.x, best.pos.z - C.k1486Pin.z) > 6) {
            C.k1486Pin = { x: best.pos.x, z: best.pos.z };
            rt.marker('dp', C.k1486Pin, '残りの敵', { h: 3 });
          }
        } else if (C.k1486Pin) { C.k1486Pin = null; rt.marker('dp', C.at, o.label || '持ち場', { h: 3 }); }
        if (C.k1486Pin) C.goal = C.k1486Pin;
      }
      // K1473：寄せが塀の向こうで味方と組み合って来ない時は、十二秒待った所で印を寄せへ移して迎えに出し、会ったら持ち場へ戻す
      //   （八王子の高丸の下で、持ち場に立って待つ本人が「動いていない」と数えられ、七十秒 敵に会えずに負けた）
      if (ctx.k1473?.with) {
        const L = alive(C.groups); k1473Come(rt, C, L, dt);
        const w = !C.k14met && (C.k14wait || 0) > 12 ? k1473Near(C, L) : null;
        if (w) C.goal = w.center();
        if (w !== (C.k14mk || null)) {
          C.k14mk = w;
          if (w) rt.marker('dp', centerOf(w), () => `${w.name || '敵'}・${moraleWord(w.morale)}`, { red: true, group: w });
          else rt.marker('dp', C.at, o.label || '持ち場', { h: 3 });
        }
      }
      if (!C.waves.length && !alive(C.groups).length && refill(rt, C, ctx, el, o)) return false;
      return el >= dur && !C.waves.length && !alive(C.groups).length;
    },
    end(rt, C, m) {
      if (!o.realHold) routAll(C);
      rt.unmark('dp'); rt.unzone('dp');
      const won = o.realHold ? !C.timeout && C.arrivedHold >= 20 : C.inT >= dur * 0.45;
      if (won) { markDone(rt, C); if (o.reward) rt.award((t) => t.side.push(o.reward), o.reward); }
      else { rt.objFail('dp'); if (o.lost) rt.say(o.lost[0], o.lost[1], 3); }
      if (o.onEnd) o.onEnd(rt, m, won);
    },
  };
}

// 移る：組を連れて次の場所へ（途中で待ち伏せが出ることもある）
export function move(o) {
  return {
    resumeEnd: o.onEnd, _obj: o.obj, kind: 'move', max: o.max || 100, skip: o.skip, noCheck: !!o.noCheck,
    start(rt, C, m, ctx) {
      const to = typeof o.to === 'function' ? o.to(rt, m) : o.to;
      C.at = to; C.goal = to; C.amb = o.ambush ? { ...o.ambush } : null; C.label = o.label || '';
      for (const [who, text, dur] of o.say || []) { const t = typeof text === 'function' ? text(rt, m) : text; if (t) rt.say(who, t, dur || 3.5); }
      rt.obj('dp', kataFuda('move', o, C) ?? o.obj, 'main');   // K1848 段の型の表
      dropSameMark(rt, o.label);
      rt.marker('dp', to, o.label || '次の持ち場', { h: 3 });
      rt.zone('dp', to.x, to.z, o.r || 8);
      sendFriends(rt, ctx, to, 'hold');
    },
    tick(rt, C, m, ctx, el) {
      const p = rt.player.u.pos;
      const d = Math.hypot(p.x - C.at.x, p.z - C.at.z);
      if (C.amb && (el > (C.amb.t || 999) || d < (C.amb.d || 0))) {
        const w = C.amb; C.amb = null;
        if (!w.if || w.if(rt, m)) {
          if (w.say) rt.say(w.say[0], w.say[1], w.say[2] || 3);
          if (w.title) rt.banner(w.title, w.sub || '');
          for (const sp of w.foes(rt, m)) spawnFoes(rt, C, ctx, { x: p.x, z: p.z }, sp);
        }
      }
      for (const g of alive(C.groups)) if (g.count < 4 && !g._dpFill) { g.noRout = false; g.morale = Math.min(g.morale, 15); }
      const near = alive(C.groups)[0];
      C.goal = near ? near.center() : C.at;
      if (!C.arr && (d < (o.r || 8) || K1489 && (d < 5 || (C.closeT || 0) > 45 && d < (o.r || 8) + 4))) { C.arr = true;   /* K1489：輪の縁に立って千秒 着かなかった（長島の舟着場） */ C.arrT = el; rt.unmark('dp'); rt.unzone('dp'); if (!o.noCheck) { cpCue(rt, C.at); rt.objDone('dp'); dpArrivedRow(rt, C); } }   // P4（K410）：移る先のピンに着いたら「済」の印と音。K473：一行もその場で済に（前は待ち伏せが片付くか二十五秒後まで済にならなかった）
      rt.objProgress('dp', C.arr ? (near ? `待ち伏せの敵 ${heads(C.groups)}人` : '') : `あと ${Math.round(d)}m`);
      // 着いたら、残った待ち伏せは味方に任せて次へ（25 秒まで待つ）
      return C.arr && (!alive(C.groups).length || el - C.arrT > 25);
    },
    end(rt, C, m) {
      routAll(C);
      rt.unmark('dp'); rt.unzone('dp');
      // K1497（kaito 12/25「走っただけでミッションクリア…全部治して」）：o.noCheck の移る段は着いても〔済〕の印と音を出さず、次の段の札へ黙って替える
      if (C.arr) { if (!o.noCheck) markDone(rt, C); } else rt.objFail('dp');
      if (o.onEnd) o.onEnd(rt, m, !!C.arr);
    },
  };
}

// bot（自動の遊び手）：段の間は、目の前の敵を突き、いなければ段の的へ
export function depthBot(b, inp, goTo) {
  depthBot0(b, inp, goTo);
  // K1489：息が三割五分を切ったら、敵が十m 内に居ない間は走らず歩く（走り続けて息 0〜20 のまま八分、持ち場へ戻れず一人も討てなかった。三方ヶ原）
  const P89 = b.player; if (P89.sta < P89.maxSta * 0.2) P89._k89slow = true; else if (P89.sta > P89.maxSta * 0.6) P89._k89slow = false;   // 二割で歩き、六割で走る（一つの境で行き来すると坂で一歩も進まなかった。刀根坂）
  if (K1489 && inp.runHeld && P89._k89slow && !b.army.nearestEnemy(b.player.u, 10, (o) => !o.fleeing && !o.noTarget && !o.isStruct)) inp.runHeld = false;
  const D = b.flags.dp;
  if (D && D.ctx && D.ctx.ring) steerRing(b, inp, D.ctx.ring);
  if (D && D.ctx && D.ctx.botSteer) D.ctx.botSteer(b, inp);
  if (K1489) botUnstick(b, inp);
}
// K1489（試しの遊び手だけ）：前へ歩いているのに三十秒で八m も進めない時は、八秒だけ横へ回り込む（左右を替えて）。柵や切岸の窪みで千秒 足踏みした（大河内の坂の上・鹿垣、稲葉山の入口曲輪）
export function botUnstick(b, inp) {
  const u = b.player.u, q = b._st89 || (b._st89 = { x: u.pos.x, z: u.pos.z, t: b.t, w: 0, side: 1, until: 0 }), dt = Math.min(0.2, b.t - (q.last ?? b.t));
  q.last = b.t;
  if (Math.hypot(u.pos.x - q.x, u.pos.z - q.z) > 8) { q.x = u.pos.x; q.z = u.pos.z; q.w = 0; }
  if (b.t < q.until) { b.player.yaw = q.yaw; inp.k.add('KeyW'); inp.k.delete('KeyS'); inp.runHeld = false; inp.guardHold = false; return; }
  if ((inp.k.has('KeyW') || inp.k.has('KeyS')) && !b.army.nearestEnemy(u, 6, (o) => !o.fleeing && !o.noTarget && !o.isStruct)) q.w += dt;
  if (q.w > 30) { q.w = 10; q.side = -q.side; q.yaw = b.player.yaw + q.side * 1.75; q.until = b.t + 8; }
}
// 柵の輪（付城など）に bot が突っかからないよう、歩く向きを輪の外回りへ曲げる。ring = { x, z, r, gap（口の向き。0 = +z） }
//   外から輪に当たりそうなら輪に沿って回り、口の前まで来たら入る。内から出る時は口へ向かう
export function steerRing(b, inp, ring) {
  if (!inp.k.has('KeyW')) return;
  const p = b.player, u = p.u;
  const dx = u.pos.x - ring.x, dz = u.pos.z - ring.z, d = Math.hypot(dx, dz) || 1;
  const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), g = ring.gap || 0, gx = Math.sin(g), gz = Math.cos(g);
  const off = Math.abs(Math.atan2(dx * gz - dz * gx, dx * gx + dz * gz));   // 口からの角度のずれ
  if (d < ring.r - 0.4) {
    const ax = dx + fx * 3, az = dz + fz * 3;
    if (Math.hypot(ax, az) > ring.r - 1 && off > 0.3) {
      const ix = ring.x + gx * (ring.r - 3), iz = ring.z + gz * (ring.r - 3);
      const tx = Math.hypot(u.pos.x - ix, u.pos.z - iz) > 2 ? ix : ring.x + gx * (ring.r + 5), tz = Math.hypot(u.pos.x - ix, u.pos.z - iz) > 2 ? iz : ring.z + gz * (ring.r + 5);
      p.yaw = Math.atan2(tx - u.pos.x, tz - u.pos.z);
    }
    return;
  }
  const ax = dx + fx * 4, az = dz + fz * 4;
  if (Math.hypot(ax, az) > ring.r + 2.5) { b.ringSide = 0; return; }
  if (off < 0.45 && fx * dx + fz * dz < 0) return;       // 口の前：そのまま入る
  const t1x = -dz / d, t1z = dx / d;
  if (!b.ringSide) b.ringSide = t1x * fx + t1z * fz >= 0 ? 1 : -1;
  const s = b.ringSide, nx = t1x * s + (dx / d) * 0.35, nz = t1z * s + (dz / d) * 0.35;
  p.yaw = Math.atan2(nx, nz);
}
// 退く向きと構える向きを分ける。近い敵には正面を向けたまま歩く。
function depthWithdraw(b, inp, goTo, x, z, r, guardR = 3.5, run = true) {
  const p = b.player, u = p.u;
  // 通りを指定した戦だけ、構えた横歩きにも同じ曲がり角を使う。
  // 行き先へ直線で引き直すと、町屋や堀へ向かって歩き続けてしまう。
  const way = b.flags.dp?.ctx?.withdrawWay;
  if (way) {
    const goal = p._depthWithdrawGoal || (p._depthWithdrawGoal = { x: 0, z: 0 });
    goal.x = x; goal.z = z;
    const q = way(b.army, u, goal);
    if (q !== goal) { x = q.x; z = q.z; r = q.botRadius ?? r; }
  }
  inp.leftPressed = false; inp.chargeHold = false;
  // 曲がり角を選んだ後は、戦固有の頭や共通の頭で道を選び直さない。
  goTo(p, inp, x, z, r, !!way);
  let foe = b.army.nearestEnemy(u, guardR, (o) => !o.fleeing && !o.noTarget && !b.army.wallBetween(u.pos, u.team, o.pos));
  let ad = guardR;
  for (const o of b.army.threats || []) {
    if (!o.alive || o.fleeing || o.type === 'gun' || o.type === 'bow' ||
        Math.abs(o.pos.y - u.pos.y) >= 3 || b.army.wallBetween(u.pos, u.team, o.pos)) continue;
    const d = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
    if (d < ad) { foe = o; ad = d; }
  }
  inp.guardHold = !!foe; inp.runHeld = run && !foe;
  if (!foe) return;
  if (p.lock && p.lock !== foe) inp.e.add('KeyQ');
  const walk = inp.k.has('KeyW');
  p.yaw = Math.atan2(foe.pos.x - u.pos.x, foe.pos.z - u.pos.z);
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD');
  if (!walk) return;
  const dx = x - u.pos.x, dz = z - u.pos.z;
  const fw = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw);
  const side = -dx * Math.cos(p.yaw) + dz * Math.sin(p.yaw);
  if (Math.abs(fw) > 0.3) inp.k.add(fw > 0 ? 'KeyW' : 'KeyS');
  if (Math.abs(side) > 0.3) inp.k.add(side > 0 ? 'KeyD' : 'KeyA');
}

function depthBot0(b, inp, goTo) {
  const p = b.player, u = p.u, D = b.flags.dp;
  inp.k.delete('KeyW'); inp.k.delete('KeyS'); inp.k.delete('KeyA'); inp.k.delete('KeyD'); inp.k.delete('KeyE'); inp.guardHold = false;
  if (!u.alive) return;
  // 移る下知では、待ち伏せを追わず目的地へ。着いた後は近い敵を払う。
  // K582 11/22 クラウド b_osaka 持ち主：退き口をたどる戦（def.botEvacStick と botEvacuating）は、着いた後に印から離れても敵を払いに行かず印へ戻る
  if (D && D.cur && D.cur.s.kind === 'move' && (!D.cur.arr || (b.def.botEvacStick && b.def.botEvacuating?.(b)))) {
    const q = D.cur.at;
    // K1489：息が尽きたら、敵がそばに居ない間は立ち止まって整える（人と同じ。息0 のまま坂を登れず四分足踏みした。稲葉山の入口曲輪）
    if (K1489) {
      if (p.sta < p.maxSta * 0.12) p._k89rest = true; else if (p.sta > p.maxSta * 0.6) p._k89rest = false;
      if (p._k89rest && !b.army.nearestEnemy(u, 12, (o) => !o.fleeing && !o.noTarget && !o.isStruct)) { inp.runHeld = false; for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) inp.k.delete(k); return; }
    }
    depthWithdraw(b, inp, goTo, q.x, q.z, 4);
    return;
  }
  // 深手：構えたまま、味方の組の中へ下がって息を整える（素直な遊び手の真似。戻れば、また前へ）
  // 傷は自然回復しない。手当てを終えたら、残る深手だけで退避を繰り返さない。
  const needsTreatment = u.hp < u.maxHp * (D?.ctx?.botTreatAt ?? 0.5) && p.treatmentLeft > 0 && !p.bandaged;
  if (needsTreatment || p.sta < p.maxSta * 0.22) b.flags.dpBack = true;
  // 手当て済みで気力が戻れば、近くに敵がいても任務へ戻る。包囲の退避は共通の頭で判断する。
  if (b.flags.dpBack && p.sta > p.maxSta * 0.55 && !needsTreatment) b.flags.dpBack = false;
  // K1489：下がり続けて任務の場から九十m 離れたら戻る（逃げ場を探して九百m 走り、段が終わらなかった。関ヶ原の退き口）
  if (K1489 && b.flags.dpBack && D?.cur?.at && Math.hypot(u.pos.x - D.cur.at.x, u.pos.z - D.cur.at.z) > 90) b.flags.dpBack = false;
  // K1489：手当てできないまま二十五秒下がり続けたら、三十秒は斬り合いへ戻る（敵が八〜十二m に居て手当てできず、百五十秒立ったまま負けた。退き口の柏木の段）
  if (K1489) {
    if (b.t < (p._k89fight || 0)) b.flags.dpBack = false;
    if (!b.flags.dpBack) p._k89back = null;
    else if (b.t - (p._k89back ??= b.t) > 25) { p._k89back = null; p._k89fight = b.t + 30; b.flags.dpBack = false; }
  }
  if (b.flags.dpBack && D && D.ctx) {
    inp.leftPressed = false; inp.chargeHold = false; inp.runHeld = false;
    if (p.treatmentReady) { inp.k.add('KeyE'); return; }
    // 手当ては敵から十二歩以上離れ、六歩以内の味方に守られて初めてできる。
    // 最寄りの隊の中心だけを選ぶと、前線の八歩後ろで手当てを待ち続ける。
    // 止まる範囲の二歩も見込み、生きた味方の後ろに安全な場所を探す。
    const back = p._depthBack || (p._depthBack = { x: 0, z: 0, at: 0, found: false });
    if (!(back.at > b.t)) {
      back.at = b.t + 0.5; back.found = false;
      const friends = D.ctx.friends ? D.ctx.friends(b) : null, squads = b.squadGroups;
      const fn = friends ? friends.length : 0, sn = squads ? squads.length : 0;
      let best = Infinity, bestClear = -1;
      for (let i = 0; i < fn + sn + 1; i++) {
        const g = i < fn ? friends[i] : i === fn ? D.ctx.aidG : squads[i - fn - 1];
        if (!g || !g.count || g.routed) continue;
        for (const mate of g.units) {
          if (mate === u || !mate.alive || mate.fleeing || mate.civ || mate.noTarget || mate.farSim ||
              mate.woundOut || mate.rearWound || mate.stagger > 0 || mate.hp < mate.maxHp * 0.35 ||
              mate.type === 'dummy' || mate.type === 'porter') continue;
          let foe = null, fd = Infinity;
          for (const o of b.army.units) {
            if (!o.alive || o.team === u.team || o.fleeing || o.civ || o.noTarget || o.isStruct ||
                o.type === 'dummy' || o.type === 'porter') continue;
            const d = (o.pos.x - mate.pos.x) ** 2 + (o.pos.z - mate.pos.z) ** 2;
            if (d < fd) { foe = o; fd = d; }
          }
          const q = foe ? foe.pos : D.cur?.goal;
          let ax = q ? mate.pos.x - q.x : 0, az = q ? mate.pos.z - q.z : 0;
          const len = Math.hypot(ax, az);
          if (len < 0.1) { ax = -Math.sin(g.facing); az = -Math.cos(g.facing); }
          else { ax /= len; az /= len; }
          const tx = mate.pos.x + ax * 4, tz = mate.pos.z + az * 4;
          // 戦固有の道幅・足場がある時だけ、休めない候補を外す。
          if (D.ctx.botBackAllowed && !D.ctx.botBackAllowed(b, tx, tz)) continue;
          let clearance = Infinity;
          for (const o of b.army.units) {
            if (!o.alive || o.team === u.team || o.fleeing || o.civ || o.noTarget || o.isStruct ||
                o.type === 'dummy' || o.type === 'porter') continue;
            clearance = Math.min(clearance, (o.pos.x - tx) ** 2 + (o.pos.z - tz) ** 2);
          }
          const distance = (tx - u.pos.x) ** 2 + (tz - u.pos.z) ** 2;
          const safe = clearance >= 14 * 14;
          // 安全な候補では近さを優先。まだ無ければ、敵から最も離れる場所へ退く。
          if (safe ? bestClear < 14 * 14 || distance < best : bestClear < 14 * 14 && clearance > bestClear) {
            back.x = tx; back.z = tz; back.found = true; best = distance; bestClear = clearance;
          }
        }
      }
    }
    // K1473：傷でなく息だけが切れた時は、味方を追って段の場から離れず、段の場へ下がる（八王子で本人が場から 200m 流れ、任務の相手に会えなかった）
    if (back.found && D.ctx.k1473 && !needsTreatment && D.cur?.at && (Math.hypot(D.cur.at.x - u.pos.x, D.cur.at.z - u.pos.z) > 25 || Math.hypot(D.cur.at.x - back.x, D.cur.at.z - back.z) > 30)) { back.x = D.cur.at.x; back.z = D.cur.at.z; }
    if (back.found) {
      depthWithdraw(b, inp, goTo, back.x, back.z, 1.5, 6, false);
      // 馬上では傷を縛れない。安全な退き先へ着いたら降り、通常の手当てを待つ。
      // 降りる場所が塞がれた時も、同じ釦を毎コマ押して知らせを重ねない。
      if (needsTreatment && p.mounted && p.mountT <= 0 &&
          Math.hypot(back.x - u.pos.x, back.z - u.pos.z) <= 1.5 &&
          !b.army.nearestEnemy(u, 12, (o) => !o.fleeing && !o.noTarget && !o.woundOut && !o.isStruct) &&
          !(back.dismountAt > b.t)) {
        inp.e.add('KeyR'); back.dismountAt = b.t + 8;
      }
      return;
    }
  }
  const kz = D && D.ctx && D.ctx.keepZ;   // 川を渡ってはならない段（姉川）：向こう岸の敵は追わない
  // 持ち場の外の敵を候補から外してから選ぶ。最寄りだけ捨てると、内側の敵を見落とす。
  const hold = D?.cur?.s.kind === 'hold' ? D.cur : null;
  const allowed = D?.ctx?.botFoeAllowed;
  // K1489：持ち場へ着く前に槍の届く所へ来た敵は、人なら足を止めて討つ（持ち場の外の敵を見ないまま二m 前で立ち続けた。高原城の東の谷）
  const onWay = K1489 && hold && Math.hypot(u.pos.x - hold.at.x, u.pos.z - hold.at.z) > hold.botRadius + 6;
  let e = b.army.nearestEnemy(u, onWay ? 7 : 14, (o) => (!allowed || allowed(o)) && (!hold || onWay || Math.hypot(o.pos.x - hold.at.x, o.pos.z - hold.at.z) <= hold.botRadius) && !o.noTarget && !o.woundOut && !o.invuln && !o.fleeing && o.type !== 'dummy' && (kz === undefined || o.pos.z > kz) && (!D?.ctx?.routeFight || (Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, u.team, o.pos, false))));
  // 構えを解いて突くまでの半秒は相手を保つ。近い兵が入れ替わるたびに
  // 待ちをやり直すと、密集した辻で一度も突けない。
  const previous = p.botStrikeFoe;
  if (p.botStrikeUntil > p.time && previous?.alive && previous.team !== u.team &&
      (!allowed || allowed(previous)) &&
      !previous.fleeing && !previous.woundOut && !previous.noTarget && !previous.invuln &&
      Math.abs(previous.pos.y - u.pos.y) < 3 && (kz === undefined || previous.pos.z > kz) &&
      Math.hypot(previous.pos.x - u.pos.x, previous.pos.z - u.pos.z) < (p.weapon === 'sword' ? 1.7 : 2.8) &&
      !b.army.wallBetween(u.pos, -1, previous.pos, false)) e = previous;
  if (e && !onWay && D?.cur?.s.kind === 'hold' && Math.hypot(e.pos.x - D.cur.at.x, e.pos.z - D.cur.at.z) > D.cur.botRadius) e = null;
  // 攻める段では、任務の印に着いても寄せ手が遠ければ、その隊の生きた兵へ進む。
  // 谷道の寄せを止める段は、持ち場の範囲に残る任務の敵も探す。
  // 平均位置で止まり、離れて残った侍を待ち続けない。他の守る段は近い敵だけを迎える。
  if (!e && D?.ctx?.botSeek && (D.cur?.s.kind === 'fight' || (hold && D.ctx.botSeekHold))) {
    e = b.army.nearestEnemy(u, D.ctx.botSeek, (o) => (!allowed || allowed(o)) && (!hold || Math.hypot(o.pos.x - hold.at.x, o.pos.z - hold.at.z) <= hold.botRadius) && !o.noTarget && !o.woundOut && !o.invuln && !o.fleeing && o.type !== 'dummy' && D.cur.groups.includes(o.group) && (kz === undefined || o.pos.z > kz) && Math.abs(o.pos.y - u.pos.y) < 3 && !b.army.wallBetween(u.pos, u.team, o.pos, false));
  }
  if (e) {
    const d = Math.hypot(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    // 刀で槍の間合いに止まると、振っても届かず敵の槍だけを受ける。
    const reach = p.weapon === 'sword' ? 1.7 : 2.8;
    // 前の敵へ狙いが残ると、更新時に向きを戻されて今の相手へ届かない。
    if (p.lock && p.lock !== e) inp.e.add('KeyQ');
    p.yaw = Math.atan2(e.pos.x - u.pos.x, e.pos.z - u.pos.z);
    if (d > reach * 0.85) goTo(p, inp, e.pos.x, e.pos.z, reach * 0.85);
    inp.leftPressed = d < reach && !e.invuln && p.cd <= 0 && !p.pending && p.sta >= 18;
    // 構えをくじで解かず、実際に振りかぶる敵へ向ける。
    let attacker = null, ad = 10, impact = Infinity, threatN = 0;
    for (const o of b.army.threats || []) {
      if (!o.alive || o.fleeing || o.type === 'gun' || o.type === 'bow' ||
          Math.abs(o.pos.y - u.pos.y) >= 3 || b.army.wallBetween(u.pos, -1, o.pos)) continue;
      const nd = Math.hypot(o.pos.x - u.pos.x, o.pos.z - u.pos.z);
      if (nd >= 10) continue;
      threatN++;
      // 近い相手の長い振りかぶりより、今届く別の槍を先に受ける。
      const soon = o.swing && !o.swing.done ? 0 : o.atk ? o.atk.t : nd / Math.max(1, o.run);
      if (soon < impact || (soon === impact && nd < ad)) { attacker = o; ad = nd; impact = soon; }
    }
    inp.guardHold = !!attacker;
    if (attacker) {
      if (p.lock && p.lock !== attacker) inp.e.add('KeyQ');
      inp.k.delete('KeyW');
      p.yaw = Math.atan2(attacker.pos.x - u.pos.x, attacker.pos.z - u.pos.z);
      // 防御で向き直っても、この段の足場と持ち場の外へは踏み込まない。
      if (ad >= reach && !attacker.charging && (!allowed || allowed(attacker) &&
          (!hold || Math.hypot(attacker.pos.x - hold.at.x, attacker.pos.z - hold.at.z) <= hold.botRadius))) inp.k.add('KeyW');
      inp.leftPressed = ad < reach && !attacker.invuln && p.cd <= 0 && !p.pending && p.sta >= 18;
    }
    // 槍は構えたまま押すと短い払いになる。敵の隙で構えを解き、突きの間合いを使う。
    // 解いてから半秒は同じ相手を見て待ち、毎コマ構え直して反撃を消さない。
    const foe = attacker || e, fd = attacker ? ad : d;
    // 味方へ振っている敵には横から突ける。自分への打ち込みだけを受ける。
    const attacking = (foe.atk && foe.atk.target === u && !foe.atk.bow) ||
      (foe.swing && !foe.swing.done && foe.swing.target === u) || (foe.charging && foe.target === u);
    // 一人だけの長い振りかぶりなら、構えを解く半秒と突きの出が間に合う時に反撃する。
    const guardWait = p.guard ? 0.45 : Math.max(0, 0.45 - (p.time - (p.guardOffT ?? -9)));
    const winding = threatN === 1 && foe.atk?.target === u && !foe.atk.bow &&
      !foe.atk.ranged && foe.atk.t > guardWait + 0.2 && !foe.charging && !(foe.swing && !foe.swing.done);
    const safe = fd < reach && !foe.invuln && (!attacking || winding);
    const opening = safe && (winding || p.counterT > 0 || foe.cd > 0.3 || foe.stagger > 0.3 || foe.target !== u);
    if (!safe || p.botStrikeFoe !== foe) p.botStrikeUntil = 0;
    if (opening && !(p.botStrikeUntil > p.time)) { p.botStrikeFoe = foe; p.botStrikeUntil = p.time + 0.7; }
    const striking = safe && (opening || p.botStrikeUntil > p.time);
    if (p.weapon === 'sword' || p.weapon === 'spear') {
      inp.guardHold = !!attacker && !striking;
      inp.leftPressed = striking && p.cd <= 0 && !p.pending && p.sta >= 18 &&
        (p.weapon === 'sword' || (!p.guard && p.time - (p.guardOffT ?? -9) > 0.45));
    }
    // 休む段で組は追従へ戻る。有岡の攻める段では再び組へ号令する。
    // 遠い敵への移動中に同じ号令を重ねると取り消しになるため待つ。
    const g = b.squadGroups[0];
    const attackOrders = !b.def.botOrders || (D?.ctx?.botAttackOrders && D.cur?.s.kind === 'fight');
    if (attackOrders && b.squad.length && g?.count && g.order !== 'attack' &&
        !(g.order === 'move' && p.lastCmd?.id === 'attack') && d < 20 && !(b.botCmdT > b.t)) {
      inp.e.add('KeyC'); b.botCmdT = b.t + 4.5;
    }
    return;
  }
  const q = D && D.cur && D.cur.goal;
  if (q) goTo(p, inp, q.x, kz === undefined ? q.z : Math.max(q.z, kz + 3), 4);
}
