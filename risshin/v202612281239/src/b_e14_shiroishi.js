// 伊達家編「白石城の戦い」（慶長五年七月〔1600〕・陸奥国 白石城）。軽い型（light_battle.js）。紙は docs/house_date.md ⑥・docs/fujin/e14_shiroishi.md（K647・11/25 Sanae）
//   出所：『貞山公治家記録』（B）・白石市の解説（C）。関ヶ原の裏で、政宗は上杉方の白石城を攻め、片倉景綱の手で落とした。数は推（伊達の一部と城方約2千は clans_75_1121.md の目安・要確認）
//   仕組み「馬印の勢い」（date_uma.js）：山城の登りで勢いが乗る（上限七割・追い風）。城の門で馬印が詰まり、石垣の上の鉄砲が痛い。字・札・釦は足さない
import { lightBattle, uS, uA, uB, uG, busho } from './light_battle.js';
import { umaTick as umaT } from './date_uma.js';
import { withCastle } from './light_castle.js';
import { palisade, kabukimon, village, nobori } from './props.js';
import { wideOf, wideCfg } from './field_wide.js';
import { deepDef } from './house_deep_rt.js';
import { surrenderUnit } from './army_morale.js';
import { inViewSpot } from './spawn_sight.js';   // 12/25 クラウドし：本丸で外すのは画面に映っていない兵だけ（12/25 一番の禁止）
const E14HONMIRU_OFF = typeof location !== 'undefined' && /[?&]e14honmiru=0\b/.test(location.search);
import { enemyGroup } from './bhelp.js';
import { dress } from './b_k_help.js';   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）

const WD = wideOf('e14_shiroishi');   // K834 共通の倍（field_wide.js）。段・味方・敵の座標は wideCfg、丘・道・林・城の置き所・scene はここで通す

