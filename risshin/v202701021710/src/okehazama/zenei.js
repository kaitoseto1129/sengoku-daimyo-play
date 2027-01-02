// ======================================================================
// 桶狭間 4〜6分：雨宿りの今川の鉄砲衆（谷の出口の林）
//   『信長公記』：石氷を投げ打つような急な雨が今川の顔へ吹きつけ、大木も倒れた。織田勢は雨に紛れて山際へ寄せた。
//   谷の出口で雨を待つ間、物見を迎え討った後に、西の林で雨を避けてうずくまる今川の鉄砲衆（二組）が見つかる。
//   火縄は濡れて撃てない（鉄砲は撃たせない）。組と一緒に林へ寄って討つ。崩れたら旗へ戻り、雨が上がるのを待つ（本体の雨待ち）。
//   一分四十秒で決まらなければ、鉄砲衆は雨の中を山の方へ退く（物語は進む）。
// ======================================================================
import { sfx } from '../audio.js';
import { ownTask } from '../k1489_task.js';
import { realCapOf } from '../device_tier.js';
import { seenSpot } from '../spawn_sight.js';
const K1211 = !(typeof location !== 'undefined' && /[?&]k1211oke=0(&|$)/.test(location.search));
import { SH, shPos } from './side.js';   // K661：i10（今川の側）は元の本人の代わりの所で見る
import { isTouch } from '../touch.js';   // 11/30 クラウドす K659：携帯だけ雨宿りの波の人数を絞る（本物の兵の上限250）

// 11/30 17時 クラウドす K659（描かずの数え：待ちの段 60秒 249→65秒 262＝この波が上限の上に湧く。周りは百m 内で外せる組が無い）：
//   携帯は、湧く時の生きた本物の兵を数え、250 を越えない分だけ足軽を出す（一組 lo 人は残す）。パソコンは今まで通り
const room = (rt, want, lo) => { if (!isTouch) return want; let n = 0; for (const u of rt.army.units) if (u.alive && !u.gone) n++; return Math.max(lo, Math.min(want, Math.floor((246 - n) / 2))); };
const ready = (u) => !!u && u.alive && !u.gone && !u.fleeing && !u.woundOut && !u.noTarget;
const live = (g) => g && !g.routed && g.units.some(ready);

export function tick(rt) {
  const F = rt.flags, v = F.o15, C = v.C;
  if (v.zeneiDone || rt.over || F.ending) return;
  if (!v.zeneiT) {
    if (rt.phase !== 'wait' || F.waitBegan == null) return;
    F.waitReadyAt = Infinity;   // 雨待ちに入ったら、鉄砲衆を討つまで雨は止まない
    if (!F.scoutStarted) return;
    const left = (F.road?.[0]?.units || []).filter(ready).length;
    if (left > 2 && rt.t - F.waitBegan < 10) return;   // 11/12 司令塔：最初の斬り合い60秒・かかれの下知を早く（32→10秒）
    start(rt, C);
    return;
  }
  const t = rt.t - v.zeneiT;
  // 二十秒後の後続も迎えてから、鉄砲衆を破ったと判定する。
  // kaito_play_1211 十七：二十五秒で鉄砲衆が残っていても勝手に済んでいた。本人が組と討ち崩すまで続け、九十秒を過ぎた時だけ雨の中へ退かせる（?k1211oke=0 で前）
  const cap = K1211 ? 90 : 25;
  if (!SH.flip && !ownTask(rt, 'zenei', 2, v.zeneiGs)) return;   // K1489：本人が討つまで済まない（k1489_task.js・?k1489=0 で前）
  if (!v.zeneiGs.some(live) && t > 10 || t > cap) done(rt, C, t > cap);
}

