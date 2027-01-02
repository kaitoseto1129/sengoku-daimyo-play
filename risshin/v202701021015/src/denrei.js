// 使番と知らせの広がり（denrei.js）：docs/battle-system-plan.md 第1段・docs/battle-system-spec.md 5・10 章（束3）
// ・sendOrder(rt, from, target, cmd, o)：使番が馬で走って下知を運ぶ。川・柵・塀で止まれば届かない。
//   ふだんは点で動く（見えない）。自分から 80m 内を走る時だけ本物の騎馬一人に替える（本物の枠が空いている時だけ）。
//   道の途中で敵の備の 15m 内に入ると、点ならその備の名目の強さでくじ、本物なら本当に斬られうる。
//   着けば下知を渡す。討たれたら logEvent('runnerLost')。返す R の R.onLost(fn) で総大将の頭が再送できる（束5）。
// ・spread(rt, team, key, at, o)・knows(rt, team, key, who)：出来事が味方に伝わるまでの遅れ。
//   30m 内は即時、同じ備は 3 秒、隣の備は敗走兵が着くか使番で 8〜20 秒、本陣は使番が着いた時。who は備の id か 'honjin'。
// 0.25 秒ごとの一つの輪（rt.after）で回す。毎コマは何もしない。
import { logEvent, onEvent } from './senkyo.js';
import { BUTAI_REAL_CAP } from './butai.js';
import { CollisionGrid } from './collision_grid.js';
import { groundAt } from './floors.js';
import { seenSpot, inFrameSpot } from './spawn_sight.js';
const F41GC = typeof location !== 'undefined' && /[?&]f41gc=1(&|$)/.test(location.search);   // 12/25 F41：毎コマの隊の真ん中を使い回しの入れ物へ（答えは同じ・既定は切）
const _cutC = { x: 0, z: 0 };
// 12/12 クラウド 田野の持ち主（天王寺の関所「指物無し（ashigaru:味＠使番）」）：徒歩で走る使番（footRunners・noHorse の戦）は母衣を負わないのに指物も外していた（flag:null）。
//   徒歩の使番には家の指物を背負わせる（騎馬の使番は母衣のまま指物を重ねない・?k1212df=0 で前）
const K1212DF_OFF = typeof location !== 'undefined' && /[?&]k1212df=0/.test(location.search);

export const RUNNER_SPEED = 9;     // 馬の使番の足（m/秒）
const STEP = 0.25;
const NEAR_REAL = 80;              // 自分からこの内を走る時だけ本物の騎馬にする
const CUT_R = 15;                  // 敵の備のこの内を通ると討たれうる
const ARRIVE_R = 3;
const NEWS_KEEP = 40;              // 覚えておく出来事の数

function D(rt) {
  return rt.denrei || (rt.denrei = { runners: [], freeReal: [], news: [], on: false, lastT: 0, said: false, speedMul: [1, 1] });
}

// ---- 場所と生き死に（備・本物の隊・Butai・軽い大軍・{x,z}） ----
function lightArmyPos(A) {
  const m = A.mesh, e = m.matrixWorld && m.matrixWorld.elements;
  const lx = (A.cx || 0) + ((A.off && A.off.x) || 0), lz = (A.cz || 0) + ((A.off && A.off.z) || 0);
  if (!e) return { x: m.position.x + lx, z: m.position.z + lz };
  return { x: e[0] * lx + e[8] * lz + e[12], z: e[2] * lx + e[10] * lz + e[14] };
}
export function posOf(t) {
  if (!t) return null;
  if (t.b && t.b.pos) return t.b.pos;                                    // 備（sonae.js）
  if (typeof t.center === 'function') return t.center();                 // 本物の隊（Group）
  if (t.mesh && t.n != null) return lightArmyPos(t);                     // 軽い大軍（world.js）
  if (t.pos && t.pos.x != null) return t.pos;                            // Butai・兵一人
  if (t.x != null) return t;
  return null;
}
function aliveOf(t) {
  if (!t) return false;
  if (t.b && t.b.aliveNominal) return t.b.aliveNominal() > 0;
  if (typeof t.center === 'function') return t.count > 0;
  if (t.mesh && t.n != null) return !t.rout && (t.n - (t.took || 0)) > 0;
  if (t.aliveNominal) return t.aliveNominal() > 0;
  if (t.alive != null) return !!t.alive;
  return true;
}
function teamOf(t) { return t && t.team != null ? t.team : 0; }

// 本陣の場所：本陣の備 → 総大将（taisho.js）→ 信長で遊ぶ時は自分
export function honjinPos(rt, team) {
  for (const S of rt.sonae || []) if (S.team === team && S.line === 'honjin' && S.b.aliveNominal() > 0) return S.b.pos;
  const T = rt.taisho, e = T && (team === 0 ? T.a : T.b);
  if (e && e.u && e.u.alive) return e.u.pos;
  if (team === 0 && rt.player && rt.player.u) return rt.player.u.pos;
  return null;
}

// 本物の兵の数（枠を見る）
function realNow(rt) {
  let n = 0;
  for (const u of rt.army.units) if (u.alive) n++;
  return n;
}

// ---------------- 使番 ----------------
// from：{x,z}・隊・備・兵（出た所）。target：備・本物の隊・Butai・軽い大軍。
// cmd：{ id, …, apply(target) }（apply があればそれで渡す。無ければ target.order(cmd)）
// o：{ team, faction, name, lord（自分が出した下知）, pend（gunbai の残り秒を合わせる物）, onArrive, onLost }
export function sendOrder(rt, from, target, cmd, o = {}) {
  const d = D(rt);
  const p0 = posOf(from) || posOf(target) || { x: 0, z: 0 };
  const R = {
    team: o.team ?? teamOf(target), faction: o.faction || 'oda', name: o.name || '', target, cmd, lord: !!o.lord, pend: o.pend || null,
    x: p0.x, z: p0.z, t0: rt.t || 0, state: 'run', u: null, g: null, cuts: 0,
    _arr: o.onArrive ? [o.onArrive] : [], _lost: o.onLost ? [o.onLost] : [],
    onArrive(fn) { if (R.state === 'done') fn(R); else R._arr.push(fn); return R; },
    onLost(fn) { if (R.state === 'lost') fn(R); else R._lost.push(fn); return R; },
    eta() { const p = posOf(target), q = R.pickup; return p ? (q ? Math.hypot(q.x - R.x, q.z - R.z) + Math.hypot(p.x - q.x, p.z - q.z) : Math.hypot(p.x - R.x, p.z - R.z)) / speed(rt, R.team) : 0; },
  };
  d.runners.push(R);
  logEvent(rt, 'runnerOut', { team: R.team, who: o.who ?? (target && target.id) ?? R.name, v: cmd && cmd.id });
  if (R.pend) R.pend.until = (rt.t || 0) + R.eta();
  loop(rt);
  return R;
}
function speed(rt, team) { const m = D(rt).speedMul[team]; return (rt.def.noHorse || rt.def.footRunners ? 4.5 : RUNNER_SPEED) * (m == null ? 1 : m); }
// 本陣を下げる間などに使番の足を変える（束5：0.6 倍）
export function setRunnerSpeed(rt, team, mul) { D(rt).speedMul[team] = mul; }
export function runnersOf(rt) { return D(rt).runners; }

