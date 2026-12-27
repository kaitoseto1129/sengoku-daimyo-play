// ======================================================================
// 三木城・大村の合戦 大村坂の後：城の二度目の出撃（約8分〜11分半）
// 構成：docs/oda15_plan_1108.md の 26（9〜12 三木城側出撃・包囲陣を守る）。
// 大村坂を取った後、城の門が開き、別所の手が手薄の平田の付城へ打って出る。
// 流れ：使番の急報 → 大村から平田へ駆け戻る（移る間：俵を担ぐ味方・秀吉の馬廻が追い越す）
//   → 木戸で一の寄せ（二十人）→ 城から鉄砲・二の寄せ（二十人）→ 退けたら段の終わり。
// 寄せ手は少数の本物の兵（本物の兵の総数が二百二十人を超える時は人数を減らす）。敵の体力は変えない。
// ======================================================================
import { sfx } from '../audio.js';
import { enemyGroup } from '../bhelp.js';
import { dress } from '../b_inabayama.js';
import { RANKS } from '../state.js';
import { chargeFujinBlocks } from '../mass_charge.js';   // K467
// 12/20 02 UTC クラウド 三木の一時間の持ち主（act bot --mobile 0153-2 の位置の記録：この段の 307〜382秒、本人は木戸 (-77,-46) に立ったまま
//   二十五m 内の敵0・討0 で、前の味方の壁が寄せ手を討ち切り「木戸を二十秒守った」で済んだ＝kaito 12/06「任務は本人がやらないと進まない」）：
//   退く下知は、本人がこの段で二人討ってから（木戸の六十m 内に敵が居ない時と、三の手から百十秒たてば今までどおり＝止まらない）。本人の十五m 内に敵の無いまま六秒たてば、
//   木戸の六十m 内の一番近い寄せ手の組を本人へ打ち掛からせる（兵の数・強さは同じ）。?k1220ds=0 で前
const K1220DS = !(typeof location !== 'undefined' && /[?&]k1220ds=0(&|$)/.test(location.search));
// 12/23 20:50 UTC クラウド 三木の一時間の持ち主（act bot 0608・0608-3：この段が八十九秒・本人の討0 のまま済んだ＝味方が寄せ手を討ち切り、
//   「木戸の六十m 内に敵無し」で退かせていた）：木戸へ戻ってから本人が二人討つまで、本人の組の刃を四分の一・ほかの味方の刃をさらに四割に
//   （①②と同じ手・兵の数と強さは同じ・段の百五十秒で元へ）。「敵無し」で退かせるのは段の百二十秒から。?k1223dk=0 で前
const K1223DK = !(typeof location !== 'undefined' && /[?&]k1223dk=0(&|$)/.test(location.search));
const K1224DR = !(typeof location !== 'undefined' && /[?&]k1224dr=0(&|$)/.test(location.search));
// 12/24 22:45 UTC クラウド 三木の一時間の持ち主（act bot --mobile 描かず 2226・2231：この段が百二十秒・本人の討0。位置の記録 2231 で一の寄せは二十人の書きが
//   生きて二人・二の手・三の手（後備え）は零人＝本物の兵の上限（K1270・150）で名の無い兵が削られ、寄せが来ないまま「木戸の辺りに敵無し」の百二十秒で済んでいた）：
//   寄せ手の組は書いた人数まで上限の外で出し、歩く間に眠らせない（共通の capKeep・_noShed）。後備えが上限か眠らせで六人に届かなければ、城から同じ規模の手を出す（数・強さは同じ・?k1224ws=0 で前）
const K1224WS = !(typeof location !== 'undefined' && /[?&]k1224ws=0(&|$)/.test(location.search));
// 12/24 23:45 UTC クラウド 三木の一時間の持ち主（act bot --mobile 描かず 2345 の位置の記録：木戸で本人の二十m 内に味方が七十五〜九十三人、
//   寄せ手は本人の三m まで来ても周りの味方に先に討たれ、この段の本人の討0・2303 も同じ）：本人が木戸で二人討つまで（段の百五十秒まで）、
//   本人の十二m 内の寄せ手には、本人でない者からの傷を四分の一に（共通の takeNonPlayer。兵の数・強さ・本人の刃は同じ）。?k1224tn=0 で前
// 12/25 00:15 UTC クラウド 三木の一時間の持ち主（act bot 0001・0001-2 の位置の記録：一の手が立った一秒の内に十五人のうち七〜八人が無傷のまま外され（gone）、三〜四人で木戸へ来た）：
//   訳は b_miki.js の携帯の間引き tedoMemCap（tedorigawa/yasumi.js）で、本人から百二十m 外を歩く組（path）を六人・三人まで削っていた（K1224WS の capKeep・_noShed は見ない）。
//   寄せ手と後備えの兵に keepReal（どの間引きも外さない決まりの印）を付ける（数・強さは同じ・本物の兵の上限は寄せの間だけ越える）。?k1225kr=0 で前
const K1225KR = !(typeof location !== 'undefined' && /[?&]k1225kr=0(&|$)/.test(location.search));
function keepWaves(S) {
  for (const L of [S.waves, S.back || []]) for (const g of L) if (g?.units) for (const u of g.units) if (u.alive && !u.gone) u.keepReal = true;
}
const K1224TN = !(typeof location !== 'undefined' && /[?&]k1224tn=0(&|$)/.test(location.search));
// 12/25 03 UTC クラウド 三木の一時間の持ち主（00:28 の行の【未】：bot 0008・0008-2 で寄せ手が本人の五十m 手前（浅瀬の側）の味方の壁に討ち切られ、
//   段6 の本人の討0 が残る＝K1224TN は本人の十二m 内だけ）：本人が木戸に居て二人討つまで（段の百五十秒まで）、木戸の七十m 内の寄せ手の組は
//   本人へ向かい（focus）、本人の四十m 内の近い四人だけ本人を先に狙い（共通の u.meFirst）本人でない者からの傷を四分の一に（兵の数・強さ・本人の刃は同じ）。?k1225tw=0 で前
const K1225TW = !(typeof location !== 'undefined' && /[?&]k1225tw=0(&|$)/.test(location.search));
const K1225TW2 = !(typeof location !== 'undefined' && /[?&]k1225tw2=0(&|$)/.test(location.search));
// 12/25 05:50 UTC クラウド 三木の一時間の持ち主（0502 の位置の記録：大村坂の段が木戸の八m 内で済み、この段の初めに本人はもう木戸に居た。
//   一の寄せは城の口から百二十m を毎秒3.2m で歩き、着いたのは四十二秒の後＝木戸で敵0 のまま四十秒余り待った）：本人がもう木戸に居る時だけ、
//   一の寄せを城の口でなく南岸の道の曲がり（城の口から三十m 先・本人から八十m・柵の向こう）から駆け足（毎秒4.4m）で出す（数・強さ・台詞は同じ）。?k1225w1=0 で前
const K1225W1 = !(typeof location !== 'undefined' && /[?&]k1225w1=0(&|$)/.test(location.search));
// 12/26 23:40 UTC クラウド 三木の一時間の持ち主（22:55 の行の【未】①：act bot 2223 の位置の記録で、この段の 282→434秒、一の寄せ「城から出た別所勢」二十人が
//   段の八秒目に城の口 (24,-14) から歩き出し、百十m を毎秒3.2m で五十九秒目（341秒）にやっと木戸へ着いた。本人は十四秒目に木戸へ戻り、
//   その間の四十五秒は後備えの二〜五人だけ・本人の討0 で待った＝待つだけの長い段〔K1497・K658〕）：
//   一の寄せは段の二秒目に城の口から出し、初めから駆け足（毎秒4.4m・遅れを待たない paceFree）で木戸へ寄せる（出る所・人数・強さ・道は同じ＝画の中に湧かせない・?k1226w1r=0 で前）
const K1226W1R = !(typeof location !== 'undefined' && /[?&]k1226w1r=0(&|$)/.test(location.search));