// 12/15 kaito「突然敵が生まれるのはやめて、ちゃんと布陣図通りに布陣」：雨宿りの鉄砲衆（二組＋奥の一組）は開戦の時から林に伏せておく（動かず・撃たず・狙われない）。
//   雨待ちで見つかった時（start）に起こす。?k1214edge=0 で前（見つかった時に組む）
const PRE = !(typeof location !== 'undefined' && /[?&]k1214edge=0/.test(location.search));
const ZSPOTS = [[-36, -52, 0.6], [-44, -38, 0.9]];
// K1756-87（b2）：前もって伏せた鉄砲衆は後から出す鉄砲が兵の上限で削られ、組頭一人だけになって鉄砲衆に見えなかった。書いた人数は立てて、削りからも外す。?k1756b2=0 で前
const KEEPZ = /[?&]k1756b2=0(&|$)/.test(globalThis.location?.search || '') ? {} : { capKeep: 5, capKeepWait: true, noMemCut: true, noSleepFar: true };
function mkZ(rt, C, x, z, f, o, list) {
  return C.enemyGroup(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '今川の鉄砲衆', anchor: C.fieldPoint(x, z), facing: f + C.FIELD_TURN,
    formation: 'line', width: 4, dmgMult: 0.45, fleeDir: C.fieldVector(-0.4, -1), ...KEEPZ, ...o }, list);
}
export function preStand(rt, C) {
  const v = rt.flags.o15; if (!PRE || !v || v.zeneiPre) return;
  let real = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) real++;
  // 本物の兵の枠に余りの無い時（携帯・兵の多い戦）は、組頭だけを本物で伏せ、残りは軽い覚え（遠くは軽く・近くで本物の決まり）にして、見つかった時に同じ所で本物にする
  const lite = real + 18 > realCapOf(rt.def) - 30;
  const mk = (x, z, f, o, list) => { const g = mkZ(rt, C, x, z, f, o, lite ? list.slice(0, 1) : list); if (lite) g._preRest = list.slice(1); return g; };
  v.zeneiPre = ZSPOTS.map(([x, z, f]) => mk(x, z, f, { morale: 55, aggro: 0, seekRange: 0, ambush: true, noAI: true }, [{ type: 'samurai', n: 1 }, { type: 'gun', n: isTouch ? 4 : 5 }]));
  v.zeneiPre2 = mk(-50, -58, 0.7, { morale: 60, aggro: 0, seekRange: 0, ambush: true, noAI: true }, [{ type: 'samurai', n: 1 }, { type: 'gun', n: 4 }, ...(isTouch ? [] : [{ type: 'ashigaru', n: 2 }])]);
  for (const g of [...v.zeneiPre, v.zeneiPre2]) { g.fire = false; g.holdFire = true; for (const u of g.units) u.noTarget = true; }
}
// 1/02 クラウドせ（root_soldiers_1227.md 十四回目の根・kaito 12/15「突然敵が生まれるのはやめて」）：lite の残り（g._preRest）は見つかった時（wakeZ）に
//   本人の 27〜43m・画面の中へ一コマにまとめて湧いていた（AB_SEED=7 描かず 90 秒 湧き 7〜8）。残りは持ち場が画面に映らない時（霧の奥・カメラの外）だけ、
//   本物の枠に空きができた時に同じ所へ伏せ足す（一秒に一度見る）。起こした後も映っている間は立てず、映らなくなった時に足す。?k0102zf=0 で前
const ZFILL = !/[?&]k0102zf=0(&|$)/.test(globalThis.location?.search || '');
const restN = (r) => r.reduce((s, x) => s + x.n, 0);
function restIn(rt, g) {
  const r = g._preRest; g._preRest = null; g._swapIn = true;
  rt.army.queueSpawn(g, r, () => { const woke = !g.noAI; for (const u of g.units) { u.noTarget = !woke; if (g.ambush) u._crouch = true; } });
}
export function fillRest(rt) {
  const v = rt.flags.o15; if (!ZFILL || !v || !v.zeneiPre || v.zeneiDone || rt.over) return;
  const t = rt.t || 0; if (t < (v._zfT || 0)) return; v._zfT = t + 1;
  let real = -1;
  for (const g of [...v.zeneiPre, v.zeneiPre2]) {
    if (!g || !g._preRest || g.routed || !g.units.some((u) => u.alive && !u.gone)) continue;
    const a = g.center ? g.center() : g.anchor; if (!a || seenSpot(rt, a.x, a.z, 8)) continue;
    if (real < 0) { real = rt.army.pendingSpawn || 0; for (const u of rt.army.units) if (u.alive && !u.gone && !u.isStruct) real++; }
    const n = restN(g._preRest); if (real + n > realCapOf(rt.def) - 30) continue;
    real += n; restIn(rt, g);
  }
}
function wakeZ(g, aggro, seek, rt) {
  if (g._preRest && rt && !ZFILL) { g._swapIn = true; const r = g._preRest; g._preRest = null; rt.army.queueSpawn(g, r, () => { for (const u of g.units) { u.noTarget = false; if (g.ambush) u._crouch = true; } }); }
  if (g._preRest && rt && ZFILL) {
    const a = g.center ? g.center() : g.anchor;
    if (a && !seenSpot(rt, a.x, a.z, 8)) restIn(rt, g);
    else { const r = g._preRest; g._preRest = null; g.ambush = false; rt.army.queueSpawn(g, r, () => { for (const u of g.units) u.noTarget = false; }); }   // 映っている時は伏せを解いて足す＝spawn_hide.js が画面の外から組へ歩かせる（その場には湧かない）
  }
  g.noAI = false; g.holdFire = false; g.aggro = aggro; g.seekRange = seek;
  for (const u of g.units) u.noTarget = false;
  return g;
}