const DATE = { flag: 'date', armor: 0x1c1a18 };
const FOE = { flag: 'ashina', armor: 0x24323a };
const SPAWN = { x: 140, z: 0 };
const WIND = [-0.8, 0.3];
const WOUT = [-0.8, 0.3];
const FRONT = { x: 70, z: 0 };
const GOAL = { x: -70, z: 0 };
const SOTO = { x: 104, z: -6 };         // 外曲輪の柵（K652②）
const MACHI = { x: 88, z: 20 };         // 白石の城下の町屋（K652⑥）
const SAN = { x: 16, z: 10 };           // 三の丸（K652②）
const NI = { x: -24, z: -14 };          // 二の丸の門（K652②）
const SHIRO = { x: -70, z: 4 };         // K718/K655 11/27 クラウドし：場に城も町も無く霧の野だった→西の益岡の丘に白石城（二の丸の門が東の伊達を向く・本丸＝GOAL）
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
// 白石城（白石市益岡町の城跡・慶長五年は上杉方・城代甘粕景継の留守を登坂勝乃が守った）。手本：白石市の解説（C）・同じ頃の上杉方の平山城の型
//   （本丸は土塀・二の丸は柵と土塁・空堀・天守と高石垣は後の片倉の代なので出さない）。曲輪の広さは推。+x が城下と伊達の寄せる側
//   段の行き先（二の丸の門 NI の前・二の丸の内の本丸の門・本丸＝GOAL）を塀で塞がないよう、二の丸の東の縁は NI の西に置き、三の丸は通り抜けの柵と門（飾り）だけ
const SHIROISHI_PLAN = {
  mon: 'uesugi', name: '白石城', type: 'hirayama', year: 1600, lifeDense: 0.8, lifeNoFlags: true,
  gateSlope: 6,
  kuruwa: [
    { id: 'ni', name: '二の丸', level: -3, wall: 'saku', hp: 650, kind: 'ni', capacity: 90, fallbackTo: 'hon', defenseValue: .65,
      poly: rect(14, 42, -28, 40), gapAt: [[42, 0], [42, -18], [42, 10], [42, 20], [42, 30], [42, -8], [28, 40], [20, 40], [36, 40], [28, -28], [14, 0], [14, 10], [14, -10], [14, 24], [14, 34]], gapW: 9 },
    { id: 'hon', name: '本丸', level: 0, wall: 'dobei', hp: 950, kind: 'hon', capacity: 100, fallbackTo: null, defenseValue: 1,
      poly: rect(-20, 10, -20, 20), gapAt: [[10, 0], [10, 8], [10, -8], [10, 16], [-20, 0], [-20, 10], [-20, -10], [-6, 20], [4, 20], [-6, -20]], gapW: 8 },
  ],
  koguchi: [{ id: 'ote', name: '二の丸の門', from: 'out', to: 'ni', kind: 'hira', gate: 'kabuki', at: [42, 0], rot: Math.PI / 2, w: 5, role: 'ote', maxFlow: 7, fireResistance: .35 }],
  paths: [{ id: 'ote', kind: 'ote', pts: [[54, 0], [42, 0], [14, 0], [10, 0], [-4, 0]] }],
  hori: [{ kind: 'karabori', pts: [[12, -18], [12, -4]], w: 3, deep: 3 }, { kind: 'karabori', pts: [[12, 4], [12, 18]], w: 3, deep: 3 }],
  yagura: [{ id: 'ote', kind: 'monomi', at: [38, 36], rot: 0 }, { id: 'ote2', kind: 'monomi', at: [38, -24], rot: 0 }, { id: 'hon', kind: 'monomi', at: [6, 16], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [-10, -8], w: 11, d: 6, rot: 0, door: 1, name: '本丸の館', where: '本丸の館の奥' },
};
// 城下の町屋（MACHI・火を掛けた家は煙）・外曲輪の柵と木戸（SOTO）・三の丸の柵と大手門（通り抜けの飾り）・城の上杉の幟
function scene(rt) {
  const W = rt.world, SO = { x: SOTO.x * WD, z: SOTO.z * WD }, MA = { x: MACHI.x * WD, z: MACHI.z * WD }, SH = { x: SHIRO.x * WD, z: SHIRO.z * WD }, FR = { x: FRONT.x * WD, z: FRONT.z * WD };
  try { rt.scene.add(palisade(W, [SO.x - 4, SO.z - 26, SO.x - 4, SO.z - 4], { solid: false, h: 2.4 })); rt.scene.add(palisade(W, [SO.x - 4, SO.z + 4, SO.x - 4, SO.z + 30], { solid: false, h: 2.4 })); } catch (e) { /* 柵が無くても戦は続ける */ }
  try { rt.scene.add(kabukimon(W, SO.x - 4, SO.z, 5.2, -Math.PI / 2, { doors: false })); } catch (e) { /* 門が無くても戦は続ける */ }
  try { rt.scene.add(palisade(W, [FR.x - 6, -34 * WD, FR.x - 6, -5], { solid: false, h: 2.6 })); rt.scene.add(palisade(W, [FR.x - 6, 5, FR.x - 6, 40 * WD], { solid: false, h: 2.6 })); } catch (e) { /* 柵が無くても戦は続ける */ }
  try { rt.scene.add(kabukimon(W, FR.x - 6, 0, 5.6, -Math.PI / 2, { doors: false })); } catch (e) { /* 門が無くても戦は続ける */ }
  try {
    for (const [x, z, sm, sd] of [[MA.x + 4, MA.z + 14, 1, 1600], [MA.x - 14, MA.z + 16, 1, 1601], [MA.x + 18, MA.z + 30, 0, 1602]])
      rt.scene.add(village(W, x, z, { n: 5, r: 11, rot: 0, fields: 0, smoke: sm, autumn: false, seed: sd, groundedHomes: true }));
  } catch (e) { /* 町が無くても戦は続ける */ }
  const hon = [];
  try {
    for (const [dx, dz] of [[-6, 6], [2, 12], [0, -12], [38, 8], [38, -8], [FR.x - 6 - SH.x - 3, 8], [FR.x - 6 - SH.x - 3, -8]]) {
      const o = nobori(W, SH.x + dx, SH.z + dz, 'uesugi', 5.5); rt.scene.add(o);
      if (Math.abs(dx) < 20) hon.push([o, SH.x + dx, SH.z + dz]);
    }
  } catch (e) { /* 幟が無くても戦は続ける */ }
  rt.flags.e14hon = hon;
}
// K718 白石城 ⑨降伏 ⑩伊達旗を立てる（12/24 クラウドし）：落城は台詞だけで、本丸の城兵は勝った後も槍を持って立ったまま・逃げるだけだった。
//   勝った時、本人の五十m 内に残る城兵は得物を捨てて膝をつき降る（共通の surrenderUnit＝本物の兵・十秒で捕虜として連れ去られる）。
//   本丸の上杉の幟を下ろし、片倉の声のあと勝鬨（army.celebrate）。伊達の旗は味方の兵が持つ幟のまま（地に刺す旗は出さない決まり）。?e14hata=0 で前
const E14HATA = !/[?&]e14hata=0(&|$)/.test(globalThis.location?.search || '');
function hataStart(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!E14HATA || F.e14kou != null || !rt.tracker?.main || !P) return;
  F.e14kou = 0;
  for (const [o] of F.e14hon || []) o.visible = false;   // 本丸の上杉の幟を下ろす
  for (const g of rt.army.groups) if (g.team !== P.team && !g.civ) {
    g.fire = false; g.order = 'hold'; g.focus = null; g.noEngage = true;
    for (const u of g.units) {
      if (!u.alive || u.gone || u.isStruct || u.mounted || u.surrender || u.invuln || u.isTaisho || u.type === 'busho') continue;
      if (Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 50) continue;
      try { surrenderUnit(rt.army, u); F.e14kou++; } catch (e) { console.warn(e); }
    }
  }
  rt.after(0.6, () => rt.say('城方の侍', 'これまでじゃ……城を開く。得物を捨てよ', 2.8), true);
  rt.after(3.6, () => rt.say('片倉景綱', '上杉の旗を下ろせ。本丸に伊達の旗を揚げよ！', 2.6), true);
  rt.after(5.2, () => { try { if (!rt.over) rt.army.celebrate(P.team); } catch (e) { console.warn(e); } }, true);
}
// K718 白石城 ③鉄砲で門を制圧（12/25 クラウドし）：大手の段でも伊達の鉄砲衆は本人の後ろに付いて歩くだけで、門へ一発も向いていなかった→
//   大手の段（F.step 4）の間、鉄砲衆は大手の門の東二十二m へ駆けて横一列に並び、門へ筒を向けて撃ち続ける（散り七割）。段が済めば元の付き方へ。?e14teppo=0 で前
const E14TP = !/[?&]e14teppo=0(&|$)/.test(globalThis.location?.search || '');
function e14Teppo(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!E14TP || !P || F.ending) return;
  const g = F._e14G || (F._e14G = (F.allies || []).find((q) => q && q.name === '鉄砲衆'));
  if (!g || !g.count || g.routed) return;
  if ((F.step || 0) !== 4) { if (F._e14tpOn) { F._e14tpOn = false; g.gunSpread = 1; } return; }
  const mon = { x: (FRONT.x - 6) * WD, z: 0 }, to = { x: mon.x + 22, z: P.pos.z > 4 ? 6 : P.pos.z < -4 ? -6 : 0 };
  if (!F._e14tpOn) { F._e14tpOn = true; rt.after(1.2, () => rt.say('鉄砲頭', '門の上を撃ち払え！　狭間から顔を出させるな！', 3), true); }
  g.gunSpread = 0.7;
  const c = g.center?.(), far = !c || Math.hypot(c.x - to.x, c.z - to.z) > 5;
  g.anchor = to; g.facing = Math.atan2(mon.x - to.x, mon.z - to.z); g.calm = false; g.aggro = Math.max(g.aggro || 0, 60);
  if (far) { g.order = 'move'; g.dest = { ...to }; g._fjMoving = true; g.speed = Math.max(g.speed || 0, 4.6); }
  else { g.order = 'hold'; g.dest = null; g._fjMoving = false; }
}
// K718 白石城 ⑧上杉方が本丸へ退く（12/25 クラウドし）：二の丸の門の段が済むと、残った城方は本人から離れる向きへ散り、四十五m 先で野に集まり直すだけで、
//   本丸へ逃げ込む絵が無かった→二の丸の段が済んだ時（F.step 8）、二の丸の門の七十m 内に残る城方の組を本丸（GOAL）へ駆けさせ（斬り合わず・撃たず）、
//   残りが十人に満たなければ二の丸の内から退く城方を一組足す。本丸の十m 内に着いた者は城の内へ入ったとして場から外す（三十秒経っても着かない者は
//   本人の四十m 外なら外す）。名のある将は触らない。段は足さず、本人の仕事も変えない（K1497）。?e14hon=0 で前
const E14RUSU = !/[?&]e14rusu=0(&|$)/.test(globalThis.location?.search || '');
const E14HON = !/[?&]e14hon=0(&|$)/.test(globalThis.location?.search || '');
function e14Hon(rt) {
  const F = rt.flags, P = rt.player?.u;
  if (!E14HON || !P || F.ending) return;
  const hon = { x: GOAL.x * WD, z: GOAL.z * WD };
  if (F.e14honT == null) {
    if ((F.step || 0) < 8) return;
    F.e14honT = rt.t; F.e14honU = []; F.e14honIn = 0;
    // 本丸へ駆け込む道：二の丸の門（城の縄張りの ote の口）の外→内→空堀の切れ目→本丸の内（縄張りの道 paths.ote の通り）
    const SH = { x: SHIRO.x * WD, z: SHIRO.z * WD }, way = [[SH.x + 50, SH.z], [SH.x + 36, SH.z], [SH.x + 14, SH.z], [SH.x + 2, SH.z]];
    F.e14honEnd = { x: way[3][0], z: way[3][1] };
    const ni = { x: NI.x * WD, z: NI.z * WD }, go = (g) => {
      g.routed = false; g.rallied = false; g.noRout = true; g.fixed = false; g.guard = false; g.focus = null; g.noEngage = true; g.fire = false; g.k781solo = true;
      const c = g.center?.() || g.units[0]?.pos || hon, P0 = c.x > way[0][0] - 2 ? way : way.slice(1);   // 門の外に居る組は門から、内に居る組は内の道から
      g._e14way = P0; g._e14wi = 0; g.order = 'move'; g.dest = { x: P0[0][0], z: P0[0][1] }; g.path = null; g.onArrive = null; g.speed = Math.max(g.speed || 0, 4.8);
      for (const u of g.units) { u.fleeing = false; u.routIn = undefined; u.target = null; u.atk = null; }
    };
    for (const g of rt.army.groups) {
      if (g.team === P.team || g.civ || !g.count || g.isStruct || g._e14hon) continue;
      const us = g.units.filter((u) => u.alive && !u.gone && !u.isStruct && !u.surrender && !u.isTaisho && u.type !== 'busho' && Math.hypot(u.pos.x - ni.x, u.pos.z - ni.z) < 70);
      if (!us.length || us.length < g.units.filter((u) => u.alive).length * 0.6) continue;   // 本丸の守りなど、大半が二の丸の外の組は触らない
      go(g); F.e14honU.push(...us);
    }
    // 残りが少なければ（受けの段で討ち尽くした時）、二の丸の門の内に退く城方を一組立てる（本人へは寄せない・本丸に入れば消える）
    if (F.e14honU.length < 10) {
      try {
        const g = enemyGroup(rt, { name: '二の丸から退く城方', flag: FOE.flag, anchor: { x: SH.x + 38, z: SH.z + 4 }, fixed: true, k712here: true, noGuard: true, popOk: true, capKeep: 12, order: 'hold', aggro: 0 },
          dress([uS(1), uA(Math.max(5, 12 - F.e14honU.length))], FOE));
        g._e14hon = true; go(g); F.e14honU.push(...g.units);
      } catch (e) { console.warn(e); }
    }
    if (F.e14honU.length) {
      rt.after(0.4, () => rt.say('城方の侍', '二の丸は保たぬ！　本丸へ退け、本丸で守れ！', 2.8), true);
      rt.after(3.4, () => rt.say('片倉景綱', '上杉方が本丸へ逃げ込むぞ。門を閉めさせるな、続け！', 2.8), true);
    }
    return;
  }
  const L = F.e14honU; if (!L || !L.length) return;
  const late = rt.t - F.e14honT > 30;
  for (const g of new Set(L.map((u) => u.group))) {   // 道の一つ先へ（組の真ん中が今の行き先の五m 内に着いたら次へ）
    const W = g && g._e14way; if (!W || !g.count) continue;
    if (g.routed || g.order !== 'move') { g.routed = false; g.order = 'move'; g.focus = null; }
    const c = g.center?.(), q = W[g._e14wi];
    if (c && q && Math.hypot(c.x - q[0], c.z - q[1]) < 5 && g._e14wi < W.length - 1) g._e14wi++;
    const r = W[g._e14wi]; g.dest = { x: r[0], z: r[1] };
  }
  for (let k = L.length - 1; k >= 0; k--) {
    const u = L[k];
    if (!u.alive || u.gone) { L.splice(k, 1); continue; }
    if (u.fleeing) { u.fleeing = false; u.routIn = undefined; }
    const E = F.e14honEnd || hon, inHon = Math.hypot(u.pos.x - hon.x, u.pos.z - hon.z) < 10 || Math.hypot(u.pos.x - E.x, u.pos.z - E.z) < 7;
    // 12/25 クラウドし（kaito 12/25 一番の禁止「映っている兵が消える」）：前は本丸の内に入るか遅れた者を、画面に映っていても外していた→映っていない者だけ外す
    //   （塀・建物の陰は inViewSpot が隠れとみなす。映っている者は本丸の内に留まる）。?e14honmiru=0 で前
    if ((inHon || (late && Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z) > 40)) && (E14HONMIRU_OFF || !inViewSpot(rt, u.pos.x, u.pos.z, 1.5))) {
      try { rt.army.despawn(u); F.e14honIn++; } catch (e) { console.warn(e); }
      L.splice(k, 1);
    }
  }
}
const umaTick = (rt, dt) => { umaT(rt, dt, { wIn: WIND, wOut: WOUT, cap0: 0.7, windStep: 99 }); e14Teppo(rt); e14Hon(rt); };