export const DESHIRO_LEN = 180;   // 長引いた時に木戸を守れているか確かめる秒

export function start(rt, ctx) {
  const F = rt.flags;
  if (F.step >= 3) return;
  F.step = 3; F.stepT = rt.t;
  const S = (F.mkSally = { t0: rt.t, waves: [], w1: false, w2: false, arrived: false, done: false, said: {} });
  rt.setPhase('sally2'); rt.objProgress('main', '');
  rt.objDone('main');
  rt.unmark('omura'); rt.unzone('omura');
  rt.obj('main', '平田の付城へ戻り、木戸を守れ', 'main');
  sfx('horagai', 0.7);
  rt.army.playFar('taiko', ctx.castle, 0.8);
  rt.say('使番', '三木城の門が開いた！　別所勢が平田へ来るぞ！', 4.5);
  rt.after(5, () => { if (!rt.over && !F.ending && F.step === 3 && F.mkSally === S && !S.done) rt.say('羽柴秀吉', '大村は取った。平田へ戻り、木戸を守れ！', 4.5); });
  ctx.rally(rt);
  refill(rt);
  // 後備えそのものを二・三の寄せに使う。同じ寄せを別に増員しない。
  // 南岸の道に細い縦隊で控える。広い槍列の翼を川へはみ出させない。
  // 11/18 クラウド kaito2（歯ごたえ・act bot「無傷で25人」・描かずの数え 270〜360秒に本人の30m内の敵1〜3人）：後備えを厚く
  // 12/12 14時 クラウド三木（spawn_scan 描かず・iPhone の見なし：450秒の一コマ 74ms＝後備え二組の三十六人を出城の札・号令と同じ一コマで作っていた）：
  //   二組めは〇・三秒あとに作る（置き場・人数・強さは同じ。二の手は二十秒より後なので間に合う）。?k1212m=0 で前
  if (!/[?&]k1212m=0(&|$)/.test(globalThis.location?.search || '')) {
    S.back = [backline(rt, ctx, -38, -46, 20)];
    rt.after(0.3, () => { if (!rt.over && !F.ending && F.mkSally === S && !S.done) S.back.push(backline(rt, ctx, -26, -52, 16)); });
  } else S.back = [backline(rt, ctx, -38, -46, 20), backline(rt, ctx, -26, -52, 16)];
}