// 12/26 K1226NW：使番は点で走る間は何も描いていないので、本人の六十m 内の画の中で本物の騎馬にすると急に現れた（姉川 iPhone で 22m）。
//   出る所が画の中の間は点のまま走り（着く刻・下知は同じ）、画の外へ出たコマか六十m より離れてから本物にする。自分の下知（R.lord）の使番は
//   号令に応えて手元から走り出すので前のまま。?k1226nw=0 で前
const K1226NW = !(typeof location !== 'undefined' && /[?&]k1226nw=0(&|$)/.test(location.search));
function popSeen(rt, q) { const P = rt.player?.u?.pos; return !!P && Math.hypot(q.x - P.x, q.z - P.z) < 60 && seenSpot(rt, q.x, q.z, 1); }
// 12/28 クラウド 佐和山の持ち主（K1228EDGE・全戦共通）：使番の位置と行き先を端（moveLim）の三歩内へ。?k1228edge=0 で前
const K1228EDGE_OFF = typeof location !== 'undefined' && /[?&]k1228edge=0(&|$)/.test(location.search);
function edgeFL(rt) { return (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 3; }
function edgeIn(rt, v) { if (K1228EDGE_OFF) return v; const FL = edgeFL(rt); return Math.max(-FL, Math.min(FL, v)); }
function makeReal(rt, R) {
  if (realNow(rt) >= Math.min(250, BUTAI_REAL_CAP)) return;
  const d = D(rt);
  let active = 0;
  for (const r of d.runners) if (r.u) active++;
  if (active >= 6) return;
  // 12/19 クラウド 高遠の持ち主（act bot --mobile 0535-2 の 133秒★★44回：使番の騎馬が戦場の端の外 (217,-79) に出て、一息で端の 203 へ引き戻された
  //   ＝「戦場の外」「一息で飛んだ」）：点で走る使番の出所（遠い本陣・軽い備）は端（moveLim）の外にもある。本物に替える時は端の三歩内へ収める（全戦共通・?k1219dr=0 で前）
  if (!K1219DR_OFF) { const FL = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 3; R.x = Math.max(-FL, Math.min(FL, R.x)); R.z = Math.max(-FL, Math.min(FL, R.z)); }
  let p = posOf(R.target) || R;
  const i = d.freeReal.findIndex((r) => r.g.team === R.team && (r.fac ?? r.g.faction) === R.faction);   // fac：作り置き（prewarmRunner）は頼んだ家で当てる（addGroup が家を戦の側の家に替える戦がある）
  let spare = i >= 0 ? d.freeReal[i] : null, asPre = false;
  const back = () => (spare || LEAVE_REUSE_OFF || !d.leaving ? -1 : d.leaving.findIndex((e) => !e.stuck && e.u.alive && !e.u.gone && e.g.team === R.team && (e.fac ?? e.g.faction) === R.faction));
  // 駆け去る途中の一騎の呼び戻しは、既に描いている騎馬なので現れ直しではない
  if (K1226NW && !R.lord && back() < 0 && popSeen(rt, spare && !spare.pre ? spare.u.pos : R)) {
    // 置き場の騎馬の前の到着地だけが画の中なら、その騎馬を使番の出た所へそのまま置く。出た所も画の中なら点のまま次の刻へ
    if (spare && !spare.pre && !popSeen(rt, R)) asPre = true;
    else { R.held = true; return; }
  }
  if (spare) { d.freeReal.splice(i, 1); if (asPre) spare = { ...spare, pre: true }; }
  // 12/14 08 UTC クラウドか（全アカウント最優先・重さ・全戦共通）：作り置きが全部出払うと（生野山 326秒 'oda'）、着いて画面の中を駆け去る途中の
  //   同じ家の騎馬（leaving）が居ても、出るコマで騎馬を丸ごと作っていた（28ms）。駆け去る途中の一騎を呼び戻して下知を受け取りに走らせる
  //   （置き場から出した使い回しと同じ・詰まった騎馬は使わない）。?k1214lv=0 で前
  if (!spare && !LEAVE_REUSE_OFF && d.leaving?.length) {
    const j = back();
    if (j >= 0) spare = d.leaving.splice(j, 1)[0];
  }
  if (K1226UT && !spare && (d.leaving?.length || 0) >= LEAVE_MAX) return;
  // 同じ騎馬を別の出発点へ飛ばさない。前の到着地から下知を受け取りに走る。
  if (spare?.pre) {
    // 支度で作り置いた一騎（preSpareRunner）は、使番の出た所へそのまま置く（受け取りに走らせない）
    spare.u.pos.x = R.x; spare.u.pos.z = R.z;
    const gy = rt.army.world && groundAt(rt.army.world, R.x, R.z, spare.u.pos.y);
    if (Number.isFinite(gy)) spare.u.pos.y = gy;
    spare.g.anchor = { x: R.x, z: R.z };
  } else if (spare && !K1228EDGE_OFF && (Math.abs(spare.u.pos.x) > edgeFL(rt) || Math.abs(spare.u.pos.z) > edgeFL(rt))) {
    // 12/28 クラウド 佐和山の持ち主（K1228RN の根の候補(b)）：使い回しの騎馬の前の位置が端の外なら、そこから受け取りに走らせず作り置きと同じく出た所へ置く
    spare.u.pos.x = R.x; spare.u.pos.z = R.z;
    const gy = rt.army.world && groundAt(rt.army.world, R.x, R.z, spare.u.pos.y);
    if (Number.isFinite(gy)) spare.u.pos.y = gy;
    spare.g.anchor = { x: R.x, z: R.z };
  } else if (spare) {
    R.pickup = { x: R.x, z: R.z };
    R.x = spare.u.pos.x; R.z = spare.u.pos.z;
    p = R.pickup;
  }
  const face = Math.atan2(p.x - R.x, p.z - R.z);
  const g = spare?.g || rt.army.addGroup({ team: R.team, faction: R.faction, name: '使番', order: 'move', formation: 'column', anchor: { x: R.x, z: R.z }, facing: face, morale: 100, noRout: true, noAI: true, aggro: 0, seekRange: 0 });
  g.isRunner = true;
  // 11/18 K365 cloud-32：使番が「近い敵とは必ず斬り合う」（10m）で敵へ突っ込み、姉川では突撃65回のうち58回が使番・13騎が討たれていた。下知を運ぶ間は斬りかからない
  g.noEngage = true;
  g.anchor = { x: R.x, z: R.z };
  g.dest = { x: edgeIn(rt, p.x), z: edgeIn(rt, p.z) };   // 12/28 K1228EDGE 候補(c)：行き先（軽い大軍の位置）も端の三歩内へ
  g.order = 'move';
  let u = spare?.u;
  if (u) {
    // 退場後の使い回しは別の出場。歩みの検査も前の使番から区切る。
    u.appearance = (u.appearance || 0) + 1;
    u.alive = true; u.gone = false; u.hp = u.maxHp; u.target = null; u.heading = face;
    u.moveTo = null; u.atk = null; u.watch = null;   // 前の出場の行き先を持ち越さない（11/16 金ヶ崎：古い行き先へ向いたまま立ち尽くした）
    u.vel.x = u.vel.z = 0; u.push.x = u.push.z = 0;
    if (u.mv) u.mv.x = u.mv.z = 0;
    u.fleeing = false; u.stagger = 0; u.aiT = 0;
    u.mesh.position.copy(u.pos); u.mesh.visible = true; rt.scene.add(u.mesh);
  } else {
    // 使番の小隊には武将がいないため、自動の母衣衆にはならない。母衣を明示し、指物は重ねない。
    // 同じ家の使番は退いた騎馬を再利用するので、母衣の形も作り直さない。
    // 山道や杭の並ぶ川岸など、戦の定義で指定した所では使番も徒歩で走る。
    const onFoot = rt.def.noHorse || rt.def.footRunners;
    [u] = rt.army.spawn(g, [{ type: onFoot ? 'ashigaru' : 'cavalry', n: 1, o: { x: R.x, z: R.z, heading: face, ...(onFoot && !K1212DF_OFF ? {} : { flag: null }), horo: onFoot ? null : R.faction === 'oda' ? 0x9a2418 : 0xd8d0bc } }]);
  }
  if (!u) return;
  g.speed = speed(rt, R.team);
  u.speed = Math.max(u.speed || 0, rt.def.noHorse || rt.def.footRunners ? 4.5 : 6);   // 並足でなく駆け足で
  R.g = g; R.u = u;
}
// 12/12 クラウドさ（K365 重さ・全戦）：使番の一騎目は出るコマで騎馬一人を丸ごと作っていた（馬上の脚・腕の分け・胴の形＝箱で 15〜22ms・
//   戸次川 297秒の一歩 74〜91ms の元。iPhone ではその数倍）。支度の間に自分の側の家の使番を一騎作って隠し、使い回しの置き場（freeReal）へ入れる。
//   一騎目はその置き場から出すので作らない。乱数の列は手元の列に替えて戦の流れを変えない。姿・速さ・強さは同じ。?k1212dr=0 で前
const PRE_OFF = typeof location !== 'undefined' && /[?&]k1212dr=0(&|$)/.test(location.search);
// 12/12 15 UTC クラウドせ（K365 重さ・全戦）：自分の隊が織田でない戦（上杉編の犀川 u02 ほか）では、家を渡さない下知（sendOrder の既定は 'oda'）の
//   使番が作り置き（自分の家）と当たらず、出るコマで騎馬を丸ごと作っていた（犀川 81秒 25ms の組み・そのコマ 52ms）。自分の家が織田でない時は
//   'oda' の一騎も支度で作り置く（家・姿・速さは前と同じ。作り置きが一騎増えるだけ）。?k1212sdf=0 で前
const ODA_SPARE = typeof location === 'undefined' || !/[?&]k1212sdf=0(&|$)/.test(location.search);
// 12/12 18 UTC クラウドし（K365 重さ・全戦）：号令の使番（battle.js sendRunner）は家を渡さないので 'oda' で出る。号令を続けて出すと
//   二騎・三騎が同時に走り、作り置きの一騎は一騎目で尽きて二騎目からは出るコマで騎馬を丸ごと作っていた（武田編 描かず：高天神（二）82・109・127秒、
//   天目山 42・45・84秒、鳥居峠 275秒＝一騎 16〜20ms）。着いた騎馬は画面から去るまで置き場へ戻らない（k153r）ので使い回しも間に合わない。
//   'oda' の作り置きを三騎に（姿・家・速さは前と同じ。作り置きが二騎増えるだけ）。?k1212spn=0 で前
const ODA_SPARE_N = typeof location !== 'undefined' && /[?&]k1212spn=0(&|$)/.test(location.search) ? 1 : 3;
export function preSpareRunner(rt) {
  const pf = rt.player?.group?.faction || 'oda';
  // 12/14 07 UTC クラウドか（全アカウント最優先・重さ・全戦共通）：自分の家が織田でない戦（上杉編 生野山 u06 ほか）で、軍配の下知（gunbai.js）は
  //   自分の家の使番で隊ごとに走るのに作り置きが一騎だけで、二騎目から出るコマで騎馬を丸ごと作っていた（生野山 描かず 136秒 上杉の使番・321.8秒 31ms）。
  //   自分の家の作り置きも 'oda' と同じ三騎に（姿・家・速さは前と同じ。作り置きが二騎増えるだけ）。?k1214pf=0 で前
  const n = preSpareRunnerOf(rt, pf, pf === 'oda' || !PF_SPARE_OFF ? ODA_SPARE_N : 1);
  // 12/13 07 UTC クラウドか（全アカウント最優先・重さ・全戦共通）：敵の備の崩れ・討死の知らせ（spread→newsRunner）と敵の軍勢（gunsei）の下知は
  //   敵の側（team 1）の 'oda' の使番で走る。作り置きは味方の側だけで、敵の一騎目は出るコマで騎馬を丸ごと作っていた（一宮城 描かず 113.9秒 20ms）。
  //   敵の備か軍勢のある戦だけ、敵の側の 'oda' も一騎作り置く（姿・家・速さは前と同じ）。?k1213er=0 で前
  const foe = ENEMY_SPARE && ((rt.sonae || []).some((S) => S.team === 1) || (rt.gunsei || []).some((G) => G.team === 1)) ? preSpareRunnerOf(rt, 'oda', 1, 1) : 0;
  return n + foe + (ODA_SPARE && pf !== 'oda' ? preSpareRunnerOf(rt, 'oda', ODA_SPARE_N) : 0);
}
const PF_SPARE_OFF = typeof location !== 'undefined' && /[?&]k1214pf=0(&|$)/.test(location.search);
const ENEMY_SPARE = typeof location === 'undefined' || !/[?&]k1213er=0(&|$)/.test(location.search);
function preSpareRunnerOf(rt, faction, want = 1, team = 0) {
  let made = 0;
  while (made < want && preSpareRunnerOne(rt, faction, want, team)) made++;
  return made;
}
function preSpareRunnerOne(rt, faction, want, team = 0) {
  const A = rt.army, def = rt.def || {};
  if (PRE_OFF || !A || def.dojo || def.town || !rt.player?.u) return 0;
  const P = rt.player.u.pos;
  const d = D(rt);
  if (d.freeReal.filter((r) => r.g.team === team && (r.fac ?? r.g.faction) === faction).length >= want) return 0;
  const R0 = Math.random; let x = 0x6d2b;
  Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
  try {
    const onFoot = def.noHorse || def.footRunners;
    const g = A.addGroup({ team, faction, name: '使番', order: 'move', formation: 'column', anchor: { x: P.x, z: P.z }, facing: 0, morale: 100, noRout: true, noAI: true, aggro: 0, seekRange: 0 });
    g.isRunner = true; g.noEngage = true;
    const [u] = A.spawn(g, [{ type: onFoot ? 'ashigaru' : 'cavalry', n: 1, o: { x: P.x, z: P.z, heading: 0, ...(onFoot && !K1212DF_OFF ? {} : { flag: null }), horo: onFoot ? null : faction === 'oda' ? 0x9a2418 : 0xd8d0bc } }]);
    if (!u) return 0;
    // 外す（命を 0 にして despawn の「無傷で退いた」の数えに入れない・その場ですぐ外す）。兵の表には残る（使い回した使番と同じ）
    const hp = u.hp, now0 = A._despawnNow; u.hp = 0; A._despawnNow = true;
    try { A.despawn(u); } finally { A._despawnNow = now0; u.hp = hp; }
    d.freeReal.push({ g, u, pre: true, fac: faction });   // fac：addGroup が家を戦の側の家に替えても頼んだ家で当てる
    return 1;
  } catch (e) { return 0; } finally { Math.random = R0; }
}
// 12/12 クラウド 戸次川の持ち主：上の preSpareRunner は自分の隊の家で作るが、戸次川では知らせの使番が家 'oda' で出て（自分の隊の組は長宗我部）当たらなかった。
//   頼んだ家で作り置き、fac で当てる（呼んだ戦だけ。乱数・外し方は上と同じ）
export function prewarmRunner(rt, team, faction = 'oda', n = 1) {
  const A = rt.army, d = D(rt), P = rt.player?.u?.pos;
  if (PRE_OFF || !A || !P) return 0;
  const R0 = Math.random; let x = 0x6d2b, made = 0;
  Math.random = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0) / 4294967296);
  try {
    const onFoot = rt.def.noHorse || rt.def.footRunners;
    for (let k = 0; k < n; k++) {
      const g = A.addGroup({ team, faction, name: '使番', order: 'move', formation: 'column', anchor: { x: P.x, z: P.z }, facing: 0, morale: 100, noRout: true, noAI: true, aggro: 0, seekRange: 0 });
      g.isRunner = true; g.noEngage = true;
      const [u] = A.spawn(g, [{ type: onFoot ? 'ashigaru' : 'cavalry', n: 1, o: { x: P.x, z: P.z, heading: 0, ...(onFoot && !K1212DF_OFF ? {} : { flag: null }), horo: onFoot ? null : faction === 'oda' ? 0x9a2418 : 0xd8d0bc } }]);
      if (!u) break;
      const hp = u.hp, now0 = A._despawnNow; u.hp = 0; A._despawnNow = true;
      try { A.despawn(u); } finally { A._despawnNow = now0; u.hp = hp; }
      d.freeReal.push({ g, u, pre: true, fac: faction }); made++;
    }
  } catch (e) { /* 出る時に作る */ } finally { Math.random = R0; }
  return made;
}
// 12/05 クラウド F15（1.11「近づくと消える兵」・K153/K615①）：着いた・詰まった本物の使番を、その場で消していた（摺上原 act bot 70秒・カメラの 5m 先の
//   味方の騎馬が駆け寄って目の前で消えた。115秒にも 27m で一騎）。見えている所（カメラの 60m 内・画面の中）の使番は、本人から離れる向きへ
//   駆け去らせ、画面の外へ出るか本人から 80m を超えるか 60 秒たった時に消す。見えていない時は今まで通りその場で外す。?k153r=0 で前
const K1219DR_OFF = typeof location !== 'undefined' && /[?&]k1219dr=0(&|$)/.test(location.search);
const LEAVE_REUSE_OFF = typeof location !== 'undefined' && /[?&]k1214lv=0(&|$)/.test(location.search);
// 12/14 10 UTC クラウドか（全アカウント最優先・重さ・全戦共通）：塀や坂で詰まった使番の騎馬（stuck）は、次の使番がまた詰まりの所から
//   受け取りに走るのを避けて置き場へ戻さず捨てていた。城攻めの戦（上杉編 臼井 u08）では詰まりが続き、作り置き（自分の家・'oda' 各三騎）が
//   一騎ずつ減って尽き、出るコマで騎馬を丸ごと作っていた（216〜221秒 'oda' の使番 21〜22ms）。詰まった騎馬も置き場へ戻し、
//   作り置きと同じく使番の出た所へそのまま置く（pre・詰まりの所から走らせない）。?k1214st=0 で前
const STUCK_REUSE_OFF = typeof location !== 'undefined' && /[?&]k1214st=0(&|$)/.test(location.search);
const LEAVE_OFF = typeof location !== 'undefined' && /[?&]k153r=0(&|$)/.test(location.search);
// 12/26 クラウドし（kaito 12/25 全アカウントの一番の禁止「映っている兵が近づくと消える」・全戦共通）：前は「見えている」を地の見え所から六十m 内の枠に限り、
//   駆け去る使番も本人から八十m を越えるか六十秒で、画面に映ったまま消していた（越前一向の act bot 一本で映ったまま三騎）→画面の枠（霧の手前まで）に掛かる間は消さず、
//   枠の外か霧の奥になった時だけ外す。六十秒たっても映っている者は、さらに七十m 先へ駆けさせる。?k1226dr=0 で前
const K1226DR_OFF = typeof location !== 'undefined' && /[?&]k1226dr=0(&|$)/.test(location.search);
function seenNear(rt, u) {
  if (!K1226DR_OFF) return inFrameSpot(rt, u.pos.x, u.pos.z, 3);
  const A = rt.army, v = A._groundView, fr = A._viewFrustum;
  if (!v || !fr || (u.pos.x - v.x) ** 2 + (u.pos.z - v.z) ** 2 > 60 * 60) return false;
  const x = u.pos.x, y = u.pos.y + 1, z = u.pos.z;   // 画面の中か（半径 3m の球が視錐台に掛かるか・Frustum.intersectsSphere と同じ）
  for (const pl of fr.planes) if (pl.normal.x * x + pl.normal.y * y + pl.normal.z * z + pl.constant < -3) return false;
  return true;
}
// 12/26 K1226UT（kaito「映っている兵が近づくと消える」は一度でも禁止）：上の K1226DR（先に main へ入った同じ直し）に、戦の終わりの片付け・進めず突っ立つ騎馬の走り直し・六騎の上限・形を手放した騎馬の扱いを足す。
//   もとの seenNear はカメラの 60m より先を見えないとするので、60〜170m の画の中の騎馬が
//   その場で外れ、本人から 80m 超・60 秒超・戦の終わりでも画の中のまま外していた。外すのは画の外か霧の奥だけ（spawn_sight.js inFrameSpot：
//   今のカメラの視錐台と霧の端。army._viewFrustum は一コマ前のカメラで、向きを変えた直後は映っている騎馬を外の扱いにした）にし、映る間は駆け去らせ続ける（着いた・進めない時は向きを替えて走り直す）。山や塀の陰は見ないで映る側に数える。?k1226ut=0 で K1226DR だけの形（&k1226dr=0 も足すと元の形）
const K1226UT = !(typeof location !== 'undefined' && /[?&]k1226ut=0(&|$)/.test(location.search));
const LEAVE_MAX = 6;   // 駆け去る途中がこの数の間は、新しい騎馬を足さない（呼び戻しと置き場の使い回しはする。無ければ点のまま走る）
const AWAY_TURN = [Math.PI / 2, -Math.PI / 2, Math.PI, Math.PI / 4, -Math.PI / 4, Math.PI * 0.75, -Math.PI * 0.75, 0];   // 本人から離れる向きからの振り
// u._shed＝形を手放した後に使い回した騎馬（兵の表に無く描かれない）は、画の中の位置でも映っていないので外してよい（上限の数を塞がない）
const inPicture = (rt, u) => (K1226UT ? !u._shed && inFrameSpot(rt, u.pos.x, u.pos.z, 3) : seenNear(rt, u));
// 見えないと決めた騎馬を外す。_despawnNow を立てる（立てないと、units 側の見立てで映っている扱いの敵は「退く者」の隊へ移って走り続け、置き場の騎馬が外れていない事になる）
function removeRunner(rt, u) {
  const A = rt.army;
  if (!K1226UT) { A.despawn(u); return; }
  const now0 = A._despawnNow; A._despawnNow = true;
  try { A.despawn(u); } finally { A._despawnNow = now0; }
}
// 映っている間の駆け去り：行き先に着いた・四秒で一歩半も進まない時は、向きを替えて 70m 先へ走り直す（突っ立ったまま残さない）
function keepRunning(rt, e, P) {
  const u = e.u, g = e.g, now = rt.t || 0;
  if (e.stuck && Math.hypot(u.pos.x - e.from.x, u.pos.z - e.from.z) > 10) e.stuck = false;   // 詰まりを抜けた騎馬は使い回せる
  const a = e.at || (e.at = { x: u.pos.x, z: u.pos.z, t: now });
  if (Math.hypot(u.pos.x - a.x, u.pos.z - a.z) > 1.5) { a.x = u.pos.x; a.z = u.pos.z; a.t = now; }
  const d = g.dest || (g.dest = { x: u.pos.x, z: u.pos.z });
  if (Math.hypot(d.x - u.pos.x, d.z - u.pos.z) >= 3 && now - a.t < 4) { g.order = 'move'; return; }
  const FL = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 3, base = P ? Math.atan2(u.pos.x - P.x, u.pos.z - P.z) : 0;
  for (let i = 0; i < AWAY_TURN.length; i++) {
    const q = base + AWAY_TURN[(e.turn = (e.turn ?? -1) + 1) % AWAY_TURN.length];
    const x = Math.max(-FL, Math.min(FL, u.pos.x + Math.sin(q) * 70)), z = Math.max(-FL, Math.min(FL, u.pos.z + Math.cos(q) * 70));
    if (Math.hypot(x - u.pos.x, z - u.pos.z) < 15 || rt.world?.walkable?.(x, z) === false) continue;
    d.x = x; d.z = z; g.order = 'move'; a.t = now;
    return;
  }
}
function dropReal(rt, R, stuck = false) {
  if (R.u && R.u.alive) {
    const u = R.u, g = R.g, P = rt.player?.u?.pos;
    if (!LEAVE_OFF && (K1226UT || !rt.over) && g && P && inPicture(rt, u)) {
      // 本人から離れる向きへ 70m 先を行き先にして駆け去らせる（下知は持たない）
      let dx = u.pos.x - P.x, dz = u.pos.z - P.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      g.dest = { x: u.pos.x + dx * 70, z: u.pos.z + dz * 70 }; g.order = 'move';
      // 12/19 クラウド 高遠の持ち主：駆け去る先も端（moveLim）の三歩内に（端の外を行き先にして押し付けられ、端で引き戻され続けた。?k1219dr=0 で前）
      if (!K1219DR_OFF) { const FL = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 3; g.dest.x = Math.max(-FL, Math.min(FL, g.dest.x)); g.dest.z = Math.max(-FL, Math.min(FL, g.dest.z)); }
      (D(rt).leaving ||= []).push({ g, u, stuck, t0: rt.t || 0, fac: R.faction, from: { x: u.pos.x, z: u.pos.z } });
      if (!rt.over) loop(rt);   // 決着の後は輪を足さない（映る騎馬はそのまま走らせ、戦の場面ごと片付く）
    } else {
      removeRunner(rt, u);
      // 詰まった所の騎馬は使い回さない（次の使番がまた同じ詰まりの所から出て立ち尽くす）
      if (!stuck) D(rt).freeReal.push({ g, u, fac: R.faction });   // 12/12 クラウドせ：戻った騎馬も頼んだ家で当てる（家の替わる戦で前は一度も使い回せず毎回作り直していた）
      else if (!STUCK_REUSE_OFF) D(rt).freeReal.push({ g, u, pre: true, fac: R.faction });   // 12/14 10 UTC クラウドか：下の STUCK_REUSE_OFF の訳
    }
  }
  R.u = null; R.g = null;
}
// 駆け去る使番を、見えなくなった時に外す（tick から）。all＝戦の決着（K1226UT は映る騎馬を外さない）
function stepLeaving(rt, all = false) {
  const L = D(rt).leaving; if (!L || !L.length) return;
  const now = rt.t || 0, P = rt.player?.u?.pos;
  for (let i = L.length - 1; i >= 0; i--) {
    const e = L[i], u = e.u;
    if (!u.alive || u.gone) { L.splice(i, 1); continue; }   // 去る途中で討たれた者は倒れて骸になる（消さない）
    const far = !P || Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > NEAR_REAL;
    if (!K1226UT && !K1226DR_OFF && !all && now - e.t0 > 60 && e.g && seenNear(rt, u)) {   // 映ったまま六十秒：消さずに、さらに先へ駆けさせる
      e.t0 = now; const dx = u.pos.x - (P ? P.x : u.pos.x - 1), dz = u.pos.z - (P ? P.z : u.pos.z), L = Math.hypot(dx, dz) || 1, FL = (rt.world?.def?.moveLim || rt.def?.moveLim || 176) - 3;
      e.g.dest = { x: Math.max(-FL, Math.min(FL, u.pos.x + dx / L * 70)), z: Math.max(-FL, Math.min(FL, u.pos.z + dz / L * 70)) }; e.g.order = 'move';
      continue;
    }
    const out = K1226UT ? !inPicture(rt, u) : all || (K1226DR_OFF ? (far || now - e.t0 > 60 || !seenNear(rt, u)) : !seenNear(rt, u));
    if (out) {
      L.splice(i, 1); removeRunner(rt, u);
      if (!e.stuck) D(rt).freeReal.push({ g: e.g, u, fac: e.fac });
      else if (!STUCK_REUSE_OFF) D(rt).freeReal.push({ g: e.g, u, pre: true, fac: e.fac });
    } else if (K1226UT && !all) keepRunning(rt, e, P);
  }
}

