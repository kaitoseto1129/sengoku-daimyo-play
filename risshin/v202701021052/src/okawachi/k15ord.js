// ======================================================================
// 大河内城 15分設計の十任務の順（docs/requirements/大河内城の戦い_15分設計.md・K823）
//   M1 阿坂城の坂で城兵を止めよ（akasaka）→ M2 鹿垣を二重三重に結え（shishigaki）→ M3 搦手の物見（kakoi.js）
//   → M4 兵糧の荷を焼け（hyoro.js を夜討ちの前へ）→ M5・M6 夜討ちと退き（b_okawachi.js の step 1〜3）
//   → 鹿垣の封鎖（step 4）→ M7 多芸の追い込み（tageWatch）→ M8・M9 まむし谷と和睦の使者（waboku.js）→ M10 和睦
// 呼び方：b_okawachi.js の OK15ORD（?ok15ord=0 で前の順）。敵の出所は ctx.near（本人の側の歩ける所）で決める。
// 時間で決まる後の段は、この段に使った秒だけ後ろへずらす（F.k15Shift）。
// ======================================================================
import * as yakizu from './yakizu.js';
import * as DP from '../b_depth.js';
import { depthStart } from '../b_depth.js';
import { UX } from '../unit_x.js';
const K1486OK = (typeof location === 'undefined' || !/[?&]k1756o2=0(&|$)/.test(location.search));   // 12/28 K1756 O2：既定で入（kaito 12/29 K1794・?k1756o2=0 で前）

const K1756B = typeof location === 'undefined' || !/[?&]k1756b=0(&|$)/.test(location.search);

// 道の角（via）を順に通る移る段。ピンは行き先のまま、自動の遊び手の向かう先（C.goal）だけを次の角にする。
//   城山の斜面は切岸と鹿垣で塞がり、真っ直ぐ向かうと柵の外で止まった（描かずの通し 12/08：阿坂への道で (53,20) に九十秒）
export function viaMove(o, via) {
  const s = DP.move(o);
  if (!via || !via.length) return s;
  const st0 = s.start, tk0 = s.tick;
  // 自動の遊び手は移る段では C.at（段の場）へ歩く（b_depth.js depthBot0）。着いたかの判定は本当の行き先で行い、その後だけ C.at を次の角にする
  // K1486 の続き（12/27 kaito2 毎時）：行き先の印の点（C.P）も次の角を指す（b_okawachi.js の missionPin が読む）。行き先のままだと、印の通りに真っ直ぐ歩いて
  //   鹿垣・切岸の前（28,17）で止まり、段が進まなかった（yajirushi_aruku.mjs 300秒・止まり 13）。角を過ぎるごとに次の角へ替わり、最後は本当の行き先。?k1486ok=0 で前
  s.start = function (rt, C, m, ctx) { st0.call(this, rt, C, m, ctx); C.wi = 0; C.T = C.at; C.W = { x: 0, z: 0 };
    if (K1486OK) C.P = { x: C.T.x, z: C.T.z }; };
  s.tick = function (rt, C, m, ctx, el, dt) {
    C.at = C.T;
    const r = tk0.call(this, rt, C, m, ctx, el, dt);
    const p = rt.player.u.pos;
    while (C.wi < via.length && Math.hypot(p.x - via[C.wi][0], p.z - via[C.wi][1]) < 5) C.wi++;
    if (!r && !C.arr && C.wi < via.length) {
      C.W.x = via[C.wi][0]; C.W.z = via[C.wi][1]; C.at = C.W;
      if (C.goal === C.T) C.goal = C.W;
    }
    // 12/28 K1756 O2：印の角は二m まで寄ってから次へ（bot の五m の輪で次へ替えると、(30.7,12.1) から次の角 (26,5) への線が急な斜面を横切り (26,16) で止まった・矢印の試し 202〜422秒）
    if (C.P) { const p2 = rt.player.u.pos; C.pi ??= 0; while (C.pi < via.length && Math.hypot(p2.x - via[C.pi][0], p2.z - via[C.pi][1]) < 2) C.pi++;
      const w = !C.arr && C.pi < via.length ? via[C.pi] : null; C.P.x = w ? w[0] : C.T.x; C.P.z = w ? w[1] : C.T.z; }
    return r;
  };
  const en0 = s.end;
  s.end = function (rt, C, m, ctx) { C.at = C.T; return en0.call(this, rt, C, m, ctx); };
  return s;
}