// 11/18 見回り（クラウド25・act bot 387秒）：大村坂までの斬り合いで組が皆、逃げたか倒れたまま、この段の号令「突撃」が空を切った。
//   駆け戻る間に、平井山の陣から組の者を呼び直す（足りない分だけ・本人の後ろ）。組の居ない身分では何もしない
// 11/18 クラウド kaito2（act bot 325秒：寄せを厚くした後、組15人のうち11人が逃げたか傷で動けず「突撃」が空を切った）：
//   二の手・三の手の前にも、木戸の守り手から足りない分を組へ呼び直す。傷で退いた者も欠けに数える。本物の兵の上限は越えない
function refill(rt) {
  // 11/18 クラウドロ三（act bot：組29人のうち21人が逃げ散ったまま「突撃」が空を切る）：生きている組の者の逃げ・浅手の退きを呼び戻す（天王寺 K365 と同じ）
  for (const s of rt.squad || []) if (s.alive && !s.gone && !s.dying) {
    if (s.fleeing) { s.fleeing = false; s.moraleFleeDir = null; s.fright = 0; s.backUntil = 0; s.routIn = undefined; s.target = null; s.atk = null; }
    if (s.rearWound) s.rearWound = null;
    if (s.woundOut && s.woundOut.t !== Infinity && !s.invuln) { s.woundOut = null; s.noTarget = false; }
  }
  // 11/18 21:30 クラウド kaito2（act bot 359秒：組15人のうち13人が逃げ、組は五つとも order 'flee'・routed のまま。頭の無い呼び直しの組は
  //   士気二十二を割ると十秒の間にまた崩れた）：崩れの印と一緒に逃げの下知も外して本人に付かせ、この段の間は本人の組を崩れさせない（段の終わりに元へ）
  const S = rt.flags.mkSally;
  for (const g of rt.squadGroups || []) if (g.count) {
    if (S && !S.squadNoRout) S.squadNoRout = new Map();
    if (S && !S.squadNoRout.has(g)) { S.squadNoRout.set(g, g.noRout); g.noRout = true; }
    if (g.routed || g.order === 'flee') { g.order = 'follow'; g.fleeSet = false; g.fleeDir = null; }
    g.routed = false; g.morale = Math.max(g.morale || 0, 42);
  }
  steady(rt);
  const want = RANKS[rt.G?.rank]?.squad || 0;
  const able = rt.squad.filter((u) => u.alive && !u.downed && !u.fleeing && !u.woundOut && !u.evacuatedWound).length;
  let real = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct) real++;
  // 倒れた組の者も戦場に残るため、十秒ごとの呼び直しで上限を超えて増やさない。
  // 三度の寄せは控えが置けない時にも各六人出るため、その分の枠を残す。
  const n = Math.min(Math.max(0, want - able), Math.max(0, 232 - real));
  if (want > 0 && n > 0) {
    const p = rt.player.u.pos, a = rt.player.yaw || 0;
    try { rt.makeSquad({ x: p.x - Math.sin(a) * 5, z: p.z - Math.cos(a) * 5 }, a, [{ kind: 'spear', n }]); } catch (e) { /* 呼べなければ今の組のまま */ }
  }
}

// 11/18 03:55 クラウド kaito2（act bot 678秒：出城の段で組の二十人が皆、士気0で逃げた）：大村坂の斬り合いで減った士気のまま木戸へ着き、
//   一の寄せですぐ崩れていた。付城の柵の内で守り手と並び直した組（崩れていない者）は、帰着と二・三の手の前に士気を七十まで戻す。逃げている者は共通の呼び戻しに任せる
function steady(rt) {
  const seen = new Set();
  for (const u of rt.squad) {
    const g = u.group;
    if (!g || seen.has(g) || g.routed || !u.alive || u.fleeing) continue;
    seen.add(g); g.morale = Math.max(g.morale || 0, 70); g.wavered = false;
  }
}

// 12/12 15時 クラウド三木（spawn_scan 描かず・iPhone の見なし：459秒の一の手 16人を一コマで作り 51ms・450秒の後備え一組めも同じ）：
//   寄せ手と後備えは、侍と弓をその場で、足軽を一コマ二人ずつ作る（bhelp の queue:'foot'・山中城と同じ。数・並び・強さは同じ）。?k1212q=0 で前
const K1212Q = /[?&]k1212q=0(&|$)/.test(globalThis.location?.search || '') ? {} : { queue: 'foot' };

function backline(rt, ctx, x, z, n) {
  if (rt.world.walkable?.(x, z) === false) return null;
  let real = 0; for (const u of rt.army.units) if (u.alive && !u.isStruct) real++;
  n = Math.min(n, Math.max(0, 220 - real));
  if (n < 4) return null;
  const g = enemyGroup(rt, { fixed: true, ...K1212Q, faction: 'bessho', name: '城から出た手の後備え', anchor: { x, z }, facing: -Math.PI / 2, formation: 'column', colW: 3, spacing: 1.1, roadColumn: true, arriveCount: 2, arriveRadius: 4, aggro: 12, seekRange: 16, fleeDir: { x: 1, z: 0.4 } },
    dress([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: n - 4 }, { type: 'bow', n: 2 }], ctx.bessho));
  g.order = 'hold'; g.stay = true; g.dmgMult = 0.45;
  if (K1225KR) kr(rt, g);
  return g;
}

// 控えた同じ兵を寄せ手に数え、倒れた者は補充しない。
function sendBack(rt, ctx, n) {
  const S = rt.flags.mkSally, g = S.back && S.back.shift();
  // 足場が無く控えを置けなかった時だけ、城から同じ規模の手を出す。
  if (!g) return wave(rt, ctx, n, 2);
  if (K1224WS && (g.units.filter((u) => u.alive && !u.fleeing).length < 6 || g._rfBank?.n)) { if (!ctx.gone(g)) ctx.flee(g); return wave(rt, ctx, n, 2); }
  S.waves.push(g);
  if (ctx.gone(g)) return g;
  // 木戸の八歩手前で整列を終えず、守り手のいる木戸まで攻め寄せる。
  g.dmgMult = 1; g.stay = false; g.order = 'path'; g.path = [[ctx.gate.x, ctx.gate.z]]; g.pathIdx = 0; g.march = false;
  g.speed = Math.max(g.speed || 0, 3.2);
  g.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.onArrive = null; q.seekRange = 40; q.focus = atPlayer(rt, ctx); q.gateT = rt.t; };
  return g;
}

// 木戸に着いた寄せ手は、木戸を守る本人へ真っ先に打ち掛かる（大村の三太夫の先手と同じ。本人が木戸を離れていれば木戸の守り手へ）
function atPlayer(rt, ctx) {
  const me = rt.player.u, G = ctx.gate;
  return me.alive && Math.hypot(me.pos.x - G.x, me.pos.z - G.z) < 25 ? me : null;
}

