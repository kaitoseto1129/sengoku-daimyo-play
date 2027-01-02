// 任務の行き先と目当ての敵を決める所（mission_pin.js から分けた。中身は同じ。描くのは mission_pin.js）
//   target(rt)：今の行き先 { x, z, r, unit, ... }。markedEnemy(rt)：戦が指した相手。updateEnemyTarget：目当ての一人の白ふちの刀
import { VIEW, safeInsets } from './viewport.js';
const K1305P = typeof location === 'undefined' || !/[?&]k1305=0\b/.test(location.search);   // K1305：締めの余韻にピンを立てない
import { onBattleExit } from './f63_leak.js';
import { wallPinVia } from './pin_via.js';
import { MAWARI, mawariPin, yurePin } from './pin_mawari.js';
import { onF84Exit } from './f84_leak.js';
import { currentObjective, missionWaitReached, missionFollowTarget } from './mission_guide.js';
import { cameraWallBlocked, inouSignHeight } from './battle_sight.js';
import * as THREE from 'three';
import { weatherSight, weatherSees } from './weather_gameplay.js';
import { groundAt } from './floors.js';
import { jikanPin, jikanTask } from './k780_jikan.js';
import { K1348 } from './mission_icons.js';
// 行き先の点と向き（描く側 mission_pin.js と使い回す）
const K1212_3 = typeof location === 'undefined' || !/[?&]k1212_3=0/.test(location.search);
export const goalPoint = new THREE.Vector3();
export const goalDirection = new THREE.Vector3();

export const pinGuideOn = (rt) => !!rt && !rt.def.town && (!rt.def.dojo || rt.def.missionStyle === 'practice' || rt.def.missionSingleLine);

