// 伊達家編 九戦目「松川の戦い」（慶長五年〔1600〕十月六日）。軽い型（light_battle.js）。紙は docs/house_date.md ①②④・docs/fujin/e09_matsukawa.md
//   出所：『貞山公治家記録』（B）・福島市の解説（C）。関ヶ原の北の戦い。東軍の政宗が北目城から出て、上杉景勝の本庄繁長と松川で戦った。数は諸説（推）
//   仕組み「馬印の勢い」の負ける日：馬印を前へ押し出すほど後ろの備が離れ、孤立しやすい（勢いの上限は五割・風は向かい風のまま）。受けて退く備を残して持ちこたえるのが勝ち筋
//   相手の色は蘆名の具足・紋を使い回す（上杉の紋は未）
import { lightBattle, uS, uA, uB, uG, busho } from './light_battle.js';
import { umaTick as umaT } from './date_uma.js';
import { withCastle } from './light_castle.js';
import { palisade, kabukimon, village, nobori } from './props.js';
import { wideOf, wideCfg } from './field_wide.js';
import { deepDef } from './house_deep_rt.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { matsukawaMap } from './k718_date_map.js';   // K718 見せ場「もう好きなようには国境を動かせない」（締めの段で地図）   // 12/14 四家の編を濃く（本陣・名のある備の脇の掛け合い）
import { waboku } from './k1225_waboku.js';

// 12/08 K834 クラウドた：共通の倍（field_wide.js）。段・味方・敵は wideCfg、川・丘・道・林・城・城下の飾りはここで通す。?k824=0 で前
const WK = wideOf('e09_matsukawa');
const WP = (L) => L.map(([x, z]) => [x * WK, z * WK]);

const DATE = { flag: 'date', armor: 0x1c1a18 };
const UESUGI = { flag: 'ashina', armor: 0x24323a };
const SPAWN = { x: 140, z: 0 };
const RIVER = [[-40, -220], [-48, -100], [-40, 0], [-52, 110], [-44, 220]];   // 松川
const WIND = [1, 0.1];     // 向かい風（勢いは乗らない）
const FRONT = { x: 75, z: 4 };
const KAWA = { x: -20, z: 0 };
const FAR = { x: -110, z: 0 };
const NIDA = { x: 44, z: 30 };
const HATA = { x: SPAWN.x + 6, z: SPAWN.z - 10 };   // 政宗の旗本の前（上杉の武者が斬り込む所・K652⑥）          // 後ろの荷駄の列（須田長義が突く所・K652②）
const umaTick = (rt, dt) => umaT(rt, dt, { wIn: WIND, wOut: WIND, cap0: 0.5 });
// K718（12/24 kaito2 毎時）：紙の流れ④「敵が退いて誘う」が片倉の台詞だけで、岸の上杉勢も北の田の「誘いに出た上杉の兵」（布陣の表・本物二十数人）も退かずに斬り合い続けていた。
//   岸の段で本人の三十m 内に上杉が三人より多く居て十秒、段に入って三十五秒たったら、岸の上杉勢と誘いに出た兵は背を向けて松川を西へ渡り、福島城の外の陣の方へ退く
//   （片倉の「誘いじゃ」はその時。段はここで済み、次の「松川を渡り…」へ）。歩いて退かせる形は布陣の表の部品が「かかれ」へ戻すので、崩れの退き（どの部品も触らない）を使う。?e09hiki=0 で前
const E09HIKI = !(typeof location !== 'undefined' && /[?&]e09hiki=0/.test(location.search));
const KISHI_OBJ = '馬印を押し出して、松川の岸の上杉勢を押し返す';
const HIKI_SAY = ['片倉景綱', '敵が退く……誘いじゃ。深追いすれば列が伸びますぞ', 3.4];
function hikiTick(rt, dt) {
  const F = rt.flags, D = F.dp, C = D && D.on ? D.cur : null;
  if (!E09HIKI || F._e09hiki || !C || C.s?._o?.obj !== KISHI_OBJ) return;
  if ((F._e09ht = (F._e09ht || 0) - dt) > 0) return;
  F._e09ht = 0.5;
  const me = rt.player?.u, P = me?.pos, on = (g) => g && g.count && !g.routed;
  const all = [...(C.groups || []).filter(on), ...rt.army.groups.filter((g) => on(g) && me && g.team !== me.team && /^誘いに出た/.test(g.name || ''))];
  if (!all.length) return;
  // 本人の三十m 内に上杉が三人より多く居る間だけ数える（退くのが見える所で退かせる。岸の段の兵は東へ出て味方と当たるので、岸そのものには残っていない）
  let nn = 0; if (P) for (const g of all) for (const u of g.units) if (u.alive && Math.abs(u.pos.x - P.x) < 30 && Math.hypot(u.pos.x - P.x, u.pos.z - P.z) < 30) nn++;
  if (nn >= 3) F._e09near = (F._e09near || 0) + 0.5;
  if (!((F._e09near || 0) >= 10 && rt.t - C.t0 >= 35)) return;
  F._e09hiki = true;
  if (C.later) C.later.length = 0;
  for (const g of all) {
    g.focus = null; g.fixed = false; g.stay = false; g.assault = null; g.fire = false; g.noRout = false;
    g.routed = true; g.order = 'flee'; g.noRally = true; g.fleeSet = true; g.fleeDir = { x: -1, z: 0 }; g.dest = null; g.path = null;
    for (const u of g.units) if (u.alive && !u.isPlayer) { if (!u.fleeing) u.routIn = Math.random() * 0.8; if (u.name) u.fleeing = true; u.target = null; u.atk = null; u.swing = null; u.bind = null; u.moveTo = null; u.moraleFleeDir = null; }
  }
  rt.say(HIKI_SAY[0], HIKI_SAY[1], HIKI_SAY[2]);
}
// 12/25 クラウドし（K718 紙 date15_spec ⑭松川「⑤河川・田で隊列が伸びる」）：誘いに乗って松川を渡る段（福島城の外）でも、味方の四組は馬印に付いてひと塊で川を越え、
//   「深追いすれば列が伸びますぞ」の台詞だけで列は伸びなかった→兵は足さず、今の組のうち伊達成実の手を松川の浅瀬の中（流れの真ん中）で、鉄砲衆を川の手前の田で止める
//   （馬印に付く備から外す・持ち場に残り近くの敵とだけ戦う。着くか八十秒で止める）。止まった時に組頭の台詞。陣の柵の段が済むか、本人が三十六m 内へ戻ったら列を解いて馬印に付く。?e09retsu=0 で前
const E09RETSU = !(typeof location !== 'undefined' && /[?&]e09retsu=0\b/.test(location.search));
const RETSU = [{ name: '伊達成実の手', x: -45, z: 7, say: ['成実の組頭', '川の中で足を取られた！　流れが速い、進めぬ！'] },
  { name: '鉄砲衆', x: -22, z: 16, say: ['鉄砲の組頭', '田に足が沈む！　鉄砲が遅れる、前と離れたぞ！'] }];