// 段の寄せは spec.queue を使わない（queue: false）：戦の途中の寄せは既定で一コマ二人ずつ組み立てるが、城と囲みの兵で数が多いこの戦では組み立てが終わらず（_dpFill のまま）、持ちこたえの段が締まらなかった
// 段の敵が皆、本人から四十五m より遠くに離れたまま十五秒たてば、残りは気が挫けて退く（城へ逃げ戻る）。
//   描かずの通し（12/08）：鹿垣の段で、寄せの一組が六十m 先の斜面に残り、持ちこたえの段が百九十秒続いた
const k1460b = () => !(globalThis.__k71off ? globalThis.__k71off('k1460b') : true);
export function closeFar(s) {
  const tk0 = s.tick;
  s.tick = function (rt, C, m, ctx, el, dt) {
    const p = rt.player.u.pos;
    let near = false, any = false, close = false;
    for (const g of C.groups || []) {
      if (!g || !g.count || g.routed || g._dpFill || g._k89m) continue;   // K1489：本人へ寄せる組（百二十m 先から歩いて来る）は「遠いまま」に数えない（稲葉山の町の出口で三十組が着く前に退かされ、九分待った）
      for (const u of g.units) if (u.alive && !u.fleeing) { any = true; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < 24) close = true; if (d < 45) { near = true; if (close) break; } }
      if (close) break;
    }
    C.farT = any && !near ? (C.farT || 0) + (dt || 0) : 0;
    // 12/29 K1756-86：遠くから行軍して来る組が、西ノ丸の柵 (-111,-119) に当たったまま百五十秒 来なかった。二十五秒 三m も寄って来なければ退かせ、次の組を呼ぶ
    if (K1756B && rt.t >= (C.kochi || 0)) {
      C.kochi = rt.t + 1;
      for (const g of C.groups || []) {
        if (!g || !g.count || g.routed || g._dpFill) continue;
        const c = g.center(), d = Math.hypot(c.x - p.x, c.z - p.z), k = C.yoru ||= new Map(), q = k.get(g);
        if (!q || d < q.d - 3 || d < 45) k.set(g, { d, t: rt.t });
        else if (rt.t - q.t > 25 && d > 60) { k.delete(g); g._k89m = g._k1433 = g.noRout = false; g.morale = 0; g.order = 'flee'; g.routed = true; rt.army.routStep?.(g, 0); }
      }
    }
    // 12/29 K1756-86：一番近い敵が城の柵の向こうに居るまま二十秒なら、遠いままと同じに退かせる（兵糧の段の組が搦手口の曲輪 (-13,-76) へ入り、
    //   柵の外の本人と四〜十m で七百秒 にらみ合った・自動の遊び手 1625）
    if (K1756B && near && rt.t >= (C.saku || 0)) {
      C.saku = rt.t + 1; let b = null, bd = 45;
      for (const g of C.groups) if (g && g.count && !g.routed && !g._k89m) for (const u of g.units) if (u.alive && !u.fleeing) { const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < bd) { bd = d; b = u; } }
      C.sakuT = b && rt.army.wallBetween(p, -1, b.pos, false) ? (C.sakuT || 0) + 1 : 0;
      if (C.sakuT > 20) { C.sakuT = 0; C.farT = 99; }
    }
    // K1460 続き：寄せが四十五m の内に居ても、二十四m より内へ三十秒寄って来ない時（斜面・塀の向こうで止まった組）も退かせる。
    //   持ち場に立って待つ本人に相手が来ないまま七分で負けた（act bot --mobile 458秒・討ち取り0）。退いた後は共通の寄せ直し（K1433）が持ち場の近くから一度出す
    C.k1460T = k1460b() && any && !close ? (C.k1460T || 0) + (dt || 0) : 0;
    if (C.k1460T > 30) { C.k1460T = 0; C.farT = 99; }
    // K1460 続き（12/25 kaito2 毎時・携帯の道の描かずの足跡 七回のうち三回）：寄せの残り三〜七人が、崩れもせず本人から四十〜五十五m の所に散って残り、
    //   二十八秒の守りの段が百六十秒を越えても締まらなかった（本人は持ち場で二十七秒守り済み）。守る刻から十五秒が過ぎ、寄せが尽き、
    //   本人が務めを果たしていれば（depthDid）、残りは城へ退く。?try=1 の裏・?k1460b=0 で前
    const late = s.kind === 'hold' && k1460b() && any && !(C.waves || []).length && el >= (s.max - 35) + 15 && DP.depthDid(rt, C, s);
    if (C.farT > 15 || late) {
      C.farT = 0;
      for (const g of C.groups || []) if (g && g.count && !g.routed && !g._k89m) { g.noRout = false; g.morale = 0; g.order = 'flee'; g.routed = true; rt.army.routStep?.(g, 0); }
    }
    return tk0.call(this, rt, C, m, ctx, el, dt);
  };
  return s;
}

