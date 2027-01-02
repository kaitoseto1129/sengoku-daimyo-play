// ======================================================================
// 設楽原の決戦　第四波「総攻撃」（11〜13分・docs/shitaragahara_spec_1109.md 19・30）
//   原が崩れ、内藤昌豊の隊が柳田前へ寄せると同時に、土屋昌次の隊が山県の開けた破れ目へ押し入る。
//   使番「破れ目に土屋隊！」で、本人は柳田前と破れ目の二つの区画を走る。名のある将が次々に前へ出て倒れる。
//   内藤と土屋の両方が崩れて、勝頼が退く（本体の nfCollapse）。
// 兵は土屋の隊十六人だけ。字は台詞と見出しだけ。
// ======================================================================
import { enemyGroup, SH, shPos } from './side.js';
import { sfx } from '../audio.js';
import { lordGrace, shLordNews } from './saigo.js';
import { shooterNear } from '../k745_shooter.js';

const SOKO2 = !(typeof location !== 'undefined' && /[?&]shsoko2=0/.test(location.search));
const SOKO3 = !(typeof location !== 'undefined' && /[?&]shsoko3=0/.test(location.search));
const SOKO5 = !(typeof location !== 'undefined' && /[?&]shsoko5=0/.test(location.search));
const SOKO4 = !(typeof location !== 'undefined' && /[?&]shsoko4=0/.test(location.search));
// 12/12 09 UTC クラウド 設楽原の持ち主（重さ・_f19 描かず iPhone 横の真似で 226秒に土屋昌次隊十六人を一コマで作り 24ms）：原昌胤隊（hara.js）と同じく
//   土屋だけその場で、残りは一コマ二人ずつ（破れ目の東の奥で作る）。そろうまで減りの数えで段を終えない。数・並び・強さは同じ。?k1212sq=0 で前
const SOKOQ = !(typeof location !== 'undefined' && /[?&]k1212sq=0/.test(location.search));
// 12/23 01:40 UTC クラウド 設楽原の持ち主（act bot --mobile 0125：「斬り合う相手が少ない」十三分で討ち四）：土屋の隊が共通の spawn_hide で
//   武田の遠い陣 (546,422) へ移され、そこから破れ目まで七百m を歩き、呼んで (368秒) から百四十秒、破れ目に敵が来ず本人が立っていた（土跡）。
//   赤備え（breach.js K1219PO）と同じく、本人から二百m 近く先の段丘の奥（x+54）で組み、そこから歩いて寄せる（popOk で陣へ移さない）。?k1223soko=0 で前
const K1223SOKO = !(typeof location !== 'undefined' && /[?&]k1223soko=0/.test(location.search));
const K1224SOKO = !(typeof location !== 'undefined' && /[?&]k1224soko=0/.test(location.search));
const K1224SOKO2 = !(typeof location !== 'undefined' && /[?&]k1224soko2=0/.test(location.search));
// 1/02 立身の係 RS0102-05（長篠・設楽原「名のある将が本人の前に出ない」）：今の main の act bot 二本で、土屋の隊は本人の着く前（502秒に崩れ・本人 517秒）か着いて十五秒で崩れ、
//   土屋は二本とも味方が討った。①破れ目から柵の内へ入ったら道を捨てて本人へ寄せる（道のままでは二十秒で十六m しか進まなかった）
//   ②呼んでから本人と槍を合わせるまで（百二十秒まで）兵の鉄砲は土屋を撃たない（gunSpare・始めの物見と同じ印。本人の鉄砲と槍・刀は通る）・本人が着くまでは一斉射で崩さない（百十秒まで）
//   ③名乗りの輪を三十→八十m、寄るまでの待ちを三十→七十秒（川の西の泥で秒に一m ほどしか進まない）。兵の数・強さ・出所は同じ。?k0102ts=0 で前
const K0102TS = !(typeof location !== 'undefined' && /[?&]k0102ts=0(&|$)/.test(location.search));
export function active(rt) { const S = rt.flags.shSoko; return !!S && !S.done; }
export function group(rt) { const S = rt.flags.shSoko; return S && !S.done ? S.g : null; }
export function pin(rt) {
  const S = rt.flags.shSoko;
  if (!S || S.done || !S.call) return null;
  // 到着後も、土屋隊が実際に槍を合わせている場所を示す。
  return front(rt, S);
}

