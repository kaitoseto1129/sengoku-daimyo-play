// 二窓の二人 Co-op（オンライン P0・docs/online_design_1111.md）。URL に ?coop=host / ?coop=guest（&room=名）が付いた時だけ main.js が読む。
// ソロの戦は一行も変えない：Battle の口は main.js の「戦が始まった所」の一行だけ。
//
// 作り（設計 3・4 章の P0 の切り詰め）：
//   ホスト（窓A）＝今の戦そのまま。戦の進み・任務・勝ち負けを持ち、全部隊の状態を流す（snap）。
//   客（窓B）＝同じ戦を自分の端末で組み立てる（地形・建物・隊）。戦の台詞・任務・印・終わりはホストから受けた物だけを出し、
//             隊は snap の中心・人数へ寄せる。自分の武将（P2）は自分の端末で歩く。
//   お互いの武将は「相手の分身（busho 一人＋侍三人の小さな隊）」として自分の端末に立ち、受けた位置へ動く（me / snap.pl）。
// 送る物：snap（部隊・変わった物だけ）・me（自分の武将と隊の頭）・ev（台詞・札・任務・終わり）・pins（行き先の印）・sig（合図）。
// 足軽一人ずつの座標は送らない。
import * as THREE from 'three';
import { openSession } from './net_session.js';
import { allyGroup } from './bhelp.js';
import { playerLook, mibunStep } from './player.js';
import * as chk from './net_check.js';
const K1287 = typeof location === 'undefined' || !/[?&]k1287=0(&|$)/.test(location.search);
import { mountSignalRing, showPicker, showResult } from './net_coop_ui.js';
import { isEn } from './i18n.js';

const K1219GK = typeof location === 'undefined' || !/[?&]k1219gk=0/.test(location.search);
// K836 12/19：待合から出た戦は、皆の読み込みが済んでから主の合図で一緒に開戦の札を押す（着いた順に押すと、遅い端末が着いた時に戦が先へ進んでいる）。
//   人数は net_lobby.js が部屋の名の尻に付ける（lbXXXX…-4）。付いていない部屋と ?k1219ld=0 は前の形（着いた順）。待つ上限は主 60秒・客 75秒（?ldwait=秒 で道具が延ばす）
const K1219LD = typeof location === 'undefined' || !/[?&]k1219ld=0/.test(location.search);
const SNAP_MS = 100, ME_MS = 100, PIN_MS = 1000, KEEP_S = 2, FAR_EVERY = 5, NEAR_M = 90;
const r1 = (v) => Math.round(v * 10) / 10;
const keyOf = (g, seen) => { const base = g.name || g.label || (g.faction + ':' + g.team); const n = seen[base] = (seen[base] || 0) + 1; return base + '#' + n; };
// 合図：絵だけ（字は使わない）。色と形で分ける。
//   attack 赤い三角（上向き）／hold 青い四角／here 黄の丸／help 橙の二重の輪／retreat 白の下向き三角
const SIG = {
  attack: { col: 0xd8372a, shape: 'tri' }, hold: { col: 0x3b78d8, shape: 'box' }, here: { col: 0xe8c43a, shape: 'ball' },
  help: { col: 0xf08a24, shape: 'ring2' }, retreat: { col: 0xf1efe6, shape: 'tridown' },
  // 総大将の命（online_spec 1章）：総大将だけが出せる。他人は動かせず、相手の画面に紫の大きな印が立つだけ
  //   右翼前進＝右向きの矢／中央維持＝横長の壁／左翼包囲＝左向きの矢／予備待機＝三つの玉
  ordR: { col: 0xa04ad8, shape: 'arrR', ord: true }, ordC: { col: 0xa04ad8, shape: 'wall', ord: true },
  ordL: { col: 0xa04ad8, shape: 'arrL', ord: true }, ordW: { col: 0xa04ad8, shape: 'dots', ord: true },
};
export const SIG_KINDS = Object.keys(SIG).filter((k) => !SIG[k].ord);
export const ORD_KINDS = Object.keys(SIG).filter((k) => SIG[k].ord);
// 始める前に選べる武将（織田家）。その戦にすでに名前のある人は出さない（同じ名前が二人にならないように）
const COOP_GENERALS = ['森可成', '河尻秀隆', '池田恒興', '丹羽長秀', '蜂屋頼隆', '佐久間盛重', '斎藤新五', '坂井政尚'];
// PvP 野戦（&pvp=1）の西の席（敵方）で選べる武将。今川・斎藤・浅井など、その戦の敵方の将を先に、足りなければ汎用の名で
const WEST_GENERALS = ['岡部元信', '朝比奈泰朝', '鵜殿長照', '瀬名氏俊', '庵原忠縁', '三浦義就', '長井道利', '日比野清実'];
const candidates = (rt, side = 0) => {
  const used = new Set();
  for (const u of rt.army.units || []) if (u.name) used.add(u.name);
  return (side ? WEST_GENERALS : COOP_GENERALS).filter((n) => !used.has(n)).slice(0, 8);
};
const SIG_LIFE = 6, SIG_MAX = 48;   // 秒・同時に立つ合図の上限（八人が続けて出しても足りる）