// 12/26 途中から続けると進まない（阿坂の後に鹿垣へ渡らない）：続けると flags の印（k15Shishi='on' など）だけが戻り、段そのものは無いのに
//   「始めた」と見て帰っていた。始めたかは flags でなく rt ごとに覚える。続けた後にこの rt で始めた覚えの無い印は、'on' なら頭から入り直し、
//   'done' なら続きの段へ渡す。続けていない時は前のまま。?oka114=0 で前
const OKA114 = !/[?&]oka114=0(&|$)/.test(globalThis.location?.search || '');
const began = new WeakMap();
const mine = (rt, key) => !!began.get(rt)?.has(key);
const mark = (rt, key) => (began.get(rt) || began.set(rt, new Set()).get(rt)).add(key);
export const stale = (rt, key) => OKA114 && rt.resumedFrom !== undefined && !mine(rt, key);
export function enter(rt, key, done) {
  const v = rt.flags[key], old = !!v && stale(rt, key);
  if (v && !old) return false;
  mark(rt, key);
  if (old && v === 'done') { done(); return false; }
  rt.flags[key] = 'on';
  return true;
}
export const own = mark;
// 夜攻めの支度（day 12）の間の段0 の記録から続けると、day=12 の印だけ戻る。阿坂の後の段は「もう夜」と見て何も呼ばず、夜の支度も
//   この rt では始まっていないので止まった。この rt で支度を始めていなければ昼（7）へ戻し、阿坂→…→夜の支度の流れに乗せる
export function reviveStart(rt) {
  const F = rt.flags;
  if (!OKA114 || rt.resumedFrom !== '@start' || mine(rt, 'resume')) return;
  mark(rt, 'resume');
  if (!(F.day >= 12) || F.step || mine(rt, 'night')) return;
  F.day = 7; delete F.nightReadyAt; delete F.waitSeconds; delete F.waitCovered;
  rt.objRemove?.('main');
}
// 段の記録（夜攻めの後）から続けた時：戻った 'on' の印（使者の k15Waboku='on' など）はこの rt に段が無い。そのままだと▼が使者の道を指し、
//   南の鹿垣の持ち場に立てず終わらなかった。印を消して段の流れから入り直す。戦の始めの「前の列に続き」の札も残るので外す
export function dropStale(rt) {
  if (!OKA114) return;
  for (const k of ['Akasaka', 'Shishi', 'Kakoi', 'Hyoro', 'Tage', 'Waboku']) if (rt.flags['k15' + k] === 'on' && !mine(rt, 'k15' + k)) delete rt.flags['k15' + k];
  if (!mine(rt, 'k15Mamushi')) delete rt.flags.k15Mamushi;
  const i = (rt.objectives || []).findIndex((o) => o.id === 'march');
  if (i >= 0) rt.objectives.splice(i, 1);
}

const shift = (rt, t0) => { rt.flags.k15Shift = (rt.flags.k15Shift || 0) + (rt.t - t0); };