const tmp = { x: 0, z: 0, r: 6 };
onF84Exit(() => { tmp.unit = null; });   // 12/23 F84（?f84leak=1 の時だけ呼ばれる）：控えの tmp.unit（最後に追った人）→ 組の onArrive（march_open.js）→ 前の戦（Battle）が残った（山中城の一回の流しのヒープの写し）。次のピンの見直しで必ず書き直す
export function missionTarget(rt, raw) { return target(rt, raw); }   // raw：共通の知らせの印（rt.ncPin）を見ない（k780 の見立て）
// 12/14 kaito（関ヶ原⑤「宇喜多先手前へ着いても野は空っぽ」・全戦共通）：敵と戦う任務の間は、ピンの先に敵の備が必ず居るようにする。
//   ピンの 50m 内に敵が一人も居なければ、ピンの近く（無ければ本人の近く）の、崩れていない敵の備の真ん中へピンを移す。
//   半秒ごとに見直す（毎コマ全員をたどらない）。人を追うピン・味方へのピン・門・火付け・守り・手当て・道筋のピンは触らない。?k1214pin=0 で前
const K1214PIN = typeof location === 'undefined' || !/[?&]k1214pin=0/.test(location.search);
export const COMBAT_TASK = /押し崩|追い返|追い払|討ち|崩せ|突き崩|討て|討ち取|倒せ|攻め|攻めよ|斬り込|打ち破|撃ち破|押し返|蹴散|追い散|迎え撃|かかれ|掛かれ|破れ|を退け(?:ろ|よ|る)/;
const QUIET_TASK = /退け(?!よ)|退き|逃げ|落ち延|運べ|届け|守れ|守り|待て|合流|話せ|忍/;
const fixPin = { x: 0, z: 0 };
const pinOut = {};
const dwell = { rt: null, text: '', x: 0, z: 0, t: -1, go: false };
const pinFix = { rt: null, at: -1, key: '', moved: null, near: 0, g: null, u: null, px: 0, pz: 0 };
(globalThis.__f56leakHooks ||= []).push((b) => { if (pinFix.rt === b) { pinFix.rt = null; pinFix.moved = null; pinFix.at = -1; pinFix.g = null; pinFix.u = null; } if (land.rt === b) land.rt = null; if (turn.rt === b) { turn.rt = null; turn.next = null; } if (dwell.rt === b) dwell.rt = null; });   // 12/19 F56（?f56leak=1 の時だけ）：前の戦を掴まない
// 12/24 F51（?f51leak=1 の時だけ）：控えの pinOut（最後に置き直したピンの写し）が marker を持ち、marker.pos の閉じ包み（battle.js の mark）から前の戦（Battle）が残った。
//   iPhone の見なしで d11→小谷→稲葉山を勝ちで締めて題へ戻した後の写しで、根からの道はこれ一本（この包みの閉じた関数を __f56leakHooks が持つ）。次の置き直しで必ず消して書き直す控えなので空にする
const F51LEAK = typeof location !== 'undefined' && !/[?&]f51leak=0(&|$)/.test(location.search);
if (F51LEAK) (globalThis.__f51leakHooks ||= []).push(() => { for (const k in pinOut) delete pinOut[k]; });
onBattleExit(() => { ogp.rt = null; ogp.out = null; ogp.g = null; pinFix.g = null; pinFix.u = null; mukiH.rt = null; mukiH.u = null; for (const k in mukiOut) delete mukiOut[k]; land.rt = null; dwell.rt = null; turn.rt = null; turn.next = null; });   // 12/19 F63（?f63leak=1）：下の ogp も前の戦（rt）を掴んでいた（pinFix は上の F56 の手が放す）
export function combatTask(rt) {
  const o = currentObjective(rt);
  const t = o?.text || '';
  return !!t && COMBAT_TASK.test(t) && !QUIET_TASK.test(t.replace(/を退け/g, ''));
}
// 戦う任務のピンの 50m 内の敵の数（front_audit.mjs が測る）。戦う任務でなければ -1
export function pinFoeCount(rt, p = rawTarget(rt)) {
  if (!p || !combatTask(rt)) return -1;
  const me = rt.player?.u; let n = 0;
  rt.army?.forNear?.(p.x, p.z, 50, (o) => { if (o.alive && me && o.team !== me.team && !o.isStruct && !o.civ && !o.fleeing && !o.gone) n++; });
  return n;
}
// 12/29 T12（K1226k「行き先に敵がいない」）：戦う任務の行き先が道筋の点（route）の時は、着いた後も任務が続く間ずっと空の所を指していた（金ヶ崎「峠道で朝倉勢を押し返せ」65 秒・敵は 56〜88m 先）。
//   点の 25m 内に四秒居ても点も任務も替わらず、50m 内に敵が一人も居ない時だけ、下の決まり（敵の備へ印を移す）に入れる。通り道の途中の点・話や火付けの点は前のまま。?t12michi=0 で前
const T12MICHI = typeof location === 'undefined' || !/[?&]t12michi=0(&|$)/.test(location.search);
const stay = { rt: null, text: '', x: 0, z: 0, t: -1, go: false };
onBattleExit(() => { stay.rt = null; });
function routeStay(rt, p) {
  const me = rt.player?.u; if (!T12MICHI || !me || p.unit || !combatTask(rt)) return false;
  const now = rt.t || 0, text = currentObjective(rt)?.text || '', S = stay;
  if (S.rt !== rt || S.text !== text || now < S.t || Math.hypot(p.x - S.x, p.z - S.z) > 6) { S.rt = rt; S.text = text; S.x = p.x; S.z = p.z; S.t = -1; S.go = false; }
  if (S.go) return true;
  if (Math.hypot(p.x - me.pos.x, p.z - me.pos.z) >= 25) { S.t = -1; return false; }
  if (S.t < 0) S.t = now;
  if (now - S.t > 4 && pinFoeCount(rt, p) === 0) S.go = true;
  return S.go;
}
// K1756-65（12/29）：段の務めが「討つ」なのに任務の字が「砦を取れ」などで上の語に当たらない段（長島の堤の先）は、敵の居ない印の上に立ったまま三百秒進まなかった。
//   字でなく段の務め（fight・着いた後の伏兵）を見て、印に四秒立っても討ち足りていなければ残る敵を指す
function dpNeed(rt) { const D = rt.flags?.dp, C = D?.on && D.cur; return !!(MAWARI && C?.k89 && !C.k89.ok && (C.s?.kind === 'fight' || C.s?.kind === 'move' && C.arr && C.groups?.length)); }
// K1756-65（12/29）：行き先に敵が居ず敵の備へ印を移した後、本人が動くたびに戦の側の印が「家をよける角（route）」と「行き先」に入れ替わり、角の時だけ印が元へ戻って一秒に三度 往復した（有岡の本丸の口 59 回）。
//   同じ任務の間、移した先の備が残っている限り、角の印の時もその備を指し続ける（塀・家をよける道は pin_mawari.js が指す）
const fixHold = { rt: null, g: null, u: null, text: '' };
onBattleExit(() => { fixHold.rt = null; fixHold.g = null; fixHold.u = null; });
const foeOk = (u) => !!u && u.alive && !u.fleeing && !u.gone && !u.isStruct && !u.perch;
function heldPin(rt, p) {
  const H = fixHold; if (!MAWARI || H.rt !== rt || !p?.route || !H.g?.count || H.g.routed || H.text !== (currentObjective(rt)?.text || '')) return null;
  if (!foeOk(H.u)) H.u = H.g.units.find(foeOk); if (!H.u) return null;
  for (const k in pinOut) delete pinOut[k];
  Object.assign(pinOut, p); pinOut.x = H.u.pos.x; pinOut.z = H.u.pos.z; pinOut.y = undefined; pinOut.unit = null; pinOut.route = pinOut.waiting = pinOut.arrived = false; pinOut.r = 10; pinOut.k1214 = true;
  return pinOut;
}
function enemyPin(rt, p) { return heldPin(rt, p) || enemyPin0(rt, p); }
function enemyPin0(rt, p) {
  if (!K1214PIN || !p || p === rt.userDest || p.follow || p.footRing || p.fire || p.gate || p.defend || p.treatment || (p.route && !routeStay(rt, p)) || p.passage || !Number.isFinite(p.x)) return p;
  if (p.unit && p.unit.alive && p.unit.team !== rt.player?.u?.team) return p;
  const now = rt.t || 0;
  if (pinFix.rt !== rt || now - pinFix.at >= 0.5 || now < pinFix.at) {
    // K1348：指している備を半秒ごとに選び直すと、同じくらいの近さの二つの備の間で矢印が行き来した。元の行き先が替わるまでは、
    //   その備が崩れるか、別の備がはっきり近く（六割より内）なるまで同じ備を指し続ける
    const same = K1348 && pinFix.rt === rt && pinFix.moved && Math.hypot(p.x - pinFix.px, p.z - pinFix.pz) < 12;
    const keep = same ? pinFix.g : null, keepU = same ? pinFix.u : null;
    pinFix.rt = rt; pinFix.at = now; pinFix.moved = null; pinFix.g = null; pinFix.u = null;
    const byText = combatTask(rt);
    if (byText || dpNeed(rt)) {
      const n = byText ? pinFoeCount(rt, p) : 99;
      pinFix.near = n;
      // K1348（遊んだ人の声 P26「輪に入っても進まない」）：敵を追い払う・討つ任務で、持ち場の輪に四秒立っても任務が替わらない時は、
      //   空の持ち場を指し続けず、残っている敵の備へ印を移す（次に行く所が分かる）。守る持ち場・待つ持ち場（waiting）は動かさない
      const text = currentObjective(rt)?.text || '', D = dwell, mp = rt.player.u.pos;
      if (D.rt !== rt || D.text !== text || Math.hypot(p.x - D.x, p.z - D.z) > 6) { D.rt = rt; D.text = text; D.x = p.x; D.z = p.z; D.t = -1; D.go = false; }
      if (K1348 && !D.go && !p.waiting && (!p.arrived || !byText) && !p.defend && !p.post) {
        if (Math.hypot(p.x - mp.x, p.z - mp.z) < Math.max(3, p.r ?? 6)) { if (D.t < 0) D.t = now; else if (now - D.t > 4) D.go = true; } else D.t = -1;
      }
      if ((n === 0 || (keep && n < 4) || D.go) && !(K1348 && /持ち場へ戻/.test(text)) && !(MUKI && /(槍|列)を(そろえ|揃え)|列に並/.test(text) && !/止めよ|討て|破れ/.test(text))) {   // 「持ち場へ戻れ」の間は敵へ移さない（三方ヶ原：戻る途中で矢印が七十m 北の騎馬へ跳ねた）
        const me = rt.player.u; let best = null, bs = Infinity;
        for (const g of rt.army?.groups || []) {
          if (g.team === me.team || !g.count || g.routed || g.hidden || g.civ || g.people || (g.ambush && !g._ai?.ambushDone)) continue;
          if (MAWARI && g.interiorHold) continue;   // K1756-65：櫓・館の中と上の守り（perch）へは移さない（下から刃が届かず、箕作の大手の物見櫓の下で二百秒 待たされた）
          let x = 0, z = 0, k = 0;
          for (const u of g.units) if (u.alive && !u.fleeing && !u.isStruct && !u.gone && !(MAWARI && u.perch)) { x += u.pos.x; z += u.pos.z; k++; }
          if (k < 2) continue;
          x /= k; z /= k;
          const d = (Math.hypot(x - p.x, z - p.z) + 0.3 * Math.hypot(x - me.pos.x, z - me.pos.z)) * (g === keep ? 0.6 : 1);
          if (!byText && (Math.hypot(x - p.x, z - p.z) > 45 || !rt.flags.dp?.cur?.groups?.includes(g))) continue;   // 段の務めだけで移す時は、その段の敵で持ち場の 45m 内に限る（有岡の辻から百m 先の木戸の向こう・長島の川の向こうへ連れて行かれた）
          if (d < bs) { bs = d; best = { x, z, g }; }
        }
        // 散らばった備の真ん中は空いている事がある：真ん中に一番近い兵の所へ立てる（ピンの 50m 内に必ず敵が居る）
        if (best) {
          let u0 = null, ud = Infinity;
          for (const u of best.g.units) if (u.alive && !u.fleeing && !u.isStruct && !u.gone && !(MAWARI && u.perch)) { const d = (u.pos.x - best.x) ** 2 + (u.pos.z - best.z) ** 2; if (d < ud) { ud = d; u0 = u; } }
          if (best.g === keep && keepU?.alive && !keepU.fleeing && !keepU.gone && Math.hypot(keepU.pos.x - best.x, keepU.pos.z - best.z) < 18) u0 = keepU;
          if (u0) { fixPin.x = u0.pos.x; fixPin.z = u0.pos.z; pinFix.moved = fixPin; pinFix.g = best.g; pinFix.u = u0; pinFix.px = p.x; pinFix.pz = p.z; }
        }
      }
    }
  }
  if (!pinFix.moved) { if (!p.route) fixHold.rt = null; return p; }
  if (pinFix.g) { fixHold.rt = rt; fixHold.g = pinFix.g; fixHold.u = pinFix.u; fixHold.text = currentObjective(rt)?.text || ''; }
  // 戦の定義が返した物は書き換えず、写しへ置き直す
  for (const k in pinOut) delete pinOut[k];
  Object.assign(pinOut, p);
  pinOut.x = pinFix.moved.x; pinOut.z = pinFix.moved.z; pinOut.y = undefined; pinOut.unit = null; pinOut.waiting = false; pinOut.arrived = false; if (T12MICHI) pinOut.route = false;
  pinOut.r = Math.max(10, Math.min(p.r || 6, 14)); pinOut.k1214 = true;
  return pinOut;
}
// K1848（12/30・aimi「何をすればいいかすぐわかるか」）：討つ・退ける任務の間に、戦の決めるピンが空（null）で返ると、▼がどこにも出なかった（田野の崖道・鳥取の柵など）。
//   その間だけ、段の敵の隊（無ければ 120m 内の敵の備）のうち本人に一番近い隊の兵を指す。指した隊が残る間は替えない。半秒ごとに見直す。?k1848p=0 で前
const K1848P = typeof location === 'undefined' || !/[?&]k1848p=0(&|$)/.test(location.search);
const FOE_WORD = /討|斬|崩せ|崩し|破れ|を退けよ|払え|迎え撃|止めよ|押し返|追い立て/;
const fb = { rt: null, at: -1, g: null, u: null, out: null };
onBattleExit(() => { fb.rt = null; fb.g = null; fb.u = null; });
function foeFallback(rt) {
  const me = rt.player?.u;
  if (!K1848P || !me || !me.alive || rt.over || rt.flags?.ending || rt.def.town || rt.def.dojo) return null;
  const now = rt.t || 0;
  if (fb.rt === rt && now >= fb.at && now - fb.at < 0.5) { if (!fb.out || !foeOk(fb.u)) return null; fb.out.x = fb.u.pos.x; fb.out.z = fb.u.pos.z; return fb.out; }
  const keep = fb.rt === rt ? fb.g : null;
  fb.rt = rt; fb.at = now; fb.out = null; fb.u = null; fb.g = null;
  const D = rt.flags?.dp, C = D?.on && D.cur, step = C && C.s?.kind === 'fight';
  if (!step && !FOE_WORD.test(currentObjective(rt)?.text || '')) return null;
  let best = null, bu = null, bd = Infinity;
  const own = step && C.groups?.some((g) => g && g.team !== me.team && g.count && !g.routed && !g.hidden);
  for (const g of own ? C.groups : rt.army?.groups || []) {
    if (!g || g.team === me.team || !g.count || g.routed || g.hidden || g.civ || g.people || g.interiorHold || (g.ambush && !g._ai?.ambushDone)) continue;
    let u0 = null, d0 = Infinity;
    for (const u of g.units) { if (!foeOk(u)) continue; const d = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2; if (d < d0) { d0 = d; u0 = u; } }
    if (!u0 || (!own && d0 > 120 * 120)) continue;
    const d = Math.sqrt(d0) * (g === keep ? 0.6 : 1);
    if (d < bd) { bd = d; best = g; bu = u0; }
  }
  if (!best) return null;
  fb.g = best; fb.u = bu;
  const t = fbOut; t.x = bu.pos.x; t.z = bu.pos.z; t.r = 10; t.unit = null; t.k1214 = true;
  return (fb.out = t);
}
const fbOut = {};
export function target(rt, raw) {
  // 1/02 客10：逆寄せの中の別の任務（火・連れ帰り・横を突く）の場所の印は、下の「敵の居ない印を近い備へ移す」決まりに掛けない（前の任務の字「討て」で量られ、隣の敵を指した）
  if (!rt.userDest) { const jt = jikanTask(rt); if (jt && !jt.unit) return jt; }
  if (rt.gatePin && !raw && !rt.userDest && !rt.over) return rt.gatePin;   // k1489_gate.js：関が筋書きを止めている間は、関の敵を先に
  if (rt.ncPin && !raw) return rt.ncPin;   // need_cue.js：待たされている本人への印を先に
  const p = rawTarget(rt) || foeFallback(rt);
  if (!p) return p;
  const q = mukiPin(rt, landPin(rt, enemyPin(rt, turnPin(rt, p))));
  const v = rt.def.castlePlan?.pinVia ? wallPinVia(rt, q) : q;
  return MAWARI && !raw && rt.player ? mawariPin(rt, yurePin(rt, v, currentObjective(rt)?.text || '')) : v;   // K1756-65・66：近づけない人へ通れる道の角を指す（pin_mawari.js・?k1756mw=0 で前）
  // 塀の向こうは通れる口を先に指す（縄張りに pinVia のある城・pin_via.js）
}
// K1817（あいみ 12/29「矢印の方向に行っても、反対方向にまた行け、って指示されるからよくわからない、進んで欲しい方向にのみ矢印を示してほしい」・全戦共通）：
//   一番近い敵を半秒ごとに選び直す戦では、向かっている途中で後ろの敵の方が少し近くなると、矢印が真後ろへ返った。
//   同じ任務の間、いま指している敵が生きて戦っていて近づけている限り、後ろ（100度より後ろ）の別の敵へは返さない。
//   指していた敵が倒れた・逃げた・十秒近づけない時と、後ろの敵が 6m 内へ迫った時は替える。?k1229muki=0 で前
export const MUKI = typeof location === 'undefined' || !/[?&]k1229muki=0(&|$)/.test(location.search);
const mukiH = { rt: null, u: null, fix: false, text: '', d: 0, t: 0 }, mukiOut = {};
function mukiPin(rt, p) {
  const me = rt.player?.u, H = mukiH;
  if (!MUKI || !me || !p) return p;
  // 持ち場の近くに敵が居ない時に enemyPin が移した先（敵の備の一人）も同じに扱う：歩き出した後で元の持ち場（真後ろ）へ返さない
  const fix = !p.unit && pinFix.rt === rt && pinFix.moved && pinFix.u ? pinFix.u : null, u = p.unit || fix, now = rt.t || 0;
  if (H.rt !== rt || now < H.t) { H.rt = rt; H.u = null; H.t = now; }
  if (u && u.team === me.team || !u && !H.fix) { H.u = null; return p; }
  const text = currentObjective(rt)?.text || '', o = H.u;
  if (o && o !== u && H.text === text && o.alive && !o.fleeing && !o.gone && !o.dying) {
    const ax = o.pos.x - me.pos.x, az = o.pos.z - me.pos.z, bx = p.x - me.pos.x, bz = p.z - me.pos.z, a = Math.hypot(ax, az), b = Math.hypot(bx, bz);
    if (a < H.d - 1) { H.d = a; H.t = now; }
    if (a < (H.fix ? 110 : 60) && b > 6 && now - H.t < 10 && (ax * bx + az * bz) < -0.17 * a * b) {
      for (const k in mukiOut) delete mukiOut[k];
      Object.assign(mukiOut, p); mukiOut.unit = H.fix ? null : o; mukiOut.x = o.pos.x; mukiOut.z = o.pos.z;
      return mukiOut;
    }
  }
  if (!u) { H.u = null; H.fix = false; return p; }
  if (o !== u || H.text !== text) { H.u = u; H.fix = !!fix; H.text = text; H.d = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); H.t = now; }
  else { const a = Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z); if (a < H.d - 1) { H.d = a; H.t = now; } }
  return p;
}
// K1348（遊んだ人の声 P10「向きがたまに変わる」）：道筋の角に着いて次の点へ替わった直後に、もう着いた角（9m 内）へ矢印が戻って揺れた（有岡・越前）。
//   着いて八秒の間は、その角へ戻さず次の点を指し続ける
const turn = { rt: null, x: 0, z: 0, t: -99, next: null }, turnOut = {};
function turnPin(rt, p) {
  const me = rt.player?.u, T = turn, now = rt.t || 0;
  if (!K1348 || !me) return p;
  if (T.rt !== rt || now < T.t) { T.rt = rt; T.t = -99; T.next = null; }
  const at = p.route && !p.unit && Math.hypot(p.x - T.x, p.z - T.z) < 2 && now - T.t < 8;
  if (at && T.next) return Math.hypot(p.x - me.pos.x, p.z - me.pos.z) < 9 ? T.next : p;
  if (at) return p;
  if (p.route && !p.unit && Math.hypot(p.x - me.pos.x, p.z - me.pos.z) < 3.5) { T.x = p.x; T.z = p.z; T.t = now; T.next = null; return p; }
  if (now - T.t < 8 && !p.unit) { for (const k in turnOut) delete turnOut[k]; Object.assign(turnOut, p); T.next = turnOut; } else T.next = null;
  return p;
}
// K1348（遊んだ人の声 P39「行き先に正確に着けるように」）：行き先の点が歩けない所（塀・堀・水・急な斜面の中）にある時は、
//   印と矢印を一番近い歩ける所へ寄せる。着いた判定の輪の内（r より近い所）だけを探すので、寄せた所に立てば戦の側の判定にも届く。
//   人・道筋・戸口・火付け・門の印と、床の高さを戦が決めた行き先は触らない。点が 1m 動くまで答えを使い回す
const land = { rt: null, x: 0, z: 0, dx: 0, dz: 0 }, landOut = {};
function landPin(rt, p) {
  if (!K1348 || !p || p.unit || p.y != null || p.route || p.passage || p.doorFrame || p.fire || p.gate || p.treatment || p === rt.userDest || !Number.isFinite(p.x)) return p;
  const W = rt.world, me = rt.player?.u; if (!W?.walkable || !me) return p;
  if (land.rt !== rt || Math.hypot(p.x - land.x, p.z - land.z) > 1) {
    land.rt = rt; land.x = p.x; land.z = p.z; land.dx = land.dz = 0;
    const ok = (x, z) => W.walkable(x, z, groundAt(W, x, z, me.pos.y));
    if (!ok(p.x, p.z)) {
      const max = Math.max(2, Math.min(12, (p.r ?? 6) * .8)), a0 = Math.atan2(me.pos.x - p.x, me.pos.z - p.z);
      search: for (let r = 1; r <= max; r += r < 4 ? 1 : 2) for (let i = 0; i < 12; i++) {
        const a = a0 + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 6, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
        if (ok(x, z)) { land.dx = x - p.x; land.dz = z - p.z; break search; }
      }
    }
  }
  if (!land.dx && !land.dz) return p;
  for (const k in landOut) delete landOut[k];
  Object.assign(landOut, p);
  landOut.x = p.x + land.dx; landOut.z = p.z + land.dz;
  return landOut;
}
function rawTarget(rt) {
  // 12/14 kaito「map の中でクリックしたらそこに辿り着けるように目的地的な」：布陣図で押した所（gunbai.js が rt.userDest に置く）を、着くまで行き先にする
  const ud = rt.userDest;
  if (ud) { const p = rt.player?.u?.pos; if (!p || rt.over || !rt.player.u.alive || Math.hypot(p.x - ud.x, p.z - ud.z) < ud.r) rt.userDest = null; else return ud; }
  // 12/26 21:40 長篠城（act bot 2045 殿 357秒★★ 城の中の本人が塀の外の新手へ塀に向かって歩き止まった）：戦が塀越しの新手の代わりの通り道を返せば、そちらを先に（返さない戦は今の通り）
  const jp = jikanPin(rt); if (jp) return (rt.def.jikanPinVia && rt.def.jikanPinVia(rt, jp)) || jp;
  // K1305（三方ヶ原 act bot 12/22 0157 の749秒★★「行き先の印に着いても6秒なにも起きない」）：勝ち負けが決まって締めの余韻（rt.flags.ending）に入った後は、
  //   古い段の行き先のピンを立てない（着いても何も起きない所へ歩かせない）。逆寄せの波のピン（上）は今の通り。?k1305=0 で前
  if (K1305P && rt.flags?.ending && !rt.def.pinWhileEnding) return null;   // K780 遊び時間：終の逆寄せの間は、新手の兵へピンを立てる（k780_jikan.js）
  if (rt.def.missionPin) { const own = rt.def.missionPin(rt); if (own !== undefined || !rt.def.missionPinFallback) return own; }
  { const og = objGroupPin(rt); if (og) return og; }   // 12/16 Kaito：任務の的が敵の隊の時は、その隊の今の真ん中へ
  const follow = missionFollowTarget(rt);
  if (follow) {
    tmp.unit = follow; tmp.x = follow.pos.x; tmp.z = follow.pos.z;
    tmp.follow = true; tmp.fire = false; tmp.gate = false; tmp.defend = false; tmp.footRing = false;
    tmp.treatment = false;
    tmp.waiting = false; tmp.arrived = false; tmp.area = false; tmp.r = 0;
    tmp.y = undefined; tmp.doorFrame = null; tmp.turn = false; tmp.passage = false; tmp.route = false;
    return tmp;
  }
  // 定義の無い戦は、任務の手引きが選んだ行き先（今の任務と同じ印・同じ半径）へ立てる。
  const g = rt.missionGuide, m = g?.marker;
  if (g?.objective && !m && g.objective.id !== '_wait' && g.objective === currentObjective(rt)) return advanceTarget(rt);
  if (!m || !g.objective || g.objective.id === '_wait' || g.objective !== currentObjective(rt)) return null;
  const person = typeof m.guidePerson === 'function' ? m.guidePerson() : m.guidePerson;
  if (m.guidePerson && (!person?.alive || person.gone)) return null;
  tmp.unit = person || null;
  tmp.follow = false;
  tmp.fire = m.guideSymbol === 'fire';
  tmp.gate = m.guideSymbol === 'gate';
  tmp.treatment = !!(m.treatment || m.guideArea === 'retreat' && /手当|布/.test(typeof m.label === 'function' ? m.label() : m.label || '')) &&
    rt.player.treatmentLeft > 0 && rt.player.treatmentNext <= rt.t;
  tmp.defend = m.guideDefend || m.guideArea === 'guard';
  tmp.defensePoint = m.guideDefensePoint;
  tmp.footRing = !!person && person.team === rt.player.u.team;
  // 火付けの到着点も、実際に作業できる戸口の足場にそろえる。
  // 12/12 全戦の物差し 3：動く印（m.pos が関数＝隊長・旗持ちなど）は、半秒ごとの選び直しを待たず今の位置へピンを付ける（?k1212_3=0 で前）
  const live = K1212_3 && !m.guideDestination && typeof m.pos === 'function' ? m.pos() : null;
  const destination = m.guideDestination?.() || (live && Number.isFinite(live.x) && Number.isFinite(live.z) ? live : g.pos);
  // 最終地点へ直進させず、戦が選んだ通れる戸口・曲がり角を共通のピンでも使う。
  const route = !tmp.fire && (!person || person.team === rt.player.u.team) && rt.def.routeGuidePriority?.(rt)
    ? rt.def.routeSignPoint?.(rt, destination) : null;
  const pos = route || destination;
  // 人へ向かう下知でも、まず通れる口を示す。壁の裏の人へ直進させない。
  if (route) { tmp.unit = null; tmp.footRing = false; tmp.defend = false; tmp.defensePoint = null; }
  tmp.x = tmp.unit ? person.pos.x : pos.x; tmp.z = tmp.unit ? person.pos.z : pos.z;
  tmp.y = route?.y;
  tmp.doorFrame = route?.door ? route.frame : null;
  tmp.passage = !!route;
  tmp.route = !!route;
  const reached = missionWaitReached(rt);
  tmp.waiting = reached !== null && !person;
  tmp.arrived = tmp.waiting && reached;
  tmp.area = false;
  tmp.turn = !!route && !!rt.def.routeTurnReady?.(rt, route);
  tmp.dirX = route?.dirX; tmp.dirZ = route?.dirZ;
  // 戸口や曲がり角は六歩手前で印を消さず、すぐそばまで案内する。
  tmp.r = route ? .5 : rt.def.defendGuideRadius?.(rt, m) ?? m.guideRadius ?? (tmp.waiting ? 8 : m.entrance || m.id === 'next' ? 1 : 6);
  return tmp;
}

