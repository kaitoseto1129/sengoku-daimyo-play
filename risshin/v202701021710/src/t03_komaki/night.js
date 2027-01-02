// ======================================================================
// 小牧の対陣　⑥⑦の段「夜の出陣」（9〜15分）
//   ⑥夜、池田・森・堀・秀次の列が篝火を残して静かに出る。主人公は森勢の列と五条川の渡しへ。
//     途中、徳川の物見の小組と出会う（小さな斥候戦）。討ち漏らした一人が小牧山へ走る。
//   ⑦五条川を渡って夜明けの道を南東へ。使番「徳川勢、小牧山より動きました！」。小牧山の陣が動き出す（軽い作り）。
//     決着はつかない。見出し「徳川軍、追撃開始」→ 次の戦（小牧・長久手 二）へ続く。
// ======================================================================
import * as THREE from 'three';
import { wideOf } from '../field_wide.js';
const WD = wideOf('t03_komaki');   // K834 共通の倍（field_wide.js）
const K1212KQ = typeof location === 'undefined' || !/[?&]k1212kq=0(&|$)/.test(location.search);   // 丹羽氏重の手を一コマ二人ずつ組む
// 12/25 22時 UTC クラウド 小牧の持ち主（K1497 kaito 12/25「達成しやすいと離脱される」・12/06「本人がやらないと進まない」）：
//   段6 の物見は本人の討0 でも二十八秒の刻で離れて段が進んだ（act bot 1501・1509 の物見の離れ 三十八・六十二秒）→刻での離れは本人がこの物見を二人討った後だけ
//   （物見が一人まで崩れた時は前のまま・数・強さ・寄せ方は同じ）。?k1225sk=0 で前
const K1225SK = typeof location === 'undefined' || !/[?&]k1225sk=0(&|$)/.test(location.search);
const K1224SF = typeof location === 'undefined' || !/[?&]k1224sf=0(&|$)/.test(location.search);   // 12/24 逃げる物見を闇へ消す
const K1224SR = typeof location === 'undefined' || !/[?&]k1224sr=0(&|$)/.test(location.search);   // 12/24 物見は渡しの向こうの道から来る
// 12/24 20時半 UTC クラウド 小牧の持ち主：K1224SR で渡しの向こうの道 (FORD+8,+44) を持ち場にしても、物見は (160,95) に湧いていた＝noGuard は battle.js の guardSpawn だけを外し、
//   bhelp.js enemyGroup の hiddenFrom と K712（開戦六秒の後に本人の百二十 m 内へ寄せる組は百二十 m 先から歩かせる）が持ち場をずらしていた→道から来る時は fixed も立てる。?k1224sx=0 で前
const K1224SX = typeof location === 'undefined' || !/[?&]k1224sx=0(&|$)/.test(location.search);
const K1212AMB = typeof location === 'undefined' || !/[?&]k1212amb=0(&|$)/.test(location.search);
// 12/19 15 UTC クラウド 小牧の持ち主（act bot 1451 の586秒★「味方 9人・4人が遠景の大軍 #3・#2 の中」）：描いた森・池田・元助・秀次・堀の備（結ばない遠景）の
//   行き先が渡し・夜明けの道の本物の森・池田の列の行き先と同じ所（数 m ずらしただけ）で、斬り合いの場と列に重なっていた（本人が六十 m 内なので共通の隠し K1213SH も効かない）
//   →描いた備は本物の列と本人の道（渡し→夜明けの道）から三十 m 余り西に並べ、渡りを待つ・続く後ろの列にする。数・強さは同じ。?k1219tr=0 で前
const K1219TR = typeof location === 'undefined' || !/[?&]k1219tr=0(&|$)/.test(location.search);
const TRAIL = { mori: [98, 6], ikeda: [84, -8], motosuke: [70, -22], hidetsugu: [58, 2], hori: [46, -14] };
const TRAIL_DAWN = { mori: [110, 72], ikeda: [96, 60], motosuke: [84, 48], hidetsugu: [104, 112], hori: [98, 44] };
// 12/23 18時 UTC クラウド 小牧の持ち主（act bot --mobile 1304 の726秒・1813 の851秒★「味方の兵が遠景の大軍 #2・#3 の中（157,121／163,151）」）：
//   描かずの跡（prototype/tools/_komaki_far23.mjs）で #3＝描いた森の備・#2＝描いた池田の備。楽田から歩く足が遅く、段8 の間ずっと夜明けの持ち場
//   （TRAIL_DAWN×WD＝森 (176,115)・池田 (154,96)・秀次 (166,179)）へ歩き続け、七百秒の後に岩崎の道と続きの段（木立の鉄砲ほか）の本物の組の上に着いていた
//   →段8 に入ったら、描いた中入りの列は渡しの南の手前（下の TRAIL_S8×WD・岩崎の道から七十 m 余り北西）で止め、後ろに続く列にする。数・強さは同じ。?k1223s8=0 で前
const TRAIL_S8 = { mori: [104, 36], ikeda: [90, 24], motosuke: [78, 12], hidetsugu: [70, 24], hori: [60, 2] };
const K1223S8 = typeof location === 'undefined' || !/[?&]k1223s8=0(&|$)/.test(location.search);
const K1219DP = typeof location === 'undefined' || !/[?&]k1219dp=0(&|$)/.test(location.search);   // 夜明けに描いた徳川の備が待つ本物の徳川の組の上を歩かない
function crossesHeld(rt, x0, z0, x1, z1) {
  if (x0 == null || z0 == null) return false;
  const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz || 1;
  for (const g of rt.army?.groups || []) {
    const h = g.team === 1 && g._kmHeld && g._kmHome;
    if (!h || !g.count) continue;
    const t = Math.max(0, Math.min(1, ((h.x - x0) * dx + (h.z - z0) * dz) / L2));
    if (Math.hypot(x0 + dx * t - h.x, z0 + dz * t - h.z) < 20) return true;
  }
  return false;
}
function moveTrail(rt, T, id, x, z) { if (K1219TR && T[id]) moveSonae(rt, 'A', id, T[id][0] * WD, T[id][1] * WD); else moveSonae(rt, 'A', id, x, z); }
import { enemyGroup, allyGroup } from '../bhelp.js';
import { moveSonae } from './depth.js';
import { mkSpawn, mkRun, mkBusy, mkTick, mkSweep } from './monomi.js';   // 1/02 競4-2：逃げる物見の頭を追う
import { dobei, yagura, nobori, dorui } from '../props.js';