// 相手の分身（武将一人と侍三人）。名前は頭上の名札にそのまま出る。
function makeRemote(rt, name, at, team = 0) {
  // K1287・K1288（kaito 12/21「友達招待してプレイすると、友達が森可成になる。森可成じゃなくて弥五郎二人にして」「8人ぐらいで固まって動き始めるのやめて」）：
  //   味方の席の友達は、自分と同じ弥五郎の姿（本人と同じ作り・名も弥五郎）一人で立てる。前は武将一人と侍三人の旗本で、自分の組と合わせて
  //   八人ほどが一塊で動いた。選ぶ武将の名は通信の席の印に残すだけ。?k1287=0 で前
  if (K1287 && !team) {
    const g = rt.army.addGroup({ team: 0, faction: rt.def?.sides?.a?.faction || 'oda', fixed: true, noAI: true, noRout: true, order: 'hold', aggro: 0, name: '弥五郎（友）', anchor: { x: at.x, z: at.z }, facing: 0, width: 2, formation: 'line' });
    const u = rt.army.addUnit(g, { type: 'player', x: at.x, z: at.z, heading: 0, ...playerLook(rt.G, mibunStep(rt.G, rt.def)), ...(rt.def.playerLook || {}), myKb: undefined });   // K1840：作った兜は本人だけ（友は位の兜）
    u.name = '弥五郎'; u.invuln = true; u.noHead = true;
    g.noRetinue = true; g.netRemote = true; g.netName = name;
    return g;
  }
  // 西の席（敵方）の分身は、その戦の敵の家の見た目と旗で立てる
  const foe = team ? rt.army.groups.find((x) => x.team === 1 && x.faction && !x.civ) : null;
  //   侍は本物の兵の上限（K1270・units.js）の外（capKeep＝一度きり）。前は上限に達した戦で侍が削られ、武将一人だけが立った。
  //   noRetinue は立てる前に渡す（後だと共通の旗本の足しが侍六・足軽八を足し得る）。noSleepFar・_k781Hold は主の組の写しと同じ（兵の枠の片付けに抜かせない）
  const g = allyGroup(rt, { fixed: true, noAI: true, noRout: true, noRetinue: true, capKeep: 3, fullStrength: true, order: 'hold', aggro: 0, name: name + 'の旗本', anchor: { x: at.x, z: at.z }, facing: 0, width: 2, formation: 'line', team, ...(foe ? { faction: foe.faction } : {}) },
    [{ type: 'busho', n: 1, o: { name, invuln: true, horse: false } }, { type: 'samurai', n: 3 }]);
  g.netRemote = true; g.noSleepFar = true; g._k781Hold = true; g.capKeep = 1;
  return g;
}
// 分身の体（武将本人の一人）を返す口。K1287 で東の分身は type 'player'（弥五郎一人）、西と ?k1287=0 は武将（busho）＋侍三人。
//   討たれた後の体も返す（生きているかは呼ぶ側で見る）。分身の体を探す所は全部ここを通す
const bodyIn = (g) => g.units.find((u) => u.type === 'player' || u.type === 'busho') || null;
const aliveBody = (g) => { const b = g && bodyIn(g); return b && b.alive ? b : null; };
// 攻城の客に見せる主の組。主の組は客も自分の組を持つので隊の行（snap.g）では送らない。区画を落とすのは主の世界の主の組なので、
//   敵の側（西）の客がいる攻城の時だけ、一人ずつの位置を別の欄（snap.hs）で送る。その時は東の客にも味方として見せる（4対4）。
//   野戦と味方どうしだけの遊びでは送らない（K1288：友達の後ろに一団を付けない）。古い画面はこの欄を読まない
const hostSquad = (rt, seen) => {
  const out = [];
  for (const g of rt.army.groups) {
    const key = keyOf(g, seen);
    if (!g.isPlayerSquad) continue;
    const men = [];
    for (const u of g.units) if (u.alive && !u.gone && !u.dying) men.push([u.id, u.type, r1(u.pos.x), r1(u.pos.z), r1(u.heading || 0)]);
    if (men.length) out.push([key, g.faction, men]);
  }
  return out;
};
// 客の世界の主の組：兵を主の並びに合わせる（足す・寄せ先を覚える・主で居なくなった者は倒す）。自分の組（isPlayerSquad・rt.squad）には入れない
function syncHostSquad(rt, N, rows) {
  const M = N.hostSquad || (N.hostSquad = new Map());   // 主の兵の番号 → 客の世界の兵（客が斬って倒した者も残し、生き返らせない）
  const live = new Set();
  for (const [key, faction, men] of rows) {
    let g = null;
    for (const u of M.values()) if (u.group.netKey === key) { g = u.group; break; }
    for (const [id, type, x, z, yaw] of men) {
      live.add(id);
      let u = M.get(id);
      if (!u) {
        g || (g = rt.army.addGroup({ team: 0, faction, name: 'net:' + key, netSquad: true, netKey: key, fixed: true, noAI: true, noRout: true, noRetinue: true, noRetinueFill: true, order: 'hold', aggro: 0, anchor: { x, z }, facing: yaw, width: 3, formation: 'line' }));
        g.netSquad = true; g.netKey = key; g.noRetinue = true;
        // 客の世界の戦の仕組みに崩させない（二人の Chrome の通しで、外されて画面から消えた・別の隊へ抜かれて客の組に斬られた）：
        //   noSleepFar・_k781Hold＝本物の兵の枠を空ける片付け（real_focus.js・depth_reserve.js）、capKeep＝将の旗本の足し（lord_retinue.js の swapFar）
        g.noSleepFar = true; g._k781Hold = true; g.capKeep = 1;
        u = rt.army.addUnit(g, { type, x, z, heading: yaw });
        // 東の客には味方：客の世界の傷は付けない（主の便りでだけ倒れる）。西の客は自分の手で斬れるまま
        if (N.myTeam !== 1) u.invuln = true;
        u.netId = id; M.set(id, u);
      }
      u.netAt = { x, z, yaw };
    }
  }
  for (const [id, u] of M) {
    if (live.has(id)) continue;
    M.delete(id);
    if (!u.alive) continue;
    N.trim = true; const A = rt.army; A._k708R = (A._k708R || 0) + 1;
    try { A.kill(u, null); } catch (e) { /* 倒れ */ } finally { N.trim = false; A._k708R--; }
  }
}
function glideSquad(rt, N, dt) {
  if (!N.hostSquad) return;
  const k = 1 - Math.exp(-dt * GLIDE_K);
  for (const u of N.hostSquad.values()) {
    const T = u.netAt;
    if (!u.alive || !T) continue;
    const dx = T.x - u.pos.x, dz = T.z - u.pos.z, far = dx * dx + dz * dz > 100, kk = far ? 1 : k;
    u.pos.x += dx * kk; u.pos.z += dz * kk; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); u.heading = T.yaw;
    if (far) u._netWarp = true;
  }
}
// 11/30 K738（online_game_gijutsu.md の手3・遅れを隠す）：前は届くたび（10Hz）に半分ずつ跳び、間のコマは止まって階段に動いた。
//   届いた位置と速さを覚えるだけにし、毎コマ glide() で寄せる（少し先を読む・0.25秒まで）。30m より遠い時は前と同じく一度に移す。
const LEAD_S = 0.25, GLIDE_K = 10, MAX_V = 12;
function place(rt, g, p) {
  if (!g || !p || g.netAI || !rt.world) return;   // 戦を片付けた後に届いた便りは捨てる（結果の後に誤りが出続けた）
  const now = performance.now(), T = g.netTgt;
  let vx = 0, vz = 0;
  if (T) {
    const s = (now - T.at) / 1000;
    if (s > 0.03 && s < 0.6) {
      vx = (p.x - T.x) / s; vz = (p.z - T.z) / s;
      const sp = Math.hypot(vx, vz); if (sp > MAX_V) { vx *= MAX_V / sp; vz *= MAX_V / sp; }
      vx = (vx + T.vx) / 2; vz = (vz + T.vz) / 2;   // 届く間の揺れで速さが跳ねないよう、前の速さと半々
    }
  }
  g.netTgt = { x: p.x, z: p.z, sq: p.sq || [], yaw: p.yaw, at: now, vx, vz };
  glide(rt, g, now, T ? 0 : 1);   // 初めの一回は届いた所へそのまま立てる
}
function glide(rt, g, now, dt) {
  const T = g.netTgt;
  if (!T || g.netAI) return;
  const lead = Math.min(LEAD_S, (now - T.at) / 1000), ox = T.vx * lead, oz = T.vz * lead;
  const k = dt >= 1 ? 1 : 1 - Math.exp(-dt * GLIDE_K);
  let i = 0;
  for (const u of g.units) {
    if (!u.alive) continue;
    const s = i === 0 ? null : T.sq[Math.min(i - 1, T.sq.length - 1)];
    const tx = (s ? s[0] : T.x) + ox, tz = (s ? s[1] : T.z) + oz;
    const dx = tx - u.pos.x, dz = tz - u.pos.z;
    let kk = dx * dx + dz * dz > 900 ? 1 : k;
    // 脇の侍は相手の組の者の位置へ寄る（組の者が倒れると寄せ先が入れ替わる）。画面に映っている間は跳ばさず走らせる（映った兵が急に消えない）
    if (i > 0 && dt < 1 && u.offscreen === false) kk = Math.min(k, MAX_V * dt / (Math.hypot(dx, dz) || 1));
    u.pos.x += dx * kk; u.pos.z += dz * kk; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z);
    if (i === 0 && T.yaw != null) u.heading = T.yaw;
    u.mv && (u.mv.x = 0, u.mv.z = 0);
    i++;
  }
}
const sqSpots = (rt) => {
  const out = [];
  for (const s of (rt.squad || [])) if (s && s.alive && out.length < 3) out.push([r1(s.pos.x), r1(s.pos.z)]);
  return out;
};
const meOf = (rt) => { const u = rt.player.u; return { x: r1(u.pos.x), z: r1(u.pos.z), yaw: r1(u.heading || 0), hp: Math.round(u.hp), g: rt.player.guard || u.guard ? 1 : 0, dn: rt.net?.meDown ? 1 : 0, sq: sqSpots(rt) }; };
// ev に載せられる引数だけ（文字・数・真偽）。関数や物を含む呼び出しは流さない
const plain = (a) => a.every((x) => x == null || ['string', 'number', 'boolean'].includes(typeof x));

// 右上の札の並び：戦の筋書きは札を直に書き換える（済へ戻す・抜く・objRemove）。主の並びは変わった時だけ snap.ob で送り、客はそれに合わせる。
//   前は客の筋書きが客の画面の札を開き直し、主では済んだ任務が客の右上に残った。客だけの札（p2＝先手の備を支えよ）は残す。古い画面はこの欄を読まない
const rowSame = (o, r) => o.id === r[0] && o.text === r[1] && o.kind === r[2] && (o.state || '') === r[3] && (o.progress || '') === r[4];
function rowsIfChanged(rt, N, all) {
  const L = rt.objectives, was = N.sentRows;
  if (!L) return undefined;
  if (!all && was && was.length === L.length && L.every((o, i) => rowSame(o, was[i]))) return undefined;
  return (N.sentRows = L.map((o) => [o.id, o.text, o.kind, o.state || '', o.progress || '']));
}
function syncRows(rt, rows) {
  const L = rt.objectives;
  if (!L || !rows) return;
  let i = 0, same = true;
  for (const o of L) { if (o.id === 'p2') continue; if (!rows[i] || !rowSame(o, rows[i])) { same = false; break; } i++; }
  if (same && i === rows.length) return;
  const out = rows.map(([id, text, kind, state, progress]) => Object.assign(L.find((o) => o.id === id) || { id, t: rt.t }, { text, kind, state, progress }));
  for (const o of L) if (o.id === 'p2') out.push(o);
  rt.objectives = out;
  if (rt.missionGuide) rt.missionGuide.scan = 0;
}

// 分身の隊を AI に渡す／戻す（切断と戻り。設計 6 章）
function handToAI(rt, g) {
  if (!g || g.netAI) return;
  g.netAI = true; g.noAI = false; g.fixed = false; g.order = 'attack'; g.aggro = 14; g.seekRange = 60; g.noRout = false;
  for (const u of g.units) { u.noTarget = false; }
}
function handBack(rt, g) {
  if (!g || !g.netAI) return;
  g.netAI = false; g.noAI = true; g.fixed = true; g.order = 'hold'; g.aggro = 0; g.noRout = true;
}

// 合図の絵（地面の輪と立つ印）。時間で薄くなって消える
function makeSignal(rt, kind, x, z) {
  const S = SIG[kind]; if (!S) return null;
  const y = rt.world.heightAt(x, z);
  const grp = new THREE.Group(); grp.position.set(x, y, z);
  const mat = new THREE.MeshBasicMaterial({ color: S.col, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.8, 32), mat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; grp.add(ring);
  if (S.shape === 'ring2') { const r2 = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.1, 32), mat); r2.rotation.x = -Math.PI / 2; r2.position.y = 0.15; grp.add(r2); }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5, 6), mat); pole.position.y = 2.5; grp.add(pole);
  let top;
  if (S.shape === 'tri' || S.shape === 'tridown') { top = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.5, 3), mat); top.position.y = 5.8; if (S.shape === 'tridown') top.rotation.z = Math.PI; }
  else if (S.shape === 'arrR' || S.shape === 'arrL') { top = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3, 3), mat); top.position.y = 6.2; top.rotation.z = S.shape === 'arrR' ? -Math.PI / 2 : Math.PI / 2; }
  else if (S.shape === 'wall') { top = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1, 0.5), mat); top.position.y = 6; }
  else if (S.shape === 'dots') { top = new THREE.Group(); for (let i = -1; i <= 1; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 8), mat); d.position.set(i * 1.8, 0, 0); top.add(d); } top.position.y = 6; }
  else if (S.shape === 'box') { top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), mat); top.position.y = 5.7; }
  else { top = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8), mat); top.position.y = 5.7; }
  grp.add(top);
  rt.scene.add(grp);
  return { grp, mat, t: 0, kind, spin: top };
}

