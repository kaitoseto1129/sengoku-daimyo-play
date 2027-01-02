// ======================================================================
// 小牧・長久手 二　①の段「三河への行軍」（0〜3分）
//   夜明け、中入りの列は順調に見える。先を行く池田・森の列（軽い作り）が岩崎城へ向かい、遠くで鬨の声。
//   主人公は信吉隊の先手と道の東の徳川方の番所（物見の小屋と柵）を焼く（小さな戦）。家康の行方は分からない。
//   焼いて戻ると信吉が朝飯を命じる。その最中に徳川勢が現れる（②白山林へ）。
// ======================================================================
import { enemyGroup, allyGroup } from '../bhelp.js';
import { wideOf } from '../field_wide.js';
const WD = wideOf('t03b_nagakute');   // K834 共通の倍（field_wide.js）
import { flagTexture } from '../textures.js';
import { nobori, hut, palisade } from '../props.js';

const K1212BAN = !/[?&]k1212ban=0/.test(globalThis.location?.search || '');
const K1212BN5 = !/[?&]k1212bn5=0(&|$)/.test(globalThis.location?.search || '');
// 12/12 19:30 UTC クラウド 長久手の持ち主（天王寺の関所の段①：斬り合い 中央0・少49%）：信吉隊の先手が 3.6 で歩き、駆ける本人の五十〜九十m 後ろに置き去り＝物見も番所も本人一人で当たっていた（描かずの跡 _t03b_monotrace.mjs）。
//   先手を本人の足（5）で歩かせ、本人より二十五m 遅れたら本人の脇へ寄せ、道の物見に三十五m まで寄れば斬り掛からせる。数・刃は同じ。?k1212van=0 で前
// 12/12 21:20 UTC クラウド 長久手の持ち主（重さ・_f19_hikkakari 描かず）：開戦 1.2秒に番所の守り十六・物見二十一・先手十を一コマで作り 61〜72ms→守りと物見の足軽と鉄砲は一コマ二人ずつ（数・並び同じ）。?k1212hj=0 で前
// 12/24 01:00 UTC クラウド 長久手の持ち主（_f19_hikkakari 描かず・開戦 1.2秒 一コマ 187〜416ms＝番所の守りの侍一人目 70ms・騎馬 50ms・幟の足軽 30ms を同じコマで作る）：
//   その場で作るのは先頭の一人だけにし、残りの侍・騎馬も足軽の前に並べて一コマ二人ずつ（共通の queueLead・数・並び・姿は同じ）。?k1224ql=0 で前
const K1224QL = !/[?&]k1224ql=0(&|$)/.test(globalThis.location?.search || '');
const QFOOT = /[?&]k1212hj=0(&|$)/.test(globalThis.location?.search || '') ? {} : K1224QL ? { queue: 'foot', queueLead: 1 } : { queue: 'foot' };
const K1219NGM = !/[?&]k1219ngm=0(&|$)/.test(globalThis.location?.search || '');   // 12/19 番所の前の見張りの組
const K1212MC = !/[?&]k1212mc=0(&|$)/.test(globalThis.location?.search || '');
const K1212VAN = !/[?&]k1212van=0(&|$)/.test(globalThis.location?.search || '');
const K1223HH = !/[?&]k1223hh=0(&|$)/.test(globalThis.location?.search || '');   // 12/23 ①の間の堀の手の撃ち止め（下の start）
export const BANSHO = { x: 146 * WD, z: 10 * WD };   // 道の東南の徳川方の番所（①の行き先）
const K1756B6 = !/[?&]k1756b6=0(&|$)/.test(globalThis.location?.search || '');   // 12/29 K1756-102 番所の小屋と柵
const BAN_HUT = { x: BANSHO.x + 9, z: BANSHO.z + 7 };
const stopped = (rt) => !!(rt.flags.ending || rt.over || rt.player?.u?.alive === false);
function say(rt, who, s, t, sec = 3) { rt.after(t, () => { if (!stopped(rt)) rt.say(who, s, sec); }); }

function defending(g) {
  if (!g || g.routed || g.order === 'retreat' || g.order === 'flee') return 0;
  let n = 0;
  // 番所から離れた残兵を追わせない。地図の端で詰まった兵は番所を守っていない。
  for (const u of g.units) if (u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.rearWound && !u.downed && !u.noTarget && Math.hypot(u.pos.x - BANSHO.x, u.pos.z - BANSHO.z) <= 35) n++;
  return n;
}