function start(rt, C) {
  const F = rt.flags, v = F.o15;
  v.zeneiT = rt.t; v.ph = 'zenei';
  F.waitReadyAt = Infinity;   // 鉄砲衆を討つまで、雨は止まない（本体の雨待ちを止める）
  const has = (g) => g && !g.routed && g.units.some((u) => u.alive && !u.gone);
  const pre = (v.zeneiPre || []).filter(has);
  v.zeneiGs = pre.length ? pre.map((g) => { wakeZ(g, 6, 10, rt); g.fire = false; F.enemies?.push(g); return g; }) : [[-36, -52, 0.6], [-44, -38, 0.9]].map(([x, z, f]) => {
    const g = C.enemyGroup(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '今川の鉄砲衆', anchor: C.fieldPoint(x, z), facing: f + C.FIELD_TURN,
      formation: 'line', width: 4, morale: 55, aggro: 6, seekRange: 10, dmgMult: 0.45, fleeDir: C.fieldVector(-0.4, -1), ambush: true, ...KEEPZ },
    [{ type: 'samurai', n: 1 }, { type: 'gun', n: isTouch ? 4 : 5 }]);
    g.fire = false;   // 火縄が濡れて撃てない
    F.enemies?.push(g);
    return g;
  });
  // 二十秒の後、林の奥からもう一組（雨宿りの陣は一つでない）
  rt.after(20, () => {
    if (v.zeneiDone || rt.over || F.ending) return;
    if (v.zeneiPre2 && !v.zeneiPre2.routed && v.zeneiPre2.units.some((u) => u.alive && !u.gone)) { const g = wakeZ(v.zeneiPre2, 12, 22, rt); g.ambush = false; for (const u of g.units) u._crouch = false; g.fire = false; g.order = 'attack'; F.enemies?.push(g); v.zeneiGs.push(g); rt.say('組頭 源八', '奥にもう一組おるぞ！　逃がすな！', 2.8); return; }
    const g = C.enemyGroup(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '今川の鉄砲衆', anchor: C.fieldPoint(-50, -58), facing: 0.7 + C.FIELD_TURN,
      formation: 'line', width: 4, morale: 60, aggro: 12, seekRange: 22, dmgMult: 0.45, fleeDir: C.fieldVector(-0.4, -1), ...KEEPZ }, [{ type: 'samurai', n: 1 }, { type: 'gun', n: 4 }, ...(isTouch ? [] : [{ type: 'ashigaru', n: 2 }])]);
    g.fire = false; g.order = 'attack'; F.enemies?.push(g); v.zeneiGs.push(g);
    rt.say('組頭 源八', '奥にもう一組おるぞ！　逃がすな！', 2.8);
  });
  // 11/12 手応え（桶狭間の中盤が薄い・突撃が見えない）：敵は鉄砲衆の十数人だけで、本人の前へ押し寄せる塊が無かった。
  //   雨に紛れて、林の奥から今川の先手の槍組が二つ一度に出て押し寄せ、織田の馬廻の騎馬が本人の見える所を横切って突っ込む。
  rt.after(9, () => surge(rt, C));
  sfx('thunder', 0.8);
  rt.after(1, () => rt.say('弥七', '組頭、西に今川の鉄砲衆が雨を避けてうずくまっておる！', 3.4));
  rt.after(4.6, () => rt.say('組頭 源八', '雨宿りで隙ができたぞ。寄って鉄砲衆を突け！', 3.6));
  // 組も一緒に林へ寄せる
  const H = rt.hostGroup;
  if (H && !H.routed) { H.order = 'attack'; H.seekRange = 34; H.aggro = 14; H.focus = v.zeneiGs[0].units.find(ready) || null; }
}

