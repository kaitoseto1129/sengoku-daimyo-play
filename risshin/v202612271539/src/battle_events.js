import { sightPoint } from './battle_sight.js';
// 全戦で使う出来事。兵や形を足さず、起きた事を拾って強弱だけを整える。
import { onEvent } from './senkyo.js';
import { S } from './settings.js';
import { BATTLES } from './state.js';
import { hush } from './audio.js';
import { decisiveCameraEvent } from './decisive_camera.js';
import { replayMark } from './replay_3d.js';

export const EVENT_FLAG_FALL = 'EVENT_FLAG_FALL';
export const EVENT_COMMANDER_KILLED = 'EVENT_COMMANDER_KILLED';
export const EVENT_CAVALRY_PASS = 'EVENT_CAVALRY_PASS';
export const EVENT_VOLLEY = 'EVENT_VOLLEY';
export const EVENT_UNIT_BREAK = 'EVENT_UNIT_BREAK';
export const EVENT_MESSENGER = 'EVENT_MESSENGER';
export const EVENT_FIRE_START = 'EVENT_FIRE_START';
export const EVENT_GATE_BREAK = 'EVENT_GATE_BREAK';
export const EVENT_REINFORCEMENT = 'EVENT_REINFORCEMENT';
export const EVENT_RETREAT = 'EVENT_RETREAT';
export const EVENT_COMMANDER_ADVANCE = 'EVENT_COMMANDER_ADVANCE';

const TYPES = [EVENT_FLAG_FALL, EVENT_COMMANDER_KILLED, EVENT_CAVALRY_PASS, EVENT_VOLLEY,
  EVENT_UNIT_BREAK, EVENT_MESSENGER, EVENT_FIRE_START, EVENT_GATE_BREAK, EVENT_REINFORCEMENT, EVENT_RETREAT, EVENT_COMMANDER_ADVANCE];
const WORDS = ['旗が倒れた', '大将が討たれた', '騎馬が駆け抜ける', '鉄砲が一斉に放たれた',
  '隊が崩れた', '使番が走っている', '火の手が上がった', '門が破られた', '新手が加わった', '兵が退き始めた', '大将が前へ出た'];
const BRIDGE = { runnerOut: EVENT_MESSENGER, gotsumeArrive: EVENT_REINFORCEMENT,
  taishoDown: EVENT_COMMANDER_KILLED, rout: EVENT_UNIT_BREAK,
  withdraw: EVENT_RETREAT, honjinFallback: EVENT_RETREAT, honjinRetreat: EVENT_RETREAT, armyBroken: EVENT_RETREAT };
const MAJOR = new Set(['taishoDown', 'honjinFallback', 'honjinRetreat', 'armyBroken']);
onEvent((rt, key, o) => {
  const type = BRIDGE[key];
  if (!type || !rt.events) return;
  const reserves = key === 'gotsumeArrive';
  const headquarters = key === 'honjinFallback' || key === 'honjinRetreat' || key === 'armyBroken';
  const sonae = (rt.sonae || []).find((s) => reserves || headquarters
    ? s.team === o.team && s.line === (reserves ? 'gotsume' : 'honjin') : s.id === o.who);
  const group = sonae ? sonae.b.real : null;
  battleEvent(rt, type, sonae ? sonae.b.pos : null, group, o.team,
    MAJOR.has(key) || (key === 'rout' && !!group && group.initial >= 12));
});

function slot() { return { type: '', t: -99, x: 0, z: 0, team: null, text: '', group: null, big: false, pending: false, level: 0, sub: '', logIndex: 0 }; }
function copy(to, from) {
  to.type = from.type; to.t = from.t; to.x = from.x; to.z = from.z; to.team = from.team;
  to.text = from.text; to.group = from.group; to.big = from.big; to.pending = from.pending;
  to.level = from.level;
}
function gap(rt, E) {
  // 戦の目安を八つの間へ分け、直近一分に出来事が多ければ間を広げる。
  const duration = rt.def.battle?.cap || rt.def.cap || BATTLES[rt.index]?.cap || 300;
  let recent = 0;
  if (E) for (const e of E.log) if (e.type && rt.t - e.t <= 60) recent++;
  return Math.max(20, Math.min(60, duration / 8 - 15 + Math.min(25, recent * 3) + Math.random() * 10));
}

const K1218EV = typeof location === 'undefined' || !/[?&]k1218ev=0(&|$)/.test(location.search);
export function battleEventsStart(rt) {
  const E = rt.events = { slots: TYPES.map(slot), log: Array.from({ length: 64 }, slot), count: 0,
    clock: 0, scan: 0, routed: [0, 0], medium: 0, large: -99, shown: -99, cavalry: new WeakSet(), couriers: new WeakSet(), position: { x: 0, z: 0 }, groups: new WeakMap(), fires: new WeakSet(), clashes: new WeakMap() };
  // 初めからいる兵や篝火を、援軍や火攻めと取り違えない。
  scan(rt, E, true);
  E.medium = gap(rt, E);
}