// 破れ目から柵の内へ入った土屋の隊が、破れ目から離れて斬り合う時は、その群れの居る所を押し返す場にする
// （11/11 クラウドか：三の柵も開いた後、隊が柵の内を七十m 奥まで寄せ、本人がそこで斬り合っても破れ目の一点しか数えず段が進まなかった）。
function front(rt, S) {
  if (!S.g) return S.IN;
  if (!(S._frT > rt.t - 1)) {
    S._frT = rt.t;
    let x = 0, z = 0, n = 0;
    for (const u of S.g.units) if (u.alive && !u.fleeing && !u.gone && !u.noTarget && !u.woundOut && !u.rearWound) { x += u.pos.x; z += u.pos.z; n++; }
    const c = n ? { x: x / n, z: z / n } : null;
    S._fr = c && c.x < S.ctx.SB.x0 + 2 && Math.hypot(c.x - S.IN.x, c.z - S.IN.z) > 25 ? c : S.IN;
  }
  return S._fr;
}

// ctx：{ SB, black, ready, BZ }
export function start(rt, ctx) {
  const F = rt.flags;
  const S = F.shSoko = { at: rt.t, done: false, ctx, IN: { x: ctx.SB.x0 - ctx.SB.gap - 3, z: ctx.BZ } };
  S.g = ctx.black(() => enemyGroup(rt, { faction: 'takeda', name: '土屋昌次隊', fixed: true, noGuard: true, anchor: { x: K1223SOKO ? 154 : 100, z: ctx.BZ + 10 }, facing: -Math.PI / 2, fleeDir: { x: 1, z: 0 }, aggro: 10, width: 16, formation: 'line', morale: 100, noRout: true, speed: 3.8,
      ...(SOKOQ ? { queue: 'rest', onFull: (q) => { S.n0 = ctx.ready(q); S.full = true; if (K1224SOKO) for (const u of q.units) u.keepReal = true; } } : {}) },
    [{ type: 'busho', n: 1, o: { name: '土屋昌次', flag: 'takeda' } }, { type: 'samurai', n: 2, o: { flag: 'takeda' } }, { type: 'cavalry', n: 3, o: { horseBattle: 'mounted', flag: 'takeda' } }, { type: 'ashigaru', n: 10, o: { flag: 'takeda' } }]));
  // 12/05 07:05 UTC クラウド 設楽原の持ち主（K582 一戦の長さ）：act bot --mobile で、呼ばれて柳田前から破れ目まで百六十m 南へ歩き（底呼→底居 42〜75秒）、
  //   崩れの後また柳田前の虎口へ百五十m 北へ戻っていた。土屋の隊は破れ目から柵の内を北へ五十五m 押し入り、内の鉄砲組へ打ち掛かる
  //   （信長公記：土屋昌次は柵に取り付いて討死）。兵の数・強さは同じ・?shsoko2=0 で前の破れ目の内で待つ
  // 12/05 11:50 UTC クラウド 設楽原の持ち主（act bot --mobile 1137：底呼285→底居353 の六十八秒南へ歩き・崩399→虎465 の六十六秒北へ戻り）：
  //   五十五m では土屋の隊が破れ目の近く（z-136〜-144）で本人と会い、往復の歩きが残った。柵の内を柳田前の方へ九十五m（z-44）まで押し入る（?shsoko4=0 で五十五m）
  const PR = SOKO2 ? { x: S.IN.x - 2, z: ctx.BZ + (SOKO4 ? 95 : 55) } : S.IN;
  if (K1223SOKO) S.g.popOk = true;
  // 12/24 05:40 UTC クラウド 設楽原の持ち主（act bot --mobile 0450・0455：土屋の隊十六人が九人・一人しか出ず、底始〜底了の討ち0）：生きた兵の上限 150（K1270・units.js spawnSteps）で
  //   名の無い兵が削られていた。任務の隊なので馬場（capKeep）と同じく十五人は残して出す（?k1224soko=0 で前）
  //   続き（0504）：十六人そろった後、破れ目へ歩く間（path・本人から百二十m 外）に共通の間引き tedoMemCap が六人まで削った（347秒に十人消えた）。筋書きの控え（keepReal）にして削らせない
  if (K1224SOKO && S.g) { S.g.capKeep = 15; for (const u of S.g.units) u.keepReal = true; }
  // 12/24 07:20 UTC クラウド 設楽原の持ち主（0504・0508：攻めに変わった刻に十六→十→六人）：keepReal を見ない携帯の間引き shWaveThin（memwave.js・
  //   本人から百二十m 外で寄せる武田の組の名の無い足軽を六割まで）が二度削っていた（十六の六割＝十、十の六割＝六）。赤備え（breach.js）と同じく shNoThin を付ける（?k1224nt=0 で前）
  //   続き（07:35 act bot --mobile 描かず・despawn の呼び手を数えた）：一コマ二人ずつ組む間（onFull の前）に出た兵には keepReal が無く、
  //   共通の tedoMemCap（tedorigawa/yasumi.js）が十三人を外し、攻めに変わった刻に共通の realFocus（real_focus.js・遠い組を眠らせる）が五人を外していた。
  //   出たその場で keepReal を付け（onEachSpawn）、眠らせない印 noSleepFar を付ける
  if (K1224SOKO && S.g && !(typeof location !== 'undefined' && /[?&]k1224nt=0/.test(location.search))) {
    S.g.shNoThin = true; S.g.noSleepFar = true;
    const prev = S.g.onEachSpawn; S.g.onEachSpawn = (u) => { u.keepReal = true; if (prev) prev(u); };
  }
  S.g.order = 'path'; S.g.pathIdx = 0; S.g.path = [[ctx.SB.x0 + 6, ctx.BZ], [S.IN.x, ctx.BZ], ...(SOKO2 ? [[PR.x, PR.z]] : [])]; S.g.dest = null;
  S.g.onArrive = (q) => { q.order = 'attack'; q.seekRange = 30; q.aggro = 24; q.anchor.x = PR.x; q.anchor.z = PR.z; if (SOKO5) seekMe(rt, S); };
  S.way = S.g.path; S.arr = S.g.onArrive;
  // 12/05 09:30 UTC クラウド 設楽原の持ち主（台帳 09:12 の未・act bot 0845）：止まり見で attack に変わった後、柵の外を南へ流れた兵が
  //   大宮前の口 (15,-283) を回る道を取り、柵の際 (14,-216)「間に塀」で二十秒止まった。破れ目の段（breach.js）と同じく、
  //   柵の外から柵越しの的へ向かう兵は破れ目の外 (SB.x0+5, BZ) へ回す（shRunnerWay の shBreachWay・?shsoko3=0 で前）
  if (SOKO3) S.g.shBreachWay = { z: ctx.BZ };
  S.n0 = ctx.ready(S.g);
  if (SOKOQ && !S.full) S.full = false;
  try { sfx('taiko', 1); sfx('toki', 0.8); } catch (e) { /* 音が無くても進む */ }
  rt.say('使番', '武田の総懸かりじゃ！　内藤隊が柳田前へ、土屋隊が破れ目へ！', 3.8);
  return S;
}