function wave(rt, ctx, n, bows, quick) {
  const F = rt.flags;
  let real = 0; for (const u of rt.army.units) if (u.alive) real++;
  const room = Math.max(6, Math.min(n, 220 - real));
  const list = [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: Math.max(2, room - 2 - bows) }];
  if (bows) list.push({ type: 'bow', n: bows });
  const qp = quick && ctx.sallyPath?.length > 2 ? ctx.sallyPath[1] : null;   // 南岸の道の曲がり
  const at = qp && rt.world.walkable?.(qp[0], qp[1]) !== false ? { x: qp[0], z: qp[1] } : ctx.sallyFrom;
  const g = enemyGroup(rt, { fixed: true, ...K1212Q, faction: 'bessho', name: '城から出た別所勢', anchor: { x: at.x, z: at.z }, facing: -Math.PI / 2,
    formation: 'column', colW: 3, spacing: 1.1, roadColumn: true, arriveCount: 2, arriveRadius: 4, aggro: 12, fleeDir: { x: 1, z: 0.4 } },
  dress(list, ctx.bessho));
  if (K1224WS) {
    g.capKeep = list.reduce((a, e) => a + (e.type === 'samurai' || e.type === 'bow' ? 0 : e.n), 0);   // 一コマ二人ずつの足軽の分（侍と弓はその場で立つ）
    g._noShed = true; g._rfNoSleep = true; g.noSleepFar = true;   // 城から歩く間（本人から遠い・画の外）に real_focus が三人まで眠らせていた（位置の記録 2248：十三人立って三人に）
  }
  g.order = 'path'; g.path = [[at.x, at.z], ...ctx.sallyPath.slice(at === ctx.sallyFrom ? 0 : 2).map((p) => p.slice())]; g.pathIdx = 0; g.march = false;
  // 浅瀬までの道順は保ち、最後だけ木戸の守備位置へ詰める。
  g.path[g.path.length - 1] = [ctx.gate.x, ctx.gate.z];
  g.speed = Math.max(g.speed || 0, at === ctx.sallyFrom ? 3.2 : 4.4);
  g.onArrive = (q) => { q.order = 'attack'; q.formation = 'yari'; q.march = false; q.onArrive = null; q.seekRange = Math.max(q.seekRange || 0, 40); q.focus = atPlayer(rt, ctx); q.gateT = rt.t; };
  F.mkSally.waves.push(g);
  if (K1225KR) kr(rt, g);
  return g;
}

// 12/25（上の K1225KR）：今立った兵に印を付け、一コマ二人ずつ立つ残りは立ち終わるまで刻みごとに付ける（間引きは一秒ごと）
function kr(rt, g) {
  const mark = () => { for (const u of g.units) if (u.alive && !u.gone) u.keepReal = true; };
  mark();
  for (const d of [0.1, 0.2, 0.35, 0.5, 0.75, 1]) rt.after?.(d, mark);
}

// 遠くに残った弓兵一人で次の寄せを七十秒待たせない。後備えは数えない。
function wavesBroken(S, ctx) {
  let total = 0, fighting = 0;
  for (const g of S.waves) {
    total += g.units.length;
    if (ctx.gone(g)) continue;
    for (const u of g.units) if (u.alive && u.hp > 0 && !u.gone && !u.dying &&
      !u.fleeing && !u.woundOut && !u.evacuatedWound && !u.noTarget) fighting++;
  }
  return total > 0 && fighting <= Math.floor(total * .2);
}