function finish(rt, R, ok, why) {
  const i = D(rt).runners.indexOf(R);
  if (i >= 0) D(rt).runners.splice(i, 1);
  dropReal(rt, R);
  if (R.pend) R.pend.until = rt.t || 0;
  if (ok) {
    R.state = 'done';
    logEvent(rt, 'runnerArrive', { team: R.team, who: (R.target && R.target.id) ?? R.name, v: Math.round(((rt.t || 0) - R.t0) * 10) / 10 });
    if (!rt.over && aliveOf(R.target)) {
      const c = R.cmd;
      if (c && typeof c.apply === 'function') c.apply(R.target);
      else if (c && R.target && typeof R.target.order === 'function') R.target.order(c);
    }
    for (const f of R._arr) f(R);
  } else {
    R.state = why === 'void' ? 'void' : 'lost';
    if (R.state === 'void') return;
    logEvent(rt, 'runnerLost', { team: R.team, who: (R.target && R.target.id) ?? R.name, v: R.cmd && R.cmd.id });
    if (R.lord && !rt.over) {
      // 自分（信長）の下知だけ、知らせの一行（同じ文は 8 秒に一度：battle.say の決まりに任せる）
      if (rt.bark) rt.bark(`${R.name ? R.name + 'への' : ''}使番が戻らぬ。もう一度送れ`, true);
    }
    for (const f of R._lost) f(R);
  }
}