// 呼び口は共通。位置は写しておき、後で兵が動いても起きた場所を保つ。
export function battleEvent(rt, type, pos = null, group = null, team = null, big = false, text = '') {
  const E = rt.events, i = TYPES.indexOf(type);
  if (!E || i < 0 || rt.over || rt.def.dojo || !rt.player.u.alive) return false;
  if (rt.flags.quiet || (rt.prelude && rt.prelude !== 'done')) return false;
  // 12/18 束20（K411・K445 本能寺「前夜は戦の音を一切出さない」）：前夜（beforeWar）に客の組が帰る時の崩れの叫び（unitBreak→cry）と知らせが出ていた。
  //   前夜の間は出来事（音・知らせ・見返しの印）を起こさない。?k1218ev=0 で前
  if (rt.flags.beforeWar && K1218EV) return false;
  // 勝った後の 3D の見返しの山場（間引きの前に拾う。自分の近くの物だけ残る・replay_3d.js・Q7）
  if (pos) { const sc = type === EVENT_COMMANDER_KILLED ? (big ? 5 : 2) : type === EVENT_VOLLEY || type === EVENT_CAVALRY_PASS || type === EVENT_GATE_BREAK ? 4 : type === EVENT_UNIT_BREAK ? (big ? 3 : 2) : 0; if (sc) replayMark(rt, sc, pos); }
  const e = E.slots[i];
  // 武将のいない組の頭が討たれた時は「大将」と呼ばず「組頭」。小さな出来事なので三十秒に一度まで
  if (type === EVENT_COMMANDER_KILLED && group && !text && !group.units?.some((u) => u.type === 'busho' || u.isTaisho)) {
    text = `${team === 0 ? '味方' : '敵'}の組頭が討たれた`; big = false;
  }
  // 見回り側が文を指定した知らせにも同じ間隔を適用する。将の討死を挟んでも短くしない。
  const minorCommander = type === EVENT_COMMANDER_KILLED && /^(味方|敵)の組頭が討たれた$/.test(text);
  if (minorCommander && rt.t - (e.minorCommanderAt ?? -Infinity) < 30) return false;
  // 大きな出来事を、後から来た小さな同種の出来事で消さない。
  if (e.pending && e.big && !big && rt.t - e.t <= 30) return false;
  if (rt.t - e.t < 8 && (!big || e.big)) return false;
  // 位置のない敵の知らせは、見た者も届いた使番も特定できない。
  if (team === 1 && !pos) return false;
  const p = pos || rt.player.u.pos;
  if (pos && !sightPoint(rt, p, 100)) return false;
  if (!big && Math.hypot(p.x - rt.player.u.pos.x, p.z - rt.player.u.pos.z) > 100) return false;
  e.type = type; e.t = rt.t; e.x = p.x; e.z = p.z; e.team = team; e.group = group;
  e.text = text || `${team === 0 ? '味方の' : team === 1 ? '敵の' : ''}${WORDS[i]}`;
  e.big = big; e.pending = true; e.level = 0; e.sub = '';
  if (minorCommander) e.minorCommanderAt = rt.t;
  e.logIndex = E.count++ % E.log.length;
  copy(E.log[e.logIndex], e);
  decisiveCameraEvent(rt, type, pos, team, big, e.text);
  return true;
}