// M1：八月二十六日の阿坂城。落ちる城から大河内へ逃げ込む城兵を坂で止める（秀吉の負傷は使番の声で）
export function akasaka(rt, ctx, done) {
  const F = rt.flags;
  if (!enter(rt, 'k15Akasaka', done)) return;
  if (ctx.ally) yakizu.start(rt, ctx.ally);
  const t0 = rt.t;
  const { AT, speaker, near, via } = ctx;
  depthStart(rt, ctx, [
    DP.rest({ dur: 4, heal: 0, banner: ['八月二十六日　阿坂城', '木下藤吉郎の手が坂を攻め上る'],
      say: [[speaker, '阿坂の城が落ちかけておる。逃げ下る城兵を大河内へ入れるな', 4]] }),
    viaMove({ to: AT, r: 7, label: '阿坂への道', obj: '坂の口へ走り、阿坂から逃げ下る城兵の道を塞げ', max: 90,
      say: [['足軽', 'あの城は水が尽きぬそうな。白米で馬を洗うと聞いたぞ', 3.6]] }, via),
    closeFar(DP.fight({
      at: AT, title: '阿坂の城兵', sub: '大河内へ逃げ込もうと坂を下る', obj: '阿坂の城兵を坂で止めよ', max: 120, noRefill: true,
      foes: () => [{ name: '阿坂の城兵', from: ctx.from?.[0] || near(AT, 12, 20, 0.4), formation: 'column', list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }, { type: 'bow', n: 2 }], mass: 0, hunt: true, queue: false }],
      later: () => [{ t: 22, whenClear: true, foes: () => [{ name: '阿坂の殿', from: ctx.from?.[1] || near(AT, 12, 20, 2.4), list: [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 9 }], mass: 0, hunt: true, queue: false }] }],
      reward: '阿坂の城兵を大河内へ入れなかった',
      onEnd: (r2) => (yakizu.hit(r2), r2.say('使番', '阿坂は落ちた。だが藤吉郎殿が矢傷を負われ、担ぎ出されておる', 4)),
    })),
  ], () => { F.k15Akasaka = 'done'; shift(rt, t0); done(); });
}

// K1460（テスターA の A1・12/25・既定で入）：兵の数の上限で鹿垣の寄せが二人ずつしか出ず、「二人以下は崩れた組」とされて着く前に逃げ、斜面で詰まって
//   敵が一人も来ないまま七分待って負けていた→この二つの寄せは十人を上限の外で出す（一度きり）。?try=1 の裏・?k1460=0 で前
const k1460on = () => !/[?&]k1460=0(&|$)/.test(globalThis.location?.search || '');   // 12/25 list-11：既定で入（mi-a「今夜中に」）。?k1460=0 で前
const k1460 = () => (k1460on() ? { capKeep: 10 } : {});