export const e14_shiroishi = withCastle(lightBattle(wideCfg(WD, {
  id: 'e14_shiroishi',
  date: '慶長五年（1600）七月　夏・晴れ　陸奥国 白石城',
  intro: '関ヶ原の年の夏。東軍に付いた政宗は、上杉方の白石城を攻めに向かう。',
  history: '慶長五年（1600）七月、東軍に付いた伊達政宗は、上杉方の白石城を攻めて落とした。城は後に片倉景綱に与えられた。関ヶ原の裏で、東北でも戦が動いていた（『貞山公治家記録』）。数は諸説ある。',
  sides: { a: { name: '伊達の軍', mon: 'date', faction: 'date' }, b: { name: '上杉方の白石城兵', mon: 'ashina', faction: 'ashina' } },
  force: { a: 6000, b: 2000 },
  allyLook: DATE, foeLook: FOE,
  playerTaken: 0.55,
  thick: true,
  allyDmg: 0.28,
  friendsSend: 0,
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  world: {
    seed: 1600, time: 'day', fogFar: 360, autumn: 0, sky: { wind: WIND, windStrength: 0.9, overcast: 0.15, mist: 0.1 },
    hills: [[-85, 0, 50, 22], [-10, -120, 50, 10], [140, 120, 50, 8]].map(([x, z, r, h]) => [x * WD, z * WD, r * WD, h]),
    groves: [{ x: 70, z: -60, r: 30, n: 28 }, { x: 40, z: 70, r: 28, n: 22 }].map((g) => ({ ...g, x: g.x * WD, z: g.z * WD, r: g.r * WD })),
    paths: [{ pts: [[150, 0], [70, 0], [-20, 0], [-100, 0]].map(([x, z]) => [x * WD, z * WD]), w: 3 }],
    trees: 320, tufts: 1900,
    ...(WD > 1 ? { groundHalf: Math.round(240 * WD), moveLim: Math.round(220 * WD) } : {}),
  },
  allies: [
    { name: '伊達政宗の旗本', at: { x: SPAWN.x + 12, z: SPAWN.z - 10 }, fixed: true, list: [busho('伊達政宗'), uS(6), uA(8)] },
    { name: '片倉景綱の手', at: { x: SPAWN.x - 8, z: SPAWN.z - 14 }, list: [busho('片倉景綱'), uS(2), uA(12)] },
    { name: '伊達成実の手', at: { x: SPAWN.x - 8, z: SPAWN.z + 14 }, list: [busho('伊達成実'), uS(2), uA(12)] },
    { name: '鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 22 }, list: [uS(1), uG(8)] },
  ],
  stepLimit: 90,   // 12/03 kaito2 毎時二（K582・1.11）：act bot --mobile 描かず 942秒＝長すぎ（どの段も上限まで）→上限の無い段は九十秒・九十秒を越える上限を九十秒に（寄せの数は同じ）
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク大乱関ヶ原5・6（同じ時代の大名の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('東北の関ヶ原', '西の大戦の裏で、政宗は上杉方の白石城を攻める')), dur: 12, heal: 0, say: [
      ['片倉景綱', '殿、白石は山城。大手の門を破れば、城は落ちまする', 3.4],
      ['伊達政宗', '景綱、ここはそちに任せる。城は取りきれ', 3.2]] },
    // K652②（11/25 Sanae・10分）：慶長五年七月、伊達勢は白石城の外曲輪から攻め、三の丸・二の丸と破って、城は降った（『伊達日記』B・『貞山公治家記録』B）
    { kind: 'fight', at: SOTO, limit: 90, obj: '白石城の外曲輪の柵を破る', title: '外曲輪', sub: '城の外の柵と土塁から、上杉方が狙う',
      say: [['片倉景綱', 'まず外曲輪じゃ。柵を倒せば大手が近うなる', 3.2]],
      foes: [{ name: '外曲輪の城方', from: { x: SOTO.x - 14, z: SOTO.z - 6 }, list: [uS(3), uA(14)] }, { name: '外曲輪の鉄砲', from: { x: SOTO.x - 22, z: SOTO.z + 12 }, list: [uS(1), uG(5)] }],
      reward: '白石城の外曲輪の柵を破った' },
    // K652⑥（11/25 クラウドわ）逸話の段：伊達勢はまず白石の城下に火を掛け、城方を城の内へ追い込んでから攻めたと伝わる（『貞山公治家記録』B・日と順は要確認）。本人が町屋を守る城方を斬り払い、火を掛ける
    // 11/28 クラウドわ（K658）：K674 で足した橋・裏の道・櫓の段が城の奥（二の丸）から城下へ140m戻って又城へ向かう往復だった→城下の段は城下の段の後、櫓は大手と三の丸の間へ（道は一方向）。足した三つの斬り合いは thin（厚みの後詰を足さない）・二つの受けは上限60秒・櫓は弓が退いて寄れず上限まで待つので60秒・本丸の門は70秒
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: MACHI.x + 30, z: MACHI.z - 10 }, obj: '城下の橋で、渡って来る城方の足軽を討つ', max: 100, limit: 90, thin: true,
      say: [['組頭', '橋を渡らせるな', 3.2]],
      foes: [{ name: '橋の城方の足軽', from: { x: MACHI.x + 42, z: MACHI.z - 22 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '城下の橋を守った' },
    { kind: 'fight', at: MACHI, limit: 90, obj: '城下の町屋を守る城方を斬り払い、町に火を掛ける', title: '城下の火', sub: '白石の城下に、城方が立て籠もる',
      say: [['片倉景綱', '城下に火を掛けよ。城方を城の内へ追い込むのじゃ', 3.4], ['組頭', '町屋の陰に城方が潜んでおる！　斬り払え！', 3.2]],
      foes: [{ name: '町屋を守る城方', from: { x: MACHI.x - 12, z: MACHI.z + 6 }, list: [uS(3), uA(13)] }, { name: '町屋の陰の鉄砲', from: { x: MACHI.x - 18, z: MACHI.z - 10 }, list: [uS(1), uG(4)] }],
      reward: '城下の城方を斬り払い、町に火を掛けた' },
    { kind: 'hold', at: { x: MACHI.x - 20, z: MACHI.z + 20 }, label: '町屋の裏の道', obj: '町屋の裏の道で、火を掛けに来る城方を受け止める', r: 16, dur: 35, limit: 60,
      say: [['見張り', '火を掛けに来る！', 3.2]],
      waves: [
        // 11/27 クラウドわ：act bot がこの段で 848秒に囲まれて倒れた（三つ目の組が重なり傷 391）。二組を薄くし、受けの時を 45→35 秒に
        { t: 3, foes: [{ name: '火を掛ける城方', from: { x: MACHI.x - 8, z: MACHI.z + 8 }, list: [uS(2), uA(6)] }] },
        { t: 18, foes: [{ name: '火を掛ける城方', from: { x: MACHI.x - 34, z: MACHI.z + 34 }, list: [uS(1), uA(5)] }] }],
      reward: '町屋の裏の道を守った' },
    { kind: 'hold', at: FRONT, label: '白石城の大手', obj: '白石城の大手で、城から打って出る上杉方を受け止める', r: 16, dur: 60, limit: 90,
      title: '白石城の大手', sub: '石垣の上から鉄砲が鳴る',
      say: [['組頭', '石垣の下は危うい！　門の前で揃えよ！', 3.2]],
      waves: [
        { t: 6, say: ['城方の侍', '伊達を門から追い返せ！'], foes: [{ name: '城方の先手', from: { x: FRONT.x - 42, z: FRONT.z }, list: [uS(3), uA(16)] }] },
        { t: 30, say: ['組頭', '新手じゃ！　押されるな！'], foes: [{ name: '城方の二の手', from: { x: FRONT.x - 38, z: FRONT.z + 14 }, list: [uS(3), uA(14)] }] }],
      reward: '白石城の大手を持ちこたえた' },
    { kind: 'fight', at: { x: MACHI.x - 50, z: MACHI.z - 10 }, obj: '二の丸の櫓の下で、鉄砲を構える城方を討つ', max: 100, limit: 60, thin: true,
      say: [['組頭', '櫓を取れ', 3.2]],
      foes: [{ name: '櫓の鉄砲', from: { x: MACHI.x - 38, z: MACHI.z - 22 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '二の丸の櫓の下を押さえた' },
    { kind: 'fight', at: SAN, limit: 90, obj: '大手を抜けて、三の丸の城方を崩す', title: '三の丸', sub: '三の丸の屋敷の間で斬り合う',
      say: [['伊達成実', '大手は抜けた！　三の丸の屋敷に潜む者に気を付けよ', 3.2]],
      foes: [{ name: '三の丸の城方', from: { x: SAN.x - 12, z: SAN.z + 6 }, list: [uS(3), uA(15)] }, { name: '三の丸の弓', from: { x: SAN.x - 18, z: SAN.z - 12 }, list: [uS(1), { type: 'bow', n: 5 }] }],
      reward: '三の丸の城方を崩した' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    { kind: 'hold', at: NI, label: '二の丸の門', obj: '二の丸の門の前で、城方の決死の打って出を受け止める', r: 16, dur: 60, limit: 90,
      title: '二の丸', sub: '城方が二の丸の門を開いて打って出る',
      say: [['片倉景綱', '門が開いた！　出て来るぞ、構えよ！', 3.2]],
      waves: [{ t: 6, say: ['城方の侍', '上杉の意地を見せよ！'], foes: [{ name: '二の丸の決死の手', from: { x: NI.x - 34, z: NI.z }, list: [uS(3), uA(14)] }] },
        { t: 30, say: ['組頭', 'まだ来る！　門を閉めさせるな！'], foes: [{ name: '二の丸の二の手', from: { x: NI.x - 30, z: NI.z + 16 }, list: [uS(2), uA(12), uG(3)] }] }],
      reward: '二の丸の門の前で城方の打って出を受け止めた' },
    { kind: 'hold', at: { x: MACHI.x - 100, z: MACHI.z + 0 }, label: '本丸の前で、', obj: '本丸の前で、最後に打って出る城方を受け止める', r: 16, dur: 35, limit: 60,
      say: [['見張り', '最後の打って出じゃ！', 3.2]],
      waves: [
        // 11/27 クラウドわ：act bot が 1080秒でこの段の途中に時切れ。受けを 45→35 秒・二組を薄く
        { t: 3, foes: [{ name: '城方の最後の手', from: { x: MACHI.x - 88, z: MACHI.z - 12 }, list: [uS(2), uA(7)] }] },
        { t: 18, foes: [{ name: '城方の最後の手', from: { x: MACHI.x - 114, z: MACHI.z + 14 }, list: [uS(1), uA(5)] }] }],
      reward: '本丸の前を守った' },
    { kind: 'fight', at: { x: MACHI.x - 120, z: MACHI.z + 14 }, obj: '本丸の門で、決死の城将の旗本を討つ', max: 100, limit: 70, thin: true,
      say: [['伊達政宗', '門を破れ', 3.2]],
      foes: [{ name: '城将の旗本', from: { x: MACHI.x - 108, z: MACHI.z + 2 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '本丸の門を破った' },
    { kind: 'fight', at: GOAL, limit: 90, obj: '馬印を押し出して、白石城の本丸の城兵を崩す', title: '白石城の本丸', sub: '門を破り、本丸の石段へ',
      say: [['伊達成実', '殿、門は破れました。馬印を石段の上へ', 3.2]],
      foes: [{ name: '白石城の城兵', from: { x: GOAL.x - 8, z: GOAL.z }, list: [busho(E14RUSU ? '登坂勝乃' : '甘粕景継', { mustLive: false, invuln: false }), uS(5), uA(22)] },   // K718 12/27：城代の甘糟は会津へ出て留守（台詞・布陣図）＝本丸の将は留守居の登坂勝乃。?e14rusu=0 で前
        { name: '白石城の鉄砲', from: { x: GOAL.x - 14, z: GOAL.z + 16 }, list: [uS(1), uG(6)] }],
      reward: '白石城の本丸の城兵を崩した' },
  ],
  setup: scene,
  update: umaTick,
  win: {
    banner: '白石城、落ちる', sub: '上杉方の城は伊達の手に。片倉の名が立った', award: '白石城で馬印を押し出して戦った',
    say: [['片倉景綱', '白石、落ちました。本丸に伊達の旗を立てまする', 3.2],
      ['片倉景綱', '城代の甘糟は会津へ出て留守。留守居の登坂勝乃が城を開けました', 3.8], /* 12/25 K494：甘糟の留守・登坂勝乃の開城 */ ['伊達政宗', '旧領奪還の第一歩じゃ。次は伊達、信夫を取り戻す', 3.4]],
  },
})), { plan: SHIROISHI_PLAN, at: { x: SHIRO.x * WD, z: SHIRO.z * WD }, lift: 0, team: 1, life: false });
e14_shiroishi.camPull = 1.6;
{ const w0 = e14_shiroishi.win; e14_shiroishi.win = function (rt, ...a) { const r = w0.call(this, rt, ...a); try { hataStart(rt); } catch (e) { console.warn(e); } return r; }; }
export default e14_shiroishi;
deepDef('e14_shiroishi', e14_shiroishi);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_date.js（布陣の表）