function after(rt, t, run) {
  const stage = rt.flags.stage;
  const dawnAt = rt.flags.dawnAt;
  rt.after(t, () => {
    // 討死後・暗転中や徳川の出陣後に、古い行軍の下知を出さない。
    if (!rt.over && rt.player?.u?.alive !== false && !rt.flags.ending && !rt.flags.transitioning && rt.flags.stage === stage && rt.flags.dawnAt === dawnAt) run();
  });
}
function say(rt, who, s, t, sec = 3) {
  after(rt, t, () => rt.say(who, s, sec));
}
export const FORD = { x: 132 * WD, z: 30 * WD };      // 五条川の渡し（⑥の行き先）
export const DAWN = { x: 146 * WD, z: 96 * WD };      // 渡った先の南東の道（⑦の行き先）

export function startNight(rt, K) {
  const F = rt.flags, W = rt.world;
  // 出陣の札と日付が夜へ替わる時に、夕方の光を八秒残さない。
  try { W.dayClock = null; W.setTime('night', true); } catch (e) { /* 空はそのまま */ }
  // 夜討ちで点けた篝火を残す。同じ場所に火と光を重ねない。
  if (!F.campFiresLit) {
    for (const [x, z] of F.campFires || []) W.addFire(x, z, { h: 1.3, size: 0.6, lightRadius: 10, smoke: false });
    F.campFiresLit = true;
  }
  // 陣の間の備は帰す（本物の兵の枠を夜の列に回す）
  for (const g of [...(F.campBi || []), F.council, F.moriOrders, F.moriPrep, F.porters, F.sortie, F.kmPorters]) if (g) for (const u of g.units) if (u.alive && !u.gone) rt.army.despawn(u);
  // 11/18 夜50-35（位置の記録 400〜500秒）：砦の加勢の足軽の残り二人が、砦の北の回り道（path）のまま本人の百 m 後ろを歩き続けた。
  //   四十 m より遠くに残った加勢は砦の持ち場へ戻ったとみなして帰す（近くで共に歩く者は残す）
  if (F.men) { const P0 = rt.player.u.pos; for (const u of [...F.men.units]) if (u.alive && !u.gone && !u.isPlayer && Math.hypot(u.pos.x - P0.x, u.pos.z - P0.z) > 40) rt.army.despawn(u); }
  // 森勢の列（本物の兵）：主人公と五条川の渡しへ。松明は持たない
  // 12/20 04時 UTC クラウド 小牧の持ち主（描かずの跡 _komaki_far4.mjs：段6 の頭、森長可の隊 二十五・池田恒興の隊 十八が森の陣幕でなく北へ九十 m の (152,-126) に立ち、
  //   そこから動かず、三十五秒後に三人・六人に減って、本人が一人で渡しへ歩いていた＝共通の「見える所に湧かせない」〔battle.js guardSpawn〕が、本人の目の前の陣幕に組む列を
  //   見えない所へ移していた）→この二つの列は陣幕の前で支度していた森勢（moriPrep・同じコマで帰す）が組み替わる物なので、その場で組む（noGuard）。一コマ二人ずつ（queue）。?k1220ng=0 で前
  const K1220NG = typeof location === 'undefined' || !/[?&]k1220ng=0(&|$)/.test(location.search);
  F.moriG = allyGroup(rt, { name: '森長可の隊', fullStrength: true, ...(K1220NG ? { noGuard: true, queue: 'rest' } : {}), anchor: { x: K.MORIJIN.x - 6, z: K.MORIJIN.z + 6 }, facing: 0, width: 6, formation: 'column', aggro: 8, seekRange: 12, speed: 2.8, order: 'move', noRout: true, dmgMult: 0.5 },
    K.fl([{ type: 'busho', n: 1, o: { name: '森長可', horse: true, invuln: true } }, { type: 'samurai', n: 5 }, { type: 'ashigaru', n: 12, o: { flagScale: 1 } }, { type: 'gun', n: 4 }], 'tsuru'));
  F.moriG.dest = { x: FORD.x - 4, z: FORD.z - 6 };
  F.moriG.onArrive = (q) => { q.order = 'hold'; };
  F.ikedaG = allyGroup(rt, { name: '池田恒興の隊', fullStrength: true, ...(K1220NG ? { noGuard: true, queue: 'rest' } : {}), anchor: { x: K.MORIJIN.x - 30, z: K.MORIJIN.z - 2 }, facing: 0, width: 6, formation: 'column', aggro: 8, seekRange: 12, speed: 2.6, order: 'move', noRout: true, dmgMult: 0.5 },
    K.fl([{ type: 'busho', n: 1, o: { name: '池田恒興', horse: true, invuln: true } }, { type: 'samurai', n: 4 }, { type: 'ashigaru', n: 10, o: { flagScale: 1 } }], 'ageha'));
  F.ikedaG.dest = { x: FORD.x - 16, z: FORD.z - 10 };
  F.ikedaG.onArrive = (q) => { q.order = 'hold'; };
  // 行軍中は武将の押し出しや遠い敵への追従で列を渡しから逸らさない。
  for (const g of [F.moriG, F.ikedaG]) {
    g.march = true; g.keepMoveOrder = true;
    g.onArrive = (q) => { q.order = 'hold'; q.march = false; q.keepMoveOrder = false; };
  }
  // 本物の列だけでなく、森・池田の備も陣を払う。遠景を元の陣に残さない。
  moveTrail(rt, TRAIL, 'mori', FORD.x - 4, FORD.z - 6);
  moveTrail(rt, TRAIL, 'ikeda', FORD.x - 16, FORD.z - 10);
  // 池田元助の二の備も父の列に続く。中入り後も楽田に置き去りにしない。
  moveTrail(rt, TRAIL, 'motosuke', FORD.x - 24, FORD.z - 18);
  // 秀次・堀の列（遠景）も東へ動く
  moveSonae(rt, 'A', 'hidetsugu', 110, -70);
  moveSonae(rt, 'A', 'hori', 60, -40);
  if (/[?&]k1756km=0(&|$)/.test(globalThis.location?.search || '')) rt.banner('四月六日　夜', '');   // 十数秒前の「四月六日　夕」と日付が重なるので出さない（K1756-101）
  say(rt, '森長可', '声を立てるな。馬の口を縛れ', 2, 2.8);
  say(rt, '使番', '孫七郎様の本隊、堀様の隊も続いて出られました', 24, 3);
  // 11/18 K306（一統記14巻 VOL.122）：中入りは前から徳川に漏れていた。家康は百姓の姿で列の歩き方を見たという
  say(rt, '足軽', '道端に菅笠の百姓が一人。夜更けに、じっと列を数えておった', 38, 3);
  say(rt, '森長可', '百姓など捨て置け。……いや、妙に目つきの鋭い奴じゃったな', 42, 3);
}
// 11/18 K358：本人が先へ駆けると森・池田の列が後ろに残り、渡しの斬り合いも夜明けの道も本人一人になった（874×402 の写真）。
//   本人が列の頭から十八 m より先へ出たら、列も駆け足で追う（行き先の下知はそのまま）
function keepUp(rt, K, canWait = true) {
  const F = rt.flags, P = rt.player.u.pos;
  if (rt.t - (F.colAt ?? -9) < 0.5) return;
  F.colAt = rt.t;
  for (const g of [F.moriG, F.ikedaG]) {
    if (!K.live(g)) continue;
    const c = g.center?.(); if (!c) continue;
    // 11/18 夜50-35（act bot の位置の記録・440秒）：列が本人より先に出て、渡しの手前四十七 m で待っていた＝本人は暗い野を一人で歩いた。
    //   先に出た時に駆け足で離れていたのは、前後を見ずに「十八 m 離れたら駆ける」だったため。行き先へ本人より十 m 以上近い（先にいる）列は、
    //   本人が十二 m の内へ来るまでその場で待ち、追いついたら行軍へ戻す
    const dd = g.dest || g._kuDest;
    const ahead = canWait && dd && Math.hypot(c.x - dd.x, c.z - dd.z) + 10 < Math.hypot(P.x - dd.x, P.z - dd.z) && Math.hypot(c.x - P.x, c.z - P.z) > 12;
    if (ahead && g.order === 'move') { g._kuDest = g.dest; g.order = 'hold'; g._kuWait = true; }
    else if (!ahead && g._kuWait) { g._kuWait = false; if (g.order === 'hold' && g._kuDest) { g.order = 'move'; g.dest = g._kuDest; } g._kuDest = null; }
    if (g._kuWait) continue;
    // 12/05 18時 UTC クラウド 小牧の持ち主（⑥写真 340秒 874×402：⑦夜明けの道で本人の前が誰もいない野・中入りの列は本人の後ろ）：
    //   列が本人より行き先から遠い（後ろにいる）間は、十八 m より近くても駆けて本人の脇を抜け、十二 m 先で待つ（上の待ち）＝本人の前に列が見える
    const behind = dd && Math.hypot(c.x - dd.x, c.z - dd.z) > Math.hypot(P.x - dd.x, P.z - dd.z) + 2;
    const far = Math.hypot(c.x - P.x, c.z - P.z) > 18 || behind;
    g.speed = far ? 4.6 : (g === F.moriG ? 2.8 : 2.6);
    for (const u of g.units) { if (u._run0 == null) u._run0 = u.run; u.run = far ? Math.max(u._run0 || 0, 4.6) : u._run0; }
  }
}
export function tickNight(rt, K, dt) {
  const F = rt.flags, P = rt.player.u.pos, el = rt.t - F.st0;
  keepUp(rt, K, !F.ambush);   // 渡しで撃たれた後は列を待たせず押し渡らせる
  // 道の半ばで徳川の物見と出会う（斥候戦）
  // 11/28 09時 クラウド 小牧の持ち主（K582）：act bot 547秒で⑥が98秒→物見の出る刻限を六十→四十秒・物見の離れを四十五→三十五秒に
  if (!F.scoutT && (Math.hypot(P.x - FORD.x, P.z - FORD.z) < 40 || el > 25)) {   // 11/28 10時 同：物見の出る刻限 四十→二十五秒
    F.scoutT = rt.t;
    // 11/18 08時 クラウド持ち主（描かずの通し）：物見が渡しの北 (122,44) に湧き、北西の野 (79,71) へ流れ、本人は列から七十五 m 離れて
    //   一人で追い、段6で本人の討ち取り0だった→本人の行く道の二十 m 先・小牧山の側（北西）に湧かせ、列の前で出会わせる。寄る範囲は二十 m。
    const fx = FORD.x - P.x, fz = FORD.z - P.z, fl = Math.hypot(fx, fz) || 1, ux = fx / fl, uz = fz / fl;
    const ahead = Math.min(20, fl * 0.6), sx = uz, sz = -ux, side = (sx * -1 + sz) >= 0 ? 8 : -8;
    let sAt = { x: P.x + ux * ahead + sx * side, z: P.z + uz * ahead + sz * side };
    // 12/24 17時半 UTC クラウド 小牧の持ち主（描かずの跡 _komaki_s6ford.mjs の三遊び：物見は共通の湧き隠し（guardSpawn）で小牧山の側の闇 (140,135) へずれ、
    //   徳川の陣の間を抜けて本人へ寄り、本人は物見を追って渡しの西四十 m (172,70) の『井伊の赤備えの後備え』（持ち場で待つ塊）の前へ出て、五十七秒斬り合い命 100→51 を二度
    //   〔act bot 1717 の一遊び目は段6 が二百七十五秒〕＝密かに抜ける夜に徳川の陣の前で戦っていた）→物見は渡しの向こうの夜明けの道（SROAD の次の点）の闇から渡しへ来させる。
    //   本人から四十五 m より近い時は前のまま。数・強さ・寄る範囲は同じ。?k1224sr=0 で前
    const far = { x: FORD.x + 8, z: FORD.z + 44 };
    const viaRoad = K1224SR && Math.hypot(far.x - P.x, far.z - P.z) >= 45;
    if (viaRoad) sAt = far;
    F.tScout = enemyGroup(rt, { faction: 'tokugawa', name: '徳川の物見', anchor: sAt, facing: Math.atan2(P.x - sAt.x, P.z - sAt.z), width: 5, formation: 'line', morale: 92, dmgMult: 0.35,
      order: 'attack', seekRange: 20, aggro: 18, speed: 3.6, ...(viaRoad ? { noGuard: true, ...(K1224SX ? { fixed: true } : {}) } : {}) }, K.dressT([{ type: 'samurai', n: 3, o: { horse: true } }, { type: 'ashigaru', n: 6 }, { type: 'gun', n: 3 }]));
    K.pushWave(F.tScout);
    mkSpawn(rt, K, sAt);
    // 11/19 06:10 クラウド 小牧の持ち主：act bot 段6 で本人の討ち取り0〜3（物見八人の大半を森・池田の列が先に討つ）→物見を八→十二人（徳川の物見の一手：騎馬三・徒六・鉄砲三）。
    //   描かずの通し（三秒ごと）：物見は本人に着いて三秒・三人討たれたところで士気（七十）が崩れて逃げた→士気を九十二に（討ち漏らしは段の決まりどおり一人だけ走る）。伏せ鉄砲も七十→八十五
    //   物見の間、森・池田の列は道を固め、寄って来た者だけを討つ（寄る範囲を十二→七 m。本人の組が前で斬り合う）
    for (const g of [F.moriG, F.ikedaG]) if (K.live(g)) { g._sr0 = g.seekRange; g.seekRange = 7; }
    // 目の前に湧かせない共通の決まり（guardSpawn）で出る所は闇の奥へずれる。そこから列の先の本人へ駆けて来させる（北西の野へ流さない）
    F.tScout.focus = rt.player.u; F.tScout.seekRange = 60;
    rt.say('森長可', '物見じゃ……！　一人も帰すな！', 2.6);
  }
  if (F.scoutT && F.scoutK0 == null) F.scoutK0 = rt.stats?.kills || 0;
  if (F.scoutT && !F.scoutDone && (K.resistingN(F.tScout) <= 1 || (rt.t - F.scoutT > 28 && (!K1225SK || (rt.stats?.kills || 0) - F.scoutK0 >= 2 || rt.t - F.scoutT > 120)))) {
    F.scoutDone = rt.t;
    for (const g of [F.moriG, F.ikedaG]) if (g && g._sr0 != null) { g.seekRange = g._sr0; g._sr0 = null; }
    // 討ち漏らした一人が小牧山へ走る
    const last = F.tScout.units.find((u) => u.alive && !u.gone && !u.woundOut);
    if (last) { F.tScout.order = 'retreat'; F.tScout.dest = { x: K.HONJIN.x, z: 140 }; F.tScout.speed = 5; F.tScout.aggro = 0; F.tScout.seekRange = 0; }
    const slain = F.tScout.units.every((u) => !u.alive && u.hp <= 0);
    if (!mkRun(rt)) {
    rt.say('足軽', last ? '物見が逃げた……小牧山の方へ！' : slain ? '徳川の物見を討ち取ったぞ！' : '徳川の物見は、もう向かって来ぬ！', 2.6);
    say(rt, '森長可', '構わぬ。夜が明ける前に川を越えるぞ', 3, 2.8);
    }
  }
  // 12/24 05時 UTC クラウド 小牧の持ち主（act bot --mobile 0505 の460秒 倒れ：段6 で小牧山へ逃げる物見を追い、渡しから西へ五十 m の (168,78) で
  //   持ち場で待つ『井伊の赤備えの後備え』の鉄砲の十〜二十 m 内に入り、四十秒撃たれ続けた）→逃げる物見は本人から二十八 m 離れたら闇へ消す
  //   （討ち漏らしは知らせのとおり・本人を徳川の陣へ引き出さない）。?k1224sf=0 で前
  if (K1224SF && F.scoutDone && F.tScout?.order === 'retreat') for (const u of F.tScout.units) {
    if (u.alive && !u.gone && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) > 28) { try { rt.army.despawn(u); } catch (e) { /* 消せなければそのまま */ } }
  }
  // 渡しの手前の藪に伏せた物見の鉄砲（二度目の接触。渡る列を撃つ）
  // 11/28 09時 同：物見を払った所から渡しまでが遠く、伏兵の出る二十 m まで歩く間に段が延びた→三十 m で伏兵を出す
  mkTick(rt, dt); mkSweep(rt);
  if (F.scoutDone && !mkBusy(F) && !F.ambush && Math.hypot(P.x - FORD.x, P.z - FORD.z) < 30) {
    F.ambush = rt.t;
    F.tAmb = enemyGroup(rt, { faction: 'tokugawa', name: '徳川の伏せ鉄砲', anchor: { x: FORD.x + 12, z: FORD.z + 16 }, facing: Math.PI, width: 5, formation: 'line', morale: 85, dmgMult: 0.3,
      // 11/18 08時 クラウド持ち主（描かずの通し）：共通の湧き隠し（guardSpawn）が伏兵を東の見えない壁の外へずらし、去らせて伏兵0人になった→藪に伏せたまま出す
      order: 'attack', seekRange: 30, aggro: 20, speed: 3.6, noGuard: true, ambush: true }, K.dressT([{ type: 'gun', n: 4 }, { type: 'ashigaru', n: 3 }]));
    K.pushWave(F.tAmb);
    F.ambushN = K.resistingN(F.tAmb);
    // 渡しの北で止まった列を、実際に撃ってきた川向こうへ押し渡らせる。
    // 主人公だけが伏兵を追い、森・池田の兵が岸で待ち続ける形にしない。
    for (const g of [F.moriG, F.ikedaG]) if (K.live(g)) {
      g.order = 'move'; g.seekRange = 24; g.march = true; g.keepMoveOrder = true; g.commanderPush = null;
      for (const u of g.units) { u.target = null; u.watch = null; u.moveTo = null; }
      g.dest = { x: FORD.x + (g === F.ikedaG ? -4 : 8), z: FORD.z + 12 };
      g.onArrive = (q) => { q.order = 'attack'; q.march = false; q.keepMoveOrder = false; };
    }
    rt.army.play('volley', { x: FORD.x + 12, z: FORD.z + 16 }, 0.9);
    // 11/18 cloud-31：音だけの一斉射だった。渡しの五十歩内の徳川方の鉄砲が、渡る森・池田の列へ本当に撃つ（暗い藪に筒先の火と硝煙）。本人は狙わない
    { const A = rt.army, foes = [F.moriG, F.ikedaG].filter((g) => K.live(g));
      for (const g of A.groups) if (g.team === 1 && g.count && !g.routed) { const c = g.center(); if (Math.hypot(c.x - FORD.x - 12, c.z - FORD.z - 16) < 50) A.scriptSalvo?.(g, foes, 5); } }
    rt.say('森長可', '川向こうの藪から撃って来た！　押し渡って突け！', 2.8);
    say(rt, '池田恒興', '池田の列は上の浅瀬を渡る。森殿、下を頼む', 30, 3);
    // 後続はまだ北岸にいる。渡河済みとは知らせず、渡しへ続く備も実際に進める。
    moveTrail(rt, TRAIL, 'hidetsugu', FORD.x - 14, FORD.z - 14);
    moveTrail(rt, TRAIL, 'hori', FORD.x - 28, FORD.z - 22);
    say(rt, '使番', '孫七郎様の本隊、堀様の隊も渡しへ続いておりまする', 44, 3);
    say(rt, '森長可', '列を詰めよ。夜が明けるまでに一里は進むぞ', 56, 3);
  }
  if (F.ambush && Math.hypot(P.x - FORD.x, P.z - FORD.z) < 36) F.fordPress = (F.fordPress || 0) + dt;
  // 伏兵七人の最後の一、二人が藪や川岸に残っても、列を止め続けない。
  // 四分の一以上を崩せば二分で退く。藪の銃兵を討ち減らせなくても、渡しで四十五秒
  // 踏みとどまった後の二分半で物見は離脱する。渡しへ来ずに時を過ごすだけでは進まない。
  // 12/12 10時 UTC クラウド 小牧の持ち主（act bot 0945 の375秒「渡しの印に着いても六秒なにも起きない」・段6→7 が382秒）：退いた判定（数え）は
  //   傷で退いた兵が戻ると数えが増えて外れ、退かせた後も渡しで段が進まなかった→一度退かせたら（F.ambOffT）退いたままと見る。?k1212amb=0 で前
  const ambushOff = F.ambush && ((K1212AMB && F.ambOffT) || K.resistingN(F.tAmb) <= 1 ||
    (rt.t - F.ambush > 40 && F.fordPress >= 15 && K.resistingN(F.tAmb) <= F.ambushN * 0.75) ||
    (rt.t - F.ambush > 55 && F.fordPress >= 18));
  // 11/28 09時 同（act bot 549秒で⑥が121秒）：伏兵の離れを六十/八十→四十/五十五秒（踏みとどまる秒は十五/十八）
  // 11/18 クラウド持ち主：⑥が百四十秒・一戦が615秒で七分を越えた→物見の離れを六十→四十五秒・伏兵の離れを百二十/百五十→九十/百十五秒に
  // 11/28 08:30 UTC クラウド 小牧の持ち主（K582 一戦4〜7分）：act bot で⑥が113秒・一戦575秒→伏兵の離れを九十/百十五→六十/八十秒（渡しで踏みとどまる秒は二十/二十五）
  if (ambushOff && K.live(F.tAmb) && F.tAmb.order !== 'retreat' && F.tAmb.order !== 'flee') {
    F.tAmb.order = 'retreat'; F.tAmb.dest = { x: K.HONJIN.x, z: 140 };
    F.tAmb.aggro = 0; F.tAmb.seekRange = 0;
  }
  // 伏兵を退けて渡しに着いたら進む。段の開始からの時刻だけで足止めしない。
  // 11/28 09時 クラウド 小牧の持ち主（K582・act bot 602秒で⑥が176秒）：伏兵が退いた後、本人が逃げる伏兵を追って渡しの二十 m の外で斬り合い続けると段が延びた。
  //   退かせて四十秒を過ぎたら、渡しの六十 m 内で次の段へ（段2 の木戸と同じ手）
  const fordD = Math.hypot(P.x - FORD.x, P.z - FORD.z);
  // 12/13 クラウド 小牧の持ち主（act bot 0037 の473秒★★「渡しの印に着いても六秒なにも起きない」：伏兵が藪に残ったまま寄らず、退くまで段が進まなかった）：
  //   本人が渡しの二十 m 内に着いた時、伏兵がまだ退いていなければ藪から本人へ斬りかからせる（数・強さは同じ）。?k1213ac=0 で前
  if (F.ambush && !ambushOff && !F.ambCharge && fordD < 20 && K.live(F.tAmb) && F.tAmb.order !== 'retreat' && F.tAmb.order !== 'flee' && !(typeof location !== 'undefined' && /[?&]k1213ac=0\b/.test(location.search))) {
    F.ambCharge = true; const g = F.tAmb; g.order = 'attack'; g.focus = rt.player.u; g.seekRange = 45; g.aggro = 30; g.stay = false; g.campGuard = false;
    rt.say('森長可', '藪の伏兵が斬りかかって来るぞ！　渡しを渡らせるな、突き崩せ！', 2.8);
  }
  if (ambushOff && !F.ambOffT) F.ambOffT = rt.t;
  if (F.ambush && rt.t - F.ambush > 25 && ambushOff && (fordD < 20 || (rt.t - F.ambOffT > 15 && fordD < 60))) {
    rt.award((t) => t.side.push('夜の道で徳川の物見を払い、五条川の渡しに着いた'), '五条川の渡しに着いた');
    K.next();
  }
}