// 敵の備の 15m 内に入った時のくじ（点の使番）。n＝その備の名目の兵数。0.25 秒ごと
const cutChance = (n) => Math.min(0.4, 0.03 + n / 900);

// 12/01 K738（6章の手3）：使番ごとに刻みで呼ばれるので、巡りは for…of でなく番号で読む（入れ物を作らない・同じ順・同じ値）
function cutCheck(rt, R) {
  const x = R.x, z = R.z, real = !!R.u || R.held;   // held（画の中なので点のまま待つ使番）は本物と同じく、本物の隊のくじを引かない
  // 本物の敵の隊（点の時だけくじ。本物の使番は、本当の斬り合いに任せる）
  if (!real) {
    for (let _a = rt.army.groups, _k = 0, g; _k < _a.length && (g = _a[_k], true); _k++) {
      if (g.team === R.team || g.routed || g.isRunner) continue;
      const n = g.count;
      if (!n) continue;
      const c = F41GC ? g.center(_cutC) : g.center();   // 12/25 F41 ?f41gc：使い回しの入れ物（外へ持ち出さない）
      if (Math.abs(c.x - x) > CUT_R + 20 || Math.abs(c.z - z) > CUT_R + 20) continue;
      if (Math.hypot(c.x - x, c.z - z) < CUT_R + Math.sqrt(n) * 0.6 && Math.random() < cutChance(n * 3)) return true;
    }
  }
  // 軽い備（Butai の数だけの所）
  for (let _a = rt.butai || [], _k = 0, b; _k < _a.length && (b = _a[_k], true); _k++) {
    if (b.team === R.team) continue;
    const n = b.aliveNominal() - b.realCount();
    if (n <= 0) continue;
    if (Math.hypot(b.pos.x - x, b.pos.z - z) < CUT_R + Math.sqrt(n) * 0.4 && Math.random() < cutChance(n)) return true;
  }
  // 軽い大軍（world.js。gunbai.js が見分けた team の付いた物だけ）
  const W = rt.world && rt.world.armies;
  if (W) for (let _a = W, _k = 0, A; _k < _a.length && (A = _a[_k], true); _k++) {
    if (A.team == null || A.team === R.team || A.rout || A.people || !A.mesh || !A.mesh.visible) continue;
    const n = A.n - (A.took || 0);
    if (n <= 0) continue;
    const c = lightArmyPos(A);
    if (Math.hypot(c.x - x, c.z - z) < CUT_R + Math.sqrt(n) * 0.5 && Math.random() < cutChance(n)) return true;
  }
  return false;
}