// 毎コマ（半秒ごと）。段が終わったら true。
export function tick(rt, ctx) {
  const F = rt.flags, S = F.mkSally;
  if (!S || S.done) return false;
  if (K1225KR) keepWaves(S);
  const t = rt.t - S.t0, p = rt.player.u.pos, G = ctx.gate;
  const once = (k, fn) => { if (!S.said[k]) { S.said[k] = true; fn(); } };
  // 11/18 クラウド kaito2（act bot「6分で6人・斬り合う相手が少なくて退屈」・味方の討ち取り86）：木戸の守り手と秀吉の手が寄せ手を先に討ち切っていた。
  //   寄せが来てからは、本人の組でない味方の刃を四割に（本人の前に斬り合う相手を残す。兵の数と敵の強さは変えない）。段の終わりに元へ
  if (S.w1 && !S.allyMult) {
    S.allyMult = new Map();
    for (const g of rt.army.groups) if (g.team === 0 && !g.isPlayerSquad && !g.civ) { S.allyMult.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * 0.4; }
  }
  // 11/18 クラウドロ三（act bot 356秒：組25人のうち19人が逃げ・傷で動けず「突撃」が空を切る）：段の間、二十秒ごとに足りない分を呼び直す
  // 11/18 夜50-32（act bot 483・520秒：二十秒の間に組の十一〜十二人が崩れて逃げ、その間の「突撃」が空を切る）：十秒ごとに
  if (t >= 20 && t - (S.refillT || 0) >= 10) { S.refillT = t; refill(rt); }
  // 駆け戻る間の出来事
  if (t >= 18) once('tawara', () => rt.say('足軽', '俵を陣へ運べ！　城へは一俵も渡すな！', 3));
  if (t >= 34) once('uma', () => { rt.army.playFar('hooves', p, 0.8); rt.say('使番', '馬廻が先に行くぞ！　平田の木戸へ急げ！', 3.5); });
  // 11/18 19:30 クラウド kaito2（中学生 bot 2本：本人が木戸の東三十〜四十mで浅瀬から来る寄せ手と斬り合い、木戸の十八m内へは入らず
  //   「戻った」にならないまま段が414〜551秒に延びた）：寄せが出て二十秒たてば、木戸の四十五m内で受けていれば戻ったと見る
  const gd = Math.hypot(p.x - G.x, p.z - G.z);
  if (!S.arrived && (gd < 18 || S.w1 && rt.t - S.w1T >= 20 && gd < 45)) {
    S.arrived = true; S.arrivedT = rt.t; rt.say('組頭', '平田の木戸を守るぞ！　槍を構えよ！', 4);
    S.k0 = rt.stats?.kills || 0;
    // 先に木戸へ着いて味方と斬り合う一の寄せも、着いた本人へ向ける（寄せ手の着いた時に本人がまだ居なかった分）
    for (const g of S.waves) if (!ctx.gone(g) && g.order === 'attack' && !g.focus) g.focus = atPlayer(rt, ctx);
    steady(rt);
  }
  // 11/18 ス五（act bot 248秒：行き先の木戸の印に着いて六秒何も起きない）：印の七m内に着いたら一度だけ組頭が声を掛ける
  if (S.arrived && Math.hypot(p.x - G.x, p.z - G.z) < 7) once('atgate', () => rt.say('組頭', '列を離れるな！　木戸を抜かせるな！', 3.5));
  // 11/18 03:40 クラウド kaito2（描かずの数え：木戸に着いてから一の寄せが来るまで約四十五秒、本人の三十m内の敵0〜7）：
  //   城の口から木戸までは百二十mあり、帰着の後に出すと着くまで四十秒かかった。駆け戻りの初め（八秒）に城を出し、本人の帰着と同じ頃に木戸へ着かせる
  if (!S.w1 && (t >= (K1226W1R ? 2 : 8) || S.arrived)) {
    S.w1 = true; S.w1T = rt.t;
    { const g1 = wave(rt, ctx, 20, 0, K1225W1 && S.arrived); if (K1226W1R && g1) { g1.speed = Math.max(g1.speed || 0, 4.4); g1.paceFree = true; } }   // paceFree：遅れた兵を十二秒待たず駆けて追わせる（共通の marchPace・2350 で一の寄せが五十秒目まで来なかった）
    rt.army.playFar('toki', ctx.sallyFrom, 0.9);
    rt.say('物見', '城兵二十人ほどが浅瀬を渡る！　木戸へ来るぞ！', 3.5);
    rt.obj('main', '平田の木戸で、別所の城兵を退けよ', 'main');
    // 11/22 12:50 クラウド 三木の持ち主（K582・act bot --mobile 3本に1本：305秒 木戸で本人の寄0・敵36、「別所の城下の備 4」に囲まれ命96→0 を九秒）：
    //   味方の布陣の塊は大村坂に残り、木戸は本人一人だった。一の寄せと一緒に（二の手では着くのが遅く、本人から57m）、本人に近い味方の塊を三つ木戸の左右と後ろへ走り込ませる（兵は足さない・強さは同じ）
    { const me = rt.player.u, SF = ctx.sallyFrom, gl = Math.hypot(SF.x - ctx.gate.x, SF.z - ctx.gate.z) || 1, vx = SF.x - ctx.gate.x, vz = SF.z - ctx.gate.z, px = -vz / gl, pz = vx / gl;
      const mates = rt.army.groups.filter((g) => g._fjR && g.team === me.team && !g.isPlayerSquad && g.count >= 4 && !g.routed && !g.hidden && !g._charge)
        .map((g) => { const c = g.center(); return { g, d: Math.hypot(c.x - me.pos.x, c.z - me.pos.z) }; }).filter((q) => q.d < 220).sort((a, b) => a.d - b.d).slice(0, 3);
      mates.forEach(({ g }, i) => {
        const k = [1, -1, 0][i], back = i === 2 ? 5 : 0, a = { x: ctx.gate.x + px * k * 6 - vx / gl * back, z: ctx.gate.z + pz * k * 6 - vz / gl * back };
        g.allOutRun = true; g.order = 'hold'; g._charge = true; g.stay = true; g.dest = null; g.path = null; g.focus = null; g.onArrive = null;
        g.anchor = rt.world.walkable?.(a.x, a.z) === false ? { x: ctx.gate.x, z: ctx.gate.z } : a; g.aggro = 7; g.seekRange = 11; g._far = false; g.marching = false; g.noEngage = false;
      }); }
  }
  // 11/18 09:35 クラウド kaito2（act bot 489秒・POSLOG：本人が木戸へ早く戻ると、一の寄せがまだ浅瀬の道を歩き、木戸で敵0のまま三十秒立った）：
  //   本人が木戸に着いて四秒たっても道の上にいる寄せ手は、駆け足（毎秒4.4m）で木戸へ急がせる。人数・強さは変えない
  if (S.arrived && rt.t - S.arrivedT >= 4) for (const g of S.waves) if (!ctx.gone(g) && g.order === 'path' && !(g.speed >= 4.4)) g.speed = 4.4;
  // 11/28 08:40 クラウド 三木の持ち主（act bot --mobile 3本の記録：三の手が木戸の十五〜四十六m 手前で「歩き」のまま三十〜四十秒うろつき、
  //   本人は敵0〜3のまま木戸で待った）：木戸の六十m 内で十二秒歩いても着かない手は、その場から木戸の本人へ打ち掛かる（数・強さは変えない）
  if (S.arrived) for (const g of S.waves) {
    if (ctx.gone(g) || g.order !== 'path' || typeof g.onArrive !== 'function') { g._mkPathT = null; continue; }
    const c = g.center?.(); if (!c || Math.hypot(c.x - G.x, c.z - G.z) > 60) { g._mkPathT = null; continue; }
    if (g._mkPathT == null) g._mkPathT = rt.t;
    else if (rt.t - g._mkPathT >= 12) { g._mkPathT = null; g.onArrive(g); }
  }
  // 11/18 14:25 クラウド kaito2（見回り 13:32 の POSLOG：一の寄せ16人が木戸で十秒のうちに12人まとめて背を向け、本人の討ち取りが段で3〜4）：
  //   木戸に着いて三十秒は、寄せ手の士気を三十六より下げない（崩れの境 22〜34 の上）。崩れなくはしない（noRout は追って散った）。三十秒の後は従来どおり崩れる
  for (const g of S.waves) if (!ctx.gone(g) && !g.routed && g.gateT != null && rt.t - g.gateT < 30) g.morale = Math.max(g.morale || 0, 36);
  // 12/23（上の K1223DK）：木戸へ戻ってから本人が二人討つまで、味方の刃を弱める（段の百五十秒・二人討つ・段の終わりで元へ）
  if (K1223DK && S.arrived && !S.dkDone) {
    if (!S.dkMult) {
      S.dkMult = new Map();
      for (const g of rt.army.groups) if (g.team === 0 && !g.civ && g.count) { S.dkMult.set(g, g.dmgMult); g.dmgMult = (g.dmgMult ?? 1) * (g.isPlayerSquad ? 0.25 : 0.4); }
    } else if ((rt.stats?.kills || 0) - (S.k0 || 0) >= 2 || t >= 150) dkRestore(S);
  }
  // 12/20（上の K1220DS）：本人が二人討つまで、十五m 内に敵の無いまま六秒たてば、木戸の六十m 内の一番近い敵の組を本人へ打ち掛からせる（半秒ごとに見る）
  if (K1220DS && S.arrived && rt.player.u.alive && (rt.stats?.kills || 0) - (S.k0 || 0) < 2 && rt.t - (S.pullLook || 0) >= 0.5) {
    S.pullLook = rt.t;
    let near = false, best = null, bd = 1e9;
    for (let i = 0, A = rt.army.units; i < A.length; i++) { const u = A[i];
      if (!u.alive || u.team === rt.player.u.team || u.civ || u.isStruct || u.fleeing || u.woundOut || u.noTarget || u.gone || !u.group) continue;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z);
      if (d < 15) { near = true; break; }
      if (d < bd && Math.hypot(u.pos.x - G.x, u.pos.z - G.z) < 60 && !u.group.routed) { bd = d; best = u.group; }
    }
    if (K1224TN) tnTick(rt, S, p, t);
    if (K1225TW) twTick(rt, ctx, S, p, t);
    S.noFoe = !near && !best;   // 木戸の六十m 内に打ち掛かれる敵が居ない（待たせても斬る相手が無い）
    // 12/24 00:40 UTC クラウド 三木の一時間の持ち主（2119・2119-2：寄せ手が木戸へ着く前に尽き、本人の討0 のまま百二十秒で済んだ）：
    //   本人が二人討つ前に木戸の辺りに敵が無くなれば、布陣の別所の塊を二つ木戸へ走り込ませる（兵は足さない・数と強さ同じ・二度まで・?k1224dr=0 で前）
    if (K1224DR && S.noFoe && t < 110 && (S.drN || 0) < 2 && rt.t - (S.drT || -99) >= 20) {
      S.drT = rt.t;
      if (chargeFujinBlocks(rt, G, { n: 2, min: 4, maxD: 320 })) S.drN = (S.drN || 0) + 1;
    }
    if (near) S.lonelyT = null;
    else if (S.lonelyT == null) S.lonelyT = rt.t;
    else if (rt.t - S.lonelyT >= 6 && best) {
      S.lonelyT = null;
      best.order = 'attack'; best.focus = rt.player.u; best.onArrive = null; best.stay = false; best.dest = null; best.path = null;
    }
  }
  // 二の寄せ：一の寄せが崩れるか、三十五秒たったら。城の鉄砲が先に鳴る
  // 12/05 11:25 UTC クラウド 三木の持ち主（K582 一戦の長さ：act bot --mobile 描かず 3本 569・608・693秒のうち、この木戸の段が 116〜158秒で一番長い）：
  //   寄せの合間を三十五→三十秒に、退く下知の後の見送りを十五→八秒に詰める（寄せの数・強さ・台詞は同じ）
  if (S.w1 && !S.w2 && (wavesBroken(S, ctx) && rt.t - S.w1T >= 25 || rt.t - S.w1T >= 30)) {
    S.w2 = true; S.w2T = rt.t;
    rt.army.playFar('volley', ctx.castle, 1);
    rt.after(1.5, () => { if (!rt.over && !F.ending && F.step === 3 && F.mkSally === S && !S.done) rt.army.playFar('volley', ctx.castle, 0.8); });
    sendBack(rt, ctx, 20); refill(rt);
    // 11/21 クラウド kaito2（K467：act の数えで本人の三十m 内の敵は平均19・布陣の塊の寄せ0）：二の手と一緒に、布陣の表の別所の塊を本人に近い順に四つ、木戸の前へ一度に走り込ませる（兵は足さない）
    // 11/22 09:40 クラウド 三木の持ち主（K582・act bot --mobile 3本に1本：264秒 木戸で本人が「別所の城下の備 4 一・二」と大村の別所勢に三方から囲まれ、
    //   命110→0 を六秒。塊の持ち場が木戸そのもので、四つの塊が本人の立つ所へ重なって寄せた）：持ち場の並びを木戸から城の側へ十m 出した所にする。
    //   四つ一度に走り込む・数・強さは同じ。本人の前に横一列の壁となって当たり、本人を中に包まない
    const SF = ctx.sallyFrom, gl = Math.hypot(SF.x - ctx.gate.x, SF.z - ctx.gate.z) || 1;
    const front = { x: ctx.gate.x + (SF.x - ctx.gate.x) / gl * 10, z: ctx.gate.z + (SF.z - ctx.gate.z) / gl * 10 };
    chargeFujinBlocks(rt, rt.world.walkable?.(front.x, front.z) === false ? ctx.gate : front, { n: 4, min: 4, maxD: 220 });
    rt.say('組頭', '城から鉄砲じゃ！　二の手が来る。列を崩すな！', 3.5);
  }
  // 三の寄せ：二の手が崩れるか三十五秒たったら、火矢の煙に紛れて最後の手が来る。
  if (S.w2 && !S.w3 && (wavesBroken(S, ctx) && rt.t - S.w2T >= 20 || rt.t - S.w2T >= 30)) {
    S.w3 = true; S.w3T = rt.t;
    const G = ctx.gate, fx = G.x + 6, fz = G.z - 10;
    S.fire = rt.world.addFire?.(fx, fz, { h: 1.5, size: 2.2 });
    rt.army.play('arrow', { x: fx, z: fz }, 1);
    rt.army.scriptArrows?.(1, { x: fx, z: fz }, 5);   // 11/18 cloud-31：音だけだった。城方の弓兵が付城の小屋へ火矢を射込む
    rt.say('足軽', '火矢じゃ！　付城の小屋が燃える！', 3);
    // 決着や次の段への移行後に、予約済みの出撃・声・音を残さない。
    rt.after(4, () => { if (!rt.over && !F.ending && F.step === 3 && F.mkSally === S && !S.done) { sendBack(rt, ctx, 16); refill(rt); rt.army.playFar('toki', ctx.sallyFrom, 0.9); rt.say('組頭', '煙に紛れて三の手じゃ！　木戸を明け渡すな！', 3.5); } });
    rt.after(60, () => { if (S.fire) { rt.world.removeFire?.(S.fire); S.fire = null; } });
  }
  // 主力を退けた後、浅瀬や柵に残った数人を探し続けさせない。
  // 本人の帰着と三の手の実際の出撃を待ち、残兵には城へ退く下知を出す。
  // 11/28 23:30 UTC クラウド 三木の持ち主（K582 一戦の長さ：act bot --mobile 513秒＝この段が126秒・三の手を崩しても七十秒待ってから退かせていた）：
  //   三の手から四十五秒で残りを確かめる（崩れ・数・強さは同じ）
  // 12/05 クラウド 三木の持ち主（act bot の位置の記録：三の手が崩れて逃げる三人だけになった後、本人は木戸に六十秒立ったまま討0）：
  //   三の手から二十秒で戦える者が四人以下なら、四十五秒を待たずに退かせる（木戸を二十秒守る数えは三十秒から）
  const w3Early = S.w3 && rt.t - S.w3T >= 20 && rt.t - S.w3T < 30;
  if (S.arrived && S.w3 && S.waves.length >= 3 && (rt.t - S.w3T >= 30 || w3Early) && !S.retreatOrdered) {
    let remaining = 0, pressing = 0;
    for (const g of S.waves) for (const u of g.units) {
      if (u.alive && u.hp > 0 && !u.gone && !u.dying && !u.fleeing && !u.woundOut && !u.evacuatedWound && !u.noTarget) {
        remaining++;
        if (Math.hypot(u.pos.x - G.x, u.pos.z - G.z) < 30 || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 15) pressing++;
      }
    }
    // 最後の寄せは百二十秒を上限にする。柵のそばに寄せ手が残っても、
    // 本人が生きて木戸を二十秒守り続ければ、攻めあぐねた城兵は退く。
    // 上限前は近くの寄せ手を退ける必要があり、木戸を離れた間は守備に数えない。
    // 12/05 19:40 UTC クラウド 三木の持ち主（K582 一戦の長さ：act bot --mobile POSLOG 1928 で、三の手の後 404〜468秒に本人の二十五m 内の敵が
    //   後備えの三〜四人だけなのに「近くに寄せ手がいる」で守りの数えが毎回やり直しになり、この段が百五十六秒）：
    //   近くの寄せ手が三人以下なら守りの数えを止めない・上限を百二十→八十秒に（寄せの数・強さは同じ）
    const waveExpired = rt.t - S.w3T >= 80;
    // 木戸の前で寄せ手と戦って帰着した者も、柵の陰へ無理に戻らず守り続けられる。
    // 三の手の合図から三十秒たち、木戸の近くの攻め手が少なければ、
    // 段の開始から三分を待たずに持ち場の守りを数える。
    // 帰着と同じ範囲で守備を数える。木戸の東で迎え撃った者が三十歩の線に阻まれて待ち続けない。
    if (w3Early) { /* 三の手の到着を待ってから守りを数える */ }
    else if (!rt.player.u.alive || gd >= 45 || pressing > 3 && !waveExpired) S.heldSince = null;
    else if (S.heldSince == null) S.heldSince = rt.t;
    const held = S.heldSince != null && rt.t - S.heldSince >= 20;
    const mine = !K1220DS || S.noFoe && (!K1223DK || t >= 120) || (rt.stats?.kills || 0) - (S.k0 || 0) >= 2 || rt.t - S.w3T >= 110;
    // 遠くの弓兵が残っても、木戸を二十秒守れば退く。本人が持ち場を離れたまま時間だけで退かせない。
    if ((remaining <= 4 || held) && mine) {
      S.retreatOrdered = true; S.retreatT = rt.t;
      for (const g of [...S.waves, ...(S.back || []), ...(S.sent || []), S.rear]) if (g && !ctx.gone(g)) ctx.flee(g);
      rt.say('物見', '城兵が三木城へ退いてゆくぞ！', 4);
    }
  }
  if (S.arrived && S.w3 && S.waves.length >= 3 && S.waves.every(ctx.gone) && rt.t - S.w3T >= 20 &&
    (!K1220DS || S.noFoe && (!K1223DK || t >= 120) || (rt.stats?.kills || 0) - (S.k0 || 0) >= 2 || rt.t - S.w3T >= 110)) {
    once('won', () => rt.award((t2) => { if (!t2.side.includes('城の出撃から平田の付城を守った')) t2.side.push('城の出撃から平田の付城を守った'); }, '付城を守った'));
    S.done = true; backOff(rt, ctx, S); return true;
  }
  // 木戸を守り、残兵へ退却を命じた後だけ、退場待ちの足止めを解く。
  // 木戸へ一度戻っただけで、多数が残る守備を時間だけで達成にしない。
  if (S.arrived && S.retreatOrdered && S.w3 && S.waves.length >= 3 && rt.t - S.retreatT >= 8 && rt.player.u.alive) {
    once('won', () => rt.award((t2) => { if (!t2.side.includes('城の出撃から平田の付城を守った')) t2.side.push('城の出撃から平田の付城を守った'); }, '付城を守った'));
    S.done = true; backOff(rt, ctx, S); return true;
  }
  if (t >= DESHIRO_LEN) {
    // 時間だけで敵を退かせて達成にしない。木戸への帰着と三度の寄せの決着を待つ。
    once('long', () => rt.say('組頭', '木戸を守り抜け！　城兵を通すな！', 4));
  }
  return false;
}