// 呼んだ後、本人が柵の内で破れ目から六十m より北に居れば、土屋の隊は本人を的に寄せる（focus は道を歩いて寄る）
function seekMe(rt, S) {
  const g = S.g, P = rt.player.u, sb = S.ctx.SB;
  if (!g || !P?.alive || !(P.pos.x < sb.x0 + 2) || P.pos.z - S.IN.z < 60) return;
  if (g.order !== 'attack' || g.focus !== P) { g.order = 'attack'; g.focus = P; g.path = null; g.dest = null; g.onArrive = null; for (const u of g.units) if (u.alive) { u.settled = false; u.aiT = Math.min(u.aiT ?? 0, 0.2); } }
  g.focusMeFirst = true; g.focusMeRange = 10; g.seekRange = 30; g.aggro = 24;
}

// 本人の目の前で斬り合える敵（土屋の隊は除く）。毎コマ new しない
const busyFoe = (e) => e.alive && !e.fleeing && !e.gone && !e.noTarget && !e.woundOut && !e.rearWound && !e.isStruct && e.group?.name !== '土屋昌次隊';
// 毎コマ。内藤の寄せの間に呼ぶ。土屋の隊が柵の内へ入ったら、本人を破れ目へ呼ぶ
export function tick(rt, dt) {
  const F = rt.flags, S = F.shSoko;
  if (!S || S.done) return;
  const c = S.ctx, g = S.g, p = shPos(rt);
  // 後列の到着待ちで止めず、破れ目へ来た先頭から受け合いを数える。
  if (S.arrive == null && g.units.some((u) =>
      u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget &&
      Math.hypot(u.pos.x - S.IN.x, u.pos.z - S.IN.z) < 18)) S.arrive = rt.t;
  // 11/18 クラウド持ち主（K340・討ち取り0）：柳田前で内藤の兵と二m で槍を合わせている最中に破れ目（百六十m 南）へ呼ばれ、
  //   命の残り僅かな敵を置いて本人が離れていた（act bot 363〜393秒）。十m 内の斬り合いが済むまで（始めから最長七十秒）呼ぶのを待つ
  const busy = !SH.flip && !S.call && rt.t - S.at < 70 && rt.player.u.alive && !!rt.army.nearestEnemy(rt.player.u, 10, busyFoe);
  if (!S.call && !busy && (g.center().x < c.SB.x0 + 4 || rt.t - S.at > 40)) {
    S.call = true; S.capT = rt.t;
    rt.say('組頭', S.arrive != null
      ? '破れ目に土屋隊が入った！　鉄砲組がやられる、走れ！'
      : '土屋隊が破れ目へ寄せておる！　鉄砲組を守りに走れ！', 3.4);
  }
  // 11/28 19:00 クラウド設楽原（act bot --mobile 1849 の★★：375秒 土屋の隊が柵の際 (14,-230) で行き先の間に柵を挟み二十秒止まった・13:10 の回も同じ）：
  //   道を行く間に組の真ん中が六秒で一・五m も動かなければ、着いた事にして破れ目へ打ち掛からせる（K713 の shFenceKeep と同じ手）
  //   （19:05 の続き：act bot 1902 で 379秒にまだ二回。歩く兵が真ん中を動かすので、一人ずつ二秒ごとに見て、四人が三度続けて〇・四m 未満なら着いた事に）
  // 1/02 ⑤：全軍の寄せ（all_out ほか）が歩く途中の隊を本人への一直線の攻めに替え、柵の外 (63,-122) で一分余り止まった。柵の三十m 外に居る間は破れ目への道へ戻す
  if (K0102TS && g.order !== 'path' && !(S._wyT > rt.t)) {
    S._wyT = rt.t + 1;
    if (g.center().x > c.SB.x0 + 30) { g.order = 'path'; g.path = S.way; g.pathIdx = 0; g.dest = null; g.focus = null; g.onArrive = S.arr; S._stL = null; }
  }
  if (g.order === 'path' && g.onArrive && !(S._stT > rt.t)) {
    S._stT = rt.t + 2;
    const L = S._stL || (S._stL = new Map());
    let n = 0;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.fleeing) continue;
      const o = L.get(u);
      if (K0102TS && g.center().x > c.SB.x0 + 30) { L.clear(); break; }   // 段丘の奥で組む間の立ち止まりを詰まりと数え、百m 先で道を捨てて這っていた
      if (o && Math.hypot(u.pos.x - o.x, u.pos.z - o.z) < 0.4) { o.k++; if (o.k >= 3) n++; } else L.set(u, { x: u.pos.x, z: u.pos.z, k: 0 });
      if (o && o.k > 0) { o.x = u.pos.x; o.z = u.pos.z; }
    }
    // 12/24 05:20 UTC クラウド 設楽原の持ち主（act bot --mobile 0450：底呼304〜底了374 で土屋の隊は破れ目の外 (35→13,-138) を path のまま
    //   四十秒這い、柵の内の本人 (4,-138) の十m 先で一度も槍を合わせず一斉射で崩れた＝底始〜底了の討ち0）。呼んだ後、組の真ん中が
    //   破れ目の二十二m 内まで来たら着いた事にして打ち掛からせる（?k1224soko=0 で前）
    // 12/24 19:55 UTC クラウド 設楽原の持ち主（act bot --mobile 1930：本人は柳田前の口 (-2,38) で内藤と斬り合い中＝破れ目から百七十m 北。
    //   上の早着きで土屋の隊は柵の外 (19,-133) で path を捨て、本人を的に attack のまま柵に押されて六十秒動かず、本人と会わずに一斉射で崩れた＝底呼393→底了453）。
    //   早着きは本人が破れ目の六十m 内に居る時だけ。遠ければ道のとおり破れ目から柵の内を北へ押し入る（?k1224soko2=0 で前）
    if (K1224SOKO && S.call && n < 4 && (!K1224SOKO2 || Math.hypot(p.x - S.IN.x, p.z - S.IN.z) < 60)) { const cc = g.center(); if (Math.hypot(cc.x - S.IN.x, cc.z - S.IN.z) < 22) n = 4; }
    if (n >= 4) { const f = g.onArrive; g.onArrive = null; g.path = null; f(g); S._stL = null; for (const u of g.units) if (u.alive) { u.settled = false; u.aiT = Math.min(u.aiT ?? 0, 0.2); } }
  }
  // 12/05 20:45 UTC クラウド 設楽原の持ち主（act bot --mobile 2026：底呼268 で土屋の隊は破れ目の際 (12,-141) に止まり、本人は柳田前の口 (0,36) から
  //   百四十m 南へ四十五秒歩いて着き（底居342）、十五秒斬り合って崩れ（357）、また柳田前の口へ馬で五十秒戻った＝歩き百秒に斬り合い十五秒。
  //   2027 は柵の外 (17,-137) で hold のまま）。呼んだ後、本人が柵の内の北（破れ目から六十m より先）に居れば、土屋の隊は本人を的に
  //   柵の内を北へ押し入る（信長公記：柵に取り付いて討死。破れ目から入った隊が柳田前の方へ寄せる形）。?shsoko5=0 で前
  if (SOKO5 && S.call && !S.there && (g.order !== 'path' || K0102TS && g.pathIdx >= 2 && g.center().x < c.SB.x0) && !(S._smT > rt.t)) { S._smT = rt.t + 2; seekMe(rt, S); }
  const at = front(rt, S);
  // 11/16 クラウドさ（K340）：土屋の隊が柵の外を北へ流れ、本人がそこで斬り合っても破れ目から遠いと数えず、柳田前の段が止まった（act bot）。
  //   この隊の生きた兵の二十m内に居れば破れ目に居るに数える
  const nearG = g.units.some((u) => u.alive && !u.fleeing && !u.gone && Math.hypot(u.pos.x - p.x, u.pos.z - p.z) < 20);
  const near = nearG || Math.min(Math.hypot(p.x - S.IN.x, p.z - S.IN.z), Math.hypot(p.x - at.x, p.z - at.z)) < 32;
  if (near && !S.there) S.thereT = rt.t;
  if (near) S.there = true;
  const lord = g.units.find((u) => u.name === '土屋昌次');
  if (K0102TS && lord) {
    const d = Math.hypot(lord.pos.x - p.x, lord.pos.z - p.z);
    if (S.meT == null && lord.alive && d < 6) S.meT = rt.t;
    const el = rt.t - S.capT;
    S.near = el < 75 || d < 70;   // 七十五秒で七十m 内まで寄れない回は待たない（本人が内藤勢に囲まれたまま段が百三十秒に延び、倒れた）
    lord.gunSpare = lord.alive && S.call && S.meT == null && S.near && el < 120;
    // ④柵の内へ入った土屋は、手の者が鉄砲組と斬り合う間に一人で本人へ寄せる（名乗りの後と同じ道 cover・柵は口を回る）。隊ごと寄せると鉄砲組に絡んで百m 先で止まった
    if (lord.gunSpare && lord.pos.x < c.SB.x0 - 1 && p.x < c.SB.x0 + 2 && d < 190 && rt.player.u.alive) {
      if (!S.comeT) { S.comeT = rt.t; rt.say('土屋昌次', '土屋右衛門尉、柵を越えたり！　腕に覚えの者は出会え！', 3); }
      lord.fleeing = false; lord.watch = null; lord._loneTo = null; lord._loneT = rt.army.time + 1;
      lord.cover = { t: rt.army.time + 0.6, x: p.x, z: p.z, duel: true };
    }
  }
  const left = c.ready(g);
  // 到着後の待ち時間ではなく、本人の近くで実際に斬り合った時間を数える。
  const fighting = g.units.some((u) => {
    const target = u.atk?.target || u.swing?.target || u.target;
    return u.alive && !u.fleeing && !u.gone && !u.woundOut && !u.rearWound && !u.noTarget &&
      target?.alive && target.pos && target.team !== u.team && !target.fleeing && !target.gone &&
      !target.woundOut && !target.rearWound && !target.noTarget &&
      Math.hypot(u.pos.x - target.pos.x, u.pos.z - target.pos.z) < 8 &&
      !rt.army.wallBetween(u.pos, -1, target.pos);
  });
  if (fighting && near) S.fight = (S.fight || 0) + dt;
  // 交戦後の詰まりは救済し、未交戦や本人が離れた時間だけでは決着させない。
  if (S.fight > 0 && near) S.stay = (S.stay || 0) + dt;
  const cap = S.stay > 60;   // 11/16 クラウドさ（K340・土屋の段が128秒）：90→60・一斉射50/90→35/60・斬り合い40→30
  // 11/15 クラウドさ：210→90（柳田前の段が212秒・戦を4〜7分へ）
  // 11/13 MB係四：土屋の隊が柵の外（0,-116）・（8,-86）で止まり破れ目へ入らず、本人が破れ目で待っても斬り合いが起きず、柳田前の段が 336→1260 秒終わらなかった（act bot・待つ備なしでも同じ）。
  //   本人が破れ目に着いて七十五秒、土屋の隊が槍を合わせに来なければ、柵の内の鉄砲組の一斉射で崩れる（土屋昌次は柵際で撃たれて討死。信長公記）
  //   斬り合いが少し起きてから土屋の隊が柵際で詰まった時も、呼ばれて三分で同じ一斉射で崩す（11/13 K285 の後の act bot：924→1260秒 柳田前のまま）
  // 11/19 07:55 クラウド持ち主：呼ばれて四十八秒歩き破れ目へ着いたその刻に一斉射で崩れ、土屋隊が二十m 内に居ても一度も槍を合わせず
  //   柳田前へ百二十m 戻った（act bot 0741・底呼413→底居461＝底了461・討ち取り6「斬り合う相手が少ない」）。着いてから十五秒は一斉射を待つ
  // 12/05 クラウド 設楽原の持ち主：act bot --mobile 0330 で呼ばれて六十秒、本人が破れ目の一m 手前まで来たその刻（底了403・底居404）に
  //   一斉射で崩れ、土屋の隊と一度も槍を合わせなかった（四百秒まで本人の討ち取り0）。本人が六十m 内まで来ていれば二十秒だけ待つ
  // 12/05 09:50 UTC 同：act bot 0926 で本人が破れ目の六十一〜百m 手前を走って来る刻（底了368・底居380）に一斉射で崩れ、土屋の隊と槍を合わせず（討ち取り7）。
  //   待つ間合いを百m に広げる（?shsoko3=0 で前の六十m）
  const dIN = Math.hypot(p.x - S.IN.x, p.z - S.IN.z), capWait = !S.there && dIN < (SOKO3 ? 100 : 60) ? 80 : 60, comeMe = K0102TS && !S.there && !!lord?.alive && S.near && rt.t - S.capT < 110;
  // K745：鉄砲組の一斉射は、破れ目の七十m 内に生きた鉄砲兵がいる時だけ（音・倒しとも）
  const guns = shooterNear(rt, S.IN.x, S.IN.z, SH.oda, 70);
  const volley = guns && S.call && !comeMe && (S.there && rt.t - S.capT > 35 && rt.t - (S.thereT ?? rt.t) > 15 && !(S.fight > 5) || rt.t - S.capT > capWait && rt.t - (S.thereT ?? -99) > 15);
  const end = cap || volley || S.there && (!lord?.alive || S.full !== false && left <= Math.ceil(S.n0 * 0.35) || S.fight > 30);
  if (!end) return;
  if (K0102TS ? lordGrace(rt, S, lord, S.graceR0 ||= 80, 20, 70) : lordGrace(rt, S, lord)) return;
  if (K0102TS && lord) lord.gunSpare = false;
  if (volley) { try { rt.army.playFar('volley', S.IN, 1); } catch (e) { /* 音が無くても進む */ } rt.say('組頭', '鉄砲組の一斉射じゃ！　土屋隊が柵の外で崩れたぞ！', 3.4); }
  S.done = true; S.doneT = rt.t;
  const shot = !!(lord?.alive && guns);
  if (shot) { lord.invuln = false; rt.army.kill(lord, null); }
  g.onArrive = null; g.path = null; g.focus = null;
  g.noRout = false; g.morale = 0; g.routed = true; g.order = 'retreat'; g.dest = { x: 500, z: c.BZ }; g.fleeDir = { x: 1, z: 0 };
  for (const u of g.units) if (u.alive) u.fleeing = true;
  shLordNews(rt, lord, shot, (dead) => {
    if (!lord?.shPlayerKill) rt.banner(dead ? '土屋昌次、討死' : '土屋昌次、退く', '破れ目を取り返した');
    if (S.there) rt.award((t) => { t.side.push(dead ? '総懸かりの破れ目で土屋昌次の隊を討ち、鉄砲組を守った' : '総懸かりの破れ目で土屋昌次の隊を退け、鉄砲組を守った'); }, '鉄砲組を守った', S.IN);
  });
}