function nearSegment(x, z, ax, az, bx, bz, radius) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t) < radius;
}
function blocked(rt, x, z, radius = 0.7, ground) {
  const w = rt.world;
  if (w?.walkable && !w.walkable(x, z)) return true;
  // 木ノ芽峠の道への復帰でも何度も呼ぶ。全ての城の壁・建物を一歩ごとにたどらない。
  const army = rt.army, structs = army.structs, solids = army.solids;
  if (structs?.length) {
    const grid = army.structCollision || (army.structCollision = new CollisionGrid());
    grid.update(structs, army.time, true);
    // 12/01 K738 stall_kick 係 Mac（比叡山 alloc_prof の next ← blocked 104〜160KB）：升の引きを番号読みに（同じ順・同じ答え）
    const ids = grid.query(x, z);
    for (let k = 0; k < ids.length; k++) {
      const s = structs[ids[k]];
      if (s.alive && s.seg && !s.opened && nearSegment(x, z, s.seg[0], s.seg[1], s.seg[2], s.seg[3], radius)) return true;
    }
  }
  if (solids?.length) {
    const grid = army.solidCollision || (army.solidCollision = new CollisionGrid());
    grid.update(solids, army.time, false);
    const ids = grid.query(x, z);
    for (let k = 0; k < ids.length; k++) {
      const s = solids[ids[k]];
      if (s.struct && !s.struct.alive) continue;
      // 本人の道案内だけ、実際の歩兵と同じ体幅を渡す。使番の余裕は保つ。
      const rr = radius < 0.7 && s.naka != null ? Math.min(radius, 0.3) : radius;
      if (x < s.x0 - rr || x > s.x1 + rr || z < s.z0 - rr || z > s.z1 + rr) continue;
      // 遠い建物の数だけ同じ山道の標高を読み直さない。上下の層がある時だけ一度読む。
      if (s.yTop != null || s.yBot != null) {
        if (ground === undefined) ground = w?.heightAt ? w.heightAt(x, z) : 0;
        if (s.yTop != null && ground >= s.yTop - 0.05 || s.yBot != null && ground < s.yBot) continue;
      }
      if (s.k === 'c' && Math.hypot(x - s.x, z - s.z) < s.r + rr) return true;
      if (s.k === 's' && nearSegment(x, z, s.ax, s.az, s.bx, s.bz, (s.r || 0) + rr)) return true;
      if (s.k === 'r') {
        const dx = x - s.x, dz = z - s.z;
        if (Math.abs(dx * s.c - dz * s.s) < s.hw + rr && Math.abs(dx * s.s + dz * s.c) < s.hd + rr) return true;
      }
    }
  }
  return false;
}
export { blocked as runnerBlocked };
// 点で走る遠方の使番も壁を抜けない。入れ物は増やさず、小刻みに回り道を試す。
const TURNS = [0, 0.65, -0.65, 1.2, -1.2];
function advancePoint(rt, R, dx, dz, distance) {
  while (distance > 0.001) {
    const step = Math.min(0.6, distance);
    let moved = false;
    for (const a of TURNS) {
      const c = Math.cos(a), s = Math.sin(a);
      const x = R.x + (dx * c - dz * s) * step, z = R.z + (dx * s + dz * c) * step;
      if (blocked(rt, x, z)) continue;
      R.x = x; R.z = z; moved = true; break;
    }
    if (!moved) return;
    distance -= step;
  }
}