// 12/24（上の K1224TN）：本人の十二m 内の寄せ手だけ、本人でない者の刃を四分の一に。離れた者・段の終わりは元へ
function tnTick(rt, S, p, t) {
  const on = (rt.stats?.kills || 0) - (S.k0 || 0) < 2 && t < 150;
  S.tn = S.tn || new Set();
  for (const u of S.tn) if (!on || !u.alive || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 14) { if (u.takeNonPlayer === 0.25) u.takeNonPlayer = null; S.tn.delete(u); }
  if (!on) return;
  for (const g of S.waves) for (const u of g.units) {
    if (!u.alive || u.fleeing || u.takeNonPlayer != null || Math.hypot(u.pos.x - p.x, u.pos.z - p.z) > 12) continue;
    u.takeNonPlayer = 0.25; S.tn.add(u);
  }
}

// 12/25（上の K1225TW）：木戸の七十m 内の寄せ手の組は本人へ向かい、本人の四十m 内の近い四人だけ本人を先に狙い味方の刃を四分の一に
function twTick(rt, ctx, S, p, t) {
  const me = rt.player.u, G = ctx.gate;
  const on = me.alive && (rt.stats?.kills || 0) - (S.k0 || 0) < 2 && t < 150 && Math.hypot(p.x - G.x, p.z - G.z) < 25;
  S.tw = S.tw || { g: new Set(), u: new Set() };
  twOff(S);
  if (!on) return;
  // 12/25 04:35 UTC 同（act bot 0404・0419 で段6 の本人の討0：本人の周りに敵二十九〜三十四人・命40・息6 で避けに入ったまま＝組ごと本人へ懸かり囲ませ過ぎ）：
  //   本人の息が三十を切った間は、組を本人へ向けず（元の狙いへ戻す）、本人を先に狙うのも近い二人まで（数・強さは同じ・?k1225tw2=0 で前）
  const tired = K1225TW2 && (rt.player.sta ?? 100) < 30;
  const cand = [];
  for (const g of S.waves) {
    if (ctx.gone(g) || g.routed) continue;
    const c = g.center?.(); if (!c || Math.hypot(c.x - G.x, c.z - G.z) > 70) continue;
    S.tw.g.add(g); if (g._twRange === undefined) { g._twRange = g.focusMeRange; g.focusMeRange = 40; }
    if (!tired && g.order !== 'path' && g.focus !== me && g._twFocus === undefined) { g._twFocus = g.focus ?? null; g.focus = me; }
    for (const u of g.units) {
      if (!u.alive || u.fleeing || u.gone) continue;
      const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d <= 40) cand.push([d, u]);
    }
  }
  // 本人へ打ち込むのは近い四人まで（一度に囲ませて避けに入らせない・2026-12-25-0300 の記録：十六m 内に三十五人で命33・討0）
  cand.sort((x, y) => x[0] - y[0]);
  for (let i = 0; i < Math.min(tired ? 2 : 4, cand.length); i++) { const u = cand[i][1]; u.meFirst = true; if (u.takeNonPlayer == null) { u.takeNonPlayer = 0.25; u._twTake = true; } S.tw.u.add(u); }
}
function twOff(S) {
  if (!S.tw) return;
  for (const u of S.tw.u) { u.meFirst = false; if (u._twTake) { if (u.takeNonPlayer === 0.25) u.takeNonPlayer = null; u._twTake = false; } }
  S.tw.u.clear();
  for (const g of S.tw.g) { if (g._twFocus !== undefined) { g.focus = g._twFocus; g._twFocus = undefined; } if (g._twRange !== undefined) { g.focusMeRange = g._twRange; g._twRange = undefined; } }
  S.tw.g.clear();
}