const NO_LIST = [];
function scan(rt, E, first) {
  const P = rt.player.u.pos;
  let routed0 = 0, routed1 = 0;
  // 12/01 K738：四分の一秒ごとの巡りの for…of を番号で読む（同じ順・同じ値・入れ物を作らない）
  const GS = rt.army.groups;
  for (let gi = 0; gi < GS.length; gi++) {
    const g = GS[gi];
    if (g.people || g.civ || g.isRunner || g.clashSide) continue;
    if (g.routed) { if (g.team === 0) routed0++; else if (g.team === 1) routed1++; }
  }
  for (let gi = 0; gi < GS.length; gi++) {
    const g = GS[gi];
    if (g.people || g.civ || g.isRunner || g.clashSide) continue;
    let state = E.groups.get(g);
    if (!state) {
      state = { order: g.order, routed: first && !!g.routed, volley: false };
      E.groups.set(g, state);
      if (!first && g.count > 0 && !g.recyclable) battleEvent(rt, EVENT_REINFORCEMENT, g.anchor, g, g.team);
    }
    if (!first && g.order === 'retreat' && state.order !== 'retreat' && !g.routed) {
      battleEvent(rt, EVENT_RETREAT, g.anchor, g, g.team);
    }
    if (!first && g.routed && !state.routed) battleEvent(rt, EVENT_UNIT_BREAK, g.anchor, g, g.team, g.initial >= 12 || (g.team === 0 ? routed0 - E.routed[0] : routed1 - E.routed[1]) >= 2);
    // 合図だけでなく、実際に二挺以上が放った瞬間を拾う。
    let firing = 0;
    for (let ui = 0, US = g.units; ui < US.length; ui++) { const u = US[ui]; if (u.alive && u.type === 'gun' && u.fireT > 0) firing++; }
    if (!first && firing >= 2 && !state.volley) battleEvent(rt, EVENT_VOLLEY, g.anchor, g, g.team);
    state.volley = firing >= 2;
    state.routed = !!g.routed;
    state.order = g.order;
    if (g.commanderAdvanceAt !== undefined && state.advance !== g.commanderAdvanceAt) {
      if (!first) battleEvent(rt, EVENT_COMMANDER_ADVANCE, g.commanderPush ? g.commanderPush.pos : g.anchor, g, g.team);
      state.advance = g.commanderAdvanceAt;
    }
    if (g.commanderLostAt !== undefined && state.lost !== g.commanderLostAt) {
      // 組の頭（侍）を「大将」と呼ばない。大将は武将と総大将だけ。
      if (!first) battleEvent(rt, EVENT_COMMANDER_KILLED, g.anchor, g, g.team, !g.commanderLostMinor, g.commanderLostMinor ? `${g.team === 0 ? '味方' : '敵'}の組頭が討たれた` : '');
      state.lost = g.commanderLostAt;
    }
  }
  E.routed[0] = routed0; E.routed[1] = routed1;
  // 通過は近くへ入った時だけ。同じ馬を八秒おきに報せず、離れたら次の通過を待つ。
  // 四分の一秒ごとの走査で、兵を増やさず弱い参照を使い回す。
  for (let ui = 0, US = rt.army.units; ui < US.length; ui++) {
    const u = US[ui];
    if (!u.alive || u.isPlayer || u.fleeing || u.type === 'dummy' || !u.mounted || !u.mv) {
      E.cavalry.delete(u); continue;
    }
    const dx = u.pos.x - P.x, dz = u.pos.z - P.z, d2 = dx * dx + dz * dz;
    if (d2 > 1024) { E.cavalry.delete(u); continue; }
    if (u.mv.x * u.mv.x + u.mv.z * u.mv.z <= 25 || d2 >= 784 || E.cavalry.has(u)) continue;
    E.cavalry.add(u);
    if (!first) battleEvent(rt, EVENT_CAVALRY_PASS, u.pos, u.group, u.team);
  }
  // 同じ使番が走り続けているだけで、出発を何度も知らせない。
  for (let ci = 0, CS = rt.couriers; ci < CS.length; ci++) {
    const c = CS[ci];
    if (!c.m.visible || c.st?.mode !== 'out') { E.couriers.delete(c); continue; }
    if (E.couriers.has(c)) continue;
    const dx = c.m.position.x - P.x, dz = c.m.position.z - P.z;
    if (dx * dx + dz * dz >= 3600) continue;
    E.couriers.add(c);
    if (!first) battleEvent(rt, EVENT_MESSENGER, c.m.position, null, 0);
  }
  for (let fi = 0, FS = rt.world.fires; fi < FS.length; fi++) {
    const f = FS[fi];
    if (E.fires.has(f)) continue;
    E.fires.add(f);
    if (!first && f.big && !f.torch) battleEvent(rt, EVENT_FIRE_START, f, null, null, f.size >= 3);
  }
  // 軽い大軍も同じ口へ。本物の兵に替わっただけの時は援軍に数えない。
  for (let ki = 0, KS = rt.world.clashes || NO_LIST; ki < KS.length; ki++) {
    const C = KS[ki];
    let state = E.clashes.get(C);
    if (!state) {
      state = { a: false, b: false, surges: C.surges || 0, cav: new WeakSet() };
      E.clashes.set(C, state);
      if (first) { state.a = C.A.routed; state.b = C.B.routed; }
    }
    if (!first) {
      if (C.A.routed && !state.a) battleEvent(rt, EVENT_UNIT_BREAK, C, null, (C.A.P || C.A).team, true);   // 側の持ち物（P）が無い斬り合いでも落ちない
      if (C.B.routed && !state.b) battleEvent(rt, EVENT_UNIT_BREAK, C, null, (C.B.P || C.B).team, true);
      if (C.surges > state.surges) battleEvent(rt, EVENT_REINFORCEMENT, C);
    }
    state.a = C.A.routed; state.b = C.B.routed; state.surges = C.surges || 0;
    for (let vi = 0, VS = C.cav; vi < VS.length; vi++) { const cv = VS[vi]; if (cv.t >= 0 && cv.t <= cv.secs && !state.cav.has(cv)) {
      // 軽い騎馬も出発点ではなく、今通っている場所で拾う。
      const k = Math.min(1, cv.t / cv.secs), at = E.position;
      at.x = cv.x + (cv.tx - cv.x) * k; at.z = cv.z + (cv.tz - cv.z) * k;
      const dx = at.x - P.x, dz = at.z - P.z;
      if (dx * dx + dz * dz >= 784) continue;
      if (first || battleEvent(rt, EVENT_CAVALRY_PASS, at, null, cv.E === C.A ? C.B.P.team : C.A.P.team)) state.cav.add(cv);
    } }
  }
}