export function startDawn(rt, K) {
  const F = rt.flags, W = rt.world;
  // 四月六日の夜から九日の朝へは暗転で日が飛ぶ。夜の照明を次の朝へ持ち越さない。
  try { W.dayClock = null; W.setTime('morning', true); } catch (e) { /* 空はそのまま */ }
  // 11/19 持ち主（430秒の写真：「夜明けの道」が真昼の白い空と強い日差しだった）：段の頭は東の低い朱の日と薄暗い野（夜が白む）にし、
  //   二十秒から四十秒かけて朝の光へ移ろわせる（池田「夜が白む」・日が昇る、の台詞と合わせる）。色の入れ物は段の頭に一度だけ作る
  try {
    const L = W.lookOf('morning');
    L.sky.lerp(new THREE.Color(0x9a8a90), 0.55); L.fog.lerp(new THREE.Color(0x8a7e86), 0.5);
    L.sun.set(0xffa868); L.sunI *= 0.55; L.hemiI *= 0.62; L.hemiSky.lerp(new THREE.Color(0x7e88a6), 0.5);
    L.sunDir.set(110, 9, 30).normalize(); L.top.lerp(new THREE.Color(0x3a4a6c), 0.6); L.glow.set(0xff8a50); L.glowK = Math.max(L.glowK || 0, 0.9); L.vis = Math.min(L.vis, 360);
    W.applyLook(L); W.updateEnv();
    rt.after(20, () => { if (W.timeKey === 'morning' && !W.fade) W.fade = { from: W.currentLook(), to: W.lookOf('morning'), fromNight: 0, fromDusk: 0, t: 0, dur: 40, env: 0 }; });
  } catch (e) { /* 朝の光のまま */ }
  for (const g of [F.moriG, F.ikedaG]) if (K.live(g)) {
    // 渡しでの交戦を終え、南東の道へ列を進める。古い狙いと武将の押し出しを引き継がない。
    g.order = 'move'; g.march = true; g.keepMoveOrder = true; g.commanderPush = null;
    g.dest = { x: DAWN.x - 6 - (g === F.ikedaG ? 14 : 0), z: DAWN.z - 8 }; g.speed = 2.8;
    for (const u of g.units) { u.target = null; u.watch = null; u.moveTo = null; }
    g.onArrive = (q) => { q.order = 'hold'; q.march = false; q.keepMoveOrder = false; q.stay = true; };
  }
  moveTrail(rt, TRAIL_DAWN, 'mori', DAWN.x - 6, DAWN.z - 8);
  moveTrail(rt, TRAIL_DAWN, 'ikeda', DAWN.x - 20, DAWN.z - 8);
  moveTrail(rt, TRAIL_DAWN, 'motosuke', DAWN.x - 28, DAWN.z - 16);
  moveTrail(rt, TRAIL_DAWN, 'hidetsugu', DAWN.x - 14, DAWN.z + 12);
  moveTrail(rt, TRAIL_DAWN, 'hori', FORD.x - 20, FORD.z + 10);
  say(rt, '池田恒興', '夜が白む。このまま岩崎城を抜いて岡崎へ', 3, 3);
  // 11/28 17時 クラウド小牧（K564）：段7 に入る一コマが 126〜167ms（描かずの通し・iPhone の見なし）。三割が岩崎城の塀・土塁・井楼を
  //   空と光の入れ替えと同じコマで一度に作る所だった→城は南の遠く（百 m 余り先）なので、入れ替えの次の秒から三つのコマに分けて建てる
  rt.after(0.8, () => iwasaki(rt, 0));
  rt.after(1.4, () => iwasaki(rt, 1));
  rt.after(2.0, () => iwasaki(rt, 2));
}
// 11/18 クラウド持ち主：⑦の台詞「岩崎城はもう目の前じゃ」の城が野に無かった。道の南の先（壁の外）に、
//   丹羽氏次の岩崎城（尾張の丘の上の土の城）を遠景で置く。板塀の曲輪・井楼・徳川方の幟・朝餉の煙。
//   出所：日進市の岩崎城跡（土塁・空堀の残る中世の平山城。天正十二年四月九日早朝、池田恒興の手に攻められ落ちた）。形は略復元。
export const IWASAKI = { x: 156 * WD, z: 168 * WD };
function iwasaki(rt, part) {
  const F = rt.flags, W = rt.world;
  F.iwasakiBuilt = F.iwasakiBuilt || [];
  if (F.iwasakiBuilt[part] || !W || rt.over) return;
  F.iwasakiBuilt[part] = true;
  const { x, z } = IWASAKI, hw = 13, hd = 9;
  const c = [[x - hw, z - hd], [x + hw, z - hd], [x + hw, z + hd], [x - hw, z + hd]];
  if (part === 2) {
    rt.scene.add(yagura(W, x + hw - 4, z - hd + 4, { team: 1, boarded: true, height: 8, name: '岩崎城の井楼' }));
    for (const [nx, nz] of [[x - hw + 2, z - hd - 1], [x - 4, z - hd - 1], [x + 4, z - hd - 1], [x + hw - 2, z - hd - 1], [x - hw + 2, z + 1]]) rt.scene.add(nobori(W, nx, nz, 'tokugawa', 7));
    if (W.addSmokeColumn) W.addSmokeColumn(x - 5, W.heightAt(x - 5, z + 3) + 2, z + 3, { size: 1.2 });
    return;
  }
  for (let i = part * 2; i < part * 2 + 2; i++) {
    const [ax, az] = c[i], [bx, bz] = c[(i + 1) % 4];
    if (i === 0) {   // 北（道の側）は大手の口を空ける
      rt.scene.add(dobei(W, [ax, az, x - 2.5, az], { ita: true }), dobei(W, [x + 2.5, az, bx, bz], { ita: true }));
    } else rt.scene.add(dobei(W, [ax, az, bx, bz], { ita: true }));
    // 11/18 クラウド持ち主（455秒の写真：平らな野に板の箱が置かれただけで城に見えない）：塀の外に土塁を盛る（岩崎城跡の土塁・空堀の丘の城）
    const nn = [[0, -1], [1, 0], [0, 1], [-1, 0]][i];
    rt.scene.add(dorui(W, [ax, az, bx, bz], nn[0], nn[1], { h: 1.6, w: 4.5, surfaceOnly: false }));
  }
}
export function tickDawn(rt, K) {
  const F = rt.flags, P = rt.player.u.pos, el = rt.t - F.st0;
  if (!F.dawnAt) keepUp(rt, K);
  // 渡った先の道で、別の戦線の知らせが続く（同じ時に別の所でも軍勢が動く）
  if (!F.dawnRep && !F.dawnAt && el > 6) {
    F.dawnRep = true;
    say(rt, '使番', '孫七郎様の本隊、白山林にて兵を休めておられまする', 6, 3.2);
    say(rt, '使番', '堀様の隊は檜ヶ根の辺り。後ろを固めておられます', 20, 3.2);
    say(rt, '足軽', '三河はまだ遠いのう……', 34, 2.6);
    say(rt, '使番', '楽田の筑前様、小牧山の動きに目を光らせておられまする', 48, 3.2);
    say(rt, '森長可', '岩崎城の丹羽氏重は小勢。ひと揉みで抜くぞ', 62, 3);
    say(rt, '池田恒興', '日が昇る。旗を巻け。三河の者に見られるな', 78, 3);
  }
  // 南東の道への到着で知らせを受ける。到着後に九十秒の時刻条件で待たせない。
  if (!F.dawnAt && Math.hypot(P.x - DAWN.x, P.z - DAWN.z) < 14) {
    F.dawnAt = rt.t;
    // 11/18 09時 クラウド持ち主（435秒の 874×402 の写真・位置の記録）：着いた時、森・池田の列は本人の十八〜二十六 m 後ろで止まり（行き先の手前で着いたとみなす）、
    //   締めの二十一秒は本人が夜明けの野に一人で立つ絵だった→着いたら列を本人の脇を抜けて南の岩崎城の方へ進ませる（壁 z=120 の内）
    for (const g of [F.moriG, F.ikedaG]) if (K.live(g)) {
      g.order = 'move'; g.march = true; g.keepMoveOrder = true; g.stay = false; g.commanderPush = null; g.speed = 3.2;
      g.dest = { x: DAWN.x - 6 - (g === F.ikedaG ? 12 : 0), z: DAWN.z + 18 };
      for (const u of g.units) { u.target = null; u.watch = null; u.moveTo = null; }
      g.onArrive = (q) => { q.order = 'hold'; q.march = false; q.keepMoveOrder = false; q.stay = true; };
    }
    rt.army.play('horagai', { x: -80 * WD, z: 110 * WD }, 0.8);
    rt.say('使番', '徳川勢、小牧山より動きました！　小幡城へ向かう由！', 3.4);
    // 小牧山の陣が動き出す（南東へ。軽い作り）
    // 軽い備の初めの位置は army.cx にある。群の position だけでは二組とも同じ地点へ集まる。
    for (const A of F.farToku || []) {
      if (!A?.army || !A.moveTo) continue;
      const at = A.army.off.clone();
      at.x += A.army.cx; at.z += A.army.cz;
      A.localToWorld(at);
      A.moveTo(at.x + 70, 118, 50);
    }
    for (const s of F.depth?.B?.sonae || []) {
      // 本多忠勝は小牧の留守を守る。追撃の知らせで留守居の備まで出さない。
      // 12/19 18時 クラウド 小牧の持ち主（act bot 1739 の段8★「敵の兵 12人・10人が遠景の大軍 #15（中心 109,140）の中」）：段5 から井伊の赤備えの後備えなどの本物の組を
      //   持ち場で待たせる（holdKomakiyama）ので、描いた井伊の備が東へ出るとその持ち場に重なる→井伊の備も本多と同じく持ち場に残す（動くのは次の戦の長久手）
      //   ↓井伊の備は上の名指しで残し、ほかの備も同じ重なりを道で見て残す（下の crossesHeld）
      // 12/19 19時 UTC クラウド 小牧の持ち主（act bot --mobile 1739 の段8★「敵の兵 12人・10人が遠景の大軍 #15（109,140）の中」）：
      //   描かずの跡（_km_p15・772秒）＝#15 は井伊の描いた備（64,179）が (134,118) へ歩く途中で、段5 から持ち場で待つ本物の「徳川の備 5」（115,136）の上を通っていた
      //   →歩く道（真っ直ぐ）が持ち場で待つ本物の徳川の組の持ち場の二十 m 内を通る描いた備は出さず、小牧山の陣に残す（数・強さは同じ）。?k1219dp=0 で前
      if (s.bound || s.id === 'honda' || s.id === 'ii') continue;
      if (K1219DP && crossesHeld(rt, s.x, s.z, s.x + 70, 118)) continue;
      moveSonae(rt, 'B', s.id, s.x + 70, 118);
    }
    // 11/28 09時 クラウド 小牧の持ち主（K582・act bot 389秒：着いた後に六秒なにも起きない）：着いた後の触れを三秒おきに詰め、十三秒で⑧へ
    say(rt, '森長可', '気取られたか。……かまわぬ、前へ進め', 3.4, 3);
    say(rt, '三好信吉', '後ろは堀が守る。岡崎を目指せ', 6.6, 3);
    say(rt, '池田恒興', '追うて来るなら来い。岩崎城はもう目の前じゃ', 9.8, 3);
    after(rt, 11, () => rt.banner('徳川軍、追撃開始', ''));

  }
  // 到着後の途中の保存からも、残りの時刻で締めへ進む。
  // K652②（11/25 Sanae）：締めの前に⑧ 岩崎城の段へ（前は着いて二十一秒で勝ち）
  // 11/28 K564 クラウド小牧（act bot 452秒：着いた後の触れ〈十五秒の旗〉から段送りまでの六秒が空いた）→十七秒で⑧へ
  if (F.dawnAt && rt.t - F.dawnAt >= 13) K.next();
}
// ⑧（K652② 11/25 Sanae・kaito「全部の戦を10分ぐらいに」）：天正十二年四月九日の夜明け、岩崎城の丹羽氏重（十六歳）が、城の前を通る池田恒興の列へ鉄砲を撃ちかけ、
//   池田勢が城を攻め落とした（氏重は討死）。ここでは、城から打って出た丹羽の手を道の上で迎え撃つ（城そのものは壁の外の遠景のまま）。
export const IWA_ROAD = { x: 142 * WD, z: 108 * WD };
export function startIwasaki(rt, K) {
  const F = rt.flags;
  F.iwaAt = rt.t; F.iwaDone = null;
  if (K1223S8 && K1219TR) for (const id of Object.keys(TRAIL_S8)) moveSonae(rt, 'A', id, TRAIL_S8[id][0] * WD, TRAIL_S8[id][1] * WD);
  F.iwaGuns = enemyGroup(rt, { faction: 'tokugawa', name: '岩崎城の鉄砲', anchor: { x: 152 * WD, z: 117 * WD }, facing: Math.PI, width: 6, formation: 'line', morale: 88, dmgMult: 0.25,
    order: 'attack', seekRange: 26, aggro: 22, speed: 3.4 }, K.dressT([{ type: 'gun', n: 4 }, { type: 'ashigaru', n: 5 }]));
  K.pushWave(F.iwaGuns);
  rt.army.play('volley', { x: 152 * WD, z: 117 * WD }, 1.2);
  rt.say('物見', '岩崎城から鉄砲じゃ！　列を撃って来る！', 3);
  say(rt, '池田恒興', '小城が嘗めた真似を。者ども、払え！', 3.5, 3);
  for (const g of [F.moriG, F.ikedaG]) if (K.live(g)) {
    g.order = 'attack'; g.march = false; g.keepMoveOrder = false; g.stay = false; g.aggro = 16; g.seekRange = 24;
  }
  // 11/28 K564 クラウド小牧（act bot：⑧の行き先に着いても六秒なにも起きない 431秒）：城から打って出る手は、二十四秒か、本人が道の行き先に着いた時の早い方
  // 11/28 09時 クラウド 小牧の持ち主（K582 一戦4〜7分）：act bot 547秒で⑧が85秒→打って出る刻限を二十四→十六秒・押し返しの最短を四十→三十秒・保険を百九十→百二十秒・勝ちまでの間を十三→十秒に
  after(rt, 16, () => iwaSallyOut(rt, K));
}
function iwaSallyOut(rt, K) {
  const F = rt.flags;
  if (F.iwaSally || F.ending || rt.over) return;
  {
    // 12/05 クラウド 小牧の持ち主（描かずの通し）：K712 の「新手は百二十 m 先から」で南の見えない壁の外へ立ち、氏重と侍三人が壁の掃除（b_t03_komaki.js）で消えていた。
    //   城の門から打って出る筋なので、門の前（k712here）に立てる
    F.iwaSally = enemyGroup(rt, { faction: 'tokugawa', name: '丹羽氏重の手', anchor: { x: 146 * WD, z: 112 * WD }, k712here: true, facing: Math.PI, width: 7, formation: 'line', morale: 92, dmgMult: 0.32,
      order: 'attack', seekRange: 30, aggro: 24, speed: 3.6,
      // 12/12 16時 UTC クラウド 小牧の持ち主（重さ）：十三人を一コマで組み army.spawn 30ms・一コマ 49ms（427.6秒）→氏重はその場で、残りは一コマ二人ずつ（bhelp の queue 'rest'）。?k1212kq=0 で前
      ...(K1212KQ ? { queue: 'rest' } : {}) },
    // 12/05 クラウド 小牧の持ち主（act bot 618・601秒：名のある将 本人0・使番は「丹羽氏重、自ら打って出て来ます」と言うのに、手の中に氏重が居なかった）
    //   →十六歳の城主 丹羽氏重を徒の将として手の頭に立てる（馬は無し・城の前の道で迎え撃つ相手）
    K.dressT([{ type: 'busho', n: 1, o: { name: '丹羽氏重', horse: false } }, { type: 'samurai', n: 3 }, { type: 'ashigaru', n: 9 }]));
    K.pushWave(F.iwaSally);
    rt.army.play('eshout', { x: 146 * WD, z: 116 * WD }, 1.4);
    rt.say('使番', '城の門が開いた！　丹羽氏重、自ら打って出て来ます！', 3.4);
    say(rt, '森長可', '十六の若武者というぞ。侮るな', 6, 3);
  }
}
export function tickIwasaki(rt, K, dt) {
  const F = rt.flags, el = rt.t - F.iwaAt, P = rt.player.u.pos;
  const atRoad = Math.hypot(P.x - IWA_ROAD.x, P.z - IWA_ROAD.z) < 30;
  if (atRoad && F.iwaSally) F.iwaPress = (F.iwaPress || 0) + dt;
  // 道で戦い始めた後、氏重に押されて少し離れても戦いを続けられる。
  const nearRoad = Math.hypot(P.x - IWA_ROAD.x, P.z - IWA_ROAD.z) < 60 && (F.iwaPress || 0) >= 15;
  // 氏重が道の上で倒れた時の一言（一度だけ）
  if (F.iwaSally && !F.iwaUjiDown) {
    const uj = F.iwaSally.units.find((u) => u.name === '丹羽氏重');
    if (uj && !uj.alive) {
      F.iwaUjiDown = true;
      rt.army.play('eshout', { x: uj.pos.x, z: uj.pos.z }, 1.2);
      rt.say('池田恒興', '丹羽氏重、討ち取ったり！　十六の若武者、見事な最期よ', 3.2);
    }
  }
  // 途中から再開して予約が消えていても、十六秒で城の手が出る。
  if (!F.iwaSally && (el >= 16 || (el > 3 && Math.hypot(P.x - IWA_ROAD.x, P.z - IWA_ROAD.z) < 9))) iwaSallyOut(rt, K);
  // 道で戦い続けても遠くへ流れた敵が残る時は、城の道へ戻して交戦させる。
  if (F.iwaDone == null && atRoad && el > 60 && F.iwaPress >= 30 && rt.t >= (F.iwaRecallAt || 0)) {
    // 離れた兵への下知は半秒ごとに確かめ、毎コマ隊の中心を作り直さない。
    F.iwaRecallAt = rt.t + 0.5;
    for (let i = 0; i < 2; i++) {
      const g = i === 0 ? F.iwaGuns : F.iwaSally;
      if (!K.resistingN(g)) continue;
      const c = g.center();
      if (Math.hypot(c.x - IWA_ROAD.x, c.z - IWA_ROAD.z) > 36) {
        g.stay = false; g.order = 'attack'; g.anchor = IWA_ROAD; g.focus = rt.player.u; g.seekRange = 60;
      }
    }
  }
  //   11/28 09時 同（act bot 549秒で⑧が107秒）：七十秒を過ぎて城の手の残りが五人までなら押し返した事にする・保険は九十秒
  // 12/05 クラウド 小牧の持ち主：氏重が立っている間は、手の残りが少なくても七十五秒までは押し返した事にしない（氏重は本人へ斬り掛かる）
  const uj = F.iwaSally && F.iwaSally.units.find((u) => u.name === '丹羽氏重');
  const ujUp = !!(uj && uj.alive && !uj.gone && !uj.fleeing && !uj.woundOut);
  // 12/05 17時 UTC クラウド 小牧の持ち主（act bot 693・770秒「名のある将 本人0/味方0/他0」・感想「もっと強い奴と斬り合いたい」）：
  //   手の残りが六人以上のまま七十五秒を過ぎ、氏重は名乗らずに手ごと退いていた（使番は「討死の由」と告げるのに）→四十五秒を過ぎれば手の残りに関わらず名乗って本人へ寄る・退くのは百十秒から
  if (ujUp && F.iwaDone == null && !F.iwaUjiCharge && (K.resistingN(F.iwaSally) <= 5 || el > 45)) {
    F.iwaUjiCharge = true; F.iwaSally.focus = rt.player.u; F.iwaSally.seekRange = 60;
    //   名乗った後は組ごと崩れて背を向けない（act bot 二本目：本人と斬り合って命 456→176 で手が崩れ、氏重も逃げ去った。城兵はほぼ討死＝長久手合戦記）
    F.iwaSally.noRout = true; F.iwaSally.stay = false; F.iwaSally.order = 'attack';
    rt.say('丹羽氏重', '丹羽氏重これにあり！　池田の首、もろうたぞ', 3);
  }
  //   名乗った氏重は本人へ寄る（act bot 一本目：本人が道から四十五 m に立ち、氏重は四十五〜五十 m で止まったままだった）
  if (ujUp && F.iwaUjiCharge && F.iwaDone == null && rt.t >= (F.iwaUjiSeekAt || 0)) {
    F.iwaUjiSeekAt = rt.t + 1;
    const g = F.iwaSally; g.anchor.x = P.x; g.anchor.z = P.z; g.stay = false; g.order = 'attack'; g.focus = rt.player.u;
    if (Math.hypot(P.x - uj.pos.x, P.z - uj.pos.z) > 5) {
      const dest = F.iwaUjiDest || (F.iwaUjiDest = { x: P.x, z: P.z });
      dest.x = P.x; dest.z = P.z; uj.moveTo = dest;
    }
  }
  if (F.iwaDone == null && (atRoad || nearRoad) && F.iwaSally && (!ujUp || el > 110) && ((el > 30 && K.resistingN(F.iwaGuns) <= 1 && K.resistingN(F.iwaSally) <= 2) ||
      (el > 40 && K.resistingN(F.iwaGuns) + K.resistingN(F.iwaSally) <= 5)) ||
      F.iwaDone == null && (atRoad || nearRoad) && F.iwaSally && (
      (el > 120 && F.iwaPress >= 45 && K.resistingN(F.iwaGuns) + K.resistingN(F.iwaSally) <= 15) ||
      // 城の道で長く踏みとどまった後は、離れて動けない残兵を探させない。
      (el > 180 && F.iwaPress >= 90))) {
    F.iwaDone = rt.t;
    // 道を守って敵を削った後、離れた残兵を探し続けさせない。
    for (const g of [F.iwaGuns, F.iwaSally]) if (g && K.resistingN(g)) {
      g.order = 'retreat'; g.dest = { x: 156 * WD, z: 140 * WD }; g.aggro = 0; g.seekRange = 0;
      g.focus = null; g.noRout = false;
      for (const u of g.units) { u.target = null; u.moveTo = null; }
    }
    rt.army.play('toki', { x: 150 * WD, z: 116 * WD }, 1);
    rt.say('池田恒興', '押し返した。このまま城へ攻め入れ。岩崎を抜いて三河へ', 3.4);
    say(rt, '使番', uj && !uj.alive ? '岩崎城に池田の旗！　丹羽氏重、討死の由！' : '岩崎城に池田の旗！　城の手は退きました！', 4.5, 3.4);
    say(rt, '森長可', '……陽が昇ったか。三河はまだ遠い', 9, 3);
  }
  if (F.iwaDone != null && rt.t - F.iwaDone >= 10) K.win();
}