export function attachCoop(rt, game, { role, room, general } = {}) {
  const q = location.search;
  // K735：名前で招いた二人（net_invite.js）は URL でなく window.__coop { role, room, kind } で来る
  const W = (typeof window !== 'undefined' && window.__coop) || null;
  if (W) W.used = true;   // この戦に差した印（main.js の stopBattle が、この戦の終わりで外す）
  role = role || W?.role || (/[?&]coop=guest/.test(q) ? 'guest' : 'host');
  room = room || W?.room || (/[?&]room=([\w-]+)/.exec(q) || [])[1] || 'okehazama';
  general = general || W?.general || (/[?&]general=([^&]+)/.exec(q) || [])[1];   // K836 待合（net_lobby.js）は席ごとの武将を持たせて来る
  if (general) general = decodeURIComponent(general);
  const host = role === 'host';
  // &net=rtc：別々の機械の四人が WebRTC でホストに集まる（既定は同じブラウザの窓どうし bc）
  const kind = W?.kind || (/[?&]net=rtc\b/.test(q) ? 'rtc' : 'bc');
  // &pvp=1：4対4 の野戦の席（0〜3 が東＝味方の側・4〜7 が西＝敵の側）。客は &side=west で西の席を頼む（ホストは東の 0）
  const pvp = /[?&]pvp=1\b/.test(q), mySide = !host && /[?&]side=west\b/.test(q) ? 1 : 0;
  const S = openSession({ role, room, kind, slots: 8, sides: pvp, side: mySide, general: general || rt.G?.name || '' });
  const teamOf = (slot) => (pvp && slot >= 4 ? 1 : 0);
  // remotes：席（slot）ごとの相手の分身。席は戻っても同じ（切れた席は空きになり、戻った人が入る）
  const N = { role, host, pvp, teamOf, S, rt, remotes: new Map(), snapK: 0, snaps: 0, applied: 0, mes: 0, evs: 0, pinsGot: 0, sigs: [], maxK: 0, gotK: 0, firstK: 0, last: {}, log: [], aiTakeovers: 0, handBacks: 0, picks: new Map(), taken: [], myPick: null, ended: false, dispose: null };
  Object.defineProperty(N, 'remote', { get() { return N.remotes.values().next().value?.g || null; } });
  // 12/18 kaito「二人プレイで、ほかの遊び手の位置が右上の地図に」：同じ側の遊び手の居場所・向き・名前を地図へ渡す（coop_map_marks.js）。
  //   抜けた席は AI が継ぐ（handToAI の netAI）か remotes から消えるので、印も消える。討たれた人（down）と対戦の敵は出さない。?k1218peer=0 で前
  rt.mapPeers = () => {
    const me = teamOf(host ? 0 : S.slot), out = [];
    for (const R of N.remotes.values()) {
      if (R.down || R.g.netAI || teamOf(R.slot) !== me) continue;   // 抜けて AI が継いだ席（netAI）は印を消す
      const u = aliveBody(R.g) || R.g.units.find((x) => x.alive);
      if (u) out.push({ x: u.pos.x, z: u.pos.z, heading: u.heading || 0, name: R.g.netRemote ? '弥五郎' : R.name });   // K1287：小地図の友達の札も弥五郎（前は選んだ武将の名＝森可成）
    }
    return out;
  };
  rt.net = N;
  window.__net = N;
  const timers = [];   // 繰り返しと遅れ送り。抜ける時（dispose）にまとめて止める（clearInterval は setTimeout も止める）
  const every = (ms, f) => timers.push(setInterval(f, ms));
  // K836 待合（net_lobby.js）で皆が準備完了を押した戦は、開戦の札（戦いを始める）を自分で押す。皆の読み込みを待ち、主の合図で揃えて押す（K1219LD）
  if (W?.lobby) {
    const need = K1219LD ? +((/-(\d)$/.exec(room) || [])[1] || 0) : 0;
    const waitMs = (+((/[?&]ldwait=(\d+)/.exec(q) || [])[1] || 0) || (host ? 60 : 75)) * 1000;
    const LS = N.lobbyStart = { need, loaded: new Set(), ready: false, go: need < 2, t0: 0, pressed: false, nocard: false, spoke: new Set(), first: new Map(), why: need < 2 ? 'old' : '' };
    // 待つ間は、手で押しても始まらない（札は薄く見せる）
    const block = (e) => { if (!LS.go && e.target?.closest?.('#intro-go')) { e.stopPropagation(); e.preventDefault(); } };
    document.addEventListener('click', block, true);
    S.on('msg', (m) => {
      if (m.t === 'ld' && host) { LS.spoke.add(m.from); if (m.r) LS.loaded.add(m.from); if (LS.go) S.send({ t: 'lgo' }, m.from); }   // r＝札を押せる所まで済んだ。遅れて着いた客にはすぐ合図を返す
      else if (m.t === 'lgo' && !host && !LS.go) { LS.go = true; LS.why = 'host'; }
    });
    let k = 0, after = 0;
    const tick = setInterval(() => {
      const b = document.getElementById('intro-go'), it = document.getElementById('intro');
      const can = !!(b && it && !it.hidden && !b.disabled && b.getClientRects().length);
      if (can && !LS.ready) { LS.ready = true; LS.t0 = performance.now(); }
      // 釦の無い札の戦（桶狭間の奇襲の型・初めての戦＝hud_opening.js の immediate）は、札がひとりでに閉じて進軍が始まる。合図までは戦の歩みを止めて待つ
      if (need >= 2 && !LS.pressed && !can && !LS.nocard && rt.begunAt && !game.hud?.introWaiting && !game.deployment && !game.pendingIntro && !(it && !it.hidden && b)) { LS.nocard = true; if (!LS.ready) { LS.ready = true; LS.t0 = performance.now(); } }
      if (LS.nocard && !LS.pressed) { if (!LS.go) game.paused = true; else { game.paused = false; LS.pressed = true; window.__lobbyPressed = Date.now(); } }
      if (LS.ready && !LS.go) {
        const late = performance.now() - LS.t0 > waitMs;
        if (host) {
          // 済んだ人を数える。抜けた人は待たない。この待ちを知らない古い版の客（四秒たっても便りが無い）は、自分で先に始めているので済みに数える
          let ok = 0, dead = 0; const now = performance.now();
          for (const [id, p2] of S.peers) { if (id === S.id) continue; if (!LS.first.has(id)) LS.first.set(id, now); if (!p2.alive) dead++; else if (LS.loaded.has(id) || (!LS.spoke.has(id) && now - LS.first.get(id) > 4000)) ok++; }
          if (ok >= need - 1 - dead) { LS.go = true; LS.why = 'all'; } else if (late) { LS.go = true; LS.why = 'late'; }
        }
        else if (late) { LS.go = true; LS.why = 'late'; }
      }
      if (!host && need >= 2 && !LS.go && k % 3 === 0) S.send({ t: 'ld', r: LS.ready ? 1 : 0 });   // 済む前から「この待ちを知っている」便りを送る
      if (host && LS.go && need >= 2 && after < 18) { if (after++ % 3 === 0) S.send({ t: 'lgo' }); }   // 合図は幾度か送る（取りこぼし）
      if (b) b.style.opacity = LS.go ? '' : '0.45';
      if (LS.go && can && !LS.pressed) { LS.pressed = true; b.click(); window.__lobbyPressed = Date.now(); }
      if ((LS.pressed && (!host || after >= 18 || need < 2)) || ++k > 3200 || rt.ended || rt.net !== N) { clearInterval(tick); if (!host || need < 2) LS.off(); }
    }, 150);
    LS.off = () => { document.removeEventListener('click', block, true); if (LS.nocard && !LS.pressed && rt.net === N && !rt.ended) { LS.pressed = true; game.paused = false; } };   // 待つ間に片付けられても止めたままにしない
    timers.push(tick);
  }
  // 相手の分身を毎コマ寄せる（戦の時計の after(0) で一コマに一度。片付けた後と分身が AI に移った後は止まる）
  let glideAt = performance.now();
  const glideAll = () => {
    if (N.glideOff || rt.ended || rt.net !== N || !rt.world) return;
    const now = performance.now(), dt = Math.min(0.1, (now - glideAt) / 1000); glideAt = now;
    for (const R of N.remotes.values()) glide(rt, R.g, now, dt);
    glideSquad(rt, N, dt);
    rt.after(0, glideAll, true, true);
  };
  rt.after(0, glideAll, true, true);
  const origin = rt._netOrigin || (rt._netOrigin = {});
  // K1559：二人遊びの結果の札の［ホームへ戻る］（?try=1 の裏・?k1559=0 で前）。下の一人の結果の札があればその釦を押す。
  //   戦は終わって片付け待ちなら札を閉じるだけ（片付けで記録を付けてから一人の結果の札が出る）。どちらでもなければ戦を抜けてホームへ
  const k1559 = typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k1559');
  const endHome = k1559 ? () => {
    const h = document.querySelector('#ev-actions .rs-home');
    if (h) return h.click();
    if (rt.over && !rt.ended) return;
    N.dispose?.(); window.__coop = null; game.leaveBattle();
  } : null;
  const homeLabel = isEn() ? 'Return home' : 'ホームへ戻る';
  const names = ['obj', 'objDone', 'objFail', 'objProgress', 'say', 'banner', 'bark', 'finish', 'marker', 'unmark'];
  for (const f of names) if (!origin[f]) origin[f] = rt[f].bind(rt);
  const slotOf = (id) => S.peers.get(id)?.slot ?? -1;
  const remoteFor = (slot, name, at) => {
    let R = N.remotes.get(slot);
    if (!R) { R = { slot, name, g: makeRemote(rt, name, at, teamOf(slot)), me: null, kills: 0 }; N.remotes.set(slot, R); if (pvp) armDuel(R); }
    else if (name && R.name !== name) { R.name = name; if (R.g.netRemote) R.g.netName = name; else { const u0 = bodyIn(R.g); if (u0) u0.name = name; R.g.name = name + 'の旗本'; } }   // K1287：弥五郎の姿の友達は名を武将の名へ書き換えない
    return R;
  };
  const killsNow = () => rt.stats?.kills || 0;
  // ---- 攻城（&pvp=1&siege=1・K317）：区画（物見櫓・大手の木戸・肩・本丸の口・二の丸・本丸）の状態をホストが持ち、全員へ流す（net_siege.js） ----
  if (pvp && /[?&]siege=1\b/.test(q)) {
    import('./net_siege.js').then((M) => M.attachSiegeNet(rt, {
      host, send: (m) => S.send(m),
      players: () => { const out = []; const u = rt.player?.u; if (u) out.push({ x: u.pos.x, z: u.pos.z, team: 0 }); for (const R of N.remotes.values()) { const b = R.g.units.find((x) => x.alive); if (b && !R.down) out.push({ x: b.pos.x, z: b.pos.z, team: teamOf(R.slot) }); } return out; },
      // 落城の札は決着（endPvp・客は end の why）が一度だけ出す。前はここでも出して二度になった
      onTaken: (k, pr) => { if (!pr.fallen) origin.banner(M.SIEGE_NAMES[k] + '、破る', ''); else if (host) N.endPvp?.(true, '本丸、落ちる'); },
    })).then((L) => { if (N.disposed) { L?.dispose(); return; } N.siege = L; if (!L) N.log.push('siege: この戦は区画なし ' + rt.def?.key); }).catch((e) => N.log.push('siege ' + e.message));
  }
  // ---- 野戦の中の一騎打ち（PvP・K317）：東西の武将どうしの当たりは、斬った側が phit を送り、ホストが受けか当たりかと命を決めて pres で全員へ流す。
  //   一騎打ち（net_duel.js）と同じ決め方（前の左右 70 度で構えていれば受け・上段は受けても 1/4 通る・0.22 秒内の二度目は捨てる）。
  //   命は一騎打ちの命（100）で、NPC の兵の当たりとは別に数える。0 で「討ち取った／討ち取られた」。
  const D = N.duel = { hp: new Map(), log: [], sent: 0, res: 0 };
  const mySlot = () => (host ? 0 : S.slot);
  const hpOf = (sl) => D.hp.get(sl) ?? 100;
  const bodyOf = (sl) => (sl === mySlot() ? rt.player?.u : aliveBody(N.remotes.get(sl)?.g));
  let lastSwing = null, resN = 0;
  const lastAt = new Map();
  function armDuel(R) {
    const b = bodyIn(R.g);
    if (!b) return;
    b.netDuel = (amount, src, opts) => {
      if (!src || !src.isPlayer || R.down || teamOf(R.slot) === teamOf(mySlot())) return;
      const P = rt.player.u;
      if (P.swing && lastSwing === P.swing) return;   // 一振りで一度
      lastSwing = P.swing;
      const m = { t: 'phit', a: mySlot(), d: R.slot, k: (opts && opts.kind) || 'kesa', dmg: Math.round(amount), gb: !!(opts && opts.guardBreak) };
      D.sent++;
      if (host) decideHit(m); else S.send(m);
    };
  }
  function decideHit(m) {
    const now = performance.now();
    if (now - (lastAt.get(m.d) || 0) < 220 || hpOf(m.d) <= 0 || hpOf(m.a) <= 0) return;   // 討たれた者の一撃は捨てる
    const du = bodyOf(m.d), au = bodyOf(m.a);
    if (!du || !au || teamOf(m.a) === teamOf(m.d)) return;
    const dx = au.pos.x - du.pos.x, dz = au.pos.z - du.pos.z, dl = Math.hypot(dx, dz) || 1;
    if (dl > 6) return;   // 届かない所からの当たりは捨てる
    lastAt.set(m.d, now);
    const front = (dx * Math.sin(du.heading || 0) + dz * Math.cos(du.heading || 0)) / dl > 0.34;
    const guard = (m.d === 0 ? !!(rt.player.guard || rt.player.u.guard) : !!N.remotes.get(m.d)?.me?.g) && front;
    const raw = Math.max(5, Math.min(40, +m.dmg || 0));
    const dmg = guard ? (m.gb ? Math.round(raw * 0.25) : 0) : raw;
    D.hp.set(m.d, Math.max(0, hpOf(m.d) - dmg));
    const r = { t: 'pres', n: ++resN, a: m.a, d: m.d, k: m.k, res: guard ? 'block' : 'hit', dmg, hp: [...D.hp.entries()], down: hpOf(m.d) <= 0 };
    S.send(r); applyHit(r);
  }
  // ---- 名乗りと見届けの輪（PvP・K317）：相手の側の武将と 9m に近づくと、相手が名乗り、すぐそばの兵（10m 内・二十人まで）が退いて
  //   二人の周り 8〜10m に輪を作り、真ん中を向いて見届ける。14m より離れるか、どちらかが討たれると輪を解く。
  //   見せ方だけ（各端末で自分の目に見える兵を動かす）。当たりと命はホストの決め（phit→pres）のまま。army_duel.js の AI の一騎打ちは使わない
  //   （あちらは相手を AI で動かし当たりもその場で決めるので、ネットの分身とぶつかる）。
  const RG = N.nanori = { on: null, n: 0, log: [] };
  const ringEnd = (why) => {
    const on = RG.on; if (!on) return;
    for (const w of on.units) { const o = w.u; o.noTarget = w.nt; o.netRing = false; }
    RG.log.push(['end', why, Math.round(rt.t)]); RG.on = null;
  };
  if (pvp) every(100, () => {
    const P = rt.player?.u;
    if (!P || rt.ended) return;
    const me = mySlot();
    if (!RG.on) {
      if (hpOf(me) <= 0) return;
      for (const R of N.remotes.values()) {
        if (R.down || teamOf(R.slot) === teamOf(me)) continue;
        const b = aliveBody(R.g);
        if (!b || Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z) > 9) { if (RG.near === R) RG.near = null; continue; }
        // すれ違っただけで名乗らない：9m 内に一秒いてから
        if (RG.near !== R) { RG.near = R; RG.nearT = rt.t; continue; }
        if (rt.t - RG.nearT < 1) continue;
        const c = { x: (b.pos.x + P.pos.x) / 2, z: (b.pos.z + P.pos.z) / 2 };
        const units = [];
        for (const o of rt.army.units) {
          if (units.length >= 20 || !o.alive || o.isPlayer || o.netRing || o.fleeing || o.isStruct || o.isTaisho || o.isOfficer || o.civ || o.mounted || o.group?.netRemote || o.group?.netSquad || (rt.squad || []).includes(o)) continue;
          if (Math.hypot(o.pos.x - c.x, o.pos.z - c.z) > 10) continue;
          units.push({ u: o, nt: o.noTarget });
          o.netRing = true; o.noTarget = true; o.target = null; o.atk = null; o.swing = null;
        }
        RG.on = { R, b, c, units, t0: rt.t }; RG.n++;
        RG.log.push(['start', R.name, units.length, Math.round(rt.t)]);
        try { rt.army.play('eshout', b.pos, 1.2); } catch (e) { /* 声 */ }
        origin.say(R.name, '我こそは' + R.name + '。いざ、尋常に勝負！', 2.6);
        setTimeout(() => { try { rt.army.play('shout', c, 0.6); } catch (e) { /* どよめき */ } }, 1300);
        return;
      }
      return;
    }
    const on = RG.on, b = on.b;
    if (!b.alive || on.R.down || hpOf(me) <= 0) { ringEnd('down'); return; }
    const d = Math.hypot(b.pos.x - P.pos.x, b.pos.z - P.pos.z);
    if (d > 14 || rt.t - on.t0 > 90) { ringEnd(d > 14 ? 'far' : 'time'); return; }
    on.c.x = (b.pos.x + P.pos.x) / 2; on.c.z = (b.pos.z + P.pos.z) / 2;
    for (const w of on.units) {
      const o = w.u; if (!o.alive) continue;
      o.atk = null; o.swing = null; o.target = null;
      const dx = o.pos.x - on.c.x, dz = o.pos.z - on.c.z, dl = Math.hypot(dx, dz) || 1, r = 8 + (o.id % 3) * 0.9;
      if (dl < r) { const k = Math.min(0.35, r - dl); o.pos.x += dx / dl * k; o.pos.z += dz / dl * k; o.pos.y = rt.world.heightAt(o.pos.x, o.pos.z); }
      o.heading = Math.atan2(on.c.x - o.pos.x, on.c.z - o.pos.z);
    }
  });
  // ---- 討たれた後、副将の隊へ移る（PvP・K317・online_spec 6章）：自分なら、自分の側の近くの名のある将（分身でない・本人の組でない）の所へ移り、
  //   その将になり代わる（その将の体は戦から下げる）。命は戻り、組の士気は下がる。相手なら、分身を作り直す（次の me で立つ）。
  D.moves = [];
  // 討たれている間の守り（invuln）と印を、討たれる前へ戻す（進軍の序などで前から true なら true のまま）
  function standUp() {
    if (!N.meDown) return;
    N.meDown = false;
    const u = rt.player?.u; if (u) u.invuln = N.downInv;
  }
  const westLeader = () => { let w = -1; for (const sl of N.remotes.keys()) if (teamOf(sl) === 1 && (w < 0 || sl < w)) w = sl; return w; };
  // PvP の終わり（ホストだけ）：勝ち負けは東から見た値。西の客は受けて裏返す
  function endPvp(win, why) {
    if (!host || N.ended) return;
    N.ended = true;
    const players = resultPlayers();
    S.send({ t: 'end', win, players, why });
    N.result = { win, players, why };
    origin.banner(why, '');
    setTimeout(() => showResult({ win, players, meSlot: 0, onHome: endHome, homeLabel }), 1500);
  }
  N.endPvp = endPvp;
  function moveToDeputy(m) {
    for (const [sl, h] of [[m.d, 100]]) D.hp.set(sl, h);
    const me = mySlot();
    if (m.d === me) {
      standUp();
      const P = rt.player?.u; if (!P) return;
      const myTeam = teamOf(me);
      let best = null, bd = 1e9;
      for (const u of rt.army.units) {
        if (!u.alive || u.isPlayer || u.team !== myTeam || !u.name || u.group?.netRemote || u.isTaisho || (rt.squad || []).includes(u)) continue;
        const d = Math.hypot(u.pos.x - P.pos.x, u.pos.z - P.pos.z);
        if (d < bd) { bd = d; best = u; }
      }
      const name = best?.name || '';
      if (best) {
        P.pos.x = best.pos.x; P.pos.z = best.pos.z; P.pos.y = rt.world.heightAt(P.pos.x, P.pos.z); P.heading = best.heading || P.heading;
        // 本物の倒れとして下げる（K708 の関所と、客の世界の「本人の手でない倒し」の止めを通す。倒してはいけない将は隠すだけ）
        best.noTarget = true;
        if (!best.mustLive) { const A = rt.army; N.trim = true; A._k708R = (A._k708R || 0) + 1; try { A.kill?.(best, null); } catch (e) { /* 下げる */ } finally { N.trim = false; A._k708R--; } }
        if (best.mesh) best.mesh.visible = false;
        if (best.group && !best.group.noRout) best.group.morale = Math.max(0, (best.group.morale || 100) - 15);
      }
      P.hp = P.maxHp || 100;
      D.moves.push(['me', name, Math.round(rt.t)]);
      origin.banner(name ? name + 'の隊へ移る' : '副将の隊へ移る', '');
    } else {
      const R = N.remotes.get(m.d);
      if (R) { for (const u of R.g.units) if (u.mesh) u.mesh.visible = false; R.g.units.forEach((u) => { u.alive = false; u.gone = true; }); N.remotes.delete(m.d); }
      D.moves.push(['remote', m.d, Math.round(rt.t)]);
    }
  }
  function applyHit(r) {
    D.res++;
    D.log.push([r.n, r.a, r.d, r.k, r.res, r.dmg, r.down ? 1 : 0]);
    for (const [sl, h] of r.hp) D.hp.set(sl, h);
    const me = mySlot(), army = rt.army, du = bodyOf(r.d), au = bodyOf(r.a);
    if (!du) return;
    if (r.res === 'hit') {
      try { army.bleed(du, au || du, r.k, r.dmg / 100, 'torso'); } catch (e) { /* 血は無くても進む */ }
      try { army.hitFlash && army.hitFlash(du.pos.x, army.partY(du, 'torso'), du.pos.z, r.dmg >= 30); } catch (e) { /* 光 */ }
      try { army.play(r.a === me ? 'playerCut' : 'hit', du.pos, 1); } catch (e) { /* 音 */ }
      if (r.d === me) { du.hp = Math.max(1, Math.min(du.hp, hpOf(me))); try { rt.player.feelHit && rt.player.feelHit(r.dmg, au); } catch (e) { /* 揺れ */ } }
      else du.stagger = Math.max(du.stagger || 0, 0.34);
    } else {
      try { army.clashAt(au, du); } catch (e) { /* 火花 */ }
      try { army.play('clash', du.pos, 1); } catch (e) { /* 音 */ }
    }
    if (!r.down) return;
    // 総大将が討たれたら、その側の負け（PvP の勝ち方・online_spec 6章）。東の総大将はホスト（0 番席）、西は西の一番小さい席の人
    if (host && !N.ended) { const west = westLeader(); if (r.d === 0) endPvp(false, '東の総大将、討たれる'); else if (r.d === west) endPvp(true, '西の総大将、討たれる'); }
    // 討死は五秒戻らない（NG-09）。五秒後にホストが「副将へ移る」を全員へ流す
    if (host) timers.push(setTimeout(() => { if (rt.ended || N.ended) return; D.hp.set(r.d, 100); const mv = { t: 'pmove', d: r.d }; S.send(mv); moveToDeputy(mv); }, 5000));
    const R = N.remotes.get(r.d);
    if (r.d === me) { const u = rt.player.u; if (!N.meDown) N.downInv = u.invuln; u.hp = 1; u.invuln = true; N.meDown = true; origin.banner('討ち取られた', ''); }
    else {
      if (r.a === me) origin.banner((R?.name || '') + '、討ち取った', '');
      if (R) { R.down = true; const b = bodyIn(R.g); if (b) { b.netDuel = null; b.invuln = false; army._k708R = (army._k708R || 0) + 1; try { army.kill(b, au); } catch (e) { /* 倒れ */ } finally { army._k708R--; } } }
    }
  }

  // ---- 合図（絵だけ）：長押しの輪・左の釦・Alt+1〜5 ----
  const sigs = N.sigs;
  const dropSig = (i) => { const s2 = sigs[i]; rt.scene.remove(s2.grp); s2.grp.traverse((o) => o.geometry?.dispose()); s2.mat.dispose(); sigs.splice(i, 1); };
  const show = (kind, x, z) => { const s2 = makeSignal(rt, kind, x, z); if (s2) { if (sigs.length >= SIG_MAX) dropSig(0); sigs.push(s2); } };
  // 届いた合図：名は SIG の自分の物だけ、場所は地図の内。総大将の命（ord）は客から受けない
  const gotSig = (m, fromHost) => { if (typeof m.kind === 'string' && Object.hasOwn(SIG, m.kind) && (fromHost || !SIG[m.kind].ord) && chk.pos(m, rt.world)) show(m.kind, m.x, m.z); };
  N.signal = (kind, at) => {
    if (!SIG[kind] || rt.ended || !rt.player?.u) return false;
    if (SIG[kind].ord && !host) return false;   // 命は総大将（ホスト）だけ
    const u = rt.player.u, h = u.heading || 0;
    let x = u.pos.x + Math.sin(h) * 6, z = u.pos.z + Math.cos(h) * 6;
    if (at && at.wx != null) { x = at.wx; z = at.wz; }
    show(kind, x, z);
    S.send({ t: 'sig', kind, x: r1(x), z: r1(z) });
    return true;
  };
  // 画面の点を地面の点にする（長押しした所に合図が立つ）
  const ground = (px, py) => {
    try {
      const cv = document.querySelector('canvas'); const r = cv.getBoundingClientRect();
      const ndc = new THREE.Vector2(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1);
      const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, rt.camera);
      const P = rt.player.u.pos; const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -P.y);
      const hit = new THREE.Vector3();
      if (!ray.ray.intersectPlane(pl, hit)) return null;
      const d = Math.hypot(hit.x - P.x, hit.z - P.z);
      if (d > 60) { hit.x = P.x + (hit.x - P.x) * 60 / d; hit.z = P.z + (hit.z - P.z) * 60 / d; }
      return { wx: hit.x, wz: hit.z };
    } catch (e) { return null; }
  };
  const ringKinds = host ? [...SIG_KINDS, ...ORD_KINDS] : SIG_KINDS;
  // K735：ホストの輪には総大将の命（ord）も並ぶので、色もその分を持つ（前は合図の五つだけで、ホストの輪を作る所で落ちて二人遊びが動かなかった）
  const colors = Object.fromEntries(ringKinds.map((k) => [k, SIG[k].col]));
  N.ring = mountSignalRing({ kinds: ringKinds, colors, onPick: (kind, at) => N.signal(kind, at ? ground(at.x, at.y) : null) });
  const onKey = (e) => {
    if (!e.altKey) return;
    const k = { Digit1: 'attack', Digit2: 'hold', Digit3: 'here', Digit4: 'help', Digit5: 'retreat', Digit6: 'ordR', Digit7: 'ordC', Digit8: 'ordL', Digit9: 'ordW' }[e.code];
    if (k) { N.signal(k); e.preventDefault(); }
  };
  document.addEventListener('keydown', onKey);
  every(50, () => {
    for (let i = sigs.length - 1; i >= 0; i--) {
      const s2 = sigs[i]; s2.t += 0.05;
      s2.mat.opacity = Math.max(0, Math.min(0.9, (SIG_LIFE - s2.t) / 1.5));
      s2.spin.rotation.y += 0.08;
      if (s2.t >= SIG_LIFE) dropSig(i);
    }
  });

  const resultPlayers = () => {
    const players = [{ slot: 0, name: rt.G?.name || '主人公', kills: killsNow() }];
    for (const R of N.remotes.values()) players.push({ slot: R.slot, name: R.name, kills: R.kills || 0 });
    return players;
  };

  if (host) {
    // ---- ホスト：出来事を流す。戦の関数はそのまま働き、呼ばれたら同じ引数を客へ送る ----
    for (const f of ['obj', 'objDone', 'objFail', 'objProgress', 'say', 'banner', 'bark', 'finish']) {
      rt[f] = function (...a) {
        const r = origin[f](...a);
        if (plain(a)) S.send({ t: 'ev', f, a });
        N.evs++;
        return r;
      };
    }
    const broadcastTaken = () => { N.taken = [...N.picks.values()]; S.send({ t: 'taken', list: N.taken }); };
    S.on('join', (j) => {
      const R = N.remotes.get(j.slot);
      if (R) { handBack(rt, R.g); N.handBacks++; }   // 戻り：AI から人へ
      S.start({ battle: rt.def?.key || '' });
      N.full = true;
      S.send({ t: 'taken', list: N.taken }, j.id);
    });
    S.on('leave', (j) => {   // 切断：その席の分身の隊を AI が継ぐ（隊も武将も消さない）
      const R = N.remotes.get(j.slot);
      if (R) { handToAI(rt, R.g); N.aiTakeovers++; }
      N.picks.delete(j.slot); broadcastTaken();   // 選んだ武将は空ける
    });
    // 味方の席の友達が当てた・討った時は、主の戦の「本人が手を下した」に数える（段の関所 meHitT・ownHitT と k780 の放置の見張り）。
    //   前は数えず、友達だけが戦って主が立っていると刻の道が開かず段が止まった。主の討ち取りの数・手柄は変えない
    const friendHand = (slot) => {
      if (teamOf(slot) !== teamOf(0) || !rt.flags) return;
      rt.flags.meHitT = rt.t; rt.ownHitT = Math.max(rt.ownHitT ?? -1, rt.t);
      if (rt._k780) rt._k780.act = Math.max(rt._k780.act, 3);
    };
    S.on('msg', (m) => {
      const slot = slotOf(m.from);
      if (m.t === 'me' && slot > 0) {
        if (!chk.me(m, rt.world)) return;
        N.mes++;
        const R = remoteFor(slot, N.picks.get(slot) || m.name || ('P' + (slot + 1)), m);
        R.me = m; R.kills = m.k || 0;
        N.last.me = m;
        place(rt, R.g, m);
      } else if (m.t === 'sig') { gotSig(m, false); }
      else if (m.t === 'gh' && slot > 0) { friendHand(slot); }
      else if (m.t === 'gk' && slot > 0 && K1219GK && typeof m.key === 'string' && m.key.length <= chk.KEY_MAX && chk.pos(m, rt.world)) {   // 12/19：客の本人が討った兵を、主の世界でも同じ隊の一番近い者で倒す（客の数と主の数を揃える）
        if (chk.hand(m)) friendHand(slot);   // 主の世界に同じ隊が無くても（客の周りだけの兵）、手は下している
        const seen = {}; let g = null; for (const q of rt.army.groups) { if (keyOf(q, seen) === m.key) { g = q; break; } }
        const R = N.remotes.get(slot), by = R?.g.units.find((u) => u.alive) || null;
        if (g && g.count > 0) { let best = null, bd = 1e9; const one = g.isPlayerSquad && Number.isInteger(m.id) ? g.units.filter((u) => u.id === m.id) : g.units; for (const u of one) { if (!u.alive || u.dying || u.isPlayer || u.mustLive) continue; const d = Math.hypot(u.pos.x - m.x, u.pos.z - m.z); if (d < bd) { bd = d; best = u; } }
          if (best && bd < 25) { const A = rt.army; A._k708R = (A._k708R || 0) + 1; try { A.kill(best, by); } catch (e) { /* 倒れ */ } finally { A._k708R--; } N.gk = (N.gk || 0) + 1; } }
      }
      else if (m.t === 'phit' && pvp && slot > 0 && chk.isSlot(m.d) && Number.isFinite(m.dmg)) { m.a = slot; m.k = chk.kind(m.k); decideHit(m); }   // 差出人の席はつながりから（偽れない）
      else if (m.t === 'pick' && slot > 0) {
        const ok = candidates(rt, teamOf(slot)).includes(m.name) && !N.picks.has(slot) && ![...N.picks.values()].includes(m.name);
        if (ok) { N.picks.set(slot, m.name); const R = N.remotes.get(slot); if (R) remoteFor(slot, m.name); }
        S.send({ t: 'pickres', ok, name: m.name }, m.from);
        broadcastTaken();
      }
    });
    const sent = new Map();
    let tick = 0;
    every(SNAP_MS, () => {
      if (rt.ended || !rt.player?.u) return;
      tick++;
      const seen = {}, groups = [];
      const P = rt.player.u.pos;
      const rpos = [...N.remotes.values()].map((R) => R.g.units.find((u) => u.alive)?.pos).filter(Boolean);
      for (const g of rt.army.groups) {
        const key = keyOf(g, seen);
        if (g.netRemote || g.isPlayerSquad || g.name === 'player' || g.civ) continue;
        const c = g.center(), n = g.count;
        const near = Math.hypot(c.x - P.x, c.z - P.z) < NEAR_M || rpos.some((R) => Math.hypot(c.x - R.x, c.z - R.z) < NEAR_M);
        if (!near && !N.full && tick % FAR_EVERY) continue;
        const row = [key, r1(c.x), r1(c.z), r1(g.facing || 0), g.formation, g.order, n, Math.round(g.morale || 0), g.routed ? 1 : 0];
        const old = sent.get(key);
        if (old && !N.full && Math.hypot(old.x - row[1], old.z - row[2]) < 0.4 && old.n === n && old.o === row[5] && old.mor === row[7] && old.r === row[8] && tick - old.tick < KEEP_S * 10) continue;
        sent.set(key, { x: row[1], z: row[2], n, o: row[5], mor: row[7], r: row[8], tick });
        groups.push(row);
      }
      const ob = rowsIfChanged(rt, N, N.full);
      N.full = false;
      // 全員の武将（席・名前・位置）。客は自分以外を分身として立てる
      const pls = [{ slot: 0, name: rt.G?.name || '主人公', ...meOf(rt) }];
      for (const R of N.remotes.values()) { const u = R.g.units.find((x) => x.alive); if (u) pls.push({ slot: R.slot, name: R.name, x: r1(u.pos.x), z: r1(u.pos.z), yaw: r1(u.heading || 0), sq: R.me?.sq || [] }); }
      const F = rt.netForceOut, fc = F ? [Math.round(F.a), Math.round(F.b), Math.round(F.a0 || F.a), Math.round(F.b0 || F.b), F.provisional ? 1 : 0] : null;   // K836：両軍の残りを客へ（客の数のずれを無くす）
      const hs = N.siege && [...N.remotes.keys()].some((sl) => teamOf(sl) === 1) ? hostSquad(rt, {}) : undefined;
      S.send({ t: 'snap', k: ++N.snapK, tt: r1(rt.t), step: rt.flags?.step ?? null, g: groups, pls, fc, hs, ob });
    });
    every(PIN_MS, () => {
      if (rt.ended) return;
      const list = [];
      for (const m of rt.markers || []) {
        let p = null, label = '';
        try { p = typeof m.pos === 'function' ? m.pos() : m.pos; label = typeof m.label === 'function' ? m.label() : m.label; } catch (e) { p = null; }
        if (!p || typeof label !== 'string' || !label) continue;
        list.push([m.id, r1(p.x), r1(p.z), label, m.red ? 1 : 0]);
        if (list.length >= 8) break;
      }
      S.send({ t: 'pins', list });
    });
    // 終わり：全体と一人ずつの結果を、全員の画面へ
    every(500, () => {
      if (N.ended || !rt.over) return;
      N.ended = true;
      const win = rt.tracker?.main === true && !rt.result?.down;
      const players = resultPlayers();
      S.send({ t: 'end', win, players });
      N.result = { win, players };
      showResult({ win, players, meSlot: 0, onHome: endHome, homeLabel });
    });
  } else {
    // K836（12/27）：主が抜けた・初めからつながらない客は、任務も終わりの札も出ないまま戦に取り残される。一人の戦へ戻す。
    //   ?try=1 の端末だけ・?k836=0 で前。対戦（pvp）は相手が要るので前のまま。戻す時のために、止めた任務・印・終わりは控え、外した口は undo に覚える
    const k836 = !pvp && typeof globalThis.__k71off === 'function' && !globalThis.__k71off('k836');
    const held = new Map(), undo = [];
    // ---- 客：戦の筋書きの出力を止める。台詞・札・任務・印・終わりはホストから受けた物だけ ----
    // 12/19 kaito「ちゃんと同じ戦場にいるかな」：客の世界で、客の本人と組の外の手（兵どうしの斬り合い）で倒れた兵は、主の数より減ってしまい戻せなかった
    //   （桶狭間 主490・客460）。客では、本人と組の手で倒した兵だけを倒し（主へ 'gk' で伝える）、ほかは主の snap の人数で減らす。?k1219gk=0 で前のまま
    if (K1219GK && rt.army?.kill) {
      const k0 = rt.army.kill.bind(rt.army), kRaw = rt.army.kill;
      undo.push(() => { rt.army.kill = kRaw; });
      rt.army.kill = function (t, src) {
        if (N.trim || !t || !t.alive || t.gone || t.isPlayer || t.isStruct || t.civ || !t.group || t.group.netRemote || t.group.isPlayerSquad || t.group.civ) return k0(t, src);
        // 主の組の写し（netSquad）は西の客の本人の手でだけ倒れる（東の客には味方なので倒れない）。客の組の手で倒すと、主の世界では客の組が居ないのに主の組だけが一方的に減る
        const P = rt.player?.u, mine = !!src && (src === P || src.isPlayer), byMe = !!src && (t.group.netSquad ? N.myTeam === 1 && mine : mine || (rt.squad || []).includes(src) || src.group === P?.group);
        if (!byMe) { if (!(t.hp > 0)) t.hp = Math.max(1, (t.maxHp || 10) * 0.2); return; }
        const r = k0(t, src);
        if (!t.alive || t.dying) { const seen = {}; for (const q of rt.army.groups) { const key = keyOf(q, seen); if (q === t.group) { S.send({ t: 'gk', key: q.netKey || key, x: r1(t.pos.x), z: r1(t.pos.z), id: t.netId, h: mine ? 1 : 0 }); break; } } }
        return r;
      };
    }
    // 本人の当たりが敵に届いた事も主へ（討てない将を打っている間も、主の段の関所が「手を下した」と分かる）。一秒に一度まで
    if (rt.army?.damage) {
      const d0 = rt.army.damage.bind(rt.army), dRaw = rt.army.damage;
      undo.push(() => { rt.army.damage = dRaw; });
      let sentAt = -1e9;
      rt.army.damage = function (t, amount, src, opts) {
        const hp = t?.hp, r = d0(t, amount, src, opts);
        if (src && src === rt.player?.u && t && t.hp < hp && t.team !== src.team && !t.civ && !t.isStruct && !t.group?.netRemote) {
          const now = performance.now();
          if (now - sentAt > 1000) { sentAt = now; S.send({ t: 'gh' }); }
        }
        return r;
      };
    }
    for (const f of names) rt[f] = !k836 || f === 'say' || f === 'banner' || f === 'bark' ? function () { return undefined; } : function (...a) {
      // 同じ名・同じ番号は新しい物に（順は初めに呼んだ順）。印は立て直し・外しの順が要るので後ろへ回す
      const mk = f === 'marker' || f === 'unmark', key = (mk ? 'mk' : f) + ':' + (f === 'finish' ? '' : a[0]);
      if (mk) held.delete(key);
      held.set(key, [f, a]);
    };
    rt.markers.length = 0;
    const pinned = new Map();
    S.on('start', () => { N.started = true; });
    // 西の席（敵方）に入ったら、自分の武将と組を敵の側へ移し、敵の本陣の近くから始める（PvP 野戦・K317）
    // K837：味方の席（1〜7）は席ごとに横へ五間ずつずらして立つ（同じ所に重ならない）。組は自分の組をそのまま率いる
    const shiftSide = (why) => {
      const u = rt.player.u, h = u.heading || 0, k = (S.slot % 2 ? 1 : -1) * Math.ceil(S.slot / 2) * 9;
      for (const x of [u, ...(rt.squad || []).filter((y) => y && y.alive)]) { x.pos.x += Math.cos(h) * k; x.pos.z -= Math.sin(h) * k; x.pos.y = rt.world.heightAt(x.pos.x, x.pos.z); }
      N.log.push('slot ' + S.slot + ' shift ' + k + why);
    };
    every(300, () => {
      // 12/18 束14：進軍の序（march_prologue.js）の終わりに自分が配置の所へ戻され、主の分身と同じ所（0〜1m）に重なっていた。序が済んだらもう一度ずらす
      if (N.proShift && !rt._prologue && rt.player?.u) { N.proShift = false; shiftSide(' after prologue'); }
      if (N.myTeam != null || !chk.isSlot(S.slot) || !rt.player?.u) return;   // 席は 0〜7 だけ
      N.myTeam = teamOf(S.slot);
      if (!N.myTeam) { shiftSide(''); if (rt._prologue && !rt._prologue.done) N.proShift = true; return; }
      const u = rt.player.u;
      let best = null, bn = 0;
      for (const g of rt.army.groups) if (g.team === 1 && !g.civ && !g.netRemote && g.count > bn) { bn = g.count; best = g; }
      const c = best ? best.center() : { x: u.pos.x, z: u.pos.z - 40 };
      const mates = (rt.squad || []).filter((x) => x && x.alive);
      for (const x of [u, ...mates]) { x.team = 1; }
      for (const g of new Set(mates.map((x) => x.group).filter(Boolean))) g.team = 1;
      const dx = u.pos.x - c.x, dz = u.pos.z - c.z, d = Math.hypot(dx, dz) || 1;
      const nx = c.x + (dx / d) * 12, nz = c.z + (dz / d) * 12;
      for (const [i, x] of [u, ...mates].entries()) { x.pos.x = nx + (i % 3) * 1.5; x.pos.z = nz + Math.floor(i / 3) * 1.5; x.pos.y = rt.world.heightAt(x.pos.x, x.pos.z); }
      u.heading = Math.atan2(dx, dz);
      N.log.push('side west ' + Math.round(nx) + ',' + Math.round(nz));
      if (rt.objectives) { const keep = rt.objectives.filter((o) => o.id === 'p2'); rt.objectives.length = 0; rt.objectives.push(...keep); }   // 東の任務を下ろす
      origin.obj('p2', '旗本を率い、寄せ手の備を押し返せ', 'side');
      // 右上の目標（goals5.js の rt._g5）も西の目標に差し替える（東の段の目標を出さない）
      const kills = () => rt.stats?.kills || 0;
      const westMain = /[?&]siege=1\b/.test(q) ? '城の区画を守り、寄せ手の武将を討て' : '東の武将を討ち、本陣を守れ';
      rt._g5 = { goals: [
        { kind: 'main', text: westMain, noun: '東の武将', check: () => [...N.remotes.values()].some((R) => teamOf(R.slot) === 0 && R.down) },
        { kind: 'kill', text: '敵を八人討つ', noun: '敵', check: () => kills() >= 8, count: () => [Math.min(8, kills()), 8] },
      ], done: [], fail: [], late: [], pass: [], nowI: -1, nowT0: 0, own: new Set(), dead: new Set(), deep: false, t0: rt.t || 0, endT: null, bossU: null, tgAt: -1, tg: null };
      origin.obj('west', /[?&]siege=1\b/.test(q) ? '城の区画を守り、寄せ手の武将を討て' : '東の武将を討ち、本陣を守れ', 'main');
    });
    // K836：主の便りが 20 秒途切れた／戦が 90 秒進んでも一度も届かない → 一人の戦へ（任務・印・終わりを戻し、友の分身は味方の兵に継ぐ）
    const goSolo = (why) => {
      N.solo = why; N.log.push('solo ' + why + ' ' + Math.round(rt.t));
      for (const R of N.remotes.values()) handToAI(rt, R.g);
      for (const g of rt.army.groups) if (g._netNoRout !== undefined) g.noRout = g._netNoRout;
      for (const id of pinned.keys()) origin.unmark('net:' + id);
      if (p2pin.has) origin.unmark('net:p2');
      rt.netForce = null;
      const b = document.getElementById('intro-go'); if (b) b.style.opacity = '';
      N.dispose();
      window.__coop = null;
      for (const f of undo) f();
      for (const f of names) rt[f] = origin[f];
      // 客だけの任務（p2）は下ろし、主から受けた任務は残して、控えた物で続きを上書きする
      const i2 = (rt.objectives || []).findIndex((o) => o.id === 'p2'); if (i2 >= 0) rt.objectives.splice(i2, 1);
      for (const [f, a] of held.values()) { try { origin[f](...a); } catch (e) { N.log.push('solo ' + f + ' ' + e.message); } }
      held.clear();
    };
    if (k836) {
      let run = 0, miss = 0, lastT = rt.t, lastAt = Date.now();
      every(1000, () => {
        const now = Date.now(), gap = now - lastAt; lastAt = now;
        const moved = rt.t > lastT; lastT = rt.t;
        if (N.ended || rt.ended || N.solo) return;
        // 画面を伏せた・端末が眠った後は数え直す（客の側が止まっていた分を、主が抜けた事にしない）
        if (document.hidden || gap > 5000) { miss = 0; if (N.snapAt) N.snapAt = now; return; }
        if (N.snapAt) { miss = now - N.snapAt > 8000 ? miss + 1 : 0; if (miss >= 12) goSolo('lost'); }
        else if (moved && ++run >= 90) goSolo('never');
      });
    }
    // 始める前の武将選び（?general= があれば選んだ事にする。無ければ画面で選ぶ）
    const cands = candidates(rt, mySide);
    const sendPick = (n) => S.send({ t: 'pick', name: n });
    if (general) { N.myPick = general; timers.push(setTimeout(() => sendPick(general), 800)); }
    else N.picker = showPicker({ names: cands, taken: [], onPick: sendPick });
    S.on('msg', (m) => {
      if (m.t === 'ev') {
        if (!chk.ev(m)) return;   // 主が送る八つの名と、その引数の形だけ
        N.evs++;
        // 西の席（敵方）の客には、東の任務と行き先の印を流さない（自分の任務は下で出す）
        if (N.myTeam === 1 && ['obj', 'objDone', 'objFail', 'objProgress'].includes(m.f)) return;
        try { origin[m.f](...m.a); } catch (e) { N.log.push('ev ' + m.f + ' ' + e.message); }
      } else if (m.t === 'sig') { gotSig(m, true); }
      else if (m.t === 'pres' && pvp) { if (chk.pres(m)) applyHit(m); }
      else if (m.t === 'pmove' && pvp) { if (chk.isSlot(m.d)) moveToDeputy(m); }
      else if (m.t === 'siege') N.siege?.apply(m.p);
      else if (m.t === 'taken') { if (chk.names(m.list)) { N.taken = m.list; N.picker?.update(m.list); } }
      else if (m.t === 'pickres') { if (m.ok) { N.myPick = chk.name(m.name); N.picker?.close(); N.picker = null; } else N.picker?.update(N.taken); }
      else if (m.t === 'end') {
        if (N.ended || !chk.end(m)) return;
        const win = N.myTeam === 1 ? !m.win : m.win;   // 西の席は勝ち負けが裏返る
        if (m.why) origin.banner(m.why, '');
        N.ended = true; N.result = { win, players: m.players };
        showResult({ win, players: m.players, meSlot: S.slot, onHome: endHome, homeLabel });
      }
      else if (m.t === 'pins') {
        N.pinsGot++;
        const ids = new Set();
        if (!Array.isArray(m.list)) return;
        for (let i = 0; i < m.list.length && i < 16; i++) {
          if (!chk.pin(m.list[i], rt.world)) continue;
          const [id, x, z, label, red] = m.list[i];
          ids.add(id);
          let rec = pinned.get(id);
          if (!rec) {
            rec = { x, z };
            pinned.set(id, rec);
            origin.marker('net:' + id, () => ({ x: rec.x, z: rec.z, y: rt.world.heightAt(rec.x, rec.z) }), label, red ? { red: true } : {});
          } else { rec.x = x; rec.z = z; }
        }
        for (const id of [...pinned.keys()]) if (!ids.has(id)) { origin.unmark('net:' + id); pinned.delete(id); }
      } else if (m.t === 'snap') {
        if (!chk.snap(m, rt.world)) return;
        N.snaps++; N.snapAt = Date.now();
        if (!N.firstK) N.firstK = m.k;
        N.gotK++; N.maxK = Math.max(N.maxK, m.k);
        if (m.k <= (N.snapK || 0)) return;
        N.snapK = m.k; N.last.snap = m;
        N.hostStep = m.step;
        if (N.myTeam != null && m.hs) syncHostSquad(rt, N, m.hs);
        if (m.ob) N.hostRows = m.ob;
        if (N.myTeam !== 1) syncRows(rt, N.hostRows);
        for (const p of m.pls) {
          if (!p || !chk.isSlot(p.slot) || p.slot === S.slot || !chk.man(p, rt.world)) continue;
          const R = remoteFor(p.slot, p.name || ('P' + (p.slot + 1)), p);
          place(rt, R.g, p);
        }
        if (m.fc) { const [a, b, a0, b0, pv] = m.fc, sw = N.myTeam === 1; rt.netForce = { a: sw ? b : a, b: sw ? a : b, a0: sw ? b0 : a0, b0: sw ? a0 : b0, provisional: !!pv, casualtiesCounted: true }; }
        const seen = {}, byKey = new Map();
        for (const g of rt.army.groups) { const key = keyOf(g, seen); if (!g.netRemote && !g.isPlayerSquad && g.name !== 'player') byKey.set(key, g); }
        for (const row of m.g) {
          if (!chk.row(row, rt.world)) continue;
          const [key, cx, cz, , , , n, mor, routed] = row;
          const g = byKey.get(key); if (!g) continue;
          N.applied++;
          // 崩れは主の便りだけで決める：客の世界の斬り合い・筋書きで客だけ背を向けて 0 人にならないよう、崩れていない隊は崩さない（noRout）
          if (g._netNoRout === undefined) g._netNoRout = !!g.noRout;
          g.noRout = routed ? g._netNoRout : true;
          if (mor != null) g.morale = mor;
          if (routed) g.routed = true; else if (g.routed) g.routed = false;
          const c = g.center();
          const dx = cx - c.x, dz = cz - c.z, d = Math.hypot(dx, dz);
          if (d > 1.5) {
            const k = d > 40 ? 1 : d > 10 ? 0.6 : 0.5;
            // 12/19：10m より大きな直しは warp_guard に戻させない（城攻めの塀の内外で、戻された兵が歩けずに 70m 離れたままだった）
            for (const u of g.units) if (u.alive) { u.pos.x += dx * k; u.pos.z += dz * k; u.pos.y = rt.world.heightAt(u.pos.x, u.pos.z); if (K1219GK && d > 10) u._netWarp = true; }
            g.anchor = { x: cx, z: cz };
          }
          let extra = g.count - n;
          if (extra > 0) {
            const P = rt.player.u.pos;
            const alive = g.units.filter((u) => u.alive && !u.dying && !u.isPlayer);
            alive.sort((a, b) => Math.hypot(b.pos.x - P.x, b.pos.z - P.z) - Math.hypot(a.pos.x - P.x, a.pos.z - P.z));
            N.trim = true; const A = rt.army; A._k708R = (A._k708R || 0) + 1;
            try { for (const u of alive) { if (extra-- <= 0) break; A.kill?.(u, null); } } finally { N.trim = false; A._k708R--; }
          }
          // 12/19：客の世界で組み立ての違い（足し引きの乱れ・遊び時間の足し）から主より少なく立った隊は、主の数まで足す（見える所には湧かない queueSpawn の列）
          else if (K1219GK && extra < 0 && !g._k1219fill && rt.army.queueSpawn && !g.routed) {
            const tally = {}; for (const u of g.units) if (u.alive && !u.dying && u.type !== 'busho' && !u.name) tally[u.type] = (tally[u.type] || 0) + 1;
            const ty = Object.keys(tally).sort((p, q) => tally[q] - tally[p])[0] || 'ashigaru';
            g._k1219fill = true; N.fill = (N.fill || 0) - extra;
            try { rt.army.queueSpawn(g, [{ type: ty, n: Math.min(40, -extra) }], () => { g._k1219fill = false; }); } catch (e) { g._k1219fill = false; }
          }
        }
      }
    });
    rt.after?.(1, () => origin.obj('p2', N.myTeam === 1 ? '旗本を率い、寄せ手の備を押し返せ' : '旗本を率い、先手の備を支えよ', 'side'));
    const p2pin = { x: 0, z: 0, has: false };
    every(1000, () => {
      if (rt.ended || !rt.player?.u) return;
      // 主の便りが十秒途切れたら（主が抜けた）隊の noRout を元へ戻し、また届いたら崩れていない隊を止め直す。routed は変えない
      const lost = !!N.snapAt && Date.now() - N.snapAt > 10000;
      if (lost !== !!N.snapLost) { N.snapLost = lost; for (const g of rt.army.groups) if (g._netNoRout !== undefined) g.noRout = lost || g.routed ? g._netNoRout : true; }
      const P = rt.player.u.pos;
      let best = null, bd = 1e9;
      for (const g of rt.army.groups) {
        if (g.team !== 1 - (N.myTeam || 0) || g.count < 5 || g.civ) continue;
        const c = g.center(), d = Math.hypot(c.x - P.x, c.z - P.z);
        if (d < bd) { bd = d; best = { x: c.x, z: c.z }; }
      }
      if (!best) { if (p2pin.has) { origin.unmark('net:p2'); p2pin.has = false; } return; }
      p2pin.x = best.x; p2pin.z = best.z;
      if (!p2pin.has) { p2pin.has = true; origin.marker('net:p2', () => ({ x: p2pin.x, z: p2pin.z, y: rt.world.heightAt(p2pin.x, p2pin.z) }), '先手の備', { red: true }); }
    });
  }
  // 自分の武将と隊の頭の位置・討ち取りの数を 10Hz で相手へ（客→ホスト。ホストは snap の pls で全員へ返す）
  every(ME_MS, () => {
    if (rt.ended || !rt.player?.u || host) return;
    S.send({ t: 'me', name: N.myPick || general || rt.G?.name || 'P2', k: killsNow(), ...meOf(rt) });
  });
  N.dispose = () => {
    if (rt.mapPeers) rt.mapPeers = null;   // 12/18：抜けたら地図の相手の印も消す
    N.glideOff = true; N.disposed = true;
    for (const t of timers) clearInterval(t);
    document.removeEventListener('keydown', onKey);
    N.ring?.dispose();
    standUp();
    N.picker?.close(); N.lobbyStart?.off?.();
    for (const s2 of sigs.splice(0)) { rt.scene.remove(s2.grp); s2.mat.dispose(); }
    N.siege?.dispose?.();
    ringEnd('dispose');
    S.close(); delete rt.net;
  };
  return N;
}