function surge(rt, C) {
  const F = rt.flags, v = F.o15;
  if (v.zeneiDone || rt.over || F.ending || !rt.player.u.alive) return;
  const P = shPos(rt);
  // 敵：林の奥の二方向から槍組が一度に出る（鉄砲衆の後ろ）
  const nY = room(rt, 8, 3) - 1;   // 二組とも同じ数（足軽の数＝一組の数から組頭の侍一人を引く。二秒半後の馬廻四騎の分は 246 で空ける）
  for (const [x, z] of [[-64, -62], [-58, -26]]) {
    const a = C.fieldPoint(x, z);
    const g = C.enemyGroup(rt, { fixed: true, noGuard: true, faction: 'imagawa', name: '今川の先手の槍組', anchor: a, facing: Math.atan2(P.x - a.x, P.z - a.z),
      formation: 'yari', spacing: 1.4, width: 6, morale: 70, aggro: 26, seekRange: 55, dmgMult: 0.5, fleeDir: C.fieldVector(-0.4, -1) },
    [{ type: 'samurai', n: 1 }, { type: 'ashigaru', n: isTouch ? nY : 11 }]);   // 11/30 クラウドす K659：携帯は七人（待ちの段 283＝上限越えの元の波）
    g.order = 'attack'; F.enemies?.push(g); v.zeneiGs.push(g);
  }
  rt.say('組頭 源八', '奥から槍が出てきたぞ！　組を固めよ！', 2.8);
  // 味方：馬廻の騎馬が、本人の後ろから林の鉄砲衆の方へ横切って突っ込む
  rt.after(2.5, () => {
    if (v.zeneiDone || rt.over || F.ending) return;
    const T = C.fieldPoint(-44, -38), dx = T.x - P.x, dz = T.z - P.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    const a = { x: P.x - ux * 42 - uz * 12, z: P.z - uz * 42 + ux * 12 };   // 味方の厚い所（占められた場）から離れて出す（場所を探して三十m飛ぶのを防ぐ）
    const g = C.allyGroup(rt, { fixed: true, name: '織田の馬廻', anchor: a, facing: Math.atan2(ux, uz), formation: 'line', width: 6, order: 'attack', aggro: 40, seekRange: 70, morale: 100 },
      [{ type: 'cavalry', n: isTouch ? 4 : 6, o: { horse: true } }]);
    g.order = 'attack'; g.noRout = true;
    rt.say('弥七', '馬廻が突っ込む！　続け！', 2.6);
  });
}

function done(rt, C, late) {
  const F = rt.flags, v = F.o15;
  if (v.zeneiDone) return;
  v.zeneiDone = true; v.ph = null;
  for (const g of v.zeneiGs) if (live(g)) { g.order = 'retreat'; g.noRout = false; g.morale = 0; g.fleeSet = true; g.fleeDir = C.fieldVector(0.3, -1); }
  rt.say('組頭 源八', late ? (K1211 ? '鉄砲衆は山へ退いた。旗へ戻れ、すぐ攻めるぞ' : '鉄砲衆は山へ退いた。旗へ戻り、殿の下知を待て') : (K1211 ? '鉄砲衆が逃げたぞ。旗へ戻れ、すぐ攻めるぞ' : '鉄砲衆が逃げたぞ。旗へ戻り、殿の下知を待て'), 3.6);
  if (!late) rt.award((t) => t.side.push('雨に紛れて今川の鉄砲衆を討った'), '雨に紛れて今川の鉄砲衆を討った');
  const H = rt.hostGroup;
  if (H && !H.routed) { H.order = 'hold'; H.focus = null; H.aggro = 7; }
  F.waitReadyAt = rt.t + C.RAIN_WAIT + 1;
  rt.after(16, () => { for (const g of v.zeneiGs) for (const u of g.units) if (u.alive && !u.gone && u.fleeing && Math.hypot(u.pos.x - rt.player.u.pos.x, u.pos.z - rt.player.u.pos.z) > 40) rt.army.despawn(u); });
}

export function target(rt) {
  const v = rt.flags.o15, P = shPos(rt);
  let best = null, bd = Infinity;
  for (const g of v.zeneiGs || []) for (const u of g.units) {
    if (!ready(u)) continue;
    const d = (u.pos.x - P.x) ** 2 + (u.pos.z - P.z) ** 2;
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}
export function pin(rt) {
  const u = target(rt);
  if (!u) return null;
  // 近い戦いでも、次に進む場所のピンを残す。
  return { x: u.pos.x, z: u.pos.z, r: 6, hide: 6, key: 'o15-zenei', always: true, area: true };
}