function retsuTick(rt, dt) {
  const F = rt.flags; if (!E09RETSU || F.ending || rt.over) return;
  if ((F._e09rw = (F._e09rw || 0) - dt) > 0) return; F._e09rw = 0.5;
  const st = F.step || 0, P = rt.player?.u?.pos;
  for (const R of RETSU) {
    const g = (F.allies || []).find((a) => a && a.name === R.name); if (!g || !g.count || g._e09go) continue;
    const c = g.center?.(); if (!c) continue;
    const tx = R.x * WK, tz = R.z * WK;
    if (st < 2) continue;   // 福島城の外の段（松川を渡る）から
    if (st >= 4 || (g._e09stop && P && rt.t - g._e09stop > 20 && Math.hypot(c.x - P.x, c.z - P.z) < 36)) {   // 陣の柵の段が済んだか、本人が戻ったら列を解く
      g._e09go = true; g.fixed = false; g.keepMoveOrder = false; g.stay = false; g.lbStay = false; g.order = 'hold'; g.anchor = { x: c.x, z: c.z }; g.dest = null; continue;
    }
    if (!g._e09stop) {
      if (Math.hypot(c.x - tx, c.z - tz) > 6 && rt.t - (g._e09t0 || (g._e09t0 = rt.t)) < 80) { g.fixed = true; g.keepMoveOrder = true; g.order = 'move'; g.dest = { x: tx, z: tz }; continue; }
      g._e09stop = rt.t; g.fixed = true; g.keepMoveOrder = false; g.order = 'hold'; g.stay = true; g.lbStay = true; g.anchor = { x: c.x, z: c.z }; g.dest = null;
      rt.say(R.say[0], R.say[1], 3.4);
    }
  }
}
// 12/25 21 UTC クラウドし（K718 紙 date15_spec ⑭松川「⑥須田勢が側面へ ⑦伊達軍が混乱」）：「荷駄の列」の段は須田長義の手が来るだけで、
//   守る筈の荷駄は誰も居ない野だった→支度の時から NIDA に伊達の荷駄（組頭一・足軽八＝本物の兵・戦わない・討たれない・消さない・keepReal）と
//   俵を積んだ荷車三台（郡山 e04 と同じ型・三台を一つの形に組み描く回数は一つ）を道の脇に止めておく。段に入って須田の手が荷駄の四十五m 内へ来たら（か段の六十秒）、
//   荷駄の者は須田の手と逆の向きへ散り散りに逃げ（一人ずつ別の向き・走るだけ・消さない）、荷車の一台は横倒し・一台は轅を落として傾く。
//   段が済んだら荷駄の者は荷車の脇へ戻る。手本：須田長義が伊達勢の後ろへ回り荷駄を突き、伊達は荷を失って退いた（『貞山公治家記録』B・『上杉家御年譜』B）。?e09nida=0 で前
const E09NIDA = !(typeof location !== 'undefined' && /[?&]e09nida=0\b/.test(location.search));
const NIDA_OBJ = '後ろの荷駄を突く須田長義の手を、荷駄の列で受け止める';
// 荷車三台を一つの形（頂点の色で木と俵）に組み、描く回数は一つ。倒れた形も支度で組んでおき、散る時に差し替える（毎コマ new しない）
function nidaCarts(W, at, h0, tipped) {
  const parts = [], m4 = new THREE.Matrix4(), body = new THREE.Matrix4(), place = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const WOOD = new THREE.Color(0x5a4430), STRAW = new THREE.Color(0xc2aa72);
  const add = (geo, col, x, y, z) => { const g = geo.clone(); g.applyMatrix4(m4.makeTranslation(x, y, z)); g.applyMatrix4(body); g.applyMatrix4(place); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); parts.push(g); };
  const bedG = new THREE.BoxGeometry(1.4, 0.14, 2.4), wg = new THREE.CylinderGeometry(0.58, 0.58, 0.12, 12).rotateZ(Math.PI / 2), sg = new THREE.BoxGeometry(0.09, 0.09, 2.0), bg = new THREE.CylinderGeometry(0.28, 0.28, 0.76, 10).rotateZ(Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const x = at.x - 2 + i * 4.2, z = at.z + 3.2 + (i % 2) * 0.8, y = (W.heightAt(x, z) || 0) - h0;
    place.compose(v.set(x - at.x, y, z - at.z), q.setFromEuler(e.set(0, -Math.PI / 2 + (i - 1) * 0.12, 0)), one);
    // 一台は横倒し（轅を横へ・持ち上げて地に沈めない）・一台は轅を落として前へ傾く
    if (tipped && i === 1) body.compose(v.set(0, 0.75 * Math.sin(1.35), 0), q.setFromEuler(e.set(0, 0, 1.35)), one);
    else if (tipped && i === 2) body.compose(v.set(0, 0, 0), q.setFromEuler(e.set(0.32, 0, 0)), one);
    else body.identity();
    add(bedG, WOOD, 0, 0.74, 0);
    for (const sx of [-0.8, 0.8]) add(wg, WOOD, sx, 0.58, 0.1);
    for (const sx of [-0.45, 0.45]) add(sg, WOOD, sx, 0.7, 2.1);
    for (const [bx, by, bz] of [[-0.3, 1.1, -0.6], [0.3, 1.1, -0.6], [-0.3, 1.1, 0.25], [0.3, 1.1, 0.25], [0, 1.54, -0.2]]) add(bg, STRAW, bx, by, bz);
  }
  const out = mergeGeometries(parts); for (const g of parts) g.dispose(); return out;
}
function nidaSetup(rt) {
  const A = rt.army, W = rt.world; if (!E09NIDA || !A || !W) return;
  const at = { x: (NIDA.x + 4) * WK, z: (NIDA.z - 4) * WK }, team = rt.player?.u?.team ?? 0;
  const g = A.addGroup({ team, faction: 'date', name: '伊達の荷駄', order: 'hold', formation: 'column', colW: 2, anchor: { ...at }, facing: -Math.PI / 2, morale: 100, noRout: true, noAI: true, aggro: 0, seekRange: 0 });
  g.noEngage = true; g.civ = true; g.noFrontline = true; g.peaceful = true;
  const us = A.spawn(g, Array.from({ length: 9 }, (_, i) => ({ type: i ? 'ashigaru' : 'samurai', n: 1, o: { x: at.x - 4 + (i % 5) * 2.4, z: at.z - 1.5 + Math.floor(i / 5) * 2.2 + (i % 2) * 0.6, heading: -Math.PI / 2, flag: 'date' } }))) || [];   // 一人ずつ荷車の脇に散らして置く（一点に重ねない）
  for (const u of us) { u.noTarget = true; u.keepReal = true; u.invuln = true; }
  if (!us.length) return;
  g.speed = 3.4; rt._e09nidaG = g;
  const h0 = W.heightAt(at.x, at.z) || 0;
  const mesh = new THREE.Mesh(nidaCarts(W, at, h0, false), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
  mesh.name = 'e09nidaCart'; mesh.position.set(at.x, h0, at.z); mesh.castShadow = true; mesh.userData.tip = nidaCarts(W, at, h0, true);
  rt.scene.add(mesh); rt._e09nidaC = mesh;
}
function nidaTick(rt, dt) {
  const F = rt.flags, g = rt._e09nidaG; if (!g) return;
  const M = rt._e09nidaC;
  // 散った一秒後に荷車を倒れた形へ差し替える（一台は横倒し・一台は轅を落として前へ傾く）
  if (F._e09nidaP && !F._e09nidaR && M && rt.t - F._e09nidaP > 1) { F._e09nidaR = true; const g0 = M.geometry; M.geometry = M.userData.tip; g0.dispose(); }
  if ((F._e09nidaN = (F._e09nidaN || 0) - dt) > 0) return; F._e09nidaN = 0.25;
  const D = F.dp, cur = D && D.on ? D.cur : null, onStep = !!cur && (e09_matsukawa.lightSteps || [])[D.i]?.obj === NIDA_OBJ;   // 受けの段（hold）は _o を持たないので段の表の番号で見る
  const us = g.units.filter((u) => u.alive); if (!us.length) return;
  const c0 = { x: (NIDA.x + 4) * WK, z: (NIDA.z - 4) * WK };
  if (!F._e09nidaP) {
    if (!onStep) return;
    let near = null;
    for (const e of rt.army.groups) { if (!e || e.team === g.team || !e.count || !/^須田長義/.test(e.name || '')) continue; const c = e.center?.(); if (c && Math.hypot(c.x - c0.x, c.z - c0.z) < 45) near = c; }
    if (!near && rt.t - (cur.t0 ?? rt.t) < 60) return;
    F._e09nidaP = rt.t;
    // 散る：須田の手と逆の向きを真ん中に、一人ずつ別の向きへ十八〜三十m 走る（逃げの順は使わず、行き先を一人ずつ与えるだけ・消さない）
    const a0 = near ? Math.atan2(c0.z - near.z, c0.x - near.x) : 0;
    us.forEach((u, i) => { const a = a0 - 1.0 + (i / Math.max(1, us.length - 1)) * 2.0, r = (18 + (i * 7) % 13) * WK; u._e09to = { x: c0.x + Math.cos(a) * r, z: c0.z + Math.sin(a) * r }; });
    g.formation = 'loose';
    rt.say('荷駄の組頭', '荷を捨てて逃げよ！　須田の手じゃ！', 3.2);
    rt.after(3.6, () => rt.say('伊達政宗', '列が割れた……誰ぞ荷駄を立て直せ！', 3.2), true);
  }
  const back = !onStep && rt.t - F._e09nidaP > 4;
  if (back && !F._e09nidaB) { F._e09nidaB = true; us.forEach((u, i) => { u._e09to = { x: c0.x - 4 + (i % 5) * 2.4, z: c0.z - 1.5 + Math.floor(i / 5) * 2.2 }; }); }   // 段が済んだら荷車の脇へ戻る
  for (const u of us) {
    const t = u._e09to; if (!t) continue;
    const dx = t.x - u.pos.x, dz = t.z - u.pos.z, d = Math.hypot(dx, dz);
    if (d < 1.5) { u.moveTo = null; u._catchRun = 0; u._e09to = null; continue; }
    u.moveTo = { x: t.x, z: t.z }; u._catchRun = 6;
  }
  g.order = 'hold'; g.anchor = { x: us.reduce((a, u) => a + (u._e09to?.x ?? u.pos.x), 0) / us.length, z: us.reduce((a, u) => a + (u._e09to?.z ?? u.pos.z), 0) / us.length }; g.dest = null;
}
const SHIRO = { x: -178, z: -8 };       // K718/K655 11/27 クラウドし：川の向こうは霧の野だけで福島城が無かった→FAR（外の陣）の西に福島城（遠景・段は城の外だけ）
function rect(x0, x1, z0, z1) { return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
// 福島城（福島市杉妻町・今の県庁の所・阿武隈川の岸の平城。慶長五年は上杉方・城代本庄繁長）。手本：福島市の解説（C）・同じ頃の上杉方の平城の型
//   （本丸は土塀・二の丸は柵と土塁・空堀。石垣と天守は出さない）。曲輪の広さは推。+x が松川と伊達の寄せる側。段の行き先は城の外（FAR より東）
const FUKUSHIMA_PLAN = {
  mon: 'uesugi', name: '福島城', type: 'hirajiro', year: 1600, lifeDense: 0.8, lifeNoFlags: true,
  gateSlope: 4,
  kuruwa: [
    { id: 'ni', name: '二の丸', level: -2, wall: 'saku', hp: 650, kind: 'ni', capacity: 90, fallbackTo: 'hon', defenseValue: .65,
      poly: rect(-30, 34, -32, 32), gapAt: [[34, 0]], gapW: 7 },
    { id: 'hon', name: '本丸', level: 0, wall: 'dobei', hp: 950, kind: 'hon', capacity: 100, fallbackTo: null, defenseValue: 1,
      poly: rect(-18, 12, -16, 16), gapAt: [[12, 0]], gapW: 6 },
  ],
  koguchi: [{ id: 'ote', name: '大手門', from: 'out', to: 'ni', kind: 'hira', gate: 'kabuki', at: [34, 0], rot: Math.PI / 2, w: 5, role: 'ote', maxFlow: 7, fireResistance: .35 }],
  paths: [{ id: 'ote', kind: 'ote', pts: [[48, 0], [34, 0], [12, 0], [-2, 0]] }],
  hori: [{ kind: 'karabori', pts: [[40, -30], [40, -6]], w: 4, deep: 3 }, { kind: 'karabori', pts: [[40, 6], [40, 30]], w: 4, deep: 3 }],
  yagura: [{ id: 'ote', kind: 'monomi', at: [30, 28], rot: 0 }, { id: 'ote2', kind: 'monomi', at: [30, -28], rot: 0 }, { id: 'hon', kind: 'monomi', at: [8, 12], rot: 0 }],
  lordSeat: { profile: 'takato', kind: 'goten', at: [-8, -4], w: 11, d: 6, rot: 0, door: 1, name: '本丸の館', where: '本丸の館の奥' },
};
// K718 12/24 クラウドし（流れ②「上杉方の小砦を攻める」）：松川の手前の段は野だけで、上杉の先手は何も無い所から出て来た→奥州街道の上に
//   上杉方の小砦（柵の囲み・東西の木戸）を置き、先手はその中から打って出る（出る所 FRONT.x − 42 を囲む）。受け止めて段が済むと成実「小砦を取った」。
//   柵は当たり無し（段の道と街道を塞がない）。幟は地に刺さない決まり（orphan_flags）なので置かない。
//   手本：同じ頃の陣城・番所の型（柵と冠木門）・『貞山公治家記録』の松川の前の上杉方の備え（推）。?e09toride=0 で前
const E09TORIDE = !(typeof location !== 'undefined' && /[?&]e09toride=0/.test(location.search));
const TORIDE = { x: FRONT.x - 44, z: FRONT.z - 2 };
function toride(rt) {
  const W = rt.world, k = WK, X = TORIDE.x, Z = TORIDE.z, h = 9;
  const segs = [[X - h, Z - h, X + h, Z - h], [X - h, Z + h, X + h, Z + h], [X + h, Z - h, X + h, Z - 2.6], [X + h, Z + 2.6, X + h, Z + h], [X - h, Z - h, X - h, Z - 2.6], [X - h, Z + 2.6, X - h, Z + h]];
  for (const sg of segs) rt.scene.add(palisade(W, sg.map((v) => v * k), { solid: false, h: 2.2 }));
  rt.scene.add(kabukimon(W, (X + h) * k, Z * k, 4.6, Math.PI / 2, { doors: false }));
  rt.flags.e09tori = true;
}
// K718 12/24 クラウドし（見せ場「摺上原では勝って広げた領土。ここでは同じ奥州で、もう好きなようには国境を動かせない」）：締めの段
//   （北目城への道）が台詞だけで、国境が動かない事が絵に無かった→その段の初めに須賀川と同じ地図の箱で、摺上原の後の広い領（薄い縁）・
//   今の伊達の領・上杉の旧領を並べ、北目から福島へ伸びた青い矢が境で止まり押し戻される（k718_date_map.js matsukawaMap・?k718map=0 で前）
let LASTN = 0;
function mapTick(rt) {
  const F = rt.flags;
  if (F._e09map) return;
  if (!LASTN) LASTN = (e09_matsukawa.lightSteps || []).filter((s) => s.kind !== 'rest').length;
  if (!LASTN || (F.step ?? 0) !== LASTN - 1) return;
  F._e09map = true;
  rt.after(2.5, () => matsukawaMap(rt, 16), true);
}
function torideTick(rt) {
  const F = rt.flags;
  if (!E09TORIDE || F.e09toriT || !F.e09tori || (F.step ?? 0) < 2) return;
  F.e09toriT = true;
  rt.after(1.5, () => rt.say('伊達成実', '上杉の小砦を取った！　このまま松川の岸へ', 3.2), true);
}
// 城下の家並み（煙）・外の陣の柵と木戸（FAR の前）・城の上杉の幟
function scene(rt) {
  const W = rt.world, k = WK;
  if (E09TORIDE) try { toride(rt); } catch (e) { /* 砦が無くても戦は続ける */ }
  try { rt.scene.add(palisade(W, [(FAR.x - 14) * k, -36 * k, (FAR.x - 14) * k, -5 * k], { solid: false, h: 2.4 })); rt.scene.add(palisade(W, [(FAR.x - 14) * k, 5 * k, (FAR.x - 14) * k, 34 * k], { solid: false, h: 2.4 })); } catch (e) { /* 柵が無くても戦は続ける */ }
  try { rt.scene.add(kabukimon(W, (FAR.x - 14) * k, 0, 5.2, -Math.PI / 2, { doors: false })); } catch (e) { /* 門が無くても戦は続ける */ }
  try { for (const [x, z, sm, sd] of [[SHIRO.x + 30, SHIRO.z + 58, 1, 1610], [SHIRO.x + 6, SHIRO.z - 58, 0, 1611]]) rt.scene.add(village(W, x * k, z * k, { n: 5, r: 11, rot: 0, fields: 0, smoke: sm, autumn: true, seed: sd, groundedHomes: true })); } catch (e) { /* 町が無くても戦は続ける */ }
  try { for (const [dx, dz] of [[-6, 6], [2, 10], [0, -10], [30, 8], [30, -8], [44, 10], [44, -10]]) rt.scene.add(nobori(W, (SHIRO.x + dx) * k, (SHIRO.z + dz) * k, 'uesugi', 5.5)); } catch (e) { /* 幟が無くても戦は続ける */ }
}

export const e09_matsukawa = withCastle(lightBattle(wideCfg(WK, {
  id: 'e09_matsukawa',
  date: '慶長五年（1600）十月　秋　陸奥国 松川',
  intro: '関ヶ原の年。東軍に付いた伊達政宗は北目城を出て、松川の岸で上杉の本庄繁長と向き合った。',
  history: '慶長五年（1600）十月、東軍に付いた伊達政宗は、福島盆地の松川で上杉景勝の将・本庄繁長と戦った。伊達勢は押し返されて退き、政宗にとって勢いだけでは勝てない日となった（『貞山公治家記録』）。数は諸説ある。',
  sides: { a: { name: '伊達政宗の軍', mon: 'date', faction: 'date' }, b: { name: '上杉の軍（本庄繁長）', mon: 'ashina', faction: 'ashina' } },
  force: { a: 5000, b: 6000 },
  allyLook: DATE, foeLook: UESUGI,
  playerTaken: 0.55,
  thick: true,
  allyDmg: 0.22,
  friendsSend: 0,
  minutes: 6,
  spawn: { x: SPAWN.x, z: SPAWN.z, heading: -Math.PI / 2 },
  world: {
    seed: 1600, time: 'day', fogFar: 380, autumn: 0.9, sky: { wind: WIND, windStrength: 0.9, overcast: 0.4 },
    river: WP(RIVER), riverW: 14, riverDepth: 0.6,
    hills: [[0, -200, 90, 40], [-120, 160, 60, 14], [170, 140, 60, 12]].map(([x, z, rr, h]) => [x * WK, z * WK, rr * WK, h]),
    paths: [{ pts: WP([[150, 0], [80, 4], [-20, 0], [-110, 0]]), w: 3 }],
    groves: [{ x: 70, z: -60, r: 30, n: 28 }, { x: -90, z: 70, r: 30, n: 26 }].map((g) => ({ ...g, r: g.r * WK })),
    trees: 320, tufts: 1900,
    ...(WK > 1 ? { groundHalf: Math.round(260 * WK), moveLim: Math.round(240 * WK) } : {}),
  },
  allies: [
    { name: '伊達政宗の旗本', at: { x: SPAWN.x + 12, z: SPAWN.z - 10 }, fixed: true, list: [busho('伊達政宗'), uS(6), uA(8)] },
    { name: '片倉景綱の手', at: { x: SPAWN.x - 8, z: SPAWN.z - 14 }, list: [busho('片倉景綱'), uS(2), uA(12)] },
    { name: '伊達成実の手', at: { x: SPAWN.x - 8, z: SPAWN.z + 14 }, list: [busho('伊達成実'), uS(2), uA(12)] },
    { name: '鉄砲衆', at: { x: SPAWN.x + 4, z: SPAWN.z + 22 }, list: [uS(1), uG(8)] },
  ],
  steps: [
    // K355（12/05 iMac）：場面は開戦の見出し。出所の本にこの戦が無いので センゴク大乱関ヶ原5・6（同じ時代の大名の陣）を手本に推した
    { kind: 'rest', fn: (r) => r.after(2, () => r.banner('松川の向こう', '川の先に本庄繁長の旗。勢いだけでは渡れない')), dur: 12, heal: 0, say: [
      ['片倉景綱', '殿、上杉は本庄繁長。手強うございます。旗を出しすぎませぬよう', 3.4],
      ['伊達政宗', '分かっておる。ここは関ヶ原の北の押さえじゃ', 3.2]] },
    { kind: 'hold', at: FRONT, label: '松川の手前', obj: '松川の手前で、上杉の先手を受け止める', r: 16, dur: 60, limit: 100,
      title: '松川', sub: '向かい風の中、上杉の先手が寄せる',
      say: [['組頭', '風が向かいじゃ！　槍を揃えて、馬印のそばを離れるな', 3.2]],
      waves: [
        { t: 6, say: ['上杉の侍', '伊達を松川から追い落とせ！'], foes: [{ name: '上杉の先手', from: { x: FRONT.x - 42, z: FRONT.z }, list: [uS(3), uA(16)] }] },
        { t: 30, say: ['組頭', '新手じゃ！　押されるな！'], foes: [{ name: '上杉の二の手', from: { x: FRONT.x - 38, z: FRONT.z + 14 }, list: [uS(3), uA(14)] }] }],
      reward: '上杉の先手を受け止めた' },
    // 12/24 kaito2 毎時：戦場を一・六倍に広げた後（K834）、手前から岸まで百五十m になり、上限九十秒では着く前に切れた（act bot --mobile 三本とも 202秒 任務失敗）→百四十秒。同じ根で、前の段の場から百三十m より遠い段（福島城の外・荷駄の列・退く道）の上限も延ばした
    { kind: 'fight', at: KAWA, limit: 140, obj: '馬印を押し出して、松川の岸の上杉勢を押し返す', title: '松川の岸', sub: '馬印が川の手前へ出る',
      say: [['伊達成実', '殿、出すぎは禁物。後ろが付いてきておりますか', 3.2], ...(E09HIKI ? [] : [HIKI_SAY])],
      foes: [{ name: '上杉の本隊', from: { x: KAWA.x - 8, z: KAWA.z }, list: [busho('本庄繁長', { mustLive: false, invuln: false }), uS(5), uA(22)] },
        { name: '上杉の鉄砲', from: { x: KAWA.x - 14, z: KAWA.z + 16 }, list: [uS(1), uG(6)] }],
      reward: '松川の岸の上杉勢を押し返した' },
    // K652②（11/25 Sanae）：段を足して長くなった分、中ほどに立て直しを一つ（八秒・傷の手当て。act bot が後の段で倒れた）
    { kind: 'rest', dur: 8, say: [['組頭', '息を整えよ。傷を縛れ。次が来るぞ', 3]] },
    // K652②（11/25 Sanae・10分）：伊達勢は松川を渡って福島城の外の上杉の陣へ攻め寄せた（『貞山公治家記録』B）
    { kind: 'fight', at: FAR, limit: 200, obj: '松川を渡り、福島城の外の上杉の陣を破る', title: '福島城の外', sub: '川を渡ると、福島城の櫓が見える',
      say: [['伊達政宗', '川を渡れ。福島の外の陣を破れば、城は目の前じゃ', 3.2]],
      foes: [{ name: '福島城の外の陣', from: { x: FAR.x - 8, z: FAR.z + 4 }, list: [uS(3), uA(15)] }, { name: '外の陣の鉄砲', from: { x: FAR.x - 16, z: FAR.z - 14 }, list: [uS(1), uG(5)] }],
      reward: '福島城の外の上杉の陣を破った' },
    { kind: 'fight', at: { x: KAWA.x - 70, z: KAWA.z + 8 }, obj: '川の向こうの陣の柵で、守る上杉の足軽を破る', max: 100, limit: 70,
      say: [['組頭', '陣の柵を破れ', 3.2]],
      foes: [{ name: '陣の上杉の足軽', from: { x: KAWA.x - 58, z: KAWA.z - 4 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '川の向こうの柵を破った' },
    // K674 足した段（11/26 Sanae・一戦10任務）
    { kind: 'fight', at: { x: KAWA.x - 30, z: KAWA.z + 10 }, obj: '川の浅瀬の杭の陰で、渡る者を狙う上杉の弓を討つ', max: 100, limit: 70,
      say: [['組頭', '杭の弓を黙らせよ', 3.2]],
      foes: [{ name: '上杉の弓', from: { x: KAWA.x - 18, z: KAWA.z - 2 }, list: [uS(2), uA(9), uB(2)] }],
      reward: '浅瀬の弓を討った' },
    // K652②：上杉の須田長義は伊達勢の後ろへ回り、荷駄を突いた。伊達は荷を失い、兵を引いた（『貞山公治家記録』B・『上杉家御年譜』B）
    { kind: 'hold', at: NIDA, label: '荷駄の列', obj: '後ろの荷駄を突く須田長義の手を、荷駄の列で受け止める', r: 16, dur: 60, limit: 130,
      title: '荷駄', sub: '前に出すぎた。上杉が後ろへ回った',
      say: [['片倉景綱', '殿！　須田の手が後ろの荷駄を突いております！', 3.2], ['伊達政宗', '戻れ、荷駄を守れ！　勢いだけでは勝てぬか', 3.2]],
      waves: [{ t: 6, say: ['須田長義', '伊達の荷を奪え！　米も旗も残すな！'], foes: [{ name: '須田長義の手', from: { x: NIDA.x + 10, z: NIDA.z + 40 }, list: [busho('須田長義', { mustLive: false }), uS(3), uA(13)] }] },
        { t: 30, say: ['組頭', '城からも打って出たぞ！'], foes: [{ name: '福島城の打って出る手', from: { x: NIDA.x - 40, z: NIDA.z - 10 }, list: [uS(2), uA(12), uG(3)] }] }],
      reward: '荷駄の列で須田長義の手を受け止めた' },
    { kind: 'hold', at: { x: KAWA.x + 40, z: KAWA.z + 30 }, label: '川の手前の道', obj: '川の手前の道で、福島城から出る上杉の兵を受け止める', r: 16, dur: 45, limit: 75,
      say: [['見張り', '福島城から出る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '福島城の兵', from: { x: KAWA.x + 52, z: KAWA.z + 18 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '福島城の兵', from: { x: KAWA.x + 26, z: KAWA.z + 44 }, list: [uS(2), uA(7)] }] }],
      reward: '川の手前の道を守った' },
    { kind: 'hold', at: { x: KAWA.x + 120, z: KAWA.z + 8 }, label: '退く道で、追', obj: '退く道で、追って来る上杉の殿を受け止める', r: 16, dur: 45, limit: 120,
      say: [['見張り', '殿が追って来る！', 3.2]],
      waves: [
        { t: 3, foes: [{ name: '追う上杉の殿', from: { x: KAWA.x + 100, z: KAWA.z - 2 }, list: [uS(3), uA(9)] }] },
        { t: 22, foes: [{ name: '追う上杉の殿', from: { x: KAWA.x + 106, z: KAWA.z + 26 }, list: [uS(2), uA(7)] }] }],
      reward: '退く道を守った' },
    // K652⑥（11/25 クラウドわ）逸話の段：乱れの中で上杉の武者が政宗に斬りかかり、政宗の兜に刀の傷が残ったと伝わる（伝承・諸説）。本人が旗本へ駆け戻り、殿に迫る騎馬武者を斬り伏せる
    { kind: 'fight', at: HATA, limit: 80, obj: '旗本へ駆け戻り、殿に斬りかかる上杉の武者を斬り伏せる', title: '殿の兜', sub: '上杉の武者が、政宗の兜に斬りつけた',
      say: [['伊達成実', '殿の旗本に上杉の武者が斬り込んだ！　戻れ！', 3.2], ['伊達政宗', '兜を割られたか……。まだ首は付いておる！', 3.2]],
      foes: [{ name: '旗本へ斬り込む上杉の武者', from: { x: HATA.x - 14, z: HATA.z - 16 }, list: [uS(4), uA(9)] }],
      reward: '殿に斬りかかった上杉の武者を斬り伏せた' },
    // K718（11/26）流れ⑨⑩：立て直して、北目城の方へ退く。旧領奪還は果たせない（もう国境を好きには動かせない）
    { kind: 'move', at: { x: SPAWN.x, z: SPAWN.z }, label: '北目城への道', obj: '隊を立て直し、旧領を諦めて北目城へ退く', r: 14, max: 70,
      say: [['伊達政宗', '伊達・信夫は取り返せなんだか……もう、国境は思うようには動かせぬ', 3.6], ['片倉景綱', '殿、引き際にござる。北目へ戻りましょう', 3.2]] },
  ],
  // 11/27 クラウドし（K582）：どの段も上限まで延びて、合わせて十八分の打ち切り（battle_pacing.js の 1080 秒）に掛かり任務失敗になっていた
  //   （act bot 1080秒・段10/10 で失敗）。段の上限を詰め、全部が上限まで延びても十四分ほどで終わるようにした
  update: (rt, dt) => { umaTick(rt, dt); hikiTick(rt, dt); retsuTick(rt, dt); torideTick(rt); mapTick(rt); if (E09NIDA) nidaTick(rt, dt); },
  win: {
    banner: '松川、旧領は戻らず', sub: '隊を立て直して退いた。政宗は旧領奪還を諦め、もう戦国ではないと知った', award: '松川で馬印の勢いを抑えて戦った',
    say: [['片倉景綱', '無理に出ず、よう持ちこたえました', 3.2],
      ['片倉景綱', '殿に斬りつけた武者は、岡左内と申すそうな', 3.2], /* 12/25 K494：岡左内（『常山紀談』の伝え） */ ['伊達政宗', '旗を出すだけが戦ではない……', 3.2], /* 12/25 K494：百万石のお墨付き */ ['伊達政宗', '百万石のお墨付きも、紙のままか……', 3.2]],
  },
  setup: (rt) => { scene(rt); try { nidaSetup(rt); } catch (e) { /* 荷駄が無くても戦は続ける */ } },
})), { plan: FUKUSHIMA_PLAN, at: { x: SHIRO.x * WK, z: SHIRO.z * WK }, lift: 0, team: 1, life: false, scale: WK });
e09_matsukawa.camPull = 1.6;
// K1325（12/25）：勝ちの札を締めの見出しに合わせる（k1225_waboku.js・?k1225nw=0 で前）
waboku(e09_matsukawa, { card: ['松川、旧領は戻らず', '隊を立て直して退いた。政宗は旧領奪還を諦め、もう戦国ではないと知った'] });
// 12/31 K1756-61（長の決め）：自動の遊び手が敵から走って逃げ続け、息が切れたまま討てず、戦が 1141〜1344 秒に延びて見えた。命が六割より多い間は歩いて間合いを外し、
//   囲まれていても目の前の一人を突く（伏見・三木・関ヶ原⑩と同じ口。自動の遊び手の手だけ・遊ぶ人・敵・任務は同じ・?k1756wr=0 で前）
if (!/[?&]k1756wr=0(&|$)/.test(globalThis.location?.search || '')) {
  e09_matsukawa.botWalkRetreat = e09_matsukawa.botMobStrike = (b) => b.player.u.hp > b.player.u.maxHp * 0.6;
}
export default e09_matsukawa;
deepDef('e09_matsukawa', e09_matsukawa);   // 12/14 kaito「織田・豊臣・徳川以外も濃い戦に」：名のある備は house_deep_date.js（布陣の表）