// 12/26 鹿垣の段の負けの繰り返し（種5・1217・42）：二組は持ち場の十四〜十七m 先で味方と組み合ったまま崩され、立って迎える本人の所へ一人も来ない。
//   本人は討0のまま「放置」と数えられ、七分で負け→やり直しても同じだった。本人が務めを果たす（b_depth.js depthDid）まで、寄せの一組は本人へ向かい、
//   そのうち四人は味方の手では倒れない（長谷堂の道の辻 b_e15_hasedo.js と同じ形）。湧かせる数も上限も変えない。立つだけでは済まない。?oka114=0 で前
const FLOOR = 0.3, KEEP = 4;
const fit = (u) => u.alive && !u.dying && !u.fleeing && !u.woundOut && !u.downed && !u.gone;
// tillEnd（12/29 K1756-86）：段の済みは本人が討った数で決まる（k1489_task.js）のに、そばに居ただけ（depthDid）で寄せを本人へ向けるのを止めると、出直した組が西の味方へ流れて段が終わらない。段の終わりまで向ける
const K1756OKS = !/[?&]k1756oks=0(&|$)/.test(globalThis.location?.search || '');
const clearLine = (W, a, b) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 1.5); for (let k = 1; k < n; k++) if (W?.walkable?.(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n) === false) return false; return true; };
export function comeToMe(s, tillEnd = false) {
  if (!OKA114) return s;
  const tk0 = s.tick, en0 = s.end;
  const free = (C) => {
    for (const [u, f] of C.come || []) UX(u)._shiniFloor = f;
    C.come?.clear();
    const g = C.comeG; C.comeG = null;
    if (g) { g._k1433 = g.noRout = g.focusOnly = g.focusMeFirst = false; }
  };
  s.tick = function (rt, C, m, ctx, el, dt) {
    const r = tk0.call(this, rt, C, m, ctx, el, dt), P = rt.player.u;
    if (!tillEnd && !C.comeDone && DP.depthDid(rt, C, s)) { C.comeDone = true; free(C); }
    if (C.comeDone) return r;
    for (const g of C.groups || []) if (g) g._okYose = true;   // 南の平場から坂へ登る道（b_okawachi.js karameteWay）を寄せの組にも通す
    const live = (g) => g && g.count && !g.routed && !g._dpFill && g.units.some(fit);
    if (!live(C.comeG)) { free(C); C.comeG = (C.groups || []).find(live) || null; }
    const g = C.comeG;
    if (!g) return r;
    const kept = (C.come ||= new Map());
    let n = 0;
    for (const u of kept.keys()) if (fit(u)) n++;
    for (const u of g.units) if (n < KEEP && fit(u) && !kept.has(u)) { const f = UX(u)._shiniFloor || 0; kept.set(u, f); UX(u)._shiniFloor = Math.max(f, FLOOR); n++; }
    g._k1433 = true; g.noRout = true; g.morale = Math.max(g.morale || 0, 60);   // _k1433：残り四人で崩す共通の決めに掛けない（b_depth.js hold）
    g.focus = P.alive ? P : null;
    // 本人だけを狙うのは二十五m 内へ来てから（遠くからだと西の斜面 (-14,16) で足が止まり、来なかった。遠い間は共通の寄せの道で歩く）
    // 12/30 クラウド aimi（K1756-86）：二十五m 内でも間が切岸だと、道を捨てて真っ直ぐ向かい、崖に当たって速さ 0 のまま百秒を越えた（味方の手では倒れない四人なので段も終わらない）。
    //   真っ直ぐ歩ける者が居る時だけ本人だけを狙わせ、切岸越しの間は共通の道で回り込ませる（半秒に一度見る）。?k1756oks=0 で前
    if (!(rt.t < C.kiriT)) { C.kiriT = rt.t + 0.5; C.kiriOk = g.units.some((u) => fit(u) && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) < 25 && (!K1756OKS || clearLine(rt.world, u.pos, P.pos))); }
    g.focusOnly = g.focusMeFirst = !!g.focus && C.kiriOk; g.focusMeRange = 25;
    return r;
  };
  s.end = function (rt, C, m, ctx) { free(C); return en0.call(this, rt, C, m, ctx); };
  return s;
}