function stepRunner(rt, R, dt) {
  if (!aliveOf(R.target)) { finish(rt, R, false, 'void'); return; }
  const p = R.pickup || posOf(R.target);
  // 本物の騎馬：斬られたか
  if (R.u) {
    if (!R.u.alive) { R.u = null; finish(rt, R, false); return; }
    R.x = R.u.pos.x; R.z = R.u.pos.z;
    if (R.g) { R.g.dest = R.g.dest || {}; R.g.dest.x = edgeIn(rt, p.x); R.g.dest.z = edgeIn(rt, p.z); R.g.order = 'move'; }
    // 塀や建物の角で 12 秒近づけない本物の使番は、姿を消して点で回り道させる（行き先を前に立ち尽くさせない）
    const gap = Math.hypot(p.x - R.x, p.z - R.z), now = rt.t || 0;
    if (!(R.bestGap < gap + 1)) { R.bestGap = gap; R.bestT = now; }
    else if (now - R.bestT > 12) { dropReal(rt, R, true); R.noReal = true; }
    // 11/16 クラウドし（金ヶ崎 act bot）：行き先が本人のように動くと、近づく一瞬ごとに上の見張りが数え直し、
    //   使番が峠道の脇 (9,-28) で「進め」のまま百秒以上立ち尽くした（行き先の無い使番も 20 秒以上）。使番の足そのものが
    //   十秒で一歩半も進まなければ、同じく姿を消して点で回り道させる。
    if (R.u) {
      if (!R.still || Math.hypot(R.x - R.still.x, R.z - R.still.z) > 1.5) R.still = { x: R.x, z: R.z, t: now };
      else if (now - R.still.t > 10) { dropReal(rt, R, true); R.noReal = true; }
    }
  } else {
    let want = p;
    // 遠方の点の使番も、本物と同じ道筋を使う。近づく前に法面や建物へ詰まらせない。
    if (rt.world?.def.runnerWay) {
      const u = R._pointUnit || (R._pointUnit = { team: R.team, group: { isRunner: true }, pos: { x: 0, z: 0 } });
      u.pos.x = R.x; u.pos.z = R.z;
      want = rt.world.def.runnerWay(rt.army, u, p);
    }
    const dx = want.x - R.x, dz = want.z - R.z, L = Math.hypot(dx, dz);
    const water = rt.world?.waterSpeedAt ? rt.world.waterSpeedAt(R.x, R.z, true) : 1;
    const s = Math.min(L, speed(rt, R.team) * water * dt);
    if (L > 0.01) advancePoint(rt, R, dx / L, dz / L, s);
  }
  const left = Math.hypot(p.x - R.x, p.z - R.z);
  // 敵の間を抜けて無事に着いた時だけ伝える。着く直前にも討たれうる。
  if (cutCheck(rt, R)) { R.cuts++; finish(rt, R, false); return; }
  if (left <= ARRIVE_R && !blocked(rt, (p.x + R.x) / 2, (p.z + R.z) / 2)) {
    if (R.pickup) R.pickup = null;
    else { finish(rt, R, true); return; }
  }
  if (R.pend) { R.pend.until = (rt.t || 0) + R.eta(); R.pend.x = R.x; R.pend.z = R.z; }
  // 自分から 80m 内だけ本物に
  const P = rt.player && rt.player.u && rt.player.u.pos;
  const near = P && Math.hypot(P.x - R.x, P.z - R.z) < NEAR_REAL;
  R.held = false;
  if (near && !R.u && !R.noReal) makeReal(rt, R);
  // 一度姿を出した使番は到着まで走り切る（最大六騎）。途中で使い回して出し直さない。
}