export function start(rt, K) {
  const F = rt.flags, W = rt.world;
  // 番所へ同行する組は朝飯をやめて立つ。林で待つ馬廻と本隊は座ったまま。
  for (const u of F.men.units) if (u.alive) u._crouch = false;
  // 先を行く池田・森の列（遠く南東へ。軽い作り）と、後ろの堀の列（西）
  // 12/12 23:30 UTC クラウド 長久手の持ち主（重さ）：開戦 1.2秒の一コマ 43ms（番所の守り・物見・先手と遠くの三列 680人を一コマで）→遠くの列は〇・三秒後に・信吉隊の先手は一コマ二人ずつ（見た目・数は同じ）。?k1212mc=0 で前
  const cols = () => { if (stopped(rt)) return; try {
    const A = (x, z, flag, seed, count, f) => W.addDistantArmy({ x, z, w: 12, d: 26, count, facing: f, armor: 0x2b2723, flagTex: flagTexture(flag), mon: flag, seed, team: 0, kind: 'mixed', host: false, farFill: true, flagRate: 0.2 });
    F.ikeCol = A(120, 92, 'ageha', 15851, 260, Math.PI * 0.8);
    F.moriCol = A(80, 104, 'tsuru', 15852, 220, Math.PI * 0.8);
    F.horiCol = A(-30, -40, 'hori', 15853, 200, Math.PI / 2);
    rt.after(2, () => { if (stopped(rt)) return; try { F.ikeCol?.moveTo(150, 118, 120); F.moriCol?.moveTo(120, 118, 130); } catch (e) { /* 遠景 */ } });
  } catch (e) { /* 遠景が無くても進む */ } };
  if (K1212MC) rt.after(0.3, cols); else cols();
  // 番所：小屋と柵と幟、守りの兵（K1756-102：前は幟二本だけで「番所が無いまま番所を焼く」。柵は道の側と加勢の来る南を空け、当たりは小屋だけ）
  if (K1756B6) {
    rt.scene.add(hut(W, BAN_HUT.x, BAN_HUT.z, 6, 4.5, -0.3, { h: 2.4 }));
    for (const [ax, az, bx, bz] of [[14, -8, 15, 13], [15, 13, 5, 15]]) rt.scene.add(palisade(W, [BANSHO.x + ax, BANSHO.z + az, BANSHO.x + bx, BANSHO.z + bz], { h: 1.8 }));
  }
  for (const [dx, dz] of [[-4 * WD, -3 * WD], [4 * WD, -3 * WD]]) rt.scene.add(nobori(W, BANSHO.x + dx, BANSHO.z + dz, 'tokugawa', 5));
  F.banG = enemyGroup(rt, { faction: 'tokugawa', name: '番所の守り', anchor: { ...BANSHO }, facing: Math.PI * 1.25, width: 5, formation: 'line', morale: 70, dmgMult: 0.35, order: 'hold', aggro: 14, seekRange: 22, ...QFOOT },
    // 11/18 15:55 定時の act bot：①の討ち取り0〜2（先手が先に斬り尽くす）→番所の守りを物見の小屋一つ分（十一人）に・先手の刃を三割に
    // 12/12 10:30 UTC クラウド 長久手の持ち主（天王寺の関所 ✕ 点58・敵が少ない 50%：①の22〜130秒、本人の百m 内の敵が中央0）：番所の守りを十六人に（下の物見・加勢も）。?k1212ban=0 で前
    K.dressT(K1212BAN ? [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 10, o: { flagScale: 1 } }, { type: 'gun', n: 3 }] : [{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 7, o: { flagScale: 1 } }, { type: 'gun', n: 2 }]));
  K.pushWave(F.banG);
  // 11/19 05:10 せっかち bot 80秒（★★「79秒 任務札が変わらず敵もいない」）：中入りの列から番所まで百五十歩、敵の無い道を一分余り歩いた。
  //   道の半ばの藪に徳川方の物見（四人）を置く。列に気づいて立ち向かい、本人が二十歩に寄ると斬りかかる（物見の段・K306）
  //   12/12 10:30（同じ関所）：始めの持ち場から番所まで二百三十m・物見四人だけで、百m 内に敵の無い道を一分余り歩いた。物見を十五人の組にして始めから九十m の藪へ（敵はまとまった数で）
  //   12/12 12:05（同じ関所 ①少51%）：物見を二十一人・道の頭から百五十m（56→34）へ。物見を抜けてから番所の加勢が出るまでを短く
  //   12/19 07:35 UTC（同じ関所 ①少50〜69%：物見に当たる二十〜四十秒、本人の百m 内の敵が十〜十三）：物見の足軽を十四→二十（物見は二十七人）。?k1219ngm=0 で前
  //   12/19 08:50 UTC：重さの帳で三角 +10%・act bot 3遊びとも倒れたので、物見は十四に戻し見張りの組だけ残す
  F.monoG = enemyGroup(rt, { faction: 'tokugawa', name: '徳川の物見', anchor: K1212BAN ? { x: 34 * WD, z: -8 * WD } : { x: 72 * WD, z: -3 * WD }, facing: Math.PI, width: K1212BAN ? 5 : 3, formation: 'line', morale: 55, dmgMult: 0.3, order: 'hold', aggro: 20, seekRange: 24 , ...QFOOT },
    K.dressT(K1212BAN ? [{ type: 'samurai', n: 3 }, { type: 'ashigaru', n: 14 }, { type: 'gun', n: 4 }] : [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: 3 }]));
  if (F.monoG) K.pushWave(F.monoG);
  // 12/12 11:55 UTC クラウド 長久手の持ち主（天王寺の関所 敵が少ない 40%）：開戦十四秒に布陣の列の枠空け（fujin_place.js freeRoom→real_focus.js sleepFarFor）が
  //   番所の守り十六人を三人に・物見を0に眠らせ、本人が来ても起こす枠が無かった（描かずの跡 _t03b_monotrace.mjs）→①の小さな戦の二組は眠らせない（共通の印 noSleepFar）
  //   12/12 12:10：物見は本人が着く前に信吉隊の先手と列に七割を討たれていた（開戦三十三秒に十九→八）。本人でない兵の刃には固く（共通の g.defMultNpc）
  if (K1212BAN) for (const g of [F.banG, F.monoG]) if (g) { g.noSleepFar = true; g.defMultNpc = 3; }
  // 12/23 19:40 UTC クラウド 長久手の持ち主（18:35 の描かずの跡：物見は開戦九秒から檜ヶ根の堀秀政の手の鉄砲・騎馬と斬り合い、本人が着く前に減る）：
  //   ①の間だけ堀の手は撃たず・二m より遠くへ出ない（段が変われば b_t03b_nagakute.js の stage() で戻す）。?k1223hh=0 で前
  if (K1223HH && F.hori && !F.hori.routed) { F._horiHush = { a: F.hori.aggro, s: F.hori.seekRange }; F.hori.holdFire = true; F.hori.aggro = 2; F.hori.seekRange = 2; }
  //   物見も堀の手（十八m 西）へ自ら出ない：本人が三十五m に来るまで寄りの輪を十二m に（tick で二十に戻す）
  if (K1223HH && K1212BAN && F.monoG) { F.monoG.aggro = 12; F._monoQuiet = true; }
  // 12/12 17:45 UTC クラウド 長久手の持ち主：act bot 1734 の二遊びとも①番所で倒れた（守り・加勢の三十余人が先手に減らされず本人を囲む）→守りと加勢の本人への刃だけ 0.3 に（数・固さ・寄せは同じ）。?k1212bn5=0 で前
  if (K1212BN5 && F.banG) F.banG.dmgMultPlayer = 0.3;
  // 12/19 07:20 UTC クラウド 長久手の持ち主（天王寺の関所 T=200 描かず：①番所への道 107秒の 少 50%・本人の百m 内の敵 中央14）：
  //   物見を討ってから番所の百m に入るまで八十m 余り、敵の無い道を歩いた→番所の柵の前に出した見張りの組（十四人・道の半ば）を置く。
  //   夜明け前に中入りの列を見た番所が柵の外へ人を出した姿（物見の後ろ・番所の前）。白山林の陣（北東）から八十m 余り離し、陣の兵に削られないよう本人でない兵の刃に五倍固く（描かずの跡で 92,-2 では陣の兵に二十秒で五人減った）。守り・物見と同じく本人でない兵の刃に固く、本人への刃は三割。?k1219ngm=0 で前
  if (K1219NGM) {
    F.mihaG = enemyGroup(rt, { faction: 'tokugawa', name: '番所の見張り', anchor: { x: 70 * WD, z: 6 * WD }, facing: Math.PI, width: 5, formation: 'line', morale: 60, dmgMult: 0.3, order: 'hold', aggro: 22, seekRange: 26, ...QFOOT },
      K.dressT([{ type: 'samurai', n: 2 }, { type: 'ashigaru', n: 9, o: { flagScale: 1 } }, { type: 'gun', n: 3 }]));
    if (F.mihaG) { K.pushWave(F.mihaG); F.mihaG.noSleepFar = true; F.mihaG.defMultNpc = 5; F.mihaG.dmgMultPlayer = 0.3; }
  }
  say(rt, '足軽', '道の先の藪に人影！　徳川の物見じゃ', 16, 2.6);
  // 信吉隊の先手（主人公と番所へ）
  F.vanG = allyGroup(rt, { fullStrength: true, noRout: true, dmgMult: 0.3, name: '信吉隊の先手', anchor: { x: rt.player.u.pos.x + 8, z: rt.player.u.pos.z - 4 }, facing: Math.PI / 2, width: 5, aggro: 12, seekRange: 20, speed: K1212VAN ? 5 : 3.6, order: 'move', ...(K1212MC ? { queue: 'rest' } : {}) },   // 12/12 23:40 重さ：先手十人を一コマ二人ずつ（数・並び同じ）
    K.fl([{ type: 'ashigaru', n: 8, o: { flagScale: 1 } }, { type: 'samurai', n: 2 }], 'toyotomi'));
  F.vanG.dest = { x: BANSHO.x - 6, z: BANSHO.z - 4 };
  F.vanG.onArrive = (q) => { q.order = 'attack'; };
  say(rt, '三好信吉', '池田・森の手はもう岩崎へ向かった。我らも遅れるな', 0.4, 3);
  say(rt, '三好信吉', '東の道の脇に徳川の番所がある。焼いて道を開け', 3.8, 3);
  say(rt, '足軽', '夜通し歩いて腹が減った……', 12, 2.6);
  say(rt, '物見', '小牧の家康の動き、まだ見えませぬ', 20, 3);
  rt.after(30, () => { if (stopped(rt) || F.stage !== 0.5) return; rt.army.play('toki', { x: 140 * WD, z: 118 * WD }, 0.7); });
  say(rt, '使番', '池田様の先手、岩崎城に取りかかられました！', 32, 3.2);
}