// M2：八月二十八日、四方の鹿垣を二重三重に結う。結う間に城兵が邪魔に出る
export function shishigaki(rt, ctx, done) {
  const F = rt.flags;
  if (!enter(rt, 'k15Shishi', done)) return;
  const t0 = rt.t;
  const { AT, speaker, near, via } = ctx;
  // K1460：寄せの出所が城の東の斜面へ隠し直され、持ち場まで歩けずに止まった→持ち場の三十〜四十歩の、歩けて塀の無い所に組む（foeBorn）
  // 12/29：二十八〜四十歩に組む形は K712（新しい兵は本人から百二十m より遠く）に反するので、共通の隠しに戻す（本人へ向かわせる comeToMe で着く）
  const c2 = K1756B ? { ...ctx } : k1460on() ? { ...ctx, foeBorn: (r, from) => near(AT, 28, 40, Math.atan2(from.z - AT.z, from.x - AT.x)) } : { ...ctx };
  // K1460 続き（12/25 kaito2 毎時・act bot --mobile 七回のうち五回 458秒で負け「段2 hold 420秒 討0 場5 守5」）：持ち場の輪（十六m）の内に立って寄せを迎える本人が、
  //   前の段から二十秒より長く同じ所に居ると「放置」と数えられ、守った秒が五秒で止まって七分の上限で負けた→この段は、輪の内に居る間は放置に数えない
  //   （一宮・有岡の持ち場の段と同じ。輪の外で立つ本人は前の通り）。?try=1 の裏・?k1460b=0 で前
  if (k1460b()) c2.idleWait = (r, C) => C.s?.kind === 'hold' && Math.hypot(r.player.u.pos.x - AT.x, r.player.u.pos.z - AT.z) < 16 || !!ctx.idleWait?.(r, C);
  depthStart(rt, c2, [
    DP.rest({ dur: 4, heal: 0.3, banner: ['八月二十八日', '城の四方に鹿垣を二重三重に結う'],
      say: [[speaker, '南の持ち場の鹿垣を結い終えよ。城兵が邪魔に出て来るぞ', 4]] }),
    viaMove({ to: AT, r: 9, label: '南の鹿垣', obj: '南の鹿垣の結い場へ行け', max: 90 }, via),
    comeToMe(closeFar(DP.hold({
      at: AT, dur: 28, r: 16, label: '南の鹿垣', title: '鹿垣の普請', sub: '杭を打ち、竹を結う',
      obj: '鹿垣を結う間、城兵の邪魔を払え', reward: '南の鹿垣を結い終えた',
      // 12/11 クラウド jolly（kaito_play_1211 の7・15「待つだけ・急に湧く」）：二つの寄せを払った後、継ぎ足しの新手が百二十五m 先に湧いては closeFar で十五秒後に退き、また湧くのを
      //   繰り返して、本人に敵が来ないまま段が百四十五秒続いた（bot 117〜266秒）→継ぎ足さない（阿坂・多芸の段と同じ）
      noRefill: true,
      say: [['組頭', '杭を打て、竹を結え。城から槍が出たら手を止めて迎えよ', 4]],
      waves: () => [
        { t: 5, say: ['足軽', '城から槍の者が下りて来た！　鹿垣を壊す気じゃ！'], foes: () => [{ name: '鹿垣を壊しに出た北畠の兵', from: ctx.from?.[0] || near(AT, 12, 20, 4.2), list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 9 }], mass: 0, hunt: true, queue: false, ...k1460() }] },
        { t: 14, say: ['足軽', 'また来たぞ！　杭を抜かせるな！'], foes: () => [{ name: '北畠の夜番', from: ctx.from?.[1] || near(AT, 12, 20, 5.6), list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 8 }, { type: 'bow', n: 2 }], mass: 0, hunt: true, queue: false, ...k1460() }] },
      ],
    })), K1756B),   // 段の済みは本人の討ちで決まるので、終わりまで本人へ向かわせる（そばに居ただけで止めると、残り六人が十八〜三十九m に留まり百四十秒 動かなかった）
  ], () => { F.k15Shishi = 'done'; shift(rt, t0); done(); });
}

// M7：九月九日、多芸の焼き討ち。城へ逃げ込む者を追い込み、荷を持ち込む兵を止める（焼き払いの景は tage.js の締めのまま）
export function tageWatch(rt, ctx, done) {
  const F = rt.flags;
  if (!enter(rt, 'k15Tage', done)) return;
  const t0 = rt.t;
  const { AT, speaker, near, via } = ctx;
  depthStart(rt, ctx, [
    DP.rest({ dur: 5, heal: 0.3, banner: ['九月九日', '多芸の御殿と田を焼く'],
      say: [['組頭', '西の空が赤い。滝川殿の手が多芸を焼いたぞ', 3.6], [speaker, '焼け出された者が城へ逃げ込む。荷を担ぐ兵だけは通すな', 4]] }),
    viaMove({ to: AT, r: 9, label: '西の道', obj: '西の道へ回り、城へ逃げ込む道を塞げ', max: 100 }, via),
    // 12/30 クラウド aimi：ここだけ寄せを本人へ向かわせておらず、西の道の本人の所へ百十秒 一人も来なかった。物見・兵糧の段と同じ部品を通す。?k1756oks=0 で前
    (K1756OKS ? (x) => comeToMe(closeFar(x), true) : closeFar)(DP.fight({
      at: AT, title: '城へ米を運ぶ北畠の兵', sub: '焼け出された者に紛れて来る', obj: '米を担いで城へ入る兵を止めよ', max: 120, noRefill: true,
      foes: () => [{ name: '米を運ぶ北畠の兵', from: near(AT, 12, 20, 1.2), formation: 'column', list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 10 }], mass: 0, hunt: true, queue: false }],
      later: () => [{ t: 20, whenClear: true, foes: () => [{ name: '荷の護りの組', from: near(AT, 12, 20, 3.4), list: [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 8 }, { type: 'bow', n: 2 }], mass: 0, hunt: true, queue: false }] }],
      reward: '多芸から城へ米を入れさせなかった',
      onEnd: (r2) => r2.say('足軽', '城の飯炊きの煙が減った……。中の人は増えたのにのう', 4),
    })),
  ], () => { F.k15Tage = 'done'; shift(rt, t0); done(); });
}