// ---------------- 知らせの広がり ----------------
// key：出来事の鍵（例 'taishoDown:A'・'rout:B'・'honjinDanger'）。同じ team・key は最初の一度だけ広げる。
// o：{ src（起きた備の id）, v, routers（敗走兵が隣へ走る＝true。無ければ使番）}
export function spread(rt, team, key, at, o = {}) {
  const d = D(rt);
  if (d.news.some((n) => n.team === team && n.key === key)) return null;
  const now = rt.t || 0;
  const N = { team, key, at: { x: at.x, z: at.z }, t0: now, src: o.src ?? null, known: new Map(), pend: [] };
  d.news.push(N);
  if (d.news.length > NEWS_KEEP) d.news.shift();
  const S0 = o.src != null ? (rt.sonae || []).find((s) => s.id === o.src) : null;
  const routers = o.routers ?? (S0 ? S0.state === '敗走' : false);
  const near = new Set();
  if (S0) near.add(S0.left()).add(S0.right()).add(S0.behind());
  for (const S of rt.sonae || []) {
    if (S.team !== team || S.line === 'honjin') continue;
    const p = S.b.pos, dist = Math.hypot(p.x - N.at.x, p.z - N.at.z);
    if (dist < 30) { know(rt, N, S.id); continue; }
    if (S === S0) { N.pend.push({ who: S.id, t: now + 3 }); continue; }
    if (near.has(S)) {
      // 敗走兵が駆け込む（4m/秒）か、使番（9m/秒）。どちらも 8〜20 秒に収める
      const t = Math.max(8, Math.min(20, dist / (routers ? 4 : RUNNER_SPEED) + 4 + Math.random() * 3));
      N.pend.push({ who: S.id, t: now + t });
    }
  }
  // 本陣：使番が着いた時（30m 内なら即時）。討たれたら 20 秒後にもう一騎
  const hp = honjinPos(rt, team);
  if (hp) {
    if (Math.hypot(hp.x - N.at.x, hp.z - N.at.z) < 30) know(rt, N, 'honjin');
    else newsRunner(rt, N, hp, 0);
  }
  loop(rt);
  return N;
}
function newsRunner(rt, N, hp, tries) {
  const tgt = { pos: hp, alive: true, team: N.team, id: 'honjin' };
  sendOrder(rt, N.at, tgt, { id: 'news', v: N.key, apply: () => know(rt, N, 'honjin') }, { team: N.team, name: '本陣', who: 'honjin' })
    .onLost(() => { if (tries < 2) rt.after(20, () => { if (!rt.over && !N.known.has('honjin')) newsRunner(rt, N, honjinPos(rt, N.team) || hp, tries + 1); }); });
}
function know(rt, N, who) {
  if (N.known.has(who)) return;
  N.known.set(who, rt.t || 0);
  logEvent(rt, 'knows', { team: N.team, who, v: N.key });
}
// who が key を知っているか（知った秒を返す。知らなければ null）
export function knows(rt, team, key, who) {
  const d = rt.denrei;
  if (!d) return null;
  for (const N of d.news) if (N.team === team && N.key === key) { const t = N.known.get(who); return t == null ? null : t; }
  return null;
}