function present(rt, E, e, level, sub = e.sub) {
  const hud = rt.hud, notices = hud.notices;
  const text = sub ? e.text + '\n' + sub : e.text;
  // 三枠と同文の間隔は共通の知らせに任せ、既存の見出しが終わるまで保留する。
  if (hud.bannerT > 0 || hud.bannerQ.length || rt.t - (rt._bannerT ?? -99) < 8 ||
      !notices.room(0) || !notices.repeatOk(e.text) || !notices.repeatOk(text)) return false;
  if (level === 2) {
    rt.banner(e.text, sub);
    // 見出しが断られた（bannerAllowed・同じ文の八秒）なら、この出来事は字にせず終える（毎コマ出し直さない。11/6 長久手・森部の頼み）
    if (!hud.bannerQ.length) { e.pending = false; return false; }
    E.large = E.clock;
  } else {
    notices.push(e.text, 55, 3);
    if (!notices.queue.some(item => item.text === e.text)) { e.pending = false; return false; }
    hush(1);
  }
  e.level = level;
  const record = E.log[e.logIndex];
  if (record.type === e.type && record.t === e.t) record.level = level;
  // 近くの隊旗の返事を使い回す。カメラや操作は奪わない。
  if (!S.reduceMotion && e.group && e.group.count && !e.group.routed) {
    for (const st of e.group.stds || []) if (st.userData.std) st.userData.std.dipT = level === 2 ? 1.6 : 0.9;
  }
  e.pending = false;
  E.shown = E.clock;
  if (level > 0) E.medium = E.clock + gap(rt, E);
  return true;
}

// 城攻めの門突破は、その場の見出しと共通の出来事を一つにまとめる。
export function showGateBreak(rt, text, sub = '') {
  const E = rt.events, e = E && E.slots[TYPES.indexOf(EVENT_GATE_BREAK)];
  if (!e || !e.pending) return;
  e.text = text; e.sub = sub; e.big = true;
  copy(E.log[e.logIndex], e);
  if (E.clock - E.shown >= 8) present(rt, E, e, 2, sub);
}

export function battleEventsTick(rt, dt) {
  const E = rt.events;
  if (!E || rt.over || rt.def.dojo || !rt.player.u.alive) return;
  // 奇襲前・題の溜めでは時計も止める。台詞や任務の段取りは変えない。
  if (rt.flags.quiet || (rt.prelude && rt.prelude !== 'done')) return;
  E.clock += dt;
  E.scan -= dt;
  if (E.scan <= 0) { E.scan = 0.25; scan(rt, E, false); }
  let best = null;
  for (let si = 0, SL = E.slots; si < SL.length; si++) {
    const e = SL[si];
    if (!e.pending) continue;
    // 通過や射撃を一分後に報せない。大は三十秒、小は十二秒で姿だけの出来事に戻す。
    if (rt.t - e.t > (e.big ? 30 : 12)) { e.pending = false; continue; }
    if (!best || (e.big && !best.big) || (e.big === best.big && e.t < best.t)) best = e;
  }
  if (best && best.big && E.clock - E.large >= 12 && E.clock - E.shown >= 8) {
    present(rt, E, best, 2, best.sub);
  } else if (E.clock >= E.medium && E.clock - E.shown >= 8) {
    // 中は戦の長さと出来事の数に合わせて20〜60秒の間に一度。出来事の無い時に「味方の隊は〜」の埋め草の知らせは出さない（五1・11/6 共通の係）
    if (best) present(rt, E, best, best.big ? 2 : 1);
  }
  // 小は元からある倒れ方・煙・蹄・使番の姿だけ。字や大音量を重ねない。
}