export function tick(rt, K, dt) {
  const F = rt.flags, P = rt.player.u.pos;
  if (F._monoQuiet && K.live(F.monoG)) { const m = F.monoG.center?.(); if (m && Math.hypot(m.x - P.x, m.z - P.z) < 35) { F.monoG.aggro = 20; F._monoQuiet = false; } }   // 12/23 K1223HH
  const near = Math.hypot(P.x - BANSHO.x, P.z - BANSHO.z) < 14;
  // 番所に着くと、岩崎の方から番所の加勢が駆けて来る（小さな戦の二つ目）
  // 11/18 22:15 せっかち bot 89秒（★★ 2回）：番所の守りを先手が先に斬り尽くすと、加勢が来るまで十二秒・敵の無い番所で待った→ 守りが尽きたら三秒で加勢を出す
  const help = () => {
      if (stopped(rt) || F.stage !== 0.5 || F.banFire || F.banG2) return;
      F.banG2 = enemyGroup(rt, { faction: 'tokugawa', name: '番所の加勢', anchor: { x: BANSHO.x + 10, z: BANSHO.z + 34 }, facing: Math.PI, width: 5, formation: 'line', morale: 75, dmgMult: 0.35, order: 'attack', aggro: 20, seekRange: 34, ...QFOOT },
        K.dressT([{ type: 'samurai', n: 1, o: { horse: true } }, { type: 'samurai', n: K1212BAN ? 2 : 1 }, { type: 'ashigaru', n: K1212BAN ? 11 : 6, o: { flagScale: 1 } }, { type: 'gun', n: K1212BAN ? 3 : 2 }]));
      K.pushWave(F.banG2);
      if (K1212BAN) { F.banG2.noSleepFar = true; F.banG2.defMultNpc = 3; }
      if (K1212BN5) { F.banG2.dmgMultPlayer = 0.3; F.banG2.defMultNpc = 1.5; if (F.banG) F.banG.defMultNpc = 1.5; }   // 17:55 act bot 1747 の97秒（守り・加勢の三十余人に囲まれ）：本人が番所に寄った後は先手の刃も半ば通す（着くまでは三倍のまま残す）
      rt.army.play('toki', { x: BANSHO.x + 10, z: BANSHO.z + 34 }, 0.9);
      rt.say('信吉隊の侍', '南から加勢が来る！　番所に火をかける間、防げ！', 2.8);
  };
  // 11/19 04:30 クラウド 長久手の持ち主：中学生 bot 0415 の段1 が158〜172秒（命が赤くなって番所の十四歩の外へ退くと、火付けも加勢との戦いも止まった）。
  //   着いて六十秒を過ぎたら、本人が番所を離れていても先手が加勢を退け火をかける（本人が戻るのを待たない）
  const late = !!F.banHelp && rt.t - F.banHelp > 60, here = near || late;
  if (near && !F.banHelp) { F.banHelp = rt.t; rt.after(8, help); }   // 11/18 23:40 せっかち bot ①の待ち：12→8秒
  // 12/12 10:40 UTC クラウド 長久手の持ち主（天王寺の関所 敵が少ない 40%）：着いて八秒を待たず、本人が番所の七十m に入ったら加勢を出す（番所の前で守りと加勢をまとめて迎える）
  //   12/12 12:00（同じ関所 少22%・①は少51%：物見を抜けてから番所まで百m 内の敵が十五人を割った）：百十五m に入れば出す
  if (K1212BAN && !F.banG2 && Math.hypot(P.x - BANSHO.x, P.z - BANSHO.z) < 115) help();
  if (F.banHelp && !F.banG2 && rt.t - F.banHelp > 3 && defending(F.banG) === 0) help();
  // 11/18 17:19 歴史好き bot 40秒（★★ 3回）：信吉隊の先手六人が番所の守りを三十歩内にして、移動の下知のまま足を止めた（隊の並びを待つ）。
  //   番所の三十二歩内に入ったら移動を打ち切り、その場から番所へ攻め掛からせる（行き先を待たない）
  if (!F.banFire && K.live(F.vanG) && F.vanG.order === 'move' && !F.vanG.march) {
    const c = F.vanG.center();
    if (Math.hypot(c.x - BANSHO.x, c.z - BANSHO.z) < 32) { F.vanG.order = 'attack'; F.vanG.dest = null; F.vanG.onArrive = null; F.vanG.seekRange = 30; }
  }
  if (K1212VAN && !F.banFire && K.live(F.vanG)) vanKeep(rt, K, F, P, dt);
  // 番所で加勢を迎え撃った時間だけ数える。残兵が柵や林で詰まっても、波を終えて退かせる。
  // 遠くで待つだけでは進まず、火付けも番所にいる間だけ行う（全戦共通の波の上限）。
  if (!F.banFire && here && F.banG2 && !F.banWithdraw) {
    F.banFight = (F.banFight || 0) + dt;
    // 11/18 22:27 せっかち bot 88秒（★★ 3回）：加勢が本人の三十歩の外で先手と揉み合う間、九十秒まで敵の無い番所で待った→ 本人の三十歩内に敵の無いまま十秒で、加勢も退かせて火付けへ
    F.banIdle = rt.army.nearestEnemy(rt.player.u, 30, (o) => !o.fleeing) ? 0 : (F.banIdle || 0) + dt;
    // 11/18 23:30 せっかち bot 87秒（★★）：本人の近くに敵の無い十秒＋火付け六秒＋次の段まで五秒半が続いた→ 五秒で退かせ、火付けは半ばから
    // 11/19 クラウド 長久手の持ち主：act bot 0108 の段1 が112秒（討ち取り1）＝加勢と先手が本人の三十歩内で揉み合う間 九十秒まで待った→ 四十五秒で退かせる
    if (F.banFight >= 24 || late || (F.banFight > 8 && F.banIdle > 5)) {   // 11/19 07:30 クラウド 長久手の持ち主：30→24秒（段1 が55〜100秒・一戦7分強）
      F.banWithdraw = true; F.banLit = Math.max(F.banLit || 0, 3);
      for (const g of [F.banG, F.banG2]) if (K.live(g)) {
        g.routed = true; g.order = 'retreat'; g.dest = { x: 170 * WD, z: 60 * WD }; g.aggro = 0;
      }
      rt.say('信吉隊の侍', '番所の守りが退く！　今のうちに火をかけよ！', 3);
    }
  }
  // 守りを退け、番所のそばで十秒かけて火を付ける。離れている間は進めない。
  // 逃げ出した守り手は退けたものとする。生存人数だけでは、逃走中の加勢を追って火付けが止まる。
  if (!F.banFire && near && defending(F.banG) <= 1 && defending(F.banG2) <= 1 && F.banG2) F.banLit = (F.banLit || 0) + dt;
  // 11/18 23:05 せっかち bot 84〜89秒（任務札が変わらず敵もいない）：守りが退いてから火付け十秒＋焼けて次の段まで十秒＝二十秒、敵の無い番所で待った
  //   → 火付けを六秒・焼けてから五秒半で白山林の段へ（声も詰める）
  if (!F.banFire && near && (F.banLit || 0) >= 6) {
    F.banFire = rt.t;
    // 12/19 08:45 UTC クラウド 長久手の持ち主：見張りの組（K1219NGM）を足した後、act bot --mobile 描かず 3遊びとも段3〜4（白山林〜檜ヶ根）で倒れた（346・368・460秒。?k1219ngm=0 の3遊びは 734・780・843秒 とも達成）。
    //   ①で受けた傷を負ったまま白山林へ入る（段の替わりの息つきは命の半ばまで）→番所を焼いた時に命を八割まで戻す（一太刀の重さ・敵の数は同じ）。?k1219ngm=0 で前
    if (K1219NGM) { const u = rt.player?.u; if (u?.alive && u.hp < u.maxHp * 0.8) u.hp = u.maxHp * 0.8; }
    for (const g of [F.banG, F.banG2, F.mihaG]) if (K.live(g)) { g.order = 'retreat'; g.dest = { x: 170 * WD, z: 60 * WD }; g.aggro = 0; }
    // 12/23 20:45 UTC 同（枝 hh の act bot 2030 の294秒・2036 の255秒）：段2〜3 の本人が退く番所の加勢を追って東の (196,−38) まで出て、徳川の東南・北東の備に囲まれ倒れた
    //   →退く番所の兵は着いたら去らせる（K1223HH・?k1223hh=0 で前）
    if (K1223HH) for (const g of [F.banG, F.banG2, F.mihaG]) if (K.live(g)) { g.seekRange = 0; g.focus = null; g.onArrive = (q) => { for (const u of [...q.units]) if (u.alive && !u.gone) rt.army.despawn(u); }; for (const u of g.units) if (u.alive && u.target === rt.player?.u) u.target = null; }
    // 12/23 20:30 UTC クラウド 長久手の持ち主（枝 hh の act bot 1934・1948 の二つが段2 白山林で囲まれ倒れ）：堀の手が物見を斬らなくなった分、物見の残りが
    //   aggro 20 のまま本人を追って白山林へ流れ込んでいた→番所を焼いたら物見の残りは本人の三十m より遠い者を去らせ、近い者は番所の守りと同じく東へ退く（遠くの退く兵を遊び手が追って東の備へ入らない・?k1223hh=0 で前）
    if (K1223HH && K.live(F.monoG)) { const g = F.monoG, Pu = rt.player?.u?.pos; for (const u of [...g.units]) if (u.alive && !u.gone && Pu && Math.hypot(u.pos.x - Pu.x, u.pos.z - Pu.z) > 30) rt.army.despawn(u); g.order = 'retreat'; g.dest = { x: 170 * WD, z: 60 * WD }; g.aggro = 0; g.seekRange = 0; g.focus = null; F._monoQuiet = false; for (const u of g.units) if (u.alive && u.target === rt.player?.u) u.target = null; }
    try {
      if (K1756B6) { rt.world.addFire(BAN_HUT.x, BAN_HUT.z, { size: 3.6, h: 3.0, blackSmoke: true }); rt.world.addFire(BAN_HUT.x - 2, BAN_HUT.z - 2, { size: 2.0, h: 0.5 }); }
      else { rt.world.addFire(BANSHO.x, BANSHO.z, { size: 2.6, h: 0.4, blackSmoke: true }); rt.world.addFire(BANSHO.x + 4, BANSHO.z - 2, { size: 1.8, h: 0.3 }); }
    } catch (e) { /* 火 */ }
    rt.award((t) => t.side.push('三河への道の徳川の番所を焼いた'), '徳川の番所を焼いた');
    rt.say('信吉隊の侍', '番所は焼けた。……家康の兵はおらなんだな', 2.3);
    rt.after(2.4, () => { if (!stopped(rt) && F.stage === 0.5) rt.say('三好信吉', 'よし、陣へ戻れ。白山林で飯にいたす', 2.6); });
    if (K.live(F.vanG)) {
      // 帰陣の下知の後は残兵を追わず、白山林へ駆ける。番所での狙いを残すと途中で斬り合いに止まる。
      const g = F.vanG;
      g.noAI = true; g.march = true; g.aggro = 2; g.seekRange = 4;
      g.order = 'move'; g.dest = { x: K.CAMP.x + 10, z: K.CAMP.z + 8 };
      for (const u of g.units) if (u.alive && !u.gone) { u.target = null; u.watch = null; u.moveTo = null; }
      g.onArrive = (q) => { q.march = false; q.order = 'hold'; q.aggro = 12; q.seekRange = 20; };
    }
    // 焼いた直後、白山林の陣の後ろの林から徳川勢が現れる（家康は小牧を出ていた。陣と分断される）
    rt.after(4.6, () => { if (!stopped(rt) && F.stage === 0.5) rt.say('物見', '徳川勢じゃ！　白山林の後ろの東の林から来るぞ！　陣へ戻れ！', 3); });
    // 敗北後の待ち時間に、白山林の奇襲を始め直さない。
    rt.after(5.5, () => { if (!stopped(rt) && F.stage === 0.5) K.next(); });
  }
}