// ---------------- 0.25 秒ごとの輪 ----------------
// 12/31 b11：使番の見回りの時計は、締めの逆寄せの預け（k780_jikan.js epStash）に掛けない（b_depth.js と同じ keepEp の印）。
//   預けると逆寄せの間じゅう全戦の使番が固まり、下知も届かなかった（諏訪原で最長四百秒余り）。?k1756dt=0 で前
const K1756DT = !/[?&]k1756dt=0(&|$)/.test(globalThis.location?.search || '');
function next(rt) {
  rt.after(STEP, () => tick(rt), true, true);
  const tm = K1756DT && rt.timers?.[rt.timers.length - 1];
  if (tm) tm.keepEp = true;
}
function loop(rt) {
  const d = D(rt);
  if (d.on) return;
  d.on = true;
  d.lastT = rt.t || 0;
  next(rt);
}
function tick(rt) {
  const d = D(rt);
  if (rt.over) { d.on = false; for (const R of d.runners) dropReal(rt, R); d.runners.length = 0; stepLeaving(rt, true); return; }
  const now = rt.t || 0, dt = Math.max(0, Math.min(1, now - d.lastT)) || STEP;
  d.lastT = now;
  for (let i = d.runners.length - 1; i >= 0; i--) { const R = d.runners[i]; if (R) stepRunner(rt, R, dt); }
  stepLeaving(rt);
  let waiting = false;
  for (const N of d.news) {
    if (!N.pend.length) continue;
    for (let i = N.pend.length - 1; i >= 0; i--) {
      if (N.pend[i].t <= now) { know(rt, N, N.pend[i].who); N.pend.splice(i, 1); }
    }
    if (N.pend.length) waiting = true;
  }
  if (d.runners.length || waiting || d.leaving?.length) next(rt);
  else d.on = false;
}

// ---------------- 備の出来事を広げる（sonae.js の taishoDown・rout の記録を聞く。sonae.js は直さない） ----------------
const SPREAD_K = new Set(['taishoDown', 'rout']);
onEvent((rt, k, o) => {
  if (!SPREAD_K.has(k) || o.who == null) return;
  const S = (rt.sonae || []).find((s) => s.id === o.who);
  if (!S) return;
  // 討死は将が倒れた場所から伝わる。備の重心が離れていれば同じ備にも数秒を要する
  const at = k === 'taishoDown' && S.b.taishoU ? S.b.taishoU.pos : S.b.pos;
  spread(rt, S.team, `${k}:${S.id}`, at, { src: S.id, routers: k === 'rout' });
});