// 12/16 Kaito（kaito「ミッションの位置が変わらない」if02 の渡しの物見・関ヶ原 12/12 B「ピンが敵を追わない」・全戦共通）：
//   任務の的が敵の隊の時（共通の段の運び b_depth.js の戦う段の相手・任務の一行に名の出る赤い印の隊）は、ピンを段の初めの持ち場に置いたままにせず、
//   その隊の生きて逃げていない兵の真ん中（重心）へ毎コマ付ける。的の隊が尽きたら、残る的の隊のうち本人に一番近い隊へ移す。全部尽きたら前の通り
//   （持ち場・50m 内に敵が居なければ近い敵の備へ移す enemyPin）。戦が自分で決めるピン（def.missionPin）・人を追うピンは触らない。?k1216pin=0 で前
const K1216PIN = typeof location === 'undefined' || !/[?&]k1216pin=0/.test(location.search);
const ogp = { rt: null, t: -1, out: null, g: null };
function objGroupPin(rt) {
  if (!K1216PIN) return null;
  const me = rt.player?.u;
  if (!me || rt.over || rt.def.town || rt.def.dojo) return null;
  if (ogp.rt === rt && ogp.t === rt.t) return ogp.out;
  ogp.rt = rt; ogp.t = rt.t; ogp.out = null;
  let gs = null;
  const D = rt.flags?.dp, C = D?.on && D.cur;
  if (C && C.s?.kind === 'fight' && C.groups?.length) gs = C.groups;
  // K1756-65（12/29）：伏兵の出る歩きの段は、着いた後も本人が二人討つまで済まない（K1497）のに、着いた時に印が消えたまま（箕作の物見の場 16〜255 秒）で、どこへ行けば進むか分からなかった → 残る伏兵を指す
  if (!gs && MAWARI && C?.s?.kind === 'move' && C.arr && C.groups?.some((g) => g?.count && !g.routed)) gs = C.groups;
  if (!gs && combatTask(rt)) {
    const text = currentObjective(rt)?.text || '';
    for (const m of rt.markers || []) {
      const g = m.group;
      if (!m.red || !g || g.team === me.team || m.id === 'focus' || !g.name) continue;
      const key = g.name.split(/[・（(　 ]/)[0];
      if (m.id === 'dp' || (key.length >= 2 && text.includes(key))) (gs || (gs = [])).push(g);
    }
  }
  if (!gs) return null;
  let best = null, bd = Infinity;
  for (const g of gs) {
    if (!g || g.team === me.team || !g.count || g.routed || g.hidden || (g.ambush && !g._ai?.ambushDone)) continue;
    let x = 0, z = 0, k = 0;
    for (const u of g.units) if (u.alive && !u.fleeing && !u.gone && !u.dying) { x += u.pos.x; z += u.pos.z; k++; }
    if (!k) continue;
    x /= k; z /= k;
    const d = Math.hypot(x - me.pos.x, z - me.pos.z) * (K1348 && g === ogp.g ? 0.6 : 1);   // K1348：同じくらいの近さの二隊の間で矢印を行き来させない
    if (d < bd) { bd = d; best = { x, z, g }; }
  }
  ogp.g = best?.g || null;
  if (!best) return null;
  tmp.unit = null; tmp.x = best.x; tmp.z = best.z; tmp.y = undefined;
  tmp.follow = false; tmp.fire = false; tmp.gate = false; tmp.treatment = false; tmp.defend = false; tmp.defensePoint = null;
  tmp.footRing = false; tmp.doorFrame = null; tmp.passage = false; tmp.route = false; tmp.waiting = false; tmp.arrived = false;
  tmp.area = false; tmp.turn = false; tmp.dirX = undefined; tmp.dirZ = undefined; tmp.r = 12; tmp.marker = null; tmp.always = false; tmp.arrow = false; tmp.hide = undefined; tmp.enemy = false;
  ogp.out = tmp;
  return tmp;
}

// 行き先の定義が無い任務（「敵を倒せ」だけの戦）は、いちばん近い敵の群れへの進む向きを、遠い間だけ地面のピンで示す。
//   近づけば（28m 以内）頭上の▼に任せて消える。初めての人が敵の居場所を探して立ち止まらないように（newbie60）。
// 戦・本人・相手は弱く持つ（強く持つと、閉じた戦が次の戦まで丸ごと残る。11/17 記憶の測り）
const advCache = { rt: null, at: 0, me: null, best: null };
const wk = (o) => (o && typeof WeakRef === 'function' ? new WeakRef(o) : null), dr = (r) => (r ? r.deref() : undefined);
function advanceTarget(rt) {
  const me = rt.player?.u, us = rt.army?.units;
  if (!me?.alive || !us || rt.def.missionStyle) return null;
  // 11/14 K073（クラウドか）：一コマに何度も呼ばれ、天王寺では全員をたどるのが重かった。いちばん近い敵の選び直しは四分の一秒ごと（距離は毎回測る）
  const ok = (u) => u && u.alive && u.team !== me.team && !u.gone && !u.fleeing && !u.dying;
  let best = dr(advCache.rt) === rt && rt.t >= advCache.at && rt.t < advCache.at + .25 && dr(advCache.me) === me ? (advCache.best ? dr(advCache.best) || null : null) : undefined;
  if (best === undefined || best && !ok(best)) {
    best = null; let d0 = 1e9;
    for (const u of us) {
      if (!ok(u)) continue;
      const d = (u.pos.x - me.pos.x) ** 2 + (u.pos.z - me.pos.z) ** 2;
      if (d < d0) { d0 = d; best = u; }
    }
    // K1348：前に指していた相手がまだいて、今の一番近い相手とあまり違わなければ指し替えない
    if (K1348 && best && dr(advCache.rt) === rt) {
      const old = advCache.best && dr(advCache.best);
      if (ok(old) && Math.hypot(old.pos.x - me.pos.x, old.pos.z - me.pos.z) < Math.sqrt(d0) * 1.5 + 6) best = old;
    }
    advCache.rt = wk(rt); advCache.at = rt.t; advCache.me = wk(me); advCache.best = wk(best);
  }
  const bd = best ? Math.hypot(best.pos.x - me.pos.x, best.pos.z - me.pos.z) : 1e9;
  if (!best || bd < 28) return null;
  tmp.unit = null; tmp.x = best.pos.x; tmp.z = best.pos.z; tmp.y = undefined;
  tmp.follow = false; tmp.fire = false; tmp.gate = false; tmp.treatment = false; tmp.defend = false; tmp.defensePoint = null;
  tmp.footRing = false; tmp.doorFrame = null; tmp.passage = false; tmp.route = false; tmp.waiting = false; tmp.arrived = false;
  tmp.area = false; tmp.turn = false; tmp.dirX = undefined; tmp.dirZ = undefined; tmp.r = 28; tmp.marker = null; tmp.always = false; tmp.arrow = false; tmp.hide = undefined; tmp.enemy = false;
  return tmp;
}

// 戦が指定した相手を優先し、移動中に別の敵へ札を付けない。
export function markedEnemy(rt) {
  if (!pinGuideOn(rt)) return null;
  const chosen = rt.def.commanderTarget?.(rt) || rt.def.missionSignTarget?.(rt);
  const goal = !chosen ? target(rt) : null;
  const u = chosen || (goal?.enemy ? goal.unit : null);
  return u?.alive && !u.group?.hidden && u.team !== rt.player.u.team && !u.gone && !u.dying &&
    !u.downed && !u.woundOut && !u.rearWound && !u.fleeing ? u : null;
}

// 目当ての一人は頭上の小さな矢印だけ。刀の印と足元の輪は出さない（kaito 11/1 D）。画面外でも同じ相手の方向を示す。
let enemyTarget = null;
function signEnemyAlive(enemy, me) {
  return enemy?.alive && enemy.team !== me.team && !enemy.gone && !enemy.dying &&
    !enemy.downed && !enemy.woundOut && !enemy.rearWound && !enemy.fleeing && !enemy.noTarget &&
    !enemy.isStruct && !enemy.civ && enemy.mesh?.visible !== false && !enemy.group?.hidden;   // K446 隠した組（本能寺の前夜）の敵に印を出さない
}
// 画面の外でも、霧と壁で隠れない相手なら同じ矢印で追う。
function signEnemySeen(rt, enemy, me) {
  return Math.hypot(enemy.pos.x - me.pos.x, enemy.pos.z - me.pos.z) <= Math.min(18, weatherSight(rt.world), rt.world.vis ?? 680) &&
    weatherSees(rt.world, me.pos, enemy.pos) &&
    !cameraWallBlocked(rt, me.pos, enemy.pos, me.pos.y + 1.6, enemy.pos.y + 1.6);
}
// 12/19 クラウド F63（重さ e09 の UI・?f63ui=1・既定は切）：行き先のピンの更新（mission_pin.js updateMissionPin）の中で、敵の印（#mission-enemy-target）を
//   初めに隠して終わりに出し直していたので、毎コマ hidden が true→false と二度変わり、そのたびに画面の組み直しの印が付いていた。
//   ?f63ui の時は、この更新の間の隠す・出すを ET に覚え、更新の終わりに最後の値を一度だけ書く（最後の値は同じ＝絵は同じ）
export const ET = { on: false, v: undefined };
export let F63UI = typeof location !== 'undefined' && /[?&]f63ui=1(&|$)/.test(location.search);
// 照らし（tools/_f63_ui_same.mjs）だけが使う：同じ頁・同じ時刻のまま旗の切と入を入れ替えて撮る
export function f63uiTest(v) { F63UI = !!v; }
export function etBegin() { if (!F63UI) return; ET.on = true; ET.v = undefined; }
export function etEnd() { if (!ET.on) return; ET.on = false; const v = ET.v; ET.v = undefined; const el = enemyTarget || (typeof document !== 'undefined' ? document.getElementById('mission-enemy-target') : null); if (v !== undefined && el && el.hidden !== v) el.hidden = v; }
export function updateEnemyTarget(rt, allowed = true) {
  const hud = rt.hud, me = rt.player?.u;
  hud.missionEnemyShown = false;
  hud.enemySignOffscreen = false;
  if (enemyTarget) { if (ET.on) ET.v = true; else enemyTarget.hidden = true; }
  // 共通の行動札とひし形・選択枠が案内する間は、別の矢印を重ねない。
  if (hud.root.classList.contains('action-guide')) { rt.army.missionMarkedEnemy = null; return false; }
  // 桶狭間・森部は本人の赤い▼で間合い・命中・残る命を返す。
  // 刀・白枠・別の札や囲みを重ねて覆わず、頭上の同じ印の変化を見せる。
  if (rt.def.missionStyle === 'lesson' || rt.def.missionStyle === 'raid' || rt.def.missionStyle === 'ford' || rt.def.missionStyle === 'practice') { rt.army.missionMarkedEnemy = null; return false; }
  const active = allowed && pinGuideOn(rt) && me?.alive && !rt.over && !rt.choice && !hud.introWaiting &&
    !rt.player.camShot && !hud.bigmap && !hud.root.classList.contains('photo') &&
    !hud.root.classList.contains('ending') && !hud.root.querySelector('#cine.on');
  if (!active) { rt.army.missionMarkedEnemy = null; return false; }
  // 通り口の案内中も、見える本人の頭上印は残す。方向は通れる口だけに出す。
  const destination = target(rt);
  // 稲生・桶狭間も共通の一人の印と、画面外の方向案内を使う。
  // 任務が選んだ本人を先にする。敵の選び直しと見通しは四分の一秒ごと。
  const assigned = markedEnemy(rt);
  const objectiveEnemies = rt.def.objectiveEnemies?.(rt);
  const required = enemy => !objectiveEnemies?.length || objectiveEnemies.includes(enemy);
  if (hud.enemySignRt !== rt || hud.enemySignAt == null || rt.t >= hud.enemySignAt || rt.t < hud.enemySignAt - .25) {
    if (hud.enemySignRt !== rt) hud.enemySignUnit = null;
    hud.enemySignRt = rt; hud.enemySignAt = rt.t + .25;
    let nearest = null, distance = 18;
    for (const enemy of rt.army.units) {
      if (!signEnemyAlive(enemy, me) || !required(enemy)) continue;
      const d = Math.hypot(enemy.pos.x - me.pos.x, enemy.pos.z - me.pos.z);
      if (d >= distance || !signEnemySeen(rt, enemy, me)) continue;
      nearest = enemy; distance = d;
    }
    const previous = hud.enemySignUnit;
    if (required(previous) && signEnemyAlive(previous, me) && Math.hypot(previous.pos.x - me.pos.x, previous.pos.z - me.pos.z) <= Math.min(18, distance + 2) &&
        signEnemySeen(rt, previous, me)) nearest = previous;
    const reachable = rt.player.inRange && rt.player.rangeCueTarget;
    hud.enemySignUnit = required(reachable) && signEnemyAlive(reachable, me) && signEnemySeen(rt, reachable, me) ? reachable : nearest;
  }
  const u = assigned || (!rt.def.missionSignTarget && hud.enemySignUnit);
  rt.army.missionMarkedEnemy = u || null;
  const lesson = rt.def.missionStyle === 'lesson';
  // 稲生は兵本人の▼で間合い・命中・討ち取りを描く。
  // 固定の大きな▼でその反応を覆わず、見失った時は行き先のピンへ任せる。
  // 桶狭間も本人の赤い▼へ統一する。画面外は同じ相手への行き先ピンに任せる。
  if (lesson || rt.def.missionStyle === 'raid' || rt.def.dojo) return false;
  // それ以外の戦の目標は共通の赤い▼。画面外も同じ本人を追う。
  const head = lesson && u ? inouSignHeight(u) : u?.mounted ? 3.05 : Math.max(2.1, (u?.bodyHeight || 1.72) + .35);
  // 霧や壁の向こうの敵は新たに明かさない。戦闘や難しさの判定は変えない。
  if (!u || !u.alive || Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) > Math.min(weatherSight(rt.world), rt.world.vis ?? 680) ||
      !weatherSees(rt.world, me.pos, u.pos) ||
      cameraWallBlocked(rt, me.pos, u.pos, me.pos.y + 1.6, u.pos.y + head)) return false;
  const W = VIEW.w, H = VIEW.h, rects = hud.hudRects();
  goalPoint.set(u.pos.x, u.pos.y + head, u.pos.z).project(rt.camera);
  let x = (goalPoint.x + 1) * W / 2, y = (1 - goalPoint.y) * H / 2;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const sa = safeInsets();
  const onScreen = goalPoint.z >= -1 && goalPoint.z <= 1 && x >= sa.left + 40 && x <= W - sa.right - 40 && y >= sa.top + 80 && y <= H - sa.bottom - 24;
  let visible = onScreen && !cameraWallBlocked(rt, rt.camera.position, u.pos, rt.camera.position.y, u.pos.y + head) &&
    !rects.some(r => x + 32 > r.left && x - 32 < r.right && y + 8 > r.top && y - 72 < r.bottom);
  if (!visible && (destination?.route || destination?.passage)) return false;
  const frame = visible && u.mesh?.visible !== false && !u.camHidden ? hud.measurePersonFrame(u, rt) : null;
  // 小さな姿を大枠で囲まず、近づく間は同じ本人への方向だけを示す。
  visible = visible && !!frame && frame.bottom - frame.top >= 32 &&
    Math.hypot(u.pos.x - me.pos.x, u.pos.z - me.pos.z) <= 18;
  // 兵や槍の広がりで印を端へ飛ばさず、頭上の矢印の場所だけを札から空ける。
  const headY = frame ? Math.min(frame.top, frame.headY ?? frame.top) - 8 : y;
  if (visible && rects.some(r => frame.cx + 24 > r.left && frame.cx - 24 < r.right &&
      headY > r.top && headY - 48 < r.bottom)) visible = false;
  if (!enemyTarget) {
    enemyTarget = document.createElement('div');
    enemyTarget.id = 'mission-enemy-target';
    enemyTarget.setAttribute('aria-label', 'この敵をたおせ');
    enemyTarget.style.cssText = 'position:absolute;left:0;top:0;width:56px;height:48px;pointer-events:none;z-index:4';
    // 敵の印はどの戦も赤い▼（kaito 11/2 W：刀・十字の印を残さない）。命の残りは同じ▼の赤い面積
    const sword = 'M8 14H48L28 55Z';
    enemyTarget.innerHTML = `<svg width="56" height="64" viewBox="0 0 56 64" aria-hidden="true" style="position:absolute;left:0;top:-7px"><path d="${sword}" fill="var(--iro-shu-6,#24120f)" stroke="var(--iro-sumi,#14120f)" stroke-width="10" stroke-linejoin="round"/><path d="${sword}" fill="var(--iro-shu-6,#24120f)" stroke="var(--iro-washi-0,#fff3df)" stroke-width="5" stroke-linejoin="round"/><defs><clipPath id="mission-enemy-life"><rect x="0" y="6" width="56" height="49"/></clipPath></defs><path d="${sword}" fill="var(--iro-shu,#e0261a)" clip-path="url(#mission-enemy-life)"/></svg><svg width="24" height="24" viewBox="0 0 48 48" aria-hidden="true" style="position:absolute;left:16px;top:-28px"><path d="M10 21.6H29V15L41 24L29 33V26.4H10Z" fill="var(--iro-shu,#a3584a)" fill-opacity=".9" stroke="var(--iro-sumi-3,#2a231b)" stroke-opacity=".7" stroke-width="1.8" stroke-linejoin="round"/></svg><svg width="56" height="48" aria-hidden="true" style="position:absolute;left:0;top:0;overflow:visible"><path fill="none" stroke="var(--iro-sumi-3,#2a231b)" stroke-opacity=".3" stroke-width="3"/><path fill="none" stroke="var(--iro-washi-2,#d8ccb0)" stroke-opacity=".4" stroke-width="1.3"/></svg>`;
    enemyTarget._symbol = enemyTarget.children[0];
    enemyTarget._direction = enemyTarget.children[1];
    enemyTarget._ground = enemyTarget.children[2];
    enemyTarget._life = enemyTarget.querySelector('clipPath rect');
    const label = document.createElement('b');
    label.textContent = ''; label.hidden = true;
    label.style.cssText = 'position:absolute;left:50%;top:-24px;transform:translateX(-50%);padding:1px 6px;background:var(--iro-sumi,#14120f);color:var(--iro-washi-0,#fff3df);font:bold 16px/1.4 var(--iro-ji,) sans-serif;white-space:nowrap';
    enemyTarget.appendChild(label);
  }
  if (enemyTarget.parentNode !== hud.root) hud.root.appendChild(enemyTarget);
  // 残る命は同じ▼の赤い面積で示し、棒や札を足さない。
  const life = Math.max(0, Math.min(1, u.hp / (u.maxHp || 1)));
  enemyTarget._life.setAttribute('y', String(55 - 49 * life));
  enemyTarget._life.setAttribute('height', String(49 * life));
  // 印の先端を頭上へ保ったまま縮め、顔・槍先を覆わない。形と命の面積は同じ。
  enemyTarget._symbol.style.transformOrigin = '28px 55px';
  enemyTarget._symbol.style.transform = 'scale(.7)';
  enemyTarget._direction.style.transformOrigin = 'center';
  enemyTarget._direction.style.top = '-24px';
  // 足元の白黒の輪は出さない（倒した時に足元に残って見える。kaito 11/1 D）。
  enemyTarget._ground.style.display = 'none';
  // 実際の頭の位置に矢印を合わせ、足元の輪も同じ一人へ置く。
  if (frame) { x = frame.cx; y = headY; }
  if (false) {
    // 胴体を囲まず、地面に投影した小さな輪だけを足元へ置く。
    let path = '';
    for (let i = 0; i <= 20; i++) {
      const angle = i * Math.PI / 10;
      const px = u.pos.x + Math.cos(angle) * .65, pz = u.pos.z + Math.sin(angle) * .65;
      goalPoint.set(px, groundAt(rt.world, px, pz, u.pos.y) + .06, pz).project(rt.camera);
      if (goalPoint.z < -1 || goalPoint.z > 1) { path = ''; break; }
      const gx = (goalPoint.x + 1) * W / 2 - x + 28;
      const gy = (1 - goalPoint.y) * H / 2 - y + 48;
      path += `${i ? 'L' : 'M'}${gx.toFixed(1)},${gy.toFixed(1)}`;
    }
    for (const line of enemyTarget._ground.children) line.setAttribute('d', path ? path + 'Z' : '');
  }
  if (!visible) {
    if (ET.on) ET.v = true; else enemyTarget.hidden = true; return false;   // 画面端の向きの矢印は全戦でやめた（kaito 11/3 BH）。敵は頭上の赤い▼だけ
    // 回り道の案内中は、壁越しの相手への直線矢印を重ねない。
    if (target(rt)?.route) return false;
    rt.camera.getWorldDirection(goalDirection);
    const yaw = Math.atan2(goalDirection.x, goalDirection.z);
    // 稲生の振り向きは画面の視点から測り、目前でも矢印と見える位置をそろえる。
    const origin = lesson ? rt.camera.position : me.pos;
    const gx = u.pos.x - origin.x, gz = u.pos.z - origin.z;
    const right = -gx * Math.cos(yaw) + gz * Math.sin(yaw);
    const forward = gx * Math.sin(yaw) + gz * Math.cos(yaw);
    enemyTarget._direction.style.transform = `rotate(${Math.atan2(-forward, right)}rad)`;
    x = right >= 0 ? W - sa.right - 48 : sa.left + 48;
    const top = sa.top + 96, bottom = H - sa.bottom - 80, preferred = Math.max(top, Math.min(bottom, H * (forward < 0 ? .65 : .4)));
    let best = Infinity, found = false;
    for (let i = 0; i <= 16; i++) {
      const cy = i === 0 ? preferred : top + (bottom - top) * (i - 1) / 15;
      if (rects.some(r => x + 32 > r.left && x - 32 < r.right && cy + 40 > r.top && cy - 64 < r.bottom)) continue;
      const delta = Math.abs(cy - preferred);
      if (delta < best) { best = delta; y = cy + 38; found = true; }
    }
    if (!found) {
      // 携帯の両端が操作で埋まる時は、上辺の空きを探す。
      y = sa.top + 116;
      const preferredX = x;
      for (let i = 0; i <= 16; i++) {
        const cx = sa.left + 48 + (W - sa.left - sa.right - 96) * i / 16;
        if (rects.some(r => cx + 32 > r.left && cx - 32 < r.right && y + 8 > r.top && y - 72 < r.bottom)) continue;
        const delta = Math.abs(cx - preferredX);
        if (delta < best) { best = delta; x = cx; found = true; }
      }
      if (!found) return false;
    }
  }
  // 全戦で敵は頭上の赤い▼。近づいた時も矢印へ替えない（11/9 四回目17）。
  enemyTarget._symbol.style.display = '';
  enemyTarget._direction.style.display = 'none';
  // 呼び名と歩数は右上の任務札へまとめる。
  enemyTarget.lastChild.hidden = true;
  enemyTarget.style.transform = `translate(${(x - 28).toFixed(1)}px,${(y - 48).toFixed(1)}px)`;
  if (ET.on) ET.v = false; else enemyTarget.hidden = false;
  hud.missionEnemyShown = true;
  hud.enemySignOffscreen = !visible;
  return true;
}