// 先手を本人に付けて歩かせ、道の物見と斬り合わせる（12/12 19:30・上の K1212VAN）
function vanKeep(rt, K, F, P, dt) {
  const g = F.vanG;
  if ((F.vanKeepT = (F.vanKeepT || 0) - dt) > 0) return;
  F.vanKeepT = 0.5;
  const c = g.center();
  const mono = K.live(F.monoG) ? F.monoG.units.filter((u) => u.alive && !u.gone && !u.fleeing).length : 0;
  if (mono > 1 && g.order !== 'attack') {
    const m = F.monoG.center();   // 本人が物見に当たれば、七十m 内の先手も駆け付ける
    if (Math.hypot(c.x - m.x, c.z - m.z) < 35 || (Math.hypot(P.x - m.x, P.z - m.z) < 30 && Math.hypot(c.x - m.x, c.z - m.z) < 70)) { g.order = 'attack'; g.seekRange = 30; g._vanMono = true; return; }
  }
  if (g._vanMono && mono <= 1) { g._vanMono = false; g.order = 'move'; g.seekRange = 20; g.dest = { x: BANSHO.x - 6, z: BANSHO.z - 4 }; g.onArrive = (q) => { q.order = 'attack'; }; }
  if (g.order !== 'move' || g._vanMono) return;
  // 本人より二十五m 遅れ、本人の方が番所に近い時は、本人の脇（番所の方へ四m）を行き先にする
  const dP = Math.hypot(P.x - BANSHO.x, P.z - BANSHO.z), dG = Math.hypot(c.x - BANSHO.x, c.z - BANSHO.z);
  if (Math.hypot(c.x - P.x, c.z - P.z) > 25 && dP < dG && dP > 40) {
    const k = 4 / Math.max(1, dP);
    g.dest = { x: P.x + (BANSHO.x - P.x) * k, z: P.z + (BANSHO.z - P.z) * k };
  } else if (dP <= 40 || Math.hypot(c.x - P.x, c.z - P.z) < 12) g.dest = { x: BANSHO.x - 6, z: BANSHO.z - 4 };
}