function dkRestore(S) {
  S.dkDone = true;
  if (S.tw) { twOff(S); S.tw = null; }
  if (S.tn) { for (const u of S.tn) if (u.takeNonPlayer === 0.25) u.takeNonPlayer = null; S.tn = null; }
  if (S.dkMult) { for (const [g, m] of S.dkMult) g.dmgMult = m; S.dkMult = null; }
}

function backOff(rt, ctx, S) {
  dkRestore(S);
  if (S.allyMult) { for (const [g, m] of S.allyMult) g.dmgMult = m; S.allyMult = null; }
  if (S.squadNoRout) { for (const [g, v] of S.squadNoRout) g.noRout = v; S.squadNoRout = null; }
  // 11/18 21:35 クラウド kaito2（中学生 bot 430秒：木戸を守った後の飢えの段で、組11人のうち9人が四百m余り逃げたまま「突撃」が空を切る）：
  //   寄せを退けた勝ちの後は、逃げた組の者を本人の旗へ呼び戻す（崩れの印と逃げの下知も外す。数・強さは変えない）
  for (const u of rt.squad || []) if (u.alive && !u.gone && !u.dying && u.fleeing) { u.fleeing = false; u.moraleFleeDir = null; u.fright = 0; u.backUntil = 0; u.routIn = undefined; u.target = null; u.atk = null; }
  for (const g of rt.squadGroups || []) if (g.count && (g.routed || g.order === 'flee')) { g.routed = false; g.order = 'follow'; g.fleeSet = false; g.fleeDir = null; g.morale = Math.max(g.morale || 0, 60); }
  for (const g of [...(S.back || []), ...(S.sent || []), S.rear]) if (g && !ctx.gone(g)) ctx.flee(g); }

export function pin(rt, ctx) {
  const S = rt.flags.mkSally;
  return S && !S.done ? ctx.gate : null;
}
